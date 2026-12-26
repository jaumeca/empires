import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { grantUnlock } from '../../src/sim/systems/progress';
import { newTools, techMomentsDay } from '../../src/sim/systems/research';
import { TECHS } from '../../src/content/tech';
import type { SimEvent } from '../../src/sim/core/events';

/** B5 (D-208): technologies presented at their moment, once. */
function studio() {
  const g = new Game(createNewGame(4242));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  grantUnlock(g.state, 'research');
  g.state.office.size = 'hq';
  return g;
}
const day = (g: Game) => { const ev: SimEvent[] = []; techMomentsDay(g.state, (e) => ev.push(e)); return ev.filter((e) => e.type === 'tech_available'); };

describe('technologies presented at their moment (B5, D-208)', () => {
  it('a tool that opens a possibility is presented once, when the studio can reach it', () => {
    const g = studio();
    expect(day(g)).toEqual([]); // nothing reachable that opens something yet
    // Build the tier-1 tools: their tier-2 tools become reachable.
    g.state.company.tech = Object.fromEntries(TECHS.filter((t) => t.tier === 1).map((t) => [t.id, 1]));
    const fresh = newTools(g.state);
    expect(fresh.length).toBeGreaterThan(0);
    const seen: string[] = [];
    for (let i = 0; i < fresh.length + 3; i++) { const ev = day(g); expect(ev.length).toBeLessThanOrEqual(1); seen.push(...ev.map((e) => (e as { techId: string }).techId)); }
    expect(seen.sort()).toEqual([...fresh].sort()); // each one, once, one a day
    for (const id of seen) expect(TECHS.find((t) => t.id === id)!.unlocks).toBeTruthy();
  });
  it('an older save takes what is already reachable as known (no flood of old news)', () => {
    const g = studio();
    g.state.company.tech = Object.fromEntries(TECHS.filter((t) => t.tier === 1).map((t) => [t.id, 1]));
    delete g.state.progress!.techs;
    expect(day(g)).toEqual([]);
    expect(g.state.progress!.techs!.length).toBeGreaterThan(0);
    expect(day(g)).toEqual([]);
  });
});
