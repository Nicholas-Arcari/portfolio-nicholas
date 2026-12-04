// src/pages/statistics/hw9/view.js
// La logica di presentazione dell'Homework #9, comune alla pagina del sito e
// al programma scaricabile: le sezioni e il loro indice, le scelte delle
// sezioni, i dati dei grafici, le legende a pulsanti, le etichette sotto il
// puntatore, i legami fra grafici e tabelle, le tabelle calcolate e le righe
// del riepilogo dei test. I calcoli sono in homework9.js, le parole in
// texts.js.
import * as hw from './homework9.js';

/** The sections of the page, in order, with the level of their title: the index of the page and of the program is built from here. */
export const SECTIONS = [
  { id: 'hw9-assignment', key: 'assignment', level: 0 },
  { id: 'hw9-poisson', key: 'poisson', level: 0 },
  { id: 'hw9-definition', key: 'definition', level: 1 },
  { id: 'hw9-simulation', key: 'simulation', level: 1 },
  { id: 'hw9-try-live', key: 'tryLive', level: 2 },
  { id: 'hw9-interarrival', key: 'interarrival', level: 1 },
  { id: 'hw9-arrival', key: 'arrival', level: 1 },
  { id: 'hw9-counts', key: 'counts', level: 1 },
  { id: 'hw9-try-build', key: 'tryBuild', level: 2 },
  { id: 'hw9-superposition', key: 'superposition', level: 1 },
  { id: 'hw9-lab', key: 'lab', level: 1 },
  { id: 'hw9-parabola', key: 'parabola', level: 0 },
  { id: 'hw9-dataset', key: 'dataset', level: 1 },
  { id: 'hw9-try-parabola', key: 'tryParabola', level: 2 },
  { id: 'hw9-problem', key: 'problem', level: 1 },
  { id: 'hw9-two', key: 'two', level: 1 },
  { id: 'hw9-determination', key: 'determination', level: 1 },
  { id: 'hw9-equality', key: 'equality', level: 1 },
  { id: 'hw9-try-equality', key: 'tryEquality', level: 2 },
  { id: 'hw9-inference', key: 'inference', level: 1 },
  { id: 'hw9-numerics', key: 'numerics', level: 1 },
  { id: 'hw9-checks', key: 'checks', level: 0 },
  { id: 'hw9-tests', key: 'tests', level: 0 },
  { id: 'hw9-history', key: 'history', level: 0 },
  { id: 'hw9-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index: the sections with their titles in the current language. */
export const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

// ---------------------------------------------------------------------------
// Le scelte delle sezioni, come si aprono
// ---------------------------------------------------------------------------

/** The process of sections 1.2 to 1.5 as the page opens: indices of RATES, HORIZONS, REPETITIONS, the path drawn (draw) and the method of the path. */
export const PROCESS_START = Object.freeze({
  lambda: hw.RATES.indexOf(hw.PROCESS_DEFAULT.lambda),
  T: hw.HORIZONS.indexOf(hw.PROCESS_DEFAULT.T),
  R: hw.REPETITIONS.indexOf(hw.PROCESS_DEFAULT.R),
  draw: 0,
  method: 'gaps',
});

/** The process as numbers, from the indices of the page. */
export const processOf = (choice) => ({ lambda: hw.RATES[choice.lambda], T: hw.HORIZONS[choice.T], R: hw.REPETITIONS[choice.R], draw: choice.draw, method: choice.method });

/** The order k of 1.4 as the page opens. */
export const ORDER_START = hw.ORDERS.indexOf(hw.ORDER_DEFAULT);

/** The streams of 1.6 as the page opens: indices of SUPER_RATES and THIN_PS. */
export const SUPER_START = Object.freeze({ benign: hw.SUPER_RATES.indexOf(hw.SUPER_DEFAULT.benign), attack: hw.SUPER_RATES.indexOf(hw.SUPER_DEFAULT.attack), p: hw.THIN_PS.indexOf(hw.SUPER_DEFAULT.p), draw: 0 });
export const superOf = (choice) => ({ benign: hw.SUPER_RATES[choice.benign], attack: hw.SUPER_RATES[choice.attack], p: hw.THIN_PS[choice.p], T: hw.SUPER_DEFAULT.T, R: hw.SUPER_DEFAULT.R, draw: choice.draw });

/** The grid of "Try it: building the process" as it opens: an index of GRID_PS. */
export const GRID_START = hw.GRID_PS.indexOf(hw.GRID_START);

/** The stream of the laboratory shown in 1.7 as the page opens: the twenty benign hosts merged. */
export const LAB_START = 'benign';

/** "Try it: the live process": the speeds of the clock, the length of the windows whose counts are shown, the rate as it opens, and the arrivals after which it stops by itself. */
export const LIVE_SPEEDS = Object.freeze([1, 2, 5, 10]);
export const LIVE_WINDOW = 1;
export const LIVE_START = Object.freeze({ lambda: hw.RATES.indexOf(2), speed: 0, draw: 0 });
export const LIVE_MAX_ARRIVALS = 5000;

/** The dataset of Exercise 2 as the page opens: the bytes of NSL-KDD in logarithms, as in the regression exercise of Homework #8; the other sources keep their settings. */
export const DATA_DEFAULT = Object.freeze({
  source: 'nslkdd',
  n: hw.SIM_SIZES.indexOf(hw.SIM_DEFAULT.n),
  c: hw.CURVATURES.indexOf(hw.SIM_DEFAULT.c),
  sigma: hw.NOISES.indexOf(hw.SIM_DEFAULT.sigma),
  shift: hw.SHIFTS.indexOf(hw.SIM_DEFAULT.shift),
  draw: 0,
  x: hw.DEFAULT_NSL.x,
  y: hw.DEFAULT_NSL.y,
  cls: hw.DEFAULT_NSL.cls,
  transform: hw.DEFAULT_NSL.transform,
  set: 1,
});

/** The description of the dataset for hw.datasetPoints, from the choice of the page and the reader's points. */
export function datasetChoice(choice, yours) {
  switch (choice.source) {
    case 'simulated':
      return { source: 'simulated', n: hw.SIM_SIZES[choice.n], c: hw.CURVATURES[choice.c], sigma: hw.NOISES[choice.sigma], shift: hw.SHIFTS[choice.shift], seed: hw.DEFAULT_SEED, draw: choice.draw };
    case 'yours':
      return { source: 'yours', xs: yours.xs, ys: yours.ys };
    case 'nslkdd':
      return { source: 'nslkdd', x: choice.x, y: choice.y, cls: choice.cls, transform: choice.transform };
    case 'anscombe':
      return { source: 'anscombe', set: choice.set };
    default:
      return { source: 'galton' };
  }
}

/** A key that changes when the points change: the charts and the slow computations are rebuilt only then. */
export function datasetKey(choice, yours) {
  const c = datasetChoice(choice, yours);
  if (c.source === 'yours') return `yours|${Array.from(c.xs).join(',')}|${Array.from(c.ys).join(',')}`;
  return JSON.stringify(c);
}

/** The names of the two variables, as the axes and the texts show them. */
export function datasetNames(choice, text, yoursNames = null) {
  if (choice.source === 'nslkdd') {
    const wrap = (v) => (choice.transform === 'log' ? `log10(1 + ${v})` : v);
    return { x: wrap(choice.x), y: wrap(choice.y) };
  }
  if (choice.source === 'galton') return { x: text.names.parent, y: text.names.child };
  if (choice.source === 'anscombe') return { x: 'x', y: 'y' };
  if (choice.source === 'yours' && yoursNames) return yoursNames;
  return { x: 'X', y: 'Y' };
}

/** What the dataset is, in a few words of the current language. */
export function datasetLabel(choice, text) {
  const N = text.names;
  if (choice.source === 'simulated') return N.simulatedLabel(hw.SIM_SIZES[choice.n], hw.CURVATURES[choice.c], hw.NOISES[choice.sigma], hw.SHIFTS[choice.shift]);
  if (choice.source === 'yours') return N.yoursLabel;
  if (choice.source === 'anscombe') return N.anscombeLabel(['I', 'II', 'III', 'IV'][choice.set]);
  if (choice.source === 'galton') return N.galtonLabel;
  return N.nslLabel(choice.cls === 'all' ? N.allClasses : N.classes[choice.cls], choice.transform === 'log');
}

/** "Try it: when R^2 = r^2" as it opens: indices of CURVATURES, NOISES, SHIFTS, SIM_SIZES, and whether the p2 part of y is taken away. */
export const EQUALITY_START = Object.freeze({ c: hw.CURVATURES.indexOf(1), sigma: hw.NOISES.indexOf(0.5), shift: hw.SHIFTS.indexOf(0), n: hw.SIM_SIZES.indexOf(100), flat: false });

/** The sample of "Try it: when R^2 = r^2": the simulated parabola, and with `flat` the same y without its part along p2, so that R^2 = r^2 exactly. */
export function equalitySample(choice) {
  const n = hw.SIM_SIZES[choice.n];
  const s = hw.quadraticSample(n, hw.CURVATURES[choice.c], hw.NOISES[choice.sigma], hw.SHIFTS[choice.shift], hw.DEFAULT_SEED, 0);
  if (!choice.flat) return s;
  const o = hw.orthogonalPolynomials(s.xs, s.ys, 2);
  const ys = Float64Array.from(s.ys, (y, i) => y - o.alpha[2] * o.value(2, s.xs[i]));
  return { xs: s.xs, ys };
}

/** R^2 and r^2 of the sample of "Try it: when R^2 = r^2" for every curvature, the other settings as chosen. */
export function equalityCurve(choice) {
  const r2 = [];
  const R2 = [];
  for (let k = 0; k < hw.CURVATURES.length; k++) {
    const s = equalitySample({ ...choice, c: k, flat: false });
    const q = hw.quadraticModel(s.xs, s.ys);
    r2.push(q.r2);
    R2.push(q.R2);
  }
  return { r2, R2 };
}

// ---------------------------------------------------------------------------
// Aiuti per i dati dei grafici
// ---------------------------------------------------------------------------

/** A quantile of a sorted list, by linear interpolation. */
export function quantileOf(sorted, q) {
  const n = sorted.length;
  if (!n) return NaN;
  const h = (n - 1) * q;
  const i = Math.floor(h);
  return i + 1 < n ? sorted[i] + (h - i) * (sorted[i + 1] - sorted[i]) : sorted[n - 1];
}

/**
 * A histogram of a list on [x0, x1]: `bins` bars of equal width, as
 * densities (count/(n width), the same scale as a density curve) or as
 * shares; the values beyond x1 are counted in the total but not drawn.
 */
export function histogram(values, { x0 = 0, x1, bins = 30, density = true } = {}) {
  const n = values.length;
  const width = (x1 - x0) / bins;
  const counts = new Array(bins).fill(0);
  for (let i = 0; i < n; i++) {
    const k = Math.floor((values[i] - x0) / width);
    if (k >= 0 && k < bins) counts[k] += 1;
    else if (values[i] === x1) counts[bins - 1] += 1;
  }
  return {
    total: n,
    bars: counts.map((count, k) => ({ from: x0 + k * width, to: x0 + (k + 1) * width, count, value: n ? (density ? count / (n * width) : count / n) : 0 })),
  };
}

/** The bins of a histogram: about the square root of the values, between 12 and 40. */
export const binsFor = (n) => Math.max(12, Math.min(40, Math.round(Math.sqrt(n))));

/** Points [x, f(x)] of a density on [x0, x1]. */
const densityPoints = (f, x0, x1, steps = 200) => hw.curvePoints(f, x0, x1, steps);

/** The step function N(t) of a path up to time `end`: [[0, 0], [t1, 0], [t1, 1], ...]. */
function countSteps(times, end, upto = times.length) {
  const out = [[0, 0]];
  for (let i = 0; i < upto; i++) {
    out.push([times[i], i]);
    out.push([times[i], i + 1]);
  }
  out.push([end, upto]);
  return out;
}

// ---------------------------------------------------------------------------
// I dati dei grafici dell'Esercizio 1
// ---------------------------------------------------------------------------

/**
 * A path of the process: the steps of N(t) (part 'path'), a dot on every
 * arrival (part 'arrivals'), the line lambda t of the mean (part 'mean')
 * and the arrivals as ticks on the time axis (part 'rug'). With `upto`
 * only the first arrivals (the animation of the player).
 */
export function pathData(arrivals, lambda, T, { upto = arrivals.length, decimal = '.', names = { x: 't', y: 'N(t)' } } = {}) {
  const top = Math.max(arrivals.length, lambda * T) * 1.06 + 1;
  const shown = arrivals.subarray(0, upto);
  const rug = new Float64Array(4 * upto);
  const tick = top * 0.03;
  for (let i = 0; i < upto; i++) rug.set([shown[i], 0, shown[i], tick], 4 * i);
  const end = upto < arrivals.length ? shown[upto - 1] ?? 0 : T;
  return {
    x0: 0,
    x1: T,
    y0: 0,
    y1: top,
    xTicks: hw.niceTicks(0, T, 6),
    yTicks: hw.niceTicks(0, top, 5),
    xName: names.x,
    yName: names.y,
    decimal,
    segments: [{ list: rug, part: 'rug', color: 6, alpha: 0.8 }],
    points: [{ xs: shown, ys: Float64Array.from({ length: upto }, (_, i) => i + 1), part: 'arrivals', size: arrivals.length > 400 ? 1.6 : 2.6 }],
    lines: [{ a: 0, b: lambda, along: 'x', color: 6, dashed: true, width: 1.4, part: 'mean' }],
    curves: [{ points: countSteps(arrivals, end, upto), color: 0, width: 1.8, part: 'path' }],
  };
}

/** The frames of the animation of a path: one arrival at a time, at most 240 frames. */
export function pathAnimation(arrivals, lambda, T, options = {}) {
  const n = arrivals.length;
  const frames = Math.min(n, 240) + 1;
  const per = Math.max(1, Math.ceil(n / (frames - 1)));
  return { frames, ms: 70, at: (t) => pathData(arrivals, lambda, T, { ...options, upto: Math.min(n, t * per) }) };
}

/** The histogram of the gaps of a path against the density of Exp(lambda): bars (part 'bars') and curve (part 'curve'). */
export function gapHistogramData(gaps, lambda, decimal = '.') {
  const sorted = Float64Array.from(gaps).sort();
  const x1 = Math.max(5 / lambda, quantileOf(sorted, 0.995)) * 1.02;
  const hist = histogram(gaps, { x0: 0, x1, bins: binsFor(gaps.length) });
  return { x0: 0, x1, bars: hist.bars, total: hist.total, curve: densityPoints((x) => hw.expPdf(x, lambda), 0, x1), xTicks: hw.niceTicks(0, x1, 6), decimal };
}

/**
 * An empirical distribution function against a continuous one: the steps
 * of F_n (part 'ecdf'), the curve of F (part 'cdf'), the vertical segment
 * where they are farthest apart, the KS distance D (part 'ks'), and the
 * steps as points that are not drawn but answer the pointer.
 */
export function ecdfData(values, cdf, { x0 = null, x1 = null, decimal = '.', names = { x: 'x', y: 'F' } } = {}) {
  const sorted = Float64Array.from(values).sort();
  const n = sorted.length;
  const lo = x0 ?? Math.min(0, sorted[0]);
  const hi = x1 ?? sorted[n - 1] * 1.02;
  const ks = hw.ksStatistic(sorted, cdf);
  const i = sorted.indexOf(ks.at);
  const Fn = ks.above ? (i + 1) / n : i / n;
  return {
    sorted,
    ks,
    data: {
      x0: lo,
      x1: hi,
      y0: 0,
      y1: 1.04,
      xTicks: hw.niceTicks(lo, hi, 6),
      yTicks: [0, 0.25, 0.5, 0.75, 1],
      xName: names.x,
      yName: names.y,
      decimal,
      points: [{ xs: sorted, ys: Float64Array.from(sorted, (_, k) => (k + 1) / n), part: 'ecdf', ghost: true }],
      curves: [
        { points: hw.stepPoints(sorted, lo, hi), color: 0, width: 1.8, part: 'ecdf' },
        { points: hw.curvePoints(cdf, lo, hi, 240), color: 2, width: 2, part: 'cdf' },
      ],
      segments: [{ list: [ks.at, Fn, ks.at, cdf(ks.at)], part: 'ks', color: 'highlight', alpha: 1 }],
      markers: [{ x: ks.at, y: (Fn + cdf(ks.at)) / 2, color: 'highlight', radius: 4, part: 'ks' }],
    },
  };
}

/** The quantile plot of a sample against a law: the sorted values against the quantiles (i - 1/2)/n of the law (part 'points'), and the diagonal (part 'diagonal'). */
export function qqData(values, quantile, { decimal = '.', names = { x: 'q', y: 'x' }, limit = null } = {}) {
  const sorted = Float64Array.from(values).sort();
  const n = sorted.length;
  const qs = Float64Array.from({ length: n }, (_, i) => quantile((i + 0.5) / n));
  const top = limit ?? Math.max(qs[n - 1], sorted[n - 1]) * 1.04;
  return {
    sorted,
    qs,
    data: {
      x0: 0,
      x1: top,
      y0: 0,
      y1: top,
      xTicks: hw.niceTicks(0, top, 6),
      yTicks: hw.niceTicks(0, top, 5),
      xName: names.x,
      yName: names.y,
      decimal,
      points: [{ xs: qs, ys: sorted, part: 'points' }],
      lines: [{ a: 0, b: 1, along: 'x', color: 2, dashed: true, width: 1.6, part: 'diagonal' }],
    },
  };
}

/** The lack of memory: for every shift s, the share of the gaps longer than s + t among those longer than s (series 0 to 3), and e^(-lambda t) (series 4, dashed). */
export function memoryData(memory, decimal = '.') {
  return {
    x: memory.ts,
    xTicks: hw.niceTicks(memory.ts[0], memory.ts[memory.ts.length - 1], 6),
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [...memory.curves.map((c, i) => ({ values: c.values, colorIndex: [0, 1, 3, 4][i], dots: false })), { values: memory.theory, colorIndex: 2, dashed: true }],
  };
}

/** The arrival times T_k of the repetitions against Gamma(k, lambda) (part 'curve') and the normal law with the same mean and variance (part 'fisher', dashed: the central limit theorem). */
export function orderHistogramData(times, k, lambda, decimal = '.') {
  const sorted = Float64Array.from(times).sort();
  const mean = k / lambda;
  const sd = Math.sqrt(k) / lambda;
  const x1 = Math.max(mean + 4.5 * sd, quantileOf(sorted, 0.998) * 1.02);
  const x0 = k >= 10 ? Math.max(0, Math.min(mean - 4.5 * sd, sorted[0])) : 0;
  const hist = histogram(times, { x0, x1, bins: 40 });
  return {
    x0,
    x1,
    bars: hist.bars,
    total: hist.total,
    curve: densityPoints((t) => hw.gammaPdf(t, k, lambda), x0, x1),
    fisher: densityPoints((t) => hw.phi((t - mean) / sd) / sd, x0, x1),
    xTicks: hw.niceTicks(x0, x1, 6),
    decimal,
  };
}

/** The counts N(T) of the repetitions as shares (bars, part 'bars') against the Poisson probabilities (dots, part 'pmf'). */
export function countsData(counts, mu, decimal = '.') {
  const lo = Math.min(...counts);
  const hi = Math.max(...counts);
  const x0 = Math.max(-0.5, Math.min(lo, Math.floor(mu - 4 * Math.sqrt(mu))) - 0.5);
  const x1 = Math.max(hi, Math.ceil(mu + 4 * Math.sqrt(mu))) + 0.5;
  const R = counts.length;
  const freq = new Map();
  for (const c of counts) freq.set(c, (freq.get(c) || 0) + 1);
  const bars = [];
  for (let k = Math.ceil(x0); k <= Math.floor(x1); k++) bars.push({ from: k - 0.5, to: k + 0.5, k, count: freq.get(k) || 0, value: (freq.get(k) || 0) / R });
  const pmf = bars.map((b) => [b.k, hw.poissonPmf(b.k, mu)]);
  return { x0, x1, bars, total: R, dots: [{ points: pmf, color: 2, part: 'pmf', radius: bars.length > 60 ? 2.2 : 3.2 }], xTicks: hw.niceTicks(x0, x1, 6).filter((v) => Number.isInteger(v)), decimal };
}

/** The counts of the grid against Poisson(lambda T) (part 'poisson') and Bin(n, p) (part 'binomial'): smaller dots when the values are many. */
export function gridCountsData(counts, n, p, decimal = '.') {
  const mu = n * p;
  const base = countsData(counts, mu, decimal);
  const many = base.bars.length > 60;
  base.dots = [
    { points: base.bars.map((b) => [b.k, hw.poissonPmf(b.k, mu)]), color: 2, part: 'poisson', radius: many ? 2.4 : 3.4 },
    { points: base.bars.map((b) => [b.k, hw.binomialPmf(b.k, n, p)]), color: 3, part: 'binomial', radius: many ? 1.4 : 2.2 },
  ];
  return base;
}

/** The distances of the grid from the process, for every p of GRID_PS (ascending on a logarithmic axis): total variation, the bound of Barbour and Hall, the Kolmogorov distance of the gaps. */
export function distancesData(rows, decimal = '.') {
  const x = rows.map((r) => r.p);
  const all = rows.flatMap((r) => [r.tv, r.barbourHall, r.gap]);
  const lo = Math.min(...all) / 1.6;
  const hi = Math.max(...all) * 1.6;
  return {
    x,
    logX: true,
    logY: true,
    xTicks: hw.axisTicks(x[0], x[x.length - 1], true),
    yMin: lo,
    yMax: hi,
    yTicks: hw.axisTicks(lo, hi, true),
    decimal,
    series: [
      { values: rows.map((r) => r.tv), colorIndex: 0 },
      { values: rows.map((r) => r.barbourHall), colorIndex: 1, dashed: true },
      { values: rows.map((r) => r.gap), colorIndex: 2 },
    ],
  };
}

/** The rows of the distances, by ascending p. */
export function distanceRows(lambdaT) {
  return hw.GRID_PS.slice().sort((a, b) => a - b).map((p) => ({ p, ...hw.gridDistances(lambdaT, p) }));
}

/** The two streams of 1.6 and their sum as counting functions on (0, T]: benign (part 'benign'), attacks (part 'attack'), merged (part 'merged'). */
export function superData(s, T, decimal = '.', names = { x: 't', y: 'N(t)' }) {
  const top = s.times.length * 1.06 + 1;
  return {
    x0: 0,
    x1: T,
    y0: 0,
    y1: top,
    xTicks: hw.niceTicks(0, T, 6),
    yTicks: hw.niceTicks(0, top, 5),
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: s.times, ys: Float64Array.from(s.times, (_, i) => i + 1), part: 'merged', ghost: true }],
    curves: [
      { points: countSteps(s.benign, T), color: 0, width: 1.6, part: 'benign' },
      { points: countSteps(s.attack, T), color: 1, width: 1.8, part: 'attack' },
      { points: countSteps(s.times, T), color: 2, width: 2, part: 'merged' },
    ],
  };
}

