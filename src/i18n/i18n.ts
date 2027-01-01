import type { TextRef } from '../sim/model/state';
import { es } from './es';
import { en } from './en';
import { PLATFORM_MAKER } from '../content/brands';
import { dayOfYear, yearOf } from '../sim/core/calendar';

/**
 * HW (D-187): names of the consoles designed during the game (the player's and the rivals'), so texts with
 * {x:platform} read them. The interface keeps it up to date from the state (the simulation stores only ids).
 */
const dynamicNames = new Map<string, { name: string; maker: string }>();
/** A console's name: the studio's is what the player wrote; a rival's is `@maker.n` (a text key). */
export function consoleName(name: string): string {
  return name.startsWith('@') ? t(`hw.cname.${name.slice(1)}`) : name;
}
/** A platform's name (fixed, or a console made during the game). */
export function platformName(id: string): string {
  const dyn = dynamicNames.get(id);
  return dyn ? consoleName(dyn.name) : t(`platform.${id}.name`);
}
/** A platform's one-line description (a console made during the game: who makes it). */
export function platformDesc(id: string): string {
  const dyn = dynamicNames.get(id);
  return dyn ? t('hw.platform_desc', { maker: dyn.maker }) : t(`platform.${id}.desc`);
}
export function setDynamicPlatformNames(names: Record<string, { name: string; maker: string }>): void {
  dynamicNames.clear();
  for (const [id, v] of Object.entries(names)) dynamicNames.set(id, v);
}

/**
 * Minimal internationalization. The simulation never contains player-facing
 * text: it stores TextRefs ({ key, params }) and the UI translates them here.
 *
 * Placeholders: {name} plain · {name:money} · {name:int} · {name:num1} (1 decimal)
 * · {name:date} (absolute day → «Año 1 — Día 234») · {name:when} («día 234 del año 1») · {name:dshort} («Año 1 · Día 234»)
 * · {name:pct} (0.42 → 42) · {name:price} · {name:topic} (topic id → name) · {name:size} · {name:skill} · {name:trait}
 * Plurals: if a `count` param exists and `<key>_one` / `<key>_other` exist, they are used.
 */
export type Catalog = Record<string, string>;
export type Locale = 'es' | 'en';

export const CATALOGS: Record<Locale, Catalog> = { es, en };
export const LOCALE_NAMES: Record<Locale, string> = { es: 'Español', en: 'English (borrador)' };
const INTL: Record<Locale, string> = { es: 'es-ES', en: 'en-US' };

let locale: Locale = 'es';

export function setLocale(l: Locale): void {
  locale = l;
}
export function getLocale(): Locale {
  return locale;
}

