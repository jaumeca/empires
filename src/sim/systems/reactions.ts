import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import type { Empirian, GameState, Project } from '../model/state';
import { careerRank, dreamOf, favouriteOf, type CareerRank } from './careerPath';
import { remember } from './story';
import { gameWorkers, sideTeam } from './teams';

/**
 * 0.37.0 (D-110): Empirians react to what happens to THEM, from their own
 * history — never at random, never with a window:
 * - **Promotions:** reaching senior, veteran or legend is remembered and
 *   celebrated (a little morale, a cheer in the office).
 * - **A new game:** whoever dreams of its genre, or makes the sequel of their
 *   favourite game, starts happy; whoever was stung by a flop of the same
 *   genre starts wary (and gets over it when this one goes well).
 * - **Team changes:** moving someone onto a game of their dream genre pleases
 *   them; pulling them off one mid-production hurts; being moved back and forth
 *   (three times in a month) frustrates anyone.
 * Small morale changes (a few points), a gesture and a bubble; memories only
 * for milestones.
 */
const K = () => SIM_CONFIG.reactions;
const RANK_ORDER: Record<CareerRank, number> = { newcomer: 0, junior: 1, senior: 2, veteran: 3, legend: 4 };
const bump = (e: Empirian, d: number) => { e.morale = Math.max(0, Math.min(100, e.morale + d)); };

/** Who will make this game (its team), at the moment it starts. */
export function teamOf(s: GameState, p: Project): Empirian[] {
  return p.id === s.secondProjectId ? sideTeam(s) : gameWorkers(s);
}

/** Daily: a step up in someone's career. The first look is silent (old saves, new hires). */
export function promotionsDay(s: GameState, emit: EventSink): void {
  for (const e of s.empirians) {
    if (e.id === s.founderId) continue;
    const rank = careerRank(s, e);
    const seen = e.rankSeen;
    e.rankSeen = rank;
    if (!seen || RANK_ORDER[rank] <= RANK_ORDER[seen] || RANK_ORDER[rank] < RANK_ORDER.senior) continue;
    bump(e, K().promotedMorale);
    e.activity = 'celebrating';
    remember(s, `rank:${e.id}:${rank}`, 'relation', { key: `memory.rank.${rank}`, params: { name: e.name } }, { tone: 1, empirianIds: [e.id] }, emit);
    emit({ type: 'empirian_reaction', empirianId: e.id, kind: 'promoted', severity: 'info' });
  }
}

/** The topic of the game this person last flopped with (their sting), if any. */
export function stungBy(s: GameState, e: Empirian): string | null {
  const m = s.story.memories.find((x) => x.fact === `sting:${e.id}`);
  return m?.projectId ? s.projects.find((p) => p.id === m.projectId)?.topicId ?? null : null;
}

/** A game starts: each person on its team reacts by their own history with its genre. */
export function projectReactions(s: GameState, p: Project, emit: EventSink): void {
  for (const e of teamOf(s, p)) {
    if (e.id === s.founderId) continue;
    const fav = p.sequelOf && favouriteOf(s, e) === p.sequelOf;
    const dream = !e.dreamDone && dreamOf(s, e) === p.topicId;
    if (fav || dream) {
      bump(e, K().eagerMorale);
      emit({ type: 'empirian_reaction', empirianId: e.id, kind: 'eager', severity: 'info' });
    } else if (stungBy(s, e) === p.topicId) {
      bump(e, -K().waryMorale);
      emit({ type: 'empirian_reaction', empirianId: e.id, kind: 'wary', severity: 'info' });
    }
  }
}

/** The game (main or second) the given team is making now. */
function gameOfTeam(s: GameState, team: 'main' | 'side'): Project | undefined {
  const id = team === 'side' ? s.secondProjectId : s.activeProjectId;
  const p = id ? s.projects.find((x) => x.id === id) : undefined;
  return p && p.phase !== 'released' ? p : undefined;
}

/** Someone was moved to the other team (after the move is done). */
export function teamMoved(s: GameState, e: Empirian, from: 'main' | 'side', to: 'main' | 'side', emit: EventSink): void {
  const moves = [...(e.teamMoves ?? []).filter((d) => s.day - d < K().shuffleDays), s.day];
  e.teamMoves = moves.slice(-K().shuffleMoves);
  if (moves.length >= K().shuffleMoves) {
    bump(e, -K().shuffleMorale);
    remember(s, `shuffled:${e.id}`, 'relation', { key: 'memory.reaction.shuffled', params: { name: e.name } }, { tone: -1, empirianIds: [e.id] }, emit);
    emit({ type: 'empirian_reaction', empirianId: e.id, kind: 'shuffled', severity: 'info' });
    return;
  }
  if (e.dreamDone) return;
  const dream = dreamOf(s, e);
  if (gameOfTeam(s, to)?.topicId === dream) {
    bump(e, K().eagerMorale);
    emit({ type: 'empirian_reaction', empirianId: e.id, kind: 'eager', severity: 'info' });
  } else if (gameOfTeam(s, from)?.topicId === dream) {
    bump(e, -K().pulledMorale);
    emit({ type: 'empirian_reaction', empirianId: e.id, kind: 'pulled', severity: 'info' });
  }
}
