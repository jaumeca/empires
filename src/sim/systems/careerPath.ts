import type { EventSink } from '../core/events';
import type { Empirian, GameState } from '../model/state';
import { TOPICS } from '../../content/topics';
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
  const i = Math.floor(hashUnit(s.seed, e.id, 'dream') * TOPICS.length);
  return TOPICS[Math.min(TOPICS.length - 1, i)]!.id;
}

/** Daily: anniversaries and dreams come true (both remembered once). */
export function careerDay(s: GameState, emit: EventSink): void {
  for (const e of s.empirians) {
    const since = e.id === s.founderId ? 1 : e.hiredDay ?? 1;
    const days = s.day - since;
    if (days > 0 && days % YEAR === 0) {
      const years = days / YEAR;
      if (years === 1 || years % 5 === 0) {
        remember(s, `anniv:${e.id}:${years}`, 'anniversary', { key: e.id === s.founderId ? 'memory.anniv_founder' : 'memory.anniv', params: { name: e.name, count: years } }, { tone: 1, empirianIds: [e.id] }, emit);
        emit({ type: 'work_anniversary', empirianId: e.id, years, severity: 'info' });
      }
    }
    // A dream comes true: the studio released a game of their topic since they joined.
    if (e.dreamDone || e.id === s.founderId) continue;
    const dream = dreamOf(s, e);
    const game = s.projects.find((p) => p.topicId === dream && p.result && p.result.releasedDay >= since && p.result.releasedDay >= s.day - 1); // just released (not old games of a loaded save)
    if (game) {
      e.dream = dream;
      e.dreamDone = true;
      e.morale = Math.min(100, e.morale + DREAM_MORALE);
      remember(s, `dream:${e.id}`, 'relation', { key: 'memory.dream_done', params: { name: e.name, topic: dream, game: game.name } }, { tone: 1, empirianIds: [e.id], projectId: game.id }, emit);
    }
  }
}
