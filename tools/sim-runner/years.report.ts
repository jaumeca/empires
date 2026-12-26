import { it } from 'vitest';
import { career, STRATEGIES } from './careers';
import type { SimEvent } from '../../src/sim/core/events';
import type { GameState } from '../../src/sim/model/state';

/**
 * B5 (D-208, point 22): what is new for the player in each of the first five years — unlocks, moves, sizes,
 * technologies, topics, computers, stages, consoles. Several strategies and seeds; prints, per year, how many
 * novelties each career met and which ones are most common.
 * EMPIRES_REPORT=1 npx vitest run tools/sim-runner/years.report.ts --silent=false   (YEARS_SEEDS=6)
 */
const SEEDS = Array.from({ length: Number(process.env.YEARS_SEEDS ?? 6) }, (_, i) => 3100 + i);
const PICK = (process.env.YEARS_ONLY ?? 'H realistic,K realistic + hire 2,Q empire').split(',');

function novelty(s: GameState, e: SimEvent): string | null {
  switch (e.type) {
    case 'unlock': return `unlock:${e.unlockId}`;
    case 'office_expanded': return `office:${e.size}`;
    case 'research_done': return e.level === 1 ? `tech:${e.techId}` : null;
    case 'topics_opened': return `topics`;
    case 'computers_available': return `computers`;
    case 'studio_stage': return `stage:${e.stage}`;
    case 'console_launched': return e.first ? 'console' : null;
    case 'engine_built': return e.version === 1 ? 'engine' : null;
    case 'project_started': { const p = s.projects.find((q) => q.id === e.projectId); return p ? `size:${p.size}` : null; }
    default: return null;
  }
}

it('novelties per year (1–5)', () => {
  for (const st of STRATEGIES.filter((x) => PICK.some((p) => x.name.startsWith(p)))) {
    const perYear: number[][] = [[], [], [], [], []];
    const common: Record<string, number>[] = [{}, {}, {}, {}, {}];
    const firstDay: Record<string, number[]> = {};
    for (const seed of SEEDS) {
      const seen = new Set<string>();
      const counts = [0, 0, 0, 0, 0];
      career(seed, st, 5 * 365, (s, e) => {
        const n = novelty(s, e);
        if (!n) return;
        const key = n === 'topics' || n === 'computers' ? `${n}:${Math.floor(s.day / 365)}` : n;
        if (seen.has(key)) return;
        seen.add(key);
        if (n !== 'topics' && n !== 'computers') (firstDay[n] ??= []).push(s.day);
        const y = Math.min(4, Math.floor(s.day / 365));
        counts[y]!++;
        common[y]![n] = (common[y]![n] ?? 0) + 1;
      });
      counts.forEach((c, y) => perYear[y]!.push(c));
    }
    console.log(`\n${st.name}`);
    if (process.env.YEARS_DAYS) console.log('  first day: ' + Object.entries(firstDay).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length, v.length] as const).sort((a, b) => a[1] - b[1]).map(([k, d, n]) => `${k}@${Math.round(d)}${n < SEEDS.length ? `(${n})` : ''}`).join(' '));
    perYear.forEach((xs, y) => {
      const top = Object.entries(common[y]!).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, v]) => `${k}×${v}`).join(' ');
      console.log(`  year ${y + 1}: min ${Math.min(...xs)} mean ${(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1)} | ${top}`);
    });
  }
}, 3600000);
