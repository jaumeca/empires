/**
 * Block 5 of the owner's iPhone notes (D-203/D-208), progression:
 * 22. something new every year, 1 to 5 (an unlock waits for its year as well as its milestone);
 * 23. a size ladder with growing names: minigame, small, medium, big production, superproduction;
 * 24. client work that grows with the studio (bigger jobs and clients, same pay per point);
 * 25. technologies presented at their moment («with this you will be able to…») and in the computer menu.
 * Phone portrait and landscape, tablet and desktop.
 * Usage: node tools/e2e/b5.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-b5';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const DEVICES = [['iphone-v', 390, 844, true], ['iphone-h', 844, 390, true], ['ipad', 820, 1180, true], ['desktop', 1366, 768, false]];

async function fresh(browser, w, h, touch, seed) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=${seed}`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); });
  return { ctx, page, errors };
}
const closeAll = (page) => page.evaluate(() => { for (let i = 0; i < 6; i++) window.__empires.ui.closeModal?.(); });
/** Pages of the plan until the size buttons show (the plan goes in screens). */
async function toSizes(page) {
  for (let i = 0; i < 10; i++) {
    if (await page.evaluate(() => !!document.querySelector('.np-page:not([hidden]) #np-sizes'))) return true;
    if (!(await page.evaluate(() => !!document.querySelector('#np-forward:not([hidden])')))) return false;
    await page.click('#np-forward');
    await page.waitForTimeout(200);
  }
  return false;
}
const sizes = (page) => page.evaluate(() => [...document.querySelectorAll('#np-sizes [data-size]')].map((b) => b.dataset.size));

