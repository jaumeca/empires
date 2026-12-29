import type { Rot } from '../sim/model/state';
import { parseRoomKit, roomBox, roomDef, roomKitId, roomParts } from './rooms';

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
export type KitId = 'rest' | 'meeting' | 'creative' | 'games' | 'double_desk' | 'pets';
/** `icon`: the name of one of the game's icons (render/icons.ts). D-222: a room's walls are a generated kit (`room:…`). */
export interface ZoneKit { id: KitId | `room:${string}`; w: number; d: number; parts: KitPart[]; icon: string }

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

export function getKit(id: string): ZoneKit | undefined {
  const room = parseRoomKit(id);
  if (room) return { id: roomKitId(room) as `room:${string}`, ...roomBox(room), parts: roomParts(room), icon: roomDef(room.kind)!.icon };
  return ZONE_KITS.find((k) => k.id === id);
}
