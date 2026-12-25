import type { EventSink } from '../core/events';
import { consoleKnowFactor } from './knowhow';
import { record } from '../core/ledger';
import { yearOf } from '../core/calendar';
import type { ConsoleDesign, ConsoleState, GameState, MakerState, Project } from '../model/state';
import { HW } from '../hwConfig';
import { SIM_CONFIG } from '../config';
import {
  CONTROLLER_DEF, FIRST_RUN, HANDHELD, MAKERS, MEDIA_DEF, partById, POSITION_SEGMENT, RUMBLE, SEGMENTS, SHELLS, STATIC_SPECS,
  type MakerDef, type Segment,
} from '../../content/hardware';
import { getPlatform as staticPlatform, PLATFORMS, type PlatformDef } from '../../content/platforms';
import { book } from './finance';
import { hashUnit } from './features';
import { techLevel, techUnlock } from './research';
import { genCost, genPower, techGen, MAX_GEN } from './techgen';
import { eraOf } from './industry';
import { addNews } from './world';
import { remember } from './story';
import { leavesReserve } from './funds';

/**
 * HW (D-186 to D-188): consoles. The studio designs one (identity, parts,
 * format, controller, price), pays its development week by week, launches it
 * with a first production run and marketing, and then sells it against the
 * others in a market of buyers' groups. Rival companies do the same on their
 * own, by their strategy, their cash and their results. The established
 * consoles (Kubo, Pip, Nimbo…) take part in the same market: their games'
 * audience moves with their share, and stays exactly as it was while no new
 * console exists.
 *
 * A console on the market is a platform: games are made for it, its installed
 * base is their audience and its owner's royalty is the licence other studios
 * pay (the studio pays none on its own consoles).
 */
const C = () => HW.console;
const M = () => HW.market;
const MK = () => HW.makers;
const Y = 365;

// ------------------------------------------------------------- the design

export interface ConsoleStats {
  /** Power at its generation (1 = the best parts of generation 1) and the generation of its parts. */
  power: number; gen: number;
  unitCost: number; reliability: number;
  watts: number; cooling: number;
  recPrice: number;
  handheld: boolean;
  /** Warnings the designer shows: 'hot' (cooling short), 'handheld_hot' (too much for a handheld). */
  problems: string[];
}

export interface StatsOpts {
  efficiency?: boolean; mfg?: boolean;
  /** The day the parts were chosen: they keep that day's generation (a console designed in one generation and launched in the next is not rebuilt with dearer, newer parts; its parts are just cheaper by then). */
  partsDay?: number;
}

/** What a design would be if built today (the same function for the studio and its rivals). */
export function consoleStats(d: ConsoleDesign, day: number, o: StatsOpts = {}): ConsoleStats {
  const g = techGen(o.partsDay ?? day);
  const cpu = partById(d.cpu)!, gpu = partById(d.gpu)!, mem = partById(d.memory)!, sto = partById(d.storage)!, cool = partById(d.cooling)!;
  const ahead = cpu.ahead || gpu.ahead ? 1 : 0;
  const gen = Math.max(1, Math.min(MAX_GEN, g + ahead - (d.oldParts ? 1 : 0)));
  const chip = (0.45 * cpu.power + 0.55 * gpu.power) * mem.power;
  const power = Math.round(chip * Math.pow(1 / HW.genAge, gen - 1) * 1000) / 1000;
  const handheld = d.positioning === 'handheld';
  let watts = cpu.watts + gpu.watts + mem.watts + sto.watts;
  if (o.efficiency) watts *= 0.7;
  watts = Math.round(watts);
  const problems: string[] = [];
  if (handheld && watts > HANDHELD.maxWatts) problems.push('handheld_hot');
  const capacity = handheld ? HANDHELD.maxWatts : cool.watts;
  let rel = cpu.reliability * gpu.reliability * mem.reliability * sto.reliability * cool.reliability * MEDIA_DEF[d.media].reliability;
  if (watts > capacity) { rel *= Math.max(0.6, 1 - C().overheat * (watts / capacity - 1)); problems.push('hot'); }
  // Parts get cheaper with the years of their generation; older parts are cheaper still.
  const partGenStart = d.oldParts ? Math.max(1, g - 1) : g;
  const chipCost = (cpu.cost + gpu.cost + mem.cost + sto.cost) * Math.pow(1.1, gen - 1) * genCost(partGenStart, day);
  let cost = chipCost + (handheld ? 0 : cool.cost) + MEDIA_DEF[d.media].cost + CONTROLLER_DEF[d.controller].cost + (d.rumble ? RUMBLE.cost : 0)
    + SHELLS[d.style].cost + (handheld ? HANDHELD.cost : 0) + C().assembly;
  if (o.mfg) cost *= 1 - C().mfgCut;
  const unitCost = Math.round(cost);
  return { power, gen, unitCost, reliability: Math.round(rel * 1000) / 1000, watts, cooling: capacity, recPrice: Math.round(unitCost * 1.08 / (1 - C().retailCut) / 10) * 10 - 1 /* covers the cost and the shops' cut, with a small margin */, handheld, problems };
}

function playerOpts(s: GameState): StatsOpts {
  return { efficiency: techUnlock(s, 'hw_efficiency') > 0, mfg: techUnlock(s, 'mfg') > 0 };
}
export function playerStats(s: GameState, d: ConsoleDesign): ConsoleStats {
  return consoleStats(d, s.day, playerOpts(s));
}

/** The parts and choices the studio can use now (its research). */
export function partOpen(s: GameState, partId: string): boolean {
  const p = partById(partId);
  return !!p && (!p.needs || techUnlock(s, p.needs) > 0) && techUnlock(s, 'hw_basic') > 0;
}

/** Development: how long and how much (the whole), from the design's ambition and the studio's research. */
export function devPlan(s: GameState, d: ConsoleDesign): { days: number; cost: number; weekly: number } {
  const st = playerStats(s, d);
  const rel = st.power / Math.pow(1 / HW.genAge, techGen(s.day) - 1); // ambition within its generation
  const research = 0.1 * (techLevel(s, 'console_architecture') >= 2 ? 1 : 0) + 0.06 * (techLevel(s, 'system_os') >= 2 ? 1 : 0) + 0.06 * (techUnlock(s, 'hw_custom') ? 1 : 0);
  // EC (D-197): hardware know-how (research, earlier consoles) shortens development.
  const days = Math.round(Math.max(C().devMin, Math.min(C().devMax, (C().devDays * (0.7 + 0.5 * rel) * (1 - research) + (st.handheld ? 60 : 0)) * consoleKnowFactor(s))));
  const cost = Math.round((C().devCost + C().devCostPerPower * rel + (st.handheld ? C().handheldDev : 0)) * (1 + C().genDevGrowth * (techGen(s.day) - 1)) / 10000) * 10000;
  return { days, cost, weekly: Math.round(cost / Math.max(1, days / 7)) };
}

