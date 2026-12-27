/**
 * Save storage adapters (D-012). The game talks to the SaveStorage interface;
 * web uses localStorage (saves are small JSON), tests use memory. A Capacitor
 * Filesystem adapter will be added when the native builds exist (F1.11).
 */
import { compress, decompress, isCompressed } from './saveCodec';

export interface SaveStorage {
  read(slot: string): string | null;
  /** Returns false if the write failed (e.g. storage quota exceeded). */
  write(slot: string, data: string): boolean;
  remove(slot: string): void;
}

/** In-memory storage for tests, with fault injection. */
export class MemoryStorage implements SaveStorage {
  readonly m = new Map<string, string>();
  /** Simulate quota errors / truncated writes. */
  fault: 'none' | 'fail' | 'truncate' = 'none';
  /** 0.45.0: a total size limit in characters, like a browser's quota (writes beyond it fail). */
  quota = Infinity;
  read(slot: string) { return this.m.get(slot) ?? null; }
  write(slot: string, data: string) {
    if (this.fault === 'fail') return false;
    const used = [...this.m].reduce((a, [k, v]) => a + (k === slot ? 0 : v.length), 0);
    if (used + data.length > this.quota) return false;
    this.m.set(slot, this.fault === 'truncate' ? data.slice(0, Math.floor(data.length / 2)) : data);
    return true;
  }
  remove(slot: string) { this.m.delete(slot); }
}

/**
 * 0.45.0 (E3): stores saves compressed (saveCodec), reads both compressed and
 * plain (every save written before 0.45 is plain JSON and keeps loading). A
 * value that does not decode is returned as it is, so the save manager sees a
 * damaged slot, quarantines it and falls back to a backup — never a crash.
 */
export class CompressedStorage implements SaveStorage {
  /**
   * D-219: the last few (plain text ⇄ compact text) pairs. One save writes and reads the same text
   * several times (temp copy, read back, backups rotated, the slot, read back): each used to compress
   * or decompress it again, about 200 ms in a long game, a visible stutter every autosave. A pair
   * only enters here once the compact text is known to give back exactly the plain one, and the
   * codec is deterministic, so a reused result is the very string the codec would produce.
   */
  private memo: { plain: string; packed: string }[] = [];
  constructor(readonly inner: SaveStorage, private readonly enabled = true) {}
  private remember(plain: string, packed: string): void {
    this.memo = [{ plain, packed }, ...this.memo.filter((m) => m.packed !== packed)].slice(0, 4);
  }
  read(slot: string): string | null {
    const raw = this.inner.read(slot);
    if (raw === null || !isCompressed(raw)) return raw;
    const hit = this.memo.find((m) => m.packed === raw);
    if (hit) return hit.plain;
    try {
      const plain = decompress(raw);
      this.remember(plain, raw);
      return plain;
    } catch {
      return raw;
    }
  }
  write(slot: string, data: string): boolean {
    let stored = data;
    if (this.enabled) {
      const hit = this.memo.find((m) => m.plain === data);
      if (hit) stored = hit.packed;
      else {
        try {
          const packed = compress(data);
          // Checked once here (it used to be checked only through the read-back): a compact copy
          // that would not give back the same text is never stored — the plain text is.
          if (decompress(packed) === data) { stored = packed; this.remember(data, packed); }
        } catch {
          stored = data;
        }
      }
    }
    return this.inner.write(slot, stored);
  }
  remove(slot: string): void { this.inner.remove(slot); }
  /** Characters the slot really takes in the underlying storage (null = empty). */
  storedLength(slot: string): number | null {
    const raw = this.inner.read(slot);
    return raw === null ? null : raw.length;
  }
  isCompressed(slot: string): boolean {
    return isCompressed(this.inner.read(slot));
  }
}

/** Normal saves. Debug/test sessions use a separate prefix so they can never touch real games. */
export const SAVE_PREFIX = 'empires.save.';
export const DEBUG_SAVE_PREFIX = 'empires.debug.save.';

