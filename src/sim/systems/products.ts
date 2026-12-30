import { book } from './finance';
import { noteWeekRevenue } from './salesBoard';
import { distributorHolds, localized } from './distribution';
import { clientOwned } from './commissions';
import { canStartSide } from './teams';
import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { record } from '../core/ledger';
import { nextFloat } from '../core/rng';
import { portWorkFactor, supportWorkFactor } from './research';
import { hashUnit } from './features';
import { estimateDays } from './contracts';
import type { Empirian, GameState, Project, SupportJob } from '../model/state';
import { getFounder } from '../state';
import { efficiency, officeWorkMultiplier, skillFor, skillSpeed } from './project';
import { gainXp } from './progression';
import { noteFame } from './reputation';
import { remember } from './story';
import { traitSpeed, workstationEffects } from './team';
import { demandFactor, toolMultiplier } from './world';
import { publisherCut } from './deals';
import { finishPort, netShare, storeKeep, portBlock, portCost, portShareFor, portWeekUnits, portWork } from './platforms';
import { platformOf } from './hardware';
import { getPlatform } from '../../content/platforms';

/**
 * Products that stay alive after launch (GT.6, D-064). A launched game is not
 * forgotten: it can be PATCHED (fix what shipped broken) or UPDATED (new content
 * for an audience that's still there). Both are a maintenance job — the third
 * kind of work beside your own game and contracts — so they cost the time a new
 * project would use. Nothing erases a launch: the score stays; players notice.
 * Quiet post-launch happenings tell each product's later life (memories).
 * Numbers in SIM_CONFIG.products.
 */
const K = () => SIM_CONFIG.products;
const shipped = (p: Project) => p.bugs.hidden + p.bugs.known;

export function supportOf(p: Project) {
  return p.result?.support ?? { patches: 0, updates: 0 };
}

/** Commercial state, in words: on sale (launch weeks), long tail, or retired. */
export function productStatus(p: Project): 'launch' | 'tail' | 'retired' {
  const r = p.result!;
  if (r.salesEnded) return 'retired';
  return r.weeklySales.length < SIM_CONFIG.market.salesWeeks ? 'launch' : 'tail';
}

/** 0.38.0 (D-119): special editions the studio released in the last year (re-release fatigue). */
export function recentEditions(state: GameState): number {
  const since = state.day - 365;
  let n = 0;
  for (const p of state.projects) {
    const sup = p.result?.support;
    if (!sup) continue;
    for (const d of [sup.remastered, sup.definitive, sup.collection]) if (typeof d === 'number' && d > since) n++;
  }
  return n;
}

/** B4 (D-207): a game of the last year — the only ones that get patches, DLC and ports (older: re-releases). */
export function isRecent(state: GameState, p: Project): boolean {
  return !!p.result && state.day - p.result.releasedDay <= K().recentDays;
}

/** Why a patch can't be made now (null = it can). */
export function patchBlock(state: GameState, p: Project): string | null {
  if (!p.result) return 'not_released';
  if (shipped(p) === 0) return 'no_bugs';
  if (!isRecent(state, p)) return 'too_old'; // B4 (D-207): only games of the last year
  return busy(state);
}

/** Why an update can't be made now (null = it can). */
export function updateBlock(state: GameState, p: Project): string | null {
  if (!p.result) return 'not_released';
  if (clientOwned(p)) return 'rights_client'; // 0.38.0 (D-112)
  if (p.result.averageScore < K().updateMinScore) return 'no_audience';
  if (supportOf(p).updates >= K().maxUpdates) return 'updated_enough';
  if (state.day - p.result.releasedDay > K().updateMaxAgeDays) return 'too_old';
  return busy(state);
}

