import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { autoplayCareer } from '../../src/sim/autoplay';
import { ASPECTS, CRITICS, aspectProfile, balanceTilts, criticTilts, reviewFocus, writeReviews, type Aspect } from '../../src/sim/systems/reviews';
import { OUTLETS } from '../../src/sim/systems/market';
import type { GameState, Project, Review } from '../../src/sim/model/state';
import { es } from '../../src/i18n/es';
import { en } from '../../src/i18n/en';

/** D-139: reviews with personality — different aspects, different voices, never a copy of the last game, always agreeing with the score. */
const career = (seed: number) => autoplayCareer(seed, 14, (i) => ({
  topicId: ['kart', 'pirates', 'cooking', 'space-farm', 'robots', 'cat-puzzle'][i % 6],
  testFocus: [0.1, 0.5, 0.9][i % 3], focus: [0.2, 0.5, 0.8][i % 3], days: [28, 42, 56][i % 3], budget: [0, 1500, 3000][i % 3],
})).game.state;
const games = (s: GameState) => s.projects.filter((p) => p.result).sort((a, b) => a.result!.releasedDay - b.result!.releasedDay);
const text = (r: Review) => [r.quote.key, ...(r.lines ?? [])].join('|');

function studio(): GameState {
  const g = new Game(createNewGame(4));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  return g.state;
}
const proj = (extra: Partial<Project> = {}): Project => ({ id: 'P-t', name: 'T', topicId: 'kart', size: 'small', focus: 0.5, pace: 'normal', phase: 'polish', startDay: 0, deadlineDay: 42, originalDeadlineDay: 42, budget: 0, spent: 0, price: 10, requiredPoints: 100, workDone: { design: 50, tech: 50 }, polishDone: 0, bugs: { hidden: 0, known: 0, fixed: 0 }, features: [], decisionsTaken: [], ...extra } as unknown as Project);

