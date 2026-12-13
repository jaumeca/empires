import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { displayedPieces, museumCapacity, museumDay, newPieces } from '../../src/sim/systems/museum';
import { afterlifeWeek, lateReason } from '../../src/sim/systems/afterlife';
import { career, STRATEGIES } from '../../tools/sim-runner/careers';
import { SIM_CONFIG } from '../../src/sim/config';
import type { GameState, Project } from '../../src/sim/model/state';
import type { SimEvent } from '../../src/sim/core/events';

/** 0.38.0 (D-117/D-118): a museum built from what really happened, and games recognised late. */
const M = SIM_CONFIG.museum;
function studio(seed = 611) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'Ana', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g;
}
const game = (s: GameState, id: string, score: number, day: number, extra: Partial<Project> = {}) => {
  const p = { id, name: id, topicId: 'kart', size: 'small', phase: 'released', crew: { [s.empirians[0]!.id]: 300 }, result: { averageScore: score, releasedDay: day, revenue: 1000, weeklySales: [100], totalUnits: 100, price: 9.99, reviews: [], explanation: [] }, ...extra } as unknown as Project;
  s.projects.push(p);
  return p;
};

describe('the museum (D-117)', () => {
  it('no piece without its event: an empty studio has an empty museum', () => {
    const g = studio();
    for (let i = 0; i < 8 * 60; i++) g.tick();
    expect(g.state.company.museum ?? []).toEqual([]);
  });

  it('each piece comes from a real milestone, with its day, its game and the people who were there', () => {
    const g = studio();
    const s = g.state;
    s.day = 400;
    game(s, 'G1', 6.2, 50);
    game(s, 'G2', 8.4, 120);
    const events: SimEvent[] = [];
    museumDay(s, (e) => events.push(e));
    const m = s.company.museum!;
    const ids = m.map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(['first_game', 'first_hit', 'anniversary:1']));
    expect(ids).not.toContain('first_award'); // no award yet: no statuette
    const first = m.find((x) => x.id === 'first_game')!;
    expect(first).toMatchObject({ day: 50, projectId: 'G1', params: { game: 'G1', score: 6.2 }, names: ['Ana'] });
    expect(m.find((x) => x.id === 'first_hit')!.projectId).toBe('G2');
    expect(events.filter((e) => e.type === 'museum').length).toBe(m.length);
    // Each milestone once.
    museumDay(s, () => {});
    expect(s.company.museum!.length).toBe(m.length);
    expect(newPieces(s)).toEqual([]);
  });

  it('pieces stand in the museum facility: none without one, eight per museum, the first milestones first', () => {
    const g = studio();
    const s = g.state;
    s.day = 365 * 11;
    for (let i = 0; i < 6; i++) game(s, `G${i}`, i === 2 ? 3.9 : 8.2, 30 + i * 40, i === 3 ? { sequelOf: 'G1' } : {});
    s.company.money = 2_000_000;
    museumDay(s, () => {});
    expect(museumCapacity(s)).toBe(0);
    expect(displayedPieces(s)).toEqual([]);
    s.office.items.push({ uid: 'mus1', defId: 'studio_museum', x: 1, z: 1, rot: 0 } as never);
    expect(museumCapacity(s)).toBe(M.slots);
    const shown = displayedPieces(s);
    expect(shown.length).toBe(Math.min(M.slots, s.company.museum!.length));
    expect(shown[0]!.kind).toBe('first_game');
    expect(s.company.museum!.map((x) => x.kind)).toEqual(expect.arrayContaining(['big_flop', 'first_saga', 'million', 'anniversary']));
  });

  it('now and then, someone who was there stops in front of their piece (only with a museum)', () => {
    const g = studio();
    const s = g.state;
    s.day = 100;
    game(s, 'G1', 7, 50);
    museumDay(s, () => {});
    let seen = 0;
    const count = (e: SimEvent) => { if (e.type === 'empirian_reaction' && e.kind === 'nostalgia') seen++; };
    for (let d = 0; d < 300; d++) { s.day = 101 + d; museumDay(s, count); }
    expect(seen).toBe(0);
    s.office.items.push({ uid: 'mus1', defId: 'studio_museum', x: 1, z: 1, rot: 0 } as never);
    s.empirians[0]!.morale = 50;
    for (let d = 0; d < 300; d++) { s.day = 401 + d; museumDay(s, count); }
    expect(seen).toBeGreaterThan(5);
    expect(seen).toBeLessThan(40);
    expect(s.empirians[0]!.morale).toBeGreaterThan(50);
  });

  it('in a long career every piece matches its milestone (nothing generic)', () => {
    const st = STRATEGIES.find((x) => x.name.startsWith('Z '))!;
    const s = career(1321, st, 365 * 10).state;
    const m = s.company.museum!;
    expect(m.length).toBeGreaterThan(4);
    for (const piece of m) {
      const p = piece.projectId ? s.projects.find((q) => q.id === piece.projectId) : undefined;
      if (piece.kind === 'first_game') expect(p!.result!.releasedDay).toBe(Math.min(...s.projects.filter((q) => q.result && !q.commission).map((q) => q.result!.releasedDay)));
      if (piece.kind === 'first_hit') expect(p!.result!.averageScore).toBeGreaterThanOrEqual(M.hit);
      if (piece.kind === 'big_flop') expect(p!.result!.averageScore).toBeLessThan(M.flop);
      if (piece.kind === 'first_saga') expect(p!.sequelOf).toBeTruthy();
      if (piece.kind === 'first_award') expect((s.company.awards ?? []).some((a) => a.projectId === p!.id)).toBe(true);
      if (piece.kind === 'anniversary') expect(s.day).toBeGreaterThanOrEqual(Number(piece.params.years) * 365);
      if (piece.kind === 'million') expect(piece.day).toBeGreaterThan(0);
    }
    expect(new Set(m.map((x) => x.id)).size).toBe(m.length);
  }, 120000);
});

