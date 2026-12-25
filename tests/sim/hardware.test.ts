import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { deserialize, serialize } from '../../src/sim/save/save';
import { unlockAll } from '../../src/sim/systems/progress';
import {
  consoleBlock, consoleStats, defaultDesign, devPlan, previewLaunch, unitMargin, hardwareWeek, marketShares, platformOf, PROJECT_ID, playerStats, staticPressure, liveConsoles,
} from '../../src/sim/systems/hardware';
import { availablePlatforms } from '../../src/sim/systems/platforms';
import { worldWeek } from '../../src/sim/systems/world';
import { yearOf } from '../../src/sim/core/calendar';
import { getTopic } from '../../src/content/topics';
import type { ConsoleDesign, GameState } from '../../src/sim/model/state';
import type { SimEvent } from '../../src/sim/core/events';

/** HW (D-186 to D-188): the console designer, its development and launch, the market and the rival makers. */
const ALL_HW = ['chip_design', 'memory_systems', 'storage_tech', 'cooling_systems', 'graphics_hw', 'miniaturization', 'system_os', 'console_architecture', 'disc_drive', 'digital_store', 'online_services', 'netcode', 'controller_design', 'haptics', 'own_engine'];
function studio(seed = 9, money = 30_000_000) {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'Acme', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = money;
  g.state.company.reputation = 70;
  g.state.office.size = 'hq';
  g.state.company.tech = Object.fromEntries(ALL_HW.map((t) => [t, 1]));
  return g;
}
const design = (o: Partial<ConsoleDesign> = {}): ConsoleDesign => ({
  name: 'Cubo', positioning: 'core', style: 'minimal', color: '#2b2d42', cpu: 'cpu_standard', gpu: 'gpu_standard', memory: 'memory_standard', storage: 'storage_standard', cooling: 'cooling_fan',
  media: 'disc', controller: 'ergonomic', rumble: true, price: 249, royalty: 0.2, firstRun: 'small', marketing: 1, ...o,
});
/** Runs the days (8 ticks each), answering any decision with its first option. */
function days(g: Game, n: number, sink?: (e: SimEvent) => void) {
  for (let i = 0; i < n * 8; i++) {
    if (g.state.pendingDecision) g.dispatch({ type: 'choose_option', decisionId: g.state.pendingDecision.id, optionId: g.state.pendingDecision.options[0]!.id });
    const evs = g.tick();
    if (sink) for (const e of evs ?? []) sink(e);
  }
}
/** The world on its own (no studio actions): its weeks, from day 1. */
function worldOnly(seed: number, years: number): GameState {
  const s = createNewGame(seed);
  for (let w = 0; w < 52 * years; w++) { s.day = 1 + w * 7; worldWeek(s, () => {}); hardwareWeek(s, () => {}); }
  return s;
}

