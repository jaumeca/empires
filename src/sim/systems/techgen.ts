import type { EventSink } from '../core/events';
import type { GameState } from '../model/state';
import { HW_BRANCHES, TECHS } from '../../content/tech';
import { HW } from '../hwConfig';
import { yearOf } from '../core/calendar';
import { techLevel, hwBranchesOpen } from './research';
import { unlocked } from './progress';
import { addNews } from './world';
import { remember } from './story';

/**
 * HW (D-185): technology generations of the market. The world moves on whether
 * or not the studio does: each generation sets what "state of the art" means.
 * A part of an older generation performs a little less (gradually) and costs
 * less every year — old technology gets cheap, not competitive.
 */
export const MAX_GEN = HW.genYears.length;

export function techGen(day: number): number {
  const year = yearOf(day);
  let g = 1;
  for (let i = 0; i < HW.genYears.length; i++) if (year >= HW.genYears[i]!) g = i + 1;
  return g;
}

/** First day of a generation (G1 starts with the studio). */
export function genStartDay(gen: number): number {
  const year = HW.genYears[Math.max(0, Math.min(MAX_GEN, gen) - 1)] ?? 1;
  return (year - 1) * HW.year;
}

/** How a part of generation `partGen` performs today, against the best part of the current generation (1). */
export function genPower(partGen: number, day: number): number {
  const behind = techGen(day) - partGen;
  return behind >= 0 ? Math.pow(HW.genAge, behind) : Math.pow(1 / HW.genAge, -behind);
}

/** What a part of generation `partGen` costs to make today, as a share of its price when its generation began. */
export function genCost(partGen: number, day: number): number {
  const years = Math.max(0, (day - genStartDay(partGen)) / HW.year);
  return Math.max(HW.costFloor, Math.pow(1 - HW.costFall, years));
}

/** Weekly: a new generation is announced once (news), once the studio follows the industry. */
export function techGenWeek(s: GameState, emit: EventSink): void {
  const g = techGen(s.day);
  const known = s.world.techGen;
  if (known === undefined) { s.world.techGen = g; return; } // older saves and new games: silently
  if (g <= known) return;
  s.world.techGen = g;
  if (unlocked(s, 'platforms')) addNews(s, 'tech_generation', { gen: g }, 'major', emit);
}

// ------------------------------------------------------------- D-184: stages
/**
 * HW (D-184): where the studio stands, from facts (never a counter to fill):
 * 1 a small studio · 2 a growing studio (research, or its own engine) ·
 * 3 a technology company (a tier-2 tool of the hardware branches, its engine
 * licensed, or a console in the works) · 4 a technology empire (a console of
 * its own launched, and another line of business beside it).
 */
export type StudioStage = 1 | 2 | 3 | 4;
export function studioStage(s: GameState): StudioStage {
  const hw = s.hardware;
  const launched = (hw?.consoles.length ?? 0) > 0;
  const licensing = (s.company.engine?.licensees?.length ?? 0) > 0;
  const recentGame = s.projects.some((p) => p.result && s.day - p.result.releasedDay < 2 * HW.year);
  if (launched && (recentGame || licensing || (hw?.consoles.length ?? 0) > 1)) return 4;
  const hwTier2 = TECHS.some((t) => HW_BRANCHES.includes(t.branch) && t.tier >= 2 && techLevel(s, t.id) >= 1);
  if (hwTier2 || licensing || !!hw?.project || launched) return 3;
  if (unlocked(s, 'research') || !!s.company.engine || hwBranchesOpen(s)) return 2;
  return 1;
}

/** Weekly: a new stage is news, a memory and an event the interface celebrates (once; never announced backwards). */
export function stageWeek(s: GameState, emit: EventSink): void {
  const now = studioStage(s);
  const before = s.company.stage;
  if (before === undefined) { s.company.stage = now; return; } // older saves: where they are, silently
  if (now <= before) return;
  s.company.stage = now;
  addNews(s, 'studio_stage', { stage: now, company: s.company.name }, 'major', emit);
  remember(s, `stage:${now}`, 'legacy', { key: 'memory.stage', params: { stage: now } }, { tone: 1 }, emit);
  emit({ type: 'studio_stage', stage: now, severity: 'important' });
}
