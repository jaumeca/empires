import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';

/**
 * B4 (D-207, point 19): looking after games (patches, DLC, ports) against making new games only, and
 * re-releases of classics. Money, reputation and fame at 1 and 2 years, 12 seeds.
 * Run with `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/care.report.ts --silent=false`.
 */
const seeds = Array.from({ length: Number(process.env.CARE_SEEDS ?? 12) }, (_, i) => 900 + i);
it('care vs new games', () => {
  const base: Record<number, number[]> = {};
  for (const prefix of (process.env.CARE_ONLY ?? 'A,M,X').split(',')) {
    const st = STRATEGIES.find((s) => s.name.startsWith(`${prefix} `))!;
    for (const horizon of [365, 730]) {
      const rs = seeds.map((sd) => career(sd, st, horizon));
      const money = rs.map((r) => r.money);
      if (prefix === 'A') base[horizon] = money;
      const wins = base[horizon] && prefix !== 'A' ? `${money.filter((m, i) => m > base[horizon]![i]!).length}/${seeds.length}` : '-';
      const fame = rs.map((r) => r.fame.quality + r.fame.reliability + r.fame.innovation);
      console.log(`${st.name.padEnd(36)} ${horizon}d money ${mean(money).toFixed(0).padStart(7)} min ${Math.min(...money).toFixed(0).padStart(7)} rep ${mean(rs.map((r) => r.rep)).toFixed(1)} fame ${mean(fame).toFixed(1)} games ${mean(rs.map((r) => r.games)).toFixed(1)} care ${mean(rs.map((r) => r.supports)).toFixed(1)} beats A ${wins}`);
    }
  }
}, 900000);
