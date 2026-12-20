import { describe, expect, it } from 'vitest';
import { chairModel, computerModel, itemModel } from '../../src/render/models/catalogModels';
import { personalItem } from '../../src/render/models/personal';
import type { VoxelGrid } from '../../src/render/voxel';
import { ITEMS } from '../../src/content/officeItems';

/**
 * 0.18.0: the personal thing on each desk sits on the desktop and never
 * overlaps the monitor, keyboard, mug, lamp or chair, whatever computer is
 * mounted and whoever owns the desk.
 */
type Part = { grid: VoxelGrid; at: [number, number, number] };
const cells = (parts: Part[]) => {
  const set = new Set<string>();
  for (const { grid: g, at } of parts) for (let x = 0; x < g.sx; x++) for (let y = 0; y < g.sy; y++) for (let z = 0; z < g.sz; z++) if (g.get(x, y, z)) set.add(`${x + at[0]},${y + at[1]},${z + at[2]}`);
  return set;
};
const DESKS = ITEMS.filter((d) => d.category === 'desk');
// M3: every computer model in the catalogue.
const PCS = ITEMS.filter((d) => d.category === 'computer').map((d) => d.id);
const TRAITS = [undefined, 'perfectionist', 'curious', 'sociable', 'night_owl'] as const;

describe('personal items on desks (0.18.0)', () => {
  for (const d of DESKS) {
    it(`${d.id}: fits next to every computer, for every owner`, () => {
      const model = itemModel(d.model);
      const a = model.anchor!;
      expect(a.personal).toBeDefined();
      expect(a.mug).toBeDefined();
      for (const pc of PCS) {
        const others = cells([
          ...model.parts,
          ...computerModel(pc).parts.map((p) => ({ grid: p.grid, at: [p.at[0] + a.monitorX, p.at[1], p.at[2]] as [number, number, number] })),
          ...chairModel('chair_ergo').map((p) => ({ grid: p.grid, at: [p.at[0] + a.chairX, p.at[1], p.at[2]] as [number, number, number] })),
        ]);
        for (const tr of TRAITS) {
          const mine = cells([{ grid: personalItem(tr), at: a.personal! }]);
          const clash = [...mine].filter((c) => others.has(c));
          expect(clash, `${d.id} + ${pc} + ${tr}`).toEqual([]);
          // Resting on the desktop: something directly under its lowest layer.
          const bottom = [...mine].filter((c) => Number(c.split(',')[1]) === a.personal![1]);
          expect(bottom.some((c) => { const [x, , z] = c.split(','); return others.has(`${x},${a.personal![1] - 1},${z}`); }), `${d.id} ${tr} floats`).toBe(true);
        }
      }
    });
  }
});

/**
 * Prerelease 1 (D-133): the objects a player puts on a desk (two slots) never
 * overlap the computer, keyboard, mug, lamp, chair, the team pennant or each
 * other, and rest on the desktop.
 */
describe('chosen desk objects (D-133)', () => {
  it('every object model exists, and there is a colour for every mat', async () => {
    const { DESK_DECOR, DESK_MATS } = await import('../../src/content/deskDecor');
    const { deskObject, DESK_MAT_COLORS } = await import('../../src/render/models/personal');
    for (const o of DESK_DECOR) expect(deskObject(o.id).count(), o.id).toBeGreaterThan(0);
    expect(DESK_MAT_COLORS.length).toBe(DESK_MATS);
  });
  for (const d of DESKS) {
    it(`${d.id}: any two objects fit next to every computer, on the desktop`, async () => {
      const { DESK_DECOR } = await import('../../src/content/deskDecor');
      const { deskObjectsPlaced, teamPennant, deskMat, deskMatAt } = await import('../../src/render/models/personal');
      const model = itemModel(d.model);
      const a = model.anchor!;
      const width = model.parts[0]!.grid.sx, depth = model.parts[0]!.grid.sz;
      for (const pc of PCS) {
        const others = cells([
          ...model.parts,
          ...computerModel(pc).parts.map((p) => ({ grid: p.grid, at: [p.at[0] + a.monitorX, p.at[1], p.at[2]] as [number, number, number] })),
          ...chairModel('chair_ergo').map((p) => ({ grid: p.grid, at: [p.at[0] + a.chairX, p.at[1], p.at[2]] as [number, number, number] })),
          { grid: teamPennant(), at: [Math.round(a.mug![0] - 3.5), 10, 1] },
        ]);
        for (const x of DESK_DECOR) for (const y of DESK_DECOR) {
          if (x.id === y.id) continue;
          const placed = deskObjectsPlaced(a, [x.id, y.id]);
          expect(placed.length).toBe(2);
          const A = cells([placed[0]!]), B = cells([placed[1]!]);
          expect([...A].filter((c) => others.has(c) || B.has(c)), `${d.id} ${pc} A=${x.id}`).toEqual([]);
          expect([...B].filter((c) => others.has(c)), `${d.id} ${pc} B=${y.id}`).toEqual([]);
          for (const c of [...A, ...B]) { const [cx, , cz] = c.split(',').map(Number); expect(cx! >= 0 && cz! >= 0 && cx! < width && cz! < depth, `${d.id} ${x.id}/${y.id} off the desk`).toBe(true); }
        }
      }
      // The mat lies flat on the desktop, inside it.
      const mat = deskMat(1, 9, 5), at = deskMatAt(a.monitorX);
      expect(at[0] + mat.sx).toBeLessThanOrEqual(width);
      expect(at[2] + mat.sz).toBeLessThanOrEqual(depth);
    });
  }
});
