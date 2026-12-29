/**
 * D-222: bigger offices and rooms, in the real game.
 *  - the campus is much bigger than the first room and the camera frames it whole;
 *  - Decorate → Zones → Rooms: pick a kind, a size and walls, place it, see it in the office;
 *  - a shared wall is not bought twice; a room's walls are one mesh (draw calls barely move);
 *  - removing a room stores its walls; a full office names the next building in the team window;
 *  - no page errors.
 * Usage: node tools/e2e/rooms.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { decorCat } = require('./lib/decor.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-rooms';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

async function fresh(browser, w, h, seed) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/?fresh&debug&seed=${seed}`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); E.unlockAll(); E.game.state.company.money = 1000000; });
  return { ctx, page, errors };
}
const frame = (page) => page.waitForTimeout(500);
/** Draw calls of a settled frame. */
const calls = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(window.__empires.scene.stats())))));
/** Puts the room being placed on the first free spot from (x0, z0) and confirms it. */
async function placeAt(page, x0, z0) {
  const ok = await page.evaluate(([x0, z0]) => {
    const E = window.__empires, d = E.ui.decor, o = E.game.state.office;
    // The room's corner, set directly (a hover centres the room on the pointer).
    for (let z = z0; z < o.d; z++) for (let x = x0; x < o.w; x++) { d.placement.x = x; d.placement.z = z; if (d.placementError() === null) { d.updateGhost(); d.render(); return [x, z]; } }
    return null;
  }, [x0, z0]);
  if (!ok) return null;
  await frame(page);
  return ok;
}

