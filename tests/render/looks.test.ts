import { describe, expect, it } from 'vitest';
import { buildEmpirianParts, browLook } from '../../src/render/models/empirian';
import { ACCESSORY_CHOICES, APPEARANCE_LIMITS, normalizeLooks, sanitizeAppearance } from '../../src/content/appearance';
import { BEARD_COUNT, GLASSES_COUNT, HAIR_STYLE_COUNT } from '../../src/render/palette';
import type { VoxelGrid } from '../../src/render/voxel';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { Appearance } from '../../src/sim/model/state';

/**
 * Founder looks (Prerelease 1, D-130). The hair grid is 14×19×13; the head fills
 * x 2–11, y 4–13, z 2–10 and the face decal sits at z = 11 (see buildHair).
 */
const look = (a: Partial<Appearance>): Appearance => ({ ...DEFAULT_APPEARANCE, ...a });
const hair = (a: Partial<Appearance>) => buildEmpirianParts(look(a)).hair.grid;
const filled = (g: VoxelGrid, test: (x: number, y: number, z: number) => boolean) => {
  const out: [number, number, number][] = [];
  for (let z = 0; z < g.sz; z++) for (let y = 0; y < g.sy; y++) for (let x = 0; x < g.sx; x++) if (g.get(x, y, z) && test(x, y, z)) out.push([x, y, z]);
  return out;
};
const EYES = (x: number, y: number, z: number) => z === 11 && (y === 8 || y === 9) && [4, 5, 9, 10].includes(x);
const MOUTH = (x: number, y: number, z: number) => z === 11 && (y === 5 || y === 6) && (x === 6 || x === 7);
/** Below the chin (head y < 0) and inside the torso's footprint: would go through the chest. */
const IN_TORSO = (x: number, y: number, z: number) => y < 4 && x >= 3 && x <= 10 && z >= 4 && z <= 8;

describe('founder looks (D-130)', () => {
  it('every hair style, accessory, beard and glasses builds, and stays in its grid', () => {
    for (let hs = 0; hs < HAIR_STYLE_COUNT; hs++)
      for (let accessory = 0; accessory < APPEARANCE_LIMITS.accessory; accessory++)
        for (let beard = 0; beard < BEARD_COUNT; beard++) {
          const g = hair({ hairStyle: hs, accessory, beard, glasses: (hs + beard) % GLASSES_COUNT });
          if (hs !== 8 || accessory || beard || (hs + beard) % GLASSES_COUNT) expect(g.count(), `${hs}/${accessory}/${beard}`).toBeGreaterThan(0);
        }
  });
  it('bald is bald: no hair at all', () => {
    expect(hair({ hairStyle: 8, accessory: 0 }).count()).toBe(0);
  });
  it('nothing covers the eyes except sunglasses (and the frame of the classic glasses)', () => {
    for (let hs = 0; hs < HAIR_STYLE_COUNT; hs++)
      for (const accessory of ACCESSORY_CHOICES)
        for (let beard = 0; beard < BEARD_COUNT; beard++)
          for (const glasses of [0, 2, 4]) expect(filled(hair({ hairStyle: hs, accessory, beard, glasses }), EYES), `${hs}/${accessory}/${beard}/${glasses}`).toEqual([]);
    expect(filled(hair({ glasses: 3 }), EYES).length).toBe(8);
  });
  it('beards leave the mouth visible (the legacy full beard keeps its old look)', () => {
    for (let beard = 0; beard < BEARD_COUNT; beard++) {
      const open = filled(hair({ beard }), MOUTH);
      if (beard === 4) expect(open.length).toBeLessThanOrEqual(2);
      else expect(open, `beard ${beard}`).toEqual([]);
    }
  });
  it('no hair, beard or accessory goes through the torso, from any angle', () => {
    for (let hs = 0; hs < HAIR_STYLE_COUNT; hs++)
      for (const accessory of ACCESSORY_CHOICES)
        for (let beard = 0; beard < BEARD_COUNT; beard++) expect(filled(hair({ hairStyle: hs, accessory, beard }), IN_TORSO), `${hs}/${accessory}/${beard}`).toEqual([]);
  });
  it('a cap or beanie hides the top of the hair (nothing pokes through it)', () => {
    for (let hs = 0; hs < HAIR_STYLE_COUNT; hs++)
      for (const accessory of [3, 6]) {
        const capped = hair({ hairStyle: hs, accessory, hairColor: 0 });
        const hairCol = hair({ hairStyle: 1, hairColor: 0 }).get(7, 15, 6); // a hair voxel on top of the head
        expect(hairCol).toBeGreaterThan(0);
        // Above the brim (head y ≥ 9), on top, only hat colours.
        expect(filled(capped, (x, y, z) => y >= 14 && capped.get(x, y, z) === hairCol), `${hs}/${accessory}`).toEqual([]);
      }
  });
  it('legacy accessories (glasses, beard, both) look exactly as before', () => {
    const same = (a: VoxelGrid, b: VoxelGrid) => expect(Array.from(a.data)).toEqual(Array.from(b.data));
    same(hair({ accessory: 1 }), hair({ glasses: 1 }));
    same(hair({ accessory: 4 }), hair({ beard: 4 }));
    same(hair({ accessory: 5 }), hair({ glasses: 1, beard: 4 }));
  });
  it('the beard can have its own colour; 0 = like the hair', () => {
    const base = hair({ beard: 4, hairColor: 2 });
    expect(Array.from(hair({ beard: 4, hairColor: 2, beardColor: 3 }).data)).toEqual(Array.from(base.data));
    expect(Array.from(hair({ beard: 4, hairColor: 2, beardColor: 7 }).data)).not.toEqual(Array.from(base.data));
  });
  it('brows: shape from the looks, colour from the hair', () => {
    expect(browLook(look({ brows: 2, hairColor: 5 }))).toEqual({ brows: 2, browColor: expect.any(Number) });
    expect(browLook(look({})).brows).toBe(0);
    expect(browLook(look({ hairColor: 1 })).browColor).not.toBe(browLook(look({ hairColor: 6 })).browColor);
  });
});

