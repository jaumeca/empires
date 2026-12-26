import type { EventSink } from '../core/events';
import { newId } from '../core/ledger';
import type { Empirian, GameState, Memory, MemoryKind, Project, Story, TextRef } from '../model/state';
import { SKILLS } from './progression';

/**
 * Studio memories (ML.2) and achievements (ML.3).
 * Memories are derived from real facts of the state (releases, hires, contracts,
 * skills, money) and from the big decisions already written in the causal
 * ledger; each fact becomes a memory once (dedupe key). Achievements unlock
 * special decorations — nothing basic is ever locked behind them.
 */
export function createStory(tick = 0): Story {
  return { memories: [], achievements: {}, scannedTick: tick, seenReleases: [] };
}

const MAX_MEMORIES = 400;
const DECISION_KINDS = new Set(['big_idea', 'rival_similar', 'critical_bug', 'streamer_preview', 'unexpected_idea']);
const MONEY_MARKS = [50_000, 100_000, 250_000, 500_000, 1_000_000];
export const SKILL_MASTER_LEVEL = 8;

/** Kinds of achievement (Prerelease 1): how the achievements window groups them. */
export type AchievementCat = 'start' | 'creative' | 'money' | 'social' | 'decisions' | 'long' | 'hard' | 'secret';

export interface AchievementDef {
  id: string;
  /** Decoration unlocked (catalog item id). Prerelease 1: newer achievements may unlock none. */
  item?: string;
  /** Prerelease 1: the group it is shown in. */
  cat: AchievementCat;
  /** Prerelease 1: a secret one shows as «?» (no name, no hint) until it is earned. */
  secret?: boolean;
  done: (s: GameState) => boolean;
}

const released = (s: GameState) => s.projects.filter((p) => p.phase === 'released' && p.result);

const games = (s: GameState) => released(s);
const best = (s: GameState) => Math.max(0, ...released(s).map((p) => p.result!.averageScore));

/**
 * ML.3 + Prerelease 1: every achievement is read from real facts of the game
 * (nothing to grind: no «do X a hundred times»). The original twelve keep their
 * ids and decorations, so older saves keep what they earned.
 */
