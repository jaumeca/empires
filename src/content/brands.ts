/**
 * Fictional brands of the EMPIRES world (Prerelease 1, D-128). Pure data, safe to
 * import from sim/. Every name is original: each brand plays a role players know
 * from the real industry (a console maker, a PC store, a streaming site…) without
 * borrowing a real name, logo, typeface or look. Names are proper nouns (the same
 * in every language) and live in src/i18n as `brand.<id>.name`, with a one-line
 * motto `brand.<id>.motto`. The look is a colour and a simple badge shape, drawn by
 * the UI — no image copies anything.
 */
export type BrandKind = 'hardware' | 'store' | 'os' | 'streaming' | 'social' | 'search' | 'peripherals';

export interface BrandDef {
  id: string;
  kind: BrandKind;
  /** Badge colour (CSS). */
  color: string;
  /** Badge shape: how the brand's mark is drawn. */
  shape: 'circle' | 'square' | 'diamond' | 'pill';
  /** The year (game year, 1 = founding) it entered the business, for the industry's history. */
  since: number;
}

export const BRANDS: readonly BrandDef[] = [
  { id: 'hanami', kind: 'hardware', color: '#d9534f', shape: 'circle', since: -12 },
  { id: 'pocketeer', kind: 'hardware', color: '#3f8fd2', shape: 'pill', since: -20 },
  { id: 'cumulo', kind: 'hardware', color: '#6c5ce7', shape: 'diamond', since: 2 },
  { id: 'paneo', kind: 'os', color: '#2d9cdb', shape: 'square', since: -30 },
  { id: 'vapora', kind: 'store', color: '#4a5568', shape: 'circle', since: -6 },
  { id: 'streamnest', kind: 'streaming', color: '#8e44ad', shape: 'square', since: -3 },
  { id: 'glimmer', kind: 'social', color: '#e67e22', shape: 'diamond', since: -2 },
  { id: 'chirpy', kind: 'social', color: '#1abc9c', shape: 'circle', since: -8 },
  { id: 'seekr', kind: 'search', color: '#27ae60', shape: 'pill', since: -15 },
  { id: 'clickit', kind: 'peripherals', color: '#34495e', shape: 'square', since: -10 },
];

/** Who makes each platform (the PC has no maker: it runs Paneo and sells through Vapora). */
export const PLATFORM_MAKER: Record<string, string> = {
  pc: 'paneo',
  kubo: 'hanami', kubo2: 'hanami', kubo3: 'hanami',
  pip: 'pocketeer', pip2: 'pocketeer', pip3: 'pocketeer',
  nimbo: 'cumulo',
};

/** The digital store PC games sell through (its fee is SIM_CONFIG's store cut). */
export const PC_STORE = 'vapora';
/** Where the content creators of the story events stream. */
export const STREAMING_SITE = 'streamnest';

export function getBrand(id: string): BrandDef | undefined {
  return BRANDS.find((b) => b.id === id);
}

export function makerOf(platformId: string): BrandDef | undefined {
  const id = PLATFORM_MAKER[platformId];
  return id ? getBrand(id) : undefined;
}
