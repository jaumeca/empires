/**
 * 0.45.0 (E3): compact storage for saves in localStorage.
 *
 * Why not CompressionStream: it is asynchronous, and the quick save slots are
 * written and READ BACK synchronously (SaveManager verifies every write before
 * it replaces anything — the rule that has kept games safe since D-029). It
 * also only exists in Safari ≥ 16.4. So the quick slots use this small
 * synchronous LZW codec (no dependency), written for this game. The durable
 * IndexedDB / file copy stays plain JSON on purpose: it is the copy an older
 * version of the game can still read (downgrade safety), and it has room.
 *
 * Format: `EMPZ1:` + characters that each carry 15 bits (code points 32…32799:
 * no control characters, no surrogates — safe in localStorage and in UTF-16).
 * The bit stream is LZW with a growing code width:
 *   code 0 = a literal (next 16 bits are a UTF-16 code unit, which joins the dictionary),
 *   code 1 = end of data, codes ≥ 2 = dictionary strings.
 * JSON saves shrink to roughly a fifth to a tenth of their characters.
 * Pure (no DOM, no platform API): tested in Node.
 */
export const CODEC_MARK = 'EMPZ1:';

const BITS = 15;
const OFFSET = 32;

/** Bits needed to write any value below n (at least 1). */
function width(n: number): number {
  let w = 1;
  while ((1 << w) < n) w++;
  return w;
}

class BitWriter {
  private out: string[] = [];
  private acc = 0;
  private n = 0;
  put(value: number, bits: number): void {
    for (let i = bits - 1; i >= 0; i--) {
      this.acc = (this.acc << 1) | ((value >>> i) & 1);
      if (++this.n === BITS) { this.out.push(String.fromCharCode(this.acc + OFFSET)); this.acc = 0; this.n = 0; }
    }
  }
  done(): string {
    if (this.n > 0) this.out.push(String.fromCharCode((this.acc << (BITS - this.n)) + OFFSET));
    return this.out.join('');
  }
}

class BitReader {
  private i = 0;
  private acc = 0;
  private n = 0;
  constructor(private readonly s: string) {}
  get(bits: number): number {
    let v = 0;
    for (let k = 0; k < bits; k++) {
      if (this.n === 0) {
        if (this.i >= this.s.length) throw new Error('codec: data ended early');
        const c = this.s.charCodeAt(this.i++) - OFFSET;
        if (c < 0 || c >= 1 << BITS) throw new Error('codec: bad character');
        this.acc = c;
        this.n = BITS;
      }
      this.n--;
      v = (v << 1) | ((this.acc >>> this.n) & 1);
    }
    return v;
  }
}

/** Compresses any string (all UTF-16 code units are allowed). */
export function compress(text: string): string {
  // D-219: the dictionary is a tree of numbers (entry code × 65536 + next character → entry code)
  // instead of a map of strings: no new string per character, the same entries in the same order,
  // so the output is identical to the first version's (a test compares both).
  const single = new Int32Array(65536).fill(-1);
  const next = new Map<number, number>();
  let size = 2; // 0 = literal, 1 = end
  const out = new BitWriter();
  let w = -1; // code of the string being matched (-1 = none yet)
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    const s = single[c]!;
    if (s < 0) {
      // A character never seen: flush what we have, then write it raw. Both sides add the same entries.
      if (w >= 0) { out.put(w, width(size)); next.set(w * 65536 + c, size++); }
      out.put(0, width(size));
      out.put(c, 16);
      single[c] = size++;
      w = -1;
      continue;
    }
    if (w < 0) { w = s; continue; }
    const key = w * 65536 + c;
    const hit = next.get(key);
    if (hit !== undefined) { w = hit; continue; }
    out.put(w, width(size));
    next.set(key, size++);
    w = s;
  }
  if (w >= 0) { out.put(w, width(size)); size++; }
  out.put(1, width(size));
  return CODEC_MARK + out.done();
}

/** Restores a compressed string. Throws on anything that is not intact codec data. */
export function decompress(data: string): string {
  if (!data.startsWith(CODEC_MARK)) throw new Error('codec: not compressed');
  const r = new BitReader(data.slice(CODEC_MARK.length));
  const dict: string[] = ['', ''];
  const out: string[] = [];
  let prev: string | null = null;
  for (;;) {
    const code = r.get(width(dict.length + (prev !== null ? 1 : 0)));
    if (code === 1) break;
    if (code === 0) {
      const c = String.fromCharCode(r.get(16));
      if (prev !== null) dict.push(prev + c);
      dict.push(c);
      out.push(c);
      prev = null;
      continue;
    }
    let entry: string;
    if (code < dict.length) entry = dict[code]!;
    else if (code === dict.length && prev !== null) entry = prev + prev[0]!;
    else throw new Error('codec: bad code');
    if (prev !== null) dict.push(prev + entry[0]!);
    out.push(entry);
    prev = entry;
  }
  return out.join('');
}

export function isCompressed(data: string | null): boolean {
  return !!data && data.startsWith(CODEC_MARK);
}
