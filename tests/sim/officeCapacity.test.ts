import { describe, expect, it } from 'vitest';
import { readyToMove, welcomePieces } from '../helpers/moves';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, SCHEMA_VERSION } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { OFFICE_SIZES } from '../../src/content/officeSizes';
import { getItemDef } from '../../src/sim/systems/office';
import { employees, makeCandidate } from '../../src/sim/systems/team';
import { MIGRATIONS } from '../../src/sim/save/migrations';
import { checksum, deserialize } from '../../src/sim/save/save';
import { yearOf } from '../../src/sim/core/calendar';
import type { GameState } from '../../src/sim/model/state';

/** D-222: bigger buildings with a staff cap each; D-223: the walled rooms of 0.50.0 removed from old saves. */
function game(size: keyof typeof OFFICE_SIZES = 'campus', money = 1_000_000) {
  const g = new Game(createNewGame(7));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.office.size = size;
  g.state.office.w = OFFICE_SIZES[size].w;
  g.state.office.d = OFFICE_SIZES[size].d;
  g.state.company.money = money;
  return g;
}

describe('bigger buildings and their staff caps (D-222)', () => {
  it('each building is much bigger than the last and holds more people, the first room unchanged', () => {
    expect(OFFICE_SIZES.room).toMatchObject({ w: 12, d: 9, maxEmployees: 3 });
    expect(OFFICE_SIZES.studio).toMatchObject({ w: 20, d: 15, maxEmployees: 6 });
    expect(OFFICE_SIZES.hq).toMatchObject({ w: 30, d: 22, maxEmployees: 12 });
    expect(OFFICE_SIZES.campus).toMatchObject({ w: 40, d: 28, maxEmployees: 20 });
    // Floor per person never shrinks with size: no cramming by money alone.
    const area = (k: keyof typeof OFFICE_SIZES) => (OFFICE_SIZES[k].w * OFFICE_SIZES[k].d) / (OFFICE_SIZES[k].maxEmployees + 1);
    expect(area('studio')).toBeGreaterThanOrEqual(area('room'));
    expect(area('hq')).toBeGreaterThanOrEqual(area('room'));
    expect(area('campus')).toBeGreaterThanOrEqual(area('room'));
  });

  it('a full office refuses one more hire whatever the money', () => {
    const g = game('room', 10_000_000);
    const f = g.state.empirians[0]!;
    for (let i = 0; i < OFFICE_SIZES.room.maxEmployees; i++) g.state.empirians.push({ ...structuredClone(f), id: `X${i}`, salary: 1000 } as never);
    expect(employees(g.state).length).toBe(OFFICE_SIZES.room.maxEmployees);
    g.state.hiring.candidates.push(makeCandidate(g.state));
    const r = g.dispatch({ type: 'hire', candidateId: g.state.hiring.candidates[0]!.id });
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).toContain('team_full');
  });

  it('moving into the new studio keeps every piece where it was', () => {
    const g = game('room', 2_000_000);
    readyToMove(g.state);
    const before = JSON.stringify(g.state.office.items.map((i) => [i.uid, i.x, i.z]));
    const r = g.dispatch({ type: 'move_office', furniture: 'keep' });
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect(g.state.office).toMatchObject({ size: 'studio', w: 20, d: 15 });
    const n = (JSON.parse(before) as unknown[]).length;
    expect(JSON.stringify(g.state.office.items.slice(0, n).map((i) => [i.uid, i.x, i.z]))).toBe(before);
    expect(g.state.office.items.length).toBe(n + welcomePieces('studio')); // D-228: furnished
  });
});

describe('save migration 18 → 19 (D-222)', () => {
  const old = (size: string, w: number, d: number) => {
    const g = game('room');
    const s = structuredClone(g.state) as unknown as Record<string, unknown>;
    s.schemaVersion = 18;
    (s.office as Record<string, unknown>).size = size;
    (s.office as Record<string, unknown>).w = w;
    (s.office as Record<string, unknown>).d = d;
    return s;
  };
  it('grows an old studio, building or campus to its new size and moves nothing', () => {
    for (const [size, w, d] of [['studio', 14, 11], ['hq', 18, 13], ['campus', 22, 16]] as const) {
      const s = old(size, w, d);
      const items = JSON.stringify((s.office as GameState['office']).items);
      const out = MIGRATIONS[18]!(s) as unknown as GameState;
      expect(out.schemaVersion).toBe(19);
      expect(out.office.w).toBe(OFFICE_SIZES[size].w);
      expect(out.office.d).toBe(OFFICE_SIZES[size].d);
      expect(JSON.stringify(out.office.items)).toBe(items);
    }
  });
  it('leaves the first room alone (current version: 20)', () => {
    const s = old('room', 12, 9);
    const out = MIGRATIONS[18]!(s) as unknown as GameState;
    expect(out.office).toMatchObject({ w: 12, d: 9 });
    expect(SCHEMA_VERSION).toBe(20);
  });
});

