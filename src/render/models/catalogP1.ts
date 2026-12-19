import { P } from '../palette';
import { VoxelGrid } from '../voxel';
import { buildChair, buildDesk } from './furniture';

/**
 * Prerelease 1 (phase G, D-134): a larger furniture catalogue. Original voxel
 * models made in code (ASSET_REGISTRY A-041). 1 floor cell = 6 voxels; at rot 0
 * the front of a piece faces +z.
 */

/** The same voxels with some colours swapped. */
function recolor(g: VoxelGrid, map: Record<number, number>): VoxelGrid {
  const r = new VoxelGrid(g.sx, g.sy, g.sz);
  for (let x = 0; x < g.sx; x++) for (let y = 0; y < g.sy; y++) for (let z = 0; z < g.sz; z++) { const c = g.get(x, y, z); if (c) r.set(x, y, z, map[c] ?? c); }
  return r;
}

// ---------------------------------------------------------------- desks, chairs, computers

/** The basic desk in dark oak with brass handles. */
export function deskOak(): VoxelGrid {
  return recolor(buildDesk(), { [P.woodMid]: P.woodDark, [P.woodLight]: P.woodDark, [P.woodDark]: P.woodDeep });
}

/** The basic desk in white laminate on metal legs. */
export function deskWhite(): VoxelGrid {
  return recolor(buildDesk(), { [P.woodMid]: P.plasticLight, [P.woodLight]: P.white, [P.woodDark]: P.metal, [P.mustard]: P.mint });
}

/** A gaming chair: coral and graphite, with side wings. */
export function chairGaming(): VoxelGrid {
  const g = recolor(buildChair(), { [P.fabricBlue]: P.plastic, [P.fabricBlueDark]: P.coral });
  g.box(0, 6, 6, 1, 9, 9, P.coral); g.box(8, 6, 6, 9, 9, 9, P.coral); // wings
  g.box(1, 5, 1, 8, 6, 6, P.coralDark); // seat stripe
  return g;
}

/** A laptop on the desk (lid open). Desk-local, relative to `monitorX`. */
export function laptop(): VoxelGrid {
  const g = new VoxelGrid(9, 7, 7);
  g.box(0, 0, 2, 9, 1, 7, P.metal); // base
  g.box(1, 0, 3, 8, 1, 6, P.metalDark); // keys
  g.box(0, 1, 1, 9, 7, 2, P.metal); // lid (screen is a separate plane)
  return g;
}

// ---------------------------------------------------------------- storage & tech

/** A metal filing cabinet with three drawers. 1×1. */
export function filingCabinet(): VoxelGrid {
  const g = new VoxelGrid(6, 15, 5);
  g.box(0, 0, 0, 6, 15, 5, P.metal);
  for (const y of [1, 6, 11]) { g.box(1, y, 4, 5, y + 3, 5, P.plasticLight); g.box(2, y + 1, 4, 4, y + 2, 5, P.metalDark); }
  g.box(1, 15, 1, 4, 16, 4, P.white);
  return g;
}

/** A row of lockers with little name tags. 2×1. */
export function lockers(): VoxelGrid {
  const g = new VoxelGrid(12, 22, 5);
  const cols = [P.sky, P.mint, P.lavender, P.coral];
  for (let i = 0; i < 4; i++) {
    g.box(i * 3, 0, 0, i * 3 + 3, 22, 5, cols[i]!);
    g.box(i * 3, 0, 4, i * 3 + 1, 22, 5, P.metalDark); // seams
    g.box(i * 3 + 1, 16, 4, i * 3 + 3, 17, 5, P.metalDark); g.box(i * 3 + 1, 18, 4, i * 3 + 3, 19, 5, P.metalDark); // vents
    g.set(i * 3 + 2, 10, 4, P.ink); g.set(i * 3 + 1, 13, 4, P.white); // handle and tag
  }
  return g;
}

/** An office printer on a little stand, with a page coming out. 1×1. */
export function printer(): VoxelGrid {
  const g = new VoxelGrid(6, 13, 6);
  g.box(0, 0, 0, 6, 7, 6, P.woodPale); // stand
  g.box(1, 1, 5, 5, 6, 6, P.woodMid);
  g.box(0, 7, 0, 6, 11, 6, P.plasticLight);
  g.box(0, 11, 0, 6, 12, 4, P.plastic);
  g.box(1, 10, 5, 5, 11, 6, P.white); g.box(1, 9, 5, 5, 10, 6, P.white); // page
  g.set(5, 11, 5, P.mint); // status light
  return g;
}

