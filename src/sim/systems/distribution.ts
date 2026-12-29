import { leavesReserve } from './funds';
import { noteWeekRevenue } from './salesBoard';
import { SIM_CONFIG } from '../config';
import type { GameState, Project } from '../model/state';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import { book } from './finance';
import { hashUnit } from './features';
import { unlocked } from './progress';
import { remember } from './story';
import { netShare } from './platforms';

/**
 * 0.38.0 (D-113): taking a game to other territories. A game of the studio's
 * own that is doing well gets an offer from a distributor to take it to one of
 * three fictional territories (each with its size and its tastes):
 * - **With the distributor:** an advance (paid back from the studio's part of
 *   the sales there; kept if they never cover it), the distributor's share of
 *   those sales, its promotion, a duration, and an expectation — if the game
 *   sells less than that, the distributor drops it early.
 * - **On its own:** the studio pays the localisation and a campaign up front,
 *   keeps every euro, but reaches fewer players.
 * Only games whose sales rights are the studio's (no publisher deal, not made
 * to order). Measured with careers.ts (DT / DS): neither choice always wins.
 */
const K = () => SIM_CONFIG.distribution;

export interface TerritoryRun {
  mode: 'partner' | 'self';
  partnerId?: string;
  share: number;
  advance: number;
  /** The studio's part of the sales that went to pay back the advance. */
  recouped: number;
  startDay: number;
  untilDay: number;
  /** Gross sales there, and what the studio got from them (net of the advance). */
  gross: number;
  earned: number;
  /** The distributor dropped it early (sales below its expectation). */
  dropped?: boolean;
  /** Still being adapted (its launch there starts when the team finishes). */
  pending?: boolean;
  /** Weeks it runs once launched. */
  weeks?: number;
  /** How the territory took the game (× its sales there), known once it is out: steady where the genre is loved. */
  reception?: number;
  cost?: number;
}
export interface DistributionOffer {
  id: string;
  projectId: string;
  territory: string;
  partnerId: string;
  share: number;
  advance: number;
  days: number;
  /** Gross sales the distributor expects there in its first weeks (below that, it drops the game). */
  expect: number;
  /** What going alone costs (localisation and a campaign). */
  selfCost: number;
  /** The studio's rough estimate of the gross sales there (shown to compare). */
  estimate: number;
  expires: number;
}

export function distributionOpen(s: GameState): boolean {
  return unlocked(s, 'distribution');
}

/** Sales rights are the studio's: no publisher, not made to order (or rights bought back). */
export function ownsSales(p: Project): boolean {
  return !p.deal && !(p.commission && !p.commission.rightsBack);
}

/** How much a territory likes this game (its size × its taste for the genre). */
export function territoryReach(territory: string, topicId: string): number {
  const t = K().territories[territory]!;
  return t.size * (t.loves.includes(topicId) ? K().lovedTopic : 1);
}

/**
 * Abroad the game has its own launch: its week k there sells like week k did
 * at home (known weeks as they were; later ones following the usual decay and
 * long tail), scaled by the territory's reach.
 */
export function homeUnits(p: Project, k: number): number {
  const r = p.result!;
  const ws = r.weeklySales;
  const M = SIM_CONFIG.market;
  if (k < ws.length) return ws[k]!;
  if (k < M.salesWeeks) return (ws.at(-1) ?? 0) * Math.pow(M.weeklySalesDecay, k - ws.length + 1);
  return (ws[0] ?? 0) * M.tailShare * Math.pow(M.tailDecay, k - M.salesWeeks);
}
export function abroadGross(p: Project, territory: string, k: number, self: boolean): number {
  return homeUnits(p, k) * p.result!.price * 0.7 * netShare(p) * territoryReach(territory, p.topicId) * (self ? K().selfReach : 1);
}

/** The studio's estimate of a territory's gross sales for this game over a stretch of weeks (with a distributor's promotion). */
export function territoryEstimate(p: Project, territory: string, weeks: number = K().projectionWeeks): number {
  let g = 0;
  for (let k = 0; k < weeks; k++) g += abroadGross(p, territory, k, false);
  return Math.round(g);
}

