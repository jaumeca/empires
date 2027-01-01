import { SIM_CONFIG } from '../config';
import { clientOwned } from './commissions';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import type { CommunityRequest, GameState, Project } from '../model/state';
import { getTopic, TOPICS } from '../../content/topics';
import { openTopics } from './research';
import { hashUnit } from './features';
import { book } from './finance';
import { suggestIdea } from './inspiration';
import { remember } from './story';
import { yearOf } from '../core/calendar';

/**
 * The studio's community of players (0.33.0, block 14, D-096) — its **fans**
 * since D-238. Light, no social-network management:
 * - **Fans** (members) come from the launch weeks of the studio's games: how many
 *   depends on the game's quality (reviews) most of all, then on its players (with
 *   diminishing returns: fans are a community, not units), its genre, the buzz of
 *   its launch (marketing), its polish and the community's mood. A mediocre game
 *   brings a few; an excellent one, many; a bad one makes some leave. They only
 *   drift away when the studio goes quiet.
 * - **Milestones** (100, 1 000, 5 000…): celebrated once each; every one reached
 *   makes the studio's next games start with a little more interest.
 * - **Mood** follows what the studio releases (a great game, a buggy one) and
 *   returns slowly to normal: a bad moment is never forever.
 * - **They buy at launch:** members × mood, in the first week of each new game.
 *   That is the community's whole economic effect, small and measurable.
 * - **A voice** once it is big enough: one request at a time (a sequel of their
 *   favourite, a game of a topic, a really good game). Never an obligation:
 *   doing it makes them happy and brings people; letting it pass costs a little
 *   mood. The request also appears as an idea when planning the next game.
 * - **A fan meetup**, once a year if the player wants: money for mood and members.
 * Deterministic: draws from the seed and the day (hashUnit), no global RNG.
 */
const K = () => SIM_CONFIG.community;

export function communityOf(s: GameState) {
  return s.company.community ?? { members: 0, mood: K().moodStart };
}
const ensure = (s: GameState) => (s.company.community ??= { members: 0, mood: K().moodStart });
const clampMood = (m: number) => Math.max(0, Math.min(100, m));
/** Members are kept with one decimal (a small community also drifts away); shown rounded. */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Whether the community has a voice yet (requests, meetups, its own card). */
export function hasVoice(s: GameState): boolean {
  return communityOf(s).members >= K().voiceAt;
}

/**
 * Units the community buys in a game's first launch week. Its money and
 * attention recover over time (`appetiteDays`): releasing more often splits
 * what it spends instead of multiplying it (measured: no dominant "many small
 * games" strategy, D-090). Without a game, the full appetite (the UI's estimate).
 */
export function communityBuyers(s: GameState, p?: Project): number {
  const c = communityOf(s);
  return Math.round(buyingFans(c.members) * K().buyShare * (c.mood / 100) * appetite(s, p));
}

/**
 * D-238: the fans who actually buy a launch grow a little slower than the community (a big one has more casual
 * fans): the same as before around buyRef fans, fewer above (measured: without it, fans that keep growing added
 * +9 % money in ten years).
 */
export function buyingFans(members: number): number {
  if (members <= 0) return 0;
  const ref = K().fans.buyRef;
  return ref * Math.pow(members / ref, K().fans.buyExp);
}

/** 0..1: days since the studio's previous release (before this one), over appetiteDays. */
export function appetite(s: GameState, p?: Project): number {
  if (!p?.result) return 1;
  const day = p.result.releasedDay;
  const prev = s.projects.reduce((m, q) => (q !== p && q.result && q.result.releasedDay <= day && q.result.releasedDay > m ? q.result.releasedDay : m), -Infinity);
  return prev === -Infinity ? 1 : Math.min(1, (day - prev) / K().appetiteDays);
}

/** D-238: 0 below qualityFrom, rising fast with the score (a 6 brings few fans, a 9 many). */
export function fanQuality(score: number): number {
  const F = K().fans;
  const x = Math.max(0, Math.min(1, (score - F.qualityFrom) / (10 - F.qualityFrom)));
  return F.qualityMax * x * x;
}

/**
 * D-238: how this game turns its players into fans — fixed at its launch, when the reviews are known:
 * quality × genre × buzz (marketing) × polish × the community's mood (× its own soundtrack, × a client's game).
 */
export function fanRate(s: GameState, p: Project): number {
  const F = K().fans;
  const r = p.result;
  if (!r) return 0;
  const bugs = (p.bugs?.known ?? 0) + (p.bugs?.hidden ?? 0);
  const buzz = 1 + F.buzz * (1 - Math.exp(-Math.max(0, p.hype ?? 0) / 1.6));
  const mood = 0.75 + 0.5 * (communityOf(s).mood / 100);
  return Math.round(F.scale * fanQuality(r.averageScore) * (F.genre[getTopic(p.topicId).category] ?? 1) * buzz * (bugs >= K().bugsAt ? F.buggy : 1) * mood
    // 0.36.0 (D-102): a game with its own soundtrack is remembered (more of its players stay).
    * (p.soundtrack ? SIM_CONFIG.tree.soundtrackFans : 1)
    * (clientOwned(p) ? F.client : 1) * 10000) / 10000;
}

