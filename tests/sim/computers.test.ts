import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { COMPUTERS, computerLock, computersDay, openComputers, reqProgress } from '../../src/sim/systems/computers';
import { canPlace, founderDesk } from '../../src/sim/systems/office';
import { workstationEffects } from '../../src/sim/systems/team';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { GameState, Project } from '../../src/sim/model/state';
import type { SimEvent } from '../../src/sim/core/events';

/** M1/M3: a long line of computers, sold as the studio proves itself; each desk has its own. */
function newGame(money = 50000) {
  const g = new Game(createNewGame(1));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.state.company.money = money;
  return g;
}
function release(s: GameState, n: number, score = 7) {
  for (let i = 0; i < n; i++) s.projects.push({ id: `PR${s.projects.length}`, name: 'X', topicId: 'kart', size: 'small', phase: 'released', focus: 0.5, decisionsTaken: [], bugs: { hidden: 0, known: 0, fixed: 0 }, result: { releasedDay: 1, price: 9.99, reviews: [], averageScore: score, weeklySales: [], totalUnits: 0, revenue: 0, explanation: [] } } as unknown as Project);
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('the computer catalogue (M3)', () => {
  it('is long, rated 1–5 stars, and better models cost considerably more', () => {
    expect(COMPUTERS.length).toBeGreaterThanOrEqual(18);
    for (let st = 1; st <= 5; st++) expect(COMPUTERS.filter((d) => d.stars === st).length, `${st}★`).toBeGreaterThanOrEqual(3);
    const price = (st: number) => mean(COMPUTERS.filter((d) => d.stars === st).map((d) => d.price));
    for (let st = 2; st <= 5; st++) expect(price(st)).toBeGreaterThan(price(st - 1) * 1.6);
    expect(price(5)).toBeGreaterThan(price(1) * 30);
    // Speed grows with the stars (on average), so the stars mean something.
    const speed = (st: number) => mean(COMPUTERS.filter((d) => d.stars === st).map((d) => (d.effects?.techSpeed ?? 1) + (d.effects?.designSpeed ?? 1)));
    for (let st = 2; st <= 5; st++) expect(speed(st)).toBeGreaterThan(speed(st - 1));
  });

  it('money alone never opens a model: every model above the entry ones needs games released', () => {
    for (const d of COMPUTERS) if ((d.stars ?? 1) >= 2) expect(d.req?.games ?? 0, d.id).toBeGreaterThanOrEqual(1);
    for (const d of COMPUTERS) if ((d.stars ?? 1) >= 4) expect(!!(d.req?.rep || d.req?.year || d.req?.stage), d.id).toBe(true);
  });

  it('a new studio can buy only the entry models; the rest open with games, reputation, years and a bigger office', () => {
    const g = newGame(1e6);
    expect(openComputers(g.state).map((d) => d.id).sort()).toEqual(['pc_basic', 'pc_recycled']);
    release(g.state, 3);
    g.state.company.reputation = 25;
    const mid = openComputers(g.state).map((d) => d.id);
    expect(mid).toContain('pc_dev');
    expect(mid).toContain('pc_workstation');
    expect(mid).not.toContain('pc_silent');
    release(g.state, 20, 9);
    g.state.company.reputation = 90;
    g.state.day = 365 * 9;
    // Still not the top line in the first room: it needs the headquarters.
    expect(openComputers(g.state).some((d) => d.id === 'pc_quantum')).toBe(false);
    expect(computerLock(g.state, 'pc_quantum')).toEqual({ key: 'pc.req.stage', params: { need: 'hq', have: 'room' } });
    g.state.office.size = 'hq';
    expect(openComputers(g.state).length).toBe(COMPUTERS.length);
  });

  it('says exactly what is missing (and what the studio has)', () => {
    const g = newGame();
    release(g.state, 1);
    expect(computerLock(g.state, 'pc_dev')).toEqual({ key: 'pc.req.games', params: { need: 2, have: 1 } });
    const p = reqProgress(g.state, COMPUTERS.find((d) => d.id === 'pc_vertex')!.req);
    expect(p.map((r) => r.kind)).toEqual(['games', 'rep', 'year', 'stage']);
    expect(p.every((r) => !r.ok)).toBe(true);
  });
});

describe('installing a computer on a desk (M1)', () => {
  it('a locked model can not be installed; an open one goes on the chosen desk only', () => {
    const g = newGame();
    const desk = founderDesk(g.state.office)!;
    expect(g.dispatch({ type: 'mount_item', defId: 'pc_dev', deskUid: desk.uid })).toEqual({ ok: false, error: 'computer_locked' });
    release(g.state, 2);
    expect(g.dispatch({ type: 'mount_item', defId: 'pc_dev', deskUid: desk.uid }).ok).toBe(true);
    expect(founderDesk(g.state.office)!.mounts!.computer).toBe('pc_dev');
  });

  it('upgrading a free desk does not move the founder there', () => {
    const g = newGame();
    release(g.state, 3);
    g.state.company.reputation = 30;
    const before = founderDesk(g.state.office)!.uid;
    const o = g.state.office;
    const spot = (() => { for (let z = 0; z < o.d; z++) for (let x = 0; x < o.w; x++) if (canPlace(o, 'desk_basic', x, z, 0) === null) return { x, z }; return null; })()!;
    expect(g.dispatch({ type: 'buy_item', defId: 'desk_basic', ...spot, rot: 0 }).ok).toBe(true);
    const free = g.state.office.items.find((i) => i.defId === 'desk_basic' && i.uid !== before)!;
    expect(g.dispatch({ type: 'mount_item', defId: 'pc_workstation', deskUid: free.uid }).ok).toBe(true);
    expect(founderDesk(g.state.office)!.uid).toBe(before);
    expect(free.mounts!.computer).toBe('pc_workstation');
  });

  it('the old computer is sold with the purchase: the money check counts it', () => {
    const g = newGame();
    release(g.state, 2);
    const desk = founderDesk(g.state.office)!;
    g.state.company.money = 1400 - 150; // exactly enough with the basic one sold (300 / 2)
    expect(g.dispatch({ type: 'mount_item', defId: 'pc_dev', deskUid: desk.uid }).ok).toBe(true);
    expect(g.state.company.money).toBe(0);
  });

  it('a better computer makes its owner work faster; the founder too', () => {
    const g = newGame();
    release(g.state, 20, 9);
    g.state.company.reputation = 90; g.state.day = 365 * 9; g.state.office.size = 'hq';
    const f = g.state.empirians[0]!;
    const base = workstationEffects(g.state, f);
    expect(g.dispatch({ type: 'mount_item', defId: 'pc_quantum', deskUid: founderDesk(g.state.office)!.uid }).ok).toBe(true);
    const top = workstationEffects(g.state, f);
    expect(top.techSpeed).toBeGreaterThan(base.techSpeed * 1.3);
    expect(top.designSpeed).toBeGreaterThan(base.designSpeed * 1.3);
  });

  it('an installed model stays after saving and loading, even if the studio would not qualify today', () => {
    const g = newGame();
    release(g.state, 3);
    g.state.company.reputation = 30;
    const desk = founderDesk(g.state.office)!;
    expect(g.dispatch({ type: 'mount_item', defId: 'pc_creative', deskUid: desk.uid }).ok).toBe(true);
    g.state.company.reputation = 5; // reputation can fall: the machine is still theirs
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'now' }));
    expect(founderDesk(back.office)!.mounts!.computer).toBe('pc_creative');
    expect(workstationEffects(back, back.empirians[0]!).designSpeed).toBeGreaterThan(1.1);
  });
});

describe('new models on sale are announced once (M3)', () => {
  it('silently notes what is open at the start, then announces each new model once', () => {
    const g = newGame();
    const ev: SimEvent[] = [];
    computersDay(g.state, (e) => ev.push(e));
    expect(ev).toEqual([]);
    g.state.progress = { seen: ['equipment'] };
    release(g.state, 1);
    computersDay(g.state, (e) => ev.push(e));
    computersDay(g.state, (e) => ev.push(e));
    const ann = ev.filter((e) => e.type === 'computers_available');
    expect(ann.length).toBe(1);
    expect((ann[0] as { ids: string[] }).ids.sort()).toEqual(['pc_allinone', 'pc_beige', 'pc_laptop']);
  });
});
