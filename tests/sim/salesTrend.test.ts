import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { HISTORY_WEEKS, noteWeekRevenue, salesSeries, salesTrend } from '../../src/sim/systems/salesBoard';
import type { GameState, ProjectResult } from '../../src/sim/model/state';

/** G2 (D-233): the sales board draws each game's weekly money as a line and a word (rising, steady, falling). */
const res = (o: Partial<ProjectResult>): ProjectResult => ({ releasedDay: 0, averageScore: 7, weeklySales: [], totalUnits: 0, revenue: 0, price: 9.99, ...o } as ProjectResult);

describe('sales trend (G2, D-233)', () => {
  it('reads the last week against the two before', () => {
    expect(salesTrend(res({}))).toBe('new');
    expect(salesTrend(res({ weekDay: 7, weekRevenue: 900 }))).toBe('new');
    expect(salesTrend(res({ revenueWeeks: [800, 900], weekRevenue: 1200, weekDay: 21 }))).toBe('up');
    expect(salesTrend(res({ revenueWeeks: [1000, 1000], weekRevenue: 1030, weekDay: 21 }))).toBe('flat');
    expect(salesTrend(res({ revenueWeeks: [1000, 900], weekRevenue: 700, weekDay: 21 }))).toBe('down');
    // Falling and under a third of its best week: fading.
    expect(salesTrend(res({ revenueWeeks: [3000, 1200, 900], weekRevenue: 600, weekDay: 28 }))).toBe('fading');
  });

  it('older saves (no history) still get a trend from the last two weeks', () => {
    expect(salesSeries(res({ prevWeekRevenue: 500, weekRevenue: 800, weekDay: 14 }))).toEqual([500, 800]);
    expect(salesTrend(res({ prevWeekRevenue: 500, weekRevenue: 800, weekDay: 14 }))).toBe('up');
  });

  it('each closed week joins the history (whole euros); a quiet week counts as nothing; only the last weeks are kept', () => {
    const s = { day: 0 } as GameState;
    const r = res({});
    for (let w = 0; w < 20; w++) { s.day = w * 7; noteWeekRevenue(s, r, 1000 + w); }
    expect(r.revenueWeeks).toHaveLength(HISTORY_WEEKS);
    expect(r.revenueWeeks!.at(-1)).toBe(1018);
    expect(r.weekRevenue).toBe(1019);
    // Money counted on another day of the same week joins that week (abroad, a port).
    s.day += 3; noteWeekRevenue(s, r, 50);
    expect(r.weekRevenue).toBe(1069);
    // Two quiet weeks, then money again: the gap shows as zeros.
    s.day += 4 + 14; noteWeekRevenue(s, r, 10);
    expect(r.revenueWeeks!.slice(-3)).toEqual([1069, 0, 0]);
  });

  it('in a real game the history follows its sales from launch into the long tail', () => {
    const g = new Game(createNewGame(31));
    g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
    g.dispatch({ type: 'tutorial', action: 'skip' });
    g.state.company.money = 200_000;
    expect(g.dispatch({ type: 'start_project', name: 'Uno', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 }).ok).toBe(true);
    const seen = new Set<string>();
    for (let i = 0; i < 24 * 300; i++) {
      const d = g.state.pendingDecision;
      if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
      else g.tick();
      const r = g.state.projects[0]!.result;
      if (r && !r.salesEnded && g.state.tick % 24 === 0) seen.add(salesTrend(r));
    }
    const r = g.state.projects[0]!.result!;
    expect(r.revenueWeeks!.length).toBeGreaterThanOrEqual(8);
    expect(r.revenueWeeks!.every((x) => x >= 0)).toBe(true);
    // A launch peaks and then decays: the board must have shown it falling at some point.
    expect([...seen].some((x) => x === 'down' || x === 'fading')).toBe(true);
    expect(JSON.parse(JSON.stringify(g.state)).projects[0].result.revenueWeeks).toEqual(r.revenueWeeks);
  });
});
