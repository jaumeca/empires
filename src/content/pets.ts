/**
 * 0.43.0 (D-153): the office pets. Pure data (safe for sim/). Names are the
 * owner's; descriptions and personalities are i18n keys `pet.<id>.*`.
 *
 * Each pet has its own temper: how much it likes to wander, explore, visit
 * people, play, rest and sleep (relative weights), how fast it walks and runs
 * (voxels per world second; an Empirian walks at 17), and how quickly its mood
 * fades without attention. Dogs and cats move differently (gait, speed, poses):
 * see render/petView.ts.
 */
export type PetId = 'nico' | 'lucky' | 'bigotes' | 'garfield';
export type PetKind = 'dog' | 'cat';
export type PetAct = 'wander' | 'explore' | 'visit' | 'play' | 'rest' | 'sleep' | 'stretch';

export interface PetDef {
  id: PetId;
  kind: PetKind;
  /** Display name (the owner's): not translated. */
  name: string;
  price: number;
  /** Food and care per day. */
  upkeep: number;
  temper: Record<PetAct, number>;
  walk: number;
  run: number;
  /** Mood lost per day without attention (0–100 scale). */
  joyDecay: number;
  /** Mood gained when petted (the first time each day). */
  petJoy: number;
  /** Surly: keeps away from people and dogs, and moves off when they come close. */
  shy?: boolean;
}

export const PETS: readonly PetDef[] = [
  // Nico: a caramel toy poodle, small and curly — active: always exploring, playing, running about.
  { id: 'nico', kind: 'dog', name: 'Nico', price: 250, upkeep: 3, walk: 15, run: 30, joyDecay: 6, petJoy: 15, temper: { wander: 3.5, explore: 2.5, visit: 1.5, play: 4, rest: 1, sleep: 0.7, stretch: 0.3 } },
  // Lucky: a Yorkshire terrier with a long silky coat — affectionate: looks for people to be petted.
  { id: 'lucky', kind: 'dog', name: 'Lucky', price: 250, upkeep: 3, walk: 13, run: 26, joyDecay: 7, petJoy: 18, temper: { wander: 2, explore: 1.2, visit: 4.5, play: 1.8, rest: 1.5, sleep: 1, stretch: 0.3 } },
  // Bigotes: a grey cat — surly: keeps away from people and dogs, moves off when they come near.
  { id: 'bigotes', kind: 'cat', name: 'Bigotes', price: 200, upkeep: 2, walk: 9, run: 22, joyDecay: 3, petJoy: 6, shy: true, temper: { wander: 2, explore: 3, visit: 0, play: 0, rest: 2.5, sleep: 2.5, stretch: 1.2 } },
  // Garfield: an orange-and-white cat (an original look) — good-natured: calm, likes company and being petted.
  { id: 'garfield', kind: 'cat', name: 'Garfield', price: 200, upkeep: 2, walk: 8, run: 18, joyDecay: 4, petJoy: 20, temper: { wander: 1, explore: 0.8, visit: 2.5, play: 0.4, rest: 3, sleep: 2.5, stretch: 1.2 } },
];

export function petDef(id: string): PetDef | undefined {
  return PETS.find((p) => p.id === id);
}