/** A small waste-paper bin with a crumpled page. 1×1 (sits centred). */
export function wasteBin(): VoxelGrid {
  const g = new VoxelGrid(6, 6, 6);
  g.box(1, 0, 1, 5, 5, 5, P.metalDark);
  g.box(2, 1, 2, 4, 5, 4, 0);
  g.box(2, 4, 2, 4, 6, 4, P.white);
  return g;
}

/** A standing pendulum clock. 1×1. */
export function standingClock(): VoxelGrid {
  const g = new VoxelGrid(6, 24, 5);
  g.box(0, 0, 0, 6, 24, 5, P.woodDark);
  g.box(1, 2, 4, 5, 13, 5, P.amberGlow); // pendulum window
  g.box(2, 4, 4, 4, 6, 5, P.mustard);
  g.box(1, 15, 4, 5, 21, 5, P.cream); // face
  g.set(3, 18, 4, P.ink); g.set(3, 19, 4, P.ink); g.set(4, 18, 4, P.ink);
  g.box(0, 23, 0, 6, 24, 5, P.woodDeep);
  return g;
}

// ---------------------------------------------------------------- walls of the mind: posters, pictures, boards

/** A pixel-art poster on a slim stand (a little rocket of our own). 1×1. */
export function posterPixel(): VoxelGrid {
  const g = new VoxelGrid(6, 20, 3);
  g.box(2, 0, 1, 4, 8, 2, P.metalDark);
  g.box(0, 8, 1, 6, 20, 2, P.ink);
  g.box(1, 9, 1, 5, 19, 2, P.lavender);
  g.box(2, 12, 1, 4, 17, 2, P.white); g.set(2, 17, 1, P.coral); g.set(3, 17, 1, P.coral); g.set(1, 12, 1, P.coral); g.set(4, 12, 1, P.coral);
  g.set(2, 11, 1, P.mustard); g.set(3, 10, 1, P.amberGlow);
  return g;
}

/** A framed landscape painting on an easel. 1×1. */
export function painting(): VoxelGrid {
  const g = new VoxelGrid(6, 20, 4);
  g.box(0, 0, 2, 1, 14, 3, P.woodDark); g.box(5, 0, 2, 6, 14, 3, P.woodDark); g.box(2, 0, 0, 4, 12, 1, P.woodDark);
  g.box(0, 9, 1, 6, 19, 2, P.mustard);
  g.box(1, 10, 1, 5, 18, 2, P.skyLight);
  g.box(1, 10, 1, 5, 13, 2, P.leaf); g.box(2, 13, 1, 4, 15, 2, P.leafDark); g.set(4, 16, 1, P.amberGlow);
  return g;
}

/** A cork board full of notes. 2×1. */
export function corkboard(): VoxelGrid {
  const g = new VoxelGrid(12, 20, 3);
  g.box(1, 0, 1, 2, 10, 2, P.metalDark); g.box(10, 0, 1, 11, 10, 2, P.metalDark);
  g.box(0, 10, 1, 12, 20, 2, P.woodDark);
  g.box(1, 11, 1, 11, 19, 2, P.terracotta);
  const notes: [number, number, number][] = [[2, 16, P.mustard], [5, 17, P.mint], [8, 15, P.coral], [3, 12, P.sky], [7, 12, P.white], [9, 18, P.lavender]];
  for (const [x, y, c] of notes) g.box(x, y, 0, x + 2, y + 2, 1, c);
  return g;
}

/** A whole wall of ideas: a big board with sketches, notes and threads. 4×1. */
export function ideaWall(): VoxelGrid {
  const g = new VoxelGrid(24, 26, 4);
  g.box(0, 0, 2, 24, 26, 4, P.woodDark);
  g.box(1, 2, 1, 23, 25, 2, P.white);
  const cols = [P.mustard, P.mint, P.coral, P.sky, P.lavender];
  for (let i = 0; i < 14; i++) { const x = 2 + ((i * 7) % 19), y = 4 + ((i * 5) % 18); g.box(x, y, 0, x + 2, y + 2, 1, cols[i % cols.length]!); }
  for (let x = 3; x < 21; x++) g.set(x, 13 + Math.round(Math.sin(x / 2) * 2), 1, P.coralDark); // a red thread
  g.box(1, 0, 1, 23, 2, 2, P.woodMid); // marker tray
  g.set(5, 1, 0, P.coral); g.set(8, 1, 0, P.sky); g.set(11, 1, 0, P.ink);
  return g;
}

// ---------------------------------------------------------------- floor, plants, light

