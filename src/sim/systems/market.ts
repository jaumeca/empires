import { crewRelease } from './crew';
import { lapseActivity } from './activities';
import { noteWeekRevenue } from './salesBoard';
import { familyBonus, knowWeek, specialtyReach } from './knowhow';
import { licensingWeek } from './engine';
import { formulaFatigue, famePar, sizeAudience, techBar } from './economy';
import { EC } from '../ecConfig';
import { hardwareWeek } from './hardware';
import { stageWeek, techGenWeek } from './techgen';
import { territoriesWeek } from './distribution';
import { commissionRelease } from './commissions';
import { superPriceBonus, superReach } from './superproduction';
import { book } from './finance';
import { techUnlock } from './research';
import { dealAtRelease, publisherCut } from './deals';
import { launchReach, netShare, storeKeep, platformsAtRelease, platformsWeek, tailReach } from './platforms';
import { communityBuyers, communityJoin, communityRelease, communityWeek, fansWeekEnd } from './community';
import { activeFeatures, featureCeiling, featureReach, hashUnit, misfitFeatures } from './features';
import { relationsRelease } from './relations';
import { bugTolerance, fameRelease, fameWeek } from './reputation';
import { ambitionVerdict, indieSpark } from './ambition';
import { carryDebt, debtCeiling, debtLevel, debtOf } from './debt';
import { SIM_CONFIG } from '../config';
import type { EventSink } from '../core/events';
import { entriesFor, record } from '../core/ledger';
import { nextRange } from '../core/rng';
import type { Empirian, GameState, Project, Review, TextRef } from '../model/state';
import { BASE_TOPICS, getTopic, TOPICS } from '../../content/topics';
import { compactHistory } from './history';
import { demandFactor, worldWeek } from './world';
import { gainXp } from './progression';
import { rememberSequel, sequelReach, sequelVerdict } from './sequels';
import { subsidiariesWeek } from './acquisitions';
import { promiseRelease } from './marketing';
import { aspectProfile, balanceTilts, criticTilts, writeReviews } from './reviews';
import { cultTail, identityPrice, identityReach, identityTail, identityVerdict } from './identity';
import { CRITIC_BAR, eraReach, eraWeek, industryMaturity } from './industry';
import { fitModifier, investmentRatio, productionProgress, qualityCeiling, trueQuality } from './project';

const C = SIM_CONFIG;

/** Fictional review outlets (ids; display names in i18n `outlet.<id>`). */
export const OUTLETS = ['pixelpost', 'tecla', 'bitacora', 'arcade'] as const;

function quoteFor(score: number): TextRef {
  if (score >= 8.5) return { key: 'review.q5' };
  if (score >= 7) return { key: 'review.q4' };
  if (score >= 5.5) return { key: 'review.q3' };
  if (score >= 4) return { key: 'review.q2' };
  return { key: 'review.q1' };
}

interface Factor {
  amount: number; // effect on score, signed
  text: TextRef;
  causes: string[];
}

