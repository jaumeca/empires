/**
 * Big productions, HQ and facilities e2e (0.26.0, D-080..D-082): the big
 * production only appears once unlocked; its plan (visuals, QA, campaign) and
 * its requirements; the HQ expansion; facilities only from the second office.
 * Usage: node tools/e2e/bigproduction.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { decorCat, roomClear } = require('./lib/decor.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-big';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = npAware(await browser.newPage({ viewport: { width: 1440, height: 900 } }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } };
  await page.goto(`${base}/?fresh&debug&seed=52`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  // A studio without the milestone: no big production, no facilities in the starting room.
  await page.evaluate(() => { const E = window.__empires, g = E.game, s = g.state; g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.progress.seen = s.progress.seen.filter((x) => x !== 'bigproduction'); s.company.money = 400000; E.ui.setSpeed(0); E.ui.showNewProject(); });
  await page.waitForTimeout(400);
  check('no big production before the milestone', !(await page.isVisible('.seg button:has-text("Gran producción")')));
  await closeAll();
  await page.keyboard.press('d'); await page.waitForTimeout(400);
  check('no facilities tab in the starting room', !(await page.isVisible('[data-cat="facility"]')));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  // Milestone: a good medium game and a team of three.
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    window.__empires.readyToMove(); g.dispatch({ type: 'expand_office' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 2; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Lia', 'Teo'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 4, design: 4, creativity: 5, management: 3 }, trait: 'curious', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
    s.projects.push({ id: 'P-m', name: 'Medio', topicId: 'kart', size: 'medium', phase: 'released', features: [], result: { averageScore: 7.4, releasedDay: 1, weeklySales: [10], reviews: [], totalUnits: 10, revenue: 100, price: 14.99, explanation: [] } });
    for (let i = 0; i < 8; i++) E.advance(1);
  });
  await page.waitForTimeout(800);
  for (let k = 0; k < 3; k++) { await closeAll(); await page.waitForTimeout(300); }
  const seen = await page.evaluate(() => window.__empires.game.state.progress.seen.includes('bigproduction'));
  check('the milestone unlocks big productions (announced like every unlock)', seen);
  await page.keyboard.press('d'); await page.waitForTimeout(400);
  check('facilities appear with the second office', await page.isVisible('[data-cat="facility"]'));
  await decorCat(page, 'facility'); await page.waitForTimeout(300);
  const fac = await page.evaluate(() => [...document.querySelectorAll('[data-item]')].map((e) => e.dataset.item));
  check('…test lab, training room, sound booth, museum', ['test_lab', 'training_room', 'sound_booth', 'studio_museum'].every((x) => fac.includes(x)), fac.join(','));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__empires.ui.setSpeed(0); window.__empires.ui.showNewProject(); });
  await page.waitForTimeout(400);
  await page.click('.seg button:has-text("Gran producción")');
  await page.waitForTimeout(300);
  const ranges = await page.evaluate(() => ({ big: document.getElementById('np-big')?.style.display !== 'none', budget: Number(document.getElementById('np-budget').dataset.value), budgetMax: Number(document.getElementById('np-budget').dataset.max), daysMax: Number(document.getElementById('np-days').dataset.max) }));
  check('choosing it shows its plan, a real budget and more time', ranges.big && ranges.budget >= 15000 && ranges.budgetMax > 8000 && ranges.daysMax > 120, JSON.stringify(ranges));
  await page.click('#np-big .seg button:has-text("Muy cuidada")');
  await page.check('#np-big-qa');
  await page.click('#np-big-push .seg button:has-text("Gran campaña")');
  await page.waitForTimeout(200);
  check('a big campaign raises what players expect (shown)', /7,9/.test(await page.textContent('#np-big-bar')));
  await page.evaluate(() => document.getElementById('np-big')?.scrollIntoView());
  await page.screenshot({ path: path.join(out, 'big-plan.png') });
  const before = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('#start-project');
  await page.waitForTimeout(400);
  const started = await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects.find((q) => q.id === s.activeProjectId); return p && { size: p.size, big: p.big, profile: p.profile, money: s.company.money }; });
  check('the big production starts with its plan, paid up front', !!started && started.size === 'large' && started.profile === 'blockbuster' && started.big.visuals === 'high' && started.big.qa && started.big.campaign === 2 && before - started.money >= 41000, JSON.stringify(started));
  // HQ
  const hq = await page.evaluate(() => { const g = window.__empires.game; window.__empires.readyToMove(); const r = g.dispatch({ type: 'expand_office' }); return { ok: r.ok, size: g.state.office.size, w: g.state.office.w }; });
  check('the headquarters: the third office', hq.ok && hq.size === 'hq' && hq.w === 23, JSON.stringify(hq));
  await closeAll();
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, 'hq.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
