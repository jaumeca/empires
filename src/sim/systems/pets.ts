import { petDef, PET_ACTS, PETS, type PetAct, type PetId } from '../../content/pets';
import { getItemDef, ITEMS, OFFICE_GRID } from '../../content/officeItems';
import type { GameState, Office, Pet, PlacedItem } from '../model/state';
import type { EventSink } from '../core/events';
import { book } from './finance';
import { record } from '../core/ledger';
import { floorMasks, founderDesk, petItemCells, useSpot } from './office';

/**
 * 0.43.0 (D-153): office pets — Nico, Lucky, Bigotes and Garfield.
 *
 * Pure simulation. The state keeps who lives in the office, where each one is
 * (a floor cell) and what it was doing, its mood (joy) and energy. What a pet does
 * next is chosen by `planPet` — deterministic for a given random source, used by
 * the renderer (which walks and animates it) and by the tests (which check, with
 * no rendering, that every pet only ever goes to free floor it can reach).
 *
 * Rules that keep the office working:
 *  - pets never stop on furniture or on a cell that must stay free (in front of a
 *    desk, a sofa, a cabinet…), so they never block a seat, a door or a path;
 *  - they are not obstacles for people (Empirians walk around them visually);
 *  - when the furniture changes, a pet on a cell that is no longer free moves to the
 *    nearest free one it can reach (never stuck, never inside a piece);
 *  - they cost a little food every day and, when happy, add a little atmosphere
 *    (like a good piece of decoration, with the same diminishing returns). They
 *    never slow anyone's work down.
 */

export const PET_JOY_AMBIANCE = 0.6;
export const PET_HAPPY = 40;
export const PET_MAX_ON_FLOOR = 4;

const clamp = (v: number) => Math.max(0, Math.min(100, v));
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function petsOf(state: GameState): Pet[] {
  return state.office.pets ?? [];
}

/** Free floor for a pet to stand on: no furniture and not a cell that must stay free. */
export function petFloor(office: Office): Uint8Array {
  const { solid, reserved } = floorMasks(office);
  const out = new Uint8Array(solid.length);
  for (let k = 0; k < out.length; k++) out[k] = solid[k] || reserved[k] ? 0 : 1;
  return out;
}

/** Cells reachable on foot from `from` (pets may cross free-to-use cells, never furniture). */
export function petReach(office: Office, from: [number, number]): Uint8Array {
  const { solid } = floorMasks(office);
  const W = office.w, D = office.d;
  const seen = new Uint8Array(W * D);
  const [fx, fz] = from;
  if (fx < 0 || fz < 0 || fx >= W || fz >= D) return seen;
  const q = [fx + fz * W];
  seen[q[0]!] = 1;
  while (q.length) {
    const c = q.pop()!;
    const x = c % W, z = Math.floor(c / W);
    for (const [dx, dz] of DIRS) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const k = nx + nz * W;
      if (seen[k] || solid[k]) continue;
      seen[k] = 1;
      q.push(k);
    }
  }
  return seen;
}

/** The nearest free floor cell to (x, z) (by steps over the whole floor), avoiding `taken`. */
export function nearestPetCell(office: Office, x: number, z: number, taken: Set<number> = new Set()): [number, number] | null {
  const W = office.w, D = office.d;
  const free = petFloor(office);
  const sx = Math.max(0, Math.min(W - 1, Math.round(x))), sz = Math.max(0, Math.min(D - 1, Math.round(z)));
  const seen = new Uint8Array(W * D);
  const q = [sx + sz * W];
  seen[q[0]!] = 1;
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!;
    if (free[c] && !taken.has(c)) return [c % W, Math.floor(c / W)];
    const cx = c % W, cz = Math.floor(c / W);
    for (const [dx, dz] of DIRS) {
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const k = nx + nz * W;
      if (!seen[k]) { seen[k] = 1; q.push(k); }
    }
  }
  return null;
}

/**
 * Keeps the pets valid after anything changed (furniture, a move, a load): one of
 * each, inside the room, on free floor, each on its own cell, and able to walk to
 * the rest of the room. Returns how many had to move.
 */
export function ensurePets(office: Office): number {
  if (!office.pets) return 0;
  const seen = new Set<string>();
  office.pets = office.pets.filter((p) => !!petDef(p.id) && !seen.has(p.id) && (seen.add(p.id), true));
  if (!office.pets.length) { delete office.pets; return 0; }
  const free = petFloor(office);
  const W = office.w;
  const taken = new Set<number>();
  let moved = 0;
  for (const p of office.pets) {
    p.joy = clamp(Number.isFinite(p.joy) ? p.joy : 60);
    p.energy = clamp(Number.isFinite(p.energy) ? p.energy : 80);
    if (!(PET_ACTS as readonly string[]).includes(p.act)) p.act = 'rest'; // 0.44.0: an unknown activity (a damaged save) rests
    for (const key of ['bonds', 'uses'] as const) {
      const m = p[key];
      if (m === undefined) continue;
      if (!m || typeof m !== 'object' || Array.isArray(m)) { delete p[key]; continue; }
      for (const [k, v] of Object.entries(m)) if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) delete m[k]; else if (key === 'bonds') m[k] = Math.min(100, v);
    }
    const k = p.x + p.z * W;
    const ok = Number.isInteger(p.x) && Number.isInteger(p.z) && p.x >= 0 && p.z >= 0 && p.x < office.w && p.z < office.d && free[k] && !taken.has(k);
    if (!ok) {
      const c = nearestPetCell(office, Number.isFinite(p.x) ? p.x : 0, Number.isFinite(p.z) ? p.z : 0, taken);
      if (!c) continue; // a room with no free floor at all: it stays (shown at the nearest spot)
      p.x = c[0]; p.z = c[1];
      moved++;
    }
    taken.add(p.x + p.z * W);
  }
  return moved;
}

