import { it } from 'vitest';
import type { Command } from '../../src/sim/commands';
import { MOMENT_DEFAULTS } from '../../src/sim/autoplay';
import type { PendingDecision } from '../../src/sim/model/state';
import { getProject } from '../../src/sim/state';
import { SCENARIOS } from './decisionAudit';

/**
 * 0.45.0: why `tech_shortcut` barely changes the results in some scenarios.
 * For each scenario (and the same scenario with a tighter date) and each option it plays the same
 * seeds and follows the audited game step by step: when production ends, how much slack is left
 * before the date, the debt then and at launch, whether the debt review came up, the bugs shipped,
 * the score, and what the follow-up game inherited (its work, its debt, its days of production).
 * It only measures; it changes nothing.
 * Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/techShortcut.report.ts --silent=false
 * Seeds: EMPIRES_AUDIT_SEEDS (default 32). Cases: EMPIRES_PROBE_CASES='direction-deep,45,;team-medium,,7'.
 */
const N = Number(process.env.EMPIRES_AUDIT_SEEDS ?? 32);
const seeds = Array.from({ length: N }, (_, i) => 4500 + i);
const OPTIONS = ['shortcut', 'proper', 'solid_base'] as const;

function neutral(d: PendingDecision): string {
  if (d.kind === 'big_idea') return 'keep';
  if (d.kind === 'deadline') return 'release';
  if (d.kind === 'super_crossroads') return 'hold';
  const def = MOMENT_DEFAULTS[d.kind];
  if (def && d.options.some((o) => o.id === def)) return def;
  return d.options.find((o) => ['keep', 'hold', 'carry_on', 'skip', 'decline'].includes(o.id))?.id ?? d.options[0]!.id;
}

interface Row { asked: boolean; debtAsk: number; debtAfter: number; prodDays: number; slack: number; debtProd: number; debtOut: number; review: boolean; bugs: number; score: number; nextReq: number; nextDebt0: number; nextProdDays: number; nextScore: number; days: number }

function play(scId: string, seed: number, days: number | null, option: string, shipAfter: number | null): Row {
  const sc = SCENARIOS.find((s) => s.id === scId)!;
  const { game, start } = sc.prepare(seed);
  const s = game.state;
  const cmd = (days ? { ...start, days } : start) as Command;
  if (!game.dispatch(cmd).ok) throw new Error('start failed');
  const pid = s.activeProjectId!;
  const day0 = s.day;
  let asked = false, review = false, prodEnd = -1, debtProd = 0, bugs = 0, debtAsk = 0, debtAfter = 0;
  const answer = (d: PendingDecision, audited: boolean) => {
    let id = neutral(d);
    if (audited && d.kind === 'tech_shortcut') { asked = true; id = option; debtAsk = getProject(s, pid)!.debt ?? 0; }
    if (audited && d.kind === 'debt_review') review = true;
    if (d.kind === 'deadline' && id === 'release' && audited) { const p = getProject(s, pid)!; bugs = p.bugs.hidden + p.bugs.known; }
    game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: id });
    if (audited && d.kind === 'tech_shortcut') debtAfter = getProject(s, pid)!.debt ?? 0;
  };
  const until = (id: string, audited: boolean, onTick?: () => void) => {
    for (let g = 0; g < 60000; g++) {
      const d = s.pendingDecision;
      if (d) { answer(d, audited); continue; }
      const p = getProject(s, id)!;
      if (p.phase === 'released') return;
      // A player who ships when it is ready: `shipAfter` days into polish, whatever the date says.
      if (audited && shipAfter !== null && p.phase === 'polish' && prodEnd >= 0 && s.day >= prodEnd + shipAfter) { bugs = p.bugs.hidden + p.bugs.known; game.dispatch({ type: 'release', projectId: id }); continue; }
      if (p.openEndedSince !== undefined && s.day >= p.openEndedSince + 7) { if (audited) bugs = p.bugs.hidden + p.bugs.known; game.dispatch({ type: 'release', projectId: id }); continue; }
      for (const e of s.empirians) if (e.hr?.ask) game.dispatch({ type: 'answer_request', empirianId: e.id, answer: 'accept' });
      game.tick();
      onTick?.();
    }
    throw new Error('never released');
  };
  until(pid, true, () => { const p = getProject(s, pid)!; if (prodEnd < 0 && p.phase !== 'production' && p.phase !== 'concept') { prodEnd = s.day; debtProd = p.debt ?? 0; } });
  const out = getProject(s, pid)!;
  const releaseDay = s.day;
  for (let i = 0; i < 7 * 8; i++) { const d = s.pendingDecision; if (d) answer(d, false); else game.tick(); }
  game.dispatch({ type: 'start_project', name: 'Next', topicId: 'kart', size: 'small', focus: 0.3, budget: Math.max(0, Math.min(1500, Math.floor(s.company.money))), days: 42, price: 9.99 });
  const nid = s.activeProjectId!;
  const n0 = getProject(s, nid)!;
  const nextReq = n0.requiredPoints, nextDebt0 = n0.debt ?? 0, nDay0 = s.day;
  let nProd = -1;
  until(nid, false, () => { const p = getProject(s, nid)!; if (nProd < 0 && p.phase !== 'production' && p.phase !== 'concept') nProd = s.day; });
  return { asked, debtAsk, debtAfter, prodDays: prodEnd - day0, slack: releaseDay - prodEnd, debtProd, debtOut: out.debt ?? 0, review, bugs, score: out.result?.averageScore ?? 0, nextReq, nextDebt0, nextProdDays: nProd - nDay0, nextScore: getProject(s, nid)!.result?.averageScore ?? 0, days: releaseDay - day0 };
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

