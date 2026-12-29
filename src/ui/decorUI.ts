import { ITEMS, type ItemCategory, type ItemDef } from '../content/officeItems';
import { unlocked } from '../sim/systems/progress';
import { moveStatus } from '../sim/systems/moves';
import { LAYOUT_PLANS, LAYOUT_ZONES, LAYOUTS, type LayoutId } from '../sim/systems/layouts';
import type { Command, CommandResult } from '../sim/commands';
import type { GameState, PlacedItem, Rot } from '../sim/model/state';
import { canPlace, canPlaceTop, founderDesk, freeTopSpot, freeWallSpot, getItemDef, officeEffects, rotatedSize, SELL_REFUND, topsOn, topSize, type TopSpot } from '../sim/systems/office';
import { tutorialGift } from '../sim/systems/tutorial';
import { iconUrl, type IconName } from '../render/icons';
import type { OfficeScene, SurfacePoint, TapTarget, WallPoint } from '../render/officeScene';
import { fmtMoney, t } from '../i18n/i18n';
import { achievementForItem, isUnlocked } from '../sim/systems/story';
import { techUnlock } from '../sim/systems/research';
import { DEFAULT_STYLE, FLOOR_STYLES, STYLE_PRICE, WALL_STYLES } from '../content/officeStyles';
import { atLeast, NEXT_SIZE, type OfficeSize } from '../content/officeSizes';
import { FLOOR_FINISH, hexToCss, PALETTE_HEX, WALL_FINISH } from '../render/palette';
import { clear, h } from './dom';
import { officeVibes, officeZones } from '../sim/systems/officeZones';
import { canRedo, canUndo } from '../sim/systems/decorHistory';
import { ownerOf } from '../sim/systems/desks';
import { DESK_DECOR, DESK_DECOR_MAX, DESK_MAT_PRICE, DESK_MATS, deskDecorDef, FAVOURITE } from '../content/deskDecor';
import { DESK_MAT_COLORS } from '../render/models/personal';
import { COMPUTERS, computerBoost, computerLock, reqProgress, starsOf } from '../sim/systems/computers';
import { tr } from '../i18n/i18n';
import { PETS } from '../content/pets';
import { ZONE_KITS, getKit } from '../content/zoneKits';
import { canPlaceKit, kitCost, kitLock, kitPlacements, kitSize } from '../sim/systems/zoneKits';
import { listNames } from '../i18n/i18n';
import { parseRoomKit, ROOM_DEFS, roomBox, roomDef, roomKitId, type RoomKitSpec } from '../content/rooms';
import { roomStatus } from '../sim/systems/rooms';

/** A zone's name: a ready-made zone, or a room (D-222). */
const kitName = (id: string) => { const r = parseRoomKit(id); return r ? t(`room.${r.kind}.name`) : t(`kit.${id}.name`); };
import { fillThumb } from '../render/thumbs';

/**
 * Decoration mode (LS.3): catalog, buying, placing, moving, rotating and
 * selling furniture with touch-friendly controls. All changes go through
 * simulation commands; the ghost preview uses the same `canPlace` rules.
 */
interface Host {
  state(): GameState;
  dispatch(cmd: Command): CommandResult;
  toast(text: string, icon?: IconName, opts?: { level?: 'important' | 'info' | 'secondary' }): void;
  /** Sound (0.18.0), optional. */
  sfx?(s: 'buy' | 'place' | 'error' | 'coin'): void;
  save(): void;
  pause(): () => void; // returns a restore function
  refreshHud(): void;
  /** Opens the "bigger studio" offer (AW.E.1). */
  expand(): void;
}

type Placement = { mode: 'buy' | 'move' | 'stored' | 'duplicate' | 'kit'; /** B3 (D-206): the ready-made zone being placed. */ kit?: string; /** B3: picked up with the finger (dropped = placed). */ dragged?: boolean; defId: string; uid?: string; /** duplicate: the item copied. */ src?: string; x: number; z: number; rot: Rot; /** 0.43.0 (D-152): an object for a table — where on which table. */ on?: TopSpot };

/** D-214: the tabs of the editor, and what a category chip or tab points at. */
type DecorGroup = 'items' | 'zones' | 'style' | 'pets' | 'stored';
type DecorCat = ItemCategory | 'style' | 'stored' | 'layout' | 'pets' | 'kits' | 'rooms';
const CAT_ICON: Partial<Record<ItemCategory, IconName>> = { computer: 'code', chair: 'sweat', desk: 'briefcase', creative: 'idea', comfort: 'cup', plant: 'heart', light: 'star', decor: 'decor', table: 'box', awards: 'trophy', storage: 'book', tech: 'flask', facility: 'key', prestige: 'star', partition: 'home' };
const CATEGORY_ORDER: ItemCategory[] = ['computer', 'chair', 'desk', 'creative', 'comfort', 'plant', 'light', 'decor', 'wall', 'table', 'awards', 'storage', 'tech', 'facility', 'prestige', 'partition'];
const isTop = (defId: string) => getItemDef(defId).layer === 'top';
/** AJ4 (D-216): a picture — it hangs on a wall (rot 0 back wall, rot 1 left wall) and follows the walls when placed. */
const isWall = (defId: string) => getItemDef(defId).layer === 'wall';
const icon = (name: IconName, size = 20) => h('img.px', { src: iconUrl(name, 32), width: size, height: size, alt: '' });

/** Plain-language effect chips (no numbers, GDD §23.2). */
export function effectChips(def: ItemDef): string[] {
  const e = def.effects ?? {};
  const out: string[] = [];
  if ((e.techSpeed ?? 1) > 1.1) out.push(t('fx.tech_up2'));
  else if ((e.techSpeed ?? 1) > 1) out.push(t('fx.tech_up'));
  if ((e.designSpeed ?? 1) > 1.1) out.push(t('fx.design_up2'));
  else if ((e.designSpeed ?? 1) > 1) out.push(t('fx.design_up'));
  if ((e.designSpeed ?? 1) < 1) out.push(t('fx.design_down'));
  if ((e.fatigue ?? 1) < 1) out.push(t('fx.fatigue_down'));
  if ((e.inspiration ?? 1) > 1) out.push(t('fx.ideas_up'));
  if ((e.rest ?? 0) > 0) out.push(t('fx.rest_up'));
  if ((e.coffee ?? 0) > 0) out.push(t('fx.coffee'));
  if ((e.drink ?? 0) > 0) out.push(t('fx.drink'));
  if ((e.ambiance ?? 0) >= 1.5) out.push(t('fx.ambiance_up2'));
  else if ((e.ambiance ?? 0) >= 0.5) out.push(t('fx.ambiance_up'));
  if ((e.testing ?? 1) > 1) out.push(t('fx.testing'));
  if ((e.learning ?? 1) > 1) out.push(t('fx.learning'));
  if ((e.polish ?? 1) > 1) out.push(t('fx.polish'));
  if ((e.social ?? 1) > 1) out.push(t('fx.social'));
  if (def.showcase) out.push(t('fx.showcase'));
  return out;
}

export class DecorUI {
  private el: HTMLElement | null = null;
  private placement: Placement | null = null;
  private pickDeskFor: string | null = null;
  /** M1: choosing what goes on one desk (its computer or chair), from that desk. */
  private mountPick: { deskUid: string; slot: 'computer' | 'chair' } | null = null;
  private selected: string | null = null;
  private category: DecorCat = 'plant';
  /** The furniture category seen last (the «Furniture» tab comes back to it). */
  private lastItemCat: ItemCategory | null = null;
  /** D-222: the room being chosen in Zones → Rooms (kind, size, walls). */
  private room: RoomKitSpec = { kind: 'dev', size: 'm', walls: 'plain' };
  /** After the next render, scroll the catalogue to this element (a section, the selected piece). */
  private jump: string | null = null;
  /** Finish being tried in the office (not bought yet). */
  private styleDraft: { wall: string; floor: string } | null = null;
  private restore: (() => void) | null = null;
  /** 0.22.0: labels of the zones that emerged from the furniture, floating over the office. */
  private zoneLayer: HTMLElement | null = null;
  private zoneRaf = 0;
  /** Editor layout (D-133): dock folded to one row, info hints shown, floor grid on. */
  private collapsed = false;
  private info = false;
  private gridOn = true;
  /** Desk being personalised (a draft until applied). */
  private deskEdit: { uid: string; items: string[]; mat: number } | null = null;

  constructor(private root: HTMLElement, private scene: OfficeScene, private host: Host) {}

  get active(): boolean {
    return !!this.el;
  }

  /** Opens the editor; `category` starts it on that shelf (e.g. the desks, when hiring needs a free one). */
  open(category?: ItemCategory): void {
    if (this.el) return;
    if (category) { this.category = category; this.jump = `#dsec-${category}`; }
    this.restore = this.host.pause();
    // D-214: the panel sits beside the room (the camera frames it in the free space): open from the start.
    this.collapsed = false;
    document.documentElement.dataset.decor = '';
    this.scene.setDecorMode(true);
    this.el = h('div.decor');
    this.root.append(this.el);
    this.zoneLayer = h('div.zone-labels');
    this.root.insertBefore(this.zoneLayer, this.el); // under the decoration panel, never in its way
    const follow = () => { this.placeZoneLabels(); this.zoneRaf = requestAnimationFrame(follow); };
    this.zoneRaf = requestAnimationFrame(follow);
    this.render();
  }

  /** M1: opens the editor on one desk, straight at choosing its computer (or chair). */
  openDesk(deskUid: string, slot: 'computer' | 'chair' = 'computer'): void {
    this.open();
    if (!this.host.state().office.items.some((i) => i.uid === deskUid)) return;
    this.selected = deskUid;
    this.mountPick = { deskUid, slot };
    this.category = 'desk';
    this.collapsed = false;
    this.jump = '#mount-sheet';
    this.render();
  }

  close(): void {
    if (!this.el) return;
    // A finish that wasn't applied goes away with the preview.
    this.styleDraft = null;
    this.scene.previewRoomStyle(null);
    this.scene.setDecorMode(false);
    delete document.documentElement.dataset.decor;
    this.el.remove();
    this.el = null;
    cancelAnimationFrame(this.zoneRaf);
    this.zoneLayer?.remove();
    this.zoneLayer = null;
    this.placement = null;
    this.selected = null;
    this.deskEdit = null;
    this.pickDeskFor = null;
    this.mountPick = null;
    this.host.save();
    this.restore?.();
    this.restore = null;
    this.host.refreshHud();
  }

  // ---------------------------------------------------------------- taps
  onTap(target: TapTarget): void {
    if (!this.el) return;
    const s = this.host.state();
    if (this.placement) {
      if (this.placement.mode === 'kit') {
        // B3: a tap inside the zone turns it; anywhere else brings it there.
        const p = this.placement, c = target.kind === 'floor' || target.kind === 'item' ? target.cell : undefined;
        if (!c) return;
        const box = kitSize(getKit(p.kit!)!, p.rot);
        if (this.scene.lastPointerType !== 'mouse' && c[0] >= p.x && c[0] < p.x + box.w && c[1] >= p.z && c[1] < p.z + box.d) { this.rotatePlacement(); return; }
        this.moveGhostTo(c);
        if (this.scene.lastPointerType === 'mouse' && this.placementError() === null) this.confirmPlacement();
        return;
      }
      // 0.43.0 (D-152): an object for a table goes where the finger is on a table top.
      if (isTop(this.placement.defId)) {
        if (target.kind !== 'floor' && target.kind !== 'item') return;
        const p = this.placement;
        const sp = target.surface ?? (target.kind === 'item' && getItemDef(s.office.items.find((i) => i.uid === target.uid)?.defId ?? 'plant_small').surface ? { host: target.uid, sx: -1, sz: -1 } : undefined);
        if (!sp) return;
        // Touch: a tap on the outline itself turns it; anywhere else brings it there.
        const ts = topSize(getItemDef(p.defId), p.rot);
        if (this.scene.lastPointerType !== 'mouse' && getItemDef(p.defId).rotatable && p.on && p.on.host === sp.host && sp.sx >= p.on.sx && sp.sx < p.on.sx + ts.w && sp.sz >= p.on.sz && sp.sz < p.on.sz + ts.d) { this.rotatePlacement(); return; }
        this.moveTopGhostTo(sp);
        if (this.scene.lastPointerType === 'mouse' && this.placementError() === null) this.confirmPlacement();
        return;
      }
      // AJ4: a picture goes where the finger is on a wall (a tap on the picture itself, with a finger, moves it to the other wall).
      if (isWall(this.placement.defId)) {
        if (target.kind !== 'floor' && target.kind !== 'item') return;
        const p = this.placement, span = getItemDef(p.defId).size.w;
        const w = target.wall;
        const onIt = w && (w.wall === 'back' ? p.rot === 0 : p.rot === 1) && w.at >= (p.rot === 0 ? p.x : p.z) && w.at <= (p.rot === 0 ? p.x : p.z) + span;
        if (this.scene.lastPointerType !== 'mouse' && onIt) { this.rotatePlacement(); return; }
        this.moveWallGhostTo(w, target.cell);
        if (this.scene.lastPointerType === 'mouse' && this.placementError() === null) this.confirmPlacement();
        return;
      }
      // While placing, a tap always means "the floor cell under my finger" (even over a rug or a chair).
      if ((target.kind === 'floor' || target.kind === 'item') && target.cell) {
        // Touch (D-133): a tap on the outline itself turns it; anywhere else brings it there.
        const p = this.placement, c = target.cell, def = getItemDef(p.defId), rs = rotatedSize(def, p.rot);
        if (this.scene.lastPointerType !== 'mouse' && def.rotatable && c[0] >= p.x && c[0] < p.x + rs.w && c[1] >= p.z && c[1] < p.z + rs.d) { this.rotatePlacement(); return; }
        this.moveGhostTo(target.cell);
        // Mouse: the ghost already follows the cursor, so a click places it (if it fits).
        if (this.scene.lastPointerType === 'mouse' && this.placementError() === null) this.confirmPlacement();
      }
      return;
    }
    if (this.pickDeskFor && target.kind === 'item') {
      const it = s.office.items.find((i) => i.uid === target.uid);
      if (it && getItemDef(it.defId).category === 'desk') this.mount(this.pickDeskFor, it.uid);
      return;
    }
    if (target.kind === 'item') {
      if (this.selected !== target.uid) { this.deskEdit = null; this.mountPick = null; }
      this.selected = target.uid;
      this.stacked = (target.stacked ?? 1) > 1;
      // D-214: the panel shows it on top, with the other models of its kind right below to swap it.
      const it = s.office.items.find((i) => i.uid === target.uid);
      if (it) { const c = getItemDef(it.defId).category; this.category = c === 'pet' ? 'pets' : c; }
      this.collapsed = false;
      this.jump = '#decor-sel';
      this.render();
    } else {
      this.selected = null;
      this.deskEdit = null;
      this.mountPick = null;
      this.render();
    }
  }

