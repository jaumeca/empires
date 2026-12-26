/**
 * Office pets e2e (0.43.0, D-153), on a laptop (mouse) and a phone (touch):
 * - Decoration ▸ Pets lists Nico, Lucky, Bigotes and Garfield; each is adopted once (no duplicates);
 * - with the world running, the four walk around on free floor only (never inside furniture),
 *   all of them move, dogs run, poses change; paused, everything freezes;
 * - tapping a pet opens its card (name, breed, temperament, mood); «Acariciar» makes it happier,
 *   «Llamar» brings Nico to the founder; Bigotes (surly) moves off when someone stands next to him;
 * - moving furniture onto a pet: it ends up on free floor;
 * - saving and reloading keeps every pet where it was; a file exported here and imported in
 *   another browser context (another «device») brings the pets along;
 * - performance: many Empirians plus the four pets (frame cost compared with no pets).
 * 0.44.0: temperaments as the owner described them (D-155); the cards gain «Premio» and «Jugar».
 * Usage: node tools/e2e/pets.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { decorCat, roomClear } = require('./lib/decor.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const fs = require('fs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-pets';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const IDS = ['nico', 'lucky', 'bigotes', 'garfield'];

const snap = (page) => page.evaluate(() => window.__empires.scene.petsSnapshot());
const floor = (page) => page.evaluate(() => window.__empires.petFloor());

async function tapAt(page, p, touch) {
  if (touch) await page.touchscreen.tap(p.x, p.y); else await page.mouse.click(p.x, p.y);
}

async function run(browser, label, ctxOpts, touch) {
  const ctx = await browser.newContext({ ...ctxOpts, acceptDownloads: true });
  const page = await ctx.newPage();
  await page.addInitScript(SAVE_READER);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=61`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0); E.game.state.company.money = 50000; });

  // ------------------------------------------------------------- adopt from Decoration ▸ Pets
  await page.evaluate(() => window.__empires.ui.decor.open());
  await page.waitForTimeout(600);
  if (await page.evaluate(() => document.querySelector('.decor-dock').classList.contains('collapsed'))) await page.click('#decor-collapse');
  await decorCat(page, 'pets');
  await page.waitForTimeout(300);
  const listed = await page.evaluate(() => [...document.querySelectorAll('#decor-pets [data-pet]')].map((e) => ({ id: e.dataset.pet, text: e.textContent })));
  check(`${label}: the Pets tab lists the four, with breed and temperament`, IDS.every((id) => listed.some((l) => l.id === id)) && /Curioso y juguetón/.test(listed.find((l) => l.id === 'nico')?.text ?? '') && /Muy cariñoso/.test(listed.find((l) => l.id === 'lucky')?.text ?? '') && /arisco/i.test(listed.find((l) => l.id === 'bigotes')?.text ?? '') && /Tranquilo y bueno/.test(listed.find((l) => l.id === 'garfield')?.text ?? ''), listed.map((l) => l.id).join(','));
  const m0 = await page.evaluate(() => window.__empires.game.state.company.money);
  for (const id of IDS) { await page.click(`[data-adopt="${id}"]`); await page.waitForTimeout(250); }
  const after = await page.evaluate(() => ({ pets: window.__empires.game.state.office.pets, money: window.__empires.game.state.company.money, disabled: [...document.querySelectorAll('#decor-pets [data-adopt]')].every((b) => b.disabled) }));
  check(`${label}: all four adopted (paid for), and the buttons say they already live here`, after.pets?.length === 4 && after.money === m0 - 14000 && after.disabled, `${after.pets?.length} pets, ${m0 - after.money} paid`);
  const dup = await page.evaluate(() => window.__empires.game.dispatch({ type: 'adopt_pet', pet: 'nico' }));
  check(`${label}: no duplicates`, !dup.ok && (await page.evaluate(() => window.__empires.game.state.office.pets.length)) === 4);
  await page.click('#decor-done');
  await page.waitForTimeout(400);

  // ------------------------------------------------------------- they live: walk, run, rest — on free floor only
  await page.evaluate(() => window.__empires.ui.setSpeed(1));
  const fl = await floor(page);
  const seen = Object.fromEntries(IDS.map((id) => [id, { cells: new Set(), poses: new Set(), bad: [] }]));
  for (let i = 0; i < 70; i++) {
    for (const p of await snap(page)) {
      const s = seen[p.id];
      s.cells.add(p.cell.join(','));
      s.poses.add(p.pose);
      if (fl.solid[p.cell[0] + p.cell[1] * fl.w]) s.bad.push(p.cell.join(','));
    }
    await page.waitForTimeout(200);
  }
  for (const id of IDS) {
    const s = seen[id];
    check(`${label}: ${id} moves around (${s.cells.size} cells) and never stands inside furniture`, s.cells.size >= 3 && s.bad.length === 0, `poses ${[...s.poses].join('/')}${s.bad.length ? ' bad ' + s.bad.join(' ') : ''}`);
  }
  const dogsRun = seen.nico.poses.has('run') || seen.lucky.poses.has('run');
  check(`${label}: dogs run at times; everyone also stops to sit, rest, stretch or sniff`, dogsRun && IDS.every((id) => [...seen[id].poses].some((p) => p !== 'walk' && p !== 'run')), IDS.map((id) => `${id}:${[...seen[id].poses].join('/')}`).join(' '));
  const st = await page.evaluate(() => window.__empires.game.state.office.pets.map((p) => `${p.id}@${p.x},${p.z}:${p.act}`));
  check(`${label}: where they settle is kept in the game`, st.length === 4, st.join(' '));

  // ------------------------------------------------------------- the pause freezes them
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  await page.waitForTimeout(400);
  const f1 = JSON.stringify((await snap(page)).map((p) => [p.pos, p.pose]));
  await page.waitForTimeout(1200);
  const f2 = JSON.stringify((await snap(page)).map((p) => [p.pos, p.pose]));
  check(`${label}: paused, nothing moves`, f1 === f2);

  // ------------------------------------------------------------- tap a pet: its card; pet it; call it
  await page.evaluate(() => { const sc = window.__empires.scene; for (const a of sc.actors.values()) a.view.root.visible = false; });
  const nico0 = (await snap(page)).find((p) => p.id === 'nico');
  await page.evaluate(([x, z]) => { const sc = window.__empires.scene; const w = sc.cellToWorld(x + 0.5, z + 0.5); sc.rig.lookAt(w.x - sc.officeW * 0.25, w.z - sc.officeD * 0.25, 3.2); }, nico0.cell);
  await page.waitForTimeout(1200);
  const nico1 = (await snap(page)).find((p) => p.id === 'nico');
  await tapAt(page, nico1.screen, touch);
  await page.waitForTimeout(500);
  const card = await page.evaluate(() => ({ open: !!document.querySelector('.pets-menu .pet-card[data-pet="nico"]'), text: document.querySelector('.pets-menu .pet-card[data-pet="nico"]')?.textContent ?? '' }));
  check(`${label}: tapping Nico opens the Pets menu on his card (name, breed, temperament)`, card.open && /Nico/.test(card.text) && /Caniche toy/.test(card.text) && /Curioso y juguetón/.test(card.text), card.text.slice(0, 90));
  // 0.45.0: a hidden Empirian standing right on Nico must not take the tap (three.js also casts
  // against hidden meshes; up to 0.44 the founder's card opened instead).
  if (card.open) await page.evaluate(() => window.__empires.ui.closeModal?.(true));
  await page.waitForTimeout(450); // D-212: closing a panel gives its room back; the camera glides (≈220 ms)
  const hiddenTap = await page.evaluate(() => { const E = window.__empires, sc = E.scene, n = sc.petsSnapshot().find((p) => p.id === 'nico'); sc.pinEmpirian(E.game.state.founderId, n.pos[0], n.pos[1], 0); return n.screen; });
  await page.waitForTimeout(150);
  await tapAt(page, hiddenTap, touch);
  await page.waitForTimeout(400);
  const card2 = await page.evaluate(() => ({ pets: !!document.querySelector('.pets-menu'), other: document.querySelector('.card')?.className ?? 'none' }));
  check(`${label}: a hidden Empirian over Nico does not take the tap`, card2.pets, card2.other);
  await page.evaluate(() => { const E = window.__empires, f = E.scene.actors.get(E.game.state.founderId); f.targetName = 'center'; f.nextWander = 0; E.ui.closeModal?.(true); });
  await page.waitForTimeout(450); // D-212: the camera glides back when the panel closes
  const nico2 = (await snap(page)).find((p) => p.id === 'nico');
  if (card.open) { await tapAt(page, nico2.screen, touch); await page.waitForTimeout(400); }
  await page.evaluate(() => { const E = window.__empires; for (const a of E.scene.actors.values()) a.view.root.visible = true; });
  if (card.open) {
    const j0 = await page.evaluate(() => window.__empires.game.state.office.pets.find((p) => p.id === 'nico').joy);
    await page.click('.pet-card[data-pet="nico"] [data-act="pet"]');
    await page.waitForTimeout(400);
    const j1 = await page.evaluate(() => ({ joy: window.__empires.game.state.office.pets.find((p) => p.id === 'nico').joy, toast: document.querySelector('.toast:last-child')?.textContent ?? '', icons: window.__empires.scene.bubbles.activeIcons() }));
    check(`${label}: «Acariciar» makes him happier (and shows it)`, j1.joy > j0 && /encantado/.test(j1.toast) && j1.icons.includes('heart'), `${j0} → ${j1.joy}; ${j1.toast}`);
    await page.click('.pet-card[data-pet="nico"] [data-act="call"]');
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__empires.ui.closeModal?.(true));
    await page.evaluate(() => window.__empires.ui.setSpeed(1));
    // Once Nico has got there (stopped, visiting): how far he is from the founder, against the closest
    // free floor to the founder AT THAT MOMENT (not their cell, cells in front of a desk stay free).
    // The founder may be walking: Nico has to end up where they are, not where they were when
    // called, and passing by them on the way does not count (0.45.0).
    let best = { margin: 99, d: 99, reach: 99 };
    for (let i = 0; i < 30; i++) {
      await page.waitForTimeout(200);
      const m = await page.evaluate(() => {
        const E = window.__empires, sc = E.scene, fl = E.petFloor();
        const f = sc.actors.get(E.game.state.founderId);
        const n = sc.petsSnapshot().find((p) => p.id === 'nico');
        const d = Math.hypot(f.pos[0] - n.pos[0], f.pos[1] - n.pos[1]) / 6;
        const own = Math.floor(f.pos[0] / 6) + Math.floor(f.pos[1] / 6) * fl.w;
        let reach = 99;
        for (let k = 0; k < fl.free.length; k++) if (fl.free[k] && k !== own) reach = Math.min(reach, Math.hypot((k % fl.w) * 6 + 3 - f.pos[0], Math.floor(k / fl.w) * 6 + 3 - f.pos[1]) / 6);
        return { margin: d - reach, d, reach, settled: n.act === 'visit' && !n.moving };
      });
      if (!m.settled) continue;
      if (m.margin < best.margin) best = m;
    }
    check(`${label}: «Llamar» brings Nico running to the founder (to the free floor nearest them)`, best.margin <= 0.6, `closest ${best.d.toFixed(2)} cells; nearest free floor then ${best.reach.toFixed(2)}`);

    // 0.45.0: the founder moves off right after calling (they were walking somewhere). Nico must end
    // up by them where they are now, not at the spot they called from (up to 0.44 he stopped there).
    const moved = await page.evaluate(async () => {
      const E = window.__empires, sc = E.scene, fl = E.petFloor();
      const fid = E.game.state.founderId, f = sc.actors.get(fid);
      E.ui.setSpeed(0);
      const open = (k) => { const x = k % fl.w, z = Math.floor(k / fl.w); return fl.free[k] && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => x + dx >= 0 && z + dz >= 0 && x + dx < fl.w && z + dz < fl.d && fl.free[x + dx + (z + dz) * fl.w]); };
      const cells = [...fl.free.keys()].filter(open);
      const nico = sc.petsSnapshot().find((p) => p.id === 'nico').cell;
      const cheb = (k, c) => Math.max(Math.abs(k % fl.w - c[0]), Math.abs(Math.floor(k / fl.w) - c[1]));
      // A: next to Nico's side of the room; B: as far from A as the room allows.
      const a = cells.sort((x, y) => cheb(x, nico) - cheb(y, nico)).find((k) => cheb(k, nico) >= 2);
      const ac = [a % fl.w, Math.floor(a / fl.w)];
      const b = cells.slice().sort((x, y) => cheb(y, ac) - cheb(x, ac))[0];
      if (a === undefined || b === undefined || cheb(b, ac) < 3) return { skipped: true };
      const at = (k) => [(k % fl.w) * 6 + 3, Math.floor(k / fl.w) * 6 + 3];
      sc.pinEmpirian(fid, ...at(a), 0);
      E.game.dispatch({ type: 'call_pet', pet: 'nico' });
      E.ui.setSpeed(1);
      await new Promise((r) => setTimeout(r, 300));
      sc.pinEmpirian(fid, ...at(b), 0); // off they go
      let best = 99;
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 200));
        const n = sc.petsSnapshot().find((p) => p.id === 'nico');
        if (n.act === 'visit' && !n.moving) best = Math.min(best, Math.hypot(f.pos[0] - n.pos[0], f.pos[1] - n.pos[1]) / 6);
      }
      f.targetName = 'center'; f.nextWander = 0;
      return { from: ac, to: [b % fl.w, Math.floor(b / fl.w)], best };
    });
    check(`${label}: «Llamar» and the founder walks off: Nico follows to where they stop`, moved.skipped || moved.best <= 1.5, JSON.stringify(moved));
  }

  // ------------------------------------------------------------- Bigotes moves off when someone stands next to him
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  const fled = await page.evaluate(async () => {
    const E = window.__empires, sc = E.scene;
    const b = sc.petsSnapshot().find((p) => p.id === 'bigotes');
    const fl = E.petFloor();
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dz]) => [b.cell[0] + dx, b.cell[1] + dz]).find(([x, z]) => x >= 0 && z >= 0 && x < fl.w && z < fl.d && !fl.solid[x + z * fl.w]);
    if (!near) return { skipped: true };
    const f = [...sc.actors.values()][0];
    f.targetName = 'pin:test'; f.path = []; f.pos = [near[0] * 6 + 3, near[1] * 6 + 3];
    E.ui.setSpeed(1);
    await new Promise((r) => setTimeout(r, 3500));
    const b2 = sc.petsSnapshot().find((p) => p.id === 'bigotes');
    f.targetName = 'center';
    return { from: b.cell, person: near, to: b2.cell, dist: Math.max(Math.abs(b2.cell[0] - near[0]), Math.abs(b2.cell[1] - near[1])) };
  });
  check(`${label}: Bigotes (surly) gets up and moves away from a person next to him`, fled.skipped || fled.dist >= 2, JSON.stringify(fled));

  // ------------------------------------------------------------- the Pets menu (top bar): cards, camera, take home, adopt again
  await page.evaluate(() => { const E = window.__empires; E.ui.closeModal?.(true); E.ui.setSpeed(0); E.scene.rig.overview(); E.ui.renderHud(true); });
  await page.waitForTimeout(800);
  await page.waitForTimeout(300);
  await page.click('#hud-pets');
  await page.waitForTimeout(400);
  const menu = await page.evaluate(() => [...document.querySelectorAll('#pets-here .pet-card')].map((c) => ({ id: c.dataset.pet, mood: !!c.querySelector('[data-mood]'), doing: !!c.querySelector('[data-doing]'), acts: [...c.querySelectorAll('[data-act]')].map((b) => b.dataset.act).join(',') })));
  check(`${label}: the Pets menu shows a card per pet with mood, activity and actions`, menu.length === 4 && menu.every((m) => m.mood && m.doing && /^pet,call,(treat,play,)?see,follow,home$/.test(m.acts)), JSON.stringify(menu.map((m) => m.id + ':' + m.acts)));
  await page.click('.pet-card[data-pet="lucky"] [data-act="follow"]');
  await page.waitForTimeout(300);
  const fol = await page.evaluate(() => ({ follow: window.__empires.scene.followId, closed: !document.querySelector('.pets-menu') }));
  check(`${label}: «Seguir» makes the camera follow Lucky`, fol.follow === 'pet:lucky' && fol.closed, JSON.stringify(fol));
  await page.click('#hud-pets');
  await page.waitForTimeout(300);
  await page.click('.pet-card[data-pet="bigotes"] [data-act="home"]');
  await page.waitForTimeout(200);
  await page.click('.pet-card[data-pet="bigotes"] [data-act="home-yes"]');
  await page.waitForTimeout(300);
  const gone = await page.evaluate(() => ({ pets: window.__empires.game.state.office.pets.map((p) => p.id), shown: window.__empires.scene.petsSnapshot().map((p) => p.id) }));
  check(`${label}: «Llevar a casa» (confirmed) — Bigotes leaves the office and the screen`, !gone.pets.includes('bigotes') && !gone.shown.includes('bigotes') && gone.pets.length === 3, JSON.stringify(gone));
  // The menu stays open after taking a pet home, with that pet now among the ones to adopt.
  await page.click('#pets-away .pet-card[data-pet="bigotes"] [data-act="adopt"]');
  await page.waitForTimeout(400);
  const back = await page.evaluate(() => window.__empires.game.state.office.pets.map((p) => p.id));
  check(`${label}: … and can be adopted again from the menu`, back.length === 4 && back.includes('bigotes'), back.join(','));
  await page.evaluate(() => { const E = window.__empires; E.ui.closeModal?.(true); E.scene.rig.follow(null); });

  // ------------------------------------------------------------- furniture on a pet's spot: it ends up on free floor
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  await page.waitForTimeout(300);
  const moved = await page.evaluate(async () => {
    const E = window.__empires, g = E.game, s = g.state;
    const p = s.office.pets.find((x) => x.id === 'garfield');
    let r = { ok: false, error: 'none' };
    for (const defId of ['lamp_floor', 'side_table', 'book_stack', 'figure_shelf']) { r = g.dispatch({ type: 'buy_item', defId, x: p.x, z: p.z, rot: 0 }); if (r.ok) break; }
    E.ui.setSpeed(1);
    await new Promise((res) => setTimeout(res, 1500));
    E.ui.setSpeed(0);
    const fl = E.petFloor();
    const snap = E.scene.petsSnapshot().find((x) => x.id === 'garfield');
    const q = s.office.pets.find((x) => x.id === 'garfield');
    return { bought: r.ok, error: r.error, sim: [q.x, q.z], simFree: !!fl.free[q.x + q.z * fl.w], shown: snap.cell, shownSolid: !!fl.solid[snap.cell[0] + snap.cell[1] * fl.w] };
  });
  check(`${label}: a piece placed where Garfield was: he is on free floor (game and screen)`, moved.bought && moved.simFree && !moved.shownSolid, JSON.stringify(moved));

  // ------------------------------------------------------------- save and reload
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__empires.ui.saveNow?.() ?? window.__empires.save?.());
  const savedPets = await page.evaluate(() => JSON.stringify(window.__empires.game.state.office.pets));
  const exported = await page.evaluate(() => window.__empires.saveText());
  await page.goto(`${base}/?debug&seed=61`);
  await page.waitForTimeout(1800);
  if (await page.$('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(1200); }
  const reloaded = await page.evaluate(() => JSON.stringify(window.__empires.game.state.office.pets));
  const shownAfter = await snap(page);
  check(`${label}: after saving and reloading, the four pets are where they were`, reloaded === savedPets && shownAfter.length === 4, reloaded === savedPets ? '' : `${savedPets} vs ${reloaded}`);
  const sameCells = shownAfter.every((p) => { const s = JSON.parse(savedPets).find((q) => q.id === p.id); return s && s.x === p.cell[0] && s.z === p.cell[1]; });
  check(`${label}: … and shown exactly there`, sameCells, shownAfter.map((p) => `${p.id}@${p.cell}`).join(' '));

  // ------------------------------------------------------------- export → import on another «device» (a fresh context)
  const file = path.join(out, `${label}-pets.empires`);
  fs.writeFileSync(file, exported);
  const ctx2 = await browser.newContext({ ...ctxOpts });
  const p2 = await ctx2.newPage();
  await p2.addInitScript(SAVE_READER);
  p2.on('pageerror', (e) => errors.push(`device2: ${e.message}`));
  await p2.goto(base); // a new browser context: empty storage, the title screen
  await p2.waitForSelector('#title', { timeout: 10000 }).catch(() => {});
  let imported = null;
  if (await p2.isVisible('#title-load')) {
    await p2.click('#title-load');
    await p2.waitForSelector('#load-import', { timeout: 6000 }).catch(() => {});
    const chooser = p2.waitForEvent('filechooser', { timeout: 8000 });
    await p2.click('#load-import');
    await (await chooser).setFiles(file);
    await p2.waitForSelector('#hud-menu', { timeout: 15000 }).catch(() => {});
    await p2.waitForTimeout(1200);
    // What the game on this «device» now keeps (its own save, written by the real import).
    imported = await p2.evaluate(() => { try { return __readSave('empires.save.auto').state.office.pets ?? null; } catch { return null; } });
  }
  check(`${label}: a file exported here and imported in another browser brings the four pets`, !!imported && JSON.stringify(imported) === JSON.stringify(JSON.parse(exported).state.office.pets), imported ? imported.map((p) => p.id).join(',') : 'no import button / no pets');
  await ctx2.close();

  await page.evaluate(() => window.__empires.ui.setSpeed(1));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, `${label}-pets.png`) });
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/** Frame cost with many Empirians, without and with the four pets (CPU time of the scene update). */
async function perf(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  const page = await ctx.newPage();
  await page.addInitScript(SAVE_READER);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=61&stress=24`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.game.state.company.money = 50000; E.ui.setSpeed(1); });
  const measure = () => page.evaluate(() => {
    const sc = window.__empires.scene;
    let t = 1000;
    for (let i = 0; i < 20; i++) sc.update(1 / 60, (t += 1 / 60), 1, false);
    const a = performance.now();
    for (let i = 0; i < 240; i++) sc.update(1 / 60, (t += 1 / 60), 1, true);
    return (performance.now() - a) / 240;
  });
  await page.waitForTimeout(1500);
  const without = await measure();
  await page.evaluate(() => { const g = window.__empires.game; for (const pet of ['nico', 'lucky', 'bigotes', 'garfield']) g.dispatch({ type: 'adopt_pet', pet }); });
  await page.waitForTimeout(1500);
  const withPets = await measure();
  const actors = await page.evaluate(() => window.__empires.scene.actors.size);
  check(`performance: ${actors} Empirians + 4 pets — frame cost ${withPets.toFixed(2)} ms vs ${without.toFixed(2)} ms without pets`, withPets <= without * 1.35 + 1.5, '');
  check('performance: no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'laptop', { viewport: { width: 1366, height: 800 } }, false);
  await run(browser, 'phone', { viewport: { width: 440, height: 956 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }, true);
  await perf(browser);
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} passed`);
  process.exit(failed ? 1 : 0);
})();
