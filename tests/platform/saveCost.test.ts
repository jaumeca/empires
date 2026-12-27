import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

/**
 * D-219: one save of a long game used to compress the same text four times and decompress it four
 * times (≈200 ms in the browser: a visible stutter at every autosave). It must now pack the new text
 * once and reuse what it already knows — while keeping every check that protects the game.
 */
const calls = { compress: 0, decompress: 0 };
vi.mock('../../src/platform/saveCodec', async (orig) => {
  const real = await orig<typeof import('../../src/platform/saveCodec')>();
  return {
    ...real,
    compress: (t: string) => { calls.compress++; return real.compress(t); },
    decompress: (t: string) => { calls.decompress++; return real.decompress(t); },
  };
});

const { CompressedStorage, MemoryStorage } = await import('../../src/platform/storage');
const { SaveManager } = await import('../../src/platform/saveManager');
const { deserialize } = await import('../../src/sim/save/save');
const { isCompressed } = await import('../../src/platform/saveCodec');

const meta = { gameVersion: 'test', now: () => '2026-12-27T00:00:00Z' };
const year9 = deserialize(readFileSync('tests/fixtures/save-v15-0.45-year9.empires', 'utf8'));
const later = (n: number) => { const s = structuredClone(year9); s.day += n; s.tick += n * 8; return s; };

describe('the cost of one save (D-219)', () => {
  it('a save packs the new text once and decompresses at most once', () => {
    const m = new SaveManager(new CompressedStorage(new MemoryStorage()), meta);
    for (let i = 1; i <= 3; i++) expect(m.save(later(i))).toBe(true);
    calls.compress = 0; calls.decompress = 0;
    expect(m.save(later(4))).toBe(true);
    expect(calls.compress).toBe(1);
    expect(calls.decompress).toBeLessThanOrEqual(1);
  });

  it('after loading, the first save still costs little and rotates the backups correctly', () => {
    const mem = new MemoryStorage();
    const m1 = new SaveManager(new CompressedStorage(mem), meta);
    for (let i = 1; i <= 3; i++) m1.save(later(i));
    // A new session: nothing is remembered yet.
    const m2 = new SaveManager(new CompressedStorage(mem), meta);
    expect(m2.load().state?.day).toBe(year9.day + 3);
    calls.compress = 0;
    expect(m2.save(later(4))).toBe(true);
    expect(calls.compress).toBe(1); // the backups move as they are, never packed again
    const days = ['auto', 'auto.bak1', 'auto.bak2'].map((s) => deserialize(new CompressedStorage(mem).read(s)!).day - year9.day);
    expect(days).toEqual([4, 3, 2]);
    expect(['auto', 'auto.bak1', 'auto.bak2'].every((s) => isCompressed(mem.read(s)))).toBe(true);
  });

  it('still refuses a truncated write and keeps the previous game', () => {
    const mem = new MemoryStorage();
    const m = new SaveManager(new CompressedStorage(mem), meta);
    m.save(later(1));
    const before = mem.read('auto');
    mem.fault = 'truncate';
    expect(m.save(later(2))).toBe(false);
    mem.fault = 'none';
    expect(mem.read('auto')).toBe(before);
    expect(new SaveManager(new CompressedStorage(mem), meta).load().state?.day).toBe(year9.day + 1);
  });

  it('a slot changed behind its back (another tab) is read for what it is, not from memory', () => {
    const mem = new MemoryStorage();
    const st = new CompressedStorage(mem);
    const m = new SaveManager(st, meta);
    m.save(later(1));
    // Another tab of the game writes its own save into the same slot.
    new SaveManager(new CompressedStorage(mem), meta).save(later(9));
    expect(deserialize(st.read('auto')!).day).toBe(year9.day + 9);
    expect(m.save(later(2))).toBe(true);
    expect(deserialize(st.read('auto.bak1')!).day).toBe(year9.day + 9);
  });
});

/** The first version of the encoder, kept here as the reference: the faster one must write the same. */
function compressV1(text: string, real: typeof import('../../src/platform/saveCodec')): string {
  // Rebuilt from the stored format: same dictionary rules, string keys.
  const dict = new Map<string, number>();
  let size = 2;
  const bits: number[] = [];
  const width = (n: number) => { let w = 1; while ((1 << w) < n) w++; return w; };
  const put = (v: number, b: number) => { for (let i = b - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  let w = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (!dict.has(c)) {
      if (w) { put(dict.get(w)!, width(size)); dict.set(w + c, size++); }
      put(0, width(size)); put(c.charCodeAt(0), 16); dict.set(c, size++); w = ''; continue;
    }
    const wc = w + c;
    if (dict.has(wc)) { w = wc; continue; }
    put(dict.get(w)!, width(size)); dict.set(wc, size++); w = c;
  }
  if (w) { put(dict.get(w)!, width(size)); size++; }
  put(1, width(size));
  let s = '';
  for (let i = 0; i < bits.length; i += 15) {
    let v = 0;
    for (let k = 0; k < 15; k++) v = (v << 1) | (bits[i + k] ?? 0);
    s += String.fromCharCode(v + 32);
  }
  return real.CODEC_MARK + s;
}

describe('the faster encoder (D-219)', () => {
  it('writes exactly what the first version wrote, so every save stays readable both ways', async () => {
    const real = await vi.importActual<typeof import('../../src/platform/saveCodec')>('../../src/platform/saveCodec');
    const cases = ['', 'a', 'aaaa', 'abababab', 'ñandú «café» 😀 \u0000\uFFFF\uD800', 'ab'.repeat(3000),
      readFileSync('tests/fixtures/save-v15-0.45-year9.empires', 'utf8').slice(0, 60000)];
    let seed = 11;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let k = 0; k < 150; k++) {
      let s = '';
      const n = Math.floor(rnd() * 400);
      for (let i = 0; i < n; i++) s += String.fromCharCode(rnd() < 0.85 ? 97 + Math.floor(rnd() * 4) : Math.floor(rnd() * 65536));
      cases.push(s);
    }
    for (const c of cases) {
      const packed = real.compress(c);
      expect(packed).toBe(compressV1(c, real));
      expect(real.decompress(packed)).toBe(c);
    }
  });
});
