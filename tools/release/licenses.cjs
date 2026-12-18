/**
 * Third-party notices (0.39.0): the licence text of every package that ships
 * inside the game (npm production dependencies), written to
 * public/third-party-licenses.txt — shown in the game («Credits and licences»)
 * and part of every build (web, Android, iOS). Run after changing dependencies:
 *   node tools/release/licenses.cjs
 * The native projects also include AndroidX (Apache-2.0) and Capacitor's native
 * code (MIT): listed at the end (docs/THIRD_PARTY_LICENSES.md).
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const root = path.resolve(__dirname, '../..');
const dirs = execSync('npm ls --omit=dev --all --parseable', { cwd: root }).toString().trim().split('\n').slice(1);
const seen = new Map();
for (const d of dirs) {
  const pkg = JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8'));
  const key = `${pkg.name}@${pkg.version}`;
  if (seen.has(key)) continue;
  const file = fs.readdirSync(d).find((f) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(f));
  seen.set(key, { name: pkg.name, version: pkg.version, license: pkg.license || '', text: file ? fs.readFileSync(path.join(d, file), 'utf8').trim() : `(${pkg.license} — see ${pkg.homepage || pkg.name})` });
}
const list = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
let out = 'EMPIRES — third-party software notices\n';
out += 'Everything else in EMPIRES (code, art, voxel models, icons, music and sound synthesis, texts) is original work: see docs/ASSET_REGISTRY.md.\n';
out += 'EMPIRES uses no third-party fonts (system fonts only), images, sounds or services.\n\n';
for (const p of list) out += `${'='.repeat(72)}\n${p.name} ${p.version} — ${p.license}\n${'='.repeat(72)}\n${p.text}\n\n`;
out += `${'='.repeat(72)}\nNative apps only (Android): AndroidX libraries (androidx.appcompat, androidx.core, androidx.coordinatorlayout,\nandroidx.core:core-splashscreen, androidx.webkit, androidx.activity, androidx.fragment) — Apache License 2.0,\nhttps://www.apache.org/licenses/LICENSE-2.0 — Copyright The Android Open Source Project.\n`;
fs.writeFileSync(path.join(root, 'public/third-party-licenses.txt'), out);
console.log(`${list.length} packages: ${list.map((p) => `${p.name} (${p.license})`).join(', ')}`);
