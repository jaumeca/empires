import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { promotionsDay, projectReactions, teamMoved } from '../../src/sim/systems/reactions';
import { dreamOf } from '../../src/sim/systems/careerPath';
import { SIM_CONFIG } from '../../src/sim/config';
import type { Empirian, Project } from '../../src/sim/model/state';
import type { SimEvent } from '../../src/sim/core/events';

/** 0.37.0 (D-110): reactions that come from each person's own history. */
const K = SIM_CONFIG.reactions;
function studio(seed = 381) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 500000;
  const f = g.state.empirians[0]!;
  for (let i = 1; i <= 3; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-r${i}`, name: `R${i}`, hiredDay: 1, salary: 400, trait: 'curious', morale: 60, dreamDone: false, skills: { tech: 3, design: 3, creativity: 3, management: 1 } });
  return g;
}
const collect = () => { const ev: SimEvent[] = []; return { ev, emit: (e: SimEvent) => ev.push(e) }; };
const reactions = (ev: SimEvent[]) => ev.filter((e) => e.type === 'empirian_reaction') as Extract<SimEvent, { type: 'empirian_reaction' }>[];

describe('reactions from history (D-110)', () => {
  it('a step up in a career is celebrated once; the first look is silent', () => {
    const g = studio();
    const s = g.state;
    const e = s.empirians[1]!;
    const { ev, emit } = collect();
    promotionsDay(s, emit);
    expect(reactions(ev)).toHaveLength(0); // first look: no fanfare for what they already were
    expect(e.rankSeen).toBe('newcomer');
    s.day = 400; e.skills.tech = 7; // a year in and good at it: senior
    const m = e.morale;
    promotionsDay(s, emit);
    expect(reactions(ev).map((r) => r.kind)).toEqual(['promoted']);
    expect(e.morale).toBe(m + K.promotedMorale);
    expect(s.story.memories.some((x) => x.fact === `rank:${e.id}:senior`)).toBe(true);
    promotionsDay(s, emit);
    expect(reactions(ev)).toHaveLength(1); // only once
  });

  it('a game of their dream genre makes them eager; a genre that stung them makes them wary', () => {
    const g = studio();
    const s = g.state;
    const [, a, b] = s.empirians as [Empirian, Empirian, Empirian];
    const topic = dreamOf(s, a);
    b.dream = topic === 'kart' ? 'pirates' : 'kart'; // b does not dream of it…
    // …but flopped with it before.
    s.projects.push({ id: 'P-old', topicId: topic, phase: 'released' } as unknown as Project);
    s.story.memories.push({ id: 'M-x', day: 1, kind: 'decision', text: { key: 'memory.crew.sting' }, tone: -1, fact: `sting:${b.id}`, projectId: 'P-old' });
    const ma = a.morale, mb = b.morale;
    expect(g.dispatch({ type: 'start_project', name: 'New', topicId: topic, size: 'small', focus: 0.5, budget: 1500, days: 42, price: 9.99 }).ok).toBe(true);
    expect(a.morale).toBeGreaterThanOrEqual(ma + K.eagerMorale - 0.001);
    expect(b.morale).toBeLessThan(mb);
  });

  it('nothing happens to whoever has no history with the genre', () => {
    const g = studio();
    const s = g.state;
    const c = s.empirians[3]!;
    c.dreamDone = true;
    const p = { id: 'P-z', topicId: 'cooking' } as unknown as Project;
    const { ev, emit } = collect();
    const m = c.morale;
    projectReactions(s, p, emit);
    expect(reactions(ev).some((r) => r.empirianId === c.id)).toBe(false);
    expect(c.morale).toBe(m);
  });

  it('three team moves in a month frustrate anyone (remembered once)', () => {
    const g = studio();
    const s = g.state;
    const e = s.empirians[1]!;
    e.dreamDone = true;
    const m = e.morale;
    expect(g.dispatch({ type: 'set_team', empirianId: e.id, team: 'side' }).ok).toBe(true);
    expect(g.dispatch({ type: 'set_team', empirianId: e.id, team: 'main' }).ok).toBe(true);
    expect(e.morale).toBe(m);
    expect(g.dispatch({ type: 'set_team', empirianId: e.id, team: 'side' }).ok).toBe(true);
    expect(e.morale).toBe(m - K.shuffleMorale);
    expect(s.story.memories.some((x) => x.fact === `shuffled:${e.id}`)).toBe(true);
    // Spread over months, moves are fine.
    const f = s.empirians[2]!; f.dreamDone = true; const mf = f.morale;
    const { emit } = collect();
    for (let i = 0; i < 4; i++) { s.day += 40; teamMoved(s, f, i % 2 ? 'side' : 'main', i % 2 ? 'main' : 'side', emit); }
    expect(f.morale).toBe(mf);
  });

  it('pulled off the game of their dream mid-production hurts; moved onto it pleases', () => {
    const g = studio();
    const s = g.state;
    const e = s.empirians[1]!;
    const dream = dreamOf(s, e);
    expect(g.dispatch({ type: 'start_project', name: 'Dream', topicId: dream, size: 'small', focus: 0.5, budget: 1500, days: 42, price: 9.99 }).ok).toBe(true);
    const m = e.morale;
    g.dispatch({ type: 'set_team', empirianId: e.id, team: 'side' });
    expect(e.morale).toBe(m - K.pulledMorale);
    g.dispatch({ type: 'set_team', empirianId: e.id, team: 'main' });
    expect(e.morale).toBe(m - K.pulledMorale + K.eagerMorale);
  });
});
