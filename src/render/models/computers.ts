import { P } from '../palette';
import { VoxelGrid } from '../voxel';
import type { ModelPart } from './catalogModels';

/**
 * M3: the computer line, each model with its own look on the desk (original,
 * code-defined voxel models, same palette and scale as the rest of the office).
 * Coordinates are desk-local voxels relative to the desk's `monitorX` anchor;
 * monitors stand on the desktop (y = 10), front facing +z. The glowing screen is
 * a separate plane drawn by the scene: `screen` says where the main one is.
 */
export interface ComputerLook { parts: ModelPart[]; screen: { x: number; y: number; z: number; w: number; h: number } }

interface Mon { x: number; w: number; h: number; c: number; bezel?: number; arm?: boolean; deep?: number; y?: number }

function monitor(m: Mon): VoxelGrid {
  const deep = m.deep ?? 2;
  const g = new VoxelGrid(m.w, m.h + 3, deep + 2);
  const mid = Math.floor(m.w / 2);
  if (m.arm) {
    g.box(mid - 1, 0, 0, mid + 1, 3, 1, P.metalDark); // clamp arm from behind
  } else {
    g.box(mid - 2, 0, 0, mid + 2, 1, 3, m.c); // foot
    g.box(mid - 1, 1, 1, mid + 1, 3, 2, m.c); // neck
  }
  g.box(0, 3, 1, m.w, m.h + 3, 1 + deep, m.c);
  if (m.bezel) { g.box(0, 3, deep, m.w, 4, 1 + deep, m.bezel); g.box(0, m.h + 2, deep, m.w, m.h + 3, 1 + deep, m.bezel); }
  return g;
}

function keyboard(c1: number, c2: number, w = 8): VoxelGrid {
  const g = new VoxelGrid(w, 1, 3);
  g.box(0, 0, 0, w, 1, 3, (x, _y, z) => ((x + z) % 2 === 0 ? c1 : c2));
  return g;
}

function rgbKeyboard(): VoxelGrid {
  const cols = [P.coral, P.mustard, P.mint, P.sky, P.lavender];
  const g = new VoxelGrid(8, 1, 3);
  g.box(0, 0, 0, 8, 1, 3, (x) => cols[Math.floor(x / 2) % cols.length]!);
  return g;
}

function tower(w: number, h: number, d: number, body: number, lights: number[] = [], panel?: number): VoxelGrid {
  const g = new VoxelGrid(w, h, d);
  g.box(0, 0, 0, w, h, d, body);
  lights.forEach((c, i) => g.box(0, 2 + i * 3, d - 1, w, 3 + i * 3, d, c));
  if (panel) g.box(0, 1, 1, 1, h - 1, d - 1, panel); // side window
  return g;
}

function tablet(big = false): VoxelGrid {
  const w = big ? 9 : 7, d = big ? 6 : 5;
  const g = new VoxelGrid(w, 1, d);
  g.box(0, 0, 0, w, 1, d, P.plastic);
  g.box(1, 0, 1, w - 1, 1, d - 1, P.ink);
  g.set(w - 1, 0, d - 1, P.coral); // stylus
  return g;
}

function speaker(c: number): VoxelGrid {
  const g = new VoxelGrid(2, 4, 2);
  g.box(0, 0, 0, 2, 4, 2, c);
  g.set(0, 2, 1, P.metalDark); g.set(1, 2, 1, P.metalDark);
  return g;
}

function glassCore(): VoxelGrid {
  const g = new VoxelGrid(6, 10, 6);
  g.box(0, 0, 0, 6, 1, 6, P.metalDark); g.box(0, 9, 0, 6, 10, 6, P.metalDark);
  for (const [x, z] of [[0, 0], [5, 0], [0, 5], [5, 5]]) g.box(x!, 1, z!, x! + 1, 9, z! + 1, P.metal);
  g.box(2, 2, 2, 4, 8, 4, (_x, y) => (y % 2 === 0 ? P.screenGlow : P.mint)); // the glowing core
  return g;
}

