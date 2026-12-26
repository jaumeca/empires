import type { Appearance } from '../../sim/model/state';
import { normalizeLooks } from '../../content/appearance';
import {
  ACCESSORY_COUNT, CLOTH_COLORS, CLOTH_SHADES, HAIR_COLORS, HAIR_SHADES, HAIR_STYLE_COUNT, P, PANTS_COLORS, SKIN_SHADES, SKIN_TONES, TOP_COUNT,
} from '../palette';
import { VoxelGrid } from '../voxel';

/**
 * Modular Empirian (ART_DIRECTION §3, §8.1): rigid skeleton + interchangeable
 * voxel parts + palette. Proportions: head 10×10×9, torso 8×6×5, arms 2×5×2,
 * legs 3×4×3 + shoes. Total height ≈ 21 voxels, head ≈ 45 %.
 */

export interface PartDef {
  grid: VoxelGrid;
  /** Pivot inside the grid, in voxels. */
  origin: [number, number, number];
}

export interface EmpirianParts {
  head: PartDef;
  hair: PartDef; // also holds hats, glasses, beards, headphones
  torso: PartDef;
  armL: PartDef;
  armR: PartDef;
  legL: PartDef;
  legR: PartDef;
}

/** Skeleton offsets in voxels (child relative to parent pivot). */
export const SKELETON = {
  hipsY: 5,
  legX: 2.5,
  torsoTop: 6,
  armX: 5,
  armY: 6,
  headY: 6,
  faceZ: 4.5,
} as const;

const pickIdx = (list: number[], i: number) => list[((i % list.length) + list.length) % list.length] ?? list[0]!;

export function partColors(a: Appearance) {
  const bc = a.beardColor ? a.beardColor - 1 : a.hairColor; // 0 = same as the hair
  return {
    skin: pickIdx(SKIN_TONES, a.skin),
    skinShade: pickIdx(SKIN_SHADES, a.skin),
    hair: pickIdx(HAIR_COLORS, a.hairColor),
    hairShade: pickIdx(HAIR_SHADES, a.hairColor),
    beard: pickIdx(HAIR_COLORS, bc),
    beardShade: pickIdx(HAIR_SHADES, bc),
    cloth: pickIdx(CLOTH_COLORS, a.topColor),
    clothShade: pickIdx(CLOTH_SHADES, a.topColor),
    pants: pickIdx(PANTS_COLORS, a.pantsColor),
  };
}

/** Brows for the face decal (D-130): their shape, coloured like the hair shade. */
export function browLook(a: Appearance): { brows: number; browColor: number } {
  return { brows: a.brows ?? 0, browColor: pickIdx(HAIR_SHADES, a.hairColor) };
}