/** The counts of the two thinned streams in every repetition, kept against rest: at random (part 'random') and one every 1/p (part 'regular'). */
export function thinScatterData(repeats, decimal = '.', names = { x: 'kept', y: 'rest' }) {
  const r = repeats.random;
  const g = repeats.regular;
  const xs = [...r.kept, ...g.kept];
  const ys = [...r.rest, ...g.rest];
  const axes = hw.planeAxes(xs, ys, { pad: 0.05 });
  const gr = hw.groupPoints(r.kept, r.rest);
  const gg = hw.groupPoints(g.kept, g.rest);
  return {
    groups: [gr, gg],
    data: {
      ...axes,
      xName: names.x,
      yName: names.y,
      decimal,
      points: [
        { xs: gr.xs, ys: gr.ys, weights: gr.weights, color: 0, part: 'random', alpha: 0.55 },
        { xs: gg.xs, ys: gg.ys, weights: gg.weights, color: 1, part: 'regular', alpha: 0.55 },
      ],
    },
  };
}

/** The quantile plot of a stream of the laboratory against the fitted exponential, up to the 99th percentile of the gaps and of the law: beyond it a few long gaps would squeeze all the others into a corner. */
export function labQqData(gaps, rate, decimal = '.', names = { x: 'q', y: 'x' }) {
  const sorted = Float64Array.from(gaps).sort();
  const limit = Math.max(quantileOf(sorted, 0.99), hw.expQuantile(0.99, rate)) * 1.05;
  return qqData(gaps, (u) => hw.expQuantile(u, rate), { decimal, names, limit });
}