function cube(c: number, glow: number): VoxelGrid {
  const g = new VoxelGrid(5, 5, 5);
  g.box(0, 0, 0, 5, 5, 5, c);
  g.box(1, 1, 4, 4, 2, 5, glow);
  return g;
}

/** Monitor part + where its screen plane goes. */
function mon(m: Mon, z = 2): { part: ModelPart; pole?: ModelPart; screen: ComputerLook['screen'] } {
  const y = m.y ?? 10;
  const deep = m.deep ?? 2;
  // A monitor on an arm: a post from the desk up to the back of the screen, on a small clamp.
  const pole = m.arm ? (() => { const g = new VoxelGrid(3, y - 10 + 5, 2); g.box(0, 0, 0, 3, 1, 2, P.metalDark); g.box(1, 0, 0, 2, y - 10 + 5, 1, P.metalDark); return { grid: g, at: [m.x + Math.floor(m.w / 2) - 1, 10, z - 1] as [number, number, number] }; })() : undefined;
  return {
    part: { grid: monitor(m), at: [m.x, y, z] },
    ...(pole ? { pole } : {}),
    screen: { x: m.x + m.w / 2, y: y + 3 + m.h / 2, z: z + 1 + deep + 0.02, w: m.w - 2, h: m.h - 2 },
  };
}

const KB: [number, number, number] = [2, 10, 7];

