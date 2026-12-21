import { describe, expect, it } from 'vitest';
import { MemoryStorage, type SaveStorage } from '../../src/platform/storage';
import { SaveManager } from '../../src/platform/saveManager';
import { deserialize, SaveError, serialize } from '../../src/sim/save/save';
import type { GameState } from '../../src/sim/model/state';
import { readFileSync } from 'node:fs';

/**
 * 0.43.0: moving a game between devices. The file is the only thing that travels: everything
 * the game needs must be inside it, and the same file must give the same game anywhere.
 * (The browser side — file picker, share sheet, three isolated browsers — is tools/e2e/transfer.cjs.)
 */
const meta = (v: string) => ({ gameVersion: v, now: () => '2026-12-21T10:00:00Z' });
const code = (f: () => unknown) => { try { f(); return null; } catch (e) { return e instanceof SaveError ? e.code : String(e); } };

/** Storage with a size limit, like Safari's small localStorage. */
class QuotaStorage implements SaveStorage {
  readonly m = new Map<string, string>();
  constructor(private readonly limit: number) {}
  private used(except?: string) { let n = 0; for (const [k, v] of this.m) if (k !== except) n += v.length; return n; }
  read(slot: string) { return this.m.get(slot) ?? null; }
  write(slot: string, data: string) { if (this.used(slot) + data.length > this.limit) return false; this.m.set(slot, data); return true; }
  remove(slot: string) { this.m.delete(slot); }
}

let advanced: GameState | null = null;
async function advancedGame(): Promise<GameState> {
  if (advanced) return advanced;
  const { career, STRATEGIES } = await import('../../tools/sim-runner/careers');
  // Six years of a studio: a team, games, research, contracts, office moves, loans, HR history…
  advanced = career(1500, STRATEGIES.find((s) => s.name.startsWith('K '))!, 365 * 6).state as GameState;
  return advanced;
}

describe('moving a game between devices (0.43.0)', () => {
  it('a six-year game survives export → import unchanged, with everything that makes it the same game', async () => {
    const s = await advancedGame();
    expect(s.projects.filter((p) => p.result).length).toBeGreaterThan(10);
    expect(s.empirians.length).toBeGreaterThan(2);
    const file = serialize(s, { gameVersion: '0.43.0', savedAt: 'x' });
    const back = deserialize(file);
    expect(back).toEqual(s);
    // The pieces the player cares about, one by one.
    expect(back.company).toEqual(s.company);
    expect(back.empirians).toEqual(s.empirians);
    expect(back.office).toEqual(s.office);
    expect(back.company.tech).toEqual(s.company.tech);
    expect(back.progress).toEqual(s.progress);
    expect([back.day, back.tick, back.seed]).toEqual([s.day, s.tick, s.seed]);
    // The random state travels too: both copies go on to play exactly the same future.
    expect(back.rng).toEqual(s.rng);
  }, 300000);

  it('importing and exporting again and again never alters the game (byte for byte)', async () => {
    const s = await advancedGame();
    const first = serialize(s, { gameVersion: '0.43.0', savedAt: 'x' });
    let text = first;
    for (let i = 0; i < 5; i++) {
      const device = new SaveManager(new MemoryStorage(), meta('0.43.0'));
      const st = device.importText(text);
      text = serialize(st, { gameVersion: '0.43.0', savedAt: 'x' });
    }
    expect(text).toBe(first);
  }, 300000);

  it('a file from another device still imports with a byte-order mark or extra line breaks (editors, mail, cloud apps)', async () => {
    const s = await advancedGame();
    const text = serialize(s, { gameVersion: '0.43.0', savedAt: 'x' });
    expect(deserialize(`\uFEFF${text}`)).toEqual(s);
    expect(deserialize(`\r\n  ${text}\r\n\r\n`)).toEqual(s);
  }, 300000);

  it('damaged, foreign, empty and newer files are refused with their own reason, and the game in progress is untouched', async () => {
    const s = await advancedGame();
    const text = serialize(s, { gameVersion: '0.43.0', savedAt: 'x' });
    const store = new MemoryStorage();
    const device = new SaveManager(store, meta('0.43.0'));
    device.save(s);
    const before = new Map(store.m);
    const newer = JSON.parse(text); newer.schemaVersion = 999;
    const cases: [string, string][] = [
      [text.slice(0, text.length / 2), 'not_json'],
      [text.replace(/"day":(\d+)/, (_m, n) => `"day":${Number(n) + 1}`), 'corrupted'],
      [JSON.stringify({ any: 'json' }), 'not_empires'],
      ['', 'empty'],
      ['   \n', 'empty'],
      [JSON.stringify(newer), 'too_new'],
    ];
    for (const [bad, expected] of cases) {
      expect(code(() => device.importText(bad))).toBe(expected);
      expect(store.m).toEqual(before); // nothing written, nothing rotated
    }
  }, 300000);

  it('old saves (schema 1, from 0.1) still import and are brought up to date', () => {
    for (const f of ['save-v1-released.empires', 'save-v1-pending-decision.empires']) {
      const text = readFileSync(new URL(`../fixtures/${f}`, import.meta.url), 'utf8');
      const st = new SaveManager(new MemoryStorage(), meta('0.43.0')).importText(text);
      expect(st.day).toBe(JSON.parse(text).state.day);
      // Once imported, it exports and imports again without change.
      const again = serialize(st, { gameVersion: '0.43.0', savedAt: 'x' });
      expect(deserialize(again)).toEqual(st);
    }
  });

  it('a full browser storage (Safari keeps it small) makes room by dropping old backups instead of refusing the import', async () => {
    const s = await advancedGame();
    const text = serialize(s, { gameVersion: '0.43.0', savedAt: 'x' });
    // Room for the new game and its temporary copy, but not for two more backups beside them.
    const store = new QuotaStorage(text.length * 2 + 2000);
    store.m.set('auto.bak2', 'x'.repeat(400));
    store.m.set('auto.bak1', 'y'.repeat(400));
    const device = new SaveManager(store, meta('0.43.0'));
    expect(device.importText(text)).toEqual(s);
    expect(deserialize(store.read('auto')!)).toEqual(s);
    // Truly no room: refused, and what was there stays.
    const tiny = new QuotaStorage(100);
    tiny.m.set('auto', 'old');
    tiny.m.set('auto.bak1', 'b1');
    tiny.m.set('auto.bak2', 'b2');
    expect(code(() => new SaveManager(tiny, meta('0.43.0')).importText(text))).toBe('write_failed');
    expect([tiny.read('auto'), tiny.read('auto.bak1'), tiny.read('auto.bak2')]).toEqual(['old', 'b1', 'b2']);
  }, 300000);
});
