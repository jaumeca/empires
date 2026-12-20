/**
 * M2 (0.42.0): how the Empirians move around the office — pure grid logic, no Three.js,
 * no DOM (unit-tested in tests/render/navigation.test.ts).
 *
 * The office grid has cells of 6 voxels. Furniture cells are blocked: nobody walks
 * through a desk, a dispenser or a wall. On top of that, some free cells are
 * "expensive" (another person's chair, someone standing still): routes go around
 * them when they can, and through them only when there is no other way, so a narrow
 * aisle never stops anyone for good.
 */

export const CELL = 6;

/** Extra cost of walking over another person's seat (they may be sitting there). */
export const SEAT_COST = 6;
/** Extra cost of walking over a cell where someone is standing still. */
export const IDLE_COST = 4;
/** Extra cost of each step needed to get out of a blocked cell (only from a blocked start). */
const ESCAPE_COST = 8;

/** Small binary heap of [priority, cell] (the grid is at most a few hundred cells). */
class Heap {
  private items: [number, number][] = [];
  get size(): number { return this.items.length; }
  push(p: number, v: number): void {
    const a = this.items;
    a.push([p, v]);
    let i = a.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (a[up]![0] <= a[i]![0]) break;
      [a[up], a[i]] = [a[i]!, a[up]!];
      i = up;
    }
  }
  pop(): [number, number] {
    const a = this.items;
    const top = a[0]!;
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l]![0] < a[m]![0]) m = l;
        if (r < a.length && a[r]![0] < a[m]![0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i]!, a[m]!];
        i = m;
      }
    }
    return top;
  }
}

export const cellOf = (v: number, max: number): number => Math.max(0, Math.min(max - 1, Math.floor(v / CELL)));

/**
 * Shortest route over the office grid (4 neighbours), in floor voxels, ending on the
 * exact target. The target cell may be blocked (you sit *in* a sofa). `cost` adds a
 * per-cell price (seats of others, people standing). If the start cell itself is
 * blocked (furniture was placed where someone stood), the route first walks out of
 * that piece — the only way out, never a jump. Unreachable target → [] (callers
 * fall back safely; nobody walks through furniture to get there).
 */
export function findPath(from: [number, number], to: [number, number], blocked: Uint8Array, w: number, d: number, cost?: Uint8Array): [number, number][] {
  const sx = cellOf(from[0], w), sz = cellOf(from[1], d), tx = cellOf(to[0], w), tz = cellOf(to[1], d);
  const idx = (x: number, z: number) => x + z * w;
  const start = idx(sx, sz), goal = idx(tx, tz);
  const dist = new Float64Array(w * d).fill(Infinity);
  const prev = new Int32Array(w * d).fill(-2);
  dist[start] = 0;
  prev[start] = -1;
  const heap = new Heap();
  heap.push(0, start);
  while (heap.size) {
    const [dc, c] = heap.pop();
    if (dc > dist[c]!) continue;
    if (c === goal) break;
    const x = c % w, z = Math.floor(c / w);
    const inBlock = !!blocked[c] && c !== goal;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= w || nz >= d) continue;
      const k = idx(nx, nz);
      let step = 1 + (cost?.[k] ?? 0);
      if (blocked[k] && k !== goal) {
        // Only to get out of the piece we are standing in (a blocked start, chained).
        if (!inBlock) continue;
        step += ESCAPE_COST;
      }
      const nd = dc + step;
      if (nd < dist[k]!) {
        dist[k] = nd;
        prev[k] = c;
        heap.push(nd, k);
      }
    }
  }
  if (prev[goal] === -2) return [];
  const path: [number, number][] = [];
  for (let c = goal; c !== -1; c = prev[c]!) path.unshift([(c % w) * CELL + CELL / 2, Math.floor(c / w) * CELL + CELL / 2]);
  path.shift(); // drop the starting cell centre
  path.pop(); // replace the last cell centre by the exact target
  path.push(to);
  return path;
}

/** Cells reachable on foot from a point (blocked start: after walking out of it). */
export function reachableCells(from: [number, number], blocked: Uint8Array, w: number, d: number): Uint8Array {
  const seen = new Uint8Array(w * d);
  const start = cellOf(from[0], w) + cellOf(from[1], d) * w;
  const queue = [start];
  seen[start] = 1;
  for (let qi = 0; qi < queue.length; qi++) {
    const c = queue[qi]!;
    const x = c % w, z = Math.floor(c / w);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= w || nz >= d) continue;
      const k = nx + nz * w;
      if (seen[k] || (blocked[k] && !blocked[c])) continue;
      seen[k] = 1;
      queue.push(k);
    }
  }
  // Blocked cells are never a place to stand.
  for (let i = 0; i < seen.length; i++) if (blocked[i]) seen[i] = 0;
  return seen;
}

/**
 * The free floor cell closest to (vx, vz) that is reachable, not blocked, not a seat
 * (`avoid`), and not too close to anyone else's spot (`taken`, voxels). Null if none.
 */
export function nearestStandingCell(
  vx: number, vz: number, blocked: Uint8Array, w: number, d: number,
  opts: { avoid?: Uint8Array; taken?: [number, number][]; reach?: Uint8Array; gap?: number } = {},
): [number, number] | null {
  const gap = opts.gap ?? 4.5;
  let best: [number, number] | null = null;
  let bestD = Infinity;
  for (let z = 0; z < d; z++)
    for (let x = 0; x < w; x++) {
      const k = x + z * w;
      if (blocked[k] || opts.avoid?.[k] || (opts.reach && !opts.reach[k])) continue;
      const cx = x * CELL + CELL / 2, cz = z * CELL + CELL / 2;
      if (opts.taken?.some(([ox, oz]) => Math.hypot(ox - cx, oz - cz) < gap)) continue;
      const dd = (cx - vx) ** 2 + (cz - vz) ** 2;
      if (dd < bestD) { bestD = dd; best = [cx, cz]; }
    }
  return best;
}

/** Waiting before the next try after `fails` failed routes (world seconds, capped). */
export function retryDelay(fails: number): number {
  return Math.min(8, 0.75 * 2 ** Math.max(0, fails - 1));
}

/** After this many failed routes to the same place, give up on it and do something else. */
export const MAX_ROUTE_FAILS = 3;
