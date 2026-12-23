/**
 * What a player meets at a deployed address (0.39.0 release work): no test hooks, the
 * real page, a fresh browser profile. Usable against a local server or the public site.
 *  - the page and every file it asks for load (no 4xx/5xx, no JavaScript error);
 *  - the 3D scene starts (a WebGL canvas) and the founder screen appears;
 *  - a game can be started; it is saved and, after a reload, the same game is back;
 *  - the menu shows the expected version and commit;
 *  - the same on a phone-sized touch screen.
 * Usage: node tools/e2e/site-check.cjs <url> <outDir> <expectedVersion> <expectedCommit>
 * Exit 0 only if every check passes. Screenshots go to <outDir>.
 */
const { chromium, devices } = require('./lib/browser.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const { hasTitle, newGameFlow, pastTitle } = require('./lib/title.cjs');
const fs = require('fs');
const path = require('path');
const [url, out = '/tmp/empires-site', version = '', commit = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (n, ok, d = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); };

async function run(browser, label, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  await page.addInitScript(SAVE_READER);
  const errors = [];
  const bad = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => bad.push(`failed ${r.url()} ${r.failure()?.errorText ?? ''}`));
  const res = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  check(`${label}: the page answers`, !!res && res.ok(), res ? `${res.status()} ${res.url()}` : 'no response');
  // Versions with a main menu (Prerelease 1, D-131) open on it; older ones on the founder screen.
  const titled = await page.waitForSelector('#title, #start-game', { timeout: 30000 }).then(() => page.isVisible('#title'), () => false);
  if (titled) { await page.screenshot({ path: path.join(out, `${label}-0-title.png`) }); await page.click('#title-new'); if (await page.waitForSelector('#intro', { timeout: 5000 }).then(() => true, () => false)) await page.click('#intro-next'); }
  const creator = await page.waitForSelector('#founder-name', { timeout: 30000 }).then(() => true, () => false);
  check(`${label}: the game starts (${titled ? 'main menu → ' : ''}founder screen)`, creator);
  const gl = await page.evaluate(() => { const c = document.querySelector('#stage canvas'); if (!c) return null; const g = c.getContext('webgl2') || c.getContext('webgl'); return { w: c.width, h: c.height, gl: !!g }; });
  check(`${label}: the 3D scene (Three.js / WebGL) is running`, !!gl && gl.w > 0 && gl.h > 0, JSON.stringify(gl));
  await page.screenshot({ path: path.join(out, `${label}-1-founder.png`) });
  if (creator) {
    await newGameFlow(page, { name: 'Prueba' });
    await page.waitForTimeout(3000);
    // Tutorial or first windows: close what can be closed so the office is visible.
    for (let i = 0; i < 4 && (await page.isVisible('.card .close')); i++) { await page.click('.card .close').catch(() => {}); await page.waitForTimeout(300); }
    await page.screenshot({ path: path.join(out, `${label}-2-office.png`) });
    const saved = await page.evaluate(() => { try { return __readSave('empires.save.auto')?.state?.company?.name ?? null; } catch { return null; } });
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(4000);
    if (await hasTitle(page, 3000)) await pastTitle(page);
    const back = await page.evaluate(() => { try { return __readSave('empires.save.auto')?.state ?? null; } catch { return null; } });
    const stillCreator = await page.isVisible('#start-game');
    check(`${label}: a new game is saved and comes back after reloading`, !!back && back.setupComplete === true && back.company?.name === 'Prueba Games' && !stillCreator, `saved before reload: ${saved}; after: ${back?.company?.name} (setup ${back?.setupComplete})`);
    for (let i = 0; i < 4 && (await page.isVisible('.card .close')); i++) { await page.click('.card .close').catch(() => {}); await page.waitForTimeout(300); }
    await page.keyboard.press('m').catch(() => {});
    if (!(await page.isVisible('#menu-version'))) await page.click('#hud-menu').catch(() => {});
    const ver = await page.waitForSelector('#menu-version', { timeout: 8000 }).then((e) => e.textContent(), () => '');
    check(`${label}: the menu shows version ${version} · ${commit}`, ver.includes(version) && ver.includes(commit), ver.trim());
    await page.screenshot({ path: path.join(out, `${label}-3-menu.png`) });
  }
  check(`${label}: no missing or failed file`, bad.length === 0, bad.slice(0, 5).join(' | '));
  check(`${label}: no JavaScript error`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await run(browser, 'desktop', { viewport: { width: 1366, height: 800 } });
  await run(browser, 'phone', { ...devices['Pixel 7'] });
  await browser.close();
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
