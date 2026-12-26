/**
 * UX simplification (D-169…D-174): the e2e scripts reach controls the way a player does.
 *
 * Since the simplification, several controls live one tap further away than when most scripts were
 * written: the speeds in a small menu, Team / Research / Pets / the tray inside «Studio», the
 * catalogue / Daily inside «Games», everything behind «Menu» on a phone, and secondary options inside
 * «More» sections that start closed. Like `npAware` for the plan's tabs (D-143), `playerAware(page)`
 * wraps the page's actions so that, before using a selector, it taps what a player would tap first:
 *
 * - a control inside a closed «More» (details) → its summary;
 * - a control inside a hidden tab of the plan → that tab (as npAware);
 * - a speed button (`[data-speed="N"]`) → the speed menu first; `[data-speed="0"]` → the pause button;
 * - the second team's line inside the main game's pill (`#hud-second`, `#hud-side`, `#hud-second-new`) → the
 *   pill, then its button in the project panel (D-175);
 * - a retired button (`#hud-team`, `#hud-pets`, `#hud-products`, `#hud-news`, `#hud-bell`, `#hud-move`, `#hud-more`)
 *   or a tile of the retired «More» hub → the section of the bar and its tab that replaced it (D-212);
 * - a control of the bar hidden by an open panel (phones sideways) → the panel is closed first;
 * - the Menu's old chips (`[data-menu-tab]`) → the tabs of the Menu section.
 *
 * Nothing is clicked for the script that a player could not click: every step is a visible control,
 * tapped through Playwright. What the scripts check is unchanged. Turn it off with EMPIRES_PLAYER=0.
 */

/**
 * D-212: one bar of sections. Retired buttons → where they live now: [section button, its tab, then what to tap in it].
 * A tab is a `[data-sec-tab]` of the section's head; `null` = the section opens on the right window already.
 */
const ROUTES = {
  '#hud-team': ['#hud-studio', 'team'],
  '#hud-pets': ['#hud-studio', 'pets'],
  '#hud-more': ['#hud-studio', 'overview'],
  '#hud-bell': ['#hud-notices', null],
  '#hud-move': ['#hud-studio', 'overview', '#hub-move'],
  '#hud-products': ['#hud-games', 'products'],
  '#hud-news': ['#hud-market', 'daily'],
};
/**
 * The second team (D-175): with a main game, its line lives inside the main game's pill — a player taps the
 * pill, then the button in the project panel: the game's tab, its job, or «give it a game».
 */
const SECOND = { '#hud-second': '#pp-tab-second', '#hud-side': '#pp-side', '#hud-second-new': '#pp-second-new' };
/** Tiles of the retired «More» hub → the control that does it now (in the bar, or a section's tab). */
const TILES = {
  '#hub-team': '[data-sec-tab="team"]', '#hub-pets': '[data-sec-tab="pets"]', '#hub-research': '#hud-research', '#hub-goal': '#hud-goal',
  '#hub-products': '#hud-products', '#hub-daily': '#hud-news', '#hub-menu': '#hud-menu', '#hub-decor': '#hud-decor', '#hub-tasks': '#hub .task-list',
};
/** The Menu's own chips became the tabs of its section. */
const alias = (sel) => sel.replace(/\[data-menu-tab="?([a-z]+)"?\]/g, '[data-sec-tab="$1"]');

const shown = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('details:not([open]) > :not(summary)'); }, sel).catch(() => false);
const wait = (page, ms = 250) => page.waitForTimeout(ms);

/** Where a retired button's window is available now (the same rule the bar uses for its sections' tabs). */
async function routeAvailable(page, sel) {
  const r = ROUTES[sel];
  return page.evaluate(([sel, dest, tab]) => {
    const ui = window.__empires?.ui;
    if (!ui) return false;
    if (sel === '#hud-bell') return !!document.querySelector('#hud-notices');
    if (sel === '#hud-move') return !!window.__empires.game.state.office.moveOffer;
    if (sel === '#hud-more') return !!document.querySelector('#hud-studio');
    const sec = { '#hud-studio': 'studio', '#hud-games': 'games', '#hud-market': 'market' }[dest];
    return !!document.querySelector(dest) && ui.sectionTabs(sec).some((t) => t.id === tab);
  }, [sel, r[0], r[1]]).catch(() => false);
}

