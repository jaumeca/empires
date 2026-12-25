/**
 * 0.45.0 (E5): the browser the e2e scripts drive, chosen with EMPIRES_BROWSER=chromium|webkit|firefox
 * (default chromium, exactly as before). Scripts import `chromium` from here instead of from 'playwright':
 * with the default it IS Playwright's chromium; with another engine it is that engine under the same name,
 * so the 79 scripts need no other change.
 *
 * Nothing is installed here. If the chosen engine's browser is not on this machine the script stops with
 * exit code 3 and a SKIP line saying how to get it (`npx playwright install webkit` — needs the owner's go-ahead).
 * Chromium-only launch flags (software GL) are dropped for the other engines.
 * Never read a Chromium pass as proof that Safari (WebKit) or Firefox work: run them with this switch.
 */
const fs = require('fs');
const pw = require('playwright');

const name = (process.env.EMPIRES_BROWSER || 'chromium').toLowerCase();
if (!['chromium', 'webkit', 'firefox'].includes(name)) {
  console.error(`EMPIRES_BROWSER must be chromium, webkit or firefox (got "${name}")`);
  process.exit(2);
}
const type = pw[name];

/** Whether this engine's browser is installed (Playwright knows where it would be). */
function available(engine = name) {
  try { return fs.existsSync(pw[engine].executablePath()); } catch { return false; }
}

const { wrapBrowser } = require('./player.cjs');

let wrapped = Object.create(type);
// UX (D-169…D-174): every page reaches controls the way a player does (see player.cjs).
wrapped.launch = async (opts) => wrapBrowser(await type.launch(opts));
wrapped.name = () => name;
if (name !== 'chromium') {
  wrapped = Object.create(type);
  wrapped.launch = (opts = {}) => {
    if (!available()) {
      console.log(`SKIP  ${name} is not installed on this machine (npx playwright install ${name}; not done without authorization)`);
      process.exit(3);
    }
    const { args, ...rest } = opts;
    return type.launch({ ...rest, args: (args || []).filter((a) => !/^--(use-gl|use-angle|enable-unsafe-swiftshader|enable-features|disable-gpu)/.test(a)) }).then(wrapBrowser);
  };
  wrapped.name = () => name;
}

module.exports = { chromium: wrapped, devices: pw.devices, engine: name, available };
