/**
 * D-218: buying a rival studio, from the rivals window (Business → Rivals), on desktop (mouse) and a phone held sideways (touch):
 * - before the fifth year there is no buy button; from then on every studio shows its price;
 * - a studio that wants more fame says so (button off);
 * - buying asks first, then pays, marks the studio «Yours», keeps it in the books, the paper and the story;
 * - selling is off for the first months, then asks and brings back part of its worth (history kept);
 * - the save keeps it (reload); no console errors.
 * Also (D-218): a notice that arrives while a centred window is open waits hidden and shows once it closes.
 * Usage: node tools/e2e/acquire.cjs http://localhost:4173 <screenshotDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-e2e';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(browser, label, vp, touch) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const press = async (sel) => { await page.locator(sel).first().scrollIntoViewIfNeeded(); return touch ? page.tap(sel) : page.click(sel); };
  const st = (fn) => page.evaluate(fn);

  await page.goto(`${base}/?fresh&debug&seed=5`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.evaluate(() => {
    const E = window.__empires; E.unlockAll();
    const s = E.game.state;
    s.company.money = 30000000; s.company.reputation = 60;
    s.world.rivals = {
      pixelforge: { prestige: 7.4, games: [{ day: 30, topicId: 'kart', score: 7.6, a: 1, b: 2, n: 1 }], hits: 0, flops: 0 },
      bytebakery: { prestige: 6.6, games: [{ day: 40, topicId: 'puzzle', score: 6.6, a: 3, b: 4, n: 1 }], hits: 0, flops: 0 },
      nimbus: { prestige: 7.0, games: [], hits: 0, flops: 0 },
      looplab: { prestige: 5.8, games: [], hits: 0, flops: 0 },
    };
    E.ui.renderHud(true);
  });
  await page.waitForTimeout(500);

  // Year 1: no buy button.
  await st(() => window.__empires.ui.showRivals('studios'));
  await page.waitForTimeout(400);
  check(`${label}: before the fifth year the rivals window has no buy buttons`, (await page.$$('[data-buy-rival]')).length === 0 && !(await page.$('#rivals-buy-sub')));
  await page.keyboard.press('Escape');

  // Year 6.
  await st(() => { window.__empires.game.state.day = 365 * 6; });
  await st(() => window.__empires.ui.showRivals('studios'));
  await page.waitForTimeout(400);
  const btns = await page.$$eval('[data-buy-rival]', (bs) => bs.map((b) => ({ id: b.dataset.buyRival, off: b.disabled, text: b.textContent })));
  check(`${label}: from the fifth year every studio shows its price`, btns.length === 4 && btns.every((b) => /€/.test(b.text)) && !!(await page.$('#rivals-buy-sub')), JSON.stringify(btns));
  // Reputation 60: the big studio (prestige 7.4 → fame 74) will not sell; the small one (5.8 → 58) will.
  const big = btns.find((b) => b.id === 'pixelforge'), small = btns.find((b) => b.id === 'looplab');
  const fameHint = await page.$eval('[data-acquire="pixelforge"]', (el) => el.textContent);
  check(`${label}: a studio that wants more fame says so and its button is off`, big?.off === true && small?.off === false && /74/.test(fameHint), fameHint);
  await page.screenshot({ path: path.join(out, `${label}-rivals-buy.png`) });

  // Buy the small studio: asks first; «No» changes nothing.
  const money0 = await st(() => window.__empires.game.state.company.money);
  await press('[data-buy-rival="looplab"]');
  await page.waitForTimeout(300);
  check(`${label}: buying asks first, with the price`, await page.isVisible('#confirm-yes') && /€/.test(await page.textContent('.confirm-text')));
  await press('#confirm-no');
  await page.waitForTimeout(300);
  check(`${label}: «No» buys nothing`, (await st(() => window.__empires.game.state.money ?? window.__empires.game.state.company.money)) === money0 && !(await st(() => window.__empires.game.state.world.rivals.looplab.owned)));
  if (!(await page.$('[data-buy-rival="looplab"]'))) await st(() => window.__empires.ui.showRivals('studios'));
  await page.waitForTimeout(300);
  await press('[data-buy-rival="looplab"]');
  await page.waitForTimeout(300);
  await press('#confirm-yes');
  await page.waitForTimeout(500);
  const after = await st(() => { const s = window.__empires.game.state; const o = s.world.rivals.looplab.owned; return { money: s.company.money, o, news: s.world.news.some((n) => n.kind === 'rival_acquired'), mem: s.story.memories.some((m) => m.text.key === 'memory.acquired') }; });
  check(`${label}: buying pays its price and records it (paper, story)`, !!after.o && after.money === money0 - after.o.price && after.news && after.mem, JSON.stringify(after));
  check(`${label}: the window shows the studio as yours, with what it cost`, await page.isVisible('[data-owned="looplab"]') && /\d/.test(await page.textContent('[data-acquire="looplab"]')));
  const sellOff = await page.$eval('[data-sell-rival="looplab"]', (b) => b.disabled);
  check(`${label}: selling is off in the first months`, sellOff);
  await page.screenshot({ path: path.join(out, `${label}-rivals-owned.png`) });

  // Reload: kept.
  await st(() => window.__empires.saveNow());
  await page.waitForTimeout(400);
  await page.goto(`${base}/?debug`);
  await page.waitForTimeout(1800);
  if (await page.$('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(1200); }
  const kept = await st(() => window.__empires.game.state.world.rivals?.looplab?.owned);
  check(`${label}: the save keeps the studio as yours`, !!kept && kept.price === after.o.price, JSON.stringify(kept));

  // Half a year later: sell (asks first), part of its worth back, history kept.
  await st(() => { window.__empires.game.state.day += 200; window.__empires.ui.showRivals('studios'); });
  await page.waitForTimeout(400);
  const m1 = await st(() => window.__empires.game.state.company.money);
  await press('[data-sell-rival="looplab"]');
  await page.waitForTimeout(300);
  await press('#confirm-yes');
  await page.waitForTimeout(500);
  const sold = await st(() => { const s = window.__empires.game.state; const r = s.world.rivals.looplab; return { money: s.company.money, owned: !!r.owned, past: r.formerlyOwned }; });
  check(`${label}: selling brings back part of its worth and keeps the history`, !sold.owned && sold.past?.length === 1 && sold.money === m1 + sold.past[0].value && sold.past[0].value < sold.past[0].price * 1.5, JSON.stringify(sold));
  check(`${label}: the sheet tells the story of that ownership`, /\d/.test(await page.textContent('[data-acquire="looplab"]')) && !!(await page.$('[data-buy-rival="looplab"]')));

  // A notice under a centred window waits, hidden, and shows when it closes.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  // First, tap away the notices already on screen or waiting (each tap shows the next one).
  for (let i = 0; i < 12 && (await page.$('.toasts > .toast')); i++) { await st(() => document.querySelector('.toasts > .toast')?.click()); await page.waitForTimeout(80); }
  await st(() => { void window.__empires.ui.askConfirm('¿Seguro?'); });
  await page.waitForTimeout(300);
  await st(() => window.__empires.ui.toast('Aviso de prueba', 'star', { level: 'info' }));
  await page.waitForTimeout(200);
  const held = await page.$eval('.toasts > .toast:last-child', (el) => ({ held: el.classList.contains('held'), shown: el.getBoundingClientRect().height > 0 })).catch(() => null);
  check(`${label}: a notice under a centred window waits hidden`, !!held && held.held && !held.shown, JSON.stringify(held));
  await press('#confirm-no');
  await page.waitForTimeout(300);
  const shown = await page.$eval('.toasts > .toast:last-child', (el) => ({ held: el.classList.contains('held'), shown: el.getBoundingClientRect().height > 0, text: el.textContent })).catch(() => null);
  check(`${label}: …and shows once the window closes`, !!shown && !shown.held && shown.shown && /Aviso de prueba/.test(shown.text), JSON.stringify(shown));

  check(`${label}: no console errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await run(browser, 'desktop', { width: 1280, height: 800 }, false);
  await run(browser, 'phone', { width: 844, height: 390 }, true);
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(failed ? `${failed}/${checks.length} checks FAILED` : `${checks.length}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
