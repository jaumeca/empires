import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { SIM_CONFIG } from '../../src/sim/config';
import { communityJoin, communityOf, communityRelease, communityWeek, fanHype, fanLevel, fanQuality, fanRate, fansWeekEnd, nextMilestone } from '../../src/sim/systems/community';
import { deserialize, serialize } from '../../src/sim/save/save';
import { MIGRATIONS } from '../../src/sim/save/migrations';
import type { SimEvent } from '../../src/sim/core/events';
import type { GameState, Project } from '../../src/sim/model/state';

/** D-238: fans — the studio's community, grown by its games. */
const F = SIM_CONFIG.community.fans;

function studio(seed = 7): Game {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g;
}

function play(seed: number, days: number, topic = 'kart') {
  const g = studio(seed);
  const events: SimEvent[] = [];
  g.onUpdate((ev) => events.push(...ev));
  while (g.state.day < days) {
    const s = g.state;
    const d = s.pendingDecision;
    if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); continue; }
    if (!s.activeProjectId && !s.contracts.active) g.dispatch({ type: 'start_project', name: `P${s.projects.length}`, topicId: topic, size: 'small', focus: 0.6, budget: 1500, days: 42, price: 9.99 });
    g.tick();
  }
  return { g, events };
}

/** A released game with a given score and topic (no bugs, no hype unless given). */
function released(s: GameState, score: number, extra: Partial<Project> = {}): Project {
  const p = {
    id: `F${s.projects.length}`, name: 'F', topicId: 'kart', size: 'small', focus: 0.5, pace: 'normal', phase: 'released', startDay: 0, deadlineDay: 40, originalDeadlineDay: 40,
    budget: 0, spent: 0, price: 10, requiredPoints: 100, workDone: { design: 50, tech: 50 }, polishDone: 0, testingDone: 0, ceilingMods: [], bugRateMods: [],
    bugs: { hidden: 0, known: 0, fixed: 0 }, hype: 0, testFocus: 0.6, decisionsTaken: [], bigIdeaOffered: false,
    ...extra,
    result: { releasedDay: s.day, price: 10, reviews: [], averageScore: score, weeklySales: [], totalUnits: 0, revenue: 0, explanation: [] },
  } as unknown as Project;
  s.projects.push(p);
  return p;
}

