import { TOPICS, type TopicCategory } from '../../content/topics';
import { techUnlock } from './research';
import { HW } from '../hwConfig';
import { SIM_CONFIG } from '../config';
import { dealExclusive } from './deals';
import { distributorHolds } from './distribution';
import { clientOwned } from './commissions';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import type { GameState, Project, ProjectSize } from '../model/state';
import { PLATFORMS, type PlatformDef } from '../../content/platforms';
import { allPlatforms, chargeMaker, ownConsole, platformOf } from './hardware';
import { book } from './finance';
import { unlocked } from './progress';
import { visualsOf } from './bigProduction';
import { certBugsFactor, certCostFactor, techEffect } from './research';
import { addNews } from './world';
import { expectedRevenue } from './deals';

/**
 * Platforms (0.34.0, blocks 2–4, D-099). Light, readable in words:
 * - **Each platform has its players** (what they like, the size of games they
 *   buy) and **a life**: it arrives, grows, holds, fades and retires; new
 *   generations replace the old ones. Empires Daily tells it.
 * - **A version for another platform is a port:** more work, kits,
 *   certification, more bugs (its technical demands) and the platform's
 *   licence on each sale. Never free money: its audience overlaps with the
 *   others (players own several devices).
 * - **Exclusive** to one console or handheld: its maker lends the kits and
 *   features the game, but there is no PC version for a year.
 * - **A launch title** (out in a platform's first months) stands out; a
 *   buggy console version waits for certification and sells less there.
 * - **Ports later** (a support job): a new launch on that platform, smaller as
 *   the game ages — unless it is a classic, which finds a new audience.
 * Hidden until the third game (unlock "platforms"): before, everything is PC.
 */
const K = () => SIM_CONFIG.platforms;
export const DEFAULT_PLATFORMS = ['pc'] as const;

export function platformsOpen(s: GameState): boolean {
  return unlocked(s, 'platforms');
}

export function platformsOf(p: Project): string[] {
  return p.platforms?.length ? p.platforms : ['pc'];
}

/** 0..1: the platform's life at a day (0 before its launch and after it retires). */
export function lifeShape(d: PlatformDef, day: number): number {
  if (day < d.launchDay || day >= d.endDay) return 0;
  if (day < d.peakDay) { const from = d.rampFrom ?? 0.35; return from + (1 - from) * (day - d.launchDay) / Math.max(1, d.peakDay - d.launchDay); }
  if (day < d.fadeDay) return 1;
  return 1 - 0.75 * (day - d.fadeDay) / Math.max(1, d.endDay - d.fadeDay);
}

export type PlatformStage = 'soon' | 'new' | 'rising' | 'peak' | 'fading' | 'retired';
export function platformStage(d: PlatformDef, day: number): PlatformStage {
  if (day < d.launchDay) return 'soon';
  if (day >= d.endDay) return 'retired';
  if (day < d.launchDay + K().launchTitleDays) return 'new';
  if (day < d.peakDay) return 'rising';
  if (day < d.fadeDay) return 'peak';
  return 'fading';
}

/** D-140: newer topics, by their family: action on consoles, cosy and odd games on handhelds and micro-consoles. */
const FAMILY_FIT: Partial<Record<string, Partial<Record<TopicCategory, number>>>> = {
  console: { sports: 1.3, adventure: 1.15, fantasy: 1.15, futuristic: 1.15, survival: 1.1, exploration: 1, historical: 0.95, scifi: 0.9, mystery: 0.9, humour: 0.8, daily: 0.7, experimental: 0.6, management: 0.55 },
  handheld: { daily: 1.3, humour: 1.3, experimental: 1.2, mystery: 1.1, scifi: 1, exploration: 0.95, fantasy: 0.9, historical: 0.85, sports: 0.85, adventure: 0.75, management: 0.75, survival: 0.7, futuristic: 0.6 },
  micro: { experimental: 1.3, humour: 1.25, daily: 1.2, futuristic: 0.9, survival: 0.9 },
};
function familyFit(d: PlatformDef, topicId: string): number {
  if (d.kind === 'pc') return 1;
  const t = TOPICS.find((x) => x.id === topicId);
  return (t?.opens ? FAMILY_FIT[d.kind]?.[t.category] : undefined) ?? 1;
}

/** Its audience for a game of this topic and size, at a day (PC = 1 for every game). */
export function platformShare(d: PlatformDef, topicId: string, size: ProjectSize | string, day: number): number {
  return d.market * lifeShape(d, day) * (d.topicFit[topicId] ?? familyFit(d, topicId)) * (d.sizeFit[size as 'small'] ?? 1);
}

