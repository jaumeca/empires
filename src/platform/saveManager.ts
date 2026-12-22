import type { GameState } from '../sim/model/state';
import { deserialize, SaveError, serialize } from '../sim/save/save';
import { CompressedStorage, type SaveStorage } from './storage';
import { compress, decompress, isCompressed } from './saveCodec';

/**
 * Save policy (D-012, D-029):
 * - Slots: `auto` (current) → `auto.bak1` → `auto.bak2` (rotating backups).
 * - Verified writes: the new save is serialized, parsed back and compared
 *   BEFORE it replaces anything; it is first written to `auto.tmp` and read
 *   back, so a failed/truncated write (quota) never destroys the good save.
 * - Recovery: on load, slots are tried newest → oldest; the first valid one
 *   wins and the player is told if a backup was used.
 * - Quarantine: a damaged or newer-version slot is copied to `quarantine.<slot>`
 *   before anything can overwrite it, so the player (or support) can recover it.
 * - Importing goes through the same path, so the replaced game ends up in a backup.
 */
export const SLOTS = ['auto', 'auto.bak1', 'auto.bak2'] as const;
/**
 * Prerelease 1 (D-131): three slots the player saves to by hand, besides the
 * automatic one. Same verified write; a deleted slot is kept once in
 * `deleted.<slot>` (until another delete), so a mistaken tap can be undone by support.
 */
export const MANUAL_SLOTS = ['slot.1', 'slot.2', 'slot.3'] as const;
export type ManualSlot = (typeof MANUAL_SLOTS)[number];

/** What the load window shows for a slot (read without changing anything). */
export interface SlotInfo {
  slot: string;
  empty: boolean;
  ok: boolean;
  /** SaveError code when the slot is damaged or from a newer version. */
  problem?: string;
  company?: string;
  founder?: string;
  day?: number;
  money?: number;
  games?: number;
  savedAt?: string;
  gameVersion?: string;
}

export interface LoadResult {
  state: GameState | null;
  source: string | null;
  /** True when the newest save was unusable and an older backup was loaded. */
  recovered: boolean;
  problems: { slot: string; code: string }[];
  quarantined: string[];
}

export interface SaveMeta {
  gameVersion: string;
  now: () => string;
}

export class SaveManager {
  /** 0.39.0: the text of the last verified save (for the durable mirror) and when it was written. */
  lastText: string | null = null;
  lastSavedAt: number | null = null;

  constructor(
    private storage: SaveStorage,
    private meta: SaveMeta,
  ) {}

  /**
   * 0.45.0 (E3): why the last save failed (null after a good one), so a failure is never silent:
   * 'serialize' (the state could not be written), 'verify' (it did not read back the same),
   * 'write' (storage full or blocked, even after making room).
   */
  lastError: 'serialize' | 'verify' | 'write' | null = null;
  /** 0.45.0 (E3): set when the oldest backup had to go to make room for the current game. */
  droppedBackup = false;

  /** Returns true if the save was written and verified. */
  save(state: GameState): boolean {
    let text: string;
    try {
      text = serialize(state, { gameVersion: this.meta.gameVersion, savedAt: this.meta.now() });
      // Verify the round trip before touching storage.
      if (JSON.stringify(deserialize(text)) !== JSON.stringify(state)) { this.lastError = 'verify'; return false; }
    } catch {
      this.lastError = 'serialize';
      return false;
    }
    if (this.commit(text, true)) return this.ok(text);
    // 0.45.0 (E3): no room (a long game in a small quota). The current game matters more than the
    // oldest backup: drop that one (only that one) and try again; if it still fails, put it back.
    const b2 = this.storage.read('auto.bak2');
    if (b2 !== null) {
      this.storage.remove('auto.bak2');
      if (this.commit(text, false)) { this.droppedBackup = true; return this.ok(text); }
      this.storage.write('auto.bak2', b2);
    }
    this.lastError = 'write';
    return false;
  }

  private ok(text: string): true {
    this.lastText = text;
    this.lastSavedAt = Date.now();
    this.lastError = null;
    return true;
  }

  /** Writes `text` as the current save: temp copy verified first, then backups rotate, then the slot. */
  private commit(text: string, twoBackups: boolean): boolean {
    if (!this.storage.write('auto.tmp', text) || this.storage.read('auto.tmp') !== text) {
      this.storage.remove('auto.tmp');
      return false;
    }
    const current = this.storage.read('auto');
    // Only rotate backups when the current save is different (avoid filling backups with duplicates).
    if (current && current !== text && this.isValid(current)) {
      const b1 = this.storage.read('auto.bak1');
      if (b1 && twoBackups) this.storage.write('auto.bak2', b1);
      this.storage.write('auto.bak1', current);
    }
    const ok = this.storage.write('auto', text) && this.storage.read('auto') === text;
    this.storage.remove('auto.tmp');
    return ok;
  }

  /**
   * 0.45.0 (E3): rewrites saves stored before 0.45 (plain JSON) in the compact format, one by one,
   * each verified: the compact copy must read back exactly as the original, or the original stays.
   * Quarantined copies are left exactly as they were (support may need them). Returns how many changed.
   */
  compactLegacy(): number {
    const st = this.storage;
    if (!(st instanceof CompressedStorage)) return 0;
    let n = 0;
    for (const slot of [...SLOTS, 'auto.bak', ...MANUAL_SLOTS, ...MANUAL_SLOTS.map((m) => `deleted.${m}`)]) {
      const raw = st.inner.read(slot);
      if (raw === null || isCompressed(raw)) continue;
      const packed = compress(raw);
      if (decompress(packed) !== raw) continue;
      if (!st.inner.write(slot, packed) || st.inner.read(slot) !== packed || st.read(slot) !== raw) {
        st.inner.write(slot, raw); // never leave a slot worse than it was
        continue;
      }
      n++;
    }
    return n;
  }

