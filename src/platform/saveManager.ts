import type { GameState } from '../sim/model/state';
import { deserialize, SaveError, serialize } from '../sim/save/save';
import type { SaveStorage } from './storage';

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

  /** Returns true if the save was written and verified. */
  save(state: GameState): boolean {
    let text: string;
    try {
      text = serialize(state, { gameVersion: this.meta.gameVersion, savedAt: this.meta.now() });
      // Verify the round trip before touching storage.
      if (JSON.stringify(deserialize(text)) !== JSON.stringify(state)) return false;
    } catch {
      return false;
    }
    if (!this.storage.write('auto.tmp', text) || this.storage.read('auto.tmp') !== text) {
      this.storage.remove('auto.tmp');
      return false;
    }
    const current = this.storage.read('auto');
    // Only rotate backups when the current save is different (avoid filling backups with duplicates).
    if (current && current !== text && this.isValid(current)) {
      const b1 = this.storage.read('auto.bak1');
      if (b1) this.storage.write('auto.bak2', b1);
      this.storage.write('auto.bak1', current);
    }
    const ok = this.storage.write('auto', text) && this.storage.read('auto') === text;
    this.storage.remove('auto.tmp');
    if (ok) { this.lastText = text; this.lastSavedAt = Date.now(); }
    return ok;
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
