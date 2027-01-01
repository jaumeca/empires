import { dailyCosts } from './funds';
import { book } from './finance';
import { deskComfort } from './desks';
import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { newId, record } from '../core/ledger';
import { nextFloat, nextInt, nextRange, pick } from '../core/rng';
import type { Appearance, Candidate, Empirian, GameState, Hiring, PlacedItem, SkillId, TraitId } from '../model/state';
import { EMPIRIAN_NAMES } from '../../content/names';
import { sanitizeAppearance } from '../../content/appearance';
import { CUSTOM_CHARACTERS, validRoster, type CustomCharacter } from '../../content/customCharacters';
import { founderDesk, getItemDef, officeEffects, type OfficeEffects } from './office';
import { rememberFarewell, rememberHire } from './story';
import { forgetRelations } from './relations';
import { OFFICE_SIZES } from '../../content/officeSizes';
import { unlocked } from './progress';
import { specialtyProfile } from './research';
import { hrLog } from './hrLog';

/**
 * Team growth (GT.1–GT.3): applicants, hiring and firing, weekly salaries,
 * personality traits and the coordination cost of working together.
 * Every number lives in SIM_CONFIG.team.
 */
const K = () => SIM_CONFIG.team;

export const TRAITS: readonly TraitId[] = ['perfectionist', 'night_owl', 'sociable', 'curious'];

export function createHiring(): Hiring {
  return { candidates: [], nextRefreshDay: 1, hired: 0, salariesPaid: 0 };
}

/** How many people the current office holds besides the founder (AW.E.1). */
export function maxEmployees(state: GameState): number {
  return OFFICE_SIZES[state.office.size ?? 'room'].maxEmployees;
}

export function employees(state: GameState): Empirian[] {
  return state.empirians.filter((e) => e.id !== state.founderId);
}

/** Hiring opens once the studio has shipped something (a game or a contract). */
/** Hiring opens with the "team" unlock (D-062): a contract delivered, two launches, or one launch and money to pay salaries. */
export function hiringUnlocked(state: GameState): boolean {
  return unlocked(state, 'team');
}

/** Desks with computer and chair that nobody uses (the founder takes the best unassigned one). */
export function freeWorkstations(state: GameState): PlacedItem[] {
  const fd = founderDesk(state.office);
  return state.office.items.filter((it) => getItemDef(it.defId).category === 'desk' && it.mounts?.computer && it.mounts?.chair && !it.assignedTo && it !== fd);
}

export function deskOf(state: GameState, e: Empirian): PlacedItem | null {
  if (e.id === state.founderId) return founderDesk(state.office);
  return state.office.items.find((it) => it.assignedTo === e.id) ?? null;
}

/** Office effects as felt by one Empirian: shared items + their own computer and chair. */
export function workstationEffects(state: GameState, e: Empirian): OfficeEffects {
  const fx = officeEffects(state.office);
  // D-133: a desk made personal tires its owner a little less.
  if (e.id === state.founderId) return { ...fx, fatigue: fx.fatigue * deskComfort(state, e, deskOf(state, e)) };
  const desk = deskOf(state, e);
  const pc = desk?.mounts?.computer ? getItemDef(desk.mounts.computer).effects ?? {} : {};
  const chair = desk?.mounts?.chair ? getItemDef(desk.mounts.chair).effects ?? {} : {};
  return { ...fx, techSpeed: desk ? pc.techSpeed ?? 1 : 0.6, designSpeed: desk ? pc.designSpeed ?? 1 : 0.6, fatigue: (chair.fatigue ?? 1) * deskComfort(state, e, desk) };
}

/** Per-person work factor: two people are not twice as fast (GT.3). */
export function coordinationFactor(teamSize: number): number {
  return 1 / (1 + K().coordination * Math.max(0, teamSize - 1));
}

/**
 * 0.36.0 (D-104): too many hands on a small game. Output keeps growing with
 * people (never drops), but past the game's room each extra person adds little.
 * Returned as a multiplier on everyone's work.
 */
export function crowdingFactor(size: string | undefined, people: number): number {
  const cap = size ? K().crowdCap[size] : undefined;
  if (cap === undefined || people <= cap) return 1;
  const out = (n: number) => n * coordinationFactor(n);
  const eff = out(cap) + K().crowdShare * (out(people) - out(cap));
  return eff / out(people);
}

