import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';

/** 0.26.0 (block 1): where the money comes from and goes, at 1/3/5/10/20 years (6 seeds). */
const seeds = Array.from({ length: 6 }, (_, i) => 1300 + i);
it('economy over 20 years', () => {
  for (const prefix of (process.env.EC_ONLY ?? 'A,J,D,B').split(',')) {
    const st = STRATEGIES.find((s) => s.name.startsWith(prefix))!;
    for (const years of (process.env.EC_YEARS ?? '1,3,5,10,20').split(',').map(Number)) {
      const rs = seeds.map((sd) => career(sd, st, 365 * years));
      const f = (fn: (r: (typeof rs)[number]) => number) => mean(rs.map(fn)).toFixed(0).padStart(9);
      const sales = (r: (typeof rs)[number]) => r.state.projects.reduce((a, p) => a + (p.result?.revenue ?? 0), 0);
      const lastYearSales = (r: (typeof rs)[number]) => r.state.projects.filter((p) => p.result && p.result.releasedDay > r.state.day - 365).reduce((a, p) => a + p.result!.revenue, 0);
      const perGame = (r: (typeof rs)[number]) => { const ps = r.state.projects.filter((p) => p.result && p.result.releasedDay > r.state.day - 365 && p.result.releasedDay < r.state.day - 90); return ps.length ? ps.reduce((a, p) => a + p.result!.revenue, 0) / ps.length : 0; };
      const budgets = (r: (typeof rs)[number]) => r.state.projects.reduce((a, p) => a + (p.spent ?? 0), 0);
      console.log(`${prefix} ${String(years).padStart(2)}y score ${mean(rs.map((r) => r.score)).toFixed(2)} awards ${mean(rs.map((r) => (r.state.company.awards ?? []).length)).toFixed(1)} office ${rs.map((r) => r.state.office.size ?? 'room').join('')[0]} money${f((r) => r.money)} sales${f(sales)} lastYr${f(lastYearSales)} perGame${f(perGame)} salaries${f((r) => r.salaries)} budgets${f(budgets)} office${f((r) => r.spentOffice)} team ${mean(rs.map((r) => r.team)).toFixed(1)} games ${mean(rs.map((r) => r.games)).toFixed(0)}`);
    }
  }
}, 1800000);
