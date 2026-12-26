/**
 * Block 3 of the owner's iPhone notes (D-203/D-206), decoration for touch:
 * 11. the room stays in view; a piece is dragged with the finger and lands where it is dropped;
 *     the free spots are shown; turn, store, sell and undo by hand;
 * 12. what new furniture does rises from where it lands (words, no numbers);
 * 13. ready-made zones: total price, the storeroom first, separate pieces afterwards;
 * 14. the guide's card never covers what it asks to tap (phone portrait and landscape, tablet, desktop).
 * Usage: node tools/e2e/b3.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { decorCat, roomClear } = require('./lib/decor.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-b3';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

async function fresh(browser, w, h, seed, opts = {}) {
  const touch = opts.touch !== false;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=${seed}`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  if (!opts.keepTutorial) await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); });
  return { ctx, page, errors };
}

/** A real finger drag (touch pointer events) from one point to another. */
async function fingerDrag(page, from, to, holdMs = 0, quick = false) {
  const cdp = await page.context().newCDPSession(page);
  const pt = (p) => [{ x: p.x, y: p.y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(from) });
  if (holdMs) await page.waitForTimeout(holdMs);
  // A quick swipe is a few big moves (a real flick crosses the 10 px threshold in the first frame); with software
  // rendering each simulated move can take 100–180 ms, so eight small ones would last as long as a deliberate hold.
  const steps = quick ? 3 : 8;
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }) });
    if (!quick) await page.waitForTimeout(30);
  }
  const held = await page.evaluate(() => window.__empires.ui.decor.placement);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(300);
  return held;
}

