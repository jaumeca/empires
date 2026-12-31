import { grantUnlock, unlockAll } from './systems/progress';
import type { Pace } from './config';
import { Game } from './game';
import type { Command } from './commands';
import type { GameState, ProjectSize } from './model/state';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from './state';

/**
 * Headless helper that plays one full project with a fixed policy.
 * Used by tests and by tools/sim-runner for balance analysis. No rendering.
 */
export interface AutoplayPlan {
  seed: number;
  topicId?: string;
  size?: ProjectSize;
  focus?: number;
  budget?: number;
  days?: number;
  price?: number;
  pace?: Pace;
  testFocus?: number;
  bigIdea?: 'approve' | 'simple' | 'postpone' | 'keep';
  /** Commands run right after founder setup (e.g. office purchases). */
  setup?: Command[];
  /** Open every unlock and computer model first (tests of a mechanic, not of when it unlocks). */
  unlockAll?: boolean;
  /** Starting money override (tests of spending decisions). */
  money?: number;
  /** Answers to contextual moments by kind (defaults are the neutral options). */
  moments?: Partial<Record<string, string>>;
  /** Human-like burst: switch to crunch when this many days remain before the deadline. */
  crunchLastDays?: number;
  /** Rest policy: switch to relaxed pace while energy is below this, back to `pace` above +25. */
  restBelowEnergy?: number;
  /** At the deadline: release or extend. */
  atDeadline?: 'release' | 'extend7' | 'extend14' | 'wait';
  /** D-138: with «wait», publish this many days after the date passed (with the Publish button). */
  waitDays?: number;
  /** Weeks to keep simulating after release so sales accrue. */
  weeksAfter?: number;
}

export interface AutoplayResult {
  state: GameState;
  game: Game;
  score: number;
  revenue: number;
  units: number;
  shippedBugs: number;
  profit: number;
  releaseDay: number;
}


export const MOMENT_DEFAULTS: Record<string, string> = {
  exhausted: 'rest', running_late: 'carry_on', polish_plan: 'balanced',
  streamer_preview: 'decline', rival_similar: 'differentiate', critical_bug: 'patch_later', unexpected_idea: 'save',
  team_idea: 'save', contract_change: 'paid', game_fair: 'skip', influential_review: 'decline', team_debate: 'both', training_request: 'not_now',
  feature_trouble: 'push', prototype_result: 'fix', tech_shortcut: 'proper', debt_review: 'patch', scope_idea: 'keep',
  office_or_project: 'neither', old_game_revival: 'carry_on', expo: 'skip',
  focus_split: 'both', final_stretch: 'keep', // G4 (D-235)
};

/** Picks the autoplay answer for any pending decision. */
function answerFor(kind: string, plan: Omit<AutoplayPlan, 'seed'>, extensions: number): string {
  if (kind === 'big_idea') return plan.bigIdea ?? 'keep';
  if (kind === 'deadline') return extensions >= 2 ? 'release' : (plan.atDeadline ?? 'release');
  if (kind === 'polish_plan' && !plan.moments?.polish_plan && plan.testFocus !== undefined) return plan.testFocus >= 0.8 ? 'test' : plan.testFocus <= 0.3 ? 'improve' : 'balanced';
  return plan.moments?.[kind] ?? MOMENT_DEFAULTS[kind] ?? 'keep';
}