export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // The original twelve (ML.3, 0.19.0, 0.24.0, 0.36.0).
  { id: 'first_release', cat: 'start', item: 'framed_cover', done: (s) => games(s).length >= 1 },
  { id: 'first_hire', cat: 'start', item: 'team_photo', done: (s) => s.hiring.hired >= 1 },
  { id: 'first_hit', cat: 'creative', item: 'trophy_gold', done: (s) => best(s) >= 8 },
  { id: 'five_games', cat: 'long', item: 'plaque_five', done: (s) => games(s).length >= 5 },
  { id: 'five_contracts', cat: 'money', item: 'bonsai', done: (s) => s.contracts.completed >= 5 },
  { id: 'rich', cat: 'money', item: 'neon_sign', done: (s) => s.company.money >= 100_000 },
  { id: 'ten_games', cat: 'long', item: 'gold_cartridge', done: (s) => games(s).length >= 10 },
  { id: 'first_update', cat: 'decisions', item: 'fan_board', done: (s) => s.projects.some((p) => (p.result?.support?.updates ?? 0) > 0) },
  { id: 'award', cat: 'hard', item: 'award_statue', done: (s) => (s.company.awards ?? []).length > 0 },
  { id: 'landmark', cat: 'hard', item: 'landmark_plinth', done: (s) => s.story.memories.some((m) => m.fact.startsWith('super:') && m.kind === 'legacy') },
  { id: 'specialty', cat: 'long', item: 'specialty_plaque', done: (s) => !!s.company.specialty },
  { id: 'comeback', cat: 'decisions', item: 'lucky_cactus', done: (s) => s.story.memories.some((m) => m.kind === 'comeback') },
  // Prerelease 1 — the first steps.
  { id: 'prototype', cat: 'start', done: (s) => s.projects.some((p) => p.prototypeValidated) },
  { id: 'first_tech', cat: 'start', done: (s) => Object.values(s.company.tech ?? {}).some((v) => v >= 1) },
  { id: 'announced', cat: 'start', done: (s) => s.projects.some((p) => !!p.announced) },
  { id: 'new_office', cat: 'start', done: (s) => (s.office.size ?? 'room') !== 'room' || (s.office.moves ?? 0) > 0 },
  // Creativity.
  { id: 'sequel', cat: 'creative', done: (s) => games(s).some((p) => !!p.sequelOf) },
  { id: 'explorer', cat: 'creative', done: (s) => new Set(games(s).map((p) => p.topicId)).size >= 6 },
  { id: 'experiment', cat: 'creative', done: (s) => games(s).some((p) => p.direction === 'experimental' && p.result!.averageScore >= 8) },
  { id: 'everywhere', cat: 'creative', done: (s) => games(s).some((p) => Object.keys(p.result!.platforms?.shares ?? {}).length >= 3) },
  // Money.
  { id: 'blockbuster', cat: 'money', done: (s) => games(s).some((p) => p.result!.revenue >= 1_000_000) },
  { id: 'millionaire', cat: 'hard', done: (s) => s.company.money >= 1_000_000 },
  // People.
  { id: 'full_house', cat: 'social', done: (s) => s.empirians.length >= 6 },
  { id: 'friends', cat: 'social', done: (s) => (s.relations ?? []).some((r) => r.bond >= 70) },
  { id: 'mentor', cat: 'social', done: (s) => (s.relations ?? []).some((r) => r.mentorDone) },
  { id: 'dream', cat: 'social', done: (s) => s.empirians.some((e) => e.dreamDone) },
  { id: 'veteran', cat: 'social', done: (s) => s.empirians.some((e) => e.id !== s.founderId && e.hiredDay !== undefined && s.day - e.hiredDay >= 5 * 365) },
  // Decisions.
  { id: 'worth_the_wait', cat: 'decisions', done: (s) => games(s).some((p) => p.deadlineDay > p.originalDeadlineDay && p.result!.averageScore >= 8) },
  { id: 'on_our_own', cat: 'decisions', done: (s) => games(s).some((p) => p.size !== 'small' && p.size !== 'mini' && !p.deal && !p.commission && p.result!.averageScore >= 8) },
  // The long run.
  { id: 'decade', cat: 'long', done: (s) => s.day >= 10 * 365 },
  { id: 'twenty_games', cat: 'long', done: (s) => games(s).length >= 20 },
  { id: 'museum', cat: 'long', done: (s) => (s.company.museum ?? []).length >= 5 },
  // Hard ones.
  { id: 'masterpiece', cat: 'hard', done: (s) => best(s) >= 9.5 },
  { id: 'hall_of_fame', cat: 'hard', done: (s) => (s.company.awards ?? []).length >= 3 },
  // Secrets: shown as «?» until they happen.
  { id: 'hard_lesson', cat: 'secret', secret: true, done: (s) => games(s).some((p) => p.result!.averageScore < 3) },
  { id: 'underdog', cat: 'secret', secret: true, done: (s) => (s.company.awards ?? []).some((a) => a.cat === 'goty' && s.projects.find((p) => p.id === a.projectId)?.size === 'small') },
  { id: 'late_love', cat: 'secret', secret: true, done: (s) => games(s).some((p) => p.result!.lateFame !== undefined) },
  { id: 'second_life', cat: 'secret', secret: true, done: (s) => games(s).some((p) => p.result!.revived) },
  { id: 'spotless', cat: 'secret', secret: true, done: (s) => games(s).some((p) => p.size !== 'small' && p.size !== 'mini' && !!p.bugs && p.bugs.hidden + p.bugs.known === 0) },
  { id: 'cat_people', cat: 'secret', secret: true, done: (s) => games(s).filter((p) => p.topicId === 'cat-puzzle').length >= 3 },
];

/** Prerelease 1: the order the achievements window shows the groups in. */
export const ACHIEVEMENT_CATS: readonly AchievementCat[] = ['start', 'creative', 'money', 'social', 'decisions', 'long', 'hard', 'secret'];


export function achievementForItem(itemId: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.item === itemId);
}

export function isUnlocked(state: GameState, itemId: string): boolean {
  const a = achievementForItem(itemId);
  return !a || state.story.achievements[a.id] !== undefined;
}

/** Adds a memory unless that fact is already remembered. Returns it if new. */
export function remember(
  state: GameState,
  key: string,
  kind: MemoryKind,
  text: TextRef,
  opts: { tone?: -1 | 0 | 1; empirianIds?: string[]; projectId?: string; day?: number; /** Its own id (not the shared counter, so the hashed draws of projects do not shift). */ id?: string } = {},
  emit?: EventSink,
): Memory | null {
  const st = state.story;
  if (st.memories.some((m) => m.fact === key)) return null;
  const m: Memory = { id: opts.id ?? newId(state, 'M'), day: opts.day ?? state.day, kind, text, tone: opts.tone ?? 0, fact: key };
  if (opts.empirianIds?.length) m.empirianIds = opts.empirianIds;
  if (opts.projectId) m.projectId = opts.projectId;
  st.memories.push(m);
  st.memories.sort((a, b) => a.day - b.day);
  // Bounded: drop the oldest ordinary decisions first; milestones stay.
  while (st.memories.length > MAX_MEMORIES) {
    const i = st.memories.findIndex((x) => x.kind === 'decision');
    st.memories.splice(i >= 0 ? i : 0, 1);
  }
  emit?.({ type: 'memory', memoryId: m.id, severity: 'info' });
  return m;
}

