import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { salesWeekTotal, sellingNow } from '../../src/sim/systems/salesBoard';
import type { GameState } from '../../src/sim/model/state';

/** D-224: the games on sale and the money each one brings in (read by the HUD card). */
function released(seed = 31) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  g.state.company.money = 200_000;
  const r = g.dispatch({ type: 'start_project', name: 'Uno', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
  expect(r.ok).toBe(true);
  run(g, () => !g.state.activeProjectId);
  return g;
}
function run(g: Game, until: () => boolean, max = 24 * 400) {
  for (let i = 0; i < max && !until(); i++) {
    const d = g.state.pendingDecision;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
    else g.tick();
  }
}
const days = (g: Game, n: number) => { const end = g.state.day + n; run(g, () => g.state.day >= end, 24 * (n + 2)); };
const sold = (s: GameState) => s.projects.find((p) => p.result)!;

describe('games on sale (D-224)', () => {
  it('a game just out is on the board before its first week closes, with nothing counted yet', () => {
    const g = released();
    const list = sellingNow(g.state);
    expect(list).toHaveLength(1);
    expect(list[0]!.week).toBe(0);
  });

  it('each week shows what the game brought in (all its sales), the week before, and the total', () => {
    const g = released();
    days(g, 8);
    const p = sold(g.state);
    const [a] = sellingNow(g.state);
    expect(a!.week).toBeGreaterThan(0);
    expect(a!.week).toBeCloseTo(p.result!.revenue, 1); // only one week of sales so far
    days(g, 7);
    const [b] = sellingNow(g.state);
    expect(b!.prev).toBeCloseTo(a!.week, 2);
    expect(b!.total).toBeCloseTo(sold(g.state).result!.revenue, 1);
    expect(b!.week).toBeLessThan(b!.prev); // sales fade week after week (no update, no boost)
    expect(salesWeekTotal(sellingNow(g.state))).toBeCloseTo(b!.week, 2);
  });

  it('the money noted matches the books: nothing is invented, nothing is missed', () => {
    const g = released();
    let noted = 0;
    for (let w = 0; w < 10; w++) { days(g, 7); noted += sellingNow(g.state)[0]?.week ?? 0; }
    // Every week counted once; the launch's first days fall in the first week counted.
    expect(noted).toBeCloseTo(sold(g.state).result!.revenue, 0);
  });

  it('a game whose sales ended leaves the board; the best week comes first', () => {
    const g = released();
    days(g, 8);
    const p = sold(g.state);
    p.result!.salesEnded = true;
    expect(sellingNow(g.state)).toHaveLength(0);
    p.result!.salesEnded = false;
    // A second game out, selling more this week: first.
    g.state.projects.push({ ...structuredClone(p), id: 'P-copy', name: 'Dos', result: { ...structuredClone(p.result!), weekRevenue: p.result!.weekRevenue! * 3 } });
    expect(sellingNow(g.state).map((x) => x.projectId)).toEqual(['P-copy', p.id]);
  });

  it('does not change the economy: same seed, same money with or without anyone reading it', () => {
    const a = released(77), b = released(77);
    days(a, 60); days(b, 30); sellingNow(b.state); days(b, 30);
    expect(a.state.company.money).toBe(b.state.company.money);
  });
});