export function buildEmpirianParts(look: Appearance): EmpirianParts {
  const a = normalizeLooks(look);
  const c = partColors(a);

  // Head: a slightly shaded cube; the face is a separate decal plane.
  const head = new VoxelGrid(10, 10, 9);
  head.box(0, 0, 0, 10, 10, 9, (x, y, z) => ((y === 0 && (x === 0 || x === 9)) || (z === 0 && y === 0) ? c.skinShade : c.skin));

  // Torso varies with the top.
  const torso = new VoxelGrid(8, 7, 5);
  torso.box(0, 0, 0, 8, 6, 5, c.cloth);
  torso.box(0, 0, 0, 8, 1, 5, c.clothShade); // hem
  const top = ((a.top % TOP_COUNT) + TOP_COUNT) % TOP_COUNT;
  if (top === 0) {
    torso.box(3, 5, 4, 5, 6, 5, c.skin); // neckline
  } else if (top === 1) {
    torso.box(1, 6, 0, 7, 7, 2, c.clothShade); // hood bump behind the neck
    torso.box(2, 1, 4, 6, 3, 5, c.clothShade); // front pocket
    torso.box(3, 3, 4, 4, 5, 5, P.cream); // drawstrings
    torso.box(4, 3, 4, 5, 5, 5, P.cream);
  } else if (top === 2) {
    torso.box(2, 5, 4, 6, 6, 5, P.white); // collar
    torso.box(4, 1, 4, 5, 5, 5, P.cream); // buttons line
  } else if (top === 3) {
    torso.box(0, 1, 0, 8, 6, 5, (_x, y) => (y % 2 === 0 ? c.cloth : P.cream));
    torso.box(3, 5, 4, 5, 6, 5, c.skin);
  } else if (top === 4) {
    torso.box(3, 0, 4, 5, 6, 5, P.cream); // open jacket, inner shirt
    torso.box(0, 0, 4, 1, 6, 5, c.clothShade);
    torso.box(7, 0, 4, 8, 6, 5, c.clothShade);
  } else if (top === 5) {
    torso.box(2, 6, 1, 6, 7, 4, c.clothShade); // turtleneck collar around the neck
    torso.box(0, 2, 4, 8, 3, 5, c.clothShade); // knit rib
  } else if (top === 6) {
    torso.box(0, 0, 0, 8, 2, 5, c.pants); // dungarees: waist, bib and straps over a tee
    torso.box(2, 2, 4, 6, 4, 5, c.pants);
    torso.box(2, 4, 4, 3, 6, 5, c.pants); torso.box(5, 4, 4, 6, 6, 5, c.pants);
    torso.box(2, 2, 0, 3, 6, 1, c.pants); torso.box(5, 2, 0, 6, 6, 1, c.pants);
    torso.set(2, 3, 4, P.mustard); torso.set(5, 3, 4, P.mustard); // buttons
    torso.box(3, 5, 4, 5, 6, 5, c.skin);
  } else if (top === 8) {
    // B8 (D-211): a suit — jacket with lapels over a white shirt and a tie.
    torso.box(3, 2, 4, 5, 6, 5, P.white); // shirt
    torso.box(4, 2, 4, 5, 6, 5, P.ink); // tie
    torso.set(4, 5, 4, P.ink);
    torso.box(2, 3, 4, 3, 6, 5, c.clothShade); torso.box(5, 3, 4, 6, 6, 5, c.clothShade); // lapels
    torso.set(3, 1, 4, P.mustard); // button
  } else {
    torso.box(3, 1, 4, 5, 6, 5, P.white); // vest over a white shirt
    torso.box(3, 5, 4, 5, 6, 5, c.skin);
    torso.set(3, 5, 4, P.white); torso.set(4, 4, 4, c.clothShade);
  }
  torso.set(1, 4, 4, P.mustard); // tiny badge (role pin)

  const shortSleeves = top === 0 || top === 3 || top === 6;
  const arm = (): VoxelGrid => {
    const g = new VoxelGrid(2, 5, 2);
    g.box(0, 0, 0, 2, 5, 2, (_x, y) => {
      if (y === 0) return c.skin; // hand
      if (shortSleeves) return y >= 3 ? (top === 3 ? P.cream : c.cloth) : c.skin;
      if (top === 7) return y === 1 ? P.cream : P.white; // shirt sleeves under the vest
      if (top === 8) return y === 1 ? P.white : c.cloth; // jacket sleeves with the shirt cuff
      return y === 1 ? c.clothShade : c.cloth;
    });
    return g;
  };

  const leg = (): VoxelGrid => {
    const g = new VoxelGrid(3, 5, 4);
    g.box(0, 0, 0, 3, 2, 4, P.woodDeep); // shoe (2 voxels), sticks out to the front (+z)
    g.box(0, 0, 0, 3, 1, 4, P.ink); // sole
    g.box(0, 1, 1, 3, 2, 2, P.cream); // side stripe
    g.box(0, 2, 0, 3, 5, 3, c.pants);
    return g;
  };

  return {
    head: { grid: head, origin: [5, 0, 4.5] },
    hair: { grid: buildHair(a, c), origin: [7, 4, 6.5] },
    torso: { grid: torso, origin: [4, 0, 2.5] },
    armL: { grid: arm(), origin: [1, 5, 1] },
    armR: { grid: arm(), origin: [1, 5, 1] },
    legL: { grid: leg(), origin: [1.5, 5, 1.5] },
    legR: { grid: leg(), origin: [1.5, 5, 1.5] },
  };
}

/**
 * Hair + head accessories. Grid 14×19×13; the head occupies x 2..12, y 4..14,
 * z 2..11 (face plane at z = 11). Helpers below use head-relative coordinates.
 */
