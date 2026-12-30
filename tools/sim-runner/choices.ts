import type { Command } from '../../src/sim/commands';
import { Game } from '../../src/sim/game';
import { MOMENT_DEFAULTS } from '../../src/sim/autoplay';
import type { Empirian, PendingDecision } from '../../src/sim/model/state';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { demandFactor } from '../../src/sim/systems/world';
import { TOPICS, getTopic } from '../../src/content/topics';

/**
 * D-231: plays one game from a given plan in a fixed studio and reports its score and the money a fixed
 * time after starting it (so a longer game pays its longer wages). Used by choices.report.ts and
 * tests/sim/choices.test.ts (paired seeds: the same studio and market for every plan).
 */
export interface ChoiceStudio { team: number; size: 'small' | 'medium'; days: number; horizon: number }
export const TEAM_MEDIUM: ChoiceStudio = { team: 3, size: 'medium', days: 105, horizon: 420 };
export const SOLO_SMALL: ChoiceStudio = { team: 1, size: 'small', days: 56, horizon: 420 };

export type Start = Extract<Command, { type: 'start_project' }>;

function neutral(d: PendingDecision): string {
  if (d.kind === 'big_idea') return 'keep';
  if (d.kind === 'deadline') return 'release';
  if (d.kind === 'super_crossroads') return 'hold';
  const def = MOMENT_DEFAULTS[d.kind];
  if (def && d.options.some((o) => o.id === def)) return def;
  return d.options.find((o) => ['keep', 'hold', 'carry_on', 'skip', 'decline'].includes(o.id))?.id ?? d.options[0]!.id;
}

/** A founder (and `team − 1` copies) with everything open, 80 000 € and some fame, after two months of market. */
function studio(seed: number, st: ChoiceStudio): Game {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'C', companyName: 'C', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 80000;
  g.state.company.reputation = 30;
  const f = g.state.empirians[0]!;
  for (let i = 1; i < st.team; i++) { const c = JSON.parse(JSON.stringify(f)) as Empirian; g.state.empirians.push({ ...c, id: `E-c${i}`, name: `C${i}`, hiredDay: 1, salary: 400 }); }
  // A few weeks for the market to move (trends, crowded topics) — differs by seed.
  for (let i = 0; i < 60 * 8; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: neutral(d) }); else g.tick(); }
  return g;
}

/** The sensible base plan: space farm at its ideal focus, a normal budget and price for the size. */
export const basePlan = (st: ChoiceStudio, topicId = 'space-farm'): Start => ({ type: 'start_project', name: 'Choice', topicId, size: st.size, focus: getTopic(topicId).idealFocus, budget: st.size === 'small' ? 1500 : 4000, days: st.days, price: st.size === 'small' ? 14.99 : 19.99 });

/** Topics from the most to the least wanted right now. */
export const rankedTopics = (g: Game) => TOPICS.map((t) => t.id).sort((a, b) => demandFactor(g.state, b) - demandFactor(g.state, a));

export interface ChoiceResult { score: number; money: number; units: number }

/** Plays the plan (`make` may read the studio, e.g. the market) and returns its score and money at the horizon; null if it cannot start. */
export function playChoice(seed: number, st: ChoiceStudio, make: (g: Game) => Start, onFail?: (error: string) => void): ChoiceResult | null {
  const g = studio(seed, st);
  const s = g.state;
  const r = g.dispatch(make(g));
  if (!r.ok) { onFail?.(r.error ?? '?'); return null; }
  const pid = s.activeProjectId!;
  const m0 = s.company.money, d0 = s.day;
  for (let guard = 0; guard < st.horizon * 8 + 20000 && s.day < d0 + st.horizon; guard++) {
    const d = s.pendingDecision;
    if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: neutral(d) }); continue; }
    const p = getProject(s, pid)!;
    if (p.phase !== 'released' && p.openEndedSince !== undefined && s.day >= p.openEndedSince + 7) { g.dispatch({ type: 'release', projectId: pid }); continue; }
    g.tick();
  }
  const p = getProject(s, pid)!;
  return { score: p.result?.averageScore ?? NaN, money: s.company.money - m0, units: p.result?.totalUnits ?? 0 };
}
