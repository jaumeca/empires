/**
 * Master palette (ART_DIRECTION §4.3). Voxel grids store indices into this list.
 * Index 0 is reserved for "empty". Colors are sRGB hex.
 */
import { SHELL_COLORS } from '../content/hardware';

export const PALETTE_HEX: number[] = [0x000000];
const byName = new Map<string, number>();

function add(name: string, hex: number): number {
  const i = PALETTE_HEX.length;
  PALETTE_HEX.push(hex);
  byName.set(name, i);
  return i;
}

export const P = {
  // Wood & room
  woodLight: add('woodLight', 0xd9a86c),
  woodMid: add('woodMid', 0xc8935a),
  woodPale: add('woodPale', 0xe4b980),
  woodDark: add('woodDark', 0x8c5a3c),
  woodDeep: add('woodDeep', 0x6e4530),
  wall: add('wall', 0xf3e6d3),
  wallShade: add('wallShade', 0xe9d6bd),
  wallPeach: add('wallPeach', 0xf6c9a8),
  skirting: add('skirting', 0xfaf3ea),
  baseSide: add('baseSide', 0x7a5440),
  // Accents
  mint: add('mint', 0x7fd1b9),
  mintDark: add('mintDark', 0x4fae95),
  sky: add('sky', 0x8ec5ff),
  skyLight: add('skyLight', 0xc9e4ff),
  lavender: add('lavender', 0xb9a6e8),
  coral: add('coral', 0xff8a7a),
  coralDark: add('coralDark', 0xe2675a),
  mustard: add('mustard', 0xf2c14e),
  cream: add('cream', 0xfff7e8),
  // Plants
  leaf: add('leaf', 0x6dbe6a),
  leafDark: add('leafDark', 0x3e8e4e),
  leafLight: add('leafLight', 0x9ad97a),
  terracotta: add('terracotta', 0xd2754f),
  terracottaDark: add('terracottaDark', 0xa95a3c),
  // Tech
  metal: add('metal', 0x9a9590),
  metalDark: add('metalDark', 0x5f5a57),
  plastic: add('plastic', 0x3b3a40),
  plasticLight: add('plasticLight', 0xd9d4ce),
  screenGlow: add('screenGlow', 0xb8ffe6),
  amberGlow: add('amberGlow', 0xffd27a),
  ink: add('ink', 0x2e2420),
  white: add('white', 0xfffdf8),
  // D-222: room walls (a warm plaster with a darker skirting) and their glass.
  partition: add('partition', 0xf1e9dc),
  partitionShade: add('partitionShade', 0xc4ad92),
  partitionGlass: add('partitionGlass', 0xb7dcf2),
  // Fabrics
  rugA: add('rugA', 0xe9a6a0),
  rugB: add('rugB', 0xf8e2c8),
  rugC: add('rugC', 0x9fb8e0),
  fabricBlue: add('fabricBlue', 0x6f8fcf),
  fabricBlueDark: add('fabricBlueDark', 0x55729f),
  // 0.43.0: Nico's curls — an apricot / caramel toy poodle (from the owner's photo).
  poodle: add('poodle', 0xb8743a),
  poodleLight: add('poodleLight', 0xd69a5c),
  poodleDark: add('poodleDark', 0x8f5426),
  // 0.43.0 (D-153): the office pets. Lucky (Yorkshire: steel-blue coat, tan face and legs),
  // Bigotes (grey cat, white whiskers, green eyes), Garfield (orange and white, no stripes).
  yorkieSteel: add('yorkieSteel', 0x56657a),
  yorkieSteelLight: add('yorkieSteelLight', 0x7a8899),
  yorkieTan: add('yorkieTan', 0xc8924f),
  yorkieTanLight: add('yorkieTanLight', 0xdcb279),
  catGrey: add('catGrey', 0x8b9199),
  catGreyLight: add('catGreyLight', 0xb3b8bf),
  catGreyDark: add('catGreyDark', 0x676d76),
  catOrange: add('catOrange', 0xe38a3a),
  catOrangeLight: add('catOrangeLight', 0xf2aa5e),
  catOrangeDark: add('catOrangeDark', 0xc46f27),
  catEye: add('catEye', 0x9cc23c),
  petPink: add('petPink', 0xe59a9a),
};

