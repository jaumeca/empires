import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import type { GameState, UnlockId } from '../model/state';
import { remember } from './story';
import { OFFICE_SIZES } from '../../content/officeSizes';
import { getItemDef } from './office';

/**
 * Progression (D-062, docs/PROGRESSION.md): the studio starts small and the
 * game reveals its systems as real milestones are reached. Nothing is removed;
 * only WHEN it is presented changes. Each unlock is permanent once reached
 * (stored in `state.progress.seen`) and is also granted by evidence that the
 * player already used it (old saves never lose anything).
 */
export const UNLOCKS: readonly UnlockId[] = ['equipment', 'planning', 'newspaper', 'contracts', 'team', 'studio', 'expansion', 'products', 'bigproduction', 'direction', 'teams', 'research', 'platforms', 'label', 'commissions', 'distribution', 'superproduction'];

// B5 (D-208): a minigame counts as half a game for the milestones (no unlocking by churning out minis).
const released = (s: GameState) => Math.floor(s.projects.filter((p) => p.phase === 'released').reduce((a, p) => a + (p.size === 'mini' ? SIM_CONFIG.mini.milestoneWeight : 1), 0));
const M = () => SIM_CONFIG.milestones;
const mediumOut = (s: GameState) => s.projects.filter((p) => p.phase === 'released' && p.size === 'medium');
const bought = (s: GameState, cats: string[]) => s.office.items.some((it) => cats.includes(getItemDef(it.defId).category) && !['pc_basic', 'chair_basic'].includes(it.defId))
  || s.office.items.some((it) => (it.mounts?.computer && it.mounts.computer !== 'pc_basic') || (it.mounts?.chair && it.mounts.chair !== 'chair_basic'));

/** The milestone (or evidence of use) behind each unlock. */
const MET: Record<UnlockId, (s: GameState) => boolean> = {
  equipment: (s) => s.projects.some((p) => p.phase !== 'concept') || bought(s, ['computer', 'chair', 'creative']),
  planning: (s) => released(s) >= 1 || s.projects.some((p) => (p.features ?? []).length > 0),
  newspaper: (s) => released(s) >= 1,
  contracts: (s) => s.projects.some((p) => (p.result?.weeklySales.length ?? 0) >= 1) || s.contracts.completed > 0 || !!s.contracts.active,
  // 0.28.0 (audit): no longer "one game and 15 000 €" — it arrived together with three other unlocks at the first launch.
  team: (s) => released(s) >= 2 || s.contracts.completed >= 1 || s.hiring.hired > 0 || s.empirians.length > 1,
  // M6: several small games first (was 2).
  studio: (s) => released(s) >= M().studioGames || s.projects.some((p) => p.size === 'medium' || p.prototype),
  // GT.6: two games out and one of them past its launch weeks (it has a later life to look after).
  products: (s) => (released(s) >= 2 && s.projects.some((p) => (p.result?.weeklySales.length ?? 0) >= SIM_CONFIG.market.salesWeeks)) || !!s.support || s.projects.some((p) => !!p.result?.support),
  // 0.26.0 (D-080): a good medium game out and a team of three — or a big production already made.
  // M6: a studio with a record: games out, medium ones among them (one good), and a team.
  bigproduction: (s) => (released(s) >= M().bigGames && mediumOut(s).length >= M().bigMedium && mediumOut(s).some((p) => (p.result?.averageScore ?? 0) >= M().bigScore) && s.empirians.length >= SIM_CONFIG.big.minTeam) || s.projects.some((p) => p.size === 'large'),
  // 0.28.0 (D-086): creative direction, once the studio has some experience (four games out) — or already used.
  direction: (s) => released(s) >= M().directionGames || s.projects.some((p) => !!p.direction),
  // 0.29.0 (D-089): a second team, with three people and something else to do (contracts are available).
  teams: (s) => (s.empirians.length >= 3 && MET.contracts(s)) || s.empirians.some((e) => e.team === 'side'),
  // 0.30.0 (D-091): research, for a consolidated studio (a bigger office and five games out) — or already used.
  research: (s) => ((s.office.size ?? 'room') !== 'room' && released(s) >= M().researchGames) || !!s.research || !!s.company.tech,
  // 0.34.0 (D-099): other platforms, from the third game (or already used).
  platforms: (s) => released(s) >= M().platformsGames || s.projects.some((p) => !!p.platforms),
  // 0.37.0 (D-109): an indie label, for a studio with a name (eight games out and a good reputation) — or already used.
  label: (s) => (released(s) >= SIM_CONFIG.label.unlockGames && s.company.reputation >= SIM_CONFIG.label.unlockRep) || (s.company.label?.bets.length ?? 0) > 0,
  // 0.38.0 (D-112): publishers commission games from a studio with some track record (three games out) — or already used.
  commissions: (s) => (released(s) >= SIM_CONFIG.commissions.unlockGames && s.company.reputation >= SIM_CONFIG.commissions.unlockRep) || s.projects.some((p) => !!p.commission),
  // 0.38.0 (D-113): distributors abroad notice a studio with four games out and a name — or already used.
  distribution: (s) => (released(s) >= SIM_CONFIG.distribution.unlockGames && s.company.reputation >= SIM_CONFIG.distribution.unlockRep) || s.projects.some((p) => !!p.result?.territories),
  // B5 (D-208): the top of the size ladder is presented in year 5 to a studio with a career behind it (its needs show).
  superproduction: (s) => released(s) >= M().superGames || s.projects.some((p) => !!p.big?.super),
  expansion: (s) => released(s) >= M().expansionGames || (s.office.size ?? 'room') !== 'room' || (s.empirians.length - 1 >= OFFICE_SIZES.room.maxEmployees && (s.hiring.hired > 0)),
};

