import { describe, expect, it } from 'vitest';
import { knowResearchFactor } from '../../src/sim/systems/knowhow';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { branchScores, noticeSpecialty, specialtyFits, specialtyProfile, certBugsFactor, engineWorkFactor, openTopics, portWorkFactor, researchBlock, researchCost, researchWork, studioSpecialty, supportWorkFactor, techUnlock } from '../../src/sim/systems/research';
import { supportWork } from '../../src/sim/systems/products';
import { communityJoin } from '../../src/sim/systems/community';
import { getTech, TECH_BRANCHES, TECHS } from '../../src/content/tech';
import { TOPICS } from '../../src/content/topics';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Empirian, Project } from '../../src/sim/model/state';

/** 0.36.0 (D-102): the research tree — tier-2 tools open possibilities the studio did not have. */
function studio(people = 4, seed = 361) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 2_000_000;
  const f = g.state.empirians[0]!;
  for (let i = 1; i < people; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-t${i}`, name: `T${i}`, hiredDay: 1, salary: 400 });
  return g;
}
const own = (g: Game, ...ids: string[]) => { g.state.company.tech ??= {}; for (const id of ids) g.state.company.tech[id] = 1; };
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);
const start = (g: Game, extra: Record<string, unknown> = {}) => g.dispatch({ type: 'start_project', name: 'X', topicId: 'kart', size: 'medium', focus: 0.6, budget: 3000, days: 98, price: 9.99, ...extra } as never);

describe('research tree (D-102)', () => {
  it('eight branches; every tier-2 tool needs a tier-1 tool of its tree and opens something', () => {
    expect(new Set(TECHS.map((t) => t.branch)).size).toBe(TECH_BRANCHES.length);
    for (const t of TECHS.filter((x) => x.tier === 2)) {
      expect(t.requires?.length).toBeGreaterThan(0);
      expect(t.unlocks).toBeTruthy();
      expect(t.cost).toBeGreaterThan(Math.max(...TECHS.filter((x) => x.tier === 1).map((x) => x.cost)));
    }
  });

  it('a tier-2 tool needs its tools first and, for some, a bigger office', () => {
    const g = studio();
    expect(researchBlock(g.state, 'simulation_engine')).toBe('tech_requires');
    own(g, 'ai_toolkit');
    expect(researchBlock(g.state, 'simulation_engine')).toBe('tech_office');
    g.state.office.size = 'studio';
    expect(researchBlock(g.state, 'simulation_engine')).toBeNull();
    own(g, 'production_tools');
    expect(researchBlock(g.state, 'superproduction')).toBe('tech_office'); // the headquarters
  });

  it('finishing a half-working tool costs less than starting it; improving costs more work', () => {
    const g = studio();
    const t = getTech('shader_lab');
    const price = t.cost * SIM_CONFIG.tree.labCostFactor; // G3 (D-234): the lab's price
    expect(researchCost(g.state, t.id)).toBe(Math.round(price));
    g.state.company.tech = { shader_lab: 0.5 };
    expect(researchCost(g.state, t.id)).toBe(Math.round(price * 0.4));
    expect(researchWork(g.state, t.id)).toBe(t.work * 0.5);
    g.state.company.tech = { shader_lab: 1 };
    // EC (D-197): owning it is graphics experience (level 1): improving graphics tools is a little quicker.
    expect(knowResearchFactor(g.state, t.branch)).toBeLessThan(1);
    expect(researchWork(g.state, t.id)).toBe(Math.round(t.work * 1.3 * knowResearchFactor(g.state, t.branch)));
    expect(researchWork(g.state, t.id)).toBeGreaterThan(t.work); // improving still costs more work than the first step
    // A half-working tool does not open its possibility yet.
    g.state.company.tech = { shader_lab: 0.5 };
    expect(techUnlock(g.state, 'visuals_medium')).toBe(0);
  });

  it('new genres: locked until researched; then in the list and playable', () => {
    const g = studio();
    // D-140: at the start, the base genres only (the newer topics open with the studio's progress).
    expect(openTopics(g.state).map((t) => t.id)).toEqual(TOPICS.filter((t) => !t.requires && !t.opens).map((t) => t.id));
    expect(err(g.dispatch({ type: 'start_project', name: 'C', topicId: 'city', size: 'small', focus: 0.6, budget: 1000, days: 42, price: 9.99 }))).toBe('topic_locked');
    own(g, 'ai_toolkit', 'simulation_engine');
    expect(openTopics(g.state).some((t) => t.id === 'city')).toBe(true);
    expect(openTopics(g.state).some((t) => t.id === 'mystery')).toBe(false);
    expect(g.dispatch({ type: 'start_project', name: 'C', topicId: 'city', size: 'small', focus: 0.6, budget: 1000, days: 42, price: 9.99 }).ok).toBe(true);
  });

  it('visuals: a medium game needs the shader lab for "high" and the lighting engine for "showcase"; more work, a higher ceiling', () => {
    const g = studio();
    expect(err(start(g, { visuals: 'high' }))).toBe('locked');
    expect(err(g.dispatch({ type: 'start_project', name: 'S', topicId: 'kart', size: 'small', focus: 0.6, budget: 1000, days: 42, price: 9.99, visuals: 'high' } as never))).toBe('visuals_size');
    const base = studio(); expect(start(base).ok).toBe(true);
    own(g, 'shader_lab', 'lighting_engine');
    expect(start(g, { visuals: 'showcase' }).ok).toBe(true);
    const p = g.state.projects[0]!, q = base.state.projects[0]!;
    expect(p.visuals).toBe('showcase');
    expect(p.requiredPoints).toBe(Math.round(q.requiredPoints * (1 + SIM_CONFIG.tree.showcaseWork)));
    expect(p.ceilingMods.reduce((a, m) => a + m.amount, 0) - q.ceilingMods.reduce((a, m) => a + m.amount, 0)).toBeCloseTo(SIM_CONFIG.tree.showcaseCeiling);
  });

  it('a soundtrack is paid up front, adds a little polish and keeps more of the players as fans', () => {
    const g = studio();
    expect(err(start(g, { soundtrack: true }))).toBe('locked');
    own(g, 'sound_studio');
    const m0 = g.state.company.money;
    expect(start(g, { soundtrack: true, budget: 0 }).ok).toBe(true);
    expect(m0 - g.state.company.money).toBe(SIM_CONFIG.tree.soundtrackCost.medium);
    const p = g.state.projects[0]!;
    expect(p.soundtrack).toBe(true);
    const fake = (ost: boolean) => ({ ...p, soundtrack: ost, result: { averageScore: 9 } } as unknown as Project);
    g.state.company.community = { members: 0, mood: 50 } as typeof g.state.company.community;
    communityJoin(g.state, fake(false), 10000); const plain = g.state.company.community!.members;
    g.state.company.community!.members = 0;
    communityJoin(g.state, fake(true), 10000);
    expect(g.state.company.community!.members).toBeCloseTo(plain * SIM_CONFIG.tree.soundtrackFans, 0);
  });

  it('own engine, porting kit, automated QA and a build pipeline change real work and real thresholds', () => {
    const g = studio();
    const plain = studio(); start(plain);
    own(g, 'build_pipeline', 'optimization', 'own_engine');
    expect(engineWorkFactor(g.state)).toBeLessThan(1);
    start(g);
    expect(g.state.projects[0]!.requiredPoints).toBe(Math.round(plain.state.projects[0]!.requiredPoints * engineWorkFactor(g.state)));
    const p = { ...plain.state.projects[0]!, result: { shippedBugs: 6 } } as unknown as Project;
    expect(supportWork(p, 'update', undefined, g.state)).toBeLessThan(supportWork(p, 'update'));
    expect(supportWork(p, 'port', 'kubo', g.state)).toBeLessThan(supportWork(p, 'port', 'kubo'));
    own(g, 'porting_kit');
    expect(portWorkFactor(g.state)).toBeLessThanOrEqual(0.5 * 0.75 + 1e-9);
    expect(certBugsFactor(g.state)).toBe(1);
    own(g, 'test_suite', 'qa_automation');
    expect(certBugsFactor(g.state)).toBe(2);
    expect(supportWorkFactor(g.state, 'patch')).toBeCloseTo(0.75 * 0.5);
  });

  it('what the studio is known for: the branch it clearly invested in (a tier-2 tool\'s worth)', () => {
    const g = studio();
    expect(studioSpecialty(g.state)).toBeNull();
    own(g, 'shader_lab', 'sound_studio');
    expect(studioSpecialty(g.state)).toBeNull(); // a little of everything is no specialty
    own(g, 'lighting_engine');
    expect(branchScores(g.state).graphics).toBe(3);
    expect(studioSpecialty(g.state)).toBe('graphics');
  });
});

describe('studio specialty (D-103)', () => {
  it('is announced once in the Daily and remembered when it emerges', () => {
    const g = studio();
    own(g, 'shader_lab');
    g.state.company.tech!.lighting_engine = 1;
    noticeSpecialty(g.state, () => {});
    expect(g.state.company.specialty).toBe('graphics');
    expect(g.state.world.news.filter((n) => n.kind === 'studio_specialty')).toHaveLength(1);
    expect(g.state.story.memories.some((m) => m.fact === 'specialty:graphics')).toBe(true);
    noticeSpecialty(g.state, () => {});
    expect(g.state.world.news.filter((n) => n.kind === 'studio_specialty')).toHaveLength(1);
  });

  it('a game that plays to it gets a modest, explained bonus; one that does not, nothing', () => {
    const g = studio();
    own(g, 'shader_lab', 'lighting_engine');
    noticeSpecialty(g.state, () => {});
    expect(start(g, { visuals: 'high' }).ok).toBe(true);
    const fits = g.state.projects[0]!;
    expect(fits.ceilingMods.some((m) => m.amount === SIM_CONFIG.tree.specialtyCeiling)).toBe(true);
    const g2 = studio();
    own(g2, 'shader_lab', 'lighting_engine');
    noticeSpecialty(g2.state, () => {});
    expect(start(g2).ok).toBe(true);
    expect(g2.state.projects[0]!.ceilingMods.some((m) => m.amount === SIM_CONFIG.tree.specialtyCeiling)).toBe(false);
    expect(specialtyFits(g2.state, g2.state.projects[0]!)).toBe(false);
  });

  it('quality shows as fewer bugs, not a higher ceiling', () => {
    const g = studio();
    own(g, 'test_suite', 'qa_automation');
    noticeSpecialty(g.state, () => {});
    expect(g.state.company.specialty).toBe('quality');
    expect(start(g).ok).toBe(true);
    expect(g.state.projects[0]!.bugRateMods.some((m) => m.factor === SIM_CONFIG.tree.specialtyBugs)).toBe(true);
  });

  it('draws applicants of its kind', () => {
    expect(specialtyProfile({ company: { specialty: 'design' } } as never)).toBe('designer');
    expect(specialtyProfile({ company: { specialty: 'ai' } } as never)).toBe('coder');
    expect(specialtyProfile({ company: {} } as never)).toBe(null);
  });
});

describe('too many hands (D-104)', () => {
  it('output never drops with people, but past the room of a small game it barely grows', async () => {
    const { crowdingFactor, coordinationFactor } = await import('../../src/sim/systems/team');
    const out = (size: string, n: number) => n * coordinationFactor(n) * crowdingFactor(size, n);
    for (let n = 1; n < 12; n++) for (const sz of ['small', 'medium', 'large']) expect(out(sz, n + 1)).toBeGreaterThanOrEqual(out(sz, n));
    expect(crowdingFactor('small', 3)).toBe(1);
    expect(crowdingFactor('large', 10)).toBe(1);
    expect(out('small', 10) - out('small', 3)).toBeLessThan((out('large', 10) - out('large', 3)) * 0.35);
    expect(crowdingFactor('medium', 6)).toBe(1);
    expect(crowdingFactor('medium', 8)).toBeLessThan(1);
  });
});
