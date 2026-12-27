/**
 * D-220: an iPhone held sideways whose browser keeps a strip at the top (Safari / the home-screen game:
 * the page is told the strip is unsafe through env(safe-area-inset-top)). Here the strip is simulated
 * with the --safe-area-inset-* variables the game also reads (Android sends its insets that way).
 * - with the strip, every button of the bar of sections is on screen and inside the bar; «Menu» moves
 *   up beside the notices, opens the menu by touch, and its buttons measure ≥44 px (rail ≥40 px);
 * - the page has a solid colour of its own (the browser tints its strip with it, not grey);
 * - without the strip (same phone, a tablet, a computer) the bar keeps «Menu» at its foot;
 * - turning the phone and back measures again; no console errors.
 * Usage: node tools/e2e/railfit.cjs http://localhost:4173 <screenshotDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-e2e';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

const measure = (page) => page.evaluate(() => {
  const rail = document.querySelector('nav.rail').getBoundingClientRect();
  const btns = [...document.querySelectorAll('nav.rail .rail-btn')].map((e) => e.getBoundingClientRect());
  const menu = document.querySelector('#hud-menu');
  const m = menu.getBoundingClientRect();
  return {
    tight: document.documentElement.classList.contains('rail-tight'),
    inRail: btns.every((b) => b.top >= rail.top - 1 && b.bottom <= rail.bottom + 1 && b.bottom <= innerHeight),
    minBtn: Math.round(Math.min(...btns.map((b) => b.height))),
    menuInTop: !!menu.closest('.hud-top'), menuInRail: !!menu.closest('nav.rail'),
    menuBox: [Math.round(m.width), Math.round(m.height)], menuOnScreen: m.top >= 0 && m.bottom <= innerHeight,
    pageColour: getComputedStyle(document.documentElement).backgroundColor,
  };
});

async function open(browser, vp, touch, strip) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (strip) {
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.id = 'sim-insets';
      s.textContent = ':root{--safe-area-inset-top:55px;--safe-area-inset-left:59px;--safe-area-inset-right:59px;--safe-area-inset-bottom:21px}';
      document.head.append(s);
    }));
  }
  await page.goto(`${base}/?fresh&debug&seed=5`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForSelector('#hud-menu', { timeout: 15000 });
  await page.evaluate(() => { window.__empires.unlockAll(); window.__empires.ui.renderHud(true); });
  await page.waitForTimeout(700);
  return { page, ctx, errors };
}

(async () => {
  const browser = await chromium.launch();

  // An iPhone sideways with the browser's strip at the top.
  {
    const { page, ctx, errors } = await open(browser, { width: 852, height: 393 }, true, true);
    let m = await measure(page);
    check('strip: the bar of sections goes compact', m.tight, JSON.stringify(m));
    check('strip: every section button is on screen, inside the bar', m.inRail);
    check('strip: the section buttons stay ≥40 px tall', m.minBtn >= 40, `${m.minBtn}px`);
    check('strip: «Menu» is in the top bar, on screen, ≥44 px', m.menuInTop && !m.menuInRail && m.menuOnScreen && m.menuBox[0] >= 44 && m.menuBox[1] >= 44, JSON.stringify(m.menuBox));
    check('strip: the page has a solid colour of its own (the browser tints its strip with it)', /rgb\(246, 217, 196\)/.test(m.pageColour), m.pageColour);
    await page.screenshot({ path: path.join(out, 'railfit-strip.png') });
    await page.tap('#hud-menu');
    await page.waitForTimeout(500);
    const opened = await page.evaluate(() => window.__empires.ui.modalKind);
    check('strip: tapping «Menu» opens the menu', !!opened && /menu/.test(String(opened)), String(opened));
    await page.evaluate(() => window.__empires.ui.closeModal(true));
    // Turned upright and back: measured again, and still compact when sideways.
    await page.setViewportSize({ width: 393, height: 852 });
    await page.waitForTimeout(600);
    m = await measure(page);
    check('upright: no compact bar (the bar is at the bottom)', !m.tight && m.menuInRail, JSON.stringify(m));
    await page.setViewportSize({ width: 852, height: 393 });
    await page.waitForTimeout(900);
    m = await measure(page);
    check('sideways again: compact, everything on screen', m.tight && m.inRail && m.menuOnScreen, JSON.stringify(m));
    check('strip: no console errors', errors.length === 0, errors.slice(0, 2).join(' | '));
    await ctx.close();
  }

  // With room: the bar keeps «Menu» at its foot.
  for (const [label, vp, touch] of [['computer', { width: 1280, height: 800 }, false], ['tablet', { width: 1180, height: 820 }, true], ['phone sideways, no strip', { width: 932, height: 430 }, true]]) {
    const { page, ctx, errors } = await open(browser, vp, touch, false);
    const m = await measure(page);
    check(`${label}: the full bar, «Menu» at its foot`, !m.tight && m.menuInRail && m.inRail, JSON.stringify(m));
    check(`${label}: no console errors`, errors.length === 0, errors.slice(0, 2).join(' | '));
    await ctx.close();
  }

  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(failed ? `${failed}/${checks.length} checks FAILED` : `${checks.length}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
