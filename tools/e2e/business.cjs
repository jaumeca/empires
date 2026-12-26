/**
 * The business, the competition and the legacy (0.38.0) through the real UI:
 * a game taken abroad (the distributor's terms against going alone; the team
 * adapts it; it goes on sale there), a game made to order (all its terms said
 * before accepting; its delivery in the project panel), the rivals window, the
 * museum (pieces from real milestones, on display in the museum facility) and
 * what each game left in the finance window. Desktop and phone (landscape).
 * Usage: node tools/e2e/business.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-business';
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
    const shot = (name) => page.screenshot({ path: path.join(out, `${name}-${label}.png`) });
    await page.goto(`${base}/?fresh&debug&seed=383`);
    await page.waitForTimeout(1500);
    await page.click('#start-game');
    await page.waitForTimeout(500);
    // A studio with a name, and a good game of its own just out (its launch weeks under way).
    const pid = await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 300000; s.company.reputation = 70; E.ui.setSpeed(0);
      g.dispatch({ type: 'start_project', name: 'Kart Club', topicId: 'kart', size: 'small', focus: 0.7, budget: 1500, days: 42, price: 9.99 });
      const p = s.projects.find((q) => q.id === s.activeProjectId);
      p.workDone = { design: p.requiredPoints, tech: p.requiredPoints }; p.phase = 'polish'; p.polishDone = 500; s.pendingDecision = null;
      g.dispatch({ type: 'release' });
      p.result.averageScore = 8.2;
      for (let i = 0; i < 8 * 7 * 4 && !(s.company.distribution?.offers.length); i++) { s.pendingDecision = null; E.advance(1); }
      return p.id;
    });
    await page.waitForTimeout(2500);
    await closeAll();
    // 1. Abroad: the distributor against going alone, both explained.
    await page.evaluate(() => window.__empires.ui.showWorkChooser());
    check(`${label}: «What next?» has a Deals tile with its count`, await visible(page, '#choose-commissions') && /\(\d+\)/.test(await page.textContent('#choose-commissions')));
    await page.click('#choose-commissions');
    check(`${label}: a distributor's offer, with both ways`, await visible(page, '#dist-offers [data-dist]') && (await page.locator('#dist-offers [data-mode]').count()) === 2);
    const terms = await page.textContent('#dist-offers');
    check(`${label}: …its terms said before choosing (advance, share, expectation, exclusivity, team days)`, /%/.test(terms) && /8 semanas|8 weeks/.test(terms) && /días|days/.test(terms), terms.slice(0, 160));
    await shot('dist');
    await page.click('[data-dist-partner]');
    await page.waitForTimeout(400);
    const adapting = await page.evaluate(() => window.__empires.game.state.support?.kind);
    check(`${label}: choosing it sets the team to adapt the game`, adapting === 'localize', adapting);
    await page.evaluate(() => { const E = window.__empires, s = E.game.state; for (let i = 0; i < 8 * 60 && s.support; i++) { s.pendingDecision = null; E.advance(1); } });
    await page.waitForTimeout(800);
    await closeAll();
    // 2. A game made to order: every term before accepting; its delivery in the project panel.
    await page.evaluate(() => { const E = window.__empires, s = E.game.state; s.company.business.nextOffer = 0; s.pendingDecision = null; E.advance(8); });
    await page.waitForTimeout(400);
    await closeAll();
    await page.evaluate(() => window.__empires.ui.showCommissions());
    check(`${label}: a client asks for a game`, await visible(page, '#commission-offers [data-commission]'));
    const cterms = await page.textContent('#commission-offers');
    check(`${label}: …with genre, size, delivery, agreed score, fee, bonus and what it means`, /€/.test(cterms) && /\d+,\d/.test(cterms) && /(suyas|publisher’s)/.test(await page.textContent('#commission-explain')), cterms.slice(0, 160));
    await shot('commission');
    await page.click('[data-accept-commission]');
    await page.waitForTimeout(500);
    const made = await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects.find((q) => q.id === s.activeProjectId); return p ? { commission: !!p.commission, share: p.deal?.share } : null; });
    check(`${label}: accepting starts the client's game (its sales are the client's)`, made?.commission === true && made.share === 1, JSON.stringify(made));
    await page.evaluate(() => window.__empires.ui.showProjectPanel());
    check(`${label}: the project panel says whose it is, its delivery and the score agreed`, await visible(page, '#pp-commission'));
    await closeAll();
    // 3. The rivals: their evolution and why they stand out.
    await page.evaluate(() => { const E = window.__empires, s = E.game.state; for (let i = 0; i < 8 * 120; i++) { s.pendingDecision = null; E.advance(1); } });
    await page.waitForTimeout(600);
    // The world runs in real time: a decision can arrive now, and a decision always comes before any
    // other window (by design). Pause and answer it, then open the Daily (as industry.cjs does).
    await page.evaluate(() => { const E = window.__empires, g = E.game; E.ui.setSpeed(0); const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[0].id }); });
    await closeAll();
    await page.evaluate(() => window.__empires.ui.showDaily());
    const dailyOk = await visible(page, '#open-rivals');
    check(`${label}: the Daily links to the rivals`, dailyOk, dailyOk ? '' : await page.evaluate(() => `open: ${window.__empires.ui.modalKind} «${document.querySelector('.backdrop .card h2')?.textContent ?? ''}» · daily present: ${!!document.getElementById('daily-industry')}`));
    await page.click('#open-rivals');
    check(`${label}: four rivals, each with its moment and its games`, await visible(page, '.rival-sheet') && (await page.locator('.rival-sheet').count()) === 4 && (await page.locator('.rival-sheet [data-mood]').count()) === 4);
    await shot('rivals');
    // Prerelease 1 (D-128): the brands of the industry, fictional, in their own tab.
    await page.click('[data-rivals-tab="brands"]');
    await page.waitForTimeout(250);
    const brands = await page.evaluate(() => ({ n: document.querySelectorAll('#brands .brand-sheet').length, badges: document.querySelectorAll('#brands .brand-badge').length, text: document.getElementById('brands')?.textContent ?? '' }));
    check(`${label}: a brands tab: ten fictional brands, each with its badge`, brands.n === 10 && brands.badges >= 10 && /Hanami/.test(brands.text), JSON.stringify({ n: brands.n, badges: brands.badges }));
    await shot('brands');
    await closeAll();
    // 4. The museum: pieces from real milestones, on display in the museum facility.
    const museum = await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      for (let i = 0; i < 3 && s.office.size !== 'hq'; i++) { window.__empires.readyToMove(); g.dispatch({ type: 'expand_office' }); }
      for (let z = 0; z < s.office.d && !s.office.items.some((it) => it.defId === 'studio_museum'); z++) for (let x = 0; x < s.office.w; x++) if (g.dispatch({ type: 'buy_item', defId: 'studio_museum', x, z, rot: 0 }).ok) break;
      s.pendingDecision = null; E.advance(8);
      return { has: s.office.items.some((it) => it.defId === 'studio_museum'), pieces: (s.company.museum ?? []).map((m) => m.kind) };
    });
    check(`${label}: milestones became museum pieces (the first game, the business…)`, museum.pieces.includes('first_game') && museum.pieces.includes('abroad'), museum.pieces.join(','));
    await page.waitForTimeout(800);
    await closeAll();
    // Time stopped while reading the museum (a decision of the world could take the screen otherwise).
    await page.evaluate(() => window.__empires.ui.setSpeed(0));
    await closeAll();
    await page.evaluate(() => window.__empires.ui.showMuseum());
    check(`${label}: the museum window: each piece with why it exists, when, and who was there`, await visible(page, '.museum-piece') && /Día|Day/.test(await page.textContent('.museum-piece')) && (await page.locator('.museum-piece .why').count()) === museum.pieces.length);
    check(`${label}: …on display in the museum facility`, !museum.has || (await page.locator('.museum-piece[data-shown="1"]').count()) > 0, String(museum.has));
    await shot('museum');
    await closeAll();
    // 5. Finance: what each game left, folded until asked for.
    await page.evaluate(() => window.__empires.ui.showFinance());
    check(`${label}: finance has «What each game left», folded`, await visible(page, '#fin-games') && !(await page.isVisible('#fin-games .fin-game')));
    await page.click('#fin-games summary');
    await page.waitForTimeout(300);
    check(`${label}: …opened: income against production and team for each game`, (await page.locator('#fin-games .fin-game').count()) >= 1 && /€/.test(await page.textContent('#fin-games .fin-game')));
    await page.$eval('#fin-games', (el) => { const c = el.closest('.card'); c.scrollTop = el.offsetTop - 40; });
    await shot('finance');
    const overflow = await page.evaluate(() => [...document.querySelectorAll('.card')].some((c) => c.scrollWidth > c.clientWidth + 1));
    check(`${label}: no horizontal overflow`, !overflow);
    await closeAll();
    check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
    void pid;
    await page.close();
  }
  console.log(`\n${checks.filter(Boolean).length}/${checks.length} checks passed`);
  await browser.close();
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
