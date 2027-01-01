import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { SIM_CONFIG } from '../../src/sim/config';
import { canMeetup, communityBuyers, communityOf, communityRelease, communityWeek, fulfils, hasVoice, meetupCost } from '../../src/sim/systems/community';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { SimEvent } from '../../src/sim/core/events';
import type { GameState, Project } from '../../src/sim/model/state';

/** 0.33.0 (D-096): the studio's community of players. */
function play(seed: number, days: number, topic = 'kart') {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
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
const fakeRelease = (s: GameState, score: number, extra: Partial<Project> = {}): Project => {
  const p = { ...s.projects[0]!, id: `X${s.projects.length}`, name: 'X', ...extra, result: { ...s.projects[0]!.result!, averageScore: score, releasedDay: Math.max(...s.projects.map((q) => q.result?.releasedDay ?? 0)) + 130 } } as Project;
  s.projects.push(p);
  return p;
};

describe('community (D-096)', () => {
  it('good games bring members, who drift away slowly without new games', () => {
    const { g } = play(41, 400);
    const c = communityOf(g.state);
    expect(c.members).toBeGreaterThan(0);
    const before = c.members;
    // A year without new games (D-238: they only drift away once the studio goes quiet, so time must pass).
    for (let w = 0; w < 52; w++) { g.state.day += 7; communityWeek(g.state, () => {}); }
    const after = communityOf(g.state).members;
    expect(after).toBeLessThan(before);
    expect(after).toBeGreaterThan(before * 0.75); // ≈ 19 % a year
  });

  it('mood follows releases (a great game up, a buggy flop down) and returns towards normal', () => {
    const { g } = play(42, 300);
    const s = g.state;
    s.company.community = { members: 1000, mood: 60 };
    communityRelease(s, fakeRelease(s, 9), 0, () => {});
    const up = communityOf(s).mood;
    expect(up).toBeGreaterThan(60);
    communityRelease(s, fakeRelease(s, 4), SIM_CONFIG.community.bugsAt, () => {});
    expect(communityOf(s).mood).toBeLessThan(up - 15);
    const low = communityOf(s).mood;
    for (let w = 0; w < 30; w++) communityWeek(s, () => {});
    expect(Math.abs(communityOf(s).mood - 60)).toBeLessThan(Math.abs(low - 60));
  });

  it('its appetite recovers over time: two releases close together split what it spends (D-090)', () => {
    const { g } = play(48, 300);
    const s = g.state;
    s.company.community = { members: SIM_CONFIG.community.fans.buyRef, mood: 100 }; // D-238: a whole number of buyers (no rounding twice)
    const a = fakeRelease(s, 8);
    const b = fakeRelease(s, 8);
    b.result!.releasedDay = a.result!.releasedDay + 30;
    expect(communityBuyers(s, a)).toBe(communityBuyers(s));
    expect(communityBuyers(s, b)).toBe(Math.round(communityBuyers(s) * 30 / SIM_CONFIG.community.appetiteDays));
  });

  it('the community buys in the launch week: its buying fans × mood (D-238: a little slower than the community grows)', () => {
    const { g } = play(43, 100);
    const s = g.state;
    const F = SIM_CONFIG.community.fans;
    s.company.community = { members: F.buyRef, mood: 100 };
    expect(communityBuyers(s)).toBe(Math.round(F.buyRef * SIM_CONFIG.community.buyShare)); // at buyRef, as before D-238
    s.company.community.mood = 50;
    expect(communityBuyers(s)).toBe(Math.round(F.buyRef * SIM_CONFIG.community.buyShare * 0.5));
    s.company.community = { members: F.buyRef * 4, mood: 100 };
    const big = communityBuyers(s);
    expect(big).toBeGreaterThan(Math.round(F.buyRef * SIM_CONFIG.community.buyShare * 2.5)); // more fans, more buyers…
    expect(big).toBeLessThan(Math.round(F.buyRef * 4 * SIM_CONFIG.community.buyShare)); // …but not proportionally
  });

  it('with a voice, it asks for one thing at a time; answering it makes them happy, ignoring it costs a little', () => {
    const { g } = play(44, 200);
    const s = g.state;
    s.company.community = { members: SIM_CONFIG.community.voiceAt + 500, mood: 60, lastRequestDay: 0 };
    expect(hasVoice(s)).toBe(true);
    const ev: SimEvent[] = [];
    communityWeek(s, (e) => ev.push(e));
    const req = s.company.community.request!;
    expect(req).toBeTruthy();
    expect(ev.some((e) => e.type === 'community' && e.what === 'request')).toBe(true);
    // Only one at a time.
    communityWeek(s, () => {});
    expect(s.company.community.request).toBe(req);
    // A game that answers it.
    const p = fakeRelease(s, 8, req.kind === 'sequel' ? { sequelOf: req.projectId } : req.kind === 'topic' ? { topicId: req.topicId! } : {});
    expect(fulfils(req, p)).toBe(true);
    const mood = s.company.community.mood;
    const members = s.company.community.members;
    communityRelease(s, p, 0, () => {});
    expect(s.company.community.request).toBeUndefined();
    expect(s.company.community.mood).toBeGreaterThan(mood + SIM_CONFIG.community.requestMood - 1);
    expect(s.company.community.members).toBeGreaterThan(members);
    expect(s.story.memories.some((m) => m.kind === 'community')).toBe(true);
    // Next one, left to expire.
    s.company.community.lastRequestDay = -1000;
    communityWeek(s, () => {});
    const r2 = s.company.community.request!;
    s.day = r2.untilDay;
    const m2 = s.company.community.mood;
    communityWeek(s, () => {});
    expect(s.company.community.request).toBeUndefined();
    expect(s.company.community.mood).toBeLessThan(m2);
  });

  it('requests are deterministic (same seed and day → same request)', () => {
    const a = play(45, 200).g.state;
    const b = play(45, 200).g.state;
    for (const s of [a, b]) { s.company.community = { members: 5000, mood: 60, lastRequestDay: 0 }; communityWeek(s, () => {}); }
    expect(a.company.community!.request).toEqual(b.company.community!.request);
  });

  it('a fan meetup once a year: costs money, lifts mood and members; not twice in the same year', () => {
    const { g } = play(46, 200);
    const s = g.state;
    s.company.community = { members: 3000, mood: 50 };
    s.company.money = 100000;
    const cost = meetupCost(s);
    expect(g.dispatch({ type: 'community_meetup' }).ok).toBe(true);
    expect(s.company.money).toBeCloseTo(100000 - cost);
    expect(s.company.community.mood).toBeGreaterThan(50);
    expect(s.company.community.members).toBeGreaterThan(3000);
    expect(g.dispatch({ type: 'community_meetup' })).toEqual({ ok: false, error: 'community_meetup_done' });
    s.company.community.members = 10;
    s.company.community.meetupYear = undefined;
    expect(canMeetup(s)).toBe('community_no_voice');
  });

  it('saves and loads; an older save without a community starts empty', () => {
    const { g } = play(47, 420);
    const s = g.state;
    const back = deserialize(serialize(s, { gameVersion: 't', savedAt: 't' }));
    expect(back.company.community).toEqual(s.company.community);
    delete s.company.community;
    expect(communityOf(s).members).toBe(0);
    communityWeek(s, () => {});
    expect(s.company.community).toBeUndefined();
  });
});
