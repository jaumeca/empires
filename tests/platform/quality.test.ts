import { describe, expect, it } from 'vitest';
import { AdaptiveQuality, initialLevel, SLOW_FPS, SLOW_SECONDS } from '../../src/app/quality';

/** 0.39.0 (D-123): automatic graphics quality. */
describe('graphics quality (D-123)', () => {
  it('starts from what the device looks like', () => {
    expect(initialLevel({ coarse: false, minSide: 1080, memory: 16, cores: 12 })).toBe('high');
    expect(initialLevel({ coarse: true, minSide: 390, memory: 6, cores: 8 })).toBe('medium');
    expect(initialLevel({ coarse: false, minSide: 900, memory: 4, cores: 8 })).toBe('medium');
    expect(initialLevel({ coarse: true, minSide: 360, memory: 2, cores: 4 })).toBe('low');
    expect(initialLevel({ coarse: false, minSide: 1080 })).toBe('high'); // a browser that tells nothing
  });

  it('steps down one level after a few seconds of slow play, never up on its own', () => {
    const q = new AdaptiveQuality('high');
    let changed: string | null = null;
    for (let t = 0; t < (SLOW_SECONDS - 0.5) * 60; t++) changed = q.sample(SLOW_FPS - 4, 1000 / 60, true) ?? changed;
    expect(changed).toBeNull();
    for (let t = 0; t < 60; t++) changed = q.sample(SLOW_FPS - 4, 1000 / 60, true) ?? changed;
    expect(changed).toBe('medium');
    for (let t = 0; t < 60 * 60; t++) q.sample(60, 1000 / 60, true);
    expect(q.level).toBe('medium');
  });

  it('a short hitch, a paused world or a hidden app never lowers it', () => {
    const q = new AdaptiveQuality('high');
    for (let t = 0; t < 60 * 3; t++) q.sample(10, 1000 / 60, true);
    for (let t = 0; t < 60 * 10; t++) q.sample(60, 1000 / 60, true);
    for (let t = 0; t < 60 * 3; t++) q.sample(10, 1000 / 60, true);
    expect(q.level).toBe('high');
    for (let t = 0; t < 60 * 60; t++) q.sample(5, 1000 / 60, false);
    expect(q.level).toBe('high');
  });

  it('low is the floor', () => {
    const q = new AdaptiveQuality('low');
    for (let t = 0; t < 60 * 60; t++) expect(q.sample(5, 1000 / 60, true)).toBeNull();
  });
});
