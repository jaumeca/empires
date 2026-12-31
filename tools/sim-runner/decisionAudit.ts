import type { Command } from '../../src/sim/commands';
import { Game } from '../../src/sim/game';
import { MOMENT_DEFAULTS } from '../../src/sim/autoplay';
import type { Empirian, GameState, PendingDecision } from '../../src/sim/model/state';
import { createNewGame, DEFAULT_APPEARANCE, getProject } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { fundBlock, pitchRead } from '../../src/sim/systems/label';
import { harmony } from '../../src/sim/systems/relations';
import { autoplayCareer } from '../../src/sim/autoplay';

/**
 * 0.45.0 (A5 + E4): automatic detector of hollow and dominant decisions.
 *
 * For every scenario and seed it plays one game with neutral answers and notes
 * which decisions the game actually asked. Then, for each decision kind asked,
 * it replays the SAME seed once per option (only that answer changes), so each
 * comparison is paired: same world, same luck, one different choice.
 *
 * Verdicts per (scenario, decision):
 * - `unreached`  the scenario never asked it (not an error: other scenarios may);
 * - `hollow`     every option leaves every measured outcome practically equal;
 * - `duplicate`  at least two options are practically equal (the others differ);
 * - `dominant`   one option is at least as good as every other on EVERY outcome
 *                and clearly better on one, consistently across seeds;
 * - `tradeoff`   options win on different outcomes (the healthy case).
 *
 * Outcomes are many on purpose (money, score, bugs, team energy and morale,
 * reputation, time to launch, debt, ideas for later, community): an option
 * that costs money but leaves a happier team or a saved idea is a trade-off,
 * not a dominated choice. That is how false positives are avoided.
 *
 * The detector only measures and reports. It never changes the game's balance.
 */

export interface Metrics {
  /** Money at the end (the audited game, its sales and the follow-up game) minus money at the start. */
  profit: number;
  /** The audited game's score. */
  score: number;
  /** The next game's score: what the decision left behind (ideas, debt, a solid base, morale…). */
  next: number;
  /** Bugs the audited game shipped with. */
  bugs: number;
  /** Team energy and morale when the audited game came out. */
  energy: number;
  morale: number;
  /** Reputation gained by the end. */
  reputation: number;
  /** Days the audited game took. */
  days: number;
  /** Technical debt left when the audited game came out. */
  debt: number;
  /** Ideas still saved for later at the end. */
  ideas: number;
  /** Community mood at the end. */
  community: number;
  /** The team's skills at the end (mean of each person's skill total): training and growth. */
  skill: number;
  /** How well the team gets on at the end (relations harmony, ≈1 ± 0.05). */
  harmony: number;
}
export type MetricKey = keyof Metrics;

/** Direction and tolerance (below it two results count as equal). */
export const METRICS: { key: MetricKey; better: 'higher' | 'lower'; tol: (base: number) => number }[] = [
  { key: 'profit', better: 'higher', tol: (b) => Math.max(200, Math.abs(b) * 0.01) },
  { key: 'score', better: 'higher', tol: () => 0.03 },
  { key: 'next', better: 'higher', tol: () => 0.03 },
  { key: 'bugs', better: 'lower', tol: () => 0.15 },
  { key: 'energy', better: 'higher', tol: () => 1 },
  { key: 'morale', better: 'higher', tol: () => 1 },
  { key: 'reputation', better: 'higher', tol: () => 0.3 },
  { key: 'days', better: 'lower', tol: () => 0.5 },
  { key: 'debt', better: 'lower', tol: () => 0.5 },
  { key: 'ideas', better: 'higher', tol: () => 0.05 },
  { key: 'community', better: 'higher', tol: () => 0.5 },
  { key: 'skill', better: 'higher', tol: () => 0.02 },
  { key: 'harmony', better: 'higher', tol: () => 0.001 },
];

/** Fewer seeds than this that reach a decision: no verdict (too little evidence). */
export const MIN_SEEDS = 3;

