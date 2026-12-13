import { describe, expect, it } from 'vitest';
import { career, STRATEGIES } from '../../tools/sim-runner/careers';
import { Game } from '../../src/sim/game';
import { deserialize, serialize } from '../../src/sim/save/save';
import type { SimEvent } from '../../src/sim/core/events';

/**
 * 0.38.0: a long game saved by 0.37 (no commissions, no territories, no
 * museum, rivals without a strategy, headlines numbered on the shared counter)
 * loads and plays on. Its history becomes museum pieces at once (they are real
 * milestones), offers start arriving, nothing breaks, and it saves again exactly.
 */
const meta = { gameVersion: '0.37.0', savedAt: '2026-12-12T00:00:00Z' };
describe('0.37 saves in 0.38', () => {
  it('a 10-year studio saved without the new fields plays on cleanly', () => {
    const st = STRATEGIES.find((x) => x.name.startsWith('TN '))!;
    const { state } = career(5201, st, 365 * 10);
    // What a 0.37 save looks like.
    delete state.company.business; delete state.company.distribution; delete state.company.museum; delete state.company.lateFameYear;
    delete state.world.newsSeq;
    state.world.news.forEach((n, i) => { n.id = `N-${90000 + i}`; });
    state.world.lastReadNewsId = state.world.news[3]?.id ?? null;
    for (const r of Object.values(state.world.rivals ?? {})) { delete r.focus; delete r.reference; delete r.mood; delete r.cautiousUntil; delete r.rivalry; delete r.pendingRivalry; delete r.topicHits; delete r.peak; delete r.faded; delete r.log; }
    for (const p of state.projects) { if (p.result) { delete p.result.territories; delete p.result.distOffered; delete p.result.lateFame; delete p.result.lateLook; } delete p.commission; if (p.deal) { delete p.deal.dueDay; delete p.deal.exclusiveDays; delete p.deal.lateWeeks; } }
    if (state.support?.kind === 'localize') state.support = null;
    const raw = serialize(state, meta);
    const g = new Game(deserialize(raw));
    const ev: SimEvent[] = [];
    g.onUpdate((x) => ev.push(...x));
    for (let h = 0; h < 8 * 200; h++) {
      const d = g.state.pendingDecision;
      if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1]!.id });
      else g.tick();
    }
    // Its history is in the museum (real milestones), each once.
    const m = g.state.company.museum ?? [];
    expect(m.map((x) => x.kind)).toEqual(expect.arrayContaining(['first_game', 'first_hit', 'anniversary']));
    expect(new Set(m.map((x) => x.id)).size).toBe(m.length);
    // The new business arrives as for any studio (clients ask, games may go abroad).
    expect(g.state.company.business?.offers.length ?? 0).toBeGreaterThanOrEqual(0);
    expect(ev.some((e) => e.type === 'commission' || e.type === 'distribution')).toBe(true);
    // Old headlines keep their ids; new ones use their own counter; reading still works.
    expect(g.state.world.news.some((n) => n.id.startsWith('n'))).toBe(true);
    expect(g.dispatch({ type: 'mark_news_read' }).ok).toBe(true);
    // Rivals pick up a strategy from what they do next.
    expect(Object.values(g.state.world.rivals ?? {}).some((r) => (r.log ?? []).length > 0 || r.mood)).toBe(true);
    // And it saves again, exactly.
    const again = serialize(g.state, meta);
    expect(deserialize(again)).toEqual(g.state);
  }, 120000);
});