describe('the console designer (D-186)', () => {
  it('every choice trades something: power costs money and watts; too little cooling breaks consoles', () => {
    const day = 4000;
    const mid = consoleStats(design(), day);
    const top = consoleStats(design({ cpu: 'cpu_high', gpu: 'gpu_high', memory: 'memory_fast' }), day);
    expect(top.power).toBeGreaterThan(mid.power);
    expect(top.unitCost).toBeGreaterThan(mid.unitCost);
    expect(top.watts).toBeGreaterThan(mid.watts);
    expect(top.problems).toContain('hot'); // the fan is not enough for it
    expect(top.reliability).toBeLessThan(mid.reliability);
    const cooled = consoleStats(design({ cpu: 'cpu_high', gpu: 'gpu_high', memory: 'memory_fast', cooling: 'cooling_advanced' }), day);
    expect(cooled.problems).not.toContain('hot');
    expect(cooled.reliability).toBeGreaterThan(top.reliability);
    // A disc drive costs per console; a cartridge does not, a digital console even less.
    expect(consoleStats(design({ media: 'disc' }), day).unitCost).toBeGreaterThan(consoleStats(design({ media: 'cartridge' }), day).unitCost);
    expect(consoleStats(design({ media: 'digital' }), day).unitCost).toBeLessThan(consoleStats(design({ media: 'cartridge' }), day).unitCost);
    // A handheld cannot take desk parts.
    expect(consoleStats(design({ positioning: 'handheld', gpu: 'gpu_high' }), day).problems).toContain('handheld_hot');
  });

  it('older parts are cheaper and weaker; a later generation is more powerful', () => {
    const a = consoleStats(design(), 6 * 365);
    const old = consoleStats(design({ oldParts: true }), 6 * 365);
    expect(old.power).toBeLessThan(a.power);
    expect(old.unitCost).toBeLessThan(a.unitCost);
    expect(consoleStats(design(), 12 * 365).power).toBeGreaterThan(a.power);
  });

  it('money alone is not enough: research, reputation and the parts researched', () => {
    const g = studio();
    expect(consoleBlock(g.state, design())).toBeNull();
    g.state.company.tech = { ...g.state.company.tech, console_architecture: 0 };
    expect(consoleBlock(g.state, design())).toBe('locked');
    g.state.company.tech.console_architecture = 1;
    expect(consoleBlock(g.state, design({ cpu: 'cpu_custom' }))).toBe('console_part'); // custom chips need their research
    expect(consoleBlock(g.state, design({ media: 'hybrid', controller: 'motion' }))).toBe('console_part');
    g.state.company.reputation = 10;
    expect(consoleBlock(g.state, design())).toBe('console_reputation');
    g.state.company.reputation = 70;
    expect(consoleBlock(g.state, design({ royalty: 0.5 }))).toBe('console_royalty');
    g.state.company.money = 1000;
    expect(consoleBlock(g.state, design())).toBe('not_enough_money');
  });

  it('development takes 1.5–3 years and costs millions, paid week by week (the team stays free)', () => {
    const g = studio();
    const plan = devPlan(g.state, design());
    expect(plan.days).toBeGreaterThanOrEqual(548);
    expect(plan.days).toBeLessThanOrEqual(1095);
    expect(plan.cost).toBeGreaterThan(1_000_000);
    const m0 = g.state.company.money;
    expect(g.dispatch({ type: 'start_console', design: design() }).ok).toBe(true);
    expect(g.state.company.money).toBe(m0); // nothing up front
    days(g, 28);
    expect(g.state.hardware!.project!.spent).toBeGreaterThanOrEqual(plan.weekly * 3);
    expect(g.state.company.money).toBeLessThan(m0 - plan.weekly * 3);
    // A game can be started next to it (the engineers are external).
    expect(g.dispatch({ type: 'start_project', name: 'X', topicId: 'kart', size: 'small', focus: getTopic('kart').idealFocus, budget: 5000, days: 40, price: 9.99 }).ok).toBe(true);
  });

  it('cancelling loses what was spent', () => {
    const g = studio();
    g.dispatch({ type: 'start_console', design: design() });
    days(g, 30);
    const spent = g.state.hardware!.project!.spent;
    expect(spent).toBeGreaterThan(0);
    const m = g.state.company.money;
    expect(g.dispatch({ type: 'cancel_console' }).ok).toBe(true);
    expect(g.state.hardware!.project).toBeNull();
    expect(g.state.company.money).toBe(m);
  });
});

describe('launch and platform (D-186/D-187)', () => {
  function launched(seed = 9) {
    const g = studio(seed);
    g.dispatch({ type: 'start_console', design: design() });
    // A launch title: a game made for the console while it is being built.
    g.dispatch({ type: 'start_project', name: 'Launch', topicId: 'kart', size: 'small', focus: getTopic('kart').idealFocus, budget: 5000, days: 40, price: 9.99, platforms: ['pc', PROJECT_ID] });
    const evs: SimEvent[] = [];
    const work = g.state.hardware!.project!.work;
    days(g, work + 10, (e) => { if (e.type === 'console_launched') evs.push(e); });
    return { g, evs };
  }

  it('the launch is an event: first run and marketing paid, news, memory, and a platform for games', () => {
    const { g, evs } = launched();
    expect(evs).toHaveLength(1);
    expect(evs[0]).toMatchObject({ first: true });
    const c = liveConsoles(g.state)[0]!;
    expect(c.owner).toBe('player');
    expect(c.units).toBeGreaterThan(0);
    expect(g.state.world.news.some((n) => n.kind === 'console_launched' && n.params.console === c.id)).toBe(true);
    expect(g.state.story.memories.some((m) => m.fact === `console:${c.id}`)).toBe(true);
    // It is a platform: no licence and no kits for the studio's own games.
    const d = platformOf(g.state, c.id)!;
    expect(d.licence).toBeLessThan(0.05); // only the copies (a disc): no royalty to itself
    expect(d.devkit).toBe(0);
    expect(availablePlatforms(g.state).some((x) => x.id === c.id)).toBe(true);
    // The launch title waited for it: its version came out with the console.
    const p = g.state.projects.find((x) => x.name === 'Launch')!;
    expect(p.platforms).toContain(c.id);
    expect(p.platforms).not.toContain(PROJECT_ID);
    expect(p.result).toBeTruthy(); // out long before the console
    expect(p.result!.platforms!.shares[c.id]).toBeGreaterThan(0);
    expect(p.result!.platforms!.launchTitle).toContain(c.id);
    // The first console becomes a piece of the studio's museum.
    days(g, 1);
    expect(g.state.company.museum?.some((m) => m.kind === 'first_console' && m.params?.name === c.name)).toBe(true);
  });

  it('it sells week by week, against the others; money comes in as margin and royalties', () => {
    const { g } = launched();
    const c = liveConsoles(g.state)[0]!;
    const u0 = c.units, e0 = c.earned;
    days(g, 70);
    expect(c.units).toBeGreaterThan(u0);
    expect(c.earned).toBeGreaterThan(e0);
    expect(c.weekly.length).toBeGreaterThan(5);
    expect(c.share).toBeGreaterThan(0);
    expect(c.share).toBeLessThan(1);
  });

  it('save and reload after launching hardware: same state, same future', () => {
    const { g } = launched();
    const text = serialize(g.state, { gameVersion: '0.46.0', savedAt: 'x' });
    const b = new Game(deserialize(text));
    expect(b.state).toEqual(g.state);
    days(g, 30); days(b, 30);
    expect(JSON.stringify(b.state)).toBe(JSON.stringify(g.state));
  });
});

