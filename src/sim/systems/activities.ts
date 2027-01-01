import { getPlatform } from '../../content/platforms';
import { currentStep, TUTORIAL_STEPS, type TutorialStep } from './tutorial';
import { getTopic, type TopicDef } from '../../content/topics';
import type { EventSink } from '../core/events';
import { newId, record } from '../core/ledger';
import type { ActivityKind, ActivityResult, Empirian, GameState, PendingActivity, Project, TextRef } from '../model/state';
import { hashUnit } from './features';
import { productionProgress } from './project';

/**
 * G6 (D-236): short activities while a game is made — a brainstorm, a programming session with bugs to
 * find, a playtest. Each one is built from the game itself (its topic and family, its platforms, its
 * bugs and state) and the team (an expert gives a hint and softens a bad result).
 *
 * How it plays (X4, D-242: the player takes part — nobody else does it):
 * - Now and then (not often: a small game gets one, a medium game two, a large game three; never in the
 *   tutorial, never on top of a decision) the team starts an activity and calls the boss: its window opens
 *   (the game waits while it is open). «Later» puts it off two days (it comes back by itself twice, then waits
 *   in the game's panel). There is no «let the team do it»: if the game comes out first, the chance is lost
 *   (nothing gained, nothing lost). An expert on the team points at one piece and softens a bad result.
 * - Seven kinds with different mechanics: pick (brainstorm, playtest), pairs (soundcheck), a path on a board
 *   (level), find the odd ones (glitch), put in order (pacing). Each is built from the game: its genre's world
 *   (quest, race, space, cozy, spooky), its topic, size, platforms, direction and state.
 * - The result is moderate: a good one is a small edge (quality, fewer bugs, an aspect the critics
 *   notice); a bad one loses a little time or leaves a small problem. It never decides a game.
 * - Not too often and never the same twice running: a game never repeats a kind, and what the last two games
 *   did goes to the back of the queue.
 *
 * Extensible: each activity is an `ActivityDef` (when it fits, how its puzzle is built, how an answer
 * scores, what a score does). Adding one is adding a definition, its texts and its screen.
 * The puzzle is plain data in the state (deterministic, seeded, JSON); the UI only sends the answer.
 */

/** The guide's steps of the first game (to its launch): no activity while one of them is being taught. */
const FIRST_GAME_STEPS: ReadonlySet<TutorialStep> = new Set(TUTORIAL_STEPS.slice(0, TUTORIAL_STEPS.indexOf('release') + 1));

export const ACTIVITY_CFG = {
  /** Activities per game, by size. */
  perGame: { mini: 1, small: 1, medium: 2, large: 3 } as Record<string, number>,
  /** Days between two activities of a game, and after any other question. */
  gapDays: 6, afterDecisionDays: 2,
  /** Chance per eligible day (seeded): they come up at different moments in each game. */
  dailyChance: 0.22,
  /** X4 (D-242): «later» puts it off this many days; it opens again by itself at most `reopen` times. */
  snoozeDays: 2, reopen: 2,
  /** Kept for old saves only (the day their invitation was due); nothing happens on it now. */
  openDays: 4,
  /** G6's «the team alone» (no longer used: X4, D-242 — nobody plays in the player's place). */
  team: { base: 0.3, perSkill: 0.045, luck: 0.2, min: 0.35, max: 0.62 },
  /** An expert (this skill or more) points at one piece of the answer (never the whole of it). */
  expertSkill: 7,
  /** What the last N games did goes to the back of the queue. */
  varietyGames: 2,
} as const;

/** Effects of a score s (0–1), centred so an average result changes little. */
const E = {
  brainstorm: { ceiling: 0.5, centre: 0.45, aspect: 0.35 },
  code: { bugBase: 1.08, bugPerScore: 0.2, debt: 6, centre: 0.4, ceiling: 0.1 },
  playtest: { ceiling: 0.4, centre: 0.4, aspect: 0.3, bugFix: 0.9 },
  // X4 (D-242): centred so a middling answer changes little.
  soundcheck: { ceiling: 0.35, centre: 0.5, aspect: 0.35 },
  level: { ceiling: 0.4, centre: 0.5, aspect: 0.3 },
  glitch: { bugBase: 1.06, bugPerScore: 0.16, debt: 5, centre: 0.4 },
  pacing: { ceiling: 0.4, centre: 0.5, aspect: 0.25 },
  /** A poor result (below this) costs a little time: work still to do +2 %. */
  poor: 0.35, poorWork: 0.02,
} as const;

type Skill = 'creativity' | 'tech' | 'design';

/** How the puzzle is played (the screen): pick cards, pair two columns, draw a path, find on a board, put in order. */
export type ActivityMech = 'pick' | 'code' | 'pairs' | 'path' | 'find' | 'order';