/** The gaps of a stream of the laboratory against the exponential with the same mean (part 'curve'), up to their 99th percentile. */
export function labHistogramData(gaps, rate, decimal = '.') {
  const sorted = Float64Array.from(gaps).sort();
  const x1 = quantileOf(sorted, 0.99) * 1.05;
  const hist = histogram(gaps, { x0: 0, x1, bins: binsFor(gaps.length) });
  return { x0: 0, x1, bars: hist.bars, total: hist.total, curve: densityPoints((x) => hw.expPdf(x, rate), 0, x1), xTicks: hw.niceTicks(0, x1, 6), decimal };
}

/**
 * The arrivals of a stream in time: the rate in 40 windows of equal length
 * from the first to the last arrival (part 'bars', arrivals per second) and
 * the mean rate (part 'mean', dashed). A Poisson process keeps its bars
 * around the line, within about the square root of their counts; a start
 * together, a slow end or bursts do not.
 */
export function labRateData(times, decimal = '.') {
  const x0 = times[0];
  const x1 = times[times.length - 1];
  const hist = histogram(Float64Array.from(times), { x0, x1, bins: 40, density: false });
  const width = (x1 - x0) / 40;
  const bars = hist.bars.map((b) => ({ ...b, value: b.count / width }));
  const mean = (times.length - 1) / (x1 - x0);
  return { x0, x1, bars, total: hist.total, width, mean, curves: [{ points: [[x0, mean], [x1, mean]], color: 2, dashed: true, part: 'mean' }], xTicks: hw.niceTicks(x0, x1, 6), decimal };
}

