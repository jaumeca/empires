/**
 * Research & own technology e2e (0.30.0, D-091): the window from the HUD, a
 * research by the whole studio (pill, progress, cancel), its result as a tool
 * of the studio; then research by the second team next to a game.
 * Usage: node tools/e2e/research.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-research';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let r = 0; r < 3; r++) { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } await page.waitForTimeout(450); if (!(await page.isVisible('.backdrop'))) break; } };
  await page.goto(`${base}/?fresh&debug&seed=163`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 150000; E.ui.setSpeed(0);
    window.__empires.readyToMove(); g.dispatch({ type: 'expand_office' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 3; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Lia', 'Teo', 'Mar'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 3 }, trait: 'curious', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
  });
  await closeAll();
  await page.waitForTimeout(300);
  check('the HUD has a research button once revealed', await page.isVisible('#hud-research'));
  await page.click('#hud-research');
  await page.waitForTimeout(400);
  // D-230: a map — a column per branch, its tools by tier; tapping a box shows its detail and button.
  const map = await page.evaluate(() => ({ cols: document.querySelectorAll('#research-map .tech-col').length, nodes: document.querySelectorAll('#research-map [data-tech]').length, ready: document.querySelectorAll('#research-map .tech-node.ready').length, locked: document.querySelectorAll('#research-map .tech-node.locked').length, lab: document.getElementById('research-lab')?.textContent ?? '' }));
  check('the window is a map of branches and tools, some ready and some locked', map.cols >= 8 && map.nodes >= 16 && map.ready >= 3 && map.locked >= 3, JSON.stringify(map));
  check('it says the lab researches on its own: money, not the team\'s time', /laboratorio|lab/i.test(map.lab) && /dinero|money/i.test(map.lab), map.lab);
  await page.click('#research-map [data-tech="netcode"]');
  await page.waitForTimeout(200);
  check('tapping a box shows what it does and its button', (await page.isVisible('#tech-detail[data-tech-info="netcode"]')) && (await page.isVisible('[data-research="netcode"]')));
  await page.click('#research-map [data-tech="lighting_engine"]');
  await page.waitForTimeout(200);
  check('a locked tool says what it needs first, with no button', /Necesita|Needs/.test(await page.textContent('#tech-detail')) && !(await page.isVisible('[data-research="lighting_engine"]')));
  await page.screenshot({ path: path.join(out, 'research-window.png') });
  // G3 (D-234): a screen of its own — the office (3D) and the bars are gone, the screen is the map's; «Back to the
  // office» leads out and the office comes back, drawn again.
  const scr = await page.evaluate(() => { const c = document.querySelector('#research-card').getBoundingClientRect(); return { canvas: getComputedStyle(document.querySelector('canvas')).visibility, hud: getComputedStyle(document.querySelector('.hud')).visibility, w: c.width / innerWidth, h: c.height / innerHeight }; });
  check('research takes the whole screen: no office behind, no bars', scr.canvas === 'hidden' && scr.hud === 'hidden' && scr.w > 0.99 && scr.h > 0.99, JSON.stringify(scr));
  check('…with a clear way back to the office', await page.isVisible('#research-back') && /oficina|office/i.test(await page.textContent('#research-back')));
  await page.click('#research-back');
  await page.waitForTimeout(400);
  const back = await page.evaluate(() => ({ open: !!document.querySelector('#research-card'), canvas: getComputedStyle(document.querySelector('canvas')).visibility, hud: getComputedStyle(document.querySelector('.hud')).visibility }));
  check('«Back to the office» shows the office and the bars again', !back.open && back.canvas === 'visible' && back.hud === 'visible', JSON.stringify(back));
  // A game first: research starts next to it with nobody on a second team, and the whole team stays on the game.
  await closeAll();
  await page.evaluate(() => window.__empires.game.dispatch({ type: 'start_project', name: 'Rally', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 63, price: 9.99 }));
  await closeAll();
  await page.click('#hud-research');
  await page.waitForTimeout(400);
  await page.click('#research-map [data-tech="netcode"]');
  const m0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('[data-research="netcode"]');
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const s = window.__empires.game.state; return { r: s.research?.techId, money: s.company.money, game: !!s.activeProjectId, side: s.empirians.filter((e) => e.team === 'side').length }; });
  check('it starts next to the game, paid up front, with nobody taken off the game', r.r === 'netcode' && r.money < m0 && r.game && r.side === 0, JSON.stringify(r));
  check('the map shows it in the lab, with the days left', await page.isVisible('#research-map .tech-node.now[data-tech="netcode"]') && /\d+ d/.test(await page.textContent('#research-map .tech-node.now')));
  check('…and the window says how long is left', /faltan \d+ días|\d+ days to go/.test(await page.textContent('#research-now')));
  await closeAll();
  check('the bottom bar is not taken by research', !(await page.isVisible('#hud-research-pill')));
  const done = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    const d0 = s.day, w0 = s.projects[0].workDone.design + s.projects[0].workDone.tech;
    for (let i = 0; i < 40000 && s.research; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else E.advance(1); }
    return { lvl: s.company.tech?.netcode ?? 0, days: s.day - d0, gameWork: s.projects[0].workDone.design + s.projects[0].workDone.tech - w0 };
  });
  check('the lab finishes it in days while the game moves on (full or half tool)', (done.lvl === 1 || done.lvl === 0.5) && done.days > 3 && done.days < 40 && done.gameWork > 0, JSON.stringify(done));
  await page.waitForTimeout(1500);
  await closeAll();
  await page.click('#hud-research');
  await page.waitForTimeout(400);
  check('the owned tool shows on the map', await page.isVisible('#research-map [data-tech="netcode"].owned'));
  // D-151: no game uses online play — the network code goes unused and says what it costs.
  await page.evaluate(() => { const s = window.__empires.game.state; s.company.tech = { ...s.company.tech, netcode: 1 }; for (let i = 0; i < 3; i++) s.projects.push({ ...s.projects[0], id: `P-x${i}`, features: [], phase: 'released', result: { ...(s.projects[0].result ?? {}), releasedDay: s.day, averageScore: 6 } }); window.__empires.ui.showResearch('netcode'); });
  await page.waitForTimeout(300);
  check('an unused tool is flagged with its extra cost', await page.isVisible('[data-idle="netcode"]') && /Sin uso|Unused/.test(await page.textContent('[data-idle="netcode"]')));
  check('…and the window sums up the unused tools', await page.isVisible('#research-idle'));
  await page.screenshot({ path: path.join(out, 'research-side.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
