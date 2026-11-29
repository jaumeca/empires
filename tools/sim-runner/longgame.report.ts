import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
import { LEGACY, studioIdentity } from '../../src/sim/systems/legacy';

/** 0.25.0 (block 13): what a career looks like after 1, 3, 5 and 10 years, per strategy (8 seeds). */
const seeds = Array.from({ length: 8 }, (_, i) => 1200 + i);
it('long game', () => {
  for (const prefix of (process.env.LG_ONLY ?? 'A,S,D,J,M,N').split(',')) {
    const st = STRATEGIES.find((s) => s.name.startsWith(prefix))!;
    for (const years of [1, 3, 5, 10]) {
      const rs = seeds.map((sd) => career(sd, st, 365 * years));
      const legacy = mean(rs.map((r) => LEGACY.filter((g) => g.done(r.state)).length));
      const ids = rs.map((r) => studioIdentity(r.state).map((i) => i.id).join('+') || '-');
      const awards = mean(rs.map((r) => (r.state.company.awards ?? []).length));
      const lastYear = mean(rs.map((r) => r.state.projects.filter((p) => p.result && p.result.releasedDay > r.state.day - 365).length));
      console.log(`${prefix} ${String(years).padStart(2)}y money ${mean(rs.map((r) => r.money)).toFixed(0).padStart(9)} games ${mean(rs.map((r) => r.games)).toFixed(1).padStart(5)} (last yr ${lastYear.toFixed(1)}) score ${mean(rs.map((r) => r.score)).toFixed(2)} awards ${awards.toFixed(1)} legacy ${legacy.toFixed(1)}/${LEGACY.length} identity ${[...new Set(ids)].slice(0, 3).join(' | ')}`);
    }
  }
}, 1200000);
