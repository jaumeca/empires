import type { RngStreams } from '../core/rng';
import type { Pace } from '../config';

/**
 * Reference to player-facing text. The simulation never stores sentences, only
 * translation keys + parameters; the UI translates them (src/i18n).
 */
export interface TextRef {
  key: string;
  params?: Record<string, string | number>;
}

/** Visual appearance of an Empirian. Indices refer to catalogs in content/appearance. */
export interface Appearance {
  skin: number;
  hairStyle: number;
  hairColor: number;
  top: number;
  topColor: number;
  pantsColor: number;
  accessory: number; // 0 = none (1, 4 and 5 are legacy glasses/beard: see normalizeLooks)
  /** Prerelease 1 (D-130). Optional so older saves load unchanged; absent = 0. */
  beard?: number; // 0 = none
  beardColor?: number; // 0 = same as the hair, i = hair color i-1
  brows?: number;
  glasses?: number; // 0 = none
}

export type Activity =
  | 'idle'
  | 'coding'
  | 'designing'
  | 'testing'
  | 'thinking'
  | 'raising_hand'
  | 'celebrating'
  | 'resting'
  /** Short breaks (AW.B). */
  | 'drinking'
  | 'lounging'
  | 'chatting';

export type SkillId = 'tech' | 'design' | 'creativity' | 'management';

export interface Empirian {
  id: string;
  name: string;
  /** Optional nickname chosen by the player (AW.C). */
  nickname?: string;
  appearance: Appearance;
  /** Current levels (1-10, fractional). Derived from baseSkills + xp (systems/progression.ts). */
  skills: Record<SkillId, number>;
  /** Starting levels (future: founder origins). */
  baseSkills: Record<SkillId, number>;
  /** Experience earned by doing each kind of activity. */
  xp: Record<SkillId, number>;
  /** Experience per game topic (specialization). */
  topicXp: Record<string, number>;
  energy: number; // 0-100
  morale: number; // 0-100
  activity: Activity;
  /** Employees only (GT.1): weekly salary, personality trait and hiring day. The founder has none. */
  salary?: number;
  trait?: TraitId;
  hiredDay?: number;
  /** 0.24.0 (D-076): the topic they dream of making, and whether the studio made it. */
  dream?: string;
  dreamDone?: boolean;
  /** 0.37.0 (D-110): last career rank they noticed (a step up is celebrated once). */
  rankSeen?: 'newcomer' | 'junior' | 'senior' | 'veteran' | 'legend';
  /** 0.37.0 (D-110): days they were moved between teams (the last few). */
  teamMoves?: number[];
  /** 0.29.0 (D-089): on the second team (absent = main team). */
  team?: 'side';
  /** 0.28.0 (D-088): already proposed bringing their favourite game back. */
  favouriteProposed?: boolean;
  /** Short break in progress until this tick (AW.B routines). */
  breakUntil?: number;
  breakKind?: BreakKind;
  /** Day of the last break (at most one per day). */
  lastBreakDay?: number;
  /** Who they're chatting with during a chat break. */
  chatWith?: string;
  /** Assigned role (AW.E.2). Missing or 'auto' = they do what the project needs. */
  role?: Role;
  /** M7: people management (requests, warnings, last changes, title). Absent = nothing yet. */
  hr?: EmpirianHr;
  /** M7: their own history in the studio (last few entries). */
  log?: EmpirianLogEntry[];
  /** B8 (D-211): hired from the hand-made characters. */
  customId?: string;
}

export type JobTitle = 'senior' | 'lead';
export interface EmpirianHr {
  title?: JobTitle;
  /** Salary ÷ worth when they last agreed on it (hiring; the yearly review sets 1). */
  deal?: number;
  /** What they asked for and when (raise: the salary asked). */
  ask?: { kind: 'raise' | 'promotion'; day: number; amount?: number; title?: JobTitle };
  askedDay?: number;
  /** Since when they could be promoted to the next title (for promotion requests). */
  eligibleSince?: number;
  warnDay?: number;
  snubUntil?: number;
  safeUntil?: number;
  bonusDay?: number;
  salaryDay?: number;
  /** B2 (D-205): work anniversaries already reviewed (the yearly raise comes on the payday after). */
  reviewed?: number;
  /** X6 (D-239): what they feel they are worth — it follows what is fair slowly (weeks), so a jump is not felt at once. */
  expect?: number;
  /** X6 (D-239): something has been wrong for them since this day (pay or mood), and how far it has been told (2 need, 3 urgent). */
  concern?: { why: 'pay' | 'mood'; since: number; told?: 2 | 3 };
  /** X6 (D-239): their yearly review is waiting for the studio's money to recover (since this day). */
  reviewWait?: number;
  /** X6 (D-239): the one reminder of a promotion request still unanswered was given. */
  reminded?: boolean;
}
export interface EmpirianLogEntry { day: number; key: string; params?: Record<string, string | number> }

export type Role = 'auto' | 'design' | 'code' | 'test';

export type BreakKind = 'drink' | 'rest' | 'chat';

/** Professional relationship between two Empirians (E.3 / D-056). `a` < `b`. */
/** An idea for a future game (0.19.0, D-068). */
/** 0.33.0 (D-096): what the community asks for (one at a time, never mandatory). */
export interface CommunityRequest {
  kind: 'sequel' | 'topic' | 'quality';
  projectId?: string;
  topicId?: string;
  day: number;
  untilDay: number;
}