/** First production run and launch marketing (paid at launch). */
export function launchCost(s: GameState, d: ConsoleDesign): number {
  return FIRST_RUN[d.firstRun] * playerStats(s, d).unitCost + (C().marketing[d.marketing] ?? 0);
}

/** Why the studio can't start this console now (null = it can). */
export function consoleBlock(s: GameState, d: ConsoleDesign): string | null {
  if (techUnlock(s, 'console') <= 0) return 'locked';
  if (s.hardware?.project) return 'console_in_progress';
  if (s.company.reputation < C().minReputation) return 'console_reputation';
  if (!d.name.trim()) return 'console_name';
  for (const id of [d.cpu, d.gpu, d.memory, d.storage, d.cooling]) if (!partOpen(s, id)) return 'console_part';
  if (d.positioning === 'handheld' && !techUnlock(s, HANDHELD.needs)) return 'console_part';
  if (MEDIA_DEF[d.media].needs.some((u) => !techUnlock(s, u))) return 'console_part';
  const pad = CONTROLLER_DEF[d.controller].needs;
  if (pad && !techUnlock(s, pad)) return 'console_part';
  if (d.rumble && !techUnlock(s, RUMBLE.needs)) return 'console_part';
  if (playerStats(s, d).problems.includes('handheld_hot')) return 'console_handheld_hot';
  if (!(d.price > 0) || d.price > 2000) return 'invalid_price';
  if (!(d.royalty >= C().royaltyMin && d.royalty <= C().royaltyMax)) return 'console_royalty';
  const plan = devPlan(s, d);
  if (s.company.money < plan.weekly * 8) return 'not_enough_money';
  if (!leavesReserve(s, plan.weekly * 8)) return 'no_reserve';
  return null;
}

export function startConsole(s: GameState, d: ConsoleDesign): string | null {
  const block = consoleBlock(s, d);
  if (block) return block;
  const plan = devPlan(s, d);
  const hw = (s.hardware ??= { consoles: [], seq: 0 });
  const causeId = record(s, { kind: 'decision', text: { key: 'ledger.console.started', params: { name: d.name, cost: plan.cost, days: plan.days } }, causes: [], tone: 0 });
  hw.project = { design: { ...d, name: d.name.trim().slice(0, 24) }, startDay: s.day, work: plan.days, done: 0, weekly: plan.weekly, spent: 0, causeId };
  return null;
}

/** Cancelled: what was spent is gone. Games made for it stay as they are (without that version). */
export function cancelConsole(s: GameState): string | null {
  const p = s.hardware?.project;
  if (!p) return 'no_console';
  record(s, { kind: 'decision', text: { key: 'ledger.console.cancelled', params: { name: p.design.name, spent: p.spent } }, causes: [p.causeId], tone: -1 });
  s.hardware!.project = null;
  for (const g of s.projects) if (g.platforms?.includes(PROJECT_ID)) g.platforms = g.platforms.filter((x) => x !== PROJECT_ID).length ? g.platforms.filter((x) => x !== PROJECT_ID) : ['pc'];
  return null;
}

/** The id games use for the studio's console while it is in development (it becomes its real id at launch). */
export const PROJECT_ID = 'hw-next';

/** Day the console in development should launch. */
export function projectLaunchDay(s: GameState): number | null {
  const p = s.hardware?.project;
  return p ? p.startDay + p.work : null;
}

/** Weekly: the development is paid and moves on; when done, the console launches. */
function projectWeek(s: GameState, emit: EventSink): void {
  const hw = s.hardware;
  const p = hw?.project;
  if (!hw || !p) return;
  book(s, 'hardware', -p.weekly);
  p.spent += p.weekly;
  p.done = Math.min(p.work, s.day - p.startDay);
  if (p.done < p.work) return;
  // Launch: the first production run and the marketing are paid now (it can run the studio short, as any big bet).
  const d = p.design;
  const st = consoleStats(d, s.day, { ...playerOpts(s), partsDay: p.startDay });
  const run = FIRST_RUN[d.firstRun];
  book(s, 'hardware', -run * st.unitCost);
  book(s, 'marketing', -(C().marketing[d.marketing] ?? 0));
  hw.project = null;
  const prev = hw.consoles.length ? s.world.consoles?.find((c) => c.id === hw.consoles[hw.consoles.length - 1]) : undefined;
  const c = launch(s, 'player', 'player', d, st, emit, prev?.id);
  c.stock = run;
  c.spent = p.spent + run * st.unitCost + (C().marketing[d.marketing] ?? 0);
  hw.consoles.push(c.id);
  // Games made for it while it was being built: their version comes out now (a launch on it).
  for (const g of s.projects) {
    if (!g.platforms?.includes(PROJECT_ID)) continue;
    g.platforms = g.platforms.map((x) => (x === PROJECT_ID ? c.id : x));
    const sh = g.result?.platforms?.shares;
    if (g.result && sh && PROJECT_ID in sh) {
      delete sh[PROJECT_ID];
      launchWaiting(s, g, c.id);
    }
  }
  const first = hw.consoles.length === 1;
  record(s, { kind: 'consequence', text: { key: first ? 'ledger.console.first' : 'ledger.console.launched', params: { name: d.name, run, price: d.price } }, causes: [p.causeId], tone: 1 });
  remember(s, `console:${c.id}`, 'legacy', { key: first ? 'memory.console_first' : 'memory.console', params: { name: d.name } }, { tone: 1 }, emit);
  emit({ type: 'console_launched', consoleId: c.id, first, severity: 'decisive' });
}

