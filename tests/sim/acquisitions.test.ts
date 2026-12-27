import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { SIM_CONFIG } from '../../src/sim/config';
import { acquireBlock, fameNeeded, releasePay, rivalValue, saleValue, subsidiariesWeek } from '../../src/sim/systems/acquisitions';
import { rivalOf } from '../../src/sim/systems/industry';
import { worldWeek } from '../../src/sim/systems/world';
import { rivalTopic } from '../../src/sim/systems/rivals';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { GameState } from '../../src/sim/model/state';

/**
 * D-218 (R-021): buying a rival studio — a big optional purchase for the late game, a real bet:
 * its games pay by their score, running it costs, selling never gives everything back.
 */
const K = SIM_CONFIG.acquire;
function lateGame(seed = 7, money = 30_000_000) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'Alex Games', appearance: DEFAULT_APPEARANCE });
  g.state.day = 365 * 6;
  g.state.company.money = money;
  g.state.company.reputation = 90;
  return g;
}
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);
const weeks = (s: GameState, n: number) => { for (let i = 0; i < n; i++) { s.day += 7; worldWeek(s, () => {}); subsidiariesWeek(s); } };

describe('buying rival studios (D-218)', () => {
  it('the price follows the kind of studio, its prestige, the industry and its moment', () => {
    const g = lateGame();
    const s = g.state;
    for (const id of ['pixelforge', 'bytebakery', 'nimbus', 'looplab']) rivalOf(s, id).prestige = 6.5;
    // The big studio is dearest, the small one cheapest.
    expect(rivalValue(s, 'pixelforge')).toBeGreaterThan(rivalValue(s, 'nimbus'));
    expect(rivalValue(s, 'nimbus')).toBeGreaterThan(rivalValue(s, 'bytebakery'));
    expect(rivalValue(s, 'bytebakery')).toBeGreaterThan(rivalValue(s, 'looplab'));
    const base = rivalValue(s, 'nimbus');
    rivalOf(s, 'nimbus').prestige = 8;
    expect(rivalValue(s, 'nimbus')).toBeGreaterThan(base * 1.4); // prestige squared
    rivalOf(s, 'nimbus').prestige = 6.5;
    rivalOf(s, 'nimbus').faded = true;
    expect(rivalValue(s, 'nimbus')).toBeLessThan(base * 0.75);
    delete rivalOf(s, 'nimbus').faded;
    rivalOf(s, 'nimbus').mood = 'growing';
    expect(rivalValue(s, 'nimbus')).toBeGreaterThan(base);
    // A young industry makes every studio cheaper.
    const young = s.day; s.day = 365 * 2;
    expect(rivalValue(s, 'pixelforge')).toBeLessThan(rivalValue({ ...s, day: young } as GameState, 'pixelforge'));
  });

  it('nobody sells before the fifth year, to a less famous studio, or without money to spare', () => {
    const g = lateGame();
    const s = g.state;
    rivalOf(s, 'looplab').prestige = 7;
    s.day = K.minDay - 1;
    expect(acquireBlock(s, 'looplab')).toBe('acquire_too_soon');
    s.day = K.minDay;
    s.company.reputation = fameNeeded(s, 'looplab') - 1;
    expect(acquireBlock(s, 'looplab')).toBe('acquire_fame');
    s.company.reputation = 90;
    s.company.money = rivalValue(s, 'looplab'); // the price exactly: the reserve would go
    expect(acquireBlock(s, 'looplab')).toBe('acquire_money');
    s.company.money = 30_000_000;
    expect(acquireBlock(s, 'looplab')).toBeNull();
    expect(err(g.dispatch({ type: 'acquire_rival', companyId: 'nope' }))).toBe('acquire_unknown');
  });

  it('buying pays the price, records it in the books, the paper and the story, and it cannot be bought twice', () => {
    const g = lateGame();
    const s = g.state;
    const price = rivalValue(s, 'bytebakery');
    const before = s.company.money;
    expect(err(g.dispatch({ type: 'acquire_rival', companyId: 'bytebakery' }))).toBeNull();
    expect(s.company.money).toBe(before - price);
    expect(s.world.rivals!.bytebakery!.owned).toEqual({ day: s.day, price, earned: 0, upkeep: 0 });
    expect(s.world.news.some((n) => n.kind === 'rival_acquired' && n.params.company === 'bytebakery')).toBe(true);
    expect(s.story.memories.some((m) => m.text.key === 'memory.acquired')).toBe(true);
    expect(err(g.dispatch({ type: 'acquire_rival', companyId: 'bytebakery' }))).toBe('acquire_owned');
  });

  it('each release pays by its score (a flop next to nothing); running it costs every week', () => {
    const v = 5_000_000;
    expect(releasePay(v, K.yieldScore)).toBe(0);
    expect(releasePay(v, 5)).toBe(0);
    expect(releasePay(v, 7)).toBeLessThan(releasePay(v, 8.5));
    expect(releasePay(v, K.yieldScore + K.yieldSpan)).toBe(Math.round(v * K.yieldPerGame / 100) * 100);
    expect(releasePay(v, 9.5)).toBeGreaterThan(releasePay(v, 8.5) * 1.5);
    const g = lateGame();
    const s = g.state;
    g.dispatch({ type: 'acquire_rival', companyId: 'pixelforge' });
    const o = s.world.rivals!.pixelforge!.owned!;
    const pays: number[] = [];
    const sink = () => {};
    for (let i = 0; i < 104; i++) {
      const before = o.earned;
      s.day += 7; worldWeek(s, sink); subsidiariesWeek(s);
      if (o.earned !== before) pays.push(o.earned - before);
    }
    expect(pays.length).toBeGreaterThan(3); // it keeps releasing (about five games a year)
    expect(o.earned).toBe(pays.reduce((a, b) => a + b, 0));
    expect(o.upkeep).toBe(Math.round(o.price * K.upkeepYear / 52) * 104);
    // Its releases no longer appear as a rival's hits or flops: they are the player's subsidiary's.
    expect(s.world.news.some((n) => n.kind === 'sub_release')).toBe(true);
    expect(s.world.news.some((n) => (n.kind === 'rival_hit' || n.kind === 'rival_flop') && n.params.company === 'pixelforge' && n.day > o.day)).toBe(false);
  });

  it('owning a studio changes nothing else in the world: the same games, the same scores', () => {
    const a = lateGame(11), b = lateGame(11);
    // A late game: every rival has a record already (a missing record and a fresh one differ in quality).
    weeks(a.state, 40); weeks(b.state, 40);
    expect(Object.keys(b.state.world.rivals ?? {})).toContain('nimbus');
    b.dispatch({ type: 'acquire_rival', companyId: 'nimbus' });
    weeks(a.state, 60); weeks(b.state, 60);
    const games = (s: GameState) => Object.fromEntries(Object.entries(s.world.rivals ?? {}).map(([id, r]) => [id, r.games.map((x) => `${x.day}:${x.topicId}:${x.score}`)]));
    const ga = games(a.state), gb = games(b.state);
    for (const id of Object.keys(ga)) expect(gb[id], id).toEqual(ga[id]);
    expect(b.state.rng).toEqual(a.state.rng);
  });

  it('a studio the player owns does not pick a fight in the player\'s best genre', () => {
    const g = lateGame();
    const s = g.state;
    // Two recent hits in «space»: the player's stronghold.
    for (let i = 0; i < 2; i++) s.projects.push({ id: `X${i}`, topicId: 'space', result: { releasedDay: s.day - 30, averageScore: 9 } } as never);
    rivalOf(s, 'pixelforge');
    const own = ['kart', 'sports'];
    const tries = (n: number) => Array.from({ length: n }, (_, i) => { s.day += 1 + i; return rivalTopic(s, 'pixelforge', 'blockbuster', 'kart', own, false); });
    expect(tries(60)).toContain('space');
    s.world.rivals!.pixelforge!.owned = { day: s.day, price: 1, earned: 0, upkeep: 0 };
    expect(tries(60)).not.toContain('space');
  });

  it('selling: not in the first months, brings back part of its worth, keeps the history', () => {
    const g = lateGame();
    const s = g.state;
    g.dispatch({ type: 'acquire_rival', companyId: 'looplab' });
    expect(err(g.dispatch({ type: 'sell_rival', companyId: 'looplab' }))).toBe('acquire_hold');
    expect(err(g.dispatch({ type: 'sell_rival', companyId: 'nimbus' }))).toBe('acquire_not_owned');
    s.day += K.minHoldDays;
    const value = saleValue(s, 'looplab');
    expect(value).toBeLessThan(rivalValue(s, 'looplab'));
    const before = s.company.money;
    expect(err(g.dispatch({ type: 'sell_rival', companyId: 'looplab' }))).toBeNull();
    expect(s.company.money).toBe(before + value);
    const r = s.world.rivals!.looplab!;
    expect(r.owned).toBeUndefined();
    expect(r.formerlyOwned).toHaveLength(1);
    expect(r.formerlyOwned![0]!.value).toBe(value);
  });

  it('ownership survives saving and loading', () => {
    const g = lateGame();
    g.dispatch({ type: 'acquire_rival', companyId: 'nimbus' });
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(back.world.rivals!.nimbus!.owned).toEqual(g.state.world.rivals!.nimbus!.owned);
    expect(back.world.rivals!.nimbus!.owned!.price).toBeGreaterThan(0);
  });
});