/** 0.28.0 (D-087): why a special edition can't be made now (null = it can). */
export function editionBlock(state: GameState, p: Project, kind: 'remaster' | 'definitive' | 'collection'): string | null {
  const r = p.result;
  if (!r) return 'not_released';
  if (clientOwned(p)) return 'rights_client'; // 0.38.0 (D-112)
  if (distributorHolds(state, p)) return 'dist_exclusive'; // 0.38.0 (D-113)
  const sup = supportOf(p);
  const age = state.day - r.releasedDay;
  if (kind === 'remaster') {
    if (sup.remastered) return 'already_done';
    if (r.averageScore < K().remasterMinScore) return 'not_beloved';
    if (age < K().remasterMinAge) return 'too_recent';
  } else if (kind === 'definitive') {
    if (sup.definitive) return 'already_done';
    if (sup.updates < K().maxUpdates) return 'needs_updates';
    if (age < K().definitiveMinAge) return 'too_recent';
  } else {
    const saga = sagaEntries(state, p);
    if (saga.length < K().collectionMinEntries || saga[0]!.id !== p.id) return 'no_saga';
    if (sup.collection) return 'already_done';
    if (saga.some((q) => state.day - q.result!.releasedDay < K().definitiveMinAge)) return 'too_recent';
  }
  const cost = editionCost(kind);
  if (state.company.money < cost) return 'not_enough_money';
  return busy(state);
}

export function editionCost(kind: string): number {
  return kind === 'remaster' ? K().remasterCost : kind === 'definitive' ? K().definitiveCost : kind === 'collection' ? K().collectionCost : 0;
}

/** The released entries of the saga that starts with this game (the first entry carries the collection). */
function sagaEntries(state: GameState, root: Project): Project[] {
  const out: Project[] = [];
  let cur: Project | undefined = root;
  for (let i = 0; i < 50 && cur && cur.result; i++) { out.push(cur); cur = state.projects.find((q) => q.sequelOf === cur!.id); }
  return out;
}

export function busy(state: GameState): string | null {
  // 0.29.0 (D-089): next to a game in progress only with a second team.
  if (state.activeProjectId && !canStartSide(state)) return 'busy';
  return state.contracts.active || state.support ? 'busy' : null; // D-230: research does not take the team
}

/** Work points: patches grow with the bugs left; each update costs more than the last. */
export function supportWork(p: Project, kind: SupportJob['kind'], platformId?: string, s?: GameState): number {
  if (kind === 'port') { const d = s ? platformOf(s, platformId ?? '') : getPlatform(platformId ?? ''); return d ? Math.round(portWork(p, d) * (s ? portWorkFactor(s) : 1)) : 0; }
  return Math.round(baseSupportWork(p, kind) * (s ? supportWorkFactor(s, kind) : 1)); // 0.36.0 (D-102): the studio's tools
}
function baseSupportWork(p: Project, kind: SupportJob['kind']): number {
  const base = SIM_CONFIG.work.requiredPoints[p.size] ?? 220;
  if (kind === 'patch') return Math.round(K().patchBase + shipped(p) * K().patchPerBug);
  if (kind === 'remaster') return Math.round(base * K().remasterShare);
  if (kind === 'definitive') return Math.round(base * K().definitiveShare);
  if (kind === 'collection') return Math.round(base * K().collectionShare);
  return Math.round(base * K().updateShare * (1 + K().updateGrowth * supportOf(p).updates));
}

/** Working days the studio needs for it (estimate shown to the player). */
export function supportDays(state: GameState, p: Project, kind: SupportJob['kind'], platformId?: string): number {
  return estimateDays(state, supportWork(p, kind, platformId, state), kind === 'patch' || kind === 'port' ? 1 : p.focus);
}

export function startSupport(state: GameState, projectId: string, kind: SupportJob['kind'], platformId?: string): string | null {
  const p = state.projects.find((q) => q.id === projectId);
  if (!p) return 'unknown_project';
  if (kind === 'localize') return 'unknown_job'; // 0.38.0: only through a distribution offer
  const block = kind === 'patch' ? patchBlock(state, p) : kind === 'update' ? updateBlock(state, p) : kind === 'port' ? portBlock(state, p, platformId) ?? busy(state) : editionBlock(state, p, kind);
  if (block) return block;
  if (kind === 'port') book(state, 'platforms', -portCost(state, p, platformOf(state, platformId!)!)); // 0.34.0 (D-099): kits and certification, up front
  else book(state, 'editions', -editionCost(kind)); // special editions are paid up front (0.28.0)
  const causeId = record(state, { kind: 'decision', text: { key: `ledger.support.${kind}_started`, params: { project: p.name, platform: platformId ?? '' } }, causes: [], tone: 0, projectId: p.id });
  state.support = { projectId, kind, work: supportWork(p, kind, platformId, state), done: 0, startDay: state.day, causeId };
  if (kind === 'port') state.support.platformId = platformId;
  return null;
}

