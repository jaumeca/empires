import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { resolveCrossroads, superBlock, superCeiling, superVerdict } from '../../src/sim/systems/superproduction';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Empirian, Project } from '../../src/sim/model/state';

/** 0.36.0 (D-105): superproductions — a real investment with a memorable outcome. */
function studio(people = 8, seed = 362) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 3_000_000;
  g.state.office.size = 'hq';
  (g.state.company.tech ??= {}).superproduction = 1;
  g.state.day = 4 * 365; // B5 (D-208): the top of the ladder, presented in year 5 (unlockAll opens it)
  const f = g.state.empirians[0]!;
  for (let i = 1; i < people; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-s${i}`, name: `S${i}`, hiredDay: 1, salary: 400 });
  return g;
}
const SP = SIM_CONFIG.superprod;
const start = (g: Game, budget: number, extra: Record<string, unknown> = {}) => g.dispatch({ type: 'start_project', name: 'Opus', topicId: 'pirates', size: 'large', focus: 0.5, budget, days: 300, price: 39.99, big: { visuals: 'standard', qa: false, campaign: 0, super: true }, ...extra } as never);

describe('superproductions (D-105)', () => {
  it('need the tool, the headquarters, eight people and a real budget', () => {
    const g = studio();
    expect(superBlock(g.state, 200000, 300)).toBe(null);
    expect(superBlock(g.state, 100000, 300)).toBe('super_budget');
    expect(superBlock(g.state, 2_000_000, 300)).toBe('super_budget');
    // B5 (D-208): everything else ready, but the rung not presented yet (before year 5): not yet.
    g.state.progress!.seen = g.state.progress!.seen.filter((id) => id !== 'superproduction');
    g.state.day = 4 * 365 - 1;
    expect(superBlock(g.state, 200000, 300)).toBe('super_year');
    g.state.day = 4 * 365;
    expect(superBlock(g.state, 200000, 300)).toBe('super_year'); // year 5 alone is not enough: a career behind (10 games)
    g.state.progress!.seen.push('superproduction');
    g.state.office.size = 'studio';
    expect(superBlock(g.state, 200000, 300)).toBe('super_office');
    const small = studio(5);
    expect(superBlock(small.state, 200000, 300)).toBe('super_team');
    const noTool = studio();
    delete noTool.state.company.tech!.superproduction;
    expect(start(noTool, 200000).ok).toBe(false);
  });

  it('the money buys quality with diminishing returns', () => {
    const a = superCeiling(150000), b = superCeiling(500000), c = superCeiling(1_500_000);
    expect(a).toBeCloseTo(SP.ceilingBase);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    expect(c - b).toBeLessThan((b - a) * 1.2); // ×3 more money adds about the same as the first ×3.3
  });

  it('starts with more work, more quality, the Daily watching, and up to a year', () => {
    const g = studio();
    const r = start(g, 400000, { days: 360 });
    expect(r.ok).toBe(true);
    const p = g.state.projects[0]!;
    expect(p.big?.super).toBe(true);
    expect(p.requiredPoints).toBe(Math.round(SIM_CONFIG.work.requiredPoints.large! * SP.work));
    expect(p.ceilingMods.some((m) => Math.abs(m.amount - superCeiling(400000)) < 1e-9)).toBe(true);
    expect(g.state.world.news.some((n) => n.kind === 'super_announced')).toBe(true);
    const plain = studio();
    expect(plain.dispatch({ type: 'start_project', name: 'B', topicId: 'pirates', size: 'large', focus: 0.5, budget: 50000, days: 360, price: 29.99, big: { visuals: 'standard', qa: false, campaign: 0 } } as never).ok).toBe(false);
  });

  it('the crossroads: every option changes something different', () => {
    const mk = () => { const g = studio(); start(g, 300000); return { g, p: g.state.projects[0]! }; };
    const polish = mk(); const d0 = polish.p.deadlineDay; resolveCrossroads(polish.g.state, polish.p, 'polish');
    expect(polish.p.deadlineDay).toBe(d0 + SP.crossroads.polishDays);
    const cut = mk(); const w0 = cut.p.requiredPoints; resolveCrossroads(cut.g.state, cut.p, 'cut');
    expect(cut.p.requiredPoints).toBeLessThan(w0);
    const hype = mk(); const h0 = hype.p.hype; const m0 = hype.g.state.company.money; resolveCrossroads(hype.g.state, hype.p, 'hype');
    expect(hype.p.hype).toBeGreaterThan(h0);
    expect(m0 - hype.g.state.company.money).toBe(SP.crossroads.hypeCost);
    expect(hype.p.big!.barMod).toBe(SP.crossroads.hypeBar);
  });

  it('a landmark or a letdown is remembered, in the Daily and in reputation', () => {
    const g = studio(); start(g, 300000);
    const p = g.state.projects[0]!;
    const fake = (score: number) => { p.result = { averageScore: score } as Project['result']; return p; };
    const rep0 = g.state.company.reputation;
    superVerdict(g.state, fake(9.8), 8, () => {});
    expect(g.state.company.reputation).toBe(Math.min(100, rep0 + SP.landmarkRep));
    expect(p.result!.salesBoost?.factor).toBe(SP.landmarkSales);
    expect(g.state.world.news.some((n) => n.kind === 'super_landmark')).toBe(true);
    expect(g.state.story.memories.some((m) => m.fact === `super:${p.id}` && m.kind === 'legacy')).toBe(true);
    const g2 = studio(); start(g2, 300000);
    const p2 = g2.state.projects[0]!;
    p2.result = { averageScore: 6.5 } as Project['result'];
    const r0 = g2.state.company.reputation;
    superVerdict(g2.state, p2, 8, () => {});
    expect(g2.state.company.reputation).toBe(Math.max(0, r0 - SP.letdownRep));
    expect(p2.result!.salesBoost?.factor).toBe(SP.letdownSales);
  });

  it('plays through to release with the crossroads offered once', () => {
    const g = studio(); start(g, 300000);
    const p = g.state.projects[0]!;
    let crossroads = 0;
    for (let i = 0; i < 8 * 420 && p.phase !== 'released'; i++) {
      const d = g.state.pendingDecision;
      if (d) {
        if (d.kind === 'super_crossroads') crossroads++;
        g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[0]!.id } as never);
      }
      g.tick();
    }
    expect(crossroads).toBe(1);
    expect(p.phase).toBe('released');
    expect(g.state.projects.find((q) => q.id === p.id)!.result!.averageScore).toBeGreaterThan(0);
  });
});
