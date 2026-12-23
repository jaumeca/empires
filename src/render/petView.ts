import { Group, Mesh } from 'three';
import { petDef, type PetAct, type PetDef, type PetId } from '../content/pets';
import { createRngState, nextFloat, type RngState } from '../sim/core/rng';
import type { PetPlan } from '../sim/systems/pets';
import { meshVoxels, VOXEL } from './voxel';
import { petParts, type PetRig } from './models/pets';
import { VOXEL_MATERIAL } from './empirianView';

/**
 * 0.43.0 (D-153): how a pet looks and moves on screen. Purely visual: what it does
 * is chosen by the simulation's `planPet` (sim/systems/pets.ts); this walks it there
 * and animates it. Animation runs on WORLD time, so the pause freezes it in place.
 *
 * Dogs trot with a bouncy step and wag their tail; running, they gallop. Cats walk
 * smoothly with the tail up, head level, and bound when they run. Poses: walk, run,
 * sit, lie down (rest), sleep (curled, zzz), stretch (a cat's stretch, a dog's play
 * bow), joy (a dog's hop and wag; a cat's purr, tail up and head rub) and a look
 * towards whoever comes near.
 */

/** Pets are shown smaller than the set (a toy poodle is knee-high to an Empirian). */
export const PET_SCALE = 0.55;

/** 0.44.0 (D-155): play (a dog's pounce, a cat's swipe), tug (a rope), eat (at a bowl or a treat), beg (for a treat). */
export type PetPose = 'stand' | 'walk' | 'run' | 'sit' | 'rest' | 'sleep' | 'stretch' | 'play' | 'tug' | 'eat' | 'beg';

interface Targets { rigY: number; torsoX: number; headX: number; headY: number; headZ: number; legF: number; legB: number; tailX: number; tailY: number }

export class PetView {
  readonly root = new Group();
  readonly rig = new Group();
  readonly torso = new Group();
  readonly head = new Group();
  readonly tail = new Group();
  readonly legs: Group[] = [];
  readonly def: PetDef;
  private readonly r: PetRig;
  private meshes: Mesh[] = [];
  pose: PetPose = 'stand';
  /** Facing angle (radians, 0 = +z), eased towards `heading`. */
  heading = 0;
  private yaw = 0;
  private phase = 0;
  private cur: Targets = { rigY: 0, torsoX: 0, headX: 0, headY: 0, headZ: 0, legF: 0, legB: 0, tailX: 0, tailY: 0 };
  /** Until this world time: joy (hop, wag, purr). */
  joyUntil = 0;
  /** A point to look at (voxels, office floor) until `lookUntil`. */
  look: [number, number] | null = null;
  lookUntil = 0;
  /** The stretch started at this world time. */
  stretchAt = 0;
  /** Where the root is on the office floor (voxels), to aim the head. */
  at: [number, number] = [0, 0];
  /** 0.44.0: a treat — begging until `begUntil`, then munching until `munchUntil` (world time). */
  begUntil = 0;
  munchUntil = 0;

  constructor(readonly id: PetId) {
    this.def = petDef(id)!;
    const parts = petParts(id);
    this.r = parts.rig;
    const V = VOXEL;
    this.root.name = `pet:${id}`;
    this.root.scale.setScalar(PET_SCALE);
    this.root.add(this.rig);
    const mesh = (def: { grid: import('./voxel').VoxelGrid; origin: [number, number, number] }) => {
      const m = new Mesh(meshVoxels(def.grid, { origin: def.origin, jitter: 0.02 }), VOXEL_MATERIAL);
      m.castShadow = true;
      m.userData.petId = id;
      this.meshes.push(m);
      return m;
    };
    this.torso.position.y = this.r.legH * V;
    this.rig.add(this.torso);
    this.torso.add(mesh(parts.body));
    this.head.position.set(0, this.r.headY * V, this.r.headZ * V);
    this.head.add(mesh(parts.head));
    this.tail.position.set(0, this.r.tailY * V, this.r.tailZ * V);
    this.tail.add(mesh(parts.tail));
    this.torso.add(this.head, this.tail);
    for (const [sx, front] of [[-1, true], [1, true], [-1, false], [1, false]] as [number, boolean][]) {
      const g = new Group();
      g.position.set(sx * this.r.legX * V, this.r.legH * V, (front ? this.r.legZf : this.r.legZb) * V);
      g.add(mesh(front ? parts.legF : parts.legB));
      g.userData.front = front;
      g.userData.side = sx;
      this.rig.add(g);
      this.legs.push(g);
    }
  }

