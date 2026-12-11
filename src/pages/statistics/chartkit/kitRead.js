// src/pages/statistics/chartkit/kitRead.js
// Che cosa le guide leggono da un grafico, per scrivere numeri che seguono i
// comandi: l'ultimo valore di una riga, la cima di un istogramma, la distanza
// fra due scale, quanto una retta spiega una nuvola di punti. Ogni funzione
// prende il contesto del passo, c = { data, params, F, lang }, e guarda solo
// i dati del grafico com'e' disegnato adesso.

const finite = (v) => typeof v === 'number' && Number.isFinite(v);

// ---- le righe

/** The values of the line i. */
export const valuesOf = (c, i) => c.data.series[i].values;
/** The last number of a list that may have gaps. */
export const last = (list) => list.reduce((found, v) => (finite(v) ? v : found), null);
/** The value of the line i where the axis is worth x. */
export const valueAt = (c, i, x) => valuesOf(c, i)[c.data.x.indexOf(x)];
/** The place on the axis where x is, or the nearest one. */
export const placeAt = (c, x) => c.data.x.reduce((best, v, i) => (Math.abs(v - x) < Math.abs(c.data.x[best] - x) ? i : best), 0);
/** The first place from which a condition on the value of the line i holds, or -1. */
export const firstWhere = (c, i, holds) => valuesOf(c, i).findIndex((v) => finite(v) && holds(v));
/** How many times a path passes from one side to the other of a height. */
export const crossings = (list, y) => list.reduce((n, v, i) => n + (i > 0 && (v > y) !== (list[i - 1] > y) ? 1 : 0), 0);

// ---- gli istogrammi

/** The middle of a bar. */
export const middleOf = (bar) => (bar.from + bar.to) / 2;
/** The highest bar of a histogram. */
export const highest = (c) => c.data.bars.reduce((a, b) => (b.value > a.value ? b : a));
/** The mean of what the bars of a histogram hold. */
export const meanOf = (c) => {
  const total = c.data.bars.reduce((s, b) => s + b.count, 0);
  return total ? c.data.bars.reduce((s, b) => s + b.count * middleOf(b), 0) / total : 0;
};
/** The height at x of a curve given by its points [x, y]. */
export function heightAt(points, x) {
  const k = points.findIndex((p) => p[0] >= x);
  if (k <= 0) return points[k < 0 ? points.length - 1 : 0][1];
  const [[x0, y0], [x1, y1]] = [points[k - 1], points[k]];
  return x1 > x0 ? y0 + ((x - x0) / (x1 - x0)) * (y1 - y0) : y1;
}

// ---- i piani

const LAYERS = ['points', 'curves', 'lines', 'segments', 'polygons', 'arrows', 'markers', 'cells'];
/** The first layer of a plane with the name `part`; `kind` says of which sort. */
export const layerOf = (c, part, kind = null) => {
  for (const name of kind ? [kind] : LAYERS) {
    const found = (c.data[name] || []).find((layer) => layer.part === part);
    if (found) return found;
  }
  return null;
};
/** How many arrivals, people or connections a cloud of points stands for. */
export const sizeOf = (layer) => (layer.weights ? Array.from(layer.weights).reduce((s, w) => s + w, 0) : layer.xs.length);
/** The height at x of a line or of a curve of a plane. */
export const followed = (layer) => (layer.points ? (x) => heightAt(layer.points, x) : (x) => layer.a + layer.b * x);
/** How much of the differences between the heights of some points a line or a curve accounts for: 0 nothing, 1 everything. */
export function explainedBy(cloud, layer) {
  const at = followed(layer);
  const n = sizeOf(cloud);
  const w = (i) => (cloud.weights ? cloud.weights[i] : 1);
  const ys = Array.from(cloud.ys);
  const mean = ys.reduce((s, y, i) => s + w(i) * y, 0) / n;
  const left = ys.reduce((s, y, i) => s + w(i) * (y - at(cloud.xs[i])) ** 2, 0);
  const all = ys.reduce((s, y, i) => s + w(i) * (y - mean) ** 2, 0);
  return all > 0 ? Math.max(0, 1 - left / all) : 0;
}
/** The point of a cloud that lies furthest to the right and is still inside the chart. */
export const lastInside = (c, part = 'points') => {
  const cloud = layerOf(c, part, 'points');
  let best = null;
  for (let i = 0; i < cloud.xs.length; i++) {
    const [x, y] = [cloud.xs[i], cloud.ys[i]];
    if (x <= c.data.x1 && y <= c.data.y1 && (!best || x > best.x)) best = { x, y };
  }
  return best;
};
