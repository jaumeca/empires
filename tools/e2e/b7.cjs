/**
 * Block 7 of the owner's iPhone notes (D-203/D-210), the interface:
 * 29. (D-212, replacing D-210's pages) a window has one thing that scrolls — its body, under a fixed head and foot —
 *     and nothing else inside it scrolls; no smaller text, no button under 44 px;
 * 30. polished navigation: you always know where you are (the section lit on the bar, its tab lit, the title),
 *     «‹ Back» is consistent, and nothing chosen is lost (where you had scrolled to, the plan of a game closed before
 *     starting it).
 * Phone portrait and landscape, tablet and desktop. The audit (tools/e2e/audit.cjs) measures the same rules
 * on twelve screens for the main windows; this script goes through every window of a grown studio.
 * Usage: node tools/e2e/b7.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-b7';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const DEVICES = [['iphone-v', 390, 844, true], ['iphone-h', 844, 390, true], ['ipad', 820, 1180, true], ['desktop', 1366, 768, false]].filter((d) => !process.env.B7_ONLY || process.env.B7_ONLY.split(',').includes(d[0]));
const WINDOWS = ['showOverview', 'showNotices', 'showTeam', 'showResearch', 'showFinance', 'showPets', 'showHardware', 'showProducts', 'showDaily', 'showStory', 'showRivals', 'showIndustry', 'showMenu', 'showContracts', 'showProjectPanel', 'showAchievements', 'showMuseum', 'showHelp', 'showNewProject', 'showExpand'];

/** What the player sees in the open window: whatever scrolls, buttons under 44 px, text under 11 px, its pages. */
function look() {
  const card = document.querySelector('.backdrop .card');
  if (!card) return null;
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('details:not([open]) > :not(summary)'); };
  // D-212: the body of a sheet is the one place that scrolls; anything else that scrolls is a fault.
  const scroll = [card, ...card.querySelectorAll('*')].filter((el) => vis(el) && !(el.classList.contains('sheet-body') && el.parentElement === card) && /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 2).map((el) => `${el.id || el.className}+${el.scrollHeight - el.clientHeight}`);
  const small = [...card.querySelectorAll('button, input, select, [role="button"]')].filter((el) => vis(el) && el.type !== 'range' && el.type !== 'checkbox' && el.type !== 'radio').filter((el) => { const r = el.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((el) => `${el.id || el.dataset && Object.values(el.dataset)[0] || el.textContent.trim().slice(0, 14)} ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`);
  const tiny = [...card.querySelectorAll('*')].filter((el) => vis(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 11).length;
  const r = card.getBoundingClientRect();
  return { kind: window.__empires.ui.modalKind, scroll, small, tiny, fits: r.top >= -1 && r.bottom <= innerHeight + 1, title: !!card.querySelector('h2, .hub-title'), where: card.querySelector('.pg-where')?.textContent ?? null, pages: window.__empires.ui.pager?.pages ?? 1 };
}

(async () => {
  const browser = await chromium.launch({ args: GL });
  for (const [label, w, h, touch] of DEVICES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/?fresh&debug&seed=71`);
    await page.waitForTimeout(1500);
    await page.click('#start-game');
    await page.waitForTimeout(500);
    // A grown studio: everything open, a team, released games, pets, a lot to read.
    await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      g.dispatch({ type: 'tutorial', action: 'skip' });
      E.unlockAll();
      s.company.money = 400000;
      for (const [name, topicId] of [['Isla', 'pirates'], ['Kart', 'kart'], ['Nave', 'space']]) {
        g.dispatch({ type: 'start_project', name, topicId, size: 'small', focus: 0.5, budget: 1500, days: 42, price: 9.99 });
        for (let i = 0; i < 60000 && s.activeProjectId; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else g.tick(); }
        for (let i = 0; i < 8 * 20; i++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0].id }); else g.tick(); }
      }
      const f = s.empirians[0];
      for (let i = 1; i < 6; i++) s.empirians.push({ ...JSON.parse(JSON.stringify(f)), id: `E-b7${i}`, name: `B${i}`, isFounder: false, hiredDay: 1, salary: 600 });
      E.ui.setSpeed(0);
      E.ui.closeModal();
    });
    await page.waitForTimeout(500);

    // ------------------------------------------------------------ 29: no window scrolls, 44 px, text as it was
    const bad = [], small = [], tiny = [], cut = [], paged = [];
    for (const fn of WINDOWS) {
      await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__empires.ui.closeModal(); });
      const ok = await page.evaluate((fn) => { try { window.__empires.ui[fn](); return true; } catch (e) { return String(e); } }, fn);
      if (ok !== true) { bad.push(`${fn}: ${ok}`); continue; }
      await page.waitForTimeout(350);
      // Measured once the window has finished popping in (an animation scales it).
      await page.evaluate(() => Promise.all((document.querySelector('.backdrop .card')?.getAnimations({ subtree: true }) ?? []).filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
      const pages = await page.evaluate(() => window.__empires.ui.pager?.pages ?? 1);
      for (let p = 0; p < pages; p++) {
        if (p) {
          const can = await page.evaluate(() => !!document.querySelector('.pg-bar .pg-next:not([disabled])'));
          if (!can) { bad.push(`${fn}: no «›» on page ${p} of ${pages} (${await page.evaluate(() => window.__empires.ui.pager?.pages)})`); break; }
          await page.click('.pg-bar .pg-next'); await page.waitForTimeout(120);
        }
        const m = await page.evaluate(look);
        if (!m) continue;
        if (m.scroll.length) bad.push(`${fn}#${p + 1}: ${m.scroll.join(',')}`);
        if (m.small.length) small.push(`${fn}#${p + 1}: ${m.small.slice(0, 3).join(',')}`);
        if (m.tiny) tiny.push(`${fn}#${p + 1}: ${m.tiny}`);
        if (!m.fits) cut.push(`${fn}#${p + 1}`);
        if (pages > 1 && m.where !== `${p + 1} / ${pages}`) bad.push(`${fn}#${p + 1}: says «${m.where}»`);
      }
      if (pages > 1) paged.push(`${fn}:${pages}`);
      if (fn === 'showTeam' || fn === 'showHelp') await page.screenshot({ path: path.join(out, `${label}-${fn}.png`) });
    }
    check(`29 ${label}: only a window's body scrolls, nothing else inside it${paged.length ? ` (paged: ${paged.join(' ')})` : ''}`, bad.length === 0, bad.join(' | '));
    check(`29 ${label}: every window fits the screen`, cut.length === 0, cut.join(', '));
    check(`29 ${label}: no button under 44 px (also with a mouse)`, small.length === 0, small.join(' | '));
    check(`29 ${label}: no text under 11 px`, tiny.length === 0, tiny.join(' | '));

    // ------------------------------------------------------------ 30: where you are, «‹ Back», nothing lost
    // D-212: the bar of sections is the way between them; inside one, its tabs; «‹ Back» only from a card reached from a tab.
    const where = () => page.evaluate(() => ({ kind: window.__empires.ui.modalKind, sec: document.querySelector('.rail .rail-btn.on')?.dataset.sec, tab: document.querySelector('.sec-head [data-sec-tab].on')?.dataset.secTab, title: document.querySelector('.sec-head .sec-title')?.textContent?.trim() ?? '', back: document.querySelector('#win-back')?.textContent ?? null }));
    await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__empires.ui.closeModal(); window.__empires.ui.showOverview(); });
    await page.waitForTimeout(300);
    await page.click('[data-sec-tab="team"]');
    await page.waitForTimeout(350);
    const t1 = await where();
    check(`30 ${label}: in Studio › Team the bar lights Studio, the tab lights Team, and there is a title`, t1.kind === 'team' && t1.sec === 'studio' && t1.tab === 'team' && t1.title.length > 1 && t1.back === null, JSON.stringify(t1));
    const member = await page.evaluate(() => document.querySelector('.backdrop [data-member]')?.dataset.member ?? null);
    if (member) {
      await page.click(`.backdrop [data-member="${member}"]`);
      await page.waitForTimeout(350);
      const t2 = await where();
      check(`30 ${label}: a card opened from Team offers «‹ Team» and keeps Studio lit`, /‹/.test(t2.back ?? '') && t2.sec === 'studio', JSON.stringify(t2));
      await page.click('#win-back');
      await page.waitForTimeout(350);
      const t3 = await where();
      check(`30 ${label}: «‹ Back» returns to Team (and there is nothing further back)`, t3.kind === 'team' && t3.tab === 'team' && t3.back === null, JSON.stringify(t3));
    } else check(`30 ${label}: a card opened from Team offers «‹ Team»`, false, 'no member in Team');
    // Where you had scrolled to: kept when the panel is rebuilt by something done inside it, and when coming back.
    await page.evaluate(() => { window.__empires.ui.closeModal(); window.__empires.ui.showHelp(); });
    await page.waitForTimeout(300);
    const room = await page.evaluate(() => { const b = document.querySelector('.card.sheet > .sheet-body'); if (!b || b.scrollHeight <= b.clientHeight + 40) return 0; b.scrollTop = 120; b.dispatchEvent(new Event('scroll')); return b.scrollTop; });
    if (room > 0) {
      await page.waitForTimeout(150);
      await page.evaluate(() => window.__empires.ui.showHelp());
      await page.waitForTimeout(300);
      const at = await page.evaluate(() => document.querySelector('.card.sheet > .sheet-body')?.scrollTop ?? -1);
      check(`30 ${label}: a panel rebuilt keeps where you had scrolled to`, Math.abs(at - room) <= 2, `${room} → ${at}`);
    } else check(`30 ${label}: (help fits without scrolling here)`, true);
    // The plan of a game: closed by mistake, reopened as it was.
    await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__empires.ui.closeModal(); window.__empires.ui.showNewProject(); });
    await page.waitForTimeout(400);
    await page.fill('#np-name', 'Mi juego B7');
    await page.click('[data-size="medium"]').catch(() => {});
    await page.waitForTimeout(200);
    await page.click('.backdrop .card > .close');
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__empires.ui.showNewProject());
    await page.waitForTimeout(400);
    const kept = await page.evaluate(() => ({ name: document.querySelector('#np-name')?.value, size: document.querySelector('#np-sizes [data-size].on')?.dataset.size }));
    check(`30 ${label}: the plan closed before starting is kept (name and size)`, kept.name === 'Mi juego B7' && kept.size === 'medium', JSON.stringify(kept));
    await page.screenshot({ path: path.join(out, `${label}-plan-kept.png`) });
    check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
