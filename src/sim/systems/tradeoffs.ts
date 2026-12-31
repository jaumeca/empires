import { getPlatform } from '../../content/platforms';
import { getTopic } from '../../content/topics';
import { record } from '../core/ledger';
import type { DecisionOption, Empirian, GameState, Project, TextRef } from '../model/state';
import { hashUnit } from './features';
import { productionProgress } from './project';

/**
 * G4 (D-235): trade-offs while a game is being made — where the team puts its effort.
 *
 * Two moments: «how do we share the work» early in production (graphics or gameplay, story or length,
 * sound or art, polish the code or add new things) and «the final stretch» near the end (more content
 * or finish sooner, test more or take the risk). Which pair is asked depends on the game: what its
 * players look at (the topic's `stresses`), its family (RPG-like stories, sports and their controls),
 * its platforms (a handheld needs optimisation), its budget and its size. Every choice gains one
 * thing and gives up another; the size of the gain is not known in advance (the team's skill makes it
 * likelier and softens what is given up). Pure data, deterministic (seeded), JSON-serialisable.
 */

export type Side = 'graphics' | 'gameplay' | 'story' | 'content' | 'sound' | 'innovation' | 'stability' | 'time';
export type Stage = 'early' | 'late';
export interface Tradeoff { id: string; a: Side; b: Side; stage: Stage }

export const TRADEOFFS: readonly Tradeoff[] = [
  { id: 'graphics_gameplay', a: 'graphics', b: 'gameplay', stage: 'early' },
  { id: 'story_content', a: 'story', b: 'content', stage: 'early' },
  { id: 'sound_graphics', a: 'sound', b: 'graphics', stage: 'early' },
  { id: 'stability_innovation', a: 'stability', b: 'innovation', stage: 'early' },
  { id: 'content_time', a: 'content', b: 'time', stage: 'late' },
  { id: 'stability_time', a: 'stability', b: 'time', stage: 'late' },
];

export const TRADEOFF_CFG = {
  /** Production share where each moment may come up. */
  early: [0.12, 0.42] as const,
  late: [0.7, 0.93] as const,
  /** Quality ceiling a side moves (stressed by the topic / not), before luck and skill. */
  ceiling: {
    graphics: [0.3, 0.1], gameplay: [0.35, 0.18], story: [0.32, 0.1], content: [0.3, 0.1], sound: [0.3, 0.06], innovation: [0.32, 0.15], stability: [0, 0], time: [0, 0],
  } as Record<Side, readonly [number, number]>,
  /** How the reviews see that aspect (added to the critics' aspect profile). */
  aspect: 0.6,
  /** A game that looks better is easier to show: interest before launch. */
  graphicsHype: 0.08,
  /** More content and polished code take longer; new features bring bugs. */
  contentWork: 0.05, stabilityWork: 0.04, innovationBugs: 1.1,
  stabilityBugsGain: 0.8, stabilityBugsLoss: 1.2,
  /** Finishing sooner: the work still to do shrinks (or grows when that is what is given up). */
  timeGain: 0.85, timeLoss: 1.12,
  /** Finishing sooner never brings the date closer than this. */
  minDaysLeft: 4,
  /** What is given up weighs this much of a full gain. */
  lossShare: 0.55,
  /** «A bit of each» (early only): both sides at this share, nothing given up, but more work. */
  bothShare: 0.3, bothWork: 0.08,
  /** A game known for one thing is easier to sell (a clear hook): interest when the team specialises. */
  standoutHype: 0.05,
  /** Luck: the gain lands between these factors. */
  luck: [0.6, 1.4] as const,
} as const;

/** The team's best at what a side needs (design, code or ideas). */
function domain(side: Side): 'design' | 'tech' | 'creativity' {
  if (side === 'stability' || side === 'time') return 'tech';
  if (side === 'story' || side === 'innovation') return 'creativity';
  return 'design';
}
export function bestFor(state: GameState, side: Side): Empirian {
  const d = domain(side);
  return [...state.empirians].sort((x, y) => y.skills[d] - x.skills[d] || (x.id < y.id ? -1 : 1))[0]!;
}
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** Skill → how much of the gain lands (0.6–1.2) and how much of the loss is felt (0.8–1.25). */
export const gainSkill = (skill: number) => clamp(0.75 + 0.06 * (skill - 5), 0.6, 1.2);
export const lossSoften = (skill: number) => clamp(1.15 - 0.05 * (skill - 5), 0.8, 1.25);

const stressed = (p: Project, side: Side) => (getTopic(p.topicId).stresses ?? []).includes(side as never);

