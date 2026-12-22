import { describe, expect, it } from 'vitest';
import { petParts } from '../../src/render/models/pets';
import { P } from '../../src/render/palette';
import { PETS } from '../../src/content/pets';
import type { VoxelGrid } from '../../src/render/voxel';

/** 0.43.0 (D-153): the pet models, made of parts that can move. */
const colours = (g: VoxelGrid) => { const s = new Set<number>(); for (let x = 0; x < g.sx; x++) for (let y = 0; y < g.sy; y++) for (let z = 0; z < g.sz; z++) { const c = g.get(x, y, z); if (c) s.add(c); } return s; };
const height = (id: (typeof PETS)[number]['id']) => { const p = petParts(id); return p.rig.legH + p.rig.headY + p.head.grid.sy - p.head.origin[1]; };

describe('pet models', () => {
  it('every pet has a body, head, tail and legs with voxels in them', () => {
    for (const { id } of PETS) {
      const p = petParts(id);
      for (const part of [p.body, p.head, p.tail, p.legF, p.legB]) expect(part.grid.count(), id).toBeGreaterThan(0);
    }
  });
  it('Lucky is a bit bigger than Nico (as the owner asked)', () => {
    expect(height('lucky')).toBeGreaterThan(height('nico'));
    expect(petParts('lucky').rig.bodyL).toBeGreaterThan(petParts('nico').rig.bodyL);
  });
  it('Nico is caramel curls; Garfield is orange and white with no dark stripes', () => {
    expect([...colours(petParts('nico').body.grid)].every((c) => [P.poodle, P.poodleLight, P.poodleDark].includes(c))).toBe(true);
    const g = petParts('garfield');
    for (const part of [g.body, g.head, g.tail]) expect(colours(part.grid).has(P.catOrangeDark)).toBe(false);
    expect(colours(g.body.grid).has(P.white)).toBe(true);
  });
  it('Bigotes has white whiskers', () => {
    expect(colours(petParts('bigotes').head.grid).has(P.white)).toBe(true);
  });
});
