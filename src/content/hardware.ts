/**
 * HW (D-185/D-186): the parts a console is made of and the choices that shape it.
 * Pure data, safe to import from sim/. Texts live in src/i18n (`hw.<group>.<id>`).
 *
 * Every part has a class (value, standard, high, custom) whose numbers are
 * relative to the market's current technology generation (systems/techgen.ts):
 * power is a share of the best part of the generation, cost is in euros at the
 * start of the generation and falls with the years. No class wins at
 * everything: power costs money and watts, and watts need cooling (or the
 * console breaks).
 */
import type { TechUnlock } from './tech';

export type PartSlot = 'cpu' | 'gpu' | 'memory' | 'storage' | 'cooling';
export interface PartDef {
  id: string;
  slot: PartSlot;
  /** Share of the generation's best part (memory: multiplier on the chips' power; storage: capacity class). */
  power: number;
  /** Euros per unit at the start of its generation. */
  cost: number;
  /** Watts drawn (cooling: watts it can take away). */
  watts: number;
  /** Chance it works for the console's life (1 = never fails). */
  reliability: number;
  /** The research that makes it available (none = with the console itself). */
  needs?: TechUnlock;
  /** One generation ahead of the market (custom chips). */
  ahead?: boolean;
}

export const PARTS: readonly PartDef[] = [
  { id: 'cpu_value', slot: 'cpu', power: 0.55, cost: 22, watts: 18, reliability: 0.995 },
  { id: 'cpu_standard', slot: 'cpu', power: 0.78, cost: 38, watts: 28, reliability: 0.99 },
  { id: 'cpu_high', slot: 'cpu', power: 1, cost: 62, watts: 42, reliability: 0.98, needs: 'hw_memory' },
  { id: 'cpu_custom', slot: 'cpu', power: 1, cost: 55, watts: 34, reliability: 0.985, needs: 'hw_custom', ahead: true },
  { id: 'gpu_value', slot: 'gpu', power: 0.5, cost: 30, watts: 25, reliability: 0.99 },
  { id: 'gpu_standard', slot: 'gpu', power: 0.75, cost: 52, watts: 45, reliability: 0.985 },
  { id: 'gpu_high', slot: 'gpu', power: 1, cost: 90, watts: 75, reliability: 0.97, needs: 'hw_gpu_high' },
  { id: 'gpu_custom', slot: 'gpu', power: 1, cost: 78, watts: 60, reliability: 0.975, needs: 'hw_custom', ahead: true },
  { id: 'memory_value', slot: 'memory', power: 0.85, cost: 10, watts: 3, reliability: 0.995 },
  { id: 'memory_standard', slot: 'memory', power: 1, cost: 18, watts: 5, reliability: 0.99 },
  { id: 'memory_fast', slot: 'memory', power: 1.12, cost: 32, watts: 8, reliability: 0.985, needs: 'hw_memory' },
  { id: 'storage_small', slot: 'storage', power: 0.5, cost: 6, watts: 2, reliability: 0.995 },
  { id: 'storage_standard', slot: 'storage', power: 1, cost: 14, watts: 3, reliability: 0.99 },
  { id: 'storage_large', slot: 'storage', power: 2, cost: 28, watts: 5, reliability: 0.985, needs: 'hw_storage' },
  { id: 'cooling_passive', slot: 'cooling', power: 0, cost: 3, watts: 55, reliability: 1 },
  { id: 'cooling_fan', slot: 'cooling', power: 0, cost: 9, watts: 110, reliability: 0.99 },
  { id: 'cooling_advanced', slot: 'cooling', power: 0, cost: 20, watts: 175, reliability: 0.995, needs: 'hw_cooling' },
];

