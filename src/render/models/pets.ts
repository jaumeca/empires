import { P } from '../palette';
import { VoxelGrid } from '../voxel';
import type { PartDef } from './empirian';
import type { PetId } from '../../content/pets';

/**
 * 0.43.0 (D-153): the four office pets, as original code-defined voxel models
 * (D-014, D-017) made of separate parts so they can move: body, head (ears and
 * face included), tail and legs. Built at the set's voxel size and shown smaller
 * (see PET_SCALE in render/petView.ts), facing +z like every other model.
 *
 *  - Nico: a caramel toy poodle in a teddy cut — curly all over, a round fluffy head
 *    with big curly ears that blend into it, a short muzzle, black nose, small dark
 *    eyes (the owner's photo; the same look as the «Estatua de Nico»).
 *  - Lucky: a Yorkshire terrier, a bit bigger than Nico (the owner's photo) — shaggy
 *    golden head and beard, half-folded ears, steel-grey body, tan legs, lime harness.
 *  - Bigotes: a slim grey cat with white whiskers and green eyes.
 *  - Garfield: a round orange cat with a white chest, muzzle and paws. An original
 *    look: no stripes, no big cartoon eyes.
 */

export interface PetRig {
  /** Leg length (voxels): the body starts at this height. */
  legH: number;
  bodyW: number;
  bodyH: number;
  bodyL: number;
  /** Where legs hang from (x offset, front and back z). */
  legX: number;
  legZf: number;
  legZb: number;
  /** Neck (head pivot) and tail base. */
  headY: number;
  headZ: number;
  tailY: number;
  tailZ: number;
}

export interface PetParts {
  body: PartDef;
  head: PartDef;
  tail: PartDef;
  legF: PartDef;
  legB: PartDef;
  rig: PetRig;
}

type Paint = number | ((x: number, y: number, z: number) => number);
/** Removes the 4 vertical edges' corners of a box (a softer, rounder silhouette). */
function roundBox(g: VoxelGrid, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: Paint, top = true): void {
  g.box(x0, y0, z0, x1, y1, z1, c);
  for (const x of [x0, x1 - 1]) for (const z of [z0, z1 - 1]) { if (top) g.set(x, y1 - 1, z, 0); g.set(x, y0, z, 0); }
}

// ------------------------------------------------------------------ Nico
const curl = (x: number, y: number, z: number) => { const k = (x * 7 + y * 3 + z * 5) % 5; return k === 0 ? P.poodleDark : k < 3 ? P.poodle : P.poodleLight; };
const earCurl = (x: number, y: number, z: number) => ((x + y * 2 + z) % 3 === 0 ? P.poodleDark : P.poodle);

function nico(): PetParts {
  const rig: PetRig = { legH: 3, bodyW: 6, bodyH: 5, bodyL: 8, legX: 1.6, legZf: 2.6, legZb: -2.6, headY: 3, headZ: 3, tailY: 4, tailZ: -4 };
  const body = new VoxelGrid(6, 5, 8);
  roundBox(body, 0, 0, 0, 6, 5, 8, curl);
  body.box(1, 1, 7, 5, 5, 8, curl); // a fluffier chest
  const head = new VoxelGrid(8, 7, 6);
  roundBox(head, 1, 1, 0, 7, 7, 5, curl);
  // Big curly ears hanging down both sides, merging with the head.
  head.box(0, 0, 1, 1, 6, 4, earCurl);
  head.box(7, 0, 1, 8, 6, 4, earCurl);
  // A short light muzzle in the curls, black nose on top, small dark eyes under a fringe.
  head.box(3, 1, 5, 5, 3, 6, P.poodleLight);
  head.set(3, 2, 5, P.ink); head.set(4, 2, 5, P.ink);
  head.box(2, 5, 4, 6, 6, 5, P.poodleLight);
  head.set(2, 4, 4, P.ink); head.set(5, 4, 4, P.ink);
  const tail = new VoxelGrid(2, 4, 2);
  tail.box(0, 0, 0, 2, 2, 1, P.poodle); // short stalk
  tail.box(0, 2, 0, 2, 4, 2, P.poodleLight); // pom-pom
  const leg = new VoxelGrid(2, 4, 2);
  leg.box(0, 1, 0, 2, 4, 2, curl);
  leg.box(0, 0, 0, 2, 1, 2, P.poodleLight);
  return { body: { grid: body, origin: [3, 0, 4] }, head: { grid: head, origin: [4, 0, 0] }, tail: { grid: tail, origin: [1, 0, 2] }, legF: { grid: leg, origin: [1, 4, 1] }, legB: { grid: leg, origin: [1, 4, 1] }, rig };
}

