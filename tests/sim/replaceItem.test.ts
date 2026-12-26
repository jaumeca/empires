import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { canPlace, getItemDef, SELL_REFUND } from '../../src/sim/systems/office';
import type { PlacedItem, Rot } from '../../src/sim/model/state';

/**
 * D-214: «Cambiar por este» — a placed piece swapped for another of the same kind in its place.
 * It costs exactly what selling it and buying the other would, and it is one step of the editor's history.
 */
function game(money = 100000) {
  const g = new Game(createNewGame(5));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = money;
  return g;
}
function buy(g: Game, defId: string): PlacedItem {
  const s = g.state;
  for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3] as Rot[]) {
    if (!getItemDef(defId).rotatable && rot) continue;
    if (canPlace(s.office, defId, x, z, rot) === null && g.dispatch({ type: 'buy_item', defId, x, z, rot }).ok) return s.office.items[s.office.items.length - 1]!;
  }
  throw new Error(`no room for ${defId}`);
}
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);
const snap = (g: Game) => JSON.stringify({ items: g.state.office.items, money: g.state.company.money });

describe('replace_item (D-214)', () => {
  it('swaps a piece in place for the price difference, keeping its uid and spot', () => {
    const g = game();
    const p = buy(g, 'plant_small');
    const { uid, x, z } = p;
    const money = g.state.company.money;
    expect(g.dispatch({ type: 'replace_item', uid, defId: 'plant_tall' }).ok).toBe(true);
    const it = g.state.office.items.find((i) => i.uid === uid)!;
    expect([it.defId, it.x, it.z]).toEqual(['plant_tall', x, z]);
    expect(g.state.company.money).toBe(money - (getItemDef('plant_tall').price - Math.round(getItemDef('plant_small').price * SELL_REFUND)));
  });

  it('costs the same as selling and buying again (no cheaper path, no dearer one)', () => {
    const a = game(), b = game();
    const pa = buy(a, 'plant_small'), pb = buy(b, 'plant_small');
    a.dispatch({ type: 'replace_item', uid: pa.uid, defId: 'plant_tall' });
    b.dispatch({ type: 'sell_item', uid: pb.uid });
    b.dispatch({ type: 'buy_item', defId: 'plant_tall', x: pb.x, z: pb.z, rot: 0 });
    expect(a.state.company.money).toBe(b.state.company.money);
  });

  it('is undone in one step, exactly', () => {
    const g = game();
    const p = buy(g, 'plant_small');
    const before = snap(g);
    expect(g.dispatch({ type: 'replace_item', uid: p.uid, defId: 'plant_tall' }).ok).toBe(true);
    expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true);
    expect(snap(g)).toBe(before);
  });

  it('refuses another kind, the same model, a piece that does not fit, or too little money', () => {
    const g = game();
    const p = buy(g, 'plant_small');
    expect(err(g.dispatch({ type: 'replace_item', uid: p.uid, defId: 'plant_small' }))).toBe('already_mounted');
    expect(err(g.dispatch({ type: 'replace_item', uid: p.uid, defId: 'sofa' }))).toBe('not_same_kind'); // a sofa is not a plant
    expect(err(g.dispatch({ type: 'replace_item', uid: 'nope', defId: 'plant_tall' }))).toBe('unknown_item');
    g.state.company.money = 0;
    expect(err(g.dispatch({ type: 'replace_item', uid: p.uid, defId: 'monstera' }))).toBe('not_enough_money');
  });

  it('a bigger model must fit where the old one stood', () => {
    const g = game();
    const cactus = buy(g, 'cactus_pot');
    const r = g.dispatch({ type: 'replace_item', uid: cactus.uid, defId: 'plant_small' });
    if (!r.ok) expect(r.error).toMatch(/^place_/);
    else expect(canPlace(g.state.office, 'plant_small', cactus.x, cactus.z, 0, cactus.uid)).toBeNull();
  });

  it('a desk goes through replace_desk (owner and gear stay)', () => {
    const g = game();
    const d = g.state.office.items.find((i) => getItemDef(i.defId).category === 'desk')!;
    const r = g.dispatch({ type: 'replace_item', uid: d.uid, defId: 'plant_tall' });
    expect(err(r)).toBe('not_a_desk');
  });
});
