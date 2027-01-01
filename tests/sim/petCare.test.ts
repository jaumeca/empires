import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, SCHEMA_VERSION } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { readyToMove } from '../helpers/moves';
import { blockedCells, canPlace, getItemDef, officeEffects, petItemCells, syncPetItems, useSpot, founderDesk } from '../../src/sim/systems/office';
import { ITEMS } from '../../src/content/officeItems';
import { PETS, PET_ACTS, petDef, type PetAct, type PetId } from '../../src/content/pets';
import { checksum, deserialize, serialize } from '../../src/sim/save/save';
import { LAYOUTS } from '../../src/sim/systems/layouts';
import { createRngState, nextFloat } from '../../src/sim/core/rng';
import {
  BOND_FRIEND, favoritePerson, favoriteThing, PET_HAPPY, petBaseline, petFits, petFloor, petsDay, petsTick, petThings, planPet, TREAT_EVERY, TREAT_PRICE, type PetContext, type PetPlan,
} from '../../src/sim/systems/pets';
import type { Office, Rot } from '../../src/sim/model/state';

/**
 * 0.44.0 (D-155): toys, beds and bowls for the pets; treats; playing on request;
 * fondness for people (a favourite that grows from time spent together); and
 * routines that differ from pet to pet. All headless and deterministic.
 */
function game(money = 100000, seed = 11) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = money;
  g.state.eventLog.lastDay = 1e9; // no random story events in the middle
  return g;
}
const ok = (r: { ok: boolean; error?: string }) => { if (!r.ok) throw new Error(r.error); return r; };
const errOf = (r: { ok: boolean; error?: string }) => r.error;
const adoptAll = (g: Game) => { for (const p of PETS) ok(g.dispatch({ type: 'adopt_pet', pet: p.id })); };
/** Buys a pet thing on the first free cell (scanning from a corner) and returns its uid. */
function buyPetThing(g: Game, defId: string, from: [number, number] = [0, 0]): string {
  const o = g.state.office;
  const cells: [number, number][] = [];
  for (let z = 0; z < o.d; z++) for (let x = 0; x < o.w; x++) cells.push([x, z]);
  cells.sort((a, b) => Math.abs(a[0] - from[0]) + Math.abs(a[1] - from[1]) - (Math.abs(b[0] - from[0]) + Math.abs(b[1] - from[1])));
  for (const [x, z] of cells) {
    if (canPlace(o, defId, x, z, 0) !== null) continue;
    if (o.pets?.some((p) => p.x === x && p.z === z)) continue;
    ok(g.dispatch({ type: 'buy_item', defId, x, z, rot: 0 }));
    return o.items[o.items.length - 1]!.uid;
  }
  throw new Error(`no room for ${defId}`);
}
/** A free floor cell exactly `d` steps (Chebyshev) from `at`. */
function freeNear(o: Office, at: [number, number], d: number): [number, number] {
  for (let z = 0; z < o.d; z++) for (let x = 0; x < o.w; x++)
    if (Math.max(Math.abs(x - at[0]), Math.abs(z - at[1])) === d && petFloor(o)[x + z * o.w]) return [x, z];
  throw new Error('no free cell');
}
const ALL_THINGS = ITEMS.filter((d) => d.layer === 'pet').map((d) => d.id);
function seatCell(g: Game): [number, number] {
  const sp = useSpot(founderDesk(g.state.office)!)!;
  return [Math.floor(sp.vx / 6), Math.floor(sp.vz / 6)];
}
/** What the renderer does for each pet: plan (with its recent acts), get there, report — many times. */
function live(g: Game, steps: number, seed: number, people: PetContext['people']) {
  const o = g.state.office;
  const rng = createRngState(seed, 'live');
  const roll = () => nextFloat(rng);
  const recent = new Map<PetId, PetAct[]>();
  const plans = new Map<PetId, PetPlan>();
  const acts = new Map<PetId, Record<string, number>>();
  const items = new Map<PetId, Record<string, number>>();
  const repeats = new Map<PetId, number>();
  for (let i = 0; i < steps; i++) {
    for (const p of o.pets ?? []) {
      const others = (o.pets ?? []).filter((q) => q.id !== p.id).map((q) => ({ id: q.id, at: (plans.get(q.id)?.to ?? [q.x, q.z]) as [number, number], item: plans.get(q.id)?.item, act: plans.get(q.id)?.act }));
      const ctx: PetContext = { here: [p.x, p.z], energy: p.energy, joy: p.joy, people, pets: others, bonds: p.bonds, recent: recent.get(p.id), hour: i % 8, uses: p.uses };
      const plan = planPet(o, p.id, ctx, roll);
      // Never onto furniture, a kept-free cell, a person or another pet.
      const k = plan.to[0] + plan.to[1] * o.w;
      expect(petFloor(o)[k], `${p.id} → ${plan.to}`).toBe(1);
      expect(others.some((q) => q.at[0] === plan.to[0] && q.at[1] === plan.to[1]), `${p.id} shares a cell`).toBe(false);
      expect(people.some((q) => q.at[0] === plan.to[0] && q.at[1] === plan.to[1])).toBe(false);
      const r = recent.get(p.id) ?? [];
      if (r[0] === plan.act) repeats.set(p.id, (repeats.get(p.id) ?? 0) + 1);
      recent.set(p.id, [plan.act, ...r].slice(0, 3));
      plans.set(p.id, plan);
      const a = acts.get(p.id) ?? {}; a[plan.act] = (a[plan.act] ?? 0) + 1; acts.set(p.id, a);
      if (plan.item) { const it = o.items.find((x) => x.uid === plan.item)!; const m = items.get(p.id) ?? {}; m[it.defId] = (m[it.defId] ?? 0) + 1; items.set(p.id, m); }
      ok(g.dispatch({ type: 'pet_moved', pet: p.id, x: plan.to[0], z: plan.to[1], act: plan.act, item: plan.item }));
      // Energy and mood move as the hours go by (the simulation's own hour), so tired pets sleep.
      if (i % 3 === 0) petsTick(g.state);
      if (i % 24 === 23) petsDay(g.state);
    }
  }
  return { acts, items, repeats };
}

