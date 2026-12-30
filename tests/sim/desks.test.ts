import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { readyToMove } from '../helpers/moves';
import { blockedCells, canPlace, founderDesk, getItemDef, rotatedSize, useSpot } from '../../src/sim/systems/office';
import { canRedo, canUndo, HISTORY_MAX } from '../../src/sim/systems/decorHistory';
import { deskComfort, ensureDesks, ownerOf, spareDesks } from '../../src/sim/systems/desks';
import { DESK_DECOR_FX, DESK_MAT_PRICE, deskDecorDef, FAVOURITE } from '../../src/content/deskDecor';
import { OFFICE_GRID } from '../../src/content/officeItems';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { GameState, PlacedItem, Rot } from '../../src/sim/model/state';

/**
 * Prerelease 1 (D-133): the furniture editor and personal desks — a full
 * undo/redo history, duplicates that never overlap, a desk of one's own for
 * everyone that survives moving, rotating, replacing, selling, saving and moving
 * to another building.
 */
function game(money = 100000, seed = 3) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = money;
  return g;
}
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);
const snap = (g: Game) => JSON.stringify({ items: g.state.office.items, storage: g.state.office.storage ?? [], money: g.state.company.money, fd: g.state.office.founderDesk ?? null });
const desks = (s: GameState) => s.office.items.filter((i) => getItemDef(i.defId).category === 'desk');
/** Buys `defId` at the first free spot (any rotation). */
function buy(g: Game, defId: string): PlacedItem {
  const s = g.state;
  for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3] as Rot[]) {
    if (!getItemDef(defId).rotatable && rot) continue;
    if (canPlace(s.office, defId, x, z, rot) === null && g.dispatch({ type: 'buy_item', defId, x, z, rot }).ok) return s.office.items[s.office.items.length - 1]!;
  }
  throw new Error(`no room for ${defId}`);
}
/** First free spot for a copy of `it`. */
function freeSpot(s: GameState, it: PlacedItem): { x: number; z: number; rot: Rot } {
  for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) if (canPlace(s.office, it.defId, x, z, it.rot) === null) return { x, z, rot: it.rot };
  throw new Error('no free spot');
}
/** Adds `n` employees (copies of the founder with their own ids and traits). */
function staff(s: GameState, n: number) {
  const f = s.empirians[0]!;
  const traits = ['perfectionist', 'curious', 'sociable', 'night_owl', undefined] as const;
  for (let i = 0; i < n; i++) {
    const e = { ...structuredClone(f), id: `X${s.empirians.length}`, name: `E${i}` };
    const tr = traits[i % traits.length];
    if (tr) e.trait = tr; else delete e.trait;
    s.empirians.push(e);
  }
}
/** Every rule a desk assignment must keep. */
function checkDesks(s: GameState) {
  const ids = new Set(s.empirians.map((e) => e.id));
  const owners = desks(s).map((d) => d.assignedTo).filter(Boolean) as string[];
  expect(new Set(owners).size).toBe(owners.length); // nobody has two desks
  for (const o of owners) { expect(ids.has(o)).toBe(true); expect(o).not.toBe(s.founderId); } // only real people, never the founder
  const fd = founderDesk(s.office);
  if (fd) expect(fd.assignedTo).toBeUndefined();
  const employees = s.empirians.filter((e) => e.id !== s.founderId);
  const seated = employees.filter((e) => owners.includes(e.id)).length;
  expect(seated).toBe(Math.min(employees.length, desks(s).filter((d) => d.mounts?.computer && d.mounts?.chair).length - (fd ? 1 : 0)));
}
/** A seat is reachable: its cell is in the room and walkable, and the walkable floor is one connected piece. */
function checkSeats(s: GameState) {
  const solid = blockedCells(s.office);
  const cv = OFFICE_GRID.cellVoxels;
  const walk: number[] = [];
  for (let i = 0; i < solid.length; i++) if (!solid[i]) walk.push(i);
  const seen = new Set([walk[0]!]);
  const q = [walk[0]!];
  while (q.length) {
    const c = q.pop()!;
    const x = c % s.office.w, z = Math.floor(c / s.office.w);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx!, nz = z + dz!;
      if (nx < 0 || nz < 0 || nx >= s.office.w || nz >= s.office.d) continue;
      const k = nx + nz * s.office.w;
      if (!solid[k] && !seen.has(k)) { seen.add(k); q.push(k); }
    }
  }
  expect(seen.size).toBe(walk.length);
  for (const d of desks(s)) {
    const sp = useSpot(d)!;
    const cx = Math.floor(sp.vx / cv), cz = Math.floor(sp.vz / cv);
    expect(cx >= 0 && cz >= 0 && cx < s.office.w && cz < s.office.d).toBe(true);
    expect(solid[cx + cz * s.office.w]).toBe(0);
  }
}