export interface ActivityDef {
  kind: ActivityKind;
  mech: ActivityMech;
  /** G6's programming session: kept for old saves, out of the rotation (X4: «hunt glitches» took its place). */
  retired?: boolean;
  /** The skill that helps (hints, softer penalties, the team's own result). */
  skill: Skill;
  /** Production share where it fits. */
  window: readonly [number, number];
  build(state: GameState, p: Project, host: Empirian): Omit<PendingActivity, 'id' | 'kind' | 'projectId' | 'hostId' | 'offeredDay' | 'expiresDay'>;
  /** Score 0–1 of an answer (picks: chosen card or line ids; order: card ids in the chosen order). */
  score(a: PendingActivity, picks: string[], order?: string[]): number;
  /** What a score does to the game; returns the effects shown on screen. */
  apply(state: GameState, p: Project, a: PendingActivity, s: number, soften: number, causeId: string): ActivityResult['effects'];
  /** Ids of the best answer (revealed after playing). */
  best(a: PendingActivity): string[];
  /** X4: the one piece an expert points at (default: the first of the best answer). */
  hint?(a: PendingActivity): string | undefined;
}

const k = (key: string, params?: TextRef['params']): TextRef => (params ? { key, params } : { key });
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** Rounded to 1/f, never -0 (the state is plain JSON: a save writes -0 as 0). */
const rnd = (x: number, f: number): number => Math.round(x * f) / f || 0;
const stresses = (t: TopicDef) => (t.stresses ?? []) as readonly string[];

/** A seeded shuffle (the same game, the same order). */
function shuffle<T>(state: GameState, salt: string, xs: T[]): T[] {
  return xs.map((x, i) => ({ x, r: hashUnit(state.seed, salt, String(i)) })).sort((a, b) => a.r - b.r).map((o) => o.x);
}

export function bestAt(state: GameState, skill: Skill): Empirian {
  return [...state.empirians].sort((a, b) => b.skills[skill] - a.skills[skill] || (a.id < b.id ? -1 : 1))[0]!;
}
/** An expert softens a bad result (0.8–1.25 of the loss). */
const soften = (skill: number) => clamp(1.15 - 0.05 * (skill - 5), 0.8, 1.25);

// ------------------------------------------------------------------ brainstorm

const ASPECTS = ['graphics', 'gameplay', 'story', 'content', 'sound', 'innovation'] as const;
type Aspect = (typeof ASPECTS)[number];
const AFFINITY: Partial<Record<TopicDef['category'], Aspect[]>> = {
  fantasy: ['story'], adventure: ['story', 'content'], mystery: ['story', 'sound'], historical: ['story', 'graphics'],
  sports: ['gameplay'], futuristic: ['graphics'], scifi: ['graphics', 'innovation'], management: ['content'], daily: ['content', 'gameplay'],
  survival: ['content'], humour: ['innovation'], experimental: ['innovation'], exploration: ['graphics', 'sound'],
};

function ideaValue(state: GameState, p: Project, a: Aspect): number {
  const t = getTopic(p.topicId);
  let v = stresses(t).includes(a) ? 2 : (AFFINITY[t.category] ?? []).includes(a) ? 1.4 : 0.5;
  const small = (p.platforms ?? ['pc']).some((id) => { const kd = getPlatform(id)?.kind; return kd === 'handheld' || kd === 'micro'; });
  if (a === 'graphics' && small) v -= 0.6; // a small screen: spectacle matters less
  if (a === 'innovation' && p.sequelOf) v -= 0.5; // a sequel's players want what they liked
  if (a === 'content' && (p.size === 'mini' || p.size === 'small')) v -= 0.4;
  return v;
}

const brainstorm: ActivityDef = {
  kind: 'brainstorm', mech: 'pick', skill: 'creativity', window: [0.05, 0.4],
  build(state, p) {
    const salt = `${p.id}:bs`;
    // One idea per aspect (a variant chosen per game) plus a trap: tempting, wrong for this game.
    const ideas = ASPECTS.map((a) => ({ id: `i-${a}`, tag: a, text: k(`act.idea.${a}.${Math.floor(hashUnit(state.seed, salt, a) * 3)}`, { topic: p.topicId }), value: ideaValue(state, p, a) }));
    const trap = Math.floor(hashUnit(state.seed, salt, 'trap') * 3);
    // Five ideas shown: the weakest aspect leaves (there is always a choice), the trap comes in.
    const shown = [...ideas].sort((x, y) => y.value - x.value || (x.id < y.id ? -1 : 1)).slice(0, 5);
    const cards = shuffle(state, salt, [...shown, { id: 'i-trap', tag: 'trap', text: k(`act.idea.trap.${trap}`, { topic: p.topicId }), value: -1 }]);
    return { cards: cards.map(({ id, tag, text }) => ({ id, tag, text })), values: cards.map((c) => c.value), pick: 2 };
  },
  score(a, picks) {
    const v = (id: string) => a.values[a.cards.findIndex((c) => c.id === id)] ?? -1;
    const chosen = [...new Set(picks)].slice(0, a.pick);
    if (chosen.length < a.pick) return 0;
    // Two strong ideas from different sides combine (a game that is good at two things its players want).
    const bonus = (x: number, y: number) => (x >= 1.4 && y >= 1.4 ? 0.5 : 0);
    const total = (ids: string[]) => ids.reduce((s, id) => s + v(id), 0) + bonus(v(ids[0]!), v(ids[1]!));
    const sorted = [...a.values].sort((x, y) => y - x);
    const max = sorted[0]! + sorted[1]! + bonus(sorted[0]!, sorted[1]!);
    const min = sorted.at(-1)! + sorted.at(-2)!;
    return clamp((total(chosen) - min) / Math.max(0.01, max - min), 0, 1);
  },
  apply(_state, p, a, s, soft, causeId) {
    const d = E.brainstorm.ceiling * (s - E.brainstorm.centre) * (s < E.brainstorm.centre ? soft : 1);
    p.ceilingMods.push({ amount: rnd(d, 1000), causeId });
    const aspects: string[] = [];
    for (const id of a.picks ?? []) {
      const tag = a.cards.find((c) => c.id === id)?.tag;
      if (!tag || tag === 'trap') continue;
      p.aspectMods = { ...(p.aspectMods ?? {}), [tag]: rnd(((p.aspectMods?.[tag as Aspect] ?? 0) + E.brainstorm.aspect * s), 100) };
      aspects.push(tag);
    }
    return { quality: rnd(d, 100), aspects };
  },
  best(a) {
    return a.cards.map((c, i) => ({ id: c.id, v: a.values[i]! })).sort((x, y) => y.v - x.v).slice(0, 2).map((x) => x.id);
  },
};