  // ------------------------------------------------------------- actions
  private startPlacement(p: Placement): void {
    this.placement = p;
    this.selected = null;
    this.scene.decorSelected = null;
    this.deskEdit = null;
    if (p.mode === 'kit') {
      const office = this.host.state().office;
      const kit = getKit(p.kit!)!;
      let found: [number, number, Rot] | null = null;
      for (const rot of [0, 1, 2, 3] as Rot[]) {
        const b = kitSize(kit, rot);
        const cells: [number, number][] = [];
        for (let z = 0; z + b.d <= office.d; z++) for (let x = 0; x + b.w <= office.w; x++) cells.push([x, z]);
        const [cx, cz] = [(office.w - b.w) / 2, (office.d - b.d) / 2];
        cells.sort((a, c) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(c[0] - cx, c[1] - cz));
        const at = cells.find(([x, z]) => canPlaceKit(office, kit.id, x, z, rot) === null);
        if (at) { found = [at[0], at[1], rot]; break; }
      }
      if (found) { p.x = found[0]; p.z = found[1]; p.rot = found[2]; }
      else {
        // No room anywhere: shown in the middle, red, with the reason (make room, store or move office).
        const b = kitSize(kit, 0);
        p.x = Math.max(0, Math.floor((office.w - b.w) / 2)); p.z = Math.max(0, Math.floor((office.d - b.d) / 2));
        this.host.toast(t('decor.kit_no_room'), 'alert');
      }
    } else if (isTop(p.defId)) {
      // On a table with room: the one it came from (a copy), else the first one that has some.
      if (p.mode !== 'move') {
        const office = this.host.state().office;
        const tables = office.items.filter((i) => getItemDef(i.defId).surface && !i.on);
        if (p.on) tables.sort((a, b) => Number(b.uid === p.on!.host) - Number(a.uid === p.on!.host));
        let spot: TopSpot | null = null;
        for (const tb of tables) if ((spot = freeTopSpot(office, p.defId, tb.uid, p.rot))) break;
        if (!spot) { this.placement = null; this.host.sfx?.('error'); this.host.toast(t(tables.length ? 'decor.tables_full' : 'decor.needs_table'), 'alert'); this.render(); return; }
        p.on = spot;
      }
    } else if (isWall(p.defId)) {
      // A picture: where it hangs (a move), else the first free place on the walls (next to the original for a copy).
      if (p.mode !== 'move') {
        const office = this.host.state().office;
        const near = p.mode === 'duplicate' ? this.wallNear(p.rot === 1 ? 'left' : 'back', p.rot === 1 ? p.z + 1 : p.x + 1) : null;
        const spot = near ?? freeWallSpot(office, p.defId);
        if (spot) { p.x = spot.x; p.z = spot.z; p.rot = spot.rot; }
        else { p.x = 0; p.z = 0; p.rot = 0; this.host.toast(t('decor.walls_full'), 'alert'); }
      }
    } else if (p.mode !== 'move') {
      // Start at the first valid spot near the middle of the room (a copy: next to the original).
      const found = this.findSpot(p.defId, p.rot, p.mode === 'duplicate' ? [p.x, p.z] : undefined);
      if (found) { p.x = found[0]; p.z = found[1]; }
    }
    this.updateGhost();
    this.refreshValid();
    this.render();
  }