function buildHair(a: Appearance, c: ReturnType<typeof partColors>): VoxelGrid {
  const g = new VoxelGrid(14, 19, 13);
  const H = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: number) =>
    g.box(x0, y0 + 4, z0, x1, y1 + 4, z1, col);
  const hc = c.hair, hs = c.hairShade;
  const style = ((a.hairStyle % HAIR_STYLE_COUNT) + HAIR_STYLE_COUNT) % HAIR_STYLE_COUNT;
  const acc = ((a.accessory % ACCESSORY_COUNT) + ACCESSORY_COUNT) % ACCESSORY_COUNT;
  const hasCap = acc === 3 || acc === 6; // cap or beanie: the hair only peeks out
  const longHair = style === 3 || style === 11;

  const cap = (yTop: number) => {
    H(1, 10, 1, 13, yTop, 12, hc);
    H(1, 10, 1, 13, 11, 2, hs); // darker band at the back for depth
    // Soften the silhouette: trim the four top corners.
    for (const [x, z] of [[1, 1], [12, 1], [1, 11], [12, 11]] as const) H(x, yTop - 1, z, x + 1, yTop, z + 1, 0);
  };

  if (!hasCap) {
    switch (style) {
      case 0: // short, side part
        cap(12);
        H(1, 7, 1, 2, 10, 10, hc); H(12, 7, 1, 13, 10, 10, hc); H(1, 5, 1, 13, 10, 2, hc);
        H(2, 9, 11, 9, 10, 12, hc); H(2, 10, 11, 12, 11, 12, hc);
        break;
      case 1: // bowl fringe
        cap(12);
        H(1, 5, 1, 2, 10, 11, hc); H(12, 5, 1, 13, 10, 11, hc); H(1, 3, 1, 13, 10, 2, hc);
        H(2, 8, 11, 12, 11, 12, hc); H(2, 8, 11, 12, 9, 12, hs);
        break;
      case 2: // spikes
        cap(11);
        H(1, 7, 1, 2, 10, 9, hc); H(12, 7, 1, 13, 10, 9, hc); H(1, 6, 1, 13, 10, 2, hc);
        for (let i = 0; i < 5; i++) H(2 + i * 2, 11, 3 + (i % 2) * 3, 4 + i * 2, 13 + (i % 2), 5 + (i % 2) * 3, i % 2 ? hc : hs);
        H(2, 9, 11, 12, 10, 12, hc);
        break;
      case 3: // long
        cap(12);
        H(1, -3, 1, 2, 10, 11, hc); H(12, -3, 1, 13, 10, 11, hc); H(1, -4, 0, 13, 10, 2, hc);
        H(2, 9, 11, 12, 11, 12, hc); H(5, 8, 11, 7, 9, 12, hc);
        break;
      case 4: // bun
        cap(12);
        H(1, 6, 1, 2, 10, 10, hc); H(12, 6, 1, 13, 10, 10, hc); H(1, 4, 1, 13, 10, 2, hc);
        H(5, 12, 3, 9, 15, 7, hc); H(5, 12, 3, 9, 13, 7, P.coral);
        H(2, 10, 11, 12, 11, 12, hc);
        break;
      case 5: // afro
        H(0, 6, 0, 14, 15, 11, hc);
        H(1, 15, 1, 13, 15, 10, hs);
        H(0, 14, 0, 1, 15, 1, 0); H(13, 14, 0, 14, 15, 1, 0);
        H(1, 9, 11, 13, 13, 12, hc); H(0, 6, 11, 2, 12, 12, hc); H(12, 6, 11, 14, 12, 12, hc);
        H(2, 6, 2, 12, 10, 11, 0); // keep the head space empty
        H(2, 10, 2, 12, 11, 11, hc);
        break;
      case 6: // buzz cut
        H(1, 10, 1, 13, 11, 12, hs);
        H(1, 8, 1, 2, 10, 10, hs); H(12, 8, 1, 13, 10, 10, hs); H(1, 7, 1, 13, 10, 2, hs);
        break;
      case 7: // ponytail
        cap(12);
        H(1, 7, 1, 2, 10, 10, hc); H(12, 7, 1, 13, 10, 10, hc); H(1, 5, 1, 13, 10, 2, hc);
        H(6, 3, 0, 8, 9, 1, hc); H(6, 9, 0, 8, 10, 1, P.mint);
        H(2, 10, 11, 12, 11, 12, hc);
        break;
      case 8: // bald
        break;
      case 9: // bob (medium)
        cap(12);
        H(1, 2, 1, 2, 10, 11, hc); H(12, 2, 1, 13, 10, 11, hc); H(1, 2, 1, 13, 10, 2, hc);
        H(1, 2, 1, 2, 3, 11, hs); H(12, 2, 1, 13, 3, 11, hs); H(1, 2, 1, 13, 3, 2, hs);
        H(2, 9, 11, 12, 11, 12, hc); H(2, 9, 11, 7, 10, 12, hs);
        break;
      case 10: // short curls
        cap(12);
        H(1, 6, 1, 2, 10, 10, hc); H(12, 6, 1, 13, 10, 10, hc); H(1, 5, 1, 13, 10, 2, hc);
        for (let i = 0; i < 3; i++) for (let x = 2 + (i % 2); x < 12; x += 2) H(x, 12, 2 + i * 3, x + 1, 13, 4 + i * 3, (x + i) % 3 ? hc : hs);
        for (let x = 2; x < 12; x++) H(x, x % 2 ? 9 : 10, 11, x + 1, 11, 12, x % 3 ? hc : hs);
        break;
      case 11: // long curls
        cap(12);
        for (let y = -3; y < 10; y++) { const o = y % 2 === 0 ? 0 : 1; H(o, y, 1, 2, y + 1, 11, y % 3 ? hc : hs); H(12, y, 1, 14 - o, y + 1, 11, y % 3 ? hc : hs); }
        H(1, -4, 0, 13, 10, 2, hc);
        for (let y = -4; y < 10; y += 2) H(1, y, 0, 13, y + 1, 1, hs);
        H(2, 9, 11, 12, 11, 12, hc); H(3, 8, 11, 5, 9, 12, hc); H(9, 8, 11, 11, 9, 12, hc);
        break;
      case 12: // swept back
        cap(12);
        H(1, 6, 1, 2, 10, 10, hc); H(12, 6, 1, 13, 10, 10, hc); H(1, 4, 1, 13, 10, 2, hc);
        for (const x of [3, 6, 9]) H(x, 11, 2, x + 1, 12, 11, hs);
        break;
      case 13: // receding: sides and crown, bare forehead
        H(1, 5, 1, 2, 9, 9, hc); H(12, 5, 1, 13, 9, 9, hc); H(1, 4, 1, 13, 10, 2, hc);
        H(1, 10, 1, 13, 11, 5, hc); H(1, 10, 1, 13, 11, 2, hs);
        break;
    }
  } else {
    // Cap or beanie: hair only peeks out on the sides/back (long hair falls below it).
    if (style !== 6 && style !== 8) {
      const bottom = longHair ? -3 : style === 9 ? 2 : 6;
      H(1, bottom, 1, 2, 9, longHair ? 11 : 9, hc); H(12, bottom, 1, 13, 9, longHair ? 11 : 9, hc); H(1, Math.min(bottom, 5), 1, 13, 9, 2, hc);
    }
    if (acc === 3) {
      H(1, 9, 1, 13, 12, 12, P.coral);
      H(1, 12, 2, 13, 13, 11, P.coral);
      H(5, 13, 5, 7, 14, 7, P.white);
      H(2, 9, 12, 12, 10, 13, P.coralDark); // visor
    } else {
      H(1, 9, 1, 13, 13, 12, c.cloth); // beanie
      H(2, 13, 2, 12, 14, 11, c.cloth);
      H(1, 9, 1, 13, 10, 12, c.clothShade); // folded brim
      for (let x = 2; x < 12; x += 2) H(x, 10, 11, x + 1, 13, 12, c.clothShade); // knit ribs
      H(6, 14, 6, 8, 15, 8, P.white); // pompom
    }
  }

  // Beards (D-130): in front of the face plane (z = 11) and the cheeks; below the
  // chin only at z ≥ 10, in front of the chest, so nothing goes through the torso.
  const bc = c.beard, bs = c.beardShade;
  const beard = a.beard ?? 0;
  const moustache = () => H(4, 3, 11, 10, 4, 12, bc);
  const goatee = () => { H(5, 0, 11, 9, 1, 12, bc); H(6, -1, 10, 8, 0, 12, bc); };
  switch (beard) {
    case 1: // stubble
      H(2, 0, 11, 12, 1, 12, bs); H(2, 1, 11, 3, 3, 12, bs); H(11, 1, 11, 12, 3, 12, bs);
      break;
    case 2: // short
      H(2, 0, 11, 12, 2, 12, bc); H(2, 2, 11, 4, 4, 12, bc); H(10, 2, 11, 12, 4, 12, bc);
      H(5, 1, 11, 9, 2, 12, 0);
      H(1, 0, 5, 2, 4, 11, bc); H(12, 0, 5, 13, 4, 11, bc);
      break;
    case 3: // medium
      H(2, 0, 11, 12, 3, 12, bc); H(5, 1, 11, 9, 3, 12, 0); moustache();
      H(1, 0, 4, 2, 6, 11, bc); H(12, 0, 4, 13, 6, 11, bc);
      H(3, -1, 10, 11, 0, 12, bs);
      break;
    case 4: // full (the legacy beard, unchanged)
      H(2, 0, 11, 12, 3, 12, bc);
      H(5, 1, 11, 9, 2, 12, 0); // mouth gap
      H(1, 0, 4, 2, 6, 11, bc); H(12, 0, 4, 13, 6, 11, bc);
      break;
    case 5: // long
      H(2, 0, 11, 12, 3, 12, bc); H(5, 1, 11, 9, 3, 12, 0); moustache();
      H(1, 0, 4, 2, 6, 11, bc); H(12, 0, 4, 13, 6, 11, bc);
      H(3, -2, 10, 11, 0, 12, bc); H(4, -3, 10, 10, -2, 12, bs); H(5, -4, 11, 9, -3, 12, bc);
      break;
    case 6: goatee(); break;
    case 7: moustache(); break;
    case 8: moustache(); goatee(); H(4, 1, 11, 5, 3, 12, bc); H(9, 1, 11, 10, 3, 12, bc); break;
  }

  // Glasses (D-130): lenses framed around the eyes (x 4–5 and 9–10, y 4–5).
  const glasses = a.glasses ?? 0;
  if (glasses === 1) {
    // Classic (the legacy accessory, unchanged).
    const frame = (x0: number) => {
      H(x0, 3, 11, x0 + 4, 4, 12, P.ink); H(x0, 6, 11, x0 + 4, 7, 12, P.ink);
      H(x0, 3, 11, x0 + 1, 7, 12, P.ink); H(x0 + 3, 3, 11, x0 + 4, 7, 12, P.ink);
    };
    frame(2); frame(8);
    H(6, 5, 11, 8, 6, 12, P.ink);
  } else if (glasses === 2) {
    // Round.
    for (const x0 of [3, 8]) {
      H(x0 + 1, 6, 11, x0 + 3, 7, 12, P.ink); H(x0 + 1, 3, 11, x0 + 3, 4, 12, P.ink);
      H(x0, 4, 11, x0 + 1, 6, 12, P.ink); H(x0 + 3, 4, 11, x0 + 4, 6, 12, P.ink);
    }
    H(7, 5, 11, 8, 6, 12, P.ink);
  } else if (glasses === 3) {
    // Sunglasses.
    H(3, 4, 11, 7, 6, 12, P.plastic); H(8, 4, 11, 12, 6, 12, P.plastic);
    H(3, 6, 11, 12, 7, 12, P.ink);
    H(1, 6, 4, 2, 7, 11, P.ink); H(12, 6, 4, 13, 7, 11, P.ink);
  } else if (glasses === 4) {
    // Thin half-rim.
    H(3, 6, 11, 7, 7, 12, P.metalDark); H(8, 6, 11, 12, 7, 12, P.metalDark);
    H(3, 4, 11, 4, 6, 12, P.metal); H(11, 4, 11, 12, 6, 12, P.metal);
    H(7, 6, 11, 8, 7, 12, P.metal);
  }

  if (acc === 2) {
    H(1, 13, 5, 13, 14, 7, P.plastic);
    H(0, 4, 4, 2, 9, 8, P.coral); H(12, 4, 4, 14, 9, 8, P.coral);
    H(0, 9, 5, 1, 13, 7, P.plastic); H(13, 9, 5, 14, 13, 7, P.plastic);
  } else if (acc === 7) {
    // Headband over the hair (wider around an afro).
    const [x0, x1, z0, z1] = style === 5 ? [0, 14, 0, 12] : [1, 13, 1, 12];
    H(x0, 9, z0, x1, 10, z0 + 1, P.mint); H(x0, 9, z1 - 1, x1, 10, z1, P.mint);
    H(x0, 9, z0, x0 + 1, 10, z1, P.mint); H(x1 - 1, 9, z0, x1, 10, z1, P.mint);
  } else if (acc === 8) {
    H(1, 2, 6, 2, 4, 7, P.mustard); H(12, 2, 6, 13, 4, 7, P.mustard); // earrings
  } else if (acc === 9) {
    const x = style === 5 ? 13 : 12; // hair clip with a flower, on the right side
    H(x, 8, 7, x + 1, 11, 10, P.coral); H(x, 9, 8, x + 1, 10, 9, P.mustard);
  }
  return g;
}
