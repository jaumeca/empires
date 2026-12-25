/**
 * Move requirements e2e (D-141): the decor bar has a labelled «Move» button (with a dot
 * when a bigger office is within reach), the move dialog lists each requirement ticked
 * or not, confirming is disabled with the reason, and after a move there is a pause.
 * Usage: node tools/e2e/movereq.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { waitNote } = require('./lib/notes.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-movereq';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(browser, label, ctxOpts) {
  const page = npAware(await (await browser.newContext(ctxOpts)).newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=21`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0); E.game.state.company.money = 2000; E.ui.closeAll?.(); });
  await page.waitForTimeout(300);
  const openDecor = async () => { await page.click('#hud-decor'); await page.waitForTimeout(700); };
  await openDecor();
  const btn = await page.evaluate(() => { const b = document.querySelector('#decor-expand'); if (!b) return null; const r = b.getBoundingClientRect(); const bar = document.querySelector('.decor-top').getBoundingClientRect(); return { text: b.textContent.trim(), aria: b.getAttribute('aria-label'), inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0, dot: !!b.querySelector('.dot'), barFits: bar.left >= 0 && bar.right <= innerWidth }; });
  check(`${label}: the decor bar shows a labelled Move button, in view`, !!btn && /Mudanza/.test(btn.aria) && btn.inView && btn.barFits, JSON.stringify(btn));
  check(`${label}: no «ready» dot while it cannot be afforded`, btn && !btn.dot);
  await page.screenshot({ path: path.join(out, `${label}-decor.png`) });
  await page.click('#decor-expand');
  await page.waitForTimeout(500);
  const dlg = await page.evaluate(() => ({ reqs: [...document.querySelectorAll('#move-reqs li')].map((li) => `${li.dataset.req}:${li.classList.contains('ok') ? 'ok' : 'no'}`), disabled: document.querySelector('#expand-confirm')?.disabled, title: document.querySelector('#expand-confirm')?.title || '' }));
  check(`${label}: the dialog lists the requirements, money missing`, dlg.reqs.includes('milestone:ok') && dlg.reqs.includes('money:no') && dlg.reqs.includes('cooldown:ok'), dlg.reqs.join(','));
  check(`${label}: confirming is disabled with the reason`, dlg.disabled === true && dlg.title.length > 0, dlg.title);
  await page.screenshot({ path: path.join(out, `${label}-reqs.png`) });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  // Money arrives: a note, and the button shows it is ready.
  await page.evaluate(() => { const E = window.__empires; E.game.state.company.money = 200000; E.game.tick(); for (let i = 0; i < 8; i++) E.game.tick(); E.ui.closeAll?.(); });
  await page.waitForTimeout(400);
  // UX (D-170): one note at a time — wait for it to come up.
  const note = await waitNote(page, 'oficina más grande');
  const toast = note.text || (note.tray ? '(only in the tray)' : '');
  check(`${label}: a note says a bigger office is available`, /oficina más grande/.test(toast), toast.slice(0, 160));
  await openDecor();
  const ready = await page.evaluate(() => ({ dot: !!document.querySelector('#decor-expand .dot'), cls: document.querySelector('#decor-expand')?.className }));
  check(`${label}: the Move button shows it is ready`, ready.dot, JSON.stringify(ready));
  await page.click('#decor-expand');
  await page.waitForTimeout(500);
  const ok = await page.evaluate(() => ({ disabled: document.querySelector('#expand-confirm')?.disabled, reqs: [...document.querySelectorAll('#move-reqs li.no')].length }));
  check(`${label}: all requirements met, confirm enabled`, ok.disabled === false && ok.reqs === 0, JSON.stringify(ok));
  await page.click('#expand-confirm');
  await page.waitForTimeout(800);
  const moved = await page.evaluate(() => window.__empires.game.state.office.size);
  check(`${label}: the move happens`, moved === 'studio', moved);
  // Right after: the next one needs games and a pause — shown, never a dead end.
  await page.evaluate(() => { const E = window.__empires; E.game.state.company.money = 5_000_000; E.ui.closeAll?.(); });
  await page.waitForTimeout(300);
  await openDecor();
  await page.click('#decor-expand');
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => ({ reqs: [...document.querySelectorAll('#move-reqs li')].map((li) => `${li.dataset.req}:${li.classList.contains('ok') ? 'ok' : 'no'}`), cd: document.querySelector('#move-reqs li[data-req="cooldown"]')?.textContent || '', disabled: document.querySelector('#expand-confirm')?.disabled, hint: document.querySelector('#move-reqs .hint')?.textContent || '' }));
  check(`${label}: after a move, the games and the pause are shown as pending`, after.reqs.includes('games:no') && after.reqs.includes('cooldown:no') && /\d+ días/.test(after.cd) && after.disabled === true, JSON.stringify(after));
  // M6: no meta «nothing is blocked forever» text any more (the owner asked for natural requirements): it says what happens when they are met.
  check(`${label}: it says plainly what happens once everything is met`, /Cuando se cumpla todo/.test(after.hint) && !/para siempre|jugando/.test(after.hint), after.hint);
  await page.screenshot({ path: path.join(out, `${label}-after.png`) });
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
