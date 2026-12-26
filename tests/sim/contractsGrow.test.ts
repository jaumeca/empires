import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { grantUnlock } from '../../src/sim/systems/progress';
import { contractsDay, CONTRACT_KINDS, BIG_CLIENTS } from '../../src/sim/systems/contracts';
import type { ContractOffer, Empirian } from '../../src/sim/model/state';

/** B5 (D-208): client work grows with the studio, without becoming easy money. */
function studio(people: number, seed = 2400) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  grantUnlock(g.state, 'contracts');
  const f = g.state.empirians[0]!;
  for (let i = 1; i < people; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-c${i}`, name: `C${i}`, hiredDay: 1, salary: 400 });
  return g;
}
/** Many weekly refreshes: every offer the studio is shown. */
function offers(people: number): ContractOffer[] {
  const out: ContractOffer[] = [];
  for (let sd = 0; sd < 12; sd++) {
    const g = studio(people, 2400 + sd);
    for (let w = 0; w < 10; w++) {
      g.state.contracts.offers = [];
      g.state.contracts.nextRefreshDay = g.state.day;
      contractsDay(g.state);
      out.push(...g.state.contracts.offers);
      g.state.day += 7;
    }
  }
  return out;
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('contracts that grow with the studio (B5, D-208)', () => {
  const solo = offers(1), mid = offers(3), big = offers(8);
  it('a founder alone gets the small jobs only, in their usual sizes', () => {
    expect(solo.length).toBeGreaterThan(20);
    const small = CONTRACT_KINDS.filter((k) => k.minTeam <= 1).map((k) => k.id as string);
    expect(solo.every((o) => small.includes(o.kind))).toBe(true);
    expect(Math.max(...solo.map((o) => o.work))).toBeLessThanOrEqual(190);
    expect(solo.every((o) => !(BIG_CLIENTS as readonly string[]).includes(o.clientId))).toBe(true);
  });
  it('a bigger team is offered bigger jobs (ports, backends) and bigger clients', () => {
    expect(mean(big.map((o) => o.work))).toBeGreaterThan(mean(solo.map((o) => o.work)) * 2);
    expect(mid.some((o) => o.kind === 'game_port')).toBe(true);
    expect(big.some((o) => o.kind === 'backend')).toBe(true);
    expect(big.some((o) => (BIG_CLIENTS as readonly string[]).includes(o.clientId))).toBe(true);
  });
  it('the pay per point of work does not grow: bigger, not easier', () => {
    const rate = (os: ContractOffer[]) => mean(os.map((o) => o.payment / o.work));
    expect(rate(big)).toBeLessThan(rate(solo) * 1.05);
    expect(rate(big)).toBeGreaterThan(rate(solo) * 0.9);
  });
});