/** Platforms a new game (or a port) can be made for today. */
export function availablePlatforms(s: GameState, day = s.day): PlatformDef[] {
  return allPlatforms(s).filter((d) => day >= d.launchDay && day < d.endDay); // HW (D-187): with the consoles made during the game
}

/** Players own several devices: the biggest audience counts whole, the others overlap. */
export function combineReach(shares: number[]): number {
  if (!shares.length) return 0;
  const m = Math.max(...shares);
  const rest = shares.reduce((a, b) => a + b, 0) - m;
  return m + rest / (1 + K().overlap * rest);
}

const exclusiveOf = (ids: string[]) => ids.length === 1 && ids[0] !== 'pc';

/**
 * Money for the versions: kits (lent for an exclusive), certification by size,
 * and the launch on each extra platform (its store, its press: a share of what
 * the studio's games of this size usually make — it grows with the studio).
 */
export function platformCost(s: GameState, ids: string[], size: ProjectSize): number {
  const excl = exclusiveOf(ids);
  const launch = Math.round((expectedRevenue(s, size) * K().launchShare) / 100) * 100;
  return ids.reduce((a, id) => { const d = platformOf(s, id); return d && d.kind !== 'pc' ? a + (excl ? 0 : d.devkit + launch) + Math.round(d.cert * (K().certSize[size] ?? 1) * certCostFactor(s)) : a; }, 0);
}

/** Extra work (a share of the game's base work): every version but the most demanding one is a port. */
export function portWorkShare(s: GameState, ids: string[]): number {
  const shares = ids.map((id) => platformOf(s, id)?.portShare ?? 0);
  if (shares.length < 2) return 0;
  const sum = shares.reduce((a, b) => a + b, 0) - Math.max(...shares);
  return sum * (1 - 0.5 * Math.min(0.8, techEffect(s, 'integration')));
}

/** Extra bugs: the technical demands of each platform (PC alone adds nothing). */
export function platformComplexity(s: GameState, ids: string[]): number {
  if (ids.length === 1 && ids[0] === 'pc') return 0;
  return ids.reduce((a, id) => a + (platformOf(s, id)?.complexity ?? 0), 0);
}

/** Why this set of platforms can't be chosen now (null = it can). */
export function platformBlock(s: GameState, ids: string[], size: ProjectSize | string): string | null {
  const unique = [...new Set(ids)];
  if (!unique.length || unique.length !== ids.length) return 'platform_invalid';
  if (unique.length === 1 && unique[0] === 'pc') return null;
  if (!platformsOpen(s)) return 'locked';
  if (unique.length > K().maxPlatforms) return 'platform_too_many';
  const open = new Set(availablePlatforms(s).map((d) => d.id));
  if (unique.some((id) => !open.has(id))) return 'platform_unavailable';
  return null;
}

/**
 * A new game's platforms (start_project): validated before anything changes
 * by the caller; here the work, the bugs, the kits and the exclusivity.
 */
export function setupPlatforms(s: GameState, p: Project, ids: string[], causeId: string): void {
  if (ids.length === 1 && ids[0] === 'pc') return;
  const base = SIM_CONFIG.work.requiredPoints[p.size] ?? 220;
  p.platforms = [...ids];
  p.requiredPoints = Math.round(p.requiredPoints + base * portWorkShare(s, ids));
  const cx = platformComplexity(s, ids);
  if (cx > 0) p.bugRateMods.push({ factor: 1 + cx, causeId });
  const cost = platformCost(s, ids, p.size);
  if (cost) book(s, 'platforms', -cost);
  if (exclusiveOf(ids)) {
    p.exclusiveUntil = s.day + 100000; // set from the release day at launch
    p.hype += K().exclusiveHype;
    const pay = exclusivePay(s, ids[0]!, p.topicId, p.size);
    if (pay > 0) {
      book(s, 'deals', pay);
      p.exclusivePaid = pay;
      chargeMaker(s, ids[0]!, pay); // HW (D-190): a rival console's maker pays it from its cash
      record(s, { kind: 'deal', text: { key: 'ledger.platforms.exclusive_deal', params: { project: p.name, platform: ids[0]!, pay } }, causes: [], tone: 0, projectId: p.id });
    }
  }
}

/**
 * What a platform's maker pays for an exclusive (once, at the start): a share
 * of what the studio's games of this size usually make, by how many players it
 * has for this game. It replaces the PC version's sales only in part.
 */
