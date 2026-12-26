/**
 * Platforms e2e (0.34.0, blocks 2–4, D-099): hidden for a new studio, the plan
 * offers platforms with their players and costs in words, an exclusive says
 * what the maker pays, the results list the platforms, products offer ports,
 * Empires Daily tells a new platform's arrival.
 * Usage: node tools/e2e/platforms.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-platforms';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const fastForward = (page, until) => page.evaluate((until) => {
  const g = window.__empires.game, s = g.state;
  for (let i = 0; i < 600000 && s.day < until; i++) {
    const d = s.pendingDecision;
    if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); continue; }
    g.tick();
  }
}, until);
const closeAll = async (page) => { for (let i = 0; i < 40 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(200); } };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = npAware(await browser.newPage({ viewport: { width: 1440, height: 900 } }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=505`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); });
  await closeAll(page);
  await page.click('#hud-new-project');
  await page.waitForTimeout(400);
  check('a new studio sees no platforms (revealed with the third game, D-062)', !(await page.isVisible('#np-platforms [data-platform]')));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.evaluate(() => { const E = window.__empires; E.unlockAll(); E.game.state.company.money = 150000; });
  await page.click('#hud-new-project');
  await page.waitForTimeout(400);
  const plats = await page.$$eval('#np-platforms [data-platform]', (xs) => xs.map((x) => x.dataset.platform));
  check('the plan offers the platforms on sale now (PC, a console, a handheld)', plats.join() === 'pc,kubo,pip', plats.join());
  check('PC is chosen by default', await page.isVisible('#np-platforms [data-platform="pc"].on'));
  // A cat puzzle: the console's players are few, the handheld's love it.
  await page.click('[data-topic="cat-puzzle"]');
  await page.waitForTimeout(200);
  const fits = await page.$$eval('#np-platforms [data-fit]', (xs) => xs.map((x) => `${x.closest('[data-platform]').dataset.platform}:${x.dataset.fit}`));
  check('each platform says in words whether its players like this game', fits.includes('kubo:bad') && fits.includes('pip:good'), fits.join());
  await page.click('#np-platforms [data-platform="pip"]');
  await page.waitForTimeout(200);
  await page.$eval('#np-platforms', (el) => el.scrollIntoView());
  await page.screenshot({ path: path.join(out, 'plan-platforms.png') });
  // Exclusive: only the handheld.
  await page.click('#np-platforms [data-platform="pc"]');
  await page.waitForTimeout(200);
  const ex = await page.textContent('#np-exclusive').catch(() => '');
  check('an exclusive says what the maker pays and what it means', /\d/.test(ex) && /(exclusiva|Exclusive)/i.test(ex), ex);
  await page.click('#np-platforms [data-platform="pc"]');
  await page.waitForTimeout(200);
  // The game itself: a kart (so the console is worth a port later).
  await page.click('[data-topic="kart"]');
  await page.waitForTimeout(200);
  const money0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('#start-project');
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => { const s = window.__empires.game.state; return { money: s.company.money, platforms: s.projects[0]?.platforms }; });
  check('the game is made for PC and Pip, its cost paid at the start', JSON.stringify(st.platforms) === '["pc","pip"]' && st.money < money0, JSON.stringify(st));
  await fastForward(page, 200);
  await page.waitForTimeout(500);
  await closeAll(page);
  const pid = await page.evaluate(() => window.__empires.game.state.projects[0].id);
  await page.evaluate((id) => window.__empires.ui.showResults(id), pid);
  await page.waitForTimeout(500);
  const line = await page.textContent('#res-platforms').catch(() => '');
  check('the results list the platforms', /PC/.test(line) && /Pip/.test(line), line);
  await page.screenshot({ path: path.join(out, 'results-platforms.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await closeAll(page);
  // Products: a port to the console is offered (only platforms with players for it).
  await page.evaluate(() => window.__empires.ui.showProducts());
  await page.waitForTimeout(900);
  const ports = await page.$$eval('[data-port]', (xs) => xs.map((x) => x.dataset.port));
  check('products offer ports to other platforms (never to one it is already on)', ports.length > 0 && !ports.includes('pip') && !ports.includes('pc'), ports.join());
  await page.screenshot({ path: path.join(out, 'products-ports.png') });
  if (ports.length) {
    await page.click(`[data-port="${ports[0]}"]`);
    await page.click(`[data-care-go^="port:"][data-care-go$=":${ports[0]}"]`); // B4 (D-207): the care window, then «Port it»
    await page.waitForTimeout(400);
    const job = await page.evaluate(() => window.__empires.game.state.support);
    check('a port starts as a support job', job && job.kind === 'port' && job.platformId === ports[0], JSON.stringify(job));
  }
  await closeAll(page);
  // Empires Daily: the emerging platform's announcement and launch.
  await fastForward(page, 3 * 365 + 7);
  await page.waitForTimeout(300);
  await closeAll(page);
  const news = await page.evaluate(() => window.__empires.game.state.world.news.filter((n) => n.kind.startsWith('platform_')).map((n) => `${n.kind}:${n.params.platform}`));
  check('Empires Daily announces and launches a new platform', news.includes('platform_announced:nimbo') && news.includes('platform_launched:nimbo'), news.join());
  if (await page.isVisible('#hud-news')) { await page.click('#hud-news'); await page.waitForTimeout(400); }
  const paper = await page.evaluate(() => document.body.innerText);
  check('no untranslated keys', !/platform\.|np\.platform|\{[a-z]+(:[a-z0-9]+)?\}/.test(paper + line + ex), '');
  await page.screenshot({ path: path.join(out, 'news-platform.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
