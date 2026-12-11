// src/pages/statistics/hw9/homework9.js
// Homework #9 di Statistics. Esercizio 1: il processo di Poisson di tasso
// lambda, simulato in tre modi (dagli intervalli esponenziali, dal numero
// di arrivi con i tempi uniformi, dal limite di una griglia di prove di
// Bernoulli); le distribuzioni empiriche degli intervalli e dei tempi di
// arrivo confrontate con quelle teoriche, Exp(lambda) e Gamma(k, lambda),
// con i test (Kolmogorov-Smirnov esatto, chi quadrato, dispersione,
// Ljung-Box); sovrapposizione e assottigliamento; gli arrivi veri del
// laboratorio della tesina. Esercizio 1.B: la disuguaglianza di
// Cauchy-Schwarz con tre dimostrazioni, la normalizzazione di r (1 - r^2
// come somma di triangoli, la legge di r quando X e Y sono indipendenti),
// la disuguaglianza di Hölder con Young, Minkowski e Lyapunov, e l'attacco
// peggiore a un rivelatore lineare. Esercizio 2: la regressione con una parabola
// invece che con una retta, il funzionale dei minimi quadrati in a, b, c,
// R^2 e quando coincide con r^2, le due parabole, il test F e i gradi piu'
// alti, il calcolo numerico e l'aritmetica esatta.
//
// I dati veri: gli arrivi del laboratorio della tesina (lab.js, con la
// citazione), e per l'Esercizio 2 gli stessi dell'Homework #8: le colonne
// numeriche di NSL-KDD (../hw8/nslkdd.js), il quartetto di Anscombe e le
// altezze di Galton. I valori di riferimento delle verifiche vengono da
// SciPy 1.17.1, NumPy, mpmath, dalle frazioni esatte di Python e da una
// copia indipendente in Python del generatore e delle simulazioni.
//
// Lo stesso file serve la pagina (import) e il programma scaricabile
// (homework9.js da solo, anche con node homework9.js): niente DOM fuori
// dalle funzioni di disegno, niente dipendenze.
import { COLUMNS, LABEL, LABELS, LABEL_CLASSES, SOURCE, VALUES } from '../hw8/nslkdd.js';
import { LAB_SOURCE, LAB_STREAMS } from './lab.js';

const fail = (message) => {
  throw new RangeError(message);
};

// ---------------------------------------------------------------------------
// 1. I parametri e la lettura dei numeri
// ---------------------------------------------------------------------------
/** The seed of every random choice of the page (the processes, the repetitions, the simulated samples). */
export const DEFAULT_SEED = 2026;

/** The level of the tests and of the intervals of the page. */
export const SIGNIFICANCE = 0.05;
export const CONFIDENCE = 0.95;

/** The accepted ranges: the seed, the number of points the reader gives, the size of a value. */
export const LIMITS = Object.freeze({
  seed: Object.freeze([0, 4294967295]),
  points: Object.freeze([3, 25000]),
  value: Object.freeze([-1e15, 1e15]),
  lambda: Object.freeze([0.01, 1000]),
  horizon: Object.freeze([1, 100000]),
  repetitions: Object.freeze([10, 100000]),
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
 * exist, nor any regression).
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
// 2. Il processo di Poisson: la simulazione in tre modi, le leggi esatte, i test
// ---------------------------------------------------------------------------

/** The rates the page offers, in arrivals per second; the horizons T in seconds; the repetitions of the experiments. */
export const RATES = Object.freeze([0.5, 1, 2, 5, 10]);
export const HORIZONS = Object.freeze([20, 50, 100, 200, 500]);
export const REPETITIONS = Object.freeze([500, 1000, 2000, 5000]);
/** The process as the page opens: two arrivals per second on average, 100 seconds, 2,000 repetitions. */
export const PROCESS_DEFAULT = Object.freeze({ lambda: 2, T: 100, R: 2000 });
/** The orders k of the arrival times T_k the page shows, and the one it opens on. */
export const ORDERS = Object.freeze([1, 2, 3, 5, 10, 20, 50]);
export const ORDER_DEFAULT = 5;
/** The three ways of simulating the process, and the probability p = lambda dt of an arrival in a step of the grid of the third. */
export const METHODS = Object.freeze(['gaps', 'uniforms', 'grid']);
export const GRID_P = 0.01;
/** How the shifts s of the check of the lack of memory are chosen: multiples of the mean gap 1/lambda. */
export const MEMORY_SHIFTS = Object.freeze([0, 0.5, 1, 2]);

/** An exponential value of rate lambda by the inverse of its distribution function: -ln(U)/lambda, U uniform in (0, 1) and never 0. */
export const exponentialValue = (next, lambda) => -Math.log(uniform53(next)) / lambda;

/**
 * A Poisson value of mean mu by inversion: the smallest k with F(k) >= U.
 * The search starts from the mode floor(mu), with F there from the
 * incomplete gamma function (P(N <= m) = Q(m + 1, mu)), and moves up or
 * down with the ratio of consecutive probabilities, P(k + 1) = P(k)
 * mu/(k + 1): about sqrt(mu) steps, and nothing underflows, also for a
 * mean of a few thousand, where e^(-mu) itself is 0.
 */
export function poissonValue(next, mu) {
  if (!(mu >= 0) || !Number.isFinite(mu)) fail('the mean must be a finite number >= 0');
  if (mu === 0) return 0;
  const u = uniform53(next);
  let k = Math.floor(mu);
  let p = poissonPmf(k, mu);
  let F = poissonCdf(k, mu);
  if (u <= F) {
    while (k > 0) {
      const below = F - p;
      if (below < u) break;
      p = (p * k) / mu;
      F = below;
      k -= 1;
    }
    return k;
  }
  for (;;) {
    k += 1;
    p = (p * mu) / k;
    F += p;
    if (F >= u || p === 0) return k;
  }
}

/** The arrival times in (0, T] of a Poisson process of rate lambda from its gaps: t_i = X_1 + ... + X_i, the X_i independent exponentials (the third definition). */
export function arrivalsByGaps(lambda, T, next) {
  const t = [];
  let s = exponentialValue(next, lambda);
  while (s <= T) {
    t.push(s);
    s += exponentialValue(next, lambda);
  }
  return Float64Array.from(t);
}

/** The same law in two steps (the conditional property): N(T) Poisson of mean lambda T, then that many uniform times on (0, T], sorted. */
export function arrivalsByUniforms(lambda, T, next) {
  const n = poissonValue(next, lambda * T);
  const t = new Float64Array(n);
  for (let i = 0; i < n; i++) t[i] = T * uniform53(next);
  return t.sort();
}

/**
 * The same law in the limit of a grid (the second definition): steps of
 * dt = p/lambda, an arrival at the end of each step with probability p,
 * independently. The steps without an arrival are skipped in one draw:
 * their number before the next arrival is geometric, G = ceil(ln U /
 * ln(1 - p)), which is the same law as trying the steps one by one.
 */
export function arrivalsByGrid(lambda, T, p, next) {
  if (!(p > 0 && p < 1)) fail('p must lie in (0, 1)');
  const dt = p / lambda;
  const steps = Math.round(T / dt);
  const lnq = Math.log1p(-p);
  const t = [];
  let k = 0;
  for (;;) {
    k += Math.max(1, Math.ceil(Math.log(uniform53(next)) / lnq));
    if (k > steps) break;
    t.push(k * dt);
  }
  return Float64Array.from(t);
}

/** The arrivals of one path, { lambda, T, method, p, seed, draw }: each method has its own stream of the generator. */
export function simulateProcess({ lambda = PROCESS_DEFAULT.lambda, T = PROCESS_DEFAULT.T, method = 'gaps', p = GRID_P, seed = DEFAULT_SEED, draw = 0 } = {}) {
  if (!(lambda > 0) || !(T > 0)) fail('lambda and T must be positive');
  if (method === 'uniforms') return arrivalsByUniforms(lambda, T, generator(seed, 'uniforms', draw));
  if (method === 'grid') return arrivalsByGrid(lambda, T, p, generator(seed, 'grid', draw));
  return arrivalsByGaps(lambda, T, generator(seed, 'process', draw));
}

/** The gaps between the arrivals of a path: the first from 0, then the differences. */
export function gapsOf(arrivals) {
  const g = new Float64Array(arrivals.length);
  let last = 0;
  for (let i = 0; i < arrivals.length; i++) {
    g[i] = arrivals[i] - last;
    last = arrivals[i];
  }
  return g;
}

/**
 * R independent repetitions of the process (stream 'replicas', repetition
 * j), each followed until it has passed T and has at least max(ORDERS)
 * arrivals: the count N(T) and the arrival times T_k for every k of
 * ORDERS. A generator of slices, so the page can draw while it runs; it
 * returns { R, lambda, T, counts, times } (times[i] for ORDERS[i]).
 */
export function* replicationSteps({ lambda = PROCESS_DEFAULT.lambda, T = PROCESS_DEFAULT.T, R = PROCESS_DEFAULT.R, seed = DEFAULT_SEED, slice = 100 } = {}) {
  const counts = new Int32Array(R);
  const times = ORDERS.map(() => new Float64Array(R));
  const kmax = ORDERS[ORDERS.length - 1];
  const slot = new Int32Array(kmax + 1).fill(-1);
  ORDERS.forEach((k, i) => {
    slot[k] = i;
  });
  for (let j = 0; j < R; j++) {
    const next = generator(seed, 'replicas', j);
    let s = 0;
    let i = 0;
    let n = 0;
    for (;;) {
      s += exponentialValue(next, lambda);
      i += 1;
      if (s <= T) n = i;
      if (i <= kmax && slot[i] >= 0) times[slot[i]][j] = s;
      if (s > T && i >= kmax) break;
    }
    counts[j] = n;
    if ((j + 1) % slice === 0 && j + 1 < R) yield { done: j + 1 };
  }
  return { R, lambda, T, counts, times };
}

/** The repetitions in one call. */
export function replications(options = {}) {
  const steps = replicationSteps(options);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** R counts N(T) by one of the three methods (its own stream, 'count-<method>'): the comparison of 1.2. */
export function methodCounts(method, options = {}) {
  const steps = methodCountSteps(method, options);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** The same as a generator: it yields { done } every `slice` repetitions, so that a page can run it a little at a time, and returns the counts. */
export function* methodCountSteps(method, { lambda = PROCESS_DEFAULT.lambda, T = PROCESS_DEFAULT.T, R = PROCESS_DEFAULT.R, p = GRID_P, seed = DEFAULT_SEED, slice = 100 } = {}) {
  const counts = new Int32Array(R);
  for (let j = 0; j < R; j++) {
    const next = generator(seed, `count-${method}`, j);
    if (method === 'uniforms') counts[j] = poissonValue(next, lambda * T);
    else if (method === 'grid') counts[j] = arrivalsByGrid(lambda, T, p, next).length;
    else counts[j] = arrivalsByGaps(lambda, T, next).length;
    if ((j + 1) % slice === 0 && j + 1 < R) yield { done: j + 1 };
  }
  return counts;
}

// --- Le leggi -------------------------------------------------------------------

/** Exp(lambda): density, distribution function (with expm1, exact near 0) and quantile. */
export const expPdf = (x, lambda) => (x < 0 ? 0 : lambda * Math.exp(-lambda * x));
export const expCdf = (x, lambda) => (x <= 0 ? 0 : -Math.expm1(-lambda * x));
export const expQuantile = (q, lambda) => -Math.log1p(-q) / lambda;

/** The density of Gamma(k, lambda) (Erlang for whole k): lambda^k x^(k - 1) e^(-lambda x)/(k - 1)!, in logarithms. */
export function gammaPdf(x, k, lambda) {
  if (x < 0) return 0;
  if (x === 0) return k === 1 ? lambda : k < 1 ? Infinity : 0;
  return Math.exp(k * Math.log(lambda) + (k - 1) * Math.log(x) - lambda * x - logGamma(k));
}

/** P(Gamma(k, lambda) <= x) = P(k, lambda x), the regularized incomplete gamma function. */
export const gammaCdf = (x, k, lambda) => (x <= 0 ? 0 : gammaP(k, lambda * x));

/** The Poisson probabilities: P(N = k) = e^(-mu) mu^k / k!, in logarithms; P(N <= k) = Q(k + 1, mu). */
export function poissonPmf(k, mu) {
  if (k < 0 || !Number.isInteger(k)) return 0;
  if (mu === 0) return k === 0 ? 1 : 0;
  return Math.exp(-mu + k * Math.log(mu) - logGamma(k + 1));
}
export const poissonCdf = (k, mu) => (k < 0 ? 0 : gammaQ(Math.floor(k) + 1, mu));

/**
 * P(T_k <= t) written as the tail of the count: P(N(t) >= k) = 1 - sum_{j<k}
 * e^(-lambda t) (lambda t)^j / j!. The proof of 1.4 says it is the same
 * number as gammaCdf; the checks compare the two.
 */
export function erlangCdfBySum(t, k, lambda) {
  if (t <= 0) return 0;
  const mu = lambda * t;
  let below = 0;
  for (let j = 0; j < k; j++) below += poissonPmf(j, mu);
  return Math.max(0, 1 - below);
}

/** The binomial probability P(B = k) for B ~ Bin(n, p), in logarithms. */
export function binomialPmf(k, n, p) {
  if (k < 0 || k > n || !Number.isInteger(k)) return 0;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  return Math.exp(logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log1p(-p));
}

// --- I test -----------------------------------------------------------------------

/**
 * The Kolmogorov-Smirnov statistic of a sample against a continuous
 * distribution function: D = sup |F_n(x) - F(x)|, with the point where it
 * is reached and the side (the empirical function above or below).
 */
export function ksStatistic(values, cdf) {
  const x = Float64Array.from(values).sort();
  const n = x.length;
  let D = 0;
  let at = n ? x[0] : 0;
  let above = true;
  for (let i = 0; i < n; i++) {
    const F = cdf(x[i]);
    const up = (i + 1) / n - F;
    const down = F - i / n;
    if (up > D) {
      D = up;
      at = x[i];
      above = true;
    }
    if (down > D) {
      D = down;
      at = x[i];
      above = false;
    }
  }
  return { D, at, above, n, sorted: x };
}

/** The product of two square matrices of order m, stored by rows. */
function matrixProduct(a, b, m) {
  const c = new Float64Array(m * m);
  for (let i = 0; i < m; i++) {
    for (let k = 0; k < m; k++) {
      const v = a[i * m + k];
      if (v === 0) continue;
      for (let j = 0; j < m; j++) c[i * m + j] += v * b[k * m + j];
    }
  }
  return c;
}

/** H^n with the scale kept apart: { Q, e } with H^n = Q 10^e, the centre of Q brought back below 10^140 at every step. */
function matrixPower(H, m, n) {
  if (n === 1) return { Q: H.slice(), e: 0 };
  const half = matrixPower(H, m, Math.floor(n / 2));
  let Q = matrixProduct(half.Q, half.Q, m);
  let e = 2 * half.e;
  if (n % 2 === 1) Q = matrixProduct(H, Q, m);
  const centre = Math.floor(m / 2);
  if (Q[centre * m + centre] > 1e140) {
    for (let i = 0; i < m * m; i++) Q[i] *= 1e-140;
    e += 140;
  }
  return { Q, e };
}

/** The largest order of the matrix of the exact method; beyond it the p-value comes from Kolmogorov's limit. */
export const KS_EXACT_MAX = 201;

/**
 * Kolmogorov's distribution P(D_n < d) exactly, by the method of Durbin
 * (1973) as Marsaglia, Tsang and Wang (2003) wrote it: an element of the
 * n-th power of a matrix of order 2k - 1, k = floor(n d) + 1, with the
 * powers of ten kept apart so nothing overflows.
 */
export function kolmogorovCdf(n, d) {
  if (!(d > 0)) return 0;
  if (d >= 1) return 1;
  const k = Math.floor(n * d) + 1;
  const m = 2 * k - 1;
  const h = k - n * d;
  const H = new Float64Array(m * m);
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) H[i * m + j] = i - j + 1 < 0 ? 0 : 1;
  for (let i = 0; i < m; i++) {
    H[i * m] -= h ** (i + 1);
    H[(m - 1) * m + i] -= h ** (m - i);
  }
  H[(m - 1) * m] += 2 * h - 1 > 0 ? (2 * h - 1) ** m : 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < m; j++) {
      if (i - j + 1 > 0) for (let g = 1; g <= i - j + 1; g++) H[i * m + j] /= g;
    }
  }
  const { Q, e } = matrixPower(H, m, n);
  let s = Q[(k - 1) * m + (k - 1)];
  let eQ = e;
  for (let i = 1; i <= n; i++) {
    s = (s * i) / n;
    if (s < 1e-140) {
      s *= 1e140;
      eQ -= 140;
    }
  }
  return s * 10 ** eQ;
}

/** Kolmogorov's limit P(sqrt(n) D_n > z) for n large: 2 sum (-1)^(j - 1) e^(-2 j^2 z^2), or its other series for small z. */
export function kolmogorovSf(z) {
  if (!(z > 0)) return 1;
  if (z < 1.18) {
    const w = (Math.PI * Math.PI) / (8 * z * z);
    let s = 0;
    for (let j = 1; j <= 7; j++) s += Math.exp(-(2 * j - 1) * (2 * j - 1) * w);
    return 1 - (Math.sqrt(2 * Math.PI) / z) * s;
  }
  let s = 0;
  for (let j = 1; j <= 100; j++) {
    const term = Math.exp(-2 * j * j * z * z);
    s += (j % 2 ? 1 : -1) * term;
    if (term < 1e-18) break;
  }
  return 2 * s;
}

/**
 * The p-value of the KS test, P(D_n >= D) with F known: exact (Durbin,
 * Marsaglia-Tsang-Wang) while the matrix stays small, Kolmogorov's limit
 * at sqrt(n) D otherwise; far in the tail, where the number underflows, the
 * base-10 logarithm of the first term of the limit, 2 e^(-2 n D^2).
 */
export function ksTest(D, n) {
  const z = Math.sqrt(n) * D;
  const tail = () => {
    const ln = Math.LN2 - 2 * z * z;
    return { p: Math.exp(ln), log10p: ln / Math.LN10, method: 'limit' };
  };
  if (2 * z * z > 60) return tail();
  const k = Math.floor(n * D) + 1;
  if (2 * k - 1 <= KS_EXACT_MAX) {
    const p = 1 - kolmogorovCdf(n, D);
    if (p > 1e-12) return { p: Math.min(1, Math.max(0, p)), log10p: Math.log10(Math.min(1, Math.max(1e-300, p))), method: 'exact' };
    return tail();
  }
  const p = kolmogorovSf(z);
  return { p, log10p: Math.log10(p), method: 'limit' };
}

/** The KS test of a sample against F: statistic and p-value together. */
export function ksAgainst(values, cdf) {
  const s = ksStatistic(values, cdf);
  return { ...s, ...ksTest(s.D, s.n) };
}

/**
 * The KS test of exponentiality when the rate is estimated from the data
 * (Lilliefors, 1969): D against Exp(1/mean). Its law under the null
 * hypothesis does not depend on the rate, so the p-value is the share of B
 * samples of Exp(1) of the same size, treated the same way, with a D at
 * least as large: (1 + #{D_b >= D})/(B + 1). A generator of slices.
 */
export function* lillieforsSteps(gaps, { B = 999, seed = DEFAULT_SEED, j = 0, slice = 50 } = {}) {
  const n = gaps.length;
  const mean = sum(gaps) / n;
  const D = ksStatistic(gaps, (x) => expCdf(x, 1 / mean)).D;
  const next = generator(seed, 'lilliefors', j);
  let above = 0;
  const sample = new Float64Array(n);
  for (let b = 0; b < B; b++) {
    for (let i = 0; i < n; i++) sample[i] = exponentialValue(next, 1);
    const m = sum(sample) / n;
    if (ksStatistic(sample, (x) => expCdf(x, 1 / m)).D >= D) above += 1;
    if ((b + 1) % slice === 0 && b + 1 < B) yield { done: b + 1 };
  }
  return { D, B, above, p: (1 + above) / (B + 1) };
}