/** A long runner rug. 2×4 (floor). */
export function rugRunner(): VoxelGrid {
  const g = new VoxelGrid(12, 1, 24);
  g.box(0, 0, 0, 12, 1, 24, (x, _y, z) => (x === 0 || x === 11 || z === 0 || z === 23 ? P.coralDark : (Math.floor(z / 3) % 2 ? P.rugB : P.rugA)));
  return g;
}

/** A square rug with a geometric pattern. 3×3 (floor). */
export function rugSquare(): VoxelGrid {
  const g = new VoxelGrid(18, 1, 18);
  g.box(0, 0, 0, 18, 1, 18, (x, _y, z) => {
    const e = Math.min(x, z, 17 - x, 17 - z);
    return e === 0 ? P.fabricBlueDark : e === 3 ? P.mustard : (x + z) % 6 < 3 && e > 4 ? P.rugC : P.cream;
  });
  return g;
}

/** A small cactus in a painted pot. 1×1. */
export function cactusPot(): VoxelGrid {
  const g = new VoxelGrid(6, 11, 6);
  g.box(1, 0, 1, 5, 4, 5, P.sky);
  g.box(1, 3, 1, 5, 4, 5, P.skyLight);
  g.box(2, 4, 2, 4, 10, 4, P.leaf);
  g.box(0, 6, 2, 2, 7, 4, P.leaf); g.box(0, 7, 2, 1, 9, 4, P.leaf);
  g.box(4, 7, 2, 6, 8, 4, P.leafDark); g.box(5, 8, 2, 6, 10, 4, P.leafDark);
  g.set(3, 10, 3, P.coral); // a flower
  return g;
}

/** A slim ficus in a tall pot. 1×1. */
export function plantSlim(): VoxelGrid {
  const g = new VoxelGrid(6, 26, 6);
  g.box(1, 0, 1, 5, 6, 5, P.white);
  g.box(2, 6, 2, 4, 14, 4, P.woodDark);
  for (let y = 12; y < 26; y++) for (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) {
    const r = Math.hypot(x - 2.5, z - 2.5);
    if (r < 3 - Math.abs(y - 19) / 5 && (x * 7 + y * 3 + z * 5) % 4) g.set(x, y, z, (x + y + z) % 3 ? P.leaf : P.leafLight);
  }
  return g;
}

/** A globe lamp on a thin stand. 1×1. */
export function lampGlobe(): VoxelGrid {
  const g = new VoxelGrid(6, 18, 6);
  g.box(1, 0, 1, 5, 1, 5, P.ink);
  g.box(2, 1, 2, 4, 11, 4, P.metalDark);
  g.box(1, 11, 1, 5, 17, 5, P.cream);
  g.box(0, 12, 1, 6, 16, 5, P.cream); g.box(1, 12, 0, 5, 16, 6, P.cream);
  g.box(2, 13, 2, 4, 15, 4, P.amberGlow);
  return g;
}

// ---------------------------------------------------------------- rest, kitchen, play

/** A two-seat loveseat (the big sofa's proportions, a cell narrower). 3×2. */
export function loveseat(): VoxelGrid {
  const g = new VoxelGrid(18, 11, 11);
  for (const [x, z] of [[1, 1], [16, 1], [1, 9], [16, 9]]) g.box(x!, 0, z!, x! + 1, 2, z! + 1, P.woodDeep);
  g.box(0, 2, 0, 18, 5, 11, P.mintDark);
  g.box(2, 5, 3, 9, 6, 11, P.mint); g.box(9, 5, 3, 16, 6, 11, P.mint); // two cushions
  g.box(9, 5, 3, 10, 6, 11, P.mintDark);
  g.box(0, 2, 0, 18, 11, 3, P.mint); // back
  g.box(1, 10, 0, 17, 11, 2, P.mintDark);
  g.box(0, 2, 0, 2, 8, 11, P.mint); g.box(16, 2, 0, 18, 8, 11, P.mint); // arms
  g.box(13, 6, 3, 16, 9, 4, P.mustard); // a pillow, out of the way
  return g;
}

/** A nap pod: a tall rounded shell behind a soft mattress, with a reading light. 3×2. */
export function napPod(): VoxelGrid {
  const g = new VoxelGrid(18, 18, 12);
  g.box(0, 0, 0, 18, 2, 12, P.plastic);
  g.box(0, 2, 0, 18, 5, 12, P.white);
  g.box(2, 5, 3, 16, 6, 12, P.fabricBlue); // mattress
  g.box(0, 2, 0, 18, 11, 3, P.white); // back, like a sofa's
  g.box(0, 11, 0, 18, 18, 2, P.white); // the tall shell, thinner above the head
  g.box(1, 17, 0, 17, 18, 2, P.plasticLight); // its rounded top lip
  g.box(0, 2, 0, 2, 9, 12, P.white); g.box(16, 2, 0, 18, 9, 12, P.white); // sides
  g.box(2, 14, 1, 4, 15, 2, P.amberGlow); g.box(14, 14, 1, 16, 15, 2, P.amberGlow); // reading lights
  g.box(13, 6, 3, 16, 8, 5, P.cream); // a folded blanket
  return g;
}

