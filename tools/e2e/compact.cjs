/**
 * 0.45.0 (E3 + E6) in a real browser, with the real slots (not ?debug):
 * - a game saved by 0.44 (plain JSON in localStorage, a plain backup and a manual slot) opens as it was;
 * - a few seconds later its slots are rewritten compact, and they still read back the same game;
 * - new saves are compact and much smaller; the durable copy (IndexedDB) stays plain JSON;
 * - the menu says how much the game takes and that the durable copy is up to date;
 * - with the quick storage full, the player is told (once) and the game is still in the durable copy;
 * - the support report opens from the menu, lists the problem, and can be copied (nothing is sent).
 * Usage: node tools/e2e/compact.cjs http://localhost:4173 <outDir>
 */
const { waitNote } = require('./lib/notes.cjs');
const { chromium } = require('./lib/browser.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const { pastTitle } = require('./lib/title.cjs');
const path = require('path');
const fs = require('fs');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-compact';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const idbText = (page) => page.evaluate(() => new Promise((res) => { const r = indexedDB.open('empires', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const g = r.result.transaction('saves').objectStore('saves').get('auto'); g.onsuccess = () => res(typeof g.result === 'string' ? g.result : null); g.onerror = () => res(null); }; r.onerror = () => res(null); }));
const closeAll = async (page) => { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape'); await page.waitForTimeout(250); } };
const openMenu = async (page) => { await page.click('#hud-menu, .hud-menu, button[aria-label="Menú"], button[aria-label="Menu"]').catch(() => {}); await page.waitForSelector('#menu', { timeout: 4000 }); };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];

  // 1. Make a real game (any version writes the same JSON inside), then turn its slots into what 0.44 left: plain JSON.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(SAVE_READER);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await pastTitle(page, { name: 'Tester', studio: 'Estudio Legado' });
  await closeAll(page);
  await page.keyboard.press('4');
  await page.waitForTimeout(5000);
  await page.keyboard.press(' ');
  await openMenu(page);
  await page.click('#menu-save');
  await page.waitForTimeout(800);
  const fresh = await page.evaluate(() => ({ compact: __saveIsCompact('empires.save.auto'), raw: (localStorage.getItem('empires.save.auto') || '').length, plain: (__readSaveText('empires.save.auto') || '').length }));
  check('new saves are stored compact', fresh.compact, `${fresh.raw} chars for ${fresh.plain} of JSON (${Math.round((100 * fresh.raw) / Math.max(1, fresh.plain))} %)`);
  const durable = await idbText(page);
  check('the durable copy (IndexedDB) stays plain JSON (readable by older versions)', !!durable && durable.trim().startsWith('{'));
  const game = await page.evaluate(() => __readSave('empires.save.auto').state);

  // Leave the game, then write the slots as 0.44 would have (from a static page of the same site: no game code running).
  await page.goto(`${base}/icons/icon-32.png`);
  const plain = await page.evaluate(() => {
    const t = __readSaveText('empires.save.auto');
    for (const k of Object.keys(localStorage)) if (k.startsWith('empires.save.')) localStorage.removeItem(k);
    localStorage.setItem('empires.save.auto', t);
    localStorage.setItem('empires.save.auto.bak1', t);
    localStorage.setItem('empires.save.slot.1', t);
    return t.length;
  });
  check('(the slots now hold a plain 0.44-style save)', plain > 1000 && !(await page.evaluate(() => __saveIsCompact('empires.save.auto'))));

  // 2. Open it with 0.45: the same game, then the slots become compact.
  await page.goto(base);
  await pastTitle(page);
  await page.waitForTimeout(500);
  await closeAll(page);
  const opened = await page.evaluate(() => __readSave('empires.save.auto')?.state ?? null);
  check('a 0.44 save opens as it was (same studio, same day)', !!opened && opened.company.name === game.company.name && opened.day >= game.day && opened.seed === game.seed, opened ? `${opened.company.name}, day ${opened.day}` : 'none');
  await page.waitForTimeout(6500);
  const after = await page.evaluate(() => ['auto', 'auto.bak1', 'slot.1'].map((k) => ({ k, compact: __saveIsCompact(`empires.save.${k}`), ok: !!__readSave(`empires.save.${k}`)?.state })));
  check('a few seconds later the older slots are compact (and still read back)', after.every((x) => x.compact && x.ok), after.map((x) => `${x.k}:${x.compact ? 'z' : 'plain'}${x.ok ? '' : '!'}`).join(' '));
  const slot1 = await page.evaluate(() => __readSave('empires.save.slot.1').state);
  check('…the manual slot holds exactly the same game', slot1.seed === game.seed && slot1.tick === game.tick && slot1.company.name === game.company.name);

  // 3. The menu tells where the game is and how big it is.
  await openMenu(page);
  const line = (await page.textContent('#menu-storage').catch(() => '')) || '';
  check('the menu shows the room the game takes and the durable copy', /KB/.test(line) && /(compacta|compact)/i.test(line) && /(duradera|durable)/i.test(line), line.trim());
  await page.screenshot({ path: path.join(out, 'menu-storage.png') });
  await closeAll(page);

  // 4. The quick storage fills up: the player is told, the durable copy keeps the game.
  await page.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('empires.save.')) { const e = new DOMException('full', 'QuotaExceededError'); throw e; } return set.call(this, k, v); }; });
  await page.keyboard.press('4');
  await page.waitForTimeout(2500);
  await page.keyboard.press(' ');
  await openMenu(page);
  await page.click('#menu-save');
  // UX (D-170): one note at a time; a newspaper note may float first (more news since the hardware update).
  const note = await waitNote(page, /(lleno|full)/i, 12000);
  const toast = note.text || note.trayText;
  check('with the quick storage full the player is told (not a silent failure)', /(lleno|full)/i.test(toast || ''), (toast || '').trim().slice(0, 90));
  await page.waitForTimeout(800);
  const inDurable = JSON.parse((await idbText(page)) || 'null')?.state;
  check('…and the game is still saved in the durable copy', !!inDurable && inDurable.seed === game.seed && inDurable.tick > game.tick, inDurable ? `tick ${inDurable.tick}` : 'none');
  await openMenu(page);
  const warn = (await page.textContent('#menu-storage-warn').catch(() => '')) || '';
  check('…and the menu keeps a warning with what to do', /(export)/i.test(warn), warn.trim().slice(0, 90));

  // 5. The support report: from the menu, local only, lists the save problem.
  await page.click('[data-menu-tab="about"]');
  await page.waitForSelector('#menu-support');
  await page.click('#menu-support');
  await page.waitForSelector('#support-text');
  const report = (await page.textContent('#support-text')) || '';
  check('the support report opens from the menu', report.includes('EMPIRES') && /version: \d/.test(report));
  check('…it records the failed save, with no studio or founder names', /\[save\].*quick save failed/.test(report) && !report.includes(game.company.name) && !report.includes('Tester'), report.split('\n').find((l) => l.includes('quick save failed')) || '');
  check('…and offers copy and export (nothing is sent)', (await page.isVisible('#support-copy')) && (await page.isVisible('#support-export')));
  await page.screenshot({ path: path.join(out, 'support.png') });

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
