import { P } from '../palette';
import { VoxelGrid } from '../voxel';
import { productBox, type ProductArt } from '../productArt';

/**
 * New decoration and physical memories (0.19.0). Original voxel models made in
 * code (ASSET_REGISTRY). Front is +z at rot 0. A floor cell is 6 voxels.
 */

/** A retro console under a small CRT TV on a low cabinet. 2×1 cells (12×6). */
export function retroConsole(): VoxelGrid {
  const g = new VoxelGrid(12, 14, 5);
  g.box(0, 0, 0, 12, 5, 5, P.woodDark); // low cabinet
  g.box(1, 1, 4, 5, 4, 5, P.woodMid); g.box(7, 1, 4, 11, 4, 5, P.woodMid); // doors
  g.box(1, 5, 0, 9, 13, 4, P.plastic); // TV body
  g.box(2, 6, 3, 8, 12, 4, P.ink); // screen
  g.box(3, 8, 3, 5, 11, 4, P.sky); g.box(5, 7, 3, 7, 9, 4, P.mint); // a game on it
  g.box(8, 13, 1, 9, 14, 2, P.metalDark); // antenna
  g.box(9, 5, 1, 12, 6, 4, P.lavender); // console beside the TV
  g.set(10, 6, 3, P.coral); g.set(11, 6, 3, P.mint);
  return g;
}

/** A little shelf of figures (a robot, a pirate, a kart). 1×1 cell (6×6). */
export function figureShelf(): VoxelGrid {
  const g = new VoxelGrid(6, 14, 4);
  g.box(0, 0, 0, 6, 1, 4, P.woodDark);
  g.box(0, 0, 0, 1, 14, 4, P.woodDark); g.box(5, 0, 0, 6, 14, 4, P.woodDark);
  g.box(0, 0, 0, 6, 14, 1, P.woodDeep); // back
  g.box(0, 6, 0, 6, 7, 4, P.woodMid); g.box(0, 13, 0, 6, 14, 4, P.woodMid);
  g.box(1, 7, 1, 3, 9, 3, P.metal); g.box(1, 9, 1, 3, 11, 3, P.lavender); g.set(2, 10, 3 - 1, P.mint); // robot
  g.box(3, 7, 1, 5, 9, 3, P.coral); g.box(3, 9, 1, 5, 11, 3, P.cream); g.box(3, 11, 1, 5, 12, 3, P.ink); // pirate
  g.box(1, 1, 1, 5, 3, 4, P.coral); g.set(1, 1, 3, P.ink); g.set(4, 1, 3, P.ink); g.box(2, 3, 2, 3, 5, 3, P.mustard); // kart
  return g;
}

/** A pile of books on the floor, with a mug on top. 1×1 cell. */
export function bookStack(): VoxelGrid {
  const g = new VoxelGrid(5, 9, 4);
  const colors = [P.coral, P.sky, P.mustard, P.leaf];
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const inset = i % 2;
    g.box(inset, y, 0, 5 - (1 - inset), y + 2, 4, colors[i]!);
    g.box(inset, y, 3, 5 - (1 - inset), y + 2, 4, P.cream); // page edges
    y += 2;
  }
  g.box(2, 8, 1, 3, 9, 2, P.white); // mug
  return g;
}

/** A big monstera in a wicker basket. 2×2 cells (12×12). */
export function monstera(): VoxelGrid {
  const g = new VoxelGrid(12, 22, 12);
  g.box(3, 0, 3, 9, 6, 9, P.woodPale);
  for (let x = 3; x < 9; x += 2) g.box(x, 1, 3, x + 1, 5, 4, P.woodMid); // weave
  const leaf = (cx: number, y: number, cz: number, r: number) => {
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
      const gx = cx + x, gz = cz + z;
      if (gx < 0 || gz < 0 || gx > 11 || gz > 11) continue;
      if (x * x + z * z <= r * r && (x + z) % 3 !== 0) g.set(gx, y, gz, (x + z) % 2 ? P.leaf : P.leafDark);
    }
  };
  for (let y = 6; y < 16; y++) g.set(6, y, 6, P.leafDark);
  leaf(3, 12, 4, 3); leaf(9, 15, 5, 3); leaf(5, 18, 9, 3); leaf(8, 20, 3, 2); leaf(3, 16, 2, 2);
  return g;
}

