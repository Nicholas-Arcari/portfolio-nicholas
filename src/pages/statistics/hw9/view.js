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
  { id: 'hw9-cauchy', key: 'cauchy', level: 1 },
  { id: 'hw9-try-vectors', key: 'tryVectors', level: 2 },
  { id: 'hw9-normalization', key: 'normalization', level: 1 },
  { id: 'hw9-try-triangles', key: 'tryTriangles', level: 2 },
  { id: 'hw9-holder', key: 'holder', level: 1 },
  { id: 'hw9-try-young', key: 'tryYoung', level: 2 },
  { id: 'hw9-try-attack', key: 'tryAttack', level: 2 },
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
// L'Esercizio 1.B: le scene da trascinare e i dati dei grafici
// ---------------------------------------------------------------------------

/** The height over the width of the planes of 1.B: squarer than the others, since a circle must look round there. */
const squareAspect = (width) => (width < 520 ? 0.95 : 0.72);
const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const hundredths = (v) => Math.round(v * 100) / 100;

// --- Prova: due vettori e la parabola ---

/** The two vectors as the box opens, the grid of their tips and how far they reach. */
export const VECTORS_START = Object.freeze({ x: Object.freeze([3, 1]), y: Object.freeze([1, 2]) });
export const VECTORS_STEP = 0.25;
const VECTORS_REACH = 4;

/** The handles of the box: the tips of x and of y. */
export const vectorsHandles = () => [
  { id: 'x', x: VECTORS_START.x[0], y: VECTORS_START.x[1], part: 'x' },
  { id: 'y', x: VECTORS_START.y[0], y: VECTORS_START.y[1], part: 'y' },
];

/** The rule of the tips: a grid of quarters in [-4, 4]^2 (the products stay exact), and y never the zero vector, which has no line to project on. */
export function vectorsConstrain(id, x, y) {
  const snap = (v) => clampTo(Math.round(v / VECTORS_STEP) * VECTORS_STEP, -VECTORS_REACH, VECTORS_REACH);
  const p = [snap(x), snap(y)];
  if (id === 'y' && p[0] === 0 && p[1] === 0) return null;
  return p;
}

/**
 * The picture of the two vectors: x and y as arrows from the origin
 * (parts 'x' and 'y'), the line of y (part 'span'), the projection t* y
 * (part 'projection'), z = x - t* y with its right angle (part 'residual'),
 * the parallelogram of x and y, whose area squared is ||x||^2 ||y||^2 -
 * (x.y)^2 (part 'parallelogram'), and the angle theta (part 'angle').
 */
export function vectorsScene(state, width) {
  const x = state.at.x;
  const y = state.at.y;
  const f = hw.cauchySchwarz(x, y);
  const names = (state.params && state.params.names) || { x: '1', y: '2' };
  const axes = hw.equalAxes({ x0: -4.6, x1: 4.6, y0: -4.6, y1: 4.6 }, width, squareAspect(width));
  const ty = [f.projection[0], f.projection[1]];
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    polygons: [{ points: [[0, 0], [x[0], x[1]], [x[0] + y[0], x[1] + y[1]], [y[0], y[1]]], color: 3, alpha: 0.16, stroke: 3, width: 1, part: 'parallelogram' }],
    lines: [Math.abs(y[0]) >= Math.abs(y[1]) ? { a: 0, b: y[1] / y[0], along: 'x', color: 6, dashed: true, width: 1.2, part: 'span' } : { a: 0, b: y[0] / y[1], along: 'y', color: 6, dashed: true, width: 1.2, part: 'span' }],
    curves: [],
    arrows: [
      { from: [0, 0], to: ty, color: 2, width: 2, part: 'projection' },
      { from: ty, to: [x[0], x[1]], color: 1, width: 1.8, dashed: true, part: 'residual' },
      { from: [0, 0], to: [y[0], y[1]], color: 4, width: 2.6, part: 'y' },
      { from: [0, 0], to: [x[0], x[1]], color: 0, width: 2.6, part: 'x' },
    ],
    markers: [
      { x: y[0], y: y[1], color: 4, radius: 4.5, part: 'y' },
      { x: x[0], y: x[1], color: 0, radius: 4.5, part: 'x' },
    ],
    texts: [
      { x: x[0], y: x[1], text: 'x', color: 0, bold: true, dx: 9, dy: -9, part: 'x' },
      { x: y[0], y: y[1], text: 'y', color: 4, bold: true, dx: 9, dy: -9, part: 'y' },
      { x: ty[0], y: ty[1], text: 't*y', color: 2, dx: 8, dy: 16, part: 'projection' },
      { x: (ty[0] + x[0]) / 2, y: (ty[1] + x[1]) / 2, text: 'z', color: 1, dx: 7, dy: -7, part: 'residual' },
    ],
  };
  // the right angle between the line of y and z: a small square at t* y
  const zn = Math.hypot(f.z[0], f.z[1]);
  const side = 0.028 * (axes.x1 - axes.x0);
  if (zn > 2 * side && Math.abs(f.t) * f.normY > 2 * side) {
    const u = [(-Math.sign(f.t) * y[0]) / f.normY, (-Math.sign(f.t) * y[1]) / f.normY];
    const v = [f.z[0] / zn, f.z[1] / zn];
    data.polygons.push({ points: [ty, [ty[0] + side * u[0], ty[1] + side * u[1]], [ty[0] + side * (u[0] + v[0]), ty[1] + side * (u[1] + v[1])], [ty[0] + side * v[0], ty[1] + side * v[1]]], fill: false, stroke: 'text', width: 1, part: 'residual' });
  }
  // the angle theta between x and y: an arc near the origin
  if (f.normX > 0) {
    const ax = Math.atan2(x[1], x[0]);
    const ay = Math.atan2(y[1], y[0]);
    let d = ax - ay;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d <= -Math.PI) d += 2 * Math.PI;
    const rho = Math.min(0.9, 0.45 * Math.min(f.normX, f.normY));
    data.curves.push({ points: Array.from({ length: 41 }, (_, k) => [rho * Math.cos(ay + (d * k) / 40), rho * Math.sin(ay + (d * k) / 40)]), color: 1, width: 1.6, part: 'angle' });
    const mid = ay + d / 2;
    data.texts.push({ x: (rho + 0.32) * Math.cos(mid), y: (rho + 0.32) * Math.sin(mid), text: 'θ', color: 1, dx: -4, dy: 4, part: 'angle' });
  }
  return data;
}