/** Scores the product, records explanatory ledger entries and starts sales. */
export function releaseProject(state: GameState, p: Project, founder: Empirian, emit: EventSink): void {
  if (p.phase === 'released') return;
  const quality = trueQuality(p, founder);
  const prog = productionProgress(p);
  const shippedBugs = p.bugs.hidden + p.bugs.known;
  // Reviewers remember the studio's track record (F3.8): known for quality → a little more patience with bugs.
  const bugPenalty = 2.4 * (1 - Math.exp(-shippedBugs / 12)) * bugTolerance(state);
  const incompletePenalty = (1 - prog) * 6;
  const repMod = (state.company.reputation - 50) / 100;
  const previewPenalty = p.previewGiven === 'give_build' && shippedBugs >= C.events.previewBugThreshold ? C.events.previewBugPenalty : 0;
  // 0.25.0: critics expect more as the industry matures (gradual; explained when it matters).
  const bar = CRITIC_BAR * industryMaturity(state.day);
  // EC (D-193): players expect the technology of the generation; the engine covers it (or not).
  const tbar = techBar(state, p);
  // EC (D-197): the studio's experience in this game's family (company know-how, stays when people leave).
  const know = familyBonus(state, p.topicId);
  // R-021 (D-200): another game on the same topic as the last ones — players have seen it.
  const tired = p.commission ? 0 : formulaFatigue(state, p.topicId, p.id);
  const raw = quality - bugPenalty - incompletePenalty - previewPenalty + repMod - bar - tbar + know - tired;
  // 0.23.0: a sequel is judged against its original.
  const verdict = sequelVerdict(state, p, raw);
  // 0.28.0 (D-086): what the audience makes of it, and how the creative choices fit together.
  const idv = identityVerdict(p, raw, shippedBugs, state);
  const base = raw + verdict.amount + idv.amount;

  // D-139: each critic leans towards what it cares about (the average is unchanged; the draws are the same).
  const aspects = aspectProfile(state, p, shippedBugs);
  const tilts = criticTilts(OUTLETS, aspects);
  const plain = OUTLETS.map(() => Math.round(Math.max(1, Math.min(10, base + nextRange(state.rng.market, -0.7, 0.7))) * 10));
  const reviews: Review[] = balanceTilts(plain, tilts).map((tenths, i) => ({ outlet: OUTLETS[i]!, score: tenths / 10, quote: quoteFor(tenths / 10) }));
  writeReviews(state, p, reviews, aspects);
  const averageScore = Math.round((reviews.reduce((a, r) => a + r.score, 0) / reviews.length) * 10) / 10;

  // --- Explanation: build factors with links to their causes ----------------
  const started = entriesFor(state, p.id, ['project_started']).map((e) => e.id);
  // Story events are causes only where they really changed something (e.g. a debate's bug rate).
  const story = (e: { text: { key: string } }) => /^ledger\.event\.(team_idea|contract_change|game_fair|influential_review|team_debate|training_request)\./.test(e.text.key);
  const timeCauses = entriesFor(state, p.id, ['delay', 'deadline_changed', 'budget_changed', 'decision']).filter((e) => !story(e)).map((e) => e.id);
  const bugCauses = [...new Set([
    ...entriesFor(state, p.id, ['pace_changed', 'testing_changed', 'decision']).filter((e) => !story(e)).map((e) => e.id),
    ...p.bugRateMods.map((m) => m.causeId).filter((id) => state.ledger.some((l) => l.id === id && story(l))),
  ])];
  const factors: Factor[] = [];
  const fit = fitModifier(p);
  factors.push({
    amount: fit * 0.9,
    text: { key: fit >= 0.4 ? 'factor.fit_good' : fit >= -0.2 ? 'factor.fit_ok' : 'factor.fit_bad', params: { topic: p.topicId } },
    causes: started,
  });
  const ratio = investmentRatio(p);
  const timeEffect = quality - qualityCeiling(p, founder) * (1 - Math.exp(-C.quality.k * 1));
  factors.push({
    amount: timeEffect,
    text: { key: ratio >= 1.3 ? 'factor.time_lots' : ratio >= 1.05 ? 'factor.time_some' : 'factor.time_little' },
    causes: timeCauses,
  });
  if (shippedBugs > 0) {
    factors.push({
      amount: -bugPenalty,
      text: { key: p.testingDone < 20 ? 'factor.bugs_little_testing' : 'factor.bugs_more_testing', params: { total: shippedBugs, hidden: p.bugs.hidden } },
      causes: bugCauses,
    });
  }
  if (prog < 1) {
    factors.push({ amount: -incompletePenalty, text: { key: 'factor.incomplete', params: { pct: Math.round(prog * 100) / 100 } }, causes: entriesFor(state, p.id, ['delay']).map((e) => e.id) });
  }
  for (const m of p.ceilingMods) {
    const causeKey = state.ledger.find((l) => l.id === m.causeId)?.text.key ?? '';
    factors.push({ amount: m.amount * 0.85, text: { key: ceilingFactorKey(causeKey, m.amount) }, causes: [m.causeId] });
  }
  // A public preview of a buggy build comes back at launch (LS.7, deferred consequence).
  if (p.previewGiven === 'give_build' && shippedBugs >= C.events.previewBugThreshold) {
    const cause = entriesFor(state, p.id, ['decision']).find((e) => e.text.key === 'ledger.event.streamer_preview.give_build');
    factors.push({ amount: -C.events.previewBugPenalty, text: { key: 'factor.preview_bugs' }, causes: cause ? [cause.id] : [] });
  }
  // Features (AW.D.1): what they added, or what a shipped problem cost.
  if (p.features?.length) {
    const fc = featureCeiling(p);
    // Q-018 (31-12): a feature out of place is named — the critics noticed it was shoehorned in.
    const misfit = misfitFeatures(p)[0];
    factors.push({ amount: fc * 0.85, text: (p.featureIgnored ?? []).length ? { key: 'factor.features_trouble', params: { count: activeFeatures(p).length } } : misfit ? { key: 'factor.features_shoehorned', params: { feature: misfit.id, topic: p.topicId } } : { key: fc >= 0.2 ? 'factor.features_good' : 'factor.features_meh', params: { count: activeFeatures(p).length } }, causes: started });
  }
  // D.4: a small, round indie game stands out.
  const spark = indieSpark(p);
  if (spark > 0) factors.push({ amount: spark * 0.85, text: { key: 'factor.indie_spark' }, causes: started });
  // Track record (F3.8): the reviewers' patience with bugs, explained when it mattered.
  const rawBugPenalty = 2.4 * (1 - Math.exp(-shippedBugs / 12));
  if (shippedBugs > 0 && Math.abs(rawBugPenalty - bugPenalty) >= 0.05) {
    factors.push({ amount: rawBugPenalty - bugPenalty, text: { key: rawBugPenalty > bugPenalty ? 'factor.fame_patience' : 'factor.fame_doubt' }, causes: [] });
  }
  // Technical debt (F3.4): a fragile codebase, with what caused it.
  const dc = debtCeiling(p);
  if (dc > 0.05) {
    const crunch = entriesFor(state, p.id, ['pace_changed']).filter((e) => e.text.key === 'ledger.pace.crunch').map((e) => e.id);
    factors.push({ amount: -dc, text: { key: 'factor.debt', params: { level: debtLevel(debtOf(p)) } }, causes: [...new Set([...(p.debtCauses ?? []), ...crunch])] });
  }
  if (bar >= 0.15) factors.push({ amount: -bar, text: { key: 'factor.industry_bar' }, causes: [] });
  if (tired >= 0.1) factors.push({ amount: -tired, text: { key: 'factor.formula_tired', params: { topic: p.topicId } }, causes: [] });
  if (know >= 0.1) factors.push({ amount: know, text: { key: 'factor.know_family', params: { family: getTopic(p.topicId).category } }, causes: [] });
  if (tbar >= 0.1) factors.push({ amount: -tbar, text: { key: p.engine === 'licensed' || p.engine === 'own' ? 'factor.tech_behind' : 'factor.tech_old' }, causes: [] });
  if (idv.key) factors.push({ amount: idv.amount, text: { key: idv.key }, causes: entriesFor(state, p.id, ['project_started']).map((e) => e.id) });
  if (verdict.key) {
    const started0 = entriesFor(state, p.id, ['project_started']).map((e) => e.id);
    factors.push({ amount: verdict.amount, text: { key: verdict.key, params: { game: state.projects.find((q) => q.id === p.sequelOf)?.name ?? '' } }, causes: started0 });
  }
  const promise = entriesFor(state, p.id, ['promise'])[0];
  if (promise) factors.push({ amount: 0.05, text: { key: 'factor.promise' }, causes: [promise.id] });

  factors.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
  // 0.28.0 (D-086, block 10): one critic quotes the strongest real reason (never against their own score).
  contextualQuote(p, reviews, factors);
  const explanation = factors.slice(0, 3).map((f) =>
    record(state, { kind: 'score_factor', text: f.text, causes: f.causes, tone: f.amount > 0.15 ? 1 : f.amount < -0.15 ? -1 : 0, projectId: p.id }),
  );

  p.phase = 'released';
  p.result = { releasedDay: state.day, price: p.price, reviews, averageScore, weeklySales: [], totalUnits: 0, revenue: 0, explanation };
  // R-021 (D-200): the par grows with fame — a famous studio stays famous with good games, not with any game.
  // B5 (D-208): a minigame moves the studio's name half as much (no reputation by churning out minis).
  state.company.reputation = Math.max(0, Math.min(100, state.company.reputation + (averageScore - famePar(state.company.reputation)) * 4 * (p.size === 'mini' ? SIM_CONFIG.mini.milestoneWeight : 1)));
  founder.activity = 'celebrating';
  // X4 (D-242): an activity still waiting for this game is lost now (nothing played for the boss, no effect).
  if (state.activity?.projectId === p.id) lapseActivity(state, state.activity, emit);
  gainXp(state, founder, 'management', C.progression.managementPerRelease, emit);
  relationsRelease(state, p, emit);
  carryDebt(state, p);
  fameRelease(state, p, emit);
  ambitionVerdict(state, p, emit);
  rememberSequel(state, p);
  promiseRelease(state, p, emit);
  communityRelease(state, p, shippedBugs, emit); // 0.33.0 (D-096)
  crewRelease(state, p, emit); // 0.37.0 (D-108)
  commissionRelease(state, p, emit); // 0.38.0 (D-112)
  dealAtRelease(state, p); // 0.38.0 (D-114)
  platformsAtRelease(state, p, shippedBugs); // 0.34.0 (D-099)
  // 0.27.0: what only mattered during development leaves the save (it stays small).
  delete p.momentsOffered;
  // 0.30.0 (D-090): free the slot this game was in (main or second team).
  if (state.activeProjectId === p.id) state.activeProjectId = null;
  if (state.secondProjectId === p.id) state.secondProjectId = null;
  const close = ownRivals(state, p)[0];
  if (close) record(state, { kind: 'market', text: { key: 'ledger.own_overlap', params: { project: p.name, other: close.name } }, causes: [], tone: -1, projectId: p.id });
  record(state, { kind: 'released', text: { key: 'ledger.released', params: { project: p.name, score: averageScore } }, causes: explanation, tone: averageScore >= 6 ? 1 : -1, projectId: p.id });
  compactHistory(state);
  emit({ type: 'project_released', projectId: p.id, severity: 'decisive' });
}