export interface Scenario {
  id: string;
  label: string;
  /** A ready studio and the command that starts the game to audit. */
  prepare(seed: number): { game: Game; start: Command };
  /** Weeks of sales after the follow-up game comes out (default 8). */
  weeksAfter?: number;
  /**
   * 0.45.0: the studio publishes the audited game this many days after it enters polish, whatever
   * the date says (a player who ships when it is ready). Without it, it comes out on the date, so
   * time saved or spent is invisible when the date is generous.
   */
  shipAfterPolish?: number;
}

export type Overrides = Partial<Record<PendingDecision['kind'], string>>;

export interface Offer { options: string[]; count: number }

export interface Play { metrics: Metrics; offered: Map<string, Offer> }

/** The neutral answer to a decision nobody is auditing. */
function neutral(d: PendingDecision): string {
  if (d.kind === 'big_idea') return 'keep';
  if (d.kind === 'deadline') return 'release';
  if (d.kind === 'super_crossroads') return 'hold';
  const def = MOMENT_DEFAULTS[d.kind];
  if (def && d.options.some((o) => o.id === def)) return def;
  return d.options.find((o) => ['keep', 'hold', 'carry_on', 'skip', 'decline'].includes(o.id))?.id ?? d.options[0]!.id;
}

function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

/** The game a decision belongs to (moments carry it; events keep it in their context). */
const target = (d: PendingDecision): string | undefined => d.projectId ?? (typeof d.context?.projectId === 'string' && d.context.projectId ? d.context.projectId : undefined);

/**
 * Plays the scenario for one seed: the audited game, a week of rest, then an
 * ordinary small follow-up game (to measure what the decision left behind)
 * and its first weeks of sales. `overrides` answer only the audited game's
 * decisions; everything else gets the neutral answer.
 */
export function playScenario(sc: Scenario, seed: number, overrides: Overrides = {}): Play {
  const { game, start } = sc.prepare(seed);
  const s = game.state;
  const startMoney = s.company.money;
  const startRep = s.company.reputation;
  const res = game.dispatch(start);
  if (!res.ok) throw new Error(`${sc.id}: start failed (${res.error})`);
  const pid = s.activeProjectId!;
  const startDay = s.day;
  const offered = new Map<string, Offer>();
  let followUp: string | null = null;
  const answer = (d: PendingDecision) => {
    const t = target(d);
    const audited = t ? t === pid : followUp === null;
    if (audited) {
      const o = offered.get(d.kind);
      if (o) o.count++;
      else offered.set(d.kind, { options: d.options.map((x) => x.id), count: 1 });
    }
    const p = getProject(game.state, t ?? pid) ?? getProject(game.state, pid)!;
    let id = (audited ? overrides[d.kind] : undefined) ?? neutral(d);
    if (!d.options.some((x) => x.id === id)) id = neutral(d);
    // At most two extensions (as a player would), then the game comes out.
    if (d.kind === 'deadline' && id.startsWith('extend') && p.decisionsTaken.filter((x) => x.startsWith('deadline:extend')).length >= 2) id = 'release';
    if (d.kind === 'deadline' && id === 'release' && p.id === pid) shipped = p.bugs.hidden + p.bugs.known;
    const r = game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: id });
    if (!r.ok) throw new Error(`${sc.id}: ${d.kind}:${id} failed (${r.error})`);
  };
  const hr = () => {
    for (const e of game.state.empirians) if (e.hr?.ask) game.dispatch({ type: 'answer_request', empirianId: e.id, answer: 'accept' });
  };
  let shipped = 0;
  let polishSince = -1;
  /** Plays a game until it is out (publishing a week late if the studio chose to wait). */
  const playUntilOut = (id: string) => {
    for (let guard = 0; guard < 60000; guard++) {
      const d = game.state.pendingDecision;
      if (d) { answer(d); continue; }
      const p = getProject(game.state, id)!;
      if (p.phase === 'released') return;
      if (id === pid && sc.shipAfterPolish !== undefined && p.phase === 'polish') {
        if (polishSince < 0) polishSince = game.state.day;
        if (game.state.day >= polishSince + sc.shipAfterPolish) {
          shipped = p.bugs.hidden + p.bugs.known;
          game.dispatch({ type: 'release', projectId: id });
          continue;
        }
      }
      if (p.openEndedSince !== undefined && game.state.day >= p.openEndedSince + 7) {
        if (id === pid) shipped = p.bugs.hidden + p.bugs.known;
        game.dispatch({ type: 'release', projectId: id });
        continue;
      }
      hr();
      game.tick();
    }
    throw new Error(`${sc.id}: the game never came out`);
  };
  const days = (n: number) => {
    for (let i = 0; i < n * 8; i++) {
      const d = game.state.pendingDecision;
      if (d) answer(d);
      else { hr(); game.tick(); }
    }
  };
  playUntilOut(pid);
  const releaseDay = game.state.day;
  const team = game.state.empirians;
  const energy = mean(team.map((e) => e.energy));
  const morale = mean(team.map((e) => e.morale));
  const debt = s.company.techDebt ?? 0;
  days(7);
  const next = game.dispatch({ type: 'start_project', name: 'Next', topicId: 'kart', size: 'small', focus: 0.3, budget: Math.max(0, Math.min(1500, Math.floor(s.company.money))), days: 42, price: 9.99 });
  if (!next.ok) throw new Error(`${sc.id}: follow-up failed (${next.error})`);
  followUp = s.activeProjectId!;
  playUntilOut(followUp);
  days((sc.weeksAfter ?? 8) * 7);
  const c = game.state.company;
  return {
    offered,
    metrics: {
      profit: c.money - startMoney,
      score: getProject(game.state, pid)!.result?.averageScore ?? 0,
      next: getProject(game.state, followUp)!.result?.averageScore ?? 0,
      bugs: shipped,
      energy,
      morale,
      reputation: c.reputation - startRep,
      days: releaseDay - startDay,
      debt,
      ideas: (c.savedIdeas?.length ?? 0) + (c.inspirations?.length ?? 0) + (c.solidBase ? 1 : 0),
      community: c.community?.mood ?? 0,
      skill: mean(game.state.empirians.map((e) => e.skills.tech + e.skills.design + e.skills.creativity + e.skills.management)),
      harmony: harmony(game.state),
    },
  };
}

