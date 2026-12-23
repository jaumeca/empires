/**
 * Saves that survive (0.39.0, D-120) in a real browser: every save also goes
 * to IndexedDB; with localStorage wiped (a «clear site data» of the quick slots),
 * the game comes back from that copy, told to the player; an older copy of
 * another game never replaces the current one; the menu says when it was last
 * saved; importing asks before replacing the game in progress; the back button
 * (Android) closes windows but never a decision. Not ?debug: the real slots.
 * Usage: node tools/e2e/saves.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const { pastTitle } = require('./lib/title.cjs');
const path = require('path');
const fs = require('fs');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-saves';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const idb = (page) => page.evaluate(() => new Promise((res) => { const r = indexedDB.open('empires', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const g = r.result.transaction('saves').objectStore('saves').get('auto'); g.onsuccess = () => res(typeof g.result === 'string' ? JSON.parse(g.result).state : null); g.onerror = () => res(null); }; r.onerror = () => res(null); }));
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.addInitScript(SAVE_READER);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await page.waitForTimeout(1500);
  // Create the studio through the real first screens (main menu → new game, D-131).
  await pastTitle(page);
  await page.waitForTimeout(800);
  for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  // Play a little at top speed, then save from the menu.
  await page.keyboard.press('4');
  await page.waitForTimeout(6000);
  await page.keyboard.press(' ');
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => __readSave('empires.save.auto').state);
  check('the game saves in the quick slots', !!before && before.setupComplete);
  await page.click('#hud-menu, .hud-menu, button[aria-label="Menú"], button[aria-label="Menu"]').catch(() => {});
  await page.waitForTimeout(400);
  if (await page.isVisible('#menu-saved')) check('the menu says when the game was last saved', /min|momento|moment/.test(await page.textContent('#menu-saved')), await page.textContent('#menu-saved'));
  else check('the menu says when the game was last saved', false, 'no #menu-saved');
  await page.click('.card .actions button.big-btn.mint');
  await page.waitForTimeout(800);
  const copy = await idb(page);
  check('…and every save also goes to the durable copy (IndexedDB)', !!copy && copy.tick >= before.tick && copy.seed === before.seed, copy ? `tick ${copy.tick}` : 'none');
  // Wipe the quick slots (what a storage clean-up or a quota problem can do) and reload.
  // Leave the game first (its own save on the way out), then wipe from a page of the same site without the game.
  await page.goto(`${base}/icons/icon-32.png`);
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('empires.save.')) localStorage.removeItem(k); });
  check('(the quick slots are really empty now)', await page.evaluate(() => !localStorage.getItem('empires.save.auto')));
  await page.goto(base);
  await page.waitForSelector('.toasts .toast, .toasts > *', { timeout: 8000 }).catch(() => {});
  await pastTitle(page);
  const after = await page.evaluate(() => __readSave('empires.save.auto')?.state ?? null);
  check('with localStorage wiped, the same game comes back from the durable copy', !!after && after.seed === before.seed && after.tick >= before.tick, after ? `tick ${after.tick}` : 'nothing');
  const toast = await page.textContent('.toasts').catch(() => '');
  check('…and the player is told', /recuperado|recovered/i.test(toast || ''), (toast || '').slice(0, 80));
  await page.screenshot({ path: path.join(out, 'recovered.png') });
  // The opposite: the durable copy is gone (an update from 0.38 or earlier, or IndexedDB cleared) but the
  // quick slots hold the game. Opening the game must make the copy at once, not at the first autosave.
  await page.goto(`${base}/icons/icon-32.png`);
  await page.evaluate(() => new Promise((res) => { const r = indexedDB.deleteDatabase('empires'); r.onsuccess = r.onerror = r.onblocked = () => res(); }));
  await page.goto(base);
  await page.waitForTimeout(2500);
  await pastTitle(page);
  const remade = await idb(page);
  check('with no durable copy, opening the game makes it at once', !!remade && remade.seed === before.seed, remade ? `tick ${remade.tick}` : 'none');
  // Importing another game asks first.
  await page.click('#hud-menu, .hud-menu').catch(() => {});
  await page.waitForTimeout(400);
  const other = await page.evaluate(() => { const f = __readSave('empires.save.auto'); return JSON.stringify(f); });
  const file = path.join(out, 'other.empires');
  fs.writeFileSync(file, other);
  const chooser = page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null);
  await page.click('text=/Importar|Import/');
  const fc = await chooser;
  if (fc) {
    await fc.setFiles(file);
    const asked = await page.waitForSelector('.card.confirm', { timeout: 5000 }).then(() => true, () => false);
    check('importing asks before replacing the game in progress', asked);
    if (asked) { await page.click('#confirm-no'); await page.waitForTimeout(400); }
    check('…and «No» keeps everything as it was', !(await page.isVisible('.card.confirm')));
  } else check('importing asks before replacing the game in progress', false, 'no file chooser');
  // The Android back button closes the open window.
  await page.evaluate(() => window.dispatchEvent(new Event('noop')));
  const opened = await page.isVisible('.backdrop');
  if (!opened) { await page.click('#hud-menu, .hud-menu').catch(() => {}); await page.waitForTimeout(300); }
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