export function cancelSupport(state: GameState): string | null {
  if (!state.support) return 'no_support';
  state.support = null;
  return null;
}

/** One working hour of one Empirian on the maintenance job (like a contract). */
export function supportTick(state: GameState, e: Empirian, emit: EventSink, coord = 1): void {
  const job = state.support!;
  const p = state.projects.find((q) => q.id === job.projectId);
  if (!p) { state.support = null; return; }
  const isTech = job.kind === 'patch' || job.kind === 'port' || nextFloat(state.rng.work) < p.focus;
  const fx = workstationEffects(state, e);
  const area = isTech ? 'tech' : 'design';
  const pts = SIM_CONFIG.work.basePointsPerTick * skillSpeed(skillFor(e, isTech ? 1 : 0)) * efficiency(e) * traitSpeed(e, 'normal') * coord * officeWorkMultiplier(fx, area) * toolMultiplier(state, area);
  job.done += pts;
  e.activity = job.kind === 'patch' ? 'testing' : isTech ? 'coding' : 'designing';
  emit({ type: 'work', empirianId: e.id, kind: job.kind === 'patch' ? 'test' : isTech ? 'tech' : 'design', amount: pts, severity: 'info' });
  gainXp(state, e, isTech ? 'tech' : 'design', 1, emit);
  if (job.done >= job.work) finishSupport(state, p, emit);
}

function finishSupport(state: GameState, p: Project, emit: EventSink): void {
  const job = state.support!;
  const r = p.result!;
  const s = supportOf(p);
  const k = K();
  state.support = null;
  if (job.kind === 'patch') {
    const fixed = shipped(p);
    p.bugs.fixed += fixed;
    p.bugs.hidden = 0;
    p.bugs.known = 0;
    r.support = { ...s, patches: s.patches + 1, lastDay: state.day };
    // Players notice: a little goodwill and some sales while it's still on sale. The score stays.
    state.company.reputation = Math.min(100, state.company.reputation + k.patchReputation);
    noteFame(state, 'quality', k.patchFame, emit);
    if (!r.salesEnded) boost(state, p, k.patchSales, k.patchWeeks);
    const id = record(state, { kind: 'consequence', text: { key: 'ledger.support.patch_done', params: { project: p.name, count: fixed } }, causes: [job.causeId], tone: 1, projectId: p.id });
    remember(state, `support:${id}`, 'decision', { key: 'ledger.support.patch_done', params: { project: p.name, count: fixed } }, { tone: 1, projectId: p.id }, emit);
  } else if (job.kind === 'localize') {
    // 0.38.0 (D-113): adapted — its launch there starts now.
    localized(state, p, job.territory ?? '', emit);
  } else if (job.kind === 'port') {
    // 0.34.0 (D-099): a new launch on another platform (its own weeks), and a wider tail.
    const pid = job.platformId ?? '';
    finishPort(state, p, pid);
    r.support = { ...s, lastDay: state.day };
    const text = { key: 'ledger.support.port_done', params: { project: p.name, platform: pid } };
    const id = record(state, { kind: 'consequence', text, causes: [job.causeId], tone: 1, projectId: p.id });
    remember(state, `support:${id}`, 'decision', text, { tone: 1, projectId: p.id }, emit);
  } else if (job.kind === 'remaster' || job.kind === 'definitive' || job.kind === 'collection') {
    // 0.28.0 (D-087): a special edition — back in the shops, once.
    const targets = job.kind === 'collection' ? sagaEntries(state, p) : [p];
    // 0.38.0 (D-119): players tire of re-releases — each special edition of the last year weakens the next one's push.
    const fatigue = Math.pow(k.editionFatigue, recentEditions(state));
    const wave = (job.kind === 'remaster' ? k.remasterWave : job.kind === 'definitive' ? k.definitiveWave : k.collectionWave) * fatigue;
    for (const q of targets) {
      const qr = q.result!;
      if (qr.salesEnded) qr.salesEnded = false;
      qr.tailWeeks = Math.max(0, (qr.tailWeeks ?? 0) - k.updateRewind);
      qr.updateWave = { startDay: state.day, strength: wave };
    }
    r.support = { ...s, [job.kind === 'remaster' ? 'remastered' : job.kind]: state.day, lastDay: state.day };
    if (job.kind === 'remaster') state.company.reputation = Math.min(100, state.company.reputation + 1);
    const key = `ledger.support.${job.kind}_done`;
    const id = record(state, { kind: 'consequence', text: { key, params: { project: p.name, count: targets.length } }, causes: [job.causeId], tone: 1, projectId: p.id });
    remember(state, `support:${id}`, 'record', { key, params: { project: p.name, count: targets.length } }, { tone: 1, projectId: p.id }, emit);
  } else {
    // New content: back on sale (if it had stopped), a fresh push that fades; each update counts less.
    const strength = Math.pow(k.updateDiminishing, s.updates);
    r.support = { ...s, updates: s.updates + 1, lastDay: state.day };
    if (r.salesEnded) r.salesEnded = false;
    r.tailWeeks = Math.max(0, (r.tailWeeks ?? 0) - Math.round(k.updateRewind * strength));
    r.updateWave = { startDay: state.day, strength };
    noteFame(state, 'innovation', k.updateFame * strength, emit);
    const id = record(state, { kind: 'consequence', text: { key: 'ledger.support.update_done', params: { project: p.name } }, causes: [job.causeId], tone: 1, projectId: p.id });
    remember(state, `support:${id}`, 'decision', { key: 'ledger.support.update_done', params: { project: p.name } }, { tone: 1, projectId: p.id }, emit);
  }
  gainXp(state, getFounder(state), 'management', SIM_CONFIG.contracts.managementXp / 2, emit);
  emit({ type: 'support_done', projectId: p.id, kind: job.kind, severity: 'important' });
}

