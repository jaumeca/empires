import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { newId, record } from '../core/ledger';
import type { Empirian, GameState, PendingDecision, Project, TextRef } from '../model/state';
import { book } from './finance';
import { productionProgress } from './project';
import { techUnlock } from './research';
import { unlocked } from './progress';
import { remember } from './story';
import { addNews } from './world';
import { atLeast } from '../../content/officeSizes';

/**
 * 0.36.0 (D-105): superproductions — the studio bets big. A large game with a
 * real budget (the money buys quality here, with diminishing returns), a big
 * team, up to a year of work and the whole industry watching:
 * - needs the superproduction tool (production branch), the headquarters and 8 people;
 * - the budget raises the ceiling (log scale) and the game reaches many more players;
 * - the public expects more; a crossroads halfway asks how to spend the last stretch;
 * - the verdict is memorable either way: a landmark (Daily, memory, reputation)
 *   or a public letdown (fewer sales, reputation lost).
 */
const S = () => SIM_CONFIG.superprod;
const k = (key: string, params?: TextRef['params']): TextRef => (params ? { key, params } : { key });

/** Why this studio can't make a superproduction now (null = it can). */
export function superBlock(s: GameState, budget: number, days: number): string | null {
  if (!techUnlock(s, 'superproduction')) return 'locked';
  // B5 (D-208): the top of the ladder, presented in year 5 (a studio that already made one keeps it).
  if (!unlocked(s, 'superproduction') && !s.projects.some((p) => !!p.big?.super)) return 'super_year';
  if (!atLeast(s.office.size, 'hq')) return 'super_office'; // the headquarters or the studio's own building (D-132)
  if (s.empirians.length < S().minTeam) return 'super_team';
  if (budget < S().minBudget || budget > S().maxBudget) return 'super_budget';
  if (days > S().maxDays) return 'invalid_duration';
  return null;
}

/** The quality the money buys: grows with the budget, ever more slowly. */
export function superCeiling(budget: number): number {
  const b = Math.max(S().minBudget, Math.min(S().maxBudget, budget));
  return S().ceilingBase + S().ceilingPerDecade * Math.log10(b / S().minBudget);
}

/** At the start: more work, more quality from the money, the world watches. */
export function startSuper(s: GameState, p: Project, emit: EventSink): void {
  p.big = { ...(p.big ?? { visuals: 'standard', qa: false, campaign: 0 }), super: true };
  const id = record(s, { kind: 'decision', text: k('ledger.super.start', { project: p.name, budget: p.budget }), causes: [], tone: 0, projectId: p.id });
  p.requiredPoints = Math.round(p.requiredPoints * S().work);
  p.ceilingMods.push({ amount: superCeiling(p.budget), causeId: id });
  p.bugRateMods.push({ factor: S().bugs, causeId: id });
  p.hype += S().hype;
  addNews(s, 'super_announced', { project: p.name, company: s.company.name }, 'major', emit);
}

export function isSuper(p: Project): boolean {
  return !!p.big?.super;
}

/** Players it reaches (multiplier on a large game's audience) and the price they accept. */
export function superReach(p: Project): number {
  return isSuper(p) ? S().audience : 1;
}
export function superPriceBonus(p: Project): number {
  return isSuper(p) ? S().priceBonus : 0;
}

/**
 * What the public expects: a big production's bar plus more — and at least
 * clearly better than the studio's own recent games (its fame raises the bar).
 */
export function superBar(base: number, p: Project, s?: GameState): number {
  const recent = s ? s.projects.filter((q) => q.result && q.id !== p.id && !q.big?.super).slice(-S().recentGames).map((q) => q.result!.averageScore) : [];
  const own = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length + S().aboveOwn : 0;
  return Math.max(base + S().bar, own) + (p.big?.barMod ?? 0);
}

