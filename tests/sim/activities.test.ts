import { describe, expect, it } from 'vitest';
import { TOPICS } from '../../src/content/topics';
import { Game } from '../../src/sim/game';
import type { GameState, PendingActivity } from '../../src/sim/model/state';
import { deserialize, serialize } from '../../src/sim/save/save';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { ACTIVITIES, ACTIVITY_CFG, getActivity, teamScore } from '../../src/sim/systems/activities';
import { unlockAll } from '../../src/sim/systems/progress';
import { qualityCeiling } from '../../src/sim/systems/project';
import { currentStep } from '../../src/sim/systems/tutorial';
import { autoplayCareer } from '../../src/sim/autoplay';

/** G6 (D-236): activities (minigames) while a game is made. */
function studio(seed = 3, topicId = 'pirates', size: 'small' | 'medium' | 'large' = 'medium', team = 1): Game {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'Ana', companyName: 'Tiny', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 400000;
  g.state.company.topicsOpened = TOPICS.map((t) => t.id);
  const f = g.state.empirians[0]!;
  for (let i = 1; i < team; i++) g.state.empirians.push({ ...JSON.parse(JSON.stringify(f)), id: `E-t${i}`, name: `T${i}`, hiredDay: 1, salary: 400 });
  const days = size === 'large' ? 200 : size === 'medium' ? 84 : 42;
  expect(g.dispatch({ type: 'start_project', name: 'Test', topicId, size, focus: 0.45, budget: size === 'large' ? 60000 : 4000, days, price: 14.99 })).toEqual({ ok: true });
  return g;
}
const proj = (g: Game) => g.state.projects.find((p) => p.id === g.state.activeProjectId)!;
const founder = (s: GameState) => s.empirians.find((e) => e.id === s.founderId)!;

/** Plays (answering decisions with their last option) until an activity opens or the game is out. */
function untilActivity(g: Game, max = 40000): PendingActivity | null {
  for (let i = 0; i < max; i++) {
    if (g.state.activity) return g.state.activity;
    const d = g.state.pendingDecision;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
    else g.tick();
    if (!g.state.activeProjectId) return null;
  }
  return null;
}
/** The best answer the puzzle allows (what a sharp player would do). */
function bestAnswer(a: PendingActivity): { picks: string[]; order?: string[] } {
  const def = getActivity(a.kind)!;
  if (a.kind === 'code') return { picks: (a.lines ?? []).filter((l) => l.tag === 'bug').map((l) => l.id), order: ['s0', 's1', 's2', 's3'] };
  return { picks: def.best(a) };
}
function worstAnswer(a: PendingActivity): { picks: string[]; order?: string[] } {
  if (a.kind === 'code') return { picks: (a.lines ?? []).filter((l) => l.tag === 'ok').map((l) => l.id).slice(0, 2), order: ['s3', 's2', 's1', 's0'] };
  return { picks: a.cards.map((c, i) => ({ id: c.id, v: a.values[i]! })).sort((x, y) => x.v - y.v).slice(0, 2).map((x) => x.id) };
}

