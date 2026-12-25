/**
 * EC1: where the money comes from and where it goes, year by year, per strategy.
 * Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/econdiag.report.ts --silent=false
 */
import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
import { bookYear, BOOK_IN, BOOK_OUT } from '../../src/sim/systems/finance';

const seeds = Array.from({ length: Number(process.env.EC_SEEDS ?? 3) }, (_, i) => 1200 + i);
const YEARS = Number(process.env.EC_YEARS ?? 10);
it('economy diagnosis', () => {
  for (const prefix of (process.env.EC_ONLY ?? 'J,TN,Q').split(',')) {
    const st = STRATEGIES.find((s) => s.name.startsWith(prefix + ' '))!;
    const rs = seeds.map((sd) => career(sd, st, 365 * YEARS));
    console.log(`\n== ${st.name}  final money ${mean(rs.map((r) => r.money)).toFixed(0)}  team ${mean(rs.map((r) => r.state.empirians.length)).toFixed(1)} games ${mean(rs.map((r) => r.games)).toFixed(1)}`);
    for (let y = 1; y <= YEARS; y++) {
      const rows = rs.map((r) => bookYear(r.state, y));
      const avg = (side: 'in' | 'out', c: string) => mean(rows.map((row) => (row?.[side] as Record<string, number>)?.[c] ?? 0));
      const ins = BOOK_IN.map((c) => [c, avg('in', c)] as const).filter(([, v]) => v > 500);
      const outs = BOOK_OUT.map((c) => [c, avg('out', c)] as const).filter(([, v]) => v > 500);
      const ti = ins.reduce((a, [, v]) => a + v, 0), to = outs.reduce((a, [, v]) => a + v, 0);
      const k = (v: number) => (v / 1000).toFixed(0) + 'k';
      console.log(`y${y} in ${k(ti)} out ${k(to)} net ${k(ti - to)} | IN ${ins.map(([c, v]) => `${c} ${k(v)}`).join(', ')} | OUT ${outs.map(([c, v]) => `${c} ${k(v)}`).join(', ')}`);
    }
  }
}, 3_600_000);
