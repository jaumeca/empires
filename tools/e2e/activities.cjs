/**
 * Activities (minigames) e2e (G6, D-236): the team starts an activity — a notice and a line in the game's pill
 * (no window, no new control, the game goes on); tapping the pill opens a short puzzle built from the game (brainstorm, code and bugs,
 * playtest) played by tap or click and by number keys; its result says what changed and what was best.
 * Letting the team do it, and leaving it, both end it without the player. It survives a reload.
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
/** Runs the days (answering questions with their last option) until an activity opens. */
const untilActivity = () => {
  const E = window.__empires, g = E.game;
  for (let i = 0; i < 60000; i++) {
    if (g.state.activity) break;
    const d = g.state.pendingDecision;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id });
    else g.tick();
    if (!g.state.activeProjectId) return null;
  }
  E.ui.closeModal(); E.ui.renderHud(true);
  const a = g.state.activity;
  return a && { id: a.id, kind: a.kind, cards: a.cards.map((c) => c.id), lines: (a.lines || []).map((l) => l.id), bugs: (a.lines || []).filter((l) => l.tag === 'bug').map((l) => l.id), hint: a.hint ?? null, expires: a.expiresDay };
};
(async () => {
  const browser = await chromium.launch({ args: GL });
  for (const [label, w, h, touch] of [['desk', 1440, 900, false], ['iphone', 844, 390, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const tap = (sel) => (touch ? page.tap(sel) : page.click(sel));
    await page.goto(`${base}/?fresh&debug&seed=4`);
    await page.waitForTimeout(1500);
    await page.click('#start-game');
    await page.waitForTimeout(400);
    await page.evaluate(setup);
    const kinds = [];
    for (let n = 0; n < 3; n++) {
      const a = await page.evaluate(untilActivity);
      if (!a) break;
      kinds.push(a.kind);
      await page.waitForTimeout(400);
      if (n === 0) {
        check(`${label}: the game's pill says so (no window over the office, no new control)`, (await page.isVisible('#hud-project.has-activity #hud-activity')) && !(await page.isVisible('#ui > .backdrop')) && !(await page.isVisible('#activity-invite')));
        // The game goes on: a day passes with the invitation open.
        const d0 = await page.evaluate(() => window.__empires.game.state.day);
        await page.evaluate(() => { const E = window.__empires, g = E.game, d0 = g.state.day; for (let i = 0; i < 2000 && g.state.day === d0; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else g.tick(); } E.ui.closeModal(); E.ui.renderHud(true); });
        await page.waitForTimeout(300);
        check(`${label}: it does not stop the game (days pass while it is open)`, (await page.evaluate(() => window.__empires.game.state.day)) > d0 && (await page.evaluate(() => !!window.__empires.game.state.activity)));
        await page.screenshot({ path: path.join(out, `${label}-invite.png`) });
      }
      await page.evaluate(() => window.__empires.ui.setSpeed(1)); // the game running, as a player has it
      await tap('#hud-activity');
      await page.waitForTimeout(350);
      check(`${label} ${a.kind}: joining opens the activity and pauses`, (await page.isVisible('#activity-card')) && (await page.evaluate(() => window.__empires.game.clock.speed === 0)));
      check(`${label} ${a.kind}: the button waits for an answer`, await page.$eval('#activity-go', (el) => el.disabled));
      if (a.kind === 'code') {
        // Order the loop (taps) and flag the two bugs; a step tapped again goes back.
        for (const id of ['s0', 's1', 's2', 's3']) await tap(`button[data-card="${id}"]`);
        await tap('button[data-card="s3"]');
        check(`${label} code: tapping a step again takes it back`, (await page.$$eval('.act-step[aria-pressed="true"]', (e) => e.length)) === 3);
        await tap('button[data-card="s3"]');
        for (const id of a.bugs) await tap(`button[data-line="${id}"]`);
      } else {
        // The first two by number keys (desktop) or taps; a third tap replaces the oldest.
        if (touch) { await tap(`button[data-card="${a.cards[0]}"]`); await tap(`button[data-card="${a.cards[1]}"]`); }
        else { await page.keyboard.press('1'); await page.keyboard.press('2'); }
        await tap(`button[data-card="${a.cards[2]}"]`);
        const on = await page.$$eval('.act-card[aria-pressed="true"]', (e) => e.map((x) => x.dataset.card));
        check(`${label} ${a.kind}: two can be picked; a third replaces the oldest`, on.length === 2 && on.includes(a.cards[2]) && !on.includes(a.cards[0]), on.join(','));
      }
      check(`${label} ${a.kind}: the answer is ready`, !(await page.$eval('#activity-go', (el) => el.disabled)));
      if (a.hint) check(`${label} ${a.kind}: an expert on the team points at one`, await page.isVisible('.act-hint'));
      await page.screenshot({ path: path.join(out, `${label}-${a.kind}.png`) });
      if (touch) await tap('#activity-go'); else await page.keyboard.press('Enter');
      await page.waitForTimeout(350);
      const res = await page.evaluate(() => { const r = window.__empires.game.state.lastActivity; const c = document.querySelector('#activity-result'); return { score: r?.score, by: r?.by, chips: document.querySelectorAll('#activity-effects .chip').length, open: !!window.__empires.game.state.activity, fits: c ? c.getBoundingClientRect().bottom <= innerHeight + 1 : false, best: document.querySelectorAll('.act-reveal .best, .act-reveal .bug').length }; });
      check(`${label} ${a.kind}: a result with what it changed and the best answer`, res.by === 'player' && typeof res.score === 'number' && res.chips >= 1 && res.best >= 2 && !res.open && res.fits, JSON.stringify(res));
      if (a.kind === 'code') check(`${label} code: the right order and both bugs score full marks`, res.score === 1, String(res.score));
      await page.screenshot({ path: path.join(out, `${label}-${a.kind}-result.png`) });
      await tap('#activity-back');
      await page.waitForTimeout(300);
      check(`${label} ${a.kind}: back to the office, the game runs again`, !(await page.isVisible('#ui > .backdrop')) && (await page.evaluate(() => window.__empires.game.clock.speed > 0)));
      await page.evaluate(() => window.__empires.ui.setSpeed(0));
    }
    check(`${label}: the three activities come up in one big game`, new Set(kinds).size === 3, kinds.join(','));
    if (label === 'desk') {
      // A fresh game: "let them do it", and one left to run out; then reload with one open.
      await page.goto(`${base}/?fresh&debug&seed=8`);
      await page.waitForTimeout(1500);
      await page.click('#start-game');
      await page.waitForTimeout(400);
      await page.evaluate(setup);
      let a = await page.evaluate(untilActivity);
      await page.waitForTimeout(300);
      // The rest of the pill still opens the game's panel (not the activity), which offers the activity too.
      await page.click('#hud-project .name');
      await page.waitForTimeout(400);
      check('the rest of the pill opens the game panel as always, with the activity offered at the top', (await page.isVisible('#project-panel')) && (await page.isVisible('#pp-activity')) && !(await page.isVisible('#activity-card')));
      await page.click('#pp-activity-join');
      await page.waitForTimeout(400);
      check('joining from the panel opens the activity', (await page.isVisible('#activity-card')) && !(await page.isVisible('#project-panel')));
      await page.click('#activity-skip');
      await page.waitForTimeout(300);
      const skip = await page.evaluate(() => ({ open: !!window.__empires.game.state.activity, by: window.__empires.game.state.lastActivity?.by }));
      check('letting the team do it ends it without the player; the pill is the game again', !skip.open && skip.by === 'team' && !(await page.isVisible('#activity-card')) && !(await page.isVisible('#hud-activity')), JSON.stringify(skip));
      a = await page.evaluate(untilActivity);
      // Through the real loading path: the game as a save file, stored, the page opened again, Continue.
      const text = await page.evaluate(() => window.__empires.saveText());
      await page.goto(`${base}/?debug`);
      await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('empires.save.auto', t); }, text);
      await page.goto(`${base}/?debug`);
      await page.waitForTimeout(1800);
      if (await page.isVisible('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(1000); }
      const back = await page.evaluate(() => window.__empires.game.state.activity?.id ?? null);
      check('an open activity survives a reload', back === a.id, `${back} vs ${a.id}`);
      await page.evaluate(() => { const E = window.__empires; E.ui.setSpeed(0); const g = E.game; for (let i = 0; i < 4000 && g.state.activity; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else g.tick(); } });
      const left = await page.evaluate(() => ({ open: !!window.__empires.game.state.activity, by: window.__empires.game.state.lastActivity?.by }));
      check('left alone, the team does it when its days run out', !left.open && left.by === 'team', JSON.stringify(left));
    }
    check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
