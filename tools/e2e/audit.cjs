/**
 * UI and mobile audit (Road to Alpha, blocks 16–17). Plays the same scripted
 * studio (fixed seed) at several screen sizes and orientations, opens every
 * main window, takes a screenshot of each and measures what a person would
 * notice — all inside the browser, no network:
 * - the page scrolls sideways (content wider than the screen);
 * - buttons or inputs cut off by the screen edge (not reachable);
 * - on touch screens, tap targets smaller than 44 × 44 px (0.39.0; was 32);
 * - text smaller than 11 px; text cut inside its box (a label wider than its button);
 * - the window's close button covered or off-screen;
 * - D-212: a window that scrolls anywhere but its body (head and main buttons always in sight); and controls
 *   under 44 px also with a mouse.
 * Emulation only (Chromium, software GPU): it says nothing about a real
 * phone's speed or its browser quirks — see the physical checklist in docs.
 * Usage: node tools/e2e/audit.cjs http://localhost:4173 <outDir> [sizes]
 *   sizes (optional, comma-separated ids): desktop,laptop,tabletL,tabletP,phoneL,phoneP,smallL,smallP,ipadP,tallP,ip16P,ip16L
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const fs = require('fs');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-audit';
const only = (process.argv[4] || '').split(',').filter(Boolean);
fs.mkdirSync(out, { recursive: true });

/** Minimum tap target on touch screens (px). */
const TAP = Number(process.env.EMPIRES_TAP || 44); // 0.39.0: 44 px (was 32): Apple's and Google's guidance
const SIZES = [
  { id: 'desktop', w: 1440, h: 900, touch: false },
  { id: 'laptop', w: 1280, h: 720, touch: false },
  { id: 'tabletL', w: 1180, h: 820, touch: true },
  { id: 'tabletP', w: 820, h: 1180, touch: true },
  { id: 'phoneL', w: 844, h: 390, touch: true },
  { id: 'phoneP', w: 390, h: 844, touch: true },
  { id: 'smallL', w: 667, h: 375, touch: true },
  { id: 'smallP', w: 360, h: 640, touch: true },
  // 0.39.0: an iPad in portrait and a tall Android phone (20:9).
  { id: 'ipadP', w: 1024, h: 1366, touch: true },
  { id: 'tallP', w: 412, h: 915, touch: true },
  // 0.42.x: the owner's iPhone 16 Pro Max (CSS pixels), portrait and landscape.
  // Its safe areas (Dynamic Island, home indicator), which a desktop browser does not apply: [top, right, bottom, left].
  { id: 'ip16P', w: 440, h: 956, touch: true, mobile: true, safe: [62, 0, 34, 0] },
  { id: 'ip16L', w: 956, h: 440, touch: true, mobile: true, safe: [0, 62, 21, 62] },
].filter((s) => !only.length || only.includes(s.id));

