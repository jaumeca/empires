/**
 * Office catalog (LS.2). Pure data: safe to import from sim/. Names and effect
 * descriptions are i18n keys `item.<id>.name` / `item.<id>.desc`.
 *
 * Grid: 1 cell = 6 voxels (half a floor tile). The starting room is 12 × 9 cells
 * (10 × 8 before Prerelease 1: older saves keep theirs).
 * Orientation: at rot 0 an item's front faces +z (towards the viewer).
 * Effects are deliberately small and non-stacking (see systems/office.ts):
 *  - techSpeed / designSpeed / fatigue: only the founder's workstation counts.
 *  - inspiration (whiteboard), rest, coffee: only the best item of each kind counts.
 *  - ambiance: decoration adds up with strong diminishing returns.
 */
import type { TechUnlock } from './tech';
export type ItemCategory = 'desk' | 'computer' | 'chair' | 'plant' | 'light' | 'comfort' | 'creative' | 'storage' | 'decor' | 'wall' | 'table' | 'tech' | 'awards' | 'facility' | 'prestige' | 'pet' | 'partition';

export interface ItemEffects {
  /** Multiplier on technical work at this workstation (computer). */
  techSpeed?: number;
  /** Multiplier on design work at this workstation (computer). */
  designSpeed?: number;
  /** Multiplier on energy drain while working at this workstation (chair). */
  fatigue?: number;
  /** Multiplier on design / concept work while a whiteboard is in the office. */
  inspiration?: number;
  /** Extra overnight energy recovery and a place to rest (sofa, armchair). */
  rest?: number;
  /** Morning energy boost (coffee), paid every day through `upkeep`. */
  coffee?: number;
  /** Energy from a drink break during the day (AW.B): coffee machine, water cooler. */
  drink?: number;
  /** Contribution to the office atmosphere (morale), with diminishing returns. */
  ambiance?: number;
  /** 0.26.0 facilities (D-082), the best one counts: bug finding/fixing, learning (xp), polishing. */
  testing?: number;
  learning?: number;
  polish?: number;
  /** Prerelease 1 (D-134): a place where people get together — chats bring them closer (the best one counts). */
  social?: number;
}

export interface ItemDef {
  id: string;
  category: ItemCategory;
  price: number;
  /** Recurring daily cost (electricity, coffee beans…). */
  upkeep?: number;
  /** HW (D-186): only once the studio has researched this (an unlock id of a technology). */
  needsTech?: TechUnlock;
  /** Footprint in grid cells at rot 0 (computers/chairs mount on a desk: no footprint). */
  size: { w: number; d: number };
  /**
   * 'floor' items (rugs) can be walked on and lie under furniture. 'top' items
   * (0.43.0, D-152) stand on a table's surface (`top` gives their size there) and
   * have no footprint of their own.
   */
  /**
   * AJ4 (D-216): 'wall' hangs on a wall and takes no floor: rot 0 on the back wall (z = 0), rot 1 on the left wall
   * (x = 0); `size.w` cells along the wall. Never on a window, never over another picture.
   */
  layer: 'solid' | 'floor' | 'mount' | 'top' | 'pet' | 'wall';
  /** AJ4: what a tap on it does outside decoration (the cork board opens the newspaper, as the old fixture did). */
  tap?: 'news' | 'poster';
  /**
   * 0.44.0 (D-155): things for the pets ('pet' layer, one cell). Nobody bumps into
   * them (people and pets walk past), but they never go on furniture, on a cell
   * that must stay free, or on another pet thing. `for`: which pets use it;
   * `maxSize`: the biggest pet a bed fits (see content/pets.ts `size`); `pair`: a
   * toy two dogs can share (a tug of war).
   */
  petUse?: { kind: 'toy' | 'bed' | 'food' | 'water'; for: 'dog' | 'cat' | 'any'; maxSize?: 1 | 2; pair?: boolean };
  /**
   * 0.43.0 (D-152): a table whose top can hold 'top' items. Measured in slots of
   * half a cell (3 voxels) at rot 0 from the footprint corner; `h` is the height of
   * the top in voxels (where the objects stand).
   */
  surface?: { x: number; z: number; w: number; d: number; h: number };
  /** 0.43.0 (D-152): a 'top' item's size on a surface, in slots (half cells) at rot 0. */
  top?: { w: number; d: number };
  /** Cells in front of the item (at rot 0, +z side) that must stay free to use it. */
  reserve?: { w: number; d: number; x?: number };
  /** Where the Empirian stands/sits to use it, in voxels relative to the footprint corner (rot 0). */
  spot?: { x: number; z: number; pose: 'sit' | 'stand' | 'lounge' };
  /** Mount point for desks. */
  mount?: 'desk';
  effects?: ItemEffects;
  /** Not available yet (shown as a teaser in the catalog). */
  locked?: 'later';
  /** Holds the collectible product boxes. */
  showcase?: boolean;
  /** 0.22.0: how Empirians use it in their free time (interaction point at `spot`). */
  use?: 'play' | 'read' | 'browse' | 'board' | 'meet' | 'watch';
  rotatable: boolean;
  /**
   * D-222: a doorway in a room's walls ('floor' layer): people walk through it, and nothing
   * else may stand on it (its cell stays free like the space in front of a desk).
   */
  door?: boolean;
  /** Prerelease 1 (D-134): only in a building at least this big. */
  minStage?: 'studio' | 'hq' | 'campus';
  /** Visual model id (src/render/models). */
  model: string;
  /** Computers (M3): overall quality, 1–5 stars. */
  stars?: 1 | 2 | 3 | 4 | 5;
  /**
   * Computers (M3): what the studio must have achieved before this model is sold
   * to it (games released, reputation, year of the studio, building, hits ≥ 8).
   * Money alone never opens a model. Models already installed stay installed.
   */
  req?: ComputerReq;
}

