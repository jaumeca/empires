/**
 * Block 4 of the owner's iPhone notes (D-203/D-207), making and looking after games:
 * 15. the new-game plan goes in screens that fit (no scroll, nothing cut), with buttons instead of sliders;
 * 16. first «New game» or «Sequel»; a sequel fills in its world and name;
 * 17. the computer shows everything that can be done, the recommended one first;
 * 18. a clear care window: which game, what it brings, what it costs, how long;
 * 20. patches, DLC and ports only for recent games; re-releases of classics apart;
 * 21. when a game stops selling: a quiet notice, a summary with a chart and profit/loss, readable again later.
 * Phone portrait and landscape, tablet and desktop.
 * Usage: node tools/e2e/b4.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-b4';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const DEVICES = [['iphone-v', 390, 844, true], ['iphone-h', 844, 390, true], ['ipad', 820, 1180, true], ['desktop', 1366, 768, false]];

async function fresh(browser, w, h, touch, seed) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=${seed}`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); });
  return { ctx, page, errors };
}

/** Plays a small game to the end (decisions answered), then sets its score. */
async function playGame(page, name, topic, score) {
  await page.evaluate(({ name, topic, score }) => {
    const E = window.__empires; const g = E.game; const s = g.state;
    s.company.money = Math.max(s.company.money, 60000);
    g.dispatch({ type: 'start_project', name, topicId: topic, size: 'small', focus: 0.5, budget: 1000, days: 35, price: 9.99 });
    for (let i = 0; i < 30000 && s.activeProjectId; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else E.advance(1); }
    const p = s.projects.find((x) => x.name === name); p.result.averageScore = score;
  }, { name, topic, score });
}
const closeAll = (page) => page.evaluate(() => { for (let i = 0; i < 6; i++) window.__empires.ui.closeModal?.(); });

/** Walks every screen of the plan with Next: any scroll or cut content, and any slider. */
async function walkPlan(page, label) {
  const bad = [];
  let screens = 0;
  for (let i = 0; i < 20; i++) {
    const m = await page.evaluate(() => {
      const c = document.querySelector('.np-wizard');
      const pg = document.querySelector('.np-page:not([hidden])');
      // D-212: the window's body is the one thing that scrolls (like every panel); nothing else inside may.
      const scroll = [c, ...c.querySelectorAll('*')].filter((e) => !e.classList.contains('sheet-body') && e.scrollHeight > e.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)).length;
      const cut = pg ? pg.scrollHeight - pg.clientHeight : 0;
      const wide = document.documentElement.scrollWidth > innerWidth + 1 || c.scrollWidth > c.clientWidth + 2;
      return { no: document.getElementById('np-stepno')?.textContent || document.querySelector('.np-step.on')?.dataset.tab, scroll, cut, wide, sliders: c.querySelectorAll('input[type=range]').length, fwd: !!document.querySelector('#np-forward:not([hidden])') };
    });
    screens++;
    if (m.scroll || m.cut > 2 || m.wide || m.sliders) bad.push(`${m.no}: scroll ${m.scroll} cut ${m.cut} wide ${m.wide} sliders ${m.sliders}`);
    if (i === 0 || i === 3) await page.screenshot({ path: path.join(out, `${label}-plan-${i}.png`) });
    if (!m.fwd) break;
    await page.click('#np-forward');
    await page.waitForTimeout(220);
  }
  return { bad, screens };
}