/** 0.33.0 (D-096): the studio's community of players (optional: older saves have none). */
export interface Community {
  members: number;
  /** 0..100; returns slowly to normal. */
  mood: number;
  request?: CommunityRequest;
  lastRequestDay?: number;
  /** Requests answered so far. */
  fulfilled?: number;
  /** Year of the last fan meetup. */
  meetupYear?: number;
  /** D-238: milestones of fans reached so far (community.fans.milestones; each celebrated once). */
  milestone?: number;
  /** D-238: fans gained in the last week that brought some, and that day (the HUD's «+N»). */
  lastGain?: number;
  lastGainDay?: number;
}

export interface Inspiration {
  id: string;
  day: number;
  kind: 'topic' | 'combo' | 'polish';
  source: 'sequel' | 'lesson' | 'chat' | 'curious' | 'community' | 'daydream' | 'expo' | 'favourite';
  topicId?: string;
  featureId?: string;
  /** Who had it (and with whom, for a chat). */
  by?: string;
  with?: string;
  /** The game it comes from (sequel, lesson, community). */
  project?: string;
}

export interface Relation {
  a: string;
  b: string;
  /** −100 (rivals) … 100 (close friends). Only facts change it. */
  bond: number;
  /** Working days spent together. */
  days: number;
  /** Launches shipped together, and how many were hits. */
  shared: number;
  hits: number;
  /** Day they met. */
  since: number;
  /** Who mentors whom right now, and in what. */
  mentor?: string;
  mentorSkill?: SkillId;
  /** This pair already had its mentoring. */
  mentorDone?: boolean;
}

/** Progression unlocks (D-062, docs/PROGRESSION.md). */
export type UnlockId = 'equipment' | 'planning' | 'newspaper' | 'contracts' | 'team' | 'studio' | 'expansion' | 'products' | 'bigproduction' | 'direction' | 'teams' | 'research' | 'platforms' | 'label' | 'commissions' | 'distribution' | 'superproduction';

/** D.4: indie (small, small team), ambitious (medium with features) or standard. */
export type ProjectProfile = 'indie' | 'ambitious' | 'standard' | 'blockbuster';

/** A client of contract work (D.4): trust −10…10 and jobs done. */
export interface ClientRelation { jobs: number; trust: number; /** 0.20.0: already recommended the studio to someone. */ referred?: boolean }

/** Track record (F3.8 / D-059): what players and clients remember, −10…10 each. */
export type FameAspect = 'quality' | 'reliability' | 'innovation';
export interface Fame {
  quality: number;
  reliability: number;
  innovation: number;
  /** How many times each milestone (e.g. "quality.great") was reached: memories can repeat after a recovery. */
  marks?: Record<string, number>;
}

export type RelationKind = 'friends' | 'good_team' | 'respect' | 'mentor' | 'tension' | 'rivals';

/** Personality traits (GT.1/GT.2). Each one helps in something and costs in something else. */
export type TraitId = 'perfectionist' | 'night_owl' | 'sociable' | 'curious';

/** A job applicant (GT.1). Generated by the seed; becomes an Empirian when hired. */
export interface Candidate {
  id: string;
  name: string;
  appearance: Appearance;
  baseSkills: Record<SkillId, number>;
  trait: TraitId;
  /** Weekly salary asked. */
  salary: number;
  expiresDay: number;
  /** B8 (D-211): one of the hand-made characters (src/content/customCharacters.ts). Optional: older saves load unchanged. */
  customId?: string;
}

/** Studio memories (ML.2): meaningful moments, derived from real facts. */
export type MemoryKind =
  | 'founded' | 'first_release' | 'first_hit' | 'first_flop' | 'hit' | 'record' | 'comeback'
  | 'first_hire' | 'hire' | 'farewell' | 'first_contract' | 'skill_master' | 'money' | 'decision' | 'first_decor' | 'achievement' | 'office_moved' | 'relation' | 'reputation' | 'unlock' | 'saga' | 'award' | 'anniversary' | 'legacy' | 'community';

export interface Memory {
  id: string;
  day: number;
  kind: MemoryKind;
  text: TextRef;
  tone: -1 | 0 | 1;
  empirianIds?: string[];
  projectId?: string;
  /** Dedupe id of the fact: a fact becomes a memory only once. */
  fact: string;
}

export interface Story {
  memories: Memory[];
  /** Achievement id → day it was earned (ML.3). */
  achievements: Record<string, number>;
  /** Ledger entries up to this tick were already scanned for big decisions. */
  scannedTick: number;
  /** Released projects already evaluated as (possibly) memorable. */
  seenReleases: string[];
  /** Prerelease 1 (D-135): lessons already mentioned by the team (id → confidence 1-3), and the release count last evaluated. */
  lessons?: Record<string, number>;
  lessonsAt?: number;
}

/** In-game tutorial progress (AW.A). Steps complete from real facts; `marks` record UI-only facts. */
export interface Tutorial {
  active: boolean;
  marks: string[];
  /** Counts when the tutorial (re)started: steps compare against them so a restart is meaningful. */
  base: { projects: number; released: number; decisions: number; purchases: number };
  finishedDay?: number;
  /** B6 (D-209): the item the guide gave away (its first purchase is free; absent until then). */
  gift?: string;
  /** B6 (D-209): milestone guides already shown (absent in older saves: filled with the ones already passed). */
  moments?: string[];
}

export interface Hiring {
  candidates: Candidate[];
  nextRefreshDay: number;
  hired: number;
  salariesPaid: number;
  /** B8 (D-211): hand-made characters already offered once (they never come back). Optional. */
  customSeen?: string[];
}

export type ProjectPhase = 'concept' | 'production' | 'polish' | 'released';
/** B5 (D-208): five sizes — mini, small, medium, large and (a large game with `big.super`) superproduction. */
export type ProjectSize = 'mini' | 'small' | 'medium' | 'large';

export interface DecisionOption {
  id: string;
  label: TextRef;
  /** Short, uncertain hints shown to the player (estimates, not exact values). */
  hints: TextRef[];
  disabledReason?: TextRef;
}

