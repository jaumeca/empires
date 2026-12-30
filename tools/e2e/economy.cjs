/**
 * Economy review e2e (EC, D-193 to D-199): the studio's know-how in the research window, a research that needs
 * experience says what it needs, the money outlook (fixed vs one-off, forecast), the next genres and what opens
 * them, the rivals' technology — on a laptop and on a phone, without page errors.
 * Usage: node tools/e2e/economy.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-economy';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function run(browser, label, viewport) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const closeAll = async () => { for (let i = 0; i < 6 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape'); await page.waitForTimeout(250); } };
  await page.goto(`${base}/?fresh&debug&seed=191`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' });
    E.unlockAll();
    E.ui.setSpeed(0);
    s.company.money = 600000; s.company.reputation = 10; s.office.size = 'hq';
    // Nine kart games, the last ones with good-looking visuals: sports and graphics experience.
    for (let i = 0; i < 9; i++) s.projects.push({ id: `P-ec${i}`, name: `Kart ${i + 1}`, topicId: 'kart', size: 'small', phase: 'released', features: [], platforms: ['pc'], visuals: i > 4 ? 'high' : undefined, result: { releasedDay: 1 + i * 30, averageScore: 7.5, weeklySales: [10], reviews: [] } });
    s.company.tech = { shader_lab: 1, engine_3d: 1, haptics: 1 };
    s.company.incomeWeeks = [4000, 3000, 5000, 2000];
  });
  await closeAll();

  // Research: the know-how box (folded) and a requirement of experience.
  await page.evaluate(() => window.__empires.ui.showResearch());
  await page.waitForTimeout(400);
  check(`${label}: the research window has the studio's know-how, folded`, await page.isVisible('#research-know summary'));
  await page.click('#research-know summary');
  await page.waitForTimeout(250);
  const know = await page.$$eval('[data-know]', (xs) => xs.map((x) => `${x.dataset.know}:${x.dataset.level}`));
  check(`${label}: know-how per area with its level (a genre family and graphics)`, know.some((k) => k.startsWith('sports:')) && know.some((k) => k.startsWith('graphics:')), know.join(','));
  const gives = await page.textContent('#research-know');
  check(`${label}: each level says what it gives`, /de nota en sus juegos|score on its games/.test(gives) && /más rápidas|faster/.test(gives), gives.slice(0, 160));
  // D-230: on the map, each locked box says what it needs when tapped.
  const need = await page.evaluate(() => { const out = []; for (const b of document.querySelectorAll('#research-map .tech-node.locked')) { b.click(); const n = document.querySelector('#tech-detail [data-need="tech_needs_know"]'); if (n) out.push(n.textContent); } return out; });
  check(`${label}: a research that needs experience says which and how much the studio has`, need.some((t) => /(Necesita experiencia|Needs experience).*(Hardware).*(2)/.test(t) && /(tenéis nivel|you have level) 1/.test(t)), need.join(' | ').slice(0, 200));
  await page.screenshot({ path: path.join(out, `${label}-research.png`) });
  await closeAll();

  // Finances: fixed vs one-off, and the forecast.
  await page.evaluate(() => window.__empires.ui.showFinance());
  await page.waitForTimeout(400);
  const outlook = await page.$$eval('#fin-outlook .fin-line', (xs) => xs.map((x) => x.textContent));
  check(`${label}: finances show fixed costs, the income pace and the month forecast`, outlook.length === 3 && /fijos|Fixed/.test(outlook[0]) && /Previsión|forecast/i.test(outlook[2]), outlook.join(' | '));
  const fits = await page.evaluate(() => { const c = document.getElementById('finance-card'); return c.scrollWidth <= c.clientWidth + 1; });
  check(`${label}: the outlook fits the window (no sideways scroll)`, fits);
  await page.screenshot({ path: path.join(out, `${label}-finance.png`) });
  await closeAll();

  // The new game: the next genres and what opens them.
  await page.evaluate(() => window.__empires.ui.showNewProject());
  await page.waitForTimeout(500);
  const next = await page.textContent('#np-topic-next').catch(() => '');
  check(`${label}: the plan shows the next genres and what opens them (games, reputation or experience)`, /(Próximo|Next):/.test(next) && /(juegos propios|own games)/.test(next), next.slice(0, 200));
  await closeAll();

  // Rivals: each with its technology path.
  await page.evaluate(() => window.__empires.ui.showRivals());
  await page.waitForTimeout(400);
  const tech = await page.$$eval('[data-rival-tech]', (xs) => xs.map((x) => x.dataset.rivalTech));
  check(`${label}: every rival shows its technology path`, tech.length >= 4 && new Set(tech).size === 4, tech.join(','));
  await page.screenshot({ path: path.join(out, `${label}-rivals.png`) });
  await closeAll();
  check(`${label}: no page errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'desktop', { width: 1440, height: 900 });
  await run(browser, 'phone', { width: 390, height: 844 });
  await browser.close();
  const ok = checks.filter(Boolean).length;
  console.log(`${ok}/${checks.length} checks passed`);
  process.exit(ok === checks.length ? 0 : 1);
})();
