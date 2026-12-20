import type { GameState, PlacedItem, TextRef } from '../model/state';
import type { EventSink } from '../core/events';
import { ITEMS, getItemDef, type ComputerReq, type ItemDef } from '../../content/officeItems';
import { OFFICE_RANK, type OfficeSize } from '../../content/officeSizes';
import { yearOf } from './finance';
import { unlocked } from './progress';

/**
 * Computers (M1/M3): a long line of models, from a recycled tower to a quantum
 * workstation, rated 1–5 stars. Each desk has its own computer and it speeds up
 * the work of whoever sits there (team.ts → workstationEffects). Better models
 * are sold to the studio only as it proves itself — games released, reputation,
 * years in business, a bigger building, hits — never just by having money.
 * A model already installed stays installed, whatever happens.
 */

export const COMPUTERS: readonly ItemDef[] = ITEMS
  .filter((d) => d.category === 'computer')
  .slice()
  .sort((a, b) => (a.stars ?? 1) - (b.stars ?? 1) || a.price - b.price);

export const starsOf = (defId: string): number => getItemDef(defId).stars ?? 1;

const released = (s: GameState) => s.projects.filter((p) => p.phase === 'released').length;
const hits = (s: GameState) => s.projects.filter((p) => (p.result?.averageScore ?? 0) >= 8).length;

/** Each requirement of a model, with what the studio has now (for the UI: "3 of 5 games"). */
export function reqProgress(s: GameState, req: ComputerReq | undefined): { kind: keyof ComputerReq; need: number | string; have: number | string; ok: boolean }[] {
  if (!req) return [];
  const out: { kind: keyof ComputerReq; need: number | string; have: number | string; ok: boolean }[] = [];
  if (req.games) out.push({ kind: 'games', need: req.games, have: released(s), ok: released(s) >= req.games });
  if (req.rep) { const r = Math.floor(s.company.reputation); out.push({ kind: 'rep', need: req.rep, have: r, ok: r >= req.rep }); }
  if (req.year) out.push({ kind: 'year', need: req.year, have: yearOf(s.day), ok: yearOf(s.day) >= req.year });
  if (req.hits) out.push({ kind: 'hits', need: req.hits, have: hits(s), ok: hits(s) >= req.hits });
  if (req.stage) { const size = (s.office.size ?? 'room') as OfficeSize; out.push({ kind: 'stage', need: req.stage, have: size, ok: OFFICE_RANK[size] >= OFFICE_RANK[req.stage] }); }
  return out;
}

/** The first thing the studio still lacks to buy this model (null = it can be bought). */
export function computerLock(s: GameState, defId: string): TextRef | null {
  if (s.progress?.allPcs) return null; // tests/debug (unlockAll)
  const miss = reqProgress(s, getItemDef(defId).req).find((r) => !r.ok);
  if (!miss) return null;
  return { key: `pc.req.${miss.kind}`, params: { need: miss.need, have: miss.have } };
}

export const computerOpen = (s: GameState, defId: string): boolean => computerLock(s, defId) === null;

/** Models the studio can buy now. */
export function openComputers(s: GameState): ItemDef[] {
  return COMPUTERS.filter((d) => computerOpen(s, d.id));
}

/** How much faster than the basic computer, in % (for the UI: "Programar +16 %"). */
export function computerBoost(defId: string | undefined): { tech: number; design: number } {
  const e = defId ? getItemDef(defId).effects ?? {} : {};
  return { tech: Math.round(((e.techSpeed ?? 1) - 1) * 100), design: Math.round(((e.designSpeed ?? 1) - 1) * 100) };
}

/** Desks with a computer, best first (for the "where to install" picker). */
export function desksWithComputers(s: GameState): PlacedItem[] {
  return s.office.items.filter((it) => getItemDef(it.defId).category === 'desk');
}

/** Models opened since `before` (for the "new computers on sale" note): ids whose lock was just lifted. */
export function newlyOpened(s: GameState, seen: readonly string[]): string[] {
  return COMPUTERS.filter((d) => d.req && !seen.includes(d.id) && computerOpen(s, d.id)).map((d) => d.id);
}

/**
 * Daily: models that have just gone on sale for the studio are announced once.
 * The first time (a new game or an older save) everything already open is noted
 * silently, so nothing is announced that the player could already buy.
 */
export function computersDay(s: GameState, emit: EventSink): void {
  if (!s.company.pcSeen) { s.company.pcSeen = openComputers(s).map((d) => d.id); return; }
  if (!unlocked(s, 'equipment')) return; // nothing to buy them for yet
  const fresh = newlyOpened(s, s.company.pcSeen);
  if (!fresh.length) return;
  s.company.pcSeen.push(...fresh);
  emit({ type: 'computers_available', ids: fresh, severity: 'info' });
}