/** X3 (D-241): what the studio has lived of one kind of decision. */
export interface DecisionLore {
  /** Times this kind of decision was answered. */
  n: number;
  /** Times each option was chosen. */
  tried: Record<string, number>;
  /** The last answer: option, game (and its genre) and day. */
  last?: { option: string; projectId?: string; topicId?: string; day: number };
}

export interface PendingDecision {
  id: string;
  kind: 'big_idea' | 'deadline' | 'exhausted' | 'running_late' | 'polish_plan' | 'feature_trouble' | 'prototype_result' | 'streamer_preview' | 'rival_similar' | 'critical_bug' | 'unexpected_idea'
    | 'tech_shortcut' | 'debt_review' | 'scope_idea'
    | 'team_idea' | 'contract_change' | 'game_fair' | 'influential_review' | 'team_debate' | 'training_request' | 'office_or_project' | 'old_game_revival' | 'expo' | 'vision_test'
    | 'super_crossroads'
    | 'focus_split' | 'final_stretch'; // G4 (D-235)
  speakerId: string;
  text: TextRef;
  options: DecisionOption[];
  createdTick: number;
  /** 0.30.0 (D-090): the project this decision belongs to (absent = the main game, as before). */
  projectId?: string;
  /** Data the event needs to resolve (dynamic events, LS.7). */
  context?: Record<string, string | number>;
}

/** G6 (D-236): the kinds of activity (minigames) during development (systems/activities.ts). */
export type ActivityKind = 'brainstorm' | 'code' | 'playtest'
  | 'soundcheck' | 'level' | 'glitch' | 'pacing'; // X4 (D-242): match sounds, design a level, hunt glitches, order the levels
export interface ActivityCard { id: string; tag: string; text: TextRef }
/** G6 (D-236): an activity open to the player: its puzzle as plain data. */
export interface PendingActivity {
  id: string;
  kind: ActivityKind;
  projectId: string;
  /** Who leads it (the best at its skill). */
  hostId: string;
  offeredDay: number;
  /** Nobody joined by then: the team does it alone. */
  expiresDay: number;
  /** Ideas, code steps (to order) or tester reports. */
  cards: ActivityCard[];
  /** Code lines (some with a bug). */
  lines?: ActivityCard[];
  /** How much each card is worth for this game (hidden from the player; aligned with cards). */
  values: number[];
  /** How many to pick. */
  pick: number;
  /** X4 (D-242): a board (level: 'S' start, 'G' goal, 'R' rock, 'J' gem, '.' free; glitch: an icon, «icon|glitch» when wrong). */
  grid?: string[];
  /** X4: the board's width. */
  cols?: number;
  /** X4: the game's world (its look and texts: quest, race, space, cozy, spooky). */
  world?: string;
  /** X4: «later» — it opens again on this day (it never expires: nobody else does it). */
  snoozedUntil?: number;
  snoozes?: number;
  /** An expert on the team points at this card or line. */
  hint?: string;
  /** Set while it is scored. */
  picks?: string[];
}
export interface ActivityResult {
  id: string;
  kind: ActivityKind;
  projectId: string;
  day: number;
  /** 0–1. */
  score: number;
  by: 'player' | 'team';
  best: string[];
  picks: string[];
  order?: string[];
  effects: { quality?: number; bugs?: number; debt?: number; aspects?: string[]; work?: number };
}

export interface Review {
  outlet: string;
  score: number; // 1-10, one decimal
  quote: TextRef;
  /** D-139: what else this critic wrote (i18n keys): the aspect it noticed most, then maybe a nuance. */
  lines?: string[];
}

export interface ProjectResult {
  releasedDay: number;
  price: number;
  reviews: Review[];
  averageScore: number;
  weeklySales: number[]; // units per week so far
  totalUnits: number;
  revenue: number;
  /** Causal ledger ids explaining the score, most relevant first. */
  explanation: string[];
  /** Long-tail sales after the launch weeks (LS.6). */
  tailWeeks?: number;
  tailUnits?: number;
  /** True once sales have dried up. */
  salesEnded?: boolean;
  /** B4 (D-207): the day it last stopped selling (for its summary; missing in games that ended before 0.47). */
  endedDay?: number;
  /** Temporary sales multiplier (patches, scandals). */
  salesBoost?: { factor: number; untilDay: number };
  /** 0.33.0 (D-097): what the publisher kept of the sales (revenue is the studio's part). */
  publisherTake?: number;
  /** D-224: what it brought in its last week of sales (all sources), the week before, and the day that week was counted. */
  weekRevenue?: number;
  prevWeekRevenue?: number;
  weekDay?: number;
  /** G2 (D-233): what each closed week brought in, oldest first (the last few; the sales chart). Missing before 0.52. */
  revenueWeeks?: number[];
  /** 0.38.0 (D-113): sales abroad, per territory; one distribution offer per game. */
  territories?: Record<string, import('../systems/distribution').TerritoryRun>;
  /** 0.38.0 (D-118): recognised late — a modest launch that people came to love years later (day it happened). */
  lateFame?: number;
  /** 0.38.0 (D-118): it already had its one look at two years old. */
  lateLook?: boolean;
  distOffered?: boolean;
  /** 0.34.0 (D-099): units sold by later ports' launch weeks. */
  portUnits?: number;
  /** An influential critic already covered it (story event). */
  criticCovered?: boolean;
  /** GT.6: maintenance after launch (patches, content updates). */
  support?: { patches: number; updates: number; lastDay?: number; remastered?: number; definitive?: number; collection?: number };
  /** GT.6: a content update's wave of sales (a small relaunch that fades). */
  updateWave?: { startDay: number; strength: number };
  /**
   * 0.34.0 (D-099): the platforms it sells on (absent = PC only). `shares`: each
   * platform's effective audience (fit, boosts) — `launch` is their combined
   * reach at launch (week 1 already contains it); `net`: the studio's part of a
   * sale after the platforms' licences. `port`: a later version's launch weeks.
   */
  platforms?: { shares: Record<string, number>; launch: number; net: number; launchTitle?: string[]; cert?: string[]; port?: { startDay: number; platformId: string; share: number } };
  /** GT.6: the one later-life happening this product had (late critic, community…). */
  happening?: string;
  /** 0.21.0: it already came back into fashion once (event). */
  revived?: boolean;
  /** 0.19.0: years on sale already celebrated (anniversaries). */
  anniversaries?: number;
  /** D-238: how this game turns its players into fans (fixed at launch) and the fans it brought so far. */
  fanRate?: number;
  fans?: number;
}

