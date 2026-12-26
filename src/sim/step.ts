import { lessonsDay } from './systems/lessons';
import { engineDay } from './systems/engine';
import { computersDay } from './systems/computers';
import { book, closeYear } from './systems/finance';
import { record } from './core/ledger';
import { researchTick, techMomentsDay, techUpkeep, topicsDay } from './systems/research';
import { guideDay } from './systems/tutorial';
import { careerDay, favouriteDay } from './systems/careerPath';
import { hrWeek, payMoodShift } from './systems/hr';
import { gameWorkers, mainTeam, secondGameLead, sideActivity, sideTeam, twoFrontsFactors } from './systems/teams';
import { legacyDay } from './systems/legacy';
import { goalsDay } from './systems/goals';
import { SIM_CONFIG } from './config';
import type { EventSink } from './core/events';
import type { GameState } from './model/state';
import { getActiveProject, getFounder, getSecondProject } from './state';
import { isResting, projectDay, workTick } from './systems/project';
import { maybeDeadlineDecision, openEndedDay } from './systems/decisions';
import { marketWeek } from './systems/market';
import { applyScheduled, maybeTriggerEvent } from './systems/events';
import { contractsDay, contractTick } from './systems/contracts';
import { gainXp } from './systems/progression';
import { ambianceLevel, officeEffects } from './systems/office';
import { storyDay } from './systems/story';
import { movesDay } from './systems/moves';
import { accrueDay, billsWarning, closeIncomeWeek, loanWeek, notePayday, payOffice, redDay } from './systems/funds';
import { ensureDesks } from './systems/desks';
import { petsDay, petsTick } from './systems/pets';
import { OFFICE_SIZES } from '../content/officeSizes';
import { onBreak, routinesTick } from './systems/routines';
import { harmony, relationsDay } from './systems/relations';
import { progressTick } from './systems/progress';
import { productsWeek, supportTick } from './systems/products';
import { inspirationDay } from './systems/inspiration';
import { labelDay } from './systems/label';
import { commissionsDay } from './systems/commissions';
import { distributionDay } from './systems/distribution';
import { museumDay } from './systems/museum';
import { afterlifeWeek } from './systems/afterlife';
import { promotionsDay } from './systems/reactions';
import { coordinationFactor, hiringDay, payroll, teamMoraleBonus, traitDrain, workstationEffects } from './systems/team';

const C = SIM_CONFIG;

