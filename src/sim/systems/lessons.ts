import { getTopic } from '../../content/topics';
import type { EventSink } from '../core/events';
import type { GameState, Project } from '../model/state';

/**
 * Prerelease 1 (D-135): «Lo que hemos aprendido».
 *
 * The studio draws conclusions from its OWN released games — nothing here is
 * invented: every lesson lists the games it comes from (`evidence`). Lessons are
 * derived (a pure function of the state), so the exact numbers stay inside the
 * simulation; the player reads them in words, with a confidence level:
 *   1 «intuición» (one game, or mixed results), 2 «parece», 3 «comprobado».
 * A lesson can be wrong-ish on purpose: with little evidence it is a hunch and
 * says so; contradicting results lower its confidence (and it says «aunque no siempre»).
 *
 * Only `story.lessons` (id → level already announced) is stored, so the team
 * mentions each new or firmer conclusion once.
 */
export type LessonLevel = 1 | 2 | 3;
export type LessonKind = 'genre' | 'family' | 'feature' | 'combo' | 'team' | 'testing' | 'rush' | 'calm' | 'debt' | 'risky_features' | 'campaign';

export interface Lesson {
  id: string;
  kind: LessonKind;
  tone: 1 | -1;
  level: LessonLevel;
  /** Some games went the other way: the conclusion is provisional. */
  mixed: boolean;
  /** Text parameters (topic, feature, name…): never scores or formulas. */
  params: Record<string, string | number>;
  /** The released games that back it (ids), oldest first. */
  evidence: string[];
  /** Who says it: someone who made those games and still works here (else the founder). */
  speakerId: string;
}

/** Thresholds (internal; never shown). */
export const LESSONS = {
  /** A difference in average score that the team notices. */
  gap: 0.8,
  /** For a combination of features, a little more. */
  comboGap: 1.0,
  /** Games needed before comparing genres. */
  minGames: 3,
  /** Campaign games sold this much more than comparable ones without (or no more than `campaignFlat`). */
  campaignGood: 1.3,
  campaignFlat: 1.0,
} as const;

const released = (s: GameState): Project[] =>
  s.projects.filter((p) => p.phase === 'released' && p.result).sort((a, b) => a.result!.releasedDay - b.result!.releasedDay || (a.id < b.id ? -1 : 1));
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const score = (p: Project) => p.result!.averageScore;
const byCount = (n: number): LessonLevel => (n >= 3 ? 3 : n >= 2 ? 2 : 1);
/** For lessons that need two games to exist at all. */
const byCount2 = (n: number): LessonLevel => (n >= 4 ? 3 : n >= 3 ? 2 : 1);
const lower = (l: LessonLevel): LessonLevel => (l > 1 ? ((l - 1) as LessonLevel) : 1);

/** The three main reasons the critics gave for each game (kept forever by the history policy). */
function factorKeys(s: GameState, p: Project): Map<string, number> {
  const out = new Map<string, number>();
  const ids = new Set(p.result!.explanation);
  for (const l of s.ledger) if (ids.has(l.id) && l.kind === 'score_factor') out.set(l.text.key, l.tone);
  return out;
}

