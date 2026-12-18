/**
 * Store screenshots (0.39.0) from the real game build — no mock-ups. A studio
 * is prepared with the debug helpers (the same build players get, in its test
 * sandbox), then each screen is shot at the exact pixel size each store asks for.
 * Narrative order: 1 the first office · 2 a team at work · 3 planning a game ·
 * 4 the launch and its reviews · 5 the studio grown, with its museum ·
 * 6 the other studios and the business.
 * Usage: node tools/store/screenshots.cjs http://localhost:4173 <outDir> [devices] [langs]
 *   devices: iphone69,ipad13,androidPhone,androidTablet (default: all) · langs: es,en (default: both)
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || 'docs/store/screenshots';
const DEVICES = {
  // App Store: 6.9" iPhone 2868×1320; 13" iPad 2752×2064. Google Play: phone 1920×1080, 10" tablet 2560×1600.
  // Landscape: EMPIRES is played sideways on phones (both stores accept landscape screenshots).
  iphone69: { w: 956, h: 440, scale: 3, mobile: true },
  ipad13: { w: 1376, h: 1032, scale: 2, mobile: true },
  androidPhone: { w: 640, h: 360, scale: 3, mobile: true },
  androidTablet: { w: 1280, h: 800, scale: 2, mobile: true },
};
const devices = (process.argv[4] || Object.keys(DEVICES).join(',')).split(',');
const langs = (process.argv[5] || 'es,en').split(',');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const id of devices) for (const lang of langs) {
    const d = DEVICES[id];
    const dir = path.join(out, id, lang);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.scale, hasTouch: true, isMobile: d.mobile });
    await ctx.addInitScript(() => { try { localStorage.setItem('empires.quality', 'high'); } catch { /* ignore */ } });
    const page = await ctx.newPage();
    // The debug overlay (FPS…) exists only in the test sandbox: never in a store image.
    await ctx.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.diag{display:none!important}'; document.head.append(st); }); });
    const shot = async (name) => {
      await page.waitForFunction(() => { const b = document.querySelector('.backdrop'); return !b || getComputedStyle(b).opacity === '1'; }, null, { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(dir, `${name}.jpg`), type: 'jpeg', quality: 82 });
    };
    const closeAll = async () => { for (let i = 0; i < 10 && (await page.isVisible('.backdrop')); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); } };
    await page.goto(`${base}/?fresh&debug&seed=2027&lang=${lang}`);
    await page.waitForTimeout(1800);
    await page.click('#start-game');
    await page.waitForTimeout(700);
    await page.evaluate(() => { const E = window.__empires; E.game.dispatch({ type: 'tutorial', action: 'skip' }); E.ui.setSpeed(0); });
    await closeAll();
    await page.evaluate(() => document.querySelectorAll('.toasts > *').forEach((t) => t.remove()));
    await shot('1-first-office');
    // A team at work on a game.
    await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      E.unlockAll(); s.company.money = 250000;
      const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
      const names = ['Lia', 'Teo', 'Noa'];
      for (let i = 0; i < 3; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `S${i}`, name: names[i], appearance: { skin: i * 2, hairStyle: i + 1, hairColor: i * 3, top: i, topColor: i * 3 + 1, pantsColor: i + 1, accessory: i }, baseSkills: { tech: 6, design: 6, creativity: 6, management: 3 }, trait: 'curious', salary: 500, expiresDay: 9999 }); g.dispatch({ type: 'hire', candidateId: `S${i}` }); }
      fit('plant_big'); fit('lamp_floor'); fit('rug_round');
      E.play(8 * 120);
      g.dispatch({ type: 'start_project', name: 'Pixel Kart', topicId: 'kart', size: 'medium', focus: 0.7, budget: 6000, days: 84, price: 14.99 });
      E.play(8 * 14);
      E.ui.setSpeed(1);
    });
    await page.waitForTimeout(2500);
    await page.evaluate(() => { window.__empires.ui.setSpeed(0); document.querySelectorAll('.toasts > *').forEach((t) => t.remove()); });
    await closeAll();
    await shot('2-team-at-work');
    // Planning a game.
    // A finished, polished and tested game (the sim still decides its reviews), and a few weeks of sales.
    await page.evaluate(() => { const E = window.__empires, s = E.game.state; const p = s.projects.find((q) => q.id === s.activeProjectId); if (p) { p.workDone = { design: p.requiredPoints, tech: p.requiredPoints }; p.phase = 'polish'; p.polishDone = 3000; p.testingDone = 3000; p.bugs.hidden = 0; p.bugs.known = 0; } s.pendingDecision = null; E.game.dispatch({ type: 'release' }); });
    await page.waitForTimeout(2600);
    await closeAll();
    await page.evaluate(() => { const E = window.__empires; E.play(8 * 21); E.ui.setSpeed(0); });
    await page.waitForTimeout(600);
    await closeAll();
    await page.evaluate(() => window.__empires.ui.showNewProject());
    await shot('3-planning');
    await closeAll();
    // The launch and its reviews (the last released game).
    await page.evaluate(() => { const s = window.__empires.game.state; const p = s.projects.filter((q) => q.result).at(-1); window.__empires.ui.showResults(p.id); });
    await shot('4-launch');
    await closeAll();
    // The studio grown: headquarters, museum.
    await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      s.company.money = 2500000;
      for (let i = 0; i < 3 && s.office.size !== 'hq'; i++) g.dispatch({ type: 'expand_office' });
      const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
      fit('studio_museum'); fit('trophy_cabinet'); fit('game_cabinet'); fit('arcade'); fit('sofa'); fit('plant_big');
      E.play(8 * 400);
      E.ui.setSpeed(0);
    });
    await page.waitForTimeout(1500);
    await closeAll();
    await page.evaluate(() => document.querySelectorAll('.toasts > *').forEach((t) => t.remove()));
    await shot('5-studio-grown');
    await page.evaluate(() => window.__empires.ui.showMuseum());
    await shot('6-museum');
    await closeAll();
    await page.evaluate(() => window.__empires.ui.showRivals());
    await shot('7-rivals');
    await ctx.close();
    console.log(`${id}/${lang}: done`);
  }
  await browser.close();
})();
