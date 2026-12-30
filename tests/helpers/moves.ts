import type { GameState, Project } from '../../src/sim/model/state';
import { SIM_CONFIG } from '../../src/sim/config';
import { NEXT_SIZE, WELCOME_KITS, type OfficeSize } from '../../src/content/officeSizes';
import { getKit } from '../../src/content/zoneKits';

/**
 * For tests about something else (desks, catalogue, routes…) that only need the next
 * building: meets D-141's progression requirements legitimately — the expansion
 * milestone, enough own games out (stand-in released games) and no recent move.
 * Money is left exactly as the test sets it.
 */
/** D-228: the pieces a building comes furnished with (they are added after the studio's own). */
export function welcomePieces(size: OfficeSize): number {
  return WELCOME_KITS[size].reduce((n, k) => n + (getKit(k)?.parts.length ?? 0), 0);
}

export function readyToMove(s: GameState): void {
  if (!(s.progress?.seen ?? []).includes('expansion')) s.progress = { seen: [...(s.progress?.seen ?? []), 'expansion'], days: { ...(s.progress?.days ?? {}) } };
  const next = NEXT_SIZE[(s.office.size ?? 'room') as OfficeSize];
  const need = next ? SIM_CONFIG.moves.minGames[next] ?? 0 : 0;
  let have = s.projects.filter((p) => p.result && !p.commission).length;
  while (have < need) {
    s.projects.push({ id: `P-mv${have}`, name: `MV${have}`, topicId: 'kart', size: 'small', phase: 'released', focus: 0.5, features: [], bugs: { hidden: 0, known: 0, fixed: 0 }, result: { releasedDay: 1, price: 9.99, reviews: [], averageScore: 6, weeklySales: [100], totalUnits: 100, revenue: 1000, explanation: [], salesEnded: true } } as unknown as Project);
    have++;
  }
  delete s.office.lastMoveDay;
}
