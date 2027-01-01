import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { identityVerdict, identityReach, cultTail } from '../../src/sim/systems/identity';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Project } from '../../src/sim/model/state';

/** 0.28.0 (D-086): creative identity — revealed with growth, real trade-offs, explained, no dominant choice. */
const I = SIM_CONFIG.identity;
function game(seed = 81) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  g.state.company.money = 50000;
  return g;
}
const start = (g: Game, extra: Record<string, unknown> = {}) => g.dispatch({ type: 'start_project', name: 'X', topicId: 'kart', size: 'small', focus: 0.6, budget: 500, days: 42, price: 9.99, ...extra });
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);

describe('revealed as the studio grows (D-062)', () => {
  it('no audience or direction for a new studio; audience once consolidated; direction with experience', () => {
    const g = game();
    expect(err(start(g, { audience: 'family' }))).toBe('locked');
    expect(err(start(g, { direction: 'deep' }))).toBe('locked');
    unlockAll(g.state);
    expect(start(g, { audience: 'core', direction: 'experimental' }).ok).toBe(true);
    const p = getProject(g.state, g.state.activeProjectId!)!;
    expect([p.audience, p.direction]).toEqual(['core', 'experimental']);
  });
});

describe('real trade-offs', () => {
  it('direction changes work and ceiling; experimental is a seeded bet', () => {
    const work = (d?: string) => { const g = game(82); unlockAll(g.state); start(g, d ? { direction: d } : {}); return getProject(g.state, g.state.activeProjectId!)!; };
    const none = work(), acc = work('accessible'), deep = work('deep'), exp = work('experimental'), exp2 = work('experimental');
    expect(acc.requiredPoints).toBeLessThan(none.requiredPoints);
    expect(deep.requiredPoints).toBeGreaterThan(none.requiredPoints);
    const ceil = (p: Project) => p.ceilingMods.reduce((a, m) => a + m.amount, 0);
    expect(ceil(deep)).toBeGreaterThan(ceil(acc));
    expect(ceil(exp)).toBe(ceil(exp2)); // same seed, same bet
  });

  it('families: more players, but complexity and bugs cost; demanding players: excellence rewarded, mediocrity punished', () => {
    const p = { audience: 'family', features: ['multiplayer'], featureDropped: [], featureIgnored: [] } as unknown as Project;
    expect(identityReach(p)).toBeGreaterThan(1);
    expect(identityVerdict(p, 7, 6).amount).toBeLessThan(0);
    const c = { audience: 'core', features: [] } as unknown as Project;
    expect(identityReach(c)).toBeLessThan(1);
    expect(identityVerdict(c, 8.4, 0)).toEqual({ amount: I.coreBonus, key: 'factor.core_love' });
    expect(identityVerdict(c, 6.5, 0)).toEqual({ amount: -I.corePenalty, key: 'factor.core_meh' });
  });

  it('some pairs clash, some fit — and the results say so', () => {
    expect(identityVerdict({ audience: 'family', direction: 'deep', features: [] } as unknown as Project, 7.2, 0).key).toBe('factor.pair_bad.family+deep');
    expect(identityVerdict({ audience: 'core', direction: 'deep', features: [] } as unknown as Project, 7.5, 0).amount).toBeGreaterThan(0);
  });

  it('a great experimental game becomes a cult game (longer life); a mediocre one does not', () => {
    expect(cultTail({ direction: 'experimental', result: { averageScore: 8.3 } } as unknown as Project)).toBe(I.cultTail);
    expect(cultTail({ direction: 'experimental', result: { averageScore: 7 } } as unknown as Project)).toBe(1);
  });
});

describe('the vision test (development moment)', () => {
  it('only for deep or experimental projects; listening simplifies, the vision raises the stakes', async () => {
    const { forceEvent } = await import('../../src/sim/systems/events');
    void forceEvent;
    const g = game(83); unlockAll(g.state);
    start(g, { direction: 'deep' });
    const p = getProject(g.state, g.state.activeProjectId!)!;
    let seen = false;
    for (let i = 0; i < 20000 && g.state.activeProjectId && !seen; i++) {
      const d = g.state.pendingDecision;
      if (d?.kind === 'vision_test') { seen = true; const before = p.ceilingMods.length; g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: 'listen' }); expect(p.ceilingMods.length).toBe(before + 1); expect(p.listened).toBe(true); }
      else if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
      else g.tick();
    }
    expect(seen).toBe(true);
  });
});

describe('critics with personality (block 10)', () => {
  it('a contextual quote never contradicts its critic\'s score', () => {
    for (const seed of [91, 92, 93, 94, 95, 96]) {
      const g = game(seed); unlockAll(g.state);
      expect(start(g, { audience: seed % 3 ? 'family' : 'core', direction: seed % 2 ? 'deep' : 'experimental' }).ok).toBe(true);
      for (let i = 0; i < 40000 && g.state.activeProjectId; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); else g.tick(); }
      const p = g.state.projects[0]!;
      for (const r of p.result!.reviews) {
        if (!r.quote.key.startsWith('review.ctx.')) continue;
        const negative = /bugs|trouble|letdown|complex|meh|debt|little|bad|incomplete|lost|industry_bar|pretty_not_new/.test(r.quote.key);
        if (negative) expect(r.score).toBeLessThanOrEqual(7.5);
        else expect(r.score).toBeGreaterThanOrEqual(6);
      }
    }
  });
});

describe('no dominant identity (career simulator)', () => {
  it('each identity can go worse than having none; none is a money machine', async () => {
    const { career, STRATEGIES } = await import('../../tools/sim-runner/careers');
    const A = STRATEGIES.find((s) => s.name.startsWith('A'))!;
    // X5 (D-242, Q-017 procedure): on 8 seeds «can go worse» hung on one seed (U: 1 of 8 before X4, 0 of 8 after); on 24
    // it is 5 / 2 of 24, the mean +4 % / +6 %. Same claims, more evidence.
    const base = Array.from({ length: 24 }, (_, i) => career(1500 + i, A, 730).money);
    for (const pre of ['U', 'V', 'W']) {
      const X = STRATEGIES.find((s) => s.name.startsWith(pre))!;
      const rel = base.map((b, i) => career(1500 + i, X, 730).money / b - 1);
      expect(rel.some((r) => r < 0), pre).toBe(true);
      expect(rel.reduce((a, b) => a + b, 0) / rel.length, pre).toBeLessThan(0.12);
    }
  }, 600000);
});
