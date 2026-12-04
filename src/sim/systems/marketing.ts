import { book } from './finance';
import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import type { GameState, Project } from '../model/state';
import { activeFeatures } from './features';
import { noteFame } from './reputation';
import { remember } from './story';

/**
 * Marketing and promises (0.27.0, D-083). A simple, strategic layer — no daily
 * posts: once per game, the studio can announce it, optionally with a campaign
 * and an explicit promise.
 * - **Announcing** draws interest; a campaign draws more (it costs money).
 * - **A promise** (a date, a polished game, every planned feature) draws even
 *   more interest, and the public remembers whether it was kept.
 * No double punishment: a date promise makes the existing on-time/late effect
 * on reliability count more (×1.5) instead of adding a second penalty; a
 * quality or features promise only touches trust (reliability), never the score.
 * A big campaign on a game that disappoints (below 7) sells less for a while.
 * And the other way: a great game nobody announced surprises (word of mouth).
 */
export type PromiseKind = 'none' | 'date' | 'polish' | 'features';
const K = () => SIM_CONFIG.marketing;

export function campaignCost(p: Project, level: number): number {
  return (K().campaignCost[p.size] ?? K().campaignCost.small!)[level] ?? 0;
}

/** Why the active game can't be announced now (null = it can). */
export function announceBlock(s: GameState, p: Project | undefined): string | null {
  if (!p) return 'no_project';
  if (p.announced) return 'already_announced';
  if (p.phase !== 'concept' && p.phase !== 'production') return 'too_late_to_announce';
  return null;
}

export function announce(s: GameState, p: Project, promise: PromiseKind, campaign: 0 | 1 | 2, emit: EventSink): string | null {
  const block = announceBlock(s, p);
  if (block) return block;
  // A big production's campaign is part of its plan (D-080): no second campaign here.
  const level = p.size === 'large' ? 0 : campaign;
  const cost = campaignCost(p, level);
  if (cost > s.company.money) return 'not_enough_money';
  book(s, 'marketing', -cost);
  p.announced = { day: s.day, promise, campaign: level };
  const C = SIM_CONFIG;
  p.hype += K().announceHype + (promise !== 'none' ? K().promiseHype : 0);
  if (cost) p.hype += (cost * C.market.hypePerMarketingMoney) / (1 + p.hype / C.market.hypeSaturation);
  record(s, { kind: 'decision', text: { key: `ledger.announce.${promise}`, params: { project: p.name, campaign: level } }, causes: [], tone: 0, projectId: p.id });
  emit({ type: 'announced', projectId: p.id, severity: 'important' });
  return null;
}

/** The reliability effect of the launch date is worth more when the date was promised. */
export function datePromiseFactor(p: Project): number {
  return p.announced?.promise === 'date' ? K().dateFactor : 1;
}

/** At release: was the promise kept? (trust only; the score already speaks for itself). And a big campaign that oversold. */
export function promiseRelease(s: GameState, p: Project, emit: EventSink): void {
  const a = p.announced;
  if (!p.result) return;
  // 0.27.0 (D-084): shown at the Expo, remembered at launch.
  if (p.expoShown) {
    const SE = SIM_CONFIG.storyEvents;
    p.result.salesBoost = { factor: (p.result.salesBoost?.factor ?? 1) * (SE.expoLaunch[p.expoShown] ?? 1), untilDay: Math.max(p.result.salesBoost?.untilDay ?? 0, s.day + SE.expoLaunchDays) };
    delete p.expoShown; // used up (saves stay small)
  }
  // Not announced, and great: nobody saw it coming (word of mouth). Not for the very first game (nothing to announce yet).
  // (A sequel is never a surprise: its fans were waiting for it.)
  if (!a && p.size !== 'large' && !p.sequelOf && p.result.averageScore >= K().surpriseAt && s.projects.filter((q) => q.result).length > 1) {
    p.result.salesBoost = { factor: (p.result.salesBoost?.factor ?? 1) * K().surpriseSales, untilDay: s.day + K().surpriseDays };
    // No memory of its own: a game this good already gets its "hit" memory; the toast tells the surprise.
    emit({ type: 'surprise', projectId: p.id, severity: 'info' });
    return;
  }
  if (!a) return;
  if (a.campaign === 2 && p.result.averageScore < K().oversoldBelow) {
    p.result.salesBoost = { factor: (p.result.salesBoost?.factor ?? 1) * K().oversoldSales, untilDay: s.day + K().oversoldDays };
  }
  if (a.promise === 'none' || a.promise === 'date') return; // the date is judged by the existing reliability effect (×dateFactor)
  const kept = a.promise === 'polish' ? p.result.averageScore >= K().polishPromise : !(p.featureDropped ?? []).length && !(p.featureIgnored ?? []).length && activeFeatures(p).length === (p.features ?? []).length;
  noteFame(s, 'reliability', kept ? K().keptTrust : -K().brokenTrust, emit);
  const key = `ledger.promise.${a.promise}.${kept ? 'kept' : 'broken'}`;
  record(s, { kind: 'consequence', text: { key, params: { project: p.name } }, causes: [], tone: kept ? 1 : -1, projectId: p.id });
  remember(s, `promise:${p.id}`, 'decision', { key, params: { project: p.name } }, { tone: kept ? 1 : -1, projectId: p.id });
}
