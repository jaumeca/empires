import { P } from '../palette';
import { VoxelGrid } from '../voxel';

/**
 * Room walls (D-222), original voxel art. Half height (the camera sees into the rooms, like
 * the rest of the diorama), two voxels thick, along the middle of their cells. Every wall joins
 * up with the walls and doorways next to it — and with the building's own walls — so a room
 * made of one-cell pieces reads as one wall. All the walls of the office are drawn as one mesh
 * (plus one for the glass): two draw calls whatever the number of pieces.
 */
export const PART_H = 12; // a little over a desk: people and furniture stay visible behind it
const C = 6; // voxels per cell
const T0 = 2, T1 = 4; // the wall's thickness inside its cell

export type PartKind = 'plain' | 'glass' | 'door';
export interface PartCell { x: number; z: number; kind: PartKind }

const PLASTER = P.partition;
const PLASTER_SHADE = P.partitionShade;
const FRAME = P.woodDark;
const GLASS = P.partitionGlass;

/** Draws one piece at cell (cx, cz) of the grids, joining towards the given sides. */
function drawPiece(solid: VoxelGrid, glass: VoxelGrid, cx: number, cz: number, kind: PartKind, link: { xm: boolean; xp: boolean; zm: boolean; zp: boolean }): void {
  const ox = cx * C, oz = cz * C;
  const H = PART_H;
  if (kind === 'door') {
    // A doorway: two jambs, no lintel (the Empirians walk through it, and they are taller than the walls).
    const alongZ = (link.zm || link.zp) && !(link.xm || link.xp);
    if (alongZ) {
      solid.box(ox + T0, 0, oz, ox + T1, H, oz + 1, FRAME);
      solid.box(ox + T0, 0, oz + C - 1, ox + T1, H, oz + C, FRAME);
    } else {
      solid.box(ox, 0, oz + T0, ox + 1, H, oz + T1, FRAME);
      solid.box(ox + C - 1, 0, oz + T0, ox + C, H, oz + T1, FRAME);
    }
    return;
  }
  // The post in the middle and an arm towards each joined side.
  const spans: [number, number, number, number][] = [[ox + T0, oz + T0, ox + T1, oz + T1]];
  if (link.xm) spans.push([ox, oz + T0, ox + T1, oz + T1]);
  if (link.xp) spans.push([ox + T0, oz + T0, ox + C, oz + T1]);
  if (link.zm) spans.push([ox + T0, oz, ox + T1, oz + T1]);
  if (link.zp) spans.push([ox + T0, oz + T0, ox + T1, oz + C]);
  for (const [x0, z0, x1, z1] of spans) {
    if (kind === 'plain') {
      solid.box(x0, 0, z0, x1, 2, z1, PLASTER_SHADE); // skirting
      solid.box(x0, 2, z0, x1, H - 1, z1, PLASTER);
      solid.box(x0, H - 1, z0, x1, H, z1, FRAME); // top trim
    } else {
      solid.box(x0, 0, z0, x1, 2, z1, FRAME); // bottom rail
      glass.box(x0, 2, z0, x1, H - 1, z1, GLASS);
      solid.box(x0, H - 1, z0, x1, H, z1, FRAME); // top rail
    }
  }
  // A mullion only where the wall turns, ends or meets another one (a straight run of glass stays clear).
  const straight = (link.xm && link.xp && !link.zm && !link.zp) || (link.zm && link.zp && !link.xm && !link.xp);
  if (kind === 'glass' && !straight) solid.box(ox + T0, 0, oz + T0, ox + T1, H, oz + T1, FRAME);
}

/** The walls of the whole office: an opaque grid and a glass one (both null when there are none). */
export function buildPartitions(w: number, d: number, cells: readonly PartCell[]): { solid: VoxelGrid; glass: VoxelGrid | null } | null {
  if (!cells.length) return null;
  const at = new Map(cells.map((c) => [c.x + c.z * w, c]));
  const joins = (x: number, z: number) => x < 0 || z < 0 || at.has(x + z * w); // the building's back and left walls count
  const solid = new VoxelGrid(w * C, PART_H, d * C);
  const glass = new VoxelGrid(w * C, PART_H, d * C);
  let anyGlass = false;
  for (const c of cells) {
    if (c.kind === 'glass') anyGlass = true;
    drawPiece(solid, glass, c.x, c.z, c.kind, { xm: joins(c.x - 1, c.z), xp: c.x + 1 < w && joins(c.x + 1, c.z), zm: joins(c.x, c.z - 1), zp: c.z + 1 < d && joins(c.x, c.z + 1) });
  }
  return { solid, glass: anyGlass ? glass : null };
}

/** One piece on its own (catalogue thumbnail, the preview while placing): a straight wall along x. */
export function partitionPiece(kind: PartKind): VoxelGrid {
  const g = new VoxelGrid(C, PART_H, C);
  // Glass drawn opaque here (the preview and thumbnail have no transparent part).
  drawPiece(g, g, 0, 0, kind, { xm: true, xp: true, zm: false, zp: false });
  return g;
}
