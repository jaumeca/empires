import { book } from './finance';
import { marketingKnowFactor } from './knowhow';
import { SIM_CONFIG } from '../config';
import { record } from '../core/ledger';
import type { GameState, Project } from '../model/state';
import { techUnlock } from './research';

/**
 * Big productions (0.26.0, D-080): what makes a large game more than a medium
 * one with bigger numbers. Chosen when planning (large games only):
 * - **Visual quality:** high → a higher ceiling for more work.
 * - **Specialised QA:** external testers (paid at the start) → fewer bugs made.
 * - **Launch campaign:** none / modest / big → interest at the start, but the
 *   public expects more (systems/ambition.ts: bigExpectation, the verdict).
 * Coordination of a big team and the founder's management live in ambition.ts.
 */
const B = () => SIM_CONFIG.big;

export function startBig(s: GameState, p: Project, plan: NonNullable<Project['big']>): void {
  p.big = plan;
  const id = record(s, { kind: 'decision', text: { key: 'ledger.big.plan', params: { project: p.name, visuals: plan.visuals, qa: plan.qa ? 1 : 0, campaign: plan.campaign } }, causes: [], tone: 0, projectId: p.id });
  if (plan.visuals !== 'standard') applyVisuals(s, p, plan.visuals, id);
  if (plan.qa) {
    book(s, 'budgets', -B().qaCost);
    p.bugRateMods.push({ factor: B().qaBugs, causeId: id });
  }
  const campaign = B().campaignCost[plan.campaign] ?? 0;
  if (campaign) {
    book(s, 'marketing', -campaign);
    const C = SIM_CONFIG;
    p.hype += (campaign * C.market.hypePerMarketingMoney * marketingKnowFactor(s)) /* EC (D-197): marketing know-how */ / (1 + p.hype / C.market.hypeSaturation);
  }
}

/** Money a plan costs up front (besides the budget). */
export function bigPlanCost(plan: NonNullable<Project['big']> | undefined): number {
  if (!plan) return 0;
  return (plan.qa ? B().qaCost : 0) + (B().campaignCost[plan.campaign] ?? 0);
}

// ------------------------------------------------- 0.36.0 (D-102): looks and soundtracks from research
const T = () => SIM_CONFIG.tree;

/** Why this look can't be chosen for a game of this size (null = it can). */
export function visualsBlock(s: GameState, size: string, v: 'standard' | 'high' | 'showcase' | undefined): string | null {
  if (!v || v === 'standard') return null;
  if (size === 'small') return 'visuals_size';
  if (v === 'showcase') return techUnlock(s, 'visuals_showcase') ? null : 'locked';
  // "High" is part of a big production's plan; a medium game needs the shader lab.
  return size === 'large' || techUnlock(s, 'visuals_medium') ? null : 'locked';
}

/** High visuals: a higher ceiling for more work. Showcase: much more of both (and console players notice). */
export function applyVisuals(s: GameState, p: Project, v: 'high' | 'showcase', causeId?: string): void {
  const id = causeId ?? record(s, { kind: 'decision', text: { key: `ledger.visuals.${v}`, params: { project: p.name } }, causes: [], tone: 0, projectId: p.id });
  const ceil = v === 'showcase' ? T().showcaseCeiling : B().visualsCeiling;
  const work = v === 'showcase' ? T().showcaseWork : B().visualsWork;
  p.ceilingMods.push({ amount: ceil, causeId: id });
  p.requiredPoints = Math.round(p.requiredPoints * (1 + work));
  if (p.size !== 'large') p.visuals = v;
}

/** The look a game has (whatever its size). */
export function visualsOf(p: Project): 'standard' | 'high' | 'showcase' {
  return p.big?.visuals ?? p.visuals ?? 'standard';
}

export function soundtrackCost(size: string): number {
  return T().soundtrackCost[size] ?? 0;
}

/** Its own soundtrack: paid now; a little more polish; fans remember it (community.ts). */
export function startSoundtrack(s: GameState, p: Project): void {
  book(s, 'budgets', -soundtrackCost(p.size));
  p.soundtrack = true;
  const id = record(s, { kind: 'decision', text: { key: 'ledger.soundtrack', params: { project: p.name } }, causes: [], tone: 0, projectId: p.id });
  p.ceilingMods.push({ amount: T().soundtrackCeiling, causeId: id });
}
