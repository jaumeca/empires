import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { GOAL_TURN_DAYS, goalsDay, nextGoal, pendingGoals } from '../../src/sim/systems/goals';
import { unlockAll } from '../../src/sim/systems/progress';

/** 0.28.0 (D-085): fixes from the first-hour audit — goals that don't get stuck, fewer repeated questions. */
function played(n: number, seed = 7) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  const asked: Record<string, number>[] = [];
  for (let k = 0; k < n; k++) {
    g.dispatch({ type: 'start_project', name: `G${k}`, topicId: 'kart', size: 'small', focus: 0.6, budget: 500, days: 42, price: 9.99 });
    const count: Record<string, number> = {};
    for (let i = 0; i < 40000 && g.state.activeProjectId; i++) { const d = g.state.pendingDecision; if (d) { count[d.kind] = (count[d.kind] ?? 0) + 1; g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); } else g.tick(); }
    asked.push(count);
  }
  return { g, asked };
}

describe('goals that never get stuck (audit)', () => {
  it('a goal the player ignores gives other pending goals their turn, and comes back', () => {
    const { g } = played(2);
    const s = g.state;
    unlockAll(s);
    const all = pendingGoals(s);
    expect(all.length).toBeGreaterThan(1);
    goalsDay(s);
    expect(nextGoal(s)!.id).toBe(all[0]!.id);
    s.day += GOAL_TURN_DAYS + 1;
    goalsDay(s);
    const turned = nextGoal(s)!.id;
    expect(turned).not.toBe(all[0]!.id);
    s.day += GOAL_TURN_DAYS * (all.length - 1);
    expect(all.map((x) => x.id)).toContain(nextGoal(s)!.id);
  });
});

describe('fewer repeated questions for an experienced studio (audit)', () => {
  it('the first games ask everything; later games ask less on average', () => {
    const { asked } = played(9, 11);
    // The project's own questions (the outside world's events only start after the first launch, D-062).
    const OWN = ['big_idea', 'polish_plan', 'scope_idea', 'feature_trouble', 'prototype_result', 'exhausted', 'running_late', 'tech_shortcut', 'debt_review'];
    const total = (c: Record<string, number>) => OWN.reduce((a, k) => a + (c[k] ?? 0), 0);
    const early = asked.slice(0, 3).reduce((a, c) => a + total(c), 0) / 3;
    const late = asked.slice(3).reduce((a, c) => a + total(c), 0) / 6;
    expect(asked.slice(0, 3).every((c) => (c.big_idea ?? 0) === 1)).toBe(true);
    expect(late).toBeLessThan(early);
    expect(asked.slice(3).some((c) => !c.big_idea)).toBe(true);
  });
});