export type Verdict = 'unreached' | 'insufficient' | 'hollow' | 'duplicate' | 'dominant' | 'tradeoff';

export interface OptionStats { option: string; mean: Metrics }

export interface Finding {
  scenario: string;
  kind: string;
  seeds: number;
  verdict: Verdict;
  options: OptionStats[];
  /** The option that dominates (verdict dominant). */
  dominant?: string;
  /** Pairs of options with practically equal results. */
  equal: [string, string][];
  /** Options beaten on every outcome by another one, with who beats them. */
  dominated: { option: string; by: string }[];
}

const meanMetrics = (ms: Metrics[]): Metrics => Object.fromEntries(METRICS.map(({ key }) => [key, mean(ms.map((m) => m[key]))])) as unknown as Metrics;

/** Signed advantage of a over b on one metric (positive = a is better). */
const adv = (key: MetricKey, a: number, b: number) => (METRICS.find((m) => m.key === key)!.better === 'higher' ? a - b : b - a);

/**
 * Classifies one decision from paired runs: runs[option][i] is seed i with that answer.
 * Pure: unit-tested with synthetic data.
 */
export function classify(scenario: string, kind: string, runs: Record<string, Metrics[]>): Finding {
  const options = Object.keys(runs);
  const n = Math.min(...options.map((o) => runs[o]!.length));
  const stats = options.map((o) => ({ option: o, mean: meanMetrics(runs[o]!.slice(0, n)) }));
  const base: Metrics = meanMetrics(options.flatMap((o) => runs[o]!.slice(0, n)));
  const tol = (key: MetricKey) => METRICS.find((m) => m.key === key)!.tol(base[key]);
  if (n === 0 || options.length < 2) return { scenario, kind, seeds: n, verdict: 'unreached', options: stats, equal: [], dominated: [] };
  if (n < MIN_SEEDS) return { scenario, kind, seeds: n, verdict: 'insufficient', options: stats, equal: [], dominated: [] };
  // Equal: on every metric, the paired differences average (in absolute value) below the tolerance.
  const equalPair = (a: string, b: string) => METRICS.every(({ key }) => mean(Array.from({ length: n }, (_, i) => Math.abs(runs[a]![i]![key] - runs[b]![i]![key]))) <= tol(key));
  // a beats b on every outcome (within tolerance), clearly on one, and wins most seeds on its best metric.
  const dominates = (a: string, b: string) => {
    const A = stats.find((s) => s.option === a)!.mean, B = stats.find((s) => s.option === b)!.mean;
    if (!METRICS.every(({ key }) => adv(key, A[key], B[key]) >= -tol(key))) return false;
    const clear = METRICS.filter(({ key }) => adv(key, A[key], B[key]) > tol(key));
    if (!clear.length) return false;
    return clear.some(({ key }) => Array.from({ length: n }, (_, i) => adv(key, runs[a]![i]![key], runs[b]![i]![key]) > 0).filter(Boolean).length >= Math.ceil(n * 0.7));
  };
  const equal: [string, string][] = [];
  for (let i = 0; i < options.length; i++) for (let j = i + 1; j < options.length; j++) if (equalPair(options[i]!, options[j]!)) equal.push([options[i]!, options[j]!]);
  const totalPairs = (options.length * (options.length - 1)) / 2;
  const dominated: { option: string; by: string }[] = [];
  for (const b of options) {
    const by = options.find((a) => a !== b && dominates(a, b));
    if (by) dominated.push({ option: b, by });
  }
  let verdict: Verdict = 'tradeoff';
  let dominant: string | undefined;
  if (equal.length === totalPairs) verdict = 'hollow';
  else {
    dominant = options.find((a) => options.every((b) => b === a || dominates(a, b)));
    if (dominant) verdict = 'dominant';
    else if (equal.length) verdict = 'duplicate';
  }
  return { scenario, kind, seeds: n, verdict, options: stats, dominant, equal, dominated };
}

