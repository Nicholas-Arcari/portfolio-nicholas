/*
 * Homework #6 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework6.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-6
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

// src/pages/statistics/hw6/view.js
// La logica di presentazione dell'Homework #6, comune alla pagina del sito e
// al programma scaricabile: le sezioni e il loro indice, i nomi dei livelli,
// i dati dei grafici, le legende a pulsanti, le etichette sotto il puntatore
// e i legami fra grafici e tabelle. I calcoli sono in homework6.js, le
// parole in texts.js.
const hw = Homework6;
const { reveal: revealChart } = kitReveal$;

/** The sections of the page, in order, with the level of their title: the index of the page and of the program is built from here. */
const SECTIONS = [
  { id: 'hw6-assignment', key: 'assignment', level: 0 },
  { id: 'hw6-task', key: 'task', level: 0 },
  { id: 'hw6-dataset', key: 'dataset', level: 1 },
  { id: 'hw6-table', key: 'table', level: 1 },
  { id: 'hw6-frequencies', key: 'frequencies', level: 1 },
  { id: 'hw6-expected', key: 'expected', level: 1 },
  { id: 'hw6-chi2', key: 'chi2', level: 1 },
  { id: 'hw6-try-table', key: 'tryTable', level: 2 },
  { id: 'hw6-gtest', key: 'gtest', level: 1 },
  { id: 'hw6-small', key: 'small', level: 1 },
  { id: 'hw6-permutation', key: 'permutation', level: 1 },
  { id: 'hw6-try-permutation', key: 'tryPermutation', level: 2 },
  { id: 'hw6-checks', key: 'checks', level: 1 },
  { id: 'hw6-theory', key: 'theory', level: 0 },
  { id: 'hw6-interpretation', key: 'interpretation', level: 0 },
  { id: 'hw6-decision', key: 'decision', level: 1 },
  { id: 'hw6-residuals', key: 'residuals', level: 1 },
  { id: 'hw6-strength', key: 'strength', level: 1 },
  { id: 'hw6-try-dependence', key: 'tryDependence', level: 2 },
  { id: 'hw6-pairs', key: 'pairs', level: 1 },
  { id: 'hw6-causality', key: 'causality', level: 0 },
  { id: 'hw6-simpson', key: 'simpson', level: 1 },
  { id: 'hw6-try-simpson', key: 'trySimpson', level: 2 },
  { id: 'hw6-security', key: 'security', level: 1 },
  { id: 'hw6-tests', key: 'tests', level: 0 },
  { id: 'hw6-history', key: 'history', level: 0 },
  { id: 'hw6-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index: the sections with their titles in the current language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

/** The name of a level in the current language: the texts name the classes, the outcomes and the merged levels; the data name the rest. */
function levelName(variable, key, text) {
  if (key === hw.OTHERS) return variable === 'service' ? text.names.otherServices : text.names.others;
  if (variable === 'class') return text.names.classes[key];
  if (variable === 'outcome') return text.names.outcomes[key];
  if (variable === 'protocol') return key.toUpperCase();
  return key;
}

/** The names of the levels of the two variables of a pair (hw.pairCodes or hw.nslTable). */
const pairNames = (pair, text) => ({
  x: pair.xLevels.map((k) => levelName(pair.xVar, k, text)),
  f: pair.fLevels.map((k) => levelName(pair.fVar, k, text)),
});

/** The rows and columns of a table that take part in the test (an empty one does not). */
const used = (s) => ({ rows: s.rows, cols: s.cols });

// ---------------------------------------------------------------------------
// Numeri
// ---------------------------------------------------------------------------

/** A p-value as mantissa and exponent, also below 10^-300, where p itself is 0: { m, e } with p = m x 10^e. */
function pParts(p, log10p) {
  if (!Number.isFinite(log10p)) return { m: 0, e: 0 };
  const e = Math.floor(log10p);
  let m = 10 ** (log10p - e);
  if (m >= 9.995) return { m: 1, e: e + 1 };
  m = Math.round(m * 100) / 100;
  return { m, e };
}

/** The class of a cell from its adjusted residual: beyond 1.96, 2.58 and 3.29 it differs from independence at 5%, 1% and 0.1%. */
function residualClass(z) {
  if (z === null || !Number.isFinite(z)) return '';
  const a = Math.abs(z);
  let level = 0;
  if (a >= 3.29) level = 3;
  else if (a >= 2.58) level = 2;
  else if (a >= 1.96) level = 1;
  if (level === 0) return 'hw6-res-0';
  return `hw6-res-${z > 0 ? 'p' : 'n'}${level}`;
}

/** The cells with the largest adjusted residuals, above and below independence: what the interpretation names. */
function strongestCells(s, count = 3) {
  const cells = [];
  for (const i of s.rows) for (const j of s.cols) if (s.adjusted[i][j] !== null) cells.push({ i, j, z: s.adjusted[i][j], o: s.counts[i][j], e: s.expected[i][j] });
  const above = cells.filter((c) => c.z >= 1.96).sort((p, q) => q.z - p.z).slice(0, count);
  const below = cells.filter((c) => c.z <= -1.96).sort((p, q) => p.z - q.z).slice(0, count);
  return { above, below, total: cells.length, significant: cells.filter((c) => Math.abs(c.z) >= 1.96).length };
}

/** The cell farthest from independence: the largest adjusted residual in absolute value (section 1.4 names it, and opens its chart on its row). */
function extremeCell(s) {
  let best = null;
  for (const i of s.rows) {
    for (const j of s.cols) {
      const z = s.adjusted[i][j];
      if (z !== null && (!best || Math.abs(z) > Math.abs(best.z))) best = { i, j, z, o: s.counts[i][j], e: s.expected[i][j] };
    }
  }
  return best;
}

/**
 * The level of X whose distribution of F is farthest from the marginal one,
 * and the level of F where the gap is largest: what section 1.3 reads from
 * the bars. Only the levels of X with at least 1% of the records (or 30 of
 * them) count, so a level of a few records cannot win with a share of 100%.
 */
function profileGap(s) {
  const big = s.rows.filter((i) => s.rowTotals[i] >= Math.max(30, 0.01 * s.N));
  let best = null;
  for (const i of big.length ? big : s.rows) {
    for (const j of s.cols) {
      const gap = Math.abs(s.rowProfiles[i][j] - s.colShares[j]);
      if (!best || gap > best.gap) best = { i, j, gap, share: s.rowProfiles[i][j], marginal: s.colShares[j] };
    }
  }
  return best;
}

/** The pairs of section 3.4 with the most associated one that is not a function of the other (V below 1). */
function pairsFacts(pairs) {
  return { top: pairs.find((p) => p.V < 0.999999) || pairs[0] };
}

/**
 * The sample of "Try it" in 1.8: n connections drawn from the stream
 * 'sample' (repetition draw), with the two variables of the pair chosen in
 * 1.1 (hw.pairCodes) and their table.
 */
function permutationSample(codes, n, draw) {
  const idx = hw.sampleIndices(n, hw.DEFAULT_SEED, draw);
  const x = Uint8Array.from(idx, (k) => codes.x[k]);
  const f = Uint8Array.from(idx, (k) => codes.f[k]);
  const r = codes.xLevels.length;
  const c = codes.fLevels.length;
  return { x, f, r, c, s: hw.tableStats(hw.contingency(x, f, r, c)) };
}

/** How many shuffles the permutation test makes at every frame: about 48 frames in all, so the histogram grows under the eyes; all at once for whoever asked for less motion. */
const permutationSlice = (B, reduced) => (reduced ? B : Math.max(10, Math.round(B / 48)));

/** The facts of Berkeley that sections 4.1 and 7 cite. */
function berkeleyFacts() {
  const all = hw.tableStats(hw.ucbTable());
  const rows = simpsonRows();
  const total = rows[rows.length - 1];
  return {
    menRate: total.menRate,
    womenRate: total.womenRate,
    chi2: all.chi2,
    p: all.p,
    log10p: all.log10p,
    womenAhead: rows.slice(0, -1).filter((r) => r.womenRate > r.menRate).length,
    cmh: hw.cmhTest(hw.UCB.departments.map((_, d) => hw.ucbTable(d))),
  };
}

/**
 * The rows of the summary of the tests (section 5): what is tested, the
 * statistic, the p-value, the verdict at 5% and what was expected. `s` is
 * the table of section 1, `perm` the permutation test (null until it has
 * run), `small` the 2 x 2 table of the sample of 1.7 (Fisher's test works
 * also with an empty row), `dependence` the simulated log of 3.3 with its
 * theta.
 */
function testRows({ s, perm, small, dependence, theta }) {
  const verdict = (p) => (p < hw.SIGNIFICANCE ? 'reject' : 'accept');
  const fisher = hw.fisherExact(small);
  const smallN = small[0][0] + small[0][1] + small[1][0] + small[1][1];
  const berkeley = hw.tableStats(hw.ucbTable());
  const cmh = hw.cmhTest(hw.UCB.departments.map((_, d) => hw.ucbTable(d)));
  const rows = [
    { key: 'chi2', stat: ['χ²', s.chi2], p: s.p, log10p: s.log10p, verdict: s.testable ? verdict(s.p) : null, expected: 'reject' },
    { key: 'g', stat: ['G', s.G], p: s.gP, log10p: s.gLog10p, verdict: s.testable ? verdict(s.gP) : null, expected: 'reject' },
    perm ? { key: 'permutation', stat: ['χ²', perm.observed], p: perm.pPerm, log10p: Math.log10(perm.pPerm), verdict: verdict(perm.pPerm), expected: 'depends', n: perm.n } : { key: 'permutation', pending: true, expected: 'depends' },
    { key: 'fisher', stat: ['OR', fisher.oddsRatio], p: fisher.p, log10p: Math.log10(fisher.p), verdict: verdict(fisher.p), expected: 'depends', n: smallN },
    { key: 'dependence', stat: ['χ²', dependence.chi2], p: dependence.p, log10p: dependence.log10p, verdict: verdict(dependence.p), expected: 'theta', theta },
    { key: 'berkeley', stat: ['χ²', berkeley.chi2], p: berkeley.p, log10p: berkeley.log10p, verdict: verdict(berkeley.p), expected: 'reject' },
    { key: 'cmh', stat: ['CMH', cmh.statistic], p: cmh.p, log10p: cmh.log10p, verdict: verdict(cmh.p), expected: 'accept' },
  ];
  return rows;
}

/** How many records of every label use every protocol: the facts behind the reading of protocol x class in section 3.2. */
function labelProtocols() {
  const c = hw.nslColumns();
  const out = {};
  for (let i = 0; i < c.n; i++) {
    const label = hw.nslLabel(c.label[i]);
    const protocol = hw.PROTOCOL_NAMES[c.protocol[i]];
    if (!out[label]) out[label] = { tcp: 0, udp: 0, icmp: 0 };
    out[label][protocol]++;
  }
  return out;
}

/** Nice ticks from 0 to a top, and the top itself. */
function scale(top) {
  const ticks = hw.niceTicks(0, top, 4);
  const yMax = Math.max(top, ticks[ticks.length - 1]);
  return { ticks, yMax };
}

/**
 * The words of a row of the summary of the tests (view.testRows) in the
 * language of `text`: what is checked, the null hypothesis, the statistic,
 * the p-value, the verdict and what was expected. `pair` names X and F.
 */
function testCells(r, text, pair) {
  const T = text.tests;
  const F = text.fmt;
  const make = T.rows[r.key];
  let d = make;
  if (r.key === 'chi2' || r.key === 'g') d = make(pair);
  else if (r.key === 'permutation' || r.key === 'fisher') d = make(F.int(r.n ?? 0));
  else if (r.key === 'dependence') d = make(r.theta);
  return {
    subject: d.subject,
    hypothesis: d.hypothesis,
    statistic: r.pending ? '-' : `${T.statNames[r.stat[0]]} = ${F.num(r.stat[1], 3)}`,
    p: r.pending ? '-' : F.p(r.p, r.log10p),
    verdict: r.pending ? T.pending : T.verdicts[r.verdict === 'reject' ? 'reject' : 'accept'],
    expected: r.expected === 'theta' ? T.expected.theta(r.theta) : T.expected[r.expected],
    rejected: r.verdict === 'reject',
  };
}

// ---------------------------------------------------------------------------
// I grafici
// ---------------------------------------------------------------------------

/** Section 1.3: the conditional distribution of F within every level of X, and the marginal one of F in the last bar; `colours` are the names of the levels of F, for the guide. */
function conditionalChart(s, names, text) {
  const rows = s.rows.map((i) => ({ label: names.x[i], values: s.cols.map((j) => s.rowProfiles[i][j]) }));
  rows.push({ label: text.names.all, values: s.cols.map((j) => s.colShares[j]) });
  return { rows, separate: true, colours: s.cols.map((j) => names.f[j]) };
}

/** Section 1.4: the observed and the expected frequencies of one level of X, across the levels of F. */
function expectedChart(s, row, names, decimal = '.') {
  const observed = s.cols.map((j) => s.counts[row][j]);
  const expected = s.cols.map((j) => s.expected[row][j]);
  const { ticks, yMax } = scale(Math.max(1, ...observed, ...expected) * 1.05);
  return {
    categories: s.cols.map((j) => names.f[j]),
    series: [
      { values: observed, colorIndex: 0 },
      { values: expected, colorIndex: 1 },
    ],
    yMax,
    yTicks: ticks,
    decimal,
  };
}

/**
 * Section 1.8: the chi-squares of the shuffles as a density histogram, the
 * density of the chi-square law, and the observed value. For the guide also
 * the value itself, when it does not fit on the chart, and how many of the
 * `done` shuffles have `reached` it.
 */
function permutationChart(run, decimal = '.') {
  const done = run.done || run.values.length;
  const values = Array.from(run.values.subarray(0, done)).sort((a, b) => a - b);
  const q = (u) => (values.length ? values[Math.min(values.length - 1, Math.floor(u * values.length))] : 0);
  let x1 = Math.max(hw.chi2Quantile(0.001, run.df), q(0.995), 1);
  const beyond = run.observed > x1 * 3;
  if (!beyond) x1 = Math.max(x1, run.observed * 1.08);
  const bins = 40;
  const width = x1 / bins;
  const counts = new Array(bins).fill(0);
  // the shuffles beyond the right edge (at most half a percent of them) stay out of the bars, not piled on the last one
  for (const v of values) {
    const k = Math.floor(v / width);
    if (k < bins) counts[k]++;
  }
  const bars = counts.map((c, k) => ({ from: k * width, to: (k + 1) * width, value: done ? c / (done * width) : 0, count: c, share: done ? c / done : 0 }));
  const curve = Array.from({ length: 161 }, (_, k) => {
    const x = (k / 160) * x1;
    return [x, Math.min(hw.chi2Density(Math.max(x, 1e-9), run.df), 10)];
  });
  const peak = Math.max(...bars.map((b) => b.value), ...curve.map(([, y]) => y).filter(Number.isFinite));
  // two shuffles with the same table may differ in the last digit: the tolerance is that of the test
  const reached = values.filter((v) => v >= run.observed - 1e-9 * Math.max(1, run.observed)).length;
  return { x0: 0, x1, bars, curve, marker: beyond ? null : run.observed, beyond, observed: run.observed, reached, done, yMax: Math.min(peak * 1.1, 2), xTicks: hw.niceTicks(0, x1, 6), decimal };
}

/** Section 3.3: the p-value of the simulated log as n grows, against the level 0.05, on a scale of powers of ten. */
function dependenceChart(series, decimal = '.', alpha = hw.SIGNIFICANCE) {
  const logs = series.map((r) => Math.max(r.log10p, -400));
  const low = Math.min(-2, ...logs);
  const step = low > -12 ? 2 : low > -60 ? 10 : low > -300 ? 50 : 100;
  const yMin = Math.floor(low / step) * step;
  const yTicks = [];
  for (let v = 0; v >= yMin; v -= step) yTicks.unshift(v);
  return {
    x: series.map((r) => r.n),
    logX: true,
    yMin,
    yMax: 0,
    yTicks,
    xTicks: [50, 200, 1000, 5000, 20000],
    yFormat: (v) => (v === 0 ? '1' : `10^${v}`),
    decimal,
    series: [
      { values: logs, colorIndex: 0 },
      { values: series.map(() => Math.log10(alpha)), colorIndex: 6, dashed: true, fixed: true },
    ],
  };
}

/** Section 4.1: the admission rate of men and women in every department of Berkeley, and in all six together. */
function simpsonChart(text, decimal = '.') {
  const rate = (t, row) => t[row][0] / (t[row][0] + t[row][1]);
  const tables = [...hw.UCB.departments.map((_, d) => hw.ucbTable(d)), hw.ucbTable()];
  return {
    categories: [...hw.UCB.departments.map((d) => `${text.names.department} ${d}`), text.names.allDepartments],
    series: [
      { values: tables.map((t) => rate(t, 0)), colorIndex: 0 },
      { values: tables.map((t) => rate(t, 1)), colorIndex: 1 },
    ],
    yMax: 1,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    yFormat: (v) => `${Math.round(v * 100)}%`,
    decimal,
  };
}

/** Rows of the department table of section 4.1: applicants, admitted and rate of men and women, the chi-square of the department. */
function simpsonRows() {
  const rows = hw.UCB.departments.map((d, k) => ({ key: d, table: hw.ucbTable(k) }));
  rows.push({ key: 'all', table: hw.ucbTable() });
  return rows.map(({ key, table }) => {
    const s = hw.tableStats(table);
    const [[ma, mr], [fa, fr]] = table;
    return { key, men: ma + mr, menRate: ma / (ma + mr), women: fa + fr, womenRate: fa / (fa + fr), chi2: s.chi2, p: s.p, log10p: s.log10p, fisher: hw.fisherExact(table).p };
  });
}

// ---------------------------------------------------------------------------
// Le legende: ogni voce { label, color | paletteKey, dashed?, box?, parts }
// e' un pulsante che nasconde le sue parti del disegno (`hidden` dei dati)
// ---------------------------------------------------------------------------

const legends = {
  // one item per level of F: it hides that segment in every bar, and its column in the table
  conditional: (s, names) => s.cols.map((j, k) => ({ label: names.f[j], color: k, box: true, parts: [`seg:${k}`] })),
  expected: (text) => [
    { label: text.legends.observed, color: 0, box: true, parts: ['series:0'] },
    { label: text.legends.expected, color: 1, box: true, parts: ['series:1'] },
  ],
  permutation: (text) => [
    { label: text.legends.shuffles, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.density, color: 2, parts: ['curve'] },
    { label: text.legends.observedChi2, paletteKey: 'reference', dashed: true, parts: ['marker'] },
  ],
  dependence: (text, alpha = hw.SIGNIFICANCE) => [
    { label: text.legends.pValue, color: 0, parts: ['series:0'] },
    { label: alpha === hw.SIGNIFICANCE ? text.legends.alpha : text.tryDependence.alphaLabel(alpha), color: 6, dashed: true, parts: ['series:1'] },
  ],
  simpson: (text) => [
    { label: text.legends.men, color: 0, box: true, parts: ['series:0'] },
    { label: text.legends.women, color: 1, box: true, parts: ['series:1'] },
  ],
};

// ---------------------------------------------------------------------------
// Le etichette sotto il puntatore: (hit, hidden) => testo, senza le parti nascoste
// ---------------------------------------------------------------------------

const seriesOn = (hidden, i) => !hidden.includes(`series:${i}`);

const tips = {
  conditional: (s, names, T) => (hit) => {
    const j = s.cols[hit.segment];
    if (hit.index === s.rows.length) return T.marginal(names.f[j], s.colShares[j], s.colTotals[j]);
    const i = s.rows[hit.index];
    return T.conditional(names.x[i], names.f[j], s.counts[i][j], s.rowProfiles[i][j], s.colShares[j]);
  },
  expected: (s, row, names, T) => (hit, hidden = []) => {
    const j = s.cols[hit.index];
    return T.expected(names.x[row], names.f[j], seriesOn(hidden, 0) ? s.counts[row][j] : null, seriesOn(hidden, 1) ? s.expected[row][j] : null);
  },
  permutation: (chart, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.shuffles(b.from, b.to, b.count, b.share) : null;
  },
  dependence: (series, T) => (hit, hidden = []) => (seriesOn(hidden, 0) ? T.dependence(series[hit.index]) : null),
  simpson: (rows, T) => (hit, hidden = []) => {
    const r = rows[hit.index];
    return T.simpson(r, { men: seriesOn(hidden, 0), women: seriesOn(hidden, 1) });
  },
};

// ---------------------------------------------------------------------------
// Tabelle legate ai grafici
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
const LINKED_TABLES = Object.freeze({
  profiles: 'hw6-profiles-table',
  expected: 'hw6-expected-table',
  series: 'hw6-series-table',
  departments: 'hw6-departments-table',
});

const tableById = (id) => () => document.getElementById(id);

// one row per bar or point of the chart, in the same order
const rowPerPoint = (id) => Object.freeze({ table: tableById(id), row: (hit) => hit.index, point: (row) => row });

const links = {
  profiles: rowPerPoint(LINKED_TABLES.profiles),
  expected: rowPerPoint(LINKED_TABLES.expected),
  series: rowPerPoint(LINKED_TABLES.series),
  departments: rowPerPoint(LINKED_TABLES.departments),
};

// ---------------------------------------------------------------------------
// I valori iniziali degli esempi interattivi
// ---------------------------------------------------------------------------

/** The counts of "Try it" in 1.5 as it opens (a small phishing exercise: training against clicking the link; the names are in the texts), and how many rows and columns the grid can have. */
const TRY_COUNTS = Object.freeze([Object.freeze([3, 17]), Object.freeze([9, 11])]);
const GRID = Object.freeze({ min: 2, max: 6 });

/**
 * The table of "Try it" in 1.5 from the cells as typed: the counts, or the
 * first error. A row or column of zeros stays (it is out of the test); a
 * table with nothing in it, or with fewer than two rows or columns that
 * have records, cannot be tested.
 */
function readGrid(cells) {
  const counts = [];
  for (const row of cells) {
    const out = [];
    for (const cell of row) {
      const r = hw.parseInteger(cell, hw.LIMITS.cell);
      if (!r.ok) return { ok: false, error: 'cell' };
      out.push(r.value);
    }
    counts.push(out);
  }
  return checkCounts(counts);
}

/** The counts of a table the reader typed or pasted, with their statistics, or the reason why there is no test. */
function checkCounts(counts, extra = {}) {
  const N = counts.reduce((s, row) => s + row.reduce((a, v) => a + v, 0), 0);
  if (N === 0) return { ok: false, error: 'zero' };
  const s = hw.tableStats(counts);
  if (!s.testable) return { ok: false, error: 'oneLevel' };
  return { ok: true, counts, s, ...extra };
}

/** The pairs of "Try it" in 1.5 as a table: hw.parsePairs, then the same checks as the grid. */
function readPairs(text, header) {
  const r = hw.parsePairs(text, { header });
  if (!r.ok) return r;
  const out = checkCounts(r.counts, { xLevels: r.xLevels, fLevels: r.fLevels, records: r.records });
  return out;
}

/** The dependence of the simulated log as the page opens, and its size. */
const DEPENDENCE_DEFAULT = Object.freeze({ theta: 0.1, n: 1000 });

// ---------------------------------------------------------------------------
// I grafici interattivi (chartkit)
// ---------------------------------------------------------------------------

/** An animation that draws a line chart point by point, as its x grows (chartkit/kitReveal.js): the series marked `fixed` stay whole. */
const reveal = revealChart;

/** The levels of the test that the line of "Try it: an adjustable dependence" can be dragged to. */
const ALPHAS = Object.freeze([0.1, 0.05, 0.01, 0.001]);

/** The level as a line to drag on the chart of the p-values (an axis of powers of ten): its handle, and the level where a drag ends. */
const alphaHandle = (alpha, label) => [{ id: 'alpha', axis: 'y', value: Math.log10(alpha), values: ALPHAS.map((a) => Math.log10(a)), label }];
const alphaAt = (v) => ALPHAS.reduce((a, b) => (Math.abs(Math.log10(b) - v) < Math.abs(Math.log10(a) - v) ? b : a));

/** The permutation test as the page opens: the size of the sample and the number of shuffles. */
const PERMUTATION_DEFAULT = Object.freeze({ n: 100, B: 2000 });

/** The small sample of 1.7 as the page opens. */
const SMALL_DEFAULT = 40;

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
function scheduleFrameJob(job) {
  frameJobs.push(job);
  if (!frameRequested) {
    frameRequested = true;
    requestAnimationFrame(runFrameJobs);
  }
}

return { SECTIONS, tocEntries, levelName, pairNames, used, pParts, residualClass, strongestCells, extremeCell, profileGap, pairsFacts, permutationSample, permutationSlice, berkeleyFacts, testRows, labelProtocols, testCells, conditionalChart, expectedChart, permutationChart, dependenceChart, simpsonChart, simpsonRows, legends, tips, LINKED_TABLES, links, TRY_COUNTS, GRID, readGrid, checkCounts, readPairs, DEPENDENCE_DEFAULT, reveal, ALPHAS, alphaHandle, alphaAt, PERMUTATION_DEFAULT, SMALL_DEFAULT, scheduleFrameJob };
})();

