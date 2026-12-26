import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createNewGame } from '../../src/sim/state';
import { makeCandidate, hire } from '../../src/sim/systems/team';
import { CUSTOM_CHARACTERS, customCharacterProblems, validRoster } from '../../src/content/customCharacters';
import { TEST_ROSTER } from '../fixtures/customCharacters.testdata';

/** B8 (D-211): a simple place for hand-made hireable characters — none invented, test data never in the game. */
describe('hand-made characters (B8, D-211)', () => {
  it('the game ships none, and nothing in src/ reads the test data', () => {
    expect(CUSTOM_CHARACTERS.length).toBe(0);
    const files: string[] = [];
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|js)$/.test(f)) files.push(p); } };
    walk('src');
    expect(files.filter((f) => /(from|import\()\s*['"][^'"]*customCharacters\.testdata|TEST_ROSTER/.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
  it('broken entries are left out, with the reason', () => {
    expect(validRoster(TEST_ROSTER).map((c) => c.id)).toEqual(['test_one', 'test_two']);
    expect(customCharacterProblems(TEST_ROSTER[2]!)).toContain('id');
    expect(customCharacterProblems(TEST_ROSTER[3]!)).toContain('skills.tech');
    expect(customCharacterProblems(TEST_ROSTER[4]!)).toContain('trait');
  });
  it('with none, applicants are exactly as before (same random sequence)', () => {
    const a = createNewGame(5), b = createNewGame(5);
    for (let i = 0; i < 8; i++) expect(makeCandidate(a, [])).toEqual(makeCandidate(b));
  });
  it('they turn up among the applicants, once each, and can be hired', () => {
    const s = createNewGame(11);
    const seen: string[] = [];
    for (let i = 0; i < 60; i++) { const c = makeCandidate(s, TEST_ROSTER); if (c.customId) seen.push(c.customId); s.hiring.candidates = [c]; }
    expect(seen.sort()).toEqual(['test_one', 'test_two']);
    const c = makeCandidate(createNewGame(11), TEST_ROSTER);
    // A run where one comes up: its looks, skills and personality are the ones written.
    const t = createNewGame(12);
    let got = makeCandidate(t, TEST_ROSTER);
    for (let i = 0; i < 40 && got.customId !== 'test_one'; i++) got = makeCandidate(t, TEST_ROSTER);
    expect(got.name).toBe('Prueba Uno');
    expect(got.appearance.top).toBe(8);
    expect(got.baseSkills.tech).toBe(6);
    expect(got.trait).toBe('curious');
    expect(c.id).toBeTruthy();
    // Hired: the Empirian remembers who it is.
    t.hiring.candidates = [got];
    t.company.money = 1e6;
    t.office.items.push({ uid: 'desk-x', defId: 'desk_basic', x: 1, z: 1, rot: 0, mounts: { computer: 'pc_basic', chair: 'chair_basic' } } as never);
    hire(t, got.id, () => {});
    expect(t.empirians.some((e) => e.customId === 'test_one')).toBe(true);
  });
});