// ---------------------------------------------------------------- toys, beds and bowls (0.44.0, D-155)

/** Can this pet use this catalog thing (the right animal; a bed big enough)? */
export function petFits(id: PetId, defId: string): boolean {
  const pd = petDef(id), u = getItemDef(defId).petUse;
  if (!pd || !u) return false;
  if (u.for !== 'any' && u.for !== pd.kind) return false;
  if (u.kind === 'toy' && !((pd.toys[defId] ?? 0) > 0)) return false;
  if (u.kind === 'bed' && (u.maxSize ?? 1) < pd.size) return false;
  return true;
}

/** The toys, beds and bowls in the office this pet can use, with their cell. */
export function petThings(office: Office, id: PetId, kind?: 'toy' | 'bed' | 'food' | 'water'): { it: PlacedItem; k: number; kind: 'toy' | 'bed' | 'food' | 'water' }[] {
  const out: { it: PlacedItem; k: number; kind: 'toy' | 'bed' | 'food' | 'water' }[] = [];
  for (const [k, it] of petItemCells(office)) {
    const u = getItemDef(it.defId).petUse!;
    if ((kind && u.kind !== kind) || !petFits(id, it.defId)) continue;
    out.push({ it, k, kind: u.kind });
  }
  return out;
}

export const BOND_FRIEND = 25;
export const BOND_BEST = 60;
/** The surly one lets his person come close only once he trusts them this much. */
export const BOND_TRUST = 50;

/** Its favourite person, if it has one yet (the fondest, past a threshold), and how close they are. */
export function favoritePerson(p: Pet): { id: string; bond: number; level: 'friend' | 'best' } | null {
  let best: string | null = null, b = 0;
  for (const [id, v] of Object.entries(p.bonds ?? {})) if (v > b || (v === b && best !== null && id < best)) { best = id; b = v; }
  if (!best || b < BOND_FRIEND) return null;
  return { id: best, bond: b, level: b >= BOND_BEST ? 'best' : 'friend' };
}

/** The toy (or the bed) it has used most, once it has used it a few times. */
export function favoriteThing(p: Pet, kind: 'toy' | 'bed'): string | null {
  let best: string | null = null, n = 0;
  for (const [defId, v] of Object.entries(p.uses ?? {})) {
    const u = ITEMS.find((d) => d.id === defId)?.petUse;
    if (u?.kind !== kind) continue;
    if (v > n || (v === n && best !== null && defId < best)) { best = defId; n = v; }
  }
  return n >= 3 ? best : null;
}

// ---------------------------------------------------------------- what a pet does next

export type PetGait = 'walk' | 'run' | 'none';
export interface PetPlan {
  act: PetAct;
  /** Where it goes (a free floor cell it can reach; its own cell when it stays). */
  to: [number, number];
  gait: PetGait;
  /** How long it does it once there (world seconds). */
  secs: number;
  /** Who it goes to see or play with (an Empirian id or a pet id). */
  with?: string;
  /** 0.44.0: the toy, bed or bowl it uses (placed item uid). */
  item?: string;
  /** 0.44.0: a cell to face once there (the toy, the bowl, the person it watches). */
  face?: [number, number];
}

export interface PetContext {
  /** Its cell now. */
  here: [number, number];
  energy: number;
  joy: number;
  /** People in the office (cells), by id. */
  people: { id: string; at: [number, number] }[];
  /** The other pets (their cell or where they are going), and the thing they use. */
  pets: { id: PetId; at: [number, number]; item?: string; act?: PetAct }[];
  /** Called by name: where to come. */
  called?: [number, number];
  /** 0.44.0: asked to play: it goes to a toy it likes. */
  play?: boolean;
  /** 0.44.0: how fond it is of each person (its state's `bonds`). */
  bonds?: Record<string, number>;
  /** 0.44.0: what it did last (most recent first), so it does not repeat itself. */
  recent?: PetAct[];
  /** 0.44.0: hour of the working day (0–7). */
  hour?: number;
  /** 0.44.0: what it used before (its state's `uses`): habits. */
  uses?: Record<string, number>;
}

