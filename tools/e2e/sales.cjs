/**
 * Games on sale e2e (D-224): a card on the game screen lists the games on sale and the money
 * each one brings in a week; a tap opens the game's results; the head folds it (remembered on
 * this device); it gives way to dialogs; folded by default on a phone.
 * Usage: node tools/e2e/sales.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-sales';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function setup(page) {
  await page.goto(`${base}/?fresh&debug&seed=151`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); s.company.money = 150000; E.ui.setSpeed(0);
    for (const [n, t] of [['Kart Uno', 'kart'], ['Piratas del Mar', 'pirates']]) {
      g.dispatch({ type: 'start_project', name: n, topicId: t, size: 'small', focus: 0.6, budget: 1500, days: 30, price: 9.99 });
      for (let i = 0; i < 40000 && s.activeProjectId; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else E.advance(1); }
      E.advance(24 * 9);
    }
  });
  await settle(page);
}
/** Answers what is pending and closes every window (results queue up after a launch). */
async function settle(page) {
  for (let r = 0; r < 4; r++) {
    await page.evaluate(() => { const E = window.__empires, g = E.game, s = g.state; for (let i = 0; i < 20 && s.pendingDecision; i++) { const d = s.pendingDecision; g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); } });
    for (let i = 0; i < 10 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
    await page.waitForTimeout(500);
    if (!(await page.isVisible('.backdrop'))) break;
  }
  await page.evaluate(() => window.__empires.ui.renderHud(true));
  await page.waitForTimeout(200);
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.evaluate(() => localStorage.removeItem('empires.ui.salesFolded')).catch(() => {});
    await setup(page);
    const card = await page.evaluate(() => {
      const s = window.__empires.game.state;
      const rows = [...document.querySelectorAll('#hud-sales [data-sale]')].map((r) => ({ id: r.dataset.sale, text: r.textContent }));
      const onSale = s.projects.filter((p) => p.result && !p.result.salesEnded).map((p) => ({ id: p.id, name: p.name, week: p.result.weekRevenue }));
      return { visible: !document.querySelector('#hud-sales').hidden, head: document.querySelector('#hud-sales-head')?.textContent ?? '', rows, onSale };
    });
    check('the card shows on the game screen with the games on sale', card.visible && card.rows.length === card.onSale.length && card.rows.length >= 1, JSON.stringify(card.rows.map((r) => r.text)));
    check('each row says the game, its money this week and in total', card.rows.every((r) => card.onSale.some((p) => p.id === r.id && r.text.includes(p.name))) && card.rows.every((r) => /€/.test(r.text) && /(sem\.|wk)/.test(r.text) && /(en total|in total)/.test(r.text)));
    check('the head adds up the week', /\d/.test(card.head) && /(sem\.|wk)/.test(card.head), card.head);
    const box = await page.$eval('#hud-sales', (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight }; });
    check('it sits in the bottom-right corner, inside the screen', box.x + box.w <= box.vw && box.y + box.h <= box.vh && box.x > box.vw / 2 && box.y > box.vh / 2, JSON.stringify(box));
    const overlap = await page.evaluate(() => { const a = document.querySelector('#hud-sales').getBoundingClientRect(); return [...document.querySelectorAll('.hud-bottom > *')].some((b) => { const r = b.getBoundingClientRect(); return r.width && !(r.right <= a.left || r.left >= a.right || r.bottom <= a.top || r.top >= a.bottom); }); });
    check('it covers none of the bottom buttons', !overlap);
    await page.screenshot({ path: path.join(out, 'sales-desktop.png') });
    // A tap on a game opens its results; the card gives way to the window.
    const first = card.rows[0].id;
    await settle(page);
    await page.click(`[data-sale="${first}"]`);
    await page.waitForTimeout(500);
    const opened = await page.evaluate(() => ({ kind: window.__empires.ui.modalKind, hidden: document.querySelector('#hud-sales').hidden }));
    check('a tap on a game opens its results', opened.kind === `results:${first}`, opened.kind);
    check('the card gives way to the window', opened.hidden === true);
    await settle(page);
    check('…and comes back when it closes', await page.isVisible('#hud-sales-head'));
    // Fold: one line, remembered on this device.
    await page.click('#hud-sales-head');
    await page.waitForTimeout(200);
    const folded = await page.evaluate(() => ({ rows: document.querySelectorAll('#hud-sales [data-sale]').length, cls: document.querySelector('#hud-sales').className, stored: localStorage.getItem('empires.ui.salesFolded') }));
    check('the head folds the card to one line (remembered on this device)', folded.rows === 0 && /folded/.test(folded.cls) && folded.stored === '1', JSON.stringify(folded));
    await page.screenshot({ path: path.join(out, 'sales-folded.png') });
    await page.click('#hud-sales-head');
    await page.waitForTimeout(200);
    check('…and unfolds it again', (await page.$$('#hud-sales [data-sale]')).length >= 1);
    // Decorating: out of the way.
    await settle(page);
    await page.click('#hud-decor');
    await page.waitForTimeout(500);
    check('hidden while decorating', !(await page.isVisible('#hud-sales')));
    await page.close();
  }
  {
    const page = await browser.newPage({ viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true });
    page.on('pageerror', (e) => errors.push(e.message));
    await setup(page);
    const st = await page.evaluate(() => { const el = document.querySelector('#hud-sales'); const r = el.getBoundingClientRect(); return { folded: el.classList.contains('folded'), rows: el.querySelectorAll('[data-sale]').length, top: r.top, right: r.right, vw: innerWidth }; });
    check('on a phone it starts folded, up under the top bar', !st.folded === false && st.rows === 0 && st.top < 300 && st.right <= st.vw, JSON.stringify(st));
    await page.tap('#hud-sales-head');
    await page.waitForTimeout(200);
    const open = await page.evaluate(() => { const el = document.querySelector('#hud-sales'); const r = el.getBoundingClientRect(); return { rows: el.querySelectorAll('[data-sale]').length, left: r.left, right: r.right, vw: innerWidth }; });
    check('…a tap opens it, inside the screen', open.rows >= 1 && open.left >= 0 && open.right <= open.vw, JSON.stringify(open));
    await page.screenshot({ path: path.join(out, 'sales-phone.png') });
    await page.close();
  }
  check('no untranslated keys or page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
