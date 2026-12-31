import { book } from './finance';
import { techEffect, techFeatureRisk, techFeatureWork } from './research';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import type { GameState, Project } from '../model/state';
import { FEATURE_SLOTS, FEATURES, getFeature, type FeatureDef } from '../../content/features';
import { SIM_CONFIG } from '../config';
import { unlocked } from './progress';

/**
 * Features and prototypes (AW.D.1/D.2, builds on F3.2). Choosing features adds
 * work, bugs and a hidden technical risk in exchange for quality (if they fit
 * the topic) or reach (more players). A prototype costs time and money and
 * reveals the risks while they are still cheap to fix — or confirms the idea.
 * Risks are decided deterministically from the seed (no stream is consumed).
 */
export const FEATURE_CFG = {
  /** Experience lowers hidden risk (block 3): −6 % per level of the best programmer above 5 (−27 % at the top skill). */
  riskPerSkill: 0.06,
  maxRiskCut: 0.3,
  /** A validated prototype convinces: extra interest. */
  validatedHype: 0.3,
  /** A feature added mid-production costs this much more work than if planned (D-058). */
  lateWork: 1.3,
  /** Extra days when adding it with more time, and the interest lost by moving the date. */
  lateDelayDays: 7,
  /** Q-018 (31-12): 0.9 made "add with more time" nearly always the best answer (−2.5 % with time to spare; now −5 %). */
  lateDelayHype: 0.6,
  /**
   * Q-018 (31-12): adding without more time to a plan that then no longer fits the date is a crunch: more bugs and a
   * tired team (it used to pay a little even then, +4 €/day on 30 seeds).
   */
  tightBugs: 1.3,
  /** Share of the plan that should be left to polish and fix bugs; less than this after adding is "tight". */
  tightPolishShare: 0.25,
  /** Q-018: share of its appeal a neutral feature (fit 0) still adds; it grows to 0.75 at fit 0.5. */
  neutralFit: 0.2,
  tightEnergy: 18,
  tightMorale: 4,
  prototypeWork: 0.04,
  prototypeCost: 200,
  /** Extra work to fix a troubled feature: found early (prototype) vs late. */
  fixEarly: 0.25,
  fixLate: 0.8,
  /** Shipping a troubled feature as it is. */
  troublePenalty: 0.6,
  troubleBugs: 1.15,
  /** Cutting an announced feature disappoints a little. */
  cutHype: 0.85,
  /** A prototype that finds no problem validates the idea. */
  validatedBonus: 0.15,
  /** Each extra feature adds a bit less (attention is limited). */
  diminishing: 0.35,
  /** Progress at which an unprototyped problem shows up. */
  discoverAt: 0.35,
  /**
   * 0.34.0 (D-098, R-017): systems have to work together. Each feature beyond
   * the first adds this share to the work and the complexity of all of them
   * (integration, testing the combinations): three features cost 1,6× what
   * they cost alone, four 1,9×.
   */
  integration: 0.3,
} as const;

/** 0.34.0 (D-098): integration multiplier for a game with n features. */
export function integrationFactor(n: number, s?: GameState): number {
  // The studio's own optimisation tools make systems easier to fit together (D-091).
  return 1 + FEATURE_CFG.integration * Math.max(0, n - 1) * (1 - Math.min(0.8, s ? techEffect(s, 'integration') : 0));
}

/**
 * 0.34.0 (D-098): how much a feature's reach applies to this topic. A feature
 * that does not fit (multiplayer in a cat puzzle) does not bring new players;
 * universal features (no fit table, e.g. cross-platform) always apply.
 */
export function reachFit(f: FeatureDef, topicId: string): number {
  if (!Object.keys(f.fit).length) return 1;
  return Math.max(0, Math.min(1, 0.5 + 0.5 * (f.fit[topicId] ?? 0)));
}

const base = (p: Project) => SIM_CONFIG.work.requiredPoints[p.size] ?? p.requiredPoints;

