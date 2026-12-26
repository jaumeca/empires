import { ITEMS, type ItemCategory, type ItemDef } from '../content/officeItems';
import { unlocked } from '../sim/systems/progress';
import { moveStatus } from '../sim/systems/moves';
import { LAYOUT_PLANS, LAYOUT_ZONES, LAYOUTS, type LayoutId } from '../sim/systems/layouts';
import type { Command, CommandResult } from '../sim/commands';
import type { GameState, PlacedItem, Rot } from '../sim/model/state';
import { canPlace, canPlaceTop, founderDesk, freeTopSpot, getItemDef, officeEffects, rotatedSize, SELL_REFUND, topsOn, topSize, type TopSpot } from '../sim/systems/office';
import { tutorialGift } from '../sim/systems/tutorial';
import { iconUrl, type IconName } from '../render/icons';
import type { OfficeScene, SurfacePoint, TapTarget } from '../render/officeScene';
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

const CATEGORY_ORDER: ItemCategory[] = ['computer', 'chair', 'desk', 'creative', 'comfort', 'plant', 'light', 'decor', 'table', 'awards', 'storage', 'tech', 'facility', 'prestige'];
const isTop = (defId: string) => getItemDef(defId).layer === 'top';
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
  private category: ItemCategory | 'style' | 'stored' | 'layout' | 'pets' | 'kits' = 'kits';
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
    if (category) this.category = category;
    this.restore = this.host.pause();
    // A short landscape screen starts with the catalogue folded: the room first (D-133).
    this.collapsed = window.innerHeight < 500;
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
    this.collapsed = false;
    this.render();
  }

  close(): void {
    if (!this.el) return;
    // A finish that wasn't applied goes away with the preview.
    this.styleDraft = null;
    this.scene.previewRoomStyle(null);
    this.scene.setDecorMode(false);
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

  private moveGhostTo(cell: [number, number]): void {
    const p = this.placement;
    if (!p) return;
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
  onHover(cell: [number, number] | null, surface?: SurfacePoint | null): void {
    if (!this.el || !this.placement) return;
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
  private refreshValid(): void {
    clearTimeout(this.validTimer);
    this.scene.setValidCells(null);
    const p = this.placement;
    if (!p || (p.mode !== 'kit' && isTop(p.defId))) return;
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
      this.host.toast(t('decor.kit_placed', { kit: t(`kit.${p.kit}.name`) }), 'decor');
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
    }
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
   * Prerelease 1 (D-133): an editor built into the office. A slim bar on top
   * (money, undo/redo, grid, done) and a low dock at the bottom that can be
   * folded to a single row; the camera frames the room in the space between them
   * (`scene.setViewInset`), so the bars never cover the place being decorated.
   */
  private render(): void {
    const el = this.el;
    if (!el) return;
    clear(el);
    const s = this.host.state();
    this.scene.decorSelected = this.placement ? null : this.selected;
    this.renderZones(s);
    el.append(this.topBar(s));
    const dock = this.placement ? this.placementBar() : this.pickDeskFor ? this.pickDeskBar(s) : this.mountPick ? this.mountSheet(s) : this.selectedSheet(s) ?? this.catalog(s);
    el.append(dock);
    this.frameRoom();
  }

  private topBar(s: GameState): HTMLElement {
    const fx = officeEffects(s.office);
    const iconBtn = (id: string, name: IconName, label: string, onclick: () => void, disabled = false, on = false) =>
      h(`button.big-btn.ghost.icon-btn${on ? '.on' : ''}`, { id, title: label, 'aria-label': label, disabled, onclick }, icon(name, 20));
    return h('div.decor-top', null,
      h('div.pill', { title: fx.upkeep > 0 ? t('decor.upkeep_total', { upkeep: fx.upkeep }) : '' }, icon('coin'), h('span', null, fmtMoney(s.company.money))),
      iconBtn('decor-undo', 'undo', `${t('decor.undo')} (Ctrl+Z)`, () => this.undo(), !canUndo(s)),
      iconBtn('decor-redo', 'redo', `${t('decor.redo')} (Ctrl+Y)`, () => this.redo(), !canRedo(s)),
      iconBtn('decor-grid', 'grid', t('decor.grid'), () => { this.gridOn = !this.gridOn; this.scene.setGridVisible(this.gridOn); this.render(); }, false, this.gridOn),
      // D-141: the move, labelled and always in sight while there is a bigger building (the dialog says what it takes).
      NEXT_SIZE[s.office.size ?? 'room'] ? (() => {
        const ready = !!moveStatus(s)?.ok;
        return h(`button.big-btn.ghost.move-btn${ready ? '.ready' : ''}`, { id: 'decor-expand', title: ready ? t('move.decor_ready') : t('expand.button'), 'aria-label': ready ? `${t('move.decor_button')} · ${t('move.decor_ready')}` : t('move.decor_button'), onclick: () => { this.close(); this.host.expand(); } },
          icon('home', 18), h('span', null, t('move.decor_button')), ready ? h('i.dot', { 'aria-hidden': 'true' }) : null);
      })() : null,
      h('button.big-btn.mint', { id: 'decor-done', onclick: () => this.close() }, t('decor.done')),
    );
  }

  /** Tells the scene how much of the screen the bars cover, so the room stays fully in view. */
  private frameRoom(): void {
    const el = this.el;
    if (!el) return;
    const measure = () => {
      if (!this.el) return;
      const H = window.innerHeight;
      const top = el.querySelector('.decor-top')?.getBoundingClientRect();
      const bottom = el.querySelector('.decor-dock')?.getBoundingClientRect();
      this.scene.setViewInset(top ? top.bottom + 4 : 0, bottom ? Math.max(0, H - bottom.top + 4) : 0);
    };
    measure();
    requestAnimationFrame(measure);
  }

  private placementBar(): HTMLElement {
    const p = this.placement!;
    const err = this.placementError();
    if (p.mode === 'kit') {
      const cost = kitCost(this.host.state().office, p.kit!);
      return h('div.decor-dock.decor-place', null,
        h(`div.decor-hint${err ? '.bad' : ''}`, null, err ? t(`error.place_${err}`) : t(finePointer() ? 'decor.kit_hint_mouse' : 'decor.kit_hint_touch', { kit: t(`kit.${p.kit}.name`) })),
        h('div.row', null,
          h('button.big-btn.ghost', { id: 'decor-rotate', onclick: () => this.rotatePlacement() }, icon('rotate'), ` ${t('decor.rotate')}`),
          h('button.big-btn.ghost', { id: 'decor-cancel', onclick: () => this.cancelPlacement() }, t('decor.cancel')),
          h('button.big-btn.mint', { id: 'decor-confirm', disabled: !!err, onclick: () => this.confirmPlacement() }, cost ? `${t('decor.confirm')} · ${fmtMoney(cost)}` : t('decor.confirm'))));
    }
    const def = getItemDef(p.defId);
    const price = p.mode === 'buy' ? (tutorialGift(this.host.state(), def) ? 0 : def.price + (def.category === 'desk' ? getItemDef('pc_basic').price + getItemDef('chair_basic').price : 0))
      : p.mode === 'duplicate' ? this.duplicateCost(p.src!) : 0;
    return h('div.decor-dock.decor-place', null,
      h(`div.decor-hint${err ? '.bad' : ''}`, null, err ? t(`error.place_${err}`) : t(def.layer === 'top' ? (finePointer() ? 'decor.place_top_hint_mouse' : 'decor.place_top_hint_touch') : finePointer() ? 'decor.place_hint_mouse' : 'decor.place_hint_touch')),
      h('div.row', null,
        def.rotatable ? h('button.big-btn.ghost', { id: 'decor-rotate', onclick: () => this.rotatePlacement() }, icon('rotate'), ` ${t('decor.rotate')}`) : null,
        h('button.big-btn.ghost', { id: 'decor-cancel', onclick: () => this.cancelPlacement() }, t('decor.cancel')),
        h('button.big-btn.mint', { id: 'decor-confirm', disabled: !!err, onclick: () => this.confirmPlacement() }, price ? `${t('decor.confirm')} · ${fmtMoney(price)}` : t('decor.confirm')),
      ),
    );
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
    return h('div.decor-dock.decor-place', null, h('div.decor-hint', null, t('decor.pick_desk_for', { item: def.id })),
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
      h('div.row', null, h('button.big-btn.ghost', { id: 'desk-pick-cancel', onclick: () => { this.pickDeskFor = null; this.render(); } }, t('decor.cancel'))));
  }

  /** M1: one desk's computer (or chair) — what it has, and every model to choose from. */
  private mountSheet(s: GameState): HTMLElement {
    const m = this.mountPick!;
    const desk = s.office.items.find((i) => i.uid === m.deskUid);
    if (!desk) { this.mountPick = null; return this.catalog(s); }
    const owner = ownerOf(s, desk);
    const cur = desk.mounts?.[m.slot];
    const refund = cur ? Math.round(getItemDef(cur).price * SELL_REFUND) : 0;
    const list = m.slot === 'computer' ? COMPUTERS : ITEMS.filter((d) => d.category === 'chair');
    const curBoost = computerBoost(m.slot === 'computer' ? cur : undefined);
    return h('div.decor-sheet.decor-dock.decor-mounts', { id: 'mount-sheet' },
      h('div.row.between', null,
        h('div.sel-title', null, h('b', null, owner ? t(m.slot === 'computer' ? 'pc.title_for' : 'chair.title_for', { name: nameOf(s, owner) }) : t(m.slot === 'computer' ? 'pc.title_free' : 'chair.title_free'))),
        h('button.big-btn.ghost.icon-btn', { id: 'mount-back', 'aria-label': t('common.close'), onclick: () => { this.mountPick = null; this.render(); } }, '×')),
      cur ? h('div.hint', { id: 'mount-current' }, h('b', null, `${t('pc.now')}: `), t(`item.${cur}.name`), m.slot === 'computer' ? ` ${stars(starsOf(cur))}` : '', refund ? ` · ${t('pc.trade_in', { refund })}` : '') : null,
      h('div.decor-items', null, ...list.map((d) => this.mountCard(s, d, { deskUid: desk.uid, cur, refund, curBoost }))));
  }

  /** A computer or chair in a list: stars, what it changes, price, and what it still takes to buy it. */
  private mountCard(s: GameState, d: ItemDef, at?: { deskUid: string; cur?: string; refund: number; curBoost: { tech: number; design: number } }): HTMLElement {
    const isPc = d.category === 'computer';
    const lock = isPc ? computerLock(s, d.id) : null;
    const here = !!at && at.cur === d.id;
    const cost = at ? d.price - at.refund : d.price;
    const boost = computerBoost(isPc ? d.id : undefined);
    const delta = (n: number, base: number) => { const x = n - base; return x > 0 ? `+${x}` : String(x); };
    const n = isPc ? s.office.items.filter((i) => i.mounts?.computer === d.id).length : s.office.items.filter((i) => i.mounts?.chair === d.id).length;
    const chips: (HTMLElement | null)[] = isPc
      ? [h(`span.chip${boost.tech > 0 ? '.good' : boost.tech < 0 ? '.bad' : ''}`, null, t('pc.tech', { n: boost.tech > 0 ? `+${boost.tech}` : String(boost.tech) })),
        h(`span.chip${boost.design > 0 ? '.good' : boost.design < 0 ? '.bad' : ''}`, null, t('pc.design', { n: boost.design > 0 ? `+${boost.design}` : String(boost.design) }))]
      : effectChips(d).slice(0, 2).map((c) => h('span.chip.good', null, c));
    if (at && isPc && !here && !lock) chips.push(h('span.chip.small', { title: t('pc.vs_now') }, t('pc.vs', { tech: delta(boost.tech, at.curBoost.tech), design: delta(boost.design, at.curBoost.design) })));
    const label = lock ? t('pc.locked') : here ? t('pc.here') : at ? t('pc.install_here') : t('decor.install');
    return h(`div.decor-item.pc-card${lock ? '.unearned' : ''}${here ? '.on' : ''}`, { dataset: { item: d.id, stars: String(d.stars ?? 1) }, title: lock ? tr(lock) : t(`item.${d.id}.desc`) },
      h('div.t', null, t(`item.${d.id}.name`)),
      isPc ? h('div.stars', { 'aria-label': t('pc.stars', { n: d.stars ?? 1 }), title: t('pc.stars', { n: d.stars ?? 1 }) }, stars(d.stars ?? 1)) : null,
      h('div.d', null, lock ? h('span.req', null, tr(lock)) : t(`item.${d.id}.desc`)),
      lock ? h('div.row.reqs', null, ...reqProgress(s, d.req).map((r) => h(`span.chip.small${r.ok ? '.good' : ''}`, null, r.ok ? '✓ ' : '', t(`pc.reqchip.${r.kind}`, { need: r.kind === 'stage' ? t(`office.${r.need}`) : r.need, have: r.kind === 'stage' ? t(`office.${r.have}`) : r.have })))) : h('div.row', null, ...chips, !at && n ? h('span.chip.small', null, t('pc.on_desks', { n })) : null),
      h('div.row.between', null,
        h('span.price', null, at && at.refund && !here ? t('pc.net_price', { cost: fmtMoney(Math.max(0, cost)), price: fmtMoney(d.price) }) : fmtMoney(d.price), d.upkeep ? h('span.upkeep', null, ` ${t('decor.upkeep', { upkeep: d.upkeep })}`) : null),
        h('button.big-btn.mint.small', { dataset: at ? { installHere: d.id } : { buy: d.id }, disabled: !!lock || here || s.company.money < cost, onclick: () => (at ? this.mount(d.id, at.deskUid) : this.buy(d)) }, label)));
  }

  private selectedSheet(s: GameState): HTMLElement | null {
    if (!this.selected) return null;
    const it = s.office.items.find((i) => i.uid === this.selected);
    if (!it) { this.selected = null; this.deskEdit = null; return null; }
    const def = getItemDef(it.defId);
    if (this.deskEdit && this.deskEdit.uid === it.uid && def.category === 'desk') return this.deskSheet(s, it);
    let refund = Math.round(def.price * SELL_REFUND);
    for (const m of [it.mounts?.computer, it.mounts?.chair]) if (m) refund += Math.round(getItemDef(m).price * SELL_REFUND);
    const owner = def.category === 'desk' ? ownerOf(s, it) : undefined;
    const ownerName = owner ? nameOf(s, owner) : null;
    const dup = this.duplicateCost(it.uid);
    return h('div.decor-sheet.decor-dock.decor-sel', null,
      h('div.row.between', null,
        h('div.sel-title', null, h('b', null, t(`item.${def.id}.name`)),
          def.category === 'desk' ? h(`span.chip${owner ? '.good' : ''}`, { id: 'desk-owner' }, owner ? t('desk.owner', { name: ownerName! }) : t('desk.free')) : null),
        h('button.big-btn.ghost.icon-btn', { id: 'decor-close', 'aria-label': t('common.close'), onclick: () => { this.selected = null; this.render(); } }, '×')),
      def.category === 'desk' ? this.deskGear(s, it) : null,
      finePointer() ? null : h('div.hint.drag-hint', null, t('decor.drag_hint')),
      h('div.row.chips', null,
        ...(def.category === 'desk' ? [] : effectChips(def).map((c) => h('span.chip.good', null, c))),
        def.surface ? h('span.chip', { id: 'decor-top-count' }, t('decor.top_count', { n: topsOn(s.office, it.uid).length })) : null),
      h('div.actions', null,
        h('button.big-btn.ghost', { id: 'decor-move', onclick: () => this.startPlacement({ mode: 'move', defId: def.id, uid: it.uid, x: it.x, z: it.z, rot: it.rot, ...(it.on ? { on: { ...it.on } } : {}) }) }, icon('move'), ` ${t('decor.move')}`),
        def.rotatable ? h('button.big-btn.ghost', { id: 'decor-rotate-item', onclick: () => this.rotateInPlace(it) }, icon('rotate'), ` ${t('decor.rotate')}`) : null,
        h('button.big-btn.ghost', { id: 'decor-duplicate', title: fmtMoney(dup), disabled: s.company.money < dup, onclick: () => this.startPlacement({ mode: 'duplicate', defId: def.id, src: it.uid, x: it.x, z: it.z, rot: it.rot, ...(it.on ? { on: { ...it.on } } : {}) }) }, icon('copy'), ` ${t('decor.duplicate')}`),
        def.category !== 'desk' ? h('button.big-btn.ghost', { id: 'decor-store', onclick: () => this.store(it) }, icon('decor'), ` ${t('decor.store')}`) : null,
        def.surface ? h('button.big-btn.ghost', { id: 'decor-add-top', onclick: () => { this.selected = null; this.category = 'table'; this.collapsed = false; this.render(); } }, icon('decor'), ` ${t('decor.add_top')}`) : null,
        ...(def.category === 'desk' ? ITEMS.filter((o) => o.category === 'desk' && o.id !== def.id && !o.locked && isUnlocked(s, o.id)).map((o) => {
          const cost = o.price - Math.round(def.price * SELL_REFUND);
          const fits = canPlace(s.office, o.id, it.x, it.z, it.rot, it.uid) === null;
          return h('button.big-btn.ghost', { dataset: { replace: o.id }, disabled: !fits || s.company.money < cost, title: fits ? '' : t('error.place_overlap'), onclick: () => this.replaceDesk(it.uid, o.id) }, `${t('decor.replace', { item: o.id })} · ${fmtMoney(cost)}`);
        }) : []),
        def.category === 'desk' ? h('button.big-btn.ghost', { id: 'decor-desk', onclick: () => { this.deskEdit = { uid: it.uid, items: [...(it.personal?.items ?? [])], mat: it.personal?.mat ?? 0 }; this.render(); } }, icon('heart'), ` ${t('desk.edit')}`) : null,
        h('button.big-btn.coral', { id: 'decor-sell', onclick: () => this.sell(it) }, t('decor.sell', { refund })),
      ),
    );
  }

  /** M1: a desk's computer and chair, each with a button to change it (from the desk itself). */
  private deskGear(s: GameState, it: PlacedItem): HTMLElement {
    const pc = it.mounts?.computer, chair = it.mounts?.chair;
    const b = computerBoost(pc);
    const canPc = unlocked(s, 'equipment');
    return h('div.desk-gear', { id: 'desk-gear' },
      h('div.gear-row', { id: 'desk-pc' },
        icon('code', 18),
        h('div.gear-info', null,
          h('b', null, pc ? t(`item.${pc}.name`) : t('pc.none')), pc ? h('span.stars', null, ` ${stars(starsOf(pc))}`) : null,
          h('small', null, pc ? `${t('pc.tech', { n: b.tech > 0 ? `+${b.tech}` : String(b.tech) })} · ${t('pc.design', { n: b.design > 0 ? `+${b.design}` : String(b.design) })}` : '')),
        h('button.big-btn.mint.small', { id: 'desk-change-pc', disabled: !canPc, title: canPc ? '' : t('pc.later'), onclick: () => { this.mountPick = { deskUid: it.uid, slot: 'computer' }; this.render(); } }, t('pc.change'))),
      h('div.gear-row', { id: 'desk-chair' },
        icon('sweat', 18),
        h('div.gear-info', null, h('b', null, chair ? t(`item.${chair}.name`) : '—')),
        h('button.big-btn.ghost.small', { id: 'desk-change-chair', disabled: !canPc, onclick: () => { this.mountPick = { deskUid: it.uid, slot: 'chair' }; this.render(); } }, t('chair.change'))));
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
    return h('div.decor-sheet.decor-dock.decor-desk', null,
      h('div.row.between', null,
        h('div.sel-title', null, h('b', null, owner ? t('desk.owner', { name: nameOf(s, owner) }) : t('desk.free'))),
        h('button.big-btn.ghost.icon-btn', { id: 'desk-back', 'aria-label': t('common.close'), onclick: () => { this.deskEdit = null; this.render(); } }, '×')),
      h('div.label', null, t('desk.assign')),
      h('div.desk-people', { id: 'desk-people' }, ...s.empirians.map((e) => h(`button.chip${e.id === owner ? '.on' : ''}`, { dataset: { assign: e.id }, onclick: () => this.assign(e.id, it.uid) }, nameOf(s, e.id)))),
      h('div.label', null, t('desk.objects', { max: DESK_DECOR_MAX })),
      h('div.desk-objects', { id: 'desk-objects' }, ...DESK_DECOR.map((o) => h(`button.chip${d.items.includes(o.id) ? '.on' : ''}`, { dataset: { deskobj: o.id }, title: o.id === fav ? t('desk.favourite') : '', onclick: () => toggle(o.id) },
        t(`desk.item.${o.id}`), o.id === fav ? ' ♥' : '', had.includes(o.id) ? '' : h('small', null, ` ${fmtMoney(o.price)}`)))),
      h('div.row.between', null,
        h('div.desk-mats', { id: 'desk-mats' }, ...Array.from({ length: DESK_MATS }, (_, i) => h(`button.finish${d.mat === i ? '.on' : ''}`, { dataset: { mat: String(i) }, title: t(`desk.mat.${i}`), 'aria-label': t(`desk.mat.${i}`), onclick: () => { d.mat = i; this.render(); } },
          h('i', { style: { background: i ? hexToCss(PALETTE_HEX[DESK_MAT_COLORS[i]!] ?? 0) : 'transparent' } })))),
        h('button.big-btn.mint', { id: 'desk-apply', disabled: !changed || s.company.money < cost, onclick: () => this.personalize(it.uid) }, cost ? t('desk.apply_cost', { cost }) : t('desk.apply'))),
      h('div.hint', null, t('desk.hint')),
    );
  }

  /** 0.43.0 (D-153): adopt Nico, Lucky, Bigotes and Garfield (one of each). */
  private petsSheet(s: GameState): HTMLElement {
    const here = new Set((s.office.pets ?? []).map((p) => p.id));
    return h('div', { id: 'decor-pets' },
      h('div.hint', null, t('pet.shop.hint')),
      h('div.decor-items', null, ...PETS.map((p) => h('div.decor-item', { dataset: { pet: p.id } },
        h('div.t', null, p.name, ' ', h('span.chip.small', null, t(`pet.${p.id}.breed`))),
        h('div.d', null, t(`pet.${p.id}.desc`)),
        h('div.row', null, h('span.chip.trait', null, t(`pet.${p.id}.temper`)), h('span.chip.good', null, t('fx.ambiance_up'))),
        h('div.row.between', null,
          h('span.price', null, fmtMoney(p.price), h('span.upkeep', null, ` ${t('pet.shop.upkeep', { money: p.upkeep })}`)),
          h('button.big-btn.mint.small', { disabled: here.has(p.id) || s.company.money < p.price, dataset: { adopt: p.id }, onclick: () => this.adopt(p.id) }, here.has(p.id) ? t('pet.shop.here') : t('pet.shop.adopt', { money: p.price })))))),
      // 0.44.0 (D-155): toys, beds and bowls — placed like any piece, on free floor.
      h('div.label', null, t('pet.shop.things')),
      h('div.hint', null, t('pet.shop.things_hint')),
      h('div.decor-items', { id: 'decor-pet-things' }, ...ITEMS.filter((d) => d.category === 'pet').map((d) => this.itemCard(s, d))));
  }

  private adopt(id: string): void {
    const res = this.host.dispatch({ type: 'adopt_pet', pet: id });
    if (!res.ok) { this.host.sfx?.('error'); this.host.toast(t(`error.${res.error}`), 'alert'); return; }
    this.host.sfx?.('buy');
    this.host.toast(t('pet.toast.adopted', { name: PETS.find((p) => p.id === id)!.name }), 'heart');
    this.host.refreshHud();
    this.render();
  }

  private catalog(s: GameState): HTMLElement {
    // Progression (D-062): equipment with the first game in production, desks with the team.
    const shown = (c: ItemCategory) => (['computer', 'chair', 'creative'].includes(c) ? unlocked(s, 'equipment') : c === 'desk' ? unlocked(s, 'team') : c === 'awards' ? Object.keys(s.story.achievements).length > 0 : c === 'facility' || c === 'prestige' ? (s.office.size ?? 'room') !== 'room' : true); // 0.26.0: facilities come with a bigger office
    const cats = CATEGORY_ORDER.filter((c) => ITEMS.some((d) => d.category === c) && shown(c));
    // Prerelease 1 (D-132): furniture stored on a move, placed again for free.
    const stored = s.office.storage ?? [];
    if (this.category === 'stored' && !stored.length) this.category = 'style';
    if (this.category !== 'style' && this.category !== 'stored' && this.category !== 'layout' && this.category !== 'pets' && this.category !== 'kits' && !cats.includes(this.category)) this.category = 'style';
    const tab = (cat: ItemCategory | 'style' | 'stored' | 'layout' | 'pets' | 'kits', label: string) =>
      h('button', { class: this.category === cat ? 'on' : '', dataset: { cat }, onclick: () => { this.category = cat; this.collapsed = false; this.render(); } }, label);
    const tabs = h('div.decor-tabs', null,
      tab('kits', t('kit.tab')), // B3 (D-206): the quickest way first
      tab('style', t('decor.style_tab')),
      tab('layout', t('layout.tab')),
      stored.length ? tab('stored', t('decor.stored_tab', { n: stored.length })) : null,
      ...cats.map((c) => tab(c, t(`cat.${c}`))),
      tab('pets', t('cat.pets')), // 0.43.0 (D-153)
    );
    // One row of tabs on every screen; a mouse wheel scrolls it sideways.
    tabs.addEventListener('wheel', (ev) => { if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) { tabs.scrollLeft += ev.deltaY; ev.preventDefault(); } }, { passive: false });
    const head = h('div.decor-head', null, tabs,
      h('button.big-btn.ghost.icon-btn', { id: 'decor-info', class: this.info ? 'on' : '', 'aria-label': t('decor.info'), title: t('decor.info'), onclick: () => { this.info = !this.info; this.collapsed = false; this.render(); } }, 'i'),
      h('button.big-btn.ghost.icon-btn', { id: 'decor-collapse', 'aria-label': t(this.collapsed ? 'decor.expand_dock' : 'decor.collapse_dock'), title: t(this.collapsed ? 'decor.expand_dock' : 'decor.collapse_dock'), onclick: () => { this.collapsed = !this.collapsed; this.render(); } }, this.collapsed ? '▴' : '▾'));
    const dock = h(`div.decor-sheet.decor-dock${this.collapsed ? '.collapsed' : ''}`, null, head);
    queueMicrotask(() => showChosenTab(tabs));
    if (this.collapsed) return dock;
    if (this.info) {
      const cozy = officeEffects(s.office).cozy;
      dock.append(h('div.decor-info', null, this.identity(s), h(`div.hint.cozy${cozy ? '.on' : ''}`, null, t(cozy ? 'decor.cozy_on' : 'decor.cozy_off')), h('div.hint', null, t('decor.hint'))));
    }
    if (this.category === 'style') { if (!this.info) dock.append(this.identity(s)); dock.append(this.styleSheet(s)); return dock; }
    if (this.category === 'layout') { dock.append(this.layoutSheet(s)); return dock; }
    if (this.category === 'kits') { dock.append(this.kitSheet(s)); return dock; }
    if (this.category === 'pets') { dock.append(this.petsSheet(s)); return dock; }
    if (this.category === 'stored') {
      const counts = new Map<string, number>();
      for (const x of stored) counts.set(x.defId, (counts.get(x.defId) ?? 0) + 1);
      dock.append(h('div.decor-items', { id: 'decor-stored' }, ...[...counts].map(([id, n]) => {
        const d = getItemDef(id);
        return h('div.decor-item', { dataset: { item: id }, title: t(`item.${id}.desc`) },
          h('div.t', null, n > 1 ? `${t(`item.${id}.name`)} ×${n}` : t(`item.${id}.name`)),
          h('div.row', null, ...effectChips(d).slice(0, 2).map((c) => h('span.chip.good', null, c))),
          h('div.row.between', null,
            h('span.price', null, t('decor.stored_free')),
            h('button.big-btn.mint.small', { dataset: { place: id }, onclick: () => this.startPlacement({ mode: 'stored', defId: id, x: 0, z: 0, rot: 0 }) }, t('decor.stored_place'))));
      })));
      return dock;
    }
    if (this.category === 'computer' || this.category === 'chair') {
      const list = this.category === 'computer' ? COMPUTERS : ITEMS.filter((d) => d.category === 'chair');
      dock.append(h('div.hint', null, t(this.category === 'computer' ? 'pc.catalog_hint' : 'chair.catalog_hint')), h('div.decor-items', null, ...list.map((d) => this.mountCard(s, d))));
      return dock;
    }
    dock.append(h('div.decor-items', null, ...ITEMS.filter((d) => d.category === this.category).sort((a, b) => Number(isUnlocked(s, b.id)) - Number(isUnlocked(s, a.id))).map((d) => this.itemCard(s, d))));
    return dock;
  }

  /**
   * B3 (D-206): ready-made zones — what comes in it, what it does (no numbers), the
   * total price (pieces in the storeroom free) and one button to place it.
   */
  private kitSheet(s: GameState): HTMLElement {
    return h('div.decor-items', { id: 'decor-kits' }, ...ZONE_KITS.map((kit) => {
      const parts = kitPlacements(s.office, kit.id, 0, 0, 0);
      const cost = kitCost(s.office, kit.id);
      const lock = kitLock(s, kit.id);
      const fromStore = parts.filter((p) => p.stored).length;
      const chips = [...new Set(parts.flatMap((p) => effectChips(getItemDef(p.defId))))].slice(0, 3);
      const label = lock ? t(`kit.lock.${lock}`) : t('kit.place');
      return h(`div.decor-item.kit${lock ? '.unearned' : ''}`, { dataset: { kit: kit.id } },
        h('div.t', null, icon(kit.icon as IconName, 18), ' ', t(`kit.${kit.id}.name`)),
        h('div.d', null, listNames(parts.map((p) => t(`item.${p.defId}.name`).toLowerCase()))),
        h('div.row', null, ...chips.map((c) => h('span.chip.good', null, c)), fromStore ? h('span.chip.trait', null, t('kit.from_store', { n: fromStore })) : null),
        h('div.row.between', null,
          h('span.price', null, cost ? fmtMoney(cost) : t('decor.stored_free')),
          h('button.big-btn.mint.small', { disabled: !!lock || s.company.money < cost, dataset: { placeKit: kit.id }, onclick: () => this.startPlacement({ mode: 'kit', kit: kit.id, defId: '', x: 0, z: 0, rot: 0 }) }, label)));
    }));
  }

  /** One piece in the catalogue: what it is, what it does, its price and the button to buy it. */
  private itemCard(s: GameState, d: ItemDef): HTMLElement {
    const desk = founderDesk(s.office);
    const installed = new Set([desk?.mounts?.computer, desk?.mounts?.chair]);
    {
      const isInstalled = d.layer === 'mount' && installed.has(d.id);
      const earned = isUnlocked(s, d.id);
      const ach = achievementForItem(d.id);
      const stageOk = (!d.minStage || atLeast(s.office.size as OfficeSize | undefined, d.minStage)) && (!d.needsTech || techUnlock(s, d.needsTech) > 0);
      const label = d.locked ? t('decor.locked') : !earned ? t('decor.not_earned') : d.needsTech && !techUnlock(s, d.needsTech) ? t('decor.needs_tech') : !stageOk ? t(`decor.needs_stage.${d.minStage}`) : isInstalled ? t('decor.installed') : d.layer === 'mount' ? t('decor.install') : t('decor.buy');
      const gift = earned && stageOk && tutorialGift(s, d); // B6 (D-209): the guide's first piece is free
      const affordable = gift || s.company.money >= d.price;
      return h(`div.decor-item${earned ? '' : '.unearned'}${gift ? '.gift' : ''}`, { dataset: { item: d.id }, title: earned ? t(`item.${d.id}.desc`) : t('decor.earn_with', { goal: t(`ach.${ach!.id}.goal`) }) },
        h('div.t', null, earned ? t(`item.${d.id}.name`) : t('decor.secret')),
        h('div.d', null, earned ? t(`item.${d.id}.desc`) : t('decor.earn_with', { goal: t(`ach.${ach!.id}.goal`) })),
        h('div.row', null, ...(earned ? effectChips(d) : []).slice(0, 3).map((c) => h('span.chip.good', null, c)), d.category === 'awards' && earned ? h('span.chip.trait', null, t('decor.award_chip')) : null,
          d.layer === 'top' ? h('span.chip.trait', null, t('decor.on_table_chip')) : d.surface ? h('span.chip.trait', null, t('decor.surface_chip')) : null,
          d.petUse ? h('span.chip.trait', { dataset: { for: d.petUse.for } }, t(d.petUse.kind === 'bed' ? `pet.for.bed_${d.petUse.for}_${d.petUse.maxSize ?? 1}` : `pet.for.${d.petUse.for}`)) : null),
        h('div.row.between', null,
          gift ? h('span.price.gift', { dataset: { gift: d.id } }, h('s', null, fmtMoney(d.price)), ` ${t('decor.gift')}`) : h('span.price', null, fmtMoney(d.price), d.upkeep ? h('span.upkeep', null, ` ${t('decor.upkeep', { upkeep: d.upkeep })}`) : null),
          h('button.big-btn.mint.small', { disabled: !!d.locked || !earned || !stageOk || isInstalled || !affordable, dataset: { buy: d.id }, onclick: () => this.buy(d) }, label),
        ),
      );
    }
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
      h('div.label', null, t('decor.walls')), h('div.finishes', null, ...WALL_STYLES.map((id) => swatch('wall', id))),
      h('div.label', null, t('decor.floors')), h('div.finishes', null, ...FLOOR_STYLES.map((id) => swatch('floor', id))),
      h('div.row.between', null,
        h('span.hint', null, t('decor.style_hint')),
        h('button.big-btn.mint.small', { id: 'style-apply', disabled: cost === 0 || s.company.money < cost, onclick: () => {
          const r = this.host.dispatch({ type: 'set_office_style', wall: draft.wall, floor: draft.floor });
          if (!r.ok) return this.host.toast(t(`error.${r.error}`), 'alert');
          this.styleDraft = null;
          this.scene.previewRoomStyle(null, { ...draft });
          this.render();
        } }, t('decor.style_apply', { cost })),
      ),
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