  /** 0.45.0 (E3): what each slot really takes in storage (characters), for the menu and diagnostics. */
  usage(): { slot: string; chars: number; compressed: boolean }[] {
    const st = this.storage;
    const names = [...SLOTS, 'auto.bak', ...MANUAL_SLOTS, ...MANUAL_SLOTS.map((m) => `deleted.${m}`), ...SLOTS.map((x) => `quarantine.${x}`)];
    const out: { slot: string; chars: number; compressed: boolean }[] = [];
    for (const slot of names) {
      const raw = st instanceof CompressedStorage ? st.inner.read(slot) : st.read(slot);
      if (raw !== null) out.push({ slot, chars: raw.length, compressed: isCompressed(raw) });
    }
    return out;
  }

  load(): LoadResult {
    const res: LoadResult = { state: null, source: null, recovered: false, problems: [], quarantined: [] };
    // `auto.bak` is the single-backup slot used before D-029; still read for compatibility.
    for (const slot of [...SLOTS, 'auto.bak']) {
      const text = this.storage.read(slot);
      if (!text) continue;
      try {
        res.state = deserialize(text);
        res.source = slot;
        res.recovered = res.problems.length > 0;
        return res;
      } catch (e) {
        const code = e instanceof SaveError ? e.code : 'unknown';
        res.problems.push({ slot, code });
        const q = `quarantine.${slot}`;
        if (this.storage.read(q) !== text && this.storage.write(q, text)) res.quarantined.push(q);
      }
    }
    return res;
  }

  /** Validates an imported file; on success it becomes the current save (old one rotates to backup). */
  importText(text: string): GameState {
    const state = deserialize(text); // throws SaveError with a code
    if (this.save(state)) return state;
    // 0.43.0: the browser's quick storage is full (Safari keeps it small): make room by dropping the
    // oldest backup, then the other one, and try again. The game in progress is never touched until
    // the new one is written and verified.
    const kept: [string, string][] = [];
    for (const slot of ['auto.bak2', 'auto.bak1'] as const) {
      const old = this.storage.read(slot);
      if (old === null) continue;
      kept.push([slot, old]);
      this.storage.remove(slot);
      if (this.save(state)) return state;
    }
    // Still no room: put the backups back — a failed import leaves everything as it was.
    for (const [slot, old] of kept.reverse()) this.storage.write(slot, old);
    throw new SaveError('write_failed');
  }

  /** New game: keep the previous game as a backup instead of deleting it. */
  startOver(): void {
    const current = this.storage.read('auto');
    if (current && this.isValid(current)) {
      const b1 = this.storage.read('auto.bak1');
      if (b1) this.storage.write('auto.bak2', b1);
      this.storage.write('auto.bak1', current);
    }
    this.storage.remove('auto');
  }

  /** Summary of a slot (the automatic one or a manual one). */
  info(slot: string): SlotInfo {
    const text = this.storage.read(slot);
    if (!text) return { slot, empty: true, ok: false };
    try {
      const st = deserialize(text);
      const env = JSON.parse(text) as { savedAt?: string; gameVersion?: string };
      const founder = st.empirians.find((e) => e.id === st.founderId);
      return {
        slot, empty: false, ok: true, company: st.company.name, founder: founder?.name, day: st.day, money: Math.round(st.company.money),
        games: st.projects.filter((p) => p.result).length, savedAt: env.savedAt, gameVersion: env.gameVersion,
      };
    } catch (e) {
      return { slot, empty: false, ok: false, problem: e instanceof SaveError ? e.code : 'unknown' };
    }
  }

  /** The automatic slot and the manual ones, in order. */
  list(): SlotInfo[] {
    return ['auto', ...MANUAL_SLOTS].map((s) => this.info(s));
  }

  /** Saves the game to a manual slot (verified like the automatic save). Overwriting is the UI's to confirm. */
  saveTo(slot: ManualSlot, state: GameState): boolean {
    let text: string;
    try {
      text = serialize(state, { gameVersion: this.meta.gameVersion, savedAt: this.meta.now() });
      if (JSON.stringify(deserialize(text)) !== JSON.stringify(state)) return false;
    } catch {
      return false;
    }
    const tmp = `${slot}.tmp`;
    if (!this.storage.write(tmp, text) || this.storage.read(tmp) !== text) { this.storage.remove(tmp); return false; }
    const ok = this.storage.write(slot, text) && this.storage.read(slot) === text;
    this.storage.remove(tmp);
    return ok;
  }

  /** The text of a manual slot, validated (throws SaveError), to load it through importText. */
  readSlot(slot: ManualSlot): string {
    const text = this.storage.read(slot);
    if (!text) throw new SaveError('empty');
    deserialize(text);
    return text;
  }

  /** Empties a manual slot; its last content stays in `deleted.<slot>`. */
  deleteSlot(slot: ManualSlot): boolean {
    const text = this.storage.read(slot);
    if (!text) return false;
    this.storage.write(`deleted.${slot}`, text);
    this.storage.remove(slot);
    return true;
  }

  private isValid(text: string): boolean {
    try {
      deserialize(text);
      return true;
    } catch {
      return false;
    }
  }
}
