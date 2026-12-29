import { getItemDef, ITEMS, OFFICE_GRID, STARTING_ITEMS, type ItemDef, type ItemEffects } from '../../content/officeItems';
import type { GameState, Office, PlacedItem, Rot } from '../model/state';
import { petDef } from '../../content/pets';
import { stageWindows } from '../../content/officeShell';

/**
 * Office layout, placement rules and effects (LS.2–LS.4). Pure simulation:
 * the renderer reads `state.office` and the UI sends buy/move/sell commands.
 */

export const SELL_REFUND = 0.5;

export function createStartingOffice(nextUid: () => string): Office {
  const items: PlacedItem[] = [];
  for (const s of STARTING_ITEMS) {
    const item: PlacedItem = { uid: nextUid(), defId: s.defId, x: s.x, z: s.z, rot: s.rot };
    if (s.mounts) item.mounts = { computer: s.mounts.computer, chair: s.mounts.chair };
    items.push(item);
  }
  return { w: OFFICE_GRID.w, d: OFFICE_GRID.d, items };
}

// ---------------------------------------------------------------- geometry

/** Footprint size after rotation. */
export function rotatedSize(def: ItemDef, rot: Rot): { w: number; d: number } {
  return rot % 2 === 0 ? { ...def.size } : { w: def.size.d, d: def.size.w };
}

/**
 * Maps a local cell/point (at rot 0, origin at the footprint corner) into office
 * coordinates for an item at (x, z) with rotation `rot`. Works for cells (integer,
 * pass +0.5 to address centers) and for fractional positions in cell units.
 * rot r turns the item by r·90° so that its front (+z at rot 0) faces:
 * 0 → +z, 1 → +x, 2 → −z, 3 → −x.
 */
export function toOffice(def: ItemDef, x: number, z: number, rot: Rot, lx: number, lz: number): [number, number] {
  const { w, d } = def.size;
  switch (rot) {
    case 0: return [x + lx, z + lz];
    case 1: return [x + lz, z + (w - lx)];
    case 2: return [x + (w - lx), z + (d - lz)];
    default: return [x + (d - lz), z + lx];
  }
}

/** Inverse of `toOffice`: an office point (cell units) in the item's own frame at rot 0. */
export function fromOffice(def: ItemDef, x: number, z: number, rot: Rot, ox: number, oz: number): [number, number] {
  const { w, d } = def.size;
  const dx = ox - x, dz = oz - z;
  switch (rot) {
    case 0: return [dx, dz];
    case 1: return [w - dz, dx];
    case 2: return [w - dx, d - dz];
    default: return [dz, d - dx];
  }
}

/** Office cells (integer coords) covered by a local rectangle [lx0, lx0+w) × [lz0, lz0+d). */
function rectCells(def: ItemDef, x: number, z: number, rot: Rot, lx0: number, lz0: number, w: number, d: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < w; i++)
    for (let j = 0; j < d; j++) {
      const [cx, cz] = toOffice(def, x, z, rot, lx0 + i + 0.5, lz0 + j + 0.5);
      out.push([Math.floor(cx), Math.floor(cz)]);
    }
  return out;
}

export function footprintCells(def: ItemDef, x: number, z: number, rot: Rot): [number, number][] {
  if (def.layer === 'mount' || def.layer === 'top' || def.layer === 'wall') return [];
  return rectCells(def, x, z, rot, 0, 0, def.size.w, def.size.d);
}

export function reserveCells(def: ItemDef, x: number, z: number, rot: Rot): [number, number][] {
  if (!def.reserve) return [];
  return rectCells(def, x, z, rot, def.reserve.x ?? 0, def.size.d, def.reserve.w, def.reserve.d);
}

/** Use spot in voxels relative to the office floor origin, plus facing angle (rotation.y). */
export function useSpot(item: PlacedItem): { vx: number; vz: number; heading: number; pose: 'sit' | 'stand' | 'lounge' } | null {
  const def = getItemDef(item.defId);
  if (!def.spot) return null;
  const cv = OFFICE_GRID.cellVoxels;
  const [ox, oz] = toOffice(def, item.x, item.z, item.rot, def.spot.x / cv, def.spot.z / cv);
  // At rot 0 a sitter at a desk faces the desk (−z); for sofas / standing spots, the item (−z) too.
  const heading = Math.PI + (item.rot * Math.PI) / 2;
  return { vx: ox * cv, vz: oz * cv, heading, pose: def.spot.pose };
}

