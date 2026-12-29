/**
 * Pet care e2e (0.44.0, D-155), on a laptop (mouse) and a phone (touch):
 * - Decoration ▸ Pets sells nine things (toys, beds, bowls); bought through the normal placement
 *   flow, they land on free floor, one per cell, and nobody's path changes;
 * - with the world running, the pets use them on their own (a toy, a bowl, a bed that fits),
 *   never inside furniture, never two on one cell; a toy moves while it is played with;
 * - the Pets menu: bond, favourites, «Premio» (begging and munching; once a week), «Jugar» (off to a
 *   toy it likes); Bigotes still ignores being called; a favourite person shows on the card;
 * - a solid piece cannot go on a toy; a ready-made layout keeps every thing on free floor;
 * - saving and reloading keeps the things, fondness, favourites and today's treat; a file exported
 *   here and imported in a fresh browser context brings it all; a 0.43 save (schema 14) opens;
 * - performance: many Empirians, the four pets and their nine things.
 * Usage: node tools/e2e/petcare.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { decorCat, roomClear } = require('./lib/decor.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const fs = require('fs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-petcare';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const IDS = ['nico', 'lucky', 'bigotes', 'garfield'];
const THINGS = ['pet_ball', 'pet_rope', 'pet_mouse', 'pet_yarn', 'pet_bed_small', 'pet_bed_large', 'pet_bed_cat', 'pet_bowl_food', 'pet_bowl_water'];
const snap = (page) => page.evaluate(() => window.__empires.scene.petsSnapshot());

async function start(page, url) {
  await page.goto(url);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0); E.game.state.company.money = 50000; E.game.state.eventLog.lastDay = 1e9; });
}

async function run(browser, label, ctxOpts, touch) {
  const ctx = await browser.newContext({ ...ctxOpts, acceptDownloads: true });
  const page = await ctx.newPage();
  await page.addInitScript(SAVE_READER);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page, `${base}/?fresh&debug&seed=73`);
  await page.evaluate(() => { const g = window.__empires.game; for (const pet of ['nico', 'lucky', 'bigotes', 'garfield']) g.dispatch({ type: 'adopt_pet', pet }); });

  // ------------------------------------------------------------- buy the nine things through the catalogue
  await page.evaluate(() => window.__empires.ui.decor.open());
  await page.waitForTimeout(600);
  if (await page.evaluate(() => document.querySelector('.decor-dock').classList.contains('collapsed'))) await page.click('#decor-collapse');
  await decorCat(page, 'pets');
  await page.waitForTimeout(300);
  const listed = await page.evaluate(() => [...document.querySelectorAll('#decor-pet-things [data-item]')].map((e) => ({ id: e.dataset.item, chip: e.querySelector('[data-for]')?.textContent ?? '' })));
  check(`${label}: Decoration ▸ Pets sells the nine things, each saying who it is for`, THINGS.every((id) => listed.some((l) => l.id === id && l.chip)), listed.map((l) => `${l.id}:${l.chip}`).join(' '));
  const solidBefore = await page.evaluate(() => window.__empires.petFloor().solid.reduce((a, b) => a + b, 0));
  for (const id of THINGS) {
    await page.click(`#decor-pet-things [data-buy="${id}"]`);
    await page.waitForTimeout(250);
    await page.click('#decor-confirm');
    await page.waitForTimeout(300);
    if (!(await page.evaluate(() => !!document.querySelector('#decor-pet-things')))) { await decorCat(page, 'pets').catch(() => {}); await page.waitForTimeout(200); }
  }
  const placed = await page.evaluate(() => {
    const E = window.__empires, s = E.game.state, fl = E.petFloor();
    const items = s.office.items.filter((i) => E.itemDef(i.defId).layer === 'pet');
    return { ids: items.map((i) => i.defId), cells: items.map((i) => i.x + i.z * s.office.w), onSolid: items.filter((i) => fl.solid[i.x + i.z * s.office.w]).length, solid: fl.solid.reduce((a, b) => a + b, 0) };
  });
  check(`${label}: all nine placed with the normal placement flow, one per cell, none on furniture`, THINGS.every((id) => placed.ids.includes(id)) && new Set(placed.cells).size === placed.cells.length && placed.onSolid === 0, placed.ids.join(','));
  check(`${label}: … and nobody's way is blocked (the walkable map is unchanged)`, placed.solid === solidBefore, `${solidBefore} → ${placed.solid} blocked cells`);
  // A piece of furniture cannot go on top of a toy.
  const onToy = await page.evaluate(() => { const E = window.__empires, s = E.game.state; const b = s.office.items.find((i) => i.defId === 'pet_ball'); return E.game.dispatch({ type: 'buy_item', defId: 'plant_small', x: b.x, z: b.z, rot: 0 }); });
  check(`${label}: a plant cannot be placed on the ball`, !onToy.ok, onToy.error);
  await page.click('#decor-done');
  await page.waitForTimeout(400);

  // ------------------------------------------------------------- they use them, on their own
  await page.evaluate(() => window.__empires.ui.setSpeed(3));
  const fl = await page.evaluate(() => window.__empires.petFloor());
  const used = Object.fromEntries(IDS.map((id) => [id, new Set()]));
  let bad = [], shared = [], toysMoved = false, bedLift = false;
  for (let i = 0; i < 160; i++) {
    const sn = await snap(page);
    const still = sn.filter((p) => !p.moving);
    for (const p of sn) {
      if (fl.solid[p.cell[0] + p.cell[1] * fl.w]) bad.push(`${p.id}@${p.cell}`);
      if (!p.moving && p.item && (p.act === 'toy' || p.act === 'eat' || p.act === 'sleep' || p.act === 'rest')) used[p.id].add(`${p.act}`);
      if (!p.moving && p.item && (p.act === 'sleep' || p.act === 'rest') && p.bed > 0) bedLift = true;
    }
    for (let a = 0; a < still.length; a++) for (let b = a + 1; b < still.length; b++) if (still[a].cell.join() === still[b].cell.join()) shared.push(`${still[a].id}+${still[b].id}@${still[a].cell}`);
    if (!toysMoved) toysMoved = (await page.evaluate(() => window.__empires.scene.activeToys().length)) > 0;
    if (IDS.every((id) => used[id].size >= 2) && toysMoved && bedLift && i > 40) break;
    await page.waitForTimeout(250);
  }
  const uses = await page.evaluate(() => Object.fromEntries(window.__empires.game.state.office.pets.map((p) => [p.id, p.uses ?? {}])));
  for (const id of IDS) check(`${label}: ${id} uses its things on its own`, Object.keys(uses[id]).length >= 1, `${[...used[id]].join('/')} · ${JSON.stringify(uses[id])}`);
  check(`${label}: Lucky never uses the small bed (too small for him); the cats never touch dog toys`, !uses.lucky.pet_bed_small && !uses.bigotes.pet_ball && !uses.garfield.pet_rope, JSON.stringify(uses));
  check(`${label}: never inside furniture, never two pets on one cell`, !bad.length && !shared.length, `${bad.slice(0, 4).join(' ')} ${shared.slice(0, 4).join(' ')}`);
  check(`${label}: a toy moves while it is played with`, toysMoved);
  check(`${label}: a pet lying in a bed lies on the cushion`, bedLift);

  // ------------------------------------------------------------- the Pets menu: treat, play, bond, favourites
  await page.evaluate(() => { const E = window.__empires; E.ui.setSpeed(1); E.ui.renderHud(true); });
  await page.click('#hud-pets');
  await page.waitForTimeout(400);
  const cards = await page.evaluate(() => [...document.querySelectorAll('#pets-here .pet-card')].map((c) => ({ id: c.dataset.pet, bond: c.querySelector('[data-bond]')?.dataset.bond, acts: [...c.querySelectorAll('[data-act]')].map((b) => b.dataset.act).join(','), text: c.textContent })));
  check(`${label}: every card shows its bond and the quick actions (pet, call, treat, play, see)`, cards.length === 4 && cards.every((c) => c.bond && /pet,call,treat,play,see/.test(c.acts)), cards.map((c) => `${c.id}:${c.bond}`).join(' '));
  check(`${label}: the new temperaments read on the cards`, /juguetón/i.test(cards.find((c) => c.id === 'nico').text) && /muy cariñoso/i.test(cards.find((c) => c.id === 'lucky').text) && /arisco/i.test(cards.find((c) => c.id === 'bigotes').text) && /perezoso|tranquilo/i.test(cards.find((c) => c.id === 'garfield').text));
  // Clicked and read in the same instant (a game day lasts 3 s, and other expenses come and go).
  const tr = await page.evaluate(() => {
    const s = window.__empires.game.state, n = s.office.pets.find((p) => p.id === 'nico');
    const m0 = s.company.money, j0 = n.joy;
    document.querySelector('.pet-card[data-pet="nico"] [data-act="treat"]').click();
    return { paid: m0 - s.company.money, j0, j1: n.joy, btn: document.querySelector('.pet-card[data-pet="nico"] [data-act="treat"]')?.disabled };
  });
  let begged = false, munched = false, bone = false;
  for (let i = 0; i < 16; i++) {
    const r = await page.evaluate(() => ({ pose: window.__empires.scene.petsSnapshot().find((p) => p.id === 'nico').pose, icons: window.__empires.scene.bubbles.activeIcons() }));
    begged ||= r.pose === 'beg'; munched ||= r.pose === 'eat'; bone ||= r.icons.includes('bone');
    await page.waitForTimeout(200);
  }
  check(`${label}: «Premio»: Nico begs, munches (a bone shows), is happier; it cost 2 €`, begged && munched && bone && tr.j1 > tr.j0 && tr.paid === 2, `beg ${begged} eat ${munched} bone ${bone}; joy ${tr.j0} → ${tr.j1}; paid ${tr.paid}`);
  const again = await page.evaluate(() => ({ r: window.__empires.game.dispatch({ type: 'treat_pet', pet: 'nico' }), btn: document.querySelector('.pet-card[data-pet="nico"] [data-act="treat"]')?.disabled, label: document.querySelector('.pet-card[data-pet="nico"] [data-act="treat"]')?.textContent }));
  check(`${label}: … one a week (the button is off and says when; a second one is refused)`, tr.btn === true && again.btn === true && !again.r.ok && again.r.error === 'pet_treat_soon', again.label);
  // Play: Lucky goes to a toy he likes.
  await page.click('.pet-card[data-pet="lucky"] [data-act="play"]');
  let played = null;
  for (let i = 0; i < 40 && !played; i++) {
    await page.waitForTimeout(250);
    played = await page.evaluate(() => { const E = window.__empires; const l = E.scene.petsSnapshot().find((p) => p.id === 'lucky'); if (l.act !== 'toy' || !l.item) return null; return E.game.state.office.items.find((i) => i.uid === l.item)?.defId ?? null; });
  }
  const why = played ? '' : await page.evaluate(() => { const E = window.__empires, s = E.game.state, l = s.office.pets.find((p) => p.id === 'lucky'); return JSON.stringify({ playAt: l.playAt, tick: s.tick, speed: E.game.clock.speed, snap: E.scene.petsSnapshot().find((p) => p.id === 'lucky'), modal: !!document.querySelector('.modal'), toasts: [...document.querySelectorAll('.toast')].map((t) => t.textContent).join('|') }); });
  check(`${label}: «Jugar»: Lucky goes off to play with a toy he likes`, played === 'pet_rope' || played === 'pet_ball', `${played} ${why}`);
  // Bigotes, called: still not coming.
  await page.click('.pet-card[data-pet="bigotes"] [data-act="call"]');
  await page.waitForTimeout(1200);
  const big = await page.evaluate(() => window.__empires.scene.petsSnapshot().find((p) => p.id === 'bigotes').act);
  check(`${label}: Bigotes still ignores being called`, big !== 'visit', String(big));
  // A favourite person (as after a long time together) shows on the card.
  await page.evaluate(() => { const E = window.__empires, s = E.game.state; s.office.pets.find((p) => p.id === 'lucky').bonds = { [s.founderId]: 72 }; s.office.pets.find((p) => p.id === 'lucky').uses = { pet_rope: 6, pet_bed_large: 4 }; E.ui.showPets('lucky'); });
  await page.waitForTimeout(300);
  const lc = await page.evaluate(() => { const c = document.querySelector('.pet-card[data-pet="lucky"]'); return { bond: c.querySelector('[data-bond]').dataset.bond, favs: c.querySelector('[data-favs]')?.dataset.favs ?? '', text: c.textContent }; });
  check(`${label}: the card shows his favourite person and his favourite toy and bed`, lc.bond === 'best' && /pet_rope/.test(lc.favs) && /pet_bed_large/.test(lc.favs) && /Cuerda de juego/.test(lc.text) && /persona favorita/.test(lc.text), `${lc.bond} · ${lc.favs}`);
  await page.screenshot({ path: path.join(out, `${label}-menu.png`) });
  await page.evaluate(() => window.__empires.ui.closeModal?.(true));

  // ------------------------------------------------------------- a layout keeps them on free floor
  const lay = await page.evaluate(() => {
    const E = window.__empires, s = E.game.state;
    E.game.dispatch({ type: 'apply_layout', layout: 'walls' });
    const fl = E.petFloor();
    const items = s.office.items.filter((i) => E.itemDef(i.defId).layer === 'pet');
    const stored = (s.office.storage ?? []).filter((x) => E.itemDef(x.defId).layer === 'pet').length;
    return { n: items.length + stored, bad: items.filter((i) => !fl.free[i.x + i.z * s.office.w]).length, cells: new Set(items.map((i) => i.x + i.z * s.office.w)).size === items.length };
  });
  check(`${label}: after a ready-made layout every thing is on free floor (none lost)`, lay.n === 9 && lay.bad === 0 && lay.cells, JSON.stringify(lay));

  // ------------------------------------------------------------- close-up for the eye
  await page.evaluate(() => { const E = window.__empires, sc = E.scene; const s = E.game.state; const b = s.office.items.find((i) => i.defId === 'pet_bed_large'); const w = sc.cellToWorld(b.x + 0.5, b.z + 0.5); sc.rig.lookAt(w.x - sc.officeW * 0.25, w.z - sc.officeD * 0.25, 2.6); E.ui.setSpeed(1); });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(out, `${label}-closeup.png`) });

  // ------------------------------------------------------------- save and reload
  await page.evaluate(() => window.__empires.ui.setSpeed(0));
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__empires.saveNow());
  const saved = await page.evaluate(() => { const s = window.__empires.game.state; return JSON.stringify({ items: s.office.items.filter((i) => i.defId.startsWith('pet_')).map((i) => [i.defId, i.x, i.z]), pets: s.office.pets.map((p) => [p.id, p.bonds ?? null, p.uses ?? null, p.lastTreatDay ?? null]) }); });
  const exported = await page.evaluate(() => window.__empires.saveText());
  await page.goto(`${base}/?debug&seed=73`);
  await page.waitForTimeout(1800);
  if (await page.$('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(1200); }
  const reloaded = await page.evaluate(() => { const s = window.__empires.game.state; return JSON.stringify({ items: s.office.items.filter((i) => i.defId.startsWith('pet_')).map((i) => [i.defId, i.x, i.z]), pets: s.office.pets.map((p) => [p.id, p.bonds ?? null, p.uses ?? null, p.lastTreatDay ?? null]) }); });
  check(`${label}: after reloading: the things where they were, fondness, favourites and today's treat kept`, reloaded === saved, reloaded === saved ? '' : `${saved.slice(0, 120)} vs ${reloaded.slice(0, 120)}`);
  const dupes = await page.evaluate(() => { const s = window.__empires.game.state; const uids = s.office.items.map((i) => i.uid); return { items: uids.length - new Set(uids).size, pets: s.office.pets.length - new Set(s.office.pets.map((p) => p.id)).size }; });
  check(`${label}: no duplicates after loading`, dupes.items === 0 && dupes.pets === 0, JSON.stringify(dupes));

  // ------------------------------------------------------------- export → import in another «device» (a fresh context)
  const file = path.join(out, `${label}-petcare.empires`);
  fs.writeFileSync(file, exported);
  const imp = async (f) => {
    const ctx2 = await browser.newContext({ ...ctxOpts });
    const p2 = await ctx2.newPage();
    await p2.addInitScript(SAVE_READER);
    p2.on('pageerror', (e) => errors.push(`device2: ${e.message}`));
    await p2.goto(base);
    await p2.waitForSelector('#title', { timeout: 10000 }).catch(() => {});
    let st = null;
    if (await p2.isVisible('#title-load')) {
      await p2.click('#title-load');
      await p2.waitForSelector('#load-import', { timeout: 6000 }).catch(() => {});
      const chooser = p2.waitForEvent('filechooser', { timeout: 8000 });
      await p2.click('#load-import');
      await (await chooser).setFiles(f);
      await p2.waitForSelector('#hud-menu', { timeout: 15000 }).catch(() => {});
      await p2.waitForTimeout(1200);
      st = await p2.evaluate(() => { try { const j = __readSave('empires.save.auto'); return { schema: j.schemaVersion, state: j.state }; } catch { return null; } });
    }
    await ctx2.close();
    return st;
  };
  const got = await imp(file);
  const ex = JSON.parse(exported).state;
  const same = got && JSON.stringify(got.state.office.pets) === JSON.stringify(ex.office.pets) && JSON.stringify(got.state.office.items.filter((i) => i.defId.startsWith('pet_'))) === JSON.stringify(ex.office.items.filter((i) => i.defId.startsWith('pet_')));
  check(`${label}: exported here, imported in a fresh browser: pets, their things and their bonds arrive intact`, !!same, got ? `schema ${got.schema}` : 'no import');
  // A 0.43 save (schema 14: no bonds, no things) opens in this version.
  const old = JSON.parse(exported);
  old.schemaVersion = 14; old.gameVersion = '0.43.0'; old.state.schemaVersion = 14;
  old.state.office.items = old.state.office.items.filter((i) => !i.defId.startsWith('pet_'));
  for (const p of old.state.office.pets) { delete p.bonds; delete p.uses; delete p.treats; delete p.lastTreatDay; delete p.playAt; if (!['wander', 'explore', 'visit', 'play', 'rest', 'sleep', 'stretch'].includes(p.act)) p.act = 'rest'; }
  old.checksum = await page.evaluate((st) => window.__empires.checksum(JSON.stringify(st)), old.state);
  const oldFile = path.join(out, `${label}-old-0.43.empires`);
  fs.writeFileSync(oldFile, JSON.stringify(old));
  const got2 = await imp(oldFile);
  check(`${label}: a 0.43 save (schema 14) with pets opens and is upgraded (current schema, 19 since the bigger offices of D-222), pets intact`, !!got2 && got2.schema === 19 && got2.state.office.pets.length === 4 && got2.state.office.pets.every((p) => !p.bonds), got2 ? `schema ${got2.schema}, ${got2.state.office.pets.length} pets` : 'no import');

  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/** Frame cost with many Empirians, the four pets and their nine things. */
