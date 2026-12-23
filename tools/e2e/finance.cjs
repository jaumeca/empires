/**
 * Finance e2e (0.31.0, D-092): the money in the HUD opens the studio's books;
 * income and costs by category; after a year, the closing (toast, history bars).
 * Usage: node tools/e2e/finance.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-finance';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { await page.evaluate(() => { const E = window.__empires, g = E.game; E.ui.setSpeed(0); for (let i = 0; i < 5 && g.state.pendingDecision; i++) { const d = g.state.pendingDecision; g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); } }); for (let r = 0; r < 3; r++) { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } await page.waitForTimeout(450); if (!(await page.isVisible('.backdrop'))) break; } };
  // Windows queued by the UI (results, recap, news) open a moment after the last one closes: wait until none has appeared for a while.
  const quiet = async () => { await page.evaluate(() => { const u = window.__empires.ui; if (Array.isArray(u.queuedResults)) u.queuedResults.length = 0; }); for (let k = 0, calm = 0; k < 30 && calm < 6; k++) { if (await page.isVisible('.backdrop')) { calm = 0; await closeAll(); } else calm++; await page.waitForTimeout(400); } };
  await page.goto(`${base}/?fresh&debug&seed=171`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); });
  await quiet();
  await page.click('#hud-money');
  await page.waitForTimeout(400);
  check('the money in the HUD opens the studio\'s finances', await page.isVisible('#finance-card'));
  check('…and says so when nothing has moved yet (day one)', /Aún no hay movimientos|No money has moved/.test(await page.textContent('#finance-card')));
  await closeAll();
  // Play a year and a bit: games, sales, the closing.
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    for (let i = 0; i < 400000 && s.day < 372; i++) {
      const d = s.pendingDecision;
      if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); continue; }
      if (!s.activeProjectId && !s.contracts.active) g.dispatch({ type: 'start_project', name: `Juego ${s.projects.length + 1}`, topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
      g.tick();
    }
  });
  await page.waitForTimeout(800);
  const toasts = await page.$$eval('.toast', (xs) => xs.map((x) => x.textContent).join(' | '));
  check('closing the year is announced', /Año 1 cerrado|Year 1 closed/.test(toasts) || (await page.evaluate(() => window.__empires.game.state.ledger.some((l) => l.kind === 'finance'))), toasts.slice(0, 200));
  await quiet();
  await page.click('#hud-money');
  await page.waitForTimeout(400);
  const txt = await page.textContent('#finance-card');
  check('both years side by side, with sales as income', /Año 2|Year 2/.test(txt) && /Año 1|Year 1/.test(txt) && /Ventas de juegos|Game sales/.test(txt));
  check('profit per year as bars', (await page.$$('.fin-bar')).length === 2);
  check('no untranslated keys', !/fin\.|\{[a-z]+\}/.test(txt), txt.match(/fin\.[a-z._]+/)?.[0] ?? '');
  await page.screenshot({ path: path.join(out, 'finance.png') });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(400);
  const fits = await page.evaluate(() => { const c = document.querySelector('#finance-card'); return c.scrollWidth <= c.clientWidth + 2; });
  check('fits a phone in landscape (no sideways scroll)', fits);
  await page.screenshot({ path: path.join(out, 'finance-phone.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
