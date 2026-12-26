/**
 * Game features (AW.D.1, builds on F3.2). Data only: the simulation reads it in
 * systems/features.ts. Words, not numbers, are shown to the player.
 *  - work: extra work as a share of the base size.
 *  - complexity: extra bug rate.
 *  - risk: chance it turns out harder than planned (hidden until found or prototyped).
 *  - appeal: quality ceiling it can add, scaled by how well it fits the topic.
 *  - reach: extra sales (more players can play it), not tied to the topic.
 *  - fit: per topic, -1 (out of place) .. 1 (what players of that topic love).
 */
export interface FeatureDef {
  id: string;
  work: number;
  complexity: number;
  risk: number;
  appeal: number;
  reach: number;
  minSize?: 'medium';
  fit: Record<string, number>;
  unlock?: { released?: number; reputation?: number; tech?: number };
  /** 0.34.0 (D-099): no longer offered once real platforms are (old games keep it). */
  replacedByPlatforms?: boolean;
}

/** D-140: what players of each newer topic love (per feature, same scale as `fit`). */
const NEWER_FIT: Record<string, Record<string, number>> = {
  'island-life': { story: 0, customization: 1, multiplayer: 0.5, smart_ai: 0.3, level_editor: 0.3, open_world: 0.6 },
  'castles': { story: 0.3, customization: 0.6, multiplayer: 0.3, smart_ai: 0.6, level_editor: 0.8, open_world: 0.3 },
  'jungle-ruins': { story: 0.8, customization: -0.3, multiplayer: 0, smart_ai: 0.3, level_editor: -0.3, open_world: 1 },
  'football': { story: -1, customization: 0.8, multiplayer: 1, smart_ai: 0.8, level_editor: 0.2, open_world: -1 },
  'dragons': { story: 1, customization: 0.6, multiplayer: 0.2, smart_ai: 0.5, level_editor: -0.3, open_world: 1 },
  'deep-sea': { story: 0.5, customization: -0.2, multiplayer: -0.3, smart_ai: 0.5, level_editor: -0.5, open_world: 0.9 },
  'office-pranks': { story: 0.3, customization: 0.3, multiplayer: 0.8, smart_ai: 0.6, level_editor: 0.5, open_world: -0.5 },
  'cyber-city': { story: 0.8, customization: 0.8, multiplayer: 0.3, smart_ai: 0.6, level_editor: -0.3, open_world: 1 },
  'pet-cafe': { story: 0.2, customization: 1, multiplayer: 0.2, smart_ai: 0.3, level_editor: 0.2, open_world: -0.6 },
  'theme-park': { story: -0.5, customization: 0.8, multiplayer: 0, smart_ai: 0.8, level_editor: 1, open_world: 0.2 },
  'alien-contact': { story: 1, customization: -0.3, multiplayer: -0.3, smart_ai: 0.8, level_editor: -0.5, open_world: 0.5 },
  'skate': { story: -0.8, customization: 1, multiplayer: 0.8, smart_ai: 0, level_editor: 0.8, open_world: 0.5 },
  'frozen-wild': { story: 0.3, customization: 0.5, multiplayer: 0.6, smart_ai: 0.6, level_editor: -0.3, open_world: 1 },
  'pharaohs': { story: 1, customization: -0.3, multiplayer: -0.5, smart_ai: 0.3, level_editor: 0, open_world: 0.6 },
  'ghost-hotel': { story: 1, customization: -0.5, multiplayer: -0.3, smart_ai: 0.8, level_editor: -0.5, open_world: -0.3 },
  'one-button': { story: -0.5, customization: -0.5, multiplayer: 0.5, smart_ai: -0.3, level_editor: 0.8, open_world: -1 },
  'wizard-school': { story: 1, customization: 0.8, multiplayer: 0.2, smart_ai: 0.5, level_editor: -0.3, open_world: 0.6 },
  'zombie-farm': { story: -0.3, customization: 0.5, multiplayer: 0.8, smart_ai: 0.8, level_editor: 0.3, open_world: 0.3 },
  'time-travel': { story: 1, customization: -0.3, multiplayer: -0.5, smart_ai: 0.3, level_editor: 0.3, open_world: 0.3 },
  'hospital': { story: 0.2, customization: 0.5, multiplayer: -0.3, smart_ai: 1, level_editor: 0.5, open_world: -0.5 },
  'space-station': { story: 0.3, customization: 0.6, multiplayer: 0.6, smart_ai: 1, level_editor: 0.6, open_world: 0.3 },
  'dream-logic': { story: 0.6, customization: -0.5, multiplayer: -0.8, smart_ai: 0.3, level_editor: 0.5, open_world: 0.3 },
};

const BASE_FEATURES: readonly FeatureDef[] = [
  { id: 'story', work: 0.15, complexity: 0.03, risk: 0.1, appeal: 0.95, reach: 0, fit: {mystery: 1, city: -0.5,  pirates: 1, 'space-farm': 0.5, robots: 0.3, cooking: -0.5, kart: -1 } },
  { id: 'customization', work: 0.1, complexity: 0.06, risk: 0.1, appeal: 0.6, reach: 0.05, fit: {city: 0.8,  kart: 1, cooking: 0.6, 'space-farm': 0.5, robots: 0.5, 'cat-puzzle': -0.3 } },
  { id: 'multiplayer', work: 0.3, complexity: 0.22, risk: 0.35, appeal: 0.5, reach: 0.35, fit: {city: 0.2, mystery: -0.5,  kart: 1, robots: 0.6, cooking: 0.5, 'cat-puzzle': -0.5 }, unlock: { released: 1 } },
  { id: 'smart_ai', work: 0.22, complexity: 0.15, risk: 0.3, appeal: 0.85, reach: 0, fit: {city: 1, mystery: 0.6,  robots: 1, pirates: 0.5, 'cat-puzzle': 0.5, kart: 0.3, cooking: -0.3 }, unlock: { tech: 6 } },
  { id: 'level_editor', work: 0.2, complexity: 0.1, risk: 0.2, appeal: 0.5, reach: 0.15, fit: {city: 0.8, mystery: -0.3,  'cat-puzzle': 1, kart: 0.6, robots: 0.3, pirates: -0.3 }, unlock: { released: 2 } },
  { id: 'open_world', work: 0.35, complexity: 0.2, risk: 0.35, appeal: 1.2, reach: 0.05, minSize: 'medium', fit: {city: 0.4, mystery: 0.3,  pirates: 1, 'space-farm': 0.6, robots: 0.2, 'cat-puzzle': -1, cooking: -0.6 }, unlock: { released: 3 } },
  { id: 'cross_platform', work: 0.15, complexity: 0.12, risk: 0.25, appeal: 0, reach: 0.35, fit: {}, unlock: { reputation: 45 }, replacedByPlatforms: true },
];

export const FEATURES: readonly FeatureDef[] = BASE_FEATURES.map((f) => ({ ...f, fit: { ...f.fit, ...Object.fromEntries(Object.entries(NEWER_FIT).filter(([, v]) => v[f.id] !== undefined).map(([t, v]) => [t, v[f.id]!])) } }));

export const FEATURE_SLOTS: Record<string, number> = { mini: 1, small: 2, medium: 3, large: 4 };

export function getFeature(id: string): FeatureDef | undefined {
  return FEATURES.find((f) => f.id === id);
}
