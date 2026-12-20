import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { autoplay } from '../../src/sim/autoplay';
import { loanWeek, activeLoans, bankOffers, dailyCosts, debtLeft, fundsCheck, instalment, isPayday, loanRate, loansWeekly, nextPayday, officeDaily, totalRepaid, upcomingBill } from '../../src/sim/systems/funds';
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
const B = K.bank;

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

describe('the bank (M5: several loans, interest on what is owed, weekly instalments)', () => {
  const offer = (g: Game, p: 'micro' | 'growth' | 'expansion') => bankOffers(g.state).find((o) => o.product === p)!;
  const released = (g: Game, n: number) => { for (let i = 0; i < n; i++) g.state.projects.push({ id: `P${i}`, result: { averageScore: 7 } } as never); };

  it('a new studio can borrow a little; bigger loans need a track record, never money alone', () => {
    const g = studio();
    expect(offer(g, 'micro').blocked).toBeNull();
    expect(offer(g, 'growth').blocked).toBe('loan_requirements');
    expect(offer(g, 'expansion').blocked).toBe('loan_requirements');
    g.state.company.money = 10_000_000; // money alone opens nothing
    expect(offer(g, 'growth').blocked).toBe('loan_requirements');
    released(g, B.products.growth.games);
    g.state.company.reputation = B.products.growth.rep;
    expect(offer(g, 'growth').blocked).toBeNull();
    expect(g.dispatch({ type: 'take_loan', product: 'expansion', amount: 20000 })).toEqual({ ok: false, error: 'loan_requirements' });
  });

  it('the amount is chosen between the limits; terms shown before signing are the ones signed', () => {
    const g = studio();
    const o = offer(g, 'micro');
    expect(g.dispatch({ type: 'take_loan', product: 'micro', amount: o.min - 500 })).toEqual({ ok: false, error: 'loan_amount' });
    expect(g.dispatch({ type: 'take_loan', product: 'micro', amount: o.max + 500 })).toEqual({ ok: false, error: 'loan_amount' });
    const money = g.state.company.money;
    expect(g.dispatch({ type: 'take_loan', product: 'micro', amount: 3000 }).ok).toBe(true);
    const l = g.state.company.loans![0]!;
    expect(g.state.company.money).toBe(money + 3000);
    expect(l).toMatchObject({ amount: 3000, rate: o.rate, weeks: o.weeks, weekly: instalment(3000, o.rate, o.weeks), principal: 3000, weeksLeft: o.weeks });
    expect(totalRepaid(3000, o.rate, o.weeks)).toBeGreaterThan(3000);
  });

  it('never free money: instalments pay interest on what is owed, then capital, and close the loan', () => {
    const g = studio();
    const o = offer(g, 'micro');
    g.dispatch({ type: 'take_loan', product: 'micro', amount: 6000 });
    g.state.company.money = 1_000_000; // isolate the instalments
    const ev = days(g, 7 * o.weeks + 7);
    expect(g.state.company.loans).toBeUndefined();
    expect(ev.some((e) => e.type === 'loan' && e.what === 'repaid')).toBe(true);
    const capital = g.state.company.books!.reduce((a, y) => a + (y.out.loan ?? 0), 0);
    const interest = g.state.company.books!.reduce((a, y) => a + (y.out.interest ?? 0), 0);
    expect(capital).toBeCloseTo(6000, 0);
    expect(interest).toBeGreaterThan(0);
    expect(capital + interest).toBe(totalRepaid(6000, o.rate, o.weeks));
    // Interest on what is still owed: less than a flat rate on the whole amount for the whole term.
    expect(interest).toBeLessThan(6000 * o.rate * (o.weeks / 52));
    expect(g.state.company.credit!.repaid).toBe(1);
  });

  it('several loans at once while the studio can pay them, up to a limit', () => {
    const g = studio();
    released(g, 10);
    g.state.company.reputation = 70;
    g.state.company.incomeWeeks = Array(12).fill(40_000); // a studio that sells well
    expect(g.dispatch({ type: 'take_loan', product: 'micro', amount: 4000 }).ok).toBe(true);
    expect(g.dispatch({ type: 'take_loan', product: 'growth', amount: 20000 }).ok).toBe(true);
    expect(g.dispatch({ type: 'take_loan', product: 'expansion', amount: 60000 }).ok).toBe(true);
    expect(g.state.company.loans).toHaveLength(3);
    expect(debtLeft(g.state)).toBe(84000);
    expect(offer(g, 'micro').blocked).toBe('loan_max');
    // Weekly instalments of all three, together.
    const before = g.state.company.money;
    const w = loansWeekly(g.state);
    loanWeek(g.state, () => {}); // one payday's instalments
    const paidLoans = g.state.company.books!.reduce((a, y) => a + (y.out.loan ?? 0) + (y.out.interest ?? 0), 0);
    expect(paidLoans).toBe(w);
    expect(before - g.state.company.money).toBeGreaterThanOrEqual(w);
  });

  it('what the bank lends depends on what comes in: the instalments must fit', () => {
    const g = studio();
    const poor = offer(g, 'micro').max;
    g.state.company.incomeWeeks = Array(12).fill(5000);
    const richer = offer(g, 'micro').max;
    expect(richer).toBeGreaterThan(poor);
    // Its instalment fits the capacity.
    expect(instalment(poor, offer(g, 'micro').rate, B.products.micro.weeks)).toBeLessThanOrEqual(B.capacityBase + 1);
    // Debt already taken leaves less room.
    g.state.company.incomeWeeks = [];
    g.dispatch({ type: 'take_loan', product: 'micro', amount: offer(g, 'micro').max });
    expect(offer(g, 'micro').blocked).toBe('loan_capacity');
  });

  it('terms follow the studio: in the red or with no game it costs more; a good name and record cost less', () => {
    const g = studio();
    const base = loanRate(g.state, 'micro');
    g.state.company.money = -100;
    expect(loanRate(g.state, 'micro')).toBeCloseTo(base + B.riskRed, 5);
    g.state.company.money = 1000;
    released(g, 1);
    expect(loanRate(g.state, 'micro')).toBeCloseTo(base - B.riskNoGames, 5);
    g.state.company.reputation = B.goodRepAt;
    g.state.company.credit = { repaid: 2, missed: 0, next: 3 };
    expect(loanRate(g.state, 'micro')).toBeLessThan(base - B.riskNoGames);
    g.state.company.credit = { repaid: 0, missed: 9, next: 3 };
    expect(loanRate(g.state, 'micro')).toBeCloseTo(B.products.micro.rate + B.goodRep + B.maxMissed, 5); // capped: no spiral
  });

  it('a payday the money does not cover is paid anyway, remembered, and mended by repaying', () => {
    const g = studio();
    g.dispatch({ type: 'take_loan', product: 'micro', amount: 3000 });
    g.state.company.money = 10;
    const ev = days(g, 7);
    expect(ev.some((e) => e.type === 'bills_warning')).toBe(true);
    expect(g.state.company.money).toBeLessThan(0);
    expect(g.state.company.credit!.missed).toBe(1);
    g.state.company.money = 100_000;
    expect(g.dispatch({ type: 'repay_loan', loanId: g.state.company.loans![0]!.id }).ok).toBe(true);
    expect(g.state.company.credit).toMatchObject({ repaid: 1, missed: 0 });
  });

  it('can be paid back early: the capital left, and the interest to come is saved', () => {
    const g = studio();
    g.dispatch({ type: 'take_loan', product: 'micro', amount: 4000 });
    g.state.company.money = 100_000;
    days(g, 7);
    const l = g.state.company.loans![0]!;
    expect(l.principal).toBeLessThan(4000);
    g.state.company.money = l.principal - 1;
    expect(g.dispatch({ type: 'repay_loan', loanId: l.id })).toEqual({ ok: false, error: 'not_enough_money' });
    g.state.company.money = l.principal + 10;
    expect(g.dispatch({ type: 'repay_loan', loanId: l.id }).ok).toBe(true);
    expect(g.state.company.money).toBe(10);
    expect(l.paid).toBeLessThan(totalRepaid(4000, l.rate, l.weeks));
    expect(g.dispatch({ type: 'repay_loan' })).toEqual({ ok: false, error: 'no_loan' });
  });

  it('a real choice, never free: it helps a broke studio, but costs its interest', () => {
    // Same seeds, same game. A: broke, borrows and spends 3000. B: the same cash of its own. C: broke, no budget.
    const seeds = [21, 22, 23, 24, 25, 26];
    const amount = 4000;
    const owed = (s: Game['state']) => (s.company.loans ?? []).reduce((a, l) => a + l.principal, 0);
    const net = (money: number, budget: number, loan: boolean) => seeds.reduce((a, seed) => {
      const r = autoplay({ seed, money, budget, days: 42, setup: loan ? [{ type: 'take_loan', product: 'micro', amount }] : [] });
      return a + r.state.company.money - owed(r.state);
    }, 0) / seeds.length;
    const borrowed = net(500, 3000, true);
    const own = net(500 + amount, 3000, false);
    const none = net(500, 0, false);
    expect(borrowed).toBeLessThan(own - 1); // the interest is paid
    expect(borrowed).toBeGreaterThan(none); // and still worth it for a game that needed the money
  });
});