/**
 * The parabola q(t) = ||x - t y||^2 of the box (part 'curve'), never below
 * zero: its minimum ||z||^2 at t* (part 'minimum'), q(0) = ||x||^2 (part
 * 'start'), the zero line (part 'zero'); the curve also as hidden points
 * that answer the pointer. The window is t* +- 2.
 */
export function schwarzParabolaData(f, decimal = '.') {
  const t0 = f.t - 2;
  const t1 = f.t + 2;
  const top = Math.max(1, f.least + 4 * f.yy) * 1.08;
  const ts = Float64Array.from({ length: 81 }, (_, k) => t0 + (k / 80) * (t1 - t0));
  return {
    x0: t0,
    x1: t1,
    y0: -0.06 * top,
    y1: top,
    xTicks: hw.niceTicks(t0, t1, 6),
    yTicks: hw.niceTicks(0, top, 5),
    xName: 't',
    yName: 'q(t)',
    decimal,
    points: [{ xs: ts, ys: ts.map((t) => f.at(t)), ghost: true, part: 'curve' }],
    lines: [{ a: 0, b: 0, along: 'x', color: 6, width: 1.2, part: 'zero' }],
    curves: [{ points: hw.curvePoints(f.at, t0, t1, 200), color: 0, width: 2.4, part: 'curve' }],
    markers: [
      { x: 0, y: f.xx, color: 4, radius: 4.5, part: 'start' },
      { x: f.t, y: f.least, color: 'highlight', radius: 5.5, part: 'minimum' },
    ],
  };
}

// --- 1.9 La normalizzazione di r: la legge di r, e i triangoli ---

/** The size n of the law of r as the section opens (an index of hw.R_SIZES). */
export const R_LAW_START = hw.R_SIZES.indexOf(hw.R_SIZE_DEFAULT);

const rLawCache = new Map();

/** The law of r for n pairs, simulated once and kept. */
export function rLawFacts(n) {
  if (!rLawCache.has(n)) rLawCache.set(n, hw.rLaw(n));
  return rLawCache.get(n);
}

/** The histogram of the simulated r (part 'bars') against its exact density (part 'curve') and the normal law N(0, 1/(n - 1)) with the same variance (part 'normal'). */
export function rLawData(law, decimal = '.') {
  const hist = histogram(law.rs, { x0: -1, x1: 1, bins: hw.R_BINS });
  const sd = Math.sqrt(1 / (law.n - 1));
  return {
    x0: -1,
    x1: 1,
    bars: hist.bars,
    total: hist.total,
    curve: densityPoints((r) => hw.rDensity(r, law.n), -1, 1, 400),
    curves: [{ points: densityPoints((r) => hw.phi(r / sd) / sd, -1, 1, 200), color: 3, dashed: true, part: 'normal' }],
    xTicks: [-1, -0.5, 0, 0.5, 1],
    decimal,
  };
}

