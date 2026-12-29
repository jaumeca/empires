import { getItemDef } from '../../src/content/officeItems';
import { computerOpen } from '../../src/sim/systems/computers';
/**
 * Whole-career runner for economy reviews (LS.9): plays games, contracts and
 * office purchases with simple human-like policies. Headless, deterministic.
 * Shared by tools/sim-runner/economy.report.ts and tests/sim/economy.test.ts.
 */
import { Game } from '../../src/sim/game';
import { sequelBlock } from '../../src/sim/systems/sequels';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { getTopic } from '../../src/content/topics';
import { estimateDays } from '../../src/sim/systems/contracts';
import { dailyCosts } from '../../src/sim/systems/funds';
import { canPlace } from '../../src/sim/systems/office';
import { employees, freeWorkstations } from '../../src/sim/systems/team';
import type { GameState, Rot } from '../../src/sim/model/state';
import type { Command } from '../../src/sim/commands';
import type { SimEvent } from '../../src/sim/core/events';
import { editionBlock, editionCost, patchBlock, updateBlock } from '../../src/sim/systems/products';
import { canStartSide } from '../../src/sim/systems/teams';
import { researchBlock, techUnlock } from '../../src/sim/systems/research';
import { salaryRange, unhappyWhy } from '../../src/sim/systems/hr';
import { getTech } from '../../src/content/tech';
import { unlocked } from '../../src/sim/systems/progress';
import { SIM_CONFIG } from '../../src/sim/config';
import { canMeetup, meetupCost } from '../../src/sim/systems/community';
import { dealOffer, dealsOpen } from '../../src/sim/systems/deals';
import { fundBlock, labelOpen, pitchRead } from '../../src/sim/systems/label';
import { businessOf, commissionsOpen } from '../../src/sim/systems/commissions';
import { availablePlatforms, launchReach, platformShare, portBlock, portCost, portShareFor } from '../../src/sim/systems/platforms';
import type { PlatformDef } from '../../src/content/platforms';
import type { ConsoleDesign } from '../../src/sim/model/state';
import { consoleBlock, currentUnitCost, defaultDesign, devPlan, launchCost, liveConsoles, PROJECT_ID } from '../../src/sim/systems/hardware';
import { HW } from '../../src/sim/hwConfig';
import { engineBehind, engineChoices } from '../../src/sim/systems/engine';
import { ENGINE_VERSION, hwBranchesOpen } from '../../src/sim/systems/research';

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const pct = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * p)]!;

type Next = { kind: 'game'; topicId: string; size: 'small' | 'medium'; budget: number; days: number; features?: string[]; ideaId?: string; sequelOf?: string; big?: { visuals: 'standard' | 'high' | 'showcase'; qa: boolean; campaign: 0 | 1 | 2; super?: boolean }; visuals?: 'high' | 'showcase'; soundtrack?: boolean; audience?: 'all' | 'family' | 'core'; direction?: 'accessible' | 'deep' | 'experimental'; publisher?: string; platforms?: string[] } | { kind: 'contract' } | { kind: 'wait' } | { kind: 'support'; projectId: string; job: 'patch' | 'update' | 'remaster' | 'definitive' | 'collection' | 'port'; platformId?: string };
export interface Strategy {
  name: string;
  next: (s: GameState, ctx: Ctx) => Next;
  /** B2 (D-205): how the boss answers the team's requests: accept them all (default) or never answer. */
  hrBoss?: 'accept' | 'ignore';
  /** Prerelease 1 (D-132): turns down every proposed move (default: accepts them). */
  declineMoves?: boolean;
  /** Purchases once money allows (office investment strategies). */
  shopping?: { defId: string; mount?: boolean }[];
  /** 0.29.0 (D-089): put this many employees on the second team and keep it busy with contracts next to the games. */
  sideTeam?: number;
  /** 0.27.0: announce every game with this promise and campaign (once the newspaper is unlocked). */
  announce?: { promise: 'none' | 'date' | 'polish' | 'features'; campaign: 0 | 1 | 2 };
  /** 0.30.0 (D-091): research these techs in order between jobs (whole team, or the second team next to a game). */
  research?: string[];
  /** Measurement only: start with these tools already owned (to isolate their effect). */
  presetTech?: Record<string, number>;
  /** 0.30.0 (D-090): the second team makes a second game next to the main one (instead of contracts). */
  secondGame?: boolean;
  /** 0.33.0 (D-096): hold a fan meetup every year it is possible (with money to spare). */
  meetup?: boolean;
  /** 0.34.0 (D-099): the platforms of each game (once they are open); null = PC. */
  platforms?: (s: GameState, n: { topicId: string; size: string }) => string[] | null;
  /** 0.34.0 (D-099): port released games when it looks worth it (between jobs). */
  ports?: boolean;
  /** 0.36.0: research what a listed tool requires first, and finish tools that came out half-working. */
  completeResearch?: boolean;
  /** 0.36.0 (D-105): the answer at a superproduction's crossroads (default: hold). */
  crossroads?: 'polish' | 'cut' | 'hype' | 'hold';
  /** 0.37.0 (D-109): the indie label — fund every pitch it can ('blind') or only the ones its eye likes ('expert'). */
  label?: 'blind' | 'expert';
  /** 0.38.0 (D-112): accept games made to order — whenever offered ('always') or only while money is short ('short'); buy rights back when they come. */
  commissions?: 'always' | 'short';
  /** 0.38.0 (D-113): take games abroad — always with the distributor, always alone, or decline. */
  distribution?: 'partner' | 'self';
  /** GT.1: hire up to this many employees (best skill per euro), buying desks as needed. EC: or a number that depends on the studio. */
  hire?: number | ((s: GameState) => number);
  /** EC: a sensible boss in trouble — below two months of costs, lets the newest hire go (one every two weeks) and takes client work. */
  prudent?: boolean | ((s: GameState) => boolean);
  /** EC (D-195): adopt these pets once the money is above the given amount. */
  pets?: { id: string; atMoney: number }[];
  /** M7: keep every salary at this share of what is fair (the slider), within its range. */
  pay?: number;
  /** HW (D-189): the engine of each game (once the choice exists); 'best' = own if built, else licensed for medium+ games. */
  engine?: 'basic' | 'licensed' | 'own' | 'best';
  /** HW (D-189): keep the own engine up to date (a new version when it falls a generation behind). */
  engineUpkeep?: boolean;
  /** HW (D-186): design and launch consoles — the design, and the cash kept aside beyond its cost. */
  console?: { design: (s: GameState) => ConsoleDesign; cushion: number; again?: boolean; retire?: boolean };
  /** HW (D-186): make each game for the studio's console too (launch titles while it is in development). */
  ownPlatform?: boolean;
  /** D-218: the rival studio to buy now, if any (checked once a day; the command still says no if it cannot). */
  acquire?: (s: GameState) => string | null;
}
interface Ctx { games: number; lastScore: number; justContracted?: boolean }

