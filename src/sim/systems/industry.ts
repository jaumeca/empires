import type { EventSink } from '../core/events';
import { techGen } from './techgen';
import { licenseeBoost } from './engine';
import type { GameState, Project, RivalGame, RivalState } from '../model/state';
import { SIM_CONFIG } from '../config';
import { addNews } from './world';
import { addNews as addNewsW } from './world';
import { rivalEvolves } from './rivals';
import { activeFeatures, hashUnit } from './features';
import { remember } from './story';
import { yearOf } from '../core/calendar';

/**
 * The industry (0.24.0, D-074/D-075): rival studios with a track record, and a
 * yearly awards ceremony that judges real games on their merits.
 *
 * Rivals stay abstract (no offices): each release is remembered (last few),
 * their prestige follows their results, the big studio builds sagas, the
 * innovator can make a topic fashionable with a hit, the small one sometimes
 * surprises. They give context and news; their effect on the market is the
 * existing (moderate) competition per topic, never a hidden penalty.
 * All new randomness uses hashUnit (independent of the world's RNG stream).
 */
export type RivalStyle = 'blockbuster' | 'safe' | 'innovator' | 'indie';
export const RIVAL_STYLE: Record<string, RivalStyle> = { pixelforge: 'blockbuster', bytebakery: 'safe', nimbus: 'innovator', looplab: 'indie' };
const KEEP_GAMES = 5;
/** Word pools for rival game titles (i18n keys rgame.a.N / rgame.b.N). */
export const TITLE_WORDS = { a: 10, b: 10 } as const;

const rivals = (s: GameState): Record<string, RivalState> => (s.world.rivals ??= {});

export function rivalOf(s: GameState, id: string): RivalState {
  return (rivals(s)[id] ??= { prestige: 6.5, games: [], hits: 0, flops: 0 });
}

/** Title parameter for the `rgame` formatter: "a-b-n" (n = saga entry, 1 = none). */
export function rivalTitle(g: RivalGame): string {
  return `${g.a}-${g.b}-${g.n}`;
}

/**
 * A rival released a game (called from the world week with the score it already drew).
 * Returns true if it made its own news (so the plain release note is not doubled).
 */
export function rivalRelease(s: GameState, companyId: string, topicId: string, score: number, emit: EventSink, addNews: (kind: 'rival_hit' | 'rival_flop' | 'rival_saga_tired' | 'rival_surprise', params: Record<string, string | number>, importance: 'major' | 'minor') => void): boolean {
  const r = rivalOf(s, companyId);
  const style = RIVAL_STYLE[companyId] ?? 'safe';
  const h = (k: string) => hashUnit(s.seed, `${companyId}-${s.day}`, k);
  // Sagas: the big studio continues a topic where it had a hit.
  const prev = [...r.games].reverse().find((g) => g.topicId === topicId);
  const saga = !!prev && prev.score >= 7.5 && (style === 'blockbuster' || h('saga') < 0.3);
  const game: RivalGame = saga ? { day: s.day, topicId, score, a: prev.a, b: prev.b, n: prev.n + 1 } : { day: s.day, topicId, score, a: Math.floor(h('a') * TITLE_WORDS.a), b: Math.floor(h('b') * TITLE_WORDS.b), n: 1 };
  r.games.push(game);
  if (r.games.length > KEEP_GAMES) r.games.shift();
  r.prestige = Math.round((r.prestige * 0.75 + score * 0.25) * 100) / 100;
  rivalEvolves(s, companyId, game, (k, p, imp) => addNewsW(s, k, p, imp, emit), emit); // 0.38.0 (D-115)
  // D-218: a studio the player owns — its record counts as ever; the paper speaks of it as the player's (subsidiaryRelease).
  if (r.owned) {
    if (score >= 8.5) r.hits++;
    else if (score < 5) r.flops++;
    return true;
  }
  const params = { company: companyId, topic: topicId, score, game: rivalTitle(game) };
  if (saga && score < prev.score - 1) {
    addNews('rival_saga_tired', { ...params, prev: rivalTitle(prev) }, 'minor');
    return true;
  }
  if (score >= 8.5) {
    r.hits++;
    if (style === 'indie') addNews('rival_surprise', params, 'major');
    else addNews('rival_hit', params, 'major');
    return true;
  }
  if (score < 5) {
    r.flops++;
    addNews('rival_flop', params, 'minor');
    return true;
  }
  return false;
}

/**
 * 0.25.0: the industry matures over the years (from the second year, 0 → 1 in about eight more): rivals
 * make better games and critics expect more. Gradual, explained in the results.
 */
export const MATURITY_YEARS = 8;
export const RIVAL_GROWTH = 1.0;
export const CRITIC_BAR = 0.6;
export function industryMaturity(day: number): number {
  // From the second year on: the first year (D-062, the simple start) stays as it was.
  return Math.max(0, Math.min(1, (day - 365) / (365 * MATURITY_YEARS)));
}

