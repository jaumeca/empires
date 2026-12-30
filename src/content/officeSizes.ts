import type { KitId } from './zoneKits';

/**
 * Office stages (GT.4 / AW.E.1, Prerelease 1 D-132). The grid grows towards the
 * front of the diorama, so the back and left walls (and everything placed) stay
 * where they are: a move keeps every item at its coordinates. Each stage is a
 * different building, with its own default finishes and windows (render).
 * Ids are save-stable. An older save's building grows to these sizes on load
 * (D-222, schema 19): only towards the front and the right, so nothing moves.
 */
export const OFFICE_SIZES = {
  // Prerelease 1: the first room is bigger (was 10 × 8) — room to breathe before the first move.
  room: { w: 12, d: 9, maxEmployees: 3, rent: 0, price: 0 },
  // D-142: each building has more floor per person than the last (15×11 → 17×13, 19×13 → 23×17, 24×15 → 29×19).
  // D-222: much bigger buildings, with room for rooms (17×13 → 20×15, 23×17 → 30×22, 29×19 → 40×28) and for
  // bigger teams in the last two (10 → 12, 14 → 20 people). Same prices and rents. Older saves grow on load (v19).
  studio: { w: 20, d: 15, maxEmployees: 6, rent: 60, price: 25000 },
  // 0.26.0 (D-081): the headquarters of a creative company — room for big teams, facilities and a collection.
  hq: { w: 30, d: 22, maxEmployees: 12, rent: 180, price: 150000 },
  // Prerelease 1 (D-132): the studio's own building, for a veteran company (and a real use for a fortune).
  campus: { w: 40, d: 28, maxEmployees: 20, rent: 380, price: 420000 },
} as const;
export type OfficeSize = keyof typeof OFFICE_SIZES;
export const NEXT_SIZE: Partial<Record<OfficeSize, OfficeSize>> = { room: 'studio', studio: 'hq', hq: 'campus' };
/** Order of the stages (for «at least the headquarters» checks). */
export const OFFICE_RANK: Record<OfficeSize, number> = { room: 0, studio: 1, hq: 2, campus: 3 };
export const atLeast = (size: OfficeSize | undefined, min: OfficeSize): boolean => OFFICE_RANK[size ?? 'room'] >= OFFICE_RANK[min];

/**
 * D-228: each new building comes furnished — its desks are already set up on the new
 * floor when the studio moves in (BUILDING_KITS' desk pairs: two desks facing each other,
 * each with a computer and a chair), free with the building. The old
 * furniture still comes along (or is stored or sold, as the player chooses).
 * Two more desks in the studio, four in the headquarters, six in the studio's own building.
 * Only desks (measured, docs/OFICINAS.md §5): with a rest corner and a meeting room as well,
 * an average studio ended year 5 with 5–7 % more money, and buying those zones right after
 * a move stopped being a choice; plants and lamps gave the building a style of its own.
 */
export const WELCOME_KITS: Record<OfficeSize, readonly KitId[]> = {
  room: [],
  studio: ['desk_pair'],
  hq: ['desk_pair', 'desk_pair'],
  campus: ['desk_pair', 'desk_pair', 'desk_pair'],
};

/**
 * The finishes each new building comes with (the player can repaint afterwards).
 * Chosen so that no building imposes an office style by itself (officeVibes): the
 * style is still the player's to make.
 */
export const STAGE_STYLE: Record<OfficeSize, { wall: string; floor: string }> = {
  room: { wall: 'cream', floor: 'oak' },
  studio: { wall: 'brick', floor: 'oak' },
  hq: { wall: 'white', floor: 'parquet' },
  campus: { wall: 'sky', floor: 'tiles' },
};
