import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { BOOK_YEARS, book, bookYear, profitOf, TAX_FREE, TAX_RATE, taxFor, total, yearOf } from '../../src/sim/systems/finance';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { SimEvent } from '../../src/sim/core/events';

/** 0.31.0 (D-092): the studio's books and the year's closing. */
function play(seed: number, days: number) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  const start = g.state.company.money;
  const events: SimEvent[] = [];
  g.onUpdate((ev) => events.push(...ev));
  while (g.state.day < days) {
    const s = g.state;
    const d = s.pendingDecision;
    if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); continue; }
    if (!s.activeProjectId && !s.contracts.active) g.dispatch({ type: 'start_project', name: `P${s.projects.length}`, topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
    g.tick();
  }
  return { g, start, events };
}

describe('the books (D-092)', () => {
  it('every euro is written down: the books add up to the money', () => {
    const { g, start } = play(31, 800);
    const s = g.state;
    const net = (s.company.books ?? []).reduce((a, y) => a + profitOf(y), 0);
    expect(Math.abs(start + net - s.company.money)).toBeLessThan(1);
    expect(bookYear(s, 1)!.in.sales).toBeGreaterThan(0);
    expect(bookYear(s, 1)!.out.living).toBeGreaterThan(0);
  });

  it('the year closes once, on its first day after: profit, tax above the allowance (never the first year)', () => {
    const { g, events } = play(32, 365 * 2 + 3);
    const closed = events.filter((e) => e.type === 'year_closed') as Extract<SimEvent, { type: 'year_closed' }>[];
    expect(closed.map((e) => e.year)).toEqual([1, 2]);
    expect(closed[0]!.tax).toBe(0);
    const y2 = bookYear(g.state, 2)!;
    const before = total(y2.in) - (total(y2.out) - (y2.out.tax ?? 0));
    expect(closed[1]!.tax).toBe(Math.round(Math.max(0, before - TAX_FREE) * TAX_RATE));
    expect(g.state.ledger.some((l) => l.kind === 'finance')).toBe(true);
  });

  it('tax rules: nothing below the allowance or with losses; first year free', () => {
    expect(taxFor(TAX_FREE - 1, 3)).toBe(0);
    expect(taxFor(-5000, 3)).toBe(0);
    expect(taxFor(TAX_FREE + 10000, 1)).toBe(0);
    expect(taxFor(TAX_FREE + 10000, 2)).toBe(Math.round(10000 * TAX_RATE));
  });

  it('saves stay small: only the last years are kept; saved and loaded', () => {
    const s = createNewGame(1);
    for (let y = 1; y <= BOOK_YEARS + 5; y++) { s.day = (y - 1) * 365 + 10; book(s, 'sales', 1000); }
    expect(s.company.books!.length).toBe(BOOK_YEARS);
    expect(s.company.books![0]!.year).toBe(6);
    const back = deserialize(serialize(s, { gameVersion: 't', savedAt: 't' }));
    expect(back.company.books).toEqual(s.company.books);
    expect(yearOf(365)).toBe(1);
    expect(yearOf(366)).toBe(2);
  });

  it('a loaded old save without books keeps playing (no migration needed)', () => {
    const { g } = play(33, 40);
    delete g.state.company.books;
    const again = new Game(deserialize(serialize(g.state, { gameVersion: 't', savedAt: 't' })));
    for (let i = 0; i < 8 * 30; i++) { const d = again.state.pendingDecision; if (d) again.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0]!.id }); else again.tick(); }
    expect(again.state.company.books?.length).toBeGreaterThan(0);
  });
});

describe('yearly salary review (D-092)', () => {
  it('on each anniversary the salary rises to what they are worth (skills, studio fame) on their terms; never down; explained', async () => {
    const { marketSalary, salaryReview } = await import('../../src/sim/systems/team');
    const g = new Game(createNewGame(41));
    g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
    const s = g.state;
    const f = s.empirians[0]!;
    // B2 (D-205): paid what they were worth when they agreed (deal 1): the review follows their full worth.
    const e = { ...JSON.parse(JSON.stringify(f)), id: 'E-x', name: 'X', salary: 400, hiredDay: 1, skills: { tech: 7, design: 6, creativity: 5, management: 3 }, hr: { deal: 1 } };
    s.empirians.push(e);
    s.company.reputation = 20;
    const low = marketSalary(s, e);
    s.company.reputation = 90;
    const high = marketSalary(s, e);
    expect(high).toBeGreaterThan(low);
    const evs: SimEvent[] = [];
    salaryReview(s, e, (x) => evs.push(x));
    expect(e.salary).toBe(high);
    expect(evs.some((x) => x.type === 'salary_raise')).toBe(true);
    expect(s.ledger.some((l) => l.text.key === 'ledger.team.raise')).toBe(true);
    s.company.reputation = 0;
    salaryReview(s, e, () => {});
    expect(e.salary).toBe(high); // never down
    salaryReview(s, f, () => {}); // the founder has no salary
    expect(f.salary).toBeUndefined();
    // B2 (D-205): hired for less than their worth (deal 0.8) → the review keeps that share; no jump to full value.
    const c = { ...JSON.parse(JSON.stringify(e)), id: 'E-y', name: 'Y', salary: 300, hr: { deal: 0.8 } };
    s.empirians.push(c);
    s.company.reputation = 90;
    salaryReview(s, c, () => {});
    expect(c.salary).toBe(Math.round((marketSalary(s, c) * 0.8) / 10) * 10);
    expect(c.salary).toBeLessThan(marketSalary(s, c));
  });
});
