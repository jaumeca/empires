/**
 * 0.45.0 (E6): a small local record of the last errors, for a support report
 * the player can read, copy or export BY HAND. Nothing is ever sent anywhere:
 * no network, no telemetry (CLAUDE.md). It keeps:
 * - at most MAX entries (oldest dropped), each message and stack cut short;
 * - no game content (no studio, founder or game names), only what went wrong,
 *   where in the code, the version and the kind of device;
 * - repeated errors as one entry with a count (an error in a frame loop must
 *   not flood the record, nor slow the game).
 * Stored in its own small key, apart from the saves (it can never affect them).
 */
export interface ErrorEntry {
  at: string;
  kind: string;
  msg: string;
  where?: string;
  stack?: string;
  count: number;
}

export const ERROR_LOG_KEY = 'empires.errors';
export const MAX_ENTRIES = 30;
const MAX_MSG = 300;
const MAX_STACK = 800;

export interface LogStore {
  get(): string | null;
  set(v: string): void;
  remove(): void;
}

/** Removes the page address from file names in a stack (shorter; nothing about the player). */
export function cleanStack(stack: string): string {
  return stack
    .replace(/(?:https?|capacitor|file):\/\/[^\s)]*?\/([^/\s)]+\.(?:js|ts|mjs))/g, '$1')
    .replace(/\?[^\s):]*/g, '')
    .slice(0, MAX_STACK);
}

export class ErrorLog {
  private entries: ErrorEntry[] = [];

  constructor(private readonly store: LogStore | null, private readonly now: () => string = () => new Date().toISOString()) {
    try {
      const raw = store?.get();
      const parsed = raw ? (JSON.parse(raw) as ErrorEntry[]) : [];
      if (Array.isArray(parsed)) this.entries = parsed.filter((e) => e && typeof e.msg === 'string').slice(-MAX_ENTRIES);
    } catch {
      this.entries = [];
    }
  }

  list(): readonly ErrorEntry[] {
    return this.entries;
  }

  /** Records something that went wrong (an exception, a failed save…). Never throws. */
  note(kind: string, msg: string, extra: { where?: string; stack?: string } = {}): void {
    try {
      const m = String(msg).slice(0, MAX_MSG);
      const last = this.entries[this.entries.length - 1];
      if (last && last.kind === kind && last.msg === m && last.where === extra.where) {
        last.count++;
        last.at = this.now();
      } else {
        this.entries.push({ at: this.now(), kind, msg: m, ...(extra.where ? { where: extra.where } : {}), ...(extra.stack ? { stack: cleanStack(extra.stack) } : {}), count: 1 });
        if (this.entries.length > MAX_ENTRIES) this.entries.splice(0, this.entries.length - MAX_ENTRIES);
      }
      this.store?.set(JSON.stringify(this.entries));
    } catch {
      /* the log must never break the game */
    }
  }

  /** Records a thrown value. */
  capture(e: unknown, where?: string): void {
    const err = e as { name?: string; message?: string; stack?: string } | null;
    const msg = err && typeof err === 'object' ? `${err.name ?? 'Error'}: ${err.message ?? ''}` : String(e);
    this.note('error', msg, { where, stack: err?.stack });
  }

  clear(): void {
    this.entries = [];
    try { this.store?.remove(); } catch { /* ignore */ }
  }

  /** The plain-text report the player can read, copy or export. */
  report(info: Record<string, string | number | boolean | null | undefined>): string {
    const lines = ['EMPIRES — support report', ...Object.entries(info).map(([k, v]) => `${k}: ${v ?? '—'}`), '', `errors (${this.entries.length}, newest last):`];
    if (!this.entries.length) lines.push('  none');
    for (const e of this.entries) {
      lines.push(`- ${e.at} [${e.kind}]${e.count > 1 ? ` ×${e.count}` : ''}${e.where ? ` (${e.where})` : ''} ${e.msg}`);
      if (e.stack) lines.push(...e.stack.split('\n').slice(0, 6).map((l) => `    ${l.trim()}`));
    }
    return lines.join('\n');
  }
}

/** The browser's localStorage as the log's store (fails soft in private modes). */
export function localLogStore(key = ERROR_LOG_KEY): LogStore {
  return {
    get: () => { try { return localStorage.getItem(key); } catch { return null; } },
    set: (v) => { try { localStorage.setItem(key, v); } catch { /* full or blocked: the log is best effort */ } },
    remove: () => { try { localStorage.removeItem(key); } catch { /* ignore */ } },
  };
}

/** Listens to uncaught errors and rejected promises (once). */
export function installErrorLog(log: ErrorLog): void {
  window.addEventListener('error', (ev) => {
    const where = ev.filename ? `${ev.filename.split('/').pop()}:${ev.lineno}` : undefined;
    if (ev.error) log.capture(ev.error, where);
    else log.note('error', ev.message || 'error', { where });
  });
  window.addEventListener('unhandledrejection', (ev) => log.capture(ev.reason, 'promise'));
}
