import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { OFFICE_SIZES } from '../../src/content/officeSizes';
import { getItemDef } from '../../src/content/officeItems';
import { SIM_CONFIG } from '../../src/sim/config';
import { movable, moveReason, movesDay } from '../../src/sim/systems/moves';
import { unlockAll } from '../../src/sim/systems/progress';
import { SELL_REFUND } from '../../src/sim/systems/office';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { SimEvent } from '../../src/sim/core/events';
import type { GameState } from '../../src/sim/model/state';

/** Prerelease 1 (D-132): staged moves — proposed when needed, never insisted on. */
function game(money = 0) {
  const g = new Game(createNewGame(1));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = money;
  return g;
}
/** Adds `n` employees (copies of the founder with their own ids): only the head count matters here. */
function staff(s: GameState, n: number) {
  const f = s.empirians[0]!;
  for (let i = 0; i < n; i++) s.empirians.push({ ...structuredClone(f), id: `X${i}` });
}
function releases(s: GameState, n: number) {
  for (let i = 0; i < n; i++) s.projects.push({ ...structuredClone(s.projects[0] ?? {}), id: `P${i}`, result: { averageScore: 7 } } as never);
}
const day = (s: GameState) => { const ev: SimEvent[] = []; movesDay(s, (e) => ev.push(e)); return ev; };
const comfy = (to: keyof typeof OFFICE_SIZES) => Math.ceil(OFFICE_SIZES[to].price * SIM_CONFIG.moves.moneyFactor) + 1;

describe('move proposals', () => {
  it('only when the team is full or the studio has outgrown the place, and with money to spare', () => {
    const g = game(comfy('studio'));
    expect(moveReason(g.state)).toBeNull(); // a founder alone, nothing released
    staff(g.state, OFFICE_SIZES.room.maxEmployees);
    expect(moveReason(g.state)).toBe('team');
    g.state.company.money = OFFICE_SIZES.studio.price; // could pay, but it would be the last euro
    expect(moveReason(g.state)).toBeNull();
    const h = game(comfy('studio'));
    releases(h.state, SIM_CONFIG.moves.successGames.room);
    expect(moveReason(h.state)).toBeNull(); // a founder working alone is not pushed into a bigger rent
    staff(h.state, 1);
    expect(moveReason(h.state)).toBe('success');
  });

  it('is proposed once, postponing asks again later, and a declined stage is never proposed again', () => {
    const g = game(comfy('studio'));
    staff(g.state, OFFICE_SIZES.room.maxEmployees);
    const ev = day(g.state);
    expect(ev.map((e) => e.type)).toContain('move_proposed');
    expect(g.state.office.moveOffer).toMatchObject({ to: 'studio', reason: 'team' });
    expect(day(g.state)).toEqual([]); // no second proposal while one is open
    expect(g.dispatch({ type: 'answer_move', answer: 'postpone' }).ok).toBe(true);
    expect(g.state.office.moveOffer).toBeUndefined();
    expect(day(g.state)).toEqual([]);
    g.state.day += SIM_CONFIG.moves.postponeDays;
    expect(day(g.state).map((e) => e.type)).toContain('move_proposed');
    expect(g.dispatch({ type: 'answer_move', answer: 'decline' }).ok).toBe(true);
    for (let i = 0; i < 400; i++) { g.state.day++; expect(day(g.state)).toEqual([]); }
    expect(g.dispatch({ type: 'answer_move', answer: 'decline' })).toEqual({ ok: false, error: 'no_move_offer' });
    // Declining never closes the door: the player can still move by hand.
    expect(g.dispatch({ type: 'move_office', furniture: 'keep' }).ok).toBe(true);
    expect(g.state.office.size).toBe('studio');
  });

  it('a proposal for a stage already reached by hand disappears', () => {
    const g = game(comfy('studio'));
    staff(g.state, OFFICE_SIZES.room.maxEmployees);
    day(g.state);
    expect(g.dispatch({ type: 'expand_office' }).ok).toBe(true);
    expect(g.state.office.moveOffer).toBeUndefined();
  });

  it('runs inside the daily simulation', () => {
    const g = game(comfy('studio') + 20000); // a cushion for the days' expenses
    staff(g.state, OFFICE_SIZES.room.maxEmployees);
    const start = g.state.day;
    while (g.state.day < start + 2) g.tick();
    expect(g.state.office.moveOffer?.to).toBe('studio');
  });
});

