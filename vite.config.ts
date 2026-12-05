import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

/**
 * Build identification (shown in the in-game menu). No network, no secrets.
 * 0.34.0 (block 26): reproducible — the same source gives the same bytes on any day:
 * - a release branch carries `release.json` (version, source commit, date): its
 *   build names the **source** commit it was verified from, never the release
 *   commit itself (no circular dependency);
 * - otherwise `EMPIRES_COMMIT` / `EMPIRES_BUILD_DATE`, else git: HEAD and its
 *   commit date, with `-dirty` when the working tree has uncommitted changes
 *   (a label never claims a commit the code doesn't match).
 */
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const git = (cmd: string): string | null => {
  try { return execSync(`git ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return null; }
};
function buildInfo(): { commit: string; date: string } {
  // An explicit label (release.mjs candidate) wins; then release.json; then git.
  if (process.env.EMPIRES_COMMIT) return { commit: process.env.EMPIRES_COMMIT.slice(0, 12), date: process.env.EMPIRES_BUILD_DATE || git(`show -s --format=%cs ${process.env.EMPIRES_COMMIT}`) || 'unknown' };
  if (existsSync(new URL('./release.json', import.meta.url))) {
    const r = JSON.parse(readFileSync(new URL('./release.json', import.meta.url), 'utf8')) as { sourceCommit: string; date: string };
    // Trusted only while the code is the source commit's (docs and release.json aside), or without git at all.
    const same = git('--version') === null || (git(`cat-file -e ${r.sourceCommit}^{commit}`) !== null && (() => { try { execSync(`git diff --quiet ${r.sourceCommit} -- . ":(exclude)docs" ":(exclude)release.json"`, { stdio: 'ignore' }); return true; } catch { return false; } })());
    if (same) return { commit: r.sourceCommit.slice(0, 7), date: r.date };
  }
  const head = git('rev-parse --short=7 HEAD');
  const dirty = head !== null && (git('status --porcelain --untracked-files=no') ?? '') !== '';
  const commit = process.env.EMPIRES_COMMIT ? process.env.EMPIRES_COMMIT.slice(0, 12) : head ? `${head}${dirty ? '-dirty' : ''}` : 'unknown';
  const date = process.env.EMPIRES_BUILD_DATE || git(`show -s --format=%cs ${process.env.EMPIRES_COMMIT || 'HEAD'}`) || 'unknown';
  return { commit, date };
}
const info = buildInfo();

export default defineConfig({
  // Relative asset paths: the build works from a domain root or any sub-folder.
  base: './',
  define: {
    __EMPIRES_VERSION__: JSON.stringify(pkg.version),
    __EMPIRES_COMMIT__: JSON.stringify(info.commit),
    __EMPIRES_BUILD_DATE__: JSON.stringify(info.date),
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 900, outDir: 'dist', emptyOutDir: true },
  test: {
    include: process.env.EMPIRES_REPORT ? ['tools/**/*.report.ts'] : ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 120_000,
  },
});
