/**
 * D-221: what keeping a team costs — kinds of studio over five years (docs/ECONOMIA.md §5.9).
 * Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/staffcost.report.ts --silent=false
 *   SC_SEEDS=8  SC_YEARS=5  SC_ONLY=PEQ,CRE  (SC_BASE, SC_LEVEL, SC_FAME, SC_INFL: candidate values)
 */
import { it } from 'vitest';
import { mean } from './careers';
import { k, STAFF_SCENARIOS, staffRun } from './staffcost';
import { SIM_CONFIG } from '../../src/sim/config';

it('staff cost scenarios', () => {
  // Measurement knobs (to compare candidate values without editing the config).
  const T = SIM_CONFIG.team as { salaryBase: number; salaryPerLevel: number };
  if (process.env.SC_BASE) T.salaryBase = Number(process.env.SC_BASE);
  if (process.env.SC_LEVEL) T.salaryPerLevel = Number(process.env.SC_LEVEL);
  if (process.env.SC_FAME) (SIM_CONFIG.economy as { salaryFame: number }).salaryFame = Number(process.env.SC_FAME);
  if (process.env.SC_INFL) (SIM_CONFIG.economy as { inflation: number }).inflation = Number(process.env.SC_INFL);
  console.log(`valores: base ${T.salaryBase}, por nivel ${T.salaryPerLevel}, fama ${SIM_CONFIG.economy.salaryFame}, inflación ${SIM_CONFIG.economy.inflation}`);
  const seeds = Array.from({ length: Number(process.env.SC_SEEDS ?? 6) }, (_, i) => 2100 + i);
  const years = Number(process.env.SC_YEARS ?? 5);
  const only = process.env.SC_ONLY?.split(',');
  for (const sc of STAFF_SCENARIOS.filter((x) => !only || only.includes(x.id))) {
    const rs = seeds.map((sd) => staffRun(sd, sc.st, years));
    const money = Array.from({ length: years }, (_, y) => mean(rs.map((x) => x.at[y] ?? x.r.money)));
    const share = Array.from({ length: years }, (_, y) => mean(rs.map((x) => (x.inc[y]! > 0 ? x.sal[y]! / x.inc[y]! : 1))));
    console.log(`\n== ${sc.id} ${sc.label}`);
    console.log(`  dinero por año: ${money.map(k).join(' / ')}   peor momento (media): ${k(mean(rs.map((x) => x.r.minMoney)))}   peor semilla: ${k(Math.min(...rs.map((x) => x.r.minMoney)))}`);
    console.log(`  sueldos / ingresos por año: ${share.map((v) => Math.round(v * 100) + '%').join(' / ')}   sueldos año ${years}: ${k(mean(rs.map((x) => x.sal[years - 1]!)))}   ingresos año ${years}: ${k(mean(rs.map((x) => x.inc[years - 1]!)))}`);
    console.log(`  días en rojo: ${Math.round(mean(rs.map((x) => x.redDays)))} (racha máx. ${Math.round(mean(rs.map((x) => x.longestRed)))})   semillas que pasan por rojo: ${rs.filter((x) => x.redDays > 0).length}/${rs.length}   acaban en rojo: ${rs.filter((x) => x.endRed).length}   días con préstamo: ${Math.round(mean(rs.map((x) => x.loanDays)))}`);
    console.log(`  equipo final: ${mean(rs.map((x) => x.team)).toFixed(1)}   contratados: ${mean(rs.map((x) => x.r.hires)).toFixed(1)}   despedidos: ${mean(rs.map((x) => x.r.fired)).toFixed(1)}   juegos: ${mean(rs.map((x) => x.r.games)).toFixed(1)} nota ${mean(rs.map((x) => x.r.score)).toFixed(2)}   sueldo semanal medio al final: ${Math.round(mean(rs.map((x) => x.perHead)))}   fama: ${Math.round(mean(rs.map((x) => x.rep)))}`);
  }
}, 3600000);
