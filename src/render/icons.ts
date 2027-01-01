/**
 * Original 8×8 pixel-art icons shared by in-world bubbles and the HTML UI
 * (ART_DIRECTION §5, §6). Drawn on canvas so they never depend on emoji fonts.
 */
export type IconName =
  | 'code' | 'design' | 'bug' | 'check' | 'idea' | 'star' | 'sweat' | 'test' | 'zzz' | 'alert' | 'coin' | 'heart'
  | 'pause' | 'play' | 'menu' | 'clock' | 'box' | 'rocket' | 'calendar' | 'decor' | 'rotate' | 'news' | 'team' | 'cup' | 'chat' | 'storm' | 'book' | 'briefcase' | 'key' | 'trophy' | 'home' | 'undo' | 'redo' | 'grid' | 'copy' | 'move' | 'bone' | 'ball' | 'flask' | 'bell' | 'gem' | 'flag' | 'rock';

const ICONS: Record<IconName, { px: string[]; colors: Record<string, string> }> = {
  // X4 (D-242): the minigames' boards — a gem to collect, the goal's flag, a rock in the way. Original pixel art.
  gem: { px: ['........', '..aaaa..', '.abbcca.', 'abbbccca', '.abbcca.', '..abca..', '...aa...', '........'], colors: { a: '#2f6f8f', b: '#7fd1f0', c: '#d8f4ff' } },
  flag: { px: ['.a......', '.abbbb..', '.abbbbb.', '.abbbb..', '.a......', '.a......', '.a......', 'ccc.....'], colors: { a: '#5f5a57', b: '#ff8a7a', c: '#8c5a3c' } },
  rock: { px: ['........', '...aaa..', '..abbba.', '.abbcbba', '.abbbbba', 'abbbbbba', 'aaaaaaaa', '........'], colors: { a: '#5f5a57', b: '#a39c96', c: '#d6d0ca' } },
  // 0.45.0 (D2): research is a flask (no longer the light bulb of ideas); notices are a bell. Original pixel art.
  flask: { px: ['..aaaa..', '..abba..', '..abba..', '.abbbba.', 'abbbbbba', 'acccccca', 'accdccca', '.aaaaaa.'], colors: { a: '#3b3a40', b: '#e4f3ff', c: '#7fd1b9', d: '#fffdf8' } },
  bell: { px: ['...aa...', '..abba..', '.abbbba.', '.abbbba.', '.abbbba.', 'abbbbbba', 'aaaaaaaa', '...cc...'], colors: { a: '#b8862a', b: '#f2c14e', c: '#8c5a3c' } },
  // 0.44.0 (D-155): a treat (bone) and a toy ball.
  bone: { px: ['........', 'aa....aa', 'abaaaaba', 'abbbbbba', 'abaaaaba', 'aa....aa', '........', '........'], colors: { a: '#8c5a3c', b: '#fff7e8' } },
  ball: { px: ['..aaaa..', '.abcbbba.', 'abbcbbba', 'abbbcbba', 'abbbcbba', 'abbcbbba', '.abcbba.', '..aaaa..'].map((r) => r.slice(0, 8)), colors: { a: '#6f8a2a', b: '#d9ef5a', c: '#fffdf8' } },
  decor: { px: ['........', '.aaaaaa.', '.abbbba.', '.aaaaaa.', '....c...', '....c...', '...ddd..', '...ddd..'], colors: { a: '#3b3a40', b: '#ff8a7a', c: '#8c5a3c', d: '#3b3a40' } },
  rotate: { px: ['..aaaa..', '.a....a.', 'a......a', 'a.....aaa', 'a......a.', '.a......', '..aaa...', '........'].map((r) => r.slice(0, 8)), colors: { a: '#3b3a40' } },
  cup: { px: ['..a.a...', '...a.a..', '.bbbbb..', '.bcccbdd', '.bcccb.d', '.bcccbdd', '.bbbbb..', '........'], colors: { a: '#c9e4ff', b: '#ff8a7a', c: '#8c5a3c', d: '#ff8a7a' } },
  storm: { px: ['..aaaa..', '.abbbba.', 'abbbbbba', '.aaaaaa.', '...cc...', '..cc....', '...cc...', '....c...'], colors: { a: '#5f5a57', b: '#8c8580', c: '#f2c14e' } },
  // 0.38.0: games made to order (a briefcase), rights (a key), the museum (a trophy). Original pixel art.
  briefcase: { px: ['........', '...aa...', '..a..a..', 'aaaaaaaa', 'abbbbbba', 'abbccbba', 'abbbbbba', 'aaaaaaaa'], colors: { a: '#8c5a3c', b: '#c98a4b', c: '#f2c14e' } },
  // Prerelease 1 (D-132): moving to a new building (a little house). Original pixel art.
  home: { px: ['...aa...', '..abba..', '.abbbba.', 'abbbbbba', '.cccccc.', '.cddcec.', '.cddcec.', '.cccccc.'], colors: { a: '#c0563f', b: '#ff8a7a', c: '#fff7e8', d: '#8c5a3c', e: '#8fc9ff' } },
  // Prerelease 1 (D-133): the office editor (undo, redo, grid, duplicate, move). Original pixel art.
  undo: { px: ['..a.....', '.aa.....', 'aaaaaa..', '.aa...a.', '..a....a', '.......a', '......a.', '..aaaa..'], colors: { a: '#3b3a40' } },
  redo: { px: ['.....a..', '.....aa.', '..aaaaaa', '.a...aa.', 'a....a..', 'a.......', '.a......', '..aaaa..'], colors: { a: '#3b3a40' } },
  grid: { px: ['aaaaaaaa', 'a..a..a.', 'a..a..a.', 'aaaaaaaa', 'a..a..a.', 'a..a..a.', 'aaaaaaaa', 'a..a..a.'], colors: { a: '#6e4530' } },
  copy: { px: ['aaaaa...', 'abbba...', 'abaaaaa.', 'abacccca', 'aaacccca', '..acccca', '..aaaaaa', '........'], colors: { a: '#3b3a40', b: '#fff7e8', c: '#7fd1b9' } },
  move: { px: ['...a....', '..aaa...', '...a....', 'aa.a.aa.', 'aaaaaaaa', 'aa.a.aa.', '...a....', '..aaa...'].map((r) => r.slice(0, 8)), colors: { a: '#3b3a40' } },
  key: { px: ['........', '.aaa....', 'a...a...', 'a...aaaa', 'a...a.a.', '.aaa..a.', '........', '........'], colors: { a: '#d4a33a' } },
  trophy: { px: ['aaaaaaaa', 'abbbbbba', '.abbbba.', '..abba..', '...aa...', '...aa...', '..aaaa..', '.aaaaaa.'], colors: { a: '#d4a33a', b: '#f2c14e' } },
  book: { px: ['........', 'aaa..aaa', 'abba.bba', 'abbaabba', 'abbaabba', 'abbaabba', 'aaaaaaaa', '...cc...'], colors: { a: '#3d9c84', b: '#fff7e8', c: '#8c5a3c' } },
  chat: { px: ['.aaaaaa.', 'abbbbbba', 'abcbcbba', 'abbbbbba', '.aaaaaa.', '..a.....', '.a......', '........'], colors: { a: '#3b3a40', b: '#fff7e8', c: '#3b3a40' } },
  team: { px: ['..a..b..', '.aaabbb.', '..a..b..', '.cccddd.', 'cccccddd', 'cccccddd', '.c.c.d.d', '.c.c.d.d'], colors: { a: '#e8b48e', b: '#c98a62', c: '#7fd1b9', d: '#ff8a7a' } },
  news: { px: ['aaaaaaa.', 'abbbbba.', 'acccccab', 'abbbbbab', 'acccccab', 'abbbbbab', 'acccccab', 'aaaaaaab'], colors: { a: '#3b3a40', b: '#fff7e8', c: '#8c8580' } },
  code: { px: ['....b...', '..a.bc..', '.a..b.c.', 'a..b...c', '.a.b..c.', '..ab.c..', '...b....', '........'], colors: { a: '#3d9c84', b: '#2e2420', c: '#3d9c84' } },
  design: { px: ['......aa', '.....aaa', '....aaa.', '...aaa..', '..bba...', '.bbb....', '.bb.....', 'c.......'], colors: { a: '#b9a6e8', b: '#ff8a7a', c: '#8c5a3c' } },
  bug: { px: ['.a....a.', '..a..a..', '..bbbb..', 'abbccbba', '.bccccb.', 'abbccbba', '.bbbbbb.', 'a.b..b.a'], colors: { a: '#2e2420', b: '#e2675a', c: '#ff8a7a' } },
  check: { px: ['........', '.......a', '......aa', '.....aa.', 'a...aa..', 'aa.aa...', '.aaa....', '..a.....'], colors: { a: '#4fae95' } },
  idea: { px: ['..aaaa..', '.abbbba.', 'abbbbbba', 'abbbbbba', '.abbbba.', '..abba..', '..cccc..', '...cc...'], colors: { a: '#d4a33a', b: '#ffe08a', c: '#8c8580' } },
  star: { px: ['...aa...', '...aa...', 'aaabbaaa', '.abbbba.', '..abba..', '.abaaba.', '.aa..aa.', '........'], colors: { a: '#f2c14e', b: '#ffe08a' } },
  sweat: { px: ['....a...', '...aa...', '..abaa..', '.abbbaa.', '.abbbba.', '.aabbaa.', '..aaaa..', '........'], colors: { a: '#6ea5df', b: '#c9e4ff' } },
  test: { px: ['.aaaa...', 'abbbba..', 'abbbba..', 'abbbba..', '.aaaac..', '.....cc.', '......cc', '.......c'], colors: { a: '#5f5a57', b: '#c9e4ff', c: '#8c5a3c' } },
  zzz: { px: ['....aaaa', '.....a..', '....aaaa', 'aaa.....', '..a.....', '.a......', 'aaa.....', '........'], colors: { a: '#8a6ae6' } },
  alert: { px: ['...aa...', '...aa...', '...aa...', '...aa...', '...aa...', '........', '...aa...', '...aa...'], colors: { a: '#e2675a' } },
  coin: { px: ['..aaaa..', '.abbbba.', 'abbabbba', 'abbabbba', 'abbabbba', 'abbabbba', '.abbbba.', '..aaaa..'], colors: { a: '#d4a33a', b: '#f2c14e' } },
  heart: { px: ['........', '.aa..aa.', 'abbaabba', 'abbbbbba', '.abbbba.', '..abba..', '...aa...', '........'], colors: { a: '#c9547d', b: '#ff8fb4' } },
  pause: { px: ['........', '.aa..aa.', '.aa..aa.', '.aa..aa.', '.aa..aa.', '.aa..aa.', '.aa..aa.', '........'], colors: { a: '#3b3a40' } },
  play: { px: ['........', '.a......', '.aaa....', '.aaaaa..', '.aaaaa..', '.aaa....', '.a......', '........'], colors: { a: '#3b3a40' } },
  menu: { px: ['........', '.aaaaaa.', '........', '.aaaaaa.', '........', '.aaaaaa.', '........', '........'], colors: { a: '#3b3a40' } },
  clock: { px: ['..aaaa..', '.abbbba.', 'abbabbba', 'abbabbba', 'abbaaaba', 'abbbbbba', '.abbbba.', '..aaaa..'], colors: { a: '#3b3a40', b: '#fff7e8' } },
  box: { px: ['........', '.aaaaaa.', '.abbbba.', '.abccba.', '.abccba.', '.abbbba.', '.aaaaaa.', '........'], colors: { a: '#8c5a3c', b: '#ff8a7a', c: '#fff7e8' } },
  rocket: { px: ['...aa...', '..abba..', '..abba..', '..aaaa..', '.aaaaaa.', '.a.cc.a.', '...cc...', '...c....'], colors: { a: '#ff8a7a', b: '#c9e4ff', c: '#f2c14e' } },
  calendar: { px: ['.a....a.', 'bbbbbbbb', 'cccccccc', 'cacacaca', 'cccccccc', 'cacacacc', 'cccccccc', '........'], colors: { a: '#3b3a40', b: '#ff8a7a', c: '#fff7e8' } },
};

export function drawIcon(ctx: CanvasRenderingContext2D, name: IconName, x: number, y: number, size: number): void {
  const icon = ICONS[name];
  const s = size / 8;
  icon.px.forEach((row, r) =>
    [...row].forEach((ch, col) => {
      const color = icon.colors[ch];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x + col * s), Math.round(y + r * s), Math.ceil(s), Math.ceil(s));
    }),
  );
}

const urlCache = new Map<string, string>();

/** Data URL for use in <img> tags (UI). Browser only. */
export function iconUrl(name: IconName, size = 32): string {
  const key = `${name}:${size}`;
  const hit = urlCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  // CPU-backed canvas: with a GPU-backed one, toDataURL waits for the GPU to finish everything it has
  // queued (the whole office). Measured 4 s per new icon size under software GL — it froze the UI
  // right at each launch and made the tutorial e2e flaky (0.17.0, block 0.2).
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  drawIcon(ctx, name, 0, 0, size);
  const url = c.toDataURL();
  urlCache.set(key, url);
  return url;
}
