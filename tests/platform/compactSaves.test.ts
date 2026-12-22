import { describe, expect, it } from 'vitest';
import { CompressedStorage, MemoryStorage } from '../../src/platform/storage';
import { SaveManager } from '../../src/platform/saveManager';
import { CODEC_MARK, compress, decompress, isCompressed } from '../../src/platform/saveCodec';
import { autoplay, autoplayCareer } from '../../src/sim/autoplay';
import { createNewGame } from '../../src/sim/state';
import { deserialize, serialize } from '../../src/sim/save/save';
import { readFileSync } from 'node:fs';

/** 0.45.0 (E3): compact saves for long games — and the absolute priority: never lose a game. */
const meta = { gameVersion: '0.45.0-test', now: () => '2026-12-22T00:00:00Z' };
const fileMeta = { gameVersion: meta.gameVersion, savedAt: meta.now() };
const small = autoplay({ seed: 2, weeksAfter: 1 }).state;
const other = autoplay({ seed: 3, weeksAfter: 1 }).state;
/** A long career: many games, a big ledger (the kind of save that filled Safari's quota). */
const long = autoplayCareer(11, 30).game.state;
const longText = serialize(long, fileMeta);

describe('the save codec', () => {
  it('restores any text exactly (unicode, empty, repetitive, random)', () => {
    const cases = ['', 'a', 'ñandú «café» 😀 \u0000\uFFFF\uD800', 'ab'.repeat(5000), longText];
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let k = 0; k < 200; k++) {
      let s = '';
      const n = Math.floor(rnd() * 500);
      for (let i = 0; i < n; i++) s += String.fromCharCode(rnd() < 0.85 ? 97 + Math.floor(rnd() * 5) : Math.floor(rnd() * 65536));
      cases.push(s);
    }
    for (const c of cases) expect(decompress(compress(c))).toBe(c);
  });

  it('writes only safe characters (no controls, no surrogates) and marks its format', () => {
    const z = compress(longText);
    expect(z.startsWith(CODEC_MARK)).toBe(true);
    for (let i = CODEC_MARK.length; i < z.length; i++) {
      const c = z.charCodeAt(i);
      expect(c >= 32 && c < 0xd800).toBe(true);
    }
  });

  it('a long game takes a fraction of the room', () => {
    const z = compress(longText);
    // Measured: about a sixth of the characters for a 30-game career.
    expect(z.length).toBeLessThan(longText.length * 0.3);
  });

  it('damaged data is refused, never half-restored', () => {
    const z = compress(longText);
    expect(() => decompress(z.slice(0, Math.floor(z.length / 2)))).toThrow();
    expect(() => decompress('{"plain": "json"}')).toThrow();
  });
});