  private findSpot(defId: string, rot: Rot, near?: [number, number]): [number, number] | null {
    const office = this.host.state().office;
    const cells: [number, number][] = [];
    for (let z = 0; z < office.d; z++) for (let x = 0; x < office.w; x++) cells.push([x, z]);
    const [cx, cz] = near ?? [Math.floor(office.w / 2) - 1, Math.floor(office.d / 2)];
    cells.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz));
    return cells.find(([x, z]) => canPlace(office, defId, x, z, rot) === null) ?? null;
  }

  /** AJ4: the placement of the picture on `wall`, centred at `at` cells along it (kept on the wall). */
  private wallPlace(wall: 'back' | 'left', at: number): { x: number; z: number; rot: Rot } | null {
    const p = this.placement;
    if (!p) return null;
    const office = this.host.state().office, span = getItemDef(p.defId).size.w;
    const len = wall === 'back' ? office.w : office.d;
    const i = Math.max(0, Math.min(len - span, Math.round(at - span / 2)));
    return wall === 'back' ? { x: i, z: 0, rot: 0 } : { x: 0, z: i, rot: 1 };
  }

  /** AJ4: the nearest free place to `at` on `wall` (either side), or null. */
  private wallNear(wall: 'back' | 'left', at: number): { x: number; z: number; rot: Rot } | null {
    const p = this.placement;
    if (!p) return null;
    const office = this.host.state().office, len = wall === 'back' ? office.w : office.d;
    for (let k = 0; k < len; k++) for (const sgn of [1, -1]) {
      const i = Math.round(at) + sgn * k;
      if (i < 0 || i >= len) continue;
      const spot = wall === 'back' ? { x: i, z: 0, rot: 0 as Rot } : { x: 0, z: i, rot: 1 as Rot };
      if (canPlace(office, p.defId, spot.x, spot.z, spot.rot, p.uid) === null) return spot;
    }
    return null;
  }

  /** AJ4: brings the picture being placed to a point on a wall (or, from a floor cell, to the nearer wall). */
  private moveWallGhostTo(wall: { wall: 'back' | 'left'; at: number } | null | undefined, cell?: [number, number] | null): void {
    const p = this.placement;
    if (!p) return;
    const w = wall ?? (cell ? (cell[1] <= cell[0] ? { wall: 'back' as const, at: cell[0] + 0.5 } : { wall: 'left' as const, at: cell[1] + 0.5 }) : null);
    if (!w) return;
    const spot = this.wallPlace(w.wall, w.at);
    if (!spot || (spot.x === p.x && spot.z === p.z && spot.rot === p.rot)) return;
    Object.assign(p, spot);
    this.updateGhost();
    this.render();
  }

  private moveGhostTo(cell: [number, number]): void {
    const p = this.placement;
    if (!p) return;
    if (p.mode !== 'kit' && isWall(p.defId)) return this.moveWallGhostTo(null, cell);
    const office = this.host.state().office;
    const rs = p.mode === 'kit' ? kitSize(getKit(p.kit!)!, p.rot) : rotatedSize(getItemDef(p.defId), p.rot);
    const x = Math.max(0, Math.min(office.w - rs.w, cell[0] - Math.floor((rs.w - 1) / 2)));
    const z = Math.max(0, Math.min(office.d - rs.d, cell[1] - Math.floor((rs.d - 1) / 2)));
    if (x === p.x && z === p.z) return;
    p.x = x;
    p.z = z;
    this.updateGhost();
    this.render();
  }

  /**
   * 0.43.0 (D-152): brings an object being placed to a point on a table top (centred
   * on the finger, kept inside the top). A table tapped without a point: its first free place.
   */
  private moveTopGhostTo(sp: SurfacePoint): void {
    const p = this.placement;
    if (!p) return;
    const office = this.host.state().office;
    const host = office.items.find((i) => i.uid === sp.host);
    const surf = host ? getItemDef(host.defId).surface : undefined;
    if (!surf) return;
    let on: TopSpot | null;
    if (sp.sx < 0) on = freeTopSpot(office, p.defId, sp.host, p.rot, p.uid);
    else {
      const ts = topSize(getItemDef(p.defId), p.rot);
      const sx = Math.max(surf.x, Math.min(surf.x + surf.w - ts.w, Math.round(sp.sx - ts.w / 2)));
      const sz = Math.max(surf.z, Math.min(surf.z + surf.d - ts.d, Math.round(sp.sz - ts.d / 2)));
      on = { host: sp.host, sx, sz };
    }
    if (!on || (p.on && p.on.host === on.host && p.on.sx === on.sx && p.on.sz === on.sz)) return;
    p.on = on;
    this.updateGhost();
    this.render();
  }

  /** Mouse hover (desktop): the ghost follows the cursor. */
  onHover(cell: [number, number] | null, surface?: SurfacePoint | null, wall?: WallPoint | null): void {
    if (!this.el || !this.placement) return;
    if (this.placement.mode !== 'kit' && isWall(this.placement.defId)) { if (wall || cell) this.moveWallGhostTo(wall, cell); return; }
    if (this.placement.mode !== 'kit' && isTop(this.placement.defId)) { if (surface) this.moveTopGhostTo(surface); return; }
    if (cell) this.moveGhostTo(cell);
  }

  /** Keyboard (desktop). Returns true if the key was used. */
  handleKey(key: string): boolean {
    if (!this.el) return false;
    if (key === 'Escape') {
      if (this.placement) this.cancelPlacement();
      else if (this.pickDeskFor) { this.pickDeskFor = null; this.render(); }
      else if (this.mountPick) { this.mountPick = null; this.render(); }
      else if (this.deskEdit) { this.deskEdit = null; this.render(); }
      else if (this.selected) { this.selected = null; this.render(); }
      else this.close();
      return true;
    }
    if (this.placement) {
      if ((key === 'r' || key === 'R') && (this.placement.mode === 'kit' || getItemDef(this.placement.defId).rotatable)) { this.rotatePlacement(); return true; }
    } else {
      if (key === 'y' || key === 'Y' || key === 'Z') { this.redo(); return true; }
      if (key === 'z') { this.undo(); return true; }
      const it = this.selected ? this.host.state().office.items.find((i) => i.uid === this.selected) : undefined;
      if (it && !this.deskEdit) {
        const def = getItemDef(it.defId);
        if ((key === 'r' || key === 'R') && def.rotatable) { this.rotateInPlace(it); return true; }
        if (key === 'd' || key === 'D') { this.startPlacement({ mode: 'duplicate', defId: it.defId, src: it.uid, x: it.x, z: it.z, rot: it.rot, ...(it.on ? { on: { ...it.on } } : {}) }); return true; }
        if (key === 'm' || key === 'M') { this.startPlacement({ mode: 'move', defId: it.defId, uid: it.uid, x: it.x, z: it.z, rot: it.rot, ...(it.on ? { on: { ...it.on } } : {}) }); return true; }
        if (key === 'Delete' || key === 'Backspace') { this.sell(it); return true; }
      }
    }
    if (key === 'Enter' && this.placement && this.placementError() === null) { this.confirmPlacement(); return true; }
    return false;
  }

  /** Undo the last decoration change (exact money back, see sim/systems/decorHistory.ts). */
  private undo(): void {
    const res = this.host.dispatch({ type: 'undo_decor' });
    if (!res.ok) { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); this.render(); return; }
    this.host.sfx?.('place');
    this.afterHistory();
    this.host.toast(t('decor.undone'), 'undo');
  }

  private redo(): void {
    const res = this.host.dispatch({ type: 'redo_decor' });
    if (!res.ok) { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); this.render(); return; }
    this.host.sfx?.('place');
    this.afterHistory();
    this.host.toast(t('decor.redone'), 'redo');
  }

  /**
   * D-142: ready-made layouts by zones — a small plan of each, applied in one tap (free and
   * undoable); everything keeps its identity, so desks keep their owners.
   */
  private layoutSheet(s: GameState): HTMLElement {
    const plan = (id: LayoutId) => h('div.layout-plan', { 'aria-hidden': 'true' }, ...LAYOUT_ZONES.map((z) => {
      const r = LAYOUT_PLANS[id][z];
      return h('i', { dataset: { zone: z }, style: `left:${r[0] * 100}%;top:${r[1] * 100}%;width:${(r[2] - r[0]) * 100}%;height:${(r[3] - r[1]) * 100}%` });
    }));
    return h('div.layout-sheet', { id: 'decor-layouts' },
      h('div.decor-items', null, ...LAYOUTS.map((id) => h(`div.decor-item.layout-card${s.office.layout === id ? '.on' : ''}`, { dataset: { layoutCard: id } },
        plan(id),
        h('div.t', null, t(`layout.${id}`), s.office.layout === id ? h('span.chip.good', null, t('layout.current')) : null),
        h('div.d', null, t(`layout.${id}.d`)),
        h('button.big-btn.mint.small', { dataset: { layout: id }, onclick: () => this.applyLayout(id) }, t('layout.apply'))))),
      h('div.layout-legend', null, ...LAYOUT_ZONES.map((z) => h('span', { dataset: { zone: z } }, h('i', { 'aria-hidden': 'true' }), t(`layout.zone.${z}`)))),
      h('div.hint', null, t('layout.hint')));
  }

  private applyLayout(id: LayoutId): void {
    const res = this.host.dispatch({ type: 'apply_layout', layout: id });
    if (!res.ok) { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); return; }
    this.host.sfx?.('place');
    this.selected = null;
    this.afterHistory();
    this.host.toast(t('layout.applied', { name: t(`layout.${id}`) }), 'decor');
  }

  /** After undo/redo the selection may point at something gone; drafts are dropped. */
  private afterHistory(): void {
    const s = this.host.state();
    if (this.selected && !s.office.items.some((i) => i.uid === this.selected)) this.selected = null;
    if (this.deskEdit) {
      const it = s.office.items.find((i) => i.uid === this.deskEdit!.uid);
      this.deskEdit = it ? { uid: it.uid, items: [...(it.personal?.items ?? [])], mat: it.personal?.mat ?? 0 } : null;
    }
    this.render();
  }

  /** What a copy of `uid` costs: the piece, what is mounted on it and its personal touches. */
  private duplicateCost(uid: string): number {
    const it = this.host.state().office.items.find((i) => i.uid === uid);
    if (!it) return 0;
    let c = getItemDef(it.defId).price;
    for (const m of [it.mounts?.computer, it.mounts?.chair]) if (m) c += getItemDef(m).price;
    for (const id of it.personal?.items ?? []) c += deskDecorDef(id)?.price ?? 0;
    if (it.personal?.mat) c += DESK_MAT_PRICE;
    return c;
  }

  private assign(empirianId: string, deskUid: string): void {
    const res = this.host.dispatch({ type: 'assign_desk', empirianId, deskUid });
    if (!res.ok && res.error !== 'already_assigned') { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); }
    else if (res.ok) { this.host.sfx?.('place'); this.host.toast(t('desk.assigned', { name: nameOf(this.host.state(), empirianId) }), 'heart'); }
    this.render();
  }

  /** Another desk model in the same place: its owner and everything on it stay (D-133). */
  private replaceDesk(uid: string, defId: string): void {
    const res = this.host.dispatch({ type: 'replace_desk', uid, defId });
    if (!res.ok) { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); return; }
    this.host.sfx?.('buy');
    this.host.toast(t('decor.bought', { item: defId }), 'decor');
    this.render();
  }

  private personalize(deskUid: string): void {
    const d = this.deskEdit;
    if (!d) return;
    const res = this.host.dispatch({ type: 'personalize_desk', deskUid, items: [...d.items], mat: d.mat });
    if (!res.ok) { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); return; }
    this.host.sfx?.('buy');
    this.host.toast(t('desk.applied'), 'heart');
    this.render();
  }

  private placementError(): string | null {
    const p = this.placement;
    if (!p) return null;
    if (p.mode === 'kit') return canPlaceKit(this.host.state().office, p.kit!, p.x, p.z, p.rot);
    if (isTop(p.defId)) return p.on ? canPlaceTop(this.host.state().office, p.defId, p.on, p.rot, p.uid) : 'needs_table';
    return canPlace(this.host.state().office, p.defId, p.x, p.z, p.rot, p.uid);
  }

  private updateGhost(): void {
    const p = this.placement;
    if (!p) return this.scene.setGhost(null);
    if (p.mode === 'kit') {
      const b = kitSize(getKit(p.kit!)!, p.rot);
      this.scene.setKitGhost({ parts: kitPlacements(this.host.state().office, p.kit!, p.x, p.z, p.rot), box: { x: p.x, z: p.z, w: b.w, d: b.d }, valid: this.placementError() === null });
      return;
    }
    this.scene.setGhost({ defId: p.defId, x: p.x, z: p.z, rot: p.rot, valid: this.placementError() === null, ...(p.uid ? { hideUid: p.uid } : {}), ...(p.on ? { on: p.on } : {}) });
  }

  private rotatePlacement(): void {
    const p = this.placement;
    if (!p) return;
    const office = this.host.state().office;
    if (p.mode !== 'kit' && isWall(p.defId)) {
      // A picture turns onto the other wall (the nearest free place there, else the same place along it).
      const to = p.rot === 1 ? 'back' : 'left', at = p.rot === 1 ? p.z : p.x;
      const spot = this.wallNear(to, at) ?? this.wallPlace(to, at + getItemDef(p.defId).size.w / 2);
      if (spot) Object.assign(p, spot);
      this.updateGhost();
      this.render();
      return;
    }
    p.rot = ((p.rot + 1) % 4) as Rot;
    if (p.mode === 'kit') {
      const b = kitSize(getKit(p.kit!)!, p.rot);
      p.x = Math.max(0, Math.min(p.x, office.w - b.w));
      p.z = Math.max(0, Math.min(p.z, office.d - b.d));
      this.updateGhost();
      this.refreshValid();
      this.render();
      return;
    }
    if (isTop(p.defId) && p.on) {
      // Kept inside the table top once turned.
      const surf = getItemDef(office.items.find((i) => i.uid === p.on!.host)?.defId ?? 'plant_small').surface;
      const ts = topSize(getItemDef(p.defId), p.rot);
      if (surf) p.on = { host: p.on.host, sx: Math.max(surf.x, Math.min(p.on.sx, surf.x + surf.w - ts.w)), sz: Math.max(surf.z, Math.min(p.on.sz, surf.z + surf.d - ts.d)) };
      this.updateGhost();
      this.render();
      return;
    }
    const rs = rotatedSize(getItemDef(p.defId), p.rot);
    p.x = Math.min(p.x, office.w - rs.w);
    p.z = Math.min(p.z, office.d - rs.d);
    this.updateGhost();
    this.refreshValid();
    this.render();
  }

  /**
   * B3 (D-206): where the piece could go — a soft tile on every cell where a tap
   * would place it (the same rules as the preview). Worked out once per piece
   * and turn, a moment later so the editor answers the tap first.
   */
  private validTimer = 0;
  /** AJ4: the last tap that selected something had other pieces behind it (a tap again picks the next one). */
  private stacked = false;
  private refreshValid(): void {
    clearTimeout(this.validTimer);
    this.scene.setValidCells(null);
    const p = this.placement;
    if (!p || (p.mode !== 'kit' && (isTop(p.defId) || isWall(p.defId)))) return;
    this.validTimer = window.setTimeout(() => {
      const q = this.placement;
      if (q !== p || !this.el) return;
      const office = this.host.state().office;
      const rs = q.mode === 'kit' ? kitSize(getKit(q.kit!)!, q.rot) : rotatedSize(getItemDef(q.defId), q.rot);
      const cells: [number, number][] = [];
      for (let z = 0; z < office.d; z++) for (let x = 0; x < office.w; x++) {
        const ax = x - Math.floor((rs.w - 1) / 2), az = z - Math.floor((rs.d - 1) / 2);
        if (ax < 0 || az < 0 || ax + rs.w > office.w || az + rs.d > office.d) continue;
        const ok = q.mode === 'kit' ? canPlaceKit(office, q.kit!, ax, az, q.rot) === null : canPlace(office, q.defId, ax, az, q.rot, q.uid) === null;
        if (ok) cells.push([x, z]);
      }
      this.scene.setValidCells(cells);
    }, 30);
  }

  private confirmPlacement(): void {
    const p = this.placement;
    if (!p) return;
    const on = p.on ? { on: p.on } : {};
    if (p.mode === 'kit') {
      const parts = kitPlacements(this.host.state().office, p.kit!, p.x, p.z, p.rot);
      const r = this.host.dispatch({ type: 'place_kit', kit: p.kit!, x: p.x, z: p.z, rot: p.rot });
      if (!r.ok) { this.host.sfx?.('error'); return this.host.toast(t(`error.${r.error}`), 'alert'); }
      this.host.sfx?.('buy');
      this.host.toast(t('decor.kit_placed', { kit: kitName(p.kit!) }), 'decor');
      this.endPlacement();
      this.showEffects(parts.map((q) => q.defId), p.x + kitSize(getKit(p.kit!)!, p.rot).w / 2, p.z + kitSize(getKit(p.kit!)!, p.rot).d / 2);
      return;
    }
    const res = p.mode === 'buy'
      ? this.host.dispatch({ type: 'buy_item', defId: p.defId, x: p.x, z: p.z, rot: p.rot, ...on })
      : p.mode === 'stored'
      ? this.host.dispatch({ type: 'place_stored', defId: p.defId, x: p.x, z: p.z, rot: p.rot, ...on })
      : p.mode === 'duplicate'
      ? this.host.dispatch({ type: 'duplicate_item', uid: p.src!, x: p.x, z: p.z, rot: p.rot, ...on })
      : this.host.dispatch({ type: 'move_item', uid: p.uid!, x: p.x, z: p.z, rot: p.rot, ...on });
    if (!res.ok) { this.host.sfx?.('error'); return this.host.toast(t(`error.${res.error}`), 'alert'); }
    if (p.mode === 'buy') { this.host.sfx?.('buy'); this.host.toast(t('decor.bought', { item: p.defId }), 'decor'); }
    if (p.mode === 'duplicate') { this.host.sfx?.('buy'); this.host.toast(t('decor.duplicated', { item: p.defId }), 'copy'); }
    this.host.sfx?.('place');
    this.endPlacement();
    // B3 (D-206): what the piece does, seen where it landed (new pieces only: a move changes nothing).
    if (p.mode !== 'move') {
      const def = getItemDef(p.defId), rs = rotatedSize(def, p.rot);
      const host = p.on ? this.host.state().office.items.find((i) => i.uid === p.on!.host) : undefined;
      this.showEffects([p.defId], (host?.x ?? p.x) + (host ? 1 : rs.w / 2), (host?.z ?? p.z) + (host ? 1 : rs.d / 2));
    }
  }

  private endPlacement(): void {
    this.placement = null;
    clearTimeout(this.validTimer);
    this.scene.setGhost(null);
    this.scene.setValidCells(null);
    this.render();
  }

  private cancelPlacement(): void {
    this.endPlacement();
  }

  /**
   * B3: the finger picked up a placed piece (pressed on it and dragged): it is moved
   * like with «Mover», and placed when the finger is lifted (if it fits there).
   */
  dragItem(uid: string): boolean {
    if (!this.el || this.placement || this.pickDeskFor || this.mountPick) return false;
    const it = this.host.state().office.items.find((i) => i.uid === uid);
    if (!it) return false;
    this.startPlacement({ mode: 'move', dragged: true, defId: it.defId, uid: it.uid, x: it.x, z: it.z, rot: it.rot, ...(it.on ? { on: { ...it.on } } : {}) });
    return true;
  }

  /** B3: the finger was lifted after dragging the piece being placed. */
  dropGhost(): void {
    const p = this.placement;
    if (!p) return;
    // A piece picked up by hand lands where it is dropped (free and undoable); bought ones wait for «Aquí».
    if (p.mode === 'move' && this.placementError() === null) {
      const it = this.host.state().office.items.find((i) => i.uid === p.uid);
      const same = it && it.x === p.x && it.z === p.z && it.rot === p.rot && (!p.on || (it.on && it.on.host === p.on.host && it.on.sx === p.on.sx && it.on.sz === p.on.sz));
      if (same) { this.endPlacement(); return; }
      this.confirmPlacement();
      return;
    }
    // Not placed (it does not fit there): it waits with the placing bar, and now the room can make room for it.
    p.dragged = false;
    this.frameRoom();
  }

  /**
   * B3 (D-206, point 12): what new furniture does, without numbers — its effects rise
   * from where it was placed for a moment (the same words as the catalogue).
   */
  private showEffects(defIds: string[], cx: number, cz: number): void {
    const chips = [...new Set(defIds.flatMap((id) => effectChips(getItemDef(id))))].slice(0, 4);
    if (!chips.length) return;
    const at = this.scene.cellScreenPos(cx - 0.5, cz - 0.5);
    const el = h('div.fx-rise', { 'aria-hidden': 'true', style: `left:${Math.round(at.x)}px;top:${Math.round(at.y)}px` }, ...chips.map((c) => h('span.chip.good', null, c)));
    this.root.append(el);
    setTimeout(() => el.remove(), 2600);
  }

  private buy(def: ItemDef): void {
    if (def.layer === 'mount') {
      const desks = this.host.state().office.items.filter((i) => getItemDef(i.defId).category === 'desk');
      if (desks.length === 1) this.mount(def.id, desks[0]!.uid);
      else {
        this.pickDeskFor = def.id;
        this.render();
      }
      return;
    }
    this.startPlacement({ mode: 'buy', defId: def.id, x: 0, z: 0, rot: 0 });
  }

  private mount(defId: string, deskUid: string): void {
    this.pickDeskFor = null;
    const res = this.host.dispatch({ type: 'mount_item', defId, deskUid });
    if (!res.ok) { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); }
    else {
      this.host.sfx?.('buy');
      const owner = ownerOf(this.host.state(), this.host.state().office.items.find((i) => i.uid === deskUid)!);
      this.host.toast(owner ? t('pc.installed_for', { item: defId, name: nameOf(this.host.state(), owner) }) : t('decor.bought', { item: defId }), 'decor');
      // From a desk's own chooser: back to that desk, showing what it has now.
      if (this.mountPick) { this.mountPick = null; this.selected = deskUid; }
    }
    this.render();
  }

  private sell(it: PlacedItem): void {
    const before = this.host.state().company.money;
    const carried = topsOn(this.host.state().office, it.uid).length;
    const res = this.host.dispatch({ type: 'sell_item', uid: it.uid });
    if (!res.ok) { this.host.sfx?.('error'); return this.host.toast(t(`error.${res.error}`), 'alert'); }
    this.host.sfx?.('coin');
    this.host.toast(t('decor.sold', { refund: this.host.state().company.money - before }), 'coin');
    // 0.43.0 (D-152): what stood on a sold table is kept, never sold with it.
    if (carried) this.host.toast(t('decor.tops_stored', { n: carried }), 'decor', { level: 'info' }); // where the objects went: worth seeing
    this.selected = null;
    this.render();
  }

  /** 0.43.0 (D-152): an object off its table, into the storeroom. */
  private store(it: PlacedItem): void {
    const res = this.host.dispatch({ type: 'store_item', uid: it.uid });
    if (!res.ok) { this.host.sfx?.('error'); return this.host.toast(t(`error.${res.error}`), 'alert'); }
    this.host.sfx?.('place');
    this.host.toast(t('decor.stored_one', { item: it.defId }), 'decor');
    this.selected = null;
    this.render();
  }

  private rotateInPlace(it: PlacedItem): void {
    if (it.on) {
      // On its table: turned where it stands, or at the nearest free place on the same table.
      const office = this.host.state().office;
      for (let k = 1; k <= 3; k++) {
        const rot = ((it.rot + k) % 4) as Rot;
        const spot = canPlaceTop(office, it.defId, it.on, rot, it.uid) === null ? it.on : freeTopSpot(office, it.defId, it.on.host, rot, it.uid);
        if (!spot) continue;
        const res = this.host.dispatch({ type: 'move_item', uid: it.uid, x: it.x, z: it.z, rot, on: spot });
        if (!res.ok) { this.host.toast(t(`error.${res.error}`), 'alert'); return; }
        this.host.sfx?.('place');
        this.render();
        return;
      }
      this.host.toast(t('error.place_overlap'), 'alert');
      return;
    }
    if (isWall(it.defId)) {
      // AJ4: «Turn» moves a picture to the other wall, at the nearest free place to where it was.
      const office = this.host.state().office, to = it.rot === 1 ? 'back' : 'left', at = it.rot === 1 ? it.z : it.x, len = to === 'back' ? office.w : office.d;
      for (let k = 0; k < len; k++) for (const sgn of [1, -1]) {
        const i = at + sgn * k;
        if (i < 0 || i >= len) continue;
        const spot = to === 'back' ? { x: i, z: 0, rot: 0 as Rot } : { x: 0, z: i, rot: 1 as Rot };
        if (canPlace(office, it.defId, spot.x, spot.z, spot.rot, it.uid) !== null) continue;
        const res = this.host.dispatch({ type: 'move_item', uid: it.uid, ...spot });
        if (!res.ok) { this.host.toast(t(`error.${res.error}`), 'alert'); return; }
        this.host.sfx?.('place');
        this.render();
        return;
      }
      this.host.toast(t('decor.walls_full'), 'alert');
      return;
    }
    for (let k = 1; k <= 3; k++) {
      const rot = ((it.rot + k) % 4) as Rot;
      const rs = rotatedSize(getItemDef(it.defId), rot);
      const office = this.host.state().office;
      const x = Math.min(it.x, office.w - rs.w), z = Math.min(it.z, office.d - rs.d);
      if (canPlace(office, it.defId, x, z, rot, it.uid) === null) {
        const res = this.host.dispatch({ type: 'move_item', uid: it.uid, x, z, rot });
        if (!res.ok) { this.host.toast(t(`error.${res.error}`), 'alert'); return; }
        this.host.sfx?.('place');
        this.render();
        return;
      }
    }
    this.host.toast(t('error.place_blocks_access'), 'alert');
  }

  // --------------------------------------------------------------- render
  /**
   * D-214: the editor is a panel like every other window, beside the bar of sections — a head with the money,
   * undo/redo and close; tabs for what is decorated (furniture, zones, style, pets, storeroom); a row of
   * categories that follows the scroll; one catalogue of pictures that scrolls. A piece tapped in the office is
   * shown on top with the other models of its kind right below («Swap»: one tap, in its place). Placing hides
   * the panel: the piece is previewed in the office with a small bar (turn, cancel, confirm · price).
   * Closing leaves the office clear.
   */
  private group(): DecorGroup {
    const c = this.category;
    return c === 'kits' || c === 'layout' || c === 'rooms' ? 'zones' : c === 'style' ? 'style' : c === 'pets' || c === 'pet' ? 'pets' : c === 'stored' ? 'stored' : 'items';
  }

  /** What the body shows (a change starts it from the top, or at `jump`). */
  private viewKey(): string {
    return `${this.group()}|${this.selected ?? ''}|${this.mountPick ? this.mountPick.slot : ''}|${this.deskEdit ? 'd' : ''}`;
  }

  /** Categories of furniture this studio sees (progression, D-062). */
  private itemCats(s: GameState): ItemCategory[] {
    const shown = (c: ItemCategory) => (['computer', 'chair', 'creative'].includes(c) ? unlocked(s, 'equipment') : c === 'desk' ? unlocked(s, 'team') : c === 'awards' ? Object.keys(s.story.achievements).length > 0 : c === 'facility' || c === 'prestige' ? (s.office.size ?? 'room') !== 'room' : c === 'partition' ? atLeast(s.office.size as OfficeSize | undefined, 'studio') : true);
    return CATEGORY_ORDER.filter((c) => ITEMS.some((d) => d.category === c) && shown(c));
  }

  private render(): void {
    const el = this.el;
    if (!el) return;
    const s = this.host.state();
    if (this.category === 'stored' && !(s.office.storage ?? []).length) this.category = 'kits';
    if (this.group() === 'items' && !this.itemCats(s).includes(this.category as ItemCategory)) this.category = this.itemCats(s)[0] ?? 'kits';
    const old = el.querySelector<HTMLElement>('.decor-scroll');
    const keep = old && old.dataset.view === this.viewKey() ? old.scrollTop : null;
    clear(el);
    this.scene.decorSelected = this.placement ? null : this.selected;
    this.renderZones(s);
    el.append(this.panel(s));
    if (this.placement) el.append(this.placementBar());
    else if (this.pickDeskFor) el.append(this.pickDeskBar(s));
    const body = el.querySelector<HTMLElement>('.decor-scroll');
    if (body) {
      const target = this.jump ? body.querySelector<HTMLElement>(this.jump) : null;
      this.jump = null;
      if (target) body.scrollTop = Math.max(0, target.offsetTop - 8);
      else if (keep !== null) body.scrollTop = keep;
      body.addEventListener('scroll', () => this.followScroll(body), { passive: true });
      this.followScroll(body);
    }
    this.frameRoom();
  }

  /** The row of categories follows the catalogue as it scrolls (no re-render). */
  private followScroll(body: HTMLElement): void {
    const chips = this.el?.querySelector<HTMLElement>('.decor-tabs');
    if (!chips) return;
    const secs = [...body.querySelectorAll<HTMLElement>('.decor-sec[data-sec-cat]')];
    let cur = secs[0];
    for (const sec of secs) if (sec.offsetTop - 30 <= body.scrollTop) cur = sec;
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4 && secs.length) cur = secs[secs.length - 1];
    const id = cur?.dataset.secCat;
    if (!id) return;
    for (const b of chips.querySelectorAll<HTMLElement>('button[data-cat]')) b.classList.toggle('on', b.dataset.cat === id);
    if (this.group() !== 'stored' && this.group() !== 'style' && this.group() !== 'pets') this.category = id as DecorCat;
    showChosenTab(chips);
  }

  private panel(s: GameState): HTMLElement {
    const fx = officeEffects(s.office);
    const g = this.group();
    const stored = s.office.storage ?? [];
    const tool = (id: string, name: IconName | null, label: string, onclick: () => void, disabled = false, on = false, text?: string) =>
      h(`button.big-btn.ghost.icon-btn${on ? '.on' : ''}`, { id, title: label, 'aria-label': label, disabled, onclick }, name ? icon(name, 20) : text ?? '');
    const groups: [DecorGroup, IconName, string, DecorCat][] = [
      ['items', 'decor', t('dec.group.items'), this.lastItemCat && this.itemCats(s).includes(this.lastItemCat) ? this.lastItemCat : this.itemCats(s)[0] ?? 'plant'],
      ['zones', 'grid', t('dec.group.zones'), atLeast(s.office.size as OfficeSize | undefined, 'studio') ? 'rooms' : 'kits'],
      ['style', 'home', t('dec.group.style'), 'style'],
      ['pets', 'bone', t('dec.group.pets'), 'pets'],
    ];
    if (stored.length) groups.push(['stored', 'box', t('dec.group.stored'), 'stored']);
    const groupTab = ([id, ic, label, cat]: [DecorGroup, IconName, string, DecorCat]) =>
      h(`button.sec-tab${g === id ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(g === id), dataset: { group: id, ...(id === 'style' || id === 'pets' || id === 'stored' ? { cat } : {}) },
        onclick: () => { if (g === id) return; this.selected = null; this.mountPick = null; this.deskEdit = null; this.category = cat; this.collapsed = false; this.render(); } },
        icon(ic, 18), h('span', null, label), id === 'stored' ? h('span.n', null, String(stored.length)) : null);
    // Categories inside the tab: a tap scrolls the catalogue to them.
    const chipIds: [DecorCat, string][] = this.mountPick || this.deskEdit ? [] : g === 'items' ? this.itemCats(s).map((c) => [c, t(`cat.${c}`)]) : g === 'zones' ? (atLeast(s.office.size as OfficeSize | undefined, 'studio') ? [['rooms', t('room.tab')], ['kits', t('kit.tab')], ['layout', t('layout.tab')]] : [['kits', t('kit.tab')], ['layout', t('layout.tab')], ['rooms', t('room.tab')]]) : [];
    const chips = chipIds.length ? h('div.decor-tabs', { role: 'tablist' }, ...chipIds.map(([c, label]) => h('button', { class: this.category === c ? 'on' : '', dataset: { cat: c },
      onclick: () => {
        this.category = c;
        if (g === 'items') this.lastItemCat = c as ItemCategory;
        this.collapsed = false;
        const body = this.el?.querySelector<HTMLElement>('.decor-scroll');
        const sec = body?.querySelector<HTMLElement>(`#dsec-${c}`);
        if (body && sec) body.scrollTo({ top: Math.max(0, sec.offsetTop - 8), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        else this.render();
      } }, label))) : null;
    if (chips) chips.addEventListener('wheel', (ev) => { if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) { chips.scrollLeft += ev.deltaY; ev.preventDefault(); } }, { passive: false });
    const head = h('div.sec-head.decor-top', null,
      h('div.sec-title', null,
        h('span.sec-ic', { 'aria-hidden': 'true' }, icon('decor', 20)), h('span.sec-name', null, t('decor.button')),
        h(`span.sec-money.decor-money${s.company.money < 0 ? '.neg' : ''}`, { title: fx.upkeep > 0 ? t('decor.upkeep_total', { upkeep: fx.upkeep }) : '' }, icon('coin', 16), fmtMoney(s.company.money)),
        h('div.decor-tools', null,
          tool('decor-undo', 'undo', `${t('decor.undo')} (Ctrl+Z)`, () => this.undo(), !canUndo(s)),
          tool('decor-redo', 'redo', `${t('decor.redo')} (Ctrl+Y)`, () => this.redo(), !canRedo(s)),
          tool('decor-grid', 'grid', t('decor.grid'), () => { this.gridOn = !this.gridOn; this.scene.setGridVisible(this.gridOn); this.render(); }, false, this.gridOn),
          this.moveButton(s),
          tool('decor-collapse', null, t(this.collapsed ? 'decor.expand_dock' : 'decor.collapse_dock'), () => { this.collapsed = !this.collapsed; this.render(); }, false, false, this.collapsed ? '▾' : '▴'),
          h('button.close', { id: 'decor-done', title: t('decor.done'), 'aria-label': t('decor.done'), onclick: () => this.close() }, '×'))),
      this.collapsed ? null : h('div.sec-tabs.decor-groups', { role: 'tablist' }, ...groups.map(groupTab)),
      this.collapsed ? null : chips);
    const placing = !!this.placement || !!this.pickDeskFor;
    const card = h(`div.card.sheet.decor-panel.decor-sheet.decor-dock.decor-cat-panel${this.collapsed ? '.collapsed' : ''}${placing ? '.away' : ''}`, { dataset: { sec: 'decor' }, 'aria-label': t('decor.title') },
      head);
    if (this.collapsed) return card;
    queueMicrotask(() => { if (chips) showChosenTab(chips); });
    card.append(h('div.sheet-body.decor-scroll', { dataset: { view: this.viewKey() } }, ...this.bodyContent(s)));
    return card;
  }

  private bodyContent(s: GameState): (HTMLElement | null)[] {
    const sel = this.selected ? s.office.items.find((i) => i.uid === this.selected) : undefined;
    if (this.selected && !sel) { this.selected = null; this.deskEdit = null; }
    if (sel && this.deskEdit?.uid === sel.uid && getItemDef(sel.defId).category === 'desk') return [this.deskSheet(s, sel)];
    if (sel && this.mountPick) return [this.selectedBlock(s, sel), this.mountSection(s, sel)];
    const top = sel ? this.selectedBlock(s, sel) : null;
    switch (this.group()) {
      case 'zones': {
        // D-222: rooms first once there are any to build; in the first room, their note goes last.
        const open = atLeast(s.office.size as OfficeSize | undefined, 'studio');
        const rooms = this.section('rooms', 'home', t('room.tab'), open ? h('div.hint.sec-intro', null, t('room.intro')) : null, this.roomSheet(s));
        const rest = [this.section('kits', 'grid', t('kit.tab'), h('div.hint.sec-intro', null, t('dec.kits_intro')), this.kitSheet(s)), this.section('layout', 'home', t('layout.tab'), this.layoutSheet(s))];
        return open ? [top, rooms, ...rest] : [top, ...rest, rooms];
      }
      case 'style': return [top, h('div.grp', null, this.identity(s), h(`div.hint.cozy${officeEffects(s.office).cozy ? '.on' : ''}`, null, t(officeEffects(s.office).cozy ? 'decor.cozy_on' : 'decor.cozy_off'))), this.styleSheet(s)];
      case 'pets': return [top, this.petsSheet(s)];
      case 'stored': return [top, this.storedSheet(s)];
      default: {
        const cats = this.itemCats(s);
        const intro = !sel && !finePointer() ? h('div.hint.sec-intro.decor-intro', null, t('dec.foot_hint')) : null;
        const selCat = sel ? getItemDef(sel.defId).category : null;
        // The tapped piece's kind first: its alternatives right under it.
        const order = selCat && cats.includes(selCat) ? [selCat, ...cats.filter((c) => c !== selCat)] : cats;
        return [top ?? intro, ...order.map((c) => this.section(c, CAT_ICON[c] ?? 'decor', t(`cat.${c}`), this.grid(s, c, sel)))];
      }
    }
  }

  /** One titled part of the catalogue (what a category chip scrolls to). */
  private section(id: string, ic: IconName, title: string, ...content: (HTMLElement | null)[]): HTMLElement {
    const s = this.host.state();
    const n = ITEMS.some((d) => d.category === id) ? s.office.items.filter((i) => getItemDef(i.defId).category === id).length + (id === 'computer' || id === 'chair' ? 0 : 0) : 0;
    return h('section.decor-sec', { id: `dsec-${id}`, dataset: { secCat: id } },
      h('div.decor-sec-h', null, icon(ic, 18), h('b', null, title), n ? h('span.chip.small', { title: t('dec.placed_n', { n }) }, t('dec.placed_n', { n })) : null),
      ...content);
  }

  /** A category's pieces as cards (computers and chairs: the models a desk can take). */
  private grid(s: GameState, c: ItemCategory, sel?: PlacedItem): HTMLElement {
    if (c === 'computer' || c === 'chair') {
      const list = c === 'computer' ? COMPUTERS : ITEMS.filter((d) => d.category === 'chair');
      const desk = sel && getItemDef(sel.defId).category === 'desk' ? sel : undefined;
      const slot = c === 'computer' ? 'computer' : 'chair';
      const at = desk ? { deskUid: desk.uid, cur: desk.mounts?.[slot], refund: desk.mounts?.[slot] ? Math.round(getItemDef(desk.mounts[slot]!).price * SELL_REFUND) : 0, curBoost: computerBoost(slot === 'computer' ? desk.mounts?.computer : undefined) } : undefined;
      return h('div.decor-items.dc-grid', null, ...list.map((d) => this.mountCard(s, d, at)));
    }
    const list = ITEMS.filter((d) => d.category === c).sort((a, b) => Number(isUnlocked(s, b.id)) - Number(isUnlocked(s, a.id)));
    return h('div.decor-items.dc-grid', null, ...list.map((d) => this.itemCard(s, d, sel)));
  }

  /** D-141: the move, always at hand while there is a bigger building (its dialog says what it takes). */
  private moveButton(s: GameState): HTMLElement | null {
    if (!NEXT_SIZE[s.office.size ?? 'room']) return null;
    const ready = !!moveStatus(s)?.ok;
    const label = ready ? `${t('move.decor_button')} · ${t('move.decor_ready')}` : t('move.decor_button');
    return h(`button.big-btn.ghost.icon-btn.move-btn${ready ? '.ready' : ''}`, { id: 'decor-expand', title: ready ? t('move.decor_ready') : t('expand.button'), 'aria-label': label, onclick: () => { this.close(); this.host.expand(); } },
      icon('home', 20), ready ? h('i.dot', { 'aria-hidden': 'true' }) : null);
  }

  /** Tells the scene how much of the screen the panel (or the placing bar) covers, so the room stays in view. */
  private frameRoom(): void {
    const el = this.el;
    if (!el) return;
    // A piece carried with the finger: the room stays still under it (the camera moves only when it is put down).
    if (this.placement?.dragged) return;
    const measure = () => {
      if (!this.el || this.placement?.dragged) return;
      const W = window.innerWidth, H = window.innerHeight;
      const panel = el.querySelector<HTMLElement>('.decor-panel');
      const bar = el.querySelector<HTMLElement>('.decor-place')?.getBoundingClientRect();
      const below = bar ? Math.max(0, H - bar.top + 6) : 0;
      if (!panel || panel.classList.contains('away')) { this.scene.setViewInset(0, below, 0, 0); return; }
      const r = panel.getBoundingClientRect();
      if (panel.classList.contains('collapsed')) this.scene.setViewInset(r.width < W * 0.75 ? 0 : 0, below, r.width < W * 0.75 ? 0 : 0, 0);
      else if (r.width < W * 0.75) this.scene.setViewInset(0, below, r.right + 4, 0);
      else this.scene.setViewInset(Math.min(64, r.top / 3), Math.max(below, H - r.top + 4), 0, 0);
    };
    measure();
    requestAnimationFrame(measure);
  }

  /** A small picture of the piece, made from its own voxel model. */
  private thumb(defId: string | null, size = 64): HTMLElement {
    const img = h('img.dc-img', { width: size, height: size, alt: '', draggable: 'false' }) as HTMLImageElement;
    if (defId) fillThumb(img, defId);
    return img;
  }

  private placementBar(): HTMLElement {
    const p = this.placement!;
    const err = this.placementError();
    const s = this.host.state();
    let name: string, pic: HTMLElement, price: number, hint: string, turns: boolean;
    if (p.mode === 'kit') {
      const parts = kitPlacements(s.office, p.kit!, 0, 0, 0);
      name = kitName(p.kit!);
      pic = h('div.dc-kitpics', null, ...parts.slice(0, 3).map((q) => this.thumb(q.defId, 40)));
      price = kitCost(s.office, p.kit!, p.x, p.z, p.rot);
      hint = t(finePointer() ? 'decor.kit_hint_mouse' : 'decor.kit_hint_touch', { kit: name });
      turns = true;
    } else {
      const def = getItemDef(p.defId);
      name = t(`item.${def.id}.name`);
      pic = this.thumb(def.id, 48);
      price = p.mode === 'buy' ? (tutorialGift(s, def) ? 0 : def.price + (def.category === 'desk' ? getItemDef('pc_basic').price + getItemDef('chair_basic').price : 0)) : p.mode === 'duplicate' ? this.duplicateCost(p.src!) : 0;
      hint = t(def.layer === 'top' ? (finePointer() ? 'decor.place_top_hint_mouse' : 'decor.place_top_hint_touch') : def.layer === 'wall' ? (finePointer() ? 'decor.place_wall_hint_mouse' : 'decor.place_wall_hint_touch') : finePointer() ? 'decor.place_hint_mouse' : 'decor.place_hint_touch');
      turns = def.rotatable;
    }
    const what = p.mode === 'move' ? t('dec.moving') : p.mode === 'stored' ? t('decor.stored_free') : price ? fmtMoney(price) : t('decor.gift');
    return h('div.decor-dock.decor-place', { role: 'group', 'aria-label': name },
      h('div.place-card', null, pic,
        h('div.place-info', null, h('b', null, name), h('small', null, what), h(`div.decor-hint${err ? '.bad' : ''}`, { 'aria-live': 'polite' }, err ? t(`error.place_${err}`) : hint))),
      h('div.row.place-btns', null,
        turns ? h('button.big-btn.ghost', { id: 'decor-rotate', title: `${t('decor.rotate')} (R)`, onclick: () => this.rotatePlacement() }, icon('rotate'), h('span', null, t('decor.rotate'))) : null,
        h('button.big-btn.ghost', { id: 'decor-cancel', title: `${t('decor.cancel')} (Esc)`, onclick: () => this.cancelPlacement() }, t('decor.cancel')),
        h('button.big-btn.mint', { id: 'decor-confirm', disabled: !!err, onclick: () => this.confirmPlacement() }, price && p.mode !== 'move' ? `${t('decor.confirm')} · ${fmtMoney(price)}` : t('decor.confirm'))));
  }

  /**
   * M1: where to install a computer or chair. The desks are listed by who sits
   * there and what they have (a desk that already has this model can't take it
   * again); tapping a desk in the office works too.
   */
  private pickDeskBar(s: GameState): HTMLElement {
    const def = getItemDef(this.pickDeskFor!);
    const slot = def.category === 'computer' ? 'computer' : 'chair';
    const desks = s.office.items.filter((i) => getItemDef(i.defId).category === 'desk');
    return h('div.decor-dock.decor-place', null,
      h('div.place-card', null, this.thumb(def.id, 48), h('div.place-info', null, h('b', null, t(`item.${def.id}.name`)), h('div.decor-hint', null, t('decor.pick_desk_for', { item: def.id })))),
      h('div.desk-pick', { id: 'desk-pick' }, ...desks.map((d) => {
        const owner = ownerOf(s, d);
        const cur = d.mounts?.[slot];
        const refund = cur ? Math.round(getItemDef(cur).price * SELL_REFUND) : 0;
        const net = def.price - refund;
        return h('button.big-btn.ghost.desk-choice', { dataset: { desk: d.uid }, disabled: cur === def.id || s.company.money < net, onclick: () => this.mount(def.id, d.uid) },
          h('b', null, owner ? nameOf(s, owner) : t('desk.free')),
          h('small', null, cur ? `${t(`item.${cur}.name`)}${slot === 'computer' ? ` ${stars(starsOf(cur))}` : ''}` : '—'),
          h('small', null, cur === def.id ? t('pc.here') : fmtMoney(net)));
      })),
      h('div.row.place-btns', null, h('button.big-btn.ghost', { id: 'desk-pick-cancel', onclick: () => { this.pickDeskFor = null; this.render(); } }, t('decor.cancel'))));
  }

  /** M1: one desk's computer (or chair) — what it has, and every model to choose from. */
  private mountSection(s: GameState, desk: PlacedItem): HTMLElement {
    const m = this.mountPick!;
    const owner = ownerOf(s, desk);
    const cur = desk.mounts?.[m.slot];
    const refund = cur ? Math.round(getItemDef(cur).price * SELL_REFUND) : 0;
    const list = m.slot === 'computer' ? COMPUTERS : ITEMS.filter((d) => d.category === 'chair');
    const curBoost = computerBoost(m.slot === 'computer' ? cur : undefined);
    return h('section.decor-sec.decor-mounts', { id: 'mount-sheet' },
      h('div.decor-sec-h', null,
        h('button.big-btn.ghost.small.win-back', { id: 'mount-back', 'aria-label': t('menu.back'), onclick: () => { this.mountPick = null; this.render(); } }, `‹ ${t('menu.back')}`),
        h('b', null, owner ? t(m.slot === 'computer' ? 'pc.title_for' : 'chair.title_for', { name: nameOf(s, owner) }) : t(m.slot === 'computer' ? 'pc.title_free' : 'chair.title_free'))),
      cur ? h('div.hint', { id: 'mount-current' }, h('b', null, `${t('pc.now')}: `), t(`item.${cur}.name`), m.slot === 'computer' ? ` ${stars(starsOf(cur))}` : '', refund ? ` · ${t('pc.trade_in', { refund })}` : '') : null,
      h('div.decor-items.dc-grid', null, ...list.map((d) => this.mountCard(s, d, { deskUid: desk.uid, cur, refund, curBoost }))));
  }

  /** A computer or chair: its picture, stars, what it changes, price, and what it still takes to buy it. */
  private mountCard(s: GameState, d: ItemDef, at?: { deskUid: string; cur?: string; refund: number; curBoost: { tech: number; design: number } }): HTMLElement {
    const isPc = d.category === 'computer';
    const lock = isPc ? computerLock(s, d.id) : null;
    const here = !!at && at.cur === d.id;
    const cost = at ? d.price - at.refund : d.price;
    const boost = computerBoost(isPc ? d.id : undefined);
    const delta = (n: number, base: number) => { const x = n - base; return x > 0 ? `+${x}` : String(x); };
    const n = isPc ? s.office.items.filter((i) => i.mounts?.computer === d.id).length : s.office.items.filter((i) => i.mounts?.chair === d.id).length;
    const chips: (HTMLElement | null)[] = isPc
      ? [h(`span.chip.small${boost.tech > 0 ? '.good' : boost.tech < 0 ? '.bad' : ''}`, null, t('pc.tech', { n: boost.tech > 0 ? `+${boost.tech}` : String(boost.tech) })),
        h(`span.chip.small${boost.design > 0 ? '.good' : boost.design < 0 ? '.bad' : ''}`, null, t('pc.design', { n: boost.design > 0 ? `+${boost.design}` : String(boost.design) }))]
      : effectChips(d).slice(0, 2).map((c) => h('span.chip.small.good', null, c));
    if (at && isPc && !here && !lock) chips.push(h('span.chip.small', { title: t('pc.vs_now') }, t('pc.vs', { tech: delta(boost.tech, at.curBoost.tech), design: delta(boost.design, at.curBoost.design) })));
    const poor = !lock && !here && s.company.money < cost;
    const label = lock ? t('pc.locked') : here ? t('pc.here') : at ? t('pc.install_here') : t('decor.install');
    return h(`div.decor-item.dc.pc-card${lock ? '.unearned.locked' : ''}${here ? '.on' : ''}${poor ? '.poor' : ''}${n && !at ? '.owned' : ''}`, { dataset: { item: d.id, stars: String(d.stars ?? 1) }, title: lock ? tr(lock) : t(`item.${d.id}.desc`) },
      h('div.dc-thumb', null, this.thumb(d.id), lock ? h('span.dc-badge.lock', null, icon('key', 14)) : here ? h('span.dc-badge.on', null, '✓') : n && !at ? h('span.dc-badge', null, `×${n}`) : null),
      h('div.t', null, t(`item.${d.id}.name`)),
      isPc ? h('div.stars', { 'aria-label': t('pc.stars', { n: d.stars ?? 1 }), title: t('pc.stars', { n: d.stars ?? 1 }) }, stars(d.stars ?? 1)) : null,
      lock ? h('div.dc-req', null, h('span.req', null, tr(lock)), h('div.row.reqs', null, ...reqProgress(s, d.req).map((r) => h(`span.chip.small${r.ok ? '.good' : ''}`, null, r.ok ? '✓ ' : '', t(`pc.reqchip.${r.kind}`, { need: r.kind === 'stage' ? t(`office.${r.need}`) : r.need, have: r.kind === 'stage' ? t(`office.${r.have}`) : r.have })))))
        : h('div.dc-fx', null, ...chips, !at && n ? h('span.chip.small', null, t('pc.on_desks', { n })) : null),
      h('div.dc-foot', null,
        h(`span.price${poor ? '.short' : ''}`, null, at && at.refund && !here ? t('pc.net_price', { cost: fmtMoney(Math.max(0, cost)), price: fmtMoney(d.price) }) : fmtMoney(d.price), d.upkeep ? h('span.upkeep', null, ` ${t('decor.upkeep', { upkeep: d.upkeep })}`) : null),
        h('button.big-btn.mint.small', { dataset: at ? { installHere: d.id } : { buy: d.id }, disabled: !!lock || here || s.company.money < cost, onclick: () => (at ? this.mount(d.id, at.deskUid) : this.buy(d)) }, label)));
  }

  /** The piece tapped in the office: what it is, and what can be done with it (its alternatives follow below). */
  private selectedBlock(s: GameState, it: PlacedItem): HTMLElement {
    const def = getItemDef(it.defId);
    let refund = it.gift ? 0 : Math.round(def.price * SELL_REFUND);
    for (const m of [it.mounts?.computer, it.mounts?.chair]) if (m) refund += Math.round(getItemDef(m).price * SELL_REFUND);
    const owner = def.category === 'desk' ? ownerOf(s, it) : undefined;
    const dup = this.duplicateCost(it.uid);
    const act = (id: string, ic: IconName | null, label: string, onclick: () => void, opts: { disabled?: boolean; title?: string; cls?: string } = {}) =>
      h(`button.big-btn.${opts.cls ?? 'ghost'}.sel-act`, { id, title: opts.title ?? label, disabled: !!opts.disabled, onclick }, ic ? icon(ic, 18) : null, h('span', null, label));
    const swaps = def.category !== 'desk' && ITEMS.some((o) => o.category === def.category && o.id !== def.id && o.layer === def.layer);
    return h('div.grp.decor-sel', { id: 'decor-sel' },
      h('div.sel-head', null,
        h('div.dc-thumb.big', null, this.thumb(def.id, 72)),
        h('div.sel-title', null,
          h('small', null, t('dec.selected')),
          h('b', null, t(`item.${def.id}.name`)),
          def.category === 'desk' ? h(`span.chip${owner ? '.good' : ''}`, { id: 'desk-owner' }, owner ? t('desk.owner', { name: nameOf(s, owner) }) : t('desk.free')) : null),
        h('button.big-btn.ghost.icon-btn', { id: 'decor-close', 'aria-label': t('common.close'), title: `${t('common.close')} (Esc)`, onclick: () => { this.selected = null; this.render(); } }, '×')),
      def.category === 'desk' ? this.deskGear(s, it) : null,
      h('div.row.chips', null,
        ...(def.category === 'desk' ? [] : effectChips(def).map((c) => h('span.chip.small.good', null, c))),
        def.surface ? h('span.chip.small', { id: 'decor-top-count' }, t('decor.top_count', { n: topsOn(s.office, it.uid).length })) : null),
      h('div.sel-actions', null,
        act('decor-move', 'move', t('decor.move'), () => this.startPlacement({ mode: 'move', defId: def.id, uid: it.uid, x: it.x, z: it.z, rot: it.rot, ...(it.on ? { on: { ...it.on } } : {}) }), { title: `${t('decor.move')} (M)` }),
        def.rotatable ? act('decor-rotate-item', 'rotate', t('decor.rotate'), () => this.rotateInPlace(it), { title: `${t('decor.rotate')} (R)` }) : null,
        act('decor-duplicate', 'copy', t('decor.duplicate'), () => this.startPlacement({ mode: 'duplicate', defId: def.id, src: it.uid, x: it.x, z: it.z, rot: it.rot, ...(it.on ? { on: { ...it.on } } : {}) }), { disabled: s.company.money < dup, title: `${t('decor.duplicate')} · ${fmtMoney(dup)} (D)` }),
        def.category !== 'desk' ? act('decor-store', 'box', t('decor.store'), () => this.store(it)) : null,
        def.surface ? act('decor-add-top', 'decor', t('decor.add_top'), () => { this.selected = null; this.category = 'table'; this.jump = '#dsec-table'; this.render(); }) : null,
        def.category === 'desk' ? act('decor-desk', 'heart', t('desk.edit'), () => { this.deskEdit = { uid: it.uid, items: [...(it.personal?.items ?? [])], mat: it.personal?.mat ?? 0 }; this.render(); }) : null,
        act('decor-sell', 'coin', t('decor.sell', { refund }), () => this.sell(it), { cls: 'coral' })),
      swaps || def.category === 'desk' ? h('div.hint.swap-hint', null, icon('rotate', 14), ' ', t('dec.swap_hint', { kind: t(`cat.${def.category}`) })) : null,
      this.stacked ? h('div.hint.behind-hint', { id: 'decor-behind-hint' }, t(finePointer() ? 'decor.behind_hint_mouse' : 'decor.behind_hint_touch')) : null,
      finePointer() ? null : h('div.hint.drag-hint', null, t('decor.drag_hint')));
  }

  /** M1: a desk's computer and chair, each with a button to change it (from the desk itself). */
  private deskGear(s: GameState, it: PlacedItem): HTMLElement {
    const pc = it.mounts?.computer, chair = it.mounts?.chair;
    const b = computerBoost(pc);
    const canPc = unlocked(s, 'equipment');
    return h('div.desk-gear', { id: 'desk-gear' },
      h('div.gear-row', { id: 'desk-pc' },
        pc ? this.thumb(pc, 36) : icon('code', 18),
        h('div.gear-info', null,
          h('b', null, pc ? t(`item.${pc}.name`) : t('pc.none')), pc ? h('span.stars', null, ` ${stars(starsOf(pc))}`) : null,
          h('small', null, pc ? `${t('pc.tech', { n: b.tech > 0 ? `+${b.tech}` : String(b.tech) })} · ${t('pc.design', { n: b.design > 0 ? `+${b.design}` : String(b.design) })}` : '')),
        h('button.big-btn.mint.small', { id: 'desk-change-pc', disabled: !canPc, title: canPc ? '' : t('pc.later'), onclick: () => { this.mountPick = { deskUid: it.uid, slot: 'computer' }; this.jump = '#mount-sheet'; this.render(); } }, t('pc.change'))),
      h('div.gear-row', { id: 'desk-chair' },
        chair ? this.thumb(chair, 36) : icon('sweat', 18),
        h('div.gear-info', null, h('b', null, chair ? t(`item.${chair}.name`) : '—')),
        h('button.big-btn.ghost.small', { id: 'desk-change-chair', disabled: !canPc, onclick: () => { this.mountPick = { deskUid: it.uid, slot: 'chair' }; this.jump = '#mount-sheet'; this.render(); } }, t('chair.change'))));
  }

  /** A desk of one's own (D-133): who sits here, and what they keep on it. */
  private deskSheet(s: GameState, it: PlacedItem): HTMLElement {
    const d = this.deskEdit!;
    const owner = ownerOf(s, it);
    const ownerE = owner ? s.empirians.find((e) => e.id === owner) : undefined;
    const fav = ownerE ? FAVOURITE[ownerE.trait ?? 'none'] : undefined;
    const had = it.personal?.items ?? [];
    const oldMat = it.personal?.mat ?? 0;
    const cost = d.items.filter((id) => !had.includes(id)).reduce((a, id) => a + deskDecorDef(id)!.price, 0) + (d.mat !== oldMat && d.mat !== 0 ? DESK_MAT_PRICE : 0);
    const changed = d.mat !== oldMat || d.items.join() !== had.join();
    const toggle = (id: string) => {
      const i = d.items.indexOf(id);
      if (i >= 0) d.items.splice(i, 1);
      else { if (d.items.length >= DESK_DECOR_MAX) d.items.shift(); d.items.push(id); }
      this.render();
    };
    return h('div.decor-desk', null,
      h('div.decor-sec-h', null,
        h('button.big-btn.ghost.small.win-back', { id: 'desk-back', 'aria-label': t('menu.back'), onclick: () => { this.deskEdit = null; this.render(); } }, `‹ ${t('menu.back')}`),
        h('b', null, owner ? t('desk.owner', { name: nameOf(s, owner) }) : t('desk.free'))),
      h('div.grp', null, h('div.label', null, t('desk.assign')),
        h('div.desk-people', { id: 'desk-people' }, ...s.empirians.map((e) => h(`button.chip${e.id === owner ? '.on' : ''}`, { dataset: { assign: e.id }, onclick: () => this.assign(e.id, it.uid) }, nameOf(s, e.id))))),
      h('div.grp', null, h('div.label', null, t('desk.objects', { max: DESK_DECOR_MAX })),
        h('div.desk-objects', { id: 'desk-objects' }, ...DESK_DECOR.map((o) => h(`button.chip${d.items.includes(o.id) ? '.on' : ''}`, { dataset: { deskobj: o.id }, title: o.id === fav ? t('desk.favourite') : '', onclick: () => toggle(o.id) },
          t(`desk.item.${o.id}`), o.id === fav ? ' ♥' : '', had.includes(o.id) ? '' : h('small', null, ` ${fmtMoney(o.price)}`)))),
        h('div.desk-mats', { id: 'desk-mats' }, ...Array.from({ length: DESK_MATS }, (_, i) => h(`button.finish${d.mat === i ? '.on' : ''}`, { dataset: { mat: String(i) }, title: t(`desk.mat.${i}`), 'aria-label': t(`desk.mat.${i}`), onclick: () => { d.mat = i; this.render(); } },
          h('i', { style: { background: i ? hexToCss(PALETTE_HEX[DESK_MAT_COLORS[i]!] ?? 0) : 'transparent' } }))))),
      h('div.hint', null, t('desk.hint')),
      h('div.row.end', null, h('button.big-btn.mint', { id: 'desk-apply', disabled: !changed || s.company.money < cost, onclick: () => this.personalize(it.uid) }, cost ? t('desk.apply_cost', { cost }) : t('desk.apply'))));
  }

  /** 0.43.0 (D-153): adopt Nico, Lucky, Bigotes and Garfield (one of each); their toys, beds and bowls. */
  private petsSheet(s: GameState): HTMLElement {
    const here = new Set((s.office.pets ?? []).map((p) => p.id));
    return h('div', { id: 'decor-pets' },
      h('section.decor-sec', { id: 'dsec-pets', dataset: { secCat: 'pets' } },
        h('div.decor-sec-h', null, icon('heart', 18), h('b', null, t('cat.pets'))),
        h('div.hint.sec-intro', null, t('pet.shop.hint')),
        h('div.decor-items.dc-grid.pet-grid', null, ...PETS.map((p) => {
          const has = here.has(p.id), poor = !has && s.company.money < p.price;
          return h(`div.decor-item.dc.pet-card${has ? '.on' : ''}${poor ? '.poor' : ''}`, { dataset: { pet: p.id } },
            h('div.dc-thumb.pet', null, icon(p.id === 'bigotes' || p.id === 'garfield' ? 'ball' : 'bone', 40), has ? h('span.dc-badge.on', null, '✓') : null),
            h('div.t', null, p.name, ' ', h('span.chip.small', null, t(`pet.${p.id}.breed`))),
            h('div.d', null, t(`pet.${p.id}.desc`)),
            h('div.dc-fx', null, h('span.chip.small.trait', null, t(`pet.${p.id}.temper`)), h('span.chip.small.good', null, t('fx.ambiance_up'))),
            h('div.dc-foot', null,
              h(`span.price${poor ? '.short' : ''}`, null, fmtMoney(p.price), h('span.upkeep', null, ` ${t('pet.shop.upkeep', { money: p.upkeep })}`)),
              h('button.big-btn.mint.small', { disabled: has || s.company.money < p.price, dataset: { adopt: p.id }, onclick: () => this.adopt(p.id) }, has ? t('pet.shop.here') : t('pet.shop.adopt', { money: p.price }))));
        }))),
      // 0.44.0 (D-155): toys, beds and bowls — placed like any piece, on free floor.
      h('section.decor-sec', { id: 'dsec-pet', dataset: { secCat: 'pet' } },
        h('div.decor-sec-h', null, icon('ball', 18), h('b', null, t('pet.shop.things'))),
        h('div.hint.sec-intro', null, t('pet.shop.things_hint')),
        h('div.decor-items.dc-grid', { id: 'decor-pet-things' }, ...ITEMS.filter((d) => d.category === 'pet').map((d) => this.itemCard(s, d, this.selectedItem(s))))));
  }

  private selectedItem(s: GameState): PlacedItem | undefined {
    return this.selected ? s.office.items.find((i) => i.uid === this.selected) : undefined;
  }

  private adopt(id: string): void {
    const res = this.host.dispatch({ type: 'adopt_pet', pet: id });
    if (!res.ok) { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); return; }
    this.host.sfx?.('buy');
    this.host.toast(t('pet.toast.adopted', { name: PETS.find((p) => p.id === id)!.name }), 'heart');
    this.host.refreshHud();
    this.render();
  }

  /** Prerelease 1 (D-132): furniture kept from a move or put away, placed again for free. */
  private storedSheet(s: GameState): HTMLElement {
    const counts = new Map<string, number>();
    for (const x of s.office.storage ?? []) counts.set(x.defId, (counts.get(x.defId) ?? 0) + 1);
    return h('section.decor-sec', { id: 'dsec-stored', dataset: { secCat: 'stored' } },
      h('div.decor-sec-h', null, icon('box', 18), h('b', null, t('dec.group.stored'))),
      h('div.hint.sec-intro', null, t('dec.stored_intro')),
      h('div.decor-items.dc-grid', { id: 'decor-stored' }, ...[...counts].map(([id, n]) => {
        const d = getItemDef(id);
        return h('div.decor-item.dc.free', { dataset: { item: id }, title: t(`item.${id}.desc`) },
          h('div.dc-thumb', null, this.thumb(id), n > 1 ? h('span.dc-badge', null, `×${n}`) : null),
          h('div.t', null, t(`item.${id}.name`)),
          h('div.dc-fx', null, ...effectChips(d).slice(0, 2).map((c) => h('span.chip.small.good', null, c))),
          h('div.dc-foot', null,
            h('span.price.free', null, t('decor.stored_free')),
            h('button.big-btn.mint.small', { dataset: { place: id }, onclick: () => this.startPlacement({ mode: 'stored', defId: id, x: 0, z: 0, rot: 0 }) }, t('decor.stored_place'))));
      })));
  }

  /**
   * B3 (D-206): ready-made zones — what comes in it (pictures), what it does (no numbers), the
   * total price (pieces in the storeroom free) and one button to place it.
   */
  /**
   * D-222: rooms — pick a kind, a size and the walls, then place it like a zone. Below, the
   * office's rooms with what each has and lacks, and a button to take one down.
   */
  private roomSheet(s: GameState): HTMLElement {
    const open = atLeast(s.office.size as OfficeSize | undefined, 'studio');
    if (!open) return h('div.hint.room-lock', { id: 'decor-rooms' }, icon('key', 16), ' ', t('room.lock'));
    const r = this.room;
    const id = roomKitId(r);
    const box = roomBox(r);
    const cost = kitCost(s.office, id, 1, 1, 0);
    const chip = (on: boolean, label: string, data: Record<string, string>, onclick: () => void) => h(`button.chip-btn${on ? '.on' : ''}`, { dataset: data, 'aria-pressed': String(on), onclick }, label);
    const kinds = h('div.decor-items.dc-grid.room-kinds', null, ...ROOM_DEFS.map((d) => h(`button.decor-item.dc.room-kind${d.id === r.kind ? '.on' : ''}`, {
      dataset: { roomKind: d.id }, 'aria-pressed': String(d.id === r.kind), style: `--room:${hexToCss(d.color)}`,
      onclick: () => { this.room = { kind: d.id, size: r.size, walls: r.walls === 'none' ? 'none' : d.walls }; this.render(); } },
      h('div.t', null, icon(d.icon as IconName, 18), ' ', t(`room.${d.id}.name`)),
      h('div.d', null, t(`room.${d.id}.desc`)))));
    const sizes = h('div.room-opts', null, h('span.lbl', null, t('room.size')), ...(['s', 'm', 'l'] as const).map((z) => { const b = roomBox({ ...r, size: z }); return chip(r.size === z, `${t(`room.size_${z}`)} · ${b.w}×${b.d}`, { roomSize: z }, () => { this.room = { ...r, size: z }; this.render(); }); }));
    const walls = h('div.room-opts', null, h('span.lbl', null, t('room.walls')), ...(['plain', 'glass', 'none'] as const).map((w) => chip(r.walls === w, t(`room.walls_${w}`), { roomWalls: w }, () => { this.room = { ...r, walls: w }; this.render(); })));
    const poor = s.company.money < cost;
    const place = h('div.dc-foot.room-place', null,
      h(`span.price${poor ? '.short' : ''}${cost ? '' : '.free'}`, { title: t('room.price_hint') }, cost ? `≈ ${fmtMoney(cost)}` : t('decor.stored_free')),
      h('span.hint', null, t('room.box', { w: box.w, d: box.d })),
      h('button.big-btn.mint.small', { id: 'decor-place-room', disabled: poor, dataset: { placeKit: id }, onclick: () => this.startPlacement({ mode: 'kit', kit: id, defId: '', x: 0, z: 0, rot: 0 }) }, t('room.place')));
    const rooms = s.office.rooms ?? [];
    const list = rooms.length ? h('div.room-list', { id: 'decor-room-list' }, ...rooms.map((room) => {
      const st = roomStatus(s.office, room);
      const missing = st.needs.filter((n) => !n.ok).map((n) => t(`room.need.${room.kind}.${st.needs.indexOf(n)}`));
      const def = roomDef(room.kind)!;
      return h('div.room-row', { dataset: { roomId: room.id }, style: `--room:${hexToCss(def.color)}` },
        icon(def.icon as IconName, 18),
        h('b', null, t(`room.${room.kind}.name`)),
        h(`span.chip.small${st.ready ? '.good' : '.trait'}`, null, st.ready ? t('room.ready') : t('room.missing', { what: listNames(missing) })),
        h('button.big-btn.ghost.small', { dataset: { removeRoom: room.id }, title: t('room.remove_hint'), onclick: () => this.removeRoom(room.id) }, t('room.remove')));
    })) : h('div.hint', null, t('room.none'));
    return h('div.room-sheet', { id: 'decor-rooms' }, kinds, sizes, walls, place, h('div.decor-sec-h.small', null, h('b', null, t('room.yours', { n: rooms.length }))), list);
  }

  private removeRoom(id: string): void {
    const r = this.host.dispatch({ type: 'remove_room', id, walls: 'store' });
    if (!r.ok) { this.host.toast(t(`error.${r.error}`), 'alert'); return; }
    this.host.toast(t('room.removed'), 'box');
    this.render();
  }

  private kitSheet(s: GameState): HTMLElement {
    return h('div.decor-items.dc-grid.kit-grid', { id: 'decor-kits' }, ...ZONE_KITS.map((kit) => {
      const parts = kitPlacements(s.office, kit.id, 0, 0, 0);
      const cost = kitCost(s.office, kit.id);
      const lock = kitLock(s, kit.id);
      const fromStore = parts.filter((p) => p.stored).length;
      const chips = [...new Set(parts.flatMap((p) => effectChips(getItemDef(p.defId))))].slice(0, 3);
      const label = lock ? t(`kit.lock.${lock}`) : t('kit.place');
      const poor = !lock && s.company.money < cost;
      return h(`div.decor-item.dc.kit${lock ? '.unearned.locked' : ''}${poor ? '.poor' : ''}`, { dataset: { kit: kit.id } },
        h('div.dc-thumb.dc-kitpics', null, ...[...new Set(parts.map((p) => p.defId))].slice(0, 3).map((id) => this.thumb(id, 44)), lock ? h('span.dc-badge.lock', null, icon('key', 14)) : null),
        h('div.t', null, icon(kit.icon as IconName, 18), ' ', t(`kit.${kit.id}.name`)),
        h('div.d', null, listNames(parts.map((p) => t(`item.${p.defId}.name`).toLowerCase()))),
        h('div.dc-fx', null, ...chips.map((c) => h('span.chip.small.good', null, c)), fromStore ? h('span.chip.small.trait', null, t('kit.from_store', { n: fromStore })) : null),
        h('div.dc-foot', null,
          h(`span.price${poor ? '.short' : ''}${cost ? '' : '.free'}`, null, cost ? fmtMoney(cost) : t('decor.stored_free')),
          h('button.big-btn.mint.small', { disabled: !!lock || s.company.money < cost, dataset: { placeKit: kit.id }, onclick: () => this.startPlacement({ mode: 'kit', kit: kit.id, defId: '', x: 0, z: 0, rot: 0 }) }, label)));
    }));
  }

  /**
   * One piece in the catalogue, as a card with its picture. Its state is plain at a glance:
   * available (price), free (a gift), too dear, locked (the requirement; unearned ones as a silhouette),
   * in the office (×n). With a piece of the same kind selected, the card swaps it in place («Swap · price»).
   */
  private itemCard(s: GameState, d: ItemDef, sel?: PlacedItem): HTMLElement {
    const desk = founderDesk(s.office);
    const isInstalled = d.layer === 'mount' && new Set([desk?.mounts?.computer, desk?.mounts?.chair]).has(d.id);
    const earned = isUnlocked(s, d.id);
    const ach = achievementForItem(d.id);
    const techOk = !d.needsTech || techUnlock(s, d.needsTech) > 0;
    const stageOk = !d.minStage || atLeast(s.office.size as OfficeSize | undefined, d.minStage);
    const lockText = d.locked ? t('decor.locked') : !earned ? t('decor.earn_with', { goal: t(`ach.${ach!.id}.goal`) }) : !techOk ? t('decor.needs_tech') : !stageOk ? t(`decor.needs_stage.${d.minStage}`) : null;
    const gift = !lockText && tutorialGift(s, d); // B6 (D-209): the guide's first piece is free
    const affordable = gift || s.company.money >= d.price;
    const n = s.office.items.filter((i) => i.defId === d.id).length;
    // D-214: «Swap» — the selected piece of this same kind, replaced in place.
    const selDef = sel ? getItemDef(sel.defId) : undefined;
    const swapFrom = sel && selDef && selDef.category === d.category && selDef.layer === d.layer && d.layer !== 'mount' ? sel : undefined;
    const here = !!swapFrom && swapFrom.defId === d.id;
    let action: HTMLElement;
    let priceEl: HTMLElement;
    if (here) {
      action = h('span.dc-on', null, '✓ ', t('dec.placed'));
      priceEl = h('span.price', null, fmtMoney(d.price));
    } else if (swapFrom) {
      const refund = swapFrom.gift ? 0 : Math.round(selDef!.price * SELL_REFUND);
      const net = d.price - refund;
      const rot: Rot = d.rotatable ? swapFrom.rot : 0;
      const fits = d.layer === 'top' ? !!swapFrom.on && canPlaceTop(s.office, d.id, swapFrom.on, rot, swapFrom.uid) === null : canPlace(s.office, d.id, swapFrom.x, swapFrom.z, rot, swapFrom.uid) === null;
      priceEl = h(`span.price${!lockText && s.company.money < net ? '.short' : ''}`, { title: t('dec.swap_price', { price: fmtMoney(d.price), refund: fmtMoney(refund) }) }, net >= 0 ? `+${fmtMoney(net)}` : `−${fmtMoney(-net)}`);
      action = h('button.big-btn.mint.small', { dataset: { replace: d.id }, disabled: !!lockText || !fits || s.company.money < net, title: !fits ? t('dec.swap_no_room') : '', onclick: () => this.replaceItem(swapFrom.uid, d.id) }, t('dec.swap'));
    } else {
      const label = lockText ? (d.locked ? t('decor.locked') : !earned ? t('decor.not_earned') : !techOk ? t('decor.needs_tech') : t(`decor.needs_stage.${d.minStage}`)) : isInstalled ? t('decor.installed') : d.layer === 'mount' ? t('decor.install') : t('decor.buy');
      priceEl = lockText ? h('span.dc-req', null, icon('key', 14), ' ', lockText)
        : gift ? h('span.price.gift', { dataset: { gift: d.id } }, h('s', null, fmtMoney(d.price)), ` ${t('decor.gift')}`)
        : h(`span.price${affordable ? '' : '.short'}`, null, fmtMoney(d.price), d.upkeep ? h('span.upkeep', null, ` ${t('decor.upkeep', { upkeep: d.upkeep })}`) : null);
      action = h('button.big-btn.mint.small', { disabled: !!lockText || isInstalled || !affordable, dataset: { buy: d.id }, onclick: () => this.buy(d) }, label);
    }
    const cls = `${earned ? '' : '.unearned.secret'}${lockText ? '.locked' : ''}${gift ? '.gift' : ''}${here ? '.on' : ''}${!lockText && !here && !affordable && !swapFrom ? '.poor' : ''}${n && !here ? '.owned' : ''}`;
    return h(`div.decor-item.dc${cls}`, { dataset: { item: d.id }, title: earned ? t(`item.${d.id}.desc`) : t('decor.earn_with', { goal: t(`ach.${ach!.id}.goal`) }) },
      h('div.dc-thumb', null, this.thumb(d.id),
        lockText ? h('span.dc-badge.lock', null, icon('key', 14)) : here ? h('span.dc-badge.on', null, '✓') : n ? h('span.dc-badge', { title: t('dec.placed_n', { n }) }, `×${n}`) : gift ? h('span.dc-badge.gift', null, '★') : null),
      h('div.t', null, earned ? t(`item.${d.id}.name`) : t('decor.secret')),
      h('div.dc-fx', null, ...(earned ? effectChips(d) : []).slice(0, 2).map((c) => h('span.chip.small.good', null, c)), d.category === 'awards' && earned ? h('span.chip.small.trait', null, t('decor.award_chip')) : null,
        d.layer === 'top' ? h('span.chip.small.trait', null, t('decor.on_table_chip')) : d.surface ? h('span.chip.small.trait', null, t('decor.surface_chip')) : null,
        d.petUse ? h('span.chip.small.trait', { dataset: { for: d.petUse.for } }, t(d.petUse.kind === 'bed' ? `pet.for.bed_${d.petUse.for}_${d.petUse.maxSize ?? 1}` : `pet.for.${d.petUse.for}`)) : null),
      h('div.dc-foot', null, priceEl, action));
  }

  /** D-214: the selected piece swapped for another model, in its place (desks keep owner and gear). */
  private replaceItem(uid: string, defId: string): void {
    const res = this.host.dispatch({ type: 'replace_item', uid, defId });
    if (!res.ok) { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); return; }
    this.host.sfx?.('buy');
    this.host.toast(t('dec.swapped', { item: defId }), 'decor');
    const it = this.host.state().office.items.find((i) => i.uid === uid);
    if (it) this.showEffects([defId], it.x + 1, it.z + 1);
    this.render();
  }

  /** 0.22.0 (D-072): the office described back — its style (combinable) and the zones its furniture makes. */
  private identity(s: GameState): HTMLElement {
    const vibes = officeVibes(s.office).map((v) => t(`vibe.${v}`));
    const zones = officeZones(s.office).map((z) => t(`zone.${z.kind}`));
    const style = vibes.length === 2 ? t('decor.identity2', { a: vibes[0]!, b: vibes[1]! }) : vibes.length === 1 ? t('decor.identity1', { a: vibes[0]! }) : t('decor.identity0');
    return h('div.hint.office-identity', { id: 'office-identity', dataset: { vibes: officeVibes(s.office).join(','), zones: officeZones(s.office).map((z) => z.kind).join(',') } },
      h('b', null, style),
      zones.length ? h('span', null, ` · ${t('decor.zones', { list: zones.join(', ') })}`) : null,
    );
  }

  private renderZones(s: GameState): void {
    const layer = this.zoneLayer;
    if (!layer) return;
    clear(layer);
    // While placing something the labels would only get in the way.
    if (this.placement) return;
    for (const z of officeZones(s.office)) layer.append(h('div.zone-label', { dataset: { zone: z.kind, x: String(z.x), z: String(z.z) } }, t(`zone.${z.kind}`)));
    this.placeZoneLabels();
  }

  private placeZoneLabels(): void {
    if (!this.zoneLayer) return;
    for (const el of this.zoneLayer.children as HTMLCollectionOf<HTMLElement>) {
      const p = this.scene.cellScreenPos(Number(el.dataset.x) - 0.5, Number(el.dataset.z) - 0.5);
      el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
    }
  }

  /** Walls & floor (AW.C.3): pick a finish, see it in the office, pay only if you apply it. */
  private styleSheet(s: GameState): HTMLElement {
    const real = s.office.style ?? DEFAULT_STYLE;
    const draft = this.styleDraft ?? { ...real };
    const pick = (part: 'wall' | 'floor', id: string) => {
      this.styleDraft = { ...draft, [part]: id };
      this.scene.previewRoomStyle(this.styleDraft);
      this.render();
    };
    const swatch = (part: 'wall' | 'floor', id: string) => {
      const color = part === 'wall' ? WALL_FINISH[id]![0] : (FLOOR_FINISH[id]!.planks?.[0] ?? FLOOR_FINISH[id]!.tiles?.[0] ?? FLOOR_FINISH[id]!.carpet?.[0] ?? FLOOR_FINISH[id]!.speckle?.[0] ?? FLOOR_FINISH[id]!.diag?.[0])!;
      return h('button.finish', { class: draft[part] === id ? 'on' : '', dataset: { [part]: id }, onclick: () => pick(part, id) },
        h('i', { style: { background: hexToCss(PALETTE_HEX[color] ?? 0) } }), t(`style.${part}.${id}`), real[part] === id ? h('span.cur', null, ' ✓') : null);
    };
    const cost = (draft.wall !== real.wall ? STYLE_PRICE.wall : 0) + (draft.floor !== real.floor ? STYLE_PRICE.floor : 0);
    return h('div.style-sheet', null,
      h('section.decor-sec', { id: 'dsec-walls' }, h('div.decor-sec-h', null, icon('home', 18), h('b', null, t('decor.walls'))), h('div.finishes', null, ...WALL_STYLES.map((id) => swatch('wall', id)))),
      h('section.decor-sec', { id: 'dsec-floors' }, h('div.decor-sec-h', null, icon('grid', 18), h('b', null, t('decor.floors'))), h('div.finishes', null, ...FLOOR_STYLES.map((id) => swatch('floor', id)))),
      h('div.grp.style-apply', null,
        h('span.hint', null, t('decor.style_hint')),
        h('button.big-btn.mint', { id: 'style-apply', disabled: cost === 0 || s.company.money < cost, onclick: () => {
          const r = this.host.dispatch({ type: 'set_office_style', wall: draft.wall, floor: draft.floor });
          if (!r.ok) return this.host.toast(t(`error.${r.error}`), 'alert');
          this.styleDraft = null;
          this.scene.previewRoomStyle(null, { ...draft });
          this.render();
        } }, t('decor.style_apply', { cost }))),
    );
  }
}

/** 1–5 stars as text (★★★☆☆). */
function stars(n: number): string {
  return '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
}

/** Display name (nickname first). */
function nameOf(s: GameState, id: string): string {
  const e = s.empirians.find((x) => x.id === id);
  return e ? (e.nickname || e.name) : id;
}

/** True on devices with a mouse/trackpad (desktop web). */
function finePointer(): boolean {
  try { return matchMedia('(pointer: fine)').matches; } catch { return false; }
}

/** 0.35.0 (UI audit): after redrawing, the chosen tab stays in view on a narrow screen (the row used to jump back to the start). */
function showChosenTab(tabs: HTMLElement): void {
  const on = tabs.querySelector<HTMLElement>('button.on');
  if (!on || tabs.scrollWidth <= tabs.clientWidth) return;
  const dx = on.getBoundingClientRect().left - tabs.getBoundingClientRect().left;
  tabs.scrollLeft = Math.max(0, tabs.scrollLeft + dx - 8);
}
