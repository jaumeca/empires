import { SIM_CONFIG } from '../config';
import type { GameState, Project, ProjectSize } from '../model/state';
import { getPublisher, PUBLISHERS, type PublisherDef } from '../../content/publishers';
import { unlocked } from './progress';
import { record } from '../core/ledger';

/**
 * Commercial deals (0.33.0, block 11, D-097). When a game starts, a publisher
 * can pay an advance (money now, never returned) and put its marketing behind
 * it (interest), in exchange for a share of all of that game's sales — the
 * launch weeks and the long tail; later editions and remasters are the
 * studio's alone. A real trade-off, measured with the career simulator:
 * - Good when money is short (a bigger team, a bigger game sooner) or the game
 *   is a risk (the advance stays even if it flops).
 * - Expensive when the game is a hit (the share has no ceiling).
 * The advance grows with the game's size and the studio's reputation.
 */
const K = () => SIM_CONFIG.deals;
const SIZE_ORDER: Record<ProjectSize, number> = { mini: -1, small: 0, medium: 1, large: 2 };

/**
 * D-226: the game no longer offers a publisher when a game starts (the owner: «editoriales no tiene sentido»;
 * in the career simulator every strategy with one lost money, and loans already cover a short purse). The
 * mechanism stays for the deals already signed in older saves — their share, delivery date and exclusivity run
 * to the end — and for the simulator; the plan's screen simply has no publisher step.
 */
export function dealsOpen(s: GameState): boolean {
  return unlocked(s, 'studio');
}

export function publisherFits(pub: PublisherDef, size: ProjectSize): boolean {
  return SIZE_ORDER[size] >= SIZE_ORDER[pub.minSize];
}

/**
 * What the publisher expects the game to make: the studio's recent games of
 * this size (what they sold, before any publisher's part), or — with none yet —
 * a cautious figure for the size, a little higher with reputation.
 */
export function expectedRevenue(s: GameState, size: ProjectSize): number {
  const recent = s.projects.filter((p) => p.size === size && p.result).slice(-K().recentGames);
  if (recent.length) return recent.reduce((a, p) => a + p.result!.revenue + (p.result!.publisherTake ?? 0), 0) / recent.length;
  const rep = Math.max(0, Math.min(100, s.company.reputation));
  return (K().unknownRevenue[size] ?? 0) * (K().repFloor + (1 - K().repFloor) * 2 * (rep / 100));
}

/**
 * What a publisher offers for a game of this size now: an advance on its own
 * future share, at a discount (`advance` < 1: the publisher's margin for the
 * risk it takes). Measured: a deal costs a rich studio money on average, but
 * gives certain money now, promotion, and protection against a flop.
 */
export function dealOffer(s: GameState, publisherId: string, size: ProjectSize): { advance: number; share: number; hype: number; declined: boolean } | null {
  const pub = getPublisher(publisherId);
  if (!pub || !publisherFits(pub, size)) return null;
  const advance = Math.round((expectedRevenue(s, size) * pub.share * pub.advance) / 100) * 100;
  // 0.35.0: after flops the expected sales can be tiny; the publisher then says no instead of offering ~0 €.
  const declined = advance < (K().minAdvance[size] ?? 0);
  return { advance, share: pub.share, hype: pub.hype, declined };
}

export function offersFor(s: GameState, size: ProjectSize) {
  return PUBLISHERS.filter((p) => publisherFits(p, size)).map((p) => ({ id: p.id, ...dealOffer(s, p.id, size)! }));
}

/**
 * 0.38.0 (D-114): delivered late — the publisher's share rises a little for
 * each week past its delivery date (capped). Called at release.
 */
export function dealAtRelease(s: GameState, p: Project): void {
  const d = p.deal;
  if (!d?.dueDay || s.day <= d.dueDay || p.commission) return;
  const weeks = Math.ceil((s.day - d.dueDay) / 7);
  const extra = Math.min(K().lateMaxShare, weeks * K().latePerWeek);
  d.lateWeeks = weeks;
  d.share = Math.round((d.share + extra) * 100) / 100;
  record(s, { kind: 'deal', text: { key: 'ledger.deal.late', params: { publisher: d.publisherId, project: p.name, weeks, share: Math.round(d.share * 100) } }, causes: [], tone: -1, projectId: p.id });
}

/** 0.38.0 (D-114): the publisher's window with no ports after launch (null = free). */
export function dealExclusive(s: GameState, p: Project): boolean {
  return !!p.deal?.exclusiveDays && !!p.result && s.day < p.result.releasedDay + p.deal.exclusiveDays;
}

/** The publisher's part of a week's revenue (0 without a deal). */
export function publisherCut(p: Project, revenue: number): number {
  return p.deal ? Math.round(revenue * p.deal.share * 100) / 100 : 0;
}
