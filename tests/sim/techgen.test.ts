import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, SCHEMA_VERSION } from '../../src/sim/state';
import { deserialize, serialize, checksum } from '../../src/sim/save/save';
import { unlockAll } from '../../src/sim/systems/progress';
import { genCost, genPower, techGen, genStartDay, studioStage, MAX_GEN } from '../../src/sim/systems/techgen';
import { hwBranchesOpen, researchBlock, techFeatureWork } from '../../src/sim/systems/research';
import { HW } from '../../src/sim/hwConfig';
import { HW_BRANCHES, TECHS } from '../../src/content/tech';
import { PARTS } from '../../src/content/hardware';
import type { Project } from '../../src/sim/model/state';

/** HW (D-183 to D-185): the technology tree, the market's generations and the studio's stages. */
function studio(seed = 401) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'Acme', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g;
}
const Y = 365;
/** Stand-in released games (test setup for gates that count games). */
function released(g: Game, n: number) {
  for (let i = 0; i < n; i++) g.state.projects.push({ id: `P-t${i}`, name: `T${i}`, topicId: 'kart', size: 'small', phase: 'released', features: [], result: { releasedDay: 1, averageScore: 6, weeklySales: [10], reviews: [] } } as unknown as Project);
}

describe('technology generations (D-185)', () => {
  it('six generations aligned with the eras and Kubo’s generations', () => {
    expect(MAX_GEN).toBe(6);
    expect(techGen(1)).toBe(1);
    expect(techGen(4 * Y)).toBe(1);
    expect(techGen(4 * Y + 1)).toBe(2);
    expect(techGen(10 * Y + 1)).toBe(3);
    expect(techGen(40 * Y)).toBe(6);
    expect(genStartDay(2)).toBe(4 * Y);
  });

  it('old parts lose power gradually and get cheaper, never free', () => {
    const day = 12 * Y; // generation 3
    expect(genPower(3, day)).toBe(1);
    expect(genPower(2, day)).toBeCloseTo(HW.genAge);
    expect(genPower(1, day)).toBeCloseTo(HW.genAge * HW.genAge);
    expect(genPower(1, day)).toBeGreaterThan(0.6); // gradual, not a cliff
    expect(genCost(3, genStartDay(3))).toBe(1);
    expect(genCost(3, genStartDay(3) + 2 * Y)).toBeLessThan(0.9);
    expect(genCost(1, 40 * Y)).toBe(HW.costFloor);
  });

  it('every part trades something: the most powerful is never the cheapest nor the coolest', () => {
    for (const slot of ['cpu', 'gpu'] as const) {
      const xs = PARTS.filter((p) => p.slot === slot && !p.ahead);
      const best = xs.reduce((a, b) => (b.power > a.power ? b : a));
      expect(xs.some((p) => p.cost < best.cost && p.watts < best.watts && p.reliability >= best.reliability)).toBe(true);
    }
  });
});

describe('the technology tree (D-183)', () => {
  it('twelve branches; tier 3 is the late game and needs tier-2 work first', () => {
    expect(new Set(TECHS.map((t) => t.branch)).size).toBe(12);
    const tier3 = TECHS.filter((t) => t.tier === 3);
    expect(tier3.length).toBeGreaterThanOrEqual(2);
    const maxTier2 = Math.max(...TECHS.filter((t) => t.tier === 2).map((t) => t.cost));
    for (const t of tier3) {
      expect(t.cost).toBeGreaterThan(maxTier2);
      expect(t.requires!.some((r) => TECHS.find((x) => x.id === r)!.tier === 2)).toBe(true);
      expect(t.unlocks).toBeTruthy();
    }
  });

  it('every new technology opens something concrete (none is a bare number)', () => {
    for (const t of TECHS.filter((x) => HW_BRANCHES.includes(x.branch))) expect(t.unlocks, t.id).toBeTruthy();
  });

  it('the hardware branches stay hidden early: a young studio sees the tree it knew', () => {
    const g = studio();
    unlockAll(g.state);
    g.state.company.money = 1e6;
    g.state.office.size = 'hq';
    expect(hwBranchesOpen(g.state)).toBe(false);
    expect(researchBlock(g.state, 'chip_design')).toBe('tech_later');
    expect(researchBlock(g.state, 'netcode')).toBeNull(); // the old tree is untouched
    released(g, HW.branchesGames);
    expect(hwBranchesOpen(g.state)).toBe(true);
    expect(researchBlock(g.state, 'chip_design')).toBeNull();
  });

  it('money alone does not open a console: the chain of research and the office come first', () => {
    const g = studio();
    unlockAll(g.state);
    released(g, HW.branchesGames);
    g.state.company.money = 1e8;
    g.state.office.size = 'studio';
    expect(researchBlock(g.state, 'console_architecture')).toBe('tech_requires');
    g.state.company.tech = { chip_design: 1, system_os: 1 };
    expect(researchBlock(g.state, 'console_architecture')).toBe('tech_office');
    g.state.office.size = 'hq';
    expect(researchBlock(g.state, 'console_architecture')).toBeNull();
    expect(researchBlock(g.state, 'custom_architecture')).toBe('tech_requires');
  });

  it('procedural generation makes open worlds and level editors cheaper to build', () => {
    const g = studio();
    expect(techFeatureWork(g.state, 'open_world')).toBe(1);
    g.state.company.tech = { procedural_gen: 1 };
    expect(techFeatureWork(g.state, 'open_world')).toBeCloseTo(1 - HW.featureWorkCut);
    expect(techFeatureWork(g.state, 'level_editor')).toBeLessThan(1);
    expect(techFeatureWork(g.state, 'story')).toBe(1);
  });
});

