import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { autoplayCareer } from '../../src/sim/autoplay';
import { lessonsDay, lessonsForPlan, studioLessons } from '../../src/sim/systems/lessons';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { SimEvent } from '../../src/sim/core/events';
import type { GameState, Project } from '../../src/sim/model/state';
import { es } from '../../src/i18n/es';

/** Prerelease 1 (D-135): «Lo que hemos aprendido» — only from the studio's real games, with honest confidence. */
function studio(): GameState {
  const g = new Game(createNewGame(5));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g.state;
}
let n = 0;
function game(s: GameState, topicId: string, score: number, extra: Partial<Project> = {}, reasons: [string, -1 | 0 | 1][] = []): Project {
  const id = `P-${++n}`;
  const explanation = reasons.map(([key, tone]) => {
    const lid = `L-x${++n}`;
    s.ledger.push({ id: lid, tick: s.tick, day: s.day, kind: 'score_factor', text: { key }, causes: [], tone, projectId: id });
    return lid;
  });
  const p = { id, name: `Juego ${n}`, topicId, size: 'small', phase: 'released', features: [], crew: {}, result: { releasedDay: s.day + n, averageScore: score, totalUnits: 1000, explanation } , ...extra } as unknown as Project;
  s.projects.push(p);
  return p;
}
const day = (s: GameState) => { const ev: SimEvent[] = []; lessonsDay(s, (e) => ev.push(e)); return ev; };

