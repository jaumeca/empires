/**
 * Production-like persistence e2e (no ?debug): saves survive reloads and
 * "updates", ?fresh in a normal URL cannot wipe a game, old saves migrate,
 * debug sessions are sandboxed, the version is visible in the menu.
 * Usage: node tools/e2e/persistence.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const { hasTitle, newGameFlow, pastTitle } = require('./lib/title.cjs');
const fs = require('fs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-persistence';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const company = (page) => page.evaluate(() => { try { return __readSave('empires.save.auto').state.company.name; } catch { return null; } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await page.addInitScript(SAVE_READER);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // 1. A v1 save from the first web version (as if stored by an older deploy) loads and migrates.
  const v1 = fs.readFileSync(path.join(__dirname, '../../tests/fixtures/save-v1-released.empires'), 'utf8');
  await page.goto(base + '/');
  await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('empires.save.auto', t); }, v1);
  await page.goto(base + '/');
  await page.waitForTimeout(2000);
  const v1Name = JSON.parse(v1).state.company.name;
  // Prerelease 1 (D-131): the game opens on the main menu, which offers to continue it.
  check('the main menu offers to continue the old game', (await hasTitle(page)) && (await page.isVisible('#title-continue')) && (await page.textContent('#title-save')).includes(v1Name));
  await pastTitle(page);
  // UX (D-169): the studio's name is in the menu (no longer beside the money).
  const shownName = async () => { await page.click('#hud-menu'); await page.waitForTimeout(300); const n = (await page.textContent('#menu-company').catch(() => '')) || ''; await page.keyboard.press('Escape'); await page.waitForTimeout(200); return n; };
  check('old v1 save loads after an update', (await shownName()) === v1Name, v1Name);
  check('no founder-creation screen for an existing game', !(await page.isVisible('#start-game')));

  // 2. Closing / hiding the page saves (migrated to the current schema).
  await page.click('[data-speed="1"]');
  await page.waitForTimeout(1500);
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const schema = await page.evaluate(() => __readSave('empires.save.auto').schemaVersion);
  check('hiding the page saves in the current format', schema >= 7, `schema ${schema}`);

  // 3. ?fresh, ?seed in a normal URL do nothing.
  await page.goto(base + '/?fresh&seed=3');
  await page.waitForTimeout(1500);
  await pastTitle(page);
  check('?fresh without debug keeps the game', (await shownName()) === v1Name && (await company(page)) === v1Name);

  // 4. Debug sessions are sandboxed.
  await page.goto(base + '/?debug&fresh&seed=4');
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.evaluate(() => window.__empires.ui.toast('x'));
  await page.click('#hud-menu');
  await page.click('text=Guardar ahora');
  check('debug game saved in its own slot', await page.evaluate(() => !!localStorage.getItem('empires.debug.save.auto')));
  check('real game untouched by the debug session', (await company(page)) === v1Name);

  // 5. Version visible in the menu.
  await page.goto(base + '/');
  await page.waitForTimeout(1500);
  await pastTitle(page);
  await page.click('#hud-menu');
  const ver = await page.textContent('#menu-version');
  check('version and commit shown in the menu', /v\d+\.\d+\.\d+ · \w+/.test(ver), ver);
  await page.screenshot({ path: path.join(out, 'menu-version.png') });

  // 6. Export → wipe storage → import restores the game.
  await page.click('.card .close');
  const [dl] = await Promise.all([page.waitForEvent('download'), (async () => { await page.click('#hud-menu'); await page.click('text=Exportar partida'); })()]);
  const file = path.join(out, 'export.empires');
  await dl.saveAs(file);
  // Wipe from a sandboxed debug page (a normal page saves itself again when it closes).
  await page.goto(base + '/?debug');
  await page.waitForTimeout(800);
  // 0.39.0 (D-120): «empty storage» means all of the site's storage — localStorage alone is no longer the
  // only copy (the durable copy in IndexedDB brings the game back: that case is tools/e2e/saves.cjs).
  await page.evaluate(async () => { for (const k of Object.keys(localStorage)) if (k.startsWith('empires.save.')) localStorage.removeItem(k); await new Promise((r) => { const d = indexedDB.deleteDatabase('empires'); d.onsuccess = d.onerror = d.onblocked = () => r(); }); });
  await page.goto(base + '/');
  await page.waitForTimeout(1500);
  check('empty storage: the main menu offers a new game (nothing to continue)', (await hasTitle(page)) && !(await page.isVisible('#title-continue')) && (await page.isVisible('#title-new')));
  await page.click('#title-new');
  await newGameFlow(page);
  await page.click('#hud-menu');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('text=Importar partida')]);
  await chooser.setFiles(file);
  // 0.39.0 (D-120): replacing the game in progress asks first (the game's own window).
  if (await page.waitForSelector('#confirm-yes', { timeout: 3000 }).then(() => true, () => false)) await page.click('#confirm-yes');
  // The import reloads the page: wait until the HUD is back (up to 10 s) instead of a fixed time.
  for (let i = 0; i < 40 && !((await company(page).catch(() => '')) === v1Name && (await page.isVisible('#hud-money').catch(() => false))); i++) await page.waitForTimeout(250);
  await pastTitle(page).catch(() => {});
  const got = await company(page); const ui = await shownName().catch(() => '');
  check('import restores the exported game', got === v1Name && ui === v1Name, `got ${got} want ${v1Name} url ${page.url()} menu shows «${ui}»`);

  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
