/**
 * Prerelease 1 (block 9) / D-143: the new-game plan is split into steps (wizard). Like a player, the e2e
 * scripts open the tab that holds a control before using it: `npAware(page)` wraps the
 * page's actions so any selector inside a hidden tab first clicks that tab.
 */
async function reveal(page, sel) {
  try {
    const el = await page.$(sel);
    if (!el) return;
    const tab = await el.evaluate((e) => { const p = e.closest('[data-panel]'); return p && p.hidden ? p.dataset.panel : null; });
    if (tab) await page.click(`#np-tab-${tab}`);
  } catch { /* not there (yet): the original call decides */ }
}
function npAware(page) {
  for (const m of ['click', 'check', 'uncheck', 'isVisible', 'isEnabled', 'isDisabled', 'fill', 'textContent', 'tap', 'hover', 'selectOption']) {
    const orig = page[m].bind(page);
    page[m] = async (sel, ...rest) => { if (typeof sel === 'string' && !sel.startsWith('#np-tab-')) await reveal(page, sel); return orig(sel, ...rest); };
  }
  return page;
}
module.exports = { npAware, reveal };