async function perf(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  const page = await ctx.newPage();
  await page.addInitScript(SAVE_READER);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page, `${base}/?fresh&debug&seed=73&stress=24`);
  await page.evaluate(() => window.__empires.ui.setSpeed(1));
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
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    for (const pet of ['nico', 'lucky', 'bigotes', 'garfield']) g.dispatch({ type: 'adopt_pet', pet });
    for (const defId of ['pet_ball', 'pet_rope', 'pet_mouse', 'pet_yarn', 'pet_bed_small', 'pet_bed_large', 'pet_bed_cat', 'pet_bowl_food', 'pet_bowl_water']) {
      let done = false;
      for (let z = 0; z < s.office.d && !done; z++) for (let x = 0; x < s.office.w && !done; x++) done = g.dispatch({ type: 'buy_item', defId, x, z, rot: 0 }).ok;
    }
  });
  await page.waitForTimeout(1500);
  const withPets = await measure();
  const info = await page.evaluate(() => ({ actors: window.__empires.scene.actors.size, things: window.__empires.game.state.office.items.filter((i) => i.defId.startsWith('pet_')).length }));
  check(`performance: ${info.actors} Empirians + 4 pets + ${info.things} things — ${withPets.toFixed(2)} ms per frame vs ${without.toFixed(2)} ms without`, withPets <= without * 1.35 + 1.5 && info.things === 9, '');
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