/** Daily: offers expire; a game doing well in its launch weeks gets one offer (the territory that fits it best and is still free). */
export function distributionDay(s: GameState, emit: EventSink): void {
  if (!distributionOpen(s)) return;
  const d = (s.company.distribution ??= { offers: [] });
  d.offers = d.offers.filter((o) => o.expires > s.day);
  if (d.offers.length >= K().maxOffers) return;
  for (const p of s.projects) {
    const r = p.result;
    if (!r || r.distOffered || !ownsSales(p)) continue;
    if (r.weeklySales.length < K().afterWeeks) continue;
    r.distOffered = true; // one look per game, whatever the answer
    // Only a game that is doing well, while it is still in its launch weeks (an old game is old news abroad too).
    if (r.averageScore < K().minScore || r.weeklySales.length >= SIM_CONFIG.market.salesWeeks || r.salesEnded) continue;
    const free = Object.keys(K().territories).filter((t) => !r.territories?.[t]);
    const best = free.sort((a, b) => territoryReach(b, p.topicId) - territoryReach(a, p.topicId) || a.localeCompare(b))[0];
    if (!best) continue;
    const partners = Object.keys(K().partners);
    const partnerId = partners[Math.floor(hashUnit(s.seed, p.id, 'distributor') * partners.length)]!;
    const P = K().partners[partnerId]!;
    const estimate = territoryEstimate(p, best, P.weeks);
    if (estimate < K().minEstimate) continue;
    d.offers.push({
      // The id is not drawn from the shared counter: an offer the player ignores changes nothing else.
      id: `D-${p.id}`, projectId: p.id, territory: best, partnerId,
      share: P.share, advance: Math.round((estimate * (1 - P.share) * P.advance) / 500) * 500,
      days: P.weeks * 7, expect: Math.round((estimate * K().expectShare) / 500) * 500,
      selfCost: Math.max(K().selfFloor, Math.round((estimate * K().selfCost) / 500) * 500),
      estimate, expires: s.day + K().expireDays,
    });
    emit({ type: 'distribution', kind: 'offer', projectId: p.id, severity: 'important' });
    return;
  }
}

/** Work points to adapt a game for a territory: the distributor does the translation, so less with it. */
export function localizeWork(p: Project, mode: 'partner' | 'self'): number {
  return Math.round((SIM_CONFIG.work.requiredPoints[p.size] ?? 220) * (mode === 'partner' ? K().partnerWork : K().selfWork));
}

/** True while a distributor holds this game's rights abroad (no editions or ports of the studio's own meanwhile). */
export function distributorHolds(s: GameState, p: Project): boolean {
  return Object.values(p.result?.territories ?? {}).some((r) => r.mode === 'partner' && !r.dropped && (r.pending || s.day < r.untilDay));
}

/**
 * Accept an offer: with the distributor (advance now) or alone (pay the costs
 * now). Either way the team adapts the game first (a job, like a port): the
 * launch there starts when it is done.
 */
export function distribute(s: GameState, offerId: string, mode: 'partner' | 'self', emit: EventSink, busy: string | null = null): string | null {
  const d = s.company.distribution;
  const o = d?.offers.find((x) => x.id === offerId);
  if (!d || !o) return 'offer_gone';
  const p = s.projects.find((q) => q.id === o.projectId);
  if (!p?.result || !ownsSales(p)) return 'offer_gone';
  if (busy) return busy;
  if (mode === 'self' && s.company.money < o.selfCost) return 'not_enough_money';
  if (mode === 'self' && !leavesReserve(s, o.selfCost)) return 'no_reserve'; // D-137
  d.offers = d.offers.filter((x) => x.id !== offerId);
  const weeks = mode === 'partner' ? Math.round(o.days / 7) : K().selfWeeks;
  const run: TerritoryRun = mode === 'partner'
    ? { mode, partnerId: o.partnerId, share: o.share, advance: o.advance, recouped: 0, startDay: s.day, untilDay: s.day, gross: 0, earned: 0, pending: true, weeks }
    : { mode, share: 0, advance: 0, recouped: 0, startDay: s.day, untilDay: s.day, gross: 0, earned: 0, cost: o.selfCost, pending: true, weeks };
  (p.result.territories ??= {})[o.territory] = run;
  const causeId = record(s, { kind: 'decision', text: { key: 'ledger.dist.localizing', params: { project: p.name, territory: o.territory } }, causes: [], tone: 0, projectId: p.id });
  s.support = { projectId: p.id, kind: 'localize', territory: o.territory, work: localizeWork(p, mode), done: 0, startDay: s.day, causeId };
  if (mode === 'partner') book(s, 'distribution', o.advance);
  else book(s, 'distribution', -o.selfCost);
  record(s, { kind: 'deal', text: { key: mode === 'partner' ? 'ledger.dist.partner' : 'ledger.dist.self', params: { partner: o.partnerId, project: p.name, territory: o.territory, advance: o.advance, share: Math.round(o.share * 100), cost: o.selfCost } }, causes: [], tone: 0, projectId: p.id });
  if (!(s.projects.some((q) => q !== p && q.result?.territories))) remember(s, 'distribution:first', 'decision', { key: 'memory.dist.first', params: { project: p.name, territory: o.territory } }, { tone: 1, projectId: p.id }, emit);
  return null;
}

