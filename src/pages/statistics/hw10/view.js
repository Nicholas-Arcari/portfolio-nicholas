// src/pages/statistics/hw10/view.js
// La logica di presentazione dell'Homework #10, comune alla pagina del sito e
// al programma scaricabile: le sezioni e il loro indice, i modelli (i
// parametri che i comandi cambiano e le simulazioni che ne dipendono), i dati
// dei grafici, le legende a pulsanti, le etichette sotto il puntatore, i
// legami fra grafici e tabelle, le righe del riepilogo dei test.
//
// Ogni sezione e' descritta una volta sola, come lista di blocchi (sezione 5:
// paragrafi, formule, comandi, grafici, tabelle, maniglie da trascinare). La
// pagina React e il programma in JavaScript puro sono due lettori di questi
// blocchi, e non sanno di che cosa parlano: un contenuto nuovo si aggiunge
// qui, e compare uguale in tutti e due. I calcoli sono in homework10.js, le
// parole in texts.js.
import * as hw from './homework10.js';
import { glue } from './glue.js';

// ---------------------------------------------------------------------------
// 1. Le sezioni
// ---------------------------------------------------------------------------

/** The sections of the page, in order: the level of the title, and the models whose state they show. The index of the page and of the program is built from here. */
export const SECTIONS = [
  { id: 'hw10-assignment', key: 'assignment', level: 0, uses: [] },
  { id: 'hw10-processes', key: 'processes', level: 0, uses: [] },
  { id: 'hw10-bridge', key: 'bridge', level: 1, uses: ['bridge'] },
  { id: 'hw10-gbm', key: 'gbm', level: 1, uses: ['gbm'] },
  { id: 'hw10-ou', key: 'ou', level: 1, uses: ['ou'] },
  { id: 'hw10-compare', key: 'compare', level: 1, uses: ['gbm', 'ou', 'calibration'] },
  { id: 'hw10-try-pair', key: 'tryPair', level: 2, uses: ['pair'] },
  { id: 'hw10-error', key: 'error', level: 1, uses: ['error'] },
  { id: 'hw10-try-euler', key: 'tryEuler', level: 2, uses: ['euler'] },
  { id: 'hw10-recognize', key: 'recognize', level: 1, uses: ['nulls', 'power'] },
  { id: 'hw10-try-guess', key: 'tryGuess', level: 2, uses: ['quiz'] },
  { id: 'hw10-real', key: 'real', level: 1, uses: ['real', 'nulls'] },
  { id: 'hw10-limit', key: 'limit', level: 0, uses: [] },
  { id: 'hw10-statement', key: 'statement', level: 1, uses: [] },
  { id: 'hw10-transform', key: 'transform', level: 1, uses: [] },
  { id: 'hw10-distance', key: 'distance', level: 1, uses: [] },
  { id: 'hw10-try-limit', key: 'tryLimit', level: 2, uses: ['limit'] },
  { id: 'hw10-samples', key: 'samples', level: 1, uses: ['samples'] },
  { id: 'hw10-converse', key: 'converse', level: 1, uses: [] },
  { id: 'hw10-inequalities', key: 'inequalities', level: 0, uses: [] },
  { id: 'hw10-markov', key: 'markov', level: 1, uses: [] },
  { id: 'hw10-chebyshev', key: 'chebyshev', level: 1, uses: [] },
  { id: 'hw10-equality', key: 'equality', level: 1, uses: [] },
  { id: 'hw10-try-masses', key: 'tryMasses', level: 2, uses: ['masses'] },
  { id: 'hw10-continuous', key: 'continuous', level: 1, uses: ['density'] },
  { id: 'hw10-tighter', key: 'tighter', level: 1, uses: [] },
  { id: 'hw10-alarm', key: 'alarm', level: 1, uses: ['alarm'] },
  { id: 'hw10-checks', key: 'checks', level: 0, uses: ['checks'] },
  { id: 'hw10-tests', key: 'tests', level: 0, uses: ['gbm', 'ou', 'nulls', 'samples', 'calibration'] },
  { id: 'hw10-history', key: 'history', level: 0, uses: [] },
  { id: 'hw10-conclusion', key: 'conclusion', level: 0, uses: ['gbm', 'ou', 'samples', 'checks'] },
];

/** The entries of the index: the sections with their titles in the current language. */
export const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

/** The sections grouped as the page shows them: every title of level 0 opens a group, which holds the titles below it. */
export const GROUPS = SECTIONS.reduce((groups, s) => {
  if (s.level === 0) groups.push([s]);
  else groups[groups.length - 1].push(s);
  return groups;
}, []);

// ---------------------------------------------------------------------------
// 2. I modelli (chartkit/kitSpec.js): parametri e simulazioni
// ---------------------------------------------------------------------------

/** The trajectories of a process and what they say, as one simulation. */
function* trajectories(process, { R, draw, ...params }) {
  const sim = yield* hw.trajectorySteps({ process, params, R, draw });
  return { sim, facts: hw.trajectoryFacts(sim) };
}

/** The laws of Dickey and Fuller's statistic under the null hypothesis: for the paths to guess and for the 730 days. */
function* nullLaws() {
  const quiz = yield* hw.dfNullSteps({ n: hw.QUIZ_STEPS, j: 0 });
  const days = yield* hw.dfNullSteps({ n: hw.SERIES_DAYS - 1, j: 1 });
  return { quiz, days };
}

/** The checks, one at a time. */
function* checkSteps() {
  const rows = [];
  for (const v of hw.CHECK_VECTORS) {
    rows.push(hw.verifyOne(v));
    yield { done: rows.length, total: hw.CHECK_VECTORS.length };
  }
  return rows;
}

/**
 * The models of the sections with controls or with a simulation: the
 * parameters as the page opens, and `simulate(params)`, a generator of the
 * library run in slices of a few milliseconds. The order is the one in which
 * the simulations run at the opening: that of the page.
 */
export const MODELS = Object.freeze({
  bridge: { params: { n: hw.JUMP_RATE_DEFAULT, draw: 0 } },
  gbm: { params: { ...hw.GBM_DEFAULT, R: 2000, draw: 0 }, simulate: (p) => trajectories('gbm', p) },
  ou: { params: { ...hw.OU_DEFAULT, R: 2000, draw: 0 }, simulate: (p) => trajectories('ou', p) },
  pair: { params: { ...hw.PAIR_DEFAULT } },
  error: { params: { ...hw.STRONG_DEFAULT }, simulate: (p) => hw.strongSteps(p) },
  euler: { params: { ...hw.EULER_DEFAULT } },
  nulls: { params: {}, simulate: nullLaws },
  power: { params: {}, simulate: () => hw.powerSteps() },
  quiz: { params: { ...hw.QUIZ_DEFAULT } },
  real: { params: { series: 'scans', model: 'ou' } },
  limit: { params: { lambda: [...hw.LIMIT_DEFAULT.lambda], n: hw.LIMIT_DEFAULT.n, show: 'difference' } },
  masses: { params: { inequality: hw.MASS_DEFAULT.inequality, weights: [...hw.MASS_DEFAULT.weights], a: hw.MASS_DEFAULT.a, eps: hw.MASS_DEFAULT.eps } },
  density: { params: { ...hw.DENSITY_DEFAULT } },
  alarm: { params: { ...hw.ALARM_DEFAULT } },
  samples: { params: {}, simulate: () => hw.limitSampleSteps({ lambda: hw.LIMIT_DEFAULT.lambda }) },
  calibration: { params: {}, simulate: () => hw.calibrationSteps({ gbm: hw.GBM_DEFAULT, ou: hw.OU_DEFAULT }) },
  checks: { params: {}, simulate: checkSteps },
});

/**
 * One simulation at a time: those asked for while `opening` is true wait
 * their turn in the order of the page, those that come later, from the
 * reader's hand, go before them. Returns the `runner` of the models
 * (kitSpec.createModel) and `open(run)`, which calls run() as the opening.
 */
function takeTurns(run = hw.runStepsAsync) {
  const queue = [];
  let busy = false;
  let opening = false;
  const next = () => {
    const job = queue.shift();
    busy = !!job;
    if (!job) return;
    run(job.make).then(job.resolve, job.reject).then(next);
  };
  return {
    runner: (make) =>
      new Promise((resolve, reject) => {
        const job = { make, resolve, reject };
        if (opening) queue.push(job);
        else queue.unshift(job);
        if (!busy) {
          busy = true;
          Promise.resolve().then(next);
        }
      }),
    open(start) {
      opening = true;
      start();
      opening = false;
    },
  };
}

/**
 * All the models of the page, made with the kit's `createModel`, with their
 * simulations one at a time: { models, set(key, params), start(), destroy() }.
 * `set` is what the blocks call; it leaves a model alone when the parameters
 * are those it already has.
 */
export function createModels(createModel) {
  const turns = takeTurns();
  const models = Object.fromEntries(Object.entries(MODELS).map(([key, options]) => [key, createModel({ ...options, runner: turns.runner })]));
  return {
    models,
    set(key, params) {
      if (JSON.stringify(models[key].get().params) !== JSON.stringify(params)) models[key].setParams(params);
    },
    start: () => turns.open(() => Object.keys(MODELS).forEach((key) => MODELS[key].simulate && models[key].setParams(models[key].get().params))),
    destroy: () => Object.values(models).forEach((model) => model.destroy()),
  };
}

/** Several models as one store: get() gives the list of their states, the same list until one of them changes. */
export function joinModels(models, keys) {
  let last = null;
  return {
    subscribe(fn) {
      const offs = keys.map((key) => models[key].subscribe(fn));
      return () => offs.forEach((off) => off());
    },
    get() {
      const now = keys.map((key) => models[key].get());
      if (!last || now.some((s, i) => s !== last[i])) last = now;
      return last;
    },
  };
}

// ---------------------------------------------------------------------------
// 3. I dati dei grafici
// ---------------------------------------------------------------------------

/** The largest of some values given by a function over a list. */
const largest = (list, f = Math.abs) => list.reduce((m, v) => Math.max(m, f(v)), 0);

/** The counts of the values in `bins` classes of equal width on [lo, hi], as densities of the whole sample; what falls outside is counted in `outside`. */
export function histogramOf(values, lo, hi, bins) {
  const width = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  let outside = 0;
  for (let i = 0; i < values.length; i++) {
    const k = Math.floor((values[i] - lo) / width);
    if (k >= 0 && k < bins) counts[k] += 1;
    else outside += 1;
  }
  return { bars: counts.map((count, k) => ({ from: lo + k * width, to: lo + (k + 1) * width, count, value: count / (values.length * width) })), outside, total: values.length };
}

/** The frames of a chart that grows with the time: `frames` steps, data(share) for the part of it up to now. */
const growing = (frames, ms, data) => ({ frames, ms, at: (t) => data((t + 1) / frames) });

// --- 1.1 Dalla passeggiata al moto browniano

/** The three paths of 1.1 up to the share `upto` of the time; the points answer the pointer but are not drawn. */
export function bridgeData(b, F, names, upto = 1) {
  const cut = (points) => (upto >= 1 ? points : points.filter(([t]) => t <= upto));
  const layers = [
    { key: 'walk', points: b.walk, color: 0, width: 1.8 },
    { key: 'poisson', points: b.poisson, color: 1, width: 1.5 },
    { key: 'brownian', points: b.brownian, color: 2, width: 1.2 },
  ];
  const top = 1.08 * Math.max(2, ...layers.map((l) => largest(l.points, ([, y]) => Math.abs(y))));
  return {
    x0: 0,
    x1: 1,
    y0: -top,
    y1: top,
    xTicks: [0, 0.2, 0.4, 0.6, 0.8, 1],
    yTicks: hw.niceTicks(-top, top, 5),
    xName: names.time,
    aspect: 0.56,
    decimal: F.decimal,
    curves: layers.map((l) => ({ points: cut(l.points), color: l.color, width: l.width, part: l.key })),
    points: layers.map((l) => {
      const shown = cut(l.points);
      return { xs: shown.map(([t]) => t), ys: shown.map(([, y]) => y), part: l.key, ghost: true };
    }),
  };
}

