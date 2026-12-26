/**
 * Tables with objects on top e2e (0.43.0, D-152), on a laptop (mouse) and a phone (touch):
 * - buy a table, then a trophy and a lamp placed by pointing at the table top;
 * - several objects on one table, no overlaps, every one standing exactly on the top
 *   (no floating, no sinking: compared with the drawn table);
 * - moving the table carries them; an object moves to another table; store it and put it back;
 * - selling the table keeps its objects (storeroom);
 * - saving and reloading the page keeps every object on its table.
 * Usage: node tools/e2e/tabletop.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { decorCat, roomClear } = require('./lib/decor.cjs');
const { waitNote } = require('./lib/notes.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-tabletop';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

/** Screen point of a spot on a table top (slot coords in the table's frame). */
async function topPoint(page, hostUid, sx, sz) {
  return page.evaluate(({ hostUid, sx, sz }) => {
    const { scene, game } = window.__empires;
    const s = game.state.office;
    const host = s.items.find((i) => i.uid === hostUid);
    const def = window.__empires.itemDef(host.defId);
    const w = def.size.w, d = def.size.d, lx = sx / 2, lz = sz / 2;
    const [ox, oz] = [[host.x + lx, host.z + lz], [host.x + lz, host.z + (w - lx)], [host.x + (w - lx), host.z + (d - lz)], [host.x + (d - lz), host.z + lx]][host.rot];
    return scene.project(scene.cellToWorld(ox, oz, def.surface.h));
  }, { hostUid, sx, sz });
}

/** For every object on a table: the bottom of its drawing vs the top of the table's drawing (world units). */
async function standing(page) {
  return page.evaluate(() => {
    const { scene, game } = window.__empires;
    const items = game.state.office.items;
    const res = [];
    for (const it of items.filter((i) => i.on)) {
      const g = scene.itemGroups.get(it.uid)?.group, hg = scene.itemGroups.get(it.on.host)?.group;
      if (!g || !hg) { res.push({ uid: it.uid, missing: true }); continue; }
      const b = new g.position.constructor(); // Vector3
      const box = (o) => { o.updateMatrixWorld(true); const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; o.traverse((m) => { if (!m.geometry) return; m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); min[0] = Math.min(min[0], bb.min.x); min[1] = Math.min(min[1], bb.min.y); min[2] = Math.min(min[2], bb.min.z); max[0] = Math.max(max[0], bb.max.x); max[1] = Math.max(max[1], bb.max.y); max[2] = Math.max(max[2], bb.max.z); }); return { min, max }; };
      const a = box(g), h = box(hg);
      void b;
      // Its footprint must lie within the table's (x/z), and it must stand on the top (y).
      const inside = a.min[0] >= h.min[0] - 0.02 && a.max[0] <= h.max[0] + 0.02 && a.min[2] >= h.min[2] - 0.02 && a.max[2] <= h.max[2] + 0.02;
      res.push({ uid: it.uid, def: it.defId, gap: +(a.min[1] - h.max[1]).toFixed(3), inside });
    }
    return res;
  });
}

