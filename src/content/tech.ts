/**
 * The studio's own technology (0.30.0, D-091; tree since 0.36.0, D-102). Few,
 * concrete, each solving a real problem of the game (never a plain "+x %
 * productivity"). Researched by a team (the second one, next to a game; or
 * everyone), with money and work. The result is the studio's own tool: level 1
 * when it works, sometimes only partly (level ½ — it can be refined), level 2
 * after a second round.
 *
 * 0.36.0 (D-102): a small tree in eight branches. Tier 1 is cheap and is what
 * existed before (plus three new tools). Tier 2 is expensive, needs a tier-1
 * tool of its branch (and sometimes a bigger office) and **opens a possibility**
 * the studio did not have: a new genre, a showcase look, its own soundtrack,
 * its own engine, a porting kit, automated QA or superproductions. Where a
 * studio puts its research is what it becomes known for (systems/research.ts:
 * studioSpecialty).
 */
export type TechBranch = 'graphics' | 'ai' | 'design' | 'sound' | 'tools' | 'optimization' | 'production' | 'quality';
export const TECH_BRANCHES: readonly TechBranch[] = ['graphics', 'ai', 'design', 'sound', 'tools', 'optimization', 'production', 'quality'];

/** What a tier-2 tool makes possible (read by the systems that offer it). */
export type TechUnlock = 'topic_city' | 'topic_mystery' | 'visuals_medium' | 'visuals_showcase' | 'soundtrack' | 'own_engine' | 'porting_kit' | 'qa_automation' | 'superproduction' | 'support_pipeline';

export interface TechDef {
  id: string;
  branch: TechBranch;
  tier: 1 | 2;
  /** Work points (like a contract) and money up front. */
  work: number;
  cost: number;
  /** Daily upkeep once owned (keeping the tool alive). */
  upkeep: number;
  /** Tools that must be owned first (level ≥ 1). */
  requires?: readonly string[];
  /** The office the studio needs before it can research this. */
  office?: 'studio' | 'hq';
  /** What it does (read by the systems; the strength scales with the level). */
  effect: { featureRisk?: string[]; testing?: number; bigCoordination?: number; deepCeiling?: number; familyComplexity?: number; featureBugs?: number; prototypeCost?: number; integration?: number };
  /** A possibility it opens (from level 1; level 2 makes it stronger where it says so). */
  unlocks?: TechUnlock;
}

export const TECHS: readonly TechDef[] = [
  // --- Quality
  // Bugs are found earlier in testing.
  { id: 'test_suite', branch: 'quality', tier: 1, work: 260, cost: 8000, upkeep: 8, effect: { testing: 0.2 } },
  // 0.36.0: automated testing — console certification forgives more; patches take half the work.
  { id: 'qa_automation', branch: 'quality', tier: 2, work: 700, cost: 40000, upkeep: 30, requires: ['test_suite'], effect: { testing: 0.15 }, unlocks: 'qa_automation' },
  // --- Tools
  // Online play stops being the riskiest feature.
  { id: 'netcode', branch: 'tools', tier: 1, work: 320, cost: 10000, upkeep: 10, effect: { featureRisk: ['multiplayer', 'cross_platform'] } },
  // 0.36.0: a build pipeline — patches, updates and editions take less work.
  { id: 'build_pipeline', branch: 'tools', tier: 1, work: 300, cost: 12000, upkeep: 12, effect: {}, unlocks: 'support_pipeline' },
  // 0.36.0: the studio's own engine — every new game needs less work; ports are easier. Big and expensive to keep.
  { id: 'own_engine', branch: 'tools', tier: 2, work: 1400, cost: 120000, upkeep: 90, requires: ['build_pipeline', 'optimization'], office: 'studio', effect: {}, unlocks: 'own_engine' },
  // --- Optimisation
  // Complex features cause fewer bugs; prototypes are cheaper.
  { id: 'optimization', branch: 'optimization', tier: 1, work: 280, cost: 9000, upkeep: 8, effect: { featureBugs: 0.3, prototypeCost: 0.5, integration: 0.4 } },
  // 0.36.0: a porting kit — adapting a game to another platform takes half the work and certification costs less.
  { id: 'porting_kit', branch: 'optimization', tier: 2, work: 650, cost: 35000, upkeep: 25, requires: ['optimization'], effect: { integration: 0.2 }, unlocks: 'porting_kit' },
  // --- AI
  // Characters that think: the smart AI and open worlds are less of a gamble.
  { id: 'ai_toolkit', branch: 'ai', tier: 1, work: 360, cost: 12000, upkeep: 10, effect: { featureRisk: ['smart_ai', 'open_world'] } },
  // 0.36.0: a simulation engine — a new genre (city builders), and games with clever worlds keep selling longer.
  { id: 'simulation_engine', branch: 'ai', tier: 2, work: 900, cost: 55000, upkeep: 35, requires: ['ai_toolkit'], office: 'studio', effect: {}, unlocks: 'topic_city' },
  // --- Design
  // A narrative system: deep games go further; stories are less risky.
  { id: 'dialogue_system', branch: 'design', tier: 1, work: 300, cost: 9000, upkeep: 8, effect: { deepCeiling: 0.2, featureRisk: ['story'] } },
  // Accessibility: families forgive complexity; simpler controls for everyone.
  { id: 'accessibility', branch: 'design', tier: 1, work: 240, cost: 7000, upkeep: 6, effect: { familyComplexity: 0.5 } },
  // 0.36.0: a story engine — a new genre (mysteries) built on branching stories.
  { id: 'story_engine', branch: 'design', tier: 2, work: 800, cost: 45000, upkeep: 30, requires: ['dialogue_system'], office: 'studio', effect: { deepCeiling: 0.1 }, unlocks: 'topic_mystery' },
  // --- Graphics
  // 0.36.0: a shader lab — medium games can aim for better visuals too (a higher ceiling for more work).
  { id: 'shader_lab', branch: 'graphics', tier: 1, work: 320, cost: 14000, upkeep: 12, effect: {}, unlocks: 'visuals_medium' },
  // 0.36.0: a lighting engine — a "showcase" look: much higher ceiling, much more work; console players love it.
  { id: 'lighting_engine', branch: 'graphics', tier: 2, work: 1000, cost: 70000, upkeep: 45, requires: ['shader_lab'], office: 'studio', effect: {}, unlocks: 'visuals_showcase' },
  // --- Sound
  // 0.36.0: a sound studio — a game can have its own soundtrack (costs money; polish and fans).
  { id: 'sound_studio', branch: 'sound', tier: 1, work: 260, cost: 11000, upkeep: 10, effect: {}, unlocks: 'soundtrack' },
  // --- Production
  // Production tools: a big team coordinates better on big productions.
  { id: 'production_tools', branch: 'production', tier: 1, work: 400, cost: 15000, upkeep: 15, effect: { bigCoordination: 0.5 } },
  // 0.36.0: a superproduction pipeline — the studio can attempt a superproduction (systems/superproduction.ts).
  { id: 'superproduction', branch: 'production', tier: 2, work: 1200, cost: 90000, upkeep: 60, requires: ['production_tools'], office: 'hq', effect: { bigCoordination: 0.3 }, unlocks: 'superproduction' },
];

export function getTech(id: string): TechDef {
  const t = TECHS.find((x) => x.id === id);
  if (!t) throw new Error(`unknown tech ${id}`);
  return t;
}
