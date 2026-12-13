import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { recentEditions, startSupport, supportTick } from '../../src/sim/systems/products';
import { SIM_CONFIG } from '../../src/sim/config';
import type { GameState, Project } from '../../src/sim/model/state';

/** 0.38.0 (D-119): players tire of re-releases — an occasional special edition keeps its push, a flood of them does not. */
const K = SIM_CONFIG.products;
function studio() {
  const g = new Game(createNewGame(919));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 1_000_000;
  g.state.day = 2000;
  return g.state;
}
const classic = (s: GameState, id: string, sup: Record<string, number> = {}) => {
  const p = { id, name: id, topicId: 'kart', size: 'small', phase: 'released', focus: 0.5, bugs: { hidden: 0, known: 0, fixed: 0 }, result: { averageScore: 8.5, releasedDay: 100, revenue: 1, weeklySales: [100], totalUnits: 100, price: 9.99, reviews: [], explanation: [], salesEnded: true, support: { patches: 0, updates: 0, ...sup } } } as unknown as Project;
  s.projects.push(p);
  return p;
};
/** Make a remaster of this game from start to end; returns its push. */
const remaster = (s: GameState, p: Project) => {
  expect(startSupport(s, p.id, 'remaster')).toBeNull();
  s.support!.done = s.support!.work;
  supportTick(s, s.empirians[0]!, () => {});
  return p.result!.updateWave!.strength;
};

describe('re-release fatigue (D-119)', () => {
  it('counts the special editions of the last year only', () => {
    const s = studio();
    classic(s, 'a', { remastered: 1900 });
    classic(s, 'b', { definitive: 1500, collection: 1990 });
    expect(recentEditions(s)).toBe(2);
  });

  it('the first special edition in a year keeps its full push; each recent one weakens the next', () => {
    const s = studio();
    const first = remaster(s, classic(s, 'one'));
    expect(first).toBeCloseTo(K.remasterWave);
    const second = remaster(s, classic(s, 'two'));
    expect(second).toBeCloseTo(K.remasterWave * K.editionFatigue);
    const third = remaster(s, classic(s, 'three'));
    expect(third).toBeCloseTo(K.remasterWave * K.editionFatigue ** 2);
    // A year later the public has forgotten: full push again.
    s.day += 366;
    expect(remaster(s, classic(s, 'four'))).toBeCloseTo(K.remasterWave);
  });
});
