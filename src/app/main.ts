import { SIM_CONFIG } from '../sim/config';
import { NEXT_SIZE, type OfficeSize } from '../content/officeSizes';
import type { Project } from '../sim/model/state';
import { Game } from '../sim/game';
import { unlockAll } from '../sim/systems/progress';
import { getActivity } from '../sim/systems/activities';
import { blockedCells, getItemDef, itemFits } from '../sim/systems/office';
import { petFloor } from '../sim/systems/pets';
import { createNewGame } from '../sim/state';
import { checksum, deserialize, SaveError, serialize } from '../sim/save/save';
import { SaveManager, type ManualSlot } from '../platform/saveManager';
import type { SimEvent } from '../sim/core/events';
import { OfficeScene, type CameraMode } from '../render/officeScene';
import { GameUI, type StartMode } from '../ui/gameUI';
import { CompressedStorage, DEBUG_SAVE_PREFIX, LocalSaveStorage, pickTextFile, SAVE_PREFIX } from '../platform/storage';
import { askPersistentStorage, chooseStart, storageEstimate } from '../platform/durable';
import { createPlatform } from '../platform/native';
import { applyPrefs, loadPrefs } from '../ui/a11y';
import { ERROR_LOG_KEY, ErrorLog, installErrorLog, localLogStore } from '../platform/errorLog';
import { BUILD_INFO } from './buildInfo';
import { AdaptiveQuality, initialLevel, QUALITY_PREFS, type QualityLevel, type QualityPref } from './quality';
import { WorldClock } from '../render/worldClock';
import { CATALOGS, setLocale, t, type Locale } from '../i18n/i18n';
import { SoundEngine } from '../audio/sound';
import { moodFor } from '../audio/music';

const GAME_VERSION = BUILD_INFO.version;
const params = new URLSearchParams(location.search);
const debug = params.has('debug');
/**
 * Debug/test sessions (?debug) play in a sandbox with their own save slots, so
 * test URLs (?debug&fresh, ?seed…) can never overwrite a real game. In a normal
 * session every URL parameter except lang/cam is ignored.
 */
/** 0.45.0 (E6): the local record of the last errors (never sent anywhere; read, copied or exported by hand). */
const errorLog = new ErrorLog(localLogStore(debug ? 'empires.debug.errors' : ERROR_LOG_KEY));
installErrorLog(errorLog);
const local = new LocalSaveStorage(debug ? DEBUG_SAVE_PREFIX : SAVE_PREFIX);
/** 0.45.0 (E3): saves are stored compact; older plain saves keep loading (and are compacted, verified, after start). */
const storage = new CompressedStorage(local);

// Language: ?lang=en > saved preference > Spanish (default).
const savedLocale = (() => { try { return localStorage.getItem('empires.locale'); } catch { return null; } })();
const wantedLocale = params.get('lang') ?? savedLocale ?? 'es';
setLocale((wantedLocale in CATALOGS ? wantedLocale : 'es') as Locale);
document.documentElement.lang = wantedLocale in CATALOGS ? wantedLocale : 'es';

// 0.45.0 (D8): text size and reduced motion, before anything is drawn.
applyPrefs(loadPrefs());
// 0.39.0: touch screens get finger-sized targets (style.css, `html.touch`).
document.documentElement.classList.toggle('touch', (navigator.maxTouchPoints ?? 0) > 0 || (matchMedia?.('(pointer: coarse)').matches ?? false));

const saves = new SaveManager(storage, { gameVersion: GAME_VERSION, now: () => new Date().toISOString() });
/** 0.39.0 (D-121): web or the iOS / Android app; native plugins only load inside the app. */
const platform = createPlatform();
/** 0.39.0 (D-120): the durable copy of the game (IndexedDB on the web, a private file in the app). */
const mirror = platform.mirror(debug ? 'debug-auto' : 'auto');
const mirrorText = await mirror.read();
let startupNotice: string | null = null;
/** Set before a deliberate reload (import / new game) so the hide-autosave can't overwrite the new save. */
let reloading = false;
/** 0.39.0: autosave bookkeeping (D-120). */
let lastSavedTick = -1;
let mirrorSavedAt: number | null = null;
let persistAsked = false;
let persisted: boolean | null = null;
/** 0.45.0 (E3): storage problems are never silent — the latest one, and whether the player was told. */
let storageWarn: null | 'quick_full' | 'failed' | 'low_space' = null;
let warnedQuick = false;
let quota: { usage: number; quota: number } | null = null;
const AUTOSAVE_MS = 60_000;
let lastAutosave = performance.now();

