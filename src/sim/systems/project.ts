import { creditHour, dreamSpark } from './crew';
import { marketingKnowFactor } from './knowhow';
import { maybeOfferCrossroads } from './superproduction';
import { book } from './finance';
import { techEffect } from './research';
import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { nextFloat, sampleCount } from '../core/rng';
import type { Empirian, GameState, Project } from '../model/state';
import { getTopic } from '../../content/topics';
import { record } from '../core/ledger';
import { maybeOfferBigIdea } from './decisions';
import { maybeOfferMoment } from './moments';
import { gainTopicXp, gainXp, topicBonus } from './progression';
import { facility, officeEffects, type OfficeEffects } from './office';
import { toolMultiplier } from './world';
import { harmony } from './relations';
import { twoFrontsFactors } from './teams';
import { ambitionCoordination, indieSpark } from './ambition';
import { accrueDebt, debtBugs, debtCeiling, debtSpeed } from './debt';
import { coordinationFactor, crowdingFactor, traitBugs, traitSpeed, workstationEffects } from './team';
import { onBreak } from './routines';
import { featureCeiling, featuresTick } from './features';

const C = SIM_CONFIG;

// ---------------------------------------------------------------------------
// Derived values (pure functions, also used by UI for estimates)
// ---------------------------------------------------------------------------

export function productionProgress(p: Project): number {
  return Math.min(1, (p.workDone.design + p.workDone.tech) / p.requiredPoints);
}

export function plannedDays(p: Project): number {
  return Math.max(1, p.originalDeadlineDay - p.startDay);
}

/** Fit between the chosen focus and the topic's ideal focus: about -1.3 .. +1.0. */
export function fitModifier(p: Project): number {
  const topic = getTopic(p.topicId);
  return 1.0 - 2.5 * Math.abs(p.focus - topic.idealFocus);
}

export function skillFor(e: Empirian, focus: number): number {
  return e.skills.design * (1 - focus) + e.skills.tech * focus;
}

export function qualityCeiling(p: Project, founder: Empirian): number {
  const skill = skillFor(founder, p.focus);
  const mods = p.ceilingMods.reduce((a, m) => a + m.amount, 0);
  const creativity = (founder.skills.creativity - 5) * C.progression.creativityCeiling;
  return Math.max(1, C.quality.baseCeiling + (skill - 5) * 0.35 + creativity + topicBonus(founder, p.topicId) + fitModifier(p) + mods + featureCeiling(p) - mixPenalty(p) - debtCeiling(p) + indieSpark(p));
}

/**
 * The game needs the mix of design and code its focus asks for (AW.E.2): a team
 * that only codes a design-heavy game loses quality. Auto roles keep the mix.
 */
export function mixPenalty(p: Project): number {
  const total = p.workDone.tech + p.workDone.design;
  if (total < C.roles.mixMinWork) return 0;
  const dev = Math.abs(p.workDone.tech / total - p.focus);
  return Math.max(0, dev - C.roles.mixTolerance) * C.roles.mixPenalty;
}

/** Ratio of quality-earning investment to required work (> 1 means extra polish). */
export function investmentRatio(p: Project): number {
  return (p.workDone.design + p.workDone.tech + C.quality.polishWeight * p.polishDone) / p.requiredPoints;
}

/** True quality 0-10 with diminishing returns: ceiling * (1 - e^(-k * ratio)). */
export function trueQuality(p: Project, founder: Empirian): number {
  const q = qualityCeiling(p, founder) * (1 - Math.exp(-C.quality.k * investmentRatio(p)));
  return Math.min(10, q);
}

export function budgetMultiplier(p: Project): number {
  const daily = p.budget / plannedDays(p);
  const devDaily = daily * (1 - C.work.marketingShare);
  const funded = p.spent < p.budget;
  if (!funded) return 1;
  return 1 + C.work.budgetMaxBoost * (1 - Math.exp(-devDaily / C.work.budgetSpendScale));
}

/**
 * Work speed from skill. Softer than linear so experience does not compound
 * into runaway quality (LS.1): level 5 → ×1.0, level 8 → ×1.3, level 2 → ×0.7.
 */
export function skillSpeed(skill: number): number {
  return 1 + C.progression.speedPerLevel * (skill - 5);
}

