/**
 * X3 (D-241): a decision the studio never lived shows only what each option costs; once lived, a vague «may touch…»;
 * options already tried show what the studio learned (never every effect), and the last time is remembered.
 * Laptop and phone.
 * Usage: node tools/e2e/insight.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-insight';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(browser, label, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=241`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const E = window.__empires;
    E.game.dispatch({ type: 'tutorial', action: 'skip' });
    E.unlockAll();
    E.ui.setSpeed(0);
    E.game.state.company.money = 80000;
    E.game.dispatch({ type: 'start_project', name: 'Isla Grog', topicId: 'pirates', size: 'medium', focus: 0.45, budget: 4000, days: 70, price: 14.99 });
  });
  const raise = () => page.evaluate(() => {
    const E = window.__empires, s = E.game.state;
    E.ui.closeAll?.();
    s.pendingDecision = {
      id: `D-e2e-${s.tick}`, kind: 'rival_similar', speakerId: s.founderId, createdTick: s.tick, context: { projectId: s.activeProjectId, topic: 'pirates', company: 'nimbus', project: 'Isla Grog' },
      text: { key: 'event.rival_similar.text', params: { company: 'nimbus', topic: 'pirates', project: 'Isla Grog' } },
      options: [
        { id: 'rush', label: { key: 'event.rival_similar.rush' }, hints: [{ key: 'hint.release_before_rival' }, { key: 'hint.bugs_up' }, { key: 'hint.energy_down2' }] },
        { id: 'differentiate', label: { key: 'event.rival_similar.differentiate' }, hints: [{ key: 'hint.quality_up_some' }, { key: 'hint.more_work' }] },
        { id: 'ignore', label: { key: 'event.rival_similar.ignore' }, hints: [{ key: 'hint.rival_crowds_topic' }] },
      ],
    };
    E.ui.showDecision(s.pendingDecision);
  });
  const view = () => page.evaluate(() => {
    const opts = [...document.querySelectorAll('.decision .option')].map((b) => ({
      id: b.dataset.option,
      chips: [...b.querySelectorAll('.hs .chip')].map((c) => ({ cls: c.className, text: c.textContent })),
    }));
    const lore = document.getElementById('decision-lore');
    const card = document.querySelector('.decision');
    const r = card?.getBoundingClientRect();
    return { lore: lore?.textContent || '', level: lore?.dataset.level, opts, fits: !!r && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && r.left >= -1 };
  });

  // 1. Never lived: the price only.
  await raise();
  await page.waitForTimeout(400);
  const v0 = await view();
  check(`${label}: the first time says it never happened (we know the price, not the outcome)`, v0.level === '0' && /Nunca nos había pasado/.test(v0.lore), v0.lore);
  check(`${label}: the first time shows what each option costs and no outcome`, v0.opts[0].chips.length === 1 && v0.opts[1].chips.length === 1 && /trabajo/i.test(v0.opts[1].chips[0].text) && v0.opts[2].chips.length === 0 && !v0.opts.some((o) => o.chips.some((c) => /vague|learned/.test(c.cls))), JSON.stringify(v0.opts));
  await page.screenshot({ path: path.join(out, `${label}-1-first.png`) });

  // 2. Answer it for real: the studio learns.
  await page.click('.decision .option[data-option="rush"]');
  await page.waitForTimeout(400);
  const lore = await page.evaluate(() => window.__empires.game.state.company.lore?.rival_similar);
  check(`${label}: answering teaches the studio (what it chose, where)`, lore && lore.n === 1 && lore.tried.rush === 1 && lore.last.topicId === 'pirates', JSON.stringify(lore));

  // 3. The second time: vague for the rest, one learned effect for what was tried, the last time remembered.
  await raise();
  await page.waitForTimeout(400);
  const v1 = await view();
  const rush = v1.opts[0].chips, diff = v1.opts[1].chips;
  check(`${label}: the second time remembers the last answer and the game`, v1.level === '1' && /una vez/.test(v1.lore) && /Isla Grog/.test(v1.lore) && /Piratas|pirat/i.test(v1.lore), v1.lore);
  check(`${label}: the option tried shows one learned effect, the other as «may touch…», and how often it was tried`, rush.filter((c) => /learned/.test(c.cls)).length === 1 && rush.some((c) => /vague/.test(c.cls) && /equipo/.test(c.text)) && rush.some((c) => /tried/.test(c.cls)), JSON.stringify(rush));
  check(`${label}: an option never tried shows only its price and a vague «may touch…» (no direction)`, !diff.some((c) => /learned/.test(c.cls)) && diff.some((c) => /vague/.test(c.cls) && /calidad/.test(c.text) && !/[▲▼]/.test(c.text)), JSON.stringify(diff));
  check(`${label}: the window fits the screen`, v1.fits);
  await page.screenshot({ path: path.join(out, `${label}-2-second.png`) });
  await page.click('.decision .option[data-option="ignore"]');
  check(`${label}: no errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'laptop', { viewport: { width: 1280, height: 800 } });
  await run(browser, 'phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await browser.close();
  const ok = checks.filter(Boolean).length;
  console.log(`${ok}/${checks.length} checks passed`);
  process.exit(ok === checks.length ? 0 : 1);
})();
