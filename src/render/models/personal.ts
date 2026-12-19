import { P } from '../palette';
import { VoxelGrid } from '../voxel';
import { deskPhone } from './catalogP1';
import type { TraitId } from '../../sim/model/state';

/**
 * Personal things on each desk (0.18.0, "la oficina como un pequeño mundo").
 * Purely decorative: what sits on someone's desk says who they are. Original
 * voxel models made in code (ASSET_REGISTRY).
 */

/** Perfectionist: a neat stack of papers with a pen lined up beside it. */
function paperStack(): VoxelGrid {
  const g = new VoxelGrid(3, 4, 4);
  g.box(0, 0, 0, 3, 1, 4, P.white);
  g.box(0, 1, 0, 3, 2, 4, P.cream);
  g.box(0, 2, 0, 3, 3, 4, P.white);
  g.box(2, 3, 0, 3, 4, 4, P.sky); // the pen, lined up on top
  return g;
}

/** Curious: a tiny globe on its stand. */
function globe(): VoxelGrid {
  const g = new VoxelGrid(3, 5, 3);
  g.box(0, 0, 0, 3, 1, 3, P.woodDark);
  g.set(1, 1, 1, P.metalDark);
  g.box(0, 2, 0, 3, 5, 3, P.sky);
  g.set(0, 3, 1, P.leaf); g.set(1, 4, 0, P.leaf); g.set(2, 2, 2, P.leaf); g.set(1, 3, 2, P.leafDark);
  return g;
}

/** Sociable: a photo of friends in a little frame. */
function photoFrame(): VoxelGrid {
  const g = new VoxelGrid(4, 4, 2);
  g.box(0, 0, 0, 4, 4, 1, P.mustard);
  g.box(1, 1, 0, 3, 3, 1, P.skyLight);
  g.set(1, 1, 0, P.coral); g.set(2, 1, 0, P.mint);
  g.set(1, 0, 1, P.mustard); g.set(2, 0, 1, P.mustard); // foot
  return g;
}

/** Night owl: a can of something with far too much caffeine. */
function energyCan(): VoxelGrid {
  const g = new VoxelGrid(2, 4, 2);
  g.box(0, 0, 0, 2, 4, 2, P.lavender);
  g.box(0, 2, 0, 2, 3, 2, P.mustard);
  g.box(0, 3, 0, 2, 4, 2, P.metal);
  return g;
}

/** Everyone else (and the founder): a small cactus. */
function cactus(): VoxelGrid {
  const g = new VoxelGrid(3, 5, 3);
  g.box(0, 0, 0, 3, 2, 3, P.terracotta);
  g.box(1, 2, 1, 2, 5, 2, P.leaf);
  g.set(0, 3, 1, P.leafDark);
  g.set(2, 4, 1, P.leafDark);
  return g;
}

/** A tiny collectible figure on a round base (Prerelease 1). Original, no known character. */
function figure(): VoxelGrid {
  const g = new VoxelGrid(3, 6, 3);
  g.box(0, 0, 0, 3, 1, 3, P.plastic);
  g.box(1, 1, 1, 2, 3, 2, P.coral); // body
  g.box(0, 2, 1, 3, 3, 2, P.coral); // arms
  g.box(1, 3, 1, 2, 4, 2, P.wallPeach); // face
  g.box(1, 4, 1, 2, 5, 2, P.mustard); // hat
  return g;
}

/** Big studio headphones resting on the desk. */
function headphones(): VoxelGrid {
  const g = new VoxelGrid(5, 4, 2);
  g.box(0, 0, 0, 1, 2, 2, P.plastic);
  g.box(4, 0, 0, 5, 2, 2, P.plastic);
  g.set(0, 2, 0, P.metalDark); g.set(4, 2, 0, P.metalDark);
  g.box(0, 3, 0, 5, 4, 1, P.metalDark); // headband
  g.set(0, 1, 1, P.mint); g.set(4, 1, 1, P.mint);
  return g;
}

/** A small bonsai in a shallow tray. */
function bonsai(): VoxelGrid {
  const g = new VoxelGrid(4, 5, 3);
  g.box(0, 0, 0, 4, 1, 3, P.terracottaDark);
  g.box(1, 1, 1, 2, 3, 2, P.woodDark);
  g.set(2, 2, 1, P.woodDark);
  g.box(0, 3, 0, 3, 4, 3, P.leafDark);
  g.box(2, 3, 0, 4, 5, 2, P.leaf);
  g.set(0, 4, 1, P.leaf);
  return g;
}