/** GT.6: the studio's maintenance job on a released product (like a contract, one at a time). */
export interface SupportJob {
  projectId: string;
  kind: 'patch' | 'update' | 'remaster' | 'definitive' | 'collection' | 'port' | 'localize';
  /** 0.34.0 (D-099): the platform of a port. */
  platformId?: string;
  /** 0.38.0 (D-113): the territory a game is being adapted for. */
  territory?: string;
  work: number;
  done: number;
  startDay: number;
  causeId: string;
}

export interface Project {
  /** HW (D-189): the engine it is made with (absent = as before: the studio's own engine if it had one). */
  engine?: 'basic' | 'licensed' | 'own';
  id: string;
  name: string;
  topicId: string;
  size: ProjectSize;
  /** 0 = pure design, 1 = pure tech. */
  focus: number;
  pace: Pace;
  phase: ProjectPhase;
  startDay: number;
  /** Day the product was announced to be ready. Can be changed by the player. */
  deadlineDay: number;
  originalDeadlineDay: number;
  /** D-138: since when the game has no date — the player publishes it when they want (no more deadline questions). */
  openEndedSince?: number;
  budget: number;
  spent: number;
  /** Retail price chosen by the player. */
  price: number;
  requiredPoints: number;
  /** Production work done (design + tech). */
  workDone: { design: number; tech: number };
  /** Extra quality-earning polish work after production. */
  polishDone: number;
  testingDone: number;
  /** Additive modifiers to the quality ceiling, each tied to a ledger entry. */
  ceilingMods: { amount: number; causeId: string }[];
  bugRateMods: { factor: number; causeId: string }[];
  bugs: { hidden: number; known: number; fixed: number };
  hype: number;
  /** Fraction of polish-phase work devoted to testing/fixing (0-1). */
  testFocus: number;
  decisionsTaken: string[];
  /** Chosen features (AW.D.1) and what happened to their hidden risks. */
  features?: string[];
  featureTrouble?: string[];
  featureResolved?: string[];
  featureDropped?: string[];
  featureIgnored?: string[];
  /** Prototype (AW.D.2): planned, finished, and whether it validated the idea. */
  prototype?: boolean;
  prototypeDone?: boolean;
  prototypeValidated?: boolean;
  bigIdeaOffered: boolean;
  /** Contextual moments already offered in this project (systems/moments.ts). */
  momentsOffered?: string[];
  lastMomentDay?: number;
  /** The team is taking days off until this day (no work, extra recovery). */
  restUntilDay?: number;
  /** Dynamic events already seen in this project (LS.7). */
  previewGiven?: string;
  eventsSeen?: number;
  /** What kind of project it is (D.4): fixed at the start from the plan. */
  profile?: ProjectProfile;
  /** Technical debt of this project's code, 0…100 (F3.4), and what caused it. */
  debt?: number;
  debtCauses?: string[];
  /** Story events already raised for this project (each one at most once). */
  storyEvents?: string[];
  rivalAnnounced?: boolean;
  ideaOffered?: boolean;
  bugReported?: boolean;
  /** 0.19.0: its launch already inspired an idea (lesson or sequel). */
  inspired?: boolean;
  /** 0.23.0 (D-073): the game this one is a sequel of, and the share of its fans waiting (0..1, fixed at the start). */
  sequelOf?: string;
  /** 0.33.0 (D-097): a publisher's deal: its share of this game's sales, and the advance it paid. */
  deal?: { publisherId: string; share: number; advance: number; dueDay?: number; exclusiveDays?: number; lateWeeks?: number };
  /** 0.34.0 (D-099): the platforms it is made for (absent = PC only); `exclusive` until that day. */
  platforms?: string[];
  /** G4 (D-235): the trade-offs asked while it was made (ids from systems/tradeoffs.ts), so the next games ask others. */
  tradeoffs?: string[];
  /** G6 (D-236): the activities done while it was made, and the day of the last one. */
  activities?: ActivityKind[];
  lastActivityDay?: number;
  /** G4 (D-235): the day the last trade-off was asked (they keep their own spacing). */
  lastTradeoffDay?: number;
  /** G4 (D-235): how the team's choices moved what the critics notice (graphics, gameplay, story, content, sound, innovation). */
  aspectMods?: Partial<Record<'graphics' | 'gameplay' | 'story' | 'content' | 'sound' | 'innovation', number>>;
  exclusiveUntil?: number;
  exclusivePaid?: number;
  sequelFans?: number;
  /** 0.26.0 (D-080): a big production's plan (large games only). campaign: 0 none, 1 modest, 2 big. */
  big?: {
    visuals: 'standard' | 'high' | 'showcase'; qa: boolean; campaign: 0 | 1 | 2;
    /** 0.36.0 (D-105): a superproduction; its crossroads already offered; how much its promises raised the bar. */
    super?: boolean; crossroads?: boolean; barMod?: number;
  };
  /** 0.36.0 (D-102): the look of a medium game (a shader lab; a lighting engine for "showcase"). Large games use big.visuals. */
  visuals?: 'high' | 'showcase';
  /** 0.37.0 (D-108): who made it — working hours per Empirian (compacted at release). */
  crew?: Record<string, number>;
  /** 0.38.0 (D-112): made to order for a client (who owns it unless the rights were bought back). */
  commission?: import('../systems/commissions').CommissionTerms;
  /** 0.36.0 (D-102): its own soundtrack (a sound studio). */
  soundtrack?: boolean;
  /** 0.27.0 (D-083): announced (once), with a promise and a campaign level. */
  /** 0.28.0 (D-086): creative identity (absent = everyone, no particular direction). */
  audience?: 'all' | 'family' | 'core';
  direction?: 'accessible' | 'deep' | 'experimental';
  /** 0.28.0: the team listened to the testers (vision test moment). 0.45.0: false = kept the vision (less reach). */
  listened?: boolean;
  /** 0.27.0 (D-084): shown at the Empires Expo. */
  expoShown?: 'keynote' | 'stand';
  announced?: { day: number; promise: 'none' | 'date' | 'polish' | 'features'; campaign: number };
  /** Set once its routine history has been archived (systems/history.ts). */
  historyCompacted?: boolean;
  result?: ProjectResult;
}

