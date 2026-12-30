import { book } from './finance';
import { canStartSide } from './teams';
import { SIM_CONFIG } from '../config';
import { unlocked } from './progress';
import { remember } from './story';
import { clientTerms, fameContract, noteFame } from './reputation';
import type { EventSink } from '../core/events';
import { newId, record } from '../core/ledger';
import { nextFloat, nextInt, nextRange, pick } from '../core/rng';
import type { ActiveContract, ContractOffer, Contracts, Empirian, GameState } from '../model/state';
import { getFounder } from '../state';
import { efficiency, officeWorkMultiplier, skillFor, skillSpeed } from './project';
import { officeEffects } from './office';
import { traitSpeed, workstationEffects } from './team';
import { teamSpeedFactor } from '../estimates';
import { gainXp } from './progression';
import { toolMultiplier } from './world';
import { hashUnit } from './features';

/**
 * External contracts (LS.8): the first alternative activity. Predictable income
 * in exchange for time, effort and a commitment (deadline). One work item at a
 * time: a game *or* a contract. Clients and kinds are fictional (D-021).
 */
const K = () => SIM_CONFIG.contracts;

export const CLIENTS = ['bakery', 'gym', 'museum', 'startup', 'school', 'florist'] as const;
/** B5 (D-208): bigger clients call once the studio has a team of four. */
export const BIG_CLIENTS = ['bank', 'airline', 'festival'] as const;
const ALL_CLIENTS = [...CLIENTS, ...BIG_CLIENTS] as const;
/** B5 (D-208): bigger kinds of work for bigger teams (`minTeam` people). */
export const CONTRACT_KINDS = [
  { id: 'website', focus: 0.45, work: [70, 130] as [number, number], minTeam: 1 },
  { id: 'app', focus: 0.65, work: [110, 190] as [number, number], minTeam: 1 },
  { id: 'bugfix', focus: 0.9, work: [50, 90] as [number, number], minTeam: 1 },
  { id: 'prototype', focus: 0.35, work: [80, 150] as [number, number], minTeam: 1 },
  { id: 'game_port', focus: 0.6, work: [240, 400] as [number, number], minTeam: 3 },
  { id: 'backend', focus: 0.75, work: [420, 700] as [number, number], minTeam: 6 },
] as const;

/**
 * B5 (D-208): client work grows with the studio — the job's size follows the team's speed (sub-linearly, capped),
 * so a big team is not offered a two-day website. Pay stays per point of work: never easy money.
 */
export function contractScale(state: GameState, focus: number): number {
  return Math.min(K().scaleMax, Math.max(1, Math.pow(teamSpeedFactor(state, focus), K().scalePow)));
}

export function createContracts(): Contracts {
  return { offers: [], active: null, nextRefreshDay: 3, completed: 0 };
}

/** Working days a founder needs for `work` points at a given focus (estimate shown to the player). */
export function estimateDays(state: GameState, work: number, focus: number): number {
  const f = getFounder(state);
  const perDay = SIM_CONFIG.work.basePointsPerTick * skillSpeed(skillFor(f, focus)) * teamSpeedFactor(state, focus) * SIM_CONFIG.ticksPerDay * K().estimateEfficiency;
  return Math.ceil(work / Math.max(0.1, perDay));
}

const A = () => SIM_CONFIG.ambition;

/** A client's relationship with the studio (D.4). */
export function clientOf(state: GameState, id: string) {
  return state.contracts.clients?.[id] ?? { jobs: 0, trust: 0 };
}

/** Who asks for work: loyal clients come back; a client the studio let down stays away for a while. */
function chooseClient(state: GameState): string {
  const rng = state.rng.people;
  const pool: readonly string[] = state.empirians.length >= K().bigClientsTeam ? ALL_CLIENTS : CLIENTS;
  const loyal = pool.filter((c) => { const r = clientOf(state, c); return r.jobs >= A().loyalJobs && r.trust > 0; });
  if (loyal.length && nextFloat(rng) < A().loyalChance) return pick(rng, loyal);
  const open = pool.filter((c) => clientOf(state, c).trust > A().clientAwayBelow);
  return pick(rng, open.length ? open : pool);
}

/** Changes a client's trust and counts the job; becoming a regular client is remembered. */
function noteClient(state: GameState, id: string, delta: number, job: boolean, emit: EventSink): void {
  const before = clientOf(state, id);
  const now = { jobs: before.jobs + (job ? 1 : 0), trust: Math.max(-10, Math.min(10, before.trust + delta)) };
  state.contracts.clients = { ...(state.contracts.clients ?? {}), [id]: now };
  if (job && now.jobs === A().loyalJobs && now.trust > 0) {
    remember(state, `client:${id}:loyal`, 'decision', { key: 'memory.client.loyal', params: { client: id } }, { tone: 1 }, emit);
  }
}