/** Anscombe's four sets as triangles: r, 1 - r^2, the sum of (2A)^2 over the 165 triples, n Sxx Syy, and the two identities checked in exact arithmetic. */
export function anscombeTriangles() {
  return [0, 1, 2, 3].map((k) => {
    const { xs, ys } = hw.anscombeSet(k);
    const m = hw.bivariate(xs, ys);
    const t = hw.triangleList(xs, ys, { limit: Infinity });
    const e = hw.trianglesExact(xs, ys);
    return { set: k, r: m.r, oneMinus: 1 - m.r * m.r, ratio: t.sum / (xs.length * m.sxx * m.syy), count: t.count, sum: t.sum, denominator: xs.length * m.sxx * m.syy, cauchyBinet: e.cauchyBinet, centred: e.centred };
  });
}

/** "Try it: 1 - r^2 as triangles" as it opens: Anscombe's set I, the triangles of the triples. */
export const TRIANGLES_START = Object.freeze({ xs: hw.ANSCOMBE.x[0], ys: hw.ANSCOMBE.y[0] });
export const TRIANGLE_MODES = Object.freeze(['triples', 'centroid']);
export const TRIANGLES_EXACT_MAX = 25;

/** The triangles drawn over the points (part 'triangles'), so pale that only where many overlap they darken; the largest outlined (part 'largest'); the centroid (part 'centre'). */
export function trianglesDecoration(mode) {
  return (xs, ys) => {
    const n = xs.length;
    if (n < 3) return {};
    const t = hw.triangleList(xs, ys, { centroid: mode === 'centroid' });
    const gx = hw.sum(xs) / n;
    const gy = hw.sum(ys) / n;
    const corner = (k) => (k < 0 ? [gx, gy] : [xs[k], ys[k]]);
    const alpha = clampTo(3 / Math.max(1, t.list.length), 0.012, 0.2);
    const polygons = t.list.map((tr) => ({ points: [corner(tr.i), corner(tr.j), corner(tr.k)], color: 3, alpha, part: 'triangles' }));
    if (t.largest && t.largest.area > 0) polygons.push({ points: [corner(t.largest.i), corner(t.largest.j), corner(t.largest.k)], fill: false, stroke: 1, width: 1.6, part: 'largest' });
    return { polygons, markers: [{ x: gx, y: gy, color: 'text', radius: 4.5, part: 'centre' }] };
  };
}

/** What the box says of the points: r, 1 - r^2 and the same number from the triangles, their count and the largest one, the exact check up to 25 points. */
export function trianglesFacts(xs, ys, mode) {
  const n = xs.length;
  if (n < 3) return null;
  const m = hw.bivariate(xs, ys);
  if (m.r === null) return { n, constant: true };
  const centroid = mode === 'centroid';
  const t = hw.triangleList(xs, ys, { centroid, limit: Infinity });
  const denominator = centroid ? m.sxx * m.syy : n * m.sxx * m.syy;
  const exact = n <= TRIANGLES_EXACT_MAX ? hw.trianglesExact(xs, ys) : null;
  const largest = t.largest ? (2 * t.largest.area) ** 2 : 0;
  return { n, centroid, r: m.r, oneMinus: 1 - m.r * m.r, count: t.count, sum: t.sum, denominator, ratio: t.sum / denominator, largestShare: t.sum > 0 ? largest / t.sum : 0, exact: exact ? (centroid ? exact.centred : exact.cauchyBinet) : null };
}

// --- 1.10 Hölder: le medie di potenza, il rapporto di Hölder ---

let meansCache = null;

/** The power means of 1.10, computed once. */
export function powerMeans() {
  if (!meansCache) meansCache = hw.powerMeanCurves();
  return meansCache;
}

/** M_p/M_infinity against p (logarithmic axis) for the columns of hw.MEAN_COLUMNS, one series each ('series:i'): curves that never go down (Lyapunov). */
export function powerMeanData(curves, decimal = '.') {
  return {
    x: hw.MEAN_PS.slice(),
    logX: true,
    xMin: hw.MEAN_PS[0],
    xMax: hw.MEAN_PS[hw.MEAN_PS.length - 1],
    xTicks: [0.25, 1, 4, 16, 64],
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: curves.map((c, i) => ({ values: c.ratios, colorIndex: [0, 1, 2, 4][i] })),
  };
}

/** The partner of Hölder's chart as it opens, and the specs of its handle: theta0 = 1/p0 among the partners of hw.PARTNER_PS. */
export const PARTNER_START = hw.HOLDER_P_DEFAULT;
export const partnerHandles = (p0, F) => [{ id: 'p0', axis: 'x', value: 1 / p0, values: hw.PARTNER_PS.map((p) => 1 / p), label: `p0 = ${F.plain(p0)}` }];