export interface LedgerEntry {
  id: string;
  tick: number;
  day: number;
  kind: string;
  text: TextRef;
  causes: string[];
  /** Sign of the effect on product outcome: +1 good, -1 bad, 0 neutral. */
  tone: -1 | 0 | 1;
  projectId?: string;
}

export type NewsKind =
  | 'trend_rising' | 'trend_peak' | 'trend_over' | 'competitor_release' | 'economy_up' | 'economy_down'
  | 'tool_tech' | 'tool_design' | 'revival'
  // 0.24.0: the industry (D-074/D-075).
  | 'rival_hit' | 'rival_flop' | 'rival_saga_tired' | 'rival_surprise' | 'award_won' | 'award_nominee' | 'award_rival'
  // 0.34.0 (D-099): platforms and their generations.
  | 'platform_announced' | 'platform_launched' | 'platform_fading' | 'platform_retired'
  // 0.36.0 (D-103): what the studio has become known for.
  | 'studio_specialty' | 'studio_genre' | 'super_announced' | 'super_landmark' | 'super_letdown' | 'super_solid' | 'era_online' | 'era_worlds'
  // 0.37.0 (D-109): the indie label.
  | 'indie_pitch' | 'indie_hit' | 'indie_ok' | 'indie_flop'
  | 'commission_hit' | 'late_fame'
  | 'rival_rivalry' | 'rival_reference' | 'rival_focus' | 'rival_growing' | 'rival_stalling' | 'rival_shift' | 'rival_fading'
  // HW (D-183 to D-190): technology, engines and the hardware industry.
  | 'tech_generation' | 'studio_stage' | 'console_announced' | 'console_launched' | 'console_hit' | 'console_flop' | 'console_retired'
  | 'console_leader' | 'maker_enters' | 'maker_exits' | 'engine_licensed' | 'engine_version' | 'rival_tech'
  // D-218: buying rival studios.
  | 'rival_acquired' | 'rival_sold' | 'sub_release';

/** 0.24.0 (D-074): a rival's released game (title from word pools; n = saga entry). */
export interface RivalGame { day: number; topicId: string; score: number; a: number; b: number; n: number }
export interface RivalState {
  prestige: number; games: RivalGame[]; hits: number; flops: number;
  /** 0.38.0 (D-115): its strategy, evolving with its results (systems/rivals.ts). */
  focus?: string; reference?: string; mood?: 'growing' | 'steady' | 'stalling'; cautiousUntil?: number;
  rivalry?: string[]; pendingRivalry?: string; topicHits?: Record<string, number>; peak?: number; faded?: boolean;
  log?: { day: number; kind: import('../systems/rivals').RivalChange; topic?: string; score?: number }[];
  /** D-218: the player's studio owns it (systems/acquisitions.ts): when, what it paid, what it earned and cost to run. */
  owned?: RivalOwnership;
  /** D-218: earlier ownerships, sold. */
  formerlyOwned?: (RivalOwnership & { sold: number; value: number })[];
}
export interface RivalOwnership { day: number; price: number; earned: number; upkeep: number }

export interface NewsItem {
  id: string;
  day: number;
  kind: NewsKind;
  /** Parameters for the headline/consequence texts (`news.<kind>.title` / `.body`). */
  params: Record<string, string | number>;
  importance: 'major' | 'minor';
}

export interface Trend {
  id: string;
  topicId: string;
  startDay: number;
  peakDay: number;
  endDay: number;
  /** Extra demand at the peak (0.5 = +50 %). */
  strength: number;
  peakAnnounced: boolean;
  endAnnounced: boolean;
}

