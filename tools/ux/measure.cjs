/**
 * UX simplification (docs/UX_SIMPLIFICACION.md): screenshots and measurements of every main screen
 * at phone portrait (390×844), phone landscape (844×390) and laptop (1280×800).
 *
 * For each screen it counts what a player sees: interactive controls on screen (not hidden, not
 * covered), words in the open window (closed «details» do not count), screens of scrolling in that
 * window, texts cut off with an ellipsis, floating notices, badges and the rows the top bar uses.
 * Two games: a new player (no unlocks forced; the guide on) and an advanced studio (everything
 * unlocked: team, two games, pets, research, released games).
 *
 * Usage: node tools/ux/measure.cjs http://localhost:4173 <outDir> [label]
 * Writes <outDir>/<label>-<size>-<screen>.png and <outDir>/<label>.json.
 */
const { chromium } = require('../e2e/lib/browser.cjs');
const fs = require('fs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-ux';
const label = process.argv[4] || 'now';
fs.mkdirSync(out, { recursive: true });

const { SIZES, MEASURE } = require('../e2e/lib/uxmeasure.cjs');

const calm = (page) => page.evaluate(() => { const E = window.__empires; for (let i = 0; i < 9 && E.game.state.pendingDecision; i++) { const d = E.game.state.pendingDecision; E.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[0].id }); } E.ui.closeModal(true); });

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
async function shot(page, size, name, results) {
  if (ONLY && !ONLY.some((o) => name.startsWith(o))) return;
  await page.waitForTimeout(600);
  // The ?debug diagnostics panel (FPS) is not part of the game.
  await page.addStyleTag({ content: '.diag { display: none !important; }' });
  const m = await page.evaluate(MEASURE);
  await page.screenshot({ path: path.join(out, `${label}-${size}-${name}.png`) });
  results.push({ size, screen: name, ...m });
  console.log(`${size.padEnd(9)} ${name.padEnd(18)} controls ${String(m.controls).padStart(3)} hud ${String(m.hudControls).padStart(2)} rows ${m.hudRows} words ${String(m.words).padStart(4)} screens ${m.screens.toFixed(2)} toasts ${m.toasts} badges ${m.badges}${m.cut.length ? ' CUT ' + m.cut.join(' | ') : ''}${m.covered.length ? ' COVERED ' + m.covered.join(',') : ''}`);
}

/** Opens a window through the UI object (same as the button does) and measures it. */
async function screen(page, size, name, fn, results) {
  if (ONLY && !ONLY.some((o) => name.startsWith(o))) return;
  await calm(page);
  await page.evaluate(fn);
  await shot(page, size, name, results);
  await page.evaluate(() => window.__empires.ui.closeModal(true));
}

async function newPlayer(browser, size, results) {
  const ctx = await browser.newContext({ ...SIZES[size] });
  const page = await ctx.newPage();
  await page.goto(`${base}/?fresh&debug&seed=7`);
  await page.waitForSelector('#start-game');
  await shot(page, size, 'n0-creator', results);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await shot(page, size, 'n1-dayone', results);
  if (await page.isVisible('#day-one-go')) await page.click('#day-one-go');
  await page.waitForTimeout(500);
  await shot(page, size, 'n2-office', results);
  // The first game: what a new player sees in the plan.
  await page.evaluate(() => window.__empires.ui.showNewProject());
  await shot(page, size, 'n3-newgame', results);
  await page.evaluate(() => window.__empires.ui.closeModal(true));
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'start_project', name: 'Kart Mania', topicId: 'kart', size: 'small', focus: 0.5, budget: 1000, days: 42, price: 9.99 }); E.ui.renderHud(true); E.play(8 * 12); });
  await calm(page);
  await page.evaluate(() => window.__empires.ui.setSpeed(1));
  await shot(page, size, 'n4-production', results);
  await screen(page, size, 'n5-project', () => window.__empires.ui.showProjectPanel(), results);
  await page.evaluate(() => { const E = window.__empires; for (let i = 0; i < 8 * 60 && E.game.state.projects[0].phase !== 'released'; i++) E.play(1); });
  await calm(page);
  await page.evaluate(() => { window.__empires.ui.renderHud(true); window.__empires.ui.setSpeed(1); });
  await shot(page, size, 'n6-after-first', results);
  await screen(page, size, 'n7-menu', () => window.__empires.ui.showMenu(), results);
  await ctx.close();
}

