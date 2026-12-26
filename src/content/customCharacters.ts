import type { Appearance, SkillId, TraitId } from '../sim/model/state';
import { cleanName, sanitizeAppearance } from './appearance';

/**
 * B8 (D-211): hireable characters made by hand — the place to add them.
 *
 * Each entry turns up now and then among the applicants (never twice, never while one of them is already
 * offered or hired). The list ships EMPTY: no character is invented here. Add your own following the guide in
 * `docs/PERSONAJES.md` (fields, appearance numbers, what is checked). Test data lives in
 * `tests/fixtures/customCharacters.testdata.ts` and never reaches the game.
 *
 * Only what a character IS goes here (name, looks, skills, personality). Anything the player reads about them
 * (a line of introduction) goes in `src/i18n/es.ts` and `en.ts` under `custom.<id>.intro`.
 */
export interface CustomCharacter {
  /** Stable id, letters, digits and «_» (it is saved with the game: never change it once used). */
  id: string;
  /** Name shown in the game (a proper noun: not translated). */
  name: string;
  /** Looks (numbers as in the founder editor; anything missing or out of range becomes 0). */
  appearance: Partial<Appearance>;
  /** Starting skills, 1 to 8 (they grow with work, as everyone's). */
  skills: Record<SkillId, number>;
  /** Personality: 'perfectionist' | 'night_owl' | 'sociable' | 'curious'. */
  trait: TraitId;
}

/** The characters in the game. Empty until the owner adds one (see docs/PERSONAJES.md). */
export const CUSTOM_CHARACTERS: readonly CustomCharacter[] = [];

const TRAIT_IDS: readonly TraitId[] = ['perfectionist', 'night_owl', 'sociable', 'curious'];
const SKILL_IDS: readonly SkillId[] = ['tech', 'design', 'creativity', 'management'];

/** What is wrong with an entry (empty: it is fine). Keys for the developer, not for the player. */
export function customCharacterProblems(c: CustomCharacter): string[] {
  const out: string[] = [];
  if (!/^[a-z0-9_]{2,32}$/i.test(c.id ?? '')) out.push('id');
  if (!cleanName(c.name ?? '', 24)) out.push('name');
  for (const k of SKILL_IDS) { const v = c.skills?.[k]; if (typeof v !== 'number' || !(v >= 1 && v <= 8)) out.push(`skills.${k}`); }
  if (!TRAIT_IDS.includes(c.trait)) out.push('trait');
  return out;
}

/** The valid entries of a roster, cleaned (unique ids; the first one wins). */
export function validRoster(list: readonly CustomCharacter[]): CustomCharacter[] {
  const seen = new Set<string>();
  const out: CustomCharacter[] = [];
  for (const c of list) {
    if (customCharacterProblems(c).length || seen.has(c.id)) continue;
    seen.add(c.id);
    out.push({ ...c, name: cleanName(c.name, 24), appearance: sanitizeAppearance(c.appearance) });
  }
  return out;
}
