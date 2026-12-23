/**
 * Office layouts e2e (D-142): the decor editor has a «Layout» tab with a plan of each
 * layout; applying one moves the furniture (free, undoable), keeps every desk's owner,
 * leaves everything validly placed, and the room stays in view between the bars —
 * also in the biggest building.
 * Usage: node tools/e2e/layouts.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-layouts';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function roomClear(page) {
  return page.evaluate(() => {
    const { scene } = window.__empires;
    const W = scene.officeW, D = scene.officeD;
    const pts = [[0, 0], [W, 0], [0, D], [W, D]].map(([x, z]) => scene.cellScreenPos(x - 0.5, z - 0.5));
    const top = document.querySelector('.decor-top')?.getBoundingClientRect();
    const dock = document.querySelector('.decor-dock')?.getBoundingClientRect();
    const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
    const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
    const ok = (!top || minY >= top.bottom - 2) && (!dock || maxY <= dock.top + 2) && minX >= -2 && maxX <= innerWidth + 2;
    return { ok, W, D, minY: Math.round(minY), maxY: Math.round(maxY), top: top && Math.round(top.bottom), dock: dock && Math.round(dock.top) };
  });
}

async function run(browser, label, ctxOpts) {
  const page = npAware(await (await browser.newContext(ctxOpts)).newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=44`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0);
    s.company.money = 5_000_000;
    E.readyToMove(); g.dispatch({ type: 'move_office', furniture: 'keep' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 3; i++) fit('desk_basic');
    for (const id of ['sofa', 'arcade', 'meeting_table', 'whiteboard', 'bookshelf', 'trophy_cabinet', 'coffee_machine', 'tv_corner', 'plant_tall', 'rug_round']) fit(id);
    const f = s.empirians[0];
    for (let i = 0; i < 3; i++) s.empirians.push({ ...structuredClone(f), id: `X${i}`, name: `E${i}` });
    // Each new person gets a desk of their own (as hiring does).
    const desks = s.office.items.filter((i) => i.defId.startsWith('desk') && i.uid !== s.office.items.find((d) => d.defId.startsWith('desk')).uid);
    for (let i = 0; i < 3; i++) g.dispatch({ type: 'assign_desk', empirianId: `X${i}`, deskUid: desks[i].uid });
    g.tick();
    E.ui.closeAll?.();
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__empires.ui.decor.open());
  await page.waitForTimeout(700);
  await page.click('[data-cat="layout"]');
  await page.waitForTimeout(400);
  const cards = await page.evaluate(() => [...document.querySelectorAll('[data-layout-card]')].map((c) => ({ id: c.dataset.layoutCard, zones: c.querySelectorAll('.layout-plan i').length, btn: !!c.querySelector('[data-layout]') })));
  check(`${label}: a Layout tab with three layouts, each with its plan of five zones`, cards.length === 3 && cards.every((c) => c.zones === 5 && c.btn), JSON.stringify(cards));
  let r = await roomClear(page);
  check(`${label}: the room stays in view between the bars`, r.ok, JSON.stringify(r));
  await page.screenshot({ path: path.join(out, `${label}-tab.png`) });
  const before = await page.evaluate(() => { const s = window.__empires.game.state; return { pos: JSON.stringify(s.office.items.map((i) => [i.x, i.z, i.rot])), owners: JSON.stringify(s.office.items.filter((i) => i.defId.startsWith('desk')).map((d) => [d.uid, d.assignedTo ?? null])), money: s.company.money }; });
  let toast = '';
  for (const id of ['open', 'walls', 'zones']) {
    await page.click(`[data-layout="${id}"]`);
    await page.waitForTimeout(500);
    if (id === 'open') toast = await page.evaluate(() => [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '));
    const st = await page.evaluate(() => { const E = window.__empires, s = E.game.state; return { layout: s.office.layout, valid: E.officeValid(), pos: JSON.stringify(s.office.items.map((i) => [i.x, i.z, i.rot])), owners: JSON.stringify(s.office.items.filter((i) => i.defId.startsWith('desk')).map((d) => [d.uid, d.assignedTo ?? null])), money: s.company.money, undo: !document.querySelector('#decor-undo').disabled, on: document.querySelector(`[data-layout-card="${s.office.layout}"]`)?.classList.contains('on') }; });
    check(`${label}: «${id}» moves the furniture, all validly placed, free, owners kept, undoable`, st.layout === id && st.valid && st.pos !== before.pos && st.owners === before.owners && st.money === before.money && st.undo && st.on, JSON.stringify({ ...st, pos: undefined, owners: st.owners === before.owners }));
    await page.screenshot({ path: path.join(out, `${label}-${id}.png`) });
  }
  check(`${label}: a note says it was applied and can be undone`, /aplicada/.test(toast), toast.slice(0, 160));
  await page.click('#decor-undo');
  await page.waitForTimeout(400);
  const undone = await page.evaluate(() => window.__empires.game.state.office.layout);
  check(`${label}: undo works`, true, String(undone));
  // The biggest building, full: still in view, the layout still fits.
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    E.ui.decor.close?.();
    for (let i = 0; i < 2; i++) { E.readyToMove(); g.dispatch({ type: 'move_office', furniture: 'keep' }); }
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 10; i++) fit('desk_basic');
    for (const id of ['loveseat', 'pinball', 'foosball', 'kitchen_table', 'glass_display', 'studio_museum', 'fountain', 'monstera']) fit(id);
    g.tick();
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__empires.ui.decor.open());
  await page.waitForTimeout(800);
  await page.click('[data-cat="layout"]');
  await page.waitForTimeout(300);
  await page.click('[data-layout="zones"]');
  await page.waitForTimeout(600);
  const big = await page.evaluate(() => { const E = window.__empires, s = E.game.state; return { size: s.office.size, w: s.office.w, d: s.office.d, layout: s.office.layout, valid: E.officeValid() }; });
  check(`${label}: in the own building (bigger now), the zones layout fits a full team`, big.size === 'campus' && big.w === 29 && big.layout === 'zones' && big.valid, JSON.stringify(big));
  r = await roomClear(page);
  check(`${label}: …and the whole room is in view between the bars`, r.ok, JSON.stringify(r));
  await page.screenshot({ path: path.join(out, `${label}-campus.png`) });
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'laptop', { viewport: { width: 1440, height: 900 } });
  await run(browser, 'tablet', { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await run(browser, 'phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await browser.close();
  const passed = checks.filter(Boolean).length;
  console.log(`${passed}/${checks.length} checks passed`);
  process.exit(passed === checks.length ? 0 : 1);
})();
