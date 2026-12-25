import { getTopic, TOPIC_CATEGORIES, type TopicCategory } from '../../content/topics';
import { TECHS, HW_BRANCHES } from '../../content/tech';
import type { EventSink } from '../core/events';
import type { GameState, Project } from '../model/state';
import { addNews } from './world';
import { remember } from './story';

/**
 * EC (D-197): the studio's know-how — what it has learnt by doing, kept by the company even when
 * people leave (unlike each person's topic experience). It is a pure function of the studio's
 * history (released games, platforms, engines, research, consoles), so older saves already have
 * the know-how they earned and nothing is stored but the specialty already announced.
 *
 * - Research: deliberate work to discover something (the tech tree).
 * - Know-how: experience accumulated by doing (this file); it makes related work better or cheaper.
 * - Unlocks: possibilities that open when requirements are met (some techs and topics ask for know-how).
 * - Specialty: the genre family the studio is known for (a level-3 family that is most of its recent games).
 */
export type KnowArea = TopicCategory | 'graphics' | 'hardware' | 'platforms' | 'production' | 'marketing';
export const KNOW_SKILLS = ['graphics', 'hardware', 'platforms', 'production', 'marketing'] as const;
export const KNOW_LEVELS = [1, 3, 6, 10, 16] as const;
export const KNOW_MAX = KNOW_LEVELS.length;

export const KNOW = {
  /** Score points per level of the game's genre family (company experience). */
  familyScore: 0.04,
  /** Work saved per level on research of the related branches, engine versions and consoles. */
  graphicsWork: 0.04,
  hardwareWork: 0.04,
  /** Work saved per level on ports. */
  platformsWork: 0.03,
  /** Work saved per level on large games and superproductions. */
  productionWork: 0.04,
  /** Hype per euro of campaigns, per level. */
  marketingHype: 0.06,
  /** Specialty: level needed, share of the last games in the family, and the extra reach. */
  specialtyLevel: 3,
  specialtyShare: 0.4,
  specialtyRecent: 10,
  specialtyReach: 0.06,
};

const GRAPHICS_BRANCHES = new Set(['graphics']);
const released = (s: GameState) => s.projects.filter((p) => p.result && !p.commission);
const visualsOf = (p: Project) => p.big?.visuals ?? p.visuals ?? 'standard';

/** Experience points per area (pure). Remembered for the same state, day and history (several calls a day). */
let memo: { s: GameState; key: string; pts: Record<string, number> } | null = null;
export function knowPoints(s: GameState): Record<string, number> {
  let done = 0;
  for (const p of s.projects) if (p.result) done++;
  const key = `${s.day}|${s.projects.length}|${done}|${Object.values(s.company.tech ?? {}).reduce((a, v) => a + v, 0)}|${s.hardware?.consoles.length ?? 0}`;
  if (memo && memo.s === s && memo.key === key) return memo.pts;
  const pts = computeKnowPoints(s);
  memo = { s, key, pts };
  return pts;
}
function computeKnowPoints(s: GameState): Record<string, number> {
  const pts: Record<string, number> = {};
  const add = (k: string, v: number) => { pts[k] = (pts[k] ?? 0) + v; };
  for (const p of released(s)) {
    const t = safeTopic(p.topicId);
    if (t) add(t.category, 0.5 + Math.max(0, Math.min(10, p.result!.averageScore)) / 20);
    if (visualsOf(p) !== 'standard') add('graphics', 1);
    if (p.engine === 'own') add('graphics', 0.5);
    const consoles = (p.platforms ?? []).filter((id) => id !== 'pc').length;
    if (consoles) add('platforms', 0.5 * consoles);
    add('production', p.size === 'large' ? (p.big?.super ? 3 : 1.5) : p.size === 'medium' ? 0.5 : 0);
    const camp = p.big?.campaign ?? p.announced?.campaign ?? 0;
    if (camp) add('marketing', camp >= 2 ? 1.5 : 1);
  }
  for (const t of TECHS) {
    if ((s.company.tech?.[t.id] ?? 0) < 1) continue;
    if (GRAPHICS_BRANCHES.has(t.branch)) add('graphics', 1);
    if (HW_BRANCHES.includes(t.branch) && t.branch !== 'business') add('hardware', 1);
  }
  add('hardware', 3 * (s.hardware?.consoles.length ?? 0));
  return pts;
}
function safeTopic(id: string) { try { return getTopic(id); } catch { return null; } }

