import { it } from 'vitest';
import { career, STRATEGIES } from './careers';
it('money', () => {
  const only = (process.env.M_ONLY ?? 'H,K,Q,C,D,A').split(',');
  const seeds = Number(process.env.M_SEEDS ?? 6);
  for (const pre of only) {
    const st = STRATEGIES.find((s) => s.name.startsWith(pre + ' '))!;
    for (const h of [730, 1825]) {
      const r = Array.from({ length: seeds }, (_, i) => career(9100 + i, st, h));
      const m = r.reduce((a, x) => a + x.money, 0) / seeds;
      console.log(`${st.name.padEnd(40)} ${h}d money ${Math.round(m)} min ${Math.round(Math.min(...r.map((x) => x.minMoney)))}`);
    }
  }
}, 3600000);
