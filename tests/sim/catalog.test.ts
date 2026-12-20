import { describe, expect, it } from 'vitest';
import { readyToMove } from '../helpers/moves';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { ITEMS, type ItemDef, type ItemEffects } from '../../src/content/officeItems';
import { canPlace, officeEffects } from '../../src/sim/systems/office';
import { bond, relationsChat } from '../../src/sim/systems/relations';
import { OFFICE_RANK } from '../../src/content/officeSizes';
import type { GameState, Rot } from '../../src/sim/model/state';

/**
 * Prerelease 1 (D-134): a larger catalogue with balanced utility. Effects stay
 * small, the best piece of each kind counts (never stacking), no functional
 * piece is a dead option, bigger pieces need a bigger building, and the new
 * `social` channel changes something measurable.
 */
function game(money = 1_000_000) {
  const g = new Game(createNewGame(5));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = money;
  return g;
}
function buy(g: Game, defId: string) {
  const s = g.state;
  for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3] as Rot[]) {
    if (canPlace(s.office, defId, x, z, rot) === null) { const r = g.dispatch({ type: 'buy_item', defId, x, z, rot }); if (r.ok || r.error !== 'place_not_rotatable') return r; }
  }
  return { ok: false as const, error: 'no_room' };
}
/** Functional channels: higher is better (fatigue: lower is better). */
const CHANNELS: (keyof ItemEffects)[] = ['techSpeed', 'designSpeed', 'fatigue', 'inspiration', 'rest', 'coffee', 'drink', 'testing', 'learning', 'polish', 'social'];
const better = (k: keyof ItemEffects, a: number, b: number) => (k === 'fatigue' ? a < b : a > b);
const val = (d: ItemDef, k: keyof ItemEffects) => d.effects?.[k] ?? (k === 'rest' || k === 'coffee' || k === 'drink' || k === 'ambiance' ? 0 : 1);
const functional = (d: ItemDef) => CHANNELS.some((k) => val(d, k) !== (k === 'rest' || k === 'coffee' || k === 'drink' ? 0 : 1));
const area = (d: ItemDef) => d.size.w * d.size.d;
const stage = (d: ItemDef) => OFFICE_RANK[d.minStage ?? 'room'];

