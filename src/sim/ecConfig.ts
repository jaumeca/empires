/**
 * EC (D-193 to D-199): numbers of the economy and progression review. Measured with
 * tools/sim-runner/econdiag.report.ts and economy scenarios (docs/ECONOMIA.md).
 */
export const EC = {
  /** D-196: players per week a game reaches at launch (before size, topic, quality…): was 2000, games paid a year of costs each. */
  baseAudience: 1100,
  /** D-196: how closely sales follow the score (was 2.2: a 7 sold 58 % of a 9; now 53 %). */
  appealExp: 2.5,
  /** D-193: players expect more technology every generation (score points per generation after G1)… */
  techBarPerGen: 0.35,
  /** …and the engine covers that much of it: 0 with the basic engine, 1 with an engine this much better than it. */
  techReliefSpan: 0.45,
  /** Cap on the cover (an engine well ahead of its time is a small edge). */
  techReliefMax: 1.15,
  /** D-194: the audience of each size of game, per era (the market grows up: small games reach fewer players). */
  sizeAudience: {
    garage: { small: 1, medium: 1.9, large: 3.0 },
    online: { small: 0.8, medium: 1.9, large: 3.3 },
    worlds: { small: 0.62, medium: 1.8, large: 3.6 },
  } as Record<string, Record<string, number>>,
};
