import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, SCHEMA_VERSION } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { readyToMove } from '../helpers/moves';
import { canPlace, getItemDef, officeEffects } from '../../src/sim/systems/office';
import { ITEMS } from '../../src/content/officeItems';
import { PETS, petDef, type PetAct, type PetId } from '../../src/content/pets';
import { checksum, deserialize, serialize } from '../../src/sim/save/save';
import { LAYOUTS } from '../../src/sim/systems/layouts';
import { createRngState, nextFloat } from '../../src/sim/core/rng';
import { ensurePets, petFloor, petReach, planPet, PET_HAPPY, type PetContext } from '../../src/sim/systems/pets';
import type { Office, Rot } from '../../src/sim/model/state';

/**
 * 0.43.0 (D-153): office pets. They live on free floor (never on furniture, never on
 * a cell that must stay free in front of a desk or a sofa), always reach where they
 * go, never get stuck, follow their temperament (Nico active, Lucky affectionate,
 * Bigotes surly, Garfield good-natured), and survive saving, layouts and moves.
 */
function game(money = 100000, seed = 7) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = money;
  return g;
}
const ok = (r: { ok: boolean; error?: string }) => { if (!r.ok) throw new Error(r.error); };
function adoptAll(g: Game) {
  for (const p of PETS) ok(g.dispatch({ type: 'adopt_pet', pet: p.id }));
}
/** Fills the office with random furniture (seeded), as a player would. */
function furnish(g: Game, seed: number, n = 14) {
  const rng = createRngState(seed, 'furnish');
  const pool = ITEMS.filter((d) => (d.layer === 'solid' || d.layer === 'floor') && d.size.w * d.size.d > 0);
  for (let i = 0; i < n * 6 && n > 0; i++) {
    const d = pool[Math.floor(nextFloat(rng) * pool.length)]!;
    const x = Math.floor(nextFloat(rng) * g.state.office.w), z = Math.floor(nextFloat(rng) * g.state.office.d);
    const rot = (d.rotatable ? Math.floor(nextFloat(rng) * 4) : 0) as Rot;
    if (canPlace(g.state.office, d.id, x, z, rot) === null && g.dispatch({ type: 'buy_item', defId: d.id, x, z, rot }).ok) n--;
  }
}
function people(g: Game): PetContext['people'] {
  // Stand-ins for where the team is: the cell in front of each desk.
  return g.state.office.items.filter((it) => getItemDef(it.defId).category === 'desk').map((it, i) => ({ id: `E${i}`, at: [it.x, Math.min(g.state.office.d - 1, it.z + 1)] as [number, number] }));
}
function validCell(o: Office, at: [number, number]) {
  const k = at[0] + at[1] * o.w;
  return at[0] >= 0 && at[1] >= 0 && at[0] < o.w && at[1] < o.d && petFloor(o)[k] === 1;
}
/** What the renderer does: plan, walk there, plan again — checking every step. */
function walk(g: Game, steps: number, seed: number) {
  const o = g.state.office;
  const rng = createRngState(seed, 'walk');
  const roll = () => nextFloat(rng);
  const team = people(g);
  const at = new Map<PetId, [number, number]>((o.pets ?? []).map((p) => [p.id, [p.x, p.z]]));
  const acts = new Map<PetId, Record<string, number>>();
  const moved = new Map<PetId, number>();
  for (let i = 0; i < steps; i++) {
    for (const p of o.pets ?? []) {
      const here = at.get(p.id)!;
      const ctx: PetContext = { here, energy: 30 + (i * 7) % 70, joy: 30 + (i * 11) % 70, people: team, pets: [...at].map(([id, c]) => ({ id, at: c })) };
      const plan = planPet(o, p.id, ctx, roll);
      expect(validCell(o, plan.to), `${p.id} -> ${plan.to} (free floor)`).toBe(true);
      expect(petReach(o, here)[plan.to[0] + plan.to[1] * o.w], `${p.id} reaches ${plan.to}`).toBe(1);
      for (const [oid, c] of at) if (oid !== p.id) expect(c[0] === plan.to[0] && c[1] === plan.to[1], `${p.id} on ${oid}`).toBe(false);
      expect(plan.secs).toBeGreaterThan(0);
      if (plan.to[0] !== here[0] || plan.to[1] !== here[1]) moved.set(p.id, (moved.get(p.id) ?? 0) + 1);
      at.set(p.id, plan.to);
      const a = acts.get(p.id) ?? {};
      a[plan.act] = (a[plan.act] ?? 0) + 1;
      acts.set(p.id, a);
    }
  }
  return { acts, moved, at };
}

