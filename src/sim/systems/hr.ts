import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import type { Candidate, Empirian, GameState, JobTitle, SkillId } from '../model/state';
import { book } from './finance';
import { hashUnit } from './features';
import { hrLog } from './hrLog';
import { careerRank } from './careerPath';
import { employees, marketSalary, reviewSalary } from './team';
import { forgetRelations } from './relations';
import { remember } from './story';
import { gainXp, SKILLS } from './progression';
import { getActiveProject } from '../state';
import { mainTeam, sideTeam } from './teams';

/**
 * X6 (D-239): less demanding people. What someone feels they are worth follows what is fair slowly
 * (`expect`), so a jump in worth (a skill level, the studio's fame) is felt over weeks and the studio's
 * own pay policy (a yearly review, a catch-up when someone feels clearly behind) gets there first.
 * Trouble (pay or mood) goes by levels over time — a hint in their card, then a need (one discreet,
 * grouped notice), then urgent (they may leave four weeks later) — so there is always time to act.
 * A promotion request stays open (one reminder, a small weight until answered), never asked again and again.
 *
 * People management (M7, 0.42.0). Light by design:
 * - **Pay** against what someone is worth slowly moves their mood (never a cliff).
 * - **Raises come on their own** (B2, D-205): when someone is worth clearly more, their pay
 *   rises on payday; on each work anniversary it follows the cost of living. One grouped notice.
 *   No haggling. People still ask for a **promotion** when they have earned one (yes or no).
 * - **Unhappy people warn first** (with the reason and the fix), and only then may leave (four weeks later).
 * - **Bonuses, promotions and team meetings** are the levers, each with a cost.
 * Everything is deterministic (no draws from the shared random streams) and
 * stored on the person (`e.hr`, `e.log`), so old saves simply start empty.
 */
const K = () => SIM_CONFIG.hr;
const round10 = (n: number) => Math.round(n / 10) * 10;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const bump = (e: Empirian, d: number) => { e.morale = clamp(e.morale + d, 0, 100); };
const hrOf = (e: Empirian) => (e.hr ??= {});

/**
 * The deal they accepted: their salary as a share of their worth when they last
 * agreed on it (hiring; the yearly review resets it to 1). Older saves take
 * today's share, capped at 1, so nobody feels underpaid just by loading a game.
 */
export function dealOf(s: GameState, e: Empirian): number {
  const h = hrOf(e);
  h.deal ??= Math.round(Math.min(1, (e.salary ?? 0) / Math.max(1, marketSalary(s, e))) * 1000) / 1000;
  return h.deal;
}

/** What would be fair to pay them today (their worth, by the terms of their deal). */
export function fairSalary(s: GameState, e: Empirian): number {
  return round10(marketSalary(s, e) * dealOf(s, e));
}

/** Salary against what would be fair today (1 = fair). Founder: 1. */
export function payRatio(s: GameState, e: Empirian): number {
  if (e.salary === undefined || e.id === s.founderId) return 1;
  return e.salary / Math.max(1, marketSalary(s, e) * dealOf(s, e));
}

/**
 * X6 (D-239): what they feel they are worth. It starts at what they earn (never above what is fair: nobody
 * feels underpaid by loading a game or the day they are hired) and follows what is fair week by week.
 */
export function feltWorth(s: GameState, e: Empirian): number {
  const h = hrOf(e);
  h.expect ??= Math.min(fairSalary(s, e), e.salary ?? 0);
  return Math.max(1, h.expect);
}

/** X6 (D-239): their salary against what they feel they are worth (1 = as they expect). Founder: 1. */
export function feltPay(s: GameState, e: Empirian): number {
  if (e.salary === undefined || e.id === s.founderId) return 1;
  return e.salary / feltWorth(s, e);
}