describe('late recognition (D-118)', () => {
  it('only for a modest game with a reason: it dared, its saga did well, or its genre came back', () => {
    const g = studio();
    const s = g.state;
    s.day = 2000;
    expect(lateReason(s, game(s, 'plain', 6.8, 100))).toBeNull();
    expect(lateReason(s, game(s, 'hit', 8.6, 100, { direction: 'experimental' }))).toBeNull(); // already loved
    expect(lateReason(s, game(s, 'odd', 6.8, 100, { direction: 'experimental' }))).toBe('dared');
    const orig = game(s, 'orig', 6.5, 100);
    game(s, 'orig2', 8.3, 600, { sequelOf: 'orig' });
    expect(lateReason(s, orig)).toBe('saga');
    const back = game(s, 'back', 6.5, 100);
    s.world.revivals[back.id] = s.day + 30;
    expect(lateReason(s, back)).toBe('revival');
  });

  it('one look per game at two years; at most one a year; back in the shops, a headline and a memory', () => {
    let hits = 0, looks = 0;
    for (let seed = 700; seed < 740; seed++) {
      const g = studio(seed);
      const s = g.state;
      const ps = [0, 1, 2].map((i) => game(s, `E${i}`, 6.9, 10, { direction: 'experimental' }));
      s.day = 10 + SIM_CONFIG.afterlife.age;
      afterlifeWeek(s, () => {});
      const famous = ps.filter((p) => p.result!.lateFame);
      expect(famous.length).toBeLessThanOrEqual(1); // at most one a year
      looks += ps.filter((p) => p.result!.lateLook).length;
      if (famous.length) {
        hits++;
        const p = famous[0]!;
        expect(s.world.revivals[p.id]).toBeGreaterThan(s.day);
        expect(s.world.news[0]!.kind).toBe('late_fame');
        expect(s.story.memories.some((m) => m.fact === `late:${p.id}`)).toBe(true);
        museumDay(s, () => {});
        expect(s.company.museum!.some((m) => m.kind === 'cult' && m.projectId === p.id)).toBe(true);
      }
      // Never twice for the same game (another one may get its look next year).
      const days = ps.map((p) => p.result!.lateFame);
      s.day += 400;
      afterlifeWeek(s, () => {});
      ps.forEach((p, i) => { if (days[i]) expect(p.result!.lateFame).toBe(days[i]); });
    }
    expect(looks).toBeGreaterThan(0);
    expect(hits).toBeGreaterThan(10); // a real chance…
    expect(hits).toBeLessThan(40); // …never automatic
  });
});
