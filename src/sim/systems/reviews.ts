import type { GameState, Project, Review } from '../model/state';
import { getTopic } from '../../content/topics';
import { hashUnit, misfitFeatures } from './features';
import { techLevel } from './research';
import { fitModifier, productionProgress } from './project';

/**
 * Review variety (D-139). Every game is looked at through six aspects, measured
 * from what was really made (focus, look, sound, bugs, story, novelty, content).
 * Each outlet has a personality: what it cares about, how it writes. Two critics
 * with the same score talk about different things; the same critic never repeats
 * itself from one game to the next; what they say always agrees with their score.
 * Pure: no random draws (variants come from a hash), so the market stream is untouched.
 */
export const ASPECTS = ['graphics', 'sound', 'gameplay', 'story', 'innovation', 'content'] as const;
export type Aspect = (typeof ASPECTS)[number];
export type CriticStyle = 'fan' | 'strict' | 'essay' | 'fun';

interface Critic { style: CriticStyle; weights: Record<Aspect, number> }
/** The outlets' personalities (ids as in `OUTLETS`). */
export const CRITICS: Record<string, Critic> = {
  // Enthusiastic, visual: loves a good look and plenty to do.
  pixelpost: { style: 'fan', weights: { graphics: 1.4, content: 1.2, sound: 1.0, gameplay: 0.9, innovation: 0.7, story: 0.6 } },
  // Technical and demanding: how it plays, how solid it is.
  tecla: { style: 'strict', weights: { gameplay: 1.4, content: 1.0, graphics: 0.8, innovation: 0.8, sound: 0.6, story: 0.55 } },
  // Reflective: the story and what is new.
  bitacora: { style: 'essay', weights: { story: 1.4, innovation: 1.3, sound: 0.8, gameplay: 0.75, content: 0.6, graphics: 0.55 } },
  // Straight to the point: is it fun, does it sound good, does it surprise.
  arcade: { style: 'fun', weights: { gameplay: 1.3, sound: 1.1, innovation: 1.0, content: 0.9, graphics: 0.75, story: 0.5 } },
};
const DEFAULT_CRITIC: Critic = { style: 'strict', weights: { gameplay: 1, content: 1, graphics: 1, innovation: 1, sound: 1, story: 1 } };
export const criticOf = (outlet: string) => CRITICS[outlet] ?? DEFAULT_CRITIC;

/** How much each aspect tilts a critic's score (the average across critics is unchanged). */
const TILT = 0.35;
/** Variants per text: openers, aspect lines, nuances. */
const OPENERS = 3;
const LINES = 3;
const NUANCES = 2;

const clamp = (x: number, a = -2, b = 2) => Math.max(a, Math.min(b, x));
const has = (p: Project, id: string) => (p.features ?? []).includes(id) && !(p.featureDropped ?? []).includes(id);

