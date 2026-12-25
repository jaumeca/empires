import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { Game } from '../../src/sim/game';
import { deserialize, serialize } from '../../src/sim/save/save';
import { SCHEMA_VERSION } from '../../src/sim/state';
import { knownConsoles } from '../../src/sim/systems/hardware';
import { hwBranchesOpen } from '../../src/sim/systems/research';
import type { GameState } from '../../src/sim/model/state';

/**
 * HW7: real games saved by 0.44.0 and 0.45.0 (made with those versions' own code, tests/fixtures)
 * load into the technology update and go on playing: same money and projects on load, the new
 * systems appear around them, and nothing is lost on a new save.
 */
const FIXTURES = ['save-v15-0.44-year4.empires', 'save-v15-0.45-year3.empires', 'save-v15-0.45-year9.empires'];
const load = (f: string) => readFileSync(`tests/fixtures/${f}`, 'utf8');
function play(s: GameState, days: number) {
  const g = new Game(s);
  for (let i = 0; i < days * 8; i++) {
    const d = g.state.pendingDecision;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0]!.id });
    g.tick();
  }
  return g;
}

describe('saves from 0.44 and 0.45 (HW7)', () => {
  for (const f of FIXTURES) {
    it(`${f}: loads, keeps the studio as it was, and plays on with the new systems`, () => {
      const raw = (JSON.parse(load(f)) as { state: GameState }).state;
      const s = deserialize(load(f));
      expect(s.schemaVersion).toBe(SCHEMA_VERSION);
      if (raw) {
        expect(s.company.money).toBe(raw.company.money);
        expect(s.projects.length).toBe(raw.projects.length);
        expect(s.empirians.map((e) => e.id)).toEqual(raw.empirians.map((e) => e.id));
      }
      const day0 = s.day;
      // The established consoles are known at once, the older ones with the players they already had.
      const known = knownConsoles(s).filter((c) => c.owner === 'static');
      expect(known.length).toBeGreaterThan(0);
      if (day0 > 400) expect(known.some((c) => c.units > 0)).toBe(true);
      // The first week: the stage of an older save is set silently (not re-announced as news). Checked now, before old news is trimmed.
      const week = play(s, 7);
      expect(week.state.world.news.filter((n) => n.kind === 'studio_stage')).toHaveLength(0);
      const g = play(week.state, 393);
      expect(Number.isFinite(g.state.company.money)).toBe(true);
      expect(g.state.day).toBe(day0 + 400);
      expect((g.state.world.consoles ?? []).length).toBeGreaterThan(0);
      expect(g.state.company.stage).toBeGreaterThanOrEqual(1);
      // A studio already past its eighth game sees the hardware research.
      if (g.state.projects.filter((p) => p.result).length >= 8) expect(hwBranchesOpen(g.state)).toBe(true);
      // Saving again keeps everything, and the future is the same after a reload.
      const text = serialize(g.state, { gameVersion: 'test', savedAt: '2026-12-25T00:00:00.000Z' });
      const again = deserialize(text);
      expect(JSON.stringify(again)).toBe(JSON.stringify(g.state));
      const a = play(again, 60), b = play(deserialize(text), 60);
      expect(JSON.stringify(a.state)).toBe(JSON.stringify(b.state));
    }, 120000);
  }
});
