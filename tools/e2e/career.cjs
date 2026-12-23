/**
 * 0.37.0 career audit: a heuristic player plays a long career THROUGH THE REAL UI
 * (every window is answered by clicking it, every game is started from the
 * new-game dialog, hiring from the team card) and the script measures what the
 * player lives through: interruptions per month, repeated windows, quiet
 * stretches, unlocks, goals that never change, page errors.
 * Time passes with the debug helper (one day per step) — never skipping a window.
 * Usage: node tools/e2e/career.cjs http://localhost:4173 <outDir> [days=720] [seed=401]
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const fs = require('fs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-career';
const DAYS = Number(process.argv[4] || 720);
const SEED = Number(process.argv[5] || 401);
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = npAware(await browser.newPage({ viewport: { width: 1440, height: 900 } }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.goto(`${base}/?fresh&debug&seed=${SEED}`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(800);

  const log = []; // { day, kind, what }
  const windows = {}; // kind/title → count
  const goals = []; // { day, text }
  const shots = new Set();
  let lastEventDay = 0, longestQuiet = { from: 0, len: 0 };
  let started = 0, optionTurn = 0, hires = 0;
  const S = () => page.evaluate(() => { const s = window.__empires.game.state; return { day: s.day, money: Math.round(s.company.money), active: !!s.activeProjectId, contract: !!s.contracts.active, support: !!s.support, research: !!s.research, pending: s.pendingDecision?.kind ?? null, games: s.projects.filter((p) => p.result).length, team: s.empirians.length, cands: s.hiring.candidates.length, unlocked: Object.keys(s.progress?.days ?? {}), modal: window.__empires.ui.modalKind || '', goal: document.querySelector('#hud-goal')?.textContent?.trim() ?? '' }; });
  const note = (day, kind, what) => { log.push({ day, kind, what }); windows[`${kind}:${what}`] = (windows[`${kind}:${what}`] ?? 0) + 1; if (day - lastEventDay > longestQuiet.len) longestQuiet = { from: lastEventDay, len: day - lastEventDay }; lastEventDay = day; };
  /** Click without waiting forever: a window that pops up in between (a decision arrives ~0.6 s after its event) is answered by the main loop. */
  const tap = async (sel) => { try { await page.click(sel, { timeout: 1500 }); return true; } catch { return false; } };
  const shot = async (name) => { if (shots.has(name)) return; shots.add(name); await page.screenshot({ path: path.join(out, `${name}.png`) }); };

  /** Answer whatever window is open, by clicking it. Returns true if something was handled. */
  const handleWindow = async (s) => {
    if (await page.isVisible('.card.decision')) {
      const kind = s.pending ?? 'decision';
      note(s.day, 'decision', kind);
      await shot(`decision-${kind}`);
      const n = await page.$$eval('.card.decision button.option:not([disabled])', (xs) => xs.length);
      // Deadline: release; otherwise rotate through the options (a varied, not optimal, player).
      const ids = await page.$$eval('.card.decision button.option:not([disabled])', (xs) => xs.map((x) => x.dataset.option));
      const pick = ids.includes('release') ? 'release' : ids[optionTurn++ % Math.max(1, n)];
      if (!(await tap(`.card.decision button.option[data-option="${pick}"]`))) return false;
      await page.waitForTimeout(250);
      return true;
    }
    if (await page.isVisible('.backdrop')) {
      const kind = s.modal || (await page.evaluate(() => document.querySelector('.backdrop .card')?.className ?? 'card'));
      note(s.day, 'window', kind.replace(/:.*/, ''));
      await shot(`window-${kind.replace(/[^a-z0-9_-]/gi, '_').slice(0, 40)}`);
      if (!(await page.isVisible('.card .close')) || !(await tap('.card .close'))) await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
      return true;
    }
    return false;
  };

  let lastReport = 0;
  try {
  for (let step = 0; step < DAYS * 3; step++) {
    let s = await S();
    if (s.day >= DAYS) break;
    if (s.day - lastReport >= 30) { lastReport = s.day; console.log(`day ${s.day} games ${s.games} team ${s.team} money ${s.money}`); }
    // Windows first (a player answers what is in front of them).
    let guard = 0;
    while (guard++ < 8 && (await handleWindow(s))) s = await S();
    if (s.goal && goals[goals.length - 1]?.text !== s.goal) goals.push({ day: s.day, text: s.goal });
    // Hire when there are applicants, money and a free desk (through the team card).
    if (s.cands && s.money > 25000 && s.team < 5 && step % 7 === 0) {
      const desk = await page.evaluate(() => { const E = window.__empires, g = E.game, st = g.state; const free = st.office.items.filter((i) => i.defId.startsWith('desk')).length > st.empirians.length; if (free) return true; for (let z = 0; z < st.office.d; z++) for (let x = 0; x < st.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: 'desk_basic', x, z, rot }).ok) return true; return false; });
      if (desk && (await page.isVisible('#hud-team'))) {
        if (!(await tap('#hud-team'))) continue;
        await page.waitForTimeout(300);
        const btn = await page.$('[data-hire]:not([disabled])');
        if (btn) { try { await btn.click({ timeout: 1500 }); hires++; note(s.day, 'action', 'hire'); } catch { /* a window came first */ } }
        await page.waitForTimeout(300);
        if (await page.isVisible('.card .close')) await tap('.card .close');
        await page.waitForTimeout(200);
        continue;
      }
    }
    // Start a game from the dialog when the studio is free.
    if (!s.active && !s.contract && !s.support && !s.research && (await page.isVisible('#hud-new-project'))) {
      if (!(await tap('#hud-new-project'))) continue;
      await page.waitForTimeout(400);
      if (s.games >= 2 && (await page.isVisible('.seg button:has-text("Mediano")'))) { await tap('.seg button:has-text("Mediano")'); await page.waitForTimeout(150); }
      await shot(`plan-${s.games}`);
      const before = await page.evaluate(() => window.__empires.game.state.projects.length);
      if (!(await tap('#start-project'))) { note(s.day, 'problem', 'start_button_blocked'); continue; }
      await page.waitForTimeout(400);
      const after = await page.evaluate(() => window.__empires.game.state.projects.length);
      if (after > before) { started++; note(s.day, 'action', 'start_game'); }
      else { note(s.day, 'problem', 'start_failed'); await shot(`start-failed-${s.day}`); if (await page.isVisible('.card .close')) await tap('.card .close'); }
      continue;
    }
    if (!s.active && !s.contract && !s.support && !s.research) note(s.day, 'idle', 'nothing_running');
    // One day passes (stops early at a question, which the next loop answers through the UI).
    await page.evaluate(() => window.__empires.advance(8));
    await page.waitForTimeout(60);
  }
  } catch (err) { log.push({ day: -1, kind: 'problem', what: `script: ${String(err.message).split('\n')[0]}` }); }
  const s = await S();
  const perMonth = {};
  for (const e of log.filter((x) => x.kind === 'decision' || x.kind === 'window')) { const m = Math.floor(e.day / 30); perMonth[m] = (perMonth[m] ?? 0) + 1; }
  const idleDays = new Set(log.filter((x) => x.kind === 'idle').map((x) => x.day)).size;
  const summary = {
    seed: SEED, days: s.day, games: s.games, started, team: s.team, hires, money: s.money,
    interruptionsPerMonth: perMonth,
    top: Object.entries(windows).sort((a, b) => b[1] - a[1]).slice(0, 25),
    longestQuiet, idleDays, goals,
    unlocks: s.unlocked, problems: log.filter((x) => x.kind === 'problem'), errors,
  };
  fs.writeFileSync(path.join(out, 'career.json'), JSON.stringify({ summary, log }, null, 2));
  console.log(JSON.stringify(summary, null, 1));
  await browser.close();
})();
