import { getItemDef } from '../../content/officeItems';
import { PARTITION_PIECES, roomDef, type RoomNeed } from '../../content/rooms';
import type { GameState, Office, OfficeRoom, PlacedItem } from '../model/state';
import { rotatedSize } from './office';

/**
 * Rooms (D-222): a kind and a box (walls included). The walls and the doorway are ordinary
 * pieces placed with the room (systems/zoneKits.ts); the room itself only names the area and
 * says what it has and what it lacks. Purely descriptive: no bonus (docs/OFICINAS.md §2.3).
 */
export type Rect = { x: number; z: number; w: number; d: number };

/** The inside of a box (one cell in from each side: where the walls go). */
export const interior = (r: Rect): Rect => ({ x: r.x + 1, z: r.z + 1, w: Math.max(0, r.w - 2), d: Math.max(0, r.d - 2) });
const meets = (a: Rect, b: Rect) => a.w > 0 && a.d > 0 && b.w > 0 && b.d > 0 && a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;
const holds = (r: Rect, x: number, z: number) => x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d;

/** Would a room with this box land inside another (sharing a wall line is fine)? */
export function roomOverlaps(office: Office, r: Rect, ignoreId?: string): boolean {
  return (office.rooms ?? []).some((o) => o.id !== ignoreId && (meets(interior(r), o) || meets(interior(o), r)));
}

/** The room whose box holds a cell (inside or on its walls), if any. */
export function roomAt(office: Office, x: number, z: number): OfficeRoom | undefined {
  return (office.rooms ?? []).find((r) => holds(r, x, z));
}

/** The floor a room encloses: its inside, reaching the building's wall where the room leans on it. */
function floorOf(room: Rect): Rect {
  const r = interior(room);
  const x0 = room.x === 0 ? 0 : r.x, z0 = room.z === 0 ? 0 : r.z;
  return { x: x0, z: z0, w: r.x + r.w - x0, d: r.z + r.d - z0 };
}

/** The pieces standing inside a room (by the centre of their footprint; walls and doorways aside). */
export function roomItems(office: Office, room: OfficeRoom): PlacedItem[] {
  const inside = floorOf(room);
  return office.items.filter((it) => {
    if (it.on || PARTITION_PIECES.includes(it.defId)) return false;
    const def = getItemDef(it.defId);
    if (def.layer === 'mount') return false;
    if (def.layer === 'wall') return holds(room, it.x, it.z); // a picture on the building's wall inside the room
    const rs = rotatedSize(def, it.rot);
    return holds(inside, Math.floor(it.x + (rs.w - 1) / 2), Math.floor(it.z + (rs.d - 1) / 2));
  });
}

const needMet = (items: PlacedItem[], n: RoomNeed) => {
  const hits = items.filter((it) => (n.ids ? n.ids.includes(it.defId) : getItemDef(it.defId).category === n.category)).length;
  return hits >= (n.count ?? 1);
};

/** What the room has of what its kind needs, and whether it is complete. */
export function roomStatus(office: Office, room: OfficeRoom): { needs: { need: RoomNeed; ok: boolean }[]; ready: boolean; items: number; walls: number } {
  const def = roomDef(room.kind);
  const items = roomItems(office, room);
  const needs = (def?.needs ?? []).map((need) => ({ need, ok: needMet(items, need) }));
  return { needs, ready: needs.every((n) => n.ok), items: items.length, walls: roomWalls(office, room).length };
}

/** The walls and doorway on a room's sides (those it shares with another room included). */
export function roomWalls(office: Office, room: OfficeRoom): PlacedItem[] {
  const edge = (x: number, z: number) => holds(room, x, z) && !holds(interior(room), x, z);
  return office.items.filter((it) => PARTITION_PIECES.includes(it.defId) && edge(it.x, it.z));
}

/**
 * Removes a room. Its walls and doorway go to the storeroom ('store') or stay as loose
 * walls ('keep'); a wall it shares with another room always stays (that room still needs it).
 */
export function removeRoom(s: GameState, id: string, walls: 'store' | 'keep'): string | null {
  const room = (s.office.rooms ?? []).find((r) => r.id === id);
  if (!room) return 'unknown_room';
  s.office.rooms = (s.office.rooms ?? []).filter((r) => r.id !== id);
  if (!s.office.rooms.length) delete s.office.rooms;
  if (walls === 'store') {
    const others = s.office.rooms ?? [];
    const gone = new Set(roomWalls(s.office, room).filter((w) => !others.some((o) => roomWalls(s.office, o).includes(w))).map((w) => w.uid));
    for (const it of s.office.items) if (gone.has(it.uid)) s.office.storage = [...(s.office.storage ?? []), { defId: it.defId }];
    s.office.items = s.office.items.filter((it) => !gone.has(it.uid));
  }
  return null;
}