describe('review variety', () => {
  const states = [career(41), career(42)];

  it('no critic repeats itself from one game to the next', () => {
    for (const s of states) {
      const g = games(s);
      for (let i = 1; i < g.length; i++) {
        for (const o of OUTLETS) {
          const a = g[i - 1]!.result!.reviews.find((r) => r.outlet === o)!;
          const b = g[i]!.result!.reviews.find((r) => r.outlet === o)!;
          const shared = [b.quote.key, ...(b.lines ?? [])].filter((k) => [a.quote.key, ...(a.lines ?? [])].includes(k) && k.startsWith('rv.'));
          expect(shared, `${o} in ${g[i]!.name}`).toEqual([]);
        }
      }
    }
  });

  it('within a game, four different texts, each critic on its own aspect or tone', () => {
    for (const s of states) for (const p of games(s)) {
      const rs = p.result!.reviews;
      expect(new Set(rs.map(text)).size).toBe(rs.length);
      const foci = rs.map((r) => reviewFocus(r)).filter(Boolean).map((f) => `${f!.aspect}:${f!.tone}`);
      expect(new Set(foci).size).toBe(foci.length);
    }
  });

  it('what a critic says agrees with its score', () => {
    let checked = 0;
    for (const s of states) for (const p of games(s)) for (const r of p.result!.reviews) {
      const f = reviewFocus(r)!;
      expect(f).toBeTruthy();
      if (r.score >= 7) { expect(f.tone, `${r.outlet} ${r.score}`).toBe(1); checked++; }
      if (r.score < 5.5) { expect(f.tone, `${r.outlet} ${r.score}`).toBe(-1); checked++; }
      // The opener's band matches the score (contextual quotes keep their own key).
      const m = /^rv\.o\.[a-z]+\.(\d)\./.exec(r.quote.key);
      if (m) expect(Number(m[1])).toBe(r.score >= 8.5 ? 5 : r.score >= 7 ? 4 : r.score >= 5.5 ? 3 : r.score >= 4 ? 2 : 1);
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('plenty of variety over a career, and the critics talk about different things', () => {
    const s = states[0]!;
    const all = games(s).flatMap((p) => p.result!.reviews);
    expect(new Set(all.map(text)).size / all.length).toBeGreaterThan(0.85);
    const aspectsSeen = new Set(all.map((r) => reviewFocus(r)!.aspect));
    expect(aspectsSeen.size).toBeGreaterThanOrEqual(5);
    // Each outlet has a favourite subject, different from the others'.
    const fav = OUTLETS.map((o) => {
      const n: Record<string, number> = {};
      for (const r of all.filter((x) => x.outlet === o)) { const a = reviewFocus(r)!.aspect; n[a] = (n[a] ?? 0) + 1; }
      return Object.entries(n).sort((a, b) => b[1] - a[1])[0]![0];
    });
    expect(new Set(fav).size).toBeGreaterThanOrEqual(3);
  });

  it('two critics with the same score focus on different aspects', () => {
    const s = studio();
    const p = proj({ soundtrack: true, features: ['story'], focus: 0.3 } as Partial<Project>);
    const rs: Review[] = OUTLETS.map((outlet) => ({ outlet, score: 7.5, quote: { key: 'x' } }));
    writeReviews(s, p, rs, aspectProfile(s, p, 0));
    expect(new Set(rs.map((r) => reviewFocus(r)!.aspect)).size).toBeGreaterThanOrEqual(3);
  });

  it('the aspects come from what was made', () => {
    const s = studio();
    const a = (x: Partial<Project>, bugs = 0) => aspectProfile(s, proj(x), bugs);
    expect(a({ soundtrack: true } as Partial<Project>).sound).toBeGreaterThan(a({}).sound);
    expect(a({ features: ['story'] }).story).toBeGreaterThan(a({}).story);
    expect(a({}, 20).gameplay).toBeLessThan(a({}).gameplay);
    expect(a({ focus: 0.9 }).graphics).toBeGreaterThan(a({ focus: 0.1 }).graphics);
    expect(a({ workDone: { design: 25, tech: 25 } } as Partial<Project>).content).toBeLessThan(a({}).content);
    expect(a({ direction: 'experimental' } as Partial<Project>).innovation).toBeGreaterThan(a({}).innovation);
    // What the genre's players care about weighs more (kart: gameplay and sound).
    expect(Math.abs(a({ topicId: 'kart', soundtrack: true } as Partial<Project>).sound)).toBeGreaterThan(Math.abs(a({ topicId: 'cooking', soundtrack: true } as Partial<Project>).sound));
  });

  it("the critics disagree, but the game's average never changes", () => {
    for (let i = 0; i < 300; i++) {
      const plain = OUTLETS.map((_, j) => 10 + ((i * 37 + j * 53) % 91));
      const aspects = Object.fromEntries(ASPECTS.map((x, j) => [x, (((i + j * 7) % 9) - 4) / 2])) as Record<Aspect, number>;
      const out = balanceTilts(plain, criticTilts(OUTLETS, aspects));
      expect(out.reduce((a, b) => a + b, 0)).toBe(plain.reduce((a, b) => a + b, 0));
      expect(out.every((v) => v >= 10 && v <= 100)).toBe(true);
    }
  });

  it('deterministic, and every text exists in both languages', () => {
    const again = career(41);
    expect(games(again).map((p) => p.result!.reviews.map(text))).toEqual(games(states[0]!).map((p) => p.result!.reviews.map(text)));
    const styles = [...new Set(Object.values(CRITICS).map((c) => c.style))];
    const keys = [
      ...styles.flatMap((st) => [1, 2, 3, 4, 5].flatMap((b) => [0, 1, 2].map((n) => `rv.o.${st}.${b}.${n}`))),
      ...ASPECTS.flatMap((x) => ['p', 'n'].flatMap((tn) => [0, 1, 2].map((n) => `rv.a.${x}.${tn}.${n}`))),
      ...ASPECTS.flatMap((x) => ['p', 'n'].flatMap((tn) => [0, 1].map((n) => `rv.b.${x}.${tn}.${n}`))),
    ];
    expect(keys.filter((k) => !(k in es) || !(k in en))).toEqual([]);
  });
});