/** Where pay pushes their mood (added to the office's morale target), plus a recent «no» or a long wait for an answer. */
export function payMoodShift(s: GameState, e: Empirian): number {
  if (e.salary === undefined || e.id === s.founderId) return 0;
  const r = feltPay(s, e) - 1; // X6 (D-239): against what they feel, not today's market
  const beyond = Math.abs(r) <= K().payDeadZone ? 0 : r - Math.sign(r) * K().payDeadZone;
  const snub = (e.hr?.snubUntil ?? 0) > s.day ? -K().snubTarget : 0;
  const waiting = e.hr?.ask && s.day - e.hr.ask.day >= K().promoPatienceDays ? -K().promoWaitTarget : 0;
  return clamp(beyond * K().payMorale, -K().payMoraleCap, K().payMoraleCap) + snub + waiting;
}

/**
 * X6 (D-239): one day of mood drifting towards where the office and their pay pull it. Below «content» it sinks at
 * half the speed it rises (the slide towards unhappy takes weeks); above, as usual.
 */
export function moodDrift(morale: number, target: number): number {
  const C = SIM_CONFIG.office;
  const gap = target - morale;
  return morale + gap * (gap < 0 && morale < C.moraleSlowBelow ? C.moraleDriftDown : C.moraleDrift);
}

export function salaryRange(s: GameState, e: Empirian): { min: number; max: number; fair: number } {
  const fair = fairSalary(s, e);
  return { min: round10(fair * K().salaryMin), max: round10(fair * K().salaryMax), fair };
}

/** The slider: a new weekly salary (gradual effects; a cut hurts at once, a raise pleases a little). */
export function setSalary(s: GameState, empirianId: string, salary: number): string | null {
  const e = s.empirians.find((x) => x.id === empirianId);
  if (!e) return 'unknown_empirian';
  if (e.id === s.founderId || e.salary === undefined) return 'founder_no_salary';
  const { min, max } = salaryRange(s, e);
  const to = round10(salary);
  if (!(to >= min && to <= max)) return 'salary_out_of_range';
  if (to === e.salary) return null;
  feltWorth(s, e); // X6 (D-239): what they feel they are worth does not move with a cut (they notice it)
  // B1 (D-203): a raise always goes through; only a cut waits a week after the last change.
  const recent = e.hr?.salaryDay !== undefined && s.day - e.hr.salaryDay < K().salaryEveryDays;
  const from = e.salary;
  if (to < from && recent) return 'salary_recent';
  const share = (to - from) / from;
  if (share < 0) bump(e, share * K().cutMorale);
  else if (!recent) bump(e, Math.min(K().raiseMoraleCap, share * K().raiseMorale)); // a second raise the same week: no extra joy
  e.salary = to;
  hrOf(e).salaryDay = s.day;
  // A raise to at least what they asked answers their request.
  if (e.hr?.ask?.kind === 'raise' && to >= (e.hr.ask.amount ?? 0)) delete e.hr.ask;
  // X6 (D-239): paid what they feel they are worth again — the trouble over pay is over now, not next payday.
  if (e.hr?.concern?.why === 'pay' && to / feltWorth(s, e) >= K().payOk) { delete e.hr.concern; delete e.hr.warnDay; }
  hrLog(e, s.day, to > from ? 'hr.log.salary_up' : 'hr.log.salary_down', { from, to });
  record(s, { kind: 'team', text: { key: to > from ? 'ledger.hr.salary_up' : 'ledger.hr.salary_down', params: { name: e.name, from, to } }, causes: [], tone: to > from ? 1 : -1 });
  return null;
}

// ------------------------------------------------------------------ titles

/** The next title they could get now (null: none yet). */
export function nextTitle(s: GameState, e: Empirian): JobTitle | null {
  if (e.id === s.founderId || e.salary === undefined) return null;
  const title = e.hr?.title;
  const rank = careerRank(s, e);
  if (!title) return rank === 'senior' || rank === 'veteran' || rank === 'legend' ? 'senior' : null;
  if (title === 'senior') return e.skills.management >= K().leadManagement ? 'lead' : null;
  return null;
}

