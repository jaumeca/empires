import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { deserialize, serialize } from '../../src/sim/save/save';
import { unlockAll } from '../../src/sim/systems/progress';
import { engineBehind, engineCapacity, engineQuality, engineTerms, licensingWeek, licenseeBoost, versionGain } from '../../src/sim/systems/engine';
import { ENGINE_VERSION, researchBlock } from '../../src/sim/systems/research';
import { rivalQuality } from '../../src/sim/systems/industry';
import { genStartDay } from '../../src/sim/systems/techgen';
import { HW } from '../../src/sim/hwConfig';
import { getTopic } from '../../src/content/topics';

/** HW (D-189): engines — basic, licensed (Vértice), the studio's own with versions, and licensing it out. */
function studio(seed = 77) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'Acme', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 400000;
  return g;
}
const plan = (engine?: 'basic' | 'licensed' | 'own') => ({ type: 'start_project' as const, name: 'X', topicId: 'kart', size: 'small' as const, focus: getTopic('kart').idealFocus, budget: 5000, days: 40, price: 9.99, engine });
const days = (g: Game, n: number) => { for (let i = 0; i < n * 8; i++) { if (g.state.pendingDecision) g.dispatch({ type: 'choose_option', decisionId: g.state.pendingDecision.id, optionId: g.state.pendingDecision.options[0]!.id }); g.tick(); } };

describe('engines (D-189)', () => {
  it('basic, Vértice and own: each trades work, quality and money', () => {
    const g = studio();
    const basic = engineTerms(g.state, 'basic', 'small');
    const lic = engineTerms(g.state, 'licensed', 'small');
    expect(lic.quality).toBeGreaterThan(basic.quality);
    expect(lic.work).toBeLessThan(basic.work);
    expect(lic.cost).toBeGreaterThan(0);
    expect(basic.cost).toBe(0);
    // A game with Vértice costs its licence and gets a ceiling; a basic one neither.
    const m0 = g.state.company.money;
    expect(g.dispatch(plan('licensed')).ok).toBe(true);
    const p = g.state.projects.at(-1)!;
    expect(p.engine).toBe('licensed');
    expect(m0 - g.state.company.money).toBeGreaterThanOrEqual(HW.engine.licenceFee.small!); // the budget is spent over the production
    expect(p.ceilingMods.some((m) => m.amount > 0)).toBe(true);
  });

  it('the own engine needs research; its capacity comes from the graphics tools', () => {
    const g = studio();
    expect(g.dispatch(plan('own')).ok).toBe(false);
    g.state.company.tech = { own_engine: 1 };
    days(g, 1);
    expect(g.state.company.engine?.version).toBe(1);
    const bare = engineCapacity(g.state);
    g.state.company.tech = { own_engine: 1, shader_lab: 1, lighting_engine: 1, engine_3d: 1 };
    expect(engineCapacity(g.state)).toBeGreaterThan(bare + 0.3);
    expect(engineCapacity(g.state)).toBeLessThanOrEqual(HW.engine.maxGfx);
    // The research gives a better version than the one built: a new version is worth it.
    expect(versionGain(g.state)).toBeGreaterThan(0.3);
    expect(researchBlock(g.state, ENGINE_VERSION)).toBeNull();
  });

  it('an engine grows old with the generations; a new version brings it up to date', () => {
    const g = studio();
    g.state.company.tech = { own_engine: 1, shader_lab: 1, lighting_engine: 1 };
    days(g, 1);
    const q0 = engineQuality(g.state);
    g.state.day = genStartDay(3) + 10;
    expect(engineBehind(g.state)).toBe(2);
    expect(engineQuality(g.state)).toBeCloseTo(q0 * HW.genAge * HW.genAge, 2);
    expect(g.dispatch({ type: 'start_research', techId: ENGINE_VERSION }).ok).toBe(true);
    for (let i = 0; i < 400 * 8 && g.state.research; i++) g.tick();
    expect(g.state.company.engine!.version).toBe(2);
    expect(engineBehind(g.state)).toBe(0);
    expect(engineQuality(g.state)).toBeGreaterThan(q0 * HW.genAge);
    expect(researchBlock(g.state, ENGINE_VERSION)).toBe('engine_current');
  });

  it('licensing the engine: weekly money, but the licensees’ games get better', () => {
    const g = studio();
    g.state.company.tech = { own_engine: 2, shader_lab: 2, lighting_engine: 2, engine_3d: 1, engine_licensing: 1 };
    g.state.company.reputation = 90;
    days(g, 1);
    const before = rivalQuality(g.state, 'looplab', 6);
    const m0 = g.state.company.money;
    const pay = licensingWeek(g.state, () => {});
    expect(g.state.company.engine!.licensees!.length).toBeGreaterThan(0);
    expect(pay).toBeGreaterThan(0);
    expect(g.state.company.money).toBe(m0 + pay);
    const who = g.state.company.engine!.licensees![0]!;
    expect(licenseeBoost(g.state, who)).toBe(HW.engine.licenseeQuality);
    if (who === 'looplab') expect(rivalQuality(g.state, 'looplab', 6)).toBeGreaterThan(before);
    // Without the licensing research, nobody licenses it.
    const h = studio();
    h.state.company.tech = { own_engine: 2, shader_lab: 2, lighting_engine: 2, engine_3d: 1 };
    h.state.company.reputation = 90;
    days(h, 1);
    expect(licensingWeek(h.state, () => {})).toBe(0);
  });

  it('the engine survives a save and reload', () => {
    const g = studio();
    g.state.company.tech = { own_engine: 1 };
    days(g, 1);
    const back = deserialize(serialize(g.state, { gameVersion: '0.46.0', savedAt: 'x' }));
    expect(back.company.engine).toEqual(g.state.company.engine);
  });

  it('an older save that already had its own engine gets version 1 silently', () => {
    const g = studio();
    g.state.company.tech = { own_engine: 1 };
    delete g.state.company.stage; // as a 0.45 save
    const n0 = g.state.story.memories.length;
    days(g, 1);
    expect(g.state.company.engine?.version).toBe(1);
    expect(g.state.story.memories.slice(n0).some((m) => m.fact === 'engine:1')).toBe(false);
  });
});
