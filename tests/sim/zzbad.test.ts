import { it } from 'vitest';
import { career, STRATEGIES } from '../../tools/sim-runner/careers';
import { SIM_CONFIG } from '../../src/sim/config';
it('bad', () => {
  const z = STRATEGIES.find((s) => s.name.startsWith('Z '))!;
  const variant = (f: (n: any) => any) => ({ ...z, next: (g: any, c: any) => { const n = z.next(g, c) as any; return n.kind === 'game' && n.size === 'medium' ? f(n) : n; } });
  const bad = variant((n) => ({ ...n, features: ['story', 'open_world', 'smart_ai'] }));
  const R = (SIM_CONFIG as any).rivals as Record<string, number> | undefined;
  const base = R ? { ...R } : {};
  const run = (label: string, patch: Record<string, number>, seeds: number[]) => { if (R) Object.assign(R, base, patch); const m = (st: any) => seeds.map((sd) => career(sd, st, 365 * 4).money); const a = m(z), b = m(bad); console.log('BAD', label, (b.reduce((x, y) => x + y) / a.reduce((x, y) => x + y) - 1).toFixed(4), b.map((v, i) => (v / a[i]! - 1).toFixed(2)).join(' ')); };
  const s4 = [1500, 1501, 1502, 1503], s8 = [1500, 1501, 1502, 1503, 1504, 1505, 1506, 1507];
  run('all4', {}, s4);
  run('all8', {}, s8);
  if (R) { run('nofocus4', { focusChance: 0 }, s4); run('nomood4', { moodQuality: 0, cautiousQuality: 0 }, s4); run('nocaut4', { cautiousDays: 0 }, s4); }
}, 1800000);
