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

/** D-137: the single loan of older saves (moved into `loans` on load, see migrations v13). */
export interface LegacyLoan {
  amount: number;
  owed: number;
  weekly: number;
  day: number;
}

export type LoanProduct = 'micro' | 'growth' | 'expansion';

/**
 * M5 (0.42.0): a bank loan being paid back. Equal weekly instalments: each pays the
 * week's interest on the capital still owed, the rest pays capital back.
 */
export interface Loan {
  id: string;
  product: LoanProduct | 'legacy';
  /** Money received. */
  amount: number;
  /** Yearly interest (0 for a loan from an older save, whose interest was already in its debt). */
  rate: number;
  weeks: number;
  /** The weekly instalment. */
  weekly: number;
  /** Capital still owed. */
  principal: number;
  weeksLeft: number;
  day: number;
  /** Paid so far, and of that, interest. */
  paid: number;
  interest: number;
}

/** What it costs to keep the studio open for one day (living, office, tools, salaries). */
export function dailyCosts(s: GameState): number {
  const fx = officeEffects(s.office);
  const salaries = s.empirians.reduce((a, e) => a + (e.salary ?? 0), 0) / 7;
  const loan = loansWeekly(s) / 7;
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

// ------------------------------------------------------------------ the bank (M5)
const B = () => K().bank;
const releasedGames = (s: GameState) => s.projects.filter((p) => p.result && !p.commission).length;
export const LOAN_PRODUCTS: readonly LoanProduct[] = ['micro', 'growth', 'expansion'];

/** Money below which the studio is short (a month of fixed costs, at least a small cushion). */
export const loanThreshold = (s: GameState) => Math.max(K().loanThresholdMin, dailyCosts(s) * K().loanThresholdDays);

/** Loans being paid back (the single loan of an older save counts too until it is moved). */
export const activeLoans = (s: GameState): Loan[] => s.company.loans ?? [];

/** Instalments due every week, all loans together. */
export const loansWeekly = (s: GameState): number => activeLoans(s).reduce((a, l) => a + Math.min(l.weekly, dueNow(l)), 0) + (s.company.loan ? Math.min(s.company.loan.weekly, s.company.loan.owed) : 0);

/** Capital still owed, all loans together. */
export const debtLeft = (s: GameState): number => activeLoans(s).reduce((a, l) => a + l.principal, 0) + (s.company.loan?.owed ?? 0);

/** Equal weekly instalment of a loan (capital + interest), rounded up to the euro. */
export function instalment(amount: number, rate: number, weeks: number): number {
  const r = rate / 52;
  if (r <= 0) return Math.ceil(amount / weeks);
  return Math.ceil((amount * r) / (1 - (1 + r) ** -weeks));
}

/** What the last instalments add up to: the full cost of a loan with these terms. */
export function totalRepaid(amount: number, rate: number, weeks: number): number {
  let principal = amount, paid = 0;
  const w = instalment(amount, rate, weeks);
  for (let i = 0; i < weeks && principal > 0; i++) {
    const interest = Math.round(principal * (rate / 52));
    const pay = i === weeks - 1 ? principal + interest : Math.min(w, principal + interest);
    principal -= pay - interest;
    paid += pay;
  }
  return Math.round(paid);
}

/** The instalment due this week on a loan (the last one is whatever is left). */
function dueNow(l: Loan): number {
  const interest = Math.round(l.principal * (l.rate / 52));
  return l.weeksLeft <= 1 ? l.principal + interest : Math.min(l.weekly, l.principal + interest);
}

/** Average weekly income of the last weeks (what the bank looks at). */
export function weeklyIncome(s: GameState): number {
  const w = s.company.incomeWeeks ?? [];
  return w.length ? w.reduce((a, v) => a + v, 0) / w.length : 0;
}

/** Weekly money the studio can put into instalments without strangling itself (all loans). */
export function repaymentCapacity(s: GameState): number {
  return Math.max(0, Math.round(B().capacityBase + B().capacityShare * weeklyIncome(s) - loansWeekly(s)));
}

/** Yearly interest the bank asks this studio for a product (its finances, its record). */
export function loanRate(s: GameState, product: LoanProduct): number {
  const k = B();
  const c = s.company.credit;
  let rate = k.products[product].rate;
  if (s.company.money < 0) rate += k.riskRed;
  if (releasedGames(s) === 0) rate += k.riskNoGames;
  if (s.company.reputation >= k.goodRepAt) rate += k.goodRep;
  rate += Math.max(k.maxHistory, (c?.repaid ?? 0) * k.perRepaid);
  rate += Math.min(k.maxMissed, (c?.missed ?? 0) * k.perMissed);
  return Math.round(Math.max(k.minRate, rate) * 1000) / 1000;
}

export type LoanBlock = 'loan_requirements' | 'loan_capacity' | 'loan_max' | 'loan_cooldown';
export interface LoanOffer {
  product: LoanProduct;
  rate: number;
  weeks: number;
  min: number;
  /** Most the bank lends now (what the studio can pay back). */
  max: number;
  /** Why it is closed (null: open). */
  blocked: LoanBlock | null;
  /** For a closed product by track record: what it needs. */
  needs?: { games: number; rep: number };
}

/** The three loans, with today's terms (or why each is closed). */
export function bankOffers(s: GameState): LoanOffer[] {
  const k = B();
  const cap = repaymentCapacity(s);
  return LOAN_PRODUCTS.map((product) => {
    const p = k.products[product];
    const rate = loanRate(s, product);
    // The most whose instalment fits the capacity (rounded down to 500).
    const r = rate / 52;
    const fit = r > 0 ? (cap * (1 - (1 + r) ** -p.weeks)) / r : cap * p.weeks;
    const max = Math.min(p.max, Math.floor(fit / 500) * 500);
    let blocked: LoanBlock | null = null;
    if (releasedGames(s) < p.games || s.company.reputation < p.rep) blocked = 'loan_requirements';
    else if (activeLoans(s).length + (s.company.loan ? 1 : 0) >= k.maxLoans) blocked = 'loan_max';
    else if ((s.company.loanFreeDay ?? 0) > s.day) blocked = 'loan_cooldown';
    else if (max < p.min) blocked = 'loan_capacity';
    return { product, rate, weeks: p.weeks, min: p.min, max: Math.max(0, max), blocked, needs: blocked === 'loan_requirements' ? { games: p.games, rep: p.rep } : undefined };
  });
}

/**
 * The most the bank would lend right now (any product), for hints such as «a loan
 * could cover it»; or why not.
 */
export function loanOffer(s: GameState): { amount: number; product: LoanProduct } | { blocked: LoanBlock } {
  const open = bankOffers(s).filter((o) => !o.blocked).sort((a, b) => b.max - a.max)[0];
  if (open) return { amount: open.max, product: open.product };
  const any = bankOffers(s).find((o) => o.blocked !== 'loan_requirements');
  return { blocked: any?.blocked ?? 'loan_requirements' };
}

export function takeLoan(s: GameState, emit: EventSink, product: LoanProduct = 'micro', amount?: number): string | null {
  const o = bankOffers(s).find((x) => x.product === product);
  if (!o) return 'unknown_loan';
  if (o.blocked) return o.blocked;
  const want = Math.round(amount ?? o.max);
  if (want < o.min || want > o.max) return 'loan_amount';
  const c = (s.company.credit ??= { repaid: 0, missed: 0, next: 1 });
  const weekly = instalment(want, o.rate, o.weeks);
  const loan: Loan = { id: `L${c.next++}`, product, amount: want, rate: o.rate, weeks: o.weeks, weekly, principal: want, weeksLeft: o.weeks, day: s.day, paid: 0, interest: 0 };
  (s.company.loans ??= []).push(loan);
  book(s, 'loan', want);
  record(s, { kind: 'finance', text: { key: 'ledger.loan.taken2', params: { amount: want, weekly, weeks: o.weeks, rate: o.rate, total: totalRepaid(want, o.rate, o.weeks) } }, causes: [], tone: 0 });
  emit({ type: 'loan', what: 'taken', amount: want, severity: 'info' });
  return null;
}

/** Pay back the capital still owed now (interest stops: only the weeks already passed paid it). */
export function repayLoan(s: GameState, emit: EventSink, loanId?: string): string | null {
  const l = loanId ? activeLoans(s).find((x) => x.id === loanId) : activeLoans(s)[0];
  if (!l) return 'no_loan';
  if (s.company.money < l.principal) return 'not_enough_money';
  book(s, 'loan', -l.principal);
  l.paid += l.principal;
  l.principal = 0;
  closeLoan(s, l, emit);
  return null;
}

function closeLoan(s: GameState, l: Loan, emit: EventSink): void {
  s.company.loans = activeLoans(s).filter((x) => x !== l);
  if (!s.company.loans.length) delete s.company.loans;
  const c = (s.company.credit ??= { repaid: 0, missed: 0, next: 1 });
  c.repaid++;
  // A loan paid back mends one bad payday in the bank's memory (no spiral: the record recovers).
  c.missed = Math.max(0, c.missed - 1);
  record(s, { kind: 'finance', text: { key: 'ledger.loan.repaid2', params: { amount: l.amount, paid: Math.round(l.paid), interest: Math.round(l.interest) } }, causes: [], tone: 1 });
  emit({ type: 'loan', what: 'repaid', amount: l.amount, severity: 'info' });
}

/**
 * Weekly, on payday: one instalment of every loan. It is a debt: paid even if it
 * takes the studio into the red — but the bank notes a payday the studio could not
 * cover, and lends more dearly afterwards. Returns what was paid.
 */
export function loanWeek(s: GameState, emit: EventSink): number {
  // An older save's single loan, if it was not moved yet.
  if (s.company.loan) migrateLegacyLoan(s);
  let total = 0;
  for (const l of [...activeLoans(s)]) {
    const interest = Math.round(l.principal * (l.rate / 52));
    const pay = dueNow(l);
    book(s, 'interest', -interest);
    book(s, 'loan', -(pay - interest));
    l.principal = Math.max(0, l.principal - (pay - interest));
    l.paid += pay;
    l.interest += interest;
    l.weeksLeft = Math.max(0, l.weeksLeft - 1);
    total += pay;
    if (l.principal <= 0 || l.weeksLeft <= 0) closeLoan(s, l, emit);
  }
  return total;
}

/** v13: the single loan of an older save becomes one of the loans (same debt, same instalment). */
export function migrateLegacyLoan(s: GameState): void {
  const old = s.company.loan;
  if (!old) return;
  const c = (s.company.credit ??= { repaid: 0, missed: 0, next: 1 });
  const weekly = Math.max(1, old.weekly);
  const weeksLeft = Math.max(1, Math.ceil(old.owed / weekly));
  (s.company.loans ??= []).push({ id: `L${c.next++}`, product: 'legacy', amount: old.amount, rate: 0, weeks: weeksLeft, weekly, principal: old.owed, weeksLeft, day: old.day, paid: 0, interest: 0 });
  delete s.company.loan;
}

// ------------------------------------------------------------- the weekly bills (M5)
/** Paydays: days 8, 15, 22… (every 7 days from the first). */
export const isPayday = (day: number): boolean => day > 1 && (day - 1) % 7 === 0;
export const nextPayday = (day: number): number => day + (7 - ((Math.max(1, day) - 1) % 7));

/** What the office costs each day (accrued, then paid on payday). */
export function officeDaily(s: GameState): { rent: number; upkeep: number; tools: number; living: number } {
  const fx = officeEffects(s.office);
  return { rent: OFFICE_SIZES[s.office.size ?? 'room'].rent, upkeep: fx.upkeep, tools: techUpkeep(s), living: SIM_CONFIG.economy.dailyLivingCost };
}

/** Daily: the office's costs of the day go on the week's bill. */
export function accrueDay(s: GameState): void {
  const d = officeDaily(s);
  const a = (s.company.accrued ??= { rent: 0, upkeep: 0, tools: 0, living: 0 });
  a.rent += d.rent; a.upkeep += d.upkeep; a.tools += d.tools; a.living += d.living;
}

export interface WeeklyBill { salaries: number; rent: number; upkeep: number; tools: number; living: number; loans: number; total: number }

/** The next payday's bill, as it stands (the days still to come at today's costs). */
export function upcomingBill(s: GameState): WeeklyBill {
  const a = s.company.accrued ?? { rent: 0, upkeep: 0, tools: 0, living: 0 };
  const d = officeDaily(s);
  const left = Math.max(0, nextPayday(s.day) - s.day);
  const salaries = s.empirians.filter((e) => e.id !== s.founderId).reduce((x, e) => x + (e.salary ?? 0), 0);
  const bill = { salaries, rent: Math.round(a.rent + d.rent * left), upkeep: Math.round(a.upkeep + d.upkeep * left), tools: Math.round(a.tools + d.tools * left), living: Math.round(a.living + d.living * left), loans: loansWeekly(s), total: 0 };
  bill.total = bill.salaries + bill.rent + bill.upkeep + bill.tools + bill.living + bill.loans;
  return bill;
}

/** On payday: the week's office costs (after the salaries, paid by the team system). */
export function payOffice(s: GameState): { office: number; living: number } {
  const a = s.company.accrued;
  if (!a) return { office: 0, living: 0 };
  const office = Math.round(a.rent + a.upkeep + a.tools);
  const living = Math.round(a.living);
  book(s, 'running', -office);
  book(s, 'living', -living);
  s.company.accrued = { rent: 0, upkeep: 0, tools: 0, living: 0 };
  return { office, living };
}

/** Daily: the money that came in this week (the bank looks at the last weeks). */
export function closeIncomeWeek(s: GameState): void {
  const w = (s.company.incomeWeeks ??= []);
  w.push(Math.round(s.company.weekIncome ?? 0));
  while (w.length > B().incomeWeeks) w.shift();
  s.company.weekIncome = 0;
}

/** Daily: warn once if the next payday will not be covered (a couple of days before). */
export function billsWarning(s: GameState, emit: EventSink): void {
  const pay = nextPayday(s.day);
  const days = pay - s.day;
  if (days > B().warnDays || s.company.billWarned === pay) return;
  const bill = upcomingBill(s);
  if (s.company.money >= bill.total) return;
  s.company.billWarned = pay;
  emit({ type: 'bills_warning', day: pay, total: bill.total, short: Math.round(bill.total - s.company.money), severity: 'important' });
}

/** On payday, before paying: a payday the money does not cover is remembered by the bank. */
export function notePayday(s: GameState): void {
  const a = s.company.accrued ?? { rent: 0, upkeep: 0, tools: 0, living: 0 };
  const salaries = s.empirians.filter((e) => e.id !== s.founderId).reduce((x, e) => x + (e.salary ?? 0), 0);
  const due = salaries + a.rent + a.upkeep + a.tools + a.living + loansWeekly(s);
  if (activeLoans(s).length && s.company.money < due) (s.company.credit ??= { repaid: 0, missed: 0, next: 1 }).missed++;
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