export const game = (topicId: string, size: 'mini' | 'small' | 'medium' | 'large' = 'small', budget = 1500, days = 42): Next => ({ kind: 'game', topicId, size: size as 'small', budget, days });
const kart = () => game('kart');
/** EC: a game whose deadline a sensible player sets from the team's pace (production plus about as much again of polish). */
const planned = (s: GameState, topicId: string, size: 'small' | 'medium' | 'large', budget: number): Next =>
  game(topicId, size, budget, Math.max(35, Math.min(220, Math.round(estimateDays(s, SIM_CONFIG.work.requiredPoints[size] ?? 220, 0.5) * 1.8))));
const trendTopic = (s: GameState) => s.world.trends.find((x) => s.day - x.startDay <= 14 && s.day < x.peakDay)?.topicId ?? 'kart';

/** GT.6: the product most worth looking after now (null = none). 0.28.0: special editions first when `editions`. */
function careFor(s: GameState, editions = false): Next | null {
  if (!unlocked(s, 'products')) return null;
  if (editions) for (const p of s.projects) for (const k of ['remaster', 'definitive', 'collection'] as const) if (p.result && !editionBlock(s, p, k) && s.company.money > editionCost(k) + 20000) return { kind: 'support', projectId: p.id, job: k };
  for (const p of s.projects) {
    if (!p.result) continue;
    if (!updateBlock(s, p) && p.result.averageScore >= 7 && (p.result.salesEnded || p.result.weeklySales.length >= SIM_CONFIG.market.salesWeeks)) return { kind: 'support', projectId: p.id, job: 'update' };
    if (!patchBlock(s, p) && p.bugs.hidden + p.bugs.known >= 6 && p.result.averageScore >= 6.5 && !p.result.salesEnded) return { kind: 'support', projectId: p.id, job: 'patch' };
  }
  return null;
}

/**
 * 0.34.0 (D-099): a sensible player's platform choice — the platforms whose
 * players like this game (share ≥ `min`), at most `max`; null = PC only.
 */
export function goodPlatforms(s: GameState, n: { topicId: string; size: string }, min = 0.45, max = 3, withPc = true): string[] | null {
  const picks = availablePlatforms(s).filter((d) => d.id !== 'pc' && platformShare(d, n.topicId, n.size, s.day) >= min).sort((a, b) => platformShare(b, n.topicId, n.size, s.day) - platformShare(a, n.topicId, n.size, s.day)).map((d) => d.id);
  const ids = withPc ? ['pc', ...picks].slice(0, max) : picks.slice(0, 1);
  return ids.length > (withPc ? 1 : 0) ? ids : null;
}
/** The port with the most expected revenue per euro, if it pays back at least twice its cost (rough player estimate). */
function bestPort(s: GameState): { p: GameState['projects'][number]; d: PlatformDef } | null {
  let best: { p: GameState['projects'][number]; d: PlatformDef; v: number } | null = null;
  for (const p of s.projects) {
    if (!p.result) continue;
    for (const d of availablePlatforms(s)) {
      if (portBlock(s, p, d.id)) continue;
      const est = (p.result.weeklySales[0] ?? 0) / launchReach(p) * portShareFor(s, p, d) * 4 * p.result.price * 0.7 * (1 - d.licence);
      const v = est / portCost(s, p, d);
      if (v >= 2 && s.company.money > portCost(s, p, d) + 15000 && (!best || v > best.v)) best = { p, d, v };
    }
  }
  return best;
}

