import { petDef, PETS, type PetAct, type PetId } from '../../content/pets';
import { getItemDef } from '../../content/officeItems';
import type { GameState, Office, Pet } from '../model/state';
import type { EventSink } from '../core/events';
import { book } from './finance';
import { record } from '../core/ledger';
import { floorMasks } from './office';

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
}

export interface PetContext {
  /** Its cell now. */
  here: [number, number];
  energy: number;
  joy: number;
  /** People in the office (cells), by id. */
  people: { id: string; at: [number, number] }[];
  /** The other pets (their cell or where they are going). */
  pets: { id: PetId; at: [number, number] }[];
  /** Called by name: where to come. */
  called?: [number, number];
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
 * explore, stretch and nap; tired pets look for a place to sleep; a pet that
 * misses attention goes to see someone; called by name, it comes running. Every
 * destination is free floor it can reach. `roll` is a random source in [0, 1).
 */
export function planPet(office: Office, id: PetId, ctx: PetContext, roll: () => number): PetPlan {
  const def = petDef(id)!;
  const W = office.w;
  const free = petFloor(office);
  const reach = petReach(office, ctx.here);
  const others = new Set(ctx.pets.filter((p) => p.id !== id).map((p) => p.at[0] + p.at[1] * W));
  const people = new Set(ctx.people.map((p) => p.at[0] + p.at[1] * W));
  // A surly pet never chooses a spot next to a person or a dog.
  const shunned = def.shy ? [...ctx.people.map((p) => p.at), ...ctx.pets.filter((p) => p.id !== id && petDef(p.id)?.kind === 'dog').map((p) => p.at)] : [];
  const dist = (k: number, at: [number, number]) => Math.max(Math.abs(k % W - at[0]), Math.abs(Math.floor(k / W) - at[1]));
  const ok = (k: number) => free[k] === 1 && reach[k] === 1 && !others.has(k) && !people.has(k) && shunned.every((at) => dist(k, at) >= 2);
  const cell = (k: number): [number, number] => [k % W, Math.floor(k / W)];
  const pick = (ks: number[]) => (ks.length ? ks[Math.floor(roll() * ks.length) % ks.length]! : -1);
  const hereK = ctx.here[0] + ctx.here[1] * W;
  const hereOk = free[hereK] === 1 && !others.has(hereK);
  const stay = (): [number, number] => {
    if (hereOk) return [ctx.here[0], ctx.here[1]];
    const all: number[] = [];
    for (let k = 0; k < free.length; k++) if (ok(k)) all.push(k);
    all.sort((a, b) => Math.abs(a % W - ctx.here[0]) + Math.abs(Math.floor(a / W) - ctx.here[1]) - (Math.abs(b % W - ctx.here[0]) + Math.abs(Math.floor(b / W) - ctx.here[1])));
    return all.length ? cell(all[0]!) : [ctx.here[0], ctx.here[1]];
  };
  const near = (at: [number, number]): number[] => {
    const out: number[] = [];
    for (const [dx, dz] of [...DIRS, [1, 1], [-1, 1], [1, -1], [-1, -1]] as [number, number][]) {
      const x = at[0] + dx, z = at[1] + dz;
      if (x < 0 || z < 0 || x >= W || z >= office.d) continue;
      if (ok(x + z * W)) out.push(x + z * W);
    }
    return out;
  };
  const cat = def.kind === 'cat';
  const span = (a: number, b: number) => a + roll() * (b - a);

  // Surly: someone too close (a person or a dog) — it gets up and moves off, as far as it can.
  if (def.shy && shunned.some((at) => dist(hereK, at) <= 1)) {
    let best = -1, bestD = -1;
    for (let k = 0; k < free.length; k++) {
      if (!(free[k] === 1 && reach[k] === 1 && !others.has(k) && !people.has(k))) continue;
      const d = Math.min(...shunned.map((at) => dist(k, at)));
      if (d > bestD || (d === bestD && roll() < 0.3)) { best = k; bestD = d; }
    }
    if (best >= 0 && best !== hereK) return { act: 'wander', to: cell(best), gait: 'run', secs: span(2, 4) };
  }

  // Called by name: comes running to the nearest free cell by the caller.
  if (ctx.called && !def.shy) {
    // Next to the caller; if every cell around is furniture or must stay free, the free spot nearest to them.
    let ks = near(ctx.called);
    if (!ks.length) {
      let best = Infinity;
      for (let k = 0; k < free.length; k++) {
        if (!ok(k)) continue;
        const d = Math.hypot(k % W - ctx.called[0], Math.floor(k / W) - ctx.called[1]);
        if (d < best - 1e-9) { best = d; ks = [k]; } else if (Math.abs(d - best) < 1e-9) ks.push(k);
      }
    }
    const k = ks.length ? ks.sort((a, b) => Math.hypot(a % W - ctx.here[0], Math.floor(a / W) - ctx.here[1]) - Math.hypot(b % W - ctx.here[0], Math.floor(b / W) - ctx.here[1]))[0]! : -1;
    return { act: 'visit', to: k >= 0 ? cell(k) : stay(), gait: 'run', secs: 4 };
  }

  // Weights: temper, shaped by energy and mood.
  const w: Record<PetAct, number> = { ...def.temper };
  if (ctx.energy < 30) { w.sleep *= 8; w.play *= 0.1; w.explore *= 0.4; }
  else if (ctx.energy < 55) { w.sleep *= 2.5; w.rest *= 1.5; w.play *= 0.5; }
  else if (ctx.energy > 85) { w.sleep *= 0.3; w.play *= 1.3; }
  if (ctx.joy < PET_HAPPY) w.visit *= 2; // misses attention
  if (!ctx.people.length) w.visit = 0;
  const friends = ctx.pets.filter((p) => p.id !== id);
  // Play: dogs with anyone (Garfield too, calmly; never the surly one); alone: a dog's zoomies.
  if (!friends.length && cat) w.play = 0;
  if (def.shy) { w.visit = 0; w.play = 0; }
  let total = 0;
  for (const a of Object.keys(w) as PetAct[]) total += w[a];
  let r = roll() * total;
  let act: PetAct = 'rest';
  for (const a of Object.keys(w) as PetAct[]) { r -= w[a]; if (r <= 0) { act = a; break; } }

  const wander = (radius: number): number[] => {
    const out: number[] = [];
    for (let k = 0; k < free.length; k++) if (ok(k) && k !== hereK && Math.max(Math.abs(k % W - ctx.here[0]), Math.abs(Math.floor(k / W) - ctx.here[1])) <= radius) out.push(k);
    return out;
  };
  switch (act) {
    case 'visit': {
      const who = ctx.people[Math.floor(roll() * ctx.people.length) % ctx.people.length]!;
      const k = pick(near(who.at));
      if (k >= 0) return { act, to: cell(k), gait: cat ? 'walk' : roll() < 0.4 ? 'run' : 'walk', secs: span(3, 6), with: who.id };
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
    case 'explore': {
      const k = pick(cellsBy(office, free, (d) => getItemDef(d).layer === 'solid').filter(ok));
      if (k >= 0) return { act, to: cell(k), gait: 'walk', secs: span(cat ? 3 : 2, cat ? 6 : 4) };
      break;
    }
    case 'sleep': {
      let spots = cellsBy(office, free, LOUNGE).filter(ok);
      // Garfield sleeps near the kitchen when there is one; cats like a quiet corner too.
      if (id === 'garfield') { const f = cellsBy(office, free, (d) => FOOD.has(d)).filter(ok); if (f.length && roll() < 0.6) spots = f; }
      if (cat && (!spots.length || roll() < 0.35)) spots = wander(99).filter((k) => { const x = k % W, z = Math.floor(k / W); return (x === 0 || x === W - 1) && (z === 0 || z === office.d - 1); }).concat(spots);
      const k = spots.length ? pick(spots) : -1;
      const len = id === 'garfield' ? span(16, 30) : cat ? span(12, 22) : span(9, 16);
      return { act, to: k >= 0 ? cell(k) : stay(), gait: 'walk', secs: len };
    }
    case 'rest':
      return { act, to: stay(), gait: 'none', secs: cat ? span(5, 10) : span(3, 6) };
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

/** Every pet's time: energy goes down while busy and back up while resting or asleep. */
export function petsTick(state: GameState): void {
  for (const p of state.office.pets ?? []) {
    p.energy = clamp(p.energy + (p.act === 'sleep' ? 3 : p.act === 'rest' ? 1 : p.act === 'play' ? -2 : -0.8));
  }
}

/** A new day: rested by the night; mood fades a little without attention. */
export function petsDay(state: GameState): void {
  for (const p of state.office.pets ?? []) {
    const def = petDef(p.id)!;
    p.energy = clamp(p.energy + 45);
    p.joy = clamp(p.joy - def.joyDecay + (state.empirians.length > 1 ? 1 : 0));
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
  const c = nearestPetCell(state.office, Math.floor(state.office.w / 2), Math.floor(state.office.d / 2), taken);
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

/** Called by name: it comes (the renderer brings it over) and is glad of it. */
export function callPet(state: GameState, id: string): string | null {
  const p = findPet(state, id);
  if (!p) return 'unknown_pet';
  p.calledAt = state.tick;
  p.joy = clamp(p.joy + 2);
  if (p.act === 'sleep') p.act = 'rest';
  return null;
}

/** Where it got to and what it is doing (from the renderer, so a save finds it there). */
export function petMoved(state: GameState, id: string, x: number, z: number, act: string): string | null {
  const p = findPet(state, id);
  if (!p) return 'unknown_pet';
  if (!Number.isInteger(x) || !Number.isInteger(z)) return 'bad_choice';
  if (!(['wander', 'explore', 'visit', 'play', 'rest', 'sleep', 'stretch'] as string[]).includes(act)) return 'bad_choice';
  const W = state.office.w;
  if (x < 0 || z < 0 || x >= W || z >= state.office.d || !petFloor(state.office)[x + z * W]) return 'pet_bad_cell';
  if ((state.office.pets ?? []).some((o) => o.id !== id && o.x === x && o.z === z)) return 'pet_bad_cell';
  p.x = x; p.z = z; p.act = act as Pet['act'];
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
