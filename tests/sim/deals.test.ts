import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { dealOffer, offersFor, publisherCut } from '../../src/sim/systems/deals';
import { bookYear } from '../../src/sim/systems/finance';
import { unlockAll } from '../../src/sim/systems/progress';
import { PUBLISHERS } from '../../src/content/publishers';
import { deserialize, serialize } from '../../src/sim/save/save';

/** 0.33.0 (D-097): publishers' deals. */
function studio(seed: number) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g;
}
const start = (g: Game, publisher?: string, size: 'small' | 'medium' = 'small') =>
  g.dispatch({ type: 'start_project', name: 'X', topicId: 'kart', size, focus: 0.6, budget: 1000, days: size === 'medium' ? 98 : 42, price: 9.99, publisher });
function finish(g: Game, days = 400) {
  const end = g.state.day + days;
  while (g.state.day < end) {
    const d = g.state.pendingDecision;
    if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); continue; }
    g.tick();
  }
}

describe('deals (D-097)', () => {
  it('locked for a new studio (revealed with the studio unlock, D-062)', () => {
    const g = studio(51);
    expect(start(g, 'lumen')).toEqual({ ok: false, error: 'locked' });
  });

  it('the advance comes in at once (books: deals), the publisher adds interest and keeps its share of every sale', () => {
    const a = studio(52); unlockAll(a.state);
    const b = studio(52); unlockAll(b.state);
    const money = a.state.company.money;
    const offer = dealOffer(a.state, 'lumen', 'small')!;
    expect(start(a, 'lumen').ok).toBe(true);
    expect(start(b).ok).toBe(true);
    const pa = a.state.projects[0]!, pb = b.state.projects[0]!;
    expect(a.state.company.money).toBe(money + offer.advance);
    expect(bookYear(a.state, 1)!.in.deals).toBe(offer.advance);
    expect(pa.hype).toBeCloseTo(pb.hype + offer.hype);
    // 0.38.0 (D-114): Lumen also sets a delivery date (the plan's days + its grace).
    expect(pa.deal).toEqual({ publisherId: 'lumen', share: offer.share, advance: offer.advance, dueDay: pa.startDay + 42 + 14 });
    finish(a); finish(b);
    const ra = pa.result!;
    expect(ra.publisherTake).toBeGreaterThan(0);
    // The studio keeps (1 − share) of the gross.
    expect(ra.publisherTake! / (ra.revenue + ra.publisherTake!)).toBeCloseTo(offer.share, 2);
  });

  it('the advance grows with the size of the game and the reputation; Orbit only funds medium games or bigger', () => {
    const g = studio(53); unlockAll(g.state);
    g.state.company.reputation = 50;
    const small = dealOffer(g.state, 'lumen', 'small')!.advance;
    const medium = dealOffer(g.state, 'lumen', 'medium')!.advance;
    expect(medium).toBeGreaterThan(small * 2);
    g.state.company.reputation = 100;
    expect(dealOffer(g.state, 'lumen', 'small')!.advance).toBeGreaterThan(small);
    expect(dealOffer(g.state, 'orbit', 'small')).toBeNull();
    expect(offersFor(g.state, 'small').map((o) => o.id)).toEqual(['pebble', 'lumen']);
    expect(start(g, 'orbit')).toEqual({ ok: false, error: 'deal_size' });
    // Each publisher is a different bet: more money up front ↔ a bigger share.
    const offers = PUBLISHERS.map((p) => ({ p, o: dealOffer(g.state, p.id, 'medium')! })).sort((x, y) => x.o.advance - y.o.advance);
    for (let i = 1; i < offers.length; i++) expect(offers[i]!.p.share).toBeGreaterThan(offers[i - 1]!.p.share);
    // …and the advance is always less than the share it expects (the publisher's margin for the risk).
    for (const { p } of offers) expect(p.advance).toBeLessThan(1);
  });

  it('the advance is based on what the studio\'s recent games of that size made', () => {
    const g = studio(55); unlockAll(g.state);
    start(g); finish(g, 300);
    const p = g.state.projects[0]!;
    const offer = dealOffer(g.state, 'lumen', 'small')!;
    expect(offer.advance).toBeCloseTo(p.result!.revenue * 0.3 * 0.75, -2);
  });

  it('after flops a publisher says no instead of offering a hollow ~0 € advance (0.35.0)', () => {
    const g = studio(56); unlockAll(g.state);
    // Three small games that sold almost nothing.
    for (let i = 0; i < 3; i++) g.state.projects.push({ ...structuredClone(g.state.projects[0] ?? {}), id: `flop${i}`, size: 'small', result: { revenue: 200, publisherTake: 0 } } as never);
    for (const o of offersFor(g.state, 'small')) { expect(o.declined).toBe(true); expect(o.advance).toBeLessThan(1000); }
    expect(start(g, 'pebble')).toEqual({ ok: false, error: 'deal_declined' });
    expect(start(g).ok).toBe(true);
    // A new studio with no history gets real offers.
    const n = studio(57); unlockAll(n.state);
    for (const o of offersFor(n.state, 'small')) { expect(o.declined).toBe(false); expect(o.advance).toBeGreaterThanOrEqual(1000); }
  });

  it('no deal, no cut; the deal survives save and load', () => {
    const g = studio(54); unlockAll(g.state);
    start(g, 'pebble');
    const p = g.state.projects[0]!;
    expect(publisherCut({ ...p, deal: undefined }, 100)).toBe(0);
    expect(publisherCut(p, 100)).toBe(15);
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 't' }));
    expect(back.projects[0]!.deal).toEqual(p.deal);
  });
});