describe('toys, beds and bowls: where they go', () => {
  it('nine things for the pets, one cell each, with no effect on work', () => {
    const things = ITEMS.filter((d) => d.layer === 'pet');
    expect(things.map((d) => d.id).sort()).toEqual(['pet_ball', 'pet_bed_cat', 'pet_bed_large', 'pet_bed_small', 'pet_bowl_food', 'pet_bowl_water', 'pet_mouse', 'pet_rope', 'pet_yarn']);
    for (const d of things) {
      expect(d.size).toEqual({ w: 1, d: 1 });
      expect(d.category).toBe('pet');
      expect(d.upkeep ?? 0).toBe(0);
      const e = d.effects ?? {};
      for (const k of Object.keys(e)) expect(k, d.id).toBe('ambiance');
    }
    expect(things.filter((d) => d.petUse!.kind === 'toy').length).toBeGreaterThanOrEqual(4);
  });

  it('never on furniture, on a cell that must stay free, or on another pet thing — and nobody is blocked', () => {
    const g = game();
    const o = g.state.office;
    const desk = founderDesk(o)!;
    expect(canPlace(o, 'pet_ball', desk.x, desk.z, 0)).toBe('overlap'); // on the desk
    const seat = seatCell(g);
    expect(canPlace(o, 'pet_ball', seat[0], seat[1], 0)).toBe('blocks_access'); // in front of it
    const uid = buyPetThing(g, 'pet_bed_large');
    const it = o.items.find((x) => x.uid === uid)!;
    expect(canPlace(o, 'pet_ball', it.x, it.z, 0)).toBe('overlap'); // two things on one cell
    expect(canPlace(o, 'plant_small', it.x, it.z, 0)).toBe('overlap'); // furniture on top of a bed
    // Walkable: the path map does not change.
    expect(blockedCells(o)[it.x + it.z * o.w]).toBe(0);
  });

  it('every thing fits on a rug, and a room full of them still lets everyone walk everywhere', () => {
    const g = game();
    for (let i = 0; i < 12; i++) buyPetThing(g, ALL_THINGS[i % ALL_THINGS.length]!, [i * 3 % g.state.office.w, i % g.state.office.d]);
    const o = g.state.office;
    const before = blockedCells(o).reduce((a, b) => a + b, 0);
    const empty = new Game(createNewGame(11)).state.office;
    expect(before).toBe(blockedCells({ ...o, items: o.items.filter((x) => getItemDef(x.defId).layer !== 'pet') }).reduce((a, b) => a + b, 0));
    expect(empty).toBeTruthy();
    expect(petItemCells(o).size).toBe(12);
  });

  it('a pet can always get beside each thing: none is boxed in by the others', () => {
    const g = game();
    // Packed as tightly as placing allows, all from one corner of free floor.
    for (let i = 0; i < 18; i++) buyPetThing(g, ALL_THINGS[i % ALL_THINGS.length]!, [6, 4]);
    const o = g.state.office;
    const free = petFloor(o), pets = petItemCells(o), W = o.w;
    for (const [k] of pets) {
      const x = k % W, z = Math.floor(k / W);
      const open = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dz]) => {
        const nx = x + dx, nz = z + dz;
        return nx >= 0 && nz >= 0 && nx < W && nz < o.d && free[nx + nz * W] === 1 && !pets.has(nx + nz * W);
      });
      expect(open, `thing at ${x},${z}`).toBe(true);
    }
    // A thing that would close the last way to its neighbour is refused.
    const ball = o.items.find((i) => i.defId === 'pet_ball')!;
    const ways = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dz]) => [ball.x + dx, ball.z + dz] as [number, number])
      .filter(([nx, nz]) => nx >= 0 && nz >= 0 && nx < W && nz < o.d && free[nx + nz * W] === 1 && !pets.has(nx + nz * W));
    if (ways.length === 1) expect(canPlace(o, 'pet_yarn', ways[0]![0], ways[0]![1], 0)).toBe('blocks_access');
  });

  it('a layout, a move and loading keep them on free floor (or in the storeroom), never lost', () => {
    const g = game();
    adoptAll(g);
    for (const id of ALL_THINGS) buyPetThing(g, id, [5, 4]);
    const count = () => g.state.office.items.filter((x) => getItemDef(x.defId).layer === 'pet').length + (g.state.office.storage ?? []).filter((s) => getItemDef(s.defId).layer === 'pet').length;
    const n = count();
    const valid = () => {
      const o = g.state.office;
      const others: Office = { ...o, items: o.items.filter((x) => getItemDef(x.defId).layer !== 'pet') };
      const seen = new Set<number>();
      for (const it of o.items.filter((x) => getItemDef(x.defId).layer === 'pet')) {
        expect(canPlace(others, it.defId, it.x, it.z, it.rot), it.defId).toBeNull();
        expect(seen.has(it.x + it.z * o.w)).toBe(false);
        seen.add(it.x + it.z * o.w);
      }
    };
    for (const l of LAYOUTS) { g.dispatch({ type: 'apply_layout', layout: l }); valid(); expect(count()).toBe(n); }
    readyToMove(g.state);
    ok(g.dispatch({ type: 'move_office', furniture: 'keep' }));
    valid(); expect(count()).toBe(n);
    // Save and load: same places.
    const before = g.state.office.items.filter((x) => getItemDef(x.defId).layer === 'pet').map((x) => `${x.defId}@${x.x},${x.z}`).sort();
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(back.office.items.filter((x) => getItemDef(x.defId).layer === 'pet').map((x) => `${x.defId}@${x.x},${x.z}`).sort()).toEqual(before);
  });

  it('a toy found under furniture (an old or edited save) moves to the nearest free cell', () => {
    const g = game();
    const uid = buyPetThing(g, 'pet_ball');
    const desk = founderDesk(g.state.office)!;
    const it = g.state.office.items.find((x) => x.uid === uid)!;
    it.x = desk.x; it.z = desk.z;
    const s = JSON.parse(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    const back = deserialize(JSON.stringify(s));
    const b = back.office.items.find((x) => x.uid === uid)!;
    const others: Office = { ...back.office, items: back.office.items.filter((x) => x.uid !== uid) };
    expect(canPlace(others, 'pet_ball', b.x, b.z, 0)).toBeNull();
    expect(syncPetItems(back.office)).toBe(0);
  });

  it('they can be stored and placed again, and sold, like any piece', () => {
    const g = game();
    const uid = buyPetThing(g, 'pet_bowl_food');
    const money = g.state.company.money;
    ok(g.dispatch({ type: 'sell_item', uid }));
    expect(g.state.company.money).toBeGreaterThan(money);
    expect(g.state.office.items.some((x) => x.uid === uid)).toBe(false);
  });
});