/** The look of the M3 models (null: one of the original five, drawn by catalogModels). */
export function computerLook(id: string): ComputerLook | null {
  switch (id) {
    case 'pc_recycled': {
      const a = mon({ x: 1, w: 10, h: 7, c: P.metal, bezel: P.mustard });
      return { parts: [a.part, { grid: keyboard(P.plasticLight, P.metal), at: KB }, { grid: tower(4, 9, 8, P.metal, [P.mustard], P.plasticLight), at: [13, 10, 1] }], screen: a.screen };
    }
    case 'pc_beige': {
      const a = mon({ x: 0, w: 10, h: 8, c: P.cream, deep: 4, bezel: P.wallShade });
      return { parts: [a.part, { grid: keyboard(P.cream, P.wallShade), at: [2, 10, 8] }, { grid: tower(5, 10, 8, P.cream, [P.mint]), at: [13, 10, 1] }], screen: { ...a.screen, z: 2 + 5 + 0.02 } };
    }
    case 'pc_allinone': {
      const a = mon({ x: -1, w: 14, h: 9, c: P.white, bezel: P.plasticLight });
      return { parts: [a.part, { grid: keyboard(P.white, P.plasticLight, 8), at: [2, 10, 7] }], screen: a.screen };
    }
    case 'pc_cube': {
      const a = mon({ x: 0, w: 12, h: 8, c: P.plastic });
      return { parts: [a.part, { grid: keyboard(P.plasticLight, P.white), at: KB }, { grid: cube(P.plastic, P.mint), at: [13, 10, 3] }], screen: a.screen };
    }
    case 'pc_twin_tower': {
      const a = mon({ x: -1, w: 12, h: 8, c: P.plastic });
      return { parts: [a.part, { grid: keyboard(P.plasticLight, P.white), at: [1, 10, 7] }, { grid: tower(2, 11, 9, P.plastic, [P.sky]), at: [13, 10, 0] }, { grid: tower(2, 11, 9, P.plastic, [P.mint]), at: [16, 10, 0] }], screen: a.screen };
    }
    case 'pc_ultrawide': {
      const a = mon({ x: -4, w: 21, h: 8, c: P.plastic, bezel: P.metalDark });
      return { parts: [a.part, { grid: keyboard(P.plasticLight, P.white, 8), at: [2, 10, 7] }], screen: a.screen };
    }
    case 'pc_glow': {
      const a = mon({ x: 0, w: 12, h: 8, c: P.plastic, bezel: P.coral });
      return { parts: [a.part, { grid: rgbKeyboard(), at: KB }, { grid: tower(5, 12, 9, P.ink, [P.coral, P.mint, P.lavender], P.sky), at: [13, 10, 1] }], screen: a.screen };
    }
    case 'pc_silent': {
      const a = mon({ x: -1, w: 14, h: 9, c: P.plasticLight });
      return { parts: [a.part, { grid: keyboard(P.woodPale, P.woodLight), at: KB }, { grid: tower(5, 8, 8, P.white), at: [13, 10, 2] }], screen: a.screen };
    }
    case 'pc_triptych': {
      const l = mon({ x: -6, w: 9, h: 7, c: P.plastic }), c = mon({ x: 3, w: 10, h: 8, c: P.plastic }), r = mon({ x: 13, w: 9, h: 7, c: P.plastic });
      return { parts: [l.part, c.part, r.part, { grid: keyboard(P.plasticLight, P.white), at: [2, 10, 7] }], screen: c.screen };
    }
    case 'pc_canvas': {
      const a = mon({ x: -3, w: 17, h: 11, c: P.white, bezel: P.plasticLight });
      return { parts: [a.part, { grid: tablet(true), at: [1, 10, 7] }, { grid: speaker(P.white), at: [15, 10, 3] }], screen: a.screen };
    }
    case 'pc_titan': {
      const l = mon({ x: -6, w: 11, h: 8, c: P.ink }), r = mon({ x: 5, w: 11, h: 8, c: P.ink });
      return { parts: [l.part, r.part, { grid: keyboard(P.plastic, P.metalDark), at: [1, 10, 7] }, { grid: tower(5, 14, 10, P.ink, [P.mustard, P.mustard, P.amberGlow], P.metalDark), at: [13, 10, 0] }], screen: l.screen };
    }
    case 'pc_vertex': {
      const l = mon({ x: -6, w: 12, h: 8, c: P.plastic, arm: true, y: 12 }), r = mon({ x: 6, w: 12, h: 8, c: P.plastic, arm: true, y: 12 });
      return { parts: [l.part, r.part, l.pole!, r.pole!, { grid: keyboard(P.plastic, P.metalDark), at: [2, 10, 7] }, { grid: tower(5, 11, 9, P.metalDark, [P.sky, P.skyLight]), at: [13, 10, 0] }], screen: l.screen };
    }
    case 'pc_prism': {
      const a = mon({ x: -4, w: 19, h: 10, c: P.plastic, bezel: P.lavender });
      return { parts: [a.part, { grid: tablet(true), at: [1, 10, 7] }, { grid: speaker(P.lavender), at: [-6, 10, 4] }, { grid: speaker(P.lavender), at: [16, 10, 4] }], screen: a.screen };
    }
    case 'pc_nebula': {
      const a = mon({ x: -5, w: 20, h: 8, c: P.plastic, bezel: P.sky });
      const top = mon({ x: 0, w: 10, h: 5, c: P.plastic, arm: true, y: 21 });
      return { parts: [a.part, top.part, top.pole!, { grid: rgbKeyboard(), at: KB }, { grid: tower(4, 10, 8, P.ink, [P.lavender, P.sky]), at: [14, 10, 0] }], screen: a.screen };
    }
    case 'pc_quantum': {
      const l = mon({ x: -6, w: 12, h: 9, c: P.white, bezel: P.mint, arm: true, y: 12 }), r = mon({ x: 6, w: 12, h: 9, c: P.white, bezel: P.mint, arm: true, y: 12 });
      return { parts: [l.part, r.part, l.pole!, r.pole!, { grid: keyboard(P.white, P.mint), at: [2, 10, 7] }, { grid: glassCore(), at: [12, 10, 0] }], screen: l.screen };
    }
    default:
      return null;
  }
}
