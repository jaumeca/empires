/**
 * UX simplification (D-169…D-174): what a player sees on screen, measured the same way by
 * tools/ux/measure.cjs (screenshots and tables) and tools/e2e/uxgoals.cjs (the goals as checks).
 */
const SIZES = {
  portrait: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  landscape: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  laptop: { viewport: { width: 1280, height: 800 } },
};

/** Measures what is on screen now (runs in the page). */
const MEASURE = () => {
  const vw = innerWidth, vh = innerHeight;
  const visible = (e) => {
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    if (r.right < 0 || r.bottom < 0 || r.left > vw || r.top > vh) return false;
    const st = getComputedStyle(e);
    if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) < 0.05) return false;
    if (e.closest('[hidden]') || e.closest('details:not([open]) > :not(summary)')) return false;
    return true;
  };
  const reachable = (e) => {
    const r = e.getBoundingClientRect();
    const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 3, r.top + 3], [r.right - 3, r.bottom - 3]];
    return pts.some(([x, y]) => { if (x < 0 || y < 0 || x >= vw || y >= vh) return false; const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t) || t.contains(e)); });
  };
  const SEL = 'button, [role=button], input:not([type=hidden]), select, textarea, a[href], summary';
  const all = [...document.querySelectorAll(SEL)].filter((e) => visible(e) && !e.disabled);
  const controls = all.filter(reachable);
  const covered = all.filter((e) => !reachable(e)).map((e) => e.id || e.textContent.trim().slice(0, 20) || e.className);
  // D-212: the bar of sections (seven fixed destinations) is counted apart from the game's own controls in the bars.
  const inHud = controls.filter((e) => e.closest('.hud, #cam-overview') && !e.closest('.rail'));
  const inRail = controls.filter((e) => e.closest('.rail'));
  const small = controls.filter((e) => { const r = e.getBoundingClientRect(); return (r.width < 43.5 || r.height < 43.5) && !e.matches('input[type=checkbox], input[type=radio], input[type=range]') && !e.closest('.chips, .tabs'); }).map((e) => e.id || e.textContent.trim().slice(0, 18));
  const area = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height; };
  const card = [...document.querySelectorAll('.card, .decor-dock')].filter((e) => visible(e) && !e.closest('.hud, .toast, .tutorial, .coach') && !e.parentElement.closest('.card')).sort((x, y) => area(y) - area(x))[0] || null;
  let words = 0, screens = 0, scroller = null;
  if (card) {
    words = (card.innerText || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    let best = card, bestOver = card.scrollHeight - card.clientHeight;
    for (const e of card.querySelectorAll('*')) { if (e.clientHeight < 40 || !visible(e)) continue; const o = e.scrollHeight - e.clientHeight; const st = getComputedStyle(e); if (o > bestOver && /(auto|scroll)/.test(st.overflowY)) { best = e; bestOver = o; } }
    scroller = best;
    // A «screen» is the phone's screen: since D-212 a panel shares it with the office (an upright sheet is shorter than
    // the screen), so its content is measured against the screen's height, not the sheet's.
    screens = Math.round((best.scrollHeight / Math.max(1, Math.max(best.clientHeight, vh * 0.8))) * 100) / 100;
  }
  const cut = [...document.querySelectorAll('body *')].filter((e) => {
    if (!visible(e) || !e.childNodes.length) return false;
    const st = getComputedStyle(e);
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    return own && e.scrollWidth > e.clientWidth + 1 && (st.textOverflow === 'ellipsis' || st.overflow === 'hidden' || st.overflowX === 'hidden');
  }).map((e) => e.textContent.trim().slice(0, 40));
  const toasts = [...document.querySelectorAll('.toast')].filter(visible).length;
  const badges = [...document.querySelectorAll('.badge')].filter(visible).length;
  const top = [...document.querySelectorAll('.hud .hud-tr > *, .hud .hud-tl > *, .hud .hud-top > *')].filter(visible).map((e) => Math.round(e.getBoundingClientRect().top / 10));
  const hudRows = new Set(top).size;
  return { controls: controls.length, railControls: inRail.length, hudControls: inHud.length, hudIds: inHud.map((e) => e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 14)), words, screens, cut: [...new Set(cut)], toasts, badges, hudRows, covered: covered.slice(0, 8), small: small.slice(0, 10), card: card ? card.id || card.className : null };
};

module.exports = { SIZES, MEASURE };
