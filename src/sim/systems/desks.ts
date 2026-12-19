import type { Empirian, GameState, PlacedItem } from '../model/state';
import { getItemDef } from '../../content/officeItems';
import { DESK_DECOR_FX, DESK_DECOR_MAX, DESK_MAT_PRICE, DESK_MATS, deskDecorDef, FAVOURITE } from '../../content/deskDecor';
import { founderDesk } from './office';
import { book } from './finance';
import { record } from '../core/ledger';

/**
 * Personal desks (Prerelease 1, D-133). Every Empirian has a desk of their own:
 * employees through `assignedTo`, the founder through `office.founderDesk` (or
 * the best desk nobody uses). Desks keep their owner when they are moved,
 * rotated, swapped for another model or taken to a new building; selling one in
 * use moves its owner to a free desk first; `ensureDesks` repairs anything odd
 * (people who left, two desks for one person, someone without a desk).
 */
const isDesk = (it: PlacedItem) => getItemDef(it.defId).category === 'desk';
const workstation = (it: PlacedItem) => isDesk(it) && !!it.mounts?.computer && !!it.mounts?.chair;

/** Who sits at this desk (founder or employee id), if anyone. */
export function ownerOf(s: GameState, it: PlacedItem): string | undefined {
  if (it.assignedTo) return it.assignedTo;
  return founderDesk(s.office)?.uid === it.uid ? s.founderId : undefined;
}

/** A desk with computer and chair that nobody (not even the founder) uses. */
export function spareDesks(s: GameState): PlacedItem[] {
  const fd = founderDesk(s.office);
  return s.office.items.filter((it) => workstation(it) && !it.assignedTo && it !== fd);
}

/**
 * Repairs the desk assignments: forgets people who are gone and second desks,
 * keeps the founder's choice only if valid, and gives a free desk to anyone
 * without one. Returns the ids of employees still without a desk (no free one).
 */
export function ensureDesks(s: GameState): string[] {
  const ids = new Set(s.empirians.map((e) => e.id));
  const seen = new Set<string>();
  for (const it of s.office.items) {
    if (!it.assignedTo) continue;
    if (!isDesk(it) || !ids.has(it.assignedTo) || it.assignedTo === s.founderId || seen.has(it.assignedTo)) delete it.assignedTo;
    else seen.add(it.assignedTo);
  }
  const fd = s.office.founderDesk ? s.office.items.find((i) => i.uid === s.office.founderDesk) : undefined;
  if (s.office.founderDesk && (!fd || fd.assignedTo || !isDesk(fd))) delete s.office.founderDesk;
  const without: string[] = [];
  for (const e of s.empirians) {
    if (e.id === s.founderId || seen.has(e.id)) continue;
    const free = spareDesks(s)[0];
    if (free) { free.assignedTo = e.id; seen.add(e.id); } else without.push(e.id);
  }
  return without;
}

/** Gives `empirianId` the desk `deskUid`; whoever had it gets their old desk (a swap). */
export function assignDesk(s: GameState, empirianId: string, deskUid: string): string | null {
  const e = s.empirians.find((x) => x.id === empirianId);
  if (!e) return 'unknown_empirian';
  const desk = s.office.items.find((i) => i.uid === deskUid);
  if (!desk || !isDesk(desk)) return 'no_desk';
  const founder = s.founderId;
  const mine = e.id === founder ? founderDesk(s.office) : s.office.items.find((i) => i.assignedTo === e.id) ?? null;
  if (mine?.uid === desk.uid) return 'already_assigned';
  const other = ownerOf(s, desk); // who sits there now
  // Take the desk.
  if (e.id === founder) { delete desk.assignedTo; s.office.founderDesk = desk.uid; }
  else { desk.assignedTo = e.id; if (mine) delete mine.assignedTo; }
  // The previous owner gets the desk left free.
  if (other && other !== e.id) {
    if (other === founder) { if (mine) s.office.founderDesk = mine.uid; else delete s.office.founderDesk; }
    else if (mine) mine.assignedTo = other;
  }
  ensureDesks(s);
  return null;
}

/** Makes a desk personal: objects (≤ DESK_DECOR_MAX) and a mat. New objects and a new mat are paid. */
export function personalizeDesk(s: GameState, deskUid: string, items: string[], mat: number | undefined): string | null {
  const desk = s.office.items.find((i) => i.uid === deskUid);
  if (!desk || !isDesk(desk)) return 'no_desk';
  if (items.length > DESK_DECOR_MAX || new Set(items).size !== items.length) return 'too_many_objects';
  if (items.some((id) => !deskDecorDef(id))) return 'unknown_item';
  if (mat !== undefined && (!Number.isInteger(mat) || mat < 0 || mat >= DESK_MATS)) return 'bad_choice';
  const had = desk.personal?.items ?? [];
  const oldMat = desk.personal?.mat ?? 0;
  const newMat = mat ?? oldMat;
  const cost = items.filter((id) => !had.includes(id)).reduce((a, id) => a + deskDecorDef(id)!.price, 0) + (newMat !== oldMat && newMat !== 0 ? DESK_MAT_PRICE : 0);
  if (s.company.money < cost) return 'not_enough_money';
  if (items.length || newMat) desk.personal = { items: [...items], ...(newMat ? { mat: newMat } : {}) };
  else delete desk.personal;
  if (cost) book(s, 'office', -cost);
  record(s, { kind: 'office', text: { key: 'ledger.office.desk_personal', params: { cost } }, causes: [], tone: 0 });
  return null;
}

/** How much a personal desk spares its owner's fatigue (1 = nothing). */
export function deskComfort(s: GameState, e: Empirian, desk: PlacedItem | null): number {
  const items = desk?.personal?.items ?? [];
  if (!items.length) return 1;
  return items.includes(FAVOURITE[e.trait ?? 'none']) ? DESK_DECOR_FX.favourite : DESK_DECOR_FX.any;
}