/** The market a console is aimed at: what it costs to say so, and who listens. */
export type Positioning = 'budget' | 'family' | 'core' | 'handheld' | 'experimental' | 'premium';
export const POSITIONINGS: readonly Positioning[] = ['budget', 'family', 'core', 'handheld', 'experimental', 'premium'];
/** Buyers' groups. Each positioning speaks to one of them (experimental: to whoever likes its controller). */
export type Segment = 'budget' | 'family' | 'core' | 'portable' | 'enthusiast';
export const SEGMENTS: readonly Segment[] = ['budget', 'family', 'core', 'portable', 'enthusiast'];
export const POSITION_SEGMENT: Record<Positioning, Segment | null> = { budget: 'budget', family: 'family', core: 'core', handheld: 'portable', experimental: null, premium: 'enthusiast' };

export type ShellStyle = 'minimal' | 'futuristic' | 'compact' | 'retro' | 'industrial' | 'family' | 'experimental';
export const SHELL_STYLES: readonly ShellStyle[] = ['minimal', 'futuristic', 'compact', 'retro', 'industrial', 'family', 'experimental'];
/** The shell's cost and who it pleases (a small nudge on top of the technical quality, never instead of it). */
export const SHELLS: Record<ShellStyle, { cost: number; likes: Partial<Record<Segment, number>> }> = {
  minimal: { cost: 7, likes: { core: 0.1, enthusiast: 0.05, budget: 0.05 } },
  futuristic: { cost: 12, likes: { enthusiast: 0.2, core: 0.1 } },
  compact: { cost: 9, likes: { family: 0.1, portable: 0.15, budget: 0.05 } },
  retro: { cost: 8, likes: { family: 0.1, enthusiast: 0.1 } },
  industrial: { cost: 10, likes: { core: 0.15, enthusiast: 0.1 } },
  family: { cost: 8, likes: { family: 0.25 } },
  experimental: { cost: 14, likes: { enthusiast: 0.15, family: 0.05 } },
};

/** How games reach the console. */
export type Media = 'cartridge' | 'disc' | 'digital' | 'hybrid';
export const MEDIA: readonly Media[] = ['cartridge', 'disc', 'digital', 'hybrid'];
export const MEDIA_DEF: Record<Media, {
  /** Euros per console (the drive, the slot). */
  cost: number;
  /** Extra share each game sold on it loses to making the copy (cartridges are dear; digital copies are free). */
  copyCost: number;
  /** Storage class the games need (bigger games, bigger media). */
  capacity: number;
  reliability: number;
  needs: TechUnlock[];
  likes: Partial<Record<Segment, number>>;
}> = {
  cartridge: { cost: 4, copyCost: 0.12, capacity: 0.6, reliability: 1, needs: [], likes: { family: 0.2, portable: 0.25 } },
  disc: { cost: 24, copyCost: 0.03, capacity: 1.4, reliability: 0.985, needs: ['media_disc'], likes: { core: 0.25, enthusiast: 0.15, budget: 0.05 } },
  digital: { cost: 0, copyCost: 0, capacity: 1, reliability: 1, needs: ['media_digital'], likes: { enthusiast: 0.1 } },
  hybrid: { cost: 28, copyCost: 0.02, capacity: 1.4, reliability: 0.985, needs: ['media_disc', 'media_digital'], likes: { core: 0.2, family: 0.1, enthusiast: 0.15 } },
};

export type Controller = 'basic' | 'ergonomic' | 'advanced' | 'joystick' | 'motion';
export const CONTROLLERS: readonly Controller[] = ['basic', 'ergonomic', 'advanced', 'joystick', 'motion'];
export const CONTROLLER_DEF: Record<Controller, { cost: number; needs?: TechUnlock; likes: Partial<Record<Segment, number>> }> = {
  basic: { cost: 5, likes: { budget: 0.1 } },
  ergonomic: { cost: 9, needs: 'pad_ergonomic', likes: { core: 0.15, family: 0.1 } },
  advanced: { cost: 15, needs: 'pad_special', likes: { core: 0.25, enthusiast: 0.2 } },
  joystick: { cost: 11, needs: 'pad_ergonomic', likes: { enthusiast: 0.15, core: 0.05 } },
  motion: { cost: 20, needs: 'pad_motion', likes: { family: 0.35, enthusiast: 0.1, budget: -0.05 } },
};
export const RUMBLE = { cost: 4, needs: 'pad_rumble' as TechUnlock, likes: { core: 0.08, family: 0.05, enthusiast: 0.05 } as Partial<Record<Segment, number>> };
/** A handheld needs a screen and a battery, and its parts must stay cool without a fan. */
export const HANDHELD = { cost: 34, maxWatts: 60, needs: 'hw_handheld' as TechUnlock };

