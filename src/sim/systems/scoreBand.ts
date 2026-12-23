/**
 * 0.45.0 (D9): ONE word scale for a game's score, used everywhere a score is put into words
 * (results banner and subtitle, game lists), so the same score never gets two different names.
 * Critics keep their own voice (reviews.ts): their prose is not a label of the score.
 * Bands (the launch tiers line up with them: a hit is band 5, a flop bands 1–2):
 *   5 · 8 or more        4 · 6.5 – 8        3 · 5 – 6.5        2 · 3.5 – 5        1 · under 3.5
 * Words live in i18n (`score.band.<n>`, `score.verdict.<n>`); the simulation only keeps keys.
 */
import type { TextRef } from '../model/state';

export type ScoreBand = 1 | 2 | 3 | 4 | 5;
export const SCORE_BAND_FLOORS = [3.5, 5, 6.5, 8] as const;

export function scoreBand(score: number): ScoreBand {
  let b = 1;
  for (const f of SCORE_BAND_FLOORS) if (score >= f) b++;
  return b as ScoreBand;
}

/** «Excellent», «Very good», «Decent»… */
export const scoreWord = (score: number): TextRef => ({ key: `score.band.${scoreBand(score)}` });
/** The headline for a launch with that score: «A big hit!», «Good job!», «A worthy launch»… */
export const scoreVerdict = (score: number): TextRef => ({ key: `score.verdict.${scoreBand(score)}` });
