// src/pages/statistics/hw10/view.js
// La logica di presentazione dell'Homework #10, comune alla pagina del sito
// e al programma scaricabile: le sezioni e il loro indice, i parametri e i
// comandi delle sezioni, i dati dei grafici con la loro animazione, le
// legende a pulsanti, le etichette sotto il puntatore e le righe del
// riepilogo dei test. Le sezioni del compito si aggiungono qui, ognuna nella
// sua parte. I calcoli sono in homework10.js, le parole in texts.js.
import * as hw from './homework10.js';

/** The sections of the page, in order, with the level of their title: the index of the page and of the program is built from here. */
export const SECTIONS = [
  { id: 'hw10-assignment', key: 'assignment', level: 0 },
  { id: 'hw10-task', key: 'task', level: 0 },
  { id: 'hw10-generator', key: 'generator', level: 1 },
  { id: 'hw10-checks', key: 'checks', level: 1 },
  { id: 'hw10-tests', key: 'tests', level: 0 },
  { id: 'hw10-history', key: 'history', level: 0 },
  { id: 'hw10-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index: the sections with their titles in the current language. */
export const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

// ---------------------------------------------------------------------------
// I modelli delle sezioni con i comandi (chartkit/kitSpec.js)
// ---------------------------------------------------------------------------

/**
 * The parameters of every section with controls, as the page opens, and the
 * simulation that depends on them, if it has one: `simulate(params)`, a
 * generator of the library, run in slices. The sample of 1.1 is drawn in a
 * few milliseconds and needs none.
 */
export const MODELS = Object.freeze({
  sample: { params: { law: 'uniform', n: hw.DEFAULT_SIZE, draw: 0 } },
});

/** The controls of every section, in the language of `C` (text.controls). */
export const controls = {
  sample: (C) => [
    { key: 'law', kind: 'choice', label: C.law, options: Object.keys(hw.LAWS).map((key) => [key, C.laws[key]]) },
    { key: 'n', kind: 'slider', values: hw.SAMPLE_SIZES, label: C.size },
    { kind: 'action', label: C.newSample, run: (p) => ({ ...p, draw: p.draw + 1 }) },
  ],
};

// ---------------------------------------------------------------------------
// I dati dei grafici
// ---------------------------------------------------------------------------

/**
 * The bars and the curve of the first `m` values of a sample, as shares of
 * the whole sample: the values in every class, and the density times the
 * width of a class. Shares and not counts, so that a zoomed chart still
 * shows the same part of the law when the size of the sample changes.
 */
function sampleLayers(sample, m) {
  const law = hw.LAWS[sample.law];
  const counts = new Array(law.bins).fill(0);
  for (let i = 0; i < m; i++) counts[sample.classes[i]] += 1;
  const width = (law.hi - law.lo) / law.bins;
  return {
    bars: counts.map((count, k) => ({ from: hw.classEdge(law, k), to: hw.classEdge(law, k + 1), value: count / sample.n, count })),
    curve: hw.curvePoints((x) => (m / sample.n) * law.pdf(x) * width, law.lo, law.hi),
    total: m,
  };
}

/** 1.1: the observed frequencies of the classes (the bars) against the expected ones (the curve). */
export function sampleData(sample, decimal = '.') {
  const law = hw.LAWS[sample.law];
  const layers = sampleLayers(sample, sample.n);
  // the axis stays the one of the whole sample while the animation adds the values
  const top = 1.08 * Math.max(...layers.bars.map((b) => b.value), ...layers.curve.map(([, y]) => y));
  return { ...layers, x0: law.lo, x1: law.hi, yMax: top, yTicks: hw.niceTicks(0, top, 5), xTicks: hw.niceTicks(law.lo, law.hi, 5), decimal };
}

const SAMPLE_FRAMES = 60;

/** The same chart while the values arrive, in the order of the generator: bars and curve grow together. */
export function sampleAnimation(sample, data) {
  return { frames: SAMPLE_FRAMES, ms: 60, at: (t) => ({ ...data, ...sampleLayers(sample, Math.round((sample.n * (t + 1)) / SAMPLE_FRAMES)) }) };
}

// ---------------------------------------------------------------------------
// Le legende: ogni voce { label, color | paletteKey, dashed?, box?, parts }
// e' un pulsante che nasconde le sue parti del disegno (`hidden` dei dati)
// ---------------------------------------------------------------------------

export const legends = {
  sample: (L) => [
    { label: L.observed, color: 0, box: true, parts: ['bars'] },
    { label: L.expected, color: 2, parts: ['curve'] },
  ],
};

// ---------------------------------------------------------------------------
// Le etichette sotto il puntatore: (hit, hidden) => testo, senza le parti
// che la legenda nasconde. I nomi e le frasi vengono da text.tips
// ---------------------------------------------------------------------------

export const tips = {
  // the counts are those on screen: while the animation runs, of the first `total` values
  sample: (sample, T) => (hit, hidden = []) => {
    const law = hw.LAWS[sample.law];
    return T.bar({
      from: law.open && hit.index === 0 ? null : hit.bar.from,
      to: law.open && hit.index === law.bins - 1 ? null : hit.bar.to,
      count: hit.bar.count,
      total: hit.total,
      n: sample.n,
      expected: hidden.includes('curve') ? null : sample.probabilities[hit.index] * hit.total,
    });
  },
};

// ---------------------------------------------------------------------------
// Il riepilogo dei test
// ---------------------------------------------------------------------------

/**
 * The rows of the summary of the tests: { key, statistic, value, df, p,
 * log10p, reject, expected }. The tests of the task join the two of the
 * generator when it arrives.
 */
export function testRows(sample) {
  const row = (key, statistic, test, expected) => ({ key, statistic, value: test[statistic], df: test.df, p: test.p, log10p: test.log10p, reject: test.p < hw.SIGNIFICANCE, expected });
  return [row('mean', 'z', sample.meanTest, 'accept'), row('shape', 'X2', sample.shapeTest, 'accept')];
}

/** The cells of a row of the summary of the tests, in the language of `text`. */
export function testCells(r, text) {
  const T = text.tests;
  const F = text.fmt;
  return {
    ...T.rows[r.key],
    statistic: T.statistic[r.statistic](F.num(r.value, 3), r.df),
    p: F.p(r.p, r.log10p),
    verdict: r.reject ? T.verdicts.reject : T.verdicts.accept,
    expected: T.expected[r.expected],
    rejected: r.reject,
  };
}

/** A p-value as mantissa and power of ten, from its base-10 logarithm: readable also below 10^-308, where p itself is 0. */
export function pParts(p, log10p) {
  if (!Number.isFinite(log10p)) return { m: 0, e: 0 };
  const e = Math.floor(log10p);
  let m = 10 ** (log10p - e);
  if (m >= 9.995) return { m: 1, e: e + 1 };
  m = Math.round(m * 100) / 100;
  return { m, e };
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
