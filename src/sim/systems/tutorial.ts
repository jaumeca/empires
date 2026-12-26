import type { GameState, Tutorial } from '../model/state';
import type { ItemDef } from '../../content/officeItems';
import { SIM_CONFIG } from '../config';
import { unlocked } from './progress';
import { hwBranchesOpen } from './research';

/**
 * In-game tutorial (AW.A). The simulation only stores progress; the UI shows
 * the guidance. Each step completes from a real fact of the game (or, for
 * purely visual steps, a mark the UI records through a command), so a player
 * who does something on their own is recognised and never asked to repeat it.
 */
export const TUTORIAL_STEPS = [
  'founder', 'meet', 'speed', 'first_game', 'progress', 'decision', 'release', 'reviews', 'decorate', 'story', 'hiring',
] as const;
export type TutorialStep = (typeof TUTORIAL_STEPS)[number];

/** Steps the UI completes with a mark (they have no simulation fact). */
export const MARK_STEPS: readonly TutorialStep[] = ['meet', 'speed', 'progress', 'reviews', 'story', 'hiring'];

function counts(state: GameState): Tutorial['base'] {
  return {
    projects: state.projects.length,
    released: state.projects.filter((p) => p.phase === 'released').length,
    decisions: state.projects.reduce((a, p) => a + p.decisionsTaken.length, 0),
    purchases: state.ledger.filter((l) => l.kind === 'office' && (l.text.key === 'ledger.office.bought' || l.text.key === 'ledger.office.kit')).length, // B3: a ready-made zone counts
  };
}

export function createTutorial(): Tutorial {
  return { active: true, marks: [], base: { projects: 0, released: 0, decisions: 0, purchases: 0 }, moments: [] };
}

/**
 * B6 (D-209): while the guide teaches decorating, the first piece (up to `tutorial.giftMax`, not a desk) is a gift:
 * the player buys and places something without spending. Once.
 */
export function tutorialGift(state: GameState, def: ItemDef): boolean {
  const t = state.tutorial;
  return t.active && !t.gift && currentStep(state) === 'decorate' && def.category !== 'desk' && def.price <= SIM_CONFIG.tutorial.giftMax;
}

/** B6 (D-209): the guide comes back once at each milestone, and takes the player there. */
export const GUIDE_MOMENTS = ['move', 'tech', 'consoles', 'teams'] as const;
export type GuideMoment = (typeof GUIDE_MOMENTS)[number];
const MOMENT_MET: Record<GuideMoment, (s: GameState) => boolean> = {
  move: (s) => !!s.office.moveOffer, // the first move the studio can make
  tech: (s) => unlocked(s, 'research'),
  consoles: (s) => unlocked(s, 'research') && hwBranchesOpen(s),
  teams: (s) => unlocked(s, 'teams'),
};

/** The milestone guide to show now (never while the first guide is still teaching), or null. */
export function guideMoment(state: GameState): GuideMoment | null {
  if (!state.setupComplete || state.pendingDecision || (state.tutorial.active && currentStep(state) !== null)) return null;
  const seen = state.tutorial.moments;
  if (!seen) return null;
  return GUIDE_MOMENTS.find((m) => !seen.includes(m) && MOMENT_MET[m](state)) ?? null;
}

/** Daily: an older save takes the milestones it already passed as seen (no flood of old guides). */
export function guideDay(state: GameState): void {
  if (!state.tutorial.moments) state.tutorial.moments = GUIDE_MOMENTS.filter((m) => MOMENT_MET[m](state));
}

/** Days a look-around step (meet the founder, the speeds) keeps asking once the first game is under way. */
const LOOK_AROUND_DAYS = 5;

export function stepDone(state: GameState, step: TutorialStep): boolean {
  const t = state.tutorial;
  const c = counts(state);
  const active = state.projects.find((p) => p.id === state.activeProjectId);
  // Pulido: look-around steps give way when the player has moved on — they never block the rest of the guide.
  const firstStart = state.projects.slice(t.base.projects).reduce<number | null>((a, p) => (a === null || p.startDay < a ? p.startDay : a), null);
  switch (step) {
    case 'meet':
    case 'speed': return t.marks.includes(step) || (firstStart !== null && state.day - firstStart >= LOOK_AROUND_DAYS);
    case 'story': return t.marks.includes(step) || c.released >= t.base.released + 2;
    case 'hiring': return t.marks.includes(step) || state.hiring.hired > 0;
    case 'founder': return state.setupComplete;
    case 'first_game': return c.projects > t.base.projects;
    case 'progress': return t.marks.includes('progress') || (!!active && state.day - active.startDay >= 6) || c.released > t.base.released;
    case 'decision': return c.decisions > t.base.decisions;
    case 'release': return c.released > t.base.released;
    case 'decorate': return c.purchases > t.base.purchases;
    default: return t.marks.includes(step);
  }
}

/** The step to show now, or null when the tutorial is skipped or finished. */
export function currentStep(state: GameState): TutorialStep | null {
  if (!state.tutorial.active) return null;
  return TUTORIAL_STEPS.find((s) => !stepDone(state, s)) ?? null;
}

export function tutorialProgress(state: GameState): { done: number; total: number } {
  return { done: TUTORIAL_STEPS.filter((s) => stepDone(state, s)).length, total: TUTORIAL_STEPS.length };
}

export function tutorialCommand(state: GameState, action: 'mark' | 'skip' | 'restart' | 'finish' | 'moment', step?: string): string | null {
  const t = state.tutorial;
  switch (action) {
    case 'moment':
      if (!step || !(GUIDE_MOMENTS as readonly string[]).includes(step)) return 'unknown_step';
      t.moments = [...new Set([...(t.moments ?? []), step])];
      return null;
    case 'mark':
      if (!step || !(MARK_STEPS as readonly string[]).includes(step)) return 'unknown_step';
      if (!t.marks.includes(step)) t.marks.push(step);
      return null;
    case 'skip':
      t.active = false;
      return null;
    case 'restart':
      state.tutorial = { active: true, marks: [], base: counts(state), moments: t.moments, gift: t.gift };
      return null;
    case 'finish':
      if (currentStep(state) !== null) return 'tutorial_not_done';
      t.active = false;
      t.finishedDay = state.day;
      return null;
  }
}
