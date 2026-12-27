/**
 * AJ3 (D-216): names for new games.
 *
 * - Every topic has a catalogue of at least 20 names (`names.<topic>` in es.ts / en.ts, the same order in both).
 * - The new-game screen suggests 5 of them, picked at random, never one this game has already used, never twice.
 * - "Used" is read from the saved game itself: every game the studio has made (`state.projects`, never pruned) keeps its
 *   name. A catalogue name counts as used in both languages (index i of a topic is the same name in es and en), so
 *   switching the language does not bring a used name back. A name the player writes freely is used just the same.
 * - A sequel is proposed as the saga's name with a Roman number (II, III, …); the player can always change it.
 *
 * Interface only: the simulation stores the chosen name as before (no new state, no migration).
 */
import type { GameState, Project } from '../sim/model/state';
import { CATALOGS, t } from '../i18n/i18n';
import { TOPICS } from '../content/topics';
import { sagaOf } from '../sim/systems/sequels';

/** Comparison form of a name: no accents, no case, single spaces. */
export function normName(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function list(catalog: Record<string, string>, topicId: string): string[] {
  const raw = catalog[`names.${topicId}`];
  return raw ? raw.split('|').map((x) => x.trim()).filter(Boolean) : [];
}

/** The catalogue of a topic in the current language. */
export function topicNames(topicId: string): string[] {
  const own = t(`names.${topicId}`);
  return own === `names.${topicId}` ? [] : own.split('|').map((x) => x.trim()).filter(Boolean);
}

/** Every name this game has given to a game (its own, and the ones made for clients). */
export function usedNames(s: GameState): Set<string> {
  return new Set(s.projects.map((p) => normName(p.name)));
}

/** Index `i` of a topic's catalogue is used when its name in any language was given to a game. */
function usedIndex(topicId: string, i: number, used: Set<string>): boolean {
  for (const cat of Object.values(CATALOGS)) {
    const n = list(cat, topicId)[i];
    if (n && used.has(normName(n))) return true;
  }
  return false;
}

/** Small deterministic generator (mulberry32): the interface's own, never the simulation's random numbers. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string): number {
  let x = 2166136261;
  for (let i = 0; i < text.length; i++) x = Math.imul(x ^ text.charCodeAt(i), 16777619);
  return x >>> 0;
}

/**
 * `count` different suggestions for a game of `topicId`, none used in this game. `roll` changes the draw («Other
 * ideas»). If the topic's catalogue runs out, unused names of other topics fill the list.
 */
export function suggestNames(s: GameState, topicId: string, roll = 0, count = 5): string[] {
  const used = usedNames(s);
  // One shuffled order of every free name (the topic's first, then the other topics'), fixed for this moment of the
  // game; each «Other ideas» shows the next `count` of it, so draws do not repeat until the list runs out.
  const rand = rng(hash(topicId) ^ Math.imul(s.day + 1, 2654435761) ^ Math.imul(s.projects.length + 1, 40503));
  const shuffle = <T,>(xs: T[]): T[] => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
    return a;
  };
  const list: string[] = [];
  const seen = new Set<string>();
  const take = (names: string[], topic: string) => {
    for (const i of shuffle(names.map((_, k) => k))) {
      const n = names[i]!;
      const k = normName(n);
      if (seen.has(k) || used.has(k) || usedIndex(topic, i, used)) continue;
      seen.add(k);
      list.push(n);
    }
  };
  take(topicNames(topicId), topicId);
  // Other topics only fill in when this one has few names left (never a full list of strangers).
  const own = list.length;
  if (own < count * 2) for (const other of shuffle(TOPICS.map((x) => x.id).filter((id) => id !== topicId))) { take(topicNames(other), other); if (list.length >= count * 2) break; }
  if (!list.length) return [];
  const pool = own >= count ? list.slice(0, own) : list;
  const start = (Math.max(0, roll) * count) % pool.length;
  const out: string[] = [];
  for (let k = 0; k < Math.min(count, pool.length); k++) out.push(pool[(start + k) % pool.length]!);
  return out;
}

/** 1 → I, 2 → II, … (up to 3999). */
export function roman(n: number): string {
  const table: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let x = Math.max(1, Math.min(3999, Math.floor(n)));
  let out = '';
  for (const [v, r] of table) while (x >= v) { out += r; x -= v; }
  return out;
}

/** A name without a number at its end («Turbo 2», «Turbo II» → «Turbo»). */
export function baseName(name: string): string {
  const b = name.trim().replace(/\s+(?:[IVXLCDM]+|\d+)$/u, '').trim();
  return b || name.trim();
}

/**
 * The name proposed for a sequel of `orig`: the saga's first game's name with the Roman number of the new game's place in
 * the saga (the original is I: its first sequel is II, then III…). Never a name this game already used.
 */
export function sequelName(s: GameState, orig: Project): string {
  const chain = sagaOf(s, orig);
  const root = chain[0] ?? orig;
  // Every game of this saga (also sequels of earlier games), so a second branch does not repeat a number.
  const inSaga = s.projects.filter((p) => (sagaOf(s, p)[0] ?? p).id === root.id).length;
  const used = usedNames(s);
  const base = baseName(root.name);
  let n = Math.max(chain.length, inSaga) + 1;
  let name = t('np.sequel_name', { game: base, n: roman(n) });
  for (let k = 0; k < 50 && used.has(normName(name)); k++) name = t('np.sequel_name', { game: base, n: roman(++n) });
  return name;
}
