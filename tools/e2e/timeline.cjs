/**
 * Studio timeline e2e (0.32.0, blocks 13 and 15): after two years, the story
 * window groups memories by year with that year's games, best game, profit and
 * the industry's award winners (ours or the rivals').
 * Usage: node tools/e2e/timeline.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-timeline';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let r = 0; r < 3; r++) { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } await page.waitForTimeout(450); if (!(await page.isVisible('.backdrop'))) break; } };
  await page.goto(`${base}/?fresh&debug&seed=191`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0);
    for (let i = 0; i < 800000 && s.day < 365 * 2 + 5; i++) {
      const d = s.pendingDecision;
      if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); continue; }
      if (!s.activeProjectId && !s.contracts.active && s.day < 365 * 2 - 60) g.dispatch({ type: 'start_project', name: `Juego ${s.projects.length + 1}`, topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
      g.tick();
    }
    for (let i = 0; i < 20 && s.pendingDecision; i++) { const d = s.pendingDecision; g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); }
    return { day: s.day, awards: (s.world.awardsHistory ?? []).length };
  });
  check('two years played, with award ceremonies in the industry history', st.awards >= 2, JSON.stringify(st));
  await page.waitForTimeout(1500);
  for (let i = 0; i < 60 && (await page.isVisible('.backdrop')); i++) { await closeAll(); }
  await page.evaluate(() => window.__empires.ui.showStory());
  await page.waitForTimeout(500);
  const years = await page.$$eval('#story-timeline .tl-year', (xs) => xs.map((x) => ({ y: x.dataset.year, open: x.open })));
  check('the story is grouped by year, newest first and open', years.length >= 2 && years[0].open && !years[1].open && Number(years[0].y) > Number(years[1].y), JSON.stringify(years));
  const y1 = await page.textContent('#story-timeline .tl-year[data-year="1"] summary');
  check('each year says how many games, the best one and the profit', /juegos|games/.test(y1) && /Mejor|Best/.test(y1) && /Beneficio|Profit/.test(y1), y1);
  await page.click('#story-timeline .tl-year[data-year="1"] summary');
  await page.waitForTimeout(300);
  check('a past year opens on tap', await page.evaluate(() => document.querySelector('#story-timeline .tl-year[data-year="1"]').open));
  const aw = await page.$$eval('#story-timeline [data-award-who]', (xs) => xs.map((x) => x.textContent));
  check('the year\'s award winners are shown (ours or rivals\')', aw.length >= 1, JSON.stringify(aw.slice(0, 3)));
  check('no untranslated keys', !/tl\.|\{[a-z]+(:[a-z0-9]+)?\}/.test(await page.textContent('#story-timeline')));
  await page.screenshot({ path: path.join(out, 'timeline.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
