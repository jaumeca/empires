import type { EventSink } from '../core/events';
import type { GameState, Project } from '../model/state';
import { SIM_CONFIG } from '../config';
import { hashUnit } from './features';
import { isClassic } from './legacy';
import { cultTail } from './identity';

/**
 * 0.38.0 (D-117): the studio's museum — pieces made from what really happened.
 * Each piece exists because of one real event (its game or its moment), keeps
 * the day it happened and the people who were there, and says why it exists.
 * Nothing generic: no piece appears without its event. The museum grows with
 * the studio; the pieces stand in the museum facility's display cases (the
 * renderer places them there, inside its footprint), and anyone who took part
 * sometimes stops to look at theirs.
 */
export type MuseumKind =
  | 'first_game' | 'first_hit' | 'first_award' | 'cult' | 'first_saga' | 'first_super' | 'big_flop'
  | 'tech' | 'anniversary' | 'first_commission' | 'abroad' | 'rights' | 'million' | 'first_console';
export interface MuseumPiece {
  /** Stable key (one per milestone; anniversaries by year): never from the shared id counter. */
  id: string;
  kind: MuseumKind;
  day: number;
  projectId?: string;
  /** Text parameters (game name, year, territory…). */
  params: Record<string, string | number>;
  /** The people who were there (D-108 credits, or the team that day) — and their names, kept if they leave. */
  crew: string[];
  names: string[];
}
const K = () => SIM_CONFIG.museum;

export function museumOf(s: GameState): MuseumPiece[] {
  return s.company.museum ?? [];
}

/** Who made a game (its credits), or who was in the studio that day. */
function crewOf(s: GameState, p?: Project): string[] {
  const ids = p?.crew ? Object.keys(p.crew) : s.empirians.map((e) => e.id);
  return ids.slice(0, K().crewKept);
}

const own = (s: GameState) => s.projects.filter((p) => p.result && !(p.commission && !p.commission.rightsBack)).sort((a, b) => a.result!.releasedDay - b.result!.releasedDay);

/** The milestones the studio has reached and has no piece for yet (in the order they happened). */
export function newPieces(s: GameState): MuseumPiece[] {
  const have = new Set(museumOf(s).map((m) => m.id));
  const out: MuseumPiece[] = [];
  const add = (id: string, kind: MuseumKind, day: number, params: Record<string, string | number>, p?: Project) => {
    if (have.has(id)) return;
    have.add(id);
    const crew = crewOf(s, p);
    const names = crew.map((c) => s.empirians.find((e) => e.id === c)?.name).filter((n): n is string => !!n);
    out.push({ id, kind, day, params, crew, names, ...(p ? { projectId: p.id } : {}) });
  };
  const games = own(s);
  const g = (kind: MuseumKind, p: Project | undefined) => { if (p) add(kind, kind, p.result!.releasedDay, { game: p.name, score: p.result!.averageScore }, p); };
  g('first_game', games[0]);
  g('first_hit', games.find((p) => p.result!.averageScore >= K().hit));
  g('first_saga', games.find((p) => !!p.sequelOf));
  g('first_super', games.find((p) => !!p.big?.super));
  g('big_flop', games.find((p) => p.result!.averageScore < K().flop));
  // Cult: an experiment that found its people, or a modest game recognised years later (D-118).
  g('cult', games.find((p) => cultTail(p) > 1 || !!p.result!.lateFame));
  const award = (s.company.awards ?? [])[0];
  if (award) { const p = s.projects.find((q) => q.id === award.projectId); if (p?.result) add('first_award', 'first_award', 350 + (award.year - 1) * 365, { game: p.name, cat: award.cat, year: award.year }, p); }
  // Technology: the first tool the studio developed to its second level.
  const tech = Object.entries(s.company.tech ?? {}).find(([, lv]) => lv >= 2);
  if (tech) add('tech', 'tech', s.day, { tech: tech[0] });
  // The business: a game made to order, a game abroad, rights bought back, the first million in the bank.
  g('first_commission', s.projects.filter((p) => p.commission && p.result).sort((a, b) => a.result!.releasedDay - b.result!.releasedDay)[0]);
  const abroad = games.find((p) => Object.values(p.result!.territories ?? {}).some((r) => !r.pending));
  if (abroad) { const [t, r] = Object.entries(abroad.result!.territories!).find(([, x]) => !x.pending)!; add('abroad', 'abroad', r.startDay, { game: abroad.name, territory: t }, abroad); }
  const back = s.projects.find((p) => p.commission?.rightsBack);
  if (back) add('rights', 'rights', s.day, { game: back.name }, back);
  if (s.company.money >= K().million) add('million', 'million', s.day, {});
  // HW (D-186): the studio's first console on sale.
  const firstConsole = s.world.consoles?.find((c) => c.id === s.hardware?.consoles[0]);
  if (firstConsole) add('first_console', 'first_console', firstConsole.launchDay, { name: firstConsole.name });
  // Anniversaries: the studio's years (each one, once).
  for (const y of K().anniversaries) if (s.day >= y * 365) add(`anniversary:${y}`, 'anniversary', y * 365, { years: y });
  return out;
}

/** Daily: new pieces for the milestones just reached; now and then someone who was there stops to look at theirs. */
export function museumDay(s: GameState, emit: EventSink): void {
  const fresh = newPieces(s);
  if (fresh.length) {
    const m = (s.company.museum ??= []);
    for (const p of fresh) {
      m.push(p);
      emit({ type: 'museum', pieceId: p.id, kind: p.kind, severity: 'important' });
    }
  }
  // Nostalgia (only with a museum to show the pieces): a person in front of a piece they helped make.
  const pieces = museumOf(s);
  if (!pieces.length || !s.office.items.some((it) => it.defId === 'studio_museum')) return;
  if (hashUnit(s.seed, `museum-${s.day}`, 'visit') >= K().visitChance) return;
  const piece = pieces[Math.floor(hashUnit(s.seed, `museum-${s.day}`, 'piece') * pieces.length)]!;
  const who = s.empirians.filter((e) => piece.crew.includes(e.id));
  if (!who.length) return;
  const e = who[Math.floor(hashUnit(s.seed, `museum-${s.day}`, 'who') * who.length)]!;
  e.morale = Math.min(100, e.morale + K().nostalgiaMorale);
  emit({ type: 'empirian_reaction', empirianId: e.id, kind: 'nostalgia', severity: 'info' });
}

/** How many pieces the studio's museums can show (the rest wait in the list). */
export function museumCapacity(s: GameState): number {
  return s.office.items.filter((it) => it.defId === 'studio_museum').length * K().slots;
}

/** The pieces on display: the newest first-of-their-kind first, up to the capacity (stable order). */
export function displayedPieces(s: GameState): MuseumPiece[] {
  const cap = museumCapacity(s);
  return [...museumOf(s)].sort((a, b) => K().order.indexOf(a.kind) - K().order.indexOf(b.kind) || a.day - b.day).slice(0, cap);
}