/** The exact distances of 1.1 from the normal law at time 1, for every number of jumps, with the chosen one marked. */
const walkDistances = hw.JUMP_RATES.map(hw.walkDistance);
const poissonDistances = hw.JUMP_RATES.map(hw.poissonDistance);
export function normalDistanceData(n, F) {
  const at = hw.JUMP_RATES.indexOf(n);
  const only = (list) => list.map((v, i) => (i === at ? v : null));
  return {
    x: hw.JUMP_RATES,
    logX: true,
    logY: true,
    yMin: 0.003,
    yMax: 0.3,
    yTicks: [0.003, 0.01, 0.03, 0.1, 0.3],
    xTicks: [4, 10, 100, 1000],
    decimal: F.decimal,
    series: [
      { values: walkDistances, colorIndex: 0 },
      { values: poissonDistances, colorIndex: 1 },
      { values: only(walkDistances), colorIndex: 0, dotsOnly: true },
      { values: only(poissonDistances), colorIndex: 1, dotsOnly: true },
    ],
  };
}
export const bridgeFacts = (n) => ({ walk: hw.walkDistance(n), poisson: hw.poissonDistance(n) });

// --- 1.2, 1.3 Le traiettorie di un processo

export const FAN_PATHS = Array.from({ length: hw.SHOWN }, (_, i) => `series:${i + 1}`);
/** The places of the lines of a fan chart after the trajectories; the guides (guides.js) light them one at a time. */
export const FAN = Object.freeze({ band: 0, mean: hw.SHOWN + 1, median: hw.SHOWN + 2, measured: hw.SHOWN + 3 });

/** The vertical range of the trajectories: the band that holds nine in ten of them, with some room. */
function fanRange(key, params, T) {
  const law = hw.PROCESSES[key];
  const times = Array.from({ length: 20 }, (_, i) => ((i + 1) * T) / 20);
  const high = Math.max(params.start, ...times.map((t) => Math.max(law.quantile(0.985, t, params), law.mean(t, params))));
  const low = Math.min(params.start, ...times.map((t) => law.quantile(0.015, t, params)));
  return key === 'gbm' ? [0, 1.05 * high] : [low - 0.08 * (high - low), high + 0.08 * (high - low)];
}

/** The first trajectories of a simulation (thin lines) against the exact law at every time: the mean, the median (for Ornstein and Uhlenbeck's process the level), the band that holds 90% of them, and the simulated means as dots. */
export function fanData({ sim, facts }, F) {
  const { process: key, params, shown, T, n } = sim;
  const law = hw.PROCESSES[key];
  const x = Float64Array.from({ length: n + 1 }, (_, i) => (i * T) / n);
  const [yMin, yMax] = fanRange(key, params, T);
  const over = (f) => Array.from(x, (t, i) => (i === 0 ? params.start : f(t)));
  return {
    x: Array.from(x),
    yMin,
    yMax,
    zoomed: true,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: hw.niceTicks(yMin, yMax, 5),
    decimal: F.decimal,
    series: [
      { values: over(() => null).fill(null), band: Array.from(x, (t, i) => (i === 0 ? [params.start, params.start] : [law.quantile(0.05, t, params), law.quantile(0.95, t, params)])), colorIndex: 0, fixed: true },
      ...shown.map((path) => ({ values: Array.from(path), colorIndex: 0, width: 1, alpha: 0.45, dots: false })),
      { values: over((t) => law.mean(t, params)), colorIndex: 1, dots: false, fixed: true, width: 2.4 },
      { values: key === 'gbm' ? over((t) => law.median(t, params)) : over(() => params.level).fill(params.level), colorIndex: 2, dashed: true, width: 2, fixed: true },
      { values: Array.from(x, (_, i) => (i > 0 && i % (4 * hw.KEEP_EVERY) === 0 ? facts.over[i / hw.KEEP_EVERY].mean : null)), colorIndex: 3, dotsOnly: true },
    ],
  };
}

/** An animation that draws the trajectories from left to right. */
export function fanAnimation(chart) {
  const frames = 80;
  const last = chart.x.length - 1;
  return {
    frames,
    ms: 45,
    at: (t) => {
      const upto = Math.round((last * (t + 1)) / frames);
      return { ...chart, series: chart.series.map((s) => (s.fixed ? s : { ...s, values: s.values.map((v, i) => (i <= upto ? v : null)) })) };
    },
  };
}

const LAW_BINS = 44;

/** The range of the histogram of the values of a process, the same at every time. */
function lawRange(key, params, T) {
  const law = hw.PROCESSES[key];
  const high = Math.max(params.start, law.quantile(0.985, T, params));
  const low = Math.min(params.start, law.quantile(key === 'gbm' ? 0.001 : 0.002, T, params));
  const pad = 0.04 * (high - low);
  return [key === 'gbm' && low < 0.3 * high ? 0 : low - pad, high + pad];
}

/** The values of all the trajectories at the kept time k (bars) against the exact density at the same time (curve). The axes are those of the last time. */
export function lawData({ sim }, F, k = sim.times.length - 1) {
  const { process: key, params, values, times, T } = sim;
  const law = hw.PROCESSES[key];
  const [lo, hi] = lawRange(key, params, T);
  const last = histogramOf(values[values.length - 1], lo, hi, LAW_BINS);
  const end = last.bars.map((b) => law.pdf((b.from + b.to) / 2, T, params));
  const now = histogramOf(values[k], lo, hi, LAW_BINS);
  const yMax = 1.5 * Math.max(...last.bars.map((b) => b.value), ...end);
  return {
    x0: lo,
    x1: hi,
    bars: now.bars,
    total: now.total,
    outside: now.outside,
    time: times[k],
    curve: k === 0 ? null : hw.curvePoints((x) => law.pdf(x, times[k], params), lo, hi, 240),
    marker: k === 0 ? params.start : law.mean(times[k], params),
    yMax,
    yTicks: hw.niceTicks(0, yMax, 4),
    xTicks: hw.niceTicks(lo, hi, 6),
    decimal: F.decimal,
  };
}

/** The law of the values as the time goes: one step for every kept time after the first. */
export const lawAnimation = (result, F) => ({ frames: result.sim.times.length - 1, ms: 130, at: (t) => lawData(result, F, t + 1) });

/** The rows "theory against simulation" at the end: { key, theory, measured, share } (share: a probability). */
export function endRows({ sim, facts }) {
  const law = hw.PROCESSES[sim.process];
  const { params, T } = sim;
  return [
    { key: 'mean', theory: law.mean(T, params), measured: facts.end.mean },
    { key: 'median', theory: law.median(T, params), measured: facts.end.median },
    { key: 'sd', theory: Math.sqrt(law.variance(T, params)), measured: facts.end.sd },
    { key: 'low', theory: law.quantile(0.05, T, params), measured: facts.end.low },
    { key: 'high', theory: law.quantile(0.95, T, params), measured: facts.end.high },
    { key: 'below', theory: hw.belowStart(sim.process, T, params), measured: facts.end.below, share: true },
  ];
}

// --- 1.4 Il confronto

/** The variance over the trajectories as the time goes, on a logarithmic axis: the exact curves of the two processes and of a Brownian motion with the same diffusion as the first at the start, the measured ones as dots. */
export function varianceData(gbm, ou, F) {
  const times = gbm.sim.times.slice(1);
  const g = gbm.sim.params;
  const o = ou.sim.params;
  const exactG = times.map((t) => hw.GBM.variance(t, g));
  const exactO = times.map((t) => hw.OU.variance(t, o));
  const plain = times.map((t) => (g.sigma * g.start) ** 2 * t);
  const dots = (facts) => facts.over.slice(1).map((s, i) => ((i + 1) % 4 === 0 ? s.variance : null));
  const all = [...exactG, ...exactO, ...plain];
  const yMin = 10 ** Math.floor(Math.log10(Math.min(...all)));
  const yMax = 10 ** Math.ceil(Math.log10(Math.max(...all)));
  return {
    x: times,
    xMin: 0,
    xMax: times[times.length - 1],
    logY: true,
    yMin,
    yMax,
    yTicks: hw.axisTicks(yMin, yMax, true),
    xTicks: [0, 1, 2, 3, 4],
    decimal: F.decimal,
    series: [
      { values: exactG, colorIndex: 0, dots: false },
      { values: exactO, colorIndex: 1, dots: false },
      { values: plain, colorIndex: 6, dashed: true },
      { values: dots(gbm.facts), colorIndex: 0, dotsOnly: true },
      { values: dots(ou.facts), colorIndex: 1, dotsOnly: true },
    ],
  };
}

/** The memory of the two processes: the correlation between the value at half time and the later ones, exact (lines) and over the trajectories (dots). */
export function memoryData(gbm, ou, F) {
  const x = gbm.facts.memory.lags;
  const dots = (list) => list.map((v, i) => (i % 2 === 0 ? v : null));
  return {
    x,
    yMin: Math.min(0, ...ou.facts.memory.measured) - 0.04,
    yMax: 1.05,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xTicks: [0, 0.5, 1, 1.5, 2],
    decimal: F.decimal,
    series: [
      { values: gbm.facts.memory.exact, colorIndex: 0, dots: false },
      { values: ou.facts.memory.exact, colorIndex: 1, dots: false },
      { values: dots(gbm.facts.memory.measured), colorIndex: 0, dotsOnly: true },
      { values: dots(ou.facts.memory.measured), colorIndex: 1, dotsOnly: true },
    ],
  };
}

// --- Prova: lo stesso rumore, due processi

/** The limits of the two lines to drag: the common start and the level. */
export const PAIR_LIMITS = Object.freeze({ min: 40, max: 200, step: 5 });

/** Both processes on the same noise, and as dashed lines what they would have done without the push. The axis does not depend on the lines that are dragged, so it stays still under the pointer. */
export function pairData(params, pair, F) {
  const still = hw.pairPaths({ ...params, start: hw.START, level: hw.START, shock: 0 });
  const high = 1.15 * Math.max(PAIR_LIMITS.max * 1.1, largest(Array.from(still.calm.gbm)), largest(Array.from(still.calm.ou)));
  const low = Math.min(0, 1.1 * Math.min(...still.calm.ou));
  const pushed = params.shock !== 0;
  const from = (list) => Array.from(list, (v, i) => (pushed && i >= pair.at - 1 ? v : null));
  return {
    x: Array.from(pair.times),
    yMin: low,
    yMax: high,
    zoomed: true,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: hw.niceTicks(low, high, 5),
    decimal: F.decimal,
    series: [
      { values: Array.from(pair.pushed.gbm), colorIndex: 0, dots: false, width: 1.8 },
      { values: Array.from(pair.pushed.ou), colorIndex: 1, dots: false, width: 1.8 },
      { values: from(pair.calm.gbm), colorIndex: 0, dashed: true, width: 1.4 },
      { values: from(pair.calm.ou), colorIndex: 1, dashed: true, width: 1.4 },
      { values: Array.from(pair.times, () => params.level), colorIndex: 6, dotted: true, fixed: true },
    ],
  };
}

/** The lines to drag on the chart of the pair: the start, the level and, when there is a push, its time. */
export function pairHandles(params, words) {
  const items = [
    { id: 'start', axis: 'y', value: params.start, ...PAIR_LIMITS, label: words.start(params.start) },
    { id: 'level', axis: 'y', value: params.level, ...PAIR_LIMITS, label: words.level(params.level) },
  ];
  if (params.shock !== 0) items.push({ id: 'shockAt', axis: 'x', value: params.shockAt, min: 0.2, max: 3.8, step: 0.1, label: words.shock(params.shock) });
  return items;
}

/** The Brownian path that drives both processes. */
export function noiseData(pair, F) {
  const top = 1.1 * Math.max(1, largest(Array.from(pair.noise)));
  return { x: Array.from(pair.times), yMin: -top, yMax: top, xTicks: [0, 1, 2, 3, 4], yTicks: hw.niceTicks(-top, top, 5), decimal: F.decimal, series: [{ values: Array.from(pair.noise), colorIndex: 2, dots: false, width: 1.5 }] };
}

/** What is left of a push after a time, as a share: all of it for geometric Brownian motion, e^(-theta t) for Ornstein and Uhlenbeck's process. */
export function leftData(theta, F) {
  const x = Array.from({ length: 41 }, (_, i) => i / 20);
  return {
    x,
    yMin: 0,
    yMax: 1.1,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xTicks: [0, 0.5, 1, 1.5, 2],
    decimal: F.decimal,
    series: [
      { values: x.map(() => 1), colorIndex: 0, dots: false },
      { values: x.map((t) => Math.exp(-theta * t)), colorIndex: 1, dots: false },
    ],
  };
}

// --- 1.5 L'errore di Eulero-Maruyama

const SCHEMES = Object.freeze(['euler', 'milstein', 'ou']);