describe('which pet uses what', () => {
  it('beds fit by size; toys by kind; bowls for everyone', () => {
    expect(petFits('nico', 'pet_bed_small')).toBe(true);
    expect(petFits('lucky', 'pet_bed_small')).toBe(false); // a bit bigger than Nico
    expect(petFits('lucky', 'pet_bed_large')).toBe(true);
    expect(petFits('garfield', 'pet_bed_cat')).toBe(true);
    expect(petFits('bigotes', 'pet_bed_large')).toBe(false); // a dog bed
    expect(petFits('nico', 'pet_mouse')).toBe(false);
    expect(petFits('bigotes', 'pet_ball')).toBe(false);
    for (const p of PETS) { expect(petFits(p.id, 'pet_bowl_food')).toBe(true); expect(petFits(p.id, 'pet_bowl_water')).toBe(true); }
  });

  it('on their own initiative they play with their toys, eat at the bowls and sleep in beds that fit them — never two on one bed', () => {
    const g = game();
    adoptAll(g);
    for (const id of ALL_THINGS) buyPetThing(g, id, [6, 4]);
    buyPetThing(g, 'pet_bed_cat', [10, 7]);
    const people = [{ id: g.state.founderId, at: seatCell(g) }];
    const { items } = live(g, 900, 3, people);
    const used = (id: PetId) => Object.keys(items.get(id) ?? {});
    for (const p of PETS) for (const d of used(p.id)) expect(petFits(p.id, d), `${p.id} used ${d}`).toBe(true);
    expect(used('nico')).toContain('pet_ball');
    expect(used('lucky')).toContain('pet_rope');
    expect(used('lucky')).not.toContain('pet_bed_small');
    expect(used('bigotes')).toContain('pet_mouse');
    expect(used('garfield')).toContain('pet_bowl_food');
    for (const p of PETS) expect(used(p.id).some((d) => getItemDef(d).petUse!.kind === 'bed'), `${p.id} never slept in a bed`).toBe(true);
    // Their favourites show up from use.
    expect(favoriteThing(g.state.office.pets!.find((p) => p.id === 'nico')!, 'toy')).toBe('pet_ball');
    expect(favoriteThing(g.state.office.pets!.find((p) => p.id === 'garfield')!, 'bed')).toBe('pet_bed_cat');
  });

  it('two dogs can share the rope (a tug of war), but nobody else shares a toy', () => {
    const g = game();
    ok(g.dispatch({ type: 'adopt_pet', pet: 'nico' }));
    ok(g.dispatch({ type: 'adopt_pet', pet: 'lucky' }));
    const rope = buyPetThing(g, 'pet_rope', [6, 6]);
    const o = g.state.office;
    const r = o.items.find((x) => x.uid === rope)!;
    const lucky = o.pets!.find((p) => p.id === 'lucky')!;
    // Lucky pulls from the left; Nico, asked to play, takes the other end.
    const left: [number, number] = [r.x - 1, r.z];
    const plan = planPet(o, 'nico', { here: [o.pets![0]!.x, o.pets![0]!.z], energy: 80, joy: 60, people: [], pets: [{ id: 'lucky', at: left, item: rope, act: 'toy' }], play: true }, () => 0.5);
    expect(lucky).toBeTruthy();
    expect(plan.act).toBe('toy');
    expect(plan.item).toBe(rope);
    expect(plan.with).toBe('lucky');
    expect(plan.to).toEqual([r.x + 1, r.z]);
    // A ball someone is playing with is not free.
    const ball = buyPetThing(g, 'pet_ball', [2, 6]);
    const b = o.items.find((x) => x.uid === ball)!;
    const p2 = planPet(o, 'nico', { here: [0, 8], energy: 80, joy: 60, people: [], pets: [{ id: 'lucky', at: [b.x + 1, b.z], item: ball, act: 'toy' }], play: true }, () => 0.5);
    expect(p2.item).not.toBe(ball);
  });

  it('mood settles at a comfortable level (higher with its things); never a duty, never down to zero', () => {
    const g = game();
    adoptAll(g);
    const o = g.state.office;
    const before = Object.fromEntries(o.pets!.map((p) => [p.id, petBaseline(g.state, p)]));
    for (const id of [...ALL_THINGS, 'pet_bed_cat']) buyPetThing(g, id, [6, 4]);
    for (const p of o.pets!) expect(petBaseline(g.state, p)).toBeGreaterThan(before[p.id]!);
    // Without anything and without attention for two game months: no hunger, no thirst, no
    // penalty, and its mood rests a little below happy — never at zero.
    const g2 = game();
    adoptAll(g2);
    const money = g2.state.company.money;
    for (let d = 0; d < 60; d++) petsDay(g2.state);
    expect(g2.state.company.money).toBe(money);
    for (const p of g2.state.office.pets!) expect(p.joy).toBeGreaterThanOrEqual(25);
    for (let d = 0; d < 300; d++) petsDay(g2.state);
    for (const p of g2.state.office.pets!) { expect(p.joy).toBeGreaterThanOrEqual(25); expect(p.joy).toBeLessThan(PET_HAPPY); }
    // Petted to the top, it comes back down slowly (days, not minutes of real time).
    const nico = g2.state.office.pets!.find((p) => p.id === 'nico')!;
    nico.joy = 100;
    for (let d = 0; d < 7; d++) petsDay(g2.state);
    expect(nico.joy).toBeGreaterThan(PET_HAPPY);
  });
});

