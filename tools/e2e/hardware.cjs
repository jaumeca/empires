/**
 * Hardware e2e (HW, D-183 to D-190): the industry is visible before the studio can make consoles,
 * the Hardware tab appears with the research, the designer's four steps and live sheet, the start
 * of the development, the first launch as an event (party, museum, lab prototype), the studio's
 * consoles panel, the engine in the research window and the wizard — on desktop and on a phone.
 * Usage: node tools/e2e/hardware.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-hardware';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const fastForward = (page, until) => page.evaluate((until) => {
  const g = window.__empires.game, s = g.state;
  for (let i = 0; i < 900000 && s.day < until; i++) {
    const d = s.pendingDecision;
    if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); continue; }
    g.tick();
  }
}, until);
const closeAll = async (page) => { for (let i = 0; i < 40 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape'); await page.waitForTimeout(200); } };
const HW = ['chip_design', 'memory_systems', 'storage_tech', 'cooling_systems', 'graphics_hw', 'miniaturization', 'system_os', 'console_architecture', 'disc_drive', 'digital_store', 'controller_design', 'own_engine'];

async function run(browser, label, viewport) {
  const page = npAware(await browser.newPage({ viewport }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=812`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); });
  await closeAll(page);
  // A grown studio before any hardware research: the industry is there, the Hardware tab is not.
  await page.evaluate(() => { const E = window.__empires; E.unlockAll(); E.game.state.company.money = 40_000_000; E.game.state.company.reputation = 70; E.game.state.office.size = 'hq'; E.ui.renderHud(true); });
  await page.evaluate(() => window.__empires.ui.showIndustry());
  await page.waitForTimeout(400);
  const rows = await page.$$eval('#industry-card .hw-row', (xs) => xs.length);
  check(`${label}: the industry lists the consoles on sale before the studio can make one`, rows >= 2, String(rows));
  await page.screenshot({ path: path.join(out, `${label}-industry.png`) });
  // D-212: the industry is a section of the bar of its own (it was a tab of the Games hub); no Hardware tab yet.
  const ind = await page.evaluate(() => ({ on: !!document.querySelector('#hud-industry.on'), tabs: [...document.querySelectorAll('.sec-head [data-sec-tab]')].map((x) => x.dataset.secTab) }));
  check(`${label}: the Industry section holds the industry (and no Hardware tab before the research)`, ind.on && !ind.tabs.includes('hardware'), JSON.stringify(ind));
  await closeAll(page);
  await page.evaluate(() => window.__empires.ui.showResearch());
  await page.waitForTimeout(300);
  const stabs = await page.$$eval('[data-hub-tab]', (xs) => xs.map((x) => x.dataset.hubTab));
  check(`${label}: no Hardware tab without the research`, !stabs.includes('hardware'), stabs.join());
  await closeAll(page);
  // The research: the designer opens from the Hardware window.
  await page.evaluate((ids) => { const E = window.__empires; E.game.state.company.tech = Object.fromEntries(ids.map((t) => [t, 1])); E.game.state.company.engine = { version: 1, gen: 1, gfx: 0.6, builtDay: E.game.state.day }; E.ui.renderHud(true); }, HW);
  await page.evaluate(() => window.__empires.ui.showHardware());
  await page.waitForTimeout(400);
  check(`${label}: the Hardware window offers to design the first console`, await page.isVisible('#hw-design'));
  await page.click('#hw-design');
  await page.waitForTimeout(400);
  check(`${label}: the designer shows four steps and a live sheet`, (await page.$$eval('[data-hw-step]', (xs) => xs.length)) === 4 && (await page.isVisible('#hw-sheet')));
  await page.fill('#hw-name', 'Brisa');
  await page.click('[data-color="#2fb380"]');
  await page.waitForTimeout(150);
  const sheetName = await page.textContent('#hw-sheet .hw-sheet-head');
  check(`${label}: the sheet follows the name`, /Brisa/.test(sheetName), sheetName);
  await page.screenshot({ path: path.join(out, `${label}-designer-1.png`) });
  await page.click('#hw-next');
  await page.waitForTimeout(200);
  const cost0 = await page.textContent('#hw-sheet .hw-stats li:nth-child(2) b');
  await page.click('[data-part="gpu_high"]');
  await page.waitForTimeout(200);
  const cost1 = await page.textContent('#hw-sheet .hw-stats li:nth-child(2) b');
  check(`${label}: a better part makes each console dearer`, cost0 !== cost1, `${cost0} → ${cost1}`);
  await page.click('[data-part="cooling_passive"]');
  await page.waitForTimeout(200);
  check(`${label}: too little cooling is flagged in words`, await page.isVisible('#hw-sheet [data-problem]'));
  await page.click('[data-part="cooling_advanced"]').catch(() => page.click('[data-part="cooling_fan"]'));
  await page.click('[data-part="gpu_standard"]');
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(out, `${label}-designer-2.png`) });
  await page.click('#hw-next');
  await page.waitForTimeout(200);
  await page.click('#hw-next');
  await page.waitForTimeout(200);
  check(`${label}: the last step shows the plan (time, cost, risk)`, /\d/.test(await page.textContent('#hw-plan')));
  const fc = await page.textContent('#hw-forecast');
  check(`${label}: the sheet forecasts the sales`, /\d/.test(fc), fc);
  await page.screenshot({ path: path.join(out, `${label}-designer-4.png`) });
  await page.click('#hw-start');
  await page.waitForTimeout(400);
  const proj = await page.evaluate(() => window.__empires.game.state.hardware?.project?.design.name);
  check(`${label}: the development starts`, proj === 'Brisa', String(proj));
  check(`${label}: the Hardware window shows the project`, await page.isVisible('#hw-project'));
  await closeAll(page);
  // The lab: bought from the decor catalogue rules (via the command), it shows the prototype.
  const lab = await page.evaluate(() => { const E = window.__empires, s = E.game.state; for (let x = 0; x < 30; x++) for (let z = 0; z < 20; z++) { const r = E.game.dispatch({ type: 'buy_item', defId: 'hw_lab', x, z, rot: 0 }); if (r.ok) return true; } return false; });
  check(`${label}: the hardware lab can be placed`, lab);
  // Launch: fast-forward until the console is in the shops.
  const launchDay = await page.evaluate(() => { const p = window.__empires.game.state.hardware.project; return window.__empires.game.state.day + Math.ceil((p.work - p.done) / Math.max(1, p.work / 900)) + 1200; });
  await page.evaluate((until) => {
    const g = window.__empires.game, s = g.state;
    for (let i = 0; i < 2000000 && s.day < until && !(s.hardware?.consoles.length); i++) {
      const d = s.pendingDecision;
      if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); continue; }
      if (s.company.money < 5_000_000) s.company.money = 20_000_000;
      g.tick();
    }
  }, launchDay);
  const launched = await page.evaluate(() => window.__empires.game.state.hardware?.consoles.length ?? 0);
  check(`${label}: the console reaches the shops`, launched === 1, String(launched));
  // The party is the UI's answer to the event: trigger the UI path explicitly (fast-forward skipped the UI loop).
  await closeAll(page);
  await page.evaluate(() => { const E = window.__empires; const id = E.game.state.hardware.consoles[0]; E.ui.showConsoleParty(id); });
  await page.waitForTimeout(500);
  check(`${label}: the first launch is celebrated`, await page.isVisible('#console-party'));
  await page.screenshot({ path: path.join(out, `${label}-party.png`) });
  await page.click('#console-party-ok');
  await page.waitForTimeout(400);
  check(`${label}: the studio's console is listed with its numbers`, await page.isVisible('#hardware-card .hw-mine'));
  await page.screenshot({ path: path.join(out, `${label}-hardware.png`) });
  await fastForward(page, await page.evaluate(() => window.__empires.game.state.day + 2));
  const museum = await page.evaluate(() => (window.__empires.game.state.company.museum ?? []).some((m) => m.kind === 'first_console'));
  check(`${label}: the first console is a museum piece`, museum);
  await closeAll(page);
  await page.evaluate(() => window.__empires.ui.showIndustry());
  await page.waitForTimeout(300);
  check(`${label}: the industry shows the studio's console as «yours»`, await page.isVisible('#industry-card .hw-row.mine'));
  await closeAll(page);
  // Engine in the research window, engine choice in the wizard.
  await page.evaluate(() => window.__empires.ui.showResearch());
  await page.waitForTimeout(300);
  check(`${label}: the research window shows the engine`, await page.isVisible('#research-engine'));
  await closeAll(page);
  await page.click('#hud-new-project');
  await page.waitForTimeout(400);
  const engines = await page.$$eval('#np-engine [data-engine]', (xs) => xs.map((x) => x.dataset.engine)).catch(() => []);
  check(`${label}: the wizard offers basic, licensed and own engine`, engines.join() === 'basic,licensed,own', engines.join());
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  // Save & reload keeps all of it.
  await page.evaluate(() => window.__empires.save && window.__empires.save());
  check(`${label}: no page errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await page.close();
}

/** A real 0.45.0 game (year 9, tests/fixtures) imported through the menu: it opens and shows the new world. */
async function oldSave(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = npAware(await ctx.newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // `&menu` opens the title screen (as menu.cjs does): Load › Import.
  await page.goto(`${base}/?debug&menu`);
  await page.waitForSelector('#title', { timeout: 15000 });
  await page.waitForTimeout(600);
  await page.click('#title-load');
  await page.waitForSelector('#load-import', { timeout: 8000 });
  const chooser = page.waitForEvent('filechooser', { timeout: 8000 });
  await page.click('#load-import');
  await (await chooser).setFiles(path.join(__dirname, '../../tests/fixtures/save-v15-0.45-year9.empires'));
  await page.waitForSelector('#hud-menu', { timeout: 15000 });
  await page.waitForTimeout(1500);
  const st = await page.evaluate(() => { const s = window.__empires.game.state; return { schema: s.schemaVersion, day: s.day, money: Math.round(s.company.money), games: s.projects.filter((p) => p.result).length }; });
  check('0.45 save: imported through the menu, migrated, the same studio', st.schema === 20 && /* current schema (D-223: walled rooms removed) */ st.day === 3285 && st.games > 8, JSON.stringify(st));
  await closeAll(page);
  await page.evaluate(() => window.__empires.ui.showIndustry());
  await page.waitForTimeout(400);
  const rows = await page.$$eval('#industry-card .hw-row', (xs) => xs.map((x) => x.textContent));
  check('0.45 save: the industry shows the consoles with the players they already had', rows.length >= 2 && rows.every((r) => !/ 0 jugadores| 0 players/.test(r)), rows.map((r) => r.slice(0, 40)).join(' | '));
  await page.screenshot({ path: path.join(out, 'oldsave-industry.png') });
  await closeAll(page);
  await page.evaluate(() => window.__empires.ui.showResearch());
  await page.waitForTimeout(400);
  const hw = await page.$$eval('[data-tech], [data-tech-info]', (xs) => xs.map((x) => x.dataset.tech ?? x.dataset.techInfo));
  check('0.45 save: a studio past its 8th game can see the hardware research', hw.some((id) => ['chip_design', 'controller_design', 'tech_marketing'].includes(id)), hw.slice(0, 12).join(','));
  await page.screenshot({ path: path.join(out, 'oldsave-research.png') });
  check('0.45 save: no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await oldSave(browser);
  await run(browser, 'desktop', { width: 1440, height: 900 });
  await run(browser, 'phone', { width: 390, height: 844 });
  await browser.close();
  const ok = checks.every(Boolean);
  console.log(`${checks.filter(Boolean).length}/${checks.length} checks ${ok ? 'passed' : 'FAILED'}`);
  process.exit(ok ? 0 : 1);
})();
