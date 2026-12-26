import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { readyToMove } from '../helpers/moves';
import { ambianceLevel, canPlace, canPlaceTop, freeTopSpot, getItemDef, itemFits, officeEffects, syncTops, topPlacement, topsOn } from '../../src/sim/systems/office';
import { ITEMS } from '../../src/content/officeItems';
import { deserialize, serialize } from '../../src/sim/save/save';
import { LAYOUTS } from '../../src/sim/systems/layouts';
import type { PlacedItem, Rot } from '../../src/sim/model/state';

/**
 * 0.43.0 (D-152): tables with a usable top. Objects stand on a table (never on the
 * floor, never floating, never overlapping), move with it, can be moved, turned,
 * stored and sold on their own, and survive saving, layouts, moves and undo.
 */
function game(money = 100000, seed = 7) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = money;
  return g;
}
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);
function buy(g: Game, defId: string): PlacedItem {
  const s = g.state;
  for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3] as Rot[]) {
    if (!getItemDef(defId).rotatable && rot) continue;
    if (canPlace(s.office, defId, x, z, rot) === null && g.dispatch({ type: 'buy_item', defId, x, z, rot }).ok) return s.office.items[s.office.items.length - 1]!;
  }
  throw new Error(`no room for ${defId}`);
}
function putOn(g: Game, defId: string, host: string, rot: Rot = 0): PlacedItem {
  const spot = freeTopSpot(g.state.office, defId, host, rot);
  if (!spot) throw new Error(`no room on ${host} for ${defId}`);
  const r = g.dispatch({ type: 'buy_item', defId, x: 0, z: 0, rot, on: spot });
  if (!r.ok) throw new Error(r.error);
  return g.state.office.items[g.state.office.items.length - 1]!;
}
const TABLES = ITEMS.filter((d) => d.surface);
const TOPS = ITEMS.filter((d) => d.layer === 'top');

