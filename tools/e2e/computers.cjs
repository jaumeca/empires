/**
 * Computers e2e (M1/M3): choosing the right desk, seeing its computer, buying
 * and installing an upgrade from the desk itself (mouse and touch), from the
 * catalogue with a desk picker, and from an Empirian's sheet; locked models say
 * what they need; the change survives saving and loading.
 * Usage: node tools/e2e/computers.cjs http://localhost:4173 <screenshotDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-e2e';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const touch of [false, true]) {
    const tag = touch ? 'touch' : 'mouse';
    const ctx = await browser.newContext(touch ? { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const st = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__empires.game.state)));
    const press = async (sel) => (touch ? page.tap(sel) : page.click(sel));
    await page.goto(`${base}/?fresh&debug&seed=4`);
    await page.waitForTimeout(1500);
    await page.click('#start-game');
    await page.evaluate(() => { const s = window.__empires.game.state; s.progress = { seen: ['equipment', 'team'], days: {} }; s.company.money = 60000; });
    await page.waitForTimeout(300);
    // A second desk (it comes with the basic computer), then the founder's desk.
    await press('#hud-decor');
    await page.waitForTimeout(300);
    await press('[data-cat="desk"]');
    await press('[data-buy="desk_basic"]');
    await page.waitForTimeout(200);
    await press('#decor-confirm');
    await page.waitForTimeout(300);
    let s = await st();
    const desks = s.office.items.filter((i) => i.defId.startsWith('desk'));
    const second = desks.find((d) => d.uid !== 'I-start-1');
    check(`[${tag}] a second desk with the basic computer`, desks.length === 2 && second.mounts.computer === 'pc_basic');

    // Locked models: shown with what they need, not buyable.
    await press('[data-cat="computer"]');
    await page.waitForTimeout(200);
    const locked = await page.evaluate(() => { const c = document.querySelector('[data-item="pc_quantum"]'); return c ? { cls: c.className, text: c.textContent, disabled: c.querySelector('button').disabled } : null; });
    check(`[${tag}] a top model says what it needs and can't be bought`, !!locked && locked.disabled && /juegos|games/i.test(locked.text) && /★★★★★/.test(locked.text), locked && locked.text.slice(0, 120));
    const open = await page.evaluate(() => [...document.querySelectorAll('#dsec-computer [data-buy]')].filter((b) => !b.disabled).map((b) => b.dataset.buy));
    check(`[${tag}] a new studio can buy only the entry models`, open.length >= 1 && open.every((id) => ['pc_basic', 'pc_recycled'].includes(id)), open.join(','));

    // Unlock by progress (as if the studio had released games and grown).
    await page.evaluate(() => { const s = window.__empires.game.state; for (let i = 0; i < 3; i++) s.projects.push({ id: 'PX' + i, name: 'X' + i, topicId: 'kart', size: 'small', focus: 0.5, pace: 'normal', phase: 'released', startDay: 1, deadlineDay: 2, originalDeadlineDay: 2, budget: 0, spent: 0, price: 9.99, requiredPoints: 1, workDone: { design: 0, tech: 0 }, polishDone: 0, testingDone: 0, ceilingMods: [], bugRateMods: [], bugs: { hidden: 0, known: 0, fixed: 0 }, hype: 0, testFocus: 0.5, decisionsTaken: [], bigIdeaOffered: true, result: { releasedDay: 2, price: 9.99, reviews: [], averageScore: 7, weeklySales: [], totalUnits: 0, revenue: 0, explanation: [] } }); s.company.reputation = 30; });
    // From the desk itself: select the second desk, see its computer, change it.
    await page.evaluate((uid) => window.__empires.ui.decor.onTap({ kind: 'item', uid }), second.uid);
    await page.waitForTimeout(200);
    const gear = await page.evaluate(() => document.querySelector('#desk-pc')?.textContent ?? '');
    check(`[${tag}] the selected desk shows its computer and stars`, /Ordenador básico|Basic computer/.test(gear) && gear.includes('★'), gear);
    await press('#desk-change-pc');
    await page.waitForTimeout(200);
    check(`[${tag}] its own chooser opens`, await page.isVisible('#mount-sheet'));
    await press('[data-install-here="pc_workstation"]');
    await page.waitForTimeout(300);
    s = await st();
    const after = s.office.items.find((i) => i.uid === second.uid);
    const first = s.office.items.find((i) => i.uid === 'I-start-1');
    check(`[${tag}] installed on THAT desk only`, after.mounts.computer === 'pc_workstation' && first.mounts.computer === 'pc_basic');
    check(`[${tag}] the founder did not move desks behind the player's back`, s.office.founderDesk === 'I-start-1', String(s.office.founderDesk));
    check(`[${tag}] paid the price minus the old one`, s.company.money === 60000 - 150 - 300 - 80 - 3600 + 150, String(s.company.money));
    const gear2 = await page.evaluate(() => document.querySelector('#desk-pc')?.textContent ?? '');
    check(`[${tag}] back on the desk, showing the new computer`, /Estación de trabajo|Workstation/.test(gear2), gear2);

    // From the catalogue: the same model on the other desk (no global "installed").
    await press('#decor-close');
    await page.waitForTimeout(200);
    await press('[data-cat="computer"]').catch(() => {});
    await page.waitForTimeout(200);
    const wsBtn = await page.evaluate(() => document.querySelector('[data-buy="pc_workstation"]')?.disabled);
    check(`[${tag}] the model is still buyable for another desk`, wsBtn === false);
    await press('[data-buy="pc_workstation"]');
    await page.waitForTimeout(200);
    const picker = await page.evaluate(() => [...document.querySelectorAll('#desk-pick [data-desk]')].map((b) => ({ uid: b.dataset.desk, disabled: b.disabled })));
    check(`[${tag}] the picker lists both desks; the one that has it is greyed out`, picker.length === 2 && picker.find((p) => p.uid !== 'I-start-1')?.disabled && !picker.find((p) => p.uid === 'I-start-1')?.disabled);
    await press('#desk-pick [data-desk="I-start-1"]');
    await page.waitForTimeout(300);
    s = await st();
    check(`[${tag}] installed on the founder's desk`, s.office.items.find((i) => i.uid === 'I-start-1').mounts.computer === 'pc_workstation');
    await page.screenshot({ path: path.join(out, `computers-${tag}.png`) });
    await press('#decor-done');
    await page.waitForTimeout(300);

    // From an Empirian's sheet: "Upgrade computer" opens their desk's chooser.
    const fid = s.founderId;
    await page.evaluate((id) => window.__empires.scene.onTap({ kind: 'empirian', id }), fid);
    await page.waitForTimeout(300);
    const empPc = await page.evaluate(() => document.querySelector('#emp-pc')?.textContent ?? '');
    check(`[${tag}] the Empirian's sheet shows their computer`, /Estación de trabajo|Workstation/.test(empPc), empPc);
    await press('#emp-pc-upgrade');
    await page.waitForTimeout(400);
    check(`[${tag}] "Upgrade" opens that desk's chooser`, await page.isVisible('#mount-sheet'));
    await press('[data-install-here="pc_dev"]');
    await page.waitForTimeout(300);
    s = await st();
    check(`[${tag}] upgrade installed from the sheet`, s.office.items.find((i) => i.uid === 'I-start-1').mounts.computer === 'pc_dev');
    await press('#decor-done');
    await page.waitForTimeout(300);

    // Saved and loaded: the computers stay.
    // Through the real loading path: the save file in the browser's storage, then the main menu.
    const text = await page.evaluate(() => window.__empires.saveText());
    await page.goto(`${base}/?debug`);
    await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('empires.save.auto', t); }, text);
    await page.goto(`${base}/?debug`);
    await page.waitForTimeout(1800);
    await page.waitForTimeout(1000);
    s = await st();
    check(`[${tag}] computers survive saving and loading`, s.office.items.find((i) => i.uid === 'I-start-1')?.mounts.computer === 'pc_dev' && s.office.items.find((i) => i.uid === second.uid)?.mounts.computer === 'pc_workstation');
    check(`[${tag}] no JavaScript errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  const ok = checks.filter(Boolean).length;
  console.log(`\n${ok}/${checks.length} checks passed`);
  process.exit(ok === checks.length ? 0 : 1);
})();