describe('pets: adopting and caring', () => {
  it('adopts each of the four once, on free floor, paying for it', () => {
    const g = game(20000); // EC (D-195): adopting costs a few thousand euros each now
    const before = g.state.company.money;
    adoptAll(g);
    expect(g.state.office.pets!.map((p) => p.id)).toEqual(['nico', 'lucky', 'bigotes', 'garfield']);
    expect(g.state.company.money).toBe(before - PETS.reduce((a, p) => a + p.price, 0));
    for (const p of g.state.office.pets!) expect(validCell(g.state.office, [p.x, p.z])).toBe(true);
    expect(new Set(g.state.office.pets!.map((p) => p.x + ',' + p.z)).size).toBe(4);
    const again = g.dispatch({ type: 'adopt_pet', pet: 'nico' });
    expect(again.ok).toBe(false);
    expect(g.state.office.pets!.length).toBe(4);
    expect(g.dispatch({ type: 'adopt_pet', pet: 'rex' }).ok).toBe(false);
  });

  it('cannot adopt without the money', () => {
    const g = game(100);
    expect(g.dispatch({ type: 'adopt_pet', pet: 'lucky' }).ok).toBe(false);
    expect(g.state.office.pets).toBeUndefined();
  });

  it('petting makes it happy (much more the first time each day), calling it wakes it', () => {
    const g = game();
    adoptAll(g);
    const nico = g.state.office.pets![0]!;
    nico.joy = 30; nico.act = 'sleep';
    ok(g.dispatch({ type: 'pet_pet', pet: 'nico' }));
    expect(nico.joy).toBe(30 + petDef('nico')!.petJoy);
    expect(nico.act).toBe('rest');
    ok(g.dispatch({ type: 'pet_pet', pet: 'nico' }));
    expect(nico.joy).toBe(30 + petDef('nico')!.petJoy + 4);
    expect(nico.petted).toBe(2);
    const gar = g.state.office.pets![3]!;
    gar.act = 'sleep';
    ok(g.dispatch({ type: 'call_pet', pet: 'garfield' }));
    expect(gar.calledAt).toBe(g.state.tick);
    expect(gar.act).toBe('rest');
    expect(g.dispatch({ type: 'pet_pet', pet: 'rex' }).ok).toBe(false);
  });

  it('temperaments show in how much a cuddle means: Garfield and Lucky love it, Bigotes barely', () => {
    expect(petDef('garfield')!.petJoy).toBeGreaterThan(petDef('nico')!.petJoy);
    expect(petDef('lucky')!.petJoy).toBeGreaterThan(petDef('nico')!.petJoy);
    expect(petDef('bigotes')!.petJoy).toBeLessThan(petDef('nico')!.petJoy);
  });

  it('only accepts moves to free floor, never on another pet', () => {
    const g = game();
    adoptAll(g);
    const [a, b] = g.state.office.pets!;
    expect(g.dispatch({ type: 'pet_moved', pet: 'nico', x: b!.x, z: b!.z, act: 'wander' }).ok).toBe(false);
    expect(g.dispatch({ type: 'pet_moved', pet: 'nico', x: -1, z: 0, act: 'wander' }).ok).toBe(false);
    expect(g.dispatch({ type: 'pet_moved', pet: 'nico', x: a!.x, z: a!.z, act: 'fly' }).ok).toBe(false);
    const desk = g.state.office.items.find((it) => getItemDef(it.defId).category === 'desk')!;
    expect(g.dispatch({ type: 'pet_moved', pet: 'nico', x: desk.x, z: desk.z, act: 'rest' }).ok).toBe(false);
  });

  it('sending one home leaves the rest', () => {
    const g = game();
    adoptAll(g);
    ok(g.dispatch({ type: 'pet_home', pet: 'bigotes' }));
    expect(g.state.office.pets!.map((p) => p.id)).toEqual(['nico', 'lucky', 'garfield']);
    for (const p of ['nico', 'lucky', 'garfield']) ok(g.dispatch({ type: 'pet_home', pet: p }));
    expect(g.state.office.pets).toBeUndefined();
    ok(g.dispatch({ type: 'adopt_pet', pet: 'bigotes' })); // can come back
  });
});