function boost(state: GameState, p: Project, factor: number, weeks: number): void {
  const r = p.result!;
  const prev = r.salesBoost && r.salesBoost.untilDay > state.day ? r.salesBoost.factor : 1;
  r.salesBoost = { factor: Math.max(prev, factor), untilDay: state.day + weeks * 7 };
}

// ------------------------------------------------------------- after launch

/** The version players have now: 1.0 at launch, +0.1 per patch, +1 per content update (0.19.0). */
export function productVersion(p: Project): string {
  const s = supportOf(p);
  return `${1 + s.updates}.${s.patches}`;
}

/** Anniversaries (0.19.0): 1, 5 and 10 years of a notable game — a quiet memory, no chance involved. */
function anniversaries(state: GameState, emit: EventSink): void {
  for (const p of state.projects) {
    const r = p.result;
    if (!r) continue;
    const years = Math.floor((state.day - r.releasedDay) / 365);
    if (years < 1 || (r.anniversaries ?? 0) >= years) continue;
    r.anniversaries = years;
    // Only games that left a mark, and only round years: a memory, not a yearly notice for everything.
    const notable = r.averageScore >= 7 || r.totalUnits >= K().farewellUnits;
    if (!notable || ![1, 5, 10].includes(years)) continue;
    const text = { key: years === 1 ? 'ledger.product.anniversary_one' : 'ledger.product.anniversary', params: { project: p.name, years, units: r.totalUnits } };
    remember(state, `product:${p.id}:anniversary:${years}`, 'decision', text, { tone: 1, projectId: p.id }, emit);
    emit({ type: 'product_happening', projectId: p.id, kind: 'anniversary', severity: 'important' });
  }
}

