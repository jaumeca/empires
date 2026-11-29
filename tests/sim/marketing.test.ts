import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { fameRelease } from '../../src/sim/systems/reputation';
import { promiseRelease, campaignCost } from '../../src/sim/systems/marketing';
import { SIM_CONFIG } from '../../src/sim/config';

/** 0.27.0 (D-083): announcing, campaigns and promises — remembered, never punished twice. */
const M = SIM_CONFIG.marketing;
function game(seed = 61) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 50000;
  g.dispatch({ type: 'start_project', name: 'Faro', topicId: 'kart', size: 'small', focus: 0.6, features: ['customization'], budget: 1000, days: 42, price: 9.99 });
  return { g, p: getProject(g.state, g.state.activeProjectId!)! };
}
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);

describe('announcing (D-083)', () => {
  it('not for the very first game (D-062); once per game; interest, more with a promise and a campaign (paid)', () => {
    const { g, p } = game();
    g.state.progress = { seen: [], days: {} };
    expect(err(g.dispatch({ type: 'announce', promise: 'none', campaign: 0 }))).toBe('locked');
    unlockAll(g.state);
    const h0 = p.hype, m0 = g.state.company.money;
    expect(g.dispatch({ type: 'announce', promise: 'polish', campaign: 1 }).ok).toBe(true);
    expect(p.hype).toBeGreaterThan(h0 + M.announceHype + M.promiseHype);
    expect(m0 - g.state.company.money).toBe(campaignCost(p, 1));
    expect(err(g.dispatch({ type: 'announce', promise: 'none', campaign: 0 }))).toBe('already_announced');
  });

  it('too late once the game is being polished', () => {
    const { g, p } = game();
    p.phase = 'polish';
    expect(err(g.dispatch({ type: 'announce', promise: 'none', campaign: 0 }))).toBe('too_late_to_announce');
  });
});

describe('promises: remembered, never punished twice', () => {
  it('a promised date makes the existing on-time / late effect count more (not a second penalty)', () => {
    const rel = (promise: 'none' | 'date', late: number) => {
      const { g, p } = game(62);
      if (promise === 'date') g.dispatch({ type: 'announce', promise, campaign: 0 });
      p.result = { releasedDay: p.originalDeadlineDay + late, averageScore: 7, reviews: [] } as never;
      const before = g.state.company.fame?.reliability ?? 0;
      fameRelease(g.state, p, () => {});
      return (g.state.company.fame?.reliability ?? 0) - before;
    };
    expect(rel('date', 0)).toBeCloseTo(rel('none', 0) * M.dateFactor, 1);
    expect(rel('date', 20)).toBeLessThan(rel('none', 20));
  });

  it('a polish promise: kept with a good score (trust up), broken below it (trust down) — the score is not touched', () => {
    for (const [score, up] of [[8.1, true], [6.4, false]] as const) {
      const { g, p } = game(63);
      g.dispatch({ type: 'announce', promise: 'polish', campaign: 0 });
      p.result = { releasedDay: g.state.day, averageScore: score, reviews: [] } as unknown as NonNullable<typeof p.result>;
      const before = g.state.company.fame?.reliability ?? 0;
      promiseRelease(g.state, p, () => {});
      const d = (g.state.company.fame?.reliability ?? 0) - before;
      expect(up ? d > 0 : d < 0).toBe(true);
      expect(p.result!.averageScore).toBe(score);
      expect(g.state.story.memories.some((m) => m.text.key === `ledger.promise.polish.${up ? 'kept' : 'broken'}`)).toBe(true);
    }
  });

  it('a features promise is broken by cutting a feature', () => {
    const { g, p } = game(64);
    g.dispatch({ type: 'announce', promise: 'features', campaign: 0 });
    p.featureDropped = ['customization'];
    p.result = { releasedDay: g.state.day, averageScore: 7.5, reviews: [] } as never;
    promiseRelease(g.state, p, () => {});
    expect(g.state.ledger.some((l) => l.text.key === 'ledger.promise.features.broken')).toBe(true);
  });

  it('a big campaign for a weak game oversold it: fewer sales for a few weeks; a good game is fine', () => {
    for (const [score, oversold] of [[6.2, true], [7.8, false]] as const) {
      const { g, p } = game(65);
      g.dispatch({ type: 'announce', promise: 'none', campaign: 2 });
      p.result = { releasedDay: g.state.day, averageScore: score, reviews: [] } as unknown as NonNullable<typeof p.result>;
      promiseRelease(g.state, p, () => {});
      expect(!!p.result!.salesBoost).toBe(oversold);
    }
  });

  it('a big production has its campaign in its plan: none here', () => {
    const { g, p } = game();
    p.size = 'large';
    const m0 = g.state.company.money;
    g.dispatch({ type: 'announce', promise: 'none', campaign: 2 });
    expect(g.state.company.money).toBe(m0);
    expect(p.announced?.campaign).toBe(0);
  });
});

describe('announce little and surprise, or promise big (D-083)', () => {
  it('a great game nobody announced surprises (word of mouth); not the first game', () => {
    const { g, p } = game(66);
    g.state.projects.push({ id: 'P-old', result: { averageScore: 7 } } as never);
    p.result = { releasedDay: g.state.day, averageScore: 8.2, reviews: [] } as unknown as NonNullable<typeof p.result>;
    promiseRelease(g.state, p, () => {});
    expect(p.result!.salesBoost?.factor).toBe(M.surpriseSales);
  });

  it('no dominant answer: announcing with promises does not always beat staying quiet', async () => {
    const { career, STRATEGIES } = await import('../../tools/sim-runner/careers');
    const A = STRATEGIES.find((s) => s.name.startsWith('A'))!, T = STRATEGIES.find((s) => s.name.startsWith('T'))!;
    const rel: number[] = [];
    for (let sd = 1400; sd < 1410; sd++) rel.push(career(sd, T, 730).money / career(sd, A, 730).money - 1);
    expect(rel.filter((r) => r < 0).length).toBeGreaterThanOrEqual(2);
    expect(rel.reduce((a, b) => a + b, 0) / rel.length).toBeLessThan(0.1);
  }, 300000);
});
