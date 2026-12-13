import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll, unlocked } from '../../src/sim/systems/progress';
import { businessOf, clientOwned, commissionFee, commissionsDay, settleCommission } from '../../src/sim/systems/commissions';
import { expectedRevenue } from '../../src/sim/systems/deals';
import { sequelBlock } from '../../src/sim/systems/sequels';
import { editionBlock, updateBlock } from '../../src/sim/systems/products';
import { bookYear } from '../../src/sim/systems/finance';
import { SIM_CONFIG } from '../../src/sim/config';
import type { GameState, Project } from '../../src/sim/model/state';

/** 0.38.0 (D-112): games made to order — safe money that gives away the game. */
const K = SIM_CONFIG.commissions;
const noop = () => {};
function studio(seed = 381) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g;
}
const madeGames = (s: GameState, n: number, score = 7) => { for (let i = 0; i < n; i++) s.projects.push({ id: `X${i}`, name: `X${i}`, topicId: 'kart', size: 'small', phase: 'released', result: { averageScore: score, revenue: 40000, publisherTake: 0, releasedDay: 1, weeklySales: [], totalUnits: 1000, price: 9.99, reviews: [], explanation: [] } } as unknown as Project); };
/** A studio with an offer on the table. */
function withOffer(seed = 381) {
  const g = studio(seed);
  const s = g.state;
  unlockAll(s);
  s.company.money = 50000;
  s.company.reputation = 50;
  madeGames(s, 3);
  commissionsDay(s, noop);
  businessOf(s).nextOffer = 0;
  commissionsDay(s, noop);
  return g;
}
/** Finish the active game now, with the score it would get, on a chosen day. */
function deliver(g: Game, day: number) {
  const s = g.state;
  const p = s.projects.find((q) => q.id === s.activeProjectId)!;
  p.workDone = { design: p.requiredPoints, tech: p.requiredPoints };
  p.phase = 'polish';
  s.day = day;
  s.pendingDecision = null;
  expect(g.dispatch({ type: 'release' }).ok).toBe(true);
  return p;
}