function loadOrCreate(): Game {
  if (!(debug && params.has('fresh'))) {
    const res = saves.load();
    if (res.problems.length) console.warn('Save problems', res.problems, 'quarantined', res.quarantined);
    // The durable copy wins only for the same game further on, or when the slots lost everything (D-120).
    const start = chooseStart(res.state, mirrorText);
    if (start.state) {
      if (start.fromMirror) { startupNotice = 'toast.recovered_durable'; saves.save(start.state); }
      else if (res.recovered) startupNotice = 'toast.recovered_backup';
      return new Game(start.state);
    }
  }
  const seed = debug && params.has('seed') ? Number(params.get('seed')) : (Date.now() % 2147483647);
  return new Game(createNewGame(seed));
}

let game = loadOrCreate();
const savedCam = (() => { try { return localStorage.getItem('empires.camera'); } catch { return null; } })();
const camMode: CameraMode = (params.get('cam') as CameraMode) ?? (savedCam === 'iso' ? 'iso' : 'dim');
const scene = new OfficeScene(document.getElementById('stage')!, camMode);

// 0.39.0 (D-123): graphics quality — the player's choice, or automatic (remembered on this device).
const store = (k: string, v?: string): string | null => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* ignore */ } return null; };
let qualityPref: QualityPref = (QUALITY_PREFS as readonly string[]).includes(store('empires.quality') ?? '') ? (store('empires.quality') as QualityPref) : 'auto';
const hints = { coarse: matchMedia?.('(pointer: coarse)').matches ?? false, minSide: Math.min(screen.width, screen.height), memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory, cores: navigator.hardwareConcurrency };
const autoLevel = (): QualityLevel => { const saved = store('empires.quality.auto'); return saved === 'high' || saved === 'medium' || saved === 'low' ? saved : initialLevel(hints); };
const adaptive = new AdaptiveQuality(qualityPref === 'auto' ? autoLevel() : qualityPref);
scene.setQuality(adaptive.level);

/**
 * Prerelease 1 (D-131): how the game opens. The main menu by default; straight into
 * the game after loading or importing; the new-game flow after «New game»; and the
 * quick creator in test sessions (?debug&fresh). Other ?debug sessions open in the
 * office (as before) unless ?menu asks for the main menu.
 */
const flow = (() => { try { const f = sessionStorage.getItem('empires.flow'); sessionStorage.removeItem('empires.flow'); return f; } catch { return null; } })();
const setFlow = (f: 'new' | 'play') => { try { sessionStorage.setItem('empires.flow', f); } catch { /* ignore */ } };
const startMode: StartMode = debug && params.has('fresh') ? 'quick'
  : flow === 'new' ? 'new'
  : flow === 'play' ? 'play'
  : debug && !params.has('menu') ? 'play'
  : 'title';

/**
 * Reload into a game that has just replaced the current one (load, import, new game).
 * The durable copy is written FIRST: on start it wins for «the same game further on»,
 * so reloading before it is replaced would bring the old game back (D-120, D-131).
 */
function reloadAfterMirror(text: string): void {
  reloading = true;
  const go = () => location.reload();
  void mirror.write(text).then(go, go);
  setTimeout(go, 4000); // never stuck if the durable store hangs
}