const LOUNGE = (defId: string) => { const d = getItemDef(defId); return d.spot?.pose === 'lounge' || d.layer === 'floor'; };
const FOOD = new Set(['fridge', 'coffee_machine', 'water_cooler', 'espresso_bar', 'kitchen_table']);

/** Free cells next to the given items (4-neighbours of their footprint), or on them for rugs. */
function cellsBy(office: Office, free: Uint8Array, pick: (defId: string) => boolean): number[] {
  const W = office.w, D = office.d;
  const mark = new Uint8Array(W * D);
  for (const it of office.items) {
    if (it.on || !pick(it.defId)) continue;
    const d = getItemDef(it.defId);
    if (d.layer === 'pet') continue;
    const w = it.rot % 2 ? d.size.d : d.size.w, dd = it.rot % 2 ? d.size.w : d.size.d;
    for (let x = it.x - 1; x <= it.x + w; x++) for (let z = it.z - 1; z <= it.z + dd; z++) {
      if (x < 0 || z < 0 || x >= W || z >= D) continue;
      const inside = x >= it.x && x < it.x + w && z >= it.z && z < it.z + dd;
      const edge = (x === it.x - 1 || x === it.x + w) !== (z === it.z - 1 || z === it.z + dd); // no diagonal corners
      if ((inside && d.layer === 'floor') || (!inside && edge)) mark[x + z * W] = 1;
    }
  }
  const out: number[] = [];
  for (let k = 0; k < mark.length; k++) if (mark[k] && free[k]) out.push(k);
  return out;
}

/**
 * Chooses what a pet does next, as who it is: dogs follow people and play, cats
 * explore, watch, stretch and nap; tired pets look for a bed or a quiet spot; a pet
 * that misses attention goes to see someone (its favourite first); called by name,
 * it comes running; asked to play, it goes to a toy it likes. Its routine and what
 * it just did shape the next choice, so it does not repeat itself. Every
 * destination is free floor it can reach. `roll` is a random source in [0, 1).
 */
