/**
 * 0.45.0 (E3): going back to an older build after the new one compacted the save slots
 * (a rollback of the web, or an old cached copy). Same address, new build → old build:
 * the old build cannot read the compact quick slots, so it must bring the game back from
 * the durable copy (IndexedDB, still plain JSON), tell the player, and lose nothing.
 *
 * Usage (build both first; the old one from production-web, e.g. in a git worktree):
 *   node tools/e2e/downgrade-web.cjs <oldDist> <newDist> <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const { pastTitle } = require('./lib/title.cjs');
const http = require('http');
const fs = require('fs');
const path = require('path');
const [dOld, dNew, out] = process.argv.slice(2).map((p) => path.resolve(p));
fs.mkdirSync(out, { recursive: true });
let root = dNew;
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(root, url === '/' ? 'index.html' : url);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(fs.readFileSync(f));
});
const checks = [];
const check = (n, ok, d = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); };
const closeAll = async (page) => { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape'); await page.waitForTimeout(250); } };
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  // No service worker: the test switches the files under the same address by itself.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await ctx.addInitScript(SAVE_READER);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // 1. The new build: a game, saved compact.
  await page.goto(base);
  await pastTitle(page, { name: 'Vuelta', studio: 'Estudio Retro' });
  await closeAll(page);
  await page.keyboard.press('4');
  await page.waitForTimeout(6000);
  await page.keyboard.press(' ');
  await page.click('#hud-menu, .hud-menu').catch(() => {});
  await page.waitForSelector('#menu-save');
  await page.click('#menu-save');
  await page.waitForTimeout(1200);
  const game = await page.evaluate(() => ({ compact: __saveIsCompact('empires.save.auto'), state: __readSave('empires.save.auto').state }));
  check('the new build saved the game compact', game.compact && game.state.company.name === 'Estudio Retro', `day ${game.state.day}`);

  // 2. Back to the old build on the same address (leave the page first: its own save on the way out).
  await page.goto(`${base}/icons/icon-32.png`);
  root = dOld;
  await page.goto(base);
  await page.waitForTimeout(2500);
  const toast = (await page.textContent('.toasts').catch(() => '')) || '';
  await pastTitle(page);
  await page.waitForTimeout(800);
  const back = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('empires.save.auto')).state; } catch { return null; } });
  check('the old build brings the same game back from the durable copy', !!back && back.seed === game.state.seed && back.company.name === game.state.company.name && back.tick >= game.state.tick, back ? `${back.company.name}, day ${back.day}` : 'nothing');
  check('…and tells the player it was recovered', /(recuperad|recovered)/i.test(toast), toast.trim().slice(0, 90));
  const quarantined = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('empires.save.quarantine.')));
  check('…the compact slot it could not read is kept aside (quarantine), not deleted', quarantined.length >= 1, quarantined.join(', '));
  await page.screenshot({ path: path.join(out, 'old-build.png') });

  // 3. Forward again: the new build opens the game the old one kept playing.
  await page.goto(`${base}/icons/icon-32.png`);
  root = dNew;
  await page.goto(base);
  await pastTitle(page);
  await page.waitForTimeout(1000);
  const again = await page.evaluate(() => __readSave('empires.save.auto')?.state ?? null);
  check('forward again, the new build opens the same game', !!again && again.seed === game.state.seed && again.tick >= back.tick, again ? `day ${again.day}` : 'nothing');

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  server.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