export function exclusivePay(s: GameState, id: string, topicId: string, size: ProjectSize): number {
  const d = platformOf(s, id);
  if (!d || d.kind === 'pc') return 0;
  if (ownConsole(s, id)) return 0; // HW (D-190): nobody pays the studio for an exclusive on its own console
  return Math.round((expectedRevenue(s, size) * K().exclusivePay * Math.min(1, platformShare(d, topicId, size, s.day))) / 100) * 100;
}

/** At launch: each platform's audience, the boosts and the certification. Stored (sales read it every week). */
export function platformsAtRelease(s: GameState, p: Project, shippedBugs: number): void {
  const r = p.result;
  if (!r || !p.platforms) return;
  const shares: Record<string, number> = {};
  const launchTitle: string[] = [];
  const cert: string[] = [];
  const excl = exclusiveOf(p.platforms);
  for (const id of p.platforms) {
    const d = platformOf(s, id);
    if (!d) continue;
    let sh = platformShare(d, p.topicId, p.size, s.day);
    if (excl) sh *= K().exclusiveBoost;
    if (d.kind !== 'pc' && visualsOf(p) === 'showcase') sh *= SIM_CONFIG.tree.showcaseConsole; // 0.36.0 (D-102)
    if (d.kind !== 'pc' && s.day - d.launchDay < K().launchTitleDays && d.launchDay > 0) { sh *= K().launchTitleBoost; launchTitle.push(id); }
    if (d.kind !== 'pc' && shippedBugs >= K().certBugs * certBugsFactor(s)) { sh *= K().certPenalty; cert.push(id); }
    shares[id] = Math.round(sh * 1000) / 1000;
  }
  const launch = combineReach(Object.values(shares));
  r.platforms = { shares, launch: Math.round(launch * 1000) / 1000, net: netOf(s, shares) };
  if (launchTitle.length) r.platforms.launchTitle = launchTitle;
  if (cert.length) r.platforms.cert = cert;
  if (excl) p.exclusiveUntil = s.day + K().exclusiveDays;
  record(s, { kind: 'market', text: { key: excl ? 'ledger.platforms.exclusive' : 'ledger.platforms.launch', params: { project: p.name, count: p.platforms.length, platform: p.platforms[0]! } }, causes: [], tone: 0, projectId: p.id });
  for (const id of launchTitle) record(s, { kind: 'market', text: { key: 'ledger.platforms.launch_title', params: { project: p.name, platform: id } }, causes: [], tone: 1, projectId: p.id });
  for (const id of cert) record(s, { kind: 'market', text: { key: 'ledger.platforms.cert', params: { project: p.name, platform: id, bugs: shippedBugs } }, causes: [], tone: -1, projectId: p.id });
}

/** The studio's part of each sale after the platforms' licences, weighted by audience. */
export function netOf(s: GameState, shares: Record<string, number>): number {
  let a = 0, w = 0;
  for (const [id, sh] of Object.entries(shares)) { a += sh * (1 - (platformOf(s, id)?.licence ?? 0)); w += sh; }
  return w > 0 ? Math.round((a / w) * 1000) / 1000 : 1;
}

/** Multiplier on a game's launch-week sales (1 = PC only). */
export function launchReach(p: Project): number {
  return p.result?.platforms?.launch ?? 1;
}
/** Multiplier on its later sales (tail): ports added after launch widen it. */
export function tailReach(p: Project): number {
  const pl = p.result?.platforms;
  if (!pl) return 1;
  return combineReach(Object.values(pl.shares)) / Math.max(0.01, pl.launch);
}
/**
 * HW (D-183): the share of a sale the studio keeps after the store: 70 % (the 30 % fee), and with its own
 * digital store (research) more of what sells on PC — the part of its audience that is on PC.
 */
export function storeKeep(s: GameState, p: Project): number {
  if (!techUnlock(s, 'media_digital')) return 0.7;
  const sh = p.result?.platforms?.shares;
  const total = sh ? Object.values(sh).reduce((a, b) => a + b, 0) : 1;
  const pc = sh ? (sh.pc ?? 0) / Math.max(0.0001, total) : 1;
  return 0.7 + HW.ownStoreKeep * pc;
}
export function netShare(p: Project): number {
  return p.result?.platforms?.net ?? 1;
}

// ------------------------------------------------------------------ ports

/** The audience a later version would find: the platform now, the game's age, a classic. */
export function portShareFor(s: GameState, p: Project, d: PlatformDef): number {
  const r = p.result!;
  const years = Math.max(0, (s.day - r.releasedDay) / 365);
  const min = r.averageScore >= K().classicScore ? K().classicAgeMin : K().portAgeMin;
  const age = Math.max(min, 1 - K().portAgeYearly * years);
  let sh = platformShare(d, p.topicId, p.size, s.day) * age * K().portLaunch;
  if (s.day - d.launchDay < K().launchTitleDays && d.launchDay > 0) sh *= K().launchTitleBoost;
  return Math.round(sh * 1000) / 1000;
}