/** D-212: a control of the bar or of the bottom of the screen hidden by an open panel (the status gives way on a
 *  phone held sideways): a player closes the panel first. */
async function clearPanel(page, orig, sel) {
  if (!/^#hud-/.test(sel)) return;
  const hidden = await page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return !(r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'); }, sel).catch(() => false);
  if (!hidden) return;
  for (let i = 0; i < 3 && (await page.evaluate(() => document.documentElement.hasAttribute('data-panel')).catch(() => false)); i++) {
    await orig.click('.backdrop.panel-host .card.sheet > .close').catch(() => {}); await wait(page, 200);
  }
}

/** D-212 replaced B7's pages with a body that scrolls: Playwright scrolls a control into view by itself. */
async function turnTo() {}

/** Taps what a player taps before `sel`; returns the selector to use for the action itself. */
async function reach(page, orig, sel) {
  if (typeof sel !== 'string') return sel;
  // The speeds.
  const sp = /^\[data-speed="?(\d)"?\]$/.exec(sel);
  if (sp) {
    if (await shown(page, sel)) return sel;
    if (sp[1] === '0') return (await page.evaluate(() => window.__empires?.game.clock.speed === 0).catch(() => false)) ? null : '#hud-playpause';
    if (await shown(page, '#hud-speed-menu')) { await orig.click('#hud-speed-menu'); await wait(page, 150); }
    return sel;
  }
  // The second team's line inside the main game's pill.
  if (SECOND[sel] && (await page.$(`#hud-project ${sel}`).catch(() => null))) {
    await orig.click('#hud-project'); await wait(page);
    return SECOND[sel];
  }
  // Retired buttons and hub tiles.
  if (TILES[sel] && !(await page.$(sel).catch(() => null))) sel = TILES[sel];
  if (ROUTES[sel] && !(await page.$(sel).catch(() => null))) {
    const [dest, tab, then] = ROUTES[sel];
    await clearPanel(page, orig, dest);
    if (!(await shown(page, dest))) return sel;
    const cur = await page.evaluate(() => window.__empires?.ui.modalKind ?? '').catch(() => '');
    const t = tab && `[data-sec-tab="${tab}"]`;
    // Tapping the open section again would close it: tap its tab instead.
    if (!(t && (await shown(page, t)))) { await orig.click(dest); await wait(page); }
    if (t && (await shown(page, t)) && cur !== tab) { await orig.click(t); await wait(page); }
    return then ?? null;
  }
  await clearPanel(page, orig, sel);
  // Inside a closed «More», or a hidden tab of the plan.
  try {
    const el = await page.$(sel);
    if (!el) return sel;
    const steps = await el.evaluate((e) => {
      const out = [];
      const p = e.closest('[data-panel]');
      if (p && p.hidden) out.push({ tab: p.dataset.panel });
      else if (p && e.closest('[hidden]')) out.push({ grid: true });
      // B4 (D-207): a grid that turns pages («‹ 1 de 2 ›») outside the plan, like «What next?».
      else if (!p && e.hidden && e.parentElement?.nextElementSibling?.classList.contains('pager')) out.push({ grid: true });
      const closed = [];
      for (let d = e.closest('details'); d; d = d.parentElement?.closest('details')) if (!d.open && e !== d.querySelector(':scope > summary') && !d.querySelector(':scope > summary')?.contains(e)) closed.unshift(d);
      for (const d of closed) { if (!d.id) d.id = `more-${Math.random().toString(36).slice(2, 8)}`; out.push({ details: d.id }); }
      return out;
    });
    for (const s of steps) {
      if (s.tab) {
        await orig.click(`#np-tab-${s.tab}`);
        // B4 (D-207): several screens per step, and grids that turn pages.
        for (let i = 0; i < 8 && (await el.evaluate((e) => !!e.closest('.np-page')?.hidden)); i++) await orig.click('#np-forward');
        await require('../np.cjs').turnPage(page, el);
      }
      else if (s.grid) await require('../np.cjs').turnPage(page, el);
      else if (s.details) { const sum = await page.$(`#${s.details} > summary`); if (sum) await turnTo(page, orig, sum); await orig.click(`#${s.details} > summary`); await wait(page, 120); }
    }
    // B7 (D-210): a window that does not fit turns pages — tap «›» or «‹» until the page that holds it shows
    // (once the window has finished splitting again after a «More» opened).
    await turnTo(page, orig, el);
  } catch { /* not there (yet): the original call decides */ }
  return sel;
}

function playerAware(page) {
  if (process.env.EMPIRES_PLAYER === '0' || page.__playerAware) return page;
  page.__playerAware = true;
  const orig = {};
  for (const m of ['click', 'tap', 'check', 'uncheck', 'fill', 'hover', 'selectOption', 'dblclick', 'press']) orig[m] = page[m].bind(page);
  for (const m of ['click', 'tap', 'check', 'uncheck', 'fill', 'hover', 'selectOption', 'dblclick', 'press']) {
    page[m] = async (sel, ...rest) => {
      if (typeof sel === 'string') sel = alias(sel);
      if (typeof sel !== 'string' || sel.startsWith('#np-tab-')) return orig[m](sel, ...rest);
      const to = await reach(page, orig, sel);
      if (to === null) return undefined; // already where the player wanted (e.g. paused already)
      return orig[m](to, ...rest);
    };
  }
  /** Opens (tapping its summary) every closed «More» around `sel`, as a player looking for it would. */
  page.openMore = async (sel) => { await reach(page, orig, sel); await wait(page, 150); };
  // Visibility of a retired button = whether its window can be reached now; of a speed = the time control.
  const isVisible = page.isVisible.bind(page);
  page.isVisible = async (sel, ...rest) => {
    if (typeof sel === 'string') sel = alias(sel);
    if (typeof sel === 'string' && TILES[sel] && !(await page.$(sel).catch(() => null))) sel = TILES[sel];
    if (typeof sel === 'string' && ROUTES[sel] && !(await page.$(sel).catch(() => null))) return routeAvailable(page, sel);
    if (typeof sel === 'string' && /^\[data-speed="?\d"?\]$/.test(sel) && !(await page.$(sel).catch(() => null))) return isVisible('#hud-playpause');
    // B7 (D-210): something on another page of the window: a player looking for it turns the page.
    // Only the page is turned: a closed «More» stays closed (asking whether something shows is not opening it).
    return isVisible(sel, ...rest);
  };
  // Reading or waiting for something inside a closed «More» opens it first, as a player would.
  for (const m of ['textContent', 'innerText', 'waitForSelector']) {
    const o = page[m].bind(page);
    page[m] = async (sel, ...rest) => {
      if (typeof sel === 'string') sel = alias(sel);
      if (typeof sel === 'string' && TILES[sel] && !(await page.$(sel).catch(() => null))) sel = TILES[sel];
      if (m === 'waitForSelector' && typeof sel === 'string' && sel === '#hub') sel = '#hub, .card.sheet[data-sec]';
      if (typeof sel === 'string' && !ROUTES[sel] && !/data-speed/.test(sel)) await reach(page, orig, sel);
      return o(sel, ...rest);
    };
  }
  return page;
}

/** Wraps a browser so every page it opens (directly or through a context) is player-aware. */
function wrapBrowser(browser) {
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (...a) => playerAware(await newPage(...a));
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (...a) => {
    const ctx = await newContext(...a);
    const np = ctx.newPage.bind(ctx);
    ctx.newPage = async (...b) => playerAware(await np(...b));
    return ctx;
  };
  return browser;
}

module.exports = { playerAware, wrapBrowser, ROUTES };
