import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll, unlocked } from '../../src/sim/systems/progress';
import { effectiveRisk } from '../../src/sim/systems/features';
import { idleTools, idleToolsCost, researchBlock, techEffect, techLevel, techUpkeep, PARTIAL_CHANCE } from '../../src/sim/systems/research';
import { SIM_CONFIG } from '../../src/sim/config';
import { getFeature } from '../../src/content/features';
import { getTech, TECHS } from '../../src/content/tech';
import type { Empirian, Project } from '../../src/sim/model/state';

/** 0.30.0 (D-091): research and the studio's own technology — real work, real effects, sometimes only half. */
function studio(people = 3, seed = 161) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 200000;
  const f = g.state.empirians[0]!;
  for (let i = 1; i < people; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-r${i}`, name: `R${i}`, hiredDay: 1, salary: 400, trait: 'curious' });
  return g;
}
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);
const finish = (g: Game) => { for (let i = 0; i < 40000 && g.state.research; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1]!.id }); else g.tick(); } };

describe('research (D-091)', () => {
  it('revealed for a consolidated studio only (D-062)', () => {
    const g = studio();
    g.state.progress = { seen: [], days: {} };
    expect(unlocked(g.state, 'research')).toBe(false);
    expect(err(g.dispatch({ type: 'start_research', techId: 'netcode' }))).toBe('locked');
  });

  it('costs money up front, takes time, and leaves a tool of the studio (level ½ or 1)', () => {
    const g = studio();
    const m0 = g.state.company.money;
    expect(g.dispatch({ type: 'start_research', techId: 'netcode' }).ok).toBe(true);
    expect(m0 - g.state.company.money).toBe(getTech('netcode').cost);
    const day0 = g.state.day;
    finish(g);
    expect(g.state.day - day0).toBeGreaterThan(3);
    expect([0.5, 1]).toContain(techLevel(g.state, 'netcode'));
    expect(techUpkeep(g.state)).toBe(getTech('netcode').upkeep);
  });

  it('sometimes only half works (seeded), and a second round refines it', () => {
    const levels = new Set<number>();
    for (let seed = 170; seed < 200 && levels.size < 2; seed++) { const g = studio(3, seed); g.dispatch({ type: 'start_research', techId: 'test_suite' }); finish(g); levels.add(techLevel(g.state, 'test_suite')); }
    expect(levels).toEqual(new Set([0.5, 1]));
    expect(PARTIAL_CHANCE).toBeGreaterThan(0);
    const g = studio(3, 171); g.state.company.tech = { test_suite: 0.5 };
    g.dispatch({ type: 'start_research', techId: 'test_suite' }); finish(g);
    expect(techLevel(g.state, 'test_suite')).toBe(1);
  });

  it('real effects, not a percentage of productivity: risk of the features it covers, testing, coordination', () => {
    const g = studio();
    const mp = getFeature('multiplayer')!;
    const before = effectiveRisk(g.state, mp);
    g.state.company.tech = { netcode: 1, test_suite: 1 };
    expect(effectiveRisk(g.state, mp)).toBeLessThan(before);
    expect(effectiveRisk(g.state, getFeature('story')!)).toBe(effectiveRisk(studio().state, getFeature('story')!)); // not covered
    expect(techEffect(g.state, 'testing')).toBeGreaterThan(0);
    expect(TECHS.every((t) => Object.keys(t.effect).length > 0 || !!t.unlocks)).toBe(true);
  });

  it('next to a game only with a second team; the second team researches while the main one makes the game', () => {
    const g = studio(4);
    g.dispatch({ type: 'start_project', name: 'Juego', topicId: 'kart', size: 'small', focus: 0.6, budget: 500, days: 56, price: 9.99 });
    expect(researchBlock(g.state, 'netcode')).toBe('busy');
    g.dispatch({ type: 'set_team', empirianId: 'E-r1', team: 'side' });
    expect(g.dispatch({ type: 'start_research', techId: 'netcode' }).ok).toBe(true);
    const p = g.state.projects[0]!;
    const w0 = p.workDone.design + p.workDone.tech, r0 = g.state.research!.done;
    for (let i = 0; i < 24; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1]!.id }); else g.tick(); }
    expect(p.workDone.design + p.workDone.tech).toBeGreaterThan(w0);
    expect(g.state.research!.done).toBeGreaterThan(r0);
  });

  it('a maxed tool cannot be researched again', () => {
    const g = studio();
    g.state.company.tech = { netcode: 2 };
    expect(researchBlock(g.state, 'netcode')).toBe('tech_maxed');
  });
});

describe('non-dominance (D-090/D-091, measured with the career simulator)', () => {
  const pick = async (pre: string) => { const { STRATEGIES } = await import('../../tools/sim-runner/careers'); return STRATEGIES.find((s) => s.name.startsWith(pre))!; };
  it('D-151: a tool none of the latest games used costs licences for every person; using it again stops the cost', () => {
    const g = studio(4);
    const s = g.state;
    const game = (features: string[], size = 'medium') => ({ id: `P-${s.projects.length}`, features, size } as unknown as Project);
    s.company.tech = { netcode: 1, test_suite: 1, build_pipeline: 1 };
    expect(idleTools(s)).toEqual([]); // no games yet: nothing to judge
    const base = TECHS.reduce((a, t) => a + (techLevel(s, t.id) ? t.upkeep : 0), 0);
    s.projects.push(game([]), game(['story']), game([]));
    // Simple games without online play: the network code and the test suite go unused; a tool that only opens options never counts.
    expect(idleTools(s).sort()).toEqual(['netcode', 'test_suite']);
    expect(idleToolsCost(s)).toBe(2 * SIM_CONFIG.tree.idleSeat * 4);
    expect(techUpkeep(s)).toBe(base + idleToolsCost(s));
    // One of the last games with online play and several features: both tools in use again.
    s.projects.push(game(['multiplayer', 'story']));
    expect(idleTools(s)).toEqual([]);
    expect(techUpkeep(s)).toBe(base);
    // A large game uses the test suite even with one feature; old games no longer count.
    s.projects.push(game([], 'large'), game([]), game([]));
    expect(idleTools(s)).toEqual(['netcode']);
  });

  it('research pays only for the tools a studio needs; the wrong tools cost money', async () => {
    const { career } = await import('../../tools/sim-runner/careers');
    const [FN, FR, RN, RS] = await Promise.all(['FN', 'FR', 'RN', 'RS'].map(pick));
    // Total money over 10 seeds and 6 years (as in tools/sim-runner/beyond.report.ts): fewer seeds or years are mostly noise.
    // EC (D-197): 6 → 10 seeds. Per seed FR/FN went from 0.79 to 1.64; on the first 6 the fit swung 0.24–0.26 with any
    // change of path (measured: before the know-how 0.239 on 6 seeds but 0.277 on 10; with it 0.256 and 0.133). Same caps.
    const rel = (a: typeof FN, b: typeof FN) => { let x = 0, y = 0; for (let i = 0; i < 10; i++) { x += career(1500 + i, a!, 365 * 6).money; y += career(1500 + i, b!, 365 * 6).money; } return y / x - 1; };
    const fit = rel(FN!, FR!), wrong = rel(RN!, RS!);
    expect(fit).toBeGreaterThan(0);
    expect(fit).toBeLessThan(0.25);
    expect(wrong).toBeLessThan(0);
  }, 900000);

  it('a second game is not a money machine: games released close together share their players', async () => {
    const { career } = await import('../../tools/sim-runner/careers');
    const [Z, Y2] = await Promise.all(['Z', 'Y2'].map(pick));
    // 0.38.0: 8 seeds (was 4): 4 seeds measured 19.2 % against the 20 % bar, 8 seeds 15.6 % (same expectation, less luck).
    const rel = Array.from({ length: 8 }, (_, i) => { const y = career(1500 + i, Y2!, 365 * 3); expect(y.seconds).toBeGreaterThan(3); return y.money / career(1500 + i, Z!, 365 * 3).money - 1; });
    expect(rel.reduce((a, b) => a + b, 0) / rel.length).toBeLessThan(0.2);
  }, 900000);
});