export function levelOf(points: number): number {
  let l = 0;
  for (const t of KNOW_LEVELS) if (points >= t) l++;
  return l;
}
/** Points still needed for the next level (0 at the top). */
export function toNextLevel(points: number): number {
  const next = KNOW_LEVELS.find((t) => points < t);
  return next === undefined ? 0 : Math.round((next - points) * 10) / 10;
}

export function knowLevel(s: GameState, area: KnowArea): number {
  return levelOf(knowPoints(s)[area] ?? 0);
}

/** All areas with some experience, strongest first (for the interface). */
export function knowHow(s: GameState): { area: KnowArea; points: number; level: number; next: number }[] {
  const pts = knowPoints(s);
  const areas = [...KNOW_SKILLS, ...TOPIC_CATEGORIES] as KnowArea[];
  return areas
    .map((area) => ({ area, points: Math.round((pts[area] ?? 0) * 10) / 10, level: levelOf(pts[area] ?? 0), next: toNextLevel(pts[area] ?? 0) }))
    .filter((x) => x.points > 0)
    .sort((a, b) => b.level - a.level || b.points - a.points);
}

// ---------------------------------------------------------------- effects

/** Score points the studio's experience in this game's family adds (0…0.3). */
export function familyBonus(s: GameState, topicId: string): number {
  const t = safeTopic(topicId);
  return t ? Math.round(KNOW.familyScore * knowLevel(s, t.category) * 100) / 100 : 0;
}

/** Research work factor from know-how (graphics research with graphics know-how; hardware with hardware). */
export function knowResearchFactor(s: GameState, branch: string): number {
  if (GRAPHICS_BRANCHES.has(branch)) return 1 - KNOW.graphicsWork * knowLevel(s, 'graphics');
  if (HW_BRANCHES.includes(branch as never) && branch !== 'business') return 1 - KNOW.hardwareWork * knowLevel(s, 'hardware');
  return 1;
}
export const engineKnowFactor = (s: GameState) => 1 - KNOW.graphicsWork * knowLevel(s, 'graphics');
export const consoleKnowFactor = (s: GameState) => 1 - KNOW.hardwareWork * knowLevel(s, 'hardware');
export const portKnowFactor = (s: GameState) => 1 - KNOW.platformsWork * knowLevel(s, 'platforms');
export const productionKnowFactor = (s: GameState, size: string) => (size === 'large' ? 1 - KNOW.productionWork * knowLevel(s, 'production') : 1);
export const marketingKnowFactor = (s: GameState) => 1 + KNOW.marketingHype * knowLevel(s, 'marketing');

// ---------------------------------------------------------------- specialty

/** The genre family the studio is known for, if any. */
export function genreSpecialty(s: GameState): TopicCategory | null {
  const recent = released(s).slice(-KNOW.specialtyRecent);
  if (recent.length < 4) return null;
  const pts = knowPoints(s);
  const counts: Record<string, number> = {};
  for (const p of recent) { const t = safeTopic(p.topicId); if (t) counts[t.category] = (counts[t.category] ?? 0) + 1; }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (!best) return null;
  const [cat, n] = best;
  return levelOf(pts[cat] ?? 0) >= KNOW.specialtyLevel && n / recent.length >= KNOW.specialtyShare ? (cat as TopicCategory) : null;
}
/** Sales reach for a game of the studio's specialty (its fans know it for this). Reads the weekly value (cheap). */
export function specialtyReach(s: GameState, p: Project): number {
  const sp = s.company.genreSpecialty;
  return sp && safeTopic(p.topicId)?.category === sp ? 1 + KNOW.specialtyReach : 1;
}

/** Weekly: the specialty is worked out once; a new one is news and a memory (once per family, ever). */
export function knowWeek(s: GameState, emit: EventSink): void {
  const sp = genreSpecialty(s);
  const was = s.company.genreSpecialty;
  if ((sp ?? undefined) === was) return;
  if (!sp) { delete s.company.genreSpecialty; return; }
  s.company.genreSpecialty = sp;
  if (was === undefined && s.day < 30) return;
  // Its own id: a new kind of memory must not shift the shared counter (and with it the hashed draws of projects).
  const m = remember(s, `genre:${sp}`, 'legacy', { key: 'memory.genre', params: { family: sp } }, { tone: 1, id: `Mg-${sp}` }, emit);
  if (m) addNews(s, 'studio_genre', { family: sp, company: s.company.name }, 'major', emit);
}

/** A know-how requirement (of a tech or a topic) and whether the studio meets it. */
export interface KnowNeed { area: KnowArea; level: number }
export const meetsKnow = (s: GameState, need?: KnowNeed) => !need || knowLevel(s, need.area) >= need.level;
