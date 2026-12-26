/**
 * Prerelease 1 (block 9) / D-143: the new-game plan is split into steps (wizard). Like a player, the e2e
 * scripts open the tab that holds a control before using it: `npAware(page)` wraps the
 * page's actions so any selector inside a hidden tab first clicks that tab.
 */
/** B4 (D-207): a choice on another page of a grid — turn pages with › (or ‹) until it shows. */
async function turnPage(page, el) {
  for (let i = 0; i < 12; i++) {
    const st = await el.evaluate((e) => { if (!e.hidden && !e.closest('[hidden]')) return 'ok'; const bar = e.parentElement?.nextElementSibling; if (!bar?.classList.contains('pager')) return 'ok'; const items = [...e.parentElement.children]; const first = items.findIndex((x) => !x.hidden); return items.indexOf(e) > first ? 'next' : 'prev'; });
    if (st === 'ok') return;
    await el.evaluate((e, d) => e.parentElement.nextElementSibling.querySelectorAll('.pg-b')[d === 'next' ? 1 : 0].click(), st);
    await page.waitForTimeout(60);
  }
}
async function reveal(page, sel) {
  try {
    const el = await page.$(sel);
    if (!el) return;
    const tab = await el.evaluate((e) => { const p = e.closest('[data-panel]'); return p && p.hidden ? p.dataset.panel : null; });
    if (tab) await page.click(`#np-tab-${tab}`);
    // B4 (D-207): a step can have several screens — press «Next» like a player until it shows (or a grid page holds it).
    for (let i = 0; i < 8 && (await el.evaluate((e) => !!e.closest('.np-page')?.hidden)); i++) await page.click('#np-forward');
    await turnPage(page, el);
  } catch { /* not there (yet): the original call decides */ }
}
function npAware(page) {
  for (const m of ['click', 'check', 'uncheck', 'isVisible', 'isEnabled', 'isDisabled', 'fill', 'textContent', 'tap', 'hover', 'selectOption']) {
    const orig = page[m].bind(page);
    page[m] = async (sel, ...rest) => { if (typeof sel === 'string' && !sel.startsWith('#np-tab-')) await reveal(page, sel); return orig(sel, ...rest); };
  }
  return page;
}
module.exports = { npAware, reveal, turnPage };