describe('the console market (D-187)', () => {
  it('while no new console exists, the established consoles keep exactly their audience', () => {
    const s = worldOnly(3, 8);
    expect((s.world.consoles ?? []).every((c) => c.owner === 'static')).toBe(true);
    for (const id of ['kubo', 'pip', 'nimbo', 'kubo2', 'pip2']) expect(staticPressure(s, id)).toBe(1);
  });

  it('a bad offer does not sell even without rivals (people can just not buy)', () => {
    const g = studio();
    const s = g.state;
    s.day = 400;
    const mk = (id: string, price: number) => ({ ...playerStats(s, design()), id, owner: 'player', maker: 'player', name: id, gen: 1, design: design(), price, royalty: 0.2, launchDay: 300, units: 0, stock: 0, weekly: [], earned: 0, spent: 0, thirdParty: 5, push: 0, share: 0 });
    const fair = marketShares(s, [mk('a', 199)]).a!;
    const dear = marketShares(s, [mk('a', 899)]).a!;
    expect(dear).toBeLessThan(fair * 0.3);
  });

  it('price, power and catalogue all matter (no single winning choice)', () => {
    const g = studio();
    const s = g.state;
    s.day = 2000;
    const base = { ...playerStats(s, design()), owner: 'player', maker: 'player', gen: 2, design: design(), royalty: 0.2, launchDay: 1500, units: 0, stock: 0, weekly: [], earned: 0, spent: 0, push: 0, share: 0 };
    const cheapWeak = { ...base, id: 'cheap', name: 'cheap', price: 149, power: base.power * 0.75, thirdParty: 8 };
    const dearStrong = { ...base, id: 'strong', name: 'strong', price: 379, power: base.power * 1.3, thirdParty: 8 };
    const u = marketShares(s, [cheapWeak, dearStrong]);
    // Each one wins somewhere: neither takes the whole market.
    expect(u.cheap!).toBeGreaterThan(0.2 * (u.cheap! + u.strong!));
    expect(u.strong!).toBeGreaterThan(0.2 * (u.cheap! + u.strong!));
    // More games make a console sell more.
    const rich = marketShares(s, [{ ...cheapWeak, thirdParty: 30 }, dearStrong]);
    expect(rich.cheap!).toBeGreaterThan(u.cheap!);
  });
});

