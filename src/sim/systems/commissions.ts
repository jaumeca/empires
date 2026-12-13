import { SIM_CONFIG } from '../config';
import type { GameState, Project, ProjectSize } from '../model/state';
import type { EventSink } from '../core/events';
import { newId, record } from '../core/ledger';
import { book } from './finance';
import { hashUnit } from './features';
import { unlocked } from './progress';
import { remember } from './story';
import { addNews } from './world';
import { expectedRevenue } from './deals';
import { openTopics } from './research';
import { TITLE_WORDS } from './industry';

/**
 * 0.38.0 (D-112): games made to order for a client (work for hire) and the
 * rights to them. A publisher commissions a game — genre, size, the score it
 * expects and a delivery date — and pays for its production. The studio is
 * paid part on signing, the rest on delivery (less if late) and a bonus if the
 * game reaches the agreed score. The game is the client's: its sales, its
 * sequels, its editions and ports. Years later the client may sell the rights
 * back, or commission the sequel of a game that did well.
 * A real trade-off, not free money:
 * - Safe money (no sales risk, no budget of its own), good when cash is short.
 * - It gives away the upside: a hit makes the client rich, not the studio.
 * - A late or weak delivery costs part of the fee, reputation and the client's trust.
 */
const K = () => SIM_CONFIG.commissions;
const SIZE_ORDER: Record<ProjectSize, number> = { small: 0, medium: 1, large: 2 };

export interface CommissionOffer {
  id: string;
  clientId: string;
  /** Working title, `a-b-1` (rival-game word pools); the UI turns it into the project's name. */
  title: string;
  topicId: string;
  size: ProjectSize;
  minScore: number;
  /** Days until delivery from the day it is accepted. */
  days: number;
  /** Production budget the client pays for (spent by the project). */
  budget: number;
  /** The studio's fee: on signing, and on delivery (before any lateness cut); bonus at the agreed score. */
  upfront: number;
  onDelivery: number;
  bonus: number;
  expires: number;
  /** The sequel of a commissioned game that did well (the client's saga). */
  sequelOf?: string;
}
export interface CommissionTerms {
  clientId: string;
  dueDay: number;
  upfront: number;
  onDelivery: number;
  bonus: number;
  minScore: number;
  /** Settled at release: what the studio got on delivery (fee after lateness + bonus). */
  paid?: number;
  lateDays?: number;
  /** The studio bought the rights back (sales, sequels and editions are its own again). */
  rightsBack?: boolean;
  /** A rights offer was already made (once per game). */
  rightsOffered?: boolean;
  /** The client already asked for this game's sequel (once). */
  sequelAsked?: boolean;
}
export interface RightsOffer { id: string; projectId: string; clientId: string; price: number; expires: number }
export interface BusinessState {
  offers: CommissionOffer[];
  nextOffer: number;
  rights: RightsOffer[];
  /** Per client: how much it trusts the studio (−10…10) and how many games it commissioned. */
  clients: Record<string, { trust: number; jobs: number }>;
  done: number;
}

export function businessOf(s: GameState): BusinessState {
  return (s.company.business ??= { offers: [], nextOffer: s.day + K().firstDelay, rights: [], clients: {}, done: 0 });
}

export function commissionsOpen(s: GameState): boolean {
  return unlocked(s, 'commissions');
}

/** True while someone else owns this game (sales, sequels, editions and ports are the client's). */
export function clientOwned(p: Project): boolean {
  return !!p.commission && !p.commission.rightsBack;
}

/** The studio's fee for a game of this size now: a share of what such a game of its would make, never below a floor. */
export function commissionFee(s: GameState, size: ProjectSize, clientId: string): number {
  const c = K().clients[clientId]!;
  const trust = businessOf(s).clients[clientId]?.trust ?? 0;
  const base = Math.max(K().feeFloor[size] ?? 0, expectedRevenue(s, size) * K().feeShare) * c.pay * (1 + trust * K().payPerTrust);
  return Math.round(base / 500) * 500;
}

