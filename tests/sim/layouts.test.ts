import { describe, expect, it } from 'vitest';
import { Game } from '../../src/sim/game';
import { createNewGame, DEFAULT_APPEARANCE } from '../../src/sim/state';
import { unlockAll } from '../../src/sim/systems/progress';
import { blockedCells, canPlace, founderDesk, getItemDef, rotatedSize } from '../../src/sim/systems/office';
import { ensureDesks } from '../../src/sim/systems/desks';
import { LAYOUT_PLANS, LAYOUTS, layoutGroup, planLayout, type LayoutId } from '../../src/sim/systems/layouts';
import { officeZones } from '../../src/sim/systems/officeZones';
import { OFFICE_SIZES } from '../../src/content/officeSizes';
import { deserialize, serialize } from '../../src/sim/save/save';
import { readyToMove } from '../helpers/moves';
import type { GameState, Office, PlacedItem, Rot } from '../../src/sim/model/state';

/** D-142: ready-made office layouts by zones — free, undoable, nothing lost, nobody loses their desk. */
function game(money = 10_000_000) {
  const g = new Game(createNewGame(5));
  g.dispatch({ type: 'setup_founder', name: 'A', companyName: 'A', appearance: DEFAULT_APPEARANCE });
  g.dispatch({ type: 'tutorial', action: 'skip' });
  unlockAll(g.state);
  g.state.company.money = money;
  return g;
}
function buy(g: Game, defId: string): PlacedItem | null {
  const s = g.state;
  for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3] as Rot[]) {
    if (!getItemDef(defId).rotatable && rot) continue;
    if (canPlace(s.office, defId, x, z, rot) === null && g.dispatch({ type: 'buy_item', defId, x, z, rot }).ok) return s.office.items[s.office.items.length - 1]!;
  }
  return null;
}
function staff(s: GameState, n: number) {
  const f = s.empirians[0]!;
  for (let i = 0; i < n; i++) s.empirians.push({ ...structuredClone(f), id: `X${s.empirians.length}`, name: `E${i}` });
}
function moveTo(g: Game, size: 'studio' | 'hq' | 'campus') {
  while ((g.state.office.size ?? 'room') !== size) { readyToMove(g.state); expect(g.dispatch({ type: 'move_office', furniture: 'keep' }).ok).toBe(true); }
}
/** Every rule of the editor holds: inside, no overlaps, nothing blocked, one connected floor. */
function valid(o: Office) {
  for (const it of o.items) {
    const def = getItemDef(it.defId);
    if (def.layer === 'mount') continue;
    expect(canPlace(o, it.defId, it.x, it.z, it.rot, it.uid), `${it.defId}@${it.x},${it.z}`).toBeNull();
  }
  const solid = blockedCells(o);
  const walk: number[] = [];
  for (let i = 0; i < solid.length; i++) if (!solid[i]) walk.push(i);
  const seen = new Set([walk[0]!]), q = [walk[0]!];
  while (q.length) {
    const c = q.pop()!; const x = c % o.w, z = Math.floor(c / o.w);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx!, nz = z + dz!; const k = nx + nz * o.w;
      if (nx < 0 || nz < 0 || nx >= o.w || nz >= o.d || solid[k] || seen.has(k)) continue;
      seen.add(k); q.push(k);
    }
  }
  expect(seen.size).toBe(walk.length);
}
const identity = (o: Office) => JSON.stringify(o.items.map((it) => ({ ...it, x: 0, z: 0, rot: 0 })));
const STUFF = ['sofa', 'armchair', 'coffee_machine', 'water_cooler', 'whiteboard', 'meeting_table', 'arcade', 'retro_console', 'tv_corner', 'bookshelf', 'game_cabinet', 'plant_small', 'plant_tall', 'lamp_floor', 'rug_round', 'trophy_cabinet', 'trophy_gold', 'pinball', 'monstera', 'corkboard', 'fridge', 'beanbag', 'rug_checker'];
function furnished(size: 'room' | 'studio' | 'hq' | 'campus', people: number, extras = STUFF) {
  const g = game();
  if (size !== 'room') moveTo(g, size);
  for (let i = 0; i < people; i++) buy(g, 'desk_basic');
  staff(g.state, people);
  ensureDesks(g.state);
  for (const id of extras) buy(g, id);
  return g;
}
const centre = (it: PlacedItem) => { const rs = rotatedSize(getItemDef(it.defId), it.rot); return [it.x + rs.w / 2, it.z + rs.d / 2]; };

