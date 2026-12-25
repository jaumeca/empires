/**
 * HW (D-186/D-187/D-188): the hardware windows — the industry (consoles on sale and why each one sells,
 * visible before the studio can make one), the studio's hardware (its console in development and its
 * consoles on sale) and the console designer (four short steps with a live sheet). They read the state
 * and send commands through the host; the designer's draft is only a window's memory, never saved.
 */
import { clear, h } from '../dom';
import { consoleName, fmtMoney, t } from '../../i18n/i18n';
import { iconUrl, type IconName } from '../../render/icons';
import {
  activeBase, catalogue, knownConsoles, marketShares, consoleBlock, currentUnitCost, defaultDesign, devFundCost, devPlan, launchCost, liveConsoles, partOpen,
  playerStats, previewLaunch, projectLaunchDay, relPower, unitMargin, upcomingConsoles,
} from '../../sim/systems/hardware';
import { techGen } from '../../sim/systems/techgen';
import { techUnlock } from '../../sim/systems/research';
import { studioStage } from '../../sim/systems/techgen';
import {
  CONTROLLER_DEF, CONTROLLERS, FIRST_RUN, MEDIA, MEDIA_DEF, PARTS, POSITIONINGS, RUMBLE, SHELL_COLORS, SHELL_STYLES, HANDHELD,
  type PartSlot,
} from '../../content/hardware';
import type { ConsoleDesign, ConsoleState, GameState } from '../../sim/model/state';
import type { PanelHost } from './host';
import { HW } from '../../sim/hwConfig';

const icon = (name: IconName, size = 18) => h('img.px', { src: iconUrl(name, 32), width: size, height: size, alt: '', dataset: { icon: name } });
const pct = (v: number) => `${Math.round(v * 100)} %`;
const stars = (v: number) => '★'.repeat(Math.max(1, Math.min(5, Math.round(v * 5)))) + '☆'.repeat(5 - Math.max(1, Math.min(5, Math.round(v * 5))));
const swatch = (color: string) => h('span.hw-swatch', { 'aria-hidden': 'true', style: { background: color } });
const onSale = (s: GameState, c: ConsoleState) => s.day >= c.launchDay && (c.endDay === undefined || s.day < c.endDay);
const nameOf = (c: ConsoleState) => (c.owner === 'static' ? t(`platform.${c.id}.name`) : consoleName(c.name));
const makerName = (c: ConsoleState) => t('hw.maker_of', { maker: c.owner === 'player' ? 'player' : c.maker });
const colorOf = (c: ConsoleState) => c.design?.color ?? ({ kubo: '#d9534f', kubo2: '#d9534f', kubo3: '#d9534f', pip: '#3f8fd2', pip2: '#3f8fd2', pip3: '#3f8fd2', nimbo: '#6c5ce7' } as Record<string, string>)[c.id] ?? '#888';

/** Can the studio see its Hardware tab? (the research, a console in development, or one made). */
export function hardwareTabOpen(s: GameState): boolean {
  return techUnlock(s, 'console') > 0 || !!s.hardware?.project || (s.hardware?.consoles.length ?? 0) > 0;
}

// ------------------------------------------------------------- the industry

