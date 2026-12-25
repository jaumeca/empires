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
  /** An own digital store keeps this much more of each PC sale (the store's 30 % fee drops to 18 %). */
  ownStoreKeep: 0.12,

  /** Technology generations of the market (G1…G6): the year each one starts. Aligned with Kubo's generations and the eras. */
  genYears: [1, 5, 11, 17, 23, 29] as readonly number[],
  /** A part one generation behind performs this much of a current one (gradual, never a cliff). */
  genAge: 0.85,
  /** A part's manufacturing cost falls this much every year since its generation began, down to `costFloor`. */
  costFall: 0.08,
  costFloor: 0.4,

  /** Engines (D-189). Capacity of a basic engine is the reference (no effect on a game). */
  engine: {
    basic: 0.55,
    /** The studio's own engine: a base, plus what each graphics/engine tool adds (level 1; level 2 adds 30 % more). */
    ownBase: 0.6,
    adds: { shader_lab: 0.12, engine_3d: 0.2, lighting_engine: 0.18, physics_engine: 0.1, nextgen_engine: 0.2 } as Record<string, number>,
    maxGfx: 1.45,
    /** Ceiling of a game per point of capacity above the basic engine (×1.5 for a game that aims for looks). */
    ceilingPerPoint: 0.3,
    lookBoost: 1.5,
    /** Vértice, the licensed engine: always current, a bit of ceiling and less work, for a fee per game. */
    licensed: 0.82,
    licensedWork: 0.93,
    licenceFee: { small: 2500, medium: 12000, large: 45000 } as Record<string, number>,
    /** A new version: research work and money (grow with the version and the generation). */
    versionWork: 600,
    versionCost: 40000,
    /** Licensing it to rivals (engine_licensing): weekly fee per licensee (× capacity × the market's growth). */
    licenceWeekly: 1200,
    licenceGrowth: 0.08,
    /** A rival considers licensing it when it beats Vértice by this much; licensees' games come out this much better. */
    licenceEdge: 0.05,
    licenseeQuality: 0.15,
    /** Rival studios that have no engine of their own (they may license one). */
    candidates: ['bytebakery', 'looplab', 'nimbus'] as readonly string[],
  },

  /** Studio stages (D-184): announced once each. */
  stages: { techGames: 0 },
  year: Y,
};
