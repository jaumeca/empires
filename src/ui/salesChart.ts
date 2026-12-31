/**
 * G2 (D-233): the shape of a game's sales — a small line chart drawn in SVG, coloured by how it is going.
 * Pure drawing: it reads a series of weekly money (from sim/systems/salesBoard) and returns an element.
 * No numbers on it: the owner asked to see at a glance whether a game goes up, holds or goes down.
 */
import type { SalesTrend } from '../sim/systems/salesBoard';

const NS = 'http://www.w3.org/2000/svg';
let gradId = 0;

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

/** The colours of each trend (the same as the badges: theme mint, sand, coral, grey). */
export const TREND_COLOR: Record<SalesTrend, string> = { new: '#e8a23a', up: '#2f9e7a', flat: '#c2924a', down: '#d9614a', fading: '#9a8f86' };

/**
 * A line with a soft area under it, its last week marked with a dot. A game with one known week shows a short
 * flat stub (it has just come out). `w`/`h` are the drawing's own units; it scales to its box.
 */
export function sparkSvg(series: readonly number[], trend: SalesTrend, w = 120, h = 36, label = ''): SVGSVGElement {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'none', class: `spark spark-${trend}`, role: 'img' });
  if (label) svg.setAttribute('aria-label', label);
  const xs = series.length ? [...series] : [0];
  if (xs.length === 1) xs.unshift(xs[0]!);
  const max = Math.max(1e-6, ...xs);
  const pad = 4;
  const pts = xs.map((v, i) => [pad + (i / (xs.length - 1)) * (w - pad * 2), h - pad - (v / max) * (h - pad * 2)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const color = TREND_COLOR[trend];
  const id = `sg${++gradId}`;
  const defs = el('defs', {});
  const grad = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
  grad.append(el('stop', { offset: '0%', 'stop-color': color, 'stop-opacity': 0.35 }), el('stop', { offset: '100%', 'stop-color': color, 'stop-opacity': 0.02 }));
  defs.append(grad);
  const last = pts[pts.length - 1]!;
  svg.append(defs,
    el('path', { d: `${line} L${last[0].toFixed(1)} ${h} L${pts[0]![0].toFixed(1)} ${h} Z`, fill: `url(#${id})`, stroke: 'none' }),
    el('path', { d: line, fill: 'none', stroke: color, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }),
    // The last week: a dot drawn as a round-capped stroke, so it stays round when the chart stretches to its box.
    el('path', { d: `M${last[0].toFixed(1)} ${last[1].toFixed(1)} l0.01 0`, stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }),
    el('path', { d: `M${last[0].toFixed(1)} ${last[1].toFixed(1)} l0.01 0`, stroke: color, 'stroke-width': 6, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }));
  return svg;
}

/** The arrow of each trend (a glyph, also read by screen readers through the badge's word). */
export const TREND_ARROW: Record<SalesTrend, string> = { new: '★', up: '↗', flat: '→', down: '↘', fading: '↓' };
