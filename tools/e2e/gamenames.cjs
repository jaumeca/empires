/**
 * AJ3 (D-216): game names. On desktop and on a phone:
 * - the plan offers 5 different name ideas for the topic, «Other ideas» gives 5 more, and the name can be written freely;
 * - a name already used in this studio (picked from the ideas or written by hand) is never suggested again — also
 *   after saving and reloading the game;
 * - a sequel proposes the name with a Roman numeral (X → X II → X III), filled in and editable.
 * Usage: node tools/e2e/gamenames.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-gamenames';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(browser, label, ctxOpts) {
  const page = npAware(await (await browser.newContext(ctxOpts)).newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let i = 0; i < 8 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape'); await page.waitForTimeout(250); } };
  const ideas = () => page.evaluate(() => [...document.querySelectorAll('[data-name-idea]')].map((b) => b.dataset.nameIdea));
  const nameVal = () => page.evaluate(() => document.querySelector('#np-name')?.value);
  const used = () => page.evaluate(() => window.__empires.game.state.projects.map((p) => p.name));
  // Finish the game in progress (any pending choices: the safe option), with a given score.
  const finish = (score) => page.evaluate((score) => {
    const E = window.__empires, g = E.game;
    const id = g.state.activeProjectId;
    for (let i = 0; i < 40000 && g.state.activeProjectId; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else E.advance(1); }
    const p = g.state.projects.find((q) => q.id === id); if (p?.result) p.result.averageScore = score;
    return p?.name;
  }, score);
  const openPlan = async () => { await closeAll(); await page.evaluate(() => { window.__empires.ui.setSpeed(0); window.__empires.ui.showNewProject(); }); await page.waitForTimeout(400); };

  await page.goto(`${base}/?fresh&debug&seed=21`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.game.state.company.money = 90000; });

  // 1) The first game: 5 ideas for the chosen topic, picking one fills the name.
  await openPlan();
  await page.click('[data-topic="pirates"]');
  await page.waitForTimeout(150);
  await page.click('#np-name');
  const first = await ideas();
  check(`${label}: the plan offers 5 different name ideas`, first.length === 5 && new Set(first).size === 5, JSON.stringify(first));
  check(`${label}: the name starts as one of the ideas`, first.includes(await nameVal()), String(await nameVal()));
  await page.click(`[data-name-idea="${first[2]}"]`);
  await page.waitForTimeout(150);
  check(`${label}: tapping an idea puts it in the name`, (await nameVal()) === first[2] && (await page.evaluate((n) => document.querySelector(`[data-name-idea="${n}"]`)?.classList.contains('on'), first[2])));
  await page.click('#np-name-more');
  await page.waitForTimeout(150);
  const more = await ideas();
  check(`${label}: «Other ideas» gives 5 others, none of the ones just shown`, more.length === 5 && new Set(more).size === 5 && more.every((n) => !first.includes(n)), JSON.stringify(more));
  check(`${label}: changing the ideas does not change a name already chosen`, (await nameVal()) === first[2]);
  await page.screenshot({ path: path.join(out, `${label}-ideas.png`) });
  const picked = first[2];
  await page.click('#start-project');
  await page.waitForTimeout(400);
  check(`${label}: the game starts with the idea picked`, (await finish(8.4)) === picked, picked);

  // 2) The second game: written by hand.
  await openPlan();
  await page.click('[data-topic="pirates"]');
  await page.fill('#np-name', 'Mi Barquito Propio');
  await page.waitForTimeout(100);
  await page.click('[data-topic="robots"]'); // another topic: a name written by hand stays
  await page.waitForTimeout(150);
  await page.click('#np-name');
  check(`${label}: a name written by hand stays when the topic changes`, (await nameVal()) === 'Mi Barquito Propio');
  await page.click('#start-project');
  await page.waitForTimeout(400);
  check(`${label}: the game starts with the name written by hand`, (await finish(6.0)) === 'Mi Barquito Propio');

  // 3) The ideas never offer a name used before (back on the pirates, every «Other ideas» draw).
  await openPlan();
  await page.click('[data-topic="pirates"]');
  await page.click('#np-name');
  const all = new Set();
  for (let k = 0; k < 6; k++) { (await ideas()).forEach((n) => all.add(n)); await page.click('#np-name-more'); await page.waitForTimeout(80); }
  const names = await used();
  check(`${label}: no used name comes back in the ideas (6 draws, ${all.size} ideas)`, names.every((n) => !all.has(n)) && all.size >= 15, JSON.stringify({ names, all: all.size }));
  check(`${label}: and the first idea of the plan is not a used name either`, !names.includes(await nameVal()), String(await nameVal()));

  // 4) A sequel: «X II», filled in and editable; then «X III» from the sequel.
  await page.click('#np-kind-sequel');
  await page.waitForTimeout(200);
  await page.click(`[data-sequel]`);
  await page.waitForTimeout(200);
  await page.click('#np-name');
  check(`${label}: the sequel proposes «${picked} II»`, (await nameVal()) === `${picked} II`, String(await nameVal()));
  const editable = await page.evaluate(() => { const i = document.querySelector('#np-name'); return !!i && !i.readOnly && !i.disabled; });
  check(`${label}: the proposed name can be edited`, editable);
  await page.click('#start-project');
  await page.waitForTimeout(400);
  check(`${label}: the sequel starts as «${picked} II»`, (await finish(8.0)) === `${picked} II`);
  await openPlan();
  await page.click('#np-kind-sequel');
  await page.waitForTimeout(200);
  const offers = await page.evaluate(() => [...document.querySelectorAll('[data-sequel]')].map((b) => ({ id: b.dataset.sequel, t: b.textContent })));
  const second = offers.find((o) => o.t.includes(`${picked} II`)) ?? offers[0];
  await page.click(`[data-sequel="${second.id}"]`);
  await page.waitForTimeout(200);
  await page.click('#np-name');
  check(`${label}: the next one proposes «${picked} III»`, (await nameVal()) === `${picked} III`, JSON.stringify({ name: await nameVal(), offers }));
  await page.screenshot({ path: path.join(out, `${label}-sequel.png`) });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // 5) Saved and reloaded: the names used are remembered.
  await closeAll();
  await page.evaluate(() => window.__empires.saveNow());
  await page.goto(`${base}/?debug`);
  await page.waitForTimeout(1500);
  if (await page.isVisible('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(1200); }
  await openPlan();
  await page.click('#np-kind-new').catch(() => {});
  await page.click('[data-topic="pirates"]');
  await page.click('#np-name');
  const after = new Set();
  for (let k = 0; k < 6; k++) { (await ideas()).forEach((n) => after.add(n)); await page.click('#np-name-more'); await page.waitForTimeout(80); }
  const names2 = await used();
  check(`${label}: after saving and reloading, used names are still never suggested`, names2.length === names.length + 1 && names2.every((n) => !after.has(n)), JSON.stringify(names2));
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'desktop', { viewport: { width: 1440, height: 900 } });
  await run(browser, 'phone', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
