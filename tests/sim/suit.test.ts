import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/sim/state';
import { makeCandidate, SUIT_TOP } from '../../src/sim/systems/team';
import { APPEARANCE_LIMITS, sanitizeAppearance } from '../../src/content/appearance';
import { SIM_CONFIG } from '../../src/sim/config';

/** B8 (D-211): a suit among the clothes, worn by some applicants. */
describe('the suit (B8, D-211)', () => {
  it('is one of the clothes (an older save keeps its own top)', () => {
    expect(APPEARANCE_LIMITS.top).toBeGreaterThan(SUIT_TOP);
    expect(sanitizeAppearance({ top: SUIT_TOP }).top).toBe(SUIT_TOP);
    expect(sanitizeAppearance({ top: 3 }).top).toBe(3);
  });
  it('some applicants wear it — only those with a head for management, and not all of them', () => {
    let suits = 0, managers = 0, others = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = createNewGame(seed);
      for (let i = 0; i < 10; i++) {
        const c = makeCandidate(s);
        const mgr = c.baseSkills.management >= SIM_CONFIG.team.suitManagement;
        if (mgr) managers++;
        if (c.appearance.top === SUIT_TOP) { suits++; if (!mgr) others++; }
      }
    }
    expect(suits).toBeGreaterThan(0);
    expect(others).toBe(0);
    expect(suits).toBeLessThan(managers);
  });
});