/** Advances the simulation by exactly one tick (one working hour). Pure w.r.t. inputs. */
export function step(state: GameState, emit: EventSink): void {
  const founder = getFounder(state);
  const project = getActiveProject(state);

  // Short breaks first (AW.B): who is on a break this hour doesn't work.
  routinesTick(state, emit);

  const contract = state.contracts.active;
  // 0.29.0 (D-089): a second activity next to the game, with the second team only.
  const side = sideActivity(state);
  const gameTeam = gameWorkers(state);
  // 0.30.0 (D-090): the second team's own game always goes on, whatever the main team is doing.
  const p2 = getSecondProject(state);
  if (p2 && p2.phase !== 'released') {
    const crew = sideTeam(state);
    workTick(state, p2, secondGameLead(state), emit, crew);
    if (!state.pendingDecision && !isResting(state, p2)) for (const e of crew) {
      if (onBreak(state, e)) continue;
      e.energy = Math.max(0, e.energy - (C.energy.drainPerTick[p2.pace] ?? 0.7) * workstationEffects(state, e).fatigue * traitDrain(e));
    }
  }
  // With a second game, the other activities are the main team's (the second team is busy).
  const others = p2 ? mainTeam(state) : state.empirians;
  if (project) {
    workTick(state, project, founder, emit, gameTeam);
    if (side && side !== 'game' && !state.pendingDecision) {
      const crew = sideTeam(state);
      const coord = coordinationFactor(crew.length) * harmony(state) * twoFrontsFactors(state)[1];
      for (const e of crew) {
        if (onBreak(state, e)) continue;
        if (side === 'contract' && state.contracts.active) contractTick(state, e, emit, coord);
        else if (side === 'support' && state.support) supportTick(state, e, emit, coord);
        else if (side === 'research' && state.research) researchTick(state, e, emit, coord);
        e.energy = Math.max(0, e.energy - (C.energy.drainPerTick.normal ?? 0.85) * workstationEffects(state, e).fatigue * traitDrain(e));
      }
    }
  } else if (state.research && !state.pendingDecision && !contract && !state.support) {
    // 0.30.0 (D-091): with no game in progress, the team researches together.
    const coord = coordinationFactor(others.length) * harmony(state);
    for (const e of others) {
      if (onBreak(state, e) || !state.research) continue;
      researchTick(state, e, emit, coord);
      e.energy = Math.max(0, e.energy - (C.energy.drainPerTick.normal ?? 0.85) * workstationEffects(state, e).fatigue * traitDrain(e));
    }
  } else if (contract && !state.pendingDecision) {
    // The whole team works on the contract (GT.1) — the main team, if the second one has its own game.
    const coord = coordinationFactor(others.length) * harmony(state);
    for (const e of others) {
      if (onBreak(state, e)) continue;
      contractTick(state, e, emit, coord);
      e.energy = Math.max(0, e.energy - (C.energy.drainPerTick.normal ?? 0.85) * workstationEffects(state, e).fatigue * traitDrain(e));
    }
  } else if (state.support && !state.pendingDecision) {
    // GT.6: the whole team looks after a released product (patch or update) — the main team, if the second one has its own game.
    const coord = coordinationFactor(others.length) * harmony(state);
    for (const e of others) {
      if (onBreak(state, e) || !state.support) continue;
      supportTick(state, e, emit, coord);
      e.energy = Math.max(0, e.energy - (C.energy.drainPerTick.normal ?? 0.85) * workstationEffects(state, e).fatigue * traitDrain(e));
    }
  } else if (!state.pendingDecision) {
    // Nothing to do: back to idle (a celebration lasts until the next 2-day mark).
    for (const e of others) if (!onBreak(state, e) && (e.activity !== 'celebrating' || state.tick % (C.ticksPerDay * 2) === 0)) e.activity = 'idle';
  }

  // Energy drains while working (not while waiting for a decision).
  if (project && !state.pendingDecision && !isResting(state, project)) {
    for (const e of gameTeam) {
      if (onBreak(state, e)) continue;
      const before = e.energy;
      const mgmt = e.id === founder.id ? 1 - Math.max(0, e.skills.management - 5) * C.progression.managementFatigue : 1;
      const chair = workstationEffects(state, e).fatigue;
      e.energy = Math.max(0, e.energy - (C.energy.drainPerTick[project.pace] ?? 0.7) * mgmt * chair * traitDrain(e));
      if (before >= 25 && e.energy < 25) emit({ type: 'energy_low', empirianId: e.id, severity: 'important' });
    }
  }

  state.tick += 1;
  // Progression (D-062): announce what the studio has just unlocked.
  progressTick(state, emit);

  petsTick(state); // 0.43.0 (D-153): pets tire and rest; they never touch anyone's work
  if (state.tick % C.ticksPerDay === 0) dayBoundary(state, emit);
}

