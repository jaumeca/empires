import { dailyCosts, leavesReserve } from './funds';
import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { newId, record } from '../core/ledger';
import type { GameState, Office, PlacedItem, Rot } from '../model/state';
import { NEXT_SIZE, OFFICE_SIZES, STAGE_STYLE, WELCOME_KITS, type OfficeSize } from '../../content/officeSizes';
import { getKit, type ZoneKit } from '../../content/zoneKits';
import { getItemDef } from '../../content/officeItems';
import { book } from './finance';
import { rehangWallArt, SELL_REFUND, syncPetItems } from './office';
import { unlocked } from './progress';
import { remember } from './story';
import { ensureDesks } from './desks';
import { ensurePets } from './pets';
import { canPlaceKit, kitPlacements, kitSize } from './zoneKits';

/**
 * Moving to a new building (Prerelease 1, D-132). The studio proposes a move when
 * it can comfortably afford one AND it needs it (the team is full) or it has
 * clearly outgrown its place (games released). The player accepts, postpones or
 * declines; a declined stage is never proposed again (it can still be chosen by
 * hand), so the game never insists. On moving, the furniture is carried over
 * (everything stays where it is), stored or sold — desks, awards, the museum,
 * facilities and prestige pieces always come along, and so do relations,
 * trophies and the team's desks.
 */
const K = () => SIM_CONFIG.moves;

export type MoveFurniture = 'keep' | 'store' | 'sell';
export type MoveReason = 'team' | 'success';

/** Furniture that can be stored or sold on a move (the rest always comes along). */
export function movable(it: PlacedItem): boolean {
  const d = getItemDef(it.defId);
  if (d.showcase) return false; // the shelves with the studio's games and trophies always come along
  const c = d.category;
  return c === 'plant' || c === 'light' || c === 'comfort' || c === 'creative' || c === 'storage' || c === 'decor' || c === 'table' || c === 'pet';
}

const released = (s: GameState) => s.projects.filter((p) => p.result && !p.commission).length;

export interface MoveRequirement { id: 'milestone' | 'games' | 'money' | 'cooldown'; ok: boolean; need: number; have: number }
export interface MoveStatus { to: OfficeSize; price: number; rent: number; maxEmployees: number; w: number; d: number; reqs: MoveRequirement[]; ok: boolean }

/**
 * D-141: the next building and what it takes — the milestone, own games released,
 * the price plus two weeks of costs, and a pause after the last move. Never a
 * permanent block: every requirement can be met by playing on.
 */
export function moveStatus(s: GameState): MoveStatus | null {
  const size = (s.office.size ?? 'room') as OfficeSize;
  const next = NEXT_SIZE[size];
  if (!next) return null;
  const spec = OFFICE_SIZES[next];
  const reserve = dailyCosts(s) * SIM_CONFIG.funds.reserveDays;
  const since = s.office.lastMoveDay === undefined ? Infinity : s.day - s.office.lastMoveDay;
  const reqs: MoveRequirement[] = [
    { id: 'milestone', ok: unlocked(s, 'expansion'), need: 1, have: unlocked(s, 'expansion') ? 1 : 0 },
    { id: 'games', ok: released(s) >= (K().minGames[next] ?? 0), need: K().minGames[next] ?? 0, have: released(s) },
    { id: 'money', ok: s.company.money >= spec.price + reserve, need: spec.price + reserve, have: Math.round(s.company.money) },
    { id: 'cooldown', ok: since >= K().cooldownDays, need: K().cooldownDays, have: Math.min(K().cooldownDays, since) },
  ];
  return { to: next, price: spec.price, rent: spec.rent, maxEmployees: spec.maxEmployees, w: spec.w, d: spec.d, reqs, ok: reqs.every((r) => r.ok) };
}

