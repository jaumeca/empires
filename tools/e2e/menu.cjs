/**
 * Main menu e2e (Prerelease 1, D-131): the main menu over the office, the new-game flow
 * (intro → founder → studio name → day one → office), manual save slots (save,
 * overwrite with confirmation, load, delete with confirmation), options, achievements and
 * credits from the menu, the tabbed in-game menu; desktop and phone. Runs in the debug
 * sandbox (?debug&menu), so it never touches a real game.
 * Usage: node tools/e2e/menu.cjs http://localhost:4173 <outDir>
 */
const { chromium, devices } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-menu';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(label, ctxOpts) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (n) => page.screenshot({ path: path.join(out, `${label}-${n}.png`) });
  const st = () => page.evaluate(() => window.__empires.game.state);
  const open = async () => { await page.goto(`${base}/?debug&menu`); await page.waitForSelector('#title', { timeout: 15000 }); await page.waitForTimeout(600); };
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

  // A clean debug sandbox.
  await page.goto(`${base}/?debug&fresh`);
  await page.evaluate(async () => { for (const k of Object.keys(localStorage)) if (k.startsWith('empires.debug.')) localStorage.removeItem(k); await new Promise((r) => { const d = indexedDB.deleteDatabase('empires'); d.onsuccess = d.onerror = d.onblocked = () => r(); }); });
  await open();
  // 1. The main menu with nothing saved.
  const t0 = await page.evaluate(() => ({ cont: !!document.getElementById('title-continue'), btns: ['title-new', 'title-load', 'title-options', 'title-achievements', 'title-credits'].every((id) => !!document.getElementById(id)), slogan: document.querySelector('#title .slogan')?.textContent, hud: !!document.querySelector('.hud-tl, .hud-top') }));
  check(`${label}: main menu with logo and slogan; New game, Load, Options, Achievements, Credits; no Continue yet`, t0.btns && !t0.cont && /Little People/.test(t0.slogan ?? ''), JSON.stringify(t0));
  check(`${label}: …over the office, with the HUD hidden`, !t0.hud && (await page.isVisible('#stage canvas')));
  check(`${label}: menu buttons are big enough to tap (≥ 44 px)`, await page.evaluate(() => [...document.querySelectorAll('#title .big-btn')].every((b) => b.getBoundingClientRect().height >= 44)));
  check(`${label}: no horizontal overflow on the menu`, await noOverflow());
  await shot('01-title');

  // 2. New game: intro → founder → studio → day one → office.
  await page.click('#title-new');
  await page.waitForSelector('#intro');
  check(`${label}: an intro before the founder`, /habitación|room/.test(await page.textContent('#intro')));
  await page.click('#intro-next');
  await page.waitForSelector('#creator-founder');
  await page.fill('#founder-name', 'Vera');
  await page.click('[data-looks-tab="face"]');
  await page.click('[data-step="glasses"]');
  await shot('02-founder');
  await page.click('#creator-next');
  await page.waitForSelector('#creator-studio');
  check(`${label}: second step, the studio's name, with suggestions from the founder's name`, (await page.locator('[data-studio-suggest]').count()) === 4 && /Vera/.test(await page.textContent('#creator-studio')));
  await page.click('#creator-back');
  check(`${label}: back to the founder keeps the name and the looks`, (await page.inputValue('#founder-name')) === 'Vera');
  await page.click('#creator-next');
  await page.click('[data-studio-suggest="2"]');
  await shot('03-studio');
  await page.click('#start-game');
  await page.waitForSelector('#day-one');
  check(`${label}: day one, a short narrative with the studio's name`, /Pixel Vera/.test(await page.textContent('#day-one')));
  await shot('04-day-one');
  await page.click('#day-one-go');
  await page.waitForTimeout(400);
  let s = await st();
  check(`${label}: in the office, founder and studio as chosen`, s.setupComplete && s.empirians[0].name === 'Vera' && s.company.name === 'Pixel Vera' && s.empirians[0].appearance.glasses === 1, JSON.stringify([s.empirians[0].name, s.company.name]));
  check(`${label}: the HUD is back`, await page.isVisible('#hud-menu'));

  // 3. The in-game menu, in tabs; save to a slot.
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); E.advance(5); });
  await page.click('#hud-menu');
  // D-212: the Menu is a section like the others; its tabs also hold Achievements (and Help, as before).
  const menuTabs = await page.evaluate(() => [...document.querySelectorAll('.sec-head [data-sec-tab]')].map((b) => b.dataset.secTab));
  check(`${label}: the in-game menu has its tabs (game, settings, achievements, help, about), version always visible`, ['game', 'settings', 'achievements', 'help', 'about'].every((id) => menuTabs.includes(id)) && menuTabs.length === 5 && (await page.isVisible('#menu-version')), menuTabs.join(','));
  await page.click('[data-menu-tab="settings"]');
  check(`${label}: settings tab: quality, camera, language, sound`, (await page.isVisible('#menu-camera')) && (await page.isVisible('#menu-language')) && (await page.isVisible('#menu-sound')));
  await page.click('[data-menu-tab="game"]');
  await page.click('#menu-load');
  await page.waitForSelector('#load');
  check(`${label}: the load window: automatic game and three slots`, (await page.locator('#load .slot').count()) === 4);
  await page.click('[data-slot-save="slot.1"]');
  await page.waitForTimeout(300);
  const day1 = (await st()).day;
  check(`${label}: saved to slot 1 (empty: no question asked)`, /Pixel Vera/.test(await page.textContent('[data-slot="slot.1"]')));
  // Overwrite asks first.
  await page.evaluate(() => window.__empires.advance(8 * 3));
  await page.click('[data-slot-save="slot.1"]');
  check(`${label}: overwriting a slot asks first`, await page.waitForSelector('#confirm-yes', { timeout: 3000 }).then(() => true, () => false));
  await page.click('#confirm-no');
  await page.waitForSelector('#load');
  check(`${label}: …saying no keeps the old save`, new RegExp(`(día|day) ${day1}\\b`, 'i').test(await page.textContent('[data-slot="slot.1"]')), await page.textContent('[data-slot="slot.1"]'));
  await page.click('[data-slot-save="slot.2"]');
  await shot('05-load');
  await page.click('#back-to');
  await page.click('.card .close');

  // 4. Reload: the main menu offers Continue with what the game holds.
  await page.evaluate(() => window.__empires.ui.services.save());
  const dayNow = (await st()).day;
  await open();
  const line = await page.textContent('#title-save').catch(() => '');
  check(`${label}: Continue shows the studio, founder and day`, (await page.isVisible('#title-continue')) && /Pixel Vera/.test(line) && /Vera/.test(line) && line.includes(String(dayNow)), line);
  await page.click('#title-options');
  check(`${label}: Options from the menu, with a way back`, (await page.isVisible('#options')) && (await page.isVisible('#back-to')));
  await page.click('#back-to');
  await page.click('#title-achievements');
  check(`${label}: Achievements from the menu`, (await page.isVisible('#achievements')) && (await page.isVisible('#back-to')));
  await page.click('#back-to');
  await page.click('#title-credits');
  check(`${label}: Credits from the menu`, await page.isVisible('#credits'));
  await page.click('#back-to');
  // The office is not closed by tapping it while in the menu.
  await page.mouse.click(ctxOpts.viewport ? ctxOpts.viewport.width - 30 : 380, 200);
  check(`${label}: tapping the office does not close the menu`, await page.isVisible('#title'));

  // 5. Load slot 1 (older day) from the menu: asks, reloads into the game.
  await page.click('#title-load');
  await page.click('[data-slot-load="slot.1"]');
  await page.waitForSelector('#confirm-yes');
  await Promise.all([page.waitForNavigation(), page.click('#confirm-yes')]);
  await page.waitForTimeout(2500);
  s = await st();
  check(`${label}: loading a slot opens that game, straight in the office`, s.day === day1 && !(await page.isVisible('#title')) && (await page.isVisible('#hud-menu')), `day ${s.day} vs ${day1}`);

  // 6. Delete a slot (asks).
  await page.click('#hud-menu');
  await page.click('[data-menu-tab="game"]');
  await page.click('#menu-load');
  await page.click('[data-slot-delete="slot.2"]');
  await page.waitForSelector('#confirm-yes');
  await page.click('#confirm-yes');
  await page.waitForSelector('#load');
  check(`${label}: deleting a slot asks, then empties it`, /Vacía|Empty/.test(await page.textContent('[data-slot="slot.2"]')));
  await page.click('.card .close');

  // 7. New game from the main menu with a game in progress: asks, then the intro.
  await page.click('#hud-menu');
  await page.click('[data-menu-tab="game"]');
  await page.click('#menu-title');
  await page.waitForSelector('#title');
  await page.click('#title-new');
  check(`${label}: New game with a game in progress asks first`, await page.waitForSelector('#confirm-yes', { timeout: 3000 }).then(() => true, () => false));
  await Promise.all([page.waitForNavigation(), page.click('#confirm-yes')]);
  await page.waitForSelector('#intro', { timeout: 15000 }).catch(() => {});
  check(`${label}: …and the new game starts with the intro`, await page.isVisible('#intro'));
  check(`${label}: no horizontal overflow`, await noOverflow());
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
  await browser.close();
}

(async () => {
  await run('desktop', { viewport: { width: 1440, height: 900 } });
  await run('phone', { ...devices['Pixel 7'] });
  const ok = checks.filter(Boolean).length;
  console.log(`\n${ok}/${checks.length} checks passed`);
  process.exit(ok === checks.length ? 0 : 1);
})();
