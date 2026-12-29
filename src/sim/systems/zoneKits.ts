import { getItemDef } from '../../content/officeItems';
import { atLeast, type OfficeSize } from '../../content/officeSizes';
import { PETS } from '../../content/pets';
import { getKit, type KitPart, type ZoneKit } from '../../content/zoneKits';
import { DOOR_PIECE, PARTITION_PIECES, parseRoomKit } from '../../content/rooms';
import { roomOverlaps } from './rooms';
import type { GameState, Office, PlacedItem, Rot } from '../model/state';
import { canPlace, rotatedSize, type PlaceError } from './office';
import { isUnlocked } from './story';
import { techUnlock } from './research';
import { unlocked } from './progress';

/**
 * Ready-made zones (B3, D-206). A zone is placed as its separate pieces: each one
 * checked with the same rules as the editor (in order, so later pieces see the
 * earlier ones), the storeroom used first, the rest bought at the catalogue price.
 */

/** A piece of a zone in office coordinates. */
export interface KitPlacement { defId: string; x: number; z: number; rot: Rot; stored: boolean }

/** The bed and toy that suit the studio's pets (dogs first; a big dog needs the big bed). */
function resolve(office: Office, defId: string): string {
  const pets = (office.pets ?? []).map((p) => PETS.find((d) => d.id === p.id)!).filter(Boolean);
  const dogs = pets.filter((p) => p.kind === 'dog');
  if (defId === 'pet_bed') return dogs.length ? (dogs.some((d) => d.size === 2) ? 'pet_bed_large' : 'pet_bed_small') : pets.length ? 'pet_bed_cat' : 'pet_bed_small';
  if (defId === 'pet_toy') return dogs.length || !pets.length ? 'pet_ball' : 'pet_yarn';
  return defId;
}

/** Size of the zone's box once turned. */
export function kitSize(kit: ZoneKit, rot: Rot): { w: number; d: number } {
  return rot % 2 === 0 ? { w: kit.w, d: kit.d } : { w: kit.d, d: kit.w };
}

/** A point of the zone's box (rot 0) in the turned box — the same turn as `toOffice` for items. */
function turn(kit: ZoneKit, rot: Rot, lx: number, lz: number): [number, number] {
  switch (rot) {
    case 0: return [lx, lz];
    case 1: return [lz, kit.w - lx];
    case 2: return [kit.w - lx, kit.d - lz];
    default: return [kit.d - lz, lx];
  }
}

function partAt(office: Office, kit: ZoneKit, part: KitPart, x: number, z: number, rot: Rot): Omit<KitPlacement, 'stored'> {
  const defId = resolve(office, part.defId);
  const def = getItemDef(defId);
  const s = rotatedSize(def, part.rot);
  const [ax, az] = turn(kit, rot, part.dx, part.dz);
  const [bx, bz] = turn(kit, rot, part.dx + s.w, part.dz + s.d);
  const own = def.rotatable ? (((part.rot + rot) % 4) as Rot) : 0;
  return { defId, x: x + Math.min(ax, bx), z: z + Math.min(az, bz), rot: own };
}

/**
 * D-222: a room's walls skip the cells along the building's own walls (x = 0 or z = 0: those walls
 * close the room there), except the room's corners, so its side walls still reach the building's
 * wall; and the cells that already have a wall or doorway (two rooms can share a wall). Its
 * doorway is always kept.
 */
function roomSkips(office: Office, r: { x: number; z: number; w: number; d: number }, at: Omit<KitPlacement, 'stored'>): boolean {
  if (at.defId === DOOR_PIECE) return false;
  const corner = (at.x === r.x || at.x === r.x + r.w - 1) && (at.z === r.z || at.z === r.z + r.d - 1);
  if (at.x === 0 && at.z === 0) return true;
  if ((at.x === 0 || at.z === 0) && !corner) return true;
  return office.items.some((it) => it.x === at.x && it.z === at.z && PARTITION_PIECES.includes(it.defId));
}

