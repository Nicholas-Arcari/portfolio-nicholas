// src/pages/statistics/hw8/homework8.js
// Homework #8 di Statistics: la correlazione e la regressione. Su un dataset
// bivariato (X, Y) qualsiasi: la covarianza e il coefficiente di correlazione
// r di Pearson, con la sua geometria (il coseno fra i vettori degli scarti),
// la sua legge nel campione (la densita' esatta di Fisher, la trasformata z,
// il test t), le correlazioni di rango di Spearman e Kendall; poi il problema
// della regressione, il funzionale dei minimi quadrati F(a, b) risolto in due
// modi, le due rette di regressione (Y su X e X su Y), la verifica che r e'
// la media geometrica dei due coefficienti di regressione, anche in
// aritmetica esatta, r^2 come varianza spiegata e la regressione verso la
// media. Nei dati di sicurezza: le colonne numeriche di NSL-KDD e la
// correlation power analysis su tracce di consumo simulate di AES.
//
// I dati veri: le 22.544 connessioni del test set di NSL-KDD (nslkdd.js, con
// la citazione che la licenza chiede), il quartetto di Anscombe (1973) e le
// altezze di Galton (1886). I valori di riferimento delle verifiche vengono
// da SciPy 1.17.1, NumPy, mpmath e dalle frazioni esatte di Python.
//
// Lo stesso file serve la pagina (import) e il programma scaricabile
// (homework8.js da solo, anche con node homework8.js): niente DOM fuori
// dalle funzioni di disegno, niente dipendenze.
import { COLUMNS, LABEL, LABELS, LABEL_CLASSES, SOURCE, VALUES } from './nslkdd.js';

const fail = (message) => {
  throw new RangeError(message);
};

// ---------------------------------------------------------------------------
// 1. I parametri e la lettura dei numeri
// ---------------------------------------------------------------------------

/** The seed of every random choice of the page (the simulated samples, the traces of the attack). */
export const DEFAULT_SEED = 2026;

/** The level of the tests and of the intervals of the page. */
export const SIGNIFICANCE = 0.05;
export const CONFIDENCE = 0.95;

/** The accepted ranges: the seed, the number of points the reader gives, the size of a value. */
export const LIMITS = Object.freeze({
  seed: Object.freeze([0, 4294967295]),
  points: Object.freeze([3, 25000]),
  value: Object.freeze([-1e15, 1e15]),
});

/** An integer of the range [min, max], in decimal digits. */
export function parseInteger(text, [min, max]) {
  const t = String(text).trim();
  if (t === '') return { ok: false, error: 'empty', text: t };
  if (!/^\d{1,12}$/.test(t)) return { ok: false, error: 'notInteger', text: t };
  const value = Number(t);
  if (value < min || value > max) return { ok: false, error: 'range', text: t };
  return { ok: true, value };
}

/** A real number of the range [min, max], with a decimal point or a decimal comma and an optional exponent: -3, 0,5, 2.5e-3. */
export function parseNumber(text, [min, max]) {
  const t = String(text).trim();
  const plain = t.replace(',', '.');
  if (t === '') return { ok: false, error: 'empty', text: t };
  if (plain.length > 24 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d{1,3})?$/.test(plain)) return { ok: false, error: 'notNumber', text: t };
  const value = Number(plain);
  if (!(value >= min && value <= max)) return { ok: false, error: 'range', text: t };
  return { ok: true, value };
}

/**
 * The two fields of a line of data: separated by a semicolon or a tab when
 * there is one, by a comma when it splits the line in two, by spaces
 * otherwise. So "1.5,2", "1,5;2", "1,5 2" and "1.5 2" all give 1.5 and 2.
 */
function splitFields(line) {
  if (line.includes(';')) return line.split(';');
  if (line.includes('\t')) return line.split('\t');
  const commas = line.split(',');
  if (commas.length === 2) return commas;
  return line.trim().split(/\s+/);
}

/**
 * Points (x, y), one per line, as the reader pastes them: two numbers per
 * line (splitFields), empty lines and lines starting with # skipped; with
 * `header`, the first line names the two columns. Returns { ok, xs, ys,
 * names } or the first error: 'empty', 'line' (with its number and text),
 * 'tooMany', 'tooFew', 'constant' (a column with a single value: r does not
 * exist).
 */
export function parsePoints(text, { header = false } = {}) {
  const lines = String(text).split(/\r?\n/);
  const xs = [];
  const ys = [];
  let names = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '' || line.startsWith('#')) continue;
    const fields = splitFields(line).map((f) => f.trim());
    if (header && names === null) {
      if (fields.length !== 2 || fields.some((f) => f === '')) return { ok: false, error: 'line', line: i + 1, text: line.slice(0, 40) };
      names = { x: fields[0].slice(0, 24), y: fields[1].slice(0, 24) };
      continue;
    }
    if (fields.length !== 2) return { ok: false, error: 'line', line: i + 1, text: line.slice(0, 40) };
    const x = parseNumber(fields[0], LIMITS.value);
    const y = parseNumber(fields[1], LIMITS.value);
    if (!x.ok || !y.ok) return { ok: false, error: 'line', line: i + 1, text: line.slice(0, 40) };
    xs.push(x.value);
    ys.push(y.value);
    if (xs.length > LIMITS.points[1]) return { ok: false, error: 'tooMany' };
  }
  if (xs.length === 0) return { ok: false, error: 'empty' };
  if (xs.length < LIMITS.points[0]) return { ok: false, error: 'tooFew' };
  if (Math.min(...xs) === Math.max(...xs) || Math.min(...ys) === Math.max(...ys)) return { ok: false, error: 'constant' };
  return { ok: true, xs: Float64Array.from(xs), ys: Float64Array.from(ys), names };
}

/** Points as text, one "x;y" per line with the decimal separator of the language (a comma needs the semicolon), shortest form that reads back the same number. */
export function formatPoints(xs, ys, decimal = '.') {
  const f = (v) => (decimal === '.' ? String(v) : String(v).replace('.', decimal));
  const sep = decimal === '.' ? ', ' : '; ';
  return Array.from(xs, (x, i) => `${f(x)}${sep}${f(ys[i])}`).join('\n');
}

// ---------------------------------------------------------------------------
// 2. I dati: NSL-KDD, Anscombe, Galton, i campioni simulati
// ---------------------------------------------------------------------------

/** Where the NSL-KDD data come from, as the page and the program cite them (the licence asks for it). */
export const DATA_SOURCE = SOURCE;

/** The numeric variables of NSL-KDD the page offers, in the order of the file. */
export const NSL_VARIABLES = Object.freeze(COLUMNS.map((c) => c.name));

/** The classes of the connections (Homework #6): normal and the four families of attacks. */
export const CLASSES = Object.freeze(['normal', 'dos', 'probe', 'r2l', 'u2r']);

/** The pair of NSL-KDD the page opens on: bytes sent and bytes received, the heavy tails that hide a strong link. */
export const DEFAULT_NSL = Object.freeze({ x: 'src_bytes', y: 'dst_bytes', cls: 'all', transform: 'log' });

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_VALUE = new Int8Array(128).fill(-1);
for (let i = 0; i < 64; i++) B64_VALUE[B64.charCodeAt(i)] = i;

const nslCache = new Map();

/**
 * A column of NSL-KDD as numbers (the rates back in [0, 1]), decoded once
 * and then kept: a character from A to 9 is a value of the table of the
 * column, + is followed by the value written out (nslkdd.js).
 */
export function nslColumn(name) {
  if (nslCache.has(name)) return nslCache.get(name);
  const column = COLUMNS.find((c) => c.name === name);
  if (!column) fail(`unknown variable ${name}`);
  const text = VALUES[name];
  const n = SOURCE.records;
  const out = new Float64Array(n);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const code = B64_VALUE[text.charCodeAt(k++)];
    let v;
    if (code >= 0 && code < column.table.length) v = column.table[code];
    else if (code === 62) {
      v = 0;
      for (let w = 0; w < column.width; w++) v = v * 64 + B64_VALUE[text.charCodeAt(k++)];
    } else fail(`the column ${name} is damaged`);
    out[i] = column.scale === 1 ? v : v / column.scale;
  }
  if (k !== text.length) fail(`the column ${name} is damaged`);
  nslCache.set(name, out);
  return out;
}

let nslClassCodes = null;

/** The class of every connection, as an index of CLASSES. */
export function nslClasses() {
  if (nslClassCodes) return nslClassCodes;
  const n = SOURCE.records;
  if (LABEL.length !== n) fail('the labels are damaged');
  const byLabel = LABEL_CLASSES.map((c) => CLASSES.indexOf(c));
  nslClassCodes = new Uint8Array(n);
  for (let i = 0; i < n; i++) nslClassCodes[i] = byLabel[B64_VALUE[LABEL.charCodeAt(i)]];
  return nslClassCodes;
}

/** The label of connection i (normal, neptune, smurf, ...). */
export const nslLabel = (i) => LABELS[B64_VALUE[LABEL.charCodeAt(i)]];

/** The transformations of a variable: none, or log10(1 + v), which tames the heavy tails of bytes and durations. */
export const TRANSFORMS = Object.freeze(['none', 'log']);
const transformValue = (transform) => (transform === 'log' ? (v) => Math.log10(1 + v) : (v) => v);

/**
 * Two variables of NSL-KDD as a dataset (X, Y): all the connections or one
 * class, with or without the transformation. `indices` are the records
 * used, in the order of the file.
 */
export function nslPair(xName, yName, { cls = 'all', transform = 'none' } = {}) {
  const x = nslColumn(xName);
  const y = nslColumn(yName);
  const t = transformValue(transform);
  const classes = nslClasses();
  const want = cls === 'all' ? -1 : CLASSES.indexOf(cls);
  if (cls !== 'all' && want < 0) fail(`unknown class ${cls}`);
  const indices = [];
  for (let i = 0; i < x.length; i++) if (want < 0 || classes[i] === want) indices.push(i);
  const xs = new Float64Array(indices.length);
  const ys = new Float64Array(indices.length);
  indices.forEach((k, i) => {
    xs[i] = t(x[k]);
    ys[i] = t(y[k]);
  });
  return { xs, ys, indices: Int32Array.from(indices) };
}

/** How many connections every class has. */
export function classCounts() {
  const counts = new Array(CLASSES.length).fill(0);
  for (const c of nslClasses()) counts[c] += 1;
  return counts;
}

/**
 * Anscombe's quartet (F. J. Anscombe, "Graphs in Statistical Analysis",
 * The American Statistician 27(1), 1973, 17-21; the table of R's datasets
 * package): four sets of 11 points with the same means, variances,
 * correlation and regression line, and four different shapes.
 */
export const ANSCOMBE = Object.freeze({
  source: 'F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician 27(1), 1973, 17-21',
  x: Object.freeze([
    Object.freeze([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5]),
    Object.freeze([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5]),
    Object.freeze([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5]),
    Object.freeze([8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8]),
  ]),
  y: Object.freeze([
    Object.freeze([8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68]),
    Object.freeze([9.14, 8.14, 8.74, 8.77, 9.26, 8.1, 6.13, 3.1, 9.13, 7.26, 4.74]),
    Object.freeze([7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73]),
    Object.freeze([6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.5, 5.56, 7.91, 6.89]),
  ]),
});

/** Set k (0 to 3) of Anscombe's quartet. */
export const anscombeSet = (k) => ({ xs: Float64Array.from(ANSCOMBE.x[k]), ys: Float64Array.from(ANSCOMBE.y[k]) });

/**
 * Galton's family data (F. Galton, "Regression towards Mediocrity in
 * Hereditary Stature", Journal of the Anthropological Institute 15, 1886,
 * 246-263, Table I; the data frame Galton of the R package HistData): 928
 * adult children of 205 couples, by the height of the child and of the
 * mid-parent (the mean of father and mother), in inches, grouped in classes
 * one inch wide. The heights of the women, mothers and daughters, were
 * multiplied by 1.08 before the table was made (Galton's transmutation). The open classes at the ends (parents above 72.5 or
 * below 64.5, children above 73.2 or below 62.2) have the values 73.0,
 * 64.0, 73.7 and 61.7 of the data frame. counts[i][j]: children of height
 * children[j] with mid-parent parents[i].
 */
export const GALTON = Object.freeze({
  source: 'F. Galton, "Regression towards Mediocrity in Hereditary Stature", Journal of the Anthropological Institute 15, 1886, 246-263 (data frame Galton of the R package HistData)',
  parents: Object.freeze([64, 64.5, 65.5, 66.5, 67.5, 68.5, 69.5, 70.5, 71.5, 72.5, 73]),
  children: Object.freeze([61.7, 62.2, 63.2, 64.2, 65.2, 66.2, 67.2, 68.2, 69.2, 70.2, 71.2, 72.2, 73.2, 73.7]),
  counts: Object.freeze([
    Object.freeze([1, 0, 2, 4, 1, 2, 2, 1, 1, 0, 0, 0, 0, 0]),
    Object.freeze([1, 1, 4, 4, 1, 5, 5, 0, 2, 0, 0, 0, 0, 0]),
    Object.freeze([1, 0, 9, 5, 7, 11, 11, 7, 7, 5, 2, 1, 0, 0]),
    Object.freeze([0, 3, 3, 5, 2, 17, 17, 14, 13, 4, 0, 0, 0, 0]),
    Object.freeze([0, 3, 5, 14, 15, 36, 38, 28, 38, 19, 11, 4, 0, 0]),
    Object.freeze([1, 0, 7, 11, 16, 25, 31, 34, 48, 21, 18, 4, 3, 0]),
    Object.freeze([0, 0, 1, 16, 4, 17, 27, 20, 33, 25, 20, 11, 4, 5]),
    Object.freeze([1, 0, 1, 0, 1, 1, 3, 12, 18, 14, 7, 4, 3, 3]),
    Object.freeze([0, 0, 0, 0, 1, 3, 4, 3, 5, 10, 4, 9, 2, 2]),
    Object.freeze([0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 7, 2, 4]),
    Object.freeze([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 3, 0]),
  ]),
});

/** Galton's 928 pairs: X the mid-parent, Y the child, class by class. */
export function galtonData() {
  const xs = [];
  const ys = [];
  GALTON.counts.forEach((row, i) =>
    row.forEach((count, j) => {
      for (let k = 0; k < count; k++) {
        xs.push(GALTON.parents[i]);
        ys.push(GALTON.children[j]);
      }
    }),
  );
  return { xs: Float64Array.from(xs), ys: Float64Array.from(ys) };
}

/** The correlations the simulated samples can have, from -1 to 1 in steps of 0.05, and their sizes. */
export const RHOS = Object.freeze(Array.from({ length: 41 }, (_, i) => Math.round((i / 20 - 1) * 100) / 100));
export const SIM_SIZES = Object.freeze([10, 20, 50, 100, 200, 500, 1000, 5000]);
export const SIM_DEFAULT = Object.freeze({ rho: 0.6, n: 100 });

/**
 * n points of a bivariate normal with standard margins and correlation rho:
 * X = Z1, Y = rho Z1 + sqrt(1 - rho^2) Z2, with Z1, Z2 independent standard
 * normals from the stream 'sample' (repetition j). With rho = 1 or -1 the
 * points lie on a line.
 */
export function bivariateNormal(n, rho, seed = DEFAULT_SEED, j = 0) {
  if (!(rho >= -1 && rho <= 1)) fail('rho must lie in [-1, 1]');
  const z = normalSampler(generator(seed, 'sample', j));
  const c = Math.sqrt(1 - rho * rho);
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const z1 = z();
    const z2 = z();
    xs[i] = z1;
    ys[i] = rho * z1 + c * z2;
  }
  return { xs, ys };
}

/** The datasets of the page: the simulated sample, the reader's points, a pair of NSL-KDD, the four sets of Anscombe, Galton. */
export const SOURCES = Object.freeze(['simulated', 'yours', 'nslkdd', 'anscombe', 'galton']);

/** The points the reader starts from: set I of Anscombe, to move with the mouse or a finger. */
export const START_POINTS = Object.freeze({ xs: ANSCOMBE.x[0], ys: ANSCOMBE.y[0] });

/**
 * The points of a dataset of the page, from its description:
 *   { source: 'simulated', rho, n, seed, draw }
 *   { source: 'yours', xs, ys }
 *   { source: 'nslkdd', x, y, cls, transform }
 *   { source: 'anscombe', set }   (0 to 3)
 *   { source: 'galton' }
 */
export function datasetPoints(choice) {
  switch (choice.source) {
    case 'simulated':
      return bivariateNormal(choice.n, choice.rho, choice.seed ?? DEFAULT_SEED, choice.draw ?? 0);
    case 'yours':
      return { xs: Float64Array.from(choice.xs), ys: Float64Array.from(choice.ys) };
    case 'nslkdd':
      return nslPair(choice.x, choice.y, { cls: choice.cls, transform: choice.transform });
    case 'anscombe':
      return anscombeSet(choice.set);
    case 'galton':
      return galtonData();
    default:
      return fail(`unknown source ${choice.source}`);
  }
}

// ---------------------------------------------------------------------------
// 3. La correlazione e la regressione
// ---------------------------------------------------------------------------

/** A sum with Neumaier's compensation: the rounding error of every addition is kept apart and added back at the end. */
function accumulator() {
  let s = 0;
  let c = 0;
  return {
    add(v) {
      const t = s + v;
      if (Math.abs(s) >= Math.abs(v)) c += s - t + v;
      else c += v - t + s;
      s = t;
    },
    value: () => s + c,
  };
}

/** The compensated sum of a list of numbers. */
export function sum(values) {
  const a = accumulator();
  for (let i = 0; i < values.length; i++) a.add(values[i]);
  return a.value();
}

/**
 * Everything the page says about a dataset (X, Y), computed in two passes:
 * first the means, then the sums of the products of the deviations, with
 * compensated sums and the correction term of the corrected two-pass
 * algorithm (Chan, Golub and LeVeque, 1983): Sxx = sum (x - mx)^2 -
 * (sum (x - mx))^2 / n, and so on. From them:
 *   cov = Sxy/(n - 1), sd, r = Sxy / sqrt(Sxx Syy) (kept in [-1, 1]);
 *   the regression of Y on X, y = ayx + byx x, byx = Sxy/Sxx, and of X on
 *   Y, x = axy + bxy y, bxy = Sxy/Syy;
 *   gm = sign(Sxy) sqrt(byx bxy), the geometric mean of the two slopes;
 *   the residual sum of squares sse (directly) and Syy (1 - r^2), ssr;
 *   the t test of rho = 0 (equal to the test of the slope), the standard
 *   errors and the 95% intervals of slope and intercept, the interval of
 *   rho by Fisher's z.
 * A column with a single value leaves r and the regressions it would
 * divide by at null.
 */