/** Hölder's ratio against theta = 1/p: the pair of NSL-KDD (series 0), the partner of p0 (series 1, dashed), the bound 1 (series 2, dotted). */
export function holderData(curves, decimal = '.') {
  return {
    x: hw.THETAS.slice(),
    xMin: 0,
    xMax: 1,
    xTicks: [0, 0.25, 0.5, 0.75, 1],
    yMin: 0,
    yMax: 1.05,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [
      { values: curves.data, colorIndex: 0 },
      { values: curves.partner, colorIndex: 2, dashed: true },
      { values: hw.THETAS.map(() => 1), colorIndex: 6, dotted: true },
    ],
  };
}

// --- Prova: Young e le palle di l^p ---

/** The exponent p as the box opens (an index of hw.HOLDER_PS), the corner (a, b) and the directions (in degrees) of x and y. */
export const YOUNG_START = Object.freeze({ p: hw.HOLDER_PS.indexOf(hw.HOLDER_P_DEFAULT), a: 1.2, b: 0.8 });
const YOUNG_BOX = 2;
const BALLS_START = Object.freeze({ x: 30, y: 100 });

/** The rule of the corner (a, b): within [0, 2]^2 in hundredths, b <= 1 when p = 1 and a <= 1 when p = infinity; near the curve b = a^(p - 1) it sits on it, the case of equality. */
export function youngConstrain(id, x, y, state, magnet) {
  const p = state.params.p;
  let a = hundredths(clampTo(x, 0, YOUNG_BOX));
  let b = hundredths(clampTo(y, 0, YOUNG_BOX));
  if (p === 1) {
    b = Math.min(b, 1);
    if (Math.abs(b - 1) <= magnet) b = 1;
  } else if (p === Infinity) {
    a = Math.min(a, 1);
    if (Math.abs(a - 1) <= magnet) a = 1;
  } else {
    const c = a ** (p - 1);
    if (c <= YOUNG_BOX && Math.abs(b - c) <= magnet) b = c;
  }
  return [a, b];
}

/** The handle of Young's box: the corner (a, b) of the rectangle. */
export const youngHandles = () => [{ id: 'corner', x: YOUNG_START.a, y: YOUNG_START.b }];

/**
 * Young's inequality as areas: the curve s = t^(p - 1) (part 'curve'), the
 * area under it from 0 to a, a^p/p (part 'left'), the area at its left from
 * 0 to b, b^q/q (part 'right'), and the rectangle a b (part 'rectangle'),
 * which the two areas always cover. For p = 1 the curve is the line s = 1,
 * for p = infinity the line t = 1.
 */
export function youngScene(state, width) {
  const p = state.params.p;
  const q = hw.conjugate(p);
  const [a, b] = state.at.corner;
  const axes = hw.equalAxes({ x0: 0, x1: 2.1, y0: 0, y1: 2.1 }, width, squareAspect(width), 'origin');
  const data = { ...axes, xName: 't', yName: 's', polygons: [], lines: [], curves: [], markers: [], texts: [] };
  if (p === 1) {
    data.lines.push({ a: 1, b: 0, along: 'x', color: 6, width: 2, part: 'curve' });
    data.polygons.push({ points: [[0, 0], [a, 0], [a, 1], [0, 1]], color: 0, alpha: 0.28, part: 'left' });
  } else if (p === Infinity) {
    data.lines.push({ a: 1, b: 0, along: 'y', color: 6, width: 2, part: 'curve' });
    data.polygons.push({ points: [[0, 0], [1, 0], [1, b], [0, b]], color: 2, alpha: 0.28, part: 'right' });
  } else {
    const f = (t) => t ** (p - 1);
    const g = (s) => s ** (q - 1);
    data.curves.push({ points: hw.curvePoints(f, 0, axes.x1, 240), color: 6, width: 2, part: 'curve' });
    if (a > 0) data.polygons.push({ points: [[0, 0], ...hw.curvePoints(f, 0, a, 120), [a, 0]], color: 0, alpha: 0.28, part: 'left' });
    if (b > 0) data.polygons.push({ points: [[0, 0], ...hw.curvePoints(g, 0, b, 120).map(([s, t]) => [t, s]), [0, b]], color: 2, alpha: 0.28, part: 'right' });
  }
  data.polygons.push({ points: [[0, 0], [a, 0], [a, b], [0, b]], fill: false, stroke: 1, width: 2, dashed: true, part: 'rectangle' });
  data.markers.push({ x: a, y: b, color: 1, radius: 6 });
  data.texts.push({ x: a, y: b, text: '(a, b)', color: 1, bold: true, dx: 9, dy: -9 });
  return data;
}

/** A point of the plane brought onto the unit sphere of l^p along its direction (null for the origin). */
const onSphere = (x, y, p) => {
  const r = hw.pNorm([x, y], p);
  return r > 0 ? [x / r, y / r] : null;
};