describe('companies with hardware (D-188)', () => {
  it('the world does not wait: rivals launch consoles on their own, before the studio can', () => {
    const s = worldOnly(5, 16);
    const rivalsConsoles = (s.world.consoles ?? []).filter((c) => c.owner !== 'static' && c.owner !== 'player');
    expect(rivalsConsoles.length).toBeGreaterThan(0);
    expect(Math.min(...rivalsConsoles.map((c) => yearOf(c.launchDay)))).toBeLessThanOrEqual(15);
    // Each has its own identity (strategy): different positioning or format.
    const kinds = new Set(rivalsConsoles.map((c) => `${c.design!.positioning}-${c.design!.media}`));
    if (rivalsConsoles.length > 1) expect(kinds.size).toBeGreaterThan(1);
  });

  it('rivals evolve independently: generations come, flops make them careful or push them out', () => {
    let flops = 0, exits = 0, launches = 0;
    for (const seed of [5, 11, 23]) {
      const s = worldOnly(seed, 30);
      const dyn = (s.world.consoles ?? []).filter((c) => c.owner !== 'static');
      launches += dyn.length;
      flops += dyn.filter((c) => c.verdict === 'flop').length;
      exits += Object.values(s.world.makers ?? {}).filter((m) => m.out).length;
      // Thirty years on, the market is not empty (the established line has successors).
      expect(dyn.some((c) => c.endDay === undefined || c.endDay > s.day)).toBe(true);
      expect(new Set(dyn.map((c) => c.gen)).size).toBeGreaterThan(1);
    }
    expect(launches).toBeGreaterThan(15);
    expect(flops).toBeGreaterThan(0);
    expect(exits).toBeLessThan(15); // not everyone gives up
  });

  it('the rivals’ world is deterministic (same seed, same story)', () => {
    expect(JSON.stringify(worldOnly(7, 22).world.consoles)).toBe(JSON.stringify(worldOnly(7, 22).world.consoles));
  });
});

