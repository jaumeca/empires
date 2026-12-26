import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { currentStep, guideDay, guideMoment } from '../../src/sim/systems/tutorial';
import { grantUnlock } from '../../src/sim/systems/progress';
import { SIM_CONFIG } from '../../src/sim/config';

/** B6 (D-209): the guide gives the first piece, and comes back once at each milestone. */
function studio(seed = 609) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  return g;
}
/** Finds a free spot for an item and buys it. */
function buy(g: Game, defId: string) {
  const s = g.state;
  for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) { const r = g.dispatch({ type: 'buy_item', defId, x, z, rot: 0 }); if (r.ok) return r; }
  return { ok: false };
}
/** Takes the guide to its decorating step (the earlier steps marked as done). */
function toDecorate(g: Game) {
  const t = g.state.tutorial;
  t.marks.push('meet', 'speed', 'progress', 'reviews');
  g.state.projects.push({ id: 'P-t', phase: 'released', decisionsTaken: ['x'], startDay: 0, result: { weeklySales: [1] } } as never);
  return currentStep(g.state);
}

describe('the guide gives the first piece (B6, D-209)', () => {
  it('while it teaches decorating, the first piece is free — once, and sold for nothing', () => {
    const g = studio();
    expect(toDecorate(g)).toBe('decorate');
    const m0 = g.state.company.money;
    expect(buy(g, 'plant_tall').ok).toBe(true);
    expect(g.state.company.money).toBe(m0);
    expect(g.state.tutorial.gift).toBe('plant_tall');
    expect(currentStep(g.state)).not.toBe('decorate'); // the step is done: bought and placed
    const it = g.state.office.items.find((i) => i.defId === 'plant_tall')!;
    expect(it.gift).toBe(true);
    // A second one costs money.
    const m1 = g.state.company.money;
    g.state.tutorial.marks = g.state.tutorial.marks.filter(() => true);
    expect(buy(g, 'plant_small').ok).toBe(true);
    expect(g.state.company.money).toBeLessThan(m1);
    // Selling the gift brings nothing.
    const m2 = g.state.company.money;
    expect(g.dispatch({ type: 'sell_item', uid: it.uid }).ok).toBe(true);
    expect(g.state.company.money).toBe(m2);
  });
  it('only something modest (not a desk, not above the limit), and not without the guide', () => {
    const g = studio();
    toDecorate(g);
    const m0 = g.state.company.money;
    expect(buy(g, 'hifi').ok).toBe(true); // 600: at the limit, free
    expect(g.state.company.money).toBe(m0);
    const h = studio(610);
    toDecorate(h);
    h.dispatch({ type: 'tutorial', action: 'skip' });
    const m1 = h.state.company.money;
    expect(buy(h, 'plant_small').ok).toBe(true);
    expect(h.state.company.money).toBe(m1 - 60);
    expect(SIM_CONFIG.tutorial.giftMax).toBeLessThan(1000);
  });
  it('the gift is free even when it costs more than the money left (the shop shows it as «Free»)', () => {
    const g = studio();
    toDecorate(g);
    g.state.company.money = 300;
    expect(buy(g, 'whiteboard').ok).toBe(true); // dearer than 300 €, within the gift limit
    expect(g.state.company.money).toBe(300);
    expect(g.state.tutorial.gift).toBe('whiteboard');
    // Without the gift, the money still has to cover it.
    expect(buy(g, 'hifi').ok).toBe(false);
    expect(g.state.company.money).toBe(300);
  });
});

describe('the guide comes back at each milestone (B6, D-209)', () => {
  it('once for research, once for a second team; never while the first guide teaches', () => {
    const g = studio();
    grantUnlock(g.state, 'research');
    expect(guideMoment(g.state)).toBe(null); // the first guide is still teaching
    g.dispatch({ type: 'tutorial', action: 'skip' });
    expect(guideMoment(g.state)).toBe('tech');
    expect(g.dispatch({ type: 'tutorial', action: 'moment', step: 'tech' }).ok).toBe(true);
    expect(guideMoment(g.state)).toBe(null);
    grantUnlock(g.state, 'teams');
    expect(guideMoment(g.state)).toBe('teams');
    g.dispatch({ type: 'tutorial', action: 'moment', step: 'teams' });
    g.state.office.moveOffer = { to: 'studio', day: g.state.day, reason: 'success' };
    expect(guideMoment(g.state)).toBe('move');
    expect(g.dispatch({ type: 'tutorial', action: 'moment', step: 'nope' }).ok).toBe(false);
  });
  it('an older save takes the milestones it already passed as seen', () => {
    const g = studio();
    g.dispatch({ type: 'tutorial', action: 'skip' });
    grantUnlock(g.state, 'research');
    delete g.state.tutorial.moments;
    expect(guideMoment(g.state)).toBe(null);
    guideDay(g.state);
    expect(g.state.tutorial.moments).toContain('tech');
    expect(guideMoment(g.state)).toBe(null);
    grantUnlock(g.state, 'teams');
    expect(guideMoment(g.state)).toBe('teams'); // a new milestone still comes
  });
});