/** Why this pair matters for this game — the scores behind the choice (also used by tests). */
export function sideWeight(state: GameState, p: Project, side: Side): number {
  const topic = getTopic(p.topicId);
  let w = stressed(p, side) ? 2 : 0;
  const cat = topic.category;
  if (side === 'story' && (cat === 'fantasy' || cat === 'adventure' || cat === 'mystery' || cat === 'historical')) w += 1.5;
  if (cat === 'sports' && (side === 'gameplay' || side === 'stability')) w += 1; // physics, controls, a steady frame rate
  if ((cat === 'futuristic' || cat === 'scifi') && side === 'graphics') w += 1;
  if ((cat === 'management' || cat === 'daily' || cat === 'survival') && side === 'content') w += 1;
  if ((cat === 'experimental' || cat === 'humour') && side === 'innovation') w += 1.5;
  const kinds = (p.platforms ?? ['pc']).map((id) => getPlatform(id)?.kind ?? 'console');
  if (kinds.some((k2) => k2 === 'handheld' || k2 === 'micro')) { if (side === 'stability') w += 1.5; if (side === 'graphics') w -= 1; }
  if (kinds.includes('console') && side === 'graphics') w += 0.5;
  const perDay = p.budget / Math.max(1, p.originalDeadlineDay - p.startDay);
  const sizeK = p.size === 'large' ? 4 : p.size === 'medium' ? 2 : 1;
  if (side === 'time' && (perDay < 25 * sizeK || state.company.money < 4000)) w += 1.5;
  if ((side === 'graphics' || side === 'sound') && perDay > 80 * sizeK) w += 1;
  if (p.size === 'small' || p.size === 'mini') { if (side === 'time') w += 1; if (side === 'content') w -= 1; }
  if (p.size === 'large') { if (side === 'content') w += 1; if (side === 'story') w += 0.5; }
  return w;
}

/** The pair this game asks at this stage: the one where both sides matter most (a real dilemma), varied. */
export function pickTradeoff(state: GameState, p: Project, stage: Stage): Tradeoff {
  // No repeats: the last game's question goes well back (even in the same genre), the one before a little.
  const [before, last] = [undefined, undefined, ...state.projects.filter((q) => q.id !== p.id && q.tradeoffs?.length)].slice(-2).map((q) => q?.tradeoffs ?? []);
  const scored = TRADEOFFS.filter((x) => x.stage === stage).map((x) => ({
    x, s: sideWeight(state, p, x.a) + sideWeight(state, p, x.b) - (last!.includes(x.id) ? 8 : before!.includes(x.id) ? 3 : 0) + hashUnit(state.seed, p.id, `cr:${x.id}`),
  }));
  return scored.sort((u, v) => v.s - u.s || (u.x.id < v.x.id ? -1 : 1))[0]!.x;
}

const k = (key: string, params?: TextRef['params']): TextRef => (params ? { key, params } : { key });

function sideHints(state: GameState, p: Project, up: Side, down: Side | null, share = 1): TextRef[] {
  const out: TextRef[] = [k(up === 'time' ? 'hint.cr.sooner' : 'hint.cr.up', { side: up })];
  if (down) out.push(k(down === 'time' ? 'hint.cr.later' : 'hint.cr.down', { side: down }));
  if (share < 1 && !down) out.push(k('hint.cr.more_work'));
  if (stressed(p, up) || sideWeight(state, p, up) >= 2) out.push(k('hint.cr.matters'));
  if (bestFor(state, up).skills[domain(up)] < 5) out.push(k('hint.cr.uncertain'));
  return out;
}

export function buildTradeoff(state: GameState, p: Project, stage: Stage): { text: TextRef; options: DecisionOption[]; speakerId: string; tradeoff: Tradeoff } {
  const x = pickTradeoff(state, p, stage);
  const label = (id: string) => k(`moment.cr.${x.id}.${id}`);
  const options: DecisionOption[] = [
    { id: 'a', label: label('a'), hints: sideHints(state, p, x.a, x.b) },
    { id: 'b', label: label('b'), hints: sideHints(state, p, x.b, x.a) },
    stage === 'early'
      ? { id: 'both', label: label('both'), hints: [k('hint.cr.a_bit', { a: x.a, b: x.b }), k('hint.cr.more_work')] }
      : { id: 'keep', label: label('keep'), hints: [k('hint.no_changes')] },
  ];
  const who = state.empirians.length > 1 ? bestFor(state, x.a) : state.empirians.find((e) => e.id === state.founderId) ?? state.empirians[0]!;
  return { text: k(`moment.cr.${x.id}.text`, { project: p.name, topic: p.topicId, name: who.name }), options, speakerId: who.id, tradeoff: x };
}