export function declineDistribution(s: GameState, offerId: string): string | null {
  const d = s.company.distribution;
  if (!d?.offers.some((o) => o.id === offerId)) return 'offer_gone';
  d.offers = d.offers.filter((o) => o.id !== offerId);
  return null;
}

/** The team finished adapting the game: its launch in that territory starts today. */
export function localized(s: GameState, p: Project, territory: string, emit: EventSink): void {
  const run = p.result?.territories?.[territory];
  if (!run) return;
  delete run.pending;
  run.startDay = s.day;
  const h = hashUnit(s.seed, `${p.id}-${territory}`, 'reception');
  const loved = K().territories[territory]!.loves.includes(p.topicId);
  run.reception = Math.round((loved ? K().lovedReception[0] + h * (K().lovedReception[1] - K().lovedReception[0]) : K().reception[0] + h * (K().reception[1] - K().reception[0])) * 100) / 100;
  run.untilDay = s.day + (run.weeks ?? K().selfWeeks) * 7;
  const text = { key: run.reception! >= 1.15 ? 'ledger.dist.launched_well' : run.reception! < 0.75 ? 'ledger.dist.launched_cold' : 'ledger.dist.launched', params: { project: p.name, territory } };
  record(s, { kind: 'consequence', text, causes: [], tone: 1, projectId: p.id });
  emit({ type: 'distribution', kind: 'launched', projectId: p.id, severity: 'important' });
}

/** Weekly, for every game sold abroad: its week there. Returns the studio's money from abroad this week (already booked). */
export function territoriesWeek(s: GameState, p: Project, emit: EventSink): number {
  const runs = p.result?.territories;
  if (!runs) return 0;
  let total = 0;
  for (const [id, run] of Object.entries(runs)) {
    if (run.pending || s.day >= run.untilDay || run.dropped) continue;
    const k = Math.floor((s.day - run.startDay) / 7);
    const noise = 0.85 + 0.3 * hashUnit(s.seed, `${p.id}-${id}`, `w${k}`);
    const gross = Math.round(abroadGross(p, id, k, run.mode === 'self') * noise * (run.reception ?? 1) * 100) / 100;
    run.gross = Math.round((run.gross + gross) * 100) / 100;
    let mine = gross * (1 - run.share);
    if (run.recouped < run.advance) {
      const back = Math.min(mine, run.advance - run.recouped);
      run.recouped = Math.round((run.recouped + back) * 100) / 100;
      mine -= back;
    }
    mine = Math.round(mine * 100) / 100;
    if (mine > 0) { book(s, 'distribution', mine); if (p.result) noteWeekRevenue(s, p.result, mine); run.earned = Math.round((run.earned + mine) * 100) / 100; total += mine; }
    // The distributor's expectation: checked once, after its first weeks there.
    const offerExpect = run.mode === 'partner' ? territoryExpectation(run) : 0;
    if (run.mode === 'partner' && !run.dropped && s.day - run.startDay >= K().checkWeeks * 7 && s.day - run.startDay < K().checkWeeks * 7 + 7 && run.gross < offerExpect) {
      run.dropped = true;
      record(s, { kind: 'deal', text: { key: 'ledger.dist.dropped', params: { partner: run.partnerId!, project: p.name, territory: id } }, causes: [], tone: -1, projectId: p.id });
      emit({ type: 'distribution', kind: 'dropped', projectId: p.id, severity: 'info' });
    }
  }
  return total;
}

/** The gross the distributor wanted to see in its first weeks: the advance it paid, scaled to that stretch. */
export function territoryExpectation(run: TerritoryRun): number {
  return run.advance > 0 ? Math.round(run.advance / (1 - run.share) * K().expectOfAdvance) : 0;
}
