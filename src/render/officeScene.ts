import { ScreenDeck, type ScreenMode } from './screens';
import { CameraRig, CAM_LIMITS } from './cameraRig';
import { personalItem, teamPennant, deskMat, deskMatAt, deskObjectsPlaced, DESK_MAT_COLORS } from './models/personal';
import { productArt, productBox, type ProductArt } from './productArt';
import { consolePrototype, framedCover, museumPiece } from './models/collection';
import { displayedPieces } from '../sim/systems/museum';
import { gestureGap, hash01, idleGesture, reactionTo, type Gesture, type Persona } from './gestures';
import type { Expression } from './face';
import type { IconName } from './icons';
import {
  Box3,
  BoxGeometry, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, HemisphereLight,
  InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, Object3D,
  OrthographicCamera, PCFSoftShadowMap, Plane, PlaneGeometry, PointLight, Raycaster, Scene, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import type { SimEvent } from '../sim/core/events';
import type { Activity, Appearance, Empirian, GameState, Office, PlacedItem, Project, Rot } from '../sim/model/state';
import { blockedCells, founderDesk, fromOffice, getItemDef, rotatedSize, topPlacement, topSize, useSpot } from '../sim/systems/office';
import { OFFICE_GRID } from '../content/officeItems';
import { PARTITION_PIECES, roomDef } from '../content/rooms';
import { buildPartitions, type PartCell } from './models/partitions';
import { findPath, IDLE_COST, MAX_ROUTE_FAILS, nearestStandingCell, reachableCells, retryDelay, SEAT_COST } from './navigation';
import { chairModel, computerModel, itemModel, MUSEUM_SLOTS, SHOWCASE_SLOTS } from './models/catalogModels';
import { EmpirianView, VOXEL_MATERIAL, type Pose } from './empirianView';
import { BubbleSystem } from './bubbles';
import { EmpirianActor } from './empirianActor';
import { PetActor } from './petView';
import { PET_ITEM_MODELS } from './models/petItems';
import { petFloor, planPet, type PetContext } from '../sim/systems/pets';
import { petDef, type PetAct, type PetId } from '../content/pets';
import { buildRoomShell, ROOM, stageWindows, type RoomStage } from './models/furniture';
import { CLOTH_COLORS, P, PALETTE_HEX, SHELL_PALETTE } from './palette';
import { meshVoxels, VOXEL, type VoxelGrid } from './voxel';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type CameraMode = 'iso' | 'dim';
export type GraphicsQuality = 'high' | 'medium' | 'low';

export type TapTarget =
  | { kind: 'empirian'; id: string }
  | { kind: 'computer' | 'shelf' | 'poster' | 'plant' | 'window' | 'beanbag' | 'news' }
  | { kind: 'floor'; cell?: [number, number]; surface?: SurfacePoint; wall?: WallPoint }
  | { kind: 'item'; uid: string; cell?: [number, number]; surface?: SurfacePoint; wall?: WallPoint; stacked?: number }
  | { kind: 'product'; id: string }
  | { kind: 'museum'; id: string }
  | { kind: 'pet'; id: string };

/** AJ4 (D-216): a point on one of the two walls — which one, and where along it, in cells (fractional). */
export interface WallPoint { wall: 'back' | 'left'; at: number }

/** 0.43.0 (D-152): a point on a table's top — the table and where, in slots of its own frame (fractional). */
export interface SurfacePoint { host: string; sx: number; sz: number }

const CELL = OFFICE_GRID.cellVoxels;
const TMP_COLOR_A = new Color();
const TMP_COLOR_B = new Color();

const WALL = ROOM.wallT;
const FLOOR_Y = ROOM.floorT;
/** Floor-space voxel coordinates -> world position. */
const fw = (fx: number, fy: number, fz: number) => new Vector3((fx + WALL) * VOXEL, (fy + FLOOR_Y) * VOXEL, (fz + WALL) * VOXEL);

import type { Poi } from './empirianActor';

const FIXED_POIS: Record<string, Poi> = {
  window: { x: 46, z: 15, heading: Math.PI, pose: 'think' },
  center: { x: 30, z: 31, heading: Math.PI * 0.25, pose: 'stand' },
};

/** 0.45.0 (E2): the walking Empirian lives in ./empirianActor; re-exported for older callers and tests. */
export { EmpirianActor } from './empirianActor';
/** M2: routes live in ./navigation (pure, unit-tested); re-exported for older callers and tests. */
export { findPath } from './navigation';

/** Small stable number from an id (to spread habits in time without randomness). */
export function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

/** Computer lights (0.18.0). */
const LED_ON = new MeshBasicMaterial({ color: 0x7dffb0 });
const LED_OFF = new MeshBasicMaterial({ color: 0x3c5a48 });
const STEAM_MAX = 36;
const GHOST_MATERIAL = new MeshLambertMaterial({ color: 0x9ff0c8, transparent: true, opacity: 0.55, depthWrite: false });
/** D-222: the glass of the rooms' walls. */
const PARTITION_GLASS = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false });

/** What a tap on a piece of furniture means outside decoration mode. */
function tapKindFor(category: string): string {
  switch (category) {
    case 'desk': case 'computer': case 'chair': return 'computer';
    case 'storage': case 'awards': return 'shelf';
    case 'plant': return 'plant';
    case 'comfort': return 'beanbag';
    default: return 'item';
  }
}

/**
 * The living office (GDD §3). Reads simulation state and events; never mutates them.
 */
/** Prerelease 1 (D-132): the light of each building (ambient and window factors, a hint of tint). */
const STAGE_LIGHT: Record<RoomStage, { ambient: number; window: number; tint: number }> = {
  room: { ambient: 1, window: 1, tint: 0xffe7cf },
  studio: { ambient: 1.02, window: 1.15, tint: 0xfff3e2 },
  hq: { ambient: 1.05, window: 1.3, tint: 0xf4f3ff },
  campus: { ambient: 1.08, window: 1.5, tint: 0xeef6ff },
};

/** 0.45.0: how long (world seconds) a called pet keeps following the founder if they walk off. */
const PET_CALL_FOLLOW_SECS = 10;

export class OfficeScene {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera: OrthographicCamera;
  readonly bubbles: BubbleSystem;
  private lastProjectPace: string | null = null;
  private sun: DirectionalLight | null = null;
  private hemi: HemisphereLight | null = null;
  private windowGlow: PointLight | null = null;
  /** 0.24.0: soft light through the working day (0 = morning, 1 = late afternoon), eased on world time. */
  private dayLight = -1;
  private focusId: string | null = null;
  onTap: (t: TapTarget) => void = () => {};
  /** Mouse hover over the floor (decoration mode only): the cell under the cursor. */
  onHover: (cell: [number, number] | null, surface?: SurfacePoint | null, wall?: WallPoint | null) => void = () => {};
  /** B3 (D-206): decoration — a finger pressed on a placed piece and dragged: start moving it (true if it did). */
  onItemDrag: (uid: string) => boolean = () => false;
  /** B3: the finger dragging the piece being placed was lifted. */
  onGhostDrop: () => void = () => {};
  /** B3: the piece selected in the editor (dragged without the hold). */
  decorSelected: string | null = null;
  /** D-222: the rooms' walls (one mesh, plus one for the glass) and the tint of each room's floor. */
  private partitionMeshes: Mesh[] = [];
  private partitionKey = '';
  private roomFloors: Mesh[] = [];
  /** Type of the pointer that produced the last tap ('mouse', 'touch', 'pen'). */
  lastPointerType = 'mouse';
  private actors = new Map<string, EmpirianActor>();
  /** 0.43.0 (D-153): the office pets on screen (by pet id). */
  private pets = new Map<string, PetActor>();
  private petsDirty = false;
  /** A pet got somewhere and is doing something: tell the simulation (so a save finds it there). */
  onPetSettled: (id: string, x: number, z: number, act: PetAct, item?: string) => void = () => {};
  /** 0.44.0 (D-155): toys being played with (item uid → the toy's model and where it rests). */
  private toyAnims = new Map<string, { obj: Object3D; base: Vector3 }>();
  private pickables: Object3D[] = [];
  /** Block 3.1: one texture per activity, shared by every monitor. */
  private screens = new ScreenDeck();
  private screenGeo = new PlaneGeometry(1, 1);
  /** Desk uid → its monitor's screen. */
  private deskScreens = new Map<string, Mesh>();
  /** Per desk: mug (steam) and computer light (0.18.0). */
  private deskFx = new Map<string, { mug?: Vector3; led?: Mesh; phase: number; nextPuff?: number }>();
  private readonly ledGeo = new PlaneGeometry(0.07, 0.11);
  private steam!: InstancedMesh;
  private steamState: { p: Vector3; age: number; life: number; drift: number }[] = [];
  private screenMode: ScreenMode = 'off';
  private screenTimer = 0;
  private screenLine = 0;
  private productBoxes = new Map<string, { mesh: Mesh; key: string }>();
  /** 0.38.0 (D-117): the museum's pieces on display (by piece id). */
  private museumMeshes = new Map<string, { mesh: Mesh; key: string }>();
  private confetti: InstancedMesh;
  private confettiState: { p: Vector3; v: Vector3; r: Vector3; life: number }[] = [];
  private camMode: CameraMode;
  private focus = false;
  /** 0.21.0: smooth zoom, pan, gentle orbit, centring and following (real time). */
  readonly rig = new CameraRig();
  private get zoomLevel(): number { return this.rig.cur.zoom; }
  private lastState: GameState | null = null;
  private pois: Record<string, Poi> = { ...FIXED_POIS };
  private blocked: Uint8Array = new Uint8Array(OFFICE_GRID.w * OFFICE_GRID.d);
  /** M2: desk chair cells (1) — places to sit, never to stand or wait on. */
  private seatMask: Uint8Array = new Uint8Array(OFFICE_GRID.w * OFFICE_GRID.d);
  /** M2: world time of the last update (route retries are timed on it). */
  private now = 0;
  private officeW: number = OFFICE_GRID.w;
  private officeD: number = OFFICE_GRID.d;
  private officeKey = '';
  private itemGroups = new Map<string, { key: string; group: Group; pick: Object3D[] }>();
  private screenMesh!: Mesh;
  private screenAnchor: Group | null = null;
  private rugRects: [number, number, number, number][] = [];
  private decorGrid: LineSegments | null = null;
  private ghost: Group | null = null;
  private ghostKey = '';
  /** AJ4: the layer of the piece being placed (a picture follows the walls, not the floor). */
  private ghostLayer: string | null = null;
  /** B3: the cells where the piece being placed would fit (soft tiles on the floor). */
  private validTiles: Mesh | null = null;
  decorMode = false;
  /** Prerelease 1 (D-133): the ghost's footprint (cells) — a finger dragging from it moves it instead of the camera. */
  private ghostRect: { x: number; z: number; w: number; d: number } | null = null;
  /** Screen space taken by the editor's bars (px): the room is framed in what is left. */
  /** The part of the screen covered by UI (px): the room is framed in the rest (D-133; D-212: sides too, eased). */
  private viewInset = { top: 0, bottom: 0, left: 0, right: 0 };
  private insetGoal = { top: 0, bottom: 0, left: 0, right: 0 };
  private insetFrom = { top: 0, bottom: 0, left: 0, right: 0 };
  private insetT0 = -1;
  /** The editor's grid (on by default; the player can hide it). */
  gridOn = true;
  /** Debug/gallery only: frame a specific floor-voxel point at a given view height. */
  private shot: { x: number; y: number; z: number; viewH: number } | null = null;

  constructor(private container: HTMLElement, mode: CameraMode = 'dim') {
    this.camMode = mode;
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.renderer.setClearColor(0x000000, 0);
    container.appendChild(this.renderer.domElement);
    // B1 (D-203): follow the stage's real size, not only the window's resize event (an iPhone turned
    // around reports its new size late, or a window with stale measurements): the office never squashes.
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.resize()).observe(container);

    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    this.setCameraMode(mode);

    // Lighting: warm key light from the viewer side, soft sky fill, lamp + window glow.
    const hemi = new HemisphereLight(0xfff3e2, 0xb9a6e8, 1.9);
    this.hemi = hemi;
    this.scene.add(hemi);
    const sun = new DirectionalLight(0xffe2bd, 1.9);
    this.sun = sun;
    sun.position.set(7.5, 9, 6.5);
    sun.target.position.set(2.6, 0, 2.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -5;
    sun.shadow.camera.right = 5;
    sun.shadow.camera.top = 5;
    sun.shadow.camera.bottom = -5;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun, sun.target);
    const windowGlow = new PointLight(0xcfe6ff, 0.9, 4, 1.5);
    this.windowGlow = windowGlow;
    windowGlow.position.copy(fw(48, 24, 6));
    this.scene.add(windowGlow);

    this.buildRoom();

    // The founder's monitor screen (tappable). Other monitors get their own screen in syncOffice.
    this.screenMesh = new Mesh(this.screenGeo, this.screens.material('off'));
    this.screenMesh.userData.kind = 'computer';
    this.pickables.push(this.screenMesh);

