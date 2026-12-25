/**
 * EC (D-193 to D-199): the economy scenarios A–G of docs/ECONOMIA.md, with money, income, costs,
 * profit, debt, team, research, unlocks, sales and net worth per checkpoint.
 * Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/ecscen.report.ts --silent=false
 *   EC_ONLY=ECA,ECB  EC_YEARS=1,3,5,10  EC_SEEDS=4
 */
import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
import { bookYear, total } from '../../src/sim/systems/finance';
import { studioStage } from '../../src/sim/systems/techgen';
import { knowHow, genreSpecialty } from '../../src/sim/systems/knowhow';

const seeds = Array.from({ length: Number(process.env.EC_SEEDS ?? 4) }, (_, i) => 1300 + i);
const years = (process.env.EC_YEARS ?? '1,3,5,10').split(',').map(Number);
const k = (v: number) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : (v / 1000).toFixed(0) + 'k');
it('economy scenarios', () => {
  for (const prefix of (process.env.EC_ONLY ?? 'ECA,ECB,ECC,ECR,ECD,ECE,ECF').split(',')) {
    const st = STRATEGIES.find((s) => s.name.startsWith(prefix + ' '))!;
    console.log(`\n== ${st.name}`);
    for (const y of years) {
      const t0 = Date.now();
      const rs = seeds.map((sd) => career(sd, st, 365 * y));
      const row = (r: (typeof rs)[number], yy: number) => bookYear(r.state, yy);
      const inc = mean(rs.map((r) => total(row(r, y)?.in ?? {}) - ((row(r, y)?.in as Record<string, number>)?.loan ?? 0)));
      const out = mean(rs.map((r) => total(row(r, y)?.out ?? {}) - ((row(r, y)?.out as Record<string, number>)?.loan ?? 0)));
      const debt = mean(rs.map((r) => (r.state.company.loans ?? []).reduce((a, l) => a + (l.principal ?? 0), 0)));
      const pets = mean(rs.map((r) => (r.state.office.pets ?? []).length));
      const units = mean(rs.map((r) => r.state.projects.reduce((a, p) => a + (p.result?.totalUnits ?? 0), 0)));
      const techs = mean(rs.map((r) => Object.keys(r.state.company.tech ?? {}).length));
      const items = mean(rs.map((r) => r.state.office.items.length));
      const know = mean(rs.map((r) => knowHow(r.state).filter((x) => x.level >= 3).length));
      const spec = rs.map((r) => genreSpecialty(r.state) ?? '-').join('/');
      const topics = mean(rs.map((r) => r.state.company.topicsOpened?.length ?? 0));
      const worth = mean(rs.map((r) => r.money - (r.state.company.loans ?? []).reduce((a, l) => a + (l.principal ?? 0), 0)));
      console.log(`${String(y).padStart(2)}y money ${k(mean(rs.map((r) => r.money))).padStart(7)} [${rs.map((r) => k(r.money)).join(' ')}] min ${k(mean(rs.map((r) => r.minMoney)))} | yr in ${k(inc)} out ${k(out)} net ${k(inc - out)} | debt ${k(debt)} worth ${k(worth)} | team ${mean(rs.map((r) => r.state.empirians.length)).toFixed(1)} fired ${mean(rs.map((r) => r.fired)).toFixed(1)} | games ${mean(rs.map((r) => r.games)).toFixed(1)} score ${mean(rs.map((r) => r.score)).toFixed(2)} units ${k(units)} | techs ${techs.toFixed(1)} stage ${mean(rs.map((r) => studioStage(r.state))).toFixed(1)} items ${items.toFixed(0)} pets ${pets.toFixed(1)} | know≥3 ${know.toFixed(1)} spec ${spec} topics+ ${topics.toFixed(1)} | ${((Date.now() - t0) / rs.length / 1000).toFixed(1)}s/run`);
    }
  }
}, 7_200_000);