describe('tables and objects on them (D-152)', () => {
  it('catalogue: every table has a surface inside its footprint; every object fits some table', () => {
    expect(TABLES.length).toBeGreaterThanOrEqual(3);
    expect(TOPS.length).toBeGreaterThanOrEqual(8);
    for (const t of TABLES) {
      const s = t.surface!;
      expect(s.x >= 0 && s.z >= 0 && s.x + s.w <= t.size.w * 2 && s.z + s.d <= t.size.d * 2).toBe(true);
      expect(s.h).toBeGreaterThan(0);
    }
    for (const o of TOPS) {
      expect(o.top).toBeDefined();
      expect(o.size).toEqual({ w: 0, d: 0 });
      expect(TABLES.some((t) => t.surface!.w >= o.top!.w && t.surface!.d >= o.top!.d)).toBe(true);
    }
    // Trophies and lamps are among them (the request).
    expect(TOPS.map((o) => o.id)).toEqual(expect.arrayContaining(['top_trophy', 'top_lamp']));
  });

  it('an object needs a table: never on the floor, never on a table that is not one', () => {
    const g = game();
    expect(canPlace(g.state.office, 'top_lamp', 3, 3, 0)).toBe('needs_table');
    expect(err(g.dispatch({ type: 'buy_item', defId: 'top_lamp', x: 3, z: 3, rot: 0 }))).toBe('place_needs_table');
    const plant = g.state.office.items.find((i) => i.defId === 'plant_small')!;
    expect(err(g.dispatch({ type: 'buy_item', defId: 'top_lamp', x: 0, z: 0, rot: 0, on: { host: plant.uid, sx: 0, sz: 0 } }))).toBe('place_no_surface');
    expect(err(g.dispatch({ type: 'buy_item', defId: 'top_lamp', x: 0, z: 0, rot: 0, on: { host: 'nope', sx: 0, sz: 0 } }))).toBe('place_no_surface');
  });

  it('several objects share a table without overlapping, inside its top', () => {
    const g = game();
    const t = buy(g, 'display_table'); // 4×2 slots
    const a = putOn(g, 'top_trophy', t.uid); // 2×2
    const b = putOn(g, 'top_plant', t.uid); // 1×1
    const c = putOn(g, 'top_vase', t.uid);
    expect(topsOn(g.state.office, t.uid).map((i) => i.uid)).toEqual([a.uid, b.uid, c.uid]);
    expect(a.on).toEqual({ host: t.uid, sx: 0, sz: 0 });
    // A second 2×2 piece still fits in the last free square? No: b and c took part of it.
    expect(canPlaceTop(g.state.office, 'top_lamp', { host: t.uid, sx: 2, sz: 0 }, 0)).toBe('overlap');
    expect(canPlaceTop(g.state.office, 'top_lamp', { host: t.uid, sx: 3, sz: 0 }, 0)).toBe('off_surface');
    expect(canPlaceTop(g.state.office, 'top_plant', { host: t.uid, sx: 0.5, sz: 0 }, 0)).toBe('off_surface');
    expect(err(g.dispatch({ type: 'buy_item', defId: 'top_plant', x: 0, z: 0, rot: 0, on: { host: t.uid, sx: 0, sz: 1 } }))).toBe('place_overlap');
    // Fill it up, then it is full.
    putOn(g, 'top_figure', t.uid); putOn(g, 'top_plant', t.uid);
    expect(freeTopSpot(g.state.office, 'top_plant', t.uid)).toBeNull();
    // No two objects share a slot.
    const cells = new Set<string>();
    for (const o of topsOn(g.state.office, t.uid)) {
      const d = getItemDef(o.defId).top!;
      for (let i = 0; i < d.w; i++) for (let j = 0; j < d.d; j++) {
        const k = `${o.on!.sx + i},${o.on!.sz + j}`;
        expect(cells.has(k)).toBe(false);
        cells.add(k);
      }
    }
    expect(cells.size).toBe(8);
  });

  it('objects stand exactly on the top (height of the table) and turn with it', () => {
    const g = game();
    const t = buy(g, 'console_table');
    const o = putOn(g, 'top_frame', t.uid);
    const at = topPlacement(g.state.office, o)!;
    expect(at.y).toBe(getItemDef('console_table').surface!.h);
    // The centre of the object is inside the table's footprint.
    const rs = t.rot % 2 ? { w: 1, d: 3 } : { w: 3, d: 1 };
    expect(at.cx > t.x && at.cx < t.x + rs.w && at.cz > t.z && at.cz < t.z + rs.d).toBe(true);
    expect(at.rot).toBe(((t.rot + o.rot) % 4));
  });

  it('a table carries its objects when moved or turned; objects move between tables', () => {
    const g = game();
    const t1 = buy(g, 'display_table');
    const t2 = buy(g, 'coffee_table');
    const lamp = putOn(g, 'top_lamp', t1.uid);
    const before = topPlacement(g.state.office, lamp)!;
    // Move the table somewhere else.
    let moved = false;
    for (let z = 0; z < g.state.office.d && !moved; z++) for (let x = 0; x < g.state.office.w && !moved; x++)
      if ((x !== t1.x || z !== t1.z) && canPlace(g.state.office, 'display_table', x, z, 1, t1.uid) === null) moved = g.dispatch({ type: 'move_item', uid: t1.uid, x, z, rot: 1 }).ok;
    expect(moved).toBe(true);
    const l = g.state.office.items.find((i) => i.uid === lamp.uid)!;
    expect(l.on!.host).toBe(t1.uid);
    expect([l.x, l.z]).toEqual([t1.x, t1.z]);
    const after = topPlacement(g.state.office, l)!;
    expect(after).not.toEqual(before);
    expect(after.rot).toBe(1);
    // To the other table.
    const spot = freeTopSpot(g.state.office, 'top_lamp', t2.uid)!;
    expect(g.dispatch({ type: 'move_item', uid: lamp.uid, x: 0, z: 0, rot: 0, on: spot }).ok).toBe(true);
    expect(topsOn(g.state.office, t1.uid)).toHaveLength(0);
    expect(topsOn(g.state.office, t2.uid).map((i) => i.uid)).toEqual([lamp.uid]);
    // Turning a non-rotatable object is refused; a rotatable one turns.
    expect(err(g.dispatch({ type: 'move_item', uid: lamp.uid, x: 0, z: 0, rot: 1, on: spot }))).toBe('place_not_rotatable');
    const books = putOn(g, 'top_books', t2.uid);
    expect(g.dispatch({ type: 'move_item', uid: books.uid, x: 0, z: 0, rot: 1, on: freeTopSpot(g.state.office, 'top_books', t2.uid, 1, books.uid)! }).ok).toBe(true);
  });

  it('stored and sold objects are never lost; selling a table keeps what was on it', () => {
    const g = game();
    const t = buy(g, 'display_table');
    const cup = putOn(g, 'top_trophy', t.uid);
    putOn(g, 'top_plant', t.uid);
    // Store one: it goes to the storeroom and can be placed again for free.
    expect(g.dispatch({ type: 'store_item', uid: cup.uid }).ok).toBe(true);
    expect(g.state.office.storage).toEqual([{ defId: 'top_trophy' }]);
    const money = g.state.company.money;
    expect(err(g.dispatch({ type: 'place_stored', defId: 'top_trophy', x: 0, z: 0, rot: 0 }))).toBe('place_needs_table');
    expect(g.dispatch({ type: 'place_stored', defId: 'top_trophy', x: 0, z: 0, rot: 0, on: freeTopSpot(g.state.office, 'top_trophy', t.uid)! }).ok).toBe(true);
    expect(g.state.company.money).toBe(money);
    expect(g.state.office.storage).toBeUndefined();
    // B3 (D-206): any piece can be put away by hand now, except desks (people work there).
    const desk = g.state.office.items.find((i) => getItemDef(i.defId).category === 'desk')!;
    expect(err(g.dispatch({ type: 'store_item', uid: desk.uid }))).toBe('not_storable');
    // Sell the table: both objects go to storage (the table's refund only).
    const before = g.state.company.money;
    expect(g.dispatch({ type: 'sell_item', uid: t.uid }).ok).toBe(true);
    expect(g.state.company.money - before).toBe(Math.round(getItemDef('display_table').price * 0.5));
    expect(g.state.office.items.some((i) => i.on)).toBe(false);
    expect((g.state.office.storage ?? []).map((x) => x.defId).sort()).toEqual(['top_plant', 'top_trophy']);
    // Undo brings the table back with its objects (and empties the storeroom again).
    expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true);
    expect(topsOn(g.state.office, t.uid)).toHaveLength(2);
    expect(g.state.office.storage).toBeUndefined();
    // Selling an object alone refunds half its price.
    const b2 = g.state.company.money;
    const plant = topsOn(g.state.office, t.uid).find((i) => i.defId === 'top_plant')!;
    expect(g.dispatch({ type: 'sell_item', uid: plant.uid }).ok).toBe(true);
    expect(g.state.company.money - b2).toBe(Math.round(getItemDef('top_plant').price * 0.5));
  });

  it('duplicates go on a free place of a table and are paid', () => {
    const g = game();
    const t = buy(g, 'console_table');
    const fig = putOn(g, 'top_figure', t.uid);
    const m = g.state.company.money;
    expect(err(g.dispatch({ type: 'duplicate_item', uid: fig.uid, x: 0, z: 0, rot: 0, on: fig.on! }))).toBe('place_overlap');
    expect(g.dispatch({ type: 'duplicate_item', uid: fig.uid, x: 0, z: 0, rot: 0, on: freeTopSpot(g.state.office, 'top_figure', t.uid)! }).ok).toBe(true);
    expect(m - g.state.company.money).toBe(getItemDef('top_figure').price);
    expect(topsOn(g.state.office, t.uid)).toHaveLength(2);
  });

  it('save, load, export and import keep every object on its table, exactly', () => {
    const g = game();
    const t1 = buy(g, 'display_table');
    const t2 = buy(g, 'coffee_table');
    putOn(g, 'top_trophy', t1.uid); putOn(g, 'top_lamp', t2.uid); putOn(g, 'top_books', t2.uid, 1); putOn(g, 'top_vase', t2.uid);
    const text = serialize(g.state, { gameVersion: 't', savedAt: 'x' });
    const back = deserialize(text);
    expect(back.office.items).toEqual(g.state.office.items);
    expect(back.office.items.every((it) => itemFits(back.office, it))).toBe(true);
    expect(serialize(back, { gameVersion: 't', savedAt: 'x' })).toBe(text);
  });

  it('layouts and moves to a bigger office keep objects on their tables (or store them)', () => {
    const g = game();
    const t = buy(g, 'display_table');
    putOn(g, 'top_trophy', t.uid); putOn(g, 'top_figure', t.uid);
    for (const id of LAYOUTS) {
      const r = g.dispatch({ type: 'apply_layout', layout: id });
      if (!r.ok) continue;
      const host = g.state.office.items.find((i) => i.uid === t.uid)!;
      for (const o of topsOn(g.state.office, t.uid)) { expect([o.x, o.z]).toEqual([host.x, host.z]); expect(itemFits(g.state.office, o)).toBe(true); }
      expect(topsOn(g.state.office, t.uid)).toHaveLength(2);
    }
    // Moving with "store": the table and its objects go to the storeroom together.
    readyToMove(g.state);
    expect(g.dispatch({ type: 'move_office', furniture: 'store' }).ok).toBe(true);
    const stored = (g.state.office.storage ?? []).map((x) => x.defId);
    expect(stored).toEqual(expect.arrayContaining(['display_table', 'top_trophy', 'top_figure']));
    expect(g.state.office.items.some((i) => i.on)).toBe(false);
  });

  it('a broken reference (table missing) is repaired to the storeroom, never lost or floating', () => {
    const g = game();
    const t = buy(g, 'display_table');
    putOn(g, 'top_lamp', t.uid);
    g.state.office.items = g.state.office.items.filter((i) => i.uid !== t.uid); // as an edited save might
    expect(syncTops(g.state.office)).toBe(1);
    expect(g.state.office.items.some((i) => i.on)).toBe(false);
    expect(g.state.office.storage).toEqual([{ defId: 'top_lamp' }]);
  });

  it('no dominance: an object never gives more atmosphere per coin than the cheapest plant, and the table takes floor', () => {
    const best = Math.max(...ITEMS.filter((d) => d.layer === 'solid' && d.category === 'plant').map((d) => (d.effects?.ambiance ?? 0) / d.price));
    for (const o of TOPS) expect((o.effects?.ambiance ?? 0) / o.price).toBeLessThanOrEqual(best);
    // Diminishing returns hold: a table full of objects is a nice touch, not a new economy.
    const g = game();
    const base = officeEffects(g.state.office).ambiance;
    const t = buy(g, 'console_table');
    while (freeTopSpot(g.state.office, 'top_plant', t.uid)) putOn(g, 'top_plant', t.uid);
    const gain = ambianceLevel(officeEffects(g.state.office).ambiance) - ambianceLevel(base);
    expect(gain).toBeGreaterThan(0);
    expect(gain).toBeLessThan(0.5);
  });
});
