/**
 * Funds e2e (D-137): a plan that would leave no money for the first days of production
 * says so before starting (what is missing) and is refused with the reason; the
 * bank appears in Finances when money is short (terms before signing); going into
 * the red opens a window that explains it and the ways out — never a game over.
 * Usage: node tools/e2e/funds.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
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
  // B4 (D-207): + until the top of the budget (buttons instead of a slider).
  await page.evaluate(() => { const b = document.querySelector('#np-budget-plus'); for (let i = 0; i < 60 && !b.disabled; i++) b.click(); });
  await page.waitForTimeout(200);
  const chip = await page.evaluate(() => { const c = document.querySelector('#np-funds'); return c ? { bad: c.classList.contains('bad'), text: c.textContent, short: Number(c.dataset.short || 0) } : null; });
  check(`${label}: with the whole budget, the plan shows what is missing for the first days`, !!chip && chip.bad && chip.short > 0, JSON.stringify(chip));
  await page.click('#start-project');
  await page.waitForTimeout(300);
  const refused = await page.evaluate(() => ({ toast: [...document.querySelectorAll('.toast, .btn-why')].map((x) => x.textContent).join(' | ') /* B1 (D-204): the reason may be next to the button */, projects: window.__empires.game.state.projects.length, open: !!document.querySelector('#start-project') }));
  check(`${label}: it is refused with the reason (cost, reserve, what is missing), and nothing starts`, refused.projects === 0 && refused.open && /gastos|costs/i.test(refused.toast) && /Faltan|missing/i.test(refused.toast), refused.toast);
  await page.screenshot({ path: path.join(out, `${label}-plan.png`) });
  await page.evaluate(() => { const b = document.querySelector('#np-budget-minus'); for (let i = 0; i < 60 && Number(document.querySelector('#np-budget').dataset.value) > 1000; i++) b.click(); });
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
  // M5: the weekly bill (when, how much, line by line) and the bank's three loans, with their terms before signing.
  const week = await page.evaluate(() => ({ lines: document.querySelectorAll('#fin-week [data-bill]').length, total: document.querySelector('#week-total')?.textContent || '', short: !!document.querySelector('#week-short') }));
  check(`${label}: Finances shows the next payday with its parts and that the money will not cover it`, week.lines >= 1 && /€/.test(week.total) && week.short, JSON.stringify(week));
  const bank = await page.evaluate(() => ({ offers: document.querySelectorAll('#fin-loan [data-offer]').length, open: document.querySelectorAll('#fin-loan [data-take]').length, text: document.querySelector('#fin-loan [data-offer="micro"]')?.textContent || '' }));
  check(`${label}: the bank shows three loans; the small one is open with its interest, term and instalment`, bank.offers === 3 && bank.open >= 1 && /%/.test(bank.text) && /semana/.test(bank.text), bank.text.slice(0, 200));
  const closed = await page.evaluate(() => document.querySelector('#fin-loan [data-offer="expansion"] .why')?.textContent || '');
  check(`${label}: a bigger loan says what track record it needs`, /juegos publicados/.test(closed), closed);
  // Choose an amount: the preview follows (instalment and total before signing).
  const prev0 = await page.evaluate(() => document.querySelector('[data-preview="micro"]').textContent);
  await page.evaluate(() => { const r = document.querySelector('[data-amount="micro"]'); r.value = r.min; r.dispatchEvent(new Event('input', { bubbles: true })); });
  const prev1 = await page.evaluate(() => ({ p: document.querySelector('[data-preview="micro"]').textContent, b: document.querySelector('[data-take="micro"]').textContent, v: Number(document.querySelector('[data-amount="micro"]').value) }));
  check(`${label}: moving the amount updates the instalment and the total`, prev1.p !== prev0 && /\d/.test(prev1.b), JSON.stringify(prev1));
  const before = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('[data-take="micro"]');
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ money: window.__empires.game.state.company.money, loans: (window.__empires.game.state.company.loans || []).length, row: document.querySelector('#fin-loans [data-loan]')?.textContent || '', repay: !!document.querySelector('#fin-loans [data-repay]') }));
  check(`${label}: taking the loan pays in the chosen amount and lists it with what is still owed`, after.money === before + prev1.v && after.loans === 1 && after.repay && /Pendiente/.test(after.row), JSON.stringify(after));
  await page.screenshot({ path: path.join(out, `${label}-bank.png`), fullPage: true });
  // B7 (D-210): a window that does not fit turns pages — each button is measured where the player sees it.
  await page.isVisible('#fin-loans [data-repay]');
  const tapB = await page.evaluate(() => document.querySelector('#fin-loans [data-repay]').getBoundingClientRect().height >= 44);
  const hasT = await page.evaluate(() => !!document.querySelector('#fin-loan [data-take]'));
  if (hasT) await page.isVisible('#fin-loan [data-take]');
  const tapT = !hasT || (await page.evaluate(() => document.querySelector('#fin-loan [data-take]').getBoundingClientRect().height >= 44));
  const tap = tapB && tapT;
  check(`${label}: the bank's buttons are easy to tap`, tap);
  const fits = await page.evaluate(() => { const c = document.querySelector('#finance-card'); return c ? c.scrollWidth <= c.clientWidth + 1 : false; });
  check(`${label}: the finance window fits without sideways scrolling`, fits);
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
