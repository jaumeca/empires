/**
 * Real web update, old version → candidate, on the same address (0.39.0).
 * What a player of the published site meets when the new files are uploaded:
 * a career played in the OLD build (several released games, two years) is opened by the
 * NEW one: same game (name, seed, games, money to the cent), service worker installed,
 * durable copy (IndexedDB) made at once, still there after another reload, no errors.
 * The old game is played in the old build's test sandbox and then copied to the normal
 * save keys (the ones a player's game uses).
 *
 * Usage (build both first; the old one from production-web, e.g. in a git worktree):
 *   node tools/e2e/upgrade-web.cjs <oldDist> <newDist> <outDir>
 * The old build must have the ?debug test hooks of 0.35.0 (start_project, unlockAll, advance).
 */
const { chromium } = require('./lib/browser.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const http = require('http');
const fs = require('fs');
const path = require('path');
const [dOld, dNew, out] = process.argv.slice(2).map((p) => path.resolve(p));
fs.mkdirSync(out, { recursive: true });
let root = dOld;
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
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.addInitScript(SAVE_READER);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  // 1. The old version: a game a little over a year old, played in the test sandbox, then put in the
  //    real slots (exactly the keys a normal game uses).
  await page.goto(`${base}/?debug&fresh&seed=35`);
  await page.waitForFunction(() => window.__empires?.game, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  if (await page.isVisible('#start-game')) await page.click('#start-game');
  await page.waitForTimeout(500);
  // A real career: several released games of different topics and sizes, two years in.
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 200000;
    const answer = () => { const d = g.state.pendingDecision; if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[0].id }); return true; } return false; };
    const plan = [['Estrella', 'cat-puzzle', 'small'], ['Isla', 'pirates', 'small'], ['Robots', 'robots', 'small'], ['Kart', 'kart', 'small'], ['Estrella 2', 'cat-puzzle', 'medium'], ['Isla 2', 'pirates', 'small']];
    for (const [name, topicId, size] of plan) {
      g.dispatch({ type: 'start_project', name, topicId, size, focus: 0.6, budget: 1500, days: size === 'medium' ? 70 : 35, price: 9.99 });
      for (let i = 0; i < 30000 && g.state.activeProjectId; i++) if (!answer()) E.advance(1);
      for (let i = 0; i < 8 * 20; i++) if (!answer()) E.advance(1);
    }
    for (let i = 0; i < 8 * 200; i++) if (!answer()) E.advance(1);
  });
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.waitForTimeout(500);
  const before = await page.evaluate(() => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith('empires.debug.save.'));
    for (const k of keys) localStorage.setItem(k.replace('empires.debug.save.', 'empires.save.'), localStorage.getItem(k));
    const s = __readSave('empires.save.auto').state;
    return { keys, day: s.day, name: s.company?.name, seed: s.seed, games: (s.projects ?? []).filter((p) => p.result).length, money: s.company?.money, ver: document.querySelector('#menu-version')?.textContent ?? null };
  });
  check('the old version leaves a real career', before.keys.length > 0 && before.games >= 5, JSON.stringify(before));
  // The old version opened normally (no debug) with that save.
  await page.goto(base);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: path.join(out, 'old.png') });

  // 2. The site is replaced by the candidate (same origin, as an upload to public_html/ would do).
  root = dNew;
  errors.length = 0;
  await page.goto(base);
  await page.waitForTimeout(6000);
  await page.screenshot({ path: path.join(out, 'new.png') });
  const after = await page.evaluate(() => {
    const s = __readSave('empires.save.auto').state;
    return { day: s.day, name: s.company?.name, seed: s.seed, games: (s.projects ?? []).filter((p) => p.result).length, money: s.company?.money, version: __readSave('empires.save.auto').version };
  });
  check('the new version opens the same game', after.name === before.name && after.seed === before.seed && after.day >= before.day && after.games === before.games && after.money === before.money, JSON.stringify(after));
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker?.getRegistration(); return !!(r && (r.active || r.installing || r.waiting)); });
  check('the new version installs its service worker on the first visit after the update', sw);
  await page.waitForTimeout(2000);
  const mirrored = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('empires', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const g = r.result.transaction('saves').objectStore('saves').get('auto'); g.onsuccess = () => res(g.result ? JSON.parse(g.result).state?.company?.name ?? '?' : null); g.onerror = () => res(null); }; r.onerror = () => res(null); }));
  check('the durable copy (IndexedDB) now holds that game', mirrored === before.name, String(mirrored));
  // Reload once more (now under the service worker): still the same game.
  await page.reload();
  await page.waitForTimeout(5000);
  const again = await page.evaluate(() => __readSave('empires.save.auto').state.company?.name);
  check('after another reload (service worker in control) the game is still there', again === before.name);
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close(); server.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
