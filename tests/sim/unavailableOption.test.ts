import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';

/**
 * G1 (D-232): «sometimes I can't pick option 2». The real cause: an event («an old game is back in fashion»)
 * offers «Update it» as its second option, unavailable while the studio is busy; the screen drew it like the
 * others and it silently ignored clicks and its key. The sim now refuses it explicitly (and the screen says why).
 */
function busyStudioWithOldHit() {
  const g = new Game(createNewGame(14));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  const s = g.state;
  s.company.money = 50000;
  s.day = 400;
  s.projects.push({ id: 'P-old', name: 'Faro', topicId: 'kart', phase: 'released', bugs: { hidden: 0, known: 0, fixed: 0 }, size: 'small', focus: 0.6, result: { releasedDay: 100, averageScore: 7.4, weeklySales: Array(10).fill(500), totalUnits: 5000, revenue: 30000, salesEnded: true, price: 9.99 } } as never);
  s.topicTrends.kart = 1.5;
  s.world.trends = [];
  const r = g.dispatch({ type: 'start_project', name: 'Now', topicId: 'pirates', size: 'small', focus: 0.5, budget: 1000, days: 40, price: 9.99 });
  expect(r.ok).toBe(true);
  return g;
}

describe('an option that cannot be taken now (G1, D-232)', () => {
  it('is marked with its reason, refused by the sim, and the decision stays to be answered', () => {
    const g = busyStudioWithOldHit();
    expect(g.forceEvent('old_game_revival')).toBe(true);
    const d = g.state.pendingDecision!;
    expect(d.options[1]!.id).toBe('update');
    expect(d.options[1]!.disabledReason?.key).toBe('hint.studio_busy');
    const r = g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: 'update' });
    expect(r).toEqual({ ok: false, error: 'option_unavailable' });
    expect(g.state.pendingDecision?.id).toBe(d.id);
    expect(g.state.support).toBeFalsy();
    // Every other option still works.
    expect(g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: 'carry_on' }).ok).toBe(true);
    expect(g.state.pendingDecision).toBeNull();
  });
});
