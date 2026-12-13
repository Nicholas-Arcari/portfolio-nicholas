/*
 * Homework #1 - Exercise 1 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework1.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-1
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

// src/pages/statistics/hw1/view.js
// Logica di presentazione condivisa fra la pagina del sito (React) e il
// programma scaricabile (DOM puro): quali sezioni esistono, come si legge il
// campo k, come si classifica la validita' di un test, quali dati vanno nei
// grafici. Tenerla qui impedisce che le due versioni dicano cose diverse
// sugli stessi numeri.
const hw = Homework1;

/** The six statistical analyses, in the order the assignment lists them. */
const ANALYSES = ['distribution', 'frequency', 'bits', 'uniformity', 'correlation', 'avalanche'];

const analysisSections = (prefix) => ANALYSES.map((key) => ({ id: `${prefix}-${key}`, key, level: 2 }));

/** The sections of the homework, in page order: ids for the anchors, keys for the titles. */
const SECTIONS = [
  { id: 'hw1-assignment', key: 'assignment', level: 0 },
  { id: 'hw1-task', key: 'task', level: 0 },
  { id: 'hw1-setup', key: 'setup', level: 1 },
  { id: 'hw1-addition', key: 'addition', level: 1 },
  { id: 'hw1-multiples', key: 'multiples', level: 1 },
  { id: 'hw1-fast', key: 'fast', level: 1 },
  { id: 'hw1-public-key', key: 'publicKey', level: 1 },
  { id: 'hw1-guru', key: 'guru', level: 0 },
  { id: 'hw1-stats', key: 'stats', level: 0 },
  { id: 'hw1-stats-task', key: 'statsTask', level: 1 },
  ...analysisSections('hw1-stats-task'),
  { id: 'hw1-stats-ext', key: 'statsExt', level: 1 },
  ...analysisSections('hw1-stats-ext'),
  { id: 'hw1-discussion', key: 'discussion', level: 0 },
  { id: 'hw1-discussion-definitions', key: 'definitions', level: 1 },
  { id: 'hw1-discussion-properties', key: 'properties', level: 1 },
  { id: 'hw1-discussion-inversion', key: 'inversion', level: 1 },
  { id: 'hw1-discussion-conclusion', key: 'conclusion', level: 1 },
];

/** The entries of the index, with their titles in the chosen language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

/** Curves small enough to animate and to list every point of. */
const VIZ_PRIMES = [17, 97];

/** Rows of the table G, 2G, ..., kG: beyond this the page points to double-and-add. */
const LIST_LIMIT = 64;

const K_MAX = 999;

/** Longest text the k field accepts: enough for K_MAX and a few stray characters to complain about. */
const K_INPUT_MAX_LENGTH = 12;

/**
 * Reads the private key typed by the user. Only plain decimal digits are
 * accepted: "6.9", "1e3", "-5" or "0x1F" are errors to show, never numbers
 * to guess.
 */
function parseK(text) {
  const t = String(text).trim();
  if (t === '') return { ok: false, error: 'empty' };
  if (!/^\d+$/.test(t)) return { ok: false, error: 'notInteger' };
  const k = Number(t);
  if (!Number.isSafeInteger(k) || k < 1 || k > K_MAX) return { ok: false, error: 'range' };
  return { ok: true, value: k };
}

/**
 * Status of a test result:
 *   'na'          not computable (fewer than two observations, or every
 *                 possible value present, so nothing left to test)
 *   'invalid'     computed, but its assumptions fail (too few expected
 *                 observations per class, or repeated, dependent values)
 *   'descriptive' exact, but the data are the whole population, not a
 *                 random sample: the p-value describes
 *   'valid'       a proper test
 */
function testStatus(test) {
  if (!test || !test.computable) return 'na';
  const r = test.reasons;
  if (r.includes('small-sample') || r.includes('duplicates')) return 'invalid';
  if (r.includes('exhaustive')) return 'descriptive';
  return 'valid';
}

/**
 * What the page shows for one uniformity test: its status, the numbers, the
 * reasons behind the status and the reading. U is the uniformity part of
 * the texts in the chosen language.
 */
function uniformityBlock(test, u, s, label, U) {
  const status = testStatus(test);
  let verdict = null;
  if (test.computable) verdict = status === 'invalid' ? U.noVerdict : U.verdict(test);
  return {
    label,
    status,
    statusLabel: U.status[status],
    help: U.statusHelp[status],
    line: test.computable ? U.line(test) : null,
    reasons: test.reasons.map((r) => U.reasons[r](test, u, s)),
    verdict,
  };
}

/** The two avalanche tests, naive and exact, in the same form; A and U are the avalanche and uniformity texts. */
function avalancheBlocks(s, A, U) {
  const a = s.avalanche;
  if (!a.measurements) return [];
  const exactStatus = a.exact.pValue === null ? 'na' : 'descriptive';
  return [
    {
      label: A.naiveLabel,
      status: 'invalid',
      statusLabel: U.status.invalid,
      help: U.statusHelp.invalid,
      line: A.naiveLine(a),
      reasons: A.naiveReasons(s),
      verdict: U.noVerdict,
    },
    {
      label: A.exactLabel,
      status: exactStatus,
      statusLabel: U.status[exactStatus],
      help: U.statusHelp[exactStatus],
      line: a.exact.pValue === null ? null : A.exactLine(a),
      reasons: A.exactReasons(s),
      verdict: a.exact.pValue === null ? null : A.exactVerdict(s),
    },
  ];
}

/** Prime factorization: 18 -> [[2, 1], [3, 2]]. */
function factorize(n) {
  const factors = [];
  let m = n;
  for (let d = 2; d * d <= m; d++) {
    let e = 0;
    while (m % d === 0) {
      m /= d;
      e++;
    }
    if (e) factors.push([d, e]);
  }
  if (m > 1) factors.push([m, 1]);
  return factors;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superscript = (e) => String(e).split('').map((d) => SUPERSCRIPT[Number(d)]).join('');

/** 18 -> "2 · 3²". */
const formatFactors = (n) => factorize(n).map(([q, e]) => (e === 1 ? String(q) : `${q}${superscript(e)}`)).join(' · ');

/**
 * What the discussion needs to know about a curve: its number of points and
 * whether it falls in a known weak family. For p > 3 a curve is
 * supersingular exactly when it has p + 1 points (trace 0, which Hasse's
 * bound forces), and anomalous when it has p points.
 */
function curveFacts(curve) {
  const order = hw.groupOrder(curve);
  return {
    p: curve.p,
    order,
    prime: hw.isPrime(order),
    supersingular: order === curve.p + 1,
    anomalous: order === curve.p,
  };
}

/** Number of observations when every point of the curve is used as base point. */
const pooledSize = (curve) => hw.curvePoints(curve).reduce((s, P) => s + hw.pointOrder(P, curve) - 1, 0);

/** The options of a base-point selector: every point of a small curve, a sample of a large one. */
function basePointOptions(curve, { pooled = false, sample = 8 } = {}) {
  const points = hw.curvePoints(curve);
  const first = hw.defaultBasePoint(curve);
  const list = points.length <= 200 ? points : [first, ...points.filter((P) => !hw.samePoint(P, first)).slice(0, sample - 1)];
  const options = list.map((P) => ({
    value: `${P.x},${P.y}`,
    point: P,
    order: hw.pointOrder(P, curve),
    isDefault: hw.samePoint(P, first),
  }));
  return pooled ? [{ value: 'pooled', point: null, order: null, isDefault: false }, ...options] : options;
}

/** "3,7" -> { x: 3, y: 7 }; "pooled" stays as it is. */
const parseBase = (value) => {
  if (value === 'pooled') return 'pooled';
  const [x, y] = String(value).split(',').map(Number);
  return { x, y };
};

/** Bits of x and of y whose share of ones is more than 3 standard errors from the expected one. */
const bitsBeyond = (s) => [...s.bits.x, ...s.bits.y].filter((b) => b.z !== null && Math.abs(b.z) > 3).length;

/** The bit with the largest |z| among those of one coordinate. */
const worstBit = (bits) =>
  bits.reduce((m, b) => (b.z !== null && (m === null || Math.abs(b.z) > Math.abs(m.z)) ? b : m), null);

/** Labels of the histogram classes: the first value of each class. */
const binLabels = (p, bins) => Array.from({ length: bins }, (_, j) => String(Math.ceil((j * p) / bins)));

const round2 = (v) => Number(v.toPrecision(2));

/**
 * Colour scale of the bit-correlation heatmap: +-4/sqrt(N), so that a cell
 * at the 3-sigma threshold is already clearly coloured and pure noise stays
 * pale, whatever the number of observations.
 */
const correlationRange = (N) => round2(Math.min(1, 4 / Math.sqrt(Math.max(1, N))));

/** One row per value of [0, p): how many times it occurs as x and as y. */
const frequencyRows = (s) => s.freqX.map((x, v) => ({ v, x, y: s.freqY[v] }));

/** Largest p for which the page lists the frequency of every value in a table. */
const FREQUENCY_TABLE_MAX_P = 97;

/**
 * Which values of [0, p) are the x and which the y of some point of the
 * curve: x only when x^3 + b is a square modulo p, y every value when
 * p = 2 (mod 3), about one in three otherwise.
 */
function valuesOnCurve(p) {
  const x = new Array(p).fill(false);
  const y = new Array(p).fill(false);
  for (const P of hw.curvePoints(hw.explorationCurve(p))) {
    x[P.x] = true;
    y[P.y] = true;
  }
  return { x, y };
}

/**
 * The data of every chart and heatmap of one statistical exploration.
 * `decimal` is the decimal separator of the axis labels and legends. Each
 * chart carries also what its guide tells (hw1/guides.js): how many values
 * are possible and how many come up, how many times, the p-values of the
 * exact tests.
 */
function chartData(s, { kBits = 'k', flipBits = 'k', decimal = '.' } = {}) {
  const labels = binLabels(s.p, s.histogram.bins);
  const values = Array.from({ length: s.p }, (_, v) => String(v));
  const bitLabels = Array.from({ length: s.bitLength }, (_, i) => String(i));
  const bits = (list) => ({
    values: list.map((b) => b.fraction ?? 0),
    expected: list.map((b) => b.expected),
    labels: bitLabels,
    max: 1,
    decimal,
    p: s.p,
    z: list.map((b) => b.z),
    distinct: list.length ? list[0].distinct : 0,
  });
  const a = s.avalanche;
  // one bar for each value of [0, p): which ones a point of the curve can have
  const onCurve = s.histogram.bins === s.p ? valuesOnCurve(s.p) : null;
  // the exact test of uniformity, when it says something
  const uniform = (u) => (['valid', 'descriptive'].includes(testStatus(u.distinct)) ? u.distinct.pValue : null);
  const about = (u) => ({ p: s.p, N: s.N, pooled: !!s.pooled, small: !!s.smallSample, possible: u.attainable, seen: u.observedValues, minMult: u.minMult, maxMult: u.maxMult });
  const b = s.correlation.bits;
  return {
    histX: { values: s.histogram.x, expected: s.histogram.expected, labels, decimal, ...about(s.uniformity.x), onCurve: onCurve && onCurve.x, uniform: uniform(s.uniformity.x) },
    histY: { values: s.histogram.y, expected: s.histogram.expected, labels, decimal, ...about(s.uniformity.y), onCurve: onCurve && onCurve.y, uniform: uniform(s.uniformity.y) },
    freqX: { values: s.freqX, expected: s.N / s.p, labels: values, decimal, ...about(s.uniformity.x) },
    freqY: { values: s.freqY, expected: s.N / s.p, labels: values, decimal, ...about(s.uniformity.y) },
    bitsX: bits(s.bits.x),
    bitsY: bits(s.bits.y),
    distances: {
      values: a.distances,
      expected: a.expectedDistances,
      labels: a.distances.map((_, d) => String(d)),
      decimal,
      pairs: a.measurements,
      bits: a.outputBits,
      average: a.meanFraction,
      ideal: a.idealMeanFraction,
    },
    correlation: {
      values: b.values,
      range: correlationRange(s.N),
      split: s.bitLength,
      rowLabel: kBits,
      colLabels: ['x', 'y'],
      decimal,
      N: s.N,
      pooled: !!s.pooled,
      orders: s.orders ? s.orders.length : 1,
      strongest: b.maxAbs,
      pValue: b.pValue,
    },
    // the avalanche matrix as z-scores against the reference functions of the exact test
    sac: {
      values: a.exact.z,
      range: 4,
      split: s.bitLength,
      rowLabel: flipBits,
      colLabels: ['x', 'y'],
      decimal,
      N: s.N,
      pooled: !!s.pooled,
      pValue: a.exact.pValue,
      cells: a.exact.cells,
    },
  };
}

/**
 * The legend of a bar chart of chartData: the bars and the dashed
 * expectation, each a button that hides its part of the drawing (`hidden`
 * of the data: 'bars', 'expected'). `labels` are the two words of the texts.
 */
const barLegend = (labels) => [
  { label: labels[0], paletteKey: 'subgroup', box: true, parts: ['bars'] },
  { label: labels[1], paletteKey: 'operandP', dashed: true, parts: ['expected'] },
];

/**
 * What the label over each chart of chartData says for the bar or the cell
 * under the pointer (attachPointerLabel), from the same statistics. P is
 * the `tips` part of the texts. A bar may stand for several values when
 * the chart has more of them than pixels: then the label gives the range.
 */
function chartTips(s, P) {
  const sum = (list, from, to) => list.slice(from, to).reduce((a, b) => a + b, 0);
  const classStart = (j) => Math.ceil((j * s.p) / s.histogram.bins);
  // `hidden`: the parts hidden from the legend; a hidden expectation is left out of the label
  const expect = (hidden, value) => (hidden.includes('expected') ? null : value);
  const hist = (coord, counts) => ({ from, to }, hidden = []) => P.hist(coord, classStart(from), classStart(to) - 1, sum(counts, from, to), expect(hidden, sum(s.histogram.expected, from, to)));
  const freq = (coord, counts) => ({ from, to }, hidden = []) => {
    const part = counts.slice(from, to);
    return P.freq(coord, from, to - 1, Math.min(...part), Math.max(...part), expect(hidden, s.N / s.p));
  };
  const bit = (coord, list) => ({ from }, hidden = []) => P.bit(coord, list[from], !hidden.includes('expected'));
  const L = s.bitLength;
  // the heatmaps have the bits of x in the first L columns, those of y after
  const cell = (values, describe) => ({ row, col }) => (col < L ? describe(row, 'x', col, values[row][col]) : describe(row, 'y', col - L, values[row][col]));
  const a = s.avalanche;
  return {
    histX: hist('x', s.histogram.x),
    histY: hist('y', s.histogram.y),
    freqX: freq('x', s.freqX),
    freqY: freq('y', s.freqY),
    bitsX: bit('x', s.bits.x),
    bitsY: bit('y', s.bits.y),
    distances: ({ from }, hidden = []) => P.distance(from, a.distances[from], expect(hidden, a.expectedDistances[from])),
    correlation: cell(s.correlation.bits.values, P.correlation),
    sac: cell(a.exact.z, P.sac),
  };
}

/**
 * The id of the frequency table of an analysis (prefix: the one of its
 * sections, since the page has two analyses), tied to its frequency
 * charts: the page and the program find it by id.
 */
const frequencyTable = (prefix) => `${prefix}-frequency-table`;

/**
 * The link of hw.attachChartTooltip for the frequency charts of an
 * analysis, { table, row, point }: the bar under the pointer marks its row
 * of the frequency table (one row per value, as the bars), and a row under
 * the pointer outlines its bar.
 */
function frequencyLink(prefix) {
  const id = frequencyTable(prefix);
  return { table: () => document.getElementById(id), row: ({ from }) => from, point: (row) => row };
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

return { ANALYSES, SECTIONS, tocEntries, VIZ_PRIMES, LIST_LIMIT, K_MAX, K_INPUT_MAX_LENGTH, parseK, testStatus, uniformityBlock, avalancheBlocks, factorize, formatFactors, curveFacts, pooledSize, basePointOptions, parseBase, bitsBeyond, worstBit, binLabels, correlationRange, frequencyRows, FREQUENCY_TABLE_MAX_P, valuesOnCurve, chartData, barLegend, chartTips, frequencyTable, frequencyLink, scheduleFrameJob };
})();

