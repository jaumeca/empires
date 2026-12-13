import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { AWARD_DAY, AWARD_REPUTATION, AWARD_SPOTLIGHT_DAYS, awardsWeek, rivalOf, rivalRelease, rivalTitle } from '../../src/sim/systems/industry';
import { storyDay } from '../../src/sim/systems/story';
import type { GameState, Project } from '../../src/sim/model/state';

/** 0.24.0 (D-074/D-075): rival studios with a track record; awards judged on real games. */
function step(g: Game) {
  const d = g.state.pendingDecision;
  if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id });
  else g.tick();
}
function released(seed = 3, size: 'small' | 'medium' = 'small'): { g: Game; p: Project } {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = 50000;
  g.dispatch({ type: 'start_project', name: 'Isla', topicId: 'kart', size, focus: 0.6, budget: 1000, days: 35, price: 9.99 });
  const id = g.state.activeProjectId!;
  for (let i = 0; i < 40000 && g.state.activeProjectId; i++) step(g);
  return { g, p: getProject(g.state, id)! };
}
const news: { kind: string; params: Record<string, string | number> }[] = [];
const sink = (kind: string, params: Record<string, string | number>) => { news.push({ kind, params }); };
/** The ceremony of the first year, with the given rival games released this year. */
function ceremony(s: GameState, rivalGames: [string, number][]) {
  news.length = 0;
  s.day = AWARD_DAY;
  for (const [id, score] of rivalGames) rivalOf(s, id).games.push({ day: AWARD_DAY - 30, topicId: 'robots', score, a: 1, b: 2, n: 1 });
  for (const p of s.projects) if (p.result) p.result.releasedDay = AWARD_DAY - 60;
  awardsWeek(s, () => {}, sink);
}

describe('rival studios (D-074)', () => {
  it('remember their games; prestige follows their results', () => {
    const s = createNewGame(4);
    const before = rivalOf(s, 'bytebakery').prestige;
    for (let i = 0; i < 4; i++) { s.day = 10 + i * 30; rivalRelease(s, 'bytebakery', 'cooking', 9, () => {}, () => {}); }
    expect(rivalOf(s, 'bytebakery').games.length).toBe(4);
    expect(rivalOf(s, 'bytebakery').prestige).toBeGreaterThan(before + 1);
    for (let i = 0; i < 8; i++) { s.day = 200 + i * 30; rivalRelease(s, 'bytebakery', 'cooking', 4, () => {}, () => {}); }
    expect(rivalOf(s, 'bytebakery').games.length).toBe(5); // bounded (saves stay small)
    expect(rivalOf(s, 'bytebakery').prestige).toBeLessThan(6);
  });

  it('the big studio turns a hit into a saga (same title, numbered); a weaker sequel tires it', () => {
    const s = createNewGame(5);
    news.length = 0;
    s.day = 20; rivalRelease(s, 'pixelforge', 'kart', 8.8, () => {}, sink);
    s.day = 120; rivalRelease(s, 'pixelforge', 'kart', 7.1, () => {}, sink);
    const [a, b] = rivalOf(s, 'pixelforge').games;
    expect(rivalTitle(b!)).toBe(`${a!.a}-${a!.b}-2`);
    expect(news.map((n) => n.kind)).toEqual(['rival_hit', 'rival_saga_tired']);
  });

  it('a small studio\'s hit is a surprise; deterministic per seed', () => {
    const run = () => { const s = createNewGame(6); news.length = 0; s.day = 40; rivalRelease(s, 'looplab', 'pirates', 8.7, () => {}, sink); return { k: news[0]!.kind, g: rivalTitle(rivalOf(s, 'looplab').games[0]!) }; };
    expect(run()).toEqual(run());
    expect(run().k).toBe('rival_surprise');
  });
});