// ------------------------------------------------------------------ programming & bugs

/** The four steps of a game's main loop, by family (in the right order). */
function codeSet(t: TopicDef): string {
  switch (t.category) {
    case 'sports': return 'race';
    case 'fantasy': case 'adventure': case 'mystery': case 'historical': return 'quest';
    case 'humour': case 'experimental': return 'puzzle';
    case 'management': case 'daily': return 'sim';
    default: return 'action';
  }
}
const OK_LINES = 8;
const BUG_LINES = 8;

const code: ActivityDef = {
  kind: 'code', mech: 'code', retired: true, skill: 'tech', window: [0.3, 0.85],
  build(state, p) {
    const salt = `${p.id}:code`;
    const set = codeSet(getTopic(p.topicId));
    const steps = [0, 1, 2, 3].map((i) => ({ id: `s${i}`, tag: String(i), text: k(`act.code.${set}.${i}`) }));
    const order = shuffle(state, salt, steps);
    // Never already in order.
    if (order.every((c, i) => c.id === `s${i}`)) order.reverse();
    // Five lines of code, two of them wrong (more bugs in the game: the same two, but harder to tell).
    const okIds = shuffle(state, `${salt}:ok`, Array.from({ length: OK_LINES }, (_, i) => i)).slice(0, 3);
    const bugIds = shuffle(state, `${salt}:bug`, Array.from({ length: BUG_LINES }, (_, i) => i)).slice(0, 2);
    const lines = shuffle(state, `${salt}:lines`, [...okIds.map((i) => ({ id: `ok${i}`, tag: 'ok', text: k(`act.line.ok.${i}`) })), ...bugIds.map((i) => ({ id: `bug${i}`, tag: 'bug', text: k(`act.line.bug.${i}`) }))]);
    return { cards: order, lines, values: [], pick: 2 };
  },
  score(a, picks, order) {
    // Order: the share of pairs in the right relative order (6 pairs for 4 steps).
    const pos = (order ?? []).map((id) => Number(id.slice(1)));
    let good = 0; let pairs = 0;
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) { pairs++; if (pos[i]! < pos[j]!) good++; }
    const orderScore = pos.length === a.cards.length && new Set(pos).size === pos.length ? good / Math.max(1, pairs) : 0;
    // Bugs: found ones count, wrong flags take away.
    const flags = [...new Set(picks)].slice(0, 3);
    const hits = flags.filter((id) => id.startsWith('bug')).length;
    const wrong = flags.length - hits;
    const bugScore = clamp((hits - wrong) / 2, 0, 1);
    return rnd((0.5 * orderScore + 0.5 * bugScore), 1000);
  },
  apply(_state, p, _a, s, soft, causeId) {
    const C = E.code;
    let factor = C.bugBase - C.bugPerScore * s;
    if (factor > 1) factor = 1 + (factor - 1) * soft;
    p.bugRateMods.push({ factor: rnd(factor, 1000), causeId });
    const debt = -C.debt * (s - C.centre) * (s < C.centre ? soft : 1);
    p.debt = clamp((p.debt ?? 0) + debt, 0, 100);
    const d = C.ceiling * (s - 0.5);
    p.ceilingMods.push({ amount: rnd(d, 1000), causeId });
    return { quality: rnd(d, 100), bugs: rnd((factor - 1), 100), debt: rnd(debt, 10) };
  },
  best(a) {
    return [...(a.lines ?? []).filter((l) => l.tag === 'bug').map((l) => l.id), ...['s0', 's1', 's2', 's3']];
  },
};

// ------------------------------------------------------------------ playtest

