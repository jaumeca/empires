import { describe, expect, it } from 'vitest';
import { classify, MAX_NOTICES, NoticeTray } from '../../src/ui/notifications';
import { FIRST_SESSIONS, IconSeen, parseSeen } from '../../src/ui/iconHints';
import { parsePrefs, TEXT_SCALE } from '../../src/ui/a11y';

/** 0.45.0: the pure parts of the notice tray (D4), icon labels (D2) and accessibility prefs (D8). */
describe('notice tray (D4)', () => {
  it('keeps the last 30, newest first; the same notice twice is one entry, counted and moved up', () => {
    const tray = new NoticeTray();
    for (let i = 0; i < MAX_NOTICES + 10; i++) tray.push({ text: `n${i}`, icon: 'check', level: 'info', day: i });
    expect(tray.list().length).toBe(MAX_NOTICES);
    expect(tray.newestFirst()[0]!.text).toBe(`n${MAX_NOTICES + 9}`);
    tray.push({ text: 'n15', icon: 'check', level: 'info', day: 99 });
    expect(tray.list().length).toBe(MAX_NOTICES);
    expect(tray.newestFirst()[0]).toMatchObject({ text: 'n15', count: 2, day: 99 });
  });
  it('a flood at 8x stays light: thousands of repeats are still one entry', () => {
    const tray = new NoticeTray();
    for (let i = 0; i < 5000; i++) tray.push({ text: 'Bug!', icon: 'bug', level: 'important', day: i });
    expect(tray.list().length).toBe(1);
    expect(tray.list()[0]!.count).toBe(5000);
  });
  it('three levels and unread counts; reading clears them', () => {
    const tray = new NoticeTray();
    tray.push({ text: 'a', icon: 'alert', level: 'important', day: 1 });
    tray.push({ text: 'b', icon: 'star', level: 'info', day: 1 });
    tray.push({ text: 'c', icon: 'chat', level: 'secondary', day: 1 });
    expect([tray.unread(), tray.unread('important')]).toEqual([3, 1]);
    tray.markAllRead();
    expect(tray.unread()).toBe(0);
  });
  it('level and destination from the icon (a project notice goes to the project only when there is one)', () => {
    expect(classify('alert', false).level).toBe('important');
    expect(classify('coin', false)).toEqual({ level: 'info', go: 'finance' });
    expect(classify('bone', false).go).toBe('pets');
    expect(classify('heart', false).go).toBeUndefined(); // hearts are used for many things (memories, fans, plants): no guessed destination
    expect(classify('rocket', true).go).toBe('project');
    expect(classify('rocket', false).go).toBeUndefined();
    expect(classify('chat', true).level).toBe('secondary');
  });
});

describe('icon labels (D2)', () => {
  it('a button shows its name the first sessions only; a session counts once', () => {
    let v: string | null = null;
    const store = { get: () => v, set: (x: string) => { v = x; } };
    for (let session = 1; session <= FIRST_SESSIONS + 2; session++) {
      const seen = new IconSeen(store);
      const first = seen.showLabel('hud-team');
      expect(seen.showLabel('hud-team')).toBe(first); // asked again in the same session: same answer, no extra count
      expect(first).toBe(session <= FIRST_SESSIONS);
    }
  });
  it('damaged data is ignored', () => {
    expect(parseSeen('{bad')).toEqual({});
    expect(parseSeen('{"a":-1,"b":"x","c":2.7}')).toEqual({ c: 2 });
  });
});

describe('accessibility prefs (D8)', () => {
  it('three text sizes, reduced motion, safe defaults', () => {
    expect(parsePrefs(null)).toEqual({ text: 'm', motion: 'auto' });
    expect(parsePrefs('{"text":"xl","motion":"reduce"}')).toEqual({ text: 'xl', motion: 'reduce' });
    expect(parsePrefs('{"text":"huge"}')).toEqual({ text: 'm', motion: 'auto' });
    expect(parsePrefs('not json')).toEqual({ text: 'm', motion: 'auto' });
    expect(Object.keys(TEXT_SCALE)).toEqual(['m', 'l', 'xl']);
  });
});

import { hypeTrend, hypeWord, projectSummary } from '../../src/ui/projectSummary';
describe('project panel summary (D3)', () => {
  const base = { day: 10, deadline: 40, openEnded: false, polish: false, needDays: 20, quality: [6.5, 7.5] as [number, number], knownBugs: 2, energy: 80 };
  it('on time, good and clean: all fine, and the lead is happy', () => {
    expect(projectSummary(base)).toEqual({ date: 'ok', quality: 'ok', bugs: 'ok', say: 'good', mood: 'happy' });
  });
  it('the most urgent problem is what the lead talks about', () => {
    expect(projectSummary({ ...base, needDays: 60 }).say).toBe('late');
    expect(projectSummary({ ...base, knownBugs: 30 }).say).toBe('bugs');
    expect(projectSummary({ ...base, energy: 10 }).say).toBe('tired');
    expect(projectSummary({ ...base, quality: [3, 4] }).say).toBe('weak');
    expect(projectSummary({ ...base, needDays: 33 }).date).toBe('warn');
    expect(projectSummary({ ...base, polish: true, needDays: 0 }).say).toBe('ready');
    expect(projectSummary({ ...base, openEnded: true }).date).toBe('bad');
  });
  it('interest in words and its trend', () => {
    expect([0, 1, 3, 6].map(hypeWord)).toEqual(['none', 'some', 'keen', 'buzz']);
    expect(hypeTrend(undefined, 2)).toBe('flat');
    expect(hypeTrend({ day: 3, hype: 2, prev: 1 }, 2)).toBe('up');
    expect(hypeTrend({ day: 3, hype: 2, prev: 3 }, 2)).toBe('down');
  });
});