describe('save migration 19 → 20: the walled rooms leave (D-223)', () => {
  /** A 0.50.0 campus with a room: walls and a doorway placed, two walls in the storeroom, the room record and an undo step. */
  const v19 = () => {
    const g = game('campus', 50_000);
    const s = structuredClone(g.state) as unknown as Record<string, any>;
    s.schemaVersion = 19;
    const o = s.office;
    const n0 = o.items.length;
    for (let x = 20; x < 24; x++) o.items.push({ uid: `W${x}`, defId: 'wall_partition', x, z: 10, rot: 0 });
    o.items.push({ uid: 'G1', defId: 'wall_glass', x: 24, z: 10, rot: 0 });
    o.items.push({ uid: 'D1', defId: 'door_frame', x: 22, z: 14, rot: 0 });
    o.storage = [{ defId: 'wall_partition' }, { defId: 'plant_small' }, { defId: 'wall_partition' }];
    o.rooms = [{ id: 'R-1', kind: 'dev', x: 20, z: 10, w: 9, d: 7 }];
    o.history = { tick: s.tick, undo: [{ money: -100, items: [{ uid: 'W20', after: o.items[n0] }] }], redo: [] };
    return { s, n0, money: s.company.money as number, refund: 6 * 40 + 75 + 60 };
  };
  it('takes the walls and doorways away (placed or stored), refunds them and keeps everything else', () => {
    const { s, n0, money, refund } = v19();
    const keep = JSON.stringify(s.office.items.slice(0, n0));
    const out = MIGRATIONS[19]!(s) as unknown as GameState;
    expect(out.schemaVersion).toBe(20);
    expect(JSON.stringify(out.office.items)).toBe(keep);
    expect(out.office.storage).toEqual([{ defId: 'plant_small' }]);
    expect('rooms' in out.office).toBe(false);
    expect(out.office.history).toBeUndefined();
    expect(out.company.money).toBe(money + refund);
    const line = out.ledger[out.ledger.length - 1]!;
    expect(line.text).toEqual({ key: 'ledger.office.walls_refund', params: { price: refund } });
    expect(line.id).toBe(`L-${(s.nextId as number)}`);
    expect(out.nextId).toBe((s.nextId as number) + 1);
    // In the year's books, as income from the office (like selling furniture).
    const row = out.company.books!.find((b) => b.year === yearOf(out.day))!;
    expect(row.in.office).toBeGreaterThanOrEqual(refund);
    // Every item left is a real catalogue piece.
    for (const it of out.office.items) expect(() => getItemDef(it.defId)).not.toThrow();
  });
  it('a save without rooms is left exactly as it was', () => {
    const g = game('studio');
    const s = structuredClone(g.state) as unknown as Record<string, unknown>;
    s.schemaVersion = 19;
    const out = MIGRATIONS[19]!(structuredClone(s));
    expect({ ...out, schemaVersion: 19 }).toEqual(s);
  });
  it('a whole 0.50.0 save with rooms loads and plays on', () => {
    const { s, money, refund } = v19();
    const json = JSON.stringify(s);
    const back = deserialize(JSON.stringify({ format: 'empires-save', schemaVersion: 19, gameVersion: '0.50.0', savedAt: 'x', checksum: checksum(json), state: s }));
    expect(back.schemaVersion).toBe(SCHEMA_VERSION);
    expect(back.company.money).toBe(money + refund);
    const g = new Game(back);
    for (let i = 0; i < 24 * 3; i++) g.tick();
    expect(g.state.office.items.every((it) => !['wall_partition', 'wall_glass', 'door_frame'].includes(it.defId))).toBe(true);
  });
});
