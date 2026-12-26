import type { CustomCharacter } from '../../src/content/customCharacters';

/**
 * B8 (D-211): TEST DATA ONLY — placeholders to check that hand-made characters work. They are not characters of
 * the game: nothing in src/ imports this file, so they never reach a build (tests/sim/customCharacters.test.ts
 * checks that).
 */
export const TEST_ROSTER: CustomCharacter[] = [
  { id: 'test_one', name: 'Prueba Uno', appearance: { skin: 2, hairStyle: 3, top: 8, topColor: 1 }, skills: { tech: 6, design: 3, creativity: 4, management: 5 }, trait: 'curious' },
  { id: 'test_two', name: 'Prueba Dos', appearance: { skin: 5, hairStyle: 9 }, skills: { tech: 2, design: 7, creativity: 6, management: 2 }, trait: 'sociable' },
  // Broken on purpose (left out by the checks): a bad id, a skill out of range, an unknown personality.
  { id: 'bad id!', name: 'X', appearance: {}, skills: { tech: 3, design: 3, creativity: 3, management: 3 }, trait: 'curious' },
  { id: 'test_bad_skill', name: 'Y', appearance: {}, skills: { tech: 12, design: 3, creativity: 3, management: 3 }, trait: 'curious' },
  { id: 'test_bad_trait', name: 'Z', appearance: {}, skills: { tech: 3, design: 3, creativity: 3, management: 3 }, trait: 'grumpy' as never },
];
