import type { GameState, TextRef } from '../model/state';
import { unlocked } from './progress';
import { getItemDef } from './office';
import { OFFICE_SIZES } from '../../content/officeSizes';
import { nextLegacy } from './legacy';

/**
 * Natural goals (block 1.3, D-063): the next nearby ambition, read from the
 * real state — never a quest log, never a reward. One line in the HUD.
 * The first goal that is still pending wins; when everything is done, none.
 */
export interface Goal {
  id: string;
  text: TextRef;
  /** What tapping the goal opens (the UI decides how). */
  action?: 'new_project' | 'project' | 'decor' | 'contracts' | 'team' | 'story';
}

const released = (s: GameState) => s.projects.filter((p) => p.phase === 'released');
const bestScore = (s: GameState) => Math.max(0, ...released(s).map((p) => p.result?.averageScore ?? 0));
const hasUpgrade = (s: GameState) =>
  s.office.items.some((it) => (it.mounts?.computer && it.mounts.computer !== 'pc_basic') || (it.mounts?.chair && it.mounts.chair !== 'chair_basic') || ['creative'].includes(getItemDef(it.defId).category));

/** Every goal still pending, in order (the first one is the natural next step). */
export function pendingGoals(s: GameState): Goal[] {
  if (!s.setupComplete) return [];
  const active = s.projects.find((p) => p.id === s.activeProjectId);
  const rel = released(s);
  if (!s.projects.length) return [{ id: 'first_game', text: { key: 'goal.first_game' }, action: 'new_project' }];
  if (!rel.length) return [{ id: 'finish_first', text: { key: 'goal.finish_first', params: { name: active?.name ?? '' } }, action: 'project' }];
  if (rel.length === 1 && (rel[0]!.result?.weeklySales.length ?? 0) === 0) return [{ id: 'first_sales', text: { key: 'goal.first_sales' } }];
  const out: Goal[] = [];
  if (unlocked(s, 'equipment') && !hasUpgrade(s) && s.company.money >= 1400) out.push({ id: 'better_pc', text: { key: 'goal.better_pc' }, action: 'decor' });
  if (bestScore(s) < 7) out.push({ id: 'good_review', text: { key: 'goal.good_review' }, action: active ? 'project' : 'new_project' });
  if (unlocked(s, 'contracts') && s.contracts.completed === 0 && !active) out.push({ id: 'first_contract', text: { key: 'goal.first_contract' }, action: 'contracts' });
  if (unlocked(s, 'team') && s.hiring.hired === 0) out.push({ id: 'first_hire', text: { key: 'goal.first_hire' }, action: 'team' });
  if (unlocked(s, 'studio') && !s.projects.some((p) => p.size === 'medium')) out.push({ id: 'medium_game', text: { key: 'goal.medium_game' }, action: active ? undefined : 'new_project' });
  if (bestScore(s) < 8) out.push({ id: 'great_review', text: { key: 'goal.great_review' } });
  if (unlocked(s, 'expansion') && (s.office.size ?? 'room') === 'room') out.push({ id: 'expand', text: { key: 'goal.expand', params: { price: OFFICE_SIZES.studio.price } }, action: 'decor' });
  if (!s.projects.some((p) => p.profile === 'ambitious' && p.phase === 'released')) out.push({ id: 'ambitious', text: { key: 'goal.ambitious' } });
  // 0.25.0 (D-078): then, the long-term ambitions of the studio's legacy.
  const legacy = nextLegacy(s);
  if (legacy) out.push({ ...legacy, action: 'story' });
  return out;
}

/** Days a goal stays in the HUD before another pending one gets its turn (0.28.0, audit). */
export const GOAL_TURN_DAYS = 60;

/**
 * The goal shown in the HUD. 0.28.0 (audit, D-085): if the natural next step has been
 * waiting for a long time (the player chose not to do it), the other pending goals take
 * turns instead of the same line staying for an hour. Nothing is lost: it comes back.
 */
export function nextGoal(s: GameState): Goal | null {
  const all = pendingGoals(s);
  if (!all.length) return null;
  const since = s.company.goalSince;
  if (all.length === 1 || !since || since.id !== all[0]!.id) return all[0]!;
  const waited = s.day - since.day;
  if (waited < GOAL_TURN_DAYS) return all[0]!;
  return all[Math.floor(waited / GOAL_TURN_DAYS) % all.length]!;
}

/** Daily: remember since when the natural next step has been the first pending goal. */
export function goalsDay(s: GameState): void {
  const first = pendingGoals(s)[0];
  if (!first) { delete s.company.goalSince; return; }
  if (s.company.goalSince?.id !== first.id) s.company.goalSince = { id: first.id, day: s.day };
}