export function portCost(s: GameState, p: Project, d: PlatformDef): number {
  return d.devkit + Math.round(d.cert * (K().certSize[p.size] ?? 1) * certCostFactor(s)) + Math.round((expectedRevenue(s, p.size) * K().launchShare * K().portLaunch) / 100) * 100;
}

export function portWork(p: Project, d: PlatformDef): number {
  return Math.round((SIM_CONFIG.work.requiredPoints[p.size] ?? 220) * d.portShare * K().portLate);
}

/** Why this game can't be ported there now (null = it can; "busy" is checked by the support job). */
export function portBlock(s: GameState, p: Project, platformId: string | undefined): string | null {
  if (!p.result) return 'not_released';
  if (clientOwned(p)) return 'rights_client'; // 0.38.0 (D-112)
  if (distributorHolds(s, p)) return 'dist_exclusive'; // 0.38.0 (D-113)
  if (dealExclusive(s, p)) return 'deal_exclusive'; // 0.38.0 (D-114)
  if (!platformsOpen(s)) return 'locked';
  const d = platformId ? platformOf(s, platformId) : undefined;
  if (!d || !availablePlatforms(s).some((x) => x.id === d.id)) return 'platform_unavailable';
  if (platformsOf(p).includes(d.id)) return 'platform_already';
  // B4 (D-207): ports only for games of the last year — counted from the end of a timed exclusive (its natural port).
  if (s.day - Math.max(p.result.releasedDay, p.exclusiveUntil ?? p.result.releasedDay) > SIM_CONFIG.products.recentDays) return 'too_old';
  if (p.exclusiveUntil !== undefined && s.day < p.exclusiveUntil) return 'platform_exclusive';
  if (s.company.money < portCost(s, p, d)) return 'not_enough_money';
  return null;
}

/** The port is done: a new launch on that platform (its own weeks) and a wider tail. */
export function finishPort(s: GameState, p: Project, platformId: string): number {
  const r = p.result!;
  const d = platformOf(s, platformId)!;
  const share = portShareFor(s, p, d);
  if (!r.platforms) r.platforms = { shares: { pc: 1 }, launch: 1, net: 1 };
  if (!p.platforms) p.platforms = ['pc'];
  p.platforms = [...p.platforms, platformId];
  r.platforms.shares = { ...r.platforms.shares, [platformId]: share };
  r.platforms.net = netOf(s, r.platforms.shares);
  r.platforms.port = { startDay: s.day, platformId, share };
  if (r.salesEnded) r.salesEnded = false;
  return share;
}

/** Weekly units of a port's launch weeks (like a game's first weeks, on that platform only). */
export function portWeekUnits(s: GameState, p: Project, decay: number, weeks: number): number {
  const r = p.result;
  const port = r?.platforms?.port;
  if (!r || !port) return 0;
  const w = Math.floor((s.day - port.startDay) / 7);
  if (w >= weeks) { delete r.platforms!.port; return 0; }
  const week1 = (r.weeklySales[0] ?? 0) / Math.max(0.01, r.platforms!.launch);
  return Math.round(week1 * port.share * Math.pow(decay, w));
}

// ------------------------------------------------------------------ news

/** Weekly: the platforms' lives in Empires Daily, once the studio knows about platforms. */
export function platformsWeek(s: GameState, emit: EventSink): void {
  if (!platformsOpen(s)) return;
  const first = !s.world.platformNews;
  const seen = (s.world.platformNews ??= {});
  for (const d of PLATFORMS) {
    if (d.kind === 'pc') continue;
    const stage = s.day >= d.endDay ? 4 : s.day >= d.fadeDay ? 3 : s.day >= d.launchDay ? 2 : s.day >= d.launchDay - K().announceDays ? 1 : 0;
    const before = seen[d.id] ?? 0;
    if (stage <= before) continue;
    seen[d.id] = stage;
    if (first) continue; // the studio just discovered platforms: no flood of old news
    const kind = (['platform_announced', 'platform_launched', 'platform_fading', 'platform_retired'] as const)[stage - 1]!;
    addNews(s, kind, { platform: d.id, predecessor: d.successorOf ?? '' }, stage === 1 || stage === 2 ? 'major' : 'minor', emit);
  }
}