export function planPet(office: Office, id: PetId, ctx: PetContext, roll: () => number): PetPlan {
  const def = petDef(id)!;
  const W = office.w;
  const free = petFloor(office);
  const reach = petReach(office, ctx.here);
  const things = petItemCells(office);
  const others = new Set(ctx.pets.filter((p) => p.id !== id).map((p) => p.at[0] + p.at[1] * W));
  const people = new Set(ctx.people.map((p) => p.at[0] + p.at[1] * W));
  const bonds = ctx.bonds ?? {};
  const fav = favoritePerson({ bonds } as Pet);
  const favHere = fav ? ctx.people.find((p) => p.id === fav.id) : undefined;
  // A surly pet never chooses a spot next to a person or a dog — except the one person he trusts.
  const trusted = def.shy && fav && fav.bond >= BOND_TRUST ? fav.id : null;
  const shunned = def.shy ? [...ctx.people.filter((p) => p.id !== trusted).map((p) => p.at), ...ctx.pets.filter((p) => p.id !== id && petDef(p.id)?.kind === 'dog').map((p) => p.at)] : [];
  const dist = (k: number, at: [number, number]) => Math.max(Math.abs(k % W - at[0]), Math.abs(Math.floor(k / W) - at[1]));
  const ok = (k: number) => free[k] === 1 && reach[k] === 1 && !others.has(k) && !people.has(k) && shunned.every((at) => dist(k, at) >= 2);
  /** Plain floor (not a toy, a bed or a bowl: those are used on purpose). */
  const okFloor = (k: number) => ok(k) && !things.has(k);
  const cell = (k: number): [number, number] => [k % W, Math.floor(k / W)];
  const pick = (ks: number[]) => (ks.length ? ks[Math.floor(roll() * ks.length) % ks.length]! : -1);
  const pickW = <T>(xs: T[], w: (x: T) => number): T | null => {
    let tot = 0;
    for (const x of xs) tot += Math.max(0, w(x));
    if (tot <= 0) return null;
    let r = roll() * tot;
    for (const x of xs) { r -= Math.max(0, w(x)); if (r <= 0) return x; }
    return xs[xs.length - 1] ?? null;
  };
  const hereK = ctx.here[0] + ctx.here[1] * W;
  const hereOk = free[hereK] === 1 && !others.has(hereK);
  const stay = (): [number, number] => {
    if (hereOk) return [ctx.here[0], ctx.here[1]];
    const all: number[] = [];
    for (let k = 0; k < free.length; k++) if (okFloor(k)) all.push(k);
    all.sort((a, b) => Math.abs(a % W - ctx.here[0]) + Math.abs(Math.floor(a / W) - ctx.here[1]) - (Math.abs(b % W - ctx.here[0]) + Math.abs(Math.floor(b / W) - ctx.here[1])));
    return all.length ? cell(all[0]!) : [ctx.here[0], ctx.here[1]];
  };
  const near = (at: [number, number], test: (k: number) => boolean = okFloor, diag = true): number[] => {
    const out: number[] = [];
    for (const [dx, dz] of (diag ? [...DIRS, [1, 1], [-1, 1], [1, -1], [-1, -1]] : DIRS) as [number, number][]) {
      const x = at[0] + dx, z = at[1] + dz;
      if (x < 0 || z < 0 || x >= W || z >= office.d) continue;
      if (test(x + z * W)) out.push(x + z * W);
    }
    return out;
  };
  const ring = (at: [number, number], r0: number, r1: number): number[] => {
    const out: number[] = [];
    for (let k = 0; k < free.length; k++) { const d = dist(k, at); if (d >= r0 && d <= r1 && okFloor(k)) out.push(k); }
    return out;
  };
  const cat = def.kind === 'cat';
  const span = (a: number, b: number) => a + roll() * (b - a);
  const uses = ctx.uses ?? {};
  // Toys, beds and bowls it can use now: not one another pet is using (a rope takes two dogs).
  const busy = new Map<string, PetId[]>();
  for (const o of ctx.pets) if (o.id !== id && o.item) busy.set(o.item, [...(busy.get(o.item) ?? []), o.id]);
  const usable = (kind: 'toy' | 'bed' | 'food' | 'water') => petThings(office, id, kind).filter(({ it, k }) => {
    const users = busy.get(it.uid) ?? [];
    const u = getItemDef(it.defId).petUse!;
    if (kind === 'bed') return !users.length && reach[k] === 1 && !others.has(k) && !people.has(k) && shunned.every((at) => dist(k, at) >= 2);
    if (users.length && !(u.pair && users.length === 1 && petDef(users[0]!)?.kind === 'dog' && !cat)) return false;
    return near(cell(k), okFloor, false).length > 0;
  });

  /** Goes to a toy (one it likes; a rope another dog is pulling: the other end). */
  const toyPlan = (manual: boolean): PetPlan | null => {
    const toys = usable('toy');
    const t = manual
      ? toys.slice().sort((a, b) => (def.toys[b.it.defId] ?? 0) - (def.toys[a.it.defId] ?? 0) || (uses[b.it.defId] ?? 0) - (uses[a.it.defId] ?? 0))[0] ?? null
      : pickW(toys, (x) => (def.toys[x.it.defId] ?? 0) * (1 + Math.min(10, uses[x.it.defId] ?? 0) / 10));
    if (!t) return null;
    const tc = cell(t.k);
    const mate = (busy.get(t.it.uid) ?? [])[0];
    let spots = near(tc, okFloor, false);
    if (mate) {
      // The other end of the rope: opposite the dog already pulling.
      const m = ctx.pets.find((o) => o.id === mate)!;
      const opp: [number, number] = [tc[0] * 2 - m.at[0], tc[1] * 2 - m.at[1]];
      const k = opp[0] >= 0 && opp[1] >= 0 && opp[0] < W && opp[1] < office.d ? opp[0] + opp[1] * W : -1;
      if (k >= 0 && okFloor(k)) spots = [k];
    }
    const k = spots.includes(hereK) ? hereK : pick(spots);
    if (k < 0) return null;
    const secs = cat ? (id === 'garfield' ? span(2.5, 4) : span(3, 6)) : span(4, 7);
    return { act: 'toy', to: cell(k), gait: cat || roll() < 0.5 ? 'walk' : 'run', secs: manual ? secs + 3 : secs, item: t.it.uid, face: tc, ...(mate ? { with: mate } : {}) };
  };

  // Surly: someone too close (a person or a dog) — it gets up and moves off, as far as it can.
  if (def.shy && shunned.some((at) => dist(hereK, at) <= 1)) {
    let best = -1, bestD = -1;
    for (let k = 0; k < free.length; k++) {
      if (!(free[k] === 1 && reach[k] === 1 && !others.has(k) && !people.has(k) && !things.has(k))) continue;
      const d = Math.min(...shunned.map((at) => dist(k, at)));
      if (d > bestD || (d === bestD && roll() < 0.3)) { best = k; bestD = d; }
    }
    if (best >= 0 && best !== hereK) return { act: 'wander', to: cell(best), gait: 'run', secs: span(2, 4) };
  }

  // Called by name: comes running to the nearest free cell by the caller.
  if (ctx.called && !def.shy) {
    // Next to the caller; if every cell around is furniture or must stay free, the free spot nearest to them.
    let ks = near(ctx.called, ok);
    if (!ks.length) {
      let best = Infinity;
      for (let k = 0; k < free.length; k++) {
        if (!ok(k)) continue;
        const d = Math.hypot(k % W - ctx.called[0], Math.floor(k / W) - ctx.called[1]);
        if (d < best - 1e-9) { best = d; ks = [k]; } else if (Math.abs(d - best) < 1e-9) ks.push(k);
      }
    }
    const k = ks.length ? ks.sort((a, b) => Math.hypot(a % W - ctx.here[0], Math.floor(a / W) - ctx.here[1]) - Math.hypot(b % W - ctx.here[0], Math.floor(b / W) - ctx.here[1]))[0]! : -1;
    return { act: 'visit', to: k >= 0 ? cell(k) : stay(), gait: 'run', secs: 4, face: ctx.called };
  }

  // Asked to play: off to the toy it likes best (the surly one too: alone, with his mouse).
  if (ctx.play) {
    const p = toyPlan(true);
    if (p) return p;
  }

  // Weights: temper, shaped by energy, mood, the hour, its routine and what it just did.
  const w: Record<PetAct, number> = { ...def.temper };
  if (ctx.energy < 30) { w.sleep *= 8; w.play *= 0.1; w.toy *= 0.2; w.explore *= 0.4; }
  else if (ctx.energy < 55) { w.sleep *= 2.5; w.rest *= 1.5; w.play *= 0.5; w.toy *= 0.6; }
  else if (ctx.energy > 85) { w.sleep *= 0.3; w.play *= 1.3; w.toy *= 1.2; }
  if (ctx.joy < PET_HAPPY) { w.visit *= 2; w.rest *= 1.3; } // misses attention
  else if (ctx.joy >= 75) { w.play *= 1.3; w.toy *= 1.3; } // in a good mood: playful
  const hour = ctx.hour ?? -1;
  if (hour === 3 || hour === 4) w.eat *= 2; // around lunch
  if (hour >= 6 && cat) w.sleep *= 1.4; // the afternoon nap
  if (hour >= 0 && hour <= 1 && !cat) { w.play *= 1.3; w.visit *= 1.2; } // a dog's morning
  const [last, prev] = ctx.recent ?? [];
  if (last) {
    for (const [a, m] of Object.entries(def.after[last] ?? {}) as [PetAct, number][]) w[a] *= m;
    w[last] *= 0.35; // rarely the same thing twice in a row…
  }
  if (prev) w[prev] *= 0.7; // …or three times
  if (favHere && !def.shy) w.visit *= 1.3;
  if (!ctx.people.length) { w.visit = 0; w.watch = 0; }
  const friends = ctx.pets.filter((p) => p.id !== id);
  // Play: dogs with anyone (Garfield too, calmly; never the surly one); alone: a dog's zoomies.
  if (!friends.length && cat) w.play = 0;
  if (def.shy) { w.visit = 0; w.play = 0; }
  if (!usable('toy').length) w.toy = 0;
  if (!usable('food').length && !usable('water').length) w.eat = 0;
  let total = 0;
  for (const a of PET_ACTS) total += w[a];
  let r = roll() * total;
  let act: PetAct = 'rest';
  for (const a of PET_ACTS) { r -= w[a]; if (r <= 0) { act = a; break; } }

  const wander = (radius: number): number[] => {
    const out: number[] = [];
    for (let k = 0; k < free.length; k++) if (okFloor(k) && k !== hereK && Math.max(Math.abs(k % W - ctx.here[0]), Math.abs(Math.floor(k / W) - ctx.here[1])) <= radius) out.push(k);
    return out;
  };
  /** A bed it fits and is free, by habit (the one it used most, more often). */
  const bed = (): { k: number; uid: string } | null => {
    const b = pickW(usable('bed'), (x) => 1 + Math.min(10, uses[x.it.defId] ?? 0) / 4);
    return b ? { k: b.k, uid: b.it.uid } : null;
  };
  switch (act) {
    case 'visit': {
      // Its favourite first (and those it likes), then anyone.
      const who = pickW(ctx.people, (p) => 1 + (bonds[p.id] ?? 0) / 20 + (p.id === favHere?.id ? 2 : 0))!;
      // Beside them; someone at their desk is ringed by cells kept free, so the nearest free floor a step further.
      const ks = near(who.at);
      const k = pick(ks.length ? ks : ring(who.at, 2, 2));
      if (k >= 0) return { act, to: cell(k), gait: cat ? 'walk' : roll() < 0.4 ? 'run' : 'walk', secs: span(3, 6), with: who.id, face: who.at };
      break;
    }
    case 'play': {
      const mates = friends.filter((f) => !petDef(f.id)?.shy); // nobody plays with the surly one
      const mate = mates.length ? mates[Math.floor(roll() * mates.length) % mates.length]! : null;
      if (mate) {
        const k = pick(near(mate.at));
        if (k >= 0) return { act, to: cell(k), gait: 'run', secs: span(2, 4), with: mate.id };
      }
      // Zoomies: a run to a far corner and back later.
      const far = wander(99).filter((k) => Math.abs(k % W - ctx.here[0]) + Math.abs(Math.floor(k / W) - ctx.here[1]) >= 4);
      const k = pick(far);
      if (k >= 0) return { act, to: cell(k), gait: 'run', secs: span(1, 2.5) };
      break;
    }
    case 'toy': {
      const p = toyPlan(false);
      if (p) return p;
      break;
    }
    case 'eat': {
      // Food or water (Garfield: food, nearly always). It stands beside the bowl, facing it.
      const food = usable('food'), water = usable('water');
      const list = food.length && (!water.length || roll() < (id === 'garfield' ? 0.85 : 0.55)) ? food : water;
      const b = list.length ? list[Math.floor(roll() * list.length) % list.length]! : null;
      if (b) {
        const ks = near(cell(b.k), okFloor, false);
        const k = ks.includes(hereK) ? hereK : pick(ks);
        if (k >= 0) return { act, to: cell(k), gait: 'walk', secs: id === 'garfield' ? span(4, 6) : span(2.5, 4), item: b.it.uid, face: cell(b.k) };
      }
      break;
    }
    case 'watch': {
      // A cat watches the office from a little way off (his trusted person, if he has one).
      const target = (trusted && ctx.people.find((p) => p.id === trusted)) || ctx.people[Math.floor(roll() * ctx.people.length) % ctx.people.length];
      if (target) {
        const walls = ring(target.at, 2, 4).filter((k) => { const x = k % W, z = Math.floor(k / W); return x === 0 || z === 0 || x === W - 1 || z === office.d - 1; });
        const k = pick(walls.length && roll() < 0.6 ? walls : ring(target.at, 2, 4));
        if (k >= 0) return { act, to: cell(k), gait: 'walk', secs: span(5, 10), with: target.id, face: target.at };
      }
      break;
    }
    case 'explore': {
      const k = pick(cellsBy(office, free, (d) => getItemDef(d).layer === 'solid').filter(okFloor));
      if (k >= 0) return { act, to: cell(k), gait: 'walk', secs: span(cat ? 3 : 2, cat ? 6 : 4) };
      break;
    }
    case 'sleep': {
      const len = id === 'garfield' ? span(16, 30) : cat ? span(12, 22) : span(9, 16);
      // Its bed, most nights.
      const b = roll() < 0.8 ? bed() : null;
      if (b) return { act, to: cell(b.k), gait: 'walk', secs: len, item: b.uid };
      // By its favourite person (the surly one: a little way off).
      if (favHere && roll() < 0.35) {
        const ks = def.shy ? [] : near(favHere.at);
        const k = pick(ks.length ? ks : ring(favHere.at, 2, 2));
        if (k >= 0) return { act, to: cell(k), gait: 'walk', secs: len, face: favHere.at };
      }
      let spots = cellsBy(office, free, LOUNGE).filter(okFloor);
      // Garfield sleeps near the kitchen when there is one; cats like a quiet corner too.
      if (id === 'garfield') { const f = cellsBy(office, free, (d) => FOOD.has(d)).filter(okFloor); if (f.length && roll() < 0.6) spots = f; }
      if (cat && (!spots.length || roll() < 0.35)) spots = wander(99).filter((k) => { const x = k % W, z = Math.floor(k / W); return (x === 0 || x === W - 1) && (z === 0 || z === office.d - 1); }).concat(spots);
      const k = spots.length ? pick(spots) : -1;
      return { act, to: k >= 0 ? cell(k) : stay(), gait: 'walk', secs: len };
    }
    case 'rest': {
      const secs = cat ? span(5, 10) : span(3, 6);
      const b = roll() < 0.3 ? bed() : null;
      if (b) return { act, to: cell(b.k), gait: 'walk', secs: secs + 3, item: b.uid };
      if (favHere && !def.shy && roll() < 0.3) {
        const ks = near(favHere.at);
        const k = pick(ks.length ? ks : ring(favHere.at, 2, 2));
        if (k >= 0) return { act, to: cell(k), gait: 'walk', secs, face: favHere.at };
      }
      return { act, to: stay(), gait: 'none', secs };
    }
    case 'stretch':
      return { act, to: stay(), gait: 'none', secs: 2.4 };
    default:
      break;
  }
  // Wander (and the fallback): a short walk to somewhere free nearby.
  const k = pick(wander(cat ? 3 : 4));
  return k >= 0 ? { act: 'wander', to: cell(k), gait: 'walk', secs: span(1, 3) } : { act: 'rest', to: stay(), gait: 'none', secs: 3 };
}