function makeOffer(state: GameState): ContractOffer {
  const rng = state.rng.people;
  const kind = pick(rng, CONTRACT_KINDS.filter((k) => k.minTeam <= state.empirians.length));
  const work = Math.round(nextInt(rng, kind.work[0], kind.work[1]) * contractScale(state, kind.focus));
  const days = estimateDays(state, work, kind.focus);
  const slack = 1 + nextRange(rng, K().slack[0], K().slack[1]);
  const rep = state.company.reputation;
  // Clients remember whether the studio delivers on time (F3.8), and their own history with it (D.4).
  const clientId = chooseClient(state);
  const terms = clientTerms(state);
  const own = 1 + Math.max(-A().clientMaxPay, Math.min(A().clientMaxPay, clientOf(state, clientId).trust * A().clientPayPerTrust));
  const payment = Math.round((work * K().ratePerPoint * (0.85 + rep / 200) * terms.pay * own * nextRange(rng, 0.9, 1.1)) / 50) * 50;
  return {
    id: newId(state, 'C'),
    clientId,
    kind: kind.id,
    focus: kind.focus,
    work,
    days: Math.max(5, Math.round(days * slack * terms.slack)),
    payment,
    expiresDay: state.day + nextInt(rng, 7, 14),
  };
}

/** Daily: drop expired offers, refresh weekly up to the maximum. */
export function contractsDay(state: GameState, emit: EventSink = () => {}): void {
  const c = state.contracts;
  c.offers = c.offers.filter((o) => o.expiresDay > state.day);
  // Clients start calling once the studio has a first game on sale (D-062).
  if (!unlocked(state, 'contracts')) return;
  if (state.day >= c.nextRefreshDay) {
    c.nextRefreshDay = state.day + 7;
    // Let-down clients slowly forgive (D.4).
    for (const [id, r] of Object.entries(c.clients ?? {})) if (r.trust < 0) c.clients![id] = { ...r, trust: Math.min(0, r.trust + A().clientWeeklyHeal) };
    // At least one new offer each week (when there is room), sometimes more.
    if (c.offers.length < K().maxOffers) c.offers.push(makeOffer(state));
    while (c.offers.length < K().maxOffers && nextFloat(state.rng.people) < 0.6) c.offers.push(makeOffer(state));
    referral(state, emit);
  }
}

/**
 * Word of mouth (0.20.0): a loyal, happy client recommends the studio once to
 * someone new — a news item, not a window: a better-paid offer appears with a note.
 * Its own deterministic draw (no luck reshuffle for the rest of the economy).
 */
function referral(state: GameState, emit: EventSink): void {
  const c = state.contracts;
  const fan = Object.entries(c.clients ?? {}).find(([, r]) => r.jobs >= A().loyalJobs && r.trust > 0 && !r.referred);
  if (!fan || hashUnit(state.seed, `day${state.day}`, 'referral') > 0.5) return;
  const fresh = CLIENTS.filter((id) => id !== fan[0] && clientOf(state, id).jobs === 0);
  if (!fresh.length) return;
  const to = fresh[Math.floor(hashUnit(state.seed, `day${state.day}`, 'referral-to') * fresh.length)]!;
  // Built with a copy of the random stream, then restored: the rest of the economy keeps its luck.
  const saved = JSON.parse(JSON.stringify(state.rng.people));
  const base = makeOffer(state);
  state.rng.people = saved;
  const offer: ContractOffer = { ...base, clientId: to, payment: Math.round((base.payment * K().referralPay) / 50) * 50, expiresDay: state.day + 14, referredBy: fan[0] };
  // A full list: the recommendation takes the place of the offer that expires soonest (no extra draws).
  if (c.offers.length >= K().maxOffers) {
    const soonest = [...c.offers].filter((o) => !o.referredBy).sort((x, y) => x.expiresDay - y.expiresDay)[0];
    if (!soonest) return;
    c.offers = c.offers.filter((o) => o !== soonest);
  }
  c.offers.push(offer);
  c.clients = { ...(c.clients ?? {}), [fan[0]]: { ...fan[1], referred: true } };
  const text = { key: 'ledger.contract.referral', params: { client: fan[0], other: to } };
  record(state, { kind: 'contract', text, causes: [], tone: 1 });
  remember(state, `referral:${fan[0]}`, 'decision', text, { tone: 1 }, emit);
  emit({ type: 'client_referral', clientId: fan[0], offerId: offer.id, severity: 'important' });
}

