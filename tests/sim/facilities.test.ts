import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { facility } from '../../src/sim/systems/office';
import { gainXp } from '../../src/sim/systems/progression';
import { ITEMS } from '../../src/content/officeItems';

/** 0.26.0 (D-082): facilities — distinct uses, the best one counts, a real (moderate) effect. */
function studio(seed = 41) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 400000;
  g.dispatch({ type: 'expand_office' });
  return g;
}
const place = (g: Game, defId: string) => { const s = g.state; for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3] as const) if (g.dispatch({ type: 'buy_item', defId, x, z, rot }).ok) return true; return false; };

describe('facilities (D-082)', () => {
  it('each does something different; none of them is a plain productivity bonus', () => {
    const fac = ITEMS.filter((d) => d.category === 'facility');
    const kinds = fac.map((d) => Object.keys(d.effects ?? {}).sort().join('+'));
    expect(new Set(kinds).size).toBe(fac.length);
    expect(fac.every((d) => !d.effects?.techSpeed && !d.effects?.designSpeed)).toBe(true);
  });

  it('the best one counts: a second test lab adds nothing', () => {
    const g = studio();
    expect(facility(g.state.office, 'testing')).toBe(1);
    expect(place(g, 'test_lab')).toBe(true);
    const one = facility(g.state.office, 'testing');
    expect(one).toBeGreaterThan(1);
    place(g, 'test_lab');
    expect(facility(g.state.office, 'testing')).toBe(one);
  });

  it('a training room makes people learn faster', () => {
    const g = studio(); const e = g.state.empirians[0]!;
    const xp0 = e.xp.tech; gainXp(g.state, e, 'tech', 10, () => {}); const plain = e.xp.tech - xp0;
    place(g, 'training_room');
    const xp1 = e.xp.tech; gainXp(g.state, e, 'tech', 10, () => {});
    expect(e.xp.tech - xp1).toBeCloseTo(plain * 1.2, 5);
  });

  it('a test lab: a game ships with fewer bugs (same seed, same plan)', () => {
    const ship = (lab: boolean) => {
      const g = studio(43);
      if (lab) place(g, 'test_lab');
      g.dispatch({ type: 'start_project', name: 'X', topicId: 'kart', size: 'small', focus: 0.6, budget: 1000, days: 56, price: 9.99 });
      const id = g.state.activeProjectId!;
      for (let i = 0; i < 40000 && g.state.activeProjectId; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); else g.tick(); }
      const p = getProject(g.state, id)!;
      return p.bugs.hidden + p.bugs.known;
    };
    expect(ship(true)).toBeLessThan(ship(false));
  });
});
