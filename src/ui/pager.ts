import { h } from './dom';
import { t } from '../i18n/i18n';

/**
 * B4 (D-207): a list of choices that turns pages instead of scrolling. `getGrid` returns the element whose
 * children are the choices (it may be redrawn: it is looked up every time). Its screen is the closest
 * `.fit-page` (or `.np-page`): after layout, as many children as fit in it are shown — measured, so it works on
 * any screen and text size — and ‹ › move between pages. The page holding the chosen child (`.on`) opens first.
 * Returns the layout function: call it after every change and when the screen size changes.
 */
export function fitPager(getGrid: () => Element | null): () => void {
  let at = -1;
  const prev = h('button.pg-b', { 'aria-label': t('np.page_prev'), onclick: () => { at--; layout(); } }, '‹');
  const next = h('button.pg-b', { 'aria-label': t('np.page_next'), onclick: () => { at++; layout(); } }, '›');
  const label = h('span.pg-n');
  const bar = h('div.pager', null, prev, label, next);
  bar.hidden = true;
  const layout = () => {
    const grid = getGrid() as HTMLElement | null;
    if (!grid) return;
    if (grid.nextElementSibling !== bar) grid.after(bar);
    const host = grid.closest('.fit-page, .np-page') as HTMLElement | null;
    if (!host || host.hidden || !grid.isConnected) return;
    const items = [...grid.children] as HTMLElement[];
    for (const it of items) it.hidden = false;
    bar.hidden = true;
    const over = () => host.scrollHeight > host.clientHeight + 1;
    if (!items.length || !over()) { at = -1; return; }
    bar.hidden = false;
    const starts: number[] = [];
    for (let i = 0; i < items.length;) {
      starts.push(i);
      for (const it of items) it.hidden = true;
      let n = 0;
      while (i + n < items.length) { items[i + n]!.hidden = false; if (over() && n > 0) { items[i + n]!.hidden = true; break; } n++; }
      i += Math.max(1, n);
    }
    if (at < 0) { const on = items.findIndex((x) => x.classList.contains('on')); at = on < 0 ? 0 : starts.filter((x) => x <= on).length - 1; }
    at = Math.max(0, Math.min(at, starts.length - 1));
    const from = starts[at]!;
    const to = starts[at + 1] ?? items.length;
    items.forEach((it, j) => { it.hidden = j < from || j >= to; });
    label.textContent = t('np.page_of', { n: at + 1, total: starts.length });
    (prev as HTMLButtonElement).disabled = at === 0;
    (next as HTMLButtonElement).disabled = at >= starts.length - 1;
  };
  return layout;
}
