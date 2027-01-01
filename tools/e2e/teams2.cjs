/**
 * Two teams e2e (0.29.0, D-089): move people to the second team, start a game,
 * take a contract at the same time; the HUD shows both; nobody works on two things;
 * both advance; pausing freezes both; save and reload keep it all.
 * Usage: node tools/e2e/teams2.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-teams2';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } };
  await page.goto(`${base}/?fresh&debug&seed=131`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 90000; E.ui.setSpeed(0);
    window.__empires.readyToMove(); g.dispatch({ type: 'expand_office' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 3; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Lia', 'Teo', 'Mar'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 4, design: 4, creativity: 5, management: i === 0 ? 6 : 2 }, trait: 'sociable', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
  });
  for (let k = 0; k < 3; k++) { await page.waitForTimeout(300); await closeAll(); }
  // D-227: before anyone moves, the project panel says what a second team is for and takes you there.
  await page.evaluate(() => window.__empires.game.dispatch({ type: 'start_project', name: 'Antes', topicId: 'kart', size: 'small', focus: 0.6, budget: 500, days: 56, price: 9.99 }));
  await page.waitForTimeout(300);
  await closeAll();
  await page.evaluate(() => window.__empires.ui.showProjectPanel());
  await page.waitForTimeout(400);
  check('with nobody on the second team, the project panel offers to form one', await page.isVisible('#pp-second-setup'));
  await page.click('#pp-second-setup');
  await page.waitForTimeout(500);
  // D-227: the two teams are in sight in the team window — no «More» to open.
  const shown = await page.evaluate(() => { const el = document.getElementById('team-teams'); if (!el) return null; const r = el.getBoundingClientRect(); return { inView: r.top < innerHeight && r.bottom > 0, folded: !!el.closest('details:not([open])') }; });
  check('…which opens the team window at the two teams, not folded', !!shown && shown.inView && !shown.folded, JSON.stringify(shown));
  const cols = await page.evaluate(() => ({ main: document.querySelector('#team-col-main')?.textContent ?? '', side: document.querySelector('#team-col-side')?.textContent ?? '', next: document.querySelector('#teams-next')?.textContent ?? '', how: document.querySelector('#team-teams p.hint')?.textContent ?? '' }));
  check('…two columns: the main team making its game, the second one empty', /Antes/.test(cols.main) && /\(0\)/.test(cols.side), JSON.stringify(cols));
  check('…one sentence on how it works and the first step', cols.how.length > 40 && /1/.test(cols.next), cols.next);
  const pills = await page.locator('[data-team-toggle]').count();
  check('…every employee (not the founder) can be moved', pills === 3, String(pills));
  const moved = await page.locator('[data-team-toggle]').first().getAttribute('data-team-toggle');
  await page.locator('[data-team-toggle]').first().click();
  await page.waitForTimeout(300);
  const after = await page.evaluate((id) => ({ inSide: !!document.querySelector(`#team-col-side [data-team-toggle="${id}"]`), state: window.__empires.game.state.empirians.find((e) => e.id === id).team, give: !!document.querySelector('#teams-give-game') }), moved);
  check('a tap moves the person to the second team (column and game state)', after.inSide && after.state === 'side', JSON.stringify(after));
  check('…and the next step is a button: give it a game', after.give);
  const lead = await page.textContent('#team-lead');
  check('…and the window says who leads the second team', /coordina|leads/.test(lead ?? ''), lead);
  await page.click('#teams-give-game');
  await page.waitForTimeout(500);
  const np = await page.evaluate(() => document.querySelector('.card h2')?.textContent ?? '');
  check('«Give it a game» opens the new game for the second team', /segundo equipo|second team/i.test(np), np);
  await closeAll();
  await page.evaluate(() => { const E = window.__empires, s = E.game.state; s.projects = s.projects.filter((p) => p.id !== s.activeProjectId); s.activeProjectId = undefined; E.scene.sync(s); E.ui.renderHud(true); });
  await page.evaluate(() => window.__empires.ui.showTeamsSection());
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, 'teams.png') });
  await closeAll();
  const r = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'start_project', name: 'Frente A', topicId: 'kart', size: 'small', focus: 0.6, budget: 500, days: 56, price: 9.99 });
    s.contracts.offers.push({ id: 'O-e2e', clientId: 'Nubo', kind: 'website', focus: 0.6, work: 300, days: 40, payment: 9000, expiresDay: s.day + 30 });
    const ok = g.dispatch({ type: 'accept_contract', offerId: 'O-e2e' }).ok;
    return { ok, project: !!s.activeProjectId, contract: !!s.contracts.active };
  });
  check('a game and a contract at the same time', r.ok && r.project && r.contract, JSON.stringify(r));
  await page.waitForTimeout(500);
  check('the HUD shows what the second team is doing', await page.isVisible('#hud-side'));
  const adv = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    const p = s.projects.find((q) => q.id === s.activeProjectId);
    const before = { game: p.workDone.design + p.workDone.tech, contract: s.contracts.active.done };
    const worked = new Map();
    const off = g.onUpdate((ev) => { for (const e of ev) if (e.type === 'work') { const k = `${s.tick}:${e.empirianId}`; worked.set(k, (worked.get(k) ?? 0) + 1); } });
    for (let i = 0; i < 40; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else E.advance(1); }
    off();
    return { game: p.workDone.design + p.workDone.tech - before.game, contract: s.contracts.active ? s.contracts.active.done - before.contract : 1, doubled: [...worked.values()].filter((n) => n > 1).length };
  });
  check('both advance; nobody works on two things in the same hour', adv.game > 0 && adv.contract > 0 && adv.doubled === 0, JSON.stringify(adv));
  await page.screenshot({ path: path.join(out, 'two-fronts.png') });
  // Pause freezes both.
  const paused = await page.evaluate(async () => { const E = window.__empires, s = E.game.state; E.ui.setSpeed(0); const a = [s.tick, s.contracts.active?.done]; await new Promise((r) => setTimeout(r, 1500)); return a[0] === s.tick && a[1] === s.contracts.active?.done; });
  check('pause freezes both activities', paused);
  // Save and reload.
  // X4 (D-242): the team's activity opens by itself while the game is in development; set it aside (it waits).
  if (await page.isVisible('#activity-card')) { await page.click('#activity-card .close'); await page.waitForTimeout(250); }
  await page.click('#hud-menu'); await page.click('text=Guardar ahora');
  await page.goto(`${base}/?debug`);
  await page.waitForTimeout(2000);
  const back = await page.evaluate(() => { const s = window.__empires.game.state; return { project: !!s.activeProjectId, contract: !!s.contracts.active, side: s.empirians.filter((e) => e.team === 'side').length }; });
  check('save and reload keep both activities and the teams', back.project && back.contract && back.side === 1, JSON.stringify(back));
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