// ---------------------------------------------------------------- the simulation side

/** Where each person's desk chair is (a cell): where they spend the day. */
function seats(state: GameState): { id: string; at: [number, number] }[] {
  const out: { id: string; at: [number, number] }[] = [];
  const cv = OFFICE_GRID.cellVoxels;
  const fd = founderDesk(state.office);
  for (const e of state.empirians) {
    const desk = e.id === state.founderId ? fd : state.office.items.find((it) => it.assignedTo === e.id);
    const sp = desk ? useSpot(desk) : null;
    if (sp) out.push({ id: e.id, at: [Math.floor(sp.vx / cv), Math.floor(sp.vz / cv)] });
  }
  return out;
}

/** Which bed it is on, if it fits it. */
function onBed(office: Office, p: Pet): boolean {
  const it = petItemCells(office).get(p.x + p.z * office.w);
  return !!it && getItemDef(it.defId).petUse?.kind === 'bed' && petFits(p.id, it.defId);
}

/**
 * Every pet's hour: energy goes down while busy and back up while resting or
 * asleep (a little faster in a bed that fits); a toy and a bowl cheer it up a
 * little; and time spent by someone's desk (a visit, a nap nearby, a cat watching)
 * makes it slowly fond of them — the surly one, very slowly.
 */
export function petsTick(state: GameState): void {
  const pets = state.office.pets ?? [];
  if (!pets.length) return;
  const people = seats(state);
  for (const p of pets) {
    const def = petDef(p.id)!;
    const bedBonus = (p.act === 'sleep' || p.act === 'rest') && onBed(state.office, p) ? 1 : 0;
    p.energy = clamp(p.energy + bedBonus + (p.act === 'sleep' ? 3 : p.act === 'rest' ? 1 : p.act === 'play' ? -2 : p.act === 'toy' ? -1.5 : p.act === 'eat' ? 0.5 : p.act === 'watch' ? -0.3 : -0.8));
    if (p.act === 'toy') p.joy = clamp(p.joy + 0.6);
    else if (p.act === 'eat') p.joy = clamp(p.joy + (p.id === 'garfield' ? 0.6 : 0.3));
    for (const s of people) {
      const d = Math.max(Math.abs(p.x - s.at[0]), Math.abs(p.z - s.at[1]));
      // Their chair is ringed by cells kept free: two steps away is "by their desk".
      // A day is a few seconds of real time: fondness takes game weeks (the surly one, months).
      const gain = d <= 2 && (p.act === 'visit' || p.act === 'rest' || p.act === 'sleep' || p.act === 'watch') ? 0.25
        : d <= 3 && (p.act === 'rest' || p.act === 'sleep' || p.act === 'watch') ? 0.12 : 0;
      if (!gain) continue;
      const bonds = (p.bonds ??= {});
      bonds[s.id] = Math.min(100, Math.round(((bonds[s.id] ?? 0) + gain * def.bondRate) * 100) / 100);
    }
  }
}

