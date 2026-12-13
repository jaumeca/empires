import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { distributionDay, distributorHolds, localizeWork, ownsSales, territoryEstimate } from '../../src/sim/systems/distribution';
import { dealExclusive } from '../../src/sim/systems/deals';
import { editionBlock } from '../../src/sim/systems/products';
import { portBlock } from '../../src/sim/systems/platforms';
import { bookYear } from '../../src/sim/systems/finance';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Project } from '../../src/sim/model/state';

/** 0.38.0 (D-113/D-114): games abroad, and a publisher's conditions. */
const K = SIM_CONFIG.distribution;
const noop = () => {};
/** A studio that has just released a good game of its own (in its launch weeks). */
function released(seed = 383, publisher?: string, topicId = 'kart') {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  const s = g.state;
  unlockAll(s);
  s.company.money = 200000;
  s.company.reputation = 70;
  expect(g.dispatch({ type: 'start_project', name: 'Juego', topicId, size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99, publisher }).ok).toBe(true);
  const p = s.projects.find((q) => q.id === s.activeProjectId)!;
  p.workDone = { design: p.requiredPoints, tech: p.requiredPoints };
  p.phase = 'polish';
  p.polishDone = 400;
  s.pendingDecision = null;
  s.day = p.startDay + 30;
  expect(g.dispatch({ type: 'release' }).ok).toBe(true);
  p.result!.averageScore = 8;
  return { g, s, p };
}
/** Run the sim until the game has had `w` launch weeks. */
const weeks = (g: Game, p: Project, w: number) => { for (let i = 0; i < 8 * 7 * 12 && p.result!.weeklySales.length < w; i++) { g.state.pendingDecision = null; g.tick(); } };
/** Finish the team's adaptation job. */
const adapt = (g: Game) => { for (let i = 0; i < 8 * 120 && g.state.support; i++) { g.state.pendingDecision = null; g.tick(); } };

