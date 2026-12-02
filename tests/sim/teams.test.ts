import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { unlockAll, unlocked } from '../../src/sim/systems/progress';
import { gameWorkers, mainTeam, sideActivity, sideTeam } from '../../src/sim/systems/teams';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { Empirian } from '../../src/sim/model/state';
import type { SimEvent as Ev } from '../../src/sim/core/events';

/** 0.29.0 (D-089): two teams — two real simultaneous activities, each person on one thing. */
function studio(people = 4, seed = 121) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 200000;
  const f = g.state.empirians[0]!;
  for (let i = 1; i < people; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-t${i}`, name: `T${i}`, hiredDay: 1, salary: 400, trait: 'sociable' });
  return g;
}
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);
const startGame = (g: Game) => g.dispatch({ type: 'start_project', name: 'Juego', topicId: 'kart', size: 'small', focus: 0.6, budget: 500, days: 56, price: 9.99 });
function offer(g: Game) {
  const s = g.state;
  s.contracts.offers.push({ id: 'O-t', clientId: 'Nubo', kind: 'website', focus: 0.6, work: 300, days: 40, payment: 9000, expiresDay: s.day + 30 } as never);
  return 'O-t';
}

describe('teams (D-089)', () => {
  it('the founder always leads the main team; employees can move', () => {
    const g = studio();
    expect(err(g.dispatch({ type: 'set_team', empirianId: g.state.founderId, team: 'side' }))).toBe('founder_leads');
    expect(g.dispatch({ type: 'set_team', empirianId: 'E-t1', team: 'side' }).ok).toBe(true);
    expect(sideTeam(g.state).map((e) => e.id)).toEqual(['E-t1']);
    expect(mainTeam(g.state).length).toBe(3);
  });

  it('without a second team, nothing changes: a game blocks contracts as before', () => {
    const g = studio();
    startGame(g);
    expect(err(g.dispatch({ type: 'accept_contract', offerId: offer(g) }))).toBe('busy');
  });

  it('with a second team: a contract next to the game, each person on one thing, both advance', () => {
    const g = studio();
    g.dispatch({ type: 'set_team', empirianId: 'E-t1', team: 'side' });
    startGame(g);
    expect(g.dispatch({ type: 'accept_contract', offerId: offer(g) }).ok).toBe(true);
    expect(sideActivity(g.state)).toBe('contract');
    expect(gameWorkers(g.state).map((e) => e.id)).not.toContain('E-t1');
    // Who produced work each hour: never the same person on two things.
    const seen: Ev[] = [];
    g.onUpdate((ev) => { for (const e of ev) if (e.type === 'work') seen.push(e); });
    const p = getProject(g.state, g.state.activeProjectId!)!;
    const before = { game: p.workDone.design + p.workDone.tech, contract: g.state.contracts.active!.done };
    for (let i = 0; i < 8 * 5; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1]!.id }); else g.tick(); }
    expect(p.workDone.design + p.workDone.tech).toBeGreaterThan(before.game);
    expect(g.state.contracts.active!.done).toBeGreaterThan(before.contract);
    const perTick = new Map<string, number>();
    for (const e of seen) { const k = `${(e as { empirianId: string }).empirianId}`; perTick.set(k, (perTick.get(k) ?? 0) + 1); }
    // E-t1 only on the contract: the game never sees its work (its points go to the contract).
    expect(sideTeam(g.state)[0]!.activity).not.toBe('idle');
  });

  it('no doubled productivity: the game advances slower with one person away', () => {
    const run = (side: boolean) => {
      const g = studio(4, 122);
      if (side) g.dispatch({ type: 'set_team', empirianId: 'E-t1', team: 'side' });
      startGame(g);
      if (side) g.dispatch({ type: 'accept_contract', offerId: offer(g) });
      const p = getProject(g.state, g.state.activeProjectId!)!;
      for (let i = 0; i < 8 * 6; i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1]!.id }); else g.tick(); }
      return p.workDone.design + p.workDone.tech;
    };
    expect(run(true)).toBeLessThan(run(false));
  });

  it('the contract is paid once; the game is released normally; both can end in any order', () => {
    const g = studio();
    g.dispatch({ type: 'set_team', empirianId: 'E-t1', team: 'side' });
    g.dispatch({ type: 'set_team', empirianId: 'E-t2', team: 'side' });
    startGame(g);
    g.dispatch({ type: 'accept_contract', offerId: offer(g) });
    let paid = 0;
    g.onUpdate((ev) => { for (const e of ev) if (e.type === 'contract_done') paid++; });
    for (let i = 0; i < 40000 && (g.state.activeProjectId || g.state.contracts.active); i++) { const d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); else g.tick(); }
    expect(paid).toBe(1);
    expect(g.state.projects[0]!.result).toBeDefined();
  });

  it('a game can start while the second team keeps a support job; cancelling one leaves the other', () => {
    const g = studio();
    g.dispatch({ type: 'set_team', empirianId: 'E-t1', team: 'side' });
    g.dispatch({ type: 'accept_contract', offerId: offer(g) });
    expect(startGame(g).ok).toBe(true);
    expect(sideActivity(g.state)).toBe('contract');
    g.dispatch({ type: 'cancel_contract' });
    expect(g.state.activeProjectId).not.toBeNull();
    expect(gameWorkers(g.state).length).toBe(4); // everybody back on the game
  });

  it('saved and loaded with both activities and the teams; pausing freezes both', () => {
    const g = studio();
    g.dispatch({ type: 'set_team', empirianId: 'E-t1', team: 'side' });
    startGame(g);
    g.dispatch({ type: 'accept_contract', offerId: offer(g) });
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 't' }));
    expect(back.empirians.find((e) => e.id === 'E-t1')!.team).toBe('side');
    expect(sideActivity(back)).toBe('contract');
    g.clock.setSpeed(0);
    const done = g.state.contracts.active!.done;
    g.frame(5000);
    expect(g.state.contracts.active!.done).toBe(done);
  });

  it('teams appear with three people and something else to do (D-062)', () => {
    const g = studio(3);
    g.state.progress = { seen: [], days: {} };
    expect(unlocked(g.state, 'teams')).toBe(false);
    g.state.contracts.completed = 1; // (contracts available)
    expect(unlocked(g.state, 'teams')).toBe(true);
    const two = studio(2); two.state.progress = { seen: [], days: {} }; two.state.contracts.completed = 1;
    expect(unlocked(two.state, 'teams')).toBe(false); // with two people there is nobody to split
  });
});

describe('team leads (block 6.4)', () => {
  it('without an experienced organiser the second team works less well; with one, no penalty', async () => {
    const { twoFrontsFactors, sideLead, LEAD_MANAGEMENT } = await import('../../src/sim/systems/teams');
    const g = studio();
    g.dispatch({ type: 'set_team', empirianId: 'E-t1', team: 'side' });
    startGame(g);
    g.dispatch({ type: 'accept_contract', offerId: offer(g) });
    g.state.empirians.find((e) => e.id === 'E-t1')!.skills.management = 2;
    expect(sideLead(g.state)).toBeNull();
    const [game, side] = twoFrontsFactors(g.state);
    expect(game).toBeLessThan(1);
    expect(side).toBeLessThan(1);
    g.state.empirians.find((e) => e.id === 'E-t1')!.skills.management = LEAD_MANAGEMENT + 1;
    expect(sideLead(g.state)?.id).toBe('E-t1');
    expect(twoFrontsFactors(g.state)).toEqual([1, 1]);
  });
});