/** First production run: units made (and paid) before launch. What does not sell stays as stock. */
export type FirstRun = 'small' | 'medium' | 'large';
export const FIRST_RUN: Record<FirstRun, number> = { small: 15000, medium: 45000, large: 110000 };

/** Colours a shell can have (CSS; the office model and the product card use them). */
export const SHELL_COLORS: readonly string[] = ['#f4f1ea', '#2b2d42', '#d9534f', '#3f8fd2', '#6c5ce7', '#f2b84b', '#2fb380', '#e8758f'];

/**
 * The established consoles of the industry (content/platforms.ts) seen as
 * hardware, so they compete with the new ones on equal terms. Their games'
 * audience stays as it was; only their share against new consoles moves it.
 */
export interface StaticSpec { positioning: Positioning; media: Media; controller: Controller; power: number; price: number; gen: number; handheld?: boolean; style: ShellStyle; color: string }
export const STATIC_SPECS: Record<string, StaticSpec> = {
  kubo: { positioning: 'core', media: 'cartridge', controller: 'basic', power: 0.8, price: 199, gen: 1, style: 'minimal', color: '#d9534f' },
  pip: { positioning: 'handheld', media: 'cartridge', controller: 'basic', power: 0.6, price: 99, gen: 1, handheld: true, style: 'compact', color: '#3f8fd2' },
  nimbo: { positioning: 'experimental', media: 'digital', controller: 'motion', power: 0.6, price: 129, gen: 2, style: 'experimental', color: '#6c5ce7' },
  kubo2: { positioning: 'core', media: 'disc', controller: 'ergonomic', power: 0.92, price: 299, gen: 2, style: 'industrial', color: '#d9534f' },
  pip2: { positioning: 'handheld', media: 'cartridge', controller: 'basic', power: 0.65, price: 129, gen: 2, handheld: true, style: 'compact', color: '#3f8fd2' },
  kubo3: { positioning: 'core', media: 'hybrid', controller: 'advanced', power: 0.95, price: 349, gen: 3, style: 'futuristic', color: '#d9534f' },
  pip3: { positioning: 'handheld', media: 'digital', controller: 'ergonomic', power: 0.7, price: 179, gen: 3, handheld: true, style: 'compact', color: '#3f8fd2' },
};

/**
 * Companies that make (or may make) hardware, and how they think (D-188).
 * `line` links them to their established consoles; `enters` is the earliest year a
 * games company considers hardware (and only with enough cash and prestige).
 */
export type HwStrategy = 'power' | 'portable' | 'digital' | 'blockbuster' | 'innovator';
export interface MakerDef { id: string; strategy: HwStrategy; line?: string; enters?: number; color: string }
export const MAKERS: readonly MakerDef[] = [
  { id: 'hanami', strategy: 'power', line: 'kubo', color: '#d9534f' },
  { id: 'pocketeer', strategy: 'portable', line: 'pip', color: '#3f8fd2' },
  { id: 'cumulo', strategy: 'digital', line: 'nimbo', color: '#6c5ce7' },
  { id: 'pixelforge', strategy: 'blockbuster', enters: 9, color: '#f2b84b' },
  { id: 'nimbus', strategy: 'innovator', enters: 13, color: '#2fb380' },
];

export function partById(id: string): PartDef | undefined {
  return PARTS.find((p) => p.id === id);
}
