/**
 * Marketing e2e (0.27.0, D-083/D-084): announcing a game from its panel (a
 * promise, a campaign; once), and the yearly Empires Expo as an optional
 * decision with levels of investment.
 * Usage: node tools/e2e/marketing.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-marketing';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } };
  await page.goto(`${base}/?fresh&debug&seed=71`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  // First game: nothing to announce (D-062).
  await page.evaluate(() => { const E = window.__empires, g = E.game; g.dispatch({ type: 'tutorial', action: 'skip' }); g.state.company.money = 40000; g.dispatch({ type: 'start_project', name: 'Primero', topicId: 'kart', size: 'small', focus: 0.6, budget: 500, days: 35, price: 9.99 }); E.ui.setSpeed(0); E.ui.showProjectPanel(); });
  await page.waitForTimeout(400);
  check('the very first game has no "announce" button', !(await page.isVisible('#pp-announce')));
  await closeAll();
  await page.evaluate(() => { const E = window.__empires, g = E.game; for (let i = 0; i < 30000 && g.state.activeProjectId; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else E.advance(1); } E.unlockAll(); g.dispatch({ type: 'start_project', name: 'Faro', topicId: 'pirates', size: 'small', focus: 0.5, features: ['customization'], budget: 500, days: 42, price: 9.99 }); });
  for (let k = 0; k < 3; k++) { await page.waitForTimeout(500); await closeAll(); }
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  // Windows waiting in the queue (the first game's results) can replace the panel: reopen it until it shows.
  for (let k = 0; k < 6 && !(await page.isVisible('#pp-announce')); k++) { await closeAll(); await page.evaluate(() => window.__empires.ui.showProjectPanel()); await page.waitForTimeout(500); }
  await page.openMore('#pp-announce'); // UX (D-172): «More options: … announce»
  check('the next game can be announced from its panel', await page.isVisible('#pp-announce'));
  await page.evaluate(() => document.getElementById('pp-announce').click()); // the panel re-renders as the project advances
  await page.waitForTimeout(300);
  check('…with promises in words (none, a date, polished, everything planned)', (await page.locator('[data-promise]').count()) === 4);
  await page.click('[data-promise="polish"]');
  await page.click('[data-campaign="1"]');
  await page.screenshot({ path: path.join(out, 'announce.png') });
  const m0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('#announce-confirm');
  await page.waitForTimeout(300);
  const a = await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects.find((q) => q.id === s.activeProjectId); return { announced: p.announced, money: s.company.money }; });
  check('…announced with its promise and campaign, paid', a.announced?.promise === 'polish' && a.announced?.campaign === 1 && m0 - a.money === 2000, JSON.stringify(a));
  await page.evaluate(() => window.__empires.ui.showProjectPanel());
  await page.waitForTimeout(300);
  check('…once: the panel shows the promise, no second announcement', !(await page.isVisible('#pp-announce')) && (await page.isVisible('#pp-promise')));
  await closeAll();
  // The Empires Expo, on its dates.
  const expo = await page.evaluate(() => { const E = window.__empires, s = E.game.state; s.day = 185; s.eventLog.lastDay = null; s.world.expoYear = 0; return E.forceEvent('expo'); });
  await page.waitForTimeout(600);
  const opts = await page.evaluate(() => (window.__empires.game.state.pendingDecision?.options ?? []).map((o) => o.id));
  check('the Empires Expo arrives on its dates with levels of investment (keynote, stand, visit, skip)', expo && ['keynote', 'stand', 'visit', 'skip'].every((x) => opts.includes(x)), JSON.stringify(opts));
  await page.screenshot({ path: path.join(out, 'expo.png') });
  const r = await page.evaluate(() => { const g = window.__empires.game, s = g.state, d = s.pendingDecision; const m = s.company.money; g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: 'stand' }); const p = s.projects.find((q) => q.id === s.activeProjectId); return { paid: m - s.company.money, shown: p.expoShown, year: s.world.expoYear }; });
  check('…a modest stand: paid, the game is remembered at launch, once a year', r.paid === 2500 && r.shown === 'stand' && r.year === 1, JSON.stringify(r));
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
