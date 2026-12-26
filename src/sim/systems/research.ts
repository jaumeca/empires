import { leavesReserve } from './funds';
import { meetsKnow, type KnowNeed } from './knowhow';
import { knowResearchFactor, portKnowFactor } from './knowhow';
import { buildEngine, versionCost, versionGain, versionWork } from './engine';
import { book } from './finance';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import type { Empirian, GameState, Project } from '../model/state';
import { getTech, HW_BRANCHES, TECH_BRANCHES, TECHS, type TechBranch, type TechUnlock } from '../../content/tech';
import { HW } from '../hwConfig';
import { TOPICS, type TopicDef } from '../../content/topics';
import { hashUnit } from './features';
import { unlocked } from './progress';
import { remember } from './story';
import { addNews } from './world';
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

/** HW (D-183): work multiplier for a feature (procedural generation makes open worlds and editors cheaper). */
export function techFeatureWork(s: GameState, featureId: string): number {
  let m = 1;
  for (const t of TECHS) { const lvl = techLevel(s, t.id); if (lvl && t.effect.featureWork?.includes(featureId)) m *= 1 - HW.featureWorkCut * Math.min(1, lvl) * (lvl > 1 ? 1.3 : 1); }
  return m;
}

/**
 * HW (D-183): the hardware branches appear once the studio has a record (games out) — or already has one
 * of their tools. Before, the research window stays as it was: the update does not crowd the early game.
 */
export function hwBranchesOpen(s: GameState): boolean {
  const own = s.projects.filter((p) => p.result && !p.commission).length;
  return own >= HW.branchesGames || TECHS.some((t) => HW_BRANCHES.includes(t.branch) && techLevel(s, t.id) > 0);
}

/** Risk multiplier for a feature (1 = no tool for it). */
export function techFeatureRisk(s: GameState, featureId: string): number {
  let m = 1;
  for (const t of TECHS) { const lvl = techLevel(s, t.id); if (lvl && t.effect.featureRisk?.includes(featureId)) m *= 1 - 0.5 * Math.min(1, lvl) * (lvl > 1 ? 1.3 : 1); }
  return Math.max(0.2, m);
}

export function techUpkeep(s: GameState): number {
  return TECHS.reduce((a, t) => a + (techLevel(s, t.id) ? t.upkeep : 0), 0) + idleToolsCost(s);
}

/** D-151: the studio's latest games (started or released), most recent first. */
function recentGames(s: GameState): Project[] {
  return s.projects.slice(-SIM_CONFIG.tree.idleGames).reverse();
}

/** D-151: does this game make use of what the tool does? (Tools that only open possibilities always count.) */
function toolUsedBy(t: (typeof TECHS)[number], p: Project): boolean {
  const e = t.effect;
  const feats = p.features ?? [];
  const complex = feats.length >= 2 || p.size === 'large' || p.profile === 'blockbuster';
  let any = false;
  const hit = (ok: boolean): void => { any = any || ok; };
  if (e.featureRisk) hit(e.featureRisk.some((f) => feats.includes(f)));
  if (e.featureWork) hit(e.featureWork.some((f) => feats.includes(f)));
  if (e.testing || e.featureBugs || e.integration || e.prototypeCost) hit(complex);
  if (e.deepCeiling) hit(p.direction === 'deep');
  if (e.familyComplexity) hit(p.audience === 'family');
  if (e.bigCoordination) hit(p.profile === 'blockbuster');
  const keys = Object.keys(e).filter((k) => (e as Record<string, unknown>)[k] !== undefined);
  return keys.length === 0 || any;
}

/**
 * D-151: owned tools none of the studio's latest games used. They keep their
 * effects, but the studio pays licences for every person for nothing: research
 * pays only for the tools a studio needs.
 */
export function idleTools(s: GameState): string[] {
  const games = recentGames(s);
  if (!games.length) return [];
  return TECHS.filter((t) => techLevel(s, t.id) && !games.some((p) => toolUsedBy(t, p))).map((t) => t.id);
}

export function idleToolsCost(s: GameState): number {
  return idleTools(s).length * SIM_CONFIG.tree.idleSeat * s.empirians.length;
}

