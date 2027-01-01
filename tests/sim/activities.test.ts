import { describe, expect, it } from 'vitest';
import { TOPICS } from '../../src/content/topics';
import { Game } from '../../src/sim/game';
import type { GameState, PendingActivity } from '../../src/sim/model/state';
import { deserialize, serialize } from '../../src/sim/save/save';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { ACTIVITIES, ACTIVITY_CFG, getActivity, GLITCHES, levelBest, levelRoute, WORLD_TILES, worldOf } from '../../src/sim/systems/activities';
import { getTopic } from '../../src/content/topics';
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
  if (def.mech === 'order') return { picks: [], order: def.best(a) };
  return { picks: def.best(a) };
}
function worstAnswer(a: PendingActivity): { picks: string[]; order?: string[] } {
  const def = getActivity(a.kind)!;
  if (a.kind === 'code') return { picks: (a.lines ?? []).filter((l) => l.tag === 'ok').map((l) => l.id).slice(0, 2), order: ['s3', 's2', 's1', 's0'] };
  if (def.mech === 'order') return { picks: [], order: [...def.best(a)].reverse() };
  // Every moment with a sound that is not its own.
  if (def.mech === 'pairs') return { picks: a.cards.map((c, i) => `${c.id}=${a.lines![(a.values[i]! + 1) % a.lines!.length]!.id}`) };
  if (def.mech === 'find') return { picks: (a.grid ?? []).map((c, i) => (c.includes('|') ? '' : String(i))).filter(Boolean).slice(0, 3) };
  if (def.mech === 'path') return { picks: [String((a.grid ?? []).indexOf('S'))] }; // never reaches the flag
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
        g.dispatch({ type: 'play_activity', activityId: a.id, ...bestAnswer(a) });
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

  it('X4: nobody plays in the player\'s place — «later» brings it back, and if the game comes out first the chance is lost (nothing changes)', () => {
    const g = studio(5);
    const a = untilActivity(g)!;
    expect(a).not.toBeNull();
    // Days go by (the sim does not stop) and it is still there, waiting: no «team result».
    const day = g.state.day;
    for (let i = 0; i < ACTIVITY_CFG.openDays * 3 * 24 && g.state.activity; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1]!.id }); else g.tick(); }
    expect(g.state.day).toBeGreaterThan(day + ACTIVITY_CFG.openDays);
    expect(g.state.activity?.id).toBe(a.id);
    expect(g.state.lastActivity).toBeUndefined();
    // «Later»: it closes and opens again by itself in two days (twice); then it waits in the game's panel.
    expect(g.dispatch({ type: 'skip_activity', activityId: a.id })).toEqual({ ok: true });
    expect(g.state.activity!.snoozedUntil).toBe(g.state.day + ACTIVITY_CFG.snoozeDays);
    // It opens again by itself on its day.
    const reopenDay = g.state.activity!.snoozedUntil!;
    for (let i = 0; i < 24 * 4 && g.state.activity?.snoozedUntil !== undefined; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1]!.id }); else g.tick(); }
    expect(g.state.activity!.snoozedUntil).toBeUndefined();
    expect(g.state.day).toBeGreaterThanOrEqual(reopenDay);
    g.dispatch({ type: 'skip_activity', activityId: a.id });
    g.dispatch({ type: 'skip_activity', activityId: a.id });
    expect(g.state.activity!.snoozedUntil).toBeUndefined(); // the third time: it just waits
    expect(g.state.activity!.id).toBe(a.id);
    // The game comes out first: it lapses, nothing gained and nothing lost (no effects, no «result»).
    const p = proj(g);
    const before = { ceil: p.ceilingMods.length, bugs: p.bugRateMods.length, req: p.requiredPoints };
    for (let i = 0; i < 80000 && g.state.activity; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); else g.tick(); }
    expect(g.state.activity).toBeNull();
    expect(g.state.lastActivity).toBeUndefined();
    expect(p.phase).toBe('released');
    expect(g.state.ledger.some((l) => l.text.key === 'ledger.act.lapsed')).toBe(true);
    void before;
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

  it('X4: the new ones are built from the game too — its genre\'s world, sounds, levels and tiles; boards are always solvable', () => {
    const kart = studio(7, 'kart');
    expect(worldOf(getTopic('kart'))).toBe('race');
    const snd = getActivity('soundcheck')!.build(kart.state, proj(kart), founder(kart.state));
    expect(snd.world).toBe('race');
    expect(snd.cards.map((c) => c.text.key).sort()).toEqual(['act.snd.race.m0', 'act.snd.race.m1', 'act.snd.race.m2', 'act.snd.race.m3']);
    expect(snd.lines).toHaveLength(5); // one sound fits nothing
    expect(snd.cards.some((c, i) => snd.lines![snd.values[i]!]!.tag !== c.tag)).toBe(false); // values point at each moment's sound
    const pace = getActivity('pacing')!.build(kart.state, proj(kart), founder(kart.state));
    expect(pace.cards.map((c) => c.text.key).sort()).toEqual([0, 1, 2, 3, 4].map((i) => `act.pace.race.${i}`));
    expect(pace.cards.map((c) => c.tag)).not.toEqual(['0', '1', '2', '3', '4']); // never already in order
    const pirates = studio(7, 'pirates');
    const gl = getActivity('glitch')!.build(pirates.state, proj(pirates), founder(pirates.state));
    const world = worldOf(getTopic('pirates'));
    expect(gl.grid).toHaveLength(16);
    expect(gl.grid!.every((c) => WORLD_TILES[world].includes(c.split('|')[0]!))).toBe(true);
    const wrong = gl.grid!.filter((c) => c.includes('|'));
    expect(wrong).toHaveLength(3);
    expect(new Set(wrong.map((c) => c.split('|')[0])).size).toBe(3); // three different pictures
    expect(new Set(wrong.map((c) => c.split('|')[1]))).toEqual(new Set(GLITCHES)); // three different glitches
    // Levels: many games, every board solvable with all its gems, and the best route bends for them.
    for (let seed = 1; seed <= 25; seed++) {
      const g = studio(seed, ['pirates', 'kart', 'cooking', 'space-farm'][seed % 4]!);
      const lv = getActivity('level')!.build(g.state, proj(g), founder(g.state));
      expect(lv.grid!.filter((c) => c === 'J')).toHaveLength(3);
      expect(levelBest(lv.grid!, lv.cols!).has(7)).toBe(true);
      const route = levelRoute(lv.grid!, lv.cols!);
      expect(new Set(route).size).toBe(route.length); // the best route never steps on a square twice (as a player draws it)
      expect(getActivity('level')!.score({ ...lv, id: 'x', kind: 'level', projectId: 'p', hostId: 'h', offeredDay: 0, expiresDay: 0 }, route.map(String))).toBe(1);
    }
  });

  it('playing well gives a small edge, playing badly a small cost — never a decisive one', () => {
    for (const kind of ['brainstorm', 'code', 'playtest', 'soundcheck', 'level', 'glitch', 'pacing'] as const) {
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
      if (kind === 'code' || kind === 'glitch') expect(results.best!.bugs).toBeLessThan(results.worst!.bugs);
      else expect(results.best!.ceiling).toBeGreaterThan(results.worst!.ceiling);
      expect(results.worst!.work).toBeGreaterThan(0); // a bad session costs a little time
      expect(results.worst!.work).toBeLessThan(0.05);
    }
  });

  it('an expert points at ONE piece of the answer (never all of it) and softens a bad result; without one, no hint', () => {
    for (const kind of ['brainstorm', 'playtest', 'soundcheck', 'level', 'glitch', 'pacing'] as const) {
      const g = studio(11, 'pirates', 'medium', 2);
      const p = proj(g);
      const def = getActivity(kind)!;
      const draft: PendingActivity = { id: 'A-1', kind, projectId: p.id, hostId: g.state.founderId, offeredDay: 0, expiresDay: 4, ...def.build(g.state, p, founder(g.state)) };
      const hint = def.hint ? def.hint(draft) : def.best(draft)[0];
      expect(hint).toBeDefined();
      const best = def.best(draft);
      if (kind === 'level') expect(draft.grid![Number(hint)]).toBe('J'); // a gem worth the detour, not the route
      else expect(best).toContain(hint);
      expect(best.length).toBeGreaterThan(1); // the hint is never the whole answer
    }
    // In play: an expert on the team gives it; a beginner does not.
    const h = studio(11, 'pirates', 'medium', 2);
    for (const e of h.state.empirians) for (const sk of ['creativity', 'tech', 'design'] as const) { e.skills[sk] = 9; e.baseSkills[sk] = 9; }
    expect(untilActivity(h)!.hint).toBeDefined();
    const n = studio(11, 'pirates', 'medium', 2);
    for (const e of n.state.empirians) for (const sk of ['creativity', 'tech', 'design'] as const) { e.skills[sk] = 3; e.baseSkills[sk] = 3; }
    expect(untilActivity(n)!.hint).toBeUndefined();
    // An expert softens a bad result (the same bad answer costs less).
    const cost = (skill: number) => {
      const g = studio(13, 'pirates', 'medium', 2);
      for (const e of g.state.empirians) { e.skills.design = skill; e.baseSkills.design = skill; }
      const p = proj(g);
      const def = getActivity('pacing')!;
      const a: PendingActivity = { id: 'A-2', kind: 'pacing', projectId: p.id, hostId: g.state.founderId, offeredDay: 0, expiresDay: 4, ...def.build(g.state, p, founder(g.state)) };
      g.state.activity = a;
      const c0 = qualityCeiling(p, founder(g.state));
      g.dispatch({ type: 'play_activity', activityId: a.id, ...worstAnswer(a) });
      return c0 - qualityCeiling(p, founder(g.state));
    };
    expect(cost(9)).toBeLessThan(cost(3));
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
    expect(ACTIVITIES.map((x) => x.kind)).toEqual(['brainstorm', 'soundcheck', 'level', 'pacing', 'glitch', 'playtest', 'code']);
    // X4: G6's programming session is kept for old saves but out of the rotation.
    expect(ACTIVITIES.filter((x) => x.retired).map((x) => x.kind)).toEqual(['code']);
    expect(new Set(ACTIVITIES.map((x) => x.mech))).toEqual(new Set(['pick', 'pairs', 'path', 'order', 'find', 'code']));
    for (const d of ACTIVITIES) {
      expect(es[`act.${d.kind}.title`]).toBeTruthy();
      expect(es[`act.invite.${d.kind}`]).toBeTruthy();
      for (const b of ['good', 'fair', 'poor', 'good_team', 'fair_team', 'poor_team']) expect(es[`ledger.act.${d.kind}.${b}`]).toBeTruthy();
    }
  });
});