export function efficiency(e: Empirian): number {
  const t = C.energy.tiredThreshold;
  const energyEff = e.energy >= t ? 1 : 0.55 + (0.45 * e.energy) / t;
  const moraleEff = 0.85 + (0.3 * e.morale) / 100;
  return energyEff * moraleEff;
}

/** Office multiplier for a kind of work (LS.4): computer at the founder's desk + whiteboard. */
export function officeWorkMultiplier(fx: OfficeEffects | null, kind: 'tech' | 'design' | 'concept' | 'mixed', focus = 0.5): number {
  if (!fx) return 1;
  const tech = fx.techSpeed;
  const design = fx.designSpeed * fx.inspiration;
  if (kind === 'tech') return tech;
  if (kind === 'design') return design;
  if (kind === 'concept') return design * (1 + (fx.inspiration - 1) * 0.5);
  return tech * focus + design * (1 - focus);
}

export function pointsPerTick(p: Project, e: Empirian): number {
  return (
    C.work.basePointsPerTick *
    skillSpeed(skillFor(e, p.focus)) *
    (C.pace.workMultiplier[p.pace] ?? 1) *
    budgetMultiplier(p) *
    efficiency(e) *
    traitSpeed(e, p.pace)
  );
}

function bugRate(p: Project, e: Empirian): number {
  const t = C.energy.tiredThreshold;
  const fatigue = e.energy >= t ? 0 : (t - e.energy) / t;
  const mods = p.bugRateMods.reduce((a, m) => a * m.factor, 1);
  const skillMod = 1.25 - e.skills.tech * 0.05; // tech skill 5 => 1.0
  return C.bugs.ratePerTechPoint * (C.pace.bugMultiplier[p.pace] ?? 1) * (1 + fatigue) * mods * skillMod * traitBugs(e) * debtBugs(p);
}

// ---------------------------------------------------------------------------
// Per-tick work
// ---------------------------------------------------------------------------

export function isResting(state: GameState, p: Project): boolean {
  return p.restUntilDay !== undefined && state.day < p.restUntilDay;
}

export function workTick(state: GameState, p: Project, founder: Empirian, emit: EventSink, workers: Empirian[] = state.empirians): void {
  if (p.phase === 'released' || state.pendingDecision) return;
  if (isResting(state, p)) {
    for (const e of workers) e.activity = 'resting';
    return;
  }
  featuresTick(state, p, emit);
  maybeOfferMoment(state, p, founder, emit);
  if (state.pendingDecision) return;
  // Everyone in the studio works on the project (GT.1); coordination costs grow with the team.
  // 0.29.0 (D-089): only the people on the game (the second team may be on something else).
  const coord = coordinationFactor(workers.length) * crowdingFactor(p.size, workers.length) * harmony(state) * ambitionCoordination(state, p) * twoFrontsFactors(state)[0];
  const building = p.phase === 'concept' || p.phase === 'production';
  for (const e of workers) if (!onBreak(state, e)) contribute(state, p, e, founder, emit, coord);
  if (building) maybeOfferBigIdea(state, p, founder, emit);
  if (building) maybeOfferCrossroads(state, p, founder, emit); // 0.36.0 (D-105)
}