(async () => {
  const browser = await chromium.launch({ args: GL });

  // ------------------------------------------------------------ 11–13 on a phone
  if (process.env.B3_ONLY !== '14') {
    const { ctx, page, errors } = await fresh(browser, 390, 844, 21);
    await page.evaluate(() => { const E = window.__empires; E.unlockAll(); E.game.state.company.money = 40000; E.ui.decor.open(); });
    await page.waitForTimeout(600);
    // D-214 (replaces «opens on the ready-made zones»): it opens on the furniture; the zones are one tab away.
    const firstTab = await page.evaluate(() => document.querySelector('.decor-groups .sec-tab.on')?.dataset.group);
    check('13: decorating opens on the furniture, the ready-made zones one tab away', firstTab === 'items' && (await page.isVisible('.decor-groups [data-group="zones"]')), String(firstTab));
    await decorCat(page, 'kits');
    const cards = await page.evaluate(() => [...document.querySelectorAll('[data-kit]')].map((c) => ({ id: c.dataset.kit, price: c.querySelector('.price')?.textContent, text: c.textContent })));
    check('13: six zones (rest, meeting, creative, games, double desk, pets), each with its total price', ['rest', 'meeting', 'creative', 'games', 'double_desk', 'pets'].every((id) => cards.some((c) => c.id === id)) && cards.every((c) => /€|Gratis/.test(c.price || '')), JSON.stringify(cards.map((c) => [c.id, c.price])));
    check('13: the pet corner waits for a pet (says so)', /mascota/i.test(cards.find((c) => c.id === 'pets')?.text || ''));
    // A piece of the rest corner already in the storeroom: cheaper, and said.
    await page.evaluate(() => { const s = window.__empires.game.state; s.office.storage = [{ defId: 'sofa' }]; window.__empires.ui.decor.close(); window.__empires.ui.decor.open(); });
    await page.waitForTimeout(400);
    await decorCat(page, 'kits');
    const rest = await page.evaluate(() => { const c = document.querySelector('[data-kit="rest"]'); return { price: c.querySelector('.price').textContent, text: c.textContent }; });
    check('13: a piece in the storeroom is used first (free, and the card says it)', /1 del almacén/.test(rest.text) && rest.price.includes('390'), JSON.stringify(rest));
    const money0 = await page.evaluate(() => window.__empires.game.state.company.money);
    const n0 = await page.evaluate(() => window.__empires.game.state.office.items.length);
    await page.tap('[data-place-kit="rest"]');
    await page.waitForTimeout(500);
    const placing = await page.evaluate(() => ({ kit: window.__empires.ui.decor.placement?.kit, tiles: !!window.__empires.scene.validTiles, hint: document.querySelector('.decor-hint')?.textContent, confirm: document.querySelector('#decor-confirm')?.textContent }));
    check('11: choosing a zone shows it in the office with the free spots marked', placing.kit === 'rest' && placing.tiles, JSON.stringify(placing));
    check('13: the confirm button shows the total price', /390/.test(placing.confirm || ''), String(placing.confirm));
    await page.screenshot({ path: path.join(out, 'b3-zona-colocar.png') });
    await page.tap('#decor-confirm');
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({ money: window.__empires.game.state.company.money, items: window.__empires.game.state.office.items.slice(-4).map((i) => i.defId), n: window.__empires.game.state.office.items.length, storage: window.__empires.game.state.office.storage, fx: document.querySelector('.fx-rise')?.textContent || '' }));
    check('13: the zone is placed as four separate pieces, paying only for the ones not stored', after.n === n0 + 4 && money0 - after.money === 390 && !after.storage, JSON.stringify(after));
    check('12: what it does rises from where it landed, in words (no numbers)', after.fx.length > 0 && !/\d/.test(after.fx), after.fx);
    await page.screenshot({ path: path.join(out, 'b3-zona-efectos.png') });
    await page.waitForTimeout(2700);

    // 11: drag a piece with the finger (the zone's sofa): select it, then drag; it lands on release.
    const lamp = await page.evaluate(() => { const it = window.__empires.game.state.office.items.filter((i) => i.defId === 'sofa').pop(); return { uid: it.uid, x: it.x, z: it.z }; });
    // A point on screen where the finger really touches that piece (not one in front of it).
    const onPiece = (uid) => page.evaluate((uid) => { const sc = window.__empires.scene, p = sc.itemScreenPos(uid); for (let r = 0; r <= 60; r += 6) for (let a = 0; a < 360; a += 30) { const x = p.x + r * Math.cos(a * Math.PI / 180), y = p.y + 10 + r * Math.sin(a * Math.PI / 180); if (sc.itemUidAt(x, y) === uid) return { x, y }; } return p; }, uid);
    await page.evaluate((uid) => window.__empires.ui.decor.onTap({ kind: 'item', uid }), lamp.uid);
    await page.waitForTimeout(400); // the room is framed again for the new bottom bar
    const from = await onPiece(lamp.uid);
    const hint = await page.evaluate(() => document.querySelector('.drag-hint')?.textContent || '');
    check('11: a selected piece says how to drag it', /arrastra/i.test(hint), hint);
    const sheet = await page.evaluate(() => ({ store: !!document.querySelector('#decor-store'), sell: !!document.querySelector('#decor-sell'), move: !!document.querySelector('#decor-move') }));
    check('11: store, sell and move by hand for any piece', sheet.store && sheet.sell && sheet.move, JSON.stringify(sheet));
    // Drop it on a free spot: try a few cells until it lands.
    let moved = null;
    const targets = await page.evaluate((l) => { const o = window.__empires.game.state.office, out = []; for (let z = 0; z < o.d; z++) for (let x = 0; x < o.w; x++) if (Math.abs(x - l.x) + Math.abs(z - l.z) >= 3) out.push([x, z]); return out.sort((a, b) => Math.hypot(a[0] - o.w / 2, a[1] - o.d / 2) - Math.hypot(b[0] - o.w / 2, b[1] - o.d / 2)).slice(0, 48); }, lamp); // D-214: the zones placed above can fill the middle of a small room
    for (const [cx, cz] of targets) {
      const to = await page.evaluate(([x, z]) => window.__empires.scene.cellScreenPos(x, z), [cx, cz]);
      const held = await fingerDrag(page, from, to);
      if (!held) { console.log('  (not picked up at', JSON.stringify(from), ')'); }
      moved = await page.evaluate((uid) => { const it = window.__empires.game.state.office.items.find((i) => i.uid === uid); return { x: it.x, z: it.z, placing: !!window.__empires.ui.decor.placement }; }, lamp.uid);
      if (moved.x !== lamp.x || moved.z !== lamp.z) break;
      await page.evaluate(() => document.querySelector('#decor-cancel')?.click());
      await page.evaluate((uid) => window.__empires.ui.decor.onTap({ kind: 'item', uid }), lamp.uid);
      await page.waitForTimeout(300);
    }
    check('11: dragging a piece with the finger moves it where it is dropped (no extra button)', moved && (moved.x !== lamp.x || moved.z !== lamp.z) && !moved.placing, JSON.stringify({ from: lamp, to: moved }));
    const undo = await page.evaluate((uid) => { document.querySelector('#decor-undo').click(); const it = window.__empires.game.state.office.items.find((i) => i.uid === uid); return it ? { x: it.x, z: it.z } : null; }, lamp.uid);
    check('11: undo puts it back', !!undo && undo.x === lamp.x && undo.z === lamp.z, JSON.stringify(undo));
    // A quick swipe across a piece that is not selected moves the camera, not the piece.
    await page.evaluate(() => { window.__empires.ui.decor.onTap({ kind: 'floor' }); });
    const sofa = await page.evaluate(() => { const it = window.__empires.game.state.office.items.filter((i) => i.defId === 'coffee_table').pop(); return { uid: it.uid, x: it.x, z: it.z }; });
    const sp = await onPiece(sofa.uid);
    await page.waitForTimeout(400);
    const sp2 = await onPiece(sofa.uid);
    await fingerDrag(page, sp2, { x: sp2.x + 60, y: sp2.y + 40 }, 0, true);
    const still = await page.evaluate((uid) => { const it = window.__empires.game.state.office.items.find((i) => i.uid === uid); return { x: it.x, z: it.z, placing: !!window.__empires.ui.decor.placement }; }, sofa.uid);
    check('11: a quick swipe over furniture moves the view (a held finger picks the piece up)', still.x === sofa.x && still.z === sofa.z && !still.placing, JSON.stringify(still));
    // Store by hand: the plant goes to the storeroom, free to place again.
    const plant = await page.evaluate(() => window.__empires.game.state.office.items.filter((i) => i.defId === 'plant_small').pop().uid);
    await page.evaluate((uid) => window.__empires.ui.decor.onTap({ kind: 'item', uid }), plant);
    await page.waitForTimeout(200);
    await page.tap('#decor-store');
    await page.waitForTimeout(300);
    const stored = await page.evaluate(() => (window.__empires.game.state.office.storage || []).map((x) => x.defId));
    check('11: «Guardar» puts any piece in the storeroom', stored.includes('plant_small'), stored.join(','));
    // The room stays in view while placing (its middle is between the bars).
    await decorCat(page, 'kits').catch(() => {});
    await page.waitForTimeout(200);
    await page.tap('[data-place-kit="meeting"]');
    await page.waitForTimeout(400);
    // D-214: the room is in view clear of the panel (stepped aside while placing) and of the placing bar.
    const view = await roomClear(page);
    check('11: the room stays in view between the bars while placing', view.ok, JSON.stringify(view));
    check('no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------------------ 14 on four screens
  for (const [name, w, h, touch] of [['iphone-v', 390, 844, true], ['iphone-h', 844, 390, true], ['ipad', 820, 1180, true], ['desktop', 1440, 900, false]]) {
    const { ctx, page, errors } = await fresh(browser, w, h, 5, { keepTutorial: true, touch });
    const covered = [];
    const measure = async (label) => {
      await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        const card = document.querySelector('#tutorial-coach');
        if (!card || card.classList.contains('inline')) return null;
        const c = card.getBoundingClientRect();
        const hit = (r) => r && c.left < r.right && c.right > r.left && c.top < r.bottom && c.bottom > r.top;
        const tgt = document.querySelector('.tut-target')?.getBoundingClientRect();
        const arrow = document.querySelector('.tut-arrow');
        const ar = arrow && arrow.style.display !== 'none' ? arrow.getBoundingClientRect() : null;
        const dock = document.querySelector('.decor-dock')?.getBoundingClientRect();
        const top = document.querySelector('.decor-top')?.getBoundingClientRect();
        return { step: card.dataset.step, target: hit(tgt), arrow: hit(ar), dock: hit(dock), top: hit(top) };
      });
      if (process.env.B3_VERBOSE) console.log(`   ${label}`, JSON.stringify(r));
      if (r && (r.target || r.arrow || r.dock || r.top)) covered.push(`${label}:${JSON.stringify(r)}`);
      return r;
    };
    const setTut = (fn) => page.evaluate(fn);
    await measure('meet');
    await setTut(() => window.__empires.game.dispatch({ type: 'tutorial', action: 'mark', step: 'meet' }));
    await measure('speed');
    await setTut(() => window.__empires.game.dispatch({ type: 'tutorial', action: 'mark', step: 'speed' }));
    await measure('first_game');
    await page.screenshot({ path: path.join(out, `b3-guia-${name}.png`) });
    // The first game, started for real: the guide then points at the project bar.
    await page.click('#hud-new-project').catch(() => {});
    await page.waitForTimeout(500);
    for (let i = 0; i < 6 && !(await page.$('#start-project')); i++) { await page.click('#np-forward').catch(() => {}); await page.waitForTimeout(250); }
    await page.click('#start-project').catch(() => {});
    await page.waitForTimeout(600);
    await measure('progress');
    // Later steps, reached by moving the guide's counters on (a decision taken, a game out).
    await setTut(() => { const s = window.__empires.game.state; s.tutorial.marks.push('progress'); s.tutorial.base.decisions = -1; });
    await measure('release');
    await setTut(() => { const s = window.__empires.game.state; s.tutorial.base.released = -1; });
    await measure('reviews');
    await setTut(() => { const E = window.__empires; E.game.state.tutorial.marks.push('reviews'); E.game.state.company.money = 20000; E.ui.renderHud(true); });
    await measure('decorate');
    await setTut(() => window.__empires.ui.decor.open('plant'));
    await measure('decorate_open');
    await setTut(() => document.querySelector('[data-buy]:not([disabled])')?.click());
    await measure('decorate_placing');
    await page.screenshot({ path: path.join(out, `b3-guia-decor-${name}.png`) });
    await setTut(() => { document.querySelector('#decor-confirm')?.click(); document.querySelector('#decor-done')?.click(); });
    await measure('story');
    await setTut(() => window.__empires.game.state.tutorial.marks.push('story'));
    await measure('hiring');
    check(`14 ${name}: the guide's card never covers what it asks to tap`, covered.length === 0, covered.join(' | '));
    check(`14 ${name}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
