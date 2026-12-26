import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { footprintCells, getItemDef } from '../../src/sim/systems/office';
import { ZONE_KITS } from '../../src/content/zoneKits';
import { canPlaceKit, kitCost, kitLock, kitPlacements, kitSize, pieceCost } from '../../src/sim/systems/zoneKits';
import { OFFICE_SIZES } from '../../src/content/officeSizes';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { Office, Rot } from '../../src/sim/model/state';

/** B3 (D-206): ready-made zones — separate pieces, storeroom first, normal prices, undoable. */
function game(money = 1_000_000, all = true) {
  const g = new Game(createNewGame(5));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  if (all) unlockAll(g.state);
  g.state.company.money = money;
  return g;
}
const empty = (size: keyof typeof OFFICE_SIZES = 'studio'): Office => ({ size, w: OFFICE_SIZES[size].w, d: OFFICE_SIZES[size].d, items: [] } as unknown as Office);
const ROTS: Rot[] = [0, 1, 2, 3];
/** First spot where the zone fits. */
function spot(o: Office, kit: string): { x: number; z: number; rot: Rot } | null {
  for (const rot of ROTS) for (let z = 0; z < o.d; z++) for (let x = 0; x < o.w; x++) if (canPlaceKit(o, kit, x, z, rot) === null) return { x, z, rot };
  return null;
}

