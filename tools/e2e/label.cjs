/**
 * Indie label e2e (0.37.0, D-109): pitches in the finance window, funding one
 * through the real UI, the game on its way, its release with news and the
 * money back; the same window on a phone in landscape.
 * Usage: node tools/e2e/label.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-label';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [label, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 844, height: 390 }]]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const closeAll = async () => { for (let i = 0; i < 8 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } };
    await page.goto(`${base}/?fresh&debug&seed=377`);
    await page.waitForTimeout(1500);
    await page.click('#start-game');
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 400000; s.company.reputation = 60; E.ui.setSpeed(0);
      E.advance(8); // a day: the first pitches arrive
    });
    await page.waitForTimeout(400);
    await closeAll();
    await page.click('#hud-money');
    await page.waitForTimeout(400);
    const n = await page.$$eval('#fin-label [data-pitch]', (xs) => xs.length);
    check(`${label}: the finance window shows the label's pitches`, n >= 1, `${n}`);
    const reads = await page.$$eval('#fin-label [data-pitch]', (xs) => xs.map((x) => x.dataset.read));
    check(`${label}: without games of the genre, the pitch is a blind bet`, reads.every((r) => r === 'unknown'), reads.join(','));
    await page.$eval('#fin-label', (el) => { const c = el.closest('.card'); c.scrollTop = el.offsetTop - 40; });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#finance-card').closest('.backdrop')).opacity === '1', null, { timeout: 10000 });
    await page.screenshot({ path: path.join(out, `label-${label}.png`) });
    const overflow = await page.$eval('#finance-card', (c) => c.scrollWidth > c.clientWidth + 1);
    check(`${label}: no horizontal overflow`, !overflow);
    const m0 = await page.evaluate(() => window.__empires.game.state.company.money);
    await page.click('#fin-label [data-label-fund]');
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => { const s = window.__empires.game.state; return { money: s.company.money, bets: s.company.label.bets.length, ask: s.company.label.bets[0]?.ask }; });
    check(`${label}: funding takes the money now`, after.bets === 1 && Math.abs(m0 - after.money - after.ask) < 1, JSON.stringify(after));
    check(`${label}: the game appears as in development`, /En desarrollo|In development/.test(await page.textContent('#fin-label')));
    await closeAll();
    // Months later: it comes out (moved forward for the test), with news and money back.
    await page.evaluate(() => { const E = window.__empires, s = E.game.state; s.company.label.bets[0].releaseDay = s.day + 1; E.advance(8); });
    await page.waitForTimeout(400);
    await closeAll();
    const done = await page.evaluate(() => { const s = window.__empires.game.state; const b = s.company.label.bets[0]; return { score: b.score, back: b.returned, news: s.world.news.some((n) => n.kind.startsWith('indie_') && n.kind !== 'indie_pitch') }; });
    check(`${label}: the game comes out with a score, money back and news`, done.score > 0 && done.back > 0 && done.news, JSON.stringify(done));
    await page.click('#hud-money');
    await page.waitForTimeout(400);
    check(`${label}: the window shows what came back`, /Lo que ya salió|Already out/.test(await page.textContent('#fin-label')));
    await page.$eval('#fin-label', (el) => { const c = el.closest('.card'); c.scrollTop = el.offsetTop - 40; });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#finance-card').closest('.backdrop')).opacity === '1', null, { timeout: 10000 });
    await page.screenshot({ path: path.join(out, `label-${label}-done.png`) });
    check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
    await page.close();
  }
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