const services: import('../ui/gameUI').UIServices = {
  startMode,
  slots: () => saves.list(),
  saveToSlot(slot: ManualSlot): boolean { return saves.saveTo(slot, game.state); },
  deleteSlot(slot: ManualSlot): boolean { return saves.deleteSlot(slot); },
  loadSlot(slot: ManualSlot): void {
    try {
      const text = saves.readSlot(slot);
      saves.importText(text); // validated; the game in progress rotates to a backup
      sessionStorage.setItem('empires.notice', 'toast.loaded');
      setFlow('play');
      reloadAfterMirror(saves.lastText ?? text);
    } catch (e) {
      ui.toast(e instanceof SaveError ? t(`save.error.${e.code}`) : t('toast.import_failed'), 'alert', { now: true });
    }
  },
  save(manual = false): boolean {
    const ok = saves.save(game.state);
    lastSavedTick = game.state.tick;
    // The durable copy is written after every save, asynchronously (never blocks a frame). If the quick
    // slots failed (quota), the game is still safe as long as the durable copy succeeds.
    const text = ok ? saves.lastText : (() => { try { return serialize(game.state, { gameVersion: GAME_VERSION, savedAt: new Date().toISOString() }); } catch { return null; } })();
    if (!ok) errorLog.note('save', `quick save failed: ${saves.lastError ?? 'unknown'}${local.lastError ? ` (${local.lastError})` : ''}`);
    if (ok && saves.droppedBackup) { saves.droppedBackup = false; errorLog.note('save', 'oldest backup dropped to make room'); }
    if (text) void mirror.write(text).then((m) => {
      if (m) mirrorSavedAt = Date.now();
      if (ok) { if (storageWarn !== 'low_space') storageWarn = null; return; }
      // 0.45.0 (E3): the quick slots failed. With the durable copy the game is safe, but the player should know (once).
      storageWarn = m ? 'quick_full' : 'failed';
      if (!m) { errorLog.note('save', 'durable copy failed too'); ui.toast(t('toast.save_failed'), 'alert'); }
      else if (manual || !warnedQuick) { warnedQuick = true; ui.toast(t('toast.save_quick_full'), 'alert'); }
    });
    else if (!ok) { storageWarn = 'failed'; errorLog.note('save', 'nothing could be written'); ui.toast(t('toast.save_failed'), 'alert'); }
    if (ok && !persistAsked) { persistAsked = true; void askPersistentStorage().then((p) => { persisted = p; }); }
    return ok;
  },
  lastSaved(): number | null { return Math.max(saves.lastSavedAt ?? 0, mirrorSavedAt ?? 0) || null; },
  storageInfo(): { mirror: string; persisted: boolean | null; platform: string } { return { mirror: mirror.kind, persisted, platform: platform.kind }; },
  storageStatus() {
    const u = saves.usage();
    // localStorage counts UTF-16 characters: two bytes each.
    const kb = Math.round(u.reduce((a, x) => a + x.chars, 0) * 2 / 1024);
    const current = u.find((x) => x.slot === 'auto');
    return { kb, compressed: current?.compressed ?? false, mirror: mirror.kind, mirrorSaved: mirrorSavedAt !== null ? 'ok' as const : mirrorText ? 'present' as const : 'pending' as const, warn: storageWarn, quotaPct: quota && quota.quota ? Math.round((quota.usage / quota.quota) * 100) : null };
  },
  haptic(kind: 'light' | 'success'): void { platform.haptic(kind); },
  quality(): { pref: QualityPref; level: QualityLevel } { return { pref: qualityPref, level: scene.quality }; },
  setQuality(pref: QualityPref): void {
    qualityPref = pref;
    store('empires.quality', pref);
    adaptive.level = pref === 'auto' ? autoLevel() : pref;
    scene.setQuality(adaptive.level);
  },
  diagnostics(): Record<string, string | number | boolean | null> {
    const gpu = scene.gpuInfo();
    const st = scene.stats();
    // 0.45.0 (E3): the real size in storage (compact), in KB (UTF-16: two bytes per character).
    const slot = (k: string) => Math.round(((storage.storedLength(k) ?? 0) * 2) / 1024);
    return {
      version: `${BUILD_INFO.version} (${BUILD_INFO.commit}, ${BUILD_INFO.date})`, platform: platform.kind, quality: `${qualityPref} → ${scene.quality}`, fps: Math.round(fps),
      gpu: gpu.renderer, pixelRatio: gpu.pixelRatio, screen: `${innerWidth}×${innerHeight} @${devicePixelRatio}`, calls: st.calls, triangles: st.triangles, geometries: st.geometries, textures: st.textures,
      heapMB: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory ? Math.round((performance as Performance & { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize / 1048576) : null,
      saveKB: slot('auto'), backupsKB: slot('auto.bak1') + slot('auto.bak2'), compact: saves.usage().filter((x) => x.compressed).length, durable: mirror.kind, persisted, lastSaved: saves.lastSavedAt ? new Date(saves.lastSavedAt).toLocaleTimeString() : null,
      day: game.state.day, language: document.documentElement.lang, online: navigator.onLine,
    };
  },
  supportReport(): string {
    const st = services.storageStatus?.();
    return errorLog.report({
      version: `${BUILD_INFO.version} (${BUILD_INFO.commit}, ${BUILD_INFO.date})`, platform: platform.kind, device: navigator.userAgent,
      screen: `${innerWidth}×${innerHeight} @${devicePixelRatio}`, language: document.documentElement.lang, quality: `${qualityPref} → ${scene.quality}`,
      storageKB: st?.kb, compact: st?.compressed, durable: mirror.kind, persisted, storageWarning: storageWarn, siteStoragePct: st?.quotaPct,
      day: game.state.day, schema: game.state.schemaVersion,
    });
  },
  exportSupport(): void {
    const file = `empires-support-${BUILD_INFO.version}.txt`;
    void platform.exportFile(file, services.supportReport!()).then((ok) => { if (ok) ui.toast(t('toast.exported', { file }), 'check'); });
  },
  clearErrors(): void { errorLog.clear(); },
  errorCount(): number { return errorLog.list().length; },
  exportSave(): void {
    // 0.43.0: a file name every system accepts (accents become plain letters: «Ñandú» → «Nandu»).
    const name = game.state.company.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '') || 'partida';
    const file = `${name}-dia${game.state.day}.empires`;
    // 0.39.0: a download on the web; the system's share sheet in the iOS / Android app (0.43.0: and on phone browsers).
    // The whole game travels in the file: nothing stays behind in this browser or device.
    void platform.exportFile(file, serialize(game.state, { gameVersion: GAME_VERSION, savedAt: new Date().toISOString() }))
      .then((ok) => { if (ok) ui.toast(t('toast.exported', { file }), 'check'); });
  },
  async importSave(): Promise<void> {
    const picked = await pickTextFile();
    if (!picked) return; // cancelled: nothing changes
    if ('error' in picked) { ui.toast(t(`save.error.${picked.error}`), 'alert'); return; }
    const text = picked.text;
    try {
      // Validated first (nothing is written yet), then the player confirms replacing the game in progress
      // (which stays in a backup). A file that fails leaves the current game exactly as it was.
      const incoming = deserialize(text);
      if (game.state.setupComplete && !(await ui.askConfirm(t('menu.import_confirm', { company: incoming.company.name || '—', day: incoming.day, current: game.state.company.name, currentDay: game.state.day })))) return;
      saves.importText(text); // validated + previous game kept as backup
      sessionStorage.setItem('empires.notice', 'toast.imported');
      setFlow('play');
      reloadAfterMirror(saves.lastText ?? text);
    } catch (e) {
      ui.toast(e instanceof SaveError ? t(`save.error.${e.code}`) : t('toast.import_failed'), 'alert', { now: true });
    }
  },
  newGame(): void {
    saves.startOver(); // the previous game stays in a backup slot
    const fresh = createNewGame(Date.now() % 2147483647);
    saves.save(fresh);
    // The durable copy must follow, or the next start would bring the old game back.
    setFlow('new');
    reloadAfterMirror(saves.lastText ?? serialize(fresh, { gameVersion: GAME_VERSION, savedAt: new Date().toISOString() }));
  },
  setLocale(l: Locale): void {
    try { localStorage.setItem('empires.locale', l); } catch { /* ignore */ }
    document.documentElement.lang = l;
  },
  setCamera(mode: CameraMode): void {
    scene.setCameraMode(mode);
    try { localStorage.setItem('empires.camera', mode); } catch { /* ignore */ }
  },
};

// Sound (0.18.0): created on the first gesture (autoplay rules); preferences in this browser only.
const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
  ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
const sound = new SoundEngine(AC && !params.has('mute') ? () => new AC() : null, (() => { try { return localStorage; } catch { return null; } })());
for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, () => sound.unlock(), { capture: true });
services.sound = sound;
const ui = new GameUI(document.getElementById('ui')!, game, scene, services, debug, BUILD_INFO);
// 0.45.0 (E3): saves written before 0.45 are plain JSON. Once the game is open (and its durable copy exists),
// rewrite them compact, one by one, each verified — a slot that does not read back the same stays as it was.
setTimeout(() => {
  try {
    const n = saves.compactLegacy();
    if (n) errorLog.note('info', `compacted ${n} older save slot(s)`);
  } catch (e) { errorLog.capture(e, 'compact'); }
  void storageEstimate().then((e) => {
    if (!e) return;
    quota = { usage: e.usage, quota: e.quota };
    if (e.quota && e.usage / e.quota > 0.85) { storageWarn ??= 'low_space'; errorLog.note('save', `site storage ${Math.round((e.usage / e.quota) * 100)}% full`); }
  });
}, 5000);
// An existing game with no durable copy yet (an update from 0.38 or earlier, or IndexedDB cleared by the
// browser): make the copy now instead of at the first autosave, so the protection starts on opening.
if (!mirrorText && game.state.tick > 0) services.save();
let pending: SimEvent[] = [];
game.onUpdate((events) => pending.push(...events));