/** Why a research project can't start now (null = it can). */
export function researchBlock(s: GameState, id: string): string | null {
  if (!unlocked(s, 'research')) return 'locked';
  if (id === ENGINE_VERSION) return engineVersionBlock(s);
  let t;
  try { t = getTech(id); } catch { return 'unknown_tech'; }
  if (techLevel(s, t.id) >= MAX_LEVEL) return 'tech_maxed';
  if (HW_BRANCHES.includes(t.branch) && !hwBranchesOpen(s)) return 'tech_later'; // HW (D-183)
  // 0.36.0 (D-102): the tree — a tier-2 tool needs its tier-1 tools and sometimes a bigger office.
  if (t.requires?.some((id) => techLevel(s, id) < 1)) return 'tech_requires';
  if (t.office && (OFFICE_RANK[s.office.size ?? 'room'] ?? 0) < (OFFICE_RANK[t.office] ?? 0)) return 'tech_office';
  if (!meetsKnow(s, t.needsKnow as KnowNeed | undefined)) return 'tech_needs_know'; // EC (D-197)
  return activityBlock(s, researchCost(s, t.id));
}

/** A research-type activity (a tool, an engine version) can start now with this money? */
function activityBlock(s: GameState, cost: number): string | null {
  if (s.research) return 'research_in_progress';
  if (s.company.money < cost) return 'not_enough_money';
  if (!leavesReserve(s, cost)) return 'no_reserve'; // D-137
  // Next to a game only with the second team (like a contract); otherwise when the studio is free.
  if (s.activeProjectId && !canStartSide(s)) return 'busy';
  if (!s.activeProjectId && (s.contracts.active || s.support)) return 'busy';
  return null;
}

/**
 * HW (D-189): a new version of the studio's own engine is built like a research project (same team, same
 * activity); its id in the activity is ENGINE_VERSION. It needs the engine and something to gain.
 */
export const ENGINE_VERSION = 'engine_version';
/** B5 (D-208): the tool could be researched now or soon — only money, the reserve or a busy team stand in the way. */
export function techReachable(s: GameState, id: string): boolean {
  const why = researchBlock(s, id);
  return why === null || why === 'not_enough_money' || why === 'no_reserve' || why === 'busy' || why === 'research_in_progress';
}

/** B5 (D-208): the tools that open a possibility (tier 2 and up), reachable and not researched yet, in tree order. */
export function newTools(s: GameState): string[] {
  if (!unlocked(s, 'research')) return [];
  return TECHS.filter((t) => t.tier >= 2 && !!t.unlocks && techLevel(s, t.id) < 1 && techReachable(s, t.id)).map((t) => t.id);
}

/**
 * B5 (D-208): a tool is presented when it becomes reachable — once, one a day at most («with this you will be able
 * to…»). Older saves (no list yet) take what is already reachable as known: no flood of old news.
 */
export function techMomentsDay(s: GameState, emit: EventSink): void {
  if (!s.setupComplete || s.pendingDecision || !unlocked(s, 'research')) return;
  const p = (s.progress ??= { seen: [], days: {} });
  const fresh = newTools(s);
  if (!p.techs) { p.techs = fresh; return; }
  const next = fresh.find((id) => !p.techs!.includes(id));
  if (!next) return;
  p.techs = [...p.techs, next];
  emit({ type: 'tech_available', techId: next, severity: 'info' });
}

export function engineVersionBlock(s: GameState): string | null {
  if (!s.company.engine) return 'engine_none';
  if (versionGain(s) < 0.04) return 'engine_current';
  return activityBlock(s, versionCost(s));
}

export function startResearch(s: GameState, id: string): string | null {
  const block = researchBlock(s, id);
  if (block) return block;
  book(s, 'research', -researchCost(s, id));
  const causeId = record(s, { kind: 'decision', text: { key: 'ledger.research.started', params: { tech: id } }, causes: [], tone: 0 });
  s.research = { techId: id, work: researchWork(s, id), done: 0, startDay: s.day, causeId };
  return null;
}

const OFFICE_RANK: Record<string, number> = { room: 0, studio: 1, hq: 2, campus: 3 };

/**
 * 0.36.0 (D-102): what the next round costs. Finishing a tool that came out
 * half-working costs less (40 % of the money, half the work); improving a
 * working tool to level 2 costs the same money and 30 % more work.
 */