/** The same in one call. */
export function lilliefors(gaps, options = {}) {
  const steps = lillieforsSteps(gaps, options);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/**
 * Ljung and Box's test (1978) that a sequence has no autocorrelation up to
 * lag H: Q = n (n + 2) sum_h r_h^2/(n - h), chi-square with H degrees of
 * freedom when the values are independent. Here, the gaps of a path.
 */
export function ljungBox(values, H = 10) {
  const n = values.length;
  const lags = Math.max(1, Math.min(H, n - 2));
  const mean = sum(values) / n;
  let c0 = 0;
  for (let i = 0; i < n; i++) c0 += (values[i] - mean) ** 2;
  const r = [];
  let Q = 0;
  for (let h = 1; h <= lags; h++) {
    let c = 0;
    for (let i = h; i < n; i++) c += (values[i] - mean) * (values[i - h] - mean);
    const rh = c0 > 0 ? c / c0 : 0;
    r.push(rh);
    Q += (rh * rh) / (n - h);
  }
  Q *= n * (n + 2);
  return { Q, H: lags, r, ...chiSquareTest(Q, lags) };
}

/**
 * Fisher's index of dispersion (1950) for counts that should be Poisson:
 * D = sum (N_j - mean)^2/mean, chi-square with R - 1 degrees of freedom;
 * two-sided, because too regular counts (D small) are as suspect as
 * bursts (D large).
 */
export function dispersionTest(counts) {
  const R = counts.length;
  const mean = sum(counts) / R;
  let ss = 0;
  for (let j = 0; j < R; j++) ss += (counts[j] - mean) ** 2;
  const variance = ss / (R - 1);
  const D = mean > 0 ? ss / mean : NaN;
  const lower = chiSquareCdf(D, R - 1);
  const upper = chiSquareTest(D, R - 1);
  const p = Math.min(1, 2 * Math.min(lower, upper.p));
  return { R, mean, variance, ratio: variance / mean, D, df: R - 1, p, log10p: lower < upper.p ? Math.log10(Math.min(1, 2 * lower)) : Math.log10(2) + upper.log10p };
}

/**
 * Pearson's chi-square test (1900) of counts against Poisson(mu): the
 * classes k = 0, 1, 2, ... grouped from the left until each expects at
 * least 5, the last one open (k and above). mu is known, so the degrees of
 * freedom are the classes minus one.
 */
export function poissonFitTest(counts, mu) {
  const R = counts.length;
  const top = Math.max(...counts);
  const observed = new Array(top + 1).fill(0);
  for (const c of counts) observed[c] += 1;
  const classes = [];
  let from = 0;
  let o = 0;
  let e = 0;
  for (let k = 0; k <= top; k++) {
    o += observed[k];
    e += R * poissonPmf(k, mu);
    const rest = R * (1 - poissonCdf(k, mu));
    if (e >= 5 && rest >= 5) {
      classes.push({ from, to: k, observed: o, expected: e });
      from = k + 1;
      o = 0;
      e = 0;
    }
  }
  // the last class is open: k from `from` upward
  let tailObserved = 0;
  for (let k = from; k <= top; k++) tailObserved += observed[k];
  const tailExpected = R * (1 - poissonCdf(from - 1, mu));
  if (classes.length && tailExpected < 5) {
    const last = classes.pop();
    classes.push({ from: last.from, to: Infinity, observed: last.observed + tailObserved, expected: last.expected + tailExpected });
  } else classes.push({ from, to: Infinity, observed: tailObserved, expected: tailExpected });
  let X2 = 0;
  for (const c of classes) X2 += (c.observed - c.expected) ** 2 / c.expected;
  const df = classes.length - 1;
  return { X2, df, classes, ...chiSquareTest(X2, df) };
}

/** The frequencies of the counts against the Poisson probabilities: one row per k from the smallest to the largest count seen. */
export function countTable(counts, mu) {
  const R = counts.length;
  const lo = Math.min(...counts);
  const hi = Math.max(...counts);
  const rows = [];
  for (let k = lo; k <= hi; k++) rows.push({ k, observed: 0, expected: R * poissonPmf(k, mu) });
  for (const c of counts) rows[c - lo].observed += 1;
  return rows;
}

/**
 * The lack of memory seen in the data: for each shift s (MEMORY_SHIFTS
 * times the mean gap 1/lambda), the share of the gaps longer than s + t
 * among those longer than s, on a grid of t, against e^(-lambda t), which
 * does not depend on s.
 */
export function memoryCurves(gaps, lambda, { points = 41, span = 3 } = {}) {
  const sorted = Float64Array.from(gaps).sort();
  const n = sorted.length;
  // how many gaps are longer than v: n minus the first index with a value > v
  const longer = (v) => {
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] > v) hi = mid;
      else lo = mid + 1;
    }
    return n - lo;
  };
  const ts = Array.from({ length: points }, (_, i) => (span * i) / ((points - 1) * lambda));
  const curves = MEMORY_SHIFTS.map((f) => {
    const s = f / lambda;
    const base = longer(s);
    return { shift: s, base, values: ts.map((t) => (base > 0 ? longer(s + t) / base : null)) };
  });
  return { ts, curves, theory: ts.map((t) => Math.exp(-lambda * t)) };
}

/** The summary of a sample of gaps against Exp(lambda): n, mean, standard deviation, coefficient of variation, the KS test, Ljung-Box. */
export function gapAnalysis(gaps, lambda) {
  const n = gaps.length;
  const mean = sum(gaps) / n;
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (gaps[i] - mean) ** 2;
  const sd = Math.sqrt(ss / (n - 1));
  return { n, mean, sd, cv: sd / mean, ks: ksAgainst(gaps, (x) => expCdf(x, lambda)), lb: ljungBox(gaps) };
}

/** The arrival times T_k of R repetitions against Gamma(k, lambda): sample mean and variance (theory k/lambda and k/lambda^2), and the KS test. */
export function orderAnalysis(times, k, lambda) {
  const n = times.length;
  const mean = sum(times) / n;
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (times[i] - mean) ** 2;
  return { k, n, mean, variance: ss / (n - 1), theoryMean: k / lambda, theoryVariance: k / (lambda * lambda), ks: ksAgainst(times, (t) => gammaCdf(t, k, lambda)) };
}

/** The arrivals of one path given their number: T_i/T against the uniform law on (0, 1). */
export function uniformAnalysis(arrivals, T) {
  const u = Float64Array.from(arrivals, (t) => t / T);
  return { n: u.length, ks: ksAgainst(u, (v) => Math.min(1, Math.max(0, v))) };
}

// --- Sovrapporre e assottigliare --------------------------------------------------------

/** The two streams of 1.6 as the page opens: benign traffic at 2 per second, attacks at 0.5, kept with probability 0.25 by the thinning. */
export const SUPER_DEFAULT = Object.freeze({ benign: 2, attack: 0.5, p: 0.25, T: 100, R: 1000 });
export const SUPER_RATES = Object.freeze([0.1, 0.2, 0.5, 1, 2, 5]);
export const THIN_PS = Object.freeze([0.1, 0.2, 0.25, 0.5]);

/**
 * Superposition: a benign stream of rate a and an attack stream of rate b,
 * independent (streams 'benign' and 'attack'), merged in time. The merged
 * stream should be Poisson of rate a + b, and each arrival an attack with
 * probability b/(a + b), independently of the others.
 */
export function superposition({ benign = SUPER_DEFAULT.benign, attack = SUPER_DEFAULT.attack, T = SUPER_DEFAULT.T, seed = DEFAULT_SEED, draw = 0 } = {}) {
  const a = arrivalsByGaps(benign, T, generator(seed, 'benign', draw));
  const b = arrivalsByGaps(attack, T, generator(seed, 'attack', draw));
  const times = new Float64Array(a.length + b.length);
  const isAttack = new Uint8Array(a.length + b.length);
  let i = 0;
  let j = 0;
  for (let k = 0; k < times.length; k++) {
    if (j >= b.length || (i < a.length && a[i] <= b[j])) times[k] = a[i++];
    else {
      times[k] = b[j++];
      isAttack[k] = 1;
    }
  }
  const gaps = gapsOf(times);
  const share = b.length / Math.max(1, times.length);
  const expected = attack / (benign + attack);
  const z = times.length ? (share - expected) / Math.sqrt((expected * (1 - expected)) / times.length) : 0;
  return { benign: a, attack: b, times, isAttack, gaps, rate: benign + attack, ks: ksAgainst(gaps, (x) => expCdf(x, benign + attack)), share, expected, z, ...normalTwoSided(z) };
}

/**
 * Thinning: every arrival of a process of rate lambda (stream 'thin') is
 * kept as an attack with probability p, independently (random), or one
 * every 1/p (deterministic, as a sampler that takes one packet every n).
 * The random choice gives two independent Poisson processes of rates p
 * lambda and (1 - p) lambda; the deterministic one does not: the kept gaps
 * are sums of 1/p exponentials, Gamma(1/p, lambda).
 */
export function thinning({ lambda = SUPER_DEFAULT.benign, p = SUPER_DEFAULT.p, T = SUPER_DEFAULT.T, seed = DEFAULT_SEED, draw = 0 } = {}) {
  const next = generator(seed, 'thin', draw);
  const all = arrivalsByGaps(lambda, T, next);
  const every = Math.round(1 / p);
  const random = [];
  const rest = [];
  const fixed = [];
  for (let i = 0; i < all.length; i++) {
    if (uniform53(next) < p) random.push(all[i]);
    else rest.push(all[i]);
    if ((i + 1) % every === 0) fixed.push(all[i]);
  }
  const kept = Float64Array.from(random);
  const regular = Float64Array.from(fixed);
  return {
    all,
    kept,
    rest: Float64Array.from(rest),
    regular,
    every,
    ksRandom: ksAgainst(gapsOf(kept), (x) => expCdf(x, p * lambda)),
    ksRegular: ksAgainst(gapsOf(regular), (x) => expCdf(x, p * lambda)),
    cvRandom: coefficientOfVariation(gapsOf(kept)),
    cvRegular: coefficientOfVariation(gapsOf(regular)),
  };
}

/** The coefficient of variation of a sample: standard deviation (n - 1) over the mean; 1 for exponential gaps. */
export function coefficientOfVariation(values) {
  const n = values.length;
  if (n < 2) return NaN;
  const mean = sum(values) / n;
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (values[i] - mean) ** 2;
  return Math.sqrt(ss / (n - 1)) / mean;
}

/**
 * R repetitions of both experiments (streams 'super-r' and 'thin-r'): the
 * counts of the merged stream (Poisson of mean (a + b) T), how often the
 * KS test of its gaps rejects Exp(a + b) at 5% (about 5% of the times, the
 * hypothesis being true), whether the first arrival is an attack
 * (probability b/(a + b), the race of two exponentials), and the counts of
 * the two thinned streams, random and deterministic, with their
 * correlation (0 for independent streams).
 */
export function streamRepeats({ benign = SUPER_DEFAULT.benign, attack = SUPER_DEFAULT.attack, p = SUPER_DEFAULT.p, T = SUPER_DEFAULT.T, R = SUPER_DEFAULT.R, seed = DEFAULT_SEED } = {}) {
  const merged = new Int32Array(R);
  let mergedRejections = 0;
  let firstAttack = 0;
  const keptRandom = new Float64Array(R);
  const restRandom = new Float64Array(R);
  const keptRegular = new Float64Array(R);
  const restRegular = new Float64Array(R);
  const every = Math.round(1 / p);
  for (let j = 0; j < R; j++) {
    const g = generator(seed, 'super-r', j);
    const a = arrivalsByGaps(benign, T, g);
    const b = arrivalsByGaps(attack, T, g);
    merged[j] = a.length + b.length;
    const both = new Float64Array(a.length + b.length);
    both.set(a);
    both.set(b, a.length);
    both.sort();
    if (both.length >= 3 && ksAgainst(gapsOf(both), (x) => expCdf(x, benign + attack)).p < SIGNIFICANCE) mergedRejections += 1;
    const firstA = a.length ? a[0] : Infinity;
    const firstB = b.length ? b[0] : Infinity;
    if (firstB < firstA) firstAttack += 1;
    const h = generator(seed, 'thin-r', j);
    const all = arrivalsByGaps(benign, T, h);
    let kept = 0;
    for (let i = 0; i < all.length; i++) if (uniform53(h) < p) kept += 1;
    keptRandom[j] = kept;
    restRandom[j] = all.length - kept;
    keptRegular[j] = Math.floor(all.length / every);
    restRegular[j] = all.length - keptRegular[j];
  }
  const share = firstAttack / R;
  const expected = attack / (benign + attack);
  const z = (share - expected) / Math.sqrt((expected * (1 - expected)) / R);
  return {
    R,
    p,
    merged,
    mergedFit: poissonFitTest(merged, (benign + attack) * T),
    mergedRejections,
    firstAttack,
    share,
    expected,
    firstTest: { z, ...normalTwoSided(z) },
    random: { kept: keptRandom, rest: restRandom, m: bivariate(keptRandom, restRandom) },
    regular: { kept: keptRegular, rest: restRegular, m: bivariate(keptRegular, restRegular) },
  };
}

// --- Costruire il processo: la griglia di Bernoulli -------------------------------------------

/** The probabilities p = lambda dt of an arrival in a step of the grid, from coarse to fine. */
export const GRID_PS = Object.freeze([0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001]);
export const GRID_START = 0.1;

/**
 * How far the grid is from the process, exactly: the steps n = lambda T/p,
 * the total variation distance between the count Bin(n, p) and Poisson(n
 * p) (half the sum of the differences of the probabilities), the bound of
 * Barbour and Hall (1984), p (1 - e^(-n p)), Le Cam's n p^2, and the
 * Kolmogorov distance between the gap dt G (G geometric) and the
 * exponential gap: sup |F_grid(x) - F_exp(x)|, reached at a step.
 */
export function gridDistances(lambdaT, p) {
  const n = Math.round(lambdaT / p);
  const mu = n * p;
  const hi = Math.min(n, Math.ceil(mu + 12 * Math.sqrt(mu) + 30));
  let tv = 0;
  let mass = 0;
  for (let k = 0; k <= hi; k++) {
    const b = binomialPmf(k, n, p);
    const q = poissonPmf(k, mu);
    tv += Math.abs(b - q);
    mass += q;
  }
  tv += 1 - mass;
  const lnq = Math.log1p(-p);
  let gap = 0;
  for (let j = 1; j < 100000; j++) {
    const exp = -Math.expm1(-p * j);
    const before = -Math.expm1((j - 1) * lnq);
    const after = -Math.expm1(j * lnq);
    gap = Math.max(gap, Math.abs(exp - before), Math.abs(exp - after));
    if (Math.exp(j * lnq) < 1e-15 && Math.exp(-p * j) < 1e-15) break;
  }
  return { n, mu, tv: tv / 2, barbourHall: p * -Math.expm1(-mu), leCam: n * p * p, gap };
}

/** The grid at probability p: R counts (stream 'grid-r') and one path, for the charts of "Try it: building the process". */
export function gridExperiment({ lambda = PROCESS_DEFAULT.lambda, T = PROCESS_DEFAULT.T, p = GRID_START, R = 1000, seed = DEFAULT_SEED } = {}) {
  const counts = new Int32Array(R);
  for (let j = 0; j < R; j++) counts[j] = arrivalsByGrid(lambda, T, p, generator(seed, 'grid-r', j)).length;
  const path = arrivalsByGrid(lambda, T, p, generator(seed, 'grid', 0));
  const gaps = gapsOf(path);
  return { lambda, T, p, R, counts, path, gaps, dt: p / lambda, ...gridDistances(lambda * T, p) };
}

// ---------------------------------------------------------------------------
// 3. I dati veri: gli arrivi del laboratorio della tesina
// ---------------------------------------------------------------------------

/** Where the arrivals of the laboratory come from, as the page and the program cite them: the thesis, its address and the files of its zip. */
export const LAB = LAB_SOURCE;

/** The scenarios of the laboratory: the benign hosts, and the scanner with nmap -T4 and -T1. */
export const LAB_SCENARIOS = Object.freeze(['benign', 'nmap-T4', 'nmap-T1']);

let labCache = null;

/** The streams of the laboratory, decoded once: { scenario, host, times (seconds from the start of the scenario), gaps (seconds) }. */
export function labStreams() {
  if (labCache) return labCache;
  labCache = LAB_STREAMS.map((s) => {
    const micro = s.gaps.split(',').map(Number);
    const times = new Float64Array(micro.length);
    let t = 0;
    micro.forEach((g, i) => {
      t += g;
      times[i] = t / 1e6;
    });
    return { scenario: s.scenario, host: s.host, times, gaps: Float64Array.from(micro.slice(1), (g) => g / 1e6) };
  });
  return labCache;
}

/** The arrivals of several streams merged in time, and their gaps. */
export function mergeStreams(list) {
  const total = list.reduce((a, s) => a + s.times.length, 0);
  const times = new Float64Array(total);
  let k = 0;
  for (const s of list) {
    times.set(s.times, k);
    k += s.times.length;
  }
  times.sort();
  const gaps = new Float64Array(Math.max(0, total - 1));
  for (let i = 1; i < total; i++) gaps[i - 1] = times[i] - times[i - 1];
  return { times, gaps };
}

/**
 * The streams the page analyses: each benign host on its own, the twenty
 * merged (the traffic a gateway sees), the twenty merged only while all of
 * them are active (from the last first connection to the first last one:
 * the stretch where the rate does not fall because hosts have finished),
 * the scanner with -T4 and with -T1. The gaps start from the first arrival
 * of each stream.
 */
export function labSets() {
  const all = labStreams();
  const benign = all.filter((s) => s.scenario === 'benign');
  const hosts = benign.map((s) => ({ key: `host-${s.host}`, kind: 'host', scenario: 'benign', host: s.host, times: s.times, gaps: s.gaps }));
  const merged = mergeStreams(benign);
  const from = Math.max(...benign.map((s) => s.times[0]));
  const to = Math.min(...benign.map((s) => s.times[s.times.length - 1]));
  const activeTimes = merged.times.filter((t) => t >= from && t <= to);
  const activeGaps = Float64Array.from({ length: Math.max(0, activeTimes.length - 1) }, (_, i) => activeTimes[i + 1] - activeTimes[i]);
  const scan = (scenario) => {
    const s = all.find((x) => x.scenario === scenario);
    return { key: scenario, kind: 'scan', scenario, host: s.host, times: s.times, gaps: s.gaps };
  };
  return [
    ...hosts,
    { key: 'benign', kind: 'merged', scenario: 'benign', host: null, times: merged.times, gaps: merged.gaps },
    { key: 'benign-active', kind: 'merged', scenario: 'benign', host: null, times: activeTimes, gaps: activeGaps, from, to },
    scan('nmap-T4'),
    scan('nmap-T1'),
  ];
}

/**
 * The exponential model put to the test on real gaps: the rate estimated
 * as 1/mean, the coefficient of variation (1 for Poisson), the share of
 * gaps shorter than a tenth of the mean (about 9.5% for Poisson), the KS
 * distance with its p-value as if the rate were known, and Ljung-Box. The
 * p-value with the rate estimated (Lilliefors) is computed apart, because
 * it takes a simulation.
 */
export function labAnalysis(gaps) {
  const n = gaps.length;
  const mean = sum(gaps) / n;
  const rate = 1 / mean;
  let short = 0;
  for (let i = 0; i < n; i++) if (gaps[i] < mean / 10) short += 1;
  const sorted = Float64Array.from(gaps).sort();
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  return {
    n,
    mean,
    rate,
    median,
    cv: coefficientOfVariation(gaps),
    shortShare: short / n,
    shortExpected: -Math.expm1(-0.1),
    ks: ksAgainst(gaps, (x) => expCdf(x, rate)),
    lb: ljungBox(gaps),
  };
}

// ---------------------------------------------------------------------------
// 4. L'Esercizio 1.B: Cauchy-Schwarz, la normalizzazione di r, Hölder
// ---------------------------------------------------------------------------

// --- I vettori e le norme ---------------------------------------------------------------

/** The dot product x.y = sum x_i y_i, with Neumaier's compensation. */
export function dot(x, y) {
  if (x.length !== y.length) fail('the vectors must have the same length');
  const a = accumulator();
  for (let i = 0; i < x.length; i++) a.add(x[i] * y[i]);
  return a.value();
}

/** The exponent q conjugate to p, 1/p + 1/q = 1: 2 goes with 2, 1 with infinity. */
export const conjugate = (p) => (p === 1 ? Infinity : p === Infinity ? 1 : p / (p - 1));

/**
 * ||x||_p = (sum w_i |x_i|^p)^(1/p), and max |x_i| for p = infinity; the
 * weights count equal values once. The sum runs on |x_i|/max |x_i|, so no
 * power overflows or underflows. For 0 < p < 1 the same formula is not a
 * norm any more, but the power means of 1.10 use it.
 */
export function pNorm(x, p, weights = null) {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  if (m === 0 || p === Infinity) return m;
  const a = accumulator();
  for (let i = 0; i < x.length; i++) {
    const v = Math.abs(x[i]) / m;
    if (v > 0) a.add((weights ? weights[i] : 1) * v ** p);
  }
  return m * a.value() ** (1 / p);
}

