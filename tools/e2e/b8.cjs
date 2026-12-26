/**
 * Block 8 of the owner's iPhone notes (D-203/D-211), characters:
 * 31. a suit among the clothes, worn by some applicants;
 * (the hand-made characters have no screen of their own: they are data — see docs/PERSONAJES.md and
 *  tests/sim/customCharacters.test.ts — and the game ships none).
 * Phone portrait and landscape, tablet and desktop.
 * Usage: node tools/e2e/b8.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-b8';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const DEVICES = [['iphone-v', 390, 844, true], ['iphone-h', 844, 390, true], ['ipad', 820, 1180, true], ['desktop', 1366, 768, false]];

(async () => {
  const browser = await chromium.launch({ args: GL });
  for (const [label, w, h, touch] of DEVICES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/?fresh&debug&seed=81`);
    await page.waitForTimeout(1500);
    // The founder can wear it: Clothes › Top, stepping until «Traje».
    await page.click('[data-looks-tab="clothes"]');
    await page.waitForTimeout(200);
    let name = '';
    for (let i = 0; i < 10 && name !== 'Traje'; i++) {
      await page.click('[data-step="top"]');
      await page.waitForTimeout(80);
      name = await page.evaluate(() => document.querySelector('[data-step="top"]')?.previousElementSibling?.textContent ?? '');
    }
    check(`31 ${label}: «Traje» is one of the tops in the editor`, name === 'Traje', name);
    await page.screenshot({ path: path.join(out, `${label}-creator-suit.png`) });
    await page.click('#start-game');
    await page.waitForTimeout(500);
    const founder = await page.evaluate(() => window.__empires.game.state.empirians[0].appearance.top);
    check(`31 ${label}: the founder starts in the suit`, founder === 8, String(founder));
    // Some applicants come in a suit: those with a head for management (here, one made so).
    await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      g.dispatch({ type: 'tutorial', action: 'skip' });
      E.unlockAll();
      s.company.money = 50000;
      s.hiring.candidates = [{ id: 'H-suit', name: 'Traje', appearance: { ...s.empirians[0].appearance, top: 8, topColor: 7 }, baseSkills: { tech: 4, design: 3, creativity: 3, management: 6 }, trait: 'sociable', salary: 500, expiresDay: s.day + 20 }];
      E.ui.setSpeed(0);
      E.ui.showTeam();
    });
    await page.waitForTimeout(600);
    const cand = await page.evaluate(() => { const el = document.querySelector('[data-candidate="H-suit"]'); return el ? { portrait: !!el.querySelector('img, canvas, .portrait'), shown: !!el.offsetParent || !!el.closest('.pg-off') } : null; });
    check(`31 ${label}: an applicant in a suit shows in Team`, !!cand && cand.portrait, JSON.stringify(cand));
    await page.screenshot({ path: path.join(out, `${label}-team-suit.png`) });
    check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