(async () => {
  const browser = await chromium.launch({ args: GL });

  // ------------------------------------------------------------ 15: every screen fits, on every device
  for (const [label, w, h, touch] of DEVICES) {
    const { ctx, page, errors } = await fresh(browser, w, h, touch, 5);
    // The very first game (three short screens), then an experienced studio (every option open).
    await page.evaluate(() => window.__empires.ui.showNewProject());
    await page.waitForTimeout(400);
    const first = await walkPlan(page, `${label}-first`);
    await closeAll(page);
    await page.evaluate(() => { const E = window.__empires; E.unlockAll(); E.game.state.company.money = 60000; E.ui.showNewProject(); });
    await page.waitForTimeout(500);
    const full = await walkPlan(page, label);
    check(`15 ${label}: every screen of the plan fits — only its body scrolls, nothing cut, no sliders (${first.screens} + ${full.screens} screens)`, !first.bad.length && !full.bad.length, [...first.bad, ...full.bad].join(' | '));
    check(`15 ${label}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------------------ 16–21 on a phone (portrait), screenshots on all four
  const { ctx, page, errors } = await fresh(browser, 390, 844, true, 23);
  await page.evaluate(() => window.__empires.unlockAll());
  await playGame(page, 'Turbo', 'kart', 8.4);
  await playGame(page, 'Gris', 'robots', 5.1);
  await closeAll(page);
  await page.waitForTimeout(600);
  await closeAll(page);

  // 16. New game or sequel, first.
  await page.evaluate(() => window.__empires.ui.showNewProject());
  await page.waitForTimeout(400);
  const kind = await page.evaluate(() => ({ first: !!document.querySelector('.np-page:not([hidden]) #np-kind'), newer: !!document.querySelector('#np-kind-new.on') }));
  check('16: the plan starts asking «New game» or «Sequel» (new game chosen by default)', kind.first && kind.newer, JSON.stringify(kind));
  await page.tap('#np-kind-sequel');
  await page.waitForTimeout(300);
  const seq = await page.evaluate(() => ({ list: [...document.querySelectorAll('[data-sequel]')].map((b) => b.textContent), name: document.querySelector('#np-name').value, topic: document.querySelector('[data-topic].on')?.dataset.topic }));
  check('16: «Sequel» offers the game people liked (not the flop) and fills in its world and name', seq.list.length === 1 && /Turbo/.test(seq.list[0]) && seq.name === 'Turbo II' && seq.topic === 'kart', JSON.stringify(seq));
  await page.screenshot({ path: path.join(out, 'b4-secuela.png') });
  await page.tap('#np-forward');
  await page.waitForTimeout(250);
  const skipped = await page.evaluate(() => !document.querySelector('.np-page:not([hidden]) [data-topic]'));
  check('16: with a sequel, Next skips the topic (it is the original\'s)', skipped);
  await closeAll(page);

  // 17. The computer: everything possible, the recommended one first.
  await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects.find((x) => x.name === 'Turbo'); p.bugs.hidden = 8; window.__empires.ui.showWorkChooser(); });
  await page.waitForTimeout(400);
  const menu = await page.evaluate(() => ({ items: [...document.querySelectorAll('[data-work]')].map((b) => b.dataset.work), rec: document.querySelector('[data-work].recommended')?.dataset.work, why: document.querySelector('[data-work].recommended .d')?.textContent }));
  check('17: the computer lists new game, sequel, patch, DLC, contracts and technology', ['game', 'sequel', 'patch', 'update', 'contracts', 'research'].every((k) => menu.items.includes(k)), menu.items.join(','));
  check('17: the recommended one is first, with why (a selling game with many bugs → patch)', menu.items[0] === menu.rec && menu.rec === 'patch' && /errores/.test(menu.why || ''), JSON.stringify(menu));
  const menuFits = await page.evaluate(() => { const c = document.querySelector('.work-card'); return c.scrollHeight <= c.clientHeight + 2; });
  check('17: the menu fits (pages if needed)', menuFits);
  await page.screenshot({ path: path.join(out, 'b4-ordenador.png') });

  // 18. The care window: game, gain, cost, time.
  await page.tap('[data-work="patch"]');
  await page.waitForTimeout(400);
  const care = await page.evaluate(() => [...document.querySelectorAll('.care-item')].map((i) => ({ kind: i.dataset.care, game: i.querySelector('.name')?.textContent, gain: i.querySelector('[data-gain]')?.textContent, text: i.textContent })));
  const tc = care.find((c) => c.game === 'Turbo');
  check('18: the patch window shows each game with bugs, what it brings, what it costs and how long', care.length >= 1 && tc && /€/.test(tc.gain) && /Cuesta/.test(tc.text) && /días/.test(tc.text) && /errores/.test(tc.text), JSON.stringify(care));
  await page.screenshot({ path: path.join(out, 'b4-cuidar.png') });
  await page.tap('[data-care-tab="update"]');
  await page.waitForTimeout(300);
  const dlc = await page.evaluate(() => [...document.querySelectorAll('.care-item')].map((i) => i.querySelector('.name')?.textContent));
  check('18: the DLC tab offers the liked game (not the flop)', dlc.length === 1 && dlc[0] === 'Turbo', JSON.stringify(dlc));
  const before = await page.evaluate(() => window.__empires.game.state.support);
  await page.tap('[data-care-go^="update:"]');
  await page.waitForTimeout(300);
  const job = await page.evaluate(() => window.__empires.game.state.support);
  check('18: «Make the DLC» starts it', !before && job && job.kind === 'update', JSON.stringify(job));
  await page.evaluate(() => { window.__empires.game.dispatch({ type: 'cancel_support' }); });

  // 20. An old game: no patch, DLC or port — re-releases apart.
  await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects.find((x) => x.name === 'Turbo'); p.result.releasedDay = s.day - 800; window.__empires.ui.showCare('patch'); });
  await page.waitForTimeout(400);
  const old = await page.evaluate(() => ({ items: [...document.querySelectorAll('.care-item .name')].map((n) => n.textContent), about: document.querySelector('.care-card > p.hint, .care-card > .sheet-body > p.hint')?.textContent || '', tabs: [...document.querySelectorAll('[data-care-tab]')].map((b) => b.dataset.careTab) }));
  check('20: a game from two years ago gets no patch (and the window says why)', !old.items.includes('Turbo') && /último año/.test(old.about), JSON.stringify(old));
  await page.tap('[data-care-tab="reissue"]');
  await page.waitForTimeout(300);
  const reissue = await page.evaluate(() => [...document.querySelectorAll('.care-item')].map((i) => i.dataset.care));
  check('20: …its re-release (a loved classic) is in its own tab', old.tabs.includes('reissue') && reissue.includes('remaster'), JSON.stringify(reissue));
  await page.screenshot({ path: path.join(out, 'b4-reediciones.png') });
  await closeAll(page);

  // 21. The end of sales: a quiet notice, the summary, readable again.
  await page.evaluate(() => { const E = window.__empires; const s = E.game.state; const p = s.projects.find((x) => x.name === 'Gris'); for (let i = 0; i < 4000 && !p.result.salesEnded; i++) { const d = s.pendingDecision; if (d) E.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else E.advance(1); } });
  await page.waitForTimeout(500);
  const notice = await page.evaluate(() => ({ summaryOpen: !!document.querySelector('.sales-summary'), tray: window.__empires.ui.tray.list().filter((n) => (n.go || '').startsWith('summary:')).map((n) => n.text), float: [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | ') }));
  check('21: when a game stops selling there is a notice (in the tray, to tap), not a window', !notice.summaryOpen && notice.tray.some((x) => /Gris/.test(x)), JSON.stringify(notice));
  await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects.find((x) => x.name === 'Gris'); window.__empires.ui.showSalesSummary(p.id); });
  await page.waitForTimeout(400);
  const sum = await page.evaluate(() => ({ bars: document.querySelectorAll('#sum-chart i').length, pnl: document.querySelector('#sum-pnl')?.textContent || '', profit: document.querySelector('[data-profit]')?.dataset.profit, fits: (() => { const c = document.querySelector('.sales-summary'); return c.scrollHeight <= c.clientHeight + 2; })() }));
  check('21: the summary has the sales chart and income, costs and profit or loss', sum.bars >= 4 && /Ingresos/.test(sum.pnl) && /Producción/.test(sum.pnl) && sum.profit !== undefined && sum.fits, JSON.stringify(sum));
  await page.screenshot({ path: path.join(out, 'b4-resumen.png') });
  await closeAll(page);
  await page.evaluate(() => window.__empires.ui.showProducts());
  await page.waitForTimeout(400);
  const again = await page.evaluate(() => !!document.querySelector('[data-summary]'));
  check('21: it can be read again from the catalogue', again);
  check('16–21: no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();

  // Screenshots of the new windows on the other devices.
  for (const [label, w, h, touch] of DEVICES.slice(1)) {
    const d = await fresh(browser, w, h, touch, 23);
    await d.page.evaluate(() => window.__empires.unlockAll());
    await playGame(d.page, 'Turbo', 'kart', 8.4);
    await closeAll(d.page); await d.page.waitForTimeout(500); await closeAll(d.page);
    await d.page.evaluate(() => { const s = window.__empires.game.state; s.projects[0].bugs.hidden = 8; window.__empires.ui.showWorkChooser(); });
    await d.page.waitForTimeout(400);
    // D-212: a window fits = inside the screen, and only its body scrolls (as every panel).
    const fits = await d.page.evaluate(() => { const fitsWin = (c) => { const r = c.getBoundingClientRect(); const inner = [c, ...c.querySelectorAll('*')].filter((e) => !e.classList.contains('sheet-body') && e.scrollHeight > e.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); return r.top >= -1 && r.bottom <= innerHeight + 1 && inner.length === 0; }; return fitsWin(document.querySelector('.work-card')); });
    await d.page.screenshot({ path: path.join(out, `${label}-ordenador.png`) });
    await d.page.evaluate(() => window.__empires.ui.showCare('update'));
    await d.page.waitForTimeout(400);
    const careFits = await d.page.evaluate(() => { const fitsWin = (c) => { const r = c.getBoundingClientRect(); const inner = [c, ...c.querySelectorAll('*')].filter((e) => !e.classList.contains('sheet-body') && e.scrollHeight > e.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); return r.top >= -1 && r.bottom <= innerHeight + 1 && inner.length === 0; }; const c = document.querySelector('.care-card'); const items = [...c.querySelectorAll('.care-item')].filter((i) => i.offsetParent); return fitsWin(c) && items.length > 0 && items.every((i) => i.querySelector('[data-care-go]').getBoundingClientRect().height > 0); });
    await d.page.screenshot({ path: path.join(out, `${label}-cuidar.png`) });
    await d.page.evaluate(() => window.__empires.ui.showSalesSummary(window.__empires.game.state.projects.find((x) => x.name === 'Turbo').id));
    await d.page.waitForTimeout(300);
    const sumFits = await d.page.evaluate(() => { const fitsWin = (c) => { const r = c.getBoundingClientRect(); const inner = [c, ...c.querySelectorAll('*')].filter((e) => !e.classList.contains('sheet-body') && e.scrollHeight > e.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); return r.top >= -1 && r.bottom <= innerHeight + 1 && inner.length === 0; }; return fitsWin(document.querySelector('.sales-summary')); });
    await d.page.screenshot({ path: path.join(out, `${label}-resumen.png`) });
    check(`17/18/21 ${label}: the computer, care window and summary fit (only their body scrolls)`, fits && careFits && sumFits, JSON.stringify({ fits, careFits, sumFits }));
    await d.ctx.close();
  }

  await browser.close();
  const passed = checks.filter(Boolean).length;
  console.log(`${passed}/${checks.length} checks passed`);
  process.exit(passed === checks.length ? 0 : 1);
})();