describe('decoration history (undo / redo)', () => {
  it('several levels: buy, move, rotate, duplicate, sell — all undone in order and redone exactly', () => {
    const g = game();
    const start = snap(g);
    const states: string[] = [start];
    const plant = buy(g, 'plant_small'); states.push(snap(g));
    const lamp = buy(g, 'lamp_floor'); states.push(snap(g));
    const sofaish = g.state.office.items.find((i) => getItemDef(i.defId).rotatable && getItemDef(i.defId).category !== 'desk')!;
    let moved = false;
    for (let z = 0; z < g.state.office.d && !moved; z++) for (let x = 0; x < g.state.office.w && !moved; x++) if (x !== plant.x || z !== plant.z) moved = g.dispatch({ type: 'move_item', uid: plant.uid, x, z, rot: 0 }).ok;
    expect(moved).toBe(true); states.push(snap(g));
    let rotated = false;
    for (const rot of [1, 2, 3].map((k) => (sofaish.rot + k) % 4) as Rot[]) if (!rotated) rotated = g.dispatch({ type: 'move_item', uid: sofaish.uid, x: sofaish.x, z: sofaish.z, rot }).ok;
    if (rotated) states.push(snap(g));
    const spot = freeSpot(g.state, lamp);
    expect(g.dispatch({ type: 'duplicate_item', uid: lamp.uid, ...spot }).ok).toBe(true); states.push(snap(g));
    expect(g.dispatch({ type: 'sell_item', uid: plant.uid }).ok).toBe(true); states.push(snap(g));
    const end = snap(g);
    for (let i = states.length - 2; i >= 0; i--) {
      expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true);
      expect(snap(g)).toBe(states[i]);
    }
    expect(err(g.dispatch({ type: 'undo_decor' }))).toBe('nothing_to_undo');
    expect(snap(g)).toBe(start);
    for (let i = 1; i < states.length; i++) {
      expect(g.dispatch({ type: 'redo_decor' }).ok).toBe(true);
      expect(snap(g)).toBe(states[i]);
    }
    expect(err(g.dispatch({ type: 'redo_decor' }))).toBe('nothing_to_redo');
    expect(snap(g)).toBe(end);
  });

  it('a new change after undoing clears what could be redone', () => {
    const g = game();
    buy(g, 'plant_small');
    g.dispatch({ type: 'undo_decor' });
    expect(canRedo(g.state)).toBe(true);
    buy(g, 'lamp_floor');
    expect(canRedo(g.state)).toBe(false);
    expect(err(g.dispatch({ type: 'redo_decor' }))).toBe('nothing_to_redo');
  });

  it('mounting, placing stored furniture, assigning and personalising are undoable too (money exact)', () => {
    const g = game();
    unlockAll(g.state); // M3: tests the mechanics, not when a computer goes on sale
    staff(g.state, 1);
    buy(g, 'desk_basic');
    const d = desks(g.state);
    const before = snap(g);
    expect(g.dispatch({ type: 'mount_item', defId: 'pc_dev', deskUid: d[0]!.uid }).ok).toBe(true);
    expect(g.dispatch({ type: 'personalize_desk', deskUid: d[1]!.uid, items: ['bonsai', 'duck'], mat: 3 }).ok).toBe(true);
    expect(g.dispatch({ type: 'assign_desk', empirianId: g.state.founderId, deskUid: d[1]!.uid }).ok).toBe(true);
    g.state.office.storage = [{ defId: 'plant_tall' }];
    const s2 = snap(g);
    const spot = (() => { for (let z = 0; z < g.state.office.d; z++) for (let x = 0; x < g.state.office.w; x++) if (canPlace(g.state.office, 'plant_tall', x, z, 0) === null) return { x, z }; return null; })()!;
    expect(g.dispatch({ type: 'place_stored', defId: 'plant_tall', ...spot, rot: 0 }).ok).toBe(true);
    expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true);
    expect(snap(g)).toBe(s2); // the plant is back in storage
    for (let i = 0; i < 3; i++) expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true);
    const back = JSON.parse(snap(g)), exp = JSON.parse(before);
    expect(back.items).toEqual(exp.items);
    expect(back.money).toBe(exp.money);
    expect(back.fd).toBe(exp.fd);
  });

  it('is kept to the last HISTORY_MAX changes', () => {
    const g = game();
    const p = buy(g, 'plant_small');
    for (let i = 0; i < HISTORY_MAX + 10; i++) g.dispatch({ type: 'move_item', uid: p.uid, x: i % 2 ? p.x : p.x, z: p.z, rot: 0 });
    expect(g.state.office.history!.undo.length).toBeLessThanOrEqual(HISTORY_MAX);
  });

  it('is forgotten when game time passes, and refuses to undo over something changed behind its back', () => {
    const g = game();
    const p = buy(g, 'plant_small');
    expect(canUndo(g.state)).toBe(true);
    g.tick();
    expect(canUndo(g.state)).toBe(false);
    expect(err(g.dispatch({ type: 'undo_decor' }))).toBe('nothing_to_undo');
    const h = game();
    const q = buy(h, 'plant_small');
    const money = h.state.company.money;
    q.x = (q.x + 3) % h.state.office.w; // changed outside the editor
    expect(err(h.dispatch({ type: 'undo_decor' }))).toBe('cannot_undo');
    expect(h.state.company.money).toBe(money);
    expect(h.state.office.items.some((i) => i.uid === q.uid)).toBe(true);
    void p;
  });

  it('survives saving and loading in the same moment', () => {
    const g = game();
    buy(g, 'plant_small');
    buy(g, 'lamp_floor');
    const before = snap(g);
    const loaded = new Game(deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' })));
    expect(snap(loaded)).toBe(before);
    expect(loaded.dispatch({ type: 'undo_decor' }).ok).toBe(true);
    expect(loaded.dispatch({ type: 'redo_decor' }).ok).toBe(true);
    expect(snap(loaded)).toBe(before);
  });
});

