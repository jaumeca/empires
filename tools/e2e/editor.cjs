/**
 * Furniture editor and personal desks e2e (Prerelease 1, D-133), on a laptop, a
 * phone (portrait and landscape) and a tablet:
 * - the editor's bars never cover the room (catalogue, selection, desk panel, placing);
 * - several levels of undo/redo from the buttons, exact money;
 * - duplicating a desk (with what it carries) without overlapping anything;
 * - a desk of one's own: personalise it, give it to someone else (a swap);
 * - touch: dragging the outline moves it, tapping it turns it;
 * - a campus with fifteen people: nobody overlaps, nobody stands on furniture,
 *   everyone has a seat they can reach.
 * Usage: node tools/e2e/editor.cjs http://localhost:4173 <outDir>
 */
const { chromium, devices } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-editor';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const PERSON = (i) => ({ id: `H${i}`, name: ['Lia', 'Teo', 'Noa', 'Iker', 'Rut', 'Gael', 'Mar', 'Unai', 'Sol', 'Leo', 'Ona', 'Pau', 'Eva', 'Max', 'Ari'][i % 15], appearance: { skin: i % 8, hairStyle: (i * 3) % 14, hairColor: i % 12, top: i % 8, topColor: (i + 1) % 10, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 4, design: 4, creativity: 5, management: 3 }, trait: ['curious', 'sociable', 'perfectionist', 'night_owl'][i % 4], salary: 300, expiresDay: 9999 });

/** The room's four floor corners on screen must lie between the bars (and inside the screen). */
async function roomClear(page) {
  return page.evaluate(() => {
    const { scene } = window.__empires;
    const W = scene.officeW, D = scene.officeD;
    const pts = [[0, 0], [W, 0], [0, D], [W, D]].map(([x, z]) => scene.cellScreenPos(x - 0.5, z - 0.5));
    const top = document.querySelector('.decor-top')?.getBoundingClientRect();
    const dock = document.querySelector('.decor-dock')?.getBoundingClientRect();
    const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
    const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
    const ok = (!top || minY >= top.bottom - 2) && (!dock || maxY <= dock.top + 2) && minX >= -2 && maxX <= innerWidth + 2;
    return { ok, minY: Math.round(minY), maxY: Math.round(maxY), minX: Math.round(minX), maxX: Math.round(maxX), top: top && Math.round(top.bottom), dock: dock && Math.round(dock.top), H: innerHeight, W: innerWidth };
  });
}