/** The strong errors against the number of steps, on logarithmic axes: the exact curves and the ones measured on the simulated paths. */
export function errorData(curves, measured, F) {
  const all = SCHEMES.flatMap((s) => curves[s]);
  const yMin = 10 ** Math.floor(Math.log10(Math.min(...all)));
  const yMax = 10 ** Math.ceil(Math.log10(Math.max(...all)));
  return {
    x: hw.STRONG_STEPS,
    logX: true,
    logY: true,
    yMin,
    yMax,
    yTicks: hw.axisTicks(yMin, yMax, true),
    xTicks: hw.STRONG_STEPS,
    decimal: F.decimal,
    series: [
      ...SCHEMES.map((s, i) => ({ values: curves[s], colorIndex: i, dots: false })),
      ...SCHEMES.map((s, i) => ({ values: measured ? measured[s] : curves[s].map(() => null), colorIndex: i, dotsOnly: true })),
    ],
  };
}

/** The factor by which the last doubling of the steps divides the error: sqrt(2) for order 1/2, 2 for order 1. */
export const halving = (list) => list[list.length - 2] / list[list.length - 1];

/** The exact path and the scheme with few steps, on the same noise; `upto` is the share of the time drawn. */
export function eulerData(e, F, names, upto = 1) {
  const [lo, hi] = e.exact.reduce(([a, b], [, y]) => [Math.min(a, y), Math.max(b, y)], [0, 0]);
  const y0 = e.process === 'gbm' ? Math.min(0, -0.1 * hi) : Math.min(lo, 0) - 0.25 * (hi - lo);
  const y1 = e.process === 'gbm' ? 1.35 * hi : hi + 0.25 * (hi - lo);
  const exact = upto >= 1 ? e.exact : e.exact.filter(([t]) => t <= upto * e.T);
  const scheme = upto >= 1 ? e.scheme : e.scheme.filter(([t]) => t <= upto * e.T + 1e-9);
  return {
    x0: 0,
    x1: e.T,
    y0,
    y1,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: hw.niceTicks(y0, y1, 5),
    xName: names.time,
    decimal: F.decimal,
    lines: e.process === 'ou' ? [{ a: e.params.level, b: 0, along: 'x', color: 6, dashed: true, width: 1.2, part: 'level' }] : [{ a: 0, b: 0, along: 'x', color: 6, dashed: true, width: 1.2, part: 'level' }],
    curves: [
      { points: exact, color: 2, width: 1.4, part: 'exact' },
      { points: scheme, color: 1, width: 1.8, part: 'scheme' },
    ],
    points: [
      { xs: scheme.map(([t]) => t), ys: scheme.map(([, y]) => y), color: 1, size: e.steps > 64 ? 2 : 4, part: 'scheme' },
      { xs: exact.map(([t]) => t), ys: exact.map(([, y]) => y), part: 'exact', ghost: true },
    ],
  };
}

// --- 1.6 Il test di Dickey e Fuller

/** The simulated law of the statistic under the null hypothesis (bars), the standard normal density that it is often mistaken for (curve), the 5% point (marker). */
export function nullData(law, F) {
  const h = histogramOf(law.sorted, -5, 3, 64);
  const yMax = 1.12 * Math.max(...h.bars.map((b) => b.value), hw.phi(0));
  return { x0: -5, x1: 3, bars: h.bars.map((b) => ({ ...b, color: b.to <= hw.dfCritical(hw.SIGNIFICANCE, law.n) ? 1 : 0 })), total: h.total, fisher: hw.curvePoints(hw.phi, -5, 3), marker: hw.dfCritical(hw.SIGNIFICANCE, law.n), yMax, yTicks: hw.niceTicks(0, yMax, 5), xTicks: [-5, -4, -3, -2, -1, 0, 1, 2, 3], decimal: F.decimal };
}

/** How often the test recognizes Ornstein and Uhlenbeck's process, against the length of the observation in units of 1/theta. */
export function powerData(power, F) {
  return {
    x: power.lengths,
    logX: true,
    yMin: 0,
    yMax: 1.03,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xTicks: power.lengths,
    decimal: F.decimal,
    series: [...power.rates.map((values, i) => ({ values, colorIndex: i })), { values: power.lengths.map(() => hw.SIGNIFICANCE), colorIndex: 6, dashed: true, fixed: true }],
  };
}

/** The path of a round of the quiz. */
export function quizData(q, F) {
  const path = Array.from(q.path);
  const lo = Math.min(...path);
  const hi = Math.max(...path);
  const pad = 0.12 * (hi - lo);
  return { x: path.map((_, i) => i), yMin: lo - pad, yMax: hi + pad, xTicks: [0, 50, 100, 150, 200, 250], yTicks: hw.niceTicks(lo - pad, hi + pad, 5), decimal: F.decimal, series: [{ values: path, colorIndex: 0, dots: false, width: 1.6 }] };
}

// --- 1.7 Le due serie vere

/** A date (ISO) as a number of years: 2025 is the first of January 2025. */
function yearOf(iso) {
  const time = Date.parse(`${iso}T00:00:00Z`);
  const year = Number(iso.slice(0, 4));
  return year + (time - Date.UTC(year, 0, 1)) / (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1));
}
/** The other way round, for the ticks of an axis of dates: the day nearest to the number, in words. */
const dayLabel = (F) => (v) => {
  const year = Math.floor(v + 1e-9);
  const day = 864e5;
  const days = Math.round(((v - year) * (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1))) / day);
  return F.when(new Date(Date.UTC(year, 0, 1) + days * day).toISOString().slice(0, 10));
};
const YEAR_OF_DAY = Array.from({ length: hw.SERIES_DAYS }, (_, i) => yearOf(hw.seriesDate(i)));
const YEAR_TICKS = ['2025-01-01', '2025-07-01', '2026-01-01', '2026-07-01'].map(yearOf);

/** The facts of the two series, computed once. */
const seriesCache = {};
export const factsOfSeries = (key) => (seriesCache[key] ||= hw.seriesFacts(key));

/** One of the two series on a logarithmic axis, with the line and the 95% band of the model: fixed around the level for Ornstein and Uhlenbeck's process, wider and wider from the first day for geometric Brownian motion. */
export function seriesData(f, model, F) {
  const z = hw.normalQuantile(0.975);
  const centre = Array.from(f.y, (_, i) => Math.exp(model === 'ou' ? f.ou.level : f.y[0] + f.gbm.growth * i));
  const spread = Array.from(f.y, (_, i) => Math.exp(z * (model === 'ou' ? f.ou.stationary : f.gbm.sigma * Math.sqrt(i))));
  const lo = Math.min(...f.values);
  const hi = Math.max(...f.values);
  return {
    x: YEAR_OF_DAY,
    logY: true,
    yMin: lo / 1.35,
    yMax: hi * 1.35,
    zoomed: true,
    yTicks: f.key === 'scans' ? [1000, 3000, 10000, 30000, 100000, 300000] : [1000, 1500, 2000, 3000, 4000, 5000],
    xTicks: YEAR_TICKS,
    xFormat: dayLabel(F),
    decimal: F.decimal,
    series: [
      { values: centre.map(() => null), band: centre.map((c, i) => [c / spread[i], c * spread[i]]), colorIndex: 1, fixed: true },
      { values: Array.from(f.values), colorIndex: 0, dots: false, width: 1.3 },
      { values: centre, colorIndex: 1, dashed: true, fixed: true },
    ],
  };
}

/** The standardized residuals of a model (bars) against the normal density (curve); those beyond 6 are in the last two classes. */
export function residualData(f, model, F) {
  const clipped = Float64Array.from(f.residuals[model].values, (e) => Math.max(-5.99, Math.min(5.99, e)));
  const h = histogramOf(clipped, -6, 6, 48);
  const yMax = 1.08 * Math.max(...h.bars.map((b) => b.value), hw.phi(0));
  return { x0: -6, x1: 6, bars: h.bars, total: h.total, curve: hw.curvePoints(hw.phi, -6, 6), yMax, yTicks: hw.niceTicks(0, yMax, 5), xTicks: [-6, -4, -2, 0, 2, 4, 6], decimal: F.decimal };
}

// --- 2.3 La mappa delle due leggi congiunte e la distanza

/** The cells of the map of two counts: the multinomial probability, the one of two independent Poisson counts, and their difference. */
export function mapCells([a, b], n) {
  const cells = [];
  let most = 0;
  for (let x = 0; x <= hw.MAP_SIDE; x++) {
    for (let y = 0; y <= hw.MAP_SIDE; y++) {
      const multinomial = hw.multinomialPmf([x, y], n, [a, b]);
      const poisson = hw.poissonProduct([x, y], [a, b]);
      most = Math.max(most, multinomial, poisson);
      cells.push({ x, y, multinomial, poisson, difference: multinomial - poisson });
    }
  }
  return { cells, most };
}

/** The scene of the map (drawPlane): the probabilities as the strength of the colour; in the differences one colour is for the pairs that the multinomial law makes more likely, the other for the less likely ones, and the full colour is worth a fifth of the largest probability. */
export function mapScene(state) {
  const lambda = state.at.mean;
  const { n, show, names } = state.params;
  const { cells, most } = mapCells(lambda, n);
  const scale = show === 'difference' ? 0.2 * most : most;
  return {
    x0: -0.5,
    x1: hw.MAP_SIDE + 0.5,
    y0: -0.5,
    y1: hw.MAP_SIDE + 0.5,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: [0, 2, 4, 6, 8, 10],
    xName: names.x,
    yName: names.y,
    cells: cells.map((c) => {
      const v = c[show];
      return { ...c, x0: c.x - 0.5, x1: c.x + 0.5, y0: c.y - 0.5, y1: c.y + 0.5, alpha: (0.95 * Math.abs(v)) / scale, color: v < 0 ? 1 : 0, part: v < 0 ? 'less' : 'more' };
    }),
    segments: [{ list: [lambda[0], -0.5, lambda[0], lambda[1], -0.5, lambda[1], lambda[0], lambda[1]], color: 'highlight', alpha: 0.55, part: 'mean' }],
    markers: [{ x: lambda[0], y: lambda[1], color: 'highlight', radius: 7, part: 'mean' }],
  };
}
export const MAP_STEP = 0.1;
export const mapHandles = ([x, y]) => [{ id: 'mean', x, y, part: 'mean' }];
/** The expected counts stay on a grid of tenths, from 0.1 to LAMBDA_MAX. */
export const mapConstrain = (id, x, y) => [x, y].map((v) => Number(Math.min(hw.LAMBDA_MAX, Math.max(0.1, Math.round(v * 10) / 10)).toFixed(1)));

/** The distance between the two laws against the number of trials, with its bounds, on logarithmic axes. */
export function distanceData(L, n, F) {
  const x = hw.TRIALS;
  const exact = x.map((m) => hw.totalVariation(m, L));
  const first = hw.firstOrder(L);
  return {
    x,
    logX: true,
    logY: true,
    yMin: 1e-8,
    yMax: 10,
    yTicks: [1e-8, 1e-6, 1e-4, 1e-2, 1],
    xTicks: [10, 100, 1000, 10000, 100000, 1000000],
    decimal: F.decimal,
    series: [
      { values: exact, colorIndex: 0 },
      { values: x.map((m) => first / m), colorIndex: 3, dashed: true },
      { values: x.map((m) => hw.barbourHallBound(m, L)), colorIndex: 1, dashed: true },
      { values: x.map((m) => hw.leCamBound(m, L)), colorIndex: 2, dashed: true },
      { values: x.map((m, i) => (m === n ? exact[i] : null)), colorIndex: 0, dotsOnly: true },
    ],
  };
}

/** The numbers that the sentence under the map quotes. */
export function limitFacts({ lambda, n }) {
  const L = lambda[0] + lambda[1];
  return { lambda, n, L, distance: hw.totalVariation(n, L), first: hw.firstOrder(L) / n, barbourHall: hw.barbourHallBound(n, L), leCam: hw.leCamBound(n, L), correlation: hw.countCorrelation(n, lambda) };
}

// --- 3.3 Le masse da trascinare

/** The handles of the box: the top of the mass on every point, and the threshold on the horizontal axis. */
export function massHandles({ inequality, weights, a, eps }) {
  const law = hw.discreteLaw(weights);
  return [
    ...hw.ATOMS.map((x, i) => ({ id: `m${i}`, x, y: law.p[i], part: 'masses' })),
    { id: 'threshold', x: inequality === 'markov' ? a : law.mean + eps, y: 0, part: 'threshold' },
  ];
}
export const MASS_STEP = 0.02;
const massesAt = (at) => hw.ATOMS.map((_, i) => at[`m${i}`][1]);
const meanAt = (at) => massesAt(at).reduce((s, p, i) => s + p * hw.ATOMS[i], 0);

