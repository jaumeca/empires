/**
 * Fictional, contemporary game topics (D-021). Pure data, safe to import from sim/.
 * Texts live in src/i18n.
 * `idealFocus`: 0 = all design, 1 = all tech. `interest`: base market interest (0-1).
 */
import type { TechUnlock } from './tech';

/** D-140: families of topics (what kind of world the game is set in). */
export const TOPIC_CATEGORIES = ['historical', 'futuristic', 'fantasy', 'scifi', 'mystery', 'exploration', 'adventure', 'daily', 'sports', 'humour', 'survival', 'management', 'experimental'] as const;
export type TopicCategory = (typeof TOPIC_CATEGORIES)[number];

export interface TopicDef {
  id: string;
  /** 0.36.0 (D-102): a genre the studio must research first (tier-2 tool). */
  requires?: TechUnlock;
  /** Name and blurb are translated via i18n keys `topic.<id>.name` / `.blurb`. */
  interest: number;
  idealFocus: number;
  /** D-139: what players of this genre care about most (critics weigh those aspects more). */
  stresses?: readonly ('graphics' | 'sound' | 'gameplay' | 'story' | 'innovation' | 'content')[];
  /** D-140: its family (features, platforms and lessons look at it). */
  category: TopicCategory;
  /** D-140: opened by the studio's progress (own games released, reputation); once open, it stays open. */
  /** R-022 (D-201): advanced topics open late by count; the family's experience is the main way in. */
  opens?: { games: number; rep?: number; /** EC (D-197): …or this experience of the studio (whichever comes first). */ know?: { area: string; level: number } };
  /** D-140: how each audience takes it (−1 dislikes … +1 loves; missing = neutral). */
  audience?: { family?: number; core?: number };
}

