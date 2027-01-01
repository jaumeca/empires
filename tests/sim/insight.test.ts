import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { decisionInsight, hintCategory, loreKey, noteDecision, seedLore } from '../../src/sim/systems/insight';
import { MIGRATIONS } from '../../src/sim/save/migrations';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { GameState, PendingDecision } from '../../src/sim/model/state';

/** X3 (D-241): decisions are learned by living them — the price always in sight, the outcome discovered. */
function studio(seed = 11): Game {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'Ana', companyName: 'Tiny', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 80000;
  expect(g.dispatch({ type: 'start_project', name: 'Test', topicId: 'pirates', size: 'medium', focus: 0.45, budget: 4000, days: 70, price: 14.99 })).toEqual({ ok: true });
  return g;
}
const rival = (s: GameState): PendingDecision => ({
  id: 'D-x', kind: 'rival_similar', speakerId: s.founderId, createdTick: s.tick, projectId: s.activeProjectId!, context: { projectId: s.activeProjectId! },
  text: { key: 'event.rival_similar.text' },
  options: [
    { id: 'rush', label: { key: 'event.rival_similar.rush' }, hints: [{ key: 'hint.release_before_rival' }, { key: 'hint.bugs_up' }, { key: 'hint.energy_down2' }] },
    { id: 'differentiate', label: { key: 'event.rival_similar.differentiate' }, hints: [{ key: 'hint.quality_up_some' }, { key: 'hint.more_work' }] },
    { id: 'ignore', label: { key: 'event.rival_similar.ignore' }, hints: [{ key: 'hint.rival_crowds_topic' }] },
  ],
});
const keys = (xs: { key: string }[]) => xs.map((x) => x.key);

describe('decisions learned by discovery (X3)', () => {
  it('costs and plan changes are facts (always shown); quality, bugs, interest, the team… are effects; unknown hints are facts', () => {
    expect(hintCategory('hint.more_work')).toBeNull();
    expect(hintCategory('hint.lose_3_days')).toBeNull();
    expect(hintCategory('hint.costs_money')).toBeNull();
    expect(hintCategory('hint.cr.up')).toBeNull(); // a trade-off's «more X» restates its label
    expect(hintCategory('hint.quality_up_some')).toBe('quality');
    expect(hintCategory('hint.bugs_exposed_risk')).toBe('bugs');
    expect(hintCategory('hint.interest_up2')).toBe('hype');
    expect(hintCategory('hint.energy_down2')).toBe('team');
    expect(hintCategory('hint.cr.matters')).toBe('quality'); // what matters in this genre is learned
    expect(hintCategory('hint.some_future_hint')).toBeNull();
  });

  it('the first time: only the price, no outcome at all and no vague hint', () => {
    const g = studio();
    const ins = decisionInsight(g.state, rival(g.state));
    expect(ins.level).toBe(0);
    expect(ins.options.map((o) => keys(o.facts))).toEqual([['hint.release_before_rival'], ['hint.more_work'], []]);
    expect(ins.options.every((o) => o.known.length === 0 && o.vague.length === 0 && o.tried === 0)).toBe(true);
  });

  it('then vague, then more concrete for what was tried — never every effect of an option with several', () => {
    const g = studio();
    const d = rival(g.state);
    noteDecision(g.state, d, 'rush');
    let ins = decisionInsight(g.state, d);
    expect(ins.level).toBe(1);
    expect(ins.last).toMatchObject({ option: 'rush', projectId: g.state.activeProjectId, topicId: 'pirates' });
    // Rush was tried once: one of its two effects, the other as a vague category. Untried options: vague only.
    expect(keys(ins.options[0]!.known)).toEqual(['hint.bugs_up']);
    expect(ins.options[0]!.vague).toEqual(['team']);
    expect(ins.options[1]!.known).toEqual([]);
    expect(ins.options[1]!.vague).toEqual(['quality']);
    expect(ins.options[2]!.vague).toEqual(['hype']);
    noteDecision(g.state, d, 'rush');
    noteDecision(g.state, d, 'ignore');
    ins = decisionInsight(g.state, d);
    expect(ins.level).toBe(2);
    // Tried twice, experienced studio: still never both effects of rush.
    expect(ins.options[0]!.known.length).toBe(1);
    expect(ins.options[0]!.tried).toBe(2);
    // A single-effect option tried once shows it; an untried one stays vague.
    expect(keys(ins.options[2]!.known)).toEqual(['hint.rival_crowds_topic']);
    expect(ins.options[1]!.known).toEqual([]);
    // The full truth stays in the simulation.
    expect(d.options[0]!.hints.length).toBe(3);
  });

  it('answering a decision in play teaches the studio, and it survives saving', () => {
    const g = studio(23);
    let d: PendingDecision | null = null;
    for (let i = 0; i < 30000 && !d; i++) { const p = g.state.pendingDecision; if (p && p.kind !== 'deadline') d = p; else if (p) g.dispatch({ type: 'choose_option', decisionId: p.id, optionId: 'release' }); else g.tick(); }
    expect(d).not.toBeNull();
    expect(decisionInsight(g.state, d!).level).toBe(0);
    const choice = d!.options.find((o) => !o.disabledReason)!.id;
    expect(g.dispatch({ type: 'choose_option', decisionId: d!.id, optionId: choice })).toEqual({ ok: true });
    const lore = g.state.company.lore![loreKey(d!)]!;
    expect(lore.n).toBe(1);
    expect(lore.tried[choice]).toBe(1);
    const back = deserialize(serialize(g.state, { gameVersion: 'test', savedAt: 'now' }));
    expect(back.company.lore).toEqual(g.state.company.lore);
  });

  it('trade-offs are learned one by one (each pairs different things)', () => {
    expect(loreKey({ kind: 'focus_split', context: { tradeoff: 'story_content' } })).toBe('focus_split:story_content');
    expect(loreKey({ kind: 'rival_similar', context: { projectId: 'P1' } })).toBe('rival_similar');
  });

  it('an older save knows the decisions its games already lived (seeded from their history)', () => {
    const lore = seedLore([
      { id: 'P1', topicId: 'cooking', decisionsTaken: ['big_idea:approve', 'focus_split:a'], result: { releasedDay: 40 } },
      { id: 'P2', topicId: 'pirates', decisionsTaken: ['big_idea:simple', 'rival_similar:rush'], result: { releasedDay: 120 } },
    ]);
    expect(lore.big_idea).toEqual({ n: 2, tried: { approve: 1, simple: 1 }, last: { option: 'simple', projectId: 'P2', topicId: 'pirates', day: 120 } });
    expect(lore.rival_similar!.n).toBe(1);
    expect(lore.focus_split).toBeUndefined();
    // The v20 → v21 migration does it.
    const old = { schemaVersion: 20, company: { community: { members: 0 } }, projects: [{ id: 'P1', topicId: 'cooking', decisionsTaken: ['big_idea:approve'] }] };
    const up = MIGRATIONS[20]!(old as never) as { company: { lore: Record<string, { n: number }> } };
    expect(up.company.lore.big_idea!.n).toBe(1);
  });
});