/** The handles of the box of the balls: x on the sphere of l^p, y on the sphere of l^q. */
export function ballsHandles(p) {
  const q = hw.conjugate(p);
  const dir = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const x = onSphere(...dir(BALLS_START.x), p);
  const y = onSphere(...dir(BALLS_START.y), q);
  return [
    { id: 'x', x: x[0], y: x[1], part: 'x' },
    { id: 'y', x: y[0], y: y[1], part: 'y' },
  ];
}

/** The rule of the balls: x stays on the sphere of l^p, y on the sphere of l^q, and near y* (the dual of x) y sits on it. */
export function ballsConstrain(id, x, y, state, magnet) {
  const p = state.params.p;
  if (id === 'x') return onSphere(x, y, p);
  const s = onSphere(x, y, hw.conjugate(p));
  if (!s) return null;
  const star = hw.dualVector(state.at.x, p);
  if (Math.hypot(s[0] - star[0], s[1] - star[1]) <= magnet) return [star[0], star[1]];
  return s;
}

/**
 * The two unit spheres in the plane: of l^p (part 'ballP', with its ball)
 * and of l^q (part 'ballQ', dashed); x and y on them (parts 'x' and 'y');
 * y*, the dual of x, with the line y*.z = 1 that touches the ball of l^p in
 * x and leaves it all on one side (part 'dual'): that is Hölder, x.y <= 1
 * for every y of the sphere of l^q, with equality at y*.
 */
export function ballsScene(state, width) {
  const { p, names = { x: '1', y: '2' } } = state.params;
  const q = hw.conjugate(p);
  const x = state.at.x;
  const y = state.at.y;
  const star = hw.dualVector(x, p);
  const axes = hw.equalAxes({ x0: -1.45, x1: 1.45, y0: -1.45, y1: 1.45 }, width, squareAspect(width));
  const tangent = Math.abs(star[1]) >= Math.abs(star[0]) ? { a: 1 / star[1], b: -star[0] / star[1], along: 'x' } : { a: 1 / star[0], b: -star[1] / star[0], along: 'y' };
  return {
    ...axes,
    xName: names.x,
    yName: names.y,
    polygons: [
      { points: hw.unitSphere(p), color: 0, alpha: 0.1, stroke: 0, width: 2, part: 'ballP' },
      { points: hw.unitSphere(q), fill: false, stroke: 2, width: 1.8, dashed: true, part: 'ballQ' },
    ],
    lines: [{ ...tangent, color: 3, dashed: true, width: 1.4, part: 'dual' }],
    arrows: [
      { from: [0, 0], to: [x[0], x[1]], color: 0, width: 2.2, part: 'x' },
      { from: [0, 0], to: [y[0], y[1]], color: 2, width: 2.2, part: 'y' },
    ],
    markers: [
      { x: star[0], y: star[1], color: 3, radius: 5, part: 'dual' },
      { x: y[0], y: y[1], color: 2, radius: 4.5, part: 'y' },
      { x: x[0], y: x[1], color: 0, radius: 4.5, part: 'x' },
    ],
    texts: [
      { x: x[0], y: x[1], text: 'x', color: 0, bold: true, dx: 9, dy: -9, part: 'x' },
      { x: y[0], y: y[1], text: 'y', color: 2, bold: true, dx: 9, dy: -9, part: 'y' },
      { x: star[0], y: star[1], text: 'y*', color: 3, dx: 9, dy: 16, part: 'dual' },
    ],
  };
}

// --- Prova: l'attacco peggiore a un IDS ---

/** The box as it opens: indices of hw.ATTACK_PS and hw.ATTACK_EPS. */
export const ATTACK_START = Object.freeze({ p: hw.ATTACK_PS.indexOf(hw.ATTACK_DEFAULT.p), eps: hw.ATTACK_EPS.indexOf(hw.ATTACK_DEFAULT.eps) });

let attackCache = null;

/** The plane of the attack: the detector of the two columns, the records grouped by class on a grid of fiftieths (part 'normal' and part 'attacks'), the box of the axes and the record the box opens on. */
export function attackPlane() {
  if (attackCache) return attackCache;
  const det = hw.linearDetector(hw.DETECTOR_PAIR);
  const [f1, f2] = det.features;
  const fifty = (v) => Math.round(v * 50) / 50;
  const groups = [0, 1].map((cls) => {
    const xs = [];
    const ys = [];
    for (let i = 0; i < det.n; i++) {
      if (det.label[i] !== cls) continue;
      xs.push(fifty(f1.z[i]));
      ys.push(fifty(f2.z[i]));
    }
    return hw.groupPoints(xs, ys);
  });
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < det.n; i++) {
    x0 = Math.min(x0, f1.z[i]);
    x1 = Math.max(x1, f1.z[i]);
    y0 = Math.min(y0, f2.z[i]);
    y1 = Math.max(y1, f2.z[i]);
  }
  const pad = 0.25;
  attackCache = { det, groups, box: { x0: x0 - pad, x1: x1 + pad, y0: y0 - pad, y1: y1 + pad }, start: hw.attackStart() };
  return attackCache;
}

