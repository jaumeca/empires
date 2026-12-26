/**
 * 0.36.0 e2e (D-102…D-107): the research tree by branches (needs, office,
 * specialty), the plan's new options (look and soundtrack, "too many hands"),
 * and a superproduction from the plan to its crossroads.
 * Usage: node tools/e2e/tree.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const { reveal } = require('./np.cjs');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-tree';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = npAware(await browser.newPage({ viewport: { width: 1440, height: 900 } }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let r = 0; r < 3; r++) { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } await page.waitForTimeout(450); if (!(await page.isVisible('.backdrop'))) break; } };
  await page.goto(`${base}/?fresh&debug&seed=360`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 2500000; E.ui.setSpeed(0);
    window.__empires.readyToMove(); g.dispatch({ type: 'expand_office' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 4; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Lia', 'Teo', 'Mar', 'Pau'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 3 }, trait: 'curious', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
  });
  await closeAll();
  await page.click('#hud-research');
  await page.waitForTimeout(400);
  // UX (D-173): the whole tree (what each tool needs and does) is in its «More» section.
  await page.openMore('#research-tree .tech-branch');
  // B7 (D-210): a window that does not fit turns pages — the branches seen on every page, as a player turning them.
  const seen = new Set();
  const pages = await page.evaluate(() => window.__empires.ui.pager?.pages ?? 1);
  await page.evaluate(() => window.__empires.ui.pager?.go(0));
  for (let p = 0; p < pages; p++) {
    if (p) { await page.click('.pg-bar .pg-next'); await page.waitForTimeout(100); }
    for (const b of await page.$$eval('#research-card .tech-branch', (xs) => xs.filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.dataset.branch))) seen.add(b);
  }
  const branches = [...seen];
  check('the research window shows the eight branches', branches.length === 8, branches.join(','));
  check('a tier-2 tool says what it needs first', /Necesita|Needs/.test(await page.textContent('#research-card [data-tech-info="lighting_engine"]')));
  check('no specialty yet', !(await page.isVisible('#research-specialty')));
  await page.screenshot({ path: path.join(out, 'tree.png') });
  await closeAll();
  // A graphics studio: the tools, then the specialty news.
  await page.evaluate(() => { const s = window.__empires.game.state; s.company.tech = { shader_lab: 1, lighting_engine: 1 }; });
  const sp = await page.evaluate(() => { const E = window.__empires, g = E.game; g.dispatch({ type: 'start_research', techId: 'shader_lab' }); const s = g.state; for (let i = 0; i < 40000 && s.research; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else E.advance(1); } return { sp: s.company.specialty, news: s.world.news.some((n) => n.kind === 'studio_specialty') }; });
  check('finishing research makes the studio known for graphics (Daily)', sp.sp === 'graphics' && sp.news, JSON.stringify(sp));
  await page.waitForTimeout(800);
  await closeAll();
  // The plan: look and soundtrack for a medium game; too many hands on a small one.
  await page.evaluate(() => { const s = window.__empires.game.state; s.company.tech.sound_studio = 1; window.__empires.ui.setSpeed(0); window.__empires.ui.showNewProject(); });
  await page.waitForTimeout(400);
  check('five people on a small game: "too many hands"', await page.isVisible('#np-crowded'));
  await page.click('.seg button:has-text("Mediano"), .seg button:has-text("Medium")');
  await page.waitForTimeout(300);
  check('a medium game offers a look and its own soundtrack', (await page.isVisible('#np-tech')) && (await page.isVisible('#np-soundtrack')));
  await page.evaluate(() => document.getElementById('np-tech')?.scrollIntoView());
  await page.screenshot({ path: path.join(out, 'plan-tech.png') });
  await closeAll();
  // Superproduction: tool, HQ and eight people.
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    s.company.tech.production_tools = 1; s.company.tech.superproduction = 1;
    s.day = Math.max(s.day, 4 * 365); if (!s.progress.seen.includes('superproduction')) s.progress.seen.push('superproduction'); // B5 (D-208): presented in year 5
    window.__empires.readyToMove(); g.dispatch({ type: 'expand_office' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 4; i < 8; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Ona', 'Biel', 'Nil', 'Ada'][i - 4], appearance: { skin: i % 7, hairStyle: i % 7, hairColor: i, top: i % 4, topColor: i, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 3 }, trait: 'curious', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
    E.ui.setSpeed(0); E.ui.showNewProject();
  });
  await page.waitForTimeout(400);
  const office = await page.evaluate(() => ({ size: window.__empires.game.state.office.size, n: window.__empires.game.state.empirians.length }));
  check('headquarters and eight people', office.size === 'hq' && office.n >= 8, JSON.stringify(office));
  // B5 (D-208): the superproduction is the top rung of the size ladder.
  check('the size ladder offers a superproduction', await page.evaluate(() => !!document.querySelector('#np-sizes [data-size="super"]')));
  await reveal(page, '#np-sizes');
  await page.click('#np-sizes [data-size="super"]');
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => ({ budget: Number(document.getElementById('np-budget').dataset.value), max: Number(document.getElementById('np-budget').dataset.max), days: Number(document.getElementById('np-days').dataset.max), bar: document.getElementById('np-super-bar')?.textContent ?? '' }));
  check('…with a real budget, up to a year and the expectation shown', r.budget >= 150000 && r.max > 150000 && r.days === 365 && /\d/.test(r.bar), JSON.stringify(r));
  await reveal(page, '#np-super');
  await page.screenshot({ path: path.join(out, 'plan-super.png') });
  await page.click('#start-project');
  await page.waitForTimeout(500);
  const started = await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects.find((q) => q.id === s.activeProjectId); return p && { super: p.big?.super, news: s.world.news.some((n) => n.kind === 'super_announced') }; });
  check('it starts and the Daily announces it', !!started && started.super && started.news, JSON.stringify(started));
  await closeAll();
  const cross = await page.evaluate(() => { const E = window.__empires, s = E.game.state; for (let i = 0; i < 6000 && !(s.pendingDecision?.kind === 'super_crossroads'); i++) { const d = s.pendingDecision; if (d) E.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else E.advance(1); } return s.pendingDecision?.kind; });
  const shown = await page.waitForSelector('.decision', { timeout: 8000 }).then(() => true, () => false);
  check('halfway, the crossroads asks how to take the final stretch', cross === 'super_crossroads' && shown, String(cross));
  await page.screenshot({ path: path.join(out, 'crossroads.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