/** The power mean M_p = (mean |x_i|^p)^(1/p), p > 0, with weights; the largest |x_i| for p = infinity. */
export function powerMean(x, p, weights = null) {
  if (p === Infinity) return pNorm(x, Infinity);
  const total = weights ? sum(weights) : x.length;
  return pNorm(x, p, weights) / total ** (1 / p);
}

/**
 * The vector of the unit sphere of l^q that x meets best, the case of
 * equality of Hölder: y* with ||y*||_q = 1 and x.y* = ||x||_p. For 1 < p <
 * infinity y*_i = sign(x_i) (|x_i|/||x||_p)^(p - 1); for p = 1 (q =
 * infinity) the signs of x; for p = infinity (q = 1) the sign of the
 * largest |x_k|, on its axis alone. The zero vector gives the zero vector.
 */
export function dualVector(x, p) {
  const n = x.length;
  const out = new Float64Array(n);
  const norm = pNorm(x, p);
  if (norm === 0) return out;
  if (p === 1) {
    for (let i = 0; i < n; i++) out[i] = Math.sign(x[i]);
    return out;
  }
  if (p === Infinity) {
    let k = 0;
    for (let i = 1; i < n; i++) if (Math.abs(x[i]) > Math.abs(x[k])) k = i;
    out[k] = Math.sign(x[k]);
    return out;
  }
  for (let i = 0; i < n; i++) out[i] = Math.sign(x[i]) * (Math.abs(x[i]) / norm) ** (p - 1);
  return out;
}

/** The two sides of Hölder for x and y, |x.y| <= ||x||_p ||y||_q, and their ratio (1 at equality); weights count equal pairs once. */
export function holderSides(x, y, p, weights = null) {
  const q = conjugate(p);
  const a = accumulator();
  for (let i = 0; i < x.length; i++) a.add((weights ? weights[i] : 1) * x[i] * y[i]);
  const d = a.value();
  const normX = pNorm(x, p, weights);
  const normY = pNorm(y, q, weights);
  const bound = normX * normY;
  return { p, q, dot: d, normX, normY, bound, ratio: bound > 0 ? Math.abs(d) / bound : NaN };
}

/**
 * Cauchy-Schwarz for two vectors, with what its three proofs use: the
 * projection t* y of x on the line of y, t* = x.y/||y||^2, and what is left,
 * z = x - t* y, orthogonal to y; the parabola q(t) = ||x - t y||^2 =
 * ||y||^2 t^2 - 2 (x.y) t + ||x||^2 (at), whose minimum is q(t*) = ||z||^2;
 * the gap ||x||^2 ||y||^2 - (x.y)^2 and Lagrange's sum of the squares of
 * the 2x2 minors x_i y_j - x_j y_i (for n = 2 the area of the parallelogram
 * of x and y, squared; left out beyond 4,000 coordinates, where it has
 * millions of terms); the cosine and the angle.
 */
export function cauchySchwarz(x, y) {
  const n = x.length;
  const d = dot(x, y);
  const xx = dot(x, x);
  const yy = dot(y, y);
  const product = Math.sqrt(xx) * Math.sqrt(yy);
  const t = yy > 0 ? d / yy : NaN;
  const z = Float64Array.from(x, (v, i) => (yy > 0 ? v - t * y[i] : v));
  let lagrange = null;
  if (n <= 4000) {
    const a = accumulator();
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) a.add((x[i] * y[j] - x[j] * y[i]) ** 2);
    lagrange = a.value();
  }
  const cos = product > 0 ? Math.max(-1, Math.min(1, d / product)) : NaN;
  return {
    n,
    dot: d,
    xx,
    yy,
    normX: Math.sqrt(xx),
    normY: Math.sqrt(yy),
    product,
    ratio: product > 0 ? Math.abs(d) / product : NaN,
    cos,
    angle: (Math.acos(cos) * 180) / Math.PI,
    t,
    projection: Float64Array.from(y, (v) => (yy > 0 ? t * v : 0)),
    z,
    gap: xx * yy - d * d,
    least: yy > 0 ? (xx * yy - d * d) / yy : xx,
    lagrange,
    at: (s) => yy * s * s - 2 * d * s + xx,
  };
}

// --- Le identita' esatte: Lagrange, Cauchy-Binet, il baricentro ----------------------

/**
 * Lagrange's identity on whole numbers: with the data on common scales
 * (commonScale: X_i, Y_i whole), ||X||^2 ||Y||^2 - (X.Y)^2 and sum_{i<j}
 * (X_i Y_j - X_j Y_i)^2 are computed in BigInt and compared digit by digit.
 */
export function lagrangeExact(xs, ys) {
  const X = commonScale(xs).whole;
  const Y = commonScale(ys).whole;
  const n = X.length;
  let xx = BIG_ZERO;
  let yy = BIG_ZERO;
  let xy = BIG_ZERO;
  for (let i = 0; i < n; i++) {
    xx += X[i] * X[i];
    yy += Y[i] * Y[i];
    xy += X[i] * Y[i];
  }
  let pairs = BIG_ZERO;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const c = X[i] * Y[j] - X[j] * Y[i];
      pairs += c * c;
    }
  }
  const left = xx * yy - xy * xy;
  return { left, right: pairs, equal: left === pairs };
}

/**
 * 1 - r^2 as triangles, on whole numbers. With the data on common scales,
 * A = n sum X^2 - (sum X)^2 = n Sxx, B = n Syy and C = n Sxy (so r^2 =
 * C^2/(A B)):
 *   Cauchy-Binet: n sum_{i<j<k} D_ijk^2 = A B - C^2, with D_ijk = (X_j -
 *   X_i)(Y_k - Y_i) - (X_k - X_i)(Y_j - Y_i), twice the signed area of the
 *   triangle of the points i, j, k (the minor of the rows i, j, k of the
 *   matrix [1, X, Y]);
 *   the centroid G: sum_{i<j} E_ij^2 = n^2 (A B - C^2), with E_ij = (n X_i
 *   - SX)(n Y_j - SY) - (n X_j - SX)(n Y_i - SY), 2 n^2 times the signed
 *   area of the triangle G, i, j (Lagrange on the centred vectors).
 * So 1 - r^2 = sum (2 A_ijk)^2/(n Sxx Syy): r = +-1 exactly when every
 * triangle is flat, that is when the points lie on a line.
 */
export function trianglesExact(xs, ys) {
  const X = commonScale(xs).whole;
  const Y = commonScale(ys).whole;
  const n = X.length;
  const N = BigInt(n);
  let SX = BIG_ZERO;
  let SY = BIG_ZERO;
  let SXX = BIG_ZERO;
  let SYY = BIG_ZERO;
  let SXY = BIG_ZERO;
  for (let i = 0; i < n; i++) {
    SX += X[i];
    SY += Y[i];
    SXX += X[i] * X[i];
    SYY += Y[i] * Y[i];
    SXY += X[i] * Y[i];
  }
  const A = N * SXX - SX * SX;
  const B = N * SYY - SY * SY;
  const C = N * SXY - SX * SY;
  let triangles = BIG_ZERO;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const ax = X[j] - X[i];
      const ay = Y[j] - Y[i];
      for (let k = j + 1; k < n; k++) {
        const D = ax * (Y[k] - Y[i]) - (X[k] - X[i]) * ay;
        triangles += D * D;
      }
    }
  }
  const U = X.map((v) => N * v - SX);
  const V = Y.map((v) => N * v - SY);
  let centroid = BIG_ZERO;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const E = U[i] * V[j] - U[j] * V[i];
      centroid += E * E;
    }
  }
  const gap = A * B - C * C;
  return {
    n,
    count: (n * (n - 1) * (n - 2)) / 6,
    A,
    B,
    C,
    gap,
    triangles,
    centroid,
    cauchyBinet: N * triangles === gap,
    centred: centroid === N * N * gap,
    oneMinusR2: A * B === BIG_ZERO ? null : fraction(gap, A * B),
  };
}

/**
 * The triangles of the points for the drawing of 1.9: all the triples (i,
 * j, k), or the pairs (i, j) with the centroid G; with the sum of (2 A)^2
 * over all of them (for the triples 1 - r^2 = sum/(n Sxx Syy), for the
 * centroid sum/(Sxx Syy)), and at most `limit` of them in the list, the
 * largest (beyond some thousands the drawing would only be a blur).
 */
export function triangleList(xs, ys, { centroid = false, limit = 2300 } = {}) {
  const n = xs.length;
  const all = [];
  const total = accumulator();
  if (centroid) {
    const gx = sum(xs) / n;
    const gy = sum(ys) / n;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const D = (xs[i] - gx) * (ys[j] - gy) - (xs[j] - gx) * (ys[i] - gy);
        total.add(D * D);
        all.push({ i, j, k: -1, area: Math.abs(D) / 2 });
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const ax = xs[j] - xs[i];
        const ay = ys[j] - ys[i];
        for (let k = j + 1; k < n; k++) {
          const D = ax * (ys[k] - ys[i]) - (xs[k] - xs[i]) * ay;
          total.add(D * D);
          all.push({ i, j, k, area: Math.abs(D) / 2 });
        }
      }
    }
  }
  const count = all.length;
  const list = count > limit ? all.sort((a, b) => b.area - a.area).slice(0, limit) : all;
  let largest = null;
  for (const t of list) if (!largest || t.area > largest.area) largest = t;
  return { list, sum: total.value(), count, largest };
}

// --- La legge di r quando X e Y sono indipendenti -------------------------------------

/** The sizes n of the law of r in 1.9 (n = 4 is the one where r is uniform), the repetitions and the bars of the histogram. */
export const R_SIZES = Object.freeze([4, 5, 10, 30]);
export const R_SIZE_DEFAULT = 4;
export const R_REPLICAS = 2000;
export const R_BINS = 40;

/** The density of r for n independent normal pairs (Fisher, 1915): (1 - r^2)^((n - 4)/2)/B(1/2, (n - 2)/2) on (-1, 1); for n = 4 it is 1/2, uniform. */
export function rDensity(r, n) {
  if (!(r > -1 && r < 1)) return 0;
  const lnB = logGamma(0.5) + logGamma((n - 2) / 2) - logGamma((n - 1) / 2);
  return Math.exp(((n - 4) / 2) * Math.log1p(-r * r) - lnB);
}

/** P(R <= r) for the same law: (1 + R)/2 is Beta(n/2 - 1, n/2 - 1), the same as Student's t = r sqrt(n - 2)/sqrt(1 - r^2) on n - 2 degrees of freedom. */
export const rCdf = (r, n) => (r <= -1 ? 0 : r >= 1 ? 1 : betaIncomplete((1 + r) / 2, n / 2 - 1, n / 2 - 1));

/** Pearson's r in two passes, without the rest of bivariate: the thousands of repetitions of 1.9. */
function plainR(xs, ys) {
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
  return sxy / Math.sqrt(sxx * syy);
}

/** R values of r for n independent normal pairs: repetition j draws from the stream 'null-r', x_1 to x_n first, then y_1 to y_n. */
export function nullCorrelations(n = R_SIZE_DEFAULT, R = R_REPLICAS, seed = DEFAULT_SEED) {
  const out = new Float64Array(R);
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  for (let j = 0; j < R; j++) {
    const z = normalSampler(generator(seed, 'null-r', j));
    for (let i = 0; i < n; i++) xs[i] = z();
    for (let i = 0; i < n; i++) ys[i] = z();
    out[j] = plainR(xs, ys);
  }
  return out;
}

/** The law of r under independence, simulated and exact: the values, their mean and variance (0 and 1/(n - 1) in theory) and the KS test against rCdf. */
export function rLaw(n = R_SIZE_DEFAULT, R = R_REPLICAS, seed = DEFAULT_SEED) {
  const rs = nullCorrelations(n, R, seed);
  const mean = sum(rs) / R;
  const dev = accumulator();
  for (let j = 0; j < R; j++) dev.add((rs[j] - mean) ** 2);
  return { n, R, rs, mean, variance: dev.value() / (R - 1), theoryVariance: 1 / (n - 1), ks: ksAgainst(rs, (r) => rCdf(r, n)) };
}

// --- Young, le sfere di l^p, le medie di potenza, il rapporto di Hölder ----------------

/** The exponents p of 1.10 and of its two boxes, in the order of the slider (infinity is the largest coordinate), and the one they open on. */
export const HOLDER_PS = Object.freeze([1, 1.25, 1.5, 2, 3, 4, 8, Infinity]);
export const HOLDER_P_DEFAULT = 3;

/** Young's inequality for a, b >= 0: a b <= a^p/p + b^q/q, equal when b = a^(p - 1); the two sides and the gap. For p = 1 (q = infinity) the bound is a when b <= 1, for p = infinity it is b when a <= 1. */
export function young(a, b, p) {
  const q = conjugate(p);
  let left;
  let right;
  if (p === 1) {
    left = a;
    right = b <= 1 ? 0 : Infinity;
  } else if (p === Infinity) {
    left = a <= 1 ? 0 : Infinity;
    right = b;
  } else {
    left = a ** p / p;
    right = b ** q / q;
  }
  return { p, q, a, b, product: a * b, left, right, bound: left + right, gap: left + right - a * b, curve: p === 1 ? 1 : p === Infinity ? null : a ** (p - 1) };
}

/** Points of the unit sphere of l^p in the plane, ||(x, y)||_p = 1: every direction of a degree, the corners of l^1 and l^infinity included. */
export function unitSphere(p, steps = 360) {
  const out = [];
  for (let k = 0; k <= steps; k++) {
    const angle = (2 * Math.PI * k) / steps;
    const u = [Math.cos(angle), Math.sin(angle)];
    const r = pNorm(u, p);
    out.push([u[0] / r, u[1] / r]);
  }
  return out;
}

/** The columns of the power means of 1.10, bytes and durations in logarithms, and the exponents of the chart (from 1/4 to 64, four per octave). */
export const MEAN_COLUMNS = Object.freeze(['duration', 'src_bytes', 'count', 'same_srv_rate']);
const LOG_COLUMNS = Object.freeze(['duration', 'src_bytes', 'dst_bytes']);
export const MEAN_PS = Object.freeze(Array.from({ length: 33 }, (_, k) => 2 ** ((k - 8) / 4)));

/** A column of NSL-KDD as the inequalities of 1.10 use it: log10(1 + v) for bytes and durations, the value itself for the others. */
export function inequalityColumn(name) {
  const raw = nslColumn(name);
  return LOG_COLUMNS.includes(name) ? Float64Array.from(raw, (v) => Math.log10(1 + v)) : raw;
}

/** The distinct values of a column with how many times each appears: the sums of 1.10 run on them. */
function distinctWeighted(values) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  const xs = Float64Array.from(counts.keys());
  return { xs, weights: Float64Array.from(xs, (v) => counts.get(v)) };
}

/**
 * Lyapunov's inequality as power means: for every column of MEAN_COLUMNS,
 * M_p/M_infinity at every p of MEAN_PS (a curve that never goes down) and
 * at the p of the table (1, 2, 4, 16, infinity).
 */
export function powerMeanCurves() {
  return MEAN_COLUMNS.map((name) => {
    const { xs, weights } = distinctWeighted(inequalityColumn(name));
    const top = pNorm(xs, Infinity);
    const zeros = weights[xs.indexOf(0)] || 0;
    return {
      name,
      max: top,
      zeros: zeros / sum(weights),
      ratios: MEAN_PS.map((p) => powerMean(xs, p, weights) / top),
      table: [1, 2, 4, 16].map((p) => powerMean(xs, p, weights)),
    };
  });
}

/** The pair of the chart of Hölder's ratio in 1.10: the bytes sent and received, in logarithms, as two vectors of 22,544 coordinates. */
export const HOLDER_PAIR = Object.freeze(['src_bytes', 'dst_bytes']);

/** The values theta = 1/p of the chart: every hundredth, and the theta of the partners, 1/p0 for p0 = 8, 4, 3, 2, 1.5, 1.25. */
export const PARTNER_PS = Object.freeze([8, 4, 3, 2, 1.5, 1.25]);
export const THETAS = Object.freeze(Array.from(new Set([...Array.from({ length: 101 }, (_, k) => k / 100), ...PARTNER_PS.map((p) => 1 / p)])).sort((a, b) => a - b));
export const thetaP = (theta) => (theta === 0 ? Infinity : 1 / theta);

/** The exponents of the table of 1.10. */
export const HOLDER_TABLE_PS = Object.freeze([1, 1.5, 2, 3, 4, Infinity]);

let holderPairCache = null;

/** The pair x, y of HOLDER_PAIR as distinct pairs with their weights. */
export function holderPair() {
  if (holderPairCache) return holderPairCache;
  const g = groupPoints(inequalityColumn(HOLDER_PAIR[0]), inequalityColumn(HOLDER_PAIR[1]));
  holderPairCache = { xs: g.xs, ys: g.ys, weights: Float64Array.from(g.weights) };
  return holderPairCache;
}

/** The partner of x for p0: y = (x/max x)^(p0 - 1) where x > 0, the vector for which Hölder with p = p0 is an equality. */
export function partnerOf(xs, p0) {
  const top = pNorm(xs, Infinity);
  return Float64Array.from(xs, (v) => (v > 0 ? (v / top) ** (p0 - 1) : 0));
}

/**
 * Hölder's ratio |x.y|/(||x||_p ||y||_q) at every theta = 1/p of THETAS,
 * for the pair of NSL-KDD and for the partner of p0 (which touches 1 at
 * theta = 1/p0); log ||x||_(1/theta) is convex in theta, so the ratio is
 * log-concave: one peak, no dips.
 */
const holderCurveCache = new Map();

export function holderCurves(p0 = HOLDER_P_DEFAULT) {
  if (holderCurveCache.has(p0)) return holderCurveCache.get(p0);
  const { xs, ys, weights } = holderPair();
  if (!holderCurveCache.has('data')) holderCurveCache.set('data', THETAS.map((theta) => holderSides(xs, ys, thetaP(theta), weights).ratio));
  const partner = partnerOf(xs, p0);
  const out = { p0, data: holderCurveCache.get('data'), partner: THETAS.map((theta) => holderSides(xs, partner, thetaP(theta), weights).ratio) };
  holderCurveCache.set(p0, out);
  return out;
}

/** The rows of the table of 1.10: for every p, the two sides of Hölder and of Minkowski on the pair of NSL-KDD. */
export function holderRows() {
  const { xs, ys, weights } = holderPair();
  const both = Float64Array.from(xs, (v, i) => v + ys[i]);
  return HOLDER_TABLE_PS.map((p) => {
    const h = holderSides(xs, ys, p, weights);
    return { ...h, theta: p === Infinity ? 0 : 1 / p, sumNorm: pNorm(both, p, weights), normXp: pNorm(xs, p, weights), normYp: pNorm(ys, p, weights) };
  });
}

// --- L'attacco peggiore a un rivelatore lineare --------------------------------------

/** The columns of the two detectors of the last box: two that a plane can show, and all fourteen. */
export const DETECTOR_PAIR = Object.freeze(['dst_bytes', 'dst_host_srv_count']);

/** The norms of the attacker's budget (p of ||delta||_p <= eps), the sizes eps of the chart and the setting the box opens on. */
export const ATTACK_PS = Object.freeze([Infinity, 2, 1]);
export const ATTACK_EPS = Object.freeze(Array.from({ length: 61 }, (_, i) => i / 20));
export const ATTACK_DEFAULT = Object.freeze({ p: Infinity, eps: 1 });

const detectorCache = new Map();

/**
 * A linear detector of attacks on NSL-KDD, as simple as the inequality
 * needs: the columns (bytes and durations in logarithms) standardized, z =
 * (v - mean)/sd with the sd of the population; least squares of the label
 * (1 attack, 0 normal) on (1, z) by Householder's QR; the alarm when s(z) =
 * b + w.z > 0, with b = beta_0 - 1/2 (the fitted value above one half).
 */
