/**
 * UX simplification (docs/UX_SIMPLIFICACION.md, D-169…D-174): the measurable goals, as checks.
 *
 * - Phone (portrait and landscape): at most 6 controls in the top and bottom bars while a game is in
 *   production, and the top bar in one row. Laptop: at most 8 — also with two games at once or the second
 *   team busy or free (its line lives inside the main game's pill, D-175).
 * - One floating notice at a time, however many arrive.
 * - Phone portrait: every main window fits in 1.5 screens with its «more» sections closed. Phone landscape: the
 *   owner accepted (2026-12-27, D-212) that panels scroll there; the measure is printed, not checked.
 * - No text cut off with «…» in the bars or the windows, also with the text at 130 %.
 * - Touch: the bars' controls and the windows' main buttons measure at least 44 px.
 * - Common actions within two taps from the office: finances, project, pause, speed, team, hire, decorate,
 *   notices, games, menu, the second team's game (phone and laptop), each checked by tapping like a player.
 * Usage: node tools/e2e/uxgoals.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { SIZES, MEASURE } = require('./lib/uxmeasure.cjs');
const path = require('path');
const fs = require('fs');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-uxgoals';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

const calm = (page) => page.evaluate(() => { const E = window.__empires; for (let i = 0; i < 9 && E.game.state.pendingDecision; i++) { const d = E.game.state.pendingDecision; E.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[0].id }); } E.ui.closeModal(true); });
// Queued windows (a launch's results) open 350 ms after the previous one closes: wait until none comes back.
const settle = async (page) => { for (let i = 0; i < 10; i++) { await calm(page); await page.waitForTimeout(450); if (i >= 3 && !(await page.evaluate(() => !!window.__empires.ui.modalKind))) break; } await page.evaluate(() => { const E = window.__empires; E.ui.renderHud(true); E.ui.setSpeed(1); }); await page.waitForTimeout(300); };
// A window that opens grows in (CSS animation): measure it once it has finished, not halfway (finite animations only).
const settled = (page) => page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming?.().iterations !== Infinity).map((a) => a.finished.catch(() => null))), new Promise((r) => setTimeout(r, 3000))]));
// Sizes are measured at rest: entry animations (a card popping in scales its buttons for 0.25 s) finish first
// — under load the measure could land mid-animation and read a 44 px button as 41 px (seen 2026-12-27).
const measure = async (page) => { await page.addStyleTag({ content: '.diag { display: none !important; }' }); await settled(page); return page.evaluate(MEASURE); };

/** A studio with everything to show: a released game, four people, two pets, applicants; one game in production (two with `two`). */
async function studio(browser, size, { two = false, text = 'm' } = {}) {
  const ctx = await browser.newContext({ ...SIZES[size] });
  if (text !== 'm') await ctx.addInitScript((t) => localStorage.setItem('empires.a11y', JSON.stringify({ text: t })), text);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=7`);
  await page.waitForSelector('#start-game');
  await page.click('#start-game');
  await page.waitForTimeout(300);
  await page.evaluate((two) => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' });
    E.unlockAll();
    s.company.money = 250000;
    g.dispatch({ type: 'start_project', name: 'Kart Mania', topicId: 'kart', size: 'small', focus: 0.5, budget: 1000, days: 35, price: 9.99 });
    E.play(8 * 60);
    E.readyToMove(); g.dispatch({ type: 'expand_office' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 4; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Lia', 'Teo', 'Mar', 'Noa'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: i === 0 ? 6 : 3 }, trait: 'sociable', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
    const staff = s.empirians.filter((e) => e.id !== s.founderId);
    g.dispatch({ type: 'set_team', empirianId: staff[0].id, team: 'side' }); g.dispatch({ type: 'set_team', empirianId: staff[1].id, team: 'side' });
    for (const id of ['nico', 'lucky']) g.dispatch({ type: 'adopt_pet', pet: id });
    fit('desk_basic');
    g.dispatch({ type: 'start_project', name: 'Galaxy Farm', topicId: 'space-farm', size: 'medium', focus: 0.5, budget: 3000, days: 70, price: 14.99 });
    if (two) g.dispatch({ type: 'start_project', name: 'Pirate Pals', topicId: 'pirates', size: 'small', focus: 0.5, budget: 1000, days: 49, price: 9.99, secondTeam: true });
    for (const n of ['Ruth', 'Iker', 'Sara']) s.hiring.candidates.push({ id: `C${n}`, name: n, appearance: { skin: 1, hairStyle: 3, hairColor: 2, top: 1, topColor: 2, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 3 }, trait: 'sociable', salary: 400, expiresDay: 999 });
    E.play(8 * 5);
  }, two);
  await settle(page);
  return { ctx, page, errors };
}

const WINDOWS = [
  ['project', () => window.__empires.ui.showProjectPanel()],
  ['team', () => window.__empires.ui.showTeam()],
  ['finance', () => window.__empires.ui.showFinance()],
  ['research', () => window.__empires.ui.showResearch()],
  ['games', () => window.__empires.ui.showProducts()],
  ['daily', () => window.__empires.ui.showDaily()],
  ['notices', () => window.__empires.ui.showNotices()],
  ['pets', () => window.__empires.ui.showPets()],
  ['menu', () => window.__empires.ui.showMenu()],
  ['overview', () => window.__empires.ui.showOverview()], // D-212: the Studio's overview (was the hub)
  ['results', () => { const E = window.__empires; E.ui.showResults(E.game.state.projects.find((p) => p.phase === 'released').id); }],
  ['empirian', () => { const E = window.__empires; E.scene.onTap({ kind: 'empirian', id: E.game.state.empirians.at(-1).id }); }],
];

/** Taps a sequence of selectors (each must be visible) and returns the window that ends open. */
async function taps(page, sels, again = true) {
  for (const sel of sels) {
    // The world can ask something at any moment (a decision): a player answers it and starts the route again.
    // X4 (D-242): so can the team (an activity opens by itself); a player sets it aside with «Later» and goes on.
    if (again && (await page.evaluate(() => ['decision', 'activity'].includes(window.__empires.ui.modalKind)))) { for (let k = 0; k < 4; k++) { await calm(page); await page.waitForTimeout(450); if (!(await page.evaluate(() => ['decision', 'activity'].includes(window.__empires.ui.modalKind)))) break; } return taps(page, sels, false); }
    const el = page.locator(sel).first();
    if (!(await el.isVisible().catch(() => false))) return { ok: false, why: `${sel} not visible (open: ${await page.evaluate(() => window.__empires.ui.modalKind ?? '-')}; ${await page.evaluate(() => [...document.querySelectorAll('.backdrop [id^=hub-]')].map((e) => e.id).join(','))})` };
    const why = await el.click({ timeout: 4000 }).then(() => null, async () => `${sel} covered by «${await page.evaluate(() => window.__empires.ui.modalKind ?? document.querySelector('.backdrop')?.className ?? '?')}»`);
    if (why && /decision|activity/.test(why)) { // the world asked something: answer (or set the activity aside), then go on
      // Answering can uncover what was waiting behind (an activity opens once the window in front closes), and with two
      // games at 1x another question can come a moment later: a player answers each and taps again (up to three times).
      let again2 = null;
      for (let tries = 0; tries < 3; tries++) {
        for (let k = 0; k < 4; k++) { await calm(page); await page.waitForTimeout(450); if (!(await page.evaluate(() => ['decision', 'activity'].includes(window.__empires.ui.modalKind)))) break; }
        again2 = await el.click({ timeout: 4000 }).then(() => null, async () => `${sel} still covered after answering ` + JSON.stringify(await page.evaluate((q) => { const E = window.__empires; const r = document.querySelector(q).getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { modal: E.ui.modalKind, activity: E.game.state.activity?.kind ?? null, decision: E.game.state.pendingDecision?.kind ?? null, top: top && (top.id || top.className || top.tagName), log: E.ui.modalLog.slice(-6) }; }, sel)));
        if (!again2 || !/"modal":"(decision|activity)"/.test(again2)) break;
      }
      if (again2) return { ok: false, why: again2 };
    }
    else if (why) return { ok: false, why };
    await page.waitForTimeout(350);
  }
  return { ok: true, modal: await page.evaluate(() => window.__empires.ui.modalKind ?? null), decor: await page.evaluate(() => !!document.querySelector('.decor-dock')) };
}
// Back to the office, running at 1x, with nothing asking (a decision that pops up is answered, like a player would).
const reset = async (page) => { await page.evaluate(() => { window.__empires.ui.decor.close?.(); }); await page.keyboard.press('Escape').catch(() => {}); await calm(page); await page.evaluate(() => window.__empires.ui.setSpeed(1)); await page.waitForTimeout(250); await calm(page); };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

  for (const size of ['portrait', 'landscape', 'laptop']) {
    const phone = size !== 'laptop';
    const { ctx, page, errors } = await studio(browser, size);
    const m = await measure(page);
    await page.screenshot({ path: path.join(out, `${size}-office.png`) });
    // Counting everything, the second team's line included (D-175: it is inside the main game's pill).
    // D-212: the bar of sections holds seven fixed destinations; the goal counts the game's other controls in the bars.
    check(`${size}: ${phone ? '≤6' : '≤8'} controls in the bars with a game in production (second team free), besides the ≤7 sections`, m.hudControls <= (phone ? 6 : 8) && m.railControls <= 7, `${m.hudControls}: ${m.hudIds.join(', ')} · sections ${m.railControls}`);
    check(`${size}: the top bar is one row`, m.hudRows === 1, `rows ${m.hudRows}`);
    check(`${size}: nothing in the bars is cut off`, m.cut.length === 0, m.cut.join(' | '));
    check(`${size}: no badge counters (one dot at most)`, m.badges === 0, `badges ${m.badges}`);
    if (phone) check(`${size}: the bars' controls measure ≥44 px`, m.small.length === 0, m.small.join(', '));

    // Notices: three at once, one on screen.
    await page.evaluate(() => { const ui = window.__empires.ui; ui.toast('Uno', 'star'); ui.toast('Dos', 'coin'); ui.toast('Tres'); });
    await page.waitForTimeout(400);
    const floating = await page.evaluate(() => [...document.querySelectorAll('.toast')].filter((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none').length);
    check(`${size}: one floating notice at a time`, floating === 1, `visible ${floating}`);
    await page.waitForTimeout(4500);

    // Windows: fit, nothing cut, buttons big enough on touch.
    for (const [name, fn] of WINDOWS) {
      await calm(page);
      await page.evaluate(fn);
      await page.waitForTimeout(450);
      await settled(page);
      const w = await measure(page);
      if (phone) {
        await page.screenshot({ path: path.join(out, `${size}-${name}.png`) });
        // D-212 (owner, 2026-12-27): upright, a window fits in 1.5 screens; sideways its panel may scroll (shown as data).
        if (size === 'portrait') check(`${size}: ${name} fits in 1.5 screens with «more» closed`, w.screens <= 1.5, `${w.screens} screens, ${w.words} words`);
        else console.log(`INFO  ${size}: ${name} measures ${w.screens} screens (${w.words} words); sideways panels scroll (D-212)`);
      }
      check(`${size}: ${name} has no text cut off`, w.cut.length === 0, w.cut.join(' | '));
      if (phone) check(`${size}: ${name}'s controls measure ≥44 px`, w.small.length === 0, w.small.join(', '));
      await page.evaluate(() => window.__empires.ui.closeModal(true));
    }

    // Common actions, tapped like a player, from the office.
    await settle(page);
    // D-212: one navigation on every screen — the bar of sections (Studio's overview offers the best applicant when a
    // desk is free, the bell is in the status bar). Every common action stays within two taps from the office.
    const tap = phone ? 'tap' : 'click';
    const ROUTES = [
      [`finances (1 ${tap})`, ['#hud-money'], 'finance'],
      [`project (1 ${tap})`, ['#hud-project'], 'project'],
      [`pause (1 ${tap})`, ['#hud-playpause'], null],
      [`speed ×2 (2 ${tap}s)`, ['#hud-speed-menu', '[data-speed="2"]'], null],
      [`team (2 ${tap}s)`, ['#hud-studio', '[data-sec-tab="team"]'], 'team'],
      // Studio opens on the tab it was left on (D-212): the best applicant is in the overview, every applicant in Team.
      [`hire (2 ${tap}s)`, ['#hud-studio', '#hub-hire:not([disabled]), .candidate [data-hire]:not([disabled])'], 'hire'],
      [`decorate (1 ${tap})`, ['#hud-decor'], 'decor'],
      [`notices (1 ${tap})`, ['#hud-notices'], 'notices'],
      [`games (2 ${tap}s)`, ['#hud-games', '[data-sec-tab="products"]'], 'products'],
      [`menu (1 ${tap})`, ['#hud-menu'], 'menu'],
    ];
    for (const [what, sels, want] of ROUTES) {
      await reset(page);
      const speed0 = await page.evaluate(() => window.__empires.game.clock.speed);
      const staff0 = await page.evaluate(() => window.__empires.game.state.empirians.length);
      let r = await taps(page, sels);
      // A decision popped up instead of the window (asked by the game just then, not by the tap): answer it like a
      // player and take the same route again, once — it must still open in the same number of taps.
      if (r.ok && want && want !== 'decor' && want !== 'hire' && r.modal === 'decision') { await page.waitForTimeout(900); await calm(page); await reset(page); r = await taps(page, sels); }
      // A decision popped up after the tap (it shows 650 ms after it is asked, and stops the clock): answer it like a player.
      if (r.ok && !want && (r.modal === 'decision' || (await page.evaluate(() => !!window.__empires.game.state.pendingDecision)))) { await page.waitForTimeout(900); await calm(page); await page.waitForTimeout(150); }
      let ok = r.ok;
      if (ok && want === 'hire') ok = await page.evaluate((n) => window.__empires.game.state.empirians.length === n + 1, staff0);
      else if (ok && want === 'decor') ok = r.decor;
      else if (ok && want) ok = r.modal === want;
      else if (ok && what.startsWith('pause')) ok = await page.evaluate(() => window.__empires.game.clock.speed === 0);
      else if (ok && what.startsWith('speed')) ok = await page.evaluate(() => window.__empires.game.clock.speed === 2);
      const after = ok ? '' : await page.evaluate(() => { const E = window.__empires; return ` now ${E.game.clock.speed}, last ${E.ui.lastPlaySpeed}, resume ${E.ui.resumeSpeed}, pending ${!!E.game.state.pendingDecision}, log ${(E.ui.modalLog ?? []).slice(-4).join(' / ')}`; });
      check(`${size}: ${what}`, ok, r.ok ? `open: ${r.modal ?? (r.decor ? 'decor' : '-')} (speed before ${speed0})${after}` : r.why);
    }
    await reset(page);
    check(`${size}: no page errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // Two games at once: still ≤8 on a laptop (the second game is a line in the main pill, D-175), and the
  // second game two clicks away (the pill, then its tab in the project panel).
  {
    const { ctx, page } = await studio(browser, 'laptop', { two: true });
    const m = await measure(page);
    check('laptop, two games: ≤8 controls in the bars', m.hudControls <= 8, `${m.hudControls}: ${m.hudIds.join(', ')}`);
    check('laptop, two games: the second game shows in the main pill', await page.isVisible('#hud-project #hud-second'));
    const r = await taps(page, ['#hud-project', '#pp-tab-second']);
    const second = await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects.find((x) => x.id === s.secondProjectId); return !!p && document.querySelector('#project-panel h2')?.textContent === p.name; });
    check('laptop, two games: the second game in 2 clicks', r.ok && second, r.ok ? '' : r.why);
    await ctx.close();
  }
  {
    const { ctx, page } = await studio(browser, 'portrait', { two: true });
    const m = await measure(page);
    check('portrait, two games: still ≤6 controls in the bars', m.hudControls <= 6, `${m.hudControls}: ${m.hudIds.join(', ')}`);
    await ctx.close();
  }

  // Text at 130 %: nothing cut or overlapping in the bars, windows still readable.
  for (const size of ['portrait', 'landscape']) {
    const { ctx, page } = await studio(browser, size, { text: 'xl' });
    const m = await measure(page);
    await page.screenshot({ path: path.join(out, `${size}-xl-office.png`) });
    check(`${size} at 130 %: the text size is on`, await page.evaluate(() => document.documentElement.classList.contains('text-xl')));
    check(`${size} at 130 %: nothing in the bars is cut off`, m.cut.length === 0, m.cut.join(' | '));
    check(`${size} at 130 %: nothing in the bars is covered`, !m.covered.some((c) => /^hud-/.test(c)), m.covered.join(', '));
    check(`${size} at 130 %: the top bar is one row`, m.hudRows === 1, `rows ${m.hudRows}`);
    for (const [name, fn] of WINDOWS) {
      await calm(page);
      await page.evaluate(fn);
      await page.waitForTimeout(400);
      const w = await measure(page);
      check(`${size} at 130 %: ${name} has no text cut off`, w.cut.length === 0, w.cut.join(' | '));
      await page.evaluate(() => window.__empires.ui.closeModal(true));
    }
    await ctx.close();
  }

  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