describe('games made to order (D-112)', () => {
  it('opens with three games out and some reputation; the client asks with all the terms', () => {
    const g = studio();
    expect(unlocked(g.state, 'commissions')).toBe(false);
    const w = withOffer();
    const o = businessOf(w.state).offers[0]!;
    expect(o).toBeDefined();
    expect(o.upfront).toBeGreaterThan(0);
    expect(o.onDelivery).toBeGreaterThan(o.upfront);
    expect(o.bonus).toBeGreaterThan(0);
    expect(o.budget).toBeGreaterThan(0);
    expect(o.minScore).toBeGreaterThanOrEqual(K.clients[o.clientId]!.minScore);
    // The client expects the quality the studio is known for (its last games, 7) minus a margin.
    expect(o.minScore).toBeGreaterThanOrEqual(7 - K.knownMargin - 1e-9);
  });

  it('signing: the client pays the production and the first part of the fee; the game is theirs', () => {
    const g = withOffer();
    const s = g.state;
    const o = businessOf(s).offers[0]!;
    const before = s.company.money;
    expect(g.dispatch({ type: 'commission_accept', offerId: o.id, name: 'Encargo' }).ok).toBe(true);
    const p = s.projects.find((q) => q.id === s.activeProjectId)!;
    expect(p.topicId).toBe(o.topicId);
    expect(p.size).toBe(o.size);
    expect(p.budget).toBe(o.budget);
    expect(p.deadlineDay).toBe(s.day + o.days);
    expect(p.commission!.dueDay).toBe(p.deadlineDay);
    expect(s.company.money).toBe(before + o.upfront + o.budget);
    expect(bookYear(s, 1)!.in.commissions).toBe(o.upfront + o.budget);
    expect(clientOwned(p)).toBe(true);
    expect(businessOf(s).offers.some((x) => x.id === o.id)).toBe(false);
  });

  it('on time and up to the mark: the rest of the fee and the bonus; every sale is the client\'s', () => {
    const g = withOffer();
    const s = g.state;
    const o = businessOf(s).offers[0]!;
    g.dispatch({ type: 'commission_accept', offerId: o.id, name: 'Encargo' });
    const p = deliver(g, s.day + 10);
    const c = p.commission!;
    const settle = settleCommission(c, s.day, p.result!.averageScore);
    expect(settle.lateDays).toBe(0);
    expect(c.paid).toBe(settle.pay);
    expect(c.paid).toBe(o.onDelivery + (p.result!.averageScore >= o.minScore ? o.bonus : 0));
    // Sales weeks: the studio gets nothing from them.
    s.projects = s.projects.filter((q) => !q.id.startsWith('X')); // the stand-in history has no sales to simulate
    const money = s.company.money;
    for (let i = 0; i < 8 * 21; i++) g.tick();
    expect(p.result!.revenue).toBe(0);
    expect(p.result!.publisherTake ?? 0).toBeGreaterThan(0);
    expect(s.company.money).toBeLessThan(money + 1); // only costs (living, salaries) in these weeks
  });

  it('late or weak deliveries cost part of the fee, reputation and the client\'s trust', () => {
    const c = { clientId: 'lumen', dueDay: 100, upfront: 3000, onDelivery: 7000, bonus: 3000, minScore: 7 };
    expect(settleCommission(c, 100, 7)).toEqual({ pay: 10000, lateDays: 0, bonus: true });
    expect(settleCommission(c, 110, 7).pay).toBe(Math.round(7000 * (1 - 10 * K.latePerDay) + 3000));
    expect(settleCommission(c, 400, 5).pay).toBe(Math.round(7000 * (1 - K.maxLateCut)));
    const g = withOffer();
    const s = g.state;
    const o = businessOf(s).offers[0]!;
    g.dispatch({ type: 'commission_accept', offerId: o.id, name: 'Tarde' });
    s.company.reputation = 50;
    const p = deliver(g, s.day + o.days + 21);
    expect(p.commission!.lateDays).toBe(21);
    expect(s.ledger.some((e) => e.text.key === 'ledger.commission.late' || e.text.key === 'ledger.commission.weak')).toBe(true);
    expect(businessOf(s).clients[o.clientId]!.trust).toBeLessThan(0);
  });

  it('the client\'s game: no sequel, update, edition or port of the studio\'s own', () => {
    const g = withOffer();
    const s = g.state;
    g.dispatch({ type: 'commission_accept', offerId: businessOf(s).offers[0]!.id, name: 'Suyo' });
    const p = deliver(g, s.day + 5);
    p.result!.averageScore = 9;
    s.day += 800;
    expect(sequelBlock(s, p)).toBe('rights_client');
    expect(updateBlock(s, p)).toBe('rights_client');
    expect(editionBlock(s, p, 'remaster')).toBe('rights_client');
    expect(g.dispatch({ type: 'start_support', projectId: p.id, kind: 'port', platformId: 'pc' }).ok).toBe(false);
  });

  it('a good game brings the client back for its sequel, and years later its rights can be bought back', () => {
    const g = withOffer();
    const s = g.state;
    g.dispatch({ type: 'commission_accept', offerId: businessOf(s).offers[0]!.id, name: 'Saga' });
    const p = deliver(g, s.day + 5);
    p.result!.averageScore = 8.2;
    p.result!.publisherTake = 120000;
    const b = businessOf(s);
    b.nextOffer = 1e9;
    s.day = p.result!.releasedDay + K.sequelAfter;
    commissionsDay(s, noop);
    const seq = b.offers.find((o) => o.sequelOf === p.id)!;
    expect(seq).toBeDefined();
    expect(seq.topicId).toBe(p.topicId);
    expect(seq.days).toBeLessThanOrEqual(120);
    // The client's sequel can be made (the studio cannot start one on its own).
    const acc = g.dispatch({ type: 'commission_accept', offerId: seq.id, name: 'Saga 2' });
    expect(acc).toEqual({ ok: true });
    expect(s.projects.find((q) => q.id === s.activeProjectId)!.sequelOf).toBe(p.id);
    // Two years on: the rights come back, at a share of what the client made with it.
    s.day = p.result!.releasedDay + K.rightsAfter;
    commissionsDay(s, noop);
    const r = b.rights.find((x) => x.projectId === p.id)!;
    expect(r.price).toBe(Math.max(K.rightsFloor, Math.round((120000 * K.rightsShare) / 1000) * 1000));
    s.company.money = 10;
    expect(g.dispatch({ type: 'rights_buy', rightsId: r.id })).toMatchObject({ ok: false, error: 'not_enough_money' });
    s.company.money = 500000;
    expect(g.dispatch({ type: 'rights_buy', rightsId: r.id }).ok).toBe(true);
    expect(s.company.money).toBe(500000 - r.price);
    expect(clientOwned(p)).toBe(false);
    expect(p.deal).toBeUndefined();
    expect(updateBlock(s, p)).not.toBe('rights_client');
    // Offered once: never again for this game.
    commissionsDay(s, noop);
    expect(b.rights.length).toBe(0);
  });

  it('every offer fits a project\'s limits (days, budget)', () => {
    for (let seed = 400; seed < 430; seed++) {
      const g = withOffer(seed);
      for (const o of businessOf(g.state).offers) {
        expect(o.days).toBeGreaterThanOrEqual(14);
        expect(o.days).toBeLessThanOrEqual(120);
        expect(g.dispatch({ type: 'commission_accept', offerId: o.id, name: 'X' })).toEqual({ ok: true });
      }
    }
  });

  it('not free money: the whole fee is well below what such a game of the studio\'s own makes', () => {
    const g = withOffer();
    const s = g.state;
    madeGames(s, 3, 8);
    for (const p of s.projects) if (p.result) p.result.revenue = 300000;
    for (const id of Object.keys(K.clients)) {
      const fee = commissionFee(s, 'small', id);
      expect(fee * (1 + K.bonusShare)).toBeLessThan(expectedRevenue(s, 'small') * 0.8);
    }
    // …and a let-down client stops calling for a while.
    const b = businessOf(s);
    b.offers = [];
    b.clients = { pebble: { trust: -5, jobs: 1 }, lumen: { trust: -5, jobs: 1 }, orbit: { trust: -5, jobs: 1 } };
    b.nextOffer = 0;
    commissionsDay(s, noop);
    expect(b.offers.length).toBe(0);
  });
});

describe('where the money comes from (0.38.0)', () => {
  it('a game\'s economics: income against production and its team\'s hours', async () => {
    const { gameEconomics, investments } = await import('../../src/sim/systems/finance');
    const g = withOffer();
    const s = g.state;
    const o = businessOf(s).offers[0]!;
    g.dispatch({ type: 'commission_accept', offerId: o.id, name: 'Cuentas' });
    const p = deliver(g, s.day + 5);
    const e = gameEconomics(s, p);
    expect(e.income).toBe(o.upfront + p.commission!.paid!); // its sales are the client's
    expect(e.production).toBe(Math.round(p.spent));
    expect(e.team).toBeGreaterThanOrEqual(0);
    expect(e.profit).toBe(e.income - e.production - e.team);
    expect(investments(s)).toMatchObject({ research: 0, labelIn: 0, abroadCost: 0 });
  });
});