export function linearDetector(columns = DETECTOR_PAIR) {
  const key = columns.join(',');
  if (detectorCache.has(key)) return detectorCache.get(key);
  const classes = nslClasses();
  const n = classes.length;
  const label = Uint8Array.from(classes, (c) => (c === 0 ? 0 : 1));
  const features = columns.map((name) => {
    const v = inequalityColumn(name);
    const mean = sum(v) / n;
    const dev = accumulator();
    for (let i = 0; i < n; i++) dev.add((v[i] - mean) ** 2);
    const sd = Math.sqrt(dev.value() / n);
    return { name, mean, sd, z: Float64Array.from(v, (u) => (u - mean) / sd) };
  });
  const solved = householderSolve([new Float64Array(n).fill(1), ...features.map((f) => f.z)], Float64Array.from(label));
  if (!solved) fail('the columns of the detector are not independent');
  const b = solved.beta[0] - 0.5;
  const w = Float64Array.from(solved.beta.subarray(1));
  const scores = new Float64Array(n);
  let detected = 0;
  let falseAlarms = 0;
  let attacks = 0;
  for (let i = 0; i < n; i++) {
    let s = b;
    for (let k = 0; k < w.length; k++) s += w[k] * features[k].z[i];
    scores[i] = s;
    attacks += label[i];
    if (s > 0 && label[i]) detected += 1;
    if (s > 0 && !label[i]) falseAlarms += 1;
  }
  const out = {
    columns: columns.slice(),
    features,
    b,
    w,
    scores,
    label,
    n,
    attacks,
    detected,
    falseAlarms,
    accuracy: (detected + (n - attacks - falseAlarms)) / n,
  };
  detectorCache.set(key, out);
  return out;
}

/** The detector on all the columns of NSL-KDD. */
export const fullDetector = () => linearDetector(NSL_VARIABLES);

/**
 * The worst move of an attacker who may change a record by delta with
 * ||delta||_p <= eps, against s(z) = b + w.z: delta* = -eps y*, y* the
 * vector of the unit sphere of l^p that meets w best (dualVector(w, q), q
 * conjugate to p), so s drops by exactly eps ||w||_q, and by Hölder no
 * delta of that size lowers it more. p = infinity is the fast gradient sign
 * (every coordinate by eps, against the sign of its weight), p = 1 moves
 * only the coordinate of the largest |w_k|.
 */
export function worstAttack(w, p, eps) {
  const q = conjugate(p);
  const u = dualVector(w, q);
  const normW = pNorm(w, q);
  return { p, q, normW, delta: Float64Array.from(u, (v) => -eps * v), drop: eps * normW };
}

/** The median of a sorted list, as NumPy's: the mean of the two middle values when they are an even number. */
const sortedMedian = (s) => (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2);

/** How many values of a sorted list are <= v. */
function countAtMost(sorted, v) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * The detected attacks against the attacker of norm p: the l^p distance of
 * each from the threshold, s(z)/||w||_q (sorted), its median, and the
 * share that a move of size eps carries below the threshold (distance <=
 * eps) at every eps of the list.
 */
export function evasion(detector, p, epsList = ATTACK_EPS) {
  const normW = pNorm(detector.w, conjugate(p));
  const d = [];
  for (let i = 0; i < detector.n; i++) if (detector.label[i] && detector.scores[i] > 0) d.push(detector.scores[i] / normW);
  const distances = Float64Array.from(d).sort();
  return { p, normW, distances, median: sortedMedian(distances), shares: epsList.map((e) => countAtMost(distances, e) / distances.length), at: (e) => countAtMost(distances, e) / distances.length };
}

/** The record the box opens on: the detected attack of the pair whose l^infinity distance from the threshold is the median one. */
export function attackStart() {
  const det = linearDetector(DETECTOR_PAIR);
  const e = evasion(det, Infinity);
  const target = e.median;
  const normW = e.normW;
  let best = -1;
  for (let i = 0; i < det.n; i++) {
    if (!det.label[i] || !(det.scores[i] > 0)) continue;
    if (best < 0 || Math.abs(det.scores[i] / normW - target) < Math.abs(det.scores[best] / normW - target)) best = i;
  }
  return { index: best, z: det.features.map((f) => f.z[best]) };
}

// ---------------------------------------------------------------------------
// 5. I dati dell'Esercizio 2: NSL-KDD, Anscombe, Galton, il campione simulato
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

/**
 * The simulated dataset of Exercise 2: n points with x uniform on [shift -
 * 1, shift + 1] (stream 'sample', repetition `draw`) and y = 1 + x/2 + c
 * x^2 + sigma Z, Z standard normal. With shift = 0 the x lie symmetric
 * around the vertex of c x^2 and the line misses the curvature entirely;
 * moved away from 0, x^2 grows almost linearly with x on the data, and the
 * line catches most of it.
 */
export const SIM_SIZES = Object.freeze([10, 20, 50, 100, 200, 500, 1000]);
export const CURVATURES = Object.freeze(Array.from({ length: 41 }, (_, i) => Math.round((i / 10 - 2) * 10) / 10));
export const NOISES = Object.freeze([0, 0.1, 0.25, 0.5, 1, 2]);
export const SHIFTS = Object.freeze([0, 0.25, 0.5, 1, 1.5, 2, 3]);
export const SIM_DEFAULT = Object.freeze({ n: 100, c: 1, sigma: 0.5, shift: 0 });

export function quadraticSample(n = SIM_DEFAULT.n, c = SIM_DEFAULT.c, sigma = SIM_DEFAULT.sigma, shift = SIM_DEFAULT.shift, seed = DEFAULT_SEED, draw = 0) {
  const next = generator(seed, 'sample', draw);
  const z = normalSampler(generator(seed, 'noise', draw));
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const x = shift - 1 + 2 * uniform53(next);
    xs[i] = x;
    ys[i] = 1 + 0.5 * x + c * x * x + sigma * z();
  }
  return { xs, ys };
}

/** The datasets of the page: the simulated sample, the reader's points, a pair of NSL-KDD, the four sets of Anscombe, Galton. */
export const SOURCES = Object.freeze(['simulated', 'yours', 'nslkdd', 'anscombe', 'galton']);

/** The points the reader starts from: set II of Anscombe, the one that lies on a parabola, to move with the mouse or a finger. */
export const START_POINTS = Object.freeze({ xs: ANSCOMBE.x[1], ys: ANSCOMBE.y[1] });

/**
 * The points of a dataset of the page, from its description:
 *   { source: 'simulated', n, c, sigma, shift, seed, draw }
 *   { source: 'yours', xs, ys }
 *   { source: 'nslkdd', x, y, cls, transform }
 *   { source: 'anscombe', set }   (0 to 3)
 *   { source: 'galton' }
 */
export function datasetPoints(choice) {
  switch (choice.source) {
    case 'simulated':
      return quadraticSample(choice.n, choice.c, choice.sigma, choice.shift, choice.seed ?? DEFAULT_SEED, choice.draw ?? 0);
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
// 6. La retta e la parabola: somme compensate, la retta di Homework #8, i polinomi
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
 *   errors and the 95% intervals of slope and intercept.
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
  return out;
}

// --- La parabola, e i polinomi di grado qualsiasi ------------------------------------------------

/** How many different values a list holds: a polynomial of degree d needs at least d + 1. */
export function distinctCount(values) {
  return new Set(Array.from(values)).size;
}

/** Binomial coefficients C(j, m) for j up to 12, as numbers. */
const BINOMIAL = (() => {
  const t = [];
  for (let j = 0; j <= 12; j++) {
    t.push([]);
    for (let m = 0; m <= j; m++) t[j].push(m === 0 || m === j ? 1 : t[j - 1][m - 1] + t[j - 1][m]);
  }
  return t;
})();

/**
 * Least squares by Householder's QR (Golub, 1965) on a matrix given by its
 * columns: X = Q R, with Q orthogonal and R upper triangular, so ||y - X
 * b||^2 = ||Q'y - R b||^2 and the minimum comes from R b = (Q'y) on the
 * first p rows, by back substitution, without ever forming X'X. Returns
 * null when a column is a combination of the previous ones (|R_jj| tiny
 * against the column): the coefficients are then not unique.
 */
export function householderSolve(columns, ys) {
  const p = columns.length;
  const n = ys.length;
  const A = columns.map((c) => Float64Array.from(c));
  const z = Float64Array.from(ys);
  const R = Array.from({ length: p }, () => new Float64Array(p));
  for (let j = 0; j < p; j++) {
    const col = A[j];
    let norm = 0;
    for (let i = j; i < n; i++) norm += col[i] * col[i];
    norm = Math.sqrt(norm);
    let full = 0;
    for (let i = 0; i < n; i++) full += col[i] * col[i];
    if (!(norm > 1e-12 * Math.sqrt(full)) || norm === 0) return null;
    const alpha = col[j] > 0 ? -norm : norm;
    // v = col[j..] - alpha e1, stored in place; the reflection is I - 2 v v'/(v'v)
    const v = col.slice(j);
    v[0] -= alpha;
    let vv = 0;
    for (let i = 0; i < v.length; i++) vv += v[i] * v[i];
    const reflect = (target) => {
      let dot = 0;
      for (let i = 0; i < v.length; i++) dot += v[i] * target[j + i];
      const f = (2 * dot) / vv;
      for (let i = 0; i < v.length; i++) target[j + i] -= f * v[i];
    };
    for (let k = j; k < p; k++) reflect(A[k]);
    reflect(z);
    for (let k = 0; k <= j; k++) R[k][j] = A[j][k];
  }
  const beta = new Float64Array(p);
  for (let k = p - 1; k >= 0; k--) {
    let s = z[k];
    for (let m = k + 1; m < p; m++) s -= R[k][m] * beta[m];
    beta[k] = s / R[k][k];
  }
  // (R'R)^-1 = R^-1 R^-T: the covariance of the coefficients up to the factor s^2
  const Rinv = Array.from({ length: p }, () => new Float64Array(p));
  for (let k = 0; k < p; k++) {
    Rinv[k][k] = 1 / R[k][k];
    for (let i = k - 1; i >= 0; i--) {
      let s = 0;
      for (let m = i + 1; m <= k; m++) s += R[i][m] * Rinv[m][k];
      Rinv[i][k] = -s / R[i][i];
    }
  }
  const inverse = Array.from({ length: p }, (_, i) => Float64Array.from({ length: p }, (__, k) => {
    let s = 0;
    for (let m = Math.max(i, k); m < p; m++) s += Rinv[i][m] * Rinv[k][m];
    return s;
  }));
  return { beta, R, inverse };
}

/**
 * The polynomial of degree d that fits (x, y) by least squares. The work
 * is done on u = (x - c)/s, c the mean and s the standard deviation of x
 * (the Vandermonde matrix of x itself is badly conditioned: section 2.7),
 * by Householder's QR; the coefficients are then brought back to powers of
 * x, coef[m] = sum_{j >= m} beta_j C(j, m) (-c)^(j - m)/s^j, with their
 * covariance. The fitted values and the residuals come from the u side.
 * null when x has fewer than d + 1 distinct values.
 */
export function polyFit(xs, ys, degree) {
  const n = xs.length;
  const p = degree + 1;
  if (n !== ys.length) fail('x and y must have the same length');
  if (degree < 0 || degree > 12) fail('the degree must lie between 0 and 12');
  if (n < p || distinctCount(xs) < p) return null;
  const c = sum(xs) / n;
  let ssx = 0;
  for (let i = 0; i < n; i++) ssx += (xs[i] - c) ** 2;
  const s = Math.sqrt(ssx / Math.max(1, n - 1)) || 1;
  const us = Float64Array.from(xs, (x) => (x - c) / s);
  const columns = [];
  for (let j = 0; j < p; j++) columns.push(Float64Array.from(us, (u) => u ** j));
  const solved = householderSolve(columns, ys);
  if (!solved) return null;
  const { beta, inverse } = solved;
  const fitted = new Float64Array(n);
  const residuals = new Float64Array(n);
  const sse = accumulator();
  for (let i = 0; i < n; i++) {
    let v = beta[p - 1];
    for (let j = p - 2; j >= 0; j--) v = v * us[i] + beta[j];
    fitted[i] = v;
    residuals[i] = ys[i] - v;
    sse.add(residuals[i] * residuals[i]);
  }
  const meanY = sum(ys) / n;
  const sst = accumulator();
  for (let i = 0; i < n; i++) sst.add((ys[i] - meanY) ** 2);
  const SSE = Math.max(0, sse.value());
  const SST = sst.value();
  // the change of basis from powers of u to powers of x: coef = T beta
  const T = Array.from({ length: p }, () => new Float64Array(p));
  for (let j = 0; j < p; j++) for (let m = 0; m <= j; m++) T[m][j] = (BINOMIAL[j][m] * (-c) ** (j - m)) / s ** j;
  const coef = Float64Array.from({ length: p }, (_, m) => {
    let v = 0;
    for (let j = m; j < p; j++) v += T[m][j] * beta[j];
    return v;
  });
  const df = n - p;
  const s2 = df > 0 ? SSE / df : NaN;
  const covU = inverse.map((row) => Float64Array.from(row, (v) => v * s2));
  const cov = Array.from({ length: p }, (_, a) => Float64Array.from({ length: p }, (__, b) => {
    let v = 0;
    for (let i = 0; i < p; i++) for (let k = 0; k < p; k++) v += T[a][i] * covU[i][k] * T[b][k];
    return v;
  }));
  const se = Float64Array.from(cov, (row, m) => Math.sqrt(Math.max(0, row[m])));
  const r2 = SST > 0 ? 1 - SSE / SST : NaN;
  return {
    degree,
    p,
    n,
    centre: c,
    scale: s,
    betaU: beta,
    coef,
    cov,
    se,
    t: Float64Array.from(coef, (v, m) => v / se[m]),
    fitted,
    residuals,
    sse: SSE,
    sst: SST,
    ssr: SST - SSE,
    r2,
    adjR2: df > 0 ? 1 - ((1 - r2) * (n - 1)) / df : NaN,
    df,
    s2,
    s: Math.sqrt(s2),
    aic: n * Math.log(SSE / n) + 2 * p,
    bic: n * Math.log(SSE / n) + p * Math.log(n),
    at: (x) => {
      const u = (x - c) / s;
      let v = beta[p - 1];
      for (let j = p - 2; j >= 0; j--) v = v * u + beta[j];
      return v;
    },
  };
}

/** Pearson's r of two lists, in two passes. */
export function pearson(xs, ys) {
  const m = bivariate(xs, ys);
  return m.r;
}

/**
 * The discrete orthogonal polynomials of the x of the data (Forsythe,
 * 1957): p0 = 1, p1 = x - a1, p_(k+1) = (x - a_(k+1)) p_k - b_k p_(k-1),
 * with a_(k+1) = sum x p_k^2/sum p_k^2 and b_k = sum p_k^2/sum p_(k-1)^2.
 * On the data they are orthogonal, so y projects on each one apart:
 * alpha_k = sum y p_k/sum p_k^2, and the shares alpha_k^2 sum p_k^2/SST
 * add up to R^2 degree by degree. The first is r^2 (p1 is x centred).
 */
export function orthogonalPolynomials(xs, ys, degree = 2) {
  const n = xs.length;
  const P = [new Float64Array(n).fill(1)];
  const a = [0];
  const b = [0];
  const norms = [n];
  for (let k = 0; k < degree; k++) {
    const pk = P[k];
    let sx = 0;
    for (let i = 0; i < n; i++) sx += xs[i] * pk[i] * pk[i];
    const ak = sx / norms[k];
    const bk = k > 0 ? norms[k] / norms[k - 1] : 0;
    const next = new Float64Array(n);
    for (let i = 0; i < n; i++) next[i] = (xs[i] - ak) * pk[i] - (k > 0 ? bk * P[k - 1][i] : 0);
    let nn = 0;
    for (let i = 0; i < n; i++) nn += next[i] * next[i];
    a.push(ak);
    b.push(bk);
    P.push(next);
    norms.push(nn);
  }
  const meanY = sum(ys) / n;
  let sst = 0;
  for (let i = 0; i < n; i++) sst += (ys[i] - meanY) ** 2;
  const alpha = P.map((pk, k) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += ys[i] * pk[i];
    return norms[k] > 0 ? s / norms[k] : 0;
  });
  const shares = alpha.map((v, k) => (k === 0 || !(norms[k] > 1e-300) ? 0 : (v * v * norms[k]) / sst));
  // p_k at any x, by the same recurrence
  const value = (k, x) => {
    let prev = 1;
    if (k === 0) return prev;
    let cur = x - a[1];
    for (let j = 1; j < k; j++) {
      const nxt = (x - a[j + 1]) * cur - b[j + 1] * prev;
      prev = cur;
      cur = nxt;
    }
    return cur;
  };
  return { a, b, norms, alpha, shares, value, sst };
}

/**
 * Everything Exercise 2 says about a dataset: the line (bivariate) and
 * the parabola y = a + b x + c x^2; R^2 of both; the partial correlation of
 * y and x^2 given x, from the residuals of y and of x^2 on (1, x); the
 * decomposition R^2 = r^2 + (1 - r^2) rho_partial^2 (the share p2 adds);
 * corr(y, y hat)^2, which is R^2 again; the F test of c = 0 (the same as t
 * of c, squared); adjusted R^2 of both. With fewer than three distinct x
 * the parabola is not unique (parabola: null) and R^2 = r^2.
 */
export function quadraticModel(xs, ys) {
  const m = bivariate(xs, ys);
  const n = xs.length;
  const line = polyFit(xs, ys, 1);
  const parabola = m.constantX ? null : polyFit(xs, ys, 2);
  const out = { n, m, line, parabola, identifiable: !!parabola, distinct: distinctCount(xs), r2: m.r2 ?? null };
  if (!line || m.r === null) return { ...out, R2: null };
  if (!parabola) return { ...out, R2: line.r2, gap: 0, partial: null };
  const squares = Float64Array.from(xs, (x) => x * x);
  const onX = polyFit(xs, squares, 1);
  const w = onX.residuals;
  const e = line.residuals;
  let ew = 0;
  let ee = 0;
  let wwSum = 0;
  for (let i = 0; i < n; i++) {
    ew += e[i] * w[i];
    ee += e[i] * e[i];
    wwSum += w[i] * w[i];
  }
  const partial = ee > 0 && wwSum > 0 ? ew / Math.sqrt(ee * wwSum) : 0;
  const R2 = parabola.r2;
  const fitCorr = pearson(ys, parabola.fitted);
  const df = n - 3;
  const F = df > 0 && parabola.sse > 0 ? (line.sse - parabola.sse) / (parabola.sse / df) : Infinity;
  const tc = parabola.t[2];
  const test = df > 0 ? studentTwoSided(tc, df) : { p: NaN, log10p: NaN };
  const [a, b, c] = parabola.coef;
  return {
    ...out,
    R2,
    gap: R2 - m.r2,
    partial,
    decomposition: m.r2 + (1 - m.r2) * partial * partial,
    fitCorr2: fitCorr * fitCorr,
    xSquareR2: (() => {
      const r = pearson(squares, ys);
      return r === null ? null : r * r;
    })(),
    corrXX2: pearson(xs, squares),
    F,
    df,
    tc,
    pF: test.p,
    log10pF: test.log10p,
    adjLine: line.adjR2,
    adjParabola: parabola.adjR2,
    coef: { a, b, c },
    vertex: c !== 0 ? -b / (2 * c) : null,
    orthogonal: orthogonalPolynomials(xs, ys, 2),
  };
}

/** The two parabolas of a dataset, as the two lines of Homework #8: y on x, and x on y (x = a' + b' y + c' y^2). */
export function twoParabolas(xs, ys) {
  return { yx: quadraticModel(xs, ys), xy: quadraticModel(ys, xs) };
}

/** The largest degree of the table of degrees. */
export const DEGREE_MAX = 10;

/**
 * The polynomials of degree 1 to D (D at most DEGREE_MAX, and below the
 * number of distinct x): R^2, adjusted R^2, the residual standard
 * deviation, the F test of each degree against the one before, AIC and
 * BIC. R^2 never goes down; with n distinct x the degree n - 1 passes
 * through every point and R^2 = 1.
 */
export function degreeTable(xs, ys, maxDegree = DEGREE_MAX) {
  const n = xs.length;
  const D = Math.min(maxDegree, distinctCount(xs) - 1, n - 1);
  const rows = [];
  let previous = null;
  for (let d = 1; d <= D; d++) {
    const fit = polyFit(xs, ys, d);
    if (!fit) break;
    const row = { degree: d, fit, r2: fit.r2, adjR2: fit.adjR2, s: fit.s, aic: fit.aic, bic: fit.bic, F: null, p: null, log10p: null };
    if (previous && fit.df > 0) {
      const F = fit.sse > 0 ? (previous.sse - fit.sse) / (fit.sse / fit.df) : Infinity;
      const test = fTest(F, 1, fit.df);
      Object.assign(row, { F, p: test.p, log10p: test.log10p });
    }
    rows.push(row);
    previous = fit;
  }
  return rows;
}

/** The eigenvalues of a symmetric 3x3 matrix (or any order) by Jacobi's rotations: the largest over the smallest is the condition number in the 2-norm. */
export function symmetricEigenvalues(M) {
  const n = M.length;
  const a = M.map((row) => Float64Array.from(row));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
      }
    }
  }
  return Array.from({ length: n }, (_, i) => a[i][i]).sort((u, v) => u - v);
}