async function editorRun(browser, label, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=33`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate((people) => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0);
    s.company.money = 500000;
    window.__empires.readyToMove(); g.dispatch({ type: 'move_office', furniture: 'keep' }); // the studio: room for a small team
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 2; i++) { fit('desk_basic'); s.hiring.candidates.push(people[i]); g.dispatch({ type: 'hire', candidateId: people[i].id }); }
    s.company.money = 500000;
  }, [0, 1].map(PERSON));
  await page.evaluate(() => window.__empires.ui.decor.open());
  await page.waitForTimeout(700);
  let r = await roomClear(page);
  check(`${label}: catalogue open, the whole room is in view between the bars`, r.ok, JSON.stringify(r));
  const startFolded = await page.evaluate(() => document.querySelector('.decor-dock').classList.contains('collapsed'));
  if (label === 'phoneL') check(`${label}: on a short landscape screen the catalogue starts folded`, startFolded);
  if (!startFolded) await page.click('#decor-collapse');
  await page.waitForTimeout(300);
  const folded = await page.evaluate(() => document.querySelector('.decor-dock').getBoundingClientRect().height);
  check(`${label}: the catalogue folds to one row`, folded < 80, `${Math.round(folded)}px`);
  r = await roomClear(page);
  check(`${label}: …and the room still fits`, r.ok, JSON.stringify(r));
  await page.click('#decor-collapse');
  await page.waitForTimeout(300);
  r = await roomClear(page);
  check(`${label}: unfolded again, the room still fits`, r.ok, JSON.stringify(r));
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(out, `${label}-catalogue.png`) });
  if (label === 'laptop') {
    // P1-G (D-134): equipment that grows with the studio — in the studio, the nap pod waits for the HQ; the espresso bar is on sale.
    await page.click('[data-cat="comfort"]');
    await page.waitForTimeout(300);
    const pod = await page.evaluate(() => { const b = document.querySelector('[data-buy="nap_pod"]'), e = document.querySelector('[data-buy="espresso_bar"]'); return { pod: b && b.disabled, podLabel: b && b.textContent, bar: e && !e.disabled }; });
    check(`${label}: bigger equipment waits for a bigger office (nap pod: “with the HQ”; espresso bar on sale)`, pod.pod === true && /sede|HQ/i.test(pod.podLabel || '') && pod.bar === true, JSON.stringify(pod));
  }

  // Undo / redo, several levels, from the buttons.
  const snap = () => page.evaluate(() => JSON.stringify({ items: window.__empires.game.state.office.items, money: window.__empires.game.state.company.money }));
  const s0 = await snap();
  const states = [s0];
  for (const id of ['plant_small', 'lamp_floor', 'plant_tall']) {
    await page.evaluate((id) => { const g = window.__empires.game, s = g.state; for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot: 0 }).ok) return; }, id);
    states.push(await snap());
  }
  await page.evaluate(() => window.__empires.ui.decor.render());
  let okUndo = true;
  for (let i = states.length - 2; i >= 0; i--) { await page.click('#decor-undo'); await page.waitForTimeout(80); okUndo = okUndo && (await snap()) === states[i]; }
  check(`${label}: three undos from the button, each exact (money included)`, okUndo && (await page.isEnabled('#decor-redo')));
  let okRedo = true;
  for (let i = 1; i < states.length; i++) { await page.click('#decor-redo'); await page.waitForTimeout(80); okRedo = okRedo && (await snap()) === states[i]; }
  check(`${label}: …and three redos bring everything back`, okRedo && (await page.isDisabled('#decor-redo')));

  // Select a desk: compact action bar, room still in view.
  const deskUid = await page.evaluate(() => { const E = window.__empires; const d = E.game.state.office.items.find((i) => i.assignedTo); E.ui.decor.onTap({ kind: 'item', uid: d.uid }); return d.uid; });
  await page.waitForTimeout(300);
  r = await roomClear(page);
  check(`${label}: a desk selected — move, duplicate, desk, sell at hand; room in view`, r.ok && (await page.isVisible('#decor-duplicate')) && (await page.isVisible('#decor-desk')) && (await page.isVisible('#decor-move')), JSON.stringify(r));
  await page.screenshot({ path: path.join(out, `${label}-selected.png`) });

  // Duplicate it.
  const before = await page.evaluate(() => ({ n: window.__empires.game.state.office.items.length, money: window.__empires.game.state.company.money }));
  await page.click('#decor-duplicate');
  await page.waitForTimeout(300);
  r = await roomClear(page);
  check(`${label}: placing a copy, the room stays in view`, r.ok, JSON.stringify(r));
  await page.screenshot({ path: path.join(out, `${label}-placing.png`) });
  await page.click('#decor-confirm');
  await page.waitForTimeout(300);
  const dup = await page.evaluate((uid) => {
    const s = window.__empires.game.state, src = s.office.items.find((i) => i.uid === uid), copy = s.office.items[s.office.items.length - 1];
    return { n: s.office.items.length, money: s.company.money, same: JSON.stringify(copy.mounts) === JSON.stringify(src.mounts), owner: copy.assignedTo ?? null };
  }, deskUid);
  check(`${label}: duplicate — one more desk, same computer and chair, nobody's yet, paid`, dup.n === before.n + 1 && dup.same && dup.owner === null && dup.money < before.money, JSON.stringify(dup));
  check(`${label}: every piece is still validly placed (no overlaps, nothing cut off)`, await page.evaluate(() => window.__empires.officeValid()));

  // Personalise the original desk.
  await page.evaluate((uid) => window.__empires.ui.decor.onTap({ kind: 'item', uid }), deskUid);
  await page.waitForTimeout(200);
  await page.click('#decor-desk');
  await page.waitForTimeout(200);
  r = await roomClear(page);
  check(`${label}: the desk panel leaves the room in view`, r.ok, JSON.stringify(r));
  const m0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('[data-deskobj="bonsai"]');
  await page.click('[data-deskobj="duck"]');
  await page.click('[data-mat="3"]');
  await page.click('#desk-apply');
  await page.waitForTimeout(300);
  const pers = await page.evaluate((uid) => ({ p: window.__empires.game.state.office.items.find((i) => i.uid === uid).personal, money: window.__empires.game.state.company.money }), deskUid);
  check(`${label}: personalised (two objects and a mat), paid 110 + 25 + 30`, JSON.stringify(pers.p) === JSON.stringify({ items: ['bonsai', 'duck'], mat: 3 }) && m0 - pers.money === 165, JSON.stringify(pers) + ` paid ${m0 - pers.money}`);
  await page.screenshot({ path: path.join(out, `${label}-desk.png`) });
  // Give it to someone else: a swap.
  const swap = await page.evaluate((uid) => {
    const s = window.__empires.game.state, d = s.office.items.find((i) => i.uid === uid);
    const other = s.empirians.find((e) => e.id !== s.founderId && e.id !== d.assignedTo);
    return { was: d.assignedTo, to: other.id, otherDesk: s.office.items.find((i) => i.assignedTo === other.id).uid };
  }, deskUid);
  await page.click(`[data-assign="${swap.to}"]`);
  await page.waitForTimeout(200);
  const after = await page.evaluate(([uid, od]) => { const s = window.__empires.game.state; return { now: s.office.items.find((i) => i.uid === uid).assignedTo, other: s.office.items.find((i) => i.uid === od).assignedTo }; }, [deskUid, swap.otherDesk]);
  check(`${label}: giving the desk to someone else swaps their desks`, after.now === swap.to && after.other === swap.was, JSON.stringify({ swap, after }));
  await page.click('#desk-back');

  // Touch: drag the outline, tap it to turn it.
  if (ctxOpts.hasTouch) {
    await page.evaluate(() => { const E = window.__empires; E.ui.decor.onTap({ kind: 'floor' }); });
    await page.click('[data-cat="desk"]').catch(() => {});
    await page.waitForTimeout(200);
    await page.click('[data-buy="desk_basic"]');
    await page.waitForTimeout(300);
    const g0 = await page.evaluate(() => ({ ...window.__empires.ui.decor.placement }));
    const fire = (type, x, y) => page.evaluate(([type, x, y]) => {
      const el = document.querySelector('#stage canvas');
      el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, buttons: type === 'pointerup' ? 0 : 1 }));
    }, [type, x, y]);
    const from = await page.evaluate((p) => window.__empires.scene.cellScreenPos(p.x + 1, p.z + 0.5), g0);
    const camBefore = await page.evaluate(() => JSON.stringify(window.__empires.scene.camera.position));
    await fire('pointerdown', from.x, from.y);
    for (let k = 1; k <= 8; k++) { await fire('pointermove', from.x - 12 * k, from.y + 6 * k); await page.waitForTimeout(30); }
    await fire('pointerup', from.x - 96, from.y + 48);
    await page.waitForTimeout(300);
    const g1 = await page.evaluate(() => ({ ...window.__empires.ui.decor.placement }));
    const camAfter = await page.evaluate(() => JSON.stringify(window.__empires.scene.camera.position));
    check(`${label}: dragging the outline with a finger moves it (not the camera)`, (g1.x !== g0.x || g1.z !== g0.z) && camAfter === camBefore, `${JSON.stringify(g0)} → ${JSON.stringify(g1)}`);
    const at = await page.evaluate((p) => window.__empires.scene.cellScreenPos(p.x + 0.5, p.z + 0.5), g1);
    await fire('pointerdown', at.x, at.y);
    await fire('pointerup', at.x, at.y);
    await page.waitForTimeout(300);
    const g2 = await page.evaluate(() => ({ ...window.__empires.ui.decor.placement }));
    check(`${label}: tapping the outline turns it`, g2.rot === (g1.rot + 1) % 4, `${g1.rot} → ${g2.rot}`);
    r = await roomClear(page);
    check(`${label}: placing on a touch screen, the room stays in view`, r.ok, JSON.stringify(r));
    await page.click('#decor-cancel');
  }
  await page.click('#decor-done');
  await page.waitForTimeout(300);
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/** Fifteen people in a campus, playing: nobody overlaps, nobody stands on furniture, everyone has a seat. */
async function crowd(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=77`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  const setup = await page.evaluate((people) => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.eventLog.lastDay = 1e9;
    s.company.money = 2e6;
    for (let i = 0; i < 3; i++) { window.__empires.readyToMove(); g.dispatch({ type: 'move_office', furniture: 'keep' }); }
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (const id of ['coffee_machine', 'sofa', 'whiteboard', 'arcade', 'plant_tall']) fit(id);
    let hired = 0;
    for (const p of people) { fit('desk_basic'); s.hiring.candidates.push(p); if (g.dispatch({ type: 'hire', candidateId: p.id }).ok) hired++; }
    E.ui.setSpeed(4);
    return { size: s.office.size, hired };
  }, Array.from({ length: 14 }, (_, i) => PERSON(i)));
  check('crowd: a campus with fifteen people', setup.size === 'campus' && setup.hired === 14, JSON.stringify(setup));
  let overlaps = 0, onFurniture = 0;
  const worst = [];
  for (let i = 0; i < 80; i++) {
    await page.evaluate(() => { const g = window.__empires.game; const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0].id }); for (const c of document.querySelectorAll('.card .close')) c.click(); if (g.clock.speed === 0) window.__empires.ui.setSpeed(4); });
    const r = await page.evaluate(() => {
      const { scene } = window.__empires; const W = scene.officeW;
      const st = [...scene.actors.values()].filter((a) => a.path.length === 0 && a.view.root.visible).map((a) => ({ x: a.pos[0], z: a.pos[1], pose: a.target.pose, t: a.targetName }));
      const ov = [];
      for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) if (Math.hypot(st[i].x - st[j].x, st[i].z - st[j].z) < 3.5) ov.push(`${st[i].t}/${st[j].t}`);
      const bad = st.filter((a) => scene.blocked[Math.floor(a.x / 6) + Math.floor(a.z / 6) * W] && a.pose !== 'lounge' && a.pose !== 'sit').map((a) => a.t);
      return { ov, bad };
    });
    overlaps += r.ov.length; onFurniture += r.bad.length;
    if (r.ov.length || r.bad.length) worst.push(JSON.stringify(r));
    await page.waitForTimeout(350);
  }
  check('crowd: nobody stands inside anybody else (80 samples)', overlaps === 0, worst.slice(0, 3).join(' '));
  check('crowd: nobody stands on furniture', onFurniture === 0, worst.slice(0, 3).join(' '));
  const seats = await page.evaluate(() => { const s = window.__empires.game.state, sc = window.__empires.scene; return { noSeat: s.empirians.filter((e) => e.id !== s.founderId && !sc.pois[`seat:${e.id}`]).length, noDesk: s.empirians.filter((e) => e.id !== s.founderId && !s.office.items.some((i) => i.assignedTo === e.id)).length }; });
  check('crowd: everyone has a desk of their own and a seat to reach', seats.noSeat === 0 && seats.noDesk === 0, JSON.stringify(seats));
  // Open the editor in the middle of it: placing something where people stand makes them step aside.
  await page.evaluate(() => window.__empires.ui.decor.open());
  await page.waitForTimeout(400);
  const aside = await page.evaluate(() => {
    const { scene, ui } = window.__empires;
    const a = [...scene.actors.values()].find((x) => x.target.pose !== 'sit' && x.view.root.visible);
    if (!a) return { skipped: true };
    const cell = [Math.floor(a.pos[0] / 6), Math.floor(a.pos[1] / 6)];
    ui.decor.startPlacement({ mode: 'buy', defId: 'plant_small', x: 0, z: 0, rot: 0 });
    ui.decor.moveGhostTo(cell);
    const r = scene.ghostRect;
    const inside = [...scene.actors.values()].filter((x) => x.target.pose !== 'sit' && x.view.root.visible && x.pos[0] >= r.x * 6 && x.pos[0] < (r.x + r.w) * 6 && x.pos[1] >= r.z * 6 && x.pos[1] < (r.z + r.d) * 6).length;
    return { inside };
  });
  check('crowd: people step out of the piece being placed', aside.skipped || aside.inside === 0, JSON.stringify(aside));
  await page.screenshot({ path: path.join(out, 'crowd.png') });
  check('crowd: no page errors', errors.length === 0, errors.join(' | '));
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await editorRun(browser, 'laptop', { viewport: { width: 1366, height: 768 } });
  await editorRun(browser, 'phone', { ...devices['Pixel 7'] });
  await editorRun(browser, 'phoneL', { ...devices['Pixel 7 landscape'] });
  await editorRun(browser, 'tablet', { ...devices['iPad (gen 7)'] });
  await crowd(browser);
  await browser.close();
  const passed = checks.filter(Boolean).length;
  console.log(`${passed}/${checks.length} checks passed`);
  process.exit(passed === checks.length ? 0 : 1);
})();
