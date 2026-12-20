import { describe, expect, it } from 'vitest';
import { dayFrom, dayOfYear, isNewYear, yearOf } from '../../src/sim/core/calendar';
import { yearOf as financeYear } from '../../src/sim/systems/finance';
import { yearOfDay } from '../../src/sim/systems/community';
import { eraOf } from '../../src/sim/systems/industry';
import { setLocale, t } from '../../src/i18n/i18n';
import { Game } from '../../src/sim/game';
import { createNewGame } from '../../src/sim/state';
import { serialize, deserialize } from '../../src/sim/save/save';
import { SIM_CONFIG } from '../../src/sim/config';

describe('M4 calendar «Año N — Día D»', () => {
  it('years have 365 days; day 365 is the last of year 1 and 366 the first of year 2', () => {
    expect([yearOf(1), dayOfYear(1)]).toEqual([1, 1]);
    expect([yearOf(234), dayOfYear(234)]).toEqual([1, 234]);
    expect([yearOf(365), dayOfYear(365)]).toEqual([1, 365]);
    expect([yearOf(366), dayOfYear(366)]).toEqual([2, 1]);
    expect([yearOf(730), dayOfYear(730)]).toEqual([2, 365]);
    expect([yearOf(731), dayOfYear(731)]).toEqual([3, 1]);
    expect(isNewYear(365)).toBe(false);
    expect(isNewYear(366)).toBe(true);
    expect(isNewYear(1)).toBe(false);
    for (let d = 1; d < 2000; d += 37) expect(dayFrom(yearOf(d), dayOfYear(d))).toBe(d);
  });

  it('every part of the game uses the same calendar', () => {
    for (const d of [1, 364, 365, 366, 729, 730, 731, 1095, 1096]) {
      expect(financeYear(d)).toBe(yearOf(d));
      expect(yearOfDay(d)).toBe(yearOf(d));
    }
    // An era starts on the first day of its year, never on the last day of the previous one.
    const y = SIM_CONFIG.eras.onlineYear;
    expect(eraOf(dayFrom(y, 1) - 1)).toBe('garage');
    expect(eraOf(dayFrom(y, 1))).toBe('online');
  });

  it('dates read as «Año 1 — Día 234» and in sentences as «día 234 del año 1»', () => {
    setLocale('es');
    expect(t('common.day', { day: 234 })).toBe('Año 1 — Día 234');
    expect(t('common.day', { day: 366 })).toBe('Año 2 — Día 1');
    expect(t('contract.due', { day: 400 })).toBe('Entrega: día 35 del año 2');
    expect(t('title.save_line', { founder: 'Alex', day: 730, year: 2, games: 3 })).toContain('Año 2 — Día 365');
    setLocale('en');
    expect(t('common.day', { day: 234 })).toBe('Year 1 — Day 234');
    expect(t('contract.due', { day: 400 })).toBe('Due: day 35 of year 2');
    setLocale('es');
  });

  it('the date survives saving and loading across a year change, and the year closes once', () => {
    const s = createNewGame(9);
    s.setupComplete = true;
    s.day = 362;
    const g = new Game(s);
    let closes = 0;
    g.onUpdate((ev) => { for (const e of ev) if (e.type === 'year_closed') closes++; });
    while (g.state.day < 364) g.tick();
    const back = new Game(deserialize(serialize(g.state, { gameVersion: 't', savedAt: 't' })));
    back.onUpdate((ev) => { for (const e of ev) if (e.type === 'year_closed') closes++; });
    expect(back.state.day).toBe(364);
    while (back.state.day < 368) back.tick();
    expect(yearOf(back.state.day)).toBe(2);
    expect(dayOfYear(back.state.day)).toBe(3);
    expect(closes).toBe(1);
    // Loading on the first day of the year does not close it again.
    const again = new Game(deserialize(serialize(back.state, { gameVersion: 't', savedAt: 't' })));
    again.onUpdate((ev) => { for (const e of ev) if (e.type === 'year_closed') closes++; });
    while (again.state.day < 372) again.tick();
    expect(closes).toBe(1);
  });
});