/** The world outside the studio (LS.5, Empires Daily). */
export interface World {
  trends: Trend[];
  /** Saturation per topic from competitors' releases (decays weekly). */
  competition: Record<string, number>;
  /** Sales multiplier from the general economy (~0.85–1.15). */
  economy: number;
  /** Temporary speed-up of one kind of work (tech news). */
  toolBoost: { kind: 'tech' | 'design'; factor: number; untilDay: number } | null;
  news: NewsItem[];
  nextTrendDay: number;
  lastReadNewsId: string | null;
  /** 0.38.0: the headlines' own counter (their ids never use the shared one). */
  newsSeq?: number;
  /** Products whose topic is having a revival, until the given day. */
  revivals: Record<string, number>;
  /** 0.34.0 (D-099): the life stage each platform's news already covered (1 announced … 4 retired). */
  platformNews?: Record<string, number>;
  /** 0.24.0: rival studios' track record, and the last year whose awards were given. */
  rivals?: Record<string, RivalState>;
  awardsYear?: number;
  /** 0.32.0 (block 13): the winners of each year's awards — the industry's history (last 25 years). */
  awardsHistory?: { year: number; cat: 'goty' | 'innovation' | 'indie'; who: string; game: string; projectId?: string }[];
  /** 0.27.0: the last year the studio was invited to the Empires Expo. */
  expoYear?: number;
  /** 0.36.0 (D-107): the industry era already announced. */
  era?: 'garage' | 'online' | 'worlds';
  /** HW (D-187): every console on (or off) the market — the established ones, the rivals' and the studio's — in launch order. */
  consoles?: ConsoleState[];
  /** HW (D-188): companies that make hardware (their cash, research and mood). */
  makers?: Record<string, MakerState>;
  /** HW (D-185): the technology generation already announced. */
  techGen?: number;
}

/** HW (D-186): what the player (or a rival) decides when designing a console. */
export interface ConsoleDesign {
  name: string;
  positioning: import('../../content/hardware').Positioning;
  style: import('../../content/hardware').ShellStyle;
  color: string;
  cpu: string; gpu: string; memory: string; storage: string; cooling: string;
  /** Parts of the previous generation: cheaper, less powerful. */
  oldParts?: boolean;
  media: import('../../content/hardware').Media;
  controller: import('../../content/hardware').Controller;
  rumble?: boolean;
  /** Shop price. */
  price: number;
  /** Share of each game sold on it that other studios pay (0.1–0.3). */
  royalty: number;
  firstRun: import('../../content/hardware').FirstRun;
  /** Launch marketing: 0 none, 1 campaign, 2 big campaign. */
  marketing: 0 | 1 | 2;
}

/** HW (D-187): a console on the market (or retired): its life in numbers. */
export interface ConsoleState {
  id: string;
  /** 'player', a maker id, or 'static' for the established consoles of content/platforms.ts. */
  owner: string;
  maker: string;
  name: string;
  handheld: boolean;
  gen: number;
  design?: ConsoleDesign;
  /** Measured at launch (systems/hardware.ts consoleStats). */
  power: number; unitCost: number; reliability: number;
  price: number; royalty: number;
  launchDay: number;
  /** Retired (no new games, no new units). */
  endDay?: number;
  successorOf?: string;
  /** Installed base (units sold), units in stock, units sold per week (last 26). */
  units: number; stock: number; weekly: number[];
  /** Money it made and cost (player and rivals): hardware margin, royalties, setup. */
  earned: number; spent: number;
  /** Games made for it by other studios (a running estimate) and by the studio. */
  thirdParty: number;
  /** Marketing push (decays weekly) and the share it had last week (0..1). */
  push: number; share: number;
  /** Why it is doing well or badly (strongest reason last week). */
  why?: string;
  /** The established consoles' audience multiplier from the competition (static only). */
  pressure?: number;
  /** After its first year: a hit or a flop (once). */
  verdict?: 'hit' | 'flop';
}

/** HW (D-188): a company in the hardware business. */
export interface MakerState {
  cash: number;
  /** The generation it can build (its research). */
  gen: number;
  /** Its consoles, oldest first. */
  consoles: string[];
  /** After a flop: cautious until this day (cheaper next time), or out of the business. */
  cautiousUntil?: number; out?: boolean;
  /** Its next console is being made (launch day) and what it will be. */
  nextDay?: number;
  next?: ConsoleDesign;
  log?: { day: number; kind: string; console?: string }[];
}

/** HW (D-186): the studio's console in development. */
export interface ConsoleProject {
  design: ConsoleDesign;
  startDay: number;
  /** Engineering work (points) done and needed: progress comes from the week's budget and the studio's research. */
  work: number; done: number;
  /** Weekly engineering cost while in development, and what has been spent. */
  weekly: number; spent: number;
  causeId: string;
}

/** HW: the studio's hardware business. */
export interface HardwareState {
  project?: ConsoleProject | null;
  /** Its consoles (ids in world.consoles), oldest first. */
  consoles: string[];
  /** A fund for other studios: third-party games come faster until this day. */
  devFundUntil?: number;
  seq: number;
}

/** HW (D-189): the studio's own engine. */
export interface EngineState {
  version: number;
  /** The technology generation it was built for. */
  gen: number;
  /** Graphics capacity from the studio's research when it was built (0..1.4). */
  gfx: number;
  builtDay: number;
  /** Rivals licensing it now, and what it brought in. */
  licensees?: string[];
  licenceEarned?: number;
}

export interface ContractOffer {
  id: string;
  clientId: string;
  kind: string;
  /** Share of technical work (0..1). */
  focus: number;
  /** Work points to deliver. */
  work: number;
  /** Days allowed from acceptance. */
  days: number;
  payment: number;
  expiresDay: number;
  /** 0.20.0: a loyal client recommended the studio to this one. */
  referredBy?: string;
}

export interface ActiveContract extends ContractOffer {
  startDay: number;
  dueDay: number;
  done: number;
  causeId: string;
  /** The client already asked for changes (story event). */
  renegotiated?: boolean;
}

/** External contracts (LS.8). */
export interface Contracts {
  offers: ContractOffer[];
  active: ActiveContract | null;
  nextRefreshDay: number;
  completed: number;
  /** Relationships with each client (D.4). Optional: older saves start with none. */
  clients?: Record<string, ClientRelation>;
}

export type Rot = 0 | 1 | 2 | 3;

