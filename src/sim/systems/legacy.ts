import type { EventSink } from '../core/events';
import type { GameState, TextRef } from '../model/state';
import { sagaOf } from './sequels';
import { remember } from './story';

/**
 * The studio's identity and legacy (0.25.0, D-078). For the long game:
 * - **Identity:** what the studio is becoming known for, read from what it
 *   really did (sagas, quality, innovation, a topic it masters, clients, its
 *   team, its products). Nothing is chosen at the start; it emerges.
 * - **Legacy:** long-term ambitions that continue the HUD's goal line once the
 *   first goals are done (a legendary saga, three awards, a masterpiece, ten
 *   years…). Reaching one is remembered and celebrated. No reward in money:
 *   the point is the story (and avoiding a money loop).
 */
export type Identity = 'sagas' | 'quality' | 'innovators' | 'indie' | 'genre' | 'clients' | 'team' | 'keepers';

const released = (s: GameState) => s.projects.filter((p) => p.result).sort((a, b) => a.result!.releasedDay - b.result!.releasedDay);

/** What the studio is known for (strongest first, at most two). */
export function studioIdentity(s: GameState): { id: Identity; params: Record<string, string | number> }[] {
  const rel = released(s);
  const out: { id: Identity; score: number; params: Record<string, string | number> }[] = [];
  const awards = s.company.awards ?? [];
  const longest = rel.reduce((m, p) => Math.max(m, sagaOf(s, p).length), 0);
  if (longest >= 3) out.push({ id: 'sagas', score: longest, params: { n: longest } });
  const last = rel.slice(-5);
  const avg = last.length ? last.reduce((a, p) => a + p.result!.averageScore, 0) / last.length : 0;
  if ((last.length >= 4 && avg >= 8) || awards.some((a) => a.cat === 'goty')) out.push({ id: 'quality', score: 3 + avg / 3 + awards.filter((a) => a.cat === 'goty').length, params: {} });
  const feats = last.length ? last.reduce((a, p) => a + (p.features?.length ?? 0), 0) / last.length : 0;
  if (awards.some((a) => a.cat === 'innovation') || (last.length >= 4 && feats >= 2)) out.push({ id: 'innovators', score: 3 + feats, params: {} });
  if (awards.some((a) => a.cat === 'indie') || (rel.length >= 4 && s.empirians.length <= 2 && rel.every((p) => p.size === 'small' || p.size === 'mini') && avg >= 7.5)) out.push({ id: 'indie', score: 3.5, params: {} });
  const byTopic: Record<string, number[]> = {};
  for (const p of rel) (byTopic[p.topicId] ??= []).push(p.result!.averageScore);
  const master = Object.entries(byTopic).filter(([, xs]) => xs.length >= 4 && xs.reduce((a, b) => a + b, 0) / xs.length >= 7).sort((a, b) => b[1].length - a[1].length)[0];
  if (master) out.push({ id: 'genre', score: master[1].length, params: { topic: master[0] } });
  if (s.contracts.completed >= 10) out.push({ id: 'clients', score: s.contracts.completed / 3, params: { n: s.contracts.completed } });
  const loyal = s.empirians.filter((e) => e.id !== s.founderId && s.day - (e.hiredDay ?? s.day) >= 365 * 2).length;
  if (loyal >= 2) out.push({ id: 'team', score: 2 + loyal, params: { n: loyal } });
  const kept = rel.filter((p) => (p.result!.support?.updates ?? 0) + (p.result!.support?.patches ?? 0) >= 2).length;
  if (kept >= 3) out.push({ id: 'keepers', score: kept, params: { n: kept } });
  return out.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1)).slice(0, 2).map(({ id, params }) => ({ id, params }));
}

// ------------------------------------------------------------------ legacy

export interface LegacyGoal { id: string; done: (s: GameState) => boolean; progress: (s: GameState) => string }
export const LEGACY: readonly LegacyGoal[] = [
  { id: 'saga3', done: (s) => released(s).some((p) => sagaOf(s, p).length >= 3), progress: (s) => `${Math.min(3, released(s).reduce((m, p) => Math.max(m, sagaOf(s, p).length), 0))}/3` },
  { id: 'award', done: (s) => (s.company.awards ?? []).length >= 1, progress: (s) => `${Math.min(1, (s.company.awards ?? []).length)}/1` },
  { id: 'team4', done: (s) => s.empirians.length >= 4, progress: (s) => `${Math.min(4, s.empirians.length)}/4` },
  { id: 'masterpiece', done: (s) => released(s).some((p) => p.result!.averageScore >= 9.3), progress: (s) => `${Math.max(0, ...released(s).map((p) => p.result!.averageScore)).toFixed(1)}/9.3` },
  { id: 'twenty_games', done: (s) => released(s).length >= 20, progress: (s) => `${Math.min(20, released(s).length)}/20` },
  { id: 'three_awards', done: (s) => (s.company.awards ?? []).length >= 3, progress: (s) => `${Math.min(3, (s.company.awards ?? []).length)}/3` },
  { id: 'legend_saga', done: (s) => released(s).some((p) => sagaOf(s, p).length >= 5 && p.result!.averageScore >= 8), progress: (s) => `${Math.min(5, released(s).reduce((m, p) => Math.max(m, sagaOf(s, p).length), 0))}/5` },
  { id: 'ten_years', done: (s) => s.day >= 365 * 10, progress: (s) => `${Math.floor(s.day / 365)}/10` },
];

/** The next legacy ambition (in order), or null when the studio has done it all. */
export function nextLegacy(s: GameState): { id: string; text: TextRef } | null {
  const g = LEGACY.find((x) => !x.done(s));
  return g ? { id: `legacy_${g.id}`, text: { key: `legacy.${g.id}`, params: { progress: g.progress(s) } } } : null;
}

/** A classic of the studio (0.25.0): a game of 8+ that has been out for two years, or one of 8.5+ out for one. */
export function isClassic(p: { result?: { averageScore: number; releasedDay: number } }, day: number): boolean {
  const r = p.result;
  if (!r) return false;
  const age = day - r.releasedDay;
  return (r.averageScore >= 8 && age >= 730) || (r.averageScore >= 8.5 && age >= 365);
}

/** Daily: reaching a legacy ambition, or becoming known for something, is remembered once. */
export function legacyDay(s: GameState, emit: EventSink): void {
  if (!s.projects.some((p) => p.result)) return;
  // At most one a day (an old save that already did several does not get them all at once).
  for (const g of LEGACY) {
    if (g.done(s) && remember(s, `legacy:${g.id}`, 'legacy', { key: `memory.legacy.${g.id}`, params: {} }, { tone: 1 }, emit)) {
      emit({ type: 'legacy', goal: g.id, severity: 'important' });
      break;
    }
  }
  // A game becomes a classic: remembered once (one a day at most, like the rest).
  const classic = s.projects.find((p) => isClassic(p, s.day) && !s.story.memories.some((m) => m.fact === `classic:${p.id}`));
  if (classic) remember(s, `classic:${classic.id}`, 'record', { key: 'memory.classic', params: { project: classic.name } }, { tone: 1, projectId: classic.id }, emit);
  const id = studioIdentity(s)[0];
  if (id) remember(s, `identity:${id.id}`, 'reputation', { key: `memory.identity.${id.id}`, params: id.params }, { tone: 1 }, emit);
}