/** A mass moves up and down between 0 and 1, if some other mass is left to share the rest; the threshold moves along the axis and is drawn to the points of the law. */
export function massConstrain(id, x, y, state, magnet) {
  if (id !== 'threshold') {
    const i = Number(id.slice(1));
    const others = massesAt(state.at).reduce((s, p, k) => s + (k === i ? 0 : p), 0);
    return [hw.ATOMS[i], others < 1e-9 ? 1 : Math.min(0.98, Math.max(0, y < 0.004 ? 0 : y))];
  }
  const mean = meanAt(state.at);
  const near = hw.ATOMS.find((v) => Math.abs(v - x) <= Math.min(0.3, magnet));
  const at = Math.round((near ?? x) * 100) / 100;
  if (state.params.inequality === 'markov') return [Math.min(10.4, Math.max(0.5, at)), 0];
  return [Math.min(10.4, Math.max(mean + 0.25, near === undefined ? at : near)), 0];
}

/** When a mass changes the others share what is left in proportion, so that the sum stays 1; the threshold of Chebyshev's inequality keeps its distance from the mean. */
export function massSettle(at, id, before) {
  if (id === 'threshold') return at;
  const i = Number(id.slice(1));
  const left = 1 - at[id][1];
  const others = massesAt(before).reduce((s, p, k) => s + (k === i ? 0 : p), 0);
  const out = { ...at };
  hw.ATOMS.forEach((x, k) => {
    if (k !== i) out[`m${k}`] = [x, others > 0 ? (before[`m${k}`][1] * left) / others : 0];
  });
  return out;
}

/** The masses of the box read back as parameters of its model. */
export function massParams(state, params) {
  const weights = massesAt(state.at);
  const x = state.at.threshold[0];
  return params.inequality === 'markov' ? { ...params, weights, a: x } : { ...params, weights, eps: x - meanAt(state.at) };
}

/** The scene of the box: the masses as bars, those beyond the threshold in another colour (part 'beyond'), the mean and the threshold (on both sides of the mean for Chebyshev). */
export function massScene(state) {
  const p = massesAt(state.at);
  const mean = meanAt(state.at);
  const markov = state.params.inequality === 'markov';
  const x = state.at.threshold[0];
  const eps = x - mean;
  const beyond = (v) => (markov ? v >= x - 1e-9 : Math.abs(v - mean) >= eps - 1e-9);
  const bar = (v, h) => [[v - 0.32, 0], [v - 0.32, h], [v + 0.32, h], [v + 0.32, 0]];
  const top = Math.min(1.04, Math.max(0.32, 1.25 * Math.max(...p)));
  const lines = markov ? [x, 0, x, top] : [x, 0, x, top, mean - eps, 0, mean - eps, top];
  return {
    x0: -0.7,
    x1: 10.7,
    y0: -0.06 * top,
    y1: top,
    aspect: 0.5,
    xTicks: hw.ATOMS,
    yTicks: hw.niceTicks(0, top, 5),
    polygons: p.map((h, i) => ({ points: bar(i, h), color: beyond(i) ? 1 : 0, alpha: 0.75, part: beyond(i) ? 'beyond' : 'masses' })),
    segments: [
      { list: lines, color: 'highlight', alpha: 1, part: 'threshold' },
      { list: [mean, 0, mean, top], color: 2, alpha: 1, part: 'mean' },
    ],
    markers: [...p.map((h, i) => ({ x: i, y: h, color: beyond(i) ? 1 : 0, radius: 5, part: 'masses' })), { x, y: 0, color: 'highlight', radius: 7, part: 'threshold' }],
  };
}

/** The survival function of a variable Y >= 0: the area under it is E Y, and the rectangle of base `level` and height P(Y >= level) lies inside it. */
export function survivalData({ steps, level, exact, area }, F, names) {
  const end = Math.max(steps[steps.length - 1][0], level) * 1.04;
  const points = [...steps, [end, 0]];
  return {
    x0: 0,
    x1: end,
    y0: 0,
    y1: 1.06,
    aspect: 0.42,
    xTicks: hw.niceTicks(0, end, 6),
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xName: names.x,
    yName: names.y,
    decimal: F.decimal,
    area,
    polygons: [
      { points: [[0, 0], ...points], color: 0, alpha: 0.18, part: 'area' },
      { points: [[0, 0], [0, exact], [level, exact], [level, 0]], color: 1, alpha: 0.45, stroke: 1, width: 1.4, part: 'rectangle' },
    ],
    curves: [{ points, color: 0, width: 2, part: 'area' }],
    markers: exact > 0 ? [{ x: level, y: exact, color: 1, radius: 5, part: 'rectangle' }] : [],
    points: [{ xs: points.map(([t]) => t), ys: points.map(([, s]) => s), part: 'area', ghost: true }],
  };
}

// --- 3.4 Le leggi continue

/** The density of a law with the part beyond the threshold in another colour. */
export function densityData(f, F, names) {
  const { law, threshold, inequality } = f;
  const x0 = inequality === 'markov' || law.nonnegative ? 0 : -0.6;
  const x1 = Math.max(law.end, 1.08 * (inequality === 'markov' ? threshold : hw.DENSITY_MEAN + threshold));
  const points = hw.curvePoints(law.pdf, x0, x1, 400);
  const y1 = 1.12 * Math.min(2.2, largest(points, ([, y]) => y));
  const area = (from, to) => {
    const inside = hw.curvePoints(law.pdf, Math.max(x0, from), Math.min(x1, to), 200);
    return inside.length > 1 && to > from ? [[inside[0][0], 0], ...inside, [inside[inside.length - 1][0], 0]] : [];
  };
  const tails = inequality === 'markov' ? [area(threshold, x1)] : [area(hw.DENSITY_MEAN + threshold, x1), area(x0, hw.DENSITY_MEAN - threshold)];
  return {
    x0,
    x1,
    y0: 0,
    y1,
    aspect: 0.42,
    xTicks: hw.niceTicks(x0, x1, 7),
    yTicks: hw.niceTicks(0, y1, 5),
    xName: names.x,
    yName: names.y,
    decimal: F.decimal,
    polygons: tails.filter((t) => t.length).map((t) => ({ points: t, color: 1, alpha: 0.5, part: 'tail' })),
    segments: [
      { list: [hw.DENSITY_MEAN, 0, hw.DENSITY_MEAN, y1], color: 2, alpha: 1, part: 'mean' },
      ...(inequality === 'markov' ? [] : [{ list: [hw.DENSITY_MEAN - threshold, 0, hw.DENSITY_MEAN - threshold, y1], color: 'highlight', alpha: 1, part: 'tail' }]),
    ],
    curves: [{ points, color: 0, width: 2, part: 'density' }],
    points: [{ xs: points.map(([x]) => x), ys: points.map(([, y]) => y), part: 'density', ghost: true }],
  };
}

/** The survival function of X, or of (X - 1)^2 for Chebyshev, as points for survivalData. */
export function densitySurvival(f) {
  const end = f.inequality === 'markov' ? Math.max(f.end, 1.08 * f.threshold) : f.end;
  // closer points near 0, where the survival function of a square falls fastest
  const steps = Array.from({ length: 241 }, (_, i) => {
    const t = end * (i / 240) ** 2;
    return [t, f.survival(t)];
  });
  return { steps, level: f.level, exact: f.exact, area: f.area };
}

const TAIL_COLORS = [0, 2, 3, 4, 5];
const TAIL_LEVELS = Array.from({ length: 41 }, (_, i) => 1 + i / 8);

/** The laws an inequality speaks of: Markov's only of those without negative values. */
export const lawsFor = (inequality) => hw.DENSITY_KEYS.filter((key) => inequality !== 'markov' || hw.DENSITIES[key].nonnegative);

/** The exact tails of those laws against the bound, as the threshold grows: the mean multiplied by a for Markov, k standard deviations for Chebyshev. */
export function tailsData(inequality, F) {
  const markov = inequality === 'markov';
  const keys = lawsFor(inequality);
  const tail = (key, v) => {
    const law = hw.DENSITIES[key];
    return markov ? law.sf(v) : hw.densityBeyond(law, v * Math.sqrt(law.variance));
  };
  const yMin = markov ? 1e-3 : 1e-5;
  return {
    x: TAIL_LEVELS,
    logY: true,
    yMin,
    yMax: 1.2,
    zoomed: true,
    yTicks: hw.axisTicks(yMin, 1, true),
    xTicks: [1, 2, 3, 4, 5, 6],
    decimal: F.decimal,
    series: [
      { values: TAIL_LEVELS.map((v) => (markov ? hw.markovBound(hw.DENSITY_MEAN, v) : hw.chebyshevBound(v))), colorIndex: 1, dots: false, width: 2.6 },
      ...keys.map((key, i) => ({ values: TAIL_LEVELS.map((v) => tail(key, v)), colorIndex: TAIL_COLORS[i], dots: false, width: 1.6 })),
    ],
  };
}

// --- 3.5 Le disuguaglianze piu' strette

const TIGHT_LEVELS = Array.from({ length: 37 }, (_, i) => 1 + i / 8);
/** The curves of 3.5: the name, the function of k, the colour, and whether it is a bound (a line) or the exact normal tail (a dashed line). */
export const TIGHT = Object.freeze([
  { key: 'chebyshev', f: hw.chebyshevBound, color: 1 },
  { key: 'unimodal', f: hw.unimodalBound, color: 3 },
  { key: 'normalTwo', f: (k) => hw.normalTwoSided(k).p, color: 6, dashed: true },
  { key: 'cantelli', f: hw.cantelliBound, color: 2 },
  { key: 'chernoff', f: hw.chernoffNormal, color: 4 },
  { key: 'normalOne', f: hw.normalSf, color: 0, dashed: true },
]);
export function tighterData(F) {
  return {
    x: TIGHT_LEVELS,
    logY: true,
    yMin: 1e-8,
    yMax: 1.5,
    yTicks: [1e-8, 1e-6, 1e-4, 1e-2, 1],
    xTicks: [1, 2, 3, 4, 5],
    decimal: F.decimal,
    series: TIGHT.map((s) => ({ values: TIGHT_LEVELS.map(s.f), colorIndex: s.color, dots: false, dashed: !!s.dashed, width: 1.9 })),
  };
}

/** How many standard deviations each rule asks for to promise at most alpha, from the inverse of its bound. */
export const NEEDED = Object.freeze({
  chebyshev: (alpha) => 1 / Math.sqrt(alpha),
  unimodal: (alpha) => (alpha <= 1 / 6 ? 2 / (3 * Math.sqrt(alpha)) : 2 / Math.sqrt(3 * alpha + 1)),
  normalTwo: (alpha) => hw.normalQuantile(1 - alpha / 2),
  cantelli: (alpha) => Math.sqrt(1 / alpha - 1),
  chernoff: (alpha) => Math.sqrt(-2 * Math.log(alpha)),
  normalOne: (alpha) => hw.normalQuantile(1 - alpha),
});
export const NEEDED_LEVELS = Object.freeze([0.1, 0.05, 0.01, 0.001]);

// --- 3.6 La soglia di un allarme

/** The colours of the rules of 3.6, in the order of hw.RULES. */
const RULE_COLORS = [7, 1, 2, 3, 4, 5, 9];

/** The daily counts on a logarithmic axis, the days of the training in grey, and a horizontal line for every threshold. */
export function alarmData(f, F) {
  const values = Array.from(hw.SERIES.scans);
  return {
    x: YEAR_OF_DAY,
    logY: true,
    yMin: 800,
    yMax: 2e6,
    yTicks: [1000, 10000, 100000, 1000000],
    xTicks: YEAR_TICKS,
    xFormat: dayLabel(F),
    decimal: F.decimal,
    series: [
      { values: values.map((v, i) => (i < f.days ? v : null)), colorIndex: 6, dots: false, width: 1.3 },
      { values: values.map((v, i) => (i >= f.days - 1 ? v : null)), colorIndex: 0, dots: false, width: 1.3 },
      ...f.rows.map((r, i) => ({ values: values.map(() => r.threshold), colorIndex: RULE_COLORS[i], dashed: true, width: 1.8 })),
    ],
  };
}

// ---------------------------------------------------------------------------
// 4. I blocchi: di che cosa e' fatta una sezione
// ---------------------------------------------------------------------------