describe('Empires Awards (D-075)', () => {
  it('the best game of the year wins: reputation, a memory, the keepsake, a few weeks in the spotlight', () => {
    const { g, p } = released();
    const s = g.state;
    p.result!.averageScore = 9.1;
    const rep = s.company.reputation;
    ceremony(s, [['pixelforge', 8.4], ['nimbus', 7.9]]);
    expect(s.company.awards?.some((a) => a.cat === 'goty' && a.projectId === p.id)).toBe(true);
    expect(s.company.reputation).toBe(Math.min(100, rep + AWARD_REPUTATION * (s.company.awards ?? []).length));
    expect(s.story.memories.some((m) => m.kind === 'award')).toBe(true);
    if (!p.result!.salesEnded) expect(s.world.revivals[p.id]).toBe(s.day + AWARD_SPOTLIGHT_DAYS);
    storyDay(s, () => {});
    expect(s.story.achievements.award).toBeDefined(); // the statuette can be placed in the office
    expect(news.some((n) => n.kind === 'award_won')).toBe(true);
  });

  it('on merit only: a better rival game wins, ours is a finalist; a weak year gives nothing', () => {
    const { g, p } = released(7);
    p.result!.averageScore = 7.8;
    ceremony(g.state, [['pixelforge', 8.9], ['looplab', 8.0]]); // the small rival beats us at our own size too
    expect(g.state.company.awards ?? []).toHaveLength(0);
    expect(news.map((n) => n.kind)).toContain('award_nominee');
    const { g: g2, p: p2 } = released(8);
    p2.result!.averageScore = 6.4;
    ceremony(g2.state, [['bytebakery', 6.8]]);
    expect(g2.state.company.awards ?? []).toHaveLength(0);
    expect(news.filter((n) => n.kind === 'award_won' || n.kind === 'award_nominee')).toHaveLength(0); // (a rival may still win)
  });

  it('once a year, and only for games released that year', () => {
    const { g, p } = released(9);
    p.result!.averageScore = 9.2;
    ceremony(g.state, []);
    const n = (g.state.company.awards ?? []).length;
    expect(n).toBeGreaterThan(0);
    awardsWeek(g.state, () => {}, sink); // same week again
    expect((g.state.company.awards ?? []).length).toBe(n);
    g.state.day = AWARD_DAY + 365; // next year: the game is now last year's
    awardsWeek(g.state, () => {}, sink);
    expect((g.state.company.awards ?? []).length).toBe(n);
    expect(g.state.world.awardsYear).toBe(2);
  });

  it('the small-studio award needs a small game from a team of up to three', () => {
    const { g, p } = released(10);
    p.result!.averageScore = 7.6; // not enough for game of the year against this rival
    ceremony(g.state, [['pixelforge', 8.8], ['looplab', 7.3]]);
    expect(g.state.company.awards?.map((a) => a.cat)).toEqual(['indie']);
    const { g: g2, p: p2 } = released(10);
    p2.result!.averageScore = 7.6;
    for (let i = 0; i < 3; i++) g2.state.empirians.push({ ...g2.state.empirians[0]!, id: `E-x${i}` });
    ceremony(g2.state, [['pixelforge', 8.8], ['looplab', 7.3]]);
    expect(g2.state.company.awards ?? []).toHaveLength(0);
  });

  it('a whole career: the world runs years with rivals and awards, deterministically, and saves stay small', () => {
    const run = () => { const { g } = released(11); for (let i = 0; i < 8 * 800; i++) step(g); return g.state; };
    const a = run(), b = run();
    expect(JSON.stringify(a.world.rivals)).toBe(JSON.stringify(b.world.rivals));
    expect(a.world.awardsYear).toBe(2);
    // 0.38.0 (D-115): + each rival's strategy (specialty, reference, momentum, its last 6 changes): bounded, ~0.7 KB more in all.
    expect(JSON.stringify(a.world.rivals).length).toBeLessThan(3000);
  });
});

describe('the industry matures (0.25.0)', () => {
  it('no effect in the first year (simple start); grows with the years; a late game still releases normally', async () => {
    const { industryMaturity, CRITIC_BAR } = await import('../../src/sim/systems/industry');
    expect(industryMaturity(300)).toBe(0);
    expect(industryMaturity(365 * 3)).toBeGreaterThan(0.2);
    expect(industryMaturity(365 * 20)).toBe(1);
    const late = () => { const { g } = released(13); g.state.day = 365 * 4; return g; };
    const g = late();
    g.dispatch({ type: 'start_project', name: 'Tarde', topicId: 'kart', size: 'small', focus: 0.6, budget: 1000, days: 35, price: 9.99 });
    const id = g.state.activeProjectId!;
    for (let i = 0; i < 40000 && g.state.activeProjectId; i++) step(g);
    const keys = getProject(g.state, id)!.result!.explanation.map((x) => g.state.ledger.find((l) => l.id === x)?.text.key);
    const allFactors = g.state.ledger.filter((l) => l.projectId === id && l.kind === 'score_factor').map((l) => l.text.key);
    expect(CRITIC_BAR * industryMaturity(365 * 4)).toBeGreaterThan(0.15);
    expect(allFactors.length).toBeGreaterThan(0);
    expect(keys.length).toBeLessThanOrEqual(3); // shown among the top 3 only when it weighs most
  });
});

describe('the industry\'s history (0.32.0, block 13)', () => {
  it('each year\'s winners are kept — ours and the rivals\' — and the save keeps only the last years', async () => {
    const { HISTORY_YEARS } = await import('../../src/sim/systems/industry');
    const { g, p } = released(12);
    p.result!.averageScore = 9.1;
    ceremony(g.state, [['pixelforge', 8.4], ['nimbus', 8.2], ['looplab', 7.6]]);
    const h1 = g.state.world.awardsHistory ?? [];
    expect(h1.some((a) => a.who === 'us' && a.cat === 'goty' && a.projectId === p.id && a.game === p.name)).toBe(true);
    expect(h1.every((a) => a.year === 1)).toBe(true);
    // A year where the rivals win: they go into the history too.
    p.result!.averageScore = 5;
    g.state.day = AWARD_DAY + 365;
    rivalOf(g.state, 'pixelforge').games.push({ day: g.state.day - 20, topicId: 'kart', score: 8.9, a: 1, b: 1, n: 1 });
    awardsWeek(g.state, () => {}, () => {});
    expect((g.state.world.awardsHistory ?? []).some((a) => a.year === 2 && a.who === 'pixelforge' && a.cat === 'goty')).toBe(true);
    // Bounded.
    const s = g.state;
    for (let y = 3; y <= HISTORY_YEARS + 10; y++) { s.day = AWARD_DAY + (y - 1) * 365; rivalOf(s, 'pixelforge').games.push({ day: s.day - 10, topicId: 'kart', score: 8.9, a: 1, b: 1, n: 1 }); awardsWeek(s, () => {}, () => {}); }
    expect(Math.min(...s.world.awardsHistory!.map((a) => a.year))).toBeGreaterThan(10);
  });
});