export function teamSize(state: GameState): number {
  return state.empirians.length;
}

// ------------------------------------------------------------------ traits

export function traitSpeed(e: Empirian, pace: string): number {
  const T = K().traits;
  switch (e.trait) {
    case 'perfectionist': return T.perfectionist.speed;
    case 'night_owl': return pace === 'crunch' ? T.night_owl.crunchSpeed : 1;
    case 'sociable': return T.sociable.speed;
    case 'curious': return T.curious.speed;
    default: return 1;
  }
}
export function traitBugs(e: Empirian): number {
  return e.trait === 'perfectionist' ? K().traits.perfectionist.bugs : 1;
}
export function traitDrain(e: Empirian): number {
  return e.trait === 'night_owl' ? K().traits.night_owl.drain : 1;
}
export function traitXp(e: Empirian): number {
  return e.trait === 'curious' ? K().traits.curious.xp : 1;
}
/** Extra morale target for everyone when a sociable person is on the team (does not stack). */
export function teamMoraleBonus(state: GameState): number {
  return state.empirians.some((e) => e.trait === 'sociable') ? K().traits.sociable.teamMorale : 0;
}

// -------------------------------------------------------------- applicants

export function makeCandidate(state: GameState, roster: readonly CustomCharacter[] = CUSTOM_CHARACTERS): Candidate {
  const r = state.rng.hiring;
  // B8 (D-211): now and then, one of the hand-made characters (never twice). With none (as shipped), no draw at
  // all: the random sequence — and every other outcome — is exactly the same as before.
  if (roster.length) {
    const used = new Set([...state.empirians.map((e) => e.customId), ...state.hiring.candidates.map((c) => c.customId), ...(state.hiring.customSeen ?? [])]);
    const free = validRoster(roster).filter((c) => !used.has(c.id));
    if (free.length && nextFloat(r) < K().customChance) return customCandidate(state, pick(r, free));
  }
  // 0.36.0 (D-103): a known specialty draws applicants of its kind.
  const lean = specialtyProfile(state);
  const profile = lean && nextFloat(r) < SIM_CONFIG.tree.specialtyApplicant ? lean : pick(r, ['coder', 'designer', 'generalist'] as const);
  const lvl = (lo: number, hi: number) => Math.round(nextRange(r, lo, hi) * 2) / 2;
  const strong = () => lvl(4, 7.5);
  const weak = () => lvl(2, 4.5);
  const mid = () => lvl(3, 6);
  const baseSkills: Record<SkillId, number> = {
    tech: profile === 'coder' ? strong() : profile === 'designer' ? weak() : mid(),
    design: profile === 'designer' ? strong() : profile === 'coder' ? weak() : mid(),
    creativity: lvl(3, 6.5),
    management: lvl(2, 5),
  };
  const avg = (Math.max(baseSkills.tech, baseSkills.design) + (baseSkills.tech + baseSkills.design) / 2) / 2;
  const salary = Math.round(((K().salaryBase + K().salaryPerLevel * (avg - 3)) * livingCost(state) * nextRange(r, 0.9, 1.1)) / 10) * 10;
  const taken = new Set([...state.empirians.map((e) => e.name), ...state.hiring.candidates.map((c) => c.name)]);
  const names = EMPIRIAN_NAMES.filter((n) => !taken.has(n));
  return {
    id: newId(state, 'H'),
    name: pick(r, names.length ? names : EMPIRIAN_NAMES),
    appearance: suitFor(candidateLooks({
      skin: nextInt(r, 0, 7), hairStyle: nextInt(r, 0, 13), hairColor: nextInt(r, 0, 11), top: nextInt(r, 0, 7),
      topColor: nextInt(r, 0, 9), pantsColor: nextInt(r, 0, 5), accessory: nextFloat(r) < 0.5 ? 0 : nextInt(r, 1, 5),
    }), baseSkills.management),
    baseSkills,
    trait: pick(r, TRAITS),
    salary: Math.max(200, salary),
    expiresDay: state.day + nextInt(r, K().candidateDays[0], K().candidateDays[1]),
  };
}