/** X'X of the columns 1, f(x), f(x)^2 for the values given. */
function gram(columns) {
  return columns.map((u) => columns.map((v) => {
    let s = 0;
    for (let i = 0; i < u.length; i++) s += u[i] * v[i];
    return s;
  }));
}

/**
 * The condition numbers of the normal equations of the parabola, X'X,
 * with X = [1, x, x^2] as given, with x centred, with x centred and scaled
 * (the basis of polyFit), and with the orthogonal polynomials (1 by
 * construction): the digits a solution of X'X b = X'y can lose are about
 * log10 of it.
 */
export function conditionNumbers(xs) {
  const n = xs.length;
  const c = sum(xs) / n;
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (xs[i] - c) ** 2;
  const s = Math.sqrt(ss / Math.max(1, n - 1)) || 1;
  const kappa = (f) => {
    const cols = [new Float64Array(n).fill(1), Float64Array.from(xs, f), Float64Array.from(xs, (x) => f(x) ** 2)];
    const e = symmetricEigenvalues(gram(cols));
    return e[0] > 0 ? e[e.length - 1] / e[0] : Infinity;
  };
  return { raw: kappa((x) => x), centred: kappa((x) => x - c), scaled: kappa((x) => (x - c) / s), orthogonal: 1 };
}

/**
 * The normal equations of the parabola solved as a textbook does it: the
 * sums of x^0..x^4 and of x^k y in floating point, then Gauss with partial
 * pivoting on X'X b = X'y. Right on paper; on a computer it squares the
 * condition number of the problem.
 */
export function normalEquationsParabola(xs, ys) {
  const n = xs.length;
  const S = new Float64Array(5);
  const T = new Float64Array(3);
  for (let i = 0; i < n; i++) {
    let v = 1;
    for (let k = 0; k < 5; k++) {
      S[k] += v;
      if (k < 3) T[k] += v * ys[i];
      v *= xs[i];
    }
  }
  const A = [
    [S[0], S[1], S[2], T[0]],
    [S[1], S[2], S[3], T[1]],
    [S[2], S[3], S[4], T[2]],
  ];
  for (let col = 0; col < 3; col++) {
    let piv = col;
    for (let r = col + 1; r < 3; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    [A[col], A[piv]] = [A[piv], A[col]];
    if (A[col][col] === 0) return null;
    for (let r = col + 1; r < 3; r++) {
      const f = A[r][col] / A[col][col];
      for (let k = col; k < 4; k++) A[r][k] -= f * A[col][k];
    }
  }
  const b = new Float64Array(3);
  for (let r = 2; r >= 0; r--) {
    let v = A[r][3];
    for (let k = r + 1; k < 3; k++) v -= A[r][k] * b[k];
    b[r] = v / A[r][r];
  }
  const meanY = sum(ys) / n;
  let sse = 0;
  let sst = 0;
  for (let i = 0; i < n; i++) {
    const e = ys[i] - (b[0] + b[1] * xs[i] + b[2] * xs[i] * xs[i]);
    sse += e * e;
    sst += (ys[i] - meanY) ** 2;
  }
  return { coef: b, r2: 1 - sse / sst };
}

/** Householder's QR on the raw columns 1, x, x^2 (no centring): stable, but the coefficients carry the conditioning of x itself. */
export function rawQrParabola(xs, ys) {
  const n = xs.length;
  const solved = householderSolve([new Float64Array(n).fill(1), Float64Array.from(xs), Float64Array.from(xs, (x) => x * x)], ys);
  if (!solved) return null;
  const b = solved.beta;
  const meanY = sum(ys) / n;
  let sse = 0;
  let sst = 0;
  for (let i = 0; i < n; i++) {
    const e = ys[i] - (b[0] + b[1] * xs[i] + b[2] * xs[i] * xs[i]);
    sse += e * e;
    sst += (ys[i] - meanY) ** 2;
  }
  return { coef: b, r2: 1 - sse / sst };
}

/** The offsets added to x in the numerical example of 2.7: Anscombe II moved far from 0, where x^4 grows huge. */
export const NUMERIC_OFFSETS = Object.freeze([0, 100, 1e4, 1e6, 1e8]);

/** Anscombe II with NUMERIC_OFFSETS[k] added to x: the three ways of computing R^2 of the parabola and the exact value. */
export function numericRow(k) {
  const { xs, ys } = anscombeSet(1);
  const shifted = xs.map((x) => x + NUMERIC_OFFSETS[k]);
  const exact = exactQuadratic(shifted, ys);
  const ne = normalEquationsParabola(shifted, ys);
  const qr = rawQrParabola(shifted, ys);
  const fit = polyFit(shifted, ys, 2);
  return { offset: NUMERIC_OFFSETS[k], normal: ne ? ne.r2 : NaN, rawQr: qr ? qr.r2 : NaN, centred: fit ? fit.r2 : NaN, exact: exact.ok ? exact.R2double : NaN, exactText: exact.ok ? exact.R2text : '', kappa: conditionNumbers(shifted) };
}

// ---------------------------------------------------------------------------
// 7. L'aritmetica esatta: R^2 e r^2 senza arrotondamenti
// ---------------------------------------------------------------------------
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



/** The distance between two doubles in units in the last place of the second: 0 when equal, 1 for neighbours. */
export function ulpDistance(a, b) {
  if (a === b) return 0;
  const e = b === 0 ? -1074 : Math.max(-1074, Math.floor(Math.log2(Math.abs(b))) - 52);
  return Math.abs(a - b) / 2 ** e;
}

/** a b - c d and the other small pieces of the exact arithmetic, on BigInt. */
const fr = (num, den = BIG_ONE) => fraction(num, den);
const frAdd = (a, b) => fraction(a.num * b.den + b.num * a.den, a.den * b.den);
const frSub = (a, b) => fraction(a.num * b.den - b.num * a.den, a.den * b.den);
const frMul = (a, b) => fraction(a.num * b.num, a.den * b.den);
const frDiv = (a, b) => fraction(a.num * b.den, a.den * b.num);
const frEqual = (a, b) => a.num === b.num && a.den === b.den;
const frCompare = (a, b) => {
  const d = a.num * b.den - b.num * a.den;
  return d > BIG_ZERO ? 1 : d < BIG_ZERO ? -1 : 0;
};

/** A fraction in [0, 1] (or any non-negative one) with `digits` exact decimals, truncated. */
function fractionText(f, digits = 30) {
  const negative = f.num < BIG_ZERO;
  const num = negative ? -f.num : f.num;
  const scale = BigInt(10) ** BigInt(digits);
  const v = (num * scale) / f.den;
  return `${negative ? '-' : ''}${v / scale}.${(v % scale).toString().padStart(digits, '0')}`;
}

/** The double nearest to a fraction: its first 40 significant digits, read back by Number. */
function fractionDouble(f) {
  if (f.num === BIG_ZERO) return 0;
  const negative = f.num < BIG_ZERO;
  const num = negative ? -f.num : f.num;
  const shift = Math.max(0, 40 - (num / f.den).toString().length);
  const v = (num * BigInt(10) ** BigInt(shift)) / f.den;
  return Number(`${negative ? '-' : ''}${v}e-${shift}`);
}

/** The determinant of a 3x3 matrix of BigInt. */
const det3 = (M) =>
  M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);

/** The adjugate (transposed cofactors) of a 3x3 matrix of BigInt: M adj(M) = det(M) I. */
function adjugate3(M) {
  const c = (r0, r1, c0, c1) => M[r0][c0] * M[r1][c1] - M[r0][c1] * M[r1][c0];
  return [
    [c(1, 2, 1, 2), -c(0, 2, 1, 2), c(0, 1, 1, 2)],
    [-c(1, 2, 0, 2), c(0, 2, 0, 2), -c(0, 1, 0, 2)],
    [c(1, 2, 0, 1), -c(0, 2, 0, 1), c(0, 1, 0, 1)],
  ];
}

/**
 * R^2 of the parabola and r^2 of the line without any rounding. Every value
 * is a fraction m 10^e (decimalParts), so the data become whole numbers
 * X_i, Y_i on two common scales, which changes neither R^2 nor r^2 (they
 * do not depend on the units). With the whole sums S_k = sum X^k (k = 0 to
 * 4), T_k = sum X^k Y (k = 0 to 2) and U = sum Y^2, the normal equations
 * are M b = v, M = [[S0, S1, S2], [S1, S2, S3], [S2, S3, S4]], v = (T0, T1,
 * T2), and by Cramer b = adj(M) v/det M. With c = adj(M) v and d = det M,
 * all whole numbers:
 *   SSE = U - b'v = (d U - c'v)/d,        SST = U - T0^2/n,
 *   R^2 = 1 - SSE/SST,                     r^2 = Dxy^2/(Dxx Dyy),
 *   corr(y, y hat)^2 = (b'v - T0^2/n)^2/(SST (b'M b - T0^2/n)),
 *   rho^2 = (e'w)^2/((e'e)(w'w)), e and w the residuals of y and of x^2 on (1, x),
 * and the three identities are checked digit by digit: corr(y, y hat)^2 =
 * R^2 (the normal equations hold exactly), R^2 >= r^2, and R^2 - r^2 = (1 -
 * r^2) rho^2. det M = 0 when x has fewer than three distinct values.
 */
export function exactQuadratic(xs, ys, digits = 30) {
  const X = commonScale(xs);
  const Y = commonScale(ys);
  const n = BigInt(xs.length);
  let S1 = BIG_ZERO;
  let S2 = BIG_ZERO;
  let S3 = BIG_ZERO;
  let S4 = BIG_ZERO;
  let T0 = BIG_ZERO;
  let T1 = BIG_ZERO;
  let T2 = BIG_ZERO;
  let U = BIG_ZERO;
  for (let i = 0; i < X.whole.length; i++) {
    const x = X.whole[i];
    const y = Y.whole[i];
    const x2 = x * x;
    S1 += x;
    S2 += x2;
    S3 += x2 * x;
    S4 += x2 * x2;
    T0 += y;
    T1 += x * y;
    T2 += x2 * y;
    U += y * y;
  }
  const M = [
    [n, S1, S2],
    [S1, S2, S3],
    [S2, S3, S4],
  ];
  const v = [T0, T1, T2];
  const d = det3(M);
  const dxx = n * S2 - S1 * S1;
  const dyy = n * U - T0 * T0;
  const dxy = n * T1 - S1 * T0;
  if (dxx === BIG_ZERO || dyy === BIG_ZERO) return { ok: false, reason: 'constant' };
  const r2 = fraction(dxy * dxy, dxx * dyy);
  const r2text = fractionText(r2, digits);
  if (d === BIG_ZERO) return { ok: false, reason: 'singular', r2, r2text, r2double: fractionDouble(r2) };
  const A = adjugate3(M);
  const c = A.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
  const cv = c[0] * v[0] + c[1] * v[1] + c[2] * v[2];
  const sse = fraction(d * U - cv, d);
  const sst = fraction(dyy, n);
  const R2 = frSub(fr(BIG_ONE), frDiv(sse, sst));
  // corr(y, y hat)^2 from the solution itself: b'v and b'M b with b = c/d
  const Mc = M.map((row) => row[0] * c[0] + row[1] * c[1] + row[2] * c[2]);
  const cMc = c[0] * Mc[0] + c[1] * Mc[1] + c[2] * Mc[2];
  const mean2 = fraction(T0 * T0, n);
  const ssrA = frSub(fraction(cv, d), mean2);
  const ssrB = frSub(fraction(cMc, d * d), mean2);
  const fitCorr2 = frDiv(frMul(ssrA, ssrA), frMul(sst, ssrB));
  // the partial correlation of y and x^2 given x, from the centred sums
  const Sxx = fraction(dxx, n);
  const Syy = sst;
  const Sxy = fraction(dxy, n);
  const Szz = fraction(n * S4 - S2 * S2, n);
  const Sxz = fraction(n * S3 - S1 * S2, n);
  const Szy = fraction(n * T2 - S2 * T0, n);
  const ee = frSub(Syy, frDiv(frMul(Sxy, Sxy), Sxx));
  const ww = frSub(Szz, frDiv(frMul(Sxz, Sxz), Sxx));
  const ew = frSub(Szy, frDiv(frMul(Sxz, Sxy), Sxx));
  const rho2 = ee.num === BIG_ZERO || ww.num === BIG_ZERO ? fr(BIG_ZERO) : frDiv(frMul(ew, ew), frMul(ee, ww));
  const decomposition = frAdd(r2, frMul(frSub(fr(BIG_ONE), r2), rho2));
  // the coefficients in the units of the data: b_k 10^(ey - k ex)
  const scaleOf = (k) => {
    const e = Y.e - k * X.e;
    return e >= 0 ? fraction(BigInt(10) ** BigInt(e), BIG_ONE) : fraction(BIG_ONE, BigInt(10) ** BigInt(-e));
  };
  const coef = c.map((ck, k) => frMul(fraction(ck, d), scaleOf(k)));
  return {
    ok: true,
    R2,
    r2,
    rho2,
    R2text: fractionText(R2, digits),
    r2text,
    R2double: fractionDouble(R2),
    r2double: fractionDouble(r2),
    gapDouble: fractionDouble(frSub(R2, r2)),
    rho2double: fractionDouble(rho2),
    coef,
    coefDouble: coef.map(fractionDouble),
    fitEqual: frEqual(fitCorr2, R2),
    atLeast: frCompare(R2, r2) >= 0,
    equalGap: frCompare(R2, r2) === 0,
    decompositionEqual: frEqual(decomposition, R2),
    digits: { num: R2.num.toString().length, den: R2.den.toString().length },
  };
}

// ---------------------------------------------------------------------------
// 8. Le leggi: gamma incompleta, chi quadrato, t di Student, F, normale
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
 * The regularized incomplete gamma functions P(a, x) and Q(a, x) = 1 -
 * P(a, x): the series for x < a + 1, Legendre's continued fraction (Lentz)
 * beyond, each where it converges fast; with ln P and ln Q, readable where
 * the numbers underflow. They give the distribution functions of the
 * Gamma, Poisson and chi-square laws.
 */
export function gammaRegularized(a, x) {
  if (!(x > 0)) return { P: 0, Q: 1, lnP: -Infinity, lnQ: 0 };
  const front = -x + a * Math.log(x) - logGamma(a);
  if (x < a + 1) {
    let term = 1 / a;
    let total = term;
    for (let k = 1; k < 100000; k++) {
      term *= x / (a + k);
      total += term;
      if (term < total * 1e-17) break;
    }
    const lnP = front + Math.log(total);
    const P = Math.exp(lnP);
    return { P, Q: 1 - P, lnP, lnQ: Math.log1p(-P) };
  }
  let b = x + 1 - a;
  let c = 1 / TINY;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 100000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < TINY) d = TINY;
    c = b + an / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  const lnQ = front + Math.log(h);
  const Q = Math.exp(lnQ);
  return { P: 1 - Q, Q, lnP: Math.log1p(-Q), lnQ };
}
export const gammaP = (a, x) => gammaRegularized(a, x).P;
export const gammaQ = (a, x) => gammaRegularized(a, x).Q;

/** P(chi^2_df <= x). */
export const chiSquareCdf = (x, df) => (x > 0 ? gammaP(df / 2, x / 2) : 0);

/** P(chi^2_df >= x), with its base-10 logarithm. */
export function chiSquareTest(x, df) {
  if (Number.isNaN(x)) return { p: NaN, log10p: NaN };
  if (!(x > 0)) return { p: 1, log10p: 0 };
  const g = gammaRegularized(df / 2, x / 2);
  return { p: g.Q, log10p: g.lnQ / Math.LN10 };
}

/**
 * P(F >= f) for Fisher's F with (d1, d2) degrees of freedom: I_x(d2/2,
 * d1/2) with x = d2/(d2 + d1 f), in logarithms where it is small, so the
 * p-value stays readable also below 10^-308.
 */
export function fTest(f, d1, d2) {
  if (Number.isNaN(f)) return { p: NaN, log10p: NaN };
  if (!Number.isFinite(f)) return { p: 0, log10p: -Infinity };
  if (!(f > 0)) return { p: 1, log10p: 0 };
  const x = d2 / (d2 + d1 * f);
  const a = d2 / 2;
  const b = d1 / 2;
  if (x < (a + 1) / (a + b + 2)) {
    const ln = logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * (Math.log(d1 * f) - Math.log(d2 + d1 * f)) + Math.log(betaFraction(x, a, b)) - Math.log(a);
    return { p: Math.exp(ln), log10p: ln / Math.LN10 };
  }
  const p = betaIncomplete(x, a, b);
  return { p, log10p: Math.log10(p) };
}

// ---------------------------------------------------------------------------
// 9. Il generatore: SplitMix64 e xoshiro128** (Vigna), come negli Homework #4-#8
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

/** The streams of the page: 'main' first (the one checked against Python), then one for every simulation, so that changing one leaves the others as they were. */
export const STREAMS = Object.freeze(['main', 'process', 'uniforms', 'grid', 'replicas', 'count-gaps', 'count-uniforms', 'count-grid', 'lilliefors', 'benign', 'attack', 'thin', 'super-r', 'thin-r', 'grid-r', 'live', 'sample', 'noise', 'null-r']);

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
// 10. I grafici: righe, istogrammi, il piano (punti, rette, parabole, gradini,
//    residui, poligoni, frecce); etichette sotto il puntatore e legende a pulsanti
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
function histTop({ bars, curve = null, fisher = null, dots = [], curves = [], yMax = null }) {
  if (yMax !== null && yMax !== undefined) return yMax;
  let top = 1e-12;
  for (const b of bars) top = Math.max(top, b.value);
  for (const c of [curve, fisher, ...dots.map((d) => d.points), ...curves.map((d) => d.points)]) if (c) for (const [, v] of c) top = Math.max(top, v);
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
 * simulation, as densities or frequencies), the exact density (`curve`,
 * points [x, y]), a second law (`fisher`, dashed), more curves (`curves`,
 * [{ points, color, dashed, part }]), dots (`dots`, [{ points, color,
 * part, radius }]: the probabilities of a discrete law) and a vertical line
 * at `marker`. `hidden` lists the parts the legend hides ('bars', 'curve',
 * 'fisher', 'marker' and the parts of curves and dots), which still count
 * for the axis.
 */
