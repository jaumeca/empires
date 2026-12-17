import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Native packaging (D-007, D-121). One game core: the web build in dist/ is the
 * app. iOS and Android projects live in ios/ and android/ (docs/IOS_RELEASE.md,
 * docs/ANDROID_RELEASE.md). The game draws its own safe areas with CSS
 * (viewport-fit=cover + env(safe-area-inset-*)), so the web view goes edge to edge.
 */
const config: CapacitorConfig = {
  appId: 'top.expires.empires',
  appName: 'EMPIRES',
  webDir: 'dist',
  backgroundColor: '#f6d9c4',
  // Logs only in debug builds; nothing is logged by a release build.
  loggingBehavior: 'debug',
  ios: {
    // The page handles notch and home indicator itself (no automatic insets, no rubber-band scroll).
    contentInset: 'never',
    scrollEnabled: false,
    preferredContentMode: 'mobile',
  },
  android: {
    // Never inspectable in a release build (only when built as debug).
    webContentsDebuggingEnabled: false,
    allowMixedContent: false,
  },
  plugins: {
    SystemBars: {
      // Android: edge to edge with the real insets in env(safe-area-inset-*) (and --safe-area-inset-*).
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      // Dark icons on the light, warm EMPIRES background.
      style: 'LIGHT',
    },
  },
};

export default config;