/**
 * 0.44.0 (D-155): the mood a pet settles at by itself — a little below "happy" with
 * nothing, comfortable with a toy it likes, its bowls, a bed that fits and company.
 * A day lasts seconds of real time, so mood drifts towards this level instead of
 * falling for ever: no pet ever needs constant attention, and none is ever left at
 * zero. Petting and treats lift it above for a while.
 */
export function petBaseline(state: GameState, p: Pet): number {
  const has = (kind: 'toy' | 'bed' | 'food' | 'water') => petThings(state.office, p.id, kind).length > 0;
  const comforts = (has('toy') ? 1 : 0) + (has('food') ? 1 : 0) + (has('water') ? 1 : 0) + (has('bed') ? 1 : 0);
  return 30 + comforts * 6 + (state.empirians.length > 1 ? 6 : 0);
}

/** How quickly its mood drifts to that level (a day's share): the active dogs fastest, the cats slowly. */
export const petDrift = (id: PetId): number => petDef(id)!.joyDecay / 200;

/** A treat at most once a week per pet (a game week is about 20 seconds of real time at normal speed). */
export const TREAT_EVERY = 7;

/** Days until it may have another treat (0 = now). */
export function treatWait(state: GameState, p: Pet): number {
  return p.lastTreatDay === undefined ? 0 : Math.max(0, p.lastTreatDay + TREAT_EVERY - state.day);
}