export function researchCost(s: GameState, id: string): number {
  if (id === ENGINE_VERSION) return versionCost(s);
  return Math.round(getTech(id).cost * (techLevel(s, id) === 0.5 ? 0.4 : 1));
}
export function researchWork(s: GameState, id: string): number {
  if (id === ENGINE_VERSION) return versionWork(s);
  const lvl = techLevel(s, id);
  return Math.round(getTech(id).work * (lvl === 0.5 ? 0.5 : lvl >= 1 ? 1.3 : 1) * knowResearchFactor(s, getTech(id).branch)); // EC (D-197): know-how
}

/** 0.36.0 (D-102): does a working tool (level ≥ 1) open this possibility? Level 2 = stronger (returned as 2). */
export function techUnlock(s: GameState, u: TechUnlock): number {
  let best = 0;
  for (const t of TECHS) if (t.unlocks === u) { const lvl = techLevel(s, t.id); if (lvl >= 1) best = Math.max(best, lvl >= 2 ? 2 : 1); }
  return best;
}

/**
 * 0.36.0 (D-102): how much the studio has put into each branch (tier-2 tools
 * count double; a half-working tool counts half).
 */
export function branchScores(s: GameState): Record<TechBranch, number> {
  const out = Object.fromEntries(TECH_BRANCHES.map((b) => [b, 0])) as Record<TechBranch, number>;
  for (const t of TECHS) { const lvl = techLevel(s, t.id); if (lvl) out[t.branch] += Math.min(MAX_LEVEL, lvl) * t.tier; }
  return out;
}

/**
 * 0.36.0 (D-102): what the studio is known for — the branch it has clearly
 * invested in most (at least a tier-2 tool's worth, and ahead of the next).
 */
export function studioSpecialty(s: GameState): TechBranch | null {
  const sc = Object.entries(branchScores(s)).sort((a, b) => b[1] - a[1]);
  const [first, second] = [sc[0]!, sc[1]!];
  return first[1] >= SPECIALTY_MIN && first[1] > second[1] ? (first[0] as TechBranch) : null;
}
export const SPECIALTY_MIN = 3;

/** 0.36.0 (D-102): the genres this studio can make now (the base ones + those its research opened). */
export function openTopics(s: GameState): TopicDef[] {
  return TOPICS.filter((t) => (!t.requires || techUnlock(s, t.requires) >= 1) && (!t.opens || topicOpened(s, t)));
}

/** D-140: a newer topic opens with the studio's progress, and stays open. */
export function topicOpened(s: GameState, t: TopicDef): boolean {
  if (!t.opens || s.company.topicsOpened?.includes(t.id)) return true;
  const own = s.projects.filter((p) => p.result && !p.commission).length;
  return (own >= t.opens.games && s.company.reputation >= (t.opens.rep ?? 0)) || (!!t.opens.know && meetsKnow(s, t.opens.know as KnowNeed)); // EC (D-197): or the studio's experience
}

/** D-140: daily — newly opened topics are remembered and announced (one note for all of them). */
export function topicsDay(s: GameState, emit: EventSink): void {
  const fresh = TOPICS.filter((t) => t.opens && !s.company.topicsOpened?.includes(t.id) && topicOpened(s, t)).map((t) => t.id);
  if (!fresh.length) return;
  (s.company.topicsOpened ??= []).push(...fresh);
  emit({ type: 'topics_opened', topicIds: fresh, severity: 'info' });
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
  if (r.techId === ENGINE_VERSION) { buildEngine(s, emit); return; } // HW (D-189)
  const before = techLevel(s, r.techId);
  // Research does not always work out fully (seeded: same game, same outcome).
  const partial = before === 0 && hashUnit(s.seed, r.techId, `r${r.startDay}`) < PARTIAL_CHANCE;
  const level = partial ? 0.5 : before === 0.5 ? 1 : Math.min(MAX_LEVEL, Math.floor(before) + 1);
  (s.company.tech ??= {})[r.techId] = level;
  const key = partial ? 'ledger.research.partial' : before > 0 ? 'ledger.research.improved' : 'ledger.research.done';
  const id = record(s, { kind: 'consequence', text: { key, params: { tech: r.techId, level } }, causes: [r.causeId], tone: partial ? 0 : 1 });
  remember(s, `research:${id}`, 'record', { key, params: { tech: r.techId, level } }, { tone: partial ? 0 : 1 }, emit);
  emit({ type: 'research_done', techId: r.techId, level, severity: 'important' });
  noticeSpecialty(s, emit);
}

