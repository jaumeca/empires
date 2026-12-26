/**
 * UX (D-170): notices float one at a time; the others wait their turn (or go to the tray). A script that
 * wants to see a note waits for it to come up, like a player watching the screen.
 * Returns the note's text once it floats, or '' after `timeout` ms. `tray` tells whether it reached the
 * notice tray (every notice does), for the failure message.
 */
async function waitNote(page, needle, timeout = 20000) {
  const re = needle instanceof RegExp ? needle.source : String(needle).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const flags = needle instanceof RegExp ? needle.flags : '';
  const got = await page.waitForFunction(([re, flags]) => {
    const r = new RegExp(re, flags);
    // B1 (D-203): a refusal right after a tap is shown under the button (.btn-why) instead of floating.
    const t = [...document.querySelectorAll('.toast, .btn-why')].map((x) => x.textContent).find((x) => r.test(x));
    return t || false;
  }, [re, flags], { timeout, polling: 100 }).then((h) => h.jsonValue(), () => '');
  const info = await page.evaluate(([re, flags]) => {
    const r = new RegExp(re, flags); const list = window.__empires?.ui.tray?.list() ?? [];
    const n = list.find((x) => r.test(x.text));
    // A burst: at least three other notes that would float (not secondary) arrived the same day.
    const burst = !!n && list.filter((x) => x !== n && x.day === n.day && x.level !== 'secondary').length >= 3;
    return { tray: !!n, level: n?.level ?? '', text: n?.text ?? '', burst };
  }, [re, flags]).catch(() => ({ tray: false, level: '', text: '', burst: false }));
  return { text: got || '', tray: info.tray, level: info.level, trayText: info.text, burst: info.burst };
}

/**
 * The note reached the player as a note: it floated, or — in a burst where three others were already
 * waiting (D-170: one at a time, at most three in line) — it went straight to the tray as a notice that
 * matters (not secondary). Never a window.
 */
function shownAsNote(note) {
  return !!note.text || (note.tray && note.level !== 'secondary' && note.burst);
}
module.exports = { waitNote, shownAsNote };
