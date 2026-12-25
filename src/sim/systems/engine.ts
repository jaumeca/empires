import type { EventSink } from '../core/events';
import { engineKnowFactor } from './knowhow';
import { record } from '../core/ledger';
import type { GameState, Project, ProjectSize } from '../model/state';
import { HW } from '../hwConfig';
import { book } from './finance';
import { hashUnit } from './features';
import { techLevel, techUnlock, engineWorkFactor } from './research';
import { techGen } from './techgen';
import { yearOf } from '../core/calendar';
import { addNews } from './world';
import { remember } from './story';

/**
 * HW (D-189): engines. A game is made with the basic engine (the reference: no
 * effect), with Vértice — a licensed engine, always current, for a fee — or
 * with the studio's own engine, once researched. The own engine has versions:
 * each is built for the generation of its day with the graphics capacity the
 * studio's research gives it (shader lab, 3D, lighting, physics, next-gen), and
 * it grows old as the market moves on (a new version is research work). It can
 * be licensed to rival studios (engine_licensing): money every week, but their
 * games come out a little better.
 */
const E = () => HW.engine;
export type EngineChoice = 'basic' | 'licensed' | 'own';

/** Graphics capacity the studio's research would give a new version of its engine today. */
export function engineCapacity(s: GameState): number {
  let v = E().ownBase;
  for (const [id, add] of Object.entries(E().adds)) { const lvl = techLevel(s, id); if (lvl) v += add * Math.min(1, lvl) * (lvl >= 2 ? 1.3 : 1); }
  return Math.min(E().maxGfx, Math.round(v * 100) / 100);
}

/** Generations the own engine is behind the market (the next-gen tool keeps it fresh one generation longer). */
export function engineBehind(s: GameState): number {
  const e = s.company.engine;
  if (!e) return 0;
  const grace = techUnlock(s, 'engine_nextgen') ? 1 : 0;
  return Math.max(0, techGen(s.day) - e.gen - grace);
}

/** What the own engine is worth today (its capacity, aged). */
export function engineQuality(s: GameState): number {
  const e = s.company.engine;
  if (!e) return 0;
  return Math.round(e.gfx * Math.pow(HW.genAge, engineBehind(s)) * 100) / 100;
}

/** The engines a game can be made with now. */
export function engineChoices(s: GameState): EngineChoice[] {
  return ['basic', 'licensed', ...(s.company.engine ? ['own' as const] : [])];
}
/** A game without a choice uses the studio's own engine when it has one (as before this update). */
export function defaultEngine(s: GameState): EngineChoice {
  return s.company.engine || techUnlock(s, 'own_engine') ? 'own' : 'basic';
}

export function licenceFee(size: ProjectSize | string): number {
  return E().licenceFee[size] ?? E().licenceFee.small!;
}

/** Work multiplier, ceiling and money for a game made with this engine. */
export function engineTerms(s: GameState, choice: EngineChoice, size: ProjectSize | string): { work: number; quality: number; cost: number } {
  if (choice === 'licensed') return { work: E().licensedWork, quality: E().licensed, cost: licenceFee(size) };
  if (choice === 'own' && (s.company.engine || techUnlock(s, 'own_engine'))) return { work: engineWorkFactor(s), quality: s.company.engine ? engineQuality(s) : engineCapacity(s), cost: 0 };
  return { work: 1, quality: E().basic, cost: 0 };
}

export function engineBlock(s: GameState, choice: EngineChoice | undefined, size: ProjectSize | string): string | null {
  if (!choice || choice === 'basic') return null;
  if (choice === 'own') return s.company.engine || techUnlock(s, 'own_engine') ? null : 'engine_none';
  if (choice === 'licensed') return s.company.money < licenceFee(size) ? 'not_enough_money' : null;
  return 'engine_none';
}

/** At a game's start: the engine shows in its ceiling (a game that aims for looks feels it more). */
export function applyEngine(s: GameState, p: Project, choice: EngineChoice): void {
  const terms = engineTerms(s, choice, p.size);
  p.engine = choice;
  if (terms.cost) book(s, 'licences', -terms.cost);
  const looks = (p.big?.visuals ?? p.visuals ?? 'standard') !== 'standard';
  const amount = Math.round((terms.quality - E().basic) * E().ceilingPerPoint * (looks ? E().lookBoost : 1) * 1000) / 1000;
  if (choice === 'basic' || Math.abs(amount) < 0.005) return;
  const id = record(s, { kind: 'decision', text: { key: `ledger.engine.${choice === 'licensed' ? 'vertex' : choice}`, params: { project: p.name, version: s.company.engine?.version ?? 1, cost: terms.cost } }, causes: [], tone: amount > 0 ? 1 : 0, projectId: p.id });
  p.ceilingMods.push({ amount, causeId: id });
}

