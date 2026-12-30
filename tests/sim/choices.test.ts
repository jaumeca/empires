import { describe, expect, it } from 'vitest';
import { SIM_CONFIG } from '../../src/sim/config';
import { identityPrice, identityTail, identityReach } from '../../src/sim/systems/identity';
import { basePlan, playChoice, SOLO_SMALL, TEAM_MEDIUM, type ChoiceStudio, type Start } from '../../tools/sim-runner/choices';
import type { Project } from '../../src/sim/model/state';

/**
 * D-231 (owner's note «más importancia a la hora de hacer elecciones en crear juegos»): the creative
 * choices change the game for real, each one wins somewhere and none wins everywhere.
 * Measured with tools/sim-runner/choices.report.ts (paired seeds; the same studio and market for every plan).
 */
const SEEDS = [7300, 7301, 7302, 7303, 7304, 7305];
const avg = (st: ChoiceStudio, plan: (b: Start) => Start) => {
  const rows = SEEDS.map((sd) => playChoice(sd, st, () => plan(basePlan(st)))!);
  return { score: rows.reduce((a, r) => a + r.score, 0) / rows.length, money: rows.reduce((a, r) => a + r.money, 0) / rows.length, rows };
};
const TIGHT: ChoiceStudio = { ...SOLO_SMALL, days: 35 };

describe('D-231: each audience is a different market', () => {
  const p = (audience?: 'family' | 'core', direction?: 'accessible' | 'deep' | 'experimental') => ({ audience, direction } as unknown as Project);
  it('families: many more buyers, a lower fair price, a shorter life; demanding players: fewer, who pay more and stay', () => {
    expect(identityReach(p('family'))).toBeGreaterThan(1.1);
    expect(identityPrice(p('family'))).toBeLessThan(1);
    expect(identityTail(p('family'))).toBeLessThan(1);
    expect(identityReach(p('core'))).toBeLessThan(0.8);
    expect(identityPrice(p('core'))).toBeGreaterThan(1.2);
    expect(identityTail(p('core'))).toBeGreaterThan(1.2);
    expect(identityTail(p(undefined, 'deep'))).toBeGreaterThan(1);
    expect([identityReach(p()), identityPrice(p()), identityTail(p())]).toEqual([1, 1, 1]);
  });
  it('a deep game breaks more and an accessible one less (a cost a big team cannot hide)', () => {
    const D = SIM_CONFIG.identity.direction;
    expect(D.deep!.bugs).toBeGreaterThan(1);
    expect(D.accessible!.bugs).toBeLessThan(1);
  });
});

describe('D-231: no dominant creative choice (paired seeds)', () => {
  it('with time to spare, a deep game scores higher than an accessible one; with a tight deadline, the other way round', () => {
    const roomy = { deep: avg(TEAM_MEDIUM, (b) => ({ ...b, direction: 'deep' })), acc: avg(TEAM_MEDIUM, (b) => ({ ...b, direction: 'accessible' })) };
    expect(roomy.deep.score).toBeGreaterThan(roomy.acc.score + 0.15);
    const tight = { deep: avg(TIGHT, (b) => ({ ...b, direction: 'deep' })), acc: avg(TIGHT, (b) => ({ ...b, direction: 'accessible' })), none: avg(TIGHT, (b) => b) };
    expect(tight.acc.score).toBeGreaterThan(tight.deep.score + 0.3);
    expect(tight.acc.money).toBeGreaterThan(tight.deep.money);
    expect(tight.deep.money).toBeLessThan(tight.none.money); // a deep game on a rushed schedule is a mistake
  }, 300000);

  it('demanding players with a deep game at a full price pay off for a capable team; the same audience for a rushed solo game does not', () => {
    const team = { core: avg(TEAM_MEDIUM, (b) => ({ ...b, audience: 'core', direction: 'deep' })), all: avg(TEAM_MEDIUM, (b) => b) };
    expect(team.core.money).toBeGreaterThan(team.all.money);
    const solo = { core: avg(TIGHT, (b) => ({ ...b, audience: 'core', direction: 'deep' })), all: avg(TIGHT, (b) => b) };
    expect(solo.core.money).toBeLessThan(solo.all.money);
  }, 300000);

  it('families want it cheaper: for them a lower price beats the full one', () => {
    const full = avg(TEAM_MEDIUM, (b) => ({ ...b, audience: 'family', price: 19.99 }));
    const cheap = avg(TEAM_MEDIUM, (b) => ({ ...b, audience: 'family', price: 14.99 }));
    expect(cheap.money).toBeGreaterThan(full.money);
  }, 300000);

  it('experimental is a bet: the same plan scores very differently from game to game', () => {
    const exp = avg(TEAM_MEDIUM, (b) => ({ ...b, direction: 'experimental' }));
    const none = avg(TEAM_MEDIUM, (b) => b);
    const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
    expect(spread(exp.rows.map((r) => r.score))).toBeGreaterThan(spread(none.rows.map((r) => r.score)) + 0.8);
  }, 300000);
});
