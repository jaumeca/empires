import type { Appearance } from '../sim/model/state';

/**
 * How many options each appearance slot has (ART_DIRECTION §3). Shared by the
 * simulation (validation) and checked against the render catalogs in tests.
 */
export const APPEARANCE_LIMITS: Record<keyof Appearance, number> = {
  skin: 8,
  hairStyle: 14,
  hairColor: 12,
  top: 9, // B8 (D-211): 8 = suit
  topColor: 10,
  pantsColor: 6,
  accessory: 10,
  beard: 9,
  beardColor: 13,
  brows: 4,
  glasses: 5,
};

/**
 * Accessories offered in the editors (D-130). 1, 4 and 5 were «glasses»,
 * «beard» and «glasses and beard» before beards and glasses had slots of their
 * own: they are still read (older saves) but turned into those slots.
 */
export const ACCESSORY_CHOICES = [0, 2, 3, 6, 7, 8, 9] as const;
/** The full beard that the legacy accessory drew. */
export const LEGACY_BEARD = 4;

/**
 * The looks with the legacy accessories moved to their own slots, so a save
 * from before D-130 looks exactly as it did. Pure; used by the render and by
 * sanitizeAppearance (the state is only rewritten when the player edits).
 */
export function normalizeLooks(a: Appearance): Appearance {
  const acc = a.accessory;
  if (acc !== 1 && acc !== 4 && acc !== 5) return a;
  return {
    ...a,
    accessory: 0,
    glasses: acc !== 4 && !a.glasses ? 1 : a.glasses,
    beard: acc !== 1 && !a.beard ? LEGACY_BEARD : a.beard,
  };
}

/** A valid copy of `a` (unknown or out-of-range values become 0). */
export function sanitizeAppearance(a: Partial<Appearance>): Appearance {
  const out = {} as Appearance;
  for (const k of Object.keys(APPEARANCE_LIMITS) as (keyof Appearance)[]) {
    const v = Number(a[k] ?? 0);
    out[k] = Number.isInteger(v) && v >= 0 && v < APPEARANCE_LIMITS[k] ? v : 0;
  }
  return normalizeLooks(out);
}

/** Trim, drop control characters and limit length (names and nicknames). */
export function cleanName(s: string, max: number): string {
  return Array.from(s.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim()).slice(0, max).join('');
}