export const TOPICS: readonly TopicDef[] = [
  { id: 'space-farm', interest: 0.7, idealFocus: 0.35, stresses: ['content', 'graphics'], category: 'scifi' },
  { id: 'kart', interest: 0.75, idealFocus: 0.7, stresses: ['gameplay', 'sound'], category: 'sports' },
  { id: 'cat-puzzle', interest: 0.6, idealFocus: 0.25, stresses: ['gameplay', 'innovation'], category: 'humour' },
  { id: 'pirates', interest: 0.65, idealFocus: 0.45, stresses: ['story', 'content'], category: 'adventure' },
  { id: 'cooking', interest: 0.55, idealFocus: 0.4, stresses: ['gameplay', 'content'], category: 'daily' },
  { id: 'robots', interest: 0.6, idealFocus: 0.75, stresses: ['graphics', 'gameplay'], category: 'futuristic' },
  // 0.36.0 (D-102): genres opened by research (a simulation engine; a story engine).
  { id: 'city', interest: 0.65, idealFocus: 0.6, requires: 'topic_city', stresses: ['content', 'innovation'], category: 'management' },
  { id: 'mystery', interest: 0.6, idealFocus: 0.3, requires: 'topic_mystery', stresses: ['story', 'sound'], category: 'mystery' },
  // D-140: more worlds to make games about, opened as the studio grows (own games released, reputation).
  { id: 'island-life', interest: 0.62, idealFocus: 0.3, stresses: ['content', 'gameplay'], category: 'daily', opens: { games: 1 }, audience: { family: 1, core: -0.5 } },
  { id: 'castles', interest: 0.6, idealFocus: 0.55, stresses: ['content', 'graphics'], category: 'historical', opens: { games: 2 }, audience: { core: 0.5 } },
  { id: 'jungle-ruins', interest: 0.64, idealFocus: 0.5, stresses: ['content', 'gameplay'], category: 'adventure', opens: { games: 2 } },
  { id: 'football', interest: 0.72, idealFocus: 0.65, stresses: ['gameplay', 'sound'], category: 'sports', opens: { games: 2 }, audience: { family: 0.5 } },
  { id: 'dragons', interest: 0.66, idealFocus: 0.4, stresses: ['story', 'content'], category: 'fantasy', opens: { games: 3 }, audience: { core: 0.5 } },
  { id: 'deep-sea', interest: 0.56, idealFocus: 0.45, stresses: ['graphics', 'sound'], category: 'exploration', opens: { games: 3 }, audience: { family: 0.5 } },
  { id: 'office-pranks', interest: 0.55, idealFocus: 0.25, stresses: ['innovation', 'gameplay'], category: 'humour', opens: { games: 3 }, audience: { family: 0.5 } },
  { id: 'cyber-city', interest: 0.66, idealFocus: 0.7, stresses: ['graphics', 'sound'], category: 'futuristic', opens: { games: 10, know: { area: 'futuristic', level: 2 } }, audience: { family: -0.5, core: 1 } },
  { id: 'pet-cafe', interest: 0.58, idealFocus: 0.3, stresses: ['gameplay', 'graphics'], category: 'daily', opens: { games: 10, know: { area: 'daily', level: 2 } }, audience: { family: 1 } },
  { id: 'theme-park', interest: 0.62, idealFocus: 0.55, stresses: ['content', 'gameplay'], category: 'management', opens: { games: 5 }, audience: { family: 0.5 } },
  { id: 'alien-contact', interest: 0.6, idealFocus: 0.45, stresses: ['story', 'innovation'], category: 'scifi', opens: { games: 12, know: { area: 'scifi', level: 2 } } },
  { id: 'skate', interest: 0.58, idealFocus: 0.7, stresses: ['gameplay', 'sound'], category: 'sports', opens: { games: 12, know: { area: 'sports', level: 2 } }, audience: { core: 0.5 } },
  { id: 'frozen-wild', interest: 0.6, idealFocus: 0.55, stresses: ['content', 'sound'], category: 'survival', opens: { games: 6 }, audience: { family: -0.5, core: 1 } },
  { id: 'pharaohs', interest: 0.58, idealFocus: 0.4, stresses: ['story', 'graphics'], category: 'historical', opens: { games: 14, know: { area: 'historical', level: 2 } } },
  { id: 'ghost-hotel', interest: 0.6, idealFocus: 0.3, stresses: ['sound', 'story'], category: 'mystery', opens: { games: 10, know: { area: 'mystery', level: 2 } }, audience: { family: -1, core: 0.5 } },
  { id: 'one-button', interest: 0.48, idealFocus: 0.2, stresses: ['innovation', 'gameplay'], category: 'experimental', opens: { games: 8, rep: 35 }, audience: { family: 0.5, core: -0.5 } },
  { id: 'wizard-school', interest: 0.66, idealFocus: 0.35, stresses: ['story', 'gameplay'], category: 'fantasy', opens: { games: 16, know: { area: 'fantasy', level: 2 } }, audience: { family: 0.5 } },
  { id: 'zombie-farm', interest: 0.6, idealFocus: 0.5, stresses: ['gameplay', 'content'], category: 'survival', opens: { games: 16, know: { area: 'survival', level: 2 } }, audience: { family: -0.5, core: 0.5 } },
  { id: 'time-travel', interest: 0.6, idealFocus: 0.4, stresses: ['story', 'innovation'], category: 'futuristic', opens: { games: 20, rep: 45, know: { area: 'futuristic', level: 3 } }, audience: { core: 0.5 } },
  { id: 'hospital', interest: 0.55, idealFocus: 0.45, stresses: ['content', 'innovation'], category: 'management', opens: { games: 18, know: { area: 'management', level: 2 } } },
  { id: 'space-station', interest: 0.6, idealFocus: 0.65, stresses: ['content', 'innovation'], category: 'scifi', opens: { games: 22, rep: 50, know: { area: 'scifi', level: 3 } }, audience: { core: 1, family: -0.5 } },
  { id: 'dream-logic', interest: 0.46, idealFocus: 0.3, stresses: ['innovation', 'sound'], category: 'experimental', opens: { games: 24, rep: 55, know: { area: 'experimental', level: 2 } }, audience: { core: 1, family: -0.5 } },
];

/** The genres every studio has from the start (the RNG-driven world only walks these, plus the opened ones by hash). */
export const BASE_TOPICS: readonly TopicDef[] = TOPICS.filter((t) => !t.requires && !t.opens);
/** The topics before D-140, in their order (systems that pick by hash keep their sequence). */
export const CLASSIC_TOPICS: readonly TopicDef[] = TOPICS.filter((t) => !t.opens);

export function getTopic(id: string): TopicDef {
  const t = TOPICS.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown topic ${id}`);
  return t;
}