/** The rival's quality drifts towards its recent results (a studio on a roll gets better), and grows with the industry. */
export function rivalQuality(s: GameState, companyId: string, base: number): number {
  const r = rivals(s)[companyId];
  const grown = base + RIVAL_GROWTH * industryMaturity(s.day);
  // HW (D-189): a licensee of the studio's engine. EC (D-199): each rival's technology path.
  return (r ? grown + (r.prestige - grown) * 0.3 : grown) + licenseeBoost(s, companyId) + rivalTechEdge(s, companyId);
}

/**
 * EC (D-199): rivals progress in technology too, each its own way (from the first new generation on):
 * the innovator builds its own engine and keeps it current, the blockbuster studio licenses the best one,
 * the safe studio stays a generation behind, the indie studio makes do with simple tools. A pure function
 * of the generation and the rival's style: nothing stored, the same in older saves. Centred on zero, so the
 * industry as a whole is as strong as before; what changes is who leads when the technology moves.
 */
export type RivalTechPath = 'own_engine' | 'licensed' | 'behind' | 'simple';
export const RIVAL_TECH: Record<RivalStyle, { path: RivalTechPath; edge: number }> = {
  innovator: { path: 'own_engine', edge: 0.06 },
  blockbuster: { path: 'licensed', edge: 0.04 },
  safe: { path: 'behind', edge: -0.04 },
  indie: { path: 'simple', edge: -0.06 },
};
export function rivalTechPath(companyId: string): RivalTechPath | null {
  const st = RIVAL_STYLE[companyId];
  return st ? RIVAL_TECH[st].path : null;
}
export function rivalTechEdge(s: GameState, companyId: string): number {
  const st = RIVAL_STYLE[companyId];
  if (!st) return 0;
  const gen = techGen(s.day);
  if (gen <= 1) return 0;
  return Math.round(RIVAL_TECH[st].edge * Math.min(4, gen - 1) * 100) / 100; // up to ±0.24 points by the fifth generation
}

// ------------------------------------------------------------------ awards

export type AwardCategory = 'goty' | 'innovation' | 'indie';
export const AWARD_DAY = 350;
export const AWARD_MIN = { goty: 7.5, innovation: 7, indie: 7.2 } as const;
/** A win puts the game back in the shops' windows for a few weeks (the existing revival push). */
export const AWARD_SPOTLIGHT_DAYS = 28;
export const AWARD_REPUTATION = 2;
/** Years of award winners kept in the save (the industry's history). */
export const HISTORY_YEARS = 25;

