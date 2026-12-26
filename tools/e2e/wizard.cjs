/**
 * New game wizard e2e (D-143): the plan goes screen by screen with Back and Next; the
 * choices survive going back and forth; the plan line and the estimate stay in sight;
 * the last screen sums it all up with a way back to each step; the start button is there.
 * Also the very first game (three short screens). Laptop, tablet and phone.
 * Usage: node tools/e2e/wizard.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-wizard';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const visible = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0 && !e.closest('[hidden]'); }, sel);
const step = (page) => page.evaluate(() => document.querySelector('.np-step.on')?.dataset.tab);

async function run(browser, label, ctxOpts) {
  const page = await (await browser.newContext(ctxOpts)).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=52`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  // The very first game: three short screens.
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); E.ui.closeAll?.(); E.ui.showNewProject(); });
  await page.waitForTimeout(500);
  const first = await page.evaluate(() => [...document.querySelectorAll('.np-step')].map((b) => b.dataset.tab));
  check(`${label}: the first game has three short screens`, JSON.stringify(first) === '["game","production","summary"]', JSON.stringify(first));
  check(`${label}: on the first screen there is Next but no Back and no Start`, (await visible(page, '#np-forward')) && !(await visible(page, '#np-back')) && !(await visible(page, '#start-project')));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  // An experienced studio: the full plan.
  await page.evaluate(() => { const E = window.__empires; E.unlockAll(); E.game.state.company.money = 200000; E.ui.closeAll?.(); E.ui.showNewProject(); });
  await page.waitForTimeout(600);
  const steps = await page.evaluate(() => [...document.querySelectorAll('.np-step')].map((b) => b.dataset.tab));
  check(`${label}: the plan goes game → production → content → market → summary`, JSON.stringify(steps) === '["game","production","content","market","summary"]', JSON.stringify(steps));
  check(`${label}: the plan line and the estimate are in sight`, (await visible(page, '#np-strip')) && (await visible(page, '#np-prod')));
  await page.screenshot({ path: path.join(out, `${label}-1-game.png`) });
  // Choices on the first screens (B4: the topic, then size and price; the name is on the summary).
  const topic = await page.evaluate(() => [...document.querySelectorAll('[data-topic]')].map((b) => b.dataset.topic)[2]);
  await page.click(`[data-topic="${topic}"]`);
  await page.click('#np-forward');
  await page.waitForTimeout(250);
  check(`${label}: Next first shows the rest of the game step (size and price), Back appears`, (await step(page)) === 'game' && (await visible(page, '.np-page:not([hidden]) .seg')) && (await visible(page, '#np-back')));
  await page.click('.np-page:not([hidden]) #np-sizes [data-size="medium"]'); // B5 (D-208): the ladder starts with the minigame
  await page.waitForTimeout(200);
  const strip1 = await page.textContent('#np-strip');
  check(`${label}: the plan line follows the choices`, /mediano/i.test(strip1), strip1);
  await page.click('#np-forward');
  await page.waitForTimeout(250);
  // B5 (D-208): the price has its own screen, still in «The game».
  check(`${label}: Next shows the price, still in the game step`, (await step(page)) === 'game' && (await visible(page, '.np-page:not([hidden]) #np-price')));
  await page.click('#np-forward');
  await page.waitForTimeout(250);
  check(`${label}: Next goes to production`, (await step(page)) === 'production' && (await visible(page, '#np-back')));
  // B4: buttons instead of sliders — + until 3000 €.
  for (let i = 0; i < 30 && Number(await page.$eval('#np-budget', (e) => e.dataset.value)) < 3000; i++) await page.click('#np-budget-plus');
  check(`${label}: the budget goes up with its + button (no slider)`, Number(await page.$eval('#np-budget', (e) => e.dataset.value)) === 3000 && !(await page.$('.np-wizard input[type=range]')));
  await page.click('#np-forward');
  await page.waitForTimeout(250);
  check(`${label}: then content`, (await step(page)) === 'content');
  const feat = await page.evaluate(() => [...document.querySelectorAll('.feature:not([disabled])')].map((b) => b.dataset.feature)[0]);
  await page.click(`[data-feature="${feat}"]`);
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(out, `${label}-3-content.png`) });
  // Back to the start: nothing lost.
  await page.click('#np-back'); await page.waitForTimeout(150);
  await page.click('#np-back'); await page.waitForTimeout(150);
  const kept = await page.evaluate((tp) => ({ step: document.querySelector('.np-step.on')?.dataset.tab, budget: document.querySelector('#np-budget').dataset.value, topic: document.querySelector(`[data-topic="${tp}"]`)?.classList.contains('on'), medium: document.querySelector('.np-panel[data-panel="game"] #np-sizes [data-size="medium"]')?.classList.contains('on') }), topic);
  check(`${label}: going back keeps every choice`, kept.step === 'game' && kept.budget === '3000' && kept.topic && kept.medium, JSON.stringify(kept));
  // Straight to the summary from the steps; the name is written there.
  await page.click('#np-tab-summary');
  await page.waitForTimeout(250);
  await page.fill('#np-name', 'Faro Nocturno');
  await page.waitForTimeout(150);
  const sum = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.np-sum-row')].map((r) => r.dataset.sum), name: document.querySelector('.np-page[data-panel="summary"]:not([hidden]) #np-name')?.value, strip: document.querySelector('#np-strip')?.textContent || '', text: document.querySelector('#np-summary')?.textContent || '', start: !!document.querySelector('#start-project') && !document.querySelector('#start-project').closest('[hidden]') }));
  check(`${label}: the summary lists every part of the plan (and the name to write)`, sum.name !== undefined && ['topic', 'production', 'content', 'market'].every((k) => sum.rows.includes(k)), sum.rows.join(','));
  check(`${label}: …with the choices made (name, budget, feature)`, sum.name === 'Faro Nocturno' && /Faro Nocturno/.test(sum.strip) && /3\.?000/.test(sum.text) && sum.text.length > 40, sum.text.slice(0, 160));
  check(`${label}: the start button is on the summary`, sum.start && (await visible(page, '#start-project')));
  await page.screenshot({ path: path.join(out, `${label}-5-summary.png`) });
  await page.click('[data-edit="content"]');
  await page.waitForTimeout(200);
  const edit = await page.evaluate((f) => ({ step: document.querySelector('.np-step.on')?.dataset.tab, on: document.querySelector(`[data-feature="${f}"]`)?.classList.contains('on') }), feat);
  check(`${label}: «Change» goes back to that step with the choice still made`, edit.step === 'content' && edit.on, JSON.stringify(edit));
  await page.click('#np-tab-summary');
  await page.waitForTimeout(200);
  await page.click('#start-project');
  await page.waitForTimeout(600);
  const started = await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects[s.projects.length - 1]; return p ? { name: p.name, size: p.size, budget: p.budget, features: p.features } : null; });
  check(`${label}: the game starts with the plan as chosen`, started && started.name === 'Faro Nocturno' && started.size === 'medium' && started.features.includes(feat), JSON.stringify(started));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  check(`${label}: no sideways overflow`, !overflow);
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'laptop', { viewport: { width: 1440, height: 900 } });
  await run(browser, 'tablet', { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await run(browser, 'phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await browser.close();
  const passed = checks.filter(Boolean).length;
  console.log(`${passed}/${checks.length} checks passed`);
  process.exit(passed === checks.length ? 0 : 1);
})();
