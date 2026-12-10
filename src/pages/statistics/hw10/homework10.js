// src/pages/statistics/hw10/homework10.js
// Homework #10 di Statistics: la libreria dei calcoli. E' lo scheletro
// pronto prima della consegna, con quello che ogni homework riusa: il
// generatore, messo alla prova su un campione (la media e la forma), le
// leggi dei due test, l'istogramma con la vista ingrandita e l'etichetta
// sotto il puntatore, le verifiche e la riga di comando. Quando arriva la
// consegna i calcoli del compito entrano qui, e gli altri grafici (le righe,
// il piano) accanto all'istogramma, nella forma di hw9/homework9.js.
//
// Lo stesso file serve la pagina (import) e il programma scaricabile
// (homework10.js da solo, anche con node homework10.js): niente DOM fuori
// dalle funzioni di disegno, niente dipendenze. I valori di riferimento
// delle verifiche vengono dal codice C dei due generatori, da una copia
// indipendente in Python dei flussi e del campione, da SciPy e da mpmath.

const fail = (message) => {
  throw new RangeError(message);
};

// ---------------------------------------------------------------------------
// 1. I parametri
// ---------------------------------------------------------------------------

/** The seed of every random choice of the page. */
export const DEFAULT_SEED = 2026;

/** The level of the tests of the page. */
export const SIGNIFICANCE = 0.05;

/** The sizes of the sample the page offers, and the one it opens with. */
export const SAMPLE_SIZES = Object.freeze([100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000]);
export const DEFAULT_SIZE = 2000;