const playtest: ActivityDef = {
  kind: 'playtest', mech: 'pick', skill: 'design', window: [0.6, 1.01],
  build(state, p) {
    const salt = `${p.id}:pt`;
    const t = getTopic(p.topicId);
    const bugs = (p.bugs?.known ?? 0) + (p.bugs?.hidden ?? 0);
    const off = Math.abs(p.focus - t.idealFocus);
    const stressed = stresses(t).filter((a): a is Aspect => (ASPECTS as readonly string[]).includes(a));
    const other = ASPECTS.filter((a) => !stressed.includes(a));
    const pick = (xs: readonly Aspect[], key: string) => xs[Math.floor(hashUnit(state.seed, salt, key) * xs.length)]!;
    const sA = pick(stressed.length ? stressed : ['gameplay'], 'sa');
    const oA = pick(other, 'oa');
    // What testers say, and how much it really matters for this game (hidden until fixed).
    const reports = [
      { id: 'r-bugs', tag: 'bugs', text: k(`act.report.bugs.${bugs > 8 ? 'many' : 'few'}`), value: bugs > 8 ? 3 : bugs > 3 ? 1.8 : 0.8 },
      { id: 'r-lost', tag: 'fit', text: k('act.report.lost'), value: off > 0.2 ? 2.6 : off > 0.1 ? 1.5 : 0.6 },
      { id: `r-${sA}`, tag: sA, text: k(`act.report.aspect.${sA}`), value: 2.4 },
      { id: `r-${oA}`, tag: oA, text: k(`act.report.aspect.${oA}`), value: 1 },
      { id: 'r-hard', tag: 'difficulty', text: k('act.report.hard'), value: p.direction === 'deep' ? 2.2 : p.direction === 'accessible' ? 0.6 : 1.2 },
      { id: 'r-noise', tag: 'noise', text: k(`act.report.noise.${Math.floor(hashUnit(state.seed, salt, 'noise') * 3)}`, { topic: p.topicId }), value: 0.2 },
    ];
    // Five reports: the least useful of the real ones leaves (the funny one always stays).
    const real = reports.filter((r) => r.tag !== 'noise').sort((x, y) => y.value - x.value || (x.id < y.id ? -1 : 1)).slice(0, 4);
    const cards = shuffle(state, salt, [...real, reports.at(-1)!]);
    return { cards: cards.map(({ id, tag, text }) => ({ id, tag, text })), values: cards.map((c) => c.value), pick: 2 };
  },
  score(a, picks) {
    const v = (id: string) => a.values[a.cards.findIndex((c) => c.id === id)] ?? 0;
    const chosen = [...new Set(picks)].slice(0, a.pick);
    if (chosen.length < a.pick) return 0;
    const sorted = [...a.values].sort((x, y) => y - x);
    const max = sorted[0]! + sorted[1]!;
    const min = sorted.at(-1)! + sorted.at(-2)!;
    return clamp((chosen.reduce((s, id) => s + v(id), 0) - min) / Math.max(0.01, max - min), 0, 1);
  },
  apply(_state, p, a, s, soft, causeId) {
    const C = E.playtest;
    const d = C.ceiling * (s - C.centre) * (s < C.centre ? soft : 1);
    p.ceilingMods.push({ amount: rnd(d, 1000), causeId });
    const aspects: string[] = [];
    let bugs = 0;
    for (const id of a.picks ?? []) {
      const tag = a.cards.find((c) => c.id === id)?.tag;
      if (tag === 'bugs') { p.bugRateMods.push({ factor: C.bugFix, causeId }); bugs = rnd((C.bugFix - 1), 100); }
      else if (tag && (ASPECTS as readonly string[]).includes(tag)) {
        p.aspectMods = { ...(p.aspectMods ?? {}), [tag]: rnd(((p.aspectMods?.[tag as Aspect] ?? 0) + C.aspect), 100) };
        aspects.push(tag);
      }
    }
    return { quality: rnd(d, 100), aspects, ...(bugs ? { bugs } : {}) };
  },
  best(a) {
    return a.cards.map((c, i) => ({ id: c.id, v: a.values[i]! })).sort((x, y) => y.v - x.v).slice(0, 2).map((x) => x.id);
  },
};


// ------------------------------------------------------------------ X4 (D-242): worlds

/** The look and texts of a game's minigames, by the family of its topic. */
export type World = 'quest' | 'race' | 'space' | 'cozy' | 'spooky';
export function worldOf(t: TopicDef): World {
  switch (t.category) {
    case 'fantasy': case 'adventure': case 'historical': return 'quest';
    case 'sports': return 'race';
    case 'scifi': case 'futuristic': case 'exploration': return 'space';
    case 'mystery': case 'survival': return 'spooky';
    default: return 'cozy';
  }
}
/** The four tiles of each world's board (pixel icons; «hunt glitches»). */
export const WORLD_TILES: Record<World, readonly string[]> = {
  quest: ['key', 'trophy', 'book', 'heart'],
  race: ['trophy', 'clock', 'star', 'rocket'],
  space: ['rocket', 'star', 'flask', 'gem'],
  cozy: ['cup', 'heart', 'home', 'bone'],
  spooky: ['storm', 'key', 'book', 'zzz'],
};
export const GLITCHES = ['hue', 'hole', 'ghost'] as const;

// ------------------------------------------------------------------ X4: soundcheck (pairs)