/** A fridge with magnets. 1×1. */
export function fridge(): VoxelGrid {
  const g = new VoxelGrid(6, 22, 6);
  g.box(0, 0, 0, 6, 22, 6, P.white);
  g.box(0, 14, 5, 6, 15, 6, P.plasticLight); // freezer line
  g.box(5, 4, 5, 6, 12, 6, P.metal); g.box(5, 16, 5, 6, 20, 6, P.metal); // handles
  g.set(1, 18, 5, P.coral); g.set(2, 10, 5, P.mint); g.set(3, 8, 5, P.mustard); g.box(1, 6, 5, 3, 9, 6, P.skyLight); // magnets and a drawing
  return g;
}

/** An espresso bar: a counter with a big machine, cups and a grinder. 3×1. */
export function espressoBar(): VoxelGrid {
  const g = new VoxelGrid(18, 18, 6);
  g.box(0, 0, 0, 18, 9, 6, P.woodDark);
  g.box(0, 9, 0, 18, 10, 6, P.ink); // counter top
  g.box(1, 1, 5, 17, 8, 6, P.woodMid);
  g.box(4, 10, 0, 12, 17, 4, P.metal); // machine
  g.box(5, 12, 3, 11, 15, 4, P.metalDark);
  g.box(6, 17, 1, 10, 18, 3, P.coral);
  g.set(6, 11, 4, P.cream); g.set(9, 11, 4, P.cream); // cups under the spouts
  g.box(13, 10, 1, 16, 16, 4, P.plastic); g.box(13, 16, 1, 16, 18, 4, P.woodDeep); // grinder
  g.box(1, 10, 2, 3, 12, 4, P.white); g.box(1, 12, 2, 3, 13, 4, P.white); // stacked cups
  return g;
}

/** A kitchen table with a fruit bowl and two benches. 3×2. */
export function kitchenTable(): VoxelGrid {
  const g = new VoxelGrid(18, 9, 12);
  g.box(2, 6, 3, 16, 8, 9, P.woodPale); // top
  for (const [x, z] of [[3, 4], [14, 4], [3, 7], [14, 7]]) g.box(x!, 0, z!, x! + 1, 6, z! + 1, P.woodDark);
  g.box(2, 0, 0, 16, 3, 2, P.woodMid); g.box(2, 3, 0, 16, 4, 2, P.woodLight); // benches
  g.box(2, 0, 10, 16, 3, 12, P.woodMid); g.box(2, 3, 10, 16, 4, 12, P.woodLight);
  g.box(7, 8, 5, 11, 9, 7, P.white); g.set(8, 8, 5, P.coral); g.set(9, 8, 6, P.mustard); g.set(10, 8, 5, P.leaf); // fruit bowl
  return g;
}

/** A foosball table. 3×2. */
export function foosball(): VoxelGrid {
  const g = new VoxelGrid(18, 12, 12);
  for (const [x, z] of [[1, 2], [16, 2], [1, 9], [16, 9]]) g.box(x!, 0, z!, x! + 1, 7, z! + 1, P.woodDeep);
  g.box(0, 7, 1, 18, 10, 11, P.woodDark); // box
  g.box(1, 8, 2, 17, 9, 10, P.leaf); // pitch
  g.box(8, 9, 2, 9, 10, 10, P.white); // centre line
  for (const x of [3, 6, 11, 14]) {
    g.box(x, 10, 0, x + 1, 11, 12, P.metal); // rods
    g.set(x, 11, 0, P.ink); g.set(x, 11, 11, P.ink); // handles
    for (const z of [4, 7]) g.set(x, 9, z, x < 9 ? P.coral : P.sky); // players
  }
  return g;
}