/** The handle of the box: the record the attacker starts from. */
export function attackHandles() {
  const { start } = attackPlane();
  return [{ id: 'record', x: hundredths(start.z[0]), y: hundredths(start.z[1]) }];
}

/** The record moves anywhere in the box, in hundredths of a standard deviation. */
export function attackConstrain(id, x, y) {
  const { box } = attackPlane();
  return [hundredths(clampTo(x, box.x0, box.x1)), hundredths(clampTo(y, box.y0, box.y1))];
}

/** What the box computes for the record z0: its score, the drop eps ||w||_q of the worst move, the landing point and whether it passes; the distance s/||w||_q. */
export function attackFacts(z0, p, eps) {
  const { det } = attackPlane();
  const move = hw.worstAttack(det.w, p, eps);
  const score = det.b + det.w[0] * z0[0] + det.w[1] * z0[1];
  const land = [z0[0] + move.delta[0], z0[1] + move.delta[1]];
  const after = score - move.drop;
  return { z: z0, p, q: move.q, eps, score, normW: move.normW, drop: move.drop, delta: move.delta, land, after, alarm: score > 0, evades: score > 0 && after <= 0, distance: score / move.normW };
}

/**
 * The plane of the attack: the records (normal and attacks), the
 * threshold s(z) = 0 of the detector (part 'boundary'), the strip of the
 * alarms that a move of size eps undoes, 0 < s <= eps ||w||_q (part
 * 'strip'), the ball of l^p of radius eps around the record (part 'ball'),
 * and the worst move delta* with the landing point (part 'move').
 */
export function attackScene(state, width) {
  const { det, groups, box } = attackPlane();
  const { p, eps } = state.params;
  const names = state.params.names || { x: 'z1', y: 'z2' };
  const z0 = state.at.record;
  const a = attackFacts(z0, p, eps);
  const axes = hw.equalAxes(box, width, width < 520 ? 0.95 : 0.66);
  const level = (s) => ({ a: (s - det.b) / det.w[1], b: -det.w[0] / det.w[1] });
  const L0 = level(0);
  const L1 = level(a.drop);
  const on = (L, x) => L.a + L.b * x;
  return {
    ...axes,
    xName: names.x,
    yName: names.y,
    points: [
      { xs: groups[0].xs, ys: groups[0].ys, weights: groups[0].weights, color: 2, alpha: 0.4, part: 'normal' },
      { xs: groups[1].xs, ys: groups[1].ys, weights: groups[1].weights, color: 1, alpha: 0.4, part: 'attacks' },
    ],
    polygons: [
      { points: [[axes.x0, on(L0, axes.x0)], [axes.x1, on(L0, axes.x1)], [axes.x1, on(L1, axes.x1)], [axes.x0, on(L1, axes.x0)]], color: 3, alpha: 0.16, part: 'strip' },
      { points: hw.unitSphere(p, 120).map(([u, v]) => [z0[0] + eps * u, z0[1] + eps * v]), color: 4, alpha: 0.12, stroke: 4, width: 1.6, part: 'ball' },
    ],
    lines: [
      { a: L0.a, b: L0.b, along: 'x', color: 'text', width: 1.8, part: 'boundary' },
      { a: L1.a, b: L1.b, along: 'x', color: 3, dashed: true, width: 1.2, part: 'strip' },
    ],
    arrows: eps > 0 ? [{ from: z0, to: a.land, color: 4, width: 2.4, part: 'move' }] : [],
    markers: [
      { x: a.land[0], y: a.land[1], color: a.evades ? 2 : 4, radius: 4.5, part: 'move' },
      { x: z0[0], y: z0[1], color: 'highlight', radius: 6.5 },
    ],
  };
}

let evasionCache = null;

/** The share of the detected attacks that the worst move undoes, for the three norms, with the detector of two columns (pair) and of fourteen (full). */
export function evasionCurves() {
  if (!evasionCache) {
    const pair = hw.linearDetector(hw.DETECTOR_PAIR);
    const full = hw.fullDetector();
    evasionCache = { pair: hw.ATTACK_PS.map((p) => hw.evasion(pair, p)), full: hw.ATTACK_PS.map((p) => hw.evasion(full, p)), detectors: { pair, full } };
  }
  return evasionCache;
}

