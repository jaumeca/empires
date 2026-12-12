import { describe, expect, it } from 'vitest';
import { career, STRATEGIES } from '../../tools/sim-runner/careers';
import { Game } from '../../src/sim/game';
import { deserialize, serialize } from '../../src/sim/save/save';
import { workedOn } from '../../src/sim/systems/crew';
import type { SimEvent } from '../../src/sim/core/events';

/**
 * 0.37.0: a long game saved by 0.36 (no credits, no label, no career ranks
 * noticed yet) loads and plays on: no flood of promotions, the indie label
 * opens normally, old games still count as made by whoever was there.
 */
const meta = { gameVersion: '0.36.0', savedAt: '2026-12-09T00:00:00Z' };
describe('0.36 saves in 0.37', () => {
  it('a 10-year studio saved without the new fields plays on cleanly', () => {
    const st = STRATEGIES.find((x) => x.name.startsWith('TN '))!;
    const { state } = career(5101, st, 365 * 10);
    // What a 0.36 save looks like: none of the 0.37 fields.
    for (const p of state.projects) delete p.crew;
    delete state.company.label;
    for (const e of state.empirians) { delete e.rankSeen; delete e.teamMoves; }
    const raw = serialize(state, meta);
    expect(raw.length).toBeLessThan(2_000_000);
    const g = new Game(deserialize(raw));
    const ev: SimEvent[] = [];
    g.onUpdate((x) => ev.push(...x));
    for (let h = 0; h < 8 * 120; h++) {
      const d = g.state.pendingDecision;
      if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1]!.id });
      else g.tick();
    }
    // Ranks were noticed silently on load (veterans are not "promoted" all at once).
    expect(ev.filter((e) => e.type === 'empirian_reaction' && e.kind === 'promoted').length).toBeLessThanOrEqual(1);
    expect(g.state.empirians.filter((e) => e.id !== g.state.founderId).every((e) => !!e.rankSeen)).toBe(true);
    // The label opens for a studio like this one, with pitches.
    expect(ev.filter((e) => e.type === 'news' && e.kind === 'indie_pitch').length).toBeGreaterThanOrEqual(2);
    // Old games: whoever was in the studio when they came out made them.
    const f = g.state.empirians[0]!;
    expect(g.state.projects.filter((p) => p.result && !p.crew).every((p) => workedOn(g.state, f, p))).toBe(true);
    // And it saves again.
    expect(deserialize(serialize(g.state, meta))).toEqual(g.state);
  }, 300000);
});
