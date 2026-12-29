import { describe, expect, it } from 'vitest';
import { readyToMove } from '../helpers/moves';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, SCHEMA_VERSION } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { OFFICE_SIZES } from '../../src/content/officeSizes';
import { ROOM_DEFS, roomBox, roomKitId, roomParts, type RoomKitSpec } from '../../src/content/rooms';
import { canPlaceKit, kitCost, kitLock, kitPlacements } from '../../src/sim/systems/zoneKits';
import { roomAt, roomItems, roomStatus } from '../../src/sim/systems/rooms';
import { blockedCells, canPlace, getItemDef } from '../../src/sim/systems/office';
import { applyLayout } from '../../src/sim/systems/layouts';
import { employees, makeCandidate } from '../../src/sim/systems/team';
import { es } from '../../src/i18n/es';
import { en } from '../../src/i18n/en';
import { MIGRATIONS } from '../../src/sim/save/migrations';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { GameState, Office } from '../../src/sim/model/state';

/** D-222: rooms — walls and a doorway placed as pieces, plus the room's kind and box. */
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
const spec = (kind: RoomKitSpec['kind'], size: RoomKitSpec['size'] = 'm', walls: RoomKitSpec['walls'] = 'plain'): RoomKitSpec => ({ kind, size, walls });
const place = (g: Game, s: RoomKitSpec, x: number, z: number, rot: 0 | 1 | 2 | 3 = 0) => g.dispatch({ type: 'place_kit', kit: roomKitId(s), x, z, rot });
/** Every walkable cell reachable from every other (the office's own rule). */
function connected(o: Office): boolean {
  const solid = blockedCells(o);
  const free: number[] = [];
  for (let i = 0; i < o.w * o.d; i++) if (!solid[i]) free.push(i);
  if (!free.length) return true;
  const seen = new Set([free[0]!]);
  const q = [free[0]!];
  while (q.length) {
    const k = q.pop()!;
    const x = k % o.w, z = Math.floor(k / o.w);
    for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] as const) {
      const n = nx + nz * o.w;
      if (nx < 0 || nz < 0 || nx >= o.w || nz >= o.d || solid[n] || seen.has(n)) continue;
      seen.add(n);
      q.push(n);
    }
  }
  return seen.size === free.length;
}

