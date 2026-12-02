import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { editionBlock, editionCost, supportOf } from '../../src/sim/systems/products';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Project } from '../../src/sim/model/state';

/** 0.28.0 (D-087): special editions — real requirements, paid, once, never a money loop. */
const K = SIM_CONFIG.products;
function step(g: Game) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); else g.tick(); }
function studio(seed = 101) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 100000;
  return g;
}
function release(g: Game, name: string, extra: Record<string, unknown> = {}): Project {
  g.dispatch({ type: 'start_project', name, topicId: 'kart', size: 'small', focus: 0.6, budget: 500, days: 35, price: 9.99, ...extra });
  const id = g.state.activeProjectId!;
  for (let i = 0; i < 40000 && g.state.activeProjectId; i++) step(g);
  return getProject(g.state, id)!;
}
const runSupport = (g: Game) => { for (let i = 0; i < 40000 && g.state.support; i++) step(g); };

describe('remaster', () => {
  it('only for a well-loved game, a couple of years later; paid; once; back in the shops', () => {
    const g = studio();
    const p = release(g, 'Clásico');
    p.result!.averageScore = 7.0;
    expect(editionBlock(g.state, p, 'remaster')).toBe('not_beloved');
    p.result!.averageScore = 8.2;
    expect(editionBlock(g.state, p, 'remaster')).toBe('too_recent');
    p.result!.releasedDay = g.state.day - K.remasterMinAge - 1;
    p.result!.salesEnded = true;
    expect(editionBlock(g.state, p, 'remaster')).toBeNull();
    const m0 = g.state.company.money;
    expect(g.dispatch({ type: 'start_support', projectId: p.id, kind: 'remaster' }).ok).toBe(true);
    expect(m0 - g.state.company.money).toBe(editionCost('remaster'));
    runSupport(g);
    expect(supportOf(p).remastered).toBeDefined();
    expect(p.result!.salesEnded).toBe(false);
    expect(p.result!.updateWave?.strength).toBe(K.remasterWave);
    expect(editionBlock(g.state, p, 'remaster')).toBe('already_done');
  });
});

describe('definitive edition and saga collection', () => {
  it('the definitive edition comes after its updates; the collection reunites a saga of three, once', () => {
    const g = studio(102);
    const a = release(g, 'Saga');
    a.result!.averageScore = 8;
    const b = release(g, 'Saga 2', { sequelOf: a.id });
    b.result!.averageScore = 7.8; // a sequel needs a liked original
    const c = release(g, 'Saga 3', { sequelOf: b.id });
    expect(editionBlock(g.state, a, 'definitive')).toBe('needs_updates');
    for (const q of [a, b, c]) { q.result!.releasedDay = g.state.day - 400; q.result!.salesEnded = true; }
    expect(editionBlock(g.state, b, 'collection')).toBe('no_saga'); // the first entry carries it
    expect(editionBlock(g.state, a, 'collection')).toBeNull();
    g.dispatch({ type: 'start_support', projectId: a.id, kind: 'collection' });
    runSupport(g);
    expect([a, b, c].every((q) => !q.result!.salesEnded && !!q.result!.updateWave)).toBe(true);
    expect(editionBlock(g.state, a, 'collection')).toBe('already_done');
  });

  it('never a money loop: once done, each edition is refused', () => {
    const g = studio(103);
    const p = release(g, 'Una');
    p.result!.averageScore = 8.5; p.result!.releasedDay = g.state.day - 800;
    g.dispatch({ type: 'start_support', projectId: p.id, kind: 'remaster' });
    runSupport(g);
    const r = g.dispatch({ type: 'start_support', projectId: p.id, kind: 'remaster' });
    expect(r.ok ? null : r.error).toBe('already_done');
  });
});