/*
 * Every block is { type, key?, ... }; the two readers of the blocks (the
 * React page and the program) know these types and nothing else:
 *   paras      { list }                       paragraphs
 *   bold       { text }                       a theorem, a statement
 *   formulas   { text }                       lines of formulas
 *   note       { text }, pending { text }     a small note; a computation still running
 *   subtitle   { text }                       the title of a table
 *   controls   { model, list }                the controls of a model (kitSpec)
 *   buttons    { label, list: [{ label, pressed, run }] }, with or without the label
 *   charts     { list }                       figures side by side when there is room
 *   figure     { title, draw, data, tip, legend, link, note, animation, handles, pending, guide, format }
 *   linked     { figure, table }              a figure and the table its legend hides parts of
 *   table      { id, title, headers: [{ text, part }], rows: [{ part, cells: [{ text, head }] }], note }
 *   editor     { name, label, setup, handles, params, describe, tip, legend, onChange, guide, format }
 *   caption    { text }                       the reading of the numbers on screen, announced when it changes
 *   check      { ok, text }                   a line with its outcome
 *   details    { summary, open, blocks }      blocks that open on request
 *   cards      { kind, headers, rows }        a table of words: on phones each row becomes a card
 *   timeline   { items }, quote { items }     the history, the text of the assignment
 *   sources    { items: [{ text, label, href }] }
 * The key of a block is its place in the list, when it is not given.
 */
const paras = (...list) => ({ type: 'paras', list: list.flat().filter(Boolean).map(glue) });
const bold = (text) => ({ type: 'bold', text: glue(text) });
const formulas = (text) => ({ type: 'formulas', text });
const note = (text) => ({ type: 'note', text: glue(text) });
const caption = (key, text) => ({ type: 'caption', key, text: glue(text) });
const charts = (...list) => ({ type: 'charts', list });
const figure = (key, options) => ({ type: 'figure', key, ...options });
const controls = (model, list, key = model) => ({ type: 'controls', key, model, list });

/** The place of a result that is still being computed, or the reason why it is missing. */
const missing = (state, text) => ({ type: state.error ? 'note' : 'pending', text: state.error ? text.ui.error(state.error) : text.ui.computing });

/** The items of a legend: a line, a dashed line, an area or bars, with the parts of the drawing they hide. */
const series = (...indices) => indices.map((i) => `series:${i}`);
const line = (label, color, parts) => ({ label, color, parts });
const dashed = (label, color, parts) => ({ label, color, parts, dashed: true });
const area = (label, color, parts) => ({ label, color, parts, box: true });
/** The item of things that take the colours of the other items, such as the dots measured on every curve: it has no colour of its own. */
const neutral = (label, parts, look = { box: true }) => ({ label, paletteKey: 'text', parts, ...look });

/** The label of a line chart under the pointer: head(index, data), then what every entry { part, say(index, data) } says, without the parts hidden by the legend. */
const lineTip = (head, entries) => (hit, hidden = []) => {
  const said = entries.filter((e) => !hidden.includes(e.part)).map((e) => e.say(hit.index, hit.data)).filter(Boolean);
  return said.length ? `${head(hit.index, hit.data)}: ${said.join('; ')}` : null;
};

/** The entry of a line as it is drawn now: its name and its value there, or nothing where it has none. */
const valueOf = (i, name, format) => ({
  part: `series:${i}`,
  say: (index, data) => {
    const v = data.series[i].values[index];
    return v === null || v === undefined || Number.isNaN(v) ? null : `${name} ${format(v)}`;
  },
});

/** A chart tied to a table whose row k speaks of the point pointOf(k) of the chart. */
const tableLink = (id, rowOf = (index) => index, pointOf = (row) => row) => Object.freeze({ table: () => document.getElementById(id), row: (hit) => rowOf(hit.index), point: pointOf });

/** Lines to drag that write straight into the parameters of a model. */
const dragging = (model, states, set, items) => ({ items, onChange: (id, value) => set(model, { ...states[model].params, [id]: value }) });

const cell = (text) => ({ text: glue(text) });
const head = (text) => ({ text: glue(text), head: true });
const round = (values, step) => values.map((v) => Number((v * step).toFixed(4)));
const upTo = (from, to, step) => round(Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from / step + i), step);

/**
 * An editor brought to what its block says: the places first, so that the
 * rules of new parameters find the masses of the model and not the old
 * ones, then the parameters, when they change. While the reader drags, the
 * hand decides: the places are already those of the model.
 */
export function followBlock(editor, { handles, params }) {
  const { at, dragging, params: now } = editor.state();
  const moved = ({ id, x, y }) => Math.abs(at[id][0] - x) > 1e-9 || Math.abs(at[id][1] - y) > 1e-9;
  if (dragging === null && handles.some(moved)) editor.restore(Object.fromEntries(handles.map((h) => [h.id, [h.x, h.y]])));
  if (JSON.stringify(now) !== JSON.stringify(params)) editor.setParams(params);
}

/** The parts of a section that stand for another page element: which titles open a box to try things in (level 2), and which groups are far from the top. */
export const isTry = (section) => section.level === 2;
const FAR = Object.freeze(['checks', 'tests', 'history', 'conclusion']);
export const isFar = (group) => FAR.includes(group[0].key);

// ---------------------------------------------------------------------------
// 5. Le sezioni, una funzione ciascuna: ({ text, states, set }) => blocchi
// ---------------------------------------------------------------------------

const LINKS = Object.freeze({
  errors: tableLink('hw10-errors-table'),
  power: tableLink('hw10-power-table'),
  distances: tableLink('hw10-distances-table'),
  bounds: tableLink('hw10-bounds-table', (index) => (index % 8 === 0 ? index / 8 : -1), (row) => 8 * row),
});

const newDraw = (label) => ({ kind: 'action', label, run: (p) => ({ ...p, draw: p.draw + 1 }) });
const slider = (key, values, label) => ({ key, kind: 'slider', values, label });
const choice = (key, options, label) => ({ key, kind: 'choice', options, label });

// --- 0 e 1.1 ---------------------------------------------------------------------

function assignmentPanel({ text }) {
  const A = text.assignment;
  return [paras(A.intro), { type: 'details', key: 'original', kind: 'original', open: true, summary: A.originalTitle, blocks: [note(A.originalNote), { type: 'quote', items: text.original }] }];
}

function bridgePanel({ text, states, set }) {
  const T = text.bridge;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.bridge;
  const b = hw.bridgePaths(params);
  const d = bridgeFacts(params.n);
  const names = [T.names.walk, T.names.poisson, T.names.brownian];
  return [
    paras(T.intro),
    formulas(T.loop),
    paras(T.scale),
    bold(T.definition),
    paras(T.limit),
    controls('bridge', [slider('n', hw.JUMP_RATES, C.jumps), newDraw(C.newPaths)]),
    charts(
      figure('paths', {
        title: T.pathsTitle(params.n),
        draw: hw.drawPlane,
        data: bridgeData(b, F, text.axes),
        animation: growing(90, 50, (share) => bridgeData(b, F, text.axes, share)),
        legend: [line(names[0], 0, ['walk']), line(names[1], 1, ['poisson']), line(names[2], 2, ['brownian'])],
        tip: (hit) => {
          const layer = hit.data.points[hit.set];
          return layer ? T.tip(names[hit.set], layer.xs[hit.index], layer.ys[hit.index]) : null;
        },
        note: T.pathsNote,
      }),
      figure('distance', {
        title: T.distanceTitle,
        draw: hw.drawLineChart,
        data: normalDistanceData(params.n, F),
        legend: [line(names[0], 0, series(0, 2)), line(names[1], 1, series(1, 3))],
        tip: lineTip((i) => T.jumps(hw.JUMP_RATES[i]), [valueOf(0, names[0], F.sig3), valueOf(1, names[1], F.sig3)]),
        handles: dragging('bridge', states, set, [{ id: 'n', axis: 'x', value: params.n, values: hw.JUMP_RATES, label: T.jumps(params.n) }]),
        note: T.distanceNote,
      }),
    ),
    caption('read', T.readout({ n: params.n, count: b.count, squares: b.squares, ...d })),
    paras(T.after),
  ];
}

// --- 1.2 e 1.3: la stessa sezione per i due processi --------------------------------

/** The controls of a process: its two parameters, how many trajectories, another draw. */
const processControls = {
  gbm: (C) => [slider('mu', hw.DRIFTS, C.mu), slider('sigma', hw.VOLATILITIES, C.sigma)],
  ou: (C) => [slider('theta', hw.PULLS, C.theta), slider('sigma', hw.DIFFUSIONS, C.diffusion)],
};

function processFigures(key, { text, state }) {
  const T = text.trajectories;
  const F = text.fmt;
  const { sim, facts } = state.sim;
  const { params } = sim;
  const law = hw.PROCESSES[key];
  const middle = T.middle[key];
  const fan = fanData(state.sim, F);
  const v = (x) => F.num(x, 1);
  return charts(
    figure('fan', {
      title: T.fanTitle[key](params, sim.R),
      draw: hw.drawLineChart,
      data: fan,
      animation: fanAnimation(fan),
      legend: [area(T.band, 0, series(FAN.band)), line(T.paths(hw.SHOWN), 0, FAN_PATHS), line(T.mean, 1, series(FAN.mean)), dashed(middle, 2, series(FAN.median)), line(T.measured(sim.R), 3, series(FAN.measured))],
      tip: lineTip((i, data) => T.time(data.x[i]), [
        valueOf(FAN.mean, T.mean, v),
        valueOf(FAN.median, middle, v),
        { part: 'series:0', say: (i, data) => T.inBand(...data.series[0].band[i].map(v)) },
        valueOf(FAN.measured, T.measured(sim.R), v),
      ]),
      note: T.fanNote[key],
      pending: state.pending,
    }),
    figure('law', {
      title: T.lawTitle[key](sim.R),
      draw: hw.drawHistogram,
      data: lawData(state.sim, F),
      animation: lawAnimation(state.sim, F),
      legend: [area(T.values, 0, ['bars']), line(T.density[key], 2, ['curve']), { label: T.mean, paletteKey: 'reference', dashed: true, parts: ['marker'] }],
      tip: ({ data, index }) => {
        const b = data.bars[index];
        return T.lawTip({ ...b, total: data.total, time: data.time, expected: law.cdf(b.to, data.time, params) - law.cdf(b.from, data.time, params) });
      },
      note: T.lawNote(facts.T),
      pending: state.pending,
    }),
  );
}

/** The table "theory against simulation" at the end. */
function endTable(text, result) {
  const T = text.trajectories;
  const F = text.fmt;
  const show = (r, v) => (r.share ? F.pct(v) : F.num(v, 2));
  return {
    type: 'table',
    key: 'end',
    title: T.endTitle(result.sim.T, result.sim.R),
    headers: [T.cols.quantity, T.cols.theory, T.cols.measured].map(cell),
    rows: endRows(result).map((r) => ({ cells: [head(T.rows[r.key]), cell(show(r, r.theory)), cell(show(r, r.measured))] })),
  };
}

const processPanel = (key) => function panel({ text, states }) {
  const T = text[key];
  const state = states[key];
  const C = text.controls;
  return [
    paras(T.intro),
    bold(T.theorem),
    formulas(T.proof),
    paras(T.proofNotes),
    controls(key, [...processControls[key](C), choice('R', hw.PATH_COUNTS.map((v) => [v, text.fmt.int(v)]), C.paths), newDraw(C.newPaths)]),
    ...(state.sim
      ? [processFigures(key, { text, state }), caption('read', T.readout(state.sim.sim.params, state.sim.facts)), endTable(text, state.sim), paras(T.after(state.sim.sim.params))]
      : [missing(state, text)]),
  ];
};

// --- 1.4 ---------------------------------------------------------------------------

function comparePanel({ text, states }) {
  const T = text.compare;
  const F = text.fmt;
  const { gbm, ou, calibration } = states;
  const table = { type: 'cards', key: 'differences', kind: 'words', headers: T.cols, rows: T.rows.map(([subject, ...rest]) => ({ cells: [head(subject), ...rest.map(cell)] })) };
  if (!gbm.sim || !ou.sim) return [paras(T.intro), table, missing(gbm.sim ? ou : gbm, text)];
  const facts = { gbm: gbm.sim.facts, ou: ou.sim.facts };
  const N = T.names;
  const times = gbm.sim.sim.times.slice(1);
  const v = (x) => F.sig(x, 3);
  return [
    paras(T.intro),
    table,
    paras(T.reading),
    charts(
      figure('variance', {
        title: T.varianceTitle,
        draw: hw.drawLineChart,
        data: varianceData(gbm.sim, ou.sim, F),
        legend: [line(N.gbm, 0, series(0)), line(N.ou, 1, series(1)), dashed(T.plain, 6, series(2)), neutral(T.dots, series(3, 4))],
        tip: lineTip((i) => text.trajectories.time(times[i]), [valueOf(0, N.gbm, v), valueOf(1, N.ou, v), valueOf(2, T.plain, v)]),
        note: T.varianceNote,
        pending: gbm.pending || ou.pending,
      }),
      figure('memory', {
        title: T.memoryTitle,
        draw: hw.drawLineChart,
        data: memoryData(gbm.sim, ou.sim, F),
        legend: [line(N.gbm, 0, series(0)), line(N.ou, 1, series(1)), neutral(T.dots, series(2, 3))],
        tip: lineTip((i) => T.lag(facts.gbm.memory.lags[i]), [valueOf(0, N.gbm, F.num3), valueOf(1, N.ou, F.num3)]),
        note: T.memoryNote,
        pending: gbm.pending || ou.pending,
      }),
    ),
    caption('read', T.readout(facts)),
    calibration.sim ? paras(T.calibration(calibration.sim)) : missing(calibration, text),
  ];
}