export function promote(s: GameState, empirianId: string, emit: EventSink): string | null {
  const e = s.empirians.find((x) => x.id === empirianId);
  if (!e) return 'unknown_empirian';
  const title = nextTitle(s, e);
  if (!title) return 'not_ready_for_promotion';
  const h = hrOf(e);
  const from = e.salary!;
  e.salary = round10(from * (1 + (K().promoRaise[title] ?? 0)));
  h.title = title;
  h.safeUntil = s.day + K().promoSafeDays;
  delete h.eligibleSince;
  delete h.warnDay;
  delete h.concern;
  delete h.reminded;
  if (h.ask) delete h.ask;
  h.askedDay = s.day;
  h.expect = Math.max(h.expect ?? 0, e.salary);
  bump(e, K().promoMorale);
  e.activity = 'celebrating';
  hrLog(e, s.day, `hr.log.promoted.${title}`, { from, to: e.salary });
  record(s, { kind: 'team', text: { key: `ledger.hr.promoted.${title}`, params: { name: e.name, salary: e.salary } }, causes: [], tone: 1 });
  remember(s, `title:${e.id}:${title}`, 'relation', { key: `memory.title.${title}`, params: { name: e.name } }, { tone: 1, empirianIds: [e.id] }, emit);
  emit({ type: 'empirian_reaction', empirianId: e.id, kind: 'promoted', severity: 'info' });
  return null;
}

// ------------------------------------------------------------------ requests

export type RaiseAnswer = 'accept' | 'negotiate' | 'reject'; // B2 (D-205): 'negotiate' is no longer offered

export function answerRequest(s: GameState, empirianId: string, answer: RaiseAnswer, emit: EventSink): string | null {
  const e = s.empirians.find((x) => x.id === empirianId);
  const ask = e?.hr?.ask;
  if (!e || !ask) return 'no_request';
  const h = hrOf(e);
  if (answer === 'negotiate') return 'cannot_negotiate'; // B2 (D-205): no haggling
  if (ask.kind === 'promotion' && answer === 'accept') return promote(s, e.id, emit);
  delete h.ask;
  delete h.reminded;
  if (answer === 'reject') {
    bump(e, -K().rejectMorale);
    h.snubUntil = s.day + K().snubDays;
    hrLog(e, s.day, ask.kind === 'raise' ? 'hr.log.raise_rejected' : 'hr.log.promo_rejected', { amount: ask.amount ?? 0 });
    return null;
  }
  const from = e.salary!;
  e.salary = Math.max(from, ask.amount!);
  h.salaryDay = s.day;
  bump(e, K().acceptMorale);
  hrLog(e, s.day, 'hr.log.raise_accepted', { from, to: e.salary });
  record(s, { kind: 'team', text: { key: 'ledger.hr.raise', params: { name: e.name, from, salary: e.salary } }, causes: [], tone: 0 });
  return null;
}

/** People waiting for an answer (B2, D-205: promotions only; raises come on their own). */
export function openRequests(s: GameState): Empirian[] {
  return s.empirians.filter((e) => e.hr?.ask?.kind === 'promotion');
}

// ------------------------------------------------------------------ bonuses

export function bonusCost(e: Empirian, weeks: number): number {
  return round10((e.salary ?? 0) * weeks);
}

export function giveBonus(s: GameState, empirianId: string, weeks: number): string | null {
  const e = s.empirians.find((x) => x.id === empirianId);
  if (!e) return 'unknown_empirian';
  if (e.id === s.founderId || e.salary === undefined) return 'founder_no_salary';
  if (!K().bonusWeeks.includes(weeks)) return 'bad_bonus';
  const h = hrOf(e);
  if (h.bonusDay !== undefined && s.day - h.bonusDay < K().bonusEveryDays) return 'bonus_recent';
  const cost = bonusCost(e, weeks);
  if (s.company.money < cost) return 'not_enough_money';
  const repeat = h.bonusDay !== undefined && s.day - h.bonusDay < K().bonusRepeatDays;
  book(s, 'salaries', -cost);
  bump(e, Math.min(K().bonusMoraleCap, weeks * K().bonusMorale) * (repeat ? 0.5 : 1));
  h.bonusDay = s.day;
  delete h.snubUntil;
  hrLog(e, s.day, 'hr.log.bonus', { amount: cost });
  record(s, { kind: 'team', text: { key: 'ledger.hr.bonus', params: { name: e.name, amount: cost } }, causes: [], tone: 1 });
  return null;
}

