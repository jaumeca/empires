import { P } from '../palette';
import { VoxelGrid } from '../voxel';

/**
 * 0.43.0 (D-152): tables with a usable top and the objects that stand on them.
 * Original, code-defined voxel models (D-014, D-017), same palette and scale as
 * the rest of the office (1 cell = 6 voxels). Tables are built at rot 0 from the
 * footprint corner; their top is flat and clear, at the height their catalog
 * `surface.h` says, so objects stand on it without floating or sinking. Objects
 * are built from their own corner, exactly as big as their patch of table
 * (1 slot = 3 voxels), so two neighbours never overlap.
 */

/** A low display table, 2×1 cells. Top surface at y = 8. */
export function displayTable(): VoxelGrid {
  const g = new VoxelGrid(12, 8, 6);
  g.box(0, 7, 0, 12, 8, 6, P.woodMid); // top (flat, clear)
  g.box(0, 6, 0, 12, 7, 1, P.woodDark); g.box(0, 6, 5, 12, 7, 6, P.woodDark); // apron
  for (const [x, z] of [[0, 0], [11, 0], [0, 5], [11, 5]]) g.box(x!, 0, z!, x! + 1, 7, z! + 1, P.woodDeep);
  g.box(1, 2, 1, 11, 3, 5, P.woodDark); // lower shelf
  return g;
}

/** A slim console table for against a wall, 3×1 cells. Top surface at y = 9. */
export function consoleTable(): VoxelGrid {
  const g = new VoxelGrid(18, 9, 6);
  g.box(0, 8, 0, 18, 9, 6, P.white); // top
  g.box(0, 7, 0, 18, 8, 6, P.plasticLight);
  for (const x of [1, 16]) { g.box(x, 0, 1, x + 1, 7, 2, P.metalDark); g.box(x, 0, 4, x + 1, 7, 5, P.metalDark); }
  g.box(2, 3, 1, 16, 4, 5, P.plasticLight); // shelf
  g.box(4, 4, 2, 8, 6, 4, P.sky); g.box(11, 4, 2, 14, 5, 4, P.mustard); // boxes on the shelf
  return g;
}

/** A low coffee table, 2×2 cells (for a sofa corner). Top surface at y = 5. */
export function coffeeTable(): VoxelGrid {
  const g = new VoxelGrid(12, 5, 12);
  g.box(0, 4, 0, 12, 5, 12, P.woodPale); // top
  g.box(0, 3, 0, 12, 4, 12, P.woodLight);
  for (const [x, z] of [[1, 1], [10, 1], [1, 10], [10, 10]]) g.box(x!, 0, z!, x! + 1, 3, z! + 1, P.woodDark);
  g.box(2, 1, 2, 10, 2, 10, P.woodMid); // magazine shelf
  g.box(3, 2, 3, 7, 3, 6, P.coral); // a magazine
  return g;
}

/** A small gold cup on a dark base. 2×2 slots. */
export function topTrophy(): VoxelGrid {
  const g = new VoxelGrid(6, 11, 6);
  g.box(1, 0, 1, 5, 2, 5, P.woodDeep);
  g.box(2, 1, 4, 4, 2, 5, P.mustard); // brass label
  g.box(2, 2, 2, 4, 4, 4, P.mustard); // stem
  g.box(1, 4, 1, 5, 5, 5, P.mustard);
  g.box(1, 5, 1, 5, 9, 5, (x, y, z) => ((x + y + z) % 4 === 0 ? P.cream : P.mustard)); // cup with shine
  g.box(0, 6, 2, 1, 8, 4, P.mustard); g.box(5, 6, 2, 6, 8, 4, P.mustard); // handles
  g.box(2, 8, 2, 4, 9, 4, P.terracottaDark); // inside
  g.set(2, 9, 2, P.cream); // a sparkle
  return g;
}

