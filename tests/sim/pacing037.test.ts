import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { momentCap, momentOrder, MOMENT_RULES } from '../../src/sim/systems/moments';
import type { Project } from '../../src/sim/model/state';

/** 0.37.0 (audit): fewer, more varied questions for an experienced studio's small games. */
function studio(released: number) {
  const g = new Game(createNewGame(512));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  for (let i = 0; i < released; i++) g.state.projects.push({ id: `R${i}`, topicId: 'kart', size: 'small', phase: 'released', result: { averageScore: 7 }, momentsOffered: [] } as unknown as Project);
  return g.state;
}
const proj = (size: string) => ({ id: 'NEW', size } as unknown as Project);

describe('pacing of questions (0.37.0)', () => {
  it('a young studio is asked as before; a veteran one asks one thing in a small game, more in bigger ones', () => {
    expect(momentCap(studio(0), proj('small'))).toBe(MOMENT_RULES.maxPerProject);
    expect(momentCap(studio(3), proj('small'))).toBe(MOMENT_RULES.maxPerProject - 1);
    expect(momentCap(studio(MOMENT_RULES.veteranGames), proj('small'))).toBe(MOMENT_RULES.smallVeteranMax);
    expect(momentCap(studio(MOMENT_RULES.veteranGames), proj('medium'))).toBe(MOMENT_RULES.maxPerProject - 1);
  });
  it('what was asked in the last games goes to the back of the queue', () => {
    const s = studio(3);
    const first = momentOrder(s, proj('small'))[0]!.kind;
    s.projects[2]!.momentsOffered = [first];
    const order = momentOrder(s, proj('small')).map((m) => m.kind);
    expect(order[0]).not.toBe(first);
    expect(order.at(-1)).toBe(first);
    expect(new Set(order).size).toBe(order.length); // nothing lost, nothing doubled
  });
});