/** The ranges the command line accepts. */
export const LIMITS = Object.freeze({
  seed: Object.freeze([0, 4294967295]),
  n: Object.freeze([100, 1000000]),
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

// ---------------------------------------------------------------------------
// 2. Il generatore: SplitMix64 e xoshiro128** (Vigna), come negli Homework #3-#9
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

/** The streams of the page: 'main' first (the one checked against Python), then one for every simulation of the task, so that adding one leaves the others as they were. */
export const STREAMS = Object.freeze(['main']);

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

// ---------------------------------------------------------------------------
// 3. Le leggi dei test: la normale e il chi quadrato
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

/** P(chi^2_df >= x), with its base-10 logarithm. */
export function chiSquareTest(x, df) {
  if (Number.isNaN(x)) return { p: NaN, log10p: NaN };
  if (!(x > 0)) return { p: 1, log10p: 0 };
  const g = gammaRegularized(df / 2, x / 2);
  return { p: g.Q, log10p: g.lnQ / Math.LN10 };
}

// ---------------------------------------------------------------------------
// 4. Il campione della pagina, e i due test sul generatore
// ---------------------------------------------------------------------------

/**
 * The two laws of the sample: how a value is drawn, the distribution
 * function and the density, the mean and the variance, and the classes of
 * the histogram, `bins` of equal width from `lo` to `hi`. With `open` the
 * two outer classes also hold the values beyond them.
 */
export const LAWS = Object.freeze({
  uniform: Object.freeze({ lo: 0, hi: 1, bins: 20, open: false, mean: 0.5, variance: 1 / 12, cdf: (x) => Math.min(1, Math.max(0, x)), pdf: () => 1, sampler: (next) => () => uniform53(next) }),
  normal: Object.freeze({ lo: -4, hi: 4, bins: 32, open: true, mean: 0, variance: 1, cdf: normalCdf, pdf: phi, sampler: normalSampler }),
});

/** The edge k of the classes of a law, from 0 to bins. */
export const classEdge = (law, k) => law.lo + ((law.hi - law.lo) * k) / law.bins;

/** The probability of every class of a law; the outer ones reach the ends of the line. */
export function classProbabilities(law) {
  const below = (k) => {
    if (k === 0) return 0;
    return k === law.bins ? 1 : law.cdf(classEdge(law, k));
  };
  return Array.from({ length: law.bins }, (_, k) => below(k + 1) - below(k));
}

/** The fewest values a class of the chi-square test must expect. */
export const MIN_EXPECTED = 5;

/**
 * The chi-square test of fit, sum (O - E)^2 / E: the counts of the classes
 * against the values they expect. Neighbouring classes are joined, from the
 * left, until each expects at least MIN_EXPECTED values, and what is left
 * at the end joins the last one; df is their number less one.
 */
export function chiSquareFit(observed, expected) {
  const joined = [];
  let O = 0;
  let E = 0;
  observed.forEach((count, k) => {
    O += count;
    E += expected[k];
    // the tolerance: 100 values in 20 equal classes expect 5 each, up to the rounding
    if (E >= MIN_EXPECTED - 1e-9) {
      joined.push([O, E]);
      O = 0;
      E = 0;
    }
  });
  if (E > 0 && joined.length) {
    joined[joined.length - 1][0] += O;
    joined[joined.length - 1][1] += E;
  }
  const X2 = joined.reduce((sum, [o, e]) => sum + (o - e) ** 2 / e, 0);
  const df = joined.length - 1;
  return { X2, df, ...chiSquareTest(X2, df) };
}

/**
 * The sample of the page: `n` values of a law from the main stream,
 * repetition `draw` (another repetition is another sample, and the same
 * seed always gives the same one). It keeps the class of every value, in the
 * order of the generator, for the animation that adds them one after the
 * other; mean and variance by Welford's recurrences; and two tests of the
 * generator: the mean against the one of the law, whose variance is known,
 * and the counts of the classes against the expected ones.
 */
export function drawSample({ law: key = 'uniform', n = DEFAULT_SIZE, draw = 0, seed = DEFAULT_SEED } = {}) {
  const law = LAWS[key];
  if (!law) fail(`unknown law ${key}`);
  const value = law.sampler(generator(seed, 'main', draw));
  const classes = new Uint8Array(n);
  const counts = new Array(law.bins).fill(0);
  let mean = 0;
  let squares = 0;
  for (let i = 0; i < n; i++) {
    const x = value();
    const delta = x - mean;
    mean += delta / (i + 1);
    squares += delta * (x - mean);
    const k = Math.min(law.bins - 1, Math.max(0, Math.floor(((x - law.lo) * law.bins) / (law.hi - law.lo))));
    classes[i] = k;
    counts[k] += 1;
  }
  const probabilities = classProbabilities(law);
  const z = (mean - law.mean) / Math.sqrt(law.variance / n);
  return {
    law: key,
    n,
    draw,
    seed,
    classes,
    counts,
    probabilities,
    mean,
    variance: squares / (n - 1),
    meanTest: { z, ...normalTwoSided(z) },
    shapeTest: chiSquareFit(counts, probabilities.map((p) => p * n)),
  };
}

// ---------------------------------------------------------------------------
// 5. Il grafico: l'istogramma, la sua vista ingrandita, l'etichetta sotto il puntatore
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

/** A colour of a layer: an index of palette.series, or the name of a colour of the palette. */
const colorOf = (pal, c) => (typeof c === 'number' ? pal.series[c % pal.series.length] : pal[c] || c);

const HIST_ASPECT = 0.56;
const HIST_MARGIN = { left: 44, right: 12, top: 10, bottom: 24 };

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

// --- Le cinque funzioni che il kit dei grafici chiede a ogni libreria: un
// tipo di grafico nuovo aggiunge il suo caso a ognuna

/** The height of the canvas of a chart at this width. */
export const chartHeight = (draw, data, width) => histLayout(data, width).height;

/**
 * Where the plot of a chart lies on a canvas of this width, and the values
 * it shows: { plot: { x, y, w, h } in CSS pixels, x: { min, max, log }, y:
 * { min, max, log }, zoom }, or null for a chart that cannot be zoomed. The
 * interactive charts (chartkit) convert the pointer into values with it.
 */
export function chartFrame(draw, data, width) {
  if (draw !== drawHistogram) return null;
  const L = histLayout(data, width);
  return { plot: { x: L.margin.left, y: L.margin.top, w: L.w, h: L.h }, x: { min: data.x0, max: data.x1, log: false }, y: { min: data.yMin || 0, max: histTop(data), log: false }, zoom: 'xy' };
}

/**
 * The same data drawn in another view, { x: [lo, hi] or null, y: [lo, hi]
 * or null } in the units of the axes: the range and the ticks of every
 * axis given, the rest unchanged.
 */
export function withView(draw, data, view) {
  if (draw !== drawHistogram || !view) return data;
  const out = { ...data };
  if (view.x) Object.assign(out, { x0: view.x[0], x1: view.x[1], xTicks: niceTicks(view.x[0], view.x[1], 5) });
  if (view.y) Object.assign(out, { yMin: view.y[0], yMax: view.y[1], yTicks: niceTicks(view.y[0], view.y[1], 5) });
  return out;
}

/** What the pointer hits on the bar `index`: the bar itself, the number of values drawn (`total`) and the rectangle to outline. */
function barHit(data, width, index) {
  const { margin, h, px } = histLayout(data, width);
  const bar = data.bars[index];
  return { kind: 'bar', index, bar, total: data.total, rect: { x: px(bar.from), y: margin.top, width: Math.max(2, px(bar.to) - px(bar.from)), height: h } };
}

/**
 * The bar under the point (x, y) of a chart drawn at this width, in CSS
 * pixels from its top left corner; null outside the plot, or when the
 * legend hides the bars. The bar is the one on screen: while the animation
 * runs its counts are those of the values added so far.
 */
export function chartHitTest(draw, data, width, x, y) {
  if (draw !== drawHistogram || (data.hidden || []).includes('bars')) return null;
  const { margin, w, h, px } = histLayout(data, width);
  if (x < margin.left || x > margin.left + w || y < margin.top || y > margin.top + h) return null;
  const index = data.bars.findIndex((b) => x >= px(b.from) && x < px(b.to));
  return index < 0 ? null : barHit(data, width, index);
}

/** The reverse of chartHitTest: what the pointer would hit on the bar `index`, for the row of a table tied to the chart. */
export function chartHitAt(draw, data, width, index) {
  return draw === drawHistogram && data.bars[index] ? barHit(data, width, index) : null;
}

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
// 6. Le verifiche
// ---------------------------------------------------------------------------

/*
 * Independent references: the two generators against their C code, the main
 * stream, Box-Muller and the samples against a Python port of the same
 * algorithms (the moments from exact fractions, the tests from SciPy
 * 1.17.1), the laws against mpmath at 40 digits. The checks of the task join
 * them when it arrives, each in its group.
 */
const sampleOf = (law) => drawSample({ law, n: 2000 });
const first = (next, count) => Array.from({ length: count }, () => next()).join(' ');

export const CHECK_VECTORS = Object.freeze([
  { group: 'generator', name: 'xoshiro128** from (1, 2, 3, 4) (the C code of Blackman and Vigna)', expected: '11520 0 5927040 70819200 2031721883 1637235492', compute: () => first(xoshiro128ss(1, 2, 3, 4), 6) },
  { group: 'generator', name: 'SplitMix64 from 0 (the C code of Vigna)', expected: '16294208416658607535 7960286522194355700 487617019471545679', compute: () => first(splitMix64(0), 3) },
  { group: 'generator', name: 'The main stream, seed 2026 (Python)', expected: '1441997221 504457382 1212262897 368519188', compute: () => first(generator(2026, 'main', 0), 4) },
  { group: 'generator', name: 'Box-Muller: the first two normal values, seed 2026 (Python)', expected: '-0.2973509092608619 1.447208380667575', compute: () => first(normalSampler(generator(2026, 'main', 0)), 2) },
  { group: 'sample', name: '2,000 uniform values: the mean (Python, exact fractions)', expected: 0.4932410572645551, compute: () => sampleOf('uniform').mean },
  { group: 'sample', name: '2,000 uniform values: the variance (Python, exact fractions)', expected: 0.08184744328086511, compute: () => sampleOf('uniform').variance },
  { group: 'sample', name: '2,000 uniform values: the counts of the 20 classes (Python)', expected: '85 121 95 107 99 104 112 98 97 94 108 92 110 112 97 88 80 116 105 80', compute: () => sampleOf('uniform').counts.join(' ') },
  { group: 'sample', name: '2,000 uniform values: the p-value of the mean (SciPy)', expected: 0.2950576531371013, compute: () => sampleOf('uniform').meanTest.p },
  { group: 'sample', name: '2,000 uniform values: the chi-square of the classes (SciPy)', expected: 25.56, compute: () => sampleOf('uniform').shapeTest.X2 },
  { group: 'sample', name: '2,000 uniform values: the p-value of the chi-square, 19 degrees of freedom (SciPy)', expected: 0.14292288369684075, compute: () => sampleOf('uniform').shapeTest.p },
  { group: 'sample', name: '2,000 normal values: the mean (Python, exact fractions)', expected: 0.018595391877281254, compute: () => sampleOf('normal').mean },
  { group: 'sample', name: '2,000 normal values: the variance (Python, exact fractions)', expected: 0.9985102901873543, compute: () => sampleOf('normal').variance },
  { group: 'sample', name: '2,000 normal values: the counts of the 32 classes (Python)', expected: '0 0 0 1 3 8 10 16 37 59 81 101 145 173 176 175 172 182 173 153 111 88 58 32 31 9 4 2 0 0 0 0', compute: () => sampleOf('normal').counts.join(' ') },
  { group: 'sample', name: '2,000 normal values: the p-value of the mean (SciPy)', expected: 0.4056284347336736, compute: () => sampleOf('normal').meanTest.p },
  { group: 'sample', name: '2,000 normal values: the chi-square of the joined classes (SciPy)', expected: 25.030092735251454, compute: () => sampleOf('normal').shapeTest.X2 },
  { group: 'sample', name: '2,000 normal values: the p-value of the chi-square, 23 degrees of freedom (SciPy)', expected: 0.3487356076544719, compute: () => sampleOf('normal').shapeTest.p },
  { group: 'laws', name: 'P(Z <= 1.96) for the standard normal law (mpmath)', expected: 0.9750021048517795, compute: () => normalCdf(1.96) },
  { group: 'laws', name: 'P(Z <= -5) for the standard normal law (mpmath)', expected: 2.866515718791939e-7, compute: () => normalCdf(-5) },
  { group: 'laws', name: 'P(|Z| >= 2.5) for the standard normal law (mpmath)', expected: 0.01241933065155227, compute: () => normalTwoSided(2.5).p },
  { group: 'laws', name: 'P(X >= 30.1) for the chi-square law with 19 degrees of freedom (mpmath)', expected: 0.050539497749844134, compute: () => chiSquareTest(30.1, 19).p },
  { group: 'laws', name: 'P(X >= 10) for the chi-square law with 27 degrees of freedom (mpmath)', expected: 0.9988030389205591, compute: () => chiSquareTest(10, 27).p },
]);

/** The groups of the checks, in the order the page shows them. */
export const CHECK_GROUPS = Object.freeze(['generator', 'sample', 'laws']);

/** Every check, with what was expected and what came out: equal strings, or numbers within a relative error of 10^-9. */
export function verifyAll() {
  return CHECK_VECTORS.map((v) => {
    const actual = v.compute();
    const ok = typeof v.expected === 'string' ? actual === v.expected : Math.abs(actual - v.expected) <= 1e-9 * Math.abs(v.expected);
    return { group: v.group, name: v.name, expected: String(v.expected), actual: String(actual), ok };
  });
}

// ---------------------------------------------------------------------------
// 7. La riga di comando
// ---------------------------------------------------------------------------

/**
 * Command line: node homework10.js [--law uniform|normal] [--n 2000]
 * [--seed 2026 | --random-seed]. Options are checked strictly: anything
 * unknown or malformed prints the usage.
 */
export function runCli(argv, print = console.log) {
  const usage = () => {
    print(`usage: node homework10.js [--law ${Object.keys(LAWS).join('|')}] [--n ${DEFAULT_SIZE}] [--seed ${DEFAULT_SEED} | --random-seed]`);
    print(`       n from ${LIMITS.n[0]} to ${LIMITS.n[1]}, seed from ${LIMITS.seed[0]} to ${LIMITS.seed[1]}.`);
    return 1;
  };
  const options = { law: 'uniform', n: DEFAULT_SIZE, seed: DEFAULT_SEED };
  for (let i = 0; i < argv.length; i++) {
    const name = argv[i].slice(2);
    const value = argv[i + 1];
    if (argv[i] === '--random-seed') {
      options.seed = randomSeed();
      continue;
    }
    if (argv[i] === '--law' && Object.keys(LAWS).includes(value)) options.law = value;
    else if ((argv[i] === '--n' || argv[i] === '--seed') && parseInteger(value ?? '', LIMITS[name]).ok) options[name] = Number(value);
    else return usage();
    i++;
  }
  print('Homework #10 - Statistics');
  print('The assignment has not arrived yet: this is the skeleton of the program.');
  print('');
  const checks = verifyAll();
  const failed = checks.filter((c) => !c.ok);
  print(`Checks: ${checks.length - failed.length} of ${checks.length} passed (the generators against their C code, the samples against Python and SciPy, the laws against mpmath).`);
  for (const c of failed) print(`  FAILED ${c.name}: expected ${c.expected}, got ${c.actual}`);
  const law = LAWS[options.law];
  const s = drawSample(options);
  const verdict = (p) => `p = ${p.toFixed(4)}, ${p < SIGNIFICANCE ? 'rejected' : 'not rejected'} at the ${100 * SIGNIFICANCE}% level`;
  print('');
  print(`The generator, seed ${s.seed}: ${s.n} ${options.law === 'uniform' ? 'uniform values on (0, 1)' : 'standard normal values'}`);
  print(`  mean ${s.mean.toFixed(6)} (expected ${law.mean.toFixed(6)}), variance ${s.variance.toFixed(6)} (expected ${law.variance.toFixed(6)})`);
  print(`  the mean:  z = ${s.meanTest.z.toFixed(4)}, ${verdict(s.meanTest.p)}`);
  print(`  the shape: chi-square = ${s.shapeTest.X2.toFixed(4)} with ${s.shapeTest.df} degrees of freedom, ${verdict(s.shapeTest.p)}`);
  return failed.length ? 1 : 0;
}