/** B2 (D-205): «Ana», «Ana y Teo», «Ana, Teo y Marta» (the joining word is translated). */
export function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${t('common.and')} ${names[names.length - 1]}`;
}

export function fmtInt(n: number): string {
  return Math.round(n).toLocaleString(INTL[locale]);
}
/** D-238: a short count for tight places (the HUD): 950 · 1,2 k · 35 k · 1,5 M. */
export function fmtCompact(n: number): string {
  const a = Math.abs(n);
  const f = (x: number, d: number) => x.toLocaleString(INTL[locale], { maximumFractionDigits: d });
  if (a < 1000) return fmtInt(n);
  if (a < 1e6) return `${f(n / 1000, a < 10000 ? 1 : 0)} k`;
  return `${f(n / 1e6, a < 1e7 ? 1 : 0)} M`;
}
export function fmtMoney(n: number): string {
  const v = Math.round(Math.abs(n)).toLocaleString(INTL[locale]);
  const sign = n < 0 ? '-' : '';
  return locale === 'en' ? `${sign}€${v}` : `${sign}${v} €`;
}
export function fmtPrice(n: number): string {
  const v = n.toLocaleString(INTL[locale], { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return locale === 'en' ? `€${v}` : `${v} €`;
}
export function fmtNum1(n: number): string {
  return n.toLocaleString(INTL[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function fmtNum2(n: number): string {
  return n.toLocaleString(INTL[locale], { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function lookup(key: string): string | undefined {
  return CATALOGS[locale][key] ?? CATALOGS.es[key];
}

export function t(key: string, params: Record<string, string | number> = {}): string {
  let template: string | undefined;
  if (typeof params.count === 'number') {
    const rule = new Intl.PluralRules(INTL[locale]).select(params.count);
    template = lookup(`${key}_${rule}`) ?? lookup(`${key}_other`);
  }
  template ??= lookup(key);
  if (template === undefined) {
    if (import.meta.env?.DEV) console.warn(`[i18n] missing key ${key}`);
    return key;
  }
  return template.replace(/\{(\w+)(?::(\w+))?\}/g, (_m, name: string, fmt?: string) => {
    const v = params[name];
    if (v === undefined) return `{${name}}`;
    switch (fmt) {
      case 'money': return fmtMoney(Number(v));
      case 'int': return fmtInt(Number(v));
      case 'compact': return fmtCompact(Number(v)); // D-238: 1,2 k · 35 k · 1,5 M
      case 'num1': return fmtNum1(Number(v));
      case 'num2': return fmtNum2(Number(v)); // EC (D-197): small score bonuses
      case 'pct': return fmtInt(Number(v) * 100);
      case 'price': return fmtPrice(Number(v));
      case 'topic': return t(`topic.${v}.name`);
      case 'tcat': return t(`tcat.${v}`); // D-140: a family of topics
      case 'size': return t(`size.${v}`);
      case 'skill': return t(`skill.${v}`);
      case 'item': return t(`item.${v}.name`);
      case 'kit': return t(`kit.${v}.name`); // B3 (D-206): a ready-made zone
      // M4: the calendar — {d:date} «Año 1 — Día 234» (titles, the HUD); {d:when} «día 234 del año 1» (in a sentence).
      case 'date': return t('cal.date', { year: yearOf(Number(v)), day: dayOfYear(Number(v)) });
      case 'when': return t('cal.when', { year: yearOf(Number(v)), day: dayOfYear(Number(v)) });
      // B1 (D-203): {d:dshort} «Año 4 · Día 212» (next to the money, in the tray): never the total day count.
      case 'dshort': return t('cal.short', { year: yearOf(Number(v)), day: dayOfYear(Number(v)) });
      case 'stage': return t(`office.${v}`); // M3: a building (room, studio, hq, campus)
      case 'company': return t(`company.${v}`);
      case 'rgame': { const [a, b, n] = String(v).split('-'); return `${t(`rgame.a.${a}`)} ${t(`rgame.b.${b}`)}${Number(n) > 1 ? ` ${n}` : ''}`; }
      case 'award': return t(`award.${v}`);
      case 'iteam': return t(`indie.team.${v}`);
      case 'audience': return t(`audience.${v}`);
      case 'tech': return t(`tech.${v}.name`);
      case 'branch': return t(`tech.branch.${v}`);
      case 'direction': return t(`direction.${v}`);
      case 'client': return t(`client.${v}`);
      case 'publisher': return t(`publisher.${v}`);
      case 'distributor': return t(`distributor.${v}`);
      case 'territory': return t(`territory.${v}`);
      case 'platform': { const dyn = dynamicNames.get(String(v)); return dyn ? consoleName(dyn.name) : t(`platform.${v}.name`); } // HW: consoles designed in the game have their own names
      case 'cname': return consoleName(String(v)); // HW: a console's name (a rival's is a key)
      case 'sstage': return t(`sstage.${v}`); // HW (D-184): the studio's stage
      case 'family': return t(`tcat.${v}`); // EC (D-197): a genre family
      case 'rtech': return t(`rtech.${v}`); // EC (D-199): a rival's technology move
      case 'know': return lookup(`know.area.${v}`) !== undefined ? t(`know.area.${v}`) : t(`tcat.${v}`); // EC (D-197): a know-how area
      case 'hwmaker': return v === 'player' ? t('hw.maker_player') : lookup(`brand.${v}.name`) !== undefined ? t(`brand.${v}.name`) : t(`company.${v}`); // HW (D-188)
      // Prerelease 1 (D-128): fictional brands, and the maker of a platform.
      case 'brand': return t(`brand.${v}.name`);
      case 'maker': { const dyn = dynamicNames.get(String(v)); if (dyn) return t('hw.maker_of', { maker: dyn.maker }); return t(`brand.${PLATFORM_MAKER[String(v)] ?? 'paneo'}.name`); }
      case 'ckind': return t(`ckind.${v}`);
      case 'trait': return t(`trait.${v}`);
      case 'debt': return t(`debt.${v}`);
      case 'side': return t(`side.${v}`); // G4 (D-235): what a trade-off gains or gives up
      case 'features': return String(v).split(',').filter(Boolean).map((f) => t(`feature.${f}`)).join(', ');
      default: return String(v);
    }
  });
}

export function tr(ref: TextRef | undefined): string {
  return ref ? t(ref.key, ref.params) : '';
}
