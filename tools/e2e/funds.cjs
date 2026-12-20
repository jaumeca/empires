/**
 * Funds e2e (D-137): a plan that would leave no money for the first days of production
 * says so before starting (what is missing) and is refused with the reason; the
 * bank appears in Finances when money is short (terms before signing); going into
 * the red opens a window that explains it and the ways out — never a game over.
 * Usage: node tools/e2e/funds.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('playwright');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-funds';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(browser, label, ctxOpts) {
  const page = npAware(await (await browser.newContext(ctxOpts)).newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=7`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0); });

  // 1. Spending everything: the estimate says what is missing, the start button says why.
  await page.evaluate(() => window.__empires.ui.showNewProject());
  await page.waitForTimeout(400);
  await page.evaluate(() => { const r = document.querySelector('#np-budget'); r.value = r.max; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(200);
  const chip = await page.evaluate(() => { const c = document.querySelector('#np-funds'); return c ? { bad: c.classList.contains('bad'), text: c.textContent, short: Number(c.dataset.short || 0) } : null; });
  check(`${label}: with the whole budget, the plan shows what is missing for the first days`, !!chip && chip.bad && chip.short > 0, JSON.stringify(chip));
  await page.click('#start-project');
  await page.waitForTimeout(300);
  const refused = await page.evaluate(() => ({ toast: [...document.querySelectorAll('.toast')].map((x) => x.textContent).join(' | '), projects: window.__empires.game.state.projects.length, open: !!document.querySelector('#start-project') }));
  check(`${label}: it is refused with the reason (cost, reserve, what is missing), and nothing starts`, refused.projects === 0 && refused.open && /gastos|costs/i.test(refused.toast) && /Faltan|missing/i.test(refused.toast), refused.toast);
  await page.screenshot({ path: path.join(out, `${label}-plan.png`) });
  await page.evaluate(() => { const r = document.querySelector('#np-budget'); r.value = 1000; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(200);
  const ok = await page.evaluate(() => { const c = document.querySelector('#np-funds'); return c ? { bad: c.classList.contains('bad'), text: c.textContent } : null; });
  check(`${label}: a modest budget shows the money that will be left`, !!ok && !ok.bad, JSON.stringify(ok));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // 2. Into the red: a window that explains it (not a game over), with the way to the bank.
  await page.evaluate(() => { const E = window.__empires; E.game.state.company.money = -300; E.ui.setSpeed(4); });
  await page.waitForSelector('#red-card', { timeout: 15000 }).catch(() => {});
  const red = await page.evaluate(() => ({ open: !!document.querySelector('#red-card'), ways: document.querySelectorAll('#red-card .red-ways li').length, fits: (() => { const c = document.querySelector('#red-card'); return c ? c.scrollWidth <= c.clientWidth + 1 : false; })() }));
  check(`${label}: going into the red opens a window with the ways out`, red.open && red.ways === 4 && red.fits, JSON.stringify(red));
  await page.screenshot({ path: path.join(out, `${label}-red.png`) });
  await page.click('#red-finance');
  await page.waitForTimeout(400);
  const bank = await page.evaluate(() => ({ text: document.querySelector('#fin-loan')?.textContent || '', btn: !!document.querySelector('#loan-take') }));
  check(`${label}: Finances shows the bank's offer with its terms before signing`, bank.btn && /%/.test(bank.text), bank.text.slice(0, 160));
  const before = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('#loan-take');
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ money: window.__empires.game.state.company.money, loan: window.__empires.game.state.company.loan, repay: !!document.querySelector('#loan-repay') }));
  check(`${label}: taking the loan pays it in and shows what is still owed`, after.money > before && !!after.loan && after.repay, JSON.stringify(after));
  await page.screenshot({ path: path.join(out, `${label}-bank.png`) });
  const tap = await page.evaluate(() => { const b = document.querySelector('#loan-repay').getBoundingClientRect(); return b.height >= 44; });
  check(`${label}: the bank's button is easy to tap`, tap);
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'laptop', { viewport: { width: 1440, height: 900 } });
  await run(browser, 'phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await browser.close();
  const passed = checks.filter(Boolean).length;
  console.log(`${passed}/${checks.length} checks passed`);
  process.exit(passed === checks.length ? 0 : 1);
})();
