import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import type { Empirian } from '../../src/sim/model/state';

/** 0.37.0: with two games at once, nobody is ever in two places (checked hour by hour with the credits). */
describe('one person, one place', () => {
  it('two games at once: each hour, each person works on at most one game, and only on their team\'s', () => {
    const g = new Game(createNewGame(733));
    g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
    g.dispatch({ type: 'tutorial', action: 'skip' });
    unlockAll(g.state);
    const s = g.state;
    s.company.money = 500000;
    const f = s.empirians[0]!;
    for (let i = 1; i <= 4; i++) s.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-o${i}`, name: `O${i}`, hiredDay: 1, salary: 400, trait: 'curious' });
    for (const id of ['E-o3', 'E-o4']) expect(g.dispatch({ type: 'set_team', empirianId: id, team: 'side' }).ok).toBe(true);
    expect(g.dispatch({ type: 'start_project', name: 'Main', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 }).ok).toBe(true);
    expect(g.dispatch({ type: 'start_project', name: 'Side', topicId: 'pirates', size: 'small', focus: 0.5, budget: 1500, days: 42, price: 9.99, secondTeam: true }).ok).toBe(true);
    const [main, side] = s.projects;
    const total = (id: string) => (main!.crew?.[id] ?? 0) + (side!.crew?.[id] ?? 0);
    let checked = 0;
    for (let h = 0; h < 8 * 60; h++) {
      const d = s.pendingDecision;
      if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); continue; }
      const before = Object.fromEntries(s.empirians.map((e) => [e.id, total(e.id)]));
      g.tick();
      for (const e of s.empirians) { expect(total(e.id) - before[e.id]!).toBeLessThanOrEqual(1); checked++; }
    }
    expect(checked).toBeGreaterThan(1000);
    // Credits follow the teams.
    for (const id of ['E-o3', 'E-o4']) expect(main!.crew?.[id] ?? 0).toBe(0);
    for (const id of [f.id, 'E-o1', 'E-o2']) expect(side!.crew?.[id] ?? 0).toBe(0);
    expect(Object.keys(main!.crew ?? {}).length).toBe(3);
    expect(Object.keys(side!.crew ?? {}).length).toBe(2);
  });
});