/** Called at the start of each new week. */
export function marketWeek(state: GameState, emit: EventSink): void {
  worldWeek(state, emit);
  subsidiariesWeek(state); // D-218: running the studios it owns
  eraWeek(state, emit); // 0.36.0 (D-107)
  fameWeek(state);
  communityWeek(state, emit); // 0.33.0 (D-096)
  platformsWeek(state, emit); // 0.34.0 (D-099): the platforms' lives in the newspaper
  hardwareWeek(state, emit); // HW (D-186/D-187/D-188): consoles, their market and the companies that make them
  techGenWeek(state, emit); // HW (D-185): technology generations
  knowWeek(state, emit); // EC (D-197): a new genre specialty
  stageWeek(state, emit); // HW (D-184): the studio's stage
  licensingWeek(state, emit); // HW (D-189): rivals that license the studio's engine
  // Topic trends drift a little each week (contemporary market, D-021).
  for (const t of BASE_TOPICS) {
    const cur = state.topicTrends[t.id] ?? 1;
    const next = cur * nextRange(state.rng.market, 0.94, 1.06);
    state.topicTrends[t.id] = Math.max(0.6, Math.min(1.5, next * 0.9 + 0.1));
  }
  // 0.36.0 (D-102): the researched genres drift too, by hash (the base genres' random sequence is unchanged).
  for (const t of TOPICS) if (t.requires) {
    const cur = state.topicTrends[t.id] ?? 1;
    const next = cur * (0.94 + 0.12 * hashUnit(state.seed, t.id, `w${state.day}`));
    state.topicTrends[t.id] = Math.max(0.6, Math.min(1.5, next * 0.9 + 0.1));
  }
  // Released products keep selling for a few weeks.
  for (const p of state.projects) {
    const r = p.result;
    // 0.27.0: an expired sales boost is no longer needed (saves stay small).
    if (r?.salesBoost && r.salesBoost.untilDay <= state.day) delete r.salesBoost;
    if (r?.territories) territoriesWeek(state, p, emit); // 0.38.0 (D-113): its own launch abroad, even once it no longer sells at home
    if (!r || r.salesEnded) continue;
    if (r.weeklySales.length >= C.market.salesWeeks) {
      tailWeek(state, p, emit);
      continue;
    }
    const w = r.weeklySales.length;
    const topic = getTopic(p.topicId);
    const appeal = Math.pow(r.averageScore / 10, EC.appealExp) * 1.6; // EC (D-196): sales follow the reception more closely
    const visibility = 0.8 + 0.6 * (1 - Math.exp(-p.hype / 1.6)) + (state.company.reputation / 100) * 0.5;
    // Players accept higher prices for better games: optimum price ~ expected / 1.1.
    const expectedPrice = (4 + r.averageScore * 1.2 + (C.market.sizePriceBonus[p.size] ?? 0) + superPriceBonus(p)) * identityPrice(p); // D-231: the audience's idea of a fair price
    const priceFactor = Math.min(2.2, Math.exp(-1.1 * (r.price / expectedPrice - 1)));
    const noise = nextRange(state.rng.market, 0.9, 1.1) * ownCrowding(state, p) * salesBoost(state, p) * featureReach(p) * sequelReach(p) * identityReach(p) * launchReach(p) * superReach(p) * eraReach(state, p) * specialtyReach(state, p); // EC (D-197): the studio's specialty
    let units = Math.round(
      EC.baseAudience * sizeAudience(state, p.size) * topic.interest * demandFactor(state, topic.id) * appeal * visibility * priceFactor * Math.pow(C.market.weeklySalesDecay, w) * noise,
    );
    // 0.33.0 (D-096): the community buys in the first week; D-238: part of the game's players become fans.
    const fans = w === 0 ? communityBuyers(state, p) : 0;
    communityJoin(state, p, units);
    units += fans;
    const gross = Math.round(units * r.price * storeKeep(state, p) * netShare(p) * 100) / 100; // 30 % store fee (+ platform licences, D-099; less with an own store, HW)
    const cut = publisherCut(p, gross); // 0.33.0 (D-097)
    const revenue = gross - cut;
    if (cut) r.publisherTake = Math.round(((r.publisherTake ?? 0) + cut) * 100) / 100;
    r.weeklySales.push(units);
    r.totalUnits += units;
    r.revenue += revenue;
    book(state, 'sales', revenue);
    noteWeekRevenue(state, r, revenue); // D-224
    emit({ type: 'sales_week', projectId: p.id, units, revenue, severity: 'info' });
  }
  fansWeekEnd(state, emit); // D-238: the week's fans and milestones
}