var guides$ = (function () {
'use strict';

// src/pages/statistics/hw6/guides.js
// Le guide dei grafici dell'Homework #6, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, quello che si legge
// dai dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma.
//
// Le due variabili della sezione 1 le sceglie chi legge: una guida non puo'
// sapere in anticipo quali gruppi ci sono ne' quanto sono diversi, quindi lo
// legge dal grafico ogni volta.
const hw = Homework6;
const { highest, last, middleOf, valuesOf } = kitRead$;
const { HIGHEST_BAR } = kitRecipes$;
const { find, guide, light, look, move, moved, pick, sketch, so, tell } = kitSteps$;

/** Several places on the chart are as good as the best one when they come this close to it: the eye cannot tell them apart. */
const ALIKE = 0.9;
/** The places whose value is the largest, or nearly, the best one first. */
const foremost = (values) => {
  const top = Math.max(...values);
  return values.map((v, index) => ({ index, v })).filter(({ v }) => v >= ALIKE * top).sort((a, b) => b.v - a.v);
};
const largest = (values) => values.reduce((best, v, i) => (v > values[best] ? i : best), 0);

// ---------------------------------------------------------------------------
// 1. Le frequenze condizionate e le attese
// ---------------------------------------------------------------------------

/** The last bar holds all the connections; the others are the groups. */
const everybody = (c) => c.data.rows.length - 1;
/** How different every group is from everybody: the share of it that would have to change colour. */
const distances = (c) => {
  const all = c.data.rows[everybody(c)].values;
  return c.data.rows.slice(0, -1).map((row) => row.values.reduce((sum, v, j) => sum + Math.abs(v - all[j]), 0) / 2);
};
/** The best bet on the colour of a connection of the bar i, its name and how often it wins. */
const bet = (c, i) => {
  const { values } = c.data.rows[i];
  const j = largest(values);
  return { name: c.data.colours[j], wins: c.F.hundred(values[j]) };
};
const profiles = guide(
  ['Sapere una cosa aiuta a indovinare l\'altra?', 'Does knowing one thing help to guess the other?'],
  look(['Ogni barra è un gruppo di connessioni di rete, e i colori dicono di che cosa è fatto: più un colore è lungo, più connessioni sono così.', 'Each bar is a group of network connections, and the colours say what it is made of: the longer a colour, the more connections are like that.']),
  find((c) => ({ index: everybody(c) }), {
    quiet: true,
    text: ['L\'ultima barra, staccata dalle altre, le mette insieme tutte: è quello che vi aspettate quando non sapete niente. Passateci sopra, o toccatela.', 'The last bar, apart from the others, puts them all together: it is what you expect when you know nothing. Move over it, or tap it.'],
    after: (c) => {
      const { name, wins } = bet(c, everybody(c));
      return [`Se doveste scommettere alla cieca, scommettereste su «${name}»: ci prendereste ${wins} volte su 100.`, `If you had to bet blindly, you would bet on "${name}": you would be right ${wins} times out of 100.`];
    },
  }),
  find((c) => foremost(distances(c)), {
    quiet: true,
    text: ['Quale barra somiglia meno all\'ultima? Passateci sopra, o toccatela.', 'Which bar looks least like the last one? Move over it, or tap it.'],
    after: (c) => {
      const [now, before] = [bet(c, c.found.index), bet(c, everybody(c))];
      const { label } = c.data.rows[c.found.index];
      return now.name === before.name
        ? [`Sapendo che è «${label}» scommettereste ancora su «${now.name}», ma ci prendereste ${now.wins} volte su 100 invece di ${before.wins}.`, `Knowing it is "${label}" you would still bet on "${now.name}", but you would be right ${now.wins} times out of 100 instead of ${before.wins}.`]
        : [`Sapendo che è «${label}» cambiereste scommessa: su «${now.name}» ci prendereste ${now.wins} volte su 100.`, `Knowing it is "${label}" you would change your bet: on "${now.name}" you would be right ${now.wins} times out of 100.`];
    },
  }),
  pick(['E se i gruppi non c\'entrassero niente con i colori, come sarebbero le barre?', 'And if the groups had nothing to do with the colours, how would the bars look?'], [
    [['Tutte uguali all\'ultima', 'All equal to the last one'], true, ['Sapere il gruppo non cambierebbe la scommessa. È quello che si intende con «indipendenti».', 'Knowing the group would not change the bet. This is what "independent" means.']],
    [['Ognuna di un colore solo', 'Each of a single colour'], false, ['Sarebbe il contrario: sapendo il gruppo sapreste già il colore. Senza legame sarebbero tutte uguali all\'ultima.', 'It would be the opposite: knowing the group you would already know the colour. With no link they would all be equal to the last one.']],
    [['Tutte diverse fra loro', 'All different from one another'], false, ['Se cambiano da un gruppo all\'altro, il gruppo conta. Senza legame sarebbero tutte uguali all\'ultima.', 'If they change from group to group, the group matters. With no link they would all be equal to the last one.']],
  ]),
  so(['Sì, ogni volta che le barre sono diverse fra loro. Più lo sono, più le due cose sono legate.', 'Yes, whenever the bars differ from one another. The more they do, the more the two things are linked.']),
);

/** What was counted, what was expected, and how far apart they are, type by type. */
const counted = (c, j) => valuesOf(c, 0)[j];
const awaited = (c, j) => valuesOf(c, 1)[j];
const misses = (c) => valuesOf(c, 0).map((v, j) => Math.abs(v - awaited(c, j)));
/** The two numbers of a type in words. */
const against = (c, j) => {
  const [o, e] = [counted(c, j), awaited(c, j)].map(Math.round);
  const more = o >= e;
  const gap = c.F.int(Math.abs(o - e));
  return [`Se ne aspettavano ${c.F.int(e)} e ce ne sono ${c.F.int(o)}: ${gap} in ${more ? 'più' : 'meno'}.`, `There should be ${c.F.int(e)} and there are ${c.F.int(o)}: ${gap} ${more ? 'more' : 'fewer'}.`];
};
const expected = guide(
  ['Come sarebbero i numeri se le due cose non c\'entrassero?', 'What if the two things had nothing to do with each other?'],
  light('series:0', ['Qui c\'è un gruppo solo di connessioni, diviso per tipo. Queste barre sono quelle contate davvero.', 'Here is a single group of connections, split by type. These bars are the ones really counted.']),
  light('series:1', ['Queste invece sono quante dovrebbero essere se il gruppo fosse fatto come tutte le altre: stesse proporzioni, e basta.', 'These are how many there should be if the group were made like all the others: the same proportions, and nothing else.']),
  find((c) => foremost(misses(c)), {
    quiet: true,
    text: ['Dove sono più diverse le due barre? Passateci sopra, o toccatele.', 'Where do the two bars differ most? Move over them, or tap them.'],
    after: (c) => against(c, c.found.index),
  }),
  move('expected-row', moved('expected-row'), ['Guardate un altro gruppo: sceglietelo qui sotto.', 'Look at another group: choose it here below.'], {
    after: (c) => {
      const j = largest(misses(c));
      const name = c.data.categories[j];
      const [it, en] = against(c, j);
      return [`Qui la differenza più grande è su «${name}». ${it}`, `Here the largest difference is on "${name}". ${en}`];
    },
  }),
  so(['Le due barre sarebbero alte uguali, in ogni gruppo. Il chi quadrato mette tutte queste differenze in un numero solo: più è grande, più le due cose c\'entrano.', 'The two bars would be equally tall, in every group. The chi-square puts all these differences in a single number: the larger it is, the more the two things have to do with each other.']),
);

// ---------------------------------------------------------------------------
// 1.8 Il test di permutazione
// ---------------------------------------------------------------------------

/** Below this share of the shuffles, chance hardly ever gets there. */
const SELDOM = 0.05;
const shareOf = (c) => (c.data.done ? c.data.reached / c.data.done : 1);
/** How many shuffles look at least as linked as the true data. */
const reached = (c) => {
  const { reached: n, done } = c.data;
  const all = c.F.int(done);
  if (n === 0) return [`Su ${all} rimescolamenti non è successo mai.`, `In ${all} shuffles it never happened.`];
  return n === 1 ? [`Su ${all} rimescolamenti è successo una volta sola.`, `In ${all} shuffles it happened only once.`] : [`Su ${all} rimescolamenti è successo ${c.F.int(n)} volte.`, `In ${all} shuffles it happened ${c.F.int(n)} times.`];
};
const isFar = (c) => c.data.marker === null;
/** The sample that makes a link stand out from chance. */
const PLENTY = 300;
const shuffles = guide(
  ['Il legame è vero, o è solo un caso?', 'Is the link real, or just chance?'],
  look(['Qui si lascia fare al caso. Si rimescolano i tipi fra le connessioni, come un mazzo di carte, e si misura quanto sembrano legati lo stesso: ogni barra conta i rimescolamenti finiti lì.', 'Here chance is left to itself. The types are shuffled among the connections, like a deck of cards, and one measures how linked they look all the same: each bar counts the shuffles that ended there.'], {
    x: ['quanto sembrano legati', 'how linked they look'],
    y: ['quanti rimescolamenti', 'how many shuffles'],
  }),
  find('max', {
    part: 'bars',
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) => [`Il caso, di solito, finisce intorno a ${c.F.sig(middleOf(highest(c)), 2)}. Più su ci arriva sempre più di rado.`, `Chance usually ends up around ${c.F.sig(middleOf(highest(c)), 2)}. Higher up, it gets there less and less often.`],
  }),
  light('marker', ['La linea tratteggiata è il legame misurato sui dati veri, senza rimescolare.', 'The dashed line is the link measured on the true data, without shuffling.'], { when: (c) => !isFar(c) }),
  tell((c) => [`Il legame misurato sui dati veri vale ${c.F.sig(c.data.observed, 2)}: così lontano che sul grafico non ci sta.`, `The link measured on the true data is ${c.F.sig(c.data.observed, 2)}: so far away that it does not fit on the chart.`], { when: isFar }),
  pick(['Il caso, da solo, arriva fin lì?', 'Does chance alone get that far?'], [
    [['Sì, spesso', 'Yes, often'], (c) => shareOf(c) >= SELDOM, reached],
    [['No, quasi mai', 'No, hardly ever'], (c) => shareOf(c) < SELDOM, reached],
  ]),
  move('perm-n', (p) => p['perm-n'] >= PLENTY, (c) => [`Prendete più connessioni: sceglietene almeno ${c.F.int(PLENTY)}.`, `Take more connections: choose at least ${c.F.int(PLENTY)}.`], {
    after: ['Più sono i dati, più un legame vero si allontana da quello che sa fare il caso. Uno finto resterebbe in mezzo alle barre.', 'The more the data, the further a real link moves away from what chance can do. A false one would stay among the bars.'],
  }),
  so(['Se il caso, da solo, non ci arriva quasi mai, è difficile credere che il legame sia solo un caso. Se ci arriva spesso, da questi dati non si può dire.', 'If chance alone hardly ever gets there, it is hard to believe that the link is just chance. If it gets there often, these data cannot tell.']),
);

// ---------------------------------------------------------------------------
// 3.3 Una dipendenza regolabile
// ---------------------------------------------------------------------------

/** The p-values are drawn as powers of ten: the values of the two lines are the exponents. */
const limitOf = (c) => valuesOf(c, 1)[0];
const isSeen = (c) => last(valuesOf(c, 0)) < limitOf(c);
/** From which number of logins on the line never goes back above the limit. */
const settled = (c) => valuesOf(c, 0).reduce((from, v, i) => (v < limitOf(c) ? from : i + 1), 0);
const dependence = guide(
  ['Quanti dati servono per vedere un legame?', 'How much data does it take to see a link?'],
  look(['Lo stesso legame, misurato con sempre più accessi. La linea dice quanto spesso il caso, da solo, farebbe altrettanto: più scende, meno sembra un caso.', 'The same link, measured on more and more logins. The line says how often chance alone would do as much: the lower it goes, the less it looks like chance.'], {
    x: ['quanti accessi', 'how many logins'],
    y: ['quanto spesso lo fa il caso', 'how often chance does it'],
  }),
  light('series:1', (c) => {
    const often = c.F.often(10 ** limitOf(c));
    return [`La linea orizzontale è il limite scelto. Sotto, il caso ci arriverebbe meno di ${often}: allora si dice che il legame c'è.`, `The horizontal line is the chosen limit. Below it, chance would get there less than ${often}: then one says that the link is there.`];
  }),
  sketch('series:0', ['Continuatela voi: aumentando i dati, la linea sale, scende o resta dov\'è?', 'Go on with it yourself: with more data, does the line go up, go down or stay where it is?'], {
    given: 0.25,
    after: (c) => {
      const n = c.F.int(last(c.data.x));
      return isSeen(c)
        ? [`Scende: con ${n} accessi il caso farebbe altrettanto ${c.F.often(10 ** last(valuesOf(c, 0)))}. Il legame è sempre quello, ma con più dati si vede meglio.`, `It goes down: with ${n} logins chance would do as much ${c.F.often(10 ** last(valuesOf(c, 0)))}. The link is still the same, but with more data it shows better.`]
        : [`Non scende davvero, nemmeno con ${n} accessi: qui il legame non si vede.`, `It does not really go down, not even with ${n} logins: here the link does not show.`];
    },
  }),
  find((c) => ({ index: settled(c) }), {
    when: isSeen,
    quiet: true,
    text: ['Trovate il punto da cui in poi la linea resta sempre sotto il limite: passateci sopra, o toccatelo.', 'Find the point from which the line always stays below the limit: move over it, or tap it.'],
    after: (c) => {
      const i = settled(c);
      const n = c.F.int(c.data.x[i]);
      return i === 0
        ? [`È il primo: un legame così forte si vede già con ${n} accessi.`, `It is the first one: a link this strong already shows with ${n} logins.`]
        : [`Da ${n} accessi in poi. Con meno è questione di fortuna: a volte il legame si vede, a volte no.`, `From ${n} logins on. With fewer it is a matter of luck: sometimes the link shows, sometimes it does not.`];
    },
  }),
  move('theta', (p) => p.theta === 0, ['Adesso togliete il legame del tutto: portate θ a 0.', 'Now take the link away completely: bring θ to 0.'], {
    after: ['La linea non scende più, nemmeno con tantissimi dati: adesso non c\'è niente da vedere.', 'The line no longer goes down, not even with lots of data: now there is nothing to see.'],
  }),
  so(['Dipende da quanto è forte: più è debole, più dati servono. Attenzione però, perché con tantissimi dati si vede anche un legame che non conta niente: la sua forza si misura a parte.', 'It depends on how strong it is: the weaker, the more data it takes. Beware, though: with lots of data even a link that does not matter shows, so its strength is measured separately.']),
);

// ---------------------------------------------------------------------------
// 4. Il paradosso di Simpson
// ---------------------------------------------------------------------------

/** The admission rates, the departments first and everybody last: [men, women]. */
const ratesAt = (c, i) => [valuesOf(c, 0)[i], valuesOf(c, 1)[i]];
const departments = (c) => c.data.categories.slice(0, -1);
const everyDepartment = (c) => c.data.categories.length - 1;
/** The departments where women were admitted more than men. */
const womenFirst = (c) => departments(c).map((name, index) => ({ index, gap: ratesAt(c, index)[1] - ratesAt(c, index)[0] })).filter(({ gap }) => gap > 0);
/** Who applied, row 0 the men and row 1 the women, to the given departments or to all. */
const applied = (row, only = hw.UCB.departments.map((name, d) => d)) => only.reduce((sum, d) => sum + hw.ucbTable(d)[row].reduce((a, v) => a + v, 0), 0);
/** The departments where more than half of those who applied were admitted. */
const easyOnes = (c) => departments(c).map((name, d) => d).filter((d) => (ratesAt(c, d)[0] + ratesAt(c, d)[1]) / 2 > 0.5);
const simpson = guide(
  ['Il totale può dire il contrario dei gruppi?', 'Can the total say the opposite of the groups?'],
  look(['Università di Berkeley, 1973. Ogni coppia di barre è un dipartimento, gli uomini e le donne: quanti ne sono stati ammessi, su 100 che avevano fatto domanda.', 'University of Berkeley, 1973. Each pair of bars is a department, men and women: how many were admitted, out of 100 who had applied.'], { y: ['ammessi su 100', 'admitted out of 100'] }),
  find((c) => ({ index: everyDepartment(c) }), {
    quiet: true,
    text: ['L\'ultima coppia mette insieme tutti i dipartimenti: passateci sopra, o toccatela.', 'The last pair puts all the departments together: move over it, or tap it.'],
    after: (c) => {
      const [men, women] = ratesAt(c, everyDepartment(c)).map(c.F.hundred);
      return [`${men} uomini ammessi su 100, e solo ${women} donne su 100. Sembra che le donne siano state sfavorite.`, `${men} men admitted out of 100, and only ${women} women out of 100. It looks as if women were treated unfairly.`];
    },
  }),
  find(womenFirst, {
    quiet: true,
    text: ['Adesso trovate un dipartimento dove le donne sono state ammesse più degli uomini.', 'Now find a department where women were admitted more than men.'],
    after: (c) => [`Succede in ${c.F.int(womenFirst(c).length)} dipartimenti su ${c.F.int(departments(c).length)}, e negli altri la differenza è piccola.`, `It happens in ${c.F.int(womenFirst(c).length)} departments out of ${c.F.int(departments(c).length)}, and in the others the difference is small.`],
  }),
  pick(['Allora perché il totale dice il contrario?', 'Then why does the total say the opposite?'], [
    [
      ['Molte donne avevano scelto i dipartimenti più difficili', 'Many women had chosen the harder departments'],
      true,
      (c) => {
        const easy = easyOnes(c);
        const [men, women] = [0, 1].map((row) => c.F.int((100 * applied(row, easy)) / applied(row)));
        return [`Nei ${c.F.int(easy.length)} dipartimenti più facili avevano fatto domanda ${men} uomini su 100, e solo ${women} donne su 100.`, `${men} men out of 100 had applied to the ${c.F.int(easy.length)} easiest departments, and only ${women} women out of 100.`];
      },
    ],
    [['Qualcuno ha sbagliato i conti', 'Somebody got the sums wrong'], false, ['I conti sono giusti, sia nei gruppi sia nel totale. È che molte donne avevano scelto i dipartimenti dove si entrava di meno.', 'The sums are right, in the groups and in the total. It is that many women had chosen the departments where fewer got in.']],
    [
      ['Avevano fatto domanda più donne che uomini', 'More women than men had applied'],
      false,
      (c) => [`Erano di meno: ${c.F.int(applied(1))} contro ${c.F.int(applied(0))}. Conta dove avevano fatto domanda: spesso nei dipartimenti dove si entrava di meno.`, `They were fewer: ${c.F.int(applied(1))} against ${c.F.int(applied(0))}. What counts is where they had applied: often to the departments where fewer got in.`],
    ],
  ]),
  so(['Sì, e si chiama paradosso di Simpson: mettendo insieme gruppi diversi, la risposta può ribaltarsi. Prima di credere a un totale, guardate di che cosa è fatto.', 'Yes, and it is called Simpson\'s paradox: putting different groups together can turn the answer around. Before believing a total, look at what it is made of.']),
);

/** The guides by the name of their chart. */
const GUIDES = Object.freeze({
  'frequencies/profiles': profiles,
  'expected/bars': expected,
  'tryPermutation/hist': shuffles,
  'tryDependence/pvalues': dependence,
  'simpson/rates': simpson,
});

return { GUIDES };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw6/texts.js
// I testi dell'Homework #6 in italiano e in inglese, per la pagina del sito
// e per il programma scaricabile: le due versioni dicono le stesse cose con
// le stesse parole. Ogni numero arriva dagli argomenti (le tabelle e i test
// calcolati sui dati) o dalle costanti della libreria: nessuna frase
// contiene un risultato scritto a mano.
const { DATA_SOURCE, DEPENDENCE_SIZES, RARE_SHARE, SERVICE_GROUPS, SIGNIFICANCE, UCB } = Homework6;
const { pParts } = view$;

/**
 * The assignment as the professor wrote it, block by block. The only
 * change: none (the double space of the title disappears on screen anyway).
 */
const originalAssignment = () => [
  { type: 'title', text: 'Homework  (Statistical Independence)' },
  { type: 'p', text: 'Given any bivariate dataset (X, F), Programmatically construct the contingency table and calculate conditional and marginal frequencies.' },
  { type: 'p', text: 'Compute the expected frequencies under the assumption of independence. Calculate the Chi-square statistic (OPTIONAL: also the p-value).' },
  {
    type: 'p',
    text: 'Recall the theoretical concepts of independence in statistics and probability. Interpret the results to determine whether the two variables are statistically independent or dependent. Briefly discuss the conclusions, distinguishing statistical association from causality.',
  },
];

/** Number formatting of one language: decimal and thousands separators, the "not available" marker, the multiplication sign. */
function formatters(decimal, thousands, na, times) {
  const local = (s) => (decimal === '.' ? s : s.replace('.', decimal));
  const missing = (v) => v === null || v === undefined || Number.isNaN(v);
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  const num = (v, digits = 3) => {
    if (missing(v)) return na;
    if (v === Infinity) return '∞';
    if (v === -Infinity) return '-∞';
    const [whole, part] = Math.abs(v).toFixed(digits).split('.');
    const negative = v < 0 && Math.abs(v) >= 0.5 * 10 ** -digits;
    return `${negative ? '-' : ''}${group(whole)}${part ? `${decimal}${part}` : ''}`;
  };
  const sci = (v, digits = 2) => {
    if (missing(v)) return na;
    if (v === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(v)));
    let m = v / 10 ** e;
    let exp = e;
    if (Number(Math.abs(m).toFixed(digits)) >= 10) {
      m /= 10;
      exp += 1;
    }
    return `${local(m.toFixed(digits))} ${times} 10^${exp}`;
  };
  return {
    decimal,
    na,
    int: (v) => (missing(v) ? na : `${v < 0 ? '-' : ''}${group(String(Math.round(Math.abs(Number(v)))))}`),
    num,
    sci,
    pct: (v, digits = 1) => (missing(v) ? na : `${local((100 * v).toFixed(digits))}%`),
    // a p-value: four decimals down to 0.001, then a power of ten, also below 10^-300 where p itself is 0
    p: (p, log10p = Math.log10(p)) => {
      if (missing(p) && missing(log10p)) return na;
      if (p >= 0.001) return local(p.toFixed(4));
      const { m, e } = pParts(p, log10p);
      return `${local(m.toFixed(2))} ${times} 10^${e}`;
    },
    plain: (v) => (missing(v) ? na : local(String(v))),
  };
}