export function acceptContract(state: GameState, offerId: string): string | null {
  const c = state.contracts;
  // 0.29.0 (D-089): next to a game in progress only with a second team.
  if ((state.activeProjectId && !canStartSide(state)) || c.active || state.support) return 'busy'; // D-230: research does not take the team
  const o = c.offers.find((x) => x.id === offerId);
  if (!o) return 'offer_gone';
  c.offers = c.offers.filter((x) => x.id !== offerId);
  const causeId = record(state, { kind: 'contract', text: { key: 'ledger.contract.accepted', params: { client: o.clientId, kind: o.kind, payment: o.payment, days: o.days } }, causes: [], tone: 0 });
  c.active = { ...o, startDay: state.day, dueDay: state.day + o.days, done: 0, causeId };
  return null;
}

export function cancelContract(state: GameState): string | null {
  const a = state.contracts.active;
  if (!a) return 'no_contract';
  state.contracts.active = null;
  state.company.reputation = Math.max(0, state.company.reputation - K().cancelReputation);
  noteFame(state, 'reliability', -SIM_CONFIG.fame.cancel, () => {});
  noteClient(state, a.clientId, -A().clientCancel, false, () => {});
  record(state, { kind: 'contract', text: { key: 'ledger.contract.cancelled', params: { client: a.clientId } }, causes: [a.causeId], tone: -1 });
  return null;
}

/** Payment on delivery: bonus if early, penalty per late day (capped). */
export function settlement(a: ActiveContract, day: number): { pay: number; lateDays: number; early: boolean } {
  const lateDays = Math.max(0, day - a.dueDay);
  const early = day <= a.dueDay - Math.ceil(a.days * 0.25);
  const penalty = Math.min(K().maxPenalty, lateDays * K().latePenaltyPerDay);
  const pay = Math.round(a.payment * (1 - penalty) * (early ? 1 + K().earlyBonus : 1));
  return { pay, lateDays, early };
}

/** One working hour of one Empirian on the active contract (called instead of project work). */
export function contractTick(state: GameState, e: Empirian, emit: EventSink, coord = 1): void {
  const a = state.contracts.active;
  if (!a) return;
  const isTech = nextFloat(state.rng.work) < a.focus;
  const fx = workstationEffects(state, e);
  const pts = SIM_CONFIG.work.basePointsPerTick * skillSpeed(skillFor(e, a.focus)) * efficiency(e) * traitSpeed(e, 'normal') * coord * officeWorkMultiplier(fx, isTech ? 'tech' : 'design') * toolMultiplier(state, isTech ? 'tech' : 'design');
  a.done += pts;
  e.activity = isTech ? 'coding' : 'designing';
  emit({ type: 'work', empirianId: e.id, kind: isTech ? 'tech' : 'design', amount: pts, severity: 'info' });
  gainXp(state, e, isTech ? 'tech' : 'design', 1, emit);
  if (a.done >= a.work) deliver(state, getFounder(state), emit);
}

function deliver(state: GameState, founder: Empirian, emit: EventSink): void {
  const a = state.contracts.active!;
  const { pay, lateDays, early } = settlement(a, state.day);
  book(state, 'contracts', pay);
  state.contracts.active = null;
  state.contracts.completed += 1;
  const repDelta = lateDays > 0 ? -Math.min(3, Math.ceil(lateDays / 3)) : early ? 2 : 1;
  state.company.reputation = Math.max(0, Math.min(100, state.company.reputation + repDelta));
  fameContract(state, lateDays, early, emit);
  noteClient(state, a.clientId, lateDays > 0 ? -Math.ceil(lateDays / 3) * A().clientLatePer3Days : early ? A().clientEarly : A().clientOnTime, true, emit);
  gainXp(state, founder, 'management', K().managementXp, emit);
  record(state, {
    kind: 'contract',
    text: { key: lateDays > 0 ? 'ledger.contract.late' : early ? 'ledger.contract.early' : 'ledger.contract.delivered', params: { client: a.clientId, pay, days: lateDays } },
    causes: [a.causeId],
    tone: lateDays > 0 ? -1 : 1,
  });
  founder.activity = 'celebrating';
  emit({ type: 'contract_done', contractId: a.id, pay, lateDays, severity: 'important' });
}
