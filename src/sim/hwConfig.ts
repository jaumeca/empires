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
    licenceFee: { mini: 1000, small: 2500, medium: 12000, large: 45000 } as Record<string, number>,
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

  /** The studio's console (D-186). */
  console: {
    /** To design one: reputation, office (via the research) and money for the first weeks. */
    minReputation: 35,
    /** Development time: base days, more for demanding parts, less with research; between min and max. */
    devDays: 640, devMin: 548, devMax: 1095,
    /** Engineering cost of the whole development (weekly while it lasts), by the console's ambition. */
    devCost: 900000, devCostPerPower: 1400000, handheldDev: 250000, genDevGrowth: 0.12,
    /** Assembly, box and shipping per unit. */
    assembly: 25,
    /** Launch marketing (0/1/2): money and the push it gives (decays weekly). */
    marketing: [0, 400000, 1000000] as readonly number[],
    push: [0.35, 1, 1.7] as readonly number[],
    pushDecay: 0.93,
    /** Technology marketing makes the studio's launch campaign push this much further. */
    techMarketingPush: 1.3,
    /** The shops keep this share of each console's price (less with an own distribution network). */
    retailCut: 0.25, retailCutOwn: 0.15,
    /** A console's unit cost falls this much a year on sale (bigger runs, cheaper parts), down to the floor. */
    costFall: 0.03, costFloor: 0.75,
    /** Keeping a console on sale: its production line, repairs, support and logistics, every week (HW7: without it a console was pure profit for years). */
    lineWeekly: 60000,
    /** Own manufacturing makes each unit this much cheaper. */
    mfgCut: 0.15,
    /** A heat problem: reliability falls by this much per 100 % of watts beyond the cooling. */
    overheat: 0.5,
    /** Royalty range for other studios' games. */
    royaltyMin: 0.1, royaltyMax: 0.3,
    /** A fund for other studios: its cost (× generation growth) and how long it attracts games. */
    devFund: 300000, devFundDays: Y,
    /** A console whose sales fade below this share of its best week for 12 weeks retires (or when its owner says so). */
    retireShare: 0.03,
    /** A flop: after a year, fewer units than this (per million potential buyers a year). */
    flopUnits: 0.08,
  },

  /** The console market (D-187). */
  market: {
    /** Console buyers per week at year 1, growing every year. */
    weeklyBuyers: 9000, growth: 0.05,
    /** Share of buyers in each group, by era (garage, online, worlds). */
    segments: {
      garage: { budget: 0.22, family: 0.26, core: 0.28, portable: 0.16, enthusiast: 0.08 },
      online: { budget: 0.2, family: 0.24, core: 0.28, portable: 0.16, enthusiast: 0.12 },
      worlds: { budget: 0.18, family: 0.24, core: 0.28, portable: 0.16, enthusiast: 0.14 },
    } as Record<string, Record<string, number>>,
    /** How each group weighs power, price (relative to the reference price) and the rest. */
    powerW: { budget: 1.2, family: 1.4, core: 3.2, portable: 1.2, enthusiast: 4 } as Record<string, number>,
    priceW: { budget: 3, family: 1.9, core: 1.2, portable: 1.7, enthusiast: 0.6 } as Record<string, number>,
    refPrice: 220, refPriceGrowth: 0.015,
    catalogueW: 0.55, fitW: 0.6, reliabilityW: 14, brandW: 1, pushW: 0.5, noveltyW: 0.5,
    /** Appeal lost per year beyond `activeYears` on sale (measured: without it a console still sold well 8 years on, HW7). */
    ageW: 0.45,
    /** A handheld for a desk player (and the other way round) is a poor fit. */
    handheldMismatch: 2.4, portableNoHandheld: 3,
    /** Digital-only consoles before the online era are a hard sell; after it, a small plus. */
    digitalEarly: -0.5, digitalLate: 0.25,
    /** "Not buying anything" (the logit's outside option). */
    outside: 1.6,
    /** Installed base (units) that makes a platform audience of 1 (the PC). Measured so Kubo's base matches its old audience. */
    unitsPerMarket: 1500000,
    /** Active base: units of more than this many years fade from the audience. */
    activeYears: 4,
    /** Third-party games: growth per week (× √(active base / 100 k) × ease × royalty), and their fade. */
    thirdRate: 0.16, thirdFade: 0.985,
    /** Each own game in the last 2 years counts as this many games in the catalogue (they are seen); exclusives more. */
    ownGameWeight: 2.5, exclusiveWeight: 4,
    /** Third-party units per active console per week (full catalogue), their price and the full catalogue. */
    thirdAttach: 0.008, thirdPrice: 30, thirdFull: 20,
    /** The established consoles: their game audience moves with their share, within these limits. */
    pressureMin: 0.5, pressureMax: 1.15,
    /** Brand of the established makers (a new maker starts at 0; the studio's from its reputation). */
    brand: { hanami: 0.5, pocketeer: 0.4, cumulo: 0.15, pixelforge: 0.2, nimbus: 0.1 } as Record<string, number>,
  },

  /** Companies with hardware (D-188). */
  makers: {
    /** Starting cash for the business (makers with a line) and the minimum for a games company to try. */
    cash: { hanami: 12000000, pocketeer: 8000000, cumulo: 5000000, pixelforge: 0, nimbus: 0 } as Record<string, number>,
    enterCash: 6000000, enterPrestige: 7.2,
    /** A games company's yearly income from its games (by prestige), towards its hardware cash. */
    gamesIncome: 900000,
    /** A successor is planned when the newest console is this old (years), and takes this long to arrive. */
    successorYears: 6, devYears: 1.6,
    /** After a flop, careful for this long; a second flop (or no cash) and it leaves the business. */
    cautiousYears: 3,
    /** Dynamic generations of the established lines start this year (after their last fixed console). */
    dynamicFrom: 17,
  },

  /** Studio stages (D-184): announced once each. */
  stages: { techGames: 0 },
  year: Y,
};