/** Daily: applicants expire; every two weeks new ones arrive (once hiring is unlocked). */
export function hiringDay(state: GameState, emit: EventSink): void {
  const h = state.hiring;
  h.candidates = h.candidates.filter((c) => c.expiresDay > state.day);
  if (!hiringUnlocked(state) || state.day < h.nextRefreshDay) return;
  h.nextRefreshDay = state.day + K().refreshDays;
  if (employees(state).length >= maxEmployees(state)) return;
  let added = 0;
  while (h.candidates.length < K().candidatesPerRefresh) { h.candidates.push(makeCandidate(state)); added++; }
  if (added) emit({ type: 'candidates_arrived', count: added, severity: 'important' });
}

// ---------------------------------------------------------------- commands

export function hire(state: GameState, candidateId: string, emit: EventSink): string | null {
  const c = state.hiring.candidates.find((x) => x.id === candidateId);
  if (!c) return 'candidate_gone';
  if (employees(state).length >= maxEmployees(state)) return 'team_full';
  const desk = freeWorkstations(state)[0];
  if (!desk) return 'no_free_desk';
  if (state.company.money < c.salary) return 'not_enough_money';
  // D-137: a new salary only with money for the fixed costs (this salary included) of the next days.
  if (state.company.money < (dailyCosts(state) + c.salary / 7) * SIM_CONFIG.funds.reserveDays) return 'hire_reserve';
  const id = newId(state, 'E');
  const e: Empirian = {
    id, name: c.name, appearance: { ...c.appearance },
    skills: { ...c.baseSkills }, baseSkills: { ...c.baseSkills },
    xp: { tech: 0, design: 0, creativity: 0, management: 0 }, topicXp: {},
    energy: SIM_CONFIG.energy.max, morale: K().hireMorale, activity: 'idle',
    salary: c.salary, trait: c.trait, hiredDay: state.day,
    ...(c.customId ? { customId: c.customId } : {}),
  };
  state.empirians.push(e);
  desk.assignedTo = id;
  state.hiring.candidates = state.hiring.candidates.filter((x) => x.id !== c.id);
  state.hiring.hired += 1;
  hrLog(e, state.day, 'hr.log.hired', { salary: e.salary! }); // M7
  e.hr = { deal: Math.round(Math.min(1, e.salary! / Math.max(1, marketSalary(state, e))) * 1000) / 1000, expect: e.salary! }; // X6 (D-239): what they agreed on is what they feel they are worth
  record(state, { kind: 'team', text: { key: 'ledger.team.hired', params: { name: e.name, salary: e.salary!, trait: e.trait! } }, causes: [], tone: 0 });
  rememberHire(state, e, emit);
  e.activity = 'celebrating';
  emit({ type: 'hired', empirianId: id, severity: 'important' });
  emit({ type: 'office_changed', severity: 'info' });
  return null;
}

export function fire(state: GameState, empirianId: string, emit: EventSink): string | null {
  // 0.30.0 (D-090): the second team's game cannot be left without anyone.
  { const e0 = state.empirians.find((x) => x.id === empirianId); if (e0?.team === 'side' && state.secondProjectId && state.empirians.filter((x) => x.team === 'side').length <= 1) return 'second_game_needs_team'; }
  if (empirianId === state.founderId) return 'cannot_fire_founder';
  const e = state.empirians.find((x) => x.id === empirianId);
  if (!e) return 'unknown_empirian';
  rememberFarewell(state, e, emit);
  const severance = (e.salary ?? 0) * K().severanceWeeks;
  book(state, 'salaries', -severance);
  state.empirians = state.empirians.filter((x) => x.id !== empirianId);
  forgetRelations(state, empirianId);
  for (const it of state.office.items) if (it.assignedTo === empirianId) delete it.assignedTo;
  for (const o of state.empirians) o.morale = Math.max(0, o.morale - K().fireMorale);
  state.company.reputation = Math.max(0, state.company.reputation - K().fireReputation);
  record(state, { kind: 'team', text: { key: 'ledger.team.fired', params: { name: e.name, severance } }, causes: [], tone: -1 });
  emit({ type: 'fired', empirianId, severity: 'important' });
  emit({ type: 'office_changed', severity: 'info' });
  return null;
}

/**
 * 0.31.0 (D-092): what an employee is worth today — their skills (as when hired)
 * at a studio this famous (a renowned studio pays its people more).
 */