export function autoplay(plan: AutoplayPlan): AutoplayResult {
  const game = new Game(createNewGame(plan.seed));
  const startMoney = plan.money ?? game.state.company.money;
  must(game.dispatch({ type: 'setup_founder', name: 'Test', companyName: 'Test Studio', appearance: DEFAULT_APPEARANCE }));
  if (plan.money !== undefined) game.state.company.money = plan.money;
  if (plan.unlockAll) unlockAll(game.state);
  // M6: a plan about a medium game is about that game, not about earning the size first.
  if (plan.size && plan.size !== 'small' && plan.size !== 'mini') grantUnlock(game.state, 'studio');
  for (const c of plan.setup ?? []) must(game.dispatch(c));
  must(
    game.dispatch({
      type: 'start_project',
      name: 'Autoplay',
      topicId: plan.topicId ?? 'space-farm',
      size: plan.size ?? 'small',
      focus: plan.focus ?? 0.35,
      budget: plan.budget ?? 1500,
      days: plan.days ?? 42,
      price: plan.price ?? 9.99,
    }),
  );
  if (plan.pace || plan.testFocus !== undefined) {
    must(game.dispatch({ type: 'adjust_project', pace: plan.pace, testFocus: plan.testFocus }));
  }
  const projectId = game.state.activeProjectId!;
  let guard = 0;
  let shippedBugs = 0;
  while (game.state.activeProjectId && guard++ < 20000) {
    const d = game.state.pendingDecision;
    if (d) {
      const extensions = getProject(game.state, projectId)!.decisionsTaken.filter((x) => x.startsWith('deadline:extend')).length;
      const finalOpt = answerFor(d.kind, plan, extensions);
      if (d.kind === 'deadline' && finalOpt === 'release') {
        const p = getProject(game.state, projectId)!;
        shippedBugs = p.bugs.hidden + p.bugs.known;
      }
      must(game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: finalOpt }));
      // An exact testFocus in the plan wins over the coarse polish-plan answer.
      if (d.kind === 'polish_plan' && plan.testFocus !== undefined) game.dispatch({ type: 'adjust_project', testFocus: plan.testFocus });
      continue;
    }
    const open = getProject(game.state, projectId)!;
    if (open.openEndedSince !== undefined && game.state.day >= open.openEndedSince + (plan.waitDays ?? 0)) {
      shippedBugs = open.bugs.hidden + open.bugs.known;
      must(game.dispatch({ type: 'release', projectId }));
      continue;
    }
    if (game.state.tick % 8 === 0 && (plan.crunchLastDays || plan.restBelowEnergy)) {
      const p = getProject(game.state, projectId)!;
      const e = game.state.empirians[0]!.energy;
      const base = plan.pace ?? 'normal';
      let want = base;
      if (plan.crunchLastDays && p.deadlineDay - game.state.day <= plan.crunchLastDays && p.phase !== 'polish') want = 'crunch';
      if (plan.restBelowEnergy && (e < plan.restBelowEnergy || (p.pace === 'relaxed' && e < plan.restBelowEnergy + 25))) want = 'relaxed';
      if (want !== p.pace) game.dispatch({ type: 'adjust_project', pace: want });
    }
    hrAuto(game);
    game.tick();
  }
  const releaseDay = game.state.day;
  const weeks = plan.weeksAfter ?? 11;
  for (let i = 0; i < weeks * 7 * 8; i++) answerOrTick(game, plan);
  const p = getProject(game.state, projectId)!;
  const r = p.result!;
  return {
    state: game.state,
    game,
    score: r.averageScore,
    revenue: r.revenue,
    units: r.totalUnits,
    shippedBugs,
    profit: game.state.company.money - startMoney,
    releaseDay,
  };
}

/** Answers a pending decision (dynamic events can happen between projects) or advances one tick. */
function answerOrTick(game: Game, plan: Omit<AutoplayPlan, 'seed'>): void {
  const d = game.state.pendingDecision;
  if (d) must(game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: answerFor(d.kind, plan, 2) }));
  else { hrAuto(game); game.tick(); }
}

function must(res: { ok: boolean; error?: string }): void {
  if (!res.ok) throw new Error(`Command failed: ${res.error}`);
}

/**
 * Plays `projects` consecutive games with a policy function (career mode).
 * Returns the game for inspection. Used by long-game tests and balance reports.
 */
export function autoplayCareer(
  seed: number,
  projects: number,
  policy: (i: number, state: GameState) => Omit<AutoplayPlan, 'seed' | 'weeksAfter'> = () => ({}),
  restDaysBetween = 7,
): { game: Game; scores: number[]; moneyAfter: number[] } {
  const game = new Game(createNewGame(seed));
  must(game.dispatch({ type: 'setup_founder', name: 'Test', companyName: 'Test Studio', appearance: DEFAULT_APPEARANCE }));
  const scores: number[] = [];
  const moneyAfter: number[] = [];
  for (let i = 0; i < projects; i++) {
    const plan = policy(i, game.state);
    if (plan.size && plan.size !== 'small' && plan.size !== 'mini') grantUnlock(game.state, 'studio'); // M6 (see autoplay)
    const money = Math.max(0, game.state.company.money);
    const r = game.dispatch({
      type: 'start_project', name: `P${i}`, topicId: plan.topicId ?? 'space-farm', size: plan.size ?? 'small', focus: plan.focus ?? 0.35,
      budget: Math.min(plan.budget ?? 1500, money), days: plan.days ?? 42, price: plan.price ?? 9.99,
    });
    if (!r.ok) break;
    if (plan.pace || plan.testFocus !== undefined) game.dispatch({ type: 'adjust_project', pace: plan.pace, testFocus: plan.testFocus });
    const pid = game.state.activeProjectId!;
    let guard = 0;
    while (game.state.activeProjectId && guard++ < 50000) {
      const d = game.state.pendingDecision;
      if (d) {
        const p = getProject(game.state, pid)!;
        const ext = p.decisionsTaken.filter((x) => x.startsWith('deadline:extend')).length;
        const opt = answerFor(d.kind, plan, ext);
        must(game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: opt }));
        continue;
      }
      hrAuto(game);
      game.tick();
    }
    for (let k = 0; k < restDaysBetween * 8; k++) answerOrTick(game, plan);
    scores.push(getProject(game.state, pid)!.result!.averageScore);
    moneyAfter.push(game.state.company.money);
  }
  return { game, scores, moneyAfter };
}

/** M7: an automated player says yes to raise and promotion requests (a fair boss). */
function hrAuto(game: Game): void {
  for (const e of game.state.empirians) if (e.hr?.ask) game.dispatch({ type: 'answer_request', empirianId: e.id, answer: 'accept' });
}
