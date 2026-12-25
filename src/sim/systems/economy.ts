import type { GameState, Project } from '../model/state';
import { EC } from '../ecConfig';
import { HW } from '../hwConfig';
import { techGen } from './techgen';
import { engineTerms, type EngineChoice } from './engine';
import { eraOf } from './industry';

/**
 * EC (D-193, D-194): what makes money keep mattering over the years.
 * - The technology players expect grows every generation; the engine a game is made with
 *   covers it (basic: nothing; Vértice: part; an up-to-date own engine: all).
 * - The market grows up with the eras: small games reach fewer players, big ones more.
 */

/** How much of the generation's expectation an engine covers (0…techReliefMax). */
export function techRelief(quality: number): number {
  return Math.max(0, Math.min(EC.techReliefMax, (quality - HW.engine.basic) / EC.techReliefSpan));
}

/** Score points lost to old technology for a game made with this engine today (≥ 0). */
export function techBarFor(s: GameState, engine: EngineChoice | undefined, size: string): number {
  const gens = techGen(s.day) - 1;
  if (gens <= 0) return 0;
  const q = engineTerms(s, engine ?? 'basic', size).quality;
  return Math.round(Math.max(0, EC.techBarPerGen * gens * (1 - techRelief(q))) * 100) / 100;
}
export function techBar(s: GameState, p: Project): number {
  return techBarFor(s, p.engine as EngineChoice | undefined, p.size);
}

/** Audience multiplier of a game size in the current era. */
export function sizeAudience(s: GameState, size: string): number {
  return EC.sizeAudience[eraOf(s.day)]?.[size] ?? 1;
}
