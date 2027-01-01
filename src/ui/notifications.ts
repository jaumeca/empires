/**
 * 0.45.0 (D4): the notice tray — the last notices the game gave (toasts), so nothing important
 * is lost when it flashes by at 4x or 8x. Pure logic (tested in Node); gameUI draws it.
 * - At most MAX_NOTICES (oldest dropped). The same notice again is the same entry, counted.
 * - Three levels: important (problems, decisions, money), info (progress, launches),
 *   secondary (everything else). Each level has its own symbol, never colour alone.
 * - A notice can lead somewhere (`go`): the project, the team, the finances…
 * Kept in memory only (light: no writes while the game runs); a reload starts empty.
 */
export type NoticeLevel = 'important' | 'info' | 'secondary';
export type NoticeGo = 'project' | 'team' | 'finance' | 'daily' | 'pets' | 'fans' | 'research' | 'hardware' | 'products' | 'contracts' | 'move' | 'menu' | 'goal' | `summary:${string}`; // B4: a game's end-of-sales summary

export interface Notice {
  id: number;
  text: string;
  icon: string;
  level: NoticeLevel;
  go?: NoticeGo;
  day: number;
  count: number;
  read: boolean;
}

export const MAX_NOTICES = 30;

const LEVEL_BY_ICON: Record<string, NoticeLevel> = {
  alert: 'important', storm: 'important', sweat: 'important', bug: 'important',
  star: 'info', rocket: 'info', trophy: 'info', check: 'info', coin: 'info', team: 'info', news: 'info', box: 'info', flask: 'info', home: 'info',
};
const GO_BY_ICON: Record<string, NoticeGo> = {
  coin: 'finance', team: 'team', news: 'daily', bone: 'pets', ball: 'pets', box: 'products', briefcase: 'contracts', flask: 'research', home: 'move',
};

/** Level and destination a notice gets when the caller does not say (from its icon). */
export function classify(icon: string, hasProject: boolean): { level: NoticeLevel; go?: NoticeGo } {
  const level = LEVEL_BY_ICON[icon] ?? 'secondary';
  const go = GO_BY_ICON[icon] ?? (hasProject && (icon === 'rocket' || icon === 'star' || icon === 'bug' || icon === 'idea' || icon === 'clock') ? 'project' : undefined);
  return { level, go };
}

export class NoticeTray {
  private items: Notice[] = [];
  private next = 1;

  list(): readonly Notice[] {
    return this.items;
  }

  /** Newest first, for the panel. */
  newestFirst(): Notice[] {
    return [...this.items].reverse();
  }

  unread(level?: NoticeLevel): number {
    return this.items.filter((n) => !n.read && (!level || n.level === level)).length;
  }

  push(n: { text: string; icon: string; level: NoticeLevel; go?: NoticeGo; day: number }): Notice {
    const same = this.items.find((x) => x.text === n.text);
    if (same) {
      same.count++;
      same.day = n.day;
      same.read = false;
      // A repeated notice moves up to the newest place.
      this.items = [...this.items.filter((x) => x !== same), same];
      return same;
    }
    const item: Notice = { id: this.next++, text: n.text, icon: n.icon, level: n.level, go: n.go, day: n.day, count: 1, read: false };
    this.items.push(item);
    if (this.items.length > MAX_NOTICES) this.items.splice(0, this.items.length - MAX_NOTICES);
    return item;
  }

  markAllRead(): void {
    for (const n of this.items) n.read = true;
  }

  clear(): void {
    this.items = [];
  }
}

/**
 * UX (D-170): one floating notice at a time. What arrives while one is showing waits its turn
 * (important ones first, at most MAX_WAITING), or — if it is secondary, or the line is full — goes
 * only to the tray. The same text again is merged with the one showing or waiting (counted).
 * Pure logic (tested in Node); gameUI draws the notice and asks for the next one when it ends.
 */
export interface Floating {
  text: string;
  level: NoticeLevel;
  /** What it is about (e.g. one game's progress): a newer notice on the same topic replaces an older one. */
  topic?: string;
}
/** `supersede`: the notice showing is about the same topic and is now old news — end it; this one is next. */
export type Offer = 'show' | 'queued' | 'merged' | 'tray' | 'supersede';

export class ToastQueue<T extends Floating = Floating> {
  static readonly MAX_WAITING = 3;
  private current: T | null = null;
  private line: T[] = [];

  get showing(): T | null {
    return this.current;
  }

  get waiting(): readonly T[] {
    return this.line;
  }

  /**
   * `now`: the direct answer to what the player just tapped (a refusal). It must not wait behind other
   * notices — the one showing gives way (it stays in the tray) and this one is next.
   */
  offer(item: T, now = false): Offer {
    if (this.current && this.current.text === item.text) return 'merged';
    if (now) this.line = this.line.filter((x) => x.text !== item.text);
    else if (this.line.some((x) => x.text === item.text)) return 'merged';
    if (!this.current) {
      this.current = item;
      return 'show';
    }
    if (now) {
      this.line.unshift(item);
      return 'supersede';
    }
    if (item.topic) {
      // Old news about the same thing leaves the line; if it is the one showing, this one goes straight after it.
      this.line = this.line.filter((x) => x.topic !== item.topic);
      if (this.current.topic === item.topic) {
        this.line.unshift(item);
        return 'supersede';
      }
    }
    if (item.level === 'secondary') return 'tray';
    if (item.level === 'important') {
      // Ahead of everything that is not important; if the line is full, the last non-important one leaves it.
      const at = this.line.findIndex((x) => x.level !== 'important');
      if (this.line.length >= ToastQueue.MAX_WAITING) {
        const drop = this.line.map((x) => x.level).lastIndexOf('info');
        if (drop === -1) return 'tray';
        this.line.splice(drop, 1);
      }
      this.line.splice(at === -1 ? this.line.length : at, 0, item);
      return 'queued';
    }
    if (this.line.length >= ToastQueue.MAX_WAITING) return 'tray';
    this.line.push(item);
    return 'queued';
  }

  /** The notice showing is gone (time, or tapped): the next one, if any, takes its place. */
  next(): T | null {
    this.current = this.line.shift() ?? null;
    return this.current;
  }

  clear(): void {
    this.current = null;
    this.line = [];
  }
}

/**
 * B1 (D-203): how long a notice stays: what its text takes to read (≈ 230 words a minute, plus a moment
 * to notice it), between 3.5 and 12 seconds; a little shorter when others are waiting.
 */
export function readMs(text: string, others = false): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const ms = Math.min(12000, Math.max(3500, 1800 + words * 260));
  return others ? Math.max(3000, Math.round(ms * 0.8)) : ms;
}
