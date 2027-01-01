/** D-238: fans (the studio's community) against the economy, same seeds. EMPIRES_REPORT=1 npx vitest run tools/sim-runner/fans.report.ts --silent=false (FANS_OUT=file, FANS_ONLY=Z,H,K). */
import { it } from 'vitest';
import { appendFileSync } from 'node:fs';
import { career, mean, STRATEGIES } from './careers';
it('fans and money by strategy', () => {
  const out = process.env.FANS_OUT ?? '/dev/stdout';
  const seeds = [1500, 1501, 1502, 1503, 1504, 1505, 1506, 1507];
  const codes = (process.env.FANS_ONLY ?? 'Z,H,K').split(',');
  for (const years of (process.env.FANS_YEARS ?? '3,6,10').split(',').map(Number)) {
    for (const code of codes) {
      const st = STRATEGIES.find((s) => s.name.startsWith(code + ' '))!;
      const rs = seeds.map((sd) => career(sd, { ...st, shopping: st.shopping ? [...st.shopping] : undefined, research: st.research ? [...st.research] : undefined }, 365 * years));
      const fans = rs.map((r: any) => r.community?.members ?? 0);
      appendFileSync(out, `y${years} ${code.padEnd(2)} money=${Math.round(mean(rs.map((r) => r.money)))} min=${Math.round(Math.min(...rs.map((r) => r.money)))} fans=${Math.round(mean(fans))} [${Math.round(Math.min(...fans))}..${Math.round(Math.max(...fans))}] score=${mean(rs.map((r) => r.allScore)).toFixed(2)} games=${mean(rs.map((r) => r.allGames)).toFixed(1)}\n`);
    }
  }
}, 3600000);