/** Audits every decision a scenario asks, over these seeds. */
export function auditScenario(sc: Scenario, seeds: number[], only?: string[]): Finding[] {
  const baseline = seeds.map((seed) => ({ seed, play: playScenario(sc, seed) }));
  const kinds = new Map<string, Set<string>>();
  for (const { play } of baseline) for (const [k, o] of play.offered) { const set = kinds.get(k) ?? new Set<string>(); o.options.forEach((x) => set.add(x)); kinds.set(k, set); }
  const out: Finding[] = [];
  for (const [kind, opts] of kinds) {
    if (only && !only.includes(kind)) continue;
    const asked = baseline.filter((b) => b.play.offered.has(kind)).map((b) => b.seed);
    const runs: Record<string, Metrics[]> = {};
    for (const o of opts) runs[o] = asked.map((seed) => playScenario(sc, seed, { [kind]: o } as Overrides).metrics);
    out.push(classify(sc.id, kind, runs));
  }
  return out;
}

// ------------------------------------------------------------ scenarios

function studio(seed: number, opts: { team?: number; money?: number; all?: boolean; hq?: boolean; superTool?: boolean } = {}): Game {
  const g = new Game(createNewGame(seed));
  g.dispatch({ type: 'setup_founder', name: 'Audit', companyName: 'Audit Studio', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  if (opts.all) unlockAll(g.state);
  if (opts.money !== undefined) g.state.company.money = opts.money;
  if (opts.hq) g.state.office.size = 'hq';
  if (opts.superTool) (g.state.company.tech ??= {}).superproduction = 1;
  const f = g.state.empirians[0]!;
  for (let i = 1; i < (opts.team ?? 1); i++) {
    const c = JSON.parse(JSON.stringify(f)) as Empirian;
    g.state.empirians.push({ ...c, id: `E-a${i}`, name: `A${i}`, hiredDay: 1, salary: 400 });
  }
  return g;
}

const game = (o: { size: 'small' | 'medium' | 'large'; days: number; budget?: number; topic?: string; price?: number; features?: string[]; big?: unknown }): Command =>
  ({ type: 'start_project', name: 'Audit', topicId: o.topic ?? 'space-farm', size: o.size, focus: 0.35, budget: o.budget ?? 1500, days: o.days, price: o.price ?? 9.99, ...(o.features ? { features: o.features } : {}), ...(o.big ? { big: o.big } : {}) }) as Command;

/** A founder with a record: four small games out, then a quiet wait until the Expo season (day ~170). */
function veteran(seed: number): Game {
  const { game: g } = autoplayCareer(seed, 4, (i) => ({ topicId: ['kart', 'pirates', 'cat-puzzle', 'space-farm'][i % 4], days: 42 }));
  g.dispatch({ type: 'tutorial', action: 'skip' });
  for (let guard = 0; guard < 400 * 8 && (g.state.day % 365) < 170; guard++) {
    const d = g.state.pendingDecision;
    if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: neutral(d) });
    else g.tick();
  }
  return g;
}

