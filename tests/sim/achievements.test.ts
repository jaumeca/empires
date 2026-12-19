import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { ACHIEVEMENT_CATS, ACHIEVEMENTS, storyDay } from '../../src/sim/systems/story';
import { deserialize, serialize } from '../../src/sim/save/save';
import { es } from '../../src/i18n/es';
import { en } from '../../src/i18n/en';
import type { GameState, Project } from '../../src/sim/model/state';

/** Prerelease 1 — 30–40 achievements from real facts, secrets shown as «?», old ones kept. */
function newGame(seed = 1) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'Ada', companyName: 'Pixel Nest', appearance: DEFAULT_APPEARANCE });
  return g;
}
function runUntil(g: Game, cond: () => boolean, max = 30000) {
  for (let i = 0; i < max && !cond(); i++) {
    const d = g.state.pendingDecision;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
    else g.tick();
  }
}
function shipOne(g: Game, topicId = 'kart') {
  g.dispatch({ type: 'start_project', name: 'Uno', topicId, size: 'small', focus: 0.7, budget: 1000, days: 35, price: 9.99 });
  runUntil(g, () => !g.state.activeProjectId);
  return g.state.projects.find((p) => p.result)!;
}
function copyRelease(s: GameState, p: Project, patch: (q: Project) => void): Project {
  const q: Project = JSON.parse(JSON.stringify(p));
  q.id = `P-copy-${s.nextId++}`;
  patch(q);
  s.projects.push(q);
  return q;
}
const noop = () => {};

describe('achievements (Prerelease 1)', () => {
  it('there are 30–40, with unique ids, a known group, texts in both languages and at least five secrets', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    expect(ACHIEVEMENTS.length).toBeLessThanOrEqual(40);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    for (const a of ACHIEVEMENTS) {
      expect(ACHIEVEMENT_CATS).toContain(a.cat);
      for (const dict of [es, en] as Record<string, string>[]) {
        expect(dict[`ach.${a.id}.name`], `${a.id} name`).toBeTruthy();
        expect(dict[`ach.${a.id}.goal`], `${a.id} goal`).toBeTruthy();
      }
    }
    for (const c of ACHIEVEMENT_CATS) for (const dict of [es, en] as Record<string, string>[]) expect(dict[`ach.cat.${c}`]).toBeTruthy();
    expect(ACHIEVEMENTS.filter((a) => a.secret).length).toBeGreaterThanOrEqual(5);
    expect(ACHIEVEMENTS.filter((a) => a.secret).every((a) => a.cat === 'secret')).toBe(true);
    // Every group has something in it.
    for (const c of ACHIEVEMENT_CATS) expect(ACHIEVEMENTS.some((a) => a.cat === c), c).toBe(true);
  });

  it('the original twelve keep their ids and decorations (older saves keep what they earned)', () => {
    const original = { first_hit: 'trophy_gold', five_games: 'plaque_five', first_hire: 'team_photo', five_contracts: 'bonsai', rich: 'neon_sign', first_release: 'framed_cover', ten_games: 'gold_cartridge', first_update: 'fan_board', award: 'award_statue', landmark: 'landmark_plinth', specialty: 'specialty_plaque', comeback: 'lucky_cactus' };
    for (const [id, item] of Object.entries(original)) expect(ACHIEVEMENTS.find((a) => a.id === id)?.item).toBe(item);
  });

  it('a new studio has none; a fact earns one once, on the day it happens, and it survives saving', () => {
    const g = newGame(3);
    storyDay(g.state, noop);
    expect(Object.keys(g.state.story.achievements)).toEqual([]);
    const p = shipOne(g);
    storyDay(g.state, noop); // the story is read once a day
    expect(g.state.story.achievements.first_release).toBe(g.state.day);
    // Three cat puzzle games: a secret one.
    for (let i = 0; i < 3; i++) copyRelease(g.state, p, (q) => { q.topicId = 'cat-puzzle'; });
    const events: { type: string; achievementId?: string; itemId?: string }[] = [];
    storyDay(g.state, (e) => events.push(e as never));
    const day = g.state.story.achievements.cat_people;
    expect(day).toBe(g.state.day);
    expect(events.find((e) => e.achievementId === 'cat_people')?.itemId).toBe('');
    storyDay(g.state, (e) => events.push(e as never));
    expect(events.filter((e) => e.achievementId === 'cat_people').length).toBe(1);
    const back = deserialize(serialize(g.state, { gameVersion: 'test', savedAt: '' }));
    expect(back.story.achievements.cat_people).toBe(day);
  });

  it('achievements read real facts: a delayed game that reaches 8, a validated prototype, six themes', () => {
    const g = newGame(4);
    const p = shipOne(g);
    const s = g.state;
    copyRelease(s, p, (q) => { q.deadlineDay = q.originalDeadlineDay + 10; q.result!.averageScore = 8.2; });
    copyRelease(s, p, (q) => { q.prototypeValidated = true; });
    for (const topic of ['pirates', 'robots', 'cooking', 'city', 'mystery']) copyRelease(s, p, (q) => { q.topicId = topic; });
    storyDay(s, noop);
    expect(s.story.achievements.worth_the_wait).toBeDefined();
    expect(s.story.achievements.prototype).toBeDefined();
    expect(s.story.achievements.explorer).toBeDefined();
    // Not earned by things that did not happen.
    expect(s.story.achievements.masterpiece).toBeUndefined();
    expect(s.story.achievements.millionaire).toBeUndefined();
    expect(s.story.achievements.veteran).toBeUndefined();
  });

  it('an older save with some of the original achievements loads them untouched and can earn the new ones', () => {
    const g = newGame(5);
    g.state.story.achievements = { first_release: 40, first_hire: 55, rich: 300 };
    const back = deserialize(serialize(g.state, { gameVersion: '0.38.0', savedAt: '' }));
    expect(back.story.achievements).toMatchObject({ first_release: 40, first_hire: 55, rich: 300 });
    back.day = 10 * 365;
    storyDay(back, noop);
    expect(back.story.achievements.decade).toBe(10 * 365);
    expect(back.story.achievements.first_release).toBe(40);
  });
});

describe('robustness', () => {
  it('a released game without a bug record (hand-edited or very old data) never breaks the checks', async () => {
    const { createNewGame } = await import('../../src/sim/state');
    const { ACHIEVEMENTS } = await import('../../src/sim/systems/story');
    const s = createNewGame(1);
    s.projects.push({ id: 'P-x', name: 'X', topicId: 'kart', size: 'medium', phase: 'released', features: [], result: { averageScore: 7, releasedDay: 1, weeklySales: [1], reviews: [], totalUnits: 1, revenue: 1, price: 9.99, explanation: [] } } as never);
    for (const a of ACHIEVEMENTS) expect(() => a.done(s)).not.toThrow();
  });
});
