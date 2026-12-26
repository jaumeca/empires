import { getItemDef } from '../../content/officeItems';
import { atLeast, type OfficeSize } from '../../content/officeSizes';
import { PETS } from '../../content/pets';
import { getKit, type KitPart, type ZoneKit } from '../../content/zoneKits';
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

/** The pieces of a zone placed with its corner at (x, z), and which come from the storeroom. */
export function kitPlacements(office: Office, kitId: string, x: number, z: number, rot: Rot): KitPlacement[] {
  const kit = getKit(kitId);
  if (!kit) return [];
  const left = new Map<string, number>();
  for (const s of office.storage ?? []) left.set(s.defId, (left.get(s.defId) ?? 0) + 1);
  return kit.parts.map((p) => {
    const at = partAt(office, kit, p, x, z, rot);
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
export function kitCost(office: Office, kitId: string): number {
  return kitPlacements(office, kitId, 0, 0, 0).reduce((sum, p) => sum + (p.stored ? 0 : pieceCost(p.defId)), 0);
}

export type KitLock = 'needs_team' | 'needs_pet' | 'item_not_unlocked' | 'needs_bigger_office' | 'item_needs_tech';

/** Why a zone can't be chosen yet (null: it can). Pieces in the storeroom need nothing. */
export function kitLock(state: GameState, kitId: string): KitLock | null {
  const kit = getKit(kitId);
  if (!kit) return 'item_not_unlocked';
  if (kit.id === 'double_desk' && !unlocked(state, 'team')) return 'needs_team';
  if (kit.id === 'pets' && !(state.office.pets ?? []).length) return 'needs_pet';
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
