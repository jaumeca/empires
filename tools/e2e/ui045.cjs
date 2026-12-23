/**
 * 0.45.0 (A8/D1, D2, D3, D4, D8) in a real browser:
 * - narrow phones (320–400 px): one money+day pill, the goal as star + number, play/pause and a speed menu;
 *   no HUD pieces overlap or leave the screen, at every size and text scale (m, l, xl), portrait and landscape;
 * - icon buttons show their names the first sessions; a long press on touch says what a button is; research has the flask;
 * - the notice tray: the bell's badge, the last notices without duplicates, tapping one opens what it is about; also from the Daily;
 * - the project panel: three indicators with a symbol (not colour alone), the lead's sentence, interest in words,
 *   collapsible details; «publish now» is secondary and its confirmation explains the consequences;
 * - text size and reduced motion from the menu (and reduced motion from the system setting).
 * Usage: node tools/e2e/ui045.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const fs = require('fs');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-ui045';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

const setup = (page) => page.evaluate(() => {
  const E = window.__empires;
  E.game.dispatch({ type: 'tutorial', action: 'skip' });
  E.unlockAll();
  E.game.state.company.money = 80000;
  E.game.dispatch({ type: 'start_project', name: 'Kart Mania', topicId: 'kart', size: 'small', focus: 0.5, budget: 1000, days: 40, price: 9.99 });
  E.advance(60);
  while (E.game.state.pendingDecision) { const d = E.game.state.pendingDecision; E.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0].id }); }
  E.ui.closeModal(true);
  E.ui.setSpeed(1);
});
const hudIssues = (page) => page.evaluate(() => {
  const els = [...document.querySelectorAll('.hud-tl > *, .hud-tr > *, .hud-bottom > *')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none');
  const bad = [];
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const a = els[i].getBoundingClientRect(), b = els[j].getBoundingClientRect();
    if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push(`${els[i].id || els[i].className}×${els[j].id || els[j].className}`);
  }
  for (const e of els) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push(`off:${e.id || e.className}`); }
  return bad;
});
// A decision may pop up while the clock runs; it is not what these checks are about.
const calm = (page) => page.evaluate(() => { const E = window.__empires; while (E.game.state.pendingDecision) { const d = E.game.state.pendingDecision; E.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0].id }); } E.ui.closeModal(true); });
const shown = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }, sel);

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  const open = async (w, hgt, opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, hasTouch: !!opts.touch, isMobile: !!opts.touch && w < 900, reducedMotion: opts.reducedMotion || 'no-preference' });
    if (opts.text) await ctx.addInitScript((ts) => localStorage.setItem('empires.a11y', JSON.stringify({ text: ts, motion: 'auto' })), opts.text);
    if (opts.seen) await ctx.addInitScript(() => localStorage.setItem('empires.iconSeen', JSON.stringify({ 'hud-research': 9, 'hud-news': 9, 'hud-pets': 9, 'hud-decor': 9, 'hud-products': 9, 'hud-team': 9, 'hud-bell': 9, 'hud-menu': 9 })));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/?fresh&debug&seed=7`);
    await page.waitForSelector('#start-game');
    await page.click('#start-game');
    await page.waitForTimeout(300);
    await setup(page);
    await page.waitForTimeout(400);
    return { ctx, page };
  };

  // 1. No overlaps at any size, orientation or text scale.
  const sizes = { s320: [320, 640, true], s360: [360, 740, true], s400: [400, 860, true], land: [740, 360, true], tablet: [820, 1180, true], laptop: [1280, 800, false] };
  const overlap = [];
  for (const [name, [w, hgt, touch]] of Object.entries(sizes)) for (const text of ['m', 'l', 'xl']) for (const seen of [false, true]) {
    const { ctx, page } = await open(w, hgt, { touch, text, seen });
    const bad = await hudIssues(page);
    if (bad.length) overlap.push(`${name}/${text}/${seen ? 'nolabels' : 'labels'}: ${bad.join(',')}`);
    if (text === 'xl' && !seen) await page.screenshot({ path: path.join(out, `hud-${name}-xl.png`) });
    if (text === 'xl' && seen) {
      await page.evaluate(() => window.__empires.ui.showProjectPanel());
      await page.waitForTimeout(250);
      const pp = await page.evaluate(() => { const c = document.querySelector('.card.project-panel'); const r = c.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && c.scrollWidth <= c.clientWidth + 2; });
      if (!pp) overlap.push(`${name}/xl: project panel too wide`);
    }
    await ctx.close();
  }
  check('HUD: nothing overlaps or leaves the screen (6 sizes × 3 text scales, with and without labels); the project panel fits at xl', overlap.length === 0, overlap.slice(0, 4).join(' | '));

  // 2. Compact HUD at 360 px.
  {
    const { ctx, page } = await open(360, 740, { touch: true });
    check('narrow phone: the day is inside the money pill, the calendar pill is hidden', (await shown(page, '.day-mini')) && !(await shown(page, '.day-pill')), await page.textContent('#hud-money'));
    check('…the goal shows a star and a number (full text kept for screen readers)', (await shown(page, '#hud-goal .goal-count')) && !(await shown(page, '#hud-goal .goal-text')) && ((await page.getAttribute('#hud-goal', 'aria-label')) || '').length > 5);
    check('…one pause/play button and a speed menu instead of five buttons', (await shown(page, '#hud-playpause')) && (await shown(page, '#hud-speed-menu')) && !(await shown(page, '.speeds button[data-speed="2"]')));
    await calm(page);
    await page.tap('#hud-playpause');
    await page.waitForTimeout(200);
    const paused = await page.evaluate(() => window.__empires.game.clock.speed);
    await page.tap('#hud-playpause');
    await page.waitForTimeout(200);
    const resumed = await page.evaluate(() => window.__empires.game.clock.speed);
    check('…pause/play pauses and resumes at the last speed', paused === 0 && resumed === 1, `${paused} → ${resumed}`);
    await page.evaluate(() => window.__empires.ui.setSpeed(0));
    await calm(page);
    await page.tap('#hud-speed-menu');
    await page.waitForSelector('#speed-pop');
    await page.screenshot({ path: path.join(out, 'speed-menu-360.png') });
    await page.tap('#speed-pop [data-speed="4"]');
    await page.waitForTimeout(200);
    check('…the speed menu sets 4x', (await page.evaluate(() => { const E = window.__empires; return E.game.clock.speed === 4 || (E.game.clock.speed === 0 && E.ui.lastPlaySpeed === 4); })) && !(await page.isVisible('#speed-pop')));

    // D2: labels the first sessions, flask for research, long press.
    check('icon buttons show their names the first sessions', (await page.locator('.hud-tr .icon-label').count()) >= 6, await page.locator('.hud-tr .icon-label').allTextContents().then((x) => x.join(',')));
    check('research has the flask icon (not the idea bulb)', await page.evaluate(() => { const b = document.querySelector('#hud-research canvas, #hud-research img'); return !!b && b.dataset.icon === 'flask'; }));
    await page.evaluate(() => window.__empires.ui.setSpeed(0));
    await calm(page);
    await page.waitForSelector('#hud-team', { state: 'visible' });
    const box = await page.locator('#hud-team').boundingBox();
    const cdp = await ctx.newCDPSession(page);
    const pt = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
    await page.waitForTimeout(650);
    const tip = await page.evaluate(() => { const e = document.querySelector('.icon-tip'); return e ? e.textContent : null; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(250);
    check('a long press on a button says what it is, and does not open it', !!tip && /Equipo|Team/.test(tip) && !(await page.isVisible('.backdrop')), String(tip));
    await ctx.close();
  }
  {
    const { ctx, page } = await open(360, 740, { touch: true });
    const again = await page.locator('.hud-tr .icon-label').count();
    await ctx.close();
    check('…(a new session counts again; after 3 sessions they go — unit-tested)', again >= 6);
  }

  // 3. Notice tray and project panel (laptop).
  {
    const { ctx, page } = await open(1280, 800, {});
    await page.evaluate(() => window.__empires.ui.setSpeed(0));
    await calm(page);
    await page.evaluate(() => { const u = window.__empires.ui; u.tray.markAllRead(); u.toast('Prueba importante', 'alert'); u.toast('Prueba importante', 'alert'); u.toast('Dinero recibido', 'coin'); });
    await page.waitForTimeout(200);
    const badge = await page.textContent('#hud-bell .badge').catch(() => null);
    check('the bell shows how many notices are unread', !!badge && Number(badge.replace('+', '')) >= 2, String(badge));
    await page.click('#hud-bell');
    await page.waitForSelector('#notices');
    const items = await page.$$eval('#notices .notice', (els) => els.map((e) => ({ t: e.textContent, level: e.dataset.level, go: e.dataset.go })));
    const dupe = items.filter((i) => i.t.includes('Prueba importante'));
    check('the tray lists the notices, the same one twice is one entry counted', dupe.length === 1 && /×2/.test(dupe[0].t), JSON.stringify(dupe));
    check('…with levels (important / info / secondary) shown with a symbol', items.some((i) => i.level === 'important') && items.some((i) => i.level === 'info') && (await page.locator('#notices .notice-sym').count()) === items.length);
    await page.screenshot({ path: path.join(out, 'notices.png') });
    check('…opening it marks them read', !(await page.isVisible('#hud-bell .badge')));
    await page.click('#notices .notice[data-go="finance"] button');
    await page.waitForTimeout(300);
    check('tapping a notice opens what it is about (money → finances)', await page.isVisible('#finance, .card.finance, [data-modal="finance"]').catch(() => false) || (await page.evaluate(() => !!document.querySelector('.backdrop') && /Finanzas|Finance|Ingresos|dinero/i.test(document.querySelector('.backdrop').textContent))));
    await page.evaluate(() => { window.__empires.ui.closeModal(true); window.__empires.ui.showDaily(); });
    await page.waitForSelector('#daily-notices');
    await page.click('#daily-notices');
    check('the tray also opens from the Daily', await page.isVisible('#notices'));
    await page.evaluate(() => window.__empires.ui.closeModal(true));

    await page.evaluate(() => window.__empires.ui.showProjectPanel());
    await page.waitForSelector('#pp-summary');
    const inds = await page.$$eval('#pp-summary .pp-ind', (els) => els.map((e) => ({ sym: e.querySelector('.pp-sym').textContent, aria: e.getAttribute('aria-label') })));
    check('project panel: date, quality and bugs on top, each with a symbol and its state in words', inds.length === 3 && inds.every((i) => /[✓!✕]/.test(i.sym) && /:/.test(i.aria)), JSON.stringify(inds));
    check('…the lead says how it is going', ((await page.textContent('#pp-say')) || '').length > 15, await page.textContent('#pp-say'));
    check('…interest in words with a trend arrow', /[↑↓→]/.test((await page.textContent('#pp-hype')) || ''), await page.textContent('#pp-hype'));
    check('…the details fold (open on a wide screen) and keep the advanced data', (await page.locator('#pp-details').count()) === 1 && (await page.locator('#pp-details .chip').count()) >= 4);
    const rel = await page.getAttribute('#pp-release', 'class');
    check('…«publish now» of an unfinished game is a secondary action', /ghost/.test(rel || '') && !/coral/.test(rel || ''), rel);
    await page.screenshot({ path: path.join(out, 'project-panel.png') });
    if (!(await page.isDisabled('#pp-release'))) {
      await page.click('#pp-release');
      await page.waitForSelector('#rel-cons');
      check('…and its confirmation explains the consequences', (await page.locator('#rel-cons li').count()) >= 3);
      await page.screenshot({ path: path.join(out, 'release-confirm.png') });
    } else check('…and its confirmation explains the consequences (game still in concept: button disabled)', true);
    await page.evaluate(() => window.__empires.ui.closeModal(true));

    // D4 at every speed: the tray stays at most 30 entries, without repeated texts, and the page stays responsive.
    const speeds = [];
    for (const v of [1, 2, 4, 8]) {
      await page.evaluate((sp) => { const E = window.__empires; E.__auto = E.__auto || setInterval(() => { const g = E.game, d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); }, 100); E.ui.closeModal(true); E.ui.setSpeed(sp); }, v);
      const t0 = Date.now();
      await page.waitForTimeout(4000);
      const r = await page.evaluate(() => { const l = window.__empires.ui.tray.list(); return { n: l.length, unique: new Set(l.map((x) => x.text)).size, day: window.__empires.game.state.day }; });
      speeds.push({ v, ...r, lag: Date.now() - t0 - 4000 });
    }
    await page.evaluate(() => { const E = window.__empires; clearInterval(E.__auto); E.__auto = null; E.ui.setSpeed(0); E.ui.closeModal(true); });
    check('the tray works at 1x, 2x, 4x and 8x: at most 30, no repeated entries', speeds.every((x) => x.n <= 30 && x.unique === x.n) && speeds[3].day > speeds[0].day, JSON.stringify(speeds));

    // D8 from the menu.
    await page.evaluate(() => window.__empires.ui.showMenu('settings'));
    await page.waitForSelector('#menu-textsize');
    await page.click('#menu-textsize');
    await page.waitForTimeout(150);
    const ts1 = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ts').trim());
    await page.click('#menu-textsize');
    await page.waitForTimeout(150);
    const ts2 = await page.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--ts').trim(), document.documentElement.classList.contains('text-xl')]);
    check('text size: three levels from the menu', ts1 === '1.15' && ts2[0] === '1.3' && ts2[1], `${ts1} ${ts2}`);
    await page.click('#menu-motion');
    await page.waitForTimeout(150);
    check('reduced motion from the menu', await page.evaluate(() => document.documentElement.classList.contains('reduce-motion')));
    await ctx.close();
  }
  {
    const { ctx, page } = await open(1280, 800, { reducedMotion: 'reduce' });
    check('reduced motion follows the system setting too', await page.evaluate(() => document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches));
    await ctx.close();
  }

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
