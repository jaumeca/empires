/**
 * People management e2e (M7): the team panel shows the gaps, open requests and the
 * monthly meeting; candidates are compared with the team and the payroll; an
 * employee's card has the salary slider (what is fair, how it will feel), bonuses,
 * a promotion when earned and their own history; answering a request changes the
 * salary; a meeting has its effect and its wait; firing says what it costs and
 * saves; everything survives a reload. Laptop and phone.
 * Usage: node tools/e2e/hr.cjs http://localhost:4173 <outDir>
 */
const { chromium } = require('./lib/browser.cjs');
const { npAware } = require('./np.cjs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173';
const out = process.argv[3] || '/tmp/empires-hr';
require('fs').mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok, detail = '') => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const fits = (sel) => `(() => { const c = document.querySelector('${sel}'); return !!c && c.scrollWidth <= c.clientWidth + 1; })()`;

async function run(browser, label, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = npAware(await ctx.newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?fresh&debug&seed=11`);
  await page.waitForTimeout(1500);
  await page.click('#start-game');
  await page.waitForTimeout(400);
  const hired = await page.evaluate(() => {
    const E = window.__empires, g = E.game, s = g.state;
    g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 90000; E.ui.setSpeed(0);
    E.readyToMove(); g.dispatch({ type: 'expand_office' });
    const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
    for (let i = 0; i < 3; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: ['Lia', 'Teo', 'Mar'][i], appearance: { skin: i, hairStyle: i + 2, hairColor: i, top: i, topColor: i + 1, pantsColor: 2, accessory: 0 }, baseSkills: { tech: 6, design: 3, creativity: 5, management: i === 0 ? 5 : 2 }, trait: 'sociable', salary: 400, expiresDay: 999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
    // Lia has been here over a year and grew: a promotion is due (and she asks for it); Teo is worth more: B2 (D-205) the
    // raise comes on its own on payday; Mar is underpaid.
    const [lia, teo, mar] = s.empirians.slice(1);
    s.empirians[0].skills.design = 2; s.empirians[0].skills.tech = 5; // a team heavy on code: design is the gap
    lia.hiredDay = s.day - 400; lia.skills.tech = 6.6;
    teo.skills.tech += 2; teo.hiredDay = s.day - 100;
    teo.hr.expect = 560; // X6 (D-239): he grew weeks ago and feels it by now (what he feels he is worth follows slowly)
    lia.hr.ask = { kind: 'promotion', day: s.day, title: 'senior' };
    mar.salary = 260;
    // X6 (D-239): underpaid for two months already (trouble is told by levels over weeks): urgent now.
    mar.hr.concern = { why: 'pay', since: s.day - 60, told: 3 }; mar.hr.warnDay = s.day - 14;
    // A candidate who would cover a gap.
    fit('desk_basic');
    s.hiring.candidates.push({ id: 'C1', name: 'Noa', appearance: { skin: 3, hairStyle: 5, hairColor: 2, top: 1, topColor: 3, pantsColor: 1, accessory: 0 }, baseSkills: { tech: 2, design: 7, creativity: 6, management: 3 }, trait: 'curious', salary: 450, expiresDay: 999 });
    return s.empirians.length;
  });
  check(`${label}: three people hired for the test`, hired === 4, String(hired));

  // 1. The team panel: gaps, the open request, meetings, candidates compared.
  await page.evaluate(() => window.__empires.ui.showTeam());
  await page.waitForTimeout(400);
  const panel = await page.evaluate(() => ({
    gaps: [...document.querySelectorAll('#team-gaps [data-gap]')].map((x) => x.dataset.gap),
    requests: document.querySelectorAll('#team-requests [data-request]').length,
    meetings: document.querySelectorAll('#team-meetings [data-meeting]').length,
    compare: document.querySelector('[data-compare="C1"]')?.textContent || '',
    fills: [...document.querySelectorAll('[data-candidate="C1"] [data-fills]')].map((x) => x.dataset.fills),
    badges: document.querySelectorAll('.member .badge').length,
  }));
  check(`${label}: the panel lists the team's gaps (a free desk, someone unhappy, a request waiting)`, panel.gaps.includes('free_desk') && panel.gaps.includes('unhappy') && panel.gaps.includes('requests'), JSON.stringify(panel.gaps));
  check(`${label}: the open request is there with its answers, and three kinds of meeting`, panel.requests === 1 && panel.meetings === 3, JSON.stringify(panel));
  check(`${label}: a candidate shows the payroll before → after and skills against the team`, /→/.test(panel.compare) && /[+-]\d/.test(panel.compare), panel.compare);
  check(`${label}: a candidate says which gap they would cover`, panel.fills.includes('design_short'), JSON.stringify(panel.fills));
  check(`${label}: people with something to say carry a mark on their portrait`, panel.badges >= 2, String(panel.badges));
  check(`${label}: the team panel fits without sideways scrolling`, await page.evaluate(fits('.card.team')));
  await page.screenshot({ path: path.join(out, `${label}-team.png`), fullPage: true });

  // 2. B2 (D-205): no haggling — a request has two answers; saying no to a promotion is written down.
  const answers = await page.evaluate(() => [...document.querySelectorAll('#team-requests [data-answer]')].map((b) => b.dataset.answer));
  check(`${label}: a request has yes or no (no negotiating)`, answers.join(',') === 'accept,reject', answers.join(','));
  await page.click('#team-requests [data-answer="reject"]');
  await page.waitForTimeout(300);
  const lia1 = await page.evaluate(() => { const e = window.__empires.game.state.empirians[1]; return { ask: !!e.hr.ask, last: e.log.at(-1).key, left: document.querySelectorAll('#team-requests [data-request]').length }; });
  check(`${label}: saying no is logged and the request goes away`, !lia1.ask && lia1.last === 'hr.log.promo_rejected' && lia1.left === 0, JSON.stringify(lia1));
  // 2b. Teo is worth more: on payday his pay rises on its own, in one discreet notice that says why.
  await page.evaluate(() => document.querySelector('.backdrop .close')?.click());
  const teo0 = await page.evaluate(() => window.__empires.game.state.empirians[2].salary);
  await page.evaluate(() => { const E = window.__empires; const d0 = E.game.state.day; while (E.game.state.day === d0 || (E.game.state.day - 1) % 7 !== 0) E.advance(1); });
  await page.waitForTimeout(400);
  const teo1 = await page.evaluate(() => { const E = window.__empires, e = E.game.state.empirians[2]; return { salary: e.salary, last: e.log.at(-1).key, tray: E.ui.tray.list().map((n) => n.text).filter((x) => /Subidas de sueldo|Pay rises/.test(x)) }; });
  check(`${label}: on payday the raise comes on its own, with the reason, in one notice`, teo1.salary > teo0 && teo1.last === 'hr.log.auto_raise' && teo1.tray.length === 1 && /Teo/.test(teo1.tray[0]) && /mejorado|better/.test(teo1.tray[0]), JSON.stringify({ teo0, ...teo1 }));
  await page.evaluate(() => window.__empires.ui.showTeam());
  await page.waitForTimeout(300);

  // 3. A meeting: its effect, then its wait.
  const m0 = await page.evaluate(() => window.__empires.game.state.empirians.map((e) => e.morale));
  await page.click('#team-meetings [data-meeting="lunch"]');
  await page.waitForTimeout(300);
  const meet = await page.evaluate(() => ({ morale: window.__empires.game.state.empirians.map((e) => e.morale), disabled: [...document.querySelectorAll('#team-meetings [data-meeting]')].every((b) => b.disabled), toast: [...document.querySelectorAll('.toast')].map((x) => x.textContent).join(' | ') }));
  check(`${label}: a team lunch lifts everyone; the next meeting must wait`, meet.morale.every((m, i) => m > m0[i] || m >= 100) && meet.disabled, JSON.stringify(meet));

  // 4. The employee card: slider, fair pay, bonus, promotion, history, growth.
  await page.evaluate(() => window.__empires.ui.showEmpirian(window.__empires.game.state.empirians[3].id));
  await page.waitForTimeout(400);
  const card = await page.evaluate(() => ({ slider: !!document.querySelector('#hr-salary'), mood: document.querySelector('#hr-pay-mood')?.textContent || '', warn: !!document.querySelector('#hr-unhappy'), bonus: document.querySelectorAll('#hr-bonus [data-bonus]').length, history: document.querySelectorAll('#hr-log li').length }));
  check(`${label}: an underpaid person's card warns and the slider says how the pay feels`, card.slider && card.warn && /Mal pagad/.test(card.mood), JSON.stringify(card));
  check(`${label}: three bonus sizes and their own history`, card.bonus === 3 && card.history >= 1, JSON.stringify(card));
  // B2 (D-205): the warning says why, from when they could leave, and fixes it in one tap.
  const why = await page.evaluate(() => { const w = document.querySelector('#hr-unhappy'); return w ? { why: w.dataset.why, text: w.textContent, fix: !!w.querySelector('#hr-fix') } : null; });
  check(`${label}: the warning gives the reason, the date and a one-tap fix`, !!why && why.why === 'pay' && /a partir del|from/.test(why.text) && why.fix, JSON.stringify(why));
  await page.evaluate(() => { window.__empires.game.state.empirians[3].hr.salaryDay = -99; }); // (the slider below needs a fresh week)
  await page.click('#hr-fix');
  await page.waitForTimeout(300);
  const fixed = await page.evaluate(() => { const E = window.__empires, e = E.game.state.empirians[3]; return { warn: !!document.querySelector('#hr-unhappy'), salary: e.salary }; });
  check(`${label}: after the fix the warning is gone`, !fixed.warn && fixed.salary > 260, JSON.stringify(fixed));
  await page.evaluate(() => { const e = window.__empires.game.state.empirians[3]; e.salary = 260; e.hr.salaryDay = -99; e.hr.concern = { why: 'pay', since: -60, told: 3 }; window.__empires.ui.showEmpirian(e.id); });
  await page.waitForTimeout(300);
  const slid = await page.evaluate(() => { const r = document.querySelector('#hr-salary'); r.value = r.max; r.dispatchEvent(new Event('input', { bubbles: true })); return { mood: document.querySelector('#hr-pay-mood').textContent, applyOn: !document.querySelector('#hr-salary-apply').disabled, value: Number(r.value) }; });
  check(`${label}: moving the slider updates how it would feel before applying`, /Bien pagad/.test(slid.mood) && slid.applyOn, JSON.stringify(slid));
  await page.evaluate(() => { const r = document.querySelector('#hr-salary'); r.value = String(Math.round((Number(r.min) + (Number(r.max) - Number(r.min)) * 0.35) / 10) * 10); r.dispatchEvent(new Event('input', { bubbles: true })); });
  const want = await page.evaluate(() => Number(document.querySelector('#hr-salary').value));
  await page.click('#hr-salary-apply');
  await page.waitForTimeout(300);
  const applied = await page.evaluate(() => { const e = window.__empires.game.state.empirians[3]; return { salary: e.salary, last: e.log.at(-1).key }; });
  check(`${label}: applying sets the salary and writes it in their history`, applied.salary === want && applied.last === 'hr.log.salary_up', JSON.stringify(applied));
  const money0 = await page.evaluate(() => window.__empires.game.state.company.money);
  await page.click('#hr-bonus [data-bonus="1"]');
  await page.waitForTimeout(300);
  const bonus = await page.evaluate(() => ({ money: window.__empires.game.state.company.money, disabled: [...document.querySelectorAll('#hr-bonus [data-bonus]')].every((b) => b.disabled) }));
  check(`${label}: a bonus is paid and the buttons wait a month`, bonus.money < money0 && bonus.disabled, JSON.stringify(bonus));
  await page.screenshot({ path: path.join(out, `${label}-card.png`), fullPage: true });

  await page.evaluate(() => window.__empires.ui.showEmpirian(window.__empires.game.state.empirians[1].id));
  await page.waitForTimeout(300);
  const promo = await page.evaluate(() => ({ btn: !!document.querySelector('#hr-promote'), grow: document.querySelectorAll('.skill-grow').length }));
  check(`${label}: someone with a year and level 6 can be promoted; their growth shows on the skills`, promo.btn && promo.grow >= 1, JSON.stringify(promo));
  await page.click('#hr-promote');
  await page.waitForTimeout(300);
  const titled = await page.evaluate(() => ({ title: document.querySelector('#hr-title')?.textContent || '', state: window.__empires.game.state.empirians[1].hr.title }));
  check(`${label}: promoted to senior, shown on the card`, titled.state === 'senior' && /Sénior/.test(titled.title), JSON.stringify(titled));
  check(`${label}: the card fits without sideways scrolling`, await page.evaluate(fits('.card.sheet')));
  const tap = await page.evaluate(() => [...document.querySelectorAll('#emp-hr button')].filter((b) => b.offsetParent).every((b) => b.getBoundingClientRect().height >= 40));
  if (label === 'phone') check(`${label}: the card's buttons are easy to tap`, tap);

  // 5. Firing says what it costs and saves.
  await page.evaluate(() => window.__empires.ui.showEmpirian(window.__empires.game.state.empirians[3].id));
  await page.waitForTimeout(300);
  await page.click('#fire-btn');
  await page.waitForTimeout(300);
  const confirm = await page.evaluate(() => document.querySelector('.modal-root, .confirm, .card.confirm')?.textContent || document.body.innerText);
  check(`${label}: firing shows severance, the weekly saving and the hit to morale and reputation`, /Indemnización/.test(confirm) && /Ahorras/.test(confirm) && /reputación/.test(confirm), confirm.slice(0, 160));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // 6. A reload keeps titles, salaries and histories.
  const before = await page.evaluate(() => JSON.stringify(window.__empires.game.state.empirians.map((e) => [e.salary, e.hr?.title ?? null, (e.log ?? []).length])));
  const text = await page.evaluate(() => window.__empires.saveText());
  await page.evaluate((t) => localStorage.setItem('empires.save.auto', t), text);
  await page.goto(`${base}/?debug`);
  await page.waitForTimeout(1500);
  const cont = await page.$('#continue-game');
  if (cont) { await cont.click(); await page.waitForTimeout(800); }
  const after = await page.evaluate(() => JSON.stringify(window.__empires.game.state.empirians.map((e) => [e.salary, e.hr?.title ?? null, (e.log ?? []).length])));
  check(`${label}: after a reload, salaries, titles and histories are the same`, before === after, `${before} vs ${after}`);
  check(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await run(browser, 'laptop', { viewport: { width: 1440, height: 900 } });
  await run(browser, 'phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await browser.close();
  const passed = checks.filter(Boolean).length;
  console.log(`${passed}/${checks.length} checks passed`);
  process.exit(passed === checks.length ? 0 : 1);
})();
