/**
 * D-221: keeping a team costs money, but a few early hires or an average studio no longer
 * spiral into debt they cannot climb out of. Headless and deterministic (tools/sim-runner/staffcost.ts;
 * the full measurement is tools/sim-runner/staffcost.report.ts, docs/ECONOMIA.md §5.9).
 */
import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import type { Empirian } from '../../src/sim/model/state';
import { marketSalary } from '../../src/sim/systems/team';
import { mean } from '../../tools/sim-runner/careers';
import { STAFF_SCENARIOS, staffRun } from '../../tools/sim-runner/staffcost';

const SEEDS = [2100, 2101, 2102];
// Q-017 (31-12): the average studio on 12 seeds: its payroll share in year 5 goes from 0.52 to 0.71 per seed.
const SEEDS12 = Array.from({ length: 12 }, (_, i) => 2100 + i);
const scenario = (id: string) => STAFF_SCENARIOS.find((x) => x.id === id)!.st;

describe('D-221 staff cost: the salary scale', () => {
  const g = new Game(createNewGame(1));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  const s = g.state;
  const person = (level: number): Empirian => ({ ...structuredClone(s.empirians[0]!), id: `E-${level}`, skills: { tech: level, design: level, creativity: 4, management: 3 } });

  it('skill still sets the pay: a level-7 person costs well over twice a level-3 one', () => {
    s.company.reputation = 0;
    const junior = marketSalary(s, person(3)), mid = marketSalary(s, person(5)), senior = marketSalary(s, person(7));
    expect(junior).toBeLessThan(mid);
    expect(mid).toBeLessThan(senior);
    expect(senior / junior).toBeGreaterThan(2.5);
    // Moderate, not a giveaway: a level-5 hire in year 1 still costs about 28 000 € a year.
    expect(mid * 52).toBeGreaterThan(25000);
    expect(mid * 52).toBeLessThan(32000);
  });

  it('a famous studio still pays more, but not 80 % more (D-221: +55 % at most)', () => {
    s.company.reputation = 0;
    const unknown = marketSalary(s, person(5));
    s.company.reputation = 100;
    const famous = marketSalary(s, person(5));
    expect(famous / unknown).toBeGreaterThan(1.4);
    expect(famous / unknown).toBeLessThan(1.6);
  });
});

describe('D-221 staff cost: five-year studios', () => {
  it('three hires right away: a short dip into the red, then out of it (never a spiral)', () => {
    const rs = SEEDS.map((sd) => staffRun(sd, scenario('TMP'), 2));
    for (const r of rs) {
      expect(r.r.minMoney).toBeGreaterThan(-7000); // with the old salaries two of these seeds went below
      expect(r.at[1]!).toBeGreaterThan(200000);
    }
    // Hiring early still weighs: the first year's payroll is a big share of what comes in.
    expect(mean(rs.map((r) => r.sal[0]! / r.inc[0]!))).toBeGreaterThan(0.25);
  }, 120000);

  it('an average studio with five people is not ruined, but it is not rich either', () => {
    const avg = SEEDS12.map((sd) => staffRun(sd, scenario('MD5'), 5));
    const good = SEEDS12.map((sd) => staffRun(sd, scenario('MED'), 5));
    for (const r of avg) {
      expect(r.endRed).toBe(false); // with the old salaries one of these seeds ended five years in the red
      expect(r.r.money).toBeGreaterThan(0);
      // The team is the studio's big cost: over half of what an average studio earns, every time…
      expect(r.sal[4]! / r.inc[4]!).toBeGreaterThan(0.5);
    }
    // …and well over half on average (0.62 on 0.52.0, 0.63 on 0.51.0; 0.6 per seed was true on 3 seeds only).
    expect(mean(avg.map((r) => r.sal[4]! / r.inc[4]!))).toBeGreaterThan(0.58);
    // Not automatically profitable: the same team, well used, earns many times more.
    expect(mean(avg.map((r) => r.r.money))).toBeLessThan(0.15 * mean(good.map((r) => r.r.money)));
  }, 600000);

  it('a studio in the red for its mistakes can still climb out by changing course', () => {
    for (const sd of SEEDS) {
      const r = staffRun(sd, scenario('DEU'), 5);
      expect(r.redDays).toBeGreaterThan(0); // the mistakes still cost
      expect(r.endRed).toBe(false);
      expect(r.at[4]!).toBeGreaterThan(3 * r.at[1]!);
    }
  }, 120000);
});
