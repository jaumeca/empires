/**
 * Credits e2e (0.37.0, D-108): a team makes a game; the results card names who
 * made it (with hours), and each person's sheet lists the games they made —
 * a late hire's sheet does not. Desktop and phone (landscape).
 * Usage: node tools/e2e/crew.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-crew';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const visible = (page, sel) => page.waitForFunction((s) => { const el = document.querySelector(s); const b = el?.closest('.backdrop'); return !!el && (!b || getComputedStyle(b).opacity === '1'); }, sel, { timeout: 10000 }).then(() => true, () => false);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [label, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 844, height: 390 }]]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const closeAll = async () => { for (let i = 0; i < 8 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); } };
    await page.goto(`${base}/?fresh&debug&seed=211`);
    await page.waitForTimeout(1500);
    await page.click('#start-game');
    await page.waitForTimeout(500);
    const pid = await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 200000; E.ui.setSpeed(0);
      const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
      for (let i = 0; i < 2; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Lia', 'Teo'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 3 }, trait: 'curious', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
      g.dispatch({ type: 'start_project', name: 'Kart Club', topicId: 'kart', size: 'small', focus: 0.7, budget: 1500, days: 42, price: 9.99 });
      const id = s.activeProjectId;
      for (let i = 0; i < 20000 && s.activeProjectId; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[0].id }); else E.advance(1); }
      return id;
    });
    await page.waitForTimeout(2500);
    // The results card opens on its own after the launch.
    const shown = await visible(page, '#res-credits');
    check(`${label}: the results card shows the credits`, shown);
    const credits = shown ? await page.textContent('#res-credits') : '';
    check(`${label}: everyone who worked on it is credited, with hours`, /Lia/.test(credits) && /Teo/.test(credits) && /\d+ h/.test(credits), credits);
    await page.screenshot({ path: path.join(out, `credits-${label}.png`) });
    await closeAll();
    // A late hire: not in this game's credits, no games on their sheet.
    const late = await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
      if (!fit('desk_basic')) { window.__empires.readyToMove(); g.dispatch({ type: 'expand_office' }); fit('desk_basic'); }
      s.hiring.candidates.push({ id: 'H9', name: 'Mar', appearance: { skin: 2, hairStyle: 1, hairColor: 2, top: 1, topColor: 3, pantsColor: 1, accessory: 0 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 3 }, trait: 'curious', salary: 400, expiresDay: 999 });
      g.dispatch({ type: 'hire', candidateId: 'H9' });
      return { lia: s.empirians.find((e) => e.name === 'Lia').id, mar: s.empirians.find((e) => e.name === 'Mar')?.id };
    });
    await closeAll();
    await page.evaluate((id) => window.__empires.ui.showEmpirian(id), late.lia);
    check(`${label}: Lia's sheet lists the game she made`, (await visible(page, '#emp-games')) && /Kart Club/.test(await page.textContent('#emp-games')));
    await page.$eval('#emp-games', (el) => { const c = el.closest('.card'); c.scrollTop = el.offsetTop - 40; });
    await page.screenshot({ path: path.join(out, `sheet-${label}.png`) });
    await closeAll();
    if (late.mar) {
      await page.evaluate((id) => window.__empires.ui.showEmpirian(id), late.mar);
      check(`${label}: a late hire has no games yet`, (await visible(page, '#emp-games')) && !/Kart Club/.test(await page.textContent('#emp-games')));
      await closeAll();
    } else check(`${label}: a late hire could be made`, false);
    const overflow = await page.evaluate(() => [...document.querySelectorAll('.card')].some((c) => c.scrollWidth > c.clientWidth + 1));
    check(`${label}: no horizontal overflow`, !overflow);
    check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
    await page.close();
    void pid;
  }
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