/** Why the studio would propose moving now (null: it does not need to, or cannot comfortably). */
export function moveReason(s: GameState): MoveReason | null {
  const size = (s.office.size ?? 'room') as OfficeSize;
  const next = NEXT_SIZE[size];
  if (!next || !unlocked(s, 'expansion')) return null;
  const st = moveStatus(s)!;
  if (!st.reqs.filter((r) => r.id !== 'money').every((r) => r.ok)) return null; // D-141
  const spec = OFFICE_SIZES[next];
  // Comfortably: the price plus a cushion, never the last euro.
  if (s.company.money < spec.price * K().moneyFactor) return null;
  const team = s.empirians.length - 1;
  if (team >= OFFICE_SIZES[size].maxEmployees) return 'team';
  // Outgrown by success — only with a team: a founder working alone gains nothing from a bigger rent.
  if (team >= 1 && released(s) >= K().successGames[size]) return 'success';
  return null;
}

/** Daily: proposes a move when it makes sense (never twice at once, never a declined stage). */
export function movesDay(s: GameState, emit: EventSink): void {
  const off = s.office;
  if (off.moveOffer) {
    // A proposal for a stage already reached (moved by hand) is gone.
    if (off.moveOffer.to !== NEXT_SIZE[(off.size ?? 'room') as OfficeSize]) delete off.moveOffer;
    return;
  }
  // D-141: once the next building is within reach, the studio hears about it (once per stage, a note).
  const st = moveStatus(s);
  if (st?.ok && !(off.moveHinted ?? []).includes(st.to)) {
    off.moveHinted = [...(off.moveHinted ?? []), st.to];
    emit({ type: 'move_available', to: st.to, severity: 'info' });
  }
  if (s.pendingDecision || s.day < (off.moveSnoozeUntil ?? 0)) return;
  const next = NEXT_SIZE[(off.size ?? 'room') as OfficeSize];
  if (!next || (off.moveDeclined ?? []).includes(next)) return;
  const reason = moveReason(s);
  if (!reason) return;
  off.moveOffer = { to: next as 'studio' | 'hq' | 'campus', day: s.day, reason };
  record(s, { kind: 'office', text: { key: `ledger.office.move_proposed.${reason}`, params: { to: next } }, causes: [], tone: 1 });
  emit({ type: 'move_proposed', to: next, reason, severity: 'important' });
}

/** Postpone (asks again later) or decline (that stage is not proposed again). */
export function answerMove(s: GameState, answer: 'postpone' | 'decline'): { ok: true } | { ok: false; error: string } {
  const offer = s.office.moveOffer;
  if (!offer) return { ok: false, error: 'no_move_offer' };
  delete s.office.moveOffer;
  if (answer === 'postpone') s.office.moveSnoozeUntil = s.day + K().postponeDays;
  else s.office.moveDeclined = [...new Set([...(s.office.moveDeclined ?? []), offer.to])];
  record(s, { kind: 'office', text: { key: `ledger.office.move_${answer}`, params: { to: offer.to } }, causes: [], tone: 0 });
  return { ok: true };
}

/**
 * Moves to the next building. The grid grows towards the front, so every item
 * keeps its place; the new building comes with its own finishes.
 */
