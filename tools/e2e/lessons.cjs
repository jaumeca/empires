/**
 * «Lo que hemos aprendido» e2e (Prerelease 1, D-135): after some releases the team
 * says what it learned (a note), the journal has its own tab with the lessons
 * (confidence, a colleague's words, the games behind it) and, while planning a
 * game of that genre, the team remembers it. Words, not numbers.
 * Usage: node tools/e2e/lessons.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { waitNote, shownAsNote } = require('./lib/notes.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-lessons';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(browser, label, ctxOpts) {
  const page = npAware(await (await browser.newContext(ctxOpts)).newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=41`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  // Four released games: pirates went well twice, the rest less so; one was short of testing.
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0);
    const add = (id, name, topicId, score, factor) => {
      const ex = [];
      if (factor) { const lid = `L-e2e-${id}`; s.ledger.push({ id: lid, tick: s.tick, day: s.day, kind: 'score_factor', text: { key: factor }, causes: [], tone: -1, projectId: id }); ex.push(lid); }
      s.projects.push({ id, name, topicId, size: 'small', phase: 'released', features: [], crew: {}, decisionsTaken: [], bugs: { hidden: 0, known: 0, fixed: 0 }, result: { releasedDay: Math.max(1, s.day - 40 + s.projects.length), price: 9.99, reviews: [], averageScore: score, weeklySales: [], totalUnits: 1000, revenue: 5000, explanation: ex, salesEnded: true } });
    };
    add('P-e1', 'Barco Loco', 'pirates', 8.2);
    add('P-e2', 'Karts Grises', 'kart', 5.1, 'factor.bugs_little_testing');
    add('P-e3', 'Sopa Fría', 'cooking', 5.4, 'factor.bugs_little_testing');
    add('P-e4', 'Barco Loco 2', 'pirates', 8.4);
    s.story.seenReleases.push('P-e1', 'P-e2', 'P-e3', 'P-e4');
    E.ui.setSpeed(4);
  });
  // UX (D-170): one note at a time — wait for it to come up.
  const note = await waitNote(page, 'Lo que hemos aprendido');
  const toast = note.text || note.trayText || '';
  check(`${label}: after the releases, a colleague says what the studio learned (a note, not a window)`, shownAsNote(note) && /Lo que hemos aprendido/.test(toast) && !(await page.isVisible('.backdrop')), `${note.text ? 'floating' : `tray (${note.level}, burst ${note.burst})`}: ${toast.slice(0, 100)}`);
  await page.evaluate(() => window.__empires.ui.setSpeed(0));

  await page.keyboard.press('h');
  await page.waitForTimeout(400);
  check(`${label}: the journal opens on its usual page, with a tab for what we have learned`, (await page.isVisible('#story-tab-lessons')) && (await page.isVisible('[data-memory="founded"]')));
  await page.click('#story-tab-lessons');
  await page.waitForTimeout(300);
  const ls = await page.evaluate(() => [...document.querySelectorAll('.learned')].map((e) => ({ id: e.dataset.lesson, level: e.dataset.level, text: e.querySelector('b').textContent, quote: e.querySelector('.quote').textContent, evidence: e.querySelector('.evidence').textContent })));
  const pir = ls.find((l) => l.id === 'genre:pirates');
  check(`${label}: the pirate games are a lesson that "looks like it", backed by those two games`, !!pir && pir.level === '2' && pir.evidence.includes('Barco Loco') && pir.evidence.includes('Barco Loco 2') && !pir.evidence.includes('Sopa'), JSON.stringify(pir));
  check(`${label}: testing too little is a lesson too, from what the critics said`, ls.some((l) => l.id === 'testing'), ls.map((l) => l.id).join(','));
  check(`${label}: said in words — no scores or percentages in the lessons`, ls.length > 0 && ls.every((l) => !/\d|%/.test(l.text + l.quote)), ls.map((l) => l.text).join(' | '));
  const fits = await page.evaluate(() => { const c = document.querySelector('.card.story'); return c.scrollWidth <= c.clientWidth + 1; });
  check(`${label}: the lessons tab fits the screen (no sideways scroll)`, fits);
  await page.screenshot({ path: path.join(out, `${label}-lessons.png`) });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  await page.evaluate(() => window.__empires.ui.showNewProject());
  await page.waitForTimeout(400);
  const none = await page.evaluate(() => document.querySelector('#np-lessons')?.textContent || '');
  await page.click('[data-topic="pirates"]');
  await page.waitForTimeout(250);
  const said = await page.evaluate(() => ({ text: document.querySelector('#np-lessons')?.textContent || '', ids: [...document.querySelectorAll('#np-lessons [data-lesson]')].map((e) => e.dataset.lesson) }));
  check(`${label}: planning a pirate game, the team remembers how those went`, said.ids.includes('genre:pirates') && /pirat/i.test(said.text) && said.text !== none, JSON.stringify(said));
  await page.screenshot({ path: path.join(out, `${label}-plan.png`) });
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
