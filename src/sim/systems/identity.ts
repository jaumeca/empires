import { TOPICS } from '../../content/topics';
import { techEffect } from './research';
import { SIM_CONFIG } from '../config';
import type { GameState, Project, TextRef } from '../model/state';
import { activeFeatures, hashUnit } from './features';

/**
 * Creative identity of a game (0.28.0, D-086). Two choices, revealed as the
 * studio grows (D-062), on top of topic, features and size — no table of
 * perfect combinations to memorise:
 * - **Audience:** everyone / families / demanding players. Changes how many
 *   people it reaches and what they value (families: simplicity, few bugs;
 *   demanding players: excellence — they reward it and punish mediocrity).
 * - **Direction:** accessible / deep / experimental. Work, ceiling and reach;
 *   experimental is a bet on variance that can become a cult hit.
 * A few pairs clash (a deep game for families), a few fit naturally (a deep
 * game for demanding players): explained in the results when they matter.
 */
export type Audience = 'all' | 'family' | 'core';
export type Direction = 'accessible' | 'deep' | 'experimental';
const K = () => SIM_CONFIG.identity;

/** At the start: work and ceiling of the direction (experimental: its own draw, seeded). */
export function startIdentity(s: GameState, p: Project, causeId: string): void {
  const d = p.direction;
  if (!d) return;
  const k = K().direction[d]!;
  p.requiredPoints = Math.round(p.requiredPoints * (1 + k.work));
  let ceiling = k.ceiling + (d === 'deep' ? techEffect(s, 'deepCeiling') : 0); // 0.30.0: a narrative system
  if (d === 'experimental') ceiling += K().experimentalSpread[0] + hashUnit(s.seed, p.id, 'experimental') * (K().experimentalSpread[1] - K().experimentalSpread[0]);
  if (ceiling) p.ceilingMods.push({ amount: Math.round(ceiling * 100) / 100, causeId });
  if (k.bugs !== 1) p.bugRateMods.push({ factor: k.bugs, causeId }); // D-231
}

/** Players reached (launch weeks): audience × direction. */
export function identityReach(p: Project): number {
  return (K().audience[p.audience ?? 'all']?.reach ?? 1) * (p.direction ? K().direction[p.direction]!.reach : 1) * (p.listened === true ? K().listenReach : p.listened === false ? K().visionReach : 1);
}

/** D-231: what this audience finds a fair price (× the expected price): families want it cheaper, demanding players pay more. */
export function identityPrice(p: Project): number {
  return K().audience[p.audience ?? 'all']?.price ?? 1;
}

/** D-231: how long its players keep buying after the launch weeks (demanding players and deep games stay longer). */
export function identityTail(p: Project): number {
  return (K().audience[p.audience ?? 'all']?.tail ?? 1) * (p.direction ? K().direction[p.direction]!.tail : 1);
}

/** At release: what this audience makes of the game, and how the choices fit together. Signed, with an explanation. */
export function identityVerdict(p: Project, base: number, bugs: number, s?: GameState): { amount: number; key: string | null } {
  const a = p.audience ?? 'all';
  let amount = 0;
  let key: string | null = null;
  const note = (v: number, k: string) => { if (Math.abs(v) > Math.abs(amount)) key = k; amount += v; };
  if (a === 'family') {
    const complex = activeFeatures(p).filter((f) => f.complexity > K().familyComplexity).length;
    // 0.30.0 (D-091): accessibility tools make complexity easier to take for families.
    if (complex) note(-K().familyComplexPenalty * complex * (1 - Math.min(0.8, s ? techEffect(s, 'familyComplexity') : 0)), 'factor.family_complex');
    if (bugs >= K().familyBugs) note(-K().familyBugPenalty, 'factor.family_bugs');
  }
  if (a === 'core') {
    if (base >= K().coreExcellent) note(K().coreBonus, 'factor.core_love');
    else if (base < K().coreMediocre) note(-K().corePenalty, 'factor.core_meh');
  }
  // D-140: some worlds suit an audience better than others (a cosy island for families, a frozen survival for the core).
  if (a !== 'all') {
    const like = TOPICS.find((x) => x.id === p.topicId)?.audience?.[a] ?? 0;
    if (like) note(like * K().topicAudience, like > 0 ? 'factor.audience_topic_good' : 'factor.audience_topic_bad');
  }
  const pair = `${a}+${p.direction ?? 'none'}`;
  const fit = K().pairs[pair];
  if (fit) note(fit, fit > 0 ? `factor.pair_good.${pair}` : `factor.pair_bad.${pair}`);
  return { amount: Math.round(amount * 100) / 100, key };
}

/** An experimental game that turned out great finds its own public: a longer life (tail). */
export function cultTail(p: Project): number {
  return p.direction === 'experimental' && (p.result?.averageScore ?? 0) >= K().cultAt ? K().cultTail : 1;
}

/** The project's identity in words (catalogue, results). */
export function identityText(p: Project): TextRef | null {
  if (!p.audience && !p.direction) return null;
  return { key: 'identity.line', params: { audience: p.audience ?? 'all', direction: p.direction ?? 'none' } };
}