export const STRATEGIES: Strategy[] = [
  { name: 'A games only (small)', next: () => kart() },
  // B5 (D-208): minigames — after the first game, only minis; or a mini whenever money is short.
  { name: 'G1 minigames after the first game', next: (_s, c) => (c.games === 0 ? kart() : game('kart', 'mini', 500, 28)) },
  { name: 'G2 a minigame while money is short (<8000 €)', next: (s, c) => (c.games > 0 && s.company.money < 8000 ? game('kart', 'mini', 500, 28) : kart()) },
  { name: 'B growth (medium when rich)', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  // Since D-062 clients call once the first game is on sale: one game, then contracts only.
  { name: 'C contracts only (after a first game)', next: (_s, c) => (c.games === 0 ? kart() : { kind: 'contract' }) },
  { name: 'D mixed (contract after a flop/low cash)', next: (s, c) => (c.games > 0 && (c.lastScore < 6.5 || s.company.money < 7000) && s.contracts.offers.length && !c.justContracted ? { kind: 'contract' } : kart()) },
  { name: 'E games + office investment', next: () => kart(), shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }] },
  { name: 'F games + big spend office', next: () => kart(), shopping: [{ defId: 'pc_workstation', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'sofa' }, { defId: 'whiteboard' }, { defId: 'arcade' }, { defId: 'plant_tall' }, { defId: 'lamp_floor' }] },
  { name: 'H realistic: mixed + office + growth', next: (s, c) => (c.games > 0 && (c.lastScore < 6.5 || s.company.money < 7000) && s.contracts.offers.length && !c.justContracted ? { kind: 'contract' } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }, { defId: 'sofa' }, { defId: 'plant_tall' }] },
  { name: 'I growth + office (no contracts)', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }, { defId: 'sofa' }, { defId: 'plant_tall' }] },
  { name: 'J realistic + hire 1', hire: 1, next: (s, c) => (c.games > 0 && (c.lastScore < 6.5 || s.company.money < 7000) && s.contracts.offers.length && !c.justContracted ? { kind: 'contract' } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }, { defId: 'sofa' }, { defId: 'plant_tall' }] },
  { name: 'K realistic + hire 2', hire: 2, next: (s, c) => (c.games > 0 && (c.lastScore < 6.5 || s.company.money < 7000) && s.contracts.offers.length && !c.justContracted ? { kind: 'contract' } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }, { defId: 'sofa' }, { defId: 'plant_tall' }] },
  { name: 'KH K, the team paid 1.4× what is fair (M7)', hire: 2, pay: 1.4, next: (s, c) => (c.games > 0 && (c.lastScore < 6.5 || s.company.money < 7000) && s.contracts.offers.length && !c.justContracted ? { kind: 'contract' } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }, { defId: 'sofa' }, { defId: 'plant_tall' }] },
  { name: 'KL K, the team paid 0.75× what is fair (M7)', hire: 2, pay: 0.75, next: (s, c) => (c.games > 0 && (c.lastScore < 6.5 || s.company.money < 7000) && s.contracts.offers.length && !c.justContracted ? { kind: 'contract' } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }, { defId: 'sofa' }, { defId: 'plant_tall' }] },
  { name: 'KM K, the team paid 1.2× what is fair (EC: generous, within reason)', hire: 2, pay: 1.2, next: (s, c) => (c.games > 0 && (c.lastScore < 6.5 || s.company.money < 7000) && s.contracts.offers.length && !c.justContracted ? { kind: 'contract' } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }, { defId: 'sofa' }, { defId: 'plant_tall' }] },
  { name: 'L small games + hire 1', hire: 1, next: () => kart() },
  // GT.6: between games, patch a buggy hit and give good games new content when they can.
  { name: 'M games + look after products', next: (s) => careFor(s) ?? kart() },
  // D-068: always follow the team's oldest idea when there is one (its topic and feature).
  { name: 'N games following the team\'s ideas', next: (s) => { const i = (s.company.inspirations ?? [])[0]; return i ? { ...game(i.topicId ?? 'kart', 'small', 1500, 47), features: i.featureId ? [i.featureId] : undefined, ideaId: i.id } : kart(); } }, // +12 % work → ~+5 days, as a player would plan
  { name: 'S sequels of the games people liked', next: (s) => { const q = s.projects.filter((p) => !sequelBlock(s, p)).sort((a, b) => b.result!.averageScore - a.result!.averageScore)[0]; return q ? { ...game(q.topicId), sequelOf: q.id } : kart(); } },
  // 0.26.0 (D-080): a team of three, a good medium game, then big productions (polished, tested, with a modest campaign).
  { name: 'P big productions', hire: 2, next: (s, c) => (unlocked(s, 'bigproduction') && s.company.money > 80000 ? { ...game('pirates', 'large', 25000, 168), big: { visuals: 'high', qa: true, campaign: 1 } } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  // 0.26.0: the empire — a team of five, every facility and some prestige, big productions.
  { name: 'Q empire (team, facilities, big productions)', hire: 4, next: (s, c) => (unlocked(s, 'bigproduction') && s.company.money > 80000 ? { ...game('pirates', 'large', 40000, 168), big: { visuals: 'high', qa: true, campaign: 1 } } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'test_lab' }, { defId: 'training_room' }, { defId: 'sound_booth' }, { defId: 'studio_museum' }, { defId: 'trophy_cabinet' }, { defId: 'fountain' }] },
  { name: 'R games, announced with a polish promise and a modest campaign', announce: { promise: 'polish', campaign: 1 }, next: () => kart() },
  { name: 'T games, announced with a date and a big campaign', announce: { promise: 'date', campaign: 2 }, next: () => kart() },
  // 0.28.0 (D-086): creative identities.
  { name: 'U family, accessible', next: () => ({ ...kart(), audience: 'family', direction: 'accessible' }) as Next },
  { name: 'V demanding players, deep', next: () => ({ ...kart(), audience: 'core', direction: 'deep' }) as Next },
  { name: 'W experimental', next: () => ({ ...kart(), direction: 'experimental' }) as Next },
  // 0.28.0 (D-087): a studio of classics — looks after its games and makes every special edition it can (sequels too, to build sagas).
  { name: 'X classics and special editions', next: (s) => careFor(s, true) ?? careFor(s) ?? ((q) => (q ? { ...game(q.topicId), sequelOf: q.id } : kart()))(s.projects.filter((p) => !sequelBlock(s, p)).sort((a, b) => b.result!.averageScore - a.result!.averageScore)[0]) },
  // 0.29.0 (D-089): two teams — the same team as K, two of them on contracts next to the games.
  { name: 'Y two teams (games + contracts at once)', hire: 3, sideTeam: 2, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'Z same team, one activity at a time', hire: 3, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  // 0.30.0 (D-090/D-091): two games at once; the studio's own technology.
  { name: 'Y2 two teams, two games at once', hire: 3, sideTeam: 2, secondGame: true, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'RS research (test suite, optimisation) + K team', hire: 3, research: ['test_suite', 'optimization', 'test_suite'], next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), features: ['multiplayer'] } : kart()) },
  { name: 'RN no research, same games as RS', hire: 3, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), features: ['multiplayer'] } : kart()) },
  { name: 'RP measurement: RN with the tools already owned', hire: 3, presetTech: { test_suite: 1, optimization: 1, netcode: 1 }, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), features: ['multiplayer'] } : kart()) },
  { name: 'CM Z + a fan meetup every year', hire: 3, meetup: true, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'CL Z, listening to the community (the topic it asks for)', hire: 3, next: (s, c) => { const r = s.company.community?.request; const topic = r?.kind === 'topic' && r.topicId ? r.topicId : 'kart'; return c.games >= 2 && s.company.money > 14000 ? game(topic, 'medium', 3000, 98) : game(topic); } },
  { name: 'CO Z + games made to order whenever a client asks (rights bought back when offered)', hire: 3, commissions: 'always', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'CS Z + games made to order only while money is short (<40 000 €)', hire: 3, commissions: 'short', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'DT Z + every game abroad with the distributor', hire: 3, distribution: 'partner', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'DS Z + every game abroad on its own (paying the costs)', hire: 3, distribution: 'self', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'DP Z, every game with Pebble (small advance, 15 %)', hire: 3, next: (s, c) => ({ ...(c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), publisher: 'pebble' }) as Next },
  { name: 'DL Z, every game with Lumen (advance, 30 %)', hire: 3, next: (s, c) => ({ ...(c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), publisher: 'lumen' }) as Next },
  { name: 'DO Z, medium games with Orbit (big advance, 45 %)', hire: 3, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), publisher: 'orbit' } : kart()) as Next },
  { name: 'DE Z, a publisher only while money is short (<40 000 €)', hire: 3, next: (s, c) => ({ ...(c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()), publisher: s.company.money < 40000 ? 'lumen' : undefined }) as Next },
  { name: 'FN ambitious features, no tools', hire: 3, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), features: ['multiplayer', 'smart_ai', 'open_world'] } : kart()) },
  { name: 'FP measurement: FN with netcode + AI toolkit owned', hire: 3, presetTech: { netcode: 1, ai_toolkit: 1, optimization: 1 }, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), features: ['multiplayer', 'smart_ai', 'open_world'] } : kart()) },
  { name: 'FR ambitious features, researching its tools', hire: 3, research: ['netcode', 'ai_toolkit', 'optimization'], next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), features: ['multiplayer', 'smart_ai', 'open_world'] } : kart()) },
  // 0.34.0 (D-099): platforms.
  { name: 'PM Z, multiplatform where the players like the game', hire: 3, platforms: (s, n) => goodPlatforms(s, n), next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'PA Z, every platform always (3)', hire: 3, platforms: (s, n) => ['pc', ...availablePlatforms(s).filter((d) => d.id !== 'pc').sort((a, b) => platformShare(b, n.topicId, n.size, s.day) - platformShare(a, n.topicId, n.size, s.day)).map((d) => d.id)].slice(0, 3), next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'PX Z, console exclusives', hire: 3, platforms: (s, n) => goodPlatforms(s, n, 0, 1, false), next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'PS Z, a console exclusive when its players love the game (else like PM)', hire: 3, platforms: (s, n) => { const ex = goodPlatforms(s, n, 0.6, 1, false); return ex && n.size !== 'small' ? ex : goodPlatforms(s, n); }, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'PB Z, multiplatform cat puzzles (bad fit for consoles)', hire: 3, platforms: (s, n) => ['pc', 'kubo2', 'kubo3', 'kubo'].filter((id) => availablePlatforms(s).some((d) => d.id === id)).slice(0, 2), next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('cat-puzzle', 'medium', 3000, 98) : game('cat-puzzle')) },
  { name: 'PZ Z on cat puzzles (PC only, reference for PB)', hire: 3, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('cat-puzzle', 'medium', 3000, 98) : game('cat-puzzle')) },
  { name: 'PP Z + ports of its games when they pay back', hire: 3, ports: true, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  // 0.36.0 (D-102…D-105): where the money can go — a specialised research tree, superproductions.
  { completeResearch: true, name: 'TG tree: graphics specialist (showcase looks)', hire: 5, research: ['shader_lab', 'lighting_engine', 'shader_lab'], next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), visuals: techUnlock(s, 'visuals_showcase') ? 'showcase' : techUnlock(s, 'visuals_medium') ? 'high' : undefined } as Next : kart()) },
  { completeResearch: true, name: 'TA tree: AI specialist (living cities)', hire: 5, research: ['ai_toolkit', 'simulation_engine', 'ai_toolkit'], next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game(techUnlock(s, 'topic_city') ? 'city' : 'kart', 'medium', 3000, 98), features: ['smart_ai'] } : kart()) },
  { completeResearch: true, name: 'TD tree: design + sound (mysteries with a soundtrack)', hire: 5, research: ['dialogue_system', 'sound_studio', 'story_engine'], next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game(techUnlock(s, 'topic_mystery') ? 'mystery' : 'pirates', 'medium', 3000, 98), features: ['story'], soundtrack: techUnlock(s, 'soundtrack') ? true : undefined } as Next : kart()) },
  { completeResearch: true, name: 'TT tree: tools (own engine)', hire: 5, research: ['build_pipeline', 'optimization', 'own_engine'], next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'TAN no tree, same games as TA on kart (smart AI)', hire: 5, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), features: ['smart_ai'] } : kart()) },
  { name: 'TDN no tree, same games as TD on pirates (story)', hire: 5, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('pirates', 'medium', 3000, 98), features: ['story'] } : kart()) },
  { name: 'TN no tree, same team as the T strategies', hire: 5, next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  // 0.37.0 (D-109): the indie label on top of TN — blind (every pitch) or with an eye (only promising ones).
  { name: 'LB TN + indie label, every pitch', hire: 5, label: 'blind', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'LE TN + indie label, only promising pitches', hire: 5, label: 'expert', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { name: 'SP superproductions (300 000 €, polish at the crossroads)', hire: 9, completeResearch: true, crossroads: 'polish', research: ['production_tools', 'superproduction'], next: (s, c) => (superReady(s, 450000) ? superGame(300000) : bigOrMedium(s, c)) },
  { name: 'SB superproductions all-in (up to 1.2 M, hype at the crossroads)', hire: 9, completeResearch: true, crossroads: 'hype', research: ['production_tools', 'superproduction'], next: (s, c) => (superReady(s, 900000) ? superGame(Math.min(1_200_000, Math.floor(s.company.money * 0.6 / 5000) * 5000)) : bigOrMedium(s, c)) },
  { name: 'SH superproductions (300 000 €, staying the course at the crossroads)', hire: 9, completeResearch: true, crossroads: 'hold', research: ['production_tools', 'superproduction'], next: (s, c) => (superReady(s, 450000) ? superGame(300000) : bigOrMedium(s, c)) },
  { name: 'SN same team as SP, big productions only (no superproductions)', hire: 9, next: (s, c) => bigOrMedium(s, c) },
  // HW (D-183 to D-190): the technology update — own engine, consoles, a bad hardware bet.
  { completeResearch: true, name: 'HE tech: own engine kept up to date and licensed to others (Z team)', hire: 5, engine: 'best', engineUpkeep: true, research: ['build_pipeline', 'optimization', 'own_engine', 'engine_licensing'], next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { completeResearch: true, name: 'HG own engine on a graphics tree, licensed to others (Z team)', hire: 5, engine: 'best', engineUpkeep: true, research: ['shader_lab', 'own_engine', 'engine_3d', 'lighting_engine', 'engine_licensing'], next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...game('kart', 'medium', 3000, 98), visuals: techUnlock(s, 'visuals_medium') ? 'high' : undefined } as Next : kart()) },
  { completeResearch: true, name: 'HL licensed engine for every medium game (Z team)', hire: 5, engine: 'licensed', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { completeResearch: true, name: 'HC console maker: engine, hardware research, a sensible console, launch titles', hire: 5, engine: 'best', engineUpkeep: true, ownPlatform: true, platforms: (s, n) => goodPlatforms(s, n),
    research: ['build_pipeline', 'own_engine', 'chip_design', 'memory_systems', 'storage_tech', 'cooling_systems', 'system_os', 'console_architecture', 'disc_drive', 'controller_design'],
    console: { design: (s) => ({ ...defaultDesign(s, 'Brisa'), firstRun: 'small', marketing: 1 }), cushion: 400000, again: true, retire: true },
    next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  { completeResearch: true, name: 'HX bad hardware bet: best parts sold at a loss, big run, big campaign, small cushion', hire: 5, engine: 'best', platforms: (s, n) => goodPlatforms(s, n),
    research: ['build_pipeline', 'own_engine', 'chip_design', 'memory_systems', 'storage_tech', 'cooling_systems', 'graphics_hw', 'system_os', 'console_architecture', 'disc_drive', 'controller_design'],
    console: { design: (s) => { const d = defaultDesign(s, 'Titán'); return { ...d, positioning: 'premium', cpu: 'cpu_high', gpu: 'gpu_high', memory: 'memory_fast', storage: 'storage_large', cooling: 'cooling_fan', price: 199, royalty: 0.3, firstRun: 'medium', marketing: 2 }; }, cushion: 0 },
    next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()) },
  // EC (D-193 to D-199): the scenarios of the economy review (docs/ECONOMIA.md).
  { prudent: true, name: 'ECA beginner: careful hires, small games, a mistake now and then, an engine when it matters', hire: 1, engine: 'best',
    next: (s, c) => (c.games > 0 && c.games % 5 === 4 ? game('cooking') : c.games > 0 && (c.lastScore < 6.5 || s.company.money < 7000) && s.contracts.offers.length && !c.justContracted ? { kind: 'contract' } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()),
    shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }] },
  { completeResearch: true, prudent: true, name: 'ECB good management: grows with its money, researches, engine, plans by its pace, bigger games', engine: 'best', engineUpkeep: true, platforms: (s, n) => goodPlatforms(s, n),
    hire: (s) => (s.company.money > 1500000 ? 8 : s.company.money > 500000 ? 6 : s.company.money > 150000 ? 4 : s.company.money > 40000 ? 2 : 1),
    research: ['test_suite', 'optimization', 'build_pipeline', 'own_engine', 'shader_lab', 'engine_3d'],
    next: (s, c) => (unlocked(s, 'bigproduction') && employees(s).length >= 5 && s.company.money > 300000 ? { ...planned(s, c.games % 2 ? 'pirates' : 'kart', 'large', 30000), big: { visuals: 'high', qa: true, campaign: 1 } } as Next
      : c.games >= 2 && s.company.money > 14000 ? planned(s, c.games % 2 ? 'pirates' : 'kart', 'medium', 4000) : kart()),
    shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }, { defId: 'test_lab' }, { defId: 'training_room' }] },
  { prudent: true, name: 'ECT team of 5 planning by its pace (TN with sensible deadlines)', hire: 5, engine: 'best',
    next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? planned(s, c.games % 2 ? 'pirates' : 'kart', 'medium', 3000) : kart()) },
  { name: 'ECC bad management: hires early, spends on the office, rushed medium games of a cold topic, big campaigns', hire: 4,
    announce: { promise: 'date', campaign: 2 },
    platforms: (s) => ['pc', ...availablePlatforms(s).filter((d) => d.id !== 'pc').map((d) => d.id)].slice(0, 3),
    next: () => game('cooking', 'medium', 8000, 70),
    shopping: [{ defId: 'pc_workstation', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'sofa' }, { defId: 'whiteboard' }, { defId: 'arcade' }, { defId: 'plant_tall' }, { defId: 'lamp_floor' }, { defId: 'pinball' }, { defId: 'foosball' }] },
  { prudent: (s) => s.day >= 730, name: 'ECR ECC that learns: the same mistakes for two years, then a sensible boss (cuts costs, client work, kart games by its pace)',
    hire: (s) => (s.day < 730 ? 4 : 2), announce: { promise: 'date', campaign: 2 },
    platforms: (s) => (s.day < 730 ? ['pc', ...availablePlatforms(s).filter((d) => d.id !== 'pc').map((d) => d.id)].slice(0, 3) : null),
    next: (s, c) => (s.day < 730 ? game('cooking', 'medium', 8000, 70) : c.games >= 2 && s.company.money > 30000 ? planned(s, 'kart', 'medium', 3000) : kart()),
    shopping: [{ defId: 'pc_workstation', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'sofa' }, { defId: 'whiteboard' }, { defId: 'arcade' }] },
  { completeResearch: true, prudent: true, name: 'ECD tech specialist: graphics tree and own engine first, licensed out (HG with a prudent boss)', hire: 5, engine: 'best', engineUpkeep: true, research: ['shader_lab', 'own_engine', 'engine_3d', 'lighting_engine', 'engine_licensing'], next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? { ...planned(s, c.games % 2 ? 'pirates' : 'kart', 'medium', 3000), visuals: techUnlock(s, 'visuals_medium') ? 'high' : undefined } as Next : kart()) },
  { completeResearch: true, prudent: true, name: 'ECE console maker (HC with a prudent boss)', hire: 5, engine: 'best', engineUpkeep: true, ownPlatform: true, platforms: (s, n) => goodPlatforms(s, n),
    research: ['build_pipeline', 'own_engine', 'chip_design', 'memory_systems', 'storage_tech', 'cooling_systems', 'system_os', 'console_architecture', 'disc_drive', 'controller_design'],
    console: { design: (s) => ({ ...defaultDesign(s, 'Brisa'), firstRun: 'small', marketing: 1 }), cushion: 400000, again: true, retire: true },
    next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? planned(s, c.games % 2 ? 'pirates' : 'kart', 'medium', 3000) : kart()) },
  { prudent: true, name: 'ECF ECA with pets: one early, more as the studio grows', hire: 1, engine: 'best',
    pets: [{ id: 'nico', atMoney: 15000 }, { id: 'bigotes', atMoney: 120000 }, { id: 'lucky', atMoney: 400000 }, { id: 'garfield', atMoney: 1000000 }],
    next: (s, c) => (c.games > 0 && c.games % 5 === 4 ? game('cooking') : c.games > 0 && (c.lastScore < 6.5 || s.company.money < 7000) && s.contracts.offers.length && !c.justContracted ? { kind: 'contract' } : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart()),
    shopping: [{ defId: 'pc_dev', mount: true }, { defId: 'chair_ergo', mount: true }, { defId: 'coffee_machine' }, { defId: 'whiteboard' }] },
  { name: 'G early trends + growth', next: (s, c) => (c.games >= 2 && s.company.money > 14000 ? game(trendTopic(s), 'medium', 3000, 98) : game(trendTopic(s))) },
];

