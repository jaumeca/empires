import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';
import { hwBranchesOpen } from '../../src/sim/systems/research';
import { techGen } from '../../src/sim/systems/techgen';
import { yearOf } from '../../src/sim/core/calendar';

/**
 * HW7 (Q-015): the technology update measured — scenarios A to G of the brief. Headless, deterministic.
 * Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/hardware.report.ts --silent=false
 * Results and their reading: docs/HARDWARE.md §12.
 */
const by = (p: string) => STRATEGIES.find((s) => s.name.startsWith(p + ' '))!;
const M = (n: number) => `${(n / 1e6).toFixed(2)} M`;
const SEEDS = (process.env.HW_SEEDS ?? '1301,1302,1303,1304').split(',').map(Number);

it('A beginner: the first years look as before (no hardware in sight)', () => {
  for (const years of [1, 3, 5, 10]) {
    const rs = Array.from({ length: 8 }, (_, i) => career(1200 + i, by('J'), 365 * years));
    console.log(`A J ${String(years).padStart(2)}y money ${mean(rs.map((r) => r.money)).toFixed(0).padStart(9)} games ${mean(rs.map((r) => r.allGames)).toFixed(1)} stage ${mean(rs.map((r) => r.hw.stage)).toFixed(1)} hwOpen ${rs.filter((r) => hwBranchesOpen(r.state)).length}/8 minMoney ${Math.round(mean(rs.map((r) => r.minMoney)))}`);
  }
}, 1800000);

it('B tech player: own engine vs licensed vs none (20 years)', () => {
  for (const p of ['TN', 'HE', 'HG', 'HL']) {
    const rs = SEEDS.map((sd) => career(sd, by(p), 365 * 20));
    console.log(`B ${p.padEnd(3)} 10-20y money ${rs.map((r) => M(r.money)).join(' / ')} (mean ${M(mean(rs.map((r) => r.money)))}) score ${mean(rs.map((r) => r.allScore)).toFixed(2)} engine v${mean(rs.map((r) => r.hw.engine)).toFixed(1)} licensees ${mean(rs.map((r) => r.hw.licensees)).toFixed(1)} licence income ${M(mean(rs.map((r) => r.hw.licenceEarned)))}`);
  }
}, 1800000);

it('C first console, D a rival first, F a bad bet (20 years)', () => {
  for (const p of ['HC', 'HX']) {
    for (const sd of SEEDS) {
      const r = career(sd, by(p), 365 * 20);
      const rivalFirst = Math.min(...(r.state.world.consoles ?? []).filter((c) => c.owner !== 'player' && c.owner !== 'static').map((c) => c.launchDay));
      const first = r.hw.consoles[0];
      console.log(`${p === 'HC' ? 'C' : 'F'} ${p} seed ${sd} money ${M(r.money)} min ${M(r.minMoney)} consoles ${r.hw.consoles.map((c) => `${c.id}@y${yearOf(c.launchDay)} ${c.units}u net ${M(c.net)} ${c.verdict ?? '-'}`).join(', ') || 'none'} | D rival's first own console y${Number.isFinite(rivalFirst) ? yearOf(rivalFirst) : '-'} vs studio's y${first ? yearOf(first.launchDay) : '-'} | stage ${r.hw.stage} day ${r.state.day}`);
    }
  }
}, 1800000);

it('E generations and G the long game (30 years)', () => {
  for (const p of ['J', 'TN', 'HC']) {
    for (const sd of SEEDS.slice(0, 2)) {
      const t0 = performance.now();
      const r = career(sd, by(p), 365 * 30);
      const ms = performance.now() - t0;
      const rivals = (r.state.world.consoles ?? []).filter((c) => c.owner !== 'player' && c.owner !== 'static');
      const makers = Object.entries(r.state.world.makers ?? {}).map(([id, m]) => `${id}:${m.out ? 'out' : m.consoles.length}`).join(' ');
      console.log(`G ${p.padEnd(3)} seed ${sd} 30y money ${M(r.money)} min ${M(r.minMoney)} games ${r.allGames} stage ${r.hw.stage} own consoles ${r.hw.consoles.length} gen now ${techGen(r.state.day)} | E rival consoles by gen ${[1, 2, 3, 4, 5, 6].map((g) => rivals.filter((c) => c.gen === g).length).join('/')} makers ${makers} | ${Math.round(ms)} ms, save ${Math.round(JSON.stringify(r.state).length / 1024)} KB`);
    }
  }
}, 3600000);