/** G4 (D-235): a studio with one game out (the trade-off moments come from the second game on), then shaped like `studio`. */
function seasoned(seed: number, opts: { team?: number; money?: number } = {}): Game {
  const { game: g } = autoplayCareer(seed, 1, () => ({ topicId: 'cooking', days: 35 }));
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.topicsOpened = [...new Set([...(g.state.company.topicsOpened ?? []), 'pirates', 'robots', 'dragons'])];
  if (opts.money !== undefined) g.state.company.money = opts.money;
  const f = g.state.empirians[0]!;
  for (let i = 1; i < (opts.team ?? 1); i++) {
    const c = JSON.parse(JSON.stringify(f)) as Empirian;
    g.state.empirians.push({ ...c, id: `E-a${i}`, name: `A${i}`, hiredDay: 1, salary: 400 });
  }
  return g;
}

/** Switches the game to crunch right after it starts (a rushed founder). */
function crunchAfterStart(g: Game): Game {
  const orig = g.dispatch.bind(g);
  g.dispatch = ((c: Command) => {
    const r = orig(c);
    if (c.type === 'start_project' && r.ok) orig({ type: 'adjust_project', pace: 'crunch' });
    return r;
  }) as typeof g.dispatch;
  return g;
}

/** The scenarios that reach the decisions of the game (each one tilts the context). */
export const SCENARIOS: Scenario[] = [
  { id: 'solo-small-rushed', label: 'founder alone, small game, 28 days', prepare: (seed) => ({ game: studio(seed), start: game({ size: 'small', days: 28 }) }) },
  { id: 'solo-small', label: 'founder alone, small game, 42 days', prepare: (seed) => ({ game: studio(seed), start: game({ size: 'small', days: 42 }) }) },
  { id: 'solo-small-crunch', label: 'founder alone, small game, 42 days in crunch', prepare: (seed) => ({ game: crunchAfterStart(studio(seed)), start: game({ size: 'small', days: 42 }) }) },
  { id: 'solo-medium-rushed', label: 'founder alone, medium game with two features, 70 days', prepare: (seed) => ({ game: studio(seed, { all: true, money: 40000 }), start: game({ size: 'medium', days: 70, budget: 3000, features: ['story', 'customization'] }) }) },
  { id: 'team-medium', label: 'team of 4, medium game with two features, 98 days', prepare: (seed) => ({ game: studio(seed, { all: true, team: 4, money: 80000 }), start: game({ size: 'medium', days: 98, budget: 4000, topic: 'robots', features: ['story', 'customization'] }) }) },
  { id: 'team-large', label: 'team of 5, big production, 200 days', prepare: (seed) => ({ game: studio(seed, { all: true, team: 5, money: 400000 }), start: game({ size: 'large', days: 200, budget: 60000, topic: 'pirates', price: 29.99, big: { visuals: 'standard', qa: false, campaign: 0 } }) }) },
  { id: 'prototype', label: 'founder alone, medium game prototyped first with two features, 105 days', prepare: (seed) => ({ game: studio(seed, { all: true, money: 60000 }), start: { ...game({ size: 'medium', days: 105, budget: 3000, topic: 'robots', features: ['story', 'customization'] }), prototype: true } as Command }) },
  { id: 'direction-deep', label: 'team of 3, medium game with a deep creative direction, 105 days', prepare: (seed) => ({ game: studio(seed, { all: true, team: 3, money: 60000 }), start: { ...game({ size: 'medium', days: 105, budget: 3000, topic: 'pirates' }), direction: 'deep' } as Command }) },
  { id: 'team-ready', label: 'team of 3, medium game with a deep direction, 105 days, published a week into polish', shipAfterPolish: 7, prepare: (seed) => ({ game: studio(seed, { all: true, team: 3, money: 60000 }), start: { ...game({ size: 'medium', days: 105, budget: 3000, topic: 'pirates' }), direction: 'deep' } as Command }) },
  { id: 'direction-experimental', label: 'team of 3, medium game with an experimental direction, 105 days', prepare: (seed) => ({ game: studio(seed, { all: true, team: 3, money: 60000 }), start: { ...game({ size: 'medium', days: 105, budget: 3000, topic: 'robots' }), direction: 'experimental' } as Command }) },
  // G4 (D-235): games after the first one, where the trade-offs are asked.
  { id: 'record-team-pirates', label: 'team of 4 with a game out, medium pirates game, 98 days', prepare: (seed) => ({ game: seasoned(seed, { team: 4, money: 80000 }), start: game({ size: 'medium', days: 98, budget: 4000, topic: 'pirates' }) }) },
  { id: 'record-team-robots', label: 'team of 3 with a game out, medium robots game, 84 days', prepare: (seed) => ({ game: seasoned(seed, { team: 3, money: 60000 }), start: game({ size: 'medium', days: 84, budget: 6000, topic: 'robots' }) }) },
  { id: 'record-solo-tight', label: 'founder with a game out, small game on a tight budget, 35 days', prepare: (seed) => ({ game: seasoned(seed, { money: 6000 }), start: game({ size: 'small', days: 35, budget: 500, topic: 'cooking' }) }) },
  { id: 'veteran', label: 'founder after four small games, a fifth one around the Expo', prepare: (seed) => ({ game: veteran(seed), start: game({ size: 'small', days: 42, topic: 'cooking' }) }) },
  { id: 'super', label: 'team of 8 at HQ, superproduction 300 000 €, 300 days', prepare: (seed) => ({ game: studio(seed, { all: true, team: 8, money: 3_000_000, hq: true, superTool: true }), start: game({ size: 'large', days: 300, budget: 300000, topic: 'pirates', price: 39.99, big: { visuals: 'standard', qa: false, campaign: 0, super: true } }) }) },
];

