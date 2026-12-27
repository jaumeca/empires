import type { GameState } from '../model/state';
import { dailyCosts } from './funds';
import { SIM_CONFIG } from '../config';
import { yearOf } from '../core/calendar';

/**
 * The studio's books (0.31.0, D-092): every euro that comes in or goes out,
 * by year and by category, so the player can see where the money comes from
 * and where it goes (finance window). Only the last BOOK_YEARS years are kept
 * (saves stay small). Changing money through `book()` is the only bookkeeping
 * rule; the amounts are exactly the ones the systems already used.
 */
export type BookCat =
  | 'sales' | 'contracts' | 'support' | 'events' | 'deals'
  | 'living' | 'salaries' | 'running' | 'budgets' | 'office' | 'research' | 'marketing' | 'editions' | 'platforms' | 'tax' | 'label' | 'commissions' | 'distribution' | 'loan' | 'interest' | 'other'
  // HW (D-189/D-187): engine licences (paid and earned) and the hardware business.
  | 'licences' | 'hardware'
  // D-218: buying, running and selling rival studios (and what their games pay).
  | 'acquisitions';
export const BOOK_IN: readonly BookCat[] = ['sales', 'hardware', 'licences', 'distribution', 'contracts', 'commissions', 'deals', 'support', 'label', 'events', 'loan', 'other'];
export const BOOK_OUT: readonly BookCat[] = ['living', 'salaries', 'running', 'budgets', 'office', 'research', 'hardware', 'licences', 'marketing', 'editions', 'platforms', 'distribution', 'label', 'commissions', 'events', 'tax', 'loan', 'interest', 'other'];
export const BOOK_YEARS = 25;
export interface BookYear { year: number; in: Partial<Record<BookCat, number>>; out: Partial<Record<BookCat, number>> }

/** Year of the studio (1 = days 1–365); M4: from the shared calendar. */
export { yearOf };
const r2 = (x: number) => Math.round(x * 100) / 100;

/** Change the studio's money and write it in the books. */
export function book(s: GameState, cat: BookCat, delta: number): void {
  if (!delta) return;
  s.company.money += delta;
  // M5: what comes in this week (a loan is not income: the bank looks at the studio's own money).
  if (delta > 0 && cat !== 'loan') s.company.weekIncome = (s.company.weekIncome ?? 0) + delta;
  const row = bookYear(s, yearOf(s.day), true)!;
  const side = delta > 0 ? row.in : row.out;
  side[cat] = (side[cat] ?? 0) + Math.abs(delta);
}

export function bookYear(s: GameState, year: number, create = false): BookYear | null {
  const b = (s.company.books ??= []);
  let row = b.find((x) => x.year === year) ?? null;
  if (!row && create) {
    row = { year, in: {}, out: {} };
    b.push(row);
    b.sort((x, y) => x.year - y.year);
    while (b.length > BOOK_YEARS) b.shift();
  }
  return row;
}

export const total = (side: Partial<Record<BookCat, number>>) => r2(Object.values(side).reduce<number>((a, v) => a + (v ?? 0), 0));
export function profitOf(row: BookYear | null): number {
  return row ? r2(total(row.in) - total(row.out)) : 0;
}

/** Average fixed cost per 30 days (living, salaries, running costs), from the last 365 days of books. */
export function monthlyFixed(s: GameState): number {
  const salaries = s.empirians.reduce((a, e) => a + (e.salary ?? 0), 0) * (30 / 7);
  const row = bookYear(s, yearOf(s.day));
  const daysIn = ((Math.max(1, s.day) - 1) % 365) + 1;
  const running = row ? ((row.out.running ?? 0) + (row.out.living ?? 0)) / daysIn * 30 : 0;
  return Math.round(salaries + running);
}

/**
 * EC (D-193): recurring versus one-off spending, and a plain forecast. Recurring: what is paid whatever the
 * studio does (living, salaries, the office and its running costs, tool licences, loan instalments and interest).
 * One-off: the choices (budgets, marketing, research projects, hardware, editions, platforms, events…).
 */
