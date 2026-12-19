import type { TraitId } from '../sim/model/state';

/**
 * Personal desk touches (Prerelease 1, D-133). Small objects an Empirian keeps on
 * their own desk, and the colour of the desk mat. Pure data (safe for sim/):
 * names are i18n keys `desk.item.<id>` / `desk.mat.<i>`.
 *
 * A desk that feels like one's own tires a little less (owner's fatigue × 0.97),
 * and a bit more with the object its owner loves (× 0.94). Deliberately small: it
 * is a touch of care, not a strategy.
 */
export interface DeskDecorDef { id: string; price: number }

export const DESK_DECOR: readonly DeskDecorDef[] = [
  { id: 'cactus', price: 40 },
  { id: 'photo', price: 60 },
  { id: 'globe', price: 120 },
  { id: 'papers', price: 30 },
  { id: 'can', price: 20 },
  { id: 'figure', price: 90 },
  { id: 'headphones', price: 150 },
  { id: 'bonsai', price: 110 },
  { id: 'duck', price: 25 },
  { id: 'clock', price: 70 },
  { id: 'phone', price: 35 },
];
/** At most this many objects on a desk (the desk is for working). */
export const DESK_DECOR_MAX = 2;
/** Desk mat colours (0 = none). Changing it costs a little. */
export const DESK_MATS = 6;
export const DESK_MAT_PRICE = 30;

export const DESK_DECOR_FX = { any: 0.97, favourite: 0.94 } as const;

/** What each kind of person loves to have on their desk (their automatic object before P1, too). */
export const FAVOURITE: Record<TraitId | 'none', string> = {
  perfectionist: 'papers',
  curious: 'globe',
  sociable: 'photo',
  night_owl: 'can',
  none: 'cactus',
};

export function deskDecorDef(id: string): DeskDecorDef | undefined {
  return DESK_DECOR.find((d) => d.id === id);
}