it('tech_shortcut probe', () => {
  // [scenario, date (null: the scenario's own), ship N days into polish (null: at the date)]
  const only = process.env.EMPIRES_PROBE_CASES?.split(';');
  const cases: [string, number | null, number | null][] = [
    ['direction-deep', null, null], ['direction-deep', 84, null], ['direction-deep', 70, null], ['direction-deep', 45, null], ['direction-deep', 40, null], ['direction-deep', null, 7],
    ['direction-experimental', null, null], ['direction-experimental', 70, null], ['direction-experimental', 40, null], ['direction-experimental', null, 7],
    ['team-medium', null, null], ['team-medium', 70, null], ['team-medium', 45, null], ['team-medium', null, 7],
    ['team-large', null, null], ['team-large', 140, null], ['team-large', 60, null], ['team-large', null, 7],
  ];
  for (const [scId, days, shipAfter] of cases.filter((c) => !only || only.includes(c.join(',')))) {
    // Only the seeds where the decision is really asked (paired: same seeds for every option).
    const runs = Object.fromEntries(OPTIONS.map((o) => [o, seeds.map((seed) => play(scId, seed, days, o, shipAfter))])) as Record<string, Row[]>;
    const idx = seeds.map((_, i) => i).filter((i) => OPTIONS.every((o) => runs[o]![i]!.asked));
    console.log(`\n== ${scId}${days ? ` (date ${days} days)` : ''}${shipAfter !== null ? ` (ships ${shipAfter} days into polish)` : ''}: asked in ${idx.length}/${N} seeds`);
    console.log('   option      debtAsk debtAfter prodDays  slack  days  debtProd debtOut review%  bugs  score  nextReq nextDebt0 nextProd nextScore');
    for (const o of OPTIONS) {
      const r = idx.map((i) => runs[o]![i]!);
      const f = (k: keyof Row, d = 1) => mean(r.map((x) => Number(x[k]))).toFixed(d);
      console.log(`   ${o.padEnd(11)} ${f('debtAsk').padStart(7)} ${f('debtAfter').padStart(9)} ${f('prodDays').padStart(8)} ${f('slack').padStart(6)} ${f('days').padStart(5)} ${f('debtProd').padStart(9)} ${f('debtOut').padStart(7)} ${(mean(r.map((x) => (x.review ? 100 : 0)))).toFixed(0).padStart(7)} ${f('bugs').padStart(5)} ${f('score', 2).padStart(6)} ${f('nextReq', 0).padStart(8)} ${f('nextDebt0').padStart(9)} ${f('nextProdDays').padStart(8)} ${f('nextScore', 2).padStart(9)}`);
    }
  }
}, 3_600_000);
