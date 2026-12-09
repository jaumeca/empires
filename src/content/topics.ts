/**
 * Fictional, contemporary game topics (D-021). Pure data, safe to import from sim/.
 * Texts live in src/i18n.
 * `idealFocus`: 0 = all design, 1 = all tech. `interest`: base market interest (0-1).
 */
import type { TechUnlock } from './tech';

export interface TopicDef {
  id: string;
  /** 0.36.0 (D-102): a genre the studio must research first (tier-2 tool). */
  requires?: TechUnlock;
  /** Name and blurb are translated via i18n keys `topic.<id>.name` / `.blurb`. */
  interest: number;
  idealFocus: number;
}

export const TOPICS: readonly TopicDef[] = [
  { id: 'space-farm', interest: 0.7, idealFocus: 0.35 },
  { id: 'kart', interest: 0.75, idealFocus: 0.7 },
  { id: 'cat-puzzle', interest: 0.6, idealFocus: 0.25 },
  { id: 'pirates', interest: 0.65, idealFocus: 0.45 },
  { id: 'cooking', interest: 0.55, idealFocus: 0.4 },
  { id: 'robots', interest: 0.6, idealFocus: 0.75 },
  // 0.36.0 (D-102): genres opened by research (a simulation engine; a story engine).
  { id: 'city', interest: 0.65, idealFocus: 0.6, requires: 'topic_city' },
  { id: 'mystery', interest: 0.6, idealFocus: 0.3, requires: 'topic_mystery' },
];

/** The genres every studio has from the start (the RNG-driven world only walks these, plus the opened ones by hash). */
export const BASE_TOPICS: readonly TopicDef[] = TOPICS.filter((t) => !t.requires);

export function getTopic(id: string): TopicDef {
  const t = TOPICS.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown topic ${id}`);
  return t;
}