/** What makes a release memorable (at most one memory per product). */
function releaseMemory(state: GameState, p: Project, prev: Project | undefined, best: number, isFirst: boolean): { kind: MemoryKind; tone: -1 | 0 | 1 } | null {
  const score = p.result!.averageScore;
  const had = (k: MemoryKind) => state.story.memories.some((m) => m.kind === k);
  if (isFirst) return { kind: 'first_release', tone: score >= 6 ? 1 : 0 };
  if (score >= 8) return { kind: had('first_hit') ? 'hit' : 'first_hit', tone: 1 };
  if (score < 5) return had('first_flop') ? null : { kind: 'first_flop', tone: -1 };
  if (prev && prev.result!.averageScore < 5 && score >= 7) return { kind: 'comeback', tone: 1 };
  if (score > best + 0.3) return { kind: 'record', tone: 1 };
  return null;
}

/** Daily scan (and after commands that change the team): new facts become memories; achievements unlock. */
export function storyDay(state: GameState, emit: EventSink): void {
  const st = state.story;
  // Releases, in release order.
  const rel = released(state).sort((a, b) => a.result!.releasedDay - b.result!.releasedDay || (a.id < b.id ? -1 : 1));
  let best = 0;
  rel.forEach((p, i) => {
    if (!st.seenReleases.includes(p.id)) {
      st.seenReleases.push(p.id);
      const mem = releaseMemory(state, p, rel[i - 1], best, i === 0);
      if (mem) remember(state, `release:${p.id}`, mem.kind, { key: `memory.${mem.kind}`, params: { project: p.name, score: Math.round(p.result!.averageScore * 10) / 10 } }, { tone: mem.tone, projectId: p.id, day: p.result!.releasedDay }, emit);
    }
    best = Math.max(best, p.result!.averageScore);
  });
  if (state.contracts.completed >= 1) remember(state, 'first_contract', 'first_contract', { key: 'memory.first_contract', params: {} }, { tone: 1 }, emit);
  for (const e of state.empirians) {
    for (const k of SKILLS) {
      if (e.skills[k] >= SKILL_MASTER_LEVEL) remember(state, `skill:${e.id}:${k}`, 'skill_master', { key: 'memory.skill_master', params: { name: e.name, skill: k } }, { tone: 1, empirianIds: [e.id] }, emit);
    }
  }
  for (const mark of MONEY_MARKS) {
    if (state.company.money >= mark) remember(state, `money:${mark}`, 'money', { key: 'memory.money', params: { amount: mark } }, { tone: 1 }, emit);
  }
  // Big decisions already explained in the causal ledger.
  for (const l of state.ledger) {
    if (l.tick < st.scannedTick) continue; // same-tick entries are rescanned; facts dedupe
    if (DECISION_KINDS.has(l.kind)) remember(state, `ledger:${l.id}`, 'decision', l.text, { tone: l.tone, projectId: l.projectId, day: l.day }, emit);
    if (l.kind === 'office' && (l.text.key === 'ledger.office.bought' || l.text.key === 'ledger.office.kit')) remember(state, 'first_decor', 'first_decor', { key: 'memory.first_decor', params: { item: String(l.text.params?.item ?? '') } }, { tone: 1, day: l.day }, emit);
  }
  st.scannedTick = state.tick;
  // Achievements (ML.3).
  for (const a of ACHIEVEMENTS) {
    if (st.achievements[a.id] !== undefined || !a.done(state)) continue;
    st.achievements[a.id] = state.day;
    remember(state, `achievement:${a.id}`, 'achievement', { key: a.item ? 'memory.achievement' : 'memory.achievement_plain', params: a.item ? { achievement: a.id, item: a.item } : { achievement: a.id } }, { tone: 1 }, emit);
    emit({ type: 'achievement', achievementId: a.id, itemId: a.item ?? '', severity: 'important' });
  }
}

export function rememberFounding(state: GameState): void {
  remember(state, 'founded', 'founded', { key: 'memory.founded', params: { company: state.company.name } }, { tone: 1, day: 1, empirianIds: [state.founderId] });
}

export function rememberHire(state: GameState, e: Empirian, emit: EventSink): void {
  const first = !state.story.memories.some((m) => m.kind === 'first_hire');
  remember(state, `hire:${e.id}`, first ? 'first_hire' : 'hire', { key: first ? 'memory.first_hire' : 'memory.hire', params: { name: e.name } }, { tone: 1, empirianIds: [e.id] }, emit);
}

export function rememberFarewell(state: GameState, e: Empirian, emit: EventSink): void {
  remember(state, `farewell:${e.id}`, 'farewell', { key: 'memory.farewell', params: { name: e.name } }, { tone: -1, empirianIds: [e.id] }, emit);
}

export function memoriesOf(state: GameState, opts: { projectId?: string; empirianId?: string }): Memory[] {
  return state.story.memories.filter((m) => (opts.projectId ? m.projectId === opts.projectId : true) && (opts.empirianId ? m.empirianIds?.includes(opts.empirianId) : true));
}
