/**
 * 0.39.0 (D-123): graphics quality — the player's choice, or automatic.
 * Automatic starts from what the device looks like (a phone or a small
 * touch screen, few cores or little memory → medium or low; a computer →
 * high) and steps DOWN one level when the game stays slow for a few seconds
 * of real play (never up on its own: no flickering between levels). The level
 * it settled on is remembered on this device.
 */
export type QualityLevel = 'high' | 'medium' | 'low';
export type QualityPref = 'auto' | QualityLevel;
export const QUALITY_PREFS: readonly QualityPref[] = ['auto', 'high', 'medium', 'low'];

export interface DeviceHints {
  /** A touch screen as the main pointer. */
  coarse: boolean;
  /** The screen's shorter side, in CSS pixels. */
  minSide: number;
  /** navigator.deviceMemory (GB), where the browser tells it. */
  memory?: number;
  /** navigator.hardwareConcurrency. */
  cores?: number;
}

export function initialLevel(d: DeviceHints): QualityLevel {
  const weak = (d.memory !== undefined && d.memory <= 2) || (d.cores !== undefined && d.cores <= 2);
  if (weak) return 'low';
  const modest = (d.memory !== undefined && d.memory <= 4) || (d.cores !== undefined && d.cores <= 4);
  if (d.coarse || d.minSide < 600 || modest) return 'medium';
  return 'high';
}

/** Below this frame rate, sustained for `slowSeconds` of real play, automatic quality steps down. */
export const SLOW_FPS = 24;
export const SLOW_SECONDS = 6;

export class AdaptiveQuality {
  private slow = 0;
  constructor(public level: QualityLevel) {}
  /**
   * One frame: its smoothed fps, its duration, and whether it counts (visible,
   * world running). Returns the new level when it steps down, else null.
   */
  sample(fps: number, dtMs: number, counts: boolean): QualityLevel | null {
    if (!counts || this.level === 'low') return null;
    if (fps < SLOW_FPS) this.slow += dtMs / 1000;
    else this.slow = Math.max(0, this.slow - (dtMs / 1000) * 2);
    if (this.slow < SLOW_SECONDS) return null;
    this.slow = 0;
    this.level = this.level === 'high' ? 'medium' : 'low';
    return this.level;
  }
}
