import { isSuper, superBar, superVerdict } from './superproduction';
import { techEffect } from './research';
import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import type { GameState, Project, ProjectProfile } from '../model/state';
import { getFeature } from '../../content/features';
import { getTopic } from '../../content/topics';
import { remember } from './story';

/**
 * Different kinds of project (D.4 / D-060) — on the SAME project system, not
 * separate modes. The profile follows from the plan and is fixed at the start:
 *  - indie: a small game by a small team (founder + at most one person). Cheap
 *    and low risk; a well-rounded idea stands out.
 *  - ambitious: a medium game with at least two features. More anticipation,
 *    higher expectations (a great game becomes a phenomenon, a mediocre one
 *    disappoints) and more coordination for bigger teams.
 *  - standard: everything else.
 * Client contracts (the third way) live in systems/contracts.ts, with client
 * relationships. Numbers in SIM_CONFIG.ambition.
 */
const K = () => SIM_CONFIG.ambition;

export function profileFor(state: GameState, size: string, features: number): ProjectProfile {
  if (size === 'large') return 'blockbuster';
  if ((size === 'small' || size === 'mini') && state.empirians.length <= 2) return 'indie';
  if (size === 'medium' && features >= K().ambitiousFeatures) return 'ambitious';
  return 'standard';
}

/** A small game that is round: the focus suits the topic and every feature fits it. */
export function indieSpark(p: Project): number {
  if (p.profile !== 'indie') return 0;
  const topic = getTopic(p.topicId);
  if (Math.abs(p.focus - topic.idealFocus) > K().indieFocusTolerance) return 0;
  const feats = (p.features ?? []).filter((id) => !(p.featureDropped ?? []).includes(id));
  // A round idea is a choice: at least one feature that players of this topic love, and none out of place.
  if (!feats.some((id) => (getFeature(id)?.fit[p.topicId] ?? 0) >= K().indieSignatureFit)) return 0;
  if (feats.some((id) => (getFeature(id)?.fit[p.topicId] ?? 0) < K().indieFit)) return 0;
  return K().indieSpark;
}

/** Ambitious projects draw attention from the start. */
export function profileHype(profile: ProjectProfile): number {
  return profile === 'ambitious' ? K().ambitiousHype : profile === 'blockbuster' ? SIM_CONFIG.big.hype : 0;
}

/** Each feature beyond the first adds coordination for every extra person (capped). */
export function ambitionCoordination(state: GameState, p: Project): number {
  if (p.profile === 'blockbuster') {
    // 0.26.0: a big team needs planning; the founder's management experience softens it.
    const B = SIM_CONFIG.big;
    const mgmt = Math.min(10, state.empirians.find((e) => e.id === state.founderId)?.skills.management ?? 0);
    return 1 - Math.min(B.maxCoordination, B.coordinationPerPerson * Math.max(0, state.empirians.length - 1)) * (1 - mgmt / 20) * (1 - Math.min(0.8, techEffect(state, 'bigCoordination'))); // 0.30.0: production tools
  }
  if (p.profile !== 'ambitious') return 1;
  const extraFeatures = Math.max(0, (p.features ?? []).length - 1);
  return 1 - Math.min(K().maxCoordination, K().coordinationPerFeature * extraFeatures * Math.max(0, state.empirians.length - 1));
}

/** At launch: did an ambitious game live up to expectations? (sales for some weeks; in the Story). */
export function ambitionVerdict(state: GameState, p: Project, emit: EventSink): void {
  if (p.profile === 'blockbuster' && p.result) return bigVerdict(state, p, emit);
  if (p.profile !== 'ambitious' || !p.result) return;
  const k = K();
  const score = p.result.averageScore;
  const bar = ambitionBar(state, p);
  const verdict = score >= bar.phenomenon ? 'phenomenon' : score < bar.letdown ? 'letdown' : null;
  if (!verdict) return;
  const factor = verdict === 'phenomenon' ? k.phenomenonSales : k.letdownSales;
  const prev = p.result.salesBoost && p.result.salesBoost.untilDay > state.day ? p.result.salesBoost.factor : 1;
  p.result.salesBoost = { factor: prev * factor, untilDay: state.day + k.verdictDays };
  const id = record(state, { kind: 'consequence', text: { key: `ledger.ambition.${verdict}`, params: { project: p.name } }, causes: [], tone: verdict === 'phenomenon' ? 1 : -1, projectId: p.id });
  remember(state, `ambition:${p.id}`, 'decision', { key: `ledger.ambition.${verdict}`, params: { project: p.name } }, { tone: verdict === 'phenomenon' ? 1 : -1, projectId: p.id });
  void id; void emit;
}

/**
 * 0.34.0 (D-098, R-017): what the public expects of an ambitious game from THIS
 * studio. A phenomenon is beating that (the studio's recent games + a margin,
 * never below phenomenonAt); a letdown is falling clearly below it. A studio
 * that always makes 8s no longer turns every ambitious 8 into a phenomenon.
 */
export function ambitionBar(state: GameState, p: Project): { phenomenon: number; letdown: number } {
  const k = K();
  const recent = state.projects.filter((q) => q !== p && q.result).slice(-k.expectationGames);
  const avg = recent.length ? recent.reduce((a, q) => a + q.result!.averageScore, 0) / recent.length : 0;
  return { phenomenon: Math.max(k.phenomenonAt, avg + k.expectationMargin), letdown: Math.max(k.letdownBelow, avg - k.expectationMargin) };
}

/** What the public expects of a big production (its campaign raises the bar). */
export function bigExpectation(p: Project): number {
  return SIM_CONFIG.big.expectation[p.big?.campaign ?? 0] ?? 7;
}

/** 0.26.0 (D-080): a big production is a memorable success or a big letdown (for some weeks of sales; in the Story). */
function bigVerdict(state: GameState, p: Project, emit?: EventSink): void {
  if (isSuper(p)) return superVerdict(state, p, superBar(bigExpectation(p), p, state), emit); // 0.36.0 (D-105)
  const B = SIM_CONFIG.big;
  const score = p.result!.averageScore;
  // M6 (as D-098 for ambitious games): a studio that already makes good games has to beat its
  // own record for a phenomenon (a mature studio no longer turns every big game into one).
  const recent = state.projects.filter((q) => q !== p && q.result).slice(-K().expectationGames);
  const avg = recent.length ? recent.reduce((a, q) => a + q.result!.averageScore, 0) / recent.length : 0;
  const phenomenon = Math.max(B.phenomenonAt, avg + B.recordMargin);
  const letdown = bigExpectation(p);
  const verdict = score >= phenomenon ? 'phenomenon' : score < letdown ? 'letdown' : null;
  if (!verdict) return;
  const factor = verdict === 'phenomenon' ? B.phenomenonSales : B.letdownSales;
  p.result!.salesBoost = { factor, untilDay: state.day + B.verdictDays };
  record(state, { kind: 'consequence', text: { key: `ledger.big.${verdict}`, params: { project: p.name, bar: bigExpectation(p) } }, causes: [], tone: verdict === 'phenomenon' ? 1 : -1, projectId: p.id });
  remember(state, `big:${p.id}`, verdict === 'phenomenon' ? 'record' : 'decision', { key: `ledger.big.${verdict}`, params: { project: p.name, bar: bigExpectation(p) } }, { tone: verdict === 'phenomenon' ? 1 : -1, projectId: p.id, empirianIds: state.empirians.map((e) => e.id) });
}
