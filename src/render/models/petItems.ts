import { P } from '../palette';
import { VoxelGrid } from '../voxel';

/**
 * 0.44.0 (D-155): toys, beds and bowls for the office pets. Original, code-defined
 * voxel models (D-014, D-017) in the office palette, each inside one cell (6×6
 * voxels) so it never pokes into a neighbour. Built from their own corner; the
 * catalog places them centred in their cell. Beds are sized to who sleeps in them:
 * a small cushion for Nico, a large one for Lucky, a round basket for the cats.
 */

/** A rubber ball with a white band (dogs). 3×3×3. */
export function petBall(): VoxelGrid {
  const g = new VoxelGrid(3, 3, 3);
  g.box(0, 0, 0, 3, 3, 3, (x, y, z) => (y === 1 ? P.white : (x + z) % 2 ? P.coral : P.coralDark));
  for (const [x, y, z] of [[0, 0, 0], [2, 0, 0], [0, 0, 2], [2, 0, 2], [0, 2, 0], [2, 2, 0], [0, 2, 2], [2, 2, 2]]) g.set(x!, y!, z!, 0); // rounded corners
  return g;
}

/** A knotted rope toy (dogs; two can pull it). 6×2×2, along x. */
export function petRope(): VoxelGrid {
  const g = new VoxelGrid(6, 2, 2);
  for (let x = 1; x < 5; x++) g.set(x, 0, 0, x % 2 ? P.cream : P.coral).set(x, 0, 1, x % 2 ? P.coral : P.cream); // twisted strands
  g.box(0, 0, 0, 1, 2, 2, P.coral); g.box(5, 0, 0, 6, 2, 2, P.coral); // knots
  g.set(0, 1, 0, P.cream); g.set(5, 1, 1, P.cream);
  return g;
}

/** A toy mouse with pink ears and a string tail (cats). 5×2×2. */
export function petMouse(): VoxelGrid {
  const g = new VoxelGrid(5, 3, 2);
  g.box(1, 0, 0, 4, 2, 2, P.catGreyLight); // body
  g.set(4, 0, 0, P.catGreyLight); g.set(4, 0, 1, P.petPink); // nose
  g.set(3, 2, 0, P.petPink); g.set(3, 2, 1, P.petPink); // ears
  g.set(3, 1, 0, P.ink); // eye
  g.set(0, 0, 1, P.ink); // tail
  return g;
}

/** A ball of wool with a loose thread (cats; Nico, curious, has a go too). 4×3×4. */
export function petYarn(): VoxelGrid {
  const g = new VoxelGrid(4, 3, 4);
  g.box(0, 0, 0, 3, 3, 3, (x, y, z) => ((x + y * 2 + z) % 3 === 0 ? P.lavender : (x + y + z) % 2 ? P.lavender : P.fabricBlue));
  for (const [x, y, z] of [[0, 0, 0], [2, 0, 0], [0, 0, 2], [2, 0, 2], [0, 2, 0], [2, 2, 2]]) g.set(x!, y!, z!, 0);
  g.set(3, 0, 2, P.lavender); g.set(3, 0, 3, P.lavender); g.set(2, 0, 3, P.lavender); // the loose thread
  return g;
}

/** A small round cushion with a raised rim, for a toy poodle. 5×2×5. */
export function petBedSmall(): VoxelGrid {
  const g = new VoxelGrid(5, 2, 5);
  g.box(0, 0, 0, 5, 1, 5, P.coralDark);
  g.box(1, 1, 0, 4, 2, 1, P.coral); g.box(1, 1, 4, 4, 2, 5, P.coral); g.box(0, 1, 1, 1, 2, 4, P.coral); g.box(4, 1, 1, 5, 2, 4, P.coral); // rim
  g.box(1, 0, 1, 4, 1, 4, P.cream); // soft middle
  g.set(0, 0, 0, 0); g.set(4, 0, 0, 0); g.set(0, 0, 4, 0); g.set(4, 0, 4, 0); // round corners
  return g;
}

