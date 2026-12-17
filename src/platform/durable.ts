import { deserialize } from '../sim/save/save';
import type { GameState } from '../sim/model/state';

/**
 * 0.39.0 (D-120): a second, durable copy of the current game, outside
 * localStorage. localStorage is small (≈5 MB in Safari; a 20-year game is up
 * to ~0.8 MB × 3 slots) and is the first thing a browser clears. The mirror is
 * written after every verified save (asynchronously, never blocking a frame):
 * - web: IndexedDB (bigger quota; the page also asks for persistent storage);
 * - iOS / Android: a file in the app's private data directory (Filesystem plugin).
 * On start, the mirror only wins when it is the SAME game and further on
 * (or when localStorage lost everything): it never replaces a different game.
 */
export interface DurableMirror {
  readonly kind: 'indexeddb' | 'file' | 'none';
  read(): Promise<string | null>;
  write(text: string): Promise<boolean>;
}

export const NO_MIRROR: DurableMirror = { kind: 'none', read: async () => null, write: async () => false };

/** IndexedDB: one store, one record per key. Every call fails soft (private mode, blocked storage). */
export class IndexedDBMirror implements DurableMirror {
  readonly kind = 'indexeddb' as const;
  constructor(private readonly key: string, private readonly dbName = 'empires') {}
  private open(): Promise<IDBDatabase | null> {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(this.dbName, 1);
        req.onupgradeneeded = () => req.result.createObjectStore('saves');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  async read(): Promise<string | null> {
    const db = await this.open();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const r = db.transaction('saves', 'readonly').objectStore('saves').get(this.key);
        r.onsuccess = () => { db.close(); resolve(typeof r.result === 'string' ? r.result : null); };
        r.onerror = () => { db.close(); resolve(null); };
      } catch {
        db.close();
        resolve(null);
      }
    });
  }
  async write(text: string): Promise<boolean> {
    const db = await this.open();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('saves', 'readwrite');
        tx.objectStore('saves').put(text, this.key);
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = () => { db.close(); resolve(false); };
        tx.onabort = () => { db.close(); resolve(false); };
      } catch {
        db.close();
        resolve(false);
      }
    });
  }
}

/** Header of a save text without validating it (cheap): which game, how far. */
function peek(text: string | null): { state: GameState } | null {
  if (!text) return null;
  try {
    return { state: deserialize(text) };
  } catch {
    return null;
  }
}

/**
 * Which game to start with: the one from the save slots, or the mirror's.
 * The mirror wins only if the slots have nothing usable, or if it is the same
 * game (same seed and studio) further on — e.g. localStorage was partly cleared
 * and only an older backup survived.
 */
export function chooseStart(primary: GameState | null, mirrorText: string | null): { state: GameState | null; fromMirror: boolean } {
  const m = peek(mirrorText)?.state ?? null;
  if (!m) return { state: primary, fromMirror: false };
  if (!primary) return { state: m, fromMirror: true };
  const same = m.seed === primary.seed && m.company.name === primary.company.name;
  if (same && m.tick > primary.tick) return { state: m, fromMirror: true };
  return { state: primary, fromMirror: false };
}

/** Asks the browser to keep this site's storage (no prompt in most browsers; best effort). */
export async function askPersistentStorage(): Promise<boolean | null> {
  try {
    const st = (navigator as Navigator & { storage?: StorageManager }).storage;
    if (!st?.persist) return null;
    if (await st.persisted()) return true;
    return await st.persist();
  } catch {
    return null;
  }
}

/** Quota and usage for the diagnostics screen (null where unknown). */
export async function storageEstimate(): Promise<{ usage: number; quota: number; persisted: boolean | null } | null> {
  try {
    const st = (navigator as Navigator & { storage?: StorageManager }).storage;
    if (!st?.estimate) return null;
    const e = await st.estimate();
    return { usage: e.usage ?? 0, quota: e.quota ?? 0, persisted: st.persisted ? await st.persisted() : null };
  } catch {
    return null;
  }
}
