import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import type { Empirian, GameState, Project } from '../model/state';
import { dreamOf } from './careerPath';
import { remember } from './story';
import { teamOf } from './reactions';

/**
 * 0.37.0 (D-108): the people behind each game. Every working hour on a game is
 * credited to whoever did it (`project.crew`: id → hours). That makes the
 * studio's history personal and true:
 * - a game's credits (results card, character sheet, biography, favourites);
 * - each person reacts to how THEIR game was received (pride or a sting,
 *   remembered the first time; a celebration or a frown in the office);
 * - someone working on the topic they dream of works with more spark
 *   (explained in the causal ledger when the project starts).
 * Nothing random. Old saves (no crew) fall back to "released while they were here".
 */
const K = () => SIM_CONFIG.crew;

/** One hour of work on the project by this person. */
export function creditHour(p: Project, e: Empirian): void {
  const c = (p.crew ??= {});
  c[e.id] = (c[e.id] ?? 0) + 1;
}

/** At release: keep only who really made it (a share of the hours), so saves stay small. */
export function compactCrew(p: Project): void {
  if (!p.crew) return;
  const total = Object.values(p.crew).reduce((a, b) => a + b, 0);
  for (const [id, h] of Object.entries(p.crew)) if (h < total * K().minShare) delete p.crew[id];
}

/** Credited people, most hours first. */
export function creditsOf(p: Project): { id: string; hours: number }[] {
  return Object.entries(p.crew ?? {}).map(([id, hours]) => ({ id, hours })).sort((a, b) => b.hours - a.hours || (a.id < b.id ? -1 : 1));
}

/**
 * The name to credit: someone still in the studio, or someone who left (their farewell is remembered
 * with the name — `resigned:<id>` or `farewell:<id>`). null if unknown.
 */
export function creditName(s: GameState, id: string): string | null {
  const e = s.empirians.find((x) => x.id === id);
  if (e) return e.name;
  const m = s.story.memories.find((x) => x.fact === `resigned:${id}` || x.fact === `farewell:${id}`);
  const name = m?.text.params?.name;
  return typeof name === 'string' ? name : null;
}

/** Did this person work on the game? (Old saves without credits: released while they were in the studio.) */
export function workedOn(s: GameState, e: Empirian, p: Project): boolean {
  if (p.crew) return (p.crew[e.id] ?? 0) > 0;
  const since = e.id === s.founderId ? 0 : e.hiredDay ?? 0;
  return !!p.result && p.result.releasedDay >= since;
}

/** The games this person made (released), best first. */
export function gamesOf(s: GameState, e: Empirian): Project[] {
  return s.projects.filter((p) => p.result && workedOn(s, e, p)).sort((a, b) => b.result!.averageScore - a.result!.averageScore);
}

/** Working speed of someone on the topic they dream of (until the dream comes true). */
export function dreamSpark(s: GameState, e: Empirian, p: Project): number {
  return e.id !== s.founderId && !e.dreamDone && dreamOf(s, e) === p.topicId ? K().dreamSpeed : 1;
}

/** At the start: whoever dreams of this game says so (the ledger explains the faster pace). */
export function crewStart(s: GameState, p: Project): void {
  const dreamers = teamOf(s, p).filter((e) => dreamSpark(s, e, p) > 1);
  if (!dreamers.length) return;
  record(s, { kind: 'decision', text: { key: 'ledger.crew.dream', params: { names: dreamers.map((e) => e.name).join(', '), topic: p.topicId } }, causes: [], tone: 1, projectId: p.id });
}

/** At release: the people who made it react to how it was received. */
export function crewRelease(s: GameState, p: Project, emit: EventSink): void {
  compactCrew(p);
  const score = p.result?.averageScore ?? 0;
  const hit = score >= K().prideAt, flop = score < K().stingBelow;
  if (!hit && !flop) return;
  for (const { id } of creditsOf(p)) {
    const e = s.empirians.find((x) => x.id === id);
    if (!e || e.id === s.founderId) continue;
    e.morale = Math.max(0, Math.min(100, e.morale + (hit ? K().prideMorale : -K().stingMorale)));
    if (hit) e.activity = 'celebrating';
    const mine = gamesOf(s, e);
    // Remembered the first time (their first hit; their first flop) — milestones of a career, not noise.
    if (hit && mine.filter((q) => q.result!.averageScore >= K().prideAt).length === 1) {
      remember(s, `pride:${e.id}`, 'record', { key: 'memory.crew.pride', params: { name: e.name, game: p.name, score } }, { tone: 1, empirianIds: [e.id], projectId: p.id }, emit);
    }
    if (flop && mine.filter((q) => q.result!.averageScore < K().stingBelow).length === 1) {
      remember(s, `sting:${e.id}`, 'decision', { key: 'memory.crew.sting', params: { name: e.name, game: p.name, score } }, { tone: -1, empirianIds: [e.id], projectId: p.id }, emit);
    }
  }
}