// ------------------------------------------------------------------ meetings

export type MeetingKind = 'lunch' | 'one_on_one' | 'retro';

export function meetingBlock(s: GameState, kind: MeetingKind): string | null {
  if (!employees(s).length) return 'meeting_alone';
  const last = s.company.meetingDay;
  if (last !== undefined && s.day - last < K().meetingEveryDays) return 'meeting_recent';
  if (kind === 'lunch' && s.company.money < K().lunchCost * s.empirians.length) return 'not_enough_money';
  if (kind === 'retro' && !lastReleased(s)) return 'retro_nothing';
  return null;
}

function lastReleased(s: GameState) {
  const p = [...s.projects].reverse().find((q) => q.result);
  return p && s.day - p.result!.releasedDay <= K().retroDays ? p : undefined;
}

/** The skill each person learns most from looking back at a game: the one they are best at. */
const topSkill = (e: Empirian): SkillId => SKILLS.reduce((a, b) => (e.skills[b] > e.skills[a] ? b : a));

export function holdMeeting(s: GameState, kind: MeetingKind, emit: EventSink): string | null {
  const err = meetingBlock(s, kind);
  if (err) return err;
  s.company.meetingDay = s.day;
  if (kind === 'lunch') {
    book(s, 'running', -K().lunchCost * s.empirians.length);
    for (const e of s.empirians) bump(e, K().lunchMorale);
  } else if (kind === 'one_on_one') {
    for (const e of employees(s)) {
      bump(e, e.morale < K().oneOnOneLow ? K().oneOnOneLowMorale : K().oneOnOneMorale);
      e.energy = Math.max(0, e.energy - K().oneOnOneEnergy);
      if (e.hr) {
        delete e.hr.warnDay; delete e.hr.snubUntil;
        // X6 (D-239): a talk that lifts them out of it ends the trouble over mood now (it buys four weeks otherwise).
        if (e.hr.concern?.why === 'mood' && e.morale >= K().moodOk) delete e.hr.concern;
      }
    }
  } else {
    const p = lastReleased(s)!;
    for (const e of s.empirians) {
      gainXp(s, e, topSkill(e), K().retroXp, emit);
      if (p.result!.averageScore >= 7) bump(e, K().retroGoodMorale);
    }
  }
  for (const e of employees(s)) hrLog(e, s.day, `hr.log.meeting.${kind}`);
  record(s, { kind: 'team', text: { key: `ledger.hr.meeting.${kind}`, params: {} }, causes: [], tone: 1 });
  emit({ type: 'meeting_held', kind, severity: 'info' });
  return null;
}

// ------------------------------------------------------------------ weekly: requests, warnings, leaving

export function isUnhappy(s: GameState, e: Empirian): boolean {
  return concernLevel(s, e) >= 2;
}

/**
 * Why something is wrong for them, if it is (X6, D-239: from the weekly look, not from this instant):
 * paid below what they feel they are worth (they look elsewhere), or low for a long while.
 */
export function unhappyWhy(s: GameState, e: Empirian): 'pay' | 'mood' | null {
  if (e.id === s.founderId || e.salary === undefined) return null;
  return e.hr?.concern?.why ?? null;
}

/** X6 (D-239): 0 fine · 1 a hint (their card) · 2 a need (one notice) · 3 urgent (they may leave). */
export function concernLevel(s: GameState, e: Empirian): 0 | 1 | 2 | 3 {
  const c = e.hr?.concern;
  if (!c || e.id === s.founderId || e.salary === undefined) return 0;
  const age = s.day - c.since;
  return age >= K().urgentDays ? 3 : age >= K().needDays ? 2 : 1;
}

