#!/usr/bin/env node
/**
 * Web pre-flight and upload package (0.39.0). No network, no secrets, deploys nothing.
 *
 *   node tools/release/web-preflight.cjs [distDir] [--package] [--allow-placeholders]
 *
 * Checks the built `dist/` before the owner uploads it to Hostinger:
 *  - every file the site needs is there (page, .htaccess, sw.js, manifest, 404, icons,
 *    licences, privacy pages);
 *  - the service worker lists exactly the files on disk, with this version in its cache name;
 *  - the bundle carries the version of package.json and a real commit label (not «unknown»/«dev»);
 *  - no source maps, no debug-only text, no key / token / password pattern, no file over 5 MB;
 *  - no address of another site in the code or the pages (the CSP would block it anyway);
 *  - BLOCKING: no owner placeholder left ([TITULAR…] / [OWNER…]) in what would be published.
 *
 * With --package (and every check passing) it writes `.release/empires-web-<version>-<commit>.zip`
 * (the CONTENT of dist/, ready to extract in public_html/) and its `.sha256`.
 * --allow-placeholders turns the placeholder check into a warning and names the zip
 * `…-BORRADOR.zip`: for a private look only, never for publishing.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const args = process.argv.slice(2);
const dist = path.resolve(args.find((a) => !a.startsWith('--')) || 'dist');
const wantPackage = args.includes('--package');
const allowPlaceholders = args.includes('--allow-placeholders');
const version = JSON.parse(fs.readFileSync('package.json', 'utf8')).version;

let failed = 0;
let warned = 0;
const ok = (name, pass, detail = '', warnOnly = false) => {
  const tag = pass ? 'OK  ' : warnOnly ? 'AVISO' : 'FALLO';
  if (!pass) (warnOnly ? warned++ : failed++);
  console.log(`${tag}  ${name}${detail ? '  — ' + detail : ''}`);
};

if (!fs.existsSync(dist)) { console.error(`No existe ${dist}: compila primero (npm run build o release.mjs candidate).`); process.exit(1); }
const walk = (d) => fs.readdirSync(d).flatMap((f) => { const p = path.join(d, f); return fs.statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dist).map((f) => path.relative(dist, f).split(path.sep).join('/')).sort();
const read = (f) => fs.readFileSync(path.join(dist, f), 'utf8');
const textFiles = files.filter((f) => /\.(html|js|css|webmanifest|txt|json|svg)$/.test(f) || f === '.htaccess');

// 1. Required files.
const required = ['index.html', '.htaccess', 'sw.js', 'manifest.webmanifest', '404.html', 'favicon.svg', 'og-image.png',
  'third-party-licenses.txt', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'privacidad/index.html', 'privacy/index.html'];
const missing = required.filter((f) => !files.includes(f));
ok('archivos necesarios presentes', missing.length === 0, missing.length ? `faltan: ${missing.join(', ')}` : `${required.length} de ${required.length}`);
const js = files.filter((f) => /^assets\/.*\.js$/.test(f));
const css = files.filter((f) => /^assets\/.*\.css$/.test(f));
ok('código del juego compilado', js.length > 0 && css.length > 0, `${js.length} js, ${css.length} css`);

// 2. Service worker: exact file list and versioned cache.
const sw = files.includes('sw.js') ? read('sw.js') : '';
const cache = /const CACHE = '([^']+)';/.exec(sw)?.[1] ?? '';
const listed = JSON.parse(/const FILES = (\[[^\]]*\]);/.exec(sw)?.[1] ?? '[]');
ok('el service worker usa una caché de esta versión', cache.startsWith(`empires-${version}-`), cache || 'sin nombre de caché');
const shouldList = files.filter((f) => f !== 'sw.js' && f !== '.htaccess');
const notListed = shouldList.filter((f) => !listed.includes(f));
const ghost = listed.filter((f) => f !== './' && !files.includes(f));
ok('el service worker lista exactamente los archivos publicados', notListed.length === 0 && ghost.length === 0,
  [notListed.length ? `sin listar: ${notListed.join(', ')}` : '', ghost.length ? `listados que no existen: ${ghost.join(', ')}` : ''].filter(Boolean).join('; ') || `${listed.length} entradas`);

// 3. Version label.
const bundle = js.map(read).join('\n');
// The build info is minified as {version:`x`,commit:`y`,date:`z`} (quotes may be ` or ").
// (The UI's own default {version:`0.0.0-dev`,commit:`dev`} is also in the bundle: skip it.)
const info = [...bundle.matchAll(/version:\s*[`"']([^`"']+)[`"'],\s*commit:\s*[`"']([^`"']+)[`"'],\s*date:\s*[`"']([^`"']*)[`"']/g)].find((m) => m[1] !== '0.0.0-dev');
ok(`el código lleva la versión ${version}`, info?.[1] === version, info ? `etiqueta ${info[1]}` : 'no se encontró la etiqueta');
const commit = info?.[2] ?? '';
// A «-dirty» or «unknown» label is not an error (the game is the same, DEPLOY_WEB.md), but a
// published build should come from release.mjs candidate on a clean commit.
ok('el menú mostrará un commit limpio', /^[0-9a-f]{7,40}$/.test(commit), `«${commit}» ${info?.[3] ?? ''}`.trim(), true);

// 4. Hygiene.
const maps = files.filter((f) => f.endsWith('.map'));
ok('sin mapas de código fuente', maps.length === 0, maps.join(', '));
const big = files.filter((f) => fs.statSync(path.join(dist, f)).size > 5 * 1024 * 1024);
ok('ningún archivo de más de 5 MB', big.length === 0, big.join(', '));
const secretRe = /(-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35}|sk-[A-Za-z0-9]{32,}|(?:storePassword|keyPassword|api[_-]?key|secret|token)\s*[:=]\s*["'][^"'\s]{8,}["'])/i;
const secrets = textFiles.filter((f) => secretRe.test(read(f)));
ok('sin claves, tokens ni contraseñas', secrets.length === 0, secrets.join(', '));
const forbidden = ['.env', 'keystore.properties'];
const leaked = files.filter((f) => forbidden.includes(path.basename(f)) || /\.(jks|keystore|p12|p8|mobileprovision|aab|apk)$/.test(f));
ok('sin archivos de firma ni de entorno', leaked.length === 0, leaked.join(', '));

// 5. No other site. Known harmless strings: XML namespaces, the canonical address of this site,
//    spec / licence URLs inside comments of bundled libraries and the licences text.
const allowedHosts = /^(empires\.top|www\.empires\.top|www\.w3\.org|github\.com\/mrdoob|threejs\.org|opensource\.org|www\.apache\.org|capacitorjs\.com|github\.com\/ionic-team|developer\.mozilla\.org|tc39\.es|registry\.khronos\.org|www\.khronos\.org|webgl\.org)/;
const external = [];
for (const f of textFiles.filter((f) => f !== 'third-party-licenses.txt')) {
  for (const m of read(f).matchAll(/https?:\/\/([a-z0-9.-]+(?:\/[a-z0-9_-]+)?)/gi)) if (!allowedHosts.test(m[1])) external.push(`${f}: ${m[0]}`);
}
ok('no carga nada de otros sitios', external.length === 0, external.slice(0, 6).join(' | '));
const debugText = /__EMPIRES_DEBUG_ONLY__/;
ok('sin texto exclusivo de depuración', !textFiles.some((f) => debugText.test(read(f))));

// 6. Owner placeholders (BLOCKING unless --allow-placeholders).
const holders = [];
for (const f of textFiles) for (const m of read(f).matchAll(/\[(TITULAR|OWNER)[^\]]*\]/g)) holders.push(`${f}: ${m[0]}`);
ok('sin datos del titular por rellenar', holders.length === 0,
  holders.length ? `${holders.length} pendientes (rellénalos en public/privacidad/index.html y public/privacy/index.html): ${[...new Set(holders)].slice(0, 6).join(' | ')}` : '', allowPlaceholders);

const total = files.reduce((n, f) => n + fs.statSync(path.join(dist, f)).size, 0);
console.log(`\n${files.length} archivos, ${(total / 1024 / 1024).toFixed(2)} MB · versión ${version} · commit ${commit || '?'}`);
console.log(failed ? `RESULTADO: ${failed} fallo(s) — NO publicar este paquete.` : `RESULTADO: correcto${warned ? ` con ${warned} aviso(s)` : ''}.`);

if (wantPackage) {
  if (failed) { console.error('No se genera el paquete: corrige los fallos primero.'); process.exit(1); }
  const draft = holders.length > 0;
  const name = `empires-web-${version}-${commit || 'unknown'}${draft ? '-BORRADOR' : ''}.zip`;
  const outDir = path.resolve('.release');
  fs.mkdirSync(outDir, { recursive: true });
  const zip = path.join(outDir, name);
  fs.rmSync(zip, { force: true });
  // -X: no extra file attributes (owner / times), -D: no directory entries; sorted list: stable content.
  execFileSync('zip', ['-q', '-X', '-D', zip, ...files], { cwd: dist });
  const sha = crypto.createHash('sha256').update(fs.readFileSync(zip)).digest('hex');
  fs.writeFileSync(`${zip}.sha256`, `${sha}  ${name}\n`);
  console.log(`\nPaquete: ${path.relative(process.cwd(), zip)} (${(fs.statSync(zip).size / 1024 / 1024).toFixed(2)} MB)\nSHA-256: ${sha}`);
  if (draft) console.log('BORRADOR: contiene datos del titular sin rellenar. Solo para revisarlo en privado; no lo publiques.');
}
process.exit(failed ? 1 : 0);