/** Four moments of the game and the sound each needs; one extra sound fits none of them. */
const soundcheck: ActivityDef = {
  kind: 'soundcheck', mech: 'pairs', skill: 'creativity', window: [0.2, 0.7],
  build(state, p) {
    const salt = `${p.id}:snd`;
    const world = worldOf(getTopic(p.topicId));
    const moments = [0, 1, 2, 3].map((i) => ({ id: `m${'abcd'[i]}${Math.floor(hashUnit(state.seed, salt, `m${i}`) * 90 + 10)}`, tag: String(i), text: k(`act.snd.${world}.m${i}`) }));
    const sounds = [0, 1, 2, 3].map((i) => ({ id: `s${Math.floor(hashUnit(state.seed, salt, `s${i}`) * 900 + 100)}${i}`, tag: String(i), text: k(`act.snd.${world}.s${i}`) }));
    const decoy = { id: `s${Math.floor(hashUnit(state.seed, salt, 'sx') * 900 + 100)}x`, tag: 'decoy', text: k(`act.snd.decoy.${Math.floor(hashUnit(state.seed, salt, 'decoy') * 3)}`) };
    const cards = shuffle(state, `${salt}:m`, moments);
    const lines = shuffle(state, `${salt}:s`, [...sounds, decoy]);
    // values[i]: where in `lines` the sound of cards[i] is.
    const values = cards.map((c) => lines.findIndex((l) => l.tag === c.tag));
    return { cards, lines, values, pick: 4, world };
  },
  score(a, picks) {
    const right = new Set(a.cards.map((c, i) => `${c.id}=${a.lines![a.values[i]!]!.id}`));
    const seen = new Set<string>();
    let good = 0;
    for (const x of picks) { const m = x.split('=')[0]!; if (seen.has(m)) continue; seen.add(m); if (right.has(x)) good++; }
    return rnd(good / a.cards.length, 1000);
  },
  apply(_state, p, _a, s, soft, causeId) {
    const C = E.soundcheck;
    const d = C.ceiling * (s - C.centre) * (s < C.centre ? soft : 1);
    p.ceilingMods.push({ amount: rnd(d, 1000), causeId });
    const aspects: string[] = [];
    if (s >= 0.74) { p.aspectMods = { ...(p.aspectMods ?? {}), sound: rnd((p.aspectMods?.sound ?? 0) + C.aspect * s, 100) }; aspects.push('sound'); }
    return { quality: rnd(d, 100), aspects };
  },
  best(a) { return a.cards.map((c, i) => `${c.id}=${a.lines![a.values[i]!]!.id}`); },
};

// ------------------------------------------------------------------ X4: level (a path on a board)

const LV = { cols: 5, rows: 5, rocks: 6, gems: 3 } as const;
const nbrs = (i: number, cols: number, n: number) => [i - cols, i + cols, i % cols ? i - 1 : -1, (i + 1) % cols ? i + 1 : -1].filter((j) => j >= 0 && j < n);

/** Shortest path length (cells, start included) from S to G collecting exactly the gems in each mask. */
export function levelBest(grid: string[], cols: number): Map<number, number> {
  const n = grid.length;
  const gems = grid.map((c, i) => (c === 'J' ? i : -1)).filter((i) => i >= 0);
  const bit = (i: number) => { const g = gems.indexOf(i); return g >= 0 ? 1 << g : 0; };
  const start = grid.indexOf('S'), goal = grid.indexOf('G');
  const dist = new Map<number, number>();
  const key = (i: number, m: number) => i * 64 + m;
  const q: [number, number][] = [[start, 0]];
  dist.set(key(start, 0), 1);
  const out = new Map<number, number>();
  while (q.length) {
    const [i, m] = q.shift()!;
    const d = dist.get(key(i, m))!;
    if (i === goal) { if (!out.has(m)) out.set(m, d); continue; }
    for (const j of nbrs(i, cols, n)) {
      if (grid[j] === 'R') continue;
      const m2 = m | bit(j);
      if (dist.has(key(j, m2))) continue;
      dist.set(key(j, m2), d + 1);
      q.push([j, m2]);
    }
  }
  return out;
}
const popcount = (m: number) => m.toString(2).replace(/0/g, '').length;

/** One best route on a board (every gem, fewest steps), cell by cell from S to G ([] if there is none). */
export function levelRoute(grid: string[], cols: number): number[] {
  const n = grid.length;
  const gems = grid.map((c, i) => (c === 'J' ? i : -1)).filter((i) => i >= 0);
  const all = (1 << gems.length) - 1;
  const key = (i: number, m: number) => i * 64 + m;
  const prev = new Map<number, number>();
  const start = grid.indexOf('S'), goal = grid.indexOf('G');
  const q: [number, number][] = [[start, 0]];
  prev.set(key(start, 0), -1);
  while (q.length) {
    const [i, m] = q.shift()!;
    if (i === goal) {
      if (m !== all) continue;
      const out: number[] = [];
      for (let kk = key(i, m); kk >= 0; kk = prev.get(kk)!) out.unshift(Math.floor(kk / 64));
      return out;
    }
    for (const j of nbrs(i, cols, n)) {
      if (grid[j] === 'R') continue;
      const g = gems.indexOf(j);
      const m2 = m | (g >= 0 ? 1 << g : 0);
      if (prev.has(key(j, m2))) continue;
      prev.set(key(j, m2), key(i, m));
      q.push([j, m2]);
    }
  }
  return [];
}