export interface ComputerReq { games?: number; rep?: number; year?: number; stage?: 'studio' | 'hq' | 'campus'; hits?: number }

export const ITEMS: readonly ItemDef[] = [
  // --- Work
  { id: 'desk_basic', category: 'desk', price: 150, size: { w: 4, d: 2 }, layer: 'solid', reserve: { w: 4, d: 2 }, spot: { x: 12.5, z: 17, pose: 'sit' }, rotatable: true, model: 'desk_basic', effects: { ambiance: 0.2 } },
  { id: 'desk_wide', category: 'desk', price: 520, size: { w: 6, d: 2 }, layer: 'solid', reserve: { w: 4, d: 2, x: 1 }, spot: { x: 18.5, z: 17, pose: 'sit' }, rotatable: true, model: 'desk_wide', effects: { ambiance: 0.8 } },
  { id: 'pc_basic', category: 'computer', price: 300, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_basic', stars: 1, effects: {} },
  { id: 'pc_dev', category: 'computer', price: 1400, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_dev', stars: 2, req: { games: 2 }, effects: { techSpeed: 1.08, designSpeed: 1.06 } },
  { id: 'pc_workstation', category: 'computer', price: 3600, upkeep: 6, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_workstation', stars: 3, req: { games: 3, rep: 20 }, effects: { techSpeed: 1.16, designSpeed: 0.98 } },
  { id: 'pc_creative', category: 'computer', price: 2600, upkeep: 3, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_creative', stars: 3, req: { games: 3, rep: 20 }, effects: { techSpeed: 1.0, designSpeed: 1.14 } },
  // M3: a long line of computers, sold as the studio proves itself (games, reputation, years, building).
  { id: 'pc_recycled', category: 'computer', price: 120, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_recycled', stars: 1, effects: { techSpeed: 0.96, designSpeed: 0.96 } },
  { id: 'pc_beige', category: 'computer', price: 450, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_beige', stars: 1, req: { games: 1 }, effects: { techSpeed: 1.02, designSpeed: 1.01 } },
  { id: 'pc_allinone', category: 'computer', price: 1100, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_allinone', stars: 2, req: { games: 1 }, effects: { techSpeed: 1.04, designSpeed: 1.07 } },
  { id: 'pc_cube', category: 'computer', price: 1000, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_cube', stars: 2, req: { games: 2 }, effects: { techSpeed: 1.07, designSpeed: 1.03 } },
  { id: 'pc_twin_tower', category: 'computer', price: 2200, upkeep: 2, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_twin_tower', stars: 3, req: { games: 3 }, effects: { techSpeed: 1.11, designSpeed: 1.04 } },
  { id: 'pc_ultrawide', category: 'computer', price: 3200, upkeep: 3, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_ultrawide', stars: 3, req: { games: 4, rep: 25 }, effects: { techSpeed: 1.1, designSpeed: 1.12 } },
  { id: 'pc_glow', category: 'computer', price: 3000, upkeep: 4, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_glow', stars: 3, req: { games: 4, year: 2 }, effects: { techSpeed: 1.13, designSpeed: 1.08 } },
  { id: 'pc_silent', category: 'computer', price: 5800, upkeep: 3, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_silent', stars: 4, req: { games: 5, rep: 35, year: 2 }, effects: { techSpeed: 1.15, designSpeed: 1.15 } },
  { id: 'pc_triptych', category: 'computer', price: 6500, upkeep: 6, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_triptych', stars: 4, req: { games: 6, rep: 40, stage: 'studio' }, effects: { techSpeed: 1.18, designSpeed: 1.16 } },
  { id: 'pc_canvas', category: 'computer', price: 7200, upkeep: 5, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_canvas', stars: 4, req: { games: 6, rep: 45, year: 3 }, effects: { techSpeed: 1.08, designSpeed: 1.24 } },
  { id: 'pc_titan', category: 'computer', price: 7800, upkeep: 9, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_titan', stars: 4, req: { games: 7, rep: 45, year: 3 }, effects: { techSpeed: 1.26, designSpeed: 1.04 } },
  { id: 'pc_vertex', category: 'computer', price: 14000, upkeep: 10, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_vertex', stars: 5, req: { games: 10, rep: 60, year: 5, stage: 'hq' }, effects: { techSpeed: 1.3, designSpeed: 1.22 } },
  { id: 'pc_prism', category: 'computer', price: 16500, upkeep: 9, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_prism', stars: 5, req: { games: 10, rep: 60, year: 5, stage: 'hq' }, effects: { techSpeed: 1.22, designSpeed: 1.32 } },
  { id: 'pc_nebula', category: 'computer', price: 22000, upkeep: 12, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_nebula', stars: 5, req: { games: 12, rep: 70, year: 7, hits: 2, stage: 'hq' }, effects: { techSpeed: 1.29, designSpeed: 1.3 } },
  { id: 'pc_quantum', category: 'computer', price: 26000, upkeep: 14, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_quantum', stars: 5, req: { games: 15, rep: 75, year: 8, hits: 3, stage: 'hq' }, effects: { techSpeed: 1.34, designSpeed: 1.34 } },
  { id: 'chair_basic', category: 'chair', price: 80, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'chair_basic', effects: {} },
  { id: 'chair_ergo', category: 'chair', price: 650, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'chair_ergo', effects: { fatigue: 0.85 } },
  // --- Comfort & creativity
  { id: 'armchair', category: 'comfort', price: 300, size: { w: 2, d: 2 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6.5, z: 9, pose: 'lounge' }, rotatable: true, model: 'armchair', effects: { rest: 0, ambiance: 0.5 } },
  { id: 'sofa', category: 'comfort', price: 900, size: { w: 4, d: 2 }, layer: 'solid', reserve: { w: 4, d: 1 }, spot: { x: 12, z: 9, pose: 'lounge' }, rotatable: true, model: 'sofa', effects: { rest: 4, ambiance: 1 } },
  { id: 'coffee_machine', category: 'comfort', price: 350, upkeep: 5, size: { w: 2, d: 1 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6, z: 9, pose: 'stand' }, rotatable: true, model: 'coffee_machine', effects: { coffee: 7, drink: 4 } },
  { id: 'water_cooler', category: 'comfort', price: 120, size: { w: 1, d: 1 }, layer: 'solid', reserve: { w: 1, d: 1 }, spot: { x: 3, z: 9, pose: 'stand' }, rotatable: true, model: 'water_cooler', effects: { drink: 2 } },
  { id: 'whiteboard', category: 'creative', price: 400, size: { w: 3, d: 1 }, layer: 'solid', reserve: { w: 3, d: 1 }, spot: { x: 9, z: 9, pose: 'stand' }, rotatable: true, model: 'whiteboard', use: 'board', effects: { inspiration: 1.1 } },
  // --- Decoration
  { id: 'plant_small', category: 'plant', price: 60, size: { w: 2, d: 2 }, layer: 'solid', rotatable: false, model: 'plant_small', effects: { ambiance: 1 } },
  { id: 'plant_tall', category: 'plant', price: 160, size: { w: 2, d: 2 }, layer: 'solid', rotatable: false, model: 'plant_tall', effects: { ambiance: 1.6 } },
  { id: 'lamp_floor', category: 'light', price: 120, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'lamp_floor', effects: { ambiance: 1 } },
  { id: 'beanbag', category: 'comfort', price: 160, size: { w: 2, d: 2 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6, z: 8, pose: 'lounge' }, rotatable: true, model: 'beanbag', effects: { rest: 2, ambiance: 0.5 } },
  { id: 'rug_round', category: 'decor', price: 120, size: { w: 3, d: 3 }, layer: 'floor', rotatable: false, model: 'rug_round', effects: { ambiance: 1 } },
  { id: 'side_table', category: 'decor', price: 70, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'side_table', effects: { ambiance: 0.4 } },
  { id: 'rug_checker', category: 'decor', price: 90, size: { w: 4, d: 3 }, layer: 'floor', rotatable: true, model: 'rug_checker', effects: { ambiance: 1 } },
  { id: 'arcade', category: 'decor', price: 1100, size: { w: 2, d: 2 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6, z: 17, pose: 'stand' }, rotatable: true, model: 'arcade', use: 'play', effects: { ambiance: 2 } },
  { id: 'bookshelf', category: 'storage', price: 200, size: { w: 3, d: 1 }, layer: 'solid', reserve: { w: 3, d: 1 }, spot: { x: 9, z: 11, pose: 'stand' }, rotatable: true, model: 'bookshelf', showcase: true, use: 'read', effects: { ambiance: 1 } },
  // 0.19.0: a display cabinet for the studio's own games (every released game gets its box here).
  { id: 'game_cabinet', category: 'storage', price: 450, size: { w: 4, d: 1 }, layer: 'solid', reserve: { w: 4, d: 1 }, spot: { x: 12, z: 10, pose: 'stand' }, rotatable: true, model: 'game_cabinet', showcase: true, use: 'browse', effects: { ambiance: 1.2 } },
  // 0.19.0: more to make the office yours.
  { id: 'retro_console', category: 'decor', price: 700, size: { w: 2, d: 1 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6, z: 10, pose: 'stand' }, rotatable: true, model: 'retro_console', use: 'play', effects: { ambiance: 1.5 } },
  { id: 'figure_shelf', category: 'decor', price: 180, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'figure_shelf', effects: { ambiance: 0.8 } },
  { id: 'book_stack', category: 'decor', price: 40, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'book_stack', effects: { ambiance: 0.4 } },
  { id: 'monstera', category: 'plant', price: 240, size: { w: 2, d: 2 }, layer: 'solid', rotatable: false, model: 'monstera', effects: { ambiance: 1.8 } },
  // 0.22.0: functional furniture (moderate effects; the best one counts, they never stack).
  { id: 'meeting_table', category: 'creative', price: 650, size: { w: 3, d: 2 }, layer: 'solid', rotatable: true, model: 'meeting_table', use: 'meet', effects: { inspiration: 1.05, ambiance: 0.6 } },
  { id: 'tv_corner', category: 'comfort', price: 420, size: { w: 2, d: 1 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6, z: 12, pose: 'stand' }, rotatable: true, model: 'tv_corner', use: 'watch', effects: { rest: 1, ambiance: 0.5 } },
  { id: 'lamp_arc', category: 'light', price: 180, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'lamp_arc', effects: { ambiance: 1 } },
  { id: 'tall_cabinet', category: 'storage', price: 260, size: { w: 2, d: 1 }, layer: 'solid', rotatable: true, model: 'tall_cabinet', effects: { ambiance: 0.6 } },
  // 0.26.0 (D-082): facilities of a grown studio (from the second office on). Distinct uses; the best of each counts; upkeep.
  { id: 'test_lab', category: 'facility', price: 9000, upkeep: 25, size: { w: 3, d: 2 }, layer: 'solid', reserve: { w: 3, d: 1 }, spot: { x: 9, z: 17, pose: 'stand' }, rotatable: true, model: 'test_lab', use: 'browse', effects: { testing: 1.35 } },
  { id: 'training_room', category: 'facility', price: 12000, upkeep: 20, size: { w: 3, d: 2 }, layer: 'solid', reserve: { w: 3, d: 1 }, spot: { x: 9, z: 17, pose: 'stand' }, rotatable: true, model: 'training_room', use: 'board', effects: { learning: 1.2 } },
  { id: 'sound_booth', category: 'facility', price: 8000, upkeep: 15, size: { w: 2, d: 2 }, layer: 'solid', reserve: { w: 2, d: 1 }, rotatable: true, model: 'sound_booth', effects: { polish: 1.15 } },
  // HW (D-186): the hardware lab — the latest console (or the one in development) sits on its bench.
  { id: 'hw_lab', category: 'facility', price: 15000, upkeep: 20, size: { w: 3, d: 2 }, layer: 'solid', reserve: { w: 3, d: 1 }, spot: { x: 9, z: 17, pose: 'stand' }, rotatable: true, model: 'hw_lab', use: 'browse', needsTech: 'console', effects: { inspiration: 1.1, ambiance: 1 } },
  { id: 'studio_museum', category: 'facility', price: 20000, size: { w: 4, d: 2 }, layer: 'solid', reserve: { w: 4, d: 1 }, spot: { x: 12, z: 17, pose: 'stand' }, rotatable: true, model: 'studio_museum', showcase: true, use: 'browse', effects: { ambiance: 2.2 } },
  // Prestige (D-082): for a studio proud of what it built; no return beyond the atmosphere (with diminishing returns).
  { id: 'trophy_cabinet', category: 'prestige', price: 4500, size: { w: 2, d: 1 }, layer: 'solid', rotatable: true, model: 'trophy_cabinet', effects: { ambiance: 1.4 } },
  { id: 'fountain', category: 'prestige', price: 6000, upkeep: 5, size: { w: 2, d: 2 }, layer: 'solid', rotatable: false, model: 'fountain', effects: { ambiance: 1.6 } },
  // --- Awards (ML.3): unlocked by achievements (systems/story.ts), purely decorative.
  { id: 'trophy_gold', category: 'awards', price: 120, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'trophy_gold', effects: { ambiance: 0.8 } },
  { id: 'plaque_five', category: 'awards', price: 150, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'plaque_five', effects: { ambiance: 0.8 } },
  { id: 'team_photo', category: 'awards', price: 80, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'team_photo', effects: { ambiance: 0.8 } },
  { id: 'bonsai', category: 'awards', price: 140, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'bonsai', effects: { ambiance: 1 } },
  { id: 'neon_sign', category: 'awards', price: 600, upkeep: 2, size: { w: 2, d: 1 }, layer: 'solid', rotatable: true, model: 'neon_sign', effects: { ambiance: 1.6 } },
  // 0.19.0: physical memories of real milestones (first game out, ten games, first content update).
  { id: 'framed_cover', category: 'awards', price: 60, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'framed_cover', effects: { ambiance: 0.8 } },
  { id: 'gold_cartridge', category: 'awards', price: 300, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'gold_cartridge', effects: { ambiance: 1 } },
  // 0.24.0 (D-075): won an Empires Award.
  { id: 'award_statue', category: 'awards', price: 200, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'award_statue', effects: { ambiance: 1.2 } },
  { id: 'fan_board', category: 'awards', price: 90, size: { w: 2, d: 1 }, layer: 'solid', rotatable: true, model: 'fan_board', effects: { ambiance: 0.8 } },
  // 0.36.0 (D-106): the studio's big moments — a superproduction that made history, a specialty.
  { id: 'landmark_plinth', category: 'awards', price: 400, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'landmark_plinth', effects: { ambiance: 1.4 } },
  { id: 'specialty_plaque', category: 'awards', price: 150, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'specialty_plaque', effects: { ambiance: 0.9 } },
  { id: 'lucky_cactus', category: 'awards', price: 50, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'lucky_cactus', effects: { ambiance: 0.6 } },
  // --- Prerelease 1 (D-134): a larger catalogue. Small effects, mostly through the channels that
  // already exist (the best one of each kind counts); `social` is new. Bigger pieces need a bigger building.
  { id: 'desk_oak', category: 'desk', price: 380, size: { w: 4, d: 2 }, layer: 'solid', reserve: { w: 4, d: 2 }, spot: { x: 12.5, z: 17, pose: 'sit' }, rotatable: true, model: 'desk_oak', effects: { ambiance: 0.5 } },
  { id: 'desk_white', category: 'desk', price: 260, size: { w: 4, d: 2 }, layer: 'solid', reserve: { w: 4, d: 2 }, spot: { x: 12.5, z: 17, pose: 'sit' }, rotatable: true, model: 'desk_white', effects: { ambiance: 0.4 } },
  { id: 'chair_gaming', category: 'chair', price: 420, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'chair_gaming', effects: { fatigue: 0.9 } },
  { id: 'pc_laptop', category: 'computer', price: 900, size: { w: 0, d: 0 }, layer: 'mount', mount: 'desk', rotatable: false, model: 'pc_laptop', stars: 2, req: { games: 1 }, effects: { techSpeed: 1.04, designSpeed: 1.04 } },
  { id: 'filing_cabinet', category: 'storage', price: 220, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'filing_cabinet', effects: { learning: 1.04, ambiance: 0.2 } },
  { id: 'lockers', category: 'storage', price: 280, size: { w: 2, d: 1 }, layer: 'solid', rotatable: true, model: 'lockers', effects: { ambiance: 0.7 } },
  { id: 'printer', category: 'tech', price: 260, upkeep: 2, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'printer', effects: { testing: 1.05 } },
  { id: 'waste_bin', category: 'decor', price: 25, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'waste_bin', effects: { ambiance: 0.2 } },
  { id: 'standing_clock', category: 'decor', price: 260, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'standing_clock', effects: { ambiance: 0.9 } },
  // --- AJ4 (D-216): wall art. The rocket poster and the cork board were fixed to the wall (not furniture): now they are
  // pieces like the rest — moved, swapped, stored or sold. Purely decorative, as they always were (no effect: the economy
  // does not change); a framed landscape to swap them for.
  { id: 'wall_poster', category: 'wall', price: 40, size: { w: 2, d: 1 }, layer: 'wall', rotatable: true, model: 'wall_poster', tap: 'poster', effects: {} },
  { id: 'wall_cork', category: 'wall', price: 60, size: { w: 2, d: 1 }, layer: 'wall', rotatable: true, model: 'wall_cork', tap: 'news', effects: {} },
  { id: 'wall_frame', category: 'wall', price: 50, size: { w: 2, d: 1 }, layer: 'wall', rotatable: true, model: 'wall_frame', effects: {} },
  { id: 'poster_pixel', category: 'decor', price: 70, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'poster_pixel', effects: { ambiance: 0.6 } },
  { id: 'painting', category: 'decor', price: 180, size: { w: 1, d: 1 }, layer: 'solid', rotatable: true, model: 'painting', effects: { ambiance: 1.1 } },
  { id: 'corkboard', category: 'creative', price: 150, size: { w: 2, d: 1 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6, z: 9, pose: 'stand' }, rotatable: true, model: 'corkboard', use: 'board', effects: { inspiration: 1.04 } },
  { id: 'idea_wall', category: 'creative', price: 1500, size: { w: 4, d: 1 }, layer: 'solid', reserve: { w: 4, d: 1 }, spot: { x: 12, z: 9, pose: 'stand' }, rotatable: true, model: 'idea_wall', use: 'board', minStage: 'studio', effects: { inspiration: 1.13, ambiance: 0.4 } },
  { id: 'rug_runner', category: 'decor', price: 100, size: { w: 2, d: 4 }, layer: 'floor', rotatable: true, model: 'rug_runner', effects: { ambiance: 0.8 } },
  { id: 'rug_square', category: 'decor', price: 160, size: { w: 3, d: 3 }, layer: 'floor', rotatable: false, model: 'rug_square', effects: { ambiance: 1.2 } },
  { id: 'cactus_pot', category: 'plant', price: 35, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'cactus_pot', effects: { ambiance: 0.5 } },
  { id: 'plant_slim', category: 'plant', price: 130, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'plant_slim', effects: { ambiance: 1.1 } },
  { id: 'lamp_globe', category: 'light', price: 90, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'lamp_globe', effects: { ambiance: 0.8 } },
  { id: 'loveseat', category: 'comfort', price: 520, size: { w: 3, d: 2 }, layer: 'solid', reserve: { w: 3, d: 1 }, spot: { x: 9, z: 9, pose: 'lounge' }, rotatable: true, model: 'loveseat', effects: { rest: 3, ambiance: 0.7 } },
  { id: 'nap_pod', category: 'comfort', price: 2200, upkeep: 2, size: { w: 3, d: 2 }, layer: 'solid', reserve: { w: 3, d: 1 }, spot: { x: 9, z: 9, pose: 'lounge' }, rotatable: true, model: 'nap_pod', minStage: 'hq', effects: { rest: 6, ambiance: 0.4 } },
  { id: 'fridge', category: 'comfort', price: 420, upkeep: 2, size: { w: 1, d: 1 }, layer: 'solid', reserve: { w: 1, d: 1 }, spot: { x: 3, z: 9, pose: 'stand' }, rotatable: true, model: 'fridge', effects: { drink: 3, social: 1.08 } },
  { id: 'espresso_bar', category: 'comfort', price: 1600, upkeep: 9, size: { w: 3, d: 1 }, layer: 'solid', reserve: { w: 3, d: 1 }, spot: { x: 9, z: 9, pose: 'stand' }, rotatable: true, model: 'espresso_bar', minStage: 'studio', effects: { coffee: 9, drink: 5, ambiance: 0.6 } },
  { id: 'kitchen_table', category: 'comfort', price: 480, size: { w: 3, d: 2 }, layer: 'solid', rotatable: true, model: 'kitchen_table', use: 'meet', effects: { social: 1.15, ambiance: 0.4 } },
  { id: 'foosball', category: 'decor', price: 750, size: { w: 3, d: 2 }, layer: 'solid', reserve: { w: 3, d: 1 }, spot: { x: 9, z: 17, pose: 'stand' }, rotatable: true, model: 'foosball', use: 'play', minStage: 'studio', effects: { social: 1.25, rest: 1, ambiance: 0.6 } },
  { id: 'pinball', category: 'decor', price: 950, upkeep: 1, size: { w: 2, d: 1 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6, z: 11, pose: 'stand' }, rotatable: true, model: 'pinball', use: 'play', effects: { rest: 1, ambiance: 1.4 } },
  { id: 'console_kiosk', category: 'decor', price: 800, upkeep: 1, size: { w: 2, d: 1 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6, z: 11, pose: 'stand' }, rotatable: true, model: 'console_kiosk', use: 'play', effects: { inspiration: 1.03, ambiance: 1 } },
  { id: 'giant_controller', category: 'decor', price: 500, size: { w: 2, d: 2 }, layer: 'solid', rotatable: true, model: 'giant_controller', effects: { ambiance: 1.3 } },
  { id: 'hifi', category: 'tech', price: 600, upkeep: 1, size: { w: 2, d: 1 }, layer: 'solid', rotatable: true, model: 'hifi', effects: { rest: 1, ambiance: 1.3 } },
  { id: 'glass_display', category: 'storage', price: 1200, size: { w: 2, d: 1 }, layer: 'solid', reserve: { w: 2, d: 1 }, spot: { x: 6, z: 11, pose: 'stand' }, rotatable: true, model: 'glass_display', use: 'browse', minStage: 'studio', effects: { ambiance: 1.5 } },
  // --- 0.43.0 (D-152): tables with a usable top, and objects to put on them (they need no floor of
  // their own; small atmosphere, never more per coin than a plant: the table takes the floor).
  { id: 'display_table', category: 'table', price: 150, size: { w: 2, d: 1 }, layer: 'solid', rotatable: true, model: 'display_table', surface: { x: 0, z: 0, w: 4, d: 2, h: 8 }, effects: { ambiance: 0.3 } },
  { id: 'console_table', category: 'table', price: 240, size: { w: 3, d: 1 }, layer: 'solid', rotatable: true, model: 'console_table', surface: { x: 0, z: 0, w: 6, d: 2, h: 9 }, effects: { ambiance: 0.4 } },
  { id: 'coffee_table', category: 'table', price: 210, size: { w: 2, d: 2 }, layer: 'solid', rotatable: true, model: 'coffee_table', surface: { x: 0, z: 0, w: 4, d: 4, h: 5 }, effects: { ambiance: 0.3 } },
  { id: 'top_trophy', category: 'table', price: 90, size: { w: 0, d: 0 }, layer: 'top', top: { w: 2, d: 2 }, rotatable: false, model: 'top_trophy', effects: { ambiance: 0.8 } },
  { id: 'top_lamp', category: 'table', price: 70, size: { w: 0, d: 0 }, layer: 'top', top: { w: 2, d: 2 }, rotatable: false, model: 'top_lamp', effects: { ambiance: 0.6 } },
  { id: 'top_plant', category: 'table', price: 30, size: { w: 0, d: 0 }, layer: 'top', top: { w: 1, d: 1 }, rotatable: false, model: 'top_plant', effects: { ambiance: 0.3 } },
  { id: 'top_vase', category: 'table', price: 50, size: { w: 0, d: 0 }, layer: 'top', top: { w: 1, d: 1 }, rotatable: false, model: 'top_vase', effects: { ambiance: 0.5 } },
  { id: 'top_figure', category: 'table', price: 60, size: { w: 0, d: 0 }, layer: 'top', top: { w: 1, d: 1 }, rotatable: true, model: 'top_figure', effects: { ambiance: 0.5 } },
  { id: 'top_frame', category: 'table', price: 40, size: { w: 0, d: 0 }, layer: 'top', top: { w: 2, d: 1 }, rotatable: true, model: 'top_frame', effects: { ambiance: 0.4 } },
  { id: 'top_books', category: 'table', price: 45, size: { w: 0, d: 0 }, layer: 'top', top: { w: 2, d: 1 }, rotatable: true, model: 'top_books', effects: { ambiance: 0.4 } },
  { id: 'top_globe', category: 'table', price: 110, size: { w: 0, d: 0 }, layer: 'top', top: { w: 2, d: 2 }, rotatable: true, model: 'top_globe', effects: { ambiance: 0.8 } },
  // 0.43.0: «Estatua de Nico» — a caramel curly toy poodle, as in the owner's photo (decoration, not a character; see the pet Nico).
  { id: 'nico_statue', category: 'decor', price: 380, size: { w: 2, d: 1 }, layer: 'solid', rotatable: true, model: 'nico_statue', effects: { ambiance: 1.1 } },
  // --- 0.44.0 (D-155): for the pets — toys, beds and bowls. One cell each, nobody's way blocked. No
  // effect on work; a little atmosphere from the beds. Their value is in what the pets do with them.
  { id: 'pet_ball', category: 'pet', price: 60, size: { w: 1, d: 1 }, layer: 'pet', rotatable: false, model: 'pet_ball', petUse: { kind: 'toy', for: 'dog' } },
  { id: 'pet_rope', category: 'pet', price: 75, size: { w: 1, d: 1 }, layer: 'pet', rotatable: true, model: 'pet_rope', petUse: { kind: 'toy', for: 'dog', pair: true } },
  { id: 'pet_mouse', category: 'pet', price: 55, size: { w: 1, d: 1 }, layer: 'pet', rotatable: true, model: 'pet_mouse', petUse: { kind: 'toy', for: 'cat' } },
  { id: 'pet_yarn', category: 'pet', price: 50, size: { w: 1, d: 1 }, layer: 'pet', rotatable: false, model: 'pet_yarn', petUse: { kind: 'toy', for: 'any' } },
  { id: 'pet_bed_small', category: 'pet', price: 280, size: { w: 1, d: 1 }, layer: 'pet', rotatable: true, model: 'pet_bed_small', petUse: { kind: 'bed', for: 'dog', maxSize: 1 }, effects: { ambiance: 0.2 } },
  { id: 'pet_bed_large', category: 'pet', price: 420, size: { w: 1, d: 1 }, layer: 'pet', rotatable: true, model: 'pet_bed_large', petUse: { kind: 'bed', for: 'dog', maxSize: 2 }, effects: { ambiance: 0.3 } },
  { id: 'pet_bed_cat', category: 'pet', price: 340, size: { w: 1, d: 1 }, layer: 'pet', rotatable: false, model: 'pet_bed_cat', petUse: { kind: 'bed', for: 'cat', maxSize: 2 }, effects: { ambiance: 0.3 } },
  { id: 'pet_bowl_food', category: 'pet', price: 90, size: { w: 1, d: 1 }, layer: 'pet', rotatable: false, model: 'pet_bowl_food', petUse: { kind: 'food', for: 'any' } },
  { id: 'pet_bowl_water', category: 'pet', price: 70, size: { w: 1, d: 1 }, layer: 'pet', rotatable: false, model: 'pet_bowl_water', petUse: { kind: 'water', for: 'any' } },
  // --- Later
  // D-222: room walls (half height, they join up with their neighbours when drawn) and a doorway. Rooms are made of these.
  { id: 'wall_partition', category: 'partition', price: 40, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'wall_partition', minStage: 'studio', effects: {} },
  { id: 'wall_glass', category: 'partition', price: 75, size: { w: 1, d: 1 }, layer: 'solid', rotatable: false, model: 'wall_glass', minStage: 'studio', effects: {} },
  { id: 'door_frame', category: 'partition', price: 60, size: { w: 1, d: 1 }, layer: 'floor', door: true, rotatable: false, model: 'door_frame', minStage: 'studio', effects: {} },
  { id: 'server_rack', category: 'tech', price: 6000, upkeep: 20, size: { w: 2, d: 1 }, layer: 'solid', rotatable: true, model: 'server_rack', minStage: 'hq', effects: { testing: 1.2 } }, // M6: no longer a «later» teaser — a compact test bench for the HQ (weaker than the lab, a third of its floor)
];

export function getItemDef(id: string): ItemDef {
  const d = ITEMS.find((x) => x.id === id);
  if (!d) throw new Error(`Unknown item ${id}`);
  return d;
}

export const OFFICE_GRID = { w: 12, d: 9, cellVoxels: 6 } as const;

/**
 * Starting room (= the bedroom of v0.1, now made of catalog items). Effects of
 * these items are the neutral baseline: the balance of v0.1 is unchanged.
 */
export const STARTING_ITEMS: { defId: string; x: number; z: number; rot: 0 | 1 | 2 | 3; mounts?: { computer: string; chair: string } }[] = [
  { defId: 'desk_basic', x: 2, z: 0, rot: 0, mounts: { computer: 'pc_basic', chair: 'chair_basic' } },
  { defId: 'plant_small', x: 10, z: 0, rot: 0 },
  { defId: 'bookshelf', x: 0, z: 3, rot: 1 },
  { defId: 'rug_checker', x: 3, z: 4, rot: 0 },
  { defId: 'armchair', x: 9, z: 6, rot: 0 },
  // AJ4 (D-216): the poster and the cork board, where the fixed ones were (back wall, left wall).
  { defId: 'wall_poster', x: 0, z: 0, rot: 0 },
  { defId: 'wall_cork', x: 0, z: 1, rot: 1 },
];
