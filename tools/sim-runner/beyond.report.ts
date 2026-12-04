import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';

/** 0.30.0 (D-090/D-091): two games at once and the studio's own technology vs. the same team without them. */
const seeds = Array.from({ length: 6 }, (_, i) => 1500 + i);
it('beyond limits: second game and research', () => {
  for (const prefix of (process.env.BY_ONLY ?? 'Z,Y ,Y2,RN,RS').split(',')) {
    const st = STRATEGIES.find((s) => s.name.startsWith(prefix))!;
    for (const years of (process.env.BY_YEARS ?? '3,6').split(',').map(Number)) {
      const rs = seeds.map((sd) => career(sd, st, 365 * years));
      const m = (fn: (r: (typeof rs)[number]) => number, d = 0) => mean(rs.map(fn)).toFixed(d);
      console.log(`${prefix.padEnd(3)} ${years}y money ${m((r) => r.money).padStart(8)} min ${m((r) => r.minMoney).padStart(7)} games ${m((r) => r.allGames, 1)} score ${m((r) => r.allScore, 2)} bugs ${m((r) => mean(r.state.projects.filter((p) => p.result).map((p) => p.bugs.hidden + p.bugs.known)), 1)} contracts ${m((r) => r.contracts, 1)} 2nd ${m((r) => r.seconds, 1)} research ${m((r) => r.researched, 1)} tech ${JSON.stringify(rs[0]!.tech)} rep ${m((r) => r.rep)} team ${m((r) => r.team, 1)}`);
    }
  }
}, 1800000);
