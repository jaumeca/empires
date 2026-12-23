import { describe, expect, it } from 'vitest';
import { scoreBand, scoreVerdict, scoreWord, SCORE_BAND_FLOORS } from '../../src/sim/systems/scoreBand';
import { launchTier } from '../../src/sim/systems/launch';
import { createNewGame } from '../../src/sim/state';
import type { Project } from '../../src/sim/model/state';
import { es } from '../../src/i18n/es';
import { en } from '../../src/i18n/en';

/** 0.45.0 (D9): one word scale for scores, the same in every screen and in both languages. */
describe('score bands', () => {
  it('cut at 3.5 / 5 / 6.5 / 8, monotonic, 1 to 5', () => {
    expect([0, 3.49, 3.5, 4.99, 5, 6.49, 6.5, 7.99, 8, 10].map(scoreBand)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    let last = 0;
    for (let x = 0; x <= 10; x += 0.05) { const b = scoreBand(x); expect(b).toBeGreaterThanOrEqual(last); last = b; }
    expect(SCORE_BAND_FLOORS.length).toBe(4);
  });

  it('the launch banner lines up with the bands: a hit is band 5, a flop bands 1–2', () => {
    const s = createNewGame(1);
    const p = (score: number) => ({ id: `P-${score}`, result: { averageScore: score, releasedDay: 100 } }) as unknown as Project;
    for (let x = 0; x <= 10; x += 0.1) {
      const tier = launchTier(s, p(x)), b = scoreBand(x);
      if (tier === 'hit') expect(b).toBe(5);
      if (tier === 'flop') expect(b).toBeLessThanOrEqual(2);
      if (b === 5) expect(tier).toBe('hit');
      if (b <= 2) expect(tier).toBe('flop');
    }
  });

  it('every band has a word and a headline in both languages, all different', () => {
    for (const cat of [es, en] as Record<string, string>[]) {
      const words = [2, 4, 6, 7, 9].map((x) => cat[scoreWord(x).key]);
      const heads = [2, 4, 6, 7, 9].map((x) => cat[scoreVerdict(x).key]);
      for (const w of [...words, ...heads]) expect(w && w.length > 1).toBe(true);
      expect(new Set(words).size).toBe(5);
      expect(new Set(heads).size).toBe(5);
    }
  });
});