// ---------------------------------------------------------------- validation

export type PlaceError = 'out_of_bounds' | 'overlap' | 'blocks_access' | 'unreachable' | 'locked' | 'not_placeable' | 'no_surface' | 'off_surface' | 'needs_table' | 'needs_wall' | 'on_window' | 'room_overlap' | 'door_on_wall';

// ---------------------------------------------------------------- wall art (AJ4, D-216)

/** Which wall and which cells along it a wall piece covers (rot 0: back wall, along x; rot 1: left wall, along z). */
export function wallSpan(def: ItemDef, x: number, z: number, rot: Rot): { wall: 'back' | 'left'; from: number; to: number } | null {
  if (def.layer !== 'wall') return null;
  if (rot === 0 && z === 0) return { wall: 'back', from: x, to: x + def.size.w - 1 };
  if (rot === 1 && x === 0) return { wall: 'left', from: z, to: z + def.size.w - 1 };
  return null;
}

function canHang(office: Office, def: ItemDef, x: number, z: number, rot: Rot, ignoreUid?: string): PlaceError | null {
  const span = wallSpan(def, x, z, rot);
  if (!span) return 'needs_wall';
  const len = span.wall === 'back' ? office.w : office.d;
  if (span.from < 0 || span.to >= len) return 'out_of_bounds';
  // Never on a window (the windows of this building, in voxels along the wall).
  const V = OFFICE_GRID.cellVoxels;
  const wins = stageWindows(office.size ?? 'room', office.w * V, office.d * V)[span.wall];
  const a0 = span.from * V, a1 = (span.to + 1) * V;
  if (wins.some(([start, width]) => a0 < start + width && start < a1)) return 'on_window';
  // Never over another picture; the corner (back wall cell 0, left wall cell 0) is shared by both walls.
  for (const it of office.items) {
    if (it.uid === ignoreUid || it.on) continue;
    const other = wallSpan(getItemDef(it.defId), it.x, it.z, it.rot);
    if (!other) continue;
    if (other.wall === span.wall && other.from <= span.to && span.from <= other.to) return 'overlap';
    if (other.wall !== span.wall && span.from === 0 && other.from === 0) return 'overlap';
  }
  return null;
}

interface Grid {
  solid: Uint8Array; // 1 = solid furniture
  reserved: Uint8Array; // 1 = must stay walkable
  floor: Uint8Array; // 1 = rug
  pet: Uint8Array; // 1 = a pet's toy, bed or bowl (0.44.0): walkable, but nothing else goes there
}

function buildGrid(office: Office, skipUid?: string): Grid {
  const n = office.w * office.d;
  const g: Grid = { solid: new Uint8Array(n), reserved: new Uint8Array(n), floor: new Uint8Array(n), pet: new Uint8Array(n) };
  for (const it of office.items) {
    if (it.uid === skipUid) continue;
    const def = getItemDef(it.defId);
    for (const [cx, cz] of footprintCells(def, it.x, it.z, it.rot)) {
      if (cx < 0 || cz < 0 || cx >= office.w || cz >= office.d) continue;
      if (def.layer === 'floor') { g.floor[cx + cz * office.w] = 1; if (def.door) g.reserved[cx + cz * office.w] = 1; } // D-222: a doorway stays free
      else if (def.layer === 'pet') g.pet[cx + cz * office.w] = 1;
      else g.solid[cx + cz * office.w] = 1;
    }
    for (const [cx, cz] of reserveCells(def, it.x, it.z, it.rot)) {
      if (cx < 0 || cz < 0 || cx >= office.w || cz >= office.d) continue;
      g.reserved[cx + cz * office.w] = 1;
    }
  }
  return g;
}

/** Walkable cells = not solid. Returns how many walkable cells are reachable from `start`. */
function reachable(office: Office, solid: Uint8Array, start: number): Uint8Array {
  const seen = new Uint8Array(solid.length);
  const q = [start];
  seen[start] = 1;
  while (q.length) {
    const c = q.pop()!;
    const x = c % office.w, z = Math.floor(c / office.w);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= office.w || nz >= office.d) continue;
      const k = nx + nz * office.w;
      if (seen[k] || solid[k]) continue;
      seen[k] = 1;
      q.push(k);
    }
  }
  return seen;
}