/** Folds the per-scenario findings into one verdict per decision kind. */
export interface Summary { kind: string; reached: string[]; verdicts: Record<string, Verdict>; overall: 'unreached' | 'hollow' | 'always-dominant' | 'contextual' | 'tradeoff' | 'duplicate'; dominantEverywhere?: string }

export function summarize(findings: Finding[], allKinds: readonly string[]): Summary[] {
  return allKinds.map((kind) => {
    const fs = findings.filter((f) => f.kind === kind && f.verdict !== 'unreached' && f.verdict !== 'insufficient');
    const verdicts = Object.fromEntries(fs.map((f) => [f.scenario, f.verdict])) as Record<string, Verdict>;
    if (!fs.length) return { kind, reached: [], verdicts, overall: 'unreached' as const };
    if (fs.every((f) => f.verdict === 'hollow')) return { kind, reached: fs.map((f) => f.scenario), verdicts, overall: 'hollow' as const };
    const doms = fs.map((f) => f.dominant);
    if (doms.every((d) => d && d === doms[0])) return { kind, reached: fs.map((f) => f.scenario), verdicts, overall: 'always-dominant' as const, dominantEverywhere: doms[0] };
    if (doms.some((d) => d)) return { kind, reached: fs.map((f) => f.scenario), verdicts, overall: 'contextual' as const };
    if (fs.some((f) => f.verdict === 'duplicate')) return { kind, reached: fs.map((f) => f.scenario), verdicts, overall: 'duplicate' as const };
    return { kind, reached: fs.map((f) => f.scenario), verdicts, overall: 'tradeoff' as const };
  });
}