function speaker(s: GameState, games: Project[], not?: string): string {
  const here = new Set(s.empirians.map((e) => e.id));
  const hours = new Map<string, number>();
  for (const g of games) for (const [id, h] of Object.entries(g.crew ?? {})) if (here.has(id) && id !== not) hours.set(id, (hours.get(id) ?? 0) + h);
  let best = '';
  let most = 0;
  for (const [id, h] of [...hours].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if (h > most) { most = h; best = id; }
  return best || s.founderId;
}

/** Everything the studio has learned so far, firmest first. */
export function studioLessons(s: GameState): Lesson[] {
  const games = released(s);
  const out: Lesson[] = [];
  const push = (l: Omit<Lesson, 'speakerId'>, ev: Project[], not?: string) => out.push({ ...l, speakerId: speaker(s, ev, not) });

  // Genres: a topic that goes clearly better (or worse) than the rest of the studio's games.
  if (games.length >= LESSONS.minGames) {
    for (const topic of [...new Set(games.map((g) => g.topicId))].sort()) {
      const inT = games.filter((g) => g.topicId === topic);
      const rest = games.filter((g) => g.topicId !== topic);
      if (rest.length < 2) continue;
      const base = mean(rest.map(score));
      const diff = mean(inT.map(score)) - base;
      if (Math.abs(diff) < LESSONS.gap) continue;
      const tone = diff > 0 ? 1 : -1;
      const mixed = inT.some((g) => (score(g) - base) * tone < -0.5);
      const level = mixed ? lower(byCount(inT.length)) : byCount(inT.length);
      push({ id: `genre:${topic}`, kind: 'genre', tone, level, mixed, params: { topic, n: inT.length }, evidence: inT.map((g) => g.id) }, inT);
    }
  }

  // D-140: a family of topics (two different topics at least) that goes better or worse: it carries over to a new topic of that family.
  if (games.length >= LESSONS.minGames) {
    const fam = (g: Project) => getTopic(g.topicId).category;
    for (const cat of [...new Set(games.map(fam))].sort()) {
      const inC = games.filter((g) => fam(g) === cat);
      if (new Set(inC.map((g) => g.topicId)).size < 2) continue;
      const rest = games.filter((g) => fam(g) !== cat);
      if (rest.length < 2) continue;
      const base = mean(rest.map(score));
      const diff = mean(inC.map(score)) - base;
      if (Math.abs(diff) < LESSONS.gap) continue;
      const tone = diff > 0 ? 1 : -1;
      const mixed = inC.some((g) => (score(g) - base) * tone < -0.5);
      const level = mixed ? lower(byCount(inC.length)) : byCount(inC.length);
      push({ id: `family:${cat}`, kind: 'family', tone, level, mixed, params: { cat, n: inC.length }, evidence: inC.map((g) => g.id) }, inC);
    }
  }

  // Features (two games at least) and the best pair of features.
  if (games.length >= LESSONS.minGames) {
    const feats = [...new Set(games.flatMap((g) => g.features ?? []))].sort();
    for (const f of feats) {
      const w = games.filter((g) => g.features?.includes(f));
      const wo = games.filter((g) => !g.features?.includes(f));
      if (w.length < 2 || wo.length < 1) continue;
      const diff = mean(w.map(score)) - mean(wo.map(score));
      if (Math.abs(diff) < LESSONS.gap) continue;
      const tone = diff > 0 ? 1 : -1;
      const base = mean(wo.map(score));
      const mixed = w.some((g) => (score(g) - base) * tone < -0.5);
      push({ id: `feature:${f}`, kind: 'feature', tone, level: mixed ? lower(byCount2(w.length)) : byCount2(w.length), mixed, params: { feature: f, n: w.length }, evidence: w.map((g) => g.id) }, w);
    }
    let combo: { a: string; b: string; w: Project[]; diff: number } | null = null;
    for (let i = 0; i < feats.length; i++) for (let j = i + 1; j < feats.length; j++) {
      const a = feats[i]!, b = feats[j]!;
      const w = games.filter((g) => g.features?.includes(a) && g.features.includes(b));
      const wo = games.filter((g) => !(g.features?.includes(a) && g.features.includes(b)));
      if (w.length < 2 || wo.length < 1) continue;
      const diff = mean(w.map(score)) - mean(wo.map(score));
      if (diff >= LESSONS.comboGap && (!combo || diff > combo.diff)) combo = { a, b, w, diff };
    }
    if (combo) push({ id: `combo:${combo.a}+${combo.b}`, kind: 'combo', tone: 1, level: byCount2(combo.w.length), mixed: false, params: { a: combo.a, b: combo.b, n: combo.w.length }, evidence: combo.w.map((g) => g.id) }, combo.w);
  }

  // The team: someone (still here) whose games tend to go better. Never a negative lesson about a person.
  if (games.length >= LESSONS.minGames) {
    let best: { id: string; w: Project[]; diff: number } | null = null;
    for (const e of [...s.empirians].sort((a, b) => (a.id < b.id ? -1 : 1))) {
      if (e.id === s.founderId) continue;
      const w = games.filter((g) => (g.crew?.[e.id] ?? 0) > 0);
      const wo = games.filter((g) => !((g.crew?.[e.id] ?? 0) > 0));
      if (w.length < 2 || wo.length < 1) continue;
      const diff = mean(w.map(score)) - mean(wo.map(score));
      if (diff >= LESSONS.gap && (!best || diff > best.diff)) best = { id: e.id, w, diff };
    }
    if (best) {
      const who = s.empirians.find((e) => e.id === best!.id)!;
      push({ id: `team:${best.id}`, kind: 'team', tone: 1, level: byCount2(best.w.length), mixed: false, params: { name: who.name, n: best.w.length }, evidence: best.w.map((g) => g.id) }, best.w, best.id);
    }
  }

  // What the critics said, game after game.
  const said = (key: string, tone: 1 | -1) => games.filter((g) => factorKeys(s, g).get(key) === tone);
  const fromReasons: [LessonKind, string, 1 | -1][] = [
    ['testing', 'factor.bugs_little_testing', -1],
    ['rush', 'factor.time_little', -1],
    ['calm', 'factor.time_lots', 1],
    ['debt', 'factor.debt', -1],
    ['risky_features', 'factor.features_trouble', -1],
  ];
  for (const [kind, key, tone] of fromReasons) {
    const ev = said(key, tone);
    if (!ev.length) continue;
    push({ id: kind, kind, tone, level: byCount(ev.length), mixed: false, params: { n: ev.length, game: ev[ev.length - 1]!.name }, evidence: ev.map((g) => g.id) }, ev);
  }

  // Marketing: did the campaigns sell more than comparable games (same size) without one?
  const camp = (g: Project) => (g.announced?.campaign ?? 0) > 0 || (g.big?.campaign ?? 0) > 0;
  const withC = games.filter(camp);
  const ratios: number[] = [];
  const used: Project[] = [];
  for (const g of withC) {
    const peers = games.filter((q) => !camp(q) && q.size === g.size);
    if (!peers.length) continue;
    const m = mean(peers.map((q) => q.result!.totalUnits));
    if (m <= 0) continue;
    ratios.push(g.result!.totalUnits / m);
    used.push(g);
  }
  if (used.length) {
    const r = mean(ratios);
    const tone = r >= LESSONS.campaignGood ? 1 : r <= LESSONS.campaignFlat ? -1 : 0;
    if (tone !== 0) {
      const mixed = ratios.some((x) => (tone > 0 ? x < 1 : x > LESSONS.campaignGood));
      push({ id: 'campaign', kind: 'campaign', tone, level: mixed ? lower(byCount(used.length)) : byCount(used.length), mixed, params: { n: used.length }, evidence: used.map((g) => g.id) }, used);
    }
  }

  return out.sort((a, b) => b.level - a.level || b.evidence.length - a.evidence.length || (a.id < b.id ? -1 : 1));
}

/** What the team would mention while planning a game of this genre with these features (at most `max`). */
export function lessonsForPlan(s: GameState, topicId: string, features: string[], max = 2): Lesson[] {
  const all = studioLessons(s);
  const rel = all.filter((l) =>
    l.id === `genre:${topicId}` ||
    l.id === `family:${getTopic(topicId).category}` ||
    (l.kind === 'feature' && features.includes(String(l.params.feature))) ||
    (l.kind === 'combo' && (features.includes(String(l.params.a)) || features.includes(String(l.params.b)))));
  // Nothing about this plan: one firm general lesson (testing, time, debt…), if any.
  if (!rel.length) {
    const general = all.find((l) => l.level >= 2 && ['testing', 'rush', 'calm', 'debt', 'risky_features'].includes(l.kind));
    return general ? [general] : [];
  }
  return rel.slice(0, max);
}

/**
 * After each new release: the team mentions what it has just learned (one note,
 * the firmest new or firmer lesson). The very first lesson is mentioned even as a hunch.
 */
export function lessonsDay(s: GameState, emit: EventSink): void {
  const n = s.projects.filter((p) => p.phase === 'released' && p.result).length;
  const st = s.story;
  if (st.lessonsAt === n) return;
  st.lessonsAt = n;
  const seen = (st.lessons ??= {});
  const first = Object.keys(seen).length === 0;
  let note: Lesson | null = null;
  const now = studioLessons(s);
  // A conclusion the newer games no longer back is forgotten (and can be learned again).
  for (const id of Object.keys(seen)) if (!now.some((l) => l.id === id)) delete seen[id];
  for (const l of now) {
    const was = seen[l.id] ?? 0;
    if (l.level === was) continue;
    seen[l.id] = l.level;
    if (l.level > was && (l.level >= 2 || first) && (!note || l.level > note.level)) note = l;
  }
  if (note) emit({ type: 'lesson', lessonId: note.id, level: note.level, speakerId: note.speakerId, severity: 'info' });
}