describe('duplicating furniture', () => {
  it('copies a desk with its computer, chair and personal touches — paid in full, never its owner', () => {
    const g = game();
    unlockAll(g.state); // M3: tests the mechanics, not when a computer goes on sale
    staff(g.state, 1);
    buy(g, 'desk_basic');
    const src = desks(g.state).find((d) => d.assignedTo)!;
    g.dispatch({ type: 'mount_item', defId: 'pc_dev', deskUid: src.uid });
    g.dispatch({ type: 'personalize_desk', deskUid: src.uid, items: ['globe', 'clock'], mat: 2 });
    const money = g.state.company.money;
    const spot = freeSpot(g.state, src);
    expect(g.dispatch({ type: 'duplicate_item', uid: src.uid, ...spot }).ok).toBe(true);
    const copy = g.state.office.items[g.state.office.items.length - 1]!;
    expect(copy.uid).not.toBe(src.uid);
    expect(copy.mounts).toEqual(src.mounts);
    expect(copy.personal).toEqual(src.personal);
    expect(copy.personal).not.toBe(src.personal); // its own copy
    expect(copy.assignedTo).toBeUndefined();
    const price = getItemDef('desk_basic').price + getItemDef('pc_dev').price + getItemDef(src.mounts!.chair!).price + deskDecorDef('globe')!.price + deskDecorDef('clock')!.price + DESK_MAT_PRICE;
    expect(money - g.state.company.money).toBe(price);
  });

  it('never on top of anything (own place, other furniture, walls, access cells)', () => {
    const g = game();
    const plant = buy(g, 'plant_small');
    const others = g.state.office.items.filter((i) => i.uid !== plant.uid);
    expect(err(g.dispatch({ type: 'duplicate_item', uid: plant.uid, x: plant.x, z: plant.z, rot: 0 }))).toBe('place_overlap');
    for (const o of others) {
      const r = g.dispatch({ type: 'duplicate_item', uid: plant.uid, x: o.x, z: o.z, rot: 0 });
      if (getItemDef(o.defId).layer !== 'floor') expect(r.ok).toBe(false);
      else if (r.ok) g.dispatch({ type: 'undo_decor' });
    }
    expect(err(g.dispatch({ type: 'duplicate_item', uid: plant.uid, x: g.state.office.w - 1, z: g.state.office.d - 1, rot: 0 }))).toBe('place_out_of_bounds');
    // Whatever was accepted, nothing overlaps.
    const seen = new Map<string, string>();
    for (const it of g.state.office.items) {
      const def = getItemDef(it.defId);
      if (def.layer !== 'solid') continue;
      const rs = rotatedSize(def, it.rot);
      for (let x = it.x; x < it.x + rs.w; x++) for (let z = it.z; z < it.z + rs.d; z++) {
        expect(seen.has(`${x},${z}`)).toBe(false);
        seen.set(`${x},${z}`, it.uid);
      }
    }
  });

  it('needs the money for the whole copy', () => {
    const g = game();
    const plant = buy(g, 'plant_small');
    g.state.company.money = getItemDef('plant_small').price - 1;
    expect(err(g.dispatch({ type: 'duplicate_item', uid: plant.uid, ...freeSpot(g.state, plant) }))).toBe('not_enough_money');
  });
});

