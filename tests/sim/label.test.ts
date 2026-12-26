import { unlockYear } from '../../src/sim/systems/progress';
import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll, unlocked } from '../../src/sim/systems/progress';
import { labelDay, pitchRead, returnFor, type IndieBet } from '../../src/sim/systems/label';
import { bookYear } from '../../src/sim/systems/finance';
import { SIM_CONFIG } from '../../src/sim/config';
import type { GameState, Project } from '../../src/sim/model/state';

/** 0.37.0 (D-109): the indie label — a bet with a real downside. */
const K = SIM_CONFIG.label;
const noop = () => {};
function studio(seed = 377) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g;
}
const open = (g: Game) => { unlockAll(g.state); g.state.company.money = 1_000_000; g.state.company.reputation = 60; labelDay(g.state, noop); return g; };
/** Pretend the studio has made games of a genre (its eye for it). */
const madeGames = (s: GameState, topicId: string, n: number) => { for (let i = 0; i < n; i++) s.projects.push({ id: `X${topicId}${i}`, topicId, phase: 'released', result: { averageScore: 7 } } as unknown as Project); };
/** Run a funded bet to the end. */
const finish = (s: GameState) => { const b = s.company.label!.bets.at(-1)!; s.day = b.releaseDay; s.company.label!.nextPitch = s.day + 999; labelDay(s, noop); return b; };

describe('indie label (D-109)', () => {
  it('stays closed for a young studio; opens with eight games and a name', () => {
    const g = studio();
    labelDay(g.state, noop);
    expect(unlocked(g.state, 'label')).toBe(false);
    expect(g.state.company.label).toBeUndefined();
    madeGames(g.state, 'kart', K.unlockGames);
    g.state.company.reputation = K.unlockRep;
    // B5 (D-208): eight games and a name are not enough before year 4.
    expect(unlocked(g.state, 'label')).toBe(false);
    g.state.day = (unlockYear('label') - 1) * 365;
    expect(unlocked(g.state, 'label')).toBe(true);
  });

  it('brings pitches with news; funding takes the money now and books it', () => {
    const g = open(studio());
    const s = g.state;
    expect(s.company.label!.pitches.length).toBe(K.offers);
    expect(s.world.news[0]!.kind).toBe('indie_pitch');
    const p = s.company.label!.pitches[0]!;
    const before = s.company.money;
    expect(g.dispatch({ type: 'label_fund', pitchId: p.id }).ok).toBe(true);
    expect(s.company.money).toBe(before - p.ask);
    expect(bookYear(s, 1)!.out.label).toBe(p.ask);
    expect(s.company.label!.bets[0]!.releaseDay).toBeGreaterThanOrEqual(s.day + K.minDays);
    expect(s.ledger.at(-1)!.text.key).toBe('ledger.label.fund');
  });

  it('at most two games at a time, and never without the money', () => {
    const g = open(studio());
    const s = g.state;
    s.company.label!.nextPitch = 0; labelDay(s, noop);
    const [a, b, c] = s.company.label!.pitches;
    expect(g.dispatch({ type: 'label_fund', pitchId: a!.id }).ok).toBe(true);
    s.company.money = 10;
    expect(g.dispatch({ type: 'label_fund', pitchId: b!.id })).toMatchObject({ ok: false, error: 'not_enough_money' });
    s.company.money = 1_000_000;
    expect(g.dispatch({ type: 'label_fund', pitchId: b!.id }).ok).toBe(true);
    expect(g.dispatch({ type: 'label_fund', pitchId: c!.id })).toMatchObject({ ok: false, error: 'label_full' });
  });

  it('pitches expire if nobody answers', () => {
    const g = open(studio());
    const s = g.state;
    const p = s.company.label!.pitches[0]!;
    s.day = p.expires;
    labelDay(s, noop);
    expect(s.company.label!.pitches.some((x) => x.id === p.id)).toBe(false);
  });

  it('the game comes out: money back by score, news, and a hit adds reputation', () => {
    const g = open(studio());
    const s = g.state;
    const p = s.company.label!.pitches[0]!;
    p.potential = 1; // force a strong game
    g.dispatch({ type: 'label_fund', pitchId: p.id });
    const money = s.company.money, rep = s.company.reputation;
    const b = finish(s) as IndieBet;
    expect(b.score).toBeDefined();
    expect(b.returned).toBe(Math.round((b.ask * returnFor(b.score!)) / 100) * 100);
    expect(s.company.money).toBe(money + b.returned!);
    expect(s.world.news[0]!.kind).toMatch(/^indie_(hit|ok|flop)$/);
    if (b.score! >= K.hitScore) {
      expect(s.company.reputation).toBe(Math.min(100, rep + K.hitRep));
      expect(s.story.memories.some((m) => m.fact === `indie:${b.id}`)).toBe(true);
    }
  });

  it('a flop returns little: the money is really at risk', () => {
    const g = open(studio());
    const s = g.state;
    const p = s.company.label!.pitches[0]!;
    p.potential = 0;
    g.dispatch({ type: 'label_fund', pitchId: p.id });
    const b = finish(s);
    expect(b.returned!).toBeLessThan(b.ask);
  });

  it('is deterministic', () => {
    const a = open(studio(901)).state.company.label!.pitches;
    const b = open(studio(901)).state.company.label!.pitches;
    expect(a).toEqual(b);
  });

  it('no free money: blind bets lose on average; knowing the genre pays, but not wildly', () => {
    // Many pitches, each funded and played out (deterministic seeds).
    let blind = 0, blindN = 0, blindFlops = 0, good = 0, goodN = 0;
    for (let seed = 2000; seed < 2300; seed++) {
      const g = open(studio(seed));
      const s = g.state;
      for (const p of s.company.label!.pitches) madeGames(s, p.topicId, K.expertGames);
      const reads = new Map(s.company.label!.pitches.map((p) => [p.id, pitchRead(s, p)]));
      for (const p of [...s.company.label!.pitches]) expect(g.dispatch({ type: 'label_fund', pitchId: p.id }).ok).toBe(true);
      s.day = Math.max(...s.company.label!.bets.map((b) => b.releaseDay));
      s.company.label!.nextPitch = s.day + 999;
      labelDay(s, noop);
      for (const b of s.company.label!.bets) {
        const r = b.returned! / b.ask;
        blind += r; blindN++; if (b.score! < K.flopScore) blindFlops++;
        if (reads.get(b.id) === 'promising') { good += r; goodN++; }
      }
    }
    expect(blindN).toBeGreaterThan(200);
    expect(blind / blindN).toBeLessThan(1); // funding everything loses money
    expect(blind / blindN).toBeGreaterThan(0.6); // …but it is not a money pit
    expect(blindFlops / blindN).toBeGreaterThan(0.15); // flops happen
    expect(goodN).toBeGreaterThan(30);
    expect(good / goodN).toBeGreaterThan(1.05); // a trained eye pays…
    expect(good / goodN).toBeLessThan(1.6); // …without being a money printer
  });
});
