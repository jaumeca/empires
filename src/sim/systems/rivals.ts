import type { EventSink } from '../core/events';
import type { GameState, NewsKind, RivalGame, RivalState } from '../model/state';
import { SIM_CONFIG } from '../config';
import { hashUnit } from './features';

/**
 * 0.38.0 (D-115): rivals with a strategy of their own that evolves with what
 * really happens to them (their catalogue, their results, the market):
 * - **Specialty:** a genre where they did well becomes their focus.
 * - **Reference:** two hits in one genre make them the reference for it.
 * - **Momentum:** growing or stalling, from their last scores (shown in the
 *   news and the rivals window). Their quality already follows their recent
 *   results through prestige (industry.rivalQuality): no second nudge here.
 * - **Change of course:** two flops in a row make them cautious for a year
 *   (back to their safest genre).
 * - **Losing their shine:** prestige well below its peak makes the news.
 * - **The player's success, indirectly:** a genre the studio dominates draws
 *   the big studio in to compete and keeps the small one away — each one by its
 *   own personality. Never a copy of the player's games or features.
 * Every change is kept in a short log with its reason (the rivals window).
 * All new randomness uses hashUnit: the world's random stream is unchanged.
 */
const K = () => SIM_CONFIG.rivals;
type News = (kind: NewsKind, params: Record<string, string | number>, importance: 'major' | 'minor') => void;
export type RivalChange = 'focus' | 'reference' | 'growing' | 'stalling' | 'shift' | 'fading' | 'rivalry' | 'recovered';

function log(r: RivalState, day: number, kind: RivalChange, topic?: string, score?: number): void {
  (r.log ??= []).push({ day, kind, ...(topic ? { topic } : {}), ...(score !== undefined ? { score } : {}) });
  while (r.log.length > K().keepLog) r.log.shift();
}

/** The genre the studio dominates now: two hits of its own in it in the last two years (null = none). */
export function playerStronghold(s: GameState): string | null {
  const from = s.day - K().strongholdDays;
  const hits: Record<string, number> = {};
  for (const p of s.projects) if (p.result && p.result.releasedDay > from && p.result.averageScore >= K().hit && !p.commission) hits[p.topicId] = (hits[p.topicId] ?? 0) + 1;
  const best = Object.entries(hits).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  return best ? best[0] : null;
}

/**
 * The genre of a rival's next game: the world already drew one (a trend or one
 * of its usual genres); its strategy may change it. `style` is its personality.
 */
export function rivalTopic(s: GameState, id: string, style: string, drawn: string, own: readonly string[], onTrend: boolean): string {
  const r = s.world.rivals?.[id];
  if (!r) return drawn;
  const h = (k: string) => hashUnit(s.seed, `${id}-topic-${s.day}`, k);
  // Cautious after flops: back to what it knows best — among its usual genres.
  if (r.cautiousUntil && s.day < r.cautiousUntil) { const safe = r.focus ?? bestTopic(r); return safe && own.includes(safe) ? safe : drawn; }
  const strong = r.owned ? null : playerStronghold(s); // D-218: a studio the player owns does not fight it
  if (strong) {
    // The big studio fights for the genre everyone is talking about; the small one keeps away from it.
    // (Only into a genre that is not already one of its own: there it already competes.)
    if (style === 'blockbuster' && !own.includes(strong) && h('rivalry') < K().rivalryChance) {
      if (!(r.rivalry ?? []).includes(strong)) { (r.rivalry ??= []).push(strong); r.pendingRivalry = strong; }
      return strong;
    }
    if (style === 'indie' && drawn === strong) return own.find((t) => t !== strong) ?? drawn;
  }
  if (!onTrend && r.focus && h('focus') < K().focusChance) return r.focus;
  return drawn;
}

function bestTopic(r: RivalState): string | undefined {
  const by: Record<string, number[]> = {};
  for (const g of r.games) (by[g.topicId] ??= []).push(g.score);
  return Object.entries(by).map(([t, xs]) => [t, xs.reduce((a, b) => a + b, 0) / xs.length] as const).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
}

