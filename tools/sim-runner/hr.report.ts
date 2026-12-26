/**
 * B2 (D-205): salaries and departures per year — requests, raises (asked, automatic, yearly), warnings,
 * departures, payroll and money — for a few scenarios and three kinds of boss.
 * Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/hr.report.ts --silent=false   (HR_SEEDS=6 HR_YEARS=5)
 */
import { it } from 'vitest';
import { career, mean, STRATEGIES, type Strategy } from './careers';
import { bookYear } from '../../src/sim/systems/finance';

const seeds = Array.from({ length: Number(process.env.HR_SEEDS ?? 6) }, (_, i) => 1500 + i);
const years = Number(process.env.HR_YEARS ?? 5);
const k = (v: number) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : (v / 1000).toFixed(0) + 'k');
const pick = (prefix: string) => STRATEGIES.find((s) => s.name.startsWith(prefix + ' '))!;

it('salaries and departures', () => {
  const runs: [string, Strategy][] = [
    ['ECA careful, listens (answers, uses the fixes)', pick('ECA')],
    ['ECA careful, never answers', { ...pick('ECA'), hrBoss: 'ignore' }],
    ['ECB good management, listens', pick('ECB')],
    ['ECB good management, never answers', { ...pick('ECB'), hrBoss: 'ignore' }],
    ['ECC bad management, listens', pick('ECC')],
    ['KL pays 0.75× what is fair', pick('KL')],
    ['KH pays 1.4× what is fair', pick('KH')],
  ];
  for (const [label, st] of runs) {
    const per = seeds.map((sd) => {
      const c = { asks: 0, auto: 0, review: 0, warn: 0, left: 0, hires: 0 };
      const r = career(sd, st, 365 * years, (_s, e) => {
        if (e.type === 'hr_request' && (e as { kind?: string }).kind === 'raise') c.asks++;
        else if (e.type === 'salary_raise') c.review++;
        else if (e.type === 'salary_auto') for (const x of e.raises) { if (x.reason === 'living') c.review++; else c.auto++; }
        else if (e.type === 'hr_unhappy') c.warn++;
        else if (e.type === 'resigned') c.left++;
        else if (e.type === 'hired') c.hires++;
      });
      const pay = Array.from({ length: years }, (_, i) => (bookYear(r.state, i + 1)?.out as Record<string, number> | undefined)?.salaries ?? 0);
      return { c, pay, money: r.money, team: r.state.empirians.length };
    });
    const y = (n: number) => (n / years).toFixed(2);
    const m = (f: (p: (typeof per)[number]) => number) => mean(per.map(f));
    console.log(`${label.padEnd(40)} | per year: asks ${y(m((p) => p.c.asks))} auto ${y(m((p) => p.c.auto))} yearly ${y(m((p) => p.c.review))} warnings ${y(m((p) => p.c.warn))} left ${y(m((p) => p.c.left))} [${per.map((p) => p.c.left).join(' ')}] | hires ${m((p) => p.c.hires).toFixed(1)} team ${m((p) => p.team).toFixed(1)} | payroll y1 ${k(m((p) => p.pay[0]!))} y${years} ${k(m((p) => p.pay[years - 1]!))} | money ${k(m((p) => p.money))}`);
  }
}, 7_200_000);