const PAIR_LINES = [
  ['start', upTo(PAIR_LIMITS.min, PAIR_LIMITS.max, PAIR_LIMITS.step)],
  ['level', upTo(PAIR_LIMITS.min, PAIR_LIMITS.max, PAIR_LIMITS.step)],
  ['shockAt', upTo(0.2, 3.8, 0.1)],
];

function tryPairPanel({ text, states, set }) {
  const T = text.tryPair;
  const F = text.fmt;
  const C = text.controls;
  const N = text.compare.names;
  const { params } = states.pair;
  const pair = hw.pairPaths(params);
  const data = pairData(params, pair, F);
  const v = (x) => F.num(x, 1);
  const end = hw.PAIR_STEPS;
  return [
    paras(T.intro),
    controls('pair', [slider('theta', hw.PULLS, C.theta), slider('sigma', hw.VOLATILITIES, C.sigma), slider('shock', hw.SHOCKS, C.shock), newDraw(C.newNoise)]),
    charts(
      figure('pair', {
        title: T.title,
        draw: hw.drawLineChart,
        data,
        animation: fanAnimation(data),
        legend: [line(N.gbm, 0, series(0)), line(N.ou, 1, series(1)), neutral(T.calm, series(2, 3), { dashed: true }), dashed(T.level, 6, series(4))],
        tip: lineTip((i, data) => text.trajectories.time(data.x[i]), [valueOf(0, N.gbm, v), valueOf(1, N.ou, v)]),
        handles: dragging('pair', states, set, pairHandles(params, T.handles)),
        note: T.note,
      }),
    ),
    { type: 'details', key: 'lines', summary: T.lines, blocks: [controls('pair', PAIR_LINES.map(([key, values]) => slider(key, values, C[key])), 'pair-lines')] },
    caption('read', T.readout({ params, push: params.shock, at: params.shockAt, end: { gbm: pair.pushed.gbm[end], ou: pair.pushed.ou[end] }, calm: { gbm: pair.calm.gbm[end], ou: pair.calm.ou[end] }, left: { gbm: pair.left.gbm[end], ou: pair.left.ou[end] } })),
    charts(
      figure('noise', {
        title: T.noiseTitle,
        draw: hw.drawLineChart,
        data: noiseData(pair, F),
        legend: [line(T.noiseName, 2, series(0))],
        tip: lineTip((i, data) => text.trajectories.time(data.x[i]), [valueOf(0, 'W', F.num3)]),
      }),
      figure('left', {
        title: T.leftTitle,
        draw: hw.drawLineChart,
        data: leftData(params.theta, F),
        legend: [line(N.gbm, 0, series(0)), line(N.ou, 1, series(1))],
        tip: lineTip((i, data) => T.later(data.x[i]), [valueOf(0, N.gbm, F.pct1), valueOf(1, N.ou, F.pct1)]),
      }),
    ),
    paras(T.after),
  ];
}

// --- 1.5 ---------------------------------------------------------------------------

/** The sliders of 1.5: fewer values than those of 1.2 and 1.3, where every curve stays readable. */
const ERROR_SIGMAS = Object.freeze([0.1, 0.2, 0.3, 0.5, 0.7, 1]);
const ERROR_THETAS = Object.freeze([0.5, 1, 2, 4, 8]);

function errorPanel({ text, states }) {
  const T = text.error;
  const F = text.fmt;
  const C = text.controls;
  const state = states.error;
  // the curves of the parameters chosen now, the dots of the last simulation: the two agree when nothing is pending
  const shown = state.sim || state.params;
  const curves = hw.strongCurves(shown);
  const measured = state.sim ? state.sim.measured : null;
  const names = SCHEMES.map((s) => T.names[s]);
  const v = (x) => F.sig(x, 3);
  return [
    paras(T.intro),
    formulas(T.schemes),
    paras(T.definition),
    formulas(T.orders),
    paras(T.proof),
    controls('error', [slider('sigma', ERROR_SIGMAS, C.sigma), slider('theta', ERROR_THETAS, C.theta)]),
    {
      type: 'linked',
      key: 'errors',
      figure: figure('errors', {
        title: T.title(shown),
        draw: hw.drawLineChart,
        data: errorData(curves, measured, F),
        legend: [...names.map((name, i) => line(name, i, series(i))), neutral(T.dots, series(3, 4, 5))],
        tip: lineTip((i) => T.steps(hw.STRONG_STEPS[i]), names.map((name, i) => valueOf(i, name, v))),
        link: LINKS.errors,
        note: T.note,
        pending: state.pending,
      }),
      table: {
        type: 'table',
        key: 'errors-table',
        id: 'hw10-errors-table',
        wide: true,
        title: T.tableTitle,
        headers: [cell(T.cols.steps), ...SCHEMES.flatMap((s, i) => [{ text: T.cols[s], part: `series:${i}` }, { text: T.cols.measured, part: `series:${i + 3}` }])],
        rows: hw.STRONG_STEPS.map((n, k) => ({ cells: [head(F.int(n)), ...SCHEMES.flatMap((s) => [cell(v(curves[s][k])), cell(measured ? v(measured[s][k]) : '...')])] })),
      },
    },
    caption('read', T.readout({ euler: halving(curves.euler), milstein: halving(curves.milstein), ou: halving(curves.ou), R: state.sim ? state.sim.R : null })),
    paras(T.after),
  ];
}

function tryEulerPanel({ text, states }) {
  const T = text.tryEuler;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.euler;
  const e = hw.eulerPaths(params);
  const names = [T.exact, T.scheme];
  return [
    paras(T.intro),
    controls(
      'euler',
      [
        choice('process', [['ou', text.compare.names.ou], ['gbm', text.compare.names.gbm]], C.process),
        slider('steps', hw.EULER_STEPS, (n) => C.steps(n, hw.HORIZON / n)),
        ...(params.process === 'ou' ? [slider('theta', hw.PULLS, C.theta)] : []),
        slider('sigma', hw.VOLATILITIES, params.process === 'ou' ? C.hundredSigma : C.sigma),
        newDraw(C.newNoise),
      ],
      `euler-${params.process}`,
    ),
    charts(
      figure('euler', {
        title: T.title[params.process](e),
        draw: hw.drawPlane,
        data: eulerData(e, F, text.axes),
        animation: growing(e.steps <= 64 ? e.steps : 64, Math.max(60, 2400 / Math.min(64, e.steps)), (share) => eulerData(e, F, text.axes, share)),
        legend: [line(names[0], 2, ['exact']), line(names[1], 1, ['scheme']), dashed(params.process === 'ou' ? T.level : T.zero, 6, ['level'])],
        tip: (hit) => {
          const layer = hit.data.points[hit.set];
          return layer ? text.bridge.tip(names[hit.set === 0 ? 1 : 0], layer.xs[hit.index], layer.ys[hit.index]) : null;
        },
      }),
    ),
    caption('read', T.readout({ ...e, dt: e.dt, theta: params.theta })),
    paras(T.after),
  ];
}

// --- 1.6 ---------------------------------------------------------------------------

function recognizePanel({ text, states }) {
  const T = text.recognize;
  const F = text.fmt;
  const { nulls, power } = states;
  const law = nulls.sim && nulls.sim.quiz;
  const names = hw.POWER_POINTS.map(T.points);
  return [
    paras(T.intro),
    formulas(T.model),
    paras(T.estimates),
    formulas(T.estimators),
    paras(T.errors),
    bold(T.test),
    paras(T.testNotes),
    law
      ? charts(
        figure('null', {
          title: T.nullTitle(law.R, law.n),
          draw: hw.drawHistogram,
          data: nullData(law, F),
          legend: [area(T.simulated, 0, ['bars']), { label: T.normal, color: 3, dashed: true, parts: ['fisher'] }, { label: T.critical(hw.dfCritical(hw.SIGNIFICANCE, law.n)), paletteKey: 'reference', dashed: true, parts: ['marker'] }],
          tip: ({ data, index }) => T.nullTip({ ...data.bars[index], total: data.total, expected: hw.normalCdf(data.bars[index].to) - hw.normalCdf(data.bars[index].from) }),
        }),
      )
      : missing(nulls, text),
    law ? caption('null', T.nullReadout({ R: law.R, mean: hw.summary(law.sorted).mean, critical: hw.dfCritical(hw.SIGNIFICANCE, law.n), wrong: hw.countAtMost(law.sorted, hw.normalQuantile(hw.SIGNIFICANCE)) / law.R, right: hw.countAtMost(law.sorted, hw.dfCritical(hw.SIGNIFICANCE, law.n)) / law.R })) : null,
    paras(T.powerIntro),
    power.sim
      ? {
        type: 'linked',
        key: 'power',
        figure: figure('power', {
          title: T.powerTitle(power.sim.R),
          draw: hw.drawLineChart,
          data: powerData(power.sim, F),
          legend: [...names.map((name, i) => line(name, i, series(i))), dashed(T.level, 6, series(hw.POWER_POINTS.length))],
          tip: lineTip((i) => T.length(power.sim.lengths[i]), names.map((name, i) => valueOf(i, name, F.pct1))),
          link: LINKS.power,
        }),
        table: {
          type: 'table',
          key: 'power-table',
          id: 'hw10-power-table',
          title: T.powerTable,
          headers: [cell(T.lengthCol), ...names.map((name, i) => ({ text: name, part: `series:${i}` }))],
          rows: power.sim.lengths.map((length, k) => ({ cells: [head(F.plain(length)), ...power.sim.rates.map((r) => cell(F.pct1(r[k])))] })),
        },
      }
      : missing(power, text),
    paras(T.after),
  ].filter(Boolean);
}

function tryGuessPanel({ text, states, set }) {
  const T = text.tryGuess;
  const F = text.fmt;
  const { params } = states.quiz;
  const q = hw.quizPath(params);
  const answer = hw.quizAnswer(params);
  const guess = (key) => ({ key, label: text.compare.names[key], pressed: answer === key, run: () => set('quiz', hw.quizGuess(params, key)) });
  return [
    paras(T.intro),
    controls('quiz', [choice('level', Object.keys(hw.QUIZ_LEVELS).map((key) => [key, T.levels[key]]), T.levelLabel)]),
    charts(
      figure('quiz', {
        title: T.title(params.round + 1),
        draw: hw.drawLineChart,
        data: quizData(q, F),
        legend: [line(T.path, 0, series(0))],
        tip: lineTip((i) => T.step(i), [valueOf(0, T.value, F.num3)]),
      }),
    ),
    { type: 'buttons', key: 'answers', label: T.question, list: [guess('gbm'), guess('ou')] },
    caption('read', answer ? T.answer({ ...q, guess: answer, score: params }) : T.ask(params)),
    { type: 'buttons', key: 'next', list: [{ key: 'next', label: T.next, run: () => set('quiz', hw.quizNext(params)) }] },
    paras(T.after),
  ];
}

// --- 1.7 ---------------------------------------------------------------------------

/** The rows of the table of 1.7: { key, values: [scans, ether] }, already in words. */
function seriesRows(text, nulls) {
  const F = text.fmt;
  const all = hw.SERIES_KEYS.map(factsOfSeries);
  const p = (f) => (nulls.sim ? F.p(hw.dfPValue(f.t, nulls.sim.days)) : '...');
  const days = (v) => (v === null ? text.real.none : F.num(v, 1));
  const rows = {
    sd: (f) => F.num(f.gbm.sigma, 4),
    growth: (f) => text.real.growth(f.gbm.growth, f.gbm.seGrowth),
    b: (f) => F.num(f.ou.b, 4),
    half: (f) => days(f.ou.halfLife),
    corrected: (f) => days(f.ou.corrected === null ? null : hw.halfLife(f.ou.corrected)),
    level: (f) => F.int(Math.exp(f.ou.level)),
    t: (f) => F.num(f.t, 3),
    p,
    insideOu: (f) => F.pct1(f.inside.ou),
    insideGbm: (f) => F.pct1(f.inside.gbm),
    box: (f) => F.p(f.residuals.gbm.box.p, f.residuals.gbm.box.log10p),
    squares: (f) => F.p(f.residuals.gbm.squares.p, f.residuals.gbm.squares.log10p),
    kurtosis: (f) => F.num(f.residuals.gbm.kurtosis, 1),
  };
  return Object.entries(rows).map(([key, show]) => ({ cells: [head(text.real.rows[key]), ...all.map((f) => cell(show(f)))] }));
}