/** After each release (called by rivalRelease): the rival's strategy reacts to its own results. */
export function rivalEvolves(s: GameState, id: string, game: RivalGame, news: News, _emit: EventSink): void {
  const r = s.world.rivals![id]!;
  const day = s.day;
  // The same kind of headline at most every newsGap days (from its own log: nothing else stored).
  const quiet = (k: string) => !(r.log ?? []).some((l) => l.kind === k && l.day + K().newsGap > day);
  const said = (_k: string) => {};
  // Its reaction to the player's stronghold (decided when it chose the genre) is news once it ships.
  if (r.pendingRivalry && game.topicId === r.pendingRivalry) {
    news('rival_rivalry', { company: id, topic: game.topicId, game: `${game.a}-${game.b}-${game.n}` }, 'major');
    log(r, day, 'rivalry', game.topicId, game.score);
    delete r.pendingRivalry;
  }
  // Hits per genre: two make it the reference.
  if (game.score >= K().hit) {
    const hits = ((r.topicHits ??= {})[game.topicId] = (r.topicHits[game.topicId] ?? 0) + 1);
    if (hits >= 2 && r.reference !== game.topicId) {
      r.reference = game.topicId;
      news('rival_reference', { company: id, topic: game.topicId }, 'major');
      log(r, day, 'reference', game.topicId, game.score);
    }
  }
  // Specialty: the genre of its recent games that went best (two games at least, a good average).
  const recent = r.games.slice(-K().focusGames);
  const by: Record<string, number[]> = {};
  for (const g of recent) (by[g.topicId] ??= []).push(g.score);
  const focus = Object.entries(by).filter(([, xs]) => xs.length >= 2 && xs.reduce((a, b) => a + b, 0) / xs.length >= K().focusScore)
    .sort((a, b) => b[1].reduce((x, y) => x + y, 0) / b[1].length - a[1].reduce((x, y) => x + y, 0) / a[1].length || a[0].localeCompare(b[0]))[0]?.[0];
  if (focus && focus !== r.focus) {
    r.focus = focus;
    if (quiet('focus')) { news('rival_focus', { company: id, topic: focus }, 'minor'); said('focus'); }
    log(r, day, 'focus', focus);
  }
  // Momentum: the last game against the two before it.
  const last3 = r.games.slice(-3);
  if (last3.length === 3) {
    const delta = last3[2]!.score - (last3[0]!.score + last3[1]!.score) / 2;
    const mood = delta >= K().moodDelta ? 'growing' : delta <= -K().moodDelta ? 'stalling' : 'steady';
    if (mood !== (r.mood ?? 'steady')) {
      r.mood = mood;
      if (mood !== 'steady') {
        if (quiet(mood)) { news(mood === 'growing' ? 'rival_growing' : 'rival_stalling', { company: id, score: game.score }, 'minor'); said(mood); }
        log(r, day, mood, undefined, game.score);
      }
    }
  }
  // Two flops in a row: a change of course (cautious for a year).
  const last2 = r.games.slice(-2);
  if (last2.length === 2 && last2.every((g) => g.score < K().flop) && !(r.cautiousUntil && day < r.cautiousUntil)) {
    r.cautiousUntil = day + K().cautiousDays;
    const safe = r.focus ?? bestTopic(r);
    news('rival_shift', { company: id, topic: safe ?? game.topicId }, 'minor');
    log(r, day, 'shift', safe);
  }
  // Prestige: a new peak, or well below it (losing its shine), or back.
  r.peak = Math.max(r.peak ?? r.prestige, r.prestige);
  if (r.prestige >= r.peak) delete r.faded;
  else if (!r.faded && r.peak >= K().fadePeak && r.prestige <= r.peak - K().fadeDrop) {
    r.faded = true;
    news('rival_fading', { company: id }, 'minor');
    log(r, day, 'fading');
  } else if (r.faded && r.prestige >= r.peak - K().fadeDrop / 3) {
    delete r.faded;
    log(r, day, 'recovered');
  }
}