describe('fans (D-238)', () => {
  it('a new game starts with 0 fans; the first games bring them', () => {
    const g = studio();
    expect(communityOf(g.state).members).toBe(0);
    expect(g.state.company.community).toBeUndefined();
    const { g: later } = play(11, 300);
    expect(communityOf(later.state).members).toBeGreaterThan(0);
    const mine = later.state.projects.filter((p) => p.result);
    expect(mine.some((p) => (p.result!.fans ?? 0) > 0)).toBe(true);
    // Fans are a community, not units: far fewer than the units sold.
    const units = mine.reduce((a, p) => a + p.result!.totalUnits, 0);
    expect(communityOf(later.state).members).toBeLessThan(units * 0.2);
  });

  it('quality decides most: a mediocre game brings few fans, an excellent one many, a bad one none', () => {
    expect(fanQuality(3.5)).toBe(0);
    expect(fanQuality(6)).toBeGreaterThan(0);
    expect(fanQuality(9) / fanQuality(6)).toBeGreaterThan(5);
    const g = studio();
    const s = g.state;
    const gain = (score: number) => { s.company.community = { members: 0, mood: 60 }; const p = released(s, score); communityRelease(s, p, 0, () => {}); communityJoin(s, p, 5000); return communityOf(s).members; };
    const [bad, meh, great] = [gain(3.5), gain(6), gain(9)];
    expect(bad).toBe(0);
    expect(meh).toBeGreaterThan(0);
    expect(great).toBeGreaterThan(meh * 5);
  });

  it('sales count with diminishing returns: twice the players is clearly less than twice the fans', () => {
    const s = studio().state;
    const p = released(s, 8);
    communityRelease(s, p, 0, () => {});
    s.company.community = { members: 0, mood: 60 };
    communityJoin(s, p, 4000);
    const one = communityOf(s).members;
    s.company.community = { members: 0, mood: 60 };
    communityJoin(s, p, 8000);
    const two = communityOf(s).members;
    expect(two).toBeGreaterThan(one * 1.5);
    expect(two).toBeLessThan(one * 1.9);
  });

  it('genre, marketing, polish and the community mood change the fans a game brings', () => {
    const s = studio().state;
    const rate = (extra: Partial<Project>, mood = 60, score = 8) => { s.company.community = { members: 0, mood }; return fanRate(s, released(s, score, extra)); };
    const base = rate({});
    expect(rate({ topicId: 'dragons' })).toBeGreaterThan(base * 1.3); // fantasy builds devoted fans; sports less
    expect(rate({ hype: 4 })).toBeGreaterThan(base * 1.2); // a launch with buzz
    expect(rate({ bugs: { hidden: 5, known: 5, fixed: 0 } })).toBeLessThan(base * 0.8); // a buggy launch
    expect(rate({}, 100)).toBeGreaterThan(rate({}, 20));
  });

  it('a bad game makes some fans leave; they only drift away when the studio goes quiet', () => {
    const s = studio().state;
    s.company.community = { members: 10000, mood: 60 };
    const good = released(s, 8);
    communityRelease(s, good, 0, () => {});
    expect(communityOf(s).members).toBe(10000);
    const flop = released(s, 3);
    communityRelease(s, flop, 0, () => {});
    const after = communityOf(s).members;
    expect(after).toBeLessThan(10000);
    expect(after).toBeGreaterThanOrEqual(10000 * (1 - F.badLossMax));
    // Active studio: weeks pass, nobody leaves.
    for (let w = 0; w < Math.floor(F.quietDays / 7) - 1; w++) { s.day += 7; communityWeek(s, () => {}); }
    expect(communityOf(s).members).toBe(after);
    // Quiet for long: some leave, slowly.
    for (let w = 0; w < 26; w++) { s.day += 7; communityWeek(s, () => {}); }
    expect(communityOf(s).members).toBeLessThan(after);
    expect(communityOf(s).members).toBeGreaterThan(after * 0.8);
  });

  it('milestones are celebrated once each, tell the HUD, and make the next games start with more interest', () => {
    const g = studio();
    const s = g.state;
    const ev: SimEvent[] = [];
    const h0 = fanHype(s);
    s.company.community = { members: 0, mood: 60 };
    const p = released(s, 9);
    communityRelease(s, p, 0, () => {});
    let guard = 0;
    while (communityOf(s).members < F.milestones[1]! && guard++ < 50) communityJoin(s, p, 20000);
    fansWeekEnd(s, (e) => ev.push(e));
    const fansEv = ev.filter((e) => e.type === 'fans');
    expect(fansEv).toHaveLength(1);
    expect(fansEv[0]).toMatchObject({ type: 'fans', milestone: F.milestones[fanLevel(communityOf(s).members) - 1] });
    expect(s.company.community.milestone).toBe(fanLevel(communityOf(s).members));
    expect(s.story.memories.some((m) => m.fact.startsWith('fans:'))).toBe(true);
    // The same milestone is not celebrated again.
    const again: SimEvent[] = [];
    s.day += 7;
    fansWeekEnd(s, (e) => again.push(e));
    expect(again.some((e) => e.type === 'fans' && e.milestone !== undefined)).toBe(false);
    expect(fanHype(s)).toBeGreaterThan(h0);
    // A new own game starts with that interest.
    s.company.money = 1e6;
    const before = { ...s.company.community };
    s.company.community = { members: 0, mood: 60 };
    const r1 = g.dispatch({ type: 'start_project', name: 'A', topicId: 'kart', size: 'small', focus: 0.6, budget: 0, days: 42, price: 9.99 });
    expect(r1.ok).toBe(true);
    const plain = s.projects.at(-1)!.hype;
    s.projects.pop(); s.activeProjectId = null;
    s.company.community = before;
    g.dispatch({ type: 'start_project', name: 'B', topicId: 'kart', size: 'small', focus: 0.6, budget: 0, days: 42, price: 9.99 });
    expect(s.projects.at(-1)!.hype).toBeCloseTo(plain + fanHype(s), 5);
    expect(nextMilestone(F.milestones.at(-1)! + 1)).toBeUndefined();
  });

  it('the week tells how many fans came (the HUD counts them up)', () => {
    const { events } = play(12, 360);
    const fans = events.filter((e): e is Extract<SimEvent, { type: 'fans' }> => e.type === 'fans');
    expect(fans.length).toBeGreaterThan(0);
    expect(fans.every((e) => e.gained >= 0 && e.total >= e.gained)).toBe(true);
  });

  it('is deterministic, saves and loads', () => {
    const a = play(13, 330).g.state;
    const b = play(13, 330).g.state;
    expect(a.company.community).toEqual(b.company.community);
    const back = deserialize(serialize(a, { gameVersion: 't', savedAt: 't' }));
    expect(back.company.community).toEqual(a.company.community);
    expect(back.projects.map((p) => p.result?.fans)).toEqual(a.projects.map((p) => p.result?.fans));
  });

  it('an older save keeps its community as fans, with the milestones it already passed (no burst of celebrations)', () => {
    const s = play(14, 200).g.state;
    const old = JSON.parse(JSON.stringify(s)) as Record<string, unknown> & { company: Record<string, unknown> };
    old.schemaVersion = 20;
    old.company.community = { members: 6200, mood: 64 };
    const up = MIGRATIONS[20]!(old) as unknown as GameState;
    expect(up.schemaVersion).toBe(21);
    expect(up.company.community!.members).toBe(6200);
    expect(up.company.community!.milestone).toBe(fanLevel(6200));
    const ev: SimEvent[] = [];
    fansWeekEnd(up, (e) => ev.push(e));
    expect(ev.some((e) => e.type === 'fans' && e.milestone !== undefined)).toBe(false);
  });
});
