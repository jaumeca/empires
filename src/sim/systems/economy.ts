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
/** R-021 (D-200): score lost because the studio's last games were on this same topic (0 for games made to order). */
export function formulaFatigue(s: GameState, topicId: string, exceptId?: string): number {
  const recent = s.projects.filter((q) => q.result && !q.commission && q.id !== exceptId).sort((a, b) => a.result!.releasedDay - b.result!.releasedDay).slice(-EC.formulaWindow);
  const n = recent.filter((q) => q.topicId === topicId).length;
  // A mature market tires of a formula; a young one is still discovering games (none in G1, full from formulaGen).
  const era = Math.max(0, Math.min(1, (techGen(s.day) - 1) / (EC.formulaGen - 1)));
  return Math.min(EC.formulaCap, Math.round(n * EC.formulaPerRepeat * era * 100) / 100);
}
/** R-021 (D-200): what a release must score to keep the reputation where it is (5 up to a known name, 8 at the top). */
export function famePar(reputation: number): number {
  return 5 + EC.famePar * Math.max(0, Math.min(100, reputation) - EC.fameFrom) / (100 - EC.fameFrom);
}

export function sizeAudience(s: GameState, size: string): number {
  return EC.sizeAudience[eraOf(s.day)]?.[size] ?? 1;
}
