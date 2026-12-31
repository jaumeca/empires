import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { hashUnit } from '../../src/sim/systems/features';
import { pickTradeoff, sideWeight, TRADEOFFS, tradeoffLuck } from '../../src/sim/systems/tradeoffs';
import { aspectProfile } from '../../src/sim/systems/reviews';
import { qualityCeiling } from '../../src/sim/systems/project';
import { deserialize, serialize } from '../../src/sim/save/save';
import { TOPICS } from '../../src/content/topics';
import type { GameState, Project } from '../../src/sim/model/state';

/** G4 (D-235): trade-offs while a game is made — chosen for the game, real consequences, saved. */
function studio(seed = 7, topicId = 'pirates', extra: Record<string, unknown> = {}, first = false): Game {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'Ana', companyName: 'Tiny', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 60000;
  g.state.company.topicsOpened = TOPICS.map((t) => t.id); // the later topics too
  if (first) {
    // A first game, played to the end (the moments come from the second game on).
    expect(g.dispatch({ type: 'start_project', name: 'First', topicId: 'cooking', size: 'small', focus: 0.4, budget: 1500, days: 35, price: 9.99 })).toEqual({ ok: true });
    for (let i = 0; i < 40000 && g.state.activeProjectId; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); else g.tick(); }
    expect(g.state.projects.some((q) => q.result)).toBe(true);
    g.state.company.money = 60000;
  }
  const r = g.dispatch({ type: 'start_project', name: 'Test', topicId, size: 'medium', focus: 0.45, budget: 4000, days: 70, price: 14.99, ...extra });
  expect(r).toEqual({ ok: true });
  return g;
}
/** A studio (with a game out) whose new game asks its trade-off at this stage (one per game, chosen by the seed). */
function studioAt(stage: 'focus_split' | 'final_stretch', topicId = 'pirates', extra: Record<string, unknown> = {}, from = 1): Game {
  for (let seed = from; seed < from + 40; seed++) {
    const g = studio(seed, topicId, extra, true);
    const got = hashUnit(g.state.seed, g.state.activeProjectId!, 'tradeoff-stage') < 0.55 ? 'focus_split' : 'final_stretch';
    if (got === stage) return g;
  }
  throw new Error('no seed');
}
const proj = (g: Game) => g.state.projects.find((p) => p.id === g.state.activeProjectId)!;
const founder = (s: GameState) => s.empirians.find((e) => e.id === s.founderId)!;

/** Plays until the decision of this kind comes up (answering anything else with its last option). */
function until(g: Game, kind: string, max = 20000) {
  for (let i = 0; i < max; i++) {
    const d = g.state.pendingDecision;
    if (d?.kind === kind) return d;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1]!.id });
    else g.tick();
    if (proj(g)?.phase === 'released') return null;
  }
  return null;
}

