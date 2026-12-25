import type { EventSink } from '../core/events';
import { RIVAL_STYLE } from './industry';
import type { GameState } from '../model/state';
import { HW_BRANCHES, TECHS } from '../../content/tech';
import { HW } from '../hwConfig';
import { yearOf } from '../core/calendar';
import { techLevel, hwBranchesOpen } from './research';
import { unlocked } from './progress';
import { addNews } from './world';
import { remember } from './story';
const OFFICE_ORDER = ['room', 'studio', 'hq', 'campus'];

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
  // EC (D-199): the industry answers — the innovator shows its new engine; the safe studio says it will wait.
  if (unlocked(s, 'platforms')) {
    const lead = Object.entries(RIVAL_STYLE).find(([, st]) => st === 'innovator')?.[0];
    const slow = Object.entries(RIVAL_STYLE).find(([, st]) => st === 'safe')?.[0];
    if (lead) addNews(s, 'rival_tech', { company: lead, gen: g, path: 'own_engine' }, 'minor', emit);
    if (slow && g >= 3) addNews(s, 'rival_tech', { company: slow, gen: g, path: 'behind' }, 'minor', emit);
  }
}

// ------------------------------------------------------------- D-184: stages
/**
 * HW (D-184): where the studio stands, from facts (never a counter to fill):
 * 1 a small studio · 2 a growing studio (research, or its own engine) ·
 * 3 a technology company (a tier-2 tool of the hardware branches, its engine
 * licensed, or a console in the works) · 4 a technology empire (a console of
 * its own launched, and another line of business beside it).
 */
export type StudioStage = 1 | 2 | 3 | 4 | 5 | 6;
export const MAX_STAGE = 6;
/**
 * EC (D-198): six stages, each from facts the player can see (docs/ECONOMIA.md §4):
 * 1 small indie studio · 2 growing studio · 3 professional company · 4 technology company ·
 * 5 big games company · 6 technology empire.
 */
export function stageChecks(s: GameState): Record<StudioStage, boolean> {
  const hw = s.hardware;
  const consoles = hw?.consoles.length ?? 0;
  const launched = consoles > 0;
  const licensing = (s.company.engine?.licensees?.length ?? 0) > 0;
  const recentGame = s.projects.some((p) => p.result && s.day - p.result.releasedDay < 2 * HW.year);
  const hwTier2 = TECHS.some((t) => HW_BRANCHES.includes(t.branch) && t.tier >= 2 && techLevel(s, t.id) >= 1);
  const staff = s.empirians.length - 1;
  const own = s.projects.filter((p) => p.result && !p.commission);
  const office = OFFICE_ORDER.indexOf(s.office.size ?? 'room');
  const bigHit = own.some((p) => p.size === 'large');
  return {
    1: true,
    2: unlocked(s, 'research') || !!s.company.engine || hwBranchesOpen(s),
    3: staff >= 3 && own.length >= 8 && office >= 1,
    4: hwTier2 || licensing || !!hw?.project || launched || (!!s.company.engine && staff >= 5),
    5: staff >= 8 && office >= 2 && (bigHit || launched),
    6: launched && (recentGame || licensing || consoles > 1) && staff >= 8,
  };
}
export function studioStage(s: GameState): StudioStage {
  const c = stageChecks(s);
  for (let k = MAX_STAGE; k >= 1; k--) if (c[k as StudioStage]) return k as StudioStage;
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
