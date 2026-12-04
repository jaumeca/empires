import { book } from './finance';
import { SIM_CONFIG } from '../config';
import { record } from '../core/ledger';
import type { GameState, Project } from '../model/state';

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
  if (plan.visuals === 'high') {
    p.ceilingMods.push({ amount: B().visualsCeiling, causeId: id });
    p.requiredPoints = Math.round(p.requiredPoints * (1 + B().visualsWork));
  }
  if (plan.qa) {
    book(s, 'budgets', -B().qaCost);
    p.bugRateMods.push({ factor: B().qaBugs, causeId: id });
  }
  const campaign = B().campaignCost[plan.campaign] ?? 0;
  if (campaign) {
    book(s, 'marketing', -campaign);
    const C = SIM_CONFIG;
    p.hype += (campaign * C.market.hypePerMarketingMoney) / (1 + p.hype / C.market.hypeSaturation);
  }
}

/** Money a plan costs up front (besides the budget). */
export function bigPlanCost(plan: NonNullable<Project['big']> | undefined): number {
  if (!plan) return 0;
  return (plan.qa ? B().qaCost : 0) + (B().campaignCost[plan.campaign] ?? 0);
}