export function showIndustryPanel(host: PanelHost): void {
  const s = host.state;
  const known = knownConsoles(s).filter((c) => onSale(s, c));
  // Before the first week of the market, the shares are worked out now (read-only).
  if (known.length && known.every((c) => !c.share)) {
    const u = marketShares(s, known);
    const total = Object.values(u).reduce((a, b) => a + b, 0) || 1;
    for (let i = 0; i < known.length; i++) known[i] = { ...known[i]!, share: (u[known[i]!.id] ?? 0) / total };
  }
  const all = known.sort((a, b) => b.share - a.share || b.units - a.units);
  const upcoming = upcomingConsoles(s);
  const row = (c: ConsoleState) => {
    const mine = c.owner === 'player';
    return h(`div.hw-row${mine ? '.mine' : ''}`, { dataset: { console: c.id } },
      h('div.hw-name', null, swatch(colorOf(c)), h('b', null, nameOf(c)), h('span.d', null, ` · ${makerName(c)}`), mine ? h('span.chip.good', null, t('hw.yours')) : null),
      h('div.hw-share', null, h('div.bar', null, h('i', { style: { width: `${Math.round(c.share * 100)}%` } })), h('span', null, pct(c.share))),
      h('div.chips', null,
        h('span.chip', { title: t('hw.power_hint') }, `${t('hw.power')} ${stars(relPower(s, c))}`),
        h('span.chip', null, t('hw.price_is', { price: c.price })),
        h('span.chip', null, t('hw.base', { units: activeBase(c, s.day) })),
        h('span.chip', null, t('hw.games', { n: Math.round(catalogue(s, c)) })),
        c.handheld ? h('span.chip', null, t('hw.handheld')) : null),
      c.why ? h('div.d.hw-why', null, t(`hw.why.${c.why}`)) : null);
  };
  const card = h('div.card.wide.hw-industry', { id: 'industry-card' }, host.closeBtn(), host.hubHead('games', 'industry'),
    h('h2', null, t('hw.industry.title')),
    h('p.hint', null, t('hw.industry.intro', { gen: techGen(s.day) })),
    all.length ? h('div.hw-list', null, ...all.map(row)) : h('p.hint', null, t('hw.industry.empty')),
    upcoming.length ? h('div.section', { id: 'industry-upcoming' }, h('div.label', null, t('hw.upcoming')),
      ...upcoming.map((u) => h('p', null, icon('news', 16), ` ${t('hw.upcoming_row', { maker: u.maker, name: u.name, day: u.day })}`))) : null,
    host.more('industry-makers', t('hw.makers'), ...Object.entries(s.world.makers ?? {}).map(([id, m]) =>
      h('p', { dataset: { maker: id } }, h('b', null, t('hw.maker_of', { maker: id })), ' — ', t(`hw.strategy.${id}`),
        m.out ? h('span.chip.bad', null, t('hw.maker_out')) : (m.cautiousUntil ?? 0) > s.day ? h('span.chip.warn', null, t('hw.maker_careful')) : null,
        h('span.d', null, ` · ${t('hw.maker_consoles', { n: m.consoles.length })}`)))),
  );
  host.openModal('industry', card, { cls: 'desk-side' });
}

// ------------------------------------------------------------- the studio's hardware