describe('personal desks', () => {
  it('every employee gets a desk of their own; nobody shares; the founder keeps theirs', () => {
    const g = game();
    for (let i = 0; i < 3; i++) buy(g, 'desk_basic');
    staff(g.state, 3);
    ensureDesks(g.state);
    checkDesks(g.state);
    expect(spareDesks(g.state)).toHaveLength(0);
  });

  it('a desk keeps its owner when moved, rotated or swapped for another model', () => {
    const g = game();
    buy(g, 'desk_basic');
    staff(g.state, 1);
    ensureDesks(g.state);
    const d = desks(g.state).find((x) => x.assignedTo)!;
    const owner = d.assignedTo;
    let moved = false;
    for (let z = 0; z < g.state.office.d && !moved; z++) for (let x = 0; x < g.state.office.w && !moved; x++) for (const rot of [0, 1, 2, 3] as Rot[]) if (!moved && (x !== d.x || z !== d.z || rot !== d.rot)) moved = g.dispatch({ type: 'move_item', uid: d.uid, x, z, rot }).ok;
    expect(moved).toBe(true);
    expect(d.assignedTo).toBe(owner);
    const r = g.dispatch({ type: 'replace_desk', uid: d.uid, defId: 'desk_wide' });
    if (r.ok) { expect(d.defId).toBe('desk_wide'); expect(d.assignedTo).toBe(owner); }
    else expect(r.error).toMatch(/^place_/);
    checkDesks(g.state);
  });

  it('replacing a desk costs the difference and can be undone exactly', () => {
    const g = game();
    const d = buy(g, 'desk_basic');
    const before = snap(g);
    const depth = g.state.office.history!.undo.length;
    // Make room for a wider model, if needed, by moving it to a free wide spot first.
    let r = g.dispatch({ type: 'replace_desk', uid: d.uid, defId: 'desk_wide' });
    if (!r.ok) {
      for (let z = 0; z < g.state.office.d && !r.ok; z++) for (let x = 0; x < g.state.office.w && !r.ok; x++) if (canPlace(g.state.office, 'desk_wide', x, z, d.rot, d.uid) === null && g.dispatch({ type: 'move_item', uid: d.uid, x, z, rot: d.rot }).ok) r = g.dispatch({ type: 'replace_desk', uid: d.uid, defId: 'desk_wide' });
    }
    expect(r.ok).toBe(true);
    expect(err(g.dispatch({ type: 'replace_desk', uid: d.uid, defId: 'plant_small' }))).toBe('not_a_desk');
    while (g.state.office.history!.undo.length > depth) expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true);
    expect(snap(g)).toBe(before);
  });

  it('selling a desk in use moves its owner to a free one, or is refused if there is none', () => {
    const g = game();
    buy(g, 'desk_basic');
    staff(g.state, 1);
    ensureDesks(g.state);
    const mine = desks(g.state).find((x) => x.assignedTo)!;
    expect(err(g.dispatch({ type: 'sell_item', uid: mine.uid }))).toBe('desk_in_use');
    buy(g, 'desk_basic');
    const who = mine.assignedTo!;
    expect(g.dispatch({ type: 'sell_item', uid: mine.uid }).ok).toBe(true);
    expect(desks(g.state).some((d) => d.assignedTo === who)).toBe(true);
    checkDesks(g.state);
  });

  it('assigning swaps desks between two people (the founder included)', () => {
    const g = game();
    for (let i = 0; i < 2; i++) buy(g, 'desk_basic');
    staff(g.state, 2);
    ensureDesks(g.state);
    const [a, b] = g.state.empirians.slice(1);
    const da = desks(g.state).find((d) => d.assignedTo === a!.id)!, db = desks(g.state).find((d) => d.assignedTo === b!.id)!;
    expect(g.dispatch({ type: 'assign_desk', empirianId: a!.id, deskUid: db.uid }).ok).toBe(true);
    expect(db.assignedTo).toBe(a!.id);
    expect(da.assignedTo).toBe(b!.id);
    const fd = founderDesk(g.state.office)!;
    expect(g.dispatch({ type: 'assign_desk', empirianId: g.state.founderId, deskUid: db.uid }).ok).toBe(true);
    expect(founderDesk(g.state.office)!.uid).toBe(db.uid);
    expect(fd.assignedTo).toBe(a!.id);
    expect(err(g.dispatch({ type: 'assign_desk', empirianId: g.state.founderId, deskUid: db.uid }))).toBe('already_assigned');
    expect(err(g.dispatch({ type: 'assign_desk', empirianId: 'nobody', deskUid: db.uid }))).toBe('unknown_empirian');
    checkDesks(g.state);
  });

  it('repairs anything odd: people who left, two desks for one, the founder in an employee\'s seat', () => {
    const g = game();
    for (let i = 0; i < 3; i++) buy(g, 'desk_basic');
    staff(g.state, 2);
    const [d0, d1, d2] = desks(g.state);
    d0!.assignedTo = 'ghost';
    d1!.assignedTo = g.state.empirians[1]!.id;
    d2!.assignedTo = g.state.empirians[1]!.id;
    g.state.office.founderDesk = 'nope';
    const without = ensureDesks(g.state);
    expect(without).toEqual([]);
    expect(g.state.office.founderDesk).toBeUndefined();
    checkDesks(g.state);
  });

  it('nobody keeps a desk that no longer exists after being fired, and hiring takes a free desk', () => {
    const g = game();
    buy(g, 'desk_basic');
    staff(g.state, 1);
    ensureDesks(g.state);
    const e = g.state.empirians[1]!;
    g.state.empirians = g.state.empirians.filter((x) => x.id !== e.id);
    ensureDesks(g.state);
    expect(desks(g.state).some((d) => d.assignedTo === e.id)).toBe(false);
  });

  it('personal objects: two at most, paid once, a mat; the favourite one rests a bit more', () => {
    const g = game();
    const desk = founderDesk(g.state.office)!;
    const m0 = g.state.company.money;
    expect(err(g.dispatch({ type: 'personalize_desk', deskUid: desk.uid, items: ['cactus', 'duck', 'globe'] }))).toBe('too_many_objects');
    expect(err(g.dispatch({ type: 'personalize_desk', deskUid: desk.uid, items: ['cactus', 'cactus'] }))).toBe('too_many_objects');
    expect(err(g.dispatch({ type: 'personalize_desk', deskUid: desk.uid, items: ['dragon'] }))).toBe('unknown_item');
    expect(err(g.dispatch({ type: 'personalize_desk', deskUid: desk.uid, items: [], mat: 99 }))).toBe('bad_choice');
    expect(g.state.company.money).toBe(m0);
    expect(g.dispatch({ type: 'personalize_desk', deskUid: desk.uid, items: ['cactus', 'duck'], mat: 1 }).ok).toBe(true);
    expect(m0 - g.state.company.money).toBe(deskDecorDef('cactus')!.price + deskDecorDef('duck')!.price + DESK_MAT_PRICE);
    const m1 = g.state.company.money;
    expect(g.dispatch({ type: 'personalize_desk', deskUid: desk.uid, items: ['duck', 'cactus'], mat: 1 }).ok).toBe(true);
    expect(g.state.company.money).toBe(m1); // nothing new: free
    const f = g.state.empirians[0]!;
    const fav = FAVOURITE[f.trait ?? 'none'];
    const other = ['photo', 'globe', 'papers', 'can', 'cactus'].find((x) => x !== fav)!;
    expect(deskComfort(g.state, f, { ...desk, personal: { items: [other] } })).toBe(DESK_DECOR_FX.any);
    expect(deskComfort(g.state, f, { ...desk, personal: { items: [fav] } })).toBe(DESK_DECOR_FX.favourite);
    expect(deskComfort(g.state, f, { ...desk, personal: undefined })).toBe(1);
  });

  it('a personal desk is a small touch, not a strategy: its effect is bounded and costs money', () => {
    expect(DESK_DECOR_FX.any).toBeGreaterThan(0.9);
    expect(DESK_DECOR_FX.favourite).toBeLessThan(DESK_DECOR_FX.any);
    expect(DESK_DECOR_FX.favourite).toBeGreaterThan(0.9);
  });
});