const level: ActivityDef = {
  kind: 'level', mech: 'path', skill: 'design', window: [0.15, 0.6],
  build(state, p) {
    const world = worldOf(getTopic(p.topicId));
    const n = LV.cols * LV.rows;
    const all = (1 << LV.gems) - 1;
    for (let tryN = 0; ; tryN++) {
      const salt = `${p.id}:lv:${tryN}`;
      const grid = Array.from({ length: n }, () => '.');
      const corner = Math.floor(hashUnit(state.seed, salt, 'corner') * 4);
      const [S, G] = ([[n - LV.cols, LV.cols - 1], [n - 1, 0], [0, n - 1], [LV.cols - 1, n - LV.cols]] as const)[corner]!;
      grid[S] = 'S'; grid[G] = 'G';
      const free = shuffle(state, salt, Array.from({ length: n }, (_, i) => i).filter((i) => i !== S && i !== G));
      free.slice(0, LV.rocks).forEach((i) => { grid[i] = 'R'; });
      free.slice(LV.rocks, LV.rocks + LV.gems).forEach((i) => { grid[i] = 'J'; });
      const best = levelBest(grid, LV.cols);
      const route = levelRoute(grid, LV.cols);
      // Solvable with every gem by a route that never steps on a square twice (as the player draws it), and not a
      // straight run (the best route bends to pick the gems up).
      const simple = route.length > 0 && new Set(route).size === route.length;
      if ((simple && best.get(all)! > (best.get(0) ?? 99)) || tryN > 60) {
        if (!simple) { grid.forEach((c, i) => { if (c === 'R' || c === 'J') grid[i] = '.'; }); const r0 = levelRoute(grid, LV.cols); r0.slice(1, -1).slice(0, LV.gems).forEach((i) => { grid[i] = 'J'; }); } // never unsolvable
        return { cards: [], values: [], pick: 0, grid, cols: LV.cols, world };
      }
    }
  },
  score(a, picks) {
    const grid = a.grid ?? [], cols = a.cols ?? LV.cols;
    const path = picks.map(Number);
    if (!path.length || grid[path[0]!] !== 'S' || grid[path.at(-1)!] !== 'G' || new Set(path).size !== path.length) return 0;
    for (let i = 1; i < path.length; i++) if (!nbrs(path[i - 1]!, cols, grid.length).includes(path[i]!) || grid[path[i]!] === 'R') return 0;
    const got = path.filter((i) => grid[i] === 'J').length;
    const total = grid.filter((c) => c === 'J').length || 1;
    const best = levelBest(grid, cols);
    let shortest = Infinity;
    for (const [m, d] of best) if (popcount(m) === got) shortest = Math.min(shortest, d);
    const eff = Number.isFinite(shortest) ? clamp(shortest / path.length, 0, 1) : 0.5;
    return rnd(0.2 + 0.55 * (got / total) + 0.25 * eff, 1000);
  },
  apply(_state, p, _a, s, soft, causeId) {
    const C = E.level;
    const d = C.ceiling * (s - C.centre) * (s < C.centre ? soft : 1);
    p.ceilingMods.push({ amount: rnd(d, 1000), causeId });
    const aspects: string[] = [];
    if (s >= 0.74) {
      const side: Aspect = getTopic(p.topicId).category === 'adventure' || getTopic(p.topicId).category === 'exploration' ? 'content' : 'gameplay';
      p.aspectMods = { ...(p.aspectMods ?? {}), [side]: rnd((p.aspectMods?.[side] ?? 0) + C.aspect * s, 100) };
      aspects.push(side);
    }
    return { quality: rnd(d, 100), aspects };
  },
  best(a) { return levelRoute(a.grid ?? [], a.cols ?? LV.cols).map(String); },
  // The expert points at one gem worth the detour (never the route).
  hint(a) { const r = this.best(a); const g = r.find((i) => a.grid?.[Number(i)] === 'J'); return g; },
};

// ------------------------------------------------------------------ X4: glitch (find the odd tiles)