/** Weekly: the extra sales of recent content updates (a small relaunch that fades). */
function updateWaves(state: GameState, emit: EventSink): void {
  const k = K();
  for (const p of state.projects) {
    const r = p.result;
    const w = r?.updateWave;
    if (!r || !w) continue;
    const week = Math.floor((state.day - w.startDay) / 7);
    if (week >= k.updateWeeks) { delete r.updateWave; continue; }
    const week1 = r.weeklySales[0] ?? 0;
    const units = Math.round(week1 * k.updateWaveShare * w.strength * Math.pow(k.updateWaveDecay, week) * demandFactor(state, p.topicId));
    if (units <= 0) continue;
    // 0.34.0: the platforms' licences and the publisher's share apply here too (they were missing).
    const gross = Math.round(units * r.price * storeKeep(state, p) * netShare(p) * 100) / 100; // 30 % store fee (less with an own store, HW)
    const cut = publisherCut(p, gross);
    const revenue = gross - cut;
    if (cut) r.publisherTake = Math.round(((r.publisherTake ?? 0) + cut) * 100) / 100;
    r.totalUnits += units;
    r.revenue += revenue;
    book(state, 'sales', revenue);
    noteWeekRevenue(state, r, revenue); // D-224
    emit({ type: 'sales_week', projectId: p.id, units, revenue, severity: 'info' });
  }
}

/**
 * Weekly: the later life of products — quiet notes, never a window. At most one
 * happening per product and one every few weeks for the whole studio. Some are
 * good, some are not; all come from the product's real situation.
 */
/** Weekly: a port's launch weeks on its platform (0.34.0, D-099). */
function portWaves(state: GameState, emit: EventSink): void {
  for (const p of state.projects) {
    const r = p.result;
    const port = r?.platforms?.port;
    if (!r || !port) continue;
    const units = Math.round(portWeekUnits(state, p, SIM_CONFIG.market.weeklySalesDecay, SIM_CONFIG.market.salesWeeks) * demandFactor(state, p.topicId));
    if (units <= 0) continue;
    const gross = Math.round(units * r.price * 0.7 * (1 - (platformOf(state, port.platformId)?.licence ?? 0)) * 100) / 100;
    const cut = publisherCut(p, gross);
    const revenue = gross - cut;
    if (cut) r.publisherTake = Math.round(((r.publisherTake ?? 0) + cut) * 100) / 100;
    r.totalUnits += units;
    r.portUnits = (r.portUnits ?? 0) + units;
    r.revenue += revenue;
    book(state, 'sales', revenue);
    noteWeekRevenue(state, r, revenue); // D-224
    emit({ type: 'sales_week', projectId: p.id, units, revenue, severity: 'info' });
  }
}

export function productsWeek(state: GameState, emit: EventSink): void {
  updateWaves(state, emit);
  portWaves(state, emit);
  anniversaries(state, emit);
  const k = K();
  const last = state.productsLog?.lastDay;
  if (last !== undefined && state.day - last < k.happeningGapDays) return;
  const candidates: { p: Project; kind: string }[] = [];
  for (const p of state.projects) {
    const res = p.result;
    if (!res || res.happening) continue;
    const age = state.day - res.releasedDay;
    if (res.salesEnded && res.averageScore >= 6 && res.averageScore < 7.5 && age >= k.lateCriticAge) candidates.push({ p, kind: 'late_critic' });
    else if (res.averageScore < 5 && age >= k.loyalAge && !res.salesEnded) candidates.push({ p, kind: 'loyal_few' });
    else if (res.salesEnded && res.totalUnits >= k.farewellUnits) candidates.push({ p, kind: 'farewell' });
    else if (res.averageScore >= 7 && age >= k.communityAge) candidates.push({ p, kind: 'community' });
    else if (shipped(p) >= k.abandonBugs && age >= k.abandonAge && supportOf(p).patches === 0 && !p.bugReported) candidates.push({ p, kind: 'abandoned' });
  }
  // Own deterministic draw (seed + day): a new system must not reshuffle the luck of the others.
  if (!candidates.length || hashUnit(state.seed, `day${state.day}`, 'product_happening') >= k.happeningChance) return;
  const { p, kind } = candidates[Math.floor(hashUnit(state.seed, `day${state.day}`, 'product_pick') * candidates.length)]!;
  const res = p.result!;
  res.happening = kind;
  state.productsLog = { lastDay: state.day };
  let tone: -1 | 0 | 1 = 1;
  if (kind === 'late_critic') { res.salesEnded = false; res.tailWeeks = Math.max(0, (res.tailWeeks ?? 0) - 4); boost(state, p, k.lateCriticSales, 4); }
  else if (kind === 'loyal_few') { boost(state, p, k.loyalSales, 8); }
  else if (kind === 'community') { state.company.reputation = Math.min(100, state.company.reputation + 1); }
  else if (kind === 'farewell') { tone = 0; }
  else if (kind === 'abandoned') { tone = -1; noteFame(state, 'reliability', -k.abandonFame, emit); }
  const text = { key: `ledger.product.${kind}`, params: { project: p.name } };
  record(state, { kind: 'consequence', text, causes: [], tone, projectId: p.id });
  remember(state, `product:${p.id}:${kind}`, 'decision', text, { tone, projectId: p.id }, emit);
  emit({ type: 'product_happening', projectId: p.id, kind, severity: 'important' });
}