/** X6 (D-239): money is tight — less than a few weeks of payroll in the bank (reviews wait; catch-ups too). */
export function payTight(s: GameState): boolean {
  const weekly = employees(s).reduce((a, e) => a + (e.salary ?? 0), 0);
  return weekly > 0 && s.company.money < weekly * K().tightWeeks;
}

/** X6 (D-239): a catch-up on payday when they feel clearly behind (the studio's own policy, no request). */
function catchUp(s: GameState, e: Empirian): { from: number; to: number } | null {
  const h = hrOf(e);
  if (s.day - (e.hiredDay ?? 1) < K().askAfterDays) return null;
  if (h.salaryDay !== undefined && s.day - h.salaryDay < K().autoEveryDays) return null;
  if (feltPay(s, e) >= K().catchUp || payTight(s)) return null;
  const fair = fairSalary(s, e);
  const from = e.salary ?? 0;
  if (fair <= from) return null;
  e.salary = fair;
  h.salaryDay = s.day;
  h.expect = fair;
  bump(e, K().autoRaiseMorale);
  hrLog(e, s.day, 'hr.log.auto_raise', { from, to: fair });
  record(s, { kind: 'team', text: { key: 'ledger.hr.auto_raise', params: { name: e.name, from, salary: fair } }, causes: [], tone: 0 });
  return { from, to: fair };
}

/** X6 (D-239): a game of the studio that did well while they were here, in the last year (a good year for them). */
function goodYear(s: GameState, e: Empirian): boolean {
  return s.projects.some((p) => p.result && p.result.averageScore >= K().meritScore && s.day - p.result.releasedDay <= 365 && p.result.releasedDay >= (e.hiredDay ?? 1));
}

/**
 * X6 (D-239): the yearly review on a work anniversary — what they are worth now (skills, the studio's fame,
 * the cost of living), a little more for loyalty and for a good year. Waits while money is tight.
 */
function yearlyReview(s: GameState, e: Empirian, years: number): { from: number; to: number } | null {
  const h = hrOf(e);
  const deal = dealOf(s, e);
  const loyalty = years * K().tenureDeal <= K().tenureDealMax + 1e-9 ? K().tenureDeal : 0;
  h.deal = Math.round((deal + loyalty + (goodYear(s, e) ? K().meritDeal : 0)) * 1000) / 1000;
  const r = reviewSalary(s, e);
  h.expect = Math.max(fairSalary(s, e), e.salary ?? 0);
  return r;
}