describe('trade-offs while making a game (G4)', () => {
  it('the pair depends on the game: story for pirates, optimisation for a handheld, finishing sooner for a tight budget', () => {
    const pirates = studio(7, 'pirates');
    expect(pickTradeoff(pirates.state, proj(pirates), 'early').id).toBe('story_content');
    const kart = studio(7, 'kart');
    const pk = proj(kart);
    pk.platforms = ['pip'];
    expect(sideWeight(kart.state, pk, 'stability')).toBeGreaterThan(sideWeight(kart.state, { ...pk, platforms: ['pc'] }, 'stability'));
    expect(sideWeight(kart.state, pk, 'graphics')).toBeLessThan(sideWeight(kart.state, { ...pk, platforms: ['pc'] }, 'graphics'));
    const poor = studio(7, 'cooking');
    const pp = proj(poor);
    pp.budget = 200; pp.size = 'small';
    expect(sideWeight(poor.state, pp, 'time')).toBeGreaterThan(0);
    expect(pickTradeoff(poor.state, pp, 'late').b).toBe('time');
    // Every pair is asked by some game (no dead content).
    const seen = new Set<string>();
    for (const topicId of ['pirates', 'kart', 'robots', 'cat-puzzle', 'cooking', 'dragons', 'deep-sea', 'space-farm']) for (const seed of [1, 2, 3]) for (const st of ['early', 'late'] as const) {
      const g = studio(seed, topicId); seen.add(pickTradeoff(g.state, proj(g), st).id);
      const q = proj(g); q.size = 'small'; q.budget = 300; seen.add(pickTradeoff(g.state, q, st).id);
      q.platforms = ['pip']; seen.add(pickTradeoff(g.state, q, st).id);
    }
    expect([...seen].sort()).toEqual(TRADEOFFS.map((x) => x.id).sort());
  });

  it('the moment comes up once in production, after the first game, and the choice really changes the game', () => {
    const none = studio(11);
    expect(until(none, 'focus_split')).toBeNull(); // the first game: not asked
    const ceilings: Record<string, number> = {};
    const seed = studioAt('focus_split').state.seed;
    for (const opt of ['a', 'b', 'both']) {
      const g = studio(seed, 'pirates', {}, true);
      const d = until(g, 'focus_split')!;
      expect(d).not.toBeNull();
      expect(d.options.map((o) => o.id)).toEqual(['a', 'b', 'both']);
      expect(d.options.every((o) => o.hints.length >= 2)).toBe(true); // what is gained and what is given up
      const p = proj(g);
      const before = qualityCeiling(p, founder(g.state));
      const work = p.requiredPoints;
      expect(g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: opt }).ok).toBe(true);
      ceilings[opt] = qualityCeiling(p, founder(g.state)) - before;
      expect(p.tradeoffs).toEqual([d.context!.tradeoff]);
      if (opt === 'both') expect(p.requiredPoints).toBeGreaterThan(work);
      // Not asked again in this game, and no second trade-off in a medium game.
      expect(until(g, 'focus_split')).toBeNull();
      expect(p.momentsOffered!.filter((m) => m === 'focus_split' || m === 'final_stretch')).toEqual(['focus_split']);
    }
    expect(new Set(Object.values(ceilings).map((c) => c.toFixed(3))).size).toBe(3);
  });

  it('what is gained shows in the reviews and what is given up too', () => {
    const g = studioAt('focus_split', 'pirates', {}, 5);
    const d = until(g, 'focus_split')!;
    expect(d.context!.tradeoff).toBe('story_content');
    const x = TRADEOFFS.find((t) => t.id === d.context!.tradeoff)!;
    const p = proj(g);
    const base = aspectProfile(g.state, p, 0);
    g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: 'a' });
    const after = aspectProfile(g.state, p, 0);
    expect(after[x.a as 'story']).toBeGreaterThan(base[x.a as 'story']); // pirates: a story people remember
    expect(p.aspectMods![x.b as 'content']).toBeLessThan(0); // …and less content (the profile may already be at its floor mid-production)
  });

  it('finishing sooner really shortens the work; luck varies by game, fixed by the seed', () => {
    const g = studioAt('final_stretch', 'cooking', { size: 'small', budget: 300, days: 42 }, 3);
    const p = proj(g);
    const d = until(g, 'final_stretch');
    expect(d).not.toBeNull();
    const x = TRADEOFFS.find((t) => t.id === d!.context!.tradeoff)!;
    expect(x.b).toBe('time');
    const left = p.requiredPoints - p.workDone.design - p.workDone.tech;
    const date = p.deadlineDay;
    g.dispatch({ type: 'choose_option', decisionId: d!.id, optionId: 'b' });
    expect(p.requiredPoints - p.workDone.design - p.workDone.tech).toBeLessThan(left);
    expect(p.deadlineDay).toBeLessThan(date); // out sooner
    expect(p.deadlineDay).toBeGreaterThanOrEqual(g.state.day + 4);
    const lucks = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => tradeoffLuck({ ...g.state, seed: s }, p, x.id));
    expect(Math.max(...lucks) - Math.min(...lucks)).toBeGreaterThan(0.3);
    expect(tradeoffLuck(g.state, p, x.id)).toBe(tradeoffLuck(g.state, p, x.id));
  });

  it('the next game is asked something else; choices survive a save and old projects (no fields) still work', () => {
    const g = studioAt('focus_split', 'pirates', {}, 11);
    const d = until(g, 'focus_split')!;
    g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: 'a' });
    const p = proj(g);
    const asked = p.tradeoffs![0]!;
    const next = { ...p, id: 'P-next', tradeoffs: undefined, aspectMods: undefined } as Project;
    g.state.projects.push(next);
    expect(pickTradeoff(g.state, next, 'early').id).not.toBe(asked);
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 't' }));
    expect(back.projects.find((q) => q.id === p.id)!.tradeoffs).toEqual([asked]);
    expect(back.projects.find((q) => q.id === p.id)!.aspectMods).toEqual(p.aspectMods);
    expect(() => aspectProfile(g.state, next, 0)).not.toThrow();
  });
});