/** HW (D-186): the studio's console (or the one in development) added to a game's platforms. */
function withOwn(s: GameState, st: Strategy, ids: string[] | undefined): string[] | undefined {
  if (!st.ownPlatform) return ids;
  const own = s.hardware?.project ? PROJECT_ID : liveConsoles(s)[liveConsoles(s).length - 1]?.id;
  if (!own) return ids;
  return [...new Set([...(ids ?? ['pc']), own])].slice(0, 3);
}
/** HW (D-189): the engine a strategy picks for a game. */
function engineFor(s: GameState, st: Strategy, size: string): 'basic' | 'licensed' | 'own' | undefined {
  if (!st.engine || !(s.company.engine || hwBranchesOpen(s))) return undefined; // as the plan offers it
  const ok = engineChoices(s);
  const want = st.engine === 'best' ? (ok.includes('own') ? 'own' : size === 'small' ? 'basic' : 'licensed') : st.engine;
  return ok.includes(want) ? want : undefined;
}

/** 0.36.0: a requirement missing → research it first; queue empty → finish half-working listed tools. */
function fixQueue(s: GameState, st: Strategy & { wanted?: string[] }): void {
  if (!st.research) return;
  st.wanted ??= [...st.research];
  if (!st.research.length) { const half = st.wanted.find((id) => (s.company.tech?.[id] ?? 0) === 0.5); if (half) st.research.push(half); return; }
  if (researchBlock(s, st.research[0]!) === 'tech_requires') {
    const need = (getTech(st.research[0]!).requires ?? []).find((id) => (s.company.tech?.[id] ?? 0) < 1);
    if (need && !st.research.includes(need)) st.research.unshift(need);
    else if (need) { st.research.splice(st.research.indexOf(need), 1); st.research.unshift(need); }
  }
}