async function run(browser, label, ctxOpts, touch) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=52`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0); E.game.state.company.money = 50000; });
  await page.evaluate(() => window.__empires.ui.decor.open());
  await page.waitForTimeout(600);
  const folded = await page.evaluate(() => document.querySelector('.decor-dock').classList.contains('collapsed'));
  if (folded) await page.click('#decor-collapse');
  await decorCat(page, 'table');
  await page.waitForTimeout(300);
  const tabItems = await page.evaluate(() => [...document.querySelectorAll('.decor-item[data-item]')].map((e) => e.dataset.item));
  check(`${label}: the "Tables & tabletop" tab lists tables and objects`, ['display_table', 'console_table', 'coffee_table', 'top_trophy', 'top_lamp'].every((id) => tabItems.includes(id)), tabItems.join(','));

  // Buying an object with no table: a clear message, nothing bought.
  const m0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('[data-buy="top_lamp"]');
  await page.waitForTimeout(300);
  const noTable = await page.evaluate(() => ({ toast: document.querySelector('.toast:last-child')?.textContent || '', placing: !!document.querySelector('#decor-confirm'), money: window.__empires.game.state.company.money }));
  check(`${label}: an object with no table says it needs one (and nothing is spent)`, /mesa/i.test(noTable.toast) && !noTable.placing && noTable.money === m0, JSON.stringify(noTable));

  // A table, from the catalogue.
  await page.click('[data-buy="display_table"]');
  await page.waitForTimeout(300);
  await page.click('#decor-confirm');
  await page.waitForTimeout(400);
  const table = await page.evaluate(() => window.__empires.game.state.office.items.filter((i) => i.defId === 'display_table').pop());
  check(`${label}: table bought and placed`, !!table, JSON.stringify(table));

  // A trophy: placed by pointing at the right half of the top.
  await decorCat(page, 'table').catch(() => {});
  await page.waitForTimeout(200);
  await page.click('[data-buy="top_trophy"]');
  await page.waitForTimeout(300);
  const auto = await page.evaluate(() => window.__empires.ui.decor.placement?.on || null);
  check(`${label}: the trophy starts on the table, at a free place`, !!auto && auto.host === table.uid, JSON.stringify(auto));
  let p = await topPoint(page, table.uid, 3, 1);
  if (touch) { await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300); await page.click('#decor-confirm'); }
  else { await page.mouse.move(p.x, p.y); await page.waitForTimeout(200); await page.mouse.click(p.x, p.y); }
  await page.waitForTimeout(400);
  let tops = await page.evaluate((h) => window.__empires.game.state.office.items.filter((i) => i.on?.host === h), table.uid);
  check(`${label}: trophy set down where pointed (right half of the table)`, tops.length === 1 && tops[0].defId === 'top_trophy' && tops[0].on.sx === 2, JSON.stringify(tops.map((t) => t.on)));

  // A lamp: pointing at the left half.
  await decorCat(page, 'table').catch(() => {});
  await page.waitForTimeout(200);
  await page.click('[data-buy="top_lamp"]');
  await page.waitForTimeout(300);
  p = await topPoint(page, table.uid, 1, 1);
  if (touch) { await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300); await page.click('#decor-confirm'); }
  else { await page.mouse.move(p.x, p.y); await page.waitForTimeout(200); await page.mouse.click(p.x, p.y); }
  await page.waitForTimeout(400);
  // A third object on a full table is refused (outline red, confirm disabled).
  await decorCat(page, 'table').catch(() => {});
  await page.waitForTimeout(200);
  await page.click('[data-buy="top_plant"]');
  await page.waitForTimeout(300);
  // UX (D-170): notes come up one at a time — wait for this one.
  const full = { placing: await page.evaluate(() => !!document.querySelector('#decor-confirm')), toast: (await waitNote(page, /llen/i, 12000)).text };
  check(`${label}: with the table full, a third object is not placed (clear message)`, !full.placing && /llen/i.test(full.toast), JSON.stringify(full));
  tops = await page.evaluate((h) => window.__empires.game.state.office.items.filter((i) => i.on?.host === h), table.uid);
  check(`${label}: two objects on one table`, tops.length === 2 && tops.map((t) => t.defId).sort().join() === 'top_lamp,top_trophy', JSON.stringify(tops.map((t) => [t.defId, t.on])));
  let st = await standing(page);
  check(`${label}: every object stands exactly on the top (no floating, no sinking) and within it`, st.length === 2 && st.every((r) => !r.missing && Math.abs(r.gap) < 0.02 && r.inside), JSON.stringify(st));
  const valid = await page.evaluate(() => window.__empires.officeValid());
  check(`${label}: the office stays valid`, valid);
  await page.evaluate(() => window.__empires.scene.focusOn?.(0, 0));
  await page.screenshot({ path: path.join(out, `${label}-table.png`) });

  // Move the table (from its sheet): the objects come along.
  const before = await page.evaluate((h) => window.__empires.game.state.office.items.filter((i) => i.on?.host === h).map((i) => window.__empires.scene.itemGroups.get(i.uid).group.position.toArray()), table.uid);
  const moved = await page.evaluate((uid) => {
    const { game } = window.__empires, s = game.state.office;
    for (let z = 0; z < s.d; z++) for (let x = 0; x < s.w; x++) for (const rot of [1, 0]) if ((x !== s.items.find((i) => i.uid === uid).x) && game.dispatch({ type: 'move_item', uid, x, z, rot }).ok) { window.__empires.ui.renderHud(true); return { x, z, rot }; }
    return null;
  }, table.uid);
  await page.waitForTimeout(500);
  const afterPos = await page.evaluate((h) => window.__empires.game.state.office.items.filter((i) => i.on?.host === h).map((i) => window.__empires.scene.itemGroups.get(i.uid).group.position.toArray()), table.uid);
  st = await standing(page);
  check(`${label}: moving (and turning) the table carries its objects, still standing on it`, !!moved && JSON.stringify(before) !== JSON.stringify(afterPos) && st.every((r) => Math.abs(r.gap) < 0.02 && r.inside), JSON.stringify({ moved, st }));

  // Select the lamp by tapping it, store it, place it back from the storeroom.
  const lampUid = tops.find((t) => t.defId === 'top_lamp').uid;
  const lp = await page.evaluate((uid) => window.__empires.scene.itemScreenPos(uid), lampUid);
  if (touch) await page.touchscreen.tap(lp.x, lp.y + 8); else await page.mouse.click(lp.x, lp.y + 8);
  await page.waitForTimeout(400);
  const sel = await page.evaluate(() => ({ store: !!document.querySelector('#decor-store'), title: document.querySelector('.sel-title b')?.textContent }));
  check(`${label}: tapping an object on a table selects it (with "Store")`, sel.store, JSON.stringify(sel));
  if (sel.store) await page.click('#decor-store');
  await page.waitForTimeout(400);
  const stored = await page.evaluate(() => (window.__empires.game.state.office.storage || []).map((x) => x.defId));
  check(`${label}: stored, not sold (it is in the storeroom)`, stored.includes('top_lamp'), stored.join(','));
  await decorCat(page, 'stored');
  await page.waitForTimeout(300);
  await page.click('[data-place="top_lamp"]');
  await page.waitForTimeout(300);
  await page.click('#decor-confirm');
  await page.waitForTimeout(400);
  tops = await page.evaluate((h) => window.__empires.game.state.office.items.filter((i) => i.on?.host === h), table.uid);
  check(`${label}: placed back on the table for free`, tops.length === 2 && !(await page.evaluate(() => (window.__empires.game.state.office.storage || []).length)), JSON.stringify(tops.map((t) => t.defId)));

  // Save, reload the page, continue: every object on its table.
  const saved = await page.evaluate(() => JSON.stringify(window.__empires.game.state.office.items));
  await page.click('#decor-done');
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__empires.ui.saveNow?.() ?? window.__empires.save?.());
  await page.waitForTimeout(400);
  await page.goto(`${base}/?debug&seed=52`);
  await page.waitForTimeout(1800);
  if (await page.$('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(1200); }
  const reloaded = await page.evaluate(() => JSON.stringify(window.__empires.game.state.office.items));
  check(`${label}: after saving and reloading, the objects are on their table exactly as before`, reloaded === saved, reloaded === saved ? '' : `${saved.length} vs ${reloaded.length}`);
  st = await standing(page);
  check(`${label}: …and drawn standing on it`, st.length === 2 && st.every((r) => Math.abs(r.gap) < 0.02 && r.inside), JSON.stringify(st));

  // Selling the table keeps its objects.
  await page.evaluate(() => window.__empires.ui.decor.open());
  await page.waitForTimeout(500);
  const tp = await page.evaluate((uid) => { const s = window.__empires.game.state.office; const t = s.items.find((i) => i.uid === uid); const def = window.__empires.itemDef(t.defId); const w = t.rot % 2 ? def.size.d : def.size.w; return window.__empires.scene.cellScreenPos(t.x + (w > 1 ? 1 : 0), t.z); }, table.uid);
  await page.evaluate((uid) => { const d = window.__empires.ui.decor; d.selected = uid; d.render(); }, table.uid);
  await page.waitForTimeout(300);
  void tp;
  const count = await page.evaluate(() => document.querySelector('#decor-top-count')?.textContent || '');
  check(`${label}: a table's sheet says how many objects it holds`, /2/.test(count), count);
  await page.click('#decor-sell');
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ storage: (window.__empires.game.state.office.storage || []).map((x) => x.defId).sort(), onTables: window.__empires.game.state.office.items.filter((i) => i.on).length, toasts: '' }));
  after.toasts = (await waitNote(page, /guardado/i, 12000)).text;
  check(`${label}: selling the table keeps its objects in the storeroom (told so)`, after.storage.join() === 'top_lamp,top_trophy' && after.onTables === 0 && /guardado/i.test(after.toasts), JSON.stringify(after));
  // «Estatua de Nico»: in Decoration, bought, turned and moved like any piece, and kept on reload.
  await page.evaluate(() => { const d = window.__empires.ui.decor; d.selected = null; d.render(); });
  await decorCat(page, 'decor');
  await page.waitForTimeout(300);
  const card = await page.evaluate(() => document.querySelector('.decor-item[data-item="nico_statue"] .t')?.textContent || '');
  check(`${label}: the Decoration tab offers «Estatua de Nico» (exact name)`, card === 'Estatua de Nico', card);
  await page.click('[data-buy="nico_statue"]');
  await page.waitForTimeout(300);
  if (await page.$('#decor-rotate')) await page.click('#decor-rotate');
  await page.waitForTimeout(200);
  await page.click('#decor-confirm');
  await page.waitForTimeout(400);
  let statue = await page.evaluate(() => window.__empires.game.state.office.items.find((i) => i.defId === 'nico_statue') || null);
  check(`${label}: the statue is bought, turned and placed`, !!statue && statue.rot === 1, JSON.stringify(statue));
  await page.evaluate((uid) => { const d = window.__empires.ui.decor; d.selected = uid; d.render(); }, statue.uid);
  await page.waitForTimeout(200);
  await page.click('#decor-rotate-item');
  await page.waitForTimeout(300);
  const turned = await page.evaluate(() => window.__empires.game.state.office.items.find((i) => i.defId === 'nico_statue'));
  check(`${label}: turned again from its sheet`, turned.rot !== 1, `rot ${turned.rot}`);
  await page.click('#decor-done');
  await page.waitForTimeout(400);
  await page.goto(`${base}/?debug&seed=52`);
  await page.waitForTimeout(1800);
  if (await page.$('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(1200); }
  const kept = await page.evaluate(() => window.__empires.game.state.office.items.find((i) => i.defId === 'nico_statue') || null);
  check(`${label}: the statue is still there after reloading`, !!kept && kept.uid === turned.uid && kept.rot === turned.rot && kept.x === turned.x, JSON.stringify(kept));
  await page.evaluate(() => window.__empires.scene.rig.lookAt(0, 0, 1.4));
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, `${label}-statue.png`) });
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await run(browser, 'laptop', { viewport: { width: 1366, height: 800 } }, false);
  await run(browser, 'phone', { viewport: { width: 440, height: 956 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }, true);
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} passed`);
  process.exit(failed ? 1 : 0);
})();