/** Each aspect of this game, above (+) or below (−) what its score alone would suggest. */
export function aspectProfile(s: GameState, p: Project, shippedBugs: number): Record<Aspect, number> {
  const visuals = p.size === 'large' ? p.big?.visuals : p.visuals;
  const vis = visuals === 'showcase' ? 1.1 : visuals === 'high' ? 0.6 : 0;
  const prog = productionProgress(p);
  const before = s.projects.filter((q) => q.id !== p.id && q.result && q.topicId === p.topicId).length;
  const feats = (p.features ?? []).filter((id) => !(p.featureDropped ?? []).includes(id)).length;
  const days = Math.max(1, p.originalDeadlineDay - p.startDay);
  const stress = getTopic(p.topicId).stresses ?? [];
  const raw: Record<Aspect, number> = {
    graphics: 1.6 * (p.focus - 0.5) + vis + 0.25 * (techLevel(s, 'shader_lab') + techLevel(s, 'lighting_engine')) - (p.size === 'small' ? 0.2 : 0),
    sound: (p.soundtrack ? 1.1 : -0.25) + 0.3 * techLevel(s, 'sound_studio'),
    gameplay: 0.8 * fitModifier(p) + 0.6 * (0.5 - p.focus) - Math.min(1.6, shippedBugs / 9) + (has(p, 'smart_ai') ? 0.3 : 0) + (has(p, 'multiplayer') ? 0.2 : 0),
    story: 1.2 * (0.5 - p.focus) + (has(p, 'story') ? 0.9 : -0.2) + 0.3 * (techLevel(s, 'story_engine') + techLevel(s, 'dialogue_system')),
    // Q-018 (31-12): a feature shoehorned in is no novelty to the critics; it reads as a gimmick.
    innovation: (before === 0 ? 0.7 : -0.35 * Math.min(3, before)) + 0.25 * feats - 0.6 * misfitFeatures(p).length + (p.direction === 'experimental' ? 0.9 : p.direction === 'accessible' ? -0.2 : 0) + (p.prototypeValidated ? 0.4 : 0) - (p.sequelOf ? 0.5 : 0),
    content: 4 * (prog - 1) + (p.size === 'large' ? 0.5 : p.size === 'small' ? -0.3 : p.size === 'mini' ? -0.9 : 0) + 0.15 * feats + (has(p, 'open_world') ? 0.5 : 0) + (has(p, 'level_editor') ? 0.3 : 0) + clamp((days - 42) / 60, -0.4, 0.6),
  };
  const out = {} as Record<Aspect, number>;
  // What players of this genre care about weighs more, both ways.
  // G4 (D-235): where the team put its effort while making it.
  for (const a of ASPECTS) raw[a] += p.aspectMods?.[a] ?? 0;
  for (const a of ASPECTS) out[a] = Math.round(clamp(raw[a] * (stress.includes(a) ? 1.3 : 1)) * 100) / 100;
  return out;
}

/** The tilt of each critic's score from the aspects it cares about, centred so the average stays the same. */
export function criticTilts(outlets: readonly string[], aspects: Record<Aspect, number>): number[] {
  const raw = outlets.map((o) => {
    const w = criticOf(o).weights;
    const sum = ASPECTS.reduce((a, x) => a + w[x], 0);
    return ASPECTS.reduce((a, x) => a + w[x] * aspects[x], 0) / sum;
  });
  const mean = raw.reduce((a, b) => a + b, 0) / Math.max(1, raw.length);
  return raw.map((r) => Math.round((r - mean) * TILT * 100) / 100);
}

/**
 * Scores in tenths: each critic's plain score plus its tilt, then nudged by a tenth here
 * and there so the total (and so the average) is exactly the plain one — the critics
 * disagree, but the game's result does not change.
 */
export function balanceTilts(plain: number[], tilts: number[]): number[] {
  const out = plain.map((p, i) => Math.max(10, Math.min(100, Math.round(p + (tilts[i] ?? 0) * 10))));
  let diff = plain.reduce((a, b) => a + b, 0) - out.reduce((a, b) => a + b, 0);
  for (let guard = 0; diff !== 0 && guard < 400; guard++) {
    const step = diff > 0 ? 1 : -1;
    // The critic furthest from its plain score in the other direction gives way first.
    let best = -1;
    for (let i = 0; i < out.length; i++) {
      const v = out[i]! + step;
      if (v < 10 || v > 100) continue;
      if (best < 0 || (out[i]! - plain[i]!) * -step > (out[best]! - plain[best]!) * -step) best = i;
    }
    if (best < 0) break;
    out[best]! += step;
    diff -= step;
  }
  return out;
}

const band = (score: number) => (score >= 8.5 ? 5 : score >= 7 ? 4 : score >= 5.5 ? 3 : score >= 4 ? 2 : 1);