scene.sync(game.state);
// A loaded game appears with everyone already at their place and pose (even if it starts paused).
scene.settle();
ui.start();
try {
  const notice = startupNotice ?? sessionStorage.getItem('empires.notice');
  sessionStorage.removeItem('empires.notice');
  // 0.43.0: a game just imported or loaded opens paused, so the player can check it before time moves on.
  if (notice === 'toast.imported' || notice === 'toast.loaded') { game.clock.setSpeed(0); ui.renderHud(true); }
  if (notice) setTimeout(() => ui.toast(t(notice), notice === 'toast.imported' || notice === 'toast.loaded' ? 'check' : 'alert'), 600);
} catch { /* ignore */ }

// F1.10 stress scene: extra cosmetic Empirians (render only, not in the simulation).
const stress = debug ? Math.min(30, Number(params.get('stress') ?? 0)) : 0;
for (let i = 0; i < stress; i++) {
  const r = (n: number) => Math.floor(Math.random() * n);
  scene.ensureEmpirian(`stress-${i}`, { skin: r(8), hairStyle: r(8), hairColor: r(12), top: r(5), topColor: r(10), pantsColor: r(6), accessory: r(6) });
}

// Pause + save when the app goes to background or closes (D-013); 0.39.0 (D-121): the same in the
// iOS / Android app, the sound stops, and the Android back button closes windows before anything else.
let hidden = false;
platform.attach({
  onPause() {
    if (hidden) return;
    hidden = true;
    sound.suspend();
    if (reloading) return;
    if (game.clock.speed !== 0) game.clock.setSpeed(0);
    if (game.state.setupComplete) services.save();
    ui.renderHud(true);
  },
  onResume() {
    if (!hidden) return;
    hidden = false;
    // Back safely: still paused (the player chooses when to go on), no huge frame step, sizes refreshed.
    last = performance.now();
    scene.resize();
    sound.resume();
    ui.renderHud(true);
  },
  onBack() {
    if (ui.handleBack()) return true;
    // Nothing open: save and send the app home (Android convention) — the game is never lost.
    if (game.state.setupComplete) services.save();
    platform.minimize();
    return true;
  },
});

