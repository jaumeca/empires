import { describe, expect, it } from 'vitest';
import { ALL_DECISION_KINDS, auditScenario, classify, METRICS, MIN_SEEDS, SCENARIOS, summarize, type Metrics } from '../../tools/sim-runner/decisionAudit';
import { MOMENT_KINDS } from '../../src/sim/systems/moments';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { SIM_CONFIG } from '../../src/sim/config';

/** 0.45.0 (A5 + E4): the decision detector, and the decisions it found hollow or dominated. */
const base: Metrics = { profit: 10000, score: 6, next: 6, bugs: 1, energy: 50, morale: 60, reputation: 2, days: 42, debt: 5, ideas: 0, community: 60, skill: 20, harmony: 1 };
const runs = (n: number, f: (i: number) => Partial<Metrics>) => Array.from({ length: n }, (_, i) => ({ ...base, ...f(i) }));

describe('the detector classifies paired runs', () => {
  it('equal results everywhere are hollow', () => {
    const f = classify('s', 'k', { a: runs(5, () => ({})), b: runs(5, () => ({})), c: runs(5, (i) => ({ profit: 10000 + (i % 2 ? 50 : -50) })) });
    expect(f.verdict).toBe('hollow');
  });
  it('one option better on everything, consistently, dominates', () => {
    const f = classify('s', 'k', { a: runs(6, () => ({ profit: 13000, score: 6.3 })), b: runs(6, () => ({})) });
    expect(f.verdict).toBe('dominant');
    expect(f.dominant).toBe('a');
  });
  it('different strengths are a trade-off, not a false positive', () => {
    // a earns more; b leaves a happier team and a saved idea.
    const f = classify('s', 'k', { a: runs(6, () => ({ profit: 14000 })), b: runs(6, () => ({ morale: 70, ideas: 1 })) });
    expect(f.verdict).toBe('tradeoff');
    expect(f.dominated).toEqual([]);
  });
  it('a lucky average that does not hold seed by seed is not dominance', () => {
    // a wins big on one seed and loses a little on the others.
    const f = classify('s', 'k', { a: runs(6, (i) => ({ profit: i === 0 ? 40000 : 9500 })), b: runs(6, () => ({})) });
    expect(f.verdict).not.toBe('dominant');
  });
  it('two equal options among different ones are flagged as duplicates', () => {
    const f = classify('s', 'k', { a: runs(5, () => ({ profit: 15000 })), b: runs(5, () => ({ morale: 75 })), c: runs(5, () => ({ morale: 75 })) });
    expect(f.verdict).toBe('duplicate');
    expect(f.equal).toEqual([['b', 'c']]);
  });
  it('too few seeds give no verdict', () => {
    const f = classify('s', 'k', { a: runs(MIN_SEEDS - 1, () => ({ profit: 20000 })), b: runs(MIN_SEEDS - 1, () => ({})) });
    expect(f.verdict).toBe('insufficient');
  });
  it('a decision the same option wins in every context is "always dominant"; different winners are contextual', () => {
    const win = (sc: string, d?: string) => ({ scenario: sc, kind: 'k', seeds: 6, verdict: d ? 'dominant' as const : 'tradeoff' as const, options: [], dominant: d, equal: [], dominated: [] });
    expect(summarize([win('x', 'a'), win('y', 'a')], ['k'])[0]!.overall).toBe('always-dominant');
    expect(summarize([win('x', 'a'), win('y')], ['k'])[0]!.overall).toBe('contextual');
    expect(summarize([], ['k'])[0]!.overall).toBe('unreached');
  });
  it('knows every decision kind the game can ask and measures many outcomes', () => {
    for (const k of MOMENT_KINDS) expect(ALL_DECISION_KINDS).toContain(k);
    expect(METRICS.length).toBeGreaterThanOrEqual(10);
  });
});

describe('decisions fixed in 0.45.0', () => {
  const seeds = [4500, 4501, 4502, 4503, 4504, 4505];
  const sc = (id: string) => SCENARIOS.find((s) => s.id === id)!;

  it('the big idea: saving it is no longer the same as sticking to the plan', () => {
    const [f] = auditScenario(sc('team-medium'), seeds, ['big_idea']);
    expect(f!.verdict).not.toBe('hollow');
    expect(f!.equal).not.toContainEqual(['postpone', 'keep']);
    const opt = (o: string) => f!.options.find((x) => x.option === o)!.mean;
    expect(opt('postpone').ideas).toBeGreaterThan(opt('keep').ideas); // the idea really waits for the next game
  });

  it('refactoring costs days now: no longer a free win', () => {
    const [f] = auditScenario(sc('team-medium'), seeds, ['debt_review']);
    expect(f!.verdict).not.toBe('dominant');
    const opt = (o: string) => f!.options.find((x) => x.option === o)!.mean;
    expect(opt('refactor').days).toBeGreaterThan(opt('live_with').days);
    expect(opt('refactor').debt).toBeLessThan(opt('live_with').debt);
  });

  it('a small table at a fair brings players into the community (it did nothing measurable before)', () => {
    const g = new Game(createNewGame(77));
    g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
    g.dispatch({ type: 'tutorial', action: 'skip' });
    unlockAll(g.state);
    g.state.company.money = 50000;
    g.dispatch({ type: 'start_project', name: 'Fair', topicId: 'kart', size: 'small', focus: 0.3, budget: 1000, days: 60, price: 9.99 });
    const pid = g.state.activeProjectId!;
    const ask = (option: string) => {
      const s = structuredClone(g.state);
      const h = new Game(s);
      s.pendingDecision = { id: 'D-fair', kind: 'game_fair', speakerId: s.founderId, text: { key: 'x' }, options: ['booth', 'table', 'skip'].map((id) => ({ id, label: { key: id }, hints: [] })), createdTick: s.tick, context: { projectId: pid, city: 'PixelFest' } };
      expect(h.dispatch({ type: 'choose_option', decisionId: 'D-fair', optionId: option }).ok).toBe(true);
      return h.state.company.community?.members ?? 0;
    };
    expect(ask('table')).toBeGreaterThanOrEqual(ask('skip') + SIM_CONFIG.storyEvents.fairTableFans);
  });

  it('keeping the vision is a real bet: better reviews, fewer players (it always won before)', () => {
    const [f] = auditScenario(sc('direction-deep'), seeds, ['vision_test']);
    expect(f!.verdict).not.toBe('dominant');
    const opt = (o: string) => f!.options.find((x) => x.option === o)!.mean;
    expect(opt('vision').score).toBeGreaterThan(opt('listen').score);
    expect(opt('vision').profit).toBeLessThan(opt('listen').profit);
  });
});
