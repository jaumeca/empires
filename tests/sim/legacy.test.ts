import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { isClassic, LEGACY, legacyDay, nextLegacy, studioIdentity } from '../../src/sim/systems/legacy';
import { nextGoal } from '../../src/sim/systems/goals';
import type { GameState, Project } from '../../src/sim/model/state';

/** 0.25.0 (D-078): identity from what the studio did; legacy ambitions for the long game. */
function base() {
  const g = new Game(createNewGame(21));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  return g.state;
}
let n = 0;
function add(s: GameState, topicId: string, score: number, extra: Partial<Project> = {}): Project {
  const p = { id: `P-t${n++}`, name: `G${n}`, topicId, size: 'small', phase: 'released', features: [], result: { releasedDay: 10 + n, averageScore: score, totalUnits: 1000, revenue: 1000, weeklySales: [], reviews: [], price: 9.99, explanation: [] }, ...extra } as unknown as Project;
  s.projects.push(p);
  return p;
}

describe('studio identity (D-078)', () => {
  it('emerges from what was done: nothing at first, sagas after a three-game saga, a topic it masters', () => {
    const s = base();
    expect(studioIdentity(s)).toEqual([]);
    const a = add(s, 'kart', 7.2), b = add(s, 'kart', 7.4, { sequelOf: a.id }), c = add(s, 'kart', 7.6, { sequelOf: b.id });
    expect(studioIdentity(s).map((i) => i.id)).toContain('sagas');
    add(s, 'kart', 7.1);
    const ids = studioIdentity(s);
    expect(ids.some((i) => i.id === 'genre' && i.params.topic === 'kart')).toBe(true);
    expect(ids.length).toBeLessThanOrEqual(2);
    expect(c.sequelOf).toBe(b.id);
  });

  it('awards and contracts shape it too', () => {
    const s = base();
    const p = add(s, 'robots', 8.6);
    s.company.awards = [{ year: 1, cat: 'innovation', projectId: p.id }];
    expect(studioIdentity(s).map((i) => i.id)).toContain('innovators');
    s.contracts.completed = 30;
    expect(studioIdentity(s).map((i) => i.id)).toContain('clients');
  });
});

describe('legacy (D-078)', () => {
  it('continues the HUD goals once the first ones are done, in order, with progress', () => {
    const s = base();
    const p = add(s, 'kart', 8.2, { size: 'medium', profile: 'ambitious' } as Partial<Project>);
    p.result!.weeklySales = [500];
    s.hiring.hired = 1; s.contracts.completed = 1; s.office.size = 'studio';
    for (const it of s.office.items) if (it.mounts) it.mounts.computer = 'pc_dev';
    const goal = nextGoal(s);
    expect(goal?.id).toBe('legacy_saga3');
    expect(goal?.text.params?.progress).toBe('1/3');
    expect(goal?.action).toBe('story');
  });

  it('reaching one is remembered once (one a day for old saves), with a celebration event', () => {
    const s = base();
    const a = add(s, 'kart', 7.2), b = add(s, 'kart', 9.5, { sequelOf: a.id }); add(s, 'kart', 7, { sequelOf: b.id });
    s.company.awards = [{ year: 1, cat: 'goty', projectId: b.id }];
    const ev: string[] = [];
    legacyDay(s, (e) => ev.push(e.type));
    expect(ev.filter((t) => t === 'legacy')).toHaveLength(1);
    legacyDay(s, (e) => ev.push(e.type)); legacyDay(s, (e) => ev.push(e.type)); legacyDay(s, () => {});
    const mems = s.story.memories.filter((m) => m.text.key.startsWith('memory.legacy.'));
    expect(mems.map((m) => m.text.key).sort()).toEqual(['memory.legacy.award', 'memory.legacy.masterpiece', 'memory.legacy.saga3']);
    // Their own kind: the story renders 'achievement' memories with another template (found visually: "ach.undefined").
    expect(mems.every((m) => m.kind === 'legacy')).toBe(true);
    expect(nextLegacy(s)?.id).toBe('legacy_team4');
  });

  it('no money in it (the story is the reward), and every goal can be reached', () => {
    const s = base();
    const money = s.company.money;
    legacyDay(s, () => {});
    expect(s.company.money).toBe(money);
    expect(LEGACY.map((g) => g.id)).toContain('ten_years');
    s.day = 365 * 10;
    expect(LEGACY.find((g) => g.id === 'ten_years')!.done(s)).toBe(true);
  });
});

describe('classics (0.25.0)', () => {
  it('a great game that lasts becomes a classic, remembered once; an ordinary one does not', () => {
    const s = base();
    const great = add(s, 'kart', 8.6), fine = add(s, 'robots', 7.4);
    s.day = great.result!.releasedDay + 200;
    expect(isClassic(great, s.day)).toBe(false);
    s.day = great.result!.releasedDay + 400;
    expect(isClassic(great, s.day)).toBe(true);
    expect(isClassic(fine, s.day + 2000)).toBe(false);
    legacyDay(s, () => {}); legacyDay(s, () => {});
    expect(s.story.memories.filter((m) => m.text.key === 'memory.classic')).toHaveLength(1);
  });
});