describe('studio stages (D-184, six since D-198)', () => {
  it('from a small indie studio to a technology empire, from facts, each stage with its own step', () => {
    const g = studio();
    const hire = (n: number) => { for (let i = 0; i < n; i++) g.state.empirians.push({ ...g.state.empirians[0]!, id: `E-x${g.state.empirians.length}` }); };
    expect(studioStage(g.state)).toBe(1);
    unlockAll(g.state);
    expect(studioStage(g.state)).toBe(2);
    // 3 — a professional company: a team of 4, eight own games, a studio office (all three).
    hire(3); released(g, 8);
    expect(studioStage(g.state)).toBe(2);
    g.state.office.size = 'studio';
    expect(studioStage(g.state)).toBe(3);
    // 4 — a technology company: advanced hardware research (or an engine with a team of 6, licensing, a console).
    g.state.company.tech = { console_architecture: 1 };
    expect(studioStage(g.state)).toBe(4);
    // 5 — a big games company: a team of 9 in headquarters with a large game or a console.
    hire(5); g.state.office.size = 'hq';
    expect(studioStage(g.state)).toBe(4);
    g.state.projects[0]!.size = 'large';
    expect(studioStage(g.state)).toBe(5);
    // 6 — a technology empire: its own console on sale, still making games.
    g.state.hardware = { consoles: ['X'], seq: 1 };
    g.state.projects[0]!.result!.releasedDay = g.state.day;
    expect(studioStage(g.state)).toBe(6);
    // A console alone, with a small team, is a technology company, not an empire.
    g.state.empirians.length = 3;
    expect(studioStage(g.state)).toBe(4);
  });

  it('a new stage is announced once, as news and a memory; older saves start where they are, silently', () => {
    const g = studio();
    for (let i = 0; i < 8 * 8; i++) g.tick(); // a week passes: the stage is set silently
    expect(g.state.company.stage).toBe(1);
    const news0 = g.state.world.news.length;
    unlockAll(g.state);
    for (let i = 0; i < 8 * 8 && g.state.company.stage === 1; i++) { if (g.state.pendingDecision) break; g.tick(); }
    expect(g.state.company.stage).toBe(2);
    expect(g.state.world.news.some((n) => n.kind === 'studio_stage')).toBe(true);
    expect(g.state.world.news.length).toBeGreaterThan(news0);
    expect(g.state.story.memories.some((m) => m.fact === 'stage:2')).toBe(true);
  });
});

describe('saves (schema 16, now 17)', () => {
  it('a schema-15 save opens, and the technology update leaves it as it was', () => {
    expect(SCHEMA_VERSION).toBe(21); // AJ4 (D-216): wall art bumped it to 18; D-222 (bigger buildings) to 19; D-223 (walled rooms removed) to 20; D-238 to D-241 to 21
    const g = studio();
    for (let i = 0; i < 200; i++) g.tick();
    const file = JSON.parse(serialize(g.state, { gameVersion: '0.45.0', savedAt: 'x' }));
    file.schemaVersion = 15; file.state.schemaVersion = 15;
    delete file.state.company.stage; delete file.state.world.techGen;
    file.checksum = checksum(JSON.stringify(file.state));
    const back = deserialize(JSON.stringify(file));
    expect(back.schemaVersion).toBe(21); // opened through to the current schema (D-238: 21)
    expect(back.company.money).toBe(g.state.company.money);
    expect(back.hardware).toBeUndefined();
    const b = new Game(back);
    for (let i = 0; i < 8 * 8; i++) b.tick();
    expect(b.state.company.stage).toBe(studioStage(b.state));
    expect(b.state.world.news.some((n) => n.kind === 'studio_stage')).toBe(false); // no news for where it already was
  });
});

describe('saves (schema 17): six stages', () => {
  it('a schema-16 save keeps the stage it had announced under its new number, its memory and headline too', () => {
    const g = studio();
    unlockAll(g.state);
    for (let i = 0; i < 8 * 8; i++) g.tick();
    const file = JSON.parse(serialize(g.state, { gameVersion: '0.45.0', savedAt: 'x' }));
    file.schemaVersion = 16; file.state.schemaVersion = 16;
    // An older technology company (old stage 3) and an older empire (old 4).
    for (const [old, now] of [[1, 1], [2, 2], [3, 4], [4, 6]] as const) {
      const f = structuredClone(file);
      f.state.company.stage = old;
      f.state.story.memories.push({ id: 'M-old', day: 5, kind: 'legacy', text: { key: 'memory.stage', params: { stage: old } }, tone: 1, fact: `stage:${old}` });
      f.state.world.news.unshift({ id: 'n-old', day: 5, kind: 'studio_stage', params: { stage: old, company: 'Acme' }, importance: 'major' });
      f.checksum = checksum(JSON.stringify(f.state));
      const back = deserialize(JSON.stringify(f));
      expect(back.schemaVersion).toBe(21); // opened through to the current schema (D-238: 21)
      expect(back.company.stage).toBe(now);
      expect(back.story.memories.find((m) => m.id === 'M-old')!.fact).toBe(`stage:${now}`);
      expect(back.world.news.find((n) => n.id === 'n-old')!.params.stage).toBe(now);
      expect(back.company.money).toBe(g.state.company.money);
    }
  });
});