/** Keys this outlet used in the studio's previous game (never repeated back to back). */
function lastKeys(s: GameState, p: Project, outlet: string): Set<string> {
  const prev = s.projects.filter((q) => q.id !== p.id && q.result).sort((a, b) => b.result!.releasedDay - a.result!.releasedDay)[0];
  const r = prev?.result!.reviews.find((x) => x.outlet === outlet);
  return new Set(r ? [r.quote.key, ...(r.lines ?? [])] : []);
}

/** A variant of `prefix.<n>` (hash-chosen), avoiding the keys in `avoid`. */
function variant(s: GameState, p: Project, prefix: string, n: number, salt: string, avoid: Set<string>): string {
  const start = Math.floor(hashUnit(s.seed, `${p.id}:${salt}`, prefix) * n);
  for (let i = 0; i < n; i++) {
    const key = `${prefix}.${(start + i) % n}`;
    if (!avoid.has(key)) return key;
  }
  return `${prefix}.${start}`;
}

/**
 * What each critic writes: an opener in its own voice (by score), a line about the
 * aspect it noticed most (agreeing with its score) and, when the game is mixed, a
 * nuance about the opposite side. Two critics never pick the same aspect with the same tone.
 */
export function writeReviews(s: GameState, p: Project, reviews: Review[], aspects: Record<Aspect, number>): void {
  const taken = new Set<string>();
  for (const r of reviews) {
    const c = criticOf(r.outlet);
    const avoid = lastKeys(s, p, r.outlet);
    const b = band(r.score);
    r.quote = { key: variant(s, p, `rv.o.${c.style}.${b}`, OPENERS, r.outlet, avoid) };
    // Ranked by what this critic cares about × how much it stands out.
    const ranked = [...ASPECTS].sort((x, y) => c.weights[y] * Math.abs(aspects[y]) - c.weights[x] * Math.abs(aspects[x]) || c.weights[y] - c.weights[x]);
    // The main remark agrees with the score: praise for a good game, a problem for a weak one, the strongest thing for a middling one.
    const wantTone = b >= 4 ? 1 : b <= 2 ? -1 : 0;
    const fits = (a: Aspect, tone: 1 | -1) => !taken.has(`${a}:${tone}`) && (tone > 0 ? aspects[a] > 0.15 : aspects[a] < -0.15);
    let main: { a: Aspect; tone: 1 | -1 } | null = null;
    for (const a of ranked) {
      const tone: 1 | -1 = wantTone !== 0 ? wantTone : aspects[a] >= 0 ? 1 : -1;
      if (fits(a, tone)) { main = { a, tone }; break; }
    }
    // Nothing stands out the right way: the critic's favourite aspect, said with the score's tone.
    if (!main) {
      const tone: 1 | -1 = b >= 3 ? 1 : -1;
      const a = ranked.find((x) => !taken.has(`${x}:${tone}`)) ?? ranked[0]!;
      main = { a, tone };
    }
    taken.add(`${main.a}:${main.tone}`);
    const lines: string[] = [variant(s, p, `rv.a.${main.a}.${main.tone > 0 ? 'p' : 'n'}`, LINES, r.outlet, avoid)];
    // A nuance in the other direction, only when the game really has that other side.
    const other = ranked.find((a) => a !== main!.a && (main!.tone > 0 ? aspects[a] < -0.45 : aspects[a] > 0.45));
    if (other && b >= 2 && b <= 4) lines.push(variant(s, p, `rv.b.${other}.${main.tone > 0 ? 'n' : 'p'}`, NUANCES, r.outlet, avoid));
    r.lines = lines;
  }
}

/** What a critic noticed most (from its first line): the aspect, and praise (1) or a problem (−1). */
export function reviewFocus(r: Review): { aspect: Aspect; tone: 1 | -1 } | null {
  const m = /^rv\.a\.([a-z]+)\.([pn])\./.exec(r.lines?.[0] ?? '');
  return m ? { aspect: m[1] as Aspect, tone: m[2] === 'p' ? 1 : -1 } : null;
}
