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
/** The first place from which on a condition on the value of the line i always holds, or -1. */
export function alwaysFrom(c, i, holds) {
  const values = valuesOf(c, i);
  let from = values.length;
  while (from > 0 && finite(values[from - 1]) && holds(values[from - 1])) from--;
  return from < values.length ? from : -1;
}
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
/** Between which values lies the given share of what a histogram holds, with as much left out on one side as on the other: [from, to], at the edges of its bars. */
export function middleShare(c, share = 0.95) {
  const { bars } = c.data;
  const out = (bars.reduce((s, b) => s + b.count, 0) * (1 - share)) / 2;
  const edge = (list) => {
    let seen = 0;
    return list.find((b) => (seen += b.count) > out) || list[list.length - 1];
  };
  return [edge(bars).from, edge([...bars].reverse()).to];
}
/** The height at x of a curve given by its points [x, y]. */
export function heightAt(points, x) {
  const k = points.findIndex((p) => p[0] >= x);
  if (k <= 0) return points[k < 0 ? points.length - 1 : 0][1];
  const [[x0, y0], [x1, y1]] = [points[k - 1], points[k]];
  return x1 > x0 ? y0 + ((x - x0) / (x1 - x0)) * (y1 - y0) : y1;
}

// ---- i percorsi di un'animazione (shared/pathsAnimation.js)

/** The piece of the axes where the paths are after k steps, for a step that comes closer: their mean, with some room above and below. Up close the band and the bars at the side have a shape. */
export function aroundPaths(c, k) {
  const { mean, sd } = c.data.theory(Math.max(2, Math.round(k)));
  return { x: null, y: [mean - 3.2 * sd, mean + 3.2 * sd] };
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
/** The height at x of a line or of a curve of a plane. */
export const followed = (layer) => (layer.points ? (x) => heightAt(layer.points, x) : (x) => layer.a + layer.b * x);

// ---- le nuvole di punti: un punto puo' valerne tanti uguali (weights)

const weightOf = (cloud, i) => (cloud.weights ? cloud.weights[i] : 1);
/** How many arrivals, people or connections a cloud of points stands for. */
export const sizeOf = (cloud) => (cloud.weights ? Array.from(cloud.weights).reduce((s, w) => s + w, 0) : cloud.xs.length);
/** A sum over a cloud, every point counted as many times as it stands for. */
const total = (cloud, value) => Array.from(cloud.xs).reduce((s, x, i) => s + weightOf(cloud, i) * value(x, cloud.ys[i]), 0);
/** The centre of a cloud: the mean of each of the two measures. */
export const centreOf = (cloud) => ({ x: total(cloud, (x) => x) / sizeOf(cloud), y: total(cloud, (x, y) => y) / sizeOf(cloud) });
/** How much the two measures of a cloud go together along a line: r, from -1 to 1; NaN when one of them never changes. */
export function linkOf(cloud) {
  const { x: mx, y: my } = centreOf(cloud);
  const [xx, yy, xy] = [(x) => (x - mx) ** 2, (x, y) => (y - my) ** 2, (x, y) => (x - mx) * (y - my)].map((value) => total(cloud, value));
  return xx > 0 && yy > 0 ? Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy))) : NaN;
}
/** How much of the differences between the heights of a cloud a line or a curve accounts for: 0 nothing, 1 everything. */
export function explainedBy(cloud, layer) {
  const at = followed(layer);
  const { y: mean } = centreOf(cloud);
  const all = total(cloud, (x, y) => (y - mean) ** 2);
  return all > 0 ? Math.max(0, 1 - total(cloud, (x, y) => (y - at(x)) ** 2) / all) : 0;
}
/** The size of a typical height of a cloud, above or below zero. */
export const typicalHeight = (cloud) => Math.sqrt(total(cloud, (x, y) => y * y) / sizeOf(cloud));
/** The place in the cloud of the point for which value(x, y, weight) is largest. */
export const topOf = (cloud, value) => Array.from(cloud.xs, (x, i) => value(x, cloud.ys[i], weightOf(cloud, i))).reduce((best, v, i, list) => (v > list[best] ? i : best), 0);
/** Where the point i of a cloud is. */
export const pointOf = (cloud, i) => ({ x: cloud.xs[i], y: cloud.ys[i] });
/** The same cloud without the point i. */
export function without(cloud, i) {
  const others = (list) => list && Array.from(list).filter((v, k) => k !== i);
  return { xs: others(cloud.xs), ys: others(cloud.ys), weights: others(cloud.weights) };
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
