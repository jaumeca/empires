/**
 * 0.39.0: one version for every platform. Copies package.json's version to the
 * iOS project (MARKETING_VERSION, and CURRENT_PROJECT_VERSION = major·10000 +
 * minor·100 + patch, the same number Android uses as versionCode; Android reads
 * package.json itself in app/build.gradle). Run after changing the version and
 * before archiving: node tools/release/sync-version.cjs
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const [ma, mi, pa] = version.split('.').map((x) => parseInt(x, 10));
const build = ma * 10000 + mi * 100 + pa;
const pbx = path.join(root, 'ios/App/App.xcodeproj/project.pbxproj');
let s = fs.readFileSync(pbx, 'utf8');
s = s.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`).replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${build};`);
fs.writeFileSync(pbx, s);
console.log(`iOS: ${version} (${build}) · Android: versionName ${version}, versionCode ${build} (from package.json)`);
