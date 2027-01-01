import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { bookYear } from '../../src/sim/systems/finance';
import { availablePlatforms, combineReach, lifeShape, platformCost, platformShare, platformsWeek, portBlock, exclusivePay, portCost, portShareFor } from '../../src/sim/systems/platforms';
import { featureLock } from '../../src/sim/systems/features';
import { getFeature } from '../../src/content/features';
import { getPlatform, PLATFORMS } from '../../src/content/platforms';
import { deserialize, serialize } from '../../src/sim/save/save';
import { expectedRevenue } from '../../src/sim/systems/deals';
import { SIM_CONFIG } from '../../src/sim/config';
import { career, mean, STRATEGIES } from '../../tools/sim-runner/careers';
import type { Empirian, Project } from '../../src/sim/model/state';

/** 0.34.0 (D-099): fictional platforms, multiplatform launches and ports. */
function studio(seed: number) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  return g;
}
const start = (g: Game, platforms?: string[], topicId = 'kart', size: 'small' | 'medium' = 'small') =>
  g.dispatch({ type: 'start_project', name: 'X', topicId, size, focus: 0.6, budget: 1000, days: size === 'medium' ? 120 : 56, price: 9.99, platforms });
function finish(g: Game, days = 400) {
  const end = g.state.day + days;
  while (g.state.day < end) {
    const d = g.state.pendingDecision;
    if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1]!.id }); continue; }
    g.tick();
  }
}
const portShareOf = (g: Game, p: Project) => portShareFor(g.state, p, getPlatform('pip')!);
const rich = (g: Game) => { unlockAll(g.state); g.state.company.money = 200000; return g; };
/** A team of three (a medium game for two platforms is too much for one person). */
const team = (g: Game) => { const f = g.state.empirians[0]!; for (let i = 1; i < 3; i++) g.state.empirians.push({ ...(JSON.parse(JSON.stringify(f)) as Empirian), id: `E-p${i}`, name: `P${i}`, hiredDay: 1, salary: 400, trait: 'sociable' }); return g; };