/** A large rectangular bed with a bolster at the back and a paw on the cushion, for a bigger dog. 6×3×6. */
export function petBedLarge(): VoxelGrid {
  const g = new VoxelGrid(6, 3, 6);
  g.box(0, 0, 0, 6, 1, 6, P.fabricBlueDark);
  g.box(1, 1, 1, 5, 2, 5, P.skyLight); // cushion
  g.box(0, 1, 0, 6, 3, 1, P.fabricBlue); // bolster (back)
  g.box(0, 1, 1, 1, 2, 6, P.fabricBlue); g.box(5, 1, 1, 6, 2, 6, P.fabricBlue); // sides
  g.set(2, 1, 3, P.white); g.set(3, 1, 3, P.white); g.set(2, 1, 2, P.white); g.set(3, 1, 2, P.white); // a paw print
  return g;
}

/** A round wicker basket with a soft cushion, for the cats. 6×3×6. */
export function petBedCat(): VoxelGrid {
  const g = new VoxelGrid(6, 3, 6);
  const wicker = (x: number, y: number, z: number) => ((x + y + z) % 2 ? P.woodPale : P.woodMid);
  g.box(0, 0, 0, 6, 1, 6, P.woodMid);
  g.box(0, 1, 0, 6, 3, 1, wicker); g.box(0, 1, 5, 6, 2, 6, wicker); g.box(0, 1, 1, 1, 3, 5, wicker); g.box(5, 1, 1, 6, 3, 5, wicker); // rim, lower at the front
  g.box(1, 0, 1, 5, 1, 5, P.lavender); // cushion
  for (const [x, z] of [[0, 0], [5, 0], [0, 5], [5, 5]]) { g.set(x!, 0, z!, 0); g.set(x!, 1, z!, 0); g.set(x!, 2, z!, 0); } // round
  return g;
}

/** A steel food bowl with kibble, on a little mat. 5×2×4. */
export function petBowlFood(): VoxelGrid {
  const g = new VoxelGrid(5, 3, 4);
  g.box(0, 0, 0, 5, 1, 4, P.mint); // mat
  g.box(1, 1, 0, 4, 2, 3, P.metal); // bowl
  g.set(1, 1, 0, 0); g.set(3, 1, 0, 0); g.set(1, 1, 2, 0); g.set(3, 1, 2, 0);
  g.set(2, 2, 1, P.woodDark); g.set(1, 2, 1, P.terracotta); g.set(3, 2, 1, P.woodDark); g.set(2, 2, 0, P.terracotta); g.set(2, 2, 2, P.woodDark); // kibble
  g.set(4, 1, 3, P.white); // a bone sticker on the mat
  return g;
}

/** A steel water bowl, on a little mat. 5×2×4. */
export function petBowlWater(): VoxelGrid {
  const g = new VoxelGrid(5, 3, 4);
  g.box(0, 0, 0, 5, 1, 4, P.sky); // mat
  g.box(1, 1, 0, 4, 2, 3, P.metal);
  g.set(1, 1, 0, 0); g.set(3, 1, 0, 0); g.set(1, 1, 2, 0); g.set(3, 1, 2, 0);
  g.set(2, 2, 1, P.skyLight); g.set(1, 2, 1, P.sky); g.set(3, 2, 1, P.sky); g.set(2, 2, 0, P.sky); g.set(2, 2, 2, P.sky); // water
  g.set(2, 2, 1, P.screenGlow); // a glint
  return g;
}

/** Where each model sits in its cell (centred), with its size. */
/** `bed`: the height (voxels) a pet lies at on it. */
export const PET_ITEM_MODELS: Record<string, { build: () => VoxelGrid; at: [number, number, number]; bed?: number }> = {
  pet_ball: { build: petBall, at: [1.5, 0, 1.5] },
  pet_rope: { build: petRope, at: [0, 0, 2] },
  pet_mouse: { build: petMouse, at: [0.5, 0, 2] },
  pet_yarn: { build: petYarn, at: [1, 0, 1] },
  pet_bed_small: { build: petBedSmall, at: [0.5, 0, 0.5], bed: 1 },
  pet_bed_large: { build: petBedLarge, at: [0, 0, 0], bed: 2 },
  pet_bed_cat: { build: petBedCat, at: [0, 0, 0], bed: 1 },
  pet_bowl_food: { build: petBowlFood, at: [0.5, 0, 1] },
  pet_bowl_water: { build: petBowlWater, at: [0.5, 0, 1] },
};
