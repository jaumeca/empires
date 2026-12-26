import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { SIM_CONFIG } from '../../src/sim/config';
import { isRecent, patchBlock, supportGain, updateBlock } from '../../src/sim/systems/products';
import { portBlock } from '../../src/sim/systems/platforms';
import { unlockAll } from '../../src/sim/systems/progress';
import type { SimEvent } from '../../src/sim/core/events';

/** B4 (D-207): looking after games — only recent ones; the end of sales is told; what a job brings is estimated. */
function released(seed = 7) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.dispatch({ type: 'start_project', name: 'Isla', topicId: 'kart', size: 'small', focus: 0.6, budget: 1000, days: 35, price: 9.99 });
  const id = g.state.activeProjectId!;
  run(g, () => !!g.state.activeProjectId);
  return { g, p: getProject(g.state, id)! };
}
function run(g: Game, cond: () => boolean, max = 200000) {
  for (let i = 0; i < max && cond(); i++) {
    const d = g.state.pendingDecision;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
    else g.tick();
  }
}

describe('care only for games of the last year (point 20)', () => {
  it('a patch is refused for a game older than a year (re-releases are for those)', () => {
    const { g, p } = released();
    p.bugs.hidden = 6;
    p.result!.averageScore = 8; // people liked it: a DLC would be possible too
    expect(patchBlock(g.state, p)).toBeNull();
    expect(updateBlock(g.state, p)).toBeNull();
    p.result!.releasedDay = g.state.day - SIM_CONFIG.products.recentDays - 1;
    expect(isRecent(g.state, p)).toBe(false);
    expect(patchBlock(g.state, p)).toBe('too_old');
    expect(updateBlock(g.state, p)).toBe('too_old');
  });

  it('a port too', () => {
    const { g, p } = released();
    g.state.company.money = 500000;
    expect(portBlock(g.state, p, 'kubo')).toBeNull();
    p.result!.releasedDay = g.state.day - SIM_CONFIG.products.recentDays - 1;
    expect(portBlock(g.state, p, 'kubo')).toBe('too_old');
  });
});

describe('the end of sales is told (point 21)', () => {
  it('a game that stops selling records the day and sends one quiet event', () => {
    const { g, p } = released();
    const seen: SimEvent[] = [];
    g.onUpdate((evs) => { for (const e of evs) if (e.type === 'sales_ended') seen.push(e); });
    run(g, () => !p.result!.salesEnded);
    expect(p.result!.salesEnded).toBe(true);
    expect(p.result!.endedDay).toBe(g.state.day);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ type: 'sales_ended', projectId: p.id, severity: 'info' });
  });
});

describe('what a job brings (point 18)', () => {
  it('a DLC estimate is close to what it really adds; a patch on a game no longer selling brings no sales', () => {
    const { g, p } = released();
    p.result!.averageScore = 8;
    run(g, () => p.result!.weeklySales.length < SIM_CONFIG.market.salesWeeks);
    const est = supportGain(g.state, p, 'update');
    expect(est.money).toBeGreaterThan(0);
    expect(est.fame).toBe('innovation');
    // Real: the same game twice from here, with and without the DLC, over the DLC's weeks.
    const snap = JSON.stringify(g.state);
    const twin = new Game(JSON.parse(snap));
    const tp = getProject(twin.state, p.id)!;
    expect(g.dispatch({ type: 'start_support', projectId: p.id, kind: 'update' }).ok).toBe(true);
    run(g, () => !!g.state.support);
    const at = g.state.day;
    const before = p.result!.revenue;
    run(g, () => g.state.day < at + SIM_CONFIG.products.updateWeeks * 7 + 7);
    run(twin, () => twin.state.day < at);
    const twinBefore = tp.result!.revenue;
    run(twin, () => twin.state.day < at + SIM_CONFIG.products.updateWeeks * 7 + 7);
    const extra = (p.result!.revenue - before) - (tp.result!.revenue - twinBefore);
    expect(extra).toBeGreaterThan(est.money * 0.5);
    expect(extra).toBeLessThan(est.money * 2);
    p.result!.salesEnded = true;
    expect(supportGain(g.state, p, 'patch').money).toBe(0);
  });
});
