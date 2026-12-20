import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { autoplay } from '../../src/sim/autoplay';
import { dailyCosts, fundsCheck, loanOffer } from '../../src/sim/systems/funds';
import { planFunds, type Command } from '../../src/sim/commands';
import { deserialize, serialize } from '../../src/sim/save/save';
import { SIM_CONFIG } from '../../src/sim/config';
import { OFFICE_SIZES } from '../../src/content/officeSizes';
import type { SimEvent } from '../../src/sim/core/events';

/** D-137: a studio can't spend the money it needs for salaries; a loan is the explicit way out; the red is a state, not a game over. */
function studio(seed = 3): Game {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g;
}
const start = (budget: number, days = 42): Extract<Command, { type: 'start_project' }> => ({ type: 'start_project', name: 'X', topicId: 'space-farm', size: 'small', focus: 0.4, budget, days, price: 10 } as Extract<Command, { type: 'start_project' }>);
function days(g: Game, n: number): SimEvent[] {
  const ev: SimEvent[] = [];
  for (let i = 0; i < n * SIM_CONFIG.ticksPerDay; i++) ev.push(...g.tick());
  return ev;
}
const K = SIM_CONFIG.funds;

describe('funding a project', () => {
  it('daily costs add living, rent, office, tools and salaries', () => {
    const g = studio();
    const base = dailyCosts(g.state);
    expect(base).toBeGreaterThanOrEqual(SIM_CONFIG.economy.dailyLivingCost);
    g.state.empirians.push({ ...g.state.empirians[0]!, id: 'E-x', isFounder: false, salary: 700 } as never);
    expect(dailyCosts(g.state)).toBe(base + 100);
    g.state.office.size = 'hq';
    expect(dailyCosts(g.state)).toBe(base + 100 + OFFICE_SIZES.hq.rent);
  });

  it('a plan that would leave no money for the first days is refused, with nothing changed', () => {
    const g = studio();
    const money = g.state.company.money;
    const reserve = dailyCosts(g.state) * K.reserveDays;
    const tooMuch = money - reserve + 100;
    expect(planFunds(g.state, start(tooMuch)).short).toBe(100);
    expect(g.dispatch(start(tooMuch))).toEqual({ ok: false, error: 'no_reserve' });
    expect(g.state.projects).toHaveLength(0);
    expect(g.state.company.money).toBe(money);
    expect(g.dispatch(start(money - reserve)).ok).toBe(true);
  });

  it('a short project needs a shorter reserve (never more days than it lasts)', () => {
    const g = studio();
    expect(fundsCheck(g.state, 1000, 0, 7).days).toBe(7);
    expect(fundsCheck(g.state, 1000, 0, 200).days).toBe(K.reserveDays);
  });

  it('money that comes in with the plan (an advance) counts', () => {
    const g = studio();
    const c = fundsCheck(g.state, g.state.company.money, 2000, 42);
    expect(c.short).toBe(Math.max(0, c.reserve - 2000));
  });

  it('no deadlock: a plan that spends nothing can always start, even broke or in debt', () => {
    for (const money of [300, 0, -800]) {
      const g = studio();
      g.state.company.money = money;
      expect(g.dispatch(start(0)).ok).toBe(true);
      expect(g.dispatch(start(0)).ok).toBe(false); // (one game at a time, as before)
    }
  });

  it('a broke solo studio makes a game with no budget, releases it and recovers', () => {
    const r = autoplay({ seed: 11, money: 0, budget: 0, days: 42 });
    expect(r.revenue).toBeGreaterThan(0);
    expect(r.state.setupComplete).toBe(true);
  });

  it('a new salary needs two weeks of costs in the bank', () => {
    const g = studio();
    const s = g.state;
    let desk = false;
    for (let z = 0; z < s.office.d && !desk; z++) for (let x = 0; x < s.office.w && !desk; x++) for (const rot of [0, 1, 2, 3] as const) if (!desk) desk = g.dispatch({ type: 'buy_item', defId: 'desk_basic', x, z, rot }).ok;
    expect(desk).toBe(true);
    s.hiring.candidates.push({ id: 'H', name: 'B', appearance: { ...DEFAULT_APPEARANCE }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 4 }, trait: 'curious', salary: 700, expiresDay: 99 } as never);
    s.company.money = 800; // enough for the first week, not for the next two
    expect(g.dispatch({ type: 'hire', candidateId: 'H' })).toEqual({ ok: false, error: 'hire_reserve' });
    s.company.money = (dailyCosts(s) + 100) * K.reserveDays;
    expect(g.dispatch({ type: 'hire', candidateId: 'H' }).ok).toBe(true);
  });
});

