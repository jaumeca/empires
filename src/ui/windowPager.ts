/**
 * B7 (D-203/D-210): windows never scroll. When a window's content is taller than the screen, it is split
 * into pages that fit — the title and the close button stay on every page, and a bar at the bottom says
 * where you are («2 / 3») with «‹» and «›» buttons of 44 px.
 *
 * Nothing is rebuilt: every piece stays in the DOM (with its listeners and whatever the player typed or chose);
 * the pieces of other pages are only hidden. Long lists are split item by item. Opening a «More» or a change
 * inside the window splits it again, keeping the page you were on. The window code needs no change.
 */
import { h } from './dom';
import { t } from '../i18n/i18n';

/** Kept on every page: the close button, the title, the window's own action bar (its last row of main buttons). */
const FIXED = ':scope > .close, :scope > h2, :scope > .hub-title, :scope > .hub-head, :scope > .actions.sticky, :scope > .actions:last-child, :scope > [data-keep], :scope > .win-nav';
/** Never split inside these (one piece each). */
const ATOMIC = 'button, summary, svg, canvas, img, input, select, textarea, label, .seg, .portrait, .chip, .stars, .bar, .meter, .pg-bar, details:not([open])';

export interface Pager {
  readonly page: number;
  readonly pages: number;
  /** A new split is on its way (something changed inside a moment ago). */
  readonly pending: boolean;
  /** Shows the page that holds `el` (for code — and tests — that need a piece in sight). */
  reveal(el: Element): boolean;
  /** The page (from 0) that holds `el`, or -1. */
  pageOf(el: Element): number;
  go(page: number): void;
  /** Splits the window again (screen turned, content changed), staying where the player was. */
  refresh(): void;
  destroy(): void;
}

/** Headings that belong with what follows them. */
const HEADING = '.label, label, h3, h4, .sub-title, .label.sub';
const overflows = (card: HTMLElement) => card.scrollHeight > card.clientHeight + 1;
const hasText = (el: Element) => [...el.childNodes].some((n) => n.nodeType === 3 && !!n.textContent?.trim());

/**
 * Splits `card` into pages if it does not fit. `page` is where to start (kept by the caller across rebuilds
 * of the same window); `onPage` hears every change of page.
 */
