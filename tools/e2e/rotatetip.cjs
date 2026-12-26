/**
 * D-213: on an upright phone a quiet suggestion to turn it appears once per session; it never blocks, closes with its
 * button or by turning the phone, and does not come back in the same session. Not on landscape or on a tablet.
 * Usage: node tools/e2e/rotatetip.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-rotatetip';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  const start = async (w, h) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/?fresh&debug&rotatetip&seed=3`);
    await page.waitForSelector('#start-game');
    await page.click('#start-game');
    await page.waitForTimeout(400);
    await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.closeModal(true); E.ui.renderHud(true); });
    await page.waitForTimeout(300);
    return { ctx, page };
  };
  const tipBox = (page) => page.evaluate(() => { const e = document.querySelector('#rotate-tip'); if (!e) return null; const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; });

  {
    const { ctx, page } = await start(390, 844);
    const box = await tipBox(page);
    check('upright phone: the suggestion to turn it appears, inside the screen', !!box && box.left >= 0 && box.right <= 390 && box.top >= 0, JSON.stringify(box));
    await page.screenshot({ path: path.join(out, 'portrait-tip.png') });
    // It does not block: the bar of sections still works while it is up.
    await page.tap('#hud-studio');
    await page.waitForTimeout(400);
    check('…it never blocks the game (a section opens with it up)', await page.evaluate(() => !!document.querySelector('#hud-studio.on') && window.__empires.ui.modalKind === 'overview'));
    check('…and steps aside when a panel opens (never over its head)', !(await page.isVisible('#rotate-tip')));
    await page.evaluate(() => window.__empires.ui.closeModal(true));
    await ctx.close();
  }
  {
    const { ctx, page } = await start(390, 844);
    check('a new session: it shows again', !!(await tipBox(page)));
    await page.tap('#rotate-ok');
    await page.waitForTimeout(200);
    check('…its button closes it', !(await page.isVisible('#rotate-tip')));
    await page.evaluate(() => { window.__empires.ui.renderHud(true); window.__empires.ui.showTeam(); window.__empires.ui.closeModal(true); window.__empires.ui.renderHud(true); });
    await page.waitForTimeout(200);
    check('…and it does not come back in the same session', !(await page.isVisible('#rotate-tip')));
    await page.reload();
    await page.waitForTimeout(1500);
    if (await page.isVisible('#title-continue')) await page.click('#title-continue');
    await page.waitForTimeout(400);
    await page.evaluate(() => window.__empires.ui.renderHud(true));
    check('…not even after reloading the page', !(await page.isVisible('#rotate-tip')));
    await ctx.close();
  }
  {
    const { ctx, page } = await start(390, 844);
    check('turning the phone closes it', !!(await tipBox(page)));
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(300);
    check('…(gone once in landscape)', !(await page.isVisible('#rotate-tip')));
    await ctx.close();
  }
  for (const [label, w, h] of [['phone landscape', 844, 390], ['tablet upright', 820, 1180]]) {
    const { ctx, page } = await start(w, h);
    check(`${label}: no suggestion`, !(await tipBox(page)));
    await ctx.close();
  }
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
