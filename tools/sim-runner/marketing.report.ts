import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
/** 0.27.0: announcing with promises (R, T) vs not (A), per seed, 2 years. */
it('marketing', () => {
  const A = STRATEGIES.find((s) => s.name.startsWith('A'))!;
  for (const pre of ['R', 'T']) {
    const X = STRATEGIES.find((s) => s.name.startsWith(pre))!;
    const rel: number[] = []; const fame: number[] = [];
    for (let sd = 1400; sd < 1412; sd++) { const x = career(sd, X, 730); rel.push(x.money / career(sd, A, 730).money - 1); fame.push(x.state.company.fame?.reliability ?? 0); }
    console.log(`${pre} vs A 2y mean ${(mean(rel) * 100).toFixed(1)}% per seed ${rel.map((r) => (r * 100).toFixed(0)).join(' ')} | reliability ${mean(fame).toFixed(1)}`);
  }
}, 1200000);
