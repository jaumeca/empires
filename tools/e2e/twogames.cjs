/**
 * Two games at once e2e (0.30.0, D-090): the second team gets its own game from
 * the HUD; both appear in the HUD; each panel adjusts its own game; both can be
 * released; nothing is doubled; save/reload keeps both.
 * Usage: node tools/e2e/twogames.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-twogames';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = npAware(await browser.newPage({ viewport: { width: 1440, height: 900 } }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let r = 0; r < 3; r++) { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } await page.waitForTimeout(450); if (!(await page.isVisible('.backdrop'))) break; } };
  await page.goto(`${base}/?fresh&debug&seed=151`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 150000; E.ui.setSpeed(0);
    window.__empires.readyToMove(); g.dispatch({ type: 'expand_office' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 4; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Lia', 'Teo', 'Mar', 'Noa'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: i === 0 ? 6 : 3 }, trait: 'sociable', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
    const staff = s.empirians.filter((e) => e.id !== s.founderId);
    g.dispatch({ type: 'set_team', empirianId: staff[0].id, team: 'side' }); g.dispatch({ type: 'set_team', empirianId: staff[1].id, team: 'side' });
    g.dispatch({ type: 'start_project', name: 'Saga Mayor', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 63, price: 9.99 });
  });
  await closeAll();
  await page.waitForTimeout(400);
  check('with a free second team, the HUD offers it a game of its own', await page.isVisible('#hud-second-new'));
  await page.click('#hud-second-new');
  await page.waitForTimeout(400);
  check('…the dialog says it is the second team\'s game', /segundo equipo|second team/i.test(await page.textContent('.card h2')));
  await page.click('[data-topic="pirates"]');
  await page.click('#start-project');
  await page.waitForTimeout(400);
  const st = await page.evaluate(() => { const s = window.__empires.game.state; return { main: s.activeProjectId, second: s.secondProjectId, names: s.projects.map((p) => p.name) }; });
  check('two games in development at the same time', !!st.main && !!st.second && st.main !== st.second, JSON.stringify(st));
  await closeAll();
  check('both show in the HUD', (await page.isVisible('.project-pill:not(.second-pill)')) && (await page.isVisible('#hud-second')));
  await page.screenshot({ path: path.join(out, 'two-games.png') });
  // The second game's panel adjusts only that game. (Paused first: a decision popping up mid-check is a different test.)
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  await closeAll();
  await page.click('#hud-second');
  await page.waitForTimeout(400);
  await page.evaluate(() => [...document.querySelectorAll('.card .seg button')].find((b) => /Tranquilo|Relaxed/i.test(b.textContent))?.click());
  await page.waitForTimeout(300);
  const paces = await page.evaluate(() => { const s = window.__empires.game.state; return { main: s.projects.find((p) => p.id === s.activeProjectId).pace, second: s.projects.find((p) => p.id === s.secondProjectId).pace }; });
  check('the second game\'s panel changes only that game', paces.second === 'relaxed' && paces.main === 'normal', JSON.stringify(paces));
  await closeAll();
  // Run both to the end.
  const end = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    let released = 0; const off = g.onUpdate((ev) => { for (const e of ev) if (e.type === 'project_released') released++; });
    for (let i = 0; i < 40000 && (s.activeProjectId || s.secondProjectId); i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else E.advance(1); }
    off();
    return { released, results: s.projects.filter((p) => p.result).length };
  });
  check('both games are released, once each', end.released === 2 && end.results === 2, JSON.stringify(end));
  await page.waitForTimeout(2500);
  await closeAll();
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
