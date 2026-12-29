import type { Rot } from '../sim/model/state';
import type { ItemCategory } from './officeItems';

/**
 * Rooms (D-222). A room is a rectangle of the office with a kind and, if wanted, walls:
 * its walls and door are ordinary pieces (`wall_partition`, `wall_glass`, `door_frame`),
 * placed as a generated ready-made zone (kit id `room:<kind>:<size>:<walls>`). Pure data.
 *
 * Box sizes include the walls; the door is in the middle of the front side (+z at rot 0).
 * `needs`: what makes the room complete — each entry is met by any of its items (or by
 * `count` items of a category). Purely descriptive: rooms give no bonus (D-222 §2.3).
 */
export type RoomKind = 'dev' | 'meeting' | 'boss' | 'research' | 'rest' | 'servers' | 'design' | 'reception';
export type RoomSize = 's' | 'm' | 'l';
export type RoomWalls = 'plain' | 'glass' | 'none';
export interface RoomNeed { ids?: readonly string[]; category?: ItemCategory; count?: number }
export interface RoomDef { id: RoomKind; w: number; d: number; walls: Exclude<RoomWalls, 'none'>; icon: string; /** Floor tint (0xRRGGBB). */ color: number; needs: readonly RoomNeed[] }

const SEATS = ['sofa', 'armchair', 'loveseat', 'beanbag', 'nap_pod'] as const;
export const ROOM_DEFS: readonly RoomDef[] = [
  { id: 'dev', w: 9, d: 7, walls: 'plain', icon: 'code', color: 0x7fd6b0, needs: [{ category: 'desk', count: 2 }] },
  { id: 'meeting', w: 7, d: 6, walls: 'glass', icon: 'chat', color: 0x8fb8f0, needs: [{ ids: ['meeting_table', 'whiteboard', 'idea_wall', 'corkboard'] }] },
  { id: 'boss', w: 6, d: 5, walls: 'glass', icon: 'briefcase', color: 0xe8b86a, needs: [{ category: 'desk', count: 1 }, { ids: ['bookshelf', 'plant_tall', 'monstera', 'bonsai', 'trophy_gold', 'award_statue', 'painting', 'standing_clock'] }] },
  { id: 'research', w: 7, d: 6, walls: 'plain', icon: 'flask', color: 0xc6a4e8, needs: [{ category: 'desk', count: 1 }, { ids: ['bookshelf', 'whiteboard', 'idea_wall', 'book_stack', 'filing_cabinet', 'training_room'] }] },
  { id: 'rest', w: 7, d: 6, walls: 'plain', icon: 'cup', color: 0xf3c08a, needs: [{ ids: SEATS }, { ids: ['coffee_machine', 'water_cooler', 'espresso_bar', 'fridge', 'kitchen_table'] }] },
  { id: 'servers', w: 5, d: 4, walls: 'plain', icon: 'box', color: 0x9aa6b8, needs: [{ ids: ['server_rack'] }] },
  { id: 'design', w: 7, d: 6, walls: 'plain', icon: 'design', color: 0xf09ab8, needs: [{ category: 'desk', count: 1 }, { ids: ['test_lab', 'sound_booth', 'whiteboard', 'idea_wall', 'corkboard', 'hw_lab'] }] },
  { id: 'reception', w: 7, d: 5, walls: 'glass', icon: 'home', color: 0xe6d49a, needs: [{ ids: SEATS }, { category: 'plant' }] },
];
export const ROOM_SIZES: readonly RoomSize[] = ['s', 'm', 'l'];
export const ROOM_WALLS: readonly RoomWalls[] = ['plain', 'glass', 'none'];
/** Cells added to (or taken from) the medium box for each size. */
const GROW: Record<RoomSize, [number, number]> = { s: [-2, -1], m: [0, 0], l: [2, 2] };
export const WALL_PIECE: Record<Exclude<RoomWalls, 'none'>, string> = { plain: 'wall_partition', glass: 'wall_glass' };
export const DOOR_PIECE = 'door_frame';
/** Pieces that make walls (they join up when drawn and rooms can share them). */
export const PARTITION_PIECES: readonly string[] = ['wall_partition', 'wall_glass', 'door_frame'];

export const roomDef = (kind: string): RoomDef | undefined => ROOM_DEFS.find((r) => r.id === kind);

export interface RoomKitSpec { kind: RoomKind; size: RoomSize; walls: RoomWalls }
export const roomKitId = (spec: RoomKitSpec): string => `room:${spec.kind}:${spec.size}:${spec.walls}`;
export function parseRoomKit(id: string): RoomKitSpec | null {
  const [tag, kind, size, walls] = id.split(':');
  if (tag !== 'room' || !roomDef(kind ?? '') || !ROOM_SIZES.includes(size as RoomSize) || !ROOM_WALLS.includes(walls as RoomWalls)) return null;
  return { kind: kind as RoomKind, size: size as RoomSize, walls: walls as RoomWalls };
}

/** The box of a room of this kind and size (walls included), at rot 0. */
export function roomBox(spec: RoomKitSpec): { w: number; d: number } {
  const def = roomDef(spec.kind)!;
  const [gw, gd] = GROW[spec.size];
  return { w: Math.max(4, def.w + gw), d: Math.max(4, def.d + gd) }; // at least a 2×2 inside
}

/** The door's cell in the box at rot 0: middle of the front side. */
export const doorCell = (w: number, d: number): [number, number] => [Math.floor(w / 2), d - 1];

/** The pieces of a room's walls, in its box at rot 0 (door included). None for a room without walls. */
export function roomParts(spec: RoomKitSpec): { defId: string; dx: number; dz: number; rot: Rot }[] {
  if (spec.walls === 'none') return [];
  const { w, d } = roomBox(spec);
  const wall = WALL_PIECE[spec.walls];
  const [ddx, ddz] = doorCell(w, d);
  const out: { defId: string; dx: number; dz: number; rot: Rot }[] = [];
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
    if (x > 0 && x < w - 1 && z > 0 && z < d - 1) continue;
    out.push({ defId: x === ddx && z === ddz ? DOOR_PIECE : wall, dx: x, dz: z, rot: 0 });
  }
  return out;
}
