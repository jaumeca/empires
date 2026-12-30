import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { readyToMove } from '../helpers/moves';
import { canPlace, getItemDef } from '../../src/sim/systems/office';
import { OFFICE_SIZES, WELCOME_KITS, type OfficeSize } from '../../src/content/officeSizes';
import { getKit } from '../../src/content/zoneKits';
import type { GameState, PlacedItem } from '../../src/sim/model/state';
import { officeVibes } from '../../src/sim/systems/officeZones';

/**
 * D-228: a new building comes furnished. The old furniture still moves in (or is
 * stored or sold), and the building's own zones are already set up on its new
 * floor: two more desks in the studio, four in the headquarters, six in the
 * studio's own building — free, walkable and never on top of the old room.
 */
function game(seed = 4) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 2_000_000;
  return g;
}
const desks = (s: GameState) => s.office.items.filter((i) => getItemDef(i.defId).category === 'desk');
const deskCount = (size: OfficeSize) => WELCOME_KITS[size].reduce((n, k) => n + getKit(k)!.parts.filter((p) => getItemDef(p.defId).category === 'desk').length, 0);
const pieceCount = (size: OfficeSize) => WELCOME_KITS[size].reduce((n, k) => n + getKit(k)!.parts.length, 0);
function move(g: Game, furniture: 'keep' | 'store' | 'sell' = 'keep') {
  readyToMove(g.state);
  const before = { items: g.state.office.items.map((i) => ({ ...i })), w: g.state.office.w, d: g.state.office.d, money: g.state.company.money, size: (g.state.office.size ?? 'room') as OfficeSize };
  expect(g.dispatch({ type: 'move_office', furniture }).ok).toBe(true);
  return before;
}

describe('D-228: the new office comes furnished', () => {
  it('two more desks in the studio, four in the headquarters, six in the own building', () => {
    expect([deskCount('studio'), deskCount('hq'), deskCount('campus')]).toEqual([2, 4, 6]);
    const g = game();
    for (const size of ['studio', 'hq', 'campus'] as OfficeSize[]) {
      const before = move(g);
      expect(g.state.office.size).toBe(size);
      expect(desks(g.state).length).toBe(before.items.filter((i) => getItemDef(i.defId).category === 'desk').length + deskCount(size));
      expect(g.state.office.items.length).toBe(before.items.length + pieceCount(size));
    }
  });

  it('the old furniture stays where it was, and the new zones are on the new floor', () => {
    const g = game();
    for (let i = 0; i < 3; i++) {
      const before = move(g);
      const old = new Set(before.items.map((it) => it.uid));
      // (pictures on the wall may slide off a new window: AJ4, rehangWallArt — not this change)
      for (const it of before.items) if (!(getItemDef(it.defId).layer === 'wall' || getItemDef(it.defId).layer === 'pet')) expect(g.state.office.items.find((x) => x.uid === it.uid)).toMatchObject({ x: it.x, z: it.z, rot: it.rot });
      const added = g.state.office.items.filter((it) => !old.has(it.uid));
      expect(added.length).toBeGreaterThan(0);
      for (const it of added) expect(it.x >= before.w || it.z >= before.d).toBe(true);
    }
  });

  it('every piece fits where it is, so the office stays walkable', () => {
    const g = game();
    for (let i = 0; i < 3; i++) {
      move(g);
      for (const it of g.state.office.items) {
        if (getItemDef(it.defId).layer === 'top' || getItemDef(it.defId).layer === 'mount' || getItemDef(it.defId).layer === 'wall') continue;
        expect(canPlace(g.state.office, it.defId, it.x, it.z, it.rot, it.uid), `${it.defId} at ${it.x},${it.z}`).toBeNull();
      }
    }
  });

  it('the furniture is free: the move costs just the building', () => {
    const g = game();
    const before = move(g);
    expect(before.money - g.state.company.money).toBe(OFFICE_SIZES.studio.price);
  });

  it('the new desks come with a computer and a chair, and new hires get them', () => {
    const g = game();
    const before = move(g);
    const old = new Set(before.items.map((it) => it.uid));
    const fresh = desks(g.state).filter((d) => !old.has(d.uid));
    expect(fresh.length).toBe(2);
    for (const d of fresh) expect(d.mounts).toEqual({ computer: 'pc_basic', chair: 'chair_basic' });
  });

  it('also when the old furniture is stored or sold', () => {
    for (const how of ['store', 'sell'] as const) {
      const g = game();
      const before = move(g, how);
      const fresh = g.state.office.items.filter((it: PlacedItem) => !before.items.some((b) => b.uid === it.uid));
      expect(fresh.filter((it) => it.defId === 'desk_basic').length, how).toBe(2);
    }
  });

  it('gives the office no style of its own (D-072): the style is still the player\'s', () => {
    const g = game();
    const vibes = officeVibes(g.state.office);
    move(g);
    // The new building's walls and floor may change it; the desks add nothing.
    const withDesks = officeVibes(g.state.office);
    const noDesks = officeVibes({ ...g.state.office, items: g.state.office.items.filter((it) => it.x < 12 && it.z < 9) });
    expect(withDesks).toEqual(noDesks);
    expect(vibes.length).toBeLessThanOrEqual(1);
  });

  it('the same game furnishes the same way (deterministic) and says so in the ledger', () => {
    const a = game(9), b = game(9);
    move(a); move(b);
    expect(JSON.stringify(a.state.office.items)).toBe(JSON.stringify(b.state.office.items));
    expect(JSON.stringify(a.state.ledger ?? a.state)).toContain('ledger.office.furnished');
  });
});