/** A catalog item placed in the office (LS.2). Coordinates are grid cells. */
export interface PlacedItem {
  uid: string;
  defId: string;
  x: number;
  z: number;
  rot: Rot;
  /** Desks hold a computer and a chair (catalog ids). */
  mounts?: { computer?: string; chair?: string };
  /** Desk taken by an employee (GT.1). Unassigned desks: the founder uses the best one. */
  assignedTo?: string;
  /** Prerelease 1 (D-133): a desk made personal — small objects (DESK_DECOR ids, ≤ 2) and a mat colour. */
  personal?: { items: string[]; mat?: number };
  /** B6 (D-209): the guide's gift (sold for nothing: it was free). */
  gift?: boolean;
  /**
   * 0.43.0 (D-152): an object standing on a table — the table's uid and the slot of
   * its corner on the table's surface (half cells, in the table's own frame at rot 0).
   * Then `rot` turns it on the table (relative to the table) and x/z copy the table's.
   */
  on?: { host: string; sx: number; sz: number };
}

/** Prerelease 1 (D-133): one undoable office change — what each touched item was and became, and the money. */
export interface DecorStep {
  money: number;
  items: { uid: string; before?: PlacedItem; after?: PlacedItem; index?: number }[];
  storage?: { before?: { defId: string }[]; after?: { defId: string }[] };
  founderDesk?: { before?: string; after?: string };
}

export interface Office {
  w: number;
  d: number;
  items: PlacedItem[];
  /** Wall and floor finishes (AW.C.3). Missing = the original cream walls and oak floor. */
  style?: { wall: string; floor: string };
  /** Office size (AW.E.1). Missing = the starting room. 'campus' since Prerelease 1 (D-132). */
  size?: 'room' | 'studio' | 'hq' | 'campus';
  /** 0.21.0: renovations done (office-or-project decision), at most 2: lasting ambiance. */
  renovated?: number;
  /** 0.21.0: the last decoration change. Replaced by `history` in Prerelease 1 (ignored, removed on load). */
  lastChange?: DecorChange;
  /** Prerelease 1 (D-133): undo/redo while no game time has passed (decorating pauses the game). */
  history?: { tick: number; undo: DecorStep[]; redo: DecorStep[] };
  /** Prerelease 1 (D-133): the desk the founder chose (missing: the best desk nobody else uses). */
  founderDesk?: string;
  /** Prerelease 1: moves to a new building done so far. Missing = none. */
  moves?: number;
  /** D-141: the day of the last move (a pause before the next), and the stages already announced as possible. */
  lastMoveDay?: number;
  moveHinted?: string[];
  /** Prerelease 1 (D-132): a move the studio proposes, until answered. */
  moveOffer?: { to: 'studio' | 'hq' | 'campus'; day: number; reason: 'team' | 'success' };
  /** «Later»: no proposal before this day. */
  moveSnoozeUntil?: number;
  /** Stages the player said no to: never proposed again (still available by hand). */
  moveDeclined?: string[];
  /** Furniture stored on a move, to place again for free. */
  storage?: { defId: string }[];
  /** D-142: the last ready-made layout chosen (the furniture can be moved by hand afterwards). */
  layout?: 'zones' | 'open' | 'walls';
  /** 0.43.0 (D-153): the office pets (each at most once). They live in the office and move with it. */
  pets?: Pet[];
}

/**
 * 0.43.0 (D-153): a pet in the office. Where it is (cell) and what it was doing
 * are kept so it is found there again after loading; mood (joy) and energy are
 * 0–100. Its moves are chosen by systems/pets.ts `planPet` and walked by the renderer.
 */
export interface Pet {
  id: 'nico' | 'lucky' | 'bigotes' | 'garfield';
  x: number;
  z: number;
  act: 'wander' | 'explore' | 'visit' | 'play' | 'rest' | 'sleep' | 'stretch' | 'toy' | 'eat' | 'watch';
  joy: number;
  energy: number;
  adoptedDay: number;
  /** Times petted, and the last day it was. */
  petted?: number;
  lastPetDay?: number;
  /** Tick when it was last called by name (the renderer brings it over). */
  calledAt?: number;
  /**
   * 0.44.0 (D-155): how fond it is of each person (Empirian id → 0–100). It grows
   * slowly from time spent near them (visits, naps by their desk) and fades a little
   * every day; the highest, past a threshold, is its favourite. Never assigned.
   */
  bonds?: Record<string, number>;
  /** 0.44.0: times it used each kind of toy, bed or bowl (catalog id) — its favourites. */
  uses?: Record<string, number>;
  /** 0.44.0: treats given (one counts a day). */
  treats?: number;
  lastTreatDay?: number;
  /** 0.44.0: tick when someone asked it to play (the renderer takes it to a toy). */
  playAt?: number;
}

export type DecorChange =
  | { kind: 'buy'; tick: number; uid: string; paid: number }
  | { kind: 'move'; tick: number; uid: string; from: { x: number; z: number; rot: Rot } }
  | { kind: 'sell'; tick: number; item: PlacedItem; refund: number; index: number }
  | { kind: 'mount'; tick: number; deskUid: string; slot: 'computer' | 'chair'; old?: string; paid: number; refund: number };

