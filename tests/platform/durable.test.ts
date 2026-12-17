import { describe, expect, it } from 'vitest';
import { chooseStart, NO_MIRROR } from '../../src/platform/durable';
import { SaveManager } from '../../src/platform/saveManager';
import { MemoryStorage } from '../../src/platform/storage';
import { createNewGame } from '../../src/sim/state';
import { serialize } from '../../src/sim/save/save';
import { Game } from '../../src/sim/game';

/** 0.39.0 (D-120): the durable copy of the game — it rescues, it never replaces another game. */
const meta = { gameVersion: '0.39.0', savedAt: '2026-12-17T00:00:00Z' };
const played = (seed: number, name: string, ticks: number) => {
  const g = new Game(createNewGame(seed));
  g.state.company.name = name;
  for (let i = 0; i < ticks; i++) g.tick();
  return g.state;
};

describe('durable copy of the game (D-120)', () => {
  it('no copy, or a damaged one: the slots decide', () => {
    const s = played(1, 'A', 10);
    expect(chooseStart(s, null)).toEqual({ state: s, fromMirror: false });
    expect(chooseStart(s, '{"format":"empires-save","broken')).toEqual({ state: s, fromMirror: false });
    expect(chooseStart(null, null)).toEqual({ state: null, fromMirror: false });
  });

  it('the slots lost everything (storage cleared): the copy brings the game back', () => {
    const s = played(2, 'B', 40);
    const r = chooseStart(null, serialize(s, meta));
    expect(r.fromMirror).toBe(true);
    expect(r.state!.tick).toBe(s.tick);
  });

  it('the same game further on wins (only an older backup survived in the slots)', () => {
    const old = played(3, 'C', 20);
    const later = played(3, 'C', 80);
    const r = chooseStart(old, serialize(later, meta));
    expect(r.fromMirror).toBe(true);
    expect(r.state!.tick).toBe(later.tick);
    // …but never an older copy of it.
    expect(chooseStart(later, serialize(old, meta)).fromMirror).toBe(false);
  });

  it('a different game in the copy never replaces the one in the slots', () => {
    const mine = played(4, 'Mine', 20);
    const other = played(5, 'Other', 200);
    expect(chooseStart(mine, serialize(other, meta))).toEqual({ state: mine, fromMirror: false });
  });

  it('a verified save keeps its text and time for the copy; a failed one does not', () => {
    const st = new MemoryStorage();
    const m = new SaveManager(st, { gameVersion: '0.39.0', now: () => 'now' });
    const s = played(6, 'D', 5);
    expect(m.save(s)).toBe(true);
    expect(m.lastText).toBe(st.read('auto'));
    expect(m.lastSavedAt).not.toBeNull();
    const before = m.lastText;
    st.fault = 'truncate';
    s.tick += 1;
    expect(m.save(s)).toBe(false);
    expect(m.lastText).toBe(before);
  });

  it('without IndexedDB or the app, the copy is simply absent (the game works as before)', async () => {
    expect(await NO_MIRROR.read()).toBeNull();
    expect(await NO_MIRROR.write('x')).toBe(false);
  });
});