// ------------------------------------------------------------- versions

/** Research work and money for the next version (more for later versions and generations). */
export function versionWork(s: GameState): number {
  return Math.round(E().versionWork * (1 + 0.25 * (s.company.engine?.version ?? 0)) * (1 + 0.15 * (techGen(s.day) - 1)) * engineKnowFactor(s)); // EC (D-197): graphics know-how
}
export function versionCost(s: GameState): number {
  return Math.round(E().versionCost * (1 + 0.3 * (s.company.engine?.version ?? 0)) * (1 + 0.25 * (techGen(s.day) - 1)) / 1000) * 1000;
}

/** Is a new version worth it? It is when the engine is behind, or the research would make it clearly better. */
export function versionGain(s: GameState): number {
  return Math.round((engineCapacity(s) - engineQuality(s)) * 100) / 100;
}

/** Builds a version for today's generation with today's capacity. */
export function buildEngine(s: GameState, emit: EventSink, silent = false): void {
  const prev = s.company.engine;
  const version = (prev?.version ?? 0) + 1;
  s.company.engine = { ...(prev ?? {}), version, gen: techGen(s.day), gfx: engineCapacity(s), builtDay: s.day };
  if (silent) return;
  const id = record(s, { kind: 'consequence', text: { key: version === 1 ? 'ledger.engine.first' : 'ledger.engine.version', params: { version, gen: techGen(s.day) } }, causes: [], tone: 1 });
  remember(s, `engine:${version}`, 'record', { key: 'memory.engine', params: { version } }, { tone: 1 }, emit);
  if (version > 1) addNews(s, 'engine_version', { company: s.company.name, version, gen: techGen(s.day) }, 'minor', emit);
  void id;
  emit({ type: 'engine_built', version, gen: techGen(s.day), severity: 'important' });
}

/**
 * Daily: once the own engine is researched, its first version exists (an older
 * save that already had it gets it silently, as it was).
 */
export function engineDay(s: GameState, emit: EventSink): void {
  if (!s.company.engine && techUnlock(s, 'own_engine')) buildEngine(s, emit, s.company.stage === undefined); // older saves: silently
}

// ------------------------------------------------------------- licensing

/** Weekly fee a licensee pays (grows with the market and with the engine's quality). */
export function licenceWeekly(s: GameState): number {
  return Math.round(E().licenceWeekly * (1 + E().licenceGrowth * (yearOf(s.day) - 1)) * engineQuality(s));
}

/**
 * Weekly: rivals without an engine of their own license the studio's when it is
 * clearly better than Vértice (each decides by its own seeded leaning, so not all
 * at once) and drop it when it falls behind. Each pays every week.
 */
export function licensingWeek(s: GameState, emit: EventSink): number {
  const e = s.company.engine;
  if (!e) return 0;
  const can = techUnlock(s, 'engine_licensing') > 0;
  const edge = engineQuality(s) - E().licensed;
  const now = new Set(e.licensees ?? []);
  for (const id of E().candidates) {
    const leaning = hashUnit(s.seed, `engine-${id}`, `v${e.version}`); // each rival's own taste, per version
    const wants = can && edge >= E().licenceEdge + leaning * 0.2 && (s.company.reputation >= 30 + leaning * 40);
    if (wants && !now.has(id)) {
      now.add(id);
      addNews(s, 'engine_licensed', { company: id, studio: s.company.name, version: e.version }, 'minor', emit);
      record(s, { kind: 'deal', text: { key: 'ledger.engine.licensed', params: { company: id, version: e.version } }, causes: [], tone: 1 });
    } else if (!wants && now.has(id) && (!can || edge < 0)) now.delete(id);
  }
  e.licensees = [...now].sort();
  if (!e.licensees.length) return 0;
  const pay = licenceWeekly(s) * e.licensees.length;
  book(s, 'licences', pay);
  e.licenceEarned = (e.licenceEarned ?? 0) + pay;
  return pay;
}

/** A licensee's games come out a little better (the studio helps its competition). */
export function licenseeBoost(s: GameState, companyId: string): number {
  return s.company.engine?.licensees?.includes(companyId) ? E().licenseeQuality : 0;
}