export interface GameState {
  schemaVersion: number;
  seed: number;
  rng: RngStreams;
  tick: number;
  day: number;
  nextId: number;
  company: {
    name: string;
    money: number;
    reputation: number; // 0-100
    /** Ideas saved for later (ledger ids), used by the next projects. */
    savedIdeas?: string[];
    /** 0.19.0 (D-068): ideas from the team for the next games (at most 3), and when the last one came. */
    inspirations?: Inspiration[];
    /** 0.30.0 (D-091): the studio's own technology: tech id → level (0.5 partial, 1, 2). */
    tech?: Record<string, number>;
    /** 0.36.0 (D-103): the research branch the studio is known for (last announced). */
    specialty?: import('../../content/tech').TechBranch;
    /** EC (D-197): the genre family the studio is known for (already announced). */
    genreSpecialty?: string;
    /** 0.31.0 (D-092): the books by year and category (last 25 years). */
    books?: { year: number; in: Partial<Record<string, number>>; out: Partial<Record<string, number>> }[];
    /** 0.28.0: since when the natural next goal has been waiting (the HUD rotates after a while). */
    goalSince?: { id: string; day: number };
    /** 0.24.0 (D-075): Empires Awards won. */
    awards?: { year: number; cat: 'goty' | 'innovation' | 'indie'; projectId: string }[];
    lastIdeaDay?: number;
    /** M7: day of the last team meeting. */
    meetingDay?: number;
    /** D-137: the bank loan being paid back, when the next one may be asked for, and since when the studio is in the red. */
    loan?: import('../systems/funds').LegacyLoan;
    loanFreeDay?: number;
    /** M5 (0.42.0): loans being paid back (several at once; the old single loan moves here on load). */
    loans?: import('../systems/funds').Loan[];
    /** M5: the bank's memory: loans repaid, paydays the studio could not cover, last id. */
    credit?: { repaid: number; missed: number; next: number };
    /** M5: office costs of the days since the last payday (rent, upkeep, tools, living), paid weekly. */
    accrued?: { rent: number; upkeep: number; tools: number; living: number };
    /** M5: money that came in during the current week, and the last weeks (the bank looks at it). */
    weekIncome?: number;
    incomeWeeks?: number[];
    /** M5: the payday already warned about (once per week). */
    billWarned?: number;
    /** M3: computer models already announced as on sale (absent = none announced yet: set silently on load). */
    pcSeen?: string[];
    /** D-140: the newer topics already opened (and announced). */
    topicsOpened?: string[];
    redSince?: number;
    /** 0.21.0: money set aside for the next launch (marketing), from the office-or-project decision. */
    launchFund?: number;
    /** Technical debt left in the studio's code for the next game (F3.4). */
    techDebt?: number;
    /** A solid base built in a past project (ledger id): the next game needs less work. */
    solidBase?: string;
    /** Track record with players and clients (F3.8). Optional: older saves start neutral. */
    fame?: Fame;
    community?: Community;
    /** X3 (D-241): what the studio has lived of each kind of decision (systems/insight.ts). Optional: empty = never lived. */
    lore?: Record<string, DecisionLore>;
    /** 0.37.0 (D-109): the studio's indie label (pitches and funded games). */
    label?: import('../systems/label').LabelState;
    /** 0.38.0 (D-112): games made to order, rights, clients. */
    business?: import('../systems/commissions').BusinessState;
    /** 0.38.0 (D-113): offers to take games to other territories. */
    distribution?: { offers: import('../systems/distribution').DistributionOffer[] };
    /** 0.38.0 (D-117): the museum's pieces, each from a real milestone. */
    museum?: import('../systems/museum').MuseumPiece[];
    /** 0.38.0 (D-118): the year of the last late recognition (at most one a year). */
    lateFameYear?: number;
    /** HW (D-189): the studio's own engine (absent until it is researched). */
    engine?: EngineState;
    /** HW (D-184): the studio's stage already announced (1 small studio … 4 technology empire). */
    stage?: number;
  };
  founderId: string;
  empirians: Empirian[];
  projects: Project[];
  activeProjectId: string | null;
  /** 0.30.0 (D-091): a research project in progress (an activity like a contract). */
  research?: { techId: string; work: number; done: number; startDay: number; causeId: string } | null;
  /** HW (D-186): the studio's hardware business (absent until it has one). */
  hardware?: HardwareState;
  /** 0.30.0 (D-090): the second team's own game, made at the same time (absent/null = none). */
  secondProjectId?: string | null;
  pendingDecision: PendingDecision | null;
  /** G6 (D-236): an activity the team has started (an invitation: it does not stop the game; absent in older saves). */
  activity?: PendingActivity | null;
  /** G6 (D-236): how the last activity went (for its result screen). */
  lastActivity?: ActivityResult;
  ledger: LedgerEntry[];
  /** Trend multiplier per topic id (market drift). */
  topicTrends: Record<string, number>;
  /** Set until the founder has been customized. */
  setupComplete: boolean;
  office: Office;
  world: World;
  contracts: Contracts;
  /** Team growth (GT.1). */
  hiring: Hiring;
  /** Memories and achievements (ML.2, ML.3). */
  story: Story;
  /** Professional relationships (E.3). Optional: older saves start with none. */
  relations?: Relation[];
  /** Tutorial for new players (AW.A). */
  tutorial: Tutorial;
  /** Progression (D-062): what has been unlocked (announced) and when. */
  progress?: { seen: UnlockId[]; days?: Partial<Record<UnlockId, number>>; /** B5 (D-208): tools that open a possibility, already presented (absent in older saves). */ techs?: string[]; /** Tests/debug only (unlockAll): every computer model on sale. */ allPcs?: boolean };
  /** GT.6: maintenance job in progress (null = none). Optional: older saves have none. */
  support?: SupportJob | null;
  /** GT.6: pacing of the later-life happenings of products. */
  productsLog?: { lastDay: number };
  /** Deferred consequences (LS.7). */
  scheduled: ScheduledEffect[];
  /** Pacing of dynamic events. */
  eventLog: { lastDay: number | null; lastByKind: Record<string, number> };
}

export interface ScheduledEffect {
  id: string;
  day: number;
  causeId: string;
  effect:
    | { kind: 'reputation'; delta: number }
    | { kind: 'competition'; topic: string; amount: number; company: string }
    | { kind: 'fix_bugs'; projectId: string };
}