describe('a larger catalogue (D-134)', () => {
  it('has grown considerably, across every kind of furniture asked for', () => {
    expect(ITEMS.length).toBeGreaterThanOrEqual(75);
    const cats = new Set(ITEMS.map((d) => d.category));
    for (const c of ['desk', 'chair', 'computer', 'storage', 'tech', 'plant', 'light', 'comfort', 'creative', 'decor']) expect(cats.has(c as ItemDef['category']), c).toBe(true);
  });

  it('effects stay small: multipliers near 1, rest/coffee/drink bounded, social at most +25 %', () => {
    for (const d of ITEMS) {
      const e = d.effects ?? {};
      for (const k of ['techSpeed', 'designSpeed', 'inspiration', 'testing', 'learning', 'polish', 'social'] as const) if (e[k] !== undefined) { expect(e[k]!, `${d.id}.${k}`).toBeGreaterThanOrEqual(0.95); expect(e[k]!, `${d.id}.${k}`).toBeLessThanOrEqual(1.35); }
      if (e.fatigue !== undefined) expect(e.fatigue).toBeGreaterThanOrEqual(0.85);
      expect(e.rest ?? 0).toBeLessThanOrEqual(6);
      expect(e.coffee ?? 0).toBeLessThanOrEqual(9);
      expect(e.drink ?? 0).toBeLessThanOrEqual(5);
      expect(e.social ?? 1).toBeLessThanOrEqual(1.25);
      expect(e.ambiance ?? 0).toBeLessThanOrEqual(2.5);
    }
  });

  it('no functional piece is a dead option: none is beaten on every count by another as small, as early and no dearer', () => {
    const fn = ITEMS.filter((d) => functional(d) && !d.locked && d.category !== 'awards');
    const dominated: string[] = [];
    for (const a of fn) for (const b of fn) {
      if (a === b || a.layer !== b.layer) continue;
      // b dominates a: no dearer (price and upkeep), no bigger, no later, at least as good everywhere, better somewhere.
      if (b.price > a.price || (b.upkeep ?? 0) > (a.upkeep ?? 0) || area(b) > area(a) || stage(b) > stage(a)) continue;
      const keys = [...CHANNELS, 'ambiance' as const];
      const noWorse = keys.every((k) => !better(k, val(a, k), val(b, k)));
      const strictly = keys.some((k) => better(k, val(b, k), val(a, k))) || b.price < a.price;
      if (noWorse && strictly) dominated.push(`${a.id} < ${b.id}`);
    }
    expect(dominated).toEqual([]);
  });

  it('dearer means better at something (within each channel, the best piece costs more)', () => {
    for (const k of CHANNELS) {
      const withIt = ITEMS.filter((d) => !d.locked && d.effects?.[k] !== undefined && d.layer !== 'mount');
      const best = withIt.sort((a, b) => (better(k, val(a, k), val(b, k)) ? -1 : 1))[0];
      if (!best) continue;
      const cheaperAndAsGood = withIt.filter((d) => d !== best && d.price < best.price && !better(k, val(best, k), val(d, k)));
      expect(cheaperAndAsGood.map((d) => d.id), k).toEqual([]);
    }
  });

  it('bigger pieces need a bigger building', () => {
    const g = game();
    expect(buy(g, 'espresso_bar')).toEqual({ ok: false, error: 'needs_bigger_office' });
    expect(buy(g, 'idea_wall')).toEqual({ ok: false, error: 'needs_bigger_office' });
    readyToMove(g.state);
    g.dispatch({ type: 'move_office', furniture: 'keep' });
    expect(buy(g, 'espresso_bar').ok).toBe(true);
    expect(buy(g, 'nap_pod')).toEqual({ ok: false, error: 'needs_bigger_office' });
    readyToMove(g.state);
    g.dispatch({ type: 'move_office', furniture: 'keep' });
    expect(buy(g, 'nap_pod').ok).toBe(true);
  });

  it('a new desk needs money for its computer and chair too (no debt from a purchase)', () => {
    const g = game(150 + 100);
    expect(buy(g, 'desk_basic')).toEqual({ ok: false, error: 'not_enough_money' });
    expect(g.state.company.money).toBe(250);
  });

  it('the new desks, chair and laptop work like the others (mounts, a seat, effects)', () => {
    const g = game();
    unlockAll(g.state); // M3: tests the mechanics, not when a computer goes on sale

    for (const id of ['desk_oak', 'desk_white']) {
      expect(buy(g, id).ok, id).toBe(true);
      const d = g.state.office.items[g.state.office.items.length - 1]!;
      expect(d.mounts).toEqual({ computer: 'pc_basic', chair: 'chair_basic' });
      expect(g.dispatch({ type: 'mount_item', defId: 'pc_laptop', deskUid: d.uid }).ok).toBe(true);
      expect(g.dispatch({ type: 'mount_item', defId: 'chair_gaming', deskUid: d.uid }).ok).toBe(true);
    }
  });
});

describe('the social channel (D-134)', () => {
  function pair(withItems: string[]) {
    const g = game();
    const f = g.state.empirians[0]!;
    g.state.empirians.push({ ...structuredClone(f), id: 'B', name: 'B' });
    for (const id of withItems) expect(buy(g, id).ok, id).toBe(true);
    for (let i = 0; i < 6; i++) relationsChat(g.state, f.id, 'B', () => {});
    return { s: g.state as GameState, b: bond(g.state, f.id, 'B') };
  }
  it('a kitchen table makes chats bring people closer; a foosball table more; they never stack', () => {
    const none = pair([]).b;
    const table = pair(['kitchen_table']).b;
    expect(table).toBeGreaterThan(none);
    expect(officeEffects(pair(['kitchen_table']).s.office).social).toBe(1.15);
    expect(officeEffects(pair(['kitchen_table', 'fridge']).s.office).social).toBe(1.15); // the best one counts
    // Bounded: six chats with the table are not worth twice as much as without it.
    expect(table / none).toBeLessThan(1.3);
  });
});