/** Wall and floor finishes (AW.C.3): [back wall, wainscot, side wall] and floor colors. */
export const WALL_FINISH: Record<string, [number, number, number]> = {
  cream: [P.wall, P.wallShade, P.wallPeach],
  mint: [add('wallMint', 0xdcefe6), add('wallMintShade', 0xc5e2d5), add('wallMintSide', 0xbfe0d0)],
  sky: [add('wallSky', 0xe0eaf6), add('wallSkyShade', 0xccdcef), add('wallSkySide', 0xc4d6ee)],
  lavender: [add('wallLav', 0xece4f6), add('wallLavShade', 0xddd2ef), add('wallLavSide', 0xd6c9ee)],
  sand: [add('wallSand', 0xf2e2c6), add('wallSandShade', 0xe4d0ab), add('wallSandSide', 0xedcb9b)],
  // 0.22.0: more finishes to combine (industrial, cosy, retro, modern, minimal, creative).
  brick: [add('brick', 0xc9765a), add('brickMortar', 0xe6d2c0), add('brickSide', 0xb96a50)],
  concrete: [add('concrete', 0xc9c6c0), add('concreteShade', 0xb7b3ad), add('concreteSide', 0xbdb9b3)],
  white: [add('wallWhite', 0xf7f5f0), add('wallWhiteShade', 0xe9e5dc), add('wallWhiteSide', 0xeeebe4)],
  forest: [add('wallForest', 0x6f8f72), add('wallForestShade', 0x5f7f63), add('wallForestSide', 0x66876a)],
  coral: [add('wallCoral', 0xf5b8a6), add('wallCoralShade', 0xeaa08c), add('wallCoralSide', 0xf0ab97)],
};
/** Walls with a pattern (0.22.0): bricks with mortar lines (colour 2 of the finish). */
export const WALL_PATTERN: Record<string, 'brick'> = { brick: 'brick' };
export const FLOOR_FINISH: Record<string, { planks?: number[]; seam?: number; tiles?: [number, number]; carpet?: [number, number]; speckle?: [number, number]; diag?: [number, number] }> = {
  oak: { planks: [P.woodLight, P.woodPale, P.woodLight, P.woodMid], seam: P.woodMid },
  walnut: { planks: [add('walnutA', 0x9b6a45), add('walnutB', 0xa8784f), add('walnutA2', 0x96653f), add('walnutC', 0x875a39)], seam: add('walnutSeam', 0x7a5034) },
  tiles: { tiles: [add('tileA', 0xf4efe6), add('tileB', 0xdcd3c4)] },
  carpet: { carpet: [add('carpetA', 0x86a3d2), add('carpetB', 0x7a98c9)] },
  // 0.22.0
  concrete: { speckle: [add('floorConcrete', 0xb9b5ae), add('floorConcreteDot', 0xa8a39b)] },
  parquet: { diag: [add('parquetA', 0xc58a52), add('parquetB', 0xa9713f)] },
  whitetile: { tiles: [add('whiteTileA', 0xfbfaf6), add('whiteTileB', 0xe9e7e1)] },
  dark: { planks: [add('darkWoodA', 0x5e3f2c), add('darkWoodB', 0x6a4732), add('darkWoodC', 0x573a28), add('darkWoodD', 0x664430)], seam: add('darkWoodSeam', 0x46301f) },
  checker: { tiles: [add('checkerA', 0x3b3a40), add('checkerB', 0xf1ece2)] },
};

/** Empirian customization catalogs (indices into PALETTE_HEX). */
export const SKIN_TONES = [0xffe0c7, 0xf6cfa9, 0xe8b48a, 0xd59a6e, 0xb97c52, 0x9a6040, 0x7a4a31, 0x5a3524].map((h, i) => add(`skin${i}`, h));
export const SKIN_SHADES = [0xf2c9ad, 0xe6b791, 0xd69d74, 0xc1845a, 0xa46a44, 0x845036, 0x663d28, 0x4a2b1d].map((h, i) => add(`skinShade${i}`, h));
export const HAIR_COLORS = [
  0x2b211d, 0x5a3a26, 0x8a5a36, 0xc58b4e, 0xe8c27a, 0xb9472f, 0xd8d3cc, 0x6b6b6b,
  0xff8fb4, 0x6fa8ff, 0x6fdcb0, 0xa98bff,
].map((h, i) => add(`hair${i}`, h));
export const HAIR_SHADES = [
  0x1c1512, 0x45291a, 0x6d4428, 0xa5703a, 0xcfa65e, 0x963624, 0xb9b3ab, 0x525252,
  0xe8709a, 0x4e86e0, 0x4fbf93, 0x8a6ae6,
].map((h, i) => add(`hairShade${i}`, h));
export const CLOTH_COLORS = [
  0x7fd1b9, 0x8ec5ff, 0xff8a7a, 0xf2c14e, 0xb9a6e8, 0x6dbe6a, 0x3f4a6b, 0xf3efe6, 0xe86f9a, 0x8c5a3c,
].map((h, i) => add(`cloth${i}`, h));
export const CLOTH_SHADES = [
  0x5fb39b, 0x6ea5df, 0xe26b5c, 0xd4a33a, 0x9a87cc, 0x52a04f, 0x2d3650, 0xd6d0c4, 0xc9547d, 0x6e4530,
].map((h, i) => add(`clothShade${i}`, h));
export const PANTS_COLORS = [0x3f4a6b, 0x5b5f66, 0x8c5a3c, 0x2e2e33, 0x6a87b8, 0xc9b28f].map((h, i) => add(`pants${i}`, h));

/** Catalog sizes; display names are i18n keys `hair.<i>`, `top.<i>`, `acc.<i>`, `beard.<i>`, `brows.<i>`, `glasses.<i>`. */
export const HAIR_STYLE_COUNT = 14;
export const TOP_COUNT = 9; // B8 (D-211): 8 = suit
export const ACCESSORY_COUNT = 10;
export const BEARD_COUNT = 9;
export const BROWS_COUNT = 4;
export const GLASSES_COUNT = 5;

/** HW (D-186): the console shells' colours (content/hardware.ts SHELL_COLORS), for the prototypes in the office. */
export const SHELL_PALETTE = new Map<string, number>(SHELL_COLORS.map((c, i) => [c, add(`shell${i}`, parseInt(c.slice(1), 16))]));

export function paletteIndex(name: string): number {
  const i = byName.get(name);
  if (i === undefined) throw new Error(`Unknown palette color ${name}`);
  return i;
}

export function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}