var guides$ = (function () {
'use strict';

// src/pages/statistics/hw1/guides.js
// Le guide dei grafici dell'Homework #1 - Exercise 1, per chi non conosce la
// statistica ne' le curve ellittiche: sotto ogni grafico la domanda a cui
// risponde, e in pochi passi la risposta, con parole di tutti i giorni e
// qualcosa da fare con le proprie mani. Le parole con cui si scrivono sono in
// chartkit/kitSteps.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma. Le analisi della
// sezione 3 sono due, sulla curva della consegna (task) e su quelle piu'
// grandi (ext), con gli stessi grafici e quindi le stesse guide: i grafici
// cambiano con la curva e con il punto di partenza scelti, e le guide leggono
// tutto dai dati, cosi' reggono con ogni scelta, anche con un solo punto
// d'arrivo.
const hw = Homework1;
const { join } = kitRecipes$;
const { axis, find, guide, light, look, move, pick, sketch, so } = kitSteps$;

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

const HOW_MANY = ['quanti punti', 'how many points'];
const HOW_OFTEN = ['quante volte', 'how many times'];
const ONES = ['quanto spesso è 1', 'how often it is 1'];
const fmt = hw.formatPoint;

/** What the landing points are: every key k leads from G to kG; with every starting point, from each of them. */
function arrivals({ data: { N, pooled }, F }) {
  if (pooled) return [`Ogni chiave k porta da un punto di partenza G a un punto della curva, kG. Qui si parte da tutti i punti della curva: ${F.int(N)} punti d'arrivo in tutto.`, `Every key k leads from a starting point G to a point of the curve, kG. Here every point of the curve is a start: ${F.int(N)} landing points in all.`];
  if (N === 1) return ['Ogni chiave k porta dal punto di partenza G a un punto della curva, kG. Qui c\'è una sola chiave, e un solo punto d\'arrivo.', 'Every key k leads from the starting point G to a point of the curve, kG. Here there is a single key, and a single landing point.'];
  return [`Ogni chiave k porta dal punto di partenza G a un punto della curva, kG: qui ${F.int(N)} punti d'arrivo, uno per ogni k.`, `Every key k leads from the starting point G to a point of the curve, kG: here ${F.int(N)} landing points, one for each k.`];
}

/** "once", "twice", "3 times", in both languages. */
const times = (n, F) => [n === 1 ? 'una volta sola' : n === 2 ? 'esattamente due volte' : `${F.int(n)} volte`, n === 1 ? 'only once' : n === 2 ? 'exactly twice' : `${F.int(n)} times`];

/** The bars of a histogram with one bar for each value that are empty: the values no point has first, then those the chosen G never reaches. */
function emptyBars({ data: { values, onCurve } }) {
  if (!onCurve) return [];
  const empty = Array.from(values, (v, index) => (v === 0 ? index : -1)).filter((index) => index >= 0);
  return [...empty.filter((i) => !onCurve[i]), ...empty.filter((i) => onCurve[i])];
}
const hasEmpty = (c) => emptyBars(c).length > 0;

/** The cells of a map that have a value, where they are in the units of its frame (rows counted from the bottom). */
const cellsOf = ({ data: { values } }) =>
  values.flatMap((row, r) => Array.from(row, (v, col) => ({ v, x: col + 0.5, y: values.length - r - 0.5 }))).filter((cell) => cell.v !== null && Number.isFinite(cell.v));
/** The value of the cell of a map at a place of its frame. */
const cellAt = ({ data: { values } }, { x, y }) => values[values.length - 1 - Math.floor(y)][Math.floor(x)];
/** The most coloured cells of a map, the strongest first: a colour stops getting deeper at the end of its scale. */
function mostColoured(c) {
  const cells = cellsOf(c);
  const deep = (v) => Math.min(Math.abs(v), c.data.range);
  const top = Math.max(0, ...cells.map((cell) => deep(cell.v)));
  if (!(top > 0)) return [];
  return cells.filter((cell) => deep(cell.v) >= 0.9 * top).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).map(({ x, y }) => ({ x, y }));
}

/** How often chance alone makes at least one of `among` values this far from usual, `z` being how far one is. */
const oneOf = (z, among) => 1 - (1 - hw.twoSidedNormalTail(Math.abs(z))) ** among;

// ---------------------------------------------------------------------------
// a) Dove cadono x e y
// ---------------------------------------------------------------------------

const NO_LUCK = ['Qui niente è tirato a sorte: ogni k è usato una volta sola, e rifacendo i conti il grafico sarebbe identico. Le colonne vuote sono x che questi punti non hanno.', 'Nothing here is drawn by lot: every k is used once, and doing the sums again would give the very same chart. The empty columns are x that these points do not have.'];
const SPREAD = ({ data: { p, possible, values }, F }) => [`Ogni colonna mette insieme circa ${F.int(p / values.length)} valori uno accanto all'altro, e di ognuno circa ${F.hundred(possible / p)} su 100 sono possibili. I buchi ci sono, ma si vedono solo valore per valore, più sotto.`, `Each column gathers about ${F.int(p / values.length)} values side by side, and in each about ${F.hundred(possible / p)} out of 100 are possible. The gaps are there, but they show only value by value, further down.`];
const whereX = guide(
  ['Il punto d\'arrivo può cadere ovunque?', 'Can the landing point land anywhere?'],
  sketch('bars', join(arrivals, ['Disegnate quanti hanno la x in ogni colonna.', 'Draw how many have their x in each column.']), {
    hide: ['expected'],
    marks: [axis('x', ['la x del punto d\'arrivo', 'the x of the landing point']), axis('y', HOW_MANY)],
  }),
  light('expected', ({ data: { p }, F }) => [`La linea tratteggiata è quello che darebbero x tirate a sorte fra 0 e ${F.int(p - 1)}: la stessa quantità in ogni colonna.`, `The dashed line is what x drawn by lot between 0 and ${F.int(p - 1)} would give: the same amount in every column.`]),
  find((c) => emptyBars(c).map((index) => ({ index })), {
    when: hasEmpty,
    quiet: true,
    text: ['Trovate una colonna vuota: passateci sopra, o toccatela.', 'Find an empty column: move over it, or tap it.'],
    after: ({ data, found }) => (data.onCurve[found.index]
      ? [`Nessun punto d'arrivo ha x = ${found.index}. Sulla curva ci sono punti con questa x, ma partendo dal G scelto non ci si arriva mai.`, `No landing point has x = ${found.index}. The curve has points with this x, but starting from the chosen G one never gets there.`]
      : [`Sulla curva non c'è nessun punto con x = ${found.index}: per questo valore la formula della curva non ha soluzione.`, `The curve has no point with x = ${found.index}: for this value the formula of the curve has no solution.`]),
  }),
  find('min', {
    when: (c) => !hasEmpty(c),
    quiet: true,
    text: ['Trovate la colonna più bassa: passateci sopra, o toccatela.', 'Find the lowest column: move over it, or tap it.'],
    after: (c) => {
      const { values, expected, uniform } = c.data;
      const [n, e] = [values[c.found.index], c.F.about(expected[c.found.index])];
      const here = [`Ha ${n === 1 ? '1 punto' : `${c.F.int(n)} punti`}, la linea circa ${e}.`, `It has ${n === 1 ? '1 point' : `${c.F.int(n)} points`}, the line about ${e}.`];
      const chance = uniform === null ? null : [`Il caso, da solo, fa differenze almeno così grandi ${c.F.often(uniform)}.`, `Chance alone makes differences at least this large ${c.F.often(uniform)}.`];
      return join(here, chance)(c);
    },
  }),
  pick(['Perché ci sono colonne vuote?', 'Why are there empty columns?'], [
    [['Sfortuna: rifacendo i conti si riempirebbero', 'Bad luck: doing the sums again would fill them'], false, NO_LUCK],
    [['Lì non arriva nessun punto, e mai ci arriverà', 'No point lands there, and none ever will'], true, NO_LUCK],
    [['Un errore nei conti', 'A mistake in the sums'], false, NO_LUCK],
  ], { when: hasEmpty }),
  pick(({ data: { p, possible }, F }) => [`Solo ${F.int(possible)} valori su ${F.int(p)} sono la x di un punto della curva. Perché allora nessuna colonna è vuota?`, `Only ${F.int(possible)} values out of ${F.int(p)} are the x of a point of the curve. Why then is no column empty?`], [
    [['Ogni colonna raccoglie tanti valori vicini', 'Each column gathers many neighbouring values'], true, SPREAD],
    [['Qui tutti i valori sono possibili', 'Here every value is possible'], false, SPREAD],
    [['Il caso ha riempito i buchi', 'Chance filled the gaps'], false, SPREAD],
  ], { when: (c) => !hasEmpty(c) }),
  so(({ data: { p, seen }, F }) => [`No: dei ${F.int(p)} valori da 0 a ${F.int(p - 1)}, come x ${seen === 1 ? 'ne esce solo 1' : `ne escono solo ${F.int(seen)}`}. Gli altri mancano per una regola, non per caso: rifacendo i conti il grafico sarebbe identico.`, `No: of the ${F.int(p)} values from 0 to ${F.int(p - 1)}, only ${F.int(seen)} ${seen === 1 ? 'comes' : 'come'} up as x. The others are missing because of a rule, not by chance: doing the sums again would give the very same chart.`], { when: hasEmpty }),
  so(({ data: { p, possible }, F }) => [`A grandi gruppi sì: ogni colonna ne ha più o meno lo stesso numero. Valore per valore no: solo ${F.int(possible)} x su ${F.int(p)} sono possibili, ma sparse dappertutto.`, `In large groups, yes: every column has about the same number. Value by value, no: only ${F.int(possible)} x out of ${F.int(p)} are possible, but spread everywhere.`], { when: (c) => !hasEmpty(c) }),
);

const HEIGHTS = ({ data: { p, possible }, F }) => (p % 3 === 2
  ? [`Con p = ${p} ogni altezza ha esattamente un punto: per ogni y c'è una sola x che rispetta la formula.`, `With p = ${p} every height has exactly one point: for each y there is a single x that satisfies the formula.`]
  : [`Con p = ${p} ogni altezza possibile ha tre punti, con tre x diverse: per questo sono solo ${F.int(possible)} su ${F.int(p)}.`, `With p = ${p} every possible height has three points, with three different x: that is why there are only ${F.int(possible)} out of ${F.int(p)}.`]);
const whereY = guide(
  ['E l\'altezza del punto, che valori prende?', 'And the height of the point, what values does it take?'],
  pick(({ data: { p }, F }) => [`Ogni punto della curva ha una x e un'altezza y, numeri da 0 a ${F.int(p - 1)}. Quante altezze hanno almeno un punto della curva?`, `Every point of the curve has an x and a height y, numbers from 0 to ${F.int(p - 1)}. How many heights have at least one point of the curve?`], [
    [['Tutte', 'All of them'], ({ data }) => data.p % 3 === 2, HEIGHTS],
    [['Circa la metà', 'About half'], false, HEIGHTS],
    [['Circa una su tre', 'About one in three'], ({ data }) => data.p % 3 === 1, HEIGHTS],
  ], { hide: ['bars', 'expected'], marks: [axis('x', ['l\'altezza y del punto', 'the height y of the point']), axis('y', HOW_MANY)] }),
  look(join(arrivals, ({ data: { p, values } }) => (values.length === p
    ? ['Ogni colonna conta quanti hanno proprio quell\'altezza.', 'Each column counts how many have exactly that height.']
    : ['Ogni colonna conta quanti hanno l\'altezza in quel tratto.', 'Each column counts how many have their height in that stretch.'])), { x: ['l\'altezza y del punto', 'the height y of the point'], y: HOW_MANY }),
  light('expected', ['La linea tratteggiata è quello che darebbero altezze tirate a sorte: la stessa quantità in ogni colonna.', 'The dashed line is what heights drawn by lot would give: the same amount in every column.']),
  so(({ data: { p, seen }, F }) => [`Tutte: con p = ${p} ogni altezza ha il suo punto. ${seen === p ? 'Qui escono proprio tutte.' : `Dal G scelto ${seen === 1 ? 'se ne raggiunge 1' : `se ne raggiungono ${F.int(seen)}`}.`}`, `All of them: with p = ${p} every height has its point. ${seen === p ? 'Here every one of them comes up.' : `From the chosen G, ${F.int(seen)} ${seen === 1 ? 'is' : 'are'} reached.`}`], { when: ({ data }) => data.p % 3 === 2 }),
  so(({ data: { p, possible, seen, values }, F }) => (values.length === p
    ? [`Circa una su tre, ${F.int(possible)} su ${F.int(p)}, perché a ogni altezza possibile ci sono tre punti. Valore per valore, qui le colonne vuote sono ${F.int(p - seen)} su ${F.int(p)}.`, `About one in three, ${F.int(possible)} out of ${F.int(p)}, because every possible height has three points. Value by value, here ${F.int(p - seen)} columns out of ${F.int(p)} are empty.`]
    : [`Circa una su tre, ${F.int(possible)} su ${F.int(p)}, ma sparse su tutto l'intervallo: a grandi gruppi le colonne sono quasi pari, e i buchi si vedono solo valore per valore.`, `About one in three, ${F.int(possible)} out of ${F.int(p)}, but spread over the whole range: in large groups the columns are nearly even, and the gaps show only value by value.`]), { when: ({ data }) => data.p % 3 === 1 }),
);

// ---------------------------------------------------------------------------
// b) Quante volte esce ogni valore
// ---------------------------------------------------------------------------

/** How many times the values of a coordinate come up, from `minMult` to `maxMult`; `what`: the word for a value. */
function multiplicity({ data: { pooled, minMult, maxMult }, F }, [what, whatEn], mirror) {
  if (pooled) {
    const [it, en] = minMult === maxMult ? [`esattamente ${F.int(maxMult)} volte`, `exactly ${F.int(maxMult)} times`] : [`da ${F.int(minMult)} a ${F.int(maxMult)} volte`, `from ${F.int(minMult)} to ${F.int(maxMult)} times`];
    return [`Mettendo insieme tutti i punti di partenza, ogni ${what} che esce torna ${it}: un punto si conta una volta per ogni punto di partenza da cui si arriva lì.`, `Putting all the starting points together, every ${whatEn} that comes up comes back ${en}: a point counts once for each starting point that leads there.`];
  }
  if (minMult === maxMult) {
    const [it, en] = times(maxMult, F);
    return [`Ogni ${what} che esce, esce ${it}${maxMult === 1 && mirror ? ': c\'è un solo punto, ad altezza 0, specchio di sé stesso' : ''}.`, `Every ${whatEn} that comes up comes up ${en}${maxMult === 1 && mirror ? ': there is a single point, at height 0, mirror of itself' : ''}.`];
  }
  return mirror
    ? [`Le x escono ${minMult} o ${maxMult} volte: a coppie, tranne quella del punto ad altezza 0, specchio di sé stesso.`, `The x come up ${minMult} or ${maxMult} times: in pairs, except that of the point at height 0, mirror of itself.`]
    : [`Le altezze escono da ${minMult} a ${maxMult} volte.`, `The heights come up from ${minMult} to ${maxMult} times.`];
}

const MIRROR = ['Sono uno lo specchio dell\'altro: stessa x, altezze y e p - y. Per questo le x escono a coppie.', 'Each is the mirror image of the other: same x, heights y and p - y. That is why the x come up in pairs.'];
const sameX = guide(
  ['Due chiavi diverse possono dare la stessa x?', 'Can two different keys give the same x?'],
  look(['Qui ogni barra è un solo valore di x: quante volte, fra i punti d\'arrivo, la x vale proprio quello.', 'Here each bar is a single value of x: how many times, among the landing points, x is exactly that.'], { x: ['il valore di x', 'the value of x'], y: HOW_OFTEN }),
  pick(['Saltando, dopo un certo numero n di passi si ricomincia da capo. Le chiavi k e n - k portano a due punti: che cosa hanno in comune?', 'Jumping, after some number n of steps it starts over. The keys k and n - k lead to two points: what do they have in common?'], [
    [['Niente', 'Nothing'], false, MIRROR],
    [['La stessa x', 'The same x'], true, MIRROR],
    [['La stessa altezza', 'The same height'], false, MIRROR],
  ]),
  find('max', {
    quiet: true,
    text: ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'],
    after: (c) => multiplicity(c, ['x', 'x'], true),
  }),
  so(['Sì, e sempre a coppie: le chiavi k e n - k danno due punti specchiati, con la stessa x. È una regola della curva, che un mescolatore perfetto non avrebbe.', 'Yes, and always in pairs: the keys k and n - k give two mirrored points, with the same x. It is a rule of the curve, which a perfect scrambler would not have.'], { when: ({ data }) => data.maxMult > 1 }),
  so(['Qui no, perché c\'è un solo punto d\'arrivo, ad altezza 0: k e n - k sono la stessa chiave. Partendo da un altro G le x escono a coppie, da due punti specchiati.', 'Not here, because there is a single landing point, at height 0: k and n - k are the same key. Starting from another G the x come up in pairs, from two mirrored points.'], { when: ({ data }) => data.maxMult === 1 }),
);

const TIMES_Y = ({ data: { p } }) => (p % 3 === 2
  ? [`Una: con p = ${p} a ogni altezza c'è un solo punto della curva.`, `One: with p = ${p} every height has a single point of the curve.`]
  : [`Tre: con p = ${p} a ogni altezza possibile ci sono tre punti, con tre x diverse, e da un solo G si passa da tutti e tre.`, `Three: with p = ${p} every possible height has three points, with three different x, and from a single G one goes through all three.`]);
const sameY = guide(
  ['Quante volte può tornare la stessa altezza?', 'How many times can the same height come back?'],
  look(['Qui ogni barra è una sola altezza y: quante volte, fra i punti d\'arrivo, l\'altezza vale proprio quello.', 'Here each bar is a single height y: how many times, among the landing points, the height is exactly that.'], { x: ['il valore di y', 'the value of y'], y: HOW_OFTEN }),
  pick(({ data: { p } }) => [`Con p = ${p}, partendo da un solo G, quante volte al massimo può uscire la stessa altezza?`, `With p = ${p}, starting from a single G, at most how many times can the same height come up?`], [
    [['1', '1'], ({ data }) => data.p % 3 === 2, TIMES_Y],
    [['2', '2'], false, TIMES_Y],
    [['3', '3'], ({ data }) => data.p % 3 === 1, TIMES_Y],
  ]),
  find('max', {
    quiet: true,
    text: ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'],
    after: (c) => multiplicity(c, ['altezza', 'height'], false),
  }),
  so(({ data: { p, maxMult } }) => [`Da un solo G ${p % 3 === 1 ? 'tre volte' : 'una volta'} al massimo; mettendo insieme tutti i punti di partenza anche ${maxMult}, perché un punto si conta una volta per ogni G da cui si arriva lì.`, `From a single G ${p % 3 === 1 ? 'three times' : 'once'} at most; putting all the starting points together even ${maxMult}, because a point counts once for each G that leads there.`], { when: ({ data }) => data.pooled }),
  so(['Tre volte: tre punti alla stessa altezza, con x diverse. Su secp256k1, la curva di Ethereum, vale la stessa regola, e serve a fare i conti più in fretta.', 'Three times: three points at the same height, with different x. On secp256k1, the curve of Ethereum, the same rule holds, and it is used to compute faster.'], { when: ({ data }) => !data.pooled && data.p % 3 === 1 }),
  so(({ data: { p } }) => [`Una volta sola: con p = ${p} ogni altezza ha il suo punto, e nessun altro.`, `Only once: with p = ${p} every height has its own point, and no other.`], { when: ({ data }) => !data.pooled && data.p % 3 === 2 }),
);

// ---------------------------------------------------------------------------
// c) Le cifre binarie di x e di y
// ---------------------------------------------------------------------------

/** The value of the highest binary digit of the numbers from 0 to p - 1, and how many of them have it. */
const highest = ({ data: { p, values } }) => {
  const top = 2 ** (values.length - 1);
  return { top, count: p - top };
};
/** "among the 8 different x that come up", in both languages. */
const among = (distinct, [what, whatEn], F) => (distinct === 1 ? [`nell'unica ${what} che esce`, `in the only ${whatEn} that comes up`] : [`fra le ${F.int(distinct)} ${what} diverse che escono`, `among the ${F.int(distinct)} different ${whatEn} that come up`]);

/** The bars furthest from their dashed line, the furthest first; a digit fixed by the symmetry does not count. */
function furthestBars({ data: { values, expected, z } }) {
  const gaps = Array.from(values, (v, i) => (z[i] === null ? 0 : Math.abs(v - expected[i])));
  const most = Math.max(0, ...gaps);
  if (!(most > 0)) return [];
  return gaps.map((gap, index) => ({ gap, index })).filter(({ gap }) => gap >= 0.8 * most).sort((a, b) => b.gap - a.gap).map(({ index }) => ({ index }));
}

const TOP = (c) => {
  const { top, count } = highest(c);
  const { p } = c.data;
  const { F } = c;
  return [`Per avere 1 lì un numero deve valere almeno ${F.int(top)}, e i numeri arrivano solo a ${F.int(p - 1)}: ${F.int(count)} su ${F.int(p)}. Per questo, a destra, la linea tratteggiata scende.`, `To have a 1 there a number must be at least ${F.int(top)}, and the numbers only go up to ${F.int(p - 1)}: ${F.int(count)} out of ${F.int(p)}. That is why, on the right, the dashed line goes down.`];
};
const digitsX = guide(
  ['Ogni cifra di x vale 1 metà delle volte?', 'Is each digit of x a 1 half of the time?'],
  look(({ data: { values, distinct }, F }) => {
    const [it, en] = among(distinct, ['x', 'x'], F);
    return [`Scritta in binario, la x di un punto è una fila di ${values.length} cifre, 0 o 1. Ogni barra dice quanto spesso una cifra è 1, ${it}.`, `Written in binary, the x of a point is a row of ${values.length} digits, 0 or 1. Each bar says how often one digit is 1, ${en}.`];
  }, { x: ['le cifre di x, dalla più piccola', 'the digits of x, from the smallest'], y: ONES }),
  pick((c) => [`Contando da 0 a ${c.F.int(c.data.p - 1)}, quanti numeri hanno 1 nella cifra che vale ${c.F.int(highest(c).top)}?`, `Counting from 0 to ${c.F.int(c.data.p - 1)}, how many numbers have a 1 in the digit worth ${c.F.int(highest(c).top)}?`], [
    [['La metà', 'Half of them'], false, TOP],
    [(c) => {
      const { top, count } = highest(c);
      const [t, n] = [c.F.int(top), c.F.int(count)];
      return count === 1 ? [`Solo il ${t}`, `Only ${t} itself`] : [`Solo quelli da ${t} in su: ${n}`, `Only those from ${t} up: ${n}`];
    }, true, TOP],
    [['Nessuno', 'None'], false, TOP],
  ]),
  find((c) => furthestBars(c), {
    when: (c) => furthestBars(c).length > 0,
    quiet: true,
    text: ['Trovate la barra più lontana dalla sua linea tratteggiata: passate sopra le barre, o toccatele.', 'Find the bar furthest from its dashed line: move over the bars, or tap them.'],
    after: (c) => {
      const { values, expected, z, distinct } = c.data;
      const i = c.found.index;
      const counted = z.filter((v) => v !== null).length;
      const chance = oneOf(z[i], counted);
      const [ones, all, usual, often] = [c.F.int(Math.round(values[i] * distinct)), c.F.int(distinct), c.F.about(expected[i] * distinct), c.F.often(chance)];
      const here = distinct === 1
        ? [`Qui la cifra vale ${ones} nell'unica x che esce, e la linea dice 1 circa ${c.F.hundred(expected[i])} volte su 100.`, `Here the digit is ${ones} in the only x that comes up, and the line says 1 about ${c.F.hundred(expected[i])} times out of 100.`]
        : [`Qui la cifra è 1 in ${ones} x su ${all}, la linea circa ${usual}.`, `Here the digit is 1 in ${ones} x out of ${all}, the line about ${usual}.`];
      const why = chance >= 0.05
        ? [`Con ${counted} cifre capita: il caso, da solo, ne porta almeno una così lontano ${often}.`, `With ${counted} digits it happens: chance alone takes at least one this far ${often}.`]
        : [`È tanto: anche con ${counted} cifre, il caso da solo ne porta una così lontano solo ${often}.`, `That is a lot: even with ${counted} digits, chance alone takes one this far only ${often}.`];
      return join(here, why)(c);
    },
  }),
  so((c) => {
    const { top, count } = highest(c);
    const { p } = c.data;
    const [t, last, share] = [c.F.int(top), c.F.int(p - 1), c.F.hundred(count / p)];
    const which = count === 1 ? [`solo per il ${t}`, `only for ${t} itself`] : [`solo per i numeri da ${t} a ${last}`, `only for the numbers from ${t} to ${last}`];
    return [`Quasi tutte sì, come monete. La più grande no: è 1 ${which[0]}, ${share} volte su 100, perché i numeri si fermano a ${last}. Non è un difetto della curva.`, `Nearly all of them, like coins. Not the biggest: it is 1 ${which[1]}, ${share} times out of 100, because the numbers stop at ${last}. It is no flaw of the curve.`];
  }),
);

const PARITY = ({ data: { p } }) => [`p = ${p} è dispari, e un dispari meno un pari dà un dispari. Così ogni altezza pari ha un gemello dispari, e viceversa.`, `p = ${p} is odd, and an odd number minus an even one is odd. So every even height has an odd twin, and the other way round.`];
const digitsY = guide(
  ['Un\'altezza pari ha sempre un gemello dispari?', 'Does an even height always have an odd twin?'],
  look(({ data: { values, distinct }, F }) => {
    const [it, en] = among(distinct, ['altezze', 'heights'], F);
    return [`Anche l'altezza y, in binario, è una fila di ${values.length} cifre. Ogni barra dice quanto spesso una cifra è 1, ${distinct === 1 ? 'nell\'unica altezza che esce' : it}.`, `The height y too, in binary, is a row of ${values.length} digits. Each bar says how often one digit is 1, ${distinct === 1 ? 'in the only height that comes up' : en}.`];
  }, { x: ['le cifre di y, dalla più piccola', 'the digits of y, from the smallest'], y: ONES }),
  pick(['Ogni punto ha un gemello specchiato, alla stessa x e all\'altezza p - y. Se y è pari, p - y è...', 'Every point has a mirrored twin, at the same x and at height p - y. If y is even, p - y is...'], [
    [['Pari', 'Even'], false, PARITY],
    [['Dispari', 'Odd'], true, PARITY],
    [['Dipende da y', 'It depends on y'], false, PARITY],
  ]),
  find('first', {
    quiet: true,
    text: ['La prima barra è la cifra che dice se l\'altezza è pari (0) o dispari (1): passateci sopra, o toccatela.', 'The first bar is the digit that says whether the height is even (0) or odd (1): move over it, or tap it.'],
    after: ({ data: { values, distinct }, F }) => {
      if (distinct === 1) return ['Qui c\'è una sola altezza, 0: è il gemello di sé stessa, e la cifra vale 0.', 'Here there is a single height, 0: it is its own twin, and the digit is 0.'];
      const ones = Math.round(values[0] * distinct);
      const [it, en] = [ones === 1 ? '1 altezza' : `${F.int(ones)} altezze`, ones === 1 ? '1 height' : `${F.int(ones)} heights`];
      const all = F.int(distinct);
      return 2 * ones === distinct
        ? [`Vale 1 per ${it} su ${all}: esattamente la metà, perché le altezze arrivano a coppie di gemelli.`, `It is 1 for ${en} out of ${all}: exactly half, because the heights come in pairs of twins.`]
        : [`Vale 1 per ${it} su ${all}: la metà, se si toglie l'altezza 0, che è il gemello di sé stessa.`, `It is 1 for ${en} out of ${all}: half, once height 0 is left out, being its own twin.`];
    },
  }),
  so(['Sì, sempre: altezza 0 a parte, le altezze arrivano a coppie, una pari e una dispari. Per questo la prima cifra fa metà e metà per una regola, non per caso.', 'Yes, always: height 0 aside, the heights come in pairs, one even and one odd. That is why the first digit is half and half because of a rule, not by chance.']),
);

// ---------------------------------------------------------------------------
// e) Il legame fra le cifre di k e quelle del punto
// ---------------------------------------------------------------------------

/** The map rejects independence because different starting points are put together. */
const mixed = ({ data: { pooled, orders, pValue } }) => pooled && orders > 1 && pValue !== null && pValue < 0.05;
const MIXED = ['Partendo da punti diversi si fanno giri di lunghezze diverse, e i k grandi ci sono solo nei giri lunghi, che passano da altri punti. Le cifre alte di k dicono da quale giro viene il punto: è un effetto del miscuglio.', 'Starting from different points one makes rounds of different lengths, and the large k exist only in the long rounds, which go through other points. The high digits of k tell which round the point comes from: it is an effect of the mixture.'];
const PAIRWISE = ['Confronta le cifre a due a due. Il punto dipende da k in tutto e per tutto, ma con un conto che mescola tutte le cifre insieme: un legame così la mappa non lo vede.', 'It compares the digits two by two. The point depends on k entirely, but through a sum that mixes all the digits together: a link like that the map does not see.'];
const digitsLink = guide(
  ['Le cifre di k si vedono nel punto d\'arrivo?', 'Do the digits of k show in the landing point?'],
  look(['Ogni riga è una cifra di k, ogni colonna una cifra del punto d\'arrivo: prima x, poi y. Rosso se vanno d\'accordo, blu se fanno il contrario, chiaro se si ignorano, grigio se una non cambia mai.', 'Each row is a digit of k, each column a digit of the landing point: x first, then y. Red if they agree, blue if they do the opposite, pale if they ignore each other, grey if one never changes.']),
  find((c) => mostColoured(c), {
    when: (c) => mostColoured(c).length > 0,
    quiet: true,
    text: ['Trovate la casella più colorata: passateci sopra, o toccatela.', 'Find the most coloured cell: move over it, or tap it.'],
    after: (c) => {
      const here = [`Qui il legame vale ${c.F.num(cellAt(c, c.found), 2)}, su una scala da -1 a 1.`, `Here the link is ${c.F.num(cellAt(c, c.found), 2)}, on a scale from -1 to 1.`];
      const { pValue } = c.data;
      const whole = pValue === null
        ? ['Con così pochi punti d\'arrivo non si può dire se è tanto o poco.', 'With so few landing points one cannot tell whether that is a lot.']
        : [`Ma conta la mappa intera: il caso, da solo, ne fa una almeno così colorata ${c.F.often(pValue)}.`, `But the whole map is what counts: chance alone makes one at least this coloured ${c.F.often(pValue)}.`];
      return join(here, whole)(c);
    },
  }),
  pick(['Il confronto con il caso dice che k e il punto sono legati. Da dove viene il legame?', 'The comparison with chance says that k and the point are linked. Where does the link come from?'], [
    [['Dal modo di saltare lungo la curva', 'From the way of jumping along the curve'], false, MIXED],
    [['Dai punti di partenza messi insieme', 'From the starting points put together'], true, MIXED],
    [['Dal caso', 'From chance'], false, MIXED],
  ], { when: mixed }),
  pick(['Questa mappa vede ogni legame fra k e il punto?', 'Does this map see every link between k and the point?'], [
    [['Sì, qualunque legame', 'Yes, any link'], false, PAIRWISE],
    [['Solo quelli fra una cifra e un\'altra', 'Only those between one digit and another'], true, PAIRWISE],
    [['Nessun legame', 'No link at all'], false, PAIRWISE],
  ], { when: (c) => !mixed(c) && cellsOf(c).length > 0 }),
  so(['Sì, ma per colpa del miscuglio: le cifre alte di k dicono da quale giro viene il punto. Partendo da un solo G, scelto nel menu, il legame non si vede più.', 'Yes, but because of the mixture: the high digits of k tell which round the point comes from. Starting from a single G, chosen in the menu, the link no longer shows.'], { when: mixed }),
  so(['No: tutte le caselle sono a zero, per costruzione. Con tutti i punti di partenza, ogni k porta su tutti i punti della curva, e non può dire niente di dove si arriva.', 'No: every cell is zero, by construction. With all the starting points, every k leads to all the points of the curve, and it cannot tell anything about where one lands.'], { when: (c) => !mixed(c) && c.data.strongest === 0 }),
  so(['Sembra di sì: la mappa è più colorata di quasi tutte quelle fatte a caso. Su un gruppo di punti così piccolo la regola dei salti si vede anche nelle cifre.', 'It seems so: the map is more coloured than nearly all those made by chance. On such a small group of points the rule of the jumps shows in the digits too.'], { when: (c) => !mixed(c) && c.data.strongest > 0 && c.data.pValue !== null && c.data.pValue < 0.05 }),
  so(['No: nessuna cifra di k si legge nel punto, e la mappa è come quelle fatte a caso. Eppure il punto dipende da k fino all\'ultima cifra: la mappa vede solo i legami semplici.', 'No: no digit of k can be read in the point, and the map is like those made by chance. Yet the point depends on k down to the last digit: the map sees only the simple links.'], { when: (c) => c.data.strongest > 0 && c.data.pValue !== null && c.data.pValue >= 0.05 }),
  so(['Non si può dire: con così pochi punti d\'arrivo la mappa non ha abbastanza da confrontare. Scegliete un punto di partenza da cui si fanno più salti.', 'One cannot tell: with so few landing points the map has too little to compare. Choose a starting point that makes more jumps.'], { when: (c) => c.data.strongest === null || (c.data.strongest > 0 && c.data.pValue === null) }),
);

// ---------------------------------------------------------------------------
// f) L'effetto valanga
// ---------------------------------------------------------------------------

const changes = guide(
  ['Di quante cifre cambia il punto, di solito?', 'By how many digits does the point usually change?'],
  sketch('bars', ({ data: { bits } }) => [`Si cambia una sola cifra di k e si confrontano i due punti d'arrivo: x e y insieme fanno ${bits} cifre. Disegnate quante coppie cambiano in 0, 1, 2... cifre.`, `One digit of k is changed and the two landing points are compared: x and y together make ${bits} digits. Draw how many pairs change in 0, 1, 2... digits.`], {
    hide: ['expected'],
    marks: [axis('x', ['quante cifre cambiano', 'how many digits change']), axis('y', ['quante coppie', 'how many pairs'])],
  }),
  look(({ data: { pairs, average }, F }) => [`${pairs === 1 ? 'La coppia provata è una' : `Le coppie provate sono ${F.int(pairs)}`}. In media cambiano ${F.hundred(average)} cifre su 100 del punto.`, `${pairs === 1 ? 'One pair was tried' : `${F.int(pairs)} pairs were tried`}. On average ${F.hundred(average)} digits out of 100 of the point change.`], { x: ['quante cifre cambiano', 'how many digits change'], y: ['quante coppie', 'how many pairs'] }),
  light('expected', ({ data: { ideal }, F }) => [`I trattini sono un mescolatore ideale: ogni cifra cambia per conto suo, in media ${F.hundred(ideal)} volte su 100.`, `The dashes are an ideal scrambler: every digit changes on its own, on average ${F.hundred(ideal)} times out of 100.`]),
  find('max', {
    quiet: true,
    text: ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'],
    after: ({ data: { values, bits }, found, F }) => {
      const [d, n] = [found.index, values[found.index]];
      return [`La cosa più comune è che ${d === 1 ? 'cambi 1 cifra' : `cambino ${d} cifre`} su ${bits}: ${n === 1 ? '1 coppia' : `${F.int(n)} coppie`}.`, `The most common thing is that ${d} ${d === 1 ? 'digit changes' : 'digits change'} out of ${bits}: ${F.int(n)} ${n === 1 ? 'pair' : 'pairs'}.`];
    },
  }),
  so(({ data: { average, ideal }, F }) => {
    const [a, i] = [F.hundred(average), F.hundred(ideal)];
    const near = Math.abs(average - ideal) < 0.03;
    const than = average < ideal ? ['meno', 'fewer'] : ['più', 'more'];
    const how = near
      ? [`Circa ${a} su 100, quasi quante un mescolatore ideale, ${i}.`, `About ${a} out of 100, nearly as many as an ideal scrambler, ${i}.`]
      : [`Circa ${a} su 100, un po' ${than[0]} di un mescolatore ideale, ${i}.`, `About ${a} out of 100, a few ${than[1]} than an ideal scrambler, ${i}.`];
    return [`${how[0]} Un passo piccolo su k porta lontano sulla curva: due chiavi vicine non danno punti vicini.`, `${how[1]} A small step in k goes far on the curve: two neighbouring keys do not give neighbouring points.`];
  }),
);

const CHANCE = ({ data: { pValue }, F }) => [`Il caso, da solo, fa una mappa almeno così colorata ${F.often(pValue)}.`, `Chance alone makes a map at least this coloured ${F.often(pValue)}.`];
const strongCell = guide(
  ['Fra tante caselle, una molto colorata è un indizio?', 'Among many cells, is a very coloured one a clue?'],
  look(['Ogni riga è una cifra di k che si cambia, ogni colonna una cifra del punto d\'arrivo. Il colore dice se quella cifra cambia più (rosso) o meno (blu) che in funzioni fatte a caso: chiaro se uguale, grigio se non si può dire.', 'Each row is a digit of k that is changed, each column a digit of the landing point. The colour says whether that digit changes more (red) or less (blue) than in functions made by chance: pale if the same, grey if one cannot tell.']),
  find((c) => mostColoured(c), {
    when: (c) => mostColoured(c).length > 0,
    quiet: true,
    text: ['Trovate la casella più colorata: passateci sopra, o toccatela.', 'Find the most coloured cell: move over it, or tap it.'],
    after: (c) => {
      const z = Math.abs(cellAt(c, c.found));
      const many = cellsOf(c).length;
      return [`Qui la differenza è ${c.F.num(z, 1)} volte quella di solito. Con ${c.F.int(many)} caselle il caso, da solo, ne fa almeno una così ${c.F.often(oneOf(z, many))}.`, `Here the difference is ${c.F.num(z, 1)} times the usual one. With ${c.F.int(many)} cells chance alone makes at least one like it ${c.F.often(oneOf(z, many))}.`];
    },
  }),
  pick(({ data: { cells }, F }) => [`Il confronto guarda tutte le ${F.int(cells)} caselle insieme. Quanto spesso funzioni fatte a caso danno una mappa almeno così colorata?`, `The comparison looks at all ${F.int(cells)} cells together. How often do functions made by chance give a map at least this coloured?`], [
    [['Quasi mai', 'Almost never'], ({ data }) => data.pValue < 0.05, CHANCE],
    [['Ogni tanto', 'Now and then'], ({ data }) => data.pValue >= 0.05 && data.pValue < 0.5, CHANCE],
    [['Spesso', 'Often'], ({ data }) => data.pValue >= 0.5, CHANCE],
  ], { when: ({ data }) => data.pValue !== null }),
  so(['Qui sì, ma per colpa del miscuglio: con tanti punti di partenza le stesse coppie di punti tornano più volte, e nelle funzioni fatte a caso no.', 'Here yes, but because of the mixture: with many starting points the same pairs of points come back many times, and in the functions made by chance they do not.'], { when: ({ data }) => data.pooled && data.pValue !== null && data.pValue < 0.05 }),
  so(['Qui sì: la mappa intera è più colorata di quasi tutte quelle fatte a caso. Su un gruppo di punti così piccolo cambiare una cifra di k vuol dire sempre aggiungere lo stesso salto.', 'Here yes: the whole map is more coloured than nearly all those made by chance. On such a small group of points, changing a digit of k always means adding the same jump.'], { when: ({ data }) => !data.pooled && data.pValue !== null && data.pValue < 0.05 }),
  so(['Da sola no: fra tante caselle qualcuna molto colorata capita anche al caso. Conta la mappa intera, e questa è come quelle fatte a caso.', 'Not on its own: among many cells some very coloured one happens by chance too. The whole map is what counts, and this one is like those made by chance.'], { when: ({ data }) => data.pValue !== null && data.pValue >= 0.05 }),
  so(['Non si può dire: le coppie sono troppo poche per confrontare la mappa con il caso.', 'One cannot tell: there are too few pairs to compare the map with chance.'], { when: ({ data }) => data.pValue === null }),
);

// ---------------------------------------------------------------------------
// 2. L'animazione: come si somma un punto a un altro
// ---------------------------------------------------------------------------

const RULE = ['Ogni somma segue la stessa regola: la retta per i due punti, il terzo punto in cui incontra la curva, e il suo specchio.', 'Every sum follows the same rule: the line through the two points, the third point where it meets the curve, and its mirror image.'];

/**
 * What the sum on screen did, in words, once its result is there. The
 * reader may go on pressing the buttons: between two sums, and when the
 * animation is over, the words are the rule that every sum follows.
 */
function sumWords({ data: { op, phase } }) {
  if (!op || op.kind === 'identity' || phase !== 'result') return RULE;
  const R = `${op.multiple}G = ${fmt(op.result)}`;
  if (op.vertical) return ['I due punti sono uno lo specchio dell\'altro: la retta è verticale e non incontra altri punti. Il risultato è O, il "punto all\'infinito", che fa da zero.', 'The two points are each other\'s mirror image: the line is vertical and meets no other point. The result is O, the "point at infinity", which acts as zero.'];
  // the line may just touch the curve at one of the two points, and meet it nowhere else: that point is the third one too
  const same = (A) => !!A && A.x === op.third.x && A.y === op.third.y;
  const T = fmt(op.third);
  if (op.kind === 'double') {
    const tangent = [`Per raddoppiare ${fmt(op.P)} si usa la retta che sfiora la curva in quel punto, la tangente.`, `To double ${fmt(op.P)} one uses the line that just touches the curve at that point, the tangent.`];
    const third = same(op.P)
      ? [`Qui non incontra la curva da nessun'altra parte: il terzo punto è ${T} stesso, e il risultato, ${R}, è il suo specchio, alla stessa x.`, `Here it meets the curve nowhere else: the third point is ${T} itself, and the result, ${R}, is its mirror image, at the same x.`]
      : [`Incontra la curva in un terzo punto, ${T}, e il risultato, ${R}, è il suo specchio, alla stessa x.`, `It meets the curve at a third point, ${T}, and the result, ${R}, is its mirror image, at the same x.`];
    return [`${tangent[0]} ${third[0]}`, `${tangent[1]} ${third[1]}`];
  }
  if (same(op.P) || same(op.Q)) return [`Per sommare ${fmt(op.P)} e ${fmt(op.Q)} si traccia la retta che li unisce. In ${T} sfiora appena la curva, e quello è anche il terzo punto: il risultato, ${R}, è il suo specchio, alla stessa x.`, `To add ${fmt(op.P)} and ${fmt(op.Q)} one draws the line through them. At ${T} it just touches the curve, and that is the third point too: the result, ${R}, is its mirror image, at the same x.`];
  return [`Per sommare ${fmt(op.P)} e ${fmt(op.Q)} si traccia la retta che li unisce: incontra la curva in un terzo punto, ${T}, e il risultato, ${R}, è il suo specchio, alla stessa x.`, `To add ${fmt(op.P)} and ${fmt(op.Q)} one draws the line through them: it meets the curve at a third point, ${T}, and the result, ${R}, is its mirror image, at the same x.`];
}

const FAST = ['Raddoppiando si fa al massimo un raddoppio e una somma per ogni cifra binaria della chiave: con 256 cifre, meno di 512 operazioni. Sommando G una volta dopo l\'altra ne servirebbe un numero di quasi 80 cifre.', 'By doubling one makes at most one doubling and one sum for each binary digit of the key: with 256 digits, fewer than 512 operations. Adding G one time after another would take a number of them with nearly 80 digits.'];
const adding = guide(
  ['Come si somma un punto a un altro?', 'How do you add one point to another?'],
  look(({ data: { p, k } }) => [`Ogni pallino grigio è un punto della curva: due numeri da 0 a ${p - 1}, x e y, che rispettano la sua formula. La chiave pubblica kG si trova partendo da G e sommandolo a sé stesso, k = ${k} volte.`, `Each grey dot is a point of the curve: two numbers from 0 to ${p - 1}, x and y, that satisfy its formula. The public key kG is found by starting from G and adding it to itself, k = ${k} times.`], { x: ['x', 'x'], y: ['y, l\'altezza', 'y, the height'] }),
  move('animStep', (params, c) => !!c.data.op && c.data.op.kind !== 'identity' && c.data.phase === 'result', ['Premete Passo, una volta dopo l\'altra, finché compare il risultato della prima somma.', 'Press Step, one time after another, until the result of the first sum appears.'], {
    when: ({ data }) => data.sums > 0,
    after: sumWords,
  }),
  // the line is lit when it is on screen: the reader may have skipped the step before
  light(({ data }) => (data.segments.length ? 'line' : null), ['Le rette escono da un lato del quadrato e rientrano da quello opposto: i conti ricominciano da 0 dopo p - 1, come le ore dopo mezzanotte. Solo quelle orizzontali o verticali restano dentro.', 'The lines leave the square on one side and come back in on the opposite one: the sums start again from 0 after p - 1, like the hours after midnight. Only horizontal or vertical ones stay inside.'], { when: ({ data }) => data.sums > 0 }),
  pick(['Una chiave vera ha quasi 80 cifre. Raddoppiando a ogni sua cifra binaria, quante operazioni servono?', 'A real key has nearly 80 digits. Doubling at each of its binary digits, how many operations does it take?'], [
    [['Qualche centinaio', 'A few hundred'], true, FAST],
    [['Qualche miliardo', 'A few billion'], false, FAST],
    [['Un numero di quasi 80 cifre', 'A number with nearly 80 digits'], false, FAST],
  ]),
  so(['Con la geometria: la retta per i due punti incontra la curva in un terzo punto, e la somma è il suo specchio. Così da G a kG bastano pochi passi; da kG a k, invece, non c\'è scorciatoia.', 'With geometry: the line through the two points meets the curve at a third point, and the sum is its mirror image. So going from G to kG takes a few steps; from kG back to k, instead, there is no shortcut.']),
);

// ---------------------------------------------------------------------------
// Le guide, per nome
// ---------------------------------------------------------------------------

/** The guides of the nine charts of an analysis, by the name of the chart within its section. */
const ANALYSIS = Object.freeze({
  histX: whereX,
  histY: whereY,
  freqX: sameX,
  freqY: sameY,
  bitsX: digitsX,
  bitsY: digitsY,
  correlation: digitsLink,
  distances: changes,
  sac: strongCell,
});

/** The sections of the statistics: the curve of the assignment and the larger ones, with the same charts. */
const ANALYSIS_SECTIONS = Object.freeze(['task', 'ext']);

const GUIDES = Object.freeze({
  'guru/animation': adding,
  ...Object.fromEntries(ANALYSIS_SECTIONS.flatMap((where) => Object.entries(ANALYSIS).map(([name, g]) => [`${where}/${name}`, g]))),
});

return { ANALYSIS_SECTIONS, GUIDES };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw1/texts.js
// I testi dell'Homework #1 - Exercise 1 in italiano e in inglese. Li usano sia la pagina
// del sito sia il programma scaricabile, cosi' le due versioni dicono le
// stesse cose con le stesse parole. I parametri della consegna arrivano da
// TASK e ogni numero delle analisi dagli argomenti: nessuna frase contiene
// "17" o "(1, 5)" scritti a mano, e cambiando TASK cambia tutto il testo.
const { TASK } = Homework1;
const { bitsBeyond, worstBit } = view$;

const fmtPoint = (P) => (P === null ? 'O' : `(${P.x}, ${P.y})`);

/** Number formatting of one language: decimal separator and "not defined" marker. */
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
    pct: (v) => (missing(v) ? na : `${local((100 * v).toFixed(1))}%`),
    short: (v) => (missing(v) ? na : local(String(v))),
  };
}

