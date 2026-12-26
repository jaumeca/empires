/**
 * Block 1 of the owner's iPhone notes (D-203), on a phone:
 *  1. a raise always goes through, even right after another one (B2: raise requests became automatic
 *     raises, so the first raise is now a voluntary one from the card, like the second);
 *  2. a refused button says why next to it (start a game without money);
 *  3. the office keeps its proportions when the stage changes size with no resize event;
 *  4. a character's card stops time, and closing it brings back the speed;
 *  5. next to the money: «Año 4 · Día 212», not the total day;
 *  6. an important notice waits for a tap; a long notice stays longer than a short one.
 * Usage: node tools/e2e/b1.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-b1';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function fresh(browser, w, h, seed) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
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

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

  // ---- 1 and 4: salary after an accepted request; the card pauses
  {
    const { ctx, page, errors } = await fresh(browser, 390, 844, 11);
    await page.evaluate(() => {
      const E = window.__empires, g = E.game, s = g.state;
      E.unlockAll(); s.company.money = 90000;
      const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
      fit('desk_basic');
      s.hiring.candidates.push({ id: 'H0', name: 'Teo', appearance: { skin: 1, hairStyle: 2, hairColor: 1, top: 1, topColor: 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 6, design: 3, creativity: 5, management: 2 }, trait: 'sociable', salary: 400, expiresDay: 999 });
      g.dispatch({ type: 'hire', candidateId: 'H0' });
      const teo = s.empirians[1]; teo.hiredDay = s.day - 100; teo.skills.tech += 2;
      window.__teo = teo.id;
      E.ui.setSpeed(2);
    });
    await page.evaluate(() => window.__empires.ui.showEmpirian(window.__teo));
    await page.waitForTimeout(500);
    const sp = await page.evaluate(() => window.__empires.game.clock.speed);
    check('4: a character\'s card stops time', sp === 0, `speed ${sp}`);
    const before = await page.evaluate(() => window.__empires.game.state.empirians[1].salary);
    const raise = async () => {
      await page.evaluate(() => { const d = document.querySelector('#emp-hr-more'); if (d && d.tagName === 'DETAILS') d.open = true; else document.querySelector('#emp-hr-more summary, #emp-hr-more button')?.click(); });
      await page.waitForTimeout(300);
      await page.evaluate(() => { const r = document.querySelector('#hr-salary'); r.value = String(Number(r.value) + 50); r.dispatchEvent(new Event('input', { bubbles: true })); });
      await page.tap('#hr-salary-apply');
      await page.waitForTimeout(400);
    };
    await raise();
    const accepted = await page.evaluate(() => window.__empires.game.state.empirians[1].salary);
    check('1: a raise from the card raises the salary', accepted > before, `${before} → ${accepted}`);
    await raise();
    const applied = await page.evaluate(() => window.__empires.game.state.empirians[1].salary);
    check('1: right after, raising more with the slider works', applied > accepted, `${accepted} → ${applied}`);
    await page.screenshot({ path: path.join(out, 'b1-salary.png') });
    await page.evaluate(() => document.querySelector('.backdrop .close')?.click());
    await page.waitForTimeout(300);
    const sp2 = await page.evaluate(() => window.__empires.game.clock.speed);
    check('4: closing the card brings back the speed', sp2 === 2, `speed ${sp2}`);
    // A player who paused first stays paused.
    await page.evaluate(() => { window.__empires.ui.setSpeed(0); window.__empires.ui.showEmpirian(window.__teo); });
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('.backdrop .close')?.click());
    await page.waitForTimeout(300);
    const sp3 = await page.evaluate(() => window.__empires.game.clock.speed);
    check('4: a manual pause is kept after closing', sp3 === 0, `speed ${sp3}`);
    check('no page errors (salary)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- 2: the reason of a refused start, next to the button
  {
    const { ctx, page, errors } = await fresh(browser, 390, 844, 12);
    await page.evaluate(() => window.__empires.ui.showNewProject());
    await page.waitForTimeout(400);
    for (let i = 0; i < 4; i++) {
      if (await page.$('#start-project')) break;
      await page.evaluate(() => { const t = document.querySelector('[data-topic]'); if (t && !document.querySelector('[data-topic].on')) t.click(); });
      await page.evaluate(() => document.querySelector('#np-forward')?.click());
      await page.waitForTimeout(300);
    }
    await page.evaluate(() => { window.__empires.game.state.company.money = 10; });
    await page.tap('#start-project');
    await page.waitForTimeout(400);
    const why = await page.evaluate(() => {
      const w = document.querySelector('.btn-why'); const b = document.querySelector('#start-project');
      if (!w || !b) return null;
      const wr = w.getBoundingClientRect(), br = b.getBoundingClientRect();
      return { text: w.textContent, near: Math.abs(wr.top - br.bottom) < 160, visible: wr.bottom <= innerHeight && wr.top >= 0 };
    });
    check('2: a refused start says why under the button', !!why && why.near && why.visible && why.text.length > 10, JSON.stringify(why));
    await page.screenshot({ path: path.join(out, 'b1-why.png') });
    check('no page errors (why)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- 3, 5, 6: rotation, the date, notices
  {
    const { ctx, page, errors } = await fresh(browser, 390, 844, 12);
    const ratio = () => page.evaluate(() => {
      const c = window.__empires.scene.camera, cv = document.querySelector('#stage canvas');
      return { cam: (c.right - c.left) / (c.top - c.bottom), css: cv.clientWidth / cv.clientHeight, buf: cv.width / cv.height };
    });
    const square = (r) => Math.abs(r.cam - r.css) < 0.02 && Math.abs(r.buf - r.css) < 0.02;
    // As on an iPhone that reports its size late: the window's resize event says nothing useful.
    await page.evaluate(() => window.addEventListener('resize', (e) => e.stopImmediatePropagation(), true));
    for (const [w, h] of [[844, 390], [390, 844], [844, 390]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(900);
      const r = await ratio();
      check(`3: office in proportion after turning to ${w}×${h}`, square(r), JSON.stringify(r));
    }
    await page.evaluate(() => { document.getElementById('stage').style.width = '60%'; });
    await page.waitForTimeout(900);
    let r = await ratio();
    check('3: office in proportion when the stage changes size with no event', square(r), JSON.stringify(r));
    await page.evaluate(() => { document.getElementById('stage').style.width = ''; window.__empires.ui.showTeam(); });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(900);
    r = await ratio();
    check('3: office in proportion after turning with a window open', square(r), JSON.stringify(r));
    await page.evaluate(() => document.querySelector('.backdrop .close')?.click());

    await page.evaluate(() => { const E = window.__empires; E.game.state.day = 1307; E.ui.renderHud(true); });
    await page.waitForTimeout(300);
    const day = await page.evaluate(() => document.querySelector('.day-mini')?.textContent);
    check('5: next to the money, year and day of the year', day === 'Año 4 · Día 212', String(day));
    await page.screenshot({ path: path.join(out, 'b1-hud.png'), clip: { x: 0, y: 0, width: 390, height: 90 } });

    // 6: an important notice stays until tapped; the tray keeps it.
    await page.evaluate(() => window.__empires.ui.toast('Prueba de aviso importante que espera a que la toques.', 'alert'));
    await page.waitForTimeout(13000);
    const still = await page.evaluate(() => [...document.querySelectorAll('.toast')].some((x) => x.textContent.includes('Prueba de aviso importante')));
    check('6: an important notice is still there after 13 s', still);
    await page.evaluate(() => [...document.querySelectorAll('.toast')].find((x) => x.textContent.includes('Prueba de aviso importante'))?.click());
    await page.waitForTimeout(300);
    const gone = await page.evaluate(() => ![...document.querySelectorAll('.toast')].some((x) => x.textContent.includes('Prueba de aviso importante')));
    check('6: a tap closes it', gone);
    const inTray = await page.evaluate(() => window.__empires.ui.tray.list().some((n) => n.text.includes('Prueba de aviso importante')));
    check('6: it can be read again in the notices', inTray);
    // B3: an important notice that waits never blocks the next ones: it gives way after reading time.
    await page.evaluate(() => window.__empires.ui.toast('Primer aviso importante que espera.', 'alert'));
    await page.waitForTimeout(600);
    await page.evaluate(() => window.__empires.ui.toast('Segundo aviso importante detrás.', 'alert'));
    const second = await page.waitForFunction(() => [...document.querySelectorAll('.toast')].some((x) => x.textContent.includes('Segundo aviso importante')), null, { timeout: 9000, polling: 100 }).then(() => true, () => false);
    check('6: a waiting important notice gives way to the next one (it is not lost: it is in the tray)', second && await page.evaluate(() => window.__empires.ui.tray.list().some((n) => n.text.includes('Primer aviso importante'))));
    await page.evaluate(() => document.querySelectorAll('.toast').forEach((x) => x.click()));
    // A short notice leaves before a long one.
    await page.evaluate(() => window.__empires.ui.toast('Hecho.', 'check'));
    await page.waitForTimeout(4200);
    const shortGone = await page.evaluate(() => ![...document.querySelectorAll('.toast')].some((x) => x.textContent === 'Hecho.'));
    const long = 'Este es un aviso bastante largo que explica con calma lo que ha pasado en el estudio y por qué conviene que lo leas entero antes de seguir jugando.';
    await page.evaluate((t) => window.__empires.ui.toast(t, 'check'), long);
    await page.waitForTimeout(5500);
    const longStill = await page.evaluate((t) => [...document.querySelectorAll('.toast')].some((x) => x.textContent === t), long);
    check('6: a short notice leaves in about 4 s; a long one is still there at 5.5 s', shortGone && longStill, `short gone ${shortGone}, long still ${longStill}`);
    check('no page errors (stage, date, notices)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  const failed = checks.filter((c) => !c).length;
  console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