describe('platforms (D-099)', () => {
  it('hidden for a new studio: everything is PC; other platforms are refused until the unlock', () => {
    const g = studio(61);
    expect(start(g, ['pc', 'kubo'])).toEqual({ ok: false, error: 'locked' });
    expect(start(g, ['pc']).ok).toBe(true);
    expect(g.state.projects[0]!.platforms).toBeUndefined();
  });

  it('platforms live and die: grow to a peak, fade, retire; new generations arrive over the years', () => {
    const kubo = getPlatform('kubo')!;
    expect(lifeShape(kubo, kubo.peakDay)).toBe(1);
    expect(lifeShape(kubo, kubo.peakDay - 200)).toBeLessThan(1);
    expect(lifeShape(kubo, kubo.fadeDay + 300)).toBeLessThan(1);
    expect(lifeShape(kubo, kubo.endDay)).toBe(0);
    const g = studio(62);
    expect(availablePlatforms(g.state).map((d) => d.id)).toEqual(['pc', 'kubo', 'pip']);
    expect(availablePlatforms(g.state, 9 * 365).map((d) => d.id)).toEqual(['pc', 'nimbo', 'kubo2', 'pip2']);
    expect(availablePlatforms(g.state, 20 * 365).map((d) => d.id)).toEqual(['pc', 'nimbo', 'kubo3', 'pip3']);
    // Each generation reaches more players than the last.
    expect(getPlatform('kubo2')!.market).toBeGreaterThan(kubo.market);
    expect(getPlatform('kubo3')!.market).toBeGreaterThan(getPlatform('kubo2')!.market);
  });

  it('each platform has its players: consoles like karts and big games, handhelds small puzzles', () => {
    const kubo = getPlatform('kubo')!, pip = getPlatform('pip')!;
    const day = 700;
    expect(platformShare(kubo, 'kart', 'medium', day)).toBeGreaterThan(platformShare(kubo, 'cat-puzzle', 'medium', day) * 1.5);
    expect(platformShare(pip, 'cat-puzzle', 'small', day)).toBeGreaterThan(platformShare(pip, 'robots', 'small', day) * 1.5);
    expect(platformShare(kubo, 'kart', 'small', day)).toBeLessThan(platformShare(kubo, 'kart', 'medium', day));
    expect(platformShare(pip, 'cooking', 'medium', day)).toBeLessThan(platformShare(pip, 'cooking', 'small', day));
  });

  it('audiences overlap: two platforms never double the sales', () => {
    expect(combineReach([1])).toBe(1);
    expect(combineReach([1, 1])).toBeLessThan(2);
    expect(combineReach([1, 1])).toBeGreaterThanOrEqual(1.4);
    expect(combineReach([1, 0.5, 0.5])).toBeLessThan(combineReach([1, 1]) + 0.01);
  });

  it('a version for another platform is real work, kits, certification and bugs — paid at the start', () => {
    const a = rich(studio(63)), b = rich(studio(63));
    const money = a.state.company.money;
    expect(start(a, ['pc', 'kubo']).ok).toBe(true);
    expect(start(b).ok).toBe(true);
    const pa = a.state.projects[0]!, pb = b.state.projects[0]!;
    const cost = platformCost(a.state, ['pc', 'kubo'], 'small');
    expect(cost).toBe(getPlatform('kubo')!.devkit + getPlatform('kubo')!.cert + Math.round(expectedRevenue(a.state, 'small') * SIM_CONFIG.platforms.launchShare / 100) * 100);
    expect(money - a.state.company.money).toBe(money - b.state.company.money + cost);
    expect(bookYear(a.state, 1)!.out.platforms).toBe(cost);
    expect(pa.requiredPoints).toBeGreaterThan(pb.requiredPoints * 1.2);
    expect(pa.bugRateMods.length).toBe(pb.bugRateMods.length + 1);
    // Not enough money, unknown or retired platforms, too many: refused, nothing changes.
    const c = rich(studio(64));
    c.state.company.money = 1500;
    expect(start(c, ['pc', 'kubo'])).toEqual({ ok: false, error: 'not_enough_money' });
    expect(start(c, ['pc', 'kubo2'])).toEqual({ ok: false, error: 'platform_unavailable' });
    expect(start(c, ['pc', 'pc'])).toEqual({ ok: false, error: 'platform_invalid' });
    c.state.company.money = 200000;
    c.state.day = 5 * 365 + 10;
    expect(start(c, ['pc', 'kubo', 'pip', 'kubo2'])).toEqual({ ok: false, error: 'platform_too_many' });
    expect(c.state.projects.length).toBe(0);
  });

  it('a multiplatform game sells more than the same game on PC, less than twice; the licence is paid', () => {
    // Q-017 (31-12): 18 seeds (were 3). Per seed the ratio goes from 1.19 to 1.44; the mean is 1.28 (0.52.0) / 1.30 (0.51.0).
    let more = 0;
    const seeds = Array.from({ length: 18 }, (_, i) => 65 + i);
    for (const seed of seeds) {
      const a = team(rich(studio(seed))), b = team(rich(studio(seed)));
      a.state.day = b.state.day = 400;
      start(a, ['pc', 'kubo'], 'kart', 'medium'); start(b, undefined, 'kart', 'medium');
      finish(a); finish(b);
      const ra = a.state.projects[0]!.result!, rb = b.state.projects[0]!.result!;
      expect(ra.platforms!.launch).toBeGreaterThan(1.3);
      expect(ra.platforms!.net).toBeLessThan(1);
      const ratio = ra.totalUnits / rb.totalUnits;
      expect(ratio).toBeGreaterThan(1.15);
      expect(ratio).toBeLessThan(2);
      more += ratio;
    }
    expect(more / seeds.length).toBeGreaterThan(1.22);
  }, 300000);

  it('a bad fit is a bad deal: a cat puzzle on the console sells little there', () => {
    const kubo = getPlatform('kubo')!;
    expect(platformShare(kubo, 'cat-puzzle', 'small', 700)).toBeLessThan(0.3);
  });

  it('exclusive: kits lent, more hype and a featured place, but no PC version (nor ports) for a year', () => {
    const a = rich(studio(68));
    a.state.day = 400;
    const money = a.state.company.money;
    expect(start(a, ['kubo'], 'kart', 'medium').ok).toBe(true);
    const p = a.state.projects[0]!;
    // Kits lent and no launch cost (the maker features it): only certification; and the maker pays for the exclusive.
    expect(p.exclusivePaid).toBe(exclusivePay(a.state, 'kubo', 'kart', 'medium'));
    expect(p.exclusivePaid).toBeGreaterThan(0);
    expect(a.state.company.money - money).toBe(p.exclusivePaid! - getPlatform('kubo')!.cert * SIM_CONFIG.platforms.certSize.medium!);
    finish(a);
    expect(p.result!.platforms!.shares.pc).toBeUndefined();
    expect(p.result!.platforms!.cert).toBeUndefined();
    expect(p.result!.platforms!.shares.kubo).toBeCloseTo(platformShare(getPlatform('kubo')!, 'kart', 'medium', p.result!.releasedDay) * SIM_CONFIG.platforms.exclusiveBoost, 2);
    // Still inside the exclusivity window? Then no port to PC.
    if (a.state.day < p.exclusiveUntil!) expect(portBlock(a.state, p, 'pc')).toBe('platform_exclusive');
    a.state.day = p.exclusiveUntil! + 1;
    expect(portBlock(a.state, p, 'pc')).toBeNull();
  });

  it('a port later: a support job (work + kits), then a new launch on that platform and a wider tail', () => {
    const g = rich(studio(69));
    g.state.day = 300;
    start(g, undefined, 'cat-puzzle');
    finish(g, 150);
    const p = g.state.projects[0]!;
    expect(p.result).toBeDefined();
    expect(portBlock(g.state, p, 'pc')).toBe('platform_already');
    expect(portBlock(g.state, p, 'kubo2')).toBe('platform_unavailable');
    const units = p.result!.totalUnits;
    const money = g.state.company.money;
    expect(g.dispatch({ type: 'start_support', projectId: p.id, kind: 'port', platformId: 'pip' }).ok).toBe(true);
    expect(money - g.state.company.money).toBe(portCost(g.state, p, getPlatform('pip')!));
    expect(g.state.support!.kind).toBe('port');
    finish(g, 120);
    expect(p.platforms).toEqual(['pc', 'pip']);
    expect(p.result!.portUnits).toBeGreaterThan(0);
    expect(p.result!.totalUnits).toBeGreaterThan(units + p.result!.portUnits! - 1);
    // Once per platform.
    expect(portBlock(g.state, p, 'pip')).toBe('platform_already');
  });

  it('a later port sells less as the game ages — unless it is a classic', () => {
    const g = rich(studio(70));
    g.state.day = 300;
    start(g, undefined, 'cat-puzzle');
    finish(g, 150);
    const p = g.state.projects[0]!;
    // Same platform moment, different ages of the game.
    const r = p.result!;
    const ages = [0, 365, 3 * 365].map((age) => { r.releasedDay = g.state.day - age; r.averageScore = 6; return portShareOf(g, p); });
    expect(ages[1]!).toBeLessThan(ages[0]!);
    expect(ages[2]!).toBeLessThan(ages[1]!);
    r.releasedDay = g.state.day - 3 * 365; r.averageScore = 9;
    expect(portShareOf(g, p)).toBeGreaterThan(ages[2]! * 1.5);
  });

  it('the old "cross-platform" feature is replaced by real platforms once they are open (old games keep it)', () => {
    const g = studio(71);
    g.state.company.reputation = 80;
    const f = getFeature('cross_platform')!;
    expect(featureLock(g.state, f, 'small')).toBeNull();
    unlockAll(g.state);
    expect(featureLock(g.state, f, 'small')).toBe('replaced');
  });

  it('Empires Daily tells the platforms\' lives, without a flood of old news when they are discovered', () => {
    const g = studio(72);
    unlockAll(g.state);
    g.state.day = 2 * 365;
    const before = g.state.world.news.length;
    platformsWeek(g.state, () => {});
    expect(g.state.world.news.length).toBe(before); // first look: silent
    g.state.day = 3 * 365 - 80; // ninety days before the emerging platform
    platformsWeek(g.state, () => {});
    expect(g.state.world.news[0]!.kind).toBe('platform_announced');
    expect(g.state.world.news[0]!.params.platform).toBe('nimbo');
    g.state.day = 3 * 365;
    platformsWeek(g.state, () => {});
    expect(g.state.world.news[0]!.kind).toBe('platform_launched');
    platformsWeek(g.state, () => {});
    expect(g.state.world.news.filter((n) => n.kind === 'platform_launched').length).toBe(1);
  });

  it('every platform has a sound life (ordered days, a market, costs) and save round-trips', () => {
    for (const d of PLATFORMS) {
      expect(d.launchDay).toBeLessThanOrEqual(d.peakDay);
      expect(d.peakDay).toBeLessThanOrEqual(d.fadeDay);
      expect(d.fadeDay).toBeLessThanOrEqual(d.endDay);
      expect(d.market).toBeGreaterThan(0);
      if (d.id !== 'pc') expect(d.licence).toBeGreaterThan(0);
    }
    const g = rich(studio(73));
    g.state.day = 400;
    start(g, ['pc', 'pip'], 'cooking');
    finish(g, 100);
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 't' }));
    expect(back.projects[0]!.platforms).toEqual(['pc', 'pip']);
    expect(back.projects[0]!.result!.platforms).toEqual(g.state.projects[0]!.result!.platforms);
  });
});