export function paginate(card: HTMLElement, page = 0, onPage?: (page: number) => void): Pager {
  let leaves: HTMLElement[] = [];
  let anc: HTMLElement[][] = [];
  let pages: number[][] = [];
  let cur = 0;
  let bar: HTMLElement | null = null;
  let busy = false;
  let timer = 0;
  let pending = false;

  const hideLeaf = (i: number) => { leaves[i]!.classList.add('pg-off'); for (const a of anc[i]!) a.classList.add('pg-off'); };
  const showLeaf = (i: number) => { leaves[i]!.classList.remove('pg-off'); for (const a of anc[i]!) a.classList.remove('pg-off'); };

  function reset(): void {
    for (const el of card.querySelectorAll('.pg-off')) el.classList.remove('pg-off');
    for (const el of card.querySelectorAll('.pg-flat')) el.classList.remove('pg-flat');
    bar?.remove();
    bar = null;
    card.classList.remove('paged');
    leaves = []; anc = []; pages = [];
  }

  function collect(el: HTMLElement, chain: HTMLElement[], avail: number): void {
    const kids = [...el.children].filter((k): k is HTMLElement => k instanceof HTMLElement && k.offsetHeight > 0);
    // A box that only groups (display: contents, as in the results window) has no height of its own: always open it.
    const contents = kids.length >= 1 && getComputedStyle(el).display === 'contents';
    const split = contents || (el.offsetHeight > avail * 0.3 && kids.length >= 2 && !el.matches(ATOMIC) && !hasText(el));
    if (!split) { leaves.push(el); anc.push(chain); return; }
    // Hidden children (height 0) travel with the next visible one.
    for (const k of kids) collect(k, [...chain, el], avail);
  }

  function build(keep?: Element | null): void {
    busy = true;
    const want = keep ?? (pages.length ? leaves[pages[cur]?.[0] ?? 0] : null);
    reset();
    // A list with its own scroll inside the window: let it grow, so it can be split like the rest.
    for (const el of card.querySelectorAll<HTMLElement>('*')) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 2) el.classList.add('pg-flat');
    }
    if (!overflows(card)) { busy = false; pages = []; mo.takeRecords(); return; }
    card.classList.add('paged');
    const fixed = new Set(card.querySelectorAll(FIXED));
    bar = h('div.pg-bar', { role: 'navigation', 'aria-label': t('pager.label') },
      h('button.pg-prev', { type: 'button', 'aria-label': t('pager.prev'), onclick: () => go(cur - 1) }, '‹'),
      h('span.pg-where', { 'aria-live': 'polite' }),
      h('button.pg-next', { type: 'button', 'aria-label': t('pager.next'), onclick: () => go(cur + 1) }, '›'));
    const tail = [...fixed].find((f) => f.matches('.actions'));
    if (tail) card.insertBefore(bar, tail); else card.append(bar);
    fixed.add(bar);
    const blocks = [...card.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !fixed.has(c));
    const fixedH = [...fixed].reduce((a, f) => a + (f as HTMLElement).offsetHeight, 0);
    const avail = Math.max(120, card.clientHeight - fixedH);
    for (const b of blocks) collect(b, [], avail);
    // Fill pages one piece at a time, measuring for real (so margins, grids and wrapping all count).
    for (let i = 0; i < leaves.length; i++) hideLeaf(i);
    let open: number[] = [];
    for (let i = 0; i < leaves.length; i++) {
      showLeaf(i);
      if (open.length && overflows(card)) {
        hideLeaf(i);
        // A heading never stays alone at the bottom of a page: it goes with what it introduces.
        const carry: number[] = [];
        while (open.length > 1 && leaves[open[open.length - 1]!]!.matches(HEADING)) carry.unshift(open.pop()!);
        pages.push(open);
        for (const j of open) hideLeaf(j);
        open = carry;
        showLeaf(i);
      }
      open.push(i);
    }
    if (open.length) pages.push(open);
    for (const j of open) hideLeaf(j);
    let p = Math.min(Math.max(0, page), pages.length - 1);
    if (want) { const at = pageOf(want); if (at >= 0) p = at; }
    busy = false;
    show(p);
    mo.takeRecords(); // what this function moved is not a change of the window
  }

  function pageOf(el: Element): number {
    const i = leaves.findIndex((l) => l === el || l.contains(el) || el.contains(l));
    return i < 0 ? -1 : pages.findIndex((pg) => pg.includes(i));
  }

  function show(p: number): void {
    if (!pages.length) return;
    busy = true;
    for (const pg of pages) for (const i of pg) hideLeaf(i);
    cur = Math.min(Math.max(0, p), pages.length - 1);
    for (const i of pages[cur]!) showLeaf(i);
    if (bar) {
      (bar.querySelector('.pg-prev') as HTMLButtonElement).disabled = cur === 0;
      (bar.querySelector('.pg-next') as HTMLButtonElement).disabled = cur === pages.length - 1;
      bar.querySelector('.pg-where')!.textContent = t('pager.where', { n: cur + 1, total: pages.length });
    }
    card.scrollTop = 0;
    page = cur;
    busy = false;
  }

  function go(p: number): void {
    show(p);
    onPage?.(cur);
  }

  // A «More» opened or closed, or the window changed inside: split again, keeping what the player touched in sight.
  const onToggle = (ev: Event) => { if (!busy) later(ev.target as Element); };
  card.addEventListener('toggle', onToggle, true);
  const mo = new MutationObserver((recs) => {
    if (busy) return;
    // Only pieces that come or go count (a number or a word that changes does not move anything between pages).
    const real = recs.find((r) => r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].some((n) => n instanceof HTMLElement && !n.classList.contains('pg-bar') && !n.closest?.('.pg-bar')));
    if (real) later(real.target as Element);
  });
  mo.observe(card, { childList: true, subtree: true });
  function later(keep: Element | null): void {
    clearTimeout(timer);
    pending = true;
    timer = window.setTimeout(() => { pending = false; if (card.isConnected) build(keep && card.contains(keep) ? keep : null); }, 30);
  }

  build();
  return {
    get page() { return cur; },
    get pages() { return Math.max(1, pages.length); },
    get pending() { return pending; },
    pageOf,
    reveal(el: Element) { const p = pageOf(el); if (p < 0) return false; go(p); return true; },
    go,
    refresh() { build(); },
    destroy() { mo.disconnect(); card.removeEventListener('toggle', onToggle, true); clearTimeout(timer); },
  };
}
