/**
 * Save storage adapters (D-012). The game talks to the SaveStorage interface;
 * web uses localStorage (saves are small JSON), tests use memory. A Capacitor
 * Filesystem adapter will be added when the native builds exist (F1.11).
 */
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
  read(slot: string) { return this.m.get(slot) ?? null; }
  write(slot: string, data: string) {
    if (this.fault === 'fail') return false;
    this.m.set(slot, this.fault === 'truncate' ? data.slice(0, Math.floor(data.length / 2)) : data);
    return true;
  }
  remove(slot: string) { this.m.delete(slot); }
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
  write(slot: string, data: string): boolean {
    try {
      localStorage.setItem(this.prefix + slot, data);
      return true;
    } catch (e) {
      console.warn('Save failed', e);
      return false;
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
