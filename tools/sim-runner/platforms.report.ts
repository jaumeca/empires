/** D-099 probe: platforms vs PC only. EMPIRES_REPORT=1 npx vitest run tools/sim-runner/platforms.report.ts --silent=false */
import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
it('platforms', () => {
  const seeds = (process.env.P_SEEDS ?? '1600,1601,1602,1603,1604,1605').split(',').map(Number);
  for (const years of (process.env.P_YEARS ?? '3,6,10').split(',').map(Number)) {
    const run = (code: string) => { const st = STRATEGIES.find((s) => s.name.startsWith(code + ' '))!; const rs = seeds.map((sd) => career(sd, st, 365 * years)); return { m: mean(rs.map((r) => r.money)), min: mean(rs.map((r) => r.minMoney)), s: mean(rs.map((r) => r.allScore)), g: mean(rs.map((r) => r.allGames)), pg: mean(rs.map((r) => r.platformGames)), ports: mean(rs.map((r) => r.ports)) }; };
    const base: Record<string, ReturnType<typeof run>> = {};
    for (const code of (process.env.P_CODES ?? 'Z,PM,PA,PX,PP,PZ,PB').split(',')) {
      const r = run(code);
      base[code] = r;
      const ref = code === 'PB' ? base.PZ : base.Z;
      console.log(`${years}y ${code.padEnd(3)} money=${Math.round(r.m).toString().padStart(8)} vsRef=${ref ? ((r.m / ref.m - 1) * 100).toFixed(1) : '-'}% min=${Math.round(r.min)} score=${r.s.toFixed(2)} games=${r.g.toFixed(1)} multi=${r.pg.toFixed(1)} ports=${r.ports.toFixed(1)}`);
    }
  }
}, 1_800_000); // a report (prints, asserts nothing): longer than the default test timeout