/** A pinball machine with a lit backbox. 2×1. */
export function pinball(): VoxelGrid {
  const g = new VoxelGrid(12, 20, 6);
  g.box(2, 0, 4, 3, 7, 5, P.metalDark); g.box(9, 0, 4, 10, 7, 5, P.metalDark); g.box(2, 0, 0, 3, 8, 1, P.metalDark); g.box(9, 0, 0, 10, 8, 1, P.metalDark);
  g.box(1, 7, 0, 11, 10, 6, P.lavender); // cabinet
  g.box(2, 10, 1, 10, 11, 6, P.ink); g.set(4, 10, 3, P.mustard); g.set(7, 10, 2, P.coral); g.set(5, 10, 4, P.mint); // playfield
  g.box(1, 10, 0, 11, 20, 2, P.lavender); // backbox
  g.box(2, 12, 1, 10, 19, 2, P.amberGlow); g.box(4, 14, 1, 8, 17, 2, P.coral);
  return g;
}

/** A demo stand with a fictional console and a big screen. 2×1. */
export function consoleKiosk(): VoxelGrid {
  const g = new VoxelGrid(12, 22, 6);
  g.box(1, 0, 0, 11, 10, 6, P.white);
  g.box(1, 9, 0, 11, 10, 6, P.coral);
  g.box(3, 10, 2, 9, 12, 5, P.plastic); g.set(4, 12, 3, P.coral); g.set(7, 12, 3, P.mint); // the console (a Kubo)
  g.box(2, 12, 0, 10, 21, 2, P.plastic); // screen
  g.box(3, 13, 0, 9, 20, 1, P.sky); g.box(4, 14, 0, 6, 16, 1, P.leaf); g.box(6, 17, 0, 8, 19, 1, P.mustard);
  g.box(0, 21, 0, 12, 22, 3, P.coral); // sign
  return g;
}

/** A giant game controller statue on a plinth. 2×2. */
export function giantController(): VoxelGrid {
  const g = new VoxelGrid(12, 14, 12);
  g.box(1, 0, 1, 11, 3, 11, P.ink);
  g.box(0, 3, 4, 12, 9, 8, P.plasticLight); // body
  g.box(0, 3, 3, 4, 8, 9, P.plasticLight); g.box(8, 3, 3, 12, 8, 9, P.plasticLight); // grips
  g.box(2, 9, 5, 3, 10, 7, P.plastic); g.box(1, 9, 5, 4, 10, 6, P.plastic); // cross pad
  g.set(9, 9, 5, P.coral); g.set(10, 9, 6, P.mint); g.set(8, 9, 6, P.sky); g.set(9, 9, 7, P.mustard); // buttons
  return g;
}

/** A hi-fi: turntable, amplifier and two speakers. 2×1. */
export function hifi(): VoxelGrid {
  const g = new VoxelGrid(12, 16, 5);
  g.box(0, 0, 0, 3, 16, 5, P.woodDark); g.box(9, 0, 0, 12, 16, 5, P.woodDark); // speakers
  for (const x of [0, 9]) { g.box(x + 1, 3, 4, x + 2, 6, 5, P.ink); g.box(x + 1, 9, 4, x + 2, 13, 5, P.ink); }
  g.box(3, 0, 0, 9, 7, 5, P.woodMid); // cabinet
  g.box(3, 7, 0, 9, 9, 5, P.metalDark); // amplifier
  g.set(4, 8, 4, P.amberGlow); g.set(7, 8, 4, P.mint);
  g.box(3, 9, 0, 9, 10, 5, P.woodPale); g.box(4, 10, 1, 8, 11, 4, P.ink); g.set(6, 10, 2, P.coral); // turntable and record
  return g;
}

/** A glass display case with a few precious things inside. 2×1. */
export function glassDisplay(): VoxelGrid {
  const g = new VoxelGrid(12, 22, 6);
  g.box(0, 0, 0, 12, 4, 6, P.woodDeep);
  g.box(0, 21, 0, 12, 22, 6, P.woodDeep);
  for (const x of [0, 11]) g.box(x, 4, 0, x + 1, 21, 6, P.metal);
  g.box(1, 4, 0, 11, 21, 1, P.skyLight); // back glass
  g.box(1, 12, 1, 11, 13, 6, P.skyLight); // glass shelf
  g.box(2, 4, 2, 4, 8, 4, P.mustard); g.box(6, 4, 2, 9, 6, 4, P.lavender); // a cup, a box
  g.box(2, 13, 2, 4, 15, 4, P.coral); g.box(7, 13, 2, 9, 17, 3, P.mint); // a cartridge, a figure
  return g;
}

/** A desk phone (for personal desks). */
export function deskPhone(): VoxelGrid {
  const g = new VoxelGrid(4, 2, 3);
  g.box(0, 0, 0, 4, 1, 3, P.plastic);
  g.box(0, 1, 0, 4, 2, 1, P.coral); // handset
  g.set(1, 0, 2, P.white); g.set(2, 0, 2, P.white);
  return g;
}
