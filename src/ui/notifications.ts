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
export type NoticeGo = 'project' | 'team' | 'finance' | 'daily' | 'pets' | 'research' | 'products' | 'contracts' | 'move' | 'menu' | 'goal';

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
