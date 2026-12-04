/** 0.33.0 (D-096, D-097): community and publishers against Z, same seeds. EMPIRES_REPORT=1 npx vitest run tools/sim-runner/community.report.ts --silent=false (CM_ONLY=Z,CM,CL,DP,DL,DO,DE). */
import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
it('0.33 options vs Z', () => {
  const seeds = [1500, 1501, 1502, 1503, 1504, 1505, 1506, 1507];
  const codes = (process.env.CM_ONLY ?? 'Z,CM,CL,DP,DL,DO,DE').split(',');
  for (const years of [3, 6, 10]) {
    const base = new Map<number, number>();
    for (const code of codes) {
      const st = STRATEGIES.find((s) => s.name.startsWith(code + ' '))!;
      const rs = seeds.map((sd) => career(sd, { ...st, shopping: st.shopping ? [...st.shopping] : undefined, research: st.research ? [...st.research] : undefined }, 365 * years));
      const m = mean(rs.map((r) => r.money));
      const minM = mean(rs.map((r) => r.minMoney));
      if (code === 'Z') base.set(years, m);
      const z = base.get(years)!;
      console.log(`y${years} ${code.padEnd(3)} money=${Math.round(m)} vsZ=${((m / z - 1) * 100).toFixed(1)}% minMoney=${Math.round(minM)} worst=${Math.round(Math.min(...rs.map((r) => r.money)))} members=${Math.round(mean(rs.map((r: any) => r.community.members)))} mood=${Math.round(mean(rs.map((r: any) => r.community.mood)))} fulfilled=${mean(rs.map((r: any) => r.community.fulfilled)).toFixed(1)} meetups=${mean(rs.map((r: any) => r.meetups)).toFixed(1)} score=${mean(rs.map((r) => r.allScore)).toFixed(2)}`);
    }
  }
}, 3600000);
