import { it } from 'vitest';
import { getTopic } from '../../src/content/topics';
import { basePlan, playChoice, rankedTopics, type ChoiceStudio, type Start } from './choices';
import type { Game } from '../../src/sim/game';

/**
 * D-231: how much each choice made when creating a game changes the game — score, and the money a
 * fixed time after starting it. One choice moved at a time from a sensible base; paired seeds.
 * A report: prints, asserts nothing.
 * Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/choices.report.ts --silent=false
 * Studio: CHOICES_TEAM (3), CHOICES_SIZE (medium), CHOICES_DAYS (105), CHOICES_HORIZON (420);
 * CHOICES_SEEDS (12); CHOICES_ONLY=prefix,prefix to measure only some choices.
 */
const N = Number(process.env.CHOICES_SEEDS ?? 12);
const SEEDS = Array.from({ length: N }, (_, i) => 7300 + i);
const ST: ChoiceStudio = {
  team: Number(process.env.CHOICES_TEAM ?? 3),
  size: (process.env.CHOICES_SIZE ?? 'medium') as 'small' | 'medium',
  days: Number(process.env.CHOICES_DAYS ?? 105),
  horizon: Number(process.env.CHOICES_HORIZON ?? 420),
};
const BASE = (topicId?: string) => basePlan(ST, topicId);

interface Variant { name: string; make: (g: Game) => Start }
const VARIANTS: Variant[] = [
  { name: `base (space farm, ideal focus, ${BASE().price})`, make: () => BASE() },
  { name: 'focus off by 0.25', make: () => ({ ...BASE(), focus: getTopic('space-farm').idealFocus + 0.25 }) },
  { name: 'focus off by 0.5', make: () => ({ ...BASE(), focus: getTopic('space-farm').idealFocus + 0.5 }) },
  { name: 'topic: most wanted now', make: (g) => BASE(rankedTopics(g)[0]) },
  { name: 'price 14.99', make: () => ({ ...BASE(), price: 14.99 }) },
  { name: 'price 9.99', make: () => ({ ...BASE(), price: 9.99 }) },
  { name: 'audience: family', make: () => ({ ...BASE(), audience: 'family' }) },
  { name: 'audience: family, 14.99', make: () => ({ ...BASE(), audience: 'family', price: 14.99 }) },
  { name: 'audience: family, 9.99', make: () => ({ ...BASE(), audience: 'family', price: 9.99 }) },
  { name: 'audience: core', make: () => ({ ...BASE(), audience: 'core' }) },
  { name: 'direction: accessible', make: () => ({ ...BASE(), direction: 'accessible' }) },
  { name: 'direction: deep', make: () => ({ ...BASE(), direction: 'deep' }) },
  { name: 'direction: experimental', make: () => ({ ...BASE(), direction: 'experimental' }) },
  { name: 'core + deep', make: () => ({ ...BASE(), audience: 'core', direction: 'deep' }) },
  { name: 'family + accessible', make: () => ({ ...BASE(), audience: 'family', direction: 'accessible' }) },
  { name: '70 days', make: () => ({ ...BASE(), days: 70 }) },
  { name: '70 days, accessible', make: () => ({ ...BASE(), days: 70, direction: 'accessible' }) },
  { name: '70 days, deep', make: () => ({ ...BASE(), days: 70, direction: 'deep' }) },
  { name: '120 days', make: () => ({ ...BASE(), days: 120 }) },
  { name: '120 days, deep', make: () => ({ ...BASE(), days: 120, direction: 'deep' }) },
  { name: 'feature that fits (story)', make: () => ({ ...BASE(), features: ['story'] }) },
  { name: 'budget 1000', make: () => ({ ...BASE(), budget: 1000 }) },
  { name: 'budget 12000', make: () => ({ ...BASE(), budget: 12000 }) },
];

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const signed = (x: number, d: number) => `${x >= 0 ? '+' : ''}${x.toFixed(d)}`;

it('creation choices', () => {
  console.log(`\n== D-231 CREATION CHOICES — ${N} seeds, money ${ST.horizon} days after starting (team of ${ST.team}, ${ST.size} game, ${ST.days} days)`);
  console.log('choice'.padEnd(40), 'score'.padStart(6), 'Δscore'.padStart(7), 'money'.padStart(9), 'Δmoney'.padStart(9), 'units'.padStart(8), 'n');
  let base: { score: number; money: number } | null = null;
  const only = process.env.CHOICES_ONLY?.split(',');
  for (const v of VARIANTS.filter((x, i) => i === 0 || !only || only.some((o) => x.name.startsWith(o)))) {
    const rows = SEEDS.map((sd) => playChoice(sd, ST, v.make, (e) => { if (sd === SEEDS[0]) console.log('  ✗', v.name, e); })).filter((x): x is NonNullable<typeof x> => !!x);
    const score = mean(rows.map((r) => r.score)), money = mean(rows.map((r) => r.money)), units = mean(rows.map((r) => r.units));
    base ??= { score, money };
    console.log(v.name.padEnd(40), score.toFixed(2).padStart(6), signed(score - base.score, 2).padStart(7), money.toFixed(0).padStart(9), signed(money - base.money, 0).padStart(9), units.toFixed(0).padStart(8), rows.length);
  }
}, 3_600_000);
