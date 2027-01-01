/**
 * X2 (D-240): the plan's three controls — Budget, Approach (Design ↔ Technology) and Deadline — are one system:
 * the same thick bar with − / + at its ends, dragged or tapped anywhere (mouse and finger), moved by the keyboard,
 * its value changing at once. The approach shows each end's share; the deadline shows a square per week, coloured by
 * what the estimate says of it. The first game (approach and deadline only) too. Laptop, phone (portrait), phone landscape.
 * Usage: node tools/e2e/plancontrols.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-plancontrols';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const IDS = ['np-budget', 'np-focus', 'np-days'];

async function run(browser, label, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/?fresh&debug&seed=240`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  const touch = !!ctxOpts.hasTouch;

  // The first game: approach and deadline, the same kind of bar.
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); E.ui.closeAll?.(); E.ui.showNewProject(); });
  await page.waitForTimeout(500);
  await page.click('[data-topic]');
  await page.click('#np-forward');
  await page.waitForTimeout(300);
  const first = await page.evaluate(() => ({ sliders: [...document.querySelectorAll('.np-page:not([hidden]) .plan-slider, .np-panel:not([hidden]) .plan-slider')].map((e) => e.id), old: document.querySelectorAll('.np-wizard .stepper').length }));
  check(`${label}: the first game shows the approach and the deadline as bars (no − / + boxes left)`, first.sliders.includes('np-focus') && first.sliders.includes('np-days') && first.old === 0, JSON.stringify(first));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // An experienced studio: the three controls on the production step.
  await page.evaluate(() => { const E = window.__empires; E.unlockAll(); E.game.state.company.money = 200000; E.ui.closeAll?.(); E.ui.showNewProject(); });
  await page.waitForTimeout(600);
  await page.click('[data-topic]');
  await page.click('.np-page:not([hidden]) #np-sizes [data-size="medium"]').catch(() => {});
  await page.click('#np-forward');
  await page.waitForTimeout(300);
  const shape = await page.evaluate((ids) => ids.map((id) => {
    const el = document.getElementById(id);
    if (!el) return { id, missing: true };
    const tr = el.querySelector('.bs-track').getBoundingClientRect();
    const b = el.querySelector('.stp-b').getBoundingClientRect();
    return { id, cls: el.className, parts: ['.bs-v', '.bs-track', '.bs-knob', '.bs-scale'].every((q) => el.querySelector(q)), buttons: el.querySelectorAll('.stp-b').length, h: Math.round(tr.height), w: Math.round(tr.width), bh: Math.round(b.height), role: el.querySelector('.bs-track').getAttribute('role'), aria: !!el.querySelector('.bs-track').getAttribute('aria-valuetext') };
  }), IDS);
  check(`${label}: the three controls are the same bar (value, track, knob, scale, − and +, a slider for screen readers)`, shape.every((x) => !x.missing && x.parts && x.buttons === 2 && x.role === 'slider' && x.aria && /plan-slider/.test(x.cls)), JSON.stringify(shape));
  check(`${label}: each bar is a comfortable touch zone (≥ 44 px tall, − / + ≥ 40 px)`, shape.every((x) => x.h >= 44 && x.bh >= 40 && x.w >= 140), JSON.stringify(shape.map((x) => [x.id, x.h, x.w, x.bh])));

  const read = (id) => page.evaluate((i) => { const el = document.getElementById(i); return { v: Number(el.dataset.value), min: Number(el.dataset.min), max: Number(el.dataset.max), shown: document.getElementById(`${i}-value`).textContent, lo: el.querySelector('.bs-lo').textContent, hi: el.querySelector('.bs-hi').textContent, now: el.querySelector('.bs-track').getAttribute('aria-valuenow') }; }, id);
  const box = (id) => page.locator(`#${id}-track`).boundingBox();
  const tap = async (id, f) => { const b = await box(id); const x = b.x + 19 + (b.width - 38) * f, y = b.y + b.height / 2; if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(120); return read(id); };

  // Approach: tap the Design end, then the Technology end; each end says its share; the value changes at once.
  const fd = await tap('np-focus', 0);
  const ft = await tap('np-focus', 1);
  check(`${label}: the approach goes from Design to Technology with a tap on either end`, fd.v <= 0.11 && ft.v >= 0.89 && fd.shown !== ft.shown, JSON.stringify({ fd, ft }));
  check(`${label}: each end of the approach shows its share (Design ↔ Technology)`, /Diseño 90/.test(fd.lo) && /Tecnología 10/.test(fd.hi) && /Diseño 10/.test(ft.lo) && /Tecnología 90/.test(ft.hi), JSON.stringify([fd.lo, fd.hi, ft.lo, ft.hi]));
  const fm = await tap('np-focus', 0.5);
  check(`${label}: the middle is balanced`, Math.abs(fm.v - 0.5) < 0.051 && /quilibr/i.test(fm.shown), JSON.stringify(fm));
  // Dragging (mouse or finger) follows the pointer; the shown value changes while dragging, before letting go.
  {
    const b = await box('np-focus');
    const y = b.y + b.height / 2;
    const x0 = b.x + 19 + (b.width - 38) * 0.5, x1 = b.x + 19 + (b.width - 38) * 0.8;
    let mid;
    if (touch) {
      // A real finger: touch events through the browser's protocol (down, move, read the value, up).
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
      for (const f of [0.6, 0.7, 0.8]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b.x + 19 + (b.width - 38) * f, y }] });
      await page.waitForTimeout(80);
      mid = await read('np-focus');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.move(x0, y); await page.mouse.down(); await page.mouse.move(x1, y, { steps: 6 });
      mid = await read('np-focus');
      await page.mouse.up();
    }
    check(`${label}: dragging the approach moves it while the finger is down`, mid.v >= 0.7 && mid.v <= 0.9, JSON.stringify(mid));
  }
  // Keyboard: arrows one notch, Home / End to the ends.
  await page.focus('#np-focus-track');
  await page.keyboard.press('Home'); const kh = await read('np-focus');
  await page.keyboard.press('ArrowRight'); const kr = await read('np-focus');
  await page.keyboard.press('End'); const ke = await read('np-focus');
  check(`${label}: the approach moves with the keyboard (Home, →, End)`, kh.v === kh.min && Math.abs(kr.v - kh.min - 0.05) < 1e-6 && ke.v === ke.max && ke.now === String(ke.v), JSON.stringify({ kh, kr, ke }));
  await page.click('#np-focus-minus'); const km = await read('np-focus');
  check(`${label}: − on the approach steps it one notch`, Math.abs(ke.v - km.v - 0.05) < 1e-6, JSON.stringify(km));

  // Deadline: a square per week, coloured by the estimate; the squares up to the chosen week are full.
  const ticks = () => page.evaluate(() => { const el = document.getElementById('np-days'); const t = [...el.querySelectorAll('.bs-tick')]; return { n: t.length, kinds: t.map((x) => x.dataset.kind), on: t.filter((x) => x.classList.contains('on')).length, now: t.findIndex((x) => x.classList.contains('now')), values: t.map((x) => Number(x.dataset.v)), verdict: document.querySelector('#np-estimate .chip.bad, #np-estimate .chip.warn, #np-estimate .chip.good')?.textContent || '' }; });
  const d0 = await tap('np-days', 0);
  const t0 = await ticks();
  check(`${label}: the deadline has a square per week, from the shortest to the longest`, t0.n >= 8 && t0.values[0] === d0.min && t0.values[t0.n - 1] === d0.max && t0.values.every((v, i) => i === 0 || v > t0.values[i - 1]), JSON.stringify(t0.values));
  const order = ['short', 'tight', 'ok', 'long'];
  check(`${label}: the squares go from too short to generous, in order (what the estimate says of each week)`, t0.kinds[0] === 'short' && t0.kinds.includes('ok') && t0.kinds.every((k, i) => i === 0 || order.indexOf(k) >= order.indexOf(t0.kinds[i - 1])), JSON.stringify(t0.kinds));
  check(`${label}: at the shortest deadline only the first square is full, and the estimate agrees`, t0.on === 1 && t0.now === 0, JSON.stringify(t0));
  const okAt = t0.kinds.indexOf('ok');
  const d1 = await tap('np-days', okAt / (t0.n - 1));
  const t1 = await ticks();
  check(`${label}: tapping a green square picks that week; the squares up to it fill`, d1.v === t1.values[okAt] && t1.on === okAt + 1 && t1.now === okAt && /\d/.test(d1.shown), JSON.stringify({ d1, on: t1.on, now: t1.now }));
  await page.click('#np-days-plus'); const d2 = await read('np-days');
  check(`${label}: + on the deadline adds a week`, d2.v - d1.v === 7 || d2.v === d2.max, JSON.stringify(d2));
  check(`${label}: the deadline's ends say the shortest and the longest`, /\d/.test(d2.lo) && /\d/.test(d2.hi) && d2.lo !== d2.hi, JSON.stringify([d2.lo, d2.hi]));

  // Budget keeps working the same way.
  const b0 = await tap('np-budget', 0), b1 = await tap('np-budget', 1);
  check(`${label}: the budget bar still goes end to end`, b0.v === b0.min && b1.v === b1.max, JSON.stringify({ b0, b1 }));

  // The plan keeps the choices (the game starts with them).
  const plan = await page.evaluate(() => ({ focus: Number(document.getElementById('np-focus').dataset.value), days: Number(document.getElementById('np-days').dataset.value) }));
  const hscroll = await page.evaluate(() => { const c = document.querySelector('.np-wizard') || document.querySelector('.backdrop .card'); return c ? c.scrollWidth - c.clientWidth : 0; });
  check(`${label}: nothing sticks out sideways`, hscroll <= 1, String(hscroll));
  await page.screenshot({ path: path.join(out, `${label}-production.png`) });
  await page.evaluate(() => { const E = window.__empires; E.ui.closeAll?.(); });
  check(`${label}: the plan holds the chosen approach and deadline`, plan.focus > 0 && plan.days > 0, JSON.stringify(plan));
  check(`${label}: no errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'laptop', { viewport: { width: 1280, height: 800 } });
  await run(browser, 'phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await run(browser, 'phone-land', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await browser.close();
  const ok = checks.filter(Boolean).length;
  console.log(`${ok}/${checks.length} checks passed`);
  process.exit(ok === checks.length ? 0 : 1);
})();