export function marketSalary(state: GameState, e: Empirian): number {
  const avg = (Math.max(e.skills.tech, e.skills.design) + (e.skills.tech + e.skills.design) / 2) / 2;
  const base = (K().salaryBase + K().salaryPerLevel * (avg - 3)) * livingCost(state);
  return Math.max(200, Math.round((base * (1 + SIM_CONFIG.economy.salaryFame * (state.company.reputation / 100))) / 10) * 10);
}

/** B2 (D-205): what living costs this year against year 1 (+2 % a year, compounded). */
export function livingCost(state: GameState): number {
  const year = Math.floor((Math.max(1, state.day) - 1) / 365);
  return Math.pow(1 + (SIM_CONFIG.economy.inflation ?? 0), year);
}

/**
 * Yearly review on each work anniversary: the salary rises to what they are worth (never down).
 * Returns the change (null: none). B2 (D-205): the weekly payday groups these into one notice.
 */
export function reviewSalary(state: GameState, e: Empirian): { from: number; to: number } | null {
  if (!SIM_CONFIG.economy.salaryReview || e.id === state.founderId || e.salary === undefined) return null;
  // B2 (D-205): what they are worth today on the terms they were hired on (their «deal»), so a veteran
  // never jumps to full market value at once (that made letting people go and hiring anew pay off).
  const deal = e.hr?.deal ?? Math.min(1, e.salary / Math.max(1, marketSalary(state, e)));
  const worth = Math.round((marketSalary(state, e) * deal) / 10) * 10;
  if (worth <= e.salary) return null;
  const from = e.salary;
  e.salary = worth;
  e.morale = Math.min(100, e.morale + 4);
  if (e.hr?.ask?.kind === 'raise') delete e.hr.ask; // an old save's request: the review answers it
  const h = (e.hr ??= {});
  h.deal = deal;
  h.salaryDay = state.day;
  hrLog(e, state.day, 'hr.log.review', { from, to: worth });
  record(state, { kind: 'team', text: { key: 'ledger.team.raise', params: { name: e.name, from, salary: worth } }, causes: [], tone: 0 });
  return { from, to: worth };
}

export function salaryReview(state: GameState, e: Empirian, emit: EventSink): void {
  const r = reviewSalary(state, e);
  if (r) emit({ type: 'salary_raise', empirianId: e.id, salary: r.to, severity: 'info' });
}

/** Weekly payroll (called on the weekly boundary). */
export function payroll(state: GameState): number {
  let total = 0;
  for (const e of employees(state)) total += e.salary ?? 0;
  if (total > 0) {
    book(state, 'salaries', -total);
    state.hiring.salariesPaid += total;
  }
  return total;
}

/**
 * D-130: applicants get the new looks (beard styles, glasses, brows) derived
 * from what was drawn, with no extra draws, so the random sequence (and every
 * other outcome) is the same as before; nextInt uses one draw whatever its range.
 */
/** B8 (D-211): a hand-made character as an applicant (salary by the same rule as everyone's). */
function customCandidate(state: GameState, c: CustomCharacter): Candidate {
  const r = state.rng.hiring;
  const avg = (Math.max(c.skills.tech, c.skills.design) + (c.skills.tech + c.skills.design) / 2) / 2;
  const salary = Math.round(((K().salaryBase + K().salaryPerLevel * (avg - 3)) * livingCost(state)) / 10) * 10;
  (state.hiring.customSeen ??= []).push(c.id);
  return {
    id: newId(state, 'H'), name: c.name, appearance: { ...c.appearance } as Appearance, baseSkills: { ...c.skills }, trait: c.trait,
    salary: Math.max(200, salary), expiresDay: state.day + nextInt(r, K().candidateDays[0], K().candidateDays[1]), customId: c.id,
  };
}

/**
 * B8 (D-211): some applicants come in a suit — about half of those with a head for management, decided from
 * the top already drawn (no extra draw: every other outcome stays the same).
 */
export const SUIT_TOP = 8;
function suitFor(a: Appearance, management: number): Appearance {
  if (management >= K().suitManagement && a.top < 4) a.top = SUIT_TOP;
  return a;
}

function candidateLooks(a: Appearance): Appearance {
  const n = sanitizeAppearance(a); // legacy accessory 1/4/5 → glasses/beard slots
  if (n.beard) n.beard = 1 + ((a.hairColor + a.top * 3) % 8);
  if (n.glasses) n.glasses = 1 + ((a.skin + a.topColor) % 4);
  n.brows = (a.skin + a.pantsColor) % 4;
  return n;
}
