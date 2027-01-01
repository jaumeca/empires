/**
 * X6: how demanding the workers are — what reaches the player about the team, how often, and what happens to people
 * when the boss does not look (never answers, never uses a fix). Five kinds of studio, two kinds of boss.
 * Run: EMPIRES_REPORT=1 WK_OUT=/tmp/wk.txt npx vitest run tools/sim-runner/workers.report.ts --silent=false
 *   (WK_SEEDS=4 WK_YEARS=5 WK_ONLY=small,medium…)
 */
import { it } from 'vitest';
import { appendFileSync, writeFileSync } from 'node:fs';
import { career, mean, STRATEGIES, type Strategy } from './careers';
import { bookYear } from '../../src/sim/systems/finance';
import { employees } from '../../src/sim/systems/team';
import { payRatio, payTight } from '../../src/sim/systems/hr';
import type { GameState } from '../../src/sim/model/state';

const seeds = Array.from({ length: Number(process.env.WK_SEEDS ?? 6) }, (_, i) => 2600 + i);
const years = Number(process.env.WK_YEARS ?? 5);
const only = process.env.WK_ONLY?.split(',');
const out = process.env.WK_OUT;
const say = (l: string) => { console.log(l); if (out) appendFileSync(out, l + '\n'); };
const pick = (prefix: string) => STRATEGIES.find((s) => s.name.startsWith(prefix + ' '))!;

/** What the player is told about the team: asks for something (demand), just news (info), or a loss. */
const DEMAND = new Set(['hr_unhappy', 'hr_request', 'energy_low']);
const INFO = new Set(['salary_auto', 'salary_raise']);

const studios: [string, Strategy][] = [
  ['small', pick('ECA')],
  ['medium', pick('ECT')],
  ['large', pick('ECB')],
  ['struggling', pick('ECC')],
  ['generous', { ...pick('ECB'), name: 'ECB paying 1.15×', pay: 1.15 }],
  // Bad management: the team paid 0.75× what is fair (the consequences must still come, later and in proportion).
  ['stingy', pick('KL')],
  // Money really short: a big team early on small games that barely sell (the economy test of the salary reviews).
  ['broke', { ...pick('ECC'), name: 'ECC on small games', hire: 5, next: () => ({ kind: 'game', topicId: 'cooking', size: 'small', budget: 500, days: 50 }) as never }],
];

it('how demanding the workers are', () => {
  if (out) writeFileSync(out, `workers report · ${seeds.length} seeds · ${years} years\n`);
  for (const [label, base] of studios) {
    if (only && !only.includes(label)) continue;
    for (const boss of (process.env.WK_BOSS ? [process.env.WK_BOSS] : ['passive', 'attentive']) as ('passive' | 'attentive')[]) {
      const st: Strategy = boss === 'passive' ? { ...base, hrBoss: 'ignore' } : base;
      const per = seeds.map((sd) => {
        const c: Record<string, number> = {};
        const demandDays: number[] = [];
        const raises: Record<string, number> = {};
        let personDays = 0, low30 = 0, low50 = 0, moraleSum = 0, payDays = 0, underpaid = 0, tightDays = 0;
        // A fast fall: someone content (≥ 60) is unhappy (< 30) within 30 days.
        const wasHappy: Record<string, number> = {};
        let falls = 0;
        const r = career(sd, st, 365 * years, (s, e) => {
          c[e.type] = (c[e.type] ?? 0) + 1;
          if (DEMAND.has(e.type)) demandDays.push(s.day);
          if (e.type === 'salary_auto') for (const x of e.raises) raises[x.empirianId] = (raises[x.empirianId] ?? 0) + 1;
          if (e.type === 'salary_raise') raises[e.empirianId] = (raises[e.empirianId] ?? 0) + 1;
        }, (s: GameState) => {
          if (payTight(s)) tightDays++;
          for (const e of employees(s)) {
            personDays++; moraleSum += e.morale;
            if (e.morale < 30) low30++;
            if (e.morale < 50) low50++;
            if (e.morale >= 60) wasHappy[e.id] = s.day;
            else if (e.morale < 30 && wasHappy[e.id] !== undefined && s.day - wasHappy[e.id]! <= 30) { falls++; delete wasHappy[e.id]; }
            payDays++; if (payRatio(s, e) < 0.95) underpaid++;
          }
        });
        const gaps = demandDays.slice(1).map((d, i) => d - demandDays[i]!).filter((g) => g > 0);
        const weeks = new Set(demandDays.map((d) => Math.floor(d / 7))).size;
        const pay = Array.from({ length: years }, (_, i) => (bookYear(r.state, i + 1)?.out as Record<string, number> | undefined)?.salaries ?? 0);
        const income = Array.from({ length: years }, (_, i) => Object.values((bookYear(r.state, i + 1)?.in as Record<string, number> | undefined) ?? {}).reduce((a, b) => a + b, 0));
        const personYears = personDays / 365;
        return {
          c, weeksShare: weeks / (years * 52), gap: gaps.length ? gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)]! : 999,
          raisesPerPY: Object.values(raises).reduce((a, b) => a + b, 0) / Math.max(0.01, personYears),
          morale: moraleSum / Math.max(1, personDays), low30: low30 / Math.max(1, personDays), low50: low50 / Math.max(1, personDays),
          falls, underpaid: underpaid / Math.max(1, payDays), team: r.state.empirians.length, personYears,
          tight: tightDays / (365 * years), payroll: pay.reduce((a, b) => a + b, 0), games: r.state.projects.filter((q) => q.result).length, payShare: pay.reduce((a, b) => a + b, 0) / Math.max(1, income.reduce((a, b) => a + b, 0)), money: r.money,
        };
      });
      const m = (f: (p: (typeof per)[number]) => number) => mean(per.map(f));
      const y = (t: string) => (m((p) => p.c[t] ?? 0) / years).toFixed(1);
      const py = (t: string) => (m((p) => (p.c[t] ?? 0) / Math.max(0.01, p.personYears))).toFixed(2);
      say(`${label.padEnd(10)} ${boss.padEnd(9)} | team ${m((p) => p.team).toFixed(1)} | per year: unhappy ${y('hr_unhappy')} promo ${y('hr_request')} tired ${y('energy_low')} raises-notice ${y('salary_auto')} yearly ${y('salary_raise')} left ${y('resigned')} | per person-year: unhappy ${py('hr_unhappy')} tired ${py('energy_low')} left ${py('resigned')} raises ${m((p) => p.raisesPerPY).toFixed(2)} | weeks with a demand ${(m((p) => p.weeksShare) * 100).toFixed(0)}% median gap ${m((p) => p.gap).toFixed(0)} d | morale ${m((p) => p.morale).toFixed(0)} <30 ${(m((p) => p.low30) * 100).toFixed(1)}% <50 ${(m((p) => p.low50) * 100).toFixed(0)}% fast falls ${m((p) => p.falls).toFixed(1)} underpaid ${(m((p) => p.underpaid) * 100).toFixed(0)}% | tight ${(m((p) => p.tight) * 100).toFixed(0)}% | payroll/income ${(m((p) => p.payShare) * 100).toFixed(0)}% | money ${(m((p) => p.money) / 1000).toFixed(0)}k [${per.map((p) => (p.money / 1000).toFixed(0)).join(' ')}] payroll ${(m((p) => p.payroll) / 1000).toFixed(0)}k games ${m((p) => p.games).toFixed(1)}`);
    }
  }
}, 7_200_000);