/** Weekly: once a year (around day 350 of each year), the Empires Awards. */
export function awardsWeek(s: GameState, emit: EventSink, addNews: (kind: 'award_won' | 'award_nominee' | 'award_rival', params: Record<string, string | number>, importance: 'major' | 'minor') => void): void {
  const year = Math.floor((s.day - AWARD_DAY) / 365) + 1; // first ceremony on day 350
  if (year < 1 || (s.world.awardsYear ?? 0) >= year) return;
  s.world.awardsYear = year;
  const from = s.day - 365;
  const mine = s.projects.filter((p) => p.result && p.result.releasedDay > from);
  const theirs = Object.entries(s.world.rivals ?? {}).flatMap(([id, r]) => r.games.filter((g) => g.day > from).map((g) => ({ id, g })));
  const team = s.empirians.length;
  const cats: { cat: AwardCategory; me: { p: (typeof mine)[number]; v: number } | null; rival: { id: string; g: RivalGame; v: number } | null }[] = [];
  const best = <T>(xs: T[], v: (x: T) => number) => xs.reduce<{ x: T; v: number } | null>((b, x) => (b && b.v >= v(x) ? b : { x, v: v(x) }), null);
  // Game of the year: the best review average of the year, anyone.
  {
    const m = best(mine, (p) => p.result!.averageScore);
    const r = best(theirs, (x) => x.g.score);
    cats.push({ cat: 'goty', me: m && m.v >= AWARD_MIN.goty ? { p: m.x, v: m.v } : null, rival: r && r.v >= AWARD_MIN.goty ? { ...r.x, v: r.v } : null });
  }
  // Innovation: a good game that tried things (features, a topic new to the studio); the innovator's games compete.
  {
    const fresh = (p: (typeof mine)[number]) => !s.projects.some((q) => q !== p && q.result && q.result.releasedDay < p.result!.releasedDay && q.topicId === p.topicId);
    const m = best(mine.filter((p) => p.result!.averageScore >= AWARD_MIN.innovation && (activeFeatures(p).length >= 2 || p.direction === 'experimental')), (p) => p.result!.averageScore + 0.35 * activeFeatures(p).length + (fresh(p) ? 0.4 : 0) + (p.direction === 'experimental' ? 0.5 : 0));
    const r = best(theirs.filter((x) => RIVAL_STYLE[x.id] === 'innovator' && x.g.score >= AWARD_MIN.innovation), (x) => x.g.score + 1);
    cats.push({ cat: 'innovation', me: m ? { p: m.x, v: m.v } : null, rival: r ? { ...r.x, v: r.v } : null });
  }
  // Indie: a small game from a small team (the player's studio of up to 3); the small rival competes.
  {
    const m = team <= 3 ? best(mine.filter((p) => (p.size === 'small' || p.size === 'mini') && p.result!.averageScore >= AWARD_MIN.indie), (p) => p.result!.averageScore) : null;
    const r = best(theirs.filter((x) => RIVAL_STYLE[x.id] === 'indie' && x.g.score >= AWARD_MIN.indie), (x) => x.g.score);
    cats.push({ cat: 'indie', me: m ? { p: m.x, v: m.v } : null, rival: r ? { ...r.x, v: r.v } : null });
  }
  const history = (s.world.awardsHistory ??= []);
  const keep = (who: string, game: string, projectId?: string, cat?: AwardCategory) => {
    history.push({ year, cat: cat!, who, game, ...(projectId ? { projectId } : {}) });
    while (history.length && history[0]!.year <= year - HISTORY_YEARS) history.shift();
  };
  for (const c of cats) {
    // 0.32.0: the year's winner goes into the industry's history (ours or a rival's).
    if (c.me && (!c.rival || c.me.v > c.rival.v)) keep('us', c.me.p.name, c.me.p.id, c.cat);
    else if (c.rival) keep(c.rival.id, rivalTitle(c.rival.g), undefined, c.cat);
    if (c.me && (!c.rival || c.me.v > c.rival.v)) {
      const p = c.me.p;
      (s.company.awards ??= []).push({ year, cat: c.cat, projectId: p.id });
      s.company.reputation = Math.min(100, s.company.reputation + AWARD_REPUTATION);
      // In the spotlight again: the game sells a little more for a few weeks (if it is still on sale or in its tail).
      if (!p.result!.salesEnded) s.world.revivals[p.id] = s.day + AWARD_SPOTLIGHT_DAYS;
      addNews('award_won', { cat: c.cat, project: p.name, year }, 'major');
      remember(s, `award:${year}:${c.cat}`, 'award', { key: 'memory.award', params: { cat: c.cat, project: p.name, year } }, { tone: 1, projectId: p.id }, emit);
      emit({ type: 'award', category: c.cat, projectId: p.id, severity: 'important' });
    } else if (c.me) {
      addNews('award_nominee', { cat: c.cat, project: c.me.p.name, company: c.rival!.id, game: rivalTitle(c.rival!.g) }, 'minor');
    } else if (c.rival && c.cat === 'goty') {
      addNews('award_rival', { cat: c.cat, company: c.rival.id, game: rivalTitle(c.rival.g), topic: c.rival.g.topicId }, 'minor');
    }
  }
}

// ------------------------------------------------------------ 0.36.0 (D-107): eras
/**
 * Every era of a long career rewards something different: the garage years
 * (the start), the online era (multiplayer, several platforms), the era of
 * worlds (living worlds, big games). Fixed years, announced in the Daily.
 */
export function eraOf(day: number): 'garage' | 'online' | 'worlds' {
  const year = yearOf(day); // M4: day 365 is still year 1
  const E = SIM_CONFIG.eras;
  return year >= E.worldsYear ? 'worlds' : year >= E.onlineYear ? 'online' : 'garage';
}

/** Sales multiplier for a game in the current era (≥ 1: a boost, never a cut). */
export function eraReach(s: GameState, p: Project): number {
  const E = SIM_CONFIG.eras;
  const era = eraOf(s.day);
  const f = (p.features ?? []);
  if (era === 'online') return (f.includes('multiplayer') ? E.onlineMultiplayer : 1) * ((p.platforms?.length ?? 1) >= 2 ? E.onlineMultiplatform : 1);
  if (era === 'worlds') return (f.includes('open_world') || f.includes('smart_ai') || p.topicId === 'city' ? E.worldsLiving : 1) * (p.size === 'large' ? E.worldsLarge : 1);
  return 1;
}

/** Weekly: a new era is announced once (news and a memory). */
export function eraWeek(s: GameState, emit: EventSink): void {
  const era = eraOf(s.day);
  if (era === (s.world.era ?? 'garage')) return;
  s.world.era = era;
  addNews(s, era === 'online' ? 'era_online' : 'era_worlds', {}, 'major', emit);
  remember(s, `era:${era}`, 'legacy', { key: `memory.era.${era}` }, { tone: 0 }, emit);
}
