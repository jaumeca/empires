import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/sim/state';
import { eraOf, eraReach, eraWeek } from '../../src/sim/systems/industry';
import { ACHIEVEMENTS } from '../../src/sim/systems/story';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Project } from '../../src/sim/model/state';

/** 0.36.0 (D-107): every era of a long career rewards something different; D-106: keepsakes of big moments. */
describe('eras (D-107)', () => {
  const E = SIM_CONFIG.eras;
  const at = (year: number) => (year - 1) * 365 + 10;
  it('fixed years, announced once in the Daily and remembered', () => {
    expect(eraOf(at(1))).toBe('garage');
    expect(eraOf(at(E.onlineYear))).toBe('online');
    expect(eraOf(at(E.worldsYear))).toBe('worlds');
    const s = createNewGame(5);
    s.day = at(E.onlineYear);
    eraWeek(s, () => {}); eraWeek(s, () => {});
    expect(s.world.news.filter((n) => n.kind === 'era_online')).toHaveLength(1);
    expect(s.story.memories.some((m) => m.fact === 'era:online')).toBe(true);
  });

  it('a boost for what the era likes, never a cut', () => {
    const s = createNewGame(5);
    const game = (over: Partial<Project>) => ({ topicId: 'kart', size: 'small', features: [], ...over }) as unknown as Project;
    for (const y of [1, E.onlineYear, E.worldsYear]) {
      s.day = at(y);
      for (const p of [game({}), game({ features: ['multiplayer'] }), game({ size: 'large', features: ['open_world'] }), game({ platforms: ['pc', 'kubo'] })]) expect(eraReach(s, p)).toBeGreaterThanOrEqual(1);
    }
    s.day = at(E.onlineYear);
    expect(eraReach(s, game({ features: ['multiplayer'] }))).toBe(E.onlineMultiplayer);
    expect(eraReach(s, game({ features: ['open_world'] }))).toBe(1);
    s.day = at(E.worldsYear);
    expect(eraReach(s, game({ features: ['open_world'] }))).toBe(E.worldsLiving);
    expect(eraReach(s, game({ features: ['multiplayer'] }))).toBe(1);
  });
});

describe('keepsakes of big moments (D-106)', () => {
  it('a landmark superproduction and a specialty each earn an object', () => {
    const s = createNewGame(6);
    const landmark = ACHIEVEMENTS.find((a) => a.item === 'landmark_plinth')!;
    const specialty = ACHIEVEMENTS.find((a) => a.item === 'specialty_plaque')!;
    expect(landmark.done(s)).toBe(false);
    expect(specialty.done(s)).toBe(false);
    s.story.memories.push({ id: 'M-x', day: 1, kind: 'legacy', text: { key: 'x' }, tone: 1, fact: 'super:P-1' });
    s.company.specialty = 'sound';
    expect(landmark.done(s)).toBe(true);
    expect(specialty.done(s)).toBe(true);
  });
});
