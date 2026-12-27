/**
 * The building's windows (pure data). Moved here from render/models/furniture.ts (AJ4, D-216) so the simulation can
 * keep wall art off the windows; the renderer imports it from here. Units: floor voxels (one cell = 6 voxels).
 */
export type RoomStage = 'room' | 'studio' | 'hq' | 'campus';

/**
 * Prerelease 1 (D-132): each building has its own windows — a single window in the
 * first room, a pair in the studio, tall windows along the headquarters and big
 * glazing (also on the side wall) in the studio's own building. Positions are in
 * floor voxels along the wall: [start, width, bottom, top].
 */
export function stageWindows(stage: RoomStage | undefined, w: number, d: number): { back: [number, number, number, number][]; left: [number, number, number, number][] } {
  const spread = (width: number, gap: number, y0: number, y1: number) => {
    const n = Math.max(1, Math.floor((w - 16) / (width + gap)));
    const start = Math.round((w - (n * width + (n - 1) * gap)) / 2);
    return Array.from({ length: n }, (_, i) => [start + i * (width + gap), width, y0, y1] as [number, number, number, number]);
  };
  switch (stage) {
    case 'room': return { back: [[Math.min(40, w - 22), 16, 14, 30]], left: [] };
    case 'studio': return { back: [[Math.round(w * 0.3), 16, 14, 30], [Math.round(w * 0.65), 16, 14, 30]], left: [] };
    case 'hq': return { back: spread(12, 14, 8, 32), left: [[Math.round(d * 0.45), 12, 8, 32]] };
    case 'campus': return { back: spread(22, 6, 6, 33), left: [[Math.round(d * 0.2), 20, 6, 33], [Math.round(d * 0.6), 20, 6, 33]] };
    // Before Prerelease 1 (and the render tests): by width.
    default: return { back: (w >= 80 ? [40, 66] : [40]).map((x) => [x, 16, 14, 30] as [number, number, number, number]), left: [] };
  }
}
