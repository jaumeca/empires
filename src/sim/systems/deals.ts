import { SIM_CONFIG } from '../config';
import type { GameState, Project, ProjectSize } from '../model/state';
import { getPublisher, PUBLISHERS, type PublisherDef } from '../../content/publishers';
import { unlocked } from './progress';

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
const SIZE_ORDER: Record<ProjectSize, number> = { small: 0, medium: 1, large: 2 };

export function dealsOpen(s: GameState): boolean {
  return unlocked(s, 'studio');
}

export function publisherFits(pub: PublisherDef, size: ProjectSize): boolean {
  return SIZE_ORDER[size] >= SIZE_ORDER[pub.minSize];
}

/** What a publisher offers for a game of this size now. */
export function dealOffer(s: GameState, publisherId: string, size: ProjectSize): { advance: number; share: number; hype: number } | null {
  const pub = getPublisher(publisherId);
  if (!pub || !publisherFits(pub, size)) return null;
  const rep = Math.max(0, Math.min(100, s.company.reputation));
  const advance = Math.round((K().baseAdvance[size] ?? 0) * pub.advance * (K().repFloor + (1 - K().repFloor) * 2 * (rep / 100)) / 100) * 100;
  return { advance, share: pub.share, hype: pub.hype };
}

export function offersFor(s: GameState, size: ProjectSize) {
  return PUBLISHERS.filter((p) => publisherFits(p, size)).map((p) => ({ id: p.id, ...dealOffer(s, p.id, size)! }));
}

/** The publisher's part of a week's revenue (0 without a deal). */
export function publisherCut(p: Project, revenue: number): number {
  return p.deal ? Math.round(revenue * p.deal.share * 100) / 100 : 0;
}
