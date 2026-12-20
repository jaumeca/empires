import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { unlockAll, unlocked } from '../../src/sim/systems/progress';
import { ambitionCoordination, bigExpectation } from '../../src/sim/systems/ambition';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Empirian } from '../../src/sim/model/state';

/** 0.26.0 (D-080): big productions — requirements, a plan with real trade-offs, expectations, a bet. */
const B = SIM_CONFIG.big;
function studio(team = 3, seed = 31) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 200000;
  const f = g.state.empirians[0]!;
  for (let i = 1; i < team; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-b${i}`, name: `B${i}`, hiredDay: 1, salary: 400, trait: 'sociable' });
  return g;
}
const big = (extra: Record<string, unknown> = {}) => ({ type: 'start_project' as const, name: 'Epopeya', topicId: 'pirates', size: 'large' as const, focus: 0.5, budget: 20000, days: 168, price: 19.99, ...extra });
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);

describe('requirements', () => {
  it('a milestone, a team of three and a real budget', () => {
    const g = studio(2);
    g.state.progress = { seen: [], days: {} };
    expect(unlocked(g.state, 'bigproduction')).toBe(false);
    expect(err(g.dispatch(big()))).toBe('locked');
    unlockAll(g.state);
    expect(err(g.dispatch(big()))).toBe('large_team');
    const g3 = studio(3);
    expect(err(g3.dispatch(big({ budget: 5000 })))).toBe('large_budget');
    expect(err(g3.dispatch(big({ days: B.maxDays + 7 })))).toBe('invalid_duration');
    expect(g3.dispatch(big({ days: B.maxDays })).ok).toBe(true);
  });

  it('the milestone (M6): a record — games out, medium ones among them (one good), and a team of three', () => {
    const g = studio(3);
    g.state.progress = { seen: [], days: {} };
    const M = SIM_CONFIG.milestones;
    expect(unlocked(g.state, 'bigproduction')).toBe(false);
    // One good medium game is no longer enough on its own.
    g.state.projects.push({ id: 'P-m', size: 'medium', phase: 'released', result: { averageScore: 7.2 } } as never);
    expect(unlocked(g.state, 'bigproduction')).toBe(false);
    for (let i = 1; i < M.bigMedium; i++) g.state.projects.push({ id: `P-m${i}`, size: 'medium', phase: 'released', result: { averageScore: 6.5 } } as never);
    for (let i = M.bigMedium; i < M.bigGames - 1; i++) g.state.projects.push({ id: `P-s${i}`, size: 'small', phase: 'released', result: { averageScore: 7 } } as never);
    expect(unlocked(g.state, 'bigproduction')).toBe(false); // one game short
    g.state.projects.push({ id: 'P-last', size: 'small', phase: 'released', result: { averageScore: 7 } } as never);
    expect(unlocked(g.state, 'bigproduction')).toBe(true);
    // Without a good one among the medium games, no.
    g.state.projects.find((p) => p.id === 'P-m')!.result!.averageScore = 6;
    expect(unlocked(g.state, 'bigproduction')).toBe(false);
  });
});

describe('the plan: real trade-offs', () => {
  it('polished visuals: higher ceiling, more work; specialised QA: fewer bugs, paid up front; campaign: interest, paid, a higher bar', () => {
    const plain = studio(); plain.dispatch(big());
    const rich = studio(); const m0 = rich.state.company.money;
    rich.dispatch(big({ big: { visuals: 'high', qa: true, campaign: 2 } }));
    const p0 = getProject(plain.state, plain.state.activeProjectId!)!, p1 = getProject(rich.state, rich.state.activeProjectId!)!;
    expect(p1.requiredPoints).toBeGreaterThan(p0.requiredPoints);
    expect(p1.ceilingMods.reduce((a, m) => a + m.amount, 0)).toBeGreaterThan(p0.ceilingMods.reduce((a, m) => a + m.amount, 0));
    expect(p1.bugRateMods.some((m) => m.factor === B.qaBugs)).toBe(true);
    expect(p1.hype).toBeGreaterThan(p0.hype + 0.5);
    expect(m0 - rich.state.company.money).toBe(B.qaCost + B.campaignCost[2]!);
    expect(bigExpectation(p1)).toBeGreaterThan(bigExpectation(p0));
  });

  it('cannot afford the plan → refused before anything changes', () => {
    const g = studio();
    g.state.company.money = 30000;
    expect(err(g.dispatch(big({ budget: 20000, big: { visuals: 'standard', qa: true, campaign: 2 } })))).toBe('budget_exceeds_money');
    expect(g.state.activeProjectId).toBeNull();
    expect(g.state.company.money).toBe(30000);
  });
});

describe('a big team needs coordination; experience helps', () => {
  it('more people cost more coordination; the founder\'s management softens it', () => {
    const g = studio(5);
    g.dispatch(big());
    const p = getProject(g.state, g.state.activeProjectId!)!;
    g.state.empirians[0]!.skills.management = 1;
    const novice = ambitionCoordination(g.state, p);
    g.state.empirians[0]!.skills.management = 9;
    const expert = ambitionCoordination(g.state, p);
    expect(novice).toBeLessThan(1);
    expect(expert).toBeGreaterThan(novice);
  });
});

describe('a memorable success or a letdown, and never the end of the game', () => {
  it('below what the public expected: a letdown on sales for some weeks; very good: memorable', async () => {
    const { ambitionVerdict } = await import('../../src/sim/systems/ambition');
    const g = studio();
    g.dispatch(big({ big: { visuals: 'standard', qa: false, campaign: 2 } }));
    const p = getProject(g.state, g.state.activeProjectId!)!;
    p.result = { averageScore: 7.2, releasedDay: g.state.day } as NonNullable<typeof p.result>;
    ambitionVerdict(g.state, p, () => {});
    expect(p.result!.salesBoost?.factor).toBe(B.letdownSales);
    p.result = { averageScore: 8.6, releasedDay: g.state.day } as NonNullable<typeof p.result>;
    ambitionVerdict(g.state, p, () => {});
    expect(p.result!.salesBoost?.factor).toBe(B.phenomenonSales);
  });

  it('a bet, not a dominant strategy: big productions do not always beat the same team making medium games', async () => {
    const { career, STRATEGIES } = await import('../../tools/sim-runner/careers');
    const P = STRATEGIES.find((s) => s.name.startsWith('P'))!, K = STRATEGIES.find((s) => s.name.startsWith('K'))!;
    const rel: number[] = [];
    for (let sd = 1300; sd < 1308; sd++) rel.push(career(sd, P, 365 * 5).money / career(sd, K, 365 * 5).money - 1);
    const mean = rel.reduce((a, b) => a + b, 0) / rel.length;
    expect(rel.filter((r) => r < 0).length).toBeGreaterThanOrEqual(2); // it can go wrong
    expect(mean).toBeLessThan(0.2); // no money press
    expect(rel.some((r) => r > 0.08)).toBe(true); // but it can pay off
  }, 300000);
});
