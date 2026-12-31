/**
 * Staged moves e2e (Prerelease 1, D-132): the studio proposes a move (a note and a
 * chip, never a window on its own), the window explains it and offers what to do
 * with the furniture; «later» and «we are fine here» are respected; stored
 * furniture is placed again for free; each building looks different.
 * Usage: node tools/e2e/moves.cjs http://localhost:4173 <outDir>
 */
const { chromium, devices } = require('./lib/browser.cjs');
const { decorCat, roomClear } = require('./lib/decor.cjs');
const { waitNote, shownAsNote } = require('./lib/notes.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-moves';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const STAFF = (i) => ({ id: `H${i}`, name: ['Lia', 'Teo', 'Noa', 'Iker', 'Rut', 'Gael', 'Mar', 'Unai', 'Sol', 'Leo'][i], appearance: { skin: i % 8, hairStyle: (i * 3) % 14, hairColor: i % 12, top: i % 8, topColor: (i + 1) % 10, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 4, design: 4, creativity: 5, management: 3 }, trait: 'curious', salary: 300, expiresDay: 9999 });

async function run(browser, label, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=61`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  // A founder and a full first room (three people), money to spare.
  await page.evaluate((staff) => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); E.ui.setSpeed(0);
    s.company.money = 200000;
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 3; i++) { fit('desk_basic'); s.hiring.candidates.push(staff[i]); g.dispatch({ type: 'hire', candidateId: staff[i].id }); }
    s.company.money = 200000;
    E.advance(8);
  }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(STAFF));
  await page.waitForTimeout(600);
  const st = () => page.evaluate(() => { const o = window.__empires.game.state.office; return { size: o.size, offer: o.moveOffer?.to ?? null, reason: o.moveOffer?.reason ?? null, declined: o.moveDeclined ?? [], snooze: o.moveSnoozeUntil ?? 0, storage: (o.storage ?? []).length, w: o.w, d: o.d, items: o.items.length }; });
  let s = await st();
  check(`${label}: the full team brings a proposal`, s.offer === 'studio' && s.reason === 'team', JSON.stringify(s));
  check(`${label}: it is a chip, not a window`, (await page.isVisible('#hud-move')) && !(await page.isVisible('.backdrop')));
  await page.screenshot({ path: path.join(out, `${label}-chip.png`) });
  await page.click('#hud-move');
  await page.waitForTimeout(400);
  check(`${label}: the window explains why`, await page.isVisible('#move-reason'));
  check(`${label}: three furniture choices`, (await page.locator('[data-move-furniture]').count()) === 3);
  await page.screenshot({ path: path.join(out, `${label}-window.png`) });
  await page.click('#move-postpone');
  await page.waitForTimeout(300);
  s = await st();
  check(`${label}: «later» closes it and asks again later`, !s.offer && s.snooze > 0 && !(await page.isVisible('#hud-move')));
  // Time passes: asked again, then declined — and never again.
  await page.evaluate(() => { const E = window.__empires, s = E.game.state; s.day = s.office.moveSnoozeUntil; E.advance(8); });
  await page.waitForTimeout(300);
  s = await st();
  check(`${label}: asked again after the snooze`, s.offer === 'studio');
  await page.click('#hud-move'); await page.waitForTimeout(300);
  await page.click('#move-decline'); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__empires.play(8 * 30); window.__empires.ui.closeModal?.(true); });
  s = await st();
  check(`${label}: a declined move is not proposed again`, !s.offer && s.declined.includes('studio'), JSON.stringify(s));
  // Moving by hand anyway (the Team window's button), storing the loose furniture.
  await page.evaluate(() => { const E = window.__empires; E.ui.closeModal?.(true); E.ui.showExpand(); });
  await page.waitForTimeout(300);
  check(`${label}: no reason without a proposal`, !(await page.isVisible('#move-reason')));
  await page.click('[data-move-furniture="store"]');
  await page.click('#expand-confirm');
  await page.waitForTimeout(800);
  s = await st();
  check(`${label}: moved and stored the loose furniture`, s.size === 'studio' && s.storage > 0, JSON.stringify(s));
  await page.waitForTimeout(2600);
  // UX (D-170): one note at a time, at most three in line — the move brings a burst (news, ideas, raises…), so
  // the comment may go straight to the tray as a notice that matters; either way it reaches the player.
  const note = await waitNote(page, /[«“].+[»”] — /, 20000);
  const quote = note.text || note.trayText;
  check(`${label}: the team comments on the new place`, shownAsNote(note) && /[«“].+[»”] — /.test(quote), `${note.text ? 'floating' : `tray (${note.level}, burst ${note.burst})`}: ${quote.slice(0, 160)}`);
  await page.screenshot({ path: path.join(out, `${label}-studio.png`) });
  // The stored furniture, placed again for free.
  await page.keyboard.press('d'); await page.waitForTimeout(400);
  check(`${label}: a «stored» tab in decoration`, await page.isVisible('[data-cat="stored"]'));
  await decorCat(page, 'stored'); await page.waitForTimeout(300);
  const money0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.locator('[data-place]').first().click(); await page.waitForTimeout(300);
  await page.click('#decor-confirm'); await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ money: window.__empires.game.state.company.money, storage: (window.__empires.game.state.office.storage ?? []).length }));
  check(`${label}: placed for free`, after.money === money0 && after.storage === s.storage - 1, JSON.stringify(after));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  // The next buildings, each with its own look.
  for (const to of ['hq', 'campus']) {
    await page.evaluate(() => { const E = window.__empires, g = E.game; g.state.company.money = 900000;
      // D-141: meet the next building's requirements (own games out, no recent move) — this e2e is about its look.
      // M6: the debug helper reads the thresholds from the game's own config (8 / 18 since M6).
      g.state.day += 60;
      E.readyToMove();
      g.dispatch({ type: 'move_office', furniture: 'keep' }); E.advance(8); E.ui.closeModal?.(true); });
    await page.waitForTimeout(1200);
    s = await st();
    check(`${label}: moved to ${to}`, s.size === to, JSON.stringify(s));
    await page.evaluate(() => window.__empires.scene?.rig?.overview?.());
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(out, `${label}-${to}.png`) });
  }
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'desktop', { viewport: { width: 1440, height: 900 } });
  await run(browser, 'phone', { ...devices['Pixel 7'] });
  await browser.close();
  const ok = checks.filter(Boolean).length;
  console.log(`\n${ok}/${checks.length} checks passed`);
  process.exit(ok === checks.length ? 0 : 1);
})();
