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
export type TechBranch = 'graphics' | 'ai' | 'design' | 'sound' | 'tools' | 'optimization' | 'production' | 'quality'
  | 'hardware' | 'platform' | 'peripherals' | 'business';
/** HW (D-183): the four technology branches of the hardware update (shown once the studio can reach them). */
export const HW_BRANCHES: readonly TechBranch[] = ['hardware', 'platform', 'peripherals', 'business'];
export const TECH_BRANCHES: readonly TechBranch[] = ['graphics', 'ai', 'design', 'sound', 'tools', 'optimization', 'production', 'quality', ...HW_BRANCHES];

/** What a tier-2 tool makes possible (read by the systems that offer it). */
export type TechUnlock = 'topic_city' | 'topic_mystery' | 'visuals_medium' | 'visuals_showcase' | 'soundtrack' | 'own_engine' | 'porting_kit' | 'qa_automation' | 'superproduction' | 'support_pipeline'
  // HW (D-183/D-184): engines, online, hardware, platforms, peripherals and business.
  | 'engine_3d' | 'engine_physics' | 'engine_nextgen' | 'procedural' | 'online_services'
  | 'hw_basic' | 'hw_memory' | 'hw_gpu_high' | 'hw_storage' | 'hw_cooling' | 'hw_handheld' | 'hw_efficiency' | 'hw_custom'
  | 'os' | 'console' | 'media_disc' | 'media_digital' | 'compat'
  | 'pad_ergonomic' | 'pad_rumble' | 'pad_motion' | 'pad_special'
  | 'mfg' | 'retail' | 'ecosystem' | 'engine_licensing' | 'tech_marketing';

export interface TechDef {
  id: string;
  branch: TechBranch;
  /** HW (D-183): tier 3 is the late game (hundreds of thousands, a campus, years of work). */
  tier: 1 | 2 | 3;
  /** Work points (like a contract) and money up front. */
  work: number;
  cost: number;
  /** Daily upkeep once owned (keeping the tool alive). */
  upkeep: number;
  /** Tools that must be owned first (level ≥ 1). */
  requires?: readonly string[];
  /** The office the studio needs before it can research this. */
  office?: 'studio' | 'hq' | 'campus';
  /** What it does (read by the systems; the strength scales with the level). */
  effect: { featureRisk?: string[]; testing?: number; bigCoordination?: number; deepCeiling?: number; familyComplexity?: number; featureBugs?: number; prototypeCost?: number; integration?: number;
    /** HW: these features take this much less work (procedural generation). */
    featureWork?: string[] };
  /** A possibility it opens (from level 1; level 2 makes it stronger where it says so). */
  unlocks?: TechUnlock;
  /** EC (D-197): experience the studio needs first (know-how area and level). */
  needsKnow?: { area: string; level: number };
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
  { id: 'lighting_engine', branch: 'graphics', tier: 2, work: 1000, cost: 70000, upkeep: 45, requires: ['shader_lab'], office: 'studio', effect: {}, unlocks: 'visuals_showcase', needsKnow: { area: 'graphics', level: 2 } },
  // --- Sound
  // 0.36.0: a sound studio — a game can have its own soundtrack (costs money; polish and fans).
  { id: 'sound_studio', branch: 'sound', tier: 1, work: 260, cost: 11000, upkeep: 10, effect: {}, unlocks: 'soundtrack' },
  // --- Production
  // Production tools: a big team coordinates better on big productions.
  { id: 'production_tools', branch: 'production', tier: 1, work: 400, cost: 15000, upkeep: 15, effect: { bigCoordination: 0.5 } },
  // 0.36.0: a superproduction pipeline — the studio can attempt a superproduction (systems/superproduction.ts).
  { id: 'superproduction', branch: 'production', tier: 2, work: 1200, cost: 90000, upkeep: 60, requires: ['production_tools'], office: 'hq', effect: { bigCoordination: 0.3 }, unlocks: 'superproduction', needsKnow: { area: 'production', level: 2 } },