/**
 * Checks whether `defId` can be placed at (x, z, rot). `ignoreUid` lets an item
 * be moved onto (part of) its own old position.
 */
export function canPlace(office: Office, defId: string, x: number, z: number, rot: Rot, ignoreUid?: string): PlaceError | null {
  const def = getItemDef(defId);
  if (def.locked) return 'locked';
  if (def.layer === 'mount') return 'not_placeable';
  if (def.layer === 'top') return 'needs_table';
  if (def.layer === 'wall') return canHang(office, def, x, z, rot, ignoreUid);
  const g = buildGrid(office, ignoreUid);
  const inside = ([cx, cz]: [number, number]) => cx >= 0 && cz >= 0 && cx < office.w && cz < office.d;
  const cells = footprintCells(def, x, z, rot);
  const reserve = reserveCells(def, x, z, rot);
  if (!cells.every(inside) || !reserve.every(inside)) return 'out_of_bounds';
  for (const [cx, cz] of cells) {
    const k = cx + cz * office.w;
    if (def.layer === 'floor') {
      if (g.floor[k]) return 'overlap';
      if (def.door && (g.solid[k] || g.pet[k])) return 'overlap'; // D-222: a doorway on free floor only
    } else if (def.layer === 'pet') {
      // 0.44.0 (D-155): on free floor only — never on furniture, on a cell kept free to use something, or on another pet thing.
      if (g.solid[k] || g.pet[k]) return 'overlap';
      if (g.reserved[k]) return 'blocks_access';
    } else if (g.solid[k] || g.pet[k]) return 'overlap';
    else if (g.reserved[k]) return 'blocks_access';
  }
  for (const [cx, cz] of reserve) if (g.solid[cx + cz * office.w] || g.pet[cx + cz * office.w]) return 'blocks_access';
  if (def.layer === 'pet') {
    // Walkable: it never cuts the room in two. But a pet must be able to get beside it, and it
    // must not box in the pet things next to it (a toy packed among bowls and beds is no use).
    const W = office.w, c = x + z * W;
    const open = (k: number) => !g.solid[k] && !g.reserved[k] && !g.pet[k] && k !== c;
    const around = (k: number) => {
      const kx = k % W, kz = Math.floor(k / W), out: number[] = [];
      if (kx > 0) out.push(k - 1);
      if (kx < W - 1) out.push(k + 1);
      if (kz > 0) out.push(k - W);
      if (kz < office.d - 1) out.push(k + W);
      return out;
    };
    if (!around(c).some(open)) return 'blocks_access';
    for (const n of around(c)) if (g.pet[n] && !around(n).some(open)) return 'blocks_access';
    return null;
  }

  // Connectivity: every walkable cell must stay reachable (no closed-off pockets,
  // every reserved cell usable).
  const solid = Uint8Array.from(g.solid);
  if (def.layer === 'solid') for (const [cx, cz] of cells) solid[cx + cz * office.w] = 1;
  let start = -1;
  let walkable = 0;
  for (let k = 0; k < solid.length; k++) if (!solid[k]) { walkable++; if (start < 0) start = k; }
  if (start < 0) return 'unreachable';
  const seen = reachable(office, solid, start);
  let count = 0;
  for (let k = 0; k < seen.length; k++) if (seen[k]) count++;
  return count === walkable ? null : 'unreachable';
}

// ---------------------------------------------------------------- tables (0.43.0, D-152)

/** Where an object stands on a table. */
export interface TopSpot { host: string; sx: number; sz: number }

/** Size of a 'top' item on the surface (slots) after turning it `rot` on the table. */
export function topSize(def: ItemDef, rot: Rot): { w: number; d: number } {
  const t = def.top ?? { w: 1, d: 1 };
  return rot % 2 === 0 ? { w: t.w, d: t.d } : { w: t.d, d: t.w };
}

/** The objects standing on a table. */
export function topsOn(office: Office, hostUid: string): PlacedItem[] {
  return office.items.filter((i) => i.on?.host === hostUid);
}

/**
 * Can a 'top' item stand on `spot.host` with its corner at slot (sx, sz), turned
 * `rot` on the table? It must be a table with a surface, fit inside it, and not
 * overlap another object there. `ignoreUid` lets an object move on its own table.
 */