/** M6: what a game size still needs, in plain facts (for concrete requirement texts). */
export interface Need { kind: 'games' | 'medium' | 'score' | 'team' | 'year'; need: number; have: number; ok: boolean }
export function sizeNeeds(s: GameState, size: 'medium' | 'large'): Need[] {
  const n = (kind: Need['kind'], need: number, have: number): Need => ({ kind, need, have, ok: have >= need });
  if (size === 'medium') return [n('games', M().studioGames, released(s))];
  const best = Math.max(0, ...mediumOut(s).map((p) => p.result?.averageScore ?? 0));
  const year = Math.floor(s.day / 365) + 1;
  return [n('games', M().bigGames, released(s)), n('medium', M().bigMedium, mediumOut(s).length), n('score', M().bigScore, Math.round(best * 10) / 10), n('team', SIM_CONFIG.big.minTeam, s.empirians.length), ...(unlockYear('bigproduction') > 1 ? [n('year', unlockYear('bigproduction'), year)] : [])];
}

/**
 * M6 (tests and tools): mark one unlock as reached, silently. Harnesses about a
 * mechanic (a medium game's balance…) use it instead of playing the milestone first;
 * before M6 starting a medium game counted as evidence and opened it at once.
 */
export function grantUnlock(state: GameState, id: UnlockId): void {
  const p = (state.progress ??= { seen: [], days: {} });
  if (!p.seen.includes(id)) p.seen = [...p.seen, id];
}

/** B5 (D-208): the year of the game an unlock waits for, besides its milestone (1 = from the start). */
export function unlockYear(id: UnlockId): number {
  return M().minYear[id] ?? 1;
}
const yearReady = (s: GameState, id: UnlockId) => s.day >= (unlockYear(id) - 1) * 365;
const reached = (s: GameState, id: UnlockId) => MET[id](s) && yearReady(s, id);

export function unlocked(state: GameState, id: UnlockId): boolean {
  return (state.progress?.seen ?? []).includes(id) || reached(state, id);
}

/** Unlocks already reached, without announcing them (new progress for older saves). */
export function reachedUnlocks(state: GameState): UnlockId[] {
  return UNLOCKS.filter((id) => reached(state, id));
}

/** Days an unlock shows its "new" dot. */
export const NEW_DAYS = 3;
export function isFresh(state: GameState, id: UnlockId): boolean {
  const d = state.progress?.days?.[id];
  return d !== undefined && state.day - d < NEW_DAYS;
}

/**
 * Called every tick: announce what has just been unlocked — never while a
 * decision is pending (it waits), once, remembered in the Story.
 */
export function progressTick(state: GameState, emit: EventSink): void {
  if (!state.setupComplete || state.pendingDecision) return;
  const p = (state.progress ??= { seen: [], days: {} });
  for (const id of UNLOCKS) {
    if (p.seen.includes(id) || !reached(state, id)) continue;
    p.seen = [...p.seen, id];
    p.days = { ...(p.days ?? {}), [id]: state.day };
    remember(state, `unlock:${id}`, 'unlock', { key: `memory.unlock.${id}` }, { tone: 1 }, emit);
    emit({ type: 'unlock', unlockId: id, severity: 'important' });
  }
}

/** Tests/debug: open every unlock (as an experienced studio would have). */
export function unlockAll(state: GameState): void {
  state.progress = { seen: [...UNLOCKS], days: { ...(state.progress?.days ?? {}) }, allPcs: true };
}
