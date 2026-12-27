/**
 * D-218 (R-021): buying rival studios — what it does to good, average and console studios over 20 years.
 * Policies: never; the cheapest one as soon as there is a wide cushion; the best yield per euro; only those losing
 * their shine (cheap, a bet on a comeback); everything it can (greedy). Net worth = money − debt + what the owned
 * studios would sell for. Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/acquire.report.ts --silent=false
 *   ACQ_ONLY=ECB,ECA  ACQ_YEARS=20  ACQ_SEEDS=3
 */
import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
import type { GameState } from '../../src/sim/model/state';
import { acquireBlock, ownedRivals, rivalValue, saleValue } from '../../src/sim/systems/acquisitions';
import { COMPETITORS } from '../../src/sim/systems/world';

const seeds = Array.from({ length: Number(process.env.ACQ_SEEDS ?? 3) }, (_, i) => 1300 + i);
const years = Number(process.env.ACQ_YEARS ?? 20);
const k = (v: number) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : (v / 1000).toFixed(0) + 'k');
const can = (s: GameState, cushion: number) => COMPETITORS.map((c) => c.id).filter((id) => !acquireBlock(s, id) && s.company.money >= rivalValue(s, id) * cushion);
const POLICIES: Record<string, ((s: GameState) => string | null) | undefined> = {
  never: undefined,
  cheapest: (s) => can(s, 2).sort((a, b) => rivalValue(s, a) - rivalValue(s, b))[0] ?? null,
  best: (s) => can(s, 1.6).sort((a, b) => (s.world.rivals![b]!.prestige ** 1.5 / rivalValue(s, b)) - (s.world.rivals![a]!.prestige ** 1.5 / rivalValue(s, a)))[0] ?? null,
  faded: (s) => can(s, 1.5).find((id) => s.world.rivals?.[id]?.faded) ?? null,
  greedy: (s) => can(s, 1.05).sort((a, b) => rivalValue(s, b) - rivalValue(s, a))[0] ?? null,
};
it('buying rival studios', () => {
  for (const prefix of (process.env.ACQ_ONLY ?? 'ECB,ECA,ECE').split(',')) {
    const base = STRATEGIES.find((s) => s.name.startsWith(prefix + ' '))!;
    console.log(`\n== ${base.name} — ${years} years, ${seeds.length} seeds`);
    for (const [name, acquire] of Object.entries(POLICIES)) {
      const t0 = Date.now();
      const rs = seeds.map((sd) => career(sd, { ...base, acquire }, 365 * years));
      const own = (r: (typeof rs)[number]) => ownedRivals(r.state);
      const worth = (r: (typeof rs)[number]) => r.money - (r.state.company.loans ?? []).reduce((a, l) => a + (l.principal ?? 0), 0) + own(r).reduce((a, [id]) => a + saleValue(r.state, id), 0);
      const paid = mean(rs.map((r) => own(r).reduce((a, [, x]) => a + x.owned!.price, 0)));
      const earned = mean(rs.map((r) => own(r).reduce((a, [, x]) => a + x.owned!.earned, 0)));
      const upkeep = mean(rs.map((r) => own(r).reduce((a, [, x]) => a + x.owned!.upkeep, 0)));
      const first = rs.map((r) => Math.min(...own(r).map(([, x]) => x.owned!.day), 99999)).map((d) => (d === 99999 ? '-' : `y${Math.floor(d / 365) + 1}`)).join('/');
      const games = mean(rs.map((r) => r.state.projects.filter((p) => p.result).length));
      const avg = mean(rs.map((r) => { const xs = r.state.projects.filter((p) => p.result).map((p) => p.result!.averageScore); return xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length); }));
      console.log(`${name.padEnd(9)} money ${k(mean(rs.map((r) => r.money))).padStart(7)} worth ${k(mean(rs.map(worth))).padStart(7)} [${rs.map((r) => k(worth(r))).join(' ')}] | bought ${mean(rs.map((r) => own(r).length)).toFixed(1)} first ${first} paid ${k(paid)} earned ${k(earned)} upkeep ${k(upkeep)} value ${k(mean(rs.map((r) => own(r).reduce((a, [id]) => a + rivalValue(r.state, id), 0))))} | rep ${mean(rs.map((r) => r.rep)).toFixed(0)} games ${games.toFixed(0)} avg ${avg.toFixed(2)} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    }
  }
}, 7_200_000);
