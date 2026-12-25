import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/sim/state';
import { famePar, formulaFatigue } from '../../src/sim/systems/economy';
import { genStartDay } from '../../src/sim/systems/techgen';
import { EC } from '../../src/sim/ecConfig';
import type { GameState, Project } from '../../src/sim/model/state';

/** R-021 (D-200): the late game keeps asking for something — fame must be kept, and a formula tires. */
let n = 0;
function released(s: GameState, topicId: string, extra: Partial<Project> = {}): void {
  n++;
  s.projects.push({ id: `P-f${n}`, name: `G${n}`, topicId, size: 'small', phase: 'released', features: [], crew: {}, result: { releasedDay: n, averageScore: 7, totalUnits: 1, explanation: [], reviews: [] }, ...extra } as unknown as Project);
}

describe('R-021: fame and formula', () => {
  it('a young or modest studio keeps the old par (5); a famous one must score up to 8 to stay famous', () => {
    expect(famePar(0)).toBe(5);
    expect(famePar(EC.fameFrom)).toBe(5);
    expect(famePar(80)).toBeCloseTo(6.5);
    expect(famePar(100)).toBe(8);
    expect(famePar(140)).toBe(8);
  });

  it('the same topic again tires the players only in a mature market, and variety clears it', () => {
    const s = createNewGame(3);
    for (let i = 0; i < 4; i++) released(s, 'pirates');
    s.day = 10;
    expect(formulaFatigue(s, 'pirates')).toBe(0); // G1: the market is still discovering games
    s.day = genStartDay(2) + 1;
    expect(formulaFatigue(s, 'pirates')).toBeCloseTo(4 * EC.formulaPerRepeat * 0.5);
    s.day = genStartDay(3) + 1;
    expect(formulaFatigue(s, 'pirates')).toBeCloseTo(4 * EC.formulaPerRepeat);
    expect(formulaFatigue(s, 'kart')).toBe(0);
    for (let i = 0; i < 6; i++) released(s, 'pirates');
    expect(formulaFatigue(s, 'pirates')).toBe(EC.formulaCap); // capped
    for (let i = 0; i < EC.formulaWindow; i++) released(s, ['kart', 'robots', 'castles', 'cooking', 'football'][i]!);
    expect(formulaFatigue(s, 'pirates')).toBe(0); // only the last few games count
    released(s, 'kart', { commission: { clientId: 'x' } } as Partial<Project>);
    expect(formulaFatigue(s, 'kart')).toBeCloseTo(EC.formulaPerRepeat); // games made to order do not count
  });
});
