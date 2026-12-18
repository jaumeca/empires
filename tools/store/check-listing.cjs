/**
 * Checks the store texts of docs/STORE_LISTINGS.md against the stores' limits
 * (App Store Connect: subtitle 30, promotional 170, keywords 100, description 4000;
 * Google Play: short description 80, full description 4000). Usage: node tools/store/check-listing.cjs
 */
const fs = require('fs');
const md = fs.readFileSync(require('path').resolve(__dirname, '../../docs/STORE_LISTINGS.md'), 'utf8');
const field = (title, limit) => {
  const re = new RegExp(`\\*\\*${title.replace(/[()]/g, '\\$&')}[^*]*\\*\\*\\n([\\s\\S]*?)(?=\\n\\*\\*|\\n## )`, 'g');
  const out = [];
  let m;
  while ((m = re.exec(md))) out.push(m[1].trim());
  return out.map((v) => ({ title, limit, len: [...v].length, ok: [...v].length <= limit }));
};
const rows = [
  ...field('Subtítulo (App Store', 30), ...field('Subtitle (App Store', 30),
  ...field('Descripción corta (Google Play', 80), ...field('Short description (Google Play', 80),
  ...field('Texto promocional (App Store', 170), ...field('Promotional text (App Store', 170),
  ...field('Palabras clave (App Store', 100), ...field('Keywords (App Store', 100),
  ...field('Descripción completa', 4000), ...field('Full description', 4000),
];
for (const r of rows) console.log(`${r.ok ? 'OK  ' : 'LONG'} ${r.title}: ${r.len}/${r.limit}`);
process.exit(rows.length === 10 && rows.every((r) => r.ok) ? 0 : 1);