/** First release (achievement): the cover of the studio's very first game, framed. 1×1 cell. */
export function framedCover(art: ProductArt | null): VoxelGrid {
  const g = new VoxelGrid(6, 13, 3);
  g.box(1, 0, 0, 5, 2, 3, P.woodDark); // stand
  g.box(0, 2, 1, 6, 13, 2, P.mustard); // gold frame
  g.box(1, 3, 1, 5, 12, 2, P.cream);
  if (art) {
    // The real box front, fitted into the frame (4 wide, 9 tall).
    const box = productBox(art);
    const W = box.sz, H = box.sy;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) {
      const c = box.get(1, Math.min(H - 1, Math.floor(((y + 0.5) / 9) * H)), Math.min(W - 1, Math.floor(((x + 0.5) / 4) * W)));
      if (c) g.set(1 + x, 3 + y, 1, c);
    }
  }
  return g;
}

/** Ten games released (achievement): a golden game cartridge on a plinth. 1×1 cell. */
export function goldCartridge(): VoxelGrid {
  const g = new VoxelGrid(6, 13, 4);
  g.box(0, 0, 0, 6, 3, 4, P.woodDeep);
  g.box(1, 3, 1, 5, 12, 3, P.mustard);
  g.box(2, 8, 1, 4, 11, 2, P.cream); // label
  g.box(2, 3, 1, 4, 4, 2, P.amberGlow); // contacts
  g.set(2, 9, 1, P.coral); g.set(3, 10, 1, P.mint);
  return g;
}

/** First content update (achievement): a cork board full of fan letters and drawings. 2×1 cells. */
export function fanBoard(): VoxelGrid {
  const g = new VoxelGrid(12, 17, 3);
  g.box(1, 0, 1, 2, 7, 2, P.woodDark); g.box(10, 0, 1, 11, 7, 2, P.woodDark); // legs
  g.box(0, 7, 0, 12, 17, 2, P.woodMid);
  g.box(1, 8, 1, 11, 16, 2, P.terracotta);
  const notes: [number, number, number][] = [[2, 9, P.white], [5, 12, P.mustard], [8, 9, P.sky], [8, 13, P.white], [2, 13, P.coral], [5, 9, P.mint]];
  for (const [x, y, c] of notes) { g.box(x, y, 1, x + 2, y + 2, 2, c); g.set(x, y + 1, 2, P.coralDark); }
  return g;
}

/** The game cabinet (0.19.0): three shelves for game boxes, a mustard trim. 4×1 cells (24×6). */
export function gameCabinet(): VoxelGrid {
  const g = new VoxelGrid(22, 30, 5);
  g.box(0, 0, 0, 22, 30, 1, P.woodDeep); // back
  g.box(0, 0, 0, 1, 30, 5, P.woodDark); // sides
  g.box(21, 0, 0, 22, 30, 5, P.woodDark);
  for (const y of [0, 10, 20]) g.box(0, y, 0, 22, y + 1, 5, P.woodMid); // shelves
  g.box(0, 29, 0, 22, 30, 5, P.mustard); // top trim
  return g;
}

// ---------------------------------------------------------------- 0.22.0: functional furniture

/** A round-cornered meeting table with two stools at the short ends. 3×2 cells (18×12). */
export function meetingTable(): VoxelGrid {
  const g = new VoxelGrid(18, 9, 12);
  g.box(3, 7, 2, 15, 8, 10, P.woodMid); // top
  g.box(4, 8, 3, 14, 9, 9, P.woodLight);
  g.box(8, 0, 5, 10, 7, 7, P.woodDark); // central leg
  g.box(6, 0, 4, 12, 1, 8, P.woodDark); // foot
  // a laptop and some sticky notes on it
  g.box(5, 9, 4, 8, 9 + 0, 6, P.metalDark);
  g.set(11, 8, 6, P.mustard); g.set(12, 8, 4, P.coral);
  // stools at both ends
  for (const x of [0, 16]) { g.box(x, 0, 5, x + 2, 4, 7, P.metalDark); g.box(x, 4, 4, x + 2, 5, 8, P.fabricBlue); }
  return g;
}

