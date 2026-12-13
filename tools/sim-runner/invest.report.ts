import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
import { bookYear, total } from '../../src/sim/systems/finance';
import { branchScores } from '../../src/sim/systems/research';
import { SIM_CONFIG } from '../../src/sim/config';

/**
 * 0.36.0 (R-018, D-102…D-105): where the money goes and what it buys back.
 * INV_ONLY=TG,TN,SP,… INV_YEARS=20 INV_SEEDS=6. Same seeds (1300…) as books.report.ts.
 */
it('investments', () => {
  const n = Number(process.env.INV_SEEDS ?? 6);
  const seeds = Array.from({ length: n }, (_, i) => 1300 + i);
  const years = Number(process.env.INV_YEARS ?? 20);
  for (const prefix of (process.env.INV_ONLY ?? 'TN,TG').split(',')) {
    const st = STRATEGIES.find((s) => s.name.startsWith(`${prefix} `))!;
    const rs = seeds.map((sd) => career(sd, st, 365 * years + 2));
    const sup = rs.map((r) => r.state.projects.filter((p) => p.big?.super && p.result));
    const supScores = sup.flat().map((p) => p.result!.averageScore);
    const verdicts = rs.flatMap((r, i) => sup[i]!.map((p) => { const m = r.state.story.memories.find((x) => x.fact === `super:${p.id}`); return m?.kind === 'legacy' ? 'L' : m?.text.key.endsWith('letdown') ? 'x' : '='; }));
    const supNet = sup.flat().map((p) => p.result!.revenue - p.budget);
    const spent = (cat: string) => mean(rs.map((r) => Array.from({ length: years }, (_, y) => (bookYear(r.state, y + 1)?.out as Record<string, number> | undefined)?.[cat] ?? 0).reduce((a, b) => a + b, 0)));
    const inc = (y: number) => mean(rs.map((r) => { const b = bookYear(r.state, y); return b ? total(b.in) : 0; }));
    console.log(`\n${st.name}`);
    console.log(`  money ${(mean(rs.map((r) => r.money)) / 1e6).toFixed(2)}M (min ${(mean(rs.map((r) => r.minMoney)) / 1000).toFixed(0)}k) team ${mean(rs.map((r) => r.team)).toFixed(1)} games ${mean(rs.map((r) => r.allGames)).toFixed(1)} score ${mean(rs.map((r) => r.allScore)).toFixed(2)} rep ${mean(rs.map((r) => r.rep)).toFixed(0)} awards ${mean(rs.map((r) => (r.state.company.awards ?? []).length)).toFixed(1)}`);
    console.log(`  income/yr y3 ${(inc(3) / 1000).toFixed(0)}k y10 ${(inc(Math.min(10, years)) / 1000).toFixed(0)}k y${years} ${(inc(years) / 1000).toFixed(0)}k | spent: research ${(spent('research') / 1000).toFixed(0)}k budgets ${(spent('budgets') / 1000).toFixed(0)}k marketing ${(spent('marketing') / 1000).toFixed(0)}k salaries ${(spent('salaries') / 1000).toFixed(0)}k`);
    console.log(`  specialty ${rs.map((r) => r.state.company.specialty ?? '-').join(',')} | tree ${rs.map((r) => Object.entries(branchScores(r.state)).filter(([, v]) => v > 0).map(([k, v]) => `${k}${v}`).join('+') || '-').join(' ')}`);
    const lab = rs.map((r) => (r.state.company.label?.bets ?? []));
    if (rs.some((r) => r.distributed)) {
      const runs = rs.flatMap((r) => r.state.projects.flatMap((p) => Object.values(p.result?.territories ?? {})));
      const din = mean(rs.map((r) => Array.from({ length: years }, (_, y) => (bookYear(r.state, y + 1)?.in as Record<string, number> | undefined)?.distribution ?? 0).reduce((a, b) => a + b, 0)));
      const dout = mean(rs.map((r) => Array.from({ length: years }, (_, y) => (bookYear(r.state, y + 1)?.out as Record<string, number> | undefined)?.distribution ?? 0).reduce((a, b) => a + b, 0)));
      console.log(`  abroad: ${mean(rs.map((r) => r.distributed)).toFixed(1)}/career, in ${(din / 1000).toFixed(0)}k, out ${(dout / 1000).toFixed(0)}k, dropped ${runs.filter((x) => x.dropped).length}/${runs.length}, unrecouped advances ${runs.filter((x) => x.recouped < x.advance).length}`);
    }
    if (rs.some((r) => r.commissions)) {
      const cin = mean(rs.map((r) => Array.from({ length: years }, (_, y) => (bookYear(r.state, y + 1)?.in as Record<string, number> | undefined)?.commissions ?? 0).reduce((a, b) => a + b, 0)));
      const cg = rs.flatMap((r) => r.state.projects.filter((p) => p.commission && p.result));
      console.log(`  made to order: ${mean(rs.map((r) => r.commissions)).toFixed(1)}/career, in ${(cin / 1000).toFixed(0)}k (incl. client budgets), score ${mean(cg.map((p) => p.result!.averageScore)).toFixed(2)}, late ${cg.filter((p) => p.commission!.lateDays).length}, bonus ${cg.filter((p) => p.result!.averageScore >= p.commission!.minScore).length}/${cg.length}, rights bought ${mean(rs.map((r) => r.rightsBought)).toFixed(1)}, client sequels ${cg.filter((p) => p.sequelOf).length}`);
    }
    if (lab.some((l) => l.length)) { const inL = spent('label'); const outL = mean(rs.map((r) => Array.from({ length: years }, (_, y) => (bookYear(r.state, y + 1)?.in as Record<string, number> | undefined)?.label ?? 0).reduce((a, b) => a + b, 0))); console.log(`  indie label: ${mean(rs.map((r) => r.labelBets)).toFixed(1)} bets/career, paid ${(inL / 1000).toFixed(0)}k, back ${(outL / 1000).toFixed(0)}k (${(outL / Math.max(1, inL)).toFixed(2)}), hits ${mean(lab.map((l) => l.filter((b) => (b.score ?? 0) >= SIM_CONFIG.label.hitScore).length)).toFixed(1)}`); }
    if (supScores.length) console.log(`  superproductions ${(supScores.length / n).toFixed(1)}/career score ${mean(supScores).toFixed(2)} [${verdicts.join('')}] net (revenue − budget) avg ${(mean(supNet) / 1000).toFixed(0)}k, worst ${(Math.min(...supNet) / 1000).toFixed(0)}k, best ${(Math.max(...supNet) / 1000).toFixed(0)}k`);
  }
}, 7200000);