// ---------------------------------------------------------------------------
// I dati dei grafici dell'Esercizio 2
// ---------------------------------------------------------------------------

/**
 * The scatter of a dataset with the line of least squares (part 'line'),
 * the parabola (part 'parabola') and the centre (part 'centre'); equal
 * points once, larger when they are many. `groups` says which points each
 * dot stands for (the label).
 */
export function scatterData(points, q, names, { decimal = '.', line = true, parabola = true } = {}) {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys);
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
    lines: [],
    curves: [],
    markers: [{ x: q.m.meanX, y: q.m.meanY, color: 'text', radius: 4.5, part: 'centre' }],
  };
  if (line && q.line) data.lines.push({ a: q.line.coef[0], b: q.line.coef[1], along: 'x', color: 1, part: 'line' });
  if (parabola && q.parabola) data.curves.push({ points: hw.curvePoints(q.parabola.at, axes.x0, axes.x1), color: 2, width: 2.4, part: 'parabola' });
  return { data, groups };
}

/** The two parabolas: y on x (part 'yx') and x on y (part 'xy', dashed), with the two lines thin (parts 'lineYx' and 'lineXy'). */
export function twoParabolasData(points, two, names, decimal = '.') {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys);
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points', alpha: 0.6 }],
    lines: [],
    curves: [],
  };
  const { yx, xy } = two;
  if (yx.line) data.lines.push({ a: yx.line.coef[0], b: yx.line.coef[1], along: 'x', color: 1, width: 1.2, part: 'lineYx' });
  if (xy.line) data.lines.push({ a: xy.line.coef[0], b: xy.line.coef[1], along: 'y', color: 6, dashed: true, width: 1.2, part: 'lineXy' });
  if (yx.parabola) data.curves.push({ points: hw.curvePoints(yx.parabola.at, axes.x0, axes.x1), color: 2, width: 2.4, part: 'yx' });
  if (xy.parabola) data.curves.push({ points: hw.curvePoints(xy.parabola.at, axes.y0, axes.y1).map(([y, x]) => [x, y]), color: 3, width: 2.4, dashed: true, part: 'xy' });
  return { data, groups };
}

/** The residuals of the line (part 'line') and of the parabola (part 'parabola') against x, with the line at 0. */
export function residualsData(points, q, names, decimal = '.') {
  const eLine = q.line.residuals;
  const ePar = q.parabola ? q.parabola.residuals : eLine;
  const all = [...eLine, ...ePar];
  const axes = hw.planeAxes([...points.xs, ...points.xs], all);
  const gl = hw.groupPoints(points.xs, eLine);
  const gp = hw.groupPoints(points.xs, ePar);
  return {
    groups: [gl, gp],
    data: {
      ...axes,
      xName: names.x,
      yName: names.residual,
      decimal,
      points: [
        { xs: gl.xs, ys: gl.ys, weights: gl.weights.some((w) => w > 1) ? gl.weights : undefined, color: 1, part: 'line', alpha: 0.6 },
        { xs: gp.xs, ys: gp.ys, weights: gp.weights.some((w) => w > 1) ? gp.weights : undefined, color: 2, part: 'parabola', alpha: 0.6 },
      ],
      lines: [{ a: 0, b: 0, along: 'x', color: 6, width: 1.2, part: 'zero' }],
    },
  };
}

/** R^2 of the parabola (series 0) and r^2 of the line (series 1) as the curvature c goes from -2 to 2. */
export function equalityCurveData(curve, decimal = '.') {
  return {
    x: hw.CURVATURES.slice(),
    xTicks: [-2, -1, 0, 1, 2],
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [
      { values: curve.R2, colorIndex: 2 },
      { values: curve.r2, colorIndex: 1 },
    ],
  };
}