// ------------------------------------------------------------ the crossroads
/** Halfway through production, the studio decides how to spend the last stretch. */
export function maybeOfferCrossroads(s: GameState, p: Project, founder: Empirian, emit: EventSink): void {
  if (!isSuper(p) || p.big!.crossroads || s.pendingDecision || p.phase !== 'production') return;
  if (productionProgress(p) < S().crossroadsAt) return;
  p.big!.crossroads = true;
  const C = S().crossroads;
  const d: PendingDecision = {
    id: newId(s, 'D'),
    kind: 'super_crossroads',
    projectId: p.id,
    speakerId: founder.id,
    text: k('decision.super_crossroads.text', { project: p.name }),
    options: [
      { id: 'polish', label: k('decision.super_crossroads.polish', { days: C.polishDays }), hints: [k('hint.quality_up_some'), k('hint.plus_days', { days: C.polishDays }), k('hint.cost_salaries')] },
      { id: 'cut', label: k('decision.super_crossroads.cut'), hints: [k('hint.less_work'), k('hint.quality_down')] },
      { id: 'hype', label: k('decision.super_crossroads.hype', { cost: C.hypeCost }), hints: [k('hint.more_interest'), k('hint.higher_bar')] },
      { id: 'hold', label: k('decision.super_crossroads.hold'), hints: [k('hint.no_changes')] },
    ],
    createdTick: s.tick,
  };
  s.pendingDecision = d;
  founder.activity = 'raising_hand';
  emit({ type: 'decision_requested', decisionId: d.id, severity: 'decisive' });
}

export function resolveCrossroads(s: GameState, p: Project, optionId: string): void {
  const C = S().crossroads;
  const id = record(s, { kind: 'decision', text: k(`ledger.super.${optionId}`, { project: p.name, days: C.polishDays, cost: C.hypeCost }), causes: [], tone: 0, projectId: p.id });
  if (optionId === 'polish') {
    p.deadlineDay += C.polishDays;
    p.ceilingMods.push({ amount: C.polishCeiling, causeId: id });
  } else if (optionId === 'cut') {
    p.requiredPoints = Math.round(p.requiredPoints * C.cutWork);
    p.ceilingMods.push({ amount: -C.cutCeiling, causeId: id });
  } else if (optionId === 'hype') {
    const cost = Math.min(C.hypeCost, Math.max(0, s.company.money));
    book(s, 'marketing', -cost);
    p.hype += C.hype * (cost / C.hypeCost);
    p.big!.barMod = (p.big!.barMod ?? 0) + C.hypeBar;
  }
}

// ------------------------------------------------------------ the verdict
/** A landmark or a letdown — never forgotten. Called from the big production's verdict. */
export function superVerdict(s: GameState, p: Project, bar: number, emit?: EventSink): void {
  const score = p.result!.averageScore;
  const verdict = score >= S().phenomenonAt ? 'landmark' : score < bar ? 'letdown' : 'solid';
  const params = { project: p.name, bar: Math.round(bar * 10) / 10, score };
  const tone = verdict === 'landmark' ? 1 : verdict === 'letdown' ? -1 : 0;
  if (verdict !== 'solid') {
    p.result!.salesBoost = { factor: verdict === 'landmark' ? S().landmarkSales : S().letdownSales, untilDay: s.day + S().verdictDays };
    s.company.reputation = Math.max(0, Math.min(100, s.company.reputation + (verdict === 'landmark' ? S().landmarkRep : -S().letdownRep)));
  }
  record(s, { kind: 'consequence', text: k(`ledger.super.${verdict}`, params), causes: [], tone, projectId: p.id });
  remember(s, `super:${p.id}`, verdict === 'landmark' ? 'legacy' : verdict === 'letdown' ? 'decision' : 'record', k(`memory.super.${verdict}`, params), { tone, projectId: p.id, empirianIds: s.empirians.map((e) => e.id) }, emit);
  if (emit) addNews(s, verdict === 'landmark' ? 'super_landmark' : verdict === 'letdown' ? 'super_letdown' : 'super_solid', { project: p.name, company: s.company.name, score }, verdict === 'solid' ? 'minor' : 'major', emit);
}
