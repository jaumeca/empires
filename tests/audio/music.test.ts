import { describe, expect, it } from 'vitest';
import { barSeconds, composeBar, midiHz, MOOD_DEFS, moodFor, MOODS, musicHash } from '../../src/audio/music';
import { SoundEngine, loadPrefs } from '../../src/audio/sound';

/** 0.33.0 (D-095): procedural ambient music. */
describe('music composer', () => {
  it('is deterministic: the same bar and mood give the same notes', () => {
    for (const m of MOODS) for (const b of [0, 3, 17, 400]) expect(composeBar(b, m)).toEqual(composeBar(b, m));
    expect(musicHash(5, 2, 1)).toBe(musicHash(5, 2, 1));
  });

  it('every melody note is in the key (major pentatonic of the mood), nothing goes out of tune', () => {
    for (const m of MOODS) {
      const d = MOOD_DEFS[m];
      const allowed = [0, 2, 4, 7, 9].map((i) => midiHz(d.root + d.register + i));
      for (let b = 0; b < 64; b++) for (const n of composeBar(b, m).notes.filter((x) => x.part === 'melody')) expect(allowed.some((f) => Math.abs(f - n.f) < 1e-6)).toBe(true);
    }
  });

  it('notes fit in their bar (a little release is allowed) and are soft', () => {
    for (const m of MOODS) for (let b = 0; b < 32; b++) {
      const { len, notes } = composeBar(b, m);
      expect(len).toBeCloseTo(barSeconds(m));
      for (const n of notes) {
        expect(n.at).toBeGreaterThanOrEqual(0);
        expect(n.at).toBeLessThan(len);
        expect(n.at + n.len).toBeLessThan(len * 1.3);
        expect(n.gain).toBeLessThanOrEqual(0.08);
      }
      // Never a wall of sound: at most pad (3) + bass (2) + 8 melody notes.
      expect(notes.length).toBeLessThanOrEqual(13);
    }
  });

  it('phrases of four bars: the third bar echoes the first, the music is not one loop', () => {
    const mel = (b: number) => composeBar(b, 'focus').notes.filter((n) => n.part === 'melody').map((n) => `${n.at.toFixed(3)}:${n.f.toFixed(1)}`);
    let echoes = 0;
    let distinct = new Set<string>();
    for (let p = 0; p < 16; p++) {
      const first = mel(p * 4);
      const third = mel(p * 4 + 2);
      // Same rhythm and notes except, at most, the last one.
      if (first.length && first.slice(0, -1).join() === third.slice(0, -1).join()) echoes++;
      distinct.add(first.join());
    }
    expect(echoes).toBeGreaterThanOrEqual(12);
    expect(distinct.size).toBeGreaterThanOrEqual(10);
  });

  it('the moods sound different: pace, density and register', () => {
    const count = (m: (typeof MOODS)[number]) => { let n = 0; for (let b = 0; b < 64; b++) n += composeBar(b, m).notes.filter((x) => x.part === 'melody').length; return n / 64; };
    expect(barSeconds('evening')).toBeGreaterThan(barSeconds('calm'));
    expect(barSeconds('calm')).toBeGreaterThan(barSeconds('focus'));
    expect(barSeconds('focus')).toBeGreaterThan(barSeconds('tense'));
    expect(count('evening')).toBeLessThan(count('calm'));
    expect(count('calm')).toBeLessThan(count('tense'));
    const lowest = (m: (typeof MOODS)[number]) => Math.min(...composeBar(0, m).notes.filter((x) => x.part === 'melody' || x.part === 'pad').map((n) => n.f));
    expect(lowest('evening')).toBeLessThan(lowest('calm'));
  });

  it('the mood follows the studio: deadline close → tense, end of the day → evening, people typing → focus', () => {
    expect(moodFor({ typists: 0, hour: 2, daysToDeadline: null })).toBe('calm');
    expect(moodFor({ typists: 2, hour: 2, daysToDeadline: 20 })).toBe('focus');
    expect(moodFor({ typists: 2, hour: 6, daysToDeadline: 20 })).toBe('evening');
    expect(moodFor({ typists: 2, hour: 6, daysToDeadline: 3 })).toBe('tense');
    expect(moodFor({ typists: 0, hour: 1, daysToDeadline: 0 })).toBe('tense');
  });
});

function fakeCtx() {
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, gain: param() });
  const osc: number[] = [];
  const ctx = {
    currentTime: 0, sampleRate: 8000, state: 'running', destination: {},
    resume: async () => {},
    createGain: () => node(),
    createOscillator: () => ({ type: 'sine', frequency: param(), connect() {}, start(t: number) { osc.push(t); }, stop() {} }),
    createBiquadFilter: () => ({ type: 'lowpass', frequency: param(), Q: param(), connect() {} }),
    createBuffer: (_c: number, len: number) => { const d = new Float32Array(len); return { getChannelData: () => d }; },
    createBufferSource: () => ({ buffer: null, loop: false, connect() {}, start() {} }),
  };
  return { ctx, osc };
}
function memStorage(init?: Record<string, string>) {
  const m = new Map<string, string>(Object.entries(init ?? {}));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe('music in the sound engine', () => {
  it('schedules whole bars just ahead of the audio clock, and follows the mood from the next bar', () => {
    const f = fakeCtx();
    const e = new SoundEngine(() => f.ctx as unknown as AudioContext, memStorage(), () => 0);
    e.world(0.016, false, 0, 0, 'calm');
    expect(e.bars).toEqual([]); // no audio context yet (autoplay rules)
    e.unlock();
    e.world(0.016, false, 0, 0, 'calm');
    expect(e.bars).toEqual(['calm']);
    e.world(0.016, false, 0, 0, 'calm');
    expect(e.bars.length).toBe(1); // nothing more until the bar is about to end
    f.ctx.currentTime = barSeconds('calm') - 0.2;
    e.world(0.016, true, 2, 1, 'focus');
    expect(e.bars).toEqual(['calm', 'focus']);
  });

  it('a tab that was asleep does not get a burst of late bars', () => {
    const f = fakeCtx();
    const e = new SoundEngine(() => f.ctx as unknown as AudioContext, memStorage(), () => 0);
    e.unlock();
    e.world(0.016, true, 0, 1, 'calm');
    const before = f.osc.length;
    f.ctx.currentTime = 600;
    e.world(0.016, true, 0, 1, 'calm');
    expect(e.bars.length).toBe(2);
    expect(Math.min(...f.osc.slice(before))).toBeGreaterThanOrEqual(600);
  });

  it('silent and idle when muted or at music volume 0', () => {
    const f = fakeCtx();
    const e = new SoundEngine(() => f.ctx as unknown as AudioContext, memStorage(), () => 0);
    e.unlock();
    e.setPrefs({ music: 0 });
    e.world(0.016, true, 0, 1, 'calm');
    e.setPrefs({ music: 0.5, muted: true });
    e.world(0.016, true, 0, 1, 'calm');
    expect(e.bars).toEqual([]);
    expect(f.osc.length).toBe(0);
  });

  it('older saved preferences (without music) get the default music volume', () => {
    const p = loadPrefs(memStorage({ 'empires.audio': JSON.stringify({ master: 0.5, effects: 0.5, ambience: 0.2, muted: false }) }));
    expect(p.music).toBe(0.4);
    expect(p.master).toBe(0.5);
  });
});
