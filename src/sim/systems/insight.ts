import type { DecisionLore, GameState, PendingDecision, TextRef } from '../model/state';
export type { DecisionLore };

/**
 * X3 (D-241): decisions are learned by living them.
 *
 * Every option keeps its full, honest hints in the simulation (`DecisionOption.hints`). What the player is shown
 * depends on what the studio has lived:
 * - **The price is always in sight**: what an option costs (days, money, extra work, the date) is a fact of the plan.
 * - **The outcome is discovered**: what it brings (quality, bugs, interest, sales, the team, reputation, the next game)
 *   is hidden the first time a kind of decision comes up; the next times a vague «it may touch…» appears, and the
 *   options the studio has already tried show one concrete effect, two with more experience. Never all of them:
 *   an option with several effects always keeps one to itself, so there is never an automatic «right answer».
 * - **Memory**: the last time it came up, what was chosen and in which game (its genre and, once out, its score).
 *   Outcomes may depend on the genre, the size, the budget or the phase (see tradeoffs.ts): the memory says where.
 *
 * Knowledge lives in `company.lore` (plain data, saved; v22 seeds it from the games' history). A new kind of decision
 * or a new hint needs nothing here: an unknown hint key counts as a fact (shown), a new kind starts unknown.
 */

export type LoreCategory = 'quality' | 'bugs' | 'hype' | 'sales' | 'team' | 'reputation' | 'future' | 'risk';

/** Lore is kept per kind; a trade-off (G4) per trade-off, since each pairs different things. */
export function loreKey(d: Pick<PendingDecision, 'kind' | 'context'>): string {
  const x = d.context?.tradeoff;
  return x !== undefined ? `${d.kind}:${x}` : d.kind;
}

/** Hints that state what an option costs or does to the plan: always shown. */
const FACTS = new Set([
  'cost_delay', 'cost_salaries', 'cost_up', 'cost_up2', 'costs_money', 'date_moves', 'deal_late', 'expo_launch', 'idea_for_later',
  'keeps_feature', 'lose_1_day_them', 'lose_2_days', 'lose_3_days', 'more_days', 'more_pay', 'more_work', 'no_changes', 'no_delay',
  'no_more_costs', 'on_time', 'plus_days', 'plus_week', 'publish_when_ready', 'studio_busy', 'takes_time', 'tight_crunch', 'work_up',
  'work_up_small', 'work_down', 'less_work', 'progress_up', 'progress_down', 'release_before_rival',
  'cr.up', 'cr.down', 'cr.sooner', 'cr.later', 'cr.a_bit', 'cr.more_work', 'cr.uncertain',
]);

/** What an effect hint is about (for the vague «it may touch…»). Unknown keys are facts (null). */
export function hintCategory(key: string): LoreCategory | null {
  const h = key.startsWith('hint.') ? key.slice(5) : key;
  if (FACTS.has(h)) return null;
  if (/^(bugs_exposed|hidden_bugs|bugs_|complexity_bugs|debt_)/.test(h)) return 'bugs';
  if (/^(quality_|higher_bar|more_polish|much_more_polish|incomplete_reviews|less_appeal|bit_of_both|cr\.matters)/.test(h)) return 'quality';
  if (/^(interest_|more_interest|community_|reach_|rival_crowds)/.test(h)) return 'hype';
  if (/^sales_/.test(h)) return 'sales';
  if (/^(energy_|morale_|skill_)/.test(h)) return 'team';
  if (/^reputation_/.test(h)) return 'reputation';
  if (/^(next_project_|see_trends)/.test(h)) return 'future';
  if (/^(risky|little_risk)/.test(h)) return 'risk';
  return null;
}

export interface OptionInsight {
  id: string;
  /** Always shown: costs and plan changes. */
  facts: TextRef[];
  /** Effects the studio has learned (a subset, never all of several). */
  known: TextRef[];
  /** Categories of the effects still unknown (shown without direction from the second time on). */
  vague: LoreCategory[];
  /** Times the studio chose it. */
  tried: number;
}

export interface DecisionInsight {
  /** 0: never lived · 1: seen (vague) · 2: experienced (more concrete). */
  level: 0 | 1 | 2;
  seen: number;
  options: OptionInsight[];
  last?: DecisionLore['last'];
}

export const INSIGHT = {
  /** From this many answers on, options already tried may show two effects. */
  experienced: 3,
} as const;

export function loreOf(state: GameState, d: Pick<PendingDecision, 'kind' | 'context'>): DecisionLore | undefined {
  return state.company.lore?.[loreKey(d)];
}

/** What the player is told about a decision, from what the studio has lived. Pure. */
export function decisionInsight(state: GameState, d: PendingDecision): DecisionInsight {
  const lore = loreOf(state, d);
  const seen = lore?.n ?? 0;
  const level: 0 | 1 | 2 = seen === 0 ? 0 : seen < INSIGHT.experienced ? 1 : 2;
  const options = d.options.map((o): OptionInsight => {
    const facts: TextRef[] = [];
    const effects: TextRef[] = [];
    for (const h of o.hints) (hintCategory(h.key) ? effects : facts).push(h);
    const tried = lore?.tried[o.id] ?? 0;
    // Tried once: one effect; tried twice or an experienced studio: two. Never every one of several.
    const cap = tried === 0 ? 0 : tried >= 2 || level === 2 ? 2 : 1;
    const shown = effects.length === 0 ? 0 : Math.min(cap, Math.max(1, effects.length - 1));
    const known = effects.slice(0, shown);
    const vague = level === 0 ? [] : [...new Set(effects.slice(shown).map((h) => hintCategory(h.key)!))];
    return { id: o.id, facts, known, vague, tried };
  });
  return { level, seen, options, ...(lore?.last ? { last: lore.last } : {}) };
}

/** The studio lived this decision: remember the answer (called when it is resolved). */
export function noteDecision(state: GameState, d: PendingDecision, optionId: string): void {
  const lore = (state.company.lore ??= {});
  const key = loreKey(d);
  const l = (lore[key] ??= { n: 0, tried: {} });
  l.n += 1;
  l.tried[optionId] = (l.tried[optionId] ?? 0) + 1;
  const pid = d.projectId ?? (d.context?.projectId !== undefined ? String(d.context.projectId) : state.activeProjectId ?? undefined);
  const p = pid ? state.projects.find((x) => x.id === pid) : undefined;
  l.last = { option: optionId, day: state.day, ...(p ? { projectId: p.id, topicId: p.topicId } : {}) };
}

/** v22: what an older studio has already lived, from its games' decisions («kind:option»). Trade-offs start fresh. */
export function seedLore(projects: { id: string; topicId: string; decisionsTaken?: string[]; result?: { releasedDay: number } | null; startDay?: number }[]): Record<string, DecisionLore> {
  const lore: Record<string, DecisionLore> = {};
  for (const p of projects) {
    for (const entry of p.decisionsTaken ?? []) {
      const i = entry.indexOf(':');
      if (i <= 0) continue;
      const kind = entry.slice(0, i), option = entry.slice(i + 1);
      if (kind === 'focus_split' || kind === 'final_stretch') continue;
      const l = (lore[kind] ??= { n: 0, tried: {} });
      l.n += 1;
      l.tried[option] = (l.tried[option] ?? 0) + 1;
      l.last = { option, projectId: p.id, topicId: p.topicId, day: p.result?.releasedDay ?? p.startDay ?? 0 };
    }
  }
  return lore;
}