/**
 * Long tail (LS.6): after the launch weeks a product keeps selling a little,
 * following demand for its topic; a revival of its topic gives it a new push.
 */
function tailWeek(state: GameState, p: Project, emit: EventSink): void {
  const r = p.result!;
  const week1 = r.weeklySales[0] ?? 0;
  const k = r.tailWeeks ?? 0;
  const revival = (state.world.revivals[p.id] ?? 0) > state.day ? 1 + C.world.revivalStrength * 4 : 1;
  const units = Math.round(salesBoost(state, p) * cultTail(p) * identityTail(p) * week1 * C.market.tailShare * Math.pow(C.market.tailDecay, k) * demandFactor(state, p.topicId) * revival * tailReach(p) * livingWorlds(state, p) * nextRange(state.rng.market, 0.85, 1.15));
  if (units < C.market.tailStopUnits && revival === 1) {
    r.salesEnded = true;
    r.endedDay = state.day;
    emit({ type: 'sales_ended', projectId: p.id, severity: 'info' }); // B4 (D-207): a quiet notice with its summary
    return;
  }
  const gross = Math.round(units * r.price * storeKeep(state, p) * netShare(p) * 100) / 100;
  const cut = publisherCut(p, gross); // 0.33.0 (D-097): the publisher's share lasts the whole tail
  const revenue = gross - cut;
  if (cut) r.publisherTake = Math.round(((r.publisherTake ?? 0) + cut) * 100) / 100;
  r.tailWeeks = k + 1;
  r.tailUnits = (r.tailUnits ?? 0) + units;
  r.totalUnits += units;
  r.revenue += revenue;
  book(state, 'sales', revenue);
  noteWeekRevenue(state, r, revenue); // D-224
  emit({ type: 'sales_week', projectId: p.id, units, revenue, severity: 'info' });
}