/** A rubber duck: the oldest debugging tool there is. */
function duck(): VoxelGrid {
  const g = new VoxelGrid(3, 3, 3);
  g.box(0, 0, 0, 3, 2, 3, P.mustard);
  g.box(1, 2, 1, 2, 3, 3, P.mustard);
  g.set(1, 2, 0, P.coral); // beak
  return g;
}

/** A little desk clock. */
function clock(): VoxelGrid {
  const g = new VoxelGrid(4, 4, 2);
  g.box(0, 0, 0, 4, 4, 2, P.mint);
  g.box(1, 1, 0, 3, 3, 1, P.white);
  g.set(1, 2, 0, P.ink); g.set(2, 2, 0, P.ink);
  return g;
}

const BY_ID: Record<string, () => VoxelGrid> = {
  papers: paperStack, globe, photo: photoFrame, can: energyCan, cactus,
  figure, headphones, bonsai, duck, clock, phone: deskPhone,
};

/** A desk object chosen by the player (Prerelease 1, D-133). Unknown ids fall back to a cactus. */
export function deskObject(id: string): VoxelGrid {
  return (BY_ID[id] ?? cactus)();
}

/** The same voxels turned a quarter around the vertical axis. */
function turned(g: VoxelGrid): VoxelGrid {
  const r = new VoxelGrid(g.sz, g.sy, g.sx);
  for (let x = 0; x < g.sx; x++) for (let y = 0; y < g.sy; y++) for (let z = 0; z < g.sz; z++) { const c = g.get(x, y, z); if (c) r.set(z, y, g.sx - 1 - x, c); }
  return r;
}

/**
 * Where the chosen objects go on a desk (D-133): the first in the personal
 * corner, the second centred in the desk's free patch (`slotB`), turned a
 * quarter if it is wider than the patch.
 */
export function deskObjectsPlaced(anchor: { personal?: [number, number, number]; slotB?: [number, number, number, number] }, ids: readonly string[]): { grid: VoxelGrid; at: [number, number, number] }[] {
  const out: { grid: VoxelGrid; at: [number, number, number] }[] = [];
  if (anchor.personal && ids[0]) out.push({ grid: deskObject(ids[0]), at: anchor.personal });
  if (anchor.slotB && ids[1]) {
    const [x, z, w, d] = anchor.slotB;
    let g = deskObject(ids[1]);
    if (g.sx > w && g.sz <= w) g = turned(g);
    out.push({ grid: g, at: [x + Math.floor((w - g.sx) / 2), 10, z + Math.floor((d - g.sz) / 2)] });
  }
  return out;
}

/** Where the desk mat lies (under the keyboard, a hair above the desktop). */
export const deskMatAt = (monitorX: number): [number, number, number] => [monitorX + 1, 9.4, 6];

/** Desk mat colours (index 1..5; 0 = no mat). */
export const DESK_MAT_COLORS = [0, P.coral, P.mint, P.sky, P.lavender, P.plastic];

/** A thin mouse/desk mat. */
export function deskMat(color: number, w = 7, d = 5): VoxelGrid {
  const g = new VoxelGrid(w, 1, d);
  g.box(0, 0, 0, w, 1, d, color);
  return g;
}

export function personalItem(trait: TraitId | undefined): VoxelGrid {
  switch (trait) {
    case 'perfectionist': return paperStack();
    case 'curious': return globe();
    case 'sociable': return photoFrame();
    case 'night_owl': return energyCan();
    default: return cactus();
  }
}

/**
 * 0.31.0 (block 7): the second team's pennant — a little lavender flag on the
 * desks of whoever is in it, so the two teams can be told apart at a glance.
 */
export function teamPennant(): VoxelGrid {
  const g = new VoxelGrid(5, 8, 2);
  g.box(0, 0, 0, 3, 1, 2, P.metalDark); // base
  g.box(1, 1, 0, 2, 8, 1, P.metal); // pole
  g.box(2, 4, 0, 5, 7, 1, P.lavender); // flag
  g.set(4, 4, 0, 0); g.set(4, 6, 0, 0); // a pointed end: a pennant, not a sign
  g.set(3, 5, 0, P.white); // emblem
  return g;
}