let last = performance.now();
let fps = 60;
/** World animation time: stops while the game is paused (see render/worldClock.ts). */
const world = new WorldClock();
let sizeFrame = 0;
function loop(now: number): void {
  if (++sizeFrame % 20 === 0) scene.checkSize(); // B1 (D-203): a size change nobody announced
  const dtMs = Math.min(250, now - last);
  last = now;
  fps = fps * 0.95 + (1000 / Math.max(1, dtMs)) * 0.05;
  game.frame(dtMs);
  // Before the studio exists (founder creation) the world is not "paused": keep it alive.
  world.advance(dtMs / 1000, game.state.setupComplete ? game.clock.speed : 1);
  if (pending.length) {
    const evs = pending;
    pending = [];
    scene.sync(game.state);
    scene.handleEvents(evs, world.time);
    ui.handleEvents(evs);
  }
  scene.update(world.dt, world.time, game.clock.speed);
  // Camera eases on real time: it can be moved while the world is paused (0.21.0).
  scene.cameraTick(dtMs / 1000);
  // World sounds only while the world runs (the pause silences keyboards and the room, not the interface).
  {
    const s = game.state;
    const typists = s.setupComplete ? s.empirians.filter((e) => e.activity === 'coding' || e.activity === 'testing').length : 0;
    // 0.33.0 (D-095): the music follows the studio's mood (deadline close, end of the day, people working).
    const active = s.activeProjectId ? s.projects.find((p) => p.id === s.activeProjectId) : undefined;
    // Work in progress (a game or a contract), not who is typing this second: breaks and coffee must not flip the music every bar.
    const working = s.setupComplete && (!!s.activeProjectId || !!s.secondProjectId || !!s.contracts.active) ? 1 : 0;
    const mood = moodFor({ typists: working, hour: s.setupComplete ? s.tick % 8 : 0, daysToDeadline: active && !active.result ? active.deadlineDay - s.day : null });
    sound.world(world.dt, s.setupComplete && game.clock.speed > 0, typists, game.clock.speed, mood);
  }
  ui.frame(fps);
  // 0.39.0 (D-123): automatic quality steps down if the game stays slow while it is being played.
  if (qualityPref === 'auto') {
    const next = adaptive.sample(fps, dtMs, !hidden && game.clock.speed > 0);
    if (next) { scene.setQuality(next); store('empires.quality.auto', next); }
  }
  // 0.39.0 (D-120): autosave every minute of real play (only if the world moved since the last save).
  if (now - lastAutosave > AUTOSAVE_MS) {
    lastAutosave = now;
    if (game.state.setupComplete && game.state.tick !== lastSavedTick && !reloading) services.save();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.addEventListener('resize', () => scene.resize());
// B1 (D-203): a turned phone settles its measurements over a few frames: frame again as they arrive.
const settleSize = (): void => { scene.resize(); for (const ms of [60, 200, 450, 900]) setTimeout(() => scene.checkSize(), ms); };
window.addEventListener('orientationchange', settleSize);
window.visualViewport?.addEventListener('resize', settleSize);
screen.orientation?.addEventListener?.('change', settleSize);

// 0.39.0 (D-122): the installable web game. Only on the web (the app carries its files), never in
// test sessions. A new version never reloads a game in progress: the player is told, and updating
// saves first. Saves are not in the caches (localStorage / IndexedDB), so no version change touches them.
if (!platform.native && !debug && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  void navigator.serviceWorker.register('./sw.js').then((reg) => {
    const offer = (): void => {
      if (!reg.waiting || !navigator.serviceWorker.controller) return;
      ui.showUpdateReady(() => {
        if (game.state.setupComplete) services.save();
        reloading = true;
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
        reg.waiting?.postMessage('SKIP_WAITING');
      });
    };
    offer();
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(); });
    });
    // Look for a new version now and then while playing online (cheap: one small request).
    setInterval(() => { if (navigator.onLine) void reg.update().catch(() => {}); }, 30 * 60_000);
  }).catch(() => { /* no offline mode: the game works the same online */ });
}
// The browser's own «install» offer (Chromium): kept for the menu's «Install EMPIRES».
window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault();
  ui.setInstallPrompt(() => { void (ev as Event & { prompt(): Promise<void> }).prompt(); ui.setInstallPrompt(null); });
});