/** A new day: rested by the night; mood drifts to its comfortable level; fondness fades a little. */
export function petsDay(state: GameState): void {
  const ids = new Set(state.empirians.map((e) => e.id));
  for (const p of state.office.pets ?? []) {
    p.energy = clamp(p.energy + 45);
    p.joy = clamp(Math.round((p.joy + (petBaseline(state, p) - p.joy) * petDrift(p.id)) * 100) / 100);
    if (p.bonds) {
      for (const [id, v] of Object.entries(p.bonds)) {
        const nv = Math.round((v * 0.99 - 0.05) * 100) / 100;
        if (!ids.has(id) || nv < 0.5) delete p.bonds[id]; else p.bonds[id] = nv;
      }
      if (!Object.keys(p.bonds).length) delete p.bonds;
    }
  }
  ensurePets(state.office);
}

/** A little atmosphere from happy pets (added to the office's, same diminishing returns). */
export function petAmbiance(office: Office): number {
  return (office.pets ?? []).reduce((a, p) => a + (p.joy >= PET_HAPPY ? PET_JOY_AMBIANCE : 0), 0);
}

export function petUpkeep(office: Office): number {
  return (office.pets ?? []).reduce((a, p) => a + (petDef(p.id)?.upkeep ?? 0), 0);
}

