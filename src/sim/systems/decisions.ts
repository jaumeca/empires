import { resolveCrossroads } from './superproduction';
import { hashUnit } from './features';
import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { nextFloat } from '../core/rng';
import { newId, record } from '../core/ledger';
import type { Empirian, GameState, PendingDecision, Project, TextRef } from '../model/state';
import { noteDecision } from './insight';
import { productionProgress } from './project';
import { releaseProject } from './market';
import { resolveMoment } from './moments';
import { EVENT_KINDS, resolveEvent } from './events';
import { gainXp } from './progression';

/**
 * Decisive Moments for the MVP. They are triggered by real simulation state
 * (progress, deadline) and every option has concrete, recorded consequences.
 */

const k = (key: string): TextRef => ({ key });

export function maybeOfferBigIdea(state: GameState, p: Project, founder: Empirian, emit: EventSink): void {
  if (p.bigIdeaOffered || p.phase !== 'production' || state.pendingDecision) return;
  if (productionProgress(p) < 0.45) return;
  p.bigIdeaOffered = true;
  // 0.28.0 (D-085): fewer repeated interruptions — always in the first games, then in about half of them.
  if (state.projects.filter((q) => q.result).length >= 3 && hashUnit(state.seed, p.id, 'big-idea') >= 0.5) return;
  const extraDays = p.size === 'mini' ? 7 : p.size === 'small' ? 10 : 14;
  const decision: PendingDecision = {
    id: newId(state, 'D'),
    kind: 'big_idea',
    projectId: p.id,
    speakerId: founder.id,
    text: { key: 'decision.big_idea.text', params: { project: p.name, days: extraDays } },
    options: [
      { id: 'approve', label: { key: 'decision.big_idea.approve', params: { days: extraDays } }, hints: [k('hint.quality_up2_probable'), k('hint.cost_delay'), k('hint.complexity_bugs')] },
      { id: 'simple', label: k('decision.big_idea.simple'), hints: [k('hint.quality_up_some'), { key: 'hint.plus_days', params: { days: Math.round(extraDays / 3) } }, k('hint.bugs_up_rush')] },
      // 0.45.0 (A5): «save it» really keeps the idea for the next game, for two days of notes now.
      { id: 'postpone', label: k('decision.big_idea.postpone'), hints: [k('hint.next_project_better'), k('hint.lose_2_days'), k('hint.morale_up_little')] },
      { id: 'keep', label: k('decision.big_idea.keep'), hints: [k('hint.no_changes'), k('hint.morale_down')] },
    ],
    createdTick: state.tick,
  };
  state.pendingDecision = decision;
  founder.activity = 'raising_hand';
  emit({ type: 'idea', empirianId: founder.id, severity: 'info' });
  emit({ type: 'decision_requested', decisionId: decision.id, severity: 'decisive' });
}

export function maybeDeadlineDecision(state: GameState, p: Project, founder: Empirian, emit: EventSink): void {
  if (state.pendingDecision || p.phase === 'released' || state.day < p.deadlineDay || p.openEndedSince !== undefined) return;
  const prog = productionProgress(p);
  const unfinished = prog < 1;
  const decision: PendingDecision = {
    id: newId(state, 'D'),
    kind: 'deadline',
    projectId: p.id,
    speakerId: founder.id,
    text: unfinished
      ? { key: 'decision.deadline.unfinished', params: { project: p.name, pct: Math.round(prog * 100) / 100 } }
      : { key: 'decision.deadline.ready', params: { project: p.name, bugs: p.bugs.known } },
    options: [
      { id: 'release', label: k('decision.deadline.release'), hints: unfinished ? [k('hint.incomplete_reviews_down'), k('hint.no_more_costs')] : [k('hint.hidden_bugs_may_ship')] },
      { id: 'extend7', label: k('decision.deadline.extend7'), hints: [k('hint.more_polish'), k('hint.cost_up'), k('hint.interest_down')] },
      { id: 'extend14', label: k('decision.deadline.extend14'), hints: [k('hint.much_more_polish'), k('hint.cost_up2'), k('hint.interest_down2')] },
      // D-138: no date at all — keep working and publish with the «Publish» button whenever it is ready.
      { id: 'wait', label: k('decision.deadline.wait'), hints: [k('hint.publish_when_ready'), k('hint.cost_salaries'), k('hint.interest_fades'), ...(p.deal?.dueDay || p.commission ? [k('hint.deal_late')] : [])] },
    ],
    createdTick: state.tick,
  };
  state.pendingDecision = decision;
  founder.activity = 'raising_hand';
  emit({ type: 'decision_requested', decisionId: decision.id, severity: 'decisive' });
}

/** D-138: a game with no date — a gentle reminder every month (a note, never a window). */
export function openEndedDay(state: GameState, p: Project, emit: EventSink): void {
  if (p.phase === 'released' || p.openEndedSince === undefined) return;
  const days = state.day - p.openEndedSince;
  if (days > 0 && days % SIM_CONFIG.launch.openEndedReminder === 0) emit({ type: 'open_ended', projectId: p.id, days: state.day - p.originalDeadlineDay, severity: 'info' });
}