export function showHardwarePanel(host: PanelHost, confirmCancel = false): void {
  const s = host.state;
  const p = s.hardware?.project;
  const mine = liveConsoles(s);
  const retired = (s.hardware?.consoles ?? []).map((id) => s.world.consoles?.find((c) => c.id === id)).filter((c): c is ConsoleState => !!c && !onSale(s, c));
  const stage = studioStage(s);
  const act = (cmd: Parameters<PanelHost['game']['dispatch']>[0], after?: () => void) => {
    const r = host.game.dispatch(cmd);
    if (!r.ok) { host.toast(t(`error.${r.error}`), 'alert'); return; }
    host.sfx('confirm');
    after?.();
    host.renderHud(true);
    showHardwarePanel(host);
  };
  const consoleCard = (c: ConsoleState) => {
    const last = c.weekly[c.weekly.length - 1] ?? 0;
    const cost = currentUnitCost(s, c);
    return h('div.section.hw-mine', { dataset: { console: c.id } },
      h('div.hw-name', null, swatch(colorOf(c)), h('b', null, nameOf(c)), h('span.chip', null, t(`hw.pos.${c.design?.positioning ?? 'core'}`)), c.verdict ? h(`span.chip.${c.verdict === 'hit' ? 'good' : 'bad'}`, null, t(`hw.verdict.${c.verdict}`)) : null),
      h('div.chips', null,
        h('span.chip', null, t('hw.units', { units: c.units })),
        h('span.chip', null, t('hw.weekly', { units: last })),
        h('span.chip', null, t('hw.share_is', { share: Math.round(c.share * 100) })),
        h('span.chip', null, t('hw.games', { n: Math.round(catalogue(s, c)) })),
        c.stock ? h('span.chip', null, t('hw.stock', { units: c.stock })) : null),
      h('p.d', null, t('hw.money', { earned: c.earned, spent: c.spent, net: c.earned - c.spent })),
      h('p.d', null, t('hw.unit_now', { price: c.price, cost, margin: Math.round(c.price * (1 - (techUnlock(s, 'retail') ? HW.console.retailCutOwn : HW.console.retailCut)) - cost) })),
      c.why ? h('p.hint', null, t(`hw.why.${c.why}`)) : null,
      h('div.actions.row', null,
        h('button.big-btn.ghost.small', { dataset: { hwAct: 'cut' }, onclick: () => act({ type: 'set_console_price', consoleId: c.id, price: Math.max(49, Math.round(c.price * 0.9 / 10) * 10 - 1) }) }, t('hw.cut_price')),
        h('button.big-btn.ghost.small', { dataset: { hwAct: 'raise' }, onclick: () => act({ type: 'set_console_price', consoleId: c.id, price: Math.round(c.price * 1.1 / 10) * 10 - 1 }) }, t('hw.raise_price')),
        h('button.big-btn.ghost.small', { dataset: { hwAct: 'retire' }, onclick: () => act({ type: 'retire_console', consoleId: c.id }) }, t('hw.retire'))));
  };
  const projectBox = p ? h('div.section.hw-project', { id: 'hw-project' },
    h('div.label', null, t('hw.in_dev')),
    h('div.hw-name', null, swatch(p.design.color), h('b', null, p.design.name), h('span.chip', null, t(`hw.pos.${p.design.positioning}`))),
    h('div.bar', null, h('i', { style: { width: `${Math.round((p.done / p.work) * 100)}%` } })),
    h('p.d', null, t('hw.dev_status', { pct: Math.round((p.done / p.work) * 100), day: projectLaunchDay(s) ?? s.day, spent: p.spent, weekly: p.weekly })),
    h('p.hint', null, t('hw.launch_titles', { n: s.projects.filter((g) => g.platforms?.includes('hw-next')).length })),
    confirmCancel
      ? h('div.actions.row', null, h('p.warn', null, t('hw.cancel_confirm', { spent: p.spent })),
        h('button.big-btn.coral.small', { id: 'hw-cancel-yes', onclick: () => act({ type: 'cancel_console' }) }, t('hw.cancel_yes')),
        h('button.big-btn.ghost.small', { onclick: () => showHardwarePanel(host) }, t('hw.cancel_no')))
      : h('button.big-btn.ghost.small', { id: 'hw-cancel', onclick: () => showHardwarePanel(host, true) }, t('hw.cancel'))) : null;
  const canDesign = techUnlock(s, 'console') > 0 && !p;
  const card = h('div.card.wide.hw-studio', { id: 'hardware-card' }, host.closeBtn(), host.hubHead('studio', 'hardware'),
    h('h2', null, t('hw.title')),
    h('p.hint', { id: 'hw-stage' }, icon('star', 16), ` ${t('hw.stage', { stage: t(`stage.title.${stage}`) })} ${t(`stage.next.${stage}`)}`),
    projectBox,
    mine.length ? h('div', null, h('div.label', null, t('hw.on_sale')), ...mine.map(consoleCard)) : null,
    mine.length ? h('div.section', null,
      h('p', null, t('hw.fund_desc', { cost: devFundCost(s) })),
      (s.hardware?.devFundUntil ?? 0) > s.day
        ? h('p.hint', null, t('hw.fund_until', { day: s.hardware!.devFundUntil! }))
        : h('button.big-btn.ghost.small', { id: 'hw-fund', onclick: () => act({ type: 'dev_fund' }) }, t('hw.fund', { cost: devFundCost(s) }))) : null,
    canDesign ? h('button.big-btn.mint', { id: 'hw-design', onclick: () => showConsoleDesigner(host) }, icon('idea', 18), ` ${t(mine.length || retired.length ? 'hw.design_next' : 'hw.design_first')}`) : null,
    !techUnlock(s, 'console') ? h('p.hint', null, t('hw.needs_research')) : null,
    retired.length ? host.more('hw-retired', t('hw.retired', { n: retired.length }), ...retired.map((c) => h('p', null, swatch(colorOf(c)), ` ${nameOf(c)} — ${t('hw.retired_row', { units: c.units, net: c.earned - c.spent })}`))) : null,
  );
  host.openModal('hardware', card, { cls: 'desk-side' });
}

// ------------------------------------------------------------- the designer

const STEPS = ['identity', 'parts', 'format', 'launch'] as const;
type Step = typeof STEPS[number];