export function adoptPet(state: GameState, id: string, emit: EventSink): string | null {
  const def = petDef(id);
  if (!def) return 'unknown_pet';
  const pets = state.office.pets ?? [];
  if (pets.some((p) => p.id === id)) return 'pet_already_here';
  if (state.company.money < def.price) return 'not_enough_money';
  const taken = new Set(pets.map((p) => p.x + p.z * state.office.w));
  for (const k of petItemCells(state.office).keys()) taken.add(k); // not straight onto a toy or a bed
  const c = nearestPetCell(state.office, Math.floor(state.office.w / 2), Math.floor(state.office.d / 2), taken)
    ?? nearestPetCell(state.office, Math.floor(state.office.w / 2), Math.floor(state.office.d / 2), new Set(pets.map((p) => p.x + p.z * state.office.w)));
  if (!c) return 'pet_no_room';
  state.office.pets = [...pets, { id: def.id, x: c[0], z: c[1], act: 'rest', joy: 70, energy: 90, adoptedDay: state.day }];
  book(state, 'office', -def.price);
  record(state, { kind: 'office', text: { key: 'ledger.pet.adopted', params: { name: def.name, price: def.price } }, causes: [], tone: 1 });
  emit({ type: 'office_changed', severity: 'info' });
  return null;
}

const findPet = (state: GameState, id: string) => (state.office.pets ?? []).find((p) => p.id === id);

/** Petting: a big smile the first time each day, a small one after that. */
export function petPet(state: GameState, id: string): string | null {
  const p = findPet(state, id);
  if (!p) return 'unknown_pet';
  p.joy = clamp(p.joy + (p.lastPetDay === state.day ? 4 : petDef(p.id)!.petJoy));
  p.lastPetDay = state.day;
  p.petted = (p.petted ?? 0) + 1;
  if (p.act === 'sleep') p.act = 'rest'; // woken up gently
  return null;
}

/** 0.44.0 (D-155): a treat costs a little and cheers it up; one a week at most. */
export const TREAT_PRICE = 2;

export function treatPet(state: GameState, id: string): string | null {
  const p = findPet(state, id);
  if (!p) return 'unknown_pet';
  if (treatWait(state, p) > 0) return 'pet_treat_soon';
  if (state.company.money < TREAT_PRICE) return 'not_enough_money';
  book(state, 'office', -TREAT_PRICE);
  p.joy = clamp(p.joy + petDef(p.id)!.treatJoy);
  p.lastTreatDay = state.day;
  p.treats = (p.treats ?? 0) + 1;
  if (p.act === 'sleep') p.act = 'rest';
  return null;
}

/** 0.44.0 (D-155): asked to play: it goes to a toy it likes (there has to be one). */
export function playPet(state: GameState, id: string): string | null {
  const p = findPet(state, id);
  if (!p) return 'unknown_pet';
  if (!petThings(state.office, p.id, 'toy').length) return 'pet_no_toy';
  p.playAt = state.tick;
  if (p.act === 'sleep') p.act = 'rest';
  return null;
}

/** Called by name: it comes (the renderer brings it over) and is glad of it. */
export function callPet(state: GameState, id: string): string | null {
  const p = findPet(state, id);
  if (!p) return 'unknown_pet';
  p.calledAt = state.tick;
  p.joy = clamp(p.joy + 2);
  if (p.act === 'sleep') p.act = 'rest';
  return null;
}

/**
 * Where it got to and what it is doing (from the renderer, so a save finds it
 * there). With the toy, bed or bowl it uses (0.44.0): counted towards its
 * favourites, if it is really beside it (or on the bed) and it fits it.
 */
export function petMoved(state: GameState, id: string, x: number, z: number, act: string, item?: string): string | null {
  const p = findPet(state, id);
  if (!p) return 'unknown_pet';
  if (!Number.isInteger(x) || !Number.isInteger(z)) return 'bad_choice';
  if (!(PET_ACTS as readonly string[]).includes(act)) return 'bad_choice';
  const W = state.office.w;
  if (x < 0 || z < 0 || x >= W || z >= state.office.d || !petFloor(state.office)[x + z * W]) return 'pet_bad_cell';
  if ((state.office.pets ?? []).some((o) => o.id !== id && o.x === x && o.z === z)) return 'pet_bad_cell';
  p.x = x; p.z = z; p.act = act as Pet['act'];
  if (item) {
    const it = state.office.items.find((i) => i.uid === item);
    const u = it ? getItemDef(it.defId).petUse : undefined;
    const close = it && Math.max(Math.abs(it.x - x), Math.abs(it.z - z)) <= (u?.kind === 'bed' ? 0 : 1);
    const right = u && ((u.kind === 'toy' && act === 'toy') || ((u.kind === 'food' || u.kind === 'water') && act === 'eat') || (u.kind === 'bed' && (act === 'sleep' || act === 'rest')));
    if (it && close && right && petFits(p.id, it.defId)) {
      const uses = (p.uses ??= {});
      uses[it.defId] = Math.min(9999, (uses[it.defId] ?? 0) + 1);
    }
  }
  return null;
}

/** It goes home with someone from the team (no refund: it was never furniture). */
export function sendPetHome(state: GameState, id: string): string | null {
  const pets = state.office.pets ?? [];
  if (!pets.some((p) => p.id === id)) return 'unknown_pet';
  state.office.pets = pets.filter((p) => p.id !== id);
  if (!state.office.pets.length) delete state.office.pets;
  record(state, { kind: 'office', text: { key: 'ledger.pet.home', params: { name: petDef(id)!.name } }, causes: [], tone: 0 });
  return null;
}

export { PETS };