export class LocalSaveStorage implements SaveStorage {
  constructor(private readonly prefix = SAVE_PREFIX) {}
  read(slot: string): string | null {
    try {
      return localStorage.getItem(this.prefix + slot);
    } catch {
      return null;
    }
  }
  /** 0.45.0 (E3): why the last write failed ('quota' when the browser's storage is full). */
  lastError: 'quota' | 'blocked' | null = null;
  write(slot: string, data: string): boolean {
    try {
      localStorage.setItem(this.prefix + slot, data);
      this.lastError = null;
      return true;
    } catch (e) {
      const name = (e as { name?: string })?.name ?? '';
      this.lastError = /quota/i.test(name) || (e as { code?: number })?.code === 22 ? 'quota' : 'blocked';
      console.warn('Save failed', e);
      return false;
    }
  }
  /** Slots stored under this prefix (to measure what the game uses). */
  keys(): string[] {
    try {
      const out: string[] = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(this.prefix)) out.push(k.slice(this.prefix.length)); }
      return out;
    } catch {
      return [];
    }
  }
  remove(slot: string): void {
    try {
      localStorage.removeItem(this.prefix + slot);
    } catch {
      /* ignore */
    }
  }
}

/** Phones and tablets (iOS, Android, and the apps): their file pickers and downloads behave differently. */
export function isTouchDevice(): boolean {
  try {
    return (navigator.maxTouchPoints ?? 0) > 0 || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  } catch {
    return false;
  }
}

/** Browser download of a save file. */
export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // 0.43.0: iOS Safari asks «Download?» first and reads the file only after the tap: revoking it
  // after 1 s (as before) made the download fail there. A minute is plenty and costs nothing.
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

/**
 * 0.43.0: on a phone or tablet, the system's share sheet (Save to Files, AirDrop, Drive, mail…)
 * is the way to move a file to another device. Resolves 'shared', 'cancelled', or 'unavailable'
 * (then the caller downloads instead).
 */
export async function shareTextFile(filename: string, text: string): Promise<'shared' | 'cancelled' | 'unavailable'> {
  try {
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (!isTouchDevice() || typeof nav.share !== 'function' || typeof File !== 'function') return 'unavailable';
    const file = new File([text], filename, { type: 'application/json' });
    if (!nav.canShare?.({ files: [file] })) return 'unavailable';
    await nav.share({ files: [file], title: filename });
    return 'shared';
  } catch (e) {
    return (e as { name?: string })?.name === 'AbortError' ? 'cancelled' : 'unavailable';
  }
}

/** The biggest save file accepted (a 20-year game is a few hundred KB; anything near this is not a save). */
export const MAX_SAVE_FILE_BYTES = 20 * 1024 * 1024;

export type PickedFile = { text: string } | { error: 'read_failed' | 'too_big' };

/**
 * Opens a file picker and resolves with the file's text (null if the player cancelled).
 * 0.43.0, for moving games between devices:
 * - On phones and tablets there is no type filter: iOS and Android do not know the «.empires»
 *   extension and grey such files out (they could not be chosen at all). The content is validated anyway.
 * - The input is part of the page while it is open (iOS may never report the choice of a detached input).
 * - A file that cannot be read, or is far too big, is reported instead of silently ignored.
 */
export function pickTextFile(accept = '.empires,.json,application/json,text/plain'): Promise<PickedFile | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    if (!isTouchDevice()) input.accept = accept;
    input.style.position = 'fixed';
    input.style.left = '-1000px';
    input.style.opacity = '0';
    input.setAttribute('aria-hidden', 'true');
    let done = false;
    const finish = (v: PickedFile | null) => { if (done) return; done = true; input.remove(); resolve(v); };
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      if (!f) return finish(null);
      if (f.size > MAX_SAVE_FILE_BYTES) return finish({ error: 'too_big' });
      const read = typeof f.text === 'function' ? f.text() : new Promise<string>((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result ?? '')); r.onerror = () => ko(r.error); r.readAsText(f); });
      read.then((text) => finish({ text }), () => finish({ error: 'read_failed' }));
    });
    input.addEventListener('cancel', () => finish(null));
    document.body.appendChild(input);
    input.click();
  });
}

/** Calls `onHide` when the app goes to background or is closing (D-013). */
export function onAppHidden(onHide: () => void): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') onHide();
  });
  window.addEventListener('pagehide', onHide);
}
