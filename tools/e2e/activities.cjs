/**
 * Activities (minigames) e2e (G6, D-236; X4, D-242).
 * - The team calls the boss: the activity opens by itself (the game waits while it is open). There is no «let the
 *   team do it»: «Later» closes it and it opens again by itself two days later; it stays in the game's panel.
 * - Six ways to play, each built from the game: pick cards (brainstorm, playtest), pair sounds (soundcheck), draw a
 *   path on a board (level), find the odd tiles (glitch), put levels in order (pacing). Mouse and touch; no timer.
 * - Its result says what changed and what was best. An expert points at one piece. If the game comes out first,
 *   the chance is lost (nothing changes). It survives a reload.
 * Usage: node tools/e2e/activities.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-activities';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const setup = () => {
  const E = window.__empires, g = E.game, s = g.state;
  g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 400000;
  s.company.topicsOpened = [...new Set([...(s.company.topicsOpened || []), 'pirates'])];
  const f = s.empirians[0];
  for (let i = 1; i < 3; i++) s.empirians.push({ ...JSON.parse(JSON.stringify(f)), id: 'E-t' + i, name: ['Leo', 'Mia'][i - 1], hiredDay: 1, salary: 400 });
  for (const e of s.empirians) for (const k of ['creativity', 'tech', 'design']) { e.skills[k] = 8; e.baseSkills[k] = 8; }
  const r = g.dispatch({ type: 'start_project', name: 'Islas', topicId: 'pirates', size: 'large', focus: 0.45, budget: 60000, days: 200, price: 14.99 });
  if (!r.ok) throw new Error(JSON.stringify(r));
  E.ui.setSpeed(0);
};
/** Runs the days (answering questions with their last option) until an activity opens; the UI hears it as in play. */
const untilActivity = () => {
  const E = window.__empires, g = E.game;
  for (let i = 0; i < 60000; i++) {
    if (g.state.activity) break;
    const d = g.state.pendingDecision;
    if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); E.ui.closeModal(); }
    else g.tick();
    if (!g.state.activeProjectId) return null;
  }
  const a = g.state.activity;
  return a && { id: a.id, kind: a.kind };
};
const fits = () => { const c = document.querySelector('#activity-card, #activity-result'); if (!c) return false; const r = c.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && c.scrollWidth <= c.clientWidth + 1; };

