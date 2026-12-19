import { describe, expect, it } from 'vitest';
import { BRANDS, PLATFORM_MAKER, makerOf } from '../../src/content/brands';
import { PLATFORMS } from '../../src/content/platforms';
import { es } from '../../src/i18n/es';
import { en } from '../../src/i18n/en';
import { setLocale, t } from '../../src/i18n/i18n';

/** Prerelease 1 (D-128): fictional brands — every platform has a maker, nothing borrows a real name. */
// Distinctive names in any case; names that are also common words only as a capitalised name.
const REAL = /\b(play ?station|playstadium|xbox|xtron|nintendo|game ?boy|sega|sony|microsoft|epic games|twitch|youtube|tiktok|twitter|instagram|facebook|logitech|razer|ubisoft|activision)\b/i;
const REAL_CASED = /\b(Windows|Switch|Steam|Google|Apple|Android|EA Sports)\b/;

describe('fictional brands (D-128)', () => {
  it('each brand has a name and a motto in both languages, a colour and a shape', () => {
    expect(new Set(BRANDS.map((b) => b.id)).size).toBe(BRANDS.length);
    for (const b of BRANDS) {
      for (const d of [es, en]) { expect(d[`brand.${b.id}.name`]).toBeTruthy(); expect(d[`brand.${b.id}.motto`]).toBeTruthy(); expect(d[`brand.kind.${b.kind}`]).toBeTruthy(); }
      expect(b.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('every platform has a maker brand, and families keep the same maker', () => {
    for (const p of PLATFORMS) expect(makerOf(p.id), p.id).toBeDefined();
    for (const p of PLATFORMS) if (p.successorOf) expect(PLATFORM_MAKER[p.id]).toBe(PLATFORM_MAKER[p.successorOf]);
  });

  it('no player-facing text uses a real brand name of the industry', () => {
    for (const d of [es, en]) for (const [k, v] of Object.entries(d)) expect(REAL.test(v) || REAL_CASED.test(v), `${k}: ${v}`).toBe(false);
  });

  it('the brands appear in the texts that name platforms (news, exclusive deals)', () => {
    setLocale('es');
    expect(t('news.platform_announced.title', { platform: 'kubo2' })).toBe('Hanami Electric anuncia Kubo Duo');
    expect(t('ledger.platforms.exclusive_deal', { platform: 'pip', pay: 1000, project: 'X' })).toContain('Pocketeer');
    setLocale('en');
    expect(t('news.platform_launched.title', { platform: 'nimbo' })).toContain('Cúmulo');
    setLocale('es');
  });
});