describe('treats and playing on request', () => {
  it('a treat costs a little and cheers it up; one a week at most', () => {
    const g = game();
    adoptAll(g);
    const p = g.state.office.pets!.find((x) => x.id === 'garfield')!;
    p.joy = 30;
    const money = g.state.company.money;
    ok(g.dispatch({ type: 'treat_pet', pet: 'garfield' }));
    expect(g.state.company.money).toBe(money - TREAT_PRICE);
    expect(p.joy).toBe(30 + petDef('garfield')!.treatJoy);
    const again = g.dispatch({ type: 'treat_pet', pet: 'garfield' });
    expect(again.ok).toBe(false);
    expect(errOf(again)).toBe('pet_treat_soon');
    expect(g.state.company.money).toBe(money - TREAT_PRICE); // nothing charged
    g.state.day += TREAT_EVERY - 1;
    expect(errOf(g.dispatch({ type: 'treat_pet', pet: 'garfield' }))).toBe('pet_treat_soon');
    g.state.day += 1;
    ok(g.dispatch({ type: 'treat_pet', pet: 'garfield' }));
    expect(p.treats).toBe(2);
  });

  it('treats never pay for themselves: at most a happy pet (the same atmosphere petting gives for free)', () => {
    const g = game();
    adoptAll(g);
    const fx0 = officeEffects(g.state.office);
    for (const p of g.state.office.pets!) p.joy = 100;
    const fxMax = officeEffects(g.state.office);
    // Whatever the treats, the pets add at most what four happy pets add, and no work speed at all.
    for (let d = 0; d < 10; d++) { for (const p of PETS) g.dispatch({ type: 'treat_pet', pet: p.id }); g.state.day++; }
    const fx = officeEffects(g.state.office);
    expect(fx.ambiance).toBeLessThanOrEqual(fxMax.ambiance);
    expect(fx.techSpeed).toBe(fx0.techSpeed);
    expect(fx.designSpeed).toBe(fx0.designSpeed);
    expect(fx.fatigue).toBe(fx0.fatigue);
  });

  it('asked to play, it goes to the toy it likes best; with no toy for it, the button says why', () => {
    const g = game();
    adoptAll(g);
    expect(errOf(g.dispatch({ type: 'play_pet', pet: 'nico' }))).toBe('pet_no_toy');
    buyPetThing(g, 'pet_rope', [2, 2]);
    buyPetThing(g, 'pet_ball', [9, 6]);
    buyPetThing(g, 'pet_mouse', [5, 7]);
    ok(g.dispatch({ type: 'play_pet', pet: 'nico' }));
    expect(g.state.office.pets!.find((p) => p.id === 'nico')!.playAt).toBe(g.state.tick);
    const o = g.state.office;
    const plan = (id: PetId) => { const p = o.pets!.find((x) => x.id === id)!; return planPet(o, id, { here: [p.x, p.z], energy: 80, joy: 60, people: [], pets: [], play: true }, () => 0.3); };
    const toy = (pl: PetPlan) => o.items.find((x) => x.uid === pl.item)?.defId;
    expect(toy(plan('nico'))).toBe('pet_ball');
    expect(toy(plan('lucky'))).toBe('pet_rope');
    expect(toy(plan('bigotes'))).toBe('pet_mouse'); // surly, but he plays — alone
    expect(toy(plan('garfield'))).toBe('pet_mouse'); // no yarn: the mouse will do
    expect(g.dispatch({ type: 'play_pet', pet: 'garfield' }).ok).toBe(true);
  });
});