/** One working hour of one Empirian on the project. */
function contribute(state: GameState, p: Project, e: Empirian, founder: Empirian, emit: EventSink, coord: number): void {
  const fx = workstationEffects(state, e);
  const basePts = pointsPerTick(p, e) * coord * dreamSpark(state, e, p); // 0.37.0 (D-108): their dream game
  const rngW = state.rng.work;
  creditHour(p, e);

  const role = e.role ?? 'auto';
  // A tester during production hunts bugs early instead of building (AW.E.2).
  // (Someone else must be building, or the game would never get made.)
  const testerNow = role === 'test' && p.phase === 'production' && state.empirians.some((o) => o !== e && (o.role ?? 'auto') !== 'test');
  if (testerNow) testWhileBuilding(state, p, e, basePts * (1 - C.roles.testerBuild) * officeWorkMultiplier(fx, 'tech'), emit);
  if (p.phase === 'concept' || p.phase === 'production') {
    const roll = nextFloat(rngW);
    const isTech = role === 'code' ? true : role === 'design' ? false : roll < p.focus;
    const specialist = role === 'code' || role === 'design' ? C.roles.specialistSpeed : testerNow ? C.roles.testerBuild : 1;
    // Technical debt slows programming down (F3.4).
    const pts = specialist * basePts * (isTech ? debtSpeed(p) : 1) * officeWorkMultiplier(fx, p.phase === 'concept' && !isTech ? 'concept' : isTech ? 'tech' : 'design') * toolMultiplier(state, isTech ? 'tech' : 'design');
    if (isTech) p.workDone.tech += pts;
    else p.workDone.design += pts;
    e.activity = testerNow ? 'testing' : p.phase === 'concept' && nextFloat(rngW) < 0.4 ? 'thinking' : isTech ? 'coding' : 'designing';
    if (!testerNow) emit({ type: 'work', empirianId: e.id, kind: isTech ? 'tech' : 'design', amount: pts, severity: 'info' });
    // Learning by doing (LS.1).
    // Experience comes from hours of practice (1 tick = 1 hour), not from boosted output.
    const hours = 1;
    gainXp(state, e, isTech ? 'tech' : 'design', hours, emit);
    if (p.phase === 'concept') gainXp(state, e, 'creativity', hours * C.progression.conceptCreativity, emit);
    gainTopicXp(e, p.topicId, hours);

    // Bugs come from building things (less while prototyping).
    const techPts = isTech ? pts : pts * 0.3;
    const conceptMod = p.phase === 'concept' ? 0.3 : 1;
    // With a tester reviewing as the game is built, fewer mistakes slip in.
    const review = p.phase === 'production' && hasActiveTester(state) ? C.roles.reviewBugs : 1;
    const newBugs = sampleCount(state.rng.bugs, techPts * bugRate(p, e) * conceptMod * review);
    // Building leaves some technical debt (more in a hurry, less with skill and care).
    if (p.phase === 'production' && isTech) accrueDebt(state, p, e, pts);
    if (newBugs > 0) {
      let hidden = 0;
      for (let i = 0; i < newBugs; i++) if (nextFloat(state.rng.bugs) < C.bugs.hiddenShare) hidden++;
      p.bugs.hidden += hidden;
      p.bugs.known += newBugs - hidden;
      emit({ type: 'bug_created', empirianId: e.id, count: newBugs, severity: 'info' });
    }
    if (p.phase === 'concept' && nextFloat(rngW) < 0.08) {
      emit({ type: 'idea', empirianId: e.id, severity: 'info' });
    }

    const prog = productionProgress(p);
    if (p.phase === 'concept' && prog >= C.work.conceptFraction) {
      p.phase = 'production';
      emit({ type: 'phase_changed', projectId: p.id, phase: p.phase, severity: 'important' });
    } else if (p.phase === 'production' && prog >= 1) {
      p.phase = 'polish';
      record(state, {
        kind: 'production_done',
        text: { key: 'ledger.production_done', params: { project: p.name, day: state.day } },
        causes: [],
        tone: 0,
        projectId: p.id,
      });
      emit({ type: 'phase_changed', projectId: p.id, phase: p.phase, severity: 'important' });
    }
    return;
  }

  // Polish phase: split between testing/fixing and polishing (a tester tests, builders polish).
  const pts = basePts * officeWorkMultiplier(fx, 'mixed', p.focus) * (toolMultiplier(state, 'tech') * p.focus + toolMultiplier(state, 'design') * (1 - p.focus));
  const testFocus = role === 'test' ? 1 : role === 'auto' ? p.testFocus : Math.min(p.testFocus, 0.2);
  // 0.26.0 (D-082): a test lab makes testing go further; a sound booth, polishing.
  let testPts = pts * testFocus * facility(state.office, 'testing') * (1 + techEffect(state, 'testing'));
  const polishPts = (pts - pts * testFocus) * facility(state.office, 'polish');
  if (p.bugs.known > 0 && testPts > 0) {
    const fixed = Math.min(p.bugs.known, sampleCount(state.rng.bugs, testPts / C.bugs.fixCost));
    if (fixed > 0) {
      p.bugs.known -= fixed;
      p.bugs.fixed += fixed;
      emit({ type: 'bug_fixed', empirianId: e.id, count: fixed, severity: 'info' });
    }
    testPts *= 0.5; // half of the effort went into fixing
  }
  if (testPts > 0) {
    p.testingDone += testPts;
    const pFind = 1 - Math.pow(1 - C.bugs.discoverPerTestPoint, testPts);
    const found = Math.min(p.bugs.hidden, sampleCount(state.rng.bugs, p.bugs.hidden * pFind));
    if (found > 0) {
      p.bugs.hidden -= found;
      p.bugs.known += found;
      emit({ type: 'bug_found', empirianId: e.id, count: found, severity: 'info' });
    }
  }
  const qBefore = trueQuality(p, founder);
  p.polishDone += polishPts;
  const hours = 1;
  const testShare = pts > 0 ? Math.min(1, testPts / pts) : 0;
  gainXp(state, e, 'tech', hours * testShare * C.progression.testingTech, emit);
  gainXp(state, e, 'creativity', hours * (1 - testShare) * C.progression.polishCreativity, emit);
  gainXp(state, e, p.focus >= 0.5 ? 'tech' : 'design', hours * (1 - testShare) * 0.5, emit);
  gainTopicXp(e, p.topicId, hours * 0.5);
  if (Math.floor(trueQuality(p, founder) * 2) > Math.floor(qBefore * 2)) {
    emit({ type: 'quality_up', empirianId: e.id, severity: 'info' });
  }
  e.activity = testPts >= polishPts ? 'testing' : nextFloat(rngW) < p.focus ? 'coding' : 'designing';
  emit({ type: 'work', empirianId: e.id, kind: testPts >= polishPts ? 'test' : 'polish', amount: pts, severity: 'info' });
}

