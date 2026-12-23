/**
 * The public web build as a player meets it (0.39.0, D-122), served by its own
 * small server with the same headers as public/.htaccess (CSP included):
 * - the game runs under the strict security policy (no violation, no error);
 * - the manifest, icons, metadata, the privacy pages and the 404 page are there;
 * - after the first visit it plays offline (service worker);
 * - a new version is announced, never forced: «Update» saves, updates and the
 *   same game is there afterwards.
 * Usage: node tools/e2e/webprod.cjs <distDir> <outDir>   (build first: npm run build)
 */
const { chromium } = require('./lib/browser.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const { pastTitle } = require('./lib/title.cjs');
const http = require('http');
const fs = require('fs');
const path = require('path');
const dist = path.resolve(process.argv[2] || 'dist');
const out = process.argv[3] || '/tmp/empires-webprod';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
// The headers of public/.htaccess (kept in step by hand; the test reads the CSP line from the file).
const ht = fs.readFileSync(path.join(dist, '.htaccess'), 'utf8');
const csp = /Content-Security-Policy "([^"]+)"/.exec(ht)[1];
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
let swExtra = ''; // a new "version" of the service worker (the update test)
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join(dist, url === '/' ? 'index.html' : url);
  // Like Apache's DirectoryIndex: a folder serves its index.html (the privacy pages).
  if (fs.existsSync(file) && fs.statSync(file).isDirectory() && fs.existsSync(path.join(file, 'index.html'))) file = path.join(file, 'index.html');
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/html', 'Content-Security-Policy': csp });
    return res.end(fs.readFileSync(path.join(dist, '404.html')));
  }
  let body = fs.readFileSync(file);
  if (url === '/sw.js' && swExtra) body = Buffer.concat([body, Buffer.from(swExtra)]);
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': /\/(index\.html|sw\.js)?$/.test(url) ? 'no-cache' : 'public, max-age=60' });
  res.end(body);
});
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  // Service workers need a secure context: localhost counts.
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.addInitScript(SAVE_READER);
  const errors = [], violations = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text()); });
  await page.goto(base);
  await page.waitForTimeout(2000);
  const meta = await page.evaluate(() => ({
    manifest: document.querySelector('link[rel=manifest]')?.getAttribute('href'),
    desc: document.querySelector('meta[name=description]')?.getAttribute('content') ?? '',
    og: document.querySelector('meta[property="og:image"]')?.getAttribute('content'),
    icon: document.querySelector('link[rel=apple-touch-icon]')?.getAttribute('href'),
  }));
  check('metadata: manifest, description, sharing image, touch icon', !!meta.manifest && meta.desc.length > 60 && !!meta.og && !!meta.icon, JSON.stringify(meta).slice(0, 140));
  const man = await page.evaluate(async (href) => (await fetch(href)).json(), meta.manifest);
  check('the manifest is valid for installing (name, icons 192/512, maskable, start URL)', man.short_name === 'EMPIRES' && man.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable') && man.icons.some((i) => i.sizes === '192x192') && !!man.start_url);
  const iconsOk = await page.evaluate(async (m) => (await Promise.all(m.icons.map((i) => fetch(i.src).then((r) => r.ok && r.headers.get('content-type') === 'image/png')))).every(Boolean), man);
  check('…and its icons are there', iconsOk);
  await pastTitle(page);
  await page.waitForTimeout(1000);
  for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  await page.keyboard.press('4');
  await page.waitForTimeout(4000);
  await page.keyboard.press(' ');
  check('the game runs under the strict security policy (no violation)', violations.length === 0, violations.slice(0, 2).join(' | '));
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
  check('the service worker is active after the first visit', sw);
  await page.reload();
  await page.waitForTimeout(1500);
  const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
  check('…and controls the page', controlled);
  const dayBefore = await page.evaluate(() => __readSave('empires.save.auto').state.day);
  // Offline: the network is gone, the game still opens and plays.
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForTimeout(2500);
  // Prerelease 1 (D-131): it opens on the main menu, which offers to continue the player's studio.
  const offlineOk = await page.evaluate(() => !!document.querySelector('#hud-menu') || (!!document.querySelector('#title-continue') && (document.querySelector('#title-save')?.textContent ?? '').length > 3));
  await pastTitle(page);
  check('offline after the first visit: the game opens with the player\'s studio', offlineOk);
  await page.screenshot({ path: path.join(out, 'offline.png') });
  await ctx.setOffline(false);
  // A new version: announced, not forced; «Update» saves and the same game comes back.
  swExtra = '\n// a new version\n';
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  const offered = await page.waitForSelector('#update-ready', { timeout: 15000 }).then(() => true, () => false);
  check('a new version is announced (not forced on a game in progress)', offered);
  await page.screenshot({ path: path.join(out, 'update.png') });
  if (offered) {
    await Promise.all([page.waitForNavigation({ timeout: 15000 }).catch(() => null), page.click('#update-apply')]);
    await page.waitForTimeout(2500);
    const after = await page.evaluate(() => __readSave('empires.save.auto').state.day);
    check('«Update» saves, reloads, and the same game is there', after >= dayBefore, `day ${dayBefore} → ${after}`);
  }
  // The privacy policy pages (es / en), under the same CSP, linked from Credits.
  for (const [p, re] of [['/privacidad/', /Política de privacidad/], ['/privacy/', /Privacy policy/]]) {
    const r = await page.goto(`${base}${p}`);
    check(`the privacy page ${p} is served`, r.status() === 200 && re.test(await page.textContent('body')));
  }
  // 404.
  const r404 = await page.goto(`${base}/no-such-page`);
  check('a missing page gets the EMPIRES 404 page', r404.status() === 404 && /EMPIRES/.test(await page.textContent('body')));
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  server.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