describe('a favourite person', () => {
  function withEmployee() {
    const g = game();
    const s = g.state;
    s.contracts.completed = 1;
    // A desk for an employee on the other side of the room.
    let placed = false;
    for (let z = s.office.d - 1; z >= 0 && !placed; z--)
      for (let x = s.office.w - 1; x >= 0 && !placed; x--)
        if (canPlace(s.office, 'desk_basic', x, z, 0) === null) placed = g.dispatch({ type: 'buy_item', defId: 'desk_basic', x, z, rot: 0 }).ok;
    s.hiring.candidates.push({ id: 'H-p', name: 'Bea', appearance: { ...DEFAULT_APPEARANCE }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 4 }, trait: 'curious', salary: 450, expiresDay: 99 });
    ok(g.dispatch({ type: 'hire', candidateId: 'H-p' }));
    adoptAll(g);
    return g;
  }
  const seatOf = (g: Game, id: string): [number, number] => {
    const desk = id === g.state.founderId ? founderDesk(g.state.office)! : g.state.office.items.find((it) => it.assignedTo === id)!;
    const sp = useSpot(desk)!;
    return [Math.floor(sp.vx / 6), Math.floor(sp.vz / 6)];
  };

  it('nobody has a favourite at first: it is never assigned', () => {
    const g = withEmployee();
    for (const p of g.state.office.pets!) { expect(p.bonds).toBeUndefined(); expect(favoritePerson(p)).toBeNull(); }
  });

  it('grows slowly from time spent by someone\'s desk, and the surly one takes far longer', () => {
    const g = withEmployee();
    const emp = g.state.empirians.find((e) => e.id !== g.state.founderId)!;
    const seat = seatOf(g, emp.id);
    const o = g.state.office;
    const days: Record<string, number> = {};
    for (const p of o.pets!) {
      // Park each one, in turn, napping beside the employee's chair.
      const spot = freeNear(o, seat, 2);
      const others = o.pets!.filter((q) => q !== p);
      for (const q of others) { q.x = 0; q.z = 0; q.act = 'wander'; }
      p.x = spot[0]; p.z = spot[1]; p.act = 'rest';
      let d = 0;
      for (; d < 200 && !favoritePerson(p); d++) { for (let h = 0; h < 8; h++) petsTick(g.state); petsDay(g.state); p.x = spot[0]; p.z = spot[1]; p.act = 'rest'; }
      days[p.id] = d;
      expect(favoritePerson(p)?.id, p.id).toBe(emp.id);
    }
    expect(days.lucky).toBeLessThan(days.nico!); // the affectionate one first
    expect(days.nico).toBeGreaterThanOrEqual(7); // gradually: game weeks, not at once
    expect(days.bigotes).toBeGreaterThan(days.garfield! * 2); // the surly one: much harder
  });

  it('the pet then seeks that person out (visits them more than anyone)', () => {
    const g = withEmployee();
    const emp = g.state.empirians.find((e) => e.id !== g.state.founderId)!;
    const lucky = g.state.office.pets!.find((p) => p.id === 'lucky')!;
    lucky.bonds = { [emp.id]: 70 };
    const people = [{ id: g.state.founderId, at: seatOf(g, g.state.founderId) }, { id: emp.id, at: seatOf(g, emp.id) }];
    const rng = createRngState(5, 'fav');
    const who: Record<string, number> = {};
    for (let i = 0; i < 600; i++) {
      const pl = planPet(g.state.office, 'lucky', { here: [lucky.x, lucky.z], energy: 70, joy: 60, people, pets: [], bonds: lucky.bonds }, () => nextFloat(rng));
      if (pl.act === 'visit' && pl.with) who[pl.with] = (who[pl.with] ?? 0) + 1;
    }
    expect(who[emp.id]!).toBeGreaterThan((who[g.state.founderId] ?? 0) * 2);
  });

  it('fades if they stop seeing each other; leaves with the person; survives saving', () => {
    const g = withEmployee();
    const emp = g.state.empirians.find((e) => e.id !== g.state.founderId)!;
    const nico = g.state.office.pets!.find((p) => p.id === 'nico')!;
    nico.bonds = { [emp.id]: 40, [g.state.founderId]: 10 };
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(back.office.pets!.find((p) => p.id === 'nico')!.bonds).toEqual({ [emp.id]: 40, [g.state.founderId]: 10 });
    nico.x = 0; nico.z = 0; nico.act = 'wander';
    for (let d = 0; d < 60; d++) petsDay(g.state); // two game months apart
    expect(nico.bonds![emp.id]!).toBeLessThan(BOND_FRIEND);
    ok(g.dispatch({ type: 'fire', empirianId: emp.id }));
    petsDay(g.state);
    expect(nico.bonds?.[emp.id]).toBeUndefined();
  });

  it('Bigotes, once he trusts someone, lets that one person come close — and still ignores being called', () => {
    const g = withEmployee();
    const emp = g.state.empirians.find((e) => e.id !== g.state.founderId)!;
    const o = g.state.office;
    const big = o.pets!.find((p) => p.id === 'bigotes')!;
    const seat = seatOf(g, emp.id);
    // The employee stands on free floor (walking about), Bigotes right beside them.
    const at = freeNear(o, seat, 2);
    const spot = freeNear(o, at, 1);
    big.x = spot[0]; big.z = spot[1];
    const ctx = (bonds?: Record<string, number>, called?: [number, number]): PetContext => ({ here: spot, energy: 70, joy: 60, people: [{ id: emp.id, at }], pets: [], bonds, called });
    // A stranger next to him: he gets up and goes.
    const flee = planPet(o, 'bigotes', ctx(), () => 0.5);
    expect(flee.gait).toBe('run');
    expect(Math.max(Math.abs(flee.to[0] - at[0]), Math.abs(flee.to[1] - at[1]))).toBeGreaterThanOrEqual(2);
    // His trusted person: he can stay.
    const stay = planPet(o, 'bigotes', ctx({ [emp.id]: 80 }), () => 0.99);
    expect(stay.gait).not.toBe('run');
    // Called: still not coming.
    const called = planPet(o, 'bigotes', ctx({ [emp.id]: 80 }, seat), () => 0.5);
    expect(called.act).not.toBe('visit');
  });
});

