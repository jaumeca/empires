/**
 * 0.43.0: moving a game between devices, end to end, through the real buttons.
 * Three isolated browsers (separate storage, nothing shared):
 *   A — a desktop computer (mouse, 1366×800): plays an advanced game and exports it.
 *   B — an iPhone (touch, iPhone Safari identity, 440×956), never used before: imports A's file
 *       from the main menu, checks every piece of the game, exports it again.
 *   C — an Android phone (touch, 412×915), with its own game in progress: imports B's file
 *       (asked first), then damaged and wrong files (each refused with a clear message, the game untouched),
 *       and old saves from 0.1.
 * The exported files are compared field by field: the game must arrive whole and unchanged,
 * and importing and exporting again and again must not alter it.
 *
 * Usage: node tools/e2e/transfer.cjs http://localhost:4173 <outDir>
 */
const { waitNote } = require('./lib/notes.cjs');
const { chromium } = require('./lib/browser.cjs');
const { SAVE_READER } = require('./lib/saves.cjs');
const path = require('path');
const fs = require('fs');
const { newGameFlow } = require('./lib/title.cjs');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-transfer';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

/** The first difference between two values (path and both sides), or null when equal. */
function firstDiff(a, b, p = 'state') {
  if (a === b) return null;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return `${p}: ${JSON.stringify(a)?.slice(0, 60)} ≠ ${JSON.stringify(b)?.slice(0, 60)}`;
  if (Array.isArray(a) !== Array.isArray(b)) return `${p}: array vs object`;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) { const d = firstDiff(a[k], b[k], `${p}.${k}`); if (d) return d; }
  return null;
}
const readFile = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