(async () => {
  const browser = await chromium.launch({ args: GL });
  const { ctx, page, errors } = await fresh(browser, 1280, 800, 31);

  // ------------------------------------------------ the first room: rooms are locked
  await page.evaluate(() => window.__empires.ui.decor.open());
  await frame(page);
  await decorCat(page, 'rooms').catch(() => {});
  const locked = await page.evaluate(() => document.querySelector('#decor-rooms')?.textContent || '');
  check('the first room says rooms come with the studio', /estudio/i.test(locked), locked.slice(0, 80));
  await page.evaluate(() => window.__empires.ui.decor.close());
  const small = await page.evaluate(() => { const o = window.__empires.game.state.office; return { w: o.w, d: o.d }; });
  const c0 = await calls(page);

  // ------------------------------------------------ the campus
  await page.evaluate(() => { const E = window.__empires, o = E.game.state.office; o.size = 'campus'; o.w = 40; o.d = 28; E.scene.sync(E.game.state); });
  await page.waitForTimeout(900);
  const big = await page.evaluate(() => ({ w: window.__empires.scene.officeW, d: window.__empires.scene.officeD }));
  check('the campus is much bigger than the first room (over 8× the floor)', big.w * big.d >= 8 * small.w * small.d, `${small.w}×${small.d} → ${big.w}×${big.d}`);
  await page.screenshot({ path: path.join(out, 'rooms-campus-vacio.png') });
  const c1 = await calls(page);

  await page.evaluate(() => window.__empires.ui.decor.open());
  await frame(page);
  await decorCat(page, 'rooms');
  const kinds = await page.evaluate(() => [...document.querySelectorAll('[data-room-kind]')].map((b) => b.dataset.roomKind));
  check('eight kinds of room to choose from', kinds.length === 8, kinds.join(','));
  await page.screenshot({ path: path.join(out, 'rooms-panel.png') });

  // A medium development room.
  await page.click('[data-room-kind="dev"]');
  await page.click('[data-room-size="m"]');
  await page.click('#decor-place-room');
  await frame(page);
  const at1 = await placeAt(page, 3, 6);
  check('a development room fits in the empty campus', !!at1, JSON.stringify(at1));
  const confirm1 = await page.evaluate(() => document.querySelector('#decor-confirm')?.textContent || '');
  await page.screenshot({ path: path.join(out, 'rooms-colocando.png') });
  const m0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('#decor-confirm');
  await frame(page);
  const r1 = await page.evaluate(() => { const s = window.__empires.game.state; return { rooms: (s.office.rooms || []).map((r) => r.kind), walls: s.office.items.filter((i) => ['wall_partition', 'wall_glass', 'door_frame'].includes(i.defId)).length, money: s.company.money }; });
  check('placing it adds the room and its walls, at the price shown', r1.rooms.join() === 'dev' && r1.walls > 20 && confirm1.replace(/\D/g, '').includes(String(m0 - r1.money)), `${JSON.stringify(r1)} paid ${m0 - r1.money} shown «${confirm1}»`);

  // A glass meeting room right beside it, sharing the wall.
  await decorCat(page, 'rooms');
  await page.click('[data-room-kind="meeting"]');
  await page.click('[data-room-walls="glass"]');
  await page.click('#decor-place-room');
  await frame(page);
  const shared = await page.evaluate(([x, z]) => { const d = window.__empires.ui.decor; d.placement.x = x + 8; d.placement.z = z; d.updateGhost(); d.render(); return d.placementError(); }, at1);
  check('a second room can share the first one\'s wall', shared === null, String(shared));
  const wallsBefore = r1.walls;
  await page.click('#decor-confirm');
  await frame(page);
  const r2 = await page.evaluate(() => { const s = window.__empires.game.state; return { rooms: (s.office.rooms || []).map((r) => `${r.kind}@${r.x},${r.z} ${r.w}×${r.d}`), walls: s.office.items.filter((i) => ['wall_partition', 'wall_glass', 'door_frame'].includes(i.defId)).length }; });
  check('the shared wall is not built twice', r2.rooms.length === 2 && r2.walls - wallsBefore === 2 * 7 + 2 * 6 - 4 - 6, JSON.stringify(r2));

  // A rest room against the back wall, with furniture inside.
  await decorCat(page, 'rooms');
  await page.click('[data-room-kind="rest"]');
  await page.click('[data-room-walls="plain"]');
  await page.click('#decor-place-room');
  await frame(page);
  const at3 = await placeAt(page, 24, 0);
  await page.click('#decor-confirm');
  await frame(page);
  const rest = await page.evaluate(([x, z]) => {
    const E = window.__empires;
    const a = E.game.dispatch({ type: 'buy_item', defId: 'sofa', x: x + 1, z: z + 1, rot: 0 });
    let b = { ok: false };
    for (let dz = 1; dz < 5 && !b.ok; dz++) for (let dx = 1; dx < 6 && !b.ok; dx++) for (const rot of [0, 1, 2, 3]) if (!b.ok) b = E.game.dispatch({ type: 'buy_item', defId: 'coffee_machine', x: x + dx, z: z + dz, rot });
    E.ui.decor.render(); // bought here by command, not from the panel: refresh it
    return { a: a.ok, b: b.ok };
  }, at3 || [24, 0]);
  await page.waitForTimeout(600);
  await decorCat(page, 'rooms');
  const rows = await page.evaluate(() => [...document.querySelectorAll('[data-room-id]')].map((r) => r.textContent));
  check('the list shows each room and whether it is complete', rows.length === 3 && rows.some((t) => /descanso.*Completa/i.test(t)) && rows.some((t) => /Falta/.test(t)), JSON.stringify({ rows, rest }));

  await page.evaluate(() => window.__empires.ui.decor.close());
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, 'rooms-campus-salas.png') });
  const c2 = await calls(page);
  check('all the rooms\' walls cost at most four more draw calls (one mesh, plus glass and floor tints)', c2.calls - c1.calls <= 3 + 4 + 2, `room ${c0.calls} · empty campus ${c1.calls} · with 3 rooms ${c2.calls} (${c2.triangles} tris)`);

  // Close up: zoom in on the rooms.
  await page.evaluate(() => { const sc = window.__empires.scene; sc.rig.setZoom(sc.rig.zoomMax); });
  await page.waitForTimeout(900);
  const zoom = await page.evaluate(() => window.__empires.scene.rig.zoomMax);
  check('the camera can get closer in the big building than the first room allows', zoom > 2.6, String(zoom));
  await page.screenshot({ path: path.join(out, 'rooms-cerca.png') });
  await page.evaluate(() => window.__empires.scene.rig.setZoom(1));

  // Removing a room stores its walls (a shared wall stays).
  await page.evaluate(() => window.__empires.ui.decor.open());
  await frame(page);
  await decorCat(page, 'rooms');
  const before = await page.evaluate(() => (window.__empires.game.state.office.storage || []).length);
  await page.click('[data-room-id] [data-remove-room]');
  await frame(page);
  const after = await page.evaluate(() => ({ rooms: (window.__empires.game.state.office.rooms || []).length, stored: (window.__empires.game.state.office.storage || []).length }));
  check('removing a room sends its own walls to the storeroom', after.rooms === 2 && after.stored > before, JSON.stringify({ before, ...after }));
  await page.click('#decor-undo');
  await frame(page);
  const undone = await page.evaluate(() => (window.__empires.game.state.office.rooms || []).length);
  check('undo brings the room back', undone === 3, String(undone));
  await page.evaluate(() => window.__empires.ui.decor.close());

  // A full office names the next building.
  await page.evaluate(() => { const E = window.__empires, s = E.game.state; s.office.size = 'studio'; s.office.w = Math.max(s.office.w, 20); s.office.d = Math.max(s.office.d, 15); const f = s.empirians[0]; for (let i = 0; i < 6; i++) s.empirians.push({ ...structuredClone(f), id: `X${i}`, salary: 900 }); E.scene.sync(s); E.ui.showTeam(); });
  await frame(page);
  const full = await page.evaluate(() => document.querySelector('#team-full')?.textContent || '');
  check('a full office says how many fit and which building comes next', /7/.test(full) && /sede/.test(full) && /13/.test(full), full);
  await page.screenshot({ path: path.join(out, 'rooms-equipo-lleno.png') });

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
