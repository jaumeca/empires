import { book } from './finance';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import type { Empirian, GameState } from '../model/state';
import { getTech, TECHS } from '../../content/tech';
import { hashUnit } from './features';
import { unlocked } from './progress';
import { remember } from './story';
import { canStartSide } from './teams';
import { SIM_CONFIG } from '../config';

/**
 * Research and the studio's own technology (0.30.0, D-091) — one system.
 * - A research project is an activity like a contract: a team works on it
 *   (the second team next to a game, or everybody), it costs money up front.
 * - When done it may work fully (level 1) or only partly (level 0.5; a second
 *   round refines it to the full level, then a further one to level 2, the max).
 * - Owned tools have a small daily upkeep and concrete effects (content/tech.ts),
 *   read by the systems through techLevel().
 */
export const PARTIAL_CHANCE = 0.25;
export const MAX_LEVEL = 2;

export function techLevel(s: GameState, id: string): number {
  return s.company.tech?.[id] ?? 0;
}

/** The strength of an effect across owned tools (level-scaled). */
export function techEffect(s: GameState, kind: 'testing' | 'bigCoordination' | 'deepCeiling' | 'familyComplexity' | 'featureBugs' | 'prototypeCost' | 'integration'): number {
  let v = 0;
  for (const t of TECHS) { const lvl = techLevel(s, t.id); if (lvl && t.effect[kind]) v += t.effect[kind]! * Math.min(1, lvl) * (lvl > 1 ? 1.5 : 1); }
  return v;
}

/** Risk multiplier for a feature (1 = no tool for it). */
export function techFeatureRisk(s: GameState, featureId: string): number {
  let m = 1;
  for (const t of TECHS) { const lvl = techLevel(s, t.id); if (lvl && t.effect.featureRisk?.includes(featureId)) m *= 1 - 0.5 * Math.min(1, lvl) * (lvl > 1 ? 1.3 : 1); }
  return Math.max(0.2, m);
}

export function techUpkeep(s: GameState): number {
  return TECHS.reduce((a, t) => a + (techLevel(s, t.id) ? t.upkeep : 0), 0);
}

/** Why a research project can't start now (null = it can). */
export function researchBlock(s: GameState, id: string): string | null {
  if (!unlocked(s, 'research')) return 'locked';
  let t;
  try { t = getTech(id); } catch { return 'unknown_tech'; }
  if (techLevel(s, t.id) >= MAX_LEVEL) return 'tech_maxed';
  if (s.research) return 'research_in_progress';
  if (s.company.money < t.cost) return 'not_enough_money';
  // Next to a game only with the second team (like a contract); otherwise when the studio is free.
  if (s.activeProjectId && !canStartSide(s)) return 'busy';
  if (!s.activeProjectId && (s.contracts.active || s.support)) return 'busy';
  return null;
}

export function startResearch(s: GameState, id: string): string | null {
  const block = researchBlock(s, id);
  if (block) return block;
  const t = getTech(id);
  book(s, 'research', -t.cost);
  const causeId = record(s, { kind: 'decision', text: { key: 'ledger.research.started', params: { tech: id } }, causes: [], tone: 0 });
  s.research = { techId: id, work: t.work * (techLevel(s, id) >= 1 ? 1.3 : 1), done: 0, startDay: s.day, causeId };
  return null;
}

export function cancelResearch(s: GameState): string | null {
  if (!s.research) return 'no_research';
  s.research = null; // the money spent is gone
  return null;
}

/** One working hour on the research project. Researchers learn (tech and creativity). */
export function researchTick(s: GameState, e: Empirian, emit: EventSink, coord = 1): void {
  const r = s.research!;
  const pts = SIM_CONFIG.work.basePointsPerTick * (0.6 + (e.skills.tech + e.skills.creativity) / 20) * coord;
  r.done += pts;
  e.activity = 'thinking';
  emit({ type: 'work', empirianId: e.id, kind: 'tech', amount: pts, severity: 'info' });
  if (r.done >= r.work) finishResearch(s, emit);
}

function finishResearch(s: GameState, emit: EventSink): void {
  const r = s.research!;
  s.research = null;
  const before = techLevel(s, r.techId);
  // Research does not always work out fully (seeded: same game, same outcome).
  const partial = before === 0 && hashUnit(s.seed, r.techId, `r${r.startDay}`) < PARTIAL_CHANCE;
  const level = partial ? 0.5 : before === 0.5 ? 1 : Math.min(MAX_LEVEL, Math.floor(before) + 1);
  (s.company.tech ??= {})[r.techId] = level;
  const key = partial ? 'ledger.research.partial' : before > 0 ? 'ledger.research.improved' : 'ledger.research.done';
  const id = record(s, { kind: 'consequence', text: { key, params: { tech: r.techId, level } }, causes: [r.causeId], tone: partial ? 0 : 1 });
  remember(s, `research:${id}`, 'record', { key, params: { tech: r.techId, level } }, { tone: partial ? 0 : 1 }, emit);
  emit({ type: 'research_done', techId: r.techId, level, severity: 'important' });
}