/**
 * 0.30.0 (D-090): the studio's own games launched close together compete for
 * the same players (their money and their attention). Only games released
 * within a few weeks of each other and made at the same time: one game after another is never affected;
 * two teams can avoid it by spacing their releases.
 */
export const OWN_OVERLAP_DAYS = 60;
export const OWN_OVERLAP_SHARE = 0.5;
export function ownRivals(state: GameState, p: Project): Project[] {
  const d = p.result?.releasedDay ?? state.day;
  // Made at the same time (two teams) and released close together; one game after another never counts.
  return state.projects.filter((q) => q !== p && q.result && Math.abs(q.result.releasedDay - d) < OWN_OVERLAP_DAYS && q.startDay < d && p.startDay < q.result.releasedDay);
}
export function ownCrowding(state: GameState, p: Project): number {
  const n = ownRivals(state, p).reduce((a, q) => a + (q.topicId === p.topicId ? 1.5 : 1), 0);
  return 1 / (1 + OWN_OVERLAP_SHARE * n);
}

function salesBoost(state: GameState, p: Project): number {
  const b = p.result?.salesBoost;
  return b && state.day < b.untilDay ? b.factor : 1;
}

/** Factor → what a critic would say about it (positive and negative ones). Only factors with a quote are used. */
const CTX_QUOTES = new Set(['factor.bugs_little_testing', 'factor.bugs_more_testing', 'factor.indie_spark', 'factor.features_good', 'factor.features_trouble', 'factor.features_shoehorned', 'factor.sequel_better', 'factor.sequel_letdown', 'factor.family_complex', 'factor.family_bugs', 'factor.core_love', 'factor.core_meh', 'factor.big_idea', 'factor.debt', 'factor.time_little', 'factor.time_lots', 'factor.fit_bad', 'factor.fit_good', 'factor.incomplete', 'factor.industry_bar']);
function contextualQuote(p: Project, reviews: Review[], factors: Factor[]): void {
  if (!reviews.length) return;
  // Special cases that tell the game's own story.
  const avg = reviews.reduce((a, r) => a + r.score, 0) / reviews.length;
  let key: string | null = null;
  let positive = true;
  if (p.direction === 'experimental' && avg >= 7.5) key = 'review.ctx.experimental_found';
  else if (p.direction === 'experimental' && avg < 6) { key = 'review.ctx.experimental_lost'; positive = false; }
  else if (p.size === 'large' && p.big?.visuals === 'high' && (p.features?.length ?? 0) <= 1 && avg >= 6.5) key = 'review.ctx.pretty_not_new';
  else {
    const f = factors.find((x) => CTX_QUOTES.has(x.text.key) && Math.abs(x.amount) >= 0.15);
    if (!f) return;
    key = `review.ctx.${f.text.key.slice('factor.'.length)}`;
    positive = f.amount > 0;
  }
  // The critic whose own score agrees with the tone.
  const pickFrom = reviews.filter((r) => (positive ? r.score >= 6 : r.score <= 7.5));
  if (!pickFrom.length) return;
  const r = pickFrom.reduce((a, b) => (positive ? (b.score > a.score ? b : a) : (b.score < a.score ? b : a)));
  r.quote = { key };
}