/** Deterministic number in [0,1) from the game seed, a project and a feature. */
export function hashUnit(seed: number, a: string, b: string): number {
  let h = 2166136261 ^ seed;
  for (const ch of `${a}|${b}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Why a feature can't be chosen now (null = available). */
export function featureLock(state: GameState, f: FeatureDef, size: string): string | null {
  if (f.replacedByPlatforms && unlocked(state, 'platforms')) return 'replaced';
  if (f.minSize === 'medium' && (size === 'small' || size === 'mini')) return 'too_small';
  const u = f.unlock;
  if (!u) return null;
  const released = state.projects.filter((p) => p.phase === 'released').length;
  if (u.released !== undefined && released < u.released) return 'needs_releases';
  if (u.reputation !== undefined && state.company.reputation < u.reputation) return 'needs_reputation';
  const founder = state.empirians.find((e) => e.id === state.founderId)!;
  if (u.tech !== undefined && Math.max(...state.empirians.map((e) => e.skills.tech), founder.skills.tech) < u.tech) return 'needs_tech';
  return null;
}

export function activeFeatures(p: Project): FeatureDef[] {
  return (p.features ?? []).filter((id) => !(p.featureDropped ?? []).includes(id)).map((id) => getFeature(id)!).filter(Boolean);
}

/**
 * How much of a feature's appeal reaches the ceiling, by how well it fits the topic (−1..1). Q-018 (31-12): a good fit
 * is as before (0.75–1 from fit 0.5 up); a neutral one used to give half its appeal for nothing, so three features
 * picked blindly paid for their work. Now it grows from 0.2 (fit 0) to 0.75 (fit 0.5), and one that is out of place
 * takes a little away: the critics notice it was shoehorned in.
 */
export function fitScale(fit: number): number {
  if (fit >= 0.5) return 0.5 + 0.5 * fit;
  if (fit >= 0) return FEATURE_CFG.neutralFit + (0.75 - FEATURE_CFG.neutralFit) * 2 * fit;
  return 0.3 * fit;
}

/** Features out of place in this topic (shown to the player, noticed by the critics). */
export function misfitFeatures(p: Project): FeatureDef[] {
  return activeFeatures(p).filter((f) => f.appeal > 0 && (f.fit[p.topicId] ?? 0) < 0);
}

/** Quality the features add (or take away) to the ceiling. */
export function featureCeiling(p: Project): number {
  const act = activeFeatures(p);
  let sum = 0;
  for (const f of act) sum += f.appeal * fitScale(f.fit[p.topicId] ?? 0);
  sum *= act.length ? 1 / (1 + FEATURE_CFG.diminishing * (act.length - 1)) : 0;
  sum -= (p.featureIgnored ?? []).length * FEATURE_CFG.troublePenalty;
  if (p.prototypeValidated) sum += FEATURE_CFG.validatedBonus;
  return sum;
}

/**
 * Sales multiplier from features that let more people play. 0.34.0 (D-098,
 * R-017): only as far as the feature fits the topic, and with diminishing
 * returns (the same new players are not reached twice): R → 1 + R / (1 + R).
 */
export function featureReach(p: Project): number {
  const r = activeFeatures(p).reduce((a, f) => a + f.reach * reachFit(f, p.topicId), 0);
  return 1 + r / (1 + r);
}

/** Validates and applies the plan at project start. Returns an error code or null. */
export function setupFeatures(state: GameState, p: Project, ids: string[], prototype: boolean, causeId: string): string | null {
  const unique = [...new Set(ids)];
  if (unique.length > (FEATURE_SLOTS[p.size] ?? 2)) return 'too_many_features';
  const defs: FeatureDef[] = [];
  for (const id of unique) {
    const f = getFeature(id);
    if (!f) return 'unknown_feature';
    const lock = featureLock(state, f, p.size);
    if (lock) return `feature_${lock}`;
    defs.push(f);
  }
  const protoCost = prototypeCost(state);
  if (prototype && state.company.money < protoCost) return 'not_enough_money';
  p.features = unique;
  p.featureTrouble = defs.filter((f) => hashUnit(state.seed, p.id, f.id) < effectiveRisk(state, f)).map((f) => f.id);
  // 0.34.0 (D-098): features have to be integrated with each other (work and bugs grow with how many there are).
  const integ = integrationFactor(defs.length, state);
  p.requiredPoints = Math.round(p.requiredPoints + base(p) * defs.reduce((a, f) => a + f.work * techFeatureWork(state, f.id), 0) * integ + (prototype ? base(p) * FEATURE_CFG.prototypeWork : 0));
  const complexity = defs.reduce((a, f) => a + f.complexity, 0) * integ;
  if (complexity > 0) p.bugRateMods.push({ factor: 1 + complexity * (1 - Math.min(0.8, techEffect(state, 'featureBugs'))), causeId }); // 0.30.0: optimisation tools
  if (prototype) {
    p.prototype = true;
    book(state, 'budgets', -protoCost);
    p.spent += FEATURE_CFG.prototypeCost;
  }
  return null;
}

/** What a prototype costs now (research makes it cheaper). */
export function prototypeCost(state: GameState): number {
  return Math.round(FEATURE_CFG.prototypeCost * (1 - Math.min(0.8, techEffect(state, 'prototypeCost'))));
}

/** Called every working hour: a prototype with no problems validates the idea when the concept ends. */
export function featuresTick(state: GameState, p: Project, emit: EventSink): void {
  if (!p.prototype || p.prototypeDone || p.phase === 'concept') return;
  const open = (p.featureTrouble ?? []).filter((id) => !(p.featureDropped ?? []).includes(id));
  if (open.length) return; // the prototype_result moment handles it
  p.prototypeDone = true;
  p.prototypeValidated = true;
  // The demo convinces (block 3: prototype ↔ confidence): a little more interest.
  p.hype += FEATURE_CFG.validatedHype;
  record(state, { kind: 'decision', text: { key: 'ledger.prototype.validated', params: { project: p.name } }, causes: [], tone: 1, projectId: p.id });
  emit({ type: 'prototype_validated', projectId: p.id, severity: 'info' });
}

/** Troubled features not yet dealt with. */
export function openTrouble(p: Project): string[] {
  const done = new Set([...(p.featureDropped ?? []), ...(p.featureResolved ?? []), ...(p.featureIgnored ?? [])]);
  return (p.featureTrouble ?? []).filter((id) => !done.has(id));
}

export function fixTrouble(p: Project, early: boolean): void {
  for (const id of openTrouble(p)) {
    p.requiredPoints = Math.round(p.requiredPoints + base(p) * getFeature(id)!.work * (early ? FEATURE_CFG.fixEarly : FEATURE_CFG.fixLate));
    p.featureResolved = [...(p.featureResolved ?? []), id];
  }
}

export function cutTrouble(p: Project, early: boolean): void {
  for (const id of openTrouble(p)) {
    // Early: nothing built yet, the whole share goes away. Late: half was already spent.
    p.requiredPoints = Math.round(p.requiredPoints - base(p) * getFeature(id)!.work * (early ? 1 : 0.5));
    p.featureDropped = [...(p.featureDropped ?? []), id];
    if (!early) p.hype *= FEATURE_CFG.cutHype;
  }
}

export function ignoreTrouble(p: Project, causeId: string): void {
  for (const id of openTrouble(p)) p.featureIgnored = [...(p.featureIgnored ?? []), id];
  p.bugRateMods.push({ factor: FEATURE_CFG.troubleBugs, causeId });
}

/**
 * Mid-production scope idea (F3.2 / D-058): the feature someone would add now,
 * if any. A free slot, unlocked, not already in the plan; the best fit for the
 * topic — or, when the topic is trending, one that reaches more players.
 */
export function scopeCandidate(state: GameState, p: Project, trending: boolean): FeatureDef | null {
  if (activeFeatures(p).length + (p.featureDropped ?? []).length >= (FEATURE_SLOTS[p.size] ?? 2)) return null;
  const taken = new Set([...(p.features ?? []), ...(p.featureDropped ?? [])]);
  const value = (f: FeatureDef) => f.appeal * fitScale(f.fit[p.topicId] ?? 0) + (trending ? f.reach * 2 : 0);
  const options = FEATURES.filter((f) => !taken.has(f.id) && !featureLock(state, f, p.size) && ((f.fit[p.topicId] ?? 0) >= 0.5 || (trending && f.reach >= 0.15)));
  return options.sort((a, b) => value(b) - value(a) || (a.id < b.id ? -1 : 1))[0] ?? null;
}

/** Work a feature adds if it is added now, mid-production (late changes cost more than planned ones). */
export function lateFeaturePoints(state: GameState, p: Project, f: FeatureDef): number {
  return base(p) * f.work * FEATURE_CFG.lateWork * integrationFactor((p.features ?? []).length + 1, state);
}

/** Adds a feature during production: late changes cost more work than planned ones. */
export function addFeatureLate(state: GameState, p: Project, f: FeatureDef, causeId: string): void {
  p.requiredPoints = Math.round(p.requiredPoints + lateFeaturePoints(state, p, f));
  p.features = [...(p.features ?? []), f.id];
  if (f.complexity > 0) p.bugRateMods.push({ factor: 1 + f.complexity * integrationFactor((p.features ?? []).length, state), causeId });
  // Its hidden risk is the same as if it had been planned (deterministic).
  if (hashUnit(state.seed, p.id, f.id) < effectiveRisk(state, f)) p.featureTrouble = [...(p.featureTrouble ?? []), f.id];
}

/** Hidden risk as this team faces it: an experienced programmer sees problems coming (block 3, D-061). */
export function effectiveRisk(state: GameState, f: FeatureDef): number {
  const best = Math.max(...state.empirians.map((e) => e.skills.tech));
  // 0.30.0 (D-091): the studio's own tools make some features less of a gamble.
  return f.risk * (1 - Math.min(FEATURE_CFG.maxRiskCut, Math.max(0, best - 5) * FEATURE_CFG.riskPerSkill)) * techFeatureRisk(state, f.id);
}
