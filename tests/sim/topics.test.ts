import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { TOPICS, TOPIC_CATEGORIES, BASE_TOPICS, getTopic } from '../../src/content/topics';
import { FEATURES } from '../../src/content/features';
import { PLATFORMS } from '../../src/content/platforms';
import { openTopics, topicsDay } from '../../src/sim/systems/research';
import { identityVerdict } from '../../src/sim/systems/identity';
import { platformShare } from '../../src/sim/systems/platforms';
import { lessonsForPlan, studioLessons } from '../../src/sim/systems/lessons';
import { newerDrift } from '../../src/sim/systems/world';
import { autoplay } from '../../src/sim/autoplay';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { SimEvent } from '../../src/sim/core/events';
import type { GameState, Project } from '../../src/sim/model/state';
import { es } from '../../src/i18n/es';
import { en } from '../../src/i18n/en';

/** D-140: many more worlds to make games about — each one its own mix, opened as the studio grows. */
function studio(seed = 6): Game {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g;
}
let n = 0;
function released(s: GameState, topicId: string, score = 7, extra: Partial<Project> = {}): Project {
  const p = { id: `P-r${++n}`, name: `G${n}`, topicId, size: 'small', phase: 'released', features: [], crew: {}, result: { releasedDay: n, averageScore: score, totalUnits: 1, explanation: [], reviews: [] }, ...extra } as unknown as Project;
  s.projects.push(p);
  return p;
}
const day = (s: GameState) => { const ev: SimEvent[] = []; topicsDay(s, (e) => ev.push(e)); return ev; };