/** 0.36.0 (D-102): with a simulation engine, games with smart AI or open worlds keep selling longer. */
function livingWorlds(s: GameState, p: Project): number {
  return techUnlock(s, 'topic_city') && activeFeatures(p).some((f) => f.id === 'smart_ai' || f.id === 'open_world') ? SIM_CONFIG.tree.livingWorldsTail : 1;
}

/** 0.37.0: every quality-ceiling change is explained by what actually caused it
 *  (before, all of them read as «the big idea», even a soundtrack or a cut). */
export function ceilingFactorKey(causeKey: string, amount: number): string {
  const neg = amount < 0;
  if (causeKey.startsWith('ledger.big_idea')) return 'factor.big_idea';
  if (causeKey.startsWith('ledger.visuals') || causeKey === 'ledger.big.plan') return 'factor.visuals';
  if (causeKey === 'ledger.soundtrack') return 'factor.soundtrack';
  if (causeKey === 'ledger.specialty') return 'factor.specialty';
  if (causeKey === 'ledger.super.start') return 'factor.super_budget';
  if (causeKey === 'ledger.super.polish') return 'factor.super_polish';
  if (causeKey === 'ledger.super.cut') return 'factor.super_cut';
  if (causeKey.endsWith('.save')) return 'factor.saved_idea';
  if (causeKey === 'ledger.event.team_idea.adopt') return 'factor.team_idea';
  if (causeKey.startsWith('ledger.moment') || causeKey.startsWith('ledger.cr.')) return neg ? 'factor.moment_bad' : 'factor.moment_good'; // G4: a trade-off is a moment too
  return neg ? 'factor.ceiling_bad' : 'factor.ceiling_good';
}