/** R^2 (series 0) and adjusted R^2 (series 1) by degree. */
export function degreeData(rows, decimal = '.') {
  const all = rows.flatMap((r) => [r.r2, r.adjR2]).filter(Number.isFinite);
  const lo = Math.max(-0.05, Math.min(0, ...all) - 0.05);
  return {
    x: rows.map((r) => r.degree),
    xTicks: rows.map((r) => r.degree),
    yMin: lo,
    yMax: 1.02,
    yTicks: hw.niceTicks(lo, 1, 5),
    decimal,
    series: [
      { values: rows.map((r) => r.r2), colorIndex: 2 },
      { values: rows.map((r) => (Number.isFinite(r.adjR2) ? r.adjR2 : null)), colorIndex: 1 },
    ],
  };
}

/** The polynomial of degree d on the data (part 'fit'), with the points; the animation goes through the degrees, and its last step is the highest one. */
export function degreeFitData(points, rows, degree, names, decimal = '.') {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys, { pad: 0.12 });
  const row = rows.find((r) => r.degree === degree) || rows[rows.length - 1];
  return {
    groups,
    data: {
      ...axes,
      xName: names.x,
      yName: names.y,
      decimal,
      points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
      curves: row ? [{ points: hw.curvePoints(row.fit.at, axes.x0, axes.x1, 320), color: 2, width: 2.2, part: 'fit' }] : [],
    },
  };
}

/** The animation of 2.6: one degree per step, from the line to the highest degree. */
export function degreeAnimation(points, rows, names, decimal = '.') {
  return { frames: rows.length, ms: 900, at: (t) => degreeFitData(points, rows, rows[t].degree, names, decimal).data };
}

// ---------------------------------------------------------------------------
// Le legende: ogni voce { label, color | paletteKey, dashed?, box?, parts }
// e' un pulsante che nasconde le sue parti del disegno (`hidden` dei dati)
// ---------------------------------------------------------------------------

export const legends = {
  path: (text) => [
    { label: text.legends.path, color: 0, parts: ['path'] },
    { label: text.legends.arrivals, color: 0, box: true, parts: ['arrivals', 'rug'] },
    { label: text.legends.mean, color: 6, dashed: true, parts: ['mean'] },
  ],
  gaps: (text) => [
    { label: text.legends.gapsBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.expDensity, color: 2, parts: ['curve'] },
  ],
  ecdf: (text, theory) => [
    { label: text.legends.ecdf, color: 0, parts: ['ecdf'] },
    { label: theory, color: 2, parts: ['cdf'] },
    { label: text.legends.ks, paletteKey: 'highlight', parts: ['ks'] },
  ],
  qq: (text) => [
    { label: text.legends.quantiles, color: 0, box: true, parts: ['points'] },
    { label: text.legends.diagonal, color: 2, dashed: true, parts: ['diagonal'] },
  ],
  memory: (text, lambda, F) => [
    ...hw.MEMORY_SHIFTS.map((f, i) => ({ label: text.legends.memoryShift(f, lambda, F), color: [0, 1, 3, 4][i], parts: [`series:${i}`] })),
    { label: text.legends.memoryTheory, color: 2, dashed: true, parts: ['series:4'] },
  ],
  order: (text, k) => [
    { label: text.legends.orderBars(k), color: 0, box: true, parts: ['bars'] },
    { label: text.legends.gammaDensity(k), color: 2, parts: ['curve'] },
    { label: text.legends.normalApprox, color: 3, dashed: true, parts: ['fisher'] },
  ],
  counts: (text) => [
    { label: text.legends.countBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.poissonPmf, color: 2, box: true, parts: ['pmf'] },
  ],
  liveGaps: (text) => [
    { label: text.legends.gapsBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.expDensity, color: 2, parts: ['curve'] },
  ],
  liveCounts: (text) => [
    { label: text.legends.windowBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.poissonPmf, color: 2, box: true, parts: ['pmf'] },
  ],
  gridCounts: (text) => [
    { label: text.legends.gridBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.poissonPmf, color: 2, box: true, parts: ['poisson'] },
    { label: text.legends.binomialPmf, color: 3, box: true, parts: ['binomial'] },
  ],
  distances: (text) => [
    { label: text.legends.tv, color: 0, parts: ['series:0'] },
    { label: text.legends.barbourHall, color: 1, dashed: true, parts: ['series:1'] },
    { label: text.legends.gapDistance, color: 2, parts: ['series:2'] },
  ],
  super: (text) => [
    { label: text.legends.benign, color: 0, parts: ['benign'] },
    { label: text.legends.attack, color: 1, parts: ['attack'] },
    { label: text.legends.merged, color: 2, parts: ['merged'] },
  ],
  thin: (text) => [
    { label: text.legends.randomThin, color: 0, box: true, parts: ['random'] },
    { label: text.legends.regularThin, color: 1, box: true, parts: ['regular'] },
  ],
  labHist: (text) => [
    { label: text.legends.labBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.labExp, color: 2, parts: ['curve'] },
  ],
  labRate: (text) => [
    { label: text.legends.labRate, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.labMeanRate, color: 2, dashed: true, parts: ['mean'] },
  ],
  scatter: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.line, color: 1, parts: ['line'] },
    { label: text.legends.parabola, color: 2, parts: ['parabola'] },
    { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
  ],
  editor: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.line, color: 1, parts: ['line'] },
    { label: text.legends.parabola, color: 2, parts: ['parabola'] },
  ],
  two: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.parabolaYx, color: 2, parts: ['yx'] },
    { label: text.legends.parabolaXy, color: 3, dashed: true, parts: ['xy'] },
    { label: text.legends.lineYx, color: 1, parts: ['lineYx'] },
    { label: text.legends.lineXy, color: 6, dashed: true, parts: ['lineXy'] },
  ],
  residuals: (text) => [
    { label: text.legends.residualsLine, color: 1, box: true, parts: ['line'] },
    { label: text.legends.residualsParabola, color: 2, box: true, parts: ['parabola'] },
    { label: text.legends.zero, color: 6, parts: ['zero'] },
  ],
  equalityCurve: (text) => [
    { label: text.legends.R2, color: 2, parts: ['series:0'] },
    { label: text.legends.r2, color: 1, parts: ['series:1'] },
  ],
  degrees: (text) => [
    { label: text.legends.R2, color: 2, parts: ['series:0'] },
    { label: text.legends.adjR2, color: 1, parts: ['series:1'] },
  ],
  degreeFit: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.polynomial, color: 2, parts: ['fit'] },
  ],
};

// ---------------------------------------------------------------------------
// Le etichette sotto il puntatore: (hit, hidden) => testo, o null
// ---------------------------------------------------------------------------

const seriesOn = (hidden, i) => !hidden.includes(`series:${i}`);