/** A corner TV on a low unit with a games console. 2×1 cells. */
export function tvCorner(): VoxelGrid {
  const g = new VoxelGrid(12, 13, 5);
  g.box(0, 0, 0, 12, 4, 5, P.woodPale);
  g.box(1, 1, 4, 11, 3, 5, P.woodMid);
  g.box(1, 5, 1, 11, 12, 2, P.ink); // flat screen
  g.box(2, 6, 1, 10, 11, 2, P.skyLight); g.box(3, 7, 1, 6, 9, 2, P.mint); // a nature documentary
  g.box(5, 4, 1, 7, 5, 2, P.metalDark); // stand
  g.box(8, 4, 2, 11, 5, 4, P.white); // console
  return g;
}

/** A tall arc lamp. 1×1 cell. */
export function arcLamp(): VoxelGrid {
  const g = new VoxelGrid(6, 20, 6);
  g.box(1, 0, 1, 5, 1, 5, P.metalDark);
  g.box(2, 1, 2, 3, 16, 3, P.metal);
  g.box(2, 16, 2, 5, 17, 3, P.metal);
  g.box(3, 13, 2, 6, 16, 4, P.mustard); // shade
  g.box(4, 12, 3, 5, 13, 4, P.amberGlow);
  return g;
}

/** A tall cupboard with two doors and a plant on top. 2×1 cells. */
export function tallCabinet(): VoxelGrid {
  const g = new VoxelGrid(12, 24, 5);
  g.box(0, 0, 0, 12, 20, 5, P.woodMid);
  g.box(1, 1, 4, 6, 19, 5, P.woodLight); g.box(6, 1, 4, 11, 19, 5, P.woodLight);
  g.set(5, 10, 4, P.metalDark); g.set(6, 10, 4, P.metalDark);
  g.box(4, 20, 1, 8, 22, 4, P.terracotta); g.box(5, 22, 2, 7, 24, 3, P.leaf);
  return g;
}

// ---------------------------------------------------------------- 0.24.0: the Empires Awards statuette

/** Won an Empires Award: a small golden statuette (a stylised Empirian holding a star) on a base. 1×1 cell. */
export function awardStatue(): VoxelGrid {
  const g = new VoxelGrid(6, 16, 6);
  g.box(0, 0, 0, 6, 2, 6, P.woodDeep);
  g.box(1, 2, 1, 5, 3, 5, P.ink);
  g.box(2, 3, 2, 4, 9, 4, P.mustard); // body
  g.box(1, 9, 1, 5, 12, 5, P.mustard); // head
  g.box(2, 10, 0, 4, 11, 1, P.amberGlow); // face shine
  g.box(0, 7, 2, 1, 13, 3, P.mustard); g.box(5, 7, 2, 6, 13, 3, P.mustard); // raised arms
  g.box(2, 13, 2, 4, 15, 4, P.amberGlow); g.set(3, 15, 3, P.amberGlow); // star
  return g;
}

// ---------------------------------------------------------------- 0.26.0: facilities and prestige (D-082)

/** Test lab: a long bench with two test devices, a big monitor with a bug chart and a red lamp. 3×2 cells. */
export function testLab(): VoxelGrid {
  const g = new VoxelGrid(18, 18, 12);
  g.box(0, 6, 0, 18, 7, 9, P.plasticLight); // bench top
  for (const x of [0, 16]) g.box(x, 0, 0, x + 2, 6, 9, P.metalDark);
  g.box(1, 7, 1, 5, 9, 4, P.ink); g.box(2, 9, 1, 4, 13, 2, P.ink); g.box(2, 10, 2, 4, 12, 3, P.screenGlow); // device 1
  g.box(13, 7, 1, 17, 9, 5, P.metal); g.box(14, 9, 2, 16, 10, 4, P.mint); // device 2
  g.box(6, 7, 0, 12, 17, 1, P.ink); g.box(7, 8, 1, 11, 16, 2, P.skyLight); // monitor
  for (const [x, h] of [[7, 3], [8, 5], [9, 2], [10, 4]] as const) g.box(x, 9, 2, x + 1, 9 + h, 3, P.coral); // bug chart
  g.box(15, 13, 0, 17, 15, 2, P.coralDark); g.set(16, 15, 1, P.coral); // red lamp
  g.box(1, 0, 9, 17, 1, 12, P.metal); // cable tray / mat
  return g;
}

