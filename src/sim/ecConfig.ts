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
    garage: { mini: 0.45, small: 1, medium: 1.9, large: 3.0 },
    online: { mini: 0.36, small: 0.8, medium: 1.9, large: 3.3 },
    worlds: { mini: 0.28, small: 0.62, medium: 1.8, large: 3.6 },
  } as Record<string, Record<string, number>>,
  /**
   * R-021 (D-200): fame raises the bar. A release moves the reputation by (score − par) × 4. The par is 5
   * up to a known name (reputation 60) and grows to 5 + 3 = 8 at the top: good games keep a famous studio
   * famous; middling ones wear it down (it used to stick at 100 from year 3). A young studio is unaffected.
   */
  famePar: 3,
  fameFrom: 60,
  /**
   * R-021 (D-200): the formula tires. Each earlier game on the same topic among the studio's last few
   * costs this much score (players have seen it), up to the cap. Variety (or a new topic of the same
   * family, where the know-how still counts) keeps it fresh.
   */
  formulaWindow: 5,
  formulaPerRepeat: 0.12,
  /** From this generation on the whole penalty applies (half of it in between; none in G1). */
  formulaGen: 3,
  formulaCap: 0.48,
};
