/**
 * Topics e2e (D-140): new topics are announced when they open; with many topics the
 * plan shows «kind of world» chips that filter the list, and the box of a newer
 * topic wears its family's design.
 * Usage: node tools/e2e/topics.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { waitNote, shownAsNote } = require('./lib/notes.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-topics';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(browser, label, ctxOpts) {
  const page = npAware(await (await browser.newContext(ctxOpts)).newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=21`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  // Twenty-four released games and some fame: every newer topic opens at the next day (R-022, D-201: the advanced ones ask for up to 24).
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0);
    for (let i = 0; i < 24; i++) s.projects.push({ id: `P-t${i}`, name: `Juego ${i}`, topicId: 'kart', size: 'small', phase: 'released', features: [], crew: {}, decisionsTaken: [], bugs: { hidden: 0, known: 0, fixed: 0 }, result: { releasedDay: 1, price: 9.99, reviews: [], averageScore: 7, weeklySales: [], totalUnits: 100, revenue: 900, explanation: [], salesEnded: true } });
    s.story.seenReleases.push(...s.projects.map((p) => p.id));
    s.company.reputation = 60;
    E.ui.setSpeed(4);
  });
  // UX (D-170): one note at a time — wait for it to come up.
  const note = await waitNote(page, 'Nuevos temas');
  const toast = note.text || note.trayText || '';
  check(`${label}: newly opened topics are announced in a note`, shownAsNote(note) && /Vida en la isla/.test(toast) && /Reinos de dragones/.test(toast), `${note.text ? 'floating' : `tray (${note.level}, burst ${note.burst})`}: ${toast.slice(0, 120)}`);
  await page.evaluate(() => { const E = window.__empires; E.ui.setSpeed(0); E.ui.showNewProject(); });
  await page.waitForTimeout(500);
  const chips = await page.evaluate(() => [...document.querySelectorAll('#np-tcats [data-tcat]')].map((c) => c.dataset.tcat));
  check(`${label}: «kind of world» chips appear above the topics`, chips.includes('all') && chips.includes('fantasy') && chips.length >= 13, chips.join(','));
  const before = await page.evaluate(() => document.querySelectorAll('[data-topic]').length);
  await page.click('#np-tcats [data-tcat="fantasy"]');
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => [...document.querySelectorAll('[data-topic]')].map((b) => b.dataset.topic));
  check(`${label}: choosing a family shortens the list to its topics (plus the one chosen)`, after.length < before && after.includes('dragons') && after.includes('wizard-school') && after.length <= 3, `${before} → ${after.join(',')}`);
  await page.click('[data-topic="dragons"]');
  await page.waitForTimeout(250);
  const chosen = await page.evaluate(() => document.querySelector('[data-topic="dragons"]').classList.contains('on'));
  check(`${label}: a newer topic can be chosen`, chosen);
  const fits = await page.evaluate(() => { const c = document.querySelector('.card.wide'); const r = document.querySelector('#np-tcats').getBoundingClientRect(); return c.scrollWidth <= c.clientWidth + 1 && r.right <= window.innerWidth + 1; });
  check(`${label}: no sideways scroll (the chips scroll inside their own row)`, fits);
  await page.screenshot({ path: path.join(out, `${label}-topics.png`) });
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'laptop', { viewport: { width: 1440, height: 900 } });
  await run(browser, 'phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await browser.close();
  const passed = checks.filter(Boolean).length;
  console.log(`${passed}/${checks.length} checks passed`);
  process.exit(passed === checks.length ? 0 : 1);
})();