function realPanel({ text, states }) {
  const T = text.real;
  const F = text.fmt;
  const C = text.controls;
  const { real, nulls } = states;
  const { series: key, model } = real.params;
  const f = factsOfSeries(key);
  const scans = factsOfSeries('scans');
  const ether = factsOfSeries('ether');
  const show = key === 'scans' ? F.int : (v) => F.num(v, 2);
  const pOf = (x) => (nulls.sim ? hw.dfPValue(x.t, nulls.sim.days) : null);
  return [
    paras(T.intro),
    { type: 'sources', key: 'sources', items: T.sources },
    controls('real', [choice('series', hw.SERIES_KEYS.map((k) => [k, T.names[k]]), C.series), choice('model', [['ou', text.compare.names.ou], ['gbm', text.compare.names.gbm]], C.model)]),
    charts(
      figure('series', {
        title: T.title[key](model),
        draw: hw.drawLineChart,
        data: seriesData(f, model, F),
        legend: [area(T.band, 1, series(0)), line(T.names[key], 0, series(1)), dashed(T.line[model], 1, series(2))],
        tip: lineTip((i) => T.date(hw.seriesDate(i)), [valueOf(1, T.names[key], show), { part: 'series:0', say: (i, data) => T.inBand(...data.series[0].band[i].map(show)) }]),
      }),
      figure('residuals', {
        title: T.residualsTitle(model),
        draw: hw.drawHistogram,
        data: residualData(f, model, F),
        legend: [area(T.residuals, 0, ['bars']), line(T.normal, 2, ['curve'])],
        tip: ({ data, index }) => T.residualTip({ ...data.bars[index], total: data.total, expected: hw.normalCdf(data.bars[index].to) - hw.normalCdf(data.bars[index].from) }),
        note: T.residualsNote,
      }),
    ),
    caption('read', T.readout({ key, model, inside: f.inside[model], days: f.days, residuals: f.residuals[model] })),
    { type: 'table', key: 'series', wide: true, title: T.tableTitle, headers: [cell(T.cols.quantity), cell(T.names.scans), cell(T.names.ether)], rows: seriesRows(text, nulls), note: T.tableNote },
    paras(T.after({ scans, ether, p: { scans: pOf(scans), ether: pOf(ether) } })),
  ];
}

// --- 2 -------------------------------------------------------------------------------

const MAP_SETUP = Object.freeze({ handles: mapHandles(hw.LIMIT_DEFAULT.lambda), scene: mapScene, constrain: mapConstrain, step: MAP_STEP, jump: true });

function tryLimitPanel({ text, states, set }) {
  const T = text.tryLimit;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.limit;
  const f = limitFacts(params);
  const v = (x) => F.sig(x, 3);
  const names = [T.lines.exact, T.lines.first, T.lines.barbourHall, T.lines.leCam];
  const data = distanceData(f.L, params.n, F);
  return [
    paras(T.intro),
    controls('limit', [slider('n', hw.TRIALS, C.trials), choice('show', ['difference', 'multinomial', 'poisson'].map((key) => [key, T.maps[key]]), C.map)]),
    {
      type: 'editor',
      // the probabilities have one colour, their difference two: another legend, so another drawing
      key: params.show === 'difference' ? 'map-difference' : 'map-probability',
      name: 'map',
      label: T.canvasLabel,
      setup: MAP_SETUP,
      handles: mapHandles(params.lambda),
      params: { n: params.n, show: params.show, names: T.axes },
      describe: (id, state) => T.handle(state.at.mean),
      tip: (hit, state) => (hit.kind === 'cell' ? T.cell(mapCells(state.at.mean, state.params.n).cells[hit.index]) : null),
      legend: params.show === 'difference' ? [area(T.more, 0, ['more']), area(T.less, 1, ['less']), { label: T.mean, paletteKey: 'highlight', parts: ['mean'] }] : [area(T.probability, 0, ['more']), { label: T.mean, paletteKey: 'highlight', parts: ['mean'] }],
      onChange: (state) => set('limit', { ...states.limit.params, lambda: state.at.mean }),
    },
    caption('read', T.readout(f)),
    {
      type: 'linked',
      key: 'distances',
      figure: figure('distances', {
        title: T.distanceTitle(params.lambda),
        draw: hw.drawLineChart,
        data,
        legend: [line(names[0], 0, series(0, 4)), dashed(names[1], 3, series(1)), dashed(names[2], 1, series(2)), dashed(names[3], 2, series(3))],
        tip: lineTip((i) => T.trials(hw.TRIALS[i]), names.map((name, i) => valueOf(i, name, v))),
        link: LINKS.distances,
        handles: dragging('limit', states, set, [{ id: 'n', axis: 'x', value: params.n, values: hw.TRIALS, label: T.trials(params.n) }]),
        note: T.distanceNote,
      }),
      table: {
        type: 'table',
        key: 'distances-table',
        id: 'hw10-distances-table',
        wide: true,
        title: T.tableTitle,
        headers: [cell(T.cols.n), ...names.map((name, i) => ({ text: name, part: `series:${i}` }))],
        rows: hw.TRIALS.map((n, k) => ({ current: n === params.n, cells: [head(F.int(n)), ...[0, 1, 2, 3].map((i) => cell(v(data.series[i].values[k])))] })),
      },
    },
    paras(T.after),
  ];
}

function samplesPanel({ text, states }) {
  const T = text.samples;
  const F = text.fmt;
  const { samples } = states;
  if (!samples.sim) return [paras(T.intro), missing(samples, text)];
  const { rows } = samples.sim;
  return [
    paras(T.intro),
    {
      type: 'table',
      key: 'samples',
      wide: true,
      title: T.title(samples.sim),
      headers: [T.cols.n, T.cols.distance, T.cols.correlation, T.cols.exact, T.cols.rejected].map(cell),
      rows: rows.map((r) => ({ cells: [head(F.int(r.n)), cell(F.sig(r.distance, 3)), cell(F.num(r.correlation, 4)), cell(F.sig(r.exactCorrelation, 3)), cell(F.pct1(r.rejected))] })),
    },
    caption('read', T.readout(samples.sim)),
    paras(T.after),
  ];
}

// --- 3 -------------------------------------------------------------------------------

const MASS_SETUP = Object.freeze({ handles: massHandles(MODELS.masses.params), scene: massScene, constrain: massConstrain, settle: massSettle, step: MASS_STEP });

function tryMassesPanel({ text, states, set }) {
  const T = text.tryMasses;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.masses;
  const f = hw.massFacts(params);
  const markov = params.inequality === 'markov';
  const preset = (key) => ({ key, label: T.presets[key], run: () => set('masses', { ...params, ...hw.MASS_PRESETS[key], weights: [...hw.MASS_PRESETS[key].weights], inequality: key === 'chebyshev' || key === 'markov' ? key : params.inequality }) });
  return [
    paras(T.intro),
    controls('masses', [choice('inequality', [['markov', T.names.markov], ['chebyshev', T.names.chebyshev]], C.inequality)]),
    {
      type: 'editor',
      key: 'masses',
      name: 'masses',
      label: T.canvasLabel,
      setup: MASS_SETUP,
      handles: massHandles(params),
      params: { inequality: params.inequality },
      describe: (id, state) => (id === 'threshold' ? T.threshold(params.inequality, state.at.threshold[0], state.at.threshold[0] - meanAt(state.at)) : T.mass(hw.ATOMS[Number(id.slice(1))], state.at[id][1])),
      legend: [area(T.masses, 0, ['masses']), area(markov ? T.beyond.markov : T.beyond.chebyshev, 1, ['beyond']), line(T.mean, 2, ['mean']), { label: T.thresholdName[params.inequality], paletteKey: 'highlight', parts: ['threshold'] }],
      onChange: (state) => set('masses', massParams(state, states.masses.params)),
    },
    { type: 'buttons', key: 'presets', label: T.presetsLabel, list: ['decreasing', 'flat', 'markov', 'chebyshev'].map(preset) },
    caption('read', T.readout(f)),
    charts(
      figure('survival', {
        title: T.survivalTitle[params.inequality],
        draw: hw.drawPlane,
        data: survivalData(f, F, T.survivalAxes[params.inequality]),
        legend: [area(T.area[params.inequality](f.area), 0, ['area']), area(T.rectangle, 1, ['rectangle'])],
        tip: (hit) => (hit.kind === 'marker' ? T.corner(f) : T.survivalTip(hit.data.points[0].xs[hit.index], hit.data.points[0].ys[hit.index])),
        note: T.survivalNote,
      }),
    ),
    paras(T.after),
  ];
}

const A_LEVELS = upTo(0.5, 5, 0.1);
const K_LEVELS = upTo(0.5, 5, 0.1);

function continuousPanel({ text, states, set }) {
  const T = text.continuous;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.density;
  const f = hw.densityFacts(params);
  const markov = f.inequality === 'markov';
  const names = lawsFor(params.inequality).map((key) => T.laws[key]);
  const p = (x) => F.sig(x, 3);
  // the line to drag: the threshold itself for Markov, the mean plus k standard deviations for Chebyshev
  const at = (k) => Number((hw.DENSITY_MEAN + k * f.sd).toFixed(9));
  const handle = markov
    ? { items: [{ id: 'a', axis: 'x', value: params.a, values: A_LEVELS, label: T.aLabel(params.a) }], onChange: (id, v) => set('density', { ...states.density.params, a: v }) }
    : { items: [{ id: 'k', axis: 'x', value: at(params.k), values: K_LEVELS.map(at), label: T.kLabel(params.k) }], onChange: (id, v) => set('density', { ...states.density.params, k: K_LEVELS.reduce((best, k) => (Math.abs(at(k) - v) < Math.abs(at(best) - v) ? k : best)) }) };
  return [
    paras(T.intro),
    formulas(T.proofs),
    paras(T.general),
    controls(
      'density',
      [choice('law', hw.DENSITY_KEYS.map((key) => [key, T.laws[key]]), C.law), choice('inequality', [['markov', text.tryMasses.names.markov], ['chebyshev', text.tryMasses.names.chebyshev]], C.inequality), markov ? slider('a', A_LEVELS, C.a) : slider('k', K_LEVELS, C.k)],
      `density-${markov ? 'a' : 'k'}`,
    ),
    f.inequality !== params.inequality ? note(T.negative) : null,
    charts(
      figure('density', {
        title: T.title(params.law, f),
        draw: hw.drawPlane,
        data: densityData(f, F, T.axes),
        legend: [line(T.density, 0, ['density']), area(markov ? T.tail : T.tails, 1, ['tail']), line(T.mean, 2, ['mean'])],
        tip: (hit) => (hit.kind === 'point' ? T.densityTip(hit.data.points[0].xs[hit.index], hit.data.points[0].ys[hit.index]) : null),
        handles: handle,
      }),
      figure('survival', {
        title: text.tryMasses.survivalTitle[f.inequality],
        draw: hw.drawPlane,
        data: survivalData(densitySurvival(f), F, text.tryMasses.survivalAxes[f.inequality]),
        legend: [area(text.tryMasses.area[f.inequality](f.area), 0, ['area']), area(text.tryMasses.rectangle, 1, ['rectangle'])],
        tip: (hit) => (hit.kind === 'marker' ? text.tryMasses.corner(f) : text.tryMasses.survivalTip(hit.data.points[0].xs[hit.index], hit.data.points[0].ys[hit.index])),
      }),
    ),
    caption('read', T.readout(params.law, f)),
    charts(
      figure(`tails-${params.inequality}`, {
        title: T.tailsTitle[params.inequality],
        draw: hw.drawLineChart,
        data: tailsData(params.inequality, F),
        legend: [line(T.bound[params.inequality], 1, series(0)), ...names.map((name, i) => line(name, TAIL_COLORS[i], series(i + 1)))],
        tip: lineTip((i, data) => T.level[params.inequality](data.x[i]), [valueOf(0, T.bound[params.inequality], p), ...names.map((name, i) => valueOf(i + 1, name, p))]),
        note: T.tailsNote,
      }),
    ),
    paras(T.after),
  ].filter(Boolean);
}