describe('office layouts (D-142)', () => {
  it('every layout fits the starting room and each building, fully furnished for its team', () => {
    for (const [size, people] of [['room', 2], ['studio', 5], ['hq', 9], ['campus', 13]] as const) {
      // The starting room with a realistic amount of furniture; the buildings with all of it.
      const g = furnished(size, people, size === 'room' ? STUFF.slice(0, 7) : STUFF);
      for (const id of LAYOUTS) {
        const before = identity(g.state.office);
        const r = g.dispatch({ type: 'apply_layout', layout: id });
        expect(r, `${size}/${id}`).toEqual({ ok: true });
        valid(g.state.office);
        expect(identity(g.state.office), `${size}/${id}`).toBe(before); // nothing added, lost or changed but the place
        expect(g.state.office.layout).toBe(id);
      }
    }
  });

  it('puts each thing in its zone (most of it, in a building with room)', () => {
    const g = furnished('hq', 6);
    for (const id of LAYOUTS) {
      expect(g.dispatch({ type: 'apply_layout', layout: id }).ok).toBe(true);
      const o = g.state.office;
      let inZone = 0, total = 0;
      for (const it of o.items) {
        const grp = layoutGroup(getItemDef(it.defId));
        if (grp === 'fill' || getItemDef(it.defId).layer !== 'solid') continue;
        const r = LAYOUT_PLANS[id][grp];
        const [cx, cz] = centre(it);
        total++;
        if (cx! >= r[0] * o.w - 1 && cx! <= r[2] * o.w + 1 && cz! >= r[1] * o.d - 1 && cz! <= r[3] * o.d + 1) inZone++;
      }
      expect(inZone / total, id).toBeGreaterThanOrEqual(0.8);
    }
  });

  it('the layouts really differ (desks end up in different places)', () => {
    const g = furnished('studio', 4);
    const where: Record<string, string> = {};
    for (const id of LAYOUTS) {
      g.dispatch({ type: 'apply_layout', layout: id });
      where[id] = JSON.stringify(g.state.office.items.filter((i) => getItemDef(i.defId).category === 'desk').map((i) => [i.x, i.z, i.rot]));
    }
    expect(new Set(Object.values(where)).size).toBe(LAYOUTS.length);
  });

  it('desks keep their owners, things and equipment; the founder keeps theirs', () => {
    const g = furnished('studio', 4);
    const s = g.state;
    const ds = s.office.items.filter((i) => getItemDef(i.defId).category === 'desk');
    g.dispatch({ type: 'personalize_desk', deskUid: ds[1]!.uid, items: ['photo', 'bonsai'], mat: 3 });
    g.dispatch({ type: 'assign_desk', empirianId: s.founderId, deskUid: ds[2]!.uid });
    const owners = () => JSON.stringify(s.office.items.filter((i) => getItemDef(i.defId).category === 'desk').map((d) => [d.uid, d.assignedTo ?? null, d.personal ?? null, d.mounts ?? null]));
    const before = owners(), fd = founderDesk(s.office)!.uid;
    for (const id of LAYOUTS) {
      expect(g.dispatch({ type: 'apply_layout', layout: id }).ok).toBe(true);
      expect(owners()).toBe(before);
      expect(founderDesk(s.office)!.uid).toBe(fd);
    }
  });

  it('is free and undoable, and survives a save', () => {
    const g = furnished('studio', 3);
    const money = g.state.company.money;
    const before = JSON.stringify(g.state.office.items);
    expect(g.dispatch({ type: 'apply_layout', layout: 'open' }).ok).toBe(true);
    expect(g.state.company.money).toBe(money);
    const after = JSON.stringify(g.state.office.items);
    expect(after).not.toBe(before);
    expect(g.dispatch({ type: 'undo_decor' }).ok).toBe(true);
    expect(JSON.stringify(g.state.office.items)).toBe(before);
    expect(g.dispatch({ type: 'redo_decor' }).ok).toBe(true);
    expect(JSON.stringify(g.state.office.items)).toBe(after);
    const back = deserialize(serialize(g.state, { gameVersion: 't', savedAt: 'x' }));
    expect(JSON.stringify(back.office.items)).toBe(after);
    expect(back.office.layout).toBe('open');
  });

  it('when a layout cannot fit, nothing changes; unknown layouts are refused', () => {
    const g = game();
    // A room packed by hand to the last cell: a different arrangement may not fit.
    for (let i = 0; i < 40; i++) if (!buy(g, ['plant_small', 'sofa', 'bookshelf', 'arcade'][i % 4]!)) break;
    const before = JSON.stringify(g.state.office.items);
    for (const id of LAYOUTS) {
      const r = g.dispatch({ type: 'apply_layout', layout: id });
      if (!r.ok) { expect(r.error).toBe('layout_no_fit'); expect(JSON.stringify(g.state.office.items)).toBe(before); }
      else { valid(g.state.office); g.dispatch({ type: 'undo_decor' }); }
    }
    expect(g.dispatch({ type: 'apply_layout', layout: 'spiral' as LayoutId })).toEqual({ ok: false, error: 'unknown_layout' });
  });

  it('is deterministic', () => {
    const a = furnished('hq', 7), b = furnished('hq', 7);
    a.dispatch({ type: 'apply_layout', layout: 'zones' }); b.dispatch({ type: 'apply_layout', layout: 'zones' });
    expect(JSON.stringify(a.state.office.items)).toBe(JSON.stringify(b.state.office.items));
  });

  it('the zones layout makes the zones the office recognises', () => {
    const g = furnished('hq', 6);
    g.dispatch({ type: 'apply_layout', layout: 'zones' });
    const kinds = officeZones(g.state.office).map((z) => z.kind);
    for (const k of ['work', 'meeting', 'games', 'rest', 'exhibition']) expect(kinds, k).toContain(k);
  });
});

describe('bigger buildings are roomier (D-142)', () => {
  it('more floor per person at every stage', () => {
    const per = (k: keyof typeof OFFICE_SIZES) => (OFFICE_SIZES[k].w * OFFICE_SIZES[k].d) / (OFFICE_SIZES[k].maxEmployees + 1);
    expect(per('studio')).toBeGreaterThan(per('room'));
    expect(per('hq')).toBeGreaterThan(per('studio'));
    expect(per('campus')).toBeGreaterThan(per('hq'));
  });
  it('a full team still leaves free floor for the zones (more of it the bigger the building)', () => {
    const free: number[] = [];
    for (const [size, people] of [['room', 3], ['studio', 6], ['hq', 10], ['campus', 14]] as const) {
      const g = furnished(size, people, []);
      g.dispatch({ type: 'apply_layout', layout: 'zones' });
      const solid = blockedCells(g.state.office);
      free.push(solid.filter((c) => !c).length / (people + 1));
    }
    for (let i = 1; i < free.length; i++) expect(free[i]!).toBeGreaterThan(free[i - 1]!);
  });
});