/** A table lamp with a warm shade. 2×2 slots. */
export function topLamp(): VoxelGrid {
  const g = new VoxelGrid(6, 12, 6);
  g.box(1, 0, 1, 5, 1, 5, P.ink);
  g.box(2, 1, 2, 4, 3, 4, P.coral); // round foot
  g.box(2, 3, 2, 4, 7, 4, P.metal);
  g.box(0, 7, 1, 6, 11, 5, P.cream); g.box(1, 7, 0, 5, 11, 6, P.cream); // shade
  g.box(1, 11, 1, 5, 12, 5, P.cream);
  g.box(2, 7, 2, 4, 9, 4, P.amberGlow); // the bulb seen from below
  return g;
}

/** A succulent in a tiny pot. 1 slot. */
export function topPlant(): VoxelGrid {
  const g = new VoxelGrid(3, 6, 3);
  g.box(0, 0, 0, 3, 2, 3, P.terracotta);
  g.box(0, 2, 0, 3, 3, 3, P.leafDark);
  g.set(1, 3, 1, P.leaf); g.set(0, 3, 1, P.leafLight); g.set(2, 3, 1, P.leafLight); g.set(1, 3, 0, P.leaf); g.set(1, 3, 2, P.leaf);
  g.set(1, 4, 1, P.leafLight); g.set(1, 5, 1, P.coral); // a flower on top
  return g;
}

/** A vase with three flowers. 1 slot. */
export function topVase(): VoxelGrid {
  const g = new VoxelGrid(3, 8, 3);
  g.box(0, 0, 0, 3, 3, 3, P.sky);
  g.box(1, 3, 1, 2, 4, 2, P.skyLight); // neck
  g.set(1, 4, 1, P.leafDark); g.set(1, 5, 1, P.leaf);
  g.set(0, 5, 1, P.leaf); g.set(2, 5, 1, P.leaf);
  g.set(0, 6, 1, P.coral); g.set(1, 7, 1, P.mustard); g.set(2, 6, 1, P.lavender);
  return g;
}

/** A little robot figure (the studio's own mascot idea). 1 slot, faces +z. */
export function topFigure(): VoxelGrid {
  const g = new VoxelGrid(3, 8, 3);
  g.box(0, 0, 0, 3, 1, 3, P.ink); // stand
  g.box(1, 1, 1, 2, 3, 2, P.metal); // legs
  g.box(0, 3, 0, 3, 5, 3, P.mint); // body
  g.set(1, 4, 2, P.mustard); // chest light
  g.box(0, 5, 0, 3, 7, 3, P.plasticLight); // head
  g.set(0, 6, 2, P.ink); g.set(2, 6, 2, P.ink); // eyes
  g.set(1, 7, 1, P.coral); // antenna
  return g;
}

/** A standing photo frame (the team on a good day). 2×1 slots, faces +z. */
export function topFrame(): VoxelGrid {
  const g = new VoxelGrid(6, 6, 3);
  g.box(0, 0, 1, 6, 6, 2, P.woodDark); // frame
  g.box(1, 1, 1, 5, 5, 2, P.skyLight); // photo: sky
  g.box(1, 1, 1, 5, 2, 2, P.leaf); // grass
  g.set(2, 2, 1, P.coral); g.set(2, 3, 1, P.mustard); g.set(4, 2, 1, P.lavender); g.set(4, 3, 1, P.ink); // two little people
  g.box(2, 0, 0, 4, 2, 1, P.woodDeep); // the stand behind it
  return g;
}

/** A row of books between two bookends. 2×1 slots, faces +z. */
export function topBooks(): VoxelGrid {
  const g = new VoxelGrid(6, 5, 3);
  g.box(0, 0, 0, 1, 4, 3, P.metalDark); g.box(5, 0, 0, 6, 4, 3, P.metalDark); // bookends
  const spines = [P.coral, P.sky, P.mustard, P.mint];
  spines.forEach((c, i) => g.box(1 + i, 0, 0, 2 + i, i % 2 ? 4 : 5, 3, c));
  return g;
}