/** Binary digits 1 at the end of p: the low bits that y and p - y always have complementary. */
const trailingOnes = (p) => {
  let t = 0;
  for (let q = p; q & 1; q >>>= 1) t++;
  return t;
};

/** "1 cella", "2 celle": a count with its noun in the right number. */
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/**
 * The assignment as the professor wrote it, block by block. The curve, the
 * base point and the key come from TASK, the same constant the program uses:
 * the quotation and the computation cannot drift apart.
 */
const originalAssignment = (task = TASK) => [
  { type: 'title', text: 'HMWK 1 - Example App: Public-Key Cryptography PRIVATE KEY → PUBLIC KEY in Ethereum' },
  {
    type: 'p',
    text: 'Notes: Elliptic-curve scalar multiplication can be viewed as a cryptographic one-way function. It is deterministic and easy to compute in the forward direction: private key k → public key Q = kG while recovering k from Q is computationally difficult. It therefore shares some properties with cryptographic hash functions, but it is based on the Elliptic Curve Discrete Logarithm Problem (ECDLP) and is used for public-key cryptography and digital signatures.',
  },
  { type: 'p', text: 'The goal is to understand the basic idea of elliptic-curve scalar multiplication, not to implement a real cryptographic system.' },
  { type: 'heading', text: 'TASK' },
  {
    type: 'p',
    text: 'Write a small JavaScript/html/css program showing how a private key can be used to generate a public key using elliptic-curve scalar multiplication. (In Ethereum, the relevant elliptic curve is secp256k1).',
  },
  {
    type: 'lines',
    lines: [
      `Hints: For this exercise, use a small toy curve: y² = x³ + ${task.b} (mod ${task.p})`,
      `For example, use for instance the following base point: G = ${fmtPoint(task.G)} Choose for instance a small private key: k = ${task.k}`,
      'The public key is: Q = kG  Define the toy curve and the base point G. Define the private key k.',
      'Implement the basic point-addition operation. Compute and print: G, 2G, 3G, ..., kG. Or use  afaster method for a larger k.',
      'Print the final point as the TOY PUBLIC KEY.',
    ],
  },
  { type: 'p', text: 'OPTIONAL-GURU LEVEL :-)  Make a slown-down visual representation of the algo (may use the canvas or SVG, whatever you like better)' },
  { type: 'heading', text: '== STATISTICAL EXPLORATION ==' },
  { type: 'p', text: 'Repeat the experiment with different values of k and, if useful, different valid base points.' },
  { type: 'p', text: 'Explore simple statistical properties of the resulting points, for example:' },
  {
    type: 'list',
    items: [
      'distribution of x and y coordinates;',
      'frequency of individual values;',
      'distribution of bits;',
      'apparent uniformity;',
      'correlations between input and output;',
      'possible avalanche-like behaviour.',
    ],
  },
  {
    type: 'p',
    text: 'Discuss which of these properties are meaningful for a cryptographic one-way function and which are properties specifically associated with cryptographic hash functions.',
  },
];

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const IT = formatters(',', 'n/d');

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
    task: '1. TASK: dalla chiave privata alla chiave pubblica',
    setup: '1.1 Curva giocattolo, punto base e chiave privata',
    addition: '1.2 La somma di punti',
    multiples: '1.3 G, 2G, 3G, ..., kG',
    fast: '1.4 Un metodo più rapido per k grandi: double-and-add',
    publicKey: '1.5 La TOY PUBLIC KEY',
    guru: '2. OPTIONAL - GURU LEVEL: l’algoritmo al rallentatore',
    stats: '3. STATISTICAL EXPLORATION',
    statsTask: '3.1 Sulla curva della consegna',
    distribution: 'a. Distribuzione delle coordinate x e y',
    frequency: 'b. Frequenza dei singoli valori',
    bits: 'c. Distribuzione dei bit',
    uniformity: 'd. Uniformità apparente',
    correlation: 'e. Correlazioni fra ingresso e uscita',
    avalanche: 'f. Effetto valanga',
    statsExt: '3.2 Estensione: curve giocattolo più grandi',
    discussion: '4. Discussione: funzione a senso unico o funzione di hash?',
    definitions: '4.1 Definizioni',
    properties: '4.2 Le sei proprietà, una per una',
    inversion: '4.3 Invertire Q: perché la chiave giocattolo non è a senso unico',
    conclusion: '4.4 Conclusioni',
  },
  assignment: {
    intro: (task) => [
      'In Ethereum la chiave privata è un intero k scelto a caso fra 1 e n - 1, dove n ≈ 2^256 è l’ordine del punto base, e la chiave pubblica è il punto Q = kG della curva ellittica secp256k1, y² = x³ + 7 su un campo primo di 256 bit. Calcolare Q a partire da k è veloce; risalire a k partendo da Q è il problema del logaritmo discreto su curva ellittica (ECDLP), per cui non si conosce alcun algoritmo efficiente.',
      `La consegna chiede di mostrarlo su una curva giocattolo con la stessa equazione, y² = x³ + ${task.b} (mod ${task.p}), con punto base G = ${fmtPoint(task.G)} e chiave privata k = ${task.k}. La pagina la segue punto per punto: il TASK (sezione 1), il livello guru facoltativo (sezione 2), l’esplorazione statistica (sezione 3) e la discussione finale (sezione 4). I valori si possono cambiare; quando non sono più quelli della consegna la pagina lo segnala, e un pulsante li ripristina. I grafici si muovono: si ingrandiscono e si spostano (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera), le barre per gruppi interi e le mappe di calore per righe e colonne.`,
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Com’è stato assegnato, in inglese.',
  },
  setup: {
    fieldLabel: 'Campo F_p',
    baseLabel: 'Punto base G',
    keyLabel: 'Chiave privata k',
    orderWord: 'ordine',
    taskTag: 'della consegna',
    taskBadge: (task) => `Valori della consegna: y² = x³ + ${task.b} (mod ${task.p}), G = ${fmtPoint(task.G)}, k = ${task.k}.`,
    customBadge: (task) => `Valori diversi da quelli della consegna, che usa y² = x³ + ${task.b} (mod ${task.p}), G = ${fmtPoint(task.G)} e k = ${task.k}.`,
    restore: 'Ripristina i valori della consegna',
    kHint: (max) => `Un intero da 1 a ${max}.`,
    kError: {
      empty: 'Inserisci la chiave privata k.',
      notInteger: (t) => `"${t}" non è un intero positivo: sono ammesse solo le cifre da 0 a 9.`,
      range: (max) => `k deve essere un intero da 1 a ${max}.`,
      fallback: (k) => `Finché il valore non è valido resta in uso l’ultimo corretto, k = ${k}.`,
    },
    curveSummary: (p, b, count, n) =>
      `La curva y² = x³ + ${b} su F_${p} ha ${count - 1} punti affini più il punto all’infinito O, ${count} punti in tutto. G genera un sottogruppo di ${n} punti: kG dipende solo da k modulo ${n}.`,
    pointsTitle: 'I punti della curva',
    pointsLegend: 'In blu i multipli di G, cioè il sottogruppo che genera; bordati G (arancione) e la chiave pubblica Q (rosso).',
  },
  addition: {
    intro:
      'Il gruppo dei punti si costruisce con la regola della corda e della tangente. Per sommare P = (x1, y1) e Q = (x2, y2) si traccia la retta che li unisce (la tangente se P = Q): incontra la curva in un terzo punto, -R, e la somma è il suo simmetrico rispetto all’asse x, R = P + Q. In formule, modulo p:',
    formulas: (task) => [
      'P ≠ Q:   λ = (y2 - y1) / (x2 - x1)',
      `P = Q:   λ = (3·x1² + a) / (2·y1)        (qui a = ${task.a})`,
      'x3 = λ² - x1 - x2        y3 = λ·(x1 - x3) - y1',
      'P + (-P) = O,   P + O = P        (O: punto all’infinito, elemento neutro)',
    ],
    note: 'Dividere modulo p significa moltiplicare per l’inverso modulare, calcolato con l’algoritmo di Euclide esteso. Le funzioni del programma rifiutano qualunque ingresso che non sia un punto della curva, invece di restituire in silenzio un risultato sbagliato.',
  },
  multiples: {
    intro: 'Come chiede la consegna, ogni riga somma G alla precedente: k - 1 somme di punti. Sotto la tabella, lo stesso calcolo come lo stampa il programma, anche da terminale con node homework1.js.',
    colMultiple: 'Multiplo',
    colPoint: 'Punto',
    colOperation: 'Operazione',
    colLambda: 'λ',
    kinds: {
      start: 'punto di partenza',
      add: 'somma (corda)',
      double: 'raddoppio (tangente)',
      inverse: 'P + (-P) = O (retta verticale)',
      identity: 'O + G = G',
    },
    tooMany: (k, limit) => `Con k = ${k} servirebbero ${k - 1} somme: oltre ${limit} la tabella non le elenca, e il calcolo passa al double-and-add (1.4).`,
    printedTitle: 'Output del programma',
  },
  fast: {
    intro: (k, bits, steps) =>
      `Si scrive k = ${k} in binario, ${bits}, e si leggono i bit da sinistra. Il primo bit, sempre 1, carica R = G; per ogni bit successivo si raddoppia R e, se il bit vale 1, si somma G. Bastano ${steps - 1} operazioni di gruppo invece delle ${k - 1} della somma ripetuta: il costo cresce con il numero di bit di k, non con k. Per una chiave Ethereum di 256 bit sono circa 383 operazioni (255 raddoppi e in media circa 128 somme), invece di circa 2^256.`,
    colBit: 'Bit di k',
    colOperation: 'Operazione',
    colR: 'R',
    colPoint: 'Punto',
    ops: { load: 'R = G', double: 'R = 2R', add: 'R = R + G' },
  },
  publicKey: {
    intro: 'Il punto finale, stampato come chiede la consegna:',
    label: 'TOY PUBLIC KEY',
    infinity:
      'Q = O, il punto all’infinito: k è un multiplo dell’ordine di G. O non è una chiave pubblica valida, ed è per questo che in Ethereum la chiave privata si sceglie fra 1 e n - 1.',
    ethereum:
      'In Ethereum la chiave pubblica è la coppia (x, y) di Q, 64 byte, e l’indirizzo sono gli ultimi 20 byte del suo hash Keccak-256: lo riprende la sezione 4.4.',
  },
  guru: {
    intro:
      'Ogni operazione è disegnata in cinque fasi sulla griglia p × p: i due operandi; la retta che li unisce (la tangente quando si raddoppia), che si avvolge sul quadrato perché tutto è modulo p; il terzo punto in cui la retta incontra la curva, -R; il suo simmetrico R, che è la somma. In grigio i punti della curva, in blu i multipli di G già calcolati. Passo avanza di una fase alla volta.',
    vizNote: (primes) => `L’animazione usa la curva e la chiave scelte in 1.1 (p = ${primes.join(' o ')}): su griglie più grandi non si leggerebbe nulla.`,
    methodLabel: 'Algoritmo',
    methodRepeated: 'Somma ripetuta: G, 2G, ..., kG',
    methodDouble: 'Double-and-add',
    speedLabel: 'Velocità',
    play: 'Avvia',
    pause: 'Pausa',
    step: 'Passo',
    reset: 'Ricomincia',
    bitsLabel: 'Bit di k',
    phases: {
      operands: 'gli operandi',
      line: 'la retta che li unisce',
      third: 'il terzo punto di intersezione',
      reflect: 'il simmetrico',
      result: 'il risultato',
    },
    progress: (i, n, phase) => `Operazione ${i} di ${n}, ${phase}`,
    caption: (op, phase) => {
      if (!op) return '';
      const m = `${op.multiple}G`;
      if (op.op === 'load') return `${m} = G: si parte da G = ${fmtPoint(op.result)}.`;
      if (op.kind === 'identity' && op.op === 'double') {
        return `R è il punto all’infinito, e 2·O = O: anche ${m} = O, perché ${op.multiple} è un multiplo dell’ordine di G.`;
      }
      if (op.kind === 'identity') {
        return `R è il punto all’infinito, l’elemento neutro: O + G = G, quindi ${m} = G = ${fmtPoint(op.result)} e i multipli ricominciano da capo.`;
      }
      let head;
      if (op.vertical) {
        head = op.kind === 'double'
          ? `Raddoppio di ${fmtPoint(op.P)}: con y = 0 la tangente è verticale`
          : `${fmtPoint(op.P)} + ${fmtPoint(op.Q)}: i due punti sono opposti e la retta è verticale`;
      } else {
        head = op.kind === 'double'
          ? `Raddoppio di ${fmtPoint(op.P)}: tangente con λ = ${op.lambda}`
          : `${fmtPoint(op.P)} + ${fmtPoint(op.Q)}: corda con λ = ${op.lambda}`;
      }
      let tail = '';
      if (op.vertical && phase === 'result') tail = `, non c’è un terzo punto affine e ${m} = O`;
      else if (phase === 'third' && op.third) tail = `, che incontra di nuovo la curva in -R = ${fmtPoint(op.third)}`;
      else if ((phase === 'reflect' || phase === 'result') && op.result) tail = `; il simmetrico di -R è R = ${m} = ${fmtPoint(op.result)}`;
      return `${head}${tail}.`;
    },
    done: (k, Q) => `Fatto: Q = ${k}G = ${fmtPoint(Q)}.`,
    // l'etichetta sopra un punto della curva sotto il puntatore: il multiplo di G che e', se l'animazione ci e' gia' passata
    pointTip: (P, multiple) => (multiple ? `${fmtPoint(P)} = ${multiple}` : `${fmtPoint(P)}, un punto della curva`),
  },
  stats: {
    intro: (task, facts) => [
      'La consegna chiede di ripetere l’esperimento con valori diversi di k e, se utile, con punti base validi diversi, e di esplorare le proprietà statistiche dei punti ottenuti. Per un punto base G si usano tutti i valori di k da 1 a n - 1, dove n è l’ordine di G: oltre n i punti si ripetono, perché kG dipende solo da k modulo n.',
      `Due avvertenze valgono per tutta la sezione. Primo, i dati non sono un campione casuale ma l’intera popolazione dei multipli: i test sono descrittivi, e un p-value misura quanto la popolazione si discosta da un modello, non un’inferenza su qualcosa di più grande. Secondo, la curva della consegna ha ${facts.order} punti in tutto, e anche usando tutti i punti base insieme le osservazioni sono ${facts.pooledN}. Per questo la sezione 3.2 ripete le stesse analisi su curve con la stessa equazione ma più grandi.`,
      'Ogni analisi ha due test: quello che si farebbe d’istinto, che presuppone osservazioni indipendenti e qui non è valido, e uno esatto, che confronta i dati con insiemi o funzioni casuali che rispettano le stesse simmetrie (simulazioni e permutazioni). Le scelte casuali vengono da un generatore con seme fisso: la pagina, il programma scaricabile e il terminale danno gli stessi numeri.',
    ],
    taskIntro: (task, n) =>
      `Il punto base predefinito qui sono tutti i punti validi insieme: con il solo G = ${fmtPoint(task.G)} della consegna, di ordine ${n}, i valori di k sarebbero ${n - 1}, troppo pochi per qualunque statistica. Il selettore permette di scegliere G o un qualunque altro punto della curva.`,
    extIntro: (exts) => {
      const list = exts.map((e) => `p = ${e.p} (${e.order} punti)`).join(', ');
      const parts = [`Le stesse analisi su curve y² = x³ + 7 più grandi: ${list}.`];
      if (exts.every((e) => e.prime)) {
        parts.push('In tutte il numero di punti è primo: ogni punto diverso da O genera l’intero gruppo, come su secp256k1, e non ci sono sottogruppi di ordini diversi da accorpare.');
      }
      if (exts.every((e) => !e.supersingular && !e.anomalous)) {
        parts.push('Nessuna è supersingolare (#E ≠ p + 1) né anomala (#E ≠ p), i due casi deboli della sezione 4.1.');
      }
      return parts.join(' ');
    },
    fieldLabel: 'Campo F_p',
    baseLabel: 'Punto base',
    pooled: 'tutti i punti base validi, insieme',
    defaultTag: 'predefinito',
    taskTag: 'della consegna',
    orderWord: 'ordine',
    pointsShown: (shown, total) => `Nel selettore ${shown} punti su ${total}: su una curva di ordine primo ognuno genera l’intero gruppo.`,
    summary: (s) =>
      s.pooled
        ? `${s.baseCount} punti base, ognuno con tutti i k da 1 al suo ordine meno uno: N = ${s.N} osservazioni.`
        : `G = ${fmtPoint(s.G)}, di ordine n = ${s.n}: N = ${s.N} osservazioni, una per ogni k da 1 a ${s.n - 1}.`,
    ordersLine: (orders) => `Ordini dei punti base: ${orders.map(([o, c]) => `${c} di ordine ${o}`).join(', ')}.`,
    smallSample: (N) => `Con N = ${N} le analisi che seguono hanno pochissima potenza statistica: i numeri sono riportati per completezza, ognuno con la sua avvertenza.`,
    // the legends of the bar charts: the bars and the dashed expectation, each a button that hides its part
    legends: {
      hist: ['osservazioni per classe', 'attese se uniforme'],
      freq: ['volte per valore', 'attese se uniforme, N/p'],
      bits: ['quota di 1 per posizione', 'attesa'],
      distances: ['coppie per numero di bit cambiati', 'riferimento ideale'],
    },
    // the label over a chart, for the bar or the cell under the pointer
    tips: {
      // an expectation hidden from the legend (null) is left out of the label
      hist: (coord, from, to, count, expected) =>
        `${from === to ? `${coord} = ${from}` : `${coord} da ${from} a ${to}`}: ${count} ${count === 1 ? 'osservazione' : 'osservazioni'}${expected === null ? '' : ` (attese ${IT.approx(expected)})`}`,
      freq: (coord, from, to, min, max, expected) => {
        const times = (n) => (n === 0 ? 'mai' : n === 1 ? 'una volta' : `${n} volte`);
        const what = from === to ? `${coord} = ${from}: ${times(max)}` : `${coord} da ${from} a ${to}: ${min === max ? times(max) : `da ${min} a ${max} volte`} ciascuno`;
        return expected === null ? what : `${what} (attese ${IT.approx(expected)})`;
      },
      bit: (coord, b, withExpected = true) =>
        b.fraction === null
          ? `bit ${b.bit} di ${coord}: nessun valore osservato`
          : `bit ${b.bit} di ${coord}: quota di 1 = ${IT.num(b.fraction, 3)} su ${b.distinct} valori distinti${withExpected ? ` (attesa ${IT.num(b.expected, 3)})` : ''}${b.z === null ? '' : `, z = ${IT.num(b.z, 2)}`}`,
      distance: (d, count, expected) => `${d} ${d === 1 ? 'bit cambiato' : 'bit cambiati'}: ${count} ${count === 1 ? 'coppia' : 'coppie'}${expected === null ? '' : ` (attese ${IT.approx(expected)})`}`,
      correlation: (kBit, coord, bit, phi) => `bit ${kBit} di k, bit ${bit} di ${coord}: ${phi === null ? 'φ non definito (bit costante)' : `φ = ${IT.num(phi, 3)}`}`,
      sac: (kBit, coord, bit, z) => `bit ${kBit} di k invertito, bit ${bit} di ${coord}: ${z === null ? 'non definito' : `z = ${IT.num(z, 2)}`}`,
    },
    distribution: {
      intro: 'Quante volte cade ciascun valore di x e di y. Sulle curve piccole una barra per valore, su quelle grandi una barra per classe di valori consecutivi; la linea tratteggiata è ciò che darebbero valori uniformi in [0, p).',
      chartX: 'Distribuzione di x',
      chartY: 'Distribuzione di y',
      explain: (s) => {
        const ux = s.uniformity.x;
        const uy = s.uniformity.y;
        const yRule = s.p % 3 === 2
          ? 'per p ≡ 2 (mod 3) ogni y è possibile, perché x → x³ è biiettiva'
          : `per p ≡ 1 (mod 3) y è possibile solo se y² - ${s.b} è un cubo modulo p, circa un valore su tre`;
        return [
          `Le x osservate sono ${ux.observedValues} valori distinti su ${s.p}, le y ${uy.observedValues}. Non tutti i valori possono comparire: x è l’ascissa di un punto solo se x³ + ${s.b} è un quadrato modulo p, cosa che sull’intera curva accade per ${ux.attainable} valori su ${s.p}, circa la metà; le y possibili sono ${uy.attainable}, perché ${yRule}. Le barre vuote non sono sfortuna statistica: sono valori che la funzione non può produrre.`,
        ];
      },
    },
    frequency: {
      intro: 'La frequenza di ogni singolo valore di x e di y: nel grafico per tutte le curve, e in una tabella per quelle piccole.',
      chartX: 'Frequenza per valore di x (tratteggio: N/p)',
      chartY: 'Frequenza per valore di y (tratteggio: N/p)',
      tableTitle: 'Frequenze per valore',
      colValue: 'Valore',
      colX: 'volte come x',
      colY: 'volte come y',
      tableNote: (p) => `Tutti i ${p} valori di [0, p).`,
      bigNote: (p) => `Con p = ${p} una tabella di ${p} righe non sarebbe leggibile: il grafico mostra ogni valore, e dove una colonna di pixel raccoglie più valori ne mostra il massimo.`,
      explain: (s) => {
        const ux = s.uniformity.x;
        const uy = s.uniformity.y;
        const m = s.correlation.mirror;
        if (s.pooled) {
          return [
            `Accorpando punti base di ordini diversi i valori compaiono un numero variabile di volte (x da ${ux.minMult} a ${ux.maxMult}, y da ${uy.minMult} a ${uy.maxMult}): i punti dei sottogruppi grandi sono contati più spesso. Dentro ogni sottogruppo valgono le regole del punto base singolo: x a coppie, y singole o a terne.`,
          ];
        }
        const out = [];
        out.push(ux.sameMultiplicity && ux.maxMult === 2
          ? `Ogni x osservata compare esattamente 2 volte: kG e (n - k)G = -kG sono punti opposti, (x, y) e (x, -y), con la stessa x. Accade in ${m.matches} coppie su ${m.pairs}.`
          : `Le x compaiono da ${ux.minMult} a ${ux.maxMult} volte: le coppie kG e (n - k)G = -kG hanno sempre la stessa x (${m.matches} coppie su ${m.pairs}), e un punto con y = 0, se c’è, è opposto a se stesso e compare una volta sola.`);
        out.push(s.p % 3 === 2
          ? `Con p ≡ 2 (mod 3), come p = ${s.p}, la mappa x → x³ è biiettiva: per ogni y esiste una sola x con x³ = y² - ${s.b}, quindi ogni y compare al più una volta (qui da ${uy.minMult} a ${uy.maxMult}).`
          : `Con p ≡ 1 (mod 3), come p = ${s.p}, l’equazione x³ = y² - ${s.b} ha zero, una o tre soluzioni, e le tre sono x, βx e β²x, con β radice cubica dell’unità modulo p. Per questo le y compaiono una o tre volte (qui da ${uy.minMult} a ${uy.maxMult}): un’altra struttura che una funzione casuale non avrebbe. Su secp256k1, dove pure p ≡ 1 (mod 3), la mappa (x, y) → (βx, y) è l’endomorfismo usato per accelerare i calcoli, e torna nella sezione 4.2.`);
        return out;
      },
    },
    bits: {
      intro: 'Per ogni posizione di bit, la quota di 1 fra i valori distinti di x e di y. La linea tratteggiata è la quota attesa per un insieme casuale della stessa dimensione e con le stesse simmetrie dei valori osservati: per i bit alti è sotto 1/2 perché p non è una potenza di 2.',
      chartX: 'Bit di x: quota di 1 per posizione',
      chartY: 'Bit di y: quota di 1 per posizione',
      explain: (s) => {
        const Dx = s.bits.x[0].distinct;
        const Dy = s.bits.y[0].distinct;
        const out = [
          `Le quote sono calcolate sui valori distinti (${Dx} per x, ${Dy} per y): i valori ripetuti non portano informazione nuova, si ripetono per ragioni algebriche. Il riferimento è lo stesso del test di uniformità esatto (sezione d): insiemi scelti a caso fra quelli con le stesse simmetrie, per i quali media e varianza di ogni quota si calcolano esattamente. Lo z-score quindi non presuppone osservazioni indipendenti.`,
        ];
        const describe = (b, c) => (b ? `il bit ${b.bit} di ${c} (z = ${IT.num(b.z, 2)})` : `nessun bit di ${c}`);
        out.push(`Gli scarti più grandi dall’atteso sono ${describe(worstBit(s.bits.x), 'x')} e ${describe(worstBit(s.bits.y), 'y')}; oltre |z| = 3 ci sono ${bitsBeyond(s)} bit su ${2 * s.bitLength}.`);
        const fixedY = s.bits.y.filter((b) => b.fixed).map((b) => b.bit);
        if (Dy === s.p) {
          out.push('Per y compaiono tutti i p valori: le quote sono per forza quelle dell’intero [0, p), e non c’è nulla da misurare.');
        } else if (fixedY.length && s.uniformity.y.symmetry === 'pairs') {
          const t = trailingOnes(s.p);
          const which = fixedY.length === 1 ? `Il bit ${fixedY[0]} di y è fissato` : `I bit di y da ${fixedY[0]} a ${fixedY[fixedY.length - 1]} sono fissati`;
          out.push(`${which} dalla simmetria: y e p - y compaiono sempre insieme, e p = ${s.p} in binario è ${s.p.toString(2)}, che finisce con ${t === 1 ? 'una cifra 1' : `${t} cifre 1`}, quindi ${t === 1 ? 'l’ultima cifra' : `le ultime ${t} cifre`} di p - y sono il complemento di quelle di y. Qualunque insieme con questa simmetria ha lì esattamente metà di 1: per quei bit lo z-score non esiste.`);
        }
        return out;
      },
    },
    uniformity: {
      intro: 'Il test χ² confronta i conteggi con quelli di valori uniformi in [0, p), su classi di valori consecutivi: le più numerose possibili (una per valore sulle curve piccole, al più 32 su quelle grandi) purché ognuna attenda almeno 5 osservazioni. Due versioni, una accanto all’altra: quella che si farebbe d’istinto, su tutte le osservazioni e con la distribuzione χ² come riferimento, e quella esatta, sui valori distinti confrontati con insiemi casuali che hanno le stesse simmetrie.',
      coordTitle: (c) => `Coordinata ${c}`,
      naiveLabel: 'Test ingenuo: tutte le osservazioni',
      distinctLabel: 'Test esatto: valori distinti',
      status: {
        valid: 'VALIDO',
        descriptive: 'DESCRITTIVO',
        invalid: 'NON VALIDO',
        na: 'NON CALCOLABILE',
      },
      statusHelp: {
        valid: 'Le ipotesi del test sono rispettate.',
        descriptive: 'Test esatto, ma i dati sono la popolazione intera: il risultato descrive, non generalizza.',
        invalid: 'Il numero è calcolato, ma le ipotesi del test non reggono: non va usato per concludere.',
        na: 'Il test non si può calcolare.',
      },
      line: (t) =>
        t.exact
          ? `χ² = ${IT.num(t.chi2, 2)} su ${t.bins} classi${t.perValue ? ', una per valore' : ''}; p-value esatto ${IT.pval(t.pValue)}, dal confronto con ${t.sims} insiemi casuali.`
          : `χ² = ${IT.num(t.chi2, 2)} con ${count(t.df, 'grado', 'gradi')} di libertà su ${t.bins} classi${t.perValue ? ', una per valore' : ''}; minimo atteso per classe ${IT.num(t.minExpected, 2)}; p-value ${IT.pval(t.pValue)} secondo la distribuzione χ².`,
      reasons: {
        'small-sample': (t) =>
          t.computable
            ? `Con N = ${t.N} osservazioni nemmeno due classi arrivano a 5 osservazioni attese: l’approssimazione χ² non regge.`
            : `Con N = ${t.N} non c’è nulla da confrontare.`,
        duplicates: (t, u) =>
          `Le osservazioni non sono indipendenti: ogni valore compare ${u.sameMultiplicity ? `esattamente ${u.maxMult} volte` : `da ${u.minMult} a ${u.maxMult} volte`} per ragioni algebriche, quindi i conteggi sono multipli fissi e la statistica è gonfiata all’incirca di quel fattore.`,
        exhaustive: (t) =>
          t.exact
            ? 'I dati sono l’intera popolazione, non un campione. Il riferimento è la stessa costruzione fatta a caso: insiemi con lo stesso numero di valori e le stesse simmetrie, estratti senza reinserimento. Il p-value è la quota di questi insiemi con una statistica almeno altrettanto lontana dall’uniforme: esatto a meno dell’errore Monte Carlo, senza approssimazione χ² e senza ipotesi di indipendenza.'
            : 'I dati sono l’intera popolazione dei multipli, non un campione casuale: il p-value descrive quanto la popolazione si discosta dall’uniforme, non è un’inferenza su qualcosa di più grande.',
        orbits: (t) =>
          t.symmetry === 'pairs'
            ? 'Le y arrivano a coppie: il sottogruppo contiene -P con ogni P, quindi y e p - y compaiono sempre insieme. Anche gli insiemi casuali di riferimento sono fatti di coppie {y, p - y}.'
            : 'Le x arrivano a terne: per p ≡ 1 (mod 3), con (x, y) è sulla curva anche (βx, y), dove β è una radice cubica dell’unità, quindi x, βx e β²x compaiono insieme. Anche gli insiemi casuali di riferimento sono fatti di terne.',
        'low-power': (t) => `Con soli ${t.N} valori distinti il test è esatto ma non ha potenza: non riuscirebbe a rifiutare nemmeno un insieme chiaramente non uniforme.`,
        'all-values': (t, u, s) => `Compaiono tutti i ${s.p} valori di [0, p): l’insieme dei valori distinti è uniforme per costruzione e non resta nulla da verificare.`,
      },
      verdict: (t) => {
        if (t.tooRegular) return `Lettura: la statistica è più piccola di quanto darebbe quasi ogni insieme di riferimento (coda sinistra ${IT.pval(t.leftTail)}): i valori sono distribuiti fra le classi in modo più regolare del caso. Fra più test un valore così può capitare: va confrontato con le altre curve.`;
        if (t.verdict === 'reject') return `Lettura: uno scarto così grande è raro fra gli insiemi di riferimento (p-value ${IT.pval(t.pValue)}): a livello di classi i valori non sembrano uniformi.`;
        return `Lettura: uno scarto così è del tutto normale fra gli insiemi di riferimento (p-value ${IT.pval(t.pValue)}): a livello di classi i valori sembrano uniformi.`;
      },
      noVerdict: 'Lettura: nessuna conclusione, il test non è valido per i motivi sopra.',
      why: (s, coord) => {
        const u = s.uniformity[coord];
        const d = u.distinct;
        if (!d.computable) return null;
        if (d.reasons.includes('low-power')) {
          return `Il limite vero è la dimensione: ${u.observedValues} valori distinti sono troppo pochi per qualunque test di uniformità. Il risultato non dice che la funzione sia uniforme, né che non lo sia.`;
        }
        if (d.verdict === 'reject') {
          return `I valori possibili sono vincolati dalla curva (${u.attainable} su ${s.p}) e il sottogruppo ne copre una parte non distribuita in modo uniforme.`;
        }
        const share = coord === 'x' ? 'circa metà' : s.p % 3 === 2 ? 'tutti' : 'circa un terzo';
        return `Perché sembra uniforme: i valori raggiungibili, ${share} di [0, p), sono sparsi sull’intervallo come un insieme casuale con le stesse simmetrie. La struttura non sta in dove cadono ma in quali sono possibili, in quante volte compaiono (coppie e terne) e nelle simmetrie stesse: cose che un test a classi non vede, e che il test ingenuo scambia per mancanza di uniformità.`;
      },
    },
    correlation: {
      intro: 'Due livelli. Sui valori: la correlazione di Pearson (lineare) e di Spearman (sui ranghi) fra k e le coordinate del punto. Sui bit: per ogni bit di k e ogni bit di x e di y, il coefficiente φ, cioè Pearson su variabili 0/1. Se l’uscita non dipendesse da k, ogni φ avrebbe deviazione standard esattamente 1/√(N - 1): |φ| > 3/√(N - 1) è insolito, ma su molte celle qualcuna lo supera per caso.',
      colMeasure: 'Misura',
      colValue: 'Valore',
      rows: {
        pearsonKX: 'Pearson r(k, x)',
        pearsonKY: 'Pearson r(k, y)',
        spearmanKX: 'Spearman ρ(k, x)',
        spearmanKY: 'Spearman ρ(k, y)',
        mirror: 'x(kG) = x((n - k)G)',
        homomorphism: '(k1 + k2)G = k1G + k2G',
      },
      pairsValue: (m) => `${m.matches} coppie su ${m.pairs}`,
      trialsValue: (h) => `vera in ${h.holds} prove su ${h.trials}`,
      undefinedWhy: 'n/d vuol dire non definita: servono almeno 3 valori e variabili non costanti.',
      heatmapTitle: (range) => `φ fra i bit di k (righe) e i bit di x e di y (colonne): rosso positivo, blu negativo, grigio non definito. La scala va da -${IT.short(range)} a +${IT.short(range)}, circa 4/√N.`,
      kBits: 'bit di k',
      explain: (s) => {
        const c = s.correlation;
        const b = c.bits;
        const out = [];
        const symmetricK = !s.pooled || (s.orders && s.orders.length === 1);
        if (c.pearsonKX !== null && symmetricK && c.mirror.pairs > 0 && c.mirror.matches === c.mirror.pairs) {
          out.push(`r(k, x) = ${IT.num(c.pearsonKX)} e ρ(k, x) = ${IT.num(c.spearmanKX)} non indicano indipendenza: x è una funzione simmetrica di k, perché x(kG) = x((n - k)G), e la correlazione fra k e una sua funzione simmetrica rispetto a n/2 è zero per costruzione, lineare o sui ranghi. Eppure x è completamente determinata da k: correlazione nulla non vuol dire indipendenza.`);
        }
        if (!b.defined) {
          out.push('Nessuna cella della matrice è definita: con così pochi valori ogni bit è costante.');
          return out;
        }
        out.push(`Matrice bit a bit: |φ| massimo ${IT.num(b.maxAbs)}, medio ${IT.num(b.meanAbs)}, soglia 3/√(N - 1) = ${IT.num(b.threshold)}. Celle oltre la soglia: ${b.above} su ${b.defined}, contro ${IT.num(b.expectedAbove, 1)} in media sulle permutazioni del test.`);
        if (b.pValue !== null) {
          out.push(`Test globale per permutazione: la statistica N·Σφ² = ${IT.num(b.statistic, 1)} è confrontata con quella di ${b.sims} riassegnazioni casuali delle uscite ai valori di k, che rompono ogni legame fra ingresso e uscita lasciando invariate tutte le altre proprietà dei dati. P-value esatto, a meno dell’errore Monte Carlo: ${IT.pval(b.pValue)}.`);
        }
        if (s.pooled && b.maxAbs === 0) {
          out.push('Tutte le φ sono esattamente zero, per costruzione: su una curva di ordine primo, accorpando tutti i punti base, per ogni k i punti kG percorrono l’intero gruppo, quindi la distribuzione dell’uscita non dipende affatto da k. È un’indipendenza che viene dalla media su tutti i G, non dalla funzione k → kG per un G fissato.');
        } else if (s.pooled && b.pValue !== null && b.pValue < 0.05) {
          out.push('Il test rifiuta l’indipendenza, ma per un motivo che riguarda l’accorpamento e non k → kG: con sottogruppi di ordini diversi, i k grandi esistono solo nei sottogruppi grandi, che contengono punti diversi, quindi i bit alti di k dicono da quale sottogruppo viene il punto.');
        } else if (b.pValue !== null && b.pValue < 0.05) {
          out.push('Il test rifiuta l’indipendenza: su un gruppo così piccolo la struttura dei multipli si vede anche a livello di singoli bit.');
        } else if (b.pValue !== null) {
          out.push('Il test non trova legami fra singoli bit: a livello di bit k e kG sembrano indipendenti, anche se kG è una funzione deterministica e fortemente strutturata di k. È il limite di queste misure: vedono solo dipendenze lineari fra coppie di bit.');
        }
        if (s.smallSample) out.push(`Con N = ${s.N} queste stime sono molto instabili.`);
        return out;
      },
    },
    avalanche: {
      intro: 'Si inverte un bit di k e si contano i bit di x e di y che cambiano. Ogni coppia {k, k con il bit invertito} è contata una volta sola, e solo se entrambi i valori stanno fra 1 e n - 1. Per una funzione di hash ideale ogni bit d’uscita cambierebbe con probabilità 1/2; qui l’uscita è un valore in [0, p), quindi il riferimento ideale per ciascun bit è 2q(1 - q), dove q è la quota di 1 attesa per quel bit fra valori uniformi in [0, p).',
      chartTitle: 'Bit d’uscita cambiati invertendo un bit di k: quante coppie per ogni numero di bit (tratteggio: riferimento ideale)',
      heatmapTitle: () => 'Matrice di valanga: per ogni bit di k invertito (righe) e ogni bit di x e di y (colonne), quanto la frequenza di cambio si scosta da quella delle funzioni di riferimento del test esatto, in deviazioni standard. Rosso: cambia più spesso; blu: meno spesso. La scala va da -4 a +4.',
      kBits: 'bit di k invertito',
      none: 'Dentro il sottogruppo non ci sono due valori di k che differiscano di un solo bit: l’effetto valanga non è misurabile.',
      naiveLabel: 'Test ingenuo: misure indipendenti',
      exactLabel: 'Test esatto: funzioni con la stessa simmetria',
      naiveLine: (a) =>
        `Σz² = ${IT.num(a.naive.z2, 1)} su ${count(a.naive.cells, 'cella', 'celle')} contro il riferimento ideale; celle oltre 3σ: ${a.naive.above}, attese ${IT.num(a.naive.expectedAbove, 1)}; p-value ${IT.pval(a.naive.pValue)} secondo la distribuzione χ².`,
      naiveReasons: (s) => [
        `Le misure non sono indipendenti. La coppia {kG, (k + 2^i)G} e la sua speculare {(n - k - 2^i)G, (n - k)G} = {-(k + 2^i)G, -kG} hanno le stesse x, e nel ${IT.pct(s.avalanche.mirrorShareAll)} dei casi vengono contate entrambe: la stessa misura entra due volte. In più, coppie diverse condividono un punto.`,
        'Il riferimento 2q(1 - q) vale per valori uniformi in [0, p), mentre le uscite sono punti della curva: non tutti i valori sono possibili.',
        s.pooled ? 'Accorpando i punti base, le stesse coppie di punti ricompaiono per molti G diversi.' : null,
      ].filter(Boolean),
      exactLine: (a) =>
        `Σz² = ${IT.num(a.exact.statistic, 1)} su ${count(a.exact.cells, 'cella', 'celle')}, standardizzate con media e deviazione standard di ${a.exact.sims} funzioni di riferimento; celle oltre 3σ: ${a.exact.above}, in media ${IT.num(a.exact.expectedAbove, 1)} per le funzioni di riferimento; p-value esatto ${IT.pval(a.exact.pValue)}.`,
      exactReasons: (s) => [
        `Le funzioni di riferimento hanno la stessa immagine, la stessa simmetria f(n - k) = -f(k) e le stesse coppie di k di k → kG: cambia solo, a caso, quale coppia di punti opposti {P, -P} va a quale coppia {k, n - k}, e con che segno${s.pooled ? ', sottogruppo per sottogruppo' : ''}. La dipendenza fra le misure c’è anche nel riferimento, quindi non serve alcuna correzione.`,
        'I dati sono l’intera popolazione delle coppie: il p-value descrive quanto è tipica la matrice osservata fra le funzioni con la stessa struttura.',
      ],
      exactVerdict: (s) => {
        const e = s.avalanche.exact;
        return e.pValue < 0.05
          ? `Lettura: la matrice osservata è più lontana dal riferimento di quasi tutte le funzioni con la stessa struttura (p-value ${IT.pval(e.pValue)}): c’è struttura oltre la simmetria.`
          : `Lettura: la matrice è tipica di una funzione casuale con la stessa simmetria (p-value ${IT.pval(e.pValue)}): a livello di bit, k → kG si comporta come se avesse un effetto valanga.`;
      },
      explain: (s) => {
        const a = s.avalanche;
        if (!a.measurements) return [it.stats.avalanche.none];
        const out = [
          `Su ${a.measurements} coppie cambia in media il ${IT.pct(a.meanFraction)} dei ${a.outputBits} bit d’uscita, contro il ${IT.pct(a.idealMeanFraction)} del riferimento ideale; lo scarto di una cella dall’ideale è al massimo ${IT.num(a.maxDev)}, in media ${IT.num(a.meanDev)}.`,
        ];
        const naive = a.naive.pValue;
        const exact = a.exact.pValue;
        if (exact === null) return out;
        if (naive !== null && naive < 0.05 && exact >= 0.05) {
          out.push(`Il confronto fra i due test è il risultato: quello ingenuo rifiuta (p-value ${IT.pval(naive)}), quello esatto no (p-value ${IT.pval(exact)}). Lo scarto che il test ingenuo vede non è assenza di valanga, ma dipendenza fra le misure: tenendone conto, la matrice è quella di una funzione casuale con la stessa simmetria.`);
        } else if (s.pooled && exact < 0.05) {
          out.push(`Anche il test esatto rifiuta, per un motivo che riguarda l’accorpamento: per k e i fissati, al variare di G la coppia (kG, (k + 2^i)G) è (P, rP) con r = (k + 2^i)/k modulo n, e combinazioni diverse di k e i con lo stesso r danno le stesse coppie di punti in tutti i sottogruppi. Le funzioni di riferimento, rimescolate sottogruppo per sottogruppo, non hanno questa ripetizione.${s.orders && s.orders.length > 1 ? ' Con sottogruppi di ordini diversi, in più, ogni riga mescola gruppi di dimensioni diverse.' : ''}`);
        } else if (exact < 0.05) {
          out.push('Anche il test esatto rifiuta: su un gruppo così piccolo la struttura si vede anche nei bit, perché invertire il bit i di k (da 0 a 1) significa sommare sempre lo stesso punto 2^i·G.');
        }
        if (s.smallSample) out.push(`Con N = ${s.N} queste stime sono molto instabili.`);
        return out;
      },
    },
  },
  discussion: {
    definitions: [
      {
        term: 'Funzione a senso unico.',
        body: 'Una funzione f è a senso unico se si calcola in tempo polinomiale e, per ogni avversario probabilistico polinomiale A, la probabilità che A, dato f(x) per un x casuale, trovi una qualunque preimmagine è trascurabile nel parametro di sicurezza. Nessuna funzione è dimostrata tale: l’esistenza di funzioni a senso unico implicherebbe P ≠ NP. La moltiplicazione scalare k → kG su un gruppo di ordine primo n è un candidato, e la sua sicurezza è un’ipotesi: la difficoltà dell’ECDLP.',
      },
      {
        term: 'Quanto è difficile l’ECDLP.',
        body: 'Gli attacchi generici, baby-step giant-step e rho di Pollard, richiedono circa √n operazioni di gruppo, e nel modello del gruppo generico ne servono almeno Ω(√n) (Shoup, 1997). Per secp256k1 n ≈ 2^256, quindi circa 2^128 operazioni: è il suo livello di sicurezza di 128 bit. Poi ci sono gli attacchi che sfruttano la struttura: Pohlig-Hellman riduce il problema al più grande fattore primo di n; MOV e Frey-Rück lo trasferiscono a un logaritmo discreto nel gruppo moltiplicativo di un’estensione F_(p^m), facile quando il grado di immersione m è piccolo, come sulle curve supersingolari (m ≤ 2 per p > 3); Smart, Satoh-Araki e Semaev lo risolvono in tempo polinomiale sulle curve anomale, quelle con #E = p.',
      },
      {
        term: 'Funzione di hash crittografica.',
        body: 'H: {0,1}* → {0,1}^ℓ comprime ingressi di qualunque lunghezza in un’uscita di lunghezza fissa, con resistenza alla preimmagine, alla seconda preimmagine e alle collisioni (Rogaway e Shrimpton, 2004). In pratica le si chiede anche di comportarsi come un oracolo casuale (Bellare e Rogaway, 1993), un’idealizzazione che nessuna funzione concreta realizza davvero (Canetti, Goldreich e Halevi, 1998). L’effetto valanga (Feistel, 1973) e lo Strict Avalanche Criterion (Webster e Tavares, 1985) sono criteri di progetto necessari a quel comportamento, non definizioni di sicurezza.',
      },
      {
        term: 'Test statistici e sicurezza.',
        body: 'Un test statistico è un distinguitore: superarlo significa solo che quel distinguitore fallisce. Per la pseudocasualità, cioè l’indistinguibilità da valori uniformi per ogni distinguitore efficiente, superare i test è necessario ma mai sufficiente. Per una funzione a senso unico non è né necessario né sufficiente: se g è a senso unico, f(x1, x2) = (g(x1), x2) lo è ancora, pur ricopiando metà dell’ingresso nell’uscita, e f(x) = g(x) ‖ 0 lo è con un bit d’uscita sempre nullo; viceversa una permutazione pubblica, come AES con una chiave nota, supera ogni batteria di test e si inverte in un istante.',
      },
    ],
    propertiesIntro: (T, E) =>
      `Le sei proprietà elencate nella consegna, una per riga: che ruolo hanno per una funzione a senso unico, che ruolo hanno per una funzione di hash, e cosa mostrano i dati di questa pagina. La colonna Osservato usa la curva della consegna con tutti i punti base (N = ${T.N}) e la curva scelta in 3.2 (p = ${E.p}, ${E.pooled ? 'tutti i punti base' : `G = ${fmtPoint(E.G)}`}, N = ${E.N}).`,
    colProperty: 'Proprietà',
    colOwf: 'Funzione a senso unico',
    colHash: 'Funzione di hash',
    colObserved: 'Osservato',
    rows: [
      {
        key: 'distribution',
        name: 'Distribuzione di x e y',
        owf: 'Non richiesta: la definizione chiede solo che invertire sia difficile, e l’uscita può avere qualunque distribuzione, anche concentrata su metà dei valori.',
        hash: 'Richiesta: un’uscita distinguibile dall’uniforme rompe il comportamento da oracolo casuale e riduce l’entropia degli identificativi.',
      },
      {
        key: 'frequency',
        name: 'Frequenza dei singoli valori',
        owf: 'Conta in un caso: un valore molto frequente si inverte scegliendo una qualunque delle sue preimmagini. k → kG è iniettiva su [1, n - 1], quindi ogni punto ha una sola preimmagine.',
        hash: 'Conta la resistenza alle collisioni: nessuna coppia di ingressi con la stessa uscita dev’essere trovabile.',
      },
      {
        key: 'bits',
        name: 'Distribuzione dei bit',
        owf: 'Irrilevante: g(x) ‖ 0 è a senso unico con un bit sempre nullo.',
        hash: 'Ogni bit d’uscita deve valere 1 con probabilità 1/2: un bit sbilanciato è già un distinguitore.',
      },
      {
        key: 'uniformity',
        name: 'Uniformità apparente',
        owf: 'Né necessaria né sufficiente.',
        hash: 'Necessaria, non sufficiente: è la versione a grana grossa dell’indistinguibilità da un oracolo casuale.',
      },
      {
        key: 'correlation',
        name: 'Correlazioni fra ingresso e uscita',
        owf: 'Conta solo una relazione che aiuti a invertire. Qui la struttura c’è (omomorfismo, simmetria), ma per quanto noto vale al più un fattore costante sugli attacchi generici.',
        hash: 'Nessuna correlazione e nessuna relazione algebrica fra uscite di ingressi collegati.',
      },
      {
        key: 'avalanche',
        name: 'Effetto valanga',
        owf: 'Non richiesto: in (g(x1), x2) invertire un bit di x2 cambia un solo bit d’uscita.',
        hash: 'Richiesto come criterio di progetto: ogni bit d’uscita deve cambiare con probabilità 1/2 invertendo un qualunque bit d’ingresso.',
      },
    ],
    observed: {
      distribution: (T, E) =>
        `${T.uniformity.x.observedValues} x distinte su ${T.p} sulla curva della consegna, ${E.uniformity.x.observedValues} su ${E.p} con p = ${E.p}: solo i valori con x³ + ${E.b} quadrato modulo p, circa la metà.`,
      frequency: (T, E) =>
        `Le x collidono a coppie (${E.correlation.mirror.matches} coppie su ${E.correlation.mirror.pairs} con p = ${E.p}), le y ${E.p % 3 === 1 ? 'a terne' : 'mai'}. Il punto intero non si ripete mai per k in [1, n - 1].`,
      bits: (T, E) =>
        `Con p = ${E.p}, ${bitsBeyond(E)} bit su ${2 * E.bitLength} oltre |z| = 3 rispetto a insiemi casuali con le stesse simmetrie; i bit bassi di y sono fissati dalla simmetria y ↔ p - y.`,
      uniformity: (T, E) => {
        const d = E.uniformity.x.distinct;
        const dy = E.uniformity.y.distinct;
        if (!d.computable) return IT.na;
        return `Test esatto sui valori distinti con p = ${E.p}: p-value ${IT.pval(d.pValue)} per x e ${IT.pval(dy.pValue)} per y, rispetto a insiemi casuali con le stesse simmetrie; il test ingenuo, che ignora i valori ripetuti, è non valido. Sulla curva della consegna i valori sono troppo pochi perché un test abbia potenza.`;
      },
      correlation: (T, E) =>
        `r(k, x) = ${IT.num(E.correlation.pearsonKX)} per simmetria; φ bit a bit con p = ${E.p}: ${count(E.correlation.bits.above, 'cella', 'celle')} oltre 3/√(N - 1) su ${E.correlation.bits.defined} (in media ${IT.num(E.correlation.bits.expectedAbove, 1)} per caso), test per permutazione p-value ${IT.pval(E.correlation.bits.pValue)}. Omomorfismo vero in ${E.homomorphism.holds} prove su ${E.homomorphism.trials}.`,
      avalanche: (T, E) => {
        const a = E.avalanche;
        return `Con p = ${E.p} cambia in media il ${IT.pct(a.meanFraction)} dei bit (ideale ${IT.pct(a.idealMeanFraction)}); matrice di valanga: test esatto p-value ${IT.pval(a.exact.pValue)}, contro ${IT.pval(a.naive.pValue)} del test ingenuo, che ignora la dipendenza fra le misure.`;
      },
    },
    propertiesAfter: [
      'Le proprietà che rendono k → kG utile come funzione a senso unico non compaiono nella tabella: il calcolo diretto efficiente (sezione 1.4), la difficoltà dell’inversione (sezione 4.3) e la struttura di gruppo su cui si reggono firme e scambio di chiavi. Nessuna delle sei statistiche le misura.',
      'La struttura osservata non è innocua per principio, ma per quanto noto lo è in pratica. La simmetria P → -P, che produce le x a coppie, e l’automorfismo (x, y) → (βx, y), che produce le y a terne quando p ≡ 1 (mod 3) come su secp256k1, permettono al metodo rho di Pollard di lavorare su classi di 6 punti invece che su singoli punti, con un guadagno di √6 (Duursma, Gaudry e Morain, 1999): su secp256k1 da circa 2^128 a circa 2^127 operazioni. Un guadagno costante, non asintotico: la struttura che le statistiche vedono vale meno di 1,3 bit di sicurezza.',
    ],
    inversion: (ctx) => {
      const out = [
        `Conoscendo solo G e Q, provare G, 2G, 3G, ... trova Q dopo ${ctx.tries} tentativi: k ≡ ${ctx.kmod} (mod ${ctx.n}). È la ricerca esaustiva, che nel caso peggiore costa n tentativi; i metodi generici migliori, baby-step giant-step e rho di Pollard, ne richiedono circa √n, qui ${Math.ceil(Math.sqrt(ctx.n))}.`,
      ];
      const notes = [];
      if (!ctx.nPrime) notes.push(`l’ordine di G, n = ${ctx.nFactors}, non è primo, e Pohlig-Hellman riduce il problema a logaritmi in sottogruppi di ordine primo, il più grande dei quali ha ${ctx.nLargest} elementi`);
      if (ctx.facts.supersingular) notes.push(`la curva è supersingolare (#E = p + 1 = ${ctx.facts.order}), e l’attacco MOV porta il problema nel gruppo moltiplicativo di F_(p²), dove esistono algoritmi subesponenziali`);
      if (ctx.facts.anomalous) notes.push('la curva è anomala (#E = p), e l’attacco di Smart la risolve in tempo polinomiale');
      if (notes.length) out.push(`Sulla curva scelta ci sono anche scorciatoie strutturali: ${notes.join('; ')}. Su una curva giocattolo non servono, ma sono esattamente le ragioni per cui le curve reali hanno ordine primo e grado di immersione grande.`);
      out.push('Su secp256k1 il sottogruppo ha circa 1,16 × 10^77 punti. Anche il metodo rho di Pollard, che richiede circa √n passi invece di n, ne richiederebbe circa 3,4 × 10^38: a 10^12 passi al secondo sono circa 10^19 anni. A rendere la funzione a senso unico sono la dimensione del gruppo e l’assenza di strutture sfruttabili, non la formula, che è la stessa della curva giocattolo.');
      return out;
    },
    inversionInfinity: 'Q = O: non c’è nulla da invertire, k è un multiplo dell’ordine di G.',
    conclusion: [
      'La moltiplicazione scalare su curva ellittica è una funzione a senso unico candidata, non una funzione di hash. Condivide con le funzioni di hash il determinismo, la facilità del calcolo diretto e la difficoltà dell’inversione, ed è questo che la consegna intende con "shares some properties". Ma è una biiezione strutturata: un omomorfismo di gruppi, i cui punti sono circa p fra le p² coppie (x, y) possibili, le cui x coprono circa metà di [0, p) e collidono a coppie. Proprio quella struttura la rende utile: le firme ECDSA e lo scambio di chiavi Diffie-Hellman si reggono sull’omomorfismo. Una funzione di hash con la stessa proprietà sarebbe rotta, perché da H(a) e H(b) si calcolerebbe H(a + b).',
      'Le statistiche lo confermano senza poterlo dimostrare. Con i test esatti, i valori distinti di x e di y sono indistinguibili da insiemi casuali con le stesse simmetrie, i bit sono quelli attesi, la correlazione bit a bit è compatibile con zero e la matrice di valanga è tipica di una funzione casuale con la stessa simmetria. La struttura sta altrove: quali valori sono possibili, quante volte compaiono (coppie e terne), le simmetrie y ↔ p - y e x → βx e l’omomorfismo, vero in ogni prova; e i test ingenui, che ignorano queste dipendenze, la scambiano per mancanza di casualità. Nessuna di queste misure dice quanto sia difficile invertire la funzione: è una proprietà computazionale, non statistica, e sulle curve giocattolo è falsa.',
      'Per questo Ethereum compone le due cose. La chiave pubblica Q = kG viene dalla funzione a senso unico; l’indirizzo sono gli ultimi 20 byte di Keccak-256(x ‖ y), cioè un hash applicato al punto strutturato per ottenere un identificativo corto e uniforme. E la collisione delle x si ritrova nelle firme: ECDSA usa solo r = x(R) mod n, e R e -R hanno la stessa x, quindi (r, s) e (r, n - s) sono entrambe valide. Ethereum blocca questa malleabilità con EIP-2, che accetta solo s ≤ n/2, e aggiunge alla firma il recovery id v, il bit che dice quale dei due punti con quella x usare per ricostruire la chiave pubblica. Allo stesso modo il segreto di uno scambio Diffie-Hellman su curva ellittica passa da una funzione di derivazione di chiave prima di diventare una chiave.',
    ],
  },
  download: {
    title: 'Scarica il codice',
    text: 'Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese: dopo aver estratto l’archivio si apre con un doppio clic su index.html, anche offline. Con node homework1.js [k] [p] stampa da terminale la sequenza, la chiave pubblica e le statistiche.',
    contents: 'Contenuto: index.html, style.css, homework1.js (calcoli e statistiche), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework1.1',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'Dalla chiave privata alla chiave pubblica: moltiplicazione scalare su curva ellittica, come in Ethereum.',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
    noscript: 'Questo programma ha bisogno di JavaScript.',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', 'n/a');

const en = {
  fmt: EN,
  ui: {
    index: 'Contents',
    indexTitle: 'Homework contents',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Computing...',
    language: 'Language',
    error: (m) => `Error: ${m}`,
  },
  sections: {
    assignment: '0. The assignment',
    task: '1. TASK: from a private key to a public key',
    setup: '1.1 Toy curve, base point and private key',
    addition: '1.2 Point addition',
    multiples: '1.3 G, 2G, 3G, ..., kG',
    fast: '1.4 A faster method for a larger k: double-and-add',
    publicKey: '1.5 The TOY PUBLIC KEY',
    guru: '2. OPTIONAL - GURU LEVEL: the algorithm in slow motion',
    stats: '3. STATISTICAL EXPLORATION',
    statsTask: '3.1 On the assignment’s curve',
    distribution: 'a. Distribution of the x and y coordinates',
    frequency: 'b. Frequency of individual values',
    bits: 'c. Distribution of bits',
    uniformity: 'd. Apparent uniformity',
    correlation: 'e. Correlations between input and output',
    avalanche: 'f. Avalanche effect',
    statsExt: '3.2 Extension: larger toy curves',
    discussion: '4. Discussion: one-way function or hash function?',
    definitions: '4.1 Definitions',
    properties: '4.2 The six properties, one by one',
    inversion: '4.3 Inverting Q: why the toy key is not one-way',
    conclusion: '4.4 Conclusions',
  },
  assignment: {
    intro: (task) => [
      'In Ethereum the private key is an integer k chosen at random between 1 and n - 1, where n ≈ 2^256 is the order of the base point, and the public key is the point Q = kG on the elliptic curve secp256k1, y² = x³ + 7 over a 256-bit prime field. Computing Q from k is fast; recovering k from Q is the Elliptic Curve Discrete Logarithm Problem (ECDLP), for which no efficient algorithm is known.',
      `The assignment asks to show this on a toy curve with the same equation, y² = x³ + ${task.b} (mod ${task.p}), with base point G = ${fmtPoint(task.G)} and private key k = ${task.k}. The page follows it point by point: the TASK (section 1), the optional guru level (section 2), the statistical exploration (section 3) and the final discussion (section 4). The values can be changed; when they are no longer the assignment’s the page says so, and a button restores them. The charts move: they zoom and pan (ctrl + wheel, or a rectangle dragged; double click for the whole chart again), the bars by whole groups and the heatmaps by rows and columns.`,
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As it was assigned.',
  },
  setup: {
    fieldLabel: 'Field F_p',
    baseLabel: 'Base point G',
    keyLabel: 'Private key k',
    orderWord: 'order',
    taskTag: 'from the assignment',
    taskBadge: (task) => `The assignment’s values: y² = x³ + ${task.b} (mod ${task.p}), G = ${fmtPoint(task.G)}, k = ${task.k}.`,
    customBadge: (task) => `Values differ from the assignment, which uses y² = x³ + ${task.b} (mod ${task.p}), G = ${fmtPoint(task.G)} and k = ${task.k}.`,
    restore: 'Restore the assignment’s values',
    kHint: (max) => `An integer from 1 to ${max}.`,
    kError: {
      empty: 'Enter the private key k.',
      notInteger: (t) => `"${t}" is not a positive integer: only the digits 0 to 9 are accepted.`,
      range: (max) => `k must be an integer from 1 to ${max}.`,
      fallback: (k) => `Until the value is valid, the last correct one stays in use, k = ${k}.`,
    },
    curveSummary: (p, b, count, n) =>
      `The curve y² = x³ + ${b} over F_${p} has ${count - 1} affine points plus the point at infinity O, ${count} points in total. G generates a subgroup of ${n} points: kG depends only on k modulo ${n}.`,
    pointsTitle: 'The points of the curve',
    pointsLegend: 'Blue: the multiples of G, that is the subgroup it generates; outlined: G (orange) and the public key Q (red).',
  },
  addition: {
    intro:
      'The group of points is built with the chord-and-tangent rule. To add P = (x1, y1) and Q = (x2, y2), draw the line through them (the tangent when P = Q): it meets the curve at a third point, -R, and the sum is its mirror image across the x axis, R = P + Q. In formulas, modulo p:',
    formulas: (task) => [
      'P ≠ Q:   λ = (y2 - y1) / (x2 - x1)',
      `P = Q:   λ = (3·x1² + a) / (2·y1)        (here a = ${task.a})`,
      'x3 = λ² - x1 - x2        y3 = λ·(x1 - x3) - y1',
      'P + (-P) = O,   P + O = P        (O: point at infinity, the identity)',
    ],
    note: 'Dividing modulo p means multiplying by the modular inverse, computed with the extended Euclidean algorithm. The functions of the program refuse any input that is not a point of the curve, instead of silently returning a wrong result.',
  },
  multiples: {
    intro: 'As the assignment asks, each row adds G to the previous one: k - 1 point additions. Below the table, the same computation as the program prints it, also from a terminal with node homework1.js.',
    colMultiple: 'Multiple',
    colPoint: 'Point',
    colOperation: 'Operation',
    colLambda: 'λ',
    kinds: {
      start: 'starting point',
      add: 'addition (chord)',
      double: 'doubling (tangent)',
      inverse: 'P + (-P) = O (vertical line)',
      identity: 'O + G = G',
    },
    tooMany: (k, limit) => `With k = ${k} it would take ${k - 1} additions: beyond ${limit} the table does not list them, and the computation moves to double-and-add (1.4).`,
    printedTitle: 'Program output',
  },
  fast: {
    intro: (k, bits, steps) =>
      `Write k = ${k} in binary, ${bits}, and read the bits from the left. The first bit, always 1, loads R = G; for every following bit, double R and, if the bit is 1, add G. ${steps - 1} group operations are enough instead of the ${k - 1} of repeated addition: the cost grows with the number of bits of k, not with k. For a 256-bit Ethereum key that is about 383 operations (255 doublings and about 128 additions on average), instead of about 2^256.`,
    colBit: 'Bit of k',
    colOperation: 'Operation',
    colR: 'R',
    colPoint: 'Point',
    ops: { load: 'R = G', double: 'R = 2R', add: 'R = R + G' },
  },
  publicKey: {
    intro: 'The final point, printed as the assignment asks:',
    label: 'TOY PUBLIC KEY',
    infinity: 'Q = O, the point at infinity: k is a multiple of the order of G. O is not a valid public key, which is why in Ethereum the private key is chosen between 1 and n - 1.',
    ethereum: 'In Ethereum the public key is the pair (x, y) of Q, 64 bytes, and the address is the last 20 bytes of its Keccak-256 hash: section 4.4 comes back to it.',
  },
  guru: {
    intro:
      'Each operation is drawn in five phases on the p × p grid: the two operands; the line through them (the tangent when doubling), which wraps around the square because everything is modulo p; the third point where the line meets the curve, -R; its mirror image R, which is the sum. Grey: the points of the curve; blue: the multiples of G computed so far. Step moves one phase at a time.',
    vizNote: (primes) => `The animation uses the curve and the key chosen in 1.1 (p = ${primes.join(' or ')}): larger grids would be unreadable.`,
    methodLabel: 'Algorithm',
    methodRepeated: 'Repeated addition: G, 2G, ..., kG',
    methodDouble: 'Double-and-add',
    speedLabel: 'Speed',
    play: 'Play',
    pause: 'Pause',
    step: 'Step',
    reset: 'Restart',
    bitsLabel: 'Bits of k',
    phases: {
      operands: 'the operands',
      line: 'the line through them',
      third: 'the third intersection',
      reflect: 'the mirror image',
      result: 'the result',
    },
    progress: (i, n, phase) => `Operation ${i} of ${n}, ${phase}`,
    caption: (op, phase) => {
      if (!op) return '';
      const m = `${op.multiple}G`;
      if (op.op === 'load') return `${m} = G: start from G = ${fmtPoint(op.result)}.`;
      if (op.kind === 'identity' && op.op === 'double') {
        return `R is the point at infinity, and 2·O = O: ${m} = O as well, because ${op.multiple} is a multiple of the order of G.`;
      }
      if (op.kind === 'identity') {
        return `R is the point at infinity, the identity: O + G = G, so ${m} = G = ${fmtPoint(op.result)} and the multiples start over.`;
      }
      let head;
      if (op.vertical) {
        head = op.kind === 'double'
          ? `Doubling ${fmtPoint(op.P)}: with y = 0 the tangent is vertical`
          : `${fmtPoint(op.P)} + ${fmtPoint(op.Q)}: the two points are opposite and the line is vertical`;
      } else {
        head = op.kind === 'double'
          ? `Doubling ${fmtPoint(op.P)}: tangent with λ = ${op.lambda}`
          : `${fmtPoint(op.P)} + ${fmtPoint(op.Q)}: chord with λ = ${op.lambda}`;
      }
      let tail = '';
      if (op.vertical && phase === 'result') tail = `, there is no third affine point and ${m} = O`;
      else if (phase === 'third' && op.third) tail = `, which meets the curve again at -R = ${fmtPoint(op.third)}`;
      else if ((phase === 'reflect' || phase === 'result') && op.result) tail = `; the mirror image of -R is R = ${m} = ${fmtPoint(op.result)}`;
      return `${head}${tail}.`;
    },
    done: (k, Q) => `Done: Q = ${k}G = ${fmtPoint(Q)}.`,
    // the label over a point of the curve under the pointer: the multiple of G it is, once the animation has been there
    pointTip: (P, multiple) => (multiple ? `${fmtPoint(P)} = ${multiple}` : `${fmtPoint(P)}, a point of the curve`),
  },
  stats: {
    intro: (task, facts) => [
      'The assignment asks to repeat the experiment with different values of k and, if useful, different valid base points, and to explore the statistical properties of the resulting points. For a base point G every k from 1 to n - 1 is used, n being the order of G: beyond n the points repeat, because kG depends only on k modulo n.',
      `Two caveats hold for the whole section. First, the data are not a random sample but the whole population of multiples: the tests are descriptive, and a p-value measures how far the population is from a model, it is not an inference about something larger. Second, the assignment’s curve has ${facts.order} points in total, and even with all base points together there are ${facts.pooledN} observations. This is why section 3.2 repeats the same analyses on curves with the same equation but larger.`,
      'Each analysis has two tests: the one you would run instinctively, which assumes independent observations and is not valid here, and an exact one, which compares the data with random sets or functions that respect the same symmetries (simulations and permutations). The random choices come from a generator with a fixed seed: the page, the downloadable program and the terminal give the same numbers.',
    ],
    taskIntro: (task, n) =>
      `The default base point here is all valid points together: with the assignment’s G = ${fmtPoint(task.G)} alone, of order ${n}, there would be ${n - 1} values of k, too few for any statistic. The selector lets you choose G or any other point of the curve.`,
    extIntro: (exts) => {
      const list = exts.map((e) => `p = ${e.p} (${e.order} points)`).join(', ');
      const parts = [`The same analyses on larger curves y² = x³ + 7: ${list}.`];
      if (exts.every((e) => e.prime)) {
        parts.push('In all of them the number of points is prime: every point other than O generates the whole group, as on secp256k1, and there are no subgroups of different orders to pool.');
      }
      if (exts.every((e) => !e.supersingular && !e.anomalous)) {
        parts.push('None is supersingular (#E ≠ p + 1) or anomalous (#E ≠ p), the two weak cases of section 4.1.');
      }
      return parts.join(' ');
    },
    fieldLabel: 'Field F_p',
    baseLabel: 'Base point',
    pooled: 'all valid base points, together',
    defaultTag: 'default',
    taskTag: 'from the assignment',
    orderWord: 'order',
    pointsShown: (shown, total) => `${shown} points out of ${total} in the selector: on a curve of prime order each one generates the whole group.`,
    summary: (s) =>
      s.pooled
        ? `${s.baseCount} base points, each with every k from 1 to its order minus one: N = ${s.N} observations.`
        : `G = ${fmtPoint(s.G)}, of order n = ${s.n}: N = ${s.N} observations, one for each k from 1 to ${s.n - 1}.`,
    ordersLine: (orders) => `Orders of the base points: ${orders.map(([o, c]) => `${c} of order ${o}`).join(', ')}.`,
    smallSample: (N) => `With N = ${N} the analyses below have very little statistical power: the numbers are reported for completeness, each with its caveat.`,
    // the legends of the bar charts: the bars and the dashed expectation, each a button that hides its part
    legends: {
      hist: ['observations per class', 'expected if uniform'],
      freq: ['times per value', 'expected if uniform, N/p'],
      bits: ['share of ones per position', 'expected'],
      distances: ['pairs per number of changed bits', 'ideal reference'],
    },
    // the label over a chart, for the bar or the cell under the pointer
    tips: {
      // an expectation hidden from the legend (null) is left out of the label
      hist: (coord, from, to, count, expected) =>
        `${from === to ? `${coord} = ${from}` : `${coord} from ${from} to ${to}`}: ${count} ${count === 1 ? 'observation' : 'observations'}${expected === null ? '' : ` (expected ${EN.approx(expected)})`}`,
      freq: (coord, from, to, min, max, expected) => {
        const times = (n) => (n === 0 ? 'never' : n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
        const what = from === to ? `${coord} = ${from}: ${times(max)}` : `${coord} from ${from} to ${to}: ${min === max ? times(max) : `from ${min} to ${max} times`} each`;
        return expected === null ? what : `${what} (expected ${EN.approx(expected)})`;
      },
      bit: (coord, b, withExpected = true) =>
        b.fraction === null
          ? `bit ${b.bit} of ${coord}: no value observed`
          : `bit ${b.bit} of ${coord}: share of ones = ${EN.num(b.fraction, 3)} over ${b.distinct} distinct values${withExpected ? ` (expected ${EN.num(b.expected, 3)})` : ''}${b.z === null ? '' : `, z = ${EN.num(b.z, 2)}`}`,
      distance: (d, count, expected) => `${d} ${d === 1 ? 'bit changed' : 'bits changed'}: ${count} ${count === 1 ? 'pair' : 'pairs'}${expected === null ? '' : ` (expected ${EN.approx(expected)})`}`,
      correlation: (kBit, coord, bit, phi) => `bit ${kBit} of k, bit ${bit} of ${coord}: ${phi === null ? 'φ not defined (constant bit)' : `φ = ${EN.num(phi, 3)}`}`,
      sac: (kBit, coord, bit, z) => `bit ${kBit} of k flipped, bit ${bit} of ${coord}: ${z === null ? 'not defined' : `z = ${EN.num(z, 2)}`}`,
    },
    distribution: {
      intro: 'How often each value of x and of y occurs. On small curves one bar per value, on large ones one bar per class of consecutive values; the dashed line is what uniform values in [0, p) would give.',
      chartX: 'Distribution of x',
      chartY: 'Distribution of y',
      explain: (s) => {
        const ux = s.uniformity.x;
        const uy = s.uniformity.y;
        const yRule = s.p % 3 === 2
          ? 'for p ≡ 2 (mod 3) every y is possible, because x → x³ is a bijection'
          : `for p ≡ 1 (mod 3) y is possible only if y² - ${s.b} is a cube modulo p, about one value in three`;
        return [
          `The observed x are ${ux.observedValues} distinct values out of ${s.p}, the y ${uy.observedValues}. Not every value can occur: x is the abscissa of a point only if x³ + ${s.b} is a square modulo p, which on the whole curve holds for ${ux.attainable} values out of ${s.p}, about half; the possible y are ${uy.attainable}, because ${yRule}. The empty bars are not statistical bad luck: they are values the function cannot produce.`,
        ];
      },
    },
    frequency: {
      intro: 'The frequency of each individual value of x and of y: in the chart for every curve, and in a table for the small ones.',
      chartX: 'Frequency per value of x (dashed: N/p)',
      chartY: 'Frequency per value of y (dashed: N/p)',
      tableTitle: 'Frequencies per value',
      colValue: 'Value',
      colX: 'times as x',
      colY: 'times as y',
      tableNote: (p) => `All ${p} values of [0, p).`,
      bigNote: (p) => `With p = ${p} a table of ${p} rows would be unreadable: the chart shows every value, and where a pixel column gathers several values it shows their maximum.`,
      explain: (s) => {
        const ux = s.uniformity.x;
        const uy = s.uniformity.y;
        const m = s.correlation.mirror;
        if (s.pooled) {
          return [
            `Pooling base points of different orders, values occur a variable number of times (x from ${ux.minMult} to ${ux.maxMult}, y from ${uy.minMult} to ${uy.maxMult}): the points of large subgroups are counted more often. Within each subgroup the rules of a single base point hold: x in pairs, y single or in triples.`,
          ];
        }
        const out = [];
        out.push(ux.sameMultiplicity && ux.maxMult === 2
          ? `Every observed x occurs exactly twice: kG and (n - k)G = -kG are opposite points, (x, y) and (x, -y), with the same x. It happens in ${m.matches} pairs out of ${m.pairs}.`
          : `The x occur from ${ux.minMult} to ${ux.maxMult} times: the pairs kG and (n - k)G = -kG always share their x (${m.matches} pairs out of ${m.pairs}), and a point with y = 0, if there is one, is its own opposite and occurs once.`);
        out.push(s.p % 3 === 2
          ? `With p ≡ 2 (mod 3), like p = ${s.p}, the map x → x³ is a bijection: for each y there is exactly one x with x³ = y² - ${s.b}, so each y occurs at most once (here from ${uy.minMult} to ${uy.maxMult}).`
          : `With p ≡ 1 (mod 3), like p = ${s.p}, the equation x³ = y² - ${s.b} has zero, one or three solutions, and the three are x, βx and β²x, β being a cube root of unity modulo p. This is why the y occur once or three times (here from ${uy.minMult} to ${uy.maxMult}): another structure a random function would not have. On secp256k1, where p ≡ 1 (mod 3) too, the map (x, y) → (βx, y) is the endomorphism used to speed up computations, and it comes back in section 4.2.`);
        return out;
      },
    },
    bits: {
      intro: 'For each bit position, the share of ones among the distinct values of x and of y. The dashed line is the share expected for a random set of the same size and with the same symmetries as the observed values: for the top bits it is below 1/2 because p is not a power of 2.',
      chartX: 'Bits of x: share of ones per position',
      chartY: 'Bits of y: share of ones per position',
      explain: (s) => {
        const Dx = s.bits.x[0].distinct;
        const Dy = s.bits.y[0].distinct;
        const out = [
          `The shares are computed on the distinct values (${Dx} for x, ${Dy} for y): repeated values carry no new information, they repeat for algebraic reasons. The reference is the same as for the exact uniformity test (section d): sets chosen at random among those with the same symmetries, for which the mean and variance of every share are computed exactly. The z-score therefore assumes no independent observations.`,
        ];
        const describe = (b, c) => (b ? `bit ${b.bit} of ${c} (z = ${EN.num(b.z, 2)})` : `no bit of ${c}`);
        out.push(`The largest deviations from the expectation are ${describe(worstBit(s.bits.x), 'x')} and ${describe(worstBit(s.bits.y), 'y')}; ${count(bitsBeyond(s), 'bit', 'bits')} out of ${2 * s.bitLength} ${bitsBeyond(s) === 1 ? 'is' : 'are'} beyond |z| = 3.`);
        const fixedY = s.bits.y.filter((b) => b.fixed).map((b) => b.bit);
        if (Dy === s.p) {
          out.push('For y all p values occur: the shares are necessarily those of the whole [0, p), and there is nothing to measure.');
        } else if (fixedY.length && s.uniformity.y.symmetry === 'pairs') {
          const t = trailingOnes(s.p);
          const which = fixedY.length === 1 ? `Bit ${fixedY[0]} of y is fixed` : `Bits ${fixedY[0]} to ${fixedY[fixedY.length - 1]} of y are fixed`;
          out.push(`${which} by the symmetry: y and p - y always occur together, and p = ${s.p} is ${s.p.toString(2)} in binary, which ends with ${t === 1 ? 'a 1' : `${t} ones`}, so ${t === 1 ? 'the last digit' : `the last ${t} digits`} of p - y are the complement of those of y. Any set with this symmetry has exactly half ones there: for those bits there is no z-score.`);
        }
        return out;
      },
    },
    uniformity: {
      intro: 'The χ² test compares the counts with those of uniform values in [0, p), over classes of consecutive values: as many as possible (one per value on small curves, at most 32 on large ones) provided each expects at least 5 observations. Two versions, side by side: the one you would run instinctively, on every observation with the χ² distribution as reference, and the exact one, on the distinct values compared with random sets that have the same symmetries.',
      coordTitle: (c) => `Coordinate ${c}`,
      naiveLabel: 'Naive test: every observation',
      distinctLabel: 'Exact test: distinct values',
      status: {
        valid: 'VALID',
        descriptive: 'DESCRIPTIVE',
        invalid: 'NOT VALID',
        na: 'NOT COMPUTABLE',
      },
      statusHelp: {
        valid: 'The assumptions of the test hold.',
        descriptive: 'Exact test, but the data are the whole population: the result describes, it does not generalise.',
        invalid: 'The number is computed, but the assumptions of the test fail: it must not be used to conclude anything.',
        na: 'The test cannot be computed.',
      },
      line: (t) =>
        t.exact
          ? `χ² = ${EN.num(t.chi2, 2)} over ${t.bins} classes${t.perValue ? ', one per value' : ''}; exact p-value ${EN.pval(t.pValue)}, from the comparison with ${t.sims} random sets.`
          : `χ² = ${EN.num(t.chi2, 2)} with ${count(t.df, 'degree', 'degrees')} of freedom over ${t.bins} classes${t.perValue ? ', one per value' : ''}; smallest expected count per class ${EN.num(t.minExpected, 2)}; p-value ${EN.pval(t.pValue)} from the χ² distribution.`,
      reasons: {
        'small-sample': (t) =>
          t.computable
            ? `With N = ${t.N} observations not even two classes reach 5 expected observations: the χ² approximation does not hold.`
            : `With N = ${t.N} there is nothing to compare.`,
        duplicates: (t, u) =>
          `The observations are not independent: each value occurs ${u.sameMultiplicity ? `exactly ${u.maxMult} times` : `${u.minMult} to ${u.maxMult} times`} for algebraic reasons, so the counts are fixed multiples and the statistic is inflated roughly by that factor.`,
        exhaustive: (t) =>
          t.exact
            ? 'The data are the whole population, not a sample. The reference is the same construction done at random: sets with the same number of values and the same symmetries, drawn without replacement. The p-value is the share of these sets whose statistic is at least as far from uniform: exact up to the Monte Carlo error, with no χ² approximation and no assumption of independence.'
            : 'The data are the whole population of multiples, not a random sample: the p-value describes how far the population is from uniform, it is not an inference about something larger.',
        orbits: (t) =>
          t.symmetry === 'pairs'
            ? 'The y come in pairs: the subgroup contains -P with every P, so y and p - y always occur together. The random reference sets are made of pairs {y, p - y} too.'
            : 'The x come in triples: for p ≡ 1 (mod 3), with (x, y) the point (βx, y) is on the curve too, β being a cube root of unity, so x, βx and β²x occur together. The random reference sets are made of triples too.',
        'low-power': (t) => `With only ${t.N} distinct values the test is exact but has no power: it could not reject even a clearly non-uniform set.`,
        'all-values': (t, u, s) => `All ${s.p} values of [0, p) occur: the set of distinct values is uniform by construction and there is nothing left to test.`,
      },
      verdict: (t) => {
        if (t.tooRegular) return `Reading: the statistic is smaller than almost every reference set would give (left tail ${EN.pval(t.leftTail)}): the values are spread over the classes more regularly than chance. Among several tests such a value can happen: compare it with the other curves.`;
        if (t.verdict === 'reject') return `Reading: such a large deviation is rare among the reference sets (p-value ${EN.pval(t.pValue)}): at class level the values do not look uniform.`;
        return `Reading: such a deviation is entirely normal among the reference sets (p-value ${EN.pval(t.pValue)}): at class level the values look uniform.`;
      },
      noVerdict: 'Reading: no conclusion, the test is not valid for the reasons above.',
      why: (s, coord) => {
        const u = s.uniformity[coord];
        const d = u.distinct;
        if (!d.computable) return null;
        if (d.reasons.includes('low-power')) {
          return `The real limit is size: ${u.observedValues} distinct values are too few for any uniformity test. The result says neither that the function is uniform nor that it is not.`;
        }
        if (d.verdict === 'reject') {
          return `The possible values are constrained by the curve (${u.attainable} out of ${s.p}) and the subgroup covers a part of them that is not evenly spread.`;
        }
        const share = coord === 'x' ? 'about half' : s.p % 3 === 2 ? 'all' : 'about a third';
        return `Why it looks uniform: the reachable values, ${share} of [0, p), are spread over the interval like a random set with the same symmetries. The structure is not in where they fall but in which ones are possible, in how many times they occur (pairs and triples) and in the symmetries themselves: things a class-based test does not see, and that the naive test mistakes for a lack of uniformity.`;
      },
    },
    correlation: {
      intro: 'Two levels. On values: the Pearson (linear) and Spearman (rank) correlation between k and the coordinates of the point. On bits: for each bit of k and each bit of x and of y, the φ coefficient, that is Pearson on 0/1 variables. If the output did not depend on k, every φ would have standard deviation exactly 1/√(N - 1): |φ| > 3/√(N - 1) is unusual, but over many cells a few cross it by chance.',
      colMeasure: 'Measure',
      colValue: 'Value',
      rows: {
        pearsonKX: 'Pearson r(k, x)',
        pearsonKY: 'Pearson r(k, y)',
        spearmanKX: 'Spearman ρ(k, x)',
        spearmanKY: 'Spearman ρ(k, y)',
        mirror: 'x(kG) = x((n - k)G)',
        homomorphism: '(k1 + k2)G = k1G + k2G',
      },
      pairsValue: (m) => `${m.matches} pairs out of ${m.pairs}`,
      trialsValue: (h) => `true in ${h.holds} trials out of ${h.trials}`,
      undefinedWhy: 'n/a means not defined: at least 3 values and non-constant variables are needed.',
      heatmapTitle: (range) => `φ between the bits of k (rows) and the bits of x and of y (columns): red positive, blue negative, grey not defined. The scale goes from -${EN.short(range)} to +${EN.short(range)}, about 4/√N.`,
      kBits: 'bits of k',
      explain: (s) => {
        const c = s.correlation;
        const b = c.bits;
        const out = [];
        const symmetricK = !s.pooled || (s.orders && s.orders.length === 1);
        if (c.pearsonKX !== null && symmetricK && c.mirror.pairs > 0 && c.mirror.matches === c.mirror.pairs) {
          out.push(`r(k, x) = ${EN.num(c.pearsonKX)} and ρ(k, x) = ${EN.num(c.spearmanKX)} do not mean independence: x is a symmetric function of k, because x(kG) = x((n - k)G), and the correlation between k and a function of it symmetric about n/2 is zero by construction, linear or on ranks. Yet x is completely determined by k: zero correlation does not mean independence.`);
        }
        if (!b.defined) {
          out.push('No cell of the matrix is defined: with so few values every bit is constant.');
          return out;
        }
        out.push(`Bit matrix: largest |φ| ${EN.num(b.maxAbs)}, mean ${EN.num(b.meanAbs)}, threshold 3/√(N - 1) = ${EN.num(b.threshold)}. Cells beyond the threshold: ${b.above} out of ${b.defined}, against ${EN.num(b.expectedAbove, 1)} on average over the permutations of the test.`);
        if (b.pValue !== null) {
          out.push(`Global permutation test: the statistic N·Σφ² = ${EN.num(b.statistic, 1)} is compared with that of ${b.sims} random reassignments of the outputs to the values of k, which break any link between input and output and leave every other property of the data unchanged. Exact p-value, up to the Monte Carlo error: ${EN.pval(b.pValue)}.`);
        }
        if (s.pooled && b.maxAbs === 0) {
          out.push('Every φ is exactly zero, by construction: on a curve of prime order, pooling all base points, for each k the points kG run over the whole group, so the distribution of the output does not depend on k at all. This independence comes from averaging over every G, not from the map k → kG for a fixed G.');
        } else if (s.pooled && b.pValue !== null && b.pValue < 0.05) {
          out.push('The test rejects independence, but for a reason that concerns the pooling and not k → kG: with subgroups of different orders, large values of k exist only in the large subgroups, which contain different points, so the high bits of k tell which subgroup the point comes from.');
        } else if (b.pValue !== null && b.pValue < 0.05) {
          out.push('The test rejects independence: on such a small group the structure of the multiples shows even at the level of single bits.');
        } else if (b.pValue !== null) {
          out.push('The test finds no link between single bits: at bit level k and kG look independent, even though kG is a deterministic and strongly structured function of k. This is the limit of such measures: they only see linear dependences between pairs of bits.');
        }
        if (s.smallSample) out.push(`With N = ${s.N} these estimates are very unstable.`);
        return out;
      },
    },
    avalanche: {
      intro: 'Flip one bit of k and count how many bits of x and y change. Every pair {k, k with the bit flipped} is counted once, and only if both values lie between 1 and n - 1. For an ideal hash function each output bit would change with probability 1/2; here the output is a value in [0, p), so the ideal reference for each bit is 2q(1 - q), q being the share of ones expected for that bit among uniform values in [0, p).',
      chartTitle: 'Output bits changed by flipping one bit of k: how many pairs for each number of bits (dashed: ideal reference)',
      heatmapTitle: () => 'Avalanche matrix: for each flipped bit of k (rows) and each bit of x and of y (columns), how far the rate of change is from that of the reference functions of the exact test, in standard deviations. Red: changes more often; blue: less often. The scale goes from -4 to +4.',
      kBits: 'flipped bit of k',
      none: 'Inside the subgroup no two values of k differ by a single bit: the avalanche effect cannot be measured.',
      naiveLabel: 'Naive test: independent measurements',
      exactLabel: 'Exact test: functions with the same symmetry',
      naiveLine: (a) =>
        `Σz² = ${EN.num(a.naive.z2, 1)} over ${count(a.naive.cells, 'cell', 'cells')} against the ideal reference; cells beyond 3σ: ${a.naive.above}, expected ${EN.num(a.naive.expectedAbove, 1)}; p-value ${EN.pval(a.naive.pValue)} from the χ² distribution.`,
      naiveReasons: (s) => [
        `The measurements are not independent. The pair {kG, (k + 2^i)G} and its mirror {(n - k - 2^i)G, (n - k)G} = {-(k + 2^i)G, -kG} have the same x, and in ${EN.pct(s.avalanche.mirrorShareAll)} of the cases both are counted: the same measurement enters twice. Moreover, different pairs share a point.`,
        'The reference 2q(1 - q) holds for uniform values in [0, p), while the outputs are points of the curve: not every value is possible.',
        s.pooled ? 'Pooling the base points, the same pairs of points come back for many different G.' : null,
      ].filter(Boolean),
      exactLine: (a) =>
        `Σz² = ${EN.num(a.exact.statistic, 1)} over ${count(a.exact.cells, 'cell', 'cells')}, standardised with the mean and standard deviation of ${a.exact.sims} reference functions; cells beyond 3σ: ${a.exact.above}, ${EN.num(a.exact.expectedAbove, 1)} on average for the reference functions; exact p-value ${EN.pval(a.exact.pValue)}.`,
      exactReasons: (s) => [
        `The reference functions have the same image, the same symmetry f(n - k) = -f(k) and the same pairs of k as k → kG: only which pair of opposite points {P, -P} goes to which pair {k, n - k}, and with which sign, changes at random${s.pooled ? ', subgroup by subgroup' : ''}. The dependence between the measurements is in the reference too, so no correction is needed.`,
        'The data are the whole population of pairs: the p-value describes how typical the observed matrix is among the functions with the same structure.',
      ],
      exactVerdict: (s) => {
        const e = s.avalanche.exact;
        return e.pValue < 0.05
          ? `Reading: the observed matrix is farther from the reference than almost every function with the same structure (p-value ${EN.pval(e.pValue)}): there is structure beyond the symmetry.`
          : `Reading: the matrix is typical of a random function with the same symmetry (p-value ${EN.pval(e.pValue)}): at bit level, k → kG behaves as if it had an avalanche effect.`;
      },
      explain: (s) => {
        const a = s.avalanche;
        if (!a.measurements) return [en.stats.avalanche.none];
        const out = [
          `Over ${a.measurements} pairs, on average ${EN.pct(a.meanFraction)} of the ${a.outputBits} output bits change, against ${EN.pct(a.idealMeanFraction)} for the ideal reference; the deviation of a cell from the ideal is at most ${EN.num(a.maxDev)}, ${EN.num(a.meanDev)} on average.`,
        ];
        const naive = a.naive.pValue;
        const exact = a.exact.pValue;
        if (exact === null) return out;
        if (naive !== null && naive < 0.05 && exact >= 0.05) {
          out.push(`The comparison between the two tests is the result: the naive one rejects (p-value ${EN.pval(naive)}), the exact one does not (p-value ${EN.pval(exact)}). What the naive test sees is not a lack of avalanche but dependence between the measurements: taking it into account, the matrix is that of a random function with the same symmetry.`);
        } else if (s.pooled && exact < 0.05) {
          out.push(`The exact test rejects too, for a reason that concerns the pooling: for fixed k and i, as G varies the pair (kG, (k + 2^i)G) is (P, rP) with r = (k + 2^i)/k modulo n, and different combinations of k and i with the same r give the same pairs of points in every subgroup. The reference functions, shuffled subgroup by subgroup, do not have this repetition.${s.orders && s.orders.length > 1 ? ' With subgroups of different orders, moreover, each row mixes groups of different sizes.' : ''}`);
        } else if (exact < 0.05) {
          out.push('The exact test rejects too: on such a small group the structure shows in the bits as well, because flipping bit i of k (from 0 to 1) always means adding the same point 2^i·G.');
        }
        if (s.smallSample) out.push(`With N = ${s.N} these estimates are very unstable.`);
        return out;
      },
    },
  },
  discussion: {
    definitions: [
      {
        term: 'One-way function.',
        body: 'A function f is one-way if it is computable in polynomial time and, for every probabilistic polynomial-time adversary A, the probability that A, given f(x) for a random x, finds any preimage is negligible in the security parameter. No function is proven to be one: the existence of one-way functions would imply P ≠ NP. Scalar multiplication k → kG on a group of prime order n is a candidate, and its security is an assumption: the hardness of the ECDLP.',
      },
      {
        term: 'How hard the ECDLP is.',
        body: 'Generic attacks, baby-step giant-step and Pollard’s rho, take about √n group operations, and in the generic group model at least Ω(√n) are needed (Shoup, 1997). For secp256k1 n ≈ 2^256, hence about 2^128 operations: its 128-bit security level. Then there are attacks that exploit structure: Pohlig-Hellman reduces the problem to the largest prime factor of n; MOV and Frey-Rück transfer it to a discrete logarithm in the multiplicative group of an extension F_(p^m), easy when the embedding degree m is small, as on supersingular curves (m ≤ 2 for p > 3); Smart, Satoh-Araki and Semaev solve it in polynomial time on anomalous curves, those with #E = p.',
      },
      {
        term: 'Cryptographic hash function.',
        body: 'H: {0,1}* → {0,1}^ℓ compresses inputs of any length into a fixed-length output, with preimage, second-preimage and collision resistance (Rogaway and Shrimpton, 2004). In practice it is also expected to behave like a random oracle (Bellare and Rogaway, 1993), an idealisation no concrete function truly achieves (Canetti, Goldreich and Halevi, 1998). The avalanche effect (Feistel, 1973) and the Strict Avalanche Criterion (Webster and Tavares, 1985) are design criteria needed for that behaviour, not definitions of security.',
      },
      {
        term: 'Statistical tests and security.',
        body: 'A statistical test is a distinguisher: passing it only means that this distinguisher fails. For pseudorandomness, that is indistinguishability from uniform values for every efficient distinguisher, passing the tests is necessary but never sufficient. For a one-way function it is neither necessary nor sufficient: if g is one-way, f(x1, x2) = (g(x1), x2) still is, although it copies half of its input into the output, and so is f(x) = g(x) ‖ 0, with an output bit always zero; conversely a public permutation, such as AES with a known key, passes every test battery and is inverted in an instant.',
      },
    ],
    propertiesIntro: (T, E) =>
      `The six properties listed in the assignment, one per row: their role for a one-way function, their role for a hash function, and what the data on this page show. The Observed column uses the assignment’s curve with all base points (N = ${T.N}) and the curve chosen in 3.2 (p = ${E.p}, ${E.pooled ? 'all base points' : `G = ${fmtPoint(E.G)}`}, N = ${E.N}).`,
    colProperty: 'Property',
    colOwf: 'One-way function',
    colHash: 'Hash function',
    colObserved: 'Observed',
    rows: [
      {
        key: 'distribution',
        name: 'Distribution of x and y',
        owf: 'Not required: the definition only asks that inversion be hard, and the output may have any distribution, even one concentrated on half of the values.',
        hash: 'Required: an output distinguishable from uniform breaks the random-oracle behaviour and lowers the entropy of identifiers.',
      },
      {
        key: 'frequency',
        name: 'Frequency of individual values',
        owf: 'It matters in one case: a very frequent value is inverted by picking any of its preimages. k → kG is injective on [1, n - 1], so each point has exactly one preimage.',
        hash: 'Collision resistance matters: no pair of inputs with the same output may be findable.',
      },
      {
        key: 'bits',
        name: 'Distribution of bits',
        owf: 'Irrelevant: g(x) ‖ 0 is one-way with a bit always zero.',
        hash: 'Each output bit must be 1 with probability 1/2: an unbalanced bit is already a distinguisher.',
      },
      {
        key: 'uniformity',
        name: 'Apparent uniformity',
        owf: 'Neither necessary nor sufficient.',
        hash: 'Necessary, not sufficient: it is the coarse-grained version of indistinguishability from a random oracle.',
      },
      {
        key: 'correlation',
        name: 'Correlations between input and output',
        owf: 'Only a relation that helps inversion matters. Here the structure is there (homomorphism, symmetry), but as far as we know it is worth at most a constant factor on generic attacks.',
        hash: 'No correlation and no algebraic relation between the outputs of related inputs.',
      },
      {
        key: 'avalanche',
        name: 'Avalanche effect',
        owf: 'Not required: in (g(x1), x2) flipping a bit of x2 changes a single output bit.',
        hash: 'Required as a design criterion: each output bit must change with probability 1/2 when any input bit is flipped.',
      },
    ],
    observed: {
      distribution: (T, E) =>
        `${T.uniformity.x.observedValues} distinct x out of ${T.p} on the assignment’s curve, ${E.uniformity.x.observedValues} out of ${E.p} with p = ${E.p}: only the values with x³ + ${E.b} a square modulo p, about half.`,
      frequency: (T, E) =>
        `The x collide in pairs (${E.correlation.mirror.matches} pairs out of ${E.correlation.mirror.pairs} with p = ${E.p}), the y ${E.p % 3 === 1 ? 'in triples' : 'never'}. The whole point never repeats for k in [1, n - 1].`,
      bits: (T, E) =>
        `With p = ${E.p}, ${count(bitsBeyond(E), 'bit', 'bits')} out of ${2 * E.bitLength} beyond |z| = 3 against random sets with the same symmetries; the low bits of y are fixed by the symmetry y ↔ p - y.`,
      uniformity: (T, E) => {
        const d = E.uniformity.x.distinct;
        const dy = E.uniformity.y.distinct;
        if (!d.computable) return EN.na;
        return `Exact test on the distinct values with p = ${E.p}: p-value ${EN.pval(d.pValue)} for x and ${EN.pval(dy.pValue)} for y, against random sets with the same symmetries; the naive test, which ignores the repeated values, is not valid. On the assignment’s curve the values are too few for a test to have power.`;
      },
      correlation: (T, E) =>
        `r(k, x) = ${EN.num(E.correlation.pearsonKX)} by symmetry; bitwise φ with p = ${E.p}: ${count(E.correlation.bits.above, 'cell', 'cells')} beyond 3/√(N - 1) out of ${E.correlation.bits.defined} (${EN.num(E.correlation.bits.expectedAbove, 1)} on average by chance), permutation test p-value ${EN.pval(E.correlation.bits.pValue)}. Homomorphism true in ${E.homomorphism.holds} trials out of ${E.homomorphism.trials}.`,
      avalanche: (T, E) => {
        const a = E.avalanche;
        return `With p = ${E.p} on average ${EN.pct(a.meanFraction)} of the bits change (ideal ${EN.pct(a.idealMeanFraction)}); avalanche matrix: exact test p-value ${EN.pval(a.exact.pValue)}, against ${EN.pval(a.naive.pValue)} for the naive test, which ignores the dependence between the measurements.`;
      },
    },
    propertiesAfter: [
      'The properties that make k → kG useful as a one-way function are not in the table: efficient forward computation (section 1.4), hard inversion (section 4.3) and the group structure that signatures and key exchange rest on. None of the six statistics measures them.',
      'The observed structure is not harmless in principle, but as far as we know it is in practice. The symmetry P → -P, which produces the x in pairs, and the automorphism (x, y) → (βx, y), which produces the y in triples when p ≡ 1 (mod 3) as on secp256k1, let Pollard’s rho work on classes of 6 points instead of single points, a gain of √6 (Duursma, Gaudry and Morain, 1999): on secp256k1 from about 2^128 to about 2^127 operations. A constant gain, not an asymptotic one: the structure the statistics see is worth less than 1.3 bits of security.',
    ],
    inversion: (ctx) => {
      const out = [
        `Knowing only G and Q, trying G, 2G, 3G, ... finds Q after ${ctx.tries} attempts: k ≡ ${ctx.kmod} (mod ${ctx.n}). This is exhaustive search, which costs n attempts in the worst case; the best generic methods, baby-step giant-step and Pollard’s rho, need about √n, here ${Math.ceil(Math.sqrt(ctx.n))}.`,
      ];
      const notes = [];
      if (!ctx.nPrime) notes.push(`the order of G, n = ${ctx.nFactors}, is not prime, and Pohlig-Hellman reduces the problem to logarithms in subgroups of prime order, the largest of which has ${ctx.nLargest} elements`);
      if (ctx.facts.supersingular) notes.push(`the curve is supersingular (#E = p + 1 = ${ctx.facts.order}), and the MOV attack moves the problem to the multiplicative group of F_(p²), where subexponential algorithms exist`);
      if (ctx.facts.anomalous) notes.push('the curve is anomalous (#E = p), and Smart’s attack solves it in polynomial time');
      if (notes.length) out.push(`The chosen curve also has structural shortcuts: ${notes.join('; ')}. A toy curve does not need them, but they are exactly why real curves have prime order and a large embedding degree.`);
      out.push('On secp256k1 the subgroup has about 1.16 × 10^77 points. Even Pollard’s rho, which needs about √n steps instead of n, would need about 3.4 × 10^38: at 10^12 steps per second that is about 10^19 years. What makes the function one-way is the size of the group and the absence of exploitable structure, not the formula, which is the same as on the toy curve.');
      return out;
    },
    inversionInfinity: 'Q = O: there is nothing to invert, k is a multiple of the order of G.',
    conclusion: [
      'Elliptic-curve scalar multiplication is a candidate one-way function, not a hash function. It shares with hash functions determinism, easy forward computation and hard inversion, which is what the assignment means by "shares some properties". But it is a structured bijection: a group homomorphism, whose points are about p of the p² possible pairs (x, y), whose x cover about half of [0, p) and collide in pairs. That very structure is what makes it useful: ECDSA signatures and Diffie-Hellman key exchange rest on the homomorphism. A hash function with the same property would be broken, since from H(a) and H(b) one could compute H(a + b).',
      'The statistics confirm this without being able to prove it. With the exact tests, the distinct values of x and y are indistinguishable from random sets with the same symmetries, the bits are as expected, the bitwise correlation is compatible with zero and the avalanche matrix is typical of a random function with the same symmetry. The structure lies elsewhere: which values are possible, how many times they occur (pairs and triples), the symmetries y ↔ p - y and x → βx and the homomorphism, true in every trial; and the naive tests, which ignore these dependences, mistake it for a lack of randomness. None of these measures says how hard the function is to invert: that is a computational property, not a statistical one, and on toy curves it is false.',
      'This is why Ethereum combines the two. The public key Q = kG comes from the one-way function; the address is the last 20 bytes of Keccak-256(x ‖ y), a hash applied to the structured point to get a short, uniform identifier. And the collision of the x shows up in signatures: ECDSA only uses r = x(R) mod n, and R and -R share their x, so (r, s) and (r, n - s) are both valid. Ethereum blocks this malleability with EIP-2, which only accepts s ≤ n/2, and adds to the signature the recovery id v, the bit that says which of the two points with that x to use to rebuild the public key. In the same way the secret of an elliptic-curve Diffie-Hellman exchange goes through a key-derivation function before it becomes a key.',
    ],
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English: once the archive is extracted, it opens with a double click on index.html, even offline. With node homework1.js [k] [p] it prints the sequence, the public key and the statistics in a terminal.',
    contents: 'Contents: index.html, style.css, homework1.js (computations and statistics), app.js (interface and texts), README.txt.',
    zip: 'Download homework1.1',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'From a private key to a public key: elliptic-curve scalar multiplication, as in Ethereum.',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
    noscript: 'This program needs JavaScript.',
  },
};

const HW1_TEXTS = { it, en };

return { originalAssignment, HW1_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw1/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework1.js). La build (build/homework-standalone.js) lo
// unisce a view.js e texts.js in un unico app.js, uno script classico che si
// apre anche da file:// con un doppio clic su index.html.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nel campo k puo' diventare markup. I grafici, la loro
// guida e il contenuto delle regioni sono quelli del kit (chartkit/kitPage.js).
const hw = Homework1;
const view = view$;
const { GUIDES } = guides$;
const { HW1_TEXTS, originalAssignment } = texts$;
const { el: h } = kitEl$;
const { chartMaker, fill } = kitPage$;

const TASK = hw.TASK;
const TASK_CURVE = hw.explorationCurve(TASK.p);
const EXT_LAST = hw.EXTENSION_PRIMES[hw.EXTENSION_PRIMES.length - 1];
const SPEEDS = [0.25, 0.5, 1, 2, 4];
const HEADINGS = ['h2', 'h3', 'h4'];
const LANGUAGES = ['it', 'en'];
const fmt = hw.formatPoint;
const pointKey = (P) => `${P.x},${P.y}`;

const PALETTES = {
  light: hw.DEFAULT_PALETTE,
  dark: {
    background: '#161616',
    text: '#d6d6d6',
    muted: '#4a4a4a',
    grid: '#262626',
    subgroup: '#7986cb',
    operandP: '#ff6b81',
    operandQ: '#f0a500',
    line: '#4fd1b5',
    third: '#9ccc65',
    result: '#ff6b81',
    heatNegative: '#5b8def',
    heatZero: '#1e1e1e',
    heatPositive: '#ff6b81',
    heatNull: '#3a3a3a',
    highlight: '#ff6b81',
  },
};
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const palette = () => (darkQuery.matches ? PALETTES.dark : PALETTES.light);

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
  p: TASK.p,
  gKey: pointKey(TASK.G),
  kText: String(TASK.k),
  k: TASK.k,
  method: 'double-and-add',
  speed: 1,
  taskBase: 'pooled',
  extP: EXT_LAST,
  extBase: pointKey(hw.defaultBasePoint(hw.explorationCurve(EXT_LAST))),
};
let text = HW1_TEXTS[state.lang];
let animation = null;
// the chart of the kit that hosts the canvas of the animation (zoom and panning)
let animationChart = null;
const regions = {};
const controls = {};
const results = new Map();
const tokens = { task: 0, ext: 0 };

const taskFacts = { ...view.curveFacts(TASK_CURVE), pooledN: view.pooledSize(TASK_CURVE) };
const taskOrder = hw.pointOrder(TASK.G, TASK_CURVE);
const taskOptions = view.basePointOptions(TASK_CURVE, { pooled: true });
const extFacts = hw.EXTENSION_PRIMES.map((q) => view.curveFacts(hw.explorationCurve(q)));

// ---------------------------------------------------------------------------
// DOM: i grafici e il loro ridisegno
// ---------------------------------------------------------------------------

const paras = (list) => list.filter(Boolean).map((t) => h('p', { text: t }));
const title = (id, level, label) => h(HEADINGS[level], { id, tabindex: -1, class: 'anchor', text: label });
const label = (caption, field) => h('label', null, h('span', { text: caption }), field);
const pending = () => h('p', { class: 'note pending', role: 'status', text: text.ui.computing });

// The charts (bars, heatmaps, the animation) by the name of their guide: what the legends hide is
// remembered by that name when the analyses are built again
const charts = chartMaker({ lib: hw, schedule: view.scheduleFrameJob, guides: GUIDES, lang: () => state.lang, palette });

function redrawAll() {
  // the charts take the colours of the theme, and the animation too, where it is
  for (const fig of document.querySelectorAll('#app figure')) if (fig.kit) fig.kit.chart.setPalette(palette());
  if (animation) animation.setPalette(palette());
  if (animationChart) animationChart.setPalette(palette());
}

function select(options, value, onChange) {
  const el = h('select', { onchange: (e) => onChange(e.target.value) }, options.map((o) => h('option', { value: o.value, text: o.label })));
  el.value = value;
  return el;
}

function setOptions(el, options, value) {
  el.replaceChildren(...options.map((o) => h('option', { value: o.value, text: o.label })));
  el.value = value;
}

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  const blocks = originalAssignment(TASK).map((block) => {
    if (block.type === 'title' || block.type === 'heading') return h('p', null, h('strong', { text: block.text }));
    if (block.type === 'list') return h('ul', null, block.items.map((item) => h('li', { text: item })));
    if (block.type === 'lines') return h('p', null, block.lines.map((line, j) => (j ? [h('br'), line] : line)));
    return h('p', { text: block.text });
  });
  return h(
    'section',
    { class: 'section' },
    title('hw1-assignment', 0, text.sections.assignment),
    paras(text.assignment.intro(TASK)),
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
// 1. TASK
// ---------------------------------------------------------------------------

function pointOptions(curve) {
  return view.basePointOptions(curve).map((o) => ({
    value: o.value,
    label: `${fmt(o.point)}, ${text.setup.orderWord} ${o.order}${curve.p === TASK.p && hw.samePoint(o.point, TASK.G) ? ` (${text.setup.taskTag})` : ''}`,
  }));
}

function syncTaskControls() {
  const curve = hw.explorationCurve(state.p);
  controls.p.value = String(state.p);
  setOptions(controls.g, pointOptions(curve), state.gKey);
  controls.k.value = state.kText;
}

function restore() {
  state.p = TASK.p;
  state.gKey = pointKey(TASK.G);
  state.kText = String(TASK.k);
  state.k = TASK.k;
  syncTaskControls();
  updateTask();
}

function taskSection() {
  const t = text;
  controls.p = select(view.VIZ_PRIMES.map((q) => ({ value: String(q), label: `p = ${q}` })), String(state.p), (value) => {
    const next = Number(value);
    state.p = view.VIZ_PRIMES.includes(next) ? next : TASK.p;
    state.gKey = pointKey(hw.defaultBasePoint(hw.explorationCurve(state.p)));
    syncTaskControls();
    updateTask();
  });
  controls.g = select([], state.gKey, (value) => {
    if (view.basePointOptions(hw.explorationCurve(state.p)).some((o) => o.value === value)) state.gKey = value;
    updateTask();
  });
  controls.p.dataset.control = 'field';
  controls.g.dataset.control = 'base';
  controls.k = h('input', {
    type: 'text',
    'data-control': 'key',
    'data-min': 1,
    'data-max': view.K_MAX,
    inputmode: 'numeric',
    autocomplete: 'off',
    spellcheck: 'false',
    maxlength: view.K_INPUT_MAX_LENGTH,
    'aria-describedby': 'k-help',
    oninput: (e) => {
      state.kText = e.target.value.slice(0, view.K_INPUT_MAX_LENGTH);
      const parsed = view.parseK(state.kText);
      if (parsed.ok) state.k = parsed.value;
      updateTask();
    },
  });
  regions.taskState = h('div');
  regions.multiples = h('div');
  regions.fast = h('div');
  regions.key = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw1-task', 0, t.sections.task),
    title('hw1-setup', 1, t.sections.setup),
    h('div', { class: 'controls' }, label(t.setup.fieldLabel, controls.p), label(t.setup.baseLabel, controls.g), label(t.setup.keyLabel, controls.k)),
    regions.taskState,
    title('hw1-addition', 1, t.sections.addition),
    h('p', { text: t.addition.intro }),
    h('pre', { class: 'formulas', text: t.addition.formulas(TASK).join('\n') }),
    h('p', { text: t.addition.note }),
    title('hw1-multiples', 1, t.sections.multiples),
    h('p', { text: t.multiples.intro }),
    regions.multiples,
    title('hw1-fast', 1, t.sections.fast),
    regions.fast,
    title('hw1-public-key', 1, t.sections.publicKey),
    h('p', { text: t.publicKey.intro }),
    regions.key,
    h('p', { text: t.publicKey.ethereum }),
  );
}

function table(headers, rows, className = 'table') {
  return h(
    'table',
    { class: className },
    h('thead', null, h('tr', null, headers.map((x) => h('th', { text: x })))),
    h('tbody', null, rows.map((cells) => h('tr', null, cells.map((x) => h('td', { text: x }))))),
  );
}

function updateTask() {
  const t = text;
  const curve = hw.explorationCurve(state.p);
  const points = hw.curvePoints(curve);
  const G = view.parseBase(state.gKey);
  const n = hw.pointOrder(G, curve);
  const { k } = state;
  const subgroup = new Set(hw.multiples(n - 1, G, curve).map((s) => pointKey(s.point)));
  const daa = hw.doubleAndAdd(k, G, curve);
  const Q = daa.result;
  const parsed = view.parseK(state.kText);
  const isTask = state.p === TASK.p && hw.samePoint(G, TASK.G) && k === TASK.k;

  let kError = null;
  if (!parsed.ok) {
    if (parsed.error === 'notInteger') kError = t.setup.kError.notInteger(state.kText.trim());
    else if (parsed.error === 'range') kError = t.setup.kError.range(view.K_MAX);
    else kError = t.setup.kError.empty;
  }
  controls.k.setAttribute('aria-invalid', String(Boolean(kError)));

  fill(
    regions.taskState,
    h('p', { id: 'k-help', class: kError ? 'field-error' : 'note', role: kError ? 'alert' : null, text: kError ? `${kError} ${t.setup.kError.fallback(k)}` : t.setup.kHint(view.K_MAX) }),
    h(
      'p',
      { class: isTask ? 'badge-line is-task' : 'badge-line is-custom' },
      h('span', { text: isTask ? t.setup.taskBadge(TASK) : t.setup.customBadge(TASK) }),
      isTask ? null : h('button', { type: 'button', class: 'btn alt', onclick: restore, text: t.setup.restore }),
    ),
    h('p', { text: t.setup.curveSummary(state.p, curve.b, points.length + 1, n) }),
    h('p', { class: 'table-title' }, h('strong', { text: t.setup.pointsTitle })),
    h(
      'p',
      { class: 'chips' },
      points.map((P) => {
        const classes = ['chip'];
        if (subgroup.has(pointKey(P))) classes.push('in-subgroup');
        if (hw.samePoint(P, G)) classes.push('is-g');
        if (Q && hw.samePoint(P, Q)) classes.push('is-q');
        return h('span', { class: classes.join(' '), text: fmt(P) });
      }),
    ),
    h('p', { class: 'note', text: t.setup.pointsLegend }),
  );

  const m = t.multiples;
  fill(
    regions.multiples,
    k <= view.LIST_LIMIT
      ? table(
        [m.colMultiple, m.colPoint, m.colOperation, m.colLambda],
        hw.multiples(k, G, curve).map((s) => [`${s.i}G`, fmt(s.point), m.kinds[s.vertical ? 'inverse' : s.kind], s.lambda === null ? '' : String(s.lambda)]),
      )
      : h('p', { class: 'note', text: m.tooMany(k, view.LIST_LIMIT) }),
    h('p', { class: 'table-title' }, h('strong', { text: m.printedTitle })),
    h('pre', { class: 'output', text: hw.reportLines(k, G, curve).join('\n') }),
  );

  const f = t.fast;
  fill(
    regions.fast,
    h('p', { text: f.intro(k, daa.bits, daa.steps.length) }),
    table(
      [f.colBit, f.colOperation, f.colR, f.colPoint],
      daa.steps.map((s) => [`${s.bitIndex} (${s.bit})`, f.ops[s.op], `${s.multiple}G`, fmt(s.result)]),
    ),
  );

  fill(
    regions.key,
    h(
      'div',
      { class: 'key' },
      h('span', { text: t.publicKey.label }),
      h('strong', { text: `Q = ${k}G = ${fmt(Q)}` }),
      Q === null ? h('small', { text: t.publicKey.infinity }) : null,
    ),
  );

  rebuildAnimation(curve, G, k, Q);
  updateInversion(curve, G, k, n, Q);
}

// ---------------------------------------------------------------------------
// 2. OPTIONAL - GURU LEVEL
// ---------------------------------------------------------------------------

function guruSection() {
  regions.guru = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw1-guru', 0, text.sections.guru),
    h('p', { text: text.guru.intro }),
    h('p', { class: 'note', text: text.guru.vizNote(view.VIZ_PRIMES) }),
    regions.guru,
  );
}

// the animation is a canvas of the kit that draws itself (chartMaker.source): the region that holds it,
// when filled again, releases it; the mouse moves nothing of its own, so dragging pans or draws a box
function rebuildAnimation(curve, G, k, Q) {
  const g = text.guru;
  const bits = k.toString(2);
  const caption = h('p', { class: 'caption', 'aria-live': 'polite' });
  const bitsLine = h('p', { class: 'bits', 'aria-label': `${g.bitsLabel}: ${bits}` }, bits.split('').map((b) => h('span', { class: 'bit', text: b })));
  const play = h('button', {
    type: 'button',
    'data-control': 'animPlay',
    class: 'btn',
    text: g.play,
    onclick: () => (animation.playing ? animation.pause() : animation.play()),
  });
  const method = select(
    [
      { value: 'double-and-add', label: g.methodDouble },
      { value: 'repeated', label: g.methodRepeated },
    ],
    state.method,
    (value) => {
      state.method = value === 'repeated' ? 'repeated' : 'double-and-add';
      rebuildAnimation(curve, G, k, Q);
    },
  );
  method.dataset.control = 'method';
  const speed = select(SPEEDS.map((s) => ({ value: String(s), label: `${s}×` })), String(state.speed), (value) => {
    state.speed = SPEEDS.includes(Number(value)) ? Number(value) : 1;
    animation.setSpeed(state.speed);
  });
  speed.dataset.control = 'speed';
  const onUpdate = (status) => {
    play.textContent = status.playing ? g.pause : g.play;
    if (status.done) caption.textContent = g.done(k, Q);
    else if (status.op) caption.textContent = `${g.progress(status.opIndex + 1, status.opCount, g.phases[status.phase])}. ${g.caption(status.op, status.phase)}`;
    else caption.textContent = '';
    const current = state.method === 'double-and-add' && status.op ? status.op.bitIndex : null;
    bitsLine.querySelectorAll('.bit').forEach((el, i) => el.classList.toggle('is-current', i === current));
  };
  const made = charts.source('guru/animation', {
    make: (canvas, { palette: colours, requestDraw }) => hw.createAnimation(canvas, { curve, G, k, method: state.method, speed: state.speed, palette: colours, onUpdate, requestDraw, describe: g.pointTip }),
    label: text.sections.guru,
    kind: 'anim',
    attrs: { role: 'img' },
    zoom: {},
  });
  const { stage } = made;
  stage.classList.add('anim-stage');
  animation = made.source;
  animationChart = made.chart;
  fill(
    regions.guru,
    h(
      'div',
      { class: 'controls' },
      label(g.methodLabel, method),
      label(g.speedLabel, speed),
      h(
        'span',
        { class: 'buttons' },
        play,
        h('button', { type: 'button', 'data-control': 'animStep', class: 'btn alt', text: g.step, onclick: () => animation.step() }),
        h('button', { type: 'button', 'data-control': 'animReset', class: 'btn alt', text: g.reset, onclick: () => animation.reset() }),
      ),
    ),
    state.method === 'double-and-add' ? bitsLine : null,
    stage,
    caption,
  );
}

// ---------------------------------------------------------------------------
// 3. STATISTICAL EXPLORATION
// ---------------------------------------------------------------------------

function baseOptions(options, taskPoint) {
  const T = text.stats;
  return options.map((o) => {
    if (o.value === 'pooled') return { value: o.value, label: T.pooled };
    let tag = '';
    if (taskPoint && hw.samePoint(o.point, taskPoint)) tag = ` (${T.taskTag})`;
    else if (!taskPoint && o.isDefault) tag = ` (${T.defaultTag})`;
    return { value: o.value, label: `${fmt(o.point)}, ${T.orderWord} ${o.order}${tag}` };
  });
}

function extOptions() {
  const curve = hw.explorationCurve(state.extP);
  return view.basePointOptions(curve, { pooled: state.extP <= hw.POOLED_MAX_P });
}

function statsSection() {
  const t = text;
  controls.taskBase = select(baseOptions(taskOptions, TASK.G), state.taskBase, (value) => {
    if (taskOptions.some((o) => o.value === value)) state.taskBase = value;
    updateStats('task');
  });
  controls.taskBase.dataset.control = 'taskBase';
  controls.extP = select(hw.EXTENSION_PRIMES.map((q) => ({ value: String(q), label: `p = ${q}` })), String(state.extP), (value) => {
    const next = Number(value);
    state.extP = hw.EXTENSION_PRIMES.includes(next) ? next : EXT_LAST;
    state.extBase = pointKey(hw.defaultBasePoint(hw.explorationCurve(state.extP)));
    setOptions(controls.extBase, baseOptions(extOptions(), null), state.extBase);
    updateStats('ext');
  });
  controls.extBase = select(baseOptions(extOptions(), null), state.extBase, (value) => {
    if (extOptions().some((o) => o.value === value)) state.extBase = value;
    updateStats('ext');
  });
  controls.extP.dataset.control = 'extP';
  controls.extBase.dataset.control = 'extBase';
  regions.taskSummary = h('div');
  regions.statsTask = h('div');
  regions.extSummary = h('div');
  regions.statsExt = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw1-stats', 0, t.sections.stats),
    paras(t.stats.intro(TASK, taskFacts)),
    title('hw1-stats-task', 1, t.sections.statsTask),
    h('p', { text: t.stats.taskIntro(TASK, taskOrder) }),
    h('div', { class: 'controls' }, label(t.stats.baseLabel, controls.taskBase)),
    regions.taskSummary,
    regions.statsTask,
    title('hw1-stats-ext', 1, t.sections.statsExt),
    h('p', { text: t.stats.extIntro(extFacts) }),
    h('div', { class: 'controls' }, label(t.stats.fieldLabel, controls.extP), label(t.stats.baseLabel, controls.extBase)),
    regions.extSummary,
    regions.statsExt,
  );
}

const inflight = new Map();

/**
 * Statistics of a key ("p|base"), from the cache or computed in slices of a
 * few milliseconds (exploreAsync): a page opened from file:// cannot start a
 * worker, and this way it never freezes, even on a slow phone.
 */
function withStats(key, done) {
  if (results.has(key)) {
    done(results.get(key));
    return;
  }
  if (!inflight.has(key)) {
    const [p, base] = key.split('|');
    let job;
    try {
      job = hw.exploreAsync(hw.explorationCurve(Number(p)), view.parseBase(base));
    } catch (error) {
      job = Promise.reject(error);
    }
    inflight.set(
      key,
      job
        .then((stats) => ({ stats }), (error) => ({ error: error instanceof Error ? error.message : String(error) }))
        .then((result) => {
          results.set(key, result);
          inflight.delete(key);
          return result;
        }),
    );
  }
  inflight.get(key).then(done);
}

function testResult(block) {
  return h(
    'div',
    { class: `test is-${block.status}` },
    h('p', { class: 'test-head' }, h('strong', { text: block.label }), ' ', h('span', { class: `badge is-${block.status}`, text: block.statusLabel })),
    h('p', { class: 'note', text: block.help }),
    block.line ? h('p', { text: block.line }) : null,
    block.reasons.length ? h('ul', { class: 'reasons' }, block.reasons.map((r) => h('li', { text: r }))) : null,
    block.verdict ? h('p', { text: block.verdict }) : null,
  );
}

function analyses(prefix, result) {
  const T = text.stats;
  const F = text.fmt;
  const titles = view.ANALYSES.map((key) => title(`${prefix}-${key}`, 2, text.sections[key]));
  const s = result.stats;
  if (!s) {
    return view.ANALYSES.map((key, i) => [titles[i], result.error ? h('p', { class: 'note', text: text.ui.error(result.error) }) : pending()]);
  }
  const data = view.chartData(s, { kBits: T.correlation.kBits, flipBits: T.avalanche.kBits, decimal: F.decimal });
  const tips = view.chartTips(s, T.tips);
  const link = view.frequencyLink(prefix);
  const C = T.correlation;
  const A = T.avalanche;
  // each chart has the name of its guide: 'task/histX', 'ext/sac', ...
  const where = prefix.replace('hw1-stats-', '');
  const name = (chart) => `${where}/${chart}`;
  // the legends of the bar charts; the bars of the two frequency charts are the columns x and y of the table
  const L = (key) => view.barLegend(T.legends[key]);
  const bar = (chart, key, label, tip, more = {}) => charts.figure(name(chart), label, hw.drawBarChart, data[chart], { tip, items: L(key), wide: false, ...more });
  const column = (chart) => `${name(chart)} bars`;
  const frequencies = h(
    'table',
    { id: view.frequencyTable(prefix), class: 'table compact' },
    h('thead', null, h('tr', null, h('th', { text: T.frequency.colValue }), h('th', { text: T.frequency.colX, 'data-part': column('freqX') }), h('th', { text: T.frequency.colY, 'data-part': column('freqY') }))),
    h('tbody', null, view.frequencyRows(s).map((r) => h('tr', { class: r.x || r.y ? null : 'is-empty' }, h('td', { text: r.v }), h('td', { text: r.x, 'data-part': column('freqX') }), h('td', { text: r.y, 'data-part': column('freqY') })))),
  );
  // a column is hidden when the bars of its chart are
  const tied = charts.tieAll(frequencies, { [name('freqX')]: L('freq'), [name('freqY')]: L('freq') });
  const valueRows = ['pearsonKX', 'pearsonKY', 'spearmanKX', 'spearmanKY'];
  return [
    titles[0],
    h('p', { text: T.distribution.intro }),
    h('div', { class: 'charts' }, bar('histX', 'hist', T.distribution.chartX, tips.histX), bar('histY', 'hist', T.distribution.chartY, tips.histY)),
    paras(T.distribution.explain(s)),

    titles[1],
    h('p', { text: T.frequency.intro }),
    h(
      'div',
      { class: 'charts' },
      bar('freqX', 'freq', T.frequency.chartX, tips.freqX, { link, ...tied[name('freqX')] }),
      bar('freqY', 'freq', T.frequency.chartY, tips.freqY, { link, ...tied[name('freqY')] }),
    ),
    s.p <= view.FREQUENCY_TABLE_MAX_P
      ? [
        h('p', { class: 'table-title' }, h('strong', { text: T.frequency.tableTitle }), ' ', h('span', { class: 'note', text: T.frequency.tableNote(s.p) })),
        h('div', { class: 'scroll' }, frequencies),
      ]
      : h('p', { class: 'note', text: T.frequency.bigNote(s.p) }),
    paras(T.frequency.explain(s)),

    titles[2],
    h('p', { text: T.bits.intro }),
    h('div', { class: 'charts' }, bar('bitsX', 'bits', T.bits.chartX, tips.bitsX), bar('bitsY', 'bits', T.bits.chartY, tips.bitsY)),
    paras(T.bits.explain(s)),

    titles[3],
    h('p', { text: T.uniformity.intro }),
    h(
      'div',
      { class: 'uniformity' },
      ['x', 'y'].map((coord) => {
        const u = s.uniformity[coord];
        const why = T.uniformity.why(s, coord);
        return h(
          'section',
          { class: 'coord' },
          h('h5', { text: T.uniformity.coordTitle(coord) }),
          testResult(view.uniformityBlock(u.naive, u, s, T.uniformity.naiveLabel, T.uniformity)),
          testResult(view.uniformityBlock(u.distinct, u, s, T.uniformity.distinctLabel, T.uniformity)),
          why ? h('p', { text: why }) : null,
        );
      }),
    ),

    titles[4],
    h('p', { text: C.intro }),
    h(
      'table',
      { class: 'table summary' },
      h('thead', null, h('tr', null, h('th', { text: C.colMeasure }), h('th', { text: C.colValue }))),
      h(
        'tbody',
        null,
        valueRows.map((key) => h('tr', null, h('th', { text: C.rows[key] }), h('td', { text: F.num(s.correlation[key]) }))),
        h('tr', null, h('th', { text: C.rows.mirror }), h('td', { text: C.pairsValue(s.correlation.mirror) })),
        h('tr', null, h('th', { text: C.rows.homomorphism }), h('td', { text: C.trialsValue(s.homomorphism) })),
      ),
    ),
    valueRows.some((key) => s.correlation[key] === null) ? h('p', { class: 'note', text: C.undefinedWhy }) : null,
    charts.figure(name('correlation'), C.heatmapTitle(data.correlation.range), hw.drawHeatmap, data.correlation, { tip: tips.correlation }),
    paras(C.explain(s)),

    titles[5],
    h('p', { text: A.intro }),
    s.avalanche.measurements > 0
      ? [
        bar('distances', 'distances', A.chartTitle, tips.distances),
        charts.figure(name('sac'), A.heatmapTitle(), hw.drawHeatmap, data.sac, { tip: tips.sac }),
        h('div', { class: 'uniformity' }, view.avalancheBlocks(s, A, T.uniformity).map((block) => h('section', { class: 'coord' }, testResult(block)))),
      ]
      : null,
    paras(A.explain(s)),
  ];
}

function updateStats(which) {
  const isTask = which === 'task';
  const key = isTask ? `${TASK.p}|${state.taskBase}` : `${state.extP}|${state.extBase}`;
  const prefix = isTask ? 'hw1-stats-task' : 'hw1-stats-ext';
  const summaryRegion = isTask ? regions.taskSummary : regions.extSummary;
  const region = isTask ? regions.statsTask : regions.statsExt;
  const token = ++tokens[which];
  if (!results.has(key)) {
    // the charts of before stay, with the notice of the computation, and take the new numbers when they come
    fill(summaryRegion, region.querySelector('figure') ? pending() : null);
    if (!region.querySelector('figure')) fill(region, analyses(prefix, { pending: true }));
    if (!isTask) fill(regions.properties, pending());
  }
  withStats(key, (result) => {
    if (token !== tokens[which]) return;
    const s = result.stats;
    const T = text.stats;
    const notes = [];
    if (!isTask) {
      const listed = extOptions().filter((o) => o.value !== 'pooled').length;
      const total = hw.curvePoints(hw.explorationCurve(state.extP)).length;
      if (listed < total) notes.push(h('p', { class: 'note', text: T.pointsShown(listed, total) }));
    }
    if (s) {
      notes.push(h('p', null, T.summary(s), s.orders ? ` ${T.ordersLine(s.orders)}` : '', s.smallSample ? ` ${T.smallSample(s.N)}` : ''));
    }
    fill(summaryRegion, notes);
    fill(region, analyses(prefix, result));
    if (!isTask) updateProperties();
  });
}

// ---------------------------------------------------------------------------
// 4. Discussione
// ---------------------------------------------------------------------------

function discussionSection() {
  const D = text.discussion;
  regions.properties = h('div');
  regions.inversion = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw1-discussion', 0, text.sections.discussion),
    title('hw1-discussion-definitions', 1, text.sections.definitions),
    D.definitions.map((d) => h('p', null, h('strong', { text: d.term }), ` ${d.body}`)),
    title('hw1-discussion-properties', 1, text.sections.properties),
    regions.properties,
    paras(D.propertiesAfter),
    title('hw1-discussion-inversion', 1, text.sections.inversion),
    regions.inversion,
    title('hw1-discussion-conclusion', 1, text.sections.conclusion),
    paras(D.conclusion),
  );
}

