/**
 * Brand assets for the web, Android, iOS and the stores (0.39.0), all from the
 * original icon (tools/brand/icon.svg) and the pixel title drawn below — no
 * fonts, no third-party art. Rasterised with the pre-installed Chromium.
 * Usage: node tools/brand/generate.cjs
 * Writes: public/icons/*, public/favicon.svg, android/app/src/main/res/{mipmap-*,drawable*},
 * ios/App/App/Assets.xcassets/{AppIcon,Splash}, docs/store/{icon-512.png,feature-graphic.png,app-store-icon.png}.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const icon = fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf8');
const BG = '#f6d9c4';
const inner = icon.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
/** The art without its background (for compositions). */
const bare = inner.replace(/<rect width="16" height="16" fill="#f6d9c4"\/>/, '').replace(/<rect x="0" y="12" width="16" height="4" fill="#efc3a6"\/>/, '');

/** 5×7 pixel letters for the title (original). */
const LETTERS = {
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
};
function title(text, x0, y0, px, fill, shadow) {
  let out = '';
  let x = x0;
  for (const ch of text) {
    const g = LETTERS[ch];
    g.forEach((row, y) => [...row].forEach((b, i) => {
      if (b !== '1') return;
      if (shadow) out += `<rect x="${x + i * px + px * 0.4}" y="${y0 + y * px + px * 0.4}" width="${px}" height="${px}" fill="${shadow}"/>`;
    }));
    g.forEach((row, y) => [...row].forEach((b, i) => { if (b === '1') out += `<rect x="${x + i * px}" y="${y0 + y * px}" width="${px}" height="${px}" fill="${fill}"/>`; }));
    x += 6 * px;
  }
  return out;
}
/** The icon at `size`, its 16×16 art scaled to `scale` of the canvas (centred), on the background. */
const iconSvg = (size, scale = 1, round = false, transparent = false) => {
  const s = (size * scale) / 16;
  const off = (size - size * scale) / 2;
  const clip = round ? `<clipPath id="c"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></clipPath>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${clip}<g ${round ? 'clip-path="url(#c)"' : ''}>${transparent ? '' : `<rect width="${size}" height="${size}" fill="${BG}"/>`}<g transform="translate(${off} ${off}) scale(${s})">${transparent ? inner.replace(/<rect width="16" height="16" fill="#f6d9c4"\/>/, '').replace(/<rect x="0" y="12" width="16" height="4" fill="#efc3a6"\/>/, '') : inner}</g></g></svg>`;
};
const splashSvg = (w, h) => {
  const size = Math.round(Math.min(w, h) * 0.28);
  const x = (w - size) / 2, y = (h - size) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges"><rect width="${w}" height="${h}" fill="${BG}"/><g transform="translate(${x} ${y}) scale(${size / 16})">${inner}</g></svg>`;
};
const featureSvg = () => {
  const W = 1024, H = 500;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">
    <rect width="${W}" height="${H}" fill="${BG}"/>
    <rect y="${H - 120}" width="${W}" height="120" fill="#efc3a6"/>
    <g transform="translate(60 92) scale(17.5)">${bare}</g>
    ${title('EMPIRES', 390, 160, 13, '#2e2420', '#d69e74')}
  </svg>`;
};

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const png = async (svg, file, w, h, omitBackground = false) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await page.screenshot({ path: file, omitBackground, clip: { x: 0, y: 0, width: w, height: h } });
  };
  const out = (...p) => path.join(root, ...p);
  // Web / PWA.
  fs.mkdirSync(out('public/icons'), { recursive: true });
  fs.writeFileSync(out('public/favicon.svg'), icon);
  for (const s of [32, 180, 192, 512]) await png(iconSvg(s), out(`public/icons/icon-${s}.png`), s, s);
  await png(iconSvg(512, 0.72), out('public/icons/maskable-512.png'), 512, 512); // safe zone: art within the central 80 %
  // Android: legacy and round icons, adaptive foreground (108dp canvas, art in the central 66dp).
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(dens)) {
    const res = out(`android/app/src/main/res/mipmap-${d}`);
    await png(iconSvg(48 * k), path.join(res, 'ic_launcher.png'), 48 * k, 48 * k);
    await png(iconSvg(48 * k, 1, true), path.join(res, 'ic_launcher_round.png'), 48 * k, 48 * k, true);
    await png(iconSvg(108 * k, 0.6, false, true), path.join(res, 'ic_launcher_foreground.png'), 108 * k, 108 * k, true);
    // Splash (Android ≤ 11; 12+ shows the adaptive icon on the theme colour).
    await png(splashSvg(320 * k, 480 * k), out(`android/app/src/main/res/drawable-port-${d}/splash.png`), 320 * k, 480 * k);
    await png(splashSvg(480 * k, 320 * k), out(`android/app/src/main/res/drawable-land-${d}/splash.png`), 480 * k, 320 * k);
  }
  await png(splashSvg(480, 480), out('android/app/src/main/res/drawable/splash.png'), 480, 480);
  // iOS: one 1024 icon (no transparency), the launch image (2732² at 1×/2×/3×).
  await png(iconSvg(1024), out('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'), 1024, 1024);
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) await png(splashSvg(2732, 2732), out(`ios/App/App/Assets.xcassets/Splash.imageset/${f}`), 2732, 2732);
  // Stores.
  await png(iconSvg(512), out('docs/store/icon-512.png'), 512, 512);
  await png(iconSvg(1024), out('docs/store/app-store-icon.png'), 1024, 1024);
  await png(featureSvg(), out('docs/store/feature-graphic.png'), 1024, 500);
  // Sharing preview for the web (Open Graph, 1200×630).
  await png(featureSvg().replace('width="1024" height="500" viewBox="0 0 1024 500"', 'width="1200" height="630" viewBox="0 -65 1024 630"').replace('<rect width="1024" height="500"', '<rect y="-65" width="1024" height="630"'), out('public/og-image.png'), 1200, 630);
  await browser.close();
  console.log('brand assets written');
}
main().catch((e) => { console.error(e); process.exit(1); });