/** The shares against eps: the detector of two columns solid (series 0 to 2: p = infinity, 2, 1), of fourteen dashed (series 3 to 5). */
export function evasionData(curves, decimal = '.') {
  return {
    x: hw.ATTACK_EPS.slice(),
    xMin: 0,
    xMax: 3,
    xTicks: [0, 0.5, 1, 1.5, 2, 2.5, 3],
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [...curves.pair.map((e, i) => ({ values: e.shares, colorIndex: i })), ...curves.full.map((e, i) => ({ values: e.shares, colorIndex: i, dashed: true }))],
  };
}

/** The handle of the chart of the shares: eps, the same as the slider. */
export const epsHandles = (eps, F) => [{ id: 'eps', axis: 'x', value: eps, values: hw.ATTACK_EPS, label: `ε = ${F.plain(eps)}` }];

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
  vectors: (text) => [
    { label: text.legends.vectorX, color: 0, parts: ['x'] },
    { label: text.legends.vectorY, color: 4, parts: ['y'] },
    { label: text.legends.projection, color: 2, parts: ['projection'] },
    { label: text.legends.residualZ, color: 1, dashed: true, parts: ['residual'] },
    { label: text.legends.span, color: 6, dashed: true, parts: ['span'] },
    { label: text.legends.parallelogram, color: 3, box: true, parts: ['parallelogram'] },
    { label: text.legends.angle, color: 1, parts: ['angle'] },
  ],
  schwarzParabola: (text) => [
    { label: text.legends.qCurve, color: 0, parts: ['curve'] },
    { label: text.legends.qMinimum, paletteKey: 'highlight', box: true, parts: ['minimum'] },
    { label: text.legends.qStart, color: 4, box: true, parts: ['start'] },
    { label: text.legends.zero, color: 6, parts: ['zero'] },
  ],
  rLaw: (text, n) => [
    { label: text.legends.rBars(n), color: 0, box: true, parts: ['bars'] },
    { label: text.legends.rDensity(n), color: 2, parts: ['curve'] },
    { label: text.legends.rNormal(n), color: 3, dashed: true, parts: ['normal'] },
  ],
  triangles: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.line, color: 1, parts: ['line'] },
    { label: text.legends.triangles, color: 3, box: true, parts: ['triangles'] },
    { label: text.legends.largest, color: 1, parts: ['largest'] },
    { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
  ],
  powerMeans: (text) => hw.MEAN_COLUMNS.map((c, i) => ({ label: text.legends.meanColumn(c), color: [0, 1, 2, 4][i], parts: [`series:${i}`] })),
  holder: (text) => [
    { label: text.legends.holderPair, color: 0, parts: ['series:0'] },
    { label: text.legends.holderPartner, color: 2, dashed: true, parts: ['series:1'] },
    { label: text.legends.holderBound, color: 6, dashed: true, parts: ['series:2'] },
  ],
  young: (text) => [
    { label: text.legends.youngCurve, color: 6, parts: ['curve'] },
    { label: text.legends.youngLeft, color: 0, box: true, parts: ['left'] },
    { label: text.legends.youngRight, color: 2, box: true, parts: ['right'] },
    { label: text.legends.youngRectangle, color: 1, dashed: true, parts: ['rectangle'] },
  ],
  balls: (text) => [
    { label: text.legends.ballP, color: 0, parts: ['ballP'] },
    { label: text.legends.ballQ, color: 2, dashed: true, parts: ['ballQ'] },
    { label: text.legends.vectorX, color: 0, box: true, parts: ['x'] },
    { label: text.legends.vectorY, color: 2, box: true, parts: ['y'] },
    { label: text.legends.dual, color: 3, dashed: true, parts: ['dual'] },
  ],
  attack: (text) => [
    { label: text.legends.normalRecords, color: 2, box: true, parts: ['normal'] },
    { label: text.legends.attackRecords, color: 1, box: true, parts: ['attacks'] },
    { label: text.legends.boundary, paletteKey: 'text', parts: ['boundary'] },
    { label: text.legends.strip, color: 3, box: true, parts: ['strip'] },
    { label: text.legends.ball, color: 4, box: true, parts: ['ball'] },
    { label: text.legends.move, color: 4, parts: ['move'] },
  ],
  evasion: (text) => [
    ...hw.ATTACK_PS.map((p, i) => ({ label: text.legends.evasionPair(p), color: i, parts: [`series:${i}`] })),
    ...hw.ATTACK_PS.map((p, i) => ({ label: text.legends.evasionFull(p), color: i, dashed: true, parts: [`series:${i + 3}`] })),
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
  /** The parabola q(t): a value of the curve, its minimum, its value at t = 0. */
  schwarzParabola: (f, T) => (hit) => {
    if (hit.kind === 'marker') return hit.index === 0 ? T.qStart(f.xx) : T.qMinimum(f.t, f.least);
    if (hit.set !== 0) return null;
    const t = f.t - 2 + hit.index / 20;
    return T.qAt(t, f.at(t));
  },
  /** The power means at p, one value per column shown. */
  powerMeans: (curves, T) => (hit, hidden = []) => {
    const parts = curves.map((c, k) => (seriesOn(hidden, k) ? T.meanPart(c.name, c.ratios[hit.index]) : null)).filter(Boolean);
    return T.means(hw.MEAN_PS[hit.index], parts);
  },
  /** Hölder's ratio at theta = 1/p, for the pair and for the partner. */
  holder: (curves, T) => (hit, hidden = []) => {
    const theta = hw.THETAS[hit.index];
    return T.holderAt(theta, hw.thetaP(theta), seriesOn(hidden, 0) ? curves.data[hit.index] : null, seriesOn(hidden, 1) ? curves.partner[hit.index] : null, curves.p0);
  },
  /** The shares of the attacks undone at eps, by norm and by detector. */
  evasion: (curves, T) => (hit, hidden = []) => {
    const parts = [];
    curves.pair.forEach((e, i) => {
      if (seriesOn(hidden, i)) parts.push(T.evasionPart(e.p, false, e.shares[hit.index]));
    });
    curves.full.forEach((e, i) => {
      if (seriesOn(hidden, i + 3)) parts.push(T.evasionPart(e.p, true, e.shares[hit.index]));
    });
    return T.evasion(hw.ATTACK_EPS[hit.index], parts);
  },
  /** A dot of the plane of the attack: how many records of that class it stands for, and their score. */
  attackPoint: (T) => (hit) => {
    if (!(hit.set === 0 || hit.set === 1)) return null;
    const { groups, det } = attackPlane();
    const g = groups[hit.set];
    const z = [g.xs[hit.index], g.ys[hit.index]];
    return T.record(hit.set === 1, g.weights[hit.index], z, det.b + det.w[0] * z[0] + det.w[1] * z[1]);
  },
};

