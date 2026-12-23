/**
 * Community e2e (0.33.0, block 14, D-096): good games bring a community; once it
 * has a voice it asks for things; the story window shows it with a fan meetup.
 * Usage: node tools/e2e/community.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-community';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=303`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); E.unlockAll();
    s.company.money = 200000;
    for (let i = 0; i < 800000 && s.day < 300; i++) {
      const d = s.pendingDecision;
      if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); continue; }
      if (!s.activeProjectId && !s.contracts.active && s.day < 240) g.dispatch({ type: 'start_project', name: `Juego ${s.projects.length + 1}`, topicId: 'kart', size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
      // Help the games a little: this suite tests the community, not the balance.
      for (const p of s.projects) if (p.result && !p.boosted) { p.result.averageScore = Math.max(p.result.averageScore, 8); p.boosted = true; }
      g.tick();
    }
    for (let i = 0; i < 20 && s.pendingDecision; i++) { const d = s.pendingDecision; g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); }
    return { day: s.day, c: s.company.community };
  });
  check('good games bring a community', (st.c?.members ?? 0) > 0, JSON.stringify(st));
  // Give it a voice and a request (deterministic: the next week asks).
  await page.evaluate(() => { const s = window.__empires.game.state; s.company.community.members = Math.max(s.company.community.members, 2000); s.company.community.lastRequestDay = -999; });
  await page.evaluate(() => window.__empires.play(8 * 8));
  await page.waitForTimeout(800);
  const req = await page.evaluate(() => window.__empires.game.state.company.community.request);
  check('with a voice, the community asks for something', !!req, JSON.stringify(req));
  for (let i = 0; i < 30 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('1'); await page.waitForTimeout(250); }
  await page.evaluate(() => { const g = window.__empires.game; for (let i = 0; i < 5 && g.state.pendingDecision; i++) { const d = g.state.pendingDecision; g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); } });
  await page.evaluate(() => window.__empires.ui.showStory());
  await page.waitForTimeout(500);
  check('the story window shows the community: members, mood, request', await page.isVisible('#story-community') && /\d/.test(await page.textContent('#community-members')) && await page.isVisible('#community-mood') && await page.isVisible('#community-request'));
  await page.$eval('#story-community', (el) => el.scrollIntoView());
  await page.screenshot({ path: path.join(out, 'community.png') });
  const before = await page.evaluate(() => ({ money: window.__empires.game.state.company.money, mood: window.__empires.game.state.company.community.mood }));
  await page.click('#community-meetup');
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => ({ money: window.__empires.game.state.company.money, mood: window.__empires.game.state.company.community.mood }));
  check('a fan meetup costs money and lifts the mood', after.money < before.money && after.mood > before.mood, `${JSON.stringify(before)} → ${JSON.stringify(after)}`);
  check('…and only once a year (the button is now disabled)', await page.evaluate(() => document.querySelector('#community-meetup')?.disabled === true));
  check('no untranslated keys', !/community\.|toast\.|\{[a-z]+(:[a-z0-9]+)?\}/.test(await page.textContent('#story-community')));
  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