  // ------------------------------------------------------------------ HW (D-183): the technology update
  // Engines: each one adds graphics capacity to the studio's own engine (systems/engine.ts) and opens something in games.
  { id: 'engine_3d', branch: 'graphics', tier: 2, work: 800, cost: 50000, upkeep: 25, requires: ['shader_lab'], office: 'studio', effect: { featureRisk: ['open_world'] }, unlocks: 'engine_3d', needsKnow: { area: 'graphics', level: 1 } },
  { id: 'physics_engine', branch: 'tools', tier: 2, work: 750, cost: 45000, upkeep: 25, requires: ['optimization'], office: 'studio', effect: { featureBugs: 0.15 }, unlocks: 'engine_physics' },
  { id: 'nextgen_engine', branch: 'graphics', tier: 3, work: 2200, cost: 320000, upkeep: 140, requires: ['lighting_engine', 'engine_3d', 'own_engine'], office: 'hq', effect: {}, unlocks: 'engine_nextgen' },
  // Game development: worlds generated by rules; online services.
  { id: 'procedural_gen', branch: 'ai', tier: 2, work: 800, cost: 50000, upkeep: 25, requires: ['ai_toolkit'], office: 'studio', effect: { featureWork: ['open_world', 'level_editor'] }, unlocks: 'procedural' },
  { id: 'online_services', branch: 'tools', tier: 2, work: 900, cost: 60000, upkeep: 40, requires: ['netcode'], office: 'studio', effect: {}, unlocks: 'online_services' },
  // C. Hardware: the parts a console is made of.
  { id: 'chip_design', branch: 'hardware', tier: 1, work: 500, cost: 34000, upkeep: 20, office: 'studio', effect: {}, unlocks: 'hw_basic' },
  { id: 'memory_systems', branch: 'hardware', tier: 1, work: 450, cost: 30000, upkeep: 15, requires: ['chip_design'], effect: {}, unlocks: 'hw_memory' },
  { id: 'storage_tech', branch: 'hardware', tier: 1, work: 400, cost: 26000, upkeep: 12, requires: ['chip_design'], effect: {}, unlocks: 'hw_storage' },
  { id: 'cooling_systems', branch: 'hardware', tier: 1, work: 380, cost: 24000, upkeep: 10, requires: ['chip_design'], effect: {}, unlocks: 'hw_cooling' },
  { id: 'graphics_hw', branch: 'hardware', tier: 2, work: 1100, cost: 110000, upkeep: 50, requires: ['chip_design'], office: 'hq', effect: {}, unlocks: 'hw_gpu_high' },
  { id: 'miniaturization', branch: 'hardware', tier: 2, work: 1000, cost: 90000, upkeep: 40, requires: ['memory_systems', 'cooling_systems'], office: 'hq', effect: {}, unlocks: 'hw_handheld' },
  { id: 'power_efficiency', branch: 'hardware', tier: 2, work: 900, cost: 80000, upkeep: 35, requires: ['cooling_systems'], office: 'hq', effect: {}, unlocks: 'hw_efficiency' },
  { id: 'custom_architecture', branch: 'hardware', tier: 3, work: 2400, cost: 450000, upkeep: 160, requires: ['graphics_hw', 'memory_systems'], office: 'campus', effect: {}, unlocks: 'hw_custom', needsKnow: { area: 'hardware', level: 3 } },
  // D. Platform: an operating system, the console itself, how games reach players.
  { id: 'system_os', branch: 'platform', tier: 1, work: 600, cost: 34000, upkeep: 20, requires: ['chip_design'], effect: {}, unlocks: 'os' },
  { id: 'console_architecture', branch: 'platform', tier: 2, work: 1400, cost: 150000, upkeep: 60, requires: ['chip_design', 'system_os'], office: 'hq', effect: {}, unlocks: 'console' },
  { id: 'disc_drive', branch: 'platform', tier: 2, work: 900, cost: 80000, upkeep: 30, requires: ['storage_tech'], office: 'hq', effect: {}, unlocks: 'media_disc' },
  { id: 'digital_store', branch: 'platform', tier: 2, work: 1000, cost: 90000, upkeep: 40, requires: ['online_services', 'storage_tech'], office: 'hq', effect: {}, unlocks: 'media_digital' },
  { id: 'backward_compat', branch: 'platform', tier: 2, work: 800, cost: 70000, upkeep: 25, requires: ['console_architecture'], office: 'hq', effect: {}, unlocks: 'compat' },
  // E. Peripherals: how players hold the game.
  { id: 'controller_design', branch: 'peripherals', tier: 1, work: 350, cost: 22000, upkeep: 8, office: 'studio', effect: {}, unlocks: 'pad_ergonomic' },
  { id: 'haptics', branch: 'peripherals', tier: 1, work: 380, cost: 26000, upkeep: 10, requires: ['controller_design'], effect: {}, unlocks: 'pad_rumble' },
  { id: 'motion_sensors', branch: 'peripherals', tier: 2, work: 950, cost: 85000, upkeep: 35, requires: ['haptics'], office: 'hq', effect: {}, unlocks: 'pad_motion', needsKnow: { area: 'hardware', level: 2 } },
  { id: 'special_controllers', branch: 'peripherals', tier: 2, work: 700, cost: 60000, upkeep: 25, requires: ['controller_design'], office: 'hq', effect: {}, unlocks: 'pad_special' },
  // F. Business: making, selling and licensing technology.
  { id: 'tech_marketing', branch: 'business', tier: 1, work: 350, cost: 22000, upkeep: 10, office: 'studio', effect: {}, unlocks: 'tech_marketing' },
  { id: 'manufacturing', branch: 'business', tier: 2, work: 900, cost: 100000, upkeep: 40, requires: ['chip_design'], office: 'hq', effect: {}, unlocks: 'mfg' },
  { id: 'distribution_network', branch: 'business', tier: 2, work: 800, cost: 90000, upkeep: 35, requires: ['manufacturing'], office: 'hq', effect: {}, unlocks: 'retail' },
  { id: 'dev_ecosystem', branch: 'business', tier: 2, work: 900, cost: 80000, upkeep: 30, requires: ['system_os'], office: 'hq', effect: {}, unlocks: 'ecosystem' },
  { id: 'engine_licensing', branch: 'business', tier: 2, work: 700, cost: 60000, upkeep: 20, requires: ['own_engine'], office: 'hq', effect: {}, unlocks: 'engine_licensing' },
];

export function getTech(id: string): TechDef {
  const t = TECHS.find((x) => x.id === id);
  if (!t) throw new Error(`unknown tech ${id}`);
  return t;
}