export function canPlaceTop(office: Office, defId: string, spot: TopSpot, rot: Rot, ignoreUid?: string): PlaceError | null {
  const def = getItemDef(defId);
  if (def.locked) return 'locked';
  if (def.layer !== 'top') return 'not_placeable';
  const host = office.items.find((i) => i.uid === spot.host);
  const surf = host ? getItemDef(host.defId).surface : undefined;
  if (!host || !surf || host.on) return 'no_surface';
  if (!Number.isInteger(spot.sx) || !Number.isInteger(spot.sz)) return 'off_surface';
  const ts = topSize(def, rot);
  if (spot.sx < surf.x || spot.sz < surf.z || spot.sx + ts.w > surf.x + surf.w || spot.sz + ts.d > surf.z + surf.d) return 'off_surface';
  for (const o of topsOn(office, host.uid)) {
    if (o.uid === ignoreUid) continue;
    const os = topSize(getItemDef(o.defId), o.rot);
    const a = o.on!;
    if (spot.sx < a.sx + os.w && a.sx < spot.sx + ts.w && spot.sz < a.sz + os.d && a.sz < spot.sz + ts.d) return 'overlap';
  }
  return null;
}

/** First free place for `defId` on a table (row by row from its back corner), or null. */
export function freeTopSpot(office: Office, defId: string, hostUid: string, rot: Rot = 0, ignoreUid?: string): TopSpot | null {
  const host = office.items.find((i) => i.uid === hostUid);
  const surf = host ? getItemDef(host.defId).surface : undefined;
  if (!surf) return null;
  for (let sz = surf.z; sz < surf.z + surf.d; sz++)
    for (let sx = surf.x; sx < surf.x + surf.w; sx++) {
      const spot = { host: hostUid, sx, sz };
      if (canPlaceTop(office, defId, spot, rot, ignoreUid) === null) return spot;
    }
  return null;
}

/**
 * Office position of an object on a table: the centre of its patch (fractional
 * cells), the height it stands at (voxels) and its turn in the room.
 */
export function topPlacement(office: Office, it: PlacedItem): { cx: number; cz: number; y: number; rot: Rot } | null {
  if (!it.on) return null;
  const host = office.items.find((i) => i.uid === it.on!.host);
  if (!host) return null;
  const hd = getItemDef(host.defId);
  if (!hd.surface) return null;
  const ts = topSize(getItemDef(it.defId), it.rot);
  const [cx, cz] = toOffice(hd, host.x, host.z, host.rot, (it.on.sx + ts.w / 2) / 2, (it.on.sz + ts.d / 2) / 2);
  return { cx, cz, y: hd.surface.h, rot: ((host.rot + it.rot) % 4) as Rot };
}

/**
 * Keeps objects with their tables: they share the table's cell (zones and lists
 * see them there), and one whose table is gone, or no longer fits there, goes to
 * the storeroom — never lost. Returns how many went to storage.
 */
export function syncTops(office: Office): number {
  let stored = 0;
  const keep: PlacedItem[] = [];
  const placed = new Set<string>();
  for (const it of office.items) {
    if (!it.on) { keep.push(it); continue; }
    const host = office.items.find((i) => i.uid === it.on!.host);
    // Checked against the objects already kept on that table (the first one wins a clash).
    const err = host ? canPlaceTop({ ...office, items: office.items.filter((o) => !o.on || placed.has(o.uid)) }, it.defId, it.on, it.rot, it.uid) : 'no_surface';
    if (err) { office.storage = [...(office.storage ?? []), { defId: it.defId }]; stored++; continue; }
    it.x = host!.x;
    it.z = host!.z;
    placed.add(it.uid);
    keep.push(it);
  }
  if (stored) office.items = keep;
  return stored;
}

/** Is a placed item where it may be (a table's object on its table, the rest on the floor)? */
/** AJ4 (D-216): the first free place on the walls for a wall piece (back wall first, from the corner), or null. */
export function freeWallSpot(office: Office, defId: string, ignoreUid?: string): { x: number; z: number; rot: Rot } | null {
  for (let i = 0; i < office.w; i++) if (canPlace(office, defId, i, 0, 0, ignoreUid) === null) return { x: i, z: 0, rot: 0 };
  for (let i = 0; i < office.d; i++) if (canPlace(office, defId, 0, i, 1, ignoreUid) === null) return { x: 0, z: i, rot: 1 };
  return null;
}