// ------------------------------------------------------------------ Lucky
// From the owner's photo: a Yorkshire terrier a bit bigger than Nico — a shaggy golden-tan
// head with a scruffy beard, soft half-folded ears, a black nose and dark eyes; a shaggy
// steel-grey body, tan legs with fluffy paws, and his lime-green harness (no brand).
const silk = (x: number, y: number, z: number) => ((x * 3 + z * 5 + y) % 4 === 0 ? P.yorkieSteelLight : P.yorkieSteel);
const tan = (x: number, y: number, z: number) => ((x * 5 + y * 3 + z * 7) % 5 === 0 ? P.yorkieTanLight : (x + y + z) % 7 === 0 ? P.poodle : P.yorkieTan);

function lucky(): PetParts {
  const rig: PetRig = { legH: 4, bodyW: 6, bodyH: 5, bodyL: 9, legX: 1.6, legZf: 3, legZb: -3, headY: 3.5, headZ: 3.5, tailY: 4, tailZ: -4.5 };
  const body = new VoxelGrid(6, 6, 9);
  roundBox(body, 0, 1, 0, 6, 6, 9, silk);
  // A shaggy fringe of coat hanging a little below the belly.
  body.box(0, 0, 1, 1, 1, 8, silk);
  body.box(5, 0, 1, 6, 1, 8, silk);
  body.box(1, 1, 7, 5, 5, 9, tan); // golden chest
  // The harness: a lime band round the chest, black edges and the handle on top.
  body.box(0, 2, 5, 6, 6, 7, P.catEye);
  for (const z of [5, 6]) { body.set(0, 1, z, P.ink); body.set(5, 1, z, P.ink); }
  body.box(2, 6 - 1, 5, 4, 6, 7, P.ink);
  const head = new VoxelGrid(8, 8, 8);
  roundBox(head, 1, 1, 0, 7, 7, 6, tan);
  // Soft ears, half folded forward, as fluffy as the head.
  head.box(0, 5, 1, 2, 8, 3, tan); head.set(0, 7, 1, 0); head.box(1, 6, 3, 2, 7, 4, P.yorkieTanLight);
  head.box(6, 5, 1, 8, 8, 3, tan); head.set(7, 7, 1, 0); head.box(6, 6, 3, 7, 7, 4, P.yorkieTanLight);
  // A scruffy muzzle and beard, the black nose on the end, dark eyes under the fringe.
  head.box(2, 0, 5, 6, 4, 8, P.yorkieTanLight);
  head.box(2, 0, 6, 6, 1, 8, P.yorkieTan);
  head.set(3, 3, 7, P.ink); head.set(4, 3, 7, P.ink);
  head.set(2, 5, 5, P.ink); head.set(5, 5, 5, P.ink);
  head.box(2, 6, 5, 6, 7, 6, P.yorkieTanLight); // fringe
  head.box(1, 1, 0, 7, 3, 1, P.yorkieSteel); // the grey coat starts at the neck
  const tail = new VoxelGrid(2, 4, 2);
  tail.box(0, 0, 1, 2, 2, 2, P.yorkieSteel);
  tail.box(0, 2, 0, 2, 4, 1, P.yorkieSteelLight);
  const leg = new VoxelGrid(2, 5, 2);
  leg.box(0, 1, 0, 2, 5, 2, tan);
  leg.box(0, 0, 0, 2, 1, 2, P.yorkieTanLight); // fluffy paws
  return { body: { grid: body, origin: [3, 1, 4.5] }, head: { grid: head, origin: [4, 1, 0] }, tail: { grid: tail, origin: [1, 0, 2] }, legF: { grid: leg, origin: [1, 5, 1] }, legB: { grid: leg, origin: [1, 5, 1] }, rig };
}

// ------------------------------------------------------------------ cats
interface CatLook { coat: number; light: number; dark: number; chest: number; paws: number; muzzle: number; tip: number; eye: number; fat: boolean }