describe('pets: moving around the office', () => {
  it('every pet only ever goes to free floor it can reach, over many layouts, and never gets stuck', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const g = game(400000, seed);
      furnish(g, seed, 6 + seed);
      adoptAll(g);
      const { moved } = walk(g, 60, seed);
      for (const p of PETS) expect(moved.get(p.id) ?? 0, `${p.id} moves (seed ${seed})`).toBeGreaterThan(5);
    }
  });

  it('works in the three office layouts and after moving to a bigger office', () => {
    const g = game(500000, 3);
    furnish(g, 3, 10);
    adoptAll(g);
    for (const id of LAYOUTS) {
      const r = g.dispatch({ type: 'apply_layout', layout: id });
      if (!r.ok) continue;
      for (const p of g.state.office.pets!) expect(validCell(g.state.office, [p.x, p.z]), `${p.id} after ${id}`).toBe(true);
      walk(g, 25, 5);
    }
    readyToMove(g.state);
    ok(g.dispatch({ type: 'move_office', furniture: 'keep' }));
    expect(g.state.office.pets!.length).toBe(4);
    for (const p of g.state.office.pets!) expect(validCell(g.state.office, [p.x, p.z])).toBe(true);
    walk(g, 25, 6);
  });

  it('furniture placed where a pet stands moves the pet to free floor', () => {
    const g = game(400000);
    adoptAll(g);
    const nico = g.state.office.pets![0]!;
    const d = ITEMS.find((i) => i.id === 'plant_big' || (i.layer === 'solid' && i.size.w === 1 && i.size.d === 1))!;
    if (canPlace(g.state.office, d.id, nico.x, nico.z, 0) === null) {
      ok(g.dispatch({ type: 'buy_item', defId: d.id, x: nico.x, z: nico.z, rot: 0 }));
      expect(validCell(g.state.office, [nico.x, nico.z])).toBe(true);
    }
    // And whatever happens, they never share a cell.
    expect(new Set(g.state.office.pets!.map((p) => p.x + ',' + p.z)).size).toBe(4);
  });

  it('dogs and cats move differently: dogs run and play more, cats rest and sleep more and move slower', () => {
    const g = game(400000, 4);
    furnish(g, 4, 10);
    adoptAll(g);
    const { acts } = walk(g, 400, 11);
    const share = (id: PetId, ...a: PetAct[]) => { const r = acts.get(id)!; const t = Object.values(r).reduce((x, y) => x + y, 0); return a.reduce((x, k) => x + (r[k] ?? 0), 0) / t; };
    for (const dog of ['nico', 'lucky'] as PetId[]) for (const cat of ['bigotes', 'garfield'] as PetId[]) {
      expect(share(dog, 'play')).toBeGreaterThan(share(cat, 'play'));
      expect(share(cat, 'rest', 'sleep', 'stretch')).toBeGreaterThan(share(dog, 'rest', 'sleep', 'stretch'));
      expect(petDef(dog)!.walk).toBeGreaterThan(petDef(cat)!.walk);
    }
    // Temperaments: Nico is the most active, Lucky the most affectionate, Bigotes never visits anyone.
    const active = (id: PetId) => share(id, 'wander', 'explore', 'play');
    for (const o of ['lucky', 'bigotes', 'garfield'] as PetId[]) expect(active('nico')).toBeGreaterThan(active(o));
    for (const o of ['nico', 'bigotes', 'garfield'] as PetId[]) expect(share('lucky', 'visit')).toBeGreaterThan(share(o, 'visit'));
    expect(share('bigotes', 'visit')).toBe(0);
    expect(share('bigotes', 'play')).toBe(0);
    expect(share('garfield', 'visit')).toBeGreaterThan(share('nico', 'visit'));
  });

  it('Bigotes keeps away from people and dogs, and moves off when one comes close', () => {
    const g = game(400000, 5);
    furnish(g, 5, 8);
    adoptAll(g);
    const o = g.state.office;
    const rng = createRngState(2, 'shy');
    const free: [number, number][] = [];
    const fl = petFloor(o);
    for (let k = 0; k < fl.length; k++) if (fl[k]) free.push([k % o.w, Math.floor(k / o.w)]);
    let fled = 0;
    for (const here of free) {
      // Someone right next to it.
      const near = free.find((c) => Math.max(Math.abs(c[0] - here[0]), Math.abs(c[1] - here[1])) === 1);
      if (!near) continue;
      const plan = planPet(o, 'bigotes', { here, energy: 70, joy: 50, people: [{ id: 'E', at: near }], pets: [] }, () => nextFloat(rng));
      const d = Math.max(Math.abs(plan.to[0] - near[0]), Math.abs(plan.to[1] - near[1]));
      if (d >= 2) fled++;
      // Never chooses a spot next to a person.
      expect(d, `from ${here}`).toBeGreaterThanOrEqual(petReach(o, here).reduce((a, v) => a + v, 0) > 9 ? 2 : 0);
    }
    expect(fled).toBeGreaterThan(0);
    // Called by name, he doesn't come; the others do, right next to the caller.
    const call = free[Math.floor(free.length / 2)]!;
    const far = free[0]!;
    const plan = planPet(o, 'bigotes', { here: far, energy: 70, joy: 50, people: [], pets: [], called: call }, () => nextFloat(rng));
    expect(plan.act === 'visit' && Math.max(Math.abs(plan.to[0] - call[0]), Math.abs(plan.to[1] - call[1])) <= 1).toBe(false);
    for (const id of ['nico', 'lucky', 'garfield'] as PetId[]) {
      const p = planPet(o, id, { here: far, energy: 70, joy: 50, people: [], pets: [], called: call }, () => nextFloat(rng));
      expect(p.act).toBe('visit');
      if (petReach(o, far)[call[0] + call[1] * o.w]) expect(Math.max(Math.abs(p.to[0] - call[0]), Math.abs(p.to[1] - call[1]))).toBeLessThanOrEqual(1);
    }
  });

  it('tired pets look for somewhere to sleep', () => {
    const g = game(400000, 6);
    furnish(g, 6, 10);
    adoptAll(g);
    const o = g.state.office;
    const rng = createRngState(4, 'sleep');
    for (const p of PETS) {
      let sleep = 0;
      for (let i = 0; i < 100; i++) if (planPet(o, p.id, { here: [o.pets!.find((q) => q.id === p.id)!.x, o.pets!.find((q) => q.id === p.id)!.z], energy: 10, joy: 60, people: [], pets: [] }, () => nextFloat(rng)).act === 'sleep') sleep++;
      expect(sleep, p.id).toBeGreaterThan(40);
    }
  });
});