export function showConsoleDesigner(host: PanelHost, start?: ConsoleDesign, startStep: Step = 'identity'): void {
  const s = host.state;
  const d: ConsoleDesign = start ? { ...start } : defaultDesign(s, t('hw.default_name', { n: (s.hardware?.consoles.length ?? 0) + 1 }));
  let step: Step = startStep;
  const body = h('div.hw-step');
  const sheet = h('div.hw-sheet', { id: 'hw-sheet', 'aria-live': 'polite' });
  const stepBar = h('ol.np-tabs.hw-steps');
  const back = h('button.big-btn.ghost', { id: 'hw-back', onclick: () => go(-1) }, t('np.back'));
  const next = h('button.big-btn.mint', { id: 'hw-next', onclick: () => go(1) }, t('np.next'));
  const startBtn = h('button.big-btn.mint', { id: 'hw-start', onclick: () => {
    const r = host.game.dispatch({ type: 'start_console', design: d });
    if (!r.ok) { host.toast(t(`error.${r.error}`), 'alert'); return; }
    host.sfx('confirm');
    host.toast(t('hw.started', { name: d.name }), 'rocket');
    host.renderHud(true);
    showHardwarePanel(host);
  } }, t('hw.start'));
  const go = (dir: number) => { const i = STEPS.indexOf(step) + dir; if (i >= 0 && i < STEPS.length) { step = STEPS[i]!; draw(); } };
  const tile = (on: boolean, locked: boolean, title: string, desc: string, onPick: () => void, data: Record<string, string>) =>
    h(`button.tile${on ? '.on' : ''}`, { dataset: data, disabled: locked, title: locked ? t('hw.locked') : '', onclick: () => { if (!locked) { onPick(); draw(); } } },
      h('div.t', null, title), h('div.d', null, locked ? t('hw.locked') : desc));
  const partTiles = (slot: PartSlot) => h('div.section', null, h('div.label', null, t(`hw.slot.${slot}`)),
    h('div.tiles.small', null, ...PARTS.filter((p) => p.slot === slot).map((p) => tile((d as unknown as Record<string, string>)[slot] === p.id, !partOpen(s, p.id), t(`hw.part.${p.id}`),
      slot === 'cooling' ? t('hw.part_cool', { watts: p.watts, cost: p.cost }) : t('hw.part_info', { power: Math.round(p.power * 100), watts: p.watts, cost: p.cost }),
      () => { (d as unknown as Record<string, string>)[slot] = p.id; }, { part: p.id }))));
  const drawStep = () => {
    clear(body);
    if (step === 'identity') {
      const name = h('input', { id: 'hw-name', type: 'text', maxLength: 24, value: d.name, oninput: (e: Event) => { d.name = (e.target as HTMLInputElement).value; drawSheet(); } });
      body.append(
        h('label', null, t('hw.name')), name,
        h('div.label', null, t('hw.positioning')),
        h('div.tiles.small', null, ...POSITIONINGS.map((pos) => tile(d.positioning === pos, pos === 'handheld' && !techUnlock(s, HANDHELD.needs), t(`hw.pos.${pos}`), t(`hw.pos.${pos}.desc`), () => {
          d.positioning = pos;
          if (pos === 'handheld') { d.cooling = 'cooling_passive'; if (d.gpu !== 'gpu_value') d.gpu = 'gpu_value'; }
        }, { pos }))),
        h('div.label', null, t('hw.style')),
        h('div.tiles.small', null, ...SHELL_STYLES.map((st) => tile(d.style === st, false, t(`hw.style.${st}`), t(`hw.style.${st}.desc`), () => { d.style = st; }, { style: st }))),
        h('div.label', null, t('hw.color')),
        h('div.row.hw-colors', null, ...SHELL_COLORS.map((c) => h(`button.hw-color${d.color === c ? '.on' : ''}`, { 'aria-label': c, style: { background: c }, dataset: { color: c }, onclick: () => { d.color = c; draw(); } }))));
    } else if (step === 'parts') {
      body.append(h('p.hint', null, t('hw.parts_hint')), partTiles('cpu'), partTiles('gpu'), partTiles('memory'), partTiles('storage'), d.positioning === 'handheld' ? h('p.hint', null, t('hw.handheld_cool', { watts: HANDHELD.maxWatts })) : partTiles('cooling'));
    } else if (step === 'format') {
      body.append(
        h('div.label', null, t('hw.media')),
        h('div.tiles.small', null, ...MEDIA.map((m) => tile(d.media === m, MEDIA_DEF[m].needs.some((u) => !techUnlock(s, u)), t(`hw.media.${m}`), t(`hw.media.${m}.desc`), () => { d.media = m; }, { media: m }))),
        h('div.label', null, t('hw.controller')),
        h('div.tiles.small', null, ...CONTROLLERS.map((c) => { const need = CONTROLLER_DEF[c].needs; return tile(d.controller === c, !!need && !techUnlock(s, need), t(`hw.pad.${c}`), t(`hw.pad.${c}.desc`), () => { d.controller = c; }, { pad: c }); })),
        h('label.check', null, h('input', { type: 'checkbox', id: 'hw-rumble', checked: !!d.rumble, disabled: !techUnlock(s, RUMBLE.needs), onchange: (e: Event) => { d.rumble = (e.target as HTMLInputElement).checked; drawSheet(); } }), ` ${t('hw.rumble', { cost: RUMBLE.cost })}`));
    } else {
      const st = playerStats(s, d);
      const price = h('input', { id: 'hw-price', type: 'number', min: 49, max: 1999, step: 10, value: String(d.price), oninput: (e: Event) => { d.price = Math.max(1, Number((e.target as HTMLInputElement).value) || 0); drawSheet(); } });
      const plan = devPlan(s, d);
      body.append(
        h('label', null, t('hw.price')), h('div.row', null, price, h('button.big-btn.ghost.small', { id: 'hw-rec', onclick: () => { d.price = st.recPrice; draw(); } }, t('hw.rec_price', { price: st.recPrice }))),
        h('p.hint', null, t('hw.price_hint')),
        h('div.label', null, t('hw.royalty')),
        h('div.seg', { id: 'hw-royalty' }, ...[0.1, 0.15, 0.2, 0.25, 0.3].map((r) => h('button', { class: d.royalty === r ? 'on' : '', onclick: () => { d.royalty = r; draw(); } }, pct(r)))),
        h('p.hint', null, t('hw.royalty_hint')),
        h('div.label', null, t('hw.first_run')),
        h('div.seg', { id: 'hw-run' }, ...(['small', 'medium', 'large'] as const).map((r) => h('button', { class: d.firstRun === r ? 'on' : '', onclick: () => { d.firstRun = r; draw(); } }, t('hw.run', { units: FIRST_RUN[r] })))),
        h('p.hint', null, t('hw.run_hint')),
        h('div.label', null, t('hw.marketing')),
        h('div.seg', { id: 'hw-mkt' }, ...([0, 1, 2] as const).map((m) => h('button', { class: d.marketing === m ? 'on' : '', onclick: () => { d.marketing = m; draw(); } }, t(`hw.mkt.${m}`, { cost: HW.console.marketing[m] ?? 0 })))),
        h('div.section.hw-plan', { id: 'hw-plan' },
          h('p', null, t('hw.plan_dev', { days: plan.days, cost: plan.cost, weekly: plan.weekly })),
          h('p', null, t('hw.plan_launch', { cost: launchCost(s, d) })),
          h('p.hint', null, t('hw.plan_risk'))));
    }
  };
  const drawSheet = () => {
    clear(sheet);
    const st = playerStats(s, d);
    const rel = relPower(s, st);
    const margin = unitMargin(s, d);
    const fc = previewLaunch(s, d);
    const block = consoleBlock(s, d);
    sheet.append(
      h('div.hw-sheet-head', null, swatch(d.color), h('b', null, d.name || t('hw.unnamed')), h('span.chip', null, t(`hw.pos.${d.positioning}`))),
      h('ul.hw-stats', null,
        h('li', null, h('span', null, t('hw.power')), h('b', null, stars(rel))),
        h('li', null, h('span', null, t('hw.unit_cost')), h('b', null, fmtMoney(st.unitCost))),
        h('li', null, h('span', null, t('hw.margin')), h(`b${margin < 0 ? '.bad' : ''}`, null, fmtMoney(margin))),
        h('li', null, h('span', null, t('hw.reliability')), h(`b${st.reliability < 0.92 ? '.bad' : ''}`, null, pct(st.reliability))),
        h('li', null, h('span', null, t('hw.watts')), h(`b${st.problems.length ? '.bad' : ''}`, null, `${st.watts} / ${st.cooling} W`))),
      ...st.problems.map((p) => h('p.warn', { dataset: { problem: p } }, t(`hw.problem.${p}`))),
      h('p.hint', { id: 'hw-forecast' }, t('hw.forecast', { units: fc.weekly, share: Math.round(fc.share * 100) })),
      ...(block ? [h('p.warn', { id: 'hw-block' }, t(`error.${block}`))] : []));
    startBtn.toggleAttribute('disabled', !!block);
  };
  const draw = () => {
    clear(stepBar);
    STEPS.forEach((k, i) => stepBar.append(h('li', null, h(`button.np-step${k === step ? '.on' : ''}`, { dataset: { hwStep: k }, onclick: () => { step = k; draw(); } }, h('b', null, String(i + 1)), h('span', null, t(`hw.step.${k}`))))));
    drawStep();
    drawSheet();
    back.hidden = step === STEPS[0];
    next.hidden = step === STEPS[STEPS.length - 1];
    startBtn.hidden = step !== STEPS[STEPS.length - 1];
  };
  const card = h('div.card.wide.hw-designer', { id: 'designer-card' }, host.closeBtn(),
    h('h2', null, t('hw.designer')), stepBar,
    h('div.hw-grid', null, body, sheet),
    h('div.actions.row', null, h('button.big-btn.ghost', { onclick: () => showHardwarePanel(host) }, t('hw.back_to_hw')), back, next, startBtn));
  draw();
  host.openModal('designer', card, { cls: 'desk-side' });
}