describe('the bank loan', () => {
  it('only when money is short, one at a time', () => {
    const g = studio();
    expect(loanOffer(g.state)).toEqual({ blocked: 'loan_not_needed' });
    expect(g.dispatch({ type: 'take_loan' })).toEqual({ ok: false, error: 'loan_not_needed' });
    g.state.company.money = 500;
    const o = loanOffer(g.state);
    expect('amount' in o && o.amount).toBe(K.loanBase);
    expect(g.dispatch({ type: 'take_loan' }).ok).toBe(true);
    expect(g.state.company.money).toBe(500 + K.loanBase);
    expect(g.dispatch({ type: 'take_loan' })).toEqual({ ok: false, error: 'loan_active' });
  });

  it('never free money: it is paid back with interest, week by week, then a pause before the next', () => {
    const g = studio();
    g.state.company.money = 0;
    g.dispatch({ type: 'take_loan' });
    const l = { ...g.state.company.loan! };
    expect(l.owed).toBe(Math.round(l.amount * (1 + K.loanRate)));
    g.state.company.money = 100_000; // isolate the instalments
    const before = g.state.company.money;
    const ev = days(g, 7 * K.loanWeeks + 7);
    expect(g.state.company.loan).toBeUndefined();
    expect(ev.some((e) => e.type === 'loan' && e.what === 'repaid')).toBe(true);
    const books = g.state.company.books!.reduce((a, y) => a + (y.out.loan ?? 0), 0);
    expect(books).toBe(l.owed);
    expect(books).toBeGreaterThan(l.amount);
    expect(before - g.state.company.money).toBeGreaterThan(l.owed - 1); // (and the usual costs)
    g.state.company.money = 0;
    expect(loanOffer(g.state)).toEqual({ blocked: 'loan_cooldown' });
  });

  it('it grows with the studio, up to a cap', () => {
    const g = studio();
    g.state.company.money = 0;
    for (let i = 0; i < 40; i++) g.state.projects.push({ id: `P${i}`, result: { averageScore: 7 } } as never);
    const o = loanOffer(g.state);
    expect('amount' in o && o.amount).toBe(K.loanMax);
  });

  it('can be paid back early (no discount), only with the money', () => {
    const g = studio();
    g.state.company.money = 0;
    g.dispatch({ type: 'take_loan' });
    const owed = g.state.company.loan!.owed;
    expect(g.dispatch({ type: 'repay_loan' })).toEqual({ ok: false, error: 'not_enough_money' });
    g.state.company.money = owed + 10;
    expect(g.dispatch({ type: 'repay_loan' }).ok).toBe(true);
    expect(g.state.company.money).toBe(10);
    expect(g.dispatch({ type: 'repay_loan' })).toEqual({ ok: false, error: 'no_loan' });
  });

  it('a real choice, never free: it helps a broke studio, but costs its interest', () => {
    // Same seeds, same game. A: broke, borrows and spends 3000. B: the same cash of its own. C: broke, no budget.
    const seeds = [21, 22, 23, 24, 25, 26];
    const net = (money: number, budget: number, loan: boolean) => seeds.reduce((a, seed) => {
      const r = autoplay({ seed, money, budget, days: 42, setup: loan ? [{ type: 'take_loan' }] : [] });
      return a + r.state.company.money - (r.state.company.loan?.owed ?? 0);
    }, 0) / seeds.length;
    const borrowed = net(500, 3000, true);
    const own = net(500 + K.loanBase, 3000, false);
    const none = net(500, 0, false);
    expect(borrowed).toBeLessThan(own - K.loanBase * K.loanRate * 0.9); // the interest is paid
    expect(borrowed).toBeGreaterThan(none); // and still worth it for a game that needed the money
  });
});

describe('in the red', () => {
  it('told once on entry, reminded every month, the team worries, and nothing closes', () => {
    const g = studio();
    const calm = studio();
    g.state.company.money = -2000;
    calm.state.company.money = 100_000;
    const ev = days(g, 65);
    days(calm, 65);
    const red = ev.filter((e) => e.type === 'red_numbers');
    expect(red.filter((e) => e.type === 'red_numbers' && e.what === 'in')).toHaveLength(1);
    expect(red.filter((e) => e.type === 'red_numbers' && e.what === 'still').length).toBe(2);
    expect(g.state.company.redSince).toBeDefined();
    expect(g.state.empirians[0]!.morale).toBeLessThan(calm.state.empirians[0]!.morale - 3);
    expect(g.state.setupComplete).toBe(true);
    // Paid things stay closed; a game with no budget does not.
    expect(g.dispatch(start(500)).ok).toBe(false);
    expect(g.dispatch(start(0)).ok).toBe(true);
    // Out of the red.
    g.state.company.money = 50_000;
    const out = days(g, 1).filter((e) => e.type === 'red_numbers');
    expect(out).toEqual([expect.objectContaining({ what: 'out' })]);
    expect(g.state.company.redSince).toBeUndefined();
  });
});

describe('saves', () => {
  it('a loan and the red survive a save; an old save without them loads as before', () => {
    const g = studio();
    g.state.company.money = 0;
    g.dispatch({ type: 'take_loan' });
    g.state.company.redSince = 4;
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(back.company.loan).toEqual(g.state.company.loan);
    expect(back.company.redSince).toBe(4);
    const old = studio();
    const raw = JSON.parse(serialize(old.state, { gameVersion: 't', savedAt: 'x' }));
    delete raw.state.company.loan; delete raw.state.company.redSince; delete raw.state.company.loanFreeDay;
    const loaded = deserialize(JSON.stringify(raw));
    expect(loanOffer(loaded)).toEqual({ blocked: 'loan_not_needed' });
    expect(new Game(loaded).dispatch(start(1000)).ok).toBe(true);
  });
});

describe('the funds check counts the prototype (D-143 review)', () => {
  it('a prototype adds its cost to what the start takes', async () => {
    const { planFunds } = await import('../../src/sim/commands');
    const { prototypeCost } = await import('../../src/sim/systems/features');
    const { createNewGame } = await import('../../src/sim/state');
    const s = createNewGame(3);
    const cmd = { type: 'start_project' as const, name: 'A', topicId: 'kart', size: 'small' as const, focus: 0.5, budget: 500, days: 42, price: 9.99 };
    expect(planFunds(s, { ...cmd, prototype: true }).cost - planFunds(s, cmd).cost).toBe(prototypeCost(s));
  });
});
