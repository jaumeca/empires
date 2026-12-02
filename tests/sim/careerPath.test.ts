import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { careerDay, careerRank, dreamOf, DREAM_MORALE } from '../../src/sim/systems/careerPath';
import { biography } from '../../src/sim/systems/biography';
import type { Empirian } from '../../src/sim/model/state';

/** 0.24.0 (D-076): trajectories, anniversaries and dreams — from what really happened. */
function game() {
  const g = new Game(createNewGame(12));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  const f = g.state.empirians[0]!;
  const emp: Empirian = { ...JSON.parse(JSON.stringify(f)), id: 'E-lia', name: 'Lia', hiredDay: 10, salary: 400, trait: 'curious' };
  g.state.empirians.push(emp);
  return { g, s: g.state, emp: g.state.empirians[1]! };
}

describe('career path (D-076)', () => {
  it('a newcomer becomes junior, senior with skill, veteran with years, legend with both', () => {
    const { s, emp } = game();
    s.day = 20; expect(careerRank(s, emp)).toBe('newcomer');
    s.day = 200; expect(careerRank(s, emp)).toBe('junior');
    emp.skills.design = 6.5; s.day = 10 + 400; expect(careerRank(s, emp)).toBe('senior');
    s.day = 10 + 365 * 3 + 5; expect(careerRank(s, emp)).toBe('veteran');
    emp.skills.design = 8.4; s.day = 10 + 365 * 6 + 5; expect(careerRank(s, emp)).toBe('legend');
  });

  it('anniversaries: remembered at 1 and 5 years (not every year), with a celebration', () => {
    const { s, emp } = game();
    const ev: string[] = [];
    for (const d of [10 + 365, 10 + 365 * 2, 10 + 365 * 5]) { s.day = d; careerDay(s, (e) => ev.push(e.type)); careerDay(s, () => {}); }
    const mems = s.story.memories.filter((m) => m.kind === 'anniversary' && m.empirianIds?.includes(emp.id));
    expect(mems.map((m) => m.text.params?.count)).toEqual([1, 5]);
    expect(ev.filter((t) => t === 'work_anniversary').length).toBeGreaterThanOrEqual(2);
  });

  it('a dream comes true when the studio releases a game of that topic: remembered once, happier', () => {
    const { g, s, emp } = game();
    const dream = dreamOf(s, emp);
    expect(dreamOf(s, emp)).toBe(dream); // stable
    emp.morale = 60;
    g.dispatch({ type: 'start_project', name: 'Sueño', topicId: dream, size: 'small', focus: 0.6, budget: 500, days: 35, price: 9.99 });
    for (let i = 0; i < 40000 && s.activeProjectId; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); else g.tick(); }
    for (let i = 0; i < 16; i++) g.tick();
    expect(emp.dreamDone).toBe(true);
    expect(s.story.memories.filter((m) => m.text.key === 'memory.dream_done')).toHaveLength(1);
    expect(biography(s, emp).map((b) => b.key)).toContain('bio.dream_done');
    expect(DREAM_MORALE).toBeGreaterThan(0);
  });

  it('a game of another topic does not count; a loaded save with old games does not fire', () => {
    const { s, emp } = game();
    const other = ['kart', 'pirates', 'cooking', 'robots'].find((t) => t !== dreamOf(s, emp))!;
    s.projects.push({ id: 'P-x', name: 'X', topicId: other, result: { releasedDay: s.day } } as never);
    s.projects.push({ id: 'P-y', name: 'Y', topicId: dreamOf(s, emp), result: { releasedDay: 12 } } as never);
    s.day = 300;
    careerDay(s, () => {});
    expect(emp.dreamDone).toBeFalsy();
  });

  it('the biography tells the trajectory and the dream', () => {
    const { s, emp } = game();
    s.day = 200;
    const keys = biography(s, emp).map((b) => b.key);
    expect(keys).toContain('bio.rank.junior');
    expect(keys).toContain('bio.dream');
  });
});

describe('favourite projects (0.28.0, D-088)', () => {
  it('the best game they helped make (7+) is their favourite; told in the biography', async () => {
    const { favouriteOf } = await import('../../src/sim/systems/careerPath');
    const { s, emp } = game();
    s.projects.push({ id: 'P-a', name: 'Antes', topicId: 'kart', result: { releasedDay: 5, averageScore: 9 } } as never); // before they joined
    s.projects.push({ id: 'P-b', name: 'Bueno', topicId: 'kart', result: { releasedDay: 50, averageScore: 7.6 } } as never);
    s.projects.push({ id: 'P-c', name: 'Flojo', topicId: 'kart', result: { releasedDay: 80, averageScore: 6 } } as never);
    expect(favouriteOf(s, emp)).toBe('P-b');
    expect(biography(s, emp).map((b) => b.key)).toContain('bio.favourite');
  });

  it('a sequel of their favourite thrills them (morale, a memory); the founder is not rewarded for every sequel', async () => {
    const { favouriteSequel } = await import('../../src/sim/systems/careerPath');
    const { s, emp } = game();
    const orig = { id: 'P-b', name: 'Bueno', topicId: 'kart', result: { releasedDay: 50, averageScore: 8 } };
    s.projects.push(orig as never);
    emp.morale = 50; const fm = s.empirians[0]!.morale;
    favouriteSequel(s, { id: 'P-s' } as never, orig as never, () => {});
    expect(emp.morale).toBeGreaterThan(50);
    expect(s.empirians[0]!.morale).toBe(fm);
    expect(s.story.memories.some((m) => m.text.key === 'memory.favourite_sequel')).toBe(true);
  });

  it('years later, someone proposes bringing their favourite back — once', async () => {
    const { favouriteDay } = await import('../../src/sim/systems/careerPath');
    const { s, emp } = game();
    s.projects.push({ id: 'P-b', name: 'Bueno', topicId: 'robots', result: { releasedDay: 50, averageScore: 8 } } as never);
    for (let d = 800; d < 1400 && !emp.favouriteProposed; d++) { s.day = d; favouriteDay(s, () => {}); }
    expect(emp.favouriteProposed).toBe(true);
    // The same idea from two people is one idea (the founder may have said it first).
    expect((s.company.inspirations ?? []).filter((i) => i.source === 'favourite')).toHaveLength(1);
  });
});
