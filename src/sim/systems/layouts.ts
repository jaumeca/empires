import { getItemDef, type ItemDef } from '../../content/officeItems';
import type { Office, PlacedItem, Rot } from '../model/state';
import { canPlace, footprintCells, reserveCells, rotatedSize } from './office';
import { PARTITION_PIECES } from '../../content/rooms';

/**
 * Office layouts (D-142): ready-made arrangements of the furniture the studio already
 * has, by zones — work, meetings, rest, entertainment and exhibition. Choosing one only
 * moves things (free, undoable); every item keeps its identity, so assigned desks keep
 * their owner, their things and their equipment. The placement checks the same rules as
 * the editor (no overlaps, nothing blocked, every walkable cell reachable); if a layout
 * does not fit, nothing is changed. After it, everything can still be moved by hand.
 */
export type LayoutId = 'zones' | 'open' | 'walls';
export const LAYOUTS: readonly LayoutId[] = ['zones', 'open', 'walls'];
export type LayoutGroup = 'work' | 'meeting' | 'rest' | 'fun' | 'show' | 'fill';
export const LAYOUT_ZONES: readonly Exclude<LayoutGroup, 'fill'>[] = ['work', 'meeting', 'rest', 'fun', 'show'];

/** Rectangles in fractions of the room [x0, z0, x1, z1]; the back wall is z = 0, the left wall x = 0. */
type Rect = readonly [number, number, number, number];
export const LAYOUT_PLANS: Record<LayoutId, Record<Exclude<LayoutGroup, 'fill'>, Rect>> = {
  // Each activity in its own corner: work at the back, meetings beside it, rest, games and the showcase at the front.
  zones: { work: [0, 0, 0.56, 0.56], meeting: [0.56, 0, 1, 0.45], show: [0.72, 0.45, 1, 1], fun: [0.4, 0.56, 0.72, 1], rest: [0, 0.56, 0.4, 1] },
  // Desks together in the middle, everything else around them.
  open: { work: [0.12, 0.22, 0.88, 0.76], meeting: [0, 0, 0.34, 0.22], show: [0.34, 0, 1, 0.22], rest: [0, 0.76, 0.5, 1], fun: [0.5, 0.76, 1, 1] },
  // Desks along the back wall, meetings in the middle, the collection on the left wall.
  walls: { work: [0, 0, 1, 0.34], show: [0, 0.34, 0.2, 1], meeting: [0.25, 0.38, 0.75, 0.72], rest: [0.2, 0.72, 0.6, 1], fun: [0.6, 0.72, 1, 1] },
};

const MEETING = new Set(['meeting_table', 'whiteboard', 'corkboard', 'idea_wall', 'training_room']);
const FUN = new Set(['arcade', 'retro_console', 'tv_corner', 'pinball', 'foosball', 'console_kiosk', 'giant_controller', 'hifi', 'beanbag']);
const REST = new Set(['sofa', 'armchair', 'loveseat', 'nap_pod', 'coffee_machine', 'water_cooler', 'fridge', 'espresso_bar', 'kitchen_table', 'side_table', 'coffee_table', 'lamp_arc', 'fountain']);

/** Which zone a piece of furniture belongs to in a layout. */
export function layoutGroup(def: ItemDef): LayoutGroup {
  if (def.category === 'desk' || def.category === 'facility' && !MEETING.has(def.id) || def.category === 'tech' && def.id !== 'hifi' || def.id === 'filing_cabinet' || def.id === 'lockers') return 'work';
  if (MEETING.has(def.id)) return 'meeting';
  if (FUN.has(def.id)) return 'fun';
  if (REST.has(def.id)) return 'rest';
  if (def.showcase || def.category === 'awards' || def.category === 'prestige' || def.category === 'storage' || def.id === 'figure_shelf' || def.id === 'book_stack') return 'show';
  return 'fill'; // plants, lamps, posters, rugs and small things: along the walls and in the corners
}

