/**
 * Leak check (0.39.0): a long session's worth of opening and closing windows,
 * switching graphics quality, entering and leaving decoration mode and going to
 * the background and back. After a warm-up, the GPU resources (geometries,
 * textures), the DOM, the window/document listeners and the JS heap must stay
 * flat — a leak shows as steady growth from round to round.
 * Usage: node tools/perf/leaks.cjs http://localhost:4173 [rounds]
 */
const { chromium } = require('../e2e/lib/browser.cjs');
const base = process.argv[2] || 'http://localhost:4173';
const rounds = Number(process.argv[3] || 6);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  await page.goto(`${base}/?fresh&debug&seed=91`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.game.state.company.money = 500000; E.play(8 * 200); E.ui.setSpeed(0); });
  await page.waitForTimeout(500);
  const listeners = async (expr) => {
    const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
    const { listeners: l } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
    return l.length;
  };
  const measure = async () => {
    await page.evaluate(() => (window.gc ? window.gc() : null));
    const m = await page.evaluate(() => { const s = window.__empires.scene.stats(); return { geo: s.geometries, tex: s.textures, dom: document.getElementsByTagName('*').length, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576) }; });
    return { ...m, winL: await listeners('window'), docL: await listeners('document') };
  };
  const cycle = async () => {
    for (const fn of ['showMenu', 'showFinance', 'showMuseum', 'showRivals', 'showDaily', 'showCommissions', 'showProducts', 'showStory', 'showDiagnostics', 'showWorkChooser']) {
      await page.evaluate((f) => { const ui = window.__empires.ui; if (typeof ui[f] === 'function') ui[f](); }, fn);
      await page.waitForTimeout(60);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(40);
    }
    for (const q of ['low', 'medium', 'high']) await page.evaluate((x) => window.__empires.scene.setQuality(x), q);
    await page.keyboard.press('d'); await page.waitForTimeout(120); await page.keyboard.press('Escape'); await page.waitForTimeout(80);
    await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }).catch(() => {});
    await cdp.send('Page.setWebLifecycleState', { state: 'active' }).catch(() => {});
    await page.evaluate(() => window.__empires.play(8 * 7));
  };
  await cycle(); await cycle(); // warm-up (first windows build their caches)
  const rows = [await measure()];
  for (let r = 0; r < rounds; r++) { for (let k = 0; k < 3; k++) await cycle(); rows.push(await measure()); }
  console.log('round  geo  tex  dom  winL docL heapMB');
  rows.forEach((x, i) => console.log(`${String(i).padStart(5)} ${String(x.geo).padStart(4)} ${String(x.tex).padStart(4)} ${String(x.dom).padStart(4)} ${String(x.winL).padStart(5)} ${String(x.docL).padStart(4)} ${String(x.heap).padStart(6)}`));
  const first = rows[0], last = rows.at(-1);
  // Allow small noise (a toast on screen, the world's own changes over weeks), not steady growth.
  const ok = last.geo - first.geo <= 6 && last.tex - first.tex <= 3 && last.dom - first.dom <= 60 && last.winL === first.winL && last.docL === first.docL && last.heap - first.heap <= 25;
  console.log(ok ? 'NO LEAKS' : 'POSSIBLE LEAK', errors.length ? `errors: ${errors.join(' | ')}` : '');
  await browser.close();
  process.exit(ok && !errors.length ? 0 : 1);
})();