/** Someone tests while somebody else builds (AW.E.2). */
export function hasActiveTester(state: GameState): boolean {
  return state.empirians.some((e) => e.role === 'test') && state.empirians.some((e) => (e.role ?? 'auto') !== 'test');
}

/** Early testing during production (AW.E.2): finds and fixes bugs while others build. */
function testWhileBuilding(state: GameState, p: Project, e: Empirian, pts: number, emit: EventSink): void {
  const testPts = pts * facility(state.office, 'testing') * (1 + techEffect(state, 'testing'));
  if (p.bugs.known > 0) {
    const fixed = Math.min(p.bugs.known, sampleCount(state.rng.bugs, testPts / C.bugs.fixCost));
    if (fixed > 0) { p.bugs.known -= fixed; p.bugs.fixed += fixed; emit({ type: 'bug_fixed', empirianId: e.id, count: fixed, severity: 'info' }); }
  }
  const pFind = 1 - Math.pow(1 - C.bugs.discoverPerTestPoint, testPts);
  const found = Math.min(p.bugs.hidden, sampleCount(state.rng.bugs, p.bugs.hidden * pFind));
  if (found > 0) { p.bugs.hidden -= found; p.bugs.known += found; emit({ type: 'bug_found', empirianId: e.id, count: found, severity: 'info' }); }
  emit({ type: 'work', empirianId: e.id, kind: 'test', amount: testPts, severity: 'info' });
  gainXp(state, e, 'tech', C.progression.testingTech, emit);
}

// ---------------------------------------------------------------------------
// Daily step for the active project
// ---------------------------------------------------------------------------

export function projectDay(state: GameState, p: Project): void {
  if (p.phase === 'released') return;
  // Budget spend (development + marketing), spread evenly over the planned days.
  const daily = p.budget / plannedDays(p);
  const spend = Math.max(0, Math.min(daily, p.budget - p.spent));
  if (spend > 0) {
    p.spent += spend;
    book(state, 'budgets', -spend);
    // Marketing saturates: each euro buys less attention the more attention there already is.
    p.hype += (spend * C.work.marketingShare * C.market.hypePerMarketingMoney * marketingKnowFactor(state)) /* EC (D-197): marketing know-how */ / (1 + p.hype / C.market.hypeSaturation);
  }
  // Attention fades over time, faster once the announced date has passed.
  const late = state.day > p.originalDeadlineDay;
  p.hype *= late ? C.market.lateHypeDecayPerDay : C.market.hypeDecayPerDay;
}