/** Applies one side, gained (+) or given up (−), with its magnitude. Returns the ceiling it moved. */
function applySide(p: Project, side: Side, sign: 1 | -1, mag: number, causeId: string, day: number): number {
  const C = TRADEOFF_CFG;
  const [hi, lo] = C.ceiling[side];
  const ceil = sign * (stressed(p, side) ? hi : lo) * mag;
  if (ceil) p.ceilingMods.push({ amount: Math.round(ceil * 1000) / 1000 || 0, causeId }); // never -0 (plain JSON)
  const done = p.workDone.design + p.workDone.tech;
  const left = Math.max(0, p.requiredPoints - done);
  if (side !== 'stability' && side !== 'time') {
    p.aspectMods = { ...(p.aspectMods ?? {}), [side]: Math.round(((p.aspectMods?.[side] ?? 0) + sign * C.aspect * mag) * 100) / 100 || 0 };
  }
  if (sign > 0) {
    if (side === 'graphics') p.hype *= 1 + C.graphicsHype * mag;
    if (side === 'content') p.requiredPoints = done + left * (1 + C.contentWork * mag);
    if (side === 'innovation') p.bugRateMods.push({ factor: C.innovationBugs, causeId });
    if (side === 'stability') { p.bugRateMods.push({ factor: 1 - (1 - C.stabilityBugsGain) * mag, causeId }); p.requiredPoints = done + left * (1 + C.stabilityWork); }
    if (side === 'time') {
      // Less to do, and the date comes forward with it: out sooner, fewer weeks of salaries, less time to polish.
      p.requiredPoints = done + left * (1 - (1 - C.timeGain) * mag);
      p.deadlineDay = Math.max(day + C.minDaysLeft, p.deadlineDay - Math.round(Math.max(0, p.deadlineDay - day) * (1 - C.timeGain) * mag));
    }
  } else {
    if (side === 'stability') p.bugRateMods.push({ factor: 1 + (C.stabilityBugsLoss - 1) * mag, causeId });
    if (side === 'time') {
      p.requiredPoints = done + left * (1 + (C.timeLoss - 1) * mag);
      p.deadlineDay += Math.max(2, Math.round(Math.max(0, p.deadlineDay - day) * (C.timeLoss - 1) * mag));
    }
  }
  return ceil;
}

/** The luck of this choice in this game (0.6–1.4), fixed by the seed: the same choice, the same outcome. */
export const tradeoffLuck = (state: GameState, p: Project, id: string) => TRADEOFF_CFG.luck[0] + (TRADEOFF_CFG.luck[1] - TRADEOFF_CFG.luck[0]) * hashUnit(state.seed, p.id, `crl:${id}`);

export function resolveTradeoff(state: GameState, p: Project, stage: Stage, optionId: string, asked?: string): void {
  const x = TRADEOFFS.find((t) => t.id === asked) ?? pickTradeoff(state, p, stage);
  p.tradeoffs = [...(p.tradeoffs ?? []), x.id];
  if (optionId === 'keep') {
    record(state, { kind: 'decision', text: k('ledger.cr.keep', { project: p.name }), causes: [], tone: 0, projectId: p.id });
    return;
  }
  const C = TRADEOFF_CFG;
  const luck = tradeoffLuck(state, p, x.id);
  const outcome = luck >= 1.15 ? 'good' : luck <= 0.8 ? 'poor' : 'fair';
  if (optionId === 'both') {
    const id = record(state, { kind: 'decision', text: k(`ledger.cr.both.${outcome}`, { project: p.name, a: x.a, b: x.b }), causes: [], tone: 0, projectId: p.id });
    for (const side of [x.a, x.b]) applySide(p, side, 1, C.bothShare * luck * gainSkill(bestFor(state, side).skills[domain(side)]), id, state.day);
    const done = p.workDone.design + p.workDone.tech;
    p.requiredPoints = done + Math.max(0, p.requiredPoints - done) * (1 + C.bothWork);
    return;
  }
  const up = optionId === 'b' ? x.b : x.a;
  const down = optionId === 'b' ? x.a : x.b;
  const id = record(state, { kind: 'decision', text: k(`ledger.cr.${outcome}`, { project: p.name, up, down }), causes: [], tone: outcome === 'poor' ? -1 : outcome === 'good' ? 1 : 0, projectId: p.id });
  applySide(p, up, 1, luck * gainSkill(bestFor(state, up).skills[domain(up)]), id, state.day);
  if (up !== 'time' && up !== 'stability') p.hype *= 1 + C.standoutHype;
  applySide(p, down, -1, C.lossShare * lossSoften(bestFor(state, down).skills[domain(down)]), id, state.day);
}

export const tradeoffWindow = (p: Project, stage: Stage) => {
  const share = productionProgress(p);
  const [a, b] = TRADEOFF_CFG[stage];
  return p.phase === 'production' && share >= a && share <= b;
};
