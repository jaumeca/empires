import { workedOn } from './crew';
import type { EventSink } from '../core/events';
import type { Empirian, GameState, Project } from '../model/state';
import { suggestIdea } from './inspiration';
import { BASE_TOPICS } from '../../content/topics';
import { hashUnit } from './features';
import { SKILLS } from './progression';
import { remember } from './story';

/**
 * Careers in the studio (0.24.0, D-076). Light, no HR management:
 * - **A trajectory** that grows with time and skill: newcomer → junior →
 *   senior → veteran → legend (shown on the character card and in the story).
 * - **Anniversaries** in the studio (1, 5, 10 years…): a memory and a small
 *   celebration in the office.
 * - **A dream:** each employee would love to make a game of a certain topic.
 *   When the studio releases one, it is remembered and they are happier for a
 *   while. Nothing is lost if it never happens (no pressure, no penalty).
 */
export type CareerRank = 'newcomer' | 'junior' | 'senior' | 'veteran' | 'legend';
const YEAR = 365;
export const DREAM_MORALE = 12;

export function yearsIn(s: GameState, e: Empirian): number {
  const since = e.id === s.founderId ? 1 : e.hiredDay ?? 1;
  return Math.max(0, (s.day - since) / YEAR);
}

export function careerRank(s: GameState, e: Empirian): CareerRank {
  const years = yearsIn(s, e);
  const top = Math.max(...SKILLS.map((k) => e.skills[k]));
  if (years >= 6 && top >= 8) return 'legend';
  if (years >= 3) return 'veteran';
  if (years >= 1 && top >= 6) return 'senior';
  if (years * YEAR < 60) return 'newcomer';
  return 'junior';
}

/** The topic this person dreams of making (stable: from the seed and their id). */
export function dreamOf(s: GameState, e: Empirian): string {
  if (e.dream) return e.dream;
  const i = Math.floor(hashUnit(s.seed, e.id, 'dream') * BASE_TOPICS.length);
  return BASE_TOPICS[Math.min(BASE_TOPICS.length - 1, i)]!.id;
}

/** Daily: anniversaries and dreams come true (both remembered once). */
export function careerDay(s: GameState, emit: EventSink): void {
  for (const e of s.empirians) {
    const since = e.id === s.founderId ? 1 : e.hiredDay ?? 1;
    const days = s.day - since;
    if (days > 0 && days % YEAR === 0) {
      const years = days / YEAR;
      // B2 (D-205): the yearly review now comes on the next payday, with the rest of the raises (hrWeek).
      if (years === 1 || years % 5 === 0) {
        remember(s, `anniv:${e.id}:${years}`, 'anniversary', { key: e.id === s.founderId ? 'memory.anniv_founder' : 'memory.anniv', params: { name: e.name, count: years } }, { tone: 1, empirianIds: [e.id] }, emit);
        emit({ type: 'work_anniversary', empirianId: e.id, years, severity: 'info' });
      }
    }
    // A dream comes true: the studio released a game of their topic since they joined.
    if (e.dreamDone || e.id === s.founderId) continue;
    const dream = dreamOf(s, e);
    const game = s.projects.find((p) => p.topicId === dream && p.result && p.result.releasedDay >= since && p.result.releasedDay >= s.day - 1 && workedOn(s, e, p)); // just released, and they worked on it (0.37.0)
    if (game) {
      e.dream = dream;
      e.dreamDone = true;
      e.morale = Math.min(100, e.morale + DREAM_MORALE);
      remember(s, `dream:${e.id}`, 'relation', { key: 'memory.dream_done', params: { name: e.name, topic: dream, game: game.name } }, { tone: 1, empirianIds: [e.id], projectId: game.id }, emit);
    }
  }
}

// ------------------------------------------------------------ favourite projects (0.28.0, D-088)

/** Their favourite game: the one that made their dream come true, else the best they helped make (7+). */
export function favouriteOf(s: GameState, e: Empirian): string | null {
  const since = e.id === s.founderId ? 0 : e.hiredDay ?? 0;
  const dreamGame = e.dreamDone ? s.projects.find((p) => p.result && p.topicId === e.dream && p.result.releasedDay >= since && workedOn(s, e, p)) : undefined;
  if (dreamGame) return dreamGame.id;
  const mine = s.projects.filter((p) => p.result && p.result.releasedDay >= since && p.result.averageScore >= FAVOURITE_MIN && workedOn(s, e, p));
  if (!mine.length) return null;
  return mine.reduce((a, b) => (b.result!.averageScore > a.result!.averageScore ? b : a)).id;
}
export const FAVOURITE_MIN = 7;
export const FAVOURITE_SEQUEL_MORALE = 8;
/** Years before someone proposes bringing their favourite back. */
export const FAVOURITE_REVIVAL_DAYS = 730;

/** Starting a sequel: whoever loves the original is thrilled (once per sequel). */
export function favouriteSequel(s: GameState, p: Project, orig: Project, emit: EventSink): void {
  for (const e of s.empirians) {
    // The team, not the founder (it is always the founder's own game: it would reward every sequel).
    if (e.id === s.founderId || favouriteOf(s, e) !== orig.id) continue;
    e.morale = Math.min(100, e.morale + FAVOURITE_SEQUEL_MORALE);
    remember(s, `fav-sequel:${p.id}:${e.id}`, 'relation', { key: 'memory.favourite_sequel', params: { name: e.name, game: orig.name } }, { tone: 1, empirianIds: [e.id], projectId: p.id }, emit);
  }
}

/** Daily: years later, someone proposes bringing their favourite back (an idea for the next game, once per person). */
export function favouriteDay(s: GameState, emit: EventSink): void {
  for (const e of s.empirians) {
    if (e.favouriteProposed) continue;
    const fav = favouriteOf(s, e);
    const p = fav ? s.projects.find((q) => q.id === fav) : undefined;
    if (!p?.result || s.day - p.result.releasedDay < FAVOURITE_REVIVAL_DAYS) continue;
    if (s.projects.some((q) => q.sequelOf === p.id)) continue;
    if (hashUnit(s.seed, e.id, `fav${s.day}`) > 0.02) continue; // some day, not on a fixed date
    e.favouriteProposed = true;
    suggestIdea(s, { kind: 'topic', source: 'favourite', topicId: p.topicId, by: e.id, project: p.name }, emit);
  }
}
