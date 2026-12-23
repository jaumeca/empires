/**
 * 0.45.0 (D3): the project panel's first row — on time?, how good?, how many bugs? — each with a
 * state (ok / warn / bad, shown with a symbol, never colour alone) and what the person leading
 * the game would say about it. Pure: tested in Node.
 */
export type IndState = 'ok' | 'warn' | 'bad';
export type Say = 'late' | 'bugs' | 'tired' | 'weak' | 'tight' | 'ready' | 'good' | 'steady';

export interface SummaryIn {
  day: number;
  deadline: number;
  openEnded: boolean;
  polish: boolean;
  /** Days of production still needed at the current speed. */
  needDays: number;
  quality: [number, number];
  knownBugs: number;
  energy: number;
}

export interface Summary { date: IndState; quality: IndState; bugs: IndState; say: Say; mood: 'happy' | 'worried' | 'calm' }

export function projectSummary(i: SummaryIn): Summary {
  const left = i.deadline - i.day;
  const date: IndState = i.openEnded || left < 0 ? 'bad' : i.polish || i.needDays <= left ? 'ok' : i.needDays <= left * 1.25 + 2 ? 'warn' : 'bad';
  const mid = (i.quality[0] + i.quality[1]) / 2;
  const quality: IndState = mid >= 6.5 ? 'ok' : mid >= 5 ? 'warn' : 'bad';
  const bugs: IndState = i.knownBugs <= 5 ? 'ok' : i.knownBugs <= 15 ? 'warn' : 'bad';
  const say: Say = date === 'bad' ? 'late'
    : bugs === 'bad' ? 'bugs'
    : i.energy < 30 ? 'tired'
    : quality === 'bad' ? 'weak'
    : date === 'warn' ? 'tight'
    : i.polish && bugs === 'ok' ? 'ready'
    : quality === 'ok' && bugs === 'ok' ? 'good'
    : 'steady';
  const mood = say === 'good' || say === 'ready' ? 'happy' : say === 'steady' ? 'calm' : 'worried';
  return { date, quality, bugs, say, mood };
}

/** Interest in words (hype is a small number: 0 to about 8). */
export function hypeWord(hype: number): 'none' | 'some' | 'keen' | 'buzz' {
  return hype < 0.5 ? 'none' : hype < 2 ? 'some' : hype < 4 ? 'keen' : 'buzz';
}

/** Up, down or flat since the panel was last seen on an earlier day. */
export function hypeTrend(seen: { day: number; hype: number; prev: number } | undefined, now: number): 'up' | 'down' | 'flat' {
  if (!seen) return 'flat';
  const before = seen.prev;
  const d = now - before;
  return Math.abs(d) < 0.05 ? 'flat' : d > 0 ? 'up' : 'down';
}