/** Payday: the studio's pay policy (reviews, catch-ups: one notice for all), trouble told by levels, and some leave. */
export function hrWeek(s: GameState, emit: EventSink): void {
  const raises: { empirianId: string; from: number; to: number; reason: 'living' | 'worth' }[] = [];
  const told: Record<2 | 3, { empirianId: string; why: 'pay' | 'mood' }[]> = { 2: [], 3: [] };
  const tight = payTight(s);
  for (const e of [...employees(s)]) {
    const h = hrOf(e);
    // B2 (D-205): an old save's raise request becomes the raise itself.
    if (h.ask?.kind === 'raise') {
      const from = e.salary ?? 0, to = Math.max(from, h.ask.amount ?? from);
      delete h.ask;
      if (to > from) { e.salary = to; h.salaryDay = s.day; h.expect = Math.max(h.expect ?? 0, to); raises.push({ empirianId: e.id, from, to, reason: 'worth' }); }
    }
    // X6 (D-239): what they feel they are worth moves a little towards what is fair.
    const fair = fairSalary(s, e);
    h.expect = Math.round((feltWorth(s, e) + (fair - feltWorth(s, e)) * K().expectWeekly) * 100) / 100;
    // Work anniversaries: the yearly review — unless money is tight (it waits, they understand for a while).
    const years = Math.floor((s.day - (e.hiredDay ?? 1)) / 365);
    h.reviewed ??= years;
    if (years > h.reviewed || h.reviewWait !== undefined) {
      if (tight) h.reviewWait ??= s.day;
      else {
        h.reviewed = years;
        delete h.reviewWait;
        const r = yearlyReview(s, e, years);
        if (r) raises.push({ empirianId: e.id, ...r, reason: 'living' });
      }
    }
    const up = catchUp(s, e);
    if (up) raises.push({ empirianId: e.id, ...up, reason: 'worth' });
    // Promotions: asked once when earned; the request stays open (one reminder), never asked again and again.
    const next = nextTitle(s, e);
    if (!next) delete h.eligibleSince;
    else h.eligibleSince ??= s.day;
    if (h.ask) {
      if (s.day - h.ask.day >= K().promoPatienceDays && !h.reminded) {
        h.reminded = true;
        hrLog(e, s.day, 'hr.log.waiting');
        emit({ type: 'hr_reminder', empirianId: e.id, severity: 'info' });
      }
    } else if (next && h.eligibleSince !== undefined && s.day - h.eligibleSince >= K().promoAskDays
      && (h.askedDay === undefined || s.day - h.askedDay >= K().promoAgainDays) && s.day - (e.hiredDay ?? 1) >= K().askAfterDays) {
      h.ask = { kind: 'promotion', day: s.day, title: next };
      h.askedDay = s.day;
      hrLog(e, s.day, 'hr.log.asked_promo', { amount: 0 });
      emit({ type: 'hr_request', empirianId: e.id, kind: 'promotion', severity: 'important' });
    }
    // Trouble, by levels over time (X6, D-239). An old save's warning keeps its urgency.
    const felt = feltPay(s, e);
    const now: 'pay' | 'mood' | null = felt < K().payLow ? 'pay' : e.morale < K().moodLow ? 'mood' : null;
    if (!h.concern && h.warnDay !== undefined) h.concern = { why: now ?? 'mood', since: h.warnDay - K().urgentDays, told: 3 };
    if (h.concern && !now && felt >= K().payOk && e.morale >= K().moodOk) { delete h.concern; delete h.warnDay; continue; }
    if (!h.concern) {
      if (!now) continue;
      h.concern = { why: now, since: s.day };
    } else if (now) h.concern.why = now;
    const level = concernLevel(s, e);
    if (level >= 2 && (h.concern.told ?? 0) < level) {
      h.concern.told = level as 2 | 3;
      told[level as 2 | 3].push({ empirianId: e.id, why: h.concern.why });
      hrLog(e, s.day, h.concern.why === 'pay' ? 'hr.log.unhappy_pay' : 'hr.log.unhappy');
    }
    if (level < 3) continue;
    // Urgent: four weeks' warning, then — some weeks — they go.
    if (h.warnDay === undefined) { h.warnDay = s.day; continue; }
    if (s.day - h.warnDay < K().quitWarnDays || (h.safeUntil ?? 0) > s.day) continue;
    if (e.team === 'side' && s.secondProjectId && sideTeam(s).length <= 1) continue;
    const chance = h.concern.why === 'pay' ? K().quitChancePay : K().quitChance;
    if (hashUnit(s.seed, e.id, `quit${s.day}`) < chance) resign(s, e, emit);
  }
  for (const level of [3, 2] as const) {
    const people = told[level];
    if (people.length) emit({ type: 'hr_unhappy', empirianId: people[0]!.empirianId, why: people[0]!.why, level, people, severity: 'important' });
  }
  if (raises.length) emit({ type: 'salary_auto', raises, severity: 'info' });
}