/** A game released for the console before it existed: its version launches with the console (launch title). */
function launchWaiting(s: GameState, g: Project, consoleId: string): void {
  const r = g.result!;
  const d = platformDefOf(s, consoleId);
  if (!d || !r.platforms) return;
  const share = Math.round(platformDefShare(d, g) * SIM_CONFIG.platforms.launchTitleBoost * 1000) / 1000;
  r.platforms.shares = { ...r.platforms.shares, [consoleId]: share };
  if (!r.platforms.port) r.platforms.port = { startDay: s.day, platformId: consoleId, share };
  (r.platforms.launchTitle ??= []).push(consoleId);
  if (r.salesEnded) r.salesEnded = false;
}

function platformDefShare(d: PlatformDef, g: Project): number {
  return d.market * (d.topicFit[g.topicId] ?? 1) * (d.sizeFit[g.size as 'small'] ?? 1);
}

/** The launch campaign's push; the studio's goes further with technology marketing (D-183). */
function launchPush(s: GameState, owner: string, d: ConsoleDesign): number {
  const base = C().push[d.marketing] ?? 0.35;
  return owner === 'player' && techUnlock(s, 'tech_marketing') ? Math.round(base * C().techMarketingPush * 1000) / 1000 : base;
}

/** Creates a console on the market (the studio's or a rival's). */
function launch(s: GameState, owner: string, maker: string, d: ConsoleDesign, st: ConsoleStats, emit: EventSink, successorOf?: string): ConsoleState {
  const w = (s.world.consoles ??= []);
  const hw = (s.hardware ??= { consoles: [], seq: 0 });
  const id = owner === 'player' ? `hwp${++hw.seq}` : `hw-${maker}-${(s.world.makers?.[maker]?.consoles.length ?? 0) + 1}`;
  const c: ConsoleState = {
    id, owner, maker, name: d.name, handheld: st.handheld, gen: st.gen, design: d,
    power: st.power, unitCost: st.unitCost, reliability: st.reliability, price: d.price, royalty: d.royalty,
    launchDay: s.day, units: 0, stock: 0, weekly: [], earned: 0, spent: 0, thirdParty: 0,
    push: launchPush(s, owner, d), share: 0,
  };
  if (successorOf) c.successorOf = successorOf;
  w.push(c);
  addNews(s, 'console_launched', { console: id, maker: owner === 'player' ? 'player' : maker, price: d.price, player: owner === 'player' ? 1 : 0 }, owner === 'player' || !w.some((x) => x.owner !== 'static' && x.id !== id) ? 'major' : 'minor', emit);
  return c;
}

// ------------------------------------------------------------- platforms

/** The established consoles' ConsoleState (they compete in the same market). */
/**
 * The established consoles not registered yet (read-only). One registered late (an older saved game)
 * starts with the players its audience already had, so its base is not counted from zero.
 */
export function staticMissing(s: GameState): ConsoleState[] {
  const w = s.world.consoles ?? [];
  const out: ConsoleState[] = [];
  for (const p of PLATFORMS) {
    const spec = STATIC_SPECS[p.id];
    if (!spec || s.day < p.launchDay || w.some((c) => c.id === p.id)) continue;
    const late = s.day - p.launchDay > 14;
    out.push({
      id: p.id, owner: 'static', maker: MAKERS.find((m) => m.line && p.id.startsWith(m.line))?.id ?? 'hanami', name: '', handheld: !!spec.handheld, gen: spec.gen,
      power: spec.power * Math.pow(1 / HW.genAge, spec.gen - 1), unitCost: Math.round(spec.price * 0.85), reliability: 0.985, price: spec.price, royalty: p.licence,
      launchDay: p.launchDay, endDay: p.endDay, units: late ? Math.round(p.market * staticLife(p, s.day) * M().unitsPerMarket) : 0, stock: 0, weekly: [], earned: 0, spent: 0, thirdParty: 0, push: 0, share: 0,
    });
  }
  return out;
}
function ensureStatic(s: GameState): void {
  const add = staticMissing(s);
  if (add.length) (s.world.consoles ??= []).push(...add);
}
/** Every console known now, the established ones included even before the first week registers them (read-only). */
export function knownConsoles(s: GameState): ConsoleState[] {
  return [...(s.world.consoles ?? []), ...staticMissing(s)];
}

/** Installed base that still plays (older units fade from the audience). */
export function activeBase(c: ConsoleState, day: number): number {
  const age = (day - c.launchDay) / Y;
  const fade = age < M().activeYears ? 1 : Math.max(0.25, 1 - 0.25 * (age - M().activeYears));
  return Math.round(c.units * fade);
}

const POS_TOPICS: Record<string, Record<string, number>> = {
  core: { kart: 1.35, pirates: 1.2, robots: 1.15, 'space-farm': 0.85, cooking: 0.6, 'cat-puzzle': 0.4, mystery: 0.9, city: 0.55 },
  premium: { kart: 1.3, pirates: 1.25, robots: 1.25, 'space-farm': 0.9, cooking: 0.55, 'cat-puzzle': 0.4, mystery: 0.95, city: 0.6 },
  handheld: { 'cat-puzzle': 1.4, cooking: 1.3, 'space-farm': 1.1, kart: 0.85, pirates: 0.65, robots: 0.5, mystery: 1.15, city: 0.7 },
  family: { kart: 1.3, cooking: 1.25, 'cat-puzzle': 1.2, 'space-farm': 1.1, pirates: 0.9, robots: 0.8, mystery: 0.8, city: 0.9 },
  budget: { kart: 1.1, 'cat-puzzle': 1.1, cooking: 1, 'space-farm': 1, pirates: 1, robots: 0.9, mystery: 0.9, city: 0.8 },
  experimental: { 'cat-puzzle': 1.3, cooking: 1.2, 'space-farm': 1.2, kart: 0.9, pirates: 0.9, robots: 1, mystery: 1.1, city: 1.15 },
};
const POS_SIZES: Record<string, Partial<Record<'small' | 'medium' | 'large', number>>> = {
  core: { small: 0.6, medium: 1, large: 1.25 }, premium: { small: 0.5, medium: 1, large: 1.35 },
  handheld: { small: 1.25, medium: 0.85, large: 0.5 }, family: { small: 1.1, medium: 1, large: 0.8 },
  budget: { small: 1.15, medium: 1, large: 0.7 }, experimental: { small: 1.3, medium: 0.9, large: 0.6 },
};

