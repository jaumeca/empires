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
 * How it plays:
 * - Now and then (not often: a small game gets one, a medium game two, a large game three; never in the
 *   tutorial, never on top of a decision) the team starts an activity. It does NOT stop the game: it is
 *   an invitation. The player can join (a short puzzle, mouse or touch) or let the team do it.
 * - If nobody joins in a few days the team finishes it on its own, with an average result for its skill.
 * - The result is moderate: a good one is a small edge (quality, fewer bugs, an aspect the critics
 *   notice); a bad one loses a little time or leaves a small problem. It never decides a game.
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
  /** Days the invitation stays open before the team does it alone. */
  openDays: 4,
  /** The team alone: an average result for its skill (0–1), with a little luck. Never below a fair result:
   *  only a player who plays badly loses time (the team alone never costs what nobody chose). */
  team: { base: 0.3, perSkill: 0.045, luck: 0.2, min: 0.35, max: 0.62 }, // skill 5 ≈ 0.40, skill 8 ≈ 0.535: about neutral; joining is what pays
  /** An expert (this skill or more) points at the best answer. */
  expertSkill: 7,
} as const;

/** Effects of a score s (0–1), centred so an average result changes little. */
const E = {
  brainstorm: { ceiling: 0.5, centre: 0.45, aspect: 0.35 },
  code: { bugBase: 1.08, bugPerScore: 0.2, debt: 6, centre: 0.4, ceiling: 0.1 },
  playtest: { ceiling: 0.4, centre: 0.4, aspect: 0.3, bugFix: 0.9 },
  /** A poor result (below this) costs a little time: work still to do +2 %. */
  poor: 0.35, poorWork: 0.02,
} as const;

type Skill = 'creativity' | 'tech' | 'design';

export interface ActivityDef {
  kind: ActivityKind;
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
  kind: 'brainstorm', skill: 'creativity', window: [0.05, 0.4],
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
  kind: 'code', skill: 'tech', window: [0.3, 0.85],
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
  kind: 'playtest', skill: 'design', window: [0.6, 1.01],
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

export const ACTIVITIES: readonly ActivityDef[] = [brainstorm, code, playtest];
export const getActivity = (kind: string) => ACTIVITIES.find((x) => x.kind === kind);

// ------------------------------------------------------------------ offering and resolving

/** Daily: maybe the team starts an activity in the main game (never in the tutorial, never on top of a question). */
export function activitiesDay(state: GameState, emit: EventSink): void {
  const a = state.activity;
  if (a) {
    // Nobody joined: the team does it alone.
    if (state.day >= a.expiresDay) finishActivity(state, a, null, undefined, emit);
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
  const last = new Set(state.projects.filter((q) => q.id !== p.id && q.activities?.length).slice(-1).flatMap((q) => q.activities ?? []));
  const fits = ACTIVITIES.filter((d) => share >= d.window[0] && share <= d.window[1] && !done.includes(d.kind));
  const def = [...fits.filter((d) => !last.has(d.kind)), ...fits.filter((d) => last.has(d.kind))][0];
  if (!def) return;
  const host = bestAt(state, def.skill);
  const puzzle = def.build(state, p, host);
  const expert = host.skills[def.skill] >= ACTIVITY_CFG.expertSkill;
  const pending: PendingActivity = {
    id: newId(state, 'A'), kind: def.kind, projectId: p.id, hostId: host.id, offeredDay: state.day, expiresDay: state.day + ACTIVITY_CFG.openDays,
    ...puzzle,
    ...(expert ? { hint: def.best({ ...puzzle, id: '', kind: def.kind, projectId: p.id, hostId: host.id, offeredDay: 0, expiresDay: 0 })[0] } : {}),
  };
  state.activity = pending;
  p.activities = [...done, def.kind];
  p.lastActivityDay = state.day;
  emit({ type: 'activity_started', activityId: pending.id, severity: 'info' });
}

/** The team's own result: average for its skill, with a little luck (seeded). */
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
