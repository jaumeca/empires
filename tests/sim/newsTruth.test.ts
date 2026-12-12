import { describe, expect, it } from 'vitest';
import { career, STRATEGIES } from '../../tools/sim-runner/careers';
import { rivalOf, rivalTitle } from '../../src/sim/systems/industry';
import type { GameState } from '../../src/sim/model/state';
import type { SimEvent } from '../../src/sim/core/events';

/**
 * 0.37.0: Empires Daily never contradicts what really happened in the game.
 * Every news item is checked the moment it is published, against the state.
 */
function check(s: GameState, e: SimEvent, bad: string[], seen: Record<string, number>) {
  if (e.type !== 'news') return;
  const n = s.world.news.find((x) => x.id === e.newsId)!;
  const p = n.params as Record<string, string | number>;
  seen[n.kind] = (seen[n.kind] ?? 0) + 1;
  const fail = (why: string) => bad.push(`day ${n.day} ${n.kind}: ${why} ${JSON.stringify(p)}`);
  switch (n.kind) {
    case 'competitor_release': {
      if (!(String(p.company) in { pixelforge: 1, bytebakery: 1, nimbus: 1, looplab: 1 })) break;
      // (events are checked at the end of the hour: the rival may have released something else the same day)
      if (!rivalOf(s, String(p.company)).games.some((g) => g.day === n.day && g.topicId === p.topic && g.score === p.score)) fail('not in the rival\'s catalog');
      break;
    }
    case 'rival_hit': case 'rival_flop': case 'rival_surprise': case 'rival_saga_tired': {
      const g = rivalOf(s, String(p.company)).games.find((x) => x.day === n.day && rivalTitle(x) === p.game);
      if (!g || g.score !== p.score) { fail('title/score differ from the catalog'); break; }
      if (n.kind === 'rival_hit' && g.score < 8.5) fail('a "hit" below 8.5');
      if (n.kind === 'rival_flop' && g.score >= 5) fail('a "flop" at 5+');
      break;
    }
    case 'award_won': {
      // (the simulator may reuse a name: any released game with it)
      const ids = s.projects.filter((x) => x.name === p.project && x.result).map((x) => x.id);
      if (!ids.length) fail('award for a game that is not out');
      else if (!(s.company.awards ?? []).some((a) => a.year === p.year && a.cat === p.cat && ids.includes(a.projectId))) fail('award not in the studio\'s record');
      break;
    }
    case 'super_landmark': case 'super_letdown': case 'super_solid': {
      if (!s.projects.some((x) => x.name === p.project && x.result?.averageScore === p.score)) fail('superproduction score differs');
      break;
    }
    case 'indie_hit': case 'indie_ok': case 'indie_flop': {
      const b = (s.company.label?.bets ?? []).find((x) => x.game === p.game && x.team === p.team);
      if (!b || b.score !== p.score || b.returned !== p.back) fail('indie result differs');
      break;
    }
    case 'revival': {
      if (!s.projects.some((x) => x.name === p.project && x.result && x.topicId === p.topic)) fail('revival of a game that does not exist');
      break;
    }
  }
}

describe('Empires Daily tells the truth (0.37.0)', () => {
  for (const [prefix, years, seed] of [['LE', 12, 4301], ['Y2', 6, 4302], ['SP', 8, 4303]] as const) {
    it(`${prefix}: every news item matches the game (${years} years)`, () => {
      const st = STRATEGIES.find((x) => x.name.startsWith(`${prefix} `))!;
      const bad: string[] = [];
      const seen: Record<string, number> = {};
      career(seed, st, 365 * years, (s, e) => check(s, e, bad, seen));
      expect(bad).toEqual([]);
      expect(Object.keys(seen).length).toBeGreaterThan(5);
    }, 300000);
  }
});
