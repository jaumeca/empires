import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { compactCrew, creditName, creditsOf, crewRelease, dreamSpark, gamesOf, workedOn } from '../../src/sim/systems/crew';
import { fire } from '../../src/sim/systems/team';
import { resign } from '../../src/sim/systems/hr';
import { dreamOf, favouriteOf } from '../../src/sim/systems/careerPath';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Empirian, Project } from '../../src/sim/model/state';

/** 0.37.0 (D-108): the people behind each game. */
function studio(people = 3, seed = 371) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 500000;
  const f = g.state.empirians[0]!;
  for (let i = 1; i < people; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-c${i}`, name: `C${i}`, hiredDay: 1, salary: 400, trait: 'curious', dream: 'robots', dreamDone: false });
  return g;
}
const playOut = (g: Game, id: string) => {
  for (let i = 0; i < 8 * 200 && g.state.projects.find((p) => p.id === id)!.phase !== 'released'; i++) {
    const d = g.state.pendingDecision;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
    else g.tick();
  }
};

describe('crew and credits (D-108)', () => {
  it('every working hour is credited to whoever did it, and the credits survive release', () => {
    const g = studio();
    expect(g.dispatch({ type: 'start_project', name: 'Kart', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 }).ok).toBe(true);
    const p = g.state.projects[0]!;
    playOut(g, p.id);
    expect(p.phase).toBe('released');
    const cr = creditsOf(p);
    expect(cr.map((c) => c.id).sort()).toEqual(g.state.empirians.map((e) => e.id).sort());
    for (const e of g.state.empirians) expect(workedOn(g.state, e, p)).toBe(true);
  });

  it('someone hired after a game was made is not credited with it', () => {
    const g = studio(2);
    g.dispatch({ type: 'start_project', name: 'K', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
    const p = g.state.projects[0]!;
    playOut(g, p.id);
    const late = { ...g.state.empirians[1]!, id: 'E-late', hiredDay: 1 } as Empirian; // same hire day: the old rule would credit them
    g.state.empirians.push(late);
    expect(workedOn(g.state, late, p)).toBe(false);
    expect(gamesOf(g.state, late)).toHaveLength(0);
  });

  it('at release, only people with a real share stay in the credits (saves stay small)', () => {
    const p = { crew: { a: 900, b: 80, c: 20 } } as unknown as Project;
    compactCrew(p);
    expect(Object.keys(p.crew!).sort()).toEqual(['a', 'b']);
  });

  it('a hit makes its makers proud (remembered once); a flop stings', () => {
    const g = studio();
    const p = { id: 'P-x', name: 'Hit', topicId: 'kart', crew: { 'E-c1': 100, 'E-c2': 100 }, result: { averageScore: 8.6, releasedDay: 5 } } as unknown as Project;
    g.state.projects.push(p);
    const m0 = g.state.empirians[1]!.morale;
    crewRelease(g.state, p, () => {});
    expect(g.state.empirians[1]!.morale).toBe(Math.min(100, m0 + SIM_CONFIG.crew.prideMorale));
    expect(g.state.story.memories.filter((m) => m.fact.startsWith('pride:'))).toHaveLength(2);
    const q = { id: 'P-y', name: 'Flop', topicId: 'kart', crew: { 'E-c1': 100 }, result: { averageScore: 4.1, releasedDay: 9 } } as unknown as Project;
    g.state.projects.push(q);
    crewRelease(g.state, q, () => {});
    expect(g.state.story.memories.some((m) => m.fact === 'sting:E-c1')).toBe(true);
    expect(g.state.story.memories.some((m) => m.fact === 'sting:E-c2')).toBe(false);
  });

  it('working on the game they dream of: more spark, explained when the project starts', () => {
    const g = studio();
    const e = g.state.empirians[1]!;
    expect(dreamOf(g.state, e)).toBe('robots');
    g.dispatch({ type: 'start_project', name: 'Bots', topicId: 'robots', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
    const p = g.state.projects[0]!;
    expect(dreamSpark(g.state, e, p)).toBe(SIM_CONFIG.crew.dreamSpeed);
    expect(dreamSpark(g.state, g.state.empirians[0]!, p)).toBe(1); // the founder
    expect(g.state.ledger.some((l) => l.text.key === 'ledger.crew.dream' && l.projectId === p.id)).toBe(true);
  });

  it('a favourite game is one they actually made', () => {
    const g = studio(2);
    const e = g.state.empirians[1]!;
    g.state.projects.push({ id: 'P-old', name: 'Old', topicId: 'kart', crew: { [g.state.founderId]: 100 }, result: { averageScore: 9, releasedDay: 3 } } as unknown as Project);
    expect(favouriteOf(g.state, e)).toBe(null);
  });

  // Pulido: someone who left before the game came out was credited as «—» on the results card.
  it('the credits keep the name of someone who left the studio (resigned or let go)', () => {
    const g = studio(3);
    const [, a, b] = g.state.empirians;
    resign(g.state, a!, () => {});
    expect(fire(g.state, b!.id, () => {})).toBeNull();
    expect(creditName(g.state, a!.id)).toBe('C1');
    expect(creditName(g.state, b!.id)).toBe('C2');
    expect(creditName(g.state, g.state.founderId)).toBe('A');
    expect(creditName(g.state, 'E-nobody')).toBeNull();
  });
});