async function closeAll(page) {
  for (let i = 0; i < 12 && (await page.isVisible('.backdrop')) && !(await page.isVisible('#menu-export')); i++) {
    // A decision cannot be closed (Escape does nothing): answer it, as the game set-up does (last option).
    if (await page.isVisible('.backdrop .card.decision [data-option]')) await page.click('.backdrop .card.decision [data-option]:not([disabled]) >> nth=-1').catch(() => {});
    else if (await page.isVisible('.backdrop .card .close')) await page.click('.backdrop .card .close').catch(() => {});
    else if (await page.isVisible('.backdrop .card .big-btn')) await page.click('.backdrop .card .big-btn >> nth=-1').catch(() => {});
    else await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
}

async function exportFrom(page, name) {
  // The in-game menu → «Export game»: the file the player gets.
  await closeAll(page);
  if (!(await page.isVisible('#menu-export'))) { await page.click('#hud-menu'); await page.waitForSelector('#menu-export'); }
  const dl = page.waitForEvent('download', { timeout: 10000 });
  await page.click('#menu-export');
  const d = await dl;
  const file = path.join(out, name);
  await d.saveAs(file);
  await page.waitForTimeout(300);
  return { file, suggested: d.suggestedFilename() };
}

/** Import through the real button; returns the file input's accept attribute seen by the device. */
async function importInto(page, file, buttonSel) {
  // From the main menu: Load ▸ Import (opens the games window again if a dialog closed it).
  if (buttonSel === '#load-import' && !(await page.isVisible('#load-import'))) {
    if (await page.isVisible('#title-load')) await page.click('#title-load');
    else { await closeAll(page); if (await page.isVisible('#hud-menu')) { await page.click('#hud-menu'); await page.waitForTimeout(300); } }
    await page.waitForSelector('#load-import', { timeout: 6000 }).catch(() => {});
  }
  const chooser = page.waitForEvent('filechooser', { timeout: 8000 });
  await page.click(buttonSel);
  const fc = await chooser;
  const accept = await fc.element().getAttribute('accept');
  const inPage = await fc.element().evaluate((el) => document.body.contains(el));
  await fc.setFiles(file);
  return { accept, inPage };
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];

  // ---------------------------------------------------------------- A: desktop, an advanced game
  const ctxA = await browser.newContext({ viewport: { width: 1366, height: 800 }, acceptDownloads: true });
  const A = await ctxA.newPage();
  await A.addInitScript(SAVE_READER);
  A.on('pageerror', (e) => errors.push(`A: ${e.message}`));
  await A.goto(`${base}/?fresh&debug&seed=4343`);
  await A.waitForTimeout(1500);
  await A.fill('#founder-name', 'Núria').catch(() => {});
  await A.click('#start-game');
  await A.waitForTimeout(600);
  const built = await A.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' });
    E.ui.setSpeed(0);
    E.unlockAll();
    s.company.name = 'Estudio Ñandú & Cía';
    s.company.money = 160000;
    const done = (r) => r && r.ok;
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (done(g.dispatch({ type: 'buy_item', defId: id, x, z, rot }))) return true; return false; };
    E.readyToMove(); g.dispatch({ type: 'expand_office' });
    const errs = [];
    const run = (cmd) => { const r = g.dispatch(cmd); if (!r.ok) errs.push(`${cmd.type}:${r.error}`); return r; };
    const answer = () => { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else g.tick(); };
    for (let i = 0; i < 3; i++) { if (!fit('desk_basic')) errs.push('desk'); s.hiring.candidates.push({ id: `T${i}`, name: ['Lia', 'Teo', 'Mar'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5 + i, design: 5, creativity: 5, management: 3 }, trait: 'curious', salary: 420, expiresDay: 9999 }); run({ type: 'hire', candidateId: `T${i}` }); }
    for (const id of ['plant', 'bookshelf', 'sofa', 'rug', 'lamp_floor', 'trophy_shelf']) fit(id);
    // Two released games, with the clock running in between (sales, news, HR, bills).
    for (const name of ['Isla Pirata', 'Kart Turbo']) {
      run({ type: 'start_project', name, topicId: name.startsWith('Isla') ? 'pirates' : 'kart', size: 'small', focus: 0.5, budget: 1500, days: 42, price: 9.99 });
      for (let i = 0; i < 20000 && s.activeProjectId; i++) answer();
      for (let i = 0; i < 8 * 20; i++) answer();
    }
    s.company.money = Math.max(s.company.money, 120000);
    run({ type: 'take_loan', product: 'micro' });
    run({ type: 'start_research', techId: 'netcode' });
    const desk = s.office.items.find((i) => i.defId.startsWith('desk'));
    if (desk) run({ type: 'mount_item', defId: 'pc_dev', deskUid: desk.uid });
    const staff = s.empirians.filter((e) => e.id !== s.founderId);
    if (staff[0]) run({ type: 'set_team', empirianId: staff[0].id, team: 'side' });
    run({ type: 'start_project', name: 'Robots 2', topicId: 'robots', size: 'small', focus: 0.5, budget: 1500, days: 63, price: 9.99 });
    for (let i = 0; i < 8 * 10; i++) answer();
    // The last hour may have raised a question: answer it now, so the snapshot below is what gets exported.
    for (let i = 0; i < 5 && s.pendingDecision; i++) answer();
    E.ui.setSpeed(0);
    return {
      day: s.day, money: Math.round(s.company.money), people: s.empirians.length, items: s.office.items.length, size: s.office.size,
      released: s.projects.filter((p) => p.result).length, tech: Object.keys(s.company.tech ?? {}).length + (s.research ? 1 : 0),
      loans: (s.company.loans ?? []).length, active: !!s.activeProjectId, ledger: s.ledger.length, errs: errs.join(' '),
    };
  });
  check('A (desktop) has an advanced game', built.released >= 2 && built.people >= 3 && built.loans >= 1 && !built.errs && built.items > 8 && built.tech >= 1 && built.active, JSON.stringify(built));
  await A.keyboard.press('Escape');
  const ea = await exportFrom(A, 'A-desktop.empires');
  check('A exports a «.empires» file through the menu', /\.empires$/.test(ea.suggested), ea.suggested);
  const fileA = readFile(ea.file);
  check('the file is a complete EMPIRES save (format, version, checksum, state)', fileA.format === 'empires-save' && typeof fileA.schemaVersion === 'number' && /^[0-9a-f]{8}$/.test(fileA.checksum) && !!fileA.state, `${fs.statSync(ea.file).size} bytes, schema ${fileA.schemaVersion}, game ${fileA.gameVersion}`);
  const s = fileA.state;
  const has = {
    company: s.company?.name === 'Estudio Ñandú & Cía', money: Math.round(s.company?.money) === built.money, employees: s.empirians?.length === built.people,
    teams: s.empirians?.some((e) => e.team === 'side'), office: s.office?.size === built.size && s.office?.items?.length === built.items,
    computers: s.office?.items?.some((i) => i.mounts?.computer === 'pc_dev'), research: !!s.research || Object.keys(s.company?.tech ?? {}).length > 0,
    progression: Array.isArray(s.progress?.seen) && s.progress.seen.length > 0, date: s.day === built.day && typeof s.tick === 'number',
    games: s.projects?.filter((p) => p.result).length === built.released, loans: (s.company?.loans ?? []).length === built.loans, rng: !!s.rng && typeof s.seed === 'number',
  };
  const missing = Object.entries(has).filter(([, v]) => !v).map(([k]) => k);
  check('the file holds company, money, employees, teams, office, furniture, computers, research, progression, date, games, loans and the random state', missing.length === 0, missing.length ? `missing: ${missing.join(', ')}` : '');
  await ctxA.close();

  // ---------------------------------------------------------------- B: an iPhone that never opened EMPIRES
  const ctxB = await browser.newContext({ viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true, userAgent: IPHONE_UA, acceptDownloads: true });
  const B = await ctxB.newPage();
  await B.addInitScript(SAVE_READER);
  B.on('pageerror', (e) => errors.push(`B: ${e.message}`));
  await B.goto(base);
  await B.waitForSelector('#title', { timeout: 10000 });
  const emptyB = await B.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('empires.save')).length);
  check('B is a clean browser (no game, no data)', emptyB === 0);
  await B.click('#title-load');
  await B.waitForSelector('#load-import');
  const pickB = await importInto(B, ea.file, '#load-import');
  check('on a phone the file picker has no type filter (iOS/Android grey out «.empires» files otherwise)', !pickB.accept, `accept=${JSON.stringify(pickB.accept)}`);
  check('the file picker is part of the page while open (iOS reports the choice)', pickB.inPage);
  await B.waitForSelector('#hud-menu', { timeout: 15000 });
  await B.waitForTimeout(1500);
  const toastB = (await waitNote(B, /importad|imported/i, 12000)).text; // UX (D-170): one note at a time
  check('B opens the imported game and says so', /importad|imported/i.test(toastB || ''), (toastB || '').slice(0, 60));
  const hudB = await B.evaluate(() => ({ text: document.querySelector('#hud-money')?.innerText ?? '', speed: document.querySelector('.speeds .on, .speeds [aria-pressed="true"]')?.textContent ?? '' }));
  check('the HUD shows the same day and money as on the computer', hudB.text.replace(/\s/g, '').includes(String(built.money).replace(/\B(?=(\d{3})+(?!\d))/g, '.')) && new RegExp(`D[ií]a ?${built.day - Math.floor((built.day - 1) / 365) * 365}\\b`, 'i').test(hudB.text), hudB.text.replace(/\n/g, ' | ').slice(0, 90));
  const storedB = await B.evaluate(() => __readSave('empires.save.auto').state);
  const dB = firstDiff(fileA.state, storedB);
  check('B stored exactly the game that left A (every field)', !dB, dB || '');
  await B.screenshot({ path: path.join(out, 'B-iphone-imported.png') });
  // The game opened paused: nothing moved while we looked.
  await B.waitForTimeout(2500);
  const eb = await exportFrom(B, 'B-iphone.empires');
  const fileB = readFile(eb.file);
  const dAB = firstDiff(fileA.state, fileB.state);
  check('the imported game opens paused (nothing changes before the player resumes)', fileB.state.tick === fileA.state.tick, `tick ${fileA.state.tick} → ${fileB.state.tick}`);
  check('re-exported from B, the game is identical to A\'s (A → B → file)', !dAB, dAB || `checksum ${fileA.checksum} = ${fileB.checksum}`);
  check('…same checksum', fileA.checksum === fileB.checksum);
  await ctxB.close();

  // ---------------------------------------------------------------- C: an Android phone with its own game
  const ctxC = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, userAgent: ANDROID_UA, acceptDownloads: true });
  const C = await ctxC.newPage();
  await C.addInitScript(SAVE_READER);
  C.on('pageerror', (e) => errors.push(`C: ${e.message}`));
  await C.goto(base);
  await C.waitForSelector('#title', { timeout: 10000 });
  await C.click('#title-new');
  await newGameFlow(C, { name: 'Pau', studio: 'Mi Otra Partida' });
  await C.waitForTimeout(1500);
  await closeAll(C);
  await C.click('#hud-menu');
  await C.waitForSelector('#menu-export');
  // Through the menu: the game is saved when the app goes to the background / the page is left.
  await C.goto(base);
  await C.waitForSelector('#title', { timeout: 10000 });
  const ownStored = await C.evaluate(() => __readSaveText('empires.save.auto'));
  check('C has its own game in progress', !!ownStored && JSON.parse(ownStored).state.company.name === 'Mi Otra Partida');
  const ownState = JSON.parse(ownStored).state;

  const tryBad = async (label, content, expect) => {
    const f = path.join(out, `bad-${label}.empires`);
    fs.writeFileSync(f, content);
    if (!(await C.isVisible('#load-import'))) { if (await C.isVisible('#title-load')) await C.click('#title-load'); await C.waitForSelector('#load-import'); }
    // B1 (D-204): an important notice stays until tapped, so the previous refusal may still be on screen — read the new one.
    const seen = await C.$$eval('.toast', (xs) => { for (const x of xs) x.dataset.seen = '1'; return xs.length; });
    void seen;
    await importInto(C, f, '#load-import');
    const toast = await C.waitForSelector('.toast:not([data-seen])', { timeout: 5000 }).then((el) => el.textContent(), () => '');
    await C.waitForTimeout(400);
    const still = await C.evaluate(() => __readSaveText('empires.save.auto'));
    const intact = !!still && firstDiff(JSON.parse(still).state, ownState) === null;
    check(`a ${label} file is refused with a clear message, and the game in progress is untouched`, expect.test(toast || '') && intact && !(await C.isVisible('.card.confirm')), `«${(toast || '').trim().slice(0, 70)}»${intact ? '' : ' — GAME CHANGED'}`);
    await C.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  };
  const textB = fs.readFileSync(eb.file, 'utf8');
  await C.click('#title-load');
  await C.waitForSelector('#load-import');
  await tryBad('truncated', textB.slice(0, Math.floor(textB.length * 0.6)), /incompleto|incomplete/i);
  await tryBad('edited', textB.replace(/"money":(\d+)/, (m, n) => `"money":${Number(n) + 1}`), /dañada|modificó|damaged|changed/i);
  await tryBad('foreign JSON', JSON.stringify({ hello: 'world' }), /no es una partida|not an EMPIRES/i);
  await tryBad('empty', '', /vacío|empty/i);
  await tryBad('image', '\x89PNG\r\n\x1a\n binary', /no es una partida|not an EMPIRES|incompleto|incomplete/i);
  const newer = JSON.parse(textB); newer.schemaVersion = 999;
  await tryBad('newer-version', JSON.stringify(newer), /más nueva|newer/i);
  const noField = JSON.parse(textB); delete noField.state.company; noField.checksum = undefined;
  await tryBad('incomplete', JSON.stringify(noField), /dañada|faltan|damaged|missing/i);

  // A file that went through an editor or a cloud app (byte-order mark, line breaks) is still the same game.
  const bomFile = path.join(out, 'B-with-bom.empires');
  fs.writeFileSync(bomFile, '\uFEFF\r\n' + textB + '\r\n\r\n');
  await importInto(C, bomFile, '#load-import');
  const askedC = await C.waitForSelector('.card.confirm', { timeout: 6000 }).then(() => true, () => false);
  const askText = askedC ? await C.textContent('.card.confirm') : '';
  check('importing over a game in progress asks first, naming both games', askedC && /Ñandú/.test(askText) && /Mi Otra Partida/.test(askText), askText.slice(0, 90));
  await C.click('#confirm-no');
  await C.waitForTimeout(500);
  const afterNo = await C.evaluate(() => __readSave('empires.save.auto').state);
  check('«No» keeps the game in progress exactly as it was', firstDiff(afterNo, ownState) === null);
  check('…and the player is back in the games window (not stranded on a bare menu)', await C.isVisible('#load-import'));
  await importInto(C, bomFile, '#load-import');
  await C.waitForSelector('.card.confirm', { timeout: 6000 });
  await C.click('#confirm-yes');
  await C.waitForSelector('#hud-menu', { timeout: 15000 });
  await C.waitForTimeout(1500);
  const storedC = await C.evaluate(() => ({ cur: __readSave('empires.save.auto').state, bak: __readSave('empires.save.auto.bak1')?.state ?? null }));
  const dBC = firstDiff(fileA.state, storedC.cur);
  check('«Yes» brings in the game from the iPhone, identical to the computer\'s (A → B → C)', !dBC, dBC || '');
  check('…and C\'s previous game is kept as a backup', storedC.bak && storedC.bak.company.name === 'Mi Otra Partida');
  const ec = await exportFrom(C, 'C-android.empires');
  const fileC = readFile(ec.file);
  check('exported again from C: still identical after three devices and three exports', firstDiff(fileA.state, fileC.state) === null && fileC.checksum === fileA.checksum, `checksum ${fileC.checksum}`);
  await C.screenshot({ path: path.join(out, 'C-android-imported.png') });
  await ctxC.close();

  // ---------------------------------------------------------------- old saves (0.1 era, schema 1) on a clean phone
  for (const fx of ['save-v1-released.empires', 'save-v1-pending-decision.empires']) {
    const ctx = await browser.newContext({ viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true, userAgent: IPHONE_UA });
    const P = await ctx.newPage();
    await P.addInitScript(SAVE_READER);
    P.on('pageerror', (e) => errors.push(`${fx}: ${e.message}`));
    await P.goto(base);
    await P.waitForSelector('#title');
    await P.click('#title-load');
    await P.waitForSelector('#load-import');
    await importInto(P, path.join(__dirname, '../../tests/fixtures', fx), '#load-import');
    const ok = await P.waitForSelector('#hud-menu', { timeout: 15000 }).then(() => true, () => false);
    await P.waitForTimeout(800);
    const st = await P.evaluate(() => __readSave('empires.save.auto'));
    const orig = JSON.parse(fs.readFileSync(path.join(__dirname, '../../tests/fixtures', fx), 'utf8'));
    check(`an old save (${fx}, schema ${orig.schemaVersion}) imports on a clean phone and is updated`, ok && st && st.schemaVersion > orig.schemaVersion && st.state.company.name === (orig.state.company?.name ?? orig.state.companyName ?? st.state.company.name) && st.state.day === orig.state.day, st ? `schema ${orig.schemaVersion} → ${st.schemaVersion}, day ${st.state.day}` : 'not loaded');
    await ctx.close();
  }

  check('no page errors in any browser', errors.length === 0, errors.join(' | ').slice(0, 300));
  await browser.close();
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
