import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getProject, getSecondProject, gamesInProgress } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { sideActivity } from '../../src/sim/systems/teams';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { Empirian, Project } from '../../src/sim/model/state';
import type { SimEvent } from '../../src/sim/core/events';

/** 0.30.0 (D-090): two games at the same time — two independent projects, each with its own team. */
function studio(people = 5, seed = 141) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 300000;
  const f = g.state.empirians[0]!;
  for (let i = 1; i < people; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-g${i}`, name: `G${i}`, hiredDay: 1, salary: 400, trait: 'sociable' });
  return g;
}
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);
const plan = (name: string, extra: Record<string, unknown> = {}) => ({ type: 'start_project' as const, name, topicId: 'kart', size: 'small' as const, focus: 0.6, budget: 2000, days: 56, price: 9.99, ...extra });
function twoGames(seed = 141) {
  const g = studio(5, seed);
  for (const id of ['E-g1', 'E-g2']) g.dispatch({ type: 'set_team', empirianId: id, team: 'side' });
  g.dispatch(plan('Principal'));
  const r = g.dispatch(plan('Segundo', { topicId: 'pirates', secondTeam: true }));
  return { g, r, main: getProject(g.state, g.state.activeProjectId!)!, second: getSecondProject(g.state)! };
}
const answer = (g: Game) => { const d = g.state.pendingDecision; if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); return true; } return false; };

describe('two games at once (D-090)', () => {
  it('a second game needs a second team; then both exist as independent projects', () => {
    const g = studio();
    g.dispatch(plan('Principal'));
    expect(err(g.dispatch(plan('Segundo', { secondTeam: true })))).toBe('second_team_busy');
    const { r, main, second } = twoGames();
    expect(r.ok).toBe(true);
    expect(main.id).not.toBe(second.id);
    expect(second.name).toBe('Segundo');
  });

  it('each advances with its own people; nobody works on two games in the same hour', () => {
    const { g, main, second } = twoGames();
    const work: SimEvent[] = [];
    g.onUpdate((ev) => { for (const e of ev) if (e.type === 'work') work.push(e); });
    const before = [main.workDone.design + main.workDone.tech, second.workDone.design + second.workDone.tech];
    let ticks = 0;
    const perTick: Record<string, number>[] = [];
    for (let i = 0; i < 8 * 8; i++) { if (answer(g)) continue; work.length = 0; g.tick(); ticks++; const c: Record<string, number> = {}; for (const e of work) { const id = (e as { empirianId: string }).empirianId; c[id] = (c[id] ?? 0) + 1; } perTick.push(c); }
    expect(main.workDone.design + main.workDone.tech).toBeGreaterThan(before[0]!);
    expect(second.workDone.design + second.workDone.tech).toBeGreaterThan(before[1]!);
    expect(perTick.every((c) => Object.values(c).every((n) => n <= 1))).toBe(true);
    expect(ticks).toBeGreaterThan(0);
  });

  it('separate budgets: each game spends only its own', () => {
    const { g, main, second } = twoGames();
    second.budget = 9000;
    for (let i = 0; i < 8 * 10; i++) if (!answer(g)) g.tick();
    expect(main.spent).toBeLessThanOrEqual(main.budget + 1e-6);
    expect(second.spent).toBeGreaterThan(main.spent);
  });

  it('decisions belong to their own game', () => {
    const { g, second } = twoGames();
    let seenSecond = false;
    for (let i = 0; i < 30000 && gamesInProgress(g.state).length; i++) {
      const d = g.state.pendingDecision;
      if (d) {
        if (d.projectId === second.id) {
          seenSecond = true;
          const before = second.decisionsTaken.length;
          g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
          expect(second.decisionsTaken.length).toBe(before + 1);
        } else answer(g);
      } else g.tick();
    }
    expect(seenSecond).toBe(true);
  });

  it('both are released (in any order), each paid once; the slots free up', () => {
    const { g, main, second } = twoGames();
    let released = 0;
    g.onUpdate((ev) => { for (const e of ev) if (e.type === 'project_released') released++; });
    for (let i = 0; i < 40000 && gamesInProgress(g.state).length; i++) if (!answer(g)) g.tick();
    expect(released).toBe(2);
    expect(main.result && second.result).toBeTruthy();
    expect(g.state.activeProjectId).toBeNull();
    expect(g.state.secondProjectId ?? null).toBeNull();
  });

  it('when the main game is out first, the second goes on with its team; the main team can start another', () => {
    const { g, main, second } = twoGames();
    main.deadlineDay = g.state.day + 1;
    for (let i = 0; i < 8000 && !main.result; i++) if (!answer(g)) g.tick();
    expect(main.result).toBeDefined();
    expect(sideActivity(g.state)).toBe('game');
    const w = second.workDone.design + second.workDone.tech;
    for (let i = 0; i < 16; i++) if (!answer(g)) g.tick();
    if (!second.result) expect(second.workDone.design + second.workDone.tech).toBeGreaterThan(w);
    expect(g.dispatch(plan('Otro')).ok).toBe(true);
  });

  it('the second team cannot be emptied while its game is in development', () => {
    const { g } = twoGames();
    g.dispatch({ type: 'set_team', empirianId: 'E-g1', team: 'main' });
    expect(err(g.dispatch({ type: 'set_team', empirianId: 'E-g2', team: 'main' }))).toBe('second_game_needs_team');
    expect(err(g.dispatch({ type: 'fire', empirianId: 'E-g2' }))).toBe('second_game_needs_team');
  });

  it('saved and loaded with both games; pausing freezes both', () => {
    const { g, main, second } = twoGames();
    for (let i = 0; i < 20; i++) if (!answer(g)) g.tick();
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 't' }));
    expect(back.activeProjectId).toBe(main.id);
    expect(back.secondProjectId).toBe(second.id);
    g.clock.setSpeed(0);
    const w = [main.workDone.tech, second.workDone.tech];
    g.frame(5000);
    expect([main.workDone.tech, second.workDone.tech]).toEqual(w);
  });
});

describe('own releases close together (D-090)', () => {
  it('two games released within weeks share their players; far apart, none', async () => {
    const { ownCrowding, OWN_OVERLAP_DAYS } = await import('../../src/sim/systems/market');
    const s = createNewGame(5);
    const mk = (id: string, day: number, topicId = 'kart', startDay = 0) => ({ id, topicId, startDay, result: { releasedDay: day } }) as unknown as Project;
    const a = mk('a', 100), b = mk('b', 100 + OWN_OVERLAP_DAYS + 1);
    s.projects = [a, b];
    expect(ownCrowding(s, a)).toBe(1);
    const c = mk('c', 120, 'pirates');
    s.projects.push(c);
    expect(ownCrowding(s, a)).toBeLessThan(1);
    const d = mk('d', 120);
    s.projects = [a, d];
    expect(ownCrowding(s, a)).toBeLessThan(ownCrowding({ ...s, projects: [a, c] }, a)); // same topic: harder
    // One game after another (started after the first was released): never.
    s.projects = [a, mk('e', 120, 'kart', 101)];
    expect(ownCrowding(s, a)).toBe(1);
  });
});
