import type { EventSink } from '../core/events';
import type { GameState, Project } from '../model/state';
import { SIM_CONFIG } from '../config';
import { hashUnit, activeFeatures } from './features';
import { remember } from './story';
import { addNews } from './world';

/**
 * 0.38.0 (D-118): late recognition. A modest game (neither a hit nor a flop)
 * can, years later, be rediscovered — never automatically, only for a real
 * reason the player can see in it:
 * - it dared (an experimental direction, or two or more features);
 * - its saga did well later (a sequel of 8 or more);
 * - its genre came back into fashion (a revival of its topic).
 * One look per game (at two years old), at most one recognition a year: no
 * endless chain of income or notices. Its reward: a push in sales, a little
 * reputation, a headline, a memory and (if it is the first) a museum piece.
 */
const K = () => SIM_CONFIG.afterlife;

/** Why this game might be rediscovered (null = no reason: it never will be). */
export function lateReason(s: GameState, p: Project): 'dared' | 'saga' | 'revival' | null {
  const r = p.result;
  if (!r || r.averageScore < K().minScore || r.averageScore >= K().maxScore || p.commission) return null;
  if (s.projects.some((q) => q.sequelOf === p.id && (q.result?.averageScore ?? 0) >= K().sagaScore)) return 'saga';
  if ((s.world.revivals[p.id] ?? 0) > s.day) return 'revival';
  if (p.direction === 'experimental' || activeFeatures(p).length >= 2) return 'dared';
  return null;
}

/** Weekly: games turning two years old get their one look. */
export function afterlifeWeek(s: GameState, emit: EventSink): void {
  const year = Math.floor(s.day / 365);
  if ((s.company.lateFameYear ?? -1) >= year) return;
  for (const p of s.projects) {
    const r = p.result;
    if (!r || r.lateLook || s.day - r.releasedDay < K().age) continue;
    r.lateLook = true;
    const why = lateReason(s, p);
    if (!why || hashUnit(s.seed, p.id, 'late-fame') >= (K().chance[why] ?? 0)) continue;
    r.lateFame = s.day;
    s.company.lateFameYear = year;
    // Back in the shops for a few weeks (the same push as a revival of its genre).
    r.salesEnded = false;
    s.world.revivals[p.id] = Math.max(s.world.revivals[p.id] ?? 0, s.day + K().weeks * 7);
    s.company.reputation = Math.min(100, s.company.reputation + K().rep);
    addNews(s, 'late_fame', { project: p.name, why, score: r.averageScore }, 'major', emit);
    remember(s, `late:${p.id}`, 'record', { key: `memory.late.${why}`, params: { game: p.name } }, { tone: 1, projectId: p.id }, emit);
    return;
  }
}
