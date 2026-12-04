import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
import { SIM_CONFIG } from '../../src/sim/config';
it('community probe', () => {
  const seeds = [1500, 1501, 1502, 1503, 1504, 1505];
  for (const buy of [0, SIM_CONFIG.community.buyShare]) {
    (SIM_CONFIG.community as { buyShare: number }).buyShare = buy;
    for (const code of ['Z', 'Y2']) {
      const st = STRATEGIES.find((s) => s.name.startsWith(code + ' '))!;
      const rs = seeds.map((sd) => career(sd, { ...st }, 365 * 6));
      console.log(`buy=${buy} ${code} money=${Math.round(mean(rs.map((r) => r.money)))} members=${Math.round(mean(rs.map((r) => (r as any).community.members)))} mood=${Math.round(mean(rs.map((r) => (r as any).community.mood)))} games=${mean(rs.map((r) => r.allGames)).toFixed(1)}`);
    }
  }
}, 600000);
