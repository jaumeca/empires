/**
 * M4 (0.42.0): the studio's calendar — one place for years and days of the year.
 * Year 1 = days 1–365, year 2 = days 366–730… Day 365 is the last day of year 1
 * (never the first of year 2). Pure; used by the simulation and the interface.
 */
export const DAYS_PER_YEAR = 365;
export const DAYS_PER_WEEK = 7;

/** Year of the studio (1 = days 1–365). */
export const yearOf = (day: number): number => Math.floor((Math.max(1, day) - 1) / DAYS_PER_YEAR) + 1;

/** Day within its year (1–365). */
export const dayOfYear = (day: number): number => ((Math.max(1, day) - 1) % DAYS_PER_YEAR) + 1;

/** Absolute day from a year and a day of that year. */
export const dayFrom = (year: number, doy: number): number => (Math.max(1, year) - 1) * DAYS_PER_YEAR + Math.max(1, Math.min(DAYS_PER_YEAR, doy));

/** First day of a year (1, 366, 731…). */
export const isNewYear = (day: number): boolean => day > 1 && (day - 1) % DAYS_PER_YEAR === 0;
