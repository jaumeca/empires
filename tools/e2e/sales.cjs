/**
 * Games on sale e2e (D-224): a card on the game screen lists the games on sale and the money
 * each one brings in a week; the card is one control that opens the games list; it gives way to
 * windows and to Decorate; on a phone it is a compact pill above the bottom buttons (games, their sales line and
 * an arrow, then the week's total; 31-12), not a control.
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
    await setup(page);
    const card = await page.evaluate(() => {
      const s = window.__empires.game.state;
      const rows = [...document.querySelectorAll('#hud-sales [data-sale]')].map((r) => ({ id: r.dataset.sale, text: r.textContent, line: !!r.querySelector('svg.spark path'), word: r.querySelector('.trend-badge')?.textContent ?? '' }));
      const onSale = s.projects.filter((p) => p.result && !p.result.salesEnded).map((p) => ({ id: p.id, name: p.name }));
      const el = document.querySelector('#hud-sales');
      return { visible: !el.hidden, head: el.querySelector('.sales-head')?.textContent ?? '', rows, onSale, role: el.getAttribute('role'), buttons: el.querySelectorAll('button, a, [role=button]').length };
    });
    check('the card shows on the game screen with the games on sale', card.visible && card.rows.length === card.onSale.length && card.rows.length >= 1, JSON.stringify(card.rows.map((r) => r.text)));
    // G2 (D-233, the owner: «no tantos números»): each row is the game, the shape of its sales and where they are heading — no figures.
    check('each row is the game, a line of its sales and a word for its trend, without figures', card.rows.every((r) => card.onSale.some((p) => p.id === r.id && r.text.includes(p.name))) && card.rows.every((r) => r.line && /^.\s?(Recién salido|Sube|Estable|Baja|Se apaga|Just out|Rising|Steady|Falling|Fading)$/.test(r.word.trim()) && !/€/.test(r.text)), JSON.stringify(card.rows));
    check('the head adds up the week', /\d/.test(card.head) && /(sem\.|wk)/.test(card.head), card.head);
    check('the whole card is one control (no buttons inside: the bars keep their budget)', card.role === 'button' && card.buttons === 0, JSON.stringify({ role: card.role, inner: card.buttons }));
    const box = await page.$eval('#hud-sales', (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight }; });
    check('it sits in the bottom-right corner, inside the screen', box.x + box.w <= box.vw && box.y + box.h <= box.vh && box.x > box.vw / 2 && box.y > box.vh / 2, JSON.stringify(box));
    const overlap = await page.evaluate(() => { const a = document.querySelector('#hud-sales').getBoundingClientRect(); return [...document.querySelectorAll('.hud-bottom > *')].some((b) => { const r = b.getBoundingClientRect(); return r.width && !(r.right <= a.left || r.left >= a.right || r.bottom <= a.top || r.top >= a.bottom); }); });
    check('it covers none of the bottom buttons', !overlap);
    await settle(page);
    await page.screenshot({ path: path.join(out, 'sales-desktop.png') });
    // A tap opens the games list; the card gives way to the window, and comes back.
    await settle(page);
    await page.click('#hud-sales');
    await page.waitForTimeout(500);
    const opened = await page.evaluate(() => ({ kind: window.__empires.ui.modalKind, hidden: document.querySelector('#hud-sales').hidden }));
    check('a tap opens the sales board', opened.kind === 'sales', opened.kind);
    check('the card gives way to the window', opened.hidden === true);
    // G2 (D-233): the board — a card per game with its line and its word, one number (the week), the leader and the fading named.
    const board = await page.evaluate(() => {
      const s = window.__empires.game.state;
      const cards = [...document.querySelectorAll('#sales-board .sale-card')].map((c) => ({ id: c.dataset.sale, trend: c.dataset.trend, path: c.querySelector('svg.spark path:nth-of-type(2)')?.getAttribute('d') ?? '', word: c.querySelector('.trend-badge')?.textContent ?? '', euros: (c.textContent.match(/€/g) ?? []).length, weight: c.querySelector('.sale-weight .bar i')?.style.width ?? '' }));
      return { cards, onSale: s.projects.filter((p) => p.result && !p.result.salesEnded).length, week: document.querySelector('#sales-week')?.textContent ?? '', glance: document.querySelector('#sales-glance')?.textContent ?? '', all: !!document.querySelector('#sales-all-games') };
    });
    check('the board: one card per game on sale, each with its line, its word and its weight', board.cards.length === board.onSale && board.cards.every((c) => /^M/.test(c.path) && c.word.length > 2 && /%$/.test(c.weight)), JSON.stringify(board.cards));
    check('…one number only (the week), no figures on the cards; the best seller is named', /€/.test(board.week) && board.cards.every((c) => c.euros === 0) && /(vende|seller)/i.test(board.glance), JSON.stringify({ week: board.week, glance: board.glance }));
    await page.screenshot({ path: path.join(out, 'sales-board-desktop.png') });
    await page.click(`#sales-board .sale-card[data-sale="${board.cards[0].id}"]`);
    await page.waitForTimeout(500);
    check('a card opens that game\'s results (every figure is still there)', (await page.evaluate(() => window.__empires.ui.modalKind)) === `results:${board.cards[0].id}`);
    await settle(page);
    await page.evaluate(() => window.__empires.ui.showSales());
    await page.waitForTimeout(300);
    await page.click('#sales-all-games');
    await page.waitForTimeout(300);
    check('«All your games» opens the full list, which leads back to the board', (await page.evaluate(() => window.__empires.ui.modalKind)) === 'products' && (await page.isVisible('#open-sales')));
    await settle(page);
    check('…and comes back when it closes', await page.isVisible('#hud-sales'));
    // Decorating: out of the way.
    await settle(page);
    await page.click('#hud-decor');
    await page.waitForTimeout(500);
    check('hidden while decorating', !(await page.isVisible('#hud-sales')));
    await page.close();
  }
  for (const [label, vp] of [['phone upright', { width: 440, height: 956 }], ['phone sideways', { width: 956, height: 440 }]]) {
    const page = await browser.newPage({ viewport: vp, isMobile: true, hasTouch: true });
    page.on('pageerror', (e) => errors.push(e.message));
    await setup(page);
    const st = await page.evaluate(() => {
      const el = document.querySelector('#hud-sales'); const r = el.getBoundingClientRect();
      const best = window.__empires.game.state.projects.filter((p) => p.result && !p.result.salesEnded).sort((a, b) => (b.result.weekRevenue ?? 0) - (a.result.weekRevenue ?? 0))[0];
      return { ticker: el.classList.contains('ticker'), text: el.textContent, best: best?.name, role: el.getAttribute('role'), events: getComputedStyle(el).pointerEvents, top: r.top, left: r.left, right: r.right, vw: innerWidth, h: r.height,
        cut: el.scrollWidth > el.clientWidth + 1, inBottom: !!el.closest('.hud-bottom'),
        overToasts: [...document.querySelectorAll('.toast')].some((t) => { const q = t.getBoundingClientRect(); return q.width && !(q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom); }) };
    });
    check(`${label}: a compact pill above the bottom buttons with the best seller and the money`, st.ticker && st.text.includes(st.best) && /€/.test(st.text) && st.inBottom && !st.overToasts, JSON.stringify(st));
    check(`${label}: …not a control (no extra control in the bars), inside the screen, nothing cut`, st.role === null && st.events === 'none' && st.left >= 0 && st.right <= st.vw && !st.cut && st.h <= 48, JSON.stringify(st));
    await page.screenshot({ path: path.join(out, `sales-${label.replace(' ', '-')}.png`) });
    await page.close();
  }
  check('no untranslated keys or page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
