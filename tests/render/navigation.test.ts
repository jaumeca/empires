import { describe, expect, it } from 'vitest';
import { CELL, findPath, nearestStandingCell, reachableCells, retryDelay, MAX_ROUTE_FAILS, SEAT_COST } from '../../src/render/navigation';
import { createNewGame } from '../../src/sim/state';
import { applyLayout } from '../../src/sim/systems/layouts';
import { blockedCells, useSpot, getItemDef } from '../../src/sim/systems/office';

const c = (x: number, z: number): [number, number] => [x * CELL + CELL / 2, z * CELL + CELL / 2];
const cellsOf = (path: [number, number][]) => path.map(([x, z]) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);

describe('M2 navigation (pure)', () => {
  it('goes around a costly cell (someone else\'s chair) when there is room', () => {
    const w = 7, d = 3;
    const blocked = new Uint8Array(w * d);
    const cost = new Uint8Array(w * d);
    cost[3 + 1 * w] = SEAT_COST; // the straight line passes over a chair
    const path = findPath(c(0, 1), c(6, 1), blocked, w, d, cost);
    expect(cellsOf(path)).not.toContain('3,1');
    expect(path[path.length - 1]).toEqual(c(6, 1));
  });

  it('walks over a costly cell when it is the only way (a narrow aisle never stops anyone)', () => {
    const w = 7, d = 3;
    const blocked = new Uint8Array(w * d);
    for (let x = 0; x < w; x++) { blocked[x] = 1; blocked[x + 2 * w] = 1; } // a one-cell corridor
    const cost = new Uint8Array(w * d);
    cost[3 + w] = SEAT_COST;
    const path = findPath(c(0, 1), c(6, 1), blocked, w, d, cost);
    expect(cellsOf(path)).toContain('3,1');
  });

  it('never crosses furniture; a blocked start walks out of the piece instead of jumping', () => {
    const w = 6, d = 4;
    const blocked = new Uint8Array(w * d);
    for (const [x, z] of [[1, 1], [2, 1], [1, 2], [2, 2]]) blocked[x! + z! * w] = 1;
    // Start inside the block (furniture was placed where they stood).
    const path = findPath(c(1, 1), c(5, 3), blocked, w, d);
    expect(path.length).toBeGreaterThan(0);
    const cells = cellsOf(path);
    // After leaving the block, never enters it again.
    const firstFree = cells.findIndex((k) => !['1,1', '2,1', '1,2', '2,2'].includes(k));
    expect(cells.slice(firstFree).some((k) => ['1,1', '2,1', '1,2', '2,2'].includes(k))).toBe(false);
    // From a free start, the block is never crossed.
    const around = findPath(c(0, 1), c(3, 1), blocked, w, d);
    expect(cellsOf(around).slice(0, -1).some((k) => ['1,1', '2,1', '1,2', '2,2'].includes(k))).toBe(false);
  });

  it('reachable cells and standing spots: never furniture, never a chair, never on someone', () => {
    const w = 5, d = 3;
    const blocked = new Uint8Array(w * d);
    blocked[2] = blocked[2 + w] = blocked[2 + 2 * w] = 1; // a wall splits the room
    const reach = reachableCells(c(0, 0), blocked, w, d);
    expect(reach[4]).toBe(0);
    expect(reach[0]).toBe(1);
    const avoid = new Uint8Array(w * d);
    avoid[1 + w] = 1; // a chair
    const spot = nearestStandingCell(...c(1, 1), blocked, w, d, { avoid, taken: [c(1, 0)], reach });
    expect(spot).not.toEqual(c(1, 1)); // the chair
    expect(spot).not.toEqual(c(1, 0)); // someone is there
    expect(blocked[Math.floor(spot![0] / CELL) + Math.floor(spot![1] / CELL) * w]).toBe(0);
    expect(reach[Math.floor(spot![0] / CELL) + Math.floor(spot![1] / CELL) * w]).toBe(1);
  });

  it('retries wait longer each time, capped, and give up after a few tries', () => {
    expect(retryDelay(1)).toBeLessThan(retryDelay(2));
    expect(retryDelay(2)).toBeLessThan(retryDelay(3));
    expect(retryDelay(20)).toBe(8);
    expect(MAX_ROUTE_FAILS).toBeGreaterThanOrEqual(2);
  });

  it('every desk chair is reachable from the door side in every layout and building', () => {
    let checked = 0;
    for (const size of ['room', 'studio', 'hq', 'campus'] as const) {
      for (const layout of ['zones', 'open', 'walls'] as const) {
        const s = createNewGame(5);
        const dims = { room: [12, 9], studio: [17, 13], hq: [23, 17], campus: [29, 19] }[size]!;
        s.office.size = size; s.office.w = dims[0]!; s.office.d = dims[1]!;
        for (let i = 0; i < 6; i++) s.office.items.push({ uid: `extra-${i}`, defId: 'desk_basic', x: 0, z: 0, rot: 0 });
        const err = applyLayout(s.office, layout);
        if (err) continue; // does not fit this building
        const blocked = blockedCells(s.office);
        // Start from a free cell (any) and reach every chair.
        let start: [number, number] | null = null;
        for (let k = 0; k < blocked.length && !start; k++) if (!blocked[k]) start = c(k % s.office.w, Math.floor(k / s.office.w));
        for (const it of s.office.items) {
          if (getItemDef(it.defId).category !== 'desk') continue;
          const sp = useSpot(it)!;
          const p = findPath(start!, [sp.vx, sp.vz], blocked, s.office.w, s.office.d);
          const here = Math.hypot(sp.vx - start![0], sp.vz - start![1]) < 1;
          expect(p.length > 0 || here, `${size}/${layout} desk ${it.uid}`).toBe(true);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(40);
  });
});