const glitch: ActivityDef = {
  kind: 'glitch', mech: 'find', skill: 'tech', window: [0.45, 0.95],
  build(state, p) {
    const salt = `${p.id}:gl`;
    const world = worldOf(getTopic(p.topicId));
    const tiles = WORLD_TILES[world];
    const cells = shuffle(state, salt, tiles.flatMap((t) => [t, t, t, t]));
    // Three wrong tiles, each of a different kind of tile and a different glitch.
    const byTile = tiles.map((t) => cells.map((c, i) => (c === t ? i : -1)).filter((i) => i >= 0));
    const which = shuffle(state, `${salt}:t`, [0, 1, 2, 3]).slice(0, 3);
    const kinds = shuffle(state, `${salt}:g`, [...GLITCHES]);
    which.forEach((ti, n) => { const at = byTile[ti]![Math.floor(hashUnit(state.seed, salt, `at${n}`) * 4)]!; cells[at] = `${cells[at]}|${kinds[n]}`; });
    return { cards: [], values: [], pick: 3, grid: cells, cols: 4, world };
  },
  score(a, picks) {
    const flags = [...new Set(picks)].slice(0, a.pick);
    const hits = flags.filter((i) => (a.grid?.[Number(i)] ?? '').includes('|')).length;
    const wrong = flags.length - hits;
    return rnd(clamp((hits - wrong) / a.pick, 0, 1), 1000);
  },
  apply(_state, p, _a, s, soft, causeId) {
    const C = E.glitch;
    let factor = C.bugBase - C.bugPerScore * s;
    if (factor > 1) factor = 1 + (factor - 1) * soft;
    p.bugRateMods.push({ factor: rnd(factor, 1000), causeId });
    const debt = -C.debt * (s - C.centre) * (s < C.centre ? soft : 1);
    p.debt = clamp((p.debt ?? 0) + debt, 0, 100);
    return { bugs: rnd(factor - 1, 100), debt: rnd(debt, 10) };
  },
  best(a) { return (a.grid ?? []).map((c, i) => (c.includes('|') ? String(i) : '')).filter(Boolean); },
};

// ------------------------------------------------------------------ X4: pacing (put the levels in order)

const pacing: ActivityDef = {
  kind: 'pacing', mech: 'order', skill: 'design', window: [0.35, 0.8],
  build(state, p) {
    const salt = `${p.id}:pc`;
    const world = worldOf(getTopic(p.topicId));
    // Five levels of the game, from the first steps to the finale; ids say nothing of their place.
    const steps = [0, 1, 2, 3, 4].map((i) => ({ id: `l${Math.floor(hashUnit(state.seed, salt, `l${i}`) * 900 + 100)}${'vwxyz'[i]}`, tag: String(i), text: k(`act.pace.${world}.${i}`, { topic: p.topicId }) }));
    const cards = shuffle(state, salt, steps);
    if (cards.every((c, i) => c.tag === String(i))) cards.reverse();
    return { cards, values: cards.map((c) => Number(c.tag)), pick: 0, world };
  },
  score(a, _picks, order) {
    const pos = (order ?? []).map((id) => a.values[a.cards.findIndex((c) => c.id === id)] ?? -1);
    if (pos.length !== a.cards.length || new Set(pos).size !== pos.length || pos.includes(-1)) return 0;
    let good = 0, pairs = 0;
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) { pairs++; if (pos[i]! < pos[j]!) good++; }
    return rnd(good / pairs, 1000);
  },
  apply(_state, p, _a, s, soft, causeId) {
    const C = E.pacing;
    const d = C.ceiling * (s - C.centre) * (s < C.centre ? soft : 1);
    p.ceilingMods.push({ amount: rnd(d, 1000), causeId });
    const aspects: string[] = [];
    if (s >= 0.8) { p.aspectMods = { ...(p.aspectMods ?? {}), gameplay: rnd((p.aspectMods?.gameplay ?? 0) + C.aspect, 100) }; aspects.push('gameplay'); }
    return { quality: rnd(d, 100), aspects };
  },
  best(a) { return [...a.cards].sort((x, y) => Number(x.tag) - Number(y.tag)).map((c) => c.id); },
  // The expert knows which level goes in the middle (the rest is the player's).
  hint(a) { return a.cards.find((c) => c.tag === '2')?.id; },
};

export const ACTIVITIES: readonly ActivityDef[] = [brainstorm, soundcheck, level, pacing, glitch, playtest, code];
export const getActivity = (kind: string) => ACTIVITIES.find((x) => x.kind === kind);

// ------------------------------------------------------------------ offering and resolving