function updateProperties() {
  const D = text.discussion;
  const pooledKey = `${TASK.p}|pooled`;
  if (!results.has(pooledKey)) {
    fill(regions.properties, pending());
    withStats(pooledKey, () => updateProperties());
    return;
  }
  const T = results.get(pooledKey).stats;
  const E = (results.get(`${state.extP}|${state.extBase}`) || {}).stats;
  if (!T || !E) {
    fill(regions.properties, pending());
    return;
  }
  fill(
    regions.properties,
    h('p', { text: D.propertiesIntro(T, E) }),
    h(
      'table',
      { class: 'table discussion' },
      h('thead', null, h('tr', null, [D.colProperty, D.colOwf, D.colHash, D.colObserved].map((x) => h('th', { text: x })))),
      h(
        'tbody',
        null,
        D.rows.map((row) => h(
          'tr',
          null,
          h('th', { 'data-label': D.colProperty, text: row.name }),
          h('td', { 'data-label': D.colOwf, text: row.owf }),
          h('td', { 'data-label': D.colHash, text: row.hash }),
          h('td', { 'data-label': D.colObserved, text: D.observed[row.key](T, E) }),
        )),
      ),
    ),
  );
}

function updateInversion(curve, G, k, n, Q) {
  const D = text.discussion;
  if (Q === null) {
    fill(regions.inversion, paras([D.inversionInfinity]));
    return;
  }
  const bf = hw.bruteForceLog(Q, G, curve);
  const factors = view.factorize(n);
  fill(
    regions.inversion,
    paras(D.inversion({
      tries: bf.tries,
      n,
      kmod: k % n,
      nPrime: hw.isPrime(n),
      nFactors: view.formatFactors(n),
      nLargest: factors[factors.length - 1][0],
      facts: view.curveFacts(curve),
    })),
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
  document.title = 'Homework #1 - Exercise 1 - Statistics';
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
  text = HW1_TEXTS[state.lang];
  renderChrome();
  const app = document.getElementById('app');
  fill(app, assignmentSection(), taskSection(), guruSection(), statsSection(), discussionSection(), toTopButton());
  syncTaskControls();
  updateTask();
  updateStats('task');
  updateStats('ext');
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
  darkQuery.addEventListener('change', redrawAll);
  render();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
})();