function makeOffer(s: GameState, clientId: string, salt: string, sequelOf?: Project): CommissionOffer | null {
  const c = K().clients[clientId]!;
  const h = (k: string) => hashUnit(s.seed, `commission-${salt}`, k);
  const sizes = (['small', 'medium'] as ProjectSize[]).filter((z) => SIZE_ORDER[z] >= SIZE_ORDER[c.minSize]);
  const size = sequelOf ? sequelOf.size : sizes[Math.floor(h('size') * sizes.length)]!;
  const topics = openTopics(s).map((t) => t.id);
  const topicId = sequelOf ? sequelOf.topicId : topics[Math.floor(h('topic') * topics.length)]!;
  if (!topicId) return null;
  const fee = Math.round(commissionFee(s, size, clientId) * (sequelOf ? K().sequelPay : 1) / 500) * 500;
  const [d0, d1] = K().days[size]!;
  return {
    id: newId(s, 'W'),
    clientId,
    title: sequelOf?.commission ? sequelOf.name : `${Math.floor(h('a') * TITLE_WORDS.a)}-${Math.floor(h('b') * TITLE_WORDS.b)}-1`,
    topicId,
    size,
    minScore: Math.round(Math.min(K().maxBar, Math.max(c.minScore, knownFor(s) - K().knownMargin) + (sequelOf ? K().sequelBar : 0)) * 10) / 10,
    days: Math.round((d0 + h('days') * (d1 - d0)) / 7) * 7,
    budget: Math.round((K().budget[size] ?? 0) * c.budget / 100) * 100,
    upfront: Math.round(fee * K().upfrontShare / 100) * 100,
    onDelivery: Math.round(fee * (1 - K().upfrontShare) / 100) * 100,
    bonus: Math.round(fee * K().bonusShare / 100) * 100,
    expires: s.day + K().expireDays,
    ...(sequelOf ? { sequelOf: sequelOf.id } : {}),
  };
}

/** The quality the studio is known for: the average of its last own games (the client expects that much). */
export function knownFor(s: GameState): number {
  const own = s.projects.filter((p) => p.result && !p.commission).slice(-K().knownGames);
  return own.length ? own.reduce((a, p) => a + p.result!.averageScore, 0) / own.length : 0;
}

/** Daily: offers expire; every so often a client asks for a game; rights and sequels of the client's games come back. */
export function commissionsDay(s: GameState, emit: EventSink): void {
  if (!commissionsOpen(s)) return;
  const b = businessOf(s);
  b.offers = b.offers.filter((o) => o.expires > s.day);
  b.rights = b.rights.filter((r) => r.expires > s.day);
  if (s.day >= b.nextOffer) {
    b.nextOffer = s.day + K().every;
    if (b.offers.filter((o) => !o.sequelOf).length < K().maxOffers) {
      // Clients that were let down stay away for a while; a client that trusts the studio comes back first.
      const ids = Object.keys(K().clients).filter((id) => (b.clients[id]?.trust ?? 0) > K().awayBelow && (id !== 'orbit' || unlocked(s, 'bigproduction') || s.company.reputation >= K().orbitRep));
      const pickId = ids.sort((x, y) => (b.clients[y]?.trust ?? 0) - (b.clients[x]?.trust ?? 0) || hashUnit(s.seed, `d${s.day}`, x) - hashUnit(s.seed, `d${s.day}`, y))[0];
      const o = pickId ? makeOffer(s, pickId, `d${s.day}`) : null;
      if (o) { b.offers.push(o); emit({ type: 'commission', kind: 'offer', severity: 'info' }); }
    }
  }
  for (const p of s.projects) {
    const c = p.commission;
    if (!c || !p.result) continue;
    const age = s.day - p.result.releasedDay;
    // The client's saga: a game that did well gets its sequel commissioned (once, to this studio first).
    if (!c.sequelAsked && !c.rightsBack && age >= K().sequelAfter && p.result.averageScore >= K().sequelScore && !s.projects.some((q) => q.sequelOf === p.id)) {
      c.sequelAsked = true;
      const o = makeOffer(s, c.clientId, `seq-${p.id}`, p);
      if (o) {
        b.offers.push({ ...o, expires: s.day + K().sequelExpire });
        record(s, { kind: 'deal', text: { key: 'ledger.commission.sequel_offer', params: { client: c.clientId, project: p.name } }, causes: [], tone: 1, projectId: p.id });
        emit({ type: 'commission', kind: 'sequel', severity: 'important' });
      }
    }
    // Years later, the rights of a game the client no longer pushes can come back to the studio — for a price.
    if (!c.rightsOffered && !c.rightsBack && age >= K().rightsAfter && p.result.averageScore >= K().rightsScore) {
      c.rightsOffered = true;
      const take = p.result.publisherTake ?? 0;
      const price = Math.max(K().rightsFloor, Math.round((take * K().rightsShare) / 1000) * 1000);
      b.rights.push({ id: newId(s, 'R'), projectId: p.id, clientId: c.clientId, price, expires: s.day + K().rightsExpire });
      record(s, { kind: 'deal', text: { key: 'ledger.rights.offer', params: { client: c.clientId, project: p.name, price } }, causes: [], tone: 0, projectId: p.id });
      emit({ type: 'commission', kind: 'rights', severity: 'important' });
    }
  }
}

/** Why this offer can't be accepted now (null = it can; the project start does the rest of the checks). */
export function commissionBlock(s: GameState, offerId: string): string | null {
  const o = businessOf(s).offers.find((x) => x.id === offerId);
  if (!o) return 'offer_gone';
  if (o.size === 'medium' && !unlocked(s, 'studio')) return 'locked';
  return null;
}