/** HW (D-186): the hardware lab — a workbench with tools, a parts rack and a test screen; the prototype sits on top (scene). 3×2 cells. */
export function hwLab(): VoxelGrid {
  const g = new VoxelGrid(18, 18, 12);
  g.box(0, 6, 0, 18, 7, 9, P.woodMid); // bench top
  for (const x of [0, 16]) g.box(x, 0, 0, x + 2, 6, 9, P.metalDark);
  g.box(0, 7, 0, 18, 16, 1, P.metal); // pegboard
  for (const [x, y] of [[2, 12], [5, 10], [8, 13], [12, 11], [15, 13]] as const) g.box(x, y, 1, x + 1, y + 2, 2, P.ink); // tools
  g.box(13, 7, 1, 17, 12, 4, P.ink); g.box(14, 8, 4, 16, 11, 5, P.screenGlow); // test screen
  g.box(1, 7, 1, 4, 8, 4, P.leafDark); for (const x of [1, 3]) g.set(x, 8, 2, P.mustard); // circuit board
  g.box(1, 0, 9, 17, 1, 12, P.metal); // mat
  return g;
}

/** HW (D-186): a console prototype in its shell colour (and the style's silhouette), with its pad. */
export function consolePrototype(color: number, style: string, handheld: boolean): VoxelGrid {
  const g = new VoxelGrid(8, 6, 6);
  if (handheld) {
    g.box(1, 0, 2, 7, 1, 5, color); g.box(3, 1, 2, 5, 2, 4, P.screenGlow); g.set(1, 1, 3, P.ink); g.set(6, 1, 3, P.coral);
    return g;
  }
  const tall = style === 'futuristic' || style === 'industrial' ? 3 : style === 'compact' ? 1 : 2;
  g.box(0, 0, 0, 6, tall, 4, color);
  if (style === 'futuristic') g.box(0, tall - 1, 4, 6, tall, 4, P.screenGlow);
  if (style === 'retro') g.box(1, tall, 1, 5, tall + 1, 3, P.ink);
  g.set(5, 1, 4 - 1, P.mint); // power light
  g.box(6, 0, 4, 8, 1, 6, P.plastic); // pad
  return g;
}

/** Training room: rows of small desks facing a board with a diagram. 3×2 cells. */
export function trainingRoom(): VoxelGrid {
  const g = new VoxelGrid(18, 18, 12);
  g.box(1, 4, 0, 17, 17, 1, P.white); g.box(0, 3, 0, 18, 4, 2, P.woodMid); // board + ledge
  g.box(3, 12, 1, 8, 13, 2, P.sky); g.box(9, 9, 1, 15, 10, 2, P.coral); g.box(4, 7, 1, 7, 8, 2, P.mint); // diagram
  for (const x of [1, 7, 13]) for (const z of [5, 9]) { g.box(x, 3, z, x + 4, 4, z + 2, P.woodLight); g.box(x + 1, 0, z, x + 3, 3, z + 2, P.metalDark); }
  return g;
}

/** Sound booth: a small padded cabin with a window, a microphone inside and an ON AIR light. 2×2 cells. */
export function soundBooth(): VoxelGrid {
  const g = new VoxelGrid(12, 22, 12);
  g.box(0, 0, 0, 12, 20, 12, P.fabricBlueDark);
  g.box(1, 1, 11, 11, 19, 12, P.fabricBlue); // front panel
  g.box(3, 9, 11, 9, 16, 12, P.skyLight); // window
  g.box(5, 9, 10, 6, 14, 11, P.metal); g.box(4, 13, 10, 7, 15, 11, P.ink); // mic seen through the window
  g.box(1, 2, 11, 3, 18, 12, P.fabricBlueDark); // door edge
  for (let x = 1; x < 11; x += 2) for (let y = 2; y < 18; y += 4) g.set(x, y, 11, P.fabricBlueDark); // padding
  g.box(4, 20, 4, 8, 22, 8, P.coralDark); g.box(5, 21, 5, 7, 22, 7, P.coral); // ON AIR
  return g;
}

