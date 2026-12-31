import { describe, expect, it } from 'vitest';
import { autoplayCareer } from '../../src/sim/autoplay';
import { HISTORY } from '../../src/sim/systems/history';
import { deserialize, serialize } from '../../src/sim/save/save';
import { Game } from '../../src/sim/game';
import { getItemDef } from '../../src/content/officeItems';

const policy = (i: number) => ({ bigIdea: (i % 2 ? 'approve' : 'keep') as 'approve' | 'keep', pace: (i % 3 ? 'normal' : 'crunch') as 'normal' | 'crunch', atDeadline: 'extend7' as const });

describe('long games: history and saves', () => {
  const { game } = autoplayCareer(11, 30, (i, s) => {
    // Some player tweaks so there is routine history to archive.
    void s;
    return policy(i);
  });
  const s = game.state;

  it('keeps every explanation and its causes resolvable after compaction', () => {
    const ids = new Set(s.ledger.map((e) => e.id));
    for (const p of s.projects) {
      for (const id of p.result!.explanation) {
        expect(ids.has(id)).toBe(true);
        for (const c of s.ledger.find((e) => e.id === id)!.causes) expect(ids.has(c)).toBe(true);
      }
    }
  });
  it('keeps the last projects complete and marks older ones as compacted', () => {
    const released = s.projects.filter((p) => p.result);
    expect(released.slice(-HISTORY.HOT_PROJECTS).every((p) => !p.historyCompacted)).toBe(true);
    expect(released.slice(0, -HISTORY.HOT_PROJECTS).every((p) => p.historyCompacted)).toBe(true);
  });
  it('keeps product records (reviews, sales) for every project', () => {
    for (const p of s.projects) expect(p.result!.reviews.length).toBe(4);
  });
  it('save size stays small and a long game round-trips exactly', () => {
    const text = serialize(s, { gameVersion: 't', savedAt: 't' });
    // 0.24.0/0.25.0: the industry and the studio's own story (rivals: at most 5 games each; awards, anniversaries,
    // legacy milestones and identity: a few per year at most) are bounded, not per product: their own budget.
    const bounded = (m: { kind: string; fact?: string; text: { key: string } }) => m.kind === 'award' || m.kind === 'community' || m.kind === 'anniversary' || m.kind === 'legacy' || /^(legacy|identity):/.test(m.fact ?? '') || m.text.key.startsWith('ledger.event.expo.'); // the Expo: once a year
    const industry = JSON.stringify(s.world.rivals ?? {}).length + JSON.stringify(s.story.memories.filter(bounded)).length + JSON.stringify(s.ledger.filter((l) => l.text.key.startsWith('ledger.event.expo.') || l.kind === 'community')).length; // 0.33.0: the community speaks at most every 120 days (D-096)
    // 0.38.0 (D-115): rivals keep their strategy and last 6 changes (bounded, ~0.7 KB): budget 9 KB.
    // G6 (D-236): measured again on seeds 11/12/13 of this career — 8.68/8.59/9.00 KB before the activities, 9.39/8.72/9.72 KB
    // with them: slightly better games win a few more awards and community notes (bounded per year, not per product). Budget 10 KB.
    expect(industry).toBeLessThan(10240); // measured 4.1 KB (0.25.0) → 6.15 KB (0.27.0: + the yearly Expo, ~0.35 KB a year) in this 30-game career; memories are capped globally too
    // 0.42.0 (M3): the computer models already announced — bounded by the catalogue, not per product.
    // M5: the weekly bill, the bank's memory and the last weeks of income — bounded too.
    const fixed = JSON.stringify(s.company.pcSeen ?? []).length + JSON.stringify(s.company.accrued ?? {}).length + JSON.stringify(s.company.incomeWeeks ?? []).length + JSON.stringify(s.company.credit ?? {}).length + 40
      + JSON.stringify(s.office.items.filter((i) => getItemDef(i.defId).layer === 'wall')).length; // AJ4 (D-216): the pictures on the walls (2 items, ~130 B for the whole game, not per product)
    expect((text.length - industry - fixed) / s.projects.length).toBeLessThan(6000); // ~5 KB per product (more decisions per game since F3.4/D-058). M6: 5120 → 5200 — the slower climb changed this career's path
    // (5126 → 5148 B; the difference is which story events happened, not a new per-product field: checked key by key).
    // B5 (D-208): 5200 → 5250 — the yearly agenda changed this career's path (5210 B: a press preview happened; same keys, checked).
    // G2 (D-233): 5250 → 5400 — a new per-product field, the sales chart: at most 16 weeks of whole euros (5315 B measured, +~105 B).
    // G4 (D-235): 5400 → 5700 — one more question per game (a trade-off): its decision in the ledger, its answer and the pair asked
    // (5595 B measured, +~280 B: the ledger line ~180 B, the rest a few ids; what only mattered while it was made is dropped when compacted).
    // G6 (D-236): 5700 → 6000 — 1 to 3 activities per game: each one's line in the ledger and its quality and bug
    //   modifiers (5595 → 5863 B measured; the activity fields themselves are dropped when a game's history is compacted).
    expect(deserialize(text)).toEqual(s);
  });
  it('a long game is still deterministic (compaction included)', () => {
    const again = autoplayCareer(11, 30, policy).game.state;
    expect(JSON.stringify(again)).toBe(JSON.stringify(s));
  });
  it('the in-memory command log is capped', () => {
    const g = new Game(s);
    g.commandLogLimit = 10;
    for (let i = 0; i < 25; i++) g.dispatch({ type: 'adjust_project', pace: 'normal' });
    expect(g.commandLog.length).toBeLessThanOrEqual(10);
  });
});
