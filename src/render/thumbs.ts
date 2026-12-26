import { AmbientLight, Box3, BufferGeometry, DirectionalLight, Group, HemisphereLight, Mesh, OrthographicCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getItemDef } from '../sim/systems/office';
import { chairModel, computerModel, itemModel } from './models/catalogModels';
import { VOXEL_MATERIAL } from './empirianView';
import { meshVoxels, VOXEL, type VoxelGrid } from './voxel';

/**
 * D-214: pictures of the furniture for the decoration catalogue, drawn from the same voxel models the
 * office uses (no new art). One small WebGL canvas renders them on demand, a few per frame, and each
 * picture is kept as a data URL for the rest of the session. The canvas is released after a quiet while.
 */
const SIZE = 112;
const cache = new Map<string, string>();
const waiting = new Map<string, ((url: string) => void)[]>();
let queue: string[] = [];
let renderer: WebGLRenderer | null = null;
let scene: Scene | null = null;
let camera: OrthographicCamera | null = null;
let pumping = false;
let idle = 0;

function parts(defId: string): { grid: VoxelGrid; at: [number, number, number] }[] {
  const def = getItemDef(defId);
  if (def.category === 'computer') return computerModel(defId).parts.map((p) => ({ grid: p.grid, at: [p.at[0] + 4, p.at[1] - 10, p.at[2]] as [number, number, number] }));
  if (def.category === 'chair') return chairModel(defId).map((p) => ({ grid: p.grid, at: [p.at[0], p.at[1], p.at[2] - 12] as [number, number, number] }));
  const model = itemModel(def.model);
  const out = model.parts.map((p) => ({ grid: p.grid, at: p.at }));
  // A desk is sold with its computer and chair: shown with them.
  if (model.anchor && def.category === 'desk') {
    for (const p of computerModel('pc_basic').parts) out.push({ grid: p.grid, at: [p.at[0] + model.anchor.monitorX, p.at[1], p.at[2]] });
    for (const p of chairModel('chair_basic')) out.push({ grid: p.grid, at: [p.at[0] + model.anchor.chairX, p.at[1], p.at[2]] });
  }
  return out;
}

function ensure(): boolean {
  if (renderer) return true;
  try {
    const canvas = document.createElement('canvas');
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(SIZE, SIZE, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = SRGBColorSpace;
    scene = new Scene();
    scene.add(new HemisphereLight(0xfff3e2, 0xb9a6e8, 1.7), new AmbientLight(0xffffff, 0.25));
    const sun = new DirectionalLight(0xffe2bd, 1.7);
    sun.position.set(6, 10, 7);
    scene.add(sun);
    camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    return true;
  } catch {
    renderer = null;
    return false;
  }
}

function draw(defId: string): string {
  if (!ensure() || !renderer || !scene || !camera) return '';
  const geos: BufferGeometry[] = [];
  for (const p of parts(defId)) {
    const g = meshVoxels(p.grid, { jitter: 0.03 });
    g.translate(p.at[0] * VOXEL, p.at[1] * VOXEL, p.at[2] * VOXEL);
    geos.push(g);
  }
  if (!geos.length) return '';
  const merged = geos.length > 1 ? mergeGeometries(geos) : geos[0]!;
  const mesh = new Mesh(merged ?? geos[0]!, VOXEL_MATERIAL);
  const group = new Group();
  group.add(mesh);
  scene.add(group);
  // Frame it from the office's isometric angle.
  const box = new Box3().setFromObject(group);
  const c = box.getCenter(new Vector3());
  const sz = box.getSize(new Vector3());
  const elev = Math.atan(1 / Math.SQRT2);
  const dir = new Vector3(Math.sin(Math.PI / 4) * Math.cos(elev), Math.sin(elev), Math.cos(Math.PI / 4) * Math.cos(elev));
  camera.position.copy(c).addScaledVector(dir, 30);
  camera.lookAt(c);
  camera.updateMatrixWorld(true);
  // Projected extent of the box's corners.
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const v = new Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse);
    minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
  }
  const half = Math.max(maxX - minX, maxY - minY, sz.length() * 0.2) / 2 * 1.12;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  camera.left = cx - half; camera.right = cx + half; camera.top = cy + half; camera.bottom = cy - half;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  scene.remove(group);
  for (const g of geos) g.dispose();
  if (merged && merged !== geos[0]) merged.dispose();
  return url;
}

function pump(): void {
  pumping = true;
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < 10) {
    const id = queue.shift()!;
    let url = '';
    try { url = draw(id); } catch { url = ''; }
    cache.set(id, url);
    for (const cb of waiting.get(id) ?? []) cb(url);
    waiting.delete(id);
  }
  if (queue.length) { requestAnimationFrame(pump); return; }
  pumping = false;
  clearTimeout(idle);
  idle = window.setTimeout(release, 8000);
}

function release(): void {
  if (pumping || queue.length) return;
  renderer?.dispose();
  renderer?.forceContextLoss();
  renderer = null;
  scene = null;
  camera = null;
}

/** The picture of a piece, at once if it was drawn already (else '' and `then` is called when it is). */
export function itemThumb(defId: string, then?: (url: string) => void): string {
  const have = cache.get(defId);
  if (have !== undefined) return have;
  if (then) waiting.set(defId, [...(waiting.get(defId) ?? []), then]);
  if (!queue.includes(defId)) queue.push(defId);
  if (!pumping) { pumping = true; requestAnimationFrame(pump); }
  return '';
}

/** Puts the picture of `defId` in `img` (now or as soon as it is drawn). */
export function fillThumb(img: HTMLImageElement, defId: string): void {
  const url = itemThumb(defId, (u) => { if (u) { img.src = u; img.classList.add('ready'); } });
  if (url) { img.src = url; img.classList.add('ready'); }
}

/** Tests: forget the drawn pictures. */
export function clearThumbs(): void {
  cache.clear();
  queue = [];
}