/** Everything measured inside the page for the current screen. */
function measure(arg) {
  const touch = typeof arg === 'object' ? arg.touch : arg;
  const TAP = typeof arg === 'object' ? arg.tap : 32;
  const W = innerWidth, H = innerHeight;
  // Inside a closed «More» (details) a control is not rendered, though Chromium may still give it a box: not on screen.
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05 && !el.closest('details:not([open]) > :not(summary)'); };
  const label = (el) => (el.id ? `#${el.id}` : '') + (el.dataset && Object.keys(el.dataset).length ? `[${Object.entries(el.dataset).map(([k, v]) => `${k}=${v}`).join(',')}]` : '') + ` «${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 24)}»`;
  const issues = [];
  const doc = document.scrollingElement;
  if (doc.scrollWidth > W + 1) issues.push({ kind: 'page_scrolls_sideways', detail: `${doc.scrollWidth}px > ${W}px` });
  // The open window (or the HUD when none) is what the player is looking at.
  const modal = document.querySelector('.backdrop .card') || null;
  const scope = modal || document.body;
  const controls = [...scope.querySelectorAll('button, input, select, a[href], [role="button"]')].filter(vis);
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    // Inside a scrollable container, being below the fold is fine (it can be scrolled to); cut sideways is not.
    let scroller = el.parentElement; while (scroller && scroller !== document.body && !(scroller.scrollHeight > scroller.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    const inScroller = scroller && scroller !== document.body;
    // Inside a row that scrolls sideways (and itself fits the screen), a control past the edge can be swiped to.
    let hs = el.parentElement; while (hs && hs !== document.body && !(hs.scrollWidth > hs.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(hs).overflowX))) hs = hs.parentElement;
    const hsr = hs && hs !== document.body ? hs.getBoundingClientRect() : null;
    const inRow = hsr && hsr.left >= -1 && hsr.right <= W + 1;
    if (!inRow && (r.right > W + 1 || r.left < -1)) issues.push({ kind: 'control_cut_sideways', detail: label(el) });
    else if (!inScroller && (r.bottom > H + 1 || r.top < -1)) issues.push({ kind: 'control_off_screen', detail: label(el) });
    if ((touch || arg.tapAll) && el.type !== 'range' && el.type !== 'checkbox' && (r.width < TAP || r.height < TAP) && !el.closest('.diag')) issues.push({ kind: 'small_tap_target', detail: `${label(el)} ${Math.round(r.width)}×${Math.round(r.height)}` });
    if (el.tagName === 'BUTTON' && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === 'hidden') issues.push({ kind: 'text_cut', detail: label(el) });
  }
  // D-212 (replaces B7's «nothing scrolls»): a window scrolls in one place only — its body (`.sheet-body`, or the
  // decoration catalogue's `.decor-scroll`), with its head and main buttons fixed. Any other area that scrolls up and
  // down (a box scrolling inside the body, a whole card scrolling with its buttons) is reported.
  {
    const roots = [modal, document.querySelector('.decor-cat-panel')].filter(Boolean);
    for (const root of roots) for (const el of [root, ...root.querySelectorAll('*')]) {
      if (!vis(el) || el.matches('.sheet-body, .decor-scroll')) continue;
      const oy = getComputedStyle(el).overflowY;
      if (/(auto|scroll)/.test(oy) && el.scrollHeight > el.clientHeight + 2) issues.push({ kind: 'window_scrolls', detail: `${label(el).slice(0, 40)}.${String(el.className).split(' ')[0]} +${el.scrollHeight - el.clientHeight}px` });
    }
  }
  const texts = [...scope.querySelectorAll('*')].filter((el) => el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && vis(el) && !el.closest('.diag'));
  const tiny = texts.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 11);
  if (tiny.length) issues.push({ kind: 'tiny_text', detail: `${tiny.length} × (${[...new Set(tiny.slice(0, 4).map((e) => `${e.className || e.tagName}:${getComputedStyle(e).fontSize}`))].join(', ')})` });
  if (modal) {
    const close = modal.querySelector('.close');
    if (close) {
      const r = close.getBoundingClientRect();
      const top = document.elementFromPoint(Math.min(W - 1, r.left + r.width / 2), Math.min(H - 1, r.top + r.height / 2));
      if (r.top < 0 || r.right > W || (top && !close.contains(top))) issues.push({ kind: 'close_hidden', detail: '' });
    }
    const mr = modal.getBoundingClientRect();
    if (mr.width > W + 1) issues.push({ kind: 'window_wider_than_screen', detail: `${Math.round(mr.width)} > ${W}` });
  }
  // 0.39.0: HUD pieces must never cover each other (top bars, bottom bar).
  {
    const hud = [...document.querySelectorAll('.hud-tl > *, .hud-tr > *, .hud-top > .status-pill, .hud-right > *, .hud-nav > *, .hud-bottom > *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; });
    for (let a = 0; a < hud.length; a++) for (let b = a + 1; b < hud.length; b++) {
      if (hud[a].contains(hud[b]) || hud[b].contains(hud[a])) continue;
      const ra = hud[a].getBoundingClientRect(), rb = hud[b].getBoundingClientRect();
      const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ox > 4 && oy > 4) issues.push({ kind: 'hud_overlap', detail: `${label(hud[a])} × ${label(hud[b])}` });
    }
  }
  return { issues, controls: controls.length };
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = {};
  for (const size of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, hasTouch: size.touch, isMobile: size.mobile ?? (size.touch && size.w < 900), deviceScaleFactor: 1 });
    const page = npAware(await ctx.newPage());
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const rows = (report[size.id] = { size: `${size.w}×${size.h}${size.touch ? ' touch' : ''}`, screens: {}, errors });
    const snap = async (name, wait = 350) => {
      await page.waitForTimeout(wait);
      await page.addStyleTag({ content: '.diag{display:none!important}' });
      if (size.safe) await page.addStyleTag({ content: `:root{--safe-top:${size.safe[0]}px;--safe-right:${size.safe[1]}px;--safe-bottom:${size.safe[2]}px;--safe-left:${size.safe[3]}px}` });
      const m = await page.evaluate(measure, { touch: size.touch, tap: TAP, tapAll: true });
      rows.screens[name] = m;
      await page.screenshot({ path: path.join(out, `${size.id}-${name}.jpg`), type: 'jpeg', quality: 70 });
    };
    const closeAll = async () => { for (let i = 0; i < 12 && (await page.isVisible('.backdrop')); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); if (await page.isVisible('.backdrop .close')) { await page.click('.backdrop .close').catch(() => {}); await page.waitForTimeout(150); } } };
    const ev = (fn, arg) => page.evaluate(fn, arg);
    await page.goto(`${base}/?fresh&debug&seed=777`);
    await page.waitForTimeout(1800);
    await snap('01-founder');
    await page.click('#start-game');
    await page.waitForTimeout(600);
    await snap('02-first-room');
    await ev(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); });
    await closeAll();
    // A studio with some history: unlocks, a team, two released games and a game in progress.
    await ev(() => {
      const E = window.__empires, g = E.game, s = g.state;
      E.unlockAll();
      s.company.money = 90000;
      for (const name of ['Isla', 'Kart']) {
        g.dispatch({ type: 'start_project', name, topicId: name === 'Isla' ? 'pirates' : 'kart', size: 'small', focus: 0.5, budget: 1500, days: 42, price: 9.99 });
        for (let i = 0; i < 60000 && s.activeProjectId; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else g.tick(); }
        for (let i = 0; i < 8 * 30; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else g.tick(); }
      }
      g.dispatch({ type: 'start_project', name: 'Robots', topicId: 'robots', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
      for (let i = 0; i < 8 * 6; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); else g.tick(); }
      E.ui.setSpeed(0);
      E.ui.renderHud(true);
    });
    await closeAll();
    await snap('03-hud-working');
    const screens = [
      ['04-new-project', () => { window.__empires.ui.showNewProject(); }],
      ['05-project', () => window.__empires.ui.showProjectPanel()],
      ['06-results', () => { const s = window.__empires.game.state; window.__empires.ui.showResults(s.projects.find((p) => p.result).id); }],
      ['07-products', () => window.__empires.ui.showProducts()],
      ['08-story', () => window.__empires.ui.showStory()],
      ['09-team', () => window.__empires.ui.showTeam()],
      ['10-daily', () => window.__empires.ui.showDaily()],
      ['11-finance', () => window.__empires.ui.showFinance()],
      ['12-contracts', () => window.__empires.ui.showContracts()],
      ['13-research', () => window.__empires.ui.showResearch()],
      ['14-menu', () => window.__empires.ui.showMenu()],
      ['15-help', () => window.__empires.ui.showHelp()],
    ];
    for (const [name, fn] of screens) {
      await closeAll();
      try { await ev(fn); } catch (e) { rows.screens[name] = { error: String(e.message || e) }; continue; }
      await snap(name, 500);
    }
    await closeAll();
    // A decision (the game asks something).
    await ev(() => window.__empires.forceEvent('team_idea'));
    await snap('16-decision', 500);
    await ev(() => { const E = window.__empires, g = E.game, d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0].id }); });
    await closeAll();
    // Decoration mode.
    await page.keyboard.press('d');
    await snap('17-decor', 600);
    await page.keyboard.press('Escape');
    await ctx.close();
    const n = Object.values(rows.screens).reduce((a, x) => a + (x.issues ? x.issues.length : 0), 0);
    console.log(`${size.id.padEnd(8)} ${rows.size.padEnd(16)} issues=${n} errors=${errors.length}`);
  }
  fs.writeFileSync(path.join(out, 'audit.json'), JSON.stringify(report, null, 2));
  // A short summary: issues by kind and screen.
  const lines = [];
  for (const [id, r] of Object.entries(report)) for (const [scr, m] of Object.entries(r.screens)) for (const i of m.issues || []) lines.push(`${id}\t${scr}\t${i.kind}\t${i.detail}`);
  fs.writeFileSync(path.join(out, 'audit.tsv'), lines.join('\n') + '\n');
  const byKind = {};
  for (const l of lines) { const k = l.split('\t')[2]; byKind[k] = (byKind[k] || 0) + 1; }
  console.log('by kind:', JSON.stringify(byKind));
  await browser.close();
  // Regression guard (0.35.0): any issue or page error fails the run (the 0.35 audit left none).
  const errs = Object.values(report).reduce((a, r) => a + r.errors.length, 0);
  if (lines.length || errs) { console.log(`FAIL ${lines.length} issues, ${errs} page errors`); process.exit(2); }
  console.log('audit clean');
})().catch((e) => { console.error(e); process.exit(1); });