/** A list in words: a, b and c. */
const listOf = (items, and) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`);

/** The degrees of freedom in words: 1 grado, 8 gradi; 1 degree, 8 degrees. */
const gradi = (df) => `${df} ${df === 1 ? 'grado' : 'gradi'} di libertà`;
const degrees = (df) => `${df} ${df === 1 ? 'degree' : 'degrees'} of freedom`;

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const IT = formatters(',', '.', 'n/d', '×');

const effectIt = { negligible: 'trascurabile', small: 'piccola', medium: 'media', large: 'grande' };

// "al 5%" with the article the number wants: all'1%, allo 0,1%
const atLevelIt = (alpha) => ({ 0.1: 'Al 10%', 0.05: 'Al 5%', 0.01: 'All’1%', 0.001: 'Allo 0,1%' })[alpha] || `Al livello ${IT.plain(alpha)}`;

const it = {
  fmt: IT,
  effects: effectIt,
  ui: {
    index: 'Indice',
    indexTitle: 'Indice dell’homework',
    close: 'Chiudi',
    backToTop: 'Torna su',
    computing: 'Calcolo in corso...',
    language: 'Lingua',
    error: (message) => `Il calcolo non è riuscito: ${message}`,
    total: 'Totale',
  },
  names: {
    variables: { protocol: 'protocollo', service: 'servizio', flag: 'flag', class: 'classe', outcome: 'esito' },
    classes: { normal: 'normale', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    outcomes: { normal: 'normale', attack: 'attacco' },
    others: 'altri',
    otherServices: 'altri servizi',
    all: 'tutte',
    department: 'Dip.',
    allDepartments: 'Tutti',
  },
  sections: {
    assignment: '0. La consegna',
    task: '1. TASK: la tabella di contingenza di un dataset di sicurezza',
    dataset: '1.1 Il dataset: 22.544 connessioni di NSL-KDD',
    table: '1.2 La tabella di contingenza',
    frequencies: '1.3 Frequenze marginali e condizionate',
    expected: '1.4 Le frequenze attese se X e F fossero indipendenti',
    chi2: '1.5 La statistica chi quadrato e il p-value',
    tryTable: 'Prova: la vostra tabella',
    gtest: '1.6 Il test G',
    small: '1.7 Tabelle piccole: la regola del 5, Fisher e Yates',
    permutation: '1.8 Il test di permutazione',
    tryPermutation: 'Prova: rimescolare F',
    checks: '1.9 Verifiche',
    theory: '2. L’indipendenza in probabilità e in statistica',
    interpretation: '3. Indipendenti o dipendenti? L’interpretazione',
    decision: '3.1 La decisione',
    residuals: '3.2 Quali celle: i residui standardizzati',
    strength: '3.3 Quanto è forte: la V di Cramér',
    tryDependence: 'Prova: una dipendenza regolabile',
    pairs: '3.4 Tutte le coppie di variabili',
    causality: '4. Associazione non è causalità',
    simpson: '4.1 Il paradosso di Simpson: Berkeley, 1973',
    trySimpson: 'Prova: dividere per dipartimento',
    security: '4.2 Nei dati di sicurezza',
    tests: '5. Riepilogo dei test statistici',
    history: '6. Contesto storico',
    conclusion: '7. Conclusioni',
  },
  assignment: {
    intro: [
      'La consegna chiede di partire da un dataset bivariato (X, F) qualsiasi e di costruirne via codice la tabella di contingenza, con le frequenze marginali e condizionate; poi di calcolare le frequenze attese se X e F fossero indipendenti e la statistica chi quadrato, con il suo p-value (facoltativo). Chiede infine di richiamare i concetti di indipendenza in probabilità e in statistica, di interpretare i risultati per dire se le due variabili sono indipendenti o dipendenti e di discutere brevemente le conclusioni, distinguendo l’associazione statistica dalla causalità.',
      'La pagina segue quest’ordine. La sezione 1 lavora su dati veri di sicurezza informatica, le 22.544 connessioni di rete del test set di NSL-KDD: si scelgono X e F fra cinque variabili, e la tabella (1.2), le frequenze marginali e condizionate (1.3), le attese (1.4), il χ² e il p-value (1.5) si ricalcolano dai record. Accanto ci sono il test G (1.6), i rimedi per le tabelle piccole (1.7), il test di permutazione, che arriva al p-value senza formule (1.8), e le verifiche dei calcoli (1.9). La sezione 2 richiama la teoria, la 3 interpreta i risultati, la 4 separa l’associazione dalla causalità con un caso reale, le ammissioni a Berkeley del 1973. Seguono il riepilogo dei test, il contesto storico e le conclusioni.',
      'Quattro riquadri «Prova» lasciano mettere le mani sui numeri: una tabella da scrivere o incollare, il rimescolamento di F, una dipendenza da regolare con un cursore e il paradosso di Simpson diviso per dipartimento. Tutti i numeri sono calcolati nel browser, e il programma scaricabile stampa gli stessi. Anche i grafici si muovono: si ingrandiscono (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera), e in quello della dipendenza il livello α si trascina e la curva si disegna al crescere di n.',
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Com’è stato assegnato, in inglese.',
  },
  task: {
    intro: [
      'Il dataset è il test set di NSL-KDD, la versione ripulita dei dati della KDD Cup 1999 preparata dal Canadian Institute for Cybersecurity (Tavallaee e altri, 2009): 22.544 connessioni TCP/IP osservate in una rete simulata, ognuna con 41 caratteristiche e un’etichetta, «normal» o il nome dell’attacco. È il dataset classico su cui si allenano e si confrontano i sistemi di rilevamento delle intrusioni, ed è pieno di variabili categoriali: il caso per cui è nato il test del χ².',
      `La pagina ne usa cinque: il protocollo (TCP, UDP, ICMP), il servizio (i ${SERVICE_GROUPS} più frequenti, gli altri insieme), il flag con cui la connessione si è chiusa, la classe (normale, DoS, Probe, R2L, U2R) e l’esito (normale o attacco). La domanda pratica è quella di chi scrive le regole di un IDS: il protocollo dice qualcosa sul tipo di attacco? Se X e F fossero indipendenti, conoscere l’uno non aiuterebbe a prevedere l’altro.`,
    ],
  },
  dataset: {
    intro: `Si scelgono le due variabili: X sulle righe della tabella, F sulle colonne. All’apertura X è il protocollo e F la classe; ogni scelta ricalcola la sezione 1 e l’interpretazione della 3. «Accorpa i livelli rari» unisce i livelli di una variabile con meno del ${IT.pct(RARE_SHARE, 0)} dei record, quando sono almeno due: è il rimedio classico quando alcune frequenze attese sono troppo piccole (sezione 1.7).`,
    xLabel: 'X (righe)',
    fLabel: 'F (colonne)',
    levelsLabel: 'Livelli',
    mergeLabel: 'Accorpa i livelli rari',
    sampleTitle: 'Le prime otto connessioni del file, con le colonne che la pagina usa',
    sampleCols: { n: '#', protocol: 'Protocollo', service: 'Servizio', flag: 'Flag', label: 'Etichetta', class: 'Classe' },
    categoriesTitle: 'Le 38 etichette del test set e la loro classe',
    categoriesIntro: 'Per i 22 attacchi del training la classe è quella del file training_attack_types della KDD Cup 1999; per gli attacchi che ha solo il test set è quella del database degli attacchi della valutazione DARPA del 1999 (MIT Lincoln Laboratory), da cui vengono; snmpgetattack, snmpguess, worm e sqlattack non sono in nessuno dei due e prendono la classe più comune in letteratura. L’unico caso conteso è httptunnel: alcune tabelle lo mettono fra gli U2R, il Lincoln Laboratory fra gli R2L, e la pagina segue il Lincoln Laboratory.',
    categoryCols: { label: 'Etichetta', count: 'Record', category: 'Classe', source: 'Fonte della classe' },
    sources: { data: 'dato', kdd99: 'KDD Cup 1999', ll99: 'Lincoln Lab 1999', literature: 'letteratura' },
    flagsTitle: 'Che cosa dicono i flag (gli stati della connessione di Bro, da cui vengono)',
    flags: {
      SF: 'aperta e chiusa normalmente',
      REJ: 'tentativo rifiutato (al SYN risponde un RST)',
      S0: 'tentativo senza risposta: tipico di un SYN flood o di una scansione',
      RSTO: 'stabilita, poi interrotta con un RST da chi l’ha aperta',
      RSTR: 'stabilita, poi interrotta con un RST dal destinatario',
      S3: 'stabilita, chiusura tentata dal destinatario senza risposta',
      SH: 'SYN e poi FIN senza SYN-ACK: connessione aperta a metà, da scansione',
      S1: 'stabilita e mai chiusa',
      S2: 'stabilita, chiusura tentata da chi l’ha aperta senza risposta',
      OTH: 'nessun SYN visto, solo traffico a metà strada',
      RSTOS0: 'SYN seguito da un RST di chi l’ha aperta, senza SYN-ACK',
    },
    citation: `Dati: ${DATA_SOURCE.dataset}, ${IT.int(DATA_SOURCE.records)} record. Licenza: «You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below.» Articolo: ${DATA_SOURCE.paper}.`,
    datasetLink: 'La pagina del dataset (UNB)',
    paperLink: 'L’articolo (IEEE)',
  },
  table: {
    intro: 'La tabella si costruisce leggendo i record una volta: ogni connessione aggiunge 1 alla cella della sua modalità di X e della sua modalità di F. Le somme di riga e di colonna, i margini, contano le connessioni di ogni modalità; il totale in basso a destra è N.',
    formulas: 'n_ij = numero di record con X = x_i e F = f_j\nn_i. = Σ_j n_ij      n_.j = Σ_i n_ij      N = Σ_i Σ_j n_ij',
    title: (x, f) => `X = ${x} (righe), F = ${f} (colonne): numero di connessioni`,
    empty: (cells) => `Ci sono celle vuote: ${cells}. Già questo dice qualcosa sul legame fra le due variabili.`,
  },
  frequencies: {
    intro: 'Le frequenze marginali sono i margini divisi per N: la distribuzione di X da sola e quella di F da sola. Le condizionate dividono ogni cella per il totale della sua riga, cioè danno la distribuzione di F dentro una modalità di X (i profili di riga); oppure per il totale della sua colonna, la distribuzione di X dentro una modalità di F (i profili di colonna).',
    formulas: 'marginali:     f(x_i) = n_i. / N         f(f_j) = n_.j / N\ncondizionate:  f(f_j | x_i) = n_ij / n_i.   f(x_i | f_j) = n_ij / n_.j',
    marginalTitle: (v) => `La marginale di ${v}`,
    marginalCols: { level: 'Modalità', count: 'Record', share: 'Frequenza' },
    profileLabel: 'Condizionate',
    profiles: { rows: 'di F dato X (profili di riga)', cols: 'di X dato F (profili di colonna)' },
    rowsTitle: 'La distribuzione di F dentro ogni modalità di X (profili di riga), e in fondo la marginale di F',
    colsTitle: 'La distribuzione di X dentro ogni modalità di F (profili di colonna), e a destra la marginale di X',
    chartTitle: 'La distribuzione di F dentro ogni modalità di X, e in fondo quella di tutte le connessioni (la marginale)',
    after: (g) => `Se X e F fossero indipendenti, tutte le barre sarebbero uguali all’ultima, a meno del rumore del campione. Qui no: fra le connessioni con ${g.x} quelle con ${g.f} sono il ${IT.pct(g.share)}, contro il ${IT.pct(g.marginal)} di tutte. È la dipendenza, vista prima di qualunque test.`,
  },
  expected: {
    intro: 'Se X e F fossero indipendenti, la probabilità di una cella sarebbe il prodotto delle marginali, P(X = x_i, F = f_j) = P(X = x_i) P(F = f_j). Su N record la cella attesa è quindi N (n_i./N)(n_.j/N) = n_i. n_.j / N: la frazione n_.j/N della modalità f_j applicata alle n_i. connessioni della riga.',
    formulas: 'E_ij = n_i. × n_.j / N',
    tableTitle: 'Le frequenze attese sotto indipendenza',
    note: 'Le attese hanno gli stessi margini dei dati: cambia solo il modo in cui i totali si distribuiscono nelle celle.',
    chooseLabel: 'Modalità di X da confrontare',
    chartTitle: (x) => `Osservate e attese per X = ${x}`,
    cols: { level: 'F', observed: 'Osservate', expected: 'Attese', difference: 'O - E' },
    after: (c) => `La cella più lontana dall’indipendenza (quella con il residuo più grande, sezione 3.2) è ${c.x} con ${c.f}: si osservano ${IT.int(c.o)} connessioni contro ${IT.num(c.e, 1)} attese, ${c.o > c.e ? `${IT.num(c.o / c.e, 1)} volte tante` : `il ${IT.pct(1 - c.o / c.e, 0)} in meno`}. Il grafico si apre sulla sua riga.`,
  },
  chi2: {
    intro: 'Il χ² di Pearson misura quanto le osservate si allontanano dalle attese, cella per cella, in unità della grandezza delle attese stesse: (O - E)² / E. Sommato sulle celle vale 0 solo se la tabella è esattamente quella dell’indipendenza. Se X e F sono indipendenti, al crescere di N la sua legge si avvicina a quella di un χ² con (r - 1)(c - 1) gradi di libertà: tante sono le celle libere una volta fissati i margini.',
    formulas: 'χ² = Σ_i Σ_j (n_ij - E_ij)² / E_ij\ngradi di libertà = (r - 1)(c - 1)\np-value = P(χ²(gl) ≥ χ² osservato)',
    contributionsTitle: 'Il contributo di ogni cella al χ²',
    result: (s) => `χ² = ${IT.num(s.chi2, 3)} con ${gradi(s.df)}, p-value ≈ ${IT.p(s.p, s.log10p)}.`,
    decision: (s) =>
      s.p < SIGNIFICANCE
        ? `Con α = ${IT.num(SIGNIFICANCE, 2)} il valore critico è ${IT.num(s.critical, 2)}: il χ² osservato lo supera ${IT.num(s.chi2 / s.critical, 0)} volte, e l’ipotesi d’indipendenza è rifiutata.`
        : `Con α = ${IT.num(SIGNIFICANCE, 2)} il valore critico è ${IT.num(s.critical, 2)}: il χ² osservato resta sotto, e l’ipotesi d’indipendenza non è rifiutata.`,
    after: 'Un p-value così piccolo non è un errore di calcolo: con decine di migliaia di record anche una dipendenza modesta lascia un segno enorme. Il numero in virgola mobile va in underflow sotto 10^-308, e già SciPy restituisce 0; la pagina tiene separato il logaritmo del p-value (la funzione gamma incompleta con la frazione continua di Lentz), così il numero resta leggibile, e le verifiche lo confrontano con mpmath a 50 cifre.',
    notTestable: 'Una variabile ha una sola modalità con record: non c’è niente da confrontare, e il test non si può fare.',
  },
  tryTable: {
    intro: 'Scrivete i conteggi nelle celle, oppure incollate due colonne di dati, un record per riga (x,f): la tabella, le attese, il χ² con il p-value, il G e la V di Cramér si aggiornano a ogni tasto. All’apertura c’è un piccolo esercizio di phishing: 40 dipendenti, chi ha seguito la formazione e chi no, e chi ha cliccato il link della mail di prova e chi l’ha segnalata. Con una tabella 2 × 2 compaiono anche il test esatto di Fisher e la correzione di Yates (sezione 1.7).',
    modeLabel: 'Dati',
    modes: { grid: 'Celle', pairs: 'Record (x,f)' },
    exampleNames: { x: ['formati', 'non formati'], f: ['cliccato', 'segnalato'] },
    xName: 'Formazione',
    fName: 'Mail di prova',
    examplePairs: ['notte,bloccato', 'notte,bloccato', 'notte,riuscito', 'giorno,riuscito', 'giorno,riuscito', 'giorno,riuscito', 'giorno,fallito', 'giorno,riuscito', 'sera,fallito', 'sera,riuscito', 'sera,fallito', 'giorno,riuscito'].join('\n'),
    addRow: 'Aggiungi riga',
    addCol: 'Aggiungi colonna',
    removeRow: 'Togli riga',
    removeCol: 'Togli colonna',
    reset: 'Ripristina l’esempio',
    cellLabel: (x, f) => `Conteggio per ${x} e ${f}`,
    rowName: (i) => `riga ${i + 1}`,
    colName: (j) => `colonna ${j + 1}`,
    pairsLabel: 'Un record per riga: modalità di X, virgola, modalità di F',
    headerLabel: 'La prima riga contiene i nomi delle colonne',
    errors: {
      empty: 'Non ci sono record.',
      tooMany: 'Al massimo 100.000 record.',
      line: (n, text) => `La riga ${n} («${text}») non ha due valori separati da una virgola.`,
      levels: 'Al massimo 12 modalità per variabile.',
      oneLevel: 'Servono almeno due modalità per X e due per F.',
      cell: 'Ogni cella è un intero da 0 a 1.000.000.',
      zero: 'La tabella è vuota.',
    },
    records: (n) => `${IT.int(n)} record letti.`,
    result: (s) => `χ² = ${IT.num(s.chi2, 3)} con ${gradi(s.df)}, p ≈ ${IT.p(s.p, s.log10p)}; G = ${IT.num(s.G, 3)}, p ≈ ${IT.p(s.gP, s.gLog10p)}; V di Cramér = ${IT.num(s.V, 3)} (associazione ${effectIt[s.effect]}).`,
    verdict: (s) => (s.p < SIGNIFICANCE ? 'Al 5% l’indipendenza è rifiutata.' : 'Al 5% l’indipendenza non è rifiutata: i dati sono compatibili con l’indipendenza (che non per questo è dimostrata).'),
    small: (s) => `Attenzione: ${s.small.below5} celle su ${s.small.cells} hanno attesa sotto 5${s.small.below1 ? `, ${s.small.below1} sotto 1` : ''}; l’approssimazione χ² non è affidabile (regola di Cochran).`,
    twoByTwo: (s) => `2 × 2: con la correzione di Yates χ² = ${IT.num(s.yates.chi2, 3)}, p ≈ ${IT.p(s.yates.p, s.yates.log10p)}; test esatto di Fisher p = ${IT.p(s.fisher.p)}; odds ratio ${IT.num(s.fisher.oddsRatio, 3)}.`,
  },
  gtest: {
    intro: 'Il test G confronta le stesse osservate e attese con il logaritmo del loro rapporto invece che con il quadrato della differenza: è il rapporto di verosimiglianza fra il modello con le celle libere e quello dell’indipendenza. Per il teorema di Wilks (1938), sotto indipendenza ha la stessa legge asintotica del χ², con gli stessi gradi di libertà.',
    formulas: 'G = 2 Σ_i Σ_j n_ij ln(n_ij / E_ij)        (le celle vuote contano 0)',
    result: (s) => `G = ${IT.num(s.G, 3)}, p ≈ ${IT.p(s.gP, s.gLog10p)}: ${s.gP < SIGNIFICANCE ? 'l’indipendenza è rifiutata anche così' : 'anche così l’indipendenza non è rifiutata'}.`,
    compare: (s) => `I due test misurano la stessa distanza in due modi: qui G è ${IT.num(s.G / s.chi2, 2)} volte il χ². Quando le attese sono grandi e le osservate vicine il rapporto si avvicina a 1; si allontana quando ci sono celle vuote o molto lontane dalle attese, che il quadrato del χ² e il logaritmo del G pesano in modo diverso.`,
  },
  small: {
    intro: 'L’approssimazione χ² vale per attese grandi. La regola pratica di Cochran (1954): nessuna cella con attesa sotto 1 e al più il 20% sotto 5. Quando non vale ci sono tre rimedi: accorpare i livelli rari (il pulsante della sezione 1.1), usare un test esatto, o far dare il p-value a una simulazione (sezione 1.8).',
    rule: (s) => `Nella tabella scelta ${s.small.below5} celle su ${s.small.cells} hanno attesa sotto 5 e ${s.small.below1} sotto 1 (la più piccola vale ${IT.num(s.small.minExpected, 2)}): la regola è ${s.small.cochran ? 'rispettata' : 'violata, e il p-value della formula va preso con cautela'}.`,
    exactIntro: 'Per una tabella 2 × 2 il test esatto di Fisher calcola il p-value senza approssimazioni: con i margini fissati la cella in alto a sinistra segue una legge ipergeometrica, e si sommano le probabilità delle tabelle non più probabili di quella osservata. Yates (1934) propone invece di correggere il χ² togliendo 1/2 a ogni |O - E|, perché una variabile discreta approssimata con una continua tende a esagerare. Qui un campione di poche connessioni estratte a caso dal dataset: TCP o no, normale o attacco.',
    sizeLabel: 'Connessioni nel campione',
    newSample: 'Altro campione',
    tableTitle: (n) => `${n} connessioni estratte a caso: TCP o no, normale o attacco`,
    rows: ['TCP', 'UDP o ICMP'],
    result: (s) => `χ² senza correzione ${IT.num(s.chi2, 3)}, p ≈ ${IT.p(s.p, s.log10p)}; con Yates ${IT.num(s.yates.chi2, 3)}, p ≈ ${IT.p(s.yates.p, s.yates.log10p)}; Fisher esatto p = ${IT.p(s.fisher.p)}.`,
    cochran: (s) => (s.small.cochran ? 'Qui le attese rispettano la regola di Cochran.' : `Qui ${s.small.below5} celle su 4 hanno attesa sotto 5: la formula χ² non è affidabile, e Fisher è il test da guardare.`),
    after: 'Con pochi record i tre p-value possono dire cose diverse: il χ² senza correzione è il più ottimista, Yates il più prudente, Fisher è esatto ma, essendo discreto, spesso un po’ conservativo. Con l’ultimo pulsante si cambia campione: il verdetto oscilla, come deve con pochi dati.',
  },
  permutation: {
    intro: [
      'Il test di permutazione arriva al p-value senza la legge del χ². Se X e F sono indipendenti, mescolare a caso i valori di F fra i record non cambia nulla di sostanziale: i margini restano gli stessi, sparisce solo un eventuale legame. Si rimescola molte volte, ogni volta si calcola il χ², e si conta quanto spesso il caso produce un valore grande almeno quanto quello osservato: (1 + conteggio)/(B + 1) è il p-value.',
      'Sul dataset intero il χ² osservato è così grande che nessun rimescolamento ci arriva vicino. Il riquadro lavora quindi su un campione di poche connessioni estratte a caso, con la stessa coppia X, F della sezione 1.1: lì la risposta non è scontata, e si vede la distribuzione nascere.',
    ],
    formulas: 'p ≈ (1 + #{rimescolamenti con χ² ≥ χ² osservato}) / (B + 1)',
  },
  tryPermutation: {
    intro: 'Scegliete quante connessioni estrarre e quante volte rimescolare, poi premete il pulsante: l’istogramma dei χ² dei rimescolamenti cresce e si posa sulla densità del χ² con gli stessi gradi di libertà, e la linea tratteggiata segna il χ² osservato.',
    sizeLabel: 'Connessioni estratte',
    countLabel: 'Rimescolamenti',
    run: 'Rimescola',
    again: 'Altro campione',
    running: (done, B) => `Rimescolamenti: ${IT.int(done)} su ${IT.int(B)}...`,
    chartTitle: (n, df) => `I χ² di F rimescolato su ${n} connessioni, contro la densità del χ² con ${gradi(df)}`,
    result: (r) => `Su ${IT.int(r.n)} connessioni il χ² osservato è ${IT.num(r.observed, 3)}: ${IT.int(r.exceed)} rimescolamenti su ${IT.int(r.B)} arrivano almeno lì, p ≈ ${IT.p(r.pPerm)}. La formula del χ² dice p ≈ ${IT.p(r.p)}.`,
    agreement: (r) => (Math.abs(Math.log10(Math.max(r.pPerm, 1e-12)) - Math.log10(Math.max(r.p, 1e-12))) < 0.5 ? 'Le due strade danno quasi lo stesso numero: qui l’approssimazione χ² funziona.' : 'Le due strade danno numeri diversi: con celle attese così piccole la formula non è affidabile, e il rimescolamento è il p-value da credere.'),
    beyond: (v) => `Il χ² osservato (${IT.num(v, 1)}) è fuori dal grafico, molto a destra: nessun rimescolamento ci arriva vicino.`,
    cochran: (s) => (s.small.cochran ? '' : `(In questo campione la regola di Cochran non vale: ${s.small.below5} celle su ${s.small.cells} hanno attesa sotto 5.)`),
  },
  checks: {
    intro: 'Ogni numero della pagina è controllato contro un riferimento indipendente: i conteggi contro una lettura del file originale in Python, le tabelle e i test contro SciPy 1.17.1 e NumPy, i p-value troppo piccoli per SciPy (che va in underflow anche nei logaritmi) contro mpmath a 50 cifre, il test di Cochran-Mantel-Haenszel su Berkeley contro R e un calcolo esatto con le frazioni, i generatori contro il loro codice C di riferimento.',
    summary: (ok, total) => `${ok} verifiche superate su ${total}`,
    details: (n) => `Le ${n} verifiche, una per una`,
    cols: { check: 'Verifica', expected: 'Atteso', actual: 'Ottenuto', result: 'Esito' },
    groups: { data: 'I dati', tables: 'Tabelle, statistiche e residui', tests: 'La legge del χ²', small: 'Tabelle piccole', simpson: 'Berkeley', generator: 'Il generatore' },
    ok: 'superata',
    failed: 'fallita',
  },
  theory: {
    paras: [
      'In probabilità due eventi A e B sono indipendenti se P(A ∩ B) = P(A) P(B), cioè, quando P(B) > 0, se P(A | B) = P(A): sapere che B è avvenuto non cambia la probabilità di A. Due variabili discrete X e F sono indipendenti se questo vale per tutte le coppie di valori: la distribuzione congiunta è il prodotto delle marginali, e ogni distribuzione di F condizionata a un valore di X è uguale alla marginale di F. È la versione in formule delle barre tutte uguali della sezione 1.3.',
    ],
    formulas: 'A, B indipendenti:   P(A ∩ B) = P(A) P(B)   ⇔   P(A | B) = P(A)   (se P(B) > 0)\nX, F indipendenti:   P(X = x, F = f) = P(X = x) P(F = f)   per ogni x, f\n                ⇔   P(F = f | X = x) = P(F = f)   per ogni x con P(X = x) > 0',
    after: [
      'In statistica le probabilità non si conoscono: si stimano con le frequenze, e anche se X e F sono davvero indipendenti la tabella osservata non è mai esattamente il prodotto dei margini, per il solo rumore del campione. La domanda diventa un test d’ipotesi: H0 «X e F sono indipendenti» contro H1 «non lo sono». Il χ² misura la distanza fra le frequenze osservate e quelle che H0 prevede; la sua legge sotto H0, asintotica per N grande, dice quanto una distanza così sia plausibile per caso.',
      'Perché (r - 1)(c - 1) gradi di libertà: le celle sono r × c, ma i margini sono fissati dai dati; scelte le celle delle prime r - 1 righe e c - 1 colonne, le altre sono obbligate. Pearson nel 1900 contava r c - 1 gradi; Fisher nel 1922 mostrò che stimare i margini ne toglie (r - 1) + (c - 1).',
      'Tre cose che l’indipendenza non è. Non è l’incompatibilità: due eventi incompatibili con probabilità positive sono anzi dipendenti, perché se uno avviene l’altro è escluso (una connessione non può essere insieme DoS e normale). Non è la correlazione nulla: per variabili numeriche l’indipendenza implica covarianza zero ma non il contrario, e per variabili categoriali una correlazione non è nemmeno definita, mentre il χ² coglie qualunque forma di dipendenza. E non passa da due a tre variabili: X e F possono essere indipendenti prese da sole e dipendenti dentro ogni livello di una terza Z, o il contrario, come mostra la sezione 4.',
    ],
  },
  interpretation: {
    intro: 'La sezione 1 ha calcolato; qui si legge. Tre domande, nell’ordine in cui se le pone chi analizza un log: c’è dipendenza? dove? quanto è forte?',
  },
  decision: {
    paras: (s, pair) => [
      s.p < SIGNIFICANCE
        ? `Per X = ${pair.x} e F = ${pair.f} il χ² vale ${IT.num(s.chi2, 2)} con ${gradi(s.df)} e il p-value è circa ${IT.p(s.p, s.log10p)}: con α = ${IT.num(SIGNIFICANCE, 2)} l’ipotesi d’indipendenza è rifiutata, e ${pair.x} e ${pair.f} sono statisticamente dipendenti. Il test G dice lo stesso.`
        : `Per X = ${pair.x} e F = ${pair.f} il χ² vale ${IT.num(s.chi2, 2)} con ${gradi(s.df)} e il p-value è ${IT.p(s.p, s.log10p)}: con α = ${IT.num(SIGNIFICANCE, 2)} l’indipendenza non è rifiutata. Non è una prova d’indipendenza: dice solo che questi dati non bastano a escluderla.`,
      `«Statisticamente» è la parola che conta. Con N = ${IT.int(s.N)} il test vede anche dipendenze piccole, e il p-value misura quanto siamo sicuri che una dipendenza ci sia, non quanto sia grande. Per il dove servono i residui (3.2), per il quanto la V di Cramér (3.3).`,
    ],
  },
  residuals: {
    intro: 'Il residuo standardizzato di una cella (aggiustato, Haberman 1973) è la differenza fra osservata e attesa divisa per la sua deviazione standard sotto indipendenza. Se X e F sono indipendenti si comporta come una normale standard: oltre ±1,96 la cella si discosta dall’indipendenza al 5%, oltre ±2,58 all’1%, oltre ±3,29 allo 0,1%. Il colore lo dice: rosso, più connessioni dell’atteso; blu, meno.',
    formulas: 'r_ij = (n_ij - E_ij) / √(E_ij (1 - n_i./N)(1 - n_.j/N))',
    title: 'I residui standardizzati di ogni cella',
    scale: 'Colori: oltre ±1,96 (5%), ±2,58 (1%) e ±3,29 (0,1%); rosso sopra l’atteso, blu sotto.',
    after: (c, names) => {
      const cell = (x) => `${names.x[x.i]} con ${names.f[x.j]} (${IT.num(x.z, 1)})`;
      const parts = [];
      if (c.above.length) parts.push(`Le celle più sopra l’atteso: ${listOf(c.above.map(cell), 'e')}.`);
      if (c.below.length) parts.push(`Le più sotto: ${listOf(c.below.map(cell), 'e')}.`);
      parts.push(`${c.significant} celle su ${c.total} si discostano dall’indipendenza al 5%.`);
      return parts.join(' ');
    },
    protocolClass: (f) =>
      `Il perché sta nei meccanismi degli attacchi. Le DoS su ICMP sono smurf e pod (${IT.int(f.smurf.icmp + f.pod.icmp)} connessioni, tutte ICMP); le Probe su ICMP sono soprattutto ipsweep e saint (${IT.int(f.ipsweep.icmp + f.saint.icmp)}); le R2L su UDP sono richieste SNMP, snmpguess e snmpgetattack (${IT.int(f.snmpguess.udp + f.snmpgetattack.udp)}); e neptune, il SYN flood più numeroso del dataset (${IT.int(f.neptune.tcp)} connessioni), è tutto TCP. Il protocollo non decide l’attacco: è l’attacco che, per come è fatto, sceglie il protocollo.`,
  },
  strength: {
    intro: 'Il χ² cresce con N: raddoppiando i dati con le stesse proporzioni raddoppia anche lui, e il p-value crolla. Per misurare quanto è forte la dipendenza, indipendentemente da N, Cramér (1946) divide il χ² per il suo massimo possibile, N (min(r, c) - 1): la V va da 0 (indipendenza) a 1 (una variabile determina l’altra). Moltiplicata per √(min(r, c) - 1) diventa la w di Cohen, per cui 0,1, 0,3 e 0,5 sono le soglie convenzionali di un effetto piccolo, medio e grande.',
    formulas: 'V = √(χ² / (N (min(r, c) - 1)))          w = V √(min(r, c) - 1)',
    result: (s, pair) => `Per ${pair.x} e ${pair.f}: V = ${IT.num(s.V, 3)} e w = ${IT.num(s.w, 3)}, un’associazione ${effectIt[s.effect]}. Il p-value di 10^${Math.floor(s.log10p)} e un’associazione ${effectIt[s.effect]} non si contraddicono: il primo dice che la dipendenza è certa, la seconda quanto pesa.`,
  },
  tryDependence: {
    intro: 'Un registro di accessi simulato con il generatore della pagina: X è la fascia oraria del login (notte, giorno, sera), F il suo esito (riuscito, fallito, bloccato). Con probabilità θ l’esito segue la fascia (di notte bloccato, di giorno riuscito, di sera fallito), altrimenti è estratto per conto suo: θ = 0 è l’indipendenza perfetta, θ = 1 un legame deterministico. Spostate i cursori: con θ fisso il χ² cresce con n e il p-value scende, mentre la V resta circa la stessa. Il livello α decide quali righe sono rifiutate: sceglietelo qui sotto o trascinate la sua linea sul grafico.',
    names: { x: ['notte', 'giorno', 'sera'], f: ['riuscito', 'fallito', 'bloccato'] },
    xName: 'Fascia oraria',
    fName: 'Esito',
    thetaLabel: (t) => `Dipendenza θ = ${IT.num(t, 2)}`,
    nLabel: (n) => `Accessi n = ${IT.int(n)}`,
    result: (s, n, t, alpha = SIGNIFICANCE) => `Su ${IT.int(n)} accessi con θ = ${IT.num(t, 2)}: χ² = ${IT.num(s.chi2, 2)}, p ≈ ${IT.p(s.p, s.log10p)}, V = ${IT.num(s.V, 3)} (${effectIt[s.effect]}). ${atLevelIt(alpha)} l’indipendenza ${s.p < alpha ? 'è rifiutata' : 'non è rifiutata'}.`,
    chartTitle: 'Il p-value della stessa dipendenza al crescere di n (scala delle potenze di dieci), con il livello α tratteggiato: trascinatelo',
    tableTitle: 'La stessa dipendenza a ogni n',
    cols: { n: 'n', chi2: 'χ²', p: 'p-value', V: 'V', verdict: 'Al 5%' },
    verdictCol: (alpha) => atLevelIt(alpha),
    alphaLabel: (alpha) => `α = ${IT.plain(alpha)}`,
    alphaChoice: 'Livello α',
    verdicts: { reject: 'rifiutata', accept: 'non rifiutata' },
    after: `Il messaggio pratico: un p-value minuscolo su milioni di righe di log non vuol dire che il legame conti; un p-value grande su pochi eventi non vuol dire che il legame non ci sia. La significatività dipende da n, l’intensità no. Le righe della tabella vanno da ${IT.int(DEPENDENCE_SIZES[0])} a ${IT.int(DEPENDENCE_SIZES[DEPENDENCE_SIZES.length - 1])} accessi, ognuna con un campione nuovo.`,
  },
  pairs: {
    intro: 'Le cinque variabili formano dieci coppie. Per ognuna la pagina costruisce la tabella e ne calcola χ², p-value e V di Cramér, in ordine di intensità: è la stessa analisi che nei sistemi di rilevamento delle intrusioni si usa per scegliere le caratteristiche più legate alla classe (la selezione delle feature con il χ²).',
    cols: { pair: 'Coppia', cells: 'Celle', chi2: 'χ²', df: 'gl', p: 'p-value', V: 'V', effect: 'Intensità', cochran: 'Cochran' },
    yes: 'sì',
    no: 'no',
    note: 'Classe ed esito hanno V = 1 per costruzione: l’esito è una funzione della classe (normale o attacco), il caso limite della dipendenza.',
    after: (top) => `Tolto quel caso, la coppia più associata è ${top.x} e ${top.f} (V = ${IT.num(top.V, 3)}). Tutte le coppie sono dipendenti al 5%: su 22.544 record non sorprende, ed è il motivo per cui conta l’intensità.`,
  },
  causality: {
    intro: [
      'Il χ² dice se due variabili sono associate, non perché. Un’associazione può venire da una causa diretta (X produce F), da una causa inversa (F produce X), da una terza variabile che le muove entrambe (un confondente) o dal modo in cui i dati sono stati raccolti (la selezione). La tabella di contingenza non distingue questi casi: per farlo servono un esperimento, in cui X si assegna a caso, o ipotesi esplicite su come i dati sono nati.',
      'I criteri di Bradford Hill (1965) elencano gli indizi che rendono plausibile una causa: forza dell’associazione, coerenza fra studi diversi, specificità, precedenza nel tempo, gradiente dose-risposta, plausibilità, esperimento. Nessuno basta da solo; la dipendenza statistica è solo il punto di partenza.',
    ],
  },
  simpson: {
    intro: (f) => [
      `Nell’autunno del 1973 l’Università della California a Berkeley ammise il ${IT.pct(f.menRate)} degli uomini e il ${IT.pct(f.womenRate)} delle donne che avevano chiesto un posto nei sei dipartimenti più grandi: una dipendenza fortissima fra genere ed esito (χ² = ${IT.num(f.chi2, 1)}, p ≈ ${IT.p(f.p, f.log10p)}). Bickel, Hammel e O’Connell (Science, 1975) guardarono dentro i dipartimenti: in ${f.womenAhead} su 6 le donne erano ammesse più degli uomini.`,
      'Il confondente era il dipartimento. Le donne avevano chiesto soprattutto i dipartimenti con pochi posti e molte domande, dove tutti erano respinti più spesso; gli uomini soprattutto quelli facili. Sommare i dipartimenti mescola due cose diverse, e il totale racconta una storia che nessun dipartimento racconta: è il paradosso di Simpson.',
      `Il test di Cochran-Mantel-Haenszel misura l’associazione fra genere ed esito tenendo fisso il dipartimento. Sui sei dipartimenti vale ${IT.num(f.cmh.statistic, 4)}, p = ${IT.p(f.cmh.p)}: dentro i dipartimenti l’indipendenza non è rifiutata, e l’odds ratio comune uomini contro donne, ${IT.num(f.cmh.oddsRatio, 3)}, è vicino a 1 (anzi appena a favore delle donne).`,
    ],
    chartTitle: 'Quota di ammessi per genere in ogni dipartimento e nei sei insieme',
    tableTitle: 'Le domande, gli ammessi e il test di ogni dipartimento',
    cols: { department: 'Dipartimento', men: 'Uomini', menRate: 'ammessi', women: 'Donne', womenRate: 'ammesse', p: 'p (Fisher)' },
    all: 'Tutti insieme',
    source: `Dati: Bickel, Hammel e O’Connell, «Sex Bias in Graduate Admissions: Data from Berkeley», Science 187 (1975); il dataset UCBAdmissions di R. I dipartimenti sono i sei più grandi, ${UCB.departments.join(', ')}.`,
  },
  trySimpson: {
    intro: 'Scegliete un dipartimento o tutti insieme: la tabella 2 × 2 e il suo test cambiano. La stessa domanda ha due risposte, e quella giusta dipende dal confronto che ha senso: a decidere l’ammissione è il dipartimento.',
    chooseLabel: 'Tabella',
    all: 'Tutti insieme',
    department: (d) => `Dipartimento ${d}`,
    rows: ['Uomini', 'Donne'],
    cols: ['Ammessi', 'Respinti'],
    result: (s, rates) => `Ammessi: uomini ${IT.pct(rates[0])}, donne ${IT.pct(rates[1])}. χ² = ${IT.num(s.chi2, 2)}, p ≈ ${IT.p(s.p, s.log10p)}; Fisher p = ${IT.p(s.fisher.p)}. ${s.p < SIGNIFICANCE ? 'Al 5% genere ed esito risultano dipendenti.' : 'Al 5% l’indipendenza fra genere ed esito non è rifiutata.'}`,
  },
  security: {
    paras: [
      'Nei dati di sicurezza le stesse trappole sono quotidiane. Il protocollo non «causa» gli attacchi: è l’attacco che sceglie il protocollo, per come è costruito (smurf usa ICMP perché sfrutta le risposte ai ping), quindi la freccia, se c’è, va dalla classe al protocollo. E le proporzioni di NSL-KDD non sono quelle di una rete vera: gli autori hanno scelto i record per livello di difficoltà, e nel test set gli attacchi sono più della metà delle connessioni. Le associazioni misurate valgono per questo campione; su un’altra rete, con un’altra frequenza di base degli attacchi, potrebbero cambiare.',
      'Un confondente tipico: se gli allarmi di un IDS sembrano più frequenti di notte, può darsi che la notte sia più pericolosa, oppure che di notte giri soprattutto traffico automatico (backup, scansioni pianificate) che l’IDS segnala a qualunque ora. Per distinguere le due spiegazioni bisogna stratificare per tipo di traffico, come Berkeley per dipartimento; per parlare di causa, cambiare una cosa alla volta, per esempio confrontando due regole con un test A/B.',
      'Infine la direzione e la selezione. Un’associazione fra «ha seguito la formazione» e «non clicca il phishing», come quella dell’esempio della sezione 1.5, non prova che la formazione funzioni, se a seguirla sono stati i dipendenti già più attenti. L’esperimento giusto assegna la formazione a caso, e solo allora la dipendenza nella tabella si può leggere come effetto.',
    ],
  },
  tests: {
    intro: `I test d’ipotesi della pagina, con livello di significatività α = ${IT.num(SIGNIFICANCE, 2)}. L’esito atteso è quello che la teoria o i dati noti fanno prevedere; dove dipende dal campione, la colonna lo dice.`,
    cols: { subject: 'Che cosa si verifica', hypothesis: 'Ipotesi nulla H0', statistic: 'Statistica', p: 'p-value', verdict: 'Esito', expected: 'Atteso' },
    rows: {
      chi2: (pair) => ({ subject: `NSL-KDD, ${pair.x} e ${pair.f} (χ²)`, hypothesis: `${pair.x} e ${pair.f} sono indipendenti` }),
      g: (pair) => ({ subject: `NSL-KDD, ${pair.x} e ${pair.f} (G)`, hypothesis: 'La stessa, con il rapporto di verosimiglianza' }),
      permutation: (n) => ({ subject: `Permutazione su ${n} connessioni`, hypothesis: 'F rimescolato produce χ² grandi quanto quello osservato' }),
      fisher: (n) => ({ subject: `Campione di ${n} connessioni (Fisher)`, hypothesis: 'TCP e attacco sono indipendenti' }),
      dependence: (t) => ({ subject: `Accessi simulati, θ = ${IT.num(t, 2)}`, hypothesis: 'Fascia oraria ed esito sono indipendenti' }),
      berkeley: { subject: 'Berkeley, sei dipartimenti insieme', hypothesis: 'Genere ed esito sono indipendenti' },
      cmh: { subject: 'Berkeley, dipartimento per dipartimento (CMH)', hypothesis: 'Indipendenza dentro ogni dipartimento' },
    },
    verdicts: { reject: 'H0 rifiutata', accept: 'H0 non rifiutata' },
    expected: { reject: 'rifiutata', accept: 'non rifiutata', depends: 'dipende dal campione', theta: (t) => (t === 0 ? 'non rifiutata (95% dei casi)' : 'rifiutata con n abbastanza grande') },
    statNames: { 'χ²': 'χ²', G: 'G', OR: 'odds ratio', CMH: 'CMH' },
    pending: 'In corso: il test di permutazione della sezione 1.8 sta ancora rimescolando.',
  },
  history: {
    intro: 'Da Pearson ai sistemi di rilevamento delle intrusioni, le idee usate nell’homework in ordine cronologico.',
    items: [
      { year: '1900', title: 'Pearson', text: 'Pubblica il criterio χ² sul Philosophical Magazine: la distanza fra frequenze osservate e attese, con la sua legge asintotica.' },
      { year: '1900-1903', title: 'Yule', text: 'Studia l’associazione fra attributi e il suo coefficiente Q, e nota che unire gruppi diversi può invertire un’associazione: il paradosso che porterà il nome di Simpson.' },
      { year: '1904', title: 'Pearson', text: 'On the Theory of Contingency: le tabelle a doppia entrata e il coefficiente di contingenza.' },
      { year: '1922', title: 'Fisher', text: 'Mostra che una tabella r × c ha (r - 1)(c - 1) gradi di libertà, non r c - 1 come pensava Pearson: la stima dei margini ne consuma.' },
      { year: '1934', title: 'Yates', text: 'Propone la correzione di continuità per il χ² delle tabelle 2 × 2 con numeri piccoli.' },
      { year: '1935', title: 'Fisher', text: 'In The Design of Experiments la signora che riconosce il tè: il test esatto per le tabelle 2 × 2, trovato in parallelo da Irwin e da Yates.' },
      { year: '1938', title: 'Wilks', text: 'Il teorema sulla legge asintotica del rapporto di verosimiglianza, da cui il test G.' },
      { year: '1946', title: 'Cramér', text: 'Nei Mathematical Methods of Statistics il coefficiente V, l’intensità dell’associazione indipendente da N.' },
      { year: '1951', title: 'Simpson', text: 'The Interpretation of Interaction in Contingency Tables: l’inversione delle associazioni quando si sommano strati diversi.' },
      { year: '1954', title: 'Cochran', text: 'Some Methods for Strengthening the Common χ² Tests: la regola pratica sulle attese sotto 5 e i test per tabelle stratificate.' },
      { year: '1959', title: 'Mantel e Haenszel', text: 'Il test per l’associazione dentro gli strati, nato per gli studi caso-controllo sul cancro.' },
      { year: '1965', title: 'Bradford Hill', text: 'Association or Causation?: i criteri per giudicare se un’associazione può essere una causa.' },
      { year: '1973', title: 'Haberman', text: 'I residui aggiustati per le tabelle di contingenza, che si leggono come normali standard.' },
      { year: '1975', title: 'Bickel, Hammel e O’Connell', text: 'Su Science le ammissioni di Berkeley: il paradosso di Simpson in un caso reale e famoso.' },
      { year: '1999', title: 'KDD Cup', text: 'I dati della valutazione DARPA del 1998 diventano la gara di rilevamento delle intrusioni della KDD Cup.' },
      { year: '2000', title: 'Pearl', text: 'Causality: un linguaggio formale (i grafi, l’operatore do) per distinguere associazione e causa.' },
      { year: '2009', title: 'Tavallaee, Bagheri, Lu e Ghorbani', text: 'A Detailed Analysis of the KDD CUP 99 Data Set: NSL-KDD, senza i record ripetuti e con il test set usato qui.' },
    ],
    after: 'La storia corre su due binari che l’homework incrocia: quello del test (Pearson, Fisher, Yates, Cramér) e quello dell’interpretazione (Yule, Simpson, Hill, Pearl). Il primo dice se c’è un legame, il secondo che cosa se ne può concludere.',
  },
  conclusion: {
    where: (c, names) => {
      const cell = (x) => `${names.x[x.i]} con ${names.f[x.j]}`;
      const parts = [];
      if (c.above[0]) parts.push(`${cell(c.above[0])} molto sopra l’atteso (${IT.num(c.above[0].z, 1)})`);
      if (c.below[0]) parts.push(`${cell(c.below[0])} molto sotto (${IT.num(c.below[0].z, 1)})`);
      return parts.length ? listOf(parts, 'e') : 'in nessuna cella in particolare';
    },
    paras: (f) => [
      `Sulle ${IT.int(f.N)} connessioni di NSL-KDD la tabella di contingenza di ${f.pair.x} e ${f.pair.f}, costruita dai record, mostra profili condizionati lontani dalla marginale; le frequenze attese sotto indipendenza ne sono lontane quanto basta per un χ² di ${IT.num(f.chi2, 1)} con ${gradi(f.df)}, p ≈ ${IT.p(f.p, f.log10p)}. ${f.p < SIGNIFICANCE ? 'Le due variabili sono statisticamente dipendenti' : 'L’indipendenza non è rifiutata'}; il test G arriva allo stesso verdetto, e la regola di Cochran è ${f.cochran ? 'rispettata' : 'violata (meglio accorpare i livelli rari)'}.`,
      `La dipendenza ha intensità ${effectIt[f.effect]} (V = ${IT.num(f.V, 3)}), e i residui dicono dove sta: ${f.where}. Con decine di migliaia di record la significatività è scontata; l’intensità e i residui sono ciò che serve a chi deve scrivere una regola.`,
      `L’associazione non è una causa. A Berkeley la dipendenza fra genere ed esito (p ≈ ${IT.p(f.berkeley.p, f.berkeley.log10p)}) sparisce dentro i dipartimenti (Cochran-Mantel-Haenszel, p = ${IT.p(f.cmh.p)}): il confondente era il dipartimento scelto. Nei dati di sicurezza valgono le stesse cautele: la direzione delle frecce, i confondenti come il tipo di traffico, e un dataset le cui proporzioni sono state scelte dagli autori.`,
    ],
  },
  legends: {
    observed: 'osservate',
    expected: 'attese sotto indipendenza',
    shuffles: 'χ² dei rimescolamenti',
    density: 'densità del χ²',
    observedChi2: 'χ² osservato',
    pValue: 'p-value',
    alpha: 'α = 0,05',
    men: 'uomini',
    women: 'donne',
  },
  tips: {
    conditional: (x, f, count, share, marginal) => `${x}, ${f}: ${IT.int(count)} connessioni, il ${IT.pct(share)} delle ${x} (fra tutte: ${IT.pct(marginal)})`,
    marginal: (f, share, total) => `Tutte le connessioni, ${f}: ${IT.pct(share)} (${IT.int(total)})`,
    expected: (x, f, o, e) => [`${x}, ${f}`, o !== null && `osservate ${IT.int(o)}`, e !== null && `attese ${IT.num(e, 1)}`].filter(Boolean).join(': ').replace(': attese', ', attese'),
    shuffles: (from, to, count, share) => `χ² da ${IT.num(from, 1)} a ${IT.num(to, 1)}: ${IT.int(count)} rimescolamenti (${IT.pct(share)})`,
    dependence: (r) => `n = ${IT.int(r.n)}: χ² ${IT.num(r.chi2, 1)}, p ≈ ${IT.p(r.p, r.log10p)}, V ${IT.num(r.V, 3)}`,
    simpson: (r, show) => {
      const name = r.key === 'all' ? 'Tutti i dipartimenti' : `Dipartimento ${r.key}`;
      const parts = [show.men && `uomini ${IT.pct(r.menRate)} di ${IT.int(r.men)}`, show.women && `donne ${IT.pct(r.womenRate)} di ${IT.int(r.women)}`].filter(Boolean);
      return parts.length ? `${name}: ${parts.join(', ')}` : null;
    },
  },
  download: {
    title: 'Scarica il codice',
    text: 'Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese, con i dati di NSL-KDD dentro: dopo aver estratto l’archivio si apre con un doppio clic su index.html, anche offline. Con node homework6.js stampa nel terminale la tabella, le frequenze, le attese, i test, i residui, il test di permutazione, Berkeley e le verifiche; --x, --f, --merge, --seed, --sample e --perms cambiano i parametri.',
    contents: 'Contenuto: index.html, style.css, homework6.js (dati, calcoli, grafici e riga di comando), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework6',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'L’indipendenza statistica: la tabella di contingenza, le frequenze attese e il test del chi quadrato su dati reali di sicurezza, e la differenza fra associazione e causalità.',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', ',', 'n/a', '×');

const effectEn = { negligible: 'negligible', small: 'small', medium: 'medium', large: 'large' };

const atLevelEn = (alpha) => ({ 0.1: 'At 10%', 0.05: 'At 5%', 0.01: 'At 1%', 0.001: 'At 0.1%' })[alpha] || `At level ${EN.plain(alpha)}`;

const en = {
  fmt: EN,
  effects: effectEn,
  ui: {
    index: 'Contents',
    indexTitle: 'Homework contents',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Computing...',
    language: 'Language',
    error: (message) => `The computation failed: ${message}`,
    total: 'Total',
  },
  names: {
    variables: { protocol: 'protocol', service: 'service', flag: 'flag', class: 'class', outcome: 'outcome' },
    classes: { normal: 'normal', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    outcomes: { normal: 'normal', attack: 'attack' },
    others: 'others',
    otherServices: 'other services',
    all: 'all',
    department: 'Dept.',
    allDepartments: 'All',
  },
  sections: {
    assignment: '0. The assignment',
    task: '1. TASK: the contingency table of a security dataset',
    dataset: '1.1 The dataset: 22,544 connections of NSL-KDD',
    table: '1.2 The contingency table',
    frequencies: '1.3 Marginal and conditional frequencies',
    expected: '1.4 The expected frequencies if X and F were independent',
    chi2: '1.5 The chi-square statistic and the p-value',
    tryTable: 'Try it: your own table',
    gtest: '1.6 The G test',
    small: '1.7 Small tables: the rule of 5, Fisher and Yates',
    permutation: '1.8 The permutation test',
    tryPermutation: 'Try it: shuffling F',
    checks: '1.9 Checks',
    theory: '2. Independence in probability and in statistics',
    interpretation: '3. Independent or dependent? The interpretation',
    decision: '3.1 The decision',
    residuals: '3.2 Which cells: the standardized residuals',
    strength: '3.3 How strong: Cramér’s V',
    tryDependence: 'Try it: an adjustable dependence',
    pairs: '3.4 Every pair of variables',
    causality: '4. Association is not causation',
    simpson: '4.1 Simpson’s paradox: Berkeley, 1973',
    trySimpson: 'Try it: splitting by department',
    security: '4.2 In security data',
    tests: '5. Summary of the statistical tests',
    history: '6. Historical context',
    conclusion: '7. Conclusions',
  },
  assignment: {
    intro: [
      'The assignment asks to start from any bivariate dataset (X, F) and to build its contingency table in code, with the marginal and conditional frequencies; then to compute the expected frequencies if X and F were independent and the chi-square statistic, with its p-value (optional). Finally it asks to recall the concepts of independence in probability and in statistics, to interpret the results to tell whether the two variables are independent or dependent, and to discuss the conclusions briefly, distinguishing statistical association from causation.',
      'The page follows this order. Section 1 works on real cybersecurity data, the 22,544 network connections of the NSL-KDD test set: X and F are chosen among five variables, and the table (1.2), the marginal and conditional frequencies (1.3), the expected ones (1.4), the chi-square and the p-value (1.5) are computed again from the records. Next to them are the G test (1.6), the remedies for small tables (1.7), the permutation test, which reaches the p-value without formulas (1.8), and the checks of the computations (1.9). Section 2 recalls the theory, section 3 interprets the results, section 4 separates association from causation with a real case, the Berkeley admissions of 1973. Then come the summary of the tests, the historical context and the conclusions.',
      'Four "Try it" boxes let you get your hands on the numbers: a table to type or paste, the shuffling of F, a dependence to adjust with a slider and Simpson’s paradox split by department. Every number is computed in the browser, and the downloadable program prints the same ones. The charts move too: they zoom (ctrl + wheel, or a rectangle dragged; double click for the whole chart again), and in the one of the dependence the level α can be dragged and the curve drawn as n grows.',
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As it was assigned, in English.',
  },
  task: {
    intro: [
      'The dataset is the test set of NSL-KDD, the cleaned version of the KDD Cup 1999 data prepared by the Canadian Institute for Cybersecurity (Tavallaee and others, 2009): 22,544 TCP/IP connections observed on a simulated network, each with 41 features and a label, "normal" or the name of the attack. It is the classic dataset on which intrusion detection systems are trained and compared, and it is full of categorical variables: the case the chi-square test was born for.',
      `The page uses five of them: the protocol (TCP, UDP, ICMP), the service (the ${SERVICE_GROUPS} most frequent, the others together), the flag the connection ended with, the class (normal, DoS, Probe, R2L, U2R) and the outcome (normal or attack). The practical question is the one of whoever writes the rules of an IDS: does the protocol say anything about the kind of attack? If X and F were independent, knowing one would not help to predict the other.`,
    ],
  },
  dataset: {
    intro: `Choose the two variables: X on the rows of the table, F on the columns. As the page opens X is the protocol and F the class; every choice computes section 1 and the interpretation of section 3 again. "Merge rare levels" joins the levels of a variable with less than ${EN.pct(RARE_SHARE, 0)} of the records, when there are at least two of them: the classic remedy when some expected frequencies are too small (section 1.7).`,
    xLabel: 'X (rows)',
    fLabel: 'F (columns)',
    levelsLabel: 'Levels',
    mergeLabel: 'Merge rare levels',
    sampleTitle: 'The first eight connections of the file, with the columns the page uses',
    sampleCols: { n: '#', protocol: 'Protocol', service: 'Service', flag: 'Flag', label: 'Label', class: 'Class' },
    categoriesTitle: 'The 38 labels of the test set and their class',
    categoriesIntro: 'For the 22 attacks of the training set the class is the one of the file training_attack_types of the KDD Cup 1999; for the attacks only the test set has, it is the one of the attack database of the DARPA 1999 evaluation (MIT Lincoln Laboratory), where they come from; snmpgetattack, snmpguess, worm and sqlattack are in neither and get the class most of the literature gives them. The only contested case is httptunnel: some tables put it among the U2R attacks, the Lincoln Laboratory among the R2L ones, and the page follows the Lincoln Laboratory.',
    categoryCols: { label: 'Label', count: 'Records', category: 'Class', source: 'Source of the class' },
    sources: { data: 'data', kdd99: 'KDD Cup 1999', ll99: 'Lincoln Lab 1999', literature: 'literature' },
    flagsTitle: 'What the flags say (the connection states of Bro, where they come from)',
    flags: {
      SF: 'opened and closed normally',
      REJ: 'attempt rejected (the SYN gets a RST)',
      S0: 'attempt without reply: typical of a SYN flood or a scan',
      RSTO: 'established, then aborted with a RST by the originator',
      RSTR: 'established, then aborted with a RST by the responder',
      S3: 'established, close attempted by the responder without reply',
      SH: 'SYN then FIN without SYN-ACK: a half-open connection, from a scan',
      S1: 'established and never closed',
      S2: 'established, close attempted by the originator without reply',
      OTH: 'no SYN seen, only midstream traffic',
      RSTOS0: 'SYN followed by a RST of the originator, without SYN-ACK',
    },
    citation: `Data: ${DATA_SOURCE.dataset}, ${EN.int(DATA_SOURCE.records)} records. Licence: "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below." Paper: ${DATA_SOURCE.paper}.`,
    datasetLink: 'The page of the dataset (UNB)',
    paperLink: 'The paper (IEEE)',
  },
  table: {
    intro: 'The table is built by reading the records once: every connection adds 1 to the cell of its level of X and its level of F. The sums of the rows and of the columns, the margins, count the connections of every level; the total at the bottom right is N.',
    formulas: 'n_ij = number of records with X = x_i and F = f_j\nn_i. = Σ_j n_ij      n_.j = Σ_i n_ij      N = Σ_i Σ_j n_ij',
    title: (x, f) => `X = ${x} (rows), F = ${f} (columns): number of connections`,
    empty: (cells) => `Some cells are empty: ${cells}. That alone says something about the link between the two variables.`,
  },
  frequencies: {
    intro: 'The marginal frequencies are the margins divided by N: the distribution of X alone and that of F alone. The conditional ones divide every cell by the total of its row, giving the distribution of F within a level of X (the row profiles); or by the total of its column, the distribution of X within a level of F (the column profiles).',
    formulas: 'marginal:      f(x_i) = n_i. / N         f(f_j) = n_.j / N\nconditional:   f(f_j | x_i) = n_ij / n_i.   f(x_i | f_j) = n_ij / n_.j',
    marginalTitle: (v) => `The marginal of ${v}`,
    marginalCols: { level: 'Level', count: 'Records', share: 'Frequency' },
    profileLabel: 'Conditional',
    profiles: { rows: 'of F given X (row profiles)', cols: 'of X given F (column profiles)' },
    rowsTitle: 'The distribution of F within every level of X (row profiles), and at the bottom the marginal of F',
    colsTitle: 'The distribution of X within every level of F (column profiles), and on the right the marginal of X',
    chartTitle: 'The distribution of F within every level of X, and at the bottom that of all the connections (the marginal)',
    after: (g) => `If X and F were independent, every bar would be equal to the last one, up to the noise of the sample. Not here: among the connections with ${g.x}, those with ${g.f} are ${EN.pct(g.share)}, against ${EN.pct(g.marginal)} of all. This is the dependence, seen before any test.`,
  },
  expected: {
    intro: 'If X and F were independent, the probability of a cell would be the product of the marginals, P(X = x_i, F = f_j) = P(X = x_i) P(F = f_j). Over N records the expected cell is therefore N (n_i./N)(n_.j/N) = n_i. n_.j / N: the fraction n_.j/N of the level f_j applied to the n_i. connections of the row.',
    formulas: 'E_ij = n_i. × n_.j / N',
    tableTitle: 'The expected frequencies under independence',
    note: 'The expected frequencies have the same margins as the data: only the way the totals spread over the cells changes.',
    chooseLabel: 'Level of X to compare',
    chartTitle: (x) => `Observed and expected for X = ${x}`,
    cols: { level: 'F', observed: 'Observed', expected: 'Expected', difference: 'O - E' },
    after: (c) => `The cell farthest from independence (the one with the largest residual, section 3.2) is ${c.x} with ${c.f}: there are ${EN.int(c.o)} connections against ${EN.num(c.e, 1)} expected, ${c.o > c.e ? `${EN.num(c.o / c.e, 1)} times as many` : `${EN.pct(1 - c.o / c.e, 0)} fewer`}. The chart opens on its row.`,
  },
  chi2: {
    intro: 'Pearson’s chi-square measures how far the observed frequencies are from the expected ones, cell by cell, in units of the size of the expected ones: (O - E)² / E. Summed over the cells, it is 0 only if the table is exactly the one of independence. If X and F are independent, as N grows its law approaches that of a chi-square with (r - 1)(c - 1) degrees of freedom: that many cells are free once the margins are fixed.',
    formulas: 'χ² = Σ_i Σ_j (n_ij - E_ij)² / E_ij\ndegrees of freedom = (r - 1)(c - 1)\np-value = P(χ²(df) ≥ observed χ²)',
    contributionsTitle: 'The contribution of every cell to the chi-square',
    result: (s) => `χ² = ${EN.num(s.chi2, 3)} with ${degrees(s.df)}, p-value ≈ ${EN.p(s.p, s.log10p)}.`,
    decision: (s) =>
      s.p < SIGNIFICANCE
        ? `With α = ${EN.num(SIGNIFICANCE, 2)} the critical value is ${EN.num(s.critical, 2)}: the observed chi-square is ${EN.num(s.chi2 / s.critical, 0)} times as large, and the hypothesis of independence is rejected.`
        : `With α = ${EN.num(SIGNIFICANCE, 2)} the critical value is ${EN.num(s.critical, 2)}: the observed chi-square stays below it, and the hypothesis of independence is not rejected.`,
    after: 'A p-value this small is not a computing error: with tens of thousands of records even a modest dependence leaves a huge mark. Floating point underflows below 10^-308, and SciPy already returns 0; the page keeps the logarithm of the p-value apart (the incomplete gamma function with Lentz’s continued fraction), so the number stays readable, and the checks compare it with mpmath at 50 digits.',
    notTestable: 'One variable has a single level with records: there is nothing to compare, and the test cannot be made.',
  },
  tryTable: {
    intro: 'Type the counts in the cells, or paste two columns of data, one record per line (x,f): the table, the expected frequencies, the chi-square with its p-value, G and Cramér’s V follow every key. As it opens there is a small phishing exercise: 40 employees, those who took the training and those who did not, and those who clicked the link of the test email and those who reported it. With a 2 × 2 table Fisher’s exact test and Yates’s correction appear too (section 1.7).',
    modeLabel: 'Data',
    modes: { grid: 'Cells', pairs: 'Records (x,f)' },
    exampleNames: { x: ['trained', 'untrained'], f: ['clicked', 'reported'] },
    xName: 'Training',
    fName: 'Test email',
    examplePairs: ['night,blocked', 'night,blocked', 'night,success', 'day,success', 'day,success', 'day,success', 'day,failure', 'day,success', 'evening,failure', 'evening,success', 'evening,failure', 'day,success'].join('\n'),
    addRow: 'Add a row',
    addCol: 'Add a column',
    removeRow: 'Remove a row',
    removeCol: 'Remove a column',
    reset: 'Restore the example',
    cellLabel: (x, f) => `Count for ${x} and ${f}`,
    rowName: (i) => `row ${i + 1}`,
    colName: (j) => `column ${j + 1}`,
    pairsLabel: 'One record per line: level of X, comma, level of F',
    headerLabel: 'The first line holds the names of the columns',
    errors: {
      empty: 'There are no records.',
      tooMany: 'At most 100,000 records.',
      line: (n, text) => `Line ${n} ("${text}") does not have two values separated by a comma.`,
      levels: 'At most 12 levels per variable.',
      oneLevel: 'X and F need at least two levels each.',
      cell: 'Every cell is a whole number from 0 to 1,000,000.',
      zero: 'The table is empty.',
    },
    records: (n) => `${EN.int(n)} records read.`,
    result: (s) => `χ² = ${EN.num(s.chi2, 3)} with ${degrees(s.df)}, p ≈ ${EN.p(s.p, s.log10p)}; G = ${EN.num(s.G, 3)}, p ≈ ${EN.p(s.gP, s.gLog10p)}; Cramér’s V = ${EN.num(s.V, 3)} (${effectEn[s.effect]} association).`,
    verdict: (s) => (s.p < SIGNIFICANCE ? 'At 5% independence is rejected.' : 'At 5% independence is not rejected: the data are compatible with independence (which is not proved by this).'),
    small: (s) => `Careful: ${s.small.below5} of ${s.small.cells} cells have an expected frequency below 5${s.small.below1 ? `, ${s.small.below1} below 1` : ''}; the chi-square approximation is not reliable (Cochran’s rule).`,
    twoByTwo: (s) => `2 × 2: with Yates’s correction χ² = ${EN.num(s.yates.chi2, 3)}, p ≈ ${EN.p(s.yates.p, s.yates.log10p)}; Fisher’s exact test p = ${EN.p(s.fisher.p)}; odds ratio ${EN.num(s.fisher.oddsRatio, 3)}.`,
  },
  gtest: {
    intro: 'The G test compares the same observed and expected frequencies through the logarithm of their ratio instead of the square of their difference: it is the likelihood ratio between the model with free cells and that of independence. By Wilks’s theorem (1938), under independence it has the same asymptotic law as the chi-square, with the same degrees of freedom.',
    formulas: 'G = 2 Σ_i Σ_j n_ij ln(n_ij / E_ij)        (empty cells count 0)',
    result: (s) => `G = ${EN.num(s.G, 3)}, p ≈ ${EN.p(s.gP, s.gLog10p)}: ${s.gP < SIGNIFICANCE ? 'independence is rejected this way too' : 'this way too independence is not rejected'}.`,
    compare: (s) => `The two tests measure the same distance in two ways: here G is ${EN.num(s.G / s.chi2, 2)} times the chi-square. When the expected frequencies are large and the observed ones close, the ratio approaches 1; it moves away when there are empty cells or cells far from their expected value, which the square of the chi-square and the logarithm of G weigh differently.`,
  },
  small: {
    intro: 'The chi-square approximation holds for large expected frequencies. Cochran’s practical rule (1954): no cell with an expected frequency below 1 and at most 20% below 5. When it fails there are three remedies: merging the rare levels (the button of section 1.1), using an exact test, or letting a simulation give the p-value (section 1.8).',
    rule: (s) => `In the chosen table ${s.small.below5} of ${s.small.cells} cells have an expected frequency below 5 and ${s.small.below1} below 1 (the smallest is ${EN.num(s.small.minExpected, 2)}): the rule is ${s.small.cochran ? 'satisfied' : 'violated, and the p-value of the formula is to be taken with care'}.`,
    exactIntro: 'For a 2 × 2 table Fisher’s exact test computes the p-value without approximations: with the margins fixed, the top left cell follows a hypergeometric law, and the probabilities of the tables no more probable than the observed one are added up. Yates (1934) proposes instead to correct the chi-square by taking 1/2 off every |O - E|, because a discrete variable approximated by a continuous one tends to exaggerate. Here a sample of a few connections drawn at random from the dataset: TCP or not, normal or attack.',
    sizeLabel: 'Connections in the sample',
    newSample: 'Another sample',
    tableTitle: (n) => `${n} connections drawn at random: TCP or not, normal or attack`,
    rows: ['TCP', 'UDP or ICMP'],
    result: (s) => `Chi-square without correction ${EN.num(s.chi2, 3)}, p ≈ ${EN.p(s.p, s.log10p)}; with Yates ${EN.num(s.yates.chi2, 3)}, p ≈ ${EN.p(s.yates.p, s.yates.log10p)}; Fisher’s exact p = ${EN.p(s.fisher.p)}.`,
    cochran: (s) => (s.small.cochran ? 'Here the expected frequencies satisfy Cochran’s rule.' : `Here ${s.small.below5} of 4 cells have an expected frequency below 5: the chi-square formula is not reliable, and Fisher is the test to look at.`),
    after: 'With few records the three p-values can say different things: the chi-square without correction is the most optimistic, Yates the most cautious, Fisher is exact but, being discrete, often a little conservative. The last button changes the sample: the verdict swings, as it must with little data.',
  },
  permutation: {
    intro: [
      'The permutation test reaches the p-value without the chi-square law. If X and F are independent, shuffling the values of F at random among the records changes nothing that matters: the margins stay the same, only a possible link disappears. Shuffle many times, compute the chi-square each time, and count how often chance produces a value at least as large as the observed one: (1 + count)/(B + 1) is the p-value.',
      'On the whole dataset the observed chi-square is so large that no shuffle comes close. The box therefore works on a sample of a few connections drawn at random, with the same pair X, F of section 1.1: there the answer is not a foregone conclusion, and the distribution can be seen taking shape.',
    ],
    formulas: 'p ≈ (1 + #{shuffles with χ² ≥ observed χ²}) / (B + 1)',
  },
  tryPermutation: {
    intro: 'Choose how many connections to draw and how many times to shuffle, then press the button: the histogram of the chi-squares of the shuffles grows and settles on the density of the chi-square with the same degrees of freedom, and the dashed line marks the observed chi-square.',
    sizeLabel: 'Connections drawn',
    countLabel: 'Shuffles',
    run: 'Shuffle',
    again: 'Another sample',
    running: (done, B) => `Shuffles: ${EN.int(done)} of ${EN.int(B)}...`,
    chartTitle: (n, df) => `The chi-squares of F shuffled over ${n} connections, against the density of the chi-square with ${degrees(df)}`,
    result: (r) => `On ${EN.int(r.n)} connections the observed chi-square is ${EN.num(r.observed, 3)}: ${EN.int(r.exceed)} shuffles of ${EN.int(r.B)} reach at least that far, p ≈ ${EN.p(r.pPerm)}. The chi-square formula says p ≈ ${EN.p(r.p)}.`,
    agreement: (r) => (Math.abs(Math.log10(Math.max(r.pPerm, 1e-12)) - Math.log10(Math.max(r.p, 1e-12))) < 0.5 ? 'The two ways give nearly the same number: here the chi-square approximation works.' : 'The two ways give different numbers: with expected frequencies this small the formula is not reliable, and the shuffling is the p-value to trust.'),
    beyond: (v) => `The observed chi-square (${EN.num(v, 1)}) is off the chart, far to the right: no shuffle comes close.`,
    cochran: (s) => (s.small.cochran ? '' : `(In this sample Cochran’s rule does not hold: ${s.small.below5} of ${s.small.cells} cells have an expected frequency below 5.)`),
  },
  checks: {
    intro: 'Every number of the page is checked against an independent reference: the counts against a reading of the original file in Python, the tables and the tests against SciPy 1.17.1 and NumPy, the p-values too small for SciPy (which underflows even in logarithms) against mpmath at 50 digits, the Cochran-Mantel-Haenszel test on Berkeley against R and an exact computation with fractions, the generators against their reference C code.',
    summary: (ok, total) => `${ok} of ${total} checks passed`,
    details: (n) => `The ${n} checks, one by one`,
    cols: { check: 'Check', expected: 'Expected', actual: 'Obtained', result: 'Result' },
    groups: { data: 'The data', tables: 'Tables, statistics and residuals', tests: 'The chi-square law', small: 'Small tables', simpson: 'Berkeley', generator: 'The generator' },
    ok: 'passed',
    failed: 'failed',
  },
  theory: {
    paras: [
      'In probability two events A and B are independent if P(A ∩ B) = P(A) P(B), that is, when P(B) > 0, if P(A | B) = P(A): knowing that B happened does not change the probability of A. Two discrete variables X and F are independent if this holds for every pair of values: the joint distribution is the product of the marginals, and every distribution of F conditional on a value of X equals the marginal of F. It is the formula behind the bars all equal of section 1.3.',
    ],
    formulas: 'A, B independent:   P(A ∩ B) = P(A) P(B)   ⇔   P(A | B) = P(A)   (if P(B) > 0)\nX, F independent:   P(X = x, F = f) = P(X = x) P(F = f)   for every x, f\n                ⇔   P(F = f | X = x) = P(F = f)   for every x with P(X = x) > 0',
    after: [
      'In statistics the probabilities are unknown: they are estimated by the frequencies, and even when X and F are truly independent the observed table is never exactly the product of the margins, because of the noise of the sample alone. The question becomes a hypothesis test: H0 "X and F are independent" against H1 "they are not". The chi-square measures the distance between the observed frequencies and those H0 predicts; its law under H0, asymptotic for large N, tells how plausible such a distance is by chance.',
      'Why (r - 1)(c - 1) degrees of freedom: there are r × c cells, but the margins are fixed by the data; once the cells of the first r - 1 rows and c - 1 columns are chosen, the others are forced. In 1900 Pearson counted r c - 1 degrees; in 1922 Fisher showed that estimating the margins takes (r - 1) + (c - 1) of them away.',
      'Three things independence is not. It is not incompatibility: two incompatible events with positive probabilities are in fact dependent, because if one happens the other is excluded (a connection cannot be both DoS and normal). It is not zero correlation: for numerical variables independence implies zero covariance but not the converse, and for categorical variables a correlation is not even defined, while the chi-square catches any form of dependence. And it does not carry over from two variables to three: X and F can be independent on their own and dependent within every level of a third Z, or the opposite, as section 4 shows.',
    ],
  },
  interpretation: {
    intro: 'Section 1 computed; here we read. Three questions, in the order whoever analyses a log asks them: is there a dependence? where? how strong?',
  },
  decision: {
    paras: (s, pair) => [
      s.p < SIGNIFICANCE
        ? `For X = ${pair.x} and F = ${pair.f} the chi-square is ${EN.num(s.chi2, 2)} with ${degrees(s.df)} and the p-value is about ${EN.p(s.p, s.log10p)}: with α = ${EN.num(SIGNIFICANCE, 2)} the hypothesis of independence is rejected, and ${pair.x} and ${pair.f} are statistically dependent. The G test says the same.`
        : `For X = ${pair.x} and F = ${pair.f} the chi-square is ${EN.num(s.chi2, 2)} with ${degrees(s.df)} and the p-value is ${EN.p(s.p, s.log10p)}: with α = ${EN.num(SIGNIFICANCE, 2)} independence is not rejected. It is not a proof of independence: it only says that these data are not enough to exclude it.`,
      `"Statistically" is the word that matters. With N = ${EN.int(s.N)} the test sees even small dependences, and the p-value measures how sure we are that a dependence exists, not how large it is. For the where we need the residuals (3.2), for the how much Cramér’s V (3.3).`,
    ],
  },
  residuals: {
    intro: 'The standardized residual of a cell (adjusted, Haberman 1973) is the difference between observed and expected divided by its standard deviation under independence. If X and F are independent it behaves like a standard normal: beyond ±1.96 the cell departs from independence at 5%, beyond ±2.58 at 1%, beyond ±3.29 at 0.1%. The colour says it: red, more connections than expected; blue, fewer.',
    formulas: 'r_ij = (n_ij - E_ij) / √(E_ij (1 - n_i./N)(1 - n_.j/N))',
    title: 'The standardized residuals of every cell',
    scale: 'Colours: beyond ±1.96 (5%), ±2.58 (1%) and ±3.29 (0.1%); red above the expected value, blue below.',
    after: (c, names) => {
      const cell = (x) => `${names.x[x.i]} with ${names.f[x.j]} (${EN.num(x.z, 1)})`;
      const parts = [];
      if (c.above.length) parts.push(`The cells furthest above the expected value: ${listOf(c.above.map(cell), 'and')}.`);
      if (c.below.length) parts.push(`The furthest below: ${listOf(c.below.map(cell), 'and')}.`);
      parts.push(`${c.significant} of ${c.total} cells depart from independence at 5%.`);
      return parts.join(' ');
    },
    protocolClass: (f) =>
      `The reason lies in how the attacks work. The DoS attacks over ICMP are smurf and pod (${EN.int(f.smurf.icmp + f.pod.icmp)} connections, all ICMP); the Probes over ICMP are mostly ipsweep and saint (${EN.int(f.ipsweep.icmp + f.saint.icmp)}); the R2L attacks over UDP are SNMP requests, snmpguess and snmpgetattack (${EN.int(f.snmpguess.udp + f.snmpgetattack.udp)}); and neptune, the largest SYN flood of the dataset (${EN.int(f.neptune.tcp)} connections), is all TCP. The protocol does not decide the attack: it is the attack that, by the way it is built, picks the protocol.`,
  },
  strength: {
    intro: 'The chi-square grows with N: doubling the data with the same proportions doubles it too, and the p-value collapses. To measure how strong the dependence is, whatever N, Cramér (1946) divides the chi-square by its largest possible value, N (min(r, c) - 1): V goes from 0 (independence) to 1 (one variable determines the other). Multiplied by √(min(r, c) - 1) it becomes Cohen’s w, for which 0.1, 0.3 and 0.5 are the conventional thresholds of a small, medium and large effect.',
    formulas: 'V = √(χ² / (N (min(r, c) - 1)))          w = V √(min(r, c) - 1)',
    result: (s, pair) => `For ${pair.x} and ${pair.f}: V = ${EN.num(s.V, 3)} and w = ${EN.num(s.w, 3)}, a ${effectEn[s.effect]} association. A p-value of 10^${Math.floor(s.log10p)} and a ${effectEn[s.effect]} association do not contradict each other: the first says the dependence is certain, the second how much it weighs.`,
  },
  tryDependence: {
    intro: 'A log of logins simulated with the generator of the page: X is the time slot of the login (night, day, evening), F its outcome (success, failure, blocked). With probability θ the outcome follows the time slot (at night blocked, by day success, in the evening failure), otherwise it is drawn on its own: θ = 0 is perfect independence, θ = 1 a deterministic link. Move the sliders: with θ fixed, the chi-square grows with n and the p-value falls, while V stays about the same. The level α decides which rows are rejected: choose it below or drag its line on the chart.',
    names: { x: ['night', 'day', 'evening'], f: ['success', 'failure', 'blocked'] },
    xName: 'Time slot',
    fName: 'Outcome',
    thetaLabel: (t) => `Dependence θ = ${EN.num(t, 2)}`,
    nLabel: (n) => `Logins n = ${EN.int(n)}`,
    result: (s, n, t, alpha = SIGNIFICANCE) => `Over ${EN.int(n)} logins with θ = ${EN.num(t, 2)}: χ² = ${EN.num(s.chi2, 2)}, p ≈ ${EN.p(s.p, s.log10p)}, V = ${EN.num(s.V, 3)} (${effectEn[s.effect]}). ${atLevelEn(alpha)} independence ${s.p < alpha ? 'is rejected' : 'is not rejected'}.`,
    chartTitle: 'The p-value of the same dependence as n grows (scale of powers of ten), with the level α dashed: drag it',
    tableTitle: 'The same dependence at every n',
    cols: { n: 'n', chi2: 'χ²', p: 'p-value', V: 'V', verdict: 'At 5%' },
    verdictCol: (alpha) => atLevelEn(alpha),
    alphaLabel: (alpha) => `α = ${EN.plain(alpha)}`,
    alphaChoice: 'Level α',
    verdicts: { reject: 'rejected', accept: 'not rejected' },
    after: `The practical message: a tiny p-value over millions of log lines does not mean the link matters; a large p-value over a few events does not mean there is no link. Significance depends on n, strength does not. The rows of the table go from ${EN.int(DEPENDENCE_SIZES[0])} to ${EN.int(DEPENDENCE_SIZES[DEPENDENCE_SIZES.length - 1])} logins, each with a new sample.`,
  },
  pairs: {
    intro: 'The five variables make ten pairs. For each of them the page builds the table and computes its chi-square, p-value and Cramér’s V, in order of strength: it is the same analysis that intrusion detection systems use to choose the features most tied to the class (chi-square feature selection).',
    cols: { pair: 'Pair', cells: 'Cells', chi2: 'χ²', df: 'df', p: 'p-value', V: 'V', effect: 'Strength', cochran: 'Cochran' },
    yes: 'yes',
    no: 'no',
    note: 'Class and outcome have V = 1 by construction: the outcome is a function of the class (normal or attack), the limiting case of dependence.',
    after: (top) => `Leaving that case aside, the most associated pair is ${top.x} and ${top.f} (V = ${EN.num(top.V, 3)}). Every pair is dependent at 5%: over 22,544 records it is no surprise, and it is why strength matters.`,
  },
  causality: {
    intro: [
      'The chi-square says whether two variables are associated, not why. An association can come from a direct cause (X produces F), from a reverse cause (F produces X), from a third variable that moves both (a confounder) or from the way the data were collected (selection). The contingency table cannot tell these cases apart: that takes an experiment, in which X is assigned at random, or explicit assumptions about how the data came to be.',
      'Bradford Hill’s criteria (1965) list the clues that make a cause plausible: strength of the association, consistency across different studies, specificity, precedence in time, a dose-response gradient, plausibility, experiment. None is enough on its own; statistical dependence is only the starting point.',
    ],
  },
  simpson: {
    intro: (f) => [
      `In the autumn of 1973 the University of California at Berkeley admitted ${EN.pct(f.menRate)} of the men and ${EN.pct(f.womenRate)} of the women who had applied to its six largest departments: a very strong dependence between gender and outcome (χ² = ${EN.num(f.chi2, 1)}, p ≈ ${EN.p(f.p, f.log10p)}). Bickel, Hammel and O’Connell (Science, 1975) looked inside the departments: in ${f.womenAhead} of 6 women were admitted more often than men.`,
      'The confounder was the department. Women had applied mostly to departments with few places and many applications, where everybody was rejected more often; men mostly to the easy ones. Adding up the departments mixes two different things, and the total tells a story that no department tells: this is Simpson’s paradox.',
      `The Cochran-Mantel-Haenszel test measures the association between gender and outcome holding the department fixed. Over the six departments it is ${EN.num(f.cmh.statistic, 4)}, p = ${EN.p(f.cmh.p)}: within the departments independence is not rejected, and the common odds ratio of men against women, ${EN.num(f.cmh.oddsRatio, 3)}, is close to 1 (if anything slightly in favour of women).`,
    ],
    chartTitle: 'Share of admitted applicants by gender in every department and in the six together',
    tableTitle: 'The applications, the admitted and the test of every department',
    cols: { department: 'Department', men: 'Men', menRate: 'admitted', women: 'Women', womenRate: 'admitted', p: 'p (Fisher)' },
    all: 'All together',
    source: `Data: Bickel, Hammel and O’Connell, "Sex Bias in Graduate Admissions: Data from Berkeley", Science 187 (1975); the dataset UCBAdmissions of R. The departments are the six largest, ${UCB.departments.join(', ')}.`,
  },
  trySimpson: {
    intro: 'Choose a department or all together: the 2 × 2 table and its test change. The same question has two answers, and the right one depends on the comparison that makes sense: it is the department that decides the admission.',
    chooseLabel: 'Table',
    all: 'All together',
    department: (d) => `Department ${d}`,
    rows: ['Men', 'Women'],
    cols: ['Admitted', 'Rejected'],
    result: (s, rates) => `Admitted: men ${EN.pct(rates[0])}, women ${EN.pct(rates[1])}. χ² = ${EN.num(s.chi2, 2)}, p ≈ ${EN.p(s.p, s.log10p)}; Fisher p = ${EN.p(s.fisher.p)}. ${s.p < SIGNIFICANCE ? 'At 5% gender and outcome turn out dependent.' : 'At 5% the independence of gender and outcome is not rejected.'}`,
  },
  security: {
    paras: [
      'In security data the same traps are an everyday matter. The protocol does not "cause" the attacks: it is the attack that picks the protocol, by the way it is built (smurf uses ICMP because it exploits the replies to pings), so the arrow, if there is one, goes from the class to the protocol. And the proportions of NSL-KDD are not those of a real network: the authors selected the records by level of difficulty, and in the test set attacks are more than half of the connections. The associations measured hold for this sample; on another network, with another base rate of attacks, they could change.',
      'A typical confounder: if the alarms of an IDS seem more frequent at night, it may be that the night is more dangerous, or that at night mostly automatic traffic runs (backups, scheduled scans) that the IDS flags at any hour. To tell the two explanations apart one must stratify by kind of traffic, as Berkeley by department; to speak of a cause, change one thing at a time, for example comparing two rules with an A/B test.',
      'Finally direction and selection. An association between "took the training" and "does not click the phishing", like the one of the example of section 1.5, does not prove that the training works, if those who took it were the most careful employees anyway. The right experiment assigns the training at random, and only then can the dependence in the table be read as an effect.',
    ],
  },
  tests: {
    intro: `The hypothesis tests of the page, at the significance level α = ${EN.num(SIGNIFICANCE, 2)}. The expected result is the one theory or the known data predict; where it depends on the sample, the column says so.`,
    cols: { subject: 'What is checked', hypothesis: 'Null hypothesis H0', statistic: 'Statistic', p: 'p-value', verdict: 'Result', expected: 'Expected' },
    rows: {
      chi2: (pair) => ({ subject: `NSL-KDD, ${pair.x} and ${pair.f} (chi-square)`, hypothesis: `${pair.x} and ${pair.f} are independent` }),
      g: (pair) => ({ subject: `NSL-KDD, ${pair.x} and ${pair.f} (G)`, hypothesis: 'The same, with the likelihood ratio' }),
      permutation: (n) => ({ subject: `Permutation over ${n} connections`, hypothesis: 'Shuffled F produces chi-squares as large as the observed one' }),
      fisher: (n) => ({ subject: `Sample of ${n} connections (Fisher)`, hypothesis: 'TCP and attack are independent' }),
      dependence: (t) => ({ subject: `Simulated logins, θ = ${EN.num(t, 2)}`, hypothesis: 'Time slot and outcome are independent' }),
      berkeley: { subject: 'Berkeley, six departments together', hypothesis: 'Gender and outcome are independent' },
      cmh: { subject: 'Berkeley, department by department (CMH)', hypothesis: 'Independence within every department' },
    },
    verdicts: { reject: 'H0 rejected', accept: 'H0 not rejected' },
    expected: { reject: 'rejected', accept: 'not rejected', depends: 'depends on the sample', theta: (t) => (t === 0 ? 'not rejected (95% of the times)' : 'rejected with n large enough') },
    statNames: { 'χ²': 'χ²', G: 'G', OR: 'odds ratio', CMH: 'CMH' },
    pending: 'Running: the permutation test of section 1.8 is still shuffling.',
  },
  history: {
    intro: 'From Pearson to intrusion detection systems, the ideas used in the homework in chronological order.',
    items: [
      { year: '1900', title: 'Pearson', text: 'Publishes the chi-square criterion in the Philosophical Magazine: the distance between observed and expected frequencies, with its asymptotic law.' },
      { year: '1900-1903', title: 'Yule', text: 'Studies the association of attributes and its coefficient Q, and notes that joining different groups can reverse an association: the paradox that will take Simpson’s name.' },
      { year: '1904', title: 'Pearson', text: 'On the Theory of Contingency: two-way tables and the contingency coefficient.' },
      { year: '1922', title: 'Fisher', text: 'Shows that an r × c table has (r - 1)(c - 1) degrees of freedom, not r c - 1 as Pearson thought: estimating the margins uses some up.' },
      { year: '1934', title: 'Yates', text: 'Proposes the continuity correction for the chi-square of 2 × 2 tables with small numbers.' },
      { year: '1935', title: 'Fisher', text: 'In The Design of Experiments the lady tasting tea: the exact test for 2 × 2 tables, found in parallel by Irwin and by Yates.' },
      { year: '1938', title: 'Wilks', text: 'The theorem on the asymptotic law of the likelihood ratio, from which the G test follows.' },
      { year: '1946', title: 'Cramér', text: 'In the Mathematical Methods of Statistics the coefficient V, the strength of the association whatever N.' },
      { year: '1951', title: 'Simpson', text: 'The Interpretation of Interaction in Contingency Tables: associations reversing when different strata are added up.' },
      { year: '1954', title: 'Cochran', text: 'Some Methods for Strengthening the Common χ² Tests: the practical rule on expected frequencies below 5 and the tests for stratified tables.' },
      { year: '1959', title: 'Mantel and Haenszel', text: 'The test for the association within strata, born for case-control studies of cancer.' },
      { year: '1965', title: 'Bradford Hill', text: 'Association or Causation?: the criteria to judge whether an association can be a cause.' },
      { year: '1973', title: 'Haberman', text: 'The adjusted residuals for contingency tables, which read as standard normals.' },
      { year: '1975', title: 'Bickel, Hammel and O’Connell', text: 'The Berkeley admissions in Science: Simpson’s paradox in a real and famous case.' },
      { year: '1999', title: 'KDD Cup', text: 'The data of the DARPA 1998 evaluation become the intrusion detection contest of the KDD Cup.' },
      { year: '2000', title: 'Pearl', text: 'Causality: a formal language (graphs, the do operator) to tell association from cause.' },
      { year: '2009', title: 'Tavallaee, Bagheri, Lu and Ghorbani', text: 'A Detailed Analysis of the KDD CUP 99 Data Set: NSL-KDD, without the repeated records and with the test set used here.' },
    ],
    after: 'The history runs on two tracks that the homework crosses: the one of the test (Pearson, Fisher, Yates, Cramér) and the one of interpretation (Yule, Simpson, Hill, Pearl). The first says whether there is a link, the second what can be concluded from it.',
  },
  conclusion: {
    where: (c, names) => {
      const cell = (x) => `${names.x[x.i]} with ${names.f[x.j]}`;
      const parts = [];
      if (c.above[0]) parts.push(`${cell(c.above[0])} far above the expected value (${EN.num(c.above[0].z, 1)})`);
      if (c.below[0]) parts.push(`${cell(c.below[0])} far below (${EN.num(c.below[0].z, 1)})`);
      return parts.length ? listOf(parts, 'and') : 'in no cell in particular';
    },
    paras: (f) => [
      `Over the ${EN.int(f.N)} connections of NSL-KDD the contingency table of ${f.pair.x} and ${f.pair.f}, built from the records, shows conditional profiles far from the marginal; the expected frequencies under independence are far enough from the data for a chi-square of ${EN.num(f.chi2, 1)} with ${degrees(f.df)}, p ≈ ${EN.p(f.p, f.log10p)}. ${f.p < SIGNIFICANCE ? 'The two variables are statistically dependent' : 'Independence is not rejected'}; the G test reaches the same verdict, and Cochran’s rule is ${f.cochran ? 'satisfied' : 'violated (better merge the rare levels)'}.`,
      `The dependence has ${effectEn[f.effect]} strength (V = ${EN.num(f.V, 3)}), and the residuals say where it lies: ${f.where}. With tens of thousands of records significance is a given; strength and residuals are what whoever writes a rule needs.`,
      `Association is not a cause. At Berkeley the dependence between gender and outcome (p ≈ ${EN.p(f.berkeley.p, f.berkeley.log10p)}) disappears within the departments (Cochran-Mantel-Haenszel, p = ${EN.p(f.cmh.p)}): the confounder was the department chosen. In security data the same cautions hold: the direction of the arrows, confounders such as the kind of traffic, and a dataset whose proportions were chosen by its authors.`,
    ],
  },
  legends: {
    observed: 'observed',
    expected: 'expected under independence',
    shuffles: 'chi-squares of the shuffles',
    density: 'chi-square density',
    observedChi2: 'observed chi-square',
    pValue: 'p-value',
    alpha: 'α = 0.05',
    men: 'men',
    women: 'women',
  },
  tips: {
    conditional: (x, f, count, share, marginal) => `${x}, ${f}: ${EN.int(count)} connections, ${EN.pct(share)} of the ${x} ones (among all: ${EN.pct(marginal)})`,
    marginal: (f, share, total) => `All the connections, ${f}: ${EN.pct(share)} (${EN.int(total)})`,
    expected: (x, f, o, e) => [`${x}, ${f}`, o !== null && `observed ${EN.int(o)}`, e !== null && `expected ${EN.num(e, 1)}`].filter(Boolean).join(': ').replace(': expected', ', expected'),
    shuffles: (from, to, count, share) => `Chi-square from ${EN.num(from, 1)} to ${EN.num(to, 1)}: ${EN.int(count)} shuffles (${EN.pct(share)})`,
    dependence: (r) => `n = ${EN.int(r.n)}: χ² ${EN.num(r.chi2, 1)}, p ≈ ${EN.p(r.p, r.log10p)}, V ${EN.num(r.V, 3)}`,
    simpson: (r, show) => {
      const name = r.key === 'all' ? 'All the departments' : `Department ${r.key}`;
      const parts = [show.men && `men ${EN.pct(r.menRate)} of ${EN.int(r.men)}`, show.women && `women ${EN.pct(r.womenRate)} of ${EN.int(r.women)}`].filter(Boolean);
      return parts.length ? `${name}: ${parts.join(', ')}` : null;
    },
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English, with the NSL-KDD data inside: after extracting the archive it opens with a double click on index.html, even offline. With node homework6.js it prints the table, the frequencies, the expected values, the tests, the residuals, the permutation test, Berkeley and the checks in the terminal; --x, --f, --merge, --seed, --sample and --perms change the parameters.',
    contents: 'Contents: index.html, style.css, homework6.js (data, computations, charts and command line), app.js (interface and texts), README.txt.',
    zip: 'Download homework6',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'Statistical independence: the contingency table, the expected frequencies and the chi-square test on real security data, and the difference between association and causation.',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
  },
};

const HW6_TEXTS = { it, en };

return { originalAssignment, HW6_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw6/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework6.js, con i record di NSL-KDD); i pezzi di pagina e
// chi costruisce i grafici sono quelli del kit (chartkit/kitPage.js). La
// build (build/homework-standalone.js) lo unisce a view.js, guides.js e
// texts.js in un unico app.js, uno script classico che si apre anche da
// file:// con un doppio clic su index.html.
//
// Ogni calcolo dura pochi millisecondi: il test di permutazione avanza un
// poco a ogni fotogramma, cosi' l'istogramma cresce sotto gli occhi.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
const hw = Homework6;
const view = view$;
const { GUIDES } = guides$;
const { HW6_TEXTS, originalAssignment } = texts$;
const kit = kitDom$;
const { el: h } = kitEl$;
const { chartMaker, choices, fill, refresh, slider } = kitPage$;

const HEADINGS = ['h2', 'h3', 'h4'];
const LANGUAGES = ['it', 'en'];

const PALETTES = {
  light: hw.DEFAULT_PALETTE,
  dark: {
    background: '#161616',
    text: '#d6d6d6',
    grid: '#262626',
    bars: '#7986cb',
    reference: '#ff6b81',
    highlight: '#ff6b81',
    series: ['#7986cb', '#ff6b81', '#4fb39c', '#ffca28', '#ba68c8', '#4dd0e1', '#9e9e9e', '#bcaaa4', '#d4e157', '#ffa726', '#64b5f6', '#f06292'],
  },
};
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const palette = () => (darkQuery.matches ? PALETTES.dark : PALETTES.light);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// I campi non devono passare per correttori o completamenti.
const PRIVATE_FIELD = {
  autocomplete: 'off',
  autocorrect: 'off',
  autocapitalize: 'none',
  spellcheck: 'false',
  'data-gramm': 'false',
  'data-lpignore': 'true',
};

// ---------------------------------------------------------------------------
// Stato
// ---------------------------------------------------------------------------

// Si apre sempre in inglese, come la pagina sul sito; IT / EN cambia lingua
// finche' la pagina resta aperta, senza salvare la scelta. Il sito, aprendo
// la versione online, passa nell'indirizzo la lingua che si stava leggendo.
function initialLanguage() {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  return LANGUAGES.includes(fromUrl) ? fromUrl : 'en';
}

const startCells = () => view.TRY_COUNTS.map((row) => row.map(String));

const state = {
  lang: initialLanguage(),
  // la coppia (X, F) della sezione 1
  choice: { x: hw.DEFAULT_PAIR.x, f: hw.DEFAULT_PAIR.f, merge: false },
  profile: 'rows',
  // la modalita' di X del grafico di 1.4: null, quella della cella piu' lontana dall'indipendenza
  expectedRow: null,
  tryTable: { mode: 'grid', cells: startCells(), pairs: null, header: false },
  small: { n: view.SMALL_DEFAULT, draw: 0 },
  perm: { n: view.PERMUTATION_DEFAULT.n, B: view.PERMUTATION_DEFAULT.B, draw: 0 },
  dependence: { theta: hw.THETAS.indexOf(view.DEPENDENCE_DEFAULT.theta), n: hw.DEPENDENCE_SIZES.indexOf(view.DEPENDENCE_DEFAULT.n), alpha: hw.SIGNIFICANCE },
  simpson: 'all',
};
let text = HW6_TEXTS[state.lang];
const regions = {};
let pair = null; // { key, codes, s, choice }
let checkRows = null;
// il test di permutazione: il fotogramma in attesa, il risultato dell'ultima corsa finita
const perm = { frame: 0, result: null, fig: null, line: null };

// ---------------------------------------------------------------------------
// I pezzi di pagina e i grafici
// ---------------------------------------------------------------------------

const paras = (list) => (Array.isArray(list) ? list : [list]).filter(Boolean).map((t) => h('p', { text: t }));
const title = (id, level, label) => h(HEADINGS[level], { id, tabindex: -1, class: 'anchor', text: label });
const subtitle = (label) => h('p', { class: 'table-title' }, h('strong', { text: label }));
const check = (ok, label) => h('p', { class: ok ? 'check is-ok' : 'check is-bad' }, h('strong', { text: label }));
const formulas = (content) => h('pre', { text: content });
const caption = (...children) => h('div', { class: 'caption line', 'aria-live': 'polite' }, children);
const range = (n) => Array.from({ length: n }, (_, i) => i);

// the charts of the program, each with its guide and with what its legend hides, remembered by its name ('section/figure', as on the page)
const { figure, keep } = chartMaker({ lib: hw, schedule: view.scheduleFrameJob, guides: GUIDES, lang: () => state.lang, palette });
const { partsOf, hideParts } = kit;

/**
 * A table: column headers, then rows of cells, each { text | node, class?,
 * head?, part? } (head: a row header, th); `id` for a table tied to a
 * chart (view.LINKED_TABLES). `columns` gives the part of the chart each
 * column belongs to: hideParts() hides them with their part of the chart.
 */
function table(className, headers, rows, id = null, columns = []) {
  return h(
    'table',
    { id, class: `table ${className}` },
    h('thead', null, h('tr', null, headers.map((x, i) => h('th', { scope: 'col', text: x, 'data-part': columns[i] || null })))),
    h(
      'tbody',
      null,
      rows.map((row) => h(
        'tr',
        { class: row.class || null },
        row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { scope: cell.head ? 'row' : null, 'data-label': cell.head ? null : headers[i], class: cell.class || null, 'data-part': columns[i] || null, 'data-diff': cell.diff ? 'true' : null }, cell.node || cell.text)),
      )),
    ),
  );
}

/**
 * A two-way table: the levels of X on the rows, those of F on the columns,
 * with the totals when `totals` gives them ({ row(i), col(j), all }).
 * `colPart(j)` names the part of a chart a column belongs to (the legend
 * hides it); `cellClass` colours the residuals.
 */
function matrix({ id = null, caption: label = null, corner = '', rows, cols, rowName, colName, cell, cellClass = null, totals = null, totalLabel = '', className = '', colPart = null, marginRow = null }) {
  const part = (j) => (colPart ? colPart(j) : null);
  const el = h(
    'table',
    { id, class: `table compact matrix ${className}` },
    h('thead', null, h('tr', null, h('th', { scope: 'col', text: corner }), cols.map((j) => h('th', { scope: 'col', text: colName(j), 'data-part': part(j) })), totals && h('th', { scope: 'col', class: 'total', text: totalLabel }))),
    h(
      'tbody',
      null,
      rows.map((i) => h('tr', null, h('th', { scope: 'row', text: rowName(i) }), cols.map((j) => h('td', { class: (cellClass && cellClass(i, j)) || null, 'data-part': part(j), text: cell(i, j) })), totals && h('td', { class: 'total', text: totals.row(i) }))),
      marginRow && h('tr', { class: 'margin-row' }, h('th', { scope: 'row', text: marginRow.name }), cols.map((j) => h('td', { 'data-part': part(j), text: marginRow.cell(j) })), totals && h('td', { class: 'total', text: marginRow.total })),
    ),
    totals && totals.col && h('tfoot', null, h('tr', null, h('th', { scope: 'row', text: totalLabel }), cols.map((j) => h('td', { 'data-part': part(j), text: totals.col(j) })), h('td', { class: 'total', text: totals.all }))),
  );
  return [label && subtitle(label), h('div', { class: 'scroll' }, el)];
}

// ---------------------------------------------------------------------------
// La coppia (X, F) e i suoi numeri
// ---------------------------------------------------------------------------

function computePair() {
  const { x, f, merge } = state.choice;
  // other levels of F: what the legend of the bars had hidden is no longer there
  if (pair && (pair.choice.f !== f || pair.choice.merge !== merge)) keep('frequencies/profiles').clear();
  const codes = hw.pairCodes(x, f, { merge });
  const s = hw.tableStats(hw.contingency(codes.x, codes.f, codes.xLevels.length, codes.fLevels.length));
  pair = { key: `${x}|${f}|${merge ? 1 : 0}`, codes, s, choice: { ...state.choice } };
}

const names = () => view.pairNames(pair.codes, text);
const varNames = () => ({ x: text.names.variables[pair.choice.x], f: text.names.variables[pair.choice.f] });
const corner = () => `${varNames().x} \\ ${varNames().f}`;

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  return h(
    'section',
    { class: 'section' },
    title('hw6-assignment', 0, text.sections.assignment),
    paras(text.assignment.intro),
    h(
      'details',
      { class: 'original', open: true },
      h('summary', { text: text.assignment.originalTitle }),
      h('p', { class: 'note', text: text.assignment.originalNote }),
      h('blockquote', { lang: 'en' }, originalAssignment().map((block) => (block.type === 'title' ? h('p', null, h('strong', { text: block.text })) : h('p', { text: block.text })))),
    ),
  );
}

// ---------------------------------------------------------------------------
// 1.1 Il dataset e la scelta di X e F
// ---------------------------------------------------------------------------

function datasetBlock() {
  const D = text.dataset;
  const F = text.fmt;
  const variables = hw.VARIABLES.map((v) => [v, text.names.variables[v]]);
  let xChoices = null;
  let fChoices = null;
  // X e F devono essere diverse: scegliere per X la variabile di F le scambia
  const choose = (axis) => (v) => {
    const other = axis === 'x' ? 'f' : 'x';
    if (v === state.choice[other]) state.choice[other] = state.choice[axis];
    state.choice[axis] = v;
    xChoices.set(state.choice.x);
    fChoices.set(state.choice.f);
    changePair();
  };
  xChoices = choices('pair-x', D.xLabel, variables, state.choice.x, choose('x'));
  fChoices = choices('pair-f', D.fLabel, variables, state.choice.f, choose('f'));
  const merge = h('button', {
    type: 'button',
    class: 'btn alt',
    'aria-pressed': String(state.choice.merge),
    text: D.mergeLabel,
    onclick: () => {
      state.choice.merge = !state.choice.merge;
      merge.setAttribute('aria-pressed', String(state.choice.merge));
      changePair();
      updatePairs();
    },
  });
  const records = hw.firstRecords(8);
  const flagLevels = hw.variableLevels('flag');
  const flagCounts = new Array(flagLevels.length).fill(0);
  for (const v of hw.variableCodes('flag')) flagCounts[v]++;
  return [
    h('p', { text: D.intro }),
    xChoices,
    fChoices,
    h('div', { class: 'choices', role: 'group', 'aria-label': D.levelsLabel }, h('span', { class: 'choices-label', text: D.levelsLabel }), merge),
    subtitle(D.sampleTitle),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact',
        ['n', 'protocol', 'service', 'flag', 'label', 'class'].map((k) => D.sampleCols[k]),
        records.map((r, i) => ({ cells: [{ head: true, text: String(i + 1) }, { text: r.protocol }, { text: r.service }, { text: r.flag }, { text: r.label }, { text: text.names.classes[r.class] }] })),
      ),
    ),
    h(
      'details',
      { class: 'details' },
      h('summary', { text: D.categoriesTitle }),
      h('p', { text: D.categoriesIntro }),
      h(
        'div',
        { class: 'scroll' },
        table(
          'compact',
          ['label', 'count', 'category', 'source'].map((k) => D.categoryCols[k]),
          hw.labelCounts().map((l) => ({ cells: [{ head: true, text: l.label }, { text: F.int(l.count) }, { text: text.names.classes[l.category] }, { text: D.sources[l.source] }] })),
        ),
      ),
    ),
    h(
      'details',
      { class: 'details' },
      h('summary', { text: D.flagsTitle }),
      h(
        'div',
        { class: 'scroll' },
        table(
          'compact',
          [D.sampleCols.flag, D.categoryCols.count, ''],
          flagLevels.map((flag, i) => ({ cells: [{ head: true, text: flag }, { text: F.int(flagCounts[i]) }, { text: D.flags[flag] }] })),
        ),
      ),
    ),
    h('p', { class: 'note', text: D.citation }),
    h('p', { class: 'buttons' }, h('a', { href: hw.DATA_SOURCE.url, target: '_blank', rel: 'noopener noreferrer', text: D.datasetLink }), h('a', { href: hw.DATA_SOURCE.paperUrl, target: '_blank', rel: 'noopener noreferrer', text: D.paperLink })),
  ];
}

// ---------------------------------------------------------------------------
// 1.2 - 1.5: la tabella, le frequenze, le attese, il chi quadrato
// ---------------------------------------------------------------------------

function contingencyBlock() {
  const T = text.table;
  const F = text.fmt;
  const { s } = pair;
  const n = names();
  const empty = [];
  for (const i of s.rows) for (const j of s.cols) if (s.counts[i][j] === 0) empty.push(`${n.x[i]} / ${n.f[j]}`);
  return [
    h('p', { text: T.intro }),
    formulas(T.formulas),
    matrix({
      caption: T.title(varNames().x, varNames().f),
      corner: corner(),
      rows: range(s.counts.length),
      cols: range(s.counts[0].length),
      rowName: (i) => n.x[i],
      colName: (j) => n.f[j],
      cell: (i, j) => F.int(s.counts[i][j]),
      cellClass: (i, j) => (s.counts[i][j] === 0 ? 'is-zero' : null),
      totals: { row: (i) => F.int(s.rowTotals[i]), col: (j) => F.int(s.colTotals[j]), all: F.int(s.N) },
      totalLabel: text.ui.total,
    }),
    empty.length > 0 && h('p', { text: T.empty(empty.slice(0, 8).join(', ') + (empty.length > 8 ? ', ...' : '')) }),
  ];
}

function marginalTable(label, levels, totals, shares) {
  const C = text.frequencies.marginalCols;
  const F = text.fmt;
  return h('div', null, subtitle(label), h('div', { class: 'scroll' }, table('compact num', [C.level, C.count, C.share], levels.map((name, i) => ({ cells: [{ head: true, text: name }, { text: F.int(totals[i]) }, { text: F.pct(shares[i]) }] })))));
}

function frequenciesBlock() {
  const Q = text.frequencies;
  const F = text.fmt;
  const { s } = pair;
  const n = names();
  const items = view.legends.conditional(s, n);
  const profilesRegion = h('div');
  const colPart = (j) => `seg:${s.cols.indexOf(j)}`;
  const drawProfiles = () => {
    const rows = state.profile === 'rows';
    const content = rows
      ? matrix({
        id: view.LINKED_TABLES.profiles,
        caption: Q.rowsTitle,
        corner: corner(),
        rows: s.rows,
        cols: s.cols,
        rowName: (i) => n.x[i],
        colName: (j) => n.f[j],
        cell: (i, j) => F.pct(s.rowProfiles[i][j]),
        totals: { row: (i) => F.int(s.rowTotals[i]) },
        totalLabel: Q.marginalCols.count,
        colPart,
        marginRow: { name: text.names.all, cell: (j) => F.pct(s.colShares[j]), total: F.int(s.N) },
      })
      : matrix({
        caption: Q.colsTitle,
        corner: corner(),
        rows: s.rows,
        cols: s.cols,
        rowName: (i) => n.x[i],
        colName: (j) => n.f[j],
        cell: (i, j) => F.pct(s.colProfiles[i][j]),
        totals: { row: (i) => F.pct(s.rowShares[i]), col: (j) => F.int(s.colTotals[j]), all: F.int(s.N) },
        totalLabel: text.names.all,
        colPart,
      });
    fill(profilesRegion, content);
    hideParts(profilesRegion, partsOf(items, keep('frequencies/profiles')));
  };
  drawProfiles();
  const gap = view.profileGap(s);
  return [
    h('p', { text: Q.intro }),
    formulas(Q.formulas),
    h('div', { class: 'pair' }, marginalTable(Q.marginalTitle(varNames().x), s.rows.map((i) => n.x[i]), s.rows.map((i) => s.rowTotals[i]), s.rows.map((i) => s.rowShares[i])), marginalTable(Q.marginalTitle(varNames().f), s.cols.map((j) => n.f[j]), s.cols.map((j) => s.colTotals[j]), s.cols.map((j) => s.colShares[j]))),
    choices('profile', Q.profileLabel, [['rows', Q.profiles.rows], ['cols', Q.profiles.cols]], state.profile, (v) => {
      state.profile = v;
      drawProfiles();
    }),
    profilesRegion,
    h(
      'div',
      { class: 'charts' },
      figure('frequencies/profiles', Q.chartTitle, hw.drawStackedBars, view.conditionalChart(s, n, text), {
        tip: view.tips.conditional(s, n, text.tips),
        items,
        link: view.links.profiles,
        onHide: (parts) => hideParts(profilesRegion, parts),
      }),
    ),
    gap && h('p', { text: Q.after({ x: n.x[gap.i], f: n.f[gap.j], share: gap.share, marginal: gap.marginal }) }),
  ];
}

function expectedBlock() {
  const E = text.expected;
  const F = text.fmt;
  const { s } = pair;
  const n = names();
  const extreme = view.extremeCell(s);
  if (state.expectedRow === null || !s.rows.includes(state.expectedRow)) state.expectedRow = extreme ? extreme.i : s.rows[0];
  const items = view.legends.expected(text);
  const compareRegion = h('div');
  let fig = null;
  const hideCompare = (parts) => {
    hideParts(compareRegion, parts);
    for (const el of compareRegion.querySelectorAll('[data-diff]')) el.hidden = parts.includes('series:0') || parts.includes('series:1');
  };
  const drawRow = () => {
    const row = state.expectedRow;
    fill(
      compareRegion,
      h(
        'div',
        { class: 'scroll' },
        table(
          'compact num',
          [E.cols.level, E.cols.observed, E.cols.expected, E.cols.difference],
          s.cols.map((j) => ({ cells: [{ head: true, text: n.f[j] }, { text: F.int(s.counts[row][j]) }, { text: F.num(s.expected[row][j], 1) }, { text: F.num(s.counts[row][j] - s.expected[row][j], 1), diff: true }] })),
          view.LINKED_TABLES.expected,
          [null, 'series:0', 'series:1', null],
        ),
      ),
    );
    // l'intestazione della differenza sparisce con le sue celle
    compareRegion.querySelector('thead th:last-child').dataset.diff = 'true';
    hideCompare(partsOf(items, keep('expected/bars')));
    if (fig) refresh(fig, E.chartTitle(n.x[row]), view.expectedChart(s, row, n, F.decimal), view.tips.expected(s, row, n, text.tips));
  };
  drawRow();
  fig = figure('expected/bars', E.chartTitle(n.x[state.expectedRow]), hw.drawGroupedBars, view.expectedChart(s, state.expectedRow, n, F.decimal), {
    tip: view.tips.expected(s, state.expectedRow, n, text.tips),
    items,
    link: view.links.expected,
    onHide: hideCompare,
  });
  return [
    h('p', { text: E.intro }),
    formulas(E.formulas),
    matrix({
      caption: E.tableTitle,
      corner: corner(),
      rows: range(s.counts.length),
      cols: range(s.counts[0].length),
      rowName: (i) => n.x[i],
      colName: (j) => n.f[j],
      cell: (i, j) => F.num(s.expected[i][j], 1),
      totals: { row: (i) => F.int(s.rowTotals[i]), col: (j) => F.int(s.colTotals[j]), all: F.int(s.N) },
      totalLabel: text.ui.total,
    }),
    h('p', { class: 'note', text: E.note }),
    choices('expected-row', E.chooseLabel, s.rows.map((i) => [i, n.x[i]]), state.expectedRow, (v) => {
      state.expectedRow = v;
      drawRow();
    }),
    compareRegion,
    h('div', { class: 'charts' }, fig),
    extreme && h('p', { text: E.after({ x: n.x[extreme.i], f: n.f[extreme.j], o: extreme.o, e: extreme.e }) }),
  ];
}

function chi2Block() {
  const C = text.chi2;
  const F = text.fmt;
  const { s } = pair;
  const n = names();
  if (!s.testable) return h('p', { text: C.notTestable });
  return [
    h('p', { text: C.intro }),
    formulas(C.formulas),
    matrix({
      caption: C.contributionsTitle,
      corner: corner(),
      rows: s.rows,
      cols: s.cols,
      rowName: (i) => n.x[i],
      colName: (j) => n.f[j],
      cell: (i, j) => F.num(s.contributions[i][j], 2),
      totals: {
        row: (i) => F.num(s.cols.reduce((a, j) => a + s.contributions[i][j], 0), 2),
        col: (j) => F.num(s.rows.reduce((a, i) => a + s.contributions[i][j], 0), 2),
        all: F.num(s.chi2, 2),
      },
      totalLabel: text.ui.total,
    }),
    h('p', { class: 'caption line' }, h('strong', { text: C.result(s) })),
    h('p', { text: C.decision(s) }),
    h('p', { text: C.after }),
  ];
}

// --- Prova: la vostra tabella ----------------------------------------------------------------

function tryTableBlock() {
  const T = text.tryTable;
  const t = state.tryTable;
  const editor = h('div');
  const result = h('div');
  const rowName = (i) => (i < T.exampleNames.x.length ? T.exampleNames.x[i] : T.rowName(i));
  const colName = (j) => (j < T.exampleNames.f.length ? T.exampleNames.f[j] : T.colName(j));
  const pairsText = () => (t.pairs === null ? T.examplePairs : t.pairs);

  const showResult = () => {
    const F = text.fmt;
    const read = t.mode === 'grid' ? view.readGrid(t.cells) : view.readPairs(pairsText(), t.header);
    if (t.mode === 'pairs') {
      const help = editor.querySelector('#hw6-pairs-help');
      if (help) help.textContent = read.ok ? T.records(read.records) : '';
      const area = editor.querySelector('textarea');
      if (area) area.setAttribute('aria-invalid', String(!read.ok));
    }
    if (!read.ok) {
      const m = T.errors[read.error];
      fill(result, h('p', { class: 'field-error', role: 'alert', text: typeof m === 'function' ? m(read.line, read.text) : m }));
      return;
    }
    const s = read.s;
    const nm = read.xLevels ? { x: read.xLevels, f: read.fLevels } : { x: t.cells.map((_, i) => rowName(i)), f: t.cells[0].map((_, j) => colName(j)) };
    const head = t.mode === 'grid' ? `${T.xName} \\ ${T.fName}` : 'X \\ F';
    fill(
      result,
      t.mode === 'pairs' &&
        matrix({
          corner: head,
          rows: range(s.counts.length),
          cols: range(s.counts[0].length),
          rowName: (i) => nm.x[i],
          colName: (j) => nm.f[j],
          cell: (i, j) => F.int(s.counts[i][j]),
          totals: { row: (i) => F.int(s.rowTotals[i]), col: (j) => F.int(s.colTotals[j]), all: F.int(s.N) },
          totalLabel: text.ui.total,
        }),
      matrix({
        caption: text.expected.tableTitle,
        corner: head,
        rows: range(s.counts.length),
        cols: range(s.counts[0].length),
        rowName: (i) => nm.x[i],
        colName: (j) => nm.f[j],
        cell: (i, j) => (s.rowTotals[i] > 0 && s.colTotals[j] > 0 ? F.num(s.expected[i][j], 2) : '-'),
        cellClass: (i, j) => (s.rowTotals[i] > 0 && s.colTotals[j] > 0 && s.expected[i][j] < 5 ? 'is-small' : null),
      }),
      caption(h('p', null, h('strong', { text: T.result(s) }), ` ${T.verdict(s)}`), !s.small.cochran && h('p', { text: T.small(s) }), s.two && h('p', { text: T.twoByTwo(s) })),
    );
  };

  const drawEditor = () => {
    if (t.mode === 'grid') {
      const grid = h(
        'table',
        { class: 'table compact grid' },
        h('thead', null, h('tr', null, h('th', { scope: 'col', text: `${T.xName} \\ ${T.fName}` }), t.cells[0].map((_, j) => h('th', { scope: 'col', text: colName(j) })))),
        h(
          'tbody',
          null,
          t.cells.map((row, i) => h(
            'tr',
            null,
            h('th', { scope: 'row', text: rowName(i) }),
            row.map((v, j) => {
              const input = h('input', {
                type: 'text',
                inputmode: 'numeric',
                maxlength: 7,
                ...PRIVATE_FIELD,
                value: v,
                'aria-label': T.cellLabel(rowName(i), colName(j)),
                'aria-invalid': String(!hw.parseInteger(v, hw.LIMITS.cell).ok),
                oninput: (e) => {
                  t.cells[i][j] = e.target.value.slice(0, 7);
                  input.setAttribute('aria-invalid', String(!hw.parseInteger(t.cells[i][j], hw.LIMITS.cell).ok));
                  showResult();
                },
              });
              return h('td', null, input);
            }),
          )),
        ),
      );
      const reshape = (change) => () => {
        change();
        drawEditor();
        showResult();
      };
      const rows = t.cells.length;
      const cols = t.cells[0].length;
      fill(
        editor,
        h('div', { class: 'scroll' }, grid),
        h(
          'p',
          { class: 'buttons' },
          h('button', { type: 'button', class: 'btn alt', text: T.addRow, disabled: rows >= view.GRID.max, onclick: reshape(() => t.cells.push(t.cells[0].map(() => '0'))) }),
          h('button', { type: 'button', class: 'btn alt', text: T.removeRow, disabled: rows <= view.GRID.min, onclick: reshape(() => t.cells.pop()) }),
          h('button', { type: 'button', class: 'btn alt', text: T.addCol, disabled: cols >= view.GRID.max, onclick: reshape(() => t.cells.forEach((row) => row.push('0'))) }),
          h('button', { type: 'button', class: 'btn alt', text: T.removeCol, disabled: cols <= view.GRID.min, onclick: reshape(() => t.cells.forEach((row) => row.pop())) }),
          h('button', { type: 'button', class: 'btn', text: T.reset, onclick: reset }),
        ),
      );
    } else {
      fill(
        editor,
        h(
          'div',
          { class: 'pairs-input' },
          h('label', { for: 'hw6-pairs-input', text: T.pairsLabel }),
          h('textarea', {
            id: 'hw6-pairs-input',
            rows: 8,
            ...PRIVATE_FIELD,
            'aria-describedby': 'hw6-pairs-help',
            oninput: (e) => {
              t.pairs = e.target.value.slice(0, 2000000);
              showResult();
            },
          }),
          h(
            'label',
            { class: 'checkbox' },
            h('input', {
              type: 'checkbox',
              checked: t.header,
              onchange: (e) => {
                t.header = e.target.checked;
                showResult();
              },
            }),
            ` ${T.headerLabel}`,
          ),
          h('p', { id: 'hw6-pairs-help', class: 'note' }),
          h('p', { class: 'buttons' }, h('button', { type: 'button', class: 'btn', text: T.reset, onclick: reset })),
        ),
      );
      editor.querySelector('textarea').value = pairsText();
    }
  };

  function reset() {
    t.cells = startCells();
    t.pairs = null;
    t.header = false;
    drawEditor();
    showResult();
  }

  drawEditor();
  showResult();
  return h(
    'div',
    { class: 'try' },
    title('hw6-try-table', 2, text.sections.tryTable),
    h('p', { text: T.intro }),
    choices('table-mode', T.modeLabel, [['grid', T.modes.grid], ['pairs', T.modes.pairs]], t.mode, (v) => {
      t.mode = v;
      drawEditor();
      showResult();
    }),
    editor,
    result,
  );
}

// --- 1.6 Il test G, 1.7 le tabelle piccole -----------------------------------------------------

function gtestBlock() {
  const G = text.gtest;
  const { s } = pair;
  if (!s.testable) return h('p', { text: text.chi2.notTestable });
  return [h('p', { text: G.intro }), formulas(G.formulas), h('p', { class: 'caption line' }, h('strong', { text: G.result(s) })), h('p', { text: G.compare(s) })];
}

const smallCounts = () => hw.smallTable(state.small.n, hw.DEFAULT_SEED, state.small.draw);

function smallBlock() {
  const M = text.small;
  const F = text.fmt;
  const { s } = pair;
  const sampleRegion = h('div');
  const drawSample = () => {
    const counts = smallCounts();
    const st = hw.tableStats(counts);
    const cols = [text.names.outcomes.normal, text.names.outcomes.attack];
    fill(
      sampleRegion,
      matrix({
        caption: M.tableTitle(state.small.n),
        rows: [0, 1],
        cols: [0, 1],
        rowName: (i) => M.rows[i],
        colName: (j) => cols[j],
        cell: (i, j) => F.int(counts[i][j]),
        totals: { row: (i) => F.int(st.rowTotals[i]), col: (j) => F.int(st.colTotals[j]), all: F.int(st.N) },
        totalLabel: text.ui.total,
      }),
      caption(st.testable && st.two ? [h('p', null, h('strong', { text: M.result(st) })), h('p', { text: M.cochran(st) })] : h('p', { text: text.chi2.notTestable })),
    );
  };
  drawSample();
  return [
    h('p', { text: M.intro }),
    s.testable && h('p', { text: M.rule(s) }),
    h('p', { text: M.exactIntro }),
    choices('small-n', M.sizeLabel, hw.SMALL_SIZES.map((v) => [v, F.int(v)]), state.small.n, (v) => {
      state.small.n = v;
      drawSample();
      updateTests();
    }),
    h(
      'p',
      { class: 'buttons' },
      h('button', {
        type: 'button',
        class: 'btn alt',
        text: M.newSample,
        onclick: () => {
          state.small.draw += 1;
          drawSample();
          updateTests();
        },
      }),
    ),
    sampleRegion,
    h('p', { text: M.after }),
  ];
}

// --- 1.8 Il test di permutazione ---------------------------------------------------------------

const permKey = () => `${pair.key}|${state.perm.n}|${state.perm.B}|${state.perm.draw}`;

/** Runs the permutation test on a new sample, a slice of shuffles per frame; the chart grows in place. */
function runPermutation() {
  cancelAnimationFrame(perm.frame);
  if (!perm.fig) return;
  const T = text.tryPermutation;
  const F = text.fmt;
  const { n, B, draw } = state.perm;
  const sample = view.permutationSample(pair.codes, n, draw);
  const key = permKey();
  const label = T.chartTitle(F.int(n), sample.s.df);
  const show = (done, values, result) => {
    const chart = view.permutationChart({ done, values, df: sample.s.df, observed: sample.s.chi2 }, F.decimal);
    refresh(perm.fig, label, chart, view.tips.permutation(chart, text.tips));
    perm.fig.kit.setNote(chart.beyond ? T.beyond(sample.s.chi2) : null);
    perm.line.setAttribute('aria-live', result ? 'polite' : 'off');
    if (result) fill(perm.line, h('p', null, h('strong', { text: T.result(result) })), h('p', { text: `${T.agreement(result)} ${T.cochran(sample.s)}`.trim() }));
    else fill(perm.line, h('p', { text: T.running(done, B) }));
  };
  perm.fig.kit.setShown(sample.s.testable);
  if (!sample.s.testable) {
    fill(perm.line, h('p', { text: text.chi2.notTestable }));
    return;
  }
  show(0, new Float64Array(0), null);
  const steps = hw.permutationSteps(sample.x, sample.f, sample.r, sample.c, B, hw.DEFAULT_SEED, { slice: view.permutationSlice(B, reducedMotion()), j: draw });
  const tick = () => {
    const step = steps.next();
    if (step.done) {
      const result = { ...step.value, n };
      perm.result = { key, ...result };
      show(B, result.values, result);
      updateTests();
    } else {
      show(step.value.done, step.value.values, null);
      perm.frame = requestAnimationFrame(tick);
    }
  };
  perm.frame = requestAnimationFrame(tick);
}

function permutationBlock() {
  const T = text.tryPermutation;
  const F = text.fmt;
  perm.fig = figure('tryPermutation/hist', T.chartTitle(F.int(state.perm.n), pair.s.df), hw.drawHistogram, view.permutationChart({ done: 0, values: new Float64Array(0), df: Math.max(1, pair.s.df), observed: 0 }, F.decimal), {
    items: view.legends.permutation(text),
  });
  perm.line = caption();
  const restart = (change) => (v) => {
    change(v);
    runPermutation();
  };
  return [
    paras(text.permutation.intro),
    formulas(text.permutation.formulas),
    h(
      'div',
      { class: 'try' },
      title('hw6-try-permutation', 2, text.sections.tryPermutation),
      h('p', { text: T.intro }),
      choices('perm-n', T.sizeLabel, hw.PERMUTATION_SIZES.map((v) => [v, F.int(v)]), state.perm.n, restart((v) => (state.perm.n = v))),
      choices('perm-count', T.countLabel, hw.PERMUTATION_COUNTS.map((v) => [v, F.int(v)]), state.perm.B, restart((v) => (state.perm.B = v))),
      h(
        'p',
        { class: 'buttons' },
        h('button', { type: 'button', class: 'btn', text: T.run, onclick: () => runPermutation() }),
        h('button', { type: 'button', class: 'btn alt', text: T.again, onclick: restart(() => (state.perm.draw += 1)) }),
      ),
      h('div', { class: 'charts' }, perm.fig),
      perm.line,
    ),
  ];
}

// --- 1.9 Le verifiche ------------------------------------------------------------------------------

function updateVerify() {
  const V = text.checks;
  if (!checkRows) {
    fill(regions.checks, h('p', { text: V.intro }), h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
    return;
  }
  const ok = checkRows.filter((r) => r.ok).length;
  fill(
    regions.checks,
    h('p', { text: V.intro }),
    check(ok === checkRows.length, V.summary(ok, checkRows.length)),
    h(
      'details',
      { class: 'details' },
      h('summary', { text: V.details(checkRows.length) }),
      hw.CHECK_GROUPS.map((group) => [
        subtitle(V.groups[group]),
        table(
          'discussion',
          [V.cols.check, V.cols.expected, V.cols.actual, V.cols.result],
          checkRows
            .filter((r) => r.group === group)
            .map((r) => ({
              cells: [{ head: true, text: r.name }, { node: h('code', { text: r.expected }) }, { node: h('code', { text: r.actual }) }, { class: r.ok ? 'is-ok' : 'is-bad', node: h('span', { 'aria-label': r.ok ? V.ok : V.failed, text: r.ok ? '✓' : '✗' }) }],
            })),
        ),
      ]),
    ),
  );
}

// ---------------------------------------------------------------------------
// 1. Le sezioni del compito
// ---------------------------------------------------------------------------

function taskSection() {
  const S = text.sections;
  regions.contingency = h('div');
  regions.frequencies = h('div');
  regions.expected = h('div');
  regions.chi2 = h('div');
  regions.gtest = h('div');
  regions.small = h('div');
  regions.permutation = h('div');
  regions.checks = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw6-task', 0, S.task),
    paras(text.task.intro),
    title('hw6-dataset', 1, S.dataset),
    datasetBlock(),
    title('hw6-table', 1, S.table),
    regions.contingency,
    title('hw6-frequencies', 1, S.frequencies),
    regions.frequencies,
    title('hw6-expected', 1, S.expected),
    regions.expected,
    title('hw6-chi2', 1, S.chi2),
    regions.chi2,
    tryTableBlock(),
    title('hw6-gtest', 1, S.gtest),
    regions.gtest,
    title('hw6-small', 1, S.small),
    regions.small,
    title('hw6-permutation', 1, S.permutation),
    regions.permutation,
    title('hw6-checks', 1, S.checks),
    regions.checks,
  );
}

// ---------------------------------------------------------------------------
// 2. La teoria, 3. l'interpretazione
// ---------------------------------------------------------------------------

function theorySection() {
  const T = text.theory;
  return h('section', { class: 'section' }, title('hw6-theory', 0, text.sections.theory), paras(T.paras), formulas(T.formulas), paras(T.after));
}

function decisionBlock() {
  const { s } = pair;
  return s.testable ? paras(text.decision.paras(s, varNames())) : h('p', { text: text.chi2.notTestable });
}

function residualsBlock() {
  const R = text.residuals;
  const F = text.fmt;
  const { s } = pair;
  const n = names();
  if (!s.testable) return h('p', { text: text.chi2.notTestable });
  const c = pair.choice;
  const protocolClass = (c.x === 'protocol' && c.f === 'class') || (c.x === 'class' && c.f === 'protocol');
  return [
    h('p', { text: R.intro }),
    formulas(R.formulas),
    matrix({
      caption: R.title,
      corner: corner(),
      rows: s.rows,
      cols: s.cols,
      rowName: (i) => n.x[i],
      colName: (j) => n.f[j],
      cell: (i, j) => (s.adjusted[i][j] === null ? '-' : F.num(s.adjusted[i][j], 2)),
      cellClass: (i, j) => view.residualClass(s.adjusted[i][j]),
      className: 'residuals',
    }),
    h('p', { class: 'note', text: R.scale }),
    h('p', { text: R.after(view.strongestCells(s), n) }),
    protocolClass && h('p', { text: R.protocolClass(view.labelProtocols()) }),
  ];
}

function strengthBlock() {
  const S = text.strength;
  const { s } = pair;
  return [h('p', { text: S.intro }), formulas(S.formulas), s.testable && h('p', { class: 'caption line' }, h('strong', { text: S.result(s, varNames()) }))];
}

// --- Prova: una dipendenza regolabile -------------------------------------------------------------

const dependenceStats = () => hw.tableStats(hw.dependenceTable(hw.DEPENDENCE_SIZES[state.dependence.n], hw.THETAS[state.dependence.theta], hw.DEFAULT_SEED));

function tryDependenceBlock() {
  const T = text.tryDependence;
  const tableRegion = h('div');
  const seriesRegion = h('div');
  const items = view.legends.dependence(text);
  let fig = null;
  let lastKey = null;
  // the level of the test: a line to drag on the chart (the summary of the tests stays at 5%)
  const alphaOf = () => state.dependence.alpha ?? hw.SIGNIFICANCE;
  const moveAlpha = (id, v) => {
    state.dependence.alpha = view.alphaAt(v);
    update();
  };
  const alphaChoice = choices('level', T.alphaChoice, view.ALPHAS.map((a) => [a, text.fmt.plain(a)]), alphaOf(), (a) => {
    state.dependence.alpha = a;
    update();
  });
  const thetaSlider = slider('hw6-theta', '', hw.THETAS.length - 1, state.dependence.theta, (v) => {
    state.dependence.theta = v;
    update();
  });
  const nSlider = slider('hw6-logins', '', hw.DEPENDENCE_SIZES.length - 1, state.dependence.n, (v) => {
    state.dependence.n = v;
    update();
  });
  function update() {
    const F = text.fmt;
    const theta = hw.THETAS[state.dependence.theta];
    const n = hw.DEPENDENCE_SIZES[state.dependence.n];
    thetaSlider.label(T.thetaLabel(theta));
    nSlider.label(T.nLabel(n));
    alphaChoice.set(alphaOf());
    const counts = hw.dependenceTable(n, theta, hw.DEFAULT_SEED);
    const st = hw.tableStats(counts);
    fill(
      tableRegion,
      matrix({
        corner: `${T.xName} \\ ${T.fName}`,
        rows: [0, 1, 2],
        cols: [0, 1, 2],
        rowName: (i) => T.names.x[i],
        colName: (j) => T.names.f[j],
        cell: (i, j) => F.int(counts[i][j]),
        cellClass: (i, j) => view.residualClass(st.adjusted[i][j]),
        totals: { row: (i) => F.int(st.rowTotals[i]), col: (j) => F.int(st.colTotals[j]), all: F.int(st.N) },
        totalLabel: text.ui.total,
        className: 'residuals',
      }),
      h('p', { class: 'caption line', 'aria-live': 'polite' }, h('strong', { text: T.result(st, n, theta, alphaOf()) })),
    );
    const series = hw.dependenceSeries(theta, hw.DEFAULT_SEED);
    fill(
      seriesRegion,
      subtitle(T.tableTitle),
      h(
        'div',
        { class: 'scroll' },
        table(
          'compact num series',
          [T.cols.n, T.cols.chi2, T.cols.p, T.cols.V, T.verdictCol(alphaOf())],
          series.map((r) => ({ class: r.n === n ? 'is-current' : null, cells: [{ head: true, text: F.int(r.n) }, { text: F.num(r.chi2, 2) }, { text: F.p(r.p, r.log10p) }, { text: F.num(r.V, 3) }, { text: T.verdicts[r.p < alphaOf() ? 'reject' : 'accept'] }] })),
          view.LINKED_TABLES.series,
          [null, null, 'series:0', null, 'series:1'],
        ),
      ),
    );
    hideParts(seriesRegion, partsOf(items, keep('tryDependence/pvalues')));
    const key = `${theta}|${alphaOf()}`;
    if (lastKey !== key) {
      lastKey = key;
      const chart = view.dependenceChart(series, F.decimal, alphaOf());
      const handles = { items: view.alphaHandle(alphaOf(), T.alphaLabel(alphaOf())), onChange: moveAlpha };
      if (fig) {
        refresh(fig, T.chartTitle, chart, view.tips.dependence(series, text.tips));
        fig.kit.setAnimation(view.reveal(chart, 260));
        fig.kit.setHandles(handles);
        fig.kit.relabel(view.legends.dependence(text, alphaOf()));
      } else {
        fig = figure('tryDependence/pvalues', T.chartTitle, hw.drawLineChart, chart, {
          tip: view.tips.dependence(series, text.tips),
          items: view.legends.dependence(text, alphaOf()),
          link: view.links.series,
          onHide: (parts) => hideParts(seriesRegion, parts),
          animation: view.reveal(chart, 260),
          handles,
        });
      }
    }
    updateTests();
  }
  update();
  return h(
    'div',
    { class: 'try' },
    title('hw6-try-dependence', 2, text.sections.tryDependence),
    h('p', { text: T.intro }),
    h('div', { class: 'slider-row' }, thetaSlider.el, nSlider.el),
    alphaChoice,
    tableRegion,
    seriesRegion,
    h('div', { class: 'charts' }, fig),
    h('p', { text: T.after }),
  );
}

function updatePairs() {
  const P = text.pairs;
  const F = text.fmt;
  const pairs = hw.allPairs({ merge: state.choice.merge });
  const { top } = view.pairsFacts(pairs);
  const name = (v) => text.names.variables[v];
  fill(
    regions.pairs,
    h('p', { text: P.intro }),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact num',
        ['pair', 'cells', 'chi2', 'df', 'p', 'V', 'effect', 'cochran'].map((k) => P.cols[k]),
        pairs.map((p) => ({ cells: [{ head: true, text: `${name(p.x)} × ${name(p.f)}` }, { text: `${p.r} × ${p.c}` }, { text: F.num(p.chi2, 1) }, { text: String(p.df) }, { text: F.p(p.p, p.log10p) }, { text: F.num(p.V, 3) }, { text: text.effects[p.effect] }, { text: p.cochran ? P.yes : P.no }] })),
      ),
    ),
    h('p', { class: 'note', text: P.note }),
    h('p', { text: P.after({ x: name(top.x), f: name(top.f), V: top.V }) }),
  );
}

function interpretationSection() {
  const S = text.sections;
  regions.decision = h('div');
  regions.residuals = h('div');
  regions.strength = h('div');
  regions.pairs = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw6-interpretation', 0, S.interpretation),
    h('p', { text: text.interpretation.intro }),
    title('hw6-decision', 1, S.decision),
    regions.decision,
    title('hw6-residuals', 1, S.residuals),
    regions.residuals,
    title('hw6-strength', 1, S.strength),
    regions.strength,
    tryDependenceBlock(),
    title('hw6-pairs', 1, S.pairs),
    regions.pairs,
  );
}

// ---------------------------------------------------------------------------
// 4. Associazione e causalita'
// ---------------------------------------------------------------------------

function simpsonBlock() {
  const S = text.simpson;
  const F = text.fmt;
  const rows = view.simpsonRows();
  const items = view.legends.simpson(text);
  const tableEl = table(
    'compact num departments',
    [S.cols.department, S.cols.men, S.cols.menRate, S.cols.women, S.cols.womenRate, S.cols.p],
    rows.map((r) => ({ class: r.key === 'all' ? 'margin-row' : null, cells: [{ head: true, text: r.key === 'all' ? S.all : r.key }, { text: F.int(r.men) }, { text: F.pct(r.menRate) }, { text: F.int(r.women) }, { text: F.pct(r.womenRate) }, { text: F.p(r.fisher) }] })),
    view.LINKED_TABLES.departments,
    [null, 'series:0', 'series:0', 'series:1', 'series:1', null],
  );
  hideParts(tableEl, partsOf(items, keep('simpson/rates')));
  return [
    paras(S.intro(view.berkeleyFacts())),
    subtitle(S.tableTitle),
    h('div', { class: 'scroll' }, tableEl),
    h(
      'div',
      { class: 'charts' },
      figure('simpson/rates', S.chartTitle, hw.drawGroupedBars, view.simpsonChart(text, F.decimal), { tip: view.tips.simpson(rows, text.tips), items, link: view.links.departments, onHide: (parts) => hideParts(tableEl, parts) }),
    ),
    h('p', { class: 'note', text: S.source }),
  ];
}

function trySimpsonBlock() {
  const T = text.trySimpson;
  const region = h('div');
  const update = () => {
    const F = text.fmt;
    const tableCounts = hw.ucbTable(state.simpson === 'all' ? null : hw.UCB.departments.indexOf(state.simpson));
    const st = hw.tableStats(tableCounts);
    const rates = tableCounts.map(([a, r]) => a / (a + r));
    fill(
      region,
      matrix({
        rows: [0, 1],
        cols: [0, 1],
        rowName: (i) => T.rows[i],
        colName: (j) => T.cols[j],
        cell: (i, j) => F.int(tableCounts[i][j]),
        totals: { row: (i) => F.int(st.rowTotals[i]), col: (j) => F.int(st.colTotals[j]), all: F.int(st.N) },
        totalLabel: text.ui.total,
      }),
      h('p', { class: 'caption line', 'aria-live': 'polite' }, h('strong', { text: T.result(st, rates) })),
    );
  };
  update();
  return h(
    'div',
    { class: 'try' },
    title('hw6-try-simpson', 2, text.sections.trySimpson),
    h('p', { text: T.intro }),
    choices('department', T.chooseLabel, [['all', T.all], ...hw.UCB.departments.map((d) => [d, T.department(d)])], state.simpson, (v) => {
      state.simpson = v;
      update();
    }),
    region,
  );
}

function causalitySection() {
  const S = text.sections;
  return h(
    'section',
    { class: 'section' },
    title('hw6-causality', 0, S.causality),
    paras(text.causality.intro),
    title('hw6-simpson', 1, S.simpson),
    simpsonBlock(),
    trySimpsonBlock(),
    title('hw6-security', 1, S.security),
    paras(text.security.paras),
  );
}

// ---------------------------------------------------------------------------
// 5. Il riepilogo dei test, 6. il contesto storico, 7. le conclusioni
// ---------------------------------------------------------------------------

function updateTests() {
  if (!regions.tests || !pair) return;
  const T = text.tests;
  const permResult = perm.result && perm.result.key === permKey() ? perm.result : null;
  const rows = view.testRows({ s: pair.s, perm: permResult, small: smallCounts(), dependence: dependenceStats(), theta: hw.THETAS[state.dependence.theta] });
  const headers = [T.cols.subject, T.cols.hypothesis, T.cols.statistic, T.cols.p, T.cols.verdict, T.cols.expected];
  fill(
    regions.tests,
    h('p', { text: T.intro }),
    table(
      'discussion summary summary-tests',
      headers,
      rows.map((r) => {
        const c = view.testCells(r, text, varNames());
        return { class: c.rejected ? 'is-rejected' : null, cells: [{ head: true, text: c.subject }, { text: c.hypothesis }, { text: c.statistic }, { text: c.p }, { text: c.verdict }, { text: c.expected }] };
      }),
    ),
  );
}

function testsSection() {
  regions.tests = h('div');
  return h('section', { class: 'section far' }, title('hw6-tests', 0, text.sections.tests), regions.tests);
}

function historySection() {
  const H = text.history;
  return h(
    'section',
    { class: 'section far' },
    title('hw6-history', 0, text.sections.history),
    h('p', { text: H.intro }),
    h('ol', { class: 'timeline' }, H.items.map((e) => h('li', { class: 'is-context' }, h('span', { class: 'year', text: e.year }), h('div', null, h('strong', { text: e.title }), h('p', { text: e.text }))))),
    h('p', { text: H.after }),
  );
}

function updateConclusion() {
  const { s } = pair;
  const b = view.berkeleyFacts();
  fill(
    regions.conclusion,
    paras(
      text.conclusion.paras({
        N: s.N,
        pair: varNames(),
        chi2: s.chi2,
        df: s.df,
        p: s.p,
        log10p: s.log10p,
        cochran: s.small.cochran,
        effect: s.effect,
        V: s.V,
        where: s.testable ? text.conclusion.where(view.strongestCells(s, 1), names()) : '',
        berkeley: { p: b.p, log10p: b.log10p },
        cmh: { p: b.cmh.p },
      }),
    ),
  );
}

function conclusionSection() {
  regions.conclusion = h('div');
  return h('section', { class: 'section far' }, title('hw6-conclusion', 0, text.sections.conclusion), regions.conclusion);
}

/** Everything that depends on the pair (X, F): computed again and drawn again. */
function changePair() {
  computePair();
  state.expectedRow = null;
  fill(regions.contingency, contingencyBlock());
  fill(regions.frequencies, frequenciesBlock());
  fill(regions.expected, expectedBlock());
  fill(regions.chi2, chi2Block());
  fill(regions.gtest, gtestBlock());
  fill(regions.small, smallBlock());
  fill(regions.permutation, permutationBlock());
  fill(regions.decision, decisionBlock());
  fill(regions.residuals, residualsBlock());
  fill(regions.strength, strengthBlock());
  updateTests();
  updateConclusion();
  runPermutation();
}

// ---------------------------------------------------------------------------
// Indice, lingua e avvio
// ---------------------------------------------------------------------------

const dialog = document.getElementById('index-dialog');
const FOLLOW_MS = 2500;

// Porta il titolo in cima e lo segue per un paio di secondi: se nel
// frattempo qualcosa sopra cambia altezza, lo scorrimento riparte verso la
// nuova posizione. Se l'utente scorre da se', si smette subito di inseguire.
function scrollToSection(target) {
  const behavior = reducedMotion() ? 'auto' : 'smooth';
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
  window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  document.getElementById('page-title').focus({ preventScroll: true });
}

const toTopButton = () => h('p', { class: 'to-top' }, h('button', { type: 'button', class: 'btn alt', text: text.ui.backToTop, onclick: backToTop }));

function renderChrome() {
  const t = text;
  document.documentElement.lang = state.lang;
  document.title = 'Homework #6 - Statistics';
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
  text = HW6_TEXTS[state.lang];
  cancelAnimationFrame(perm.frame);
  renderChrome();
  const app = document.getElementById('app');
  fill(app, assignmentSection(), taskSection(), theorySection(), interpretationSection(), causalitySection(), testsSection(), historySection(), conclusionSection(), toTopButton());
  updateVerify();
  updatePairs();
  changePair();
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
  // i colori dei grafici e delle legende seguono il tema del sistema
  darkQuery.addEventListener('change', render);
  render();
  // le verifiche partono dopo il primo disegno della pagina
  setTimeout(() => {
    try {
      checkRows = hw.verifyAll();
    } catch (error) {
      checkRows = [{ group: 'data', name: text.ui.error(error instanceof Error ? error.message : String(error)), expected: '', actual: '', ok: false }];
    }
    updateVerify();
  }, 50);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
})();
