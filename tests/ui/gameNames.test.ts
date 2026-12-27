import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/sim/state';
import { TOPICS } from '../../src/content/topics';
import { es } from '../../src/i18n/es';
import { en } from '../../src/i18n/en';
import { setLocale } from '../../src/i18n/i18n';
import { baseName, normName, roman, sequelName, suggestNames, topicNames } from '../../src/ui/gameNames';
import type { GameState, Project } from '../../src/sim/model/state';

/** AJ3 (D-216): names for new games — 20 per topic, 5 suggestions never used, Roman numbers for sequels. */
const game = (name: string, topicId: string, extra: Partial<Project> = {}): Project =>
  ({ id: `P-${name}`, name, topicId, size: 'small', phase: 'released', focus: 0.5, features: [], crew: {}, decisionsTaken: [], bugs: { hidden: 0, known: 0, fixed: 0 }, ...extra }) as unknown as Project;
const fresh = (): GameState => createNewGame(7);

describe('name catalogues', () => {
  it('every topic has at least 20 different names, in Spanish and in English, that fit the name box', () => {
    for (const cat of [es, en] as Record<string, string>[]) {
      for (const tp of TOPICS) {
        const names = (cat[`names.${tp.id}`] ?? '').split('|').filter(Boolean);
        expect(names.length, `${tp.id}`).toBeGreaterThanOrEqual(20);
        expect(new Set(names.map(normName)).size, `${tp.id} repeats a name`).toBe(names.length);
        for (const n of names) expect(n.length, n).toBeLessThanOrEqual(32);
      }
    }
  });
  it('the two languages have the same number of names per topic (index i is the same name)', () => {
    for (const tp of TOPICS) expect((en as Record<string, string>)[`names.${tp.id}`]!.split('|').length).toBe((es as Record<string, string>)[`names.${tp.id}`]!.split('|').length);
  });
});

describe('suggestions', () => {
  setLocale('es');
  it('five different names of the chosen topic', () => {
    const s = fresh();
    for (const tp of TOPICS) {
      const sug = suggestNames(s, tp.id);
      expect(sug).toHaveLength(5);
      expect(new Set(sug.map(normName)).size).toBe(5);
      const cat = topicNames(tp.id);
      for (const n of sug) expect(cat).toContain(n);
    }
  });
  it('are drawn at random (another draw gives others) but the same draw is stable', () => {
    const s = fresh();
    expect(suggestNames(s, 'pirates', 0)).toEqual(suggestNames(s, 'pirates', 0));
    const draws = new Set(Array.from({ length: 6 }, (_, r) => suggestNames(s, 'pirates', r).join('|')));
    expect(draws.size).toBeGreaterThan(1);
  });
  it('«Other ideas» does not repeat the names just shown: four draws cover the topic\'s 20 names once', () => {
    const s = fresh();
    const seen = Array.from({ length: 4 }, (_, r) => suggestNames(s, 'pirates', r)).flat();
    expect(new Set(seen.map(normName)).size).toBe(20);
    expect([...seen].sort()).toEqual([...topicNames('pirates')].sort());
  });
  it('a name used in this game never comes back — whether picked from the ideas or written by hand', () => {
    const s = fresh();
    const first = suggestNames(s, 'pirates');
    s.projects.push(game(first[0]!, 'pirates'));
    s.projects.push(game('Mi Juego Propio', 'pirates'));
    for (let r = 0; r < 30; r++) {
      const again = suggestNames(s, 'pirates', r);
      expect(again).not.toContain(first[0]);
      expect(again.map(normName)).not.toContain(normName('Mi Juego Propio'));
    }
  });
  it('a used name stays used in the other language (the catalogue index counts)', () => {
    const s = fresh();
    const esName = topicNames('kart')[3]!;
    s.projects.push(game(esName, 'kart'));
    setLocale('en');
    const enName = topicNames('kart')[3]!;
    for (let r = 0; r < 30; r++) expect(suggestNames(s, 'kart', r)).not.toContain(enName);
    setLocale('es');
  });
  it('when a topic runs out of names, unused names of other topics fill the five', () => {
    const s = fresh();
    for (const n of topicNames('skate').slice(0, 18)) s.projects.push(game(n, 'skate'));
    const sug = suggestNames(s, 'skate');
    expect(sug).toHaveLength(5);
    expect(sug.filter((n) => topicNames('skate').includes(n))).toHaveLength(2);
    expect(new Set(sug).size).toBe(5);
  });
  it('the used names come from the saved game itself (they survive saving and loading)', () => {
    const s = fresh();
    s.projects.push(game(topicNames('dragons')[0]!, 'dragons'));
    const copy = JSON.parse(JSON.stringify(s)) as GameState;
    for (let r = 0; r < 20; r++) expect(suggestNames(copy, 'dragons', r)).not.toContain(topicNames('dragons')[0]);
  });
});

describe('sequel names', () => {
  setLocale('es');
  it('Roman numbers', () => {
    expect([1, 2, 3, 4, 5, 9, 10, 14, 40].map(roman)).toEqual(['I', 'II', 'III', 'IV', 'V', 'IX', 'X', 'XIV', 'XL']);
    expect(baseName('Turbo 2')).toBe('Turbo');
    expect(baseName('Isla Calavera III')).toBe('Isla Calavera');
    expect(baseName('Viernes Loco')).toBe('Viernes Loco');
  });
  it('the first sequel is «Name II», the next «Name III» (also from a renamed sequel)', () => {
    const s = fresh();
    const a = game('Piratas del Charco', 'pirates', { result: { averageScore: 8 } as Project['result'] });
    s.projects.push(a);
    expect(sequelName(s, a)).toBe('Piratas del Charco II');
    const b = game('Piratas del Charco II', 'pirates', { sequelOf: a.id, result: { averageScore: 8 } as Project['result'] });
    s.projects.push(b);
    expect(sequelName(s, b)).toBe('Piratas del Charco III');
    b.name = 'La Venganza del Loro';
    expect(sequelName(s, b)).toBe('Piratas del Charco III');
  });
  it('a second sequel of the original does not repeat a number', () => {
    const s = fresh();
    const a = game('Turbo', 'kart');
    const b = game('Turbo II', 'kart', { sequelOf: a.id });
    s.projects.push(a, b);
    expect(sequelName(s, a)).toBe('Turbo III');
  });
  it('old saves with «Name 2» continue in Roman numbers', () => {
    const s = fresh();
    const a = game('Turbo', 'kart');
    const b = game('Turbo 2', 'kart', { sequelOf: a.id });
    s.projects.push(a, b);
    expect(sequelName(s, b)).toBe('Turbo III');
  });
});