/** Daily: maybe the team starts an activity in the main game (never in the tutorial, never on top of a question). */
export function activitiesDay(state: GameState, emit: EventSink): void {
  const a = state.activity;
  if (a) {
    // X4 (D-242): nobody plays in the player's place. Its game came out first: the chance is lost (nothing changes).
    const ap = state.projects.find((x) => x.id === a.projectId);
    if (!ap || ap.phase === 'released') { lapseActivity(state, a, emit); return; }
    // Put off («later»): it opens again by itself on its day.
    if (a.snoozedUntil !== undefined && state.day >= a.snoozedUntil) { delete a.snoozedUntil; emit({ type: 'activity_started', activityId: a.id, severity: 'info' }); }
    return;
  }
  // Not while the guide teaches the first game (its steps up to the launch); its later tips do not block.
  const step = state.tutorial?.active ? currentStep(state) : null;
  if ((step && FIRST_GAME_STEPS.has(step)) || state.pendingDecision) return;
  const p = state.projects.find((x) => x.id === state.activeProjectId);
  if (!p || (p.phase !== 'production' && p.phase !== 'polish')) return;
  const done = p.activities ?? [];
  if (done.length >= (ACTIVITY_CFG.perGame[p.size] ?? 1)) return;
  if (p.lastActivityDay !== undefined && state.day - p.lastActivityDay < ACTIVITY_CFG.gapDays) return;
  if (p.lastMomentDay !== undefined && state.day - p.lastMomentDay < ACTIVITY_CFG.afterDecisionDays) return;
  if (hashUnit(state.seed, p.id, `act:${state.day}`) >= ACTIVITY_CFG.dailyChance) return;
  const share = p.phase === 'polish' ? 1 : productionProgress(p);
  // What fits now; what this game has not done yet first, then what the last game did not do.
  const last = new Set(state.projects.filter((q) => q.id !== p.id && q.activities?.length).slice(-ACTIVITY_CFG.varietyGames).flatMap((q) => q.activities ?? []));
  const fits = ACTIVITIES.filter((d) => !d.retired && share >= d.window[0] && share <= d.window[1] && !done.includes(d.kind));
  const def = [...fits.filter((d) => !last.has(d.kind)), ...fits.filter((d) => last.has(d.kind))][0];
  if (!def) return;
  const host = bestAt(state, def.skill);
  const puzzle = def.build(state, p, host);
  const expert = host.skills[def.skill] >= ACTIVITY_CFG.expertSkill;
  const draft: PendingActivity = { ...puzzle, id: '', kind: def.kind, projectId: p.id, hostId: host.id, offeredDay: 0, expiresDay: 0 };
  const hint = expert ? (def.hint ? def.hint(draft) : def.best(draft)[0]) : undefined;
  const pending: PendingActivity = {
    id: newId(state, 'A'), kind: def.kind, projectId: p.id, hostId: host.id, offeredDay: state.day, expiresDay: state.day + ACTIVITY_CFG.openDays,
    ...puzzle,
    ...(hint !== undefined ? { hint } : {}),
  };
  state.activity = pending;
  p.activities = [...done, def.kind];
  p.lastActivityDay = state.day;
  emit({ type: 'activity_started', activityId: pending.id, severity: 'info' });
}

/** X4 (D-242): «later» — the activity closes and opens again by itself in two days (twice; then it waits in the game's panel). */
export function snoozeActivity(state: GameState, a: PendingActivity): void {
  a.snoozes = (a.snoozes ?? 0) + 1;
  if (a.snoozes <= ACTIVITY_CFG.reopen) a.snoozedUntil = state.day + ACTIVITY_CFG.snoozeDays;
  else delete a.snoozedUntil;
}

/** X4 (D-242): the game came out before anyone played it: nothing gained, nothing lost (a line in the story). */
export function lapseActivity(state: GameState, a: PendingActivity, emit: EventSink): void {
  state.activity = null;
  const p = state.projects.find((x) => x.id === a.projectId);
  if (p) record(state, { kind: 'decision', text: k('ledger.act.lapsed', { project: p.name, kind: a.kind }), causes: [], tone: 0, projectId: p.id });
  emit({ type: 'activity_finished', activityId: a.id, severity: 'info' });
}

/** G6's team result (kept for reference and old tests: since X4 nobody plays in the player's place). */
export function teamScore(state: GameState, a: PendingActivity): number {
  const def = getActivity(a.kind)!;
  const T = ACTIVITY_CFG.team;
  const skill = bestAt(state, def.skill).skills[def.skill];
  // The game's own luck for this activity (not tied to unrelated ids: the same game, the same luck).
  return clamp(T.base + T.perSkill * (skill - 5) + T.luck * hashUnit(state.seed, `${a.projectId}:${a.kind}`, 'team'), T.min, T.max);
}

/**
 * Finishes the open activity: with the player's answer (picks/order) or, without one (`picks` null), by
 * the team alone. Applies its effects and keeps the result for the screen.
 */
export function finishActivity(state: GameState, a: PendingActivity, picks: string[] | null, order: string[] | undefined, emit: EventSink): ActivityResult | null {
  // X4 (D-242): only the player's answer counts; without one there is no result.
  if (!picks) { lapseActivity(state, a, emit); return null; }
  const def = getActivity(a.kind);
  const p = state.projects.find((x) => x.id === a.projectId);
  state.activity = null;
  if (!def || !p || p.phase === 'released') return null;
  const by = picks ? 'player' : 'team';
  const s = picks ? def.score(a, picks, order) : teamScore(state, a);
  const played = { ...a, picks: picks ?? [] };
  const band = s >= 0.7 ? 'good' : s >= E.poor ? 'fair' : 'poor';
  const host = state.empirians.find((e) => e.id === a.hostId);
  const id = record(state, { kind: 'decision', text: k(`ledger.act.${a.kind}.${band}${by === 'team' ? '_team' : ''}`, { project: p.name, name: host?.name ?? '' }), causes: [], tone: band === 'good' ? 1 : band === 'poor' ? -1 : 0, projectId: p.id });
  const effects = def.apply(state, p, played, s, soften(bestAt(state, def.skill).skills[def.skill]), id);
  if (s < E.poor) {
    const done = p.workDone.design + p.workDone.tech;
    p.requiredPoints = done + Math.max(0, p.requiredPoints - done) * (1 + E.poorWork);
    effects.work = E.poorWork;
  }
  const result: ActivityResult = { id: a.id, kind: a.kind, projectId: p.id, day: state.day, score: rnd(s, 100), by, best: def.best(a), picks: picks ?? [], ...(order ? { order } : {}), effects };
  state.lastActivity = result;
  emit({ type: 'activity_finished', activityId: a.id, severity: 'info' });
  return result;
}
