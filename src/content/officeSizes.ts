/**
 * Office stages (GT.4 / AW.E.1, Prerelease 1 D-132). The grid grows towards the
 * front of the diorama, so the back and left walls (and everything placed) stay
 * where they are: a move keeps every item at its coordinates. Each stage is a
 * different building, with its own default finishes and windows (render).
 * Ids are save-stable. Sizes are for moves from now on: an older save keeps the
 * size it already has (`state.office.w/d`).
 */
export const OFFICE_SIZES = {
  // Prerelease 1: the first room is bigger (was 10 × 8) — room to breathe before the first move.
  room: { w: 12, d: 9, maxEmployees: 3, rent: 0, price: 0 },
  // D-142: each building has more floor per person than the last (15×11 → 17×13, 19×13 → 23×17, 24×15 → 29×19).
  studio: { w: 17, d: 13, maxEmployees: 6, rent: 60, price: 25000 },
  // 0.26.0 (D-081): the headquarters of a creative company — room for big teams, facilities and a collection.
  hq: { w: 23, d: 17, maxEmployees: 10, rent: 180, price: 150000 },
  // Prerelease 1 (D-132): the studio's own building, for a veteran company (and a real use for a fortune).
  campus: { w: 29, d: 19, maxEmployees: 14, rent: 380, price: 420000 },
} as const;
export type OfficeSize = keyof typeof OFFICE_SIZES;
export const NEXT_SIZE: Partial<Record<OfficeSize, OfficeSize>> = { room: 'studio', studio: 'hq', hq: 'campus' };
/** Order of the stages (for «at least the headquarters» checks). */
export const OFFICE_RANK: Record<OfficeSize, number> = { room: 0, studio: 1, hq: 2, campus: 3 };
export const atLeast = (size: OfficeSize | undefined, min: OfficeSize): boolean => OFFICE_RANK[size ?? 'room'] >= OFFICE_RANK[min];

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
