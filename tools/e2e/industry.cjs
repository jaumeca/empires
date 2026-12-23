/**
 * Industry e2e (0.24.0, D-074..D-076): rival studios in the Empires Daily (style,
 * prestige, latest game); a game that earns an award shows it in "Your games",
 * unlocks the statuette for the office; anniversaries and dreams in the bio;
 * the light of the day changes (and freezes when paused).
 * Usage: node tools/e2e/industry.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-industry';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } };
  // Windows queued by the UI (results, recap, news) open a moment after the last one closes: wait until none has appeared for a while.
  const quiet = async () => { await page.evaluate(() => { const u = window.__empires.ui; if (Array.isArray(u.queuedResults)) u.queuedResults.length = 0; }); for (let k = 0, calm = 0; k < 30 && calm < 6; k++) { if (await page.isVisible('.backdrop')) { calm = 0; await closeAll(); } else calm++; await page.waitForTimeout(400); } };
  await page.goto(`${base}/?fresh&debug&seed=44`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  // A great game, then the world runs until the first Empires Awards (day 350).
  const r = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 90000;
    const answer = () => { const d = g.state.pendingDecision; if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); return true; } return false; };
    g.dispatch({ type: 'start_project', name: 'Estrella', topicId: 'cat-puzzle', size: 'small', focus: 0.5, budget: 500, days: 35, price: 9.99 });
    for (let i = 0; i < 30000 && g.state.activeProjectId; i++) if (!answer()) E.advance(1);
    const p = s.projects[0]; p.result.averageScore = 9.6; p.result.releasedDay = 300;
    for (let i = 0; i < 8 * 400 && !(s.world.awardsYear >= 1); i++) if (!answer()) E.advance(1);
    return { year: s.world.awardsYear, awards: s.company.awards, rivals: Object.keys(s.world.rivals ?? {}).length };
  });
  check('the world ran to the first Empires Awards, with rival studios that released games', r.year === 1 && r.rivals >= 3, JSON.stringify({ year: r.year, rivals: r.rivals }));
  check('our 9.6 game won (on merit)', (r.awards ?? []).length >= 1, JSON.stringify(r.awards));
  await page.waitForTimeout(800);
  for (let k = 0; k < 3; k++) { await closeAll(); await page.waitForTimeout(400); }
  // Windows waiting in the queue (results, news…) can replace the Daily: reopen it until it is the one shown.
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  for (let k = 0; k < 6 && !(await page.isVisible('#daily-industry')); k++) { await closeAll(); await page.evaluate(() => window.__empires.ui.showDaily()); await page.waitForTimeout(500); }
  const ind = await page.evaluate(() => ({ rivals: document.querySelectorAll('#daily-industry .rival').length, awards: document.getElementById('daily-awards')?.textContent ?? '', stars: [...document.querySelectorAll('#daily-industry .stars')].map((e) => e.textContent), text: document.getElementById('daily-industry')?.textContent ?? '' }));
  check('the Daily shows the industry: four studios with their style and prestige', ind.rivals === 4 && ind.stars.every((x) => /★/.test(x)), JSON.stringify(ind.stars));
  check('…their latest games have titles (no raw keys)', !/rgame\.|rival\./.test(ind.text) && /«|“/.test(ind.text));
  check('…and our awards', /\d/.test(ind.awards), ind.awards);
  const headlines = await page.evaluate(() => [...document.querySelectorAll('.news h3')].map((e) => e.textContent).join(' | '));
  check('the award made the headlines', /Empires Awards/.test(headlines) && !/award\.|news\./.test(headlines));
  await page.screenshot({ path: path.join(out, 'daily-industry.png') });
  await quiet();
  await page.click('#hud-products');
  await page.waitForTimeout(400);
  const chip = await page.evaluate(() => [...document.querySelectorAll('[data-award]')].map((e) => e.textContent));
  check('"Your games" shows the award on the game', chip.length >= 1 && !/award\./.test(chip[0]), JSON.stringify(chip));
  await closeAll();
  // Achievements are checked daily: one more day, and the statuette is ours to place.
  await page.evaluate(() => { const E = window.__empires; for (let i = 0; i < 8; i++) { const d = E.game.state.pendingDecision; if (d) E.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else E.advance(1); } });
  const placed = await page.evaluate(() => { const g = window.__empires.game, s = g.state; for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: 'award_statue', x, z, rot }).ok) return true; return false; });
  check('the statuette can be placed in the office', placed);
  // The founder's card: the studio's first anniversary is in the story by now; the bio tells the career.
  await page.evaluate(() => { const E = window.__empires, s = E.game.state; for (let i = 0; i < 8 * 30 && s.day < 368; i++) { const d = s.pendingDecision; if (d) E.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else E.advance(1); } });
  const bio = await page.evaluate(() => { const s = window.__empires.game.state; return { anniv: s.story.memories.some((m) => m.kind === 'anniversary'), day: s.day }; });
  check('the studio\'s first anniversary was remembered', bio.anniv, JSON.stringify(bio));
  // Light of the day: changes as hours pass, frozen while paused.
  const light = async () => page.evaluate(() => window.__empires.scene.sun.color.getHexString());
  await page.evaluate(() => { const E = window.__empires; const s = E.game.state; while (s.tick % 8 !== 0) E.advance(1); });
  await page.evaluate(() => window.__empires.ui.setSpeed(1));
  await page.waitForTimeout(2500);
  const morning = await light();
  await page.evaluate(() => { const E = window.__empires; for (let i = 0; i < 6; i++) E.advance(1); });
  await page.waitForTimeout(4000);
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  const late = await light();
  await page.waitForTimeout(1500);
  const lateStill = await light();
  check('the light of the day changes through the working day', morning !== late, `${morning} → ${late}`);
  check('…and freezes while paused', late === lateStill);
  await page.screenshot({ path: path.join(out, 'late-afternoon.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
