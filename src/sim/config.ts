/**
 * Tunable simulation constants. Everything about pacing and balance lives here
 * so it can be adjusted without touching system logic (D-010).
 *
 * Time model: 1 tick = 1 working hour. A game day has TICKS_PER_DAY working ticks;
 * nights are not simulated tick-by-tick, only as a day-boundary step (rest, costs).
 */
export const SIM_CONFIG = {
  /** Working ticks (hours) per game day. */
  ticksPerDay: 8,
  /** Real seconds that one game day lasts at 1x speed (provisional: D-010). */
  realSecondsPerDayAt1x: 3,
  /** Allowed speeds. 0 = paused. */
  speeds: [0, 1, 2, 4, 8] as const,
  /** Safety cap: max ticks processed in a single frame (prevents spiral of death). */
  maxTicksPerFrame: 64,

  /**
   * 0.34.0 (D-099): fictional platforms (content/platforms.ts). A game can be
   * made for several (each extra one is a port: work, kits, certification,
   * bugs) or be exclusive to one console (the maker lends the kits and
   * features it). Players own several devices: audiences overlap.
   */
  platforms: {
    /** Overlap of the audiences beyond the biggest one: reach = M + R / (1 + overlap · R). */
    overlap: 1,
    maxPlatforms: 3,
    /** Certification and testing fee multiplier by size. */
    certSize: { mini: 1, small: 1, medium: 3, large: 8 } as Record<string, number>,
    /** Exclusive to one platform (not PC): kits lent, featured in its store, no port for a while. */
    exclusiveBoost: 1.5,
    exclusiveHype: 0.4,
    exclusiveDays: 365,
    /** Released within these days of a platform's launch: few games on its shelves yet. */
    launchTitleDays: 120,
    launchTitleBoost: 1.25,
    /** A console version with this many bugs shipped: the maker makes it wait (fewer sales there). */
    certBugs: 10,
    certPenalty: 0.6,
    /** The maker pays for an exclusive: this share of what the studio's games of that size usually make, × the platform's audience. */
    exclusivePay: 0.6,
    /** Launching on each extra platform (store, press): this share of what the studio's games of that size usually make. */
    launchShare: 0.06,
    /** A later port has no launch hype: its first weeks sell this share of a launch on that platform. */
    portLaunch: 0.6, // EC: 0.7 → 0.6 — after the audience rescale, ports paid back 8 % above a PC-only studio on 10 seeds (cap 8 %); now 3.5 %
    /** Later ports: more work than at the start (the team has to dig back in), and fewer buyers as the game ages. */
    portLate: 1,
    portAgeYearly: 0.2,
    portAgeMin: 0.3,
    /** A classic (this score) keeps more buyers on a new platform. */
    classicScore: 8,
    classicAgeMin: 0.7,
    /** News of a platform: this many days before its launch. */
    announceDays: 90,
  },

  /**
   * 0.33.0 (D-096): the studio's community of players. Members join from the
   * launch weeks of good games and slowly drift away without new games; their
   * mood follows what the studio releases. Members buy in the launch week.
   */
  community: {
    /**
     * D-238: fans. Each launch week a game turns part of its players into fans of the studio:
     * scale × buyers^reachExp × quality(score) × genre × buzz × polish × mood (× soundtrack, × a client's game).
     * The exponent below 1 keeps fans a community, not units: twice the sales is not twice the fans; quality weighs more.
     */
    fans: {
      scale: 0.1,
      reachExp: 0.8,
      /** quality(score) = qualityMax × ((score − qualityFrom) / (10 − qualityFrom))² — a 6 gets few, a 9 many. */
      qualityFrom: 4, qualityMax: 2.2,
      /** Some genres build devoted communities; others sell to passing players. */
      genre: { fantasy: 1.3, adventure: 1.2, scifi: 1.2, mystery: 1.15, historical: 1.1, futuristic: 1.1, survival: 1.1, exploration: 1.05, management: 1, humour: 1, experimental: 0.95, daily: 0.9, sports: 0.85 } as Record<string, number>,
      /** Marketing: up to this much more with a big hype at launch. */
      buzz: 0.35,
      /** A buggy launch (community.bugsAt or more) keeps fewer of its players. */
      buggy: 0.7,
      /** A client's game carries the client's name: few players learn who made it. */
      client: 0.25,
      /** A bad game (below badFrom) makes some fans leave at its launch: (badFrom − score) × badLoss of them, at most badLossMax. */
      badFrom: 4.5, badLoss: 0.03, badLossMax: 0.1,
      /** Fans drift away only when the studio goes quiet: no own release for quietDays. */
      quietDays: 180,
      /** Milestones of the community (each one celebrated once). */
      milestones: [100, 1000, 5000, 25000, 100000, 500000, 1000000] as readonly number[],
      /** Launch buyers grow as (members / buyRef)^buyExp × buyRef (a big community has more casual fans). */
      buyRef: 4000, buyExp: 0.85,
      /** Each milestone reached: the studio's next games start with this much more interest (the fans wait for them). */
      hypePerLevel: 0.06,
    },
    /** Share of members that drift away each week while the studio is quiet (≈ 27 % in a silent year). */
    leaveWeekly: 0.006,
    /** Launch week: units bought by the community = members × buyShare × mood/100. */
    buyShare: 0.3,
    /** The community's appetite recovers over time: full after this many days without another own release. */
    appetiteDays: 120,
    moodStart: 60,
    /** Mood moves back towards moodStart by this share each week. */
    moodDrift: 0.04,
    /** Mood change at a release: (score − moodPivot) × moodPerPoint, capped. */
    moodPivot: 6.5,
    moodPerPoint: 5,
    moodReleaseCap: 15,
    /** A release with this many bugs or more upsets the community. */
    bugsAt: 6,
    bugsMood: 5,
    /** A request: one at a time, at most every requestGap days, open for requestDays. */
    requestGap: 120,
    requestDays: 365,
    requestMood: 14,
    requestJoin: 0.1,
    requestIgnoredMood: 6,
    /** Fan meetup: once a year; cost = meetupBase + members × meetupPerMember. */
    meetupBase: 3000,
    meetupPerMember: 0.6,
    meetupMood: 12,
    meetupJoin: 0.04,
    /** Members needed before the community has a voice (requests, meetups, the card). */
    voiceAt: 300,
  },
  /** 0.33.0 (D-097): publishers' advances (per game size, before the publisher's own multiplier). */
  deals: {
    /** With no game of that size yet: what the publisher cautiously expects it to make. */
    unknownRevenue: { mini: 10000, small: 30000, medium: 90000, large: 250000 } as Record<string, number>,
    /** That figure with reputation 0 (×1 at reputation 50, up to ×(2 − repFloor) at 100). */
    repFloor: 0.6,
    /** Recent games of the same size the publisher looks at. */
    recentGames: 3,
    /** 0.35.0: below this advance the publisher is not interested (no hollow 0 € offers). */
    minAdvance: { mini: 400, small: 1000, medium: 3000, large: 8000 } as Record<string, number>,
    /** 0.38.0 (D-114): each week past the delivery date adds this to the publisher's share (capped). */
    latePerWeek: 0.03, lateMaxShare: 0.15,
  },
  economy: {
    startingMoney: 8000,
    /** Living costs paid every day regardless of activity. */
    dailyLivingCost: 40,
    /** 0.31.0 (D-092): tax on each year's profit above an allowance (from the second year). 0 = off. */
    taxRate: 0.2,
    taxFree: 50000,
    /** 0.31.0 (D-092): yearly salary review — what this person is worth now (skills) at a studio this famous. */
    salaryReview: true,
    /** Market salary grows with the studio's reputation (a famous studio pays its people more). D-221: was 0.8. */
    salaryFame: 0.55,
    /** B2 (D-205): salaries go up a little every year with the cost of living (worth and new applicants). */
    inflation: 0.03,
  },

  work: {
    /** Work points per tick for a skill-5 founder at full efficiency. */
    basePointsPerTick: 1.0,
    /** Points of work required per project size. */
    requiredPoints: { mini: 95, small: 220, medium: 520, large: 1250 } as Record<string, number>,
    /** Fraction of required points that make up the concept phase. */
    conceptFraction: 0.15,
    /** Productivity multiplier from budget: 1 + maxBoost * (1 - e^(-dailySpend / spendScale)). */
    budgetMaxBoost: 0.3,
    budgetSpendScale: 120,
    /** Fraction of budget that goes to marketing (builds hype). */
    marketingShare: 0.3,
  },

  quality: {
    /** Quality ceiling (0-10) base before skill and fit modifiers. */
    baseCeiling: 6.2,
    /** Rate constant of the saturating quality curve. */
    k: 2.2,
    /** Quality points earned per polish point, relative to production points. */
    polishWeight: 0.6,
  },

  bugs: {
    /** Expected bugs per tech work point at normal pace and full energy. */
    ratePerTechPoint: 0.12,
    /** Fraction of new bugs that are hidden. */
    hiddenShare: 0.75,
    /** Probability a hidden bug is discovered per testing point. */
    discoverPerTestPoint: 0.035,
    /** Work points needed to fix a known bug. */
    fixCost: 0.8,
  },

  energy: {
    max: 100,
    drainPerTick: { relaxed: 0.35, normal: 0.85, crunch: 1.5 } as Record<string, number>,
    overnightRecovery: 5.0,
    /** Below this, efficiency and bug rate get worse. */
    tiredThreshold: 40,
  },

  /** "Big idea" Decisive Moment (D-030): a gamble, not a free upgrade. */
  bigIdea: {
    approve: { work: 1.35, ceilingHit: 1.1, ceilingMiss: 0.2, hitChance: 0.65, bugFactor: 1.2 },
    simple: { work: 1.07, ceiling: 0.5, bugFactor: 1.3 },
    /** 0.45.0 (A5): saved for the next game (a saved idea): two days of notes now, a little morale. */
    postpone: { morale: 3, notesDays: 2 },
  },

  /** Founder learning (LS.1, D-035): level = base + gainMax · (1 − e^(−xp/xpScale)), capped. */
  /**
   * M6 (0.42.0): a slower, earned progression. Games released (own, not made to order)
   * open each step; a big production also needs medium games behind it. Evidence of
   * use still opens them (older saves never lose anything).
   */
  milestones: {
    /** Medium games, prototypes, audiences and the code's health. */
    studioGames: 3,
    /** Big productions: games released, medium ones among them, one scoring this, and a team. */
    bigGames: 6,
    bigMedium: 2,
    bigScore: 7,
    directionGames: 5,
    platformsGames: 4,
    researchGames: 5, // kept at 5: at 6 the pause to research paid by itself (career sim, RN vs RS)
    expansionGames: 5,
    /** B5 (D-208): games released before the superproduction rung is presented (and year 5). */
    superGames: 10,
    /**
     * B5 (D-208): something new every year from 1 to 5. Besides its milestone, an unlock waits for this year of
     * the game (year 1 = from the start). Measured with tools/sim-runner/years.report.ts. The superproduction
     * (a size, not an unlock) waits for year 5 (`superprod.minYear`).
     */
    minYear: { platforms: 2, commissions: 2, distribution: 3, label: 4, superproduction: 5 } as Partial<Record<string, number>>, // big productions keep their own pace (~year 2): from year 3 they stopped paying off (bigProduction.test)
  },
  progression: {
    gainMax: 3,
    xpScale: 1800,
    cap: 9.5,
    topicGainMax: 0.45,
    topicScale: 1500,
    /** Share of work points that also count as creativity xp in the concept phase / polish improvements. */
    conceptCreativity: 0.6,
    polishCreativity: 0.35,
    testingTech: 0.5,
    managementPerProjectDay: 1,
    managementPerRelease: 12,
    managementPerDecision: 3,
    /** Effects of the new skills (small on purpose). */
    creativityCeiling: 0.12,
    creativityBigIdea: 0.04,
    managementFatigue: 0.03,
    /** Work speed per skill level around 5 (was effectively 0.2 when speed was linear in skill). */
    speedPerLevel: 0.1,
  },

  /** Empires Daily world (LS.5). Days are game days; chances are per week. */
  world: {
    maxTrends: 2,
    trendGap: [35, 70] as [number, number],
    riseDays: [35, 56] as [number, number],
    fallDays: [42, 70] as [number, number],
    strength: [0.9, 1.4] as [number, number],
    competitorReleaseChance: 0.1,
    followTrendChance: 0.5,
    trendReleaseBonus: 0.3,
    competitionPerRelease: 0.22,
    competitionDecay: 0.88,
    economyRange: [0.85, 1.15] as [number, number],
    toolChance: 0.06,
    toolFactor: 1.08,
    toolDays: 42,
    revivalChance: 0.03,
    revivalMinAge: 140,
    revivalStrength: 0.6,
    keepNews: 40,
    /** Competitor releases at or above this score make the news (others only crowd the topic). */
    newsworthyScore: 7.3,
  },

  /** External contracts (LS.8). */
  contracts: {
    maxOffers: 3,
    /** 0.20.0: a recommended client pays a bit better. */
    referralPay: 1.05,
    // EC (D-196): 40 → 20, in proportion to the games' audience (client work stays the safe, lower-yield path).
    ratePerPoint: 20,
    /** B5 (D-208): the job grows with the team's speed: ×speed^pow, at most ×scaleMax; bigger clients from this team. */
    scalePow: 0.7,
    scaleMax: 3,
    bigClientsTeam: 4,
    /** Extra days on top of the estimate (min, max share). */
    slack: [0.05, 0.5] as [number, number],
    /** Average efficiency assumed by estimates (fatigue builds up over a job). */
    estimateEfficiency: 0.95,
    latePenaltyPerDay: 0.04,
    maxPenalty: 0.6,
    earlyBonus: 0.1,
    cancelReputation: 4,
    managementXp: 8,
  },

  /** Team (GT.1–GT.3). Salaries are weekly. */
  /** Prerelease 1 (D-132): move proposals. */
  /** D-138: a game with no date is published when the player wants; a reminder every this many days. */
  launch: { openEndedReminder: 30 },
  /** D-137: funding a project, the bank loan and the red. */
  funds: {
    /** Days of fixed costs that must be left after paying a plan (at most the project's length). */
    reserveDays: 14,
    /** The bank listens below max(min, this many days of fixed costs). */
    loanThresholdDays: 30,
    loanThresholdMin: 3000,
    loanBase: 4000,
    loanPerGame: 1500,
    loanMax: 25000,
    /** Flat interest on the amount, paid back in equal weekly instalments. */
    loanRate: 0.2,
    loanWeeks: 12,
    /** Days after paying a loan back before the next one. */
    loanCooldown: 30,
    /**
     * M5 (0.42.0): the bank. Three loans, each with its own term and yearly interest,
     * paid in equal weekly instalments (capital + interest on what is still owed).
     * Larger ones need a track record (games released, reputation), never money alone.
     */
    bank: {
      products: {
        micro: { weeks: 12, rate: 0.12, min: 1500, max: 8000, games: 0, rep: 0 },
        growth: { weeks: 26, rate: 0.1, min: 5000, max: 40000, games: 3, rep: 20 },
        expansion: { weeks: 52, rate: 0.08, min: 20000, max: 150000, games: 8, rep: 45 },
      },
      /** Loans at the same time. */
      maxLoans: 3,
      /** All instalments together may take this share of the weekly income (average of the last weeks)… */
      capacityShare: 0.35,
      /** …plus this much a week (the founder's own guarantee: a new studio can borrow a little). */
      capacityBase: 650,
      /** Weeks of income the bank looks at. */
      incomeWeeks: 12,
      /** Interest adjustments (yearly): in the red, no game released yet, a good name, a history. */
      riskRed: 0.04,
      riskNoGames: 0.02,
      goodRepAt: 60,
      goodRep: -0.02,
      perRepaid: -0.005,
      maxHistory: -0.02,
      perMissed: 0.02,
      maxMissed: 0.06,
      minRate: 0.04,
      /** Days before a payday when the player is warned if the money will not cover it. */
      warnDays: 2,
    },
    /** Morale lost per day in the red, and how often the player is reminded. */
    redMorale: 0.3,
    redReminderDays: 30,
  },
  moves: {
    /** Proposed only with money for the price × this (a cushion: never the last euro). */
    moneyFactor: 1.4,
    /** Games released (own) after which a stage is clearly outgrown, even with room left. */
    successGames: { room: 5, studio: 12, hq: 24, campus: 999 },
    /** «Later» asks again after this many days. */
    postponeDays: 45,
    /** D-141: own games released before each building can be rented (the first move: the «expansion» milestone). */
    minGames: { studio: 0, hq: 8, campus: 18 } as Record<string, number>, // M6: a slower climb (was 6 / 15)
    /** D-141: days to settle in before the next move (no chain of moves). */
    cooldownDays: 60,
  },
  team: {
    /** B8 (D-211): applicants with management at this level or more sometimes come in a suit (no extra draws). */
    suitManagement: 4,
    /** B8 (D-211): chance that an applicant is one of the hand-made characters still to appear. */
    customChance: 0.25,
    candidatesPerRefresh: 3,
    refreshDays: 14,
    candidateDays: [14, 24] as [number, number],
    /** Weekly salary = base + perLevel · (average of tech and design − 3), ±10 %. D-221: were 320 and 140. */
    salaryBase: 290,
    salaryPerLevel: 125,
    /** Coordination: each person works at 1 / (1 + coordination · (team − 1)). */
    coordination: 0.15,
    /**
     * 0.36.0 (D-104): a game only has room for so many hands. Beyond this many
     * people, each extra one adds only `crowdShare` of what they would (small and
     * medium games; large games have room for everyone).
     */
    crowdCap: { mini: 2, small: 3, medium: 6 } as Partial<Record<string, number>>,
    crowdShare: 0.3,
    severanceWeeks: 2,
    fireMorale: 12,
    fireReputation: 2,
    hireMorale: 70,
    traits: {
      perfectionist: { speed: 0.9, bugs: 0.65 },
      night_owl: { crunchSpeed: 1.2, drain: 1.25 },
      sociable: { speed: 0.95, teamMorale: 7 },
      curious: { speed: 0.93, xp: 1.6 },
    },
  },

  /**
   * M7 (0.42.0): people management, light. Pay against what someone is worth moves
   * their mood slowly; they ask for raises and promotions; unhappy people warn first
   * and may leave; bonuses, promotions and team meetings are the tools.
   */
  hr: {
    /** Salary slider range, as a share of what they are worth. */
    salaryMin: 0.6,
    salaryMax: 2,
    /** Days between two salary changes for the same person. */
    salaryEveryDays: 7,
    /** Morale target shift per unit of (pay − 1), beyond a ±deadZone, capped. */
    payMorale: 40,
    payDeadZone: 0.05,
    payMoraleCap: 12,
    /** One-off morale on a change: per share cut / per share raised (capped). */
    cutMorale: 60,
    raiseMorale: 30,
    raiseMoraleCap: 10,
    /** Raise requests: worth this much more than they earn, after this many days in, at most every askEveryDays. */
    askGap: 0.08,
    askAfterDays: 60,
    askEveryDays: 120,
    askDays: 14,
    /** Promotion requests: eligible this long without one. */
    promoAskDays: 90,
    acceptMorale: 6,
    rejectMorale: 10,
    ignoreMorale: 6,
    snubDays: 60,
    snubTarget: 8,
    negotiateOk: 0.95,
    negotiateGood: 2,
    negotiateBad: 3,
    /** Bonuses, in weeks of salary: morale per week given (capped), half again within bonusRepeatDays. */
    bonusWeeks: [0.5, 1, 2] as readonly number[],
    bonusMorale: 6,
    bonusMoraleCap: 14,
    bonusRepeatDays: 90,
    bonusEveryDays: 30,
    /** Promotions: salary rise and morale; no thought of leaving for a while. */
    promoRaise: { senior: 0.12, lead: 0.15 } as Record<string, number>,
    promoMorale: 10,
    promoSafeDays: 180,
    leadManagement: 4,
    /** Leaving: unhappy (morale below quitMorale, or paid below quitPay of what is fair) warns, then may go. */
    quitMorale: 30,
    quitPay: 0.85,
    /** B2 (D-205): four weeks' warning, then a one-in-four chance each payday (was 14 days and 0.4). */
    quitWarnDays: 28,
    quitChance: 0.25,
    /** Underpaid people already have offers: after the warning they go sooner (otherwise paying little wins). X6 (D-239): was 0.8. */
    quitChancePay: 0.5,
    /** B2 (D-205): a raise that comes on its own (no request to answer): a little joy. */
    autoRaiseMorale: 3,
    /**
     * X6 (D-239): less demanding people. What they feel they are worth follows what is fair slowly
     * (this share of the gap each week: a jump in worth is felt over two or three months, never at once).
     */
    expectWeekly: 0.06,
    /** The studio pays on its own: a yearly review on each work anniversary, and a catch-up only if someone feels clearly behind (below this). */
    catchUp: 0.9,
    /** Days between two automatic changes for the same person (a catch-up never comes right after another change). */
    autoEveryDays: 90,
    /** Yearly review: a little more for loyalty (per year, capped) and for a good year (a game of theirs scoring this much). */
    tenureDeal: 0.01,
    tenureDealMax: 0.03,
    meritDeal: 0.01,
    meritScore: 7.5,
    /** With less than this many weeks of payroll in the bank, reviews wait (people understand for a while). */
    tightWeeks: 6,
    /** Something wrong for them: felt pay below payLow or morale below moodLow; cleared above payOk / moodOk. */
    payLow: 0.88,
    payOk: 0.92,
    moodLow: 32,
    moodOk: 38,
    /** How long before it is a need (a discreet notice) and before it is urgent (they think of leaving, four weeks' warning). */
    needDays: 14,
    urgentDays: 42,
    /** A promotion request stays open: after this many days, a single reminder and a small weight until it is answered. */
    promoPatienceDays: 60,
    promoWaitTarget: 4,
    /** After a «no» (or a promotion), the next request comes no sooner than this. */
    promoAgainDays: 365,
    resignMorale: 4,
    /** People talk: a studio people leave is less attractive (firing costs 2). */
    resignReputation: 1,
    /** Team meetings: one every meetingEveryDays. */
    meetingEveryDays: 30,
    lunchCost: 35,
    lunchMorale: 7,
    oneOnOneLow: 50,
    oneOnOneLowMorale: 10,
    oneOnOneMorale: 3,
    oneOnOneEnergy: 8,
    retroDays: 60,
    retroXp: 60,
    retroGoodMorale: 4,
    /** Per-person history kept. */
    logMax: 24,
  },

  /** Roles (AW.E.2): specialists are faster at their part; the game still needs the right mix. */
  roles: {
    specialistSpeed: 1.12,
    /** A tester during production still builds this share of their hours; the rest finds and fixes bugs. */
    testerBuild: 0.5,
    /** While a tester reviews, the builders' new bugs are multiplied by this. */
    reviewBugs: 0.5,
    /** While a tester reviews code, the team leaves less technical debt (F3.4). */
    reviewDebt: 0.5,
    /** Quality penalty per unit of imbalance between the work mix and the project focus (beyond the tolerance). */
    mixTolerance: 0.15,
    mixPenalty: 2.5,
    /** Below this much built work the mix is not judged yet. */
    mixMinWork: 60,
  },

  /** Daily routines (AW.B): short, purposeful breaks. Hours are 0..7 of the working day. */
  routines: {
    drinkHour: 3,
    chatHour: 5,
    /** Drink break when energy is below this and there is a drink source. */
    drinkBelow: 55,
    /** Rest break on a sofa/armchair when energy is below this. */
    restBelow: 30,
    restGain: 4,
    /** Chat when someone sociable is around, or when both feel low. */
    chatMoraleBelow: 55,
    chatMorale: 3,
    sociableChatMorale: 5,
  },

  /** Dynamic events (LS.7). */
  events: {
    /** Minimum days between two dynamic events. */
    minGapDays: 14,
    maxPerProject: 2,
    /** 0.37.0 (audit): with this many games out, a small game gets at most `smallVeteranMax` events. */
    veteranGames: 5,
    smallVeteranMax: 1,
    rivalCompetition: 0.5,
    criticalBugMinHidden: 2,
    savedIdeaBonus: 0.4,
    /** Score penalty when a buggy game had a public preview. */
    previewBugPenalty: 0.6,
    previewBugThreshold: 5,
  },

  /** Kinds of project (D.4 / D-060). */
  ambition: {
    ambitiousFeatures: 2,
    indieFocusTolerance: 0.1,
    indieFit: 0.5,
    indieSignatureFit: 0.8,
    indieSpark: 0.25,
    ambitiousHype: 0.5,
    coordinationPerFeature: 0.03,
    maxCoordination: 0.15,
    phenomenonAt: 8,
    phenomenonSales: 1.35,
    /** 0.34.0 (D-098): expectations follow the studio's last games (average ± margin). */
    expectationGames: 3,
    expectationMargin: 0.5,
    letdownBelow: 7,
    letdownSales: 0.75,
    verdictDays: 42,
    /** Clients: trust −10…10. */
    clientOnTime: 3,
    clientEarly: 4,
    clientLatePer3Days: 3,
    clientCancel: 6,
    clientPayPerTrust: 0.015,
    clientMaxPay: 0.15,
    clientAwayBelow: -3,
    clientWeeklyHeal: 0.5,
    loyalJobs: 3,
    loyalChance: 0.5,
  },

  /** Track record (F3.8 / D-059): −10…10 per aspect, recent facts weigh more, slow drift to neutral. */
  fame: {
    weight: 0.35,
    weeklyKeep: 0.985,
    greatAt: 5,
    goodAt: 1.5,
    qualityPivot: 6,
    qualityPerPoint: 3,
    qualityPerBug: 0.4,
    onTime: 4,
    perLateWeek: 2,
    maxLate: 8,
    newTopic: 4,
    perFeature: 2,
    maxFeatures: 6,
    prototype: 2,
    sameAgain: 1.5,
    contractOnTime: 3,
    contractEarly: 5,
    contractLate: 2,
    cancel: 6,
    patchNow: 3,
    patchLater: 3,
    ignoreBug: 6,
    bugTolerance: 0.15,
    trustHype: 0.4,
    innovationHype: 0.3,
    minHype: 0.4,
    clientPay: 0.08,
    clientSlack: 0.1,
  },

  /** Technical debt (F3.4 / D-057): 0…100 per project; part is inherited by the next game. */
  debt: {
    max: 100,
    perTechPoint: 0.1,
    pace: { relaxed: 0.5, normal: 1, crunch: 2 } as Record<string, number>,
    skillEffect: 0.08,
    perfectionist: 0.7,
    harmonyEffect: 4,
    slowdownPerPoint: 0.004,
    maxSlowdown: 0.2,
    bugsPerPoint: 0.01,
    ceilingFree: 10,
    ceilingPerPoint: 0.015,
    maxCeiling: 0.6,
    patchedAt: 12,
    fragileAt: 35,
    refactorPointsPerDebt: 0.8,
    /** 0.45.0 (A5): a full refactor stops the team for real (the date moves); a quick patch stays cheap. */
    deepRefactorPointsPerDebt: 5,
    carryShare: 0.4,
    companyDecay: 0.5,
    maxCompany: 40,
    solidBaseSaving: 0.1,
    shortcutSaving: 0.12,
    shortcutDebt: 12,
    solidBaseWork: 0.04,
    solidBaseDebtCut: 8,
    reviewAt: 20,
  },

  /** Relationships (E.3 / D-056): bond −100…100 from real facts; moderate, capped effects. */
  relations: {
    workTogether: 0.4,
    /** Working side by side builds a bond only up to here (beyond, it takes chats and hits). */
    workCap: 20,
    /** Crunch strains every pair a little each day. */
    crunchStrain: 0.6,
    chat: 3,
    hitScore: 7,
    hitBond: 6,
    shipBond: 2,
    flopScore: 5,
    flopStrain: 4,
    flopUniteAbove: 30,
    flopUnite: 3,
    debateLose: 14,
    debateCompromise: 5,
    tensionFade: 0.3,
    friendsAbove: 45,
    respectHits: 2,
    respectBond: 10,
    goodTeamShared: 2,
    goodTeamBond: 15,
    tensionBelow: -15,
    rivalsBelow: -40,
    friendMorale: 0.15,
    tensionMorale: 0.15,
    rivalMorale: 0.25,
    moraleCap: 0.3,
    harmonyPerBond: 0.1,
    maxHarmony: 0.05,
    mentorAfterDays: 5,
    mentorMinSkill: 6.5,
    mentorGap: 2,
    menteeXp: 3,
    mentorXp: 1,
    graduateGap: 0.5,
    graduateBond: 10,
    /** Hour of the working day when a mentor goes to help (every other day). */
    mentorHour: 5,
  },

  /** Story events ("The Next Chapter"): see systems/storyEvents.ts. */
  storyEvents: {
    /** 0.27.0 (D-084): the Empires Expo. */
    expoKeynoteBase: 6000,
    expoKeynotePerPerson: 3000,
    expoKeynoteMax: 30000,
    expoKeynoteHype: 0.6,
    expoStand: 2500,
    expoStandHype: 0.35,
    /** A game shown at the Expo is remembered at launch: more sales in its first weeks. */
    expoLaunch: { keynote: 1.35, stand: 1.22 } as Record<string, number>,
    expoLaunchDays: 35,
    moraleBig: 8,
    moraleSmall: 2,
    ideaWork: 0.06,
    ideaBonus: [0.2, 0.45] as [number, number],
    changeWork: 0.3,
    changePay: 0.35,
    changeDays: 0.2,
    favourShare: 0.5,
    favourReputation: 3,
    fairBooth: 1500,
    fairTable: 300,
    fairBoothHype: 1.8,
    fairTableHype: 0.7,
    /** 0.45.0 (A5): players met at the small table join the community (a few, not a share: no snowball), a bit happier. */
    fairTableFans: 30,
    fairTableMood: 3,
    criticGood: 7,
    criticBad: 5.5,
    criticGoodSales: 1.35,
    criticBadSales: 0.75,
    interviewSales: 1.12,
    debateWork: 0.05,
    debateCleanBugs: 0.8,
    debateFastBugs: 1.2,
    courseCost: 900,
    courseXp: 330,
    booksCost: 150,
    booksXp: 120,
    /** 0.21.0: improve the office or invest in the project (share of cash, clamped). */
    investShare: 0.15,
    investMin: 2500,
    investMax: 8000,
    investMorale: 10,
    investEnergy: 15,
    /** An old game back in fashion: promotion cost, size of the comeback (share of a launch week, weeks). */
    revivalPromoCost: 1200,
    revivalWave: 0.45,
    revivalMinAge: 150,
  },

  /** Office atmosphere (LS.4): morale drifts towards base + fromAmbiance · ambianceLevel. */
  office: {
    moraleBase: 52,
    moraleFromAmbiance: 26,
    moraleDrift: 0.05,
    /**
     * X6 (D-239): below «content» mood sinks at half the speed it rises (a bad week is not a bad month: the slide
     * towards unhappy is slow). Above it, it drifts as usual (so a party does not keep everyone at 100 for good).
     */
    moraleDriftDown: 0.025,
    moraleSlowBelow: 65,
  },

  pace: {
    workMultiplier: { relaxed: 0.8, normal: 1.0, crunch: 1.45 } as Record<string, number>,
    bugMultiplier: { relaxed: 0.85, normal: 1.0, crunch: 1.5 } as Record<string, number>,
  },

  market: {
    /** Daily multiplicative decay of hype (audience attention fades during long silences). */
    hypeDecayPerDay: 0.985,
    /** Extra decay per day once the announced deadline has been missed. */
    lateHypeDecayPerDay: 0.97,
    /** Hype gained per unit of marketing money spent. */
    hypePerMarketingMoney: 0.002,
    /** Hype level at which marketing returns are halved (LS.1 review). */
    hypeSaturation: 4,
    /** Weeks a released product keeps selling in the MVP. */
    salesWeeks: 10,
    /**
     * Long tail after the launch weeks (LS.6): share of week-1 sales, weekly decay, stop below.
     * D-225: games sell for longer — the tail fades at 0.965 a week (was 0.93: half-life 19 weeks, was 10).
     * The launch is untouched (same first ten weeks, same early game); the average game now sells ~84 weeks
     * (was ~56) and the tail is ~28 % of its units (was 17 %): a studio has 12–23 % more money in year 5.
     * Measured with tools/sim-runner/salesLife.report.ts (docs/ECONOMIA.md, D-225).
     */
    tailShare: 0.05,
    tailDecay: 0.965,
    tailStopUnits: 3,
    weeklySalesDecay: 0.72,
    baseAudience: 2000,
    /** Bigger games reach more players and justify higher prices (D-030). */
    // 0.38.0 (D-116): large 2.6 → 3.0. A big game costs 2.4× the work of a medium one; with 2.6 it reached only 1.37×
    // the players and almost never paid off in five years (1 of 12 seeds). Now a real bet: it loses more often than it wins.
    sizeAudience: { mini: 0.45, small: 1, medium: 1.9, large: 3.0 } as Record<string, number>,
    sizePriceBonus: { mini: -1.5, small: 0, medium: 3, large: 6 } as Record<string, number>,
  },
  /** GT.6 (D-064): products after launch. See docs/PRODUCTS.md. */
  /** Creative identity (0.28.0, D-086): audience and direction. Measured with tools/sim-runner/identity.report.ts. */
  identity: {
    /**
     * D-231 (owner's note «más importancia a las elecciones»): each audience is a different market —
     * `price`: what they find a fair price (× the expected price); `tail`: how long they keep buying.
     * Families: many more buyers, who want it a bit cheaper and move on sooner. Demanding players: fewer, who pay more and stay.
     */
    audience: { all: { reach: 1, price: 1, tail: 1 }, family: { reach: 1.15, price: 0.88, tail: 0.8 }, core: { reach: 0.75, price: 1.3, tail: 1.3 } } as Record<string, { reach: number; price: number; tail: number }>,
    /** D-231: stronger trade-offs (were accessible −8 % work / −0.35 / ×1.04, deep +20 % / +0.25 / ×0.88, experimental ×0.8). */
    /** `bugs`: × the bug rate (a simpler game breaks less; deep systems break more) — a cost a big team's spare hours do not hide. */
    direction: {
      accessible: { work: -0.2, ceiling: -0.3, reach: 1.08, tail: 1, bugs: 0.85 },
      deep: { work: 0.25, ceiling: 0.4, reach: 0.88, tail: 1.2, bugs: 1.3 },
      experimental: { work: 0.08, ceiling: 0, reach: 0.92, tail: 1, bugs: 1.1 },
    } as Record<string, { work: number; ceiling: number; reach: number; tail: number; bugs: number }>,
    /** Experimental: the ceiling is a bet, drawn once per project (seeded); slightly negative on average (sales grow faster than the score, so variance alone already pays). */
    experimentalSpread: [-1.2, 1.4] as [number, number], // D-231: a real bet (was −1.0…+0.7; a slightly positive mean now, as it also costs bugs and players)
    familyComplexity: 0.15,
    familyComplexPenalty: 0.15,
    familyBugs: 4,
    familyBugPenalty: 0.3,
    /** D-140: score per point of how the chosen audience takes the topic (−1…+1). */
    topicAudience: 0.3,
    coreExcellent: 8,
    coreBonus: 0.5, // D-231 (was 0.25)
    coreMediocre: 7,
    corePenalty: 0.4,
    /** Pairs that clash or fit naturally (audience+direction); the rest are neutral. */
    pairs: { 'family+deep': -0.3, 'family+experimental': -0.2, 'core+accessible': -0.25, 'core+deep': 0.1, 'family+accessible': 0.05 } as Record<string, number>,
    cultAt: 7.5, // D-231 (was 8)
    cultTail: 1.8, // D-231 (was 1.4)
    /** The vision test moment: listening simplifies (lower ceiling, fewer bugs, a bit more reach); keeping the vision, the opposite. */
    listenCeiling: 0.15,
    listenBugs: 0.85,
    listenReach: 1.08,
    visionCeiling: 0.2,
    visionBugs: 1.12,
    /** 0.45.0 (A5): the testers did not get it — fewer players will (a team with slack absorbed the bugs, so the vision always won). */
    visionReach: 0.9,
  },

  /** Marketing and promises (0.27.0, D-083). */
  marketing: {
    announceHype: 0.15,
    promiseHype: 0.25,
    /** A great game nobody saw coming: word of mouth (unannounced, this score or more) sells more for a while. */
    surpriseAt: 7.8,
    surpriseSales: 1.2,
    surpriseDays: 28,
    campaignCost: { mini: [0, 1000, 3000], small: [0, 2000, 6000], medium: [0, 4000, 12000], large: [0, 0, 0] } as Record<string, readonly number[]>,
    /** A promised date makes the on-time / late effect on reliability count this much more. */
    dateFactor: 1.5,
    /** A "polished game" promise is kept with this score or more. */
    polishPromise: 7.5,
    keptTrust: 1.5,
    brokenTrust: 2.5,
    /** A big campaign for a game below this score oversold it: fewer sales for a few weeks. */
    oversoldBelow: 7,
    oversoldSales: 0.85,
    oversoldDays: 28,
  },

  /** Big productions (0.26.0, D-080). Measured with tools/sim-runner/economy20.report.ts (strategy L). */
  /** 0.36.0 (D-102): what the research tree's possibilities cost and do. */
  tree: {
    /**
     * D-230: research is done by the studio's lab, not by the team — it costs money, never anyone's time,
     * and runs while the team makes games. Work points the lab does a day (a tier-1 tool ~1–2 weeks,
     * tier 2 ~3–5 weeks, tier 3 ~2 months).
     */
    labPointsPerDay: 28,
    /**
     * G3 (D-234): the price of a tool now pays for the lab's whole work (before D-230 the team's own weeks were
     * the other half of the cost). One price, paid when the research starts; nobody's time.
     */
    labCostFactor: 1.6,
    /** D-151: an owned tool none of the last idleGames games used costs idleSeat a day per person (licences for nothing). */
    idleGames: 3,
    idleSeat: 30,
    /** "High" visuals on a medium game (shader lab): as a big production's. */
    showcaseCeiling: 0.5,
    showcaseWork: 0.5,
    /** Console and handheld players love a showcase look (their share of the launch). */
    showcaseConsole: 1.15,
    /** Its own soundtrack: money up front (by size), a little more polish, and fans who remember it. */
    soundtrackCost: { mini: 1500, small: 3000, medium: 9000, large: 25000 } as Record<string, number>,
    soundtrackCeiling: 0.15,
    soundtrackFans: 1.3,
    /** Games with smart AI or open worlds keep selling longer with a simulation engine. */
    livingWorldsTail: 1.1,
    /** 0.36.0 (D-103): a game that plays to the studio's specialty (ceiling; for quality, bug-rate factor). */
    specialtyCeiling: 0.12,
    specialtyBugs: 0.85,
    /** Chance an applicant is of the specialty's profile (instead of a uniform pick). */
    specialtyApplicant: 0.5,
  },
  big: {
    minTeam: 3,
    minBudget: 15000,
    maxDays: 210,
    hype: 0.8,
    /** Coordination per extra person (a big team needs planning); the founder's management softens it. */
    coordinationPerPerson: 0.025,
    maxCoordination: 0.2,
    visualsCeiling: 0.35,
    visualsWork: 0.15,
    qaCost: 6000,
    qaBugs: 0.75,
    campaignCost: [0, 10000, 35000] as readonly number[],
    /** What the public expects at each campaign level (the bigger the promise, the higher the bar). */
    expectation: [7, 7.4, 7.9] as readonly number[],
    phenomenonAt: 8.3,
    /** M6: a phenomenon must beat the studio's recent average by this much (a mature studio is expected to do well). */
    recordMargin: 0.1,
    phenomenonSales: 1.45,
    letdownSales: 0.7,
    verdictDays: 56,
  },

  /** 0.37.0 (D-108): the people behind each game (systems/crew.ts). */
  /** 0.37.0 (D-109): the indie label — funding small outside games (a bet with a real downside). */
  label: {
    unlockGames: 8, unlockRep: 55, mediumRep: 70,
    pitchEvery: 60, offers: 2, expireDays: 30, maxActive: 2, keepHistory: 12,
    askSmall: [25000, 55000] as [number, number], askMedium: [90000, 180000] as [number, number],
    veteranChance: 0.35, veteranAsk: 1.5, teamNames: 10,
    minDays: 90, maxDays: 160,
    expertGames: 2, readNoise: 0.4,
    scoreBase: 3.2, scoreSpan: 5.5, luck: 3.5, hitScore: 8.5, flopScore: 5, hitRep: 2,
    /** Share of the ask that comes back, by score (below each threshold). */
    returns: [{ below: 5, mult: 0.15 }, { below: 7, mult: 0.6 }, { below: 8.5, mult: 1.3 }],
    topReturn: 2.2,
    /** Veterans: potential = vetFloor + vetSpan × luck (fewer flops, but they ask more). */
    vetFloor: 0.25, vetSpan: 0.7,
  },
  /** 0.38.0 (D-112): games made to order for a client (systems/commissions.ts). Measured with careers.ts (CO). */
  commissions: {
    unlockGames: 3, unlockRep: 30, orbitRep: 60,
    firstDelay: 10, every: 45, maxOffers: 2, expireDays: 21, awayBelow: -3,
    /** The fee: this share of what a game of the studio of that size makes (deals.expectedRevenue), never below the floor. */
    feeShare: 0.45, feeFloor: { small: 14000, medium: 45000 } as Record<string, number>, payPerTrust: 0.03,
    upfrontShare: 0.35, bonusShare: 0.3,
    /** Production budget the client pays for, by size (× the client's factor). */
    budget: { small: 2500, medium: 9000 } as Record<string, number>,
    days: { small: [49, 70], medium: [84, 119] } as Record<string, [number, number]>, // within a project's limits (≤ 120)
    /** The bar: the client's own, or what the studio is known for (its last games) minus a margin, at most maxBar. */
    knownGames: 3, knownMargin: 0.4, maxBar: 8.8,
    latePerDay: 0.03, maxLateCut: 0.6, lateRepMax: 4, weakMargin: 1, weakRep: 3, hitScore: 8.5,
    clients: {
      pebble: { minSize: 'small', minScore: 6.5, pay: 0.9, budget: 1 },
      lumen: { minSize: 'small', minScore: 7, pay: 1, budget: 1.2 },
      orbit: { minSize: 'medium', minScore: 7.5, pay: 1.2, budget: 1.5 },
    } as Record<string, { minSize: 'small' | 'medium'; minScore: number; pay: number; budget: number }>,
    /** The client's saga: a sequel commissioned after a good game (pays more, expects a little more). */
    sequelAfter: 150, sequelScore: 7.5, sequelPay: 1.3, sequelBar: 0.3, sequelExpire: 45,
    /** Rights coming back: after two years, for a good game, at a share of what the client made with it. */
    rightsAfter: 730, rightsScore: 7, rightsShare: 0.35, rightsFloor: 10000, rightsExpire: 60,
  },
  /** 0.38.0 (D-113): taking games to other territories (systems/distribution.ts). Measured with careers.ts (DT/DS). */
  distribution: {
    unlockGames: 4, unlockRep: 40,
    maxOffers: 2, expireDays: 120, minScore: 6.5, afterWeeks: 3, minEstimate: 4000,
    /** Gross sales abroad ≈ home sales per week so far × these weeks × the territory's reach. */
    projectionWeeks: 12, lovedTopic: 1.5,
    /** How a territory takes the game (× sales there): steady where the genre is loved, a gamble elsewhere. */
    lovedReception: [0.8, 1.3] as [number, number], reception: [0.3, 1.5] as [number, number],
    territories: {
      nordia: { size: 0.2, loves: ['space-farm', 'city', 'mystery', 'robots', 'frozen-wild', 'castles', 'space-station', 'ghost-hotel'] },
      solmar: { size: 0.16, loves: ['kart', 'cooking', 'pirates', 'football', 'skate', 'island-life', 'jungle-ruins', 'pharaohs'] },
      coral: { size: 0.13, loves: ['cat-puzzle', 'cooking', 'robots', 'mystery', 'pet-cafe', 'wizard-school', 'cyber-city', 'one-button', 'dragons'] },
    } as Record<string, { size: number; loves: string[] }>,
    /** Distributors: their share of the sales there, the advance (× the studio's expected part) and how long. */
    partners: {
      atlas: { share: 0.45, advance: 0.5, weeks: 52 },
      mosaic: { share: 0.35, advance: 0.3, weeks: 40 },
      harbor: { share: 0.55, advance: 0.7, weeks: 60 },
    } as Record<string, { share: number; advance: number; weeks: number }>,
    /** The distributor drops the game after checkWeeks if its sales there are below expectOfAdvance × what it paid for. */
    checkWeeks: 8, expectShare: 0.3, expectOfAdvance: 0.5,
    /** Going alone: costs this share of the estimate (at least selfFloor) and reaches fewer players. */
    selfCost: 0.18, selfFloor: 3000, selfReach: 0.8, selfWeeks: 52,
    /** Adapting the game is the team's work (× a game of its size): less with a distributor (it translates). */
    partnerWork: 0.12, selfWork: 0.25,
  },
  /** 0.38.0 (D-115): rivals with an evolving strategy (systems/rivals.ts). */
  rivals: {
    hit: 8.5, flop: 5.5, keepLog: 6, newsGap: 180,
    focusGames: 5, focusScore: 7.5, focusChance: 0.25,
    moodDelta: 0.8,
    cautiousDays: 365,
    fadePeak: 7.5, fadeDrop: 1.2,
    strongholdDays: 730, rivalryChance: 0.25,
  },
  /** D-218 (R-021): buying a rival studio (systems/acquisitions.ts). Calibrated with tools/sim-runner/acquire.report.ts. */
  acquire: {
    /** From the fifth year. */
    minDay: 365 * 4,
    /** Worth of each kind of studio at prestige 6.5 in a young industry (euros). */
    base: { blockbuster: 4000000, safe: 2500000, innovator: 3000000, indie: 1200000 } as Record<string, number>,
    prestigeExp: 2, growth: 0.8,
    faded: 0.7, growing: 1.15, stalling: 0.9,
    /** Sells only to a studio with reputation ≥ its prestige × this. */
    fameFactor: 10,
    /** Each release pays price paid × yieldPerGame × ((score − yieldScore) / yieldSpan) ^ yieldExp. */
    yieldPerGame: 0.014, yieldScore: 6, yieldSpan: 2.5, yieldExp: 1.5,
    /** Running it: this share of the price a year. */
    upkeepYear: 0.05,
    /** Selling brings this share of its worth then, after holding it this long. */
    sellShare: 0.8, minHoldDays: 180,
  },
  /** 0.38.0 (D-118): late recognition of modest games (systems/afterlife.ts). */
  afterlife: {
    minScore: 6, maxScore: 8, sagaScore: 8, age: 730,
    chance: { dared: 0.25, saga: 0.5, revival: 0.4 } as Record<string, number>,
    weeks: 8, rep: 1,
  },
  /** 0.38.0 (D-117): the museum (systems/museum.ts). */
  museum: {
    hit: 8, flop: 4.5, million: 1000000, anniversaries: [1, 5, 10, 15, 20, 25] as readonly number[],
    crewKept: 8, slots: 8, visitChance: 0.06, nostalgiaMorale: 2,
    /** Display order (the first milestones first). */
    order: ['first_game', 'first_hit', 'first_award', 'first_saga', 'cult', 'first_super', 'big_flop', 'tech', 'first_commission', 'abroad', 'rights', 'million', 'first_console', 'anniversary'] as readonly string[],
  },
  /** 0.37.0 (D-110): small reactions from each person's own history (morale points). */
  reactions: { promotedMorale: 5, eagerMorale: 3, waryMorale: 2, pulledMorale: 4, shuffleMorale: 5, shuffleDays: 30, shuffleMoves: 3 },
  crew: { minShare: 0.05, prideAt: 8, stingBelow: 5, prideMorale: 6, stingMorale: 6, dreamSpeed: 1.1 },

  /**
   * 0.36.0 (D-107): the industry's eras — each one rewards something different
   * (a boost, never a cut: what worked before keeps working).
   */
  eras: { onlineYear: 8, worldsYear: 15, onlineMultiplayer: 1.2, onlineMultiplatform: 1.1, worldsLiving: 1.2, worldsLarge: 1.1 },

  /**
   * B5 (D-208): the minigame — the smallest size. Quick and cheap, but it reaches few players at a low price,
   * has room for one feature, scores lower on content and counts as half a game for the studio's milestones.
   */
  mini: { maxDays: 42, maxPrice: 9.99, milestoneWeight: 0.5 },
  /** 0.36.0 (D-105): superproductions (systems/superproduction.ts). Measured with careers.ts (strategy SP). */
  /** B6 (D-209): the guide's gift — the first piece bought while it teaches decorating is free, up to this price. */
  tutorial: { giftMax: 600 },
  superprod: {
    minTeam: 8,
    minBudget: 150000,
    maxBudget: 1500000,
    maxDays: 365,
    /** Work multiplier on a large game. */
    work: 3,
    /** Ceiling bought by the budget: base at the minimum, + perDecade for each ×10. */
    ceilingBase: 0.15,
    ceilingPerDecade: 0.5,
    hype: 2.5,
    /** A huge codebase: more bugs made. */
    bugs: 1.3,
    /** Audience multiplier (on a large game's) and the extra price players accept. */
    audience: 2.6,
    priceBonus: 8,
    /** Extra bar over a big production's expectation. */
    bar: 1,
    /** …or this much above the studio's last games' average. */
    recentGames: 5,
    aboveOwn: 0.6,
    phenomenonAt: 9.5,
    landmarkSales: 1.4,
    letdownSales: 0.6,
    verdictDays: 84,
    landmarkRep: 6,
    letdownRep: 10,
    crossroadsAt: 0.55,
    crossroads: { polishDays: 45, polishCeiling: 0.2, cutWork: 0.85, cutCeiling: 0.25, hypeCost: 80000, hype: 2, hypeBar: 0.3 },
  },

  /** Sequels and sagas (0.23.0, D-073). Measured with tools/sim-runner/careers.ts (strategy S). */
  sequels: {
    /** The original needs fans: at least this average score. */
    minScore: 6.5,
    /** Units sold by an original whose fans are all there (sales part of the fans). */
    fullFansUnits: 8000,
    /** Extra starting interest with all the fans waiting. */
    hype: 1.2,
    /** Work reused from the original (engine, world, characters). */
    // M6: 0.1 → 0.25. With slower milestones a sequel must save more work to stay a real option.
    reuse: 0.25,
    /** Reviewers compare with the original: below it, a letdown; this much above it, it surpasses it. */
    margin: 0.5,
    /** Letdown per point below the original (capped). */
    letdown: 0.6,
    letdownMax: 1,
    /** Surpassing the original. */
    surpass: 0.2,
    /** Extra reach in the launch weeks with all the fans. */
    audience: 0.15,
    /** From the third entry on, each one brings this share of the previous one's fans. */
    fatigue: 0.65,
  },

  products: {
    /** 0.28.0 (D-087): special editions — each once per game (collection: once per saga), paid, with real work. */
    /** 0.38.0 (D-119): each special edition of the last year multiplies the next one’s push by this (re-release fatigue; 0.75 measured too harsh, 0.85 chosen). */
    editionFatigue: 0.85,
    remasterMinScore: 7.5,
    remasterMinAge: 730,
    remasterShare: 0.55,
    remasterCost: 8000,
    remasterWave: 1.48, // B4 (D-207): was 1.3 — scaled as the shared wave share went 0.25 → 0.22 (same push as before)
    definitiveMinAge: 365,
    definitiveShare: 0.2,
    definitiveCost: 3000,
    definitiveWave: 0.68, // B4: idem (was 0.6)
    collectionMinEntries: 3,
    collectionShare: 0.3,
    collectionCost: 5000,
    collectionWave: 0.45, // B4: idem (was 0.4)
    /** A patch is a short job: ~1 week for a typical bug count with a solo founder. */
    patchBase: 20,
    patchPerBug: 3,
    patchReputation: 1,
    patchFame: 0.8, // B4 (D-207): was 0.6
    patchSales: 1.3, // B4 (D-207): was 1.15
    patchWeeks: 6, // B4 (D-207): was 4
    updateMinScore: 6.5,
    maxUpdates: 2,
    /** B4 (D-207): patches, DLC and ports only for games of the last year (older ones: re-releases of classics). */
    recentDays: 365,
    updateMaxAgeDays: 365,
    /** Work of an update: share of the original size, +growth per previous update. */
    updateShare: 0.2, // B4 (D-207): was 0.3 — a DLC takes a third less work (looking after games paid 11 % less than new games)
    updateGrowth: 0.5,
    /** An update is a small relaunch: weekly extra units = week-1 units × share × strength × decay^week. */
    updateWaveShare: 0.22, // B4 (D-207): was 0.25 — paired with a third less work (updateShare); a DLC stays under half of the launch (products.test). Measured: care.report.ts
    updateWaveDecay: 0.75,
    updateWeeks: 8,
    /** Each next update counts this much less. */
    updateDiminishing: 0.6,
    /** Tail weeks given back (the product feels fresh again). */
    updateRewind: 8,
    updateFame: 1.2, // B4 (D-207): was 0.8
    /** Later-life happenings: one per product, at most one every few weeks. */
    happeningGapDays: 21,
    happeningChance: 0.35,
    lateCriticAge: 90,
    lateCriticSales: 1.6,
    loyalAge: 28,
    loyalSales: 1.3,
    communityAge: 60,
    farewellUnits: 3000,
    abandonBugs: 8,
    abandonAge: 120,
    abandonFame: 0.8,
  },
} as const;

export type Pace = 'relaxed' | 'normal' | 'crunch';
export type Speed = (typeof SIM_CONFIG.speeds)[number];

/** Real milliseconds of one tick at 1x. */
export function msPerTickAt1x(): number {
  return (SIM_CONFIG.realSecondsPerDayAt1x * 1000) / SIM_CONFIG.ticksPerDay;
}