/**
 * AJ4 (D-216): after the walls change (a move to a building with other windows), a picture that no longer fits where it
 * hung goes to the nearest free place on the walls, or to the storeroom — never stuck on a window, never lost.
 */
export function rehangWallArt(office: Office): void {
  for (const it of [...office.items]) {
    if (getItemDef(it.defId).layer !== 'wall' || canPlace(office, it.defId, it.x, it.z, it.rot, it.uid) === null) continue;
    const spot = freeWallSpot(office, it.defId, it.uid);
    if (spot) Object.assign(it, spot);
    else {
      office.items = office.items.filter((x) => x !== it);
      office.storage = [...(office.storage ?? []), { defId: it.defId }];
    }
  }
}

export function itemFits(office: Office, it: PlacedItem): boolean {
  if (it.on) return canPlaceTop(office, it.defId, it.on, it.rot, it.uid) === null;
  return canPlace(office, it.defId, it.x, it.z, it.rot, it.uid) === null;
}

/** 0.43.0 (D-153): furniture cells (solid) and cells that must stay free to use something (reserved). */
export function floorMasks(office: Office): { solid: Uint8Array; reserved: Uint8Array } {
  const g = buildGrid(office);
  return { solid: g.solid, reserved: g.reserved };
}

/** 0.44.0 (D-155): the pet things on the floor, by cell (cell index → placed item). */
export function petItemCells(office: Office): Map<number, PlacedItem> {
  const out = new Map<number, PlacedItem>();
  for (const it of office.items) {
    if (getItemDef(it.defId).layer !== 'pet') continue;
    if (it.x < 0 || it.z < 0 || it.x >= office.w || it.z >= office.d) continue;
    out.set(it.x + it.z * office.w, it);
  }
  return out;
}

/**
 * 0.44.0 (D-155): keeps the pet things where they may be after anything changed
 * (a layout, a move, furniture bought on top in an old save): one that no longer
 * fits goes to the nearest free cell, or to the storeroom when there is none —
 * never lost. Returns how many moved or were stored.
 */
export function syncPetItems(office: Office): number {
  let changed = 0;
  const keep: PlacedItem[] = [];
  const pets = office.items.filter((i) => getItemDef(i.defId).layer === 'pet');
  if (!pets.length) return 0;
  const work: Office = { ...office, items: office.items.filter((i) => getItemDef(i.defId).layer !== 'pet') };
  for (const it of office.items) {
    if (getItemDef(it.defId).layer !== 'pet') { keep.push(it); continue; }
    if (canPlace(work, it.defId, it.x, it.z, it.rot) === null) { work.items.push(it); keep.push(it); continue; }
    // The nearest cell (by steps) where it fits.
    let best: [number, number] | null = null, bestD = Infinity;
    for (let z = 0; z < office.d; z++) for (let x = 0; x < office.w; x++) {
      const d = Math.abs(x - it.x) + Math.abs(z - it.z);
      if (d < bestD && canPlace(work, it.defId, x, z, it.rot) === null) { best = [x, z]; bestD = d; }
    }
    changed++;
    if (best) { it.x = best[0]; it.z = best[1]; work.items.push(it); keep.push(it); }
    else office.storage = [...(office.storage ?? []), { defId: it.defId }];
  }
  office.items = keep;
  return changed;
}

/** Walkable map for the renderer's path finding (1 = blocked). */
export function blockedCells(office: Office): Uint8Array {
  return buildGrid(office).solid;
}

// ---------------------------------------------------------------- effects

export interface OfficeEffects {
  techSpeed: number;
  designSpeed: number;
  fatigue: number;
  inspiration: number;
  rest: number;
  coffee: number;
  drink: number;
  /** A rest seat with a lamp or plant next to it (AW.C.3): +1 rest, once. */
  cozy: boolean;
  ambiance: number;
  upkeep: number;
  /** Prerelease 1 (D-134): chats bring people closer (1 = as before; the best place counts). */
  social: number;
}

/**
 * The founder works at the desk they chose (D-133), or else at the desk with the
 * best computer (ties: first placed), among desks no employee uses.
 */
