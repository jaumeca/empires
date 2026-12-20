import { leavesReserve } from './funds';
import { SIM_CONFIG } from '../config';
import type { GameState } from '../model/state';
import type { EventSink } from '../core/events';
import { newId, record } from '../core/ledger';
import { CLASSIC_TOPICS } from '../../content/topics';
import { book } from './finance';
import { hashUnit } from './features';
import { unlocked } from './progress';
import { remember } from './story';
import { addNews } from './world';

/**
 * 0.37.0 (D-109): the studio's own indie label. A consolidated studio gets
 * pitches from small outside teams: it can fund one (money now) and, months
 * later, gets a share back that depends on how the little game does.
 * A real bet, not free money:
 * - Funded blind, it loses a little on average (most indie games are modest).
 * - The studio's own experience in a genre lets it read a pitch better: those
 *   bets pay on average, and a hit brings reputation and a story.
 * - At most two at a time; pitches expire; nothing is ever returned on a flop.
 */
const K = () => SIM_CONFIG.label;

export interface IndiePitch {
  id: string;
  /** Index of the team's name (i18n `indie.team.N`). */
  team: number;
  /** Title as `a-b-1` (same word pools as rival games). */
  game: string;
  topicId: string;
  ask: number;
  veteran: boolean;
  /** Hidden: how good the game can be (0..1). */
  potential: number;
  expires: number;
}
export interface IndieBet extends IndiePitch {
  fundedDay: number;
  releaseDay: number;
  /** Set when the game is out. */
  score?: number;
  returned?: number;
}
export interface LabelState { pitches: IndiePitch[]; bets: IndieBet[]; nextPitch: number }


export function labelOpen(s: GameState): boolean {
  return unlocked(s, 'label');
}

/** How many of the studio's released games are of this genre (its eye for it). */
export function genreGames(s: GameState, topicId: string): number {
  return s.projects.filter((p) => p.result && p.topicId === topicId).length;
}

/**
 * What the studio can tell about a pitch. With experience in the genre, a
 * fairly reliable read; without it, nothing.
 */
export function pitchRead(s: GameState, p: IndiePitch): 'promising' | 'uncertain' | 'weak' | 'unknown' {
  if (genreGames(s, p.topicId) < K().expertGames) return 'unknown';
  // A little noise: experience is a good eye, not a crystal ball.
  const seen = p.potential + (hashUnit(s.seed, p.id, 'read') - 0.5) * K().readNoise;
  return seen >= 0.6 ? 'promising' : seen >= 0.3 ? 'uncertain' : 'weak';
}

/** Money back for a score (share of the ask). */
export function returnFor(score: number): number {
  for (const b of K().returns) if (score < b.below) return b.mult;
  return K().topReturn;
}

export function fundBlock(s: GameState, pitchId: string): string | null {
  if (!labelOpen(s)) return 'locked';
  const L = s.company.label;
  const p = L?.pitches.find((x) => x.id === pitchId);
  if (!p) return 'unknown_pitch';
  if (L!.bets.filter((b) => b.score === undefined).length >= K().maxActive) return 'label_full';
  if (s.company.money < p.ask) return 'not_enough_money';
  if (!leavesReserve(s, p.ask)) return 'no_reserve'; // D-137
  return null;
}

export function fundPitch(s: GameState, pitchId: string, emit: EventSink): string | null {
  const err = fundBlock(s, pitchId);
  if (err) return err;
  const L = s.company.label!;
  const p = L.pitches.find((x) => x.id === pitchId)!;
  L.pitches = L.pitches.filter((x) => x.id !== pitchId);
  book(s, 'label', -p.ask);
  const days = K().minDays + Math.floor(hashUnit(s.seed, p.id, 'days') * (K().maxDays - K().minDays + 1));
  L.bets.push({ ...p, fundedDay: s.day, releaseDay: s.day + days });
  record(s, { kind: 'label', text: { key: 'ledger.label.fund', params: { team: p.team, game: p.game, ask: p.ask, topic: p.topicId } }, causes: [], tone: 0 });
  emit({ type: 'label', what: 'funded', severity: 'info' });
  return null;
}