  get pickables(): Mesh[] { return this.meshes; }

  /** Head height above the floor (world units), for bubbles. */
  headTop(): number { return (this.r.legH + this.r.headY + 7) * VOXEL * PET_SCALE; }

  animate(t: number, dt: number, speed: number): void {
    const dog = this.def.kind === 'dog';
    const V = VOXEL, L = this.r.legH;
    const joy = t < this.joyUntil;
    const moving = this.pose === 'walk' || this.pose === 'run';
    const run = this.pose === 'run';
    if (dt > 0 && moving) this.phase += dt * speed * (run ? (dog ? 2.2 : 1.8) : dog ? 1.5 : 1.1);
    const tg: Targets = { rigY: 0, torsoX: 0, headX: 0, headY: 0, headZ: 0, legF: 0, legB: 0, tailX: dog ? -0.5 : -0.9, tailY: 0 };
    switch (this.pose) {
      case 'sit':
        Object.assign(tg, { rigY: -1.2 * V, torsoX: -0.5, headX: 0.25, legF: 0.15, legB: -1.35, tailX: dog ? 0.6 : 0.9 });
        break;
      case 'rest':
        Object.assign(tg, { rigY: -(L - 0.6) * V, legF: -1.45, legB: 1.45, headX: -0.1, tailX: dog ? 0.9 : 1.2, tailY: dog ? 0 : 0.8 });
        break;
      case 'sleep':
        Object.assign(tg, { rigY: -(L - 0.4) * V, legF: -1.5, legB: 1.5, headX: 0.45, headY: dog ? 0.35 : 0.8, headZ: dog ? 0 : 0.3, tailX: 1.3, tailY: dog ? 0.4 : 1.4 });
        break;
      case 'play':
        if (dog) {
          // A play bow and a pounce, again and again: chest down, rear up, a hop.
          const k = (Math.sin(t * 5) + 1) / 2;
          Object.assign(tg, { rigY: -0.7 * k * V, torsoX: 0.3 * k, legF: -1.0 * k, legB: 0.15 * k, headX: -0.25 * k, tailX: -0.8 });
        } else {
          // Crouched, rear wiggling, tail swishing — and a paw that bats.
          Object.assign(tg, { rigY: -1.1 * V, torsoX: 0.12, legF: -0.35, legB: 0.35, headX: 0.15, tailX: 0.2 });
        }
        break;
      case 'tug':
        // Leaning back, paws braced, head down and shaking the rope.
        Object.assign(tg, { rigY: -0.4 * V, torsoX: -0.18, legF: -0.45, legB: 0.35, headX: 0.35, headY: Math.sin(t * 11) * 0.35, tailX: -0.7 });
        break;
      case 'eat':
        // Head down in the bowl, nodding as it eats.
        Object.assign(tg, { rigY: dog ? -0.2 * V : -0.5 * V, torsoX: 0.12, legF: dog ? -0.1 : -0.2, headX: 0.75 + Math.sin(t * 9) * 0.12, tailX: dog ? -0.4 : 0.5 });
        break;
      case 'beg':
        // A dog sits up on its hind legs, front paws up; a cat sits tall and looks up.
        Object.assign(tg, dog ? { rigY: -1.0 * V, torsoX: -1.0, headX: 0.8, legF: 0.4, legB: -1.4, tailX: 0.4 } : { rigY: -1.2 * V, torsoX: -0.5, headX: -0.1, legF: 0.15, legB: -1.35, tailX: -1.3 });
        break;
      case 'stretch': {
        // Front paws reach forward, chest low, rear up — and back.
        const k = Math.sin(Math.min(1, Math.max(0, (t - this.stretchAt) / 2.4)) * Math.PI);
        Object.assign(tg, { rigY: -0.8 * k * V, torsoX: 0.32 * k, legF: -1.15 * k, legB: 0.25 * k, headX: -0.3 * k, tailX: dog ? -0.9 : -1.2 });
        break;
      }
      default:
        break;
    }
    // Walking and running: diagonal pairs for the trot, front/back pairs for a gallop or a bound.
    let swingF = 0, swingB = 0, bob = 0;
    if (moving) {
      const p = this.phase * Math.PI * 2;
      const amp = run ? 0.75 : dog ? 0.5 : 0.38;
      swingF = Math.sin(p) * amp;
      swingB = (run ? Math.sin(p + Math.PI * 0.6) : -Math.sin(p)) * amp;
      bob = run ? Math.abs(Math.sin(p)) * (dog ? 1.4 : 1.1) * V : dog ? Math.abs(Math.sin(p * 2)) * 0.5 * V : 0;
      tg.torsoX = run ? Math.sin(p) * 0.08 : 0;
      tg.headX = dog ? Math.sin(p * 2) * 0.05 : 0; // cats keep the head level
    }
    // Joy: a dog hops and wags hard; a cat holds its tail straight up and rubs its head.
    if (joy && !moving) {
      if (dog) bob += Math.abs(Math.sin(t * 9)) * 1.6 * V;
      else { tg.tailX = -1.4; tg.headY += Math.sin(t * 3) * 0.35; tg.headX += 0.12; }
    }
    // Looking at someone (or what called it).
    if (this.look && t < this.lookUntil && !moving && this.pose !== 'sleep') {
      let d = Math.atan2(this.look[0] - this.at[0], this.look[1] - this.at[1]) - this.yaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      tg.headY = Math.max(-0.9, Math.min(0.9, d));
      tg.headX -= 0.12;
    }
    // Tail: dogs wag (much faster when happy or moving), cats sway slowly.
    const lively = joy || this.pose === 'play' || this.pose === 'beg' || this.pose === 'tug';
    const wag = dog ? Math.sin(t * (lively ? 22 : moving ? 14 : 6)) * (lively ? 0.75 : this.pose === 'sleep' ? 0.05 : 0.35)
      : Math.sin(t * (this.pose === 'play' ? 6 : joy ? 3 : 1.4)) * (this.pose === 'sleep' ? 0.05 : this.pose === 'play' ? 0.6 : 0.25);
    // Ease towards the pose (world time: nothing moves while paused).
    const e = dt > 0 ? Math.min(1, dt * 8) : 0;
    const c = this.cur;
    for (const k of Object.keys(tg) as (keyof Targets)[]) c[k] += (tg[k] - c[k]) * e;
    this.rig.position.y = c.rigY + bob;
    this.torso.rotation.x = c.torsoX;
    this.head.rotation.set(c.headX, c.headY, c.headZ);
    this.tail.rotation.set(c.tailX, c.tailY + wag, 0);
    for (const g of this.legs) {
      const front = g.userData.front as boolean, side = g.userData.side as number;
      const base = front ? c.legF : c.legB;
      let sw = moving ? (front ? swingF : swingB) * (run ? 1 : side) : 0;
      // 0.44.0: a cat bats the toy with one front paw; a dog paws at it, both feet in turn.
      if (this.pose === 'play' && front) sw += dog ? -Math.max(0, Math.sin(t * 10 + (side > 0 ? 0 : Math.PI))) * 0.6 : side > 0 ? -Math.max(0, Math.sin(t * 7)) * 1.3 : 0;
      if (this.pose === 'beg' && front && dog) sw += Math.sin(t * 8 + side) * 0.25; // paws waving
      g.rotation.x = base + sw;
    }
    // Breathing while still.
    const breathe = moving ? 1 : 1 + Math.sin(t * (this.pose === 'sleep' ? 1.6 : 3)) * 0.02;
    this.torso.scale.set(breathe, breathe, 1);
    // Turn smoothly to face where it goes.
    if (dt > 0) {
      let d = this.heading - this.yaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.yaw += d * Math.min(1, dt * (run ? 12 : 8));
    }
    this.root.rotation.y = this.yaw;
  }