describe('weekly bills (M5): salaries, office and living paid once a week', () => {
  it('every payday pays the past week exactly once, over several weeks and a year change, and across saves', () => {
    const g = studio();
    g.state.company.money = 1_000_000;
    g.state.empirians.push({ ...g.state.empirians[0]!, id: 'E-x', isFounder: false, salary: 700 } as never);
    const daily = officeDaily(g.state);
    const perDay = daily.rent + daily.upkeep + daily.tools + daily.living;
    g.state.day = 351; // two weeks before the end of year 1 (days 358 and 365 are paydays)
    let paid = 0, paydays = 0, salaries = 0;
    let game = g;
    while (game.state.day < 380) {
      for (let i = 0; i < SIM_CONFIG.ticksPerDay; i++) for (const e of game.tick()) if (e.type === 'bills_paid') { paid += e.office + e.living; salaries += e.salaries; paydays++; }
      // Save and load every few days: nothing is paid twice or skipped.
      if (game.state.day % 3 === 0) game = new Game(deserialize(serialize(game.state, { gameVersion: 't', savedAt: 't' })));
    }
    expect(paydays).toBe(4); // days 358, 365, 372, 379
    // 28 days of office and living (days 352–379), and four weeks of the salary (it may have risen meanwhile).
    expect(paid).toBe(Math.round(perDay * 28));
    expect(salaries).toBeGreaterThanOrEqual(700 * 4);
    expect(salaries).toBeLessThan(700 * 4 * 1.2);
    expect(isPayday(365) && isPayday(372) && !isPayday(366)).toBe(true);
    expect(nextPayday(366)).toBe(372);
    expect(nextPayday(365)).toBe(372);
  });

  it('the next bill is shown with its parts and warned about when the money will not cover it', () => {
    const g = studio();
    g.state.empirians.push({ ...g.state.empirians[0]!, id: 'E-x', isFounder: false, salary: 700 } as never);
    const bill = upcomingBill(g.state);
    expect(bill.salaries).toBe(700);
    expect(bill.total).toBe(bill.salaries + bill.rent + bill.upkeep + bill.tools + bill.living + bill.loans);
    g.state.company.money = 100;
    const ev = days(g, 7);
    const warn = ev.filter((e) => e.type === 'bills_warning');
    expect(warn).toHaveLength(1);
    expect(warn[0]).toMatchObject({ day: 8 });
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
  it('loans and the red survive a save; an old save without them loads as before', () => {
    const g = studio();
    g.dispatch({ type: 'take_loan', product: 'micro', amount: 2000 });
    g.state.company.redSince = 4;
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(back.company.loans).toEqual(g.state.company.loans);
    expect(back.company.redSince).toBe(4);
    const old = studio();
    const raw = JSON.parse(serialize(old.state, { gameVersion: 't', savedAt: 'x' }));
    delete raw.state.company.loan; delete raw.state.company.redSince; delete raw.state.company.loanFreeDay;
    const loaded = deserialize(JSON.stringify(raw));
    expect(activeLoans(loaded)).toEqual([]);
    expect(new Game(loaded).dispatch(start(1000)).ok).toBe(true);
  });

  it('v12 → v13: the single loan of an older save becomes one of the loans, same debt and instalment', () => {
    const g = studio();
    const st = JSON.parse(JSON.stringify(g.state));
    st.schemaVersion = 12;
    st.company.loan = { amount: 4000, owed: 3200, weekly: 400, day: 2 };
    const loaded = deserialize(serialize(st, { gameVersion: 't', savedAt: 'x' }));
    expect(loaded.company.loan).toBeUndefined();
    expect(loaded.company.loans).toEqual([expect.objectContaining({ product: 'legacy', amount: 4000, principal: 3200, weekly: 400, weeksLeft: 8, rate: 0 })]);
    // It is paid off in exactly the weeks it had left, for exactly what was owed.
    const game = new Game(loaded);
    game.state.company.money = 100_000;
    days(game, 7 * 8 + 1);
    expect(game.state.company.loans).toBeUndefined();
    const capital = game.state.company.books!.reduce((a, y) => a + (y.out.loan ?? 0), 0);
    expect(capital).toBe(3200);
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
