import { Capacitor } from '@capacitor/core';
import { IndexedDBMirror, NO_MIRROR, type DurableMirror } from './durable';
import { downloadText, shareTextFile } from './storage';

/**
 * 0.39.0 (D-121): the only place that knows whether EMPIRES runs as a web page
 * or as the iOS / Android app. The game talks to this small interface; native
 * plugins are loaded on demand only inside the app, so the web build never
 * depends on them (and works the same as before).
 */
export type PlatformKind = 'web' | 'ios' | 'android';

export interface PlatformHooks {
  /** Android back button / gesture: return true if the game handled it (closed a window…). */
  onBack(): boolean;
  /** The app went to the background (or the tab was hidden). */
  onPause(): void;
  /** The app came back. */
  onResume(): void;
}

export interface Platform {
  readonly kind: PlatformKind;
  readonly native: boolean;
  /** Durable copy of the current game (D-120). */
  mirror(key: string): DurableMirror;
  /** Hooks into the system (back button, background/foreground). Call once. */
  attach(hooks: PlatformHooks): void;
  /** A light, discreet tap on the hand (native only; no-op on the web). */
  haptic(kind: 'light' | 'success'): void;
  /** Send the app to the background (Android, from the menu with the back button). */
  minimize(): void;
  /**
   * Give a file to the player: a download on the web; in the app, the system's share sheet
   * (save to Files / Drive, mail…), because a web view does not download files by itself.
   */
  exportFile(name: string, text: string): Promise<boolean>;
}

function kind(): PlatformKind {
  try {
    const p = Capacitor.getPlatform();
    return p === 'ios' || p === 'android' ? p : 'web';
  } catch {
    return 'web';
  }
}

/** A file in the app's private data directory (survives cache clearing; removed only with the app). */
class NativeFileMirror implements DurableMirror {
  readonly kind = 'file' as const;
  constructor(private readonly key: string) {}
  private path(): string { return `saves/${this.key}.empires`; }
  async read(): Promise<string | null> {
    try {
      const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
      const r = await Filesystem.readFile({ path: this.path(), directory: Directory.Data, encoding: Encoding.UTF8 });
      return typeof r.data === 'string' ? r.data : null;
    } catch {
      return null;
    }
  }
  async write(text: string): Promise<boolean> {
    try {
      const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
      // Written aside, then renamed over the old one: a crash mid-write never leaves half a file.
      await Filesystem.writeFile({ path: `${this.path()}.tmp`, data: text, directory: Directory.Data, encoding: Encoding.UTF8, recursive: true });
      await Filesystem.rename({ from: `${this.path()}.tmp`, to: this.path(), directory: Directory.Data, toDirectory: Directory.Data });
      return true;
    } catch {
      return false;
    }
  }
}

export function createPlatform(): Platform {
  const k = kind();
  const native = k !== 'web';
  return {
    kind: k,
    native,
    mirror: (key) => (native ? new NativeFileMirror(key) : typeof indexedDB !== 'undefined' ? new IndexedDBMirror(key) : NO_MIRROR),
    attach(hooks) {
      // Web: the page's own visibility (also used inside the app as a safety net).
      document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? hooks.onPause() : hooks.onResume()));
      window.addEventListener('pagehide', () => hooks.onPause());
      if (!native) return;
      void import('@capacitor/app').then(({ App }) => {
        void App.addListener('pause', () => hooks.onPause());
        void App.addListener('resume', () => hooks.onResume());
        // Android: back closes the open window; with nothing open, the game handles it (menu, then home).
        void App.addListener('backButton', () => { hooks.onBack(); });
      }).catch(() => {});
    },
    haptic(kind) {
      if (!native) return;
      void import('@capacitor/haptics').then(({ Haptics, ImpactStyle, NotificationType }) => (kind === 'success' ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: ImpactStyle.Light }))).catch(() => {});
    },
    async exportFile(name, text) {
      if (!native) {
        // 0.43.0: on a phone or tablet, the share sheet first (Save to Files, AirDrop, Drive…); a download otherwise.
        const shared = await shareTextFile(name, text);
        if (shared === 'unavailable') downloadText(name, text);
        return shared !== 'cancelled';
      }
      try {
        const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
        const { Share } = await import('@capacitor/share');
        const w = await Filesystem.writeFile({ path: `exports/${name}`, data: text, directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true });
        await Share.share({ title: name, files: [w.uri] });
        return true;
      } catch {
        return false; // cancelled by the player, or no app to share with
      }
    },
    minimize() {
      if (k !== 'android') return;
      void import('@capacitor/app').then(({ App }) => App.minimizeApp()).catch(() => {});
    },
  };
}