/** A desk globe on a curved stand. 2×2 slots. */
export function topGlobe(): VoxelGrid {
  const g = new VoxelGrid(6, 10, 6);
  g.box(1, 0, 1, 5, 1, 5, P.woodDark);
  g.box(2, 1, 2, 4, 3, 4, P.mustard); // stem
  g.box(1, 3, 1, 5, 8, 5, (x, y, z) => ((x * 3 + y + z * 2) % 5 < 2 ? P.leaf : P.sky)); // the world
  g.box(0, 4, 2, 6, 7, 4, (x, y, z) => ((x + y * 2 + z) % 5 < 2 ? P.leaf : P.sky));
  g.box(2, 4, 0, 4, 7, 6, (x, y, z) => ((x * 2 + y + z) % 5 < 2 ? P.leafDark : P.sky));
  g.box(2, 8, 2, 4, 9, 4, P.mustard); // top pin
  g.set(2, 9, 2, P.mustard);
  return g;
}

/**
 * 0.43.0: «Estatua de Nico» — Nico as the owner showed him: a caramel (apricot)
 * toy poodle in a teddy cut, curly all over, sitting and looking at you. A round
 * fluffy head with no separate topknot, big curly ears that blend into it, small
 * dark eyes, a black nose on a short muzzle hidden in the curls, fluffy front
 * paws. A painted figure on a wooden plinth with a brass plaque. 2×1 cells,
 * facing +z (the room). An original model.
 */
export function nicoStatue(): VoxelGrid {
  const g = new VoxelGrid(12, 20, 6);
  // Plinth with a brass plaque on the front.
  g.box(0, 0, 0, 12, 3, 6, P.woodDeep);
  g.box(0, 2, 0, 12, 3, 6, P.woodMid);
  g.box(3, 0, 5, 9, 2, 6, P.mustard);
  for (const x of [4, 5, 7]) g.set(x, 1, 5, P.terracottaDark); // the engraved name
  // Curls in three caramel tones: light tips, the coat, darker between curls.
  const curl = (x: number, y: number, z: number) => { const k = (x * 7 + y * 3 + z * 5) % 5; return k === 0 ? P.poodleDark : k < 3 ? P.poodle : P.poodleLight; };
  const ear = (x: number, y: number, z: number) => ((x + y * 2 + z) % 3 === 0 ? P.poodleDark : P.poodle);
  const y0 = 3;
  // Sitting: round haunches behind, a curly chest, two fluffy front legs.
  g.box(2, y0, 0, 10, y0 + 4, 4, curl);
  g.box(3, y0 + 3, 1, 9, y0 + 9, 5, curl);
  for (const x of [3, 7]) {
    g.box(x, y0, 3, x + 2, y0 + 5, 5, curl);
    g.box(x, y0, 5, x + 2, y0 + 1, 6, P.poodleLight); // paws resting forward
  }
  // A round, fluffy head (no separate topknot: teddy cut).
  g.box(3, y0 + 9, 1, 9, y0 + 15, 5, curl);
  g.box(4, y0 + 15, 1, 8, y0 + 16, 5, curl);
  for (const [x, y] of [[3, y0 + 9], [8, y0 + 9], [3, y0 + 14], [8, y0 + 14]]) for (const z of [1, 4]) g.set(x!, y!, z, 0); // rounded corners
  // Big curly ears hanging down both sides, merging with the head.
  g.box(1, y0 + 7, 1, 3, y0 + 14, 5, ear);
  g.box(9, y0 + 7, 1, 11, y0 + 14, 5, ear);
  g.set(1, y0 + 7, 1, 0); g.set(10, y0 + 7, 1, 0);
  // A short muzzle in the curls, a black nose, and small dark eyes under the fringe.
  g.box(5, y0 + 10, 5, 7, y0 + 12, 6, P.poodleLight);
  g.set(5, y0 + 11, 5, P.ink); g.set(6, y0 + 11, 5, P.ink);
  g.set(4, y0 + 12, 4, P.ink); g.set(7, y0 + 12, 4, P.ink);
  g.box(4, y0 + 13, 4, 8, y0 + 14, 5, P.poodleLight); // the fringe above the eyes
  // A little tail pom-pom behind.
  g.box(5, y0 + 2, 0, 7, y0 + 4, 1, P.poodleLight);
  return g;
}
