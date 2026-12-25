/**
 * 0.43.0 (D-153): the office pets. Pure data (safe for sim/). Names are the
 * owner's; descriptions and personalities are i18n keys `pet.<id>.*`.
 *
 * Each pet has its own temper: how much it likes to wander, explore, visit
 * people, play, rest and sleep (relative weights), how fast it walks and runs
 * (voxels per world second; an Empirian walks at 17), and how quickly its mood
 * fades without attention. Dogs and cats move differently (gait, speed, poses):
 * see render/petView.ts.
 *
 * 0.44.0 (D-155): toys, beds and bowls (`toy`, `eat`), watching people from a
 * distance (`watch`, the cats), which toys each one likes, how big it is (which
 * beds it fits), what it tends to do after something (its routine, so it does not
 * repeat itself) and how quickly it grows fond of someone (bond rate).
 */
export type PetId = 'nico' | 'lucky' | 'bigotes' | 'garfield';
export type PetKind = 'dog' | 'cat';
export type PetAct = 'wander' | 'explore' | 'visit' | 'play' | 'rest' | 'sleep' | 'stretch' | 'toy' | 'eat' | 'watch';
export const PET_ACTS: readonly PetAct[] = ['wander', 'explore', 'visit', 'play', 'rest', 'sleep', 'stretch', 'toy', 'eat', 'watch'];

export interface PetDef {
  id: PetId;
  kind: PetKind;
  /** Display name (the owner's): not translated. */
  name: string;
  /** EC (D-195): adopting is a real decision for a small studio (a few thousand euros)… */
  price: number;
  /** Food and care per day. */
  /** …and looking after it is cheap (euros a day: food and the vet). */
  upkeep: number;
  temper: Record<PetAct, number>;
  walk: number;
  run: number;
  /**
   * How quickly its mood drifts back to its comfortable level (0.44.0: per day, as a share ×200;
   * see sim/systems/pets.ts `petBaseline`). Before 0.44 it was lost every day, down to zero.
   */
  joyDecay: number;
  /** Mood gained when petted (the first time each day). */
  petJoy: number;
  /** Surly: keeps away from people and dogs, and moves off when they come close. */
  shy?: boolean;
  /** 0.44.0: 1 = small (a small bed is enough), 2 = bigger (needs a large one). */
  size: 1 | 2;
  /** 0.44.0: how much it likes each toy (catalog id → weight); toys not listed it ignores. */
  toys: Record<string, number>;
  /** 0.44.0: mood from a treat (once a day). */
  treatJoy: number;
  /** 0.44.0: how quickly it grows fond of someone (1 = normal; the surly one, slowly). */
  bondRate: number;
  /** 0.44.0: its routine — after doing X it tends to do Y (weight multipliers). */
  after: Partial<Record<PetAct, Partial<Record<PetAct, number>>>>;
}

export const PETS: readonly PetDef[] = [
  // Nico: a caramel toy poodle, small and curly — curious, playful and affectionate: explores
  // everything, loves the ball, and after a nap stretches and wants to play.
  { id: 'nico', kind: 'dog', name: 'Nico', price: 3500, upkeep: 1, walk: 15, run: 30, joyDecay: 6, petJoy: 15, size: 1, treatJoy: 15, bondRate: 1,
    toys: { pet_ball: 3, pet_rope: 1.6, pet_yarn: 0.5 },
    temper: { wander: 2.6, explore: 3.2, visit: 2, play: 3.2, rest: 1, sleep: 0.7, stretch: 0.3, toy: 3, eat: 0.7, watch: 0 },
    after: { sleep: { stretch: 4, play: 2, toy: 1.5 }, explore: { toy: 1.6, explore: 0.6 }, toy: { visit: 1.8 }, eat: { play: 1.5 } } },
  // Lucky: a Yorkshire terrier — very affectionate, active and close to people: always looking
  // for someone, tugs at the rope, and after anything at all goes to see his person.
  { id: 'lucky', kind: 'dog', name: 'Lucky', price: 4500, upkeep: 2, walk: 13, run: 26, joyDecay: 7, petJoy: 18, size: 2, treatJoy: 15, bondRate: 1.4,
    toys: { pet_rope: 3, pet_ball: 1.8 },
    temper: { wander: 1.8, explore: 1, visit: 4.2, play: 2.2, rest: 1.3, sleep: 1, stretch: 0.3, toy: 1.8, eat: 0.8, watch: 0 },
    after: { sleep: { visit: 2.2, stretch: 2 }, eat: { visit: 1.6 }, play: { visit: 1.4 }, toy: { visit: 1.4 } } },
  // Bigotes: a grey cat — independent, surly and watchful: keeps his distance, watches the office
  // from a corner, plays alone with the mouse; trusts someone only after a long time.
  { id: 'bigotes', kind: 'cat', name: 'Bigotes', price: 2800, upkeep: 1, walk: 9, run: 22, joyDecay: 3, petJoy: 6, shy: true, size: 1, treatJoy: 8, bondRate: 0.4,
    toys: { pet_mouse: 2.4, pet_yarn: 1 },
    temper: { wander: 1.5, explore: 2.6, visit: 0, play: 0, rest: 2.2, sleep: 2.5, stretch: 1.2, toy: 1.3, eat: 1.1, watch: 2.6 },
    // After slipping away from someone (a 'wander'), he goes off to his own things: his mouse, his bowl.
    after: { sleep: { stretch: 3, watch: 1.5 }, explore: { watch: 2, toy: 1.4 }, eat: { explore: 1.5 }, watch: { rest: 1.4, toy: 1.3 }, wander: { toy: 2, eat: 1.6 } } },
  // Garfield: an orange-and-white cat (an original look) — calm, good-natured and a bit lazy: loves
  // his food bowl, naps after eating, and enjoys company and being petted.
  { id: 'garfield', kind: 'cat', name: 'Garfield', price: 3200, upkeep: 2, walk: 8, run: 18, joyDecay: 4, petJoy: 20, size: 2, treatJoy: 20, bondRate: 1,
    toys: { pet_yarn: 2, pet_mouse: 0.8 },
    temper: { wander: 0.8, explore: 0.6, visit: 2.4, play: 0.3, rest: 3.2, sleep: 3, stretch: 1.2, toy: 0.6, eat: 2, watch: 0.4 },
    after: { eat: { sleep: 3, rest: 2 }, sleep: { stretch: 2.5, eat: 1.5 }, visit: { rest: 1.5 }, toy: { rest: 1.6 } } },
];

export function petDef(id: string): PetDef | undefined {
  return PETS.find((p) => p.id === id);
}
