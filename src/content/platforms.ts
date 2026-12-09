/**
 * Fictional platforms (0.34.0, blocks 2–4, D-099). Pure data, safe to import
 * from sim/. Names are original and provisional (to review with Q-006, like the
 * publishers); they imitate no real brand. Texts live in src/i18n
 * (`platform.<id>.name` / `.desc`).
 *
 * - `market`: audience at its best moment, relative to the PC market (1).
 * - `topicFit` / `sizeFit`: what its players like (multipliers; missing = 1).
 * - Life: on sale from `launchDay`, grows until `peakDay`, holds until
 *   `fadeDay`, declines until `endDay` (retired: no new games or ports).
 *   `rampFrom`: share of its audience on launch day (an emerging platform starts tiny).
 * - Costs of a version for it: `devkit` (the kits, once per game), `cert`
 *   (testing and certification, × size), `portShare` of the game's work,
 *   `complexity` (more bugs: its technical demands) and `licence` (the
 *   platform's share of each sale, on top of the store fee).
 */
export type PlatformKind = 'pc' | 'console' | 'handheld' | 'micro';

export interface PlatformDef {
  id: string;
  kind: PlatformKind;
  /** The platform it succeeds (a new generation), if any. */
  successorOf?: string;
  launchDay: number;
  peakDay: number;
  fadeDay: number;
  endDay: number;
  rampFrom?: number;
  market: number;
  topicFit: Record<string, number>;
  sizeFit: Partial<Record<'small' | 'medium' | 'large', number>>;
  devkit: number;
  cert: number;
  portShare: number;
  complexity: number;
  licence: number;
}

const Y = 365;
const FOREVER = 1e9;
const CONSOLE_TOPICS = { kart: 1.35, pirates: 1.2, robots: 1.15, 'space-farm': 0.85, cooking: 0.6, 'cat-puzzle': 0.4, mystery: 0.9, city: 0.55 };
const HANDHELD_TOPICS = { 'cat-puzzle': 1.4, cooking: 1.3, 'space-farm': 1.1, kart: 0.85, pirates: 0.65, robots: 0.5, mystery: 1.15, city: 0.7 };
const CONSOLE_SIZES = { small: 0.6, medium: 1, large: 1.25 };
const HANDHELD_SIZES = { small: 1.25, medium: 0.85, large: 0.5 };

export const PLATFORMS: readonly PlatformDef[] = [
  { id: 'pc', kind: 'pc', launchDay: 0, peakDay: 0, fadeDay: FOREVER, endDay: FOREVER, market: 1, topicFit: {}, sizeFit: {}, devkit: 0, cert: 0, portShare: 0.25, complexity: 0.05, licence: 0 },
  // First generation: already on sale when the studio is founded.
  { id: 'kubo', kind: 'console', launchDay: -Y, peakDay: 2 * Y, fadeDay: 5 * Y, endDay: 8 * Y, market: 0.5, topicFit: CONSOLE_TOPICS, sizeFit: CONSOLE_SIZES, devkit: 3000, cert: 1500, portShare: 0.35, complexity: 0.15, licence: 0.25 },
  { id: 'pip', kind: 'handheld', launchDay: -Y, peakDay: Y, fadeDay: 4 * Y, endDay: 7 * Y, market: 0.35, topicFit: HANDHELD_TOPICS, sizeFit: HANDHELD_SIZES, devkit: 1500, cert: 800, portShare: 0.2, complexity: 0.08, licence: 0.25 },
  // An emerging platform: tiny at first, cheap, curious players (it grows for years).
  { id: 'nimbo', kind: 'micro', launchDay: 3 * Y, peakDay: 10 * Y, fadeDay: 16 * Y, endDay: 24 * Y, rampFrom: 0.1, market: 0.5, topicFit: { 'cat-puzzle': 1.3, cooking: 1.2, 'space-farm': 1.2, kart: 0.9, pirates: 0.9, robots: 1, mystery: 1.1, city: 1.15 }, sizeFit: { small: 1.3, medium: 0.9, large: 0.6 }, devkit: 500, cert: 300, portShare: 0.15, complexity: 0.05, licence: 0.3 },
  // Second generation.
  { id: 'kubo2', kind: 'console', successorOf: 'kubo', launchDay: 5 * Y, peakDay: 8 * Y, fadeDay: 12 * Y, endDay: 16 * Y, market: 0.6, topicFit: CONSOLE_TOPICS, sizeFit: CONSOLE_SIZES, devkit: 4500, cert: 2000, portShare: 0.4, complexity: 0.2, licence: 0.25 },
  { id: 'pip2', kind: 'handheld', successorOf: 'pip', launchDay: 6 * Y, peakDay: 8 * Y, fadeDay: 11 * Y, endDay: 15 * Y, market: 0.42, topicFit: HANDHELD_TOPICS, sizeFit: HANDHELD_SIZES, devkit: 2000, cert: 1000, portShare: 0.22, complexity: 0.1, licence: 0.25 },
  // Third generation.
  { id: 'kubo3', kind: 'console', successorOf: 'kubo2', launchDay: 11 * Y, peakDay: 14 * Y, fadeDay: 19 * Y, endDay: 26 * Y, market: 0.7, topicFit: CONSOLE_TOPICS, sizeFit: CONSOLE_SIZES, devkit: 6000, cert: 2500, portShare: 0.45, complexity: 0.25, licence: 0.25 },
  { id: 'pip3', kind: 'handheld', successorOf: 'pip2', launchDay: 12 * Y, peakDay: 14 * Y, fadeDay: 20 * Y, endDay: 27 * Y, market: 0.48, topicFit: HANDHELD_TOPICS, sizeFit: HANDHELD_SIZES, devkit: 2500, cert: 1200, portShare: 0.25, complexity: 0.12, licence: 0.25 },
];

export function getPlatform(id: string): PlatformDef | undefined {
  return PLATFORMS.find((p) => p.id === id);
}