/** The studio museum: a long glass display on a plinth (the studio's game boxes go inside). 4×2 cells. */
export function studioMuseum(): VoxelGrid {
  const g = new VoxelGrid(24, 20, 12);
  g.box(0, 0, 0, 24, 5, 12, P.woodDeep); // plinth
  g.box(0, 5, 0, 24, 6, 12, P.mustard); // gold trim
  g.box(0, 6, 0, 1, 19, 12, P.skyLight); g.box(23, 6, 0, 24, 19, 12, P.skyLight); // glass sides
  g.box(0, 6, 0, 24, 19, 1, P.woodDark); // back
  g.box(0, 19, 0, 24, 20, 12, P.woodDeep); // top
  g.box(1, 12, 1, 23, 13, 11, P.woodPale); // shelf
  g.box(9, 1, 12 - 1, 15, 4, 12, P.mustard); // name plate
  return g;
}

/** Trophy cabinet: a tall glass cabinet with golden cups and stars. 2×1 cells. */
export function trophyCabinet(): VoxelGrid {
  const g = new VoxelGrid(12, 24, 6);
  g.box(0, 0, 0, 12, 24, 6, P.woodDark);
  g.box(1, 1, 5, 11, 23, 6, P.skyLight);
  g.box(1, 1, 1, 11, 23, 5, P.woodDeep);
  for (const y of [8, 16]) g.box(1, y, 1, 11, y + 1, 5, P.woodMid);
  for (const [x, y] of [[2, 2], [7, 2], [3, 9], [8, 9], [5, 17]] as const) { g.box(x, y, 2, x + 2, y + 1, 4, P.mustard); g.box(x, y + 1, 2, x + 2, y + 4, 4, P.amberGlow); g.set(x, y + 4, 3, P.mustard); }
  return g;
}

/** Indoor fountain: a round stone basin, a column and water. 2×2 cells. */
export function fountain(): VoxelGrid {
  const g = new VoxelGrid(12, 14, 12);
  for (let x = 0; x < 12; x++) for (let z = 0; z < 12; z++) {
    const d = Math.hypot(x - 5.5, z - 5.5);
    if (d < 6) { g.set(x, 0, z, P.metal); if (d > 4.6) { g.set(x, 1, z, P.metal); g.set(x, 2, z, P.metal); } else g.set(x, 1, z, P.sky); }
  }
  g.box(5, 2, 5, 7, 10, 7, P.metal); g.box(4, 10, 4, 8, 11, 8, P.metal);
  g.box(5, 11, 5, 7, 13, 7, P.skyLight); g.set(6, 13, 6, P.white); // water jet
  for (const [x, z] of [[2, 5], [9, 6], [5, 9], [6, 2]] as const) g.set(x, 2, z, P.skyLight);
  return g;
}

// ---------------------------------------------------------------- 0.36.0: keepsakes of the studio's big moments (D-106)

/** A superproduction became a landmark: a clapperboard-topped plinth with a golden "1". 1×1 cell. */
export function landmarkPlinth(): VoxelGrid {
  const g = new VoxelGrid(6, 18, 6);
  g.box(0, 0, 0, 6, 2, 6, P.ink);
  g.box(1, 2, 1, 5, 9, 5, P.cream); // plinth
  g.box(1, 5, 0, 5, 6, 1, P.mustard); // golden band
  g.box(0, 9, 0, 6, 10, 6, P.ink); // top slab
  g.box(1, 10, 2, 5, 13, 4, P.ink); // clapperboard
  for (const x of [1, 3]) g.box(x, 13, 2, x + 1, 14, 4, P.white); // stripes
  g.box(2, 14, 2, 4, 17, 4, P.mustard); g.set(2, 16, 2, P.amberGlow); // golden "1"
  return g;
}

/** What the studio is known for: a framed plaque with a branch-coloured emblem. 1×1 cell. */
export function specialtyPlaque(): VoxelGrid {
  const g = new VoxelGrid(6, 12, 3);
  g.box(2, 0, 1, 4, 4, 2, P.woodDark); // stand
  g.box(0, 4, 0, 6, 12, 2, P.woodDeep); // frame
  g.box(1, 5, 1, 5, 11, 2, P.cream);
  g.box(2, 7, 2, 4, 10, 3, P.sky); g.set(2, 9, 2, P.mint); g.set(3, 7, 2, P.coral); // emblem
  g.box(1, 5, 2, 5, 6, 3, P.mustard); // brass name plate
  return g;
}