if (debug) {
  (window as unknown as Record<string, unknown>).__empires = {
    get game() { return game; },
    scene,
    world,
    ui,
    sound,
    /** Advance n ticks instantly (test helper). */
    advance(n: number) { for (let i = 0; i < n && !game.state.pendingDecision; i++) game.tick(); },
    /** Advance n ticks, answering any question with its first option (test helper). */
    play(n: number) {
      for (let i = 0; i < n; i++) {
        const d = game.state.pendingDecision;
        if (d) game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[0]!.id });
        else game.tick();
      }
    },
    /** The game as a save file (test helper: reload it through the real loading path). */
    saveText() { return serialize(game.state, { gameVersion: GAME_VERSION, savedAt: new Date().toISOString() }); },
    /** Open every progression unlock (test helper for suites about the mechanics, D-062). */
    unlockAll() { unlockAll(game.state); ui.renderHud(true); },
    /**
     * X4 (D-242, test helper): opens an activity of this kind for the game in development (as the team would),
     * with an expert's hint if asked. Returns it; `activityBest()` gives its best answer.
     */
    startActivity(kind: string, expert = false) {
      const s = game.state;
      const p = s.projects.find((x) => x.id === s.activeProjectId);
      const def = getActivity(kind);
      const host = s.empirians.find((e) => e.id === s.founderId);
      if (!p || !def || !host) return null;
      const draft = { ...def.build(s, p, host), id: `A-dbg-${s.tick}-${kind}`, kind: def.kind, projectId: p.id, hostId: host.id, offeredDay: s.day, expiresDay: s.day + 4 };
      const hint = expert ? (def.hint ? def.hint(draft) : def.best(draft)[0]) : undefined;
      s.activity = { ...draft, ...(hint !== undefined ? { hint } : {}) };
      ui.renderHud(true);
      return JSON.parse(JSON.stringify(s.activity));
    },
    activityBest() { const a = game.state.activity; return a ? getActivity(a.kind)?.best(a) ?? [] : []; },
    /** Raise a dynamic/story event now (test helper). */
    forceEvent(kind: string) { return game.forceEvent(kind); },
    /**
     * D-141 (test helper): meets the next building's progression requirements — the expansion
     * milestone, stand-in released games, no recent move — for suites about something else.
     */
    readyToMove() {
      const s = game.state;
      unlockAll(s);
      const next = NEXT_SIZE[(s.office.size ?? 'room') as OfficeSize];
      const need = next ? SIM_CONFIG.moves.minGames[next] ?? 0 : 0;
      for (let i = s.projects.filter((p) => p.result && !p.commission).length; i < need; i++) {
        s.projects.push({ id: `P-mv${i}`, name: `MV${i}`, topicId: 'kart', size: 'small', phase: 'released', focus: 0.5, features: [], crew: {}, decisionsTaken: [], bugs: { hidden: 0, known: 0, fixed: 0 }, result: { releasedDay: 1, price: 9.99, reviews: [], averageScore: 6, weeklySales: [100], totalUnits: 100, revenue: 1000, explanation: [], salesEnded: true } } as unknown as Project);
      }
      delete s.office.lastMoveDay;
    },
    /** True when every piece of furniture is validly placed (no overlaps, nothing blocked) (test helper, D-133). */
    officeValid() { const o = game.state.office; return o.items.every((it) => itemFits(o, it)); },
    /** A catalogue entry (test helper, 0.43.0). */
    itemDef(id: string) { return getItemDef(id); },
    /** 0.43.0 (test helper): furniture cells and the free floor pets may stop on. */
    petFloor() { const o = game.state.office; return { w: o.w, d: o.d, solid: Array.from(blockedCells(o)), free: Array.from(petFloor(o)) }; },
    /** 0.44.0 (test helpers): save now, through the real path; a save file's checksum (to build an old-version file). */
    saveNow() { services.save(); },
    checksum(text: string) { return checksum(text); },
  };
}