/** Recent weekly sales (last 4 weeks), for the audience a game made now will find over its life. */
function recentWeekly(c: ConsoleState): number {
  const xs = c.weekly.slice(-4);
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

/**
 * A console made during the game, seen as a platform. Its audience is its
 * active base plus a year of its current sales (games sell for months). The
 * studio pays no licence, kit or launch on its own consoles.
 */
export function platformDefOf(s: GameState, id: string): PlatformDef | undefined {
  const c = s.world.consoles?.find((x) => x.id === id);
  if (!c || c.owner === 'static') return undefined;
  const own = c.owner === 'player';
  const pos = c.design?.positioning ?? 'core';
  const end = c.endDay ?? 1e9;
  const market = Math.max(0.02, (activeBase(c, s.day) + recentWeekly(c) * 52) / M().unitsPerMarket);
  const os = own ? techLevel(s, 'system_os') : 1;
  return {
    id: c.id, kind: c.handheld ? 'handheld' : 'console', successorOf: c.successorOf,
    launchDay: c.launchDay, peakDay: c.launchDay, fadeDay: end, endDay: end, rampFrom: 1,
    market: Math.round(market * 1000) / 1000,
    topicFit: POS_TOPICS[pos] ?? POS_TOPICS.core!, sizeFit: POS_SIZES[pos] ?? POS_SIZES.core!,
    devkit: own ? 0 : 1500 + 1000 * c.gen, cert: own ? 400 : 800 + 400 * c.gen,
    portShare: c.handheld ? 0.22 : 0.33 + 0.02 * c.gen, complexity: Math.max(0.05, 0.12 + 0.03 * c.gen - 0.04 * os),
    // The studio pays no royalty on its own console; every game pays for its copies (cartridges are dear).
    licence: Math.round(((own ? 0 : c.royalty) + (c.design ? MEDIA_DEF[c.design.media].copyCost : 0)) * 1000) / 1000,
  };
}

/** A rival maker pays for something (an exclusive): from its cash. */
export function chargeMaker(s: GameState, consoleId: string, amount: number): void {
  const c = s.world.consoles?.find((x) => x.id === consoleId);
  const m = c && c.owner !== 'player' && c.owner !== 'static' ? s.world.makers?.[c.maker] : undefined;
  if (m) m.cash -= amount;
}

/** Is this platform the studio's own console (on sale or in development)? */
export function ownConsole(s: GameState, id: string): boolean {
  return id === PROJECT_ID ? !!s.hardware?.project : (s.hardware?.consoles ?? []).includes(id);
}

/** Competition pressure on an established console (1 while no new console exists). */
export function staticPressure(s: GameState, id: string): number {
  return s.world.consoles?.find((c) => c.id === id && c.owner === 'static')?.pressure ?? 1;
}

/** Every platform that exists or existed: the fixed ones (with their pressure) and the ones made during the game. */
export function platformOf(s: GameState, id: string): PlatformDef | undefined {
  if (id === PROJECT_ID) return projectDef(s);
  const d = staticPlatform(id);
  if (d) {
    const pr = staticPressure(s, id);
    return pr === 1 ? d : { ...d, market: d.market * pr };
  }
  return platformDefOf(s, id);
}
export function allPlatforms(s: GameState): PlatformDef[] {
  const out = PLATFORMS.map((d) => platformOf(s, d.id)!);
  for (const c of s.world.consoles ?? []) if (c.owner !== 'static') out.push(platformDefOf(s, c.id)!);
  const next = projectDef(s);
  if (next) out.push(next);
  return out;
}

/**
 * The studio's console in development, as a platform games can already be made for (launch titles): it
 * has no players until it launches; a game out before then gets its version at the console's launch.
 */
function projectDef(s: GameState): PlatformDef | undefined {
  const p = s.hardware?.project;
  if (!p) return undefined;
  const pos = p.design.positioning;
  const handheld = pos === 'handheld';
  return {
    id: PROJECT_ID, kind: handheld ? 'handheld' : 'console', launchDay: p.startDay, peakDay: p.startDay, fadeDay: 1e9, endDay: 1e9, rampFrom: 1,
    market: 0, topicFit: POS_TOPICS[pos] ?? POS_TOPICS.core!, sizeFit: POS_SIZES[pos] ?? POS_SIZES.core!,
    devkit: 0, cert: 400, portShare: handheld ? 0.22 : 0.35, complexity: Math.max(0.05, 0.15 - 0.04 * techLevel(s, 'system_os')), licence: MEDIA_DEF[p.design.media].copyCost,
  };
}

// ------------------------------------------------------------- the market

/** Games the console has (last two years): other studios' and the studio's own (exclusives count more). */
export function catalogue(s: GameState, c: ConsoleState): number {
  let own = 0;
  for (const p of s.projects) {
    const r = p.result;
    if (!r || s.day - r.releasedDay > 2 * Y || !p.platforms?.includes(c.id)) continue;
    own += p.platforms.length === 1 ? M().exclusiveWeight : M().ownGameWeight;
  }
  let third = c.thirdParty;
  if (c.owner === 'static') { const d = staticPlatform(c.id); third = d ? 22 * staticLife(d, s.day) : 0; }
  // Backward compatibility: the predecessor's games count during the first two years.
  if (c.successorOf && c.design && techCompat(s, c) && s.day - c.launchDay < 2 * Y) {
    const prev = s.world.consoles?.find((x) => x.id === c.successorOf);
    if (prev) third += 0.5 * prev.thirdParty;
  }
  return Math.round((third + own) * 10) / 10;
}
function techCompat(s: GameState, c: ConsoleState): boolean {
  return c.owner === 'player' ? techUnlock(s, 'compat') > 0 : c.maker === 'hanami' || c.maker === 'pocketeer';
}
function staticLife(d: PlatformDef, day: number): number {
  if (day < d.launchDay || day >= d.endDay) return 0;
  if (day < d.peakDay) { const from = d.rampFrom ?? 0.35; return from + (1 - from) * (day - d.launchDay) / Math.max(1, d.peakDay - d.launchDay); }
  if (day < d.fadeDay) return 1;
  return 1 - 0.75 * (day - d.fadeDay) / Math.max(1, d.endDay - d.fadeDay);
}

function brandOf(s: GameState, c: ConsoleState): number {
  // A newcomer to hardware: its games' reputation helps, but a brand of consoles is built console after console (HW7: it outranked the established makers).
  if (c.owner === 'player') return Math.min(0.7, Math.max(0, Math.min(1, s.company.reputation / 100)) * 0.35 + 0.15 * Math.max(0, (s.hardware?.consoles.indexOf(c.id) ?? 0)));
  return M().brand[c.maker] ?? 0;
}

/** Things a buyer of this group likes in this console (shell, format, controller, positioning). */
function fitFor(s: GameState, c: ConsoleState, g: Segment): number {
  const d = c.design;
  const spec = c.owner === 'static' ? STATIC_SPECS[c.id] : undefined;
  const pos = d?.positioning ?? spec?.positioning ?? 'core';
  const style = d?.style ?? spec?.style ?? 'minimal';
  const media = d?.media ?? spec?.media ?? 'cartridge';
  const pad = d?.controller ?? spec?.controller ?? 'basic';
  let f = 0;
  const target = POSITION_SEGMENT[pos];
  if (target === g) f += 0.6;
  else if (pos === 'experimental') f += 0.2;
  f += SHELLS[style].likes[g] ?? 0;
  f += MEDIA_DEF[media].likes[g] ?? 0;
  f += CONTROLLER_DEF[pad].likes[g] ?? 0;
  if (d?.rumble) f += RUMBLE.likes[g] ?? 0;
  if (media === 'digital') f += eraOf(s.day) === 'garage' ? M().digitalEarly : M().digitalLate;
  if (d) f += 0.08 * ((partById(d.storage)?.power ?? 1) - 1) * (g === 'core' || g === 'enthusiast' ? 1 : 0);
  return f;
}

/** How much a buyer of this group wants this console now (the logit's utility). */
function utility(s: GameState, c: ConsoleState, g: Segment, cat: number): number {
  const year = yearOf(s.day);
  const rel = c.power * genPower(c.gen, s.day) / Math.pow(1 / HW.genAge, techGen(s.day) - 1);
  const ref = M().refPrice * (1 + M().refPriceGrowth * (year - 1));
  let u = (M().powerW[g] ?? 1) * rel - (M().priceW[g] ?? 1) * (c.price / ref)
    + M().catalogueW * Math.log(1 + cat) + M().fitW * fitFor(s, c, g) * 1.6
    - M().reliabilityW * (1 - c.reliability) + M().brandW * brandOf(s, c) + M().pushW * c.push
    + M().noveltyW * Math.max(0, 1 - (s.day - c.launchDay) / Y)
    // Old consoles leave the shops: past their active years, fewer people pick them, year after year.
    - M().ageW * Math.max(0, (s.day - c.launchDay) / Y - M().activeYears);
  if (g === 'portable' && !c.handheld) u -= M().portableNoHandheld;
  if (g !== 'portable' && c.handheld) u -= M().handheldMismatch;
  return u;
}

/** Buyers this week, by group. */
export function weeklyBuyers(s: GameState): Record<Segment, number> {
  const total = M().weeklyBuyers * Math.pow(1 + M().growth, yearOf(s.day) - 1);
  const mix = M().segments[eraOf(s.day)] ?? M().segments.garage!;
  const out = {} as Record<Segment, number>;
  for (const g of SEGMENTS) out[g] = total * (mix[g] ?? 0);
  return out;
}

function onSale(c: ConsoleState, day: number): boolean {
  return day >= c.launchDay && (c.endDay === undefined || day < c.endDay);
}

/** Units each console sells this week (pure: also used for "what if" in the designer and the pressure). */
export function marketShares(s: GameState, consoles: ConsoleState[]): Record<string, number> {
  const buyers = weeklyBuyers(s);
  const units: Record<string, number> = {};
  const cats = new Map(consoles.map((c) => [c.id, catalogue(s, c)]));
  for (const g of SEGMENTS) {
    const ex = consoles.map((c) => Math.exp(utility(s, c, g, cats.get(c.id)!)));
    const denom = Math.exp(M().outside) + ex.reduce((a, b) => a + b, 0);
    consoles.forEach((c, i) => { units[c.id] = (units[c.id] ?? 0) + buyers[g] * ex[i]! / denom; });
  }
  for (const k of Object.keys(units)) units[k] = Math.round(units[k]!);
  return units;
}

/** Strongest reason a console sells (or not), for the industry view. */
function whyOf(s: GameState, c: ConsoleState): string {
  const rel = c.power * genPower(c.gen, s.day) / Math.pow(1 / HW.genAge, techGen(s.day) - 1);
  const ref = M().refPrice * (1 + M().refPriceGrowth * (yearOf(s.day) - 1));
  const cat = catalogue(s, c);
  if (c.reliability < 0.9) return 'unreliable';
  if (s.day - c.launchDay < 120) return 'new';
  if (cat < 4) return 'few_games';
  if (cat > 18) return 'games';
  if (rel < 0.6) return 'old';
  if (c.price < ref * 0.75) return 'cheap';
  if (c.price > ref * 1.4) return 'dear';
  if (rel > 0.9) return 'power';
  return 'balanced';
}

/**
 * Weekly: who buys what. Units, money for the studio (margin, royalties),
 * cash for the rivals, other studios' games, the established consoles'
 * pressure, retirements and the news.
 */
function marketWeekInner(s: GameState, emit: EventSink): void {
  ensureStatic(s);
  const all = (s.world.consoles ?? []).filter((c) => onSale(c, s.day));
  if (!all.length) return;
  const units = marketShares(s, all);
  const total = Object.values(units).reduce((a, b) => a + b, 0) || 1;
  // The established consoles' audience follows their share against the new ones (1 while there are none).
  const statics = all.filter((c) => c.owner === 'static');
  const dynamic = all.some((c) => c.owner !== 'static');
  const base = dynamic ? marketShares(s, statics) : units;
  for (const c of statics) {
    const pr = dynamic ? (units[c.id] ?? 0) / Math.max(1, base[c.id] ?? 0) : 1;
    const v = Math.round(Math.max(M().pressureMin, Math.min(M().pressureMax, pr)) * 1000) / 1000;
    if (v === 1) delete c.pressure; else c.pressure = v;
  }
  const leaderBefore = s.world.consoles!.filter((c) => c.share > 0).sort((a, b) => b.share - a.share)[0]?.id;
  for (const c of all) {
    // Without money (in the red) the studio can't pay for new units: it sells only what is in stock (D-137).
    const broke = c.owner === 'player' && s.company.money <= 0;
    const u = broke ? Math.min(units[c.id] ?? 0, c.stock) : units[c.id] ?? 0;
    c.units += u;
    c.weekly.push(u);
    if (c.weekly.length > 26) c.weekly.shift();
    c.share = Math.round((u / total) * 1000) / 1000;
    c.push = Math.round(c.push * C().pushDecay * 1000) / 1000;
    c.why = broke ? 'no_funds' : whyOf(s, c);
    if (c.owner === 'static') continue;
    // A rival passes its savings on: a price cut every two years on sale.
    if (c.owner !== 'player' && c.design && s.day > c.launchDay && (s.day - c.launchDay) % (2 * Y) < 7) {
      const cut = Math.round(c.price * 0.88 / 10) * 10 - 1;
      if (cut * 0.8 >= currentUnitCost(s, c) * 1.08) c.price = cut; // never below what it costs to make
    }
    // Other studios' games: they come with a big, easy, cheap-to-license console (and the studio's fund).
    const base0 = activeBase(c, s.day);
    const own = c.owner === 'player';
    const ease = own ? 0.8 + 0.2 * techLevel(s, 'system_os') : 1;
    const eco = own && techUnlock(s, 'ecosystem') ? 1.6 : 1;
    const fund = own && (s.hardware?.devFundUntil ?? 0) > s.day ? 1.8 : 1;
    const royaltyEffect = 1.3 - c.royalty * 2; // 10 % → 1.1, 30 % → 0.7
    c.thirdParty = Math.round((c.thirdParty * M().thirdFade + M().thirdRate * Math.sqrt(base0 / 100000) * ease * eco * fund * royaltyEffect) * 100) / 100;
    // Money: the margin on each unit and the royalties of other studios' games.
    const cut = own && techUnlock(s, 'retail') ? C().retailCutOwn : own ? C().retailCut : 0.2;
    const cost = currentUnitCost(s, c);
    const made = Math.max(0, u - c.stock);
    c.stock = Math.max(0, c.stock - u);
    const revenue = Math.round(u * c.price * (1 - cut));
    const production = made * cost + C().lineWeekly;
    const royalties = Math.round(base0 * M().thirdAttach * Math.min(1, c.thirdParty / M().thirdFull) * M().thirdPrice * c.royalty);
    c.earned += revenue + royalties;
    c.spent += production;
    if (own) {
      book(s, 'hardware', revenue + royalties);
      book(s, 'hardware', -production);
    } else {
      const m = s.world.makers?.[c.maker];
      if (m) m.cash += revenue + royalties - production;
    }
    lifeEvents(s, c, emit);
  }
  const leader = s.world.consoles!.filter((c) => onSale(c, s.day)).sort((a, b) => b.share - a.share)[0];
  if (leader && leaderBefore && leader.id !== leaderBefore && leader.owner !== 'static' && leader.share > 0.2) {
    addNews(s, 'console_leader', { console: leader.id, maker: leader.owner === 'player' ? 'player' : leader.maker }, leader.owner === 'player' ? 'major' : 'minor', emit);
  }
}

/** A unit's cost today: it falls with the years of its generation (and own manufacturing). */
export function currentUnitCost(s: GameState, c: ConsoleState): number {
  const years = Math.max(0, (s.day - c.launchDay) / Y);
  return Math.round(c.unitCost * Math.max(C().costFloor, 1 - C().costFall * years));
}

/** Hits, flops and retirements. */
function lifeEvents(s: GameState, c: ConsoleState, emit: EventSink): void {
  const age = s.day - c.launchDay;
  const tag = c;
  const who = c.owner === 'player' ? 'player' : c.maker;
  if (!tag.verdict && age >= Y) {
    const potential = M().weeklyBuyers * Math.pow(1 + M().growth, yearOf(s.day) - 1) * 52 / 1e6;
    const perMillion = c.units / Math.max(0.1, potential) / 1e6;
    if (perMillion < C().flopUnits) {
      tag.verdict = 'flop';
      addNews(s, 'console_flop', { console: c.id, maker: who }, c.owner === 'player' ? 'major' : 'minor', emit);
      if (c.owner === 'player') record(s, { kind: 'market', text: { key: 'ledger.console.flop', params: { name: c.name, units: c.units } }, causes: [], tone: -1 });
      else makerFlop(s, c.maker, emit);
    } else if (c.share >= 0.25) {
      tag.verdict = 'hit';
      addNews(s, 'console_hit', { console: c.id, maker: who, units: c.units }, c.owner === 'player' ? 'major' : 'minor', emit);
      if (c.owner === 'player') remember(s, `console_hit:${c.id}`, 'legacy', { key: 'memory.console_hit', params: { name: c.name } }, { tone: 1 }, emit);
    }
  }
  // It retires when its sales have faded for months (after its third year).
  const peak = Math.max(...c.weekly, 1);
  const last = c.weekly.slice(-12);
  if (age > 3 * Y && last.length >= 12 && last.every((u) => u < peak * C().retireShare)) retire(s, c, emit);
}

export function retire(s: GameState, c: ConsoleState, emit: EventSink): void {
  if (c.endDay !== undefined && c.endDay <= s.day) return;
  c.endDay = s.day;
  if (c.owner === 'player' && c.stock > 0) {
    record(s, { kind: 'market', text: { key: 'ledger.console.unsold', params: { name: c.name, units: c.stock } }, causes: [], tone: -1 });
  }
  c.stock = 0;
  addNews(s, 'console_retired', { console: c.id, maker: c.owner === 'player' ? 'player' : c.maker, units: c.units }, 'minor', emit);
  emit({ type: 'console_retired', consoleId: c.id, severity: 'important' });
}

// ------------------------------------------------------------- the studio's commands

export function setConsolePrice(s: GameState, id: string, price: number): string | null {
  const c = s.world.consoles?.find((x) => x.id === id && x.owner === 'player');
  if (!c || (c.endDay !== undefined && c.endDay <= s.day)) return 'no_console';
  if (!(price > 0) || price > 2000) return 'invalid_price';
  record(s, { kind: 'decision', text: { key: 'ledger.console.price', params: { name: c.name, from: c.price, to: Math.round(price) } }, causes: [], tone: 0 });
  c.price = Math.round(price);
  return null;
}

export function retireConsole(s: GameState, id: string, emit: EventSink): string | null {
  const c = s.world.consoles?.find((x) => x.id === id && x.owner === 'player');
  if (!c || (c.endDay !== undefined && c.endDay <= s.day)) return 'no_console';
  retire(s, c, emit);
  return null;
}

export function devFundCost(s: GameState): number {
  return Math.round(C().devFund * (1 + 0.2 * (techGen(s.day) - 1)) / 1000) * 1000;
}
export function devFund(s: GameState): string | null {
  const live = (s.hardware?.consoles ?? []).some((id) => { const c = s.world.consoles?.find((x) => x.id === id); return c && onSale(c, s.day); });
  if (!live) return 'no_console';
  if ((s.hardware!.devFundUntil ?? 0) > s.day) return 'fund_active';
  const cost = devFundCost(s);
  if (s.company.money < cost) return 'not_enough_money';
  book(s, 'hardware', -cost);
  s.hardware!.devFundUntil = s.day + C().devFundDays;
  record(s, { kind: 'decision', text: { key: 'ledger.console.fund', params: { cost } }, causes: [], tone: 0 });
  return null;
}

// ------------------------------------------------------------- rival makers

function ensureMakers(s: GameState): Record<string, MakerState> {
  const w = (s.world.makers ??= {});
  for (const m of MAKERS) w[m.id] ??= { cash: MK().cash[m.id] ?? 0, gen: techGen(s.day), consoles: [] };
  return w;
}

/** The newest console of a maker (its fixed line included). */
function newestOf(s: GameState, def: MakerDef, m: MakerState): { day: number; share: number } | null {
  let best: { day: number; share: number } | null = null;
  for (const c of s.world.consoles ?? []) {
    if (c.maker !== def.id || c.owner === 'player') continue;
    if (!best || c.launchDay > best.day) best = { day: c.launchDay, share: c.share };
  }
  if (def.line) for (const p of PLATFORMS) if (p.id.startsWith(def.line) && (!best || p.launchDay > best.day)) best = { day: p.launchDay, share: best?.share ?? 0 };
  void m;
  return best;
}

/** What a rival would build now: its strategy, its generation and its mood (careful after a flop). */
export function makerDesign(s: GameState, def: MakerDef, m: MakerState): ConsoleDesign {
  const careful = (m.cautiousUntil ?? 0) > s.day;
  const gen = techGen(s.day);
  const online = eraOf(s.day) !== 'garage';
  const n = m.consoles.length + 1;
  const name = `@${def.id}.${Math.min(5, n)}`;
  const base = { name, color: def.color, rumble: gen >= 2, royalty: 0.2, firstRun: 'medium' as const, marketing: (careful ? 1 : 2) as 0 | 1 | 2, oldParts: careful };
  const roll = hashUnit(s.seed, `design-${def.id}`, `${n}`);
  switch (def.strategy) {
    case 'power': return { ...base, positioning: careful ? 'core' : 'premium', style: 'futuristic', cpu: 'cpu_high', gpu: 'gpu_high', memory: 'memory_fast', storage: 'storage_large', cooling: 'cooling_advanced', media: online ? 'hybrid' : 'disc', controller: 'advanced', price: careful ? 349 : 449, royalty: 0.25 };
    case 'portable': return { ...base, positioning: 'handheld', style: 'compact', cpu: 'cpu_standard', gpu: 'gpu_value', memory: 'memory_standard', storage: 'storage_standard', cooling: 'cooling_passive', media: online ? 'digital' : 'cartridge', controller: 'ergonomic', price: careful ? 149 : 199, rumble: false };
    case 'digital': return { ...base, positioning: roll < 0.5 ? 'experimental' : 'family', style: 'experimental', cpu: 'cpu_standard', gpu: 'gpu_standard', memory: 'memory_standard', storage: 'storage_large', cooling: 'cooling_fan', media: 'digital', controller: 'motion', price: careful ? 179 : 229, royalty: 0.15 };
    case 'blockbuster': return { ...base, positioning: 'core', style: 'industrial', cpu: 'cpu_high', gpu: roll < 0.5 ? 'gpu_high' : 'gpu_standard', memory: 'memory_fast', storage: 'storage_large', cooling: 'cooling_advanced', media: online ? 'hybrid' : 'disc', controller: 'advanced', price: careful ? 299 : 379, royalty: 0.18 };
    case 'innovator': return { ...base, positioning: 'experimental', style: roll < 0.5 ? 'futuristic' : 'experimental', cpu: 'cpu_standard', gpu: 'gpu_standard', memory: 'memory_standard', storage: 'storage_standard', cooling: 'cooling_fan', media: online ? 'digital' : 'disc', controller: 'motion', price: careful ? 199 : 259, royalty: 0.15 };
  }
}

function makerDevCost(s: GameState): number {
  return Math.round(C().devCost * 1.5 * (1 + C().genDevGrowth * (techGen(s.day) - 1)));
}

function makerFlop(s: GameState, makerId: string, emit: EventSink): void {
  const m = s.world.makers?.[makerId];
  if (!m) return;
  const before = (m.log ?? []).filter((l) => l.kind === 'flop').length;
  (m.log ??= []).push({ day: s.day, kind: 'flop' });
  m.cautiousUntil = s.day + MK().cautiousYears * Y;
  if (before >= 1 || m.cash < 0) {
    m.out = true;
    delete m.nextDay; delete m.next;
    addNews(s, 'maker_exits', { maker: makerId }, 'major', emit);
  }
}

/** Weekly: each company with hardware decides (by its strategy, cash, research, results and the market). */
function makersWeek(s: GameState, emit: EventSink): void {
  const w = ensureMakers(s);
  const year = yearOf(s.day);
  for (const def of MAKERS) {
    const m = w[def.id]!;
    if (m.out) continue;
    m.gen = techGen(s.day);
    // A games company feeds its hardware cash from its games (its prestige).
    if (def.enters) m.cash += Math.round(MK().gamesIncome / 52 * Math.max(0.3, (s.world.rivals?.[def.id]?.prestige ?? 6.5) / 7));
    const nm = m;
    if (nm.next && m.nextDay !== undefined) {
      if (s.day >= m.nextDay) {
        const d = nm.next;
        const st = consoleStats(d, s.day, { efficiency: m.gen >= 3, mfg: !def.enters });
        const prevId = m.consoles[m.consoles.length - 1];
        const c = launch(s, def.id, def.id, d, st, emit, prevId);
        m.cash -= Math.round(FIRST_RUN[d.firstRun] * st.unitCost * 0.5 + (C().marketing[d.marketing] ?? 0));
        c.stock = FIRST_RUN[d.firstRun];
        m.consoles.push(c.id);
        (m.log ??= []).push({ day: s.day, kind: 'launch', console: c.id });
        if (m.consoles.length === 1 && def.enters) addNews(s, 'maker_enters', { maker: def.id, console: c.id }, 'major', emit);
        // Its previous console leaves the shops a year later.
        const prev = s.world.consoles?.find((x) => x.id === prevId);
        if (prev && prev.endDay === undefined) prev.endDay = s.day + Y;
        delete nm.next; delete m.nextDay;
      }
      continue;
    }
    // Plan the next console?
    let plan = false;
    if (def.enters && !m.consoles.length) {
      plan = year >= def.enters && m.cash >= MK().enterCash && (s.world.rivals?.[def.id]?.prestige ?? 0) >= MK().enterPrestige
        && hashUnit(s.seed, `enter-${def.id}`, `${year}`) < 0.4;
    } else {
      const newest = newestOf(s, def, m);
      const age = newest ? (s.day - newest.day) / Y : 99;
      const dynamicOk = !def.line || year >= MK().dynamicFrom;
      const upcomingStatic = def.line ? PLATFORMS.some((p) => p.id.startsWith(def.line!) && p.launchDay > s.day) : false;
      plan = dynamicOk && !upcomingStatic && (age >= MK().successorYears || (age >= 3 && (newest?.share ?? 0) < 0.04)) && m.cash > makerDevCost(s) * 0.5;
    }
    if (!plan) continue;
    const d = makerDesign(s, def, m);
    nm.next = d;
    m.nextDay = s.day + Math.round(MK().devYears * Y * (0.85 + 0.3 * hashUnit(s.seed, `dev-${def.id}`, `${m.consoles.length}`)));
    m.cash -= makerDevCost(s);
    addNews(s, 'console_announced', { maker: def.id, name: d.name, day: m.nextDay }, 'minor', emit);
  }
}

// ------------------------------------------------------------- the week

/** Weekly (before the sales of the week): the studio's project, the rivals, the market. */
export function hardwareWeek(s: GameState, emit: EventSink): void {
  projectWeek(s, emit);
  makersWeek(s, emit);
  marketWeekInner(s, emit);
}

/** The studio's consoles still on sale. */
export function liveConsoles(s: GameState): ConsoleState[] {
  return (s.hardware?.consoles ?? []).map((id) => s.world.consoles?.find((c) => c.id === id)).filter((c): c is ConsoleState => !!c && onSale(c, s.day));
}
export function consoleById(s: GameState, id: string): ConsoleState | undefined {
  return s.world.consoles?.find((c) => c.id === id);
}

/**
 * The designer's forecast: what this design would sell in its first weeks if it came out today against
 * the consoles on sale now (with the launch titles already planned for it). Read-only.
 */
export function previewLaunch(s: GameState, d: ConsoleDesign): { weekly: number; share: number } {
  const st = playerStats(s, d);
  const planned = s.projects.filter((p) => p.platforms?.includes(PROJECT_ID)).length;
  const hypo: ConsoleState = {
    id: '__preview', owner: 'player', maker: 'player', name: d.name, handheld: st.handheld, gen: st.gen, design: d,
    power: st.power, unitCost: st.unitCost, reliability: st.reliability, price: d.price, royalty: d.royalty,
    launchDay: s.day, units: 0, stock: 0, weekly: [], earned: 0, spent: 0, thirdParty: 2 + planned * M().ownGameWeight,
    push: launchPush(s, 'player', d), share: 0,
  };
  const others = knownConsoles(s).filter((c) => onSale(c, s.day));
  const u = marketShares(s, [...others, hypo]);
  const total = Object.values(u).reduce((a, b) => a + b, 0) || 1;
  return { weekly: u.__preview ?? 0, share: Math.round(((u.__preview ?? 0) / total) * 1000) / 1000 };
}

/** Margin on each unit sold at this price today (after the shops' cut). */
export function unitMargin(s: GameState, d: ConsoleDesign): number {
  const cut = techUnlock(s, 'retail') ? C().retailCutOwn : C().retailCut;
  return Math.round(d.price * (1 - cut) - playerStats(s, d).unitCost);
}

/** Power within its generation (1 = the best parts of today's generation). */
export function relPower(s: GameState, c: { power: number; gen: number }): number {
  return Math.round(c.power * genPower(c.gen, s.day) / Math.pow(1 / HW.genAge, techGen(s.day) - 1) * 100) / 100;
}

/** A sensible first design with what the studio can use now (the designer starts from it). */
export function defaultDesign(s: GameState, name = ''): ConsoleDesign {
  const pick = (ids: string[]) => ids.find((id) => partOpen(s, id)) ?? ids[ids.length - 1]!;
  const d: ConsoleDesign = {
    name, positioning: 'core', style: 'minimal', color: '#2b2d42',
    cpu: pick(['cpu_standard', 'cpu_value']), gpu: pick(['gpu_standard', 'gpu_value']), memory: pick(['memory_standard', 'memory_value']),
    storage: pick(['storage_standard', 'storage_small']), cooling: pick(['cooling_fan', 'cooling_passive']),
    media: techUnlock(s, 'media_disc') ? 'disc' : techUnlock(s, 'media_digital') ? 'digital' : 'cartridge',
    controller: techUnlock(s, 'pad_ergonomic') ? 'ergonomic' : 'basic', rumble: techUnlock(s, 'pad_rumble') > 0,
    price: 0, royalty: 0.2, firstRun: 'small', marketing: 1,
  };
  d.price = playerStats(s, d).recPrice;
  return d;
}

/** The rivals' consoles announced and not out yet (the industry view shows them). */
export function upcomingConsoles(s: GameState): { maker: string; name: string; day: number }[] {
  return Object.entries(s.world.makers ?? {}).filter(([, m]) => m.next && m.nextDay !== undefined && !m.out).map(([id, m]) => ({ maker: id, name: m.next!.name, day: m.nextDay! })).sort((a, b) => a.day - b.day);
}