/**
 * 0.36.0 (D-103): when what the studio is known for changes, the Empires Daily
 * says so and it becomes a memory (once per branch).
 */
export function noticeSpecialty(s: GameState, emit: EventSink): void {
  const now = studioSpecialty(s);
  if (!now || now === s.company.specialty) return;
  s.company.specialty = now;
  addNews(s, 'studio_specialty', { branch: now }, 'major', emit);
  remember(s, `specialty:${now}`, 'unlock', { key: 'memory.specialty', params: { branch: now } }, { tone: 1 }, emit);
}

/**
 * 0.36.0 (D-103): does this game play to the studio's strength? Graphics: a
 * better look; AI: living worlds and clever characters; design: stories and
 * mysteries; sound: its own soundtrack; tools: medium or large games;
 * optimisation: several platforms; production: large games; quality: any game
 * (it shows in fewer bugs instead of a higher ceiling).
 */
export function specialtyFits(s: GameState, p: Project): boolean {
  const sp = s.company.specialty;
  const f = p.features ?? [];
  switch (sp) {
    case 'graphics': return !!p.visuals || (!!p.big && p.big.visuals !== 'standard');
    case 'ai': return f.includes('smart_ai') || f.includes('open_world') || p.topicId === 'city';
    case 'design': return f.includes('story') || p.topicId === 'mystery';
    case 'sound': return !!p.soundtrack;
    case 'tools': return p.size !== 'small' && p.size !== 'mini';
    case 'optimization': return (p.platforms?.length ?? 1) >= 2;
    case 'production': return p.size === 'large';
    case 'quality': return true;
    default: return false;
  }
}

/** 0.36.0 (D-103): at a game's start, the studio's specialty shows if the game plays to it. */
export function applySpecialty(s: GameState, p: Project): void {
  if (!specialtyFits(s, p)) return;
  const sp = s.company.specialty!;
  const id = record(s, { kind: 'decision', text: { key: 'ledger.specialty', params: { project: p.name, branch: sp } }, causes: [], tone: 1, projectId: p.id });
  if (sp === 'quality') p.bugRateMods.push({ factor: SIM_CONFIG.tree.specialtyBugs, causeId: id });
  else p.ceilingMods.push({ amount: SIM_CONFIG.tree.specialtyCeiling, causeId: id });
}

/** 0.36.0 (D-103): applicants lean towards the studio's specialty (coders for tech branches, designers for creative ones). */
export function specialtyProfile(s: GameState): 'coder' | 'designer' | null {
  const sp = s.company.specialty;
  if (!sp) return null;
  return sp === 'design' || sp === 'sound' ? 'designer' : sp === 'production' ? null : 'coder';
}

// ------------------------------------------------- 0.36.0 (D-102): what the tree's tools change
/** New games need less work with the studio's own engine (level 2: a little more). */
export function engineWorkFactor(s: GameState): number {
  const e = techUnlock(s, 'own_engine');
  return e >= 2 ? 0.8 : e ? 0.85 : 1;
}
/** Adapting a game: the porting kit halves the work, the engine helps too. */
export function portWorkFactor(s: GameState): number {
  const k = techUnlock(s, 'porting_kit');
  return (k >= 2 ? 0.4 : k ? 0.5 : 1) * (techUnlock(s, 'own_engine') ? 0.75 : 1) * portKnowFactor(s); // EC (D-197): platform know-how
}
/** Certification money with the porting kit. */
export function certCostFactor(s: GameState): number {
  return techUnlock(s, 'porting_kit') ? 0.5 : 1;
}
/** Shipped bugs a console version tolerates before certification holds it back (automated QA doubles it). */
export function certBugsFactor(s: GameState): number {
  const q = techUnlock(s, 'qa_automation');
  return q >= 2 ? 2.5 : q ? 2 : 1;
}
/** Support work (patches, updates, editions; not ports): a build pipeline; automated QA halves patches. */
export function supportWorkFactor(s: GameState, kind: string): number {
  if (kind === 'port') return 1;
  let f = techUnlock(s, 'support_pipeline') ? 0.75 : 1;
  if (kind === 'patch' && techUnlock(s, 'qa_automation')) f *= 0.5;
  return f;
}