// ------------------------------------------------------------- B4 (D-207): what looking after a game brings

export type CareKind = 'patch' | 'update' | 'port' | 'remaster' | 'definitive' | 'collection';

/**
 * A rough, read-only estimate of what a job on a game brings, for the care menu: the extra money from sales
 * (rounded to hundreds, before costs) and the side of the studio's fame it helps. Uses the same numbers the
 * simulation applies; it does not draw luck, so the real result varies around it.
 */
export function supportGain(state: GameState, p: Project, kind: CareKind, platformId?: string): { money: number; fame: 'quality' | 'innovation' | 'reliability' | null } {
  const r = p.result;
  if (!r) return { money: 0, fame: null };
  const k = K();
  const week1 = r.weeklySales[0] ?? 0;
  const perUnit = r.price * storeKeep(state, p) * netShare(p);
  const demand = demandFactor(state, p.topicId);
  const wave = (share: number, strength: number, weeks: number, decay: number) => {
    let u = 0;
    for (let w = 0; w < weeks; w++) u += week1 * share * strength * Math.pow(decay, w);
    return u * demand;
  };
  const round = (x: number) => Math.max(0, Math.round(x / 100) * 100);
  if (kind === 'patch') {
    if (r.salesEnded) return { money: 0, fame: 'quality' };
    const tailNow = r.weeklySales.length < SIM_CONFIG.market.salesWeeks
      ? (r.weeklySales[r.weeklySales.length - 1] ?? 0)
      : week1 * SIM_CONFIG.market.tailShare * Math.pow(SIM_CONFIG.market.tailDecay, r.tailWeeks ?? 0) * demand;
    return { money: round(tailNow * (k.patchSales - 1) * k.patchWeeks * perUnit), fame: 'quality' };
  }
  if (kind === 'update') return { money: round(wave(k.updateWaveShare, Math.pow(k.updateDiminishing, supportOf(p).updates), k.updateWeeks, k.updateWaveDecay) * perUnit), fame: 'innovation' };
  if (kind === 'port') {
    const d = platformOf(state, platformId ?? '');
    if (!d) return { money: 0, fame: null };
    const base = week1 / Math.max(0.01, r.platforms?.launch ?? 1);
    let u = 0;
    for (let w = 0; w < SIM_CONFIG.market.salesWeeks; w++) u += base * portShareFor(state, p, d) * Math.pow(SIM_CONFIG.market.weeklySalesDecay, w);
    return { money: round(u * demand * r.price * 0.7 * (1 - (d.licence ?? 0))), fame: null };
  }
  const fatigue = Math.pow(k.editionFatigue, recentEditions(state));
  const strength = (kind === 'remaster' ? k.remasterWave : kind === 'definitive' ? k.definitiveWave : k.collectionWave) * fatigue;
  const n = kind === 'collection' ? sagaEntries(state, p).length : 1;
  return { money: round(wave(k.updateWaveShare, strength, k.updateWeeks, k.updateWaveDecay) * perUnit * n), fame: null };
}
