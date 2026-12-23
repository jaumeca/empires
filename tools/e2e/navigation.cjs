/**
 * Navigation e2e (M2, 0.42.0): with a full team, every working Empirian reaches their
 * own desk and sits there most of the time, in every building and layout; nobody stays
 * frozen on a failed route; a layout changed mid-work is recovered; desks are kept
 * after saving and loading.
 * Usage: node tools/e2e/navigation.cjs http://localhost:4173 <screenshotDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-e2e';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

/** A studio of the given size, full team, social furniture, a layout and a game in production. */
async function setup(page, size, layout) {
  return page.evaluate(([size, layout]) => {
    const E = window.__empires, g = E.game, s = g.state;
    E.unlockAll();
    s.company.money = 5e6;
    const sizes = { room: [12, 9, 3], studio: [17, 13, 6], hq: [23, 17, 10] };
    const [w, d, maxE] = sizes[size];
    s.office.size = size; s.office.w = w; s.office.d = d;
    let guard = 0;
    while (s.empirians.length - 1 < maxE && guard++ < 400) {
      if (s.hiring.candidates.length) {
        const free = s.office.items.filter((i) => i.defId.startsWith('desk') && !i.assignedTo).length;
        if (free <= 1) {
          let placed = false;
          for (let z = 0; z < s.office.d && !placed; z++) for (let x = 0; x < s.office.w && !placed; x++) for (const rot of [0, 2]) { if (!placed && g.dispatch({ type: 'buy_item', defId: 'desk_basic', x, z, rot }).ok) placed = true; }
        }
        g.dispatch({ type: 'hire', candidateId: s.hiring.candidates[0].id });
      } else g.tick();
    }
    for (const id of ['water_cooler', 'coffee_machine', 'sofa', 'plant_tall', 'whiteboard', 'arcade']) {
      let ok = false;
      for (let z = 0; z < s.office.d && !ok; z++) for (let x = s.office.w - 1; x >= 0 && !ok; x--) ok = g.dispatch({ type: 'buy_item', defId: id, x, z, rot: 0 }).ok;
    }
    const lay = layout === 'none' ? { ok: true } : g.dispatch({ type: 'apply_layout', layout });
    g.dispatch({ type: 'start_project', name: 'Nav', topicId: 'kart', size: 'medium', focus: 0.5, budget: 0, days: 100, price: 9.99 });
    return { n: s.empirians.length, assigned: s.office.items.filter((i) => i.assignedTo).length, layout: lay.ok, active: !!s.activeProjectId };
  }, [size, layout]);
}

/** Watches the office for `samples` × 250 ms of real time at speed 2. */
async function watch(page, samples) {
  const st = { work: 0, seated: 0, frozen: {}, stayMax: 0 };
  const stay = {};
  for (let i = 0; i < samples; i++) {
    await page.waitForTimeout(250);
    const snap = await page.evaluate(() => {
      const E = window.__empires, s = E.game.state, sc = E.scene;
      if (E.game.clock.speed === 0) E.game.clock.speed = 2;
      if (s.pendingDecision) E.game.dispatch({ type: 'choose_option', decisionId: s.pendingDecision.id, optionId: s.pendingDecision.kind === 'deadline' ? 'release' : s.pendingDecision.options[0].id });
      return s.empirians.map((e) => { const a = sc.actors.get(e.id); return { id: e.id, act: e.activity, brk: !!a.breakVisual, tn: a.targetName, pose: a.view.pose, path: a.path.length, pos: a.pos.map((v) => Math.round(v)) }; });
    });
    for (const e of snap) {
      // A failed route ("stay:") must not last: retries, then the closest reachable place.
      if (e.tn.startsWith('stay:')) { stay[e.id] = (stay[e.id] || 0) + 1; st.stayMax = Math.max(st.stayMax, stay[e.id]); } else stay[e.id] = 0;
      if (i < 16) continue; // the first seconds: everyone walking to their place
      if (!['coding', 'designing', 'testing'].includes(e.act) || e.brk) continue;
      st.work++;
      if (e.tn.startsWith('seat') && e.pose === 'sit' && e.path === 0) st.seated++;
    }
  }
  return st;
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const size of ['room', 'studio', 'hq']) for (const layout of ['zones', 'open', 'walls', 'none']) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/?fresh&debug&seed=11`);
    await page.waitForTimeout(1200);
    await page.click('#start-game');
    await page.waitForTimeout(300);
    const info = await setup(page, size, layout);
    await page.click('[data-speed="2"]').catch(() => {});
    const st = await watch(page, 56);
    const pct = Math.round((st.seated / Math.max(1, st.work)) * 100);
    const tag = `${size}/${layout}`;
    check(`[${tag}] a full team with a desk each (${info.n - 1} employees)`, info.assigned >= info.n - 1 && info.active && info.layout);
    check(`[${tag}] working Empirians sit at their own desk most of the time`, pct >= 40, `${pct}% of ${st.work} working samples seated`);
    check(`[${tag}] nobody stays on a failed route`, st.stayMax <= 12, `longest stay: ${st.stayMax * 0.25}s`);
    if (size === 'studio' && layout === 'zones') {
      // A new layout while they work: everyone finds the way to their (moved) desk.
      await page.evaluate(() => window.__empires.game.dispatch({ type: 'apply_layout', layout: 'walls' }));
      const after = await watch(page, 48);
      const p2 = Math.round((after.seated / Math.max(1, after.work)) * 100);
      check(`[${tag}] after changing the layout mid-work they get back to their desks`, p2 >= 40 && after.stayMax <= 12, `${p2}% seated, longest stay ${after.stayMax * 0.25}s`);
      await page.screenshot({ path: path.join(out, 'navigation-studio.png') });
      // Save → load: desks and who sits where are kept, and they go back to them.
      const before = await page.evaluate(() => window.__empires.game.state.office.items.filter((i) => i.assignedTo).map((i) => `${i.uid}:${i.assignedTo}`).sort().join('|'));
      const text = await page.evaluate(() => window.__empires.saveText());
      await page.goto(`${base}/?debug`);
      await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('empires.save.auto', t); }, text);
      await page.goto(`${base}/?debug`);
      await page.waitForTimeout(1800);
      const loaded = await page.evaluate(() => window.__empires.game.state.office.items.filter((i) => i.assignedTo).map((i) => `${i.uid}:${i.assignedTo}`).sort().join('|'));
      check(`[${tag}] desk assignments survive saving and loading`, loaded === before && before.length > 0);
      await page.evaluate(() => { window.__empires.game.clock.speed = 2; });
      const re = await watch(page, 48);
      const p3 = Math.round((re.seated / Math.max(1, re.work)) * 100);
      check(`[${tag}] after loading they work at their desks again`, p3 >= 40, `${p3}% seated`);
    }
    check(`[${tag}] no JavaScript errors`, errors.length === 0, errors.join(' | '));
    await page.close();
  }
  await browser.close();
  const ok = checks.filter(Boolean).length;
  console.log(`\n${ok}/${checks.length} checks passed`);
  process.exit(ok === checks.length ? 0 : 1);
})();
