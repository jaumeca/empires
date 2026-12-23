/**
 * 0.45.0 (D8): accessibility preferences, kept on this device (not in the save).
 * - Text size in three levels (normal, large, extra large): every font size in style.css
 *   is multiplied by `--ts`; panels wrap instead of hiding text.
 * - Reduced motion: «auto» follows the system preference; «reduce» always removes
 *   interface animations (and the main menu's camera sway).
 */
export type TextSize = 'm' | 'l' | 'xl';
export type MotionPref = 'auto' | 'reduce';
export interface A11yPrefs { text: TextSize; motion: MotionPref }

export const TEXT_SIZES: readonly TextSize[] = ['m', 'l', 'xl'];
export const TEXT_SCALE: Record<TextSize, number> = { m: 1, l: 1.15, xl: 1.3 };
const KEY = 'empires.a11y';

export function parsePrefs(raw: string | null): A11yPrefs {
  try {
    const o = raw ? (JSON.parse(raw) as Partial<A11yPrefs>) : {};
    return { text: TEXT_SIZES.includes(o.text as TextSize) ? (o.text as TextSize) : 'm', motion: o.motion === 'reduce' ? 'reduce' : 'auto' };
  } catch {
    return { text: 'm', motion: 'auto' };
  }
}

export function loadPrefs(): A11yPrefs {
  try { return parsePrefs(localStorage.getItem(KEY)); } catch { return parsePrefs(null); }
}

export function savePrefs(p: A11yPrefs): void {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: this session only */ }
  applyPrefs(p);
}

function osReduced(): boolean {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

/** True when interface motion should be kept to a minimum (the player's choice or the system's). */
export function reducedMotion(p: A11yPrefs = current): boolean {
  return p.motion === 'reduce' || osReduced();
}

let current: A11yPrefs = { text: 'm', motion: 'auto' };

export function applyPrefs(p: A11yPrefs): void {
  current = p;
  const root = document.documentElement;
  root.style.setProperty('--ts', String(TEXT_SCALE[p.text]));
  root.classList.toggle('text-l', p.text === 'l');
  root.classList.toggle('text-xl', p.text === 'xl');
  root.classList.toggle('reduce-motion', reducedMotion(p));
}

export function currentPrefs(): A11yPrefs {
  return current;
}