function superReady(s: GameState, money: number): boolean {
  return s.company.money > money && techUnlock(s, 'superproduction') >= 1 && s.office.size === 'hq' && s.empirians.length >= SIM_CONFIG.superprod.minTeam;
}
const superGame = (budget: number): Next => ({ ...game('pirates', 'large', budget, 330), big: { visuals: 'high', qa: true, campaign: 1, super: true } }) as Next;
const bigOrMedium = (s: GameState, c: Ctx): Next => (unlocked(s, 'bigproduction') && s.company.money > 80000 ? { ...game('pirates', 'large', 40000, 168), big: { visuals: 'high', qa: true, campaign: 1 } } as Next : c.games >= 2 && s.company.money > 14000 ? game('kart', 'medium', 3000, 98) : kart());

function placeAnywhere(s: GameState, defId: string): Command | null {
  for (let z = 0; z < s.office.d; z++)
    for (let x = 0; x < s.office.w; x++)
      for (const rot of [0, 1, 2, 3] as Rot[]) if (!canPlace(s.office, defId, x, z, rot)) return { type: 'buy_item', defId, x, z, rot };
  return null;
}

/** A sensible player's answers to the story events (no gambling). */
export const STORY_POLICY: Record<string, string> = {
  team_idea: 'adopt', contract_change: 'paid', game_fair: 'table', influential_review: 'interview', team_debate: 'both', training_request: 'books',
  tech_shortcut: 'proper', debt_review: 'patch', scope_idea: 'keep',
  office_or_project: 'neither', old_game_revival: 'carry_on', expo: 'stand',
};