function tighterPanel({ text }) {
  const T = text.tighter;
  const F = text.fmt;
  const v = (x) => F.sig(x, 3);
  const names = TIGHT.map((s) => T.names[s.key]);
  return [
    paras(T.intro),
    bold(T.cantelli.statement),
    paras(T.cantelli.proof),
    bold(T.chernoff.statement),
    paras(T.chernoff.proof),
    bold(T.gauss.statement),
    paras(T.gauss.proof),
    {
      type: 'linked',
      key: 'bounds',
      figure: figure('bounds', {
        title: T.title,
        draw: hw.drawLineChart,
        data: tighterData(F),
        legend: TIGHT.map((s, i) => ({ label: names[i], color: s.color, dashed: !!s.dashed, parts: series(i) })),
        tip: lineTip((i, data) => text.continuous.level.chebyshev(data.x[i]), names.map((name, i) => valueOf(i, name, v))),
        link: LINKS.bounds,
        note: T.note,
      }),
      table: {
        type: 'table',
        key: 'bounds-table',
        id: 'hw10-bounds-table',
        wide: true,
        title: T.tableTitle,
        headers: [cell('k'), ...names.map((name, i) => ({ text: name, part: `series:${i}` }))],
        rows: [1, 2, 3, 4, 5].map((k) => ({ cells: [head(F.plain(k)), ...TIGHT.map((s) => cell(v(s.f(k))))] })),
      },
    },
    {
      type: 'table',
      key: 'needed',
      wide: true,
      title: T.neededTitle,
      headers: [cell(T.alpha), ...names.map(cell)],
      rows: NEEDED_LEVELS.map((alpha) => ({ cells: [head(F.pctPlain(alpha)), ...TIGHT.map((s) => cell(F.num(NEEDED[s.key](alpha), 2)))] })),
    },
    paras(T.after),
  ];
}

function alarmPanel({ text, states }) {
  const T = text.alarm;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.alarm;
  const f = hw.alarmFacts(params);
  const names = hw.RULES.map((rule) => T.rules[rule]);
  const values = hw.SERIES.scans;
  return [
    paras(T.intro),
    formulas(T.thresholds),
    controls('alarm', [choice('alpha', hw.ALPHAS.map((a) => [a, F.pctPlain(a)]), C.alpha), choice('training', [['first', T.training.first], ['all', T.training.all]], C.training)]),
    {
      type: 'linked',
      // learnt on all the days there are no other days to show: one item less in the legend
      key: `alarm-${params.training}`,
      figure: figure('alarm', {
        title: T.title(f),
        draw: hw.drawLineChart,
        data: alarmData(f, F),
        legend: [line(T.learnt, 6, series(0)), ...(f.laterDays ? [line(T.later, 0, series(1))] : []), ...names.map((name, i) => dashed(name, RULE_COLORS[i], series(i + 2)))],
        tip: (hit) => {
          const x = values[hit.index];
          return T.dayTip(hw.seriesDate(hit.index), x, f.rows.filter((r) => x >= r.threshold).length, f.rows.length);
        },
      }),
      table: {
        type: 'table',
        key: 'alarm-table',
        id: 'hw10-alarm-table',
        wide: true,
        title: T.tableTitle(f),
        headers: [T.cols.rule, T.cols.needs, T.cols.threshold, T.cols.learnt(f.days), T.cols.later(f.laterDays)].map(cell),
        rows: f.rows.map((r, i) => ({ part: `series:${i + 2}`, cells: [head(names[i]), cell(T.needs[r.rule]), cell(F.int(r.threshold)), cell(T.count(r.learnt, f.days)), cell(f.laterDays ? T.count(r.later, f.laterDays) : F.na)] })),
      },
    },
    caption('read', T.readout(f)),
    paras(T.after),
  ];
}

// --- 4, 5, 6, 7 -------------------------------------------------------------------------

function checksPanel({ text, states }) {
  const V = text.checks;
  const rows = states.checks.sim;
  if (!rows) return [paras(V.intro), missing(states.checks, text)];
  const ok = rows.filter((r) => r.ok).length;
  return [
    paras(V.intro),
    { type: 'check', ok: ok === rows.length, text: V.summary(ok, rows.length) },
    {
      type: 'details',
      key: 'all',
      summary: V.details(rows.length),
      blocks: hw.CHECK_GROUPS.flatMap((group) => [
        { type: 'subtitle', text: V.groups[group] },
        {
          type: 'cards',
          key: group,
          kind: 'checks',
          headers: [V.cols.check, V.cols.expected, V.cols.actual, V.cols.result],
          rows: rows.filter((r) => r.group === group).map((r) => ({ cells: [head(r.name), { text: r.expected, code: true }, { text: r.actual, code: true }, { text: r.ok ? '✓' : '✗', label: r.ok ? V.ok : V.failed, ok: r.ok }] })),
        },
      ]),
    },
  ];
}

/**
 * The rows of the summary of the tests, from what is ready: one test { key,
 * statistic, value, df, p, log10p, expected }, or many repetitions of it {
 * key, share, repetitions, expected, args }, whose share of rejections says
 * more than one p-value.
 */
export function testRows({ gbm, ou, nulls, samples, calibration }) {
  const rows = [];
  const one = (key, statistic, value, test, expected) => rows.push({ key, statistic, value, df: test.df, p: test.p, log10p: test.log10p, reject: test.p < hw.SIGNIFICANCE, expected });
  for (const [key, state] of [['gbm', gbm], ['ou', ou]]) {
    if (!state.sim) continue;
    const { ks, noise } = state.sim.facts;
    one(`${key}End`, 'D', ks.D, ks, 'accept');
    one(`${key}Noise`, 'D', noise.ks.D, noise.ks, 'accept');
    one(`${key}Box`, 'Q', noise.box.Q, noise.box, 'accept');
  }
  if (calibration.sim) for (const key of ['gbm', 'ou']) rows.push({ key: `${key}Many`, share: calibration.sim[key].share, repetitions: hw.CALIBRATION.repetitions, expected: 'accept' });
  for (const key of hw.SERIES_KEYS) {
    const f = factsOfSeries(key);
    if (nulls.sim) one(`${key}Walk`, 't', f.t, { p: hw.dfPValue(f.t, nulls.sim.days) }, 'depends');
    one(`${key}Box`, 'Q', f.residuals.gbm.box.Q, f.residuals.gbm.box, 'depends');
    one(`${key}Squares`, 'Q', f.residuals.gbm.squares.Q, f.residuals.gbm.squares, 'depends');
  }
  if (samples.sim) for (const r of samples.sim.rows) rows.push({ key: 'limit', args: [r.n], share: r.rejected, repetitions: samples.sim.samples, expected: r.n <= hw.SAMPLE_TRIALS[1] ? 'reject' : 'accept' });
  return rows;
}

/** A row of the summary in words. */
function testCells(r, text) {
  const T = text.tests;
  const F = text.fmt;
  const row = typeof T.rows[r.key] === 'function' ? T.rows[r.key](...(r.args || [])) : T.rows[r.key];
  const many = r.share !== undefined;
  return {
    rejected: many ? r.share > 0.5 : r.reject,
    cells: [
      head(row.subject),
      cell(row.hypothesis),
      cell(many ? T.many(r.repetitions) : T.statistic[r.statistic](F.num(r.value, 3), r.df)),
      cell(many ? F.na : F.p(r.p, r.log10p)),
      cell(many ? T.share(r.share) : r.reject ? T.verdicts.reject : T.verdicts.accept),
      cell(T.expected[r.expected]),
    ],
  };
}

function testsPanel({ text, states }) {
  const T = text.tests;
  const waiting = ['gbm', 'ou', 'nulls', 'samples', 'calibration'].some((key) => !states[key].sim);
  return [
    paras(T.intro),
    { type: 'cards', key: 'tests', kind: 'tests', headers: [T.cols.subject, T.cols.hypothesis, T.cols.statistic, T.cols.p, T.cols.verdict, T.cols.expected], rows: testRows(states).map((r) => testCells(r, text)) },
    waiting ? { type: 'pending', text: T.pending } : null,
    paras(T.after),
  ].filter(Boolean);
}

const historyPanel = ({ text }) => [paras(text.history.intro), { type: 'timeline', items: text.history.items.map((e) => ({ ...e, text: glue(e.text) })) }, paras(text.history.after)];

function conclusionPanel({ text, states }) {
  const { gbm, ou, samples, checks } = states;
  if (!gbm.sim || !ou.sim || !samples.sim || !checks.sim) return [missing(gbm, text)];
  return [paras(text.conclusion.paras({ gbm: gbm.sim, ou: ou.sim, samples: samples.sim, checks: { ok: checks.sim.filter((r) => r.ok).length, total: checks.sim.length }, scans: factsOfSeries('scans'), ether: factsOfSeries('ether'), alarms: hw.alarmFacts(hw.ALARM_DEFAULT) }))];
}

/** A section made of words only: paragraphs, statements and formulas in the order the texts give them. */
const wordsPanel = (key) => ({ text }) => text[key].blocks.map((b) => {
  if (typeof b === 'string' || Array.isArray(b)) return paras(b);
  if (b.bold) return bold(b.bold);
  return b.note ? note(b.note) : formulas(b.formulas);
});

/**
 * What every section shows, by its key: ({ text, states, set }) => blocks.
 * `states` holds the state of the models the section uses (SECTIONS),
 * `set(model, params)` changes the parameters of one.
 */
export const PANELS = Object.freeze({
  assignment: assignmentPanel,
  processes: wordsPanel('processes'),
  bridge: bridgePanel,
  gbm: processPanel('gbm'),
  ou: processPanel('ou'),
  compare: comparePanel,
  tryPair: tryPairPanel,
  error: errorPanel,
  tryEuler: tryEulerPanel,
  recognize: recognizePanel,
  tryGuess: tryGuessPanel,
  real: realPanel,
  limit: wordsPanel('limit'),
  statement: wordsPanel('statement'),
  transform: wordsPanel('transform'),
  distance: wordsPanel('distance'),
  tryLimit: tryLimitPanel,
  samples: samplesPanel,
  converse: wordsPanel('converse'),
  inequalities: wordsPanel('inequalities'),
  markov: wordsPanel('markov'),
  chebyshev: wordsPanel('chebyshev'),
  equality: wordsPanel('equality'),
  tryMasses: tryMassesPanel,
  continuous: continuousPanel,
  tighter: tighterPanel,
  alarm: alarmPanel,
  checks: checksPanel,
  tests: testsPanel,
  history: historyPanel,
  conclusion: conclusionPanel,
});

/** Every block with a key that is unique among its neighbours: its type with its own key, with that of its first figure or with its place. A key that stays the same keeps on screen what the reader did to the block (the zoom, the hidden lines). */
const withKeys = (blocks) =>
  blocks.map((b, i) => ({
    ...b,
    key: `${b.type}:${b.key ?? (b.type === 'charts' ? b.list[0].key : i)}`,
    ...(b.blocks ? { blocks: withKeys(b.blocks) } : {}),
    ...(b.type === 'charts' ? { list: withKeys(b.list) } : {}),
  }));

/** Every chart of a section with its guide (guides.js, found by 'section/figure') and the functions that write the numbers in it. */
const withGuides = (blocks, key, text) => {
  const guided = (b) => (text.guides[`${key}/${b.key}`] ? { ...b, guide: text.guides[`${key}/${b.key}`], format: text.fmt } : b);
  const walk = (list) =>
    list.map((b) => {
      if (b.type === 'figure' || b.type === 'editor') return guided(b);
      if (b.type === 'linked') return { ...b, figure: guided(b.figure) };
      if (b.type === 'charts') return { ...b, list: b.list.map(guided) };
      return b.blocks ? { ...b, blocks: walk(b.blocks) } : b;
    });
  return walk(blocks);
};

/** The blocks of a section, given the states of its models in the order of `uses`. */
export function blocksOf(section, states, { text, set }) {
  const byModel = Object.fromEntries(section.uses.map((key, i) => [key, states[i]]));
  return withKeys(withGuides(PANELS[section.key]({ text, set, states: byModel }), section.key, text));
}

// ---------------------------------------------------------------------------
// 6. Aiuti dei testi e del disegno
// ---------------------------------------------------------------------------

/** A positive number as mantissa, rounded to `digits` decimals, and power of ten, from its base-10 logarithm: a p-value stays readable also below 10^-308, where p itself is 0. */
export function pParts(p, log10p, digits = 2) {
  if (!Number.isFinite(log10p)) return { m: 0, e: 0 };
  const e = Math.floor(log10p);
  const unit = 10 ** digits;
  const m = Math.round(10 ** (log10p - e) * unit) / unit;
  return m >= 10 ? { m: 1, e: e + 1 } : { m, e };
}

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