// ---------------------------------------------------------------------------
// Tabelle legate ai grafici
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
export const LINKED_TABLES = Object.freeze({
  distances: 'hw9-distances-table',
  degrees: 'hw9-degrees-table',
  holder: 'hw9-holder-table',
});

const tableById = (id) => () => document.getElementById(id);

export const links = {
  /** The distances of the grid: a row is a value of p, the same point of the chart. */
  distances: Object.freeze({ table: tableById(LINKED_TABLES.distances), row: (hit) => hit.index, point: (row) => row }),
  /** The degrees: a row is a degree, the same point of the chart. */
  degrees: Object.freeze({ table: tableById(LINKED_TABLES.degrees), row: (hit) => hit.index, point: (row) => row }),
  /** Hölder: a row is an exponent p, the point theta = 1/p of the chart. */
  holder: Object.freeze({
    table: tableById(LINKED_TABLES.holder),
    row: (hit) => hw.HOLDER_TABLE_PS.findIndex((p) => hw.THETAS[hit.index] === (p === Infinity ? 0 : 1 / p)),
    point: (row) => hw.THETAS.indexOf(hw.HOLDER_TABLE_PS[row] === Infinity ? 0 : 1 / hw.HOLDER_TABLE_PS[row]),
  }),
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
export function testRows({ path, reps, k, superposition, repeats, thin, lab, lilliefors, rLaw, model, label, equality }) {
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
  if (rLaw) add('rLaw', 'D', rLaw.ks.D, rLaw.ks.p, rLaw.ks.log10p, 'accept', { n: rLaw.n });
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

/** The facts of 1.8 to 1.10 that the texts quote, computed once (a few tenths of a second, after the first drawing): the pair of NSL-KDD as two vectors, Anscombe's triangles, the detectors. */
export function inequalityFacts() {
  const { xs, ys, weights } = hw.holderPair();
  const cs = hw.holderSides(xs, ys, 2, weights);
  const m = hw.bivariate(hw.inequalityColumn(hw.HOLDER_PAIR[0]), hw.inequalityColumn(hw.HOLDER_PAIR[1]));
  const ev = evasionCurves();
  const at = (e, eps) => e.at(eps);
  return {
    n: m.n,
    dot: cs.dot,
    normX: cs.normX,
    normY: cs.normY,
    cosine: cs.ratio,
    r: m.r,
    anscombe: anscombeTriangles(),
    detectors: ev.detectors,
    pair: ev.pair.map((e) => ({ p: e.p, normW: e.normW, median: e.median, half: at(e, 0.5), one: at(e, 1) })),
    full: ev.full.map((e) => ({ p: e.p, normW: e.normW, median: e.median, half: at(e, 0.5), one: at(e, 1) })),
  };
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