describe('games abroad (D-113)', () => {
  it('a good game of the studio\'s own gets one offer in its launch weeks; with all the terms', () => {
    const { g, s, p } = released();
    weeks(g, p, K.afterWeeks);
    distributionDay(s, noop);
    const o = s.company.distribution!.offers[0]!;
    expect(o.projectId).toBe(p.id);
    expect(o.territory).toBe('solmar'); // loves karts: the best fit
    expect(o.advance).toBeGreaterThan(0);
    expect(o.selfCost).toBeGreaterThanOrEqual(K.selfFloor);
    expect(o.estimate).toBe(territoryEstimate(p, 'solmar', K.partners[o.partnerId]!.weeks));
    // One look per game.
    s.company.distribution!.offers = [];
    distributionDay(s, noop);
    expect(s.company.distribution!.offers.length).toBe(0);
  });

  it('never for a game whose sales are someone else\'s, a weak one, or an old one', () => {
    const a = released(384, 'pebble');
    weeks(a.g, a.p, K.afterWeeks);
    distributionDay(a.s, noop);
    expect(ownsSales(a.p)).toBe(false);
    expect(a.s.company.distribution?.offers.length ?? 0).toBe(0);
    const b = released(385);
    b.p.result!.averageScore = 5.5;
    weeks(b.g, b.p, K.afterWeeks);
    distributionDay(b.s, noop);
    expect(b.s.company.distribution?.offers.length ?? 0).toBe(0);
    const c = released(386);
    weeks(c.g, c.p, SIM_CONFIG.market.salesWeeks);
    // Distribution opens only now (the studio's first look abroad): the game's launch is over.
    c.s.company.distribution = { offers: [] };
    delete c.p.result!.distOffered;
    distributionDay(c.s, noop);
    expect(c.s.company.distribution?.offers.length ?? 0).toBe(0);
  });

  it('with the distributor: the advance now, the team adapts it, then its own launch there pays the advance back first', () => {
    const { g, s, p } = released(387);
    weeks(g, p, K.afterWeeks);
    distributionDay(s, noop);
    const o = s.company.distribution!.offers[0]!;
    const before = s.company.money;
    expect(g.dispatch({ type: 'distribute', offerId: o.id, mode: 'partner' }).ok).toBe(true);
    expect(s.company.money).toBe(before + o.advance);
    expect(s.support?.kind).toBe('localize');
    expect(s.support?.work).toBe(localizeWork(p, 'partner'));
    expect(localizeWork(p, 'partner')).toBeLessThan(localizeWork(p, 'self'));
    const run = p.result!.territories![o.territory]!;
    expect(run.pending).toBe(true);
    // Its rights are the distributor's meanwhile: no editions or ports of the studio's own.
    expect(distributorHolds(s, p)).toBe(true);
    expect(editionBlock(s, p, 'remaster')).toBe('dist_exclusive');
    expect(portBlock(s, p, 'pc')).not.toBeNull();
    adapt(g);
    expect(run.pending).toBeUndefined();
    expect(run.reception).toBeGreaterThanOrEqual(K.lovedReception[0]);
    for (let i = 0; i < 8 * 7 * 6; i++) { s.pendingDecision = null; g.tick(); }
    expect(run.gross).toBeGreaterThan(0);
    // The studio's part first pays back the advance; only then is money booked.
    const mine = run.gross * (1 - run.share);
    expect(run.recouped).toBeCloseTo(Math.min(run.advance, mine), 0);
    expect(run.earned).toBeCloseTo(Math.max(0, mine - run.advance), 0);
  });

  it('alone: the costs now, every euro after, fewer players', () => {
    const { g, s, p } = released(388);
    weeks(g, p, K.afterWeeks);
    distributionDay(s, noop);
    const o = s.company.distribution!.offers[0]!;
    s.company.money = o.selfCost - 1;
    expect(g.dispatch({ type: 'distribute', offerId: o.id, mode: 'self' })).toMatchObject({ ok: false, error: 'not_enough_money' });
    s.company.money = 100000;
    expect(g.dispatch({ type: 'distribute', offerId: o.id, mode: 'self' }).ok).toBe(true);
    expect(s.company.money).toBe(100000 - o.selfCost);
    expect(bookYear(s, 1)!.out.distribution).toBe(o.selfCost);
    expect(distributorHolds(s, p)).toBe(false);
    adapt(g);
    for (let i = 0; i < 8 * 7 * 4; i++) { s.pendingDecision = null; g.tick(); }
    const run = p.result!.territories![o.territory]!;
    expect(run.earned).toBeCloseTo(run.gross, 0);
  });

  it('a team busy with a game can\'t adapt one (unless it has a second team free)', () => {
    const { g, s, p } = released(389);
    weeks(g, p, K.afterWeeks);
    distributionDay(s, noop);
    const o = s.company.distribution!.offers[0]!;
    g.dispatch({ type: 'start_project', name: 'Otro', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
    expect(g.dispatch({ type: 'distribute', offerId: o.id, mode: 'partner' })).toMatchObject({ ok: false, error: 'busy' });
  });

  it('a cold welcome: the distributor drops the game after its first weeks — and the advance stays', () => {
    const { g, s, p } = released(390);
    weeks(g, p, K.afterWeeks);
    distributionDay(s, noop);
    const o = s.company.distribution!.offers[0]!;
    g.dispatch({ type: 'distribute', offerId: o.id, mode: 'partner' });
    adapt(g);
    const run = p.result!.territories![o.territory]!;
    run.reception = 0.05;
    const money = s.company.money;
    for (let i = 0; i < 8 * 7 * (K.checkWeeks + 2); i++) { s.pendingDecision = null; g.tick(); }
    expect(run.dropped).toBe(true);
    expect(run.recouped).toBeLessThan(run.advance);
    expect(s.ledger.some((e) => e.text.key === 'ledger.dist.dropped')).toBe(true);
    expect(s.company.money).toBeGreaterThan(money - 100000); // nothing is paid back
  });
});

describe('a publisher\'s conditions (D-114)', () => {
  it('Lumen sets a delivery date: late weeks raise its share', () => {
    const g = new Game(createNewGame(391));
    g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
    g.dispatch({ type: 'tutorial', action: 'skip' });
    const s = g.state;
    unlockAll(s);
    s.company.money = 100000;
    expect(g.dispatch({ type: 'start_project', name: 'Tarde', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99, publisher: 'lumen' }).ok).toBe(true);
    const p = s.projects.find((q) => q.id === s.activeProjectId)!;
    expect(p.deal!.dueDay).toBe(p.startDay + 42 + 14);
    const share = p.deal!.share;
    p.workDone = { design: p.requiredPoints, tech: p.requiredPoints };
    p.phase = 'polish';
    s.pendingDecision = null;
    s.day = p.deal!.dueDay! + 15; // three weeks late
    g.dispatch({ type: 'release' });
    expect(p.deal!.lateWeeks).toBe(3);
    expect(p.deal!.share).toBeCloseTo(share + 3 * SIM_CONFIG.deals.latePerWeek, 5);
  });

  it('on time: the share stays; Orbit\'s exclusivity blocks ports for a while', () => {
    const { s, p } = released(392, 'pebble');
    expect(p.deal!.dueDay).toBeUndefined();
    expect(p.deal!.lateWeeks).toBeUndefined();
    p.deal = { ...p.deal!, publisherId: 'orbit', exclusiveDays: 180 };
    expect(dealExclusive(s, p)).toBe(true);
    s.day = p.result!.releasedDay + 181;
    expect(dealExclusive(s, p)).toBe(false);
  });
});
