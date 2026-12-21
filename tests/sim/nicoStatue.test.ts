import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { canPlace, getItemDef } from '../../src/sim/systems/office';
import { deserialize, serialize } from '../../src/sim/save/save';
import { es } from '../../src/i18n/es';
import { en } from '../../src/i18n/en';
import type { Rot } from '../../src/sim/model/state';

/** 0.43.0: «Estatua de Nico» — a decoration like any other (buy, place, move, turn, sell, save). */
describe('Estatua de Nico', () => {
  it('is a decoration (not a character), named exactly «Estatua de Nico»', () => {
    const d = getItemDef('nico_statue');
    expect(d.category).toBe('decor');
    expect(d.layer).toBe('solid');
    expect(d.rotatable).toBe(true);
    expect((es as Record<string, string>)['item.nico_statue.name']).toBe('Estatua de Nico');
    expect((en as Record<string, string>)['item.nico_statue.name']).toBeTruthy();
  });

  it('buy, move, turn, save, load and sell like the rest of the furniture', () => {
    const g = new Game(createNewGame(11));
    g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
    g.dispatch({ type: 'tutorial', action: 'skip' });
    unlockAll(g.state);
    g.state.company.money = 10000;
    const spots: { x: number; z: number; rot: Rot }[] = [];
    for (let z = 0; z < g.state.office.d; z++) for (let x = 0; x < g.state.office.w; x++) for (const rot of [0, 1, 2, 3] as Rot[]) if (canPlace(g.state.office, 'nico_statue', x, z, rot) === null) spots.push({ x, z, rot });
    expect(spots.length).toBeGreaterThan(2);
    const m = g.state.company.money;
    expect(g.dispatch({ type: 'buy_item', defId: 'nico_statue', ...spots[0]! }).ok).toBe(true);
    expect(m - g.state.company.money).toBe(getItemDef('nico_statue').price);
    const it = g.state.office.items.find((i) => i.defId === 'nico_statue')!;
    const other = spots.find((s) => s.x !== it.x && s.rot !== it.rot && canPlace(g.state.office, 'nico_statue', s.x, s.z, s.rot, it.uid) === null)!;
    expect(g.dispatch({ type: 'move_item', uid: it.uid, ...other }).ok).toBe(true);
    expect([it.x, it.z, it.rot]).toEqual([other.x, other.z, other.rot]);
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(back.office.items.find((i) => i.uid === it.uid)).toEqual(it);
    expect(g.dispatch({ type: 'sell_item', uid: it.uid }).ok).toBe(true);
    expect(g.state.office.items.some((i) => i.defId === 'nico_statue')).toBe(false);
  });
});
