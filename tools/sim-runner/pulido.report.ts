import { it } from 'vitest';
import { career, mean, STRATEGIES } from './careers';

/**
 * Pulido (2026-12): how often the game interrupts with a decision, by kind, in the first two years of a
 * realistic career (H, J), 8 seeds. Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/pulido.report.ts
 */
const seeds = Array.from({ length: 8 }, (_, i) => 3100 + i);
it('decision frequency', () => {
  for (const prefix of ['H', 'J']) {
    const st = STRATEGIES.find((s) => s.name.startsWith(prefix))!;
    for (const days of [365, 730]) {
      const kinds = new Map<string, number>();
      const per: number[] = [];
      for (const sd of seeds) {
        let n = 0;
        career(sd, st, days, (_s, e) => { if (e.type === 'decision_requested') { n++; const k = _s.pendingDecision?.kind ?? '?'; kinds.set(k, (kinds.get(k) ?? 0) + 1); } });
        per.push(n);
      }
      const top = [...kinds].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / seeds.length).toFixed(1)}`).join(', ');
      console.log(`${prefix} ${days}d: ${mean(per).toFixed(1)} decisions (one every ${(days / mean(per)).toFixed(1)} days) — ${top}`);
    }
  }
}, 1_200_000);

/** A four-year studio (two teams, research, pets) as a save file, to open in the real interface (PULIDO_SAVE=path). */
it('long save', async () => {
  const path = process.env.PULIDO_SAVE;
  if (!path) return;
  const { writeFileSync } = await import('node:fs');
  const { serialize } = await import('../../src/sim/save/save');
  const { Game } = await import('../../src/sim/game');
  const st = STRATEGIES.find((s) => s.name.startsWith('Y2'))!;
  const r = career(3207, st, 365 * 4);
  const g = new Game(r.state);
  for (const pet of ['nico', 'lucky']) console.log('adopt', pet, JSON.stringify(g.dispatch({ type: 'adopt_pet', pet } as never)));
  for (let i = 0; i < 8 * 3; i++) g.tick();
  console.log(`day ${g.state.day} money ${Math.round(g.state.company.money)} games ${r.games} staff ${g.state.empirians.length} pets ${(g.state.office.pets ?? []).length} research ${JSON.stringify(r.state.company.tech ?? {})}`);
  writeFileSync(path, serialize(g.state, { gameVersion: 'pulido-sim', savedAt: '2026-12-25T00:00:00.000Z' }));
}, 1_200_000);