describe('non-dominance with the career simulator (D-099)', () => {
  // Same seeds, four years: choosing well pays, choosing blindly does not (measured at 3/6/10 years in tools/sim-runner/platforms.report.ts).
  const seeds = [1600, 1601];
  const money = (code: string) => mean(seeds.map((sd) => career(sd, STRATEGIES.find((s) => s.name.startsWith(code + ' '))!, 365 * 4).money));
  it('multiplatform where the players like the game pays; every platform always, or a bad fit, does not pay much more than PC alone', () => {
    // X5 (D-242, Q-017 procedure): on 2 seeds PM/Z swung with any change of the careers' path (1.074 before X4, 1.000
    // after); on 12 seeds it is 1.104 / 1.076 (per seed 0.96–1.21), on these 6 about 1.08. Same limits, more evidence.
    const six = [1600, 1601, 1602, 1603, 1604, 1605];
    const money6 = (code: string) => mean(six.map((sd) => career(sd, STRATEGIES.find((s) => s.name.startsWith(code + ' '))!, 365 * 4).money));
    const z = money6('Z'), pm = money6('PM'), pa = money6('PA');
    const pz = money6('PZ'), pb = money6('PB');
    expect(pm).toBeGreaterThan(z * 1.03);
    expect(pm).toBeLessThan(z * 1.3);
    expect(pa).toBeLessThan(pm);
    expect(pb).toBeLessThan(pz * 1.06);
  }, 600000);
  it('blind exclusives lose; porting everything is no money machine', () => {
    const z = money('Z');
    expect(money('PX')).toBeLessThan(z);
    // EC: ports on 10 seeds — per seed PP/Z goes from 0.64 to 1.65, so on 2 the result swung ±10 % with any change of
    // the career's path (measured on 10 seeds: 1.145 at the audience rescale, 1.081 with the know-how, 1.035 with
    // portLaunch 0.6). Same cap, more evidence.
    // Q-017 (31-12): 30 seeds (were 10): blocks of 10 gave 1.10, 1.00 and 0.96 (0.52.0); on 30, 1.02 (0.98 on 0.51.0).
    const six = Array.from({ length: 30 }, (_, i) => 1600 + i);
    const m6 = (code: string) => mean(six.map((sd) => career(sd, STRATEGIES.find((s) => s.name.startsWith(code + ' '))!, 365 * 4).money));
    expect(m6('PP')).toBeLessThan(m6('Z') * 1.08);
  }, 900000);
});