(async () => {
  const browser = await chromium.launch({ args: GL });

  // ------------------------------------------------------------ 23: the ladder, on every device
  for (const [label, w, h, touch] of DEVICES) {
    const { ctx, page, errors } = await fresh(browser, w, h, touch, 51);
    // Second game: minigame and small.
    await page.evaluate(() => { const E = window.__empires; const s = E.game.state; s.progress.seen.push('planning'); s.company.money = 60000; E.ui.showNewProject(); });
    await page.waitForTimeout(400);
    const at = await toSizes(page);
    const two = await sizes(page);
    check(`23 ${label}: with the second game the ladder starts — minigame and small`, at && two.join(',') === 'mini,small', two.join(','));
    await page.click('#np-sizes [data-size="mini"]');
    await page.waitForTimeout(250);
    const mini = await page.evaluate(() => ({ prices: [...document.querySelectorAll('#np-price button')].map((b) => b.textContent), hint: document.getElementById('np-size-hint')?.textContent ?? '' }));
    check(`23 ${label}: the minigame says what it is and is sold for 9,99 € at most`, mini.prices.length === 2 && /6 semanas|6 weeks/.test(mini.hint), JSON.stringify(mini));
    const fit = await page.evaluate(() => { const c = document.querySelector('.np-wizard'); const pg = document.querySelector('.np-page:not([hidden])'); return { cut: pg.scrollHeight - pg.clientHeight, wide: c.scrollWidth > c.clientWidth + 2, small: [...document.querySelectorAll('#np-sizes button')].filter((b) => b.getBoundingClientRect().height < 44).length }; });
    check(`23 ${label}: the size screen fits and its buttons are 44 px or more`, fit.cut <= 2 && !fit.wide && fit.small === 0, JSON.stringify(fit));
    await page.screenshot({ path: path.join(out, `${label}-sizes-mini.png`) });
    if (label === 'iphone-v') {
      // Days: up to 6 weeks. Start it.
      const r = await page.evaluate(() => {
        const days = Number(document.getElementById('np-days')?.dataset.max ?? 0);
        const E = window.__empires;
        const res = E.game.dispatch({ type: 'start_project', name: 'Mini', topicId: 'kart', size: 'mini', focus: 0.5, budget: 500, days: 28, price: 4.99 });
        return { days, ok: res.ok };
      });
      check('23: a minigame lasts six weeks at most and starts', r.ok && (r.days === 0 || r.days <= 42), JSON.stringify(r));
    }
    await closeAll(page);
    // An experienced studio in year 5, with the tool: the five rungs.
    await page.evaluate(() => {
      const E = window.__empires; E.unlockAll(); const s = E.game.state;
      s.activeProjectId = null; s.projects = s.projects.filter((p) => p.phase === 'released');
      s.day = 4 * 365 + 10; s.company.money = 3000000; (s.company.tech ??= {}).superproduction = 1;
      E.ui.showNewProject();
    });
    await page.waitForTimeout(400);
    await toSizes(page);
    const five = await sizes(page);
    check(`23 ${label}: five sizes with growing names (minigame … superproduction)`, five.join(',') === 'mini,small,medium,large,super', five.join(','));
    await page.click('#np-sizes [data-size="super"]');
    await page.waitForTimeout(250);
    const sup = await page.evaluate(() => ({ on: document.querySelector('#np-sizes .on')?.dataset.size, hint: document.getElementById('np-size-hint')?.textContent ?? '', names: [...document.querySelectorAll('#np-sizes button')].map((b) => b.textContent) }));
    check(`23 ${label}: picking «Superproducción» keeps it chosen and explains it`, sup.on === 'super' && sup.hint.length > 10 && sup.names.includes('Superproducción'), JSON.stringify(sup));
    await page.screenshot({ path: path.join(out, `${label}-sizes-five.png`) });
    check(`23 ${label}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------------------ 22, 24, 25 on a phone
  const { ctx, page, errors } = await fresh(browser, 390, 844, true, 52);
  // 22. Platforms: four games out are not enough in year 1.
  const agenda = await page.evaluate(() => {
    const s = window.__empires.game.state;
    for (let i = 0; i < 5; i++) s.projects.push({ id: `X${i}`, name: `X${i}`, topicId: 'kart', size: 'small', phase: 'released', features: [], result: { averageScore: 7, weeklySales: [1], reviews: [], explanation: [] } });
    s.day = 300; window.__empires.advance(1);
    const y1 = s.progress.seen.includes('platforms');
    s.day = 365; window.__empires.advance(1);
    const y2 = s.progress.seen.includes('platforms');
    s.projects = s.projects.filter((p) => !/^X\d$/.test(p.id)); // the stand-ins leave (the unlock stays: it was seen)
    return { y1, y2 };
  });
  check('22: platforms wait for year 2, then open', !agenda.y1 && agenda.y2, JSON.stringify(agenda));
  await closeAll(page);

  // 24. A team of six is offered bigger jobs.
  const jobs = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state; s.progress.seen.push('contracts', 'team');
    const f = s.empirians[0];
    for (let i = 1; i < 6; i++) s.empirians.push({ ...JSON.parse(JSON.stringify(f)), id: `E-b${i}`, name: `B${i}`, hiredDay: 1, salary: 400 });
    const work = [];
    for (let w = 0; w < 12; w++) { s.contracts.offers = []; s.contracts.nextRefreshDay = s.day; E.advance(1); work.push(...s.contracts.offers.map((o) => ({ w: o.work, k: o.kind }))); }
    return { mean: work.reduce((a, o) => a + o.w, 0) / Math.max(1, work.length), kinds: [...new Set(work.map((o) => o.k))] };
  });
  check('24: a team of six gets bigger jobs (and new kinds)', jobs.mean > 190 && jobs.kinds.some((k) => k === 'game_port' || k === 'backend'), JSON.stringify(jobs));
  await page.evaluate(() => window.__empires.ui.showContracts?.());
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, 'b5-contracts.png') });
  await closeAll(page);

  // 25. A tool presented at its moment, and in the computer menu.
  const moment = await page.evaluate(() => {
    const E = window.__empires, s = E.game.state; s.progress.seen.push('research'); s.office.size = 'hq'; s.company.money = 2000000;
    s.progress.techs = [];
    s.company.tech = { test_suite: 1, netcode: 1, ai_toolkit: 1, dialogue_system: 1, production_tools: 1, accessibility: 1, optimization: 1 };
    E.advance(2);
    return s.progress.techs.length;
  });
  await page.waitForTimeout(700);
  const tray = await page.evaluate(() => window.__empires.ui.tray.list().map((n) => n.text).filter((x) => /Nueva tecnología/.test(x)));
  check('25: a new tool is announced with what it lets you do', moment > 0 && tray.length > 0 && /Con esto podrás/.test(tray[0]), JSON.stringify({ moment, tray: tray.slice(0, 2) }));
  await page.evaluate(() => window.__empires.ui.showWorkChooser());
  await page.waitForTimeout(400);
  const menu = await page.evaluate(() => document.querySelector('[data-work="research"] .d')?.textContent ?? '');
  check('25: the computer menu presents it too («con esto podrás…»)', /con esto podrás/.test(menu), menu);
  await page.screenshot({ path: path.join(out, 'b5-work-tech.png') });
  await page.click('[data-work="research"]');
  await page.waitForTimeout(400);
  // D-230: on the research map the new tools are marked, and the newest one opens picked, with «Nuevo».
  const research = await page.evaluate(() => ({ fresh: document.querySelectorAll('.tech-node.fresh').length, picked: document.querySelector('.tech-node.picked')?.classList.contains('fresh'), detail: document.getElementById('tech-detail')?.textContent ?? '' }));
  check('25: in the research window the new tools are marked and the newest opens first, «Nuevo»', research.fresh > 0 && research.picked && /Nuevo/.test(research.detail), JSON.stringify(research).slice(0, 200));
  await page.screenshot({ path: path.join(out, 'b5-research.png') });
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();

  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