/** `watch`: called with every simulation event as it happens (consistency checks). */
export function career(seed: number, st: Strategy, horizon = 365, watch?: (s: GameState, e: SimEvent) => void, onDay?: (s: GameState) => void) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'T', companyName: 'T', appearance: DEFAULT_APPEARANCE });
  if (st.presetTech) g.state.company.tech = { ...st.presetTech };
  const ctx: Ctx = { games: 0, lastScore: 10 };
  let minMoney = g.state.company.money;
  let consolesStarted = 0, consolesCancelled = 0, engineVersions = 0;
  let fireRetryDay = 0, fired = 0;
  let spentOffice = 0, contracts = 0, late = 0, hires = 0, hireRetryDay = 0, supports = 0, researched = 0, seconds = 0, meetups = 0, ports = 0, labelBets = 0, commissions = 0, rightsBought = 0, distributed = 0;
  st = { ...st, research: st.research ? [...st.research] : undefined };
  const decisions = new Set<string>();
  let acquireCheckDay = -1, acquired = 0;
  const scores: number[] = [];
  const shop = [...(st.shopping ?? [])];
  // 0.20.0: days with something notable happening (to find long quiet stretches).
  const NOTABLE = new Set(['unlock', 'decision_requested', 'inspiration', 'project_released', 'achievement', 'product_happening', 'client_referral', 'hired', 'contract_done', 'support_done', 'fame', 'relation']);
  const notable: number[] = [];
  g.onUpdate((ev) => { for (const e of ev) { watch?.(g.state, e); if (e.type === 'contract_done') { contracts++; if (e.lateDays > 0) late++; } if (NOTABLE.has(e.type) && notable[notable.length - 1] !== g.state.day) notable.push(g.state.day); } });
  let pid: string | null = null;
  let idleUntil = 0;
  while (g.state.day < horizon) {
    const s = g.state;
    if (st.hrBoss !== 'ignore') for (const e of s.empirians) if (e.hr?.ask) g.dispatch({ type: 'answer_request', empirianId: e.id, answer: 'accept' }); // M7: a fair boss
    // B2 (D-205): a boss who listens uses the fix the warning offers (fair pay, or a one-to-one talk).
    if (st.hrBoss !== 'ignore' && !st.pay) for (const e of employees(s)) {
      const why = unhappyWhy(s, e);
      if (why === 'pay') g.dispatch({ type: 'set_salary', empirianId: e.id, salary: salaryRange(s, e).fair });
      else if (why === 'mood') g.dispatch({ type: 'team_meeting', kind: 'one_on_one' });
    }
    if (st.pay) for (const e of employees(s)) {
      const r = salaryRange(s, e), want = Math.max(r.min, Math.min(r.max, Math.round((r.fair * st.pay) / 10) * 10));
      if (Math.abs((e.salary ?? 0) - want) >= 10 && (e.hr?.salaryDay === undefined || s.day - e.hr.salaryDay >= 7)) g.dispatch({ type: 'set_salary', empirianId: e.id, salary: want });
    }
    const d = s.pendingDecision;
    if (d) {
      const opt = d.kind === 'deadline' ? 'release' : d.kind === 'big_idea' ? 'keep' : d.kind === 'exhausted' ? 'rest' : d.kind === 'rival_similar' ? 'differentiate' : d.kind === 'critical_bug' ? 'patch_now' : d.kind === 'unexpected_idea' ? 'save'
        : d.kind === 'super_crossroads' ? st.crossroads ?? 'hold'
        : STORY_POLICY[d.kind] ?? d.options[d.options.length - 1]!.id;
      const ok = d.options.some((o) => o.id === opt) ? opt : d.options[0]!.id;
      decisions.add(`${d.kind}:${ok}`);
      g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: ok });
      continue;
    }
    if (pid && !s.activeProjectId) {
      const r = getProject(s, pid)!.result;
      if (r) { scores.push(r.averageScore); ctx.lastScore = r.averageScore; ctx.games++; }
      pid = null;
      idleUntil = s.day + 5;
    }
    // Prerelease 1 (D-132): the studio proposes a move when it needs one and can afford it comfortably; a
    // typical player accepts and carries the furniture (with the bigger first room, a 3-person team no
    // longer forces a move by lack of space, and research opens only outside the first room).
    if (s.office.moveOffer && !s.pendingDecision) {
      if (st.declineMoves || !g.dispatch({ type: 'move_office', furniture: 'keep' }).ok) g.dispatch({ type: 'answer_move', answer: st.declineMoves ? 'decline' : 'postpone' });
      continue;
    }
    // Hiring between jobs (GT.1): buy a desk if needed, then the best skill per euro.
    // A player can hire at any time (also mid-project); since D-062 the team unlocks with the 2nd launch.
    const hireTo = typeof st.hire === 'function' ? st.hire(s) : st.hire ?? 0;
    // EC: a sensible boss in trouble cuts costs before the money runs out.
    if ((typeof st.prudent === 'function' ? st.prudent(s) : st.prudent) && s.company.money < dailyCosts(s) * 60 && employees(s).length > 0 && s.day >= fireRetryDay && !s.pendingDecision) {
      fireRetryDay = s.day + 14;
      const last = [...employees(s)].sort((a, b) => (b.hiredDay ?? 0) - (a.hiredDay ?? 0))[0]!;
      if (g.dispatch({ type: 'fire', empirianId: last.id }).ok) { fired++; hireRetryDay = s.day + 120; continue; }
    }
    if (hireTo && s.day >= hireRetryDay && !s.pendingDecision && employees(s).length < hireTo && s.hiring.candidates.length && s.company.money > 15000) {
      hireRetryDay = s.day + 7; // one attempt per week at most (never loops without time passing)
      if (!freeWorkstations(s).length) {
        const before = s.company.money;
        let cmd = placeAnywhere(s, 'desk_basic');
        // No room for another desk: a player who wants a team moves to a bigger office (0.26.0).
        if (!cmd && g.dispatch({ type: 'expand_office' }).ok) cmd = placeAnywhere(g.state, 'desk_basic');
        if (cmd && g.dispatch(cmd).ok) spentOffice += before - g.state.company.money;
      }
      const best = [...s.hiring.candidates].sort((a, b) => (b.baseSkills.tech + b.baseSkills.design) / b.salary - (a.baseSkills.tech + a.baseSkills.design) / a.salary)[0]!;
      if (g.dispatch({ type: 'hire', candidateId: best.id }).ok) hires++;
      continue;
    }
    // EC (D-195): pets, once the money allows.
    const pet = (st.pets ?? []).find((x) => !(s.office.pets ?? []).some((q) => q.id === x.id) && s.company.money > x.atMoney);
    if (pet && g.dispatch({ type: 'adopt_pet', pet: pet.id }).ok) continue;
    // Shopping between jobs, keeping a cushion for the next game.
    // M3: a computer model is bought once it goes on sale for the studio (the rest of the list goes on meanwhile).
    const shopAt = shop.findIndex((it) => !(it.mount && getItemDef(it.defId).category === 'computer' && !computerOpen(s, it.defId)));
    if (!s.activeProjectId && !s.contracts.active && shopAt >= 0 && s.company.money > 12000) {
      const it = shop[shopAt]!;
      const before = s.company.money;
      const desk = s.office.items.find((i) => i.defId.startsWith('desk'));
      const cmd: Command | null = it.mount ? { type: 'mount_item', defId: it.defId, deskUid: desk!.uid } : placeAnywhere(s, it.defId);
      if (cmd && g.dispatch(cmd).ok) spentOffice += before - g.state.company.money;
      shop.splice(shopAt, 1);
      continue;
    }
    // 0.37.0 (D-109): the indie label, keeping a cushion.
    if (st.label && labelOpen(s)) {
      const p = (s.company.label?.pitches ?? []).find((x) => !fundBlock(s, x.id) && s.company.money > x.ask + 50000 && (st.label === 'blind' || pitchRead(s, x) === 'promising'));
      if (p && g.dispatch({ type: 'label_fund', pitchId: p.id }).ok) { labelBets++; continue; }
    }
    // D-218: buying a rival studio.
    if (st.acquire && s.day !== acquireCheckDay) {
      acquireCheckDay = s.day;
      const id = st.acquire(s);
      if (id && g.dispatch({ type: 'acquire_rival', companyId: id }).ok) { acquired++; continue; }
    }
    // 0.33.0 (D-096): a fan meetup when possible.
    if (st.meetup && canMeetup(s) === 'ok' && s.company.money > meetupCost(s) + 20000 && g.dispatch({ type: 'community_meetup' }).ok) { meetups++; continue; }
    // 0.29.0: a second team on contracts next to the game.
    if (st.sideTeam && unlocked(s, 'teams')) {
      const staff = s.empirians.filter((e) => e.id !== s.founderId);
      staff.forEach((e, i) => { const want = i < st.sideTeam! ? 'side' : 'main'; if ((e.team === 'side') !== (want === 'side')) g.dispatch({ type: 'set_team', empirianId: e.id, team: want }); });
      if (st.completeResearch) fixQueue(s, st);
      if (st.research?.length && unlocked(s, 'research') && canStartSide(s)) {
        const t = st.research[0]!;
        if (researchBlock(s, t) === null && s.company.money > getTech(t).cost + 20000 && g.dispatch({ type: 'start_research', techId: t }).ok) { st.research.shift(); researched++; continue; }
      }
      if (st.secondGame && canStartSide(s) && s.company.money > 20000) {
        const r = g.dispatch({ type: 'start_project', name: `S${ctx.games}`, topicId: 'kart', size: 'small', focus: getTopic('kart').idealFocus, budget: 1500, days: 42, price: 9.99, secondTeam: true });
        if (r.ok) { seconds++; continue; }
      }
      if (!st.secondGame && canStartSide(s) && s.contracts.offers.length) {
        const best = [...s.contracts.offers].sort((a, b) => b.payment - a.payment)[0]!;
        if (g.dispatch({ type: 'accept_contract', offerId: best.id }).ok) { contracts += 0; continue; }
      }
    }
    if (!s.activeProjectId && !s.contracts.active && !s.support && !s.research && s.day >= idleUntil) {
      // 0.30.0: research between jobs (everyone) when there is no second team for it.
      if (st.completeResearch) fixQueue(s, st);
      if (st.research?.length && !st.sideTeam && unlocked(s, 'research')) {
        const t = st.research[0]!;
        const b = researchBlock(s, t);
        if (b === 'tech_maxed') st.research.shift();
        else if (b === null && s.company.money > getTech(t).cost + 20000 && g.dispatch({ type: 'start_research', techId: t }).ok) { st.research.shift(); researched++; continue; }
      }
      // HW (D-189): a new engine version when it falls behind.
      if (st.engineUpkeep && s.company.engine && engineBehind(s) > 0 && researchBlock(s, ENGINE_VERSION) === null && s.company.money > 150000 && g.dispatch({ type: 'start_research', techId: ENGINE_VERSION }).ok) { engineVersions++; continue; }
      // HW (D-186): a sensible player retires a console that no longer pays its production line (a quarter in a row).
      if (st.console?.retire) for (const c of liveConsoles(s)) {
        const last = c.weekly.slice(-13);
        const cut = techUnlock(s, 'retail') ? HW.console.retailCutOwn : HW.console.retailCut;
        if (last.length >= 13 && s.day - c.launchDay > 2 * 365 && last.every((u) => u * (c.price * (1 - cut) - currentUnitCost(s, c)) < HW.console.lineWeekly)) g.dispatch({ type: 'retire_console', consoleId: c.id });
      }
      // HW (D-186): a console, when the studio can make one and afford it with a cushion.
      if (st.console && !s.hardware?.project && (st.console.again ? liveConsoles(s).every((c) => s.day - c.launchDay > 5 * 365) : !(s.hardware?.consoles.length))) {
        const d = st.console.design(s);
        if (!consoleBlock(s, d) && s.company.money > devPlan(s, d).cost + launchCost(s, d) + st.console.cushion && g.dispatch({ type: 'start_console', design: d }).ok) { consolesStarted++; continue; }
      }
      // 0.34.0 (D-099): a port of a released game, when its audience there looks worth the cost.
      if (st.ports && unlocked(s, 'platforms')) {
        const port = bestPort(s);
        if (port && g.dispatch({ type: 'start_support', projectId: port.p.id, kind: 'port', platformId: port.d.id }).ok) { supports++; ports++; continue; }
      }
      // 0.38.0 (D-113): adapting a game for abroad takes the team's time (before the next game).
      if (st.distribution) { const o = s.company.distribution?.offers[0]; if (o && g.dispatch({ type: 'distribute', offerId: o.id, mode: st.distribution === 'self' && s.company.money > o.selfCost + 20000 ? 'self' : 'partner' }).ok) { distributed++; continue; } }
      if (st.commissions && commissionsOpen(s)) {
        const b = businessOf(s);
        for (const r of [...b.rights]) if (s.company.money > r.price * 2 + 20000 && g.dispatch({ type: 'rights_buy', rightsId: r.id }).ok) rightsBought++;
        const fee = (o: (typeof b.offers)[number]) => o.upfront + o.onDelivery + o.bonus;
        const o = st.commissions === 'always' || s.company.money < 40000 ? [...b.offers].sort((x, y) => fee(y) - fee(x))[0] : undefined;
        if (o && g.dispatch({ type: 'commission_accept', offerId: o.id, name: `W${ctx.games}` }).ok) { pid = g.state.activeProjectId; commissions++; continue; }
      }
      const n0 = st.next(s, ctx);
      // EC: in trouble, a sensible boss takes client work first.
      const n: Next = (typeof st.prudent === 'function' ? st.prudent(s) : st.prudent) && s.company.money < dailyCosts(s) * 45 && s.contracts.offers.length && !ctx.justContracted && n0.kind === 'game' ? { kind: 'contract' } : n0;
      if (n.kind === 'support') { if (g.dispatch({ type: 'start_support', projectId: n.projectId, kind: n.job, platformId: n.platformId }).ok) { supports++; continue; } }
      if (n.kind === 'contract' && s.contracts.offers.length) {
        const best = [...s.contracts.offers].sort((a, b) => b.payment / estimateDays(s, b.work, b.focus) - a.payment / estimateDays(s, a.work, a.focus))[0]!;
        g.dispatch({ type: 'accept_contract', offerId: best.id });
        ctx.justContracted = true;
      } else if (n.kind === 'game') {
        // M6: a player can only pick a size the studio has earned (medium after several small games).
        if (n.size === 'medium' && !unlocked(s, 'studio')) n.size = 'small';
        const r = g.dispatch({ type: 'start_project', name: `P${ctx.games}`, topicId: n.topicId, features: n.features, ideaId: n.ideaId, sequelOf: n.sequelOf, big: n.big, visuals: n.visuals, soundtrack: n.soundtrack, audience: n.audience && unlocked(s, 'studio') ? n.audience : undefined, direction: n.direction && unlocked(s, 'direction') ? n.direction : undefined, publisher: n.publisher && dealsOpen(s) && !dealOffer(s, n.publisher, n.size)?.declined ? n.publisher : undefined, platforms: withOwn(s, st, n.platforms ?? (st.platforms && unlocked(s, 'platforms') ? st.platforms(s, n) ?? undefined : undefined)), engine: engineFor(s, st, n.size), size: n.size, focus: getTopic(n.topicId).idealFocus, budget: Math.min(n.budget, Math.max(0, s.company.money - 1000)), days: n.days, price: n.big?.super ? 29.99 : (n.size as string) === 'large' ? 19.99 : n.size === 'medium' ? 14.99 : (n.size as string) === 'mini' ? 4.99 : 9.99 });
        if (r.ok) { pid = g.state.activeProjectId; ctx.justContracted = false; if (st.announce) g.dispatch({ type: 'announce', ...st.announce }); }
      }
    }
    // Human-like energy management: relax when tired, back to normal when rested.
    if (s.activeProjectId && s.tick % 8 === 0) {
      const p = getProject(s, s.activeProjectId)!;
      const e = s.empirians[0]!.energy;
      const want = e < 35 ? 'relaxed' : e > 60 ? 'normal' : p.pace;
      if (want !== p.pace) g.dispatch({ type: 'adjust_project', pace: want });
    }
    const day0 = g.state.day;
    g.tick();
    if (onDay && g.state.day !== day0) onDay(g.state);
    minMoney = Math.min(minMoney, g.state.company.money);
  }
  const f = g.state.empirians[0]!;
  return {
    acquired,
    fired, money: g.state.company.money, minMoney, labelBets, commissions, rightsBought, distributed, supports, ports, platformGames: g.state.projects.filter((p) => p.result && p.platforms).length, researched, seconds, meetups, community: { members: Math.round(g.state.company.community?.members ?? 0), mood: Math.round(g.state.company.community?.mood ?? 0), fulfilled: g.state.company.community?.fulfilled ?? 0 }, allGames: g.state.projects.filter((p) => p.result).length, allScore: mean(g.state.projects.filter((p) => p.result).map((p) => p.result!.averageScore)), tech: { ...(g.state.company.tech ?? {}) }, notable, games: scores.length, score: mean(scores), contracts, late,
    spentOffice, hires, salaries: g.state.hiring.salariesPaid, team: g.state.empirians.length, rep: g.state.company.reputation, fame: { ...(g.state.company.fame ?? { quality: 0, reliability: 0, innovation: 0 }) }, skill: `${f.skills.tech.toFixed(1)}/${f.skills.design.toFixed(1)}/${f.skills.creativity.toFixed(1)}/${f.skills.management.toFixed(1)}`, decisions,
    unlockDays: g.state.progress?.days ?? {},
    relations: (g.state.relations ?? []).map((r) => ({ bond: Math.round(r.bond), shared: r.shared, hits: r.hits, days: r.days, mentor: !!r.mentor, mentorDone: !!r.mentorDone })),
    memories: g.state.story.memories.filter((m) => m.kind === 'relation').map((m) => `${m.day}:${m.text.key.split('.').pop()}`),
    hw: {
      started: consolesStarted, engineVersions,
      consoles: (g.state.hardware?.consoles ?? []).map((id) => g.state.world.consoles!.find((c) => c.id === id)!).map((c) => ({ id: c.id, units: c.units, net: c.earned - c.spent, verdict: c.verdict, launchDay: c.launchDay })),
      hardwareNet: Object.values(g.state.company.books ?? {}).reduce((a, y) => a + (y.in.hardware ?? 0) - (y.out.hardware ?? 0), 0),
      engine: g.state.company.engine?.version ?? 0, licensees: g.state.company.engine?.licensees?.length ?? 0, licenceEarned: g.state.company.engine?.licenceEarned ?? 0,
      stage: g.state.company.stage ?? 1,
      rivalsOut: Object.values(g.state.world.makers ?? {}).filter((m) => m.out).length,
      rivalConsoles: (g.state.world.consoles ?? []).filter((c) => c.owner !== 'player' && c.owner !== 'static').length,
    },
    state: g.state,
  };
}