export const RECURRING_OUT: readonly BookCat[] = ['living', 'salaries', 'running', 'office', 'loan', 'interest'];
export function financeOutlook(s: GameState): { recurringMonth: number; recurringYear: number; oneOffYear: number; incomeMonth: number; netMonth: number; months: number | null } {
  const row = bookYear(s, yearOf(s.day));
  const recurringYear = row ? RECURRING_OUT.reduce((a, c) => a + (row.out[c] ?? 0), 0) : 0;
  const oneOffYear = row ? total(row.out) - recurringYear - (row.out.tax ?? 0) : 0;
  // Living, office rent and upkeep, tool licences, salaries and loan instalments, as a month (known from day one).
  const recurringMonth = Math.round(dailyCosts(s) * 30);
  // The income of the last weeks (what the bank looks at), as a month.
  const w = s.company.incomeWeeks ?? [];
  const incomeMonth = w.length ? Math.round((w.reduce((a, b) => a + b, 0) / w.length) * (30 / 7)) : 0;
  const netMonth = incomeMonth - recurringMonth;
  // How long the money lasts at this pace (null: it grows, or nothing is spent).
  const months = netMonth < 0 ? Math.floor(Math.max(0, s.company.money) / -netMonth) : null;
  return { recurringMonth, recurringYear, oneOffYear, incomeMonth, netMonth, months };
}

// ------------------------------------------------------------ closing the year
/** Tax on the year's profit above an allowance; never in the first year (D-062: the simple start). */
export const TAX_RATE = SIM_CONFIG.economy.taxRate;
export const TAX_FREE = SIM_CONFIG.economy.taxFree;
export function taxFor(profit: number, year: number): number {
  const k = SIM_CONFIG.economy;
  return year < 2 ? 0 : Math.round(Math.max(0, profit - k.taxFree) * k.taxRate);
}

/**
 * Daily: on the first day of a new year, close the previous one: its profit,
 * the tax on it (written in that year's books), a line in the history and an
 * event for the year's summary.
 */
export function closeYear(s: GameState, emit: (e: { type: 'year_closed'; year: number; income: number; costs: number; profit: number; tax: number; severity: 'important' }) => void, record: (year: number, profit: number, tax: number) => void): void {
  if (s.day <= 1 || (s.day - 1) % 365 !== 0) return;
  const year = yearOf(s.day - 1);
  const row = bookYear(s, year, true)!;
  if (row.out.tax !== undefined) return; // already closed (a loaded save)
  const profit = profitOf(row);
  const tax = taxFor(profit, year);
  row.out.tax = tax;
  s.company.money -= tax;
  record(year, profit, tax);
  emit({ type: 'year_closed', year, income: total(row.in), costs: total(row.out), profit: profitOf(row), tax, severity: 'important' });
}

// ------------------------------------------------------------ 0.38.0: where the money comes from
/**
 * What a released game brought in and what it cost (read-only, for the finance
 * window): sales at home, abroad and its fee if made to order, against its
 * production budget and its team's hours (approximate: today's salaries of the
 * people in its credits; someone who left is not counted).
 */
export function gameEconomics(s: GameState, p: GameState['projects'][number]): { income: number; production: number; team: number; profit: number } {
  const r = p.result;
  // Abroad: the distributor's advance, what came after it, minus the costs of going alone.
  const abroad = Object.values(r?.territories ?? {}).reduce((a, t) => a + t.advance + t.earned - (t.cost ?? 0), 0);
  const fee = p.commission ? p.commission.upfront + (p.commission.paid ?? 0) : 0;
  const advance = p.deal && !p.commission ? p.deal.advance : 0;
  const income = Math.round((r?.revenue ?? 0) + abroad + fee + advance);
  const production = Math.round(p.spent);
  const hourly = (id: string) => (s.empirians.find((e) => e.id === id)?.salary ?? 0) / (7 * SIM_CONFIG.ticksPerDay);
  const team = Math.round(Object.entries(p.crew ?? {}).reduce((a, [id, h]) => a + h * hourly(id), 0));
  return { income, production, team, profit: income - production - team };
}

/** The studio's investments so far: what went in and what came back (from the books, all kept years). */
export function investments(s: GameState): { research: number; labelIn: number; labelBack: number; abroadCost: number; abroadBack: number; rights: number } {
  const b = s.company.books ?? [];
  const sum = (side: 'in' | 'out', cat: BookCat) => Math.round(b.reduce((a, y) => a + (y[side][cat] ?? 0), 0));
  return {
    research: sum('out', 'research'),
    labelIn: sum('out', 'label'), labelBack: sum('in', 'label'),
    abroadCost: sum('out', 'distribution'), abroadBack: sum('in', 'distribution'),
    rights: Math.round(s.projects.filter((p) => p.commission?.rightsBack).length ? sum('out', 'commissions') : 0),
  };
}