function cat(look: CatLook): PetParts {
  const W = look.fat ? 6 : 5, H = look.fat ? 5 : 4;
  const rig: PetRig = { legH: 3, bodyW: W, bodyH: H, bodyL: 9, legX: look.fat ? 1.7 : 1.3, legZf: 3, legZb: -3, headY: H - 1.5, headZ: 4, tailY: H - 1, tailZ: -4.5 };
  const body = new VoxelGrid(W, H, 9);
  // A plain coat with a soft sheen (no stripes, no spots).
  const coat = (x: number, y: number, z: number) => ((x * 5 + z * 3 + y * 7) % 11 === 0 ? look.light : look.coat);
  roundBox(body, 0, 0, 0, W, H, 9, coat);
  body.box(1, 0, 1, W - 1, 1, 8, look.chest); // belly
  body.box(1, 0, 7, W - 1, H - 1, 9, look.chest); // chest
  const HW = look.fat ? 8 : 7;
  const head = new VoxelGrid(HW, 7, 6);
  const hx0 = 1, hx1 = HW - 1;
  roundBox(head, hx0, 0, 0, hx1, 5, 5, look.coat);
  const mid = Math.floor(HW / 2);
  // Pointed ears with a pink inside.
  head.set(hx0, 5, 1, look.coat); head.set(hx0 + 1, 5, 1, look.coat); head.set(hx0, 6, 1, look.coat); head.set(hx0 + 1, 5, 2, P.petPink);
  head.set(hx1 - 1, 5, 1, look.coat); head.set(hx1 - 2, 5, 1, look.coat); head.set(hx1 - 1, 6, 1, look.coat); head.set(hx1 - 2, 5, 2, P.petPink);
  // Muzzle, pink nose, green eyes and the whiskers (white, sticking out both sides).
  head.box(mid - 1, 0, 5, mid + 2 - (HW % 2 ? 0 : 1), 2, 6, look.muzzle);
  head.set(mid, 1, 5, P.petPink);
  if (HW % 2 === 0) head.set(mid - 1, 1, 5, P.petPink);
  head.set(mid - 2, 3, 4, look.eye); head.set(mid + (HW % 2 ? 2 : 1), 3, 4, look.eye);
  for (const x of [0, HW - 1]) head.set(x, 1, 4, P.white);
  head.set(mid - 2, 1, 5, P.white); head.set(mid + (HW % 2 ? 2 : 1), 1, 5, P.white);
  if (look.fat) head.box(hx0, 0, 3, hx1, 1, 5, look.chest); // round white cheeks and chin
  // A long tail, rising behind; the tip in its own colour.
  const tail = new VoxelGrid(1, 7, 5);
  for (const [y, z] of [[0, 4], [0, 3], [1, 2], [2, 1], [3, 1], [4, 0], [5, 0]] as [number, number][]) tail.set(0, y, z, y >= 5 ? look.tip : look.coat);
  const leg = new VoxelGrid(2, 4, 2);
  leg.box(0, 1, 0, 2, 4, 2, look.coat);
  leg.box(0, 0, 0, 2, 1, 2, look.paws);
  const legF = new VoxelGrid(2, 4, 2);
  legF.box(0, 1, 0, 2, 4, 2, look.fat ? look.chest : look.coat); // white front legs on the orange one
  legF.box(0, 0, 0, 2, 1, 2, look.paws);
  return { body: { grid: body, origin: [W / 2, 0, 4.5] }, head: { grid: head, origin: [HW / 2, 0, 0] }, tail: { grid: tail, origin: [0.5, 0, 5] }, legF: { grid: legF, origin: [1, 4, 1] }, legB: { grid: leg, origin: [1, 4, 1] }, rig };
}

export function petParts(id: PetId): PetParts {
  switch (id) {
    case 'nico': return nico();
    case 'lucky': return lucky();
    case 'bigotes': return cat({ coat: P.catGrey, light: P.catGreyLight, dark: P.catGreyDark, chest: P.catGreyLight, paws: P.catGreyLight, muzzle: P.catGreyLight, tip: P.catGreyDark, eye: P.catEye, fat: false });
    case 'garfield': return cat({ coat: P.catOrange, light: P.catOrangeLight, dark: P.catOrangeDark, chest: P.white, paws: P.white, muzzle: P.white, tip: P.white, eye: P.catEye, fat: true });
  }
}

/** Unused-voxel check for tests and the gallery: every part has something in it. */
export function petVoxelCount(id: PetId): number {
  const p = petParts(id);
  return p.body.grid.count() + p.head.grid.count() + p.tail.grid.count() + p.legF.grid.count() * 2 + p.legB.grid.count() * 2;
}
