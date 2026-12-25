/**
 * Big catalogue e2e (0.31.0, block 17): with many games the catalogue gets a
 * search box, filters, an order and "sagas together".
 * Usage: node tools/e2e/catalog.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-catalog';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let r = 0; r < 3; r++) { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } await page.waitForTimeout(450); if (!(await page.isVisible('.backdrop'))) break; } };
  await page.goto(`${base}/?fresh&debug&seed=181`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  const made = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 200000; E.ui.setSpeed(0);
    const plan = [['Rally', 'kart'], ['Rally 2', 'kart', 0], ['Islas', 'pirates'], ['Cocina', 'cooking'], ['Rally 3', 'kart', 1], ['Robots', 'robots'], ['Islas 2', 'pirates', 2], ['Granja', 'farm']];
    const ids = [];
    for (const [name, topicId, seq] of plan) {
      // A well-loved original (so it has fans for a sequel): test setup, not what is being tested.
      if (seq !== undefined) { const o = s.projects.find((p) => p.id === ids[seq]); if (o?.result) o.result.averageScore = Math.max(o.result.averageScore, 8); }
      const r = g.dispatch({ type: 'start_project', name, topicId, size: 'small', focus: 0.6, budget: 1500, days: 35, price: 9.99, sequelOf: seq === undefined ? undefined : ids[seq] });
      if (!r.ok) g.dispatch({ type: 'start_project', name, topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 35, price: 9.99 });
      ids.push(s.activeProjectId);
      for (let i = 0; i < 40000 && s.activeProjectId; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else g.tick(); }
      for (let i = 0; i < 8 * 3; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else g.tick(); }
    }
    return s.projects.filter((p) => p.result).length;
  });
  check('a studio with many games', made >= 7, `${made}`);
  await page.waitForTimeout(2500);
  await closeAll();
  await page.click('#hud-products');
  await page.waitForTimeout(400);
  check('the catalogue offers search, filters and order', (await page.isVisible('#catalog-search')) && (await page.isVisible('[data-catalog="filter"]')) && (await page.isVisible('[data-catalog="sort"]')));
  const all = await page.$$eval('#products-list .product', (xs) => xs.length);
  // Pulido: four years in, the catalogue was 28 screens long. The newest games are open; the rest are folded and counted.
  { const open = await page.$$eval('#products-list .product', (xs) => xs.filter((x) => !x.closest('details:not([open])')).length);
    check('the newest games are in sight, the older ones folded and counted', open === 6 && all > 6 && (await page.isVisible('#products-older > summary')) && new RegExp(String(all - 6)).test(await page.textContent('#products-older > summary')), `open ${open} of ${all}`); }
  await page.fill('#catalog-search', 'rally');
  await page.waitForTimeout(200);
  const names = await page.$$eval('#products-list .product .name', (xs) => xs.map((x) => x.textContent));
  check('searching narrows the list (and keeps focus while typing)', names.length > 0 && names.length < all && names.every((n) => /rally/i.test(n)) && (await page.evaluate(() => document.activeElement?.id === 'catalog-search')), JSON.stringify(names));
  await page.fill('#catalog-search', '');
  await page.click('[data-catalog="sort"] [data-value="score"]');
  await page.waitForTimeout(200);
  const scores = await page.$$eval('#products-list .score-mini', (xs) => xs.map((x) => parseFloat(x.textContent.replace(',', '.'))));
  check('ordered by best score', scores.every((v, i) => i === 0 || scores[i - 1] >= v), JSON.stringify(scores));
  await page.click('#catalog-sagas');
  await page.waitForTimeout(200);
  const heads = await page.$$eval('#products-list .saga-head', (xs) => xs.map((x) => x.textContent));
  check('sagas together, with a heading per saga', heads.length >= 1, JSON.stringify(heads));
  await page.screenshot({ path: path.join(out, 'catalog.png') });
  await page.fill('#catalog-search', 'zzzz');
  await page.waitForTimeout(200);
  check('no match says so', /Ningún juego|No game/.test(await page.textContent('#products-list')));
  await page.keyboard.press('t');
  await page.waitForTimeout(200);
  check('typing in the search box does not trigger shortcuts', await page.isVisible('#products-card'));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.fill('#catalog-search', '');
  await page.waitForTimeout(400);
  check('fits a phone in landscape', await page.evaluate(() => { const c = document.querySelector('#products-card'); return c.scrollWidth <= c.clientWidth + 2; }));
  await page.screenshot({ path: path.join(out, 'catalog-phone.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