export function founderDesk(office: Office): PlacedItem | null {
  if (office.founderDesk) {
    const chosen = office.items.find((it) => it.uid === office.founderDesk);
    if (chosen && !chosen.assignedTo && getItemDef(chosen.defId).category === 'desk') return chosen;
  }
  let best: PlacedItem | null = null;
  let bestScore = -1;
  for (const it of office.items) {
    if (getItemDef(it.defId).category !== 'desk' || it.assignedTo) continue;
    const pc = it.mounts?.computer ? getItemDef(it.mounts.computer).effects ?? {} : {};
    const score = (pc.techSpeed ?? 1) + (pc.designSpeed ?? 1) + (it.mounts?.computer ? 1 : 0);
    if (score > bestScore) { best = it; bestScore = score; }
  }
  return best;
}

/** Ambiance a renovation adds (like a couple of good pieces of furniture). */
export const RENOVATION_AMBIANCE = 2.5;

export function officeEffects(office: Office): OfficeEffects {
  const fx: OfficeEffects = { techSpeed: 1, designSpeed: 1, fatigue: 1, inspiration: 1, rest: 0, coffee: 0, drink: 0, cozy: false, ambiance: 0, upkeep: 0, social: 1 };
  const desk = founderDesk(office);
  const eff = (id?: string): ItemEffects => (id ? getItemDef(id).effects ?? {} : {});
  if (desk) {
    const pc = eff(desk.mounts?.computer);
    const chair = eff(desk.mounts?.chair);
    fx.techSpeed = pc.techSpeed ?? 1;
    fx.designSpeed = pc.designSpeed ?? 1;
    fx.fatigue = chair.fatigue ?? 1;
  } else {
    // No desk at all (should not happen: the last desk can't be sold).
    fx.techSpeed = fx.designSpeed = 0.5;
  }
  let ambianceRaw = 0;
  for (const it of office.items) {
    const def = getItemDef(it.defId);
    const e = def.effects ?? {};
    fx.inspiration = Math.max(fx.inspiration, e.inspiration ?? 1); // best one counts
    fx.rest = Math.max(fx.rest, e.rest ?? 0);
    fx.coffee = Math.max(fx.coffee, e.coffee ?? 0);
    fx.drink = Math.max(fx.drink, e.drink ?? 0);
    fx.social = Math.max(fx.social, e.social ?? 1);
    ambianceRaw += e.ambiance ?? 0;
    fx.upkeep += def.upkeep ?? 0;
    for (const m of [it.mounts?.computer, it.mounts?.chair]) if (m) fx.upkeep += getItemDef(m).upkeep ?? 0;
  }
  // 0.21.0: a renovation (office-or-project decision) makes the whole room nicer, for good.
  // 0.43.0 (D-153): happy pets add a little atmosphere; every pet eats a little every day.
  for (const p of office.pets ?? []) {
    if (p.joy >= 40) ambianceRaw += 0.6;
    fx.upkeep += petDef(p.id)?.upkeep ?? 0;
  }
  fx.ambiance = ambianceRaw + (office.renovated ?? 0) * RENOVATION_AMBIANCE;
  fx.cozy = cozyCorner(office);
  if (fx.cozy) fx.rest += 1;
  return fx;
}

/** A sofa, armchair or beanbag with a lamp or a plant within two cells (one bonus, never stacks). */
export function cozyCorner(office: Office): boolean {
  const box = (it: PlacedItem) => { const rs = rotatedSize(getItemDef(it.defId), it.rot); return { x0: it.x, z0: it.z, x1: it.x + rs.w - 1, z1: it.z + rs.d - 1 }; };
  const near = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) => Math.max(0, b.x0 - a.x1, a.x0 - b.x1) <= 2 && Math.max(0, b.z0 - a.z1, a.z0 - b.z1) <= 2;
  const seats = office.items.filter((it) => getItemDef(it.defId).spot?.pose === 'lounge');
  const cosy = office.items.filter((it) => ['light', 'plant'].includes(getItemDef(it.defId).category));
  return seats.some((s) => cosy.some((c) => near(box(s), box(c))));
}

/** 0..1 with strong diminishing returns: the 10th plant adds very little. */
export function ambianceLevel(raw: number): number {
  return 1 - Math.exp(-raw / 3);
}

export function catalog(): readonly ItemDef[] {
  return ITEMS;
}

export { getItemDef };

/** 0.26.0 (D-082): a facility's multiplier — the best one in the office counts (never stacks). */
export function facility(office: Office, kind: 'testing' | 'learning' | 'polish'): number {
  let best = 1;
  for (const it of office.items) best = Math.max(best, getItemDef(it.defId).effects?.[kind] ?? 1);
  return best;
}