export function moveOffice(s: GameState, furniture: MoveFurniture, emit: EventSink): { ok: true } | { ok: false; error: string } {
  const from = (s.office.size ?? 'room') as OfficeSize;
  const next = NEXT_SIZE[from];
  if (!next) return { ok: false, error: 'office_max' };
  const spec = OFFICE_SIZES[next];
  // D-141: the milestone, the games, then the money (with its reserve), and the pause after the last move.
  const st = moveStatus(s)!;
  const failed = st.reqs.find((r) => !r.ok && r.id !== 'money');
  if (failed) return { ok: false, error: `move_${failed.id}` };
  if (s.company.money < spec.price) return { ok: false, error: 'not_enough_money' };
  if (!leavesReserve(s, spec.price)) return { ok: false, error: 'no_reserve' }; // D-137
  book(s, 'office', -spec.price);
  let handled = 0, refund = 0;
  if (furniture !== 'keep') {
    const keep: PlacedItem[] = [];
    for (const it of s.office.items) {
      if (!movable(it)) { keep.push(it); continue; }
      handled++;
      if (furniture === 'store') s.office.storage = [...(s.office.storage ?? []), { defId: it.defId }];
      else refund += Math.round(getItemDef(it.defId).price * SELL_REFUND);
    }
    s.office.items = keep;
    if (refund) book(s, 'office', refund);
  }
  s.office.size = next;
  const oldW = s.office.w, oldD = s.office.d;
  s.office.w = Math.max(s.office.w, spec.w);
  s.office.d = Math.max(s.office.d, spec.d);
  s.office.style = { ...STAGE_STYLE[next] };
  s.office.moves = (s.office.moves ?? 0) + 1;
  s.office.lastMoveDay = s.day;
  delete s.office.moveOffer;
  delete s.office.history; // nothing to undo across a move
  rehangWallArt(s.office); // AJ4 (D-216): pictures that would hang on a new window move along the wall (or to the storeroom)
  const welcome = furnishNewFloor(s, oldW, oldD, WELCOME_KITS[next]); // D-228: the new building comes furnished
  ensureDesks(s); // desks (and who sits at each) come along: D-133
  syncPetItems(s.office); // 0.44.0: their toys, beds and bowls too (on free floor)
  ensurePets(s.office); // the pets come along too, to free floor in the new room (D-153)
  record(s, { kind: 'office', text: { key: `ledger.office.moved.${furniture}`, params: { price: spec.price, rent: spec.rent, to: next, n: handled, refund } }, causes: [], tone: 1 });
  if (welcome.zones) record(s, { kind: 'office', text: { key: 'ledger.office.furnished', params: { desks: welcome.desks, zones: welcome.zones } }, causes: [], tone: 1 });
  remember(s, `office:${next}`, 'office_moved', { key: 'memory.office_moved', params: { company: s.company.name } }, { tone: 1, empirianIds: s.empirians.map((e) => e.id) }, emit);
  emit({ type: 'office_expanded', size: next, severity: 'important' });
  emit({ type: 'office_changed', severity: 'info' });
  return { ok: true };
}

/** Puts a stored item back in the office (free: it is the studio's own). */
export function storedIndex(s: GameState, defId: string): number {
  return (s.office.storage ?? []).findIndex((x) => x.defId === defId);
}

interface Box { x: number; z: number; w: number; d: number }
const overlaps = (a: Box, b: Box, gap: number): boolean =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.z < b.z + b.d + gap && b.z < a.z + a.d + gap;

/**
 * Where a welcome zone goes: on the new floor (wholly outside the old building's
 * w × d), a cell apart from the other welcome zones, wherever every piece fits
 * and leaves the room walkable. Back rows first, then left to right; its own
 * orientation first. Deterministic. Null if it fits nowhere (then it is skipped).
 */
function welcomeSpot(office: Office, kit: ZoneKit, oldW: number, oldD: number, taken: Box[]): (Box & { rot: Rot }) | null {
  for (const rot of [0, 1, 2, 3] as Rot[]) {
    const { w, d } = kitSize(kit, rot);
    for (let z = 0; z + d <= office.d; z++) {
      for (let x = 0; x + w <= office.w; x++) {
        if (x < oldW && z < oldD) continue; // the new floor only: the old room keeps its own layout
        const box = { x, z, w, d };
        if (taken.some((t) => overlaps(box, t, 1))) continue;
        if (!canPlaceKit(office, kit.id, x, z, rot)) return { ...box, rot };
      }
    }
  }
  return null;
}

/**
 * D-228: the welcome zones of the new building, set up on its new floor for free
 * (a desk comes with the basic computer and chair, as when a zone is bought).
 * Nothing from the storeroom is used: these are the building's own.
 */
export function furnishNewFloor(s: GameState, oldW: number, oldD: number, kits: readonly string[]): { desks: number; zones: number } {
  const taken: Box[] = [];
  let desks = 0, zones = 0;
  for (const id of kits) {
    const kit = getKit(id);
    if (!kit) continue;
    const spot = welcomeSpot(s.office, kit, oldW, oldD, taken);
    if (!spot) continue;
    for (const p of kitPlacements({ ...s.office, storage: [] }, id, spot.x, spot.z, spot.rot)) {
      const desk = getItemDef(p.defId).category === 'desk';
      s.office.items.push({ uid: newId(s, 'I'), defId: p.defId, x: p.x, z: p.z, rot: p.rot, ...(desk ? { mounts: { computer: 'pc_basic', chair: 'chair_basic' } } : {}) });
      if (desk) desks++;
    }
    taken.push(spot);
    zones++;
  }
  return { desks, zones };
}
