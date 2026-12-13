/*
 * Homework #1 - Exercise 2 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework2.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-2
 */

(function () {
'use strict';

var kitView$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitView.js
// La matematica delle viste di un grafico interattivo: quale parte degli
// assi si vede, come cambia con lo zoom e con lo spostamento, e la
// conversione fra i pixel del riquadro e i valori. Niente DOM: sono funzioni
// pure, che servono identiche alla pagina e al programma scaricabile.
//
// Una vista e' { x: [lo, hi] o null, y: [lo, hi] o null } nelle unita' degli
// assi; null su un asse vuol dire "tutto". Il riquadro (frame) e' quello che
// la libreria di ogni homework descrive con chartFrame(): { plot: { x, y, w,
// h }, x: { min, max, log } o null, y: { min, max, log }, zoom: 'xy' o 'y' }.
// Sugli assi logaritmici i conti si fanno sui logaritmi, cosi' lo zoom e lo
// spostamento hanno lo stesso effetto in ogni punto dell'asse.

/** How far the view can be enlarged: a thousandth of the whole axis. */
const MIN_SPAN = 1e-3;

const fwd = (axis, v) => (axis.log ? Math.log10(v) : v);
const back = (axis, t) => (axis.log ? 10 ** t : t);

/** The pixel of the value v on an axis drawn from p0 (its min) to p1 (its max). */
function toPixel(axis, v, p0, p1) {
  const lo = fwd(axis, axis.min);
  const hi = fwd(axis, axis.max);
  return p0 + ((fwd(axis, v) - lo) / (hi - lo)) * (p1 - p0);
}

/** The value of the pixel p on an axis drawn from p0 (its min) to p1 (its max). */
function toValue(axis, p, p0, p1) {
  const lo = fwd(axis, axis.min);
  const hi = fwd(axis, axis.max);
  return back(axis, lo + ((p - p0) / (p1 - p0)) * (hi - lo));
}

/** Whether the point (x, y), in CSS pixels of the canvas, lies in the plot. */
const inPlot = (frame, x, y, slack = 0) => !!frame && x >= frame.plot.x - slack && x <= frame.plot.x + frame.plot.w + slack && y >= frame.plot.y - slack && y <= frame.plot.y + frame.plot.h + slack;

/** The values under the point (x, y): { x, y }, with null on an axis without values (categories). */
function valueAt(frame, x, y) {
  const { plot } = frame;
  return {
    x: frame.x ? toValue(frame.x, x, plot.x, plot.x + plot.w) : null,
    y: toValue(frame.y, y, plot.y + plot.h, plot.y),
  };
}

/** The pixels of the values { x, y } (either may be null). */
function pixelAt(frame, x, y) {
  const { plot } = frame;
  return {
    x: x === null || !frame.x ? null : toPixel(frame.x, x, plot.x, plot.x + plot.w),
    y: y === null ? null : toPixel(frame.y, y, plot.y + plot.h, plot.y),
  };
}

/** The whole extent of the data of a frame drawn without a view: the limits zoom and panning stay within. */
const fullView = (frame) => ({ x: frame.x ? [frame.x.min, frame.x.max] : null, y: [frame.y.min, frame.y.max] });

const axesOf = (zoom) => ({ x: zoom === 'xy' || zoom === 'x', y: zoom === 'xy' || zoom === 'y' });

/** One axis of a view, kept inside the whole axis and no narrower than MIN_SPAN of it; the full axis becomes null. */
function clampAxis(range, full, axis) {
  if (!range || !full) return null;
  const f0 = fwd(axis, full[0]);
  const f1 = fwd(axis, full[1]);
  const whole = f1 - f0;
  let a = fwd(axis, range[0]);
  let b = fwd(axis, range[1]);
  if (b - a >= whole * (1 - 1e-9)) return null;
  const span = Math.max(b - a, whole * MIN_SPAN);
  const mid = (a + b) / 2;
  a = mid - span / 2;
  b = mid + span / 2;
  if (a < f0) [a, b] = [f0, f0 + span];
  if (b > f1) [a, b] = [f1 - span, f1];
  return [back(axis, a), back(axis, b)];
}

/** A view kept inside the whole data; null when it shows everything. */
function clampView(view, frameAxes, full) {
  if (!view) return null;
  const x = frameAxes.x ? clampAxis(view.x, full.x, frameAxes.x) : null;
  const y = clampAxis(view.y, full.y, frameAxes.y);
  return x || y ? { x, y } : null;
}

/** The range an axis shows now: the view's, or the whole one. */
const current = (view, full, key) => (view && view[key]) || full[key];

/** Zooms one axis by k (k > 1 enlarges) about the value c. */
function zoomAxis(range, axis, c, k) {
  const a = fwd(axis, range[0]);
  const b = fwd(axis, range[1]);
  const t = fwd(axis, c);
  return [back(axis, t - (t - a) / k), back(axis, t + (b - t) / k)];
}

/**
 * The view zoomed by k (k > 1 enlarges, k < 1 shrinks) about the pixel (px,
 * py) of the plot, on the axes the chart allows (frame.zoom); `frame` is
 * the frame of the chart as drawn now, `full` its whole extent.
 */
function zoomView(view, frame, full, px, py, k) {
  const allowed = axesOf(frame.zoom);
  const at = valueAt(frame, px, py);
  const next = { x: null, y: null };
  if (allowed.x && frame.x) next.x = zoomAxis(current(view, full, 'x'), frame.x, at.x, k);
  else if (view && view.x) next.x = view.x;
  if (allowed.y) next.y = zoomAxis(current(view, full, 'y'), frame.y, at.y, k);
  else if (view && view.y) next.y = view.y;
  return clampView(next, frame, full);
}

/** The view moved by (dx, dy) pixels of the plot: the data follow the pointer. */
function panView(view, frame, full, dx, dy) {
  if (!view) return null;
  const allowed = axesOf(frame.zoom);
  const shift = (range, axis, pixels, size) => {
    const a = fwd(axis, range[0]);
    const b = fwd(axis, range[1]);
    const d = (pixels / size) * (b - a);
    return [back(axis, a - d), back(axis, b - d)];
  };
  const next = { x: view.x, y: view.y };
  if (allowed.x && frame.x && view.x) next.x = shift(view.x, frame.x, dx, frame.plot.w);
  if (allowed.y && view.y) next.y = shift(view.y, frame.y, -dy, frame.plot.h);
  // keep the span while moving: clampAxis would shrink a view pushed against the edge
  const keep = (range, full, axis) => {
    if (!range) return null;
    const f0 = fwd(axis, full[0]);
    const f1 = fwd(axis, full[1]);
    let a = fwd(axis, range[0]);
    let b = fwd(axis, range[1]);
    if (a < f0) [a, b] = [f0, f0 + (b - a)];
    if (b > f1) [a, b] = [f1 - (b - a), f1];
    return [back(axis, a), back(axis, b)];
  };
  return { x: frame.x ? keep(next.x, full.x, frame.x) : null, y: keep(next.y, full.y, frame.y) };
}

/** The view of the rectangle selected from (x0, y0) to (x1, y1), in pixels, on the axes the chart allows. */
function boxView(view, frame, full, x0, y0, x1, y1) {
  const allowed = axesOf(frame.zoom);
  const a = valueAt(frame, Math.min(x0, x1), Math.max(y0, y1));
  const b = valueAt(frame, Math.max(x0, x1), Math.min(y0, y1));
  return clampView(
    {
      x: allowed.x && frame.x ? [a.x, b.x] : (view && view.x) || null,
      y: allowed.y ? [a.y, b.y] : (view && view.y) || null,
    },
    frame,
    full,
  );
}

/** Whether a view shows less than the whole data. */
const isZoomed = (view) => !!view && (!!view.x || !!view.y);

return { toPixel, toValue, inPlot, valueAt, pixelAt, fullView, clampView, zoomView, panView, boxView, isZoomed };
})();

var kitEl$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitEl.js
// Un elemento della pagina in una riga, per le parti del kit scritte con il
// DOM. Ogni testo entra con textContent, mai come HTML.

/** el('p', { class: 'note', text: '...' }, child, ...): the text always through textContent. */
function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'style') Object.assign(node.style, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

return { el };
})();

var kitTracks$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitTracks.js
// Il tempo dei movimenti di un grafico. Una pista ha un nome ('data', 'view',
// 'light', ...) e va da 0 a 1 in un certo numero di millisecondi; ferma, vale
// 1. Chi disegna chiede sempre a che punto e', senza sapere se qualcosa si
// sta muovendo. Niente DOM e niente orologio: l'ora arriva da fuori (tick),
// cosi' una pista si prova senza aspettare.

/** How a movement goes: at a constant speed, slow at both ends, slow at its end. */
const EASE = Object.freeze({
  linear: (t) => t,
  smooth: (t) => t * t * (3 - 2 * t),
  out: (t) => 1 - (1 - t) ** 3,
});

/** The running movements of one chart: { start, stop, clear, tick, on, at, busy }. */
function createTracks() {
  const tracks = new Map();
  return {
    /** Starts, or starts again, a track of `ms` milliseconds: its time begins at the next tick. With no time to run the track is already at its end. */
    start(name, ms, ease = EASE.smooth) {
      if (ms > 0) tracks.set(name, { ms, ease, from: null, t: 0 });
      else tracks.delete(name);
    },
    stop: (name) => tracks.delete(name),
    clear: () => tracks.clear(),
    /** It is now `now` (milliseconds): the tracks at their end go away. */
    tick(now) {
      for (const [name, track] of [...tracks]) {
        if (track.from === null) track.from = now;
        track.t = Math.min(1, Math.max(0, now - track.from) / track.ms);
        if (track.t >= 1) tracks.delete(name);
      }
    },
    on: (name) => tracks.has(name),
    /** Where a track is, from 0 to 1; 1 when it is not running. */
    at(name) {
      const track = tracks.get(name);
      return track ? track.ease(track.t) : 1;
    },
    busy: () => tracks.size > 0,
  };
}

return { EASE, createTracks };
})();

var kitMorph$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitMorph.js
// Le vie di mezzo fra due disegni dello stesso grafico: quando i dati
// cambiano, le barre e le curve scivolano dal vecchio al nuovo. I dati di un
// grafico sono oggetti semplici, e la stessa regola vale per tutti: i numeri
// che dicono dove stanno le cose (GEOMETRY) si mescolano, tutto il resto (i
// colori, le etichette, i conteggi che legge il puntatore) e' gia' quello
// nuovo. Sono funzioni pure, e i dati non si toccano mai.

/** The keys of the data of a chart that say where things are, for every drawing function of the homework. */
const GEOMETRY = Object.freeze([
  // axes
  'x', 'xMin', 'xMax', 'yMin', 'yMax', 'x0', 'x1', 'y0', 'y1', 'lo', 'hi', 'xLo', 'xHi', 'yLo', 'yHi', 'max', 'range',
  // lines, bars, histograms
  'values', 'band', 'from', 'to', 'value', 'expected', 'curve', 'fisher', 'points', 'marker', 'radius',
  // planes, scatter plots, quantiles
  'xs', 'ys', 'y', 'a', 'b', 'list', 'alpha', 'center', 'slope', 'weights',
  // recurrences, intervals, integrals
  'mean', 'variance', 'previous', 'est', 'truth', 'tag', 'levels', 'sets', 'left', 'right', 'midpoint', 'lower', 'upper',
]);

const isList = (v) => Array.isArray(v) || ArrayBuffer.isView(v);
const isPlain = (v) => v !== null && typeof v === 'object' && !isList(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const holds = (v) => v !== null && typeof v === 'object';
const missing = (v) => v === null || v === undefined || Number.isNaN(v);

const SAME = 0;
const GLIDE = 1;
const FADE = 2;

// the worst difference between two values: a number that moves glides, something that appears, disappears or counts differently fades
function differ(a, b, geometry, key) {
  if (a === b) return SAME;
  if (typeof a === 'number' && typeof b === 'number') {
    if (!geometry.has(key) || (Number.isNaN(a) && Number.isNaN(b))) return SAME;
    return Number.isNaN(a) !== Number.isNaN(b) ? FADE : GLIDE;
  }
  if (isList(a) && isList(b)) {
    // lists of numbers that are not places (the ticks of an axis) change at once
    if (!geometry.has(key) && !holds(a[0]) && !holds(b[0])) return SAME;
    if (a.length !== b.length) return FADE;
    let worst = SAME;
    for (let i = 0; i < b.length && worst < FADE; i++) worst = Math.max(worst, differ(a[i], b[i], geometry, key));
    return worst;
  }
  if (isPlain(a) && isPlain(b)) {
    let worst = SAME;
    for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (worst >= FADE) break;
      worst = Math.max(worst, differ(a[name], b[name], geometry, name));
    }
    return worst;
  }
  if (missing(a) && missing(b)) return SAME;
  return (geometry.has(key) && !(typeof a === 'string' || typeof b === 'string')) || isList(a) || isList(b) || isPlain(a) || isPlain(b) ? FADE : SAME;
}

/**
 * How the chart of `a` becomes the chart of `b`: 'same' (nothing moves),
 * 'glide' (the same things, elsewhere) or 'fade' (something appears,
 * disappears, or is made of another number of points). `geometry` is the set
 * of the keys that say where things are.
 */
const compare = (a, b, geometry) => ['same', 'glide', 'fade'][differ(a, b, geometry, '')];

/**
 * The data of a chart a share `k` (0 to 1) of the way from `a` to `b`.
 * `logs`, a function of the key, says which numbers lie on a logarithmic
 * axis: those move at a constant speed for the eye.
 */
function mixData(a, b, k, geometry, logs = () => false, key = '') {
  if (typeof b === 'number') {
    if (!geometry.has(key) || typeof a !== 'number' || !Number.isFinite(a) || !Number.isFinite(b)) return b;
    return logs(key) && a > 0 && b > 0 ? a * (b / a) ** k : a + (b - a) * k;
  }
  if (isList(b)) {
    if (!isList(a) || a.length !== b.length || (!geometry.has(key) && !holds(b[0]))) return b;
    if (Array.isArray(b)) return b.map((v, i) => mixData(a[i], v, k, geometry, logs, key));
    const out = new Float64Array(b.length);
    for (let i = 0; i < b.length; i++) out[i] = mixData(a[i], b[i], k, geometry, logs, key);
    return out;
  }
  if (isPlain(b) && isPlain(a)) {
    const out = { ...b };
    for (const name of Object.keys(b)) if (geometry.has(name) || holds(b[name])) out[name] = mixData(a[name], b[name], k, geometry, logs, name);
    return out;
  }
  return b;
}

/** The same data with only the ticks inside the axes of its frame: halfway between two ranges the ticks of the new one may still lie outside. */
function trimTicks(data, frame) {
  if (!frame) return data;
  const out = { ...data };
  const keep = (name, axis) => {
    if (!axis || !Array.isArray(data[name])) return;
    const slack = axis.log ? 1e-9 : (axis.max - axis.min) * 1e-9;
    out[name] = data[name].filter((v) => v >= axis.min - slack && v <= axis.max + slack);
  };
  keep('xTicks', frame.x);
  keep('yTicks', frame.y);
  return out;
}

/** The view a share `k` of the way from `a` to `b` (null: the whole chart); `full` is the whole extent, `frame` gives the axes. */
function mixView(a, b, k, full, frame) {
  const side = (key) => {
    const from = a && a[key];
    const to = b && b[key];
    const whole = full[key];
    if ((!from && !to) || !whole) return null;
    const log = !!(frame[key] && frame[key].log);
    return [0, 1].map((i) => {
      const p = (from || whole)[i];
      const q = (to || whole)[i];
      return log ? p * (q / p) ** k : p + (q - p) * k;
    });
  };
  return { x: side('x'), y: side('y') };
}

return { GEOMETRY, compare, mixData, trimTicks, mixView };
})();

var kitScreen$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitScreen.js
// Quello che il grafico deve sapere dello schermo prima di muoversi: se chi
// legge ha chiesto meno movimento, se il grafico si sta vedendo, e se la
// pagina sta andando in stampa, dove non c'e' niente da aspettare. Un solo
// osservatore per tutti i grafici della pagina.

/** Whether the reader asked for less movement (or nobody can tell): then nothing moves by itself. */
const calm = () => typeof window === 'undefined' || typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The time in milliseconds, from the clock of the animation frames. */
const clock = () => (typeof performance === 'undefined' ? Date.now() : performance.now());

// a chart counts as seen when its top has come a little above the bottom of the window
const MARGIN = '0px 0px -8% 0px';
const watchers = new WeakMap();
let observer = null;

/** Calls onChange(true or false) when `el` comes on the screen or leaves it, the first time as soon as it is known. Returns the function that stops, or null where nobody can tell. */
function watchScreen(el, onChange) {
  if (typeof IntersectionObserver !== 'function') return null;
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const tell = watchers.get(entry.target);
        if (tell) tell(entry.isIntersecting);
      }
    }, { rootMargin: MARGIN });
  }
  watchers.set(el, onChange);
  observer.observe(el);
  return () => {
    watchers.delete(el);
    observer.unobserve(el);
  };
}

/** Calls before() just before the page is printed and after() once it has been. Returns the function that stops. */
function aroundPrint(before, after) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('beforeprint', before);
  window.addEventListener('afterprint', after);
  return () => {
    window.removeEventListener('beforeprint', before);
    window.removeEventListener('afterprint', after);
  };
}

return { calm, clock, watchScreen, aroundPrint };
})();

var kitFamilies$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitFamilies.js
// Che cosa c'e' dentro un grafico, per le poche famiglie di disegni degli
// homework (righe, barre, istogrammi, piani, ...). Il kit sa muovere,
// illuminare e far indovinare una parte di un grafico, ma non sa come si
// chiamano le parti ne' dove sta una curva nei dati: glielo dice la
// famiglia. Ogni libreria dice a quale famiglia appartiene ogni sua funzione
// di disegno (chartFamilies); una famiglia nuova e' una voce in piu' in
// FAMILIES, e il resto del kit non cambia.
//
// Una famiglia e' un oggetto con:
//   parts(data)              i nomi delle parti che una legenda puo' nascondere
//   trace(data, part)        i punti [x, y] di una parte che e' una funzione di x, da sinistra a destra, o null
//   place(data, goal, part)  un posto del grafico: 'max', 'min', 'first', 'last' -> { x, y } o { index }, o null
//   names(data)              quali assi hanno gia' il loro nome scritto dentro il disegno: { x, y }
//   bare(data)               gli stessi dati senza quei nomi: per i disegni che vanno sopra un altro
//   logs(data)               quali numeri stanno su un asse logaritmico: (chiave) -> vero o falso
//   geometry                 le chiavi dei dati che dicono dove stanno le cose
//   enter                    come entra in scena: 'grow' (cresce dallo zero) o 'wipe' (si scopre da sinistra)
const { GEOMETRY } = kitMorph$;

const finite = (v) => typeof v === 'number' && Number.isFinite(v);
const unique = (list) => [...new Set(list.filter(Boolean))];
const none = () => false;

/** The special point of a list of points [x, y] (or null): the highest, the lowest, the first or the last. */
function special(points, goal) {
  if (!points || !points.length) return null;
  const pick = { first: () => points[0], last: () => points[points.length - 1], max: () => points.reduce((a, b) => (b[1] > a[1] ? b : a)), min: () => points.reduce((a, b) => (b[1] < a[1] ? b : a)) }[goal];
  const [x, y] = pick ? pick() : [];
  return pick ? { x, y } : null;
}

// the same for a list of bars or cells, by their place in the list; the values may be a typed array
const specialIndex = (values, goal) => {
  const at = special(Array.from(values, (v, i) => [i, v]).filter(([, v]) => finite(v)), goal);
  return at && { index: at.x };
};

const family = (own) => {
  const out = { parts: () => [], trace: () => null, names: () => ({ x: false, y: false }), bare: (d) => d, logs: () => none, enter: 'wipe', more: [], ...own };
  return Object.freeze({ place: (data, goal, part) => special(out.trace(data, part), goal), ...out, geometry: new Set([...GEOMETRY, ...out.more]) });
};

// --- le righe: 'series:0', 'series:1', ...
const seriesOf = (data, part) => data.series[Number(String(part ?? 'series:0').split(':')[1])];
const LINES = family({
  parts: (d) => d.series.map((s, i) => `series:${i}`),
  trace(d, part) {
    const s = seriesOf(d, part);
    return s ? Array.from(d.x, (x, i) => [x, s.values[i]]).filter(([, y]) => finite(y)) : null;
  },
  logs: (d) => (key) => (d.logY && ['values', 'band', 'yMin', 'yMax'].includes(key)) || (d.logX && ['x', 'xMin', 'xMax'].includes(key)),
});

// --- le barre, una per voce (HW1, HW2): l'asse x conta le barre, e il centro della prima e' a meta' della sua unita'
const BARS = family({
  parts: (d) => ['bars', ...(d.expected === null || d.expected === undefined ? [] : ['expected']), ...(d.highlight === undefined || d.highlight === null ? [] : ['highlight'])],
  trace(d, part = 'bars') {
    if (part === 'bars') return Array.from(d.values, (v, i) => [i + 0.5, v]);
    if (part !== 'expected' || d.expected === null || d.expected === undefined) return null;
    return Array.from(d.values, (v, i) => [i + 0.5, typeof d.expected === 'number' ? d.expected : d.expected[i]]);
  },
  place: (d, goal) => specialIndex(d.values, goal),
  enter: 'grow',
});

// --- gli istogrammi: le barre su un asse continuo, la legge esatta sopra
const middle = (b) => (b.from + b.to) / 2;
const HISTOGRAM = family({
  parts: (d) => unique(['bars', d.expected && 'expected', d.curve && 'curve', d.fisher && 'fisher', ...(d.curves || []).map((c) => c.part), ...(d.dots || []).map((c) => c.part), finite(d.marker) && 'marker']),
  trace(d, part = 'bars') {
    if (part === 'bars') return d.bars.map((b) => [middle(b), b.value]);
    if (part === 'expected') return d.expected && d.bars.map((b, i) => [middle(b), d.expected[i]]);
    if (part === 'curve' || part === 'fisher') return d[part];
    const layer = [...(d.curves || []), ...(d.dots || [])].find((c) => c.part === part);
    return layer ? layer.points : null;
  },
  enter: 'grow',
});

// --- il piano: strati di punti, curve, poligoni, frecce, celle
const LAYERS = ['cells', 'polygons', 'segments', 'points', 'lines', 'curves', 'arrows', 'markers', 'texts'];
const PLANE = family({
  parts: (d) => unique([d.quadrants && d.quadrants.part, ...LAYERS.flatMap((name) => (d[name] || []).map((layer) => layer.part))]),
  trace(d, part) {
    const curve = (d.curves || []).find((c) => c.part === part);
    if (curve) return curve.points;
    const cloud = (d.points || []).find((c) => !part || c.part === part);
    return cloud ? Array.from(cloud.xs, (x, i) => [x, cloud.ys[i]]).sort((a, b) => a[0] - b[0]) : null;
  },
  names: (d) => ({ x: !!d.xName, y: !!d.yName }),
  bare: (d) => ({ ...d, xName: null, yName: null }),
});

// --- le barre di una lista di tentativi (HW8): la giusta, la piu' alta fra le sbagliate, le altre
const GUESSES = family({
  parts: (d) => ['others', 'ghost', 'right', ...(d.band === null || d.band === undefined ? [] : ['band'])],
  place: (d, goal) => specialIndex(d.values, goal),
  enter: 'grow',
});

const ROWS = family({ parts: (d) => (d.rows[0] ? Array.from(d.rows[0].values, (v, j) => `seg:${j}`) : []) });
const GROUPS = family({
  parts: (d) => d.series.map((s, i) => `series:${i}`),
  enter: 'grow',
});
const ICONS = family({ parts: (d) => d.counts.map((n, k) => `cat:${k}`), more: ['counts'] });
const QUANTILES = family({ parts: () => ['points', 'line'], trace: (d, part = 'points') => (part === 'points' ? d.points : [[d.lo, d.lo], [d.hi, d.hi]]) });
const SCATTER = family({ parts: (d) => unique(['points', d.center && 'center', d.center && finite(d.slope) && 'slope']) });
const STEPS = family({ parts: () => ['band', 'mean', 'points', 'delta', 'after'], trace: (d, part = 'points') => d.rows.slice(0, d.k).map((r) => [r.k, part === 'mean' ? r.mean : r.x]) });
const INTERVALS = family({ parts: () => ['covered', 'missed', 'truth'] });
const QUADRATURE = family({ parts: () => ['area', 'pieces', 'curve', 'marker'], trace: (d, part = 'curve') => (part === 'curve' ? d.curve.filter(([, y]) => finite(y)) : null) });
const INTEGRAL = family({ parts: (d) => [d.mode === 'riemann' ? 'strips' : 'layers', 'curve'], trace: (d, part = 'curve') => (part === 'curve' ? d.curve.filter(([, y]) => finite(y)) : null) });
/** A drawing with no parts: a map of cells, a strip of events. */
const WHOLE = family({});

/** The families by name; a library gives its map from the drawing functions to these names. */
const FAMILIES = Object.freeze({
  lines: LINES,
  bars: BARS,
  histogram: HISTOGRAM,
  plane: PLANE,
  guesses: GUESSES,
  rows: ROWS,
  groups: GROUPS,
  icons: ICONS,
  quantiles: QUANTILES,
  scatter: SCATTER,
  steps: STEPS,
  intervals: INTERVALS,
  quadrature: QUADRATURE,
  integral: INTEGRAL,
  whole: WHOLE,
});

/** The family of a drawing function, from the map of its library (chartFamilies); a chart nobody described has no parts. */
const familyOf = (map, draw) => FAMILIES[(map && map.get(draw)) || 'whole'] || WHOLE;

/**
 * The family of a canvas that draws itself (kitSource.js): a source that says
 * of which `kind` its drawing is, and gives the data of it as it is now
 * (data()), has the parts and the curves of that family; any other one is a
 * drawing with no parts.
 */
function familyOfSource(source) {
  const base = (source.data && FAMILIES[source.kind]) || WHOLE;
  if (base === WHOLE) return WHOLE;
  return Object.freeze({ ...base, parts: () => base.parts(source.data()), names: () => base.names(source.data()), bare: (d) => ({ ...d, bare: true }), trace: (data, part) => base.trace(source.data(), part), place: (data, goal, part) => base.place(source.data(), goal, part) });
}

return { special, FAMILIES, familyOf, familyOfSource };
})();

var kitPaint$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitPaint.js
// Come si compone un fotogramma di un grafico che si muove. La funzione di
// disegno dell'homework sa fare una cosa sola, il grafico intero senza le
// parti nascoste; qui la si chiama piu' volte, su tele fuori dallo schermo,
// e si mettono insieme le immagini:
//   enter   il grafico entra in scena: prima gli assi, poi il resto che cresce dallo zero o si scopre da sinistra
//   veil    una parte che chi legge deve ancora indovinare: non c'e', o c'e' solo per un pezzo
//   light   una parte accesa, le altre attenuate
//   fade    il disegno di prima che svanisce su quello nuovo
// Senza effetti in corso c'e' un disegno solo, quello di sempre.
const { pixelAt } = kitView$;

const CLEAR = 'rgba(0, 0, 0, 0)';
/** How much of the rest of the chart disappears when a part is lit. */
const DIM = 0.78;
/** A line that ends on the border of the plot goes past it by half its width: that belongs to the plot too, in pixels. */
const EDGE = 3;
const wide = ({ x, y, w, h }) => ({ x: x - EDGE, y: y - EDGE, w: w + 2 * EDGE, h: h + 2 * EDGE });

const clear = (palette) => ({ ...palette, background: CLEAR, grid: CLEAR });
const density = () => (typeof window !== 'undefined' && window.devicePixelRatio) || 1;

/**
 * The painter of one chart. paint(canvas, scene) draws a frame; the scene is
 *   data, width, palette, frame   the chart as it must look, and where its plot lies (null: no axes); a drawing whose parts
 *                                 lie outside the plot too says where with frame.area, and the light reaches them there
 *   bare                          the same data without the names of the axes: what is drawn over those axes
 *   stamp                         a number that changes whenever the chart does: the pictures already made are used again until then
 *   parts, hidden                 the parts of the chart, and those the legend hides
 *   enter { k, how }, veil { parts, begun, seen, lifted }, light { parts, k }, fade   the effects (k, seen, lifted, fade from 0 to 1):
 *                                 of the parts under the veil, those in `begun` are there up to the share `seen` of the plot, the
 *                                 others only as far as the veil is lifted
 * keep(canvas) remembers what is on the canvas now, for the next fade.
 */
function createPainter(draw) {
  const pictures = new Map(); // name -> { key, canvas }
  let used = new Set();
  let old = null;

  const picture = (name, key, data, palette) => {
    used.add(name);
    let p = pictures.get(name);
    if (!p) {
      p = { key: null, canvas: document.createElement('canvas') };
      pictures.set(name, p);
    }
    if (p.key !== key) {
      draw(p.canvas, data, palette);
      p.key = key;
    }
    return p.canvas;
  };
  const release = (canvas) => {
    canvas.width = 0;
    canvas.height = 0;
  };
  // the pictures that the last frame did not need give their memory back
  const tidy = () => {
    for (const [name, p] of [...pictures]) {
      if (used.has(name)) continue;
      release(p.canvas);
      pictures.delete(name);
    }
    used = new Set();
  };

  // draws a picture over the canvas, inside a rectangle
  const over = (ctx, image, width, area, change = null) => {
    const clip = wide(area);
    ctx.save();
    ctx.beginPath();
    ctx.rect(clip.x, clip.y, Math.max(0, clip.w), clip.h);
    ctx.clip();
    if (change) change(ctx);
    ctx.drawImage(image, 0, 0, width, image.height / density());
    ctx.restore();
  };

  return {
    paint(canvas, { data, bare, width, palette, frame, stamp, parts, hidden, enter, veil, light, fade }) {
      const key = (names) => `${stamp}|${density()}|${names.join(' ')}`;
      const show = (names) => ({ ...data, width, hidden: names });
      const marks = (names) => ({ ...bare, width, hidden: names });
      const all = () => {
        const height = canvas.height / density();
        return frame ? frame.plot : { x: 0, y: 0, w: width, h: height };
      };

      if (enter.k < 1 && parts.length) {
        draw(canvas, show([...hidden, ...parts]), palette);
        if (enter.k > 0) {
          const image = picture('marks', key([...hidden, ...veil.parts]), marks([...hidden, ...veil.parts]), clear(palette));
          const plot = all();
          const ctx = canvas.getContext('2d');
          if (enter.how === 'grow' && frame) {
            const zero = !frame.y.log && frame.y.min <= 0 && frame.y.max >= 0 ? pixelAt(frame, null, 0).y : plot.y + plot.h;
            over(ctx, image, width, plot, (c) => {
              c.translate(0, zero);
              c.scale(1, enter.k);
              c.translate(0, -zero);
            });
          } else over(ctx, image, width, { ...plot, w: plot.w * enter.k });
        }
        tidy();
        return;
      }

      const veiled = veil.parts.filter((part) => !hidden.includes(part));
      const lit = light.k > 0 ? light.parts.filter((part) => parts.includes(part) && !veiled.includes(part)) : [];
      // with a part lit, the axes alone: the rest of the chart goes over them faded, the lit part as it is
      draw(canvas, show(lit.length ? [...hidden, ...parts] : [...hidden, ...veiled]), palette);
      const plot = all();
      const ctx = canvas.getContext('2d');
      // a chart with no parts to tell apart: what has not entered yet is covered
      if (enter.k < 1) {
        ctx.fillStyle = palette.background;
        ctx.fillRect(plot.x + plot.w * enter.k + 1, plot.y + 1, Math.max(0, plot.w * (1 - enter.k) - 2), plot.h - 2);
      }
      if (lit.length) {
        const area = (frame && frame.area) || plot;
        const rest = [...hidden, ...veiled, ...lit];
        over(ctx, picture('rest', key(rest), marks(rest), clear(palette)), width, area, (c) => {
          c.globalAlpha = 1 - DIM * light.k;
        });
        const others = [...hidden, ...veiled, ...parts.filter((part) => !lit.includes(part))];
        over(ctx, picture('lit', key(others), marks(others), clear(palette)), width, area);
      }
      const unseen = veiled.filter((part) => !veil.begun.includes(part));
      if (veiled.length && veil.seen > 0) over(ctx, picture('begun', key([...hidden, ...unseen]), show([...hidden, ...unseen]), palette), width, { ...plot, w: plot.w * veil.seen });
      if (unseen.length && veil.lifted > 0) over(ctx, picture('whole', key(hidden), show(hidden), palette), width, { ...plot, w: plot.w * veil.lifted });
      if (old && fade < 1) {
        ctx.save();
        ctx.globalAlpha = 1 - fade;
        ctx.drawImage(old, 0, 0, old.width / density(), old.height / density());
        ctx.restore();
      } else if (old) {
        release(old);
        old = null;
      }
      tidy();
    },
    keep(canvas) {
      if (!canvas.width || !canvas.height) return;
      if (!old) old = document.createElement('canvas');
      old.width = canvas.width;
      old.height = canvas.height;
      old.getContext('2d').drawImage(canvas, 0, 0);
    },
    forget() {
      used = new Set();
      tidy();
      if (old) release(old);
      old = null;
    },
  };
}

return { createPainter };
})();

var kitGestures$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitGestures.js
// I gesti su un elemento: il puntatore (mouse, penna, dito), la rotella e i
// tasti, tradotti in quello che vogliono dire: passare sopra, premere e
// trascinare, il doppio clic, la rotella con Ctrl, il pizzico a due dita.
// Non sa niente di grafici: chi lo usa decide, con il valore che restituisce,
// se un gesto lo riguarda (press, wheel, pinch e key restituiscono true per
// tenerlo). Le coordinate sono in pixel CSS dall'angolo in alto a sinistra
// dell'elemento.

/**
 * Listens to `el` and calls `handlers`:
 *   hover(p)                     the pointer moves over it (not while a drag is on)
 *   leave()                      it leaves
 *   press(p) -> boolean          a button or a finger goes down; true starts a drag
 *   drag(p, start)               the pointer moves during that drag
 *   release(p, start)            the drag ends (or is cancelled)
 *   dblclick(p) -> boolean       double click
 *   wheel(p, { deltaY, ctrl }) -> boolean   true stops the page from scrolling
 *   pinch({ x, y, scale, dx, dy }) -> boolean   two fingers: the centre, the change of their distance and of the centre
 *   key(event) -> boolean        a key while the element has the focus; true stops its default action
 * p is { x, y, pointerType, button, shift, ctrl }. Returns the function that stops listening.
 */
function attachGestures(el, handlers) {
  const at = (e) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, pointerType: e.pointerType || 'mouse', button: e.button ?? 0, shift: !!e.shiftKey, ctrl: !!(e.ctrlKey || e.metaKey) };
  };
  const touches = new Map(); // pointerId -> { x, y } of the fingers down
  let drag = null; // { id, start } while a press holds the pointer
  let pinch = null; // { distance, x, y } while two fingers are down

  const twoFingers = () => {
    const [a, b] = [...touches.values()];
    return { distance: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };

  const onDown = (e) => {
    const p = at(e);
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, p);
      if (touches.size === 2) {
        // two fingers: the drag of one finger, if any, ends and the pinch begins
        if (drag && handlers.release) handlers.release(p, drag.start);
        drag = null;
        pinch = twoFingers();
        return;
      }
      if (touches.size > 2) return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (handlers.press && handlers.press(p)) {
      drag = { id: e.pointerId, start: p };
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // a pointer that is already gone cannot be captured: the drag still works while it stays on the element
      }
      // the mouse: no text selected while dragging. A finger is kept by touchstart (below), and in Firefox a
      // pointerdown cancelled for a finger keeps a second finger (the pinch) away from the element
      if (e.pointerType !== 'touch') e.preventDefault();
    }
  };

  const onMove = (e) => {
    const p = at(e);
    if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
      touches.set(e.pointerId, p);
      if (pinch && touches.size === 2) {
        const now = twoFingers();
        const used = handlers.pinch && handlers.pinch({ x: now.x, y: now.y, scale: now.distance / Math.max(1, pinch.distance), dx: now.x - pinch.x, dy: now.y - pinch.y });
        pinch = now;
        if (used) e.preventDefault();
        return;
      }
    }
    if (drag && e.pointerId === drag.id) {
      if (handlers.drag) handlers.drag(p, drag.start);
      return;
    }
    if (!drag && handlers.hover && e.pointerType !== 'touch') handlers.hover(p);
  };

  const onUp = (e) => {
    const p = at(e);
    if (e.pointerType === 'touch') {
      touches.delete(e.pointerId);
      if (touches.size < 2) pinch = null;
    }
    if (drag && e.pointerId === drag.id) {
      const { start } = drag;
      drag = null;
      if (handlers.release) handlers.release(p, start);
    }
  };

  const onLeave = (e) => {
    if (!drag && e.pointerType !== 'touch' && handlers.leave) handlers.leave();
  };

  const onDouble = (e) => {
    if (handlers.dblclick && handlers.dblclick(at(e))) e.preventDefault();
  };

  const onWheel = (e) => {
    if (handlers.wheel && handlers.wheel(at(e), { deltaY: e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, ctrl: !!(e.ctrlKey || e.metaKey) })) e.preventDefault();
  };

  const onKey = (e) => {
    if (handlers.key && handlers.key(e)) e.preventDefault();
  };

  // With touch-action: pan-y a finger moving up or down scrolls the page, and the browser takes the
  // gesture away from the chart (pointercancel). A finger that grabbed something (press returned
  // true: a line to drag) and a second finger (the pinch) keep the gesture for the chart: the
  // pointerdown comes before its touchstart, so the decision is taken when the browser asks.
  const onTouchStart = (e) => {
    if (drag || e.touches.length > 1) e.preventDefault();
  };
  const onTouchMove = (e) => {
    if ((drag || pinch) && e.cancelable) e.preventDefault();
  };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('pointerleave', onLeave);
  el.addEventListener('dblclick', onDouble);
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('keydown', onKey);
  el.addEventListener('touchstart', onTouchStart, { passive: false });
  el.addEventListener('touchmove', onTouchMove, { passive: false });
  return () => {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    el.removeEventListener('pointerleave', onLeave);
    el.removeEventListener('dblclick', onDouble);
    el.removeEventListener('wheel', onWheel);
    el.removeEventListener('keydown', onKey);
    el.removeEventListener('touchstart', onTouchStart);
    el.removeEventListener('touchmove', onTouchMove);
  };
}

return { attachGestures };
})();

var kitChart$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitChart.js
// Un grafico interattivo: il canvas disegnato dalla libreria dell'homework,
// una tela trasparente sopra per i segni delle interazioni (il rettangolo
// dello zoom, le maniglie da trascinare), la vista (quale parte degli assi
// si vede), le parti nascoste dalla legenda e l'etichetta sotto il
// puntatore.
//
// Il controllore non sa che grafico sia: lo sanno le funzioni che riceve
// (draw, frame, withView, height, hitTest, hitAt, pointerLabel), che ogni
// libreria fornisce, e la famiglia del grafico (kitFamilies.js), che ne
// conosce le parti (Dependency Inversion). Le interazioni sono plugin
// (kitPlugins.js): un'interazione nuova e' un plugin nuovo, il controllore
// non cambia (Open/Closed). I gesti passano ai plugin in ordine, e il primo
// che ne tiene uno lo segue fino alla fine.
//
// Il grafico si muove: entra in scena quando compare sullo schermo, scivola
// dai dati vecchi ai nuovi, ingrandisce e torna indietro senza saltare. I
// movimenti sono piste del tempo (kitTracks.js), le vie di mezzo le calcola
// kitMorph.js, e a comporre ogni fotogramma e' kitPaint.js. Con "meno
// movimento" nelle impostazioni del sistema tutto avviene subito.
const { attachGestures } = kitGestures$;
const { FAMILIES } = kitFamilies$;
const { compare, mixData, mixView, trimTicks } = kitMorph$;
const { createPainter } = kitPaint$;
const { aroundPrint, calm, clock, watchScreen } = kitScreen$;
const { EASE, createTracks } = kitTracks$;
const { clampView, fullView, isZoomed, pixelAt, zoomView } = kitView$;

const requestFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16));
const cancelFrame = (id) => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id));

/** How long the movements last, in milliseconds. */
const MOVES = Object.freeze({ enter: 850, data: 320, fade: 240, view: 260, light: 150, veil: 900 });
/** A chart that takes longer than this to draw, in milliseconds, does not glide: it would stutter. */
const HEAVY = 14;

/**
 * Makes `canvas` an interactive chart. `deps`:
 *   draw, data, palette        the chart and what it draws
 *   frame(draw, data, width)   where the plot lies and what it shows (null: no zoom); tools: 'below' in it puts the buttons
 *                              of the zoom under the plot, for a drawing that leaves nothing free in its corner
 *   withView(draw, data, view) the same data in another view
 *   height(draw, data, width)  the height of the canvas at this width
 *   hitTest, hitAt, pointerLabel   the label under the pointer (attachPointerLabel of shared/canvas.js)
 *   family                     the parts of the chart and where its curves are (kitFamilies.js)
 *   describe(hit, hidden)      its text, or null for none; link: the linked table, or null
 *   hidden                     the parts hidden by the legend
 *   plugins                    the interactions, in order of priority
 *   schedule(job)              where the first drawing goes (a queue of frames), optional
 *   entrance                   false for a chart that must not enter the scene (it replaces another one)
 *   content()                  what getData gives, for a canvas that draws itself; by default the data
 * Returns the controller: setData, setPalette, setHidden, setDescribe,
 * setLight, setVeil, unveil, read, resize, getData, getFrame, getView,
 * setView, zoomBy, resetView, isZoomed, isMoving, on, requestOverlay,
 * setCursor, destroy.
 */
function createChart(canvas, deps) {
  const { draw, frame: frameOf, withView, height: heightOf, hitTest, hitAt, pointerLabel, schedule = null, family = FAMILIES.whole, entrance = true } = deps;
  const painter = createPainter(draw);
  const tracks = createTracks();
  let data = deps.data;
  let palette = deps.palette;
  let hidden = deps.hidden || [];
  let describe = deps.describe || null;
  let link = deps.link || null;
  let width = -1;
  let view = null;
  let viewed = data; // the data as they are now: hidden parts and view applied
  let frame = null; // where the plot lies now
  let full = null; // the whole extent of the data, without a view
  let frameRequest = 0;
  let firstDrawn = false;
  let destroyed = false;
  const listeners = {};
  const plugins = deps.plugins || [];

  // the movements: where the data and the view come from, when the data last changed, how long a drawing takes
  let from = data;
  let viewFrom = null;
  let changedAt = -Infinity;
  let cost = 0;
  let stamp = 0; // changes with everything the chart shows, not with the effects over it
  let midway = false; // the last drawing was halfway between two others
  // the parts lit by the legend under the pointer, or else by the guide, and how strongly
  const lights = { legend: null, guide: null };
  const light = { parts: [], from: 0, to: 0 };
  // the parts that the reader has still to guess, how much of them is there, and which ones have a beginning to go on from
  const NO_VEIL = Object.freeze({ parts: [], begun: [], from: 0, to: 0 });
  let veil = NO_VEIL;
  // a chart off the screen waits, with its axes only, and enters when it comes into view
  let onScreen = true;
  let waiting = false;

  // the transparent canvas over the chart, for the marks of the interactions
  const overlay = document.createElement('canvas');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.className = 'kit-overlay';
  Object.assign(overlay.style, { position: 'absolute', pointerEvents: 'none', left: '0px', top: '0px' });
  canvas.after(overlay);
  // Chromium looks at what lies on top to decide whether a finger has to wait for the page: over the
  // overlay, which had no touch listeners, it did not wait, so touchstart and touchmove came uncancelable
  // and a finger dragging a line scrolled the page too. Two empty listeners that may cancel make it wait;
  // the events still go to the chart below (pointer-events: none), where kitGestures decides
  const waitForPage = () => {};
  overlay.addEventListener('touchstart', waitForPage, { passive: false });
  overlay.addEventListener('touchmove', waitForPage, { passive: false });

  const emit = (name, payload) => (listeners[name] || []).forEach((fn) => fn(payload));
  const strength = () => light.from + (light.to - light.from) * tracks.at('light');
  const lifted = () => (veil.to === 1 ? tracks.at('veil') : 0);
  const seen = () => veil.from + (veil.to - veil.from) * lifted();
  // a part that is lit is there, also when the legend hides it
  const hiddenNow = () => (light.to ? hidden.filter((part) => !light.parts.includes(part)) : hidden);
  const unread = () => [...hiddenNow(), ...(seen() < 1 ? veil.parts : [])];
  const shown = (what) => {
    const off = hiddenNow();
    return off.length ? { ...what, hidden: off } : what;
  };

  const density = () => (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
  // what the interactions draw: usually on the canvas above, for the print on the chart itself
  const drawExtras = (ctx) => {
    for (const plugin of plugins) if (plugin.overlay && (frame || plugin.frameless)) plugin.overlay(ctx, frame, palette);
  };
  const drawOverlay = () => {
    const dpr = density();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    Object.assign(overlay.style, { left: `${canvas.offsetLeft}px`, top: `${canvas.offsetTop}px`, width: `${w}px`, height: `${h}px` });
    if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
      overlay.width = Math.round(w * dpr);
      overlay.height = Math.round(h * dpr);
    }
    const ctx = overlay.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!waiting) drawExtras(ctx);
  };

  const render = () => {
    frameRequest = 0;
    if (destroyed || width <= 0) return;
    const now = clock();
    tracks.tick(now);
    const base = shown(data);
    const fullFrame = frameOf(draw, base, width);
    full = fullFrame ? fullView(fullFrame) : null;
    // a view that the new data no longer allows (other limits) is brought back inside them
    if (view && fullFrame) view = clampView(view, fullFrame, full);
    if (!fullFrame) view = null;
    viewed = view ? withView(draw, base, view) : base;
    // what is drawn: the data and the view as they are, or on their way there
    let picture = viewed;
    const gliding = tracks.on('data');
    if (gliding || tracks.on('view')) {
      const mid = gliding ? shown(mixData(from, data, tracks.at('data'), family.geometry, family.logs(data))) : base;
      const at = tracks.on('view') && fullFrame ? mixView(viewFrom, view, tracks.at('view'), full, fullFrame) : view;
      picture = at ? withView(draw, mid, at) : mid;
    }
    if (midway || picture !== viewed) stamp += 1;
    midway = picture !== viewed;
    frame = frameOf(draw, picture, width);
    if (gliding) picture = trimTicks(picture, frame);
    canvas.style.height = `${heightOf(draw, picture, width)}px`;
    const quiet = !tracks.busy() && !light.to;
    painter.paint(canvas, {
      data: picture,
      bare: family.bare(picture),
      width,
      palette,
      frame,
      stamp,
      parts: family.parts(picture),
      hidden: picture.hidden || [],
      enter: { k: waiting ? 0 : tracks.at('enter'), how: family.enter },
      veil: { parts: veil.parts, begun: veil.begun, seen: seen(), lifted: lifted() },
      light: { parts: light.parts, k: strength() },
      fade: tracks.at('fade'),
    });
    if (quiet) cost = cost ? cost * 0.7 + (clock() - now) * 0.3 : clock() - now;
    if (!tracks.on('veil') && veil.to === 1) veil = NO_VEIL;
    if (!tracks.on('light') && !light.to) light.parts = [];
    if (!waiting && !tracks.on('enter')) canvas.classList.remove('is-entering');
    canvas.tabIndex = frame ? 0 : -1;
    drawOverlay();
    // the label under a still pointer follows the chart that changed under it
    if (detachLabel && detachLabel.refresh) detachLabel.refresh();
    emit('render', { frame, view });
    if (tracks.busy()) request();
  };

  // another frame, for the movements; redraw() says that what the chart shows may have changed too
  const request = () => {
    if (!frameRequest && !destroyed) frameRequest = requestFrame(render);
  };
  /** Draws again at the next frame (several changes in the same frame draw once). */
  const redraw = () => {
    stamp += 1;
    request();
  };

  /** Whether a change may take its time: the chart is drawn and seen, light enough, and movement is welcome. */
  const mayMove = () => firstDrawn && width > 0 && onScreen && !waiting && cost < HEAVY && !calm() && !document.hidden;
  const move = (name, ms = MOVES[name], ease = EASE.smooth) => tracks.start(name, mayMove() ? ms : 0, ease);

  // new data: the same things elsewhere glide there, other things fade in. Data that change many times in a
  // row (a slider dragged, an animation) are followed at their own pace, without staying behind
  const follow = (next) => {
    const now = clock();
    const since = now - changedAt;
    changedAt = now;
    const before = tracks.on('data') ? mixData(from, data, tracks.at('data'), family.geometry, family.logs(data)) : data;
    data = next;
    const how = mayMove() && before !== next ? compare(before, next, family.geometry) : 'same';
    const row = since < MOVES.data;
    if (how === 'glide') {
      from = before;
      move('data', row ? since : MOVES.data, row ? EASE.linear : EASE.smooth);
    } else {
      tracks.stop('data');
      if (how === 'fade' && !row) {
        painter.keep(canvas);
        move('fade');
      }
    }
  };

  // the label under the pointer, attached once: it always reads the data as they are now
  let detachLabel = null;
  const attachLabel = () => {
    if (detachLabel || !describe) return;
    detachLabel = pointerLabel(
      canvas,
      (x, y, w) => {
        if (!describe) return null;
        const hit = hitTest(draw, viewed, w, x, y);
        const text = hit && describe(hit, unread());
        emit('hit', text ? { hit, text } : null);
        return text ? { rect: hit.rect, text, row: link ? link.row(hit) : -1 } : null;
      },
      link && {
        table: () => (link ? link.table() : null),
        locate: (row, w) => {
          const hit = link && hitAt(draw, viewed, w, link.point(row));
          return hit && hit.rect;
        },
      },
    );
  };
  attachLabel();

  const relight = () => {
    const next = lights.legend || lights.guide;
    const on = next ? 1 : 0;
    if (on === light.to && (!on || next.join(' ') === light.parts.join(' '))) return;
    light.from = strength();
    light.to = on;
    if (on) light.parts = next;
    move('light');
    redraw();
  };

  const api = {
    canvas,
    overlay,
    family,
    get palette() {
      return palette;
    },
    setData(next) {
      follow(next);
      emit('data', next);
      redraw();
    },
    /** The data as given, without the view or the hidden parts. */
    getData: () => (deps.content ? deps.content() : data),
    setPalette(next) {
      palette = next;
      redraw();
    },
    setHidden(parts) {
      const next = parts || [];
      if (next.join(' ') !== hidden.join(' ') && mayMove()) {
        painter.keep(canvas);
        move('fade');
      }
      hidden = next;
      redraw();
    },
    setDescribe(fn) {
      describe = fn;
      attachLabel();
    },
    setLink(next) {
      link = next;
    },
    /** Lights some parts and dims the rest (null: everything as usual). `who` asks: the legend under the pointer comes before the guide. */
    setLight(parts, who = 'legend') {
      lights[who] = parts && parts.length ? parts : null;
      relight();
    },
    /** Hides some parts that the reader has still to guess; `share` of the plot, from the left, shows already those of `begun`. */
    setVeil(parts, share = 0, begun = parts) {
      if (!parts.length && !veil.parts.length) return;
      if (mayMove()) {
        painter.keep(canvas);
        move('fade');
      }
      tracks.stop('veil');
      veil = { parts, begun, from: share, to: share };
      redraw();
    },
    /** Shows the hidden parts, from left to right. */
    unveil() {
      if (!veil.parts.length) return;
      veil = { ...veil, from: seen(), to: 1 };
      move('veil');
      redraw();
    },
    /** What the label says at a place of the chart, { x, y } on the axes or { index }: { hit, text }, or null. */
    read(place) {
      if (!place || width <= 0) return null;
      let hit = null;
      if (place.index !== undefined) {
        const at = hitAt(draw, viewed, width, place.index);
        hit = at && { data: viewed, ...at };
      } else if (frame) {
        const at = pixelAt(frame, place.x, place.y);
        const inside = (v, lo, size) => Math.min(lo + size - 1, Math.max(lo + 1, v));
        hit = hitTest(draw, viewed, width, at.x, inside(at.y, frame.plot.y, frame.plot.h));
      }
      return hit ? { hit, text: (describe && describe(hit, unread())) || null } : null;
    },
    /** The width the canvas gets in the page (from a ResizeObserver): the first drawing goes through the queue, if any. */
    resize(next) {
      if (next <= 0 || next === width) return;
      width = next;
      stamp += 1;
      if (!firstDrawn && schedule) {
        firstDrawn = true;
        canvas.style.height = `${heightOf(draw, shown(data), width)}px`;
        schedule(() => {
          if (!destroyed && canvas.isConnected) render();
        });
        return;
      }
      firstDrawn = true;
      render();
    },
    redraw,
    requestOverlay: () => drawOverlay(),
    getFrame: () => frame,
    getFullView: () => full,
    getView: () => view,
    /** Another view; `glide` goes there without jumping. */
    setView(next, { glide = false } = {}) {
      const before = JSON.stringify(view);
      const start = tracks.on('view') ? mixView(viewFrom, view, tracks.at('view'), full, frame) : view;
      view = next && frame ? clampView(next, frame, full) : null;
      if (JSON.stringify(view) === before) return;
      viewFrom = start;
      if (glide && full && frame) move('view');
      else tracks.stop('view');
      emit('view', view);
      redraw();
    },
    /** Zooms about the centre of the plot (k > 1 enlarges). */
    zoomBy(k) {
      if (!frame || !full) return;
      api.setView(zoomView(view, frame, full, frame.plot.x + frame.plot.w / 2, frame.plot.y + frame.plot.h / 2, k), { glide: true });
    },
    resetView() {
      api.setView(null, { glide: true });
    },
    isZoomed: () => isZoomed(view),
    canZoom: () => !!frame,
    /** Whether the axes or the data are still on their way. */
    isMoving: () => waiting || ['enter', 'data', 'view'].some((name) => tracks.on(name)),
    setCursor(cursor) {
      canvas.style.cursor = cursor || '';
    },
    on(name, fn) {
      (listeners[name] = listeners[name] || []).push(fn);
      return () => {
        listeners[name] = (listeners[name] || []).filter((f) => f !== fn);
      };
    },
    emit,
    destroy() {
      destroyed = true;
      cancelFrame(frameRequest);
      if (unwatch) unwatch();
      unprint();
      tracks.clear();
      painter.forget();
      detachGestures();
      if (detachLabel) detachLabel();
      for (const plugin of plugins) if (plugin.uninstall) plugin.uninstall();
      overlay.remove();
    },
  };

  const unwatch = watchScreen(canvas, (on) => {
    onScreen = on;
    if (!on || !waiting) return;
    waiting = false;
    tracks.start('enter', calm() ? 0 : MOVES.enter, EASE.out);
    request();
  });
  if (unwatch) {
    onScreen = false;
    waiting = entrance && !calm();
    canvas.classList.toggle('is-entering', waiting);
  }

  // on paper nothing enters the scene and nothing is on its way; and there is one canvas only, because the
  // transparent one does not follow the width of the sheet, and Chromium prints it white (kitGuide.css hides it)
  const unprint = aroundPrint(() => {
    // a section that has never been near the screen has no measures yet: here they are asked for
    if (width <= 0) width = Math.round(canvas.clientWidth);
    if (width <= 0) return;
    firstDrawn = true;
    waiting = false;
    tracks.clear();
    cancelFrame(frameRequest);
    render();
    const ctx = canvas.getContext('2d');
    ctx.setTransform(density(), 0, 0, density(), 0, 0);
    drawExtras(ctx);
  }, redraw);

  // the gestures go to the plugins in order: the first that takes a press follows it to the end
  let active = null;
  // the cursor is the kit's only when a plugin asked for one: a canvas that sets its own (a point to grab) keeps it
  let cursorSet = false;
  const detachGestures = attachGestures(canvas, {
    hover(p) {
      let cursor = '';
      for (const plugin of plugins) {
        const c = plugin.hover && plugin.hover(p);
        if (c) {
          cursor = c;
          break;
        }
      }
      if (cursor || cursorSet) api.setCursor(cursor);
      cursorSet = !!cursor;
    },
    leave() {
      for (const plugin of plugins) if (plugin.leave) plugin.leave();
      if (cursorSet) api.setCursor('');
      cursorSet = false;
    },
    press(p) {
      active = plugins.find((plugin) => plugin.pointerDown && plugin.pointerDown(p)) || null;
      // the label waits while a plugin follows the drag
      if (active && detachLabel && detachLabel.suspend) detachLabel.suspend(true);
      return !!active;
    },
    drag(p, start) {
      if (active && active.pointerMove) active.pointerMove(p, start);
    },
    release(p, start) {
      if (active && active.pointerUp) active.pointerUp(p, start);
      if (active && detachLabel && detachLabel.suspend) detachLabel.suspend(false);
      active = null;
    },
    dblclick: (p) => plugins.some((plugin) => plugin.doubleClick && plugin.doubleClick(p)),
    wheel: (p, w) => plugins.some((plugin) => plugin.wheel && plugin.wheel(p, w)),
    pinch: (g) => plugins.some((plugin) => plugin.pinch && plugin.pinch(g)),
    key: (e) => plugins.some((plugin) => plugin.key && plugin.key(e)),
  });
  for (const plugin of plugins) if (plugin.install) plugin.install(api);
  return api;
}

return { createChart };
})();

var kitPlugins$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitPlugins.js
// Le interazioni di un grafico (kitChart.js), una per plugin. Un plugin e'
// un oggetto con i soli metodi che gli servono (Interface Segregation):
//   install(chart), uninstall()
//   hover(p) -> cursore o '', leave()
//   pointerDown(p) -> true per tenere il gesto, pointerMove(p, start), pointerUp(p, start)
//   doubleClick(p), wheel(p, { deltaY, ctrl }), pinch({ x, y, scale, dx, dy }), key(event) -> true se usati
//   overlay(ctx, frame, palette): i suoi segni sulla tela trasparente sopra il grafico
// Un'interazione nuova e' un plugin nuovo: il controllore non cambia.
const { calm, clock } = kitScreen$;
const { boxView, inPlot, panView, pixelAt, valueAt, zoomView } = kitView$;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** The beats of a line that a guide asks to drag: how long one is, and how many. */
const CALL_MS = 1000;
const CALLS = 6;

/**
 * Zoom and panning: ctrl (or cmd) + wheel and two fingers zoom about the
 * pointer; a drag selects the rectangle to enlarge, or moves the view once
 * it is enlarged (with shift it always selects); a double click and the
 * keys 0 or Escape go back to the whole chart; + and - zoom, the arrows
 * move. A plain wheel scrolls the page, and the chart says (event 'hint')
 * how to zoom instead. On a canvas where dragging already means something
 * (a point to move, a curve to draw) `drag: false` leaves the drag to it,
 * and `panKeys: 'shift'` moves the view only with shift + arrows, when the
 * arrows are taken too.
 */
function zoomPan({ drag = true, panKeys = 'arrows' } = {}) {
  let chart = null;
  let mode = null; // 'pan' or 'box' during a drag
  let box = null;
  let last = null;
  return {
    name: 'zoomPan',
    install(c) {
      chart = c;
    },
    hover(p) {
      const f = chart.getFrame();
      if (!drag || !inPlot(f, p.x, p.y)) return '';
      return chart.isZoomed() && !p.shift ? 'grab' : 'zoom-in';
    },
    pointerDown(p) {
      const f = chart.getFrame();
      if (!drag || !f || p.pointerType === 'touch' || !inPlot(f, p.x, p.y)) return false;
      if (chart.isZoomed() && !p.shift) {
        mode = 'pan';
        last = p;
        chart.setCursor('grabbing');
        return true;
      }
      mode = 'box';
      box = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      return true;
    },
    pointerMove(p) {
      const f = chart.getFrame();
      if (!f) return;
      if (mode === 'pan') {
        chart.setView(panView(chart.getView(), f, chart.getFullView(), p.x - last.x, p.y - last.y));
        last = p;
      } else if (mode === 'box') {
        box.x1 = clamp(p.x, f.plot.x, f.plot.x + f.plot.w);
        box.y1 = clamp(p.y, f.plot.y, f.plot.y + f.plot.h);
        chart.requestOverlay();
      }
    },
    pointerUp() {
      const f = chart.getFrame();
      if (mode === 'box' && box && f) {
        const wide = Math.abs(box.x1 - box.x0) > 6 && f.zoom !== 'y';
        const tall = Math.abs(box.y1 - box.y0) > 6 && f.zoom !== 'x';
        if (wide || tall) {
          const { plot } = f;
          // a thin selection enlarges one axis only, the other one stays as it is
          const x0 = wide ? box.x0 : plot.x;
          const x1 = wide ? box.x1 : plot.x + plot.w;
          const y0 = tall ? box.y0 : plot.y;
          const y1 = tall ? box.y1 : plot.y + plot.h;
          const next = boxView(chart.getView(), f, chart.getFullView(), x0, y0, x1, y1);
          const view = chart.getView();
          chart.setView({ x: wide ? next && next.x : view && view.x, y: tall ? next && next.y : view && view.y }, { glide: true });
        }
      }
      mode = null;
      box = null;
      chart.requestOverlay();
      chart.setCursor('');
    },
    doubleClick() {
      if (!chart.isZoomed()) return false;
      chart.resetView();
      return true;
    },
    wheel(p, w) {
      const f = chart.getFrame();
      if (!f || !inPlot(f, p.x, p.y)) return false;
      if (!w.ctrl) {
        chart.emit('hint');
        return false;
      }
      chart.setView(zoomView(chart.getView(), f, chart.getFullView(), p.x, p.y, Math.exp(-w.deltaY * 0.0025)));
      return true;
    },
    pinch(g) {
      const f = chart.getFrame();
      if (!f) return false;
      const zoomed = zoomView(chart.getView(), f, chart.getFullView(), g.x, g.y, g.scale);
      chart.setView(zoomed ? panView(zoomed, f, chart.getFullView(), g.dx, g.dy) : null);
      return true;
    },
    key(e) {
      const f = chart.getFrame();
      if (!f) return false;
      if (e.key === '+' || e.key === '=') {
        chart.zoomBy(1.5);
        return true;
      }
      if (e.key === '-' || e.key === '_') {
        if (!chart.isZoomed()) return false;
        chart.zoomBy(1 / 1.5);
        return true;
      }
      if (e.key === '0' || e.key === 'Escape') {
        if (!chart.isZoomed()) return false;
        chart.resetView();
        return true;
      }
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!step || !chart.isZoomed() || (panKeys === 'shift' && !e.shiftKey)) return false;
      chart.setView(panView(chart.getView(), f, chart.getFullView(), -step[0] * f.plot.w * 0.1, -step[1] * f.plot.h * 0.1));
      return true;
    },
    overlay(ctx, f, pal) {
      if (mode !== 'box' || !box) return;
      const yOnly = f.zoom === 'y';
      const xOnly = f.zoom === 'x';
      const x = yOnly ? f.plot.x : Math.min(box.x0, box.x1);
      const w = yOnly ? f.plot.w : Math.abs(box.x1 - box.x0);
      const y = xOnly ? f.plot.y : Math.min(box.y0, box.y1);
      const h = xOnly ? f.plot.h : Math.abs(box.y1 - box.y0);
      ctx.fillStyle = pal.highlight;
      ctx.globalAlpha = 0.1;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + 0.5, y + 0.5, w, h);
      ctx.setLineDash([]);
    },
  };
}

/**
 * Lines to drag on the chart, bound to the parameters of its spec: specs
 * [{ id, axis: 'x' (a vertical line) or 'y' (a horizontal one), value,
 * min, max, step?, values? (the allowed ones), label? }], in the units of
 * the axes. onChange(id, value) receives the new value while dragging; the
 * line itself moves when the spec gives the new value back (setSpecs).
 * call(id) makes the knob of a line beat, to say "take me" (null: no more);
 * knobs() says along which edges of the plot the knobs of the vertical lines
 * stand, { top, bottom }.
 */
function handles({ onChange, onEnd = null }) {
  let chart = null;
  let specs = [];
  let grabbed = null;
  let called = null; // { id, since } while a guide points at a line
  let calling = 0;
  const beat = () => (called && !grabbed && !calm() ? ((clock() - called.since) % CALL_MS) / CALL_MS : 0);
  const callAgain = () => {
    calling = 0;
    if (!called || !chart) return;
    chart.requestOverlay();
    if (!calm() && clock() - called.since < CALLS * CALL_MS) calling = requestAnimationFrame(callAgain);
  };
  const where = (f, spec) => {
    const at = spec.axis === 'x' ? pixelAt(f, spec.value, null).x : pixelAt(f, null, spec.value).y;
    if (at === null || !Number.isFinite(at)) return null;
    const inside = spec.axis === 'x' ? at >= f.plot.x - 1 && at <= f.plot.x + f.plot.w + 1 : at >= f.plot.y - 1 && at <= f.plot.y + f.plot.h + 1;
    return inside ? at : null;
  };
  // the knob of a vertical line stands at its top, above the bars, or at its bottom when the line runs under the zoom buttons
  const isLow = (f, spec, at) => spec.axis === 'x' && at > f.plot.x + f.plot.w - 96;
  const near = (p) => {
    const f = chart && chart.getFrame();
    if (!f || !inPlot(f, p.x, p.y, 8)) return null;
    const reach = p.pointerType === 'touch' ? 14 : 7;
    let best = null;
    let distance = reach;
    for (const spec of specs) {
      const at = where(f, spec);
      if (at === null) continue;
      const d = Math.abs((spec.axis === 'x' ? p.x : p.y) - at);
      if (d <= distance) {
        best = spec;
        distance = d;
      }
    }
    return best;
  };
  const snap = (spec, v) => {
    if (spec.values && spec.values.length) {
      // on a logarithmic axis the nearest value is the nearest in the logarithms, as the eye sees it
      const f = chart && chart.getFrame();
      const axis = f && f[spec.axis];
      const t = axis && axis.log ? (u) => Math.log10(u) : (u) => u;
      return spec.values.reduce((a, b) => (Math.abs(t(b) - t(v)) < Math.abs(t(a) - t(v)) ? b : a));
    }
    let out = clamp(v, spec.min ?? -Infinity, spec.max ?? Infinity);
    if (spec.step) out = Math.round(out / spec.step) * spec.step;
    return Number(out.toPrecision(12));
  };
  return {
    name: 'handles',
    install(c) {
      chart = c;
    },
    uninstall() {
      cancelAnimationFrame(calling);
      called = null;
    },
    setSpecs(next) {
      specs = next || [];
      if (chart) chart.requestOverlay();
    },
    knobs() {
      const f = chart && chart.getFrame();
      const low = f ? specs.filter((spec) => spec.axis === 'x' && where(f, spec) !== null).map((spec) => isLow(f, spec, where(f, spec))) : [];
      return { top: low.includes(false), bottom: low.includes(true) };
    },
    call(id) {
      called = id === null || id === undefined ? null : { id, since: clock() };
      cancelAnimationFrame(calling);
      callAgain();
      if (!called && chart) chart.requestOverlay();
    },
    hover(p) {
      const spec = near(p);
      if (!spec) return '';
      return spec.axis === 'x' ? 'ew-resize' : 'ns-resize';
    },
    pointerDown(p) {
      grabbed = near(p);
      if (!grabbed) return false;
      chart.setCursor(grabbed.axis === 'x' ? 'ew-resize' : 'ns-resize');
      return true;
    },
    pointerMove(p) {
      const f = chart.getFrame();
      if (!grabbed || !f) return;
      const v = valueAt(f, p.x, p.y)[grabbed.axis];
      if (v === null || !Number.isFinite(v)) return;
      const next = snap(grabbed, v);
      if (next !== grabbed.value) {
        grabbed = { ...grabbed, value: next };
        onChange(grabbed.id, next);
      }
    },
    pointerUp() {
      if (grabbed && onEnd) onEnd(grabbed.id);
      grabbed = null;
      chart.setCursor('');
      // the line is thin again as soon as it is let go
      chart.requestOverlay();
    },
    overlay(ctx, f, pal) {
      for (const spec of specs) {
        const at = where(f, spec);
        if (at === null) continue;
        const active = grabbed && grabbed.id === spec.id;
        ctx.strokeStyle = pal.highlight;
        ctx.fillStyle = pal.highlight;
        ctx.lineWidth = active ? 2.5 : 1.8;
        ctx.beginPath();
        if (spec.axis === 'x') {
          ctx.moveTo(at, f.plot.y);
          ctx.lineTo(at, f.plot.y + f.plot.h);
        } else {
          ctx.moveTo(f.plot.x, at);
          ctx.lineTo(f.plot.x + f.plot.w, at);
        }
        ctx.stroke();
        // the knob to grab, with the label beside it: at the left of a horizontal line, away from
        // the zoom buttons in the top right corner, and at the top or at the bottom of a vertical one
        const low = isLow(f, spec, at);
        const kx = spec.axis === 'x' ? at : f.plot.x + 9;
        let ky = at;
        if (spec.axis === 'x') ky = low ? f.plot.y + f.plot.h - 9 : f.plot.y + 9;
        const k = called && called.id === spec.id ? beat() : 0;
        if (k > 0) {
          ctx.globalAlpha = 0.5 * (1 - k);
          ctx.beginPath();
          ctx.arc(kx, ky, 6 + 14 * k, 0, 2 * Math.PI);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.arc(kx, ky, active ? 7 : 6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = pal.background;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (spec.label) {
          ctx.font = '11px sans-serif';
          ctx.fillStyle = pal.text;
          const right = spec.axis === 'x' && at > f.plot.x + f.plot.w * 0.7;
          ctx.textAlign = right ? 'right' : 'left';
          const tx = spec.axis === 'x' ? at + (right ? -10 : 10) : kx + 11;
          // above the line, or below it when the line is at the top of the plot
          let ty = spec.axis === 'x' ? ky + 4 : at - 7;
          if (spec.axis === 'y' && at - f.plot.y < 16) ty = at + 15;
          ctx.fillText(spec.label, tx, ty);
        }
      }
    },
  };
}

return { zoomPan, handles };
})();

var kitMarks$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitMarks.js
// I segni con cui una guida indica qualcosa sul grafico: che cosa c'e' su un
// asse, un punto, una distanza, un pezzo dell'asse, una riga. Stanno sulla
// tela trasparente sopra il grafico, nelle unita' degli assi, quindi
// seguono lo zoom e i movimenti. Un segno nuovo e' una funzione in piu' in
// SHAPES: { type, ...dove, text? }.
const { calm, clock } = kitScreen$;
const { pixelAt } = kitView$;

const FONT = '600 12px system-ui, sans-serif';
const BEAT_MS = 900;
const BEATS = 3;
/** The height of what may already be written along an edge of the plot, in pixels. */
const BUSY = 15;

const clamp = (v, lo, hi) => Math.min(Math.max(lo, hi), Math.max(lo, v));

/** The corner taken by the buttons of the zoom, { left, top, bottom } in the pixels of the overlay, or null without them. */
function cornerOf({ overlay }) {
  const stage = overlay.closest('.kit-stage, .kit-source');
  const tools = stage && stage.querySelector('.kit-tools');
  if (!tools || tools.hidden) return null;
  const [box, taken] = [overlay.getBoundingClientRect(), tools.getBoundingClientRect()];
  return { left: taken.left - box.left, top: taken.top - box.top, bottom: taken.bottom - box.top };
}

/** A short text on a pill, kept inside the plot and out of the corner of the buttons; (x, y) is its middle. */
function pill(ctx, pal, { plot, corner }, text, x, y) {
  if (!text) return;
  ctx.font = FONT;
  const w = ctx.measureText(text).width + 14;
  const h = 20;
  const lowest = plot.y + plot.h - h - 2;
  const left = clamp(x - w / 2, plot.x + 2, plot.x + plot.w - w - 2);
  const free = clamp(y - h / 2, plot.y + 2, lowest);
  const under = corner && left + w > corner.left - 4 && free < corner.bottom + 4 && free + h > corner.top;
  const top = under ? Math.min(corner.bottom + 5, lowest) : free;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(left, top, w, h, 10);
  else ctx.rect(left, top, w, h);
  ctx.fillStyle = pal.background;
  ctx.fill();
  ctx.strokeStyle = pal.highlight;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'center';
  ctx.fillText(text, left + w / 2, top + 14);
}

/** A line with an arrow head at its end, and at its start when both is true. */
function arrow(ctx, x0, y0, x1, y1, both = false) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const tip = (x, y, turn) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 8 * Math.cos(turn - 0.45), y - 8 * Math.sin(turn - 0.45));
    ctx.lineTo(x - 8 * Math.cos(turn + 0.45), y - 8 * Math.sin(turn + 0.45));
    ctx.closePath();
    ctx.fill();
  };
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  tip(x1, y1, angle);
  if (both) tip(x0, y0, angle + Math.PI);
}

const SHAPES = {
  /** What an axis means: { axis: 'x' or 'y', text, busy }. busy: something is already written at that edge of the plot (the name of the axis, the knob of a line), and the arrow keeps clear of it. */
  axis(ctx, f, pal, m) {
    const { x, y, w, h } = f.plot;
    const inside = m.busy ? BUSY : 0;
    if (m.axis === 'x') {
      const at = y + h - 9 - inside;
      arrow(ctx, x + 22, at, x + w - 10, at);
      pill(ctx, pal, f, m.text, x + w * 0.56, at - 15);
    } else {
      arrow(ctx, x + 11, y + h - 20, x + 11, y + 10 + inside);
      ctx.font = FONT;
      pill(ctx, pal, f, m.text, x + 26 + ctx.measureText(m.text || '').width / 2, y + 18 + inside);
    }
  },
  /** A point: { x, y, text }. */
  point(ctx, f, pal, m, beat) {
    const at = pixelAt(f, m.x, m.y);
    if (at.x === null) return;
    ring(ctx, at.x, at.y, beat);
    const above = at.y - 26 > f.plot.y;
    pill(ctx, pal, f, m.text, at.x, above ? at.y - 24 : at.y + 26);
  },
  /** The rectangle of something under the pointer, in pixels: { rect, text }. */
  rect(ctx, f, pal, m, beat) {
    const { x, y, width, height } = m.rect;
    ctx.globalAlpha = 0.14 + 0.14 * (1 - beat);
    ctx.fillRect(x - 2, y, Math.max(6, width) + 4, height);
    ctx.globalAlpha = 1;
    ctx.strokeRect(x - 2, y + 1, Math.max(6, width) + 4, height - 2);
    if (f) pill(ctx, pal, f, m.text, x + width / 2, y + 16);
  },
  /** A vertical line at x: { x, text }. */
  here(ctx, f, pal, m) {
    const at = pixelAt(f, m.x, null).x;
    if (at === null) return;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(at, f.plot.y);
    ctx.lineTo(at, f.plot.y + f.plot.h);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, pal, f, m.text, at, f.plot.y + 16);
  },
  /** A horizontal line at y: { y, text }. */
  level(ctx, f, pal, m) {
    const at = pixelAt(f, null, m.y).y;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(f.plot.x, at);
    ctx.lineTo(f.plot.x + f.plot.w, at);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, pal, f, m.text, f.plot.x + f.plot.w * 0.5, at - 14 > f.plot.y + 8 ? at - 14 : at + 14);
  },
  /** A stretch of the x axis: { x0, x1, text }. */
  span(ctx, f, pal, m) {
    const lo = f.plot.x;
    const hi = f.plot.x + f.plot.w;
    const a = clamp(pixelAt(f, m.x0, null).x ?? lo, lo, hi);
    const b = clamp(pixelAt(f, m.x1, null).x ?? hi, lo, hi);
    ctx.globalAlpha = 0.13;
    ctx.fillRect(a, f.plot.y, b - a, f.plot.h);
    ctx.globalAlpha = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (const x of [a, b]) {
      ctx.moveTo(x, f.plot.y);
      ctx.lineTo(x, f.plot.y + f.plot.h);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, pal, f, m.text, (a + b) / 2, f.plot.y + 16);
  },
  /** A stretch of the y axis: { y0, y1, text }. */
  strip(ctx, f, pal, m) {
    const lo = f.plot.y;
    const hi = f.plot.y + f.plot.h;
    const a = clamp(pixelAt(f, null, m.y1).y, lo, hi);
    const b = clamp(pixelAt(f, null, m.y0).y, lo, hi);
    ctx.globalAlpha = 0.13;
    ctx.fillRect(f.plot.x, a, f.plot.w, b - a);
    ctx.globalAlpha = 1;
    pill(ctx, pal, f, m.text, f.plot.x + f.plot.w * 0.5, (a + b) / 2);
  },
  /** How far apart two heights are at x: { x, y0, y1, text }. */
  gap(ctx, f, pal, m) {
    const a = pixelAt(f, m.x, m.y0);
    const b = pixelAt(f, m.x, m.y1);
    if (a.x === null || !Number.isFinite(a.y) || !Number.isFinite(b.y)) return;
    const top = clamp(Math.min(a.y, b.y), f.plot.y, f.plot.y + f.plot.h);
    const bottom = clamp(Math.max(a.y, b.y), f.plot.y, f.plot.y + f.plot.h);
    if (bottom - top > 22) arrow(ctx, a.x, bottom, a.x, top, true);
    else {
      ctx.beginPath();
      ctx.moveTo(a.x, top);
      ctx.lineTo(a.x, bottom);
      ctx.stroke();
    }
    const right = a.x < f.plot.x + f.plot.w * 0.6;
    ctx.font = FONT;
    const half = ctx.measureText(m.text || '').width / 2 + 16;
    pill(ctx, pal, f, m.text, right ? a.x + half : a.x - half, (top + bottom) / 2);
  },
};

/** A ring around a point, and a wider one that goes away at every beat. */
function ring(ctx, x, y, beat) {
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, 2 * Math.PI);
  ctx.stroke();
  if (beat <= 0 || beat >= 1) return;
  ctx.globalAlpha = 1 - beat;
  ctx.beginPath();
  ctx.arc(x, y, 8 + 14 * beat, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The plugin of the marks: set(list) shows them, set([]) takes them away. They beat a few times when they arrive, then stay still. */
function marks() {
  let chart = null;
  let list = [];
  let request = 0;
  let born = 0;
  const beat = () => {
    const t = (clock() - born) / BEAT_MS;
    return t < BEATS ? t % 1 : 0;
  };
  const step = () => {
    request = 0;
    if (!chart) return;
    chart.requestOverlay();
    if (clock() - born < BEATS * BEAT_MS) request = requestAnimationFrame(step);
  };
  return {
    name: 'marks',
    // a rectangle can be drawn also on a chart without axes
    frameless: true,
    install(c) {
      chart = c;
    },
    uninstall() {
      cancelAnimationFrame(request);
      chart = null;
    },
    set(next, { still = false } = {}) {
      list = next || [];
      if (!chart) return;
      if (!still) born = calm() || !list.length ? -Infinity : clock();
      cancelAnimationFrame(request);
      request = 0;
      step();
    },
    overlay(ctx, f, pal) {
      const frame = f && list.length ? { ...f, corner: cornerOf(chart) } : f;
      for (const m of list) {
        if (!frame && m.type !== 'rect') continue;
        ctx.save();
        ctx.strokeStyle = pal.highlight;
        ctx.fillStyle = pal.highlight;
        ctx.lineWidth = 2;
        SHAPES[m.type](ctx, frame, pal, m, beat());
        ctx.restore();
      }
    },
  };
}

return { marks };
})();

var kitSketch$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitSketch.js
// "Indovinate, poi scoprite": chi legge disegna sul grafico la curva che si
// aspetta, con il mouse, con un dito o con le frecce, e poi la confronta con
// quella vera. Qui ci sono la matita (un plugin del grafico) e il conto di
// quanto il disegno e' lontano dalla curva, in frazioni dell'altezza del
// grafico. Chi nasconde la curva e la scopre e' la guida (kitGuide.js).
const { inPlot, toPixel, toValue, valueAt } = kitView$;

/** The columns a drawn line is made of. */
const COLUMNS = 48;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const scaled = (axis, v) => (axis.log ? Math.log10(v) : v);

/** The height of a line through the points [x, y] (x growing) at x, straight between two points on the axes of the chart; null outside them. */
function heightAt(points, x, frame) {
  if (!points.length || x < points[0][0] || x > points[points.length - 1][0]) return null;
  let i = 1;
  while (i < points.length && points[i][0] < x) i++;
  if (i >= points.length) return points[points.length - 1][1];
  const [x0, y0] = points[i - 1];
  const [x1, y1] = points[i];
  if (x1 === x0) return y1;
  const t = (scaled(frame.x, x) - scaled(frame.x, x0)) / (scaled(frame.x, x1) - scaled(frame.x, x0));
  if (frame.y.log && y0 > 0 && y1 > 0) return y0 * (y1 / y0) ** t;
  return y0 + (y1 - y0) * t;
}

/** How far the drawn heights `ys` at the places `xs` are from the true line: the mean distance as a share of the height of the chart, from 0 to 1. */
function gapOf(xs, ys, points, frame) {
  const share = (v) => clamp(toPixel(frame.y, v, 0, 1), 0, 1);
  let sum = 0;
  let count = 0;
  xs.forEach((x, i) => {
    const truth = heightAt(points, x, frame);
    if (ys[i] === null || truth === null) return;
    sum += Math.abs(share(ys[i]) - share(truth));
    count += 1;
  });
  return count ? sum / count : 1;
}

/** The heights with the empty columns filled: straight between two drawn ones, flat beyond the last. */
function filled(ys) {
  const known = ys.map((y, i) => [i, y]).filter(([, y]) => y !== null);
  if (!known.length) return ys;
  return ys.map((y, i) => {
    if (y !== null) return y;
    const before = known.filter(([k]) => k < i).pop();
    const after = known.find(([k]) => k > i);
    if (!before) return after[1];
    if (!after) return before[1];
    return before[1] + ((after[1] - before[1]) * (i - before[0])) / (after[0] - before[0]);
  });
}

/**
 * The pencil, a plugin of the chart. start({ points, given, hint,
 * onChange }) asks for a line over the points [x, y] of the hidden one:
 * `given`, from 0 to 1, is the share of it already on the chart, `hint` what
 * is written where nothing is drawn yet. ready() says whether enough has been
 * drawn; reveal() ends the drawing and gives the gap; clear() starts again;
 * stop() takes everything away.
 */
function sketch() {
  let chart = null;
  let job = null;
  let last = null;

  const column = (f, px) => {
    const at = toValue(f.x, clamp(px, f.plot.x, f.plot.x + f.plot.w), f.plot.x, f.plot.x + f.plot.w);
    let best = job.first;
    for (let i = job.first; i < COLUMNS; i++) if (Math.abs(scaled(f.x, job.xs[i]) - scaled(f.x, at)) < Math.abs(scaled(f.x, job.xs[best]) - scaled(f.x, at))) best = i;
    return best;
  };
  const height = (f, py) => valueAt(f, f.plot.x, clamp(py, f.plot.y, f.plot.y + f.plot.h)).y;
  const changed = () => {
    chart.requestOverlay();
    job.onChange();
  };
  // from the last column to this one, so that a fast pointer leaves no holes
  const put = (p) => {
    const f = chart.getFrame();
    if (!f) return;
    const i = column(f, p.x);
    const py = clamp(p.y, f.plot.y, f.plot.y + f.plot.h);
    const from = last || { i, py };
    const n = Math.max(1, Math.abs(i - from.i));
    for (let s = 0; s <= n; s++) job.ys[Math.round(from.i + ((i - from.i) * s) / n)] = height(f, from.py + ((py - from.py) * s) / n);
    last = { i, py };
    job.cursor = i;
    changed();
  };
  const drawing = () => !!job && !job.done;

  return {
    name: 'sketch',
    install(c) {
      chart = c;
    },
    start({ points, given = 0, hint = '', onChange = () => {} }) {
      const f = chart.getFrame();
      if (!f || !f.x || !points || points.length < 2) return false;
      const x0 = Math.max(f.x.min, points[0][0]);
      const x1 = Math.min(f.x.max, points[points.length - 1][0]);
      const at = (t) => toValue({ ...f.x, min: x0, max: x1 }, t, 0, 1);
      const xs = Array.from({ length: COLUMNS }, (_, i) => at(i / (COLUMNS - 1)));
      // the columns the curve already fills: never so many that nothing is left to draw
      const first = Math.min(COLUMNS - 8, xs.filter((x) => toPixel(f.x, x, 0, 1) < given).length);
      job = { points, xs, ys: new Array(COLUMNS).fill(null), first, cursor: first, hint, onChange, done: false };
      last = null;
      chart.requestOverlay();
      return true;
    },
    ready: () => !!job && job.ys.filter((y) => y !== null).length >= (COLUMNS - job.first) * 0.5,
    started: () => !!job && job.ys.some((y) => y !== null),
    clear() {
      if (!job) return;
      job.ys.fill(null);
      job.done = false;
      job.cursor = job.first;
      last = null;
      changed();
    },
    reveal() {
      const f = chart.getFrame();
      if (!job || !f) return null;
      job.ys = job.ys.map((y, i) => (i < job.first ? null : y));
      const full = filled(job.ys.slice(job.first));
      job.ys = [...new Array(job.first).fill(null), ...full];
      job.done = true;
      chart.requestOverlay();
      return gapOf(job.xs, job.ys, job.points, f);
    },
    stop() {
      job = null;
      last = null;
      if (chart) chart.requestOverlay();
    },
    hover(p) {
      return drawing() && inPlot(chart.getFrame(), p.x, p.y) ? 'crosshair' : '';
    },
    pointerDown(p) {
      if (!drawing() || !inPlot(chart.getFrame(), p.x, p.y, 10)) return false;
      last = null;
      put(p);
      return true;
    },
    pointerMove: (p) => put(p),
    pointerUp() {
      last = null;
    },
    // while a line is drawn the chart keeps still: its axes are the paper
    wheel: (p, w) => drawing() && w.ctrl,
    pinch: () => drawing(),
    doubleClick: () => drawing(),
    key(e) {
      if (!drawing() || e.ctrlKey || e.metaKey || e.altKey) return false;
      const f = chart.getFrame();
      const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      const lift = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!f || (!move && !lift)) return false;
      const pixel = (v) => toPixel(f.y, v, f.plot.y + f.plot.h, f.plot.y);
      const middle = f.plot.y + f.plot.h / 2;
      const now = job.ys[job.cursor];
      if (move) {
        // the line goes on at the same height, which up and down then change
        const next = clamp(job.cursor + move, job.first, COLUMNS - 1);
        if (now === null) job.ys[job.cursor] = height(f, middle);
        if (job.ys[next] === null) job.ys[next] = job.ys[job.cursor];
        job.cursor = next;
      } else job.ys[job.cursor] = height(f, (now === null ? middle : pixel(now)) + lift * f.plot.h * 0.04);
      changed();
      return true;
    },
    overlay(ctx, f, pal) {
      if (!job || !f || !f.x) return;
      const px = (x) => toPixel(f.x, x, f.plot.x, f.plot.x + f.plot.w);
      const py = (y) => clamp(toPixel(f.y, y, f.plot.y + f.plot.h, f.plot.y), f.plot.y, f.plot.y + f.plot.h);
      const line = job.xs.map((x, i) => (job.ys[i] === null ? null : [px(x), py(job.ys[i])]));
      ctx.save();
      ctx.beginPath();
      ctx.rect(f.plot.x, f.plot.y, f.plot.w, f.plot.h);
      ctx.clip();
      if (job.done) {
        // the space between the two lines: what the guess missed
        const pairs = job.xs.map((x, i) => [line[i], heightAt(job.points, x, f)]).filter(([p, y]) => p && y !== null);
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = pal.highlight;
        ctx.beginPath();
        pairs.forEach(([p], k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        for (let k = pairs.length - 1; k >= 0; k--) ctx.lineTo(pairs[k][0][0], py(pairs[k][1]));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        // the paper: where the drawing begins, and what to do there
        const x = px(job.xs[job.first]);
        ctx.globalAlpha = 0.06;
        ctx.fillStyle = pal.highlight;
        ctx.fillRect(x, f.plot.y, f.plot.x + f.plot.w - x, f.plot.h);
        ctx.globalAlpha = 1;
        if (!line.some(Boolean) && job.hint) {
          ctx.font = '600 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = pal.highlight;
          // a border in the colour of the background: the words are read over the other lines too
          ctx.strokeStyle = pal.background;
          ctx.lineWidth = 5;
          ctx.lineJoin = 'round';
          const at = [(x + f.plot.x + f.plot.w) / 2, f.plot.y + f.plot.h * 0.45];
          ctx.strokeText(job.hint, ...at);
          ctx.fillText(job.hint, ...at);
        }
      }
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash(job.done ? [1, 6] : []);
      ctx.beginPath();
      line.forEach((p, i) => p && (i && line[i - 1] ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
      ctx.setLineDash([]);
      const at = drawing() && line[job.cursor];
      if (at) {
        ctx.beginPath();
        ctx.arc(at[0], at[1], 6, 0, 2 * Math.PI);
        ctx.fillStyle = pal.highlight;
        ctx.fill();
        ctx.strokeStyle = pal.background;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    },
  };
}

return { COLUMNS, heightAt, gapOf, filled, sketch };
})();

var kitPlayer$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitPlayer.js
// Il lettore delle animazioni: un tempo t da 0 a frames - 1 che avanza a
// una certa velocita', con avvio, pausa, un passo avanti o indietro e un
// punto qualsiasi. Non sa niente di grafici: a ogni passo chiama
// onFrame(t), e chi lo usa ridisegna. All'inizio sta sull'ultimo passo, cosi'
// chi non preme Avvia vede il grafico completo, e non parte mai da solo:
// rispetta anche chi ha chiesto meno movimento.

const requestFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(() => fn(Date.now()), 16));
const cancelFrame = (id) => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id));

/**
 * A player of `frames` steps, one every `ms` milliseconds at speed 1.
 * onFrame(t) draws step t; onChange(state) tells the interface { t,
 * frames, playing, speed }. Returns { play, pause, toggle, step, seek,
 * setSpeed, setFrames, setMs, state, destroy }.
 */
function createPlayer({ frames = 1, ms: stepMs = 60, loop = false, onFrame, onChange = null }) {
  let ms = stepMs;
  let count = Math.max(1, frames);
  let t = count - 1;
  let playing = false;
  let speed = 1;
  let request = 0;
  let last = 0;
  let elapsed = 0;
  const state = () => ({ t, frames: count, playing, speed });
  const notify = () => {
    if (onChange) onChange(state());
  };
  const tick = (now) => {
    if (!playing) return;
    if (!last) last = now;
    elapsed += (now - last) * speed;
    last = now;
    let moved = false;
    while (elapsed >= ms && playing) {
      elapsed -= ms;
      if (t < count - 1) {
        t += 1;
        moved = true;
      } else if (loop) {
        t = 0;
        moved = true;
      } else {
        playing = false;
      }
    }
    if (moved) onFrame(t);
    notify();
    if (playing) request = requestFrame(tick);
  };
  const api = {
    play() {
      if (playing || count < 2) return;
      // at the end, play starts again from the beginning
      if (t >= count - 1) {
        t = 0;
        onFrame(t);
      }
      playing = true;
      last = 0;
      elapsed = 0;
      request = requestFrame(tick);
      notify();
    },
    pause() {
      if (!playing) return;
      playing = false;
      cancelFrame(request);
      notify();
    },
    toggle() {
      if (playing) api.pause();
      else api.play();
    },
    step(by = 1) {
      api.pause();
      const next = Math.min(count - 1, Math.max(0, t + by));
      if (next !== t) {
        t = next;
        onFrame(t);
      }
      notify();
    },
    seek(at) {
      const next = Math.min(count - 1, Math.max(0, Math.round(at)));
      if (next !== t) {
        t = next;
        onFrame(t);
      }
      notify();
    },
    setSpeed(next) {
      speed = next;
      notify();
    },
    /** A new number of steps (the parameters changed): when stopped, the player goes to the end, where the chart is complete. */
    setFrames(next) {
      count = Math.max(1, next);
      if (!playing || t > count - 1) t = count - 1;
      notify();
    },
    /** Another length of a step, in milliseconds at speed 1 (a new animation). */
    setMs(next) {
      ms = Math.max(1, next);
    },
    state,
    destroy() {
      playing = false;
      cancelFrame(request);
    },
  };
  return api;
}

return { createPlayer };
})();

var kitSpec$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitSpec.js
// I comandi di una sezione e il suo modello: i parametri che i comandi
// cambiano e, quando una simulazione dipende da loro, il suo risultato. Il
// modello e' della sezione, non del grafico: grafici e tabelle della stessa
// sezione leggono gli stessi parametri e la stessa simulazione, e non
// possono raccontare cose diverse. Non sa niente di React ne' del DOM: la
// pagina lo usa con useModel.js, il programma scaricabile direttamente.
//
//   control = { key, kind: 'slider', values: [...], label(value) }
//           | { key, kind: 'choice', options: [[value, name], ...], label }
//           | { key, kind: 'list', options: [[value, name], ...], label }   la stessa scelta, da un elenco
//           | { key, kind: 'toggle', label }
//           | { key, kind: 'text', label, most }   una frase, di al massimo `most` caratteri
//           | { kind: 'action', label, run(params) -> params }
// Le etichette sono gia' nella lingua della pagina; il modello tiene solo i
// parametri, che non dipendono dalla lingua.

/** The position of a slider: the index of the value closest to the parameter. */
function sliderIndex(control, params) {
  const v = params[control.key];
  let best = 0;
  control.values.forEach((x, i) => {
    if (Math.abs(x - v) < Math.abs(control.values[best] - v)) best = i;
  });
  return best;
}

/** The parameters after a control is used: a slider gives the index of its value, a choice or a text its value, a toggle true or false, an action nothing. */
function applyControl(control, params, input) {
  if (control.kind === 'slider') return { ...params, [control.key]: control.values[input] };
  if (['choice', 'list', 'text'].includes(control.kind)) return { ...params, [control.key]: input };
  if (control.kind === 'toggle') return { ...params, [control.key]: !!input };
  if (control.kind === 'action') return control.run(params);
  return params;
}

const keyOf = (params) => JSON.stringify(params);
const KEPT = 6;

/**
 * The state of a section with controls: { params, sim, pending, error }.
 *   params            the parameters at the start
 *   simulate(params)  optional: the steps (a generator) of a simulation, whose return value is its result
 *   simKey(params)    which parameters the simulation depends on (default: all of them)
 *   runner            the library's runStepsAsync: the simulation runs in slices of a few milliseconds
 * While a simulation runs, `sim` stays the last result (so nothing goes
 * blank) and `pending` is true; the results of the last parameters seen
 * are kept, and a simulation nobody wants any more stops between two slices.
 * Returns { get, setParams, provide, subscribe, destroy }.
 */
function createModel({ params, simulate = null, simKey = keyOf, runner = null }) {
  let state = { params: { ...params }, sim: null, pending: false, error: null };
  const cache = new Map();
  const listeners = new Set();
  let job = null;
  const set = (patch) => {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn());
  };
  const remember = (key, value) => {
    cache.delete(key);
    cache.set(key, value);
    while (cache.size > KEPT) cache.delete(cache.keys().next().value);
  };
  const run = (p) => {
    if (!simulate) return;
    const key = simKey(p);
    if (cache.has(key)) {
      if (job) job.cancel();
      job = null;
      set({ sim: cache.get(key), pending: false, error: null });
      return;
    }
    if (job && job.key === key) return;
    if (job) job.cancel();
    if (!runner) return;
    let cancelled = false;
    function* guarded() {
      const steps = simulate(p);
      let step = steps.next();
      while (!step.done) {
        if (cancelled) throw new Error('cancelled');
        yield;
        step = steps.next();
      }
      return step.value;
    }
    job = {
      key,
      cancel: () => {
        cancelled = true;
      },
    };
    set({ pending: true });
    runner(guarded).then(
      (value) => {
        if (cancelled) return;
        remember(key, value);
        job = null;
        set({ sim: value, pending: false, error: null });
      },
      (error) => {
        if (cancelled) return;
        job = null;
        set({ pending: false, error: error instanceof Error ? error.message : String(error) });
      },
    );
  };
  return {
    get: () => state,
    setParams(next) {
      set({ params: next });
      run(next);
    },
    /** A result computed elsewhere (the worker of the page) for the parameters `forParams`: used now if they are the current ones. */
    provide(value, forParams = params) {
      if (!simulate || !value) return;
      const key = simKey(forParams);
      if (!cache.has(key)) remember(key, value);
      if (simKey(state.params) === key && state.sim !== value) {
        if (job && job.key === key) {
          job.cancel();
          job = null;
        }
        set({ sim: value, pending: false, error: null });
      }
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    destroy() {
      if (job) job.cancel();
      job = null;
      listeners.clear();
    },
  };
}

return { sliderIndex, applyControl, createModel };
})();

var kitLabels$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitLabels.js
// I testi dei comandi dei grafici interattivi, uguali in ogni homework: lo
// zoom, il suggerimento, il lettore delle animazioni, la guida (quello che
// dice in ogni grafico; le parole di un grafico solo sono in hwN/guides.js).

/** What a drawing so far from the true curve deserves: the first row whose limit is above the gap. */
const verdict = (rows, gap) => rows.find(([limit]) => gap < limit)[1];
const percent = (gap) => Math.max(1, Math.round(100 * gap));

const KIT_LABELS = Object.freeze({
  it: Object.freeze({
    tools: 'Zoom del grafico',
    zoomIn: 'Ingrandisci',
    zoomOut: 'Riduci',
    reset: 'Vista intera',
    hint: 'Ctrl + rotella per ingrandire; oppure trascinate per scegliere una zona, doppio clic per tornare alla vista intera',
    touchHint: 'Due dita per ingrandire',
    player: 'Animazione',
    play: 'Avvia',
    pause: 'Pausa',
    back: 'Un passo indietro',
    forward: 'Un passo avanti',
    speed: 'Velocità',
    position: (t, n) => `Passo ${t} di ${n}`,
    pending: 'Simulazione in corso...',
    guide: Object.freeze({
      region: 'Guida al grafico',
      close: 'Chiudi la guida',
      step: (i, n) => `${i} di ${n}`,
      back: 'Indietro',
      next: 'Avanti',
      end: 'Fine',
      show: 'Mostra',
      play: 'Avvia',
      pause: 'Pausa',
      replay: 'Ancora',
      find: Object.freeze({
        max: 'Trovate il punto più alto: passateci sopra, o toccatelo.',
        min: 'Trovate il punto più basso: passateci sopra, o toccatelo.',
        first: 'Trovate il primo punto a sinistra: passateci sopra, o toccatelo.',
        last: 'Trovate l\'ultimo punto a destra: passateci sopra, o toccatelo.',
        place: 'Trovate questo punto sul grafico: passateci sopra, o toccatelo.',
      }),
      read: (text) => `Il grafico dice: "${text}".`,
      regions: Object.freeze({ formula: 'Guida alla formula', table: 'Guida alla tabella', section: 'Guida alla sezione' }),
      spot: Object.freeze({
        formula: 'Toccate il pezzo giusto della formula, o raggiungetelo con Tab e premete Invio.',
        table: 'Toccate la casella giusta della tabella, o raggiungetela con Tab e premete Invio.',
        section: 'Toccate il paragrafo giusto della sezione, o raggiungetelo con Tab e premete Invio.',
      }),
      right: 'Esatto.',
      wrong: 'Non proprio.',
      pencil: 'Disegnate sul grafico, con il mouse o con un dito. Dalla tastiera, le frecce muovono la matita.',
      here: 'disegnate qui',
      reveal: 'Scopri la curva vera',
      give: 'Mostrala e basta',
      again: 'Ridisegna',
      gap: (gap) =>
        `Distanza media fra il vostro disegno e la curva vera: ${percent(gap)}% dell'altezza del grafico. ${verdict([[0.05, 'Quasi identico.'], [0.12, 'Ci siete andati molto vicino.'], [0.25, 'L\'idea è quella, la misura no.'], [2, 'La curva vera fa tutt\'altro, ed è proprio quello che il grafico vuole mostrare.']], gap)}`,
    }),
  }),
  en: Object.freeze({
    tools: 'Chart zoom',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Whole chart',
    hint: 'Ctrl + wheel to zoom; or drag to pick an area, double click to go back to the whole chart',
    touchHint: 'Two fingers to zoom',
    player: 'Animation',
    play: 'Play',
    pause: 'Pause',
    back: 'One step back',
    forward: 'One step forward',
    speed: 'Speed',
    position: (t, n) => `Step ${t} of ${n}`,
    pending: 'Simulating...',
    guide: Object.freeze({
      region: 'Guide to the chart',
      close: 'Close the guide',
      step: (i, n) => `${i} of ${n}`,
      back: 'Back',
      next: 'Next',
      end: 'Done',
      show: 'Show me',
      play: 'Play',
      pause: 'Pause',
      replay: 'Again',
      find: Object.freeze({
        max: 'Find the highest point: move over it, or tap it.',
        min: 'Find the lowest point: move over it, or tap it.',
        first: 'Find the first point on the left: move over it, or tap it.',
        last: 'Find the last point on the right: move over it, or tap it.',
        place: 'Find this point on the chart: move over it, or tap it.',
      }),
      read: (text) => `The chart says: "${text}".`,
      regions: Object.freeze({ formula: 'Guide to the formula', table: 'Guide to the table', section: 'Guide to the section' }),
      spot: Object.freeze({
        formula: 'Tap the right piece of the formula, or reach it with Tab and press Enter.',
        table: 'Tap the right cell of the table, or reach it with Tab and press Enter.',
        section: 'Tap the right paragraph of the section, or reach it with Tab and press Enter.',
      }),
      right: 'Right.',
      wrong: 'Not quite.',
      pencil: 'Draw on the chart, with the mouse or with a finger. From the keyboard, the arrows move the pencil.',
      here: 'draw here',
      reveal: 'Reveal the true curve',
      give: 'Just show it',
      again: 'Draw again',
      gap: (gap) =>
        `On average your drawing is ${percent(gap)}% of the height of the chart away from the true curve: ${verdict([[0.05, 'almost the same.'], [0.12, 'very close.'], [0.25, 'the right idea, the wrong size.'], [2, 'the true curve does something else, and that is exactly what the chart wants to show.']], gap)}`,
    }),
  }),
});

/** The labels in a language, English when it is not known. */
const kitLabels = (lang) => KIT_LABELS[lang] || KIT_LABELS.en;

return { KIT_LABELS, kitLabels };
})();

var kitNumbers$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitNumbers.js
// I numeri nelle parole delle guide, scritti allo stesso modo in ogni
// homework: virgola e punto seguono la lingua, e quello che per uno statistico
// e' una probabilita' qui diventa "5 volte su 100" o "1 volta su 2.000".

const missing = (v) => v === null || v === undefined || Number.isNaN(v);

function numbers({ decimal, thousands, na, times, outOf, one, always, never }) {
  const local = (s) => s.replace('.', decimal);
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  /** With a fixed number of digits after the decimal point. */
  const num = (v, digits = 0) => {
    if (missing(v)) return na;
    if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
    const [whole, part] = Math.abs(v).toFixed(digits).split('.');
    const negative = v < 0 && Math.abs(v) >= 0.5 * 10 ** -digits;
    return `${negative ? '-' : ''}${group(whole)}${part ? `${decimal}${part}` : ''}`;
  };
  /** With so many significant digits, for numbers whose size is not known in advance. */
  const sig = (v, digits = 3) => {
    if (missing(v) || !Number.isFinite(v)) return num(v);
    if (v === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(v)) + 1e-12);
    if (e >= -4 && e < 9) return num(v, Math.min(12, Math.max(0, digits - 1 - e)));
    return `${num(v / 10 ** e, digits - 1)} ${times} 10^${e}`;
  };
  /** As it is, without digits that say nothing. */
  const plain = (v) => (missing(v) || !Number.isFinite(v) ? num(v) : local(String(Number(v.toPrecision(12)))));
  /** Roughly: two digits that count, or as many as asked, and no zeros at the end: "1", "0.57", "12,000". */
  const about = (v, digits = 2) => {
    if (missing(v) || !Number.isFinite(v)) return num(v);
    const round = Number(v.toPrecision(digits));
    const counting = round.toExponential().split('e')[0].replace(/[-.]/g, '').length;
    return sig(round, counting);
  };
  /** A share as a number out of 100, which needs no article before it. */
  const hundred = (v) => {
    if (missing(v)) return na;
    if (v !== 0 && Math.abs(v) < 0.001) return sig(100 * v, 2);
    return plain(Number((100 * v).toFixed(Math.abs(v) < 0.0995 ? 1 : 0)));
  };
  return Object.freeze({
    int: (v) => num(v, 0),
    num,
    sig,
    sig3: (v) => sig(v, 3),
    plain,
    about,
    hundred,
    /** How many times as much: "1.4", "6", "25". */
    fold: (v) => plain(Number(v.toFixed(v < 10 ? 1 : 0))),
    /** How often something happens, after any verb: "5 times out of 100", "1 time in 2,000", "less than 1 time in a million". */
    often: (p) => {
      if (p >= 0.995) return always;
      if (p >= 0.0195) return outOf(hundred(p));
      return p >= 1e-6 ? one(num(Number((1 / p).toPrecision(2)))) : never;
    },
  });
}

const NUMBERS = Object.freeze({
  it: numbers({ decimal: ',', thousands: '.', na: 'n/d', times: '×', outOf: (n) => `${n} volte su 100`, one: (n) => `1 volta su ${n}`, always: 'quasi sempre', never: 'meno di 1 volta su un milione' }),
  en: numbers({ decimal: '.', thousands: ',', na: 'n/a', times: '×', outOf: (n) => `${n} times out of 100`, one: (n) => `1 time in ${n}`, always: 'almost always', never: 'less than 1 time in a million' }),
});

/** The functions that write the numbers in one language: int, num(v, digits), sig(v, digits), plain, about(v, digits), hundred, fold, often. */
const numbersIn = (lang) => NUMBERS[lang === 'it' ? 'it' : 'en'];

return { numbersIn };
})();

var kitGlue$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitGlue.js
// Le formule corte dentro una frase restano su una riga sola. La usano le
// parole delle guide (kitSteps.js), i blocchi dell'Homework #10 (hw10/view.js),
// quindi la pagina e il programma scaricabile, e la sua pagina di teoria
// (theory/Theory10.jsx).

const FIRM_SPACE = String.fromCharCode(160);
// after a hyphen, a bar or a slash a line may break even before a firm space: this joiner, which takes no room, says no
const JOINER = String.fromCharCode(0x2060);
const LONGEST = 26;
const A_WORD = /[A-Za-zÀ-ÿ]{3}/;
const A_NAME = /\b(exp|max|min|Var|Cov|Bin)\b/g;
const inWords = (piece) => A_WORD.test(piece.replace(A_NAME, ''));
const A_SIGN = /^[=≥≤<>≈~→·×+-]$/;
const A_FORMULA = /[()^=|_√∞²Α-ω]/;
const A_JOINT = new RegExp(`([-|/])(?!${JOINER})`, 'g');

/**
 * A text whose short formulas stay on one line: the spaces of a parenthesis
 * without words, as in N(0, 1), and those around a sign, as in μ - σ²/2 or
 * 3.1 × 10^-5, become spaces that do not break, like the one between a
 * number and its error, 0.002 (0.001); the hyphens, the bars and the slashes
 * of a formula, as in |x|/e^(-θt), do not break it either. Never more than
 * `LONGEST` characters in a row, so that a phone can still break a long one.
 */
function glue(text) {
  const words = text
    .replace(/\((?:[^()]|\([^()]*\)){1,24}\)/g, (m) => (inWords(m) ? m : m.replace(/([-|/]) /g, `$1${JOINER}${FIRM_SPACE}`).replaceAll(' ', FIRM_SPACE)))
    .replace(/(\d%?) (?=\(-?\d)/g, `$1${FIRM_SPACE}`)
    .replace(/\bE (?=[SUXYZ]\b|[ez]\^)|\bb (?=b\b)/g, (m) => m.replace(' ', FIRM_SPACE))
    .split(' ')
    .map((w) => (w.length > 1 && A_FORMULA.test(w) && !inWords(w) ? w.replace(A_JOINT, `$1${JOINER}`) : w));
  let out = words[0];
  let run = out.length;
  for (let i = 1; i < words.length; i++) {
    const firm = (A_SIGN.test(words[i]) || A_SIGN.test(words[i - 1])) && run + 1 + words[i].length <= LONGEST;
    if (firm && /[-|/]$/.test(out)) out += JOINER;
    out += (firm ? FIRM_SPACE : ' ') + words[i];
    run = firm ? run + 1 + words[i].length : words[i].length;
  }
  return out;
}

return { glue };
})();

var kitSteps$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitSteps.js
// Le parole con cui si scrive la guida di un grafico (hwN/guides.js): una
// domanda di tutti i giorni e pochi passi. Una guida e' un dato, non codice:
// chi la scrive dice che cosa far vedere, e kitGuide.js sa come.
//
//   guide(domanda, look(...), light(...), find(...), so(...))
//
// Ogni testo e' [italiano, inglese], oppure una funzione (c) => [italiano,
// inglese] quando contiene numeri: c e' { data, params, own, F, lang }, i dati
// del grafico com'e' adesso, i parametri dei comandi della sezione, che cosa
// ne viene fuori (own, piu' sotto) e le funzioni che scrivono i numeri
// (kitNumbers.js). I numeri quindi non si
// scrivono mai a mano, e seguono i comandi. Vale anche per le parti da
// accendere e per i segni. Quello che si legge spesso da un grafico e' in
// kitRead.js, le guide dei grafici che tornano in kitRecipes.js.
//
// Un passo che serve solo qualche volta ha `when: (c) => ...`: si decide
// quando la guida si apre, e se non serve non si vede. Un passo che parla di
// un particolare ha `closer: (c) => ({ x, y })`, il pezzo degli assi da
// guardare ([da, a], o null per tutto): il grafico ci si avvicina da solo, e
// torna com'era quando i passi parlano d'altro. Un passo `move` il cui
// comando non cambia il grafico ha `own: (params) => ...`, che cosa viene
// fuori dalle scelte di chi legge: i testi e i segni lo trovano in c.own, e
// cosi' il grafico, che mostra tanti casi, fa vedere dove cade il suo.
//
// Nelle pagine di teoria una guida spiega un testo (un riquadro di formule,
// una tabella, una sezione) e si scrive con explain: i pezzi del testo hanno
// un nome (kitText.js), e light, pick (hide) e spot li usano come le parti
// di un grafico. Puo' portare i suoi numeri (data), i suoi comandi (params e
// controls, per i passi move) e un piccolo grafico sul piano (figure), che
// compare nella scheda mentre la guida e' aperta.
const { glue } = kitGlue$;

/** A guide: the question the chart answers, and the steps. */
const guide = (ask, ...steps) => Object.freeze({ ask, steps: Object.freeze(steps.flat().filter(Boolean)) });

/**
 * The guide of a text, for a page of theory: the question it answers, what it
 * brings, and the steps. `setup`:
 *   pieces     { name: where it is in the text } (kitText.js)
 *   params     the starting values of its own parameters, and controls(c) the list of
 *              its controls (as in kitSpec.js), in the language of c.lang
 *   data       (params) => the numbers its words speak of: c.data
 *   figure     (c) => the small chart, as in shared/plane.js, with say(x, y) on its
 *              layers for the label under the pointer; c.data holds the numbers of data
 *   label      the name of the small chart, [italiano, inglese], for who cannot see it
 */
const explain = (ask, setup, ...steps) => Object.freeze({ ...guide(ask, ...steps), pieces: {}, params: {}, ...setup });

// ---- i segni sul grafico (kitMarks.js)

/** What an axis means, written along it. */
const axis = (name, text) => ({ type: 'axis', axis: name, text });
/** A ring around the point (x, y). */
const point = (x, y, text = null) => ({ type: 'point', x, y, text });
/** A vertical line at x. */
const here = (x, text = null) => ({ type: 'here', x, text });
/** A horizontal line at y. */
const level = (y, text = null) => ({ type: 'level', y, text });
/** A stretch of the x axis. */
const span = (x0, x1, text = null) => ({ type: 'span', x0, x1, text });
/** A stretch of the y axis. */
const strip = (y0, y1, text = null) => ({ type: 'strip', y0, y1, text });
/** How far apart two heights are, at x. */
const gap = (x, y0, y1, text = null) => ({ type: 'gap', x, y0, y1, text });

// ---- i passi (kitGuide.js, KINDS)

/** Words, with marks on the chart if any. */
const tell = (text, more = {}) => ({ kind: 'say', text, ...more });

/** What the chart shows: the two axes in everyday words, written on the chart too. */
const look = (text, { x = null, y = null, ...more } = {}) => tell(text, { marks: [x && axis('x', x), y && axis('y', y)].filter(Boolean), ...more });

/** One part of the chart lit, the others dimmed, and what it is. */
const light = (parts, text, more = {}) => tell(text, { light: parts, ...more });

/** The answer to the question. */
const so = (text, more = {}) => tell(text, { so: true, ...more });

/**
 * A place to find on the chart with the pointer or with a finger: 'max',
 * 'min', 'first', 'last' of a part (its family knows where), or a function
 * (c) => { x, y } or { index }, or a list of them when any will do, the best
 * one first. Once found, what the label of the chart says there goes in the
 * card, followed by `after`; with `quiet` only `after` does. The words of
 * `after` know which place was found: c.found.
 */
const find = (goal, { part = null, text = null, after = null, quiet = false, ...more } = {}) => ({ kind: 'find', goal, part, text, after, quiet, ...more });

/**
 * A piece of the text to find and touch (or reach with the keyboard): `goal`
 * is its name, or a list of names when any will do, or a function of c. Once
 * found it is lit, and the words of `after` know which one: c.found.
 */
const spot = (goal, text, { after = null, ...more } = {}) => ({ kind: 'spot', goal, text, after, ...more });

/** A question with a few answers, [text, whether it is right, why]; `hide`, the parts of the chart that would give it away. */
const pick = (text, answers, { hide = null, after = null, ...more } = {}) => ({ kind: 'pick', text, answers, hide, after, ...more });

/** A curve to draw before seeing it: `part` is hidden until then, `given` is the share of it that is there from the start. */
const sketch = (part, text, { given = 0, after = null, ...more } = {}) => ({ kind: 'sketch', part, text, given, after, ...more });

/**
 * Something to change: the control `key` of the section, which the card shows
 * too; `handle` is the line of the chart that does the same when dragged, and
 * beats meanwhile. Both may be functions of c. The step is done when
 * until(params, c, start) is true, start being the parameters as they were
 * when the step began. Without a key the reader moves something on the chart
 * itself or presses a button of the page.
 */
const move = (key, until, text, { handle = null, after = null, ...more } = {}) => ({ kind: 'move', key, until, text, handle, after, ...more });

/** The animation of the chart, to start and watch to its end. */
const watch = (text, { after = null, ...more } = {}) => ({ kind: 'watch', text, after, ...more });

/** The end of a `move` step: the control is no longer where it was. */
const moved = (key) => (params, c, start) => params[key] !== start[key];

/** A text of a guide in the language of the page, with its short formulas on one line; null stays null. */
function inWords(text, c) {
  const said = typeof text === 'function' ? text(c) : text;
  if (said === null || said === undefined) return null;
  return glue(Array.isArray(said) ? said[c.lang === 'it' ? 0 : 1] : String(said));
}

return { guide, explain, axis, point, here, level, span, strip, gap, tell, look, light, so, find, spot, pick, sketch, move, watch, moved, inWords };
})();

var kitRead$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitRead.js
// Che cosa le guide leggono da un grafico, per scrivere numeri che seguono i
// comandi: l'ultimo valore di una riga, la cima di un istogramma, la distanza
// fra due scale, quanto una retta spiega una nuvola di punti. Ogni funzione
// prende il contesto del passo, c = { data, params, F, lang }, e guarda solo
// i dati del grafico com'e' disegnato adesso.

const finite = (v) => typeof v === 'number' && Number.isFinite(v);

// ---- le righe

/** The values of the line i. */
const valuesOf = (c, i) => c.data.series[i].values;
/** The last number of a list that may have gaps. */
const last = (list) => list.reduce((found, v) => (finite(v) ? v : found), null);
/** The value of the line i where the axis is worth x. */
const valueAt = (c, i, x) => valuesOf(c, i)[c.data.x.indexOf(x)];
/** The place on the axis where x is, or the nearest one. */
const placeAt = (c, x) => c.data.x.reduce((best, v, i) => (Math.abs(v - x) < Math.abs(c.data.x[best] - x) ? i : best), 0);
/** The first place from which a condition on the value of the line i holds, or -1. */
const firstWhere = (c, i, holds) => valuesOf(c, i).findIndex((v) => finite(v) && holds(v));
/** The first place from which on a condition on the value of the line i always holds, or -1. */
function alwaysFrom(c, i, holds) {
  const values = valuesOf(c, i);
  let from = values.length;
  while (from > 0 && finite(values[from - 1]) && holds(values[from - 1])) from--;
  return from < values.length ? from : -1;
}
/** How many times a path passes from one side to the other of a height. */
const crossings = (list, y) => list.reduce((n, v, i) => n + (i > 0 && (v > y) !== (list[i - 1] > y) ? 1 : 0), 0);

// ---- gli istogrammi

/** The middle of a bar. */
const middleOf = (bar) => (bar.from + bar.to) / 2;
/** The highest bar of a histogram. */
const highest = (c) => c.data.bars.reduce((a, b) => (b.value > a.value ? b : a));
/** The mean of what the bars of a histogram hold. */
const meanOf = (c) => {
  const total = c.data.bars.reduce((s, b) => s + b.count, 0);
  return total ? c.data.bars.reduce((s, b) => s + b.count * middleOf(b), 0) / total : 0;
};
/** Between which values lies the given share of what a histogram holds, with as much left out on one side as on the other: [from, to], at the edges of its bars. */
function middleShare(c, share = 0.95) {
  const { bars } = c.data;
  const out = (bars.reduce((s, b) => s + b.count, 0) * (1 - share)) / 2;
  const edge = (list) => {
    let seen = 0;
    return list.find((b) => (seen += b.count) > out) || list[list.length - 1];
  };
  return [edge(bars).from, edge([...bars].reverse()).to];
}
/** The height at x of a curve given by its points [x, y]. */
function heightAt(points, x) {
  const k = points.findIndex((p) => p[0] >= x);
  if (k <= 0) return points[k < 0 ? points.length - 1 : 0][1];
  const [[x0, y0], [x1, y1]] = [points[k - 1], points[k]];
  return x1 > x0 ? y0 + ((x - x0) / (x1 - x0)) * (y1 - y0) : y1;
}

// ---- i percorsi di un'animazione (shared/pathsAnimation.js)

/** The piece of the axes where the paths are after k steps, for a step that comes closer: their mean, with some room above and below. Up close the band and the bars at the side have a shape. */
function aroundPaths(c, k) {
  const { mean, sd } = c.data.theory(Math.max(2, Math.round(k)));
  return { x: null, y: [mean - 3.2 * sd, mean + 3.2 * sd] };
}

// ---- i piani

const LAYERS = ['points', 'curves', 'lines', 'segments', 'polygons', 'arrows', 'markers', 'cells'];
/** The first layer of a plane with the name `part`; `kind` says of which sort. */
const layerOf = (c, part, kind = null) => {
  for (const name of kind ? [kind] : LAYERS) {
    const found = (c.data[name] || []).find((layer) => layer.part === part);
    if (found) return found;
  }
  return null;
};
/** The height at x of a line or of a curve of a plane. */
const followed = (layer) => (layer.points ? (x) => heightAt(layer.points, x) : (x) => layer.a + layer.b * x);

// ---- le nuvole di punti: un punto puo' valerne tanti uguali (weights)

const weightOf = (cloud, i) => (cloud.weights ? cloud.weights[i] : 1);
/** How many arrivals, people or connections a cloud of points stands for. */
const sizeOf = (cloud) => (cloud.weights ? Array.from(cloud.weights).reduce((s, w) => s + w, 0) : cloud.xs.length);
/** A sum over a cloud, every point counted as many times as it stands for. */
const total = (cloud, value) => Array.from(cloud.xs).reduce((s, x, i) => s + weightOf(cloud, i) * value(x, cloud.ys[i]), 0);
/** The centre of a cloud: the mean of each of the two measures. */
const centreOf = (cloud) => ({ x: total(cloud, (x) => x) / sizeOf(cloud), y: total(cloud, (x, y) => y) / sizeOf(cloud) });
/** How much the two measures of a cloud go together along a line: r, from -1 to 1; NaN when one of them never changes. */
function linkOf(cloud) {
  const { x: mx, y: my } = centreOf(cloud);
  const [xx, yy, xy] = [(x) => (x - mx) ** 2, (x, y) => (y - my) ** 2, (x, y) => (x - mx) * (y - my)].map((value) => total(cloud, value));
  return xx > 0 && yy > 0 ? Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy))) : NaN;
}
/** How much of the differences between the heights of a cloud a line or a curve accounts for: 0 nothing, 1 everything. */
function explainedBy(cloud, layer) {
  const at = followed(layer);
  const { y: mean } = centreOf(cloud);
  const all = total(cloud, (x, y) => (y - mean) ** 2);
  return all > 0 ? Math.max(0, 1 - total(cloud, (x, y) => (y - at(x)) ** 2) / all) : 0;
}
/** The size of a typical height of a cloud, above or below zero. */
const typicalHeight = (cloud) => Math.sqrt(total(cloud, (x, y) => y * y) / sizeOf(cloud));
/** The place in the cloud of the point for which value(x, y, weight) is largest. */
const topOf = (cloud, value) => Array.from(cloud.xs, (x, i) => value(x, cloud.ys[i], weightOf(cloud, i))).reduce((best, v, i, list) => (v > list[best] ? i : best), 0);
/** Where the point i of a cloud is. */
const pointOf = (cloud, i) => ({ x: cloud.xs[i], y: cloud.ys[i] });
/** The same cloud without the point i. */
function without(cloud, i) {
  const others = (list) => list && Array.from(list).filter((v, k) => k !== i);
  return { xs: others(cloud.xs), ys: others(cloud.ys), weights: others(cloud.weights) };
}
/** The point of a cloud that lies furthest to the right and is still inside the chart. */
const lastInside = (c, part = 'points') => {
  const cloud = layerOf(c, part, 'points');
  let best = null;
  for (let i = 0; i < cloud.xs.length; i++) {
    const [x, y] = [cloud.xs[i], cloud.ys[i]];
    if (x <= c.data.x1 && y <= c.data.y1 && (!best || x > best.x)) best = { x, y };
  }
  return best;
};

return { valuesOf, last, valueAt, placeAt, firstWhere, alwaysFrom, crossings, middleOf, highest, meanOf, middleShare, heightAt, aroundPaths, layerOf, followed, sizeOf, centreOf, linkOf, explainedBy, typicalHeight, topOf, pointOf, without, lastInside };
})();

var kitRecipes$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitRecipes.js
// Le guide dei grafici che tornano in un homework dopo l'altro. Come si legge
// un grafico di quella specie si spiega sempre con le stesse parole; chi
// scrive la guida ci mette la domanda, che cosa sono i dati e la risposta. Una
// ricetta restituisce una guida come quelle scritte a mano (kitSteps.js).
const { lastInside, layerOf, pointOf, sizeOf, topOf, typicalHeight } = kitRead$;
const { find, guide, light, look, so } = kitSteps$;

const on = (v, c) => (typeof v === 'function' ? v(c) : v);
/** Some sentences one after the other, in both languages; one that is null is left out. */
const join = (...texts) => (c) => [0, 1].map((i) => texts.map((t) => on(t, c)).filter(Boolean).map((t) => t[i]).join(' '));

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

/** The bars of a histogram. */
const TALLER = ['Più è alta, più sono.', 'The taller, the more there are.'];
const HIGHEST_BAR = ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'];
/** A logarithmic scale from the bottom up. */
const POWERS = ['Ogni riga della griglia vale 10 volte quella sotto.', 'Every line of the grid is worth 10 times the one below.'];
/** The same, when a line may be worth more than 10 times the one below: it looks at the grid of the chart. */
const gridOf = (c) => {
  const [low, next] = c.data.yTicks;
  const times = c.F.int(next / low);
  return [`Ogni riga della griglia vale ${times} volte quella sotto.`, `Every line of the grid is worth ${times} times the one below.`];
};
/** A time axis. */
const THE_TIME = ['il tempo che passa', 'time goes by'];

/** How often chance alone gives at least as much, from a p-value. */
const byChance = (p, F) => [`Il caso, da solo, fa almeno così tanto ${F.often(p)}.`, `Chance alone does at least this much ${F.often(p)}.`];

// ---------------------------------------------------------------------------
// La funzione di distribuzione empirica contro quella di una legge
// ---------------------------------------------------------------------------

/** The largest gap between the staircase and the curve of an empirical distribution function, from the segment drawn there: its place, how large it is and over how many values. */
function largestGap(c) {
  const [x, y, , other] = layerOf(c, 'ks', 'segments').list;
  return { x, y, D: Math.abs(y - other), n: sizeOf(layerOf(c, 'ecdf', 'points')) };
}

/**
 * The staircase of the data against the curve of a law, and the place where
 * they are furthest apart. `what`: the values that are lined up; `x`: the
 * axis; `law`: what the curve is; `test(gap)`: its p-value, when the law is
 * known in advance; `answer(c, gap)`: the answer.
 */
const staircase = ({ ask, what, x, law = ['La linea liscia è quella che la formula prevede, senza guardare i dati.', 'The smooth line is what the formula predicts, without looking at the data.'], test = null, steps = [], answer }) =>
  guide(
    ask,
    look(join(what, ['Andando verso destra, la scala sale di un gradino a ogni dato che incontra: parte da zero, e alla fine li ha contati tutti.', 'Going right, the staircase goes up a step at each one: at the start it has counted none, at the end all of them.']), { x, y: ['quanti ne ha già contati', 'how many it has counted'] }),
    light('cdf', law),
    find((c) => largestGap(c), {
      quiet: true,
      text: ['Dove sono più lontane le due linee? C\'è un pallino: passateci sopra, o toccatelo.', 'Where are the two lines furthest apart? A dot marks it: move over it, or tap it.'],
      after: (c) => {
        const g = largestGap(c);
        const most = [`Al massimo differiscono di ${c.F.hundred(g.D)} su 100.`, `At most they differ by ${c.F.hundred(g.D)} out of 100.`];
        return test ? join(most, byChance(test(g, c), c.F))(c) : most;
      },
    }),
    ...steps,
    so((c) => answer(c, largestGap(c))),
  );

// ---------------------------------------------------------------------------
// Il grafico dei quantili
// ---------------------------------------------------------------------------

/**
 * Each value against what a law expects of it. `what`: what a point is;
 * `last(c, { x, y })`: the words for the last point on the right, expected x
 * and measured y; `answer`.
 */
const quantiles = ({ ask, what, x = ['quanto doveva essere', 'what it should be'], y = ['quanto è stato', 'what it was'], last, answer }) =>
  guide(
    ask,
    look(join(what, ['A destra quanto doveva essere secondo la formula, in alto quanto è stato davvero.', 'To the right, what it should be according to the formula; upwards, what it really was.']), { x, y }),
    light('diagonal', ['Sulla linea tratteggiata le due cose sono uguali. Sopra, il valore vero è più grande del previsto; sotto, più piccolo.', 'On the dashed line the two are equal. Above it the true value is larger than expected; below it, smaller.']),
    find((c) => lastInside(c), {
      part: 'points',
      quiet: true,
      text: ['Trovate l\'ultimo punto a destra: passateci sopra, o toccatelo.', 'Find the last point on the right: move over it, or tap it.'],
      after: (c) => last(c, lastInside(c)),
    }),
    so(answer),
  );

// ---------------------------------------------------------------------------
// Le nuvole di punti, con le rette e le curve che ci passano in mezzo
// ---------------------------------------------------------------------------

/** What a point of a cloud is. */
const PAIRS = ['Ogni punto è una coppia di misure: una in orizzontale, l\'altra in verticale.', 'Each point is a pair of measures: one across, the other upwards.'];
/** The same, when equal points are drawn once. */
const pairs = (c) => (layerOf(c, 'points', 'points').weights ? join(PAIRS, ['I punti più grandi ne contano tanti uguali.', 'The larger points stand for many equal ones.'])(c) : PAIRS);
/** The axes of a cloud whose measures have names of their own on the chart. */
const TWO_MEASURES = { x: ['la prima misura', 'the first measure'], y: ['la seconda', 'the second'] };

/**
 * The two ways to guess one measure from the other, as two lines or two
 * curves of one cloud ('yx' and 'xy'). `what`: what they are, a line or a
 * curve; `steps`: more steps before the answer.
 */
const bothWays = ({ ask, what, steps = [], answer }) =>
  guide(
    ask,
    look(pairs, TWO_MEASURES),
    light('yx', [`Questa ${what[0]} è fatta per indovinare l'altezza sapendo dove si è in orizzontale: rende piccoli gli errori in verticale.`, `This ${what[1]} is made to guess the height from the place across: it keeps the vertical errors small.`]),
    light('xy', ['Questa fa il contrario: conosce l\'altezza e indovina il posto in orizzontale. Rende piccoli gli errori di lato.', 'This one does the opposite: it knows the height and guesses the place across. It keeps the sideways errors small.']),
    ...steps,
    so(answer),
  );

/** What is left after a prediction, point by point, around zero; `steps`: what to look at in it. */
const leftOver = ({ ask, steps }) =>
  guide(
    ask,
    look(['Ogni punto dice di quanto la previsione ha sbagliato. Sopra lo zero il valore vero era più alto, sotto più basso.', 'Each point says by how much the prediction was off. Above zero the true value was higher, below it lower.'], { x: TWO_MEASURES.x, y: ['di quanto si è sbagliato', 'how far off it was'] }),
    ...steps,
    so(['Se il modello è buono resta una nuvola senza forma. Se si vede ancora un disegno, una curva o un ventaglio, il modello non ha capito qualcosa.', 'If the model is good, a shapeless cloud is left. If a pattern still shows, a curve or a fan, the model has missed something.']),
  );

/** The point of a cloud of errors that is furthest from zero, to find, and how it compares with a typical one. */
const worstError = (part = 'points') => {
  const cloud = (c) => layerOf(c, part, 'points');
  const worst = (c) => pointOf(cloud(c), topOf(cloud(c), (x, y) => Math.abs(y)));
  return find(worst, {
    part,
    quiet: true,
    text: ['Trovate l\'errore più grande, il punto più lontano dallo zero: passateci sopra, o toccatelo.', 'Find the largest error, the point furthest from zero: move over it, or tap it.'],
    after: (c) => [`Qui si sbaglia di ${c.F.sig(Math.abs(worst(c).y), 3)}, ${c.F.fold(Math.abs(worst(c).y) / typicalHeight(cloud(c)))} volte il solito.`, `Here it is off by ${c.F.sig(Math.abs(worst(c).y), 3)}, ${c.F.fold(Math.abs(worst(c).y) / typicalHeight(cloud(c)))} times as much as usual.`],
  });
};

return { join, TALLER, HIGHEST_BAR, POWERS, gridOf, THE_TIME, byChance, largestGap, staircase, quantiles, PAIRS, pairs, TWO_MEASURES, bothWays, leftOver, worstError };
})();

var kitControls$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitControls.js
// I comandi della pagina come li vede la guida di un grafico (kitGuide.js): un
// passo dice "aumentate n", e la guida deve trovare quel cursore, leggerne il
// valore e saperlo muovere. I comandi sono di due specie, e da fuori si usano
// allo stesso modo:
//   quelli di una sezione con un modello (kitSpec.js): il loro riquadro porta
//     con se' kitControls { list, params, onChange }
//   quelli messi uno per uno nella pagina, che portano solo il loro nome
//     (data-control): un cursore, un elenco, una casella, una fila di
//     pulsanti, un pulsante solo, un campo di testo, un campo con un numero
//     fra data-min e data-max (che nella scheda diventa un cursore)
// Il valore dei secondi si legge da loro, e si cambia come farebbe una mano:
// chi ascolta, React o il programma, non vede la differenza. Una specie nuova
// e' una voce in piu' in PLAIN, con quattro funzioni. Una guida che sta dove
// la pagina non ha comandi (le pagine di teoria) porta i suoi (ownControls).

/** The name of a control, from its id without the prefix of the homework: 'hw9-lambda' is 'lambda'. */
const controlName = (id) => (id ? id.replace(/^hw\d+a?-/, '') : null);

/** A value written in the page: a number when it is one. */
const valueOf = (text) => (text !== '' && Number.isFinite(Number(text)) ? Number(text) : text);

// writes in a field the way a hand does: whoever listens to it hears the event (React looks at the native value, too)
const put = (node, value, event) => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node), 'value').set.call(node, String(value));
  node.dispatchEvent(new Event(event, { bubbles: true }));
};
// the words of a label, without what is written in the field it may hold
const wordsIn = (label) => [...label.childNodes].filter((child) => child.value === undefined).map((child) => child.textContent).join(' ').trim();
const labelOf = (node) => (node.labels && node.labels[0] ? wordsIn(node.labels[0]) : node.getAttribute('aria-label') || '');
const buttonsOf = (node) => [...node.querySelectorAll('button[data-value]')];
const isPressed = (button) => button.getAttribute('aria-pressed') === 'true';

/**
 * The kinds of plain controls, each with:
 *   is(node)           whether a node is one of them
 *   read(node)         its value now
 *   write(node, value) the value changed as by hand
 *   spec(node)         what kitSpec would say of it: values, options, label; a `kind` here is how the card of a guide shows it, when it is not its own
 */
const PLAIN = {
  number: {
    is: (node) => node.dataset.min !== undefined,
    read: (node) => Number(node.value),
    write: (node, value) => put(node, value, 'input'),
    spec(node) {
      const [from, to] = [node.dataset.min, node.dataset.max].map(Number);
      return { kind: 'slider', values: Array.from({ length: to - from + 1 }, (_, i) => from + i), label: (v) => `${labelOf(node)}: ${v}` };
    },
  },
  text: {
    is: (node) => node.tagName === 'TEXTAREA' || node.type === 'text',
    read: (node) => node.value,
    write: (node, value) => put(node, value, 'input'),
    spec: (node) => ({ label: labelOf(node), most: node.maxLength }),
  },
  slider: {
    is: (node) => node.type === 'range',
    read: (node) => Number(node.value),
    write: (node, value) => put(node, value, 'input'),
    spec: (node) => ({ values: Array.from({ length: Number(node.max) - Number(node.min) + 1 }, (_, i) => Number(node.min) + i), label: () => labelOf(node) }),
  },
  list: {
    is: (node) => node.tagName === 'SELECT',
    read: (node) => valueOf(node.value),
    write: (node, value) => put(node, value, 'change'),
    spec: (node) => ({ options: [...node.options].map((o) => [valueOf(o.value), o.textContent]), label: labelOf(node) }),
  },
  toggle: {
    is: (node) => node.type === 'checkbox',
    read: (node) => node.checked,
    write: (node, value) => node.checked !== value && node.click(),
    spec: (node) => ({ label: labelOf(node) }),
  },
  action: {
    is: (node) => node.tagName === 'BUTTON',
    read: isPressed,
    write: (node) => node.click(),
    spec: (node) => ({ label: node.textContent, run: (params) => params }),
  },
  choice: {
    is: (node) => buttonsOf(node).length > 0,
    read: (node) => buttonsOf(node).filter(isPressed).map((b) => valueOf(b.dataset.value))[0],
    write: (node, value) => buttonsOf(node).filter((b) => valueOf(b.dataset.value) === value).forEach((b) => b.click()),
    spec: (node) => ({ options: buttonsOf(node).map((b) => [valueOf(b.dataset.value), b.textContent]), label: node.getAttribute('aria-label') }),
  },
};
const kindOf = (node) => Object.keys(PLAIN).find((kind) => PLAIN[kind].is(node));

// the nearest of some nodes before the chart, or else the first
const nearest = (nodes, host) => {
  const before = nodes.filter((node) => node.compareDocumentPosition(host) & Node.DOCUMENT_POSITION_FOLLOWING);
  return before[before.length - 1] || nodes[0] || null;
};
const has = (box, key) => box.kitControls.list.some((control) => control.key === key);
const boxes = (key) => [...document.querySelectorAll('.kit-controls')].filter((box) => box.kitControls && (!key || has(box, key)));
const plain = (key = null) => [...document.querySelectorAll(key ? `[data-control="${key}"]` : '[data-control]')];

/**
 * The control `key` of the page, the nearest before the node `host`: { spec
 * (as in kitSpec.js), read() -> params, change(params) }, or null. It is
 * looked up at every use, because the page may have made it anew.
 */
function controlNear(host, key) {
  const node = nearest([...boxes(key), ...plain(key)], host);
  if (!node) return null;
  if (node.kitControls) return { spec: node.kitControls.list.find((control) => control.key === key), read: () => node.kitControls.params, change: (next) => node.kitControls.onChange(next) };
  const kind = kindOf(node);
  return kind ? { spec: { kind, key, ...PLAIN[kind].spec(node) }, read: () => ({ [key]: PLAIN[kind].read(node) }), change: (next) => PLAIN[kind].write(node, next[key]) } : null;
}

/** The values of the controls around `host`, by name: the plain ones, and those of the nearest section with a model (the one that has `key`, if given). */
function paramsNear(host, key = null) {
  const params = {};
  for (const node of plain()) {
    const kind = kindOf(node);
    if (kind) params[node.dataset.control] = PLAIN[kind].read(node);
  }
  const box = nearest(boxes(key), host) || nearest(boxes(), host);
  return box ? { ...params, ...box.kitControls.params } : params;
}

/**
 * The controls of a guide that brings its own, because the page has none
 * where it stands (a page of theory): the parameters are those of `model`
 * (kitSpec.createModel), the controls those that list() gives in the
 * language of the page. The same { params(key), control(key) } that a guide
 * finds around a chart, so that its steps do not see the difference.
 */
function ownControls(model, list) {
  return {
    params: () => ({ ...model.get().params }),
    control(key) {
      const spec = list().find((control) => control.key === key);
      return spec ? { spec, read: () => model.get().params, change: (next) => model.setParams(next) } : null;
    },
  };
}

return { controlName, controlNear, paramsNear, ownControls };
})();

var kitCard$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitCard.js
// La scheda di una guida: sotto il grafico il pulsante con la domanda, e
// sotto il pulsante, solo quando lo si preme, le parole del passo, i suoi
// comandi e le frecce. Una guida delle pagine di teoria puo' avere un
// piccolo grafico, che sta nella scheda sopra le parole e se ne va con lei.
// E' DOM puro, la stessa nella pagina React e nel programma scaricabile, e
// non decide niente: mostra quello che kitGuide.js le dice (update) e
// riferisce che cosa si e' premuto (act).
const { el } = kitEl$;
const { applyControl, sliderIndex } = kitSpec$;

let uid = 0;

const say = (node, text) => {
  const next = text || '';
  if (node.textContent !== next) node.textContent = next;
  node.hidden = !next;
};

// a row of buttons, the pressed one being the value now
const row = (label, buttons) => el('div', { class: 'kit-answers', role: label ? 'group' : null, 'aria-label': label || null }, buttons);
const press = (text, onclick) => el('button', { type: 'button', class: 'kit-answer', text, onclick });

// what one writes stays in the browser: no completions, no outside correctors
const PRIVATE = { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', 'data-gramm': 'false', 'data-lpignore': 'true' };

/**
 * A control of the page inside the card, by kind (kitSpec.js, and the plain
 * ones of kitControls.js): it makes its node and gives, as node.update(now),
 * what keeps it up to date. turn(value) changes the parameter.
 */
const CONTROLS = {
  slider({ spec }, turn) {
    const id = `kit-c${(uid += 1)}`;
    const label = el('label', { for: id });
    const input = el('input', { id, type: 'range', min: 0, max: spec.values.length - 1, step: 1, oninput: (e) => turn(Number(e.target.value)) });
    const node = el('div', { class: 'kit-move' }, label, input);
    node.update = (now) => {
      const index = sliderIndex(now.spec, now.read());
      const text = now.spec.label(now.spec.values[index]);
      say(label, text);
      if (Number(input.value) !== index) input.value = String(index);
      input.setAttribute('aria-valuetext', text);
    };
    return node;
  },
  list({ spec }, turn) {
    const id = `kit-c${(uid += 1)}`;
    const select = el('select', { id, onchange: (e) => turn(spec.options[e.target.selectedIndex][0]) }, spec.options.map(([, name]) => el('option', { text: name })));
    const node = el('div', { class: 'kit-move' }, el('label', { for: id, text: spec.label }), select);
    node.update = (now) => {
      select.selectedIndex = now.spec.options.findIndex(([value]) => value === now.read()[now.spec.key]);
    };
    return node;
  },
  choice({ spec }, turn) {
    const buttons = spec.options.map(([value, name]) => press(name, () => turn(value)));
    const node = row(spec.label, buttons);
    node.update = (now) => buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(now.read()[now.spec.key] === now.spec.options[i][0]));
      say(b, now.spec.options[i][1]);
    });
    return node;
  },
  toggle({ spec }, turn) {
    let on = false;
    const button = press(spec.label, () => turn(!on));
    const node = row(null, button);
    node.update = (now) => {
      on = !!now.read()[now.spec.key];
      button.setAttribute('aria-pressed', String(on));
    };
    return node;
  },
  text({ spec }, turn) {
    const id = `kit-c${(uid += 1)}`;
    const label = el('label', { for: id });
    const field = el('textarea', { ...PRIVATE, id, rows: 2, maxlength: spec.most > 0 ? spec.most : null, oninput: (e) => turn(e.target.value) });
    const node = el('div', { class: 'kit-move' }, label, field);
    node.update = (now) => {
      const text = now.read()[now.spec.key];
      say(label, now.spec.label);
      if (field.value !== text) field.value = text;
    };
    return node;
  },
  action({ spec }, turn) {
    const button = press(spec.label, () => turn());
    const node = row(null, button);
    node.update = (now) => say(button, now.spec.label);
    return node;
  },
};
function controlNode(control) {
  const node = CONTROLS[control.spec.kind](control, (value) => control.change(applyControl(control.spec, control.read(), value)));
  node.dataset.kind = control.spec.kind;
  return node;
}

/**
 * The card inside `host`, with `figure` (a node, or null) at its top while it
 * is open. act(action, value) receives what the reader does:
 * 'toggle', 'close', 'back', 'next', 'answer' (its place), or the id of one
 * of the actions of the step. update(view) shows a view:
 *   question, finished, open, labels (kitLabels(lang).guide)
 *   index, count, last       where the guide is
 *   kind                     what the step asks for (the KINDS of kitGuide.js, or 'page' for something to do on the page): the tests read it
 *   text, so, note, after    the words: the step, whether it is the answer to the question, how to do it, what came of it
 *   answers [{ label, state: 'right', 'wrong' or null }], locked
 *   control { spec, read, change }, actions [{ id, label, main, off }]
 *   waiting                  the step asks for something that has not been done yet
 */
function createCard(host, act, { figure = null } = {}) {
  const id = `kit-guide-${(uid += 1)}`;
  const closing = (e) => e.key === 'Escape' && act('close');
  const question = el('span', { class: 'kit-ask-text' });
  const ask = el('button', { type: 'button', class: 'kit-ask', 'aria-expanded': 'false', onclick: () => act('toggle'), onkeydown: closing }, el('span', { class: 'kit-ask-mark', 'aria-hidden': 'true' }), question);
  host.append(ask);
  let panel = null;

  const build = () => {
    const dots = el('span', { class: 'kit-dots', 'aria-hidden': 'true' });
    const where = el('span', { class: 'kit-where' });
    const close = el('button', { type: 'button', class: 'kit-close', text: '×', onclick: () => act('close') });
    const text = el('p', { class: 'kit-words' });
    const note = el('p', { class: 'kit-note' });
    const after = el('p', { class: 'kit-after' });
    const middle = el('div', { class: 'kit-task' });
    const actions = el('div', { class: 'kit-do' });
    const back = el('button', { type: 'button', class: 'kit-step-button', onclick: () => act('back') });
    const next = el('button', { type: 'button', class: 'kit-step-button kit-next', onclick: () => act('next') });
    const node = el(
      'div',
      { id, class: 'kit-card', role: 'region', onkeydown: closing },
      el('div', { class: 'kit-card-top' }, dots, where, close),
      figure,
      el('div', { 'aria-live': 'polite' }, text),
      middle,
      note,
      actions,
      el('div', { 'aria-live': 'polite' }, after),
      el('div', { class: 'kit-steps' }, back, next),
    );
    host.append(node);
    return { node, dots, where, close, text, note, after, middle, actions, back, next, index: -1, control: null, answers: [], buttons: new Map(), width: 0, tall: 0 };
  };

  // the part of the card that belongs to one step: made when the step arrives, then kept up to date where it is
  const task = (p, view) => {
    if (p.index !== view.index) {
      p.index = view.index;
      p.control = view.control ? controlNode(view.control) : null;
      p.answers = view.answers.map((a, i) => el('button', { type: 'button', class: 'kit-answer', onclick: () => act('answer', i) }));
      p.middle.replaceChildren(...[p.control, p.answers.length ? el('div', { class: 'kit-answers' }, p.answers) : null].filter(Boolean));
      p.buttons = new Map();
      p.actions.replaceChildren();
    }
    if (p.control && view.control) p.control.update(view.control);
    p.answers.forEach((b, i) => {
      const a = view.answers[i];
      say(b, a.label);
      b.disabled = view.locked;
      b.classList.toggle('is-right', a.state === 'right');
      b.classList.toggle('is-wrong', a.state === 'wrong');
    });
    const wanted = new Set(view.actions.map((a) => a.id));
    for (const [key, b] of [...p.buttons]) {
      if (wanted.has(key)) continue;
      b.remove();
      p.buttons.delete(key);
    }
    for (const a of view.actions) {
      let b = p.buttons.get(a.id);
      if (!b) {
        b = el('button', { type: 'button', class: a.main ? 'kit-step-button kit-main' : 'kit-step-button', onclick: () => act(a.id) });
        p.buttons.set(a.id, b);
        p.actions.append(b);
      }
      say(b, a.label);
      b.disabled = !!a.off;
    }
    p.middle.hidden = !p.middle.childNodes.length;
    p.actions.hidden = !view.actions.length;
  };

  // an open card never gets shorter: the arrows stay where the reader pressed them, and what lies under the
  // card does not slide under the pointer. Another width, another height
  const keepTall = (p) => {
    if (p.node.offsetWidth !== p.width) {
      p.width = p.node.offsetWidth;
      p.tall = 0;
      p.node.style.minHeight = '';
    }
    p.tall = Math.max(p.tall, p.node.offsetHeight);
    p.node.style.minHeight = `${p.tall}px`;
  };

  return {
    update(view) {
      say(question, view.question);
      ask.classList.toggle('is-read', !!view.finished);
      ask.setAttribute('aria-expanded', String(view.open));
      if (!view.open) {
        ask.removeAttribute('aria-controls');
        if (panel) panel.node.remove();
        panel = null;
        return;
      }
      if (!panel) panel = build();
      const p = panel;
      const L = view.labels;
      ask.setAttribute('aria-controls', id);
      p.node.dataset.step = view.kind;
      p.node.setAttribute('aria-label', L.region);
      p.close.setAttribute('aria-label', L.close);
      p.close.title = L.close;
      say(p.where, L.step(view.index + 1, view.count));
      if (p.dots.childNodes.length !== view.count) p.dots.replaceChildren(...Array.from({ length: view.count }, () => el('i')));
      p.dots.childNodes.forEach((dot, i) => {
        dot.className = i <= view.index ? 'is-on' : '';
      });
      say(p.text, view.text);
      p.text.classList.toggle('is-so', !!view.so);
      say(p.after, view.after);
      say(p.note, view.note);
      task(p, view);
      say(p.back, L.back);
      p.back.disabled = view.index === 0;
      say(p.next, view.last ? L.end : L.next);
      p.next.classList.toggle('kit-main', !view.waiting);
      keepTall(p);
    },
    /** The keyboard goes back to the question. */
    focus: () => ask.focus(),
    destroy() {
      ask.remove();
      if (panel) panel.node.remove();
      panel = null;
    },
  };
}

return { createCard };
})();

var kitGuide$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitGuide.js
// La guida di un grafico, per chi non conosce la statistica: la domanda a cui
// il grafico risponde e pochi passi con parole di tutti i giorni, che
// accendono una parte alla volta e chiedono di toccare, spostare, scegliere,
// disegnare. Che cosa dicono i passi e' scritto nelle guide dell'homework
// (kitSteps.js); qui c'e' come si fa, un tipo di passo alla volta (KINDS): un
// tipo nuovo e' una voce in piu' nella tabella. Le parole vanno nella scheda
// (kitCard.js), il resto lo fa il grafico (kitChart.js) con i suoi plugin.
// Una guida delle pagine di teoria parla di un testo, e a volte di un piccolo
// grafico che compare nella sua scheda: per il motore e' lo stesso un grafico
// (kitStage.js), con i comandi che la guida porta con se'.
const { createCard } = kitCard$;
const { controlNear, paramsNear } = kitControls$;
const { kitLabels } = kitLabels$;
const { numbersIn } = kitNumbers$;
const { inWords } = kitSteps$;
const { pixelAt } = kitView$;

const listOf = (v) => (v === null || v === undefined ? [] : Array.isArray(v) ? v : [v]);
const given = (v, c) => (typeof v === 'function' ? v(c) : v);

/** How often a step that waits for something looks whether it has happened. */
const LOOK_MS = 150;

/** How close, in pixels, the pointer must come to the place to find. */
const NEAR = 10;

// the places that a `find` step accepts, from its function or from the family of the chart: any of them will do, and the first is the one to show
const placesOf = (step, stage) => listOf(typeof step.goal === 'function' ? step.goal(stage.context()) : stage.chart.family.place(stage.chart.getData(), step.goal, step.part || undefined));

const centre = ({ x, y, width, height }) => [x + width / 2, y + height / 2];

// whether a control has moved between two readings of the parameters
const differ = (a, b) => Object.keys({ ...a, ...b }).some((key) => a[key] !== b[key]);

// the place that the reader has found; the first one if the chart has other data since then
const placeFound = (step, m, stage) => {
  const places = placesOf(step, stage);
  return (m.done && (places[m.at] || places[0])) || null;
};

// whether the thing under the pointer is the one to find, or so close to it that a hand cannot tell them apart
function reached(hit, place, chart) {
  if (place.index !== undefined) {
    // many bars in one column of pixels: the pointer is on all of them
    if (hit.index === undefined ? place.index >= hit.from && place.index < hit.to : hit.index === place.index) return true;
    // bars thinner than a fingertip: one right next to it will do
    const there = chart.read(place);
    if (!there || !hit.rect) return false;
    const [a, b] = [centre(hit.rect), centre(there.hit.rect)];
    return Math.abs(a[0] - b[0]) < NEAR && Math.abs(a[1] - b[1]) < NEAR;
  }
  const f = chart.getFrame();
  if (!f || !hit.rect) return false;
  const at = pixelAt(f, place.x, place.y);
  const { x, y, width, height } = hit.rect;
  return at.x >= x - NEAR && at.x <= x + width + NEAR && at.y >= y - NEAR && at.y <= y + height + NEAR;
}

// whether the chart has an animation now: it may come later, with the first results
const canPlay = (player) => !!player && player.state().frames > 1;

/**
 * The kinds of steps. A kind has only the methods it needs; `m` is what the
 * step remembers while the guide is open (m.done: the reader did it), `stage`
 * the chart and its tools:
 *   task                     the step asks for something
 *   enter(step, m, stage)    prepares the chart; may return the function that puts it back
 *   check(step, m, stage)    whether the thing asked for has happened, looked at every now and then
 *   view(step, m, stage)     what the card shows besides the words: { text, note, after, answers, control, actions, kind }
 *   found(step, m, stage)    the place the reader has found: the words of the step that come after may speak of it (c.found)
 *   act(id, value, step, m, stage)   the reader pressed something
 */
const KINDS = {
  say: {},

  find: {
    task: true,
    enter(step, m, stage) {
      // what is to be found may lie outside a view that the reader enlarged: the chart comes back whole
      if (!m.done && !step.closer && stage.chart.isZoomed()) stage.chart.resetView();
      return stage.chart.on('hit', (said) => {
        if (m.done || !said) return;
        const places = placesOf(step, stage);
        const at = places.findIndex((place) => reached(said.hit, place, stage.chart));
        if (at < 0) return;
        m.at = at;
        // the words of the place itself: the pointer may be on the point next to it
        m.said = (stage.chart.read(places[at]) || said).text;
        stage.done();
      });
    },
    view: (step, m, { labels }) => ({
      text: labels.find[typeof step.goal === 'string' ? step.goal : 'place'],
      after: m.said && !step.quiet ? labels.read(m.said) : null,
      actions: m.done ? [] : [{ id: 'show', label: labels.show }],
    }),
    act(id, value, step, m, stage) {
      const place = placesOf(step, stage)[0];
      const said = place && stage.chart.read(place);
      m.at = 0;
      m.said = said && said.text;
      stage.done();
    },
    found: placeFound,
    marks(step, m, stage) {
      const place = placeFound(step, m, stage);
      if (!place) return [];
      if (place.index === undefined) return [{ type: 'point', x: place.x, y: place.y }];
      const said = stage.chart.read(place);
      return said ? [{ type: 'rect', rect: said.hit.rect }] : [];
    },
  },

  spot: {
    task: true,
    enter(step, m, stage) {
      if (m.done) {
        stage.chart.setLight([m.found], 'guide');
        return null;
      }
      if (!stage.chart.spot) return null;
      m.end = stage.chart.spot(listOf(given(step.goal, stage.context())), (name) => {
        m.end = null;
        m.found = name;
        stage.chart.setLight([name], 'guide');
        stage.done();
      });
      return () => {
        if (m.end) m.end();
        m.end = null;
      };
    },
    view: (step, m, { labels, region }) => ({
      note: m.done ? null : labels.spot[region] || labels.spot.formula,
      actions: m.done ? [] : [{ id: 'show', label: labels.show }],
    }),
    act(id, value, step, m, stage) {
      if (id !== 'show' || m.done) return;
      if (m.end) m.end();
      m.end = null;
      m.found = listOf(given(step.goal, stage.context()))[0];
      stage.chart.setLight([m.found], 'guide');
      stage.done();
    },
    found: (step, m) => (m.done ? m.found : null),
  },

  pick: {
    task: true,
    enter(step, m, { chart }) {
      const hide = listOf(step.hide);
      if (!hide.length || m.done) return null;
      chart.setVeil(hide);
      return () => chart.setVeil([]);
    },
    view(step, m, { labels, say, context }) {
      const right = (answer) => !!given(answer[1], context());
      const chosen = m.done ? step.answers[m.answer] : null;
      return {
        locked: !!m.done,
        answers: step.answers.map((answer, i) => ({ label: say(answer[0]), state: m.done && right(answer) ? 'right' : m.done && m.answer === i ? 'wrong' : null })),
        after: chosen && [right(chosen) ? labels.right : labels.wrong, say(chosen[2])].filter(Boolean).join(' '),
      };
    },
    act(id, value, step, m, stage) {
      if (m.done || id !== 'answer') return;
      m.answer = value;
      stage.chart.unveil();
      stage.done();
    },
  },

  sketch: {
    task: true,
    enter(step, m, stage) {
      if (m.done) return null;
      const { chart, pencil, labels } = stage;
      const own = listOf(step.part);
      const hide = [...new Set([...own, ...listOf(step.hide)])];
      chart.resetView();
      chart.setVeil(hide, step.given, own);
      // the pencil needs to know where the axes are, so it starts with the first drawing of the chart as it is now
      const start = () => pencil.start({ points: chart.family.trace(chart.getData(), own[0]), given: step.given, hint: labels.here, onChange: stage.refresh });
      let off = chart.on('render', () => {
        if (chart.isMoving() || !start()) return;
        off();
        off = null;
      });
      chart.redraw();
      // other data, another curve to guess
      const again = chart.on('data', () => {
        if (!m.done) start();
        stage.refresh();
      });
      return () => {
        if (off) off();
        again();
        pencil.stop();
        chart.setVeil([]);
      };
    },
    view: (step, m, { pencil, labels }) => ({
      note: m.done ? null : labels.pencil,
      after: m.done && m.gap !== null ? labels.gap(m.gap) : null,
      actions: m.done ? [{ id: 'again', label: labels.again }] : [{ id: 'reveal', label: labels.reveal, main: true, off: !pencil.ready() }, { id: 'give', label: labels.give }],
    }),
    act(id, value, step, m, stage) {
      const { chart, pencil } = stage;
      if (id === 'again') {
        m.done = false;
        stage.restart();
        return;
      }
      m.gap = id === 'reveal' ? pencil.reveal() : null;
      if (id === 'give') pencil.stop();
      chart.unveil();
      stage.done();
    },
  },

  move: {
    task: true,
    enter(step, m, { handles, context, params }) {
      if (!m.start) m.start = params(given(step.key, context()));
      const handle = given(step.handle, context());
      if (!handles || !handle) return null;
      handles.call(handle);
      return () => handles.call(null);
    },
    check: (step, m, { params, context }) => !!step.until(params(given(step.key, context())), context(), m.start),
    view(step, m, { control, context }) {
      const key = given(step.key, context());
      // without a key the thing to move is on the page, not in the card
      return key ? { control: control(key) } : { kind: 'page' };
    },
  },

  watch: {
    task: true,
    check: (step, m, { player }) => !!m.started && canPlay(player) && !player.state().playing && player.state().t >= player.state().frames - 1,
    view: (step, m, { player, labels }) => ({ actions: canPlay(player) ? [{ id: 'play', label: player.state().playing ? labels.pause : m.done ? labels.replay : labels.play, main: !m.done }] : [] }),
    act(id, value, step, m, { player, refresh }) {
      m.started = true;
      player.toggle();
      refresh();
    },
  },
};

/**
 * The guide of a chart, inside `host` (an empty node under it). The tools:
 * chart (kitChart.js), marks and pencil (its plugins kitMarks.js and
 * kitSketch.js), handles (the plugin of its lines to drag) and player, when
 * the chart has them (its animation may come later, with the first results).
 * A guide that is not under a chart of a homework says also: controls, its own
 * ({ params, control }, kitControls.ownControls) when the page has none
 * around it; figure, the node of the small chart that its card shows while
 * it is open; region, what it is the guide of ('formula', 'table',
 * 'section'), for the words that say so; onStart(), what to do each time
 * the guide opens (a guide with its own controls starts again from its
 * values). set(guide, lang) gives the guide (kitSteps.js; null for none)
 * and the language of its words and numbers: called again, it changes them
 * where they are. destroy() takes everything away.
 */
function attachGuide(host, { chart, marks, pencil, handles = null, player = null, controls = null, figure = null, region = null, onStart = null }) {
  let now = null; // the guide
  let steps = []; // its steps, chosen when it opens: some are there only if the chart is in a certain way
  let lang = 'en';
  let open = false;
  let finished = false;
  let index = 0;
  let memory = [];
  let undo = null;
  let timer = 0;
  let waiting = 0; // a refresh asked for
  let card = null;
  let marked = '';
  let before = null; // the view the reader had, { view }, while a step looks at the chart from closer
  let shown = {}; // the parameters when the card was last written

  const params = (key) => (controls ? controls.params(key) : paramsNear(host, key));
  // the words of the kit for this guide: the card is the guide to a chart, or to what the guide is about
  const labelsNow = () => {
    const words = kitLabels(lang).guide;
    return region && words.regions[region] ? { ...words, region: words.regions[region] } : words;
  };
  // what the choices of the reader give, in a step that says how (own): worked out again only when a control has moved
  const ownOf = (now) => {
    const [s, m] = [steps[index], memory[index]];
    if (!s || !s.own || !m) return null;
    if (!m.from || differ(m.from, now)) {
      m.from = now;
      m.own = s.own(now);
    }
    return m.own;
  };
  const context = () => {
    const now = params();
    return { data: chart.getData(), params: now, own: ownOf(now), F: numbersIn(lang), lang };
  };
  const say = (text) => inWords(text, context());
  const step = () => steps[index];
  const kind = () => KINDS[step().kind];

  const stage = {
    chart,
    marks,
    pencil,
    handles,
    player,
    params,
    region,
    /** A control of the page: it is looked up at every use, because the page may have made it anew. */
    control: (key) => (controls ? controls.control(key) : controlNear(host, key)),
    context,
    say,
    get labels() {
      return labelsNow();
    },
    /** The reader did what the step asked. */
    done() {
      memory[index].done = true;
      show();
    },
    /** The step from its beginning. */
    restart() {
      leave();
      enter(index);
    },
    /** The card and the marks again, at the next free moment: something they show may have changed. */
    refresh() {
      if (waiting || !open) return;
      waiting = setTimeout(() => {
        waiting = 0;
        if (open) show();
      }, 60);
    },
  };

  const showMarks = () => {
    const s = step();
    const c = context();
    const own = kind().marks ? kind().marks(s, memory[index], stage) : [];
    // the edges of the plot where something is written already
    const names = chart.family.names(c.data);
    const knobs = handles ? handles.knobs() : { top: false, bottom: false };
    const busy = { x: names.x || knobs.bottom, y: names.y || knobs.top };
    const list = [...listOf(given(s.marks, c)), ...own].map((m) => ({ ...m, busy: busy[m.axis], text: inWords(m.text, c) }));
    // marks that only follow the chart stay still; new ones beat
    const key = `${index}|${list.length}`;
    marks.set(list, { still: key === marked });
    marked = key;
  };

  function show() {
    if (!now) return;
    const labels = labelsNow();
    if (!open) {
      card.update({ question: say(now.ask), finished, open: false, labels });
      return;
    }
    const s = step();
    const m = memory[index];
    shown = params();
    const more = kind().view ? kind().view(s, m, stage) : {};
    const found = kind().found ? kind().found(s, m, stage) : null;
    const after = m.done ? [more.after, inWords(s.after, { ...context(), found })].filter(Boolean).join(' ') : null;
    card.update({
      question: say(now.ask),
      finished,
      open: true,
      labels,
      kind: s.kind,
      index,
      count: steps.length,
      last: index === steps.length - 1,
      so: s.so,
      answers: [],
      actions: [],
      control: null,
      note: null,
      locked: false,
      ...more,
      text: say(s.text) || more.text,
      after,
      waiting: !!kind().task && !m.done,
    });
    showMarks();
  }

  // a step may look at one piece of the axes only: the chart glides there, and back where it was when no step needs it any more
  const comeCloser = (range) => {
    if (range) {
      if (!before) before = { view: chart.getView() };
      chart.setView(range, { glide: true });
    } else if (before) {
      chart.setView(before.view, { glide: true });
      before = null;
    }
  };

  function leave() {
    if (undo) undo();
    undo = null;
    clearInterval(timer);
    timer = 0;
  }

  function enter(i) {
    index = i;
    if (!memory[i]) memory[i] = {};
    const m = memory[i];
    chart.setLight(listOf(given(step().light, context())), 'guide');
    comeCloser(given(step().closer, context()));
    undo = (kind().enter && kind().enter(step(), m, stage)) || null;
    if (kind().check) {
      const look = () => {
        if (!m.done && kind().check(step(), m, stage)) stage.done();
        // the chart may know nothing of the control: the card and the marks follow it on their own
        else if (step().own && differ(shown, params())) show();
      };
      look();
      timer = setInterval(look, LOOK_MS);
    }
    show();
  }

  const start = () => {
    open = true;
    memory = [];
    if (onStart) onStart();
    steps = now.steps.filter((s) => !s.when || s.when(context()));
    enter(0);
  };
  const stop = () => {
    if (!open) return;
    leave();
    open = false;
    chart.setLight(null, 'guide');
    comeCloser(null);
    marks.set([]);
    marked = '';
    show();
  };

  const act = (action, value) => {
    if (action === 'toggle') {
      if (open) stop();
      else start();
    } else if (action === 'close') {
      stop();
      card.focus();
    } else if (action === 'back') {
      leave();
      enter(Math.max(0, index - 1));
    } else if (action === 'next') {
      if (index < steps.length - 1) {
        leave();
        enter(index + 1);
      } else {
        finished = true;
        stop();
        card.focus();
      }
    } else if (kind().act) kind().act(action, value, step(), memory[index], stage);
  };

  const off = chart.on('render', () => stage.refresh());

  return {
    set(next, language = lang) {
      const other = next !== now;
      lang = language;
      if (!next) {
        stop();
        if (card) card.destroy();
        card = null;
        now = null;
        return;
      }
      if (other && open) stop();
      now = next;
      if (!card) card = createCard(host, act, { figure });
      show();
    },
    isOpen: () => open,
    destroy() {
      stop();
      off();
      clearTimeout(waiting);
      if (card) card.destroy();
      card = null;
      now = null;
    },
  };
}

return { KINDS, attachGuide };
})();

var kitPoint$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitPoint.js
// Una voce della legenda sotto il mouse, o raggiunta con la tastiera, accende
// la sua parte del grafico. Le stesse quattro reazioni per la legenda della
// pagina (React) e per quella dei programmi (DOM). Conta il mouse che si
// muove, non quello fermo a cui la pagina, spostandosi, porta sotto una voce
// (il browser dice che e' entrato, ma nessuno ha indicato niente).

/** The reactions of a legend item: onPoint(parts) when the mouse moves over it or the keyboard is on it, onPoint(null) when it leaves. A finger has no "over": its tap hides and shows. */
function pointing(parts, onPoint) {
  const over = (e) => {
    if (e.pointerType !== 'touch') onPoint(parts);
  };
  const leave = () => onPoint(null);
  const focus = (e) => {
    if (e.target.matches(':focus-visible')) onPoint(parts);
  };
  return {
    react: { onPointerMove: over, onPointerLeave: leave, onFocus: focus, onBlur: leave },
    dom: { onpointermove: over, onpointerleave: leave, onfocus: focus, onblur: leave },
  };
}

return { pointing };
})();

var kitReveal$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitReveal.js
// L'animazione piu' comune dei grafici degli homework: una curva disegnata
// punto per punto, al crescere della sua x (n che cresce, i giorni, i
// tentativi). Vale per i dati dei grafici a linee di ogni libreria, { x,
// series: [{ values, band?, fixed? }] }: le serie `fixed` (riferimenti,
// bande, soglie) restano intere.

/** An animation that draws a line chart point by point, as its x grows: { frames, at(t), ms }. */
function reveal(chart, ms = 110) {
  return {
    frames: chart.x.length,
    ms,
    at: (t) => ({
      ...chart,
      series: chart.series.map((s) => (s.fixed ? s : { ...s, values: s.values.map((v, i) => (i <= t ? v : null)), band: s.band ? s.band.map((b, i) => (i <= t ? b : null)) : s.band })),
    }),
  };
}

return { reveal };
})();

var kitSource$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitSource.js
// Una tela che si disegna da sola (un'animazione, un editor da trascinare)
// come grafico del kit: lo stato e i suoi comandi restano suoi, il kit le
// da' la vista (zoom e spostamento), la tela trasparente, i gesti, i
// plugin e l'etichetta sotto il puntatore. Il controllore e' lo stesso
// degli altri grafici (kitChart.js): la tela gli passa solo le sue funzioni.

const { createChart } = kitChart$;
const { familyOfSource } = kitFamilies$;

/**
 * Makes `canvas` a chart of the kit, drawn by `source`:
 *   draw(canvas, view, width, palette, hidden, bare)   its state as it is now, in this view (null: the whole of it); for a
 *                                        source that has data(), `hidden` are the parts to leave out besides its own, and
 *                                        `bare` asks for no names of the axes, because it is drawn over them
 *   frame(view, width)                   where the plot lies and what it shows, as chartFrame of the libraries
 *   height(width)                        the height of the canvas at this width
 *   locate(x, y, view, width)            optional: what is under the pointer, { rect, text } or null
 *   kind, data()                         optional: the family of its drawing (kitFamilies.js) and the data of it as they are now,
 *                                        for a source that can draw its parts one by one: the kit can then light them
 * `options`: palette, pointerLabel (the attachPointerLabel of the library),
 * plugins (zoomPan, ...), schedule. The source asks for a new drawing with
 * chart.redraw() when its state changes. Returns the chart (kitChart.js).
 */
function createSourceChart(canvas, source, { palette, pointerLabel, plugins = [], schedule = null }) {
  const viewOf = (data) => data.view || null;
  return createChart(canvas, {
    draw: (target, data, pal) => source.draw(target, viewOf(data), data.width, pal, data.hidden || [], !!data.bare),
    data: { view: null },
    palette,
    frame: (draw, data, width) => source.frame(viewOf(data), width),
    withView: (draw, data, view) => ({ ...data, view }),
    height: (draw, data, width) => source.height(width),
    hitTest: (draw, data, width, x, y) => (source.locate ? source.locate(x, y, viewOf(data), width) : null),
    hitAt: () => null,
    pointerLabel,
    describe: source.locate ? (hit) => hit.text : null,
    plugins,
    schedule,
    family: familyOfSource(source),
    content: source.data ? () => source.data() : null,
    entrance: false,
  });
}

return { createSourceChart };
})();

var kitDom$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitDom.js
// L'adattatore del kit dei grafici interattivi per i programmi scaricabili:
// lo stesso grafico della pagina (ChartFigure.jsx), costruito con il DOM, senza
// React. Un grafico e' una <figure> con, dall'alto: il riquadro del canvas
// con i pulsanti dello zoom, la guida (kitGuide.js), il lettore
// dell'animazione, la legenda a pulsanti, la nota e la didascalia. I comandi
// di una sezione (controlsOf, modelControls) stanno sopra i suoi grafici e
// seguono il suo modello (kitSpec.createModel). Le classi sono quelle di
// style.css dei programmi.
//
// Ogni testo entra con textContent, mai come HTML.
const { createChart } = kitChart$;
const { createSourceChart } = kitSource$;
const { el } = kitEl$;
const { familyOf } = kitFamilies$;
const { attachGuide } = kitGuide$;
const { kitLabels } = kitLabels$;
const { marks: marksPlugin } = kitMarks$;
const { createPlayer } = kitPlayer$;
const { handles: handlesPlugin, zoomPan } = kitPlugins$;
const { pointing } = kitPoint$;
const { sketch: sketchPlugin } = kitSketch$;
const { applyControl, createModel: makeModel, sliderIndex } = kitSpec$;

const HINT_MS = 2200;

/** The model of a section with controls (kitSpec.createModel), for the programs. */
const createModel = makeModel;
let uid = 0;

/** The parts of the drawing covered by the hidden items of a legend. */
const partsOf = (items, hidden) => items.flatMap((item, i) => (hidden.has(i) ? item.parts || [] : []));

/** Hides the cells, columns and rows of a table that belong to hidden parts (data-part), and shows the others. */
function hideParts(table, parts) {
  if (!table) return;
  for (const node of table.querySelectorAll('[data-part]')) node.hidden = parts.includes(node.dataset.part);
}

/**
 * The buttons of the zoom and the hint about the wheel: { tools, hint }, to
 * put over the drawing, and follow(chart), which ties them to it and returns
 * the function that lets them go.
 */
function zoomTools(labels) {
  const button = (label, text, disabled = null) => el('button', { type: 'button', 'aria-label': label, title: label, text, disabled });
  const [zoomIn, zoomOut, reset] = [button(labels.zoomIn, '+'), button(labels.zoomOut, '-', true), button(labels.reset, '⤢', true)];
  const tools = el('div', { class: 'kit-tools', role: 'group', 'aria-label': labels.tools, hidden: true }, zoomIn, zoomOut, reset);
  const hint = el('p', { class: 'kit-hint', 'aria-live': 'polite', text: labels.hint, hidden: true });
  let timer = 0;
  const follow = (chart) => {
    zoomIn.addEventListener('click', () => chart.zoomBy(1.5));
    zoomOut.addEventListener('click', () => chart.zoomBy(1 / 1.5));
    reset.addEventListener('click', () => chart.resetView());
    chart.on('render', ({ frame }) => {
      tools.hidden = !frame;
      tools.classList.toggle('is-below', !!frame && frame.tools === 'below');
    });
    chart.on('view', () => {
      const zoomed = chart.isZoomed();
      tools.classList.toggle('is-zoomed', zoomed);
      zoomOut.disabled = !zoomed;
      reset.disabled = !zoomed;
    });
    chart.on('hint', () => {
      hint.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(() => {
        hint.hidden = true;
      }, HINT_MS);
    });
    return () => clearTimeout(timer);
  };
  return { tools, hint, follow };
}

/**
 * The legend of a chart: { label, color? | paletteKey?, dashed?, box?,
 * parts }. Every item is a button: pressed its parts are on screen,
 * released they are hidden; onChange(parts) receives the hidden parts.
 * `hidden`, the set of the hidden items, outlives the legend. onPoint(parts)
 * receives the parts of the item under the mouse (null: none), to light them.
 */
function legend(items, onChange, hidden, palette, onPoint = null) {
  return el(
    'ul',
    { class: 'series-legend' },
    items.map((item, i) => {
      const color = item.paletteKey ? palette[item.paletteKey] : palette.series[(item.color ?? i) % palette.series.length];
      let swatch = null;
      if (item.box) swatch = 'is-box';
      else if (item.dashed) swatch = 'is-dashed';
      const button = el(
        'button',
        {
          type: 'button',
          'aria-pressed': String(!hidden.has(i)),
          class: hidden.has(i) ? 'is-off' : null,
          onclick: () => {
            if (hidden.has(i)) hidden.delete(i);
            else hidden.add(i);
            button.setAttribute('aria-pressed', String(!hidden.has(i)));
            button.classList.toggle('is-off', hidden.has(i));
            onChange(partsOf(items, hidden));
          },
        },
        el('span', { class: swatch, 'aria-hidden': 'true', style: { borderColor: color, backgroundColor: item.box ? color : 'transparent' } }),
        item.label,
      );
      if (onPoint) {
        // an item that is hidden now has nothing to light
        const react = pointing(item.parts, (parts) => onPoint(hidden.has(i) ? null : parts)).dom;
        for (const [name, fn] of Object.entries(react)) button.addEventListener(name.slice(2), fn);
      }
      return el('li', null, button);
    }),
  );
}

/**
 * The controls of a section (kitSpec), with the classes of the programs:
 * getParams() gives the parameters, onChange(params) receives them after
 * every use. box.update() moves the controls to the current parameters
 * without rebuilding them (a slider keeps the focus while it moves).
 */
function controlsOf(controls, getParams, onChange, pendingLabel = '') {
  const id = `kitc${(uid += 1)}`;
  const actions = controls.filter((c) => c.kind === 'action');
  const pending = el('p', { class: 'kit-pending note', role: 'status', text: pendingLabel, hidden: true });
  const params = getParams();
  const blocks = controls
    .map((c, i) => {
      if (c.kind === 'slider') {
        const index = sliderIndex(c, params);
        const text = c.label(c.values[index]);
        return el(
          'div',
          { class: 'slider' },
          el('label', { for: `${id}-${c.key}`, text }),
          el('input', { id: `${id}-${c.key}`, type: 'range', min: 0, max: c.values.length - 1, step: 1, value: index, 'aria-valuetext': text, oninput: (e) => onChange(applyControl(c, getParams(), Number(e.target.value))) }),
        );
      }
      if (c.kind === 'choice') {
        return el(
          'div',
          { class: 'choices', role: 'group', 'aria-label': c.label },
          el('span', { class: 'choices-label', text: c.label }),
          c.options.map(([value, name]) => el('button', { type: 'button', class: 'btn alt', 'aria-pressed': String(params[c.key] === value), text: name, onclick: () => onChange(applyControl(c, getParams(), value)) })),
        );
      }
      if (c.kind === 'toggle') {
        return el('label', { class: 'kit-toggle' }, el('input', { type: 'checkbox', checked: !!params[c.key], onchange: (e) => onChange(applyControl(c, getParams(), e.target.checked)) }), ` ${c.label}`);
      }
      if (i !== controls.indexOf(actions[0])) return null;
      return el('p', { class: 'kit-actions' }, actions.map((a) => el('button', { type: 'button', class: 'btn alt small', text: a.label, onclick: () => onChange(applyControl(a, getParams())) })));
    })
    .filter(Boolean);
  const box = el('div', { class: 'kit-controls' }, blocks, pending);
  // the guide of a chart (kitGuide.js) finds here the control it speaks of
  box.kitControls = {
    list: controls,
    get params() {
      return getParams();
    },
    onChange,
  };
  box.update = (busy = false) => {
    const now = getParams();
    let k = 0;
    for (const c of controls) {
      if (c.kind === 'action' && c !== actions[0]) continue;
      const block = blocks[k];
      k += 1;
      if (c.kind === 'slider') {
        const index = sliderIndex(c, now);
        const text = c.label(c.values[index]);
        block.querySelector('label').textContent = text;
        const input = block.querySelector('input');
        if (Number(input.value) !== index) input.value = String(index);
        input.setAttribute('aria-valuetext', text);
      } else if (c.kind === 'choice') {
        block.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(now[c.key] === c.options[j][0])));
      } else if (c.kind === 'toggle') {
        block.querySelector('input').checked = !!now[c.key];
      }
    }
    pending.hidden = !busy;
  };
  return box;
}

/** The controls bound to the model of a section (kitSpec.createModel): they follow it, and are released with their region (releaseFigures). */
function modelControls(model, controls, lang = 'en') {
  const box = controlsOf(controls, () => model.get().params, (next) => model.setParams(next), kitLabels(lang).pending);
  box.kitRelease = model.subscribe(() => box.update(model.get().pending));
  box.update(model.get().pending);
  return box;
}

/** The player of an animation: back, play or pause, forward, the position and the speed. */
function playerBar(id, player, labels) {
  const back = el('button', { type: 'button', class: 'btn alt small', 'aria-label': labels.back, title: labels.back, text: '‹', onclick: () => player.step(-1) });
  const play = el('button', { type: 'button', class: 'btn small kit-play', onclick: () => player.toggle() });
  const forward = el('button', { type: 'button', class: 'btn alt small', 'aria-label': labels.forward, title: labels.forward, text: '›', onclick: () => player.step(1) });
  const position = el('input', { id: `${id}-t`, class: 'kit-position', type: 'range', min: 0, step: 1, oninput: (e) => player.seek(Number(e.target.value)) });
  const where = el('span', { class: 'kit-step', 'aria-hidden': 'true' });
  const speeds = [1, 2, 4].map((s) => el('button', { type: 'button', class: 'btn alt small', text: `×${s}`, onclick: () => player.setSpeed(s) }));
  const bar = el('div', { class: 'kit-player', role: 'group', 'aria-label': labels.player }, back, play, forward, position, where, el('span', { class: 'kit-speed', role: 'group', 'aria-label': labels.speed }, speeds));
  bar.update = (state) => {
    play.textContent = state.playing ? labels.pause : labels.play;
    play.setAttribute('aria-pressed', String(state.playing));
    back.disabled = state.t <= 0;
    forward.disabled = state.t >= state.frames - 1;
    position.max = String(state.frames - 1);
    position.value = String(state.t);
    const text = labels.position(state.t + 1, state.frames);
    position.setAttribute('aria-label', text);
    position.setAttribute('aria-valuetext', text);
    where.textContent = text;
    speeds.forEach((b, i) => b.setAttribute('aria-pressed', String(state.speed === [1, 2, 4][i])));
  };
  return bar;
}

// one observer for every chart of the page: the width of each canvas, measured after layout
const sizes = typeof ResizeObserver === 'function'
  ? new ResizeObserver((entries) => {
    for (const entry of entries) {
      const width = Math.round(entry.contentRect.width);
      const figure = entry.target.closest('figure');
      if (figure && figure.kit && width > 0) figure.kit.chart.resize(width);
    }
  })
  : null;

/**
 * An interactive chart for the programs. `options`:
 *   name ('section/figure': the same chart, made again with other data, keeps its place: kitPage.js, fill)
 *   label, draw, data, palette, lang
 *   lib (the library of the homework), schedule (the queue of the first drawings)
 *   tip (describe(hit, hidden)), link, items (the legend), keep (the set of hidden items that outlives the chart),
 *   table (the id of the linked table: the legend hides its parts too), onHide(parts) (anything else the legend hides), note, wide
 *   animation ({ frames, at(t) -> data, ms }: the chart step by step, with the player)
 *   handles ({ items, onChange(id, value) }: the lines to drag), pending (a simulation is running)
 *   guide (kitSteps.js: the question the chart answers and its steps)
 * Returns the <figure>, with figure.kit = { options, chart, setData, setTip,
 * setLabel, setNote, setLegend, relabel, setHidden, setAnimation, setHandles,
 * setGuide, setPending, setShown, take, destroy }.
 */
function createFigure(options) {
  const { label, draw, palette, lib, schedule = null, lang = 'en', note = null, link = null, wide = true } = options;
  let { items = null, table = null, onHide = null } = options;
  const labels = kitLabels(lang);
  const id = `kit${(uid += 1)}`;
  const hidden = options.keep || new Set();
  let given = options.data;
  let animation = options.animation || null;
  let onHandle = options.handles ? options.handles.onChange : null;
  let t = animation ? Math.max(1, animation.frames) - 1 : 0;
  const frames = () => (animation ? Math.max(1, animation.frames) : 1);
  const dataNow = () => (animation && t < frames() - 1 ? animation.at(t) : given);

  const canvas = el('canvas', { class: 'chart', role: 'img', 'aria-label': label });
  const plot = el('div', { class: 'kit-plot' }, canvas);
  const { tools, hint, follow } = zoomTools(labels);
  const busy = el('p', { class: 'kit-busy', role: 'status', text: labels.pending, hidden: !options.pending });
  const caption = el('figcaption', { text: label });
  const noteEl = el('p', { class: 'figure-note', text: note || '', hidden: !note });

  const handles = options.handles ? handlesPlugin({ onChange: (key, value) => onHandle && onHandle(key, value) }) : null;
  const marks = marksPlugin();
  const pencil = sketchPlugin();
  const chart = createChart(canvas, {
    draw,
    data: dataNow(),
    palette,
    frame: lib.chartFrame,
    withView: lib.withView,
    height: lib.chartHeight,
    hitTest: lib.chartHitTest,
    hitAt: lib.chartHitAt,
    pointerLabel: lib.attachPointerLabel,
    describe: options.tip || null,
    link,
    hidden: items ? partsOf(items, hidden) : [],
    plugins: [pencil, handles, zoomPan(), marks].filter(Boolean),
    schedule,
    family: familyOf(lib.chartFamilies, draw),
    entrance: !replacing(),
  });
  if (handles) handles.setSpecs(options.handles.items);
  const unfollow = follow(chart);

  // the animation: the player starts on the last step, where the chart is complete
  let bar = null;
  const player = createPlayer({
    frames: frames(),
    ms: (animation && animation.ms) || 60,
    onFrame: (step) => {
      t = step;
      chart.setData(dataNow());
    },
    onChange: (state) => bar && bar.update(state),
  });
  bar = playerBar(id, player, labels);
  bar.hidden = !animation;
  bar.update(player.state());

  const guideHost = el('div', { class: 'kit-guide' });
  const guide = attachGuide(guideHost, { chart, marks, pencil, handles, player });
  guide.set(options.guide || null, lang);

  const makeLegend = () => legend(
    items,
    (parts) => {
      chart.setHidden(parts);
      if (table) hideParts(document.getElementById(table), parts);
      if (onHide) onHide(parts);
    },
    hidden,
    palette,
    (parts) => chart.setLight(parts),
  );
  let legendEl = items ? makeLegend() : null;
  const words = (list) => JSON.stringify((list || []).map(({ label: text, color, paletteKey, dashed, box, parts }) => [text, color, paletteKey, dashed, box, parts]));
  const figure = el(
    'figure',
    { class: `${wide ? 'figure wide' : 'figure'} kit-figure${options.pending ? ' is-pending' : ''}` },
    el('div', { class: 'kit-stage' }, plot, tools, hint, busy),
    guideHost,
    bar,
    legendEl,
    noteEl,
    caption,
  );
  figure.kit = {
    options,
    chart,
    setData(next) {
      given = next;
      chart.setData(dataNow());
    },
    setTip: (next) => chart.setDescribe(next),
    setLabel(next) {
      canvas.setAttribute('aria-label', next);
      caption.textContent = next;
    },
    setNote(next) {
      noteEl.textContent = next || '';
      noteEl.hidden = !next;
    },
    /** New labels for the buttons of the legend (the same items, in the same order). */
    relabel(next) {
      if (!legendEl) return;
      legendEl.querySelectorAll('button').forEach((button, i) => {
        if (next[i]) button.lastChild.textContent = next[i].label;
      });
    },
    /** Another legend: new labels, or items that were not there. */
    setLegend(next) {
      if (words(next) === words(items)) return;
      items = next;
      const old = legendEl;
      legendEl = items ? makeLegend() : null;
      if (old) old.remove();
      if (legendEl) noteEl.before(legendEl);
      chart.setHidden(items ? partsOf(items, hidden) : []);
    },
    setHidden: (parts) => chart.setHidden(parts),
    /** A new animation (the parameters changed): when stopped, the player goes to the end, where the chart is complete. */
    setAnimation(next) {
      animation = next || null;
      bar.hidden = !animation;
      if (animation && animation.ms) player.setMs(animation.ms);
      player.setFrames(frames());
      t = player.state().t;
      chart.setData(dataNow());
    },
    setHandles(next) {
      if (!handles || !next) return;
      onHandle = next.onChange;
      handles.setSpecs(next.items);
    },
    setGuide: (next) => guide.set(next || null),
    setPending(on) {
      busy.hidden = !on;
      figure.classList.toggle('is-pending', !!on);
      canvas.setAttribute('aria-busy', on ? 'true' : 'false');
    },
    /** Whether the figure is there at all: a simulation that cannot be run has nothing to draw. */
    setShown(on) {
      figure.hidden = !on;
    },
    /** Becomes another figure of the same chart, just made and not on the page: its data, its words, its lines to drag. That one is released, and whoever holds it reaches this one. */
    take(other) {
      const next = other.kit.options;
      other.kit.destroy();
      other.kit = figure.kit;
      figure.kit.options = next;
      table = next.table || null;
      onHide = next.onHide || null;
      given = next.data;
      chart.setDescribe(next.tip || null);
      chart.setLink(next.link || null);
      figure.kit.setLabel(next.label);
      figure.kit.setNote(next.note);
      figure.kit.setLegend(next.items || null);
      figure.kit.setHandles(next.handles);
      figure.kit.setAnimation(next.animation);
      figure.kit.setPending(next.pending);
      figure.kit.setGuide(next.guide);
      if (table && hidden.size) requestAnimationFrame(() => hideParts(document.getElementById(table), partsOf(items, hidden)));
    },
    destroy() {
      unfollow();
      if (sizes) sizes.unobserve(canvas);
      guide.destroy();
      player.destroy();
      chart.destroy();
    },
  };
  if (sizes) sizes.observe(canvas);
  // the table may come after the chart: its parts are hidden once both are on the page
  if (table && hidden.size && typeof requestAnimationFrame === 'function') requestAnimationFrame(() => hideParts(document.getElementById(table), partsOf(items, hidden)));
  return figure;
}

// charts made right after others went away take their place (another language, another theme): they do not enter the scene again
const REPLACED_MS = 1500;
let releasedAt = -Infinity;
const replacing = () => Date.now() - releasedAt < REPLACED_MS;

/** Releases the charts, the controls and the drawings with a label of a region that is about to be replaced: those inside it, and itself if it is one. */
function releaseFigures(region) {
  if (region.nodeType !== Node.ELEMENT_NODE) return;
  const within = (selector) => [...(region.matches(selector) ? [region] : []), ...region.querySelectorAll(selector)];
  const figures = within('figure.kit-figure');
  if (figures.length) releasedAt = Date.now();
  for (const figure of figures) if (figure.kit) figure.kit.destroy();
  for (const box of within('.kit-controls, .kit-stage, .kit-drawing')) if (box.kitRelease) box.kitRelease();
}

/**
 * A canvas that draws itself (an animation, an editor: kitSource.js) as a
 * chart of the kit, in the program: the canvas goes into a box of its own
 * (kit-plot) with the buttons of the zoom and the hint, and the controller
 * follows its width. `options`: palette, lib (the library of the homework),
 * lang, plugins (zoomPan(zoom) by default), zoom (the options of that
 * zoomPan: { drag: false } leaves the mouse and one finger to the canvas,
 * panKeys: 'shift' moves the view with shift + arrows), schedule, guide (as
 * in createFigure). Returns { stage, chart, guide }:
 * the stage takes the place of the canvas in the page, and carries
 * kitRelease (releaseFigures calls it).
 */
function createSourceStage(canvas, source, { palette, lib, lang = 'en', plugins = null, zoom = {}, schedule = null, guide: words = null }) {
  const labels = kitLabels(lang);
  const plot = el('div', { class: 'kit-plot' }, canvas);
  const { tools, hint, follow } = zoomTools(labels);
  const guideHost = el('div', { class: 'kit-guide' });
  const stage = el('div', { class: 'kit-stage kit-source' }, plot, tools, hint, guideHost);
  const marks = marksPlugin();
  const pencil = sketchPlugin();
  const chart = createSourceChart(canvas, source, { palette, pointerLabel: lib.attachPointerLabel, plugins: [pencil, ...(plugins || [zoomPan(zoom)]), marks], schedule });
  const guide = attachGuide(guideHost, { chart, marks, pencil });
  guide.set(words, lang);
  const unfollow = follow(chart);
  const observer = typeof ResizeObserver === 'function'
    ? new ResizeObserver((entries) => {
      const width = Math.round(entries[entries.length - 1].contentRect.width);
      if (width > 0) chart.resize(width);
    })
    : null;
  if (observer) observer.observe(canvas);
  stage.kitRelease = () => {
    unfollow();
    if (observer) observer.disconnect();
    guide.destroy();
    chart.destroy();
    stage.kitRelease = null;
  };
  return { stage, chart, guide };
}

return { createModel, partsOf, hideParts, legend, controlsOf, modelControls, createFigure, releaseFigures, createSourceStage };
})();

var kitPage$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitPage.js
// I pezzi di pagina che i programmi scaricabili hanno in comune: i comandi
// messi uno per uno (cursori, scelte, elenchi, pulsanti), chi costruisce i
// grafici di un homework, e il modo in cui una regione cambia contenuto
// senza rifare i grafici che ci sono gia'. La pagina React ha gli stessi
// comandi in PageControls.jsx, e i suoi grafici restano al loro posto da
// soli.
//
// Un comando porta il suo nome in data-control: la guida di un grafico
// (kitGuide.js) lo trova da li' e lo mostra anche nella sua scheda.
const { controlName } = kitControls$;
const { createFigure, createSourceStage, hideParts, legend, partsOf, releaseFigures } = kitDom$;
const { el } = kitEl$;
const { reveal: revealChart } = kitReveal$;

// ---------------------------------------------------------------------------
// I comandi
// ---------------------------------------------------------------------------

/**
 * A slider on the indices from 0 to max; its name is its id without the
 * homework. Returns { el, input, label(text), set(max, value, text) }.
 */
function slider(id, label, max, value, onChange) {
  const words = el('label', { for: id, text: label });
  const input = el('input', { id, type: 'range', min: 0, max, step: 1, value, 'aria-valuetext': label, 'data-control': controlName(id), oninput: (e) => onChange(Number(e.target.value)) });
  const say = (text) => {
    words.textContent = text;
    input.setAttribute('aria-valuetext', text);
  };
  return {
    el: el('div', { class: 'slider' }, words, input),
    input,
    label: say,
    set(top, at, text) {
      input.max = String(top);
      input.value = String(at);
      say(text);
    },
  };
}

/** A choice among a few values, [value, name]: the pressed button is the active one; node.set(value) presses another. */
function choices(name, label, options, value, onChange) {
  const buttons = options.map(([key, text]) => el('button', { type: 'button', class: 'btn alt', 'data-value': key, text, onclick: () => pick(key) }));
  const node = el('div', { class: 'choices', role: 'group', 'aria-label': label, 'data-control': name }, el('span', { class: 'choices-label', text: label }), buttons);
  node.set = (now) => options.forEach(([key], i) => buttons[i].setAttribute('aria-pressed', String(key === now)));
  const pick = (key) => {
    node.set(key);
    onChange(key);
  };
  node.set(value);
  return node;
}

/** A button that does something; its name, or null, is for the guide that asks to press it. */
const action = (name, label, onclick, disabled = false) => el('button', { type: 'button', class: 'btn alt small', 'data-control': name, text: label, onclick, disabled });

/** A choice from a long list, [value, name]. */
function select(id, label, options, value, onChange) {
  return el(
    'div',
    null,
    el('label', { for: id, text: label }),
    el('select', { id, 'data-control': controlName(id), onchange: (e) => onChange(e.target.value) }, options.map(([key, name]) => el('option', { value: key, text: name, selected: String(key) === String(value) }))),
  );
}

/**
 * Something that goes on by itself: step() moves it on, once every `delay`
 * milliseconds, and says whether it can still go further; update() shows it
 * after every change; rewind(), if given, takes it back to the start when it
 * is at the end and is started again. Returns { playing(), toggle(), stop() }.
 */
function ticker({ delay, step, rewind = () => {}, update }) {
  let timer = 0;
  let playing = false;
  const stop = () => {
    playing = false;
    clearTimeout(timer);
  };
  const next = () => {
    timer = setTimeout(() => {
      playing = step();
      update();
      if (playing) next();
    }, delay);
  };
  return {
    playing: () => playing,
    stop,
    toggle() {
      const go = !playing;
      stop();
      if (go) {
        rewind();
        playing = true;
        next();
      }
      update();
    },
  };
}

/**
 * An index that runs by itself, as usePlayer.js does on the pages: the steps
 * of a computation, the n of a simulation. last() is how far it goes and
 * fallback() where it is until somebody moves it (the results may come
 * later). Returns what ticker does, with index() and choose(value), which
 * moves it by hand and stops it; choose(null) goes back to the fallback.
 */
function indexPlayer({ last, fallback = last, delay = 1100, update }) {
  let chosen = null;
  const index = () => Math.max(0, Math.min(chosen === null ? fallback() : chosen, last()));
  const run = ticker({
    delay,
    step() {
      chosen = Math.min(index() + 1, last());
      return chosen < last();
    },
    rewind() {
      if (index() >= last()) chosen = 0;
    },
    update,
  });
  return {
    ...run,
    index,
    choose(value) {
      run.stop();
      chosen = value;
      update();
    },
  };
}

// ---------------------------------------------------------------------------
// I grafici di un programma
// ---------------------------------------------------------------------------

/** A canvas used from the keyboard too, whose mouse and finger move its own things: its zoom is in the buttons, the wheel and the keys. */
const EDITOR = Object.freeze({ tabindex: 0, role: 'application' });
const OWN_GESTURES = Object.freeze({ drag: false, panKeys: 'shift' });

/**
 * What builds the charts of a program: what does not change from one to the
 * next is said once. `lib` the library of the homework, `schedule` the queue
 * of the first drawings, `guides` the guides by the name of their chart,
 * lang() and palette() the language and the colours now. What a legend hides
 * is remembered by the name of its chart: keep(name) is that set. Returns
 *   figure(name, label, draw, data, options)   a chart (kitDom.js, createFigure); with `reveal`, milliseconds a point, its player draws it point by point
 *   source(name, { make, label, kind, items, attrs, zoom })   a canvas that draws itself, with its legend under it:
 *     make(canvas, { palette, hidden, requestDraw }) gives the source (kitSource.js). Returns { source, chart, stage, legend };
 *     the stage, when its region goes away, releases the source too
 *   shared(name, items, figures, onHide)   one legend for a group of charts: what it hides and lights, it does in all of them
 *   tie(name, items, table)   the options { items, onHide } of a chart whose legend hides the parts of a table too: those it hides already, at once
 *   tieAll(table, { name: items, ... })   the same for several charts with one table, whose parts say of which chart they are ('section/figure part'): { name: { items, onHide } }
 */
function chartMaker({ lib, schedule, guides = {}, lang, palette }) {
  const kept = new Map();
  const keep = (name) => {
    if (!kept.has(name)) kept.set(name, new Set());
    return kept.get(name);
  };
  const common = (name) => ({ name, guide: guides[name] || null, lib, schedule, lang: lang(), palette: palette() });
  return {
    keep,
    figure: (name, label, draw, data, options = {}) => createFigure({ ...common(name), label, draw, data, keep: keep(name), animation: options.reveal ? revealChart(data, options.reveal) : null, ...options }),
    tie(name, items, table) {
      const hide = (parts) => hideParts(table, parts);
      hide(partsOf(items, keep(name)));
      return { items, onHide: hide };
    },
    tieAll(table, legends) {
      const names = Object.keys(legends);
      const hide = () => hideParts(table, names.flatMap((name) => partsOf(legends[name], keep(name)).map((part) => `${name} ${part}`)));
      hide();
      return Object.fromEntries(names.map((name) => [name, { items: legends[name], onHide: hide }]));
    },
    source(name, { make, label, kind = '', items = null, attrs = EDITOR, zoom = OWN_GESTURES }) {
      const canvas = el('canvas', { class: kind ? `chart editor ${kind}` : 'chart editor', 'aria-label': label, ...attrs });
      const hidden = keep(name);
      let chart = null;
      const made = make(canvas, { palette: palette(), hidden: items ? partsOf(items, hidden) : [], requestDraw: () => chart && chart.redraw() });
      const box = createSourceStage(canvas, made, { ...common(name), zoom });
      chart = box.chart;
      const release = box.stage.kitRelease;
      box.stage.kitRelease = () => {
        release();
        if (made.destroy) made.destroy();
      };
      return { source: made, chart, stage: box.stage, legend: items && legend(items, (parts) => made.setHidden(parts), hidden, palette(), (parts) => chart.setLight(parts)) };
    },
    shared(name, items, figures, onHide = null) {
      const hidden = keep(name);
      const hide = (parts) => figures.forEach((chart) => chart.kit.setHidden(parts));
      hide(partsOf(items, hidden));
      return legend(
        items,
        (parts) => {
          hide(parts);
          if (onHide) onHide(parts);
        },
        hidden,
        palette(),
        (parts) => figures.forEach((chart) => chart.kit.chart.setLight(parts)),
      );
    },
  };
}

// ---------------------------------------------------------------------------
// Il contenuto di una regione
// ---------------------------------------------------------------------------

/** A chart on the page with other data, words and label under the pointer; one that draws itself point by point does it with the new data. */
function refresh(figure, label, data, tip) {
  const { reveal } = figure.kit.options;
  figure.kit.setData(data);
  figure.kit.setTip(tip);
  figure.kit.setLabel(label);
  if (reveal) figure.kit.setAnimation(revealChart(data, reveal));
}

const isFigure = (node) => node.nodeType === Node.ELEMENT_NODE && node.matches('figure.kit-figure');
/** The charts with a name that a node is or holds. */
const chartsIn = (node) => (isFigure(node) ? [node] : node.nodeType === Node.ELEMENT_NODE ? [...node.querySelectorAll('figure.kit-figure')] : []).filter((figure) => figure.kit && figure.kit.options.name);
const same = (a, b) => ['name', 'draw', 'lang', 'palette'].every((key) => a.kit.options[key] === b.kit.options[key]) && ['animation', 'handles'].every((key) => !a.kit.options[key] === !b.kit.options[key]);

// from `at` on, the node of the page that is, or holds, the same chart as a new one
function twinOf(node, at) {
  const fresh = chartsIn(node);
  for (let old = at; fresh.length && old; old = old.nextSibling) {
    if (old.nodeName === node.nodeName && isFigure(old) === isFigure(node) && chartsIn(old).some((a) => fresh.some((b) => same(a, b)))) return old;
  }
  return null;
}

function graft(parent, nodes) {
  let at = parent.firstChild;
  const clear = (stop) => {
    while (at !== stop) {
      const gone = at;
      at = at.nextSibling;
      releaseFigures(gone);
      gone.remove();
    }
  };
  for (const node of nodes) {
    const twin = twinOf(node, at);
    if (twin) {
      clear(twin);
      at = twin.nextSibling;
      if (isFigure(twin)) twin.kit.take(node);
      else {
        for (const { name } of [...twin.attributes]) if (!node.hasAttribute(name)) twin.removeAttribute(name);
        for (const { name, value } of [...node.attributes]) twin.setAttribute(name, value);
        graft(twin, [...node.childNodes]);
      }
    } else parent.insertBefore(node, at);
  }
  clear(null);
}

/**
 * Replaces the content of a region. A chart with a name that was there
 * already stays where it is and takes the data and the words of the new
 * one: its bars glide to their new places, its guide stays open on the same
 * step, the slider under the finger goes on. What goes away is released.
 */
function fill(region, ...nodes) {
  if (!region) return;
  graft(region, nodes.flat(Infinity).filter((node) => node !== null && node !== undefined && node !== false).map((node) => (node instanceof Node ? node : document.createTextNode(String(node)))));
}

return { slider, choices, action, select, ticker, indexPlayer, chartMaker, refresh, fill };
})();

var kitRuns$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitRuns.js
// I calcoli lunghi fatti a fette di pochi millisecondi, senza worker: la
// pagina continua a rispondere, e intanto dice a che punto e'. Li usano la
// pagina React (useRuns.js) e i programmi scaricabili, che aperti da file://
// non possono avere un worker.

/** How long a slice may keep the page busy, in ms. */
const SLICE_MS = 12;

/**
 * Runs a generator of a library a slice at a time: after every slice
 * onStep({ done, progress | value }) receives what it last said, or its
 * result. Returns the function that stops it.
 */
function runInSlices(make, onStep) {
  let timer = 0;
  let steps = null;
  const tick = () => {
    if (!steps) steps = make();
    const end = performance.now() + SLICE_MS;
    let step = steps.next();
    while (!step.done && performance.now() < end) step = steps.next();
    if (!step.done) timer = setTimeout(tick, 0);
    onStep(step.done ? { done: true, value: step.value } : { done: false, progress: step.value });
  };
  timer = setTimeout(tick, 0);
  return () => clearTimeout(timer);
}

/**
 * A run that starts again when the key of its inputs changes: { key, value,
 * progress, last }, where value is null until the run of this key is over
 * and last is the last value of all, perhaps of another key, for the charts
 * that stay on screen in the meantime. start(key, make, onChange) does
 * nothing if the key is the same: a change of language keeps the results.
 */
function createRun() {
  let stop = null;
  const run = {
    key: null,
    value: null,
    progress: null,
    last: null,
    start(key, make, onChange) {
      if (run.key === key) return;
      if (stop) stop();
      Object.assign(run, { key, value: null, progress: null });
      stop = runInSlices(make, (step) => {
        if (step.done) Object.assign(run, { value: step.value, progress: null, last: step.value });
        else run.progress = step.progress;
        onChange();
      });
    },
  };
  return run;
}

return { runInSlices, createRun };
})();

var view$ = (function () {
'use strict';

// src/pages/statistics/hw2/view.js
// Logica di presentazione dell'Homework #1 - Exercise 2, condivisa fra la pagina del sito
// (React) e il programma scaricabile (DOM puro): le sezioni, la lettura dei
// campi, le righe delle tabelle, i test e i dati dei grafici. Tenerla qui
// impedisce che le due versioni dicano cose diverse sugli stessi numeri.
const hw = Homework2;

/** The sections of the homework, in page order: ids for the anchors, keys for the titles. */
const SECTIONS = [
  { id: 'hw2-assignment', key: 'assignment', level: 0 },
  { id: 'hw2-pipeline', key: 'pipeline', level: 0 },
  { id: 'hw2-input', key: 'input', level: 1 },
  { id: 'hw2-bip39', key: 'bip39', level: 1 },
  { id: 'hw2-bip32', key: 'bip32', level: 1 },
  { id: 'hw2-bip44', key: 'bip44', level: 1 },
  { id: 'hw2-secp256k1', key: 'secp256k1', level: 1 },
  { id: 'hw2-keccak', key: 'keccak', level: 1 },
  { id: 'hw2-eip55', key: 'eip55', level: 1 },
  { id: 'hw2-verify', key: 'verify', level: 1 },
  { id: 'hw2-wallets', key: 'wallets', level: 1 },
  { id: 'hw2-categories', key: 'categories', level: 0 },
  { id: 'hw2-stats', key: 'stats', level: 0 },
  { id: 'hw2-stats-bip39', key: 'statsBip39', level: 1 },
  { id: 'hw2-stats-seed', key: 'statsSeed', level: 1 },
  { id: 'hw2-stats-bip32', key: 'statsBip32', level: 1 },
  { id: 'hw2-stats-secp256k1', key: 'statsSecp', level: 1 },
  { id: 'hw2-stats-keccak', key: 'statsKeccak', level: 1 },
  { id: 'hw2-stats-eip55', key: 'statsEip55', level: 1 },
  { id: 'hw2-stats-summary', key: 'statsSummary', level: 1 },
  { id: 'hw2-history', key: 'history', level: 0 },
  { id: 'hw2-timeline', key: 'timeline', level: 1 },
  { id: 'hw2-sha', key: 'sha', level: 1 },
  { id: 'hw2-discussion', key: 'discussion', level: 0 },
  { id: 'hw2-why', key: 'why', level: 1 },
  { id: 'hw2-fit', key: 'fit', level: 1 },
  { id: 'hw2-conclusion', key: 'conclusion', level: 1 },
];

/** The entries of the index, with their titles in the chosen language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

// ---------------------------------------------------------------------------
// The fields: sentence, passphrase, path
// ---------------------------------------------------------------------------

/** Longest texts the fields accept: a 24-word sentence fits easily, a pasted book does not. */
const MNEMONIC_MAX_LENGTH = 400;
const PASSPHRASE_MAX_LENGTH = 100;
const PATH_MAX_LENGTH = 120;
const ADDRESS_MAX_LENGTH = 60;
const INDEX_MAX_LENGTH = 8;

/** Highest address index offered by the page (the command line accepts any up to 2^31 - 1). */
const INDEX_MAX = 999;

/** The path choices: the wallet presets of the library, then a free path. */
const PRESETS = [...hw.PATH_PRESETS.map((p) => p.id), 'custom'];

/** The values the page starts from, and returns to with "restore". */
const DEFAULT_INPUTS = Object.freeze({
  mnemonic: hw.DEFAULT_MNEMONIC,
  passphrase: '',
  preset: 'bip44',
  indexText: '0',
  customPath: hw.DEFAULT_PATH,
});

/** The address index typed by the user: plain decimal digits only, from 0 to INDEX_MAX. */
function parseIndex(text) {
  const t = String(text).trim();
  if (t === '') return { ok: false, error: 'empty' };
  if (!/^\d+$/.test(t)) return { ok: false, error: 'notInteger', text: t };
  const i = Number(t);
  if (!Number.isSafeInteger(i) || i > INDEX_MAX) return { ok: false, error: 'range' };
  return { ok: true, value: i };
}

/**
 * The derivation path typed by the user. The checks are those of
 * hw.parsePath, in the same order, but with an error code instead of an
 * English message, so that each language can explain it.
 */
function parsePathInput(text) {
  const t = String(text).trim();
  if (t === '') return { ok: false, error: 'empty' };
  if (!/^m(\/\d{1,10}['hH]?)*$/.test(t)) return { ok: false, error: 'format' };
  const parts = t.split('/').slice(1);
  if (parts.length > hw.MAX_PATH_DEPTH) return { ok: false, error: 'depth' };
  if (parts.some((part) => Number(part.replace(/['hH]$/, '')) >= hw.HARDENED)) return { ok: false, error: 'range' };
  return { ok: true, value: t, levels: hw.parsePath(t) };
}

/** Everything the page needs to know about the fields: the sentence, the index, the path, and whether all are valid. */
function readInputs({ mnemonic, passphrase, preset, indexText, customPath }) {
  const analysis = hw.analyzeMnemonic(mnemonic);
  const index = parseIndex(indexText);
  let path;
  if (preset === 'custom') path = parsePathInput(customPath);
  else path = index.ok ? { ok: true, value: hw.pathFor(preset, index.value) } : { ok: false, error: 'index' };
  return { analysis, index, path, passphrase, valid: analysis.valid && path.ok };
}

/** The input of the pipeline, when the fields are valid: the words as BIP-39 normalizes them. */
const appliedInput = (read) => ({ mnemonic: read.analysis.sentence, passphrase: read.passphrase, path: read.path.value });

/**
 * Which known values the fields hold, with no passphrase, the MetaMask path and
 * index 0: 'default' for the starting sentence, 'test' for the public test
 * sentence, 'custom' for anything else.
 */
function inputKind(inputs) {
  const standard = inputs.passphrase === '' && inputs.preset === DEFAULT_INPUTS.preset && inputs.indexText.trim() === DEFAULT_INPUTS.indexText;
  if (!standard) return 'custom';
  const sentence = hw.normalizeMnemonic(inputs.mnemonic).join(' ');
  if (sentence === DEFAULT_INPUTS.mnemonic) return 'default';
  return sentence === hw.TEST_MNEMONIC ? 'test' : 'custom';
}

/** The line under the fields: the known values with their expected address, and whether "restore" makes sense. */
function inputBadge(inputs, I) {
  const kind = inputKind(inputs);
  if (kind === 'default') return { known: true, restore: false, text: I.defaultBadge(hw.DEFAULT_ADDRESS) };
  if (kind === 'test') return { known: true, restore: true, text: I.testBadge(hw.TEST_ACCOUNTS[0].address) };
  return { known: false, restore: true, text: I.customBadge };
}

const WORD_INDEX = new Map(hw.WORDLIST.map((w, i) => [w, i]));

/**
 * Words of the list close to a word that is not in it: those sharing its
 * first four letters, which in the English list identify a word (or fewer
 * letters, if no word shares four).
 */
function suggestWords(word, limit = 4) {
  for (let n = Math.min(4, word.length); n >= 1; n--) {
    const prefix = word.slice(0, n);
    const found = hw.WORDLIST.filter((w) => w.startsWith(prefix));
    if (found.length) return found.slice(0, limit);
  }
  return [];
}

/** Rows shown in the word table: at most 24, since no valid sentence is longer. */
const WORD_ROWS_MAX = 24;

/** One row per word typed: position, word, its index in the list and its 11 bits (null if not in the list). */
function wordRows(analysis) {
  return analysis.words.slice(0, WORD_ROWS_MAX).map((word, i) => {
    const index = WORD_INDEX.has(word) ? WORD_INDEX.get(word) : null;
    return { position: i + 1, word, index, bits: index === null ? null : index.toString(2).padStart(11, '0') };
  });
}

/**
 * The bits of a sentence whose words are all in the list, in groups of 11
 * (one per word), each split into entropy bits and checksum bits: only the
 * last word carries checksum bits.
 */
function bitGroups(analysis) {
  if (!analysis.bits) return [];
  const entropyBits = analysis.bits.length - analysis.checksum.length;
  const groups = [];
  for (let i = 0; i < analysis.bits.length; i += 11) {
    const word = analysis.bits.slice(i, i + 11);
    const split = Math.max(0, Math.min(11, entropyBits - i));
    groups.push({ entropy: word.slice(0, split), checksum: word.slice(split) });
  }
  return groups;
}

/** SHA-256 of the entropy, whose first bits are the checksum. */
const entropyHash = (analysis) => (analysis.entropy ? hw.toHex(hw.sha256(analysis.entropy)) : null);

// ---------------------------------------------------------------------------
// The pipeline, step by step
// ---------------------------------------------------------------------------

/** Short form of a long hexadecimal string. */
const shortHex = (hex, keep = 10) => (hex.length > 2 * keep + 3 ? `${hex.slice(0, keep)}...${hex.slice(-keep)}` : hex);

const hex256 = (n) => hw.toHex(hw.ser256(n));

/** The nodes of the pipeline diagram, with the value of the chosen sentence and the section each arrow belongs to. */
function flowNodes(pipeline) {
  const words = pipeline.analysis.words;
  return [
    { key: 'mnemonic', value: words.length > 4 ? `${words.slice(0, 3).join(' ')} ... ${words[words.length - 1]}` : words.join(' '), target: 'hw2-input' },
    { arrow: 'bip39', target: 'hw2-bip39' },
    { key: 'seed', value: shortHex(hw.toHex(pipeline.seed), 8), target: 'hw2-bip39' },
    { arrow: 'bip32', target: 'hw2-bip32' },
    { key: 'privateKey', value: shortHex(hw.toHex(pipeline.privateKey), 8), target: 'hw2-bip32' },
    { arrow: 'secp256k1', target: 'hw2-secp256k1' },
    { key: 'publicKey', value: shortHex(hw.toHex(pipeline.address.xy), 8), target: 'hw2-secp256k1' },
    { arrow: 'keccak', target: 'hw2-keccak' },
    { key: 'address', value: pipeline.address.address, target: 'hw2-keccak' },
    { arrow: 'eip55', target: 'hw2-eip55' },
    { key: 'checksummed', value: pipeline.checksum.address, target: 'hw2-eip55' },
  ];
}

/** The path up to each level: m, m/44', m/44'/60', ... */
const pathPrefixes = (levels) => levels.map((_, i) => ['m', ...levels.slice(0, i + 1).map((l) => l.label)].join('/'));

/** The master node and every level of the path, with the HMAC data and the resulting key and chain code. */
function levelRows(pipeline) {
  const prefixes = pathPrefixes(pipeline.levels);
  const master = pipeline.master.node;
  return [
    { path: 'm', kind: 'master', data: hw.toHex(pipeline.seed), key: hex256(master.privateKey), chainCode: hw.toHex(master.chainCode) },
    ...pipeline.steps.map((step, i) => ({
      path: prefixes[i],
      kind: step.hardened ? 'hardened' : 'normal',
      data: hw.toHex(step.data),
      key: hex256(step.node.privateKey),
      chainCode: hw.toHex(step.node.chainCode),
    })),
  ];
}

/** The path of the parent of the final node (null for m). */
const parentPath = (pipeline) => (pipeline.levels.length ? ['m', ...pipeline.levels.slice(0, -1).map((l) => l.label)].join('/') : null);

/**
 * Parent private key from the parent's extended public key and one child's
 * private key, for a normal (non-hardened) index: k = k_i - IL (mod n), with
 * IL computed from public data only. Why the first BIP-44 levels are hardened.
 */
function recoverParentKey(parentNode, child) {
  // only what the parent's xpub contains: no private key goes in
  const xpub = { depth: parentNode.depth, chainCode: parentNode.chainCode, publicKey: parentNode.publicKey, point: parentNode.point };
  const { IL } = hw.deriveChildPublic(xpub, child.index);
  const n = hw.SECP256K1.n;
  const recovered = (((child.privateKey - IL) % n) + n) % n;
  return { IL, recovered, matches: recovered === parentNode.privateKey };
}

/** The leak of a normal child key, computed on the chosen path; not applicable to m or to a hardened last level. */
function leakDemo(pipeline) {
  if (!pipeline.steps.length) return { applicable: false, reason: 'master' };
  const last = pipeline.steps[pipeline.steps.length - 1];
  if (last.hardened) return { applicable: false, reason: 'hardened', path: pipeline.path };
  const { IL, recovered, matches } = recoverParentKey(pipeline.parentNode, pipeline.node);
  return {
    applicable: true,
    parentPath: parentPath(pipeline),
    childPath: pipeline.path,
    index: last.value,
    IL: hex256(IL),
    childKey: hw.toHex(pipeline.privateKey),
    recovered: hex256(recovered),
    matches,
  };
}

const LEVEL_ROLES = ['purpose', 'coinType', 'account', 'change', 'index'];

/**
 * How the levels of a path read in BIP-44: purpose', coin_type', account',
 * change, address_index. `standard` says whether the path has that shape.
 */
function bip44Levels(levels) {
  const standard =
    levels.length === 5 &&
    levels[0].hardened && levels[0].value === 44 &&
    levels[1].hardened && levels[2].hardened &&
    !levels[3].hardened && (levels[3].value === 0 || levels[3].value === 1) &&
    !levels[4].hardened;
  return {
    standard,
    ethereum: standard && levels[1].value === hw.ETHEREUM_COIN_TYPE,
    rows: standard ? levels.map((level, i) => ({ role: LEVEL_ROLES[i], label: level.label, value: level.value })) : [],
  };
}

/** Accounts shown for each wallet preset in the comparison table. */
const COMPARISON_ACCOUNTS = 3;

/**
 * The first addresses of a seed on the path of every wallet preset. The
 * paths share their first levels (m/44'/60' always, m/44'/60'/0'/0 often),
 * so every node is derived once and reused.
 */
function presetComparison(seed) {
  const nodes = new Map([['m', hw.masterKey(seed).node]]);
  const nodeAt = (path) => {
    if (!nodes.has(path)) {
      const cut = path.lastIndexOf('/');
      const [level] = hw.parsePath(`m${path.slice(cut)}`);
      nodes.set(path, hw.deriveChild(nodeAt(path.slice(0, cut)), level.index).node);
    }
    return nodes.get(path);
  };
  const rows = [];
  for (const { id } of hw.PATH_PRESETS) {
    for (let i = 0; i < COMPARISON_ACCOUNTS; i++) {
      const path = hw.pathFor(id, i);
      const node = nodeAt(path);
      rows.push({ preset: id, index: i, path, address: hw.toChecksumAddress(hw.publicKeyToAddress(node.point).address).address });
    }
  }
  return rows;
}

/** The public test account with this address, if any (Hardhat and Foundry list them). */
const testAccount = (address) => hw.TEST_ACCOUNTS.find((a) => a.address === address) || null;

/** The curve parameters, as hexadecimal strings. */
const curveParameters = () => ({ p: hex256(hw.SECP256K1.p), n: hex256(hw.SECP256K1.n), Gx: hex256(hw.SECP256K1.Gx), Gy: hex256(hw.SECP256K1.Gy) });

/** The checks of the secp256k1 step: key range, point on the curve, compressed form decoded back. */
function curveChecks(pipeline) {
  const k = hw.bytesToBigInt(pipeline.privateKey);
  const { x, y } = pipeline.publicKey.point;
  const decoded = hw.decodeCompressed(pipeline.publicKey.compressed);
  return {
    keyInRange: k >= 1n && k < hw.SECP256K1.n,
    onCurve: hw.isOnSecp256k1(pipeline.publicKey.point),
    decodes: decoded.x === x && decoded.y === y,
    even: y % 2n === 0n,
    x: hex256(x),
    y: hex256(y),
  };
}

/** The 32 bytes of Keccak-256(x || y), split into the 12 discarded and the 20 kept. */
function hashParts(pipeline) {
  const hex = hw.toHex(pipeline.address.hash);
  return { dropped: hex.slice(0, 24), kept: hex.slice(24), sha3: hw.toHex(hw.sha3_256(pipeline.address.xy)) };
}

/** Keccak-256 and SHA3-256 of the empty string: same permutation, different padding. */
const emptyDigests = () => ({
  keccak: hw.toHex(hw.keccak256(new Uint8Array(0))),
  sha3: hw.toHex(hw.sha3_256(new Uint8Array(0))),
});

/** The positions (0-based) of the letters of a typed address whose case is not the one EIP-55 asks for. */
function wrongCasePositions(typed, expected) {
  const out = [];
  for (let i = 2; i < typed.length; i++) if (typed[i] !== expected[i]) out.push(i - 2);
  return out;
}

/**
 * The verdict on an address typed in the checker, compared with the
 * address computed by the pipeline: wrong format, no checksum (all lower or
 * all upper case), valid, or invalid with the letters in the wrong case.
 */
function checkTypedAddress(text, reference) {
  const t = String(text).trim();
  const r = hw.checkAddress(t);
  if (!r.format) return { status: 'format' };
  const same = t.toLowerCase() === reference.toLowerCase();
  if (r.valid === null) return { status: 'noChecksum', same, letters: r.letters };
  if (r.valid) return { status: 'valid', same, letters: r.letters };
  return { status: 'invalid', same, letters: r.letters, positions: wrongCasePositions(t, r.expected) };
}

// ---------------------------------------------------------------------------
// The wallet of the reader on the charts (guides.js): they show many random
// cases, and these functions say where the one of the fields falls. Each
// takes the fields as they are on the page now, and gives null when they are
// not valid.
// ---------------------------------------------------------------------------

/** Everything the fields lead to, from the sentence to the address. */
function walletOf(fields) {
  const read = readInputs(fields);
  if (!read.valid) return null;
  const { mnemonic, passphrase, path } = appliedInput(read);
  return hw.keysFromSeed(hw.mnemonicToSeed(mnemonic, passphrase), path);
}

/** The words of the sentence, by their place in the list, and the value of its checksum when it has the 4 bits of 12 words. */
function ownSentence({ mnemonic }) {
  const { valid, indices, checksum } = hw.analyzeMnemonic(mnemonic);
  return valid ? { indices, check: checksum.length === 4 ? Number.parseInt(checksum, 2) : null } : null;
}

/** How many bits of the seed change when the passphrase is added to the sentence; null without one. */
function passphraseEffect({ mnemonic, passphrase }) {
  const { valid, sentence } = hw.analyzeMnemonic(mnemonic);
  return valid && passphrase ? hw.hammingDistance(hw.mnemonicToSeed(sentence), hw.mnemonicToSeed(sentence, passphrase)) : null;
}

/** The chosen account: its index, how many bits of its key differ from the key of the next account, the first digit of its address and how many letters it has. */
function ownAccount(fields) {
  const wallet = fields.preset === 'custom' ? null : walletOf(fields);
  if (!wallet) return null;
  const index = Number(fields.indexText);
  const next = hw.keysFromSeed(wallet.seed, hw.pathFor(fields.preset, index + 1));
  return {
    index,
    toNext: hw.hammingDistance(wallet.privateKey, next.privateKey),
    first: wallet.address.bytes[0] >> 4,
    letters: wallet.checksum.chars.filter((x) => x.letter).length,
  };
}

/** The rows of verifyVectors, grouped in their order. */
function vectorGroups(rows) {
  const groups = [];
  for (const row of rows) {
    if (!groups.length || groups[groups.length - 1].group !== row.group) groups.push({ group: row.group, rows: [] });
    groups[groups.length - 1].rows.push(row);
  }
  return groups;
}

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------

/** The statistical sections, in page order, with the anchor and the title key of each. */
const STAT_SECTIONS = [
  { key: 'bip39', id: 'hw2-stats-bip39', title: 'statsBip39' },
  { key: 'seed', id: 'hw2-stats-seed', title: 'statsSeed' },
  { key: 'bip32', id: 'hw2-stats-bip32', title: 'statsBip32' },
  { key: 'secp256k1', id: 'hw2-stats-secp256k1', title: 'statsSecp' },
  { key: 'keccak', id: 'hw2-stats-keccak', title: 'statsKeccak' },
  { key: 'eip55', id: 'hw2-stats-eip55', title: 'statsEip55' },
];

/** Every hypothesis test of the exploration, by section: [key, test]. The texts name each key. */
const statTests = hw.statisticalTests;

/** The tests as one list, with how many were rejected and the smallest p-value. */
function testSummary(s) {
  const all = STAT_SECTIONS.flatMap(({ key }) => statTests(s)[key].map(([test, result]) => ({ section: key, key: test, result })));
  const smallest = all.reduce((m, t) => (m === null || t.result.pValue < m.result.pValue ? t : m), null);
  return {
    all,
    count: all.length,
    rejected: all.filter((t) => t.result.verdict === 'reject').length,
    smallest,
    bonferroni: hw.SIGNIFICANCE / all.length,
  };
}

/** Number of addresses with at most `letters` letters, from the histogram of the exploration. */
const addressesWithAtMost = (s, letters) => s.eip55.letters.counts.slice(0, letters + 1).reduce((a, b) => a + b, 0);

const indexLabels = (n, from = 0, step = 1) => Array.from({ length: n }, (_, i) => String(from + i * step));

/**
 * A distance histogram for a chart: the range mean +- 5 standard
 * deviations of the reference Binomial(n, 1/2), in at most 40 classes, with
 * anything beyond the range counted in the first or last class, so that
 * no observation disappears.
 */
function distanceChart(d, decimal) {
  const sd = Math.sqrt(d.n) / 2;
  const lo = Math.max(0, Math.floor(d.n / 2 - 5 * sd));
  const hi = Math.min(d.n, Math.ceil(d.n / 2 + 5 * sd));
  const width = Math.max(1, Math.ceil((hi - lo + 1) / 40));
  const classes = Math.ceil((hi - lo + 1) / width);
  const values = new Array(classes).fill(0);
  const expected = new Array(classes).fill(0);
  for (let k = 0; k <= d.n; k++) {
    const c = Math.min(classes - 1, Math.max(0, Math.floor((k - lo) / width)));
    values[c] += d.counts[k];
    expected[c] += d.expected[k];
  }
  return { values, expected, labels: indexLabels(classes, lo, width), allLabels: true, decimal, width, lo, hi, pairs: d.N, bits: d.n };
}

/** Bit columns of the index-key heatmap, summed in blocks of this many key bits. */
const CORRELATION_BLOCK = 8;

/**
 * The index-key correlations as z-scores, phi * sqrt(N - 1), summed over
 * blocks of CORRELATION_BLOCK key bits and divided by the square root of
 * the block size: under independence every cell is again about N(0, 1).
 */
function correlationBlocks(c, N) {
  return c.values.map((row) => {
    const out = [];
    for (let j = 0; j < row.length; j += CORRELATION_BLOCK) {
      let sum = 0;
      let cells = 0;
      for (const v of row.slice(j, j + CORRELATION_BLOCK)) {
        if (v === null) continue;
        sum += v * Math.sqrt(N - 1);
        cells++;
      }
      out.push(cells ? sum / Math.sqrt(cells) : null);
    }
    return out;
  });
}

/** How often n throws of a coin end with the two sides at least `apart` throws from each other. */
const coinsApart = (n, apart) => binomialExpected(n, 0.5, 1).reduce((s, p, k) => (Math.abs(n - 2 * k) >= apart ? s + p : s), 0);

function binomialExpected(n, p, N) {
  const out = [];
  let prob = (1 - p) ** n;
  for (let k = 0; k <= n; k++) {
    out.push(prob * N);
    prob *= ((n - k) / (k + 1)) * (p / (1 - p));
  }
  return out;
}

/**
 * The data of every chart of the statistical exploration. `decimal` is
 * the decimal separator of the labels; the axis names of the heatmaps come
 * from the texts. What the drawing does not need (samples, pairs, bits,
 * typos, pValue) is for the words of the guides.
 */
function chartData(s, { decimal = '.', axes = {} } = {}) {
  const bits = (b) => ({ values: b.fractions, expected: 0.5, labels: indexLabels(b.bits), max: 1, decimal, samples: b.N });
  return {
    words: { values: s.bip39.words.counts, expected: s.bip39.words.test.N / 2048, labels: indexLabels(2048), decimal, samples: s.samples.mnemonics, pValue: s.bip39.words.test.pValue },
    nibble: { values: s.bip39.checksumNibble.counts, expected: s.bip39.checksumNibble.test.N / 16, labels: indexLabels(16), allLabels: true, decimal, samples: s.samples.mnemonics, typos: s.bip39.wordTypos },
    seedBits: bits(s.seed.bits),
    seedDistances: distanceChart(s.seed.avalanche, decimal),
    keyBits: bits(s.bip32.bits),
    siblings: distanceChart(s.bip32.siblings, decimal),
    correlation: { values: correlationBlocks(s.bip32.correlation, s.bip32.bits.N), range: 4, rowLabel: axes.indexBits || '', colLabel: axes.keyBits || '', decimal },
    xBits: bits(s.secp256k1.bitsX),
    yBits: bits(s.secp256k1.bitsY),
    pointDistances: distanceChart(s.secp256k1.avalanche, decimal),
    addressBits: bits(s.keccak.addressBits),
    firstHex: { values: s.keccak.firstHex.counts, expected: s.keccak.firstHex.test.N / 16, labels: '0123456789abcdef'.split(''), allLabels: true, decimal, samples: s.keccak.firstHex.test.N },
    keccakDistances: distanceChart(s.keccak.avalanche, decimal),
    sac: { values: s.keccak.avalanche.blocks, range: 4, rowLabel: axes.inputBits || '', colLabel: axes.outputBits || '', decimal },
    letters: { values: s.eip55.letters.counts, expected: binomialExpected(40, 6 / 16, s.eip55.letters.test.N), labels: indexLabels(41), allLabels: true, decimal, samples: s.eip55.letters.test.N, typos: s.eip55.typos },
  };
}

/**
 * The legend of a bar chart of chartData: the bars and the dashed
 * expectation, each a button that hides its part of the drawing (`hidden`
 * of the data: 'bars', 'expected'). `labels` are the two words of the texts.
 */
const barLegend = (labels) => [
  { label: labels[0], paletteKey: 'bars', box: true, parts: ['bars'] },
  { label: labels[1], paletteKey: 'reference', dashed: true, parts: ['expected'] },
];

/**
 * What the label over each chart of chartData says for the bar or the cell
 * under the pointer (attachPointerLabel), from the same statistics and
 * chart data. P is the `tips` part of the texts. A bar may stand for
 * several values when the chart has more of them than pixels (the 2048
 * words): then the label gives the range.
 */
function chartTips(s, data, P) {
  const sum = (list, from, to) => list.slice(from, to).reduce((a, b) => a + b, 0);
  const words = s.bip39.words.counts;
  // `hidden`: the parts hidden from the legend; a hidden expectation is left out of the label
  const expect = (hidden, value) => (hidden.includes('expected') ? null : value);
  const bit = (b, what) => ({ from }, hidden = []) => P.bit(what, from, b.fractions[from], b.z[from], !hidden.includes('expected'));
  // classes of `width` distances from `lo`; the first and the last also hold anything beyond the range
  const distances = (chart, d) => ({ from, to }, hidden = []) => {
    const first = chart.lo + from * chart.width;
    const last = Math.min(d.n, chart.lo + to * chart.width - 1);
    return P.distances(from === 0 && chart.lo > 0 ? null : first, to === chart.values.length && chart.hi < d.n ? null : last, sum(chart.values, from, to), expect(hidden, sum(chart.expected, from, to)));
  };
  return {
    words: ({ from, to }, hidden = []) => {
      if (to - from === 1) return P.word(from, hw.WORDLIST[from], words[from], expect(hidden, data.words.expected));
      const part = words.slice(from, to);
      return P.words(from, to - 1, hw.WORDLIST[from], hw.WORDLIST[to - 1], Math.min(...part), Math.max(...part));
    },
    nibble: ({ from }, hidden = []) => P.nibble(from, s.bip39.checksumNibble.counts[from], expect(hidden, data.nibble.expected)),
    seedBits: bit(s.seed.bits, P.of.seed),
    seedDistances: distances(data.seedDistances, s.seed.avalanche),
    keyBits: bit(s.bip32.bits, P.of.key),
    siblings: distances(data.siblings, s.bip32.siblings),
    correlation: ({ row, col }) => P.indexKey(row, col * CORRELATION_BLOCK, Math.min(255, (col + 1) * CORRELATION_BLOCK - 1), data.correlation.values[row][col]),
    xBits: bit(s.secp256k1.bitsX, P.of.x),
    yBits: bit(s.secp256k1.bitsY, P.of.y),
    pointDistances: distances(data.pointDistances, s.secp256k1.avalanche),
    addressBits: bit(s.keccak.addressBits, P.of.address),
    firstHex: ({ from }, hidden = []) => P.firstHex('0123456789abcdef'[from], s.keccak.firstHex.counts[from], expect(hidden, data.firstHex.expected)),
    keccakDistances: distances(data.keccakDistances, s.keccak.avalanche),
    sac: ({ row, col }) => P.sacBlock(16 * row, 16 * row + 15, 8 * col, 8 * col + 7, data.sac.values[row][col]),
    letters: ({ from }, hidden = []) => P.letters(from, s.eip55.letters.counts[from], expect(hidden, data.letters.expected[from])),
  };
}

// --- Drawing many charts without freezing the page ---------------------------

const frameJobs = [];
let frameRequested = false;

function runFrameJobs() {
  const start = Date.now();
  while (frameJobs.length && Date.now() - start < 8) frameJobs.shift()();
  frameRequested = frameJobs.length > 0;
  if (frameRequested) requestAnimationFrame(runFrameJobs);
}

/**
 * Runs drawing work a few milliseconds per frame: a page with twenty charts
 * would otherwise draw them all in one long task, and on a slow phone the
 * page would stop responding for a moment.
 */
function scheduleFrameJob(job) {
  frameJobs.push(job);
  if (!frameRequested) {
    frameRequested = true;
    requestAnimationFrame(runFrameJobs);
  }
}

return { SECTIONS, tocEntries, MNEMONIC_MAX_LENGTH, PASSPHRASE_MAX_LENGTH, PATH_MAX_LENGTH, ADDRESS_MAX_LENGTH, INDEX_MAX_LENGTH, INDEX_MAX, PRESETS, DEFAULT_INPUTS, parseIndex, parsePathInput, readInputs, appliedInput, inputKind, inputBadge, suggestWords, WORD_ROWS_MAX, wordRows, bitGroups, entropyHash, shortHex, flowNodes, levelRows, parentPath, recoverParentKey, leakDemo, bip44Levels, COMPARISON_ACCOUNTS, presetComparison, testAccount, curveParameters, curveChecks, hashParts, emptyDigests, wrongCasePositions, checkTypedAddress, walletOf, ownSentence, passphraseEffect, ownAccount, vectorGroups, STAT_SECTIONS, statTests, testSummary, addressesWithAtMost, CORRELATION_BLOCK, coinsApart, chartData, barLegend, chartTips, scheduleFrameJob };
})();

var guides$ = (function () {
'use strict';

// src/pages/statistics/hw2/guides.js
// Le guide dei grafici dell'Homework #1 - Exercise 2, per chi non conosce la
// statistica ne' i portafogli di criptovalute: sotto ogni grafico la domanda a
// cui risponde, e in pochi passi la risposta, con parole di tutti i giorni e
// qualcosa da fare con le proprie mani. Le parole con cui si scrivono sono in
// chartkit/kitSteps.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma. I grafici
// mostrano tanti casi estratti una volta per tutte; dove si puo', un segno ci
// mette sopra il caso di chi legge: la frase che estrae, la parola che
// aggiunge, il conto che sceglie (i campi della sezione 1.1, letti da view.js).
const hw = Homework2;
const view = view$;
const { join } = kitRecipes$;
const { axis, find, guide, here, light, look, move, moved, pick, point, sketch, so } = kitSteps$;

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

const ONES = ['quanto spesso è 1', 'how often it is 1'];
const PAIRS = ['quante coppie', 'how many pairs'];
const ADDRESSES = ['quanti indirizzi', 'how many addresses'];
const A_COIN = ['La linea tratteggiata è una moneta: 1 la metà delle volte, 0 l\'altra metà.', 'The dashed line is a coin: 1 half of the time, 0 the other half.'];
const BY_LOT = ['I trattini sono quello che farebbe il caso: due file di cifre tirate a sorte, confrontate una per una.', 'The dashes are what chance would do: two rows of digits drawn by lot, compared one by one.'];
const differing = ({ data }) => [`quante cifre diverse, su ${data.bits}`, `how many digits differ, of ${data.bits}`];
/** When section 1.1 holds something that is not a phrase or an account. */
const NOT_VALID = ['Nei campi della sezione 1.1 qualcosa non va: riportateli ai valori iniziali.', 'Something is wrong in the fields of section 1.1: put the starting values back.'];

/** Where the middle of the bar that counts a distance is. */
const placeOf = ({ lo, width }, distance) => (Math.floor((distance - lo) / width) + 0.5);

// ---------------------------------------------------------------------------
// Passi che tornano
// ---------------------------------------------------------------------------

/** The phrase drawn at random with the button of section 1.1: `marks` and `after` say what of it the chart shows; `has`, what it must have. */
const yourPhrase = (text, { marks, after, has = (own) => !!own }) =>
  move('phrase', (p, c, start) => p.mnemonic !== start.mnemonic && has(c.own), text, {
    own: view.ownSentence,
    marks: (c) => (has(c.own) ? marks(c) : []),
    after: (c) => (has(c.own) ? after(c) : NOT_VALID),
  });

/** The account chosen in section 1.1, with a mark where it falls: place(data, own). */
const yourAccount = (text, { place, after }) =>
  move('indexText', moved('indexText'), text, {
    when: ({ params }) => view.ownAccount(params) !== null,
    own: view.ownAccount,
    marks: ({ data, own }) => (own ? [here(place(data, own), ['il vostro', 'yours'])] : []),
    after: (c) => (c.own ? after(c) : NOT_VALID),
  });

/** The digits furthest from half and half: where they are, how many ones each digit has, and how often chance alone takes at least one that far. */
function furthest({ data: { values, samples } }) {
  const ones = values.map((share) => Math.round(share * samples));
  const apart = ones.map((n) => Math.abs(2 * n - samples));
  const most = Math.max(...apart);
  return { places: apart.flatMap((v, index) => (v === most ? [{ index }] : [])), ones, chance: 1 - (1 - view.coinsApart(samples, most)) ** values.length };
}
/** The digit furthest from half, to find; `what` is what the digits belong to. */
const oddOneOut = (what) =>
  find((c) => furthest(c).places, {
    quiet: true,
    text: join(A_COIN, ['Trovate la cifra che ne è più lontana: passate sopra le barre, o toccatele.', 'Find the digit furthest from it: move over the bars, or tap them.']),
    after(c) {
      const { ones, chance } = furthest(c);
      const { samples, values } = c.data;
      const n = ones[c.found.index];
      return [`È 1 in ${n} ${what[0]} su ${samples}. Con ${values.length} cifre può capitare: il caso, da solo, ne porta almeno una così lontano ${c.F.often(chance)}.`, `It is 1 in ${n} ${what[1]} out of ${samples}. With ${values.length} digits it can happen: chance alone takes at least one this far ${c.F.often(chance)}.`];
    },
  });

/** The strongest cell of a map: where it is, among how many, and how often chance alone makes at least one as strong. */
function strongest({ data: { values } }) {
  const cells = values.flatMap((row, r) => Array.from(row, (z, c) => ({ z: Math.abs(z ?? 0), x: c + 0.5, y: values.length - r - 0.5 })));
  const top = cells.reduce((a, b) => (b.z > a.z ? b : a));
  return { x: top.x, y: top.y, among: cells.length, chance: 1 - (1 - hw.twoSidedNormalTail(top.z)) ** cells.length };
}
const strongestCell = find(strongest, {
  quiet: true,
  text: ['Trovate la casella più colorata: passateci sopra, o toccatela.', 'Find the most coloured cell: move over it, or tap it.'],
  after(c) {
    const { among, chance } = strongest(c);
    return [`È la più forte di ${c.F.int(among)}. Sembra che voglia dire qualcosa, ma il caso, da solo, ne fa almeno una così forte ${c.F.often(chance)}.`, `It is the strongest of ${c.F.int(among)}. It seems to mean something, but chance alone makes at least one this strong ${c.F.often(chance)}.`];
  },
});

// ---------------------------------------------------------------------------
// 3.1 La frase: le parole e il controllo
// ---------------------------------------------------------------------------

const HOW_MANY_PHRASES = ['Sono 2^128, un numero di 39 cifre. Un computer che ne provasse un miliardo al secondo, dall\'inizio dell\'universo a oggi ne avrebbe provata meno di una su un miliardo.', 'There are 2^128 of them, a number with 39 digits. A computer trying a billion a second, from the beginning of the universe until today, would have tried fewer than one in a billion.'];
const words = guide(
  ['Certe parole sono più facili da indovinare?', 'Are some words easier to guess?'],
  look(({ data, F }) => [`Un portafoglio di criptovalute si apre con 12 parole, estratte a sorte da una lista di ${F.int(data.values.length)}. Qui le frasi estratte sono ${F.int(data.samples)}: ogni barra conta quante volte è uscita una parola.`, `A cryptocurrency wallet opens with 12 words, drawn by lot from a list of ${F.int(data.values.length)}. Here ${F.int(data.samples)} phrases were drawn: each bar counts how often one word came up.`], { x: ['le parole, dalla A alla Z', 'the words, from A to Z'], y: ['quante volte è uscita', 'how often it came up'] }),
  find('max', {
    quiet: true,
    text: ['Quale parola è uscita più spesso? Trovate la barra più alta: passateci sopra, o toccatela.', 'Which word came up most often? Find the tallest bar: move over it, or tap it.'],
    after({ data, F, found }) {
      const [word, n, usual, never] = [hw.WORDLIST[found.index], data.values[found.index], F.int(data.expected), data.values.filter((v) => v === 0).length];
      return [`"${word}", ${n} volte, quando la media è circa ${usual}; altre ${never} parole non sono mai uscite. Con una lista così lunga è normale: il caso, da solo, fa differenze almeno così grandi ${F.often(data.pValue)}.`, `"${word}", ${n} times, when the average is about ${usual}; another ${never} words never came up. With such a long list that is normal: chance alone makes differences at least this large ${F.often(data.pValue)}.`];
    },
  }),
  yourPhrase(['Ora estraete voi una frase: i cerchi mostrano dove sono le sue parole nella lista, che è in ordine alfabetico.', 'Now draw a phrase yourself: the rings show where its words are in the list, which is in alphabetical order.'], {
    marks: ({ own, data }) => own.indices.map((i) => point(i + 0.5, data.values[i])),
    after({ own }) {
      const [a, z] = [Math.min, Math.max].map((end) => hw.WORDLIST[end(...own.indices)]);
      return [`Vanno da "${a}" a "${z}". Estraete ancora: ne escono altre, sparse per tutta la lista.`, `They go from "${a}" to "${z}". Draw again: others come up, scattered all over the list.`];
    },
  }),
  pick(['Quante frasi diverse di 12 parole si possono estrarre?', 'How many different phrases of 12 words can be drawn?'], [
    [['Qualche milione', 'A few million'], false, HOW_MANY_PHRASES],
    [['Quante sono le persone sulla Terra', 'As many as the people on Earth'], false, HOW_MANY_PHRASES],
    [['Più dei granelli di sabbia della Terra', 'More than the grains of sand on Earth'], true, HOW_MANY_PHRASES],
  ]),
  so(['No: le differenze fra le barre sono quelle del caso, e chi vuole rubare non sa da dove cominciare. Ma deve essere il caso a scegliere: le parole pensate da una persona si indovinano molto prima.', 'No: the differences between the bars are those of chance, and a thief does not know where to start. But chance must do the choosing: words thought up by a person are guessed much sooner.']),
);

const BY_LUCK = ({ data: { typos }, F }) => [`I numeri possibili sono 16: una frase sbagliata ha quello giusto solo per fortuna. In ${F.int(typos.trials)} prove è successo ${F.int(typos.successes)} volte, circa 1 ogni ${F.int(typos.trials / typos.successes)}.`, `There are 16 possible numbers: a wrong phrase has the right one only by luck. In ${F.int(typos.trials)} trials it happened ${F.int(typos.successes)} times, about 1 in every ${F.int(typos.trials / typos.successes)}.`];
const checksum = guide(
  ['Come si accorge una frase di un errore?', 'How does a phrase notice a mistake?'],
  look(({ data, F }) => [`In fondo a ogni frase c'è un controllo: un numero da 0 a 15, calcolato da tutto il resto. Ogni barra conta quante delle ${F.int(data.samples)} frasi hanno quel numero.`, `At the end of every phrase there is a check: a number from 0 to 15, worked out from all the rest. Each bar counts how many of the ${F.int(data.samples)} phrases have that number.`], { x: ['il controllo, da 0 a 15', 'the check, from 0 to 15'], y: ['quante frasi', 'how many phrases'] }),
  light('expected', ({ data, F }) => [`Nessun numero è preferito: ne toccano circa ${F.int(data.expected)} a ognuno, la linea tratteggiata. Il resto lo fa il caso.`, `No number is preferred: about ${F.int(data.expected)} for each, the dashed line. Chance does the rest.`]),
  yourPhrase(['Estraete una frase: il segno mostra quanto vale il suo controllo.', 'Draw a phrase: the mark shows the value of its check.'], {
    has: (own) => !!own && own.check !== null,
    marks: ({ own }) => [here(own.check + 0.5, ['la vostra frase', 'your phrase'])],
    after: ({ own }) => [`Vale ${own.check}. Cambiando anche una parola sola il conto andrebbe rifatto, e quasi sempre darebbe un altro numero.`, `It is ${own.check}. Change even one word and the sum must be done again: it would nearly always give another number.`],
  }),
  pick(['Qualcuno scrive una parola al posto di un\'altra. Ogni quanto il controllo non se ne accorge?', 'Somebody writes one word instead of another. How often does the check miss it?'], [
    [['Mai', 'Never'], false, BY_LUCK],
    [['1 volta su 16', '1 time in 16'], true, BY_LUCK],
    [['1 volta su 2', '1 time in 2'], false, BY_LUCK],
  ]),
  so(['Rifacendo il conto: se il numero non torna, da qualche parte c\'è un errore. Ferma 15 sbagli su 16. Con 24 parole il controllo è più lungo, e ne sfugge solo 1 su 256.', 'By doing the sum again: if the number does not match, there is a mistake somewhere. It stops 15 out of 16. With 24 words the check is longer, and only 1 in 256 slips through.']),
);

// ---------------------------------------------------------------------------
// 3.2 Il numero segreto
// ---------------------------------------------------------------------------

/** So many times more tosses, and how many times smaller the differences become. */
const MORE = 10;
const MORE_TOSSES = ({ F }) => [`Ogni cifra è come una moneta: più la si lancia, più le teste si avvicinano alla metà. Con ${MORE} volte tanti lanci, le differenze diventano circa ${F.int(Math.sqrt(MORE))} volte più piccole.`, `Every digit is like a coin: the more it is tossed, the closer the heads get to half. With ${MORE} times as many tosses, the differences become about ${F.int(Math.sqrt(MORE))} times smaller.`];
const seedBits = guide(
  ['Il numero segreto sembra tirato a sorte?', 'Does the secret number look drawn by lot?'],
  look(({ data }) => [`Dalle 12 parole il computer calcola il numero segreto del portafoglio: una fila di ${data.values.length} cifre, ognuna 0 o 1. Ogni barra dice quanto spesso una cifra è stata 1, in ${data.samples} numeri segreti diversi.`, `From the 12 words the computer works out the secret number of the wallet: a row of ${data.values.length} digits, each 0 or 1. Each bar says how often one digit was 1, in ${data.samples} different secret numbers.`], { x: ['le cifre del numero segreto', 'the digits of the secret number'], y: ONES }),
  oddOneOut(['numeri', 'numbers']),
  pick(({ data, F }) => [`Con ${F.int(MORE * data.samples)} numeri segreti invece di ${data.samples}, come diventerebbero le barre?`, `With ${F.int(MORE * data.samples)} secret numbers instead of ${data.samples}, what would the bars become?`], [
    [['Più vicine alla metà', 'Closer to half'], true, MORE_TOSSES],
    [['Più diverse fra loro', 'More different from one another'], false, MORE_TOSSES],
    [['Uguali a queste', 'Just like these'], false, MORE_TOSSES],
  ]),
  so(['Sì: cifra per cifra è come una fila di monete. Eppure non è a sorte: dalle stesse parole esce sempre lo stesso numero, e per questo basta la frase per ritrovare il portafoglio.', 'Yes: digit by digit it is like a row of coins. Yet it is not by lot: the same words always give the same number, and that is why the phrase is enough to get the wallet back.']),
);

const HALF_OF_THEM = ({ data, F }) => [`Circa ${F.int(data.bits / 2)}, come fra due numeri che non c'entrano niente. Se cambiassero quasi tutte, basterebbe scambiare 0 e 1 per tornare indietro.`, `About ${F.int(data.bits / 2)}, as between two numbers that have nothing to do with each other. If nearly all of them changed, swapping 0 and 1 would be enough to go back.`];
const seedDistances = guide(
  ['Una frase quasi uguale dà un segreto quasi uguale?', 'Does nearly the same phrase give nearly the same secret?'],
  pick(({ data }) => [`Due frasi sono quasi uguali. Delle ${data.bits} cifre dei loro numeri segreti, quante saranno diverse?`, `Two phrases are nearly the same. Of the ${data.bits} digits of their secret numbers, how many will differ?`], [
    [['Due o tre', 'Two or three'], false, HALF_OF_THEM],
    [['Circa la metà', 'About half'], true, HALF_OF_THEM],
    [['Quasi tutte', 'Nearly all of them'], false, HALF_OF_THEM],
  ], { hide: ['bars', 'expected'], marks: [axis('x', differing), axis('y', PAIRS)] }),
  look(({ data }) => [`Le coppie di frasi quasi uguali provate sono ${data.pairs}. In basso c'è in quante cifre sono diversi i due numeri segreti, e ogni barra conta le coppie a cui è successo.`, `The pairs of nearly equal phrases tried are ${data.pairs}. Along the bottom is how many digits of the two secret numbers differ, and each bar counts the pairs it happened to.`], { x: differing, y: PAIRS }),
  light('expected', BY_LOT),
  move('passphrase', (p, c, start) => p.passphrase !== start.passphrase && c.own !== null, ['Provate con la vostra: aggiungete alla frase una parola in più, o una lettera sola. Il segno mostra quante cifre cambiano.', 'Try with yours: add one more word to the phrase, or just one letter. The mark shows how many digits change.'], {
    when: ({ params }) => view.ownSentence(params) !== null,
    own: view.passphraseEffect,
    marks: ({ data, own }) => (own === null ? [] : [here(placeOf(data, own), ['la vostra', 'yours'])]),
    after: ({ data, own }) => (own === null ? ['Ora non c\'è niente in più: scrivete qualcosa.', 'Nothing is added now: write something.'] : [`Sono cambiate ${own} cifre su ${data.bits}. Scrivete un'altra lettera: il numero si rimescola da capo.`, `${own} digits out of ${data.bits} changed. Write another letter: the number is shuffled all over again.`]),
  }),
  so(['No: basta una lettera, e il segreto è tutto un altro. Chi prova a indovinarlo non sa mai se si sta avvicinando: nessuno gli dice "acqua" o "fuoco".', 'No: one letter is enough, and the secret is a completely different one. Whoever tries to guess it never knows whether they are getting close: nobody tells them "cold" or "hot".']),
);

// ---------------------------------------------------------------------------
// 3.3 Le chiavi dei conti
// ---------------------------------------------------------------------------

const ANOTHER_PIECE = ['Le chiavi sembrano tirate a sorte, ognuna per conto suo. Per passare dall\'una all\'altra serve un altro pezzo del segreto, che di solito resta nel portafoglio.', 'The keys look drawn by lot, each on its own. Going from one to the next takes another piece of the secret, which usually stays in the wallet.'];
const keyBits = guide(
  ['Quante chiavi possono uscire da un solo segreto?', 'How many keys can come out of one secret?'],
  look(({ data }) => [`Ogni conto del portafoglio ha la sua chiave, calcolata dal numero segreto: qui i conti sono ${data.samples}. Una chiave è una fila di ${data.values.length} cifre, e ogni barra dice quanto spesso una cifra è 1.`, `Every account of the wallet has its own key, worked out from the secret number: here there are ${data.samples} accounts. A key is a row of ${data.values.length} digits, and each bar says how often one digit is 1.`], { x: ['le cifre della chiave', 'the digits of the key'], y: ONES }),
  light('expected', ({ data }) => [`La linea è una moneta, metà e metà. Le barre le stanno più vicine che nel grafico dei numeri segreti: quelli erano ${hw.SAMPLES.seeds}, le chiavi sono ${data.samples}.`, `The line is a coin, half and half. The bars stay closer to it than in the chart of the secret numbers: there were ${hw.SAMPLES.seeds} of those, and there are ${data.samples} keys.`]),
  pick(['Chi ruba la chiave di un conto può calcolare quella del conto dopo?', 'Can whoever steals the key of one account work out the next one?'], [
    [['Sì, basta aggiungere 1', 'Yes, just add 1'], false, ANOTHER_PIECE],
    [['No, se ha solo quella chiave', 'No, with that key alone'], true, ANOTHER_PIECE],
    [['Sì, provandole tutte', 'Yes, by trying them all'], false, ANOTHER_PIECE],
  ]),
  so(['Più di 2 miliardi, e nessuna assomiglia a un\'altra. Basta conservare la frase: tutte le chiavi si ricalcolano da lì.', 'More than 2 billion, and none looks like another. Keeping the phrase is enough: all the keys can be worked out again from it.']),
);

const neighbours = guide(
  ['Due conti vicini hanno chiavi vicine?', 'Do neighbouring accounts have neighbouring keys?'],
  look(({ data }) => [`Conto 0 e conto 1, conto 1 e conto 2, e così via: ${data.pairs} coppie di conti vicini. In basso c'è in quante cifre sono diverse le loro due chiavi, e ogni barra conta le coppie a cui succede.`, `Account 0 and account 1, account 1 and account 2, and so on: ${data.pairs} pairs of neighbouring accounts. Along the bottom is how many digits of their two keys differ, and each bar counts the pairs it happens to.`], { x: differing, y: PAIRS }),
  light('expected', BY_LOT),
  yourAccount(['Scegliete un conto del vostro portafoglio: il segno mostra quanto la sua chiave è diversa da quella del conto dopo.', 'Choose an account of your wallet: the mark shows how different its key is from that of the next account.'], {
    place: (data, own) => placeOf(data, own.toNext),
    after: ({ data, own }) => [`Conto ${own.index} e conto ${own.index + 1}: ${own.toNext} cifre diverse su ${data.bits}, circa la metà, come fra due chiavi qualsiasi.`, `Account ${own.index} and account ${own.index + 1}: ${own.toNext} digits out of ${data.bits} differ, about half, as between any two keys.`],
  }),
  so(['No: numeri di conto uno dopo l\'altro, chiavi che non hanno niente in comune. Sapere che un conto è il numero 7 non dice niente della sua chiave.', 'No: account numbers one after the other, keys with nothing in common. Knowing that an account is number 7 says nothing about its key.']),
);

const A_STRIPE = ['Comanderebbe in tutte le colonne: una striscia da un lato all\'altro. Qui invece i colori sono sparsi, come la neve di un televisore senza segnale.', 'It would rule in every column: a stripe from one side to the other. Here instead the colours are scattered, like the snow of a television with no signal.'];
const hiddenLink = guide(
  ['Una mappa può scoprire un legame nascosto?', 'Can a map reveal a hidden link?'],
  look(['Ogni riga è una cifra del numero del conto, ogni colonna otto cifre della sua chiave. Il colore dice se vanno insieme: rosso se sono d\'accordo, blu se fanno il contrario, nessun colore se si ignorano.', 'Each row is a digit of the account number, each column eight digits of its key. The colour says whether they go together: red if they agree, blue if they do the opposite, no colour if they ignore each other.']),
  strongestCell,
  pick(['Se una cifra del numero decidesse davvero la chiave, che cosa si vedrebbe?', 'If a digit of the number really decided the key, what would you see?'], [
    [['Una casella sola molto forte', 'A single very strong cell'], false, A_STRIPE],
    [['Una riga tutta colorata', 'A whole row full of colour'], true, A_STRIPE],
    [['Niente di diverso', 'Nothing different'], false, A_STRIPE],
  ]),
  so(['Sì: se c\'è, salta all\'occhio come una riga o una colonna. Qui non ce n\'è nessuno: il numero di un conto non fa intuire nemmeno una cifra della sua chiave.', 'Yes: if there is one, it stands out as a row or a column. Here there is none: the number of an account does not hint at a single digit of its key.']),
);

// ---------------------------------------------------------------------------
// 3.4 I punti sulla curva
// ---------------------------------------------------------------------------

const MANY_JUMPS = ['Si parte sempre dallo stesso punto e si salta lungo la curva tante volte quante dice la chiave, un numero di quasi 80 cifre. Dove si arriva non si indovina: bisogna fare il conto.', 'It always starts from the same point and jumps along the curve as many times as the key says, a number with nearly 80 digits. Where it lands cannot be guessed: the sum must be done.'];
const across = guide(
  ['Un punto di una curva può sembrare scelto a caso?', 'Can a point of a curve look chosen by chance?'],
  look(({ data }) => [`La chiave segreta porta a un punto su una curva: quel punto è la chiave pubblica, che si può mostrare a tutti. Qui ci sono le ${data.values.length} cifre della sua posizione in orizzontale, per ${data.samples} chiavi.`, `The secret key leads to a point on a curve: that point is the public key, which anybody may see. Here are the ${data.values.length} digits of its place across, for ${data.samples} keys.`], { x: ['le cifre della posizione', 'the digits of the place'], y: ONES }),
  oddOneOut(['chiavi', 'keys']),
  pick(['La curva segue una formula precisa. Come mai i suoi punti sembrano a caso?', 'The curve follows a precise formula. How come its points look random?'], [
    [['La formula cambia ogni volta', 'The formula changes every time'], false, MANY_JUMPS],
    [['Il computer aggiunge un po\' di rumore', 'The computer adds some noise'], false, MANY_JUMPS],
    [['La chiave fa fare un numero enorme di salti', 'The key makes a huge number of jumps'], true, MANY_JUMPS],
  ]),
  so(['Sì: cifra per cifra è come lanciare monete. Andare dalla chiave al punto è un attimo; tornare indietro, dal punto alla chiave, nessuno sa farlo in tempo utile.', 'Yes: digit by digit it is like tossing coins. Going from the key to the point takes a moment; going back, from the point to the key, nobody can do in any useful time.']),
);

const ODD_OR_EVEN = ['Basta dire se è pari o dispari. Tutto il resto si ricalcola con la formula della curva.', 'Saying whether it is even or odd is enough. All the rest can be worked out with the formula of the curve.'];
const up = guide(
  ['Perché di un punto basta scrivere metà?', 'Why is it enough to write half of a point?'],
  look(({ data }) => [`Un punto ha una posizione in orizzontale e una in verticale. Queste sono le ${data.values.length} cifre di quella verticale, per le stesse ${data.samples} chiavi: anche loro sono 1 circa metà delle volte.`, `A point has a place across and a height. These are the ${data.values.length} digits of the height, for the same ${data.samples} keys: they too are 1 about half of the time.`], { x: ['le cifre dell\'altezza', 'the digits of the height'], y: ONES }),
  find('last', {
    quiet: true,
    text: ['Andate all\'ultima cifra, la barra più a destra: passateci sopra, o toccatela.', 'Go to the last digit, the bar furthest to the right: move over it, or tap it.'],
    after({ data, found }) {
      const odd = Math.round(data.values[found.index] * data.samples);
      return [`Dice se il numero è pari (0) o dispari (1). Qui è dispari ${odd} volte su ${data.samples}, come in un testa o croce.`, `It says whether the number is even (0) or odd (1). Here it is odd ${odd} times out of ${data.samples}, as in heads or tails.`];
    },
  }),
  pick(['Per ogni posizione in orizzontale ci sono solo due altezze, una pari e una dispari. Quante cifre servono per dire quale delle due?', 'For each place across there are only two heights, one even and one odd. How many digits does it take to say which of the two?'], [
    [({ data }) => [`Tutte e ${data.values.length}`, `All ${data.values.length}`], false, ODD_OR_EVEN],
    [['Una sola', 'Just one'], true, ODD_OR_EVEN],
    [({ data }) => [`La metà, ${data.values.length / 2}`, `Half of them, ${data.values.length / 2}`], false, ODD_OR_EVEN],
  ]),
  so(['Perché l\'altra metà si ricava. Si scrive la posizione in orizzontale e si aggiunge solo "pari" o "dispari": così una chiave pubblica passa da 65 byte a 33.', 'Because the other half can be worked out. One writes the place across and adds only "even" or "odd": that is how a public key goes from 65 bytes to 33.']),
);

const ANY_OTHER = ['Sembra un tentativo come un altro: niente dice che mancava una cifra sola.', 'It looks like any other attempt: nothing says that only one digit was wrong.'];
/** The first bar that is not empty, and the middle of what it counts. */
const closest = ({ data: { values, lo, width } }) => {
  const index = values.findIndex((v) => v > 0);
  return { index, distance: lo + index * width + (width - 1) / 2 };
};
const nearlyRight = guide(
  ['Con una chiave quasi giusta si arriva vicino?', 'Does a nearly right key get you close?'],
  look(({ data }) => [`Qui ci sono ${data.pairs} coppie di chiavi segrete diverse in una cifra sola. In basso c'è in quante cifre sono diverse le loro chiavi pubbliche, e ogni barra conta le coppie a cui succede.`, `Here are ${data.pairs} pairs of secret keys that differ in a single digit. Along the bottom is how many digits of their public keys differ, and each bar counts the pairs it happens to.`], { x: differing, y: PAIRS }),
  light('expected', BY_LOT),
  find((c) => ({ index: closest(c).index }), {
    quiet: true,
    text: ['Trovate le due chiavi pubbliche più simili: la prima barra da sinistra che non è vuota.', 'Find the two most similar public keys: the first bar from the left that is not empty.'],
    after: (c) => [`Anche loro sono diverse in circa ${c.F.int(closest(c).distance)} cifre su ${c.data.bits}. Di chiavi pubbliche quasi uguali non ce n'è nemmeno una coppia.`, `Even they differ in about ${c.F.int(closest(c).distance)} digits out of ${c.data.bits}. There is not a single pair of nearly equal public keys.`],
  }),
  pick(['Cercate una chiave, e ne provate una giusta in tutte le cifre tranne una. Che cosa vedete?', 'You are looking for a key, and try one with every digit right but one. What do you see?'], [
    [['Una chiave pubblica quasi uguale', 'A nearly equal public key'], false, ANY_OTHER],
    [['Una chiave pubblica che non c\'entra niente', 'A public key that has nothing to do with it'], true, ANY_OTHER],
    [['Un avviso: una cifra è sbagliata', 'A warning: one digit is wrong'], false, ANY_OTHER],
  ]),
  so(['No: o è tutta giusta, o è come non averla. Una chiave non si trova una cifra alla volta, come si fa con il lucchetto di una valigia.', 'No: either it is all right, or it is as good as not having it. A key is not found one digit at a time, as one does with the padlock of a suitcase.']),
);

// ---------------------------------------------------------------------------
// 3.5 L'indirizzo e la funzione che lo mescola
// ---------------------------------------------------------------------------

const SO_MANY_KEYS = ['In media 2^96 chiavi per ogni indirizzo, un numero di 29 cifre. Eppure trovarne anche una sola è fuori dalla portata di qualunque computer.', 'On average 2^96 keys for each address, a number with 29 digits. Yet finding even one of them is beyond the reach of any computer.'];
const addressBits = guide(
  ['Da un indirizzo si può risalire alla chiave?', 'Can an address lead back to the key?'],
  look(({ data }) => [`L'indirizzo è quello che si dà a chi deve pagarvi. Nasce dalla chiave pubblica: se ne mescolano le cifre, e se ne tengono ${data.values.length}. Ogni barra dice quanto spesso una cifra è 1, in ${data.samples} indirizzi.`, `The address is what you give to whoever must pay you. It comes from the public key: its digits are mixed, and ${data.values.length} are kept. Each bar says how often one digit is 1, in ${data.samples} addresses.`], { x: ['le cifre dell\'indirizzo', 'the digits of the address'], y: ONES }),
  light('expected', join(A_COIN, ['Nessuna cifra lascia trasparire qualcosa della chiave.', 'No digit lets anything of the key show through.'])),
  pick(['Le chiavi possibili sono molte più degli indirizzi. Quante portano allo stesso indirizzo?', 'There are many more possible keys than addresses. How many lead to the same address?'], [
    [['Una sola', 'Only one'], false, SO_MANY_KEYS],
    [['Due o tre', 'Two or three'], false, SO_MANY_KEYS],
    [['Un numero enorme', 'A huge number'], true, SO_MANY_KEYS],
  ]),
  so(['No: le cifre sono state mescolate, e una parte è stata buttata via. Per questo un indirizzo si può dare a chiunque: serve a pagarvi, non a prendervi i soldi.', 'No: the digits were mixed, and some were thrown away. That is why an address can be given to anybody: it is for paying you, not for taking your money.']),
);

const SYMBOLS = 16;
const EVERY_SYMBOL = ({ F }) => [`I simboli sono ${SYMBOLS}, e ognuno esce 1 volta su ${SYMBOLS}. Per scegliere i primi due servono ${SYMBOLS ** 2} prove, per i primi tre ${F.int(SYMBOLS ** 3)}: ogni simbolo in più costa ${SYMBOLS} volte tanto.`, `There are ${SYMBOLS} symbols, and each comes up 1 time in ${SYMBOLS}. Choosing the first two takes ${SYMBOLS ** 2} attempts, the first three ${F.int(SYMBOLS ** 3)}: every symbol more costs ${SYMBOLS} times as much.`];
const firstSymbol = guide(
  ['Si può scegliere come comincia un indirizzo?', 'Can you choose how an address begins?'],
  look(({ data }) => [`Un indirizzo si scrive con 40 simboli: le cifre da 0 a 9 e le lettere dalla a alla f. Ogni barra conta quanti dei ${data.samples} indirizzi cominciano con quel simbolo.`, `An address is written with 40 symbols: the digits from 0 to 9 and the letters from a to f. Each bar counts how many of the ${data.samples} addresses begin with that symbol.`], { x: ['il primo simbolo', 'the first symbol'], y: ADDRESSES }),
  light('expected', ({ data, F }) => [`Se nessun simbolo è preferito, ne toccano circa ${F.int(data.expected)} a ognuno: è la linea tratteggiata.`, `If no symbol is preferred, each gets about ${F.int(data.expected)}: that is the dashed line.`]),
  yourAccount(['Cambiate conto: il segno mostra con che simbolo comincia il suo indirizzo.', 'Change account: the mark shows the symbol its address begins with.'], {
    place: (data, own) => own.first + 0.5,
    after: ({ data, own }) => [`L'indirizzo del conto ${own.index} comincia con ${data.labels[own.first]}. Andate avanti: prima o poi esce quello che vi piace.`, `The address of account ${own.index} begins with ${data.labels[own.first]}. Go on: sooner or later the one you like comes up.`],
  }),
  pick(['Volete un simbolo preciso all\'inizio. Quanti conti dovete provare, in media?', 'You want one particular symbol at the beginning. How many accounts must you try, on average?'], [
    [['2', '2'], false, EVERY_SYMBOL],
    [[`${SYMBOLS}`, `${SYMBOLS}`], true, EVERY_SYMBOL],
    [['Migliaia', 'Thousands'], false, EVERY_SYMBOL],
  ]),
  so(['Sì, provando finché esce. Lo fa anche chi imbroglia, per imitare l\'inizio e la fine di un indirizzo che conoscete: prima di pagare va controllato tutto.', 'Yes, by trying until it comes up. Cheats do it too, to imitate the beginning and the end of an address you know: before paying, check all of it.']),
);

/** The smallest and the largest number of digits that changed: the edges of the first and of the last bar that are not empty. */
const extremes = ({ data: { values, lo, width } }) => {
  const full = values.flatMap((v, i) => (v > 0 ? [i] : []));
  return [lo + full[0] * width, lo + (full[full.length - 1] + 1) * width - 1];
};
const comma = guide(
  ['Basta una virgola a cambiare tutto?', 'Does one comma change everything?'],
  sketch('bars', ({ data }) => [`Un messaggio diventa un'impronta di ${data.bits} cifre. Se ne cambia una sola nel messaggio, nell'impronta ne cambia circa la metà: a volte un po' di più, a volte un po' di meno. Disegnate in quante prove ogni numero.`, `A message becomes a fingerprint of ${data.bits} digits. When just one digit of the message changes, about half of the fingerprint does: sometimes a little more, sometimes a little less. Draw how many trials give each number.`], {
    hide: ['expected'],
    marks: [axis('x', ({ data }) => [`quante cifre cambiano, su ${data.bits}`, `how many digits change, of ${data.bits}`]), axis('y', ['quante prove', 'how many trials'])],
  }),
  look((c) => {
    const [least, most] = extremes(c);
    return [`Le prove sono ${c.F.int(c.data.pairs)}. Quasi tutte stanno intorno a ${c.F.int(c.data.bits / 2)}, la metà: mai meno di ${least} cifre cambiate, mai più di ${most}.`, `There are ${c.F.int(c.data.pairs)} trials. Nearly all of them are around ${c.F.int(c.data.bits / 2)}, one half: never fewer than ${least} digits changed, never more than ${most}.`];
  }, { x: ['quante cifre cambiano', 'how many digits change'], y: ['quante prove', 'how many trials'] }),
  light('expected', join(BY_LOT, ['Le barre ci stanno sopra quasi perfettamente.', 'The bars sit on them almost perfectly.'])),
  so(['Sì: una virgola in più, e l\'impronta è tutta un\'altra. È così che si scopre se qualcuno ha ritoccato un documento: l\'impronta non torna più.', 'Yes: one more comma, and the fingerprint is a completely different one. That is how one finds out that a document was touched up: the fingerprint no longer matches.']),
);

const ALL_BLUE = ['Toccarlo non cambierebbe mai niente: tutta la riga sarebbe in blu pieno, e qualcuno potrebbe modificare quel pezzo di nascosto.', 'Touching it would never change anything: the whole row would be deep blue, and somebody could alter that piece unnoticed.'];
const everyPiece = guide(
  ['C\'è un pezzo del messaggio che conta di meno?', 'Does any piece of the message count less?'],
  look(['Le righe sono i pezzi del messaggio, le colonne quelli della sua impronta. Il colore dice se, toccando quel pezzo, l\'impronta lì cambia più della metà delle volte (rosso) o meno (blu).', 'The rows are the pieces of the message, the columns those of its fingerprint. The colour says whether, when that piece is touched, the fingerprint there changes more than half of the time (red) or less (blue).']),
  strongestCell,
  pick(['Se un pezzo del messaggio non contasse niente, come sarebbe la mappa?', 'If a piece of the message did not count at all, what would the map look like?'], [
    [['La sua riga tutta rossa', 'Its row all red'], false, ALL_BLUE],
    [['La sua riga tutta blu', 'Its row all blue'], true, ALL_BLUE],
    [['Uguale a questa', 'Just like this one'], false, ALL_BLUE],
  ]),
  so(['No: nella mappa non si vedono né righe né colonne, solo colori sparsi. Ogni pezzo conta quanto gli altri, e nessuno si può toccare di nascosto.', 'No: the map shows neither rows nor columns, only scattered colours. Every piece counts as much as the others, and none can be touched unnoticed.']),
);

// ---------------------------------------------------------------------------
// 3.6 Le maiuscole
// ---------------------------------------------------------------------------

/** The mean of what the bars count, when the bar i stands for the value i. */
const meanOf = ({ values }) => values.reduce((s, n, i) => s + n * i, 0) / values.reduce((s, n) => s + n, 0);
const letters = (n) => (n === 1 ? ['1 lettera', '1 letter'] : [`${n} lettere`, `${n} letters`]);
const ALL_OF_THEM = ['Un errore passa solo se tutte le maiuscole tornano per fortuna, e ognuna torna 1 volta su 2: con 8 lettere passa 1 errore su 256, con 20 circa 1 su un milione.', 'A mistake slips through only if all the capitals match by luck, and each matches 1 time in 2: with 8 letters 1 mistake in 256 slips through, with 20 about 1 in a million.'];
const capitals = guide(
  ['Perché in un indirizzo alcune lettere sono maiuscole?', 'Why are some letters of an address capitals?'],
  sketch('bars', ({ data }) => [`Dei 40 simboli di un indirizzo alcuni sono lettere, dalla a alla f. Disegnate voi: quanti dei ${data.samples} indirizzi ne avranno 5, quanti 15, quanti 25?`, `Of the 40 symbols of an address some are letters, from a to f. Draw it yourself: how many of the ${data.samples} addresses will have 5, how many 15, how many 25?`], {
    hide: ['expected'],
    marks: [axis('x', ['quante lettere ha', 'how many letters it has']), axis('y', ADDRESSES)],
  }),
  look(({ data, F }) => [`In media ne hanno ${F.int(meanOf(data))}. Ogni lettera può essere maiuscola o minuscola: lo decide un conto fatto sull'indirizzo stesso, quindi ogni lettera è un piccolo controllo.`, `On average they have ${F.int(meanOf(data))}. Every letter can be a capital or not: a sum done on the address itself decides, so every letter is a small check.`], { x: ['quante lettere ha', 'how many letters it has'], y: ADDRESSES }),
  yourAccount(['Cambiate conto: il segno mostra quante lettere ha il suo indirizzo.', 'Change account: the mark shows how many letters its address has.'], {
    place: (data, own) => own.letters + 0.5,
    after: ({ own }) => [`L'indirizzo del conto ${own.index} ha ${letters(own.letters)[0]}: altrettanti controlli.`, `The address of account ${own.index} has ${letters(own.letters)[1]}: as many checks.`],
  }),
  pick(['Quale indirizzo scopre meglio un errore di battitura?', 'Which address is better at catching a typing mistake?'], [
    [['Uno con 8 lettere', 'One with 8 letters'], false, ALL_OF_THEM],
    [['Uno con 20 lettere', 'One with 20 letters'], true, ALL_OF_THEM],
    [['Sono uguali', 'They are the same'], false, ALL_OF_THEM],
  ]),
  so(({ data: { typos }, F }) => [`Sono un controllo nascosto: se sbagliate un simbolo, maiuscole e minuscole non tornano più. In ${F.int(typos.trials)} errori di battitura ne sono passati ${F.int(typos.passed)}.`, `They are a hidden check: if you get one symbol wrong, capitals and small letters no longer match. Of ${F.int(typos.trials)} typing mistakes, ${F.int(typos.passed)} slipped through.`]),
);

/** The guides by chart. */
const GUIDES = Object.freeze({
  'bip39/words': words,
  'bip39/checksum': checksum,
  'seed/bits': seedBits,
  'seed/distances': seedDistances,
  'bip32/bits': keyBits,
  'bip32/siblings': neighbours,
  'bip32/correlation': hiddenLink,
  'secp256k1/x': across,
  'secp256k1/y': up,
  'secp256k1/distances': nearlyRight,
  'keccak/bits': addressBits,
  'keccak/first': firstSymbol,
  'keccak/distances': comma,
  'keccak/sac': everyPiece,
  'eip55/letters': capitals,
});

return { GUIDES };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw2/texts.js
// I testi dell'Homework #1 - Exercise 2 in italiano e in inglese. Li usano sia la pagina
// del sito sia il programma scaricabile, cosi' le due versioni dicono le
// stesse cose con le stesse parole. Ogni numero arriva dagli argomenti (la
// pipeline calcolata, i risultati dell'esplorazione) o dalle costanti della
// libreria: nessuna frase contiene un risultato scritto a mano.
const { EXPLORE_SEED, MAX_PATH_DEPTH, SAMPLES, SIGNIFICANCE, TEST_LABELS, chiSquarePValue } = Homework2;
const { CORRELATION_BLOCK, addressesWithAtMost } = view$;

/** Number formatting of one language: decimal separator and "not available" marker. */
function formatters(decimal, na) {
  const local = (s) => (decimal === '.' ? s : s.replace('.', decimal));
  const missing = (v) => v === null || v === undefined || Number.isNaN(v);
  return {
    na,
    decimal,
    num: (v, digits = 3) => (missing(v) ? na : local((Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits))),
    pval: (v) => (missing(v) ? na : v === 0 ? '0' : v < 0.001 ? local(v.toExponential(1)) : local(v.toFixed(3))),
    // an expected count: a decimal when it is large, two significant digits when it is small
    approx: (v) => {
      if (missing(v)) return na;
      if (v === 0) return '0';
      if (v >= 100) return local(v.toFixed(0));
      if (v >= 1) return local(v.toFixed(1));
      return v >= 1e-4 ? local(String(Number(v.toPrecision(2)))) : `< ${local('0.0001')}`;
    },
    pct: (v, digits = 1) => (missing(v) ? na : `${local((100 * v).toFixed(digits))}%`),
  };
}

/** Short form of a long hexadecimal string, for sentences. */
const short = (hex) => (hex.length > 19 ? `${hex.slice(0, 8)}...${hex.slice(-8)}` : hex);

/**
 * The assignment as the professor wrote it, block by block. The only
 * change is the long dash, written "-" as everywhere on this site.
 */
const originalAssignment = () => [
  { type: 'title', text: 'HMWK 2 - From Wallet Seed to Ethereum Address: Hashing, Key Derivation and Cryptographic Primitives' },
  { type: 'p', text: 'Statistical properties' },
  { type: 'heading', text: 'TASK' },
  {
    type: 'p',
    text: 'Check the practical cryptographic pipeline used in Ethereum wallets, from a mnemonic phrase to an Ethereum address and briefly describe the role and purpose of the following standards and cryptographic primitives:',
  },
  {
    type: 'lines',
    lines: [
      'BIP-39 - mnemonic sentence and seed generation;',
      'BIP-32 - hierarchical deterministic (HD) key derivation;',
      'BIP-44 - standard derivation paths for hierarchical deterministic wallets;',
      'secp256k1 - elliptic-curve public-key cryptography;',
      'Keccak-256 - hash function used in Ethereum address derivation;',
      'EIP-55 - mixed-case checksum encoding for Ethereum addresses.',
    ],
  },
  { type: 'p', text: 'In case try experiencing with software such as metamask, rabby, exodus, rainbow, ... or similar to understand the role of each iece of technology ...' },
  { type: 'p', text: 'A simplified wallet pipeline can be represented as:' },
  {
    type: 'lines',
    lines: ['Mnemonic ↓ BIP-39 ↓', 'Seed  BIP-32 / BIP-44 ↓', 'Private Key ↓ secp256k1 ↓', 'Public Key ↓ Keccak-256 ↓', 'Ethereum Address ↓ EIP-55 ↓', 'Checksummed Address'],
  },
  {
    type: 'lines',
    lines: [
      'For the purpose of this homework, distinguish clearly between:',
      'key generation and key derivation;',
      'public-key cryptography;',
      'hashing;',
      'checksums;',
      'encoding.',
      'Also briefly discuss the role of each primitive and how the different steps fit together and the statistical properties.',
    ],
  },
  { type: 'heading', text: 'Hints: TEMPORAL AND HISTORICAL CONTEXT' },
  { type: 'p', text: 'Briefly place these technologies in chronological context.' },
  {
    type: 'lines',
    lines: [
      'Discuss the approximate historical order of:',
      'RSA - public-key cryptography, introduced in 1977;',
      'SHA-2 / SHA-512 - standardized in 2001;',
      'BIP-32 - hierarchical deterministic wallets, 2012;',
      'BIP-39 - mnemonic code for generating deterministic wallets, 2013;',
      'BIP-44 - multi-account hierarchical deterministic wallets, 2014;',
      'SHA-3 - standardized by NIST in 2015, based on Keccak;',
      'EIP-55 - Ethereum mixed-case checksum addresses, 2016.',
      'Also explain the distinction between:',
    ],
  },
  { type: 'p', text: 'SHA-2 / SHA-512 and Keccak / SHA-3' },
  {
    type: 'p',
    text: 'They are related historically and both belong to the family of cryptographic hash functions, but Keccak is the underlying design selected for SHA-3, while Ethereum uses Keccak-256, which is not identical to the standardized SHA3-256 function (because of the padding/domain-separation convention.)',
  },
  {
    type: 'lines',
    lines: [
      'Why does the Ethereum wallet pipeline use several different cryptographic techniques instead of using one single algorithm for everything?',
      'Explain briefly why:',
      'BIP-39/BIP-32/BIP-44 → key management and derivation',
      'secp256k1 → public/private key relationship and digital signatures',
      'Keccak-256 → hashing',
      'EIP-55 → checksum/error detection',
      'serve different purposes in the overall system.',
    ],
  },
];

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const IT = formatters(',', 'n/d');

/** The line of numbers under a hypothesis test, whatever its kind. */
function testLineIt(t) {
  const F = IT;
  switch (t.kind) {
    case 'chi2':
      return t.classes === undefined
        ? `Σz² = ${F.num(t.chi2, 1)}, χ² con ${t.df} gradi di libertà, p = ${F.pval(t.pValue)}`
        : `χ² = ${F.num(t.chi2, 1)} su ${t.classes} classi (${t.df} gradi di libertà), p = ${F.pval(t.pValue)}`;
    case 'binomial':
      return `${t.successes} su ${t.trials} = ${F.pct(t.rate, 2)} (atteso ${F.pct(t.expectedRate, 2)}), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'poisson':
      return `${t.observed} osservati, ${F.num(t.expected, 2)} attesi (test di Poisson esatto), p = ${F.pval(t.pValue)}`;
    case 'z':
      return `media ${F.num(t.mean, 2)} (attesa ${t.expectedMean}), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'permutation':
      return `N·Σφ² = ${F.num(t.statistic, 1)}, p = ${F.pval(t.pValue)} su ${t.sims} permutazioni`;
    default:
      return `p = ${F.pval(t.pValue)}`;
  }
}

/** The caption of a distance histogram: what it shows, the range and the width of its classes. */
const distanceRangeIt = (c) => (c.width > 1 ? `; da ${c.lo} a ${c.hi}, classi di ${c.width} valori` : `; da ${c.lo} a ${c.hi}`);

const it = {
  fmt: IT,
  ui: {
    index: 'Indice',
    indexTitle: 'Indice dell’homework',
    close: 'Chiudi',
    backToTop: 'Torna su',
    computing: 'Calcolo in corso...',
    language: 'Lingua',
    error: (m) => `Errore: ${m}`,
  },
  sections: {
    assignment: '0. La consegna',
    pipeline: '1. TASK: la pipeline di un wallet, dalla frase all’indirizzo',
    input: '1.1 Frase, passphrase e percorso',
    bip39: '1.2 BIP-39: dalla frase al seed',
    bip32: '1.3 BIP-32: chiavi deterministiche gerarchiche',
    bip44: '1.4 BIP-44: i percorsi di derivazione standard',
    secp256k1: '1.5 secp256k1: dalla chiave privata alla chiave pubblica',
    keccak: '1.6 Keccak-256: dalla chiave pubblica all’indirizzo',
    eip55: '1.7 EIP-55: il checksum nelle maiuscole',
    verify: '1.8 Verifica con i vettori di test ufficiali',
    wallets: '1.9 La prova con un wallet vero',
    categories: '2. Generazione, derivazione, chiave pubblica, hash, checksum e codifica',
    stats: '3. Le proprietà statistiche',
    statsBip39: '3.1 BIP-39: parole e checksum',
    statsSeed: '3.2 Il seed: PBKDF2-HMAC-SHA512',
    statsBip32: '3.3 BIP-32: le chiavi figlie',
    statsSecp: '3.4 secp256k1: le chiavi pubbliche',
    statsKeccak: '3.5 Keccak-256: indirizzi ed effetto valanga',
    statsEip55: '3.6 EIP-55: lettere, maiuscole ed errori di battitura',
    statsSummary: '3.7 Riepilogo dei test',
    history: '4. Contesto storico',
    timeline: '4.1 Cronologia',
    sha: '4.2 SHA-2 / SHA-512 e Keccak / SHA-3',
    discussion: '5. Discussione',
    why: '5.1 Perché tante tecniche e non un solo algoritmo',
    fit: '5.2 Come si incastrano i passaggi',
    conclusion: '5.3 Conclusioni',
  },
  assignment: {
    intro: [
      'La consegna chiede di verificare la pipeline crittografica con cui un wallet Ethereum passa da una frase mnemonica a un indirizzo, e di descrivere ruolo e scopo di ogni standard e primitiva lungo la strada: BIP-39, BIP-32, BIP-44, secp256k1, Keccak-256 ed EIP-55. Chiede poi di distinguere generazione e derivazione delle chiavi, crittografia a chiave pubblica, hashing, checksum e codifica, di discutere come i passaggi si incastrano e quali proprietà statistiche hanno, e di collocare queste tecnologie nel loro contesto storico.',
      'La pagina segue quest’ordine. La sezione 1 percorre la pipeline un passaggio alla volta, con valori calcolati dal vivo nel browser da un’implementazione scritta da zero e verificata con i vettori di test ufficiali; frase, passphrase e percorso si possono cambiare, e il risultato si può confrontare con un wallet vero. La sezione 2 distingue le cinque categorie, la 3 misura le proprietà statistiche di ogni passaggio con test d’ipotesi, la 4 ricostruisce la cronologia e il rapporto fra SHA-2 e Keccak/SHA-3, la 5 discute perché servono tante tecniche diverse e come si incastrano. I grafici si muovono: si ingrandiscono e si spostano (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera), le barre per gruppi interi e le mappe di calore per righe e colonne.',
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Com’è stato assegnato, in inglese.',
  },
  pipeline: {
    intro: [
      'Un wallet Ethereum non custodisce chiavi: custodisce un segreto iniziale e ne ricalcola le chiavi ogni volta che servono. Il segreto è una frase di 12-24 parole (BIP-39), che diventa un seed di 512 bit; dal seed nasce un albero di chiavi (BIP-32), in cui un percorso standard (BIP-44) sceglie il ramo di ogni account. La chiave privata scelta dà la chiave pubblica sulla curva secp256k1, la chiave pubblica dà l’indirizzo con Keccak-256, e l’indirizzo si scrive con il checksum di EIP-55.',
      'Ogni funzione della pipeline è scritta da zero in JavaScript, senza librerie, a partire dai documenti degli standard: SHA-256, SHA-512, HMAC, PBKDF2, RIPEMD-160, la permutazione Keccak-f[1600], l’aritmetica di secp256k1, Base58Check. Il diagramma mostra i valori della frase scelta in 1.1; ogni passaggio porta alla sua sezione.',
    ],
    flowTitle: 'La pipeline, con i valori della frase scelta',
    nodes: {
      mnemonic: 'Frase mnemonica',
      seed: 'Seed, 512 bit',
      privateKey: 'Chiave privata, 256 bit',
      publicKey: 'Chiave pubblica x ‖ y, 512 bit',
      address: 'Indirizzo Ethereum, 160 bit',
      checksummed: 'Indirizzo con checksum',
    },
    arrows: {
      bip39: 'BIP-39: PBKDF2-HMAC-SHA512',
      bip32: 'BIP-32 / BIP-44: HMAC-SHA512 lungo il percorso',
      secp256k1: 'secp256k1: K = kG',
      keccak: 'Keccak-256, ultimi 20 byte',
      eip55: 'EIP-55: maiuscole dall’hash',
    },
    stale: 'Valori dell’ultimo input valido: i campi in 1.1 contengono un errore.',
  },
  input: {
    intro: 'La frase iniziale è stata estratta a caso una volta per tutte, con un generatore crittografico, per questo homework: chiunque apra la pagina vede gli stessi valori, e node homework2.js stampa gli stessi numeri. Il pulsante "Frase di prova" carica invece la frase pubblica di Hardhat e Foundry, i cui account sono noti a tutti e servono al confronto con i wallet in 1.9. Si può anche generare una frase casuale, aggiungere una passphrase e scegliere il percorso di un wallet.',
    mnemonicLabel: 'Frase mnemonica (BIP-39, lista inglese)',
    useTest: 'Frase di prova',
    random: (n) => `Genera ${n} parole`,
    randomNote: 'Le frasi generate usano il generatore crittografico del browser (crypto.getRandomValues): sono casuali davvero, ma restano frasi di prova, mostrate in una pagina web.',
    passphraseLabel: 'Passphrase (facoltativa)',
    passphraseHint: 'La "venticinquesima parola" di BIP-39: entra nel sale di PBKDF2 e cambia l’intero seed. I wallet più diffusi la lasciano vuota.',
    presetLabel: 'Percorso di derivazione',
    presets: {
      bip44: "MetaMask, Rabby, Rainbow, Trezor, Exodus: m/44'/60'/0'/0/i",
      ledgerLive: "Ledger Live: m/44'/60'/i'/0/0",
      ledgerLegacy: "Ledger (vecchia app), MyEtherWallet: m/44'/60'/0'/i",
      custom: 'Percorso personalizzato',
    },
    indexLabel: 'Indice i',
    indexHint: (max) => `Da 0 a ${max}; nei wallet è l’account i + 1 (Account 1 è i = 0).`,
    indexError: {
      empty: 'Scrivi un indice.',
      notInteger: (t) => `"${t}" non è un intero scritto in cifre.`,
      range: (max) => `L’indice va da 0 a ${max}.`,
    },
    pathLabel: 'Percorso',
    pathHint: `Nella forma m/44'/60'/0'/0/0: un apice (o h) segna un indice hardened; al più ${MAX_PATH_DEPTH} livelli, ogni indice sotto 2^31.`,
    pathError: {
      empty: 'Scrivi un percorso.',
      format: "Non è un percorso: inizia con m e prosegue con /numero, eventualmente seguito da ' o h.",
      depth: `Troppi livelli: al più ${MAX_PATH_DEPTH}.`,
      range: 'Un indice è troppo grande: ognuno deve stare sotto 2^31 = 2147483648, perché il bit più alto segna gli indici hardened.',
    },
    status: {
      valid: (a) => `Frase valida: ${a.count} parole, ${a.entropy.length * 8} bit di entropia e ${a.checksum.length} di checksum.`,
      empty: 'Scrivi una frase di 12, 15, 18, 21 o 24 parole.',
      unknown: (list) =>
        `Non sono nella lista BIP-39 inglese: ${list
          .map((u) => `"${u.word}" (parola ${u.position}${u.suggestions.length ? `; forse ${u.suggestions.join(', ')}` : ''})`)
          .join('; ')}.`,
      length: (n) => `${n} ${n === 1 ? 'parola' : 'parole'}: BIP-39 ne vuole 12, 15, 18, 21 o 24.`,
      checksum: (a) =>
        `Le parole sono tutte nella lista, ma il checksum non torna: gli ultimi ${a.checksum.length} bit sono ${a.checksum}, i primi ${a.checksum.length} bit di SHA-256(entropia) sono ${a.expectedChecksum}. Un wallet rifiuterebbe questa frase (dettagli in 1.2).`,
    },
    stale: 'Finché i campi contengono un errore, i valori calcolati restano quelli dell’ultimo input valido.',
    testBadge: (address) => `Valori di prova: frase pubblica di Hardhat e Foundry, nessuna passphrase, percorso di MetaMask, indice 0. Indirizzo atteso: ${address}.`,
    defaultBadge: (address) => `Valori iniziali: la frase estratta per questo homework, nessuna passphrase, percorso di MetaMask, indice 0. Indirizzo atteso, ricalcolato anche con la libreria ethers 6.13.5: ${address}.`,
    customBadge: 'Valori diversi da quelli iniziali.',
    restore: 'Ripristina i valori iniziali',
  },
  bip39: {
    intro: [
      'BIP-39 trasforma un segreto casuale in parole che una persona può trascrivere, e le parole in un seed binario. Si parte da ENT bit di entropia (128, 160, 192, 224 o 256) prodotti da un generatore crittografico; si aggiungono CS = ENT/32 bit di checksum, i primi bit di SHA-256(entropia); gli ENT + CS bit si dividono in gruppi di 11, e ogni gruppo è l’indice di una parola in una lista di 2048 = 2^11. Con 128 bit: 4 bit di checksum, 132 bit in tutto, 12 parole; con 256 bit: 8 bit di checksum e 24 parole.',
      'La lista inglese è costruita perché bastino le prime quattro lettere a identificare ogni parola e perché non contenga parole simili, come build e built o woman e women: un wallet può completare le parole e intercettare molti errori prima ancora del checksum.',
    ],
    wordsTitle: 'Le parole e i loro 11 bit',
    cols: { position: '#', word: 'Parola', index: 'Indice', bits: '11 bit' },
    notInList: 'non nella lista',
    moreWords: (n) => `... e altre ${n} ${n === 1 ? 'parola' : 'parole'}, non mostrate.`,
    bitsTitle: (ent, cs) => `I ${ent + cs} bit della frase: ${ent} di entropia e, evidenziati, ${cs} di checksum`,
    entropyLabel: (bits) => `Entropia, ${bits} bit`,
    hashLabel: 'SHA-256(entropia)',
    checksumOk: (a) => `Checksum: gli ultimi ${a.checksum.length} bit della frase, ${a.checksum}, coincidono con i primi ${a.checksum.length} bit di SHA-256(entropia). ✓`,
    checksumBad: (a) => `Checksum: gli ultimi ${a.checksum.length} bit della frase sono ${a.checksum}, ma i primi ${a.checksum.length} bit di SHA-256(entropia) sono ${a.expectedChecksum}. ✗`,
    noBits: 'Finché ci sono parole fuori dalla lista, o un numero di parole non valido, i bit non si possono ricostruire.',
    seedTitle: 'Dalla frase al seed',
    seedFormula: 'seed = PBKDF2-HMAC-SHA512(password = frase normalizzata NFKD, sale = "mnemonic" + passphrase, 2048 iterazioni, 64 byte)',
    seedLabel: (hasPassphrase) => (hasPassphrase ? 'Seed, 512 bit, con la passphrase scelta' : 'Seed, 512 bit, senza passphrase'),
    after: [
      'Il seed si calcola dal testo delle parole, non dall’entropia. Il checksum non entra nel calcolo (anche una frase con checksum sbagliato ha un seed), ma BIP-39 chiede ai wallet di rifiutarla; e la stessa entropia scritta con la lista di un’altra lingua dà un seed diverso. La normalizzazione Unicode NFKD rende identica la stessa frase scritta su tastiere diverse.',
      'Le 2048 iterazioni rallentano di un fattore 2^11 chi prova frasi o passphrase candidate, ma non aggiungono entropia: la sicurezza resta quella dei 128 (o 256) bit iniziali, e chi conosce 11 parole su 12 trova l’ultima fra 128 candidate. La passphrase aggiunge un secondo fattore: ogni passphrase dà un wallet valido e diverso, e senza quella giusta i fondi semplicemente non compaiono (plausible deniability).',
    ],
  },
  bip32: {
    intro: [
      'BIP-32 costruisce un albero di chiavi a partire da un solo seed. La radice è I = HMAC-SHA512(chiave = "Bitcoin seed", dati = seed): i primi 256 bit, IL, sono la chiave privata master; gli altri 256, IR, il chain code, una seconda metà segreta che entra in ogni derivazione, così che la sola chiave privata di un nodo non basti a calcolarne i figli.',
      "Il figlio i di un nodo (k, c) si ottiene da I = HMAC-SHA512(c, dati), con k_i = IL + k (mod n) e chain code c_i = IR. Per gli indici hardened, da 2^31 in su e scritti con l’apice (44'), i dati sono 0x00 ‖ k ‖ i e serve la chiave privata del padre. Per quelli normali i dati sono la chiave pubblica compressa del padre ‖ i: così anche le chiavi pubbliche figlie si calcolano dalla sola chiave pubblica estesa del padre (xpub), con K_i = IL·G + K. È ciò che permette a un wallet in sola lettura, o al server di un negozio, di generare indirizzi sempre nuovi senza mai toccare una chiave privata.",
    ],
    levelsTitle: 'Il percorso, livello per livello',
    cols: { path: 'Nodo', kind: 'Derivazione', data: 'Dati di HMAC-SHA512', key: 'Chiave privata k', chain: 'Chain code c' },
    kinds: {
      master: 'master: chiave "Bitcoin seed", dati = seed',
      hardened: 'hardened: 0x00 ‖ k del padre ‖ i',
      normal: 'normale: K del padre ‖ i',
    },
    extendedTitle: 'Le chiavi estese',
    xprv: (path) => `xprv del nodo ${path}`,
    xpub: (path) => `xpub del nodo ${path}`,
    parentXpub: (path) => `xpub del padre, ${path}`,
    extendedNote: "Base58Check di 78 byte: versione (per cui il testo inizia con xprv o xpub), profondità, impronta del padre (i primi 4 byte di RIPEMD-160(SHA-256) della sua chiave pubblica), indice, chain code e chiave. La xpub del nodo m/44'/60'/0'/0 è quella che un wallet in sola lettura importa per vedere tutti gli indirizzi di un account.",
    leakTitle: 'Perché i primi livelli sono hardened',
    leak: (d) => [
      `Chi possiede la xpub del padre (${d.parentPath}) calcola da solo IL = HMAC-SHA512(c, K ‖ ${d.index}) per il figlio normale ${d.childPath}: qui IL = ${short(d.IL)}. Se trapela anche la chiave privata di quel figlio, k_i = ${short(d.childKey)}, la chiave privata del padre è k = k_i - IL (mod n) = ${short(d.recovered)}, ${d.matches ? 'esattamente quella vera ✓' : 'che però non coincide con quella vera ✗'}. E dal padre seguono tutte le chiavi sorelle.`,
      'Con un indice hardened il calcolo è impossibile, perché IL dipende dalla chiave privata del padre. Per questo BIP-44 rende hardened scopo, moneta e account: una fuga di questo tipo resta confinata in un account, e la xpub di un account non dice nulla degli altri.',
    ],
    leakHardened: 'L’ultimo livello del percorso scelto è hardened: la xpub del padre e la chiave figlia, insieme, non rivelano nulla. È proprio lo scopo della derivazione hardened.',
    leakMaster: 'Il percorso scelto è m: il nodo master non ha un padre, e non c’è nulla da ricavare.',
  },
  bip44: {
    intro: "BIP-32 definisce l’albero, non quale ramo usare. BIP-44, sulla base di BIP-43, fissa cinque livelli, m / purpose' / coin_type' / account' / change / address_index, così che wallet diversi trovino le stesse chiavi dalla stessa frase e che monete e account diversi stiano in rami indipendenti.",
    levelsTitle: (path) => `I livelli di ${path}`,
    roles: {
      purpose: () => 'scopo: il numero del BIP che definisce la struttura (BIP-43). Hardened.',
      coinType: (v) => `tipo di moneta, dal registro SLIP-44: 0 Bitcoin, 1 le reti di test, 60 Ethereum${v === 60 ? '' : ` (qui ${v}: non è Ethereum)`}. Hardened: monete diverse in rami indipendenti.`,
      account: () => 'account, numerati da 0. Hardened: la xpub di un account non dice nulla degli altri.',
      change: () => 'catena: 0 esterna (indirizzi per ricevere), 1 interna (resto). Ethereum non ha resto, perché non usa UTXO, e usa sempre 0.',
      index: () => 'indice dell’indirizzo, da 0 in su. Normale: la xpub del livello precedente genera tutti gli indirizzi.',
    },
    notStandard: (path) => `${path} non ha la struttura di BIP-44: BIP-32 lo deriva comunque, ma un wallet standard non lo cercherebbe.`,
    compareTitle: 'La stessa frase in wallet diversi',
    compareIntro: (n) => `I wallet non usano tutti lo stesso percorso per l’account i: MetaMask, Rabby, Rainbow, Trezor ed Exodus cambiano l’ultimo indice, Ledger Live cambia l’account, la vecchia app di Ledger e MyEtherWallet usano un percorso a quattro livelli. Per i = 0 MetaMask e Ledger Live coincidono, perché il percorso è lo stesso; dal secondo account divergono. Gli indirizzi per i = 0, ..., ${n - 1} della frase e della passphrase scelte, con evidenziato il percorso in uso:`,
    cols: { wallet: 'Wallet', path: 'Percorso', address: 'Indirizzo' },
    presetNames: { bip44: 'MetaMask, Rabby, ...', ledgerLive: 'Ledger Live', ledgerLegacy: 'Ledger vecchio, MEW' },
    testMark: 'account pubblico di prova',
    after: [
      'Per questo importare la stessa frase in un altro wallet può mostrare un portafoglio "vuoto": i fondi sono su un altro ramo dell’albero. E per questo i wallet esplorano gli indirizzi in ordine e si fermano dopo una serie di indirizzi mai usati (il gap limit di BIP-44, 20).',
      'Il tipo 60 vale per tutte le reti compatibili con Ethereum (Polygon, Arbitrum, BNB Chain, ...): la stessa chiave dà lo stesso indirizzo su ognuna. Sono le firme, che dal 2016 includono l’identificativo della rete (EIP-155), a impedire che una transazione valida su una rete venga ripetuta su un’altra.',
    ],
  },
  secp: {
    intro: [
      'secp256k1 è la curva y² = x³ + 7 sul campo F_p, con p = 2^256 - 2^32 - 977, definita nel 2000 dallo standard SEC 2 e scelta da Bitcoin e poi da Ethereum. Il punto base G genera un gruppo di ordine primo n, poco meno di 2^256, che contiene tutti i punti della curva (cofattore 1). La chiave privata è un intero k con 1 ≤ k < n, la chiave pubblica il punto K = kG: la moltiplicazione scalare dell’esercizio 1, su numeri di 256 bit.',
      'Calcolare K da k costa circa 256 raddoppi e 128 somme di punti; tornare da K a k è il logaritmo discreto su curva ellittica, per cui il miglior algoritmo noto, il rho di Pollard, richiede circa √n ≈ 2^128 operazioni. È questa asimmetria a rendere pubblicabile K, che serve a verificare le firme ECDSA fatte con k.',
    ],
    constantsTitle: 'I parametri della curva',
    constants: { p: 'p, il primo del campo', n: 'n, l’ordine di G', Gx: 'x di G', Gy: 'y di G' },
    keyTitle: 'Dalla chiave privata al punto',
    keyLabel: 'Chiave privata k',
    keyCheck: (ok) => (ok ? '1 ≤ k < n ✓' : '1 ≤ k < n ✗'),
    xLabel: 'x di K = kG',
    yLabel: 'y di K = kG',
    onCurve: (ok) => (ok ? 'y² ≡ x³ + 7 (mod p) ✓' : 'y² ≢ x³ + 7 (mod p) ✗'),
    encodingsTitle: 'Le codifiche della chiave pubblica',
    uncompressed: 'Non compressa, 65 byte: 04 ‖ x ‖ y (SEC 1)',
    compressed: (even) => `Compressa, 33 byte: ${even ? '02' : '03'} ‖ x, perché y è ${even ? 'pari' : 'dispari'}`,
    ethereumForm: 'Ethereum, 64 byte: x ‖ y senza prefisso, l’ingresso di Keccak-256',
    decompress: (ok) => `Dalla forma compressa si torna a y = (x³ + 7)^((p + 1)/4) mod p, scegliendo la radice con la parità del prefisso${ok ? ': si riottiene la stessa y ✓' : ': y diversa ✗'}`,
    after: [
      'La forma compressa basta perché per ogni x ci sono al più due punti, (x, y) e (x, p - y), uno con y pari e uno con y dispari; e poiché p ≡ 3 (mod 4) la radice quadrata è un solo elevamento a potenza. BIP-32 usa la forma compressa, nei dati di derivazione e nelle impronte; Ethereum usa la coppia x ‖ y senza prefisso.',
      'Le transazioni Ethereum non contengono né la chiave pubblica né il mittente: contengono la firma ECDSA (r, s) e un bit di recupero (v, o yParity) che dice quale dei due punti con ascissa r usare. Dalla firma la rete ricostruisce K (ecrecover), ne calcola l’indirizzo e lo usa come mittente. E poiché con (r, s) anche (r, n - s) sarebbe valida, dal 2016 Ethereum accetta solo s ≤ n/2 (EIP-2): la simmetria P ↔ -P già vista nell’esercizio 1.',
    ],
  },
  keccak: {
    intro: 'L’indirizzo è un’impronta della chiave pubblica: i 64 byte x ‖ y entrano in Keccak-256, e dei 32 byte prodotti si tengono gli ultimi 20. L’hash serve a tre cose: accorcia l’identificatore (20 byte invece di 64), lo rende uniforme e privo della struttura algebrica del punto, e lo lega alla chiave in modo che non si possa tornare indietro.',
    inputLabel: 'Ingresso: x ‖ y, 64 byte',
    hashLabel: 'Keccak-256(x ‖ y), 32 byte: i primi 12 si scartano, gli ultimi 20 (evidenziati) sono l’indirizzo',
    addressLabel: 'Indirizzo, in minuscolo',
    sha3Label: 'Per confronto, SHA3-256(x ‖ y): stesso ingresso, stessa permutazione, padding diverso (sezione 4.2)',
    after: [
      'Troncare a 160 bit costa sicurezza solo contro le collisioni. Trovare una chiave per un indirizzo dato richiede circa 2^160 tentativi; trovare due chiavi con lo stesso indirizzo, qualunque esso sia, circa 2^80 (paradosso del compleanno). Il secondo numero conta solo per chi può scegliere entrambe le parti, per esempio con indirizzi di contratti calcolabili in anticipo; per rubare un indirizzo esistente conta il primo.',
      'Keccak-256 è ovunque in Ethereum: identifica transazioni e blocchi, dà l’indirizzo dei contratti (da mittente e nonce, o con CREATE2 da un sale e dal codice), i selettori delle funzioni (i primi 4 byte dell’hash della loro firma) e il checksum di EIP-55, nella sezione che segue.',
    ],
  },
  eip55: {
    intro: [
      'Le cifre esadecimali non distinguono maiuscole e minuscole, ed EIP-55 usa proprio questa libertà. Si calcola Keccak-256 del testo dell’indirizzo in minuscolo (i 40 caratteri ASCII, senza 0x), e ogni lettera a-f dell’indirizzo diventa maiuscola se la cifra esadecimale corrispondente dell’hash vale 8 o più, cioè se il suo bit più alto è 1. Le cifre 0-9 non cambiano.',
      'Per chi ignora le maiuscole l’indirizzo resta lo stesso, quindi lo schema è compatibile con tutto il software precedente; chi lo controlla rifiuta un indirizzo con le maiuscole sbagliate.',
    ],
    gridTitle: 'Carattere per carattere',
    gridLegend: 'Sotto ogni carattere, la cifra corrispondente di Keccak-256 dell’indirizzo minuscolo. Evidenziate le lettere maiuscole (cifra da 8 a f); in grigio le cifre 0-9, che non portano checksum.',
    hashLabel: 'Keccak-256 del testo dell’indirizzo minuscolo',
    resultLabel: 'Indirizzo con checksum EIP-55',
    letters: (n) => `${n} ${n === 1 ? 'lettera' : 'lettere'}, quindi ${n} bit di controllo.`,
    checkerTitle: 'Prova il controllo',
    checkerLabel: 'Indirizzo da controllare',
    checkerHint: 'Cambia una maiuscola, o un carattere, e osserva il risultato.',
    check: {
      format: 'Non è un indirizzo: servono 0x e 40 cifre esadecimali.',
      valid: (same) =>
        same
          ? 'Checksum corretto: è l’indirizzo calcolato sopra. ✓'
          : 'Checksum corretto, ma è un indirizzo diverso da quello calcolato sopra: se è un errore di battitura, è uno dei rari che EIP-55 non vede (sezione 3.6).',
      noChecksum: (same) => `Tutto minuscolo o tutto maiuscolo: non c’è checksum da controllare, e un wallet lo accetta così com’è${same ? ' (è l’indirizzo calcolato sopra)' : ''}.`,
      invalid: (same, positions) => {
        const list = positions.map((p) => p + 1).join(', ');
        const where = positions.length === 1 ? `la lettera in posizione ${list} dovrebbe` : `le lettere in posizione ${list} dovrebbero`;
        return same
          ? `Stesso indirizzo, maiuscole sbagliate: ${where} avere l’altra forma, e un wallet lo rifiuterebbe. ✗`
          : `Indirizzo diverso da quello calcolato, e le maiuscole non tornano (${where} avere l’altra forma): l’errore di battitura è stato intercettato. ✗`;
      },
    },
    after: [
      'Ogni lettera porta un bit di controllo, e un indirizzo ha in media 15 lettere. Un errore di battitura passa inosservato in media con probabilità dello 0,0247% (sezione 3.6), contro il 6,25% del checksum di una frase di 12 parole; e senza aggiungere un solo carattere.',
      'Il checksum protegge dagli errori, non dagli attacchi: chiunque calcola la forma corretta di qualunque indirizzo. Non difende dal malware che sostituisce l’indirizzo negli appunti, né dall’address poisoning, in cui l’attaccante crea un indirizzo con le stesse cifre iniziali e finali di uno che la vittima usa, sperando che venga copiato dalla cronologia.',
    ],
  },
  verify: {
    intro: 'Ogni passaggio, scritto da zero, è confrontato con i vettori di test pubblicati: i digest di riferimento delle funzioni di hash (FIPS 180-4, RFC 4231, FIPS 202), i vettori di BIP-39 del repository di riferimento (passphrase "TREZOR"), il vettore 1 di BIP-32, i casi di prova di EIP-55 e gli account noti della frase di prova. Il calcolo avviene qui, nel browser, all’apertura della pagina.',
    summary: (ok, total) => (ok === total ? `${ok} controlli su ${total} riprodotti esattamente. ✓` : `${ok} controlli su ${total} riprodotti; ${total - ok} diversi. ✗`),
    groups: {
      hash: 'Funzioni di hash',
      bip39: 'BIP-39: vettori ufficiali, passphrase "TREZOR"',
      bip32: 'BIP-32: vettore 1, seed 000102...0f',
      ethereum: 'Frase di prova: indirizzi e chiavi private',
      eip55: 'EIP-55: casi di prova dello standard',
    },
    details: (n) => `I ${n} controlli, uno per uno`,
    cols: { check: 'Controllo', expected: 'Valore atteso', result: 'Esito' },
    label: (row) => {
      switch (row.check) {
        case 'entropyToWords':
          return `${row.subject}: entropia → parole`;
        case 'wordsToSeed':
          return `${row.subject}: parole + "TREZOR" → seed`;
        case 'seedToMaster':
          return `${row.subject}: seed → xprv master`;
        case 'xprv':
        case 'xpub':
          return `${row.subject}: ${row.check}`;
        case 'address':
          return `${row.subject}: indirizzo`;
        case 'privateKey':
          return `${row.subject}: chiave privata`;
        case 'checksum':
          return 'forma con checksum';
        default:
          return row.subject;
      }
    },
    ok: 'riprodotto',
    failed: 'diverso',
  },
  wallets: {
    intro: 'La consegna suggerisce di provare un wallet vero. La frase di prova (pulsante "Frase di prova" in 1.1) è pubblica, quindi si può importare senza rischi, purché non ci si versino fondi veri: il wallet deve mostrare gli stessi indirizzi che questa pagina calcola, e il confronto verifica l’intera pipeline su software reale. I passi qui sotto sono stati eseguiti davvero il 13 ottobre 2026, con MetaMask 13.50.0 e Rabby 0.94.11 per Chrome; le voci sono quelle mostrate dai wallet, che possono cambiarle da una versione all’altra.',
    steps: [
      'Usare un profilo del browser separato, o un browser che non si usa per altro, senza estensioni di wallet che custodiscono fondi veri.',
      'MetaMask: "I have an existing wallet", poi "Import using Secret Recovery Phrase" (non gli accessi con Google, Apple o Telegram). In "Import a wallet" scrivere o incollare le 12 parole nell’unico campo e premere "Continue"; in "MetaMask password" scrivere due volte la password, spuntare "If I lose this password, MetaMask can’t reset it." e premere "Create password"; poi "Maybe later" per la biometria, "Continue" e "Open wallet". In questa versione le schermate di importazione restano in inglese anche con la lingua italiana, perché la traduzione manca.',
      'In alto compare "Account 1" con 0xf39Fd...92266. Per la frase di prova MetaMask trova da solo gli altri account, perché hanno transazioni: nella lista "Accounts", Account 2 è 0x70997...c79C8 e Account 3 è 0x3C44C...293BC, cioè gli indici 1 e 2 di questa pagina con il percorso "MetaMask, Rabby, ...". "Receive" mostra lo stesso indirizzo su Ethereum, Linea, Base, Arbitrum, BNB Chain, OP e Polygon: il tipo di moneta 60 di 1.4 vale per tutte.',
      'Con una frase generata qui con "Genera" MetaMask mostra solo Account 1, e "Add account" nella lista degli account crea Account 2 e Account 3, con gli indirizzi degli indici 1 e 2 di questa pagina. Una frase con il checksum sbagliato non passa: "Continue" resta disattivato e compare "Secret Recovery Phrase not found.".',
      'Rabby: "I already have an address", poi "Seed Phrase or Private Key"; nella scheda "Seed Phrase" ("My seed phrase has 12 words") scrivere le parole e premere "Next"; in "Set Password" scrivere due volte la password e premere "Confirm". La schermata "Address Imported" mostra "Seed Phrase 1 #1" con 0xf39fd6...b92266. Con il checksum sbagliato Rabby risponde "The seed phrase is invalid, please check!".',
      'In Rabby, "Add more addresses from this Seed Phrase" apre "Manage Seed Phrase": gli indirizzi completi della frase, con le reti usate, la data della prima transazione e il saldo (gli account della frase di prova sono in uso dal 2020 su decine di reti). In "Advanced Settings", "Custom Address HD path" offre "BIP44", "Ledger Live" e "Ledger Legacy": i primi tre indirizzi di ciascuno coincidono con le righe della tabella in 1.4, con la frase di prova caricata in 1.1.',
      'Rainbow ed Exodus, su telefono e computer, hanno una voce analoga per ripristinare un wallet da una frase (qui non provati). MetaMask non chiede la passphrase di BIP-39; Trezor e Ledger la offrono come "wallet nascosto", e con una passphrase la stessa frase dà indirizzi del tutto diversi (1.2).',
    ],
    tableTitle: 'Gli account attesi della frase di prova',
    cols: { account: 'Account', path: 'Percorso', address: 'Indirizzo', check: 'Calcolato qui' },
    accountName: (i) => `Account ${i + 1}`,
    verified: 'Verifica del 13 ottobre 2026: MetaMask 13.50.0 mostra 0xf39Fd...92266, 0x70997...c79C8 e 0x3C44C...293BC; Rabby 0.94.11 elenca per esteso 0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266, 0x70997970c51812dc3a010c7d01b50e0d17dc79c8 e 0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc. Sono gli indirizzi della tabella.',
  },
  categories: {
    intro: 'La consegna chiede di distinguere cinque cose che nella pipeline convivono, a volte nella stessa funzione. Il criterio è lo scopo, non l’algoritmo: SHA-256 è una funzione di hash, ma in BIP-39 fa da checksum; Keccak-256 dà l’indirizzo e, in EIP-55, anche il checksum.',
    cols: { category: 'Categoria', what: 'Che cosa fa', where: 'Nella pipeline', properties: 'Proprietà' },
    rows: [
      {
        key: 'generation',
        name: 'Generazione di chiavi',
        what: 'Crea un segreto nuovo da una sorgente casuale. È l’unico passaggio non deterministico: tutto il resto ne è funzione.',
        where: 'L’entropia di BIP-39, 128-256 bit da un generatore crittografico (crypto.getRandomValues, il generatore di un wallet hardware); qui i pulsanti "Genera".',
        properties: 'Segreta e irripetibile. La sicurezza dell’intero wallet è l’imprevedibilità di questo passo: un generatore debole rende inutile tutto il resto.',
      },
      {
        key: 'derivation',
        name: 'Derivazione di chiavi',
        what: 'Calcola nuovi segreti da un segreto, in modo deterministico: stesso ingresso, stessa uscita.',
        where: 'PBKDF2-HMAC-SHA512 (frase → seed, con 2048 iterazioni); HMAC-SHA512 di BIP-32 (seed → master → figli) lungo il percorso di BIP-44.',
        properties: 'Non aggiunge entropia; è a senso unico (dai figli hardened non si risale ai padri); permette un solo backup per infinite chiavi.',
      },
      {
        key: 'publicKey',
        name: 'Crittografia a chiave pubblica',
        what: 'Lega una chiave privata k a una pubblica K = kG: K si può pubblicare, k firma e K verifica.',
        where: 'secp256k1: chiave privata → chiave pubblica; firme ECDSA delle transazioni; derivazione pubblica di BIP-32 (K_i = IL·G + K).',
        properties: 'Strutturata: è un omomorfismo di gruppi, ed è questo che rende possibili le firme. A senso unico solo computazionalmente (logaritmo discreto).',
      },
      {
        key: 'hashing',
        name: 'Hashing',
        what: 'Comprime un ingresso qualsiasi in un’impronta di lunghezza fissa, resistente a controimmagini e collisioni e indistinguibile da bit casuali.',
        where: 'Keccak-256 (indirizzo, EIP-55); SHA-512 dentro HMAC e PBKDF2; SHA-256 (checksum di BIP-39, Base58Check); RIPEMD-160(SHA-256) per le impronte di BIP-32.',
        properties: 'Pubblico, senza chiave, non invertibile, senza struttura algebrica.',
      },
      {
        key: 'checksum',
        name: 'Checksum',
        what: 'Aggiunge ridondanza per accorgersi degli errori accidentali di trascrizione o di battitura.',
        where: 'BIP-39 (4-8 bit da SHA-256); EIP-55 (le maiuscole, da Keccak-256); Base58Check (4 byte di doppio SHA-256) in xprv e xpub.',
        properties: 'Pubblico: protegge dagli errori, non dagli attacchi, perché chiunque calcola il checksum di un dato falso. Con c bit di controllo un errore casuale passa con probabilità circa 2^-c.',
      },
      {
        key: 'encoding',
        name: 'Codifica',
        what: 'Rappresenta gli stessi bit in un’altra forma, per persone o programmi; è reversibile e non nasconde nulla.',
        where: 'Le parole (11 bit ciascuna), l’esadecimale con 0x, il Base58 di xprv e xpub, i formati dei punti (04, 02/03), le maiuscole di EIP-55.',
        properties: 'Biiettiva, senza sicurezza: una frase mnemonica è una codifica dell’entropia, non una cifratura.',
      },
    ],
    after: [
      'Due confusioni frequenti. La prima fra generazione e derivazione: quando un wallet "crea un nuovo account" non genera nulla, deriva l’indice successivo; per questo una sola frase ripristina tutti gli account, e per questo chi conosce la frase li conosce tutti. La seconda fra codifica e cifratura: parole, esadecimale e Base58 rappresentano i segreti senza proteggerli; l’unica protezione di una frase scritta su carta è la carta.',
      'E un caso che appartiene a due categorie: EIP-55 è una codifica (le maiuscole non cambiano l’indirizzo) che trasporta un checksum (le maiuscole dipendono dall’hash). È ciò che lo rende compatibile all’indietro.',
    ],
  },
  stats: {
    intro: [
      'Ogni passaggio della pipeline dovrebbe produrre uscite che, viste da fuori, non si distinguono da bit casuali uniformi, tranne dove la struttura è voluta: le parole codificano i bit, la chiave pubblica è un punto della curva, le maiuscole codificano un checksum. Qui lo si verifica con test d’ipotesi, passaggio per passaggio.',
      `A differenza dell’esercizio 1, dove la popolazione era intera (tutti i multipli di un punto su una curva giocattolo), qui gli ingressi sono campioni casuali e indipendenti di spazi enormi, 2^128 frasi e 2^256 chiavi: i test sono inferenziali, e un p-value piccolo direbbe qualcosa sulla funzione, non solo sul campione. Gli ingressi vengono da un generatore con seme fisso (mulberry32, seme ${EXPLORE_SEED}), così la pagina, il programma scaricabile e il terminale stampano gli stessi numeri; i campioni sono dimensionati perché il calcolo duri pochi secondi.`,
      `Ogni test ha livello di significatività α = ${IT.num(SIGNIFICANCE, 2)} e un’ipotesi nulla H₀ scritta accanto. Un test superato, però, non dimostra nulla sulla sicurezza: misura l’assenza di difetti grossolani, non la difficoltà di invertire una funzione (sezione 3.7).`,
    ],
    verdict: { reject: 'H₀ rifiutata', notReject: 'H₀ non rifiutata' },
    testLine: testLineIt,
    steps: { bip39: 'BIP-39', seed: 'Seed', bip32: 'BIP-32', secp256k1: 'secp256k1', keccak: 'Keccak-256', eip55: 'EIP-55' },
    labels: {
      bip39: {
        words: 'Le 2048 parole sono equiprobabili (χ² di adattamento)',
        nibble: 'I 4 bit di checksum sono uniformi sui 16 valori (χ²)',
        random: '12 parole a caso passano il checksum con probabilità 1/16 (binomiale)',
        typos: 'Una parola sostituita passa il checksum con la probabilità calcolata (binomiale)',
      },
      seed: {
        bits: 'Ogni bit del seed è una moneta equa: Σz² ~ χ²(512)',
        avalancheMean: 'Un bit di entropia cambiato cambia in media 256 bit del seed (z)',
        avalancheFit: 'Le distanze seguono la Binomiale(512, 1/2) (χ²)',
      },
      bip32: {
        bits: 'Ogni bit delle chiavi figlie è una moneta equa: Σz² ~ χ²(256)',
        siblingsMean: 'Chiavi di indici consecutivi distano in media 128 bit (z)',
        siblingsFit: 'Le loro distanze seguono la Binomiale(256, 1/2) (χ²)',
        correlation: 'Bit dell’indice e bit della chiave sono indipendenti (permutazioni)',
      },
      secp256k1: {
        parity: 'La y è dispari con probabilità 1/2 (binomiale)',
        bitsX: 'I bit di x sono monete eque: Σz² ~ χ²(256)',
        bitsY: 'I bit di y sono monete eque: Σz² ~ χ²(256)',
        avalancheMean: 'Un bit di k cambiato cambia in media 256 bit di x ‖ y (z)',
        avalancheFit: 'Le distanze seguono la Binomiale(512, 1/2) (χ²)',
      },
      keccak: {
        bits: 'I bit degli indirizzi sono monete eque: Σz² ~ χ²(160)',
        firstHex: 'La prima cifra esadecimale è uniforme (χ²)',
        bytes: 'I byte degli indirizzi sono uniformi sui 256 valori (χ²)',
        avalancheMean: 'Un bit d’ingresso cambiato cambia in media 128 bit dell’uscita (z)',
        avalancheFit: 'Le distanze seguono la Binomiale(256, 1/2) (χ²)',
        sacOutput: 'Ogni bit d’uscita cambia con probabilità 1/2: Σz² ~ χ²(256)',
        sacInput: 'Ogni bit d’ingresso cambia in media metà dell’uscita: Σz² ~ χ²(512)',
        sha3Mean: 'Keccak-256 e SHA3-256 dello stesso ingresso distano in media 128 bit (z)',
        sha3Fit: 'Le loro distanze seguono la Binomiale(256, 1/2) (χ²)',
      },
      eip55: {
        letters: 'Le lettere per indirizzo seguono la Binomiale(40, 3/8) (χ²)',
        uppercase: 'Metà delle lettere è maiuscola (binomiale)',
        typos: 'Gli errori di battitura accettati sono quelli previsti per un hash ideale (Poisson esatto)',
      },
    },
    // the label over a chart, for the bar or the cell under the pointer
    // the legends of the bar charts: the bars and the dashed expectation, each a button that hides its part
    legends: {
      words: ['volte per parola', 'attese se uniformi'],
      nibble: ['frasi per checksum', 'attese se uniformi'],
      bits: ['quota di 1 per bit', 'attesa 1/2'],
      distances: ['coppie per distanza', 'attese dalla binomiale'],
      firstHex: ['indirizzi per prima cifra', 'attesi se uniformi'],
      letters: ['indirizzi per numero di lettere', 'attesi dalla binomiale'],
    },
    // an expectation hidden from the legend (null, or false for the bits) is left out of the label
    tips: {
      word: (index, word, count, expected) => `parola ${index}, "${word}": ${count === 1 ? 'una volta' : `${count} volte`}${expected === null ? '' : ` (attese ${IT.approx(expected)})`}`,
      words: (from, to, fromWord, toWord, min, max) => `parole da ${from} ("${fromWord}") a ${to} ("${toWord}"): ${min === max ? `${max} volte` : `da ${min} a ${max} volte`} ciascuna`,
      nibble: (value, count, expected) => `checksum ${value.toString(2).padStart(4, '0')} (${value}): ${count} ${count === 1 ? 'frase' : 'frasi'}${expected === null ? '' : ` (attese ${IT.approx(expected)})`}`,
      of: { seed: 'del seed', key: 'della chiave', x: 'di x', y: 'di y', address: 'dell’indirizzo' },
      bit: (what, index, fraction, z, withExpected = true) => `bit ${index} ${what}: quota di 1 = ${IT.num(fraction, 3)}${withExpected ? ' (attesa 0,500)' : ''}, z = ${IT.num(z, 2)}`,
      distances: (from, to, count, expected) => {
        let what = from === to ? `distanza ${from}` : `distanze da ${from} a ${to}`;
        if (from === null) what = `distanze fino a ${to}`;
        else if (to === null) what = `distanze da ${from} in su`;
        return `${what}: ${count} ${count === 1 ? 'coppia' : 'coppie'}${expected === null ? '' : ` (attese ${IT.approx(expected)})`}`;
      },
      indexKey: (row, from, to, z) => `bit ${row} dell’indice, bit ${from}-${to} della chiave: ${z === null ? 'non definito' : `z = ${IT.num(z, 2)}`}`,
      firstHex: (digit, count, expected) => `prima cifra ${digit}: ${count} ${count === 1 ? 'indirizzo' : 'indirizzi'}${expected === null ? '' : ` (attesi ${IT.approx(expected)})`}`,
      sacBlock: (inFrom, inTo, outFrom, outTo, z) => `bit d’ingresso ${inFrom}-${inTo}, bit d’uscita ${outFrom}-${outTo}: z = ${IT.num(z, 2)}`,
      letters: (n, count, expected) => `${n} ${n === 1 ? 'lettera' : 'lettere'}: ${count} ${count === 1 ? 'indirizzo' : 'indirizzi'}${expected === null ? '' : ` (attesi ${IT.approx(expected)})`}`,
    },
    axes: {
      indexBits: 'bit dell’indice',
      keyBits: `bit della chiave, a blocchi di ${CORRELATION_BLOCK}`,
      inputBits: 'bit d’ingresso, a blocchi di 16',
      outputBits: 'bit d’uscita, a blocchi di 8',
    },
    bip39: {
      intro: `Se l’entropia è uniforme, ogni parola è un blocco di 11 bit uniforme, e le 2048 parole devono comparire con la stessa frequenza. L’ultima parola contiene anche il checksum: 7 bit di entropia e 4 bit di SHA-256, che per una buona funzione di hash sono a loro volta uniformi. Campioni: ${SAMPLES.mnemonics} frasi casuali, ${SAMPLES.sequences} sequenze di parole a caso, ${SAMPLES.wordTypos} frasi con una parola sostituita.`,
      wordsChart: (N, M) => `Frequenza di ciascuna delle 2048 parole in ${M} frasi (${N} parole); tratteggio: ${N}/2048 ≈ ${IT.num(N / 2048, 2)}`,
      nibbleChart: (M) => `Gli ultimi 4 bit, il checksum, delle ${M} frasi; tratteggio: ${M}/16`,
      explain: (s) => {
        const r = s.bip39.randomSequences;
        const t = s.bip39.wordTypos;
        return [
          `Delle ${r.trials} sequenze di 12 parole scelte a caso fra le 2048, ${r.successes} hanno il checksum giusto (${IT.pct(r.rate, 2)}), contro l’1/16 = 6,25% atteso: una frase inventata, o ricordata male, ha una probabilità su sedici di sembrare valida. Con 24 parole il checksum ha 8 bit e la probabilità scende a 1/256.`,
          `Sostituendo una parola a caso in ${t.trials} frasi valide, il checksum ha intercettato l’errore nel ${IT.pct(t.detected, 2)} dei casi; il ${IT.pct(t.rate, 2)} è passato, contro il ${IT.pct(t.expectedRate, 2)} atteso. L’atteso non è esattamente 1/16: se cambia una delle prime 11 parole cambia l’entropia, e il checksum torna giusto con probabilità 1/16; se cambia l’ultima, l’entropia resta la stessa in 15 casi su 2047 (cambiano solo i bit di checksum, e la frase è sempre rifiutata) e cambia negli altri 2032, di cui 127 hanno il checksum giusto: (11/12)·(1/16) + (1/12)·(127/2047).`,
          'Il checksum di BIP-39 è corto per scelta: serve a intercettare gli errori di trascrizione, non a proteggere il segreto, e ogni bit di controllo costerebbe un bit di entropia o una parola in più. Le prime quattro lettere uniche fanno il resto: una parola storpiata di solito non è nella lista, e viene rifiutata ancora prima del checksum.',
        ];
      },
    },
    seed: {
      intro: `Il seed è l’uscita di PBKDF2-HMAC-SHA512. Per una funzione pseudocasuale ogni bit è una moneta equa, indipendente dalle altre, e cambiare un solo bit dell’entropia (quindi una parola, e spesso il checksum) cambia ciascun bit del seed con probabilità 1/2: la distanza di Hamming fra i due seed segue una Binomiale(512, 1/2), con media 256 e deviazione standard √512/2 ≈ 11,3. Campioni: ${SAMPLES.seeds} seed e ${SAMPLES.seedPairs} coppie.`,
      bitsChart: (N) => `Quota di 1 in ciascuno dei 512 bit, su ${N} seed; tratteggio: 0,5`,
      distanceChart: (d, c) => `Distanze di Hamming fra i seed di ${d.N} coppie di frasi la cui entropia differisce di un bit; tratteggio: Binomiale(512, 1/2)${distanceRangeIt(c)}`,
      explain: (s) => {
        const b = s.seed.bits;
        const a = s.seed.avalanche;
        const biased = 512 * (1 + 4 * 0.05 ** 2 * b.N);
        return [
          `I ${b.N} seed contano ${b.N * 512} bit, con ${b.beyond3} posizioni su 512 oltre 3 deviazioni standard da 1/2 (attese per caso ${IT.num(b.expectedBeyond3, 2)}). Cambiando un bit dell’entropia, i due seed differiscono in media in ${IT.num(a.mean, 1)} bit su 512, con deviazione standard ${IT.num(a.sd, 2)} (attesa ${IT.num(a.expectedSd, 2)}), da un minimo di ${a.min} a un massimo di ${a.max}: due frasi quasi uguali danno seed indipendenti come due stringhe casuali.`,
          `Il campione è piccolo per scelta: ogni seed costa 2048 iterazioni di HMAC-SHA512, cioè più di 4000 compressioni di SHA-512, ed è proprio la lentezza che PBKDF2 deve garantire. ${b.N} seed bastano comunque a vedere un difetto grossolano: se ogni bit valesse 1 con probabilità 0,55, Σz² varrebbe in media circa ${IT.num(biased, 0)} invece di 512 ± 32, con un p-value di circa ${IT.pval(chiSquarePValue(biased, 512))}.`,
        ];
      },
    },
    bip32: {
      intro: `Le chiavi m/44'/60'/0'/0/i della frase di prova, per i da 0 a ${SAMPLES.keys - 1}. Indici consecutivi differiscono in pochi bit; entrano in HMAC-SHA512 con il chain code del padre, e k_i = IL + k (mod n). Se HMAC si comporta come una funzione pseudocasuale le chiavi non hanno legami visibili con l’indice: bit bilanciati, chiavi vicine a distanza Binomiale(256, 1/2), nessuna correlazione fra i bit dell’indice e quelli della chiave.`,
      bitsChart: (N) => `Quota di 1 in ciascuno dei 256 bit, su ${N} chiavi figlie; tratteggio: 0,5`,
      distanceChart: (d, c) => `Distanze fra le chiavi degli indici i e i + 1 (${d.N} coppie); tratteggio: Binomiale(256, 1/2)${distanceRangeIt(c)}`,
      heatmap: (c) => `Correlazione fra i ${c.inputBits} bit dell’indice (righe) e i 256 bit della chiave a blocchi di ${CORRELATION_BLOCK} (colonne), come punteggio z: blu negativo, rosso positivo, scala ±4. Senza legami ogni cella è circa N(0, 1).`,
      explain: (s) => {
        const b = s.bip32.bits;
        const d = s.bip32.siblings;
        const c = s.bip32.correlation;
        return [
          `Le ${b.N} chiavi hanno ${b.beyond3} bit su 256 oltre 3 deviazioni standard (attesi ${IT.num(b.expectedBeyond3, 2)}), e chiavi di indici consecutivi distano in media ${IT.num(d.mean, 1)} bit su 256 (atteso 128), con deviazione standard ${IT.num(d.sd, 2)} contro 8: indici quasi uguali, chiavi senza nulla in comune. Sommare k (mod n) non altera l’uniformità, perché aggiungere una costante modulo n è una biiezione; e le chiavi sono uniformi in [1, n) invece che in [0, 2^256), una differenza di una parte su 2,7 · 10^38, invisibile.`,
          `La mappa di calore confronta ognuno dei ${c.inputBits} bit dell’indice con i 256 bit della chiave: ${c.above} correlazioni su ${c.inputBits * 256} superano 3/√(N - 1) in valore assoluto, contro ${IT.num(c.expectedAbove, 2)} attese senza alcun legame (stimate dalle stesse permutazioni); la statistica globale N·Σφ² = ${IT.num(c.statistic, 1)} ha p = ${IT.pval(c.pValue)} su ${c.sims} permutazioni casuali delle chiavi fra gli indici.`,
          'Eppure le chiavi sorelle non sono indipendenti per tutti. Per chi conosce la xpub del padre, che contiene il chain code, ogni IL_i è calcolabile e le differenze k_i - k_j = IL_i - IL_j (mod n) sono note: una sola chiave figlia rivela tutte le altre (sezione 1.3). Nessun test sui bit può vederlo, perché la dipendenza passa per un segreto: è una proprietà crittografica, non statistica.',
        ];
      },
    },
    secp: {
      intro: `Le chiavi pubbliche K_i = k_i G delle stesse ${SAMPLES.keys} chiavi, e ${SAMPLES.keyPairs} coppie di chiavi private casuali che differiscono di un bit. Le coordinate sono numeri modulo p, e p è più piccolo di 2^256 di circa 2^32: la loro scrittura su 256 bit è uniforme a meno di una parte su 10^67. La parità di y, cioè il prefisso 02 o 03 della forma compressa, dovrebbe essere un bit equo, perché (x, y) e (x, p - y) sono entrambi sulla curva e hanno parità opposta.`,
      xChart: (N) => `Quota di 1 nei 256 bit di x, su ${N} chiavi pubbliche`,
      yChart: (N) => `Quota di 1 nei 256 bit di y, su ${N} chiavi pubbliche`,
      distanceChart: (d, c) => `Distanze fra x ‖ y di ${d.N} coppie di chiavi private che differiscono di un bit; tratteggio: Binomiale(512, 1/2)${distanceRangeIt(c)}`,
      homomorphism: (h) => `Struttura, non un test: (k1 + k2)G = k1G + k2G in ${h.holds} prove su ${h.trials}.`,
      explain: (s) => {
        const p = s.secp256k1.parity;
        const x = s.secp256k1.bitsX;
        const y = s.secp256k1.bitsY;
        const a = s.secp256k1.avalanche;
        const h = s.secp256k1.homomorphism;
        return [
          `La y è dispari ${p.successes} volte su ${p.trials} (${IT.pct(p.rate, 1)}), e i bit di x e di y sono bilanciati: oltre 3 deviazioni standard ${x.beyond3} e ${y.beyond3} su 256, attesi ${IT.num(x.expectedBeyond3, 2)}. Cambiando un solo bit della chiave privata, x ‖ y cambia in media in ${IT.num(a.mean, 1)} bit su 512, con deviazione standard ${IT.num(a.sd, 2)} (attesa ${IT.num(a.expectedSd, 2)}): la moltiplicazione scalare mescola come una funzione casuale.`,
          `Ma è un omomorfismo: (k1 + k2)G = k1G + k2G in ${h.holds} prove su ${h.trials}. Una funzione di hash con questa proprietà sarebbe rotta, perché da H(a) e H(b) si calcolerebbe H(a + b); per secp256k1 è lo scopo, perché ci poggiano le firme, lo scambio di chiavi e la derivazione pubblica di BIP-32. I test sui singoli valori non la vedono: serve il test giusto, che qui è una verifica algebrica. Per questo, dopo la curva, la pipeline mette un hash.`,
        ];
      },
    },
    keccak: {
      intro: `Gli indirizzi sono gli ultimi 20 byte di Keccak-256(x ‖ y). Se Keccak-256 si comporta come una funzione casuale, bit e byte degli indirizzi sono uniformi, e cambiare un bit qualsiasi dell’ingresso cambia ogni bit dell’uscita con probabilità 1/2 (il criterio di valanga stretto, SAC): la distanza fra le due uscite segue una Binomiale(256, 1/2). Per la valanga si usano ${SAMPLES.keccakInputs} ingressi casuali di 64 byte, come x ‖ y, ognuno con ciascuno dei 512 bit invertito a turno: ${SAMPLES.keccakInputs * 512} coppie.`,
      bitsChart: (N) => `Quota di 1 nei 160 bit degli indirizzi, su ${N} indirizzi`,
      hexChart: (N) => `Prima cifra esadecimale di ${N} indirizzi; tratteggio: ${N}/16`,
      distanceChart: (d, c) => `Distanze fra Keccak-256(x) e Keccak-256(x con un bit invertito), ${d.N} coppie; tratteggio: Binomiale(256, 1/2)${distanceRangeIt(c)}`,
      heatmap: 'Matrice del SAC a blocchi: righe, 32 blocchi di 16 bit d’ingresso; colonne, 32 blocchi di 8 bit d’uscita. Ogni cella è il punteggio z della frequenza di cambiamento rispetto a 1/2 (2048 misure): blu sotto, rosso sopra, scala ±4.',
      explain: (s) => {
        const k = s.keccak;
        const a = k.avalanche;
        const rates = a.perOutput.rates;
        return [
          `Gli indirizzi delle ${k.addressBits.N} chiavi hanno bit bilanciati (${k.addressBits.beyond3} su 160 oltre 3 deviazioni standard), e la prima cifra esadecimale e i byte sono uniformi: nulla della struttura del punto sopravvive all’hash.`,
          `Le ${a.pairs} distanze hanno media ${IT.num(a.mean, 2)} (attesa 128) e deviazione standard ${IT.num(a.sd, 2)} (attesa 8). Ogni bit d’uscita cambia con una frequenza fra ${IT.num(Math.min(...rates), 3)} e ${IT.num(Math.max(...rates), 3)} (attesa 0,5; ${a.perOutput.beyond3} bit su 256 oltre 3 deviazioni standard), ogni bit d’ingresso cambia in media metà dell’uscita, e la mappa a blocchi non mostra righe né colonne: nessuna parte dell’ingresso conta meno delle altre. Keccak-f raggiunge la valanga completa dopo pochi dei suoi 24 round; gli altri sono margine contro attacchi più sottili, che infatti funzionano solo su versioni ridotte.`,
          `Keccak-256 e SHA3-256 dello stesso ingresso distano in media ${IT.num(k.versusSha3.mean, 1)} bit su 256: il solo byte di padding diverso, 0x01 contro 0x06, basta a renderle due funzioni indipendenti, come vuole la separazione di dominio (sezione 4.2).`,
        ];
      },
    },
    eip55: {
      intro: `In un indirizzo uniforme ogni cifra esadecimale è una lettera (a-f) con probabilità 6/16 = 3/8: il numero di lettere segue una Binomiale(40, 3/8), con media 15. Ogni lettera porta un bit di controllo, la sua maiuscola, deciso da Keccak-256 dell’indirizzo: in media 15 bit, ma con molta variabilità da un indirizzo all’altro. Campioni: gli indirizzi delle ${SAMPLES.keys} chiavi e ${SAMPLES.addressTypos} errori di battitura.`,
      lettersChart: (N) => `Numero di lettere in ${N} indirizzi; tratteggio: Binomiale(40, 3/8)`,
      explain: (s) => {
        const e = s.eip55;
        const N = e.letters.test.N;
        const few = addressesWithAtMost(s, 10);
        const t = e.typos;
        return [
          `I ${N} indirizzi hanno in media ${IT.num(e.letters.mean, 2)} lettere, e il ${IT.pct(e.uppercase.rate, 1)} delle lettere è maiuscolo. ${few} indirizzi su ${N} (${IT.pct(few / N, 1)}) hanno 10 lettere o meno, quindi al più 10 bit di controllo.`,
          'Un errore di battitura su un carattere dà un altro indirizzo, con un hash indipendente: ogni sua lettera ha la maiuscola giusta con probabilità 1/2, e l’errore passa con probabilità 2^-L, dove L è il numero di lettere. In media su L ~ Binomiale(40, 3/8), E[2^-L] = (5/8 + 3/8 · 1/2)^40 = (13/16)^40 ≈ 0,0247%, il valore citato da EIP-55. Non è 2^-15 ≈ 0,003%, perché per la disuguaglianza di Jensen gli indirizzi con poche lettere pesano molto: un indirizzo senza lettere, con probabilità (5/8)^40 ≈ 7 · 10^-9, non ha alcun checksum.',
          `Nella simulazione, ${t.trials} errori di battitura (un carattere sostituito da un’altra cifra esadecimale, con le lettere in maiuscolo o minuscolo a caso): ${t.passed} accettati, ${IT.num(t.expected, 1)} attesi per un hash ideale, dato il numero di lettere di ciascun indirizzo sbagliato. Il tasso osservato, ${IT.pct(t.passed / t.trials, 4)}, si confronta con lo ${IT.pct(t.exactRate, 4)} della formula; rispetto al checksum di 12 parole di BIP-39, che lascia passare un errore su 16, EIP-55 è circa 250 volte più severo, senza aggiungere caratteri.`,
        ];
      },
    },
    summary: {
      intro: (sum, smallestLabel) =>
        `${sum.count} test, ciascuno al livello α = ${IT.num(SIGNIFICANCE, 2)}. Anche se ogni funzione fosse ideale, ci si aspetterebbero in media ${IT.num(sum.count * SIGNIFICANCE, 1)} rifiuti per puro caso; qui ${sum.rejected === 0 ? 'nessuno' : sum.rejected}. Il p-value più piccolo è ${IT.pval(sum.smallest.result.pValue)} (${smallestLabel}); la correzione di Bonferroni, che tiene sotto il 5% la probabilità anche di un solo falso rifiuto, abbasserebbe la soglia a ${IT.num(SIGNIFICANCE, 2)}/${sum.count} ≈ ${IT.num(sum.bonferroni, 4)}.`,
      cols: { step: 'Passaggio', hypothesis: 'Ipotesi nulla H₀', p: 'p-value', verdict: 'Esito' },
      after: [
        'I passaggi pseudocasuali, SHA-256 nel checksum, PBKDF2, HMAC-SHA512 e Keccak-256, si comportano come funzioni casuali, nei limiti di ciò che campioni di queste dimensioni possono vedere. La struttura c’è dove è voluta, nelle parole, che codificano i bit, e nella curva, che è un omomorfismo; e si vede solo con il test giusto.',
        'Ciò che i test non possono dire è che la pipeline sia sicura. Un contatore cifrato con AES e una chiave nota supera tutti questi test ed è invertibile da chiunque; la sicurezza dei passaggi poggia su decenni di crittoanalisi, non sulla statistica. I test servono a trovare errori grossolani, e la storia ne offre di istruttivi: nel 2023 il comando bx seed di Libbitcoin Explorer generava l’entropia di BIP-39 con un Mersenne Twister inizializzato da 32 bit dell’orologio. Ogni frase era formalmente perfetta e, presa da sola, statisticamente impeccabile; ma le frasi possibili erano solo 2^32, e i fondi sono stati rubati (l’incidente "Milk Sad"). Il difetto non stava nelle uscite ma nello spazio da cui provenivano: un test sulle uscite lo vedrebbe solo con circa 2^16 frasi, cercando ripetizioni.',
      ],
    },
  },
  history: {
    intro: 'La consegna chiede l’ordine storico approssimativo di sette tappe, evidenziate qui sotto; le altre date servono a collocarle: da dove vengono le idee, e perché Ethereum usa proprio queste versioni.',
    legend: { task: 'tappa della consegna', context: 'contesto' },
    events: [
      { year: '1976', task: false, title: 'Diffie e Hellman', text: 'Con "New Directions in Cryptography" nasce l’idea della crittografia a chiave pubblica: due parti concordano un segreto su un canale pubblico, e la firma digitale diventa concepibile.' },
      { year: '1977', task: true, title: 'RSA', text: 'Rivest, Shamir e Adleman: il primo sistema pratico di cifratura e firma a chiave pubblica, fondato sulla difficoltà di fattorizzare. Ethereum non lo usa, ma ne eredita lo schema: chiave privata, chiave pubblica, firme che chiunque può verificare.' },
      { year: '1985', task: false, title: 'Curve ellittiche', text: 'Koblitz e Miller propongono, indipendentemente, il gruppo dei punti di una curva ellittica: la stessa sicurezza di RSA con chiavi molto più corte, 256 bit contro circa 3072.' },
      { year: '1996-1997', task: false, title: 'RIPEMD-160 e HMAC', text: 'RIPEMD-160 (1996) dà le impronte di 4 byte delle chiavi estese di BIP-32. HMAC (Bellare, Canetti e Krawczyk; RFC 2104, 1997) trasforma una funzione di hash in un MAC e in una funzione pseudocasuale con chiave: è il cuore di PBKDF2 e di BIP-32.' },
      { year: '1999-2000', task: false, title: 'PBKDF2, ECDSA e secp256k1', text: 'PKCS #5 v2.0 (RFC 2898, 2000) definisce PBKDF2, che BIP-39 usa per il seed; ECDSA entra negli standard (ANSI X9.62 nel 1999, FIPS 186-2 nel 2000); SEC 2 (2000) pubblica i parametri di secp256k1, una curva di Koblitz con a = 0 e b = 7.' },
      { year: '2001', task: true, title: 'SHA-2 / SHA-512', text: 'NIST pubblica la famiglia SHA-2, progettata dalla NSA (bozza nel 2001, FIPS 180-2 nel 2002): SHA-256 e SHA-512 hanno la struttura Merkle-Damgård di MD5 e SHA-1.' },
      { year: '2004-2005', task: false, title: 'Attacchi a MD5 e SHA-1', text: 'Wang e colleghi trovano collisioni in MD5 e un attacco teorico a SHA-1. SHA-2 resiste, ma ha la stessa struttura: NIST decide di cercare un’alternativa diversa.' },
      { year: '2007-2012', task: false, title: 'Il concorso SHA-3', text: 'Un concorso pubblico con 64 proposte, sul modello di quello che aveva scelto AES. Nel 2012 vince Keccak (Bertoni, Daemen, Peeters e Van Assche), una funzione a spugna.' },
      { year: '2008-2009', task: false, title: 'Bitcoin', text: 'Il documento di Satoshi Nakamoto (2008) e la rete (2009): secp256k1, firme ECDSA, indirizzi da SHA-256 e RIPEMD-160. I primi wallet conservano chiavi casuali indipendenti, e ogni nuova chiave richiede un nuovo backup.' },
      { year: '2012', task: true, title: 'BIP-32', text: 'Pieter Wuille introduce i wallet deterministici gerarchici: un seed, un albero di chiavi, chiavi pubbliche estese per i wallet in sola lettura. Un solo backup, per sempre.' },
      { year: '2013', task: true, title: 'BIP-39', text: 'Palatinus, Rusnak, Voisine e Bowe (tra loro i fondatori di Trezor): il seed diventa una frase di 12-24 parole con checksum, da trascrivere a mano. Alla fine dello stesso anno Vitalik Buterin scrive il white paper di Ethereum.' },
      { year: '2014', task: true, title: 'BIP-44', text: 'Palatinus e Rusnak fissano la struttura dei percorsi (scopo, moneta, account, catena, indice), con i tipi di moneta del registro SLIP-44: 60 per Ethereum. Lo stesso anno lo yellow paper di Gavin Wood specifica Ethereum, con Keccak-256 come funzione di hash.' },
      { year: '2015', task: true, title: 'SHA-3', text: 'FIPS 202: Keccak diventa SHA-3, con un padding che separa i domini delle diverse funzioni. Ethereum, in rete dal 30 luglio, una settimana prima della pubblicazione, era già legato alla versione del concorso: usa Keccak-256, non SHA3-256.' },
      { year: '2016', task: true, title: 'EIP-55', text: 'Buterin e Van de Sande: il checksum nelle maiuscole degli indirizzi, compatibile con tutto il software esistente. Lo stesso anno EIP-2 accetta solo firme con s ≤ n/2 ed EIP-155 aggiunge l’identificativo della rete alle firme.' },
    ],
    after: 'Letta in ordine, la pipeline è stratificata nel tempo. I fondamenti matematici (1976-1985) precedono di trent’anni le criptovalute; le primitive (HMAC, PBKDF2, ECDSA, SHA-2, secp256k1) sono standard dei primi anni 2000, scelti da Bitcoin nel 2009 ed ereditati da Ethereum; i BIP del 2012-2014 risolvono un problema nato con Bitcoin, la gestione di molte chiavi. Ethereum aggiunge Keccak-256 (2014-2015) ed EIP-55 (2016). Per questo il seed di un wallet Ethereum passa per la chiave "Bitcoin seed" e per un registro di monete: la gestione delle chiavi è ereditata, l’indirizzo è di Ethereum.',
    sha: {
      intro: 'SHA-2 e SHA-3 appartengono entrambe alle funzioni di hash crittografiche, e sono imparentate dalla storia più che dalla struttura. La tabella le mette a confronto, con la variante di Keccak usata da Ethereum.',
      cols: ['', 'SHA-256 / SHA-512 (SHA-2)', 'Keccak-256 (Ethereum)', 'SHA3-256 (FIPS 202)'],
      rows: [
        ['Origine', 'NSA; NIST, FIPS 180-2, 2001-2002', 'Bertoni, Daemen, Peeters e Van Assche; vincitore del concorso SHA-3, 2012', 'NIST, FIPS 202, 2015'],
        ['Costruzione', 'Merkle-Damgård: una funzione di compressione (Davies-Meyer) applicata a ogni blocco', 'Spugna sulla permutazione Keccak-f[1600]', 'La stessa spugna'],
        ['Stato interno', '256 / 512 bit, quanto l’uscita', '1600 bit: rate 1088 più capacità 512', 'Uguale'],
        ['Blocco e round', '512 bit e 64 round / 1024 bit e 80 round', '1088 bit (136 byte), 24 round', 'Uguale'],
        ['Padding', 'Un bit 1, zeri, poi la lunghezza del messaggio (64 / 128 bit)', 'pad10*1: primo byte 0x01, ultimo 0x80', 'Suffisso 01, poi pad10*1: primo byte 0x06'],
        ['Length extension', 'Sì: da H(m) e dalla lunghezza di m si calcola H(m ‖ padding ‖ m′)', 'No: la capacità non esce mai', 'No'],
        ['In questa pipeline', 'SHA-512 in HMAC (BIP-32) e PBKDF2 (BIP-39); SHA-256 nel checksum di BIP-39, in Base58Check e nelle impronte', 'Indirizzi, EIP-55, transazioni', 'Nessuno: qui solo per confronto'],
      ],
      digestsTitle: 'La stessa spugna, due padding: gli hash della stringa vuota',
      digestLabel: (name) => `${name}("")`,
      paras: [
        'SHA-2 (2001) estende la struttura di MD5 e SHA-1: una funzione di compressione iterata alla Merkle-Damgård, il cui stato finale è l’hash. Dopo gli attacchi del 2004-2005 a MD5 e SHA-1, NIST non ha cercato un sostituto di SHA-2, che resiste ancora, ma un’alternativa con una struttura diversa, così che un progresso contro l’una non colpisse anche l’altra. Il concorso (2007-2012) lo ha vinto Keccak, una funzione a spugna: uno stato di 1600 bit, di cui a ogni passo si assorbono 1088 bit di messaggio (la rate), mentre gli altri 512 (la capacità) non vengono mai letti né scritti dall’esterno e determinano la sicurezza, c/2 = 256 bit contro gli attacchi generici.',
        'Keccak-256 e SHA3-256 differiscono solo nel padding. Nella bozza di FIPS 202 (2014) NIST ha aggiunto prima del padding pad10*1 due bit di separazione di dominio, 01 per SHA-3 e 1111 per le funzioni SHAKE, così che funzioni diverse costruite sulla stessa permutazione non diano mai la stessa uscita. Ethereum, progettato in quegli stessi mesi, aveva già adottato la versione del concorso. Con lo stesso messaggio il blocco finale cambia, 0x01 diventa 0x06, e la permutazione fa il resto: le uscite non hanno nulla in comune. Per questo nel software di Ethereum la funzione si chiama keccak256 (Solidity ha eliminato l’alias sha3 nella versione 0.5.0), e una libreria "SHA-3" qualsiasi darebbe indirizzi sbagliati.',
        'La struttura cambia anche le garanzie. In SHA-256 l’uscita è l’intero stato interno: chi conosce H(m) e la lunghezza di m può continuare il calcolo e ottenere H(m ‖ padding ‖ m′) senza conoscere m. Per questo un MAC con SHA-2 si costruisce con HMAC, due hash annidati, come in BIP-32 e in PBKDF2. In Keccak la capacità non viene mai emessa: niente length extension, e un MAC può essere semplicemente l’hash di chiave e messaggio (KMAC).',
      ],
    },
  },
  discussion: {
    why: {
      intro: 'La consegna elenca quattro gruppi con quattro scopi. Ognuno richiede proprietà che gli altri non hanno, o che anzi non devono avere.',
      cols: { parts: 'Componenti', purpose: 'Scopo', instead: 'Perché non un’altra tecnica' },
      rows: [
        {
          parts: 'BIP-39 / BIP-32 / BIP-44',
          purpose: 'Gestione e derivazione delle chiavi: un solo segreto, trascrivibile a mano, da cui derivare in modo riproducibile infinite chiavi, organizzate per moneta e account.',
          instead: 'Una chiave casuale per ogni indirizzo vorrebbe un backup per ogni chiave. Un hash del seed basterebbe a derivare chiavi private, ma non chiavi pubbliche senza segreti (la xpub sfrutta la struttura della curva), né parole con checksum e una derivazione volutamente lenta.',
        },
        {
          parts: 'secp256k1',
          purpose: 'La relazione fra chiave privata e pubblica e le firme digitali: chiunque verifica, solo il proprietario firma.',
          instead: 'Un hash è a senso unico, ma da solo non permette di verificare una firma senza rivelare il segreto (le firme basate su hash esistono, ma sono grandi migliaia di byte o usa-e-getta). Serve una struttura algebrica: l’omomorfismo.',
        },
        {
          parts: 'Keccak-256',
          purpose: 'Hashing: un identificatore corto, uniforme e senza struttura per la chiave pubblica, e le impronte di transazioni, blocchi e dati.',
          instead: 'La chiave pubblica è lunga (64 byte) e strutturata; l’hash la comprime e ne cancella la struttura. Una funzione con struttura algebrica, come la curva, non può fare da hash.',
        },
        {
          parts: 'EIP-55',
          purpose: 'Checksum: intercettare gli errori di chi scrive o copia un indirizzo.',
          instead: 'Non deve resistere ad attacchi ma costare nulla: nessun carattere in più, compatibile con il software esistente. Una firma o un MAC non servirebbero, perché l’errore lo fa una persona, e un attaccante calcola comunque il checksum giusto del proprio indirizzo.',
        },
      ],
      after: [
        'Le proprietà richieste sono in conflitto, e nessun algoritmo le ha tutte: una firma ha bisogno di struttura algebrica, un hash della sua assenza; una chiave deve essere lunga e imprevedibile, un checksum corto e calcolabile da chiunque; la generazione deve essere casuale, la derivazione deterministica. L’esercizio 1 lo ha mostrato in piccolo: la moltiplicazione scalare è a senso unico, ma ha troppa struttura per fare da hash.',
        'Separare i ruoli ha anche vantaggi d’ingegneria: ogni strato si analizza, si standardizza e si sostituisce da solo. EIP-55 è arrivato nel 2016 senza cambiare il protocollo; un wallet può cambiare lista di parole o percorso senza toccare la curva; e se un computer quantistico risolvesse il logaritmo discreto (algoritmo di Shor) andrebbero sostituite le firme, mentre agli hash l’algoritmo di Grover toglierebbe al più metà dei bit di sicurezza. Anche dove la funzione è la stessa, come HMAC-SHA512 in BIP-39 e in BIP-32, chiavi e dati cambiano da un uso all’altro: è la separazione di dominio, che impedisce a un uso di interferire con l’altro.',
      ],
    },
    fit: [
      'Seguendo i bit: 128 bit di entropia diventano 12 parole (132 bit con il checksum), poi un seed di 512 bit, una chiave privata di 256 bit, una chiave pubblica di 512 bit (x ‖ y), un hash di 256 bit, un indirizzo di 160 bit e infine 40 caratteri con circa 15 bit di checksum nelle maiuscole. Le lunghezze salgono e scendono, la sicurezza no: nessun passaggio deterministico aggiunge entropia, e ognuno può solo conservarla o perderne.',
      'I livelli sono scelti per incastrarsi. 128 bit di entropia corrispondono al livello di sicurezza di secp256k1 (il rho di Pollard richiede circa 2^128 operazioni) e alla resistenza alle collisioni di Keccak-256; l’indirizzo di 160 bit offre 2^160 contro chi cerca una chiave per un indirizzo dato. Una frase di 24 parole porta 256 bit di entropia ma non alza la sicurezza dei fondi oltre i circa 128 bit della curva: dà margine contro un generatore difettoso.',
      'Ogni passaggio ha un ruolo, e il successivo lo presuppone. BIP-39 rende il segreto trascrivibile e controllabile; PBKDF2 lo rallenta e lo separa dalle parole; BIP-32 lo moltiplica in un albero, con la xpub per chi deve solo osservare; BIP-44 rende l’albero uguale per tutti i wallet; secp256k1 lega a ogni chiave privata una chiave pubblica che verifica le firme; Keccak-256 comprime la chiave pubblica in un identificatore uniforme; EIP-55 protegge dagli errori chi lo copia. Statisticamente la catena alterna funzioni pseudocasuali, le cui uscite superano i test della sezione 3, e trasformazioni strutturate (le parole, la curva, le maiuscole), la cui struttura è voluta.',
      'La catena funziona anche all’indietro, quando si spende: il wallet firma con k (ECDSA, di solito con un nonce deterministico secondo RFC 6979), la rete ricava K dalla firma e dal bit di recupero, ne calcola Keccak-256 e prende gli ultimi 20 byte come mittente. Ogni primitiva della pipeline ricompare, nel verso opposto.',
    ],
    conclusion: (sum) => [
      'La pipeline di un wallet Ethereum è una catena di standard nati in tempi e per problemi diversi: la gestione delle chiavi viene da Bitcoin (BIP-32, BIP-39, BIP-44, e la chiave di HMAC "Bitcoin seed" lo ricorda), la curva e le firme dagli standard dei primi anni 2000, l’hash da un concorso pubblico vinto nel 2012 ma adottato prima della standardizzazione, il checksum da una proposta di Ethereum del 2016. Ogni anello è stato verificato qui con i vettori ufficiali, e si può verificare con un wallet reale.',
      'Le cinque categorie della consegna corrispondono a cinque garanzie diverse: imprevedibilità (generazione), riproducibilità (derivazione), verificabilità senza segreto (chiave pubblica), compressione senza struttura (hash), rilevazione degli errori umani (checksum); la codifica non garantisce nulla, rende i bit leggibili. Nessun algoritmo singolo le offre tutte, perché alcune si escludono: la firma vuole struttura, l’hash ne vuole l’assenza.',
      `Statisticamente, i passaggi pseudocasuali sono indistinguibili da funzioni casuali ${sum === null ? 'nei test della sezione 3' : sum.rejected === 0 ? `in tutti i ${sum.count} test` : `in ${sum.count - sum.rejected} test su ${sum.count} (un rifiuto ogni venti test è atteso per caso)`}, e l’unica struttura misurata, l’omomorfismo della curva, è quella voluta. Ma la sezione 3 ha mostrato anche il limite del metodo: le dipendenze che contano (la xpub con una chiave figlia, un generatore con pochi semi) passano per segreti o per lo spazio degli ingressi, dove i test sulle uscite non guardano. La sicurezza di un wallet si decide nel primo passaggio, la generazione dell’entropia, e nella custodia della frase; il resto è matematica deterministica, verificabile, e qui verificata.`,
    ],
  },
  download: {
    title: 'Scarica il codice',
    text: 'Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese: dopo aver estratto l’archivio si apre con un doppio clic su index.html, anche offline. Con node homework2.js stampa nel terminale la pipeline, i vettori di test e le statistiche; --mnemonic, --passphrase, --index e --path cambiano l’input.',
    contents: 'Contenuto: index.html, style.css, homework2.js (pipeline, verifiche e statistiche), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework1.2',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'Dalla frase mnemonica all’indirizzo Ethereum: hashing, derivazione delle chiavi e primitive crittografiche.',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
    noscript: 'Questo programma ha bisogno di JavaScript.',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', 'n/a');

/** The line of numbers under a hypothesis test, whatever its kind. */
function testLineEn(t) {
  const F = EN;
  switch (t.kind) {
    case 'chi2':
      return t.classes === undefined
        ? `Σz² = ${F.num(t.chi2, 1)}, chi-square with ${t.df} degrees of freedom, p = ${F.pval(t.pValue)}`
        : `χ² = ${F.num(t.chi2, 1)} over ${t.classes} classes (${t.df} degrees of freedom), p = ${F.pval(t.pValue)}`;
    case 'binomial':
      return `${t.successes} of ${t.trials} = ${F.pct(t.rate, 2)} (expected ${F.pct(t.expectedRate, 2)}), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'poisson':
      return `${t.observed} observed, ${F.num(t.expected, 2)} expected (exact Poisson test), p = ${F.pval(t.pValue)}`;
    case 'z':
      return `mean ${F.num(t.mean, 2)} (expected ${t.expectedMean}), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'permutation':
      return `N·Σφ² = ${F.num(t.statistic, 1)}, p = ${F.pval(t.pValue)} over ${t.sims} permutations`;
    default:
      return `p = ${F.pval(t.pValue)}`;
  }
}

const distanceRangeEn = (c) => (c.width > 1 ? `; from ${c.lo} to ${c.hi}, classes of ${c.width} values` : `; from ${c.lo} to ${c.hi}`);

const en = {
  fmt: EN,
  ui: {
    index: 'Contents',
    indexTitle: 'Contents of the homework',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Computing...',
    language: 'Language',
    error: (m) => `Error: ${m}`,
  },
  sections: {
    assignment: '0. The assignment',
    pipeline: '1. TASK: the wallet pipeline, from the sentence to the address',
    input: '1.1 Sentence, passphrase and path',
    bip39: '1.2 BIP-39: from the sentence to the seed',
    bip32: '1.3 BIP-32: hierarchical deterministic keys',
    bip44: '1.4 BIP-44: standard derivation paths',
    secp256k1: '1.5 secp256k1: from the private key to the public key',
    keccak: '1.6 Keccak-256: from the public key to the address',
    eip55: '1.7 EIP-55: the checksum in the letter case',
    verify: '1.8 Checking against the official test vectors',
    wallets: '1.9 Trying it with a real wallet',
    categories: '2. Generation, derivation, public key, hashing, checksum and encoding',
    stats: '3. Statistical properties',
    statsBip39: '3.1 BIP-39: words and checksum',
    statsSeed: '3.2 The seed: PBKDF2-HMAC-SHA512',
    statsBip32: '3.3 BIP-32: the child keys',
    statsSecp: '3.4 secp256k1: the public keys',
    statsKeccak: '3.5 Keccak-256: addresses and avalanche effect',
    statsEip55: '3.6 EIP-55: letters, upper case and typos',
    statsSummary: '3.7 Summary of the tests',
    history: '4. Historical context',
    timeline: '4.1 Timeline',
    sha: '4.2 SHA-2 / SHA-512 and Keccak / SHA-3',
    discussion: '5. Discussion',
    why: '5.1 Why several techniques instead of one algorithm',
    fit: '5.2 How the steps fit together',
    conclusion: '5.3 Conclusions',
  },
  assignment: {
    intro: [
      'The assignment asks to check the cryptographic pipeline through which an Ethereum wallet goes from a mnemonic sentence to an address, and to describe the role and purpose of every standard and primitive along the way: BIP-39, BIP-32, BIP-44, secp256k1, Keccak-256 and EIP-55. It then asks to distinguish key generation and key derivation, public-key cryptography, hashing, checksums and encoding, to discuss how the steps fit together and which statistical properties they have, and to place these technologies in their historical context.',
      'The page follows that order. Section 1 walks through the pipeline one step at a time, with values computed live in the browser by an implementation written from scratch and checked against the official test vectors; sentence, passphrase and path can be changed, and the result can be compared with a real wallet. Section 2 distinguishes the five categories, section 3 measures the statistical properties of every step with hypothesis tests, section 4 rebuilds the timeline and the relation between SHA-2 and Keccak/SHA-3, and section 5 discusses why so many different techniques are needed and how they fit together. The charts move: they zoom and pan (ctrl + wheel, or a rectangle dragged; double click for the whole chart again), the bars by whole groups and the heatmaps by rows and columns.',
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As it was assigned.',
  },
  pipeline: {
    intro: [
      'An Ethereum wallet does not store keys: it stores an initial secret and recomputes the keys whenever they are needed. The secret is a sentence of 12 to 24 words (BIP-39), which becomes a 512-bit seed; the seed grows a tree of keys (BIP-32), where a standard path (BIP-44) picks the branch of each account. The chosen private key gives the public key on the secp256k1 curve, the public key gives the address through Keccak-256, and the address is written with the EIP-55 checksum.',
      'Every function of the pipeline is written from scratch in JavaScript, with no libraries, from the documents of the standards: SHA-256, SHA-512, HMAC, PBKDF2, RIPEMD-160, the Keccak-f[1600] permutation, secp256k1 arithmetic, Base58Check. The diagram shows the values of the sentence chosen in 1.1; each step leads to its section.',
    ],
    flowTitle: 'The pipeline, with the values of the chosen sentence',
    nodes: {
      mnemonic: 'Mnemonic sentence',
      seed: 'Seed, 512 bits',
      privateKey: 'Private key, 256 bits',
      publicKey: 'Public key x ‖ y, 512 bits',
      address: 'Ethereum address, 160 bits',
      checksummed: 'Checksummed address',
    },
    arrows: {
      bip39: 'BIP-39: PBKDF2-HMAC-SHA512',
      bip32: 'BIP-32 / BIP-44: HMAC-SHA512 along the path',
      secp256k1: 'secp256k1: K = kG',
      keccak: 'Keccak-256, last 20 bytes',
      eip55: 'EIP-55: upper case from the hash',
    },
    stale: 'Values of the last valid input: the fields in 1.1 contain an error.',
  },
  input: {
    intro: 'The starting sentence was drawn at random once and for all, with a cryptographic generator, for this homework: whoever opens the page sees the same values, and node homework2.js prints the same numbers. The "Test sentence" button loads instead the public sentence of Hardhat and Foundry, whose accounts are known to everybody and serve for the comparison with the wallets in 1.9. A random sentence can also be generated, a passphrase added and the path of a wallet chosen.',
    mnemonicLabel: 'Mnemonic sentence (BIP-39, English list)',
    useTest: 'Test sentence',
    random: (n) => `Generate ${n} words`,
    randomNote: 'Generated sentences use the browser’s cryptographic generator (crypto.getRandomValues): they are truly random, but they remain test sentences, shown on a web page.',
    passphraseLabel: 'Passphrase (optional)',
    passphraseHint: 'The "25th word" of BIP-39: it goes into the PBKDF2 salt and changes the whole seed. The most common wallets leave it empty.',
    presetLabel: 'Derivation path',
    presets: {
      bip44: "MetaMask, Rabby, Rainbow, Trezor, Exodus: m/44'/60'/0'/0/i",
      ledgerLive: "Ledger Live: m/44'/60'/i'/0/0",
      ledgerLegacy: "Ledger (old app), MyEtherWallet: m/44'/60'/0'/i",
      custom: 'Custom path',
    },
    indexLabel: 'Index i',
    indexHint: (max) => `From 0 to ${max}; in wallets it is account i + 1 (Account 1 is i = 0).`,
    indexError: {
      empty: 'Type an index.',
      notInteger: (t) => `"${t}" is not an integer written in digits.`,
      range: (max) => `The index goes from 0 to ${max}.`,
    },
    pathLabel: 'Path',
    pathHint: `In the form m/44'/60'/0'/0/0: an apostrophe (or h) marks a hardened index; at most ${MAX_PATH_DEPTH} levels, each index below 2^31.`,
    pathError: {
      empty: 'Type a path.',
      format: "Not a path: it starts with m and goes on with /number, optionally followed by ' or h.",
      depth: `Too many levels: at most ${MAX_PATH_DEPTH}.`,
      range: 'An index is too large: each must stay below 2^31 = 2147483648, because the top bit marks hardened indices.',
    },
    status: {
      valid: (a) => `Valid sentence: ${a.count} words, ${a.entropy.length * 8} bits of entropy and ${a.checksum.length} of checksum.`,
      empty: 'Type a sentence of 12, 15, 18, 21 or 24 words.',
      unknown: (list) =>
        `Not in the English BIP-39 list: ${list
          .map((u) => `"${u.word}" (word ${u.position}${u.suggestions.length ? `; maybe ${u.suggestions.join(', ')}` : ''})`)
          .join('; ')}.`,
      length: (n) => `${n} ${n === 1 ? 'word' : 'words'}: BIP-39 wants 12, 15, 18, 21 or 24.`,
      checksum: (a) =>
        `All the words are in the list, but the checksum does not match: the last ${a.checksum.length} bits are ${a.checksum}, the first ${a.checksum.length} bits of SHA-256(entropy) are ${a.expectedChecksum}. A wallet would refuse this sentence (details in 1.2).`,
    },
    stale: 'While the fields contain an error, the computed values stay those of the last valid input.',
    testBadge: (address) => `Test values: the public sentence of Hardhat and Foundry, no passphrase, the MetaMask path, index 0. Expected address: ${address}.`,
    defaultBadge: (address) => `Starting values: the sentence drawn for this homework, no passphrase, the MetaMask path, index 0. Expected address, also computed with the ethers 6.13.5 library: ${address}.`,
    customBadge: 'Values different from the starting ones.',
    restore: 'Restore the starting values',
  },
  bip39: {
    intro: [
      'BIP-39 turns a random secret into words a person can write down, and the words into a binary seed. It starts from ENT bits of entropy (128, 160, 192, 224 or 256) produced by a cryptographic generator; it appends CS = ENT/32 checksum bits, the first bits of SHA-256(entropy); the ENT + CS bits are split into groups of 11, and each group is the index of a word in a list of 2048 = 2^11. With 128 bits: 4 checksum bits, 132 bits in all, 12 words; with 256 bits: 8 checksum bits and 24 words.',
      'The English list is built so that the first four letters identify every word and so that it contains no similar words, such as build and built or woman and women: a wallet can complete the words and catch many errors before the checksum is even checked.',
    ],
    wordsTitle: 'The words and their 11 bits',
    cols: { position: '#', word: 'Word', index: 'Index', bits: '11 bits' },
    notInList: 'not in the list',
    moreWords: (n) => `... and ${n} more ${n === 1 ? 'word' : 'words'}, not shown.`,
    bitsTitle: (ent, cs) => `The ${ent + cs} bits of the sentence: ${ent} of entropy and, highlighted, ${cs} of checksum`,
    entropyLabel: (bits) => `Entropy, ${bits} bits`,
    hashLabel: 'SHA-256(entropy)',
    checksumOk: (a) => `Checksum: the last ${a.checksum.length} bits of the sentence, ${a.checksum}, equal the first ${a.checksum.length} bits of SHA-256(entropy). ✓`,
    checksumBad: (a) => `Checksum: the last ${a.checksum.length} bits of the sentence are ${a.checksum}, but the first ${a.checksum.length} bits of SHA-256(entropy) are ${a.expectedChecksum}. ✗`,
    noBits: 'As long as some words are not in the list, or the number of words is not valid, the bits cannot be rebuilt.',
    seedTitle: 'From the sentence to the seed',
    seedFormula: 'seed = PBKDF2-HMAC-SHA512(password = sentence normalized to NFKD, salt = "mnemonic" + passphrase, 2048 iterations, 64 bytes)',
    seedLabel: (hasPassphrase) => (hasPassphrase ? 'Seed, 512 bits, with the chosen passphrase' : 'Seed, 512 bits, without passphrase'),
    after: [
      'The seed is computed from the text of the words, not from the entropy. The checksum does not enter the computation (a sentence with a wrong checksum still has a seed), but BIP-39 asks wallets to refuse it; and the same entropy written with the list of another language gives a different seed. Unicode NFKD normalization makes the same sentence typed on different keyboards identical.',
      'The 2048 iterations slow down by a factor of 2^11 anyone trying candidate sentences or passphrases, but they add no entropy: security stays that of the initial 128 (or 256) bits, and whoever knows 11 words out of 12 finds the last one among 128 candidates. The passphrase adds a second factor: every passphrase gives a valid, different wallet, and without the right one the funds simply do not show up (plausible deniability).',
    ],
  },
  bip32: {
    intro: [
      'BIP-32 builds a tree of keys from a single seed. The root is I = HMAC-SHA512(key = "Bitcoin seed", data = seed): the first 256 bits, IL, are the master private key; the other 256, IR, the chain code, a second secret half that enters every derivation, so that the private key of a node alone is not enough to compute its children.',
      "Child i of a node (k, c) comes from I = HMAC-SHA512(c, data), with k_i = IL + k (mod n) and chain code c_i = IR. For hardened indices, from 2^31 up and written with an apostrophe (44'), the data are 0x00 ‖ k ‖ i and the parent’s private key is needed. For normal ones the data are the parent’s compressed public key ‖ i: so child public keys can also be computed from the parent’s extended public key alone (xpub), with K_i = IL·G + K. This is what lets a watch-only wallet, or a shop’s server, generate ever new addresses without ever touching a private key.",
    ],
    levelsTitle: 'The path, level by level',
    cols: { path: 'Node', kind: 'Derivation', data: 'HMAC-SHA512 data', key: 'Private key k', chain: 'Chain code c' },
    kinds: {
      master: 'master: key "Bitcoin seed", data = seed',
      hardened: 'hardened: 0x00 ‖ parent k ‖ i',
      normal: 'normal: parent K ‖ i',
    },
    extendedTitle: 'The extended keys',
    xprv: (path) => `xprv of node ${path}`,
    xpub: (path) => `xpub of node ${path}`,
    parentXpub: (path) => `xpub of the parent, ${path}`,
    extendedNote: "Base58Check of 78 bytes: version (which makes the text start with xprv or xpub), depth, parent fingerprint (the first 4 bytes of RIPEMD-160(SHA-256) of its public key), index, chain code and key. The xpub of node m/44'/60'/0'/0 is what a watch-only wallet imports to see every address of an account.",
    leakTitle: 'Why the first levels are hardened',
    leak: (d) => [
      `Whoever holds the parent’s xpub (${d.parentPath}) computes alone IL = HMAC-SHA512(c, K ‖ ${d.index}) for the normal child ${d.childPath}: here IL = ${short(d.IL)}. If the private key of that child leaks too, k_i = ${short(d.childKey)}, the parent’s private key is k = k_i - IL (mod n) = ${short(d.recovered)}, ${d.matches ? 'exactly the real one ✓' : 'which however differs from the real one ✗'}. And from the parent follow all the sibling keys.`,
      'With a hardened index the computation is impossible, because IL depends on the parent’s private key. This is why BIP-44 hardens purpose, coin and account: a leak of this kind stays confined to one account, and the xpub of an account says nothing about the others.',
    ],
    leakHardened: 'The last level of the chosen path is hardened: the parent’s xpub and the child key, together, reveal nothing. That is exactly the purpose of hardened derivation.',
    leakMaster: 'The chosen path is m: the master node has no parent, and there is nothing to recover.',
  },
  bip44: {
    intro: "BIP-32 defines the tree, not which branch to use. BIP-44, on top of BIP-43, fixes five levels, m / purpose' / coin_type' / account' / change / address_index, so that different wallets find the same keys from the same sentence and different coins and accounts live in independent branches.",
    levelsTitle: (path) => `The levels of ${path}`,
    roles: {
      purpose: () => 'purpose: the number of the BIP that defines the structure (BIP-43). Hardened.',
      coinType: (v) => `coin type, from the SLIP-44 registry: 0 Bitcoin, 1 the test networks, 60 Ethereum${v === 60 ? '' : ` (here ${v}: not Ethereum)`}. Hardened: different coins in independent branches.`,
      account: () => 'account, numbered from 0. Hardened: the xpub of one account says nothing about the others.',
      change: () => 'chain: 0 external (receiving addresses), 1 internal (change). Ethereum has no change, since it does not use UTXOs, and always uses 0.',
      index: () => 'address index, from 0 up. Normal: the xpub of the previous level generates every address.',
    },
    notStandard: (path) => `${path} does not have the BIP-44 structure: BIP-32 derives it anyway, but a standard wallet would not look for it.`,
    compareTitle: 'The same sentence in different wallets',
    compareIntro: (n) => `Wallets do not all use the same path for account i: MetaMask, Rabby, Rainbow, Trezor and Exodus change the last index, Ledger Live changes the account, the old Ledger app and MyEtherWallet use a four-level path. For i = 0 MetaMask and Ledger Live agree, because the path is the same; from the second account on they diverge. The addresses for i = 0, ..., ${n - 1} of the chosen sentence and passphrase, with the path in use highlighted:`,
    cols: { wallet: 'Wallet', path: 'Path', address: 'Address' },
    presetNames: { bip44: 'MetaMask, Rabby, ...', ledgerLive: 'Ledger Live', ledgerLegacy: 'Old Ledger, MEW' },
    testMark: 'public test account',
    after: [
      'This is why importing the same sentence into another wallet can show an "empty" wallet: the funds are on another branch of the tree. And this is why wallets scan addresses in order and stop after a run of never-used addresses (the BIP-44 gap limit, 20).',
      'Coin type 60 holds for every Ethereum-compatible network (Polygon, Arbitrum, BNB Chain, ...): the same key gives the same address on each of them. It is the signatures, which since 2016 include the network identifier (EIP-155), that stop a transaction valid on one network from being replayed on another.',
    ],
  },
  secp: {
    intro: [
      'secp256k1 is the curve y² = x³ + 7 over the field F_p, with p = 2^256 - 2^32 - 977, defined in 2000 by the SEC 2 standard and chosen by Bitcoin and then by Ethereum. The base point G generates a group of prime order n, just below 2^256, which contains every point of the curve (cofactor 1). The private key is an integer k with 1 ≤ k < n, the public key the point K = kG: the scalar multiplication of Exercise 1, on 256-bit numbers.',
      'Computing K from k costs about 256 doublings and 128 point additions; going back from K to k is the elliptic-curve discrete logarithm, for which the best known algorithm, Pollard’s rho, needs about √n ≈ 2^128 operations. This asymmetry is what makes K publishable: it is used to verify the ECDSA signatures made with k.',
    ],
    constantsTitle: 'The parameters of the curve',
    constants: { p: 'p, the prime of the field', n: 'n, the order of G', Gx: 'x of G', Gy: 'y of G' },
    keyTitle: 'From the private key to the point',
    keyLabel: 'Private key k',
    keyCheck: (ok) => (ok ? '1 ≤ k < n ✓' : '1 ≤ k < n ✗'),
    xLabel: 'x of K = kG',
    yLabel: 'y of K = kG',
    onCurve: (ok) => (ok ? 'y² ≡ x³ + 7 (mod p) ✓' : 'y² ≢ x³ + 7 (mod p) ✗'),
    encodingsTitle: 'The encodings of the public key',
    uncompressed: 'Uncompressed, 65 bytes: 04 ‖ x ‖ y (SEC 1)',
    compressed: (even) => `Compressed, 33 bytes: ${even ? '02' : '03'} ‖ x, because y is ${even ? 'even' : 'odd'}`,
    ethereumForm: 'Ethereum, 64 bytes: x ‖ y without prefix, the input of Keccak-256',
    decompress: (ok) => `From the compressed form, y = (x³ + 7)^((p + 1)/4) mod p, choosing the root with the parity of the prefix${ok ? ': the same y comes back ✓' : ': a different y ✗'}`,
    after: [
      'The compressed form is enough because for every x there are at most two points, (x, y) and (x, p - y), one with even y and one with odd y; and since p ≡ 3 (mod 4) the square root is a single exponentiation. BIP-32 uses the compressed form, in the derivation data and in fingerprints; Ethereum uses the pair x ‖ y without prefix.',
      'Ethereum transactions contain neither the public key nor the sender: they contain the ECDSA signature (r, s) and a recovery bit (v, or yParity) that says which of the two points with abscissa r to use. From the signature the network rebuilds K (ecrecover), computes its address and uses it as the sender. And since with (r, s) also (r, n - s) would be valid, since 2016 Ethereum only accepts s ≤ n/2 (EIP-2): the symmetry P ↔ -P already seen in Exercise 1.',
    ],
  },
  keccak: {
    intro: 'The address is a fingerprint of the public key: the 64 bytes x ‖ y go into Keccak-256, and of the 32 bytes produced the last 20 are kept. The hash does three things: it shortens the identifier (20 bytes instead of 64), it makes it uniform and free of the algebraic structure of the point, and it binds it to the key so that there is no way back.',
    inputLabel: 'Input: x ‖ y, 64 bytes',
    hashLabel: 'Keccak-256(x ‖ y), 32 bytes: the first 12 are dropped, the last 20 (highlighted) are the address',
    addressLabel: 'Address, in lower case',
    sha3Label: 'For comparison, SHA3-256(x ‖ y): same input, same permutation, different padding (section 4.2)',
    after: [
      'Truncating to 160 bits costs security only against collisions. Finding a key for a given address takes about 2^160 attempts; finding two keys with the same address, whatever it is, about 2^80 (the birthday paradox). The second number only matters to someone who can choose both sides, for instance with contract addresses computable in advance; to steal an existing address, the first one is what counts.',
      'Keccak-256 is everywhere in Ethereum: it identifies transactions and blocks, gives the address of contracts (from sender and nonce, or with CREATE2 from a salt and the code), the function selectors (the first 4 bytes of the hash of their signature) and the EIP-55 checksum of the next section.',
    ],
  },
  eip55: {
    intro: [
      'Hexadecimal digits do not distinguish upper and lower case, and EIP-55 uses exactly this freedom. It computes Keccak-256 of the text of the address in lower case (the 40 ASCII characters, without 0x), and every letter a-f of the address becomes upper case if the corresponding hexadecimal digit of the hash is 8 or more, that is, if its top bit is 1. The digits 0-9 do not change.',
      'For software that ignores case the address stays the same, so the scheme is compatible with all earlier software; software that checks it refuses an address with the wrong case.',
    ],
    gridTitle: 'Character by character',
    gridLegend: 'Under every character, the corresponding digit of Keccak-256 of the lower-case address. Upper-case letters (digit from 8 to f) are highlighted; the digits 0-9, which carry no checksum, are grey.',
    hashLabel: 'Keccak-256 of the text of the lower-case address',
    resultLabel: 'Address with the EIP-55 checksum',
    letters: (n) => `${n} ${n === 1 ? 'letter' : 'letters'}, hence ${n} check bits.`,
    checkerTitle: 'Try the check',
    checkerLabel: 'Address to check',
    checkerHint: 'Change a letter’s case, or a character, and watch the result.',
    check: {
      format: 'Not an address: it needs 0x and 40 hexadecimal digits.',
      valid: (same) =>
        same
          ? 'Correct checksum: this is the address computed above. ✓'
          : 'Correct checksum, but it is a different address from the one computed above: if it is a typo, it is one of the rare ones EIP-55 does not see (section 3.6).',
      noChecksum: (same) => `All lower case or all upper case: there is no checksum to check, and a wallet accepts it as it is${same ? ' (it is the address computed above)' : ''}.`,
      invalid: (same, positions) => {
        const list = positions.map((p) => p + 1).join(', ');
        const where = positions.length === 1 ? `the letter in position ${list} should` : `the letters in positions ${list} should`;
        return same
          ? `Same address, wrong case: ${where} have the other case, and a wallet would refuse it. ✗`
          : `A different address from the computed one, and the case does not match (${where} have the other case): the typo has been caught. ✗`;
      },
    },
    after: [
      'Every letter carries one check bit, and an address has 15 letters on average. A typo goes unnoticed with an average probability of 0.0247% (section 3.6), against 6.25% for the checksum of a 12-word sentence; and without adding a single character.',
      'The checksum protects against errors, not attacks: anyone computes the correct form of any address. It does not defend against malware that replaces the address in the clipboard, nor against address poisoning, where the attacker creates an address with the same first and last digits as one the victim uses, hoping it gets copied from the history.',
    ],
  },
  verify: {
    intro: 'Every step, written from scratch, is compared with the published test vectors: the reference digests of the hash functions (FIPS 180-4, RFC 4231, FIPS 202), the BIP-39 vectors of the reference repository (passphrase "TREZOR"), BIP-32 vector 1, the EIP-55 test cases and the known accounts of the test sentence. The computation runs here, in the browser, when the page opens.',
    summary: (ok, total) => (ok === total ? `${ok} of ${total} checks reproduced exactly. ✓` : `${ok} of ${total} checks reproduced; ${total - ok} differ. ✗`),
    groups: {
      hash: 'Hash functions',
      bip39: 'BIP-39: official vectors, passphrase "TREZOR"',
      bip32: 'BIP-32: vector 1, seed 000102...0f',
      ethereum: 'Test sentence: addresses and private keys',
      eip55: 'EIP-55: test cases of the standard',
    },
    details: (n) => `The ${n} checks, one by one`,
    cols: { check: 'Check', expected: 'Expected value', result: 'Result' },
    label: (row) => {
      switch (row.check) {
        case 'entropyToWords':
          return `${row.subject}: entropy → words`;
        case 'wordsToSeed':
          return `${row.subject}: words + "TREZOR" → seed`;
        case 'seedToMaster':
          return `${row.subject}: seed → master xprv`;
        case 'xprv':
        case 'xpub':
          return `${row.subject}: ${row.check}`;
        case 'address':
          return `${row.subject}: address`;
        case 'privateKey':
          return `${row.subject}: private key`;
        case 'checksum':
          return 'checksummed form';
        default:
          return row.subject;
      }
    },
    ok: 'reproduced',
    failed: 'different',
  },
  wallets: {
    intro: 'The assignment suggests trying a real wallet. The test sentence (the "Test sentence" button in 1.1) is public, so it can be imported safely as long as no real funds are sent to it: the wallet must show the same addresses this page computes, and the comparison checks the whole pipeline on real software. The steps below were actually carried out on 13 October 2026, with MetaMask 13.50.0 and Rabby 0.94.11 for Chrome; the labels are those shown by the wallets, which may change them from one version to the next.',
    steps: [
      'Use a separate browser profile, or a browser not used for anything else, with no wallet extensions holding real funds.',
      'MetaMask: "I have an existing wallet", then "Import using Secret Recovery Phrase" (not the Google, Apple or Telegram sign-ins). In "Import a wallet" type or paste the 12 words in the single field and press "Continue"; in "MetaMask password" type the password twice, tick "If I lose this password, MetaMask can’t reset it." and press "Create password"; then "Maybe later" for biometrics, "Continue" and "Open wallet". In this version the import screens stay in English even with the Italian language, because the translation is missing.',
      'At the top appears "Account 1" with 0xf39Fd...92266. For the test sentence MetaMask finds the other accounts by itself, because they have transactions: in the "Accounts" list, Account 2 is 0x70997...c79C8 and Account 3 is 0x3C44C...293BC, that is indices 1 and 2 of this page with the path "MetaMask, Rabby, ...". "Receive" shows the same address on Ethereum, Linea, Base, Arbitrum, BNB Chain, OP and Polygon: coin type 60 of 1.4 holds for all of them.',
      'With a sentence generated here with "Generate" MetaMask shows only Account 1, and "Add account" in the account list creates Account 2 and Account 3, with the addresses of indices 1 and 2 of this page. A sentence with a wrong checksum does not pass: "Continue" stays disabled and "Secret Recovery Phrase not found." appears.',
      'Rabby: "I already have an address", then "Seed Phrase or Private Key"; in the "Seed Phrase" tab ("My seed phrase has 12 words") type the words and press "Next"; in "Set Password" type the password twice and press "Confirm". The "Address Imported" screen shows "Seed Phrase 1 #1" with 0xf39fd6...b92266. With a wrong checksum Rabby answers "The seed phrase is invalid, please check!".',
      'In Rabby, "Add more addresses from this Seed Phrase" opens "Manage Seed Phrase": the full addresses of the sentence, with the networks used, the date of the first transaction and the balance (the accounts of the test sentence have been in use since 2020 on dozens of networks). In "Advanced Settings", "Custom Address HD path" offers "BIP44", "Ledger Live" and "Ledger Legacy": the first three addresses of each match the rows of the table in 1.4, with the test sentence loaded in 1.1.',
      'Rainbow and Exodus, on phone and desktop, have a similar option to restore a wallet from a sentence (not tried here). MetaMask does not ask for the BIP-39 passphrase; Trezor and Ledger offer it as a "hidden wallet", and with a passphrase the same sentence gives completely different addresses (1.2).',
    ],
    tableTitle: 'The expected accounts of the test sentence',
    cols: { account: 'Account', path: 'Path', address: 'Address', check: 'Computed here' },
    accountName: (i) => `Account ${i + 1}`,
    verified: 'Checked on 13 October 2026: MetaMask 13.50.0 shows 0xf39Fd...92266, 0x70997...c79C8 and 0x3C44C...293BC; Rabby 0.94.11 lists in full 0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266, 0x70997970c51812dc3a010c7d01b50e0d17dc79c8 and 0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc. They are the addresses of the table.',
  },
  categories: {
    intro: 'The assignment asks to distinguish five things that live together in the pipeline, sometimes in the same function. The criterion is the purpose, not the algorithm: SHA-256 is a hash function, but in BIP-39 it acts as a checksum; Keccak-256 gives the address and, in EIP-55, the checksum too.',
    cols: { category: 'Category', what: 'What it does', where: 'In the pipeline', properties: 'Properties' },
    rows: [
      {
        key: 'generation',
        name: 'Key generation',
        what: 'Creates a new secret from a random source. It is the only non-deterministic step: everything else is a function of it.',
        where: 'The BIP-39 entropy, 128-256 bits from a cryptographic generator (crypto.getRandomValues, the generator of a hardware wallet); here, the "Generate" buttons.',
        properties: 'Secret and unrepeatable. The security of the whole wallet is the unpredictability of this step: a weak generator makes everything else useless.',
      },
      {
        key: 'derivation',
        name: 'Key derivation',
        what: 'Computes new secrets from a secret, deterministically: same input, same output.',
        where: 'PBKDF2-HMAC-SHA512 (sentence → seed, with 2048 iterations); the HMAC-SHA512 of BIP-32 (seed → master → children) along the BIP-44 path.',
        properties: 'It adds no entropy; it is one-way (hardened children do not lead back to their parents); it allows one backup for infinitely many keys.',
      },
      {
        key: 'publicKey',
        name: 'Public-key cryptography',
        what: 'Binds a private key k to a public one K = kG: K can be published, k signs and K verifies.',
        where: 'secp256k1: private key → public key; ECDSA signatures of transactions; BIP-32 public derivation (K_i = IL·G + K).',
        properties: 'Structured: it is a group homomorphism, and that is what makes signatures possible. One-way only computationally (discrete logarithm).',
      },
      {
        key: 'hashing',
        name: 'Hashing',
        what: 'Compresses any input into a fixed-length fingerprint, resistant to preimages and collisions and indistinguishable from random bits.',
        where: 'Keccak-256 (address, EIP-55); SHA-512 inside HMAC and PBKDF2; SHA-256 (BIP-39 checksum, Base58Check); RIPEMD-160(SHA-256) for BIP-32 fingerprints.',
        properties: 'Public, keyless, not invertible, without algebraic structure.',
      },
      {
        key: 'checksum',
        name: 'Checksum',
        what: 'Adds redundancy to notice accidental transcription or typing errors.',
        where: 'BIP-39 (4-8 bits from SHA-256); EIP-55 (the letter case, from Keccak-256); Base58Check (4 bytes of double SHA-256) in xprv and xpub.',
        properties: 'Public: it protects against errors, not attacks, because anyone computes the checksum of false data. With c check bits a random error passes with probability about 2^-c.',
      },
      {
        key: 'encoding',
        name: 'Encoding',
        what: 'Represents the same bits in another form, for people or programs; it is reversible and hides nothing.',
        where: 'The words (11 bits each), hexadecimal with 0x, the Base58 of xprv and xpub, the point formats (04, 02/03), the EIP-55 letter case.',
        properties: 'Bijective, with no security: a mnemonic sentence is an encoding of the entropy, not an encryption.',
      },
    ],
    after: [
      'Two frequent confusions. The first between generation and derivation: when a wallet "creates a new account" it generates nothing, it derives the next index; this is why a single sentence restores every account, and why whoever knows the sentence knows them all. The second between encoding and encryption: words, hexadecimal and Base58 represent secrets without protecting them; the only protection of a sentence written on paper is the paper.',
      'And one case belongs to two categories: EIP-55 is an encoding (the case does not change the address) that carries a checksum (the case depends on the hash). That is what makes it backward compatible.',
    ],
  },
  stats: {
    intro: [
      'Every step of the pipeline should produce outputs that, seen from outside, cannot be told apart from uniform random bits, except where the structure is intended: the words encode the bits, the public key is a point of the curve, the letter case encodes a checksum. This is checked here with hypothesis tests, step by step.',
      `Unlike Exercise 1, where the population was complete (every multiple of a point on a toy curve), here the inputs are random, independent samples of huge spaces, 2^128 sentences and 2^256 keys: the tests are inferential, and a small p-value would say something about the function, not just about the sample. The inputs come from a generator with a fixed seed (mulberry32, seed ${EXPLORE_SEED}), so the page, the downloadable program and the terminal print the same numbers; the samples are sized so that the computation takes a few seconds.`,
      `Every test has significance level α = ${EN.num(SIGNIFICANCE, 2)} and a null hypothesis H₀ written next to it. A passed test, however, proves nothing about security: it measures the absence of gross defects, not the difficulty of inverting a function (section 3.7).`,
    ],
    verdict: { reject: 'H₀ rejected', notReject: 'H₀ not rejected' },
    testLine: testLineEn,
    steps: { bip39: 'BIP-39', seed: 'Seed', bip32: 'BIP-32', secp256k1: 'secp256k1', keccak: 'Keccak-256', eip55: 'EIP-55' },
    labels: TEST_LABELS, // the same English labels as the command line
    // the label over a chart, for the bar or the cell under the pointer
    // the legends of the bar charts: the bars and the dashed expectation, each a button that hides its part
    legends: {
      words: ['times per word', 'expected if uniform'],
      nibble: ['sentences per checksum', 'expected if uniform'],
      bits: ['share of ones per bit', 'expected 1/2'],
      distances: ['pairs per distance', 'expected from the binomial'],
      firstHex: ['addresses per first digit', 'expected if uniform'],
      letters: ['addresses per number of letters', 'expected from the binomial'],
    },
    // an expectation hidden from the legend (null, or false for the bits) is left out of the label
    tips: {
      word: (index, word, count, expected) => `word ${index}, "${word}": ${count === 1 ? 'once' : `${count} times`}${expected === null ? '' : ` (expected ${EN.approx(expected)})`}`,
      words: (from, to, fromWord, toWord, min, max) => `words from ${from} ("${fromWord}") to ${to} ("${toWord}"): ${min === max ? `${max} times` : `from ${min} to ${max} times`} each`,
      nibble: (value, count, expected) => `checksum ${value.toString(2).padStart(4, '0')} (${value}): ${count} ${count === 1 ? 'sentence' : 'sentences'}${expected === null ? '' : ` (expected ${EN.approx(expected)})`}`,
      of: { seed: 'of the seed', key: 'of the key', x: 'of x', y: 'of y', address: 'of the address' },
      bit: (what, index, fraction, z, withExpected = true) => `bit ${index} ${what}: share of ones = ${EN.num(fraction, 3)}${withExpected ? ' (expected 0.500)' : ''}, z = ${EN.num(z, 2)}`,
      distances: (from, to, count, expected) => {
        let what = from === to ? `distance ${from}` : `distances from ${from} to ${to}`;
        if (from === null) what = `distances up to ${to}`;
        else if (to === null) what = `distances from ${from} up`;
        return `${what}: ${count} ${count === 1 ? 'pair' : 'pairs'}${expected === null ? '' : ` (expected ${EN.approx(expected)})`}`;
      },
      indexKey: (row, from, to, z) => `bit ${row} of the index, bits ${from}-${to} of the key: ${z === null ? 'not defined' : `z = ${EN.num(z, 2)}`}`,
      firstHex: (digit, count, expected) => `first digit ${digit}: ${count} ${count === 1 ? 'address' : 'addresses'}${expected === null ? '' : ` (expected ${EN.approx(expected)})`}`,
      sacBlock: (inFrom, inTo, outFrom, outTo, z) => `input bits ${inFrom}-${inTo}, output bits ${outFrom}-${outTo}: z = ${EN.num(z, 2)}`,
      letters: (n, count, expected) => `${n} ${n === 1 ? 'letter' : 'letters'}: ${count} ${count === 1 ? 'address' : 'addresses'}${expected === null ? '' : ` (expected ${EN.approx(expected)})`}`,
    },
    axes: {
      indexBits: 'index bits',
      keyBits: `key bits, in blocks of ${CORRELATION_BLOCK}`,
      inputBits: 'input bits, in blocks of 16',
      outputBits: 'output bits, in blocks of 8',
    },
    bip39: {
      intro: `If the entropy is uniform, every word is a uniform 11-bit block, and the 2048 words must appear with the same frequency. The last word also holds the checksum: 7 bits of entropy and 4 bits of SHA-256, which for a good hash function are uniform as well. Samples: ${SAMPLES.mnemonics} random sentences, ${SAMPLES.sequences} sequences of random words, ${SAMPLES.wordTypos} sentences with one word replaced.`,
      wordsChart: (N, M) => `Frequency of each of the 2048 words in ${M} sentences (${N} words); dashed: ${N}/2048 ≈ ${EN.num(N / 2048, 2)}`,
      nibbleChart: (M) => `The last 4 bits, the checksum, of the ${M} sentences; dashed: ${M}/16`,
      explain: (s) => {
        const r = s.bip39.randomSequences;
        const t = s.bip39.wordTypos;
        return [
          `Of the ${r.trials} sequences of 12 words drawn at random from the 2048, ${r.successes} have the right checksum (${EN.pct(r.rate, 2)}), against the expected 1/16 = 6.25%: an invented sentence, or one remembered wrong, has one chance in sixteen of looking valid. With 24 words the checksum has 8 bits and the probability drops to 1/256.`,
          `Replacing one random word in ${t.trials} valid sentences, the checksum caught the error in ${EN.pct(t.detected, 2)} of the cases; ${EN.pct(t.rate, 2)} passed, against the expected ${EN.pct(t.expectedRate, 2)}. The expectation is not exactly 1/16: if one of the first 11 words changes, the entropy changes, and the checksum is right again with probability 1/16; if the last one changes, the entropy stays the same in 15 cases out of 2047 (only the checksum bits change, and the sentence is always refused) and changes in the other 2032, of which 127 have the right checksum: (11/12)·(1/16) + (1/12)·(127/2047).`,
          'The BIP-39 checksum is short by design: it is meant to catch transcription errors, not to protect the secret, and every check bit would cost a bit of entropy or one more word. The unique first four letters do the rest: a garbled word is usually not in the list, and is refused before the checksum is even checked.',
        ];
      },
    },
    seed: {
      intro: `The seed is the output of PBKDF2-HMAC-SHA512. For a pseudorandom function every bit is a fair coin, independent of the others, and changing a single bit of the entropy (hence a word, and often the checksum) changes every bit of the seed with probability 1/2: the Hamming distance between the two seeds follows Binomial(512, 1/2), with mean 256 and standard deviation √512/2 ≈ 11.3. Samples: ${SAMPLES.seeds} seeds and ${SAMPLES.seedPairs} pairs.`,
      bitsChart: (N) => `Share of ones in each of the 512 bits, over ${N} seeds; dashed: 0.5`,
      distanceChart: (d, c) => `Hamming distances between the seeds of ${d.N} pairs of sentences whose entropy differs in one bit; dashed: Binomial(512, 1/2)${distanceRangeEn(c)}`,
      explain: (s) => {
        const b = s.seed.bits;
        const a = s.seed.avalanche;
        const biased = 512 * (1 + 4 * 0.05 ** 2 * b.N);
        return [
          `The ${b.N} seeds hold ${b.N * 512} bits, with ${b.beyond3} positions out of 512 more than 3 standard deviations from 1/2 (expected by chance: ${EN.num(b.expectedBeyond3, 2)}). Changing one bit of the entropy, the two seeds differ on average in ${EN.num(a.mean, 1)} bits out of 512, with standard deviation ${EN.num(a.sd, 2)} (expected ${EN.num(a.expectedSd, 2)}), from a minimum of ${a.min} to a maximum of ${a.max}: two almost equal sentences give seeds as independent as two random strings.`,
          `The sample is small by design: every seed costs 2048 iterations of HMAC-SHA512, that is more than 4000 SHA-512 compressions, and that slowness is exactly what PBKDF2 must guarantee. ${b.N} seeds are still enough to see a gross defect: if every bit were 1 with probability 0.55, Σz² would average about ${EN.num(biased, 0)} instead of 512 ± 32, with a p-value of about ${EN.pval(chiSquarePValue(biased, 512))}.`,
        ];
      },
    },
    bip32: {
      intro: `The keys m/44'/60'/0'/0/i of the test sentence, for i from 0 to ${SAMPLES.keys - 1}. Consecutive indices differ in a few bits; they enter HMAC-SHA512 with the parent’s chain code, and k_i = IL + k (mod n). If HMAC behaves as a pseudorandom function, the keys have no visible link with the index: balanced bits, neighbouring keys at distance Binomial(256, 1/2), no correlation between index bits and key bits.`,
      bitsChart: (N) => `Share of ones in each of the 256 bits, over ${N} child keys; dashed: 0.5`,
      distanceChart: (d, c) => `Distances between the keys of indices i and i + 1 (${d.N} pairs); dashed: Binomial(256, 1/2)${distanceRangeEn(c)}`,
      heatmap: (c) => `Correlation between the ${c.inputBits} index bits (rows) and the 256 key bits in blocks of ${CORRELATION_BLOCK} (columns), as a z-score: blue negative, red positive, scale ±4. Without any link every cell is about N(0, 1).`,
      explain: (s) => {
        const b = s.bip32.bits;
        const d = s.bip32.siblings;
        const c = s.bip32.correlation;
        return [
          `The ${b.N} keys have ${b.beyond3} bits out of 256 more than 3 standard deviations away (expected ${EN.num(b.expectedBeyond3, 2)}), and keys of consecutive indices are on average ${EN.num(d.mean, 1)} bits apart out of 256 (expected 128), with standard deviation ${EN.num(d.sd, 2)} against 8: almost equal indices, keys with nothing in common. Adding k (mod n) does not spoil uniformity, because adding a constant modulo n is a bijection; and the keys are uniform in [1, n) instead of [0, 2^256), a difference of one part in 2.7 · 10^38, invisible.`,
          `The heatmap compares each of the ${c.inputBits} index bits with the 256 key bits: ${c.above} correlations out of ${c.inputBits * 256} exceed 3/√(N - 1) in absolute value, against ${EN.num(c.expectedAbove, 2)} expected with no link at all (estimated from the same permutations); the global statistic N·Σφ² = ${EN.num(c.statistic, 1)} has p = ${EN.pval(c.pValue)} over ${c.sims} random permutations of the keys among the indices.`,
          'And yet sibling keys are not independent for everyone. For whoever knows the parent’s xpub, which contains the chain code, every IL_i can be computed and the differences k_i - k_j = IL_i - IL_j (mod n) are known: a single child key reveals all the others (section 1.3). No test on the bits can see it, because the dependence goes through a secret: it is a cryptographic property, not a statistical one.',
        ];
      },
    },
    secp: {
      intro: `The public keys K_i = k_i G of the same ${SAMPLES.keys} keys, and ${SAMPLES.keyPairs} pairs of random private keys that differ in one bit. The coordinates are numbers modulo p, and p is smaller than 2^256 by about 2^32: written on 256 bits they are uniform up to one part in 10^67. The parity of y, that is the 02 or 03 prefix of the compressed form, should be a fair bit, because (x, y) and (x, p - y) are both on the curve and have opposite parity.`,
      xChart: (N) => `Share of ones in the 256 bits of x, over ${N} public keys`,
      yChart: (N) => `Share of ones in the 256 bits of y, over ${N} public keys`,
      distanceChart: (d, c) => `Distances between x ‖ y of ${d.N} pairs of private keys that differ in one bit; dashed: Binomial(512, 1/2)${distanceRangeEn(c)}`,
      homomorphism: (h) => `Structure, not a test: (k1 + k2)G = k1G + k2G in ${h.holds} trials out of ${h.trials}.`,
      explain: (s) => {
        const p = s.secp256k1.parity;
        const x = s.secp256k1.bitsX;
        const y = s.secp256k1.bitsY;
        const a = s.secp256k1.avalanche;
        const h = s.secp256k1.homomorphism;
        return [
          `y is odd ${p.successes} times out of ${p.trials} (${EN.pct(p.rate, 1)}), and the bits of x and y are balanced: more than 3 standard deviations away, ${x.beyond3} and ${y.beyond3} out of 256, ${EN.num(x.expectedBeyond3, 2)} expected. Changing a single bit of the private key, x ‖ y changes on average in ${EN.num(a.mean, 1)} bits out of 512, with standard deviation ${EN.num(a.sd, 2)} (expected ${EN.num(a.expectedSd, 2)}): scalar multiplication mixes like a random function.`,
          `But it is a homomorphism: (k1 + k2)G = k1G + k2G in ${h.holds} trials out of ${h.trials}. A hash function with this property would be broken, since from H(a) and H(b) one would compute H(a + b); for secp256k1 it is the point, because signatures, key exchange and BIP-32 public derivation rest on it. Tests on single values do not see it: it takes the right test, which here is an algebraic check. This is why, after the curve, the pipeline puts a hash.`,
        ];
      },
    },
    keccak: {
      intro: `Addresses are the last 20 bytes of Keccak-256(x ‖ y). If Keccak-256 behaves as a random function, the bits and bytes of the addresses are uniform, and changing any input bit changes every output bit with probability 1/2 (the strict avalanche criterion, SAC): the distance between the two outputs follows Binomial(256, 1/2). The avalanche uses ${SAMPLES.keccakInputs} random 64-byte inputs, like x ‖ y, each with every one of its 512 bits flipped in turn: ${SAMPLES.keccakInputs * 512} pairs.`,
      bitsChart: (N) => `Share of ones in the 160 bits of the addresses, over ${N} addresses`,
      hexChart: (N) => `First hexadecimal digit of ${N} addresses; dashed: ${N}/16`,
      distanceChart: (d, c) => `Distances between Keccak-256(x) and Keccak-256(x with one bit flipped), ${d.N} pairs; dashed: Binomial(256, 1/2)${distanceRangeEn(c)}`,
      heatmap: 'The SAC matrix in blocks: rows, 32 blocks of 16 input bits; columns, 32 blocks of 8 output bits. Every cell is the z-score of the change frequency against 1/2 (2048 measurements): blue below, red above, scale ±4.',
      explain: (s) => {
        const k = s.keccak;
        const a = k.avalanche;
        const rates = a.perOutput.rates;
        return [
          `The addresses of the ${k.addressBits.N} keys have balanced bits (${k.addressBits.beyond3} out of 160 more than 3 standard deviations away), and their first hexadecimal digit and their bytes are uniform: nothing of the structure of the point survives the hash.`,
          `The ${a.pairs} distances have mean ${EN.num(a.mean, 2)} (expected 128) and standard deviation ${EN.num(a.sd, 2)} (expected 8). Every output bit changes with a frequency between ${EN.num(Math.min(...rates), 3)} and ${EN.num(Math.max(...rates), 3)} (expected 0.5; ${a.perOutput.beyond3} bits out of 256 more than 3 standard deviations away), every input bit changes half of the output on average, and the block map shows no rows or columns: no part of the input counts less than the others. Keccak-f reaches full avalanche after a few of its 24 rounds; the rest is a margin against subtler attacks, which indeed only work on reduced versions.`,
          `Keccak-256 and SHA3-256 of the same input are on average ${EN.num(k.versusSha3.mean, 1)} bits apart out of 256: the single different padding byte, 0x01 against 0x06, is enough to make them two independent functions, as domain separation intends (section 4.2).`,
        ];
      },
    },
    eip55: {
      intro: `In a uniform address every hexadecimal digit is a letter (a-f) with probability 6/16 = 3/8: the number of letters follows Binomial(40, 3/8), with mean 15. Every letter carries one check bit, its case, decided by Keccak-256 of the address: 15 bits on average, but with much variation from one address to another. Samples: the addresses of the ${SAMPLES.keys} keys and ${SAMPLES.addressTypos} typos.`,
      lettersChart: (N) => `Number of letters in ${N} addresses; dashed: Binomial(40, 3/8)`,
      explain: (s) => {
        const e = s.eip55;
        const N = e.letters.test.N;
        const few = addressesWithAtMost(s, 10);
        const t = e.typos;
        return [
          `The ${N} addresses have ${EN.num(e.letters.mean, 2)} letters on average, and ${EN.pct(e.uppercase.rate, 1)} of the letters are upper case. ${few} addresses out of ${N} (${EN.pct(few / N, 1)}) have 10 letters or fewer, hence at most 10 check bits.`,
          'A typo in one character gives another address, with an independent hash: each of its letters has the right case with probability 1/2, and the typo passes with probability 2^-L, where L is the number of letters. Averaging over L ~ Binomial(40, 3/8), E[2^-L] = (5/8 + 3/8 · 1/2)^40 = (13/16)^40 ≈ 0.0247%, the value quoted by EIP-55. It is not 2^-15 ≈ 0.003%, because by Jensen’s inequality addresses with few letters weigh a lot: an address without letters, with probability (5/8)^40 ≈ 7 · 10^-9, has no checksum at all.',
          `In the simulation, ${t.trials} typos (one character replaced by another hexadecimal digit, letters in upper or lower case at random): ${t.passed} accepted, ${EN.num(t.expected, 1)} expected for an ideal hash, given the number of letters of each mistyped address. The observed rate, ${EN.pct(t.passed / t.trials, 4)}, compares with the ${EN.pct(t.exactRate, 4)} of the formula; compared with the checksum of a 12-word BIP-39 sentence, which lets one error in 16 through, EIP-55 is about 250 times stricter, without adding characters.`,
        ];
      },
    },
    summary: {
      intro: (sum, smallestLabel) =>
        `${sum.count} tests, each at level α = ${EN.num(SIGNIFICANCE, 2)}. Even if every function were ideal, ${EN.num(sum.count * SIGNIFICANCE, 1)} rejections would be expected on average by pure chance; here ${sum.rejected === 0 ? 'there are none' : `there ${sum.rejected === 1 ? 'is 1' : `are ${sum.rejected}`}`}. The smallest p-value is ${EN.pval(sum.smallest.result.pValue)} (${smallestLabel}); the Bonferroni correction, which keeps the probability of even a single false rejection below 5%, would lower the threshold to ${EN.num(SIGNIFICANCE, 2)}/${sum.count} ≈ ${EN.num(sum.bonferroni, 4)}.`,
      cols: { step: 'Step', hypothesis: 'Null hypothesis H₀', p: 'p-value', verdict: 'Result' },
      after: [
        'The pseudorandom steps, SHA-256 in the checksum, PBKDF2, HMAC-SHA512 and Keccak-256, behave as random functions, within what samples of this size can see. Structure is present where it is intended, in the words, which encode the bits, and in the curve, which is a homomorphism; and it only shows up with the right test.',
        'What the tests cannot say is that the pipeline is secure. A counter encrypted with AES under a known key passes all these tests and can be inverted by anyone; the security of the steps rests on decades of cryptanalysis, not on statistics. The tests are for finding gross errors, and history offers instructive ones: in 2023 the bx seed command of Libbitcoin Explorer generated BIP-39 entropy with a Mersenne Twister seeded from 32 bits of the clock. Every sentence was formally perfect and, taken alone, statistically flawless; but there were only 2^32 possible sentences, and the funds were stolen (the "Milk Sad" incident). The defect was not in the outputs but in the space they came from: a test on the outputs would only see it with about 2^16 sentences, looking for repetitions.',
      ],
    },
  },
  history: {
    intro: 'The assignment asks for the approximate historical order of seven milestones, highlighted below; the other dates help place them: where the ideas come from, and why Ethereum uses exactly these versions.',
    legend: { task: 'milestone of the assignment', context: 'context' },
    events: [
      { year: '1976', task: false, title: 'Diffie and Hellman', text: 'With "New Directions in Cryptography" the idea of public-key cryptography is born: two parties agree on a secret over a public channel, and digital signatures become conceivable.' },
      { year: '1977', task: true, title: 'RSA', text: 'Rivest, Shamir and Adleman: the first practical public-key encryption and signature system, based on the difficulty of factoring. Ethereum does not use it, but inherits its scheme: private key, public key, signatures anyone can verify.' },
      { year: '1985', task: false, title: 'Elliptic curves', text: 'Koblitz and Miller propose, independently, the group of points of an elliptic curve: the same security as RSA with much shorter keys, 256 bits against about 3072.' },
      { year: '1996-1997', task: false, title: 'RIPEMD-160 and HMAC', text: 'RIPEMD-160 (1996) gives the 4-byte fingerprints of BIP-32 extended keys. HMAC (Bellare, Canetti and Krawczyk; RFC 2104, 1997) turns a hash function into a MAC and a keyed pseudorandom function: it is the heart of PBKDF2 and BIP-32.' },
      { year: '1999-2000', task: false, title: 'PBKDF2, ECDSA and secp256k1', text: 'PKCS #5 v2.0 (RFC 2898, 2000) defines PBKDF2, which BIP-39 uses for the seed; ECDSA enters the standards (ANSI X9.62 in 1999, FIPS 186-2 in 2000); SEC 2 (2000) publishes the parameters of secp256k1, a Koblitz curve with a = 0 and b = 7.' },
      { year: '2001', task: true, title: 'SHA-2 / SHA-512', text: 'NIST publishes the SHA-2 family, designed by the NSA (draft in 2001, FIPS 180-2 in 2002): SHA-256 and SHA-512 have the Merkle-Damgård structure of MD5 and SHA-1.' },
      { year: '2004-2005', task: false, title: 'Attacks on MD5 and SHA-1', text: 'Wang and colleagues find collisions in MD5 and a theoretical attack on SHA-1. SHA-2 holds, but it has the same structure: NIST decides to look for a different alternative.' },
      { year: '2007-2012', task: false, title: 'The SHA-3 competition', text: 'A public competition with 64 submissions, modelled on the one that had chosen AES. In 2012 Keccak wins (Bertoni, Daemen, Peeters and Van Assche), a sponge function.' },
      { year: '2008-2009', task: false, title: 'Bitcoin', text: 'Satoshi Nakamoto’s paper (2008) and network (2009): secp256k1, ECDSA signatures, addresses from SHA-256 and RIPEMD-160. Early wallets keep independent random keys, and every new key needs a new backup.' },
      { year: '2012', task: true, title: 'BIP-32', text: 'Pieter Wuille introduces hierarchical deterministic wallets: one seed, a tree of keys, extended public keys for watch-only wallets. One backup, forever.' },
      { year: '2013', task: true, title: 'BIP-39', text: 'Palatinus, Rusnak, Voisine and Bowe (among them the founders of Trezor): the seed becomes a sentence of 12 to 24 words with a checksum, to be written down by hand. At the end of the same year Vitalik Buterin writes the Ethereum white paper.' },
      { year: '2014', task: true, title: 'BIP-44', text: 'Palatinus and Rusnak fix the structure of paths (purpose, coin, account, chain, index), with the coin types of the SLIP-44 registry: 60 for Ethereum. The same year Gavin Wood’s yellow paper specifies Ethereum, with Keccak-256 as its hash function.' },
      { year: '2015', task: true, title: 'SHA-3', text: 'FIPS 202: Keccak becomes SHA-3, with a padding that separates the domains of the different functions. Ethereum, live since 30 July, a week before publication, was already bound to the competition version: it uses Keccak-256, not SHA3-256.' },
      { year: '2016', task: true, title: 'EIP-55', text: 'Buterin and Van de Sande: the checksum in the letter case of addresses, compatible with all existing software. The same year EIP-2 only accepts signatures with s ≤ n/2 and EIP-155 adds the network identifier to signatures.' },
    ],
    after: 'Read in order, the pipeline is layered in time. The mathematical foundations (1976-1985) predate cryptocurrencies by thirty years; the primitives (HMAC, PBKDF2, ECDSA, SHA-2, secp256k1) are standards of the early 2000s, chosen by Bitcoin in 2009 and inherited by Ethereum; the BIPs of 2012-2014 solve a problem born with Bitcoin, managing many keys. Ethereum adds Keccak-256 (2014-2015) and EIP-55 (2016). This is why the seed of an Ethereum wallet goes through the key "Bitcoin seed" and a registry of coins: key management is inherited, the address is Ethereum’s own.',
    sha: {
      intro: 'SHA-2 and SHA-3 both belong to the cryptographic hash functions, and they are related by history more than by structure. The table compares them, together with the Keccak variant used by Ethereum.',
      cols: ['', 'SHA-256 / SHA-512 (SHA-2)', 'Keccak-256 (Ethereum)', 'SHA3-256 (FIPS 202)'],
      rows: [
        ['Origin', 'NSA; NIST, FIPS 180-2, 2001-2002', 'Bertoni, Daemen, Peeters and Van Assche; winner of the SHA-3 competition, 2012', 'NIST, FIPS 202, 2015'],
        ['Construction', 'Merkle-Damgård: a compression function (Davies-Meyer) applied to every block', 'Sponge on the Keccak-f[1600] permutation', 'The same sponge'],
        ['Internal state', '256 / 512 bits, as large as the output', '1600 bits: rate 1088 plus capacity 512', 'Same'],
        ['Block and rounds', '512 bits and 64 rounds / 1024 bits and 80 rounds', '1088 bits (136 bytes), 24 rounds', 'Same'],
        ['Padding', 'A 1 bit, zeros, then the message length (64 / 128 bits)', 'pad10*1: first byte 0x01, last 0x80', 'Suffix 01, then pad10*1: first byte 0x06'],
        ['Length extension', 'Yes: from H(m) and the length of m one computes H(m ‖ padding ‖ m′)', 'No: the capacity is never output', 'No'],
        ['In this pipeline', 'SHA-512 in HMAC (BIP-32) and PBKDF2 (BIP-39); SHA-256 in the BIP-39 checksum, in Base58Check and in fingerprints', 'Addresses, EIP-55, transactions', 'None: here only for comparison'],
      ],
      digestsTitle: 'The same sponge, two paddings: the hashes of the empty string',
      digestLabel: (name) => `${name}("")`,
      paras: [
        'SHA-2 (2001) extends the structure of MD5 and SHA-1: a compression function iterated in Merkle-Damgård fashion, whose final state is the hash. After the 2004-2005 attacks on MD5 and SHA-1, NIST did not look for a replacement of SHA-2, which still holds, but for an alternative with a different structure, so that progress against one would not hit the other as well. The competition (2007-2012) was won by Keccak, a sponge function: a 1600-bit state, of which 1088 bits of message are absorbed at every step (the rate), while the other 512 (the capacity) are never read or written from outside and determine the security, c/2 = 256 bits against generic attacks.',
        'Keccak-256 and SHA3-256 differ only in the padding. In the FIPS 202 draft (2014) NIST added two domain-separation bits before the pad10*1 padding, 01 for SHA-3 and 1111 for the SHAKE functions, so that different functions built on the same permutation never give the same output. Ethereum, designed in those same months, had already adopted the competition version. With the same message the final block changes, 0x01 becomes 0x06, and the permutation does the rest: the outputs have nothing in common. This is why in Ethereum software the function is called keccak256 (Solidity removed the sha3 alias in version 0.5.0), and a generic "SHA-3" library would give wrong addresses.',
        'The structure also changes the guarantees. In SHA-256 the output is the whole internal state: whoever knows H(m) and the length of m can continue the computation and obtain H(m ‖ padding ‖ m′) without knowing m. This is why a MAC with SHA-2 is built with HMAC, two nested hashes, as in BIP-32 and PBKDF2. In Keccak the capacity is never output: no length extension, and a MAC can simply be the hash of key and message (KMAC).',
      ],
    },
  },
  discussion: {
    why: {
      intro: 'The assignment lists four groups with four purposes. Each one needs properties the others lack, or indeed must not have.',
      cols: { parts: 'Components', purpose: 'Purpose', instead: 'Why not another technique' },
      rows: [
        {
          parts: 'BIP-39 / BIP-32 / BIP-44',
          purpose: 'Key management and derivation: a single secret, written down by hand, from which infinitely many keys are derived reproducibly, organized by coin and account.',
          instead: 'A random key for every address would need a backup for every key. A hash of the seed would be enough to derive private keys, but not public keys without secrets (the xpub exploits the structure of the curve), nor words with a checksum and a deliberately slow derivation.',
        },
        {
          parts: 'secp256k1',
          purpose: 'The relation between private and public key, and digital signatures: anyone verifies, only the owner signs.',
          instead: 'A hash is one-way, but alone it cannot verify a signature without revealing the secret (hash-based signatures exist, but they are thousands of bytes long or one-time). An algebraic structure is needed: the homomorphism.',
        },
        {
          parts: 'Keccak-256',
          purpose: 'Hashing: a short, uniform, structureless identifier for the public key, and the fingerprints of transactions, blocks and data.',
          instead: 'The public key is long (64 bytes) and structured; the hash compresses it and erases its structure. A function with algebraic structure, like the curve, cannot act as a hash.',
        },
        {
          parts: 'EIP-55',
          purpose: 'Checksum: catching the errors of whoever types or copies an address.',
          instead: 'It does not need to resist attacks but to cost nothing: no extra characters, compatible with existing software. A signature or a MAC would not help, because the error is made by a person, and an attacker computes the right checksum of their own address anyway.',
        },
      ],
      after: [
        'The required properties conflict, and no algorithm has them all: a signature needs algebraic structure, a hash its absence; a key must be long and unpredictable, a checksum short and computable by anyone; generation must be random, derivation deterministic. Exercise 1 showed it on a small scale: scalar multiplication is one-way, but has too much structure to act as a hash.',
        'Separating the roles also has engineering advantages: each layer is analysed, standardized and replaced on its own. EIP-55 arrived in 2016 without changing the protocol; a wallet can change word list or path without touching the curve; and if a quantum computer solved the discrete logarithm (Shor’s algorithm), the signatures would have to be replaced, while Grover’s algorithm would take at most half of the security bits of the hashes. Even where the function is the same, like HMAC-SHA512 in BIP-39 and in BIP-32, keys and data change from one use to the other: this is domain separation, which keeps one use from interfering with another.',
      ],
    },
    fit: [
      'Following the bits: 128 bits of entropy become 12 words (132 bits with the checksum), then a 512-bit seed, a 256-bit private key, a 512-bit public key (x ‖ y), a 256-bit hash, a 160-bit address and finally 40 characters with about 15 checksum bits in the letter case. Lengths go up and down, security does not: no deterministic step adds entropy, and each one can only keep it or lose some.',
      'The levels are chosen to fit. 128 bits of entropy match the security level of secp256k1 (Pollard’s rho needs about 2^128 operations) and the collision resistance of Keccak-256; the 160-bit address offers 2^160 against whoever looks for a key for a given address. A 24-word sentence carries 256 bits of entropy but does not raise the security of the funds beyond the curve’s roughly 128 bits: it gives a margin against a faulty generator.',
      'Every step has a role, and the next one relies on it. BIP-39 makes the secret writable and checkable; PBKDF2 slows it down and separates it from the words; BIP-32 multiplies it into a tree, with the xpub for whoever only needs to watch; BIP-44 makes the tree the same for every wallet; secp256k1 binds to every private key a public key that verifies signatures; Keccak-256 compresses the public key into a uniform identifier; EIP-55 protects whoever copies it from errors. Statistically the chain alternates pseudorandom functions, whose outputs pass the tests of section 3, and structured transformations (the words, the curve, the letter case), whose structure is intended.',
      'The chain also runs backwards, when spending: the wallet signs with k (ECDSA, usually with a deterministic nonce following RFC 6979), the network recovers K from the signature and the recovery bit, computes Keccak-256 of it and takes the last 20 bytes as the sender. Every primitive of the pipeline comes back, in the opposite direction.',
    ],
    conclusion: (sum) => [
      'The pipeline of an Ethereum wallet is a chain of standards born at different times and for different problems: key management comes from Bitcoin (BIP-32, BIP-39, BIP-44, and the HMAC key "Bitcoin seed" is a reminder), the curve and signatures from the standards of the early 2000s, the hash from a public competition won in 2012 but adopted before standardization, the checksum from an Ethereum proposal of 2016. Every link has been checked here against the official vectors, and can be checked with a real wallet.',
      'The five categories of the assignment correspond to five different guarantees: unpredictability (generation), reproducibility (derivation), verifiability without a secret (public key), compression without structure (hash), detection of human errors (checksum); encoding guarantees nothing, it makes the bits readable. No single algorithm offers them all, because some exclude each other: the signature wants structure, the hash wants its absence.',
      `Statistically, the pseudorandom steps are indistinguishable from random functions ${sum === null ? 'in the tests of section 3' : sum.rejected === 0 ? `in all ${sum.count} tests` : `in ${sum.count - sum.rejected} tests out of ${sum.count} (one rejection every twenty tests is expected by chance)`}, and the only structure measured, the homomorphism of the curve, is the intended one. But section 3 also showed the limit of the method: the dependences that matter (the xpub with a child key, a generator with few seeds) go through secrets or through the space of inputs, where tests on outputs do not look. The security of a wallet is decided in the first step, the generation of the entropy, and in the custody of the sentence; the rest is deterministic mathematics, verifiable, and verified here.`,
    ],
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English: once the archive is extracted, it opens with a double click on index.html, even offline. With node homework2.js it prints the pipeline, the test vectors and the statistics in a terminal; --mnemonic, --passphrase, --index and --path change the input.',
    contents: 'Contents: index.html, style.css, homework2.js (pipeline, checks and statistics), app.js (interface and texts), README.txt.',
    zip: 'Download homework1.2',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'From a mnemonic sentence to an Ethereum address: hashing, key derivation and cryptographic primitives.',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
    noscript: 'This program needs JavaScript.',
  },
};

const HW2_TEXTS = { it, en };

return { originalAssignment, HW2_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw2/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework2.js); i pezzi di pagina e chi costruisce i grafici
// sono quelli del kit (chartkit/kitPage.js). La build
// (build/homework-standalone.js) lo unisce a view.js, guides.js e texts.js in
// un unico app.js, uno script classico che si apre anche da file:// con un
// doppio clic su index.html.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
const hw = Homework2;
const view = view$;
const { GUIDES } = guides$;
const { HW2_TEXTS, originalAssignment } = texts$;
const { el: h } = kitEl$;
const { chartMaker, fill } = kitPage$;

const HEADINGS = ['h2', 'h3', 'h4'];
const LANGUAGES = ['it', 'en'];
const hex = hw.toHex;

const PALETTES = {
  light: hw.DEFAULT_PALETTE,
  dark: {
    background: '#161616',
    text: '#d6d6d6',
    grid: '#262626',
    bars: '#7986cb',
    reference: '#ff6b81',
    highlight: '#ff6b81',
    heatNegative: '#5b8def',
    heatZero: '#1e1e1e',
    heatPositive: '#ff6b81',
    heatNull: '#3a3a3a',
  },
};
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const palette = () => (darkQuery.matches ? PALETTES.dark : PALETTES.light);

// I campi non devono passare per correttori, completamenti o gestori di
// password: una frase mnemonica non deve uscire dal browser.
const PRIVATE_FIELD = {
  autocomplete: 'off',
  autocorrect: 'off',
  autocapitalize: 'none',
  spellcheck: 'false',
  'data-gramm': 'false',
  'data-lpignore': 'true',
};

// ---------------------------------------------------------------------------
// Stato e preferenze
// ---------------------------------------------------------------------------

// Si apre sempre in inglese, come la pagina sul sito; IT / EN cambia lingua
// finche' la pagina resta aperta, senza salvare la scelta. Il sito, aprendo
// la versione online, passa nell'indirizzo la lingua che si stava leggendo.
function initialLanguage() {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  return LANGUAGES.includes(fromUrl) ? fromUrl : 'en';
}

const state = {
  lang: initialLanguage(),
  fields: { ...view.DEFAULT_INPUTS },
  applied: view.appliedInput(view.readInputs(view.DEFAULT_INPUTS)),
};
let text = HW2_TEXTS[state.lang];
const regions = {};
const controls = {};
const computed = { vectors: null, stats: null }; // null while computing, then { value } or { error }

const sameApplied = (a, b) => a.mnemonic === b.mnemonic && a.passphrase === b.passphrase && a.path === b.path;

// Il seed (2048 iterazioni di PBKDF2) si ricalcola solo se cambiano frase o
// passphrase; le chiavi solo se cambia anche il percorso.
const cache = { seedKey: null, seed: null, analysis: null, comparison: null, path: null, keys: null };

function currentPipeline() {
  const a = state.applied;
  const seedKey = JSON.stringify([a.mnemonic, a.passphrase]);
  if (cache.seedKey !== seedKey) {
    cache.seedKey = seedKey;
    cache.seed = hw.mnemonicToSeed(a.mnemonic, a.passphrase);
    cache.analysis = hw.analyzeMnemonic(a.mnemonic);
    cache.comparison = view.presetComparison(cache.seed);
    cache.path = null;
  }
  if (cache.path !== a.path) {
    cache.path = a.path;
    cache.keys = hw.keysFromSeed(cache.seed, a.path);
  }
  return { ok: true, analysis: cache.analysis, passphrase: a.passphrase, ...cache.keys };
}

// ---------------------------------------------------------------------------
// I pezzi della pagina e i grafici
// ---------------------------------------------------------------------------

const paras = (list) => list.filter(Boolean).map((t) => h('p', { text: t }));
const title = (id, level, label) => h(HEADINGS[level], { id, tabindex: -1, class: 'anchor', text: label });
const subtitle = (label) => h('p', { class: 'table-title' }, h('strong', { text: label }));
const pending = () => h('p', { class: 'note pending', role: 'status', text: text.ui.computing });
const failure = (message) => h('p', { class: 'note', text: text.ui.error(message) });
// La nota "valori dell'ultimo input valido" c'e' sempre, nascosta: la mostra
// il CSS quando la sezione della pipeline ha la classe is-stale. Cosi' un
// errore in un campo cambia una classe invece di ridisegnare tutto.
const staleNote = () => h('p', { class: 'stale stale-note', text: text.pipeline.stale });
const check = (ok, label) => h('p', { class: ok ? 'check is-ok' : 'check is-bad', text: label });

/** A labelled value: the label above, the (long, hexadecimal) value below. */
const value = (label, content, extra = '') => h('div', { class: `value ${extra}`.trim() }, h('span', { class: 'value-label', text: label }), h('code', null, content));

const { figure } = chartMaker({ lib: hw, schedule: view.scheduleFrameJob, guides: GUIDES, lang: () => state.lang, palette });

/** A table: column headers, then rows of cells, each { text | node, class?, head? } (head: a row header, th). */
function table(className, headers, rows) {
  return h(
    'table',
    { class: `table ${className}` },
    h('thead', null, h('tr', null, headers.map((x) => h('th', { text: x })))),
    h(
      'tbody',
      null,
      rows.map((row) => h(
        'tr',
        { class: row.class || null },
        row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { 'data-label': cell.head ? null : headers[i], class: cell.class || null }, cell.node || cell.text)),
      )),
    ),
  );
}

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  const blocks = originalAssignment().map((block) => {
    if (block.type === 'title' || block.type === 'heading') return h('p', null, h('strong', { text: block.text }));
    if (block.type === 'lines') return h('p', null, block.lines.map((line, j) => (j ? [h('br'), line] : line)));
    return h('p', { text: block.text });
  });
  return h(
    'section',
    { class: 'section' },
    title('hw2-assignment', 0, text.sections.assignment),
    paras(text.assignment.intro),
    h(
      'details',
      { class: 'original', open: true },
      h('summary', { text: text.assignment.originalTitle }),
      h('p', { class: 'note', text: text.assignment.originalNote }),
      h('blockquote', { lang: 'en' }, blocks),
    ),
  );
}

// ---------------------------------------------------------------------------
// 1. TASK: la pipeline
// ---------------------------------------------------------------------------

function pipelineSection() {
  const S = text.sections;
  for (const name of ['flow', 'mnemonicStatus', 'pathHelp', 'stale', 'badge', 'bip39', 'seed', 'bip32', 'bip44', 'secp', 'keccak', 'eip55', 'vectors', 'wallets']) {
    regions[name] = h('div');
  }
  regions.pipeline = h(
    'section',
    { class: 'section' },
    title('hw2-pipeline', 0, S.pipeline),
    paras(text.pipeline.intro),
    regions.flow,

    title('hw2-input', 1, S.input),
    inputBlock(),

    title('hw2-bip39', 1, S.bip39),
    paras(text.bip39.intro),
    regions.bip39,
    subtitle(text.bip39.seedTitle),
    h('pre', { text: text.bip39.seedFormula }),
    regions.seed,
    paras(text.bip39.after),

    title('hw2-bip32', 1, S.bip32),
    paras(text.bip32.intro),
    regions.bip32,

    title('hw2-bip44', 1, S.bip44),
    h('p', { text: text.bip44.intro }),
    regions.bip44,
    paras(text.bip44.after),

    title('hw2-secp256k1', 1, S.secp256k1),
    paras(text.secp.intro),
    constantsBlock(),
    regions.secp,
    paras(text.secp.after),

    title('hw2-keccak', 1, S.keccak),
    h('p', { text: text.keccak.intro }),
    regions.keccak,
    paras(text.keccak.after),

    title('hw2-eip55', 1, S.eip55),
    paras(text.eip55.intro),
    regions.eip55,
    paras(text.eip55.after),

    title('hw2-verify', 1, S.verify),
    h('p', { text: text.verify.intro }),
    regions.vectors,

    title('hw2-wallets', 1, S.wallets),
    h('p', { text: text.wallets.intro }),
    h('ol', { class: 'steps' }, text.wallets.steps.map((step) => h('li', { text: step }))),
    regions.wallets,
  );
  return regions.pipeline;
}

function updateFlow(pipeline) {
  const P = text.pipeline;
  fill(
    regions.flow,
    h(
      'figure',
      { class: 'flow' },
      h('figcaption', { text: P.flowTitle }),
      staleNote(),
      h('ol', null, view.flowNodes(pipeline).map((item) => (item.arrow
        ? h('li', { class: 'flow-arrow' }, h('button', { type: 'button', onclick: () => goTo(item.target) }, h('span', { 'aria-hidden': 'true', text: '↓' }), ` ${P.arrows[item.arrow]}`))
        : h('li', { class: 'flow-node' }, h('span', { text: P.nodes[item.key] }), h('code', { text: item.value }))))),
    ),
  );
}

// --- 1.1 I campi ----------------------------------------------------------------

function inputBlock() {
  const I = text.input;
  const f = state.fields;
  controls.mnemonic = h('textarea', {
    'data-control': 'mnemonic',
    rows: 3,
    ...PRIVATE_FIELD,
    maxlength: view.MNEMONIC_MAX_LENGTH,
    'aria-describedby': 'mnemonic-status',
    oninput: (e) => changeFields({ mnemonic: e.target.value.slice(0, view.MNEMONIC_MAX_LENGTH) }),
  });
  controls.mnemonic.value = f.mnemonic;
  controls.passphrase = h('input', {
    'data-control': 'passphrase',
    type: 'text',
    class: 'wide',
    ...PRIVATE_FIELD,
    maxlength: view.PASSPHRASE_MAX_LENGTH,
    'aria-describedby': 'passphrase-help',
    oninput: (e) => changeFields({ passphrase: e.target.value.slice(0, view.PASSPHRASE_MAX_LENGTH) }),
  });
  controls.passphrase.value = f.passphrase;
  controls.preset = h(
    'select',
    { 'data-control': 'preset', onchange: (e) => changePreset(e.target.value) },
    view.PRESETS.map((p) => h('option', { value: p, text: I.presets[p] })),
  );
  controls.preset.value = f.preset;
  controls.index = h('input', {
    'data-control': 'indexText',
    'data-min': 0,
    'data-max': view.INDEX_MAX,
    type: 'text',
    inputmode: 'numeric',
    ...PRIVATE_FIELD,
    maxlength: view.INDEX_MAX_LENGTH,
    'aria-describedby': 'path-help',
    oninput: (e) => changeFields({ indexText: e.target.value.slice(0, view.INDEX_MAX_LENGTH) }),
  });
  controls.index.value = f.indexText;
  controls.path = h('input', {
    'data-control': 'customPath',
    type: 'text',
    class: 'wide',
    ...PRIVATE_FIELD,
    maxlength: view.PATH_MAX_LENGTH,
    'aria-describedby': 'path-help',
    oninput: (e) => changeFields({ customPath: e.target.value.slice(0, view.PATH_MAX_LENGTH) }),
  });
  controls.path.value = f.customPath;
  controls.indexLabel = h('label', null, h('span', { text: I.indexLabel }), controls.index);
  controls.pathLabel = h('label', null, h('span', { text: I.pathLabel }), controls.path);

  return [
    h('p', { text: I.intro }),
    h(
      'div',
      { class: 'fields' },
      h('label', { class: 'mnemonic' }, h('span', { text: I.mnemonicLabel }), controls.mnemonic),
      regions.mnemonicStatus,
      h(
        'div',
        { class: 'buttons' },
        h('button', { type: 'button', class: 'btn alt', text: I.useTest, onclick: () => changeFields({ mnemonic: hw.TEST_MNEMONIC }, true) }),
        h('button', { type: 'button', 'data-control': 'phrase', class: 'btn alt', text: I.random(12), onclick: () => changeFields({ mnemonic: hw.generateMnemonic(12) }, true) }),
        h('button', { type: 'button', class: 'btn alt', text: I.random(24), onclick: () => changeFields({ mnemonic: hw.generateMnemonic(24) }, true) }),
      ),
      h('p', { class: 'note', text: I.randomNote }),
      h('div', { class: 'controls' }, h('label', null, h('span', { text: I.passphraseLabel }), controls.passphrase)),
      h('p', { id: 'passphrase-help', class: 'note', text: I.passphraseHint }),
      h('div', { class: 'controls' }, h('label', null, h('span', { text: I.presetLabel }), controls.preset), controls.indexLabel, controls.pathLabel),
      regions.pathHelp,
    ),
    regions.stale,
    regions.badge,
  ];
}

/** Puts the values of the state into the fields, after a button changed them. */
function syncFields() {
  const f = state.fields;
  if (controls.mnemonic.value !== f.mnemonic) controls.mnemonic.value = f.mnemonic;
  if (controls.passphrase.value !== f.passphrase) controls.passphrase.value = f.passphrase;
  if (controls.preset.value !== f.preset) controls.preset.value = f.preset;
  if (controls.index.value !== f.indexText) controls.index.value = f.indexText;
  if (controls.path.value !== f.customPath) controls.path.value = f.customPath;
}

function changeFields(patch, fromButton = false) {
  state.fields = { ...state.fields, ...patch };
  if (fromButton) syncFields();
  const read = view.readInputs(state.fields);
  regions.pipeline.classList.toggle('is-stale', !read.valid);
  let refresh = false;
  if (read.valid) {
    const input = view.appliedInput(read);
    if (!sameApplied(input, state.applied)) {
      state.applied = input;
      refresh = true;
    }
  }
  updateInputs(read);
  updateBip39(read);
  if (refresh) updatePipeline();
}

function changePreset(value) {
  const preset = view.PRESETS.includes(value) ? value : 'bip44';
  const read = view.readInputs(state.fields);
  changeFields(preset === 'custom' && read.path.ok ? { preset, customPath: read.path.value } : { preset }, true);
}

function updateInputs(read) {
  const I = text.input;
  const a = read.analysis;
  const f = state.fields;
  let status;
  if (a.error === 'empty') status = I.status.empty;
  else if (a.error === 'unknown-word') status = I.status.unknown(a.unknown.map((u) => ({ ...u, suggestions: view.suggestWords(u.word) })));
  else if (a.error === 'length') status = I.status.length(a.count);
  else if (a.error === 'checksum') status = I.status.checksum(a);
  else status = I.status.valid(a);
  fill(regions.mnemonicStatus, h('p', { id: 'mnemonic-status', class: a.valid ? 'check is-ok' : 'field-error', role: a.valid ? null : 'alert', text: status }));
  controls.mnemonic.setAttribute('aria-invalid', String(!a.valid));

  const custom = f.preset === 'custom';
  controls.indexLabel.hidden = custom;
  controls.pathLabel.hidden = !custom;
  controls.index.setAttribute('aria-invalid', String(!read.index.ok));
  controls.path.setAttribute('aria-invalid', String(!read.path.ok));
  let error = null;
  if (!custom && !read.index.ok) {
    if (read.index.error === 'notInteger') error = I.indexError.notInteger(read.index.text);
    else if (read.index.error === 'range') error = I.indexError.range(view.INDEX_MAX);
    else error = I.indexError.empty;
  } else if (custom && !read.path.ok) {
    error = I.pathError[read.path.error];
  }
  fill(
    regions.pathHelp,
    h('p', { id: 'path-help', class: error ? 'field-error' : 'note', role: error ? 'alert' : null, text: error || (custom ? I.pathHint : I.indexHint(view.INDEX_MAX)) }),
  );
  fill(regions.stale, read.valid ? null : h('p', { class: 'stale', role: 'status', text: I.stale }));
  const badge = view.inputBadge(f, I);
  fill(
    regions.badge,
    h(
      'p',
      { class: badge.known ? 'badge-line is-task' : 'badge-line is-custom' },
      h('span', { text: badge.text }),
      badge.restore ? h('button', { type: 'button', class: 'btn alt', text: I.restore, onclick: () => changeFields(view.DEFAULT_INPUTS, true) }) : null,
    ),
  );
}

// --- 1.2 BIP-39 -------------------------------------------------------------------

function updateBip39(read) {
  const B = text.bip39;
  const analysis = read.analysis;
  const rows = view.wordRows(analysis);
  const groups = view.bitGroups(analysis);
  const hidden = analysis.count - rows.length;
  fill(
    regions.bip39,
    subtitle(B.wordsTitle),
    rows.length
      ? h(
        'div',
        { class: 'scroll' },
        table(
          'compact words',
          [B.cols.position, B.cols.word, B.cols.index, B.cols.bits],
          rows.map((r) => ({
            class: r.index === null ? 'is-unknown' : null,
            cells: [{ text: String(r.position) }, { text: r.word }, { text: r.index === null ? '-' : String(r.index) }, { text: r.bits === null ? B.notInList : r.bits }],
          })),
        ),
      )
      : null,
    hidden > 0 ? h('p', { class: 'note', text: B.moreWords(hidden) }) : null,
    groups.length
      ? [
        subtitle(B.bitsTitle(analysis.bits.length - analysis.checksum.length, analysis.checksum.length)),
        h('p', { class: 'bits-line' }, groups.map((g) => h('span', null, g.entropy, g.checksum ? h('mark', { text: g.checksum }) : null))),
        value(B.entropyLabel(analysis.entropy.length * 8), hex(analysis.entropy)),
        value(B.hashLabel, view.entropyHash(analysis)),
        check(analysis.valid, analysis.valid ? B.checksumOk(analysis) : B.checksumBad(analysis)),
      ]
      : h('p', { class: 'note', text: B.noBits }),
  );
}

// --- La pipeline calcolata: 1.2 (seed) - 1.7 ------------------------------------------

function updatePipeline() {
  const pipeline = currentPipeline();
  updateFlow(pipeline);
  fill(regions.seed, staleNote(), value(text.bip39.seedLabel(pipeline.passphrase !== ''), hex(pipeline.seed)));
  updateBip32(pipeline);
  updateBip44(pipeline);
  updateSecp(pipeline);
  updateKeccak(pipeline);
  updateEip55(pipeline);
}

function updateBip32(pipeline) {
  const B = text.bip32;
  const leak = view.leakDemo(pipeline);
  const parent = view.parentPath(pipeline);
  fill(
    regions.bip32,
    subtitle(B.levelsTitle),
    staleNote(),
    table(
      'discussion levels',
      [B.cols.path, B.cols.kind, B.cols.data, B.cols.key, B.cols.chain],
      view.levelRows(pipeline).map((r) => ({
        cells: [
          { head: true, node: h('code', { text: r.path }) },
          { text: B.kinds[r.kind] },
          { node: h('code', { text: view.shortHex(r.data, 6) }) },
          { node: h('code', { text: view.shortHex(r.key, 6) }) },
          { node: h('code', { text: view.shortHex(r.chainCode, 6) }) },
        ],
      })),
    ),
    subtitle(B.extendedTitle),
    value(B.xprv(pipeline.path), pipeline.extended.xprv),
    value(B.xpub(pipeline.path), pipeline.extended.xpub),
    parent ? value(B.parentXpub(parent), pipeline.extended.parentXpub) : null,
    h('p', { class: 'note', text: B.extendedNote }),
    subtitle(B.leakTitle),
    leak.applicable ? paras(B.leak(leak)) : h('p', { text: leak.reason === 'master' ? B.leakMaster : B.leakHardened }),
  );
}

function updateBip44(pipeline) {
  const B = text.bip44;
  const levels = view.bip44Levels(pipeline.levels);
  fill(
    regions.bip44,
    subtitle(B.levelsTitle(pipeline.path)),
    staleNote(),
    levels.standard
      ? h('ul', { class: 'roles' }, levels.rows.map((r) => h('li', null, h('code', { text: r.label }), ` ${B.roles[r.role](r.value)}`)))
      : h('p', { text: B.notStandard(pipeline.path) }),
    subtitle(B.compareTitle),
    h('p', { text: B.compareIntro(view.COMPARISON_ACCOUNTS) }),
    table(
      'discussion compare',
      [B.cols.wallet, B.cols.path, B.cols.address],
      cache.comparison.map((r) => {
        const known = view.testAccount(r.address);
        return {
          class: r.path === pipeline.path ? 'is-current' : null,
          cells: [
            { head: true, text: B.presetNames[r.preset] },
            { node: h('code', { text: r.path }) },
            { node: h('span', null, h('code', { text: r.address }), known ? h('span', { class: 'note', text: ` (${B.testMark} ${known.index + 1})` }) : null) },
          ],
        };
      }),
    ),
  );
}

function constantsBlock() {
  const C = text.secp;
  const params = view.curveParameters();
  return h('details', { class: 'details' }, h('summary', { text: C.constantsTitle }), ['p', 'n', 'Gx', 'Gy'].map((key) => value(C.constants[key], params[key])));
}

function updateSecp(pipeline) {
  const C = text.secp;
  const checks = view.curveChecks(pipeline);
  fill(
    regions.secp,
    subtitle(C.keyTitle),
    staleNote(),
    value(C.keyLabel, hex(pipeline.privateKey)),
    check(checks.keyInRange, C.keyCheck(checks.keyInRange)),
    value(C.xLabel, checks.x),
    value(C.yLabel, checks.y),
    check(checks.onCurve, C.onCurve(checks.onCurve)),
    subtitle(C.encodingsTitle),
    value(C.uncompressed, hex(pipeline.publicKey.uncompressed)),
    value(C.compressed(checks.even), hex(pipeline.publicKey.compressed)),
    value(C.ethereumForm, hex(pipeline.address.xy)),
    check(checks.decodes, C.decompress(checks.decodes)),
  );
}

function updateKeccak(pipeline) {
  const K = text.keccak;
  const parts = view.hashParts(pipeline);
  fill(
    regions.keccak,
    staleNote(),
    value(K.inputLabel, hex(pipeline.address.xy)),
    value(K.hashLabel, [h('span', { class: 'dropped', text: parts.dropped }), h('mark', { text: parts.kept })]),
    value(K.addressLabel, pipeline.address.address),
    value(K.sha3Label, parts.sha3, 'is-muted'),
  );
}

function updateEip55(pipeline) {
  const E = text.eip55;
  const c = pipeline.checksum;
  const letters = c.chars.filter((ch) => ch.letter).length;
  const result = h('div');
  const checker = h('input', {
    type: 'text',
    ...PRIVATE_FIELD,
    maxlength: view.ADDRESS_MAX_LENGTH,
    'aria-describedby': 'checker-result',
    oninput: (e) => showCheck(e.target.value.slice(0, view.ADDRESS_MAX_LENGTH)),
  });
  checker.value = c.address;
  function showCheck(typed) {
    const r = view.checkTypedAddress(typed, c.address);
    let message;
    let className = 'check';
    if (r.status === 'format') {
      message = E.check.format;
      className = 'check is-bad';
    } else if (r.status === 'valid') {
      message = E.check.valid(r.same);
      if (r.same) className = 'check is-ok';
    } else if (r.status === 'noChecksum') {
      message = E.check.noChecksum(r.same);
    } else {
      message = E.check.invalid(r.same, r.positions);
      className = 'check is-bad';
    }
    fill(result, h('p', { id: 'checker-result', class: className, 'aria-live': 'polite', text: message }));
  }
  showCheck(c.address);
  fill(
    regions.eip55,
    subtitle(E.gridTitle),
    staleNote(),
    h(
      'div',
      { class: 'grid', role: 'img', 'aria-label': `${E.resultLabel}: ${c.address}` },
      c.chars.map((ch, i) => h(
        'span',
        { class: ch.letter ? (ch.upper ? 'is-upper' : 'is-lower') : 'is-digit' },
        h('b', { text: ch.upper ? ch.char.toUpperCase() : ch.char }),
        h('small', { text: c.hash[i] }),
      )),
    ),
    h('p', { class: 'note', text: E.gridLegend }),
    value(E.hashLabel, c.hash),
    value(E.resultLabel, c.address),
    h('p', { text: E.letters(letters) }),
    subtitle(E.checkerTitle),
    h('div', { class: 'controls' }, h('label', { class: 'checker' }, h('span', { text: E.checkerLabel }), checker)),
    h('p', { class: 'note', text: E.checkerHint }),
    result,
  );
}

// --- 1.8 Vettori di test e 1.9 Wallet ---------------------------------------------------

function updateVectors() {
  const V = text.verify;
  const W = text.wallets;
  const result = computed.vectors;
  const rows = result && result.value ? result.value : [];
  if (!result) fill(regions.vectors, pending());
  else if (result.error) fill(regions.vectors, failure(result.error));
  else {
    const ok = rows.filter((r) => r.ok).length;
    fill(
      regions.vectors,
      h('p', { class: ok === rows.length ? 'check is-ok' : 'check is-bad' }, h('strong', { text: V.summary(ok, rows.length) })),
      h(
        'details',
        { class: 'details' },
        h('summary', { text: V.details(rows.length) }),
        view.vectorGroups(rows).map((g) => [
          subtitle(V.groups[g.group]),
          table(
            'discussion vectors',
            [V.cols.check, V.cols.expected, V.cols.result],
            g.rows.map((r) => ({
              cells: [
                { head: true, text: V.label(r) },
                { node: h('code', { text: r.expected }) },
                { class: r.ok ? 'is-ok' : 'is-bad', node: h('span', { 'aria-label': r.ok ? V.ok : V.failed, text: r.ok ? '✓' : '✗' }) },
              ],
            })),
          ),
        ]),
      ),
    );
  }
  fill(
    regions.wallets,
    subtitle(W.tableTitle),
    table(
      'discussion accounts',
      [W.cols.account, W.cols.path, W.cols.address, W.cols.check],
      hw.TEST_ACCOUNTS.map((a) => {
        const path = hw.pathFor('bip44', a.index);
        const row = rows.find((r) => r.check === 'address' && r.subject === path);
        let mark = '...';
        if (row) mark = row.ok ? '✓' : '✗';
        return {
          cells: [
            { head: true, text: W.accountName(a.index) },
            { node: h('code', { text: path }) },
            { node: h('code', { text: a.address }) },
            { class: row && !row.ok ? 'is-bad' : 'is-ok', text: mark },
          ],
        };
      }),
    ),
    h('p', { class: 'note', text: W.verified }),
  );
}

// ---------------------------------------------------------------------------
// 2. Le cinque categorie
// ---------------------------------------------------------------------------

function categoriesSection() {
  const C = text.categories;
  return h(
    'section',
    { class: 'section' },
    title('hw2-categories', 0, text.sections.categories),
    h('p', { text: C.intro }),
    table(
      'discussion categories',
      [C.cols.category, C.cols.what, C.cols.where, C.cols.properties],
      C.rows.map((row) => ({ cells: [{ head: true, text: row.name }, { text: row.what }, { text: row.where }, { text: row.properties }] })),
    ),
    paras(C.after),
  );
}

// ---------------------------------------------------------------------------
// 3. Le proprieta' statistiche
// ---------------------------------------------------------------------------

function statsSection() {
  regions.stats = h('div');
  return h('section', { class: 'section' }, title('hw2-stats', 0, text.sections.stats), paras(text.stats.intro), regions.stats);
}

function testRow(label, test) {
  const rejected = test.verdict === 'reject';
  const status = rejected ? 'is-invalid' : 'is-valid';
  return h(
    'div',
    { class: `test ${status}` },
    h('p', { class: 'test-head' }, h('strong', { text: label }), ' ', h('span', { class: `badge ${status}`, text: text.stats.verdict[rejected ? 'reject' : 'notReject'] })),
    h('p', { text: text.stats.testLine(test) }),
  );
}

const tests = (section, s) => h('div', { class: 'tests' }, view.statTests(s)[section].map(([key, test]) => testRow(text.stats.labels[section][key], test)));

function updateStats() {
  const result = computed.stats;
  const titles = view.STAT_SECTIONS.map(({ id, title: key }) => title(id, 1, text.sections[key]));
  const summaryTitle = title('hw2-stats-summary', 1, text.sections.statsSummary);
  if (!result || result.error) {
    // i titoli ci sono sempre, cosi' l'indice trova le sezioni anche durante il calcolo
    const status = () => (result ? failure(result.error) : pending());
    fill(regions.stats, titles.map((t) => [t, status()]), summaryTitle, status());
    updateConclusion();
    return;
  }
  const s = result.value;
  const T = text.stats;
  const F = text.fmt;
  const data = view.chartData(s, { decimal: F.decimal, axes: T.axes });
  const tips = view.chartTips(s, data, T.tips);
  // the legends of the bar charts: the bars and the dashed expectation
  const bars = (key) => view.barLegend(T.legends[key]);
  const summary = view.testSummary(s);
  const smallest = summary.smallest;
  fill(
    regions.stats,
    titles[0],
    h('p', { text: T.bip39.intro }),
    figure('bip39/words', T.bip39.wordsChart(s.bip39.words.test.N, s.samples.mnemonics), hw.drawBarChart, data.words, { tip: tips.words, items: bars('words') }),
    h('div', { class: 'charts' }, figure('bip39/checksum', T.bip39.nibbleChart(s.samples.mnemonics), hw.drawBarChart, data.nibble, { wide: false, tip: tips.nibble, items: bars('nibble') })),
    tests('bip39', s),
    paras(T.bip39.explain(s)),

    titles[1],
    h('p', { text: T.seed.intro }),
    h(
      'div',
      { class: 'charts' },
      figure('seed/bits', T.seed.bitsChart(s.seed.bits.N), hw.drawBarChart, data.seedBits, { wide: false, tip: tips.seedBits, items: bars('bits') }),
      figure('seed/distances', T.seed.distanceChart(s.seed.avalanche, data.seedDistances), hw.drawBarChart, data.seedDistances, { wide: false, tip: tips.seedDistances, items: bars('distances') }),
    ),
    tests('seed', s),
    paras(T.seed.explain(s)),

    titles[2],
    h('p', { text: T.bip32.intro }),
    h(
      'div',
      { class: 'charts' },
      figure('bip32/bits', T.bip32.bitsChart(s.bip32.bits.N), hw.drawBarChart, data.keyBits, { wide: false, tip: tips.keyBits, items: bars('bits') }),
      figure('bip32/siblings', T.bip32.distanceChart(s.bip32.siblings, data.siblings), hw.drawBarChart, data.siblings, { wide: false, tip: tips.siblings, items: bars('distances') }),
    ),
    figure('bip32/correlation', T.bip32.heatmap(s.bip32.correlation), hw.drawHeatmap, data.correlation, { tip: tips.correlation }),
    tests('bip32', s),
    paras(T.bip32.explain(s)),

    titles[3],
    h('p', { text: T.secp.intro }),
    h(
      'div',
      { class: 'charts' },
      figure('secp256k1/x', T.secp.xChart(s.secp256k1.bitsX.N), hw.drawBarChart, data.xBits, { wide: false, tip: tips.xBits, items: bars('bits') }),
      figure('secp256k1/y', T.secp.yChart(s.secp256k1.bitsY.N), hw.drawBarChart, data.yBits, { wide: false, tip: tips.yBits, items: bars('bits') }),
    ),
    figure('secp256k1/distances', T.secp.distanceChart(s.secp256k1.avalanche, data.pointDistances), hw.drawBarChart, data.pointDistances, { wide: false, tip: tips.pointDistances, items: bars('distances') }),
    tests('secp256k1', s),
    h('p', { class: 'structure', text: T.secp.homomorphism(s.secp256k1.homomorphism) }),
    paras(T.secp.explain(s)),

    titles[4],
    h('p', { text: T.keccak.intro }),
    h(
      'div',
      { class: 'charts' },
      figure('keccak/bits', T.keccak.bitsChart(s.keccak.addressBits.N), hw.drawBarChart, data.addressBits, { wide: false, tip: tips.addressBits, items: bars('bits') }),
      figure('keccak/first', T.keccak.hexChart(s.keccak.firstHex.test.N), hw.drawBarChart, data.firstHex, { wide: false, tip: tips.firstHex, items: bars('firstHex') }),
    ),
    figure('keccak/distances', T.keccak.distanceChart(s.keccak.avalanche, data.keccakDistances), hw.drawBarChart, data.keccakDistances, { wide: false, tip: tips.keccakDistances, items: bars('distances') }),
    figure('keccak/sac', T.keccak.heatmap, hw.drawHeatmap, data.sac, { tip: tips.sac }),
    tests('keccak', s),
    paras(T.keccak.explain(s)),

    titles[5],
    h('p', { text: T.eip55.intro }),
    figure('eip55/letters', T.eip55.lettersChart(s.eip55.letters.test.N), hw.drawBarChart, data.letters, { wide: false, tip: tips.letters, items: bars('letters') }),
    tests('eip55', s),
    paras(T.eip55.explain(s)),

    summaryTitle,
    h('p', { text: T.summary.intro(summary, `${T.steps[smallest.section]}: ${T.labels[smallest.section][smallest.key]}`) }),
    table(
      'discussion summary-tests',
      [T.summary.cols.step, T.summary.cols.hypothesis, T.summary.cols.p, T.summary.cols.verdict],
      summary.all.map((t) => {
        const rejected = t.result.verdict === 'reject';
        return {
          class: rejected ? 'is-rejected' : null,
          cells: [
            { head: true, text: T.steps[t.section] },
            { text: T.labels[t.section][t.key] },
            { text: F.pval(t.result.pValue) },
            { text: T.verdict[rejected ? 'reject' : 'notReject'] },
          ],
        };
      }),
    ),
    h('p', { class: 'structure', text: T.secp.homomorphism(s.secp256k1.homomorphism) }),
    paras(T.summary.after),
  );
  updateConclusion();
}

// ---------------------------------------------------------------------------
// 4. Contesto storico e 5. Discussione
// ---------------------------------------------------------------------------

function historySection() {
  const H = text.history;
  const digests = view.emptyDigests();
  return h(
    'section',
    { class: 'section' },
    title('hw2-history', 0, text.sections.history),
    title('hw2-timeline', 1, text.sections.timeline),
    h('p', { text: H.intro }),
    h('p', { class: 'legend' }, h('span', { class: 'legend-task', text: H.legend.task }), h('span', { class: 'legend-context', text: H.legend.context })),
    h(
      'ol',
      { class: 'timeline' },
      H.events.map((e) => h('li', { class: e.task ? 'is-task' : 'is-context' }, h('span', { class: 'year', text: e.year }), h('div', null, h('strong', { text: e.title }), h('p', { text: e.text })))),
    ),
    h('p', { text: H.after }),
    title('hw2-sha', 1, text.sections.sha),
    h('p', { text: H.sha.intro }),
    h(
      'table',
      { class: 'table discussion sha' },
      h('thead', null, h('tr', null, H.sha.cols.map((c) => h('th', { text: c })))),
      h('tbody', null, H.sha.rows.map((row) => h('tr', null, h('th', { text: row[0] }), row.slice(1).map((cell, i) => h('td', { 'data-label': H.sha.cols[i + 1], text: cell }))))),
    ),
    subtitle(H.sha.digestsTitle),
    value(H.sha.digestLabel('Keccak-256'), digests.keccak),
    value(H.sha.digestLabel('SHA3-256'), digests.sha3),
    paras(H.sha.paras),
  );
}

function discussionSection() {
  const D = text.discussion;
  regions.conclusion = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw2-discussion', 0, text.sections.discussion),
    title('hw2-why', 1, text.sections.why),
    h('p', { text: D.why.intro }),
    table(
      'discussion why',
      [D.why.cols.parts, D.why.cols.purpose, D.why.cols.instead],
      D.why.rows.map((row) => ({ cells: [{ head: true, text: row.parts }, { text: row.purpose }, { text: row.instead }] })),
    ),
    paras(D.why.after),
    title('hw2-fit', 1, text.sections.fit),
    paras(D.fit),
    title('hw2-conclusion', 1, text.sections.conclusion),
    regions.conclusion,
  );
}

function updateConclusion() {
  const result = computed.stats;
  const summary = result && result.value ? view.testSummary(result.value) : null;
  fill(regions.conclusion, paras(text.discussion.conclusion(summary)));
}

// ---------------------------------------------------------------------------
// Calcoli lunghi: vettori di test ed esplorazione statistica
// ---------------------------------------------------------------------------

const message = (error) => (error instanceof Error ? error.message : String(error));

function startComputations() {
  // i vettori dopo il primo disegno della pagina: sette PBKDF2 da 2048 iterazioni
  setTimeout(() => {
    try {
      computed.vectors = { value: hw.verifyVectors() };
    } catch (error) {
      computed.vectors = { error: message(error) };
    }
    updateVectors();
  }, 50);
  // l'esplorazione a fette di pochi millisecondi, senza bloccare la pagina
  hw.exploreAsync().then(
    (value) => {
      computed.stats = { value };
      updateStats();
    },
    (error) => {
      computed.stats = { error: message(error) };
      updateStats();
    },
  );
}

// ---------------------------------------------------------------------------
// Indice, lingua e avvio
// ---------------------------------------------------------------------------

const dialog = document.getElementById('index-dialog');
const FOLLOW_MS = 2500;

// Porta il titolo in cima e lo segue per un paio di secondi: se nel
// frattempo qualcosa sopra cambia altezza (una statistica che finisce di
// calcolarsi), lo scorrimento riparte verso la nuova posizione. Se l'utente
// scorre da se', si smette subito di inseguire.
function scrollToSection(target) {
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const userEvents = ['wheel', 'touchstart', 'keydown', 'mousedown'];
  const started = performance.now();
  let stopped = false;
  let lastTop = target.getBoundingClientRect().top + window.scrollY;
  const stop = () => {
    stopped = true;
    userEvents.forEach((type) => window.removeEventListener(type, stop));
  };
  userEvents.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  target.scrollIntoView({ behavior, block: 'start' });
  const follow = () => {
    if (stopped) return;
    if (performance.now() - started > FOLLOW_MS) {
      stop();
      return;
    }
    const top = target.getBoundingClientRect().top + window.scrollY;
    if (Math.abs(top - lastTop) > 1) {
      lastTop = top;
      target.scrollIntoView({ behavior, block: 'start' });
    }
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
}

function closeIndex() {
  document.documentElement.classList.remove('index-open');
  if (dialog.open) dialog.close();
}

function goTo(id) {
  closeIndex();
  const target = document.getElementById(id);
  if (!target) return;
  target.focus({ preventScroll: true });
  scrollToSection(target);
  target.classList.remove('flash');
  void target.offsetWidth;
  target.classList.add('flash');
  target.addEventListener('animationend', () => target.classList.remove('flash'), { once: true });
}

// In cima alla pagina, con il focus sul titolo: chi usa la tastiera riparte
// da li', non dal pulsante in fondo
function backToTop() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  document.getElementById('page-title').focus({ preventScroll: true });
}

const toTopButton = () => h('p', { class: 'to-top' }, h('button', { type: 'button', class: 'btn alt', text: text.ui.backToTop, onclick: backToTop }));

function renderChrome() {
  const t = text;
  document.documentElement.lang = state.lang;
  document.title = 'Homework #1 - Exercise 2 - Statistics';
  document.getElementById('subtitle').textContent = t.standalone.subtitle;
  document.getElementById('course').textContent = t.standalone.course;
  document.getElementById('open-index').textContent = t.ui.index;
  document.getElementById('index-title').textContent = t.ui.indexTitle;
  document.querySelector('.index-close').setAttribute('aria-label', t.ui.close);
  document.getElementById('language').setAttribute('aria-label', t.ui.language);
  document.getElementById('online-label').textContent = t.standalone.online;
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === state.lang));
  }
  document.getElementById('index-list').replaceChildren(
    ...view.tocEntries(t.sections).map((entry) => h('li', { class: `level-${entry.level}` }, h('button', { type: 'button', text: entry.title, onclick: () => goTo(entry.id) }))),
  );
}

function render() {
  text = HW2_TEXTS[state.lang];
  renderChrome();
  const app = document.getElementById('app');
  fill(app, assignmentSection(), pipelineSection(), categoriesSection(), statsSection(), historySection(), discussionSection(), toTopButton());
  const read = view.readInputs(state.fields);
  regions.pipeline.classList.toggle('is-stale', !read.valid);
  updateInputs(read);
  updateBip39(read);
  updatePipeline();
  updateVectors();
  updateStats();
}

function boot() {
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.addEventListener('click', () => {
      if (button.dataset.lang === state.lang) return;
      state.lang = LANGUAGES.includes(button.dataset.lang) ? button.dataset.lang : 'en';
      render();
    });
  }
  document.getElementById('open-index').addEventListener('click', () => {
    document.documentElement.classList.add('index-open');
    dialog.showModal();
  });
  document.querySelector('.index-close').addEventListener('click', closeIndex);
  dialog.addEventListener('close', () => document.documentElement.classList.remove('index-open'));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeIndex();
  });
  darkQuery.addEventListener('change', render);
  render();
  startComputations();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
})();