    // Confetti pool
    this.confetti = new InstancedMesh(new BoxGeometry(VOXEL * 0.9, VOXEL * 0.9, VOXEL * 0.2), new MeshLambertMaterial(), 80);
    this.confetti.instanceMatrix.setUsage(DynamicDrawUsage);
    this.confetti.count = 0;
    this.confetti.frustumCulled = false;
    const confettiColors = [P.coral, P.mint, P.mustard, P.sky, P.lavender];
    for (let i = 0; i < 80; i++) this.confetti.setColorAt(i, new Color(PALETTE_HEX[confettiColors[i % 5]!]!));
    this.scene.add(this.confetti);
    // Steam from the mugs (0.18.0): a few soft voxels that rise and fade.
    this.steam = new InstancedMesh(new BoxGeometry(VOXEL * 0.9, VOXEL * 0.9, VOXEL * 0.9), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), STEAM_MAX);
    this.steam.instanceMatrix.setUsage(DynamicDrawUsage);
    this.steam.count = 0;
    this.steam.frustumCulled = false;
    this.scene.add(this.steam);

    this.bubbles = new BubbleSystem(this.scene);
    this.installInput();
    this.resize();
  }

  private syncCount = 0;
  private warm: Object3D[] = [];
  /**
   * Block 10 (0.18.0): compile now the shaders that would otherwise compile on first use in
   * the middle of play (speech bubbles, confetti, decoration ghost and grid). Measured: the
   * first bubble froze the page 1.3–1.6 s under software GL (tens of ms on a real GPU, still a hitch).
   * Same lights as the real office (it runs after the first office sync), so the programs match.
   */
  private warmUpShaders(): void {
    const tex = new CanvasTexture(document.createElement('canvas'));
    const tmp: Object3D[] = [
      new Sprite(new SpriteMaterial({ map: tex, transparent: true, depthTest: false })),
      new Mesh(new BoxGeometry(1, 1, 1), GHOST_MATERIAL),
      new LineSegments(new BufferGeometry(), new LineBasicMaterial({ transparent: true, opacity: 0.6 })),
      new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false })),
    ];
    const confettiCount = this.confetti.count;
    // Nothing of this is ever seen: microscopic and (confetti) a collapsed instance.
    if (confettiCount === 0) { this.confetti.setMatrixAt(0, new Matrix4().makeScale(0, 0, 0)); this.confetti.instanceMatrix.needsUpdate = true; }
    this.confetti.count = Math.max(1, confettiCount);
    if (this.steam.count === 0) { this.steam.setMatrixAt(0, new Matrix4().makeScale(0, 0, 0)); this.steam.count = 1; }
    for (const o of tmp) { o.scale.setScalar(1e-4); this.scene.add(o); }
    // Asynchronous where the browser can link shaders in parallel (no frame waits for them).
    const done = () => {
      // Keep the materials alive: disposing them would release the compiled programs (three.js counts uses).
      for (const o of tmp) { this.scene.remove(o); (o as Mesh).geometry?.dispose(); }
      this.warm = tmp;
      if (confettiCount === 0 && this.confetti.count === 1) this.confetti.count = 0;
      if (!this.steamState.length) this.steam.count = 0;
    };
    this.renderer.compileAsync(this.scene, this.camera).then(done, done);
  }

  // ---------------------------------------------------------------- building
  private place(grid: VoxelGrid, fx: number, fy: number, fz: number, kind?: string, jitter = 0.04): Mesh {
    const m = new Mesh(meshVoxels(grid, { jitter }), VOXEL_MATERIAL);
    m.position.copy(fw(fx, fy, fz));
    m.castShadow = true;
    m.receiveShadow = true;
    if (kind) {
      m.userData.kind = kind;
      this.pickables.push(m);
    }
    this.scene.add(m);
    return m;
  }

  private shell: Mesh | null = null;
  private shellKey = '';
  private shellDims = '';
  /** Decoration preview of a finish not bought yet (null = show the real one). */
  private stylePreview: { wall: string; floor: string } | null = null;
  private realStyle = { wall: 'cream', floor: 'oak' };
  /** Prerelease 1 (D-132): which building the studio is in (windows and light). */
  private officeStage: RoomStage = 'room';

  /** Rebuilds the room shell when its finish changes (AW.C.3). */
  private applyRoomStyle(style: { wall: string; floor: string }): void {
    const key = `${style.wall}|${style.floor}`;
    const dimsKey = `${this.officeW}x${this.officeD}|${this.officeStage}`;
    if (dimsKey !== this.shellDims) { this.shellDims = dimsKey; this.shellKey = ''; }
    if (key === this.shellKey && this.shell) return;
    this.shellKey = key;
    if (this.shell) {
      this.scene.remove(this.shell);
      this.pickables = this.pickables.filter((p) => p !== this.shell);
      this.shell.geometry.dispose();
    }
    const shell = new Mesh(meshVoxels(buildRoomShell(style, { w: this.officeW * CELL, d: this.officeD * CELL }, this.officeStage), { jitter: 0.035, skipBottom: true }), VOXEL_MATERIAL);
    shell.receiveShadow = true;
    shell.userData.kind = 'floor';
    this.scene.add(shell);
    this.pickables.push(shell);
    this.shell = shell;
  }

  /**
   * 0.24.0: a soft light through the working day — cool and clear in the morning,
   * neutral at noon, golden in the late afternoon. Colours and intensities only
   * (no moving shadows: no flicker, no cost). World time: frozen while paused.
   */
  private tickDayLight(tick: number, dt: number): void {
    const target = (tick % 8) / 7;
    this.dayLight = this.dayLight < 0 ? target : this.dayLight + (target - this.dayLight) * (1 - Math.exp(-dt * 0.8));
    const d = this.dayLight;
    const mix = (a: number, b: number, c: number) => {
      const k = d < 0.5 ? d / 0.5 : (d - 0.5) / 0.5;
      const [x, y] = d < 0.5 ? [a, b] : [b, c];
      return TMP_COLOR_A.setHex(x).lerp(TMP_COLOR_B.setHex(y), k);
    };
    const lerp = (a: number, b: number, c: number) => (d < 0.5 ? a + (b - a) * (d / 0.5) : b + (c - b) * ((d - 0.5) / 0.5));
    if (this.sun) { this.sun.color.copy(mix(0xfff1de, 0xffe2bd, 0xffc993)); this.sun.intensity = lerp(1.8, 1.9, 1.75); }
    // Prerelease 1 (D-132): more glass, more daylight — the first room is the cosiest, the own building the brightest.
    const st = STAGE_LIGHT[this.officeStage];
    if (this.hemi) { this.hemi.color.copy(mix(0xf4f3ff, 0xfff3e2, 0xffe7cf)).lerp(TMP_COLOR_B.setHex(st.tint), 0.25); this.hemi.intensity = lerp(1.85, 1.9, 1.8) * st.ambient; }
    if (this.windowGlow) { this.windowGlow.color.copy(mix(0xd6ecff, 0xcfe6ff, 0xffc890)); this.windowGlow.intensity = lerp(1.0, 0.9, 1.15) * st.window; }
  }

  /** Sunlight and shadows cover the whole room, whatever its size. */
  private fitLight(): void {
    // The window glow sits in front of the building's main window (D-132).
    const win = stageWindows(this.officeStage, this.officeW * CELL, this.officeD * CELL).back[0];
    if (this.windowGlow && win) this.windowGlow.position.copy(fw(win[0] + win[1] / 2, 24, 6));
    const sun = this.sun;
    if (!sun) return;
    const c = fw(this.officeW * CELL / 2, 0, this.officeD * CELL / 2);
    const half = Math.max(5, Math.max(this.officeW, this.officeD) * CELL * VOXEL * 0.6);
    sun.target.position.set(c.x, 0, c.z);
    sun.position.set(c.x + 4.9, 9, c.z + 4.3);
    sun.shadow.camera.left = -half; sun.shadow.camera.right = half;
    sun.shadow.camera.top = half; sun.shadow.camera.bottom = -half;
    sun.shadow.camera.updateProjectionMatrix();
  }

  /** Decoration mode: try a finish before paying for it (null restores the real one). */
  previewRoomStyle(style: { wall: string; floor: string } | null, applied?: { wall: string; floor: string }): void {
    this.stylePreview = style;
    if (applied) this.realStyle = applied; // just bought: no flash of the old finish
    this.applyRoomStyle(style ?? this.realStyle);
  }

  private buildRoom(): void {
    this.applyRoomStyle(this.realStyle);
    // AJ4 (D-216): the poster and the cork board are furniture now (items on the 'wall' layer), drawn with the rest.
  }

  // ------------------------------------------------------------------ office
  /** World position of an office cell coordinate (cells may be fractional). */
  private cellToWorld(x: number, z: number, y = 0): Vector3 {
    return fw(x * CELL, y, z * CELL);
  }

  private buildItemGroup(item: PlacedItem, opts: { ghost?: boolean; owner?: Empirian } = {}): { group: Group; pick: Object3D[]; screenAnchor?: Group; mug?: Vector3; led?: Mesh } {
    const def = getItemDef(item.defId);
    const model = itemModel(def.model);
    const outer = new Group();
    const inner = new Group();
    outer.add(inner);
    // 0.43.0 (D-152): an object on a table stands on its top, turned with it.
    const onTop = item.on && this.lastState ? topPlacement(this.lastState.office, item) : null;
    const size = onTop ? { w: (def.top?.w ?? 1) / 2, d: (def.top?.d ?? 1) / 2 } : def.size;
    // Rotate around the footprint centre: inner holds the model at rot 0 centred on the origin.
    inner.position.set((-size.w * CELL * VOXEL) / 2, 0, (-size.d * CELL * VOXEL) / 2);
    if (onTop) {
      outer.position.copy(this.cellToWorld(onTop.cx, onTop.cz, onTop.y));
      outer.rotation.y = (onTop.rot * Math.PI) / 2;
    } else {
      const rs = rotatedSize(def, item.rot);
      outer.position.copy(this.cellToWorld(item.x + rs.w / 2, item.z + rs.d / 2));
      outer.rotation.y = (item.rot * Math.PI) / 2;
    }
    const pick: Object3D[] = [];
    const material = opts.ghost ? GHOST_MATERIAL : VOXEL_MATERIAL;
    // 0.31.0 (block 21): every voxel part of a piece of furniture shares one material, so they
    // are merged into a single mesh at the end (one draw call per item instead of one per part).
    const geos: BufferGeometry[] = [];
    const addPart = (grid: VoxelGrid, at: [number, number, number], _parent: Object3D) => {
      const g = meshVoxels(grid, { jitter: def.layer === 'floor' ? 0.02 : 0.04 });
      g.translate(at[0] * VOXEL, at[1] * VOXEL, at[2] * VOXEL);
      geos.push(g);
    };
    const flush = () => {
      if (!geos.length) return;
      const merged = geos.length > 1 ? mergeGeometries(geos) : geos[0]!;
      if (merged && merged !== geos[0]) for (const g of geos) g.dispose();
      const m = new Mesh(merged ?? geos[0]!, material);
      m.castShadow = !opts.ghost && def.layer !== 'floor';
      m.receiveShadow = !opts.ghost;
      m.userData.itemUid = item.uid;
      m.userData.kind = def.tap ?? tapKindFor(def.category);
      inner.add(m);
      pick.push(m);
    };
    // The framed cover shows the studio's real first game (0.19.0).
    const parts = def.id === 'framed_cover' ? [{ grid: framedCover(this.firstGameArt()), at: model.parts[0]!.at }] : model.parts;
    for (const part of parts) addPart(part.grid, part.at, inner);
    let screenAnchor: Group | undefined;
    let led: Mesh | undefined;
    let mugLocal: Vector3 | undefined;
    if (model.anchor && item.mounts) {
      const mx = model.anchor.monitorX;
      if (item.mounts.computer) {
        const pc = computerModel(item.mounts.computer);
        for (const part of pc.parts) addPart(part.grid, [part.at[0] + mx, part.at[1], part.at[2]], inner);
        screenAnchor = new Group();
        screenAnchor.position.set((pc.screen.x + mx) * VOXEL, pc.screen.y * VOXEL, pc.screen.z * VOXEL);
        screenAnchor.scale.set(pc.screen.w * VOXEL, pc.screen.h * VOXEL, 1);
        inner.add(screenAnchor);
        if (!opts.ghost) {
          // The computer's little light, under the screen (0.18.0): blinks while someone works.
          led = new Mesh(this.ledGeo, LED_OFF);
          led.position.set(0.42, -0.62, 0.01);
          screenAnchor.add(led);
        }
      }
      if (item.mounts.chair) for (const part of chairModel(item.mounts.chair)) addPart(part.grid, [part.at[0] + model.anchor.chairX, part.at[1], part.at[2]], inner);
      // Something personal on the desk, as its owner is (0.18.0; decorative only).
      // Prerelease 1 (D-133): objects chosen by the player replace the automatic one (slot A, then
      // slot B on the front-right corner), and an optional desk mat under the keyboard.
      if (item.personal && model.anchor.personal) {
        for (const o of deskObjectsPlaced(model.anchor, item.personal.items)) addPart(o.grid, o.at, inner);
        const mat = item.personal.mat ? DESK_MAT_COLORS[item.personal.mat] : 0;
        if (mat) addPart(deskMat(mat, 9, 5), deskMatAt(model.anchor.monitorX), inner);
      } else if (opts.owner && model.anchor.personal) addPart(personalItem(opts.owner.trait), model.anchor.personal, inner);
      // 0.31.0 (block 7): the second team's desks carry its pennant.
      if (opts.owner?.team === 'side' && model.anchor.mug) addPart(teamPennant(), [Math.round(model.anchor.mug[0] - 3.5), 10, 1], inner);
      if (model.anchor.mug && !opts.ghost) mugLocal = new Vector3(...model.anchor.mug).multiplyScalar(VOXEL);
    }
    if (model.light && !opts.ghost) {
      const light = new PointLight(0xffc670, 1.1, 3.2, 1.5);
      light.position.set(model.light[0] * VOXEL, model.light[1] * VOXEL, model.light[2] * VOXEL);
      inner.add(light);
    }
    flush();
    let mug: Vector3 | undefined;
    if (mugLocal) { outer.updateMatrixWorld(true); mug = inner.localToWorld(mugLocal.clone()); }
    return { group: outer, pick, screenAnchor, mug, led };
  }

  /** Rebuilds the furniture that changed (cheap when nothing did). */
  syncOffice(office: Office): void {
    // 0.31.0: the second team's members too (their desks carry its pennant).
    const key = `${office.w}x${office.d}|${office.size ?? 'room'}|${JSON.stringify(office.items)}|${JSON.stringify(office.rooms ?? [])}|${(this.lastState?.empirians ?? []).filter((e) => e.team === 'side').map((e) => e.id).join(',')}`;
    if (key === this.officeKey) return;
    this.officeKey = key;
    if (office.w !== this.officeW || office.d !== this.officeD || (office.size ?? 'room') !== this.officeStage) {
      // A bigger studio (AW.E.1): new walls and floor, grid and framing; furniture keeps its place.
      this.officeStage = office.size ?? 'room';
      this.officeW = office.w;
      this.officeD = office.d;
      if (this.decorGrid) { this.scene.remove(this.decorGrid); this.decorGrid.geometry.dispose(); this.decorGrid = null; if (this.decorMode) this.setDecorMode(true); }
      this.applyRoomStyle(this.stylePreview ?? this.realStyle);
      this.fitLight();
      this.resize();
    }
    const desk = founderDesk(office);
    const seen = new Set<string>();
    this.syncPartitions(office);
    this.syncRoomFloors(office);
    for (const item of office.items) {
      if (PARTITION_PIECES.includes(item.defId)) continue; // D-222: drawn all together (syncPartitions)
      seen.add(item.uid);
      const ownerId = desk?.uid === item.uid ? this.lastState?.founderId : item.assignedTo;
      const owner = ownerId ? this.lastState?.empirians.find((x) => x.id === ownerId) : undefined;
      const k = JSON.stringify(item) + (desk?.uid === item.uid ? '*' : '') + (owner?.trait ?? (owner ? '-' : '')) + (owner?.team === 'side' ? '#side' : '');
      const host = item.on ? office.items.find((i) => i.uid === item.on!.host) : undefined;
      const kk = (item.defId === 'framed_cover' ? k + JSON.stringify(this.firstGameArt()) : k) + (host ? `@${host.x},${host.z},${host.rot}` : '');
      const old = this.itemGroups.get(item.uid);
      if (old && old.key === kk) continue;
      if (old) this.removeItemGroup(item.uid);
      const built = this.buildItemGroup(item, { owner });
      if (built.mug || built.led) this.deskFx.set(item.uid, { mug: built.mug, led: built.led, phase: hash01(item.uid, 3) * 10 });
      this.scene.add(built.group);
      this.pickables.push(...built.pick);
      this.itemGroups.set(item.uid, { key: kk, group: built.group, pick: built.pick });
      if (desk?.uid === item.uid && built.screenAnchor) {
        this.screenAnchor = built.screenAnchor;
        built.screenAnchor.add(this.screenMesh);
        this.deskScreens.set(item.uid, this.screenMesh);
      } else if (built.screenAnchor) {
        // Every other monitor shows what its owner is doing too (block 3.1).
        const m = new Mesh(this.screenGeo, this.screens.material('off'));
        built.screenAnchor.add(m);
        this.deskScreens.set(item.uid, m);
      }
    }
    for (const uid of [...this.itemGroups.keys()]) if (!seen.has(uid)) this.removeItemGroup(uid);
    // Showcases changed (added, moved, removed): put every box back in its place.
    for (const b of this.productBoxes.values()) { b.mesh.removeFromParent(); b.mesh.geometry.dispose(); }
    this.pickables = this.pickables.filter((p) => p.userData.kind !== 'product');
    this.productBoxes.clear();
    if (this.lastState) this.syncProducts(this.lastState.projects);
    for (const b of this.museumMeshes.values()) { b.mesh.removeFromParent(); b.mesh.geometry.dispose(); }
    this.pickables = this.pickables.filter((p) => p.userData.kind !== 'museum');
    this.museumMeshes.clear();
    if (this.lastState) this.syncMuseum(this.lastState);
    this.labKey = '';
    if (this.lastState) this.syncLab(this.lastState);
    // Walkability, rug areas and points of interest for the Empirians.
    this.blocked = blockedCells(office);
    this.petsDirty = true; // pets re-check their spot and route against the new furniture
    this.rugRects = office.items
      .filter((i) => getItemDef(i.defId).layer === 'floor' && !getItemDef(i.defId).door)
      .map((i) => { const rs = rotatedSize(getItemDef(i.defId), i.rot); return [i.x * CELL, i.z * CELL, (i.x + rs.w) * CELL, (i.z + rs.d) * CELL]; });
    this.computePois(office);
    for (const [id, a] of this.actors) this.sendTo(a, id, a.targetName.replace(/^(stay|near):/, '').replace(/@.*$/, ''), true);
  }

  /**
   * Prerelease 1 (D-133) + M2 (0.42.0): sends an Empirian to a place without ever
   * standing on someone else.
   *  - A seat is its owner's: nobody else stands there, and its owner is never sent
   *    to a spot next to it instead (that left people standing beside their desk).
   *  - Any other spot already chosen by someone (the window, the dispenser, the
   *    board…) gives way to the nearest free floor cell next to it — never a chair.
   *  - Routes go around other people's chairs and around people standing still when
   *    they can (weighted path), so narrow aisles do not stop anyone.
   *  - No route: wait and retry with growing pauses; after a few tries, the closest
   *    reachable cell to the place (nobody stays frozen waiting for ever).
   */
  private sendTo(actor: EmpirianActor, id: string, name: string, force = false): void {
    const poi = this.pois[name];
    const W = this.officeW, D = this.officeD;
    const go = (key: string, f: boolean): boolean => {
      const ok = actor.goTo(key, this.pois, this.blocked, W, D, f, this.costFor(id));
      if (ok) { if (actor.failName === name) actor.routeFails = 0; return true; }
      if (actor.failName !== name) { actor.failName = name; actor.routeFails = 0; }
      actor.routeFails++;
      actor.retryAt = this.now + retryDelay(actor.routeFails);
      return false;
    };
    // Waiting before trying the same unreachable place again (not every frame).
    if (!force && actor.failName === name && this.now < actor.retryAt && (actor.targetName === `stay:${name}` || actor.targetName.startsWith(`near:${name}@`))) return;
    if (!poi) { go(name, force); return; }
    const own = this.isOwnSeat(id, name);
    if (own) {
      if (actor.targetName === name && !force) return;
      if (go(name, force) || actor.routeFails < MAX_ROUTE_FAILS) return;
      this.closestReachable(actor, id, name, poi);
      return;
    }
    // Someone else's destination closer than this (voxels; a cell is 6) is taken.
    const others: [number, number][] = [];
    for (const [oid, o] of this.actors) if (oid !== id && o.view.root.visible) others.push([o.target.x, o.target.z]);
    const free = (x: number, z: number) => others.every(([ox, oz]) => Math.hypot(ox - x, oz - z) >= 4.5);
    const onSeat = (x: number, z: number) => !!this.seatMask[Math.floor(x / CELL) + Math.floor(z / CELL) * W] && !name.startsWith('seat');
    if (free(poi.x, poi.z) && !onSeat(poi.x, poi.z)) {
      if (actor.targetName === name && !force) return;
      if (go(name, force) || actor.routeFails < MAX_ROUTE_FAILS) return;
      this.closestReachable(actor, id, name, poi);
      return;
    }
    const key = `${name}@${id}`;
    const mine = this.pois[key];
    if (!force && actor.targetName === key && mine && free(mine.x, mine.z)) return;
    const best = nearestStandingCell(poi.x, poi.z, this.blocked, W, D, { avoid: this.seatMask, taken: others, reach: reachableCells(actor.pos, this.blocked, W, D) });
    if (!best) { if (!go(name, force) && actor.routeFails >= MAX_ROUTE_FAILS) this.closestReachable(actor, id, name, poi); return; }
    // Facing what the spot was about (the window, the board, the people celebrating).
    const look = Math.hypot(poi.x - best[0], poi.z - best[1]) > 1 ? Math.atan2(poi.x - best[0], poi.z - best[1]) : poi.heading;
    this.pois[key] = { x: best[0], z: best[1], heading: name === 'center' || name === 'window' ? poi.heading : look, pose: poi.pose === 'sit' || poi.pose === 'lounge' ? 'stand' : poi.pose };
    go(key, true);
  }

  /** Is this point of interest the seat that belongs to this person? */
  private isOwnSeat(id: string, name: string): boolean {
    if (name === `seat:${id}`) return true;
    return name === 'seat' && id === this.lastState?.founderId;
  }

  /**
   * M2: the place cannot be reached (furniture closed it off). Instead of waiting for
   * ever, go to the reachable free cell closest to it and carry on from there.
   */
  private closestReachable(actor: EmpirianActor, id: string, name: string, poi: Poi): void {
    const others: [number, number][] = [];
    for (const [oid, o] of this.actors) if (oid !== id && o.view.root.visible) others.push([o.target.x, o.target.z]);
    const reach = reachableCells(actor.pos, this.blocked, this.officeW, this.officeD);
    const best = nearestStandingCell(poi.x, poi.z, this.blocked, this.officeW, this.officeD, { avoid: this.seatMask, taken: others, reach })
      ?? nearestStandingCell(poi.x, poi.z, this.blocked, this.officeW, this.officeD, { reach });
    if (!best) return;
    const key = `near:${name}@${id}`;
    this.pois[key] = { x: best[0], z: best[1], heading: Math.atan2(poi.x - best[0], poi.z - best[1]), pose: 'stand' };
    actor.goTo(key, this.pois, this.blocked, this.officeW, this.officeD, true, this.costFor(id));
    actor.retryAt = this.now + retryDelay(actor.routeFails + 1);
  }

  /**
   * M2: per-cell extra cost for this person's route — other people's chairs, and
   * cells where someone is standing still (walk around them when there is room).
   */
  private costFor(id: string): Uint8Array {
    const W = this.officeW, D = this.officeD;
    const c = new Uint8Array(W * D);
    const ownSeat = this.pois[id === this.lastState?.founderId ? 'seat' : `seat:${id}`];
    const ownCell = ownSeat ? Math.floor(ownSeat.x / CELL) + Math.floor(ownSeat.z / CELL) * W : -1;
    for (let k = 0; k < c.length; k++) if (this.seatMask[k] && k !== ownCell) c[k] = SEAT_COST;
    for (const [oid, o] of this.actors) {
      if (oid === id || !o.view.root.visible || o.path.length) continue;
      const k = Math.floor(o.pos[0] / CELL) + Math.floor(o.pos[1] / CELL) * W;
      if (k >= 0 && k < c.length) c[k] = Math.max(c[k]!, IDLE_COST);
    }
    return c;
  }

  /**
   * D-222: every room wall and doorway of the office as one mesh (plus one for the glass), joined
   * up with their neighbours. Rebuilt only when a wall changes; `hide` leaves out the piece being moved.
   */
  private syncPartitions(office: Office, hide?: string): void {
    const cells: PartCell[] = office.items.filter((it) => PARTITION_PIECES.includes(it.defId) && it.uid !== hide)
      .map((it) => ({ x: it.x, z: it.z, kind: it.defId === 'door_frame' ? 'door' : it.defId === 'wall_glass' ? 'glass' : 'plain' }));
    const key = `${office.w}x${office.d}|${cells.map((c) => `${c.x},${c.z},${c.kind}`).join(';')}`;
    if (key === this.partitionKey) return;
    this.partitionKey = key;
    for (const m of this.partitionMeshes) { m.removeFromParent(); m.geometry.dispose(); }
    this.pickables = this.pickables.filter((p) => !p.userData.partition);
    this.partitionMeshes = [];
    const built = buildPartitions(office.w, office.d, cells);
    if (!built) return;
    const origin = this.cellToWorld(0, 0);
    const solid = new Mesh(meshVoxels(built.solid, { jitter: 0.03 }), VOXEL_MATERIAL);
    solid.position.copy(origin);
    solid.castShadow = true;
    solid.receiveShadow = true;
    solid.userData.partition = true;
    this.partitionMeshes.push(solid);
    if (built.glass) {
      const glass = new Mesh(meshVoxels(built.glass, { jitter: 0 }), PARTITION_GLASS);
      glass.position.copy(origin);
      glass.renderOrder = 2;
      glass.userData.partition = true;
      this.partitionMeshes.push(glass);
    }
    for (const m of this.partitionMeshes) { this.scene.add(m); this.pickables.push(m); }
  }

  /** D-222: each room's floor softly tinted in its kind's colour, so the zones read at a glance. */
  private syncRoomFloors(office: Office): void {
    for (const m of this.roomFloors) { m.removeFromParent(); m.geometry.dispose(); (m.material as MeshBasicMaterial).dispose(); }
    this.roomFloors = [];
    for (const r of office.rooms ?? []) {
      const def = roomDef(r.kind);
      if (!def) continue;
      // The floor inside the walls (up to the building's own wall where the room leans on it).
      const x0 = r.x === 0 ? 0 : r.x + 0.5, z0 = r.z === 0 ? 0 : r.z + 0.5;
      const x1 = r.x + r.w - 0.5, z1 = r.z + r.d - 0.5;
      const m = new Mesh(new PlaneGeometry((x1 - x0) * CELL * VOXEL, (z1 - z0) * CELL * VOXEL), new MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.32, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.copy(this.cellToWorld((x0 + x1) / 2, (z0 + z1) / 2, 0.06));
      m.renderOrder = 1;
      this.scene.add(m);
      this.roomFloors.push(m);
    }
  }

  /** D-222: the wall or doorway under a hit on the walls' mesh. */
  private partitionUidAt(point: Vector3): string | undefined {
    const o = this.cellToWorld(0, 0);
    const cx = Math.floor((point.x - o.x) / (CELL * VOXEL)), cz = Math.floor((point.z - o.z) / (CELL * VOXEL));
    const items = this.lastState?.office.items ?? [];
    // A hit on a face lands on the cell's edge: try the cell and its neighbours, nearest first.
    for (const [dx, dz] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const it = items.find((i) => i.x === cx + dx && i.z === cz + dz && PARTITION_PIECES.includes(i.defId));
      if (it) return it.uid;
    }
    return undefined;
  }

  /** The placed piece a raycast hit belongs to (a wall of a room included). */
  private hitUid(h: { object: Object3D; point: Vector3 }): string | undefined {
    return (h.object.userData.itemUid as string | undefined) ?? (h.object.userData.partition ? this.partitionUidAt(h.point) : undefined);
  }

  private removeItemGroup(uid: string): void {
    const g = this.itemGroups.get(uid);
    if (!g) return;
    if (this.screenAnchor && g.group.getObjectById(this.screenAnchor.id)) {
      this.screenMesh.removeFromParent();
      this.screenAnchor = null;
    }
    this.deskScreens.delete(uid);
    this.deskFx.delete(uid);
    g.group.removeFromParent();
    g.group.traverse((o) => { if (o instanceof Mesh && o !== this.screenMesh && o.geometry !== this.screenGeo && o.geometry !== this.ledGeo) o.geometry.dispose(); });
    this.pickables = this.pickables.filter((p) => !g.pick.includes(p));
    this.itemGroups.delete(uid);
  }

  private nearestFreeCell(vx: number, vz: number, exclude?: [number, number]): [number, number] {
    let best: [number, number] = [vx, vz];
    let bestD = Infinity;
    for (let z = 0; z < this.officeD; z++)
      for (let x = 0; x < this.officeW; x++) {
        if (this.blocked[x + z * this.officeW] || this.seatMask[x + z * this.officeW]) continue;
        const cx = x * CELL + CELL / 2, cz = z * CELL + CELL / 2;
        if (exclude && Math.abs(cx - exclude[0]) < CELL && Math.abs(cz - exclude[1]) < CELL) continue;
        const dd = (cx - vx) ** 2 + (cz - vz) ** 2;
        if (dd < bestD) { bestD = dd; best = [cx, cz]; }
      }
    return best;
  }

  private computePois(office: Office): void {
    const pois: Record<string, Poi> = {};
    // M2: every desk chair is somebody's place (or will be): never a spot to stand on.
    this.seatMask = new Uint8Array(this.officeW * this.officeD);
    for (const it of office.items) {
      if (getItemDef(it.defId).category !== 'desk') continue;
      const sp = useSpot(it);
      if (!sp) continue;
      const k = Math.floor(sp.vx / CELL) + Math.floor(sp.vz / CELL) * this.officeW;
      if (k >= 0 && k < this.seatMask.length) this.seatMask[k] = 1;
    }
    const center = this.nearestFreeCell(30, 31);
    pois.center = { x: center[0], z: center[1], heading: Math.PI * 0.25, pose: 'stand' };
    const win = this.nearestFreeCell(46, 15);
    pois.window = { x: win[0], z: win[1], heading: Math.PI, pose: 'think' };
    const desk = founderDesk(office);
    const seat = desk ? useSpot(desk) : null;
    if (seat) {
      pois.seat = { x: seat.vx, z: seat.vz, heading: seat.heading, pose: 'sit' };
      const side = this.nearestFreeCell(seat.vx + 8, seat.vz + 4, [seat.vx, seat.vz]);
      pois.side = { x: side[0], z: side[1], heading: Math.PI * 0.25, pose: 'raise' };
    } else {
      pois.seat = pois.side = { ...pois.center, pose: 'raise' };
    }
    let bestRest = -1;
    let bestDrink = 0;
    for (const it of office.items) {
      const def = getItemDef(it.defId);
      const sp = useSpot(it);
      const e = def.effects ?? {};
      if (sp && sp.pose === 'lounge' && e.rest !== undefined && e.rest > bestRest) {
        bestRest = e.rest;
        pois.beanbag = { x: sp.vx, z: sp.vz, heading: sp.heading + Math.PI, pose: 'lounge' };
      }
      if (sp && e.coffee) pois.coffee = { x: sp.vx, z: sp.vz, heading: sp.heading, pose: 'stand' };
      // AW.B: the best drink source (coffee machine over water cooler).
      if (sp && e.drink && e.drink > bestDrink) { bestDrink = e.drink; pois.drink = { x: sp.vx, z: sp.vz, heading: sp.heading, pose: 'stand' }; }
      if (sp && e.inspiration && e.inspiration > 1) pois.whiteboard = { x: sp.vx, z: sp.vz, heading: sp.heading, pose: 'think' };
      // 0.22.0: interaction points by use — the pose says what they do there.
      if (sp && def.use === 'read') pois.shelf = { x: sp.vx, z: sp.vz, heading: sp.heading, pose: 'read' };
      if (sp && def.use === 'browse') pois.cabinet = { x: sp.vx, z: sp.vz, heading: sp.heading, pose: 'think' };
      if (sp && def.use === 'play') pois.arcade = { x: sp.vx, z: sp.vz, heading: sp.heading, pose: 'play' };
      if (sp && def.use === 'watch') pois.tv = { x: sp.vx, z: sp.vz, heading: sp.heading, pose: 'watch' };
      if (def.use === 'meet') {
        // Two places at the ends of the table, facing each other (chats happen here when there is one).
        const rs = rotatedSize(def, it.rot);
        const cx = (it.x + rs.w / 2) * CELL, cz = (it.z + rs.d / 2) * CELL;
        const alongX = rs.w >= rs.d;
        const a = this.nearestFreeCell(alongX ? it.x * CELL - 2 : cx, alongX ? cz : it.z * CELL - 2);
        const b = this.nearestFreeCell(alongX ? (it.x + rs.w) * CELL + 2 : cx, alongX ? cz : (it.z + rs.d) * CELL + 2, a);
        pois['meet:a'] = { x: a[0], z: a[1], heading: Math.atan2(cx - a[0], cz - a[1]), pose: 'stand' };
        pois['meet:b'] = { x: b[0], z: b[1], heading: Math.atan2(cx - b[0], cz - b[1]), pose: 'stand' };
      }
      if (def.category === 'plant' && !pois.plant) {
        const rs = rotatedSize(def, it.rot);
        const c = this.nearestFreeCell((it.x + rs.w / 2) * CELL, (it.z + rs.d + 0.5) * CELL);
        const dx = (it.x + rs.w / 2) * CELL - c[0], dz = (it.z + rs.d / 2) * CELL - c[1];
        pois.plant = { x: c[0], z: c[1], heading: Math.atan2(dx, dz), pose: 'stand' };
      }
    }
    this.pois = pois;
  }

  /**
   * D-133: nobody stands inside the piece being placed — whoever is there steps to
   * the nearest free cell (the world is paused while decorating, so at once).
   */
  private stepAside(r: { x: number; z: number; w: number; d: number }): void {
    const inside = (x: number, z: number) => x >= r.x * CELL - 2 && x < (r.x + r.w) * CELL + 2 && z >= r.z * CELL - 2 && z < (r.z + r.d) * CELL + 2;
    const used: [number, number][] = [...this.actors.values()].map((a) => [a.pos[0], a.pos[1]] as [number, number]);
    for (const a of this.actors.values()) {
      if (!a.view.root.visible || !inside(a.pos[0], a.pos[1])) continue;
      if (a.target.pose === 'sit') continue; // at a desk: the seat is kept free by the placement rules
      let best: [number, number] | null = null, bd = Infinity;
      for (let z = 0; z < this.officeD; z++) for (let x = 0; x < this.officeW; x++) {
        if (this.blocked[x + z * this.officeW]) continue;
        const cx = x * CELL + CELL / 2, cz = z * CELL + CELL / 2;
        if (inside(cx, cz) || used.some(([ux, uz]) => Math.hypot(ux - cx, uz - cz) < 4.5)) continue;
        const dd = (cx - a.pos[0]) ** 2 + (cz - a.pos[1]) ** 2;
        if (dd < bd) { bd = dd; best = [cx, cz]; }
      }
      if (!best) continue;
      a.pos = best;
      a.path = [];
      a.targetName = 'stay:aside';
      a.target = { x: best[0], z: best[1], heading: a.view.heading, pose: 'stand' };
      a.view.snap = true;
      used.push(best);
    }
  }

  // ----------------------------------------------------------- decor mode
  setDecorMode(on: boolean): void {
    this.decorMode = on;
    if (on && !this.decorGrid) {
      const pts: number[] = [];
      const y = (FLOOR_Y + 0.3) * VOXEL;
      for (let x = 0; x <= this.officeW; x++) { const a = fw(x * CELL, 0, 0), b = fw(x * CELL, 0, this.officeD * CELL); pts.push(a.x, y, a.z, b.x, y, b.z); }
      for (let z = 0; z <= this.officeD; z++) { const a = fw(0, 0, z * CELL), b = fw(this.officeW * CELL, 0, z * CELL); pts.push(a.x, y, a.z, b.x, y, b.z); }
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pts, 3));
      this.decorGrid = new LineSegments(geo, new LineBasicMaterial({ color: 0xfff7e8, transparent: true, opacity: 0.75, depthWrite: false }));
      this.scene.add(this.decorGrid);
    }
    if (this.decorGrid) this.decorGrid.visible = on && this.gridOn;
    if (!on) { this.setGhost(null); this.setValidCells(null); this.setViewInset(0, 0, 0, 0); }
  }

  setGridVisible(on: boolean): void {
    this.gridOn = on;
    if (this.decorGrid) this.decorGrid.visible = this.decorMode && on;
  }

  /**
   * The UI covers `top`, `bottom`, `left` and `right` px: frame the room in the space left free (D-133: the
   * editor's bars; D-212: a section panel beside the office). The camera glides there (about 0.2 s) unless
   * `instant`.
   */
  setViewInset(top: number, bottom: number, left = 0, right = 0, instant = false): void {
    const goal = { top: Math.max(0, Math.round(top)), bottom: Math.max(0, Math.round(bottom)), left: Math.max(0, Math.round(left)), right: Math.max(0, Math.round(right)) };
    const g = this.insetGoal;
    if (goal.top === g.top && goal.bottom === g.bottom && goal.left === g.left && goal.right === g.right) return;
    this.insetGoal = goal;
    let reduce = false;
    try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browsers */ }
    if (instant || reduce) { this.insetT0 = -1; this.viewInset = { ...goal }; this.resize(); return; }
    this.insetFrom = { ...this.viewInset };
    this.insetT0 = performance.now();
  }
  private stepInset(): void {
    if (this.insetT0 < 0) return;
    const k = Math.min(1, (performance.now() - this.insetT0) / 220);
    const e = 1 - (1 - k) * (1 - k) * (1 - k);
    const f = this.insetFrom, g = this.insetGoal;
    this.viewInset = { top: f.top + (g.top - f.top) * e, bottom: f.bottom + (g.bottom - f.bottom) * e, left: f.left + (g.left - f.left) * e, right: f.right + (g.right - f.right) * e };
    if (k >= 1) this.insetT0 = -1;
    this.resize();
  }

  /** Shows a translucent preview of an item; tinted by validity. */
  setGhost(g: { defId: string; x: number; z: number; rot: Rot; valid: boolean; hideUid?: string; on?: { host: string; sx: number; sz: number } } | null): void {
    const key = g ? `${g.defId}|${g.x}|${g.z}|${g.rot}|${g.valid}|${g.hideUid ?? ''}|${g.on ? `${g.on.host}:${g.on.sx},${g.on.sz}` : ''}` : '';
    if (key === this.ghostKey) return;
    this.ghostKey = key;
    this.ghostLayer = g ? getItemDef(g.defId).layer : null;
    if (this.ghost) {
      this.ghost.removeFromParent();
      this.ghost.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); });
      this.ghost = null;
    }
    // A table being moved takes what stands on it along (hidden with it until it lands).
    const onHidden = new Set((this.lastState?.office.items ?? []).filter((i) => g?.hideUid && i.on?.host === g.hideUid).map((i) => i.uid));
    for (const [uid, v] of this.itemGroups) v.group.visible = !(g?.hideUid && (uid === g.hideUid || onHidden.has(uid)));
    if (this.lastState) this.syncPartitions(this.lastState.office, g?.hideUid); // D-222: a wall being moved leaves its place
    this.ghostRect = null;
    if (!g) return;
    const def = getItemDef(g.defId);
    GHOST_MATERIAL.color.setHex(g.valid ? 0x9ff0c8 : 0xff8a7a);
    if (def.layer === 'top') {
      // 0.43.0 (D-152): an object for a table — its outline on the table top (or nothing yet: no table).
      if (!g.on) return;
      const ghostItem: PlacedItem = { uid: '__ghost', defId: g.defId, x: g.x, z: g.z, rot: g.rot, on: g.on };
      const at = this.lastState ? topPlacement(this.lastState.office, ghostItem) : null;
      if (!at) return;
      const built = this.buildItemGroup(ghostItem, { ghost: true });
      const ts = topSize(def, at.rot);
      const tile = new Mesh(new PlaneGeometry((ts.w / 2) * CELL * VOXEL, (ts.d / 2) * CELL * VOXEL), new MeshBasicMaterial({ color: g.valid ? 0x4fae95 : 0xe2675a, transparent: true, opacity: 0.55, depthWrite: false }));
      tile.rotation.x = -Math.PI / 2;
      tile.position.copy(this.cellToWorld(at.cx, at.cz, at.y + 0.1));
      this.ghost = new Group();
      this.ghost.add(built.group, tile);
      this.scene.add(this.ghost);
      return;
    }
    { const r = rotatedSize(def, g.rot); this.ghostRect = { x: g.x, z: g.z, w: r.w, d: r.d }; if (def.layer !== 'wall') this.stepAside(this.ghostRect); }
    const built = this.buildItemGroup({ uid: '__ghost', defId: g.defId, x: g.x, z: g.z, rot: g.rot, ...(def.category === 'desk' ? { mounts: { computer: 'pc_basic', chair: 'chair_basic' } } : {}) }, { ghost: true });
    // Footprint tile under the ghost (a picture has none: its tinted outline on the wall says it all).
    const rs = rotatedSize(def, g.rot);
    const tile = new Mesh(new PlaneGeometry(rs.w * CELL * VOXEL, rs.d * CELL * VOXEL), new MeshBasicMaterial({ color: g.valid ? 0x4fae95 : 0xe2675a, transparent: true, opacity: 0.45, depthWrite: false }));
    tile.rotation.x = -Math.PI / 2;
    tile.position.copy(this.cellToWorld(g.x + rs.w / 2, g.z + rs.d / 2, 0.15));
    tile.visible = def.layer !== 'wall';
    this.ghost = new Group();
    this.ghost.add(built.group, tile);
    this.scene.add(this.ghost);
  }

  /** B3: the screen box (CSS px) of the piece or zone being placed, for overlays that must keep clear of it. */
  ghostScreenRect(): { left: number; top: number; right: number; bottom: number } | null {
    const r = this.ghostRect;
    if (!r) return null;
    const pts = [[r.x, r.z], [r.x + r.w, r.z], [r.x, r.z + r.d], [r.x + r.w, r.z + r.d]].flatMap(([x, z]) => [this.project(this.cellToWorld(x!, z!)), this.project(this.cellToWorld(x!, z!, 30))]);
    return { left: Math.min(...pts.map((p) => p.x)), right: Math.max(...pts.map((p) => p.x)), top: Math.min(...pts.map((p) => p.y)), bottom: Math.max(...pts.map((p) => p.y)) };
  }

  /** B3: the placed piece under a screen point (decoration), or null. */
  itemUidAt(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.raycaster.setFromCamera(new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1), this.camera);
    for (const h of this.visibleHits()) { const uid = this.hitUid(h); if (uid) return uid; }
    return null;
  }

  /** B3 (D-206): a ready-made zone's preview — all its pieces at once, tinted by whether they fit. */
  setKitGhost(g: { parts: { defId: string; x: number; z: number; rot: Rot }[]; box: { x: number; z: number; w: number; d: number }; valid: boolean } | null): void {
    const key = g ? `kit|${g.valid}|${g.parts.map((p) => `${p.defId}:${p.x},${p.z},${p.rot}`).join(';')}` : '';
    if (key === this.ghostKey) return;
    this.setGhost(null);
    this.ghostKey = key;
    if (!g) return;
    GHOST_MATERIAL.color.setHex(g.valid ? 0x9ff0c8 : 0xff8a7a);
    this.ghostRect = { ...g.box };
    this.stepAside(this.ghostRect);
    this.ghost = new Group();
    let i = 0;
    for (const p of g.parts) {
      const def = getItemDef(p.defId);
      this.ghost.add(this.buildItemGroup({ uid: `__ghost${i++}`, defId: p.defId, x: p.x, z: p.z, rot: p.rot, ...(def.category === 'desk' ? { mounts: { computer: 'pc_basic', chair: 'chair_basic' } } : {}) }, { ghost: true }).group);
    }
    const tile = new Mesh(new PlaneGeometry(g.box.w * CELL * VOXEL, g.box.d * CELL * VOXEL), new MeshBasicMaterial({ color: g.valid ? 0x4fae95 : 0xe2675a, transparent: true, opacity: 0.4, depthWrite: false }));
    tile.rotation.x = -Math.PI / 2;
    tile.position.copy(this.cellToWorld(g.box.x + g.box.w / 2, g.box.z + g.box.d / 2, 0.15));
    this.ghost.add(tile);
    this.scene.add(this.ghost);
  }

  /** B3 (D-206): soft tiles on every floor cell where a tap would put the piece (null hides them). */
  setValidCells(cells: [number, number][] | null): void {
    if (this.validTiles) { this.validTiles.removeFromParent(); this.validTiles.geometry.dispose(); this.validTiles = null; }
    if (!cells || !cells.length) return;
    const pos: number[] = [];
    const m = 0.12; // a little gap: the tiles read as spots, not as one green carpet
    for (const [x, z] of cells) {
      const a = this.cellToWorld(x + m, z + m, 0.1), b = this.cellToWorld(x + 1 - m, z + m, 0.1), c = this.cellToWorld(x + 1 - m, z + 1 - m, 0.1), d = this.cellToWorld(x + m, z + 1 - m, 0.1);
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, a.x, a.y, a.z, d.x, d.y, d.z, c.x, c.y, c.z);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    this.validTiles = new Mesh(geo, new MeshBasicMaterial({ color: 0x7fd8b4, transparent: true, opacity: 0.38, depthWrite: false, side: DoubleSide }));
    this.validTiles.renderOrder = 1;
    this.scene.add(this.validTiles);
  }

  /** Screen position (CSS px) of the centre of an office cell (tests / debug). */
  cellScreenPos(x: number, z: number): { x: number; y: number } {
    return this.project(this.cellToWorld(x + 0.5, z + 0.5));
  }

  /** AJ4: screen position (CSS px) of a point on a wall, `at` cells along it, `vy` voxels above the floor (tests / debug). */
  wallScreenPos(wall: 'back' | 'left', at: number, vy = 24): { x: number; y: number } {
    return this.project(wall === 'back' ? fw(at * CELL, vy, 0) : fw(0, vy, at * CELL));
  }

  /** Office cell under a screen point (null if outside the floor). */
  floorCellAt(clientX: number, clientY: number): [number, number] | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new Vector3();
    if (!this.raycaster.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -FLOOR_Y * VOXEL), hit)) return null;
    const vx = hit.x / VOXEL - WALL, vz = hit.z / VOXEL - WALL;
    const cx = Math.floor(vx / CELL), cz = Math.floor(vz / CELL);
    if (cx < 0 || cz < 0 || cx >= this.officeW || cz >= this.officeD) return null;
    return [cx, cz];
  }

  /**
   * AJ4 (D-216): the point on the back or left wall under a screen point (the nearer of the two), or null.
   * Pictures follow it while being placed; without it (a point on the floor) the nearer wall to that cell counts.
   */
  private ghostOnWall(): boolean {
    return this.ghostLayer === 'wall';
  }

  wallAt(clientX: number, clientY: number): WallPoint | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const ray = this.raycaster.ray;
    let best: WallPoint | null = null, bestD = Infinity;
    const walls: ['back' | 'left', Plane][] = [['back', new Plane(new Vector3(0, 0, 1), -WALL * VOXEL)], ['left', new Plane(new Vector3(1, 0, 0), -WALL * VOXEL)]];
    for (const [wall, plane] of walls) {
      const hit = new Vector3();
      if (!ray.intersectPlane(plane, hit)) continue;
      const vx = hit.x / VOXEL - WALL, vy = hit.y / VOXEL - FLOOR_Y, vz = hit.z / VOXEL - WALL;
      if (vy < 0 || vy > ROOM.wallH + 6) continue;
      const along = wall === 'back' ? vx : vz, len = (wall === 'back' ? this.officeW : this.officeD) * CELL;
      if (along < 0 || along > len) continue;
      const d = hit.distanceTo(ray.origin);
      if (d < bestD) { bestD = d; best = { wall, at: along / CELL }; }
    }
    return best;
  }

  /**
   * 0.43.0 (D-152): the table top under a screen point, if any (the nearest one to
   * the camera), with the point in slots of the table's own frame.
   */
  surfaceAt(clientX: number, clientY: number): SurfacePoint | null {
    const office = this.lastState?.office;
    if (!office) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    let best: SurfacePoint | null = null;
    let bestDist = Infinity;
    const hit = new Vector3();
    for (const it of office.items) {
      const def = getItemDef(it.defId);
      const surf = def.surface;
      if (!surf || it.on) continue;
      if (!this.raycaster.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -(FLOOR_Y + surf.h) * VOXEL), hit)) continue;
      const ox = (hit.x / VOXEL - WALL) / CELL, oz = (hit.z / VOXEL - WALL) / CELL;
      const [lx, lz] = fromOffice(def, it.x, it.z, it.rot, ox, oz);
      const sx = lx * 2, sz = lz * 2;
      if (sx < surf.x || sz < surf.z || sx > surf.x + surf.w || sz > surf.z + surf.d) continue;
      const dist = hit.distanceTo(this.raycaster.ray.origin);
      if (dist < bestDist) { bestDist = dist; best = { host: it.uid, sx, sz }; }
    }
    return best;
  }

  // ------------------------------------------------------------------ camera
  setCameraMode(mode: CameraMode): void {
    this.camMode = mode;
    this.resize();
  }

  getCameraMode(): CameraMode {
    return this.camMode;
  }

  /** Founder creation: zoom on the Empirian. */
  /** Editor spot: the free floor cell closest to the camera (nothing in front of the character). */
  private focusSpot(): Poi {
    let best: [number, number] = [30, 31];
    let score = -1;
    for (let z = 1; z < this.officeD; z++) for (let x = 1; x < this.officeW; x++) {
      if (this.blocked[x + z * this.officeW]) continue;
      // Front-most, but not glued to the edge, and with free cells in front (towards the camera).
      const front = (x + 1 < this.officeW ? this.blocked[x + 1 + z * this.officeW] ?? 0 : 0) + (z + 1 < this.officeD ? this.blocked[x + (z + 1) * this.officeW] ?? 0 : 0);
      const sc = x + z - front * 3 - (x === this.officeW - 1 || z === this.officeD - 1 ? 1 : 0);
      if (sc > score) { score = sc; best = [x * CELL + CELL / 2, z * CELL + CELL / 2]; }
    }
    return { x: best[0], z: best[1], heading: Math.PI * 0.25, pose: 'stand' };
  }

  /** Founder creation / appearance editor: one Empirian alone at the front of the room (others hidden). */
  setFocus(on: boolean, id?: string): void {
    this.focus = on;
    this.focusId = on ? id ?? null : null;
    for (const [aid, a] of this.actors) {
      if (on && this.focusId && aid !== this.focusId) a.view.root.visible = false;
      else a.view.root.visible = true;
      if (on && (!this.focusId || aid === this.focusId)) {
        a.savedPos ??= [...a.pos] as [number, number];
        // Settle into a calm standing pose even while the world is paused.
        a.view.pose = 'stand';
        a.view.animate(0, 1, 'idle', 100, false, 1);
      } else if (!on && a.savedPos) {
        a.pos = a.savedPos;
        a.savedPos = undefined;
      }
    }
    this.resize();
  }

  /** B1 (D-203): the size last applied; checked now and then in case no event said it changed. */
  private sized = { w: 0, h: 0 };
  /** Cheap check (every few frames): redo the framing if the stage no longer has the size it was framed for. */
  checkSize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w !== this.sized.w || h !== this.sized.h) this.resize();
  }

  resize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.sized = { w, h };
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    const fs = this.focusId ? this.focusSpot() : null;
    // Room size relative to the starting room (10×8 cells): bigger studios are framed wider.
    const grow = Math.max(this.officeW / 10, this.officeD / 8);
    const roomCenter = fw(this.officeW * CELL / 2 - 2, 16, this.officeD * CELL / 2);
    const free = !this.shot && !this.focus;
    // D-222: in a big building the camera may get as close as in the first room (the grow of the old own building, 2.6, is the reference).
    this.rig.setRoom(this.officeW * CELL * VOXEL / 2, this.officeD * CELL * VOXEL / 2, CAM_LIMITS.zoomMax * Math.max(1, grow / 2.6));
    const target = this.shot ? fw(this.shot.x, this.shot.y, this.shot.z) : fs ? fw(fs.x, 11, fs.z) : this.focus ? fw(30, 11, 31) : roomCenter.clone().add(new Vector3(this.rig.cur.panX, 0, this.rig.cur.panZ));
    // Fit the diorama: by height in landscape, by width in portrait.
    let viewH = this.shot ? this.shot.viewH : this.focus ? 2.2 : 6.1 * grow;
    if (!this.focus && !this.shot && aspect < 1.35) viewH = Math.max(viewH, (7.7 * grow) / aspect);
    if (free) viewH /= this.zoomLevel;
    // D-133: with the editor's bars on screen, frame the room in the space left between them.
    const inset = free ? this.viewInset : { top: 0, bottom: 0, left: 0, right: 0 };
    const usable = Math.max(120, h - inset.top - inset.bottom);
    const usableW = Math.max(160, w - inset.left - inset.right);
    // The band must be as tall as the room needs; the width rule (portrait) stays as it was.
    if (usable < h) viewH = Math.max(viewH, ((6.1 * grow) / this.zoomLevel) * (h / usable));
    // D-212: beside a panel, the free strip must be as wide as the room needs.
    if (usableW < w) viewH = Math.max(viewH, ((8.8 * grow) / this.zoomLevel) * (w / usableW) / aspect);
    const viewW = viewH * aspect;
    // Shift so the room's centre sits in the middle of the usable band.
    const shift = viewH * ((inset.top + usable / 2) / h - 0.5);
    const shiftX = viewW * ((inset.left + usableW / 2) / w - 0.5);
    this.camera.left = -viewW / 2 - shiftX;
    this.camera.right = viewW / 2 - shiftX;
    this.camera.top = viewH / 2 + shift;
    this.camera.bottom = -viewH / 2 + shift;
    // True isometric: elevation ≈ 35.26°; dimetric: 30° (ART_DIRECTION §4.1).
    const elev = this.camMode === 'iso' ? Math.atan(1 / Math.SQRT2) : Math.PI / 6;
    const dist = 20;
    const horiz = Math.cos(elev) * dist;
    const yawA = Math.PI / 4 + (free ? this.rig.cur.yaw : 0);
    this.camera.position.set(target.x + horiz * Math.sin(yawA), target.y + Math.sin(elev) * dist, target.z + horiz * Math.cos(yawA));
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
  }

  // --------------------------------------------------------------- empirians
  ensureEmpirian(id: string, appearance: Appearance): EmpirianView {
    const existing = this.actors.get(id);
    if (existing) return existing.view;
    const view = new EmpirianView(appearance, id);
    const actor = new EmpirianActor(view, this.pois.center ?? FIXED_POIS.center!);
    this.actors.set(id, actor);
    this.scene.add(view.root);
    view.root.traverse((o) => {
      if (o instanceof Mesh) this.pickables.push(o);
    });
    return view;
  }

  removeEmpirian(id: string): void {
    const actor = this.actors.get(id);
    if (!actor) return;
    actor.view.root.traverse((o) => {
      this.pickables = this.pickables.filter((p) => p !== o);
    });
    this.scene.remove(actor.view.root);
    this.actors.delete(id);
  }

  setAppearance(id: string, a: Appearance): void {
    const actor = this.actors.get(id);
    if (!actor) return;
    actor.view.root.traverse((o) => {
      this.pickables = this.pickables.filter((p) => p !== o);
    });
    actor.view.setAppearance(a);
    actor.view.root.traverse((o) => {
      if (o instanceof Mesh) this.pickables.push(o);
    });
  }

  getView(id: string): EmpirianView | undefined {
    return this.actors.get(id)?.view;
  }

  /** Reads the latest simulation state. Cheap: call whenever state changes. */
  sync(state: GameState): void {
    this.lastState = state;
    this.syncCount++;
    this.realStyle = state.office.style ?? { wall: 'cream', floor: 'oak' };
    if (!this.stylePreview) this.applyRoomStyle(this.realStyle);
    this.lastProjectPace = state.projects.find((p) => p.id === state.activeProjectId)?.pace ?? null;
    this.syncOffice(state.office);
    if (this.syncCount === 1) this.warmUpShaders();
    for (const e of state.empirians) {
      this.ensureEmpirian(e.id, e.appearance);
      // Edited looks (AW.C): rebuild only that Empirian's model.
      const key = JSON.stringify(e.appearance);
      const actor = this.actors.get(e.id)!;
      if (actor.appearanceKey && actor.appearanceKey !== key) this.setAppearance(e.id, e.appearance);
      actor.appearanceKey = key;
    }
    this.syncPets(state);
    // Employees who left the studio (GT.1).
    for (const id of [...this.actors.keys()]) {
      if (id.startsWith('stress-') || state.empirians.some((e) => e.id === id)) continue;
      this.removeEmpirian(id);
    }
    // Each employee works at their own desk; chatting pairs meet face to face (AW.B).
    for (const k of Object.keys(this.pois)) {
      if (k.startsWith('seat:')) delete this.pois[k];
      if (k.startsWith('chat:') && !this.actors.get(k.slice(5))?.breakVisual) delete this.pois[k];
    }
    for (const e of state.empirians) {
      if (e.activity !== 'chatting' || !e.chatWith || e.id > e.chatWith) continue;
      const c = this.pois.center ?? FIXED_POIS.center!;
      const a = this.nearestFreeCell(c.x - 4, c.z);
      const b = this.nearestFreeCell(a[0] + 7, a[1], a);
      const ha = Math.atan2(b[0] - a[0], b[1] - a[1]);
      this.pois[`chat:${e.id}`] = { x: a[0], z: a[1], heading: ha, pose: 'stand' };
      this.pois[`chat:${e.chatWith}`] = { x: b[0], z: b[1], heading: ha + Math.PI, pose: 'stand' };
    }
    for (const it of state.office.items) {
      if (!it.assignedTo) continue;
      const sp = useSpot(it);
      if (sp) this.pois[`seat:${it.assignedTo}`] = { x: sp.vx, z: sp.vz, heading: sp.heading, pose: 'sit' };
    }
    this.syncProducts(state.projects);
    this.syncMuseum(state);
    this.syncLab(state);
  }

  /** Where to go in free time: tired → rest, thirsty → drink, curious → shelf/whiteboard, sociable → near others, low → plant/window. */
  private freeTimeSpot(e: GameState['empirians'][number] | undefined, id: string, t: number): string {
    // 0.22.0: an interaction point someone else is using (or walking to) is not free.
    const taken = (k: string) => [...this.actors.entries()].some(([oid, a]) => oid !== id && a.targetName === k);
    const has = (k: string) => !!this.pois[k] && (k === 'center' || k === 'window' || !taken(k));
    const energy = e?.energy ?? 100, morale = e?.morale ?? 70;
    const slot = Math.floor(t / 9 + (hashId(id) % 7));
    const pick = (list: string[]) => list.filter(has)[slot % Math.max(1, list.filter(has).length)] ?? 'center';
    if (energy < 50 && has('beanbag')) return 'beanbag';
    if (energy < 60 && has('tv') && slot % 2 === 0) return 'tv';
    if (energy < 70 && has('drink') && slot % 3 === 0) return 'drink';
    if (e?.trait === 'curious') return pick(['shelf', 'cabinet', 'whiteboard', 'arcade', 'window']);
    if (e?.trait === 'sociable') return pick(['center', 'drink', 'coffee', 'arcade', 'tv']);
    if (morale < 55) return pick(['plant', 'window', 'tv']);
    return pick(['window', 'plant', 'shelf', 'cabinet', 'center', 'arcade']);
  }

  private behaviourFor(activity: Activity): string | null {
    switch (activity) {
      case 'coding':
      case 'designing':
      case 'testing':
      case 'thinking':
        return 'seat';
      case 'raising_hand':
        return 'side';
      case 'celebrating':
        return 'center';
      case 'resting':
        return 'beanbag';
      default:
        return null; // wander
    }
  }

  // ------------------------------------------------------------------ events
  handleEvents(events: SimEvent[], now: number): void {
    // Relationship moments go last so routine work bubbles never push them out (E.3).
    const ordered = [...events.filter((e) => e.type !== 'relation'), ...events.filter((e) => e.type === 'relation')];
    for (const e of ordered) {
      if (e.type === 'pet') { this.petEvent(e.petId, e.kind, now); continue; }
      const actor = 'empirianId' in e ? (e.empirianId ? this.actors.get(e.empirianId) : this.actors.values().next().value) : this.actors.values().next().value;
      if (!actor) continue;
      const head = actor.view.head;
      const off = 1.05;
      switch (e.type) {
        case 'work':
          if (e.kind === 'tech') this.bubbles.spawn(head, off, 'code', now, { cooldown: 2.2 });
          else if (e.kind === 'design') this.bubbles.spawn(head, off, 'design', now, { cooldown: 2.2 });
          else if (e.kind === 'test') this.bubbles.spawn(head, off, 'test', now, { cooldown: 2.6 });
          else this.bubbles.spawn(head, off, 'star', now, { cooldown: 3.5 });
          break;
        case 'bug_created': {
          this.bubbles.spawn(head, off, 'bug', now, { cooldown: 0.9 });
          // Perfectionists take every bug personally.
          const perf = this.lastState?.empirians.find((x) => x.id === e.empirianId)?.trait === 'perfectionist';
          actor.view.flash('frustrated', perf ? 2.2 : 0.9, now);
          // A facepalm: always for a perfectionist, sometimes for the others.
          if ((perf || hash01(e.empirianId, Math.floor(now * 10)) < 0.35) && !actor.view.currentGesture(now)) actor.view.playGesture('facepalm', now);
          break;
        }
        case 'bug_found':
          this.bubbles.spawn(head, off, 'bug', now, { cooldown: 0.9 });
          actor.view.flash('surprised', 0.7, now);
          break;
        case 'bug_fixed':
          this.bubbles.spawn(head, off, 'check', now, { cooldown: 0.9 });
          actor.view.flash('happy', 0.8, now);
          if (hash01(e.empirianId, Math.floor(now * 10)) < 0.3 && !actor.view.currentGesture(now)) actor.view.playGesture('fistpump', now);
          break;
        case 'inspiration':
          // An idea for a future game (D-068): a eureka and a light bulb.
          this.bubbles.spawn(head, off + 0.4, 'idea', now, { cooldown: 0.2, life: 2.6 });
          if (!actor.view.currentGesture(now)) actor.view.playGesture('eureka', now);
          break;
        case 'idea':
          this.bubbles.spawn(head, off, 'idea', now, { cooldown: 1.5 });
          // A eureka, and the others turn to look.
          if (!actor.view.currentGesture(now)) { actor.view.playGesture('eureka', now); this.react('call', e.empirianId, now); }
          break;
        case 'quality_up':
          this.bubbles.spawn(head, off, 'star', now, { cooldown: 1.5 });
          break;
        case 'energy_low':
          this.bubbles.spawn(head, off, 'sweat', now, { cooldown: 3 });
          break;
        case 'project_released': {
          // The team reacts to how it went (AW.B): a flop is felt, a hit is celebrated.
          const score = this.lastState?.projects.find((p) => p.id === e.projectId)?.result?.averageScore ?? 7;
          if (score >= 6.5) this.burstConfetti(actor);
          // Each one in their own way and their own moment (0.18.0).
          if (score >= 8) this.react('good', null, now, { flash: ['joyful', 3], bubble: 'star', includeSource: true });
          else if (score >= 6.5) this.react('good', null, now, { flash: ['happy', 2], includeSource: true });
          else if (score < 5) this.react('bad', null, now, { flash: ['frustrated', 3], bubble: 'sweat', includeSource: true });
          break;
        }
        case 'routine': {
          // M2: the sim allows one short break a day, and a day lasts seconds on screen.
          // Walking to every one of them kept people off their desks: now and then a
          // visible walk; the other breaks show as a bubble where they are.
          const partner = e.partnerId ? this.actors.get(e.partnerId) : undefined;
          const chat = e.kind === 'chat';
          const due = (a: EmpirianActor) => now >= (chat ? a.nextChat : a.nextBreak);
          if (!due(actor) || (partner && !due(partner) && !partner.breakVisual)) {
            this.bubbles.spawn(head, off, e.kind === 'drink' ? 'cup' : e.kind === 'rest' ? 'zzz' : 'chat', now, { cooldown: 3, life: 1.6 });
            break;
          }
          const next = now + 45 + (hashId(actor.view.id) % 30);
          if (chat) actor.nextChat = next; else actor.nextBreak = next;
          if (partner) { if (chat) partner.nextChat = Math.max(partner.nextChat, next); partner.breakVisual = { kind: e.kind, until: now + 4.5 }; }
          actor.breakVisual = { kind: e.kind, until: now + 4.5 };
          if (e.kind === 'chat' && e.partnerId && e.empirianId < e.partnerId && this.pois['meet:a'] && this.pois['meet:b']) {
            // 0.22.0: with a meeting table, chats happen around it.
            this.pois[`chat:${e.empirianId}`] = this.pois['meet:a']!;
            this.pois[`chat:${e.partnerId}`] = this.pois['meet:b']!;
          } else if (e.kind === 'chat' && e.partnerId && e.empirianId < e.partnerId) {
            const c = this.pois.center ?? FIXED_POIS.center!;
            const a = this.nearestFreeCell(c.x - 4, c.z);
            const b = this.nearestFreeCell(a[0] + 7, a[1], a);
            const ha = Math.atan2(b[0] - a[0], b[1] - a[1]);
            this.pois[`chat:${e.empirianId}`] = { x: a[0], z: a[1], heading: ha, pose: 'stand' };
            this.pois[`chat:${e.partnerId}`] = { x: b[0], z: b[1], heading: ha + Math.PI, pose: 'stand' };
          }
          // Mentoring (E.3) looks like a chat, with a book over the mentor and ideas over the learner.
          const mentor = e.mentoring && this.lastState?.relations?.some((r) => r.mentor === e.empirianId);
          const ic = e.kind === 'drink' ? 'cup' : e.kind === 'rest' ? 'zzz' : e.mentoring ? (mentor ? 'book' : 'idea') : 'chat';
          this.bubbles.spawn(head, off, ic, now, { cooldown: 0.5, life: 2.2 });
          if (e.kind === 'chat') actor.view.flash('happy', 2, now);
          break;
        }
        case 'unlock': {
          // Progression (D-062): a small celebration around the founder.
          const f = this.lastState ? this.actors.get(this.lastState.founderId) : actor;
          if (f) { this.burstConfetti(f); f.view.flash('joyful', 2.5, now); this.bubbles.spawn(f.view.head, off + 0.5, 'star', now, { cooldown: 0.2, life: 2.8 }); }
          break;
        }
        case 'fame': {
          // The studio's name changes (F3.8): everyone reacts — proud, or worried.
          const good = e.level !== 'poor';
          this.react(good ? 'good' : 'bad', null, now, { flash: [good ? 'joyful' : 'frustrated', 2.5], bubble: good ? 'star' : 'sweat', includeSource: true });
          break;
        }
        case 'relation': {
          // A relationship changes (E.3): hearts, a little storm cloud, or a book — over both of them.
          const bad = e.kind === 'tension' || e.kind === 'rivals';
          const ic = bad ? 'storm' : e.kind === 'mentor' ? 'book' : e.kind === 'friends' ? 'heart' : 'star';
          for (const id of [e.a, e.b]) {
            const a = this.actors.get(id);
            if (!a) continue;
            a.view.flash(bad ? 'frustrated' : 'joyful', 2.2, now);
            // Higher than the usual bubbles, so it isn't hidden behind the chat bubble of the same moment.
            this.bubbles.spawn(a.view.head, off + 0.5, ic, now, { cooldown: 0.2, life: 3 });
          }
          break;
        }
        case 'console_launched':
        case 'studio_stage':
          // HW (D-184/D-186): the studio's console in the shops, or a new stage — everyone celebrates.
          this.burstConfetti(this.lastState ? this.actors.get(this.lastState.founderId) ?? actor : actor);
          this.react('good', null, now, { flash: ['joyful', 3], bubble: 'star', includeSource: true });
          break;
        case 'office_expanded':
          // A new, bigger studio: everyone celebrates.
          this.burstConfetti(actor);
          this.react('good', null, now, { flash: ['joyful', 3], bubble: 'star', includeSource: true });
          break;
        case 'legacy':
        case 'award':
        case 'achievement':
          this.react('good', null, now, { flash: ['joyful', 2.5], bubble: 'star', includeSource: true });
          break;
        case 'empirian_reaction': {
          // 0.37.0 (D-110): a personal reaction, from their own history (a gesture and a bubble, no window).
          const a = this.actors.get(e.empirianId);
          if (!a) break;
          if (e.kind === 'promoted') { this.react('good', e.empirianId, now, { flash: ['joyful', 2.5], bubble: 'star', includeSource: true }); break; }
          // 0.38.0 (D-117): in front of a museum piece they helped make.
          if (e.kind === 'nostalgia') { a.view.flash('joyful', 2, now); this.bubbles.spawn(a.view.head, off + 0.5, 'star', now, { cooldown: 0.5, life: 2.6 }); break; }
          const good = e.kind === 'eager';
          a.view.flash(good ? 'joyful' : 'frustrated', 2.2, now);
          this.bubbles.spawn(a.view.head, off + 0.5, good ? 'heart' : e.kind === 'wary' ? 'sweat' : 'storm', now, { cooldown: 0.5, life: 2.6 });
          break;
        }
        case 'work_anniversary':
          // 0.24.0: a year (or five…) in the studio: the others cheer them.
          this.react('good', e.empirianId, now, { flash: ['joyful', 2.5], bubble: 'heart', includeSource: true });
          break;
        case 'hired':
          // Welcome: the others turn to the newcomer (a wave, a nod…).
          this.react('good', e.empirianId, now, { flash: ['happy', 2], bubble: 'heart' });
          break;
        case 'fired':
          this.react('bad', null, now, { flash: ['frustrated', 2.5], bubble: 'sweat', includeSource: true });
          break;
        case 'decision_requested': {
          // Someone raises a hand: the others look at them.
          const sp = this.lastState?.pendingDecision?.speakerId;
          if (sp) this.react('call', sp, now);
          break;
        }
        case 'office_changed': {
          // Curious Empirians who are free go and have a look at the newest thing.
          const st = this.lastState;
          const newest = st?.office.items[st.office.items.length - 1];
          if (!st || !newest) break;
          const sp = useSpot(newest);
          const rs = rotatedSize(getItemDef(newest.defId), newest.rot);
          const c = sp ? [sp.vx, sp.vz] : this.nearestFreeCell((newest.x + rs.w / 2) * CELL, (newest.z + rs.d + 0.5) * CELL);
          // Everyone else turns to look at it (0.18.0), each in their own moment; some like it out loud.
          const lookPos: [number, number] = [(newest.x + rs.w / 2) * CELL, (newest.z + rs.d / 2) * CELL];
          const n = ++this.reactionN;
          for (const emp of st.empirians) {
            if (emp.trait === 'curious' && emp.activity === 'idle') continue;
            const roll = hash01(emp.id, n);
            const like = emp.trait === 'sociable' ? roll < 0.7 : roll < 0.3;
            this.reactions.push({ id: emp.id, at: now + 0.2 + roll * 1.1, g: like ? 'nod' : 'look', lookPos, bubble: like ? (roll < 0.15 ? 'heart' : 'star') : undefined });
          }
          for (const emp of st.empirians) {
            const a = this.actors.get(emp.id);
            if (!a || emp.trait !== 'curious' || emp.activity !== 'idle') continue;
            a.inspectUntil = now + 5;
            a.inspectPoi = { x: c[0]!, z: c[1]!, heading: Math.atan2((newest.x + rs.w / 2) * CELL - c[0]!, (newest.z + rs.d / 2) * CELL - c[1]!), pose: 'think' };
          }
          break;
        }
        case 'sales_week':
          this.bubbles.spawn(head, off, 'coin', now, { cooldown: 0.5 });
          break;
        case 'coffee':
          // M2: the sim pours everyone a coffee each working morning, but a day lasts a
          // few seconds on screen: walking there every time kept people away from their
          // desks all day. A walk to the machine now and then, one person at a time.
          if (this.pois.coffee && now >= actor.nextCoffee && ![...this.actors.values()].some((o) => o !== actor && now < o.coffeeUntil)) {
            actor.nextCoffee = now + 45 + (hashId(actor.view.id) % 30);
            this.sendTo(actor, actor.view.id, 'coffee');
            actor.coffeeUntil = now + 4;
          }
          this.bubbles.spawn(head, off, 'sweat', now, { cooldown: 5 });
          break;
        case 'skill_up':
          this.bubbles.spawn(head, off, 'star', now, { cooldown: 0.3, life: 2.4 });
          actor.view.flash('joyful', 1.4, now);
          if (!actor.view.currentGesture(now)) actor.view.playGesture('fistpump', now);
          break;
      }
    }
  }

  private burstConfetti(actor: EmpirianActor): void {
    const origin = fw(actor.pos[0], 26, actor.pos[1]);
    this.confettiState = [];
    for (let i = 0; i < this.confettiMax; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 1.6;
      this.confettiState.push({
        p: origin.clone(),
        v: new Vector3(Math.cos(a) * sp, 2 + Math.random() * 2.5, Math.sin(a) * sp),
        r: new Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        life: 2.2 + Math.random(),
      });
    }
  }

  // ---------------------------------------------------------------- products
  /**
   * Every released game has its physical box (0.19.0): on the bookshelf and in the game cabinets,
   * in release order, with its own look (productArt). Derived from the state: old saves get theirs too.
   * A box is rebuilt only when its look changes (score seal, an update sticker).
   */
  private syncProducts(projects: Project[]): void {
    const office = this.lastState?.office;
    if (!office) return;
    const slots: { inner: Object3D; at: [number, number, number] }[] = [];
    // Game cabinets first (they are made for it), then bookshelves; each in placement order.
    const shows = office.items.filter((it) => getItemDef(it.defId).showcase).sort((a, b) => Number(b.defId === 'game_cabinet') - Number(a.defId === 'game_cabinet'));
    for (const it of shows) {
      const def = getItemDef(it.defId);
      const inner = this.itemGroups.get(it.uid)?.group.children[0];
      if (inner) for (const at of SHOWCASE_SLOTS[def.model] ?? []) slots.push({ inner, at });
    }
    const released = projects.filter((p) => p.phase === 'released' && p.result).sort((a, b) => a.result!.releasedDay - b.result!.releasedDay);
    released.forEach((p, i) => {
      const slot = slots[i];
      const art = productArt(p);
      const key = `${i}|${JSON.stringify(art)}`;
      const old = this.productBoxes.get(p.id);
      if (old && old.key === key && old.mesh.parent === slot?.inner) return;
      if (old) { old.mesh.removeFromParent(); old.mesh.geometry.dispose(); this.pickables = this.pickables.filter((x) => x !== old.mesh); this.productBoxes.delete(p.id); }
      if (!slot) return; // more games than places: they wait for another cabinet
      const m = new Mesh(meshVoxels(productBox(art), { jitter: 0.02 }), VOXEL_MATERIAL);
      const [x, y, z] = slot.at;
      // The box model faces +x: turn it to face the shelf front (+z).
      m.rotation.y = -Math.PI / 2;
      m.position.set(x * VOXEL, y * VOXEL, (z + 2) * VOXEL);
      m.castShadow = true;
      m.userData.kind = 'product';
      m.userData.productId = p.id;
      slot.inner.add(m);
      this.pickables.push(m);
      this.productBoxes.set(p.id, { mesh: m, key });
    });
  }

  /**
   * 0.38.0 (D-117): the museum's pieces stand in the museum facilities' display
   * cases (inside their footprint: no new obstacle for anyone), in the order
   * they were earned. Rebuilt only when a piece arrives or a museum moves.
   */
  /** HW (D-186): on each hardware lab's bench, the studio's latest console (or the one in development) in its colour. */
  private labMeshes: Mesh[] = [];
  private labKey = '';
  private syncLab(state: GameState): void {
    const labs = state.office.items.filter((it) => it.defId === 'hw_lab');
    const latestId = state.hardware?.consoles[state.hardware.consoles.length - 1];
    const latest = state.world.consoles?.find((c) => c.id === latestId);
    const d = state.hardware?.project?.design ?? latest?.design;
    const handheld = d?.positioning === 'handheld';
    const key = `${labs.map((l) => l.uid).join(',')}|${d ? `${d.color}|${d.style}|${handheld}` : ''}`;
    if (key === this.labKey) return;
    this.labKey = key;
    for (const m of this.labMeshes) { m.removeFromParent(); m.geometry.dispose(); }
    this.labMeshes = [];
    if (!d) return;
    for (const it of labs) {
      const inner = this.itemGroups.get(it.uid)?.group.children[0];
      if (!inner) continue;
      const m = new Mesh(meshVoxels(consolePrototype(SHELL_PALETTE.get(d.color) ?? P.plastic, d.style, handheld), { jitter: 0.02 }), VOXEL_MATERIAL);
      m.position.set(5 * VOXEL, 7 * VOXEL, 2 * VOXEL);
      m.castShadow = true;
      inner.add(m);
      this.labMeshes.push(m);
    }
  }

  private syncMuseum(state: GameState): void {
    const museums = state.office.items.filter((it) => it.defId === 'studio_museum');
    const slots: { inner: Object3D; at: [number, number, number] }[] = [];
    for (const it of museums) {
      const inner = this.itemGroups.get(it.uid)?.group.children[0];
      if (inner) for (const at of MUSEUM_SLOTS) slots.push({ inner, at });
    }
    const shown = displayedPieces(state);
    const keep = new Set<string>();
    shown.forEach((piece, i) => {
      const slot = slots[i];
      if (!slot) return;
      keep.add(piece.id);
      const key = `${i}|${piece.kind}`;
      const old = this.museumMeshes.get(piece.id);
      if (old && old.key === key && old.mesh.parent === slot.inner) return;
      if (old) { old.mesh.removeFromParent(); old.mesh.geometry.dispose(); this.pickables = this.pickables.filter((x) => x !== old.mesh); }
      const m = new Mesh(meshVoxels(museumPiece(piece.kind), { jitter: 0.02 }), VOXEL_MATERIAL);
      const [x, y, z] = slot.at;
      m.position.set(x * VOXEL, y * VOXEL, z * VOXEL);
      m.castShadow = true;
      m.userData.kind = 'museum';
      m.userData.pieceId = piece.id;
      slot.inner.add(m);
      this.pickables.push(m);
      this.museumMeshes.set(piece.id, { mesh: m, key });
    });
    for (const [id, b] of this.museumMeshes) if (!keep.has(id)) { b.mesh.removeFromParent(); b.mesh.geometry.dispose(); this.pickables = this.pickables.filter((x) => x !== b.mesh); this.museumMeshes.delete(id); }
  }

  private firstGameArt(): ProductArt | null {
    const first = this.lastState?.projects.filter((p) => p.result).sort((a, b) => a.result!.releasedDay - b.result!.releasedDay)[0];
    return first ? productArt(first) : null;
  }

  /** Games with a box on display / waiting for a free place (for the UI). */
  showcaseCapacity(): number {
    const office = this.lastState?.office;
    return office ? office.items.reduce((n, it) => n + (getItemDef(it.defId).showcase ? (SHOWCASE_SLOTS[getItemDef(it.defId).model]?.length ?? 0) : 0), 0) : 0;
  }

  // ----------------------------------------------------------------- screen
  /** Each monitor shows its owner's activity; only the patterns in use are redrawn. */
  private updateScreens(): void {
    const state = this.lastState;
    if (!state) return;
    const desk = founderDesk(state.office);
    const used = new Set<ScreenMode>();
    for (const [uid, mesh] of this.deskScreens) {
      const item = state.office.items.find((it) => it.uid === uid);
      const owner = desk?.uid === uid ? state.founderId : item?.assignedTo;
      const mode = owner ? this.modeFor(owner) : 'off';
      used.add(mode);
      const mat = this.screens.material(mode);
      if (mesh.material !== mat) mesh.material = mat;
    }
    for (const m of used) this.screens.draw(m, this.screenLine);
  }

  private modeFor(id: string): ScreenMode {
    const state = this.lastState!;
    const e = state.empirians.find((x) => x.id === id);
    const a = this.actors.get(id);
    if (!e || !a) return 'off';
    if (e.activity === 'celebrating') return 'party';
    const seated = a.path.length === 0 && a.targetName.startsWith('seat');
    if (!seated) return 'off';
    const p = state.projects.find((q) => q.id === state.activeProjectId);
    switch (e.activity) {
      case 'coding': return 'code';
      case 'designing': return 'design';
      // A patch (GT.6) is squashing bugs too.
      case 'testing': return (p && p.bugs.known > 0) || state.support?.kind === 'patch' ? 'fix' : 'test';
      case 'thinking': return 'think';
      default: return 'off';
    }
  }

  // ------------------------------------------------------------------ update
  /**
   * Places everyone at their current target in its final pose, without animating
   * (used when a game is loaded, possibly paused). World time is not advanced.
   */
  // ------------------------------------------------------------------ pets (0.43.0, D-153)
  private syncPets(state: GameState): void {
    const list = state.office.pets ?? [];
    for (const p of list) {
      let a = this.pets.get(p.id);
      if (!a) {
        a = new PetActor(p.id, [p.x, p.z], p.act, CELL, p.calledAt, p.playAt);
        this.pets.set(p.id, a);
        this.scene.add(a.view.root);
        this.pickables.push(...a.view.pickables);
        this.placePet(a);
      }
      if (p.calledAt !== a.lastCalled) { a.lastCalled = p.calledAt; a.callPending = true; }
      if (p.playAt !== a.lastPlay) { a.lastPlay = p.playAt; a.playPending = true; }
    }
    for (const [id, a] of this.pets) {
      if (list.some((p) => p.id === id)) continue;
      const set = new Set<object>(a.view.pickables);
      this.pickables = this.pickables.filter((o) => !set.has(o));
      a.view.dispose();
      this.pets.delete(id);
    }
  }

  private placePet(a: PetActor): void {
    const [px, pz] = a.pos;
    const onRug = this.rugRects.some(([x0, z0, x1, z1]) => px >= x0 && px <= x1 && pz >= z0 && pz <= z1);
    // 0.44.0: lying in its bed, it lies on the cushion.
    const bed = !a.path.length && a.plan?.item ? this.bedHeight(a.plan.item, a.pos) : 0;
    a.bedLift = bed;
    a.view.root.position.copy(fw(px, (onRug ? 1 : 0) + bed, pz));
    a.view.at = [px, pz];
  }

  private cellOfPos(p: [number, number]): [number, number] {
    return [Math.max(0, Math.min(this.officeW - 1, Math.floor(p[0] / CELL))), Math.max(0, Math.min(this.officeD - 1, Math.floor(p[1] / CELL)))];
  }

  /** The furniture changed: a pet inside a piece goes where the simulation put it; every pet re-plans its route. */
  private petsAfterOfficeChange(t: number): void {
    const office = this.lastState?.office;
    if (!office) return;
    for (const a of this.pets.values()) {
      const [cx, cz] = this.cellOfPos(a.pos);
      const sp = office.pets?.find((p) => p.id === a.id);
      if (this.blocked[cx + cz * this.officeW] && sp) {
        a.pos = [sp.x * CELL + CELL / 2, sp.z * CELL + CELL / 2];
        a.committed = { x: sp.x, z: sp.z, act: sp.act };
        this.placePet(a);
      }
      a.path = [];
      a.until = t; // decide again now, with the new room
    }
  }

  private petContext(a: PetActor): PetContext {
    const people: PetContext['people'] = [];
    for (const [id, e] of this.actors) if (e.view.root.visible && !id.startsWith('stress-')) people.push({ id, at: this.cellOfPos(e.pos) });
    const pets: PetContext['pets'] = [];
    for (const [id, o] of this.pets) if (o !== a) pets.push({ id: id as PetId, at: o.plan && o.path.length ? o.plan.to : this.cellOfPos(o.pos), item: o.plan?.item, act: o.plan?.act });
    const sp = this.lastState?.office.pets?.find((p) => p.id === a.id);
    return { here: this.cellOfPos(a.pos), energy: sp?.energy ?? 70, joy: sp?.joy ?? 60, people, pets, bonds: sp?.bonds, uses: sp?.uses, recent: a.recent, hour: (this.lastState?.tick ?? 0) % 8 };
  }

  /** 0.44.0: the height a pet lies at on a bed (voxels), if `uid` is a bed and it is on it. */
  private bedHeight(uid: string, pos: [number, number]): number {
    const it = this.lastState?.office.items.find((i) => i.uid === uid);
    if (!it) return 0;
    const m = PET_ITEM_MODELS[getItemDef(it.defId).model];
    if (!m?.bed) return 0;
    const [cx, cz] = this.cellOfPos(pos);
    return cx === it.x && cz === it.z ? m.bed : 0;
  }

  /**
   * 0.44.0: the toys move while a pet plays with them — the ball bounces and rolls,
   * the mouse twitches, the wool rolls, the rope jerks between two dogs. Each goes
   * back to its place afterwards (its position is the simulation's; this is only
   * the moment).
   */
  private animateToys(t: number, dt: number): void {
    const active = new Map<string, PetActor[]>();
    for (const a of this.pets.values()) {
      if (a.plan?.act === 'toy' && a.plan.item && !a.path.length && t < a.until) active.set(a.plan.item, [...(active.get(a.plan.item) ?? []), a]);
    }
    for (const [uid, rec] of this.toyAnims) {
      const inner = this.itemGroups.get(uid)?.group.children[0];
      if (active.has(uid) && inner === rec.obj) continue;
      if (inner === rec.obj) rec.obj.position.copy(rec.base); // done: back in place
      this.toyAnims.delete(uid);
    }
    if (dt <= 0) return;
    for (const [uid, players] of active) {
      const inner = this.itemGroups.get(uid)?.group.children[0];
      if (!inner) continue;
      let rec = this.toyAnims.get(uid);
      if (!rec) { rec = { obj: inner, base: inner.position.clone() }; this.toyAnims.set(uid, rec); }
      const it = this.lastState?.office.items.find((i) => i.uid === uid);
      if (!it) continue;
      // Towards the (first) player, in the toy's own turned frame.
      const p = players[0]!;
      const toX = p.pos[0] - (it.x * CELL + CELL / 2), toZ = p.pos[1] - (it.z * CELL + CELL / 2);
      const len = Math.hypot(toX, toZ) || 1;
      const rot = -(it.rot * Math.PI) / 2;
      const dx = (toX / len) * Math.cos(rot) - (toZ / len) * Math.sin(rot), dz = (toX / len) * Math.sin(rot) + (toZ / len) * Math.cos(rot);
      const V = VOXEL;
      let ox = 0, oy = 0, oz = 0;
      switch (it.defId) {
        case 'pet_ball': { const k = Math.sin(t * 4.2); oy = Math.abs(Math.sin(t * 8.4)) * 1.6 * V; ox = dx * k * 1.2 * V; oz = dz * k * 1.2 * V; break; }
        case 'pet_mouse': { const k = Math.sin(t * 9) > 0.6 ? 1 : 0; ox = -dz * Math.sin(t * 3) * 1.1 * V; oz = dx * Math.sin(t * 3) * 1.1 * V; oy = k * 0.6 * V; break; }
        case 'pet_yarn': { const k = Math.sin(t * 2.6); ox = dx * k * 1.3 * V; oz = dz * k * 1.3 * V; break; }
        case 'pet_rope': { const k = players.length > 1 ? Math.sin(t * 6) : Math.sin(t * 9) * 0.6; ox = dx * k * 0.9 * V; oz = dz * k * 0.9 * V; oy = Math.abs(k) * 0.4 * V; break; }
        default: break;
      }
      rec.obj.position.set(rec.base.x + ox, rec.base.y + oy, rec.base.z + oz);
    }
  }

  /** Someone (a person, or a dog for the surly one) within a cell. */
  private crowded(a: PetActor, ctx: PetContext): [number, number] | null {
    const [hx, hz] = ctx.here;
    const near = (at: [number, number]) => Math.max(Math.abs(at[0] - hx), Math.abs(at[1] - hz)) <= 1;
    const who = ctx.people.find((p) => near(p.at))?.at ?? (a.view.def.shy ? ctx.pets.find((p) => petDef(p.id)?.kind === 'dog' && near(p.at))?.at : undefined);
    return who ?? null;
  }

  private startPlan(a: PetActor, t: number, called?: [number, number], play = false): void {
    const office = this.lastState?.office;
    if (!office) return;
    const ctx = this.petContext(a);
    if (called) ctx.called = called;
    if (play) ctx.play = true;
    const shyNear = a.view.def.shy ? this.crowded(a, ctx) : null;
    const plan = planPet(office, a.id, ctx, a.roll);
    a.plan = plan;
    a.recent = [plan.act, ...a.recent].slice(0, 3);
    a.toyKind = plan.act === 'toy' && plan.item ? (office.items.find((i) => i.uid === plan.item)?.defId.replace('pet_', '') ?? null) : null;
    const here = this.cellOfPos(a.pos);
    if (plan.to[0] !== here[0] || plan.to[1] !== here[1]) {
      a.path = findPath(a.pos, [plan.to[0] * CELL + CELL / 2, plan.to[1] * CELL + CELL / 2], this.blocked, this.officeW, this.officeD);
      if (!a.path.length) { a.plan = { act: 'rest', to: here, gait: 'none', secs: 2 }; }
    } else {
      // Settle in the middle of its cell.
      a.path = Math.hypot(a.pos[0] - (here[0] * CELL + CELL / 2), a.pos[1] - (here[1] * CELL + CELL / 2)) > 0.5 ? [[here[0] * CELL + CELL / 2, here[1] * CELL + CELL / 2]] : [];
    }
    a.until = Infinity; // set on arrival
    if (plan.act === 'stretch') a.view.stretchAt = t;
    if (!a.path.length) this.arrive(a, t); // it stays: it is already there
    // The surly one makes it clear it wants to be left alone.
    if (shyNear) { this.bubbles.spawn(a.view.root, a.view.headTop() + 0.12, 'storm', t, { cooldown: 6 }); a.view.look = [shyNear[0] * CELL + CELL / 2, shyNear[1] * CELL + CELL / 2]; }
    // Called but not coming (Bigotes): a look, and that's all.
    if (called && plan.act !== 'visit') { a.view.look = [called[0] * CELL + CELL / 2, called[1] * CELL + CELL / 2]; a.view.lookUntil = t + 2.5; }
  }

  /** Got there: start doing it, show the moment, and tell the simulation where it is. */
  private arrive(a: PetActor, t: number): void {
    const plan = a.plan!;
    a.until = t + plan.secs;
    const [cx, cz] = this.cellOfPos(a.pos);
    if (cx !== a.committed.x || cz !== a.committed.z || plan.act !== a.committed.act || plan.item) {
      a.committed = { x: cx, z: cz, act: plan.act };
      this.onPetSettled(a.id, cx, cz, plan.act, plan.item);
    }
    const top = a.view.headTop() + 0.12;
    // 0.44.0: it faces what it came for (the toy, the bowl, the person it watches).
    if (plan.face && (plan.face[0] !== cx || plan.face[1] !== cz)) {
      const fx = plan.face[0] * CELL + CELL / 2, fz = plan.face[1] * CELL + CELL / 2;
      a.view.heading = Math.atan2(fx - a.pos[0], fz - a.pos[1]);
      a.view.look = [fx, fz];
      a.view.lookUntil = t + plan.secs;
    }
    if (plan.act === 'toy') {
      a.view.joyUntil = t + 1;
      if (a.view.def.kind === 'dog' || a.id === 'garfield') this.bubbles.spawn(a.view.root, top, 'ball', t, { cooldown: 6 });
    } else if (plan.act === 'eat') {
      const it = this.lastState?.office.items.find((i) => i.uid === plan.item);
      if (it?.defId === 'pet_bowl_food' && (a.id === 'garfield' || a.roll() < 0.3)) this.bubbles.spawn(a.view.root, top, 'heart', t + 1, { cooldown: 8 });
    } else if (plan.act === 'watch' && plan.with) {
      const e = this.actors.get(plan.with);
      if (e) { a.view.look = [e.pos[0], e.pos[1]]; a.view.lookUntil = t + plan.secs; }
    }
    if (plan.with && plan.act === 'visit') {
      // Visiting someone: it looks up at them, happy; they smile back.
      const e = this.actors.get(plan.with);
      if (e) {
        a.view.look = [e.pos[0], e.pos[1]];
        a.view.lookUntil = t + plan.secs;
        a.view.joyUntil = t + 1.6;
        e.view.flash('happy', 1.6, t);
        this.bubbles.spawn(a.view.root, top, 'heart', t, { cooldown: 4 });
      }
    } else if (plan.with && plan.act === 'play') {
      const o = this.pets.get(plan.with);
      if (o) {
        a.view.look = [o.pos[0], o.pos[1]];
        a.view.lookUntil = t + plan.secs;
        a.view.joyUntil = t + Math.min(plan.secs, 2.2);
        if (!o.path.length && o.view.def.kind === 'dog') { o.view.look = [a.pos[0], a.pos[1]]; o.view.lookUntil = t + 2; o.view.joyUntil = t + 1.5; }
      }
    } else if (plan.act === 'play') {
      a.view.joyUntil = t + 1.2; // the end of a run of zoomies
    }
  }

  private petEvent(id: string, kind: 'adopted' | 'petted' | 'called' | 'home' | 'treat' | 'play', now: number): void {
    const a = this.pets.get(id);
    if (!a) return;
    const top = a.view.headTop() + 0.12;
    if (kind === 'treat') {
      // 0.44.0: a treat — a dog sits up and begs, then munches; a cat just eats it (the surly one, without a fuss).
      if (a.path.length) { a.path = []; a.plan = { act: 'rest', to: this.cellOfPos(a.pos), gait: 'none', secs: 3 }; } // it stops for it
      a.view.begUntil = a.view.def.shy ? now : now + (a.view.def.kind === 'dog' ? 1.3 : 0.6);
      a.view.munchUntil = a.view.begUntil + 1.6;
      a.until = Math.max(a.until, a.view.munchUntil + 0.4); // it stays put to eat it
      this.bubbles.spawn(a.view.root, top, 'bone', now, { cooldown: 0.8 });
      if (!a.view.def.shy) { a.view.joyUntil = a.view.munchUntil + 1.2; this.bubbles.spawn(a.view.root, top, 'heart', a.view.munchUntil, { cooldown: 0.8 }); }
      return;
    }
    if (kind === 'petted' || kind === 'adopted') {
      if (a.plan?.act === 'sleep') a.until = now; // woken up gently
      if (a.view.def.shy) { a.view.joyUntil = now + 0.6; return; } // a tail flick, and that's it
      a.view.joyUntil = now + 2.2;
      this.bubbles.spawn(a.view.root, top, 'heart', now, { cooldown: 0.8 });
    }
  }

  private updatePets(dt: number, t: number, speedFactor: number, render: boolean): void {
    if (!this.pets.size) return;
    if (this.petsDirty) { this.petsDirty = false; this.petsAfterOfficeChange(t); }
    const founder = this.lastState ? this.actors.get(this.lastState.founderId) : undefined;
    for (const a of this.pets.values()) {
      // Settling a loaded game (no world time yet): stay where the save says, in the saved pose.
      if (render && dt > 0) {
        if (a.callPending) {
          a.callPending = false;
          const to: [number, number] = founder ? this.cellOfPos(founder.pos) : [Math.floor(this.officeW / 2), Math.floor(this.officeD / 2)];
          a.callTo = to;
          a.callUntil = t + PET_CALL_FOLLOW_SECS;
          this.startPlan(a, t, to);
        } else if (founder && a.callTo && t < a.callUntil && a.plan?.act === 'visit' && t >= a.callCheck) {
          // 0.45.0: called while the founder walks — it keeps coming to where they are now, not
          // to where they were when they called (it used to arrive at an empty spot).
          a.callCheck = t + 0.4;
          const fc = this.cellOfPos(founder.pos);
          if (fc[0] !== a.callTo[0] || fc[1] !== a.callTo[1]) { a.callTo = fc; this.startPlan(a, t, fc); }
        } else if (a.playPending) {
          a.playPending = false; // 0.44.0: asked to play — off to a toy
          this.startPlan(a, t, undefined, true);
        } else if (t < a.view.munchUntil) {
          // eating a treat: it stays where it is
        } else if (!a.plan || (!a.path.length && t >= a.until)) {
          this.startPlan(a, t);
        } else if (!a.path.length && t >= a.nextCheck) {
          // Someone comes close: a dog or Garfield looks up at them; the surly one gets up and goes.
          a.nextCheck = t + 0.6;
          const ctx = this.petContext(a);
          const who = this.crowded(a, ctx);
          if (who) {
            if (a.view.def.shy) this.startPlan(a, t);
            else if (a.plan.act !== 'sleep') { a.view.look = [who[0] * CELL + CELL / 2, who[1] * CELL + CELL / 2]; a.view.lookUntil = t + 1.5; }
          }
        }
      }
      const wasMoving = a.path.length > 0;
      const moving = render ? a.step(dt, speedFactor) : false;
      if (wasMoving && !a.path.length && a.plan && dt > 0) this.arrive(a, t);
      if (dt > 0) a.view.pose = a.poseFor(moving, t);
      if (dt > 0 && a.view.pose === 'sleep') this.bubbles.spawn(a.view.root, a.view.headTop() + 0.2, 'zzz', t, { cooldown: 3.2 });
      a.view.animate(t, dt, Math.min(2.5, Math.max(1, speedFactor)));
      this.placePet(a);
    }
    this.animateToys(t, dt);
  }

  /** Debug/tests: where each pet is and what it is doing. */
  petsSnapshot(): { id: string; cell: [number, number]; pos: [number, number]; pose: string; act: string | null; item: string | null; moving: boolean; bed: number; screen: { x: number; y: number } }[] {
    return [...this.pets.values()].map((a) => ({
      id: a.id, cell: this.cellOfPos(a.pos), pos: [a.pos[0], a.pos[1]], pose: a.view.pose, act: a.plan?.act ?? null, item: a.plan?.item ?? null, moving: a.path.length > 0, bed: a.bedLift,
      screen: this.project(a.view.root.position.clone().setY(a.view.root.position.y + a.view.headTop() * 0.6)),
    }));
  }

  /** Debug/tests (0.44.0): the toys moving now (being played with). */
  activeToys(): string[] { return [...this.toyAnims.keys()]; }

  settle(): void {
    for (let i = 0; i < 40; i++) this.update(0.25, 0, 1, false);
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * `dt`/`t` are WORLD time (render/worldClock.ts): both stop while the game is
   * paused, which freezes every world animation in place. Rendering, camera and
   * decoration preview keep working.
   */
  /** Reactions waiting for their moment (personal delays: nobody reacts in sync). World time. */
  private reactions: { id: string; at: number; g?: Gesture; lookAt?: string; lookPos?: [number, number]; flash?: [Expression, number]; bubble?: IconName }[] = [];
  private reactionN = 0;
  private lastGreet = new Map<string, number>();

  /** Yaw (relative to the body) that makes `a` look at the point (x, z). */
  private yawTo(a: EmpirianActor, x: number, z: number): number {
    let d = Math.atan2(x - a.pos[0], z - a.pos[1]) - a.view.root.rotation.y;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  /** Everyone else reacts to `sourceId`'s moment, each with their own delay and style. */
  private react(kind: 'good' | 'bad' | 'call', sourceId: string | null, now: number, extra?: { flash?: [Expression, number]; bubble?: IconName; includeSource?: boolean }): void {
    const st = this.lastState;
    if (!st) return;
    const n = ++this.reactionN;
    for (const emp of st.empirians) {
      if (emp.id === sourceId && !extra?.includeSource) continue;
      const rx = reactionTo(kind, emp.trait, hash01(emp.id, n));
      if (!rx) { if (extra?.flash || extra?.bubble) this.reactions.push({ id: emp.id, at: now + 0.2 + hash01(emp.id, n + 1) * 0.6, flash: extra.flash, bubble: extra.bubble }); continue; }
      this.reactions.push({ id: emp.id, at: now + rx.delay, g: emp.id === sourceId ? undefined : rx.gesture, lookAt: sourceId ?? undefined, flash: extra?.flash, bubble: extra?.bubble });
    }
  }

  private runReactions(t: number): void {
    if (!this.reactions.length) return;
    const due = this.reactions.filter((r) => r.at <= t);
    if (!due.length) return;
    this.reactions = this.reactions.filter((r) => r.at > t);
    for (const r of due) {
      const a = this.actors.get(r.id);
      if (!a) continue;
      const src = r.lookAt ? this.actors.get(r.lookAt) : undefined;
      const yaw = r.lookPos ? this.yawTo(a, r.lookPos[0], r.lookPos[1]) : src && src !== a ? this.yawTo(a, src.pos[0], src.pos[1]) : 0;
      if (r.g && !a.view.currentGesture(t)) a.view.playGesture(r.g, t, yaw);
      if (r.flash) a.view.flash(r.flash[0], r.flash[1], t);
      if (r.bubble) this.bubbles.spawn(a.view.head, 1.05, r.bubble, t, { cooldown: 0.2, life: 2.4 });
    }
  }

  private gestureTick(actor: EmpirianActor, id: string, e: { trait?: Persona['trait']; energy: number; morale: number }, state: GameState, t: number, moving: boolean, activity: Activity): void {
    const place: Persona['place'] = actor.target.pose === 'sit' && actor.targetName.startsWith('seat') ? 'desk' : actor.target.pose === 'lounge' ? 'lounge' : 'stand';
    const persona: Persona = { id, trait: e.trait, energy: e.energy, morale: e.morale, activity, place, hour: state.tick % 8 };
    if (actor.nextGesture === 0) { actor.nextGesture = t + gestureGap(persona, actor.gestureN++) * hash01(id, 99); return; }
    // Greeting a colleague when passing close by (once in a while per pair; sociable people first).
    if (moving) {
      for (const [oid, o] of this.actors) {
        if (oid === id || Math.hypot(o.pos[0] - actor.pos[0], o.pos[1] - actor.pos[1]) > 14) continue;
        const key = id < oid ? `${id}|${oid}` : `${oid}|${id}`;
        if (t - (this.lastGreet.get(key) ?? -999) < 45) continue;
        this.lastGreet.set(key, t);
        const chance = e.trait === 'sociable' ? 0.8 : 0.35;
        if (hash01(key, Math.floor(t)) < chance) {
          actor.view.playGesture('wave', t, this.yawTo(actor, o.pos[0], o.pos[1]));
          this.reactions.push({ id: oid, at: t + 0.3 + hash01(oid, Math.floor(t)) * 0.4, g: 'nod', lookAt: id });
        }
      }
    }
    if (t < actor.nextGesture) return;
    actor.nextGesture = t + gestureGap(persona, actor.gestureN++);
    if (moving || actor.view.currentGesture(t) || activity === 'raising_hand' || activity === 'celebrating' || actor.path.length) return;
    const g = idleGesture(persona, hash01(id, actor.gestureN * 31 + 5));
    if (!g) return;
    let yaw = 0;
    if (g === 'look') {
      // Look at a colleague, or at something in the room (window, plant…).
      const others = [...this.actors.entries()].filter(([oid]) => oid !== id);
      const pick = others.length && hash01(id, actor.gestureN) < 0.6 ? others[Math.floor(hash01(id, actor.gestureN + 1) * others.length)]![1] : null;
      const poi = pick ? { x: pick.pos[0], z: pick.pos[1] } : this.pois.window ?? this.pois.plant ?? null;
      if (!poi) return;
      yaw = this.yawTo(actor, poi.x, poi.z);
    }
    actor.view.playGesture(g, t, yaw);
    if (g === 'eureka') this.bubbles.spawn(actor.view.head, 1.05, 'idea', t, { cooldown: 4 });
    if (g === 'yawn') this.bubbles.spawn(actor.view.head, 1.05, 'zzz', t, { cooldown: 12 });
  }

  /** Mugs that steam in the morning, computer lights that blink while someone works (0.18.0). */
  private deskLife(dt: number, t: number): void {
    const off = this.screens.material('off');
    const hour = (this.lastState?.tick ?? 0) % 8;
    for (const [uid, fx] of this.deskFx) {
      const scr = this.deskScreens.get(uid);
      const working = !!scr && scr.material !== off && scr.material !== this.screens.material('party');
      if (fx.led) {
        // Irregular blinking (disk activity), different on each desk.
        const blink = working && Math.sin(t * 7.3 + fx.phase) + Math.sin(t * 3.1 + fx.phase * 2) > 0.4;
        fx.led.material = blink ? LED_ON : LED_OFF;
      }
      if (fx.mug && working && hour < 4) {
        fx.nextPuff ??= t + (fx.phase % 1.5);
        if (t >= fx.nextPuff) {
          if (this.steamState.length < STEAM_MAX) this.steamState.push({ p: fx.mug.clone(), age: 0, life: 1.8 + hash01(uid, Math.floor(t * 3)) * 0.8, drift: (hash01(uid, Math.floor(t * 5)) - 0.5) * 0.06 });
          fx.nextPuff = t + 0.7 + hash01(uid, Math.floor(t)) * 0.9;
        }
      }
    }
    if (dt <= 0 && !this.steamState.length) return;
    const m = new Matrix4();
    let n = 0;
    this.steamState = this.steamState.filter((sp) => (sp.age += dt) < sp.life);
    for (const sp of this.steamState) {
      const k = sp.age / sp.life;
      const sc = (1 - k) * 0.9 + 0.15;
      m.makeScale(sc, sc, sc).setPosition(sp.p.x + sp.drift * k * 10, sp.p.y + k * 6 * VOXEL, sp.p.z + Math.sin(k * 6 + sp.drift * 50) * 0.01);
      this.steam.setMatrixAt(n++, m);
    }
    this.steam.count = n;
    this.steam.instanceMatrix.needsUpdate = true;
  }

  update(dt: number, t: number, speedFactor: number, render = true): void {
    this.now = t;
    this.stepInset();
    if (dt > 0) { this.runReactions(t); this.deskLife(dt, t); }
    const state = this.lastState;
    if (state && (dt > 0 || this.dayLight < 0)) this.tickDayLight(state.tick, dt);
    for (const [id, actor] of this.actors) {
      const e = state?.empirians.find((x) => x.id === id);
      const activity: Activity = e?.activity ?? 'idle';
      const energy = e?.energy ?? 100;
      const center = this.pois.center ?? FIXED_POIS.center!;
      const go = (name: string) => this.sendTo(actor, id, name);
      if (this.focus && (!this.focusId || id === this.focusId)) {
        const spot = this.focusId ? this.focusSpot() : center;
        actor.pos = [spot.x, spot.z];
        actor.path = [];
        actor.targetName = 'center';
        actor.target = { ...spot, heading: Math.PI * 0.25, pose: 'stand' };
        actor.view.heading = Math.PI * 0.25;
        // Paused world: show the preview facing the camera at once.
        if (dt === 0) actor.view.snap = true;
      } else if (actor.targetName.startsWith('pin:')) {
        // gallery/debug pin: stay
      } else if (t < actor.coffeeUntil && activity !== 'raising_hand' && activity !== 'celebrating') {
        go('coffee');
      } else {
        let wanted = this.behaviourFor(activity);
        // Employees sit at their own desk (GT.1); only the founder uses the founder's seat.
        if (wanted === 'seat' && id !== state?.founderId) wanted = this.pois[`seat:${id}`] ? `seat:${id}` : 'center';
        // Short breaks (AW.B): drink, rest, chat — each at its real place, visible for a few world seconds.
        if (actor.breakVisual && t >= actor.breakVisual.until) actor.breakVisual = null;
        const shown = actor.breakVisual ? ({ drink: 'drinking', rest: 'lounging', chat: 'chatting' } as const)[actor.breakVisual.kind] : activity;
        // M2: a break the sim counts but the screen does not walk to (see 'routine'): at the desk.
        const ownSeat = id === state?.founderId ? 'seat' : this.pois[`seat:${id}`] ? `seat:${id}` : null;
        const quietBreak = !actor.breakVisual && (activity === 'drinking' || activity === 'lounging' || activity === 'chatting') && !!ownSeat && !!(state?.activeProjectId || state?.secondProjectId || state?.contracts.active);
        if (quietBreak) wanted = ownSeat;
        else if (shown === 'drinking') wanted = this.pois.drink ? 'drink' : this.pois.coffee ? 'coffee' : 'window';
        else if (shown === 'lounging') wanted = this.pois.beanbag ? 'beanbag' : 'window';
        else if (shown === 'chatting') wanted = this.pois[`chat:${id}`] ? `chat:${id}` : 'center';
        // Curious Empirians go and look at something new when they're free (render only, world time).
        else if (!wanted && t < actor.inspectUntil && actor.inspectPoi) { this.pois[`inspect:${id}`] = actor.inspectPoi; wanted = `inspect:${id}`; }
        // Concept work at the whiteboard when there is one (visible effect of the item).
        // M2: a visit now and then, one person at a time; the rest of the thinking happens at the desk.
        if (activity === 'thinking' && this.pois.whiteboard) {
          if (t < actor.boardUntil) wanted = 'whiteboard';
          else if (t >= actor.nextBoard && ![...this.actors.values()].some((o) => o !== actor && t < o.boardUntil)) {
            actor.boardUntil = t + 6;
            actor.nextBoard = t + 40 + (hashId(id) % 20);
            wanted = 'whiteboard';
          }
        }
        if (wanted) go(wanted);
        else if (t > actor.nextWander) {
          // Free time with a purpose (AW.B): what they do depends on how they feel and who they are.
          go(this.freeTimeSpot(e, id, t));
          actor.nextWander = t + 7 + (hashId(id) % 5);
        }
      }
      if (dt === 0 && !actor.placed && !this.focus && actor.targetName !== 'center') {
        actor.pos = [actor.target.x, actor.target.z];
        actor.path = [];
        actor.view.heading = actor.target.heading;
        actor.view.snap = true;
      }
      if (dt > 0 || actor.targetName !== 'center') actor.placed = true;
      const moving = actor.step(dt, speedFactor);
      // Paused: the pose waits for the world to move again (except the editor's instant preview).
      if (dt > 0 || actor.view.snap) actor.view.pose = actor.target.pose;
      // Small, recognisable habits (AW.B) — world time only, so pause freezes them too.
      const seatedWork = !moving && actor.targetName.startsWith('seat') && ['coding', 'designing', 'testing'].includes(activity);
      // Little gestures (0.18.0): each person at their own rhythm, as who they are.
      if (dt > 0 && e && state && !this.focus) this.gestureTick(actor, id, e, state, t, moving, activity);
      if (dt > 0 && e) {
        if (energy < 22 && activity !== 'lounging') this.bubbles.spawn(actor.view.head, 1.05, 'zzz', t, { cooldown: 9 });
        const crunch = this.lastProjectPace === 'crunch';
        if (e.trait === 'night_owl' && crunch && seatedWork) this.bubbles.spawn(actor.view.head, 1.05, 'star', t, { cooldown: 8 });
        if (e.trait === 'sociable' && activity === 'idle' && state && state.empirians.length > 1) this.bubbles.spawn(actor.view.head, 1.05, 'chat', t, { cooldown: 12 });
      }
      const animActivity: Activity = actor.breakVisual ? ({ drink: 'drinking', rest: 'lounging', chat: 'chatting' } as const)[actor.breakVisual.kind] : activity;
      actor.view.animate(t, dt, animActivity, energy, moving, speedFactor);
      const [px, pz] = actor.pos;
      const onRug = this.rugRects.some(([x0, z0, x1, z1]) => px >= x0 && px <= x1 && pz >= z0 && pz <= z1);
      actor.view.root.position.copy(fw(px, onRug && actor.target.pose !== 'lounge' && actor.target.pose !== 'sit' ? 1 : 0, pz));
      // Sticky bubble while waiting for the player.
      this.bubbles.setSticky(actor.view.head, 1.05, activity === 'raising_hand' ? 'alert' : null, t);
      if (id === state?.founderId) {
        const seated = !moving && actor.targetName === 'seat';
        if (actor.targetName === 'whiteboard' && !moving) actor.view.pose = 'think';
        this.screenMode = this.modeFor(id);
      }
    }

    this.updatePets(dt, t, speedFactor, render);

    this.screenTimer += dt * Math.max(1, Math.min(speedFactor, 3));
    if (this.screenTimer > 0.18) {
      this.screenTimer = 0;
      this.screenLine++;
      this.updateScreens();
    }

    // Confetti physics
    const m = new Matrix4();
    const q = new Object3D();
    let n = 0;
    // 0.37.0 (audit): confetti stays inside the room (it used to fly past the open edges and float in the void).
    const lo = fw(0.5, 0, 0.5), hi = fw(this.officeW * CELL - 0.5, 0, this.officeD * CELL - 0.5);
    for (const c of this.confettiState) {
      c.life -= dt;
      if (c.life <= 0) continue;
      c.v.y -= 6 * dt;
      c.p.addScaledVector(c.v, dt);
      if (c.p.x < lo.x || c.p.x > hi.x) { c.p.x = Math.max(lo.x, Math.min(hi.x, c.p.x)); c.v.x *= -0.4; }
      if (c.p.z < lo.z || c.p.z > hi.z) { c.p.z = Math.max(lo.z, Math.min(hi.z, c.p.z)); c.v.z *= -0.4; }
      if (c.p.y < FLOOR_Y * VOXEL + 0.01) {
        c.p.y = FLOOR_Y * VOXEL + 0.01;
        c.v.set(0, 0, 0);
      }
      q.position.copy(c.p);
      q.rotation.set(c.r.x * c.life, c.r.y * c.life, c.r.z);
      q.updateMatrix();
      m.copy(q.matrix);
      this.confetti.setMatrixAt(n++, m);
    }
    this.confettiState = this.confettiState.filter((c) => c.life > 0);
    this.confetti.count = n;
    this.confetti.instanceMatrix.needsUpdate = true;

    this.bubbles.update(t);
    if (render) this.renderer.render(this.scene, this.camera);
  }

  // ------------------------------------------------------------------- input
  private installInput(): void {
    const el = this.renderer.domElement;
    let down: { x: number; y: number; t: number } | null = null;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinchStart = 0;
    let zoomStart = 1;
    let dragging = false;
    el.addEventListener('contextmenu', (ev) => ev.preventDefault());
    el.addEventListener('dblclick', (ev) => {
      // Double click/tap on an Empirian: centre the view on them (0.21.0).
      this.raycaster.setFromCamera(new Vector2(((ev.clientX - el.getBoundingClientRect().left) / el.clientWidth) * 2 - 1, -((ev.clientY - el.getBoundingClientRect().top) / el.clientHeight) * 2 + 1), this.camera);
      const hit = this.visibleHits().find((h) => h.object.userData.empirianId);
      if (hit) this.lookAtEmpirian(hit.object.userData.empirianId as string);
    });
    el.style.touchAction = 'none';
    let ghostDrag = false;
    /** B3: the placed piece under the finger (decoration), dragged once the finger moves. */
    let itemDrag: string | null = null;
    el.addEventListener('pointerdown', (ev) => {
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pointers.size === 1) down = { x: ev.clientX, y: ev.clientY, t: performance.now() };
      itemDrag = null;
      if (pointers.size === 1 && this.decorMode && !this.ghost) itemDrag = this.itemUidAt(ev.clientX, ev.clientY);
      // D-133: a finger (or the mouse) pressed on the piece being placed drags it, instead of moving the camera.
      ghostDrag = false;
      if (pointers.size === 1 && this.decorMode && this.ghostRect) {
        const c = this.floorCellAt(ev.clientX, ev.clientY);
        const r = this.ghostRect;
        if (c && c[0] >= r.x - 1 && c[0] <= r.x + r.w && c[1] >= r.z - 1 && c[1] <= r.z + r.d) ghostDrag = true;
        // A picture: pressed on it (on its wall) drags it along the walls.
        const w = this.ghostOnWall() ? this.wallAt(ev.clientX, ev.clientY) : null;
        if (w && (w.wall === 'back' ? r.z === 0 && r.d === 1 && w.at >= r.x - 0.5 && w.at <= r.x + r.w + 0.5 : r.x === 0 && r.w === 1 && w.at >= r.z - 0.5 && w.at <= r.z + r.d + 0.5)) ghostDrag = true;
      }
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinchStart = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        zoomStart = this.rig.want.zoom;
        down = null;
      }
    });
    let hoverQueued: PointerEvent | null = null;
    el.addEventListener('pointermove', (ev) => {
      // Desktop: in decoration mode the ghost follows the mouse (one pick per frame at most).
      if (ev.pointerType === 'mouse' && this.decorMode && ev.buttons === 0) {
        if (!hoverQueued) requestAnimationFrame(() => { const e = hoverQueued; hoverQueued = null; if (e) this.onHover(this.floorCellAt(e.clientX, e.clientY), this.surfaceAt(e.clientX, e.clientY), this.ghostOnWall() ? this.wallAt(e.clientX, e.clientY) : null); });
        hoverQueued = ev;
      }
      if (!pointers.has(ev.pointerId)) return;
      const prev = pointers.get(ev.pointerId)!;
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (itemDrag && pointers.size === 1 && down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) >= 10) {
        // The selected piece (or any piece with the mouse) drags at once; another one after a short
        // hold, so a quick swipe across the furniture still moves the camera.
        const uid = itemDrag;
        itemDrag = null;
        if ((uid === this.decorSelected || ev.pointerType === 'mouse' || performance.now() - down.t >= 280) && this.onItemDrag(uid)) ghostDrag = true;
      }
      if (ghostDrag && pointers.size === 1) {
        if (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) >= 8) { dragging = true; this.onHover(this.floorCellAt(ev.clientX, ev.clientY), this.surfaceAt(ev.clientX, ev.clientY), this.ghostOnWall() ? this.wallAt(ev.clientX, ev.clientY) : null); }
        return;
      }
      // One pointer dragging (past the tap threshold): pan; right button or Shift: orbit (0.21.0).
      if (pointers.size === 1 && !this.focus && !this.shot && (dragging || (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) >= 12))) {
        dragging = true;
        const dx = ev.clientX - prev.x, dy = ev.clientY - prev.y;
        if (ev.buttons === 2 || ev.shiftKey) this.rig.rotateBy(-dx * 0.005);
        else this.panByPixels(dx, dy);
      }
      if (pointers.size === 2 && pinchStart > 0) {
        const [a, b] = [...pointers.values()];
        this.rig.setZoom(zoomStart * (Math.hypot(a!.x - b!.x, a!.y - b!.y) / pinchStart));
      }
    });
    const end = (ev: PointerEvent) => {
      pointers.delete(ev.pointerId);
      if (pointers.size < 2) pinchStart = 0;
      itemDrag = null;
      if (dragging) { const dropped = ghostDrag; dragging = false; down = null; ghostDrag = false; if (dropped) this.onGhostDrop(); return; }
      ghostDrag = false;
      if (!down) return;
      const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
      if (moved < 12 && performance.now() - down.t < 600) {
        this.lastPointerType = ev.pointerType || 'mouse';
        this.pick(ev.clientX, ev.clientY);
      }
      down = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', (ev) => {
      pointers.delete(ev.pointerId);
      down = null;
      dragging = false;
      itemDrag = null;
    });
    el.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      this.rig.zoomBy(ev.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });
  }

  /** Debug/test helper: everything that moves with world time, to check that pause freezes it. */
  worldSnapshot(): string {
    const r = (n: number) => Math.round(n * 1e4) / 1e4;
    const actors = [...this.actors.entries()].map(([id, a]) => {
      const v = a.view;
      // Target heading AND the visible rotation, plus the target pose: nothing may change while paused.
      return [id, r(a.pos[0]), r(a.pos[1]), r(v.heading), r(v.root.rotation.y), v.pose, r(v.body.position.y), r(v.legL.rotation.x), r(v.armR.rotation.x), r(v.armR.rotation.z)];
    });
    return JSON.stringify({ actors, screen: this.screenLine, bubbles: this.bubbles.snapshot(), confetti: this.confetti.count });
  }

  /** Debug/gallery helper (not used by the game UI). Pass null to restore. */
  frameShot(shot: { x: number; y: number; z: number; viewH: number } | null): void {
    this.shot = shot;
    this.resize();
  }

  /** Debug/gallery helper: place an Empirian and keep it there, facing `heading`. */
  pinEmpirian(id: string, x: number, z: number, heading: number, pose: Pose = 'stand'): void {
    const a = this.actors.get(id);
    if (!a) return;
    a.pos = [x, z];
    a.path = [];
    a.targetName = `pin:${x},${z}`;
    a.target = { x, z, heading, pose };
    a.nextWander = Number.POSITIVE_INFINITY;
  }

  setZoom(z: number): void {
    this.rig.setZoom(z);
  }

  /** Real-time camera easing (works while the world is paused). Call once per frame. */
  cameraTick(realDt: number): void {
    let follow: { x: number; z: number } | undefined;
    if (this.rig.followId) {
      const a = this.rig.followId.startsWith('pet:') ? this.pets.get(this.rig.followId.slice(4)) : this.actors.get(this.rig.followId);
      if (!a) this.rig.follow(null);
      else follow = { x: (a.pos[0] - (this.officeW * CELL / 2 - 2)) * VOXEL, z: (a.pos[1] - this.officeD * CELL / 2) * VOXEL };
    }
    if (this.rig.tick(realDt, follow)) this.resize();
  }

  /** Centre the view on an Empirian (and follow them if asked). */
  lookAtEmpirian(id: string, follow = false): void {
    const a = this.actors.get(id);
    if (!a) return;
    this.rig.lookAt((a.pos[0] - (this.officeW * CELL / 2 - 2)) * VOXEL, (a.pos[1] - this.officeD * CELL / 2) * VOXEL);
    this.rig.follow(follow ? id : null);
  }

  /** 0.43.0 (D-153): centre the view on a pet (and follow it if asked). */
  lookAtPet(id: string, follow = false): void {
    const a = this.pets.get(id);
    if (!a) return;
    this.rig.lookAt((a.pos[0] - (this.officeW * CELL / 2 - 2)) * VOXEL, (a.pos[1] - this.officeD * CELL / 2) * VOXEL, Math.max(this.rig.cur.zoom, 2.4));
    this.rig.follow(follow ? `pet:${id}` : null);
  }

  /** Who the camera follows now (an Empirian id, or `pet:<id>`). */
  get followId(): string | null { return this.rig.followId; }

  /** Screen drag (pixels) → pan on the floor, the content follows the finger. */
  panByPixels(dx: number, dy: number): void {
    const h = this.renderer.domElement.clientHeight || 1;
    const perPx = (this.camera.top - this.camera.bottom) / h;
    const yawA = Math.PI / 4 + this.rig.cur.yaw;
    const fx = -Math.sin(yawA), fz = -Math.cos(yawA); // forward on the ground
    const rx = -fz, rz = fx; // right
    const elev = this.camMode === 'iso' ? Math.atan(1 / Math.SQRT2) : Math.PI / 6;
    const up = 1 / Math.sin(elev);
    this.rig.panBy(-(rx * dx) * perPx + fx * dy * perPx * up, -(rz * dx) * perPx + fz * dy * perPx * up);
  }

  private raycaster = new Raycaster();
  /**
   * 0.45.0: what the current ray hits, leaving out anything hidden (three.js casts against hidden
   * meshes too): a hidden Empirian (founder editor, focus mode) or a piece being moved must not
   * take a tap meant for what the player sees.
   */
  private visibleHits() {
    const shown = (o: Object3D | null): boolean => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    return this.raycaster.intersectObjects(this.pickables, false).filter((h) => shown(h.object));
  }
  pick(clientX: number, clientY: number): TapTarget | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.visibleHits();
    let target: TapTarget | null = null;
    if (this.decorMode) {
      // Decoration: furniture is selectable; everything else means "this floor cell".
      // AJ4 (D-216): every piece under the finger, nearest first. Tapping the selected one again picks the one behind
      // it, so nothing small hidden behind a tall piece (a bin behind a shelf) is ever out of reach.
      const stack = [...new Set(hits.map((h) => this.hitUid(h)).filter((u): u is string => !!u))];
      const at = this.decorSelected ? stack.indexOf(this.decorSelected) : -1;
      const uid = !this.ghost && at >= 0 && stack.length > 1 ? stack[(at + 1) % stack.length] : stack[0];
      const cell = this.floorCellAt(clientX, clientY) ?? undefined;
      const surface = this.surfaceAt(clientX, clientY) ?? undefined;
      const wall = this.wallAt(clientX, clientY) ?? undefined;
      target = uid ? { kind: 'item', uid, cell, surface, wall, stacked: stack.length } : { kind: 'floor', cell, surface, wall };
      this.onTap(target);
      return target;
    }
    // Empirians are small: prefer them if hit at all.
    const emp = hits.find((h) => h.object.userData.empirianId);
    const pet = hits.find((h) => h.object.userData.petId);
    if (emp) target = { kind: 'empirian', id: emp.object.userData.empirianId as string };
    else if (pet) target = { kind: 'pet', id: pet.object.userData.petId as string };
    else {
      const h = hits[0];
      const kind = h?.object.userData.kind as string | undefined;
      if (kind === 'product') target = { kind: 'product', id: h!.object.userData.productId as string };
      else if (kind === 'museum') target = { kind: 'museum', id: h!.object.userData.pieceId as string };
      else if (kind) target = { kind } as TapTarget;
    }
    if (target) this.onTap(target);
    return target;
  }

  /** Screen position (CSS px) of a world point, for HTML overlays. */
  project(world: Vector3): { x: number; y: number } {
    const v = world.clone().project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
  }

  /** Screen position (CSS px) of the top of a placed item, for UI pointers (tutorial). */
  itemScreenPos(uid: string): { x: number; y: number } | null {
    const v = this.itemGroups.get(uid);
    if (!v) return null;
    const box = new Box3().setFromObject(v.group);
    if (box.isEmpty()) return null;
    const c = box.getCenter(new Vector3());
    c.y = box.max.y + 0.15;
    return this.project(c);
  }

  empirianScreenPos(id: string): { x: number; y: number } | null {
    const a = this.actors.get(id);
    if (!a) return null;
    const p = new Vector3();
    a.view.head.getWorldPosition(p);
    p.y += 0.95; // above the hair, not at the neck pivot
    return this.project(p);
  }

  // ------------------------------------------------------------ 0.39.0 (D-123): graphics quality
  /** Pieces of confetti per celebration (by quality). */
  private confettiMax = 80;
  quality: GraphicsQuality = 'high';
  /**
   * High: sharp (up to 2× pixels), soft 1024 shadows, full celebrations. Medium: 1.5× pixels,
   * 512 shadows, fewer confetti. Low: 1× pixels, no shadows, a few confetti. The look stays
   * EMPIRES at every level (same models, colours and light).
   */
  setQuality(q: GraphicsQuality): void {
    if (q === this.quality) return;
    const shadowsBefore = this.renderer.shadowMap.enabled;
    this.quality = q;
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === 'high' ? Math.min(dpr, 2) : q === 'medium' ? Math.min(dpr, 1.5) : 1);
    this.renderer.shadowMap.enabled = q !== 'low';
    const size = q === 'high' ? 1024 : 512;
    const sun = this.sun;
    if (sun && sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map?.dispose();
      (sun.shadow as { map: unknown }).map = null;
    }
    this.confettiMax = q === 'high' ? 80 : q === 'medium' ? 50 : 25;
    // Turning shadows on or off needs the materials rebuilt once.
    if (shadowsBefore !== this.renderer.shadowMap.enabled) this.scene.traverse((o) => { const m = (o as { material?: { needsUpdate: boolean } | { needsUpdate: boolean }[] }).material; if (Array.isArray(m)) m.forEach((x) => (x.needsUpdate = true)); else if (m) m.needsUpdate = true; });
    this.resize();
  }

  /** WebGL facts for the diagnostics screen (local only). */
  gpuInfo(): { renderer: string; maxTexture: number; pixelRatio: number } {
    const gl = this.renderer.getContext();
    let name = '';
    try { const ext = gl.getExtension('WEBGL_debug_renderer_info'); name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { name = 'WebGL'; }
    return { renderer: name, maxTexture: Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)), pixelRatio: this.renderer.getPixelRatio() };
  }

  stats(): { calls: number; triangles: number; geometries: number; textures: number } {
    const i = this.renderer.info;
    return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures };
  }
}

