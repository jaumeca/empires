#!/usr/bin/env node
/**
 * Reproducible web releases (0.34.0, block 26). No network, no secrets.
 *
 *   node tools/release/release.mjs candidate
 *     From a clean, committed tree: builds `dist/` for HEAD (label = HEAD, date =
 *     its commit date) and writes `.release/candidate.json` (source commit,
 *     version, date, SHA-256 of every file and of the whole bundle). The tests
 *     (unit, e2e, gallery, upgrade) then run against exactly this `dist/`.
 *
 *   node tools/release/release.mjs stamp <candidate.json>
 *     (D-202: the candidate is built from `despliegue`; production-web only receives the compiled files.)
 *     In the release worktree (production-web with the source merged): writes
 *     `release.json` (version, source commit, date, bundle hash). A build of the
 *     release branch names the SOURCE commit (not the release commit: no
 *     circular dependency) while its code is identical to it.
 *
 *   node tools/release/release.mjs verify <candidate.json> [outDir]
 *     Builds the current checkout into a temporary folder and compares every
 *     file with the candidate: exit 0 only if the bundle is byte-identical
 *     (what is published is what was tested).
 */
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';

const sh = (cmd, env = {}) => execSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } }).toString().trim();
const files = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
function manifest(dir) {
  const out = {};
  for (const f of files(dir).sort()) out[relative(dir, f).split('\\').join('/')] = createHash('sha256').update(readFileSync(f)).digest('hex');
  const bundle = createHash('sha256').update(Object.entries(out).map(([k, v]) => `${v}  ${k}`).join('\n')).digest('hex');
  return { files: out, bundleHash: bundle };
}
const version = () => JSON.parse(readFileSync('package.json', 'utf8')).version;

const [cmd, arg, outArg] = process.argv.slice(2);
if (cmd === 'candidate') {
  const dirty = sh('git status --porcelain --untracked-files=no');
  if (dirty) { console.error('release: the tree has uncommitted changes — commit the candidate first:\n' + dirty); process.exit(1); }
  const sourceCommit = sh('git rev-parse HEAD');
  const date = sh(`git show -s --format=%cs ${sourceCommit}`);
  sh('npx vite build --outDir dist --emptyOutDir', { EMPIRES_COMMIT: sourceCommit.slice(0, 7), EMPIRES_BUILD_DATE: date });
  const m = manifest('dist');
  mkdirSync('.release', { recursive: true });
  const cand = { version: version(), sourceCommit, date, label: sourceCommit.slice(0, 7), ...m };
  writeFileSync('.release/candidate.json', JSON.stringify(cand, null, 2) + '\n');
  console.log(`candidate ${cand.version} from ${sourceCommit.slice(0, 7)} (${date}) — bundle ${m.bundleHash.slice(0, 16)}… (${Object.keys(m.files).length} files) → dist/, .release/candidate.json`);
} else if (cmd === 'stamp') {
  const cand = JSON.parse(readFileSync(arg, 'utf8'));
  writeFileSync('release.json', JSON.stringify({ version: cand.version, sourceCommit: cand.sourceCommit, date: cand.date, bundleHash: cand.bundleHash }, null, 2) + '\n');
  console.log(`release.json: ${cand.version} from ${cand.sourceCommit.slice(0, 7)}`);
} else if (cmd === 'verify') {
  const cand = JSON.parse(readFileSync(arg, 'utf8'));
  const out = outArg ?? join(tmpdir(), `empires-verify-${process.pid}`);
  sh(`npx vite build --outDir ${JSON.stringify(out)} --emptyOutDir`, { EMPIRES_COMMIT: '', EMPIRES_BUILD_DATE: '' });
  const m = manifest(out);
  const diff = [...new Set([...Object.keys(m.files), ...Object.keys(cand.files)])].filter((k) => m.files[k] !== cand.files[k]);
  if (diff.length) { console.error(`verify: DIFFERENT from the tested candidate (${diff.join(', ')})`); process.exit(1); }
  console.log(`verify: identical to the tested candidate — bundle ${m.bundleHash.slice(0, 16)}… (${Object.keys(m.files).length} files)`);
} else if (cmd === 'publish' || cmd === 'check') {
  // 0.39.0: production-web holds ONLY the compiled files (Hostinger copies the branch as is into
  // public_html, without building). `publish` replaces the content of a production-web checkout with
  // the tested dist/ and writes release.json; `check` compares such a checkout with the candidate,
  // file by file (README.md and release.json aside). Neither commits nor pushes.
  const cand = JSON.parse(readFileSync(arg, 'utf8'));
  const dir = outArg;
  if (!dir) { console.error(`usage: release.mjs ${cmd} <candidate.json> <production-web checkout>`); process.exit(1); }
  const extra = new Set(['README.md', 'release.json']);
  if (cmd === 'publish') {
    const m = manifest('dist');
    if (m.bundleHash !== cand.bundleHash) { console.error('publish: dist/ is not the tested candidate — run `release.mjs candidate` again'); process.exit(1); }
    for (const f of readdirSync(dir)) if (f !== '.git' && !extra.has(f)) sh(`rm -rf ${JSON.stringify(join(dir, f))}`);
    sh(`cp -a dist/. ${JSON.stringify(dir)}/`);
    writeFileSync(join(dir, 'release.json'), JSON.stringify({ version: cand.version, sourceCommit: cand.sourceCommit, date: cand.date, bundleHash: cand.bundleHash, layout: 'compiled files at the root (the content of dist/), served as is by Hostinger' }, null, 2) + '\n');
  }
  const all = files(dir).filter((f) => { const k = relative(dir, f).split('\\').join('/'); return k !== '.git' && !k.startsWith('.git/'); }); // a worktree's .git is a file
  const got = {};
  for (const f of all.sort()) { const k = relative(dir, f).split('\\').join('/'); if (!extra.has(k)) got[k] = createHash('sha256').update(readFileSync(f)).digest('hex'); }
  const diff = [...new Set([...Object.keys(got), ...Object.keys(cand.files)])].filter((k) => got[k] !== cand.files[k]);
  if (diff.length) { console.error(`${cmd}: the checkout is NOT the tested candidate (${diff.join(', ')})`); process.exit(1); }
  console.log(`${cmd}: ${dir} holds exactly the tested candidate ${cand.version} from ${cand.sourceCommit.slice(0, 7)} — bundle ${cand.bundleHash.slice(0, 16)}… (${Object.keys(got).length} files)`);
} else {
  console.error('usage: release.mjs candidate | stamp <candidate.json> | verify <candidate.json> [outDir] | publish|check <candidate.json> <production-web checkout>');
  process.exit(1);
}
