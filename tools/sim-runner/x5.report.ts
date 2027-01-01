/**
 * X5 (D-242) probe: do the two career claims that failed after X4 hold on more seeds? (Q-017 procedure.)
 * EMPIRES_REPORT=1 npx vitest run tools/sim-runner/x5.report.ts --silent=false
 */
import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
const st = (code: string) => STRATEGIES.find((s) => s.name.startsWith(code + ' ') || s.name.startsWith(code))!;
it('platforms: PM/Z, PA/PM, PB/PZ per seed (4 years)', () => {
  const seeds = (process.env.X5_PSEEDS ?? '1600,1601,1602,1603,1604,1605,1606,1607,1608,1609,1610,1611').split(',').map(Number);
  const rows = seeds.map((sd) => { const m = (c: string) => career(sd, STRATEGIES.find((s) => s.name.startsWith(c + ' '))!, 365 * 4).money; const z = m('Z'), pm = m('PM'), pa = m('PA'), pz = m('PZ'), pb = m('PB'); return { sd, pmz: pm / z, papm: pa / pm, pbpz: pb / pz, z, pm, pa, pz, pb }; });
  for (const r of rows) console.log(`seed ${r.sd} PM/Z=${r.pmz.toFixed(3)} PA/PM=${r.papm.toFixed(3)} PB/PZ=${r.pbpz.toFixed(3)}`);
  const agg = (k: 'z' | 'pm' | 'pa' | 'pz' | 'pb') => mean(rows.map((r) => r[k]));
  console.log(`MEAN of money: PM/Z=${(agg('pm') / agg('z')).toFixed(3)} PA/PM=${(agg('pa') / agg('pm')).toFixed(3)} PB/PZ=${(agg('pb') / agg('pz')).toFixed(3)} (first two seeds: PM/Z=${((rows[0]!.pm + rows[1]!.pm) / (rows[0]!.z + rows[1]!.z)).toFixed(3)})`);
}, 3_600_000);
it('identity: U, V, W vs A per seed (2 years)', () => {
  const n = Number(process.env.X5_ISEEDS ?? 24);
  const A = st('A');
  const base = Array.from({ length: n }, (_, i) => career(1500 + i, A, 730).money);
  for (const pre of ['U', 'V', 'W']) {
    const X = STRATEGIES.find((s) => s.name.startsWith(pre))!;
    const rel = base.map((b, i) => career(1500 + i, X, 730).money / b - 1);
    const neg8 = rel.slice(0, 8).filter((r) => r < 0).length, neg = rel.filter((r) => r < 0).length;
    console.log(`${pre}: mean ${(mean(rel) * 100).toFixed(1)}% (first 8: ${(mean(rel.slice(0, 8)) * 100).toFixed(1)}%), below none: ${neg}/${n} (first 8: ${neg8}/8), min ${(Math.min(...rel) * 100).toFixed(1)}% max ${(Math.max(...rel) * 100).toFixed(1)}%`);
  }
}, 3_600_000);