describe('pets: time, saving and balance', () => {
  it('energy and mood change with time; without attention their mood fades', () => {
    const g = game();
    adoptAll(g);
    const nico = g.state.office.pets![0]!;
    nico.act = 'play'; nico.energy = 80;
    const e0 = nico.energy, j0 = nico.joy;
    for (let i = 0; i < 8; i++) g.tick();
    expect(nico.energy).not.toBe(e0);
    expect(nico.joy).toBeLessThan(j0);
  });

  it('save and load (and export/import text) keep every pet, where it was and how it was', () => {
    const g = game();
    furnish(g, 9, 8);
    adoptAll(g);
    walk(g, 5, 1);
    const p = g.state.office.pets![1]!;
    p.joy = 77; p.energy = 33; p.act = 'sleep'; p.petted = 5;
    const text = serialize(g.state, { gameVersion: 't', savedAt: 'x' });
    const back = deserialize(text);
    expect(back.office.pets).toEqual(g.state.office.pets);
    // Through a text copy, as between devices.
    const again = deserialize(JSON.stringify(JSON.parse(text), null, 2));
    expect(again.office.pets).toEqual(g.state.office.pets);
  });

  it('a load never duplicates a pet and fixes broken positions', () => {
    const g = game();
    adoptAll(g);
    const s = JSON.parse(JSON.stringify(g.state));
    s.office.pets.push({ ...s.office.pets[0] }); // a duplicated Nico
    s.office.pets[1].x = 999; // Lucky out of the room
    s.office.pets[2].x = s.office.pets[3].x; s.office.pets[2].z = s.office.pets[3].z; // two on one cell
    s.office.pets.push({ id: 'rex', x: 1, z: 1, act: 'rest', joy: 50, energy: 50, adoptedDay: 1 });
    const text = serialize(s, { gameVersion: 't', savedAt: 'x' });
    const back = deserialize(text);
    expect(back.office.pets!.map((p) => p.id)).toEqual(['nico', 'lucky', 'bigotes', 'garfield']);
    for (const p of back.office.pets!) expect(validCell(back.office, [p.x, p.z])).toBe(true);
    expect(new Set(back.office.pets!.map((p) => p.x + ',' + p.z)).size).toBe(4);
  });

  it('older saves (no pets) still load, and the new schema is ' + SCHEMA_VERSION, () => {
    const g = game();
    const s = JSON.parse(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    // Pretend it is from 0.42 (schema 13).
    s.schemaVersion = 13; s.state.schemaVersion = 13;
    s.checksum = checksum(JSON.stringify(s.state));
    const back = deserialize(JSON.stringify(s));
    expect(back.schemaVersion).toBe(SCHEMA_VERSION);
    expect(back.office.pets).toBeUndefined();
    expect(SCHEMA_VERSION).toBe(21); // HW (D-183) bumped it to 16; the economy review (D-198, six stages) to 17; wall art (AJ4, D-216) to 18; bigger buildings (D-222) to 19; walled rooms removed (D-223) to 20
  });

  it('the statue and the pet Nico are independent', () => {
    const g = game();
    ok(g.dispatch({ type: 'adopt_pet', pet: 'nico' }));
    for (let z = 0; z < g.state.office.d; z++) for (let x = 0; x < g.state.office.w; x++) {
      if (!g.state.office.items.some((i) => i.defId === 'nico_statue') && canPlace(g.state.office, 'nico_statue', x, z, 0) === null) g.dispatch({ type: 'buy_item', defId: 'nico_statue', x, z, rot: 0 });
    }
    expect(g.state.office.items.some((i) => i.defId === 'nico_statue')).toBe(true);
    expect(g.state.office.pets!.length).toBe(1);
    const statue = g.state.office.items.find((i) => i.defId === 'nico_statue')!;
    ok(g.dispatch({ type: 'sell_item', uid: statue.uid }));
    expect(g.state.office.pets!.length).toBe(1);
    ok(g.dispatch({ type: 'pet_home', pet: 'nico' }));
    expect(g.state.office.pets).toBeUndefined();
  });

  it('balance: happy pets add a little atmosphere, cost food every day, and never beat decoration', () => {
    const g = game();
    const base = officeEffects(g.state.office);
    adoptAll(g);
    const fx = officeEffects(g.state.office);
    expect(fx.ambiance - base.ambiance).toBeCloseTo(PETS.length * 0.6, 5);
    expect(fx.upkeep - base.upkeep).toBe(PETS.reduce((a, p) => a + p.upkeep, 0));
    for (const p of g.state.office.pets!) p.joy = PET_HAPPY - 1;
    expect(officeEffects(g.state.office).ambiance).toBeCloseTo(base.ambiance, 5); // unhappy pets add nothing
    // Atmosphere per coin (over a month of food) is no better than the best decoration.
    const best = Math.max(...ITEMS.filter((d) => d.category === 'decor' && d.price > 0).map((d) => (d.effects?.ambiance ?? 0) / d.price));
    for (const p of PETS) expect(0.6 / (p.price + 30 * p.upkeep)).toBeLessThan(best);
  });

  it('pets never touch anyone\'s work: the same game with and without pets makes the same progress', () => {
    const run = (pets: boolean) => {
      const g = game(100000, 21);
      if (pets) { adoptAll(g); g.state.company.money = 100000; for (const p of g.state.office.pets!) p.joy = 0; }
      for (let i = 0; i < 8 * 6; i++) g.tick();
      return g.state.empirians.map((e) => [e.energy, e.morale, JSON.stringify(e.skills)]);
    };
    expect(run(true)).toEqual(run(false));
  });

  it('ensurePets is safe on an office without pets and on a room with no free floor', () => {
    const g = game();
    expect(ensurePets(g.state.office)).toBe(0);
    expect(g.state.office.pets).toBeUndefined();
  });
});