describe('activities during development (G6)', () => {
  it('a game gets a few, of different kinds, spaced out — never in the tutorial, never on top of a question', () => {
    const g = studio(3, 'pirates', 'large', 3);
    const seen: PendingActivity[] = [];
    for (let i = 0; i < 80000 && g.state.activeProjectId; i++) {
      const a = g.state.activity;
      if (a && !seen.some((x) => x.id === a.id)) {
        seen.push(a);
        expect(g.state.pendingDecision).toBeNull(); // not on top of a question
        g.dispatch({ type: 'skip_activity', activityId: a.id });
        continue;
      }
      const d = g.state.pendingDecision;
      if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
      else g.tick();
    }
    expect(seen.length).toBeGreaterThanOrEqual(2);
    expect(seen.length).toBeLessThanOrEqual(ACTIVITY_CFG.perGame.large!);
    expect(new Set(seen.map((a) => a.kind)).size).toBe(seen.length); // all different in one game
    for (let i = 1; i < seen.length; i++) expect(seen[i]!.offeredDay - seen[i - 1]!.offeredDay).toBeGreaterThanOrEqual(ACTIVITY_CFG.gapDays);
    // The guide teaching the first game: none (it has enough to learn).
    const tut = studio(3);
    tut.state.tutorial.active = true;
    tut.state.tutorial.marks = [];
    expect(currentStep(tut.state)).not.toBeNull();
    for (let i = 0; i < 6000; i++) tut.tick();
    expect(tut.state.activity ?? null).toBeNull();
    // Its later tips (reviews, decorating, hiring…) do not block them: a career that never closes the guide still gets them.
    const { game: career } = autoplayCareer(5, 3, () => ({ size: 'medium', days: 84 }));
    expect(career.state.tutorial.active).toBe(true);
    expect(career.state.projects.slice(1).some((p) => (p.activities ?? []).length > 0)).toBe(true);
  });

  it('it does not stop the game: days go by while it is open, and the team does it alone if nobody joins', () => {
    const g = studio(5);
    const a = untilActivity(g)!;
    expect(a).not.toBeNull();
    const day = g.state.day;
    for (let i = 0; i < 2000 && g.state.activity; i++) g.tick();
    expect(g.state.day).toBeGreaterThan(day);
    expect(g.state.activity).toBeNull();
    expect(g.state.lastActivity!.by).toBe('team');
    expect(g.state.day).toBeGreaterThanOrEqual(a.expiresDay);
  });

  it('every kind is built from the game: the brainstorm values what its players look for, the code has its genre loop, the playtest its real problems', () => {
    // Brainstorm: in a pirates game (story, content) those ideas are worth most; the trap is always a bad idea.
    const g = studio(7, 'pirates');
    const bs = getActivity('brainstorm')!.build(g.state, proj(g), founder(g.state));
    const val = (tag: string) => bs.values[bs.cards.findIndex((c) => c.tag === tag)];
    expect(bs.cards).toHaveLength(6);
    expect(val('story')).toBeGreaterThan(val('sound') ?? 0);
    expect(val('trap')).toBeLessThan(0);
    // Code: a racing game orders a racing loop; two of the five lines have a bug.
    const k = studio(7, 'kart');
    const code = getActivity('code')!.build(k.state, proj(k), founder(k.state));
    expect(code.cards.map((c) => c.text.key).sort()).toEqual(['act.code.race.0', 'act.code.race.1', 'act.code.race.2', 'act.code.race.3']);
    expect(code.cards.map((c) => c.id)).not.toEqual(['s0', 's1', 's2', 's3']); // never already solved
    expect(code.lines!.filter((l) => l.tag === 'bug')).toHaveLength(2);
    // Playtest: a buggy game makes the crash report the one that matters most.
    const b = studio(7, 'pirates');
    proj(b).bugs = { hidden: 12, known: 4, fixed: 0 };
    const pt = getActivity('playtest')!.build(b.state, proj(b), founder(b.state));
    expect(pt.cards[pt.values.indexOf(Math.max(...pt.values))]!.tag).toBe('bugs');
    expect(pt.cards.some((c) => c.tag === 'noise')).toBe(true);
  });

  it('playing well gives a small edge, playing badly a small cost — never a decisive one', () => {
    for (const kind of ['brainstorm', 'code', 'playtest'] as const) {
      const results: Record<string, { ceiling: number; bugs: number; work: number; score: number }> = {};
      for (const how of ['best', 'worst'] as const) {
        const g = studio(9, 'pirates', 'medium', 2);
        const p = proj(g);
        const def = getActivity(kind)!;
        const a: PendingActivity = { id: `A-${kind}`, kind, projectId: p.id, hostId: g.state.founderId, offeredDay: g.state.day, expiresDay: g.state.day + 4, ...def.build(g.state, p, founder(g.state)) };
        g.state.activity = a;
        const c0 = qualityCeiling(p, founder(g.state));
        const w0 = p.requiredPoints;
        const ans = how === 'best' ? bestAnswer(a) : worstAnswer(a);
        expect(g.dispatch({ type: 'play_activity', activityId: a.id, ...ans })).toEqual({ ok: true });
        const bugs = p.bugRateMods.reduce((x, m) => x * m.factor, 1);
        results[how] = { ceiling: qualityCeiling(p, founder(g.state)) - c0, bugs, work: p.requiredPoints / w0 - 1, score: g.state.lastActivity!.score };
      }
      expect(results.best!.score).toBe(1);
      expect(results.worst!.score).toBeLessThan(0.2);
      // Moderate: a few tenths of the quality ceiling at most, either way.
      expect(Math.abs(results.best!.ceiling)).toBeLessThan(0.4);
      expect(Math.abs(results.worst!.ceiling)).toBeLessThan(0.4);
      if (kind === 'code') expect(results.best!.bugs).toBeLessThan(results.worst!.bugs);
      else expect(results.best!.ceiling).toBeGreaterThan(results.worst!.ceiling);
      expect(results.worst!.work).toBeGreaterThan(0); // a bad session costs a little time
      expect(results.worst!.work).toBeLessThan(0.05);
    }
  });

  it('an expert gives a hint and the team alone does better with skill; the team never plays perfectly', () => {
    const g = studio(11, 'pirates', 'medium', 2);
    const p = proj(g);
    const def = getActivity('brainstorm')!;
    const mk = (): PendingActivity => ({ id: 'A-1', kind: 'brainstorm', projectId: p.id, hostId: g.state.founderId, offeredDay: 0, expiresDay: 4, ...def.build(g.state, p, founder(g.state)) });
    for (const e of g.state.empirians) e.skills.creativity = 3;
    const low = teamScore(g.state, mk());
    for (const e of g.state.empirians) e.skills.creativity = 9;
    const high = teamScore(g.state, mk());
    expect(high).toBeGreaterThan(low);
    expect(high).toBeLessThanOrEqual(ACTIVITY_CFG.team.max);
    // The hint (an expert on the team): it points at one of the two best ideas.
    const h = studio(11, 'pirates', 'medium', 2);
    for (const e of h.state.empirians) for (const sk of ['creativity', 'tech', 'design'] as const) { e.skills[sk] = 9; e.baseSkills[sk] = 9; } // skills follow base + experience
    const a = untilActivity(h)!;
    expect(a.hint).toBeDefined();
    expect(getActivity(a.kind)!.best(a)).toContain(a.hint);
  });

  it('answers are checked; the open activity and its result survive a save; older saves (none) still play', () => {
    const g = studio(5);
    const a = untilActivity(g)!;
    expect(g.dispatch({ type: 'play_activity', activityId: 'nope', picks: [] })).toEqual({ ok: false, error: 'no_activity' });
    const back = new Game(deserialize(serialize(g.state, { gameVersion: 't', savedAt: 't' })));
    expect(back.state.activity).toEqual(a);
    expect(back.dispatch({ type: 'play_activity', activityId: a.id, ...bestAnswer(a) })).toEqual({ ok: true });
    expect(back.state.lastActivity!.score).toBe(1);
    expect(proj(back).activities).toContain(a.kind);
    const again = new Game(deserialize(serialize(back.state, { gameVersion: 't', savedAt: 't' })));
    expect(again.state.lastActivity).toEqual(back.state.lastActivity);
    // An older save: no activity fields at all.
    const old = studio(5);
    delete (old.state as Partial<GameState>).activity;
    delete (old.state as Partial<GameState>).lastActivity;
    expect(untilActivity(old)).not.toBeNull();
  });

  it('the activities are a registry: each has a skill, a window and every text it shows', async () => {
    const { es } = await import('../../src/i18n/es');
    expect(ACTIVITIES.map((x) => x.kind)).toEqual(['brainstorm', 'code', 'playtest']);
    for (const d of ACTIVITIES) {
      expect(es[`act.${d.kind}.title`]).toBeTruthy();
      expect(es[`act.invite.${d.kind}`]).toBeTruthy();
      for (const b of ['good', 'fair', 'poor', 'good_team', 'fair_team', 'poor_team']) expect(es[`ledger.act.${d.kind}.${b}`]).toBeTruthy();
    }
  });
});
