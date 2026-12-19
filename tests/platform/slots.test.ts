import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '../../src/platform/storage';
import { MANUAL_SLOTS, SaveManager } from '../../src/platform/saveManager';
import { autoplay } from '../../src/sim/autoplay';
import { createNewGame } from '../../src/sim/state';

/** Prerelease 1 (D-131): manual save slots for the main menu's «Load». */
const meta = { gameVersion: 'test', now: () => '2026-12-19T10:00:00Z' };
const a = autoplay({ seed: 11, weeksAfter: 2 }).state;
const b = createNewGame(12);

describe('manual save slots', () => {
  it('lists the automatic slot and three manual ones, empty at first', () => {
    const m = new SaveManager(new MemoryStorage(), meta);
    const list = m.list();
    expect(list.map((x) => x.slot)).toEqual(['auto', ...MANUAL_SLOTS]);
    expect(list.every((x) => x.empty)).toBe(true);
  });
  it('saves to a slot and summarizes it (studio, founder, day, money, games, date, version)', () => {
    const m = new SaveManager(new MemoryStorage(), meta);
    expect(m.saveTo('slot.2', a)).toBe(true);
    const i = m.info('slot.2');
    expect(i).toMatchObject({ ok: true, empty: false, company: a.company.name, day: a.day, games: a.projects.filter((p) => p.result).length, savedAt: '2026-12-19T10:00:00Z', gameVersion: 'test' });
    expect(i.founder).toBe(a.empirians.find((e) => e.id === a.founderId)!.name);
  });
  it('a manual slot never touches the automatic save or its backups', () => {
    const st = new MemoryStorage();
    const m = new SaveManager(st, meta);
    m.save(b);
    const before = ['auto', 'auto.bak1', 'auto.bak2'].map((k) => st.read(k));
    m.saveTo('slot.1', a);
    m.deleteSlot('slot.1');
    expect(['auto', 'auto.bak1', 'auto.bak2'].map((k) => st.read(k))).toEqual(before);
  });
  it('loading a slot goes through importText: it becomes the current game, the previous one a backup', () => {
    const st = new MemoryStorage();
    const m = new SaveManager(st, meta);
    m.save(b);
    m.saveTo('slot.3', a);
    const state = m.importText(m.readSlot('slot.3'));
    expect(state).toEqual(a);
    expect(m.load().state).toEqual(a);
    expect(st.read('auto.bak1')).toContain(`"seed":${b.seed}`);
    expect(m.info('slot.3').ok).toBe(true); // the slot keeps its copy
  });
  it('deleting keeps one copy aside; an empty slot cannot be read', () => {
    const st = new MemoryStorage();
    const m = new SaveManager(st, meta);
    m.saveTo('slot.1', a);
    expect(m.deleteSlot('slot.1')).toBe(true);
    expect(m.info('slot.1').empty).toBe(true);
    expect(st.read('deleted.slot.1')).toBeTruthy();
    expect(() => m.readSlot('slot.1')).toThrow();
    expect(m.deleteSlot('slot.1')).toBe(false);
  });
  it('a damaged slot is reported, not loaded', () => {
    const st = new MemoryStorage();
    const m = new SaveManager(st, meta);
    m.saveTo('slot.2', a);
    st.write('slot.2', st.read('slot.2')!.replace('"day":', '"day":9'));
    expect(m.info('slot.2')).toMatchObject({ ok: false, empty: false, problem: 'corrupted' });
    expect(() => m.readSlot('slot.2')).toThrow();
  });
  it('a failed write leaves the slot as it was', () => {
    const st = new MemoryStorage();
    const m = new SaveManager(st, meta);
    m.saveTo('slot.1', b);
    const orig = st.read('slot.1');
    const write = st.write.bind(st);
    st.write = (k: string, v: string) => (k === 'slot.1' ? false : write(k, v));
    expect(m.saveTo('slot.1', a)).toBe(false);
    expect(st.read('slot.1')).toBe(orig);
    expect(st.read('slot.1.tmp')).toBeNull();
  });
});
