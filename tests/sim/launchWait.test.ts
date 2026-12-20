import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getActiveProject } from '../../src/sim/state';
import { autoplay } from '../../src/sim/autoplay';
import { deserialize, serialize } from '../../src/sim/save/save';
import { SIM_CONFIG } from '../../src/sim/config';
import type { SimEvent } from '../../src/sim/core/events';
import type { Project } from '../../src/sim/model/state';

/** D-138: the planned date is not the decision to publish — a game can wait with no date until the player presses «Publish». */
function studio(seed = 9): Game {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  g.dispatch({ type: 'start_project', name: 'Wait', topicId: 'space-farm', size: 'small', focus: 0.4, budget: 1000, days: 28, price: 10 } as never);
  return g;
}
/** Plays until the deadline question (other questions: first option). */
function toDeadline(g: Game): SimEvent[] {
  const ev: SimEvent[] = [];
  for (let i = 0; i < 4000; i++) {
    const d = g.state.pendingDecision;
    if (d?.kind === 'deadline') return ev;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0]!.id });
    else ev.push(...g.tick());
  }
  throw new Error('no deadline');
}
function days(g: Game, n: number): SimEvent[] {
  const ev: SimEvent[] = [];
  for (let i = 0; i < n * SIM_CONFIG.ticksPerDay; i++) {
    const d = g.state.pendingDecision;
    if (d) { expect(d.kind).not.toBe('deadline'); g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0]!.id }); }
    ev.push(...g.tick());
  }
  return ev;
}
const wait = (g: Game) => g.dispatch({ type: 'choose_option', decisionId: g.state.pendingDecision!.id, optionId: 'wait' });

describe('a game with no date', () => {
  it('the deadline offers «no date» next to publishing and the extensions', () => {
    const g = studio();
    toDeadline(g);
    expect(g.state.pendingDecision!.options.map((o) => o.id)).toEqual(['release', 'extend7', 'extend14', 'wait']);
  });

  it('never publishes on its own, never asks again, and reminds every month', () => {
    const g = studio();
    toDeadline(g);
    const p = getActiveProject(g.state)!;
    expect(wait(g).ok).toBe(true);
    expect(p.openEndedSince).toBe(g.state.day);
    const ev = days(g, 95);
    expect(p.phase).not.toBe('released');
    expect(p.result).toBeUndefined();
    expect(ev.filter((e) => e.type === 'project_released')).toHaveLength(0);
    expect(ev.filter((e) => e.type === 'open_ended')).toHaveLength(3);
    // The planned date is still known (for lateness), distinct from the decision.
    expect(p.originalDeadlineDay).toBeLessThan(g.state.day);
  });

  it('«Publish» publishes it, and the lateness counts (reliability, attention)', () => {
    const late = studio();
    toDeadline(late);
    wait(late);
    days(late, 60);
    const pl = getActiveProject(late.state)!;
    expect(late.dispatch({ type: 'release', projectId: pl.id }).ok).toBe(true);
    expect(pl.phase).toBe('released');
    expect(pl.result!.releasedDay).toBe(late.state.day);
    const onTime = studio();
    toDeadline(onTime);
    const po = getActiveProject(onTime.state)!;
    onTime.dispatch({ type: 'choose_option', decisionId: onTime.state.pendingDecision!.id, optionId: 'release' });
    expect(late.state.company.fame!.reliability).toBeLessThan(onTime.state.company.fame!.reliability);
    expect(pl.hype).toBeLessThan(po.hype);
  });

  it('setting a date again brings the deadline back', () => {
    const g = studio();
    toDeadline(g);
    wait(g);
    days(g, 3);
    const p = getActiveProject(g.state)!;
    expect(g.dispatch({ type: 'adjust_project', deadlineDay: g.state.day + 7 }).ok).toBe(true);
    expect(p.openEndedSince).toBeUndefined();
    for (let i = 0; i < 8 * 8 && g.state.pendingDecision?.kind !== 'deadline'; i++) {
      const d = g.state.pendingDecision;
      if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[0]!.id }); else g.tick();
    }
    expect(g.state.pendingDecision?.kind).toBe('deadline');
  });

  it("a publisher's late penalty still applies when the game waits", () => {
    const g = studio();
    const p = getActiveProject(g.state)!;
    (p as Project).deal = { publisherId: 'x', share: 0.3, advance: 0, dueDay: p.deadlineDay } as never;
    toDeadline(g);
    expect(g.state.pendingDecision!.options.find((o) => o.id === 'wait')!.hints.map((h) => h.key)).toContain('hint.deal_late');
    wait(g);
    days(g, 21);
    const due = p.deal!.dueDay!;
    g.dispatch({ type: 'release', projectId: p.id });
    expect(p.deal!.lateWeeks).toBe(Math.ceil((g.state.day - due) / 7));
    expect(p.deal!.lateWeeks).toBeGreaterThanOrEqual(3);
    expect(p.deal!.share).toBeGreaterThan(0.3);
  });

  it('waiting forever is not free: a long wait earns less than publishing when ready', () => {
    const seeds = [31, 32, 33, 34, 35, 36];
    const profit = (plan: object) => seeds.reduce((a, seed) => a + autoplay({ seed, days: 42, budget: 1500, ...plan }).profit, 0) / seeds.length;
    const now = profit({ atDeadline: 'release' });
    const long = profit({ atDeadline: 'wait', waitDays: 90 });
    expect(long).toBeLessThan(now);
  });

  it('survives a save; old saves have no such field and work as before', () => {
    const g = studio();
    toDeadline(g);
    wait(g);
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(back.projects[0]!.openEndedSince).toBe(g.state.projects[0]!.openEndedSince);
    const raw = JSON.parse(serialize(studio().state, { gameVersion: 't', savedAt: 'x' }));
    const old = new Game(deserialize(JSON.stringify(raw)));
    toDeadline(old);
    expect(old.state.pendingDecision!.kind).toBe('deadline');
  });
});
