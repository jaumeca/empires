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
 * - a retired top-bar button (`#hud-team`, `#hud-research`, `#hud-products`, `#hud-news`, `#hud-pets`,
 *   `#hud-bell`, `#hud-goal`, `#hud-move`) → the route that replaced it (Studio or Games and the tab, or Menu and the
 *   tile on a phone); `#hud-menu` / `#hud-decor` on a phone → Menu and the tile.
 *
 * Nothing is clicked for the script that a player could not click: every step is a visible control,
 * tapped through Playwright. What the scripts check is unchanged. Turn it off with EMPIRES_PLAYER=0.
 */

/** Retired top-bar buttons → where they live now: [Studio/Games destination, hub tab, phone tile]. */
const ROUTES = {
  '#hud-team': ['#hud-studio', 'team', '#hub-team'],
  '#hud-research': ['#hud-studio', 'research', '#hub-research'],
  '#hud-pets': ['#hud-studio', 'pets', '#hub-pets'],
  '#hud-bell': ['#hud-studio', null, '#hub-notices', '#hub-notices'],
  '#hud-goal': ['#hud-studio', null, '#hub-goal', '#hub-goal'],
  '#hud-move': ['#hud-studio', null, '#hub-move', '#hub-move'],
  '#hud-products': ['#hud-games', 'products', '#hub-products'],
  '#hud-news': ['#hud-games', 'daily', '#hub-daily'],
};
/**
 * The second team (D-175): with a main game, its line lives inside the main game's pill — a player taps the
 * pill, then the button in the project panel: the game's tab, its job, or «give it a game».
 */
const SECOND = { '#hud-second': '#pp-tab-second', '#hud-side': '#pp-side', '#hud-second-new': '#pp-second-new' };
/** Shown only on wide screens: on a phone they are tiles behind «Menu». */
const PHONE_TILES = { '#hud-menu': '#hub-menu', '#hud-decor': '#hub-decor' };

const shown = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('details:not([open]) > :not(summary)'); }, sel).catch(() => false);
const wait = (page, ms = 250) => page.waitForTimeout(ms);

/** Where a retired button's window is available now (the same rule the hub uses for its tabs). */
async function routeAvailable(page, sel) {
  const r = ROUTES[sel];
  return page.evaluate(([sel, tab]) => {
    const ui = window.__empires?.ui;
    if (!ui) return false;
    if (sel === '#hud-bell') return true;
    if (sel === '#hud-move') return !!window.__empires.game.state.office.moveOffer;
    if (sel === '#hud-goal') return !!document.querySelector('#hud-studio, #hud-more');
    const group = sel === '#hud-products' || sel === '#hud-news' ? 'games' : 'studio';
    if (group === 'games' && !window.__empires.game.state.projects.some((p) => p.result)) return false;
    return ui.hubTabsOf(group).some((t) => t.id === tab);
  }, [sel, r[1]]).catch(() => false);
}

/** B7 (D-210): a window that does not fit turns pages — tap «›» or «‹» until the page that holds `el` shows
 *  (once the window has finished splitting again after something inside changed). */
async function turnTo(page, orig, el) {
  await page.waitForFunction(() => !window.__empires?.ui?.pager?.pending, null, { timeout: 3000 }).catch(() => {});
  for (let i = 0; i < 12; i++) {
    const dir = await el.evaluate((e) => { if (!e.closest('.pg-off')) return 0; const pg = window.__empires?.ui?.pager; if (!pg) return 0; const at = pg.pageOf(e); return at < 0 || at === pg.page ? 0 : at > pg.page ? 1 : -1; }).catch(() => 0);
    if (!dir) break;
    await orig.click(dir > 0 ? '.pg-bar .pg-next' : '.pg-bar .pg-prev');
    await wait(page, 60);
  }
}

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
  // Retired buttons and wide-screen-only destinations.
  if (ROUTES[sel] && !(await page.$(sel).catch(() => null))) {
    const [dest, tab, tile, inStudio] = ROUTES[sel];
    const modal = await page.evaluate(() => window.__empires?.ui.modalKind ?? '').catch(() => '');
    if (modal === 'hub' && (await shown(page, tile))) return tile;
    if (inStudio && (await shown(page, inStudio))) return inStudio;
    if (await shown(page, dest)) {
      await orig.click(dest); await wait(page);
      if (!tab) return inStudio;
      const t = `[data-hub-tab="${tab}"]`;
      if (await shown(page, t)) return t;
      return null; // the destination opened on that window already (it was its first tab)
    }
    if (await shown(page, '#hud-more')) { await orig.click('#hud-more'); await wait(page); return tile; }
    return sel;
  }
  if (PHONE_TILES[sel] && !(await shown(page, sel)) && (await page.$(sel).catch(() => null))) {
    const modal = await page.evaluate(() => window.__empires?.ui.modalKind ?? '').catch(() => '');
    if (modal !== 'hub' && (await shown(page, '#hud-more'))) { await orig.click('#hud-more'); await wait(page); }
    return PHONE_TILES[sel];
  }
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
    if (typeof sel === 'string' && ROUTES[sel] && !(await page.$(sel).catch(() => null))) return routeAvailable(page, sel);
    if (typeof sel === 'string' && /^\[data-speed="?\d"?\]$/.test(sel) && !(await page.$(sel).catch(() => null))) return isVisible('#hud-playpause');
    if (typeof sel === 'string' && PHONE_TILES[sel] && !(await isVisible(sel, ...rest))) return isVisible('#hud-more');
    // B7 (D-210): something on another page of the window: a player looking for it turns the page.
    // Only the page is turned: a closed «More» stays closed (asking whether something shows is not opening it).
    const el = typeof sel === 'string' ? await page.$(sel).catch(() => null) : null;
    if (el && (await el.evaluate((x) => { if (!x.closest('.pg-off')) return false; for (let d = x.closest('details'); d; d = d.parentElement?.closest('details')) if (!d.open && d !== x && !d.querySelector(':scope > summary')?.contains(x)) return false; return true; }).catch(() => false))) await turnTo(page, orig, el);
    return isVisible(sel, ...rest);
  };
  // Reading or waiting for something inside a closed «More» opens it first, as a player would.
  for (const m of ['textContent', 'innerText', 'waitForSelector']) {
    const o = page[m].bind(page);
    page[m] = async (sel, ...rest) => {
      // Waiting for the game's bar: on a phone «Menu» is the launcher button.
      if (m === 'waitForSelector' && typeof sel === 'string' && PHONE_TILES[sel] && !(rest[0] && rest[0].state)) return o(`${sel}:visible, #hud-more:visible`, ...rest);
      if (typeof sel === 'string' && !ROUTES[sel] && !PHONE_TILES[sel] && !/data-speed/.test(sel)) await reach(page, orig, sel);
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
