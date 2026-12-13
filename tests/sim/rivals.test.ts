import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { rivalOf, rivalRelease } from '../../src/sim/systems/industry';
import { playerStronghold, rivalTopic } from '../../src/sim/systems/rivals';
import { career, STRATEGIES } from '../../tools/sim-runner/careers';
import { SIM_CONFIG } from '../../src/sim/config';
import type { GameState, Project } from '../../src/sim/model/state';

/** 0.38.0 (D-115): rivals whose strategy evolves with what really happens to them. */
const K = SIM_CONFIG.rivals;
const noop = () => {};
function world(seed = 501) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g.state;
}
/** A release of a rival on a given day (the news go to the Daily as usual). */
const release = (s: GameState, id: string, topic: string, score: number) => { s.day += 30; rivalRelease(s, id, topic, score, noop, () => {}); };
const news = (s: GameState, kind: string) => s.world.news.filter((n) => n.kind === kind);
const hits = (s: GameState, topic: string, n: number) => { for (let i = 0; i < n; i++) s.projects.push({ id: `H${topic}${i}`, name: `H${i}`, topicId: topic, phase: 'released', result: { averageScore: 9, releasedDay: s.day - 10 } } as unknown as Project); };

describe('rivals that evolve (D-115)', () => {
  it('two hits in a genre make a rival its reference; good games there make it its specialty', () => {
    const s = world();
    release(s, 'nimbus', 'pirates', 8.7);
    release(s, 'nimbus', 'space-farm', 6);
    release(s, 'nimbus', 'pirates', 8.9);
    const r = rivalOf(s, 'nimbus');
    expect(r.reference).toBe('pirates');
    expect(r.focus).toBe('pirates');
    expect(news(s, 'rival_reference')[0]!.params).toMatchObject({ company: 'nimbus', topic: 'pirates' });
    expect(r.log!.map((l) => l.kind)).toEqual(expect.arrayContaining(['reference', 'focus']));
  });

  it('momentum: a clear jump is a good run, a drop is a stall — told in the news', () => {
    const s = world();
    release(s, 'bytebakery', 'cooking', 6);
    release(s, 'bytebakery', 'cooking', 6.2);
    release(s, 'bytebakery', 'cooking', 7.5);
    expect(rivalOf(s, 'bytebakery').mood).toBe('growing');
    release(s, 'bytebakery', 'cooking', 7.4);
    release(s, 'bytebakery', 'cooking', 7.4);
    release(s, 'bytebakery', 'cooking', 6);
    expect(rivalOf(s, 'bytebakery').mood).toBe('stalling');
    expect(news(s, 'rival_stalling').length).toBe(1);
  });

  it('two flops in a row: a change of course — back to what it knows best, for a year', () => {
    const s = world();
    release(s, 'looplab', 'robots', 8);
    release(s, 'looplab', 'cat-puzzle', 4.2);
    release(s, 'looplab', 'pirates', 4.8);
    const r = rivalOf(s, 'looplab');
    expect(r.cautiousUntil).toBe(s.day + K.cautiousDays);
    expect(news(s, 'rival_shift')[0]!.params).toMatchObject({ company: 'looplab', topic: 'robots' });
    expect(rivalTopic(s, 'looplab', 'indie', 'pirates', ['robots', 'cat-puzzle', 'pirates'], false)).toBe('robots');
    s.day = r.cautiousUntil! + 1;
    expect(rivalTopic(s, 'looplab', 'indie', 'pirates', ['robots', 'cat-puzzle', 'pirates'], false)).not.toBe(undefined);
  });

  it('losing its shine: prestige well below its peak makes the news once', () => {
    const s = world();
    for (let i = 0; i < 6; i++) release(s, 'pixelforge', 'kart', 9);
    for (let i = 0; i < 6; i++) release(s, 'pixelforge', 'robots', 5.6);
    expect(rivalOf(s, 'pixelforge').faded).toBe(true);
    expect(news(s, 'rival_fading').length).toBe(1);
  });

  it('the player\'s stronghold: the big studio comes to compete, the small one keeps away — never a copy', () => {
    const s = world();
    s.day = 900;
    expect(playerStronghold(s)).toBeNull();
    hits(s, 'cooking', 2);
    expect(playerStronghold(s)).toBe('cooking');
    rivalOf(s, 'pixelforge'); rivalOf(s, 'looplab');
    let entered = 0;
    for (let d = 0; d < 300; d++) { s.day = 900 + d; if (rivalTopic(s, 'pixelforge', 'blockbuster', 'kart', ['kart', 'robots'], false) === 'cooking') entered++; }
    expect(entered / 300).toBeGreaterThan(K.rivalryChance - 0.1);
    expect(entered / 300).toBeLessThan(K.rivalryChance + 0.1);
    // A genre it already makes is not "entering": it already competes there.
    for (let d = 0; d < 100; d++) { s.day = 900 + d; expect(rivalTopic(s, 'pixelforge', 'blockbuster', 'robots', ['kart', 'robots', 'cooking'], false)).toBe('robots'); }
    // The small studio never picks the player's stronghold.
    for (let d = 0; d < 100; d++) { s.day = 900 + d; expect(rivalTopic(s, 'looplab', 'indie', 'cooking', ['robots', 'cat-puzzle', 'cooking'], false)).not.toBe('cooking'); }
    // Its game in that genre makes the news once it ships — a game in its catalogue.
    rivalTopic(s, 'pixelforge', 'blockbuster', 'kart', ['kart', 'robots'], false);
    const r = rivalOf(s, 'pixelforge');
    r.pendingRivalry = 'cooking';
    rivalRelease(s, 'pixelforge', 'cooking', 7.8, noop, () => {});
    const n = news(s, 'rival_rivalry')[0]!;
    expect(r.games.at(-1)!.topicId).toBe('cooking');
    expect(n.params.game).toBe(`${r.games.at(-1)!.a}-${r.games.at(-1)!.b}-${r.games.at(-1)!.n}`);
  });

  it('in a long career every rival headline matches a change in its log (nothing invented)', () => {
    const st = STRATEGIES.find((x) => x.name.startsWith('Z '))!;
    const s = career(1311, st, 365 * 8).state;
    const kinds: Record<string, string> = { rival_rivalry: 'rivalry', rival_reference: 'reference', rival_focus: 'focus', rival_growing: 'growing', rival_stalling: 'stalling', rival_shift: 'shift', rival_fading: 'fading' };
    const items = s.world.news.filter((n) => kinds[n.kind]);
    expect(items.length).toBeGreaterThan(0);
    // The log keeps each rival's last changes (bounded save); every headline it still covers is one of them.
    // (At the moment each headline is published, world.test checks it against the rival's state.)
    let covered = 0;
    for (const n of items) {
      const r = s.world.rivals![String(n.params.company)]!;
      if (n.day < r.log![0]!.day) continue;
      covered++;
      expect(r.log!.some((l) => l.day === n.day && l.kind === kinds[n.kind])).toBe(true);
    }
    expect(covered).toBeGreaterThan(0);
  }, 120000);
});
