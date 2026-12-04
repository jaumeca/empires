/**
 * Procedural ambient music (0.33.0, block 19, D-095). Original by construction:
 * nothing is sampled or copied, every bar is composed from a few rules.
 *
 * - **Soft and repetitive enough to stay in the background:** a pad of three
 *   sine notes per bar, a bass note, and a sparse pentatonic melody (it can
 *   never sound out of key). Phrases of four bars: the third repeats the
 *   first with a small change, so the ear finds something familiar.
 * - **The studio's mood changes the music**, at bar boundaries (no cuts):
 *   calm (nobody typing), focus (people working), tense (a deadline is close),
 *   evening (the end of the working day: slower, lower, sparser).
 * - **Deterministic:** the same bar and mood always give the same notes (a
 *   hash, never `Math.random`). Not part of the simulation and never imported
 *   by it; without Web Audio the game is the same, in silence.
 */
export type Mood = 'calm' | 'focus' | 'tense' | 'evening';
export const MOODS: readonly Mood[] = ['calm', 'focus', 'tense', 'evening'];

/** A note: frequency (Hz), start offset and length (s), wave, peak gain. */
export interface MusicNote { f: number; at: number; len: number; wave: OscillatorType; gain: number; part: 'pad' | 'bass' | 'melody' }

interface MoodDef {
  bpm: number;
  /** Root of the key (MIDI note number). */
  root: number;
  /** Chord progression, as scale degrees of a major scale (0 = I, 5 = vi…), one per bar. */
  chords: number[];
  /** Chance that an eighth note of the melody sounds. */
  density: number;
  /** Melody octave offset (semitones). */
  register: number;
  gain: number;
}

/** Four moods: same family of sounds, different pace and colour. */
export const MOOD_DEFS: Record<Mood, MoodDef> = {
  calm: { bpm: 68, root: 60, chords: [0, 5, 3, 4], density: 0.28, register: 12, gain: 1 },
  focus: { bpm: 80, root: 62, chords: [0, 3, 5, 4], density: 0.42, register: 12, gain: 0.95 },
  tense: { bpm: 92, root: 57, chords: [5, 3, 0, 4], density: 0.5, register: 12, gain: 0.9 },
  evening: { bpm: 58, root: 55, chords: [0, 3, 5, 3], density: 0.18, register: 0, gain: 0.85 },
};

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
/** Major pentatonic: no semitone clashes over any chord of the progression. */
const PENTA = [0, 2, 4, 7, 9];

export const midiHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

/** Deterministic value in [0, 1) for a bar, a slot and a purpose (integer hash). */
export function musicHash(bar: number, slot: number, salt: number): number {
  let x = (bar * 374761393 + slot * 668265263 + salt * 2246822519) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

/** Seconds per bar (four beats) in a mood. */
export const barSeconds = (mood: Mood): number => (60 / MOOD_DEFS[mood].bpm) * 4;

/** The notes of one bar. `bar` counts from the start of the music. */
export function composeBar(bar: number, mood: Mood): { len: number; notes: MusicNote[] } {
  const d = MOOD_DEFS[mood];
  const beat = 60 / d.bpm;
  const len = beat * 4;
  const degree = d.chords[bar % d.chords.length]!;
  const deg = (k: number) => d.root + MAJOR[(degree + k) % 7]! + 12 * Math.floor((degree + k) / 7);
  const notes: MusicNote[] = [];
  const g = d.gain;
  // Pad: the triad, the whole bar, very soft.
  for (const k of [0, 2, 4]) notes.push({ f: midiHz(deg(k) - 12), at: 0, len: len * 0.98, wave: 'sine', gain: 0.03 * g, part: 'pad' });
  // Bass: the root on the first beat (and on the third, in focus and tense).
  notes.push({ f: midiHz(deg(0) - 24), at: 0, len: beat * 1.6, wave: 'triangle', gain: 0.07 * g, part: 'bass' });
  if (mood === 'focus' || mood === 'tense') notes.push({ f: midiHz(deg(0) - 24), at: beat * 2, len: beat * 1.2, wave: 'triangle', gain: 0.05 * g, part: 'bass' });
  // Melody: phrases of four bars; the third bar echoes the first (a motif), the fourth breathes.
  const phrase = Math.floor(bar / 4);
  const inPhrase = bar % 4;
  const source = inPhrase === 2 ? phrase * 4 : bar; // echo of the first bar of the phrase
  const density = inPhrase === 3 ? d.density * 0.5 : d.density;
  let last = -1;
  for (let slot = 0; slot < 8; slot++) {
    if (musicHash(source, slot, 1) >= density) continue;
    let step = Math.floor(musicHash(source, slot, 2) * PENTA.length);
    if (inPhrase === 2 && slot === 7) step = (step + 1) % PENTA.length; // the echo ends a little differently
    if (step === last) step = (step + 2) % PENTA.length; // avoid repeated notes
    last = step;
    const m = d.root + d.register + PENTA[step]!;
    const long = musicHash(source, slot, 3) < 0.3;
    notes.push({ f: midiHz(m), at: slot * beat * 0.5, len: beat * (long ? 1.4 : 0.7), wave: 'sine', gain: 0.045 * g, part: 'melody' });
  }
  return { len, notes };
}

/**
 * The mood of the studio right now, from what the player sees: someone is
 * typing (focus), the deadline of the game is close (tense), the working day
 * is ending (evening). Inputs are plain values so this stays testable; `typists` is how many are
 * at work on something (a game or a contract), not the keyboard of this second.
 */
export function moodFor(o: { typists: number; hour: number; daysToDeadline: number | null }): Mood {
  if (o.daysToDeadline !== null && o.daysToDeadline <= 5) return 'tense';
  if (o.hour >= 6) return 'evening';
  return o.typists > 0 ? 'focus' : 'calm';
}
