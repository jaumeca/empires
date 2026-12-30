import type { Rot } from '../sim/model/state';

/**
 * Ready-made zones (B3, D-206): about four pieces that go well together, laid out
 * in a small box and placed in one go. Every piece is an ordinary item once placed
 * (moved, sold or stored on its own). Pieces the studio has in the storeroom are
 * used first and cost nothing; the rest are bought at their normal price (no
 * discount: a zone saves taps, not money).
 *
 * Coordinates are cells inside the zone's box at rotation 0 (back wall at z = 0);
 * `rot` is the piece's own rotation in that frame. 'pet_bed' and 'pet_toy' are
 * resolved to the bed and toy that suit the studio's pets.
 */
export interface KitPart { defId: string; dx: number; dz: number; rot: Rot }
export type KitId = 'rest' | 'meeting' | 'creative' | 'games' | 'double_desk' | 'pets' | 'desk_pair';
/** `icon`: the name of one of the game's icons (render/icons.ts). */
export interface ZoneKit { id: KitId; w: number; d: number; parts: KitPart[]; icon: string }

export const ZONE_KITS: readonly ZoneKit[] = [
  {
    id: 'rest', w: 6, d: 5, icon: 'cup',
    parts: [
      { defId: 'sofa', dx: 0, dz: 0, rot: 0 },
      { defId: 'lamp_floor', dx: 4, dz: 0, rot: 0 },
      { defId: 'plant_small', dx: 4, dz: 1, rot: 0 },
      { defId: 'coffee_table', dx: 1, dz: 3, rot: 0 },
    ],
  },
  {
    id: 'meeting', w: 6, d: 4, icon: 'chat',
    parts: [
      { defId: 'whiteboard', dx: 1, dz: 0, rot: 0 },
      { defId: 'meeting_table', dx: 1, dz: 2, rot: 0 },
      { defId: 'plant_tall', dx: 4, dz: 0, rot: 0 },
      { defId: 'lamp_floor', dx: 0, dz: 0, rot: 0 },
    ],
  },
  {
    id: 'creative', w: 6, d: 5, icon: 'idea',
    parts: [
      { defId: 'corkboard', dx: 0, dz: 0, rot: 0 },
      { defId: 'bookshelf', dx: 2, dz: 0, rot: 0 },
      { defId: 'beanbag', dx: 0, dz: 2, rot: 0 },
      { defId: 'lamp_arc', dx: 5, dz: 0, rot: 0 },
    ],
  },
  {
    id: 'games', w: 4, d: 4, icon: 'play',
    parts: [
      { defId: 'rug_round', dx: 1, dz: 1, rot: 0 },
      { defId: 'arcade', dx: 0, dz: 0, rot: 0 },
      { defId: 'tv_corner', dx: 2, dz: 0, rot: 0 },
      { defId: 'beanbag', dx: 2, dz: 2, rot: 2 },
    ],
  },
  {
    // Two people facing each other across back-to-back desks.
    id: 'double_desk', w: 6, d: 8, icon: 'team',
    parts: [
      { defId: 'desk_basic', dx: 0, dz: 2, rot: 2 },
      { defId: 'desk_basic', dx: 0, dz: 4, rot: 0 },
      { defId: 'plant_small', dx: 4, dz: 2, rot: 0 },
      { defId: 'lamp_floor', dx: 4, dz: 4, rot: 0 },
    ],
  },
  {
    id: 'pets', w: 3, d: 3, icon: 'bone',
    parts: [
      { defId: 'pet_bed', dx: 0, dz: 0, rot: 0 },
      { defId: 'pet_bowl_food', dx: 2, dz: 0, rot: 0 },
      { defId: 'pet_bowl_water', dx: 0, dz: 2, rot: 0 },
      { defId: 'pet_toy', dx: 2, dz: 2, rot: 0 },
    ],
  },
];

/**
 * D-228: sets a new building comes with (not in the catalogue): two desks facing each
 * other, with their computers and chairs. No plant or lamp: what a building brings must
 * not give the office a style of its own (D-072, `officeVibes`: two lamps already turned
 * a brick studio «industrial») — the style is still the player's to make.
 */
export const BUILDING_KITS: readonly ZoneKit[] = [
  {
    id: 'desk_pair', w: 4, d: 8, icon: 'team',
    parts: [
      { defId: 'desk_basic', dx: 0, dz: 2, rot: 2 },
      { defId: 'desk_basic', dx: 0, dz: 4, rot: 0 },
    ],
  },
];

export function getKit(id: string): ZoneKit | undefined {
  return ZONE_KITS.find((k) => k.id === id) ?? BUILDING_KITS.find((k) => k.id === id);
}
