import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import {
  KNOW, KNOW_LEVELS, consoleKnowFactor, engineKnowFactor, familyBonus, genreSpecialty, knowHow, knowLevel, knowPoints,
  knowResearchFactor, knowWeek, levelOf, marketingKnowFactor, meetsKnow, portKnowFactor, productionKnowFactor, specialtyReach, toNextLevel,
} from '../../src/sim/systems/knowhow';
import { researchBlock, researchWork, topicOpened } from '../../src/sim/systems/research';
import { getTech } from '../../src/content/tech';
import { TOPICS } from '../../src/content/topics';
import type { Project } from '../../src/sim/model/state';
import type { SimEvent } from '../../src/sim/core/events';

function studio() {
  const g = new Game(createNewGame(21));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'Acme', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 5_000_000;
  return g;
}
let n = 0;
function game(g: Game, topicId: string, o: Partial<Project> = {}, score = 7) {
  g.state.projects.push({ id: `P-k${n++}`, name: 'K', topicId, size: 'small', phase: 'released', features: [], platforms: ['pc'], ...o, result: { releasedDay: 1, averageScore: score, weeklySales: [10], reviews: [] } } as unknown as Project);
}

describe('company know-how (D-197): experience by doing, kept by the studio', () => {
  it('levels and points: 1, 3, 6, 10, 16 points; what is missing for the next one', () => {
    expect(KNOW_LEVELS).toEqual([1, 3, 6, 10, 16]);
    expect(levelOf(0)).toBe(0);
    expect(levelOf(1)).toBe(1);
    expect(levelOf(5.9)).toBe(2);
    expect(levelOf(16)).toBe(5);
    expect(toNextLevel(4)).toBe(2);
    expect(toNextLevel(20)).toBe(0);
  });

  it('a pure function of the history: games by family (better scores teach more), visuals, consoles, campaigns, research', () => {
    const g = studio();
    expect(knowHow(g.state)).toEqual([]);
    const kart = TOPICS.find((t) => t.id === 'kart')!.category;
    game(g, 'kart', {}, 9);
    game(g, 'kart', {}, 3);
    const pts = knowPoints(g.state);
    expect(pts[kart]).toBeCloseTo(0.5 + 9 / 20 + 0.5 + 3 / 20);
    game(g, 'kart', { visuals: 'high', platforms: ['pc', 'kubo'], size: 'large' } as Partial<Project>);
    const p2 = knowPoints(g.state);
    expect(p2.graphics).toBe(1);
    expect(p2.platforms).toBe(0.5);
    expect(p2.production).toBe(1.5);
    g.state.company.tech = { shader_lab: 1, console_architecture: 1, netcode: 1 };
    const p3 = knowPoints(g.state);
    expect(p3.graphics).toBe(2);
    expect(p3.hardware).toBe(1);
    // Games made to order teach no family: the studio did not choose them.
    const before = knowPoints(g.state)[kart];
    game(g, 'kart', { commission: { client: 'x' } } as unknown as Partial<Project>);
    expect(knowPoints(g.state)[kart]).toBe(before);
  });

  it('it stays when people leave (unlike each person’s topic experience)', () => {
    const g = studio();
    for (let i = 0; i < 8; i++) game(g, 'kart', {}, 8);
    const lvl = knowLevel(g.state, TOPICS.find((t) => t.id === 'kart')!.category);
    g.state.empirians.length = 1;
    expect(knowLevel(g.state, TOPICS.find((t) => t.id === 'kart')!.category)).toBe(lvl);
    expect(lvl).toBeGreaterThanOrEqual(3);
  });

  it('every area changes something measurable (no hollow numbers)', () => {
    const g = studio();
    const base = { fam: familyBonus(g.state, 'kart'), res: knowResearchFactor(g.state, 'graphics'), hw: knowResearchFactor(g.state, 'hardware'), eng: engineKnowFactor(g.state), con: consoleKnowFactor(g.state), port: portKnowFactor(g.state), prod: productionKnowFactor(g.state, 'large'), mk: marketingKnowFactor(g.state) };
    expect(base).toEqual({ fam: 0, res: 1, hw: 1, eng: 1, con: 1, port: 1, prod: 1, mk: 1 });
    for (let i = 0; i < 12; i++) game(g, 'kart', { visuals: 'showcase', platforms: ['pc', 'kubo', 'kubo2'], size: 'large', announced: { campaign: 2 } } as unknown as Partial<Project>, 8);
    g.state.hardware = { consoles: ['X', 'Y'], seq: 2 };
    expect(familyBonus(g.state, 'kart')).toBeGreaterThan(0);
    expect(familyBonus(g.state, 'kart')).toBeLessThanOrEqual(KNOW.familyScore * 5 + 1e-9);
    expect(familyBonus(g.state, 'cat-puzzle')).toBe(0); // another family: no experience there
    expect(knowResearchFactor(g.state, 'graphics')).toBeLessThan(1);
    expect(knowResearchFactor(g.state, 'hardware')).toBeLessThan(1);
    expect(knowResearchFactor(g.state, 'design')).toBe(1); // know-how makes no research free or unrelated research faster
    expect(engineKnowFactor(g.state)).toBeLessThan(1);
    expect(consoleKnowFactor(g.state)).toBeLessThan(1);
    expect(portKnowFactor(g.state)).toBeLessThan(1);
    expect(productionKnowFactor(g.state, 'large')).toBeLessThan(1);
    expect(productionKnowFactor(g.state, 'small')).toBe(1);
    expect(marketingKnowFactor(g.state)).toBeGreaterThan(1);
    // Bounded: at the top level nothing is more than a fifth cheaper.
    for (const f of [engineKnowFactor(g.state), consoleKnowFactor(g.state), portKnowFactor(g.state), productionKnowFactor(g.state, 'large')]) expect(f).toBeGreaterThanOrEqual(0.8);
  });

  it('research that needs experience is blocked until the studio has it, and says why', () => {
    const g = studio();
    g.state.office.size = 'campus';
    g.state.company.tech = { shader_lab: 1 };
    expect(getTech('engine_3d').needsKnow).toEqual({ area: 'graphics', level: 1 });
    expect(researchBlock(g.state, 'engine_3d')).toBeNull(); // owning the shader lab is already graphics experience
    g.state.company.tech = { shader_lab: 1, engine_3d: 1 };
    expect(knowLevel(g.state, 'graphics')).toBe(1);
    expect(researchBlock(g.state, 'lighting_engine')).toBe('tech_needs_know');
    game(g, 'kart', { visuals: 'high' } as Partial<Project>);
    game(g, 'kart', { visuals: 'high' } as Partial<Project>);
    expect(knowLevel(g.state, 'graphics')).toBe(2);
    expect(researchBlock(g.state, 'lighting_engine')).toBeNull();
    expect(meetsKnow(g.state, { area: 'graphics', level: 3 })).toBe(false);
    expect(meetsKnow(g.state, undefined)).toBe(true);
  });

  it('a topic opens with games released (and reputation) or with experience in its family, whichever comes first', () => {
    const t = TOPICS.find((x) => x.id === 'space-station')!;
    expect(t.opens?.rep).toBeGreaterThan(0);
    const need = t.opens!.know!;
    const g = studio();
    g.state.company.reputation = 0; // the games-and-reputation way stays closed
    expect(topicOpened(g.state, t)).toBe(false);
    const base = TOPICS.find((x) => x.category === need.area && !x.opens && !x.requires)!;
    for (let i = 0; i < 40 && knowLevel(g.state, need.area as never) < need.level; i++) {
      expect(topicOpened(g.state, t)).toBe(false);
      game(g, base.id, {}, 8);
    }
    expect(knowLevel(g.state, need.area as never)).toBe(need.level);
    expect(topicOpened(g.state, t)).toBe(true);
  });

  it('a specialty: a strong family that is most of the recent games reaches more players; announced once', () => {
    const g = studio();
    for (let i = 0; i < 3; i++) game(g, 'kart', {}, 8);
    expect(genreSpecialty(g.state)).toBeNull(); // too few games
    for (let i = 0; i < 5; i++) game(g, 'kart', {}, 8);
    const fam = TOPICS.find((t) => t.id === 'kart')!.category;
    expect(genreSpecialty(g.state)).toBe(fam);
    expect(specialtyReach(g.state, g.state.projects[0]!)).toBe(1); // until the week works it out
    g.state.day = 400;
    const evs: SimEvent[] = [];
    const ids = g.state.nextId;
    knowWeek(g.state, (e) => evs.push(e));
    knowWeek(g.state, (e) => evs.push(e));
    expect(specialtyReach(g.state, g.state.projects[0]!)).toBeCloseTo(1 + KNOW.specialtyReach);
    const other = { ...g.state.projects[0]!, topicId: 'cat-puzzle' } as Project;
    expect(specialtyReach(g.state, other)).toBe(1);
    expect(g.state.world.news.filter((x) => x.kind === 'studio_genre')).toHaveLength(1);
    expect(g.state.story.memories.filter((m) => m.fact === `genre:${fam}`)).toHaveLength(1);
    expect(g.state.nextId).toBe(ids); // its own ids: the hashed draws of later projects do not shift
    // Spreading out loses it (the last games are mostly another family); coming back is not news again.
    for (let i = 0; i < 9; i++) game(g, 'cat-puzzle', {}, 8);
    expect(genreSpecialty(g.state)).not.toBe(fam);
    knowWeek(g.state, () => {});
    expect(g.state.company.genreSpecialty).not.toBe(fam);
    for (let i = 0; i < 9; i++) game(g, 'kart', {}, 8);
    knowWeek(g.state, () => {});
    expect(g.state.company.genreSpecialty).toBe(fam);
    expect(g.state.world.news.filter((x) => x.kind === 'studio_genre' && x.params.family === fam)).toHaveLength(1);
  });

  it('research work for the studio’s strong area is a little quicker, never free', () => {
    const g = studio();
    const w0 = researchWork(g.state, 'lighting_engine');
    for (let i = 0; i < 20; i++) game(g, 'kart', { visuals: 'showcase' } as Partial<Project>);
    const w1 = researchWork(g.state, 'lighting_engine');
    expect(w1).toBeLessThan(w0);
    expect(w1).toBeGreaterThanOrEqual(Math.round(w0 * (1 - 5 * KNOW.graphicsWork)));
  });
});