describe('compact save slots (CompressedStorage)', () => {
  it('saves compact, loads back exactly, and keeps reading plain saves from before 0.45', () => {
    const mem = new MemoryStorage();
    // A save written by 0.44 (plain JSON) is already there.
    mem.write('auto', serialize(other, fileMeta));
    const st = new CompressedStorage(mem);
    const m = new SaveManager(st, meta);
    expect(m.load().state).toEqual(other);
    expect(m.save(small)).toBe(true);
    expect(isCompressed(mem.read('auto'))).toBe(true);
    expect(isCompressed(mem.read('auto.bak1'))).toBe(true); // the old plain save rotated into a compact backup
    expect(m.load().state).toEqual(small);
    expect(deserialize(st.read('auto.bak1')!)).toEqual(other);
  });

  it('the 0.44 fixtures (and older ones) still load through the compact storage', () => {
    for (const f of ['save-v1-released.empires', 'save-v1-pending-decision.empires']) {
      const mem = new MemoryStorage();
      mem.write('auto', readFileSync(new URL(`../fixtures/${f}`, import.meta.url), 'utf8'));
      const r = new SaveManager(new CompressedStorage(mem), meta).load();
      expect(r.state).not.toBeNull();
      expect(r.problems).toEqual([]);
    }
  });

  it('a failed or truncated compact write never destroys the good save', () => {
    for (const fault of ['fail', 'truncate'] as const) {
      const mem = new MemoryStorage();
      const m = new SaveManager(new CompressedStorage(mem), meta);
      expect(m.save(small)).toBe(true);
      mem.fault = fault;
      expect(m.save(other)).toBe(false);
      expect(m.lastError).toBe('write');
      mem.fault = 'none';
      expect(m.load().state).toEqual(small);
    }
  });

  it('a damaged compact slot is quarantined as it was and the backup is used', () => {
    const mem = new MemoryStorage();
    const m = new SaveManager(new CompressedStorage(mem), meta);
    m.save(small);
    m.save(other);
    const broken = mem.read('auto')!.slice(0, 40);
    mem.write('auto', broken);
    const r = m.load();
    expect(r.state).toEqual(small);
    expect(r.recovered).toBe(true);
    expect(mem.read('quarantine.auto')).toBeTruthy();
  });

  it('compacts older plain slots one by one, verified, and leaves quarantined copies untouched', () => {
    const mem = new MemoryStorage();
    const plainA = serialize(small, fileMeta), plainB = serialize(other, fileMeta);
    mem.write('auto', plainA);
    mem.write('auto.bak1', plainB);
    mem.write('slot.2', plainB);
    mem.write('quarantine.auto', 'not a save');
    const st = new CompressedStorage(mem);
    const m = new SaveManager(st, meta);
    expect(m.compactLegacy()).toBe(3);
    expect(isCompressed(mem.read('auto'))).toBe(true);
    expect(isCompressed(mem.read('slot.2'))).toBe(true);
    expect(mem.read('quarantine.auto')).toBe('not a save');
    expect(st.read('auto')).toBe(plainA);
    expect(st.read('slot.2')).toBe(plainB);
    expect(m.compactLegacy()).toBe(0); // idempotent
  });

  it('a slot whose compact copy cannot be written stays plain (never worse than before)', () => {
    const mem = new MemoryStorage();
    const plain = serialize(small, fileMeta);
    mem.write('auto', plain);
    const m = new SaveManager(new CompressedStorage(mem), meta);
    mem.fault = 'fail';
    expect(m.compactLegacy()).toBe(0);
    mem.fault = 'none';
    expect(mem.read('auto')).toBe(plain);
  });

  it('a long game fits where the plain one did not (a small quota, like Safari)', () => {
    // A quota that holds the plain long game once, but not with its backups and the temporary copy.
    const quota = Math.round(longText.length * 1.5);
    const plain = new MemoryStorage(); plain.quota = quota;
    const pm = new SaveManager(plain, meta);
    pm.save(long);
    expect(pm.save({ ...long, tick: long.tick + 1 })).toBe(false); // plain: no room for the second save
    const mem = new MemoryStorage(); mem.quota = quota;
    const cm = new SaveManager(new CompressedStorage(mem), meta);
    for (let i = 0; i < 4; i++) expect(cm.save({ ...long, tick: long.tick + i })).toBe(true);
    expect(cm.load().state?.tick).toBe(long.tick + 3);
    expect(mem.read('auto.bak2')).not.toBeNull(); // with room for both backups
  });

  it('out of room: the oldest backup goes (only it) so the current game is saved; if even that fails, nothing is lost', () => {
    const mem = new MemoryStorage();
    const st = new CompressedStorage(mem);
    const m = new SaveManager(st, meta);
    m.save(small); m.save(other); m.save({ ...small, tick: small.tick + 1 });
    expect(mem.read('auto.bak2')).not.toBeNull();
    const used = [...mem.m.values()].reduce((a, v) => a + v.length, 0);
    mem.quota = used + 10; // almost no room left
    const next = { ...other, tick: other.tick + 5 };
    const ok = m.save(next);
    if (ok) {
      expect(m.droppedBackup).toBe(true);
      expect(m.load().state).toEqual(next);
      expect(st.read('auto.bak1')).not.toBeNull();
    } else {
      expect(m.lastError).toBe('write');
      expect(m.load().state?.tick).toBe(small.tick + 1);
      expect(mem.read('auto.bak2')).not.toBeNull(); // put back
    }
    mem.quota = 5; // no room at all
    const before = st.read('auto');
    expect(m.save({ ...other, tick: other.tick + 9 })).toBe(false);
    expect(st.read('auto')).toBe(before);
  });

  it('import and export are unchanged: the exported file is plain JSON any version can read', () => {
    const mem = new MemoryStorage();
    const m = new SaveManager(new CompressedStorage(mem), meta);
    const file = serialize(other, fileMeta); // what «Export» writes (main.ts: serialize, not the slot)
    expect(file.trim().startsWith('{')).toBe(true);
    expect(m.importText(file)).toEqual(other);
    expect(isCompressed(mem.read('auto'))).toBe(true);
    expect(m.load().state).toEqual(other);
  });

  it('reports what each slot takes', () => {
    const mem = new MemoryStorage();
    const m = new SaveManager(new CompressedStorage(mem), meta);
    m.save(long);
    const u = m.usage();
    expect(u.find((x) => x.slot === 'auto')?.compressed).toBe(true);
    expect(u.find((x) => x.slot === 'auto')!.chars).toBeLessThan(longText.length * 0.3);
    expect(createNewGame(1).schemaVersion).toBeGreaterThan(0);
  });
});
