/**
 * 0.45.0 (D2): the HUD's icon buttons say what they are.
 * - The first sessions after a button appears (FIRST_SESSIONS), it shows its name under it.
 * - On a touch screen, a long press shows the name (and does not open the button).
 * - With a mouse, hovering shows the name at once (CSS, from `data-label`).
 * Counts are kept on this device (`empires.iconSeen`), never in the save.
 */
export const FIRST_SESSIONS = 3;
const KEY = 'empires.iconSeen';
const LONG_PRESS_MS = 450;

export type SeenCounts = Record<string, number>;

export function parseSeen(raw: string | null): SeenCounts {
  try {
    const o = raw ? JSON.parse(raw) : {};
    const out: SeenCounts = {};
    if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (typeof v === 'number' && v >= 0) out[k] = Math.min(99, Math.floor(v));
    return out;
  } catch {
    return {};
  }
}

/** Remembers which buttons were already counted in this session (a session counts once per button). */
export class IconSeen {
  private counted = new Set<string>();
  private seen: SeenCounts;
  constructor(private readonly store: { get(): string | null; set(v: string): void } | null) {
    this.seen = parseSeen(store?.get() ?? null);
  }
  /** True while the button should still show its name. Counts this session the first time it is asked. */
  showLabel(id: string): boolean {
    if (!this.counted.has(id)) {
      this.counted.add(id);
      this.seen[id] = (this.seen[id] ?? 0) + 1;
      try { this.store?.set(JSON.stringify(this.seen)); } catch { /* best effort */ }
    }
    return (this.seen[id] ?? 0) <= FIRST_SESSIONS;
  }
}

export function localSeenStore(): { get(): string | null; set(v: string): void } {
  return {
    get: () => { try { return localStorage.getItem(KEY); } catch { return null; } },
    set: (v) => { try { localStorage.setItem(KEY, v); } catch { /* private mode */ } },
  };
}

/**
 * Long press on touch screens: shows the button's name in a bubble for a moment and swallows
 * the tap that follows, so a long press never opens anything by surprise.
 */
export function installLongPress(root: HTMLElement): void {
  let timer = 0;
  let shown: HTMLElement | null = null;
  let swallow = false;
  const hide = () => { shown?.remove(); shown = null; };
  root.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'touch') return;
    const btn = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-label]');
    if (!btn) return;
    clearTimeout(timer);
    swallow = false;
    timer = window.setTimeout(() => {
      hide();
      const r = btn.getBoundingClientRect();
      shown = document.createElement('div');
      shown.className = 'icon-tip';
      shown.setAttribute('role', 'tooltip');
      shown.textContent = btn.dataset.label ?? '';
      shown.style.left = `${Math.round(r.left + r.width / 2)}px`;
      shown.style.top = `${Math.round(r.bottom + 6)}px`;
      document.body.append(shown);
      // D-212: the bar can sit at the bottom (upright phone) or at the left edge: the bubble stays inside the screen,
      // above the button when there is no room under it.
      const b = shown.getBoundingClientRect();
      if (b.bottom > innerHeight - 4) shown.style.top = `${Math.round(r.top - 6 - b.height)}px`;
      const half = b.width / 2;
      shown.style.left = `${Math.round(Math.min(innerWidth - 6 - half, Math.max(6 + half, r.left + r.width / 2)))}px`;
      swallow = true;
      setTimeout(hide, 1600);
    }, LONG_PRESS_MS);
  }, { passive: true });
  const cancel = () => clearTimeout(timer);
  root.addEventListener('pointerup', cancel, { passive: true });
  root.addEventListener('pointercancel', () => { cancel(); swallow = false; }, { passive: true });
  root.addEventListener('pointermove', (ev) => { if (Math.abs(ev.movementX) + Math.abs(ev.movementY) > 6) cancel(); }, { passive: true });
  root.addEventListener('click', (ev) => { if (swallow) { swallow = false; ev.stopPropagation(); ev.preventDefault(); } }, { capture: true });
  root.addEventListener('contextmenu', (ev) => { if ((ev.target as HTMLElement | null)?.closest('[data-label]')) ev.preventDefault(); });
}
