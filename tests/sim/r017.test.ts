import { describe, expect, it } from 'vitest';
import { career, mean, STRATEGIES } from '../../tools/sim-runner/careers';
import { featureReach, integrationFactor, reachFit } from '../../src/sim/systems/features';
import { ambitionBar } from '../../src/sim/systems/ambition';
import { getFeature } from '../../src/content/features';
import { createNewGame } from '../../src/sim/state';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Project } from '../../src/sim/model/state';

/** 0.34.0 (D-098): R-017 — features are real work and are not a free multiplier. */
describe('features cost real work (R-017, D-098)', () => {
  it('reach only applies where the feature fits the topic (multiplayer: karts yes, cat puzzle no)', () => {
    const mp = getFeature('multiplayer')!;
    expect(reachFit(mp, 'kart')).toBe(1);
    expect(reachFit(mp, 'cat-puzzle')).toBeLessThan(0.3);
    expect(featureReach({ features: ['multiplayer'], topicId: 'kart' } as Project)).toBeGreaterThan(featureReach({ features: ['multiplayer'], topicId: 'cat-puzzle' } as Project));
    // Universal features (no fit table) always apply.
    expect(reachFit(getFeature('cross_platform')!, 'cat-puzzle')).toBe(1);
  });

  it('reach has diminishing returns: two reach features are worth less than the sum', () => {
    const one = featureReach({ features: ['multiplayer'], topicId: 'kart' } as Project) - 1;
    const two = featureReach({ features: ['multiplayer', 'cross_platform'], topicId: 'kart' } as Project) - 1;
    expect(two).toBeGreaterThan(one);
    expect(two).toBeLessThan(one + (featureReach({ features: ['cross_platform'], topicId: 'kart' } as Project) - 1));
  });

  it('integration: the cost per feature grows with how many there are', () => {
    expect(integrationFactor(1)).toBe(1);
    expect(integrationFactor(3)).toBeGreaterThan(integrationFactor(2));
    expect(3 * integrationFactor(3)).toBeGreaterThan(3 * 1.5); // three features cost more than three alone
  });

  it('an ambitious game is a phenomenon by beating what is expected of THIS studio', () => {
    const s = createNewGame(1);
    const mk = (score: number) => ({ id: `q${score}`, result: { averageScore: score } }) as unknown as Project;
    const p = { id: 'p' } as Project;
    expect(ambitionBar(s, p).phenomenon).toBe(SIM_CONFIG.ambition.phenomenonAt); // a new studio: the fixed bar
    s.projects.push(mk(8.6), mk(8.8), mk(8.7));
    expect(ambitionBar(s, p).phenomenon).toBeCloseTo(8.7 + SIM_CONFIG.ambition.expectationMargin);
    expect(ambitionBar(s, p).letdown).toBeCloseTo(8.7 - SIM_CONFIG.ambition.expectationMargin);
  });
});

describe('non-dominance with the career simulator (R-017)', () => {
  // 0.38.0: 12 seeds (was 4). Measured: one career differs from another by ±10–20 %, so 4 seeds flipped
  // with any unrelated change (bad features: +0.6 % on 4 seeds, −7.8 % on 12). The expectations are unchanged.
  const seeds = Array.from({ length: 12 }, (_, i) => 1500 + i);
  const z = STRATEGIES.find((s) => s.name.startsWith('Z '))!;
  const variant = (f: (n: any) => any) => ({ ...z, next: (g: any, c: any) => { const n = z.next(g, c) as any; return n.kind === 'game' && n.size === 'medium' ? f(n) : n; } });
  const money = (st: any) => mean(seeds.map((sd) => career(sd, st, 365 * 4).money));
  it('the same time spent on making games sooner is worth as much as features that fit', () => {
    const fit = money(variant((n) => ({ ...n, features: ['multiplayer', 'customization'] })));
    const sooner = money(variant((n) => ({ ...n, days: 56 })));
    // Features that fit are a real choice, not a free multiplier: within ±35 % of using that time to ship sooner
    // (1.11 on these 12 seeds, 1.15 on 30).
    expect(fit / sooner).toBeGreaterThan(0.65);
    expect(fit / sooner).toBeLessThan(1.35);
  }, 600000);

  // Q-017 / Q-018 (31-12): on 30 seeds this is NOT true: bad features end a 4-year career with 1.01× the money (0.99× on
  // 0.51.0); lower on 15 of 30 seeds, blocks of 10 from 0.92 to 1.09. On 12 seeds it passed or failed with any change
  // elsewhere. Kept as it is: making bad features cost is a balance change, the owner's call.
  it('badly chosen features lose money over a career (30 seeds)', () => {
    const seeds30 = Array.from({ length: 30 }, (_, i) => 1500 + i);
    const money30 = (st: any) => mean(seeds30.map((sd) => career(sd, st, 365 * 4).money));
    expect(money30(variant((n) => ({ ...n, features: ['story', 'open_world', 'smart_ai'] })))).toBeLessThan(money30(z));
  }, 900000);
});