/** The commission is signed: the client pays the production budget and the first part of the fee (called once the project exists). */
export function signCommission(s: GameState, p: Project, offerId: string): void {
  const b = businessOf(s);
  const o = b.offers.find((x) => x.id === offerId)!;
  b.offers = b.offers.filter((x) => x.id !== offerId);
  p.commission = { clientId: o.clientId, dueDay: s.day + o.days, upfront: o.upfront, onDelivery: o.onDelivery, bonus: o.bonus, minScore: o.minScore };
  // The client owns the game: every sale is its own (the existing publisher's share mechanism, at 100 %).
  p.deal = { publisherId: o.clientId, share: 1, advance: 0 };
  book(s, 'commissions', o.upfront);
  record(s, { kind: 'deal', text: { key: 'ledger.commission.signed', params: { client: o.clientId, project: p.name, upfront: o.upfront, rest: o.onDelivery, bonus: o.bonus, score: o.minScore, day: p.commission.dueDay } }, causes: [], tone: 0, projectId: p.id });
}

/** What the studio is paid on delivery: the rest of the fee (cut per day late, capped) and the bonus at the agreed score. */
export function settleCommission(c: CommissionTerms, day: number, score: number): { pay: number; lateDays: number; bonus: boolean } {
  const lateDays = Math.max(0, day - c.dueDay);
  const cut = Math.min(K().maxLateCut, lateDays * K().latePerDay);
  const bonus = score >= c.minScore;
  return { pay: Math.round(c.onDelivery * (1 - cut) + (bonus ? c.bonus : 0)), lateDays, bonus };
}

/** At release (after the reviews): the client pays, judges the delivery and remembers it. */
export function commissionRelease(s: GameState, p: Project, emit: EventSink): void {
  const c = p.commission;
  if (!c || !p.result) return;
  const score = p.result.averageScore;
  const { pay, lateDays, bonus } = settleCommission(c, s.day, score);
  c.paid = pay;
  if (lateDays) c.lateDays = lateDays;
  book(s, 'commissions', pay);
  const b = businessOf(s);
  b.done += 1;
  const weak = score < c.minScore - K().weakMargin;
  const trust = (lateDays > 0 ? -Math.min(3, Math.ceil(lateDays / 7)) : 1) + (bonus ? 1 : weak ? -3 : 0);
  const prev = b.clients[c.clientId] ?? { trust: 0, jobs: 0 };
  b.clients[c.clientId] = { trust: Math.max(-10, Math.min(10, prev.trust + trust)), jobs: prev.jobs + 1 };
  let rep = 0;
  if (lateDays > 0) rep -= Math.min(K().lateRepMax, Math.ceil(lateDays / 7));
  if (weak) rep -= K().weakRep;
  if (rep) s.company.reputation = Math.max(0, s.company.reputation + rep);
  const key = weak ? 'ledger.commission.weak' : lateDays > 0 ? 'ledger.commission.late' : bonus ? 'ledger.commission.bonus' : 'ledger.commission.delivered';
  const text = { key, params: { client: c.clientId, project: p.name, pay, days: lateDays, score: c.minScore } };
  record(s, { kind: 'deal', text, causes: [], tone: weak || lateDays > 0 ? -1 : 1, projectId: p.id });
  if (b.done === 1) remember(s, 'commission:first', 'decision', { key: 'memory.commission.first', params: { client: c.clientId, project: p.name } }, { tone: 0, projectId: p.id }, emit);
  if (weak) remember(s, `commission:weak:${c.clientId}`, 'decision', { key: 'memory.commission.weak', params: { client: c.clientId, project: p.name } }, { tone: -1, projectId: p.id }, emit);
  if (score >= K().hitScore) addNews(s, 'commission_hit', { client: c.clientId, project: p.name, score }, 'minor', emit);
}

/** Buying back the rights of a commissioned game: from then on, its sales, sequels and editions are the studio's. */
export function buyRights(s: GameState, rightsId: string): string | null {
  const b = businessOf(s);
  const r = b.rights.find((x) => x.id === rightsId);
  if (!r) return 'offer_gone';
  if (s.company.money < r.price) return 'not_enough_money';
  const p = s.projects.find((q) => q.id === r.projectId);
  if (!p?.commission) return 'offer_gone';
  book(s, 'commissions', -r.price);
  p.commission.rightsBack = true;
  delete p.deal;
  b.rights = b.rights.filter((x) => x.id !== rightsId);
  record(s, { kind: 'deal', text: { key: 'ledger.rights.bought', params: { client: r.clientId, project: p.name, price: r.price } }, causes: [], tone: 1, projectId: p.id });
  return null;
}

export function declineCommission(s: GameState, offerId: string): string | null {
  const b = businessOf(s);
  if (!b.offers.some((o) => o.id === offerId) && !b.rights.some((r) => r.id === offerId)) return 'offer_gone';
  b.offers = b.offers.filter((o) => o.id !== offerId);
  b.rights = b.rights.filter((r) => r.id !== offerId);
  return null;
}
