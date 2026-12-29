/**
 * D-214: helpers for the decoration panel (a panel beside the bar of sections, like every window).
 * - decorCat(page, cat): shows a category — opens its tab (Furniture, Zones, Style, Pets, Storeroom) and
 *   scrolls the catalogue to it; unfolds the panel first if it was folded.
 * - roomClear(page): the room's four floor corners on screen are inside the screen and clear of the panel
 *   and of the placing bar (the editor never covers the place being decorated).
 */
const GROUP = { kits: 'zones', rooms: 'zones', layout: 'zones', style: 'style', pets: 'pets', pet: 'pets', stored: 'stored' };

async function decorCat(page, cat, opts = {}) {
  if (await page.evaluate(() => !!document.querySelector('.decor-panel.collapsed'))) { await page.click('#decor-collapse', opts); await page.waitForTimeout(150); }
  const g = GROUP[cat] || 'items';
  const on = await page.evaluate((g) => !!document.querySelector(`.decor-groups [data-group="${g}"].on`), g);
  if (!on) { await page.click(`.decor-groups [data-group="${g}"]`, opts); await page.waitForTimeout(200); }
  if (await page.$(`.decor-tabs [data-cat="${cat}"]`)) { await page.click(`.decor-tabs [data-cat="${cat}"]`, opts); await page.waitForTimeout(250); }
}

async function roomClear(page) {
  return page.evaluate(() => {
    const { scene } = window.__empires;
    const W = scene.officeW, D = scene.officeD;
    const pts = [[0, 0], [W, 0], [0, D], [W, D]].map(([x, z]) => scene.cellScreenPos(x - 0.5, z - 0.5));
    const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
    const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
    const covers = [...document.querySelectorAll('.decor-panel:not(.away), .decor-place')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
    // A corner of the room under a bar = covered (the room is a diamond: its corners are what sticks out).
    const hidden = pts.filter((p) => covers.some((r) => p.x > r.left + 2 && p.x < r.right - 2 && p.y > r.top + 2 && p.y < r.bottom - 2));
    const ok = !hidden.length && minX >= -2 && maxX <= innerWidth + 2 && minY >= -2 && maxY <= innerHeight + 2;
    const panel = document.querySelector('.decor-panel')?.getBoundingClientRect();
    return { ok, hidden: hidden.length, minY: Math.round(minY), maxY: Math.round(maxY), minX: Math.round(minX), maxX: Math.round(maxX), panel: panel && [Math.round(panel.left), Math.round(panel.top), Math.round(panel.right), Math.round(panel.bottom)], H: innerHeight, W: innerWidth };
  });
}

module.exports = { decorCat, roomClear };