export function drawHistogram(canvas, { x0, x1, bars, curve = null, fisher = null, curves = [], dots = [], marker = null, yMin = 0, yMax = null, yTicks = null, xTicks = [], hidden = [], decimal = '.', width: knownWidth = 0 }, palette = DEFAULT_PALETTE) {
  const pal = { ...DEFAULT_PALETTE, ...palette };
  const { ctx, width, height } = setupCanvas(canvas, HIST_ASPECT, knownWidth);
  const { margin, w, h, px } = histLayout({ x0, x1 }, width);
  const top = histTop({ bars, curve, fisher, dots, curves, yMax });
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
  for (const c of curves) if (c.points.length > 1 && !hidden.includes(c.part)) line(c.points, colorOf(pal, c.color ?? 3), !!c.dashed);
  for (const d of dots) {
    if (hidden.includes(d.part)) continue;
    ctx.fillStyle = colorOf(pal, d.color ?? 2);
    for (const [X, v] of d.points) {
      ctx.beginPath();
      ctx.arc(px(X), py(v), d.radius ?? 3.2, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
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
 *   polygons   [{ points: [[x, y], ...], color, alpha, fill (false: only the
 *              outline), stroke (the colour of the outline), width, dashed, part }]:
 *              areas (a parallelogram, triangles, a ball of l^p), under the rest
 *   segments   [{ list: [x1, y1, x2, y2, ...], color, part }]: the residuals
 *   points     [{ xs, ys, weights?, flags?, color, part, size?, alpha?, ghost? }]:
 *              weights draw equal points once, with area proportional to how
 *              many; flags mark the points drawn in the colour of `flagColor`;
 *              a ghost layer is not drawn but answers the pointer (the steps of
 *              an empirical distribution function)
 *   lines      [{ a, b, along: 'x' (y = a + b x) or 'y' (x = a + b y), color, dashed, width, part }]
 *   curves     [{ points: [[x, y], ...], color, dashed, width, part }]
 *   arrows     [{ from: [x, y], to: [x, y], color, width, dashed, head, part }]: vectors
 *   markers    [{ x, y, color, radius, part }]
 *   texts      [{ x, y, text, color, bold, dx, dy, align, part }]: short names beside the drawing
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
  for (const g of data.polygons || []) {
    if (!on(g.part) || !g.points || g.points.length < 2) continue;
    ctx.beginPath();
    g.points.forEach(([x, y], k) => (k ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
    ctx.closePath();
    if (g.fill !== false) {
      ctx.globalAlpha = g.alpha ?? 0.18;
      ctx.fillStyle = colorOf(pal, g.color ?? 0);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (g.stroke !== undefined && g.stroke !== null) {
      ctx.strokeStyle = colorOf(pal, g.stroke);
      ctx.lineWidth = g.width ?? 1.4;
      ctx.setLineDash(g.dashed ? [5, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    }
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
    if (!on(layer.part) || layer.ghost) continue;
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
  // the arrows (vectors): the shaft stops short of the tip, the head is a triangle drawn in pixels
  for (const a of data.arrows || []) {
    if (!on(a.part)) continue;
    const X0 = px(a.from[0]);
    const Y0 = py(a.from[1]);
    const X1 = px(a.to[0]);
    const Y1 = py(a.to[1]);
    const length = Math.hypot(X1 - X0, Y1 - Y0);
    if (!(length > 0.5)) continue;
    const head = Math.min(a.head ?? 11, length * 0.6);
    const ux = (X1 - X0) / length;
    const uy = (Y1 - Y0) / length;
    const color = colorOf(pal, a.color ?? 0);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = a.width ?? 2.2;
    ctx.setLineDash(a.dashed ? [6, 4] : []);
    ctx.beginPath();
    ctx.moveTo(X0, Y0);
    ctx.lineTo(X1 - ux * head * 0.8, Y1 - uy * head * 0.8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(X1, Y1);
    ctx.lineTo(X1 - ux * head - uy * head * 0.42, Y1 - uy * head + ux * head * 0.42);
    ctx.lineTo(X1 - ux * head + uy * head * 0.42, Y1 - uy * head - ux * head * 0.42);
    ctx.closePath();
    ctx.fill();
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
  // short names beside the drawing (x, y, t*y, θ), on a halo of background so that they stay readable
  for (const t of data.texts || []) {
    if (!on(t.part) || !t.text) continue;
    ctx.font = t.bold ? 'bold 13px sans-serif' : '12px sans-serif';
    ctx.textAlign = t.align || 'left';
    const X = px(t.x) + (t.dx ?? 6);
    const Y = py(t.y) + (t.dy ?? -6);
    ctx.strokeStyle = pal.background;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeText(t.text, X, Y);
    ctx.fillStyle = colorOf(pal, t.color ?? 'text');
    ctx.fillText(t.text, X, Y);
  }
  ctx.restore();
  // the names of the axes: y at the top left, x at the bottom right, on a strip of background.
  // A name longer than room goes on two lines, cut at its last ', ' or space that fits: the name of y
  // must leave free the top right corner, where the zoom buttons of the kit stand (always on a phone)
  const name = (text, x, y, align, room = Infinity) => {
    if (!text) return;
    ctx.font = '11px sans-serif';
    ctx.textAlign = align;
    let lines = [text];
    if (ctx.measureText(text).width > room) {
      for (const sep of [', ', ' ']) {
        let cut = -1;
        for (let i = text.indexOf(sep); i > 0; i = text.indexOf(sep, i + 1)) if (ctx.measureText(text.slice(0, i + sep.length - 1)).width <= room) cut = i;
        if (cut > 0) {
          lines = [text.slice(0, cut + sep.length - 1), text.slice(cut + sep.length)];
          break;
        }
      }
    }
    lines.forEach((line, k) => {
      const tw = ctx.measureText(line).width;
      const left = align === 'left' ? x - 3 : x - tw - 3;
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = pal.background;
      ctx.fillRect(left, y + k * 14 - 11, tw + 6, 15);
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.text;
      ctx.fillText(line, x, y + k * 14);
    });
  };
  // the kit's three buttons: 6 px from the edge, 3 x 28 px and two gaps of 4 px
  name(data.yName, margin.left + 6, margin.top + 14, 'left', width - 100 - (margin.left + 6));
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

// --- Le funzioni comuni dei grafici: altezza, vista, che cosa c'e' sotto il puntatore

/** The family of every drawing function (chartkit/kitFamilies.js): what the parts of its charts are called, and where its curves are. */
export const chartFamilies = new Map([[drawLineChart, 'lines'], [drawHistogram, 'histogram'], [drawPlane, 'plane']]);

/** The height of the canvas of a chart at this width. */
export function chartHeight(draw, data, width) {
  if (draw === drawLineChart) return lineLayout(data, width).height;
  if (draw === drawPlane) return planeLayout(data, width).height;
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

/**
 * Where the plot of a chart lies on a canvas of this width, and the values
 * it shows, for the charts that can be zoomed: { plot: { x, y, w, h } in
 * CSS pixels, x: { min, max, log }, y: { min, max, log }, zoom }. The
 * interactive charts (chartkit) convert the pointer into values with it.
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
 * part. For lines, the index of the nearest x; for histograms, the bar; for
 * a plane, the nearest point. `rect` is the rectangle to outline.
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
  const { margin, w, h, px } = histLayout(data, width);
  if (x < margin.left || x > margin.left + w || y < margin.top || y > margin.top + h) return null;
  if (off.includes('bars')) return null;
  const index = data.bars.findIndex((b) => x >= px(b.from) && x < px(b.to));
  if (index < 0) return null;
  const b = data.bars[index];
  return { kind: 'bar', index, rect: { x: px(b.from), y: margin.top, width: Math.max(2, px(b.to) - px(b.from)), height: h } };
}

/**
 * The reverse of chartHitTest: what the pointer would hit on the point or
 * the bar `index`; null for any other chart or index. A row of a table uses
 * it to outline its part. For a plane the index is the one of the first
 * layer of points.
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
  if (draw === drawHistogram) {
    if (!(index >= 0 && index < data.bars.length)) return null;
    const { margin, h, px } = histLayout(data, width);
    const b = data.bars[index];
    return { kind: 'bar', index, rect: { x: px(b.from), y: margin.top, width: Math.max(2, px(b.to) - px(b.from)), height: h } };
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


/** Points of a function on [x0, x1] for drawPlane's curves: 160 steps. */
export function curvePoints(f, x0, x1, steps = 160) {
  const out = [];
  for (let k = 0; k <= steps; k++) {
    const x = x0 + ((x1 - x0) * k) / steps;
    const y = f(x);
    if (Number.isFinite(y)) out.push([x, y]);
  }
  return out;
}

/** The steps of an empirical distribution function for drawPlane's curves: up at every value, from 0 to 1, from x0 to x1. */
export function stepPoints(sorted, x0, x1) {
  const n = sorted.length;
  const out = [[x0, 0]];
  for (let i = 0; i < n; i++) {
    out.push([sorted[i], i / n]);
    out.push([sorted[i], (i + 1) / n]);
  }
  out.push([x1, 1]);
  return out;
}

// ---------------------------------------------------------------------------
// 11. Le cose da trascinare (browser, <canvas>): i punti della retta e della
//    parabola, le maniglie dei vettori, di Young, delle sfere e dell'attacco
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
 * redraws the line and the parabola of least squares and calls
 * onChange({ xs, ys }).
 * The axes stay still while the points move; fit() recomputes them.
 * Returns the controls, which are also a source of the chart kit
 * (chartkit/kitSource.js): draw, frame, height, locate.
 */
export function attachPointsEditor(canvas, options = {}) {
  let xs = Array.from(options.xs || START_POINTS.xs);
  let ys = Array.from(options.ys || START_POINTS.ys);
  let palette = { ...DEFAULT_PALETTE, ...(options.palette || {}) };
  let decimal = options.decimal || '.';
  let hidden = options.hidden || [];
  let labels = options.labels || { point: (i, x, y) => `${i + 1}: (${x}, ${y})`, xName: 'X', yName: 'Y' };
  const onChange = options.onChange || (() => {});
  // what is drawn with the points: the line and the parabola of least squares (2.1), or the line only and the
  // triangles of the points (1.9), which decorate(xs, ys) gives as more layers of drawPlane
  const fits = options.fits || ['line', 'parabola'];
  let decorate = options.decorate || null;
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
      const line = fits.includes('line') ? polyFit(xs, ys, 1) : null;
      const parabola = fits.includes('parabola') ? polyFit(xs, ys, 2) : null;
      const x0 = view && view.x ? view.x[0] : axes.x0;
      const x1 = view && view.x ? view.x[1] : axes.x1;
      if (line) base.lines = [{ a: line.coef[0], b: line.coef[1], along: 'x', color: 1, part: 'line' }];
      if (parabola) base.curves = [{ points: curvePoints(parabola.at, x0, x1), color: 2, width: 2.2, part: 'parabola' }];
    }
    if (decorate) {
      const more = decorate(xs, ys);
      for (const key of Object.keys(more)) base[key] = [...(base[key] || []), ...more[key]];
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
    /** Another decoration of the points (the triangles of all the triples, or those with the centroid). */
    setDecorate(next) {
      decorate = next;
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

/** How close (in pixels) a pointer must be to take a handle: a little more than a point, for the fingers. */
const HANDLE_REACH = 14;

/**
 * Axes with the same scale on x and y that hold the box [x0, x1] x [y0,
 * y1] at this width: the shorter side grows, so a circle stays round and a
 * right angle stays right. `anchor` 'centre' grows both ends, 'origin'
 * only the upper ones (x0 and y0 stay where they are).
 */
export function equalAxes(box, width, aspect, anchor = 'centre') {
  const L = planeLayout({ ...box, aspect }, width);
  const unit = Math.max((box.x1 - box.x0) / L.w, (box.y1 - box.y0) / L.h);
  const spanX = unit * L.w;
  const spanY = unit * L.h;
  const x0 = anchor === 'origin' ? box.x0 : (box.x0 + box.x1 - spanX) / 2;
  const y0 = anchor === 'origin' ? box.y0 : (box.y0 + box.y1 - spanY) / 2;
  return { x0, x1: x0 + spanX, y0, y1: y0 + spanY, aspect, xTicks: niceTicks(x0, x0 + spanX, 6), yTicks: niceTicks(y0, y0 + spanY, 5) };
}

/**
 * Handles to drag on a plane, each with its own rule: the tips of two
 * vectors (1.8), the corner (a, b) of Young's rectangle and the points on
 * the spheres of l^p and l^q, the record of the attack (1.10). Options:
 *   handles   [{ id, x, y, part }]: the starting places; `part` is the item
 *             of the legend that hides the handle (hidden, it cannot be taken)
 *   scene(state, width): the data of drawPlane at this width, without the
 *             view; the scene draws the handles itself (markers, the tips of
 *             arrows). state = { at: { id: [x, y] }, params, selected, dragging }
 *   constrain(id, x, y, state, magnet): the allowed place for a place
 *             asked by the pointer or by the keys (a grid, a sphere, a
 *             magnet), or null to stay; `magnet` is how far, in the units
 *             of the axes, a special place pulls the handle: 7 pixels for
 *             the pointer, half a step for the keys, 0 from outside
 *   step      the move of an arrow key in the units of the axes, a number
 *   describe(id, state): what the live region and the label under the
 *             pointer say of a handle
 *   tip(hit, state): the label of a point or marker of the scene that is
 *             not a handle, or null
 *   jump      a press away from the handles brings the chosen one there
 *   params    what else the scene depends on (p, eps, ...): setParams
 *             changes it and applies the rules to every handle again
 *   onChange(state) after every move; palette, decimal, hidden and
 *   requestDraw as in attachPointsEditor.
 * From the keyboard the arrows move the chosen handle, Page Up and Page
 * Down choose another. Returns the controls, also a source of the chart
 * kit (draw, frame, height, locate).
 */
export function attachHandlesEditor(canvas, options) {
  const ids = options.handles.map((h) => h.id);
  const parts = Object.fromEntries(options.handles.map((h) => [h.id, h.part || null]));
  let at = Object.fromEntries(options.handles.map((h) => [h.id, [h.x, h.y]]));
  let params = options.params || {};
  let palette = { ...DEFAULT_PALETTE, ...(options.palette || {}) };
  let decimal = options.decimal || '.';
  let hidden = options.hidden || [];
  let describe = options.describe || ((id) => id);
  let tip = options.tip || null;
  const scene = options.scene;
  const constrain = options.constrain || ((id, x, y) => [x, y]);
  const step = options.step || 0.1;
  const jump = !!options.jump;
  const onChange = options.onChange || (() => {});
  let selected = 0;
  let dragging = null;
  let focused = false;
  let shown = null;
  let width = 0;
  const state = () => ({ at, params, selected: ids[selected], dragging, decimal });

  const live = typeof document !== 'undefined' ? document.createElement('p') : null;
  if (live) {
    live.setAttribute('aria-live', 'polite');
    Object.assign(live.style, { position: 'absolute', width: '1px', height: '1px', margin: '-1px', padding: '0', border: '0', overflow: 'hidden', clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap' });
  }
  const announce = () => {
    if (!live) return;
    if (!live.isConnected && canvas.parentElement) canvas.parentElement.append(live);
    live.textContent = describe(ids[selected], state());
  };

  const widthOf = (known) => known || width || canvas.clientWidth || 480;
  // `off`: parts left out besides those the legend hides, when the kit draws one part apart from the others
  const planeData = (view, known, off = []) => withView(drawPlane, { ...scene(state(), widthOf(known)), hidden: off.length ? [...hidden, ...off] : hidden, decimal }, view);
  const geometry = (view = shown, known = width) => {
    const w = widthOf(known);
    const data = planeData(view, w);
    const L = planeLayout(data, w);
    return {
      data,
      L,
      valueX: (X) => data.x0 + ((X - L.margin.left) / L.w) * (data.x1 - data.x0),
      valueY: (Y) => data.y0 + (1 - (Y - L.margin.top) / L.h) * (data.y1 - data.y0),
      pixel: (data.x1 - data.x0) / L.w,
    };
  };
  const paint = (target, view, known, pal = palette, off = [], bare = false) => {
    shown = view;
    if (known) width = known;
    const G = geometry(view, known);
    drawPlane(target, { ...(off.length ? planeData(view, widthOf(known), off) : G.data), ...(bare ? { xName: null, yName: null } : {}), width: known || 0 }, pal);
    const id = ids[selected];
    if (focused && visibleHandle(id) && !off.includes(parts[id])) {
      const ctx = target.getContext('2d');
      ctx.save();
      ctx.beginPath();
      ctx.arc(G.L.px(at[id][0]), G.L.py(at[id][1]), 10, 0, 2 * Math.PI);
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
    onChange(state());
  };
  function visibleHandle(id) {
    return !parts[id] || !hidden.includes(parts[id]);
  }
  const nearest = (x, y) => {
    const { L } = geometry();
    let best = -1;
    let distance = HANDLE_REACH ** 2;
    ids.forEach((id, i) => {
      if (!visibleHandle(id)) return;
      const d = (L.px(at[id][0]) - x) ** 2 + (L.py(at[id][1]) - y) ** 2;
      if (d <= distance) {
        distance = d;
        best = i;
      }
    });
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
  // a handle at the place (vx, vy) asked for, if its rule allows a place different from the one it has
  const place = (i, vx, vy, magnet) => {
    const id = ids[i];
    const next = constrain(id, vx, vy, state(), magnet);
    if (!next || (next[0] === at[id][0] && next[1] === at[id][1])) return false;
    at = { ...at, [id]: next };
    return true;
  };
  const moveTo = (i, x, y) => {
    const G = geometry();
    return place(i, G.valueX(x), G.valueY(y), 7 * G.pixel);
  };
  const fingers = new Set();
  const onDown = (e) => {
    if (e.pointerType === 'touch') fingers.add(e.pointerId);
    if (fingers.size > 1) {
      if (dragging !== null) {
        dragging = null;
        render();
      }
      return;
    }
    const [x, y] = point(e);
    let i = nearest(x, y);
    if (i < 0) {
      if (!jump || !inside(x, y) || !visibleHandle(ids[selected])) return;
      i = selected;
      dragging = ids[i];
      if (moveTo(i, x, y)) changed();
      else render();
    } else {
      selected = i;
      dragging = ids[i];
      render();
    }
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    if (e.pointerType !== 'touch') e.preventDefault();
  };
  const onMove = (e) => {
    const [x, y] = point(e);
    if (dragging === null) {
      canvas.style.cursor = nearest(x, y) >= 0 ? 'grab' : jump && inside(x, y) ? 'crosshair' : 'default';
      return;
    }
    canvas.style.cursor = 'grabbing';
    if (moveTo(ids.indexOf(dragging), x, y)) changed();
  };
  const onUp = (e) => {
    if (e && e.pointerType === 'touch') fingers.delete(e.pointerId);
    if (dragging === null) return;
    dragging = null;
    render();
  };
  const onKey = (e) => {
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (move) {
      const id = ids[selected];
      if (place(selected, at[id][0] + move[0], at[id][1] + move[1], step / 2)) changed();
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      if (ids.length < 2) return;
      selected = (selected + (e.key === 'PageDown' ? 1 : ids.length - 1)) % ids.length;
      render();
    } else return;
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
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('focus', onFocus);
  canvas.addEventListener('blur', onBlur);

  const controls = {
    state,
    /** New places from outside (a reset): every handle goes through its rule. */
    setAt(next) {
      let moved = false;
      for (const id of ids) {
        if (!next[id]) continue;
        const p = constrain(id, next[id][0], next[id][1], state(), 0);
        if (p && (p[0] !== at[id][0] || p[1] !== at[id][1])) {
          at = { ...at, [id]: p };
          moved = true;
        }
      }
      if (moved) changed();
      else render();
    },
    /** What else the scene depends on: the rules are applied again (a point of the sphere of l^p moves to the new sphere). */
    setParams(next) {
      params = next;
      let moved = false;
      for (const id of ids) {
        const p = constrain(id, at[id][0], at[id][1], state(), 0);
        if (p && (p[0] !== at[id][0] || p[1] !== at[id][1])) {
          at = { ...at, [id]: p };
          moved = true;
        }
      }
      if (moved) onChange(state());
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
    setHidden(next) {
      hidden = next;
      render();
    },
    setDescribe(next) {
      describe = next;
    },
    setTip(next) {
      tip = next;
    },
    redraw: () => render(),
    // a source of the kit (chartkit/kitSource.js)
    kind: 'plane',
    data: () => planeData(null, width),
    draw: (target, view, known, pal, off, bare) => paint(target, view, known, pal && { ...DEFAULT_PALETTE, ...pal }, off, bare),
    frame: (view, known) => chartFrame(drawPlane, planeData(view, known), known),
    height: (known) => planeLayout(planeData(null, known), known).height,
    locate(x, y, view, known) {
      const data = planeData(view, known);
      const L = planeLayout(data, known);
      for (const id of ids) {
        if (!visibleHandle(id)) continue;
        const X = L.px(at[id][0]);
        const Y = L.py(at[id][1]);
        if ((X - x) ** 2 + (Y - y) ** 2 <= HANDLE_REACH ** 2) return { rect: { x: X - 8, y: Y - 8, width: 16, height: 16 }, text: describe(id, state()) };
      }
      if (!tip) return null;
      const hit = planeNearest(data, known, x, y, 9);
      const text = hit && tip(hit, state());
      return text ? { rect: { x: hit.X - 6, y: hit.Y - 6, width: 12, height: 12 }, text } : null;
    },
    destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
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
// 12. Verifiche e riga di comando
// ---------------------------------------------------------------------------

/*
 * Independent checks. The laboratory against a Python reading of the
 * original conn.log files of the thesis; the generator, the paths, the
 * repetitions, the streams of 1.6 and the simulated parabola against an
 * independent Python port of the same algorithms; the laws against SciPy
 * 1.17.1 (gamma, poisson, chi2, f, kstwo, kstwobign, binom) and mpmath (the
 * tails far beyond 10^-308, 50 digits; Kolmogorov's exact law by Durbin's
 * matrix at 40 digits, where SciPy's kstwo is an approximation); the tests against SciPy's kstest
 * and the formulas written again in NumPy; the parabolas against Python's
 * exact fractions (the normal equations solved on fractions) and NumPy's
 * polyfit; the normal equations of 2.7 against the same operations in
 * Python, the condition numbers against numpy.linalg.cond. Exercise 1.B:
 * Lagrange's identity, Cauchy-Binet and the triangles of the centroid
 * against Python's fractions; the pair of NSL-KDD (the dot product, the
 * cosine, r, Hölder, Minkowski, the dual vector, the power means) and the
 * two detectors with their evasion against NumPy (lstsq, median); the law
 * of r against SciPy's beta, and its simulation against the Python port of
 * the generator and SciPy's kstest; Young against mpmath at 30 digits.
 */
const yes = (v) => (v ? 'yes' : 'no');
const close = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1e-300, Math.abs(b));
const sameCoefficients = (coef, ref, tol = 1e-9) => yes(coef.length === ref.length && ref.every((v, i) => close(coef[i], v, tol)));
const labOf = (key) => labAnalysis(labSets().find((s) => s.key === key).gaps);
const mainPath = () => simulateProcess({ lambda: 2, T: 100 });
const ansParabola = (k) => {
  const a = anscombeSet(k);
  return polyFit(a.xs, a.ys, 2);
};
const galtonModel = () => {
  const g = galtonData();
  return quadraticModel(g.xs, g.ys);
};
const repeated = () => replications({ lambda: 2, T: 100, R: 2000 });
const fixedOrder = (k) => repeated().times[ORDERS.indexOf(k)];

export const CHECK_VECTORS = Object.freeze([
  { group: 'data', name: 'The laboratory: benign hosts, their connections, the scanner with -T4 and with -T1 (Python, from the original conn.log files)', expected: '20 4000 1518 81', compute: () => { const s = labStreams(); const b = s.filter((x) => x.scenario === 'benign'); return `${b.length} ${b.reduce((a, x) => a + x.times.length, 0)} ${s.find((x) => x.scenario === 'nmap-T4').times.length} ${s.find((x) => x.scenario === 'nmap-T1').times.length}`; } },
  { group: 'data', name: 'Host 10.10.1.11: the mean gap in seconds (NumPy, from the original file)', expected: 0.10461521608040202, compute: () => labOf('host-10.10.1.11').mean },
  { group: 'data', name: 'Host 10.10.1.11: the coefficient of variation of the gaps (NumPy)', expected: 2.529869239948795, compute: () => labOf('host-10.10.1.11').cv },
  { group: 'data', name: 'The twenty benign hosts merged: the gaps and their coefficient of variation (NumPy)', expected: '3999 2.480089593', compute: () => { const a = labOf('benign'); return `${a.n} ${a.cv.toFixed(9)}`; } },
  { group: 'data', name: 'The twenty merged while all are active (from the last first connection to the first last one): the window in seconds, the gaps, their coefficient of variation and KS distance from the fitted exponential (NumPy, SciPy kstest)', expected: '0.005069 15.730106 3002 1.089089849 0.036482788', compute: () => { const s = labSets().find((x) => x.key === 'benign-active'); const a = labOf('benign-active'); return `${s.from.toFixed(6)} ${s.to.toFixed(6)} ${a.n} ${a.cv.toFixed(9)} ${a.ks.D.toFixed(9)}`; } },
  { group: 'data', name: 'nmap -T4: the coefficient of variation of the gaps of the scanner (NumPy)', expected: 6.589498140866656, compute: () => labOf('nmap-T4').cv },
  { group: 'data', name: 'nmap -T1: the mean gap of the scanner in seconds (NumPy)', expected: 15.37712975, compute: () => labOf('nmap-T1').mean },
  { group: 'data', name: 'Galton: the children (HistData, as in Homework #8)', expected: 928, compute: () => galtonData().xs.length },
  { group: 'process', name: 'The path of the page, lambda = 2, T = 100, seed 2026: the arrivals (Python port)', expected: 189, compute: () => mainPath().length },
  { group: 'process', name: 'The same path: the first arrival (Python port)', expected: 0.24285318260579217, compute: () => mainPath()[0] },
  { group: 'process', name: 'The same path: the last arrival before T (Python port)', expected: 99.45543004592933, compute: () => { const p = mainPath(); return p[p.length - 1]; } },
  { group: 'process', name: 'By the uniforms: N(T) and the first arrival (Python port, Poisson by inversion from the mode)', expected: '203 0.220110465142', compute: () => { const p = simulateProcess({ method: 'uniforms' }); return `${p.length} ${p[0].toFixed(12)}`; } },
  { group: 'process', name: 'By the grid, p = 0.01: N(T) and the first three arrivals (Python port)', expected: '198 0.225 0.32 1.185', compute: () => { const p = simulateProcess({ method: 'grid' }); return `${p.length} ${Array.from(p.slice(0, 3), (v) => Number(v.toFixed(12))).join(' ')}`; } },
  { group: 'process', name: '2,000 repetitions: the sum of the counts N(100) and the first five (Python port)', expected: '399813 196 192 195 208 195', compute: () => { const r = repeated(); return `${sum(r.counts)} ${Array.from(r.counts.slice(0, 5)).join(' ')}`; } },
  { group: 'process', name: '2,000 repetitions: the mean of T_5, 5/lambda = 2.5 in theory (Python port)', expected: 2.487630329006111, compute: () => sum(fixedOrder(5)) / 2000 },
  { group: 'process', name: 'The three methods, 2,000 counts each: their sums (Python port)', expected: '400396 400211 400633', compute: () => METHODS.map((m) => sum(methodCounts(m))).join(' ') },
  { group: 'process', name: 'Superposition, rates 2 and 0.5: the arrivals, the attacks, the KS p-value of the merged gaps (Python port, SciPy kstest)', expected: '231 44 0.0185201', compute: () => { const s = superposition(); return `${s.times.length} ${s.attack.length} ${s.ks.p.toFixed(7)}`; } },
  { group: 'process', name: 'Thinning with p = 0.25: kept at random and one every 4, and their KS p-values against Exp(0.5) (Python port, SciPy)', expected: '57 57 0.926546 0.001965', compute: () => { const t = thinning(); return `${t.kept.length} ${t.regular.length} ${t.ksRandom.p.toFixed(6)} ${t.ksRegular.p.toFixed(6)}`; } },
  { group: 'process', name: '1,000 repetitions of 1.6: first arrivals that are attacks, merged arrivals, r of the random and of the regular thinning (Python port, NumPy)', expected: '199 250018 0.005376 0.994216', compute: () => { const r = streamRepeats(); return `${r.firstAttack} ${sum(r.merged)} ${r.random.m.r.toFixed(6)} ${r.regular.m.r.toFixed(6)}`; } },
  { group: 'process', name: 'The grid at p = 0.1: the sum of 1,000 counts (Python port)', expected: 199845, compute: () => sum(gridExperiment({ p: 0.1 }).counts) },
  { group: 'process', name: 'The simulated parabola, n = 100, c = 1, sigma = 0.5: the first point (Python port, Box-Muller)', expected: '-0.821314177361 0.306056556609', compute: () => { const s = quadraticSample(); return `${s.xs[0].toFixed(12)} ${s.ys[0].toFixed(12)}`; } },
  { group: 'process', name: 'The same sample: R^2 of the parabola and r^2 of the line (NumPy polyfit and corrcoef)', expected: '0.3622734379 0.1290133467', compute: () => { const s = quadraticSample(); const q = quadraticModel(s.xs, s.ys); return `${q.R2.toFixed(10)} ${q.r2.toFixed(10)}`; } },
  { group: 'laws', name: 'P(T_5 <= 2.5) for lambda = 2: Gamma(5, 2) (SciPy gamma.cdf)', expected: 0.5595067149347879, compute: () => gammaCdf(2.5, 5, 2) },
  { group: 'laws', name: 'The same as P(N(2.5) >= 5), the sum of the Poisson probabilities of the proof (SciPy gamma.cdf)', expected: 0.5595067149347879, compute: () => erlangCdfBySum(2.5, 5, 2) },
  { group: 'laws', name: 'P(T_50 <= 26) for lambda = 2 (SciPy gamma.cdf)', expected: 0.6278502984261325, compute: () => gammaCdf(26, 50, 2) },
  { group: 'laws', name: 'P(N <= 190) for N ~ Poisson(200) (SciPy poisson.cdf)', expected: 0.2529325922993208, compute: () => poissonCdf(190, 200) },
  { group: 'laws', name: 'P(N = 200) for N ~ Poisson(200) (SciPy poisson.pmf)', expected: 0.028197727685921072, compute: () => poissonPmf(200, 200) },
  { group: 'laws', name: 'P(chi^2_69 >= 60.775) (SciPy chi2.sf)', expected: 0.7494361183866026, compute: () => chiSquareTest(60.775, 69).p },
  { group: 'laws', name: 'log10 P(chi^2_100 >= 5000), far below 10^-308 (mpmath, 50 digits)', expected: -982.0126560433255, compute: () => chiSquareTest(5000, 100).log10p },
  { group: 'laws', name: 'P(F(1, 925) >= 4.6404) (SciPy f.sf)', expected: 0.03148541474216983, compute: () => fTest(4.6404, 1, 925).p },
  { group: 'laws', name: 'log10 P(F(1, 22541) >= 11182.1) (mpmath, 50 digits)', expected: -1973.857454227049, compute: () => fTest(11182.1, 1, 22541).log10p },
  { group: 'laws', name: 'Kolmogorov, exact: P(D_200 >= 0.05) (Durbin\'s matrix in mpmath, 40 digits; SciPy\'s kstwo, an approximation above n = 140, gives 0.68026255)', expected: 0.6802627254395576, compute: () => 1 - kolmogorovCdf(200, 0.05) },
  { group: 'laws', name: 'Kolmogorov, exact: P(D_1000 >= 0.03) (Durbin\'s matrix in mpmath, 40 digits; SciPy\'s kstwo gives 0.32269021)', expected: 0.3226902464132999, compute: () => 1 - kolmogorovCdf(1000, 0.03) },
  { group: 'laws', name: 'Kolmogorov, exact: P(D_20 >= 0.2) (SciPy kstwo.sf)', expected: 0.352720173623415, compute: () => 1 - kolmogorovCdf(20, 0.2) },
  { group: 'laws', name: 'Kolmogorov, exact: P(D_50 >= 0.1) (SciPy kstwo.sf)', expected: 0.6623112704658186, compute: () => 1 - kolmogorovCdf(50, 0.1) },
  { group: 'laws', name: 'Kolmogorov\'s limit at 1, 1.5 and 0.6 (SciPy kstwobign.sf)', expected: '0.269999671677 0.022217962617 0.864282779051', compute: () => [1, 1.5, 0.6].map((z) => kolmogorovSf(z).toFixed(12)).join(' ') },
  { group: 'laws', name: 'Total variation between Bin(2000, 0.1) and Poisson(200) (SciPy binom.pmf and poisson.pmf)', expected: 0.025499983511482336, compute: () => gridDistances(200, 0.1).tv },
  { group: 'tests', name: 'The path of the page: KS distance of the gaps from Exp(2) (SciPy kstest) and its exact p-value (Durbin\'s matrix in mpmath, 40 digits)', expected: '0.0485880499 0.7448084186', compute: () => { const k = gapAnalysis(gapsOf(mainPath()), 2).ks; return `${k.D.toFixed(10)} ${k.p.toFixed(10)}`; } },
  { group: 'tests', name: 'The same gaps: Ljung-Box Q with 10 lags and its p-value (the formula in NumPy, SciPy chi2.sf)', expected: '6.6888322709 0.7544581624', compute: () => { const l = gapAnalysis(gapsOf(mainPath()), 2).lb; return `${l.Q.toFixed(10)} ${l.p.toFixed(10)}`; } },
  { group: 'tests', name: 'T_5 of the 2,000 repetitions against Gamma(5, 2): KS distance, and the p-value to 6 decimals (SciPy kstest, whose exact law is an approximation above n = 140)', expected: '0.0328585108 0.026042', compute: () => { const k = orderAnalysis(fixedOrder(5), 5, 2).ks; return `${k.D.toFixed(10)} ${k.p.toFixed(6)}`; } },
  { group: 'tests', name: 'T_50 of the same repetitions against Gamma(50, 2): the p-value to 6 decimals (SciPy kstest)', expected: '0.902990', compute: () => orderAnalysis(fixedOrder(50), 50, 2).ks.p.toFixed(6) },
  { group: 'tests', name: 'The 2,000 counts: Fisher\'s index of dispersion and its two-sided p-value (NumPy, SciPy chi2)', expected: '2042.8125924 0.4849037', compute: () => { const d = dispersionTest(repeated().counts); return `${d.D.toFixed(7)} ${d.p.toFixed(7)}`; } },
  { group: 'tests', name: 'KS distance from the fitted exponential: host 10.10.1.11, the benign hosts merged, -T4, -T1 (SciPy kstest)', expected: '0.545565 0.058764 0.915846 0.410493', compute: () => ['host-10.10.1.11', 'benign', 'nmap-T4', 'nmap-T1'].map((k) => labOf(k).ks.D.toFixed(6)).join(' ') },
  { group: 'inequalities', name: 'Anscombe I: Lagrange\'s identity, ||x||^2 ||y||^2 - (x.y)^2 = sum over i < j of (x_i y_j - x_j y_i)^2, both sides exactly (Python fractions)', expected: '24667.1127', compute: () => { const a = anscombeSet(0); const l = lagrangeExact(a.xs, a.ys); return l.equal ? fractionText(fraction(l.left, BigInt(10) ** BigInt(-2 * (commonScale(a.xs).e + commonScale(a.ys).e))), 4) : 'the two sides differ'; } },
  { group: 'inequalities', name: 'Anscombe I: 1 - r^2 with 30 exact decimals, the same fraction as the sum of (2A)^2 over the 165 triangles divided by n Sxx Syy (Python fractions)', expected: '0.333457540491225102400971278388', compute: () => { const a = anscombeSet(0); const e = trianglesExact(a.xs, a.ys); return e.cauchyBinet ? fractionText(e.oneMinusR2, 30) : 'Cauchy-Binet fails'; } },
  { group: 'inequalities', name: 'Anscombe I to IV: Cauchy-Binet and Lagrange on the centred vectors (the triangles with the centroid) hold exactly (Python fractions)', expected: 'yes yes yes yes', compute: () => [0, 1, 2, 3].map((k) => { const a = anscombeSet(k); const e = trianglesExact(a.xs, a.ys); return yes(e.cauchyBinet && e.centred); }).join(' ') },
  { group: 'inequalities', name: 'NSL-KDD, the bytes sent and received in logarithms, 22,544 coordinates: x.y (NumPy)', expected: 81217.93229701796, compute: () => { const h = holderPair(); return holderSides(h.xs, h.ys, 2, h.weights).dot; } },
  { group: 'inequalities', name: 'The same pair: the cosine x.y/(||x|| ||y||) and Pearson\'s r (NumPy, corrcoef)', expected: '0.7945936647 0.5463981546', compute: () => { const h = holderPair(); const m = bivariate(inequalityColumn(HOLDER_PAIR[0]), inequalityColumn(HOLDER_PAIR[1])); return `${holderSides(h.xs, h.ys, 2, h.weights).ratio.toFixed(10)} ${m.r.toFixed(10)}`; } },
  { group: 'inequalities', name: 'The same pair, Hölder at p = 3: ||x||_3, ||y||_1.5 and the ratio |x.y|/(||x||_3 ||y||_1.5) (NumPy)', expected: '68.08384236 1538.19510896 0.7755261478', compute: () => { const h = holderPair(); const s = holderSides(h.xs, h.ys, 3, h.weights); return `${s.normX.toFixed(8)} ${s.normY.toFixed(8)} ${s.ratio.toFixed(10)}`; } },
  { group: 'inequalities', name: 'The same pair, Minkowski at p = 1.5: ||x + y||_1.5, ||x||_1.5 and ||y||_1.5 (NumPy)', expected: '2940.82642567 1508.91618923 1538.19510896', compute: () => { const r = holderRows().find((v) => v.p === 1.5); return `${r.sumNorm.toFixed(8)} ${r.normXp.toFixed(8)} ${r.normYp.toFixed(8)}`; } },
  { group: 'inequalities', name: 'The dual of x for p = 3: ||y*||_1.5 = 1 and x.y* = ||x||_3 (NumPy)', expected: '1.0000000000 68.08384236', compute: () => { const x = inequalityColumn(HOLDER_PAIR[0]); const d = dualVector(x, 3); return `${pNorm(d, 1.5).toFixed(10)} ${dot(x, d).toFixed(8)}`; } },
  { group: 'inequalities', name: 'Lyapunov: the power means M_1, M_2, M_4 and M_16 of the bytes sent in logarithms (NumPy)', expected: '1.5875623752 2.0985694613 2.6704804644 4.4574167222', compute: () => powerMeanCurves().find((c) => c.name === 'src_bytes').table.map((v) => v.toFixed(10)).join(' ') },
  { group: 'inequalities', name: 'The detector on two columns (dst_bytes in logarithms and dst_host_srv_count, standardized): b, w_1 and w_2 (NumPy lstsq)', expected: '0.0692423705 -0.2469368665 -0.1345544571', compute: () => { const d = linearDetector(DETECTOR_PAIR); return `${d.b.toFixed(10)} ${d.w[0].toFixed(10)} ${d.w[1].toFixed(10)}`; } },
  { group: 'inequalities', name: 'The detectors on two and on fourteen columns: the attacks detected and the false alarms (NumPy lstsq)', expected: '10669 1127 10929 955', compute: () => { const a = linearDetector(DETECTOR_PAIR); const b = fullDetector(); return `${a.detected} ${a.falseAlarms} ${b.detected} ${b.falseAlarms}`; } },
  { group: 'inequalities', name: 'The detector on fourteen columns: ||w||_1, ||w||_2 and ||w||_inf (NumPy lstsq)', expected: '1.1510914642 0.3935803467 0.2094778394', compute: () => [1, 2, Infinity].map((p) => pNorm(fullDetector().w, p).toFixed(10)).join(' ') },
  { group: 'inequalities', name: 'The median distance from the threshold of the detected attacks in l^inf, l^2 and l^1, two columns then fourteen (NumPy median)', expected: '1.25025607 1.69606637 1.93151331 0.40480610 1.18392304 2.22443024', compute: () => [linearDetector(DETECTOR_PAIR), fullDetector()].flatMap((d) => ATTACK_PS.map((p) => evasion(d, p).median.toFixed(8))).join(' ') },
  { group: 'inequalities', name: 'Two columns: the share of the detected attacks that the worst move of size 0.5 and 1 takes below the threshold, in l^inf, l^2 and l^1 (NumPy)', expected: '0.141532 0.326647 0.109476 0.312400 0.105071 0.304058', compute: () => ATTACK_PS.map((p) => { const e = evasion(linearDetector(DETECTOR_PAIR), p); return `${e.at(0.5).toFixed(6)} ${e.at(1).toFixed(6)}`; }).join(' ') },
  { group: 'inequalities', name: 'Fourteen columns: the same shares (NumPy)', expected: '0.906487 1.000000 0.148321 0.336444 0.114832 0.153811', compute: () => ATTACK_PS.map((p) => { const e = evasion(fullDetector(), p); return `${e.at(0.5).toFixed(6)} ${e.at(1).toFixed(6)}`; }).join(' ') },
  { group: 'inequalities', name: 'The law of r under independence: P(|r| >= 0.5) for n = 4 and n = 30, the density at 0.3 for n = 10 (SciPy beta.cdf and beta.pdf)', expected: '0.500000000000 0.004899933667 0.824218281250', compute: () => `${(2 * (1 - rCdf(0.5, 4))).toFixed(12)} ${(2 * (1 - rCdf(0.5, 30))).toFixed(12)} ${rDensity(0.3, 10).toFixed(12)}` },
  { group: 'inequalities', name: 'Young at a = 1.2, b = 0.8, p = 3: a^p/p + b^q/q and its gap from a b (mpmath, 30 digits)', expected: '1.053027835200 0.093027835200', compute: () => { const y = young(1.2, 0.8, 3); return `${y.bound.toFixed(12)} ${y.gap.toFixed(12)}`; } },
  { group: 'inequalities', name: 'r of 2,000 independent normal samples of size 4: the first, and the KS distance from the exact law with its p-value to 6 decimals (Python port, SciPy kstest)', expected: '0.695417521381 0.0190485065 0.456887', compute: () => { const l = rLaw(4); return `${l.rs[0].toFixed(12)} ${l.ks.D.toFixed(10)} ${l.ks.p.toFixed(6)}`; } },
  { group: 'inequalities', name: 'The same with samples of size 30 (Python port, SciPy kstest)', expected: '0.159105880146 0.0268432633 0.109997', compute: () => { const l = rLaw(30); return `${l.rs[0].toFixed(12)} ${l.ks.D.toFixed(10)} ${l.ks.p.toFixed(6)}`; } },
  { group: 'regression', name: 'Anscombe I: the parabola a, b, c, to 9 significant digits (the normal equations on Python fractions)', expected: 'yes', compute: () => sameCoefficients(ansParabola(0).coef, [0.755067599067599, 1.0692517482517483, -0.03162004662004662]) },
  { group: 'regression', name: 'Anscombe II: the parabola a, b, c (Python fractions)', expected: 'yes', compute: () => sameCoefficients(ansParabola(1).coef, [-5.995734265734265, 2.780839160839161, -0.12671328671328672]) },
  { group: 'regression', name: 'Anscombe III: the parabola a, b, c (Python fractions)', expected: 'yes', compute: () => sameCoefficients(ansParabola(2).coef, [5.1117668997668995, -0.035027972027972025, 0.029708624708624707]) },
  { group: 'regression', name: 'Galton: the parabola a, b, c (NumPy polyfit), to 8 significant digits', expected: 'yes', compute: () => sameCoefficients(galtonModel().parabola.coef, [184.77232093362008, -4.068074703038777, 0.034523895091406735], 1e-8) },
  { group: 'regression', name: 'Galton: F of the term x^2 and its p-value (Python fractions, SciPy f.sf)', expected: '4.64036198 0.03148611', compute: () => { const q = galtonModel(); return `${q.F.toFixed(8)} ${q.pF.toFixed(8)}`; } },
  { group: 'regression', name: 'Anscombe IV: x takes two values, the parabola is not unique and R^2 = r^2', expected: 'yes', compute: () => { const a = anscombeSet(3); const q = quadraticModel(a.xs, a.ys); return yes(!q.identifiable && q.R2 === q.line.r2); } },
  { group: 'exact', name: 'Anscombe II: R^2 of the parabola with 30 exact decimals (Python fractions)', expected: '0.999999457857722078080144079731', compute: () => { const a = anscombeSet(1); return exactQuadratic(a.xs, a.ys).R2text; } },
  { group: 'exact', name: 'Anscombe I: R^2 with 30 exact decimals (Python fractions)', expected: '0.687327434898225709495146736941', compute: () => { const a = anscombeSet(0); return exactQuadratic(a.xs, a.ys).R2text; } },
  { group: 'exact', name: 'Galton: R^2 of the parabola with 30 exact decimals (Python fractions)', expected: '0.214403937698186116005131862984', compute: () => { const g = galtonData(); return exactQuadratic(g.xs, g.ys).R2text; } },
  { group: 'exact', name: 'Galton: r^2 of the line with 30 exact decimals (Python fractions)', expected: '0.210462910561638709640331107192', compute: () => { const g = galtonData(); return exactQuadratic(g.xs, g.ys).r2text; } },
  { group: 'exact', name: 'Galton: the parabola\'s coefficients from the exact solution, as doubles, against NumPy polyfit to 8 digits', expected: 'yes', compute: () => { const g = galtonData(); return sameCoefficients(exactQuadratic(g.xs, g.ys).coefDouble, [184.77232093362008, -4.068074703038777, 0.034523895091406735], 1e-8); } },
  { group: 'exact', name: 'NSL-KDD, log bytes: corr(y, y hat)^2 and R^2 are the same fraction, and so are R^2 and r^2 + (1 - r^2) rho^2', expected: 'yes yes', compute: () => { const p = nslPair('src_bytes', 'dst_bytes', { transform: 'log' }); const e = exactQuadratic(p.xs, p.ys); return `${yes(e.fitEqual)} ${yes(e.decompositionEqual)}`; } },
  { group: 'exact', name: 'NSL-KDD, log bytes: R^2 of the page (QR in floating point) is the double nearest to the exact one', expected: 0, compute: () => { const p = nslPair('src_bytes', 'dst_bytes', { transform: 'log' }); return ulpDistance(quadraticModel(p.xs, p.ys).R2, exactQuadratic(p.xs, p.ys).R2double); } },
  { group: 'exact', name: 'Anscombe IV: the matrix of the normal equations is singular (det = 0)', expected: 'singular', compute: () => { const a = anscombeSet(3); return exactQuadratic(a.xs, a.ys).reason; } },
  { group: 'numerics', name: 'Anscombe II with x + 10^4: R^2 by the textbook normal equations (Python, the same operations)', expected: 0.9999405041657924, compute: () => numericRow(2).normal },
  { group: 'numerics', name: 'Anscombe II with x + 10^6: the same, the curvature lost (Python, the same operations)', expected: 0.6662417155410374, compute: () => numericRow(3).normal },
  { group: 'numerics', name: 'Anscombe II with x + 10^8: QR on the centred x, at most 4 units in the last place from the exact R^2', expected: 'yes', compute: () => { const r = numericRow(4); return yes(ulpDistance(r.centred, r.exact) <= 4); } },
  { group: 'numerics', name: 'Anscombe II: condition number of X\'X with x as given (numpy.linalg.cond)', expected: 909180.7617344166, compute: () => conditionNumbers(anscombeSet(1).xs).raw },
  { group: 'numerics', name: 'Anscombe II: condition number of X\'X with x centred (numpy.linalg.cond)', expected: 408.7796049760541, compute: () => conditionNumbers(anscombeSet(1).xs).centred },
  { group: 'generator', name: 'xoshiro128** from (1, 2, 3, 4)', expected: '11520 0 5927040 70819200 2031721883 1637235492', compute: () => { const g = xoshiro128ss(1, 2, 3, 4); return Array.from({ length: 6 }, g).join(' '); } },
  { group: 'generator', name: 'SplitMix64 from 0', expected: '16294208416658607535 7960286522194355700 487617019471545679', compute: () => { const g = splitMix64(0); return Array.from({ length: 3 }, g).join(' '); } },
  { group: 'generator', name: 'Main stream, seed 2026 (Python port, as in Homework #8)', expected: '1441997221 504457382 1212262897 368519188', compute: () => { const g = generator(2026, 'main', 0); return Array.from({ length: 4 }, g).join(' '); } },
]);

/** The groups of the checks, in the order the page shows them. */
export const CHECK_GROUPS = Object.freeze(['data', 'process', 'laws', 'tests', 'inequalities', 'regression', 'exact', 'numerics', 'generator']);

/** Every check, with what was expected and what came out: equal strings, or numbers within a relative error of 10^-9. */
export function verifyAll() {
  return CHECK_VECTORS.map((v) => {
    let actual;
    try {
      actual = v.compute();
    } catch (error) {
      actual = `error: ${error instanceof Error ? error.message : String(error)}`;
    }
    const ok = typeof v.expected === 'string' ? actual === v.expected : typeof actual === 'number' && (v.expected === 0 ? actual === 0 : close(actual, v.expected, 1e-9));
    return { group: v.group, name: v.name, expected: String(v.expected), actual: String(actual), ok };
  });
}

const pLabel = (p, log10p) => (p >= 1e-300 ? (p < 0.001 ? p.toExponential(2) : p.toFixed(4)) : `10^${log10p.toFixed(1)}`);
const num = (v, digits = 6) => (v === null || v === undefined || Number.isNaN(v) ? 'n/a' : Number(v.toPrecision(digits)).toString());

/**
 * Command line: node homework9.js [--lambda 2] [--T 100] [--R 2000]
 * [--seed 2026] [--k 5] [--data anscombe1 | anscombe2 | anscombe3 |
 * anscombe4 | galton | simulated | nslkdd] [--file points.csv [--header]]
 * [--x src_bytes] [--y dst_bytes] [--class all] [--log] [--n 100] [--c 1]
 * [--sigma 0.5] [--shift 0] [--rn 4] [--eps 1]. --rn is the size of the
 * samples of the law of r (1.9), --eps the size of the attacker's move
 * (1.10). --file reads any two columns (comma,
 * semicolon, tab or spaces; decimal point or comma); the program that adds
 * the command line passes readFile. Options are checked strictly: anything
 * unknown or malformed prints the usage.
 */
export function runCli(argv, print = console.log, readFile = null) {
  const usage = () => {
    print('usage: node homework9.js [--lambda 2] [--T 100] [--R 2000] [--seed 2026] [--k 5]');
    print('       [--data anscombe1|anscombe2|anscombe3|anscombe4|galton|simulated|nslkdd] [--file points.csv [--header]]');
    print(`       [--x ${DEFAULT_NSL.x}] [--y ${DEFAULT_NSL.y}] [--class all|${CLASSES.join('|')}] [--log] [--n 100] [--c 1] [--sigma 0.5] [--shift 0]`);
    print(`       [--rn ${R_SIZE_DEFAULT}] [--eps ${ATTACK_DEFAULT.eps}]`);
    print(`       lambda from ${LIMITS.lambda[0]} to ${LIMITS.lambda[1]}; T from ${LIMITS.horizon[0]} to ${LIMITS.horizon[1]} with lambda T at most 10^6; R from ${LIMITS.repetitions[0]} to ${LIMITS.repetitions[1]}; k one of ${ORDERS.join(', ')};`);
    print(`       rn one of ${R_SIZES.join(', ')}; eps from 0 to 3.`);
    return 1;
  };
  const o = { lambda: PROCESS_DEFAULT.lambda, T: PROCESS_DEFAULT.T, R: PROCESS_DEFAULT.R, seed: DEFAULT_SEED, k: ORDER_DEFAULT, data: 'anscombe2', file: null, header: false, x: DEFAULT_NSL.x, y: DEFAULT_NSL.y, cls: 'all', log: false, n: SIM_DEFAULT.n, c: SIM_DEFAULT.c, sigma: SIM_DEFAULT.sigma, shift: SIM_DEFAULT.shift, rn: R_SIZE_DEFAULT, eps: ATTACK_DEFAULT.eps };
  const DATA = ['anscombe1', 'anscombe2', 'anscombe3', 'anscombe4', 'galton', 'simulated', 'nslkdd'];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = argv[i + 1];
    const number = (range) => (value === undefined ? { ok: false } : parseNumber(value, range));
    const integer = (range) => (value === undefined ? { ok: false } : parseInteger(value, range));
    if (arg === '--log') o.log = true;
    else if (arg === '--header') o.header = true;
    else if (arg === '--data' && DATA.includes(value)) o.data = argv[++i];
    else if (arg === '--file' && value !== undefined && readFile) {
      o.file = value;
      o.data = 'file';
      i++;
    } else if ((arg === '--x' || arg === '--y') && NSL_VARIABLES.includes(value)) o[arg.slice(2)] = argv[++i];
    else if (arg === '--class' && (value === 'all' || CLASSES.includes(value))) o.cls = argv[++i];
    else if (arg === '--lambda' && number(LIMITS.lambda).ok) o.lambda = number(LIMITS.lambda).value + 0 * i++;
    else if (arg === '--T' && number(LIMITS.horizon).ok) o.T = number(LIMITS.horizon).value + 0 * i++;
    else if (arg === '--R' && integer(LIMITS.repetitions).ok) o.R = integer(LIMITS.repetitions).value + 0 * i++;
    else if (arg === '--seed' && integer(LIMITS.seed).ok) o.seed = integer(LIMITS.seed).value + 0 * i++;
    else if (arg === '--k' && integer([1, 50]).ok && ORDERS.includes(integer([1, 50]).value)) o.k = integer([1, 50]).value + 0 * i++;
    else if (arg === '--n' && integer([3, 100000]).ok) o.n = integer([3, 100000]).value + 0 * i++;
    else if (arg === '--c' && number([-100, 100]).ok) o.c = number([-100, 100]).value + 0 * i++;
    else if (arg === '--sigma' && number([0, 100]).ok) o.sigma = number([0, 100]).value + 0 * i++;
    else if (arg === '--shift' && number([-100, 100]).ok) o.shift = number([-100, 100]).value + 0 * i++;
    else if (arg === '--rn' && integer([4, 30]).ok && R_SIZES.includes(integer([4, 30]).value)) o.rn = integer([4, 30]).value + 0 * i++;
    else if (arg === '--eps' && number([0, 3]).ok) o.eps = number([0, 3]).value + 0 * i++;
    else return usage();
  }
  if (o.lambda * o.T > 1e6) return usage();
  print('Homework #9 - Statistics: the Poisson process, and the regression with a parabola');
  print('');
  print(`Exercise 1. A Poisson process of rate lambda = ${o.lambda} per second on (0, ${o.T}], seed ${o.seed}.`);
  const path = simulateProcess({ lambda: o.lambda, T: o.T, seed: o.seed });
  print(`  One path: ${path.length} arrivals (expected ${num(o.lambda * o.T)}).`);
  if (path.length >= 3) {
    const g = gapAnalysis(gapsOf(path), o.lambda);
    print(`  Gaps: mean ${num(g.mean)} (1/lambda = ${num(1 / o.lambda)}), coefficient of variation ${num(g.cv)} (1 for Exp(lambda))`);
    print(`  KS against Exp(lambda): D = ${num(g.ks.D)}, p = ${pLabel(g.ks.p, g.ks.log10p)} (${g.ks.method}); Ljung-Box with ${g.lb.H} lags: Q = ${num(g.lb.Q)}, p = ${pLabel(g.lb.p, g.lb.log10p)}`);
    const u = uniformAnalysis(path, o.T);
    print(`  Given N(T), T_i/T against the uniform law: D = ${num(u.ks.D)}, p = ${pLabel(u.ks.p, u.ks.log10p)}`);
  }
  const rep = replications({ lambda: o.lambda, T: o.T, R: o.R, seed: o.seed });
  const ord = orderAnalysis(rep.times[ORDERS.indexOf(o.k)], o.k, o.lambda);
  print(`  ${o.R} repetitions: T_${o.k} has mean ${num(ord.mean)} (k/lambda = ${num(ord.theoryMean)}) and variance ${num(ord.variance)} (k/lambda^2 = ${num(ord.theoryVariance)})`);
  print(`  KS of T_${o.k} against Gamma(${o.k}, lambda): D = ${num(ord.ks.D)}, p = ${pLabel(ord.ks.p, ord.ks.log10p)}`);
  const fit = poissonFitTest(rep.counts, o.lambda * o.T);
  const disp = dispersionTest(rep.counts);
  print(`  N(T): chi-square against Poisson(lambda T) = ${num(fit.X2)} on ${fit.df} df, p = ${pLabel(fit.p, fit.log10p)}; dispersion variance/mean = ${num(disp.ratio)}, p = ${pLabel(disp.p, disp.log10p)}`);
  print('');
  print(`  The laboratory of the thesis (${LAB.url}):`);
  for (const s of labSets().filter((x) => x.kind !== 'host')) {
    const a = labAnalysis(s.gaps);
    print(`    ${s.key === 'benign' ? 'benign hosts merged' : s.key}: ${a.n} gaps, mean ${num(a.mean)} s, coefficient of variation ${num(a.cv)}, KS D = ${num(a.ks.D)}, p = ${pLabel(a.ks.p, a.ks.log10p)} (rate known)`);
  }
  print('');
  print('Exercise 1.B. Cauchy-Schwarz, the normalization of r, Hoelder.');
  const pair = holderPair();
  const cs = holderSides(pair.xs, pair.ys, 2, pair.weights);
  const m = bivariate(inequalityColumn(HOLDER_PAIR[0]), inequalityColumn(HOLDER_PAIR[1]));
  print(`  NSL-KDD, ${HOLDER_PAIR.join(' and ')} in logarithms (${m.n} coordinates): |x.y| = ${num(Math.abs(cs.dot))} <= ||x|| ||y|| = ${num(cs.bound)}, cosine ${num(cs.ratio)}; Pearson's r = ${num(m.r)}, the cosine of the centred vectors.`);
  const ans = [0, 1, 2, 3].map((k) => {
    const a = anscombeSet(k);
    const e = trianglesExact(a.xs, a.ys);
    return { r: bivariate(a.xs, a.ys).r, exact: e.cauchyBinet && e.centred };
  });
  print(`  Anscombe I to IV: 1 - r^2 = ${ans.map((a) => num(1 - a.r * a.r)).join(', ')}, the sum of (2A)^2 over the 165 triangles divided by n Sxx Syy; exactly, in whole numbers: ${ans.map((a) => yes(a.exact)).join(' ')}.`);
  const law = rLaw(o.rn, R_REPLICAS, o.seed);
  print(`  The law of r for ${law.R} samples of ${o.rn} independent normal pairs: mean ${num(law.mean)} (0), variance ${num(law.variance)} (1/(n - 1) = ${num(law.theoryVariance)}); KS against (1 + r)/2 ~ Beta(${num(o.rn / 2 - 1)}, ${num(o.rn / 2 - 1)}): D = ${num(law.ks.D)}, p = ${pLabel(law.ks.p, law.ks.log10p)}; P(|r| >= 0.5) = ${num(2 * (1 - rCdf(0.5, o.rn)))}.`);
  print(`  Hoelder on the same pair, |x.y|/(||x||_p ||y||_q): ${holderRows().map((h) => `p = ${h.p === Infinity ? 'inf' : h.p}: ${num(h.ratio, 4)}`).join(', ')}.`);
  const detectors = [linearDetector(DETECTOR_PAIR), fullDetector()];
  print(`  A linear detector (least squares on the standardized columns, alarm when b + w.z > 0): on ${DETECTOR_PAIR.join(' and ')}, ${detectors[0].detected} of ${detectors[0].attacks} attacks detected and ${detectors[0].falseAlarms} false alarms; on all ${detectors[1].columns.length} columns, ${detectors[1].detected} and ${detectors[1].falseAlarms}.`);
  for (const det of detectors) {
    const shares = ATTACK_PS.map((p) => {
      const e = evasion(det, p, [o.eps]);
      return `l^${p === Infinity ? 'inf' : p} ${(100 * e.shares[0]).toFixed(1)}% (||w||_q = ${num(e.normW, 4)})`;
    });
    print(`  The worst move of size ${o.eps}, which lowers the score by eps ||w||_q, takes below the threshold (${det.columns.length} columns): ${shares.join(', ')}.`);
  }
  print('');
  let xs;
  let ys;
  let label;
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
    label = `${o.file}, ${xs.length} points`;
  } else if (o.data === 'simulated') {
    ({ xs, ys } = quadraticSample(o.n, o.c, o.sigma, o.shift, o.seed));
    label = `${o.n} points, y = 1 + x/2 + ${o.c} x^2 + ${o.sigma} Z, x uniform on [${o.shift - 1}, ${o.shift + 1}], seed ${o.seed}`;
  } else if (o.data === 'nslkdd') {
    if (o.x === o.y) return usage();
    ({ xs, ys } = nslPair(o.x, o.y, { cls: o.cls, transform: o.log ? 'log' : 'none' }));
    label = `NSL-KDD, ${o.x} and ${o.y}${o.log ? ' in logarithms' : ''} (${xs.length}). ${SOURCE.paper}. ${SOURCE.url}`;
  } else if (o.data === 'galton') {
    ({ xs, ys } = galtonData());
    label = `${GALTON.source}, 928 children`;
  } else {
    const k = Number(o.data.slice(-1)) - 1;
    ({ xs, ys } = anscombeSet(k));
    label = `set ${['I', 'II', 'III', 'IV'][k]} of ${ANSCOMBE.source}`;
  }
  print(`Exercise 2. Data: ${label}`);
  const q = quadraticModel(xs, ys);
  if (q.m.r === null) {
    print('  One of the two columns is constant: no regression.');
    return 1;
  }
  const signed = (v, digits) => (v < 0 ? `- ${num(-v, digits)}` : `+ ${num(v, digits)}`);
  print(`  Line: y = ${num(q.line.coef[0], 8)} ${signed(q.line.coef[1], 8)} x, r = ${num(q.m.r, 8)}, r^2 = ${num(q.r2, 10)}`);
  if (!q.identifiable) print(`  x takes ${q.distinct} distinct values: the parabola is not unique, and R^2 = r^2.`);
  else {
    const [a, b, c] = q.parabola.coef;
    print(`  Parabola: y = ${num(a, 8)} ${signed(b, 8)} x ${signed(c, 8)} x^2, R^2 = ${num(q.R2, 10)}`);
    print(`  R^2 - r^2 = ${num(q.gap)} = (1 - r^2) rho^2 with the partial correlation rho(y, x^2 | x) = ${num(q.partial)}; corr(y, y hat)^2 = ${num(q.fitCorr2, 10)}`);
    print(`  F test of c = 0: F = ${num(q.F)} on 1 and ${q.df} df, p = ${pLabel(q.pF, q.log10pF)}; adjusted R^2 ${num(q.adjLine)} (line) and ${num(q.adjParabola)} (parabola)`);
  }
  const e = exactQuadratic(xs, ys);
  if (e.ok) print(`  Exact arithmetic: R^2 = ${e.R2text}, r^2 = ${e.r2text}; corr(y, y hat)^2 = R^2 exactly: ${e.fitEqual ? 'yes' : 'NO'}; R^2 = r^2 + (1 - r^2) rho^2 exactly: ${e.decompositionEqual ? 'yes' : 'NO'}`);
  print('');
  const checks = verifyAll();
  const failed = checks.filter((v) => !v.ok);
  print(`Checks: ${checks.length - failed.length} of ${checks.length} passed (SciPy 1.17.1, mpmath, NumPy, Python fractions and an independent Python port).`);
  for (const v of failed) print(`  FAILED ${v.name}: expected ${v.expected}, got ${v.actual}`);
  return failed.length ? 1 : 0;
}