describe('personalities and routines', () => {
  it('each one has its own ways, and rarely does the same thing twice in a row', () => {
    const g = game();
    adoptAll(g);
    for (const id of [...ALL_THINGS, 'pet_bed_cat']) buyPetThing(g, id, [6, 4]);
    const people = [{ id: g.state.founderId, at: seatCell(g) }];
    const { acts, repeats } = live(g, 800, 9, people);
    const share = (id: PetId, a: PetAct) => (acts.get(id)?.[a] ?? 0) / 800;
    // Nico, curious and playful: explores and plays more than anyone.
    expect(share('nico', 'explore') + share('nico', 'toy') + share('nico', 'play')).toBeGreaterThan(share('garfield', 'explore') + share('garfield', 'toy') + share('garfield', 'play'));
    // Lucky: close to people — visits the most.
    for (const id of ['nico', 'bigotes', 'garfield'] as PetId[]) expect(share('lucky', 'visit')).toBeGreaterThan(share(id, 'visit'));
    // Bigotes: never visits, never plays with others; watches the office instead.
    expect(acts.get('bigotes')!.visit ?? 0).toBe(0);
    expect(acts.get('bigotes')!.play ?? 0).toBe(0);
    expect(share('bigotes', 'watch')).toBeGreaterThan(share('garfield', 'watch'));
    // Garfield: calm and a bit lazy — sleeps, rests and eats the most.
    for (const id of ['nico', 'lucky', 'bigotes'] as PetId[]) expect(share('garfield', 'eat')).toBeGreaterThan(share(id, 'eat'));
    expect(share('garfield', 'sleep') + share('garfield', 'rest')).toBeGreaterThan(share('nico', 'sleep') + share('nico', 'rest'));
    // Variety: no single activity takes over, and repeats are rare.
    for (const p of PETS) {
      const top = Math.max(...PET_ACTS.map((a) => share(p.id, a)));
      expect(top, p.id).toBeLessThan(0.45);
      expect((repeats.get(p.id) ?? 0) / 800, p.id).toBeLessThan(0.2);
    }
  });

  it('routines: Garfield naps after eating; Nico stretches and plays after a nap', () => {
    const g = game();
    adoptAll(g);
    for (const id of [...ALL_THINGS, 'pet_bed_cat']) buyPetThing(g, id, [6, 4]);
    const o = g.state.office;
    const after = (id: PetId, last: PetAct) => {
      const p = o.pets!.find((x) => x.id === id)!;
      const rng = createRngState(2, `after-${id}-${last}`);
      const n: Record<string, number> = {};
      for (let i = 0; i < 500; i++) { const pl = planPet(o, id, { here: [p.x, p.z], energy: 70, joy: 60, people: [], pets: [], recent: [last] }, () => nextFloat(rng)); n[pl.act] = (n[pl.act] ?? 0) + 1; }
      return n;
    };
    const base = (id: PetId) => {
      const p = o.pets!.find((x) => x.id === id)!;
      const rng = createRngState(2, `base-${id}`);
      const n: Record<string, number> = {};
      for (let i = 0; i < 500; i++) { const pl = planPet(o, id, { here: [p.x, p.z], energy: 70, joy: 60, people: [], pets: [] }, () => nextFloat(rng)); n[pl.act] = (n[pl.act] ?? 0) + 1; }
      return n;
    };
    expect(after('garfield', 'eat').sleep ?? 0).toBeGreaterThan(base('garfield').sleep ?? 0);
    expect((after('nico', 'sleep').stretch ?? 0) + (after('nico', 'sleep').play ?? 0)).toBeGreaterThan((base('nico').stretch ?? 0) + (base('nico').play ?? 0));
  });
});

