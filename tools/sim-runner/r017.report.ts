/** R-017 probe: where does the value of features come from? EMPIRES_REPORT=1 npx vitest run tools/sim-runner/r017.report.ts --silent=false */
import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
import { FEATURES } from '../../src/content/features';
it('R-017 components', () => {
  const seeds = [1500, 1501, 1502, 1503, 1504, 1505];
  const years = Number(process.env.R_YEARS ?? 6);
  const orig = FEATURES.map((f) => ({ ...f }));
  const restore = () => FEATURES.forEach((f, i) => Object.assign(f, orig[i]));
  const run = (code: string) => { const st = STRATEGIES.find((s) => s.name.startsWith(code + ' '))!; const rs = seeds.map((sd) => career(sd, { ...st }, 365 * years)); return { m: mean(rs.map((r) => r.money)), s: mean(rs.map((r) => r.allScore)) }; };
  const z = run('Z');
  const variants: [string, () => void][] = [['FN as is', () => {}], ['FN no reach', () => FEATURES.forEach((f) => ((f as { reach: number }).reach = 0))], ['FN no appeal', () => FEATURES.forEach((f) => ((f as { appeal: number }).appeal = 0))], ['FN no work', () => FEATURES.forEach((f) => ((f as { work: number }).work = 0))]];
  console.log(`Z money=${Math.round(z.m)} score=${z.s.toFixed(2)}`);
  const withFeatures = (features: string[]) => { const st = STRATEGIES.find((x) => x.name.startsWith('Z '))!; return { ...st, next: (g: any, c: any) => { const n = st.next(g, c) as any; return n.kind === 'game' && n.size === 'medium' ? { ...n, features } : n; } }; };
  for (const [name, f] of [['one, fits', ['multiplayer']], ['two, fit', ['multiplayer', 'customization']], ['three, bad fit', ['story', 'open_world', 'smart_ai']]] as [string, string[]][]) {
    const rs = seeds.map((sd) => career(sd, withFeatures(f) as any, 365 * years));
    const m = mean(rs.map((r) => r.money));
    console.log(`Z+${name.padEnd(14)} money=${Math.round(m)} vsZ=${((m / z.m - 1) * 100).toFixed(1)}% score=${mean(rs.map((r) => r.allScore)).toFixed(2)}`);
  }
  for (const days of [84, 70, 56]) {
    const st = STRATEGIES.find((x) => x.name.startsWith('Z '))!;
    const fast = { ...st, next: (g: any, c: any) => { const n = st.next(g, c) as any; return n.kind === 'game' && n.size === 'medium' ? { ...n, days } : n; } };
    const rs = seeds.map((sd) => career(sd, fast as any, 365 * years));
    const m = mean(rs.map((r) => r.money));
    console.log(`Z medium ${days} d    money=${Math.round(m)} vsZ=${((m / z.m - 1) * 100).toFixed(1)}% score=${mean(rs.map((r) => r.allScore)).toFixed(2)} games=${mean(rs.map((r) => r.allGames)).toFixed(1)}`);
  }
  if (process.env.R_COMPONENTS) for (const [name, patch] of variants) { patch(); const r = run('FN'); restore(); console.log(`${name.padEnd(14)} money=${Math.round(r.m)} vsZ=${((r.m / z.m - 1) * 100).toFixed(1)}% score=${r.s.toFixed(2)}`); }
}, 3600000);