async function advanced(browser, size, results) {
  const ctx = await browser.newContext({ ...SIZES[size] });
  const page = await ctx.newPage();
  await page.goto(`${base}/?fresh&debug&seed=7`);
  await page.waitForSelector('#start-game');
  await page.click('#start-game');
  await page.waitForTimeout(300);
  const setup = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' });
    E.unlockAll();
    s.company.money = 250000;
    // A released game first (the catalogue, the newspaper, reviews).
    g.dispatch({ type: 'start_project', name: 'Kart Mania', topicId: 'kart', size: 'small', focus: 0.5, budget: 1000, days: 35, price: 9.99 });
    E.play(8 * 60);
    // A bigger office, four people in two teams, two pets.
    E.readyToMove(); g.dispatch({ type: 'expand_office' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 4; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Lia', 'Teo', 'Mar', 'Noa'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: i === 0 ? 6 : 3 }, trait: 'sociable', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
    const staff = s.empirians.filter((e) => e.id !== s.founderId);
    g.dispatch({ type: 'set_team', empirianId: staff[0].id, team: 'side' }); g.dispatch({ type: 'set_team', empirianId: staff[1].id, team: 'side' });
    for (const id of ['nico', 'lucky']) g.dispatch({ type: 'adopt_pet', pet: id });
    // Two games at once, and applicants waiting.
    g.dispatch({ type: 'start_project', name: 'Galaxy Farm', topicId: 'space-farm', size: 'medium', focus: 0.5, budget: 3000, days: 70, price: 14.99 });
    const second = g.dispatch({ type: 'start_project', name: 'Pirate Pals', topicId: 'pirates', size: 'small', focus: 0.5, budget: 1000, days: 49, price: 9.99, secondTeam: true });
    s.hiring.candidates.push({ id: 'H9', name: 'Ruth', appearance: { skin: 1, hairStyle: 3, hairColor: 2, top: 1, topColor: 2, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 3 }, trait: 'sociable', salary: 400, expiresDay: 999 });
    E.play(8 * 5);
    return { team: s.empirians.length, second: second.ok ? 'ok' : second.error, projects: s.projects.map((p) => `${p.name}:${p.phase}`) };
  });
  console.log('setup', JSON.stringify(setup));
  // Launch results wait for a free screen: let them open, then close them like a player would.
  for (let i = 0; i < 4; i++) { await calm(page); await page.waitForTimeout(500); }
  await page.evaluate(() => { const E = window.__empires; E.ui.renderHud(true); E.ui.setSpeed(1); });
  await shot(page, size, 'a0-office', results);
  // Messages arriving: a few notices like a busy day.
  await page.evaluate(() => { const ui = window.__empires.ui; ui.toast('Aviso de prueba 1'); ui.toast('Aviso de prueba 2', 'star'); ui.toast('Aviso de prueba 3', 'coin'); });
  await shot(page, size, 'a1-notices', results);
  await page.waitForTimeout(4000);
  await screen(page, size, 'a2-project', () => window.__empires.ui.showProjectPanel(), results);
  await screen(page, size, 'a3-team', () => window.__empires.ui.showTeam(), results);
  await screen(page, size, 'a4-finance', () => window.__empires.ui.showFinance(), results);
  await screen(page, size, 'a5-research', () => window.__empires.ui.showResearch(), results);
  await screen(page, size, 'a6-games', () => window.__empires.ui.showProducts(), results);
  await screen(page, size, 'a7-daily', () => window.__empires.ui.showDaily(), results);
  await screen(page, size, 'a8-tray', () => window.__empires.ui.showNotices(), results);
  await screen(page, size, 'a9-pets', () => window.__empires.ui.showPets(), results);
  await screen(page, size, 'a10-menu', () => window.__empires.ui.showMenu(), results);
  if (await page.evaluate(() => typeof window.__empires.ui.showHub === 'function')) await screen(page, size, 'a13-hub', () => window.__empires.ui.showHub(), results);
  await screen(page, size, 'a11-empirian', () => { const E = window.__empires; E.scene.onTap({ kind: 'empirian', id: E.game.state.empirians.at(-1).id }); }, results);
  await page.evaluate(() => window.__empires.ui.closeModal(true));
  await calm(page);
  await page.evaluate(() => window.__empires.ui.decor.open());
  await shot(page, size, 'a12-decor', results);
  await page.evaluate(() => window.__empires.ui.decor.close?.());
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = [];
  for (const size of (process.env.SIZES ? process.env.SIZES.split(',') : Object.keys(SIZES))) {
    if (!ONLY || ONLY.some((o) => o.startsWith('n'))) await newPlayer(browser, size, results);
    await advanced(browser, size, results);
  }
  fs.writeFileSync(path.join(out, `${label}.json`), JSON.stringify(results, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