describe('looks in the simulation (D-130)', () => {
  it('normalizeLooks moves legacy glasses/beard to their slots and is idempotent', () => {
    expect(normalizeLooks(look({ accessory: 5 }))).toMatchObject({ accessory: 0, glasses: 1, beard: 4 });
    expect(normalizeLooks(look({ accessory: 1, glasses: 2 }))).toMatchObject({ accessory: 0, glasses: 2 });
    const a = look({ accessory: 3, beard: 6 });
    expect(normalizeLooks(a)).toBe(a);
    const n = normalizeLooks(look({ accessory: 4 }));
    expect(normalizeLooks(n)).toEqual(n);
  });
  it('sanitize: out-of-range and missing fields become 0', () => {
    const s = sanitizeAppearance({ skin: 1, hairStyle: 13, beard: 99, brows: -1, glasses: 2.5, beardColor: 12 } as Partial<Appearance>);
    expect(s).toMatchObject({ hairStyle: 13, beard: 0, brows: 0, glasses: 0, beardColor: 12, accessory: 0 });
  });
  it('the founder keeps the new looks through setup, save and load', () => {
    const g = createNewGame(7);
    const looks = look({ hairStyle: 11, beard: 5, beardColor: 4, brows: 3, glasses: 2, accessory: 9, top: 6 });
    const f = g.empirians[0]!;
    f.appearance = sanitizeAppearance(looks);
    const back = deserialize(serialize(g, { gameVersion: 'test', savedAt: '2026-12-19T00:00:00Z' }));
    expect(back.empirians[0]!.appearance).toEqual(f.appearance);
  });
  it('an older save without the new fields loads unchanged and renders as before', () => {
    const g = createNewGame(8);
    g.empirians[0]!.appearance = { skin: 1, hairStyle: 3, hairColor: 2, top: 1, topColor: 2, pantsColor: 1, accessory: 5 };
    const back = deserialize(serialize(g, { gameVersion: '0.39.0', savedAt: '2026-12-01T00:00:00Z' }));
    const a = back.empirians[0]!.appearance;
    expect(a.accessory).toBe(5);
    expect(a.beard).toBeUndefined();
    expect(Array.from(buildEmpirianParts(a).hair.grid.data)).toEqual(Array.from(buildEmpirianParts({ ...a, accessory: 0, glasses: 1, beard: 4 }).hair.grid.data));
  });
});
