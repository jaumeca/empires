/**
 * AJ4 (D-216): the pictures on the walls (rocket poster, cork board) are furniture now — before, they were drawn as part
 * of the walls and Decorate could not touch them. On desktop (mouse) and on a phone (touch):
 * - the cork board still opens the newspaper outside Decorate;
 * - in Decorate both can be selected, moved along a wall (following the pointer on the wall), passed to the other wall,
 *   swapped for another picture, stored and hung again, and sold; never on a window;
 * - the office stays valid after every step and the save keeps where they hang (reload).
 * Usage: node tools/e2e/wallart.cjs http://localhost:4173 <screenshotDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { decorCat } = require('./lib/decor.cjs');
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
  const tap = async (x, y) => (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const press = async (sel) => (touch ? page.tap(sel) : page.click(sel));
  const item = (defId) => page.evaluate((d) => { const it = window.__empires.game.state.office.items.find((i) => i.defId === d); return it ? { uid: it.uid, x: it.x, z: it.z, rot: it.rot } : null; }, defId);
  const valid = () => page.evaluate(() => window.__empires.officeValid());
  const wallPt = (wall, at, vy = 24) => page.evaluate(([w, a, y]) => window.__empires.scene.wallScreenPos(w, a, y), [wall, at, vy]);
  // A tap on a piece: its middle on screen (a picture is flat on its wall: the middle of its frame).
  const tapItem = async (defId) => {
    const it = await item(defId);
    const span = 2;
    const p = it.rot === 1 ? await wallPt('left', it.z + span / 2, 21) : await wallPt('back', it.x + span / 2, 23);
    await tap(p.x, p.y);
    await page.waitForTimeout(350);
    return page.evaluate(() => window.__empires.ui.decor.selected);
  };

  await page.goto(`${base}/?fresh&debug&seed=4`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.evaluate(() => { window.__empires.unlockAll(); window.__empires.game.state.company.money = 20000; window.__empires.ui.renderHud(true); });
  await page.waitForTimeout(700);

  const poster0 = await item('wall_poster'), cork0 = await item('wall_cork');
  check(`${label}: a new studio has the poster and the cork board as furniture, where they always hung`, !!poster0 && !!cork0 && poster0.rot === 0 && cork0.rot === 1, JSON.stringify({ poster0, cork0 }));

  // Outside Decorate the cork board still opens the newspaper.
  {
    const p = await wallPt('left', cork0.z + 1, 21);
    await tap(p.x, p.y);
    await page.waitForTimeout(500);
    const daily = await page.isVisible('.card.daily');
    check(`${label}: tapping the cork board opens the newspaper (as before)`, daily);
    if (daily) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  }

  await press('#hud-decor');
  await page.waitForTimeout(600);
  if (await page.$('#decor-collapse')) { await press('#decor-collapse'); await page.waitForTimeout(300); }

  // Select the poster with a tap/click on it.
  const sel = await tapItem('wall_poster');
  check(`${label}: the rocket poster can be selected in Decorate`, sel === poster0.uid && (await page.isVisible('#decor-sel')), String(sel));
  await page.screenshot({ path: path.join(out, `wallart-${label}-selected.png`) });

  // Move it along the back wall, following the pointer (mouse: hover + click; touch: tap the wall + confirm).
  await press('#decor-move');
  await page.waitForTimeout(300);
  const target = await wallPt('back', 4.0, 24);
  if (touch) { await tap(target.x, target.y); await page.waitForTimeout(300); }
  else { await page.mouse.move(target.x, target.y, { steps: 4 }); await page.waitForTimeout(300); }
  const ghost = await page.evaluate(() => { const p = window.__empires.ui.decor.placement; return p && { x: p.x, z: p.z, rot: p.rot }; });
  check(`${label}: while moving, the poster follows the pointer along the wall`, !!ghost && ghost.z === 0 && ghost.rot === 0 && ghost.x >= 2 && ghost.x <= 4, JSON.stringify(ghost));
  await page.screenshot({ path: path.join(out, `wallart-${label}-moving.png`) });
  if (touch) await press('#decor-confirm'); else await page.mouse.click(target.x, target.y);
  await page.waitForTimeout(400);
  const moved = await item('wall_poster');
  check(`${label}: the poster hangs at its new place on the back wall`, moved.z === 0 && moved.rot === 0 && moved.x !== poster0.x && (await valid()), JSON.stringify(moved));

  // A window: the ghost turns red there and the poster cannot be hung on it.
  await page.evaluate((uid) => window.__empires.ui.decor.selected = uid, moved.uid);
  await page.evaluate(() => window.__empires.ui.decor.render());
  await press('#decor-move');
  await page.waitForTimeout(300);
  const win = await page.evaluate(() => { const o = window.__empires.game.state.office; return Math.floor((Math.min(40, o.w * 6 - 22) + 8) / 6) - 0.5; });
  const wp = await wallPt('back', win + 1, 24);
  if (touch) await tap(wp.x, wp.y); else await page.mouse.move(wp.x, wp.y, { steps: 3 });
  await page.waitForTimeout(300);
  const onWin = await page.evaluate(() => ({ dis: document.querySelector('#decor-confirm')?.disabled, err: document.querySelector('.decor-place .err, .decor-place .place-err')?.textContent || '' }));
  check(`${label}: on a window it cannot be hung (confirm disabled)`, onWin.dis === true, JSON.stringify(onWin));
  await press('#decor-cancel');
  await page.waitForTimeout(300);
  check(`${label}: cancelling leaves it where it was`, JSON.stringify(await item('wall_poster')) === JSON.stringify(moved));

  // «Turn» passes it to the other wall.
  await page.evaluate((uid) => { window.__empires.ui.decor.selected = uid; window.__empires.ui.decor.render(); }, moved.uid);
  await page.waitForTimeout(200);
  await press('#decor-rotate-item');
  await page.waitForTimeout(300);
  const turned = await item('wall_poster');
  check(`${label}: «Turn» moves the poster to the left wall`, turned.rot === 1 && turned.x === 0 && (await valid()), JSON.stringify(turned));

  // Swap it for the framed landscape, in its place.
  await decorCat(page, 'wall', touch ? {} : {});
  await page.waitForTimeout(250);
  const swapBtn = await page.$('[data-replace="wall_frame"]');
  check(`${label}: with the poster selected, the catalogue offers to swap it for another picture`, !!swapBtn);
  if (swapBtn) { await swapBtn.scrollIntoViewIfNeeded(); await swapBtn.click(); await page.waitForTimeout(400); }
  const frame = await item('wall_frame');
  check(`${label}: swapped: a framed landscape hangs where the poster was`, !!frame && !(await item('wall_poster')) && frame.x === turned.x && frame.z === turned.z && frame.rot === turned.rot, JSON.stringify(frame));
  await page.screenshot({ path: path.join(out, `wallart-${label}-swapped.png`) });

  // Store the cork board and hang it again from the storeroom (free).
  if (await page.$('#decor-collapse') && await page.evaluate(() => !document.querySelector('.decor-panel.collapsed'))) { await press('#decor-collapse'); await page.waitForTimeout(250); }
  const sel2 = await tapItem('wall_cork');
  check(`${label}: the cork board can be selected in Decorate`, sel2 === cork0.uid, String(sel2));
  if (sel2 !== cork0.uid) await page.evaluate((uid) => { window.__empires.ui.decor.selected = uid; window.__empires.ui.decor.render(); }, cork0.uid);
  await press('#decor-store');
  await page.waitForTimeout(400);
  const stored = await page.evaluate(() => window.__empires.game.state.office.storage ?? []);
  check(`${label}: stored: off the wall and in the storeroom`, !(await item('wall_cork')) && stored.some((x) => x.defId === 'wall_cork'));
  await decorCat(page, 'stored');
  const money = await page.evaluate(() => window.__empires.game.state.company.money);
  await press('[data-place="wall_cork"]');
  await page.waitForTimeout(300);
  const back = await wallPt('back', 7.0 >= 6 ? 3 : 3, 24);
  if (touch) { await tap(back.x, back.y); await page.waitForTimeout(250); await press('#decor-confirm'); }
  else { await page.mouse.move(back.x, back.y, { steps: 3 }); await page.waitForTimeout(250); await page.mouse.click(back.x, back.y); }
  await page.waitForTimeout(400);
  const rehung = await item('wall_cork');
  check(`${label}: hung again from the storeroom, for free`, !!rehung && rehung.z === 0 && rehung.rot === 0 && (await page.evaluate(() => window.__empires.game.state.company.money)) === money && (await valid()), JSON.stringify(rehung));

  // Sell the landscape.
  await page.evaluate((uid) => { window.__empires.ui.decor.selected = uid; window.__empires.ui.decor.render(); }, frame.uid);
  await page.waitForTimeout(200);
  await press('#decor-sell');
  await page.waitForTimeout(400);
  check(`${label}: sold: the landscape is gone`, !(await item('wall_frame')));

  // The save keeps where they hang.
  const before = await page.evaluate(() => JSON.stringify(window.__empires.game.state.office.items.filter((i) => window.__empires.itemDef(i.defId).layer === 'wall')));
  await press('#decor-done').catch(() => {});
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__empires.saveNow());
  await page.goto(`${base}/?debug`);
  await page.waitForTimeout(1500);
  if (await page.isVisible('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(1200); }
  const after = await page.evaluate(() => JSON.stringify(window.__empires.game.state.office.items.filter((i) => window.__empires.itemDef(i.defId).layer === 'wall')));
  check(`${label}: after saving and reloading, the pictures hang where they were left`, after === before && (await valid()), `${before} → ${after}`);
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
  await page.screenshot({ path: path.join(out, `wallart-${label}-reloaded.png`) });
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'desktop', { width: 1280, height: 800 }, false);
  await run(browser, 'phone', { width: 844, height: 390 }, true);
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