describe('moving', () => {
  it('keeps everything, stores or sells only the movable furniture, and changes the building', () => {
    for (const how of ['keep', 'store', 'sell'] as const) {
      const g = game(100000);
      const before = g.state.office.items.map((i) => i.defId);
      const movables = g.state.office.items.filter(movable);
      expect(movables.length).toBeGreaterThan(0);
      const refund = movables.reduce((a, i) => a + Math.round(getItemDef(i.defId).price * SELL_REFUND), 0);
      const people = JSON.stringify(g.state.empirians);
      expect(g.dispatch({ type: 'move_office', furniture: how }).ok).toBe(true);
      expect(g.state.office.size).toBe('studio');
      expect(g.state.office.moves).toBe(1);
      expect(JSON.stringify(g.state.empirians)).toBe(people);
      // Desks (with their computers and chairs) and the showcase shelf always come along.
      expect(g.state.office.items.some((i) => i.defId === 'desk_basic' && i.mounts)).toBe(true);
      expect(g.state.office.items.some((i) => getItemDef(i.defId).showcase)).toBe(true);
      if (how === 'keep') expect(g.state.office.items.map((i) => i.defId)).toEqual(before);
      else expect(g.state.office.items.some(movable)).toBe(false);
      expect((g.state.office.storage ?? []).length).toBe(how === 'store' ? movables.length : 0);
      expect(g.state.company.money).toBe(100000 - OFFICE_SIZES.studio.price + (how === 'sell' ? refund : 0));
      expect(g.state.office.style).toBeDefined();
    }
  });

  it('stored furniture is placed again for free, where it fits', () => {
    const g = game(100000);
    g.dispatch({ type: 'move_office', furniture: 'store' });
    const money = g.state.company.money;
    const n = g.state.office.storage!.length;
    expect(g.dispatch({ type: 'place_stored', defId: 'nope', x: 0, z: 0, rot: 0 })).toEqual({ ok: false, error: 'not_stored' });
    expect(g.dispatch({ type: 'place_stored', defId: 'plant_small', x: 999, z: 0, rot: 0 }).ok).toBe(false);
    expect(g.dispatch({ type: 'place_stored', defId: 'plant_small', x: 13, z: 9, rot: 0 }).ok).toBe(true);
    expect(g.state.company.money).toBe(money);
    expect(g.state.office.storage?.length ?? 0).toBe(n - 1);
    expect(g.state.office.items.some((i) => i.defId === 'plant_small' && i.x === 13)).toBe(true);
  });

  it('rejects bad answers and survives a save round-trip', () => {
    const g = game(comfy('studio'));
    expect(g.dispatch({ type: 'move_office', furniture: 'burn' as never })).toEqual({ ok: false, error: 'bad_choice' });
    expect(g.dispatch({ type: 'answer_move', answer: 'maybe' as never })).toEqual({ ok: false, error: 'bad_choice' });
    staff(g.state, OFFICE_SIZES.room.maxEmployees);
    day(g.state);
    g.dispatch({ type: 'move_office', furniture: 'store' });
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(back.office.storage).toEqual(g.state.office.storage);
    expect(back.office.size).toBe('studio');
  });

  it('an older save keeps its room as it was', () => {
    const s = createNewGame(1);
    s.office.w = 10; s.office.d = 8; // a 10 × 8 room from before Prerelease 1
    const back = deserialize(serialize(s, { gameVersion: 't', savedAt: 'x' }));
    expect([back.office.w, back.office.d]).toEqual([10, 8]);
    const g = new Game(back);
    g.state.company.money = 100000;
    expect(g.dispatch({ type: 'expand_office' }).ok).toBe(true);
    expect([g.state.office.w, g.state.office.d]).toEqual([OFFICE_SIZES.studio.w, OFFICE_SIZES.studio.d]);
  });
});