describe('what we have learned', () => {
  it('nothing is concluded from nothing: a new studio, or a single game, learns no comparisons', () => {
    const s = studio();
    expect(studioLessons(s)).toEqual([]);
    game(s, 'kart', 9);
    expect(studioLessons(s).filter((l) => l.kind === 'genre' || l.kind === 'feature' || l.kind === 'team')).toEqual([]);
  });

  it('a genre that keeps going better: a hunch with one game, firmer with each one, provisional when results disagree', () => {
    const s = studio();
    game(s, 'kart', 5); game(s, 'cooking', 5.4);
    game(s, 'pirates', 8);
    const one = studioLessons(s).find((l) => l.id === 'genre:pirates')!;
    expect([one.tone, one.level, one.mixed]).toEqual([1, 1, false]);
    game(s, 'pirates', 7.8);
    expect(studioLessons(s).find((l) => l.id === 'genre:pirates')!.level).toBe(2);
    game(s, 'pirates', 8.3);
    expect(studioLessons(s).find((l) => l.id === 'genre:pirates')!.level).toBe(3);
    game(s, 'pirates', 4.5); // one went badly: still better on average, but not certain any more
    const mixed = studioLessons(s).find((l) => l.id === 'genre:pirates')!;
    expect(mixed.mixed).toBe(true);
    expect(mixed.level).toBeLessThan(3);
    expect(mixed.evidence).toHaveLength(4);
    // And a genre that goes worse is a negative lesson.
    expect(studioLessons(s).find((l) => l.id === 'genre:kart')?.tone ?? -1).toBe(-1);
  });

  it('small differences are not lessons (no noise)', () => {
    const s = studio();
    game(s, 'kart', 6.5); game(s, 'cooking', 6.8); game(s, 'pirates', 7); game(s, 'pirates', 7.1);
    expect(studioLessons(s).filter((l) => l.kind === 'genre')).toEqual([]);
  });

  it('features and a combination people like; a colleague whose games go better (never a lesson against a person)', () => {
    const s = studio();
    s.empirians.push({ ...structuredClone(s.empirians[0]!), id: 'E-lia', name: 'Lia' }, { ...structuredClone(s.empirians[0]!), id: 'E-teo', name: 'Teo' });
    game(s, 'kart', 8.5, { features: ['story', 'customization'], crew: { 'E-lia': 40, 'E-teo': 10 } });
    game(s, 'cooking', 8.2, { features: ['story', 'customization'], crew: { 'E-lia': 30 } });
    game(s, 'pirates', 5, { features: ['multiplayer'], crew: { 'E-teo': 30 } });
    game(s, 'city', 5.3, { features: [], crew: { 'E-teo': 20 } });
    const ls = studioLessons(s);
    expect(ls.find((l) => l.id === 'feature:story')?.tone).toBe(1);
    expect(ls.find((l) => l.id === 'combo:customization+story')?.tone).toBe(1);
    const team = ls.find((l) => l.kind === 'team')!;
    expect(team.id).toBe('team:E-lia');
    expect(team.speakerId).not.toBe('E-lia'); // someone else says it
    expect(ls.some((l) => l.kind === 'team' && l.tone < 0)).toBe(false);
  });

  it('what the critics kept saying becomes a lesson: little testing, rushing, fragile code', () => {
    const s = studio();
    game(s, 'kart', 5, {}, [['factor.bugs_little_testing', -1]]);
    game(s, 'kart', 5.5, {}, [['factor.bugs_little_testing', -1], ['factor.time_little', -1]]);
    game(s, 'cooking', 6, {}, [['factor.debt', -1], ['factor.bugs_little_testing', 0]]); // a neutral mention does not count
    const ls = studioLessons(s);
    expect(ls.find((l) => l.id === 'testing')).toMatchObject({ tone: -1, level: 2 });
    expect(ls.find((l) => l.id === 'testing')!.evidence).toHaveLength(2);
    expect(ls.find((l) => l.id === 'rush')!.level).toBe(1);
    expect(ls.find((l) => l.id === 'debt')!.level).toBe(1);
  });

  it('campaigns are judged against similar games without one', () => {
    const s = studio();
    game(s, 'kart', 7, { result: { releasedDay: 1, averageScore: 7, totalUnits: 1000, explanation: [] } } as never);
    game(s, 'kart', 7, { announced: { day: 1, promise: 'none', campaign: 2 }, result: { releasedDay: 2, averageScore: 7, totalUnits: 900, explanation: [] } } as never);
    expect(studioLessons(s).find((l) => l.id === 'campaign')?.tone).toBe(-1);
    game(s, 'kart', 7, { announced: { day: 1, promise: 'none', campaign: 2 }, result: { releasedDay: 3, averageScore: 7, totalUnits: 3000, explanation: [] } } as never);
    expect(studioLessons(s).find((l) => l.id === 'campaign')?.tone).toBe(1);
  });

  it('the team mentions each new or firmer conclusion once, after a release', () => {
    const s = studio();
    game(s, 'kart', 5); game(s, 'cooking', 5.2); game(s, 'pirates', 8);
    const first = day(s);
    expect(first).toHaveLength(1); // the first lesson, even as a hunch
    expect(day(s)).toEqual([]); // no new release, nothing new to say
    game(s, 'city', 5.1);
    expect(day(s).filter((e) => e.type === 'lesson' && e.lessonId === 'genre:pirates')).toEqual([]); // still a hunch: already said
    game(s, 'pirates', 8.1);
    const firmer = day(s);
    expect(firmer.map((e) => e.type === 'lesson' && [e.lessonId, e.level])).toEqual([['genre:pirates', 2]]);
    expect(s.story.lessons!['genre:pirates']).toBe(2);
  });

  it('planning: the team mentions what it knows about that genre or those features (or one firm general lesson)', () => {
    const s = studio();
    game(s, 'kart', 5, {}, [['factor.bugs_little_testing', -1]]); game(s, 'cooking', 5.2, {}, [['factor.bugs_little_testing', -1]]);
    game(s, 'pirates', 8); game(s, 'pirates', 8.2);
    expect(lessonsForPlan(s, 'pirates', []).map((l) => l.id)).toEqual(['genre:pirates']);
    expect(lessonsForPlan(s, 'robots', []).map((l) => l.id)).toEqual(['testing']);
  });

  it('texts say it in words: no scores, percentages or formulas, in every lesson text', () => {
    const keys = Object.keys(es).filter((k) => k.startsWith('lesson.') && /\.(pos|neg)(\.say)?$/.test(k));
    expect(keys.length).toBeGreaterThanOrEqual(20);
    for (const k of keys) expect((es as Record<string, string>)[k]).not.toMatch(/\d|%|\{n[:}]|score/);
  });

  it('a real career: every lesson is backed by released games, is deterministic, and survives saving', () => {
    const run = () => autoplayCareer(21, 10, (i) => ({ topicId: ['kart', 'pirates', 'cooking'][i % 3], testFocus: i % 2 ? 0.1 : 0.8 })).game;
    const g = run();
    const s = g.state;
    const ls = studioLessons(s);
    const ids = new Set(s.projects.filter((p) => p.result).map((p) => p.id));
    for (const l of ls) {
      expect(l.evidence.length).toBeGreaterThan(0);
      for (const id of l.evidence) expect(ids.has(id)).toBe(true);
      expect([1, 2, 3]).toContain(l.level);
    }
    expect(JSON.stringify(studioLessons(run().state))).toBe(JSON.stringify(ls));
    const back = deserialize(serialize(s, { gameVersion: 't', savedAt: 'x' }));
    expect(back.story.lessons).toEqual(s.story.lessons);
    expect(JSON.stringify(studioLessons(back))).toBe(JSON.stringify(ls));
  });
});