export function resolveDecision(
  state: GameState,
  decisionId: string,
  optionId: string,
  emit: EventSink,
): { ok: true } | { ok: false; error: string } {
  const d = state.pendingDecision;
  if (!d || d.id !== decisionId) return { ok: false, error: 'no_pending_decision' };
  const chosen = d.options.find((o) => o.id === optionId);
  if (!chosen) return { ok: false, error: 'invalid_option' };
  // G1 (D-232): an option shown as unavailable (its reason on screen) cannot be chosen.
  if (chosen.disabledReason) return { ok: false, error: 'option_unavailable' };
  noteDecision(state, d, optionId); // X3 (D-241): the studio learns what it lives
  // M7: whoever raised it may have left the studio since; the founder answers then (never a stuck decision).
  const founder = state.empirians.find((e) => e.id === d.speakerId) ?? state.empirians.find((e) => e.id === state.founderId);
  if (founder && EVENT_KINDS.includes(d.kind)) {
    // Dynamic events (LS.7) may not involve an active project.
    state.pendingDecision = null;
    founder.activity = 'idle'; // the speaker (founder or an employee) lowers their hand
    // Deciding is the founder's job, whoever raised the question.
    const boss = state.empirians.find((e) => e.id === state.founderId) ?? founder;
    gainXp(state, boss, 'management', SIM_CONFIG.progression.managementPerDecision, emit);
    // It counts as a decision taken during the current project (tutorial, history).
    state.projects.find((x) => x.id === state.activeProjectId)?.decisionsTaken.push(`${d.kind}:${optionId}`);
    resolveEvent(state, d, optionId, founder, emit);
    emit({ type: 'decision_resolved', decisionId, optionId, severity: 'info' });
    return { ok: true };
  }
  // 0.30.0 (D-090): the decision's own project (two games may be in development).
  const p = state.projects.find((x) => x.id === (d.projectId ?? state.activeProjectId));
  if (!p || !founder) return { ok: false, error: 'no_active_project' };

  state.pendingDecision = null;
  founder.activity = 'idle'; // the speaker lowers their hand
  // Moments may be raised by an employee (F3.4); deciding is still the founder's job.
  const boss = state.empirians.find((e) => e.id === state.founderId) ?? founder;
  gainXp(state, boss, 'management', SIM_CONFIG.progression.managementPerDecision, emit);
  p.decisionsTaken.push(`${d.kind}:${optionId}`);

  if (resolveMoment(state, p, boss, d.kind, optionId, d.context)) {
    // handled by systems/moments.ts
  } else if (d.kind === 'super_crossroads') {
    resolveCrossroads(state, p, optionId); // 0.36.0 (D-105)
  } else if (d.kind === 'big_idea') {
    const extraDays = p.size === 'mini' ? 7 : p.size === 'small' ? 10 : 14;
    if (optionId === 'approve') {
      const cfg = SIM_CONFIG.bigIdea.approve;
      const id = record(state, { kind: 'decision', text: { key: 'ledger.big_idea.approve', params: { days: extraDays } }, causes: [], tone: 1, projectId: p.id });
      // The idea may land brilliantly or only partly: the roll is seeded (events stream).
      const hit = nextFloat(state.rng.events) < cfg.hitChance + Math.max(0, founder.skills.creativity - 5) * SIM_CONFIG.progression.creativityBigIdea;
      p.requiredPoints *= cfg.work;
      p.deadlineDay += extraDays;
      p.ceilingMods.push({ amount: hit ? cfg.ceilingHit : cfg.ceilingMiss, causeId: id });
      if (Number(cfg.bugFactor) !== 1) p.bugRateMods.push({ factor: cfg.bugFactor, causeId: id });
      founder.morale = Math.min(100, founder.morale + 8);
    } else if (optionId === 'simple') {
      const cfg = SIM_CONFIG.bigIdea.simple;
      const id = record(state, { kind: 'decision', text: k('ledger.big_idea.simple'), causes: [], tone: 0, projectId: p.id });
      p.requiredPoints *= cfg.work;
      p.deadlineDay += Math.round(extraDays / 3);
      p.ceilingMods.push({ amount: cfg.ceiling, causeId: id });
      p.bugRateMods.push({ factor: cfg.bugFactor, causeId: id });
    } else if (optionId === 'postpone') {
      // 0.45.0 (A5): it was a promise nothing ever kept (the same result as «keep» once the team rested).
      // Now the idea really waits for the next game, like any saved idea — writing it down takes two days.
      const cfg = SIM_CONFIG.bigIdea.postpone;
      const id = record(state, { kind: 'decision', text: k('ledger.big_idea.postpone'), causes: [], tone: 0, projectId: p.id });
      state.company.savedIdeas = [...(state.company.savedIdeas ?? []), id];
      p.requiredPoints += cfg.notesDays * SIM_CONFIG.ticksPerDay * 0.9;
      founder.morale = Math.min(100, founder.morale + cfg.morale);
    } else {
      record(state, { kind: 'decision', text: k('ledger.big_idea.keep'), causes: [], tone: -1, projectId: p.id });
      founder.morale = Math.max(0, founder.morale - 10);
    }
  } else if (d.kind === 'deadline') {
    if (optionId === 'release') {
      emit({ type: 'decision_resolved', decisionId, optionId, severity: 'info' });
      releaseProject(state, p, founder, emit);
      return { ok: true };
    }
    if (optionId === 'wait') {
      p.openEndedSince = state.day;
      record(state, { kind: 'delay', text: { key: 'ledger.open_ended', params: { project: p.name } }, causes: [], tone: -1, projectId: p.id });
      emit({ type: 'decision_resolved', decisionId, optionId, severity: 'info' });
      return { ok: true };
    }
    const days = optionId === 'extend7' ? 7 : 14;
    record(state, { kind: 'delay', text: { key: 'ledger.delay', params: { days } }, causes: [], tone: -1, projectId: p.id });
    p.deadlineDay = state.day + days;
  }
  emit({ type: 'decision_resolved', decisionId, optionId, severity: 'info' });
  return { ok: true };
}
