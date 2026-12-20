import { SIM_CONFIG } from '../config';
import type { Empirian } from '../model/state';

/** M7: one line in someone's own history (text keys only; the last few are kept). */
export function hrLog(e: Empirian, day: number, key: string, params?: Record<string, string | number>): void {
  const log = [...(e.log ?? []), params ? { day, key, params } : { day, key }];
  e.log = log.slice(-SIM_CONFIG.hr.logMax);
}
