import type { DecorStep, GameState, Office, OfficeRoom, PlacedItem } from '../model/state';
import { book } from './finance';
import { record } from '../core/ledger';

/**
 * Undo and redo for the office (Prerelease 1, D-133; replaces 0.21.0's single undo).
 * Every office command is recorded as what each touched item was and became,
 * plus the money it moved — so undoing a purchase, a sale, a move, a rotation, a
 * duplicate, a swapped desk or a desk made personal is always exact: nothing is
 * duplicated, lost or free. Steps are undone strictly in reverse order, and only
 * while no game time has passed (decorating pauses the game); a step whose items
 * changed in the meantime (someone was hired, say) refuses and the history is
 * dropped. At most HISTORY_MAX steps.
 */
export const HISTORY_MAX = 50;

/** Stable JSON (sorted keys): two equal items always compare equal. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v as object).sort().filter((k) => (v as Record<string, unknown>)[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v);
}
const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

export interface OfficeSnapshot { items: PlacedItem[]; storage?: { defId: string }[]; founderDesk?: string; money: number; rooms?: OfficeRoom[] }

export function snapshot(s: GameState): OfficeSnapshot {
  return { items: clone(s.office.items), storage: clone(s.office.storage), founderDesk: s.office.founderDesk, money: s.company.money, rooms: clone(s.office.rooms) };
}

/** Records the change from `before` to now as one undoable step (clears what could be redone). */
export function recordStep(s: GameState, before: OfficeSnapshot): void {
  const step: DecorStep = { money: s.company.money - before.money, items: [] };
  const now = new Map(s.office.items.map((it, i) => [it.uid, { it, i }]));
  const was = new Map(before.items.map((it, i) => [it.uid, { it, i }]));
  for (const [uid, b] of was) {
    const a = now.get(uid);
    if (!a) step.items.push({ uid, before: b.it, index: b.i });
    else if (stable(a.it) !== stable(b.it)) step.items.push({ uid, before: b.it, after: clone(a.it) });
  }
  for (const [uid, a] of now) if (!was.has(uid)) step.items.push({ uid, after: clone(a.it) });
  if (stable(before.storage ?? []) !== stable(s.office.storage ?? [])) step.storage = { before: before.storage, after: clone(s.office.storage) };
  if (before.founderDesk !== s.office.founderDesk) step.founderDesk = { before: before.founderDesk, after: s.office.founderDesk };
  if (stable(before.rooms ?? []) !== stable(s.office.rooms ?? [])) step.rooms = { before: before.rooms, after: clone(s.office.rooms) }; // D-222
  if (!step.items.length && !step.storage && !step.founderDesk && !step.money && !step.rooms) return;
  const h = history(s);
  h.undo.push(step);
  if (h.undo.length > HISTORY_MAX) h.undo.shift();
  h.redo = [];
}

function history(s: GameState): NonNullable<Office['history']> {
  if (!s.office.history || s.office.history.tick !== s.tick) s.office.history = { tick: s.tick, undo: [], redo: [] };
  return s.office.history;
}

/** Can the last step be undone / redone now? */
export function canUndo(s: GameState): boolean { return !!s.office.history && s.office.history.tick === s.tick && s.office.history.undo.length > 0; }
export function canRedo(s: GameState): boolean { return !!s.office.history && s.office.history.tick === s.tick && s.office.history.redo.length > 0; }

/** Applies a step backwards (undo) or forwards (redo). Returns an error code, or null. */
function apply(s: GameState, step: DecorStep, dir: 'undo' | 'redo'): string | null {
  const from = (x: DecorStep['items'][number]) => (dir === 'undo' ? x.after : x.before);
  const to = (x: DecorStep['items'][number]) => (dir === 'undo' ? x.before : x.after);
  const items = s.office.items;
  // The office must still be exactly as the step left it.
  for (const x of step.items) {
    const cur = items.find((i) => i.uid === x.uid);
    const want = from(x);
    if (want ? !cur || stable(cur) !== stable(want) : !!cur) return 'cannot_undo';
  }
  if (step.storage && stable(s.office.storage ?? []) !== stable((dir === 'undo' ? step.storage.after : step.storage.before) ?? [])) return 'cannot_undo';
  if (step.rooms && stable(s.office.rooms ?? []) !== stable((dir === 'undo' ? step.rooms.after : step.rooms.before) ?? [])) return 'cannot_undo';
  const money = dir === 'undo' ? -step.money : step.money;
  if (money < 0 && s.company.money < -money) return 'not_enough_money';
  // Removals first, then changes, then additions (at their old index when undoing a removal).
  for (const x of step.items) if (!to(x)) items.splice(items.findIndex((i) => i.uid === x.uid), 1);
  for (const x of step.items) {
    const t = to(x);
    if (!t || !from(x)) continue;
    items[items.findIndex((i) => i.uid === x.uid)] = clone(t);
  }
  const added = step.items.filter((x) => to(x) && !from(x)).sort((a, b) => (a.index ?? 1e9) - (b.index ?? 1e9));
  for (const x of added) {
    const t = clone(to(x)!);
    if (dir === 'undo' && x.index !== undefined) items.splice(Math.min(x.index, items.length), 0, t);
    else items.push(t);
  }
  if (step.storage) {
    const st = clone(dir === 'undo' ? step.storage.before : step.storage.after);
    if (st && st.length) s.office.storage = st; else delete s.office.storage;
  }
  if (step.rooms) {
    const rs = clone(dir === 'undo' ? step.rooms.before : step.rooms.after);
    if (rs && rs.length) s.office.rooms = rs; else delete s.office.rooms;
  }
  if (step.founderDesk) {
    const fd = dir === 'undo' ? step.founderDesk.before : step.founderDesk.after;
    if (fd) s.office.founderDesk = fd; else delete s.office.founderDesk;
  }
  if (money) book(s, 'office', money);
  return null;
}

export function undoDecor(s: GameState): string | null {
  if (!canUndo(s)) {
    // A history from another moment is stale; an empty undo stack keeps what can be redone.
    if (s.office.history && s.office.history.tick !== s.tick) delete s.office.history;
    return 'nothing_to_undo';
  }
  const h = s.office.history!;
  const step = h.undo[h.undo.length - 1]!;
  const err = apply(s, step, 'undo');
  if (err) { if (err === 'cannot_undo') delete s.office.history; return err; }
  h.undo.pop();
  h.redo.push(step);
  record(s, { kind: 'office', text: { key: 'ledger.office.undone' }, causes: [], tone: 0 });
  return null;
}

export function redoDecor(s: GameState): string | null {
  if (!canRedo(s)) return 'nothing_to_redo';
  const h = s.office.history!;
  const step = h.redo[h.redo.length - 1]!;
  const err = apply(s, step, 'redo');
  if (err) { if (err === 'cannot_undo') delete s.office.history; return err === 'cannot_undo' ? 'cannot_redo' : err; }
  h.redo.pop();
  h.undo.push(step);
  record(s, { kind: 'office', text: { key: 'ledger.office.redone' }, causes: [], tone: 0 });
  return null;
}
