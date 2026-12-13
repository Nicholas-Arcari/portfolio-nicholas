// src/pages/statistics/shared/axes.js
// Gli assi e i colori dei disegni su canvas: le tacche a valori tondi, i
// numeri scritti corti, l'etichetta sotto una tacca che resta dentro la tela
// e il colore di uno strato. Li usano il piano (plane.js) e le librerie degli
// homework che disegnano con lui.
import { chartNumber } from './canvas.js';

/** A short number for an axis: 0, 0.05, 1.5, 200, 10000, and in powers of ten when it is long: 1e-4, 2.5e6. */
export function axisLabel(v, decimal = '.') {
  if (v === 0) return '0';
  const a = Math.abs(v);
  let s;
  if (a >= 1e6 || a < 0.001) s = Number(v.toPrecision(3)).toExponential().replace('e+', 'e');
  else if (a >= 1) s = Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
  else s = String(Number(v.toPrecision(2)));
  return chartNumber(s, decimal);
}

/** About `count` round values covering [lo, hi], for the ticks of an axis. */
export function niceTicks(lo, hi, count = 5) {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / Math.max(1, count - 1);
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = [1, 2, 2.5, 5, 10].map((f) => f * power).find((u) => u >= raw) || 10 * power;
  const ticks = [];
  for (let v = Math.ceil(lo / unit) * unit; v <= hi + unit * 1e-9; v += unit) ticks.push(Math.abs(v) < unit * 1e-9 ? 0 : Number(v.toPrecision(12)));
  return ticks;
}

/** A label under the x axis, centred on its tick but kept inside the canvas: the last tick of a chart often lies on its right edge. */
export function xTickLabel(ctx, label, x, y, width) {
  const half = ctx.measureText(label).width / 2;
  ctx.fillText(label, Math.min(Math.max(x, half + 1), width - half - 1), y);
}

/** A colour of a layer: an index of palette.series, or the name of a colour of the palette. */
export const colorOf = (pal, c) => (typeof c === 'number' ? pal.series[c % pal.series.length] : pal[c] || c);
