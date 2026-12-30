/**
 * Creative identity & special editions e2e (0.28.0, D-085..D-088): audience and
 * direction appear only when unlocked; a game made with an identity shows it in
 * "Your games"; contextual critics; a remaster offered only for an old beloved game.
 * Usage: node tools/e2e/creative.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-creative';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = npAware(await browser.newPage({ viewport: { width: 1440, height: 900 } }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } };
  await page.goto(`${base}/?fresh&debug&seed=88`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); E.ui.showNewProject(); });
  await page.waitForTimeout(300);
  check('a new studio: no audience or direction yet (D-062)', !(await page.isVisible('[data-audience]')) && !(await page.isVisible('[data-direction]')));
  await closeAll();
  await page.evaluate(() => { const E = window.__empires; E.unlockAll(); E.game.state.company.money = 90000; E.ui.showNewProject(); });
  await page.waitForTimeout(300);
  check('with experience: audience and direction to choose', (await page.locator('[data-audience]').count()) === 3 && (await page.locator('[data-direction]').count()) === 4);
  await page.click('[data-audience="core"]');
  await page.click('[data-direction="deep"]');
  // D-231: each choice says what it changes, with the simulation's own numbers.
  const fx = await page.evaluate(() => { const g = (sel) => document.querySelector(sel)?.textContent ?? ''; return { price: g('[data-audience="core"] [data-fx="price"]'), reach: g('[data-audience="family"] [data-fx="reach"]'), ceiling: g('[data-direction="deep"] [data-fx="ceiling"]'), work: g('[data-direction="accessible"] [data-fx="work"]'), deepWork: g('[data-direction="deep"] [data-fx="work"]'), bet: g('[data-direction="experimental"] [data-fx="bet"]'), none: document.querySelectorAll('[data-direction="none"] .fx, [data-audience="all"] .fx').length }; });
  check('D-231: each audience and direction shows what it changes (demanding players pay more, families buy more…)', /\+30\s%/.test(fx.price) && /\+15\s%/.test(fx.reach) && /\+0,4|\+0\.4/.test(fx.ceiling) && /−20\s%/.test(fx.work) && /−1,2|−1\.2/.test(fx.bet) && fx.none === 0, JSON.stringify(fx));
  check('…the good with ▲ (less work) and the costs with ▼ (more work)', /▲/.test(fx.price) && /▲/.test(fx.work) && /▼/.test(fx.deepWork) && /\+25\s%/.test(fx.deepWork), JSON.stringify([fx.work, fx.deepWork]));
  await page.evaluate(() => document.getElementById('np-identity')?.scrollIntoView());
  await page.screenshot({ path: path.join(out, 'identity.png') });
  await page.click('#np-tab-summary');
  await page.waitForTimeout(300);
  const stakes = await page.textContent('#np-stakes').catch(() => '');
  check('D-231: the summary sums up what is at stake before starting', /jugáis|stake/.test(stakes) && /Precio que aceptan|Price they accept/.test(stakes) && /Techo de nota|Score ceiling/.test(stakes), stakes.slice(0, 160));
  await page.click('#start-project');
  await page.waitForTimeout(300);
  const p = await page.evaluate(() => { const s = window.__empires.game.state; const q = s.projects.find((x) => x.id === s.activeProjectId); return q && { a: q.audience, d: q.direction }; });
  check('the game starts with its identity', p?.a === 'core' && p?.d === 'deep', JSON.stringify(p));
  const res = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    for (let i = 0; i < 40000 && s.activeProjectId; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else E.advance(1); }
    const q = s.projects[0];
    return { quotes: q.result.reviews.map((r) => r.quote.key), vision: s.ledger.some((l) => l.text.key.startsWith('ledger.moment.vision_test.')) };
  });
  check('a deep game meets its testers (vision moment)', res.vision);
  for (let k = 0; k < 3; k++) { await page.waitForTimeout(400); await closeAll(); }
  await page.evaluate(() => { const s = window.__empires.game.state; const q = s.projects[0]; q.result.averageScore = 8.4; q.result.releasedDay = s.day - 800; q.result.salesEnded = true; });
  // Results waiting in the queue can replace the catalogue: reopen it until it is the one shown.
  for (let k = 0; k < 6 && !(await page.isVisible('#products-card [data-identity]')); k++) { await closeAll(); await page.evaluate(() => window.__empires.ui.showProducts?.() ?? document.getElementById('hud-products')?.click()); await page.waitForTimeout(500); }
  const cat = await page.evaluate(() => ({ identity: document.querySelector('[data-identity]')?.textContent ?? '', remaster: !!document.querySelector('[data-support="remaster"]') }));
  check('"Your games" shows its identity in words', /exigentes|Demanding/.test(cat.identity) && /Profunda|Deep/.test(cat.identity), cat.identity);
  check('an old beloved game can be remastered (and only then is the button there)', cat.remaster);
  await page.screenshot({ path: path.join(out, 'catalogue.png') });
  const qtext = await page.evaluate(() => [...document.querySelectorAll('.review .quote, .quote')].map((e) => e.textContent).join(' | '));
  check('no raw review keys anywhere', !/review\.ctx|review\.q/.test(qtext + (await page.textContent('body'))));
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