export const tips = {
  /** An arrival of a path: its number, its time and its gap from the one before. */
  path: (arrivals, T) => (hit) => {
    if (hit.set !== 0) return null;
    const i = hit.index;
    return T.arrival(i + 1, arrivals[i], i ? arrivals[i] - arrivals[i - 1] : arrivals[i]);
  },
  /** A bar of a histogram: its range, its count and its share. */
  bar: (chart, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.bar(b.from, b.to, b.count, chart.total ? b.count / chart.total : 0) : null;
  },
  /** A bar of the counts: k, how many times, against the expected. */
  count: (chart, expected, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.count(b.k, b.count, chart.total, expected(b.k)) : null;
  },
  /** A step of an empirical distribution function: the value, F_n there and F. */
  ecdf: (sorted, cdf, T) => (hit) => {
    if (hit.kind === 'marker') return null;
    const i = hit.index;
    return T.ecdf(sorted[i], (i + 1) / sorted.length, cdf(sorted[i]));
  },
  /** A point of a quantile plot. */
  qq: (qq, T) => (hit) => (hit.set === 0 ? T.qq(hit.index + 1, qq.qs[hit.index], qq.sorted[hit.index]) : null),
  /** The curves of the lack of memory at t. */
  memory: (memory, F, T) => (hit, hidden = []) => {
    const i = hit.index;
    const parts = memory.curves.map((c, k) => (seriesOn(hidden, k) && c.values[i] !== null ? T.memoryPart(hw.MEMORY_SHIFTS[k], c.values[i]) : null)).filter(Boolean);
    return T.memory(memory.ts[i], parts, seriesOn(hidden, 4) ? memory.theory[i] : null);
  },
  /** The distances of the grid at p. */
  distances: (rows, T) => (hit, hidden = []) => {
    const r = rows[hit.index];
    return T.distances(r.p, r.n, seriesOn(hidden, 0) ? r.tv : null, seriesOn(hidden, 1) ? r.barbourHall : null, seriesOn(hidden, 2) ? r.gap : null);
  },
  /** The merged stream at an arrival. */
  super: (s, T) => (hit) => {
    if (hit.set !== 0) return null;
    const i = hit.index;
    return T.merged(i + 1, s.times[i], !!s.isAttack[i]);
  },
  /** The counts of a repetition of the thinning. */
  thin: (chart, T) => (hit) => {
    const g = chart.groups[hit.set];
    if (!g) return null;
    return T.thin(hit.set === 0, g.xs[hit.index], g.ys[hit.index], g.weights[hit.index]);
  },
  /** A window of the rate of a stream of the laboratory. */
  labRate: (chart, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.labRate(b.from, b.to, b.count, b.value, chart.mean) : null;
  },
  /** A dot of a scatter: its coordinates and how many points it stands for; the centre. */
  scatter: (groups, q, names, T) => (hit) => {
    if (hit.kind === 'marker') return T.centre(q.m.meanX, q.m.meanY);
    if (hit.set !== 0) return null;
    const x = groups.xs[hit.index];
    return T.point(names, x, groups.ys[hit.index], groups.weights[hit.index], q.line ? q.line.at(x) : null, q.parabola ? q.parabola.at(x) : null);
  },
  /** A residual of the line or of the parabola. */
  residuals: (chart, names, T) => (hit) => {
    const g = chart.groups[hit.set];
    if (!g) return null;
    return T.residual(hit.set === 0, names.x, g.xs[hit.index], g.ys[hit.index], g.weights[hit.index]);
  },
  /** R^2 and r^2 at a curvature. */
  equality: (curve, T) => (hit, hidden = []) => {
    const i = hit.index;
    return T.equalityAt(hw.CURVATURES[i], seriesOn(hidden, 0) ? curve.R2[i] : null, seriesOn(hidden, 1) ? curve.r2[i] : null);
  },
  /** A point of the chart of the polynomials: its coordinates and how many points it stands for. */
  fitPoint: (groups, names, T) => (hit) => (hit.set === 0 ? T.point(names, groups.xs[hit.index], groups.ys[hit.index], groups.weights[hit.index], null, null) : null),
  /** A degree: R^2 and adjusted R^2. */
  degrees: (rows, T) => (hit, hidden = []) => {
    const r = rows[hit.index];
    return T.degree(r.degree, seriesOn(hidden, 0) ? r.r2 : null, seriesOn(hidden, 1) ? r.adjR2 : null);
  },
};

// ---------------------------------------------------------------------------
// Tabelle legate ai grafici
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
export const LINKED_TABLES = Object.freeze({
  distances: 'hw9-distances-table',
  degrees: 'hw9-degrees-table',
});

const tableById = (id) => () => document.getElementById(id);

export const links = {
  /** The distances of the grid: a row is a value of p, the same point of the chart. */
  distances: Object.freeze({ table: tableById(LINKED_TABLES.distances), row: (hit) => hit.index, point: (row) => row }),
  /** The degrees: a row is a degree, the same point of the chart. */
  degrees: Object.freeze({ table: tableById(LINKED_TABLES.degrees), row: (hit) => hit.index, point: (row) => row }),
};

// ---------------------------------------------------------------------------
// Le tabelle calcolate
// ---------------------------------------------------------------------------

/** One row of the comparison of 1.2: the R counts N(T) of a method (variance, dispersion, chi-square against Poisson) and the KS test of the gaps of one path. */
function methodRow(method, counts, { lambda, T }) {
  const disp = hw.dispersionTest(counts);
  const fit = hw.poissonFitTest(counts, lambda * T);
  const path = hw.simulateProcess({ lambda, T, method });
  const ks = path.length >= 3 ? hw.ksAgainst(hw.gapsOf(path), (x) => hw.expCdf(x, lambda)) : null;
  return { method, mean: disp.mean, variance: disp.variance, ratio: disp.ratio, dispersion: disp, fit, ks, n: path.length };
}

/** The comparison of the three methods of 1.2, a little at a time: it yields { done, total } repetitions and returns the three rows. */
export function* methodRowSteps({ lambda, T, R }) {
  const rows = [];
  for (let m = 0; m < hw.METHODS.length; m++) {
    const method = hw.METHODS[m];
    const steps = hw.methodCountSteps(method, { lambda, T, R });
    let step = steps.next();
    while (!step.done) {
      yield { done: m * R + step.value.done, total: hw.METHODS.length * R };
      step = steps.next();
    }
    rows.push(methodRow(method, step.value, { lambda, T }));
  }
  return rows;
}