/** The pieces of a zone placed with its corner at (x, z), and which come from the storeroom. */
export function kitPlacements(office: Office, kitId: string, x: number, z: number, rot: Rot): KitPlacement[] {
  const kit = getKit(kitId);
  if (!kit) return [];
  const room = !!parseRoomKit(kitId);
  const left = new Map<string, number>();
  for (const s of office.storage ?? []) left.set(s.defId, (left.get(s.defId) ?? 0) + 1);
  const box = { x, z, ...kitSize(kit, rot) };
  const ats = kit.parts.map((p) => partAt(office, kit, p, x, z, rot)).filter((at) => !room || !roomSkips(office, box, at));
  return ats.map((at) => {
    const n = left.get(at.defId) ?? 0;
    if (n > 0) left.set(at.defId, n - 1);
    return { ...at, stored: n > 0 };
  });
}

/** What a new piece costs (a desk comes with the basic computer and chair). */
export function pieceCost(defId: string): number {
  const def = getItemDef(defId);
  return def.price + (def.category === 'desk' ? getItemDef('pc_basic').price + getItemDef('chair_basic').price : 0);
}

/** The zone's total price: only the pieces not taken from the storeroom. */
export function kitCost(office: Office, kitId: string, x = 0, z = 0, rot: Rot = 0): number {
  // D-222: a room's price depends on where it goes (walls it shares or leans on are not bought).
  return kitPlacements(office, kitId, x, z, rot).reduce((sum, p) => sum + (p.stored ? 0 : pieceCost(p.defId)), 0);
}

export type KitLock = 'needs_team' | 'needs_pet' | 'item_not_unlocked' | 'needs_bigger_office' | 'item_needs_tech';

/** D-222: the box a zone covers in the office once placed (a room's box, walls included). */
export function kitRect(kitId: string, x: number, z: number, rot: Rot): { x: number; z: number; w: number; d: number } | null {
  const kit = getKit(kitId);
  if (!kit) return null;
  return { x, z, ...kitSize(kit, rot) };
}

/** Why a zone can't be chosen yet (null: it can). Pieces in the storeroom need nothing. */
export function kitLock(state: GameState, kitId: string): KitLock | null {
  const kit = getKit(kitId);
  if (!kit) return 'item_not_unlocked';
  if (kit.id === 'double_desk' && !unlocked(state, 'team')) return 'needs_team';
  if (kit.id === 'pets' && !(state.office.pets ?? []).length) return 'needs_pet';
  if (parseRoomKit(kitId) && !atLeast(state.office.size as OfficeSize | undefined, 'studio')) return 'needs_bigger_office'; // D-222
  for (const p of kitPlacements(state.office, kitId, 0, 0, 0)) {
    if (p.stored) continue;
    const def = getItemDef(p.defId);
    if (def.locked || !isUnlocked(state, def.id)) return 'item_not_unlocked';
    if (def.minStage && !atLeast(state.office.size as OfficeSize | undefined, def.minStage)) return 'needs_bigger_office';
    if (def.needsTech && !techUnlock(state, def.needsTech)) return 'item_needs_tech';
  }
  return null;
}

/**
 * Does the zone fit there? Each piece is checked against the office with the
 * earlier pieces already in it. Returns the first problem, or null.
 */
export function canPlaceKit(office: Office, kitId: string, x: number, z: number, rot: Rot): PlaceError | null {
  const parts = kitPlacements(office, kitId, x, z, rot);
  const room = parseRoomKit(kitId);
  if (room) {
    // D-222: the whole room inside the building, its doorway not on the building's walls, no room inside another.
    const r = kitRect(kitId, x, z, rot)!;
    if (r.x < 0 || r.z < 0 || r.x + r.w > office.w || r.z + r.d > office.d) return 'out_of_bounds';
    const door = parts.find((p) => p.defId === DOOR_PIECE);
    if (door && (door.x === 0 || door.z === 0)) return 'door_on_wall';
    if (door && office.items.some((it) => it.x === door.x && it.z === door.z && PARTITION_PIECES.includes(it.defId))) return 'door_on_wall';
    if (roomOverlaps(office, r)) return 'room_overlap';
    if (!parts.length) return null; // a room without walls: just the area
  }
  if (!parts.length) return 'not_placeable';
  const trial: Office = { ...office, items: [...office.items] };
  let i = 0;
  for (const p of parts) {
    const err = canPlace(trial, p.defId, p.x, p.z, p.rot);
    if (err) return err;
    trial.items.push({ uid: `__kit${i++}`, defId: p.defId, x: p.x, z: p.z, rot: p.rot } as PlacedItem);
  }
  return null;
}
