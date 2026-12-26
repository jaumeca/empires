import type { GameState, Project } from '../sim/model/state';
import { editionBlock, editionCost, patchBlock, supportDays, supportGain, updateBlock, type CareKind } from '../sim/systems/products';
import { availablePlatforms, platformsOpen, portBlock, portCost, portShareFor } from '../sim/systems/platforms';
import { platformName, t } from '../i18n/i18n';

/** B4 (D-207): the tabs of the care window. Re-releases of classics are kept apart from patches, DLC and ports. */
export type CareTab = 'patch' | 'update' | 'port' | 'reissue';
export interface CareOption { kind: CareKind; p: Project; platformId?: string; gain: number; fame: string | null; cost: number; days: number; what?: string }

const free = (err: string | null) => !err || err === 'busy' || err === 'not_enough_money';

/** One job for one game: what it brings (money, fame), what it costs and how long it takes. */
export function careOption(s: GameState, kind: CareKind, p: Project, platformId?: string): CareOption {
  const g = supportGain(s, p, kind, platformId);
  const plat = platformId ? availablePlatforms(s).find((d) => d.id === platformId) : undefined;
  const cost = kind === 'port' && plat ? portCost(s, p, plat) : kind === 'remaster' || kind === 'definitive' || kind === 'collection' ? editionCost(kind) : 0;
  const what = kind === 'patch' ? t('care.bugs', { n: p.bugs.hidden + p.bugs.known }) : kind === 'port' && platformId ? platformName(platformId) : kind === 'update' ? undefined : t(`care.edition.${kind}`);
  return { kind, p, platformId, gain: g.money, fame: g.fame, cost, days: supportDays(s, p, kind, platformId), what };
}

/** What can be done for each released game now (busy or short of money still listed: the button says why). */
export function careOptions(s: GameState): Record<CareTab, CareOption[]> {
  const out: Record<CareTab, CareOption[]> = { patch: [], update: [], port: [], reissue: [] };
  for (const p of s.projects) {
    if (!p.result) continue;
    if (free(patchBlock(s, p))) out.patch.push(careOption(s, 'patch', p));
    if (free(updateBlock(s, p))) out.update.push(careOption(s, 'update', p));
    if (platformsOpen(s)) {
      const ports = availablePlatforms(s)
        .filter((d) => free(portBlock(s, p, d.id)) && portShareFor(s, p, d) >= 0.08)
        .sort((a, b) => portShareFor(s, p, b) - portShareFor(s, p, a)).slice(0, 2);
      for (const d of ports) out.port.push(careOption(s, 'port', p, d.id));
    }
    for (const k of ['remaster', 'definitive', 'collection'] as const) if (free(editionBlock(s, p, k))) out.reissue.push(careOption(s, k, p));
  }
  for (const k of Object.keys(out) as CareTab[]) out[k].sort((a, b) => b.gain - a.gain);
  return out;
}
