/**
 * Publisher deals e2e (0.33.0, block 11, D-097; D-226): the plan no longer offers
 * publishers (not even with the studio unlocked); a deal already signed in an older
 * save keeps running — the results say what the publisher kept, and the finance
 * window has its own line.
 * Usage: node tools/e2e/deals.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-deals';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = npAware(await browser.newPage({ viewport: { width: 1440, height: 900 } }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=404`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); });
  for (let i = 0; i < 4 && (await page.isVisible('.card .close')); i++) { await page.click('.card .close'); await page.waitForTimeout(200); }
  await page.click('#hud-new-project');
  await page.waitForTimeout(400);
  check('a new studio sees no publishers', !(await page.evaluate(() => !!document.querySelector('#np-deals, [data-publisher]'))));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__empires.unlockAll());
  await page.click('#hud-new-project');
  await page.waitForTimeout(400);
  // D-226: every step of the plan is in the page (hidden pages included): no publisher anywhere.
  const seen = await page.evaluate(() => !!document.querySelector('#np-deals, [data-publisher]'));
  const planOpen = await page.evaluate(() => !!document.querySelector('#start-project'));
  check('with the studio unlocked, the plan has no publisher step (D-226)', planOpen && !seen);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  for (let i = 0; i < 4 && (await page.isVisible('.card .close')); i++) { await page.click('.card .close'); await page.waitForTimeout(200); }
  // A deal already signed in an older save (the simulation still runs it).
  const money0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.evaluate(() => window.__empires.game.dispatch({ type: 'start_project', name: 'Viejo trato', topicId: 'kart', size: 'small', focus: 0.6, budget: 1000, days: 42, price: 9.99, publisher: 'lumen' }));
  await page.waitForTimeout(300);
  const st = await page.evaluate(() => { const s = window.__empires.game.state; return { money: s.company.money, deal: s.projects[0]?.deal, spent: s.projects[0]?.budget }; });
  check('an old deal still brings its advance', !!st.deal && st.deal.publisherId === 'lumen' && Math.abs(st.money - (money0 + st.deal.advance)) < 1, JSON.stringify(st));
  await page.evaluate(() => {
    const g = window.__empires.game, s = g.state;
    for (let i = 0; i < 400000 && s.day < 300; i++) {
      const d = s.pendingDecision;
      if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); continue; }
      g.tick();
    }
  });
  await page.waitForTimeout(800);
  for (let i = 0; i < 30 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); }
  const pid = await page.evaluate(() => window.__empires.game.state.projects[0].id);
  await page.evaluate((id) => window.__empires.ui.showResults(id), pid);
  await page.waitForTimeout(500);
  const line = await page.textContent('#res-deal').catch(() => '');
  check('the results say what the publisher kept', /Lumen/.test(line) && /\d/.test(line), line);
  await page.screenshot({ path: path.join(out, 'results-deal.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.click('#hud-money');
  await page.waitForTimeout(400);
  const fin = await page.textContent('#finance-card');
  check('the finance window has a line for publisher advances', /Adelantos de editoriales|Publisher advances/.test(fin));
  check('no untranslated keys', !/publisher\.|np\.deal|\{[a-z]+(:[a-z0-9]+)?\}/.test(fin + line));
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
