// src/pages/statistics/hw8/view.js
// La logica di presentazione dell'Homework #8, comune alla pagina del sito e
// al programma scaricabile: le sezioni e il loro indice, la scelta del
// dataset e i nomi delle variabili, i dati dei grafici, le legende a
// pulsanti, le etichette sotto il puntatore, i legami fra grafici e tabelle,
// le righe del riepilogo dei test. I calcoli sono in homework8.js, le parole
// in texts.js.
import * as hw from './homework8.js';

/** The sections of the page, in order, with the level of their title: the index of the page and of the program is built from here. */
export const SECTIONS = [
  { id: 'hw8-assignment', key: 'assignment', level: 0 },
  { id: 'hw8-correlation', key: 'correlation', level: 0 },
  { id: 'hw8-dataset', key: 'dataset', level: 1 },
  { id: 'hw8-try-points', key: 'tryPoints', level: 2 },
  { id: 'hw8-covariance', key: 'covariance', level: 1 },
  { id: 'hw8-geometry', key: 'geometry', level: 1 },
  { id: 'hw8-limits', key: 'limits', level: 1 },
  { id: 'hw8-sampling', key: 'sampling', level: 1 },
  { id: 'hw8-try-sampling', key: 'trySampling', level: 2 },
  { id: 'hw8-ranks', key: 'ranks', level: 1 },
  { id: 'hw8-numerics', key: 'numerics', level: 1 },
  { id: 'hw8-regression', key: 'regression', level: 0 },
  { id: 'hw8-problem', key: 'problem', level: 1 },
  { id: 'hw8-solution', key: 'solution', level: 1 },
  { id: 'hw8-try-line', key: 'tryLine', level: 2 },
  { id: 'hw8-lines', key: 'lines', level: 1 },
  { id: 'hw8-try-rho', key: 'tryRho', level: 2 },
  { id: 'hw8-geometric', key: 'geometric', level: 1 },
  { id: 'hw8-explained', key: 'explained', level: 1 },
  { id: 'hw8-inference', key: 'inference', level: 1 },
  { id: 'hw8-mean', key: 'mean', level: 1 },
  { id: 'hw8-security', key: 'security', level: 0 },
  { id: 'hw8-nslkdd', key: 'nslkdd', level: 1 },
  { id: 'hw8-cpa', key: 'cpa', level: 1 },
  { id: 'hw8-try-cpa', key: 'tryCpa', level: 2 },
  { id: 'hw8-defences', key: 'defences', level: 1 },
  { id: 'hw8-checks', key: 'checks', level: 0 },
  { id: 'hw8-tests', key: 'tests', level: 0 },
  { id: 'hw8-history', key: 'history', level: 0 },
  { id: 'hw8-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index: the sections with their titles in the current language. */
export const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

// ---------------------------------------------------------------------------
// Il dataset scelto
// ---------------------------------------------------------------------------

/** The choice of the page as it opens: two variables of NSL-KDD in logarithms; the other sources keep their settings. */
export const DATA_DEFAULT = Object.freeze({
  source: 'nslkdd',
  rho: hw.RHOS.indexOf(hw.SIM_DEFAULT.rho),
  n: hw.SIM_SIZES.indexOf(hw.SIM_DEFAULT.n),
  draw: 0,
  x: hw.DEFAULT_NSL.x,
  y: hw.DEFAULT_NSL.y,
  cls: hw.DEFAULT_NSL.cls,
  transform: hw.DEFAULT_NSL.transform,
  set: 0,
});

/** The description of the dataset for hw.datasetPoints, from the choice of the page and the reader's points. */
export function datasetChoice(choice, yours) {
  switch (choice.source) {
    case 'simulated':
      return { source: 'simulated', rho: hw.RHOS[choice.rho], n: hw.SIM_SIZES[choice.n], seed: hw.DEFAULT_SEED, draw: choice.draw };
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
  if (choice.source === 'simulated') return N.simulatedLabel(hw.SIM_SIZES[choice.n], hw.RHOS[choice.rho]);
  if (choice.source === 'yours') return N.yoursLabel;
  if (choice.source === 'anscombe') return N.anscombeLabel(['I', 'II', 'III', 'IV'][choice.set]);
  if (choice.source === 'galton') return N.galtonLabel;
  return N.nslLabel(choice.cls === 'all' ? N.allClasses : N.classes[choice.cls]);
}

// ---------------------------------------------------------------------------
// I dati dei grafici
// ---------------------------------------------------------------------------

/** Above this many points the residuals are not drawn: they would cover everything. */
export const RESIDUALS_LIMIT = 2500;
export const drawsResiduals = (points) => points.xs.length <= RESIDUALS_LIMIT;

const residualSegments = (xs, ys, a, b) => {
  const list = new Float64Array(4 * xs.length);
  for (let i = 0; i < xs.length; i++) list.set([xs[i], ys[i], xs[i], a + b * xs[i]], 4 * i);
  return list;
};

/**
 * The scatter of a dataset, drawn by hw.drawPlane: the points (equal ones
 * once, larger when they are many), the line of Y on X, the line of X on Y
 * (dashed), the centre (mx, my), and on request the quadrants and the
 * residuals. `groups` says which points each dot stands for (the label).
 */
export function scatterData(points, m, names, { both = true, lines = true, residuals = false, quadrants = false, decimal = '.' } = {}) {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys);
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
    lines: [],
    markers: [{ x: m.meanX, y: m.meanY, color: 'text', radius: 4.5, part: 'centre' }],
  };
  if (quadrants) data.quadrants = { x: m.meanX, y: m.meanY, part: 'quadrants' };
  if (lines && m.byx !== null) data.lines.push({ a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' });
  if (both && m.bxy !== null) data.lines.push({ a: m.axy, b: m.bxy, along: 'y', color: 2, dashed: true, part: 'xy' });
  if (residuals && m.byx !== null && drawsResiduals(points)) data.segments = [{ list: residualSegments(points.xs, points.ys, m.ayx, m.byx), part: 'residuals' }];
  return { data, groups };
}

/** The four sets of Anscombe on the same axes, each with its line of Y on X. */
export function anscombeData(decimal = '.') {
  return [0, 1, 2, 3].map((k) => {
    const pts = hw.anscombeSet(k);
    const m = hw.bivariate(pts.xs, pts.ys);
    return {
      m,
      data: {
        x0: 2,
        x1: 21,
        y0: 2,
        y1: 14,
        xTicks: [5, 10, 15, 20],
        yTicks: [4, 8, 12],
        aspect: 0.75,
        decimal,
        points: [{ xs: pts.xs, ys: pts.ys, part: 'points', size: 4 }],
        lines: [{ a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' }],
      },
    };
  });
}

/**
 * The line of "Try it: move the line" is kept as its values, the slope b and
 * the height c at the centre (the intercept is a = c - b mx); the sliders
 * move on grids that contain the start and the minimum exactly: b in steps
 * of a fortieth of |byx| (of a quarter of sy/sx when byx is near 0), from
 * -2.5 to 2.5 times it, so that b = 0 and b = byx are on the grid; c in
 * steps of sy/20 around my, within 2.5 sy.
 */
export const LINE_B_STEPS = 200;
export const LINE_C_STEPS = 100;
const lineUnit = (m) => (Math.abs(m.byx) > 0.05 * (m.sdY / m.sdX) ? Math.abs(m.byx) : m.sdY / m.sdX / 4);
export const lineB = (m, k) => (lineUnit(m) * (k - LINE_B_STEPS / 2)) / 40;
export const lineC = (m, k) => m.meanY + (m.sdY * (k - LINE_C_STEPS / 2)) / 20;
export const lineIndexB = (m, b) => Math.max(0, Math.min(LINE_B_STEPS, Math.round((40 * b) / lineUnit(m)) + LINE_B_STEPS / 2));
export const lineIndexC = (m, c) => Math.max(0, Math.min(LINE_C_STEPS, Math.round((20 * (c - m.meanY)) / m.sdY) + LINE_C_STEPS / 2));
/** The line from its two values. */
export const lineOf = (m, b, c) => ({ b, c, a: c - b * m.meanX });
/** The line as the section opens: horizontal through my (b = 0), where F = Syy. */
export const lineStart = (m) => lineOf(m, 0, m.meanY);
/** The line of least squares: b = byx, c = my. */
export const lineBest = (m) => lineOf(m, m.byx, m.meanY);

/** The data with the reader's line y = a + b x and its residuals, and the line of least squares dashed for comparison. */
export function lineData(points, m, line, names, decimal = '.') {
  const { data, groups } = scatterData(points, m, names, { both: false, lines: false, decimal });
  data.lines = [
    { a: line.a, b: line.b, along: 'x', color: 'highlight', part: 'line' },
    { a: m.ayx, b: m.byx, along: 'x', color: 1, dashed: true, width: 1.5, part: 'best' },
  ];
  if (drawsResiduals(points)) data.segments = [{ list: residualSegments(points.xs, points.ys, line.a, line.b), part: 'residuals', color: 'highlight', alpha: 0.55 }];
  data.markers = [];
  return { data, groups };
}

/**
 * The plane of the parameters: the level curves of F (ellipses around the
 * minimum), the one through the reader's line, the minimum and the
 * reader's (a, b). With `centred` the horizontal axis is the height at the
 * centre, a' = a + b mx, and the ellipses stand straight.
 */
export function functionalData(m, line, { centred = false, decimal = '.', names = { a: 'a', b: 'b' } } = {}) {
  const levels = hw.functionalLevels(m);
  const current = hw.functionalParts(m, line.a, line.b).total;
  const curves = levels.map((v) => ({ points: hw.ellipsePoints(m, v, { centred }), color: 6, width: 1.2, part: 'levels' }));
  curves.push({ points: hw.ellipsePoints(m, current, { centred }), color: 'highlight', dashed: true, width: 1.5, part: 'current' });
  const here = centred ? [line.c, line.b] : [line.a, line.b];
  const best = centred ? [m.meanY, m.byx] : [m.ayx, m.byx];
  const all = curves.flatMap((c) => c.points).concat([here, best]);
  const axes = hw.planeAxes(all.map((p) => p[0]), all.map((p) => p[1]), { pad: 0.08 });
  return {
    ...axes,
    xName: centred ? names.centred : names.a,
    yName: names.b,
    decimal,
    curves,
    markers: [
      { x: best[0], y: best[1], color: 1, radius: 5.5, part: 'minimum' },
      { x: here[0], y: here[1], color: 'highlight', radius: 5.5, part: 'here' },
    ],
  };
}

/** The sample of "Try it: from -1 to 1": 500 points with the correlation of the slider, both lines and the diagonal. */
export const RHO_POINTS = 500;
export function rhoData(rhoIndex, decimal = '.') {
  const rho = hw.RHOS[rhoIndex];
  const pts = hw.bivariateNormal(RHO_POINTS, rho, hw.DEFAULT_SEED, 0);
  const m = hw.bivariate(pts.xs, pts.ys);
  const data = {
    x0: -4,
    x1: 4,
    y0: -4,
    y1: 4,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [-4, -2, 0, 2, 4],
    aspect: 0.75,
    decimal,
    points: [{ xs: pts.xs, ys: pts.ys, part: 'points' }],
    lines: [{ a: 0, b: 1, along: 'x', color: 6, dashed: true, width: 1, part: 'diagonal' }],
    markers: [{ x: m.meanX, y: m.meanY, color: 'text', radius: 4, part: 'centre' }],
  };
  if (m.byx !== null) data.lines.push({ a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' });
  if (m.bxy !== null) data.lines.push({ a: m.axy, b: m.bxy, along: 'y', color: 2, dashed: true, part: 'xy' });
  return { rho, m, data, points: pts };
}

/** The residuals e_i = y_i - ayx - byx x_i against x_i, with the line at 0. */
export function residualData(points, m, names, decimal = '.') {
  const e = Float64Array.from(points.xs, (x, i) => points.ys[i] - m.ayx - m.byx * x);
  const groups = hw.groupPoints(points.xs, e);
  const axes = hw.planeAxes(points.xs, e);
  return {
    groups,
    data: {
      ...axes,
      xName: names.x,
      yName: names.residual,
      decimal,
      points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
      lines: [{ a: 0, b: 0, along: 'x', color: 1, part: 'zero' }],
    },
  };
}

/** Galton's children against their mid-parents: the two lines, the diagonal (children as tall as their parents) and the centre. */
export function galtonData(names, decimal = '.') {
  const pts = hw.galtonData();
  const m = hw.bivariate(pts.xs, pts.ys);
  const groups = hw.groupPoints(pts.xs, pts.ys);
  return {
    m,
    groups,
    data: {
      x0: 60,
      x1: 76,
      y0: 60,
      y1: 76,
      xTicks: [60, 64, 68, 72, 76],
      yTicks: [60, 64, 68, 72, 76],
      aspect: 0.75,
      xName: names.parent,
      yName: names.child,
      decimal,
      points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights, part: 'points', size: 2.2 }],
      lines: [
        { a: 0, b: 1, along: 'x', color: 6, dashed: true, width: 1, part: 'diagonal' },
        { a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' },
        { a: m.axy, b: m.bxy, along: 'y', color: 2, dashed: true, part: 'xy' },
      ],
      markers: [{ x: m.meanX, y: m.meanY, color: 'text', radius: 4.5, part: 'centre' }],
    },
  };
}

/** The hosts of the regression towards the mean: the selected ones in another colour, the diagonal, the line, and where the selected are on day 1 and on day 2. */
export function meanData(result, decimal = '.') {
  const m = result.model;
  return {
    x0: -4,
    x1: 4.5,
    y0: -4,
    y1: 4.5,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [-4, -2, 0, 2, 4],
    aspect: 0.75,
    decimal,
    points: [{ xs: result.xs, ys: result.ys, flags: result.selected, part: 'points', flagColor: 'highlight' }],
    lines: [
      { a: 0, b: 1, along: 'x', color: 6, dashed: true, width: 1, part: 'diagonal' },
      { a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' },
    ],
    markers: [
      { x: result.meanX, y: result.meanX, color: 6, radius: 6, part: 'day1' },
      { x: result.meanX, y: result.meanY, color: 3, radius: 6, part: 'day2' },
    ],
  };
}

/** The correlation matrix of NSL-KDD for drawHeatmap. */
export const heatmapData = (matrix, decimal = '.') => ({ labels: hw.NSL_VARIABLES, values: matrix, decimal });

/** The 256 correlations of an attack for drawBars, with the line beyond which a correlation is not noise at the level 10^-4. */
export function barsData(attack, decimal = '.') {
  const top = Math.max(0.05, ...Array.from(attack.r, Math.abs)) * 1.12;
  const band = Math.tanh(hw.normalQuantile(1 - 1e-4) / Math.sqrt(attack.N - 3));
  return { values: attack.r, accent: attack.right, second: attack.ghost, band, yMin: -top, yMax: top, yTicks: hw.niceTicks(-top, top, 5), xTicks: [0, 50, 100, 150, 200, 250], decimal };
}

/** The attack as the traces grow: the correlation of the right key, the largest wrong one and the threshold of the noise, on a logarithmic axis of the traces. */
export function evolutionData(rows, decimal = '.') {
  const x = rows.map((r) => r.N);
  const z = hw.normalQuantile(1 - 1e-4);
  const threshold = x.map((n) => Math.tanh(z / Math.sqrt(n - 3)));
  const all = rows.flatMap((r) => [r.right, r.wrong]).concat(threshold);
  const yMax = Math.min(1, Math.max(...all) * 1.1);
  const yMin = Math.max(-1, Math.min(0, ...all) * 1.1);
  return {
    x,
    logX: true,
    xTicks: hw.axisTicks(x[0], x[x.length - 1], true),
    yMin,
    yMax,
    yTicks: hw.niceTicks(yMin, yMax, 5),
    decimal,
    series: [
      { values: rows.map((r) => r.right), colorIndex: 1 },
      { values: rows.map((r) => r.wrong), colorIndex: 3 },
      { values: threshold, colorIndex: 6, dashed: true },
    ],
  };
}

// ---------------------------------------------------------------------------
// Le legende: ogni voce { label, color | paletteKey, dashed?, box?, parts }
// e' un pulsante che nasconde le sue parti del disegno (`hidden` dei dati)
// ---------------------------------------------------------------------------

export const legends = {
  scatter: (text, { both = true, residuals = false } = {}) =>
    [
      { label: text.legends.points, color: 0, box: true, parts: ['points'] },
      { label: text.legends.yx, color: 1, parts: ['yx'] },
      both && { label: text.legends.xy, color: 2, dashed: true, parts: ['xy'] },
      { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
      residuals && { label: text.legends.residuals, color: 6, parts: ['residuals'] },
    ].filter(Boolean),
  quadrants: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.quadrants, color: 1, box: true, parts: ['quadrants'] },
    { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
  ],
  anscombe: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.yx, color: 1, parts: ['yx'] },
  ],
  sampling: (text) => [
    { label: text.legends.simulated, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.exact, color: 2, parts: ['curve'] },
    { label: text.legends.fisher, color: 3, dashed: true, parts: ['fisher'] },
    { label: text.legends.rho, paletteKey: 'reference', dashed: true, parts: ['marker'] },
  ],
  // the residuals last: where there are too many to draw them, the other items keep their places
  line: (text, { residuals = true } = {}) =>
    [
      { label: text.legends.points, color: 0, box: true, parts: ['points'] },
      { label: text.legends.yourLine, paletteKey: 'highlight', parts: ['line'] },
      { label: text.legends.best, color: 1, dashed: true, parts: ['best'] },
      residuals && { label: text.legends.yourResiduals, paletteKey: 'highlight', box: true, parts: ['residuals'] },
    ].filter(Boolean),
  functional: (text) => [
    { label: text.legends.levels, color: 6, parts: ['levels'] },
    { label: text.legends.currentLevel, paletteKey: 'highlight', dashed: true, parts: ['current'] },
    { label: text.legends.minimum, color: 1, box: true, parts: ['minimum'] },
    { label: text.legends.here, paletteKey: 'highlight', box: true, parts: ['here'] },
  ],
  rho: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.yx, color: 1, parts: ['yx'] },
    { label: text.legends.xy, color: 2, dashed: true, parts: ['xy'] },
    { label: text.legends.diagonal, color: 6, dashed: true, parts: ['diagonal'] },
  ],
  residuals: (text) => [
    { label: text.legends.residualPoints, color: 0, box: true, parts: ['points'] },
    { label: text.legends.zero, color: 1, parts: ['zero'] },
  ],
  galton: (text) => [
    { label: text.legends.families, color: 0, box: true, parts: ['points'] },
    { label: text.legends.childOnParent, color: 1, parts: ['yx'] },
    { label: text.legends.parentOnChild, color: 2, dashed: true, parts: ['xy'] },
    { label: text.legends.diagonal, color: 6, dashed: true, parts: ['diagonal'] },
    { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
  ],
  mean: (text) => [
    { label: text.legends.hosts, color: 0, box: true, parts: ['points'] },
    { label: text.legends.diagonal, color: 6, dashed: true, parts: ['diagonal'] },
    { label: text.legends.yx, color: 1, parts: ['yx'] },
    { label: text.legends.day1, color: 6, box: true, parts: ['day1'] },
    { label: text.legends.day2, color: 3, box: true, parts: ['day2'] },
  ],
  bars: (text) => [
    { label: text.legends.rightKey, paletteKey: 'highlight', box: true, parts: ['right'] },
    { label: text.legends.ghostKey, color: 3, box: true, parts: ['ghost'] },
    { label: text.legends.otherKeys, color: 0, box: true, parts: ['others'] },
    { label: text.legends.noise, color: 6, dashed: true, parts: ['band'] },
  ],
  evolution: (text) => [
    { label: text.legends.rightKey, color: 1, parts: ['series:0'] },
    { label: text.legends.bestWrong, color: 3, parts: ['series:1'] },
    { label: text.legends.noise, color: 6, dashed: true, parts: ['series:2'] },
  ],
};

// ---------------------------------------------------------------------------
// Le etichette sotto il puntatore: (hit, hidden) => testo, o null
// ---------------------------------------------------------------------------

const seriesOn = (hidden, i) => !hidden.includes(`series:${i}`);

export const tips = {
  /** A dot of a scatter: its coordinates and how many points it stands for; the centre. */
  scatter: (groups, m, names, T) => (hit) => {
    if (hit.kind === 'marker') return T.centre(m.meanX, m.meanY);
    if (hit.set !== 0) return null;
    return T.point(names, groups.xs[hit.index], groups.ys[hit.index], groups.weights[hit.index]);
  },
  anscombe: (k, T) => (hit) => {
    const pts = hw.anscombeSet(k);
    return hit.set === 0 ? T.point({ x: 'x', y: 'y' }, pts.xs[hit.index], pts.ys[hit.index], 1) : null;
  },
  sampling: (chart, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.samplingBar(b.from, b.to, b.count, b.count / chart.total) : null;
  },
  functional: (m, line, centred, T) => (hit) => {
    if (hit.kind !== 'marker') return null;
    if (hit.index === 0) return T.minimum(m.ayx, m.byx, hw.functionalParts(m, m.ayx, m.byx).total);
    return T.here(line.a, line.b, hw.functionalParts(m, line.a, line.b).total, centred ? line.c : null);
  },
  rho: (points, T) => (hit) => (hit.set === 0 ? T.point({ x: 'X', y: 'Y' }, points.xs[hit.index], points.ys[hit.index], 1) : null),
  residuals: (groups, names, T) => (hit) => (hit.set === 0 ? T.residual(names.x, groups.xs[hit.index], groups.ys[hit.index], groups.weights[hit.index]) : null),
  galton: (groups, m, names, T) => (hit) => {
    if (hit.kind === 'marker') return T.centre(m.meanX, m.meanY);
    return T.family(groups.xs[hit.index], groups.ys[hit.index], groups.weights[hit.index], m.ayx + m.byx * groups.xs[hit.index]);
  },
  mean: (result, T) => (hit) => {
    if (hit.kind === 'marker') return hit.index === 0 ? T.day1(result.meanX) : T.day2(result.meanY, result.predicted);
    return T.host(hit.index + 1, result.xs[hit.index], result.ys[hit.index], !!result.selected[hit.index]);
  },
  heatmap: (matrix, T) => (hit) => {
    const v = matrix[hit.row][hit.col];
    return T.cell(hw.NSL_VARIABLES[hit.row], hw.NSL_VARIABLES[hit.col], v);
  },
  bars: (attack, T) => (hit) => T.guess(hit.index, attack.r[hit.index], attack.slope[hit.index], hit.index === attack.right),
  evolution: (rows, T) => (hit, hidden = []) => {
    const r = rows[hit.index];
    return T.evolution(r.N, seriesOn(hidden, 0) ? r.right : null, seriesOn(hidden, 1) ? r.wrong : null, r.wrongKey, r.rank);
  },
};

// ---------------------------------------------------------------------------
// Tabelle legate ai grafici
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
export const LINKED_TABLES = Object.freeze({
  pairs: 'hw8-pairs-table',
  evolution: 'hw8-evolution-table',
});

const tableById = (id) => () => document.getElementById(id);

export const links = {
  /** The strongest pairs of NSL-KDD: a row is a cell of the matrix (and its mirror), a cell is a row when the pair is in the table. */
  pairs: (pairs) =>
    Object.freeze({
      table: tableById(LINKED_TABLES.pairs),
      row: (hit) => pairs.findIndex((p) => (p.i === hit.row && p.j === hit.col) || (p.i === hit.col && p.j === hit.row)),
      point: (row) => pairs[row].i * hw.NSL_VARIABLES.length + pairs[row].j,
    }),
  evolution: Object.freeze({ table: tableById(LINKED_TABLES.evolution), row: (hit) => hit.index, point: (row) => row }),
};

// ---------------------------------------------------------------------------
// I valori iniziali degli esempi interattivi
// ---------------------------------------------------------------------------

/** "Try it: from -1 to 1" as it opens: rho = 0, the case of the blackboard, the two lines at right angles. */
export const RHO_DEFAULT = hw.RHOS.indexOf(0);

/** The experiment on the law of r as it opens. */
export const SAMPLING_START = Object.freeze({ n: hw.SAMPLING_SIZES.indexOf(hw.SAMPLING_DEFAULT.n), rho: hw.SAMPLING_RHOS.indexOf(hw.SAMPLING_DEFAULT.rho), B: hw.SAMPLING_COUNTS.indexOf(hw.SAMPLING_DEFAULT.B) });

/** How many samples a slice of the experiment runs before the page draws again. */
export const samplingSlice = (n) => Math.max(20, Math.round(20000 / n));

/** The regression towards the mean as it opens. */
export const MEAN_START = hw.MEAN_RHOS.indexOf(hw.MEAN_DEFAULT.rho);

/** The attack as it opens: sigma, the traces (an index of CPA_SIZES), the byte, the target. */
export const CPA_START = Object.freeze({ sigma: hw.CPA_NOISES.indexOf(hw.CPA_DEFAULT.sigma), N: hw.CPA_SIZES.indexOf(hw.CPA_DEFAULT.N), byte: 0, target: hw.CPA_DEFAULT.target });

/** The matrix of NSL-KDD as it opens. */
export const MATRIX_START = Object.freeze({ method: 'pearson', cls: 'all', transform: 'none' });

// ---------------------------------------------------------------------------
// Le tabelle: la media geometrica su tutti i dataset, le correlazioni di
// rango, la cancellazione, il riepilogo dei test
// ---------------------------------------------------------------------------

/** The datasets of the table of 2.4 besides the one chosen: the four of Anscombe, Galton, three pairs of NSL-KDD, a simulated sample with rho = 0. */
export const IDENTITY_DATASETS = Object.freeze([
  { key: 'anscombe1', choice: { source: 'anscombe', set: 0 } },
  { key: 'anscombe2', choice: { source: 'anscombe', set: 1 } },
  { key: 'anscombe3', choice: { source: 'anscombe', set: 2 } },
  { key: 'anscombe4', choice: { source: 'anscombe', set: 3 } },
  { key: 'galton', choice: { source: 'galton' } },
  { key: 'nslBytes', choice: { source: 'nslkdd', x: 'src_bytes', y: 'dst_bytes', cls: 'all', transform: 'none' } },
  { key: 'nslSerror', choice: { source: 'nslkdd', x: 'serror_rate', y: 'srv_serror_rate', cls: 'all', transform: 'none' } },
  { key: 'nslSame', choice: { source: 'nslkdd', x: 'same_srv_rate', y: 'diff_srv_rate', cls: 'all', transform: 'none' } },
  { key: 'simulatedZero', choice: { source: 'simulated', rho: 0, n: 1000, seed: hw.DEFAULT_SEED, draw: 0 } },
  { key: 'simulatedLine', choice: { source: 'simulated', rho: -1, n: 50, seed: hw.DEFAULT_SEED, draw: 0 } },
]);

/** One row of the table of the geometric mean: the two slopes, their geometric mean with the sign, r, the difference in units in the last place, and the exact check. */
export function identityRow(points) {
  const m = hw.bivariate(points.xs, points.ys);
  if (m.r === null) return null;
  const e = hw.exactCheck(points.xs, points.ys);
  return { n: m.n, byx: m.byx, bxy: m.bxy, gm: m.gm, r: m.r, ulps: hw.ulpDistance(m.gm, m.r), exact: e.ok ? e.equal : null, text: e.ok ? e.text : null, digits: e.ok ? e.digits : null, rUlps: e.ok ? hw.ulpDistance(m.r, e.rDouble) : null };
}

/** The table of 2.4, computed once: the datasets of the page that do not depend on the reader. */
export function identityRows() {
  return IDENTITY_DATASETS.map((d) => ({ key: d.key, ...identityRow(hw.datasetPoints(d.choice)) }));
}

/** The table of the rank correlations: Pearson, Spearman and Kendall on the same pairs. */
export const RANK_DATASETS = Object.freeze(IDENTITY_DATASETS.filter((d) => d.key !== 'simulatedLine'));
export function rankRows() {
  return RANK_DATASETS.map((d) => {
    const pts = hw.datasetPoints(d.choice);
    const m = hw.bivariate(pts.xs, pts.ys);
    const s = hw.spearman(pts.xs, pts.ys);
    const k = hw.kendall(pts.xs, pts.ys);
    return { key: d.key, n: m.n, r: m.r, rho: s.rho, tau: k.tau, p: m.p, log10p: m.log10p, sp: s.p, spLog10p: s.log10p, kp: k.p, kLog10p: k.log10p };
  });
}

/** The table of the cancellation: one row per offset. */
export const cancellationRows = () => hw.OFFSETS.map((_, k) => hw.cancellationRow(k));

/**
 * The rows of the summary of the tests: { key, statistic, value, p,
 * log10p, reject, expected }, `expected` being 'reject', 'accept' or
 * 'depends'.
 */
export function testRows({ m, sampling, identity, ranks, cpa }) {
  const rows = [];
  const add = (key, statistic, value, p, log10p, expected, extra = {}) => rows.push({ key, statistic, value, p, log10p, reject: p < hw.SIGNIFICANCE, expected, ...extra });
  if (m && m.r !== null) add('chosen', 't', m.t, m.p, m.log10p, 'depends');
  const byKey = Object.fromEntries(ranks.map((r) => [r.key, r]));
  for (const key of ['anscombe1', 'anscombe4', 'galton', 'nslBytes', 'simulatedZero']) {
    const r = byKey[key];
    add(key, 'r', r.r, r.p, r.log10p, key === 'simulatedZero' ? 'accept' : 'reject');
  }
  add('nslSpearman', 'rho_s', byKey.nslBytes.rho, byKey.nslBytes.sp, byKey.nslBytes.spLog10p, 'reject');
  add('anscombe4Kendall', 'tau', byKey.anscombe4.tau, byKey.anscombe4.kp, byKey.anscombe4.kLog10p, 'depends');
  if (sampling) {
    const share = sampling.rejected / sampling.B;
    rows.push({ key: 'sampling', statistic: 'share', value: share, p: null, log10p: null, reject: null, expected: sampling.rho === 0 ? 'size' : 'power', sampling });
  }
  if (identity) rows.push({ key: 'identity', statistic: 'exact', value: identity.filter((r) => r.exact).length, p: null, log10p: null, reject: null, expected: 'identity', total: identity.length });
  if (cpa) rows.push({ key: 'cpa', statistic: 'rank', value: cpa.rank, p: null, log10p: null, reject: null, expected: 'cpa', cpa });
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

/** The share of Sxy that every quadrant around the centre brings: the points and the sum of their products (x - mx)(y - my). */
export function quadrantSums(points, m) {
  const out = { upRight: { count: 0, sum: 0 }, downLeft: { count: 0, sum: 0 }, upLeft: { count: 0, sum: 0 }, downRight: { count: 0, sum: 0 }, axes: { count: 0, sum: 0 } };
  for (let i = 0; i < points.xs.length; i++) {
    const u = points.xs[i] - m.meanX;
    const v = points.ys[i] - m.meanY;
    let key = 'axes';
    if (u > 0 && v > 0) key = 'upRight';
    else if (u < 0 && v < 0) key = 'downLeft';
    else if (u < 0 && v > 0) key = 'upLeft';
    else if (u > 0 && v < 0) key = 'downRight';
    out[key].count += 1;
    out[key].sum += u * v;
  }
  return out;
}

/** The angle between the two regression lines, in degrees: tan theta = (1 - r^2)/|r| sx sy/(sx^2 + sy^2), 90 for r = 0. */
export function linesAngle(m) {
  if (m.r === null) return null;
  if (m.r === 0) return 90;
  return (Math.atan(((1 - m.r * m.r) / Math.abs(m.r)) * ((m.sdX * m.sdY) / (m.sdX * m.sdX + m.sdY * m.sdY))) * 180) / Math.PI;
}

/** The first number of traces after which the right key stays first: null if it is not first at the end. */
export function stableFrom(rows) {
  let from = null;
  for (const r of rows) {
    if (r.rank === 1) {
      if (from === null) from = r.N;
    } else from = null;
  }
  return from;
}

/**
 * The fixed facts the texts quote: they depend on the data of the page, not
 * on the reader's choices. Computed once (some take a few tens of
 * milliseconds).
 */
export function pageFacts() {
  const anscombe = [0, 1, 2, 3].map((k) => {
    const p = hw.anscombeSet(k);
    return hw.bivariate(p.xs, p.ys);
  });
  // Y = X^2 on -3, ..., 3: a function of X, and r = 0
  const square = (() => {
    const xs = Float64Array.from([-3, -2, -1, 0, 1, 2, 3]);
    const ys = xs.map((x) => x * x);
    return { xs, ys, r: hw.bivariate(xs, ys).r };
  })();
  const raw = hw.nslPair('src_bytes', 'dst_bytes');
  const log = hw.nslPair('src_bytes', 'dst_bytes', { transform: 'log' });
  const byClass = ['all', ...hw.CLASSES].map((cls) => {
    const p = hw.nslPair('src_bytes', 'dst_bytes', { cls, transform: 'log' });
    const m = p.xs.length >= 3 ? hw.bivariate(p.xs, p.ys) : null;
    return { cls, n: p.xs.length, r: m ? m.r : null };
  });
  const rawModel = hw.bivariate(raw.xs, raw.ys);
  const exactBytes = hw.exactCheck(raw.xs, raw.ys);
  const galton = (() => {
    const p = hw.galtonData();
    return hw.bivariate(p.xs, p.ys);
  })();
  return {
    anscombe,
    square,
    bytes: {
      n: raw.xs.length,
      max: Math.max(...raw.xs),
      r: rawModel.r,
      rLog: hw.bivariate(log.xs, log.ys).r,
      spearman: hw.spearman(raw.xs, raw.ys).rho,
      exact: exactBytes.rDouble,
      scipy: hw.SCIPY_PEARSON_BYTES,
      scipyUlps: hw.ulpDistance(hw.SCIPY_PEARSON_BYTES, exactBytes.rDouble),
      pageUlps: hw.ulpDistance(rawModel.r, exactBytes.rDouble),
      byClass,
    },
    galton,
    pairs: (hw.DATA_SOURCE.records * (hw.DATA_SOURCE.records - 1)) / 2,
    zAlpha: hw.normalQuantile(1 - 1e-4),
  };
}
