import type { GameState } from '../model/state';
import type { EventSink } from '../core/events';
import { SIM_CONFIG } from '../config';
import { OFFICE_SIZES } from '../../content/officeSizes';
import { book } from './finance';
import { officeEffects } from './office';
import { techUpkeep } from './research';
import { record } from '../core/ledger';

/**
 * Funds (D-137): the studio can't spend the money it needs to keep the lights on.
 *
 * - Starting a project that spends money (budget, plan extras, platforms) needs a
 *   reserve: the fixed costs of the first days of production must still be paid
 *   afterwards. A plan that spends nothing is always allowed (it costs no more than
 *   waiting), so a broke studio is never locked out of making games.
 * - A bank loan, with its terms shown before signing, is the explicit way to fund
 *   a project the studio can't afford. Only when money is short, one at a time,
 *   with interest: never a free source of money.
 * - Below zero the studio is «in the red»: the team worries, every paid action stays
 *   closed, and the player is told why and what can be done. There is no automatic
 *   bankruptcy: the way out is releasing, contracts, a loan or a smaller team.
 */
const K = () => SIM_CONFIG.funds;

export interface Loan {
  /** Money received. */
  amount: number;
  /** Still to pay back (amount + interest − instalments paid). */
  owed: number;
  /** Paid every week with the salaries. */
  weekly: number;
  day: number;
}

/** What it costs to keep the studio open for one day (living, office, tools, salaries). */
export function dailyCosts(s: GameState): number {
  const fx = officeEffects(s.office);
  const salaries = s.empirians.reduce((a, e) => a + (e.salary ?? 0), 0) / 7;
  const loan = s.company.loan ? s.company.loan.weekly / 7 : 0;
  return Math.round(SIM_CONFIG.economy.dailyLivingCost + fx.upkeep + OFFICE_SIZES[s.office.size ?? 'room'].rent + techUpkeep(s) + salaries + loan);
}

export interface FundsCheck {
  /** Money the plan spends now. */
  cost: number;
  /** Money that comes in when it starts (a publisher's advance, a client's upfront fee). */
  incoming: number;
  /** Money that must be left for the first days of production. */
  reserve: number;
  /** Days the reserve covers. */
  days: number;
  /** Money left after starting. */
  left: number;
  /** How much is missing (0 = it can start). */
  short: number;
}

/** Can the studio afford a plan that spends `cost` now (and receives `incoming`)? */
export function fundsCheck(s: GameState, cost: number, incoming = 0, projectDays: number = K().reserveDays): FundsCheck {
  const days = Math.max(1, Math.min(K().reserveDays, Math.round(projectDays)));
  const reserve = cost > 0 ? dailyCosts(s) * days : 0;
  const left = Math.round(s.company.money + incoming - cost);
  return { cost: Math.round(cost), incoming: Math.round(incoming), reserve, days, left, short: cost > 0 ? Math.max(0, reserve - left) : 0 };
}

// ------------------------------------------------------------------ the loan
const releasedGames = (s: GameState) => s.projects.filter((p) => p.result && !p.commission).length;

/** Money below which the bank listens (a month of fixed costs, at least a small cushion). */
export const loanThreshold = (s: GameState) => Math.max(K().loanThresholdMin, dailyCosts(s) * K().loanThresholdDays);

/** The loan the bank would give now, or why not. */
export function loanOffer(s: GameState): { amount: number; owed: number; weekly: number; weeks: number; rate: number } | { blocked: 'loan_active' | 'loan_cooldown' | 'loan_not_needed' } {
  if (s.company.loan) return { blocked: 'loan_active' };
  if ((s.company.loanFreeDay ?? 0) > s.day) return { blocked: 'loan_cooldown' };
  if (s.company.money >= loanThreshold(s)) return { blocked: 'loan_not_needed' };
  const amount = Math.min(K().loanMax, Math.round((K().loanBase + K().loanPerGame * releasedGames(s)) / 500) * 500);
  const owed = Math.round(amount * (1 + K().loanRate));
  return { amount, owed, weekly: Math.ceil(owed / K().loanWeeks), weeks: K().loanWeeks, rate: K().loanRate };
}

export function takeLoan(s: GameState, emit: EventSink): string | null {
  const o = loanOffer(s);
  if ('blocked' in o) return o.blocked;
  s.company.loan = { amount: o.amount, owed: o.owed, weekly: o.weekly, day: s.day };
  book(s, 'loan', o.amount);
  record(s, { kind: 'finance', text: { key: 'ledger.loan.taken', params: { amount: o.amount, owed: o.owed, weekly: o.weekly, weeks: o.weeks } }, causes: [], tone: 0 });
  emit({ type: 'loan', what: 'taken', amount: o.amount, severity: 'info' });
  return null;
}

/** Pay back everything still owed now (no discount: the interest was agreed). */
export function repayLoan(s: GameState, emit: EventSink): string | null {
  const l = s.company.loan;
  if (!l) return 'no_loan';
  if (s.company.money < l.owed) return 'not_enough_money';
  book(s, 'loan', -l.owed);
  closeLoan(s, emit);
  return null;
}

function closeLoan(s: GameState, emit: EventSink): void {
  const l = s.company.loan!;
  delete s.company.loan;
  s.company.loanFreeDay = s.day + K().loanCooldown;
  record(s, { kind: 'finance', text: { key: 'ledger.loan.repaid', params: { amount: l.amount } }, causes: [], tone: 1 });
  emit({ type: 'loan', what: 'repaid', amount: l.amount, severity: 'info' });
}

/** Weekly, with the salaries: one instalment (it is a debt: paid even in the red). */
export function loanWeek(s: GameState, emit: EventSink): void {
  const l = s.company.loan;
  if (!l) return;
  const pay = Math.min(l.weekly, l.owed);
  book(s, 'loan', -pay);
  l.owed -= pay;
  if (l.owed <= 0) closeLoan(s, emit);
}

// ------------------------------------------------------------- in the red
/** Daily: entering, staying in and leaving the red. */
export function redDay(s: GameState, emit: EventSink): void {
  const c = s.company;
  if (c.money < 0) {
    if (c.redSince === undefined) {
      c.redSince = s.day;
      record(s, { kind: 'finance', text: { key: 'ledger.red.in', params: { money: Math.round(c.money) } }, causes: [], tone: -1 });
      emit({ type: 'red_numbers', what: 'in', days: 0, severity: 'important' });
    } else {
      const days = s.day - c.redSince;
      if (days > 0 && days % K().redReminderDays === 0) emit({ type: 'red_numbers', what: 'still', days, severity: 'important' });
    }
    // The team worries about being paid: morale drifts down a little every day in the red.
    for (const e of s.empirians) e.morale = Math.max(0, e.morale - K().redMorale);
  } else if (c.redSince !== undefined) {
    const days = s.day - c.redSince;
    delete c.redSince;
    record(s, { kind: 'finance', text: { key: 'ledger.red.out', params: { days } }, causes: [], tone: 1 });
    emit({ type: 'red_numbers', what: 'out', days, severity: 'info' });
  }
}

/**
 * Big one-off investments (research, a move, funding a pitch, buying rights back,
 * self-distribution) must also leave the reserve: never the money for salaries.
 */
export const leavesReserve = (s: GameState, cost: number) => s.company.money - cost >= dailyCosts(s) * K().reserveDays;