describe('offices small and large, many people, walls, saving and moving', () => {
  it('the first room: desks against every wall either fit with a reachable seat or are refused', () => {
    const g = game();
    const s = g.state;
    for (const rot of [0, 1, 2, 3] as Rot[]) for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) {
      const def = getItemDef('desk_basic');
      const rs = rotatedSize(def, rot);
      const atWall = x === 0 || z === 0 || x + rs.w === s.office.w || z + rs.d === s.office.d;
      if (!atWall || canPlace(s.office, 'desk_basic', x, z, rot) !== null) continue;
      expect(g.dispatch({ type: 'buy_item', defId: 'desk_basic', x, z, rot }).ok).toBe(true);
      checkSeats(s);
      g.dispatch({ type: 'undo_decor' });
    }
  });

  it('a campus with fifteen people: everyone has a desk, every seat is reachable, and it all survives a save', () => {
    const g = game(10_000_000);
    for (let i = 0; i < 3; i++) { readyToMove(g.state); expect(g.dispatch({ type: 'move_office', furniture: 'keep' }).ok).toBe(true); }
    expect(g.state.office.size).toBe('campus');
    let n = 0;
    try { for (; n < 15; n++) buy(g, 'desk_basic'); } catch { /* full */ }
    expect(n).toBeGreaterThanOrEqual(15);
    staff(g.state, 15);
    ensureDesks(g.state);
    checkDesks(g.state);
    checkSeats(g.state);
    // Personalise a few and save.
    const ds = desks(g.state);
    g.dispatch({ type: 'personalize_desk', deskUid: ds[2]!.uid, items: ['headphones'], mat: 4 });
    const map = JSON.stringify(desks(g.state).map((d) => [d.uid, d.assignedTo ?? null, d.personal ?? null, d.x, d.z, d.rot]));
    const loaded = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(JSON.stringify(desks(loaded).map((d) => [d.uid, d.assignedTo ?? null, d.personal ?? null, d.x, d.z, d.rot]))).toBe(map);
    checkDesks(loaded);
  });

  it('moving to a bigger office keeps every desk, its owner, its things and its layout', () => {
    const g = game(10_000_000);
    for (let i = 0; i < 2; i++) buy(g, 'desk_basic');
    staff(g.state, 2);
    ensureDesks(g.state);
    const [d0] = desks(g.state);
    g.dispatch({ type: 'personalize_desk', deskUid: d0!.uid, items: ['photo', 'bonsai'], mat: 5 });
    g.dispatch({ type: 'assign_desk', empirianId: g.state.founderId, deskUid: desks(g.state)[1]!.uid });
    const map = JSON.stringify(desks(g.state).map((d) => [d.uid, d.assignedTo ?? null, d.personal ?? null, d.x, d.z, d.rot]));
    const fd = founderDesk(g.state.office)!.uid;
    for (const how of ['store', 'sell', 'keep'] as const) {
      readyToMove(g.state);
      expect(g.dispatch({ type: 'move_office', furniture: how }).ok).toBe(true);
      // D-228: the new building's own desks are added after them; the studio's desks are untouched.
      expect(JSON.stringify(desks(g.state).slice(0, JSON.parse(map).length).map((d) => [d.uid, d.assignedTo ?? null, d.personal ?? null, d.x, d.z, d.rot]))).toBe(map);
      expect(founderDesk(g.state.office)!.uid).toBe(fd);
      expect(canUndo(g.state)).toBe(false); // nothing to undo across a move
      checkDesks(g.state);
      checkSeats(g.state);
    }
  });

  it('owners stay consistent through a long, busy edit session with many people', () => {
    const g = game(10_000_000);
    for (let i = 0; i < 3; i++) { readyToMove(g.state); g.dispatch({ type: 'move_office', furniture: 'keep' }); }
    for (let i = 0; i < 10; i++) buy(g, 'desk_basic');
    staff(g.state, 9);
    ensureDesks(g.state);
    const rng = (() => { let x = 12345; return () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); })();
    for (let step = 0; step < 200; step++) {
      const ds = desks(g.state);
      const d = ds[Math.floor(rng() * ds.length)]!;
      const r = rng();
      if (r < 0.3) g.dispatch({ type: 'move_item', uid: d.uid, x: Math.floor(rng() * g.state.office.w), z: Math.floor(rng() * g.state.office.d), rot: Math.floor(rng() * 4) as Rot });
      else if (r < 0.45) g.dispatch({ type: 'sell_item', uid: d.uid });
      else if (r < 0.6) { const sp = (() => { try { return freeSpot(g.state, d); } catch { return null; } })(); if (sp) g.dispatch({ type: 'duplicate_item', uid: d.uid, ...sp }); }
      else if (r < 0.75) g.dispatch({ type: 'assign_desk', empirianId: g.state.empirians[Math.floor(rng() * g.state.empirians.length)]!.id, deskUid: d.uid });
      else if (r < 0.85) g.dispatch({ type: 'undo_decor' });
      else g.dispatch({ type: 'redo_decor' });
      checkDesks(g.state);
      for (const e of g.state.empirians) if (e.id !== g.state.founderId) expect(desks(g.state).filter((x) => x.assignedTo === e.id).length).toBeLessThanOrEqual(1);
    }
    checkSeats(g.state);
    expect(ownerOf(g.state, founderDesk(g.state.office)!)).toBe(g.state.founderId);
  });
});
