import type { GameState, Project, ProjectResult } from '../model/state';

/**
 * D-224: the games on sale and what each brings in — the owner asked to see, somewhere on the
 * game screen, «the games being sold right now and the money they are leaving». Every weekly
 * source of a game's money (its launch weeks, its long tail, an update's wave, a port, its
 * share abroad) notes it here; the week before is kept to show whether it is going up or down.
 * Read-only for the interface (sellingNow); nothing here changes the economy.
 */

const r2 = (n: number) => Math.round(n * 100) / 100;
/** G2 (D-233): weeks of history kept per game (enough for the shape of its sales; the full numbers are in its results). */
export const HISTORY_WEEKS = 16;

/** Adds to what this game made this week (a new week starts the count again, keeping the last one). */
export function noteWeekRevenue(state: GameState, r: ProjectResult, amount: number): void {
  if (!(amount > 0)) return;
  // G2 (D-233): a week is seven days from its first money (sources counted on other days of it join it: abroad, a port).
  if (r.weekDay === undefined || state.day - r.weekDay >= 7) {
    // G2 (D-233): the week that closes joins the history (a quiet week in between counts as nothing, at most a few).
    if (r.weekDay !== undefined) {
      const gap = Math.min(3, Math.max(0, Math.floor((state.day - r.weekDay) / 7) - 1));
      r.revenueWeeks = [...(r.revenueWeeks ?? []), Math.round(r.weekRevenue ?? 0), ...Array<number>(gap).fill(0)].slice(-HISTORY_WEEKS); // whole euros: a shape, not an account
    }
    // The week before only counts if it really was the week before (a quiet week in between means nothing came in).
    r.prevWeekRevenue = r.weekDay !== undefined && state.day - r.weekDay <= 7 ? r.weekRevenue ?? 0 : 0;
    r.weekRevenue = 0;
    r.weekDay = state.day;
  }
  r.weekRevenue = r2((r.weekRevenue ?? 0) + amount);
}

export interface SellingGame {
  projectId: string;
  /** What it brought in its last week of sales (0 the days before its first week closes). */
  week: number;
  /** The week before (to say whether it goes up or down). */
  prev: number;
  /** All it has made for the studio so far. */
  total: number;
  /** Weeks it has been on sale. */
  weeks: number;
}

/** Still on sale and earning: released, its sales not over, money in the last week (or not a week old yet). */
function onSale(state: GameState, p: Project): boolean {
  const r = p.result;
  if (!r || r.salesEnded || p.phase !== 'released') return false;
  if (r.weekDay === undefined) return state.day - r.releasedDay < 7; // just out: its first week is still being counted
  return state.day - r.weekDay < 7;
}

/** The games on sale, best week first (the interface shows the first few and the total). */
export function sellingNow(state: GameState): SellingGame[] {
  return state.projects.filter((p) => onSale(state, p)).map((p) => {
    const r = p.result!;
    return { projectId: p.id, week: r.weekRevenue ?? 0, prev: r.prevWeekRevenue ?? 0, total: r2(r.revenue), weeks: Math.max(0, Math.floor((state.day - r.releasedDay) / 7)) };
  }).sort((a, b) => b.week - a.week || b.total - a.total);
}

/** What all the games on sale brought in their last week. */
export function salesWeekTotal(list: SellingGame[]): number {
  return r2(list.reduce((a, g) => a + g.week, 0));
}

/** G2 (D-233): how a game's sales are going, in one word (the sales board draws it, with as few numbers as possible). */
export type SalesTrend = 'new' | 'up' | 'flat' | 'down' | 'fading';

/** The weekly money of a game, oldest first, ending with its last week (older saves: what is known). */
export function salesSeries(r: ProjectResult): number[] {
  const last = r.weekRevenue ?? 0;
  if (r.revenueWeeks?.length) return [...r.revenueWeeks, last];
  return r.prevWeekRevenue ? [r.prevWeekRevenue, last] : r.weekDay !== undefined ? [last] : [];
}

/**
 * Up, steady or down: its last week against the two before (±8 %); «fading» once it is going down and sells
 * under a third of its best week; «new» until two weeks are known.
 */
export function salesTrend(r: ProjectResult): SalesTrend {
  const xs = salesSeries(r);
  if (xs.length < 2) return 'new';
  const last = xs[xs.length - 1]!;
  const before = xs.slice(-3, -1);
  const base = before.reduce((a, b) => a + b, 0) / before.length;
  if (base <= 0) return last > 0 ? 'up' : 'flat';
  const ratio = last / base;
  if (ratio > 1.08) return 'up';
  if (ratio >= 0.92) return 'flat';
  return last < Math.max(...xs) / 3 ? 'fading' : 'down';
}
