import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
/** 0.28.0 (D-086): creative identities vs A (same seeds), 2 years. */
it('identity', () => {
  const A = STRATEGIES.find((s) => s.name.startsWith('A'))!;
  const base = Array.from({ length: 12 }, (_, i) => career(1500 + i, A, 730));
  for (const pre of ['U', 'V', 'W']) {
    const X = STRATEGIES.find((s) => s.name.startsWith(pre))!;
    const rs = Array.from({ length: 12 }, (_, i) => career(1500 + i, X, 730));
    const rel = rs.map((r, i) => r.money / base[i]!.money - 1);
    console.log(`ID ${pre} vs A ${(mean(rel) * 100).toFixed(1)}% per seed ${rel.map((r) => (r * 100).toFixed(0)).join(' ')} | score ${mean(rs.map((r) => r.score)).toFixed(2)} vs ${mean(base.map((r) => r.score)).toFixed(2)} awards ${mean(rs.map((r) => (r.state.company.awards ?? []).length)).toFixed(1)} vs ${mean(base.map((r) => (r.state.company.awards ?? []).length)).toFixed(1)}`);
  }
}, 1200000);