/**
 * 0.38.0 (D-117): the museum's pieces — one small object per kind of milestone
 * (original voxel art), standing in the museum facility's display cases.
 * Each fits in 4×6×4 voxels (MUSEUM_SLOTS in catalogModels).
 */
export function museumPiece(kind: string): VoxelGrid {
  const g = new VoxelGrid(4, 6, 4);
  g.box(0, 0, 0, 4, 1, 4, P.woodDeep); // its little plinth
  switch (kind) {
    case 'first_game': g.box(1, 1, 1, 3, 5, 3, P.coral); g.box(1, 4, 1, 3, 5, 3, P.cream); break; // the first box
    case 'first_hit': g.box(1, 1, 1, 3, 2, 3, P.mustard); g.box(1, 2, 1, 3, 5, 3, P.amberGlow); g.set(2, 5, 2, P.mustard); break; // a gold cup
    case 'first_award': g.box(1, 1, 1, 3, 2, 3, P.mustard); g.box(2, 2, 2, 3, 5, 3, P.mustard); g.set(1, 4, 2, P.amberGlow); g.set(2, 5, 2, P.amberGlow); break; // a statuette
    case 'cult': g.box(1, 1, 1, 3, 4, 3, P.lavender); g.set(1, 4, 1, P.coral); g.set(2, 4, 1, P.coral); break; // a worn cartridge
    case 'first_saga': g.box(0, 1, 1, 4, 2, 3, P.sky); g.box(0, 2, 1, 4, 3, 3, P.mint); g.box(1, 3, 1, 3, 4, 3, P.coral); break; // stacked boxes
    case 'first_super': g.box(1, 1, 1, 3, 5, 3, P.white); g.set(1, 1, 1, P.coral); g.set(2, 1, 2, P.coral); g.set(2, 5, 2, P.coral); break; // a rocket
    case 'big_flop': g.box(1, 1, 1, 3, 4, 3, P.metalDark); g.set(2, 2, 1, P.coral); g.set(1, 3, 1, P.coral); break; // a cracked cartridge
    case 'tech': g.box(1, 1, 1, 3, 2, 3, P.mintDark); g.box(1, 2, 1, 3, 3, 3, P.metal); g.set(1, 3, 1, P.mint); g.set(2, 3, 2, P.mint); break; // a chip
    case 'anniversary': g.box(0, 1, 0, 4, 3, 4, P.cream); g.box(0, 3, 0, 4, 4, 4, P.coral); g.set(2, 4, 2, P.mustard); g.set(2, 5, 2, P.amberGlow); break; // a cake
    case 'first_commission': g.box(0, 1, 1, 4, 4, 3, P.woodMid); g.box(1, 4, 1, 3, 5, 3, P.woodDark); g.set(2, 2, 1, P.mustard); break; // a briefcase
    case 'abroad': g.box(1, 1, 1, 3, 2, 3, P.woodDark); g.box(0, 2, 0, 4, 5, 4, P.sky); g.set(1, 3, 0, P.leaf); g.set(2, 4, 0, P.leaf); break; // a globe
    case 'rights': g.box(1, 1, 1, 3, 2, 3, P.mustard); g.box(1, 2, 1, 2, 5, 2, P.mustard); g.set(2, 4, 1, P.mustard); break; // a key
    case 'first_console': g.box(0, 1, 1, 4, 3, 3, P.ink); g.set(1, 3, 1, P.coral); g.set(2, 3, 2, P.mint); g.box(1, 3, 2, 3, 4, 3, P.metal); break; // a little console with its pad
    case 'million': g.box(0, 1, 0, 4, 2, 4, P.mustard); g.box(1, 2, 1, 3, 3, 3, P.amberGlow); g.set(2, 3, 2, P.mustard); break; // a pile of coins
    default: g.box(1, 1, 1, 3, 4, 3, P.cream);
  }
  return g;
}