/** Every decision kind the game can ask (kept in step with PendingDecision['kind']). */
export const ALL_DECISION_KINDS: readonly PendingDecision['kind'][] = [
  'big_idea', 'deadline', 'exhausted', 'running_late', 'polish_plan', 'feature_trouble', 'prototype_result', 'streamer_preview', 'rival_similar', 'critical_bug', 'unexpected_idea',
  'tech_shortcut', 'debt_review', 'scope_idea', 'team_idea', 'contract_change', 'game_fair', 'influential_review', 'team_debate', 'training_request', 'office_or_project', 'old_game_revival', 'expo', 'vision_test', 'super_crossroads',
  'focus_split', 'final_stretch',
];

/** A plain-text table of the findings (the reproducible report). */
export function formatFindings(findings: Finding[]): string {
  const lines: string[] = [];
  for (const f of findings) {
    if (f.verdict === 'unreached') continue;
    if (f.verdict === 'insufficient') { lines.push(`[INSUFFICIENT] ${f.scenario} · ${f.kind} (${f.seeds} seed${f.seeds === 1 ? '' : 's'}: no verdict)`); continue; }
    lines.push(`[${f.verdict.toUpperCase()}${f.dominant ? `: ${f.dominant}` : ''}] ${f.scenario} · ${f.kind} (${f.seeds} seeds)`);
    for (const o of f.options) {
      const m = o.mean;
      lines.push(`   ${o.option.padEnd(14)} profit ${m.profit.toFixed(0).padStart(8)}  score ${m.score.toFixed(2)}  next ${m.next.toFixed(2)}  bugs ${m.bugs.toFixed(1).padStart(4)}  energy ${m.energy.toFixed(0).padStart(3)}  morale ${m.morale.toFixed(0).padStart(3)}  rep ${m.reputation.toFixed(1).padStart(5)}  days ${m.days.toFixed(0).padStart(4)}  debt ${m.debt.toFixed(1)}  ideas ${m.ideas.toFixed(2)}  community ${m.community.toFixed(0)}  skill ${m.skill.toFixed(2)}  harmony ${m.harmony.toFixed(3)}`);
    }
    if (f.equal.length) lines.push(`   equal: ${f.equal.map((p) => p.join('=')).join(', ')}`);
    if (f.dominated.length) lines.push(`   dominated: ${f.dominated.map((d) => `${d.option} (by ${d.by})`).join(', ')}`);
  }
  return lines.join('\n');
}

export type { GameState };

// ------------------------------------------------------------ the indie label (a career choice)

/**
 * The indie label is not a question the game asks: it is a standing policy
 * (fund every pitch, only the promising ones, or none). It opens late in a
 * career, which is why one-year reports never reached it (LB = LE = TN there).
 * Here a studio with a record — two games in each of two genres, the label
 * open — runs it for two years with each policy, on the same seeds.
 */
export type LabelPolicy = 'none' | 'blind' | 'expert';

export function playLabel(seed: number, policy: LabelPolicy, days = 730): Metrics {
  const { game: g } = autoplayCareer(seed, 4, (i) => ({ topicId: ['kart', 'pirates'][i % 2], days: 42 }));
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = Math.max(g.state.company.money, 400000);
  const s = g.state;
  const startMoney = s.company.money;
  const startRep = s.company.reputation;
  const end = s.day + days;
  while (s.day < end) {
    const d = s.pendingDecision;
    if (d) { g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: neutral(d) }); continue; }
    if (policy !== 'none' && s.tick % 8 === 0) {
      const pick = (s.company.label?.pitches ?? []).find((x) => !fundBlock(s, x.id) && s.company.money > x.ask + 50000 && (policy === 'blind' || pitchRead(s, x) === 'promising'));
      if (pick) g.dispatch({ type: 'label_fund', pitchId: pick.id });
    }
    g.tick();
  }
  return {
    profit: s.company.money - startMoney, score: 0, next: 0, bugs: 0, energy: 0, morale: 0,
    reputation: s.company.reputation - startRep, days: 0, debt: 0, ideas: 0, community: s.company.community?.mood ?? 0, skill: 0, harmony: 0,
  };
}

export function auditLabel(seeds: number[]): Finding {
  const runs: Record<string, Metrics[]> = {};
  for (const policy of ['none', 'blind', 'expert'] as LabelPolicy[]) runs[policy] = seeds.map((seed) => playLabel(seed, policy));
  return classify('label-2y', 'indie_label', runs);
}
