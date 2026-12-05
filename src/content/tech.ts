/**
 * The studio's own technology (0.30.0, D-091). Few, concrete, each solving a
 * real problem of the game (never a plain "+x % productivity"). Researched by
 * a team (the second one, next to a game; or everyone), with money and work.
 * The result is the studio's own tool: level 1 when it works, sometimes only
 * partly (level ½ — it can be refined), level 2 after a second round.
 */
export interface TechDef {
  id: string;
  /** Work points (like a contract) and money up front. */
  work: number;
  cost: number;
  /** Daily upkeep once owned (keeping the tool alive). */
  upkeep: number;
  /** What it does (read by the systems; the strength scales with the level). */
  effect: { featureRisk?: string[]; testing?: number; bigCoordination?: number; deepCeiling?: number; familyComplexity?: number; featureBugs?: number; prototypeCost?: number; integration?: number };
}

export const TECHS: readonly TechDef[] = [
  // Bugs are found earlier in testing.
  { id: 'test_suite', work: 260, cost: 8000, upkeep: 8, effect: { testing: 0.2 } },
  // Online play stops being the riskiest feature.
  { id: 'netcode', work: 320, cost: 10000, upkeep: 10, effect: { featureRisk: ['multiplayer', 'cross_platform'] } },
  // Characters that think: the smart AI and open worlds are less of a gamble.
  { id: 'ai_toolkit', work: 360, cost: 12000, upkeep: 10, effect: { featureRisk: ['smart_ai', 'open_world'] } },
  // A narrative system: deep games go further; stories are less risky.
  { id: 'dialogue_system', work: 300, cost: 9000, upkeep: 8, effect: { deepCeiling: 0.2, featureRisk: ['story'] } },
  // Production tools: a big team coordinates better on big productions.
  { id: 'production_tools', work: 400, cost: 15000, upkeep: 15, effect: { bigCoordination: 0.5 } },
  // Accessibility: families forgive complexity; simpler controls for everyone.
  { id: 'accessibility', work: 240, cost: 7000, upkeep: 6, effect: { familyComplexity: 0.5 } },
  // Optimisation: complex features cause fewer bugs; prototypes are cheaper.
  { id: 'optimization', work: 280, cost: 9000, upkeep: 8, effect: { featureBugs: 0.3, prototypeCost: 0.5, integration: 0.4 } },
];

export function getTech(id: string): TechDef {
  const t = TECHS.find((x) => x.id === id);
  if (!t) throw new Error(`unknown tech ${id}`);
  return t;
}