function dayBoundary(state: GameState, emit: EventSink): void {
  const founder = getFounder(state);
  const project = getActiveProject(state);

  state.day += 1;
  petsDay(state);
  // M5 (0.42.0): living costs, rent, upkeep and tools go on the week's bill, paid on payday.
  accrueDay(state);
  const fx = officeEffects(state.office);
  const resting = !!project && isResting(state, project);
  const working = !!project || !!state.contracts.active || !!state.support;
  const relaxedBonus = resting ? 8 : project?.pace === 'relaxed' ? 2 : working ? 0 : 6;
  // A good place to rest helps every night, and much more on days off (LS.4).
  const restBonus = fx.rest * (resting || !working ? 1.5 : 0.5);
  // The office atmosphere pulls morale towards a target (decoration, diminishing returns; a sociable colleague helps).
  const target = C.office.moraleBase + C.office.moraleFromAmbiance * ambianceLevel(fx.ambiance) + teamMoraleBonus(state);
  for (const e of state.empirians) {
    e.energy = Math.min(C.energy.max, e.energy + C.energy.overnightRecovery + relaxedBonus + restBonus);
    if (!project) e.morale = Math.min(100, e.morale + 0.5);
    // Coffee on working mornings (paid every day through upkeep).
    if (project && !resting && fx.coffee > 0 && e.energy < C.energy.max) {
      e.energy = Math.min(C.energy.max, e.energy + fx.coffee);
      emit({ type: 'coffee', empirianId: e.id, severity: 'info' });
    }
    e.morale += (target + payMoodShift(state, e) - e.morale) * C.office.moraleDrift; // M7: pay against worth
  }
  // Running costs of the office (electricity, coffee…), rent (AW.E.1) and tools (0.30.0): accrued above, paid weekly (M5).

  if (project) {
    if (project.phase !== 'released') gainXp(state, founder, 'management', C.progression.managementPerProjectDay, emit);
    projectDay(state, project);
    maybeDeadlineDecision(state, project, founder, emit);
    openEndedDay(state, project, emit); // D-138
  }
  // 0.30.0 (D-090): the second team's game has its own budget, interest and deadline.
  const second = getSecondProject(state);
  if (second && second.phase !== 'released') {
    projectDay(state, second);
    maybeDeadlineDecision(state, second, secondGameLead(state), emit);
    openEndedDay(state, second, emit);
  }
  contractsDay(state, emit);
  labelDay(state, emit); // 0.37.0 (D-109)
  commissionsDay(state, emit); // 0.38.0 (D-112)
  distributionDay(state, emit); // 0.38.0 (D-113)
  museumDay(state, emit); // 0.38.0 (D-117)
  hiringDay(state, emit);
  movesDay(state, emit); // Prerelease 1 (D-132)
  // D-133: the editor's history ends with the day at the latest; every desk keeps a valid owner.
  if (state.office.history && state.office.history.tick !== state.tick) delete state.office.history;
  delete state.office.lastChange;
  ensureDesks(state);
  // Relationships (E.3): a working day together, mentoring, tension fading.
  relationsDay(state, (!!project && !resting && project.phase !== 'released') || (!project && (!!state.contracts.active || !!state.support)), emit, project?.pace === 'crunch' && !resting);
  storyDay(state, emit);
  lessonsDay(state, emit); // Prerelease 1 (D-135)
  topicsDay(state, emit); // D-140
  techMomentsDay(state, emit); // B5 (D-208)
  guideDay(state); // B6 (D-209)
  computersDay(state, emit); // M3
  engineDay(state, emit); // HW (D-189)
  careerDay(state, emit);
  promotionsDay(state, emit); // 0.37.0 (D-110)
  favouriteDay(state, emit);
  legacyDay(state, emit);
  goalsDay(state);
  // 0.31.0 (D-092): the year's books close (profit, tax) on the first day of the next one.
  closeYear(state, emit, (year, profit, tax) => record(state, { kind: 'finance', text: { key: tax ? 'ledger.year_closed_tax' : 'ledger.year_closed', params: { year, profit, tax } }, causes: [], tone: profit >= 0 ? 1 : -1 }));
  inspirationDay(state, emit);
  if (state.contracts.active) gainXp(state, founder, 'management', C.progression.managementPerProjectDay, emit);
  applyScheduled(state, emit);
  maybeTriggerEvent(state, emit);
  if ((state.day - 1) % 7 === 0) {
    afterlifeWeek(state, emit); // 0.38.0 (D-118)
    marketWeek(state, emit);
    productsWeek(state, emit);
    // M5: payday — salaries, the office's week, living costs and the loans' instalments.
    notePayday(state);
    const paid = payroll(state);
    if (paid > 0) emit({ type: 'payroll', total: paid, severity: 'info' });
    const office = payOffice(state);
    const loans = loanWeek(state, emit); // D-137 → M5: several loans
    const all = paid + office.office + office.living + loans;
    if (all > 0) emit({ type: 'bills_paid', salaries: paid, office: office.office, living: office.living, loans, total: all, severity: 'info' });
    closeIncomeWeek(state);
    hrWeek(state, emit); // M7: requests, warnings, people leaving
  }
  billsWarning(state, emit); // M5: a couple of days before a payday the money will not cover
  redDay(state, emit); // D-137: in the red, never an automatic bankruptcy
  if (state.company.money < 500 && state.company.money + C.economy.dailyLivingCost >= 500) {
    emit({ type: 'money_low', severity: 'important' });
  }
  emit({ type: 'day_started', day: state.day, severity: 'info' });
}