const ORDER: LayoutGroup[] = ['work', 'meeting', 'show', 'fun', 'rest', 'fill'];
const area = (d: ItemDef) => d.size.w * d.size.d;

interface Cand { x: number; z: number; rot: Rot; score: number }

/** How a layout is packed; the next variant is tried when one does not fit. */
interface Variant { order: 'zone' | 'size'; tidy: boolean; snap?: boolean }
/** First the plan as drawn; in a tight room, zones that reach the nearby walls and looser rows. */
const VARIANTS: Variant[] = [
  { order: 'zone', tidy: true }, { order: 'zone', tidy: true, snap: true }, { order: 'zone', tidy: false, snap: true },
  { order: 'size', tidy: true, snap: true }, { order: 'size', tidy: false, snap: true },
];

/** The arranged items (same objects' ids, new positions), or why it does not fit. */
export function planLayout(office: Office, layout: LayoutId, founderDeskUid?: string): { items: PlacedItem[] } | { error: 'layout_no_fit' | 'unknown_layout' } {
  if (!LAYOUT_PLANS[layout]) return { error: 'unknown_layout' };
  for (const v of VARIANTS) {
    const items = attempt(office, layout, v, founderDeskUid);
    if (items) return { items };
  }
  return { error: 'layout_no_fit' };
}

/** Bounding box of an item with the cells kept free in front of it. */
function extent(def: ItemDef, x: number, z: number, rot: Rot) {
  let x0 = x, z0 = z, x1 = x, z1 = z;
  for (const [cx, cz] of [...footprintCells(def, x, z, rot), ...reserveCells(def, x, z, rot)]) { x0 = Math.min(x0, cx); z0 = Math.min(z0, cz); x1 = Math.max(x1, cx + 1); z1 = Math.max(z1, cz + 1); }
  return { x0, z0, x1, z1 };
}

