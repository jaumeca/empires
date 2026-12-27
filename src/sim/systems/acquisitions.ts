import type { EventSink } from '../core/events';
import type { GameState, RivalState } from '../model/state';
import { SIM_CONFIG } from '../config';
import { book } from './finance';
import { leavesReserve } from './funds';
import { industryMaturity, rivalOf, rivalTitle, RIVAL_STYLE } from './industry';
import { remember } from './story';
import { addNews, COMPETITORS } from './world';

/**
 * D-218 (R-021): buying a rival studio. The late game had money with nowhere worth putting it:
 * a big, optional purchase with a story and a real bet.
 * - **Price:** the studio's worth — its kind (the big studio costs most, the small one least), its prestige
 *   (squared: a studio on a roll is dear), the industry's growth, and its moment (losing its shine, or stalling,
 *   makes it cheaper; growing, dearer).
 * - **Who sells:** from the fifth year, only to a studio more famous than itself (reputation ≥ prestige × 10),
 *   and only with money to spare (the usual reserve stays).
 * - **What it gives:** it keeps making its own games (the same world draws: nothing else changes), and each
 *   release pays the owner a share of what it paid that grows with the game's score — a flop pays nearly nothing.
 *   Running it costs a yearly share of what was paid. It no longer picks a fight in the owner's best genre.
 * - **The bet:** an average studio pays back in about ten to fifteen years; one on a roll, sooner; one that
 *   keeps failing loses money. It can be sold again for part of its worth then (never all of it).
 * Ownership is a field on the rival (optional: older saves need nothing).
 */
const K = () => SIM_CONFIG.acquire;

export type AcquireBlock = 'acquire_too_soon' | 'acquire_owned' | 'acquire_fame' | 'acquire_money' | 'acquire_unknown';
export type SellBlock = 'acquire_not_owned' | 'acquire_hold';

/** What the studio is worth today (rounded to thousands). */
export function rivalValue(s: GameState, id: string): number {
  const r = s.world.rivals?.[id];
  const style = RIVAL_STYLE[id] ?? 'safe';
  const base = K().base[style] ?? K().base.safe!;
  const prestige = r?.prestige ?? 6.5;
  let v = base * Math.pow(prestige / 6.5, K().prestigeExp) * (1 + K().growth * industryMaturity(s.day));
  if (r?.faded) v *= K().faded;
  else if (r?.mood === 'growing') v *= K().growing;
  else if (r?.mood === 'stalling') v *= K().stalling;
  return Math.round(v / 1000) * 1000;
}

/** The fame a studio needs before this one agrees to sell. */
export const fameNeeded = (s: GameState, id: string): number => Math.min(95, Math.round((s.world.rivals?.[id]?.prestige ?? 6.5) * K().fameFactor));

/** Whether buying is part of the game yet (the button shows from then on; before, nothing). */
export const acquireOpen = (s: GameState): boolean => s.day >= K().minDay;

export function acquireBlock(s: GameState, id: string): AcquireBlock | null {
  if (!COMPETITORS.some((c) => c.id === id)) return 'acquire_unknown';
  if (!acquireOpen(s)) return 'acquire_too_soon';
  if (s.world.rivals?.[id]?.owned) return 'acquire_owned';
  if (s.company.reputation < fameNeeded(s, id)) return 'acquire_fame';
  const price = rivalValue(s, id);
  if (s.company.money < price || !leavesReserve(s, price)) return 'acquire_money';
  return null;
}

export function acquireRival(s: GameState, id: string, emit: EventSink): AcquireBlock | null {
  const block = acquireBlock(s, id);
  if (block) return block;
  const price = rivalValue(s, id);
  const r = rivalOf(s, id);
  book(s, 'acquisitions', -price);
  r.owned = { day: s.day, price, earned: 0, upkeep: 0 };
  delete r.rivalry; delete r.pendingRivalry;
  addNews(s, 'rival_acquired', { company: id, studio: s.company.name, price }, 'major', emit);
  remember(s, `acquired:${id}:${s.day}`, 'legacy', { key: 'memory.acquired', params: { company: id, price } }, { tone: 1, id: `M-acq-${id}-${s.day}` }, emit);
  emit({ type: 'rival_acquired', companyId: id, price, severity: 'important' });
  return null;
}

/** What selling it would bring now. */
export const saleValue = (s: GameState, id: string): number => Math.round(rivalValue(s, id) * K().sellShare / 1000) * 1000;

export function sellBlock(s: GameState, id: string): SellBlock | null {
  const o = s.world.rivals?.[id]?.owned;
  if (!o) return 'acquire_not_owned';
  if (s.day - o.day < K().minHoldDays) return 'acquire_hold';
  return null;
}

export function sellRival(s: GameState, id: string, emit: EventSink): SellBlock | null {
  const block = sellBlock(s, id);
  if (block) return block;
  const r = s.world.rivals![id]!;
  const value = saleValue(s, id);
  book(s, 'acquisitions', value);
  // What it meant, kept for the history: bought, earned, paid to run, sold.
  (r.formerlyOwned ??= []).push({ ...r.owned!, sold: s.day, value });
  delete r.owned;
  addNews(s, 'rival_sold', { company: id, studio: s.company.name, price: value }, 'minor', emit);
  return null;
}

/** What one release pays the owner, from the price paid (0 at or below the score floor). */
export function releasePay(value: number, score: number): number {
  const x = Math.max(0, (score - K().yieldScore) / K().yieldSpan);
  return Math.round(value * K().yieldPerGame * Math.pow(x, K().yieldExp) / 100) * 100;
}

/** A studio the player owns released a game (after `rivalRelease` kept it in its catalogue). */
export function subsidiaryRelease(s: GameState, id: string, emit: EventSink): void {
  const r = s.world.rivals?.[id];
  const game = r?.games.at(-1);
  if (!r?.owned || !game) return;
  // A share of what was paid (not of today's worth: else buying early, cheap, and riding the industry's growth paid twice).
  const pay = releasePay(r.owned.price, game.score);
  if (pay > 0) book(s, 'acquisitions', pay);
  r.owned.earned += pay;
  addNews(s, 'sub_release', { company: id, game: rivalTitle(game), topic: game.topicId, score: game.score, pay }, game.score >= 8.5 ? 'major' : 'minor', emit);
}

/** Every week: running the studios the player owns. */
export function subsidiariesWeek(s: GameState): void {
  for (const r of Object.values(s.world.rivals ?? {})) {
    if (!r.owned) continue;
    const cost = Math.round(r.owned.price * K().upkeepYear / 52);
    book(s, 'acquisitions', -cost);
    r.owned.upkeep += cost;
  }
}

/** The studios the player owns now. */
export const ownedRivals = (s: GameState): [string, RivalState][] => Object.entries(s.world.rivals ?? {}).filter(([, r]) => !!r.owned);
