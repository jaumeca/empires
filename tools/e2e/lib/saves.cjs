/**
 * 0.45.0 (E3): the quick save slots are stored compact (src/platform/saveCodec.ts). Browser
 * suites read them through this small reader, injected into every page of a context:
 *   await ctx.addInitScript(SAVE_READER);   // or page.addInitScript(SAVE_READER)
 *   page.evaluate(() => __readSave('empires.save.auto'))      // the parsed save file, or null
 *   page.evaluate(() => __readSaveText('empires.save.auto'))  // its JSON text, or null
 * Plain saves (written before 0.45) are read as they are. The decoder mirrors saveCodec.decompress.
 */
const SAVE_READER = `(() => {
  const MARK = 'EMPZ1:', BITS = 15, OFFSET = 32;
  const width = (n) => { let w = 1; while ((1 << w) < n) w++; return w; };
  function decompress(data) {
    const s = data.slice(MARK.length);
    let i = 0, acc = 0, n = 0;
    const get = (bits) => { let v = 0; for (let k = 0; k < bits; k++) { if (n === 0) { if (i >= s.length) throw new Error('ended'); acc = s.charCodeAt(i++) - OFFSET; n = BITS; } n--; v = (v << 1) | ((acc >>> n) & 1); } return v; };
    const dict = ['', '']; const out = []; let prev = null;
    for (;;) {
      const code = get(width(dict.length + (prev !== null ? 1 : 0)));
      if (code === 1) break;
      if (code === 0) { const c = String.fromCharCode(get(16)); if (prev !== null) dict.push(prev + c); dict.push(c); out.push(c); prev = null; continue; }
      let e; if (code < dict.length) e = dict[code]; else if (code === dict.length && prev !== null) e = prev + prev[0]; else throw new Error('bad code');
      if (prev !== null) dict.push(prev + e[0]); out.push(e); prev = e;
    }
    return out.join('');
  }
  window.__readSaveText = (key) => { const raw = localStorage.getItem(key); if (raw === null) return null; return raw.startsWith(MARK) ? decompress(raw) : raw; };
  window.__readSave = (key) => { try { const t = window.__readSaveText(key); return t === null ? null : JSON.parse(t); } catch { return null; } };
  window.__saveIsCompact = (key) => (localStorage.getItem(key) || '').startsWith(MARK);
})();`;

module.exports = { SAVE_READER };
