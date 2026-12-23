/**
 * 0.45.0 (E2): one Empirian on screen — where it is, where it walks and how (moved out of officeScene.ts,
 * unchanged). The scene decides where each one goes; this only follows the route.
 */
import { findPath } from './navigation';
import type { EmpirianView, Pose } from './empirianView';

/** A place to go: where, facing where, in which pose. */
export interface Poi {
  x: number;
  z: number;
  heading: number;
  pose: Pose;
}

export class EmpirianActor {
  pos: [number, number];
  path: [number, number][] = [];
  target: Poi;
  targetName = 'center';
  /** 0.30.0: has it ever been shown in its place? (Created while the world is paused: appear there, not piled in the centre.) */
  placed = false;
  nextWander = 0;
  /** Cosmetic coffee break triggered by the sim's morning coffee (world time). */
  coffeeUntil = 0;
  /** Position before the editor brought it to the front. */
  savedPos?: [number, number];
  /** Last appearance applied (to notice edits). */
  appearanceKey = '';
  /** A break stays visible for a few world seconds (a 1-hour break is too short to walk at 1x). */
  breakVisual: { kind: 'drink' | 'rest' | 'chat'; until: number } | null = null;
  /** Curious: looking at a newly placed item until this world time. */
  inspectUntil = 0;
  inspectPoi: Poi | null = null;
  /** Personal rhythm of small gestures (0.18.0), world time. */
  nextGesture = 0;
  gestureN = 0;

  constructor(readonly view: EmpirianView, start: Poi) {
    this.pos = [start.x, start.z];
    this.target = start;
    this.view.heading = start.heading;
  }

  /** M2: failed routes in a row to the current wish, and when to try again (world time). */
  routeFails = 0;
  retryAt = 0;
  /** M2: the place the failures were about (a new wish starts counting from zero). */
  failName = '';
  /** M2: next world time a morning coffee may be shown as a walk (not every person every day). */
  nextCoffee = 0;
  /** M2: next world time a short break may be shown as a walk (else: a bubble at the desk). */
  nextBreak = 0;
  /** M2: chats keep their own rhythm (two people, the most visible moment of a break). */
  nextChat = 0;
  /** M2: a visit to the whiteboard lasts until this world time; the next one waits until nextBoard. */
  boardUntil = 0;
  nextBoard = 0;

  /**
   * Walks to a point of interest. No route → stays where it is, standing, and tries
   * again later (with growing waits); the caller decides what to do after a few tries.
   * Returns false when there was no route.
   */
  goTo(name: string, pois: Record<string, Poi>, blocked: Uint8Array, w: number, d: number, force = false, cost?: Uint8Array): boolean {
    const poi = pois[name];
    if (!poi || (name === this.targetName && !force)) return true;
    const path = findPath(this.pos, [poi.x, poi.z], blocked, w, d, cost);
    const here = Math.hypot(poi.x - this.pos[0], poi.z - this.pos[1]) < 1;
    if (!path.length && !here) {
      // Safe fallback: no route → stay where we are, standing, and try again later.
      this.targetName = `stay:${name}`;
      this.target = { x: this.pos[0], z: this.pos[1], heading: this.view.heading, pose: 'stand' };
      this.path = [];
      return false;
    }
    this.targetName = name;
    this.target = poi;
    this.path = path;
    return true;
  }

  /**
   * Returns true while walking. With world time stopped (dt = 0, paused) nothing
   * changes — not even where they face: a waypoint reached in the last frame
   * before the pause used to turn the heading in the first paused frame (ML.1).
   */
  step(dt: number, speedFactor: number): boolean {
    if (dt <= 0) return this.path.length > 0;
    const next = this.path[0];
    if (!next) {
      this.view.heading = this.target.heading;
      return false;
    }
    const dx = next[0] - this.pos[0];
    const dz = next[1] - this.pos[1];
    const dist = Math.hypot(dx, dz);
    const v = 17 * Math.min(2.5, Math.max(1, speedFactor)) * dt;
    if (dist <= v) {
      this.pos = [next[0], next[1]];
      this.path.shift();
      // Face the next leg now (not in a later frame).
      const after = this.path[0];
      if (after && (after[0] !== this.pos[0] || after[1] !== this.pos[1])) this.view.heading = Math.atan2(after[0] - this.pos[0], after[1] - this.pos[1]);
    } else {
      this.pos = [this.pos[0] + (dx / dist) * v, this.pos[1] + (dz / dist) * v];
      this.view.heading = Math.atan2(dx, dz);
    }
    return true;
  }
}
