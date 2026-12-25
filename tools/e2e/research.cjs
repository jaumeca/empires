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
  const n = await page.$$eval('#research-card [data-tech]', (xs) => xs.length);
  check('the window lists the studio\'s possible tools', n >= 6, `${n}`);
  await page.screenshot({ path: path.join(out, 'research-window.png') });
  const m0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('[data-research="netcode"]');
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const s = window.__empires.game.state; return { r: s.research?.techId, money: s.company.money }; });
  check('starting it pays up front and the whole studio researches', r.r === 'netcode' && r.money < m0, JSON.stringify(r));
  await closeAll();
  check('a pill shows the research in progress', await page.isVisible('#hud-research-pill'));
  await page.click('#hud-research-pill');
  await page.waitForTimeout(400);
  check('…and opens the window with its progress', /%/.test(await page.textContent('#research-card')));
  await closeAll();
  const done = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    for (let i = 0; i < 40000 && s.research; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else E.advance(1); }
    return { lvl: s.company.tech?.netcode ?? 0, mem: s.story.memories.some((m) => m.kind === 'record' && /research/.test(m.fact)) };
  });
  check('it ends as a tool of the studio (full or half)', done.lvl === 1 || done.lvl === 0.5, JSON.stringify(done));
  await page.waitForTimeout(1500);
  await closeAll();
  await page.click('#hud-research');
  await page.waitForTimeout(400);
  check('the owned tool shows its level and upkeep', await page.isVisible('[data-tech="netcode"].owned'));
  await closeAll();
  // Next to a game: only the second team researches.
  await page.evaluate(() => {
    const g = window.__empires.game, s = g.state;
    const staff = s.empirians.filter((e) => e.id !== s.founderId);
    g.dispatch({ type: 'start_project', name: 'Rally', topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 63, price: 9.99 });
    g.dispatch({ type: 'set_team', empirianId: staff[0].id, team: 'side' });
  });
  await closeAll();
  await page.click('#hud-research');
  await page.waitForTimeout(400);
  check('next to a game, the window explains the second team does it', /segundo equipo|second team/i.test(await page.textContent('#research-card')));
  // D-151: the game in production has no online play — the network code goes unused and says what it costs.
  await page.openMore('[data-idle="netcode"]'); // UX (D-173): the whole tree is folded
  check('an unused tool is flagged with its extra cost', await page.isVisible('[data-idle="netcode"]') && /Sin uso|Unused/.test(await page.textContent('[data-idle="netcode"]')));
  check('…and the window sums up the unused tools', await page.isVisible('#research-idle'));
  await page.click('[data-research="test_suite"]');
  await page.waitForTimeout(400);
  await closeAll();
  const both = await page.evaluate(() => { const s = window.__empires.game.state; return { r: s.research?.techId, game: !!s.activeProjectId }; });
  check('research by the second team next to the game', both.r === 'test_suite' && both.game, JSON.stringify(both));
  check('the HUD shows the second team on research', await page.isVisible('#hud-side'));
  await page.screenshot({ path: path.join(out, 'research-side.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