(async () => {
  const browser = await chromium.launch({ args: GL });
  for (const [label, w, h, touch] of [['desk', 1440, 900, false], ['iphone', 844, 390, true], ['phone', 390, 844, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const tap = async (sel) => { await page.locator(sel).first().scrollIntoViewIfNeeded(); return touch ? page.tap(sel) : page.click(sel); };
    await page.goto(`${base}/?fresh&debug&seed=4`);
    await page.waitForTimeout(1500);
    await page.click('#start-game');
    await page.waitForTimeout(400);
    await page.evaluate(setup);

    // 1. The team calls: the window opens by itself, paused; «Later» brings it back two days on; never «let the team».
    if (label !== 'phone') {
      await page.evaluate(() => window.__empires.ui.setSpeed(1));
      const a = await page.evaluate(untilActivity);
      await page.waitForTimeout(1300);
      check(`${label}: the team calls the boss — the activity opens by itself and the game waits`, !!a && (await page.isVisible('#activity-card')) && (await page.evaluate(() => window.__empires.game.clock.speed === 0)), JSON.stringify(a));
      const skipText = await page.textContent('#activity-skip');
      check(`${label}: there is «Later», not «let the team do it»`, /Luego/.test(skipText) && !/ellos|equipo/.test(skipText), skipText);
      await tap('#activity-skip');
      await page.waitForTimeout(400);
      const snz = await page.evaluate(() => { const s = window.__empires.game.state; return { open: !!s.activity, until: s.activity?.snoozedUntil, day: s.day, last: s.lastActivity?.by ?? null }; });
      check(`${label}: «Later» closes it, nobody plays it for you, it comes back in two days`, snz.open && snz.until === snz.day + 2 && snz.last === null && !(await page.isVisible('#activity-card')), JSON.stringify(snz));
      check(`${label}: it waits in the game's pill meanwhile`, await page.isVisible('#hud-project.has-activity #hud-activity'));
      await page.evaluate(() => { const E = window.__empires, g = E.game; E.ui.setSpeed(0); for (let i = 0; i < 4000 && g.state.activity?.snoozedUntil !== undefined; i++) { const d = g.state.pendingDecision; if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); E.ui.closeModal(); } else g.tick(); } E.ui.setSpeed(1); });
      await page.waitForTimeout(1400);
      check(`${label}: two days later it opens again by itself`, await page.isVisible('#activity-card'));
      await page.evaluate(() => { const E = window.__empires; E.ui.closeModal(); E.ui.setSpeed(0); E.game.state.activity = null; E.ui.renderHud(true); });
    }

    // 2. Every kind, played for real.
    const kinds = label === 'phone' ? ['level', 'glitch', 'soundcheck'] : ['brainstorm', 'playtest', 'soundcheck', 'level', 'glitch', 'pacing'];
    for (const kind of kinds) {
      const a = await page.evaluate((k) => window.__empires.startActivity(k, true), kind);
      const best = await page.evaluate(() => window.__empires.activityBest());
      await page.evaluate(() => { window.__empires.ui.setSpeed(1); window.__empires.ui.showActivity(); });
      await page.waitForTimeout(350);
      check(`${label} ${kind}: it opens, paused, and the button waits for an answer`, (await page.isVisible('#activity-card')) && (await page.evaluate(() => window.__empires.game.clock.speed === 0)) && (await page.$eval('#activity-go', (el) => el.disabled)));
      if (kind === 'brainstorm' || kind === 'playtest') {
        if (touch) { await tap(`button[data-card="${a.cards[0].id}"]`); await tap(`button[data-card="${a.cards[1].id}"]`); }
        else { await page.keyboard.press('1'); await page.keyboard.press('2'); }
        await tap(`button[data-card="${a.cards[2].id}"]`);
        const on = await page.$$eval('.act-card[aria-pressed="true"]', (e) => e.map((x) => x.dataset.card));
        check(`${label} ${kind}: two can be picked; a third replaces the oldest`, on.length === 2 && on.includes(a.cards[2].id) && !on.includes(a.cards[0].id), on.join(','));
        for (const id of on) if (!best.includes(id)) await tap(`button[data-card="${id}"]`);
        for (const id of best) if (!(await page.$eval(`button[data-card="${id}"]`, (e) => e.getAttribute('aria-pressed') === 'true'))) await tap(`button[data-card="${id}"]`);
      } else if (kind === 'soundcheck') {
        const [m0, s0] = best[0].split('=');
        await tap(`button[data-moment="${m0}"]`);
        check(`${label} soundcheck: a tapped moment waits for its sound`, await page.$eval(`button[data-moment="${m0}"]`, (e) => e.classList.contains('sel')));
        // A wrong sound first, then changed: tapping the moment again undoes the pair.
        const wrong = a.lines.find((l) => l.id !== s0).id;
        await tap(`button[data-sound="${wrong}"]`);
        check(`${label} soundcheck: the pair shares a number`, (await page.$eval(`button[data-moment="${m0}"] .act-badge`, (e) => e.textContent)) !== '' && (await page.$eval(`button[data-moment="${m0}"] .act-badge`, (e) => e.textContent)) === (await page.$eval(`button[data-sound="${wrong}"] .act-badge`, (e) => e.textContent)));
        await tap(`button[data-moment="${m0}"]`);
        check(`${label} soundcheck: tapping a paired moment undoes it`, (await page.$eval(`button[data-sound="${wrong}"] .act-badge`, (e) => e.textContent)) === '');
        for (const x of best) { const [m, snd] = x.split('='); await tap(`button[data-moment="${m}"]`); await tap(`button[data-sound="${snd}"]`); }
        check(`${label} soundcheck: an expert points at one pair`, (await page.locator('.act-hint').count()) === 2);
      } else if (kind === 'level') {
        const steps = best.slice(1);
        for (const c of steps.slice(0, 3)) await tap(`button[data-cell="${c}"]`);
        const mid = await page.textContent('#activity-count');
        check(`${label} level: each tap walks one square (the counter follows)`, /3 pasos/.test(mid) && (await page.$eval('#activity-go', (el) => el.disabled)), mid);
        // Tapping a square of the path goes back to it; «Undo» steps back.
        await tap(`button[data-cell="${steps[0]}"]`);
        const back = await page.textContent('#activity-count');
        await tap('#activity-undo');
        const undone = await page.textContent('#activity-count');
        check(`${label} level: tapping the path goes back to it, and Undo steps back`, /1 paso/.test(back) && /0 pasos/.test(undone), `${back} | ${undone}`);
        // A rock or a far square does nothing.
        const rock = a.grid.indexOf('R');
        if (rock >= 0) { await tap(`button[data-cell="${rock}"]`); check(`${label} level: rocks block the way`, /0 pasos/.test(await page.textContent('#activity-count'))); }
        for (const c of steps) await tap(`button[data-cell="${c}"]`);
        const done = await page.textContent('#activity-count');
        check(`${label} level: the best route reaches the flag with every gem`, /3 de 3 gemas/.test(done) && !(await page.$eval('#activity-go', (el) => el.disabled)), done);
        check(`${label} level: an expert points at one gem`, (await page.locator('.act-hint-dot').count()) === 1);
        const board = await page.locator('#activity-board').boundingBox();
        const cell = await page.locator('#activity-board .act-cell').first().boundingBox();
        check(`${label} level: the board fits and its squares take a finger (≥ 36 px)`, board.x >= 0 && board.x + board.width <= w + 1 && cell.width >= 36, JSON.stringify({ board, cell }));
      } else if (kind === 'glitch') {
        const right = a.grid.map((c, i) => (c.includes('|') ? null : i)).filter((i) => i !== null);
        for (const i of right.slice(0, 3)) await tap(`button[data-cell="${i}"]`);
        await tap(`button[data-cell="${best[0]}"]`);
        const on = await page.$$eval('#activity-board .act-cell[aria-pressed="true"]', (e) => e.length);
        check(`${label} glitch: three can be marked; a fourth replaces the oldest`, on === 3, String(on));
        for (const i of right.slice(0, 3)) if (await page.$eval(`button[data-cell="${i}"]`, (e) => e.getAttribute('aria-pressed') === 'true')) await tap(`button[data-cell="${i}"]`);
        for (const i of best) if (!(await page.$eval(`button[data-cell="${i}"]`, (e) => e.getAttribute('aria-pressed') === 'true'))) await tap(`button[data-cell="${i}"]`);
        const looks = await page.$$eval('#activity-board .act-cell', (cs) => cs.filter((c) => /g-(hue|hole|ghost)/.test(c.className)).length);
        check(`${label} glitch: three tiles look wrong (colour, a missing piece, see-through)`, looks === 3, String(looks));
      } else if (kind === 'pacing') {
        for (const id of best) await tap(`button[data-card="${id}"]`);
        check(`${label} pacing: an expert says which level goes in the middle`, (await page.locator('.act-hint').count()) === 1);
        check(`${label} pacing: the levels are numbered in the order tapped`, (await page.$eval(`button[data-card="${best[4]}"] .act-n`, (e) => e.textContent)) === '5');
      }
      check(`${label} ${kind}: the answer is ready and the window fits`, !(await page.$eval('#activity-go', (el) => el.disabled)) && (await page.evaluate(fits)));
      await page.screenshot({ path: path.join(out, `${label}-${kind}.png`) });
      await tap('#activity-go');
      await page.waitForTimeout(350);
      const res = await page.evaluate(() => { const r = window.__empires.game.state.lastActivity; return { score: r?.score, by: r?.by, chips: document.querySelectorAll('#activity-effects .chip').length, reveal: !!document.querySelector('#activity-result .act-reveal'), open: !!window.__empires.game.state.activity }; });
      check(`${label} ${kind}: the best answer scores full marks, with what it changed and what was best`, res.by === 'player' && res.score === 1 && res.chips >= 1 && res.reveal && !res.open && (await page.evaluate(fits)), JSON.stringify(res));
      await page.screenshot({ path: path.join(out, `${label}-${kind}-result.png`) });
      await tap('#activity-back');
      await page.waitForTimeout(300);
      // (The game may raise a real question the moment it runs again: that window is fine.)
      check(`${label} ${kind}: back to the office, the game runs again`, !(await page.isVisible('#activity-result')) && (await page.evaluate(() => window.__empires.game.clock.speed > 0 || !!window.__empires.game.state.pendingDecision)));
      await page.evaluate(() => { const E = window.__empires; E.ui.setSpeed(0); if (E.game.state.pendingDecision) { const d = E.game.state.pendingDecision; E.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); } E.ui.closeModal(); });
      await page.evaluate(() => window.__empires.ui.setSpeed(0));
    }

    if (label === 'desk') {
      // 3. The game's panel offers it (only «Play»); an open one survives a reload; the game coming out first loses it.
      await page.evaluate(() => window.__empires.startActivity('pacing'));
      await page.evaluate(() => window.__empires.ui.renderHud(true));
      await page.click('#hud-project .name');
      await page.waitForTimeout(400);
      check('the game panel offers the activity at the top, with «Play» and nothing that plays it for you', (await page.isVisible('#pp-activity-join')) && !(await page.isVisible('#pp-activity-skip')));
      await page.click('#pp-activity-join');
      await page.waitForTimeout(400);
      check('playing from the panel opens the activity', (await page.isVisible('#activity-card')) && !(await page.isVisible('#project-panel')));
      await page.evaluate(() => window.__empires.ui.closeModal());
      const id = await page.evaluate(() => window.__empires.game.state.activity.id);
      const lastBefore = await page.evaluate(() => window.__empires.game.state.lastActivity?.id ?? null);
      const text = await page.evaluate(() => window.__empires.saveText());
      await page.goto(`${base}/?debug`);
      await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('empires.save.auto', t); }, text);
      await page.goto(`${base}/?debug`);
      await page.waitForTimeout(1800);
      if (await page.isVisible('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(1000); }
      check('an open activity survives a reload', (await page.evaluate(() => window.__empires.game.state.activity?.id ?? null)) === id);
      await page.evaluate(() => { const E = window.__empires; E.ui.closeModal(); E.ui.setSpeed(0); const g = E.game; for (let i = 0; i < 200000 && g.state.activity; i++) { const d = g.state.pendingDecision; if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); E.ui.closeModal(); } else g.tick(); } });
      await page.waitForTimeout(500);
      const lapsed = await page.evaluate(() => { const s = window.__empires.game.state; return { open: !!s.activity, last: s.lastActivity?.id ?? null, ledger: s.ledger.some((l) => l.text.key === 'ledger.act.lapsed') }; });
      check('if the game comes out first, the chance is lost: nothing played for you (no new result)', !lapsed.open && lapsed.ledger && lapsed.last === lastBefore && lapsed.last !== id, JSON.stringify({ ...lapsed, lastBefore, id }));
    }
    check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