/** The same in one call. */
export function methodRows(options) {
  const steps = methodRowSteps(options);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** The arrival times T_k for every order: the moments and the KS test against Gamma(k, lambda). */
export function orderRows(reps, lambda) {
  return hw.ORDERS.map((k, i) => hw.orderAnalysis(reps.times[i], k, lambda));
}

/** The streams of the laboratory with their analysis: the hosts, the twenty merged (all, and while all are active), -T4 and -T1. */
export function labRows() {
  return hw.labSets().map((s) => ({ key: s.key, kind: s.kind, scenario: s.scenario, host: s.host, ...hw.labAnalysis(s.gaps) }));
}

/** The exponential samples simulated for every Lilliefors p-value: the smallest p-value is then 1/1000. */
export const LILLIEFORS_B = 999;

/** The streams whose Lilliefors p-value is simulated and enters the summary of the tests: one host, the merged streams and the scanner. */
export const LAB_TESTED = Object.freeze(['host-10.10.1.11', 'benign', 'benign-active', 'nmap-T4', 'nmap-T1']);

/**
 * Lilliefors' p-value of every stream of the laboratory, a little at a
 * time: it yields { done, total } streams and returns them by key. Each
 * stream has its own repetition of the generator, so a value does not
 * depend on the order.
 */
export function* labLillieforsSteps() {
  const sets = hw.labSets();
  const out = {};
  for (let i = 0; i < sets.length; i++) {
    const steps = hw.lillieforsSteps(sets[i].gaps, { B: LILLIEFORS_B, j: i });
    let step = steps.next();
    while (!step.done) {
      yield { done: i, total: sets.length };
      step = steps.next();
    }
    out[sets[i].key] = step.value;
  }
  return out;
}

/** The delay of nmap -T1 between probes, in seconds (nmap's documentation: the "sneaky" template waits 15 seconds). */
export const T1_DELAY = 15;

/**
 * What the texts of 1.7 quote about the laboratory, all measured: the
 * range over the twenty hosts (coefficient of variation, share of short
 * gaps, gaps longer than half a second, shortest gap), the window where all
 * of them are active and the rate in it (in its first two seconds and
 * after), when the last host ends, and how the gaps of -T1 fall on the
 * multiples of its delay.
 */
export function labFacts(rows) {
  const sets = hw.labSets();
  const hosts = sets.filter((s) => s.kind === 'host');
  const hostRows = rows.filter((r) => r.kind === 'host');
  const longs = hosts.map((s) => Array.from(s.gaps).filter((g) => g > 0.5).length);
  const active = sets.find((s) => s.key === 'benign-active');
  const start = Array.from(active.times).filter((t) => t < active.from + 2).length;
  const t1 = sets.find((s) => s.key === 'nmap-T1');
  const t1gaps = Array.from(t1.gaps);
  const row = (key) => rows.find((r) => r.key === key);
  return {
    hosts: hosts.length,
    cvMin: Math.min(...hostRows.map((r) => r.cv)),
    cvMax: Math.max(...hostRows.map((r) => r.cv)),
    shortMin: Math.min(...hostRows.map((r) => r.shortShare)),
    shortMax: Math.max(...hostRows.map((r) => r.shortShare)),
    shortExpected: hostRows[0].shortExpected,
    longMin: Math.min(...longs),
    longMax: Math.max(...longs),
    minGap: Math.min(...hosts.map((s) => Math.min(...s.gaps))),
    from: active.from,
    to: active.to,
    end: Math.max(...hosts.map((s) => s.times[s.times.length - 1])),
    rateStart: start / 2,
    rateRest: (active.times.length - start) / (active.to - active.from - 2),
    merged: row('benign'),
    active: row('benign-active'),
    t4: row('nmap-T4'),
    t1: row('nmap-T1'),
    t1n: t1gaps.length,
    t1multiples: [1, 2, 3].map((k) => t1gaps.filter((g) => Math.abs(g - k * T1_DELAY) < 0.05).length),
    t1near0: t1gaps.filter((g) => g < 0.001).length,
  };
}

/** The datasets of the table of 2.5 besides the one chosen: the four of Anscombe, Galton, two pairs of NSL-KDD, the simulated parabola at c = 0 and at c = 1 with the x symmetric. */
export const EQUALITY_DATASETS = Object.freeze([
  { key: 'anscombe1', choice: { source: 'anscombe', set: 0 } },
  { key: 'anscombe2', choice: { source: 'anscombe', set: 1 } },
  { key: 'anscombe3', choice: { source: 'anscombe', set: 2 } },
  { key: 'anscombe4', choice: { source: 'anscombe', set: 3 } },
  { key: 'galton', choice: { source: 'galton' } },
  { key: 'nslBytes', choice: { source: 'nslkdd', x: 'src_bytes', y: 'dst_bytes', cls: 'all', transform: 'log' } },
  { key: 'nslSame', choice: { source: 'nslkdd', x: 'same_srv_rate', y: 'diff_srv_rate', cls: 'all', transform: 'none' } },
  { key: 'simulatedLine', choice: { source: 'simulated', n: 100, c: 0, sigma: 0.5, shift: 0, seed: hw.DEFAULT_SEED, draw: 0 } },
  { key: 'simulatedCurve', choice: { source: 'simulated', n: 100, c: 1, sigma: 0.5, shift: 0, seed: hw.DEFAULT_SEED, draw: 0 } },
]);

/** One row of the table of 2.5: r^2, R^2, their difference, the partial correlation, the F test, and the exact identities. */
export function equalityRow(points) {
  const q = hw.quadraticModel(points.xs, points.ys);
  if (q.R2 === null) return null;
  const e = hw.exactQuadratic(points.xs, points.ys);
  return { n: q.n, r2: q.r2, R2: q.R2, gap: q.gap, partial: q.partial, identifiable: q.identifiable, pF: q.pF, log10pF: q.log10pF, F: q.F, fitEqual: e.ok ? e.fitEqual : null, decomposition: e.ok ? e.decompositionEqual : null, singular: !e.ok && e.reason === 'singular' };
}

/** The table of 2.5, computed once. */
export function equalityRows() {
  return EQUALITY_DATASETS.map((d) => ({ key: d.key, ...equalityRow(hw.datasetPoints(d.choice)) }));
}

/** The table of the numerics of 2.7: one row per offset. */
export const numericRows = () => hw.NUMERIC_OFFSETS.map((_, k) => hw.numericRow(k));

// ---------------------------------------------------------------------------
// "Prova: il processo dal vivo": lo stato del processo che scorre
// ---------------------------------------------------------------------------

/**
 * A live process of rate lambda (stream 'live', repetition `draw`): its
 * clock advances with `advance(dt)`; it keeps the arrivals so far, their
 * gaps and the counts of the windows of length LIVE_WINDOW already closed.
 */
export function createLive(lambda, draw = 0) {
  const next = hw.generator(hw.DEFAULT_SEED, 'live', draw);
  const arrivals = [];
  let clock = 0;
  let upcoming = hw.exponentialValue(next, lambda);
  return {
    lambda,
    get clock() {
      return clock;
    },
    arrivals,
    advance(dt) {
      clock += Math.max(0, dt);
      while (upcoming <= clock && arrivals.length < LIVE_MAX_ARRIVALS) {
        arrivals.push(upcoming);
        upcoming += hw.exponentialValue(next, lambda);
      }
      if (arrivals.length >= LIVE_MAX_ARRIVALS) clock = Math.min(clock, arrivals[arrivals.length - 1]);
    },
    get full() {
      return arrivals.length >= LIVE_MAX_ARRIVALS;
    },
    /** A copy of the state, for the charts: { lambda, clock, arrivals }. */
    snapshot() {
      return { lambda, clock, arrivals: Float64Array.from(arrivals) };
    },
  };
}

/** The arrivals of a live process per window of LIVE_WINDOW seconds, only the windows already closed. */
function liveWindows(snap) {
  const closed = Math.max(0, Math.floor(snap.clock / LIVE_WINDOW));
  const counts = new Int32Array(closed);
  for (const t of snap.arrivals) {
    const w = Math.floor(t / LIVE_WINDOW);
    if (w < closed) counts[w] += 1;
  }
  return counts;
}

/** The three charts of the live process, from a snapshot of it: the path so far, the gaps against Exp(lambda), the counts of the windows against Poisson(lambda w). */
export function liveCharts(snap, decimal = '.', names = { x: 't', y: 'N(t)' }) {
  const lambda = snap.lambda;
  const T = Math.max(10 / lambda, snap.clock);
  const arrivals = snap.arrivals;
  const path = pathData(arrivals, lambda, T, { decimal, names });
  path.curves[0].points[path.curves[0].points.length - 1][0] = snap.clock;
  const gaps = hw.gapsOf(arrivals);
  const x1 = 5 / lambda;
  const hist = histogram(gaps, { x0: 0, x1, bins: 25 });
  const gapsChart = { x0: 0, x1, bars: hist.bars, total: hist.total, curve: densityPoints((x) => hw.expPdf(x, lambda), 0, x1), xTicks: hw.niceTicks(0, x1, 6), yMax: lambda * 1.25, decimal };
  const windows = liveWindows(snap);
  const mu = lambda * LIVE_WINDOW;
  const hi = Math.ceil(mu + 4 * Math.sqrt(mu) + 2);
  const freq = new Array(hi + 1).fill(0);
  for (const c of windows) if (c <= hi) freq[c] += 1;
  const bars = freq.map((count, k) => ({ from: k - 0.5, to: k + 0.5, k, count, value: windows.length ? count / windows.length : 0 }));
  const top = Math.max(...bars.map((b) => b.value), ...bars.map((b) => hw.poissonPmf(b.k, mu))) * 1.15;
  const countsChart = { x0: -0.5, x1: hi + 0.5, bars, total: windows.length, dots: [{ points: bars.map((b) => [b.k, hw.poissonPmf(b.k, mu)]), color: 2, part: 'pmf', radius: 3.4 }], xTicks: hw.niceTicks(0, hi, 6).filter((v) => Number.isInteger(v)), yMax: Math.max(top, 0.05), decimal };
  const ks = gaps.length >= 5 ? hw.ksAgainst(gaps, (x) => hw.expCdf(x, lambda)) : null;
  return { path, gapsChart, countsChart, gaps, windows, ks, mu };
}

// ---------------------------------------------------------------------------
// Il riepilogo dei test
// ---------------------------------------------------------------------------

/**
 * The rows of the summary of the tests: { key, statistic, value, p,
 * log10p, reject, expected, ... }, `expected` being 'accept' (the
 * hypothesis is true by construction: a rejection is an error of the first
 * kind), 'reject' (it is false) or 'depends' (real data, or a choice of the
 * reader).
 */
export function testRows({ path, reps, k, superposition, repeats, thin, lab, lilliefors, model, label, equality }) {
  const rows = [];
  const add = (key, statistic, value, p, log10p, expected, extra = {}) => rows.push({ key, statistic, value, p, log10p, reject: p < hw.SIGNIFICANCE, expected, ...extra });
  if (path) {
    add('gapsKs', 'D', path.ks.D, path.ks.p, path.ks.log10p, 'accept');
    add('gapsLb', 'Q', path.lb.Q, path.lb.p, path.lb.log10p, 'accept');
    if (path.uniform) add('uniform', 'D', path.uniform.ks.D, path.uniform.ks.p, path.uniform.ks.log10p, 'accept');
  }
  if (reps) {
    const order = reps.orders[hw.ORDERS.indexOf(k)];
    add('order', 'D', order.ks.D, order.ks.p, order.ks.log10p, 'accept', { k });
    const smallest = Math.min(...reps.orders.map((o) => o.ks.p));
    const bonferroni = Math.min(1, smallest * reps.orders.length);
    add('bonferroni', 'pmin', smallest, bonferroni, Math.log10(bonferroni), 'accept', { tests: reps.orders.length });
    add('counts', 'X2', reps.fit.X2, reps.fit.p, reps.fit.log10p, 'accept', { df: reps.fit.df });
    add('dispersion', 'Dd', reps.dispersion.D, reps.dispersion.p, reps.dispersion.log10p, 'accept');
  }
  if (superposition) {
    add('merged', 'D', superposition.ks.D, superposition.ks.p, superposition.ks.log10p, 'accept');
    add('share', 'z', superposition.z, superposition.p, superposition.log10p, 'accept');
  }
  if (repeats) {
    add('first', 'z', repeats.firstTest.z, repeats.firstTest.p, repeats.firstTest.log10p, 'accept');
    add('randomCorr', 'r', repeats.random.m.r, repeats.random.m.p, repeats.random.m.log10p, 'accept');
    add('regularCorr', 'r', repeats.regular.m.r, repeats.regular.m.p, repeats.regular.m.log10p, 'reject');
  }
  if (thin) {
    add('randomThin', 'D', thin.ksRandom.D, thin.ksRandom.p, thin.ksRandom.log10p, 'accept');
    add('regularThin', 'D', thin.ksRegular.D, thin.ksRegular.p, thin.ksRegular.log10p, 'reject');
  }
  if (lab && lilliefors) {
    for (const key of LAB_TESTED) {
      const row = lab.find((r) => r.key === key);
      const l = lilliefors[key];
      if (row && l) rows.push({ key: `lab:${key}`, statistic: 'D', value: row.ks.D, p: l.p, log10p: Math.log10(l.p), reject: l.p < hw.SIGNIFICANCE, expected: 'depends', lab: key, B: l.B });
    }
  }
  if (model && model.identifiable && model.df > 0) add('chosenF', 'F', model.F, model.pF, model.log10pF, 'depends', { label });
  if (equality) {
    const byKey = Object.fromEntries(equality.map((r) => [r.key, r]));
    for (const [key, expected] of [['anscombe2', 'reject'], ['anscombe1', 'depends'], ['galton', 'depends'], ['simulatedLine', 'accept'], ['simulatedCurve', 'reject']]) {
      const r = byKey[key];
      if (r && r.identifiable) add(`F:${key}`, 'F', r.F, r.pF, r.log10pF, expected, { dataset: key });
    }
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Disegno a fette
// ---------------------------------------------------------------------------

// Quando arrivano i risultati molti grafici vanno disegnati insieme: si
// disegnano qualcuno per fotogramma, entro pochi millisecondi, cosi' la
// pagina continua a rispondere.
const frameJobs = [];
let frameRequested = false;

function runFrameJobs() {
  const start = Date.now();
  while (frameJobs.length && Date.now() - start < 8) frameJobs.shift()();
  frameRequested = frameJobs.length > 0;
  if (frameRequested) requestAnimationFrame(runFrameJobs);
}

/** Draws a chart at the next free moment: a few per frame, within 8 milliseconds. */
export function scheduleFrameJob(job) {
  frameJobs.push(job);
  if (!frameRequested) {
    frameRequested = true;
    requestAnimationFrame(runFrameJobs);
  }
}

// ---------------------------------------------------------------------------
// I numeri che i testi citano
// ---------------------------------------------------------------------------

/** A p-value as mantissa and power of ten, from its base-10 logarithm: readable also below 10^-308, where p itself is 0. */
export function pParts(p, log10p) {
  if (!Number.isFinite(log10p)) return { m: 0, e: 0 };
  const e = Math.floor(log10p);
  let m = 10 ** (log10p - e);
  if (m >= 9.995) return { m: 1, e: e + 1 };
  m = Math.round(m * 100) / 100;
  return { m, e };
}

/** Everything the section of the path quotes: the path, its gaps against Exp(lambda), the lack of memory, the uniform times. */
export function pathFacts({ lambda, T, draw, method }) {
  const arrivals = hw.simulateProcess({ lambda, T, method, draw });
  const gaps = hw.gapsOf(arrivals);
  const analysis = arrivals.length >= 3 ? hw.gapAnalysis(gaps, lambda) : null;
  const sorted = Float64Array.from(gaps).sort();
  return {
    arrivals,
    gaps,
    sorted,
    analysis,
    median: quantileOf(sorted, 0.5),
    beyondMean: gaps.length ? Array.from(gaps).filter((g) => g > 1 / lambda).length / gaps.length : NaN,
    memory: arrivals.length >= 10 ? hw.memoryCurves(gaps, lambda) : null,
    uniform: arrivals.length >= 3 ? hw.uniformAnalysis(arrivals, T) : null,
  };
}

/** The repetitions summarised: every order against Gamma, the counts against Poisson and their dispersion. */
export function repsFacts(reps, lambda, T) {
  return { reps, orders: orderRows(reps, lambda), fit: hw.poissonFitTest(reps.counts, lambda * T), dispersion: hw.dispersionTest(reps.counts) };
}

/** The fixed facts the texts quote, computed once: they do not depend on the reader's choices. */
export function pageFacts() {
  const memoryless = { half: Math.exp(-0.5), one: Math.exp(-1), median: Math.LN2 };
  const square = (() => {
    const xs = Float64Array.from([-3, -2, -1, 0, 1, 2, 3]);
    const ys = xs.map((x) => x * x);
    return hw.quadraticModel(xs, ys);
  })();
  const anscombe = [0, 1, 2, 3].map((k) => {
    const p = hw.anscombeSet(k);
    return hw.quadraticModel(p.xs, p.ys);
  });
  const galton = (() => {
    const g = hw.galtonData();
    return hw.quadraticModel(g.xs, g.ys);
  })();
  const nslPoints = hw.datasetPoints(datasetChoice(DATA_DEFAULT, null));
  const nsl = hw.quadraticModel(nslPoints.xs, nslPoints.ys);
  return { memoryless, square, anscombe, galton, nsl, short: -Math.expm1(-0.1), kappaAnscombe: hw.conditionNumbers(hw.anscombeSet(1).xs) };
}