export function bivariate(xs, ys) {
  const n = xs.length;
  if (n !== ys.length) fail('x and y must have the same length');
  if (n < 3) fail('at least three points are needed');
  const meanX = sum(xs) / n;
  const meanY = sum(ys) / n;
  const dx = accumulator();
  const dy = accumulator();
  const xx = accumulator();
  const yy = accumulator();
  const xy = accumulator();
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = xs[i];
    const y = ys[i];
    const u = x - meanX;
    const v = y - meanY;
    dx.add(u);
    dy.add(v);
    xx.add(u * u);
    yy.add(v * v);
    xy.add(u * v);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const sx = dx.value();
  const sy = dy.value();
  const sxx = Math.max(0, xx.value() - (sx * sx) / n);
  const syy = Math.max(0, yy.value() - (sy * sy) / n);
  const sxy = xy.value() - (sx * sy) / n;
  const constantX = minX === maxX;
  const constantY = minY === maxY;
  const out = {
    n,
    meanX,
    meanY,
    sxx,
    syy,
    sxy,
    minX,
    maxX,
    minY,
    maxY,
    constantX,
    constantY,
    varX: sxx / (n - 1),
    varY: syy / (n - 1),
    cov: sxy / (n - 1),
    sdX: Math.sqrt(sxx / (n - 1)),
    sdY: Math.sqrt(syy / (n - 1)),
    normX: Math.sqrt(sxx),
    normY: Math.sqrt(syy),
    byx: constantX ? null : sxy / sxx,
    ayx: null,
    bxy: constantY ? null : sxy / syy,
    axy: null,
    r: null,
  };
  if (out.byx !== null) out.ayx = meanY - out.byx * meanX;
  if (out.bxy !== null) out.axy = meanX - out.bxy * meanY;
  if (constantX || constantY) return out;
  const raw = sxy / (Math.sqrt(sxx) * Math.sqrt(syy));
  const r = Math.max(-1, Math.min(1, raw));
  out.rRaw = raw;
  out.r = r;
  out.r2 = r * r;
  out.angle = (Math.acos(r) * 180) / Math.PI;
  out.gm = Math.sign(sxy) * Math.sqrt(out.byx * out.bxy);
  out.gmDiff = r - out.gm;
  const res = accumulator();
  for (let i = 0; i < n; i++) {
    const e = ys[i] - out.ayx - out.byx * xs[i];
    res.add(e * e);
  }
  out.sse = res.value();
  out.sseFormula = Math.max(0, syy - (sxy * sxy) / sxx);
  out.ssr = (sxy * sxy) / sxx;
  out.df = n - 2;
  out.s = Math.sqrt(out.sse / out.df);
  out.seSlope = out.s / Math.sqrt(sxx);
  out.seIntercept = out.s * Math.sqrt(1 / n + (meanX * meanX) / sxx);
  const one = 1 - r * r;
  out.t = one > 0 ? r * Math.sqrt(out.df / one) : r > 0 ? Infinity : -Infinity;
  out.tSlope = out.seSlope > 0 ? out.byx / out.seSlope : out.t;
  const test = studentTwoSided(out.t, out.df);
  out.p = test.p;
  out.log10p = test.log10p;
  const q = studentQuantile(1 - (1 - CONFIDENCE) / 2, out.df);
  out.tCritical = q;
  out.slopeInterval = [out.byx - q * out.seSlope, out.byx + q * out.seSlope];
  out.interceptInterval = [out.ayx - q * out.seIntercept, out.ayx + q * out.seIntercept];
  out.fisher = n > 3 ? fisherInterval(r, n) : null;
  return out;
}

/**
 * The textbook formulas in one pass with plain sums: Sxx = sum x^2 -
 * (sum x)^2 / n, Syy and Sxy the same way. Right on paper, wrong on a
 * computer when the data lie far from 0: the two terms are huge and almost
 * equal, and their difference keeps only the rounding errors
 * (catastrophic cancellation). r can come out of [-1, 1], or NaN.
 */
export function naiveMoments(xs, ys) {
  const n = xs.length;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
    sxx += xs[i] * xs[i];
    syy += ys[i] * ys[i];
    sxy += xs[i] * ys[i];
  }
  const Sxx = sxx - (sx * sx) / n;
  const Syy = syy - (sy * sy) / n;
  const Sxy = sxy - (sx * sy) / n;
  return { sxx: Sxx, syy: Syy, sxy: Sxy, r: Sxy / Math.sqrt(Sxx * Syy) };
}

/**
 * Welford's updates (1962) for the means and the co-moments, one point at a
 * time: dx = x_k - mx_(k-1), mx_k = mx_(k-1) + dx/k, and Cxy_k = Cxy_(k-1) +
 * dx (y_k - my_k). One pass and no cancellation: what a program that sees
 * the data as a stream (a log, the traces of an attack) can use.
 */
export function welfordMoments(xs, ys) {
  let mx = 0;
  let my = 0;
  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (let i = 0; i < xs.length; i++) {
    const k = i + 1;
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    mx += dx / k;
    my += dy / k;
    cxx += dx * (xs[i] - mx);
    cyy += dy * (ys[i] - my);
    cxy += dx * (ys[i] - my);
  }
  return { meanX: mx, meanY: my, sxx: cxx, syy: cyy, sxy: cxy, r: cxy / Math.sqrt(cxx * cyy) };
}

/** What SciPy 1.17.1 (stats.pearsonr) gives for r of src_bytes and dst_bytes on the 22,544 connections, measured once: the page compares it with the exact value. */
export const SCIPY_PEARSON_BYTES = 0.05363359846361137;

/** The offsets of the cancellation example: 0, a million, a hundred million, Unix time in seconds and in milliseconds (November 2026). */
export const OFFSETS = Object.freeze([0, 1e6, 1e8, 1.79e9, 1.79e12]);

/** Set I of Anscombe with OFFSETS[k] added to x: the three methods and the exact value side by side. */
export function cancellationRow(k) {
  const { xs, ys } = anscombeSet(0);
  const shifted = xs.map((x) => x + OFFSETS[k]);
  const naive = naiveMoments(shifted, ys);
  const welford = welfordMoments(shifted, ys);
  const twoPass = bivariate(shifted, ys);
  const exact = exactCheck(shifted, ys);
  return { offset: OFFSETS[k], naive: naive.r, naiveSxx: naive.sxx, welford: welford.r, twoPass: twoPass.r, exact: exact.rDouble, exactText: exact.text };
}

// Arithmetic with whole numbers of any size (BigInt): the exact value of every double
const BIG_ZERO = BigInt(0);
const BIG_ONE = BigInt(1);
const BIG_TWO = BigInt(2);
const bigAbs = (v) => (v < BIG_ZERO ? -v : v);

function gcd(a, b) {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== BIG_ZERO) [x, y] = [y, x % y];
  return x;
}

/** A fraction in lowest terms, with a positive denominator. */
function fraction(num, den) {
  if (den === BIG_ZERO) fail('division by zero');
  const g = gcd(num, den) || BIG_ONE;
  const sign = den < BIG_ZERO ? -BIG_ONE : BIG_ONE;
  return { num: (sign * num) / g, den: (sign * den) / g };
}

/** The integer square root: the largest s with s^2 <= v (Newton's method on whole numbers). */
function isqrt(v) {
  if (v < BIG_ZERO) fail('square root of a negative number');
  if (v < BIG_TWO) return v;
  let x = BIG_ONE << BigInt(Math.ceil(v.toString(2).length / 2));
  for (;;) {
    const y = (x + v / x) >> BIG_ONE;
    if (y >= x) return x;
    x = y;
  }
}

/**
 * A number as a fraction with a power of ten: m 10^e, m a whole number
 * (BigInt) without the factors 10 it does not need. The digits are those of
 * String(v), the shortest decimal that gives back the same double: for data
 * written with a few decimals (8.04, 68.5) they are the digits as written,
 * so 8.04 is 804 10^-2 exactly, not the binary number nearest to it.
 */
export function decimalParts(v) {
  if (!Number.isFinite(v)) fail('not a finite number');
  if (v === 0) return { m: BIG_ZERO, e: 0 };
  const [mantissa, power = '0'] = String(v).split('e');
  const [whole, part = ''] = mantissa.replace('-', '').split('.');
  let m = BigInt(whole + part);
  let e = Number(power) - part.length;
  const TEN = BigInt(10);
  while (m % TEN === BIG_ZERO) {
    m /= TEN;
    e += 1;
  }
  return { m: v < 0 ? -m : m, e };
}

/** The values of a list as whole numbers on a common scale: v_i = X_i 10^e. */
function commonScale(values) {
  const parts = Array.from(values, decimalParts);
  const nonzero = parts.filter((p) => p.m !== BIG_ZERO);
  const e = nonzero.length ? Math.min(...nonzero.map((p) => p.e)) : 0;
  return { e, whole: parts.map((p) => (p.m === BIG_ZERO ? BIG_ZERO : p.m * BigInt(10) ** BigInt(p.e - e))) };
}

const pow10 = (k) => BigInt(10) ** BigInt(k);

/**
 * The identity r^2 = byx bxy checked without any rounding. Every value is
 * a fraction m 10^e (decimalParts), so the data become whole numbers X_i,
 * Y_i on two common scales, and with Dxx = n sum X^2 - (sum X)^2, Dyy and
 * Dxy the same way (whole numbers, n^2 times the sums of squares and
 * products):
 *   byx = Sxy/Sxx = (Dxy/Dxx) 10^(ey - ex),   bxy = (Dxy/Dyy) 10^(ex - ey),
 *   r^2 = Sxy^2/(Sxx Syy) = Dxy^2/(Dxx Dyy).
 * The two slopes are reduced to lowest terms and multiplied, r^2 is
 * reduced on its own, and the two fractions are compared digit by digit.
 * Then r itself with `digits` exact decimals (truncated), from the integer
 * square root, and the double nearest to it.
 */
export function exactCheck(xs, ys, digits = 30) {
  const n = BigInt(xs.length);
  const X = commonScale(xs);
  const Y = commonScale(ys);
  let sx = BIG_ZERO;
  let sy = BIG_ZERO;
  let sxx = BIG_ZERO;
  let syy = BIG_ZERO;
  let sxy = BIG_ZERO;
  for (let i = 0; i < X.whole.length; i++) {
    const a = X.whole[i];
    const b = Y.whole[i];
    sx += a;
    sy += b;
    sxx += a * a;
    syy += b * b;
    sxy += a * b;
  }
  const dxx = n * sxx - sx * sx;
  const dyy = n * syy - sy * sy;
  const dxy = n * sxy - sx * sy;
  if (dxx === BIG_ZERO || dyy === BIG_ZERO) return { ok: false };
  const shift = Y.e - X.e;
  const byx = fraction(dxy * pow10(Math.max(shift, 0)), dxx * pow10(Math.max(-shift, 0)));
  const bxy = fraction(dxy * pow10(Math.max(-shift, 0)), dyy * pow10(Math.max(shift, 0)));
  const product = fraction(byx.num * bxy.num, byx.den * bxy.den);
  const r2 = fraction(dxy * dxy, dxx * dyy);
  const equal = product.num === r2.num && product.den === r2.den;
  const scale = BigInt(10) ** BigInt(digits);
  const root = isqrt((r2.num * scale * scale) / r2.den);
  const sign = dxy < BIG_ZERO ? '-' : '';
  const text = `${sign}${root / scale}.${(root % scale).toString().padStart(digits, '0')}`;
  return {
    ok: true,
    equal,
    byx,
    bxy,
    product,
    r2,
    text,
    rDouble: Number(text),
    digits: { num: r2.num.toString().length, den: r2.den.toString().length },
  };
}

/** The distance between two doubles in units in the last place of the second: 0 when equal, 1 for neighbours. */
export function ulpDistance(a, b) {
  if (a === b) return 0;
  const e = b === 0 ? -1074 : Math.max(-1074, Math.floor(Math.log2(Math.abs(b))) - 52);
  return Math.abs(a - b) / 2 ** e;
}

/** The ranks of a list, 1 to n, with ties sharing the mean of their ranks (midranks). */
export function midranks(values) {
  const n = values.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => values[a] - values[b]);
  const ranks = new Float64Array(n);
  for (let i = 0; i < n; ) {
    let j = i;
    while (j + 1 < n && values[order[j + 1]] === values[order[i]]) j++;
    const rank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[order[k]] = rank;
    i = j + 1;
  }
  return ranks;
}

/** Spearman's rho: Pearson's r on the midranks, with the t test on n - 2 degrees of freedom (as SciPy's spearmanr). */
export function spearman(xs, ys) {
  const m = bivariate(midranks(xs), midranks(ys));
  return { rho: m.r, t: m.t, df: m.df, p: m.p, log10p: m.log10p };
}

/** The pairs (i < j) with values[i] > values[j], by merge sort: n log n steps. */
function countInversions(values) {
  let a = Int32Array.from(values);
  let b = new Int32Array(a.length);
  let count = 0;
  for (let width = 1; width < a.length; width *= 2) {
    for (let lo = 0; lo < a.length; lo += 2 * width) {
      const mid = Math.min(lo + width, a.length);
      const hi = Math.min(lo + 2 * width, a.length);
      let i = lo;
      let j = mid;
      let k = lo;
      while (i < mid && j < hi) {
        if (a[j] < a[i]) {
          count += mid - i;
          b[k++] = a[j++];
        } else b[k++] = a[i++];
      }
      while (i < mid) b[k++] = a[i++];
      while (j < hi) b[k++] = a[j++];
    }
    [a, b] = [b, a];
  }
  return count;
}

/** The sizes of the groups of equal values: sum t(t-1)/2, sum t(t-1)(t-2), sum t(t-1)(2t+5). */
function tieSums(sizes) {
  let pairs = 0;
  let s0 = 0;
  let s1 = 0;
  for (const t of sizes) {
    pairs += (t * (t - 1)) / 2;
    s0 += t * (t - 1) * (t - 2);
    s1 += t * (t - 1) * (2 * t + 5);
  }
  return { pairs, s0, s1 };
}

/** The sizes of the runs of equal values along an order. */
function runSizes(order, same) {
  const sizes = [];
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && same(order[j + 1], order[i])) j++;
    sizes.push(j - i + 1);
    i = j + 1;
  }
  return sizes;
}

/**
 * Kendall's tau-b with Knight's algorithm (1966): the points sorted by x
 * (and by y within the same x), the discordant pairs counted as the
 * inversions of y by merge sort, the ties of x, of y and of both counted
 * from the runs. tau-b = (C - D)/sqrt((n0 - n1)(n0 - n2)); the test uses
 * the normal approximation of C - D with the variance corrected for ties
 * (Kendall, 1970), as SciPy's kendalltau with method='asymptotic'.
 */
export function kendall(xs, ys) {
  const n = xs.length;
  const index = Array.from({ length: n }, (_, i) => i);
  const byY = index.slice().sort((a, b) => ys[a] - ys[b]);
  const rankY = new Int32Array(n);
  let rank = 0;
  byY.forEach((k, i) => {
    if (i === 0 || ys[k] !== ys[byY[i - 1]]) rank++;
    rankY[k] = rank;
  });
  const byX = index.slice().sort((a, b) => xs[a] - xs[b] || rankY[a] - rankY[b]);
  const discordant = countInversions(byX.map((k) => rankY[k]));
  const both = tieSums(runSizes(byX, (a, b) => xs[a] === xs[b] && rankY[a] === rankY[b])).pairs;
  const tx = tieSums(runSizes(byX, (a, b) => xs[a] === xs[b]));
  const ty = tieSums(runSizes(byY, (a, b) => ys[a] === ys[b]));
  const total = (n * (n - 1)) / 2;
  if (tx.pairs === total || ty.pairs === total) return { tau: NaN, z: NaN, p: NaN, log10p: NaN };
  const difference = total - tx.pairs - ty.pairs + both - 2 * discordant;
  const tau = difference / Math.sqrt(total - tx.pairs) / Math.sqrt(total - ty.pairs);
  const m = n * (n - 1);
  const variance = (m * (2 * n + 5) - tx.s1 - ty.s1) / 18 + (2 * tx.pairs * ty.pairs) / m + (tx.s0 * ty.s0) / (9 * m * (n - 2));
  const z = difference / Math.sqrt(variance);
  const test = normalTwoSided(z);
  return { tau, z, p: test.p, log10p: test.log10p, concordantMinusDiscordant: difference };
}

/** F(a, b) = sum (y_i - a - b x_i)^2, the functional of the least squares, with a compensated sum. */
export function functionalValue(xs, ys, a, b) {
  const acc = accumulator();
  for (let i = 0; i < xs.length; i++) {
    const e = ys[i] - a - b * xs[i];
    acc.add(e * e);
  }
  return acc.value();
}

/**
 * F(a, b) split by completing the squares:
 *   F(a, b) = n (my - a - b mx)^2 + Sxx (b - byx)^2 + Syy (1 - r^2).
 * The first term is zero when the line passes through the centre (mx, my),
 * the second when the slope is byx, the third does not depend on (a, b):
 * it is the minimum. `m` is bivariate() of the same data.
 */
export function functionalParts(m, a, b) {
  const level = m.n * (m.meanY - a - b * m.meanX) ** 2;
  const slope = m.sxx * (b - m.byx) ** 2;
  const min = Math.max(0, m.syy - (m.sxy * m.sxy) / m.sxx);
  return { level, slope, min, total: level + slope + min };
}

/**
 * The level curve F(a, b) = value, an ellipse around the minimum (ayx,
 * byx): with u = b - byx and v = (a - ayx) + mx u it is n v^2 + Sxx u^2 =
 * value - min, so u = sqrt((value - min)/Sxx) cos t and v = sqrt((value -
 * min)/n) sin t. With `centred` the intercept is the one of the line
 * through the centre, a' = a + b mx: the axes of the ellipse become those
 * of the plane, because the two terms no longer mix a and b. Points [a, b]
 * (or [a', b]).
 */
export function ellipsePoints(m, value, { centred = false, count = 120 } = {}) {
  const min = Math.max(0, m.syy - (m.sxy * m.sxy) / m.sxx);
  const extra = value - min;
  if (!(extra > 0)) return [];
  const du = Math.sqrt(extra / m.sxx);
  const dv = Math.sqrt(extra / m.n);
  const points = [];
  for (let k = 0; k <= count; k++) {
    const t = (2 * Math.PI * k) / count;
    const u = du * Math.cos(t);
    const v = dv * Math.sin(t);
    const b = m.byx + u;
    const a = centred ? m.meanY + v : m.ayx + v - m.meanX * u;
    points.push([a, b]);
  }
  return points;
}

/**
 * The condition number of the matrix of the normal equations, [[n, sum x],
 * [sum x, sum x^2]], and of the same matrix with x centred, [[n, 0], [0,
 * Sxx]]: the ratio of the largest eigenvalue to the smallest. A large one
 * means that small errors in the sums become large errors in (a, b).
 */
export function normalCondition(m) {
  const p = m.n;
  const q = m.n * m.meanX;
  const s = m.sxx + m.n * m.meanX * m.meanX;
  const half = (p + s) / 2;
  const root = Math.sqrt(((p - s) / 2) ** 2 + q * q);
  const big = half + root;
  const small = (p * s - q * q) / big;
  return { raw: big / small, centred: Math.max(m.n, m.sxx) / Math.min(m.n, m.sxx) };
}

/** The levels of the curves of F drawn on the page: between the minimum and F at the horizontal line through my (b = 0), where F = Syy. */
export function functionalLevels(m) {
  const min = Math.max(0, m.syy - (m.sxy * m.sxy) / m.sxx);
  const spread = Math.max(m.syy - min, min * 0.5, 1e-12 * Math.max(1, m.syy));
  return [0.0625, 0.25, 0.5, 1, 2].map((f) => min + f * spread);
}

// ---------------------------------------------------------------------------
// 4. Le leggi: t di Student, normale, la densita' esatta di r, la z di Fisher
// ---------------------------------------------------------------------------

const SQRT_2PI = Math.sqrt(2 * Math.PI);
const TINY = 1e-300;

/** ln Gamma(z): Lanczos's approximation with g = 7 (as in Homework #4). */
export function logGamma(z) {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  const w = z - 1;
  let x = c[0];
  for (let i = 1; i < 9; i++) x += c[i] / (w + i);
  const t = w + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (w + 0.5) * Math.log(t) - t + Math.log(x);
}