/** They leave on their own: no severance, a little sadness in the office. */
export function resign(s: GameState, e: Empirian, emit: EventSink): void {
  remember(s, `resigned:${e.id}`, 'farewell', { key: 'memory.resigned', params: { name: e.name } }, { tone: -1, empirianIds: [e.id] }, emit);
  s.empirians = s.empirians.filter((x) => x.id !== e.id);
  forgetRelations(s, e.id);
  for (const it of s.office.items) if (it.assignedTo === e.id) delete it.assignedTo;
  for (const o of s.empirians) bump(o, -K().resignMorale);
  s.company.reputation = Math.max(0, s.company.reputation - K().resignReputation);
  record(s, { kind: 'team', text: { key: 'ledger.hr.resigned', params: { name: e.name } }, causes: [], tone: -1 });
  emit({ type: 'resigned', empirianId: e.id, severity: 'important' });
  emit({ type: 'office_changed', severity: 'info' });
}

// ------------------------------------------------------------------ comparisons and gaps

/** Hiring this applicant: the weekly payroll before and after, and how they compare with the team. */
export function hireImpact(s: GameState, c: Candidate): { payrollNow: number; payrollAfter: number; skills: Record<SkillId, number> } {
  const now = employees(s).reduce((a, e) => a + (e.salary ?? 0), 0);
  const avg = (k: SkillId) => s.empirians.reduce((a, e) => a + e.skills[k], 0) / Math.max(1, s.empirians.length);
  const skills = Object.fromEntries(SKILLS.map((k) => [k, Math.round((c.baseSkills[k] - avg(k)) * 10) / 10])) as Record<SkillId, number>;
  return { payrollNow: now, payrollAfter: now + c.salary, skills };
}

/** Letting this person go: severance, the weekly saving, the office's mood and the studio's name. */
export function fireImpact(s: GameState, e: Empirian): { severance: number; weekly: number; morale: number; reputation: number } {
  return { severance: (e.salary ?? 0) * SIM_CONFIG.team.severanceWeeks, weekly: e.salary ?? 0, morale: SIM_CONFIG.team.fireMorale, reputation: SIM_CONFIG.team.fireReputation };
}

export type TeamGap = 'no_tester' | 'code_short' | 'design_short' | 'side_no_lead' | 'free_desk' | 'unhappy' | 'requests';

/**
 * What the team is missing right now (the «huecos»), from facts: nobody testing
 * in a team of three or more, much less code or design than the game asks for,
 * a second team without a lead, a desk with nobody, people unhappy or waiting.
 */
export function teamGaps(s: GameState, freeDesks: number, sideLeadName: string | null): TeamGap[] {
  const gaps: TeamGap[] = [];
  const crew = mainTeam(s);
  if (crew.length >= 3 && !s.empirians.some((e) => e.role === 'test')) gaps.push('no_tester');
  const p = getActiveProject(s);
  const focus = p?.focus ?? 0.5;
  const tech = crew.reduce((a, e) => a + e.skills.tech, 0), design = crew.reduce((a, e) => a + e.skills.design, 0);
  const share = tech / Math.max(1, tech + design);
  if (crew.length >= 2 && share < focus - 0.15) gaps.push('code_short');
  if (crew.length >= 2 && share > focus + 0.15) gaps.push('design_short');
  if (sideTeam(s).length && !sideLeadName) gaps.push('side_no_lead');
  if (freeDesks > 0) gaps.push('free_desk');
  if (s.empirians.some((e) => isUnhappy(s, e))) gaps.push('unhappy');
  if (openRequests(s).length) gaps.push('requests');
  return gaps;
}

/** Which gaps this applicant would cover (their strong side, or a lead's experience). */
export function candidateFills(s: GameState, c: Candidate, gaps: TeamGap[]): TeamGap[] {
  const out: TeamGap[] = [];
  if (gaps.includes('code_short') && c.baseSkills.tech >= c.baseSkills.design + 1) out.push('code_short');
  if (gaps.includes('design_short') && c.baseSkills.design >= c.baseSkills.tech + 1) out.push('design_short');
  if (gaps.includes('side_no_lead') && c.baseSkills.management >= K().leadManagement) out.push('side_no_lead');
  if (gaps.includes('no_tester') && c.trait === 'perfectionist') out.push('no_tester');
  return out;
}
