/**
 * Fans e2e (D-238): the fans are always in sight at the top (0 at the start), count up with a «+N» when a week
 * brings some, celebrate a milestone, open their own card (milestones, what they do, the games that brought them)
 * and appear on a launch's results; they are a segment of the money pill (the heart opens the fans, the rest the books). Usage: node tools/e2e/fans.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-fans';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function closeAll(page) {
  for (let i = 0; i < 10 && (await page.isVisible('.backdrop')); i++) {
    await page.evaluate(() => { const E = window.__empires, g = E.game, s = g.state; for (let k = 0; k < 10 && s.pendingDecision; k++) { const d = s.pendingDecision; g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); } });
    if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
}

/** Lets days pass, answering any question on the way (a decision stops the clock). */
async function days(page, n) {
  await page.evaluate((n) => { const E = window.__empires, g = E.game, s = g.state; const end = s.day + n; for (let i = 0; i < 40000 && s.day < end; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else E.advance(1); } }, n);
}

async function run(viewport, tag) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/?fresh&debug&seed=238`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(600);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); E.ui.renderHud(true); });
  await page.waitForTimeout(300);
  check(`${tag}: the fans are in sight from the start, at 0`, (await page.isVisible('#hud-fans')) && (await page.textContent('#hud-fans .fans-n')).trim() === '0');
  // The pill fits the top bar: it overlaps nothing there.
  const fit = await page.evaluate(() => {
    const f = document.getElementById('hud-fans').getBoundingClientRect();
    const others = [...document.querySelectorAll('.hud-top > *, .hud-right > *')].filter((e) => e.id !== 'hud-fans' && !e.contains(document.getElementById('hud-fans')) && e.getBoundingClientRect().width);
    const hit = others.filter((e) => { const r = e.getBoundingClientRect(); return r.left < f.right - 1 && r.right > f.left + 1 && r.top < f.bottom - 1 && r.bottom > f.top + 1; }).map((e) => e.id || e.className);
    return { hit, inside: f.left >= 0 && f.right <= innerWidth && f.top >= 0, h: f.height, w: f.width, inMoney: !!document.querySelector('#hud-money #hud-fans') };
  });
  check(`${tag}: the fans are a segment of the money pill (no overlap, inside the screen, a tap target ≥ 38 px tall)`, !fit.hit.length && fit.inside && fit.h >= 38 && fit.inMoney, JSON.stringify(fit));
  // Play a good game to its launch and its first weeks.
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    s.company.money = 200000;
    window.__started = g.dispatch({ type: 'start_project', name: 'Piratas del Alba', topicId: 'pirates', size: 'small', focus: 0.4, budget: 3000, days: 40, price: 9.99 });
    for (let i = 0; i < 40000 && s.activeProjectId; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[0].id }); else E.advance(1); }
  });
  await page.waitForTimeout(2600);
  const res = await page.evaluate(() => document.getElementById('res-fans')?.dataset.band ?? null);
  check(`${tag}: a launch's results say what it will do for the fans`, !!res, String(res));
  if (tag === 'desktop') await page.screenshot({ path: path.join(out, `${tag}-results.png`) });
  await closeAll(page);
  // A week of sales: the counter counts up with a «+N».
  await page.evaluate(() => { window.__fansEv = []; window.__empires.game.onUpdate((ev) => { for (const e of ev) if (e.type === 'fans') window.__fansEv.push(e); }); });
  await days(page, 7);
  await page.waitForTimeout(250);
  const plus = await page.evaluate(() => ({ plus: document.querySelector('#hud-fans .fans-plus')?.textContent ?? '', ev: window.__fansEv.length }));
  check(`${tag}: a week with new fans shows a «+N» on the counter`, plus.ev > 0 && /^\+/.test(plus.plus), JSON.stringify(plus));
  if (tag === 'desktop') await page.screenshot({ path: path.join(out, `${tag}-plus.png`), clip: { x: 0, y: 0, width: viewport.width, height: 90 } });
  await page.waitForTimeout(1200);
  const shown = await page.evaluate(() => ({ text: document.querySelector('#hud-fans .fans-n').textContent.trim(), n: Math.round(window.__empires.game.state.company.community?.members ?? 0) }));
  check(`${tag}: …and it lands on the real number`, shown.n > 0 && shown.text !== '0', JSON.stringify(shown));
  // A milestone: celebrated once.
  await page.evaluate(() => { const s = window.__empires.game.state; s.company.community = { ...(s.company.community ?? { mood: 60 }), members: 1200 }; });
  await days(page, 7);
  await page.waitForTimeout(500);
  const ms = await page.evaluate(() => ({ ev: window.__fansEv.filter((e) => e.milestone).map((e) => e.milestone), shine: document.getElementById('hud-fans').classList.contains('shine') }));
  await page.waitForTimeout(1500);
  await closeAll(page); // a decision or the week's windows may be open
  // Its notice (floating ones queue up behind others; every notice is in the tray).
  await page.click('#hud-notices');
  await page.waitForTimeout(400);
  ms.notice = /1[.,]?000 fans/.test(await page.evaluate(() => document.querySelector('.backdrop')?.textContent ?? ''));
  check(`${tag}: a milestone is celebrated (the pill shines, a notice)`, ms.ev.includes(1000) && ms.shine && ms.notice, JSON.stringify(ms));
  await closeAll(page);
  // The card.
  await page.click('#hud-fans');
  await page.waitForTimeout(500);
  const card = await page.evaluate(() => ({ open: !!document.getElementById('fans-card'), marks: document.querySelectorAll('.fans-mark').length, on: document.querySelectorAll('.fans-mark.on').length, top: document.querySelectorAll('#fans-top .fans-game').length, what: document.querySelectorAll('.fans-what li').length, scroll: (() => { const c = document.getElementById('fans-card'); return c ? c.scrollWidth <= c.clientWidth + 1 : false; })() }));
  check(`${tag}: the fans card — milestones, what they do, the games that brought them`, card.open && card.marks === 7 && card.on >= 2 && card.top >= 1 && card.what === 3 && card.scroll, JSON.stringify(card));
  await page.screenshot({ path: path.join(out, `${tag}-card.png`) });
  await closeAll(page);
  // The rest of the pill still opens the books.
  await page.click('#hud-money .money');
  await page.waitForTimeout(500);
  const books = await page.evaluate(() => ({ kind: window.__empires.ui.modalKind, fin: !!document.querySelector('.fin-col'), fans: !!document.getElementById('fans-card') }));
  check(`${tag}: the rest of the pill still opens the books`, !books.fans && books.fin, JSON.stringify(books));
  await closeAll(page);
  // Saved and loaded.
  const back = await page.evaluate(async () => { window.__empires.saveNow?.(); return true; });
  check(`${tag}: no console errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
}

(async () => {
  await run({ width: 1280, height: 800 }, 'desktop');
  await run({ width: 844, height: 390 }, 'phone-land');
  await run({ width: 390, height: 844 }, 'phone');
  const ok = checks.filter(Boolean).length;
  console.log(`\n${ok}/${checks.length} checks passed`);
  process.exit(ok === checks.length ? 0 : 1);
})();