/** The continued fraction of the incomplete beta function (Lentz), as in Homework #4. */
function betaFraction(x, a, b) {
  const clamp = (v) => (Math.abs(v) < TINY ? TINY : v);
  let c = 1;
  let d = 1 / clamp(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let i = 1; i <= 2000; i++) {
    const i2 = 2 * i;
    let term = (i * (b - i) * x) / ((a + i2 - 1) * (a + i2));
    d = 1 / clamp(1 + term * d);
    c = clamp(1 + term / c);
    h *= d * c;
    term = (-(a + i) * (a + b + i) * x) / ((a + i2) * (a + i2 + 1));
    d = 1 / clamp(1 + term * d);
    c = clamp(1 + term / c);
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return h;
}

/** The regularized incomplete beta function I_x(a, b), on the side where the fraction converges fast. */
export function betaIncomplete(x, a, b) {
  if (!(x > 0)) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return (front * betaFraction(x, a, b)) / a;
  return 1 - (front * betaFraction(1 - x, b, a)) / b;
}

/** P(T <= t) for Student's t with df degrees of freedom. */
export function studentCdf(t, df) {
  const tail = 0.5 * betaIncomplete(df / (df + t * t), df / 2, 0.5);
  return t >= 0 ? 1 - tail : tail;
}

/**
 * P(|T| >= |t|) = I_(df/(df + t^2))(df/2, 1/2), with its base-10 logarithm:
 * in logarithms the p-value stays readable also below 10^-308, where the
 * number itself underflows to 0 (with 22,544 connections it happens).
 */
export function studentTwoSided(t, df) {
  if (Number.isNaN(t)) return { p: NaN, log10p: NaN };
  if (!Number.isFinite(t)) return { p: 0, log10p: -Infinity };
  if (t === 0) return { p: 1, log10p: 0 };
  const t2 = t * t;
  const x = df / (df + t2);
  const a = df / 2;
  const b = 0.5;
  if (x < (a + 1) / (a + b + 2)) {
    const ln = logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * (Math.log(t2) - Math.log(df + t2)) + Math.log(betaFraction(x, a, b)) - Math.log(a);
    return { p: Math.exp(ln), log10p: ln / Math.LN10 };
  }
  const p = betaIncomplete(x, a, b);
  return { p, log10p: Math.log10(p) };
}

/** The quantile of Student's t: bisection on its distribution function, to the last digit. */
export function studentQuantile(p, df) {
  if (!(p > 0 && p < 1)) return NaN;
  if (p < 0.5) return -studentQuantile(1 - p, df);
  let lo = 0;
  let hi = 1;
  while (studentCdf(hi, df) < p) hi *= 2;
  for (let i = 0; i < 400 && hi - lo > 1e-15 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (studentCdf(mid, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The standard normal density. */
export const phi = (z) => Math.exp(-0.5 * z * z) / SQRT_2PI;

/** Mills' ratio P(Z > w)/phi(w) for w > 0, by Laplace's continued fraction (Lentz), as in Homework #7. */
function millsRatio(w) {
  let f = w;
  let C = w;
  let D = 0;
  for (let k = 1; k <= 5000; k++) {
    D = w + k * D;
    D = 1 / (D === 0 ? TINY : D);
    C = w + k / C;
    if (C === 0) C = TINY;
    const delta = C * D;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return 1 / f;
}

/** The standard normal distribution function: the series with positive terms for |z| < 2, Laplace's continued fraction beyond (Homework #5 and #7). */
export function normalCdf(z) {
  if (Number.isNaN(z)) return NaN;
  const w = Math.abs(z);
  if (w < 2) {
    let term = z;
    let total = z;
    for (let k = 1; k < 200; k++) {
      term *= (z * z) / (2 * k + 1);
      total += term;
      if (Math.abs(term) <= 1e-17 * Math.abs(total)) break;
    }
    return 0.5 + phi(z) * total;
  }
  if (w > 40) return z < 0 ? 0 : 1;
  const q = phi(w) * millsRatio(w);
  return z < 0 ? q : 1 - q;
}

/** P(Z > z), with its relative accuracy also far in the upper tail. */
export const normalSf = (z) => normalCdf(-z);

/** P(|Z| >= |z|) and its base-10 logarithm, readable also where the number underflows. */
export function normalTwoSided(z) {
  const w = Math.abs(z);
  if (Number.isNaN(w)) return { p: NaN, log10p: NaN };
  if (!Number.isFinite(w)) return { p: 0, log10p: -Infinity };
  if (w < 2) {
    const p = 2 * normalSf(w);
    return { p, log10p: Math.log10(p) };
  }
  const ln = Math.LN2 - 0.5 * w * w - Math.log(SQRT_2PI) + Math.log(millsRatio(w));
  return { p: Math.exp(ln), log10p: ln / Math.LN10 };
}

/** The standard normal quantile: Acklam's rational approximation, then one step of Halley's method (Homework #7). */
export function normalQuantile(p) {
  if (!(p > 0 && p < 1)) return p === 0 ? -Infinity : p === 1 ? Infinity : NaN;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  let x;
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p > 1 - 0.02425) {
    const q = Math.sqrt(-2 * Math.log1p(-p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else {
    const q = p - 0.5;
    const r = q * q;
    x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const e = normalCdf(x) - p;
  const u = e / phi(x);
  return x - u / (1 + (x * u) / 2);
}

/**
 * The hypergeometric function 2F1(1/2, 1/2; c; z) for 0 <= z < 1, by its
 * series: the term k + 1 is the term k times (k + 1/2)^2 z / ((k + c)(k + 1)).
 * With c = n - 1/2 > 2 the terms fall fast enough also near z = 1.
 */
export function hyp2f1Half(c, z) {
  if (!(z >= 0 && z < 1)) fail('2F1 needs 0 <= z < 1');
  let term = 1;
  let total = 1;
  for (let k = 0; k < 200000; k++) {
    term *= ((k + 0.5) * (k + 0.5) * z) / ((k + c) * (k + 1));
    total += term;
    if (term < 1e-17 * total) break;
  }
  return total;
}

/**
 * The exact density of the sample correlation r of n points from a
 * bivariate normal with correlation rho (Fisher, 1915), in the form of
 * Hotelling (1953):
 *   f(r) = (n - 2) Gamma(n - 1) (1 - rho^2)^((n - 1)/2) (1 - r^2)^((n - 4)/2)
 *          / (sqrt(2 pi) Gamma(n - 1/2) (1 - rho r)^(n - 3/2))
 *          * 2F1(1/2, 1/2; n - 1/2; (1 + rho r)/2),
 * computed in logarithms. With rho = 0 it is the beta density
 * (1 - r^2)^((n - 4)/2) / B(1/2, (n - 2)/2).
 */
export function rDensity(r, rho, n) {
  if (!(r > -1 && r < 1) || !(rho > -1 && rho < 1) || n < 4) return 0;
  const log =
    Math.log(n - 2) +
    logGamma(n - 1) -
    logGamma(n - 0.5) -
    Math.log(SQRT_2PI) +
    ((n - 1) / 2) * Math.log1p(-rho * rho) +
    ((n - 4) / 2) * Math.log1p(-r * r) -
    (n - 1.5) * Math.log1p(-rho * r) +
    Math.log(hyp2f1Half(n - 0.5, (1 + rho * r) / 2));
  return Math.exp(log);
}

/** The density of r if z = atanh(r) were exactly normal with mean atanh(rho) and variance 1/(n - 3): Fisher's approximation, seen on the scale of r. */
export function fisherDensity(r, rho, n) {
  if (!(r > -1 && r < 1) || n <= 3) return 0;
  const s = Math.sqrt(n - 3);
  return (phi((Math.atanh(r) - Math.atanh(rho)) * s) * s) / (1 - r * r);
}

/** The exact mean of r, the integral of r f(r) over (-1, 1) by Simpson's rule on 4,000 intervals: a little closer to 0 than rho. */
export function rMean(rho, n) {
  const steps = 4000;
  const h = 2 / steps;
  let total = 0;
  for (let k = 1; k < steps; k++) {
    const r = -1 + k * h;
    total += (k % 2 ? 4 : 2) * r * rDensity(r, rho, n);
  }
  return (total * h) / 3;
}

/**
 * The interval for rho by Fisher's z (1915, 1921): z = atanh(r) is nearly
 * normal with standard deviation 1/sqrt(n - 3), so z +- q/sqrt(n - 3),
 * brought back with tanh, contains rho with probability about `level`.
 */
export function fisherInterval(r, n, level = CONFIDENCE) {
  const z = Math.atanh(r);
  const se = 1 / Math.sqrt(n - 3);
  const q = normalQuantile(1 - (1 - level) / 2);
  if (!Number.isFinite(z)) return { z, se, lo: r, hi: r };
  return { z, se, lo: Math.tanh(z - q * se), hi: Math.tanh(z + q * se) };
}

/** The t test of rho = 0 from r and n alone: t = r sqrt((n - 2)/(1 - r^2)) on n - 2 degrees of freedom. */
export function correlationTest(r, n) {
  const one = 1 - r * r;
  const t = one > 0 ? r * Math.sqrt((n - 2) / one) : r > 0 ? Infinity : -Infinity;
  return { t, df: n - 2, ...studentTwoSided(t, n - 2) };
}

// ---------------------------------------------------------------------------
// 5. Le simulazioni: la legge di r, la regressione verso la media; la
//    matrice delle correlazioni di NSL-KDD
// ---------------------------------------------------------------------------

/** The sizes, correlations and repetitions of the experiment on the law of r. */
export const SAMPLING_SIZES = Object.freeze([5, 10, 20, 50, 100, 1000]);
export const SAMPLING_RHOS = Object.freeze(RHOS.filter((r) => Math.abs(r) <= 0.95));
export const SAMPLING_COUNTS = Object.freeze([500, 2000, 5000]);
export const SAMPLING_DEFAULT = Object.freeze({ n: 20, rho: 0.6, B: 2000 });

/** Pearson's r alone, with the same two passes as bivariate() but nothing else (the inner loop of the simulations). */
export function pearson(xs, ys) {
  const n = xs.length;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const u = xs[i] - mx;
    const v = ys[i] - my;
    sxx += u * u;
    syy += v * v;
    sxy += u * v;
  }
  return Math.max(-1, Math.min(1, sxy / (Math.sqrt(sxx) * Math.sqrt(syy))));
}

/**
 * The experiment on the law of r, a step at a time (a generator, so the
 * page can draw while it runs): B samples of n points with correlation rho,
 * repetition b from the stream 'sampling'. For every sample: r, whether the
 * 95% interval of Fisher contains rho, and whether the t test rejects rho =
 * 0 at 5%. Every `slice` samples it yields { done, rs } (the values so far,
 * a view without copies, for a histogram that grows); returns everything.
 */
export function* samplingSteps(n, rho, B, seed = DEFAULT_SEED, { slice = 50 } = {}) {
  const rs = new Float64Array(B);
  let covered = 0;
  let rejected = 0;
  const q = normalQuantile(1 - (1 - CONFIDENCE) / 2);
  const critical = studentQuantile(1 - SIGNIFICANCE / 2, n - 2);
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const c = Math.sqrt(1 - rho * rho);
  for (let b = 0; b < B; b++) {
    const z = normalSampler(generator(seed, 'sampling', b));
    for (let i = 0; i < n; i++) {
      const z1 = z();
      const z2 = z();
      xs[i] = z1;
      ys[i] = rho * z1 + c * z2;
    }
    const r = pearson(xs, ys);
    rs[b] = r;
    const half = q / Math.sqrt(n - 3);
    const zr = Math.atanh(r);
    if (Math.tanh(zr - half) <= rho && rho <= Math.tanh(zr + half)) covered++;
    const one = 1 - r * r;
    if (one <= 0 || Math.abs(r * Math.sqrt((n - 2) / one)) > critical) rejected++;
    if ((b + 1) % slice === 0 && b + 1 < B) yield { done: b + 1, rs: rs.subarray(0, b + 1) };
  }
  let mean = 0;
  for (const r of rs) mean += r;
  mean /= B;
  let v = 0;
  for (const r of rs) v += (r - mean) ** 2;
  return { n, rho, B, rs, covered, rejected, mean, sd: Math.sqrt(v / (B - 1)) };
}

/** The same experiment, all at once (the program and the checks). */
export function samplingRuns(n, rho, B, seed = DEFAULT_SEED) {
  const steps = samplingSteps(n, rho, B, seed, { slice: B + 1 });
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/**
 * The histogram of the simulated r (bars as densities) on the range they
 * cover, with the exact density of Fisher and his normal approximation on
 * the same axis: the data of drawHistogram, plus `fisher`.
 */
export function samplingChart(run, { bins = 40, decimal = '.' } = {}) {
  const { rs, rho, n } = run;
  let lo = Infinity;
  let hi = -Infinity;
  for (const r of rs) {
    if (r < lo) lo = r;
    if (r > hi) hi = r;
  }
  const pad = Math.max(0.02, (hi - lo) * 0.08);
  const x0 = Math.max(-1, lo - pad);
  const x1 = Math.min(1, hi + pad);
  const width = (x1 - x0) / bins;
  const counts = new Array(bins).fill(0);
  for (const r of rs) counts[Math.min(bins - 1, Math.max(0, Math.floor((r - x0) / width)))]++;
  const bars = counts.map((count, k) => ({ from: x0 + k * width, to: x0 + (k + 1) * width, value: count / (rs.length * width), count }));
  const grid = Array.from({ length: 241 }, (_, k) => x0 + ((x1 - x0) * k) / 240).filter((r) => r > -1 && r < 1);
  const curve = grid.map((r) => [r, rDensity(r, rho, n)]);
  const fisher = grid.map((r) => [r, fisherDensity(r, rho, n)]);
  let top = 0;
  for (const b of bars) top = Math.max(top, b.value);
  for (const [, v] of curve) top = Math.max(top, v);
  for (const [, v] of fisher) top = Math.max(top, v);
  return { x0, x1, bars, curve, fisher, marker: rho, yMax: top * 1.08, xTicks: niceTicks(x0, x1, 6), decimal, total: rs.length };
}

/** The experiment on the regression towards the mean: hosts, the correlation of their alarms on two days, and the share of the noisiest hosts selected on day 1. */
export const MEAN_DEFAULT = Object.freeze({ n: 1000, rho: 0.5, top: 0.05 });
export const MEAN_RHOS = Object.freeze([0.1, 0.3, 0.5, 0.7, 0.9]);

/**
 * Regression towards the mean, simulated: n hosts with a steady level T
 * (variance rho) and the noise of a day (variance 1 - rho), so that the
 * standardized alarms of day 1, X = T + E1, and of day 2, Y = T + E2, have
 * correlation rho. The `top` share of the hosts with the highest X is
 * selected, as a triage would: on day 2 their mean falls towards 0 by
 * the factor rho, with no intervention at all.
 */
export function regressionToMean(n = MEAN_DEFAULT.n, rho = MEAN_DEFAULT.rho, top = MEAN_DEFAULT.top, seed = DEFAULT_SEED) {
  const z = normalSampler(generator(seed, 'mean', 0));
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const steady = Math.sqrt(rho);
  const noise = Math.sqrt(1 - rho);
  for (let i = 0; i < n; i++) {
    const t = steady * z();
    xs[i] = t + noise * z();
    ys[i] = t + noise * z();
  }
  const k = Math.max(1, Math.round(top * n));
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => xs[b] - xs[a]);
  const selected = new Uint8Array(n);
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < k; i++) {
    selected[order[i]] = 1;
    sx += xs[order[i]];
    sy += ys[order[i]];
  }
  const model = bivariate(xs, ys);
  return { xs, ys, selected, count: k, threshold: xs[order[k - 1]], meanX: sx / k, meanY: sy / k, predicted: model.ayx + model.byx * (sx / k), model };
}

/**
 * The correlation matrix of some variables of NSL-KDD (Pearson's r on the
 * values, or Spearman's on their ranks), for all the connections or one
 * class, with or without log10(1 + v). A variable constant in a class has
 * null on its row and column.
 */
export function correlationMatrix(names = NSL_VARIABLES, { cls = 'all', transform = 'none', method = 'pearson' } = {}) {
  const columns = names.map((name) => {
    const { xs } = nslPair(name, name, { cls, transform });
    return method === 'spearman' ? midranks(xs) : xs;
  });
  const constant = columns.map((c) => c.every((v) => v === c[0]));
  return names.map((_, i) => names.map((__, j) => {
    if (constant[i] || constant[j]) return null;
    return i === j ? 1 : pearson(columns[i], columns[j]);
  }));
}

/** The pairs of a matrix from the strongest |r| down: [{ i, j, r }]. */
export function strongestPairs(matrix, count = 10) {
  const pairs = [];
  for (let i = 0; i < matrix.length; i++) for (let j = i + 1; j < matrix.length; j++) if (matrix[i][j] !== null) pairs.push({ i, j, r: matrix[i][j] });
  return pairs.sort((a, b) => Math.abs(b.r) - Math.abs(a.r)).slice(0, count);
}

// ---------------------------------------------------------------------------
// 6. La correlation power analysis (CPA) su AES, con tracce simulate
// ---------------------------------------------------------------------------

/**
 * The S-box of AES (FIPS-197, section 5.1.1), built as the standard defines
 * it rather than copied: the inverse in GF(2^8) modulo x^8 + x^4 + x^3 + x +
 * 1 (0 goes to 0), then the affine map b xor rotl(b, 1) xor ... xor rotl(b,
 * 4) xor 0x63. The checks compare it with the table of the standard.
 */
export const AES_SBOX = (() => {
  const mul = (x, y) => {
    let p = 0;
    let a = x;
    let b = y;
    for (let i = 0; i < 8; i++) {
      if (b & 1) p ^= a;
      const high = a & 0x80;
      a = (a << 1) & 0xff;
      if (high) a ^= 0x1b;
      b >>= 1;
    }
    return p;
  };
  const inverse = new Uint8Array(256);
  for (let a = 1; a < 256; a++) {
    for (let b = 1; b < 256; b++) {
      if (mul(a, b) === 1) {
        inverse[a] = b;
        break;
      }
    }
  }
  const box = new Uint8Array(256);
  for (let a = 0; a < 256; a++) {
    const b = inverse[a];
    let v = b;
    for (let i = 1; i <= 4; i++) v ^= ((b << i) | (b >>> (8 - i))) & 0xff;
    box[a] = v ^ 0x63;
  }
  return box;
})();

/** The Hamming weight of every byte: how many bits are 1. */
export const HAMMING = Uint8Array.from({ length: 256 }, (_, v) => {
  let c = 0;
  for (let x = v; x; x >>= 1) c += x & 1;
  return c;
});

const SBOX_HAMMING = Uint8Array.from(AES_SBOX, (v) => HAMMING[v]);

/** The key of the example of FIPS-197 (appendix A.1): 2b7e1516 28aed2a6 abf71588 09cf4f3c. */
export const FIPS197_KEY = Object.freeze([0x2b, 0x7e, 0x15, 0x16, 0x28, 0xae, 0xd2, 0xa6, 0xab, 0xf7, 0x15, 0x88, 0x09, 0xcf, 0x4f, 0x3c]);

/**
 * The two moments the attack can aim at, for every byte j of the first
 * round: 'xor', the output of AddRoundKey, v = p_j xor k_j; 'sbox', the
 * output of SubBytes, S(v). The simulated device leaks the Hamming weight
 * of both, one after the other: sample 2j for 'xor', 2j + 1 for 'sbox'.
 */
export const CPA_TARGETS = Object.freeze(['sbox', 'xor']);
export const CPA_NOISES = Object.freeze([0.5, 1, 2, 4, 8, 16]);
export const CPA_SIZES = Object.freeze([10, 15, 20, 30, 50, 75, 100, 150, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 7500, 10000]);
export const CPA_MAX = 10000;
export const CPA_DEFAULT = Object.freeze({ sigma: 4, N: 1000, byte: 0, target: 'sbox' });

/**
 * N traces of a device that computes the first round of AES with `key`:
 * every trace has 16 random plaintext bytes (stream 'plaintext', four bytes
 * per output) and 32 samples, the Hamming weight of v = p xor k and of S(v)
 * for every byte, each plus sigma times a standard normal (stream 'noise',
 * in this order). Changing sigma changes the size of the noise, not the
 * draws; the first traces are the same for every N.
 */
export function cpaTraces(N, sigma, seed = DEFAULT_SEED, key = FIPS197_KEY) {
  const plain = new Uint8Array(N * 16);
  const g = generator(seed, 'plaintext', 0);
  for (let i = 0; i < plain.length; i += 4) {
    const w = g();
    plain[i] = w & 0xff;
    plain[i + 1] = (w >>> 8) & 0xff;
    plain[i + 2] = (w >>> 16) & 0xff;
    plain[i + 3] = w >>> 24;
  }
  const z = normalSampler(generator(seed, 'noise', 0));
  const leak = new Float64Array(N * 32);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < 16; j++) {
      const v = plain[i * 16 + j] ^ key[j];
      leak[i * 32 + 2 * j] = HAMMING[v] + sigma * z();
      leak[i * 32 + 2 * j + 1] = SBOX_HAMMING[v] + sigma * z();
    }
  }
  return { N, sigma, seed, key: Uint8Array.from(key), plain, leak };
}

const modelOf = (target) => (target === 'xor' ? HAMMING : SBOX_HAMMING);

/** The sums the attack on byte j needs from the first N traces: for every plaintext value its traces and the sum of their samples, and the sums of the samples. */
function cpaSums(traces, j, N, target) {
  const sample = target === 'xor' ? 0 : 1;
  const count = new Float64Array(256);
  const total = new Float64Array(256);
  let sl = 0;
  let sll = 0;
  for (let i = 0; i < N; i++) {
    const p = traces.plain[i * 16 + j];
    const l = traces.leak[i * 32 + 2 * j + sample];
    count[p] += 1;
    total[p] += l;
    sl += l;
    sll += l * l;
  }
  return { count, total, sl, sll, N };
}

/**
 * The correlation of every key guess k with the samples: the model is h_i
 * = HW(v) or HW(S(v)) with v = p_i xor k, and since h depends on p_i only,
 * the sums over the traces become sums over the 256 values of p. Also the
 * regression of the samples on the model for every guess: slope (the gain
 * of the device, 1 for the right key) and residual sum of squares, Syy (1
 * - r^2): the guess with the largest r is the one whose line fits best.
 */
function cpaFromSums(s, target) {
  const model = modelOf(target);
  const r = new Float64Array(256);
  const slope = new Float64Array(256);
  const rss = new Float64Array(256);
  const N = s.N;
  const vl = s.sll - (s.sl * s.sl) / N;
  for (let k = 0; k < 256; k++) {
    let sh = 0;
    let shh = 0;
    let shl = 0;
    for (let v = 0; v < 256; v++) {
      const m = model[v ^ k];
      sh += s.count[v] * m;
      shh += s.count[v] * m * m;
      shl += s.total[v] * m;
    }
    const cov = shl - (sh * s.sl) / N;
    const vh = shh - (sh * sh) / N;
    r[k] = vh > 0 && vl > 0 ? cov / Math.sqrt(vh * vl) : 0;
    slope[k] = vh > 0 ? cov / vh : 0;
    rss[k] = vl * (1 - r[k] * r[k]);
  }
  return { r, slope, rss };
}

/** The rank of the right key among the 256 guesses: 1 + how many have a larger correlation (the device's power grows with the Hamming weight). */
const rankOf = (r, right) => 1 + Array.from(r).filter((v, k) => k !== right && v > r[right]).length;

/** The attack on byte j with the first N traces: the correlation, slope and residual sum of squares of every guess, the best guess and the rank of the right one. */
export function cpaByte(traces, j = 0, N = traces.N, target = 'sbox') {
  const out = cpaFromSums(cpaSums(traces, j, N, target), target);
  const right = traces.key[j];
  let best = 0;
  for (let k = 1; k < 256; k++) if (out.r[k] > out.r[best]) best = k;
  let ghost = right === 0 ? 1 : 0;
  for (let k = 0; k < 256; k++) if (k !== right && out.r[k] > out.r[ghost]) ghost = k;
  return { ...out, N, j, target, right, best, ghost, rank: rankOf(out.r, right) };
}

/**
 * The attack as the traces arrive: after every size of `sizes` (up to the
 * traces there are), the correlation of the right key, the largest among
 * the wrong ones, and the rank of the right key. The sums grow one trace
 * at a time, as an attacker who measures and updates would do.
 */
export function cpaEvolution(traces, j = 0, target = 'sbox', sizes = CPA_SIZES) {
  const sample = target === 'xor' ? 0 : 1;
  const s = { count: new Float64Array(256), total: new Float64Array(256), sl: 0, sll: 0, N: 0 };
  const right = traces.key[j];
  const rows = [];
  let next = 0;
  const wanted = sizes.filter((n) => n <= traces.N);
  for (let i = 0; i < traces.N && next < wanted.length; i++) {
    const p = traces.plain[i * 16 + j];
    const l = traces.leak[i * 32 + 2 * j + sample];
    s.count[p] += 1;
    s.total[p] += l;
    s.sl += l;
    s.sll += l * l;
    s.N = i + 1;
    if (s.N === wanted[next]) {
      const { r } = cpaFromSums(s, target);
      let wrong = -Infinity;
      let wrongKey = -1;
      for (let k = 0; k < 256; k++) {
        if (k !== right && r[k] > wrong) {
          wrong = r[k];
          wrongKey = k;
        }
      }
      rows.push({ N: s.N, right: r[right], wrong, wrongKey, rank: rankOf(r, right) });
      next++;
    }
  }
  return rows;
}

/** The whole key, byte by byte, with the first N traces: the best guess of every byte and the rank of the right one. */
export function cpaKey(traces, N = traces.N, target = 'sbox') {
  const bytes = [];
  for (let j = 0; j < 16; j++) {
    const a = cpaByte(traces, j, N, target);
    bytes.push({ j, best: a.best, right: a.right, rank: a.rank, r: a.r[a.best], rRight: a.r[a.right] });
  }
  return { N, target, bytes, found: bytes.filter((b) => b.best === b.right).length };
}

/**
 * What the theory expects. The samples are HW + sigma Z and the Hamming
 * weight of a uniform byte has variance 8/4 = 2 (S is a bijection, so the
 * same holds for S(v)): the right guess has correlation rho = sqrt(2 / (2 +
 * sigma^2)). A wrong guess k = k* xor d predicts h(v xor d) instead of
 * h(v), so its correlation is rho kappa(d), with kappa(d) the correlation
 * of the two models over the 256 values of v (exact). For 'xor' kappa(d) =
 * 1 - HW(d)/4: a guess one bit away keeps 3/4 of the correlation, the
 * complement (d = 0xff) gets -rho. For 'sbox' the S-box scatters them.
 * The traces needed follow Fisher's z (tracesNeeded).
 */
export function cpaTheory(sigma, target = 'sbox', right = FIPS197_KEY[0]) {
  const model = modelOf(target);
  const rho = Math.sqrt(2 / (2 + sigma * sigma));
  let s1 = 0;
  let s2 = 0;
  for (let v = 0; v < 256; v++) {
    s1 += model[v];
    s2 += model[v] * model[v];
  }
  const variance = s2 / 256 - (s1 / 256) ** 2;
  const kappa = new Float64Array(256);
  for (let d = 0; d < 256; d++) {
    let c = 0;
    for (let v = 0; v < 256; v++) c += model[v] * model[v ^ d];
    kappa[d] = (c / 256 - (s1 / 256) ** 2) / variance;
  }
  const expected = Float64Array.from({ length: 256 }, (_, k) => rho * kappa[k ^ right]);
  let ghost = right === 0 ? 1 : 0;
  for (let k = 0; k < 256; k++) if (k !== right && expected[k] > expected[ghost]) ghost = k;
  return { rho, kappa, expected, ghost, rhoGhost: expected[ghost], traces: tracesNeeded(rho, expected[ghost]), tracesAgainstZero: tracesNeeded(rho, 0) };
}

/**
 * How many traces separate a correlation rho from a competitor rhoWrong:
 * the two sample correlations, through z = atanh(r), are nearly normal with
 * variance 1/(N - 3) each, so their difference has variance 2/(N - 3);
 * asking it to exceed z_(1 - alpha) standard deviations gives
 *   N = 3 + 2 z_(1 - alpha)^2 / (atanh(rho) - atanh(rhoWrong))^2
 *     = 3 + 8 z_(1 - alpha)^2 / (ln((1 + rho)/(1 - rho)) - ln((1 + rhoWrong)/(1 - rhoWrong)))^2.
 * With rhoWrong = 0 it is the rule of thumb of Mangard (2004).
 */
export function tracesNeeded(rho, rhoWrong = 0, alpha = 1e-4) {
  const z = normalQuantile(1 - alpha);
  const d = Math.atanh(rho) - Math.atanh(rhoWrong);
  return d > 0 ? 3 + (2 * z * z) / (d * d) : Infinity;
}

// ---------------------------------------------------------------------------
// 7. Il generatore: SplitMix64 e xoshiro128** (Vigna), come negli Homework #4-#7
// ---------------------------------------------------------------------------

const MASK64 = (1n << 64n) - 1n;
const GOLDEN = 0x9e3779b97f4a7c15n;

/** SplitMix64 (Steele, Lea and Flood, 2014), as in Vigna's reference code: 64-bit outputs, as BigInt. */
export function splitMix64(seed) {
  let x = BigInt.asUintN(64, BigInt(seed));
  return () => {
    x = (x + GOLDEN) & MASK64;
    let z = x;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK64;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK64;
    return z ^ (z >> 31n);
  };
}

const rotl = (x, k) => (x << k) | (x >>> (32 - k));

/** xoshiro128** 1.1 from the state (a, b, c, d), not all zero: unsigned 32-bit outputs. */
export function xoshiro128ss(a, b, c, d) {
  let s0 = a | 0;
  let s1 = b | 0;
  let s2 = c | 0;
  let s3 = d | 0;
  if ((s0 | s1 | s2 | s3) === 0) fail('the state of xoshiro128** must not be all zero');
  return () => {
    const result = Math.imul(rotl(Math.imul(s1, 5), 7), 9) >>> 0;
    const t = s1 << 9;
    s2 ^= s0;
    s3 ^= s1;
    s1 ^= s2;
    s0 ^= s3;
    s2 ^= t;
    s3 = rotl(s3, 11);
    return result;
  };
}

/** The streams of the page: 'main' first (the one checked against Python), then the simulated sample, the experiment on the law of r, the hosts of the regression towards the mean, the plaintexts and the noise of the traces. */
export const STREAMS = Object.freeze(['main', 'sample', 'sampling', 'mean', 'plaintext', 'noise']);

/** The initial state of stream `stream`, repetition j (from 0): two outputs of SplitMix64 as four 32-bit words. */
export function streamState(seed, stream, j) {
  const index = STREAMS.indexOf(stream);
  if (index < 0) fail(`unknown stream ${stream}`);
  const start = (BigInt(seed >>> 0) << 32n) | BigInt(j >>> 0);
  const next = splitMix64(start ^ ((GOLDEN * BigInt(index)) & MASK64));
  const a = next();
  const b = next();
  return [Number(a & 0xffffffffn), Number(a >> 32n), Number(b & 0xffffffffn), Number(b >> 32n)];
}

/** A stream: xoshiro128** from streamState. */
export const generator = (seed, stream, j) => xoshiro128ss(...streamState(seed, stream, j));

/** A uniform double in (0, 1) from two outputs: 53 random bits, never 0 and never 1. */
export const uniform53 = (next) => ((next() >>> 5) * 67108864 + (next() >>> 6) + 0.5) / 9007199254740992;

/** A new seed from the cryptographic generator, when there is one (the seed does not protect anything). */
export function randomSeed() {
  const c = globalThis.crypto;
  if (c && typeof c.getRandomValues === 'function') return c.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 4294967296);
}

/** Standard normal values by Box-Muller (1958): two uniforms give two independent normals, sqrt(-2 ln u1) (cos, sin)(2 pi u2). */
export function normalSampler(next) {
  let spare = null;
  return () => {
    if (spare !== null) {
      const v = spare;
      spare = null;
      return v;
    }
    const r = Math.sqrt(-2 * Math.log(uniform53(next)));
    const angle = 2 * Math.PI * uniform53(next);
    spare = r * Math.sin(angle);
    return r * Math.cos(angle);
  };
}



/** Runs a generator in slices of a few milliseconds, leaving the browser free to draw in between. */
export function runStepsAsync(makeSteps, { sliceMs = 12, schedule = (run) => setTimeout(run, 0) } = {}) {
  return new Promise((resolve, reject) => {
    let steps;
    try {
      steps = makeSteps();
    } catch (error) {
      reject(error);
      return;
    }
    const run = () => {
      const end = Date.now() + sliceMs;
      try {
        let step = steps.next();
        while (!step.done && Date.now() < end) step = steps.next();
        if (step.done) resolve(step.value);
        else schedule(run);
      } catch (error) {
        reject(error);
      }
    };
    schedule(run);
  });
}



// ---------------------------------------------------------------------------
// 8. I grafici: righe, istogrammi, il piano (punti, rette, residui, curve),
//    le barre delle chiavi, la matrice delle correlazioni; etichette sotto
//    il puntatore e legende a pulsanti
// ---------------------------------------------------------------------------

export const DEFAULT_PALETTE = {
  background: '#ffffff',
  text: '#444444',
  grid: '#eeeeee',
  bars: '#5c6bc0',
  reference: '#d52349',
  highlight: '#d52349',
  // the first seven as in the other homework; the others for the stacked bars of the flags (up to 11 levels)
  series: ['#5c6bc0', '#d52349', '#2e7d6b', '#f0a500', '#8e24aa', '#00838f', '#777777', '#8d6e63', '#9e9d24', '#ef6c00', '#1e88e5', '#ad1457'],
};

/**
 * Sizes a canvas for drawing at the device's pixel density. `knownWidth`,
 * when given (for example by a ResizeObserver), avoids reading clientWidth,
 * which right after another canvas has been resized would force the browser
 * to lay out the whole page again.
 */
function setupCanvas(canvas, aspect, knownWidth = 0) {
  const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
  const width = knownWidth > 0 ? knownWidth : canvas.clientWidth || 480;
  const height = Math.round(width * aspect);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

const chartNumber = (text, decimal) => (decimal === '.' ? text : text.replace('.', decimal));

/** A short number for an axis: 0, 0.05, 1.5, 200, 10000, 1e-4. */
export function axisLabel(v, decimal = '.') {
  if (v === 0) return '0';
  const a = Math.abs(v);
  let s;
  if (a >= 1) s = Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
  else if (a >= 0.001) s = String(Number(v.toPrecision(2)));
  else s = v.toExponential(0);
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
function xTickLabel(ctx, label, x, y, width) {
  const half = ctx.measureText(label).width / 2;
  ctx.fillText(label, Math.min(Math.max(x, half + 1), width - half - 1), y);
}


const LINE_ASPECT = 0.56;
const LINE_MARGIN = { left: 44, right: 12, top: 10, bottom: 24 };
const HIST_ASPECT = 0.56;
const HIST_MARGIN = { left: 44, right: 12, top: 10, bottom: 24 };

/** Where the plot of drawLineChart lies on a canvas of this width, and the pixel of every x value; xMin and xMax, when given (a zoomed view), replace the first and last x. */
function lineLayout(data, width) {
  const height = Math.round(width * LINE_ASPECT);
  const margin = LINE_MARGIN;
  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;
  const x0 = data.xMin ?? data.x[0];
  const x1 = data.xMax ?? data.x[data.x.length - 1];
  const scale = (v) => (data.logX ? (Math.log(v) - Math.log(x0)) / (Math.log(x1) - Math.log(x0)) : (v - x0) / (x1 - x0));
  const px = (v) => margin.left + w * scale(v);
  return { margin, w, h, height, px, xs: data.x.map(px) };
}

/**
 * Line chart: one line per series over the same x values, on linear or
 * logarithmic axes, each with an optional shaded band (a confidence
 * interval), dashed or dotted (a bound, a theoretical line), with or without
 * dots; null values are skipped. The colours are palette.series in order, or
 * the one of `colorIndex`; the legend is written in the page, under the
 * figure, where it can be read and translated.
 */
export function drawLineChart(canvas, { x, series, logX = false, logY = false, xMin = null, xMax = null, yMin = 0, yMax = 1, yTicks = [], xTicks = [], yFormat = null, hidden = [], zoomed = false, decimal = '.', width: knownWidth = 0 }, palette = DEFAULT_PALETTE) {
  const pal = { ...DEFAULT_PALETTE, ...palette };
  const { ctx, width, height } = setupCanvas(canvas, LINE_ASPECT, knownWidth);
  const { margin, w, h, px } = lineLayout({ x, logX, xMin, xMax }, width);
  const ty = (v) => (logY ? Math.log10(v) : v);
  const lo = ty(yMin);
  const hi = ty(yMax);
  // values beyond the axis stay on its edge; in a zoomed view they go on and the plot clips them
  const reach = zoomed ? hi - lo : 0;
  const py = (v) => {
    const t = logY && !(v > 0) ? lo - reach : ty(v);
    return margin.top + h * (1 - (Math.min(hi + reach, Math.max(lo - reach, t)) - lo) / (hi - lo));
  };
  const shown = (v) => v !== null && v !== undefined && !Number.isNaN(v) && (!logY || v > 0);
  const label = yFormat || ((v) => axisLabel(v, decimal));
  ctx.fillStyle = pal.background;
  ctx.fillRect(0, 0, width, height);
  ctx.font = '11px sans-serif';
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'right';
  for (const v of yTicks) {
    ctx.beginPath();
    ctx.moveTo(margin.left, py(v));
    ctx.lineTo(margin.left + w, py(v));
    ctx.stroke();
    ctx.fillText(label(v), margin.left - 4, py(v) + 4);
  }
  ctx.textAlign = 'center';
  for (const v of xTicks) {
    ctx.beginPath();
    ctx.moveTo(px(v), margin.top);
    ctx.lineTo(px(v), margin.top + h);
    ctx.stroke();
    xTickLabel(ctx, axisLabel(v, decimal), px(v), margin.top + h + 15, width);
  }
  ctx.strokeRect(margin.left, margin.top, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(margin.left, margin.top, w, h);
  ctx.clip();
  series.forEach((s, i) => {
    if (hidden.includes(`series:${i}`)) return;
    const color = pal.series[(s.colorIndex ?? i) % pal.series.length];
    const points = x.map((v, j) => [px(v), s.values[j]]).filter(([, v]) => shown(v));
    if (s.band) {
      const band = x.map((v, j) => [px(v), s.band[j]]).filter(([, b]) => b && !Number.isNaN(b[0]) && !Number.isNaN(b[1]));
      if (band.length > 1) {
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = color;
        ctx.beginPath();
        band.forEach(([X, b], j) => (j ? ctx.lineTo(X, py(b[1])) : ctx.moveTo(X, py(b[1]))));
        for (let j = band.length - 1; j >= 0; j--) ctx.lineTo(band[j][0], py(band[j][1][0]));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    if (!s.dotsOnly) {
      ctx.strokeStyle = color;
      ctx.lineWidth = s.dashed || s.dotted ? 1.5 : 2;
      ctx.setLineDash(s.dashed ? [5, 4] : s.dotted ? [2, 3] : []);
      ctx.beginPath();
      points.forEach(([X, v], j) => (j ? ctx.lineTo(X, py(v)) : ctx.moveTo(X, py(v))));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (s.dots ?? (s.dotsOnly || (!s.dashed && !s.dotted))) {
      ctx.fillStyle = color;
      for (const [X, v] of points) {
        ctx.beginPath();
        ctx.arc(X, py(v), 2.6, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  });
  ctx.restore();
}

/** The top of the y axis of drawHistogram: yMax, or 8% above the tallest bar or point of the curves. */
function histTop({ bars, curve = null, fisher = null, yMax = null }) {
  if (yMax !== null && yMax !== undefined) return yMax;
  let top = 1e-12;
  for (const b of bars) top = Math.max(top, b.value);
  for (const c of [curve, fisher]) if (c) for (const [, v] of c) top = Math.max(top, v);
  return top * 1.08;
}

/** Where the plot of drawHistogram lies on a canvas of this width. */
function histLayout(data, width) {
  const height = Math.round(width * HIST_ASPECT);
  const margin = HIST_MARGIN;
  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;
  const px = (v) => margin.left + (w * (v - data.x0)) / (data.x1 - data.x0);
  return { margin, w, h, height, px };
}

/**
 * Histogram on a continuous axis: the bars [{ from, to, value }] (the
 * simulation, as densities), the exact density (`curve`, points [x, y]),
 * Fisher's normal approximation (`fisher`, dashed) and a vertical line at
 * `marker` (the true rho). `hidden` lists the parts the legend hides
 * ('bars', 'curve', 'fisher', 'marker'), which still count for the axis.
 */
export function drawHistogram(canvas, { x0, x1, bars, curve = null, fisher = null, marker = null, yMin = 0, yMax = null, yTicks = null, xTicks = [], hidden = [], decimal = '.', width: knownWidth = 0 }, palette = DEFAULT_PALETTE) {
  const pal = { ...DEFAULT_PALETTE, ...palette };
  const { ctx, width, height } = setupCanvas(canvas, HIST_ASPECT, knownWidth);
  const { margin, w, h, px } = histLayout({ x0, x1 }, width);
  const top = histTop({ bars, curve, fisher, yMax });
  const py = (v) => margin.top + h * (1 - Math.min(1, Math.max(0, (v - yMin) / (top - yMin))));
  ctx.fillStyle = pal.background;
  ctx.fillRect(0, 0, width, height);
  ctx.font = '11px sans-serif';
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'center';
  for (const v of xTicks) {
    ctx.beginPath();
    ctx.moveTo(px(v), margin.top);
    ctx.lineTo(px(v), margin.top + h);
    ctx.stroke();
    xTickLabel(ctx, axisLabel(v, decimal), px(v), margin.top + h + 15, width);
  }
  ctx.textAlign = 'right';
  for (const v of yTicks || niceTicks(0, top / 1.08, 3)) {
    ctx.beginPath();
    ctx.moveTo(margin.left, py(v));
    ctx.lineTo(margin.left + w, py(v));
    ctx.stroke();
    ctx.fillText(axisLabel(v, decimal), margin.left - 4, py(v) + 4);
  }
  ctx.strokeRect(margin.left, margin.top, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(margin.left, margin.top, w, h);
  ctx.clip();
  ctx.fillStyle = pal.series[0];
  ctx.globalAlpha = 0.85;
  for (const b of hidden.includes('bars') ? [] : bars) {
    const left = px(b.from);
    const right = px(b.to);
    const gap = right - left > 4 ? 0.6 : 0;
    ctx.fillRect(left + gap, py(b.value), Math.max(0.8, right - left - 2 * gap), margin.top + h - py(b.value));
  }
  ctx.globalAlpha = 1;
  const line = (points, color, dashed) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(dashed ? [6, 4] : []);
    ctx.beginPath();
    points.forEach(([X, v], i) => (i ? ctx.lineTo(px(X), py(v)) : ctx.moveTo(px(X), py(v))));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  if (curve && curve.length > 1 && !hidden.includes('curve')) line(curve, pal.series[2], false);
  if (fisher && fisher.length > 1 && !hidden.includes('fisher')) line(fisher, pal.series[3], true);
  if (marker !== null && !hidden.includes('marker')) {
    ctx.strokeStyle = pal.reference;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(px(marker), margin.top);
    ctx.lineTo(px(marker), margin.top + h);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// --- Il piano: punti, rette, residui, curve -----------------------------------

const PLANE_MARGIN = { left: 50, right: 14, top: 12, bottom: 26 };

/** The height of a plane over its width: squarer on a phone, where a wide plot would be too flat. */
const planeAspect = (data, width) => data.aspect ?? (width < 520 ? 0.86 : 0.62);

/** Where the plot of drawPlane lies, and the pixel of every value of the two axes. */
function planeLayout(data, width) {
  const height = Math.round(width * planeAspect(data, width));
  const margin = PLANE_MARGIN;
  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;
  const px = (v) => margin.left + (w * (v - data.x0)) / (data.x1 - data.x0);
  const py = (v) => margin.top + h * (1 - (v - data.y0) / (data.y1 - data.y0));
  return { margin, w, h, height, px, py };
}

/** A colour of a layer: an index of palette.series, or the name of a colour of the palette. */
const colorOf = (pal, c) => (typeof c === 'number' ? pal.series[c % pal.series.length] : pal[c] || c);

/** The radius of the points of a layer: smaller when they are many, and growing with the square root of the weight when equal points are drawn once. */
function pointRadius(layer, count) {
  if (layer.size) return layer.size;
  if (count > 5000) return 1.5;
  if (count > 600) return 2.1;
  if (count > 60) return 2.8;
  return 4;
}

/**
 * A plane with continuous axes [x0, x1] x [y0, y1], drawn in layers, in
 * this order:
 *   quadrants  { x, y, part }: the four quadrants around a centre, the two
 *              where (x - mx)(y - my) > 0 in one colour, the others in another
 *   segments   [{ list: [x1, y1, x2, y2, ...], color, part }]: the residuals
 *   points     [{ xs, ys, weights?, flags?, color, part, size?, alpha? }]:
 *              weights draw equal points once, with area proportional to how
 *              many; flags mark the points drawn in the colour of `flagColor`
 *   lines      [{ a, b, along: 'x' (y = a + b x) or 'y' (x = a + b y), color, dashed, width, part }]
 *   curves     [{ points: [[x, y], ...], color, dashed, width, part }]
 *   markers    [{ x, y, color, radius, part }]
 * xTicks and yTicks, xName and yName (the names of the axes, small, in two
 * corners of the plot). `hidden` lists the parts the legend hides.
 */
export function drawPlane(canvas, data, palette = DEFAULT_PALETTE) {
  const pal = { ...DEFAULT_PALETTE, ...palette };
  const { xTicks = [], yTicks = [], hidden = [], decimal = '.', width: knownWidth = 0 } = data;
  const known = knownWidth > 0 ? knownWidth : canvas.clientWidth || 480;
  const { ctx, width, height } = setupCanvas(canvas, planeAspect(data, known), known);
  const { margin, w, h, px, py } = planeLayout(data, width);
  const on = (part) => !part || !hidden.includes(part);
  ctx.fillStyle = pal.background;
  ctx.fillRect(0, 0, width, height);
  ctx.font = '11px sans-serif';
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'right';
  for (const v of yTicks) {
    ctx.beginPath();
    ctx.moveTo(margin.left, py(v));
    ctx.lineTo(margin.left + w, py(v));
    ctx.stroke();
    ctx.fillText(axisLabel(v, decimal), margin.left - 4, py(v) + 4);
  }
  ctx.textAlign = 'center';
  for (const v of xTicks) {
    ctx.beginPath();
    ctx.moveTo(px(v), margin.top);
    ctx.lineTo(px(v), margin.top + h);
    ctx.stroke();
    xTickLabel(ctx, axisLabel(v, decimal), px(v), margin.top + h + 15, width);
  }
  ctx.strokeRect(margin.left, margin.top, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(margin.left, margin.top, w, h);
  ctx.clip();
  const q = data.quadrants;
  if (q && on(q.part)) {
    const X = Math.min(margin.left + w, Math.max(margin.left, px(q.x)));
    const Y = Math.min(margin.top + h, Math.max(margin.top, py(q.y)));
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = pal.series[1];
    ctx.fillRect(X, margin.top, margin.left + w - X, Y - margin.top);
    ctx.fillRect(margin.left, Y, X - margin.left, margin.top + h - Y);
    ctx.fillStyle = pal.series[0];
    ctx.fillRect(margin.left, margin.top, X - margin.left, Y - margin.top);
    ctx.fillRect(X, Y, margin.left + w - X, margin.top + h - Y);
    ctx.globalAlpha = 1;
  }
  for (const s of data.segments || []) {
    if (!on(s.part)) continue;
    ctx.strokeStyle = colorOf(pal, s.color ?? 6);
    ctx.globalAlpha = s.alpha ?? 0.7;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k + 3 < s.list.length; k += 4) {
      ctx.moveTo(px(s.list[k]), py(s.list[k + 1]));
      ctx.lineTo(px(s.list[k + 2]), py(s.list[k + 3]));
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const layer of data.points || []) {
    if (!on(layer.part)) continue;
    const n = layer.xs.length;
    const total = layer.weights ? layer.weights.reduce((a, b) => a + b, 0) : n;
    const base = pointRadius(layer, total);
    const color = colorOf(pal, layer.color ?? 0);
    const flagged = colorOf(pal, layer.flagColor ?? 'highlight');
    ctx.globalAlpha = layer.alpha ?? (total > 5000 ? 0.35 : total > 600 ? 0.5 : 0.8);
    for (let i = 0; i < n; i++) {
      const radius = layer.weights ? Math.min(16, base * Math.sqrt(layer.weights[i])) : base;
      ctx.fillStyle = layer.flags && layer.flags[i] ? flagged : color;
      ctx.beginPath();
      ctx.arc(px(layer.xs[i]), py(layer.ys[i]), radius, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (const line of data.lines || []) {
    if (!on(line.part)) continue;
    ctx.strokeStyle = colorOf(pal, line.color ?? 1);
    ctx.lineWidth = line.width ?? 2;
    ctx.setLineDash(line.dashed ? [7, 5] : []);
    ctx.beginPath();
    if (line.along === 'y') {
      ctx.moveTo(px(line.a + line.b * data.y0), py(data.y0));
      ctx.lineTo(px(line.a + line.b * data.y1), py(data.y1));
    } else {
      ctx.moveTo(px(data.x0), py(line.a + line.b * data.x0));
      ctx.lineTo(px(data.x1), py(line.a + line.b * data.x1));
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const curve of data.curves || []) {
    if (!on(curve.part) || curve.points.length < 2) continue;
    ctx.strokeStyle = colorOf(pal, curve.color ?? 2);
    ctx.lineWidth = curve.width ?? 1.6;
    ctx.setLineDash(curve.dashed ? [5, 4] : []);
    ctx.beginPath();
    curve.points.forEach(([x, y], k) => (k ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const m of data.markers || []) {
    if (!on(m.part)) continue;
    ctx.beginPath();
    ctx.arc(px(m.x), py(m.y), m.radius ?? 5, 0, 2 * Math.PI);
    ctx.fillStyle = colorOf(pal, m.color ?? 'highlight');
    ctx.fill();
    ctx.strokeStyle = pal.background;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
  // the names of the axes: y at the top left, x at the bottom right, on a strip of background
  const name = (text, x, y, align) => {
    if (!text) return;
    ctx.font = '11px sans-serif';
    ctx.textAlign = align;
    const tw = ctx.measureText(text).width;
    const left = align === 'left' ? x - 3 : x - tw - 3;
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = pal.background;
    ctx.fillRect(left, y - 11, tw + 6, 15);
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.text;
    ctx.fillText(text, x, y);
  };
  name(data.yName, margin.left + 6, margin.top + 14, 'left');
  name(data.xName, margin.left + w - 6, margin.top + h - 6, 'right');
}

/** The axes of a plane around some points: a margin of 6% on every side, and round ticks. */
export function planeAxes(xs, ys, { pad = 0.06, include = [] } = {}) {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  const take = (x, y) => {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  };
  for (let i = 0; i < xs.length; i++) take(xs[i], ys[i]);
  for (const [x, y] of include) take(x, y);
  if (!(x1 > x0)) [x0, x1] = [x0 - 1, x0 + 1];
  if (!(y1 > y0)) [y0, y1] = [y0 - 1, y0 + 1];
  const dx = (x1 - x0) * pad;
  const dy = (y1 - y0) * pad;
  const out = { x0: x0 - dx, x1: x1 + dx, y0: y0 - dy, y1: y1 + dy };
  return { ...out, xTicks: niceTicks(out.x0, out.x1, 6), yTicks: niceTicks(out.y0, out.y1, 5) };
}

/** Equal points counted once: the distinct pairs, with how many times each appears (the weights of drawPlane), and for every distinct pair one of its indices. */
export function groupPoints(xs, ys) {
  const seen = new Map();
  const gx = [];
  const gy = [];
  const weights = [];
  const first = [];
  for (let i = 0; i < xs.length; i++) {
    const key = `${xs[i]},${ys[i]}`;
    const k = seen.get(key);
    if (k === undefined) {
      seen.set(key, gx.length);
      gx.push(xs[i]);
      gy.push(ys[i]);
      weights.push(1);
      first.push(i);
    } else weights[k] += 1;
  }
  return { xs: Float64Array.from(gx), ys: Float64Array.from(gy), weights, first };
}

// --- Le barre delle 256 chiavi ------------------------------------------------

const BARS_ASPECT = 0.5;
const BARS_MARGIN = { left: 44, right: 12, top: 10, bottom: 24 };

/** Where the plot of drawBars lies: the guesses from xMin to xMax (0 to 256 when not zoomed), the values from yMin to yMax. */
function barsLayout(data, width) {
  const height = Math.round(width * (width < 520 ? 0.7 : BARS_ASPECT));
  const margin = BARS_MARGIN;
  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;
  const x0 = data.xMin ?? 0;
  const x1 = data.xMax ?? data.values.length;
  const px = (v) => margin.left + (w * (v - x0)) / (x1 - x0);
  const py = (v) => margin.top + h * (1 - (v - data.yMin) / (data.yMax - data.yMin));
  return { margin, w, h, height, px, py, x0, x1 };
}

/**
 * One bar per key guess, from 0 to its correlation (negative ones go
 * down): the right key in the colour of `highlight` (part 'right'), the
 * strongest wrong one in another (part 'ghost'), the others in the first
 * colour (part 'others'); `band`, when given, draws the dashed lines +-band
 * (part 'band'), beyond which a correlation is not noise.
 */
export function drawBars(canvas, data, palette = DEFAULT_PALETTE) {
  const pal = { ...DEFAULT_PALETTE, ...palette };
  const { values, accent = -1, second = -1, band = null, yTicks = [], xTicks = [], hidden = [], decimal = '.', width: knownWidth = 0 } = data;
  const known = knownWidth > 0 ? knownWidth : canvas.clientWidth || 480;
  const { ctx, width, height } = setupCanvas(canvas, known < 520 ? 0.7 : BARS_ASPECT, known);
  const { margin, w, h, px, py } = barsLayout(data, width);
  ctx.fillStyle = pal.background;
  ctx.fillRect(0, 0, width, height);
  ctx.font = '11px sans-serif';
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'right';
  for (const v of yTicks) {
    ctx.beginPath();
    ctx.moveTo(margin.left, py(v));
    ctx.lineTo(margin.left + w, py(v));
    ctx.stroke();
    ctx.fillText(axisLabel(v, decimal), margin.left - 4, py(v) + 4);
  }
  ctx.textAlign = 'center';
  for (const v of xTicks) xTickLabel(ctx, String(v), px(v + 0.5), margin.top + h + 15, width);
  ctx.strokeRect(margin.left, margin.top, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(margin.left, margin.top, w, h);
  ctx.clip();
  const zero = py(0);
  for (let k = 0; k < values.length; k++) {
    const part = k === accent ? 'right' : k === second ? 'ghost' : 'others';
    if (hidden.includes(part)) continue;
    const left = px(k);
    const right = px(k + 1);
    const gap = right - left > 3 ? 0.4 : 0;
    ctx.fillStyle = k === accent ? pal.highlight : k === second ? pal.series[3] : pal.series[0];
    ctx.globalAlpha = k === accent || k === second ? 1 : 0.7;
    const y = py(values[k]);
    ctx.fillRect(left + gap, Math.min(y, zero), Math.max(1, right - left - 2 * gap), Math.max(1, Math.abs(zero - y)));
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = pal.text;
  ctx.beginPath();
  ctx.moveTo(margin.left, zero);
  ctx.lineTo(margin.left + w, zero);
  ctx.stroke();
  if (band !== null && !hidden.includes('band')) {
    ctx.strokeStyle = pal.series[6];
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (const v of [band, -band]) {
      ctx.moveTo(margin.left, py(v));
      ctx.lineTo(margin.left + w, py(v));
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// --- La matrice delle correlazioni --------------------------------------------

/** Where the cells of drawHeatmap lie: the names of the rows on the left, the numbers of the columns on top, square cells. */
function heatLayout(data, width) {
  const n = data.labels.length;
  const left = width < 520 ? 104 : 168;
  const top = 22;
  const cell = Math.max(12, Math.floor((width - left - 8) / n));
  return { n, left, top, cell, height: top + n * cell + 10 };
}

/**
 * A matrix of correlations: one square per pair, red for positive values,
 * blue for negative ones, as strong as |r|; the value written inside when
 * the square is large enough; null (a variable constant in the data) in
 * grey. The rows carry the number and the name of the variable, the
 * columns the number. `mark` outlines a cell [i, j].
 */
export function drawHeatmap(canvas, { labels, values, mark = null, decimal = '.', width: knownWidth = 0 }, palette = DEFAULT_PALETTE) {
  const pal = { ...DEFAULT_PALETTE, ...palette };
  const known = knownWidth > 0 ? knownWidth : canvas.clientWidth || 480;
  const L = heatLayout({ labels }, known);
  const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
  canvas.width = Math.round(known * dpr);
  canvas.height = Math.round(L.height * dpr);
  canvas.style.height = `${L.height}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = pal.background;
  ctx.fillRect(0, 0, known, L.height);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'center';
  for (let j = 0; j < L.n; j++) ctx.fillText(String(j + 1), L.left + (j + 0.5) * L.cell, L.top - 7);
  ctx.textAlign = 'right';
  // the name, shortened with a dot when it does not fit, then the number of the column
  const fit = (text, room) => {
    let t = text;
    while (t.length > 3 && ctx.measureText(`${t}.`).width > room) t = t.slice(0, -1);
    return t === text ? t : `${t}.`;
  };
  for (let i = 0; i < L.n; i++) ctx.fillText(`${fit(labels[i], L.left - 28)} ${i + 1}`, L.left - 5, L.top + (i + 0.5) * L.cell + 4);
  for (let i = 0; i < L.n; i++) {
    for (let j = 0; j < L.n; j++) {
      const v = values[i][j];
      const x = L.left + j * L.cell;
      const y = L.top + i * L.cell;
      ctx.fillStyle = pal.background;
      ctx.fillRect(x, y, L.cell, L.cell);
      if (v === null) {
        ctx.fillStyle = pal.grid;
        ctx.fillRect(x + 1, y + 1, L.cell - 2, L.cell - 2);
        continue;
      }
      ctx.globalAlpha = Math.min(1, Math.abs(v));
      ctx.fillStyle = v >= 0 ? pal.series[1] : pal.series[0];
      ctx.fillRect(x + 1, y + 1, L.cell - 2, L.cell - 2);
      ctx.globalAlpha = 1;
      if (L.cell >= 30) {
        ctx.fillStyle = Math.abs(v) > 0.55 ? pal.background : pal.text;
        ctx.textAlign = 'center';
        ctx.fillText(chartNumber(v.toFixed(2), decimal).replace(/^(-?)0([.,])/, '$1$2'), x + L.cell / 2, y + L.cell / 2 + 4);
      }
    }
  }
  if (mark) {
    ctx.strokeStyle = pal.text;
    ctx.lineWidth = 2;
    ctx.strokeRect(L.left + mark[1] * L.cell + 1, L.top + mark[0] * L.cell + 1, L.cell - 2, L.cell - 2);
  }
}

// --- Le funzioni comuni dei grafici: altezza, vista, che cosa c'e' sotto il puntatore

/** The family of every drawing function (chartkit/kitFamilies.js): what the parts of its charts are called, and where its curves are. */
export const chartFamilies = new Map([[drawLineChart, 'lines'], [drawHistogram, 'histogram'], [drawPlane, 'plane'], [drawBars, 'guesses'], [drawHeatmap, 'whole']]);

/** The height of the canvas of a chart at this width. */
export function chartHeight(draw, data, width) {
  if (draw === drawLineChart) return lineLayout(data, width).height;
  if (draw === drawPlane) return planeLayout(data, width).height;
  if (draw === drawBars) return barsLayout(data, width).height;
  if (draw === drawHeatmap) return heatLayout(data, width).height;
  return histLayout(data, width).height;
}

/**
 * The ticks of an axis shown from lo to hi: round values on a linear axis,
 * powers of ten on a logarithmic one (1, 2 and 5 times them when the view
 * holds fewer than two powers).
 */
export function axisTicks(lo, hi, log = false) {
  if (!log) return niceTicks(lo, hi, 5);
  const inside = (v) => v >= lo * (1 - 1e-9) && v <= hi * (1 + 1e-9);
  const first = Math.floor(Math.log10(lo));
  const last = Math.ceil(Math.log10(hi));
  const powers = [];
  for (let k = first; k <= last; k++) if (inside(10 ** k)) powers.push(10 ** k);
  if (powers.length >= 2) return powers;
  const steps = [];
  for (let k = first; k <= last; k++) for (const f of [1, 2, 5]) if (inside(f * 10 ** k)) steps.push(Number((f * 10 ** k).toPrecision(12)));
  return steps.length >= 2 ? steps : niceTicks(lo, hi, 4);
}

/** The ticks of the guesses of drawBars: about six round values in the range shown. */
const barTicks = (lo, hi) => niceTicks(Math.ceil(lo), Math.floor(hi) - 1, 6).filter((v) => Number.isInteger(v));

/**
 * Where the plot of a chart lies on a canvas of this width, and the values
 * it shows, for the charts that can be zoomed: { plot: { x, y, w, h } in
 * CSS pixels, x: { min, max, log }, y: { min, max, log }, zoom }. null for
 * the matrix, which has no continuous axes. The interactive charts
 * (chartkit) convert the pointer into values with it.
 */
export function chartFrame(draw, data, width) {
  if (draw === drawLineChart) {
    const L = lineLayout(data, width);
    return {
      plot: { x: L.margin.left, y: L.margin.top, w: L.w, h: L.h },
      x: { min: data.xMin ?? data.x[0], max: data.xMax ?? data.x[data.x.length - 1], log: !!data.logX },
      y: { min: data.yMin ?? 0, max: data.yMax ?? 1, log: !!data.logY },
      zoom: 'xy',
    };
  }
  if (draw === drawHistogram) {
    const L = histLayout(data, width);
    return { plot: { x: L.margin.left, y: L.margin.top, w: L.w, h: L.h }, x: { min: data.x0, max: data.x1, log: false }, y: { min: data.yMin || 0, max: histTop(data), log: false }, zoom: 'xy' };
  }
  if (draw === drawPlane) {
    const L = planeLayout(data, width);
    return { plot: { x: L.margin.left, y: L.margin.top, w: L.w, h: L.h }, x: { min: data.x0, max: data.x1, log: false }, y: { min: data.y0, max: data.y1, log: false }, zoom: 'xy' };
  }
  if (draw === drawBars) {
    const L = barsLayout(data, width);
    return { plot: { x: L.margin.left, y: L.margin.top, w: L.w, h: L.h }, x: { min: L.x0, max: L.x1, log: false }, y: { min: data.yMin, max: data.yMax, log: false }, zoom: 'xy' };
  }
  return null;
}

/**
 * The same data drawn in another view, { x: [lo, hi] or null, y: [lo, hi]
 * or null } in the units of the axes: the range and the ticks of every
 * axis given, the rest unchanged.
 */
export function withView(draw, data, view) {
  if (!view || (!view.x && !view.y)) return data;
  if (draw === drawLineChart) {
    const out = { ...data, zoomed: true };
    if (view.x) Object.assign(out, { xMin: view.x[0], xMax: view.x[1], xTicks: axisTicks(view.x[0], view.x[1], data.logX) });
    if (view.y) Object.assign(out, { yMin: view.y[0], yMax: view.y[1], yTicks: axisTicks(view.y[0], view.y[1], data.logY) });
    return out;
  }
  if (draw === drawHistogram) {
    const out = { ...data };
    if (view.x) Object.assign(out, { x0: view.x[0], x1: view.x[1], xTicks: axisTicks(view.x[0], view.x[1]) });
    if (view.y) Object.assign(out, { yMin: view.y[0], yMax: view.y[1], yTicks: axisTicks(view.y[0], view.y[1]) });
    return out;
  }
  if (draw === drawPlane) {
    const out = { ...data };
    if (view.x) Object.assign(out, { x0: view.x[0], x1: view.x[1], xTicks: niceTicks(view.x[0], view.x[1], 6) });
    if (view.y) Object.assign(out, { y0: view.y[0], y1: view.y[1], yTicks: niceTicks(view.y[0], view.y[1], 5) });
    return out;
  }
  if (draw === drawBars) {
    const out = { ...data };
    if (view.x) Object.assign(out, { xMin: view.x[0], xMax: view.x[1], xTicks: barTicks(view.x[0], view.x[1]) });
    if (view.y) Object.assign(out, { yMin: view.y[0], yMax: view.y[1], yTicks: niceTicks(view.y[0], view.y[1], 5) });
    return out;
  }
  return data;
}

/** The point of a plane nearest to (x, y) within `reach` pixels, among the layers and markers on screen: { set, index } (set -1 for a marker). */
function planeNearest(data, width, x, y, reach) {
  const { px, py, margin, w, h } = planeLayout(data, width);
  const off = data.hidden || [];
  let best = null;
  let distance = reach * reach;
  const inside = (X, Y) => X >= margin.left - 1 && X <= margin.left + w + 1 && Y >= margin.top - 1 && Y <= margin.top + h + 1;
  (data.points || []).forEach((layer, s) => {
    if (layer.part && off.includes(layer.part)) return;
    for (let i = 0; i < layer.xs.length; i++) {
      const X = px(layer.xs[i]);
      const Y = py(layer.ys[i]);
      const d = (X - x) ** 2 + (Y - y) ** 2;
      if (d <= distance && inside(X, Y)) {
        distance = d;
        best = { set: s, index: i, X, Y };
      }
    }
  });
  (data.markers || []).forEach((m, i) => {
    if (m.part && off.includes(m.part)) return;
    const X = px(m.x);
    const Y = py(m.y);
    const d = (X - x) ** 2 + (Y - y) ** 2;
    if (d <= distance && inside(X, Y)) {
      distance = d;
      best = { set: -1, index: i, X, Y };
    }
  });
  return best;
}

/**
 * What lies under the point (x, y) of a chart drawn at this width, in CSS
 * pixels from its top left corner; null outside the plot or on a hidden
 * part. For lines, the index of the nearest x; for histograms and bars, the
 * bar; for a plane, the nearest point; for the matrix, the cell (index i n
 * + j). `rect` is the rectangle to outline.
 */
export function chartHitTest(draw, data, width, x, y) {
  const off = data.hidden || [];
  if (draw === drawLineChart) {
    const { margin, h, w, xs } = lineLayout(data, width);
    if (x < margin.left - 6 || x > margin.left + w + 6 || y < margin.top || y > margin.top + h) return null;
    let index = -1;
    xs.forEach((X, i) => {
      if (X < margin.left - 1 || X > margin.left + w + 1) return;
      if (index < 0 || Math.abs(X - x) < Math.abs(xs[index] - x)) index = i;
    });
    if (index < 0) return null;
    return { kind: 'point', index, rect: { x: xs[index] - 3, y: margin.top, width: 6, height: h } };
  }
  if (draw === drawPlane) {
    const hit = planeNearest(data, width, x, y, 14);
    if (!hit) return null;
    return { kind: hit.set < 0 ? 'marker' : 'point', set: hit.set, index: hit.index, rect: { x: hit.X - 6, y: hit.Y - 6, width: 12, height: 12 } };
  }
  if (draw === drawBars) {
    const L = barsLayout(data, width);
    if (x < L.margin.left || x > L.margin.left + L.w || y < L.margin.top || y > L.margin.top + L.h) return null;
    const index = Math.floor(L.x0 + ((x - L.margin.left) / L.w) * (L.x1 - L.x0));
    if (index < 0 || index >= data.values.length) return null;
    const part = index === data.accent ? 'right' : index === data.second ? 'ghost' : 'others';
    if (off.includes(part)) return null;
    const left = L.px(index);
    return { kind: 'bar', index, rect: { x: left, y: L.margin.top, width: Math.max(2, L.px(index + 1) - left), height: L.h } };
  }
  if (draw === drawHeatmap) {
    const L = heatLayout(data, width);
    const i = Math.floor((y - L.top) / L.cell);
    const j = Math.floor((x - L.left) / L.cell);
    if (i < 0 || j < 0 || i >= L.n || j >= L.n) return null;
    return { kind: 'cell', index: i * L.n + j, row: i, col: j, rect: { x: L.left + j * L.cell, y: L.top + i * L.cell, width: L.cell, height: L.cell } };
  }
  const { margin, w, h, px } = histLayout(data, width);
  if (x < margin.left || x > margin.left + w || y < margin.top || y > margin.top + h) return null;
  if (off.includes('bars')) return null;
  const index = data.bars.findIndex((b) => x >= px(b.from) && x < px(b.to));
  if (index < 0) return null;
  const b = data.bars[index];
  return { kind: 'bar', index, rect: { x: px(b.from), y: margin.top, width: Math.max(2, px(b.to) - px(b.from)), height: h } };
}

/**
 * The reverse of chartHitTest: what the pointer would hit on the point,
 * the bar or the cell `index`; null for any other chart or index. A row
 * of a table uses it to outline its part. For a plane the index is the one
 * of the first layer of points.
 */
export function chartHitAt(draw, data, width, index) {
  if (draw === drawLineChart) {
    const { margin, w, h, xs } = lineLayout(data, width);
    if (!(index >= 0 && index < xs.length) || xs[index] < margin.left - 1 || xs[index] > margin.left + w + 1) return null;
    return { kind: 'point', index, rect: { x: xs[index] - 3, y: margin.top, width: 6, height: h } };
  }
  if (draw === drawPlane) {
    const layer = data.points && data.points[0];
    if (!layer || !(index >= 0 && index < layer.xs.length)) return null;
    const { px, py } = planeLayout(data, width);
    return { kind: 'point', set: 0, index, rect: { x: px(layer.xs[index]) - 6, y: py(layer.ys[index]) - 6, width: 12, height: 12 } };
  }
  if (draw === drawBars) {
    if (!(index >= 0 && index < data.values.length)) return null;
    const L = barsLayout(data, width);
    const left = L.px(index);
    return { kind: 'bar', index, rect: { x: left, y: L.margin.top, width: Math.max(2, L.px(index + 1) - left), height: L.h } };
  }
  if (draw === drawHeatmap) {
    const L = heatLayout(data, width);
    if (!(index >= 0 && index < L.n * L.n)) return null;
    const i = Math.floor(index / L.n);
    const j = index % L.n;
    return { kind: 'cell', index, row: i, col: j, rect: { x: L.left + j * L.cell, y: L.top + i * L.cell, width: L.cell, height: L.cell } };
  }
  return null;
}

/**
 * Explains a chart under the pointer: the bar or the point below the
 * mouse, or below the finger after a tap, gets an outline and a label with
 * the text describe(hit), inserted as plain text. Both stay inside the
 * canvas's parent, which must be positioned. `link` ties the chart to a
 * table, as { table() (the element, or null), row(hit) (the index of the
 * row in the body, -1 for none), point(row) (the index of its point) }:
 * the row of the point under the pointer gets the outline too, and a row
 * under the pointer, or tapped, outlines its point. Returns the function
 * that removes them.
 */
export const attachChartTooltip = (canvas, { draw, data, describe: explain, link = null }) =>
  attachPointerLabel(
    canvas,
    (x, y, width) => {
      const hit = chartHitTest(draw, data, width, x, y);
      const text = hit && explain(hit);
      return text ? { rect: hit.rect, text, row: link ? link.row(hit) : -1 } : null;
    },
    link && {
      table: link.table,
      locate: (row, width) => {
        const hit = chartHitAt(draw, data, width, link.point(row));
        return hit && hit.rect;
      },
    },
  );

/**
 * The same label for any canvas: locate(x, y, width) says what is under
 * the point, as { rect, text, row? }, or null. With `link`, { table(),
 * locate(row, width) }, the row `row` of the table's body is marked (class
 * is-marked) while its point is under the pointer, and the other way round:
 * locate(row, width) gives the rectangle of a row on the canvas, or null.
 */
export function attachPointerLabel(canvas, locate, link = null) {
  const box = canvas.parentElement;
  // where the element lies inside its box: the offsets of an HTML element (a canvas), the
  // difference of the rectangles for the others (an SVG drawing), which have no offsets
  const offset = () => {
    if (typeof canvas.offsetLeft === 'number') return { left: canvas.offsetLeft, top: canvas.offsetTop };
    const a = canvas.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return { left: a.left - b.left - box.clientLeft, top: a.top - b.top - box.clientTop };
  };
  const mark = document.createElement('div');
  const tip = document.createElement('div');
  mark.className = 'chart-mark';
  tip.className = 'chart-tip';
  // the canvas already has its description; the label only repeats numbers on screen
  mark.setAttribute('aria-hidden', 'true');
  tip.setAttribute('aria-hidden', 'true');
  mark.hidden = true;
  tip.hidden = true;
  box.append(mark, tip);
  canvas.classList.add('has-tip');
  let frame = 0;
  let shown = null;
  // where the pointer is while the label is on screen: refresh() asks again what is under it
  let pointer = null;
  // the marked row of the linked table, and whether the outline on the canvas comes from a row
  let marked = null;
  let fromRow = false;
  // a row marked from the chart and hidden in the scrolling box of its table comes into view,
  // just inside the edge; only the box scrolls, never the page, so the chart stays under the pointer
  const revealRow = (row) => {
    const table = row.closest('table');
    const area = table && table.parentElement;
    if (!area || !/auto|scroll/.test(getComputedStyle(area).overflowY)) return;
    const a = area.getBoundingClientRect();
    // the part of the box on screen, below the header that stays on top
    const top = Math.max(a.top + area.clientTop + (table.tHead ? table.tHead.offsetHeight : 0), 0);
    const bottom = Math.min(a.top + area.clientTop + area.clientHeight, window.innerHeight);
    if (bottom <= top) return;
    const r = row.getBoundingClientRect();
    let by = 0;
    if (r.top < top || r.height > bottom - top) by = r.top - top;
    else if (r.bottom > bottom) by = r.bottom - bottom;
    if (Math.abs(by) < 1) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    area.scrollTo({ top: area.scrollTop + by, behavior: reduced ? 'auto' : 'smooth' });
  };
  const markRow = (index, reveal = false) => {
    const table = link && link.table();
    const row = (table && index >= 0 && table.tBodies[0] && table.tBodies[0].rows[index]) || null;
    if (row === marked) return;
    if (marked) marked.classList.remove('is-marked');
    if (row) row.classList.add('is-marked');
    marked = row;
    if (row && reveal) revealRow(row);
  };
  const hide = () => {
    mark.hidden = true;
    tip.hidden = true;
    shown = null;
    pointer = null;
    fromRow = false;
    markRow(-1);
  };
  const place = (rect) => {
    const at = offset();
    Object.assign(mark.style, {
      left: `${at.left + rect.x}px`,
      top: `${at.top + rect.y}px`,
      width: `${Math.max(2, rect.width)}px`,
      height: `${rect.height}px`,
    });
    mark.classList.toggle('is-thin', rect.width < 6);
    mark.hidden = false;
  };
  const show = (clientX, clientY) => {
    pointer = { clientX, clientY };
    fromRow = false;
    const r = canvas.getBoundingClientRect();
    const x = clientX - r.left;
    const y = clientY - r.top;
    const hit = locate(x, y, r.width);
    if (!hit) {
      mark.hidden = true;
      tip.hidden = true;
      shown = null;
      markRow(-1);
      return;
    }
    const { text } = hit;
    const { left, top } = offset();
    place(hit.rect);
    markRow(hit.row ?? -1, true);
    if (text !== shown) {
      tip.textContent = text;
      shown = text;
    }
    tip.hidden = false;
    // above and to the right of the pointer, flipped near the edges of the figure
    let tx = left + x + 14;
    if (tx + tip.offsetWidth > box.clientWidth) tx = Math.max(0, left + x - tip.offsetWidth - 14);
    let ty = top + y - tip.offsetHeight - 12;
    if (ty < 0) ty = top + y + 18;
    tip.style.left = `${tx}px`;
    tip.style.top = `${ty}px`;
  };
  // the other way round: a row of the linked table under the mouse, or tapped, outlines its point
  const rowAt = (target) => {
    const table = link && link.table();
    const row = table && target instanceof Element ? target.closest('tr') : null;
    return row && row.parentElement.tagName === 'TBODY' && row.parentElement.parentElement === table ? row : null;
  };
  const showRow = (row) => {
    const rect = link.locate(row.sectionRowIndex, canvas.getBoundingClientRect().width);
    tip.hidden = true;
    shown = null;
    pointer = null;
    fromRow = true;
    if (rect) place(rect);
    else mark.hidden = true;
    markRow(rect ? row.sectionRowIndex : -1);
  };
  // while a drag zooms or moves the chart (chartkit), the label waits
  let suspended = false;
  const onMove = (e) => {
    if (e.pointerType === 'touch' || suspended) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => show(clientX, clientY));
  };
  // a finger leaves the canvas as soon as it is lifted: the label stays until a tap elsewhere
  const onLeave = (e) => {
    if (e.pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    hide();
  };
  const onDown = (e) => {
    if (e.pointerType === 'touch') show(e.clientX, e.clientY);
  };
  const onDocumentDown = (e) => {
    const row = rowAt(e.target);
    if (row) showRow(row);
    else if (e.target !== canvas) hide();
  };
  const onDocumentOver = (e) => {
    if (e.pointerType === 'touch') return;
    const row = rowAt(e.target);
    if (row) showRow(row);
    else if (fromRow) hide();
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  document.addEventListener('pointerdown', onDocumentDown);
  if (link) document.addEventListener('pointerover', onDocumentOver);
  const detach = () => {
    cancelAnimationFrame(frame);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointerdown', onDocumentDown);
    document.removeEventListener('pointerover', onDocumentOver);
    markRow(-1);
    canvas.classList.remove('has-tip');
    mark.remove();
    tip.remove();
  };
  // a chart that changes under a still pointer calls it after every frame
  detach.refresh = () => {
    if (pointer && !suspended) show(pointer.clientX, pointer.clientY);
  };
  // a drag on the chart hides the label until it ends
  detach.suspend = (on) => {
    suspended = on;
    if (on) {
      cancelAnimationFrame(frame);
      hide();
    }
  };
  return detach;
}


// ---------------------------------------------------------------------------
// 9. I punti da trascinare (browser, <canvas>)
// ---------------------------------------------------------------------------

/** The most points the editor holds, and how close (in pixels) a pointer must be to take one. */
export const EDITOR_MAX = 60;
const EDITOR_REACH = 12;

/**
 * The reader's points on a plane: a press on an empty place adds a point
 * there, a press on a point takes it and drags it, a double click removes
 * it (at least three stay). From the keyboard, with the canvas in focus:
 * the arrows move the chosen point, Page Up and Page Down choose another,
 * + or Insert adds one in the middle, Delete removes the chosen one, and a
 * hidden live region next to the canvas reads the chosen point aloud (the
 * canvas is an application: it has no value of its own). Every change
 * redraws the two regression lines and calls onChange({ xs, ys }).
 * The axes stay still while the points move; fit() recomputes them.
 * Returns the controls, which are also a source of the chart kit
 * (chartkit/kitSource.js): kind, data, draw, frame, height, locate.
 */
export function attachPointsEditor(canvas, options = {}) {
  let xs = Array.from(options.xs || START_POINTS.xs);
  let ys = Array.from(options.ys || START_POINTS.ys);
  let palette = { ...DEFAULT_PALETTE, ...(options.palette || {}) };
  let decimal = options.decimal || '.';
  let hidden = options.hidden || [];
  let labels = options.labels || { point: (i, x, y) => `${i + 1}: (${x}, ${y})`, xName: 'X', yName: 'Y' };
  const onChange = options.onChange || (() => {});
  let axes = null;
  let selected = 0;
  let dragging = -1;
  let focused = false;
  let shown = null;
  let width = 0;

  const fit = () => {
    axes = planeAxes(xs, ys, { pad: 0.18 });
  };
  fit();
  // what a screen reader says after a key: a paragraph out of sight, next to the canvas (styles through the
  // CSSOM, which a strict style-src allows), put in place the first time it speaks
  const live = typeof document !== 'undefined' ? document.createElement('p') : null;
  if (live) {
    live.setAttribute('aria-live', 'polite');
    Object.assign(live.style, { position: 'absolute', width: '1px', height: '1px', margin: '-1px', padding: '0', border: '0', overflow: 'hidden', clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap' });
  }
  const announce = () => {
    if (!live || selected >= xs.length) return;
    if (!live.isConnected && canvas.parentElement) canvas.parentElement.append(live);
    live.textContent = labels.point(selected, xs[selected], ys[selected]);
  };
  // the step of the values: two decimals of the range, so the points keep round coordinates
  const step = (lo, hi) => 10 ** (Math.floor(Math.log10(hi - lo)) - 2);
  const round = (v, s) => Number((Math.round(v / s) * s).toPrecision(12));

  // `off`: parts left out besides those the legend hides, when the kit draws one part apart from the others
  const planeData = (view, off = []) => {
    const base = { ...axes, xName: labels.xName, yName: labels.yName, hidden: off.length ? [...hidden, ...off] : hidden, decimal, points: [{ xs, ys, part: 'points', size: 5.5, alpha: 0.85 }] };
    const ok = xs.length >= 3 && Math.min(...xs) !== Math.max(...xs) && Math.min(...ys) !== Math.max(...ys);
    if (ok) {
      const m = bivariate(xs, ys);
      base.lines = [
        { a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' },
        { a: m.axy, b: m.bxy, along: 'y', color: 2, dashed: true, part: 'xy' },
      ];
      base.markers = [{ x: m.meanX, y: m.meanY, color: 'text', radius: 4, part: 'centre' }];
    }
    return withView(drawPlane, base, view);
  };
  const geometry = (view = shown, known = width) => {
    const data = planeData(view);
    const L = planeLayout(data, known || canvas.clientWidth || 480);
    return {
      data,
      L,
      valueX: (X) => data.x0 + ((X - L.margin.left) / L.w) * (data.x1 - data.x0),
      valueY: (Y) => data.y0 + (1 - (Y - L.margin.top) / L.h) * (data.y1 - data.y0),
    };
  };
  const paint = (target, view, known, pal = palette, off = [], bare = false) => {
    shown = view;
    if (known) width = known;
    const G = geometry(view, known);
    drawPlane(target, { ...(off.length ? planeData(view, off) : G.data), ...(bare ? { xName: null, yName: null } : {}), width: known || 0 }, pal);
    if (focused && selected < xs.length && !off.includes('points')) {
      const ctx = target.getContext('2d');
      ctx.save();
      ctx.beginPath();
      ctx.arc(G.L.px(xs[selected]), G.L.py(ys[selected]), 9, 0, 2 * Math.PI);
      ctx.strokeStyle = palette.highlight;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  };
  const requestDraw = options.requestDraw || (() => paint(canvas, null, canvas.clientWidth || 640));
  const render = () => requestDraw();
  const changed = () => {
    render();
    onChange({ xs: Float64Array.from(xs), ys: Float64Array.from(ys) });
  };
  const nearest = (x, y) => {
    const { L } = geometry();
    let best = -1;
    let distance = EDITOR_REACH ** 2;
    for (let i = 0; i < xs.length; i++) {
      const d = (L.px(xs[i]) - x) ** 2 + (L.py(ys[i]) - y) ** 2;
      if (d <= distance) {
        distance = d;
        best = i;
      }
    }
    return best;
  };
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const inside = (x, y) => {
    const { L } = geometry();
    return x >= L.margin.left && x <= L.margin.left + L.w && y >= L.margin.top && y <= L.margin.top + L.h;
  };
  const moveTo = (i, x, y) => {
    const G = geometry();
    const vx = round(Math.min(G.data.x1, Math.max(G.data.x0, G.valueX(x))), step(G.data.x0, G.data.x1));
    const vy = round(Math.min(G.data.y1, Math.max(G.data.y0, G.valueY(y))), step(G.data.y0, G.data.y1));
    if (xs[i] === vx && ys[i] === vy) return false;
    xs = xs.slice();
    ys = ys.slice();
    xs[i] = vx;
    ys[i] = vy;
    return true;
  };
  // the fingers on the canvas: with two (the pinch of the kit) no point is dragged
  const fingers = new Set();
  const onDown = (e) => {
    if (e.pointerType === 'touch') fingers.add(e.pointerId);
    if (fingers.size > 1) {
      if (dragging >= 0) {
        dragging = -1;
        render();
      }
      return;
    }
    const [x, y] = point(e);
    let i = nearest(x, y);
    if (i < 0) {
      if (!inside(x, y) || xs.length >= EDITOR_MAX) return;
      xs = [...xs, 0];
      ys = [...ys, 0];
      i = xs.length - 1;
      moveTo(i, x, y);
      selected = i;
      dragging = i;
      changed();
    } else {
      selected = i;
      dragging = i;
      render();
    }
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    // the mouse: no text selected while dragging (a finger is kept by touch-action)
    if (e.pointerType !== 'touch') e.preventDefault();
  };
  const onMove = (e) => {
    const [x, y] = point(e);
    if (dragging < 0) {
      canvas.style.cursor = nearest(x, y) >= 0 ? 'grab' : inside(x, y) ? 'copy' : 'default';
      return;
    }
    canvas.style.cursor = 'grabbing';
    if (moveTo(dragging, x, y)) changed();
  };
  const onUp = (e) => {
    if (e && e.pointerType === 'touch') fingers.delete(e.pointerId);
    if (dragging < 0) return;
    dragging = -1;
    render();
  };
  const remove = (i) => {
    if (xs.length <= LIMITS.points[0] || i < 0 || i >= xs.length) return;
    xs = xs.filter((_, k) => k !== i);
    ys = ys.filter((_, k) => k !== i);
    selected = Math.min(selected, xs.length - 1);
    changed();
  };
  const onDouble = (e) => {
    const [x, y] = point(e);
    remove(nearest(x, y));
  };
  const onKey = (e) => {
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    const sx = step(axes.x0, axes.x1) * 10;
    const sy = step(axes.y0, axes.y1) * 10;
    const move = { ArrowLeft: [-sx, 0], ArrowRight: [sx, 0], ArrowUp: [0, sy], ArrowDown: [0, -sy] }[e.key];
    if (move) {
      xs = xs.slice();
      ys = ys.slice();
      xs[selected] = round(Math.min(axes.x1, Math.max(axes.x0, xs[selected] + move[0])), step(axes.x0, axes.x1));
      ys[selected] = round(Math.min(axes.y1, Math.max(axes.y0, ys[selected] + move[1])), step(axes.y0, axes.y1));
      changed();
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      selected = (selected + (e.key === 'PageDown' ? 1 : xs.length - 1)) % xs.length;
      render();
    } else if ((e.key === '+' || e.key === 'Insert') && xs.length < EDITOR_MAX) {
      xs = [...xs, round((axes.x0 + axes.x1) / 2, step(axes.x0, axes.x1))];
      ys = [...ys, round((axes.y0 + axes.y1) / 2, step(axes.y0, axes.y1))];
      selected = xs.length - 1;
      changed();
    } else if (e.key === 'Delete' || e.key === 'Backspace') remove(selected);
    else return;
    e.preventDefault();
    announce();
  };
  const onFocus = () => {
    focused = true;
    render();
    announce();
  };
  const onBlur = () => {
    focused = false;
    render();
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('dblclick', onDouble);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('focus', onFocus);
  canvas.addEventListener('blur', onBlur);

  const controls = {
    points: () => ({ xs: Float64Array.from(xs), ys: Float64Array.from(ys) }),
    /** New points (typed or pasted by the reader): the axes follow them. */
    setPoints(nextX, nextY) {
      xs = Array.from(nextX);
      ys = Array.from(nextY);
      selected = Math.min(selected, xs.length - 1);
      fit();
      render();
    },
    fit() {
      fit();
      render();
    },
    setPalette(next) {
      palette = { ...DEFAULT_PALETTE, ...next };
      render();
    },
    setDecimal(d) {
      decimal = d;
      render();
    },
    setLabels(next) {
      labels = next;
      render();
    },
    setHidden(parts) {
      hidden = parts;
      render();
    },
    redraw: () => render(),
    // a source of the kit (chartkit/kitSource.js)
    kind: 'plane',
    data: () => planeData(null),
    draw: (target, view, known, pal, off, bare) => paint(target, view, known, pal && { ...DEFAULT_PALETTE, ...pal }, off, bare),
    frame: (view, known) => chartFrame(drawPlane, planeData(view), known),
    height: (known) => planeLayout(axes, known).height,
    locate(x, y, view, known) {
      const data = planeData(view);
      const hit = planeNearest(data, known, x, y, EDITOR_REACH);
      if (!hit || hit.set !== 0) return null;
      return { rect: { x: hit.X - 7, y: hit.Y - 7, width: 14, height: 14 }, text: labels.point(hit.index, xs[hit.index], ys[hit.index]) };
    },
    destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('dblclick', onDouble);
      canvas.removeEventListener('keydown', onKey);
      canvas.removeEventListener('focus', onFocus);
      canvas.removeEventListener('blur', onBlur);
      if (live) live.remove();
    },
  };
  render();
  return controls;
}

// ---------------------------------------------------------------------------
// 10. Verifiche e riga di comando
// ---------------------------------------------------------------------------

/*
 * Independent checks. The data against a Python reading of the original
 * files (KDDTest+.txt with its SHA-256, the CSV of Anscombe and Galton);
 * r, the slopes and the digits of r against exact fractions in Python
 * (fractions and decimal at 60 digits); the tests, the intervals and the
 * rank correlations against SciPy 1.17.1 (linregress, spearmanr,
 * kendalltau with method='asymptotic'); the laws against SciPy and mpmath
 * (the density of r with mpmath's hyp2f1, 50 digits); the plain sums and
 * Welford against the same operations in Python; the S-box against its
 * construction by powers in GF(2^8) and the table of FIPS-197; the
 * generator, the samples and the traces against an independent Python
 * port, where the attack computes the correlations directly over the
 * traces, without the sums per plaintext value used here.
 */
const anscombeModel = (k) => {
  const { xs, ys } = anscombeSet(k);
  return bivariate(xs, ys);
};
const galtonModel = () => {
  const { xs, ys } = galtonData();
  return bivariate(xs, ys);
};
const nslModel = (x, y, options = {}) => {
  const { xs, ys } = nslPair(x, y, options);
  return bivariate(xs, ys);
};
const exactOf = ({ xs, ys }) => exactCheck(xs, ys);
const yes = (v) => (v ? 'yes' : 'no');
const traces1000 = () => cpaTraces(1000, 4);

export const CHECK_VECTORS = Object.freeze([
  { group: 'data', name: 'NSL-KDD, KDDTest+: the records (22,544 lines of 43 fields)', expected: 22544, compute: () => nslColumn('duration').length },
  { group: 'data', name: 'Sum of src_bytes over the file (Python, from the original file)', expected: 234355030, compute: () => sum(nslColumn('src_bytes')) },
  { group: 'data', name: 'Sum of dst_bytes (Python)', expected: 46350888, compute: () => sum(nslColumn('dst_bytes')) },
  { group: 'data', name: 'Sum of duration (Python)', expected: 4933959, compute: () => sum(nslColumn('duration')) },
  { group: 'data', name: 'Sum of count (Python)', expected: 1781615, compute: () => sum(nslColumn('count')) },
  { group: 'data', name: 'Sum of serror_rate, 232031/100 (Python fractions)', expected: 2320.31, compute: () => sum(nslColumn('serror_rate')) },
  { group: 'data', name: 'Sum of dst_host_srv_count (Python)', expected: 3173080, compute: () => sum(nslColumn('dst_host_srv_count')) },
  { group: 'data', name: 'Records per class: normal, DoS, Probe, R2L, U2R (as in Homework #6)', expected: '9711 7458 2421 2887 67', compute: () => classCounts().join(' ') },
  { group: 'data', name: 'Galton: the children (HistData)', expected: 928, compute: () => galtonData().xs.length },
  { group: 'data', name: 'Galton: the mean of the mid-parents (Python fractions)', expected: 68.30818965517241, compute: () => galtonModel().meanX },
  { group: 'data', name: 'Galton: the mean of the children (Python fractions)', expected: 68.08846982758621, compute: () => galtonModel().meanY },
  { group: 'correlation', name: 'Anscombe I: r (Python fractions)', expected: 0.8164205163448398, compute: () => anscombeModel(0).r },
  { group: 'correlation', name: 'Anscombe II: r (Python fractions)', expected: 0.8162365060002428, compute: () => anscombeModel(1).r },
  { group: 'correlation', name: 'Anscombe III: r (Python fractions)', expected: 0.8162867394895982, compute: () => anscombeModel(2).r },
  { group: 'correlation', name: 'Anscombe IV: r (Python fractions)', expected: 0.8165214368885029, compute: () => anscombeModel(3).r },
  { group: 'correlation', name: 'Galton: r (Python fractions)', expected: 0.45876236829282185, compute: () => galtonModel().r },
  { group: 'correlation', name: 'NSL-KDD, src_bytes and dst_bytes: r (Python fractions; SciPy pearsonr gives 0.05363359846361137)', expected: 0.053633598463605256, compute: () => nslModel('src_bytes', 'dst_bytes').r },
  { group: 'correlation', name: 'The same r, two passes with compensated sums: at most 2 units in the last place from the exact value', expected: 'yes', compute: () => yes(ulpDistance(nslModel('src_bytes', 'dst_bytes').r, 0.053633598463605256) <= 2) },
  { group: 'correlation', name: 'NSL-KDD, src_bytes and dst_bytes: Spearman (SciPy spearmanr)', expected: 0.605008052750479, compute: () => spearman(nslColumn('src_bytes'), nslColumn('dst_bytes')).rho },
  { group: 'correlation', name: 'NSL-KDD, src_bytes and dst_bytes: Kendall tau-b (SciPy kendalltau)', expected: 0.5034548981653457, compute: () => kendall(nslColumn('src_bytes'), nslColumn('dst_bytes')).tau },
  { group: 'correlation', name: 'NSL-KDD, log10(1 + src_bytes) and log10(1 + dst_bytes): r (SciPy pearsonr)', expected: 0.5463981546234739, compute: () => nslModel('src_bytes', 'dst_bytes', { transform: 'log' }).r },
  { group: 'correlation', name: 'NSL-KDD, same_srv_rate and diff_srv_rate: r (SciPy)', expected: -0.48849490548850294, compute: () => nslModel('same_srv_rate', 'diff_srv_rate').r },
  { group: 'correlation', name: 'NSL-KDD, same_srv_rate and diff_srv_rate: Spearman (SciPy)', expected: -0.9627191339442219, compute: () => spearman(nslColumn('same_srv_rate'), nslColumn('diff_srv_rate')).rho },
  { group: 'correlation', name: 'NSL-KDD, serror_rate and srv_serror_rate: r (SciPy)', expected: 0.9663749036282203, compute: () => nslModel('serror_rate', 'srv_serror_rate').r },
  { group: 'correlation', name: 'Anscombe I: Kendall tau-b and its p-value (SciPy, asymptotic)', expected: '0.636364 0.006435', compute: () => { const a = anscombeSet(0); const k = kendall(a.xs, a.ys); return `${k.tau.toFixed(6)} ${k.p.toFixed(6)}`; } },
  { group: 'correlation', name: 'Anscombe IV: Kendall p-value with the ties of x (SciPy, asymptotic)', expected: 0.11384629800665805, compute: () => { const a = anscombeSet(3); return kendall(a.xs, a.ys).p; } },
  { group: 'correlation', name: 'Galton: Spearman (SciPy)', expected: 0.4251344659429212, compute: () => { const g = galtonData(); return spearman(g.xs, g.ys).rho; } },
  { group: 'correlation', name: 'Galton: Kendall p-value (SciPy, asymptotic)', expected: 1.3895739377781005e-40, compute: () => { const g = galtonData(); return kendall(g.xs, g.ys).p; } },
  { group: 'regression', name: 'Anscombe I: slope of Y on X (SciPy linregress)', expected: 0.5000909090909091, compute: () => anscombeModel(0).byx },
  { group: 'regression', name: 'Anscombe I: intercept of Y on X (SciPy linregress)', expected: 3.0000909090909103, compute: () => anscombeModel(0).ayx },
  { group: 'regression', name: 'Anscombe I: slope of X on Y (Python fractions)', expected: 1.3328425840022766, compute: () => anscombeModel(0).bxy },
  { group: 'regression', name: 'Anscombe I: standard errors of slope and intercept (SciPy linregress)', expected: '0.11790550 1.12474679', compute: () => { const m = anscombeModel(0); return `${m.seSlope.toFixed(8)} ${m.seIntercept.toFixed(8)}`; } },
  { group: 'regression', name: 'Anscombe I: p-value of the slope, the same as the test of r (SciPy linregress)', expected: 0.0021696288730787905, compute: () => anscombeModel(0).p },
  { group: 'regression', name: 'Anscombe I: F(2, 0.6) = 149727/10000 (Python fractions)', expected: 14.9727, compute: () => { const a = anscombeSet(0); return functionalValue(a.xs, a.ys, 2, 0.6); } },
  { group: 'regression', name: 'Anscombe I: the three squares of F(2, 0.6) add up to the same (Python fractions)', expected: 14.9727, compute: () => functionalParts(anscombeModel(0), 2, 0.6).total },
  { group: 'regression', name: 'Anscombe I: the minimum of F, Syy (1 - r^2) = 1376269/100000 (Python fractions)', expected: 13.76269, compute: () => anscombeModel(0).sse },
  { group: 'regression', name: 'Galton: slope of the child on the mid-parent (Python fractions)', expected: 0.6462905819936393, compute: () => galtonModel().byx },
  { group: 'regression', name: 'Galton: slope of the mid-parent on the child (Python fractions)', expected: 0.32564749731059833, compute: () => galtonModel().bxy },
  { group: 'regression', name: 'Galton: intercept (SciPy linregress)', expected: 23.94153018041264, compute: () => galtonModel().ayx },
  { group: 'regression', name: 'Galton: p-value of the slope (SciPy linregress)', expected: 1.7325092920116325e-49, compute: () => galtonModel().p },
  { group: 'regression', name: 'Galton: 95% interval of rho by Fisher z (mpmath)', expected: '0.40640666 0.50811530', compute: () => { const f = galtonModel().fisher; return `${f.lo.toFixed(8)} ${f.hi.toFixed(8)}`; } },
  { group: 'regression', name: 'Simulated sample, n = 100, rho = 0.6, seed 2026: slope (SciPy linregress on the Python port)', expected: 0.6299567608820122, compute: () => { const s = bivariateNormal(100, 0.6); return bivariate(s.xs, s.ys).byx; } },
  { group: 'identity', name: 'Galton: byx bxy and r^2 are the same fraction, digit by digit (Python fractions)', expected: 'yes', compute: () => yes(exactOf(galtonData()).equal) },
  { group: 'identity', name: 'Galton: r^2 in lowest terms has 13 digits over 14 (Python fractions)', expected: '13 14', compute: () => { const e = exactOf(galtonData()); return `${e.digits.num} ${e.digits.den}`; } },
  { group: 'identity', name: 'Galton: r with 30 exact decimals (Python decimal, 60 digits)', expected: '0.458762368292821844483314806878', compute: () => exactOf(galtonData()).text },
  { group: 'identity', name: 'Anscombe I: r with 30 exact decimals (Python decimal)', expected: '0.816420516344839840771538258249', compute: () => exactOf(anscombeSet(0)).text },
  { group: 'identity', name: 'NSL-KDD, src_bytes and dst_bytes: r with 30 exact decimals (Python decimal)', expected: '0.053633598463605259030041429657', compute: () => exactOf(nslPair('src_bytes', 'dst_bytes')).text },
  { group: 'identity', name: 'Anscombe I: sign(Sxy) sqrt(byx bxy) in floating point, at most 2 units in the last place from the exact r', expected: 'yes', compute: () => yes(ulpDistance(anscombeModel(0).gm, 0.8164205163448398) <= 2) },
  { group: 'laws', name: 'Two-sided p of t on 9 degrees of freedom for Anscombe I (SciPy t.sf)', expected: 0.002169628873078794, compute: () => correlationTest(anscombeModel(0).r, 11).p },
  { group: 'laws', name: 'Quantile 0.975 of t with 9 degrees of freedom (SciPy t.ppf)', expected: 2.262157162798205, compute: () => studentQuantile(0.975, 9) },
  { group: 'laws', name: 'Normal quantile 1 - 10^-4 (SciPy norm.ppf)', expected: 3.719016485455709, compute: () => normalQuantile(1 - 1e-4) },
  { group: 'laws', name: 'NSL-KDD, src_bytes and dst_bytes: log10 of the p-value of t (mpmath, 50 digits)', expected: -15.111310210882396, compute: () => nslModel('src_bytes', 'dst_bytes').log10p },
  { group: 'laws', name: 'Exact density of r at 0.5 for rho = 0.6 and n = 20 (mpmath hyp2f1)', expected: 1.7712903785151568, compute: () => rDensity(0.5, 0.6, 20) },
  { group: 'laws', name: 'Exact density of r at 0.7 for rho = 0.9 and n = 5 (mpmath)', expected: 0.5454544723159168, compute: () => rDensity(0.7, 0.9, 5) },
  { group: 'laws', name: 'Exact density of r at 0.3 for rho = 0 and n = 10: the beta form (1 - r^2)^3 / B(1/2, 4)', expected: 0.82421828125, compute: () => rDensity(0.3, 0, 10) },
  { group: 'laws', name: 'n = 20, rho = 0.6, 2,000 samples: Fisher intervals that contain rho, and t tests that reject rho = 0 (Python port)', expected: '1880 1680', compute: () => { const s = samplingRuns(20, 0.6, 2000); return `${s.covered} ${s.rejected}`; } },
  { group: 'laws', name: 'n = 10, rho = 0, 2,000 samples: t tests that reject (Python port; about 5% expected)', expected: 96, compute: () => samplingRuns(10, 0, 2000).rejected },
  { group: 'numerics', name: 'Plain sums on Anscombe I with x + 10^8: r (Python, the same operations)', expected: 0.8090981726230905, compute: () => cancellationRow(2).naive },
  { group: 'numerics', name: 'Plain sums with x + Unix time in milliseconds: Sxx comes out negative (Python)', expected: -4294967296, compute: () => cancellationRow(4).naiveSxx },
  { group: 'numerics', name: 'Welford with x + Unix time in milliseconds: r (Python, the same operations)', expected: 0.8164197105073921, compute: () => cancellationRow(4).welford },
  { group: 'numerics', name: 'Two passes with x + Unix time in milliseconds: at most 2 units in the last place from the exact r', expected: 'yes', compute: () => yes(ulpDistance(cancellationRow(4).twoPass, 0.8164205163448398) <= 2) },
  { group: 'cpa', name: 'AES S-box: the 256 values (powers a^254 in GF(2^8) in Python; first row of FIPS-197: 63 7c 77 7b ...)', expected: '637c777bf26b6fc53001672bfed7ab76ca82c97dfa5947f0add4a2af9ca472c0b7fd9326363ff7cc34a5e5f171d8311504c723c31896059a071280e2eb27b27509832c1a1b6e5aa0523bd6b329e32f8453d100ed20fcb15b6acbbe394a4c58cfd0efaafb434d338545f9027f503c9fa851a3408f929d38f5bcb6da2110fff3d2cd0c13ec5f974417c4a77e3d645d197360814fdc222a908846eeb814de5e0bdbe0323a0a4906245cc2d3ac629195e479e7c8376d8dd54ea96c56f4ea657aae08ba78252e1ca6b4c6e8dd741f4bbd8b8a703eb5664803f60e613557b986c11d9ee1f8981169d98e949b1e87e9ce5528df8ca1890dbfe6426841992d0fb054bb16', compute: () => Array.from(AES_SBOX, (v) => v.toString(16).padStart(2, '0')).join('') },
  { group: 'cpa', name: 'S(0x53) = 0xed, the example of FIPS-197, section 5.1.1', expected: 'ed', compute: () => AES_SBOX[0x53].toString(16) },
  { group: 'cpa', name: 'The strongest wrong guess of the S-box model: d = 62 with kappa = 3/16 (Python fractions)', expected: '62 0.1875', compute: () => { const t = cpaTheory(4); return `${t.ghost ^ FIPS197_KEY[0]} ${t.kappa[t.ghost ^ FIPS197_KEY[0]]}`; } },
  { group: 'cpa', name: 'The model before the S-box: kappa = 3/4 one bit away, -1 for the complement (Python fractions)', expected: '0.75 -1', compute: () => { const t = cpaTheory(4, 'xor'); return `${t.kappa[1]} ${t.kappa[0xff]}`; } },
  { group: 'cpa', name: '1,000 traces, sigma = 4, byte 0: r of the right key (Python, correlation over the traces)', expected: 0.35182353299937447, compute: () => cpaByte(traces1000(), 0, 1000, 'sbox').r[0x2b] },
  { group: 'cpa', name: 'The same: slope of the regression of the samples on the model of the right key, the gain (Python linregress)', expected: 1.0048945591940404, compute: () => cpaByte(traces1000(), 0, 1000, 'sbox').slope[0x2b] },
  { group: 'cpa', name: 'The model before the S-box: r of the complement of the key (Python)', expected: -0.3469056900447968, compute: () => cpaByte(traces1000(), 0, 1000, 'xor').r[0x2b ^ 0xff] },
  { group: 'cpa', name: '300 traces, sigma = 4: bytes of the key found (Python)', expected: 16, compute: () => cpaKey(cpaTraces(300, 4), 300).found },
  { group: 'cpa', name: 'Traces needed for sigma = 4 against the strongest wrong guess (mpmath)', expected: 345.9840566453611, compute: () => cpaTheory(4).traces },
  { group: 'cpa', name: 'Traces needed for sigma = 4 against a wrong guess with correlation 0 (mpmath)', expected: 233.30070734776834, compute: () => cpaTheory(4).tracesAgainstZero },
  { group: 'generator', name: 'xoshiro128** from (1, 2, 3, 4)', expected: '11520 0 5927040 70819200 2031721883 1637235492', compute: () => { const g = xoshiro128ss(1, 2, 3, 4); return Array.from({ length: 6 }, g).join(' '); } },
  { group: 'generator', name: 'SplitMix64 from 0', expected: '16294208416658607535 7960286522194355700 487617019471545679', compute: () => { const g = splitMix64(0); return Array.from({ length: 3 }, g).join(' '); } },
  { group: 'generator', name: 'Main stream, seed 2026 (Python port)', expected: '1441997221 504457382 1212262897 368519188', compute: () => { const g = generator(2026, 'main', 0); return Array.from({ length: 4 }, g).join(' '); } },
  { group: 'generator', name: 'Box-Muller: the first two normal values, seed 2026, to 13 decimals (Python port: -0.2973509092608619 1.447208380667575)', expected: '-0.2973509092609 1.4472083806676', compute: () => { const z = normalSampler(generator(2026, 'main', 0)); return `${z().toFixed(13)} ${z().toFixed(13)}`; } },
  { group: 'generator', name: 'The first point of the simulated sample, n = 100, rho = 0.6, to 13 decimals (Python port: 0.9709278047984515 0.44699992684251466)', expected: '0.9709278047985 0.4469999268425', compute: () => { const s = bivariateNormal(100, 0.6); return `${s.xs[0].toFixed(13)} ${s.ys[0].toFixed(13)}`; } },
  { group: 'generator', name: 'Regression towards the mean, 1,000 hosts, rho = 0.5: the top 5% on day 1 and on day 2 (Python port)', expected: '2.10270411 1.05117709', compute: () => { const t = regressionToMean(); return `${t.meanX.toFixed(8)} ${t.meanY.toFixed(8)}`; } },
]);

/** The groups of the checks, in the order the page shows them. */
export const CHECK_GROUPS = Object.freeze(['data', 'correlation', 'regression', 'identity', 'laws', 'numerics', 'cpa', 'generator']);

/** Every check, with what was expected and what came out: equal strings, or numbers within a relative error of 10^-9. */
export function verifyAll() {
  return CHECK_VECTORS.map((v) => {
    const actual = v.compute();
    const ok = typeof v.expected === 'string' ? actual === v.expected : Math.abs(actual - v.expected) <= 1e-9 * Math.max(1e-300, Math.abs(v.expected));
    return { group: v.group, name: v.name, expected: String(v.expected), actual: String(actual), ok };
  });
}

const pLabel = (p, log10p) => (p >= 1e-300 ? (p < 0.001 ? p.toExponential(2) : p.toFixed(4)) : `10^${log10p.toFixed(1)}`);
const num = (v, digits = 6) => (v === null || v === undefined || Number.isNaN(v) ? 'n/a' : Number(v.toPrecision(digits)).toString());

/**
 * Command line: node homework8.js [--data anscombe1 | anscombe2 | anscombe3 |
 * anscombe4 | galton | simulated | nslkdd] [--file points.csv [--header]]
 * [--rho 0.6] [--n 100] [--seed 2026] [--x src_bytes] [--y dst_bytes]
 * [--class all] [--log] [--sigma 4] [--traces 1000]. --file reads any two
 * columns (comma, semicolon, tab or spaces; decimal point or comma); the
 * program that adds the command line passes readFile. Options are checked
 * strictly: anything unknown or malformed prints the usage.
 */
export function runCli(argv, print = console.log, readFile = null) {
  const usage = () => {
    print('usage: node homework8.js [--data anscombe1|anscombe2|anscombe3|anscombe4|galton|simulated|nslkdd] [--file points.csv [--header]]');
    print(`       [--rho ${SIM_DEFAULT.rho}] [--n ${SIM_DEFAULT.n}] [--seed ${DEFAULT_SEED}] [--x ${DEFAULT_NSL.x}] [--y ${DEFAULT_NSL.y}] [--class all|${CLASSES.join('|')}] [--log]`);
    print(`       [--sigma ${CPA_DEFAULT.sigma}] [--traces ${CPA_DEFAULT.N}]`);
    print(`       variables: ${NSL_VARIABLES.join(', ')}; n from 3 to 100000; rho from -1 to 1; sigma from 0 to 64; traces from 10 to 100000.`);
    return 1;
  };
  const o = { data: 'anscombe1', file: null, header: false, rho: SIM_DEFAULT.rho, n: SIM_DEFAULT.n, seed: DEFAULT_SEED, x: DEFAULT_NSL.x, y: DEFAULT_NSL.y, cls: 'all', log: false, sigma: CPA_DEFAULT.sigma, traces: CPA_DEFAULT.N };
  const DATA = ['anscombe1', 'anscombe2', 'anscombe3', 'anscombe4', 'galton', 'simulated', 'nslkdd'];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = argv[i + 1];
    const number = (range) => (value === undefined ? { ok: false } : parseNumber(value, range));
    if (arg === '--log') o.log = true;
    else if (arg === '--header') o.header = true;
    else if (arg === '--data' && DATA.includes(value)) o.data = argv[++i];
    else if (arg === '--file' && value !== undefined && readFile) {
      o.file = value;
      o.data = 'file';
      i++;
    } else if ((arg === '--x' || arg === '--y') && NSL_VARIABLES.includes(value)) o[arg.slice(2)] = argv[++i];
    else if (arg === '--class' && (value === 'all' || CLASSES.includes(value))) o.cls = argv[++i];
    else if (arg === '--rho' && number([-1, 1]).ok) {
      o.rho = number([-1, 1]).value;
      i++;
    } else if (arg === '--sigma' && number([0, 64]).ok) {
      o.sigma = number([0, 64]).value;
      i++;
    }
    else if (arg === '--seed' && value !== undefined && parseInteger(value, LIMITS.seed).ok) o.seed = parseInteger(argv[++i], LIMITS.seed).value;
    else if (arg === '--n' && value !== undefined && parseInteger(value, [3, 100000]).ok) o.n = parseInteger(argv[++i], [3, 100000]).value;
    else if (arg === '--traces' && value !== undefined && parseInteger(value, [10, 100000]).ok) o.traces = parseInteger(argv[++i], [10, 100000]).value;
    else return usage();
  }
  let xs;
  let ys;
  let label;
  let names = { x: 'X', y: 'Y' };
  if (o.data === 'file') {
    let text;
    try {
      text = readFile(o.file);
    } catch (error) {
      print(`cannot read ${o.file}: ${error.message}`);
      return 1;
    }
    const parsed = parsePoints(text, { header: o.header });
    if (!parsed.ok) {
      print(`${o.file}: ${parsed.error === 'line' ? `line ${parsed.line} ("${parsed.text}") is not two numbers` : parsed.error}`);
      return 1;
    }
    ({ xs, ys } = parsed);
    if (parsed.names) names = parsed.names;
    label = `${o.file}, ${xs.length} points`;
  } else if (o.data === 'simulated') {
    ({ xs, ys } = bivariateNormal(o.n, o.rho, o.seed));
    label = `${o.n} points of a bivariate normal with rho = ${o.rho}, seed ${o.seed}`;
  } else if (o.data === 'nslkdd') {
    if (o.x === o.y) return usage();
    ({ xs, ys } = nslPair(o.x, o.y, { cls: o.cls, transform: o.log ? 'log' : 'none' }));
    names = o.log ? { x: `log10(1 + ${o.x})`, y: `log10(1 + ${o.y})` } : { x: o.x, y: o.y };
    label = `NSL-KDD, ${o.cls === 'all' ? 'all the connections' : `class ${o.cls}`} (${xs.length}). ${SOURCE.paper}. ${SOURCE.url}`;
  } else if (o.data === 'galton') {
    ({ xs, ys } = galtonData());
    names = { x: 'mid-parent', y: 'child' };
    label = `${GALTON.source}, 928 children`;
  } else {
    const k = Number(o.data.slice(-1)) - 1;
    ({ xs, ys } = anscombeSet(k));
    label = `set ${['I', 'II', 'III', 'IV'][k]} of ${ANSCOMBE.source}`;
  }
  print('Homework #8 - Statistics: correlation and regression');
  print(`Data: ${label}`);
  print('');
  const m = bivariate(xs, ys);
  print(`n = ${m.n}; means ${num(m.meanX, 8)} and ${num(m.meanY, 8)}; standard deviations ${num(m.sdX)} and ${num(m.sdY)}; covariance ${num(m.cov)}`);
  if (m.r === null) {
    print(`${m.constantX ? names.x : names.y} is constant: the correlation does not exist.`);
    return 1;
  }
  const sp = spearman(xs, ys);
  const kt = kendall(xs, ys);
  print(`Pearson r = ${num(m.r, 10)} (r^2 = ${num(m.r2)}); t = ${num(m.t)} on ${m.df} degrees of freedom, p = ${pLabel(m.p, m.log10p)}`);
  if (m.fisher) print(`95% interval of rho by Fisher z: [${num(m.fisher.lo)}, ${num(m.fisher.hi)}]`);
  print(`Spearman rho = ${num(sp.rho)}, p = ${pLabel(sp.p, sp.log10p)}; Kendall tau-b = ${num(kt.tau)}, p = ${pLabel(kt.p, kt.log10p)}`);
  print('');
  print(`Regression of ${names.y} on ${names.x}: y = ${num(m.ayx, 8)} + ${num(m.byx, 8)} x   (slope ${num(m.byx)} +- ${num(m.seSlope)}, 95% [${num(m.slopeInterval[0])}, ${num(m.slopeInterval[1])}])`);
  print(`Regression of ${names.x} on ${names.y}: x = ${num(m.axy, 8)} + ${num(m.bxy, 8)} y   (on the plane of the data its slope is 1/${num(m.bxy)} = ${num(1 / m.bxy)})`);
  print(`Both pass through the centre (${num(m.meanX, 8)}, ${num(m.meanY, 8)}); the residual sum of squares is ${num(m.sse, 8)} = Syy (1 - r^2) = ${num(m.sseFormula, 8)}`);
  print('');
  print(`Geometric mean of the slopes: sign(Sxy) sqrt(byx bxy) = ${num(m.gm, 16)}`);
  print(`                       and r = ${num(m.r, 16)}   (difference ${m.gmDiff === 0 ? '0' : m.gmDiff.toExponential(2)}, ${ulpDistance(m.gm, m.r)} units in the last place)`);
  const e = exactCheck(xs, ys);
  if (e.ok) {
    print(`Exact arithmetic on the decimal values: byx bxy and r^2 are the same fraction (${e.digits.num} digits over ${e.digits.den}): ${e.equal ? 'yes' : 'NO'}`);
    print(`r with 30 exact decimals: ${e.text}; the computed r is ${ulpDistance(m.r, e.rDouble)} units in the last place away`);
  }
  print('');
  const tr = cpaTraces(o.traces, o.sigma, o.seed);
  const key = cpaKey(tr, o.traces, 'sbox');
  const theory = cpaTheory(o.sigma, 'sbox');
  const hex = (bytes) => bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  print(`Correlation power analysis on ${o.traces} simulated traces of AES (sigma = ${o.sigma}, Hamming weight of the S-box output):`);
  print(`  recovered key ${hex(key.bytes.map((b) => b.best))}, right key ${hex(Array.from(tr.key))}: ${key.found} bytes of 16`);
  print(`  expected correlation of the right key ${num(theory.rho)}, traces needed by Fisher's z ${Math.ceil(theory.traces)}`);
  print('');
  const checks = verifyAll();
  const failed = checks.filter((c) => !c.ok);
  print(`Checks: ${checks.length - failed.length} of ${checks.length} passed (SciPy 1.17.1, mpmath, Python fractions and an independent Python port).`);
  for (const c of failed) print(`  FAILED ${c.name}: expected ${c.expected}, got ${c.actual}`);
  return failed.length ? 1 : 0;
}
