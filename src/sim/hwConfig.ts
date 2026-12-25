/**
 * HW (D-183 to D-192): numbers of the technology and hardware update, apart from
 * config.ts so they read as one system. Measured with tools/sim-runner/hardware.report.ts.
 */
const Y = 365;
export const HW = {
  /** Games out (own) before the hardware branches show in the research window. */
  branchesGames: 8,
  /** Procedural generation: the work these features need is cut by this much (level 1). */
  featureWorkCut: 0.35,

  /** Technology generations of the market (G1…G6): the year each one starts. Aligned with Kubo's generations and the eras. */
  genYears: [1, 5, 11, 17, 23, 29] as readonly number[],
  /** A part one generation behind performs this much of a current one (gradual, never a cliff). */
  genAge: 0.85,
  /** A part's manufacturing cost falls this much every year since its generation began, down to `costFloor`. */
  costFall: 0.08,
  costFloor: 0.4,

  /** Studio stages (D-184): announced once each. */
  stages: { techGames: 0 },
  year: Y,
};