export function declinePitch(s: GameState, pitchId: string): void {
  const L = s.company.label;
  if (L) L.pitches = L.pitches.filter((x) => x.id !== pitchId);
}

function newPitch(s: GameState, n: number): IndiePitch {
  const id = newId(s, 'IP');
  const u = (k: string) => hashUnit(s.seed, id, k);
  const veteran = u('vet') < K().veteranChance;
  const big = s.company.reputation >= K().mediumRep && u('big') < 0.5;
  const [lo, hi] = big ? K().askMedium : K().askSmall;
  const ask = Math.round((lo + (hi - lo) * u('ask')) * (veteran ? K().veteranAsk : 1) / 1000) * 1000;
  const topics = CLASSIC_TOPICS; // D-140: the same sequence as before (newer topics come from the studio's own progress)
  const topicId = topics[Math.floor(u('topic') * topics.length)]!.id;
  // Veterans have done this before: more often good, never sure.
  const potential = veteran ? K().vetFloor + K().vetSpan * u('pot') : u('pot');
  return {
    id, team: Math.floor(u('team') * K().teamNames), topicId, ask, veteran, potential,
    game: `${Math.floor(u('a') * 10)}-${Math.floor(u('b') * 10)}-1`,
    expires: s.day + K().expireDays + n,
  };
}

/** Daily: expire old pitches, bring new ones, release funded games. */
export function labelDay(s: GameState, emit: EventSink): void {
  if (!labelOpen(s)) return;
  const L = (s.company.label ??= { pitches: [], bets: [], nextPitch: s.day });
  L.pitches = L.pitches.filter((p) => p.expires > s.day);
  if (s.day >= L.nextPitch) {
    L.nextPitch = s.day + K().pitchEvery;
    const fresh: IndiePitch[] = [];
    for (let i = 0; i < K().offers; i++) fresh.push(newPitch(s, i));
    L.pitches = [...L.pitches, ...fresh].slice(-K().offers * 2);
    addNews(s, 'indie_pitch', { team: fresh[0]!.team, count: fresh.length }, 'minor', emit);
  }
  for (const b of L.bets) {
    if (b.score !== undefined || s.day < b.releaseDay) continue;
    const noise = (hashUnit(s.seed, b.id, 'luck') - 0.5) * K().luck;
    const score = Math.round(Math.max(1, Math.min(10, K().scoreBase + K().scoreSpan * b.potential + noise)) * 10) / 10;
    const back = Math.round((b.ask * returnFor(score)) / 100) * 100;
    b.score = score;
    b.returned = back;
    book(s, 'label', back);
    const tier = score >= K().hitScore ? 'hit' : score < K().flopScore ? 'flop' : 'ok';
    const params = { team: b.team, game: b.game, score, back, ask: b.ask, topic: b.topicId };
    record(s, { kind: 'label', text: { key: `ledger.label.${tier}`, params }, causes: [], tone: tier === 'hit' ? 1 : tier === 'flop' ? -1 : 0 });
    addNews(s, `indie_${tier}`, params, tier === 'hit' ? 'major' : 'minor', emit);
    if (tier === 'hit') {
      s.company.reputation = Math.min(100, s.company.reputation + K().hitRep);
      remember(s, `indie:${b.id}`, 'legacy', { key: 'memory.label.hit', params }, { tone: 1 }, emit);
    } else if (tier === 'flop' && !L.bets.some((x) => x !== b && x.score !== undefined && x.score < K().flopScore)) {
      remember(s, 'indie:first_flop', 'decision', { key: 'memory.label.flop', params }, { tone: -1 }, emit);
    }
    emit({ type: 'label', what: tier, severity: tier === 'hit' ? 'important' : 'info' });
  }
  // Bounded history (saves stay small).
  const done = L.bets.filter((b) => b.score !== undefined);
  if (done.length > K().keepHistory) L.bets = L.bets.filter((b) => b.score === undefined || done.indexOf(b) >= done.length - K().keepHistory);
}