describe('the ecosystem (D-190)', () => {
  function withConsole(media: ConsoleDesign['media'] = 'disc') {
    const g = studio(13);
    g.dispatch({ type: 'start_console', design: design({ media }) });
    days(g, g.state.hardware!.project!.work + 8);
    return { g, c: liveConsoles(g.state)[0]! };
  }

  it('an exclusive on the studio’s own console: nobody pays for it, but its catalogue grows more', async () => {
    const { exclusivePay } = await import('../../src/sim/systems/platforms');
    const { catalogue } = await import('../../src/sim/systems/hardware');
    const { g, c } = withConsole();
    expect(exclusivePay(g.state, c.id, 'kart', 'small')).toBe(0);
    const before = catalogue(g.state, c);
    expect(g.dispatch({ type: 'start_project', name: 'Only', topicId: 'kart', size: 'small', focus: getTopic('kart').idealFocus, budget: 5000, days: 30, price: 9.99, platforms: [c.id] }).ok).toBe(true);
    for (let i = 0; i < 120 * 8 && !g.state.projects.find((p) => p.name === 'Only')!.result; i++) {
      if (g.state.pendingDecision) g.dispatch({ type: 'choose_option', decisionId: g.state.pendingDecision.id, optionId: g.state.pendingDecision.options[0]!.id });
      g.tick();
    }
    expect(catalogue(g.state, c)).toBeGreaterThanOrEqual(before + 3.9); // an exclusive counts as 4 games
  });

  it('own games pay no royalty on the studio’s console, only their copies (a cartridge costs more than a disc)', () => {
    const disc = withConsole('disc');
    const cart = withConsole('cartridge');
    expect(platformOf(disc.g.state, disc.c.id)!.licence).toBeLessThan(platformOf(cart.g.state, cart.c.id)!.licence);
    expect(platformOf(cart.g.state, cart.c.id)!.licence).toBeLessThan(0.2);
  });

  it('a rival console: its royalty is the licence, and its maker pays for an exclusive from its cash', async () => {
    const { exclusivePay } = await import('../../src/sim/systems/platforms');
    const s = worldOnly(5, 16);
    const rival = (s.world.consoles ?? []).find((c) => c.owner !== 'static' && (c.endDay === undefined || c.endDay > s.day))!;
    expect(rival).toBeTruthy();
    const d = platformOf(s, rival.id)!;
    expect(d.licence).toBeGreaterThanOrEqual(rival.royalty);
    expect(d.devkit).toBeGreaterThan(0);
    s.company.reputation = 60;
    expect(exclusivePay(s, rival.id, 'kart', 'medium')).toBeGreaterThanOrEqual(0);
  });

  it('a developer fund brings other studios’ games faster', () => {
    const a = withConsole();
    const b = withConsole();
    expect(b.g.dispatch({ type: 'dev_fund' }).ok).toBe(true);
    expect(b.g.dispatch({ type: 'dev_fund' }).ok).toBe(false); // once at a time
    days(a.g, 120); days(b.g, 120);
    expect(b.c.thirdParty).toBeGreaterThan(a.c.thirdParty * 1.3);
  });

  it('a price cut sells more units; retiring leaves unsold stock as a loss', () => {
    const a = withConsole();
    const b = withConsole();
    expect(b.g.dispatch({ type: 'set_console_price', consoleId: b.c.id, price: 179 }).ok).toBe(true);
    days(a.g, 60); days(b.g, 60);
    expect(b.c.units).toBeGreaterThan(a.c.units);
    expect(a.g.dispatch({ type: 'retire_console', consoleId: a.c.id }).ok).toBe(true);
    expect(a.c.stock).toBe(0);
    expect(availablePlatforms(a.g.state).some((x) => x.id === a.c.id)).toBe(false);
  });

  it('the designer starts from a design the studio can make, and its forecast follows the choices', () => {
    const g = studio();
    const d = defaultDesign(g.state, 'Uno');
    expect(consoleBlock(g.state, d)).toBeNull();
    const base = previewLaunch(g.state, d);
    expect(base.weekly).toBeGreaterThan(0);
    // Dearer sells less; below cost loses on every unit.
    expect(previewLaunch(g.state, { ...d, price: d.price * 2 }).weekly).toBeLessThan(base.weekly);
    expect(unitMargin(g.state, { ...d, price: 49 })).toBeLessThan(0);
    // Read-only: nothing in the state changed.
    const before = JSON.stringify(g.state);
    previewLaunch(g.state, d);
    expect(JSON.stringify(g.state)).toBe(before);
  });

  it('the hardware lab needs the research', () => {
    const g = studio();
    g.state.company.tech = {};
    const buy = () => g.dispatch({ type: 'buy_item', defId: 'hw_lab', x: 1, z: 1, rot: 0 });
    expect(buy()).toMatchObject({ ok: false, error: 'item_needs_tech' });
    g.state.company.tech = Object.fromEntries(ALL_HW.map((t) => [t, 1]));
    const r = buy();
    expect(r.ok || (r as { error: string }).error.startsWith('place_')).toBe(true);
  });

  it('HW7: a console keeps the generation it was designed in (not rebuilt with dearer parts at launch)', () => {
    const g = studio();
    // Designed a few months before the next generation begins; launched after it.
    const nextGen = 365 * 4 - 120; // year 5 (G2) starts at day 1460
    g.state.day = nextGen;
    const d = design({ price: 299 });
    const before = playerStats(g.state, d);
    g.dispatch({ type: 'start_console', design: d });
    days(g, g.state.hardware!.project!.work + 10);
    const c = liveConsoles(g.state)[0]!;
    expect(c.gen).toBe(before.gen);
    expect(c.unitCost).toBeLessThanOrEqual(before.unitCost); // parts only got cheaper meanwhile
  });

  it('HW7: in the red, the studio cannot pay for new units (only its stock sells); keeping it on sale still costs', () => {
    const g = studio();
    g.dispatch({ type: 'start_console', design: design() });
    days(g, g.state.hardware!.project!.work + 10);
    const c = liveConsoles(g.state)[0]!;
    days(g, 60); // the first run is sold by now
    g.state.company.money = -100_000;
    const units = c.units, stock = c.stock, spent = c.spent;
    days(g, 14);
    expect(c.units - units).toBeLessThanOrEqual(stock);
    expect(c.why).toBe('no_funds');
    expect(c.spent).toBeGreaterThan(spent); // the line's weekly cost goes on: retiring is the way out
  });

  it('HW7: an old console leaves the shops — the same console sells less in its ninth year than in its third', async () => {
    const { marketShares: shares } = await import('../../src/sim/systems/hardware');
    const g = studio();
    g.dispatch({ type: 'start_console', design: design() });
    days(g, g.state.hardware!.project!.work + 10);
    const c = liveConsoles(g.state)[0]!;
    // Alone on the market (no rivals to blame), even with more buyers every year.
    const at = (age: number) => shares({ ...g.state, day: c.launchDay + age * 365 } as GameState, [{ ...c }])[c.id]!;
    expect(at(8)).toBeLessThan(at(2) * 0.6);
  });

  it('HW7: technology marketing makes the launch campaign push further (no hollow technology)', () => {
    const run = (withTech: boolean) => {
      const g = studio();
      if (withTech) g.state.company.tech!.tech_marketing = 1;
      g.dispatch({ type: 'start_console', design: design() });
      days(g, g.state.hardware!.project!.work + 8); // the console launches on the week the work is done
      return liveConsoles(g.state)[0]!;
    };
    expect(run(true).push).toBeGreaterThan(run(false).push * 1.2);
  });
});
