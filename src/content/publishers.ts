/**
 * Fictional publishers (0.33.0, block 11, D-097). Names are original and
 * invented for EMPIRES; any resemblance to a real company is unintended.
 * Each one is a different bet: how much it pays up front, which share of the
 * game's sales it keeps for good, and how much interest its marketing brings.
 */
export interface PublisherDef {
  id: string;
  /** Advance as a share of what it expects to keep (its margin for the risk: < 1). */
  advance: number;
  /** Share of the game's sales (launch and long tail) it keeps. */
  share: number;
  /** Interest (hype) its marketing adds when the game is announced. */
  hype: number;
  /** Smallest game it funds. */
  minSize: 'small' | 'medium' | 'large';
  /** 0.38.0 (D-114): a delivery date (the plan's days + this grace); each week late raises its share. */
  dueGrace?: number;
  /** 0.38.0 (D-114): days after launch with no ports to other platforms (its marketing is built around the launch). */
  exclusiveDays?: number;
}

export const PUBLISHERS: readonly PublisherDef[] = [
  { id: 'pebble', advance: 0.8, share: 0.15, hype: 0.3, minSize: 'small' },
  { id: 'lumen', advance: 0.75, share: 0.3, hype: 0.9, minSize: 'small', dueGrace: 14 },
  { id: 'orbit', advance: 0.7, share: 0.45, hype: 1.6, minSize: 'medium', dueGrace: 14, exclusiveDays: 180 },
];

export function getPublisher(id: string): PublisherDef | undefined {
  return PUBLISHERS.find((p) => p.id === id);
}