function attempt(office: Office, layout: LayoutId, v: Variant, founderDeskUid?: string): PlacedItem[] | null {
  const plan = LAYOUT_PLANS[layout];
  const W = office.w, D = office.d;
  const work: Office = { ...office, items: [] };
  const solid = new Uint8Array(W * D), reserved = new Uint8Array(W * D), floor = new Uint8Array(W * D);
  const groupOf = (it: PlacedItem) => layoutGroup(getItemDef(it.defId));
  // D-222: room walls and doorways stay where they are; the rest is arranged around them.
  const fixed = office.items.filter((it) => PARTITION_PIECES.includes(it.defId));
  const rugs = office.items.filter((it) => getItemDef(it.defId).layer === 'floor' && !PARTITION_PIECES.includes(it.defId));
  const solids = office.items.filter((it) => getItemDef(it.defId).layer === 'solid' && !PARTITION_PIECES.includes(it.defId));
  // Big things first (by zone, or all together), the founder's desk first of all so it keeps the best place.
  solids.sort((a, b) => (v.order === 'zone' ? ORDER.indexOf(groupOf(a)) - ORDER.indexOf(groupOf(b)) : 0)
    || Number(b.uid === founderDeskUid) - Number(a.uid === founderDeskUid)
    || area(getItemDef(b.defId)) - area(getItemDef(a.defId)) || (a.uid < b.uid ? -1 : 1));
  const out = new Map<string, PlacedItem>();
  const SNAP = 2;
  const rectCells = (r: Rect) => {
    let x0 = Math.floor(r[0] * W), z0 = Math.floor(r[1] * D), x1 = Math.ceil(r[2] * W), z1 = Math.ceil(r[3] * D);
    if (v.snap) { if (x0 <= SNAP) x0 = 0; if (z0 <= SNAP) z0 = 0; if (W - x1 <= SNAP) x1 = W; if (D - z1 <= SNAP) z1 = D; }
    return [x0, z0, x1, z1] as const;
  };

  const candidates = (def: ItemDef, g: LayoutGroup): Cand[] => {
    const rots: Rot[] = def.rotatable ? [0, 1, 2, 3] : [0];
    const list: Cand[] = [];
    const r = g === 'fill' ? null : rectCells(plan[g]);
    for (const rot of rots) {
      const rs = rotatedSize(def, rot);
      for (let z = 0; z + rs.d <= D; z++)
        for (let x = 0; x + rs.w <= W; x++) {
          const e = extent(def, x, z, rot);
          let score: number;
          if (r) {
            // Outside its zone costs a lot (by how far, counting the space in front); inside, rows from the zone's back corner.
            const over = Math.max(0, r[0] - e.x0) + Math.max(0, e.x1 - r[2]) + Math.max(0, r[1] - e.z0) + Math.max(0, e.z1 - r[3]);
            score = over * 1000 + (e.z0 - r[1]) * 4 + (e.x0 - r[0]) * 0.1;
            // Tidy: desks and tables in straight rows facing the room.
            if (v.tidy && rot !== 0) score += 6;
          } else {
            // Small things: against a wall, best in a corner.
            const toWall = Math.min(x, z, W - x - rs.w, D - z - rs.d);
            const corner = Math.min(x, W - x - rs.w) + Math.min(z, D - z - rs.d);
            score = toWall * 100 + corner + z * 0.01 + x * 0.001;
          }
          // Backs to the walls (rot 0 faces the room from the back wall, rot 1 from the left one).
          if ((rot === 0 && z === 0) || (rot === 1 && x === 0)) score -= 2;
          list.push({ x, z, rot, score });
        }
    }
    return list.sort((a, b) => a.score - b.score);
  };

  const fits = (def: ItemDef, c: Cand) => {
    for (const [cx, cz] of footprintCells(def, c.x, c.z, c.rot)) {
      if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
      const k = cx + cz * W;
      if (def.layer === 'floor' ? floor[k] : solid[k] || reserved[k]) return false;
    }
    if (def.layer === 'floor') return true;
    for (const [cx, cz] of reserveCells(def, c.x, c.z, c.rot)) {
      if (cx < 0 || cz < 0 || cx >= W || cz >= D || solid[cx + cz * W]) return false;
    }
    return true;
  };

  const place = (it: PlacedItem, g: LayoutGroup): boolean => {
    const def = getItemDef(it.defId);
    for (const c of candidates(def, g)) {
      if (!fits(def, c)) continue;
      if (canPlace(work, def.id, c.x, c.z, c.rot) !== null) continue;
      const moved: PlacedItem = { ...it, x: c.x, z: c.z, rot: c.rot };
      work.items.push(moved);
      out.set(it.uid, moved);
      for (const [cx, cz] of footprintCells(def, c.x, c.z, c.rot)) (def.layer === 'floor' ? floor : solid)[cx + cz * W] = 1;
      for (const [cx, cz] of reserveCells(def, c.x, c.z, c.rot)) reserved[cx + cz * W] = 1;
      return true;
    }
    return false;
  };

  for (const it of fixed) {
    const def = getItemDef(it.defId);
    work.items.push(it);
    for (const [cx, cz] of footprintCells(def, it.x, it.z, it.rot)) {
      const k = cx + cz * W;
      if (def.layer === 'floor') { floor[k] = 1; if (def.door) reserved[k] = 1; } else solid[k] = 1;
    }
  }
  for (const it of solids) if (!place(it, groupOf(it))) return null;
  // Rugs last, under the rest and games corners.
  rugs.forEach((it, i) => { if (!place(it, i % 2 ? 'fun' : 'rest')) place(it, 'fill'); });
  if (rugs.some((it) => !out.has(it.uid))) return null;
  // Same order as before (only positions change).
  return office.items.map((it) => out.get(it.uid) ?? it);
}

/** Applies a layout to the office; nothing changes if it does not fit. */
export function applyLayout(office: Office, layout: LayoutId, founderDeskUid?: string): string | null {
  const r = planLayout(office, layout, founderDeskUid);
  if ('error' in r) return r.error;
  office.items = r.items;
  office.layout = layout;
  return null;
}