/** A launch week sold `units`: part of its players become fans of the studio (D-238: rate × units^reachExp). */
export function communityJoin(s: GameState, p: Project, units: number): void {
  if (!p.result || units <= 0) return;
  const gain = (p.result.fanRate ?? fanRate(s, p)) * Math.pow(units, K().fans.reachExp);
  if (gain <= 0) return;
  const c = ensure(s);
  c.members = r1(c.members + gain);
  p.result.fans = r1((p.result.fans ?? 0) + gain);
  // The week's fans, for the HUD (summed over the games selling this week).
  if (c.lastGainDay === s.day) c.lastGain = r1((c.lastGain ?? 0) + gain);
  else { c.lastGain = r1(gain); c.lastGainDay = s.day; }
}

/** D-238: how many milestones a number of fans has passed. */
export function fanLevel(fans: number): number {
  return K().fans.milestones.filter((m) => fans >= m).length;
}

/** D-238: the next milestone (undefined past the last one). */
export function nextMilestone(fans: number): number | undefined {
  return K().fans.milestones.find((m) => fans < m);
}

/** D-238: the extra interest an own game starts with, for the milestones the studio's fans have reached. */
export function fanHype(s: GameState): number {
  return (s.company.community?.milestone ?? 0) * K().fans.hypePerLevel;
}

/** D-238: after the week's sales — tell the HUD how many fans came, and celebrate a milestone once. */
export function fansWeekEnd(s: GameState, emit: EventSink): void {
  const c = s.company.community;
  if (!c) return;
  const level = fanLevel(c.members);
  const reached = level > (c.milestone ?? 0) ? K().fans.milestones[level - 1] : undefined;
  if (reached !== undefined) {
    c.milestone = level;
    record(s, { kind: 'community', text: { key: 'ledger.fans.milestone', params: { fans: reached } }, causes: [], tone: 1 });
    remember(s, `fans:${reached}`, 'community', { key: 'memory.fans_milestone', params: { fans: reached } }, { tone: 1 }, emit);
  }
  const gained = c.lastGainDay === s.day ? Math.round(c.lastGain ?? 0) : 0;
  if (gained >= 1 || reached !== undefined) emit({ type: 'fans', gained, total: Math.round(c.members), ...(reached !== undefined ? { milestone: reached } : {}), severity: 'info' });
}

/** Day of the studio's last own release (−∞ without one). */
function lastReleaseDay(s: GameState): number {
  return s.projects.reduce((m, q) => (q.result && q.result.releasedDay > m ? q.result.releasedDay : m), -Infinity);
}

/** Weekly: fans drift away only while the studio is quiet; mood returns towards normal; requests expire or appear. */
export function communityWeek(s: GameState, emit: EventSink): void {
  const c = s.company.community;
  if (!c) return;
  if (s.day - lastReleaseDay(s) > K().fans.quietDays) c.members = Math.max(0, r1(c.members * (1 - K().leaveWeekly)));
  c.mood = clampMood(c.mood + (K().moodStart - c.mood) * K().moodDrift);
  c.mood = Math.round(c.mood * 10) / 10;
  const r = c.request;
  if (r && s.day >= r.untilDay) {
    c.mood = clampMood(c.mood - K().requestIgnoredMood);
    delete c.request;
    c.lastRequestDay = s.day;
    record(s, { kind: 'community', text: { key: `ledger.community.ignored.${r.kind}`, params: requestParams(s, r) }, causes: [], tone: -1 });
    emit({ type: 'community', what: 'ignored', severity: 'info' });
    return;
  }
  if (!r && hasVoice(s) && s.day - (c.lastRequestDay ?? 0) >= K().requestGap) {
    const req = drawRequest(s);
    if (!req) return;
    c.request = req;
    c.lastRequestDay = s.day;
    record(s, { kind: 'community', text: { key: `ledger.community.request.${req.kind}`, params: requestParams(s, req) }, causes: [], tone: 0 });
    // Also an idea for the next game, so it is there when planning (never mandatory).
    if (req.kind === 'sequel') { const p = s.projects.find((q) => q.id === req.projectId); if (p) suggestIdea(s, { kind: 'topic', source: 'community', topicId: p.topicId, project: p.name }, emit); }
    const last = s.projects.filter((q) => q.result).at(-1);
    if (req.kind === 'topic' && last) suggestIdea(s, { kind: 'topic', source: 'community', topicId: req.topicId, project: last.name }, emit);
    emit({ type: 'community', what: 'request', severity: 'info' });
  }
}