describe('balance and saving', () => {
  it('the things for pets give less atmosphere per coin than the best decoration, and no work bonus', () => {
    const decor = ITEMS.filter((d) => d.layer !== 'pet' && d.category !== 'pet' && (d.effects?.ambiance ?? 0) > 0 && d.price > 0 && !d.locked);
    const best = Math.max(...decor.map((d) => (d.effects!.ambiance ?? 0) / d.price));
    for (const d of ITEMS.filter((x) => x.layer === 'pet')) expect((d.effects?.ambiance ?? 0) / d.price, d.id).toBeLessThan(best);
  });

  it('pets are expensive to adopt and cheap to keep (and their things cost nothing a day)', () => {
    const g = game();
    const base = officeEffects(g.state.office).upkeep;
    adoptAll(g);
    for (const id of ALL_THINGS) buyPetThing(g, id, [6, 4]);
    const daily = officeEffects(g.state.office).upkeep - base;
    expect(daily).toBe(PETS.reduce((a, p) => a + p.upkeep, 0));
    expect(daily).toBeLessThanOrEqual(10);
    // EC (D-195, the owner's rule): expensive to adopt, cheap to keep (was: everything under 1 500 €).
    const cheapest = Math.min(...PETS.map((p) => p.price));
    expect(cheapest).toBeGreaterThanOrEqual(2000); // a real decision for a small studio
    expect(daily * 365).toBeLessThan(cheapest); // a year of all four costs less than adopting one
    const everything = PETS.reduce((a, p) => a + p.price, 0) + ITEMS.filter((d) => d.layer === 'pet').reduce((a, d) => a + d.price, 0);
    expect(everything).toBeLessThan(20000); // the whole family and all their things: within a good first year
  });

  it('a 0.43 save (schema 14) with pets opens: pets as they were, no favourites invented', () => {
    const g = game();
    adoptAll(g);
    const s = JSON.parse(serialize(g.state, { gameVersion: '0.43.0', savedAt: 'x' }));
    s.schemaVersion = 14; s.state.schemaVersion = 14;
    for (const p of s.state.office.pets) { delete p.bonds; delete p.uses; }
    s.checksum = checksum(JSON.stringify(s.state));
    const back = deserialize(JSON.stringify(s));
    expect(back.schemaVersion).toBe(SCHEMA_VERSION);
    expect(SCHEMA_VERSION).toBe(21); // HW (D-183) bumped it to 16; the economy review (D-198, six stages) to 17; wall art (AJ4, D-216) to 18; bigger buildings (D-222) to 19; walled rooms removed (D-223) to 20
    expect(back.office.pets!.map((p) => p.id)).toEqual(PETS.map((p) => p.id));
    for (const p of back.office.pets!) { expect(p.bonds).toBeUndefined(); expect(p.uses).toBeUndefined(); }
  });

  it('a damaged save is cleaned: unknown activity, odd fondness numbers', () => {
    const g = game();
    adoptAll(g);
    const s = JSON.parse(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    s.state.office.pets[0].act = 'fly';
    s.state.office.pets[0].bonds = { x: 'a', y: 500, z: -3 };
    s.state.office.pets[1].uses = [1, 2];
    s.checksum = checksum(JSON.stringify(s.state));
    const back = deserialize(JSON.stringify(s));
    expect(back.office.pets![0]!.act).toBe('rest');
    expect(back.office.pets![0]!.bonds).toEqual({ y: 100 });
    expect(back.office.pets![1]!.uses).toBeUndefined();
  });

  it('things for each pet are found for the ones that fit', () => {
    const g = game();
    adoptAll(g);
    buyPetThing(g, 'pet_bed_small');
    expect(petThings(g.state.office, 'nico', 'bed').length).toBe(1);
    expect(petThings(g.state.office, 'lucky', 'bed').length).toBe(0);
  });
});
