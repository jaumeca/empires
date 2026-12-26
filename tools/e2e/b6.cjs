/**
 * Block 6 of the owner's iPhone notes (D-203/D-209), tutorial and guide:
 * 26. the guide's boxes stay; the tutorial has the player buy and place something for free (it can be skipped);
 * 27. it comes back once at each milestone (first possible move, technology, consoles, second team) and takes
 *     the player there;
 * 28. a short list of tasks, each one leading to it.
 * Phone portrait and landscape, tablet and desktop.
 * Usage: node tools/e2e/b6.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { decorCat, roomClear } = require('./lib/decor.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-b6';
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
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  return { ctx, page, errors };
}
const closeAll = (page) => page.evaluate(() => { for (let i = 0; i < 6; i++) window.__empires.ui.closeModal?.(); });
const small = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.id || b.textContent), sel);

(async () => {
  const browser = await chromium.launch({ args: GL });
  for (const [label, w, h, touch] of DEVICES) {
    const { ctx, page, errors } = await fresh(browser, w, h, touch, 61);

    // ------------------------------------------------------------ 26: the free piece
    await page.evaluate(() => {
      const s = window.__empires.game.state;
      s.tutorial.marks.push('meet', 'speed', 'progress', 'reviews');
      s.projects.push({ id: 'P-t', name: 'T', topicId: 'kart', size: 'small', phase: 'released', features: [], decisionsTaken: ['x'], startDay: 0, bugs: { hidden: 0, known: 0 }, result: { averageScore: 7, weeklySales: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], reviews: [], explanation: [] } });
      s.company.money = 300;
      window.__empires.ui.renderHud(true);
    });
    await page.waitForTimeout(500);
    const coach = await page.evaluate(() => ({ step: document.querySelector('#tutorial-coach')?.dataset.step, text: document.querySelector('#tutorial-coach .coach-text')?.textContent ?? '', skip: !!document.querySelector('#tutorial-skip') }));
    check(`26 ${label}: the guide's box asks to pick something free (and can be skipped)`, coach.step === 'decorate' && /gratis|free/i.test(coach.text) && coach.skip, JSON.stringify(coach));
    await page.evaluate(() => window.__empires.ui.decor.open('plant'));
    await page.waitForTimeout(500);
    // On a short screen the shop opens folded: tapping the category opens it, as a player would.
    if (await page.evaluate(() => !!document.querySelector('.decor-dock.collapsed'))) { await decorCat(page, 'plant'); await page.waitForTimeout(300); }
    const shop = await page.evaluate(() => ({ gifts: document.querySelectorAll('.decor-item.gift').length, tag: document.querySelector('[data-gift]')?.textContent ?? '', enabled: document.querySelector('.decor-item.gift [data-buy]:not([disabled])')?.dataset.buy }));
    check(`26 ${label}: with only 300 €, the shop marks pieces as «Gratis» and lets you take one`, shop.gifts > 0 && /Gratis/.test(shop.tag) && !!shop.enabled, JSON.stringify(shop));
    await page.screenshot({ path: path.join(out, `${label}-gift-shop.png`) });
    await page.evaluate((id) => document.querySelector(`[data-buy="${id}"]`).click(), shop.enabled);
    await page.waitForTimeout(400);
    // Placed where it is allowed: the confirm button (free) — try a few tiles if the first one is taken.
    const placed = await page.evaluate(() => {
      const E = window.__empires; const d = E.ui.decor; const s = E.game.state;
      const before = { money: s.company.money, n: s.office.items.length };
      const btn = () => document.querySelector('#decor-confirm');
      for (let z = 0; z < s.office.d && (!btn() || btn().disabled); z++) for (let x = 0; x < s.office.w && (!btn() || btn().disabled); x++) { d.placement.x = x; d.placement.z = z; d.render?.(); }
      const label = btn()?.textContent ?? '';
      btn()?.click();
      return { label, money: s.company.money, before, n: s.office.items.length, gift: s.tutorial.gift };
    });
    check(`26 ${label}: placing it costs nothing and the guide moves on`, placed.money === placed.before.money && placed.n === placed.before.n + 1 && !!placed.gift && !/€/.test(placed.label), JSON.stringify(placed));
    await page.evaluate(() => document.querySelector('#decor-done')?.click());
    await page.waitForTimeout(400);

    // ------------------------------------------------------------ 27: back once at each milestone, and there
    await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.game.state.progress.seen.push('research'); });
    await page.waitForTimeout(500);
    const m1 = await page.evaluate(() => ({ m: document.querySelector('#guide-moment')?.dataset.moment, text: document.querySelector('#guide-moment .coach-text')?.textContent ?? '' }));
    check(`27 ${label}: when research opens, the guide comes back once`, m1.m === 'tech' && m1.text.length > 20, JSON.stringify(m1));
    const tiny = await small(page, '#guide-moment button');
    check(`27 ${label}: its buttons are 44 px or more`, tiny.length === 0, tiny.join(','));
    await page.screenshot({ path: path.join(out, `${label}-guide-tech.png`) });
    await page.click('#guide-go');
    await page.waitForTimeout(500);
    const there = await page.evaluate(() => ({ card: !!document.querySelector('#research-card'), seen: window.__empires.game.state.tutorial.moments }));
    check(`27 ${label}: «Llévame» opens Technology, and it is not shown again`, there.card && there.seen.includes('tech'), JSON.stringify(there));
    await closeAll(page);
    await page.waitForTimeout(400);
    const again = await page.evaluate(() => !!document.querySelector('#guide-moment'));
    check(`27 ${label}: closed, it does not come back`, !again);
    await page.evaluate(() => { const E = window.__empires, s = E.game.state; s.progress.seen.push('teams'); const f = s.empirians[0]; for (let i = 1; i < 3; i++) s.empirians.push({ ...JSON.parse(JSON.stringify(f)), id: `E-g${i}`, name: `G${i}`, hiredDay: 1, salary: 400 }); });
    await page.waitForTimeout(500);
    const m2 = await page.evaluate(() => document.querySelector('#guide-moment')?.dataset.moment);
    check(`27 ${label}: the second team has its moment`, m2 === 'teams', String(m2));
    await page.click('#guide-go');
    await page.waitForTimeout(500);
    const teams = await page.evaluate(() => { const el = document.getElementById('team-teams'); if (!el) return null; const r = el.getBoundingClientRect(); return { visible: !!el.offsetParent, inView: r.top < innerHeight && r.bottom > 0 }; });
    check(`27 ${label}: … and takes you to the two-teams section, in sight`, !!teams && teams.visible && teams.inView, JSON.stringify(teams));
    await page.screenshot({ path: path.join(out, `${label}-guide-teams.png`) });
    await closeAll(page);
    // «Ahora no» also counts as seen.
    await page.evaluate(() => { window.__empires.game.state.office.moveOffer = { to: 'studio', day: window.__empires.game.state.day, reason: 'success' }; });
    await page.waitForTimeout(500);
    await page.click('#guide-later').catch(() => {});
    await page.waitForTimeout(300);
    const later = await page.evaluate(() => ({ seen: window.__empires.game.state.tutorial.moments.includes('move'), shown: !!document.querySelector('#guide-moment') }));
    check(`27 ${label}: «Ahora no» puts it away for good`, later.seen && !later.shown, JSON.stringify(later));

    // ------------------------------------------------------------ 28: a short list of tasks
    await page.evaluate(() => { const s = window.__empires.game.state; delete s.office.moveOffer; s.company.money = 20000; window.__empires.ui.showOverview(); }); // D-212: the Studio section's overview (it was the hub)
    await page.waitForTimeout(400);
    const tasks = await page.evaluate(() => [...document.querySelectorAll('#hub-tasks [data-goal]')].map((b) => b.dataset.goal));
    check(`28 ${label}: the Studio shows a short list of tasks (2–3)`, tasks.length >= 2 && tasks.length <= 3, tasks.join(','));
    const tinyT = await small(page, '#hub-tasks button');
    check(`28 ${label}: each task is a 44 px button`, tinyT.length === 0, tinyT.join(','));
    await page.screenshot({ path: path.join(out, `${label}-tasks.png`) });
    await page.click(`#hub-tasks [data-goal="${tasks[1]}"]`);
    await page.waitForTimeout(500);
    const went = await page.evaluate(() => ({ modal: window.__empires.ui.modalKind, decor: window.__empires.ui.decor.active }));
    check(`28 ${label}: tapping a task takes you to it`, !!went.modal || went.decor, JSON.stringify({ task: tasks[1], ...went }));
    check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