/** What they ask for: a sequel of their favourite (if there is one), a topic, or a really good game. */
function drawRequest(s: GameState): CommunityRequest | null {
  const until = s.day + K().requestDays;
  const roll = hashUnit(s.seed, 'community', `req${s.day}`);
  const fav = s.projects
    .filter((p) => p.result && p.result.averageScore >= 7 && !clientOwned(p) && !s.projects.some((q) => q.sequelOf === p.id)) // 0.38.0: not a client's game
    .sort((a, b) => b.result!.averageScore - a.result!.averageScore)[0];
  if (fav && roll < 0.45) return { kind: 'sequel', projectId: fav.id, untilDay: until, day: s.day };
  if (roll < 0.8) {
    const recent = new Set(s.projects.slice(-4).map((p) => p.topicId));
    const options = openTopics(s).filter((t) => !recent.has(t.id));
    const pick = options[Math.floor(hashUnit(s.seed, 'community', `topic${s.day}`) * options.length)] ?? TOPICS[0]!;
    return { kind: 'topic', topicId: pick.id, untilDay: until, day: s.day };
  }
  return { kind: 'quality', untilDay: until, day: s.day };
}

export function requestParams(s: GameState, r: CommunityRequest): Record<string, string | number> {
  if (r.kind === 'sequel') return { kind: r.kind, game: s.projects.find((p) => p.id === r.projectId)?.name ?? '' };
  if (r.kind === 'topic') return { kind: r.kind, topic: r.topicId ?? '' };
  return { kind: r.kind, score: QUALITY_ASK };
}
export const QUALITY_ASK = 7.5;

/** Whether a released game answers the request. */
export function fulfils(r: CommunityRequest, p: Project): boolean {
  if (!p.result) return false;
  if (r.kind === 'sequel') return p.sequelOf === r.projectId && p.result.averageScore >= 6;
  if (r.kind === 'topic') return p.topicId === r.topicId && p.result.averageScore >= 6;
  return p.result.averageScore >= QUALITY_ASK;
}

/** At a release: the community reacts (mood), and a request may be answered. */
export function communityRelease(s: GameState, p: Project, bugs: number, emit: EventSink): void {
  if (!p.result) return;
  // D-238: how this game will turn its players into fans, fixed now that the reviews are known (before the mood moves).
  p.result.fanRate = fanRate(s, p);
  const c = s.company.community;
  if (!c) return;
  const k = K();
  // A bad game makes some fans leave.
  const F = k.fans;
  if (p.result.averageScore < F.badFrom && !clientOwned(p)) c.members = r1(c.members * (1 - Math.min(F.badLossMax, (F.badFrom - p.result.averageScore) * F.badLoss)));
  let delta = Math.max(-k.moodReleaseCap, Math.min(k.moodReleaseCap, (p.result.averageScore - k.moodPivot) * k.moodPerPoint));
  // A game they were waiting for delights them more than the fourth one this season (only the joy scales; a bad game upsets them all the same).
  if (delta > 0) delta *= appetite(s, p);
  if (bugs >= k.bugsAt) delta -= k.bugsMood;
  c.mood = clampMood(Math.round((c.mood + delta) * 10) / 10);
  const r = c.request;
  if (r && fulfils(r, p)) {
    c.mood = clampMood(c.mood + k.requestMood);
    c.members = r1(c.members * (1 + k.requestJoin));
    delete c.request;
    c.fulfilled = (c.fulfilled ?? 0) + 1;
    record(s, { kind: 'community', text: { key: `ledger.community.fulfilled.${r.kind}`, params: { ...requestParams(s, r), project: p.name } }, causes: [], tone: 1, projectId: p.id });
    remember(s, `community:${p.id}`, 'community', { key: 'memory.community_fulfilled', params: { game: p.name } }, { tone: 1, projectId: p.id }, emit);
    emit({ type: 'community', what: 'fulfilled', projectId: p.id, severity: 'info' });
  }
}

/** Cost of a fan meetup right now. */
export function meetupCost(s: GameState): number {
  return Math.round(K().meetupBase + communityOf(s).members * K().meetupPerMember);
}
export function yearOfDay(day: number): number { return yearOf(day); }

/** Whether a meetup can be held: a voice, not this year yet, and the money. */
export function canMeetup(s: GameState): 'ok' | 'community_no_voice' | 'community_meetup_done' | 'not_enough_money' {
  if (!hasVoice(s)) return 'community_no_voice';
  if (communityOf(s).meetupYear === yearOfDay(s.day)) return 'community_meetup_done';
  if (s.company.money < meetupCost(s)) return 'not_enough_money';
  return 'ok';
}

/** The fan meetup (command): money for mood and new members, once a year. */
export function holdMeetup(s: GameState, emit: EventSink): void {
  const c = ensure(s);
  const cost = meetupCost(s);
  book(s, 'marketing', -cost);
  c.mood = clampMood(c.mood + K().meetupMood);
  c.members = r1(c.members * (1 + K().meetupJoin));
  c.meetupYear = yearOfDay(s.day);
  record(s, { kind: 'community', text: { key: 'ledger.community.meetup', params: { cost, members: Math.round(c.members) } }, causes: [], tone: 1 });
  remember(s, `meetup:${c.meetupYear}`, 'community', { key: 'memory.community_meetup', params: { members: Math.round(c.members) } }, { tone: 1 }, emit);
  emit({ type: 'community', what: 'meetup', severity: 'info' });
}