describe('rooms (D-222)', () => {
  it('every kind and size has a closed outline with exactly one doorway in its front wall', () => {
    for (const def of ROOM_DEFS) for (const size of ['s', 'm', 'l'] as const) {
      const s = spec(def.id, size);
      const box = roomBox(s);
      const parts = roomParts(s);
      expect(parts.filter((p) => p.defId === 'door_frame')).toHaveLength(1);
      expect(parts.length).toBe(2 * box.w + 2 * box.d - 4); // the whole perimeter, once
      const door = parts.find((p) => p.defId === 'door_frame')!;
      expect(door.dz).toBe(box.d - 1);
      expect(box.w).toBeGreaterThanOrEqual(4);
      expect(box.d).toBeGreaterThanOrEqual(4);
      expect(roomParts(spec(def.id, size, 'none'))).toHaveLength(0);
    }
  });

  it('every need names real catalogue pieces and has a text in both languages', () => {
    for (const def of ROOM_DEFS) {
      def.needs.forEach((n, i) => {
        for (const id of n.ids ?? []) expect(() => getItemDef(id), id).not.toThrow();
        for (const cat of [es, en]) expect(cat[`room.need.${def.id}.${i}` as keyof typeof cat], `${def.id}.${i}`).toBeTruthy();
      });
      for (const cat of [es, en]) for (const k of ['name', 'desc']) expect(cat[`room.${def.id}.${k}` as keyof typeof cat]).toBeTruthy();
    }
  });

  it('only from the studio on, and a room can be placed in an empty campus, inside its walls', () => {
    const small = game('room');
    expect(kitLock(small.state, roomKitId(spec('dev')))).toBe('needs_bigger_office');
    const g = game('campus');
    expect(kitLock(g.state, roomKitId(spec('dev')))).toBeNull();
    const r = place(g, spec('dev'), 20, 12);
    expect(r.ok, JSON.stringify(r)).toBe(true);
    const rooms = g.state.office.rooms!;
    expect(rooms).toHaveLength(1);
    expect(rooms[0]).toMatchObject({ kind: 'dev', x: 20, z: 12, w: 9, d: 7 });
    expect(roomAt(g.state.office, 24, 15)?.id).toBe(rooms[0]!.id);
    expect(connected(g.state.office)).toBe(true);
    // The doorway stays walkable and nothing may be put on it.
    const door = g.state.office.items.find((i) => i.defId === 'door_frame')!;
    expect(blockedCells(g.state.office)[door.x + door.z * g.state.office.w]).toBe(0);
    expect(canPlace(g.state.office, 'plant_small', door.x, door.z, 0)).not.toBeNull();
  });

  it('costs its walls at catalogue price, and only the walls it really adds', () => {
    const g = game('campus');
    const s = spec('dev');
    const alone = kitCost(g.state.office, roomKitId(s), 20, 12, 0);
    const n = roomParts(s).length;
    expect(alone).toBe((n - 1) * getItemDef('wall_partition').price + getItemDef('door_frame').price);
    // Against the building's back wall the room needs no back wall (its corners still reach the wall).
    const back = kitCost(g.state.office, roomKitId(s), 20, 0, 0);
    expect(back).toBeLessThan(alone);
    expect(back).toBe(alone - (roomBox(s).w - 2) * getItemDef('wall_partition').price);
    const before = g.state.company.money;
    expect(place(g, s, 20, 0).ok).toBe(true);
    expect(before - g.state.company.money).toBe(back);
    expect(connected(g.state.office)).toBe(true);
  });

  it('two rooms can share a wall but not overlap, and a doorway never opens onto another wall', () => {
    const g = game('campus');
    expect(place(g, spec('dev'), 4, 10).ok).toBe(true); // x 4..12
    const before = g.state.office.items.length;
    // Shares the column x = 12.
    const shared = kitPlacements(g.state.office, roomKitId(spec('meeting')), 12, 10, 0);
    expect(shared.length).toBe(roomParts(spec('meeting')).length - roomBox(spec('meeting')).d);
    expect(place(g, spec('meeting'), 12, 10).ok).toBe(true);
    expect(g.state.office.items.length - before).toBe(shared.length);
    expect(g.state.office.rooms).toHaveLength(2);
    // Overlapping the first room's inside: refused.
    expect(canPlaceKit(g.state.office, roomKitId(spec('rest')), 8, 12, 0)).toBe('room_overlap');
    // A room turned so its doorway would land on the building's wall: refused.
    expect(canPlaceKit(g.state.office, roomKitId(spec('servers')), 30, 0, 2)).toBe('door_on_wall');
    expect(connected(g.state.office)).toBe(true);
  });

  it('refuses walls across furniture or that would shut a desk in without access', () => {
    const g = game('campus');
    const desk = g.state.office.items.find((i) => getItemDef(i.defId).category === 'desk')!;
    // A room whose wall line crosses the desk's cell.
    const err = canPlaceKit(g.state.office, roomKitId(spec('dev')), desk.x - 2, desk.z, 0);
    expect(err).not.toBeNull();
  });

  it('says what a room has and what it lacks (no bonus: descriptive only)', () => {
    const g = game('campus');
    expect(place(g, spec('servers', 'l'), 30, 14).ok).toBe(true);
    const room = g.state.office.rooms![0]!;
    expect(roomStatus(g.state.office, room).ready).toBe(false);
    // A server rack inside.
    const ok = g.dispatch({ type: 'buy_item', defId: 'server_rack', x: room.x + 2, z: room.z + 2, rot: 0 });
    expect(ok.ok, JSON.stringify(ok)).toBe(true);
    expect(roomItems(g.state.office, room).map((i) => i.defId)).toContain('server_rack');
    expect(roomStatus(g.state.office, room).ready).toBe(true);
  });

  it('removing a room stores its own walls but keeps a shared one; undo brings it all back', () => {
    const g = game('campus');
    expect(place(g, spec('dev'), 4, 10).ok).toBe(true);
    expect(place(g, spec('meeting'), 12, 10).ok).toBe(true);
    const [a, b] = g.state.office.rooms!;
    const walls = () => g.state.office.items.filter((i) => ['wall_partition', 'wall_glass', 'door_frame'].includes(i.defId)).length;
    const before = walls();
    const money = g.state.company.money;
    expect(g.dispatch({ type: 'remove_room', id: b!.id, walls: 'store' }).ok).toBe(true);
    expect(g.state.office.rooms!.map((r) => r.id)).toEqual([a!.id]);
    const sharedCol = roomBox(spec('meeting')).d;
    expect(before - walls()).toBe(roomParts(spec('meeting')).length - sharedCol);
    expect((g.state.office.storage ?? []).length).toBe(before - walls());
    expect(g.state.company.money).toBe(money); // removing is free; the walls go to the storeroom
    expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true);
    expect(g.state.office.rooms).toHaveLength(2);
    expect(walls()).toBe(before);
    expect(g.dispatch({ type: 'remove_room', id: a!.id, walls: 'keep' }).ok).toBe(true);
    expect(walls()).toBe(before); // the walls stay, loose
    expect(g.dispatch({ type: 'remove_room', id: 'nope' }).ok).toBe(false);
  });

  it('a room built from walls already in the storeroom costs nothing', () => {
    const g = game('campus');
    const r = place(g, spec('rest'), 20, 4);
    expect(r.ok, JSON.stringify(r)).toBe(true);
    const id = g.state.office.rooms![0]!.id;
    expect(g.dispatch({ type: 'remove_room', id, walls: 'store' }).ok).toBe(true);
    expect(kitCost(g.state.office, roomKitId(spec('rest')), 20, 14, 0)).toBe(0);
    const money = g.state.company.money;
    expect(place(g, spec('rest'), 20, 14).ok).toBe(true);
    expect(g.state.company.money).toBe(money);
  });

  it('a room without walls only names the area', () => {
    const g = game('campus');
    const n = g.state.office.items.length;
    expect(place(g, spec('reception', 'm', 'none'), 25, 18).ok).toBe(true);
    expect(g.state.office.items.length).toBe(n);
    expect(g.state.office.rooms).toHaveLength(1);
  });

  it('automatic layouts leave the walls where they are', () => {
    const g = game('campus');
    expect(place(g, spec('dev'), 4, 10).ok).toBe(true);
    const walls = () => JSON.stringify(g.state.office.items.filter((i) => ['wall_partition', 'door_frame'].includes(i.defId)).map((i) => [i.x, i.z]).sort());
    const before = walls();
    for (const id of ['zones', 'open', 'walls'] as const) {
      const r = applyLayout(g.state.office, id);
      if (r) continue; // a plan that cannot fit around the walls says so and changes nothing
      expect(walls()).toBe(before);
      expect(connected(g.state.office)).toBe(true);
    }
  });

  it('rooms survive saving and loading', () => {
    const g = game('campus');
    expect(place(g, spec('boss', 'm', 'glass'), 30, 4).ok).toBe(true);
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(back.office.rooms).toEqual(g.state.office.rooms);
  });
});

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
    expect(JSON.stringify(g.state.office.items.map((i) => [i.uid, i.x, i.z]))).toBe(before);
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
  it('leaves the first room alone and the current version is 19', () => {
    const s = old('room', 12, 9);
    const out = MIGRATIONS[18]!(s) as unknown as GameState;
    expect(out.office).toMatchObject({ w: 12, d: 9 });
    expect(SCHEMA_VERSION).toBe(19);
  });
});