describe('more topics', () => {
  it('thirty worlds in thirteen families, all written in both languages', () => {
    expect(TOPICS.length).toBeGreaterThanOrEqual(30);
    for (const c of TOPIC_CATEGORIES) expect(TOPICS.some((t) => t.category === c), c).toBe(true);
    const missing = TOPICS.flatMap((t) => [`topic.${t.id}.name`, `topic.${t.id}.blurb`]).concat(TOPIC_CATEGORIES.map((c) => `tcat.${c}`)).filter((k) => !(k in es) || !(k in en));
    expect(missing).toEqual([]);
  });

  it('not renames: every topic has its own mix (focus, what matters, features, audiences)', () => {
    const sig = (id: string) => {
      const t = getTopic(id);
      return JSON.stringify([t.idealFocus, t.stresses, t.audience ?? {}, FEATURES.filter((f) => !f.replacedByPlatforms).map((f) => f.fit[id] ?? null)]);
    };
    const sigs = TOPICS.map((t) => sig(t.id));
    expect(new Set(sigs).size).toBe(TOPICS.length);
    // Every feature knows how each topic's players take it.
    for (const f of FEATURES.filter((x) => !x.replacedByPlatforms)) for (const t of TOPICS.filter((x) => x.opens)) expect(f.fit[t.id], `${f.id}/${t.id}`).toBeDefined();
  });

  it('a new studio starts with the classic topics; the rest open with its own games (and stay open)', () => {
    const g = studio();
    const s = g.state;
    expect(openTopics(s).map((t) => t.id)).toEqual(BASE_TOPICS.map((t) => t.id));
    released(s, 'kart', 7, { commission: { clientId: 'x' } } as Partial<Project>); // a client's game does not count
    expect(day(s)).toEqual([]);
    released(s, 'kart');
    const ev = day(s);
    expect(ev).toEqual([expect.objectContaining({ type: 'topics_opened', topicIds: ['island-life'] })]);
    expect(day(s)).toEqual([]); // announced once
    for (let i = 0; i < 9; i++) released(s, 'cooking');
    s.company.reputation = 60;
    day(s);
    // R-022 (D-201): ten games no longer open everything — the advanced topics wait for more games or for experience.
    expect(openTopics(s).some((t) => t.id === 'dream-logic')).toBe(false);
    for (let i = 0; i < 14; i++) released(s, 'cooking');
    day(s);
    expect(openTopics(s).length).toBe(TOPICS.filter((t) => !t.requires).length);
    s.company.reputation = 10; // fame comes and goes; an opened topic stays
    expect(openTopics(s).some((t) => t.id === 'dream-logic')).toBe(true);
  });

  it('R-022 (D-201): an advanced topic opens late by count, or much earlier with experience in its family', () => {
    const late = studio();
    for (let i = 0; i < 6; i++) released(late.state, 'cooking');
    day(late.state);
    expect(openTopics(late.state).some((t) => t.id === 'pharaohs')).toBe(false); // 14 games, or Historical level 2
    const known = studio(7);
    for (let i = 0; i < 6; i++) released(known.state, 'castles', 8);
    day(known.state);
    expect(openTopics(known.state).some((t) => t.id === 'pharaohs')).toBe(true);
    // Most topics still open by count early: only the advanced half waits.
    const early = TOPICS.filter((t) => t.opens && t.opens.games <= 6).length;
    expect(early).toBeGreaterThanOrEqual(8);
    expect(TOPICS.filter((t) => t.opens && t.opens.games >= 10).length).toBeGreaterThanOrEqual(10);
  });

  it('a locked topic cannot be chosen; an opened one is a real game with its own reviews', () => {
    const g = studio();
    const start = (topicId: string) => g.dispatch({ type: 'start_project', name: 'N', topicId, size: 'small', focus: 0.3, budget: 500, days: 35, price: 9 } as never);
    expect(start('dragons')).toEqual({ ok: false, error: 'topic_locked' });
    const r = autoplay({ seed: 8, topicId: 'kart', days: 35 });
    expect(r.state.company.topicsOpened).toContain('island-life');
    const g2 = r.game;
    expect(g2.dispatch({ type: 'start_project', name: 'Isla', topicId: 'island-life', size: 'small', focus: 0.3, budget: 500, days: 35, price: 9 } as never).ok).toBe(true);
    const p = g2.state.projects.find((x) => x.name === 'Isla')!;
    for (let i = 0; i < 8 * 120 && p.phase !== 'released'; i++) {
      const d = g2.state.pendingDecision;
      if (d) g2.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[0]!.id }); else g2.tick();
    }
    expect(p.result!.reviews).toHaveLength(4);
    expect(p.result!.reviews.every((rv) => (rv.lines ?? []).length > 0)).toBe(true);
  });

  it('audiences: a cosy island for families, a haunted hotel is not for them; «everyone» is neutral', () => {
    const v = (audience: string, topicId: string) => identityVerdict({ audience, topicId, features: [] } as unknown as Project, 7, 0);
    expect(v('family', 'island-life').amount).toBeGreaterThan(0);
    expect(v('family', 'ghost-hotel').amount).toBeLessThan(0);
    expect(v('family', 'ghost-hotel').key).toBe('factor.audience_topic_bad');
    expect(v('core', 'frozen-wild').amount).toBeGreaterThan(0);
    expect(v('all', 'ghost-hotel').amount).toBe(0);
    expect(v('family', 'kart').amount).toBe(0); // the classic topics are as before
  });

  it('platforms: cosy games on handhelds, neon action on consoles', () => {
    const console = PLATFORMS.find((d) => d.kind === 'console')!;
    const handheld = PLATFORMS.find((d) => d.kind === 'handheld')!;
    const day = Math.max(console.peakDay, handheld.peakDay) - 1;
    expect(platformShare(handheld, 'pet-cafe', 'small', day) / platformShare(handheld, 'cyber-city', 'small', day)).toBeGreaterThan(1.5);
    expect(platformShare(console, 'cyber-city', 'small', day)).toBeGreaterThan(platformShare(console, 'pet-cafe', 'small', day));
  });

  it('lessons carry over within a family: two good fantasy games, and the team expects a third to go well', () => {
    const s = studio().state;
    s.company.topicsOpened = TOPICS.filter((t) => t.opens).map((t) => t.id);
    released(s, 'dragons', 8.5); released(s, 'wizard-school', 8.3);
    released(s, 'kart', 5.5); released(s, 'cooking', 5.8); released(s, 'robots', 5.6);
    const fam = studioLessons(s).find((l) => l.id === 'family:fantasy');
    expect(fam).toBeTruthy();
    expect(fam!.tone).toBe(1);
    // A brand-new fantasy topic has no games yet, but the family lesson applies.
    expect(lessonsForPlan(s, 'dragons', []).some((l) => l.id === 'family:fantasy')).toBe(true);
    expect(es['lesson.family.pos']).toContain('{cat:tcat}');
  });

  it("the newer topics' fashions come and go, deterministic and bounded (nothing saved)", () => {
    const s = studio().state;
    const vals = Array.from({ length: 400 }, (_, i) => { s.day = i * 5; return newerDrift(s, 'deep-sea'); });
    expect(Math.min(...vals)).toBeGreaterThanOrEqual(0.6);
    expect(Math.max(...vals)).toBeLessThanOrEqual(1.5);
    expect(Math.max(...vals) - Math.min(...vals)).toBeGreaterThan(0.2);
    expect(newerDrift(s, 'kart')).toBe(1);
    expect(s.topicTrends['deep-sea']).toBeUndefined();
  });

  it('old saves: nothing stored yet, the topics open from the games already made', () => {
    const g = studio();
    for (let i = 0; i < 3; i++) released(g.state, 'kart');
    const raw = JSON.parse(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    delete raw.state.company.topicsOpened;
    const back = deserialize(JSON.stringify(raw));
    expect(openTopics(back).some((t) => t.id === 'dragons')).toBe(true);
    expect(day(back)[0]).toMatchObject({ type: 'topics_opened' });
  });
});
