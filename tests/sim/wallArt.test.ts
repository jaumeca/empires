import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, SCHEMA_VERSION } from '../../src/sim/state';
import { canPlace, footprintCells, freeWallSpot, itemFits, officeEffects, rehangWallArt, wallSpan } from '../../src/sim/systems/office';
import { getItemDef, ITEMS } from '../../src/content/officeItems';
import { stageWindows } from '../../src/content/officeShell';
import { checksum, deserialize, serialize } from '../../src/sim/save/save';
import { applyLayout } from '../../src/sim/systems/layouts';
import { readyToMove } from '../helpers/moves';
import type { Office } from '../../src/sim/model/state';

/**
 * AJ4 (D-216): the rocket poster and the cork board were drawn as part of the walls, so Decorate could not touch them.
 * Now they are furniture on a 'wall' layer: moved, swapped, stored, sold and copied like the rest, never on a window.
 */
function newGame(money = 200000) {
  const g = new Game(createNewGame(1));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.state.company.money = money;
  return g;
}
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);
const wallItems = (o: Office) => o.items.filter((i) => getItemDef(i.defId).layer === 'wall');
const byDef = (g: Game, defId: string) => g.state.office.items.find((i) => i.defId === defId)!;

describe('wall art (AJ4, D-216)', () => {
  it('a new studio has the poster on the back wall and the cork board on the left wall, as before, both valid', () => {
    const g = newGame();
    const poster = byDef(g, 'wall_poster'), cork = byDef(g, 'wall_cork');
    expect(wallSpan(getItemDef(poster.defId), poster.x, poster.z, poster.rot)).toEqual({ wall: 'back', from: 0, to: 1 });
    expect(wallSpan(getItemDef(cork.defId), cork.x, cork.z, cork.rot)).toEqual({ wall: 'left', from: 1, to: 2 });
    for (const it of wallItems(g.state.office)) expect(itemFits(g.state.office, it)).toBe(true);
  });

  it('pictures take no floor and change nothing in the economy (no effects, no upkeep)', () => {
    for (const d of ITEMS.filter((x) => x.layer === 'wall')) {
      expect(footprintCells(d, 0, 0, 0)).toEqual([]);
      expect(d.effects ?? {}).toEqual({});
      expect(d.upkeep ?? 0).toBe(0);
    }
    const g = newGame();
    const before = officeEffects(g.state.office);
    g.state.office.items = g.state.office.items.filter((i) => getItemDef(i.defId).layer !== 'wall');
    expect(officeEffects(g.state.office)).toEqual(before);
  });

  it('they hang only on a wall, inside it, never on a window or over another picture', () => {
    const g = newGame();
    const o = g.state.office;
    const poster = byDef(g, 'wall_poster');
    expect(canPlace(o, 'wall_frame', 4, 3, 0)).toBe('needs_wall'); // the middle of the room
    expect(canPlace(o, 'wall_frame', 3, 0, 1)).toBe('needs_wall'); // turned toward the left wall but not on it
    expect(canPlace(o, 'wall_frame', o.w - 1, 0, 0)).toBe('out_of_bounds');
    expect(canPlace(o, 'wall_frame', poster.x + 1, 0, 0)).toBe('overlap');
    expect(canPlace(o, 'wall_frame', 0, 0, 1)).toBe('overlap'); // the corner is shared by both walls (the poster is there)
    // The first room's window: [start, width] in voxels along the back wall.
    const [start, width] = stageWindows('room', o.w * 6, o.d * 6).back[0]!;
    const onWindow = Math.floor((start + width / 2) / 6);
    expect(canPlace(o, 'wall_frame', onWindow, 0, 0)).toBe('on_window');
    expect(canPlace(o, 'wall_frame', 3, 0, 0)).toBeNull();
    expect(canPlace(o, 'wall_frame', 0, 5, 1)).toBeNull();
  });

  it('a picture can stand above furniture: it does not block anything on the floor', () => {
    const g = newGame();
    // The desk at the back wall (x 2..5, z 0..1) stays where it is with a picture above it.
    expect(g.dispatch({ type: 'buy_item', defId: 'wall_frame', x: 3, z: 0, rot: 0 }).ok).toBe(true);
    for (const it of g.state.office.items) expect(itemFits(g.state.office, it)).toBe(true);
  });

  it('moved along a wall and to the other wall; a bad place is refused and nothing changes', () => {
    const g = newGame();
    const poster = byDef(g, 'wall_poster');
    expect(g.dispatch({ type: 'move_item', uid: poster.uid, x: 4, z: 0, rot: 0 }).ok).toBe(true);
    expect([byDef(g, 'wall_poster').x, byDef(g, 'wall_poster').z]).toEqual([4, 0]);
    expect(g.dispatch({ type: 'move_item', uid: poster.uid, x: 0, z: 5, rot: 1 }).ok).toBe(true);
    expect(byDef(g, 'wall_poster').rot).toBe(1);
    const snap = JSON.stringify(g.state.office);
    expect(err(g.dispatch({ type: 'move_item', uid: poster.uid, x: 5, z: 4, rot: 0 }))).toBe('place_needs_wall');
    expect(JSON.stringify(g.state.office)).toBe(snap);
  });

  it('swapped for another picture in place, stored and placed again, sold, and copied', () => {
    const g = newGame();
    const poster = byDef(g, 'wall_poster');
    const money0 = g.state.company.money;
    expect(g.dispatch({ type: 'replace_item', uid: poster.uid, defId: 'wall_frame' }).ok).toBe(true);
    expect(g.state.office.items.some((i) => i.defId === 'wall_frame' && i.x === 0 && i.z === 0 && i.rot === 0)).toBe(true);
    expect(g.state.company.money).toBeLessThan(money0);
    // Never swapped for something that is not a picture (same kind of thing only).
    const frame = byDef(g, 'wall_frame');
    expect(err(g.dispatch({ type: 'replace_item', uid: frame.uid, defId: 'poster_pixel' }))).toBe('not_same_kind');
    // Stored, then back on another wall for free.
    const cork = byDef(g, 'wall_cork');
    expect(g.dispatch({ type: 'store_item', uid: cork.uid }).ok).toBe(true);
    expect(g.state.office.storage).toEqual([{ defId: 'wall_cork' }]);
    const m1 = g.state.company.money;
    expect(g.dispatch({ type: 'place_stored', defId: 'wall_cork', x: 3, z: 0, rot: 0 }).ok).toBe(true);
    expect(g.state.company.money).toBe(m1);
    // Copied next to itself, then sold (half its price back).
    expect(g.dispatch({ type: 'duplicate_item', uid: byDef(g, 'wall_cork').uid, x: 0, z: 4, rot: 1 }).ok).toBe(true);
    expect(g.state.office.items.filter((i) => i.defId === 'wall_cork')).toHaveLength(2);
    const m2 = g.state.company.money;
    expect(g.dispatch({ type: 'sell_item', uid: byDef(g, 'wall_cork').uid }).ok).toBe(true);
    expect(g.state.company.money).toBe(m2 + Math.round(getItemDef('wall_cork').price * 0.5));
  });

  it('a ready-made layout leaves the pictures where they hang', () => {
    const g = newGame();
    const before = JSON.stringify(wallItems(g.state.office));
    expect(applyLayout(g.state.office, 'zones')).toBeNull();
    expect(JSON.stringify(wallItems(g.state.office))).toBe(before);
  });

  it('moving to a building with other windows: a picture on a new window moves along the walls (or to the storeroom)', () => {
    for (const how of ['keep', 'store', 'sell'] as const) {
      const g = newGame();
      readyToMove(g.state);
      expect(g.dispatch({ type: 'move_office', furniture: how })).toEqual({ ok: true });
      for (const it of g.state.office.items) expect(itemFits(g.state.office, it)).toBe(true);
    }
    // Hung on the studio's first window spot by hand (an old layout), then put right.
    const g = newGame();
    readyToMove(g.state);
    g.dispatch({ type: 'move_office', furniture: 'keep' });
    const o = g.state.office;
    const [start] = stageWindows(o.size, o.w * 6, o.d * 6).back[0]!;
    const poster = o.items.find((i) => i.defId === 'wall_poster')!;
    Object.assign(poster, { x: Math.floor(start / 6) + 1, z: 0, rot: 0 });
    expect(itemFits(o, poster)).toBe(false);
    rehangWallArt(o);
    expect(o.items.includes(poster) ? itemFits(o, poster) : (o.storage ?? []).some((s) => s.defId === 'wall_poster')).toBe(true);
  });

  it('a full wall: no free spot anywhere means it goes to the storeroom, never lost', () => {
    const g = newGame();
    const o = g.state.office;
    const poster = o.items.find((i) => i.defId === 'wall_poster')!;
    Object.assign(poster, { x: 5, z: 3, rot: 0 }); // knocked off the wall
    // Fill every free stretch of both walls with frames.
    for (let spot = freeWallSpot(o, 'wall_frame', poster.uid); spot; spot = freeWallSpot(o, 'wall_frame', poster.uid)) o.items.push({ uid: `F-${o.items.length}`, defId: 'wall_frame', ...spot });
    rehangWallArt(o);
    expect(o.items.includes(poster)).toBe(false);
    expect((o.storage ?? []).some((s) => s.defId === 'wall_poster')).toBe(true);
  });

  it('an older save (schema 17) gets both pictures as its own furniture, once, and round-trips', () => {
    const g = newGame();
    g.state.office.items = g.state.office.items.filter((i) => getItemDef(i.defId).layer !== 'wall');
    const f = JSON.parse(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    f.schemaVersion = 17; f.state.schemaVersion = 17;
    f.checksum = checksum(JSON.stringify(f.state));
    const back = deserialize(JSON.stringify(f));
    expect(back.schemaVersion).toBe(SCHEMA_VERSION);
    expect(wallItems(back.office).map((i) => [i.defId, i.x, i.z, i.rot])).toEqual([['wall_poster', 0, 0, 0], ['wall_cork', 0, 1, 1]]);
    const uids = back.office.items.map((i) => i.uid);
    expect(new Set(uids).size).toBe(uids.length);
    for (const it of back.office.items) expect(itemFits(back.office, it)).toBe(true);
    expect(back.nextId).toBe(g.state.nextId + 2);
    expect(deserialize(serialize(back, { gameVersion: 't', savedAt: 'y' }))).toEqual(back);
  });

  it('an older save whose walls are taken where they hung gets them elsewhere on the walls (or in the storeroom)', () => {
    const g = newGame();
    g.state.office.items = g.state.office.items.filter((i) => getItemDef(i.defId).layer !== 'wall');
    g.state.office.items.push({ uid: 'X-1', defId: 'wall_frame', x: 0, z: 0, rot: 0 });
    const f = JSON.parse(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    f.schemaVersion = 17; f.state.schemaVersion = 17;
    f.checksum = checksum(JSON.stringify(f.state));
    const back = deserialize(JSON.stringify(f));
    expect(back.office.items.filter((i) => i.defId === 'wall_poster' || i.defId === 'wall_cork')).toHaveLength(2);
    for (const it of back.office.items) expect(itemFits(back.office, it)).toBe(true);
  });
});