  /** Face `heading` at once (a loaded game, a pet placed while paused). */
  snapHeading(): void { this.yaw = this.heading; this.root.rotation.y = this.yaw; }

  dispose(): void {
    for (const m of this.meshes) m.geometry.dispose();
    this.root.removeFromParent();
  }
}

/** Cosmetic per-pet random source (never saved: the screen's choices don't change the game). */
function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** One pet in the office: where it is (floor voxels), its plan and its route. */
export class PetActor {
  readonly view: PetView;
  pos: [number, number];
  path: [number, number][] = [];
  plan: PetPlan | null = null;
  /** World time when the current plan ends (once it got there). */
  until = 0;
  /** The cell and activity last told to the simulation. */
  committed: { x: number; z: number; act: PetAct };
  /** The last `calledAt` seen (a new one means: come). */
  lastCalled: number | undefined;
  callPending = false;
  /** 0.45.0: while called (world time `callUntil`), the founder's cell it is heading for; re-checked every `callCheck`. */
  callTo: [number, number] | null = null;
  callUntil = 0;
  callCheck = 0;
  /** 0.44.0: the last `playAt` seen (a new one means: go and play). */
  lastPlay: number | undefined;
  playPending = false;
  /** 0.44.0: voxels it is raised by, lying on a bed's cushion (0 on the floor). */
  bedLift = 0;
  /** 0.44.0: what it did last (most recent first), for its routine. */
  recent: PetAct[] = [];
  nextCheck = 0;
  private rng: RngState;

