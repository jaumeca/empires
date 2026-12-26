import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { grantUnlock, unlocked, unlockYear } from '../../src/sim/systems/progress';
import { SIM_CONFIG } from '../../src/sim/config';
import { famePar } from '../../src/sim/systems/economy';
import { getTopic } from '../../src/content/topics';
import type { Project } from '../../src/sim/model/state';

/** B5 (D-208): a ladder of five sizes and something new every year. */
function studio(seed = 508) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  g.state.company.money = 100000;
  return g;
}
const mini = (g: Game, extra: Record<string, unknown> = {}) => g.dispatch({ type: 'start_project', name: 'Mini', topicId: 'kart', size: 'mini', focus: getTopic('kart').idealFocus, budget: 500, days: 28, price: 4.99, ...extra } as never);
const released = (g: Game, n: number, size: Project['size']) => { for (let i = 0; i < n; i++) g.state.projects.push({ id: `R${size}${i}`, topicId: 'kart', size, phase: 'released', result: { averageScore: 7 } } as unknown as Project); };

describe('the minigame (B5, D-208)', () => {
  it('opens with planning (the second game), and is short and cheap', () => {
    const g = studio();
    expect(mini(g).ok).toBe(false); // first game: only the small one
    grantUnlock(g.state, 'planning');
    expect(mini(g, { days: SIM_CONFIG.mini.maxDays + 7 })).toMatchObject({ ok: false, error: 'invalid_duration' });
    expect(mini(g, { price: 14.99 })).toMatchObject({ ok: false, error: 'invalid_price' });
    expect(mini(g).ok).toBe(true);
    const p = g.state.projects.at(-1)!;
    expect(p.size).toBe('mini');
    expect(p.requiredPoints).toBeLessThan(SIM_CONFIG.work.requiredPoints.small! / 2);
  });

  it('counts as half a game for the milestones (no unlocking by churning out minis)', () => {
    const g = studio();
    released(g, SIM_CONFIG.milestones.studioGames, 'mini');
    expect(unlocked(g.state, 'studio')).toBe(false);
    released(g, SIM_CONFIG.milestones.studioGames, 'mini');
    expect(unlocked(g.state, 'studio')).toBe(true);
  });

  it('plays to release and moves the reputation half as much as a small game would', () => {
    const g = studio(77);
    grantUnlock(g.state, 'planning');
    g.state.company.reputation = 50;
    expect(mini(g).ok).toBe(true);
    const p = g.state.projects.at(-1)!;
    for (let i = 0; i < 30000 && p.phase !== 'released'; i++) {
      const d = g.state.pendingDecision;
      if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
      else g.tick();
      if ((p.phase as string) === 'released') break;
    }
    expect(p.phase).toBe('released');
    const full = (p.result!.averageScore - famePar(50)) * 4;
    expect(g.state.company.reputation - 50).toBeCloseTo(Math.max(-50, Math.min(50, full * SIM_CONFIG.mini.milestoneWeight)), 0);
  });
});

describe('a yearly agenda (B5, D-208)', () => {
  it('platforms and client commissions wait for year 2, distribution for year 3, the label for year 4', () => {
    expect(unlockYear('platforms')).toBe(2);
    expect(unlockYear('commissions')).toBe(2);
    expect(unlockYear('distribution')).toBe(3);
    expect(unlockYear('label')).toBe(4);
    const g = studio();
    released(g, SIM_CONFIG.milestones.platformsGames, 'small');
    g.state.day = 364;
    expect(unlocked(g.state, 'platforms')).toBe(false);
    g.state.day = 365;
    expect(unlocked(g.state, 'platforms')).toBe(true);
  });
  it('what was already seen stays open (old saves lose nothing)', () => {
    const g = studio();
    g.state.progress!.seen.push('platforms');
    expect(unlocked(g.state, 'platforms')).toBe(true);
  });
});
