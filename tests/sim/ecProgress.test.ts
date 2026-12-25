import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { financeOutlook, RECURRING_OUT, book } from '../../src/sim/systems/finance';
import { RIVAL_STYLE, RIVAL_TECH, rivalQuality, rivalTechEdge, rivalTechPath } from '../../src/sim/systems/industry';
import { genStartDay } from '../../src/sim/systems/techgen';

function studio() {
  const g = new Game(createNewGame(33));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'Acme', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  return g;
}

describe('the money outlook (D-193): recurring versus one-off, and a forecast', () => {
  it('splits the year into fixed costs and choices, and says how long the money lasts at this pace', () => {
    const g = studio();
    for (let i = 0; i < 8 * 30; i++) { if (g.state.pendingDecision) g.dispatch({ type: 'choose_option', decisionId: g.state.pendingDecision.id, optionId: g.state.pendingDecision.options[0]!.id }); g.tick(); }
    const o0 = financeOutlook(g.state);
    expect(o0.recurringMonth).toBeGreaterThan(0);
    expect(RECURRING_OUT).toContain('salaries');
    expect(RECURRING_OUT).not.toContain('marketing');
    book(g.state, 'marketing', -5000);
    const o1 = financeOutlook(g.state);
    expect(o1.oneOffYear - o0.oneOffYear).toBe(5000); // a campaign is a one-off cost
    expect(o1.recurringYear).toBe(o0.recurringYear);
    // No income: the money lasts money / fixed costs months.
    g.state.company.incomeWeeks = [0, 0, 0, 0];
    const o2 = financeOutlook(g.state);
    expect(o2.netMonth).toBe(-o2.recurringMonth);
    expect(o2.months).toBe(Math.floor(g.state.company.money / o2.recurringMonth));
    // Income above the fixed costs: no countdown.
    g.state.company.incomeWeeks = [o2.recurringMonth, o2.recurringMonth];
    expect(financeOutlook(g.state).months).toBeNull();
  });
});

describe('rivals progress in technology (D-199)', () => {
  it('each style has its own path; the industry as a whole stays as strong (centred on zero)', () => {
    const paths = Object.keys(RIVAL_STYLE).map((id) => rivalTechPath(id));
    expect(new Set(paths).size).toBe(Object.keys(RIVAL_STYLE).length);
    expect(Object.values(RIVAL_TECH).reduce((a, r) => a + r.edge, 0)).toBeCloseTo(0);
    expect(rivalTechPath('unknown')).toBeNull();
  });

  it('nothing before the first new generation; then the innovator pulls ahead and the safe studio falls behind', () => {
    const g = studio();
    g.state.day = 100;
    for (const id of Object.keys(RIVAL_STYLE)) expect(rivalTechEdge(g.state, id)).toBe(0);
    const lead = Object.keys(RIVAL_STYLE).find((id) => RIVAL_STYLE[id] === 'innovator')!;
    const slow = Object.keys(RIVAL_STYLE).find((id) => RIVAL_STYLE[id] === 'safe')!;
    const q0 = rivalQuality(g.state, lead, 7) - rivalQuality(g.state, slow, 7);
    g.state.day = genStartDay(4) + 10;
    expect(rivalTechEdge(g.state, lead)).toBeGreaterThan(0);
    expect(rivalTechEdge(g.state, slow)).toBeLessThan(0);
    expect(rivalQuality(g.state, lead, 7) - rivalQuality(g.state, slow, 7)).toBeGreaterThan(q0);
    g.state.day = genStartDay(6) + 10;
    expect(Math.abs(rivalTechEdge(g.state, lead))).toBeLessThanOrEqual(0.25);
  });

  it('a new generation is news from the industry too', () => {
    const g = studio();
    g.state.world.techGen = 1;
    g.state.day = genStartDay(3) + 1;
    for (let i = 0; i < 8 * 8; i++) { if (g.state.pendingDecision) g.dispatch({ type: 'choose_option', decisionId: g.state.pendingDecision.id, optionId: g.state.pendingDecision.options[0]!.id }); g.tick(); }
    const rt = g.state.world.news.filter((n) => n.kind === 'rival_tech');
    expect(rt.map((n) => n.params.path).sort()).toEqual(['behind', 'own_engine']);
  });
});