describe('ready-made zones (B3)', () => {
  it('every zone has about four pieces that stay inside its box at every turn, without overlapping', () => {
    for (const kit of ZONE_KITS) {
      expect(kit.parts.length).toBeGreaterThanOrEqual(4);
      for (const rot of ROTS) {
        const box = kitSize(kit, rot);
        const solid = new Set<string>();
        for (const p of kitPlacements(empty(), kit.id, 0, 0, rot)) {
          const def = getItemDef(p.defId);
          for (const [cx, cz] of footprintCells(def, p.x, p.z, p.rot)) {
            expect(cx, `${kit.id} rot ${rot} ${p.defId}`).toBeGreaterThanOrEqual(0);
            expect(cz).toBeGreaterThanOrEqual(0);
            expect(cx).toBeLessThan(box.w);
            expect(cz).toBeLessThan(box.d);
            if (def.layer === 'solid') { expect(solid.has(`${cx},${cz}`), `${kit.id} ${rot} overlap`).toBe(false); solid.add(`${cx},${cz}`); }
          }
        }
      }
    }
  });

  it('every zone fits an empty first room at all four turns somewhere', () => {
    for (const kit of ZONE_KITS) for (const rot of ROTS) {
      const o = empty('room');
      let ok = false;
      for (let z = 0; z < o.d && !ok; z++) for (let x = 0; x < o.w && !ok; x++) ok = canPlaceKit(o, kit.id, x, z, rot) === null;
      expect(ok, `${kit.id} rot ${rot}`).toBe(true);
    }
  });

  it('places separate pieces at the catalogue price, each movable and sellable on its own, and one undo takes it all back', () => {
    const g = game();
    const before = g.state.company.money, n = g.state.office.items.length;
    const at = spot(g.state.office, 'rest')!;
    expect(at).not.toBeNull();
    const price = kitCost(g.state.office, 'rest');
    expect(price).toBe(['sofa', 'lamp_floor', 'plant_small', 'coffee_table'].reduce((s, id) => s + pieceCost(id), 0));
    expect(g.dispatch({ type: 'place_kit', kit: 'rest', ...at }).ok).toBe(true);
    expect(g.state.company.money).toBe(before - price);
    const added = g.state.office.items.slice(n);
    expect(added.map((i) => i.defId).sort()).toEqual(['coffee_table', 'lamp_floor', 'plant_small', 'sofa']);
    expect(new Set(added.map((i) => i.uid)).size).toBe(4);
    // Each piece is an ordinary item.
    expect(g.dispatch({ type: 'sell_item', uid: added.find((i) => i.defId === 'lamp_floor')!.uid }).ok).toBe(true);
    expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true); // the sale
    expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true); // the whole zone
    expect(g.state.office.items.length).toBe(n);
    expect(g.state.company.money).toBe(before);
  });

  it('uses the storeroom first: those pieces are free and leave the storeroom', () => {
    const g = game();
    g.state.office.storage = [{ defId: 'sofa' }, { defId: 'plant_small' }, { defId: 'bookshelf' }];
    const price = kitCost(g.state.office, 'rest');
    expect(price).toBe(pieceCost('lamp_floor') + pieceCost('coffee_table'));
    const money = g.state.company.money;
    expect(g.dispatch({ type: 'place_kit', kit: 'rest', ...spot(g.state.office, 'rest')! }).ok).toBe(true);
    expect(g.state.company.money).toBe(money - price);
    expect(g.state.office.storage).toEqual([{ defId: 'bookshelf' }]);
  });

  it('refuses without enough money, where it does not fit, or before its time — and changes nothing', () => {
    const g = game(100);
    const snap = JSON.stringify(g.state.office);
    expect(g.dispatch({ type: 'place_kit', kit: 'meeting', ...spot(g.state.office, 'meeting')! })).toMatchObject({ ok: false, error: 'not_enough_money' });
    g.state.company.money = 1e6;
    expect(g.dispatch({ type: 'place_kit', kit: 'meeting', x: 50, z: 50, rot: 0 })).toMatchObject({ ok: false, error: 'place_out_of_bounds' });
    expect(g.dispatch({ type: 'place_kit', kit: 'pets', x: 0, z: 0, rot: 0 })).toMatchObject({ ok: false, error: 'needs_pet' });
    expect(JSON.stringify(g.state.office)).toBe(snap);
    const fresh = game(1e6, false);
    expect(kitLock(fresh.state, 'double_desk')).toBe('needs_team');
  });

  it('a double desk brings two desks with computer and chair, for two people facing each other', () => {
    const g = game();
    Object.assign(g.state.office, { size: 'studio', w: OFFICE_SIZES.studio.w, d: OFFICE_SIZES.studio.d }); // two desks need room
    const n = g.state.office.items.length;
    expect(g.dispatch({ type: 'place_kit', kit: 'double_desk', ...spot(g.state.office, 'double_desk')! }).ok).toBe(true);
    const desks = g.state.office.items.slice(n).filter((i) => getItemDef(i.defId).category === 'desk');
    expect(desks).toHaveLength(2);
    for (const d of desks) expect(d.mounts).toEqual({ computer: 'pc_basic', chair: 'chair_basic' });
    expect(Math.abs(desks[0]!.rot - desks[1]!.rot)).toBe(2);
  });

  it('the pet zone brings the bed and toy that suit the pets', () => {
    const g = game();
    g.state.office.pets = [{ id: 'bigotes', x: 0, z: 0, act: 'rest', joy: 50, energy: 50, adoptedDay: 0 }] as Office['pets'];
    expect(kitLock(g.state, 'pets')).toBeNull();
    expect(kitPlacements(g.state.office, 'pets', 0, 0, 0).map((p) => p.defId)).toEqual(['pet_bed_cat', 'pet_bowl_food', 'pet_bowl_water', 'pet_yarn']);
    g.state.office.pets!.push({ id: 'nico', x: 1, z: 1, act: 'rest', joy: 50, energy: 50, adoptedDay: 0 } as never);
    expect(kitPlacements(g.state.office, 'pets', 0, 0, 0).map((p) => p.defId)).toEqual(['pet_bed_small', 'pet_bowl_food', 'pet_bowl_water', 'pet_ball']);
  });

  it('any piece can be put away by hand (free to place again), except desks; a table takes its objects along', () => {
    const g = game();
    const at = spot(g.state.office, 'rest')!;
    const n = g.state.office.items.length;
    g.dispatch({ type: 'place_kit', kit: 'rest', ...at });
    const sofa = g.state.office.items.slice(n).find((i) => i.defId === 'sofa')!;
    const money = g.state.company.money;
    expect(g.dispatch({ type: 'store_item', uid: sofa.uid }).ok).toBe(true);
    expect(g.state.company.money).toBe(money);
    expect(g.state.office.storage).toEqual([{ defId: 'sofa' }]);
    expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true);
    expect(g.state.office.items.some((i) => i.uid === sofa.uid)).toBe(true);
    expect(g.state.office.storage ?? []).toEqual([]);
  });

  it('a zone counts as decorating for the guide (its step is done)', async () => {
    const { currentStep, stepDone } = await import('../../src/sim/systems/tutorial');
    const g = new Game(createNewGame(5));
    g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
    g.state.company.money = 1e6;
    expect(stepDone(g.state, 'decorate')).toBe(false);
    expect(g.dispatch({ type: 'place_kit', kit: 'rest', ...spot(g.state.office, 'rest')! }).ok).toBe(true);
    expect(stepDone(g.state, 'decorate')).toBe(true);
    expect(currentStep(g.state)).not.toBe('decorate');
  });

  it('is deterministic and survives a save', () => {
    const a = game(), b = game();
    for (const g of [a, b]) g.dispatch({ type: 'place_kit', kit: 'games', ...spot(g.state.office, 'games')! });
    expect(JSON.stringify(a.state.office.items)).toBe(JSON.stringify(b.state.office.items));
    expect(deserialize(serialize(a.state, { gameVersion: 't', savedAt: 'x' })).office.items).toEqual(a.state.office.items);
  });
});
