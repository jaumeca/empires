import { describe, expect, it } from 'vitest';
import { cleanStack, ErrorLog, MAX_ENTRIES, type LogStore } from '../../src/platform/errorLog';

/** 0.45.0 (E6): the local error record — bounded, no game content, never sent, never breaks the game. */
const mem = (): LogStore & { v: string | null; writes: number } => {
  const s = { v: null as string | null, writes: 0, get: () => s.v, set: (x: string) => { s.v = x; s.writes++; }, remove: () => { s.v = null; } };
  return s;
};
const clock = () => { let n = 0; return () => `2026-12-22T00:00:${String(n++ % 60).padStart(2, '0')}Z`; };

describe('ErrorLog', () => {
  it('keeps at most MAX entries, oldest dropped, and survives a restart', () => {
    const st = mem();
    const log = new ErrorLog(st, clock());
    for (let i = 0; i < MAX_ENTRIES + 12; i++) log.note('error', `boom ${i}`);
    expect(log.list().length).toBe(MAX_ENTRIES);
    expect(log.list()[0]!.msg).toBe('boom 12');
    const again = new ErrorLog(st, clock());
    expect(again.list().length).toBe(MAX_ENTRIES);
    expect(again.list()[MAX_ENTRIES - 1]!.msg).toBe(`boom ${MAX_ENTRIES + 11}`);
  });

  it('a repeated error becomes one entry with a count (a frame loop cannot flood it)', () => {
    const log = new ErrorLog(mem(), clock());
    for (let i = 0; i < 500; i++) log.note('error', 'same', { where: 'scene.ts:10' });
    expect(log.list().length).toBe(1);
    expect(log.list()[0]!.count).toBe(500);
  });

  it('cuts long messages and stacks, and strips page addresses and query strings', () => {
    const log = new ErrorLog(mem(), clock());
    log.note('error', 'x'.repeat(5000), { stack: `Error\n    at f (https://empires.top/assets/index-abc.js?v=1:1:2)\n${'    at g (file:///a/b.js:1:1)\n'.repeat(200)}` });
    const e = log.list()[0]!;
    expect(e.msg.length).toBeLessThanOrEqual(300);
    expect(e.stack!.length).toBeLessThanOrEqual(800);
    expect(e.stack).not.toContain('https://');
    expect(e.stack).not.toContain('?v=1');
    expect(cleanStack('at f (capacitor://localhost/assets/main.js:3:4)')).toBe('at f (main.js:3:4)');
  });

  it('captures thrown values of any shape', () => {
    const log = new ErrorLog(mem(), clock());
    log.capture(new TypeError('bad thing'), 'tick');
    log.capture('just a string');
    log.capture(null);
    expect(log.list().map((e) => e.msg)).toEqual(['TypeError: bad thing', 'just a string', 'null']);
    expect(log.list()[0]!.where).toBe('tick');
  });

  it('never throws: a broken or full store, or a damaged record, leaves the game running', () => {
    const broken: LogStore = { get: () => '{not json', set: () => { throw new Error('quota'); }, remove: () => { throw new Error('x'); } };
    const log = new ErrorLog(broken, clock());
    expect(log.list()).toEqual([]);
    expect(() => log.note('error', 'a')).not.toThrow();
    expect(() => log.clear()).not.toThrow();
    expect(() => new ErrorLog(null).note('save', 'no store at all')).not.toThrow();
  });

  it('the report holds what support needs and nothing about the game (the caller chooses the fields)', () => {
    const log = new ErrorLog(mem(), clock());
    log.note('save', 'quick save failed: write (quota)');
    const r = log.report({ version: '0.45.0', platform: 'web', storageKB: 120 });
    expect(r).toContain('version: 0.45.0');
    expect(r).toContain('[save]');
    expect(r).toContain('quota');
    log.clear();
    expect(log.report({})).toContain('none');
  });
});
