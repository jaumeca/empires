/**
 * Postponed launch e2e (D-138): at the planned date the game offers «no date»;
 * nothing is published on its own, the HUD says «no date» with a clear Publish
 * button, the project window distinguishes the planned date from the decision, and
 * pressing Publish releases it.
 * Usage: node tools/e2e/postpone.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-postpone';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(browser, label, ctxOpts) {
  const page = npAware(await (await browser.newContext(ctxOpts)).newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=12`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  // A game whose planned date arrives tomorrow (other questions answered as they come).
  await page.evaluate(() => {
    const E = window.__empires, g = E.game;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0);
    g.dispatch({ type: 'start_project', name: 'Sin Prisa', topicId: 'space-farm', size: 'small', focus: 0.4, budget: 500, days: 28, price: 10 });
    for (let i = 0; i < 8 * 40; i++) {
      const d = g.state.pendingDecision;
      if (d?.kind === 'deadline') break;
      if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0].id }); else g.tick();
    }
    E.ui.closeAll?.();
    E.ui.setSpeed(1);
  });
  await page.waitForSelector('[data-option="wait"]', { timeout: 15000 }).catch(() => {});
  const opts = await page.evaluate(() => [...document.querySelectorAll('.option[data-option]')].map((b) => b.dataset.option));
  check(`${label}: at the planned date, «no date» is offered next to publishing`, opts.includes('wait') && opts.includes('release'), opts.join(','));
  await page.screenshot({ path: path.join(out, `${label}-deadline.png`) });
  await page.click('[data-option="wait"]');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__empires.ui.setSpeed(4));
  await page.waitForTimeout(6000);
  const st = await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects[s.projects.length - 1]; return { phase: p.phase, open: p.openEndedSince, day: s.day, deadline: p.originalDeadlineDay, deadlineAsked: s.pendingDecision?.kind === 'deadline' }; });
  check(`${label}: days pass and nothing is published on its own (and the date question doesn't come back)`, st.phase !== 'released' && st.open !== undefined && st.day > st.deadline && !st.deadlineAsked, JSON.stringify(st));
  await page.evaluate(() => { const E = window.__empires; E.ui.setSpeed(0); E.ui.closeAll?.(); });
  await page.waitForTimeout(300);
  const hud = await page.evaluate(() => ({ text: document.querySelector('.project-pill')?.textContent || '', btn: !!document.querySelector('#hud-release') }));
  check(`${label}: the HUD says «no date» and shows a clear Publish button`, /sin fecha/i.test(hud.text) && hud.btn, JSON.stringify(hud));
  await page.click('.project-pill');
  await page.waitForTimeout(400);
  const pp = await page.evaluate(() => ({ date: document.querySelector('#pp-date')?.textContent || '', hint: document.querySelector('#pp-date-hint')?.textContent || '' }));
  check(`${label}: the project window shows the planned day apart from the decision to publish`, /Sin fecha/.test(pp.date) && /previsto para el día \d+/.test(pp.hint), JSON.stringify(pp));
  await page.screenshot({ path: path.join(out, `${label}-project.png`) });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.click('#hud-release', { force: true });
  await page.waitForTimeout(300);
  await page.click('#confirm-release');
  await page.waitForTimeout(800);
  const rel = await page.evaluate(() => { const s = window.__empires.game.state; return s.projects[s.projects.length - 1].phase; });
  check(`${label}: pressing Publish releases it`, rel === 'released', rel);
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
