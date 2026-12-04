import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
import { BOOK_IN, BOOK_OUT, bookYear, total } from '../../src/sim/systems/finance';
import { SIM_CONFIG } from '../../src/sim/config';

/** 0.31.0 (D-092, block 9): where the money comes from and where it goes, from the books (same seeds before/after). */
const seeds = Array.from({ length: 6 }, (_, i) => 1300 + i);
it('books by strategy', () => {
  // BK_BEFORE=1: the economy as it was in 0.30.0 (no tax, no salary review) — same seeds, to compare.
  if (process.env.BK_BEFORE) Object.assign(SIM_CONFIG.economy, { taxRate: 0, salaryReview: false });
  console.log(`economy: tax ${SIM_CONFIG.economy.taxRate}, salary review ${SIM_CONFIG.economy.salaryReview}`);
  for (const prefix of (process.env.BK_ONLY ?? 'A,B,K,Z,Y2,P,Q').split(',')) {
    const st = STRATEGIES.find((s) => s.name.startsWith(prefix))!;
    const horizon = Number(process.env.BK_YEARS ?? 10);
    const rs = seeds.map((sd) => career(sd, st, 365 * horizon + 2));
    console.log(`\n${st.name}: money ${mean(rs.map((r) => r.money)).toFixed(0)} (min ${mean(rs.map((r) => r.minMoney)).toFixed(0)}) team ${mean(rs.map((r) => r.team)).toFixed(1)} games ${mean(rs.map((r) => r.allGames)).toFixed(1)} score ${mean(rs.map((r) => r.allScore)).toFixed(2)}`);
    for (const y of (process.env.BK_SHOW ?? '1,2,3,5,10').split(',').map(Number).filter((y) => y <= horizon)) {
      const rows = rs.map((r) => bookYear(r.state, y)).filter(Boolean);
      const avg = (fn: (row: NonNullable<(typeof rows)[number]>) => number) => mean(rows.map((x) => fn(x!)));
      const inc = avg((x) => total(x.in)), out = avg((x) => total(x.out));
      const parts = (side: 'in' | 'out', cats: readonly string[]) => cats.map((c) => [c, avg((x) => (x[side] as Record<string, number>)[c] ?? 0)] as const).filter(([, v]) => v > 0).map(([c, v]) => `${c} ${(v / 1000).toFixed(0)}k`).join(', ');
      console.log(`  y${y}: in ${(inc / 1000).toFixed(0)}k [${parts('in', BOOK_IN)}] | out ${(out / 1000).toFixed(0)}k [${parts('out', BOOK_OUT)}] | margin ${inc ? (((inc - out) / inc) * 100).toFixed(0) : 0}%`);
    }
  }
}, 3600000);