  constructor(id: PetId, cell: [number, number], act: PetAct, cellVoxels: number, calledAt?: number, playAt?: number) {
    this.view = new PetView(id);
    this.pos = [cell[0] * cellVoxels + cellVoxels / 2, cell[1] * cellVoxels + cellVoxels / 2];
    this.committed = { x: cell[0], z: cell[1], act };
    this.lastCalled = calledAt;
    this.lastPlay = playAt;
    this.rng = createRngState(seedOf(id), 'pet-view');
    this.view.heading = (seedOf(id) % 628) / 100;
    this.view.snapHeading();
    this.view.pose = act === 'sleep' ? 'sleep' : act === 'rest' ? 'rest' : 'sit';
  }

  roll = (): number => nextFloat(this.rng);
  /** 0.44.0: what kind of toy it is playing with now (set by the scene). */
  toyKind: string | null = null;

  get id(): PetId { return this.view.id; }

  /** Walks along the route. Returns true while moving. Paused (dt = 0): nothing changes. */
  step(dt: number, speedFactor: number): boolean {
    if (dt <= 0) return this.path.length > 0;
    const next = this.path[0];
    if (!next) return false;
    const dx = next[0] - this.pos[0], dz = next[1] - this.pos[1];
    const dist = Math.hypot(dx, dz);
    const def = this.view.def;
    const v = (this.plan?.gait === 'run' ? def.run : def.walk) * Math.min(2.5, Math.max(1, speedFactor)) * dt;
    if (dist <= v) {
      this.pos = [next[0], next[1]];
      this.path.shift();
    } else {
      this.pos = [this.pos[0] + (dx / dist) * v, this.pos[1] + (dz / dist) * v];
      this.view.heading = Math.atan2(dx, dz);
    }
    return true;
  }

  /** The pose for what it is doing now. */
  poseFor(moving: boolean, t = 0): PetPose {
    if (moving) return this.plan?.gait === 'run' ? 'run' : 'walk';
    if (t < this.view.begUntil) return 'beg';
    if (t < this.view.munchUntil) return 'eat';
    switch (this.plan?.act) {
      case 'toy': return this.plan.with || this.toyKind === 'rope' ? 'tug' : 'play';
      case 'eat': return 'eat';
      case 'watch': return 'sit';
      case 'sleep': return 'sleep';
      case 'rest': return this.view.def.kind === 'cat' || (this.plan.secs ?? 0) > 4.5 ? 'rest' : 'sit'; // a dog sits for a short rest, lies down for a longer one
      case 'stretch': return 'stretch';
      case 'visit': case 'play': return 'sit';
      case 'explore': return 'stand';
      default: return this.view.def.kind === 'dog' ? 'sit' : 'stand';
    }
  }
}
