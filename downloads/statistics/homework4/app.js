/*
 * Homework #4 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework4.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-4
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

// src/pages/statistics/hw4/view.js
// Logica di presentazione dell'Homework #4, condivisa fra la pagina del sito
// (React) e il programma scaricabile (DOM puro): le sezioni, la lettura dei
// campi, le righe delle tabelle, i dati dei grafici e i fatti che i testi
// citano. Tenerla qui impedisce che le due versioni dicano cose diverse
// sugli stessi numeri.
const hw = Homework4;
const { reveal: revealChart } = kitReveal$;

/** The sections of the homework, in page order: ids for the anchors, keys for the titles. */
const SECTIONS = [
  { id: 'hw4-assignment', key: 'assignment', level: 0 },
  { id: 'hw4-part1', key: 'part1', level: 0 },
  { id: 'hw4-knuth', key: 'knuth', level: 1 },
  { id: 'hw4-ss', key: 'ss', level: 1 },
  { id: 'hw4-try-drag', key: 'tryDrag', level: 2 },
  { id: 'hw4-variance', key: 'variance', level: 1 },
  { id: 'hw4-steps', key: 'steps', level: 1 },
  { id: 'hw4-stability', key: 'stability', level: 1 },
  { id: 'hw4-try-digits', key: 'tryDigits', level: 2 },
  { id: 'hw4-checks', key: 'checks', level: 1 },
  { id: 'hw4-part2', key: 'part2', level: 0 },
  { id: 'hw4-scores', key: 'scores', level: 1 },
  { id: 'hw4-input', key: 'input', level: 1 },
  { id: 'hw4-trajectories', key: 'trajectories', level: 1 },
  { id: 'hw4-averages', key: 'averages', level: 1 },
  { id: 'hw4-comparison', key: 'comparison', level: 1 },
  { id: 'hw4-try-bessel', key: 'tryBessel', level: 2 },
  { id: 'hw4-spread', key: 'spread', level: 1 },
  { id: 'hw4-inference', key: 'inference', level: 1 },
  { id: 'hw4-try-intervals', key: 'tryIntervals', level: 2 },
  { id: 'hw4-tests', key: 'tests', level: 0 },
  { id: 'hw4-history', key: 'history', level: 0 },
  { id: 'hw4-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index: the sections with their titles in the current language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

// ---------------------------------------------------------------------------
// Part 1: i dati
// ---------------------------------------------------------------------------

/** The data of section 1.4 as the page opens with them. */
const DEFAULT_DATA_TEXT = hw.DEFAULT_DATA.join(' ');
const DATA_LENGTH = 600;

/** The y axis of the chart of section 1.4: every value and every band M_k +- s_k, with a margin. */
function stepsChart(rows, k, decimal = '.') {
  let lo = Infinity;
  let hi = -Infinity;
  for (const r of rows) {
    const s = r.k > 1 ? Math.sqrt(r.variance) : 0;
    lo = Math.min(lo, r.x, r.mean - s);
    hi = Math.max(hi, r.x, r.mean + s);
  }
  const pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.01 || 1;
  const yTicks = hw.niceTicks(lo - pad, hi + pad, 5);
  return { rows, k, yMin: Math.min(lo - pad, yTicks[0]), yMax: Math.max(hi + pad, yTicks[yTicks.length - 1]), yTicks, decimal };
}

/** The three formulas on the data of section 1.4, and the largest relative difference among them. */
function stepsCheck(values) {
  const w = hw.welford(values);
  const twoPass = hw.twoPassVariance(values);
  const naive = hw.naiveVariance(values);
  const rel = (v) => (twoPass === 0 ? Math.abs(v) : Math.abs(v - twoPass) / Math.abs(twoPass));
  return { welford: w.variance, mean: w.mean, twoPass, naive, welfordError: rel(w.variance), naiveError: rel(naive) };
}

/** The stability curve of section 1.5 on logarithmic axes: the relative error of the three formulas against log10 c. */
const ERROR_FLOOR = 1e-17;
const ERROR_CEILING = 10;

function stabilityChart(curve, decimal = '.') {
  const clamp = (v) => Math.min(ERROR_CEILING, Math.max(ERROR_FLOOR, v));
  return {
    x: curve.rows.map((r) => r.power),
    logY: true,
    yMin: ERROR_FLOOR,
    yMax: ERROR_CEILING,
    yTicks: [1e-16, 1e-12, 1e-8, 1e-4, 1],
    xTicks: [0, 2, 4, 6, 8, 10, 12, 14],
    decimal,
    series: hw.FORMULAS.map((f, i) => ({ values: curve.rows.map((r) => clamp(r.errors[f])), colorIndex: [1, 3, 0][i] })),
  };
}

/** Where every formula of section 1.5 breaks: the first offset with a relative error above 10^-6 and above 100%, and the error at the largest offset. */
function stabilityFacts(curve) {
  const out = {};
  for (const f of hw.FORMULAS) {
    const first = (limit) => {
      const r = curve.rows.find((row) => row.errors[f] > limit);
      return r ? r.power : null;
    };
    out[f] = { micro: first(1e-6), total: first(1), last: curve.rows[curve.rows.length - 1].errors[f] };
  }
  return { ...out, exact: curve.exact, size: curve.size, maxPower: curve.rows[curve.rows.length - 1].power, negative: curve.rows.some((r) => r.values.naive < 0) };
}

// ---------------------------------------------------------------------------
// I campi
// ---------------------------------------------------------------------------

/** How many characters each field accepts. */
const FIELD_LENGTH = Object.freeze({ p: 8, n: 6, m: 6, seed: 10 });

const DEFAULT_PARAMS = Object.freeze({ dist: hw.DEFAULT_DIST, p: hw.DEFAULT_P, n: hw.DEFAULT_N, m: hw.DEFAULT_M, seed: hw.DEFAULT_SEED });

/** The text of the fields for some parameters (the distribution is chosen with buttons). */
const fieldsOf = (params) => ({ pText: String(params.p), nText: String(params.n), mText: String(params.m), seedText: String(params.seed) });

const DEFAULT_INPUTS = Object.freeze(fieldsOf(DEFAULT_PARAMS));

/** The four fields, read and checked. */
const readInputs = ({ pText, nText, mText, seedText }) => ({
  p: hw.parseProbability(pText),
  n: hw.parseInteger(nText, hw.LIMITS.n),
  m: hw.parseInteger(mText, hw.LIMITS.m),
  seed: hw.parseInteger(seedText, hw.LIMITS.seed),
});

const sameParams = (a, b) => a.dist === b.dist && a.p === b.p && a.n === b.n && a.m === b.m && a.seed === b.seed;

/** The parameters to use: the value of every valid field, the last valid value of the others (the same object if nothing changes). */
function applyInputs(read, previous, dist = previous.dist) {
  const next = { dist };
  for (const key of ['p', 'n', 'm', 'seed']) next[key] = read[key].ok ? read[key].value : previous[key];
  return sameParams(next, previous) ? previous : next;
}

const allValid = (read) => read.p.ok && read.n.ok && read.m.ok && read.seed.ok;

/** The key of a computation in the cache and in the worker: one per set of parameters. */
const paramsKey = (params) => `${params.dist}|${params.p}|${params.n}|${params.m}|${params.seed}`;
function parseParamsKey(key) {
  const [dist, p, n, m, seed] = key.split('|');
  return { dist, p: Number(p), n: Number(n), m: Number(m), seed: Number(seed) };
}

/** The line under the fields: the initial values, or different ones with the button that restores them. */
function inputBadge(params, I) {
  return sameParams(params, DEFAULT_PARAMS) ? { known: true, text: I.defaultBadge, restore: false } : { known: false, text: I.customBadge, restore: true };
}

// ---------------------------------------------------------------------------
// 2.1 Le distribuzioni dei punteggi
// ---------------------------------------------------------------------------

/** The moments of the four laws, for the table of section 2.1 (the outcome law with the p in use). */
const lawRows = (p) => hw.DISTRIBUTIONS.map((dist) => hw.scoreLaw(dist, p));

/**
 * The scores of section 2.1: for the discrete laws one bar per integer, its
 * share among all the simulated scores, against the probability of the law
 * (dashed); for the Beta law the density of the scores per unit interval,
 * against the probability of the interval and the density curve. Before the
 * simulation, the law alone. `mu` is its mean, for the guides.
 */
function scoresChart(law, s, decimal = '.') {
  const sim = s && s.law.dist === law.dist && s.law.p === law.p ? s.pooled : null;
  const total = sim ? sim.total : 1;
  const xTicks = [0, 2, 4, 6, 8, 10];
  const { mu } = law;
  if (law.discrete) {
    const bars = Array.from(law.pmf, (pr, k) => ({ from: k - 0.4, to: k + 0.4, value: sim ? sim.counts[k] / total : pr, share: sim ? sim.counts[k] / total : null, prob: pr, k }));
    return { x0: -0.7, x1: 10.7, bars, expected: sim ? Array.from(law.pmf) : null, xTicks, mu, decimal };
  }
  const bars = law.classes.map((pr, i) => ({ from: i, to: i + 1, value: sim ? sim.counts[i] / total : pr, share: sim ? sim.counts[i] / total : null, prob: pr, k: i }));
  const curve = [];
  for (let i = 0; i <= 200; i++) curve.push([i / 20, law.density(i / 20)]);
  return { x0: 0, x1: 10, bars, expected: sim ? [...law.classes] : null, curve, xTicks, mu, decimal };
}

// ---------------------------------------------------------------------------
// L'animazione
// ---------------------------------------------------------------------------

/** The animation: hackers drawn, hackers in the histogram, the speeds (1 = a run in about 15 seconds). */
const ANIMATION = Object.freeze({ shown: 50, sample: 500, speeds: Object.freeze([0.25, 1, 4]) });

/** The options of the animation for some parameters: it draws and counts at most m hackers. */
const animationOptions = (params) => ({
  dist: params.dist,
  p: params.p,
  n: params.n,
  m: params.m,
  seed: params.seed,
  shown: Math.min(ANIMATION.shown, params.m),
  sample: Math.min(ANIMATION.sample, params.m),
});

// ---------------------------------------------------------------------------
// 2.4 e 2.5 Le medie fra gli hacker
// ---------------------------------------------------------------------------

const Z95 = 1.959963984540054;

/**
 * The rows of section 2.4, one per n: the average of the sampling means and
 * of the sampling variances over the m hackers, with how many standard
 * errors each lies from mu and sigma^2 (the standard error of an average of
 * m independent values is the standard deviation of one over sqrt(m)),
 * and the average of the biased SS/n against sigma^2 (n - 1)/n.
 */
function averageRows(s) {
  const m = s.m;
  return s.points.map((pt) => {
    const T = pt.theory;
    return {
      n: pt.n,
      mean: pt.meanStats.mean,
      meanZ: (pt.meanStats.mean - T.mean) / (T.sdMean / Math.sqrt(m)),
      variance: pt.varStats.mean,
      varianceZ: (pt.varStats.mean - T.variance) / (T.sdVariance / Math.sqrt(m)),
      biased: pt.biased,
      biasedTheory: T.biased,
      bias: pt.biased - T.variance,
    };
  });
}

/** How many averages fall outside their 95% band, and the farthest one. */
function averageFacts(s) {
  const rows = averageRows(s);
  const outside = (key) => rows.filter((r) => Math.abs(r[key]) > Z95);
  const farthest = (key) => rows.reduce((best, r) => (Math.abs(r[key]) > Math.abs(best[key]) ? r : best), rows[0]);
  const last = rows[rows.length - 1];
  const small = rows.find((r) => r.n === hw.SMALL_N) || rows[0];
  return {
    rows,
    count: rows.length,
    expectedOutside: rows.length * (1 - hw.CONFIDENCE),
    meansOutside: outside('meanZ'),
    variancesOutside: outside('varianceZ'),
    farthestMean: farthest('meanZ'),
    farthestVariance: farthest('varianceZ'),
    first: rows[0],
    small,
    last,
  };
}

/** Section 2.5: how far a single hacker's estimates go at n = SMALL_N, although their average is right. */
function comparisonFacts(s) {
  const pt = hw.pointAt(s.points, hw.SMALL_N);
  const { law } = s;
  const sortedMeans = Float64Array.from(pt.means).sort();
  const sortedVariances = Float64Array.from(pt.variances).sort();
  const within = (values, center) => {
    let inside = 0;
    for (const v of values) if (Math.abs(v - center) <= 0.1 * center) inside++;
    return inside / values.length;
  };
  return {
    n: pt.n,
    mean5: quantile(sortedMeans, 0.05),
    mean95: quantile(sortedMeans, 0.95),
    variance5: quantile(sortedVariances, 0.05),
    variance95: quantile(sortedVariances, 0.95),
    withinMean: within(pt.means, law.mu),
    withinVariance: within(pt.variances, law.variance),
  };
}

const logTicks = (nMax) => [1, 10, 100, 1000, 10000, 100000].filter((v) => v <= nMax);

/** The x axis of the charts against n: the checkpoints, on a logarithmic axis. */
const nAxis = (s) => {
  const x = s.points.map((pt) => pt.n);
  return { x, logX: true, xTicks: [2, ...logTicks(x[x.length - 1]).filter((v) => v > 2)] };
};

/** A y range with round ticks around some values. */
function rangeOf(values, spare = 0.08) {
  const finite = values.filter((v) => Number.isFinite(v));
  let lo = Math.min(...finite);
  let hi = Math.max(...finite);
  const pad = (hi - lo) * spare || Math.abs(hi) * 0.05 || 1;
  lo -= pad;
  hi += pad;
  const yTicks = hw.niceTicks(lo, hi, 5);
  return { yMin: Math.min(lo, yTicks[0]), yMax: Math.max(hi, yTicks[yTicks.length - 1]), yTicks };
}

/** Section 2.4: the average of the sampling means against mu, with the 95% band in which it falls if M_n is unbiased; for the guides, how many hackers they are and how far off one of them usually is (`alone`). */
function meansChart(s, decimal = '.') {
  const { law, m } = s;
  const half = s.points.map((pt) => Z95 * pt.theory.sdMean / Math.sqrt(m));
  const values = s.points.map((pt) => pt.meanStats.mean);
  return {
    ...nAxis(s),
    ...rangeOf([...values, ...half.map((h) => law.mu + h), ...half.map((h) => law.mu - h)]),
    hackers: m,
    alone: s.points.map((pt) => pt.theory.sdMean),
    decimal,
    series: [
      { values: s.points.map(() => law.mu), band: half.map((h) => [law.mu - h, law.mu + h]), colorIndex: 2, dashed: true, fixed: true },
      { values, colorIndex: 0 },
    ],
  };
}

/** Section 2.4: the average of s_n^2 against sigma^2 (with its 95% band), and the average of SS_n/n against sigma^2 (n - 1)/n. */
function variancesChart(s, decimal = '.') {
  const { law, m } = s;
  const half = s.points.map((pt) => Z95 * pt.theory.sdVariance / Math.sqrt(m));
  const unbiased = s.points.map((pt) => pt.varStats.mean);
  const biased = s.points.map((pt) => pt.biased);
  const theory = s.points.map((pt) => pt.theory.biased);
  return {
    ...nAxis(s),
    ...rangeOf([...unbiased, ...biased, ...theory, ...half.map((h) => law.variance + h), ...half.map((h) => law.variance - h)], 0.05),
    hackers: m,
    decimal,
    series: [
      { values: s.points.map(() => law.variance), band: half.map((h) => [law.variance - h, law.variance + h]), colorIndex: 2, dashed: true, fixed: true },
      { values: unbiased, colorIndex: 0 },
      { values: theory, colorIndex: 1, dashed: true, fixed: true },
      { values: biased, colorIndex: 1, dotsOnly: true },
    ],
  };
}

// ---------------------------------------------------------------------------
// 2.6 La variabilita' al crescere di n
// ---------------------------------------------------------------------------

/** The rows of section 2.6: the variance of the m sampling means and of the m sampling variances, against the theory. */
const spreadRows = (s) =>
  s.points.map((pt) => ({
    n: pt.n,
    varMean: pt.meanStats.variance,
    varMeanTheory: pt.theory.varMean,
    sdRatioMean: Math.sqrt(pt.meanStats.variance / pt.theory.varMean),
    varVariance: pt.varStats.variance,
    varVarianceTheory: pt.theory.varVariance,
    normalVariance: pt.theory.normalVariance,
    sdRatioVariance: Math.sqrt(pt.varStats.variance / pt.theory.varVariance),
    skewMean: pt.meanStats.skewness,
    skewMeanTheory: pt.theory.skewMean,
    skewVariance: pt.varStats.skewness,
  }));

const decade = (v, up) => 10 ** (up ? Math.ceil(Math.log10(v)) : Math.floor(Math.log10(v)));

/** The spread against n on logarithmic axes: simulated (dots) and exact (dashed); for s^2 also the value of normal scores (dotted). */
function spreadChart(s, decimal = '.') {
  const rows = spreadRows(s);
  const all = rows.flatMap((r) => [r.varMean, r.varMeanTheory, r.varVariance, r.varVarianceTheory, r.normalVariance]).filter((v) => v > 0);
  const yMin = decade(Math.min(...all), false);
  const yMax = decade(Math.max(...all), true);
  const yTicks = [];
  for (let v = yMin; v <= yMax * 1.0001; v *= 10) yTicks.push(v);
  return {
    ...nAxis(s),
    logY: true,
    yMin,
    yMax,
    yTicks: yTicks.length > 6 ? yTicks.filter((_, i) => i % 2 === 0) : yTicks,
    decimal,
    series: [
      { values: rows.map((r) => r.varMean), colorIndex: 0, dotsOnly: true },
      { values: rows.map((r) => r.varMeanTheory), colorIndex: 0, dashed: true },
      { values: rows.map((r) => r.varVariance), colorIndex: 1, dotsOnly: true },
      { values: rows.map((r) => r.varVarianceTheory), colorIndex: 1, dashed: true },
      { values: rows.map((r) => r.normalVariance), colorIndex: 3, dotted: true },
    ],
  };
}

/** The slopes of log Var against log n: -1 for both, the mean at every n, the variance once n is not tiny. */
function spreadFacts(s) {
  const rows = spreadRows(s);
  const fit = (list, key) => hw.fitLine(list.map((r) => Math.log10(r.n)), list.map((r) => Math.log10(r[key])));
  const tail = rows.filter((r) => r.n >= hw.SMALL_N);
  const last = rows[rows.length - 1];
  const first = rows[0];
  const small = rows.find((r) => r.n === hw.SMALL_N) || rows[0];
  return {
    rows,
    meanSlope: fit(rows, 'varMean'),
    varianceSlope: fit(tail.length >= 3 ? tail : rows, 'varVariance'),
    first,
    small,
    last,
    shrinkMean: Math.sqrt(first.varMean / last.varMean),
    shrinkVariance: Math.sqrt(first.varVariance / last.varVariance),
    normalRatioSmall: small.varVarianceTheory / small.normalVariance,
  };
}

/**
 * A histogram whose bins follow the lattice of the values (spacing h, 0 for
 * a continuous law): every bin holds a whole number of lattice points,
 * centred on them, so that no bin gets one point more than its neighbour.
 * Heights are densities, share divided by width, comparable with a density
 * curve.
 */
function latticeBins(values, [x0, x1], spacing, target = 44) {
  let width = (x1 - x0) / target;
  let start = x0;
  if (spacing > 0) {
    width = spacing * Math.max(1, Math.round(width / spacing));
    start = Math.floor((x0 + spacing / 2) / width) * width - spacing / 2;
  }
  const count = Math.max(1, Math.ceil((x1 - start) / width));
  const counts = new Array(count).fill(0);
  for (const v of values) {
    const b = Math.floor((v - start) / width);
    if (b >= 0 && b < count) counts[b]++;
  }
  const total = values.length;
  const bars = counts.map((c, b) => ({ from: start + b * width, to: start + (b + 1) * width, value: c / total / width, share: c / total })).filter((b) => b.to > x0 && b.from < x1);
  return { bars, width };
}

/**
 * The normal density N(mean, sd^2) averaged over windows as wide as the
 * bins: the height a bar centred at x would have under the normal law. With
 * narrow bins it is the density itself; with wide ones it stays comparable
 * with the bars.
 */
function normalCurve(mean, sd, width, [x0, x1]) {
  const points = Math.min(1200, Math.max(160, Math.ceil((x1 - x0) / (Math.min(width, sd) / 2))));
  const out = [];
  for (let i = 0; i <= points; i++) {
    const x = x0 + (i * (x1 - x0)) / points;
    out.push([x, (hw.normalCdf((x + width / 2 - mean) / sd) - hw.normalCdf((x - width / 2 - mean) / sd)) / width]);
  }
  return out;
}

/** The axis modes of the histograms of section 2.6: the same axis for every n, or the axis of the chosen n. */
const AXIS_MODES = Object.freeze(['fixed', 'own']);

/** An animation that draws a line chart point by point, as its x grows (chartkit/kitReveal.js): the shift of 1.5, the n of 2.4. */
const reveal = revealChart;

/** The n of the samples as a vertical line to drag on a chart against n (2.6, 2.7): its handle, among the n of the simulation. */
const nHandle = (s, g, label) => [{ id: 'n', axis: 'x', value: s.points[g].n, values: s.points.map((pt) => pt.n), label }];

/** The index of the n where the line of nHandle is. */
const nIndexAt = (s, v) => Math.max(0, s.points.findIndex((pt) => pt.n === v));

const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))];

// the fixed axis of the variances: wide enough for 99.5% of the hackers at the smallest n
const fixedVarianceAxis = new WeakMap();
function varianceAxis(s) {
  if (!fixedVarianceAxis.has(s)) {
    const sorted = Float64Array.from(s.points[0].variances).sort();
    fixedVarianceAxis.set(s, [0, Math.max(quantile(sorted, 0.995), s.law.variance * 2)]);
  }
  return fixedVarianceAxis.get(s);
}

/**
 * The histogram of the m sampling means (quantity 'mean') or variances
 * ('variance') at checkpoint g, with the normal law of the theory: N(mu,
 * sigma^2/n) or N(sigma^2, Var(s_n^2)). For discrete scores the means lie
 * on a lattice of step 1/n and the variances of step 1/(n (n - 1)), since
 * n SS_n = n sum x^2 - (sum x)^2 is an integer. For the guides, the n on
 * screen and the largest one.
 */
function spreadHistogram(s, g, quantity, mode, decimal = '.') {
  const pt = s.points[g];
  const { law } = s;
  const T = pt.theory;
  const isMean = quantity === 'mean';
  const center = isMean ? T.mean : T.variance;
  const sd = isMean ? T.sdMean : T.sdVariance;
  let range;
  if (mode === 'fixed') range = isMean ? [0, hw.SCORE_MAX] : varianceAxis(s);
  else range = isMean ? [Math.max(0, center - 4.5 * sd), Math.min(hw.SCORE_MAX, center + 4.5 * sd)] : [Math.max(0, center - 4.5 * sd), center + 4.5 * sd];
  const spacing = law.discrete ? (isMean ? 1 / pt.n : 1 / (pt.n * (pt.n - 1))) : 0;
  const { bars, width } = latticeBins(isMean ? pt.means : pt.variances, range, spacing);
  const normal = { mean: center, sd };
  return { x0: range[0], x1: range[1], bars, curve: normalCurve(center, sd, width, range), normal, xTicks: hw.niceTicks(range[0], range[1], 6), n: pt.n, most: s.points[s.points.length - 1].n, decimal };
}

// ---------------------------------------------------------------------------
// 2.7 Statistica inferenziale
// ---------------------------------------------------------------------------

/** The rows of section 2.7: coverage of the two intervals and the correlation of mean and variance, against the theory. */
const inferenceRows = (s) =>
  s.points.map((pt) => ({
    n: pt.n,
    t: pt.coverage.t,
    tQuantile: pt.coverage.tQuantile,
    chi2: pt.coverage.chi2,
    corr: pt.corr,
    corrTheory: pt.theory.corr,
    halfWidth: pt.coverage.tQuantile * Math.sqrt(pt.varStats.mean / pt.n),
  }));

/** The coverage of the two 95% intervals against n, with 95% and the limit of the chi-square interval. */
function coverageChart(s, decimal = '.') {
  const rows = inferenceRows(s);
  const limit = hw.chiSquareCoverageLimit(s.law);
  const low = Math.min(0.8, ...rows.map((r) => r.t), ...rows.map((r) => r.chi2), limit);
  const yMin = Math.floor(low * 20) / 20;
  return {
    ...nAxis(s),
    yMin,
    yMax: 1,
    yTicks: hw.niceTicks(yMin, 1, 5),
    decimal,
    series: [
      { values: rows.map(() => hw.CONFIDENCE), colorIndex: 2, dashed: true },
      { values: rows.map(() => limit), colorIndex: 1, dotted: true },
      { values: rows.map((r) => r.t), colorIndex: 0 },
      { values: rows.map((r) => r.chi2), colorIndex: 1 },
    ],
  };
}

/** Coverage and correlation facts for the texts of section 2.7. */
function inferenceFacts(s) {
  const rows = inferenceRows(s);
  return {
    rows,
    first: rows[0],
    small: rows.find((r) => r.n === hw.SMALL_N) || rows[0],
    last: rows[rows.length - 1],
    limit: hw.chiSquareCoverageLimit(s.law),
    slope: s.law.mu3 / s.law.variance,
    ties: s.law.discrete ? s.law.pmf.reduce((t, pr) => t + pr * pr, 0) : 0,
  };
}

/** The scatter plot of section 2.7: every hacker as (M_n, s_n^2) at checkpoint g, with the theoretical regression line of slope mu3/sigma^2; for the guides, the n and the correlation of the theory (`link`). */
function scatterData(s, g, decimal = '.') {
  const pt = s.points[g];
  const { law } = s;
  const xs = Float64Array.from(pt.means).sort();
  const ys = Float64Array.from(pt.variances).sort();
  const span = (sorted, center) => {
    let lo = Math.min(quantile(sorted, 0.002), center);
    let hi = Math.max(quantile(sorted, 0.998), center);
    const pad = (hi - lo) * 0.06 || 1;
    lo -= pad;
    hi += pad;
    return [lo, hi];
  };
  const [x0, x1] = span(xs, law.mu);
  const [y0, y1] = span(ys, law.variance);
  return {
    xs: pt.means,
    ys: pt.variances,
    x0,
    x1,
    y0: Math.max(y0, -0.02 * (y1 - y0)),
    y1,
    xTicks: hw.niceTicks(x0, x1, 6),
    yTicks: hw.niceTicks(Math.max(y0, 0), y1, 5),
    center: [law.mu, law.variance],
    slope: law.mu3 / law.variance,
    n: pt.n,
    link: pt.theory.corr,
    decimal,
  };
}

// ---------------------------------------------------------------------------
// Gli esempi interattivi ("Prova")
// ---------------------------------------------------------------------------

/** The draggable data of section 1.2 as the page opens with them, and their range. */
const DRAG = Object.freeze({ values: hw.DEFAULT_DATA, lo: 0, hi: hw.SCORE_MAX });

/** The two data sets of the live cancellation of section 1.5: the classic example and the first 1000 scores of hacker 1. */
const DIGIT_DATASETS = Object.freeze(['classic', 'scores']);
const DIGIT_POWERS = Object.freeze([0, 15]);

let scoreSample = null;
function digitBase(dataset) {
  if (dataset === 'classic') return { values: [...hw.CANCELLATION_DATA], exact: 30 };
  if (!scoreSample) {
    const draw = hw.hackerScores(hw.DEFAULT_SEED, hw.scoreLaw(hw.DEFAULT_DIST, hw.DEFAULT_P), 0);
    const y = Array.from({ length: hw.STABILITY_SIZE }, draw);
    let s1 = 0;
    let s2 = 0;
    for (const v of y) {
      s1 += v;
      s2 += v * v;
    }
    const N = y.length;
    scoreSample = { values: y, exact: (N * s2 - s1 * s1) / (N * (N - 1)) };
  }
  return scoreSample;
}

/**
 * A number split into digits, each marked as right ('ok') or wrong ('bad')
 * against the exact value at the same decimal position: the digits of the
 * live cancellation. Values far from the exact one (another order of
 * magnitude, or negative) are all wrong and shown in scientific notation.
 */
function digitMarks(value, exact) {
  const decimals = Math.max(0, 16 - Math.floor(Math.log10(Math.abs(exact))));
  if (!Number.isFinite(value) || value <= 0 || Math.abs(value) >= 1e6 * Math.abs(exact) || Math.abs(value) < Math.abs(exact) / 1e6) {
    return { parts: [{ text: Number.isFinite(value) ? value.toPrecision(6) : String(value), ok: false }], right: 0 };
  }
  const shown = value.toFixed(decimals).replace(/\.?0+$/, '') || '0';
  const reference = exact.toFixed(decimals);
  const [vi, vf = ''] = shown.split('.');
  const [ei, ef = ''] = reference.split('.');
  const parts = [];
  let right = 0;
  let wrongSeen = false;
  // another number of integer digits: another order of magnitude, every digit is wrong
  if (vi.length !== ei.length) wrongSeen = true;
  const width = Math.max(vi.length, ei.length);
  const vInt = vi.padStart(width, ' ');
  const eInt = ei.padStart(width, ' ');
  const mark = (ch, ref) => {
    const ok = !wrongSeen && ch === ref;
    if (!ok) wrongSeen = true;
    else if (/\d/.test(ch)) right++;
    parts.push({ text: ch, ok });
  };
  for (let i = 0; i < width; i++) if (vInt[i] !== ' ') mark(vInt[i], eInt[i]);
  if (vf) {
    parts.push({ text: '.', ok: !wrongSeen, point: true });
    for (let i = 0; i < vf.length; i++) mark(vf[i], ef[i] || '0');
  }
  // the zeros that the exact value has and the shown one omits are right as well
  if (!wrongSeen) right = Math.max(right, 16);
  return { parts, right: Math.min(16, right) };
}

/** The common leading characters of two numbers written with 17 significant digits: what the subtraction cancels. */
function commonPrefix(a, b) {
  // the mantissas are compared digit by digit; the exponent, the same for both, is shown apart
  const [x, ex = ''] = a.toPrecision(17).split('e');
  const [y, ey = ''] = b.toPrecision(17).split('e');
  let i = 0;
  while (i < x.length && x[i] === y[i] && ex === ey) i++;
  const digits = (t) => t.replace(/[^0-9]/g, '').length;
  return { a: x, b: y, exponents: [ex ? `e${ex}` : '', ey ? `e${ey}` : ''], common: i, commonDigits: digits(x.slice(0, i)), total: digits(x) };
}

/**
 * The live cancellation: the data of a set shifted by c = 10^power, the
 * variance with the three formulas, each with its right and wrong digits,
 * and, for the textbook formula, the two huge sums it subtracts.
 */
function digitsReport(power, dataset) {
  const base = digitBase(dataset);
  const c = 10 ** power;
  const x = base.values.map((v) => c + v);
  let s1 = 0;
  let s2 = 0;
  for (const v of x) {
    s1 += v;
    s2 += v * v;
  }
  const n = x.length;
  const values = { naive: hw.naiveVariance(x), twoPass: hw.twoPassVariance(x), welford: hw.welford(x).variance };
  const rows = hw.FORMULAS.map((f) => ({ formula: f, value: values[f], error: Math.abs(values[f] - base.exact) / base.exact, ...digitMarks(values[f], base.exact) }));
  return { power, dataset, n, exact: base.exact, rows, sums: commonPrefix(s2, (s1 * s1) / n) };
}

/** The values of n of the live examples of sections 2.5 and 2.7, and the levels of the intervals. */
const BESSEL_N = Object.freeze([2, 50]);
const BESSEL_MAX = 20000;
const INTERVAL_NS = Object.freeze([2, 3, 5, 10, 20, 30, 50, 100, 200]);
const LEVELS = Object.freeze([0.8, 0.9, 0.95, 0.99]);
const INTERVAL_SIZE = 100;

/** A new live Bessel experiment: no samples yet. */
const besselStart = (params, n) => ({ seed: params.seed, dist: params.dist, p: params.p, n, count: 0, sumVariance: 0, sumBiased: 0, history: [], last: null });

/**
 * Draws `count` more samples of the live Bessel experiment: sample j is
 * hacker j of the simulation, its first n scores. Returns the new state; the
 * running averages are recorded at every sample at first, then every 4%.
 */
function besselAdvance(state, count) {
  const law = hw.scoreLaw(state.dist, state.p);
  const next = { ...state, history: [...state.history] };
  const target = Math.min(BESSEL_MAX, state.count + count);
  while (next.count < target) {
    const sample = hw.sampleStats(state.seed, law, next.count, state.n);
    next.count += 1;
    next.sumVariance += sample.variance;
    next.sumBiased += sample.biased;
    next.last = sample;
    const lastRecorded = next.history.length ? next.history[next.history.length - 1][0] : 0;
    if (next.count <= 20 || next.count >= lastRecorded * 1.04 || next.count === target) next.history.push([next.count, next.sumVariance / next.count, next.sumBiased / next.count]);
  }
  return next;
}

/** The chart of the live Bessel experiment: the two running averages against sigma^2 (with its 95% band) and sigma^2 (n - 1)/n. */
function besselChart(state, decimal = '.') {
  const law = hw.scoreLaw(state.dist, state.p);
  const T = hw.samplingTheory(law, state.n);
  const counts = state.history.map((h) => h[0]);
  const end = Math.max(10, ...counts);
  const x = [...counts];
  if (x.length === 0 || x[x.length - 1] < end) x.push(end);
  if (x[0] > 1) x.unshift(1);
  const at = (count) => state.history.find((h) => h[0] === count);
  const pick = (i) => x.map((c) => (at(c) ? at(c)[i] : null));
  const half = (c) => (Z95 * T.sdVariance) / Math.sqrt(c);
  const averages = [...pick(1), ...pick(2)].filter((v) => v !== null);
  const visibleBand = x.filter((c) => c >= 30).flatMap((c) => [law.variance - half(c), law.variance + half(c)]);
  const range = rangeOf([...averages, law.variance, T.biased, ...visibleBand]);
  return {
    x,
    logX: true,
    xTicks: logTicks(end),
    ...range,
    n: state.n,
    count: state.count,
    decimal,
    series: [
      { values: x.map(() => law.variance), band: x.map((c) => [law.variance - half(c), law.variance + half(c)]), colorIndex: 2, dashed: true },
      { values: x.map(() => T.biased), colorIndex: 1, dashed: true },
      { values: pick(1), colorIndex: 0, dots: false },
      { values: pick(2), colorIndex: 1, dots: false },
    ],
  };
}

/**
 * One batch of the live intervals of section 2.7: the first n scores of
 * hackers batch x 100, ..., batch x 100 + 99, and for each the interval at
 * the chosen level for mu (Student's t) or sigma^2 (chi-square), green if it
 * contains the true value.
 */
function intervalBatch({ seed, dist, p, n, level, param, batch }) {
  const law = hw.scoreLaw(dist, p);
  const q = (1 + level) / 2;
  const t = hw.studentQuantile(q, n - 1);
  const chiLow = hw.chiSquareQuantile(1 - q, n - 1);
  const chiHigh = hw.chiSquareQuantile(q, n - 1);
  const truth = param === 'mean' ? law.mu : law.variance;
  const rows = [];
  for (let i = 0; i < INTERVAL_SIZE; i++) {
    const s = hw.sampleStats(seed, law, batch * INTERVAL_SIZE + i, n);
    let lo;
    let hi;
    let est;
    if (param === 'mean') {
      const half = t * Math.sqrt(s.variance / n);
      lo = s.mean - half;
      hi = s.mean + half;
      est = s.mean;
    } else {
      lo = ((n - 1) * s.variance) / chiHigh;
      hi = ((n - 1) * s.variance) / chiLow;
      est = s.variance;
    }
    rows.push({ hacker: s.j + 1, mean: s.mean, variance: s.variance, lo, hi, est, ok: lo <= truth && truth <= hi });
  }
  return { rows, truth, misses: rows.filter((r) => !r.ok).length, law, param, n, level };
}

/** The chart of a batch: the axis holds most intervals, the longest ones end with an arrow. */
function intervalChart(batch, decimal = '.') {
  const { rows, truth, param } = batch;
  const sortedLo = rows.map((r) => r.lo).sort((a, b) => a - b);
  const sortedHi = rows.map((r) => r.hi).sort((a, b) => a - b);
  let x0 = Math.min(truth, sortedLo[Math.floor(0.05 * (rows.length - 1))]);
  let x1 = Math.max(truth, sortedHi[Math.ceil(0.9 * (rows.length - 1))]);
  if (param === 'mean') {
    x0 = Math.max(0, x0);
    x1 = Math.min(hw.SCORE_MAX, x1);
  } else {
    x0 = 0;
    x1 = Math.max(x1, 2 * truth);
  }
  const pad = (x1 - x0) * 0.04 || 1;
  x0 = param === 'mean' ? Math.max(0, x0 - pad) : x0;
  x1 += pad;
  return { rows, x0, x1, truth, xTicks: hw.niceTicks(x0, x1, 6), n: batch.n, level: batch.level, misses: batch.misses, decimal };
}

// ---------------------------------------------------------------------------
// Test
// ---------------------------------------------------------------------------

const TEST_GROUPS = ['sim', 'averages', 'spread', 'inference'];

const statTests = hw.statisticalTests;

/**
 * The verdict each test should give. Most null hypotheses are true by
 * construction and must not be rejected. Some are false on purpose (SS/n
 * is biased; for scores that are not normal the variance of s^2 is not
 * 2 sigma^4/(n - 1), and mean and variance are correlated when mu3 is not
 * 0); for the normality tests at n = 10 the answer depends on how far the
 * law of M_n still is from the normal. A test rejects when the difference
 * it looks for is several standard errors wide: about the expected z, or for
 * Jarque-Bera m (g1^2/6 + g2^2/24), the expected excess of the statistic.
 * In between the outcome depends on the sample: "either".
 */
function expectedVerdicts(s) {
  const { law, m } = s;
  const small = hw.pointAt(s.points, hw.SMALL_N).theory;
  const last = s.points[s.points.length - 1].theory;
  const byZ = (z) => {
    const a = Math.abs(z);
    if (a > 4) return 'reject';
    return a < 1 ? 'notReject' : 'either';
  };
  const jb = (g1, g2) => {
    const excess = m * ((g1 * g1) / 6 + (g2 * g2) / 24);
    if (excess > 25) return 'reject';
    return excess < 1 ? 'notReject' : 'either';
  };
  // the standard error of the variance of m values of s^2, with the kurtosis of s^2 about 3 + 1.5 g1^2 (as for a gamma law)
  const spreadSe = (T) => T.varVariance * Math.sqrt((2 + 1.5 * T.skewVariance ** 2) / m);
  return {
    sim: { scores: 'notReject', lag: 'notReject' },
    averages: {
      meanSmall: 'notReject',
      meanLarge: 'notReject',
      varianceSmall: 'notReject',
      varianceLarge: 'notReject',
      biased: byZ((small.biased - law.variance) / (Math.sqrt(small.varBiased) / Math.sqrt(m))),
    },
    spread: {
      spreadMean: 'notReject',
      spreadVariance: 'notReject',
      normalTheory: byZ((small.varVariance - small.normalVariance) / spreadSe(small)),
      normalSmall: jb(small.skewMean, small.kurtMean),
      normalLarge: jb(last.skewMean, last.kurtMean),
      varianceNormal: jb(last.skewVariance, 1.5 * last.skewVariance ** 2),
    },
    inference: {
      coverage: 'notReject',
      correlation: 'notReject',
      independence: byZ(Math.atanh(last.corr) * Math.sqrt(m - 3)),
    },
  };
}

/**
 * Every test with its expected verdict, and the counts of the summary:
 * rejections, outcomes as expected, and Holm's correction on the tests whose
 * null hypothesis holds (the p-values in increasing order against alpha/K,
 * alpha/(K - 1), ...: rejections that survive it are unlikely to be chance).
 */
function testSummary(s) {
  const expected = expectedVerdicts(s);
  const tests = hw.statisticalTests(s);
  const all = TEST_GROUPS.flatMap((group) => tests[group].map(([key, result]) => ({ group, key, result, expected: expected[group][key] })));
  const rejected = all.filter((t) => t.result.verdict === 'reject').length;
  const asExpected = all.filter((t) => t.expected === 'either' || t.expected === t.result.verdict).length;
  const nulls = all.filter((t) => t.expected === 'notReject');
  const sorted = nulls.map((t) => t.result.pValue).sort((a, b) => a - b);
  let holm = 0;
  while (holm < sorted.length && sorted[holm] <= hw.SIGNIFICANCE / (sorted.length - holm)) holm++;
  const falseRejections = nulls.filter((t) => t.result.verdict === 'reject');
  return { all, count: all.length, rejected, asExpected, nulls: nulls.length, falseRejections, holm, holmThreshold: hw.SIGNIFICANCE / Math.max(1, sorted.length) };
}

// ---------------------------------------------------------------------------
// Etichette dei grafici
// ---------------------------------------------------------------------------

const normalShare = (normal, from, to) => (normal ? hw.normalCdf((to - normal.mean) / normal.sd) - hw.normalCdf((from - normal.mean) / normal.sd) : null);

/** The texts under the pointer: functions of the hit, built from the data of a chart and the words of a language (T = text.tips). */
// ---------------------------------------------------------------------------
// Le legende dei grafici, per la pagina e per il programma scaricabile: ogni
// voce { label, color | paletteKey, dashed?, box?, parts } e' un pulsante che
// nasconde le sue parti del disegno (`hidden` dei dati di ogni grafico, o
// setHidden() delle due animazioni)
// ---------------------------------------------------------------------------

const seriesItem = (label, color, i, extra = {}) => ({ label, color, parts: [`series:${i}`], ...extra });
const partItem = (label, color, part, extra = {}) => ({ label, color, parts: [part], ...extra });

const legends = {
  steps: (text) => ['points', 'mean', 'band', 'delta', 'after'].map((part, i) => partItem(text.steps.legend[i], i, part)),
  stability: (text) => [seriesItem(text.stability.legend[0], 1, 0), seriesItem(text.stability.legend[1], 3, 1), seriesItem(text.stability.legend[2], 0, 2)],
  // the law of the scores: the bars, the law per interval (dashed) and the density, as many as the labels
  scores: (text, discrete, simulated) =>
    text.scores
      .legend(discrete, simulated)
      .map((label, i) => label && partItem(label, i, ['bars', 'expected', 'curve'][i], { dashed: i === 1 }))
      .filter(Boolean),
  trajectories: (text) => [
    partItem(text.trajectories.legend[0], 0, 'others'),
    partItem(text.trajectories.legend[1], 1, 'first'),
    partItem(text.trajectories.legend[2], 2, 'band', { dashed: true }),
    partItem(text.trajectories.legend[3], 3, 'envelope', { dashed: true }),
  ],
  means: (text) => [seriesItem(text.averages.legendMeans[0], 2, 0, { dashed: true }), seriesItem(text.averages.legendMeans[1], 0, 1)],
  variances: (text) => [
    seriesItem(text.averages.legendVariances[0], 2, 0, { dashed: true }),
    seriesItem(text.averages.legendVariances[1], 0, 1),
    seriesItem(text.averages.legendVariances[2], 1, 2, { dashed: true }),
    seriesItem(text.averages.legendVariances[3], 1, 3),
  ],
  // one legend under the two histograms of section 2.6
  histograms: (text) => [partItem(text.spread.legendHist[0], 0, 'bars'), partItem(text.spread.legendHist[1], 2, 'curve')],
  spread: (text) => [
    seriesItem(text.spread.legend[0], 0, 0),
    seriesItem(text.spread.legend[1], 0, 1, { dashed: true }),
    seriesItem(text.spread.legend[2], 1, 2),
    seriesItem(text.spread.legend[3], 1, 3, { dashed: true }),
    seriesItem(text.spread.legend[4], 3, 4, { dashed: true }),
  ],
  coverage: (text) => [
    seriesItem(text.inference.coverageLegend[0], 2, 0, { dashed: true }),
    seriesItem(text.inference.coverageLegend[1], 1, 1, { dashed: true }),
    seriesItem(text.inference.coverageLegend[2], 0, 2),
    seriesItem(text.inference.coverageLegend[3], 1, 3),
  ],
  scatter: (text) => [partItem(text.inference.scatterLegend[0], 0, 'points'), partItem(text.inference.scatterLegend[1], 1, 'center', { dashed: true }), partItem(text.inference.scatterLegend[2], 2, 'slope', { dashed: true })],
  drag: (text) => [
    partItem(text.tryDrag.legend[0], 0, 'points'),
    partItem(text.tryDrag.legend[1], 1, 'new'),
    partItem(text.tryDrag.legend[2], 1, 'means', { dashed: true }),
    partItem(text.tryDrag.legend[3], 3, 'delta'),
    partItem(text.tryDrag.legend[4], 4, 'after'),
    partItem(text.tryDrag.legend[5], 0, 'previousSS'),
    partItem(text.tryDrag.legend[6], 2, 'directSS'),
  ],
  bessel: (text) => [
    seriesItem(text.tryBessel.legend[0], 2, 0, { dashed: true }),
    seriesItem(text.tryBessel.legend[1], 1, 1, { dashed: true }),
    seriesItem(text.tryBessel.legend[2], 0, 2),
    seriesItem(text.tryBessel.legend[3], 1, 3),
  ],
  intervals: (text) => [partItem(text.tryIntervals.legend[0], 2, 'covered'), partItem(text.tryIntervals.legend[1], 1, 'missed'), partItem(text.tryIntervals.legend[2], 6, 'truth', { dashed: true })],
};

/** Whether series i of a chart is on screen: the reader can hide it from the legend. */
const seriesOn = (hidden, i) => !hidden.includes(`series:${i}`);

/**
 * The labels under the pointer, one factory per chart: each returns
 * (hit, hidden) => text, where `hidden` lists the parts of the chart that
 * the reader turned off in the legend, and the label leaves them out.
 */
const tips = {
  // the animation: the words for a bar of its histogram or a score of its trajectories (hit.show: what is on screen)
  trajectory: (text) => (hit) => text.tips.trajectory(hit, text.quantityNames[hit.quantity]),
  steps: (rows, T) => (hit, hidden = []) => T.step(rows[hit.index], Object.fromEntries(['points', 'mean', 'band', 'delta', 'after'].map((part) => [part, !hidden.includes(part)]))),
  stability: (curve, T) => (hit, hidden = []) => T.stability(curve.rows[hit.index], { naive: seriesOn(hidden, 0), twoPass: seriesOn(hidden, 1), welford: seriesOn(hidden, 2) }),
  scores: (data, discrete, T) => (hit, hidden = []) => {
    const b = data.bars[hit.index];
    return b ? T.score(b, discrete, { law: !hidden.includes('expected') }) : null;
  },
  means: (s, T) => (hit, hidden = []) => {
    const pt = s.points[hit.index];
    return T.mean(pt, s.law, s.m, { truth: seriesOn(hidden, 0), average: seriesOn(hidden, 1) });
  },
  variances: (s, T) => (hit, hidden = []) => {
    const pt = s.points[hit.index];
    return T.variance(pt, s.law, s.m, { truth: seriesOn(hidden, 0), average: seriesOn(hidden, 1), biasedTheory: seriesOn(hidden, 2), biased: seriesOn(hidden, 3) });
  },
  spread: (s, T) => (hit, hidden = []) =>
    T.spread(spreadRows(s)[hit.index], { varMean: seriesOn(hidden, 0), varMeanTheory: seriesOn(hidden, 1), varVariance: seriesOn(hidden, 2), varVarianceTheory: seriesOn(hidden, 3), normalVariance: seriesOn(hidden, 4) }),
  histogram: (h, T) => (hit, hidden = []) => {
    const b = h.bars[hit.index];
    return b ? T.bin(b.from, b.to, b.share, hidden.includes('curve') ? null : normalShare(h.normal, b.from, b.to)) : null;
  },
  coverage: (s, T) => (hit, hidden = []) => T.coverage(inferenceRows(s)[hit.index], { t: seriesOn(hidden, 2), chi2: seriesOn(hidden, 3) }),
  scatter: (data, T) => (hit) => T.hacker(hit.index + 1, data.xs[hit.index], data.ys[hit.index]),
  bessel: (state, data, T) => (hit, hidden = []) => {
    const c = data.x[hit.index];
    const h = state.history.find((row) => row[0] === c);
    return h ? T.bessel(h[0], h[1], h[2], { variance: seriesOn(hidden, 2), biased: seriesOn(hidden, 3) }) : null;
  },
  intervals: (batch, T) => (hit) => T.interval(batch.rows[hit.index], batch.param),
};

// ---------------------------------------------------------------------------
// Tabelle legate ai grafici
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
const LINKED_TABLES = Object.freeze({
  steps: 'hw4-steps-table',
  cancellation: 'hw4-cancellation-table',
  averages: 'hw4-averages-table',
  spread: 'hw4-spread-table',
  inference: 'hw4-inference-table',
});

const tableById = (id) => () => document.getElementById(id);

// one row per point of the chart, in the same order
const rowPerPoint = (id) => Object.freeze({ table: tableById(id), row: (hit) => hit.index, point: (row) => row });

// the cancellation table has five offsets, the stability curve every power from 10^0 to 10^14: a
// row stands at its power (the offset 0 at 10^0, exact for both), a point marks the nearest row
const CANCELLATION_POWERS = hw.CANCELLATION_OFFSETS.map((c) => (c > 0 ? Math.round(Math.log10(c)) : 0));

/**
 * The links of the charts (chartkit/kitChart.js), { table, row, point }: the point
 * under the pointer marks its row of the table, and a row under the
 * pointer outlines its point.
 */
const links = {
  steps: rowPerPoint(LINKED_TABLES.steps),
  cancellation: Object.freeze({
    table: tableById(LINKED_TABLES.cancellation),
    row: (hit) => {
      const power = hw.STABILITY_POWERS[hit.index];
      let best = 0;
      CANCELLATION_POWERS.forEach((p, i) => {
        if (Math.abs(p - power) < Math.abs(CANCELLATION_POWERS[best] - power)) best = i;
      });
      return best;
    },
    point: (row) => hw.STABILITY_POWERS.indexOf(CANCELLATION_POWERS[row]),
  }),
  averages: rowPerPoint(LINKED_TABLES.averages),
  spread: rowPerPoint(LINKED_TABLES.spread),
  inference: rowPerPoint(LINKED_TABLES.inference),
};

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

return { SECTIONS, tocEntries, DEFAULT_DATA_TEXT, DATA_LENGTH, stepsChart, stepsCheck, ERROR_FLOOR, ERROR_CEILING, stabilityChart, stabilityFacts, FIELD_LENGTH, DEFAULT_PARAMS, fieldsOf, DEFAULT_INPUTS, readInputs, sameParams, applyInputs, allValid, paramsKey, parseParamsKey, inputBadge, lawRows, scoresChart, ANIMATION, animationOptions, averageRows, averageFacts, comparisonFacts, meansChart, variancesChart, spreadRows, spreadChart, spreadFacts, latticeBins, normalCurve, AXIS_MODES, reveal, nHandle, nIndexAt, spreadHistogram, inferenceRows, coverageChart, inferenceFacts, scatterData, DRAG, DIGIT_DATASETS, DIGIT_POWERS, digitMarks, digitsReport, BESSEL_N, BESSEL_MAX, INTERVAL_NS, LEVELS, INTERVAL_SIZE, besselStart, besselAdvance, besselChart, intervalBatch, intervalChart, TEST_GROUPS, statTests, expectedVerdicts, testSummary, legends, tips, LINKED_TABLES, links, scheduleFrameJob };
})();

var guides$ = (function () {
'use strict';

// src/pages/statistics/hw4/guides.js
// Le guide dei grafici dell'Homework #4, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, quello che si legge
// dai dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma. La legge dei
// punteggi, quanti sono gli hacker e quanti sistemi attaccano li sceglie chi
// legge: le parole reggono con tutti, perche' guardano il grafico com'e'
// adesso.
const hw = Homework4;
const { aroundPaths, firstWhere, highest, last, middleOf, valueAt, valuesOf } = kitRead$;
const { HIGHEST_BAR, TALLER, gridOf, join } = kitRecipes$;
const { axis, find, guide, here, light, look, move, pick, sketch, so } = kitSteps$;

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

const SCORES_EACH = ['quanti punteggi a testa', 'how many scores each'];
const HOW_MANY_HACKERS = ['quanti hacker', 'how many hackers'];
const HOW_SCATTERED = ['quanto sono sparsi', 'how scattered they are'];
const ON_AVERAGE = ['la stima, in media', 'the estimate, on average'];

/** The larger of some numbers by size, without their sign. */
const size = Math.abs;

// ---------------------------------------------------------------------------
// Part 1. Media e varianza a mano a mano che i dati arrivano
// ---------------------------------------------------------------------------

/** How much of the spread of all the numbers comes from the last one alone. */
const fromTheLast = ({ data }) => data.increment / (data.previousSS + data.increment);
const far = guide(
  ['Quanto pesa un valore lontano dagli altri?', 'How much does a value far from the others weigh?'],
  light(['points', 'new'], ['Ogni pallino è un numero. Quello rosso è l\'ultimo arrivato: si può trascinare, e anche gli altri.', 'Each dot is a number. The red one is the last to arrive: it can be dragged, and so can the others.']),
  light('means', (c) => [`Le due linee verticali sono la media: quella tratteggiata senza il numero rosso, quella continua con lui. L'ha spostata di ${c.F.about(size(c.data.mean - c.data.previousMean))}.`, `The two vertical lines are the average: the dashed one without the red number, the solid one with it. It moved the average by ${c.F.about(size(c.data.mean - c.data.previousMean))}.`]),
  move('drag-x', (p, c) => size(c.data.delta) <= 0.3, ['Portate il pallino rosso sulla linea tratteggiata, la media degli altri. Che cosa succede al rettangolo in basso?', 'Move the red dot onto the dashed line, the average of the others. What happens to the rectangle below?'], {
    after: ['Quasi sparisce: un numero uguale alla media non sposta niente, e non rende i numeri più sparsi.', 'It almost vanishes: a number equal to the average moves nothing, and does not make the numbers more scattered.'],
  }),
  move('drag-x', (p, c) => size(c.data.delta) >= 4.9, ['Ora portatelo più lontano che potete da quella linea.', 'Now move it as far as you can from that line.'], {
    after: (c) => [`Il rettangolo è diventato grande: quanto i numeri sono sparsi dipende per ${c.F.hundred(fromTheLast(c))} parti su 100 da questo numero solo.`, `The rectangle has become large: ${c.F.hundred(fromTheLast(c))} parts out of 100 of how scattered the numbers are come from this number alone.`],
  }),
  light(['previousSS', 'delta', 'directSS'], ['Le due barre misurano la stessa cosa. Quella di sopra aggiunge il rettangolo a quello che si sapeva già; quella di sotto rifà i conti con tutti i numeri. Sono uguali.', 'The two bars measure the same thing. The upper one adds the rectangle to what was known already; the lower one does the sums again with all the numbers. They are equal.']),
  so(['Tantissimo: due volte più lontano, conta quattro volte tanto. E per aggiornare i conti basta l\'ultimo numero: gli altri non serve riguardarli.', 'A great deal: twice as far, it counts four times as much. And the last number is enough to update the sums: there is no need to look at the others again.']),
);

/** The numbers that have arrived, from the second on, by how much they moved the average: the one that moved it most first, and any that did as much. */
function pushes(c) {
  const list = c.data.rows.slice(1, c.data.k).map((r) => ({ x: r.k, y: r.mean, by: size(r.mean - r.previous) }));
  const most = Math.max(...list.map((p) => p.by));
  return list.filter((p) => p.by >= most * (1 - 1e-9));
}
const arriving = guide(
  ['Come cambia la media a ogni numero che arriva?', 'How does the average change as each number arrives?'],
  look(['I numeri arrivano uno alla volta, da sinistra a destra. Più un pallino è in alto, più il numero è grande.', 'The numbers arrive one at a time, from left to right. The higher a dot, the larger the number.'], { x: ['in ordine di arrivo', 'in order of arrival'], y: ['quanto valgono', 'how large they are'], light: 'points' }),
  move('steps-play', (p, c) => c.data.k < c.data.rows.length && c.data.k >= Math.min(3, c.data.rows.length - 1), ['Premete il pulsante e guardate la linea: è la media dei numeri arrivati fin lì.', 'Press the button and watch the line: it is the average of the numbers that have arrived so far.'], {
    light: ['points', 'mean'],
    after: ['Ogni numero nuovo la tira verso di sé, ma solo per un pezzetto.', 'Each new number pulls it towards itself, but only part of the way.'],
  }),
  find(pushes, {
    light: ['points', 'mean'],
    quiet: true,
    text: ['Quale numero, fin qui, ha spostato di più la linea? Passateci sopra, o toccatelo.', 'Which number, so far, has moved the line the most? Move over it, or tap it.'],
    after: (c) => [`È il ${c.F.int(c.found.x)}° arrivato, e l'ha spostata di ${c.F.about(c.found.by)}. Pesava per uno su ${c.F.int(c.found.x)}: più ne sono già arrivati, meno pesa quello nuovo.`, `It was arrival number ${c.F.int(c.found.x)}, and it moved it by ${c.F.about(c.found.by)}. It weighed one in ${c.F.int(c.found.x)}: the more have arrived already, the less the new one weighs.`],
  }),
  light('band', ['La fascia dice quanto i numeri sono sparsi intorno alla media. Se ne arriva uno lontano, si allarga.', 'The band says how scattered the numbers are around the average. If one arrives far away, it widens.']),
  so(['Sempre di meno: il decimo numero pesa un decimo, il millesimo un millesimo. Basta ricordare la media e quanti ne sono arrivati, e si può tenere il conto di milioni di dati.', 'Less and less: the tenth number weighs one tenth, the thousandth one thousandth. Remembering the average and how many have arrived is enough to keep track of millions of data.']),
);

const HOW_WRONG = ['di quanto si sbaglia', 'how far off it is'];
/** The size of the numbers, in zeros, of the time of a computer in milliseconds. */
const CLOCK = 12;
/** The first size of the numbers for which the textbook formula is wrong by as much as the answer itself. */
const useless = (c) => firstWhere(c, 0, (v) => v >= 1);
const digitsLeft = (error) => Math.max(0, Math.floor(-Math.log10(error)));
const sameFormula = guide(
  ['Perché tre formule uguali danno risultati diversi?', 'Why do three equal formulas give different results?'],
  look((c) => join([`Tre modi di misurare quanto sono sparsi ${c.F.int(hw.STABILITY_SIZE)} punteggi. Se si aggiunge a tutti lo stesso numero, anche enorme, la risposta non dovrebbe cambiare.`, `Three ways to measure how scattered ${c.F.int(hw.STABILITY_SIZE)} scores are. Adding the same number to all of them, even a huge one, should not change the answer.`], gridOf)(c), { x: ['quanti zeri ha quel numero', 'how many zeros that number has'], y: HOW_WRONG }),
  sketch('series:0', ['Questa è la formula dei libri. Continuate voi: di quanto sbaglia, quando i numeri diventano enormi?', 'This is the textbook formula. Go on with it yourself: how far off is it, when the numbers become huge?'], {
    given: 0.2,
    hide: ['series:1', 'series:2'],
    after: ['Ogni zero in più le costa due cifre giuste.', 'Each extra zero costs it two right digits.'],
  }),
  find((c) => ({ x: c.data.x[useless(c)], y: valuesOf(c, 0)[useless(c)] }), {
    light: 'series:0',
    quiet: true,
    text: ['Da dove in poi l\'errore è più grande della risposta stessa, cioè sta sopra 1? Passateci sopra, o toccatelo.', 'From where on is the error larger than the answer itself, that is, above 1? Move over it, or tap it.'],
    after: (c) => [`Con ${c.F.int(c.data.x[useless(c)])} zeri il risultato non vale più niente. E l'ora di un computer, contata in millesimi di secondo, è un numero da ${c.F.int(CLOCK)} zeri.`, `With ${c.F.int(c.data.x[useless(c)])} zeros the result is worth nothing. And the time of a computer, counted in thousandths of a second, is a number with ${c.F.int(CLOCK)} zeros.`],
  }),
  light('series:2', (c) => [`Questa invece aggiorna i conti a ogni numero che arriva: con ${c.F.int(CLOCK)} zeri ha ancora ${c.F.int(digitsLeft(valueAt(c, 2, CLOCK)))} cifre giuste.`, `This one updates the sums as each number arrives: with ${c.F.int(CLOCK)} zeros it still has ${c.F.int(digitsLeft(valueAt(c, 2, CLOCK)))} right digits.`]),
  so(['Il computer tiene circa 16 cifre. La formula dei libri toglie fra loro due numeri enormi e quasi uguali, e le cifre buone spariscono. Le altre usano le distanze dalla media, che restano piccole.', 'The computer keeps about 16 digits. The textbook formula subtracts two huge, almost equal numbers, and the good digits vanish. The others use the distances from the average, which stay small.']),
);

// ---------------------------------------------------------------------------
// 2.1-2.3 I punteggi, e le stime di ogni hacker
// ---------------------------------------------------------------------------

/** The score that the law never gives, if any, and whether all of them are equally common. */
const never = (c) => c.data.bars.find((b) => b.prob === 0);
const allAlike = (c) => c.data.bars.every((b) => size(b.prob - c.data.bars[0].prob) < 1e-9);
/** A bar is one score, or all those between two. */
const named = (c, bar) => (Number.isInteger(middleOf(bar)) ? [`Il ${bar.k} esce`, `A ${bar.k} comes up`] : [`Un punteggio fra ${bar.from} e ${bar.to} esce`, `A score between ${bar.from} and ${bar.to} comes up`]);
const THE_MEAN = (c) => [`La media è ${c.F.about(c.data.mu, 3)}.`, `The average is ${c.F.about(c.data.mu, 3)}.`];
const scores = guide(
  ['Che punteggi prendono gli hacker?', 'What scores do the hackers get?'],
  look(join(['Ogni hacker attacca tanti sistemi, e ogni attacco prende un punteggio da 0 a 10. Una barra dice quanto spesso esce.', 'Each hacker attacks many systems, and each attack gets a score from 0 to 10. A bar says how often it comes up.'], ['Più è alta, più spesso.', 'The taller, the more often.']), { x: ['il punteggio', 'the score'], y: ['quanto spesso esce', 'how often it comes up'] }),
  find((c) => ({ x: middleOf(never(c)), y: 0 }), {
    when: never,
    quiet: true,
    text: ['Nel mezzo c\'è un punteggio che non esce mai: quale? Passateci sopra, o toccatelo.', 'In the middle there is a score that never comes up: which one? Move over it, or tap it.'],
    after: (c) => [`È il ${never(c).k}: un attacco fallito vale al massimo ${never(c).k - 1}, uno riuscito almeno ${never(c).k + 1}.`, `It is ${never(c).k}: a failed attack is worth at most ${never(c).k - 1}, a successful one at least ${never(c).k + 1}.`],
  }),
  find('max', {
    when: (c) => !never(c) && !allAlike(c),
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) => {
      const [it, en] = named(c, highest(c));
      return [`${it} ${c.F.often(highest(c).value)}: più di tutti gli altri.`, `${en} ${c.F.often(highest(c).value)}: more than any other.`];
    },
  }),
  light('bars', (c) => [`Qui le barre sono tutte alte uguali: ogni punteggio, da 0 a 10, esce ${c.F.often(c.data.bars[0].prob)}.`, `Here the bars are all equally tall: each score, from 0 to 10, comes up ${c.F.often(c.data.bars[0].prob)}.`], { when: allAlike }),
  pick(
    ['A occhio, quanto prende in media un hacker?', 'By eye, what does a hacker get on average?'],
    [
      [['Meno di 4', 'Less than 4'], (c) => c.data.mu < 4, THE_MEAN],
      [['Fra 4 e 6', 'Between 4 and 6'], (c) => c.data.mu >= 4 && c.data.mu <= 6, THE_MEAN],
      [['Più di 6', 'More than 6'], (c) => c.data.mu > 6, THE_MEAN],
    ],
  ),
  so(['Da 0 a 10, ma il disegno delle barre cambia con la regola scelta. Da qui in poi ogni hacker si riassume con due numeri: quanto prende in media, e quanto i suoi punteggi sono sparsi.', 'From 0 to 10, but the shape of the bars changes with the rule chosen. From here on each hacker is summed up by two numbers: what they get on average, and how scattered their scores are.'], { marks: (c) => [here(c.data.mu, ['la media', 'the average'])] }),
);

const onMeans = (c) => c.data.quantity === 'mean';
const funnel = (c) => aroundPaths(c, c.data.n / 50);
const within = (c, k) => c.F.about(2 * c.data.theory(k).sd);
const [FEW, MANY] = [100, 400];
const HALVED = (c) => [`Dopo ${c.F.int(FEW)} punteggi si sta di solito entro ${within(c, FEW)} dal valore vero, dopo ${c.F.int(MANY)} entro ${within(c, MANY)}.`, `After ${c.F.int(FEW)} scores one is usually within ${within(c, FEW)} of the true value, after ${c.F.int(MANY)} within ${within(c, MANY)}.`];
const paths = guide(
  ['Quanti punteggi servono per conoscere un hacker?', 'How many scores does it take to know a hacker?'],
  light('first', (c) => (onMeans(c) ? ['Ogni linea è un hacker: la media dei suoi punteggi, dopo il primo, dopo il secondo e così via. Quella rossa è il primo hacker.', 'Each line is a hacker: the average of their scores, after the first, after the second and so on. The red one is the first hacker.'] : ['Ogni linea è un hacker: quanto sono sparsi i suoi punteggi, dopo il secondo, dopo il terzo e così via. Quella rossa è il primo hacker.', 'Each line is a hacker: how scattered their scores are, after the second, after the third and so on. The red one is the first hacker.']), {
    marks: (c) => [axis('x', ['quanti punteggi', 'how many scores']), axis('y', onMeans(c) ? ['la sua media', 'their average'] : HOW_SCATTERED)],
  }),
  move('paths-play', (p, c) => c.data.k < c.data.n && c.data.k >= c.data.n / 10, ['Premete il pulsante: che cosa fanno le linee?', 'Press the button: what do the lines do?'], {
    after: ['All\'inizio saltano, perché con pochi punteggi uno solo sposta tutto. Poi si calmano, e vanno tutte verso la stessa altezza.', 'At first they jump, because with few scores a single one moves everything. Then they calm down, and all head for the same height.'],
  }),
  light('band', ['Eccole da vicino. La linea tratteggiata è il valore vero. Nella fascia ci stanno di solito 95 hacker su 100: prima si stringe in fretta, poi sempre più piano.', 'Here they are up close. The dashed line is the true value. Usually 95 hackers out of 100 are inside the band: it narrows fast at first, then more and more slowly.'], { closer: funnel }),
  pick(
    ['Con 4 volte i punteggi, di quanto si stringe la fascia?', 'With 4 times the scores, how much narrower is the band?'],
    [
      [['Diventa un quarto', 'It becomes a quarter'], false, HALVED],
      [['Diventa circa la metà', 'It becomes about half'], true, HALVED],
      [['Resta uguale', 'It stays the same'], false, HALVED],
    ],
    { closer: funnel },
  ),
  light(['now', 'law'], ['Di lato si vede quanti hacker sono a ogni altezza in questo momento. La curva è quella che la teoria prevede: più punteggi ci sono, meglio le barre la seguono.', 'At the side, how many hackers are at each height right now. The curve is the one the theory predicts: the more scores there are, the better the bars follow it.'], { closer: (c) => aroundPaths(c, c.data.k) }),
  so(['Pochi per farsi un\'idea, tanti per esserne sicuri: per sbagliare la metà ne servono quattro volte tanti.', 'A few to get an idea, many to be sure: to be half as wrong it takes four times as many.']),
);

// ---------------------------------------------------------------------------
// 2.4-2.5 La media delle medie, e le due formule della varianza
// ---------------------------------------------------------------------------

/** The dot furthest from the true value, and whether it lies outside the band. */
function furthest(c) {
  const [truth] = valuesOf(c, 0);
  const list = c.data.x.map((x, i) => ({ x, y: valuesOf(c, 1)[i], off: size(valuesOf(c, 1)[i] - truth), out: valuesOf(c, 1)[i] < c.data.series[0].band[i][0] || valuesOf(c, 1)[i] > c.data.series[0].band[i][1] }));
  return list.reduce((a, b) => (b.off > a.off ? b : a));
}
const averages = guide(
  ['La media delle medie cade sul valore vero?', 'Does the average of the averages hit the true value?'],
  look((c) => [`Ogni hacker ha la media dei suoi punteggi, e un pallino è la media di quelle di ${c.F.int(c.data.hackers)} hacker. A sinistra hanno ${c.F.int(c.data.x[0])} punteggi a testa, a destra ${c.F.int(last(c.data.x))}.`, `Each hacker has the average of their scores, and a dot is the average of those of ${c.F.int(c.data.hackers)} hackers. On the left they have ${c.F.int(c.data.x[0])} scores each, on the right ${c.F.int(last(c.data.x))}.`], { x: SCORES_EACH, y: ['la media delle medie', 'the average of the averages'], light: 'series:1' }),
  light('series:0', ['La linea tratteggiata è il valore vero. Il caso sposta un po\' i pallini, ma di solito, 95 volte su 100, restano nella fascia.', 'The dashed line is the true value. Chance moves the dots a little, but usually, 95 times out of 100, they stay inside the band.']),
  find(furthest, {
    quiet: true,
    text: ['Qual è il pallino più lontano dal valore vero? Passateci sopra, o toccatelo.', 'Which dot is furthest from the true value? Move over it, or tap it.'],
    after: (c) => {
      const { off, out } = c.found;
      return out ? [`Sbaglia di ${c.F.about(off)}, e sta fuori dalla fascia: ogni tanto succede, e non vuol dire niente.`, `It is off by ${c.F.about(off)}, and lies outside the band: it happens now and then, and means nothing.`] : [`Sbaglia di ${c.F.about(off)}, e sta nella fascia: basta il caso a spiegarlo.`, `It is off by ${c.F.about(off)}, and lies inside the band: chance is enough to explain it.`];
    },
  }),
  pick(
    (c) => [`Con ${c.F.int(c.data.x[0])} punteggi un hacker solo sbaglia di solito di ${c.F.about(c.data.alone[0])}. Perché tutti insieme sbagliano molto meno?`, `With ${c.F.int(c.data.x[0])} scores a single hacker is usually off by ${c.F.about(c.data.alone[0])}. Why are they much less wrong all together?`],
    [
      [['Chi sbaglia in più compensa chi sbaglia in meno', 'Those too high make up for those too low'], true, ['Nessuna delle due parti è favorita, quindi nella media gli errori si cancellano quasi del tutto.', 'Neither side is favoured, so in the average the errors cancel out almost completely.']],
      [['È un colpo di fortuna', 'It is a stroke of luck'], false, ['Succede a ogni numero di punteggi: gli errori in più e quelli in meno si compensano.', 'It happens for every number of scores: the errors up and the errors down make up for each other.']],
      [['Gli hacker migliori contano di più', 'The best hackers count for more'], false, ['Contano tutti allo stesso modo: sono gli errori in più e quelli in meno che si compensano.', 'They all count the same: it is the errors up and the errors down that make up for each other.']],
    ],
  ),
  so(['Sì, anche con pochissimi punteggi a testa: la media non sbaglia più da una parte che dall\'altra. Ma vale per tanti hacker insieme: uno solo può sbagliare di molto.', 'Yes, even with very few scores each: the average does not err more on one side than on the other. But this holds for many hackers together: a single one can be far off.']),
);

const FROM_ITS_OWN = ['Misura dalla media degli stessi punteggi, che sta proprio in mezzo a loro: le distanze vengono sempre un po\' corte.', 'It measures from the average of the same scores, which lies right in their middle: the distances always come out a little short.'];
const twoFormulas = guide(
  ['Perché una delle due formule dice sempre di meno?', 'Why does one of the two formulas always say less?'],
  look((c) => [`Quanto sono sparsi i punteggi? Ogni hacker lo stima dai suoi, con due formule quasi uguali. Ecco la media delle stime di ${c.F.int(c.data.hackers)} hacker; la linea tratteggiata più in alto è il valore vero.`, `How scattered are the scores? Each hacker estimates it from their own, with two formulas almost alike. Here is the average of the estimates of ${c.F.int(c.data.hackers)} hackers; the higher dashed line is the true value.`], { x: SCORES_EACH, y: ON_AVERAGE }),
  light(['series:0', 'series:1'], ['Questa formula divide per uno in meno di quanti sono i punteggi, e resta vicina al valore vero anche con pochissimi dati.', 'This formula divides by one less than the number of scores, and stays close to the true value even with very few data.']),
  find('min', {
    part: 'series:3',
    light: ['series:0', 'series:2', 'series:3'],
    quiet: true,
    text: ['Questa divide per quanti sono i punteggi. Qual è il suo pallino più basso? Passateci sopra, o toccatelo.', 'This one divides by the number of scores. Which is its lowest dot? Move over it, or tap it.'],
    after: (c) => {
      const share = c.F.hundred(c.found.y / valuesOf(c, 0)[0]);
      return [`Con ${c.F.int(c.found.x)} punteggi a testa arriva solo a ${share} su 100 del valore vero.`, `With ${c.F.int(c.found.x)} scores each it only gets to ${share} out of 100 of the true value.`];
    },
  }),
  pick(
    ['Perché dice sempre di meno?', 'Why does it always say less?'],
    [
      [['Gli hacker sono troppo pochi', 'There are too few hackers'], false, FROM_ITS_OWN],
      [['Misura dalla media degli stessi punteggi', 'It measures from the average of the same scores'], true, FROM_ITS_OWN],
      [['Il computer arrotonda', 'The computer rounds'], false, FROM_ITS_OWN],
    ],
  ),
  so(['Perché guarda le distanze dalla media dei suoi punteggi e non da quella vera. Dividere per uno in meno ripara l\'errore esattamente; con tanti punteggi le due formule diventano uguali.', 'Because it looks at the distances from the average of its own scores and not from the true one. Dividing by one less repairs the error exactly; with many scores the two formulas become the same.']),
);

/** How far apart the two dashed lines of the live experiment are. */
const apart = (c) => valuesOf(c, 0)[0] - valuesOf(c, 1)[0];
const A_SMALLER_NUMBER = ['Dividere per un numero più piccolo dà un risultato più grande.', 'Dividing by a smaller number gives a larger result.'];
const ONE_LESS = 30;
const oneLess = guide(
  ['Si divide per quanti sono, o per uno in meno?', 'Divide by how many there are, or by one less?'],
  look((c) => [`Si prendono gruppi di ${c.F.int(c.data.n)} punteggi, e di ognuno si stima quanto sono sparsi: una volta dividendo per ${c.F.int(c.data.n)}, una per ${c.F.int(c.data.n - 1)}. Poi si fa la media di tutti i gruppi.`, `Groups of ${c.F.int(c.data.n)} scores are taken, and for each one estimates how scattered they are: once dividing by ${c.F.int(c.data.n)}, once by ${c.F.int(c.data.n - 1)}. Then all the groups are averaged.`], { x: ['quanti gruppi', 'how many groups'], y: ON_AVERAGE }),
  move('bessel-play', (p, c) => c.data.count >= 300, ['La linea tratteggiata più in alto è il valore vero. Premete il pulsante: dove si fermano le due medie?', 'The higher dashed line is the true value. Press the button: where do the two averages settle?'], {
    after: ['Una sul valore vero, l\'altra più in basso. Non è sfortuna: con altri gruppi succederebbe di nuovo.', 'One on the true value, the other lower down. It is not bad luck: with other groups it would happen again.'],
  }),
  pick(
    ['Quale delle due divide per uno in meno?', 'Which of the two divides by one less?'],
    [
      [['Quella più in alto', 'The higher one'], true, A_SMALLER_NUMBER],
      [['Quella più in basso', 'The lower one'], false, A_SMALLER_NUMBER],
    ],
  ),
  move('bessel-n', (p, c) => c.data.n >= ONE_LESS, (c) => [`Prendete gruppi di almeno ${c.F.int(ONE_LESS)} punteggi e guardate i numeri a sinistra: quanto distano adesso le due linee tratteggiate?`, `Take groups of at least ${c.F.int(ONE_LESS)} scores and look at the numbers on the left: how far apart are the two dashed lines now?`], {
    when: (c) => c.data.n < ONE_LESS,
    after: (c) => [`Solo ${c.F.about(apart(c))}: dividere per ${c.F.int(c.data.n)} o per ${c.F.int(c.data.n - 1)} è quasi lo stesso.`, `Only ${c.F.about(apart(c))}: dividing by ${c.F.int(c.data.n)} or by ${c.F.int(c.data.n - 1)} is almost the same.`],
  }),
  so(['Per uno in meno: quando si conosce la media, l\'ultimo punteggio è già deciso dagli altri, e non dice niente di nuovo. Con pochi dati cambia molto, con tanti quasi niente.', 'By one less: once the average is known, the last score is already decided by the others, and says nothing new. With few data it makes a big difference, with many almost none.']),
);

// ---------------------------------------------------------------------------
// 2.6 Quanto sono diversi fra loro gli hacker
// ---------------------------------------------------------------------------

/** Where almost all the hackers are, by the law of the theory: two standard deviations on each side. */
const almostAll = ({ data, F }) => [-2, 2].map((sds) => F.sig(Math.max(0, data.normal.mean + sds * data.normal.sd), 3));
/** The same axis for every n, when the reader has chosen the other: otherwise the bars cannot be compared. */
const sameAxis = move('spread-axis', (p) => p['spread-axis'] === 'fixed', ['Scegliete l\'asse uguale per ogni n: la scala resta ferma, e si può confrontare.', 'Choose the same axis for every n: the scale stays still, and one can compare.'], {
  when: (c) => c.params['spread-axis'] !== 'fixed',
  after: ['Adesso la scala è la stessa con pochi punteggi e con tanti.', 'Now the scale is the same with few scores and with many.'],
});
const toTheEnd = (text, after) => move('spread-n', (p, c) => c.data.n === c.data.most, text, { when: (c) => c.data.n < c.data.most, after });
const CANCEL = ['In una media di tanti punteggi quelli alti e quelli bassi si compensano, e gli hacker finiscono per somigliarsi.', 'In an average of many scores the high and the low ones make up for each other, and the hackers end up alike.'];
/** How far off the average of one hacker usually is after k scores: it goes as one over the square root. */
const offAfter = (c, k) => c.F.about(c.data.normal.sd * Math.sqrt(c.data.n / k));
const [LEAST] = hw.N_GRID;
const spreadMeans = guide(
  ['Più tentativi, medie più vicine fra loro?', 'With more attempts, are the averages closer together?'],
  look((c) => join([`Ogni hacker ha la media dei suoi ${c.F.int(c.data.n)} punteggi. Una barra dice quanti hacker hanno quella media.`, `Each hacker has the average of their ${c.F.int(c.data.n)} scores. A bar says how many hackers have that average.`], TALLER)(c), { x: ['la media di un hacker', 'the average of a hacker'], y: HOW_MANY_HACKERS }),
  sameAxis,
  pick(
    ['Se ogni hacker prendesse molti più punteggi, che cosa farebbero le barre?', 'If each hacker got many more scores, what would the bars do?'],
    [
      [['Si stringerebbero intorno a un valore', 'They would close in on one value'], true, CANCEL],
      [['Si allargherebbero', 'They would spread out'], false, CANCEL],
      [['Resterebbero così', 'They would stay like this'], false, CANCEL],
    ],
  ),
  toTheEnd(['Provate: portate il cursore fino in fondo a destra.', 'Try it: move the slider all the way to the right.'], (c) => {
    const [from, to] = almostAll(c);
    return [`Con ${c.F.int(c.data.n)} punteggi a testa quasi tutte le medie stanno fra ${from} e ${to}.`, `With ${c.F.int(c.data.n)} scores each almost all the averages lie between ${from} and ${to}.`];
  }),
  light('curve', ['La curva è quella che la teoria prevede: una campana. Con tanti punteggi le barre la seguono, qualunque sia la forma dei punteggi.', 'The curve is the one the theory predicts: a bell. With many scores the bars follow it, whatever the shape of the scores.']),
  so((c) => [`Sì. Con ${c.F.int(LEAST)} punteggi a testa la media di un hacker sbaglia di solito di ${offAfter(c, LEAST)}, con ${c.F.int(c.data.most)} di ${offAfter(c, c.data.most)}.`, `Yes. With ${c.F.int(LEAST)} scores each the average of a hacker is usually off by ${offAfter(c, LEAST)}, with ${c.F.int(c.data.most)} by ${offAfter(c, c.data.most)}.`]),
);

const spreadVariances = guide(
  ['Anche la stima della dispersione migliora con i dati?', 'Does the estimate of the spread get better with data too?'],
  look((c) => join([`La dispersione è quanto i punteggi sono sparsi. Ogni hacker la stima dai suoi ${c.F.int(c.data.n)}; una barra dice quanti hacker hanno quel risultato.`, `The spread is how scattered the scores are. Each hacker estimates it from their ${c.F.int(c.data.n)}; a bar says how many hackers have that result.`], TALLER)(c), { x: HOW_SCATTERED, y: HOW_MANY_HACKERS }),
  sameAxis,
  move('spread-n', (p, c) => c.data.n === LEAST, ['Cominciamo con pochi dati: portate il cursore tutto a sinistra.', 'Let us begin with few data: move the slider all the way to the left.'], {
    when: (c) => c.data.n !== LEAST,
    after: (c) => [`Adesso ogni hacker ha solo ${c.F.int(c.data.n)} punteggi.`, `Now each hacker has only ${c.F.int(c.data.n)} scores.`],
  }),
  find('max', {
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) =>
      c.data.n === LEAST
        ? [`È vicina allo zero: tanti hacker hanno preso ${c.F.int(LEAST)} punteggi quasi uguali, e sembra che non cambino mai. È solo un caso.`, `It is close to zero: many hackers got ${c.F.int(LEAST)} scores almost alike, and it looks as if they never change. It is only chance.`]
        : [`Con ${c.F.int(c.data.n)} punteggi a testa il risultato più comune è vicino a ${c.F.about(middleOf(highest(c)))}; il valore vero è ${c.F.about(c.data.normal.mean, 3)}.`, `With ${c.F.int(c.data.n)} scores each the most common result is close to ${c.F.about(middleOf(highest(c)))}; the true value is ${c.F.about(c.data.normal.mean, 3)}.`],
  }),
  toTheEnd(['Ora date a ogni hacker tutti i suoi punteggi: portate il cursore fino in fondo a destra.', 'Now give each hacker all their scores: move the slider all the way to the right.'], (c) => {
    const [from, to] = almostAll(c);
    return [`Adesso quasi tutti dicono fra ${from} e ${to}, e il valore vero è ${c.F.about(c.data.normal.mean, 3)}.`, `Now almost all of them say between ${from} and ${to}, and the true value is ${c.F.about(c.data.normal.mean, 3)}.`];
  }),
  so(['Sì, ma ci vuole più pazienza che per la media. Con pochi dati capita spesso di credere un hacker più regolare di quello che è.', 'Yes, but it takes more patience than for the average. With few data one often believes a hacker to be steadier than they are.']),
);

const TEN = 10;
/** The last place of the axis, and how far off the average of a hacker usually is there. */
const atTheEnd = (c) => {
  const n = last(c.data.x);
  return { n, off: Math.sqrt(valueAt(c, 1, n)) };
};
const spreading = guide(
  ['Quanto si guadagna con dieci volte i dati?', 'How much better is it with ten times the data?'],
  look(join(['Quanto sono diverse fra loro le stime degli hacker? Più un pallino è in basso, più si somigliano.', 'How different from each other are the estimates of the hackers? The lower a dot, the more alike they are.'], gridOf), { x: SCORES_EACH, y: ['quanto sono diverse', 'how different they are'] }),
  sketch('series:0', ['Questi pallini sono le medie. Continuate voi: con più punteggi a testa, di quanto scendono?', 'These dots are the averages. Go on yourself: with more scores each, how far do they go down?'], {
    given: 0.25,
    hide: ['series:1', 'series:2', 'series:3', 'series:4'],
    after: ['Scendono sempre dello stesso passo: 10 volte i punteggi, 10 volte più in basso.', 'They always go down at the same pace: 10 times the scores, 10 times lower.'],
  }),
  light(['series:2', 'series:3'], ['Qui invece ogni hacker stima quanto i suoi punteggi sono sparsi: anche queste stime scendono nello stesso modo.', 'Here instead each hacker estimates how scattered their scores are: these estimates go down in the same way too.']),
  move('spread-n', (p, c) => Number(p['spread-n']) === c.data.x.length - 1, ['Trascinate la riga rossa fino in fondo a destra: quanto sbaglia ancora la media di un hacker?', 'Drag the red line all the way to the right: how far off is the average of a hacker still?'], {
    handle: 'n',
    light: ['series:0', 'series:1'],
    when: (c) => Number(c.params['spread-n']) !== c.data.x.length - 1,
    after: (c) => {
      const { n, off } = atTheEnd(c);
      return [`Di solito ${c.F.about(off)}. Con un decimo dei punteggi, ${c.F.int(n / TEN)}, sbagliava di ${c.F.about(off * Math.sqrt(TEN))}: solo ${c.F.fold(Math.sqrt(TEN))} volte tanto.`, `Usually ${c.F.about(off)}. With a tenth of the scores, ${c.F.int(n / TEN)}, it was off by ${c.F.about(off * Math.sqrt(TEN))}: only ${c.F.fold(Math.sqrt(TEN))} times as much.`];
    },
  }),
  so((c) => [`Si sbaglia circa ${c.F.fold(Math.sqrt(TEN))} volte di meno: i pallini scendono di ${TEN}, ma misurano l'errore al quadrato. Per sbagliare ${TEN} volte di meno servono ${TEN * TEN} volte i dati.`, `About ${c.F.fold(Math.sqrt(TEN))} times less wrong: the dots go down by ${TEN}, but they measure the error squared. To be ${TEN} times less wrong it takes ${TEN * TEN} times the data.`]),
);

// ---------------------------------------------------------------------------
// 2.7 Quanto fidarsi di un campione solo
// ---------------------------------------------------------------------------

/** A share as a number out of 100, to a tenth, or to a hundredth where a tenth would round it to all of them. */
const outOf100 = (c, v) => c.F.plain(Number((100 * v).toFixed(v < 1 && v > 0.9995 ? 2 : 1)));
const promise = guide(
  ['Una garanzia al 95% vale anche con pochi dati?', 'Does a 95% guarantee hold with few data too?'],
  look(['Ogni hacker, dai suoi punteggi, dice: "il valore vero sta fra qui e qui", e promette di avere ragione 95 volte su 100. Ecco quanti hanno ragione davvero.', 'Each hacker, from their scores, says: "the true value is between here and here", and promises to be right 95 times out of 100. Here is how many really are.'], { x: SCORES_EACH, y: ['quanti hanno ragione', 'how many are right'] }),
  find('min', {
    part: 'series:2',
    light: ['series:0', 'series:2'],
    quiet: true,
    text: ['La linea tratteggiata è la promessa, 95 su 100. L\'altra dice quanti azzeccano la media: dov\'è più bassa? Passateci sopra, o toccatela.', 'The dashed line is the promise, 95 out of 100. The other says how many get the average right: where is it lowest? Move over it, or tap it.'],
    after: (c) => [`Con ${c.F.int(c.found.x)} punteggi a testa hanno ragione ${outOf100(c, c.found.y)} hacker su 100.`, `With ${c.F.int(c.found.x)} scores each, ${outOf100(c, c.found.y)} hackers out of 100 are right.`],
  }),
  light(['series:1', 'series:3'], (c) => [`Questa è la promessa su quanto i punteggi sono sparsi. I suoi conti valgono solo se i punteggi fanno una campana: qui, anche con tanti dati, si ferma a ${outOf100(c, valuesOf(c, 1)[0])} su 100.`, `This is the promise on how scattered the scores are. Its sums hold only if the scores make a bell: here, even with many data, it settles at ${outOf100(c, valuesOf(c, 1)[0])} out of 100.`]),
  so(['Non sempre. Con pochi dati può valere meno di quanto dice; con tanti, sulla media, vale qualunque sia la forma dei punteggi.', 'Not always. With few data it may be worth less than it says; with many, on the average, it holds whatever the shape of the scores.']),
);

/** What the cloud does from left to right, by the theory and not by the hackers at hand: with few of them chance may tilt it. */
const CLOUD = 0.1;
const rises = (c) => c.data.link > CLOUD;
const falls = (c) => c.data.link < -CLOUD;
const THE_CLOUD = (c) => {
  if (rises(c)) return ['Chi ha una media più alta ha, di solito, anche punteggi più sparsi.', 'Those with a higher average usually have more scattered scores too.'];
  return falls(c) ? ['Chi ha una media più alta ha, di solito, punteggi meno sparsi.', 'Those with a higher average usually have less scattered scores.'] : ['Sapere la media di un hacker non dice se i suoi punteggi sono più o meno sparsi.', 'Knowing the average of a hacker does not tell whether their scores are more or less scattered.'];
};
const cloud = guide(
  ['Chi prende in media di più ha punteggi più sparsi?', 'Do higher averages come with more scattered scores?'],
  look((c) => [`Ogni punto è un hacker con ${c.F.int(c.data.n)} punteggi: più è a destra, più alta è la sua media; più è in alto, più i suoi punteggi sono sparsi.`, `Each point is a hacker with ${c.F.int(c.data.n)} scores: the further right, the higher their average; the higher up, the more scattered their scores.`], { x: ['la sua media', 'their average'], y: HOW_SCATTERED, light: 'points' }),
  light('center', ['Le due linee tratteggiate si incrociano sul valore vero, uguale per tutti. Gli hacker sono lontani da lì solo per caso.', 'The two dashed lines cross at the true value, the same for all. The hackers are away from there only by chance.']),
  pick(
    ['Guardate la nuvola da sinistra a destra: che cosa fa?', 'Look at the cloud from left to right: what does it do?'],
    [
      [['Sale', 'It goes up'], rises, THE_CLOUD],
      [['Scende', 'It goes down'], falls, THE_CLOUD],
      [['Nessuna delle due', 'Neither'], (c) => !rises(c) && !falls(c), THE_CLOUD],
    ],
    { hide: 'slope' },
  ),
  light(['points', 'slope'], ['Questa linea l\'ha prevista la teoria, senza guardare i punti: passa in mezzo alla nuvola.', 'This line was predicted by the theory, without looking at the points: it runs through the middle of the cloud.']),
  so((c) => {
    if (rises(c)) return ['Qui sì: i punteggi alti sono i più rari e lontani dagli altri. Chi ne trova qualcuno in più alza insieme la media e la dispersione.', 'Here they do: high scores are the rarest and furthest from the others. Those who get a few more of them raise both the average and the spread.'];
    return falls(c) ? ['Qui è il contrario: sono i punteggi bassi i più rari e lontani dagli altri. Chi ne trova qualcuno in più abbassa la media e alza la dispersione.', 'Here it is the opposite: low scores are the rarest and furthest from the others. Those who get a few more of them lower the average and raise the spread.'] : ['Qui no: punteggi alti e bassi sono distribuiti allo stesso modo intorno al centro, e nessuno dei due tira da una parte.', 'Here they do not: high and low scores are arranged in the same way around the centre, and neither pulls to one side.'];
  }),
);

const SURE = 0.99;
const promised = (c) => c.F.hundred(1 - c.data.level);
/** How many of the hundred are wrong, in words. */
function howMany({ data: { misses }, F }) {
  if (misses === 0) return ['non sbaglia nessuno', 'nobody is wrong'];
  return misses === 1 ? ['sbaglia 1 hacker su 100', '1 hacker out of 100 is wrong'] : [`sbagliano ${F.int(misses)} hacker su 100`, `${F.int(misses)} hackers out of 100 are wrong`];
}
/** Where the rows that miss the true value are: each at its estimate, the first row at the top. */
const wrongOnes = ({ data }) => data.rows.map((r, i) => ({ x: Math.min(data.x1, Math.max(data.x0, r.est)), y: data.rows.length - i - 0.5, ok: r.ok })).filter((r) => !r.ok);
const intervals = guide(
  ['Quanti intervalli su 100 sbagliano?', 'How many intervals out of 100 are wrong?'],
  look((c) => [`Cento hacker, ognuno con ${c.F.int(c.data.n)} punteggi. Ogni riga è la risposta di uno: "il valore vero sta fra qui e qui".`, `A hundred hackers, each with ${c.F.int(c.data.n)} scores. Each row is the answer of one: "the true value is between here and here".`], { x: ['i valori possibili', 'the possible values'], y: ['gli hacker', 'the hackers'] }),
  light('truth', ['La linea verticale è il valore vero. Nessun hacker lo conosce: qui lo vediamo solo noi.', 'The vertical line is the true value. No hacker knows it: here only we can see it.']),
  find(wrongOnes, {
    when: (c) => c.data.misses > 0,
    quiet: true,
    text: ['Trovate una riga che non tocca la linea verticale: passateci sopra, o toccatela.', 'Find a row that does not touch the vertical line: move over it, or tap it.'],
    after: (c) => {
      const [it, en] = howMany(c);
      return [`Questo hacker sbaglia. In tutto ${it}; la promessa era circa ${promised(c)}.`, `This hacker is wrong. In all, ${en}; the promise was about ${promised(c)}.`];
    },
  }),
  pick(
    ['Con gli stessi dati, come si fa a sbagliare di meno?', 'With the same data, how can one be wrong less often?'],
    [
      [['Con intervalli più larghi', 'With wider intervals'], true, ['Però chi risponde "fra 0 e 10" ha sempre ragione, e non dice niente.', 'But whoever answers "between 0 and 10" is always right, and says nothing.']],
      [['Con intervalli più stretti', 'With narrower intervals'], false, ['Più un intervallo è stretto, più è facile che manchi il valore vero.', 'The narrower an interval, the more easily it misses the true value.']],
    ],
  ),
  move('intervals-level', (p, c) => c.data.level >= SURE, (c) => [`Provate: scegliete il livello ${c.F.int(100 * SURE)}%.`, `Try it: choose the ${c.F.int(100 * SURE)}% level.`], {
    when: (c) => c.data.level < SURE,
    after: (c) => {
      const [it, en] = howMany(c);
      return [`Ora ${it}, ma le righe sono più lunghe: per essere più sicuri si dice qualcosa di meno preciso.`, `Now ${en}, but the rows are longer: to be surer one says something less precise.`];
    },
  }),
  so(['Circa quanti ne annuncia il livello: 5 su 100 al 95%, 1 su 100 al 99%. Con pochissimi dati possono essere di più. E nessuno può sapere se il suo è fra quelli giusti.', 'About as many as the level announces: 5 out of 100 at 95%, 1 out of 100 at 99%. With very few data there may be more. And nobody can know whether theirs is among the right ones.']),
);

/** The guides by the name of their chart, 'section/figure'. */
const GUIDES = Object.freeze({
  'tryDrag/data': far,
  'steps/chart': arriving,
  'stability/errors': sameFormula,
  'scores/hist': scores,
  'trajectories/paths': paths,
  'averages/means': averages,
  'averages/variances': twoFormulas,
  'tryBessel/averages': oneLess,
  'spread/means': spreadMeans,
  'spread/variances': spreadVariances,
  'spread/chart': spreading,
  'inference/coverage': promise,
  'inference/scatter': cloud,
  'tryIntervals/intervals': intervals,
});

return { GUIDES };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw4/texts.js
// I testi dell'Homework #4 in italiano e in inglese. Li usano sia la pagina
// del sito sia il programma scaricabile, cosi' le due versioni dicono le
// stesse cose con le stesse parole. Ogni numero arriva dagli argomenti (i
// risultati della simulazione, i dati scritti nel campo) o dalle costanti
// della libreria: nessuna frase contiene un risultato scritto a mano.
const { BETA, BINOMIAL, CONFIDENCE, DATA_MAX, DEFAULT_M, DEFAULT_N, DEFAULT_P, DEFAULT_SEED, LIMITS, N_GRID, SIGNIFICANCE, SMALL_N, scoreLaw } = Homework4;
const { averageFacts, comparisonFacts, inferenceFacts, spreadFacts } = view$;

/** Number formatting of one language: decimal and thousands separators, the "not available" marker, the multiplication sign. */
function formatters(decimal, thousands, na, times) {
  const local = (s) => (decimal === '.' ? s : s.replace('.', decimal));
  const missing = (v) => v === null || v === undefined || Number.isNaN(v);
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  const sci = (v, digits = 1) => {
    if (missing(v)) return na;
    if (v === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(v)));
    let mant = v / 10 ** e;
    let exp = e;
    if (Number(Math.abs(mant).toFixed(digits)) >= 10) {
      mant /= 10;
      exp += 1;
    }
    return `${local(mant.toFixed(digits))} ${times} 10^${exp}`;
  };
  // fixed decimals, with the thousands grouped: 2828.4 -> 2.828,4 in Italian
  const num = (v, digits = 3) => {
    if (missing(v)) return na;
    const [whole, part] = Math.abs(v).toFixed(digits).split('.');
    const negative = v < 0 && Math.abs(v) >= 0.5 * 10 ** -digits;
    return `${negative ? '-' : ''}${group(whole)}${part ? `${decimal}${part}` : ''}`;
  };
  // significant digits, for numbers of any size (the data of section 1.4)
  const sig = (v, digits = 6) => {
    if (missing(v)) return na;
    if (v === 0) return '0';
    if (Math.abs(v) >= 1e15 || Math.abs(v) < 1e-5) return sci(v, digits - 1);
    const s = String(Number(v.toPrecision(digits)));
    const [whole, part] = s.replace('-', '').split('.');
    return `${v < 0 ? '-' : ''}${group(whole)}${part ? `${decimal}${part}` : ''}`;
  };
  return {
    na,
    decimal,
    int: (v) => (missing(v) ? na : `${v < 0 ? '-' : ''}${group(String(Math.round(Math.abs(Number(v)))))}`),
    num,
    sig,
    // a number with as many decimals as typed (a parameter): 0.2 -> 0,2
    plain: (v) => (missing(v) ? na : local(String(v))),
    pval: (v) => (missing(v) ? na : v === 0 ? `< ${local('1e-300')}` : v < 0.001 ? sci(v) : local(v.toFixed(3))),
    pct: (v, digits = 1) => (missing(v) ? na : `${local((100 * v).toFixed(digits))}%`),
    // a small positive number: four decimals, or powers of ten below 10^-4
    small: (v, digits = 4) => (missing(v) ? na : v === 0 ? '0' : Math.abs(v) < 10 ** -digits ? sci(v) : local(v.toFixed(digits))),
    sci,
    ms: (v) => (missing(v) ? na : v >= 1000 ? `${local((v / 1000).toFixed(2))} s` : `${Math.max(1, Math.round(v))} ms`),
    pow: (e) => `10^${e}`,
  };
}

/**
 * The assignment as the professor wrote it, block by block. The only
 * change is the dash of the two titles, written "-" as everywhere on this
 * site.
 */
const originalAssignment = () => [
  { type: 'h', text: 'Ex. 1 - Welford’s Recurrence Formulas' },
  { type: 'p', text: 'Derive Welford’s recurrence formulas for the sum of squares (SS) and the variance, following the same approach as Knuth’s recurrence formula for the mean.' },
  { type: 'p', text: 'Write the corresponding code. The core logic should require only about 3 lines.' },
  { type: 'h', text: 'Ex. 2 - Sampling Mean and Variance' },
  { type: 'p', text: 'Extend the previous homework by assigning each penetration attempt a score between 0 and 10, drawn from a fixed probability distribution of your choice. Let the theoretical mean and variance of this distribution be μ and σ², respectively.' },
  { type: 'p', text: 'Assume there are m hackers, each attempting to penetrate n systems. Each hacker receives one score for each system, resulting in a trajectory of n scores.' },
  { type: 'p', text: 'For each hacker, use Welford’s recurrence formulas to compute the sampling mean and sampling variance of their n scores.' },
  { type: 'p', text: 'Across the m hackers, compute the average of the sampling means and the average of the sampling variances. Compare these two averages with the theoretical mean μ and variance σ², respectively.' },
  { type: 'p', text: 'What conclusions can you draw from these comparisons? Why are these results useful in inferential statistics? Repeat the experiment for different values of n. How does increasing the number of systems attempted by each hacker affect the variability of the sampling means and sampling variances?' },
];

// ---------------------------------------------------------------------------
// Le formule, scritte una volta: le stesse nelle due lingue
// ---------------------------------------------------------------------------

const KNUTH_FORMULAS = [
  'k M_k = (x_1 + ... + x_(k-1)) + x_k = (k - 1) M_(k-1) + x_k',
  'M_k   = M_(k-1) + (x_k - M_(k-1))/k                    M_1 = x_1',
  '      = M_(k-1) + δ_k/k,       δ_k = x_k - M_(k-1)',
].join('\n');

const SS_FORMULAS = [
  'x_i - M_k = (x_i - M_(k-1)) - δ_k/k                                       i ≤ k - 1',
  'Σ_(i≤k-1) (x_i - M_k)² = SS_(k-1) - 2 (δ_k/k) Σ_(i≤k-1) (x_i - M_(k-1)) + (k - 1) δ_k²/k²',
  '                       = SS_(k-1) + (k - 1) δ_k²/k²                       (Σ_(i≤k-1) (x_i - M_(k-1)) = 0)',
  'x_k - M_k = δ_k - δ_k/k = (k - 1) δ_k/k',
  'SS_k = SS_(k-1) + (k - 1) δ_k²/k² + (k - 1)² δ_k²/k² = SS_(k-1) + ((k - 1)/k) δ_k²',
  'SS_k = SS_(k-1) + (x_k - M_(k-1)) (x_k - M_k)                              SS_1 = 0',
].join('\n');

const VARIANCE_FORMULAS = [
  's_k² = SS_k/(k - 1) = (SS_(k-1) + ((k - 1)/k) δ_k²)/(k - 1)',
  '     = ((k - 2)/(k - 1)) s_(k-1)² + δ_k²/k',
  '     = s_(k-1)² + (δ_k²/k - s_(k-1)²/(k - 1))                       k ≥ 2,  s_1² = 0',
  'v_k  = SS_k/k = v_(k-1) + ((x_k - M_(k-1)) (x_k - M_k) - v_(k-1))/k      v_1 = 0',
].join('\n');

const UNBIASED_FORMULAS = [
  'E[M_n]  = (1/n) Σ E[X_i] = μ',
  'SS_n    = Σ (X_i - μ)² - n (M_n - μ)²',
  'E[SS_n] = n σ² - n Var(M_n) = n σ² - σ² = (n - 1) σ²',
  'E[s_n²] = E[SS_n]/(n - 1) = σ²           E[SS_n/n] = σ² (n - 1)/n',
].join('\n');

const spreadFormulas = (large, normal) =>
  [
    'Var(M_n)       = σ²/n',
    `Var(s_n²)      = μ₄/n - σ⁴ (n - 3)/(n (n - 1))    ≈ (μ₄ - σ⁴)/n  ${large}`,
    `               = 2 σ⁴/(n - 1)                     ${normal}`,
    'Cov(M_n, s_n²) = μ₃/n',
  ].join('\n');

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

/**
 * The labels under the pointer list only what is on screen: `show` says
 * which parts of the chart the reader has not hidden from the legend (a
 * missing key counts as shown), and a label with nothing left is null.
 */
const on = (show, key) => !show || show[key] !== false;
const said = (head, items, sep = ', ') => {
  const kept = items.filter(Boolean);
  return kept.length ? `${head}: ${kept.join(sep)}` : null;
};

const IT = formatters(',', '.', 'n/d', '×');

/** The line of numbers under a hypothesis test, whatever its kind. */
function testLineIt(t) {
  const F = IT;
  switch (t.kind) {
    case 'chi2':
      return `χ² = ${F.num(t.chi2, 1)} su ${F.int(t.classes)} classi (${F.int(t.df)} gradi di libertà), p = ${F.pval(t.pValue)}`;
    case 'mean':
      return `media ${F.num(t.mean, 5)} contro ${F.num(t.expected, 5)}, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'variance':
      return `varianza ${F.sig(t.variance, 5)} contro ${F.sig(t.expected, 5)} (rapporto ${F.num(t.ratio, 4)}), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'jb':
      return `asimmetria ${F.num(t.skewness, 3)}, curtosi in eccesso ${F.num(t.excessKurtosis, 3)}, JB = ${F.num(t.statistic, 2)} (χ² con 2 gradi di libertà), p = ${F.pval(t.pValue)}`;
    case 'proportion':
      return `quota ${F.pct(t.rate, 2)} contro ${F.pct(t.expected, 0)} su ${F.int(t.m)} hacker, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'correlation':
      return `correlazione ${F.num(t.r, 4)} contro ${F.num(t.expected, 4)} su ${F.int(t.m)} hacker (trasformazione di Fisher), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'lag':
      return `correlazione ${F.num(t.r, 5)} su ${F.int(t.pairs)} coppie di punteggi consecutivi, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    default:
      return `p = ${F.pval(t.pValue)}`;
  }
}

/** Where the formulas of section 1.5 break, in words. */
function stabilityIt(f) {
  const F = IT;
  const at = (power) => `c = ${F.pow(power)}`;
  const naive = `La formula da manuale perde la sesta cifra significativa da ${at(f.naive.micro)} e le perde tutte da ${at(f.naive.total)}: l’errore supera il 100%${f.negative ? ', e la varianza esce sbagliata anche nel segno' : ''}.`;
  const welford = f.welford.micro === null ? `Welford resta sotto un errore relativo di 10^-6 fino a ${at(f.maxPower)}.` : `Welford resta sotto un errore relativo di 10^-6 fino a ${at(f.welford.micro - 1)}, e a ${at(f.maxPower)} sbaglia del ${F.pct(f.welford.last, 1)}.`;
  const twoPass = f.twoPass.micro === null ? `Le due passate restano esatte fino a ${at(f.maxPower)}.` : `Le due passate restano sotto 10^-6 fino a ${at(f.twoPass.micro - 1)} e a ${at(f.maxPower)} sbagliano del ${F.pct(f.twoPass.last, 1)}: quando c n supera 2^53 ≈ 9 × 10^15 anche la somma dei dati si arrotonda, e la media da cui partono gli scarti è sbagliata di qualche unità.`;
  return [`Il grafico usa i primi ${F.int(f.size)} punteggi dell’hacker 1 della Part 2 (varianza esatta ${F.num(f.exact, 6)}) spostati di c = 10^0, ..., ${F.pow(f.maxPower)}. ${naive} ${welford} ${twoPass}`];
}

const it = {
  fmt: IT,
  formulas: { knuth: KNUTH_FORMULAS, ss: SS_FORMULAS, variance: VARIANCE_FORMULAS, unbiased: UNBIASED_FORMULAS, spread: spreadFormulas('per n grande', 'per dati normali, μ₄ = 3σ⁴') },
  ui: {
    index: 'Indice',
    indexTitle: 'Indice dell’homework',
    close: 'Chiudi',
    backToTop: 'Torna su',
    computing: 'Simulazione in corso...',
    language: 'Lingua',
    nHandle: (n) => `n = ${IT.int(n)}`,
    error: (m) => `Errore: ${m}`,
  },
  sections: {
    assignment: '0. La consegna',
    part1: 'Part 1 - Le formule ricorsive di Welford',
    knuth: '1.1 La formula di Knuth per la media',
    ss: '1.2 La somma dei quadrati: la formula di Welford',
    variance: '1.3 La varianza',
    steps: '1.4 Passo per passo',
    stability: '1.5 La stabilità numerica',
    checks: '1.6 Verifiche',
    part2: 'Part 2 - Media e varianza campionarie',
    scores: '2.1 La distribuzione dei punteggi',
    input: '2.2 Hacker, sistemi e seme',
    trajectories: '2.3 Le traiettorie, punteggio dopo punteggio',
    averages: '2.4 Le medie sugli hacker',
    comparison: '2.5 Che cosa dice il confronto',
    spread: '2.6 La variabilità al crescere di n',
    inference: '2.7 Perché serve alla statistica inferenziale',
    tryDrag: 'Prova: trascina i dati',
    tryDigits: 'Prova: le cifre che si perdono',
    tryBessel: 'Prova: Bessel in diretta',
    tryIntervals: 'Prova: 100 intervalli di confidenza',
    tests: '3. Riepilogo dei test statistici',
    history: '4. Contesto storico',
    conclusion: '5. Conclusioni',
  },
  assignment: {
    intro: [
      'La consegna ha due parti. La Part 1 chiede di ricavare le formule ricorsive di Welford per la somma dei quadrati (SS) e per la varianza, seguendo lo stesso procedimento della formula ricorsiva di Knuth per la media, e di scriverne il codice, il cui nucleo deve stare in circa tre righe. La Part 2 estende l’Homework #3: ogni tentativo di penetrazione riceve un punteggio fra 0 e 10, estratto da una distribuzione fissa a scelta con media μ e varianza σ²; m hacker attaccano n sistemi ciascuno, e ogni hacker calcola con le formule di Welford la media e la varianza campionarie dei suoi n punteggi. Sugli m hacker si confrontano la media delle medie campionarie con μ e la media delle varianze campionarie con σ², si discutono le conclusioni e la loro utilità per la statistica inferenziale, e si ripete l’esperimento per diversi n, studiando come cambia la variabilità delle medie e delle varianze campionarie.',
      'La Part 1 ricava le formule passo per passo, le anima su dati scelti da chi legge e ne misura la stabilità numerica contro la formula da manuale; il codice richiesto, in tre righe, è nel programma scaricabile in fondo alla pagina. La Part 2 sceglie la distribuzione dei punteggi, simula gli hacker, confronta le medie con μ e σ², risponde alle tre domande della consegna (sezioni 2.5, 2.6 e 2.7) e collega i risultati all’inferenza. La sezione 3 riassume i test statistici, la 4 colloca le idee nel tempo e la 5 trae le conclusioni. Tutti i numeri sono calcolati nel browser, e il programma scaricabile stampa gli stessi. I grafici si muovono: si ingrandiscono (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera), quelli della stabilità numerica e delle medie si disegnano punto per punto, e nella 2.6 e nella 2.7 la n dei campioni si sceglie anche trascinando la sua linea sul grafico.',
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Com’è stato assegnato, in inglese. L’unica modifica è il trattino dei due titoli, scritto "-" come in tutto il sito.',
  },
  part1: {
    intro: [
      'Media e varianza di x_1, x_2, ... si possono calcolare in due modi: tenendo tutti i dati e facendo due passate (prima la media, poi gli scarti dalla media), oppure aggiornando pochi numeri a ogni dato nuovo, senza tenere i dati. Il secondo modo serve quando i dati arrivano in flusso (un sensore, un log, il traffico di una rete) o sono troppi per la memoria, ed è quello della consegna. Una formula ricorsiva dice come passare dalla statistica dei primi k - 1 dati a quella dei primi k usando soltanto il dato nuovo x_k.',
    ],
  },
  knuth: {
    intro: [
      'Sia M_k = (x_1 + ... + x_k)/k la media dei primi k dati. Invece di tenere la somma, la si riscrive con la media precedente: x_1 + ... + x_(k-1) = (k - 1) M_(k-1). Basta separare il dato nuovo dagli altri:',
    ],
    formulasTitle: 'La media, da k - 1 a k dati',
    after: [
      'La media nuova è quella vecchia corretta di una frazione 1/k dello scarto δ_k = x_k - M_(k-1) fra il dato nuovo e la media vecchia. È la formula ricorsiva che Knuth riporta in The Art of Computer Programming (vol. 2, § 4.2.2), e con M_0 = 0 vale anche per k = 1. Il procedimento ha tre passi, che per SS si ripetono identici: si scrive la grandezza dei primi k dati con quella dei primi k - 1, si isola il contributo del dato nuovo, si esprime tutto con lo scarto δ_k.',
      'Rispetto alla somma, la media corrente resta grande quanto i dati, non cresce con k, e la correzione δ_k/k diventa sempre più piccola: dopo molti dati, uno nuovo sposta la media di poco. È lo stesso aggiornamento degli algoritmi a passo decrescente, come l’approssimazione stocastica di Robbins e Monro.',
    ],
  },
  ss: {
    intro: [
      'Sia SS_k = Σ_(i≤k) (x_i - M_k)² la somma dei quadrati degli scarti dei primi k dati dalla loro media. Stesso procedimento: si separano i primi k - 1 dati dal nuovo, e si scrive ogni scarto dalla media nuova come scarto dalla media vecchia meno lo spostamento della media, che per la formula di Knuth è M_k - M_(k-1) = δ_k/k.',
    ],
    formulasTitle: 'La somma dei quadrati, da k - 1 a k dati',
    after: [
      'L’ultima riga è la formula di Welford (1962): l’incremento di SS è il prodotto dei due scarti del dato nuovo, da prima e da dopo l’aggiornamento della media, perché x_k - M_k = ((k - 1)/k) δ_k. I due fattori hanno sempre lo stesso segno, quindi ogni incremento è ≥ 0 e SS non può diventare negativa, cosa che la formula da manuale non garantisce (sezione 1.6).',
      'La stessa formula si ottiene anche dalla scomposizione SS_k = Σ x_i² - k M_k²: sottraendo quella dei primi k - 1 dati e usando k M_k = (k - 1) M_(k-1) + x_k, resta SS_k - SS_(k-1) = x_k² - k M_k² + (k - 1) M_(k-1)² = (x_k - M_(k-1))(x_k - M_k). La prima strada però mostra perché funziona: gli scarti dalla media vecchia sommano a zero, quindi spostare la media aggiunge a SS solo un termine in δ_k².',
    ],
  },
  variance: {
    intro: [
      'La varianza campionaria dei primi k dati è s_k² = SS_k/(k - 1), per k ≥ 2; quella della popolazione, che è anche lo stimatore di massima verosimiglianza per dati normali, è v_k = SS_k/k. Dividendo la formula di Welford si ottengono le loro ricorsioni, nella stessa forma di quella di Knuth:',
    ],
    formulasTitle: 'Le due varianze, da k - 1 a k dati',
    after: [
      'La varianza della popolazione si aggiorna esattamente come una media: è la media corrente dei termini (x_k - M_(k-1))(x_k - M_k), e la sua ricorsione è quella di Knuth applicata a loro. La varianza campionaria ha in più il fattore (k - 2)/(k - 1), che viene dal divisore k - 1; con due dati vale s_2² = δ_2²/2 = (x_2 - x_1)²/2.',
      'Conviene aggiornare M e SS e dividere solo quando serve la varianza: si risparmia una divisione per passo, SS ha senso anche quando la varianza non è ancora definita (k = 1), e le due varianze si ottengono dallo stesso SS. Perché il divisore giusto sia k - 1, la correzione di Bessel, è il cuore della Part 2: la sezione 2.5 lo dimostra e la simulazione lo verifica.',
      'Le tre formule di aggiornamento, δ_k = x_k - M_(k-1), M_k = M_(k-1) + δ_k/k e SS_k = SS_(k-1) + δ_k (x_k - M_k), sono l’algoritmo intero: la terza usa la media già aggiornata dalla seconda, ed è così che il prodotto contiene i due scarti, da prima e da dopo. Scritte in JavaScript sono le tre righe che la consegna chiede: stanno nella funzione welford() di homework4.js, nel programma della sezione "Scarica il codice" in fondo alla pagina, e sono le stesse che la pagina esegue nella tabella della sezione 1.4, nell’animazione della sezione 2.3 e nella simulazione della Part 2, una volta per ogni punteggio di ogni hacker.',
      'Il costo è costante per dato e in memoria: tre numeri (k, M e SS) bastano per qualunque n, e media e varianza si possono leggere a ogni passo. Con i punteggi di un hacker che arrivano un sistema dopo l’altro, sono disponibili in ogni momento senza tornare sui dati: è ciò che la Part 2 usa per avere, in una sola simulazione, i risultati di ogni n.',
      'Due risultati parziali si possono anche unire, per esempio quelli calcolati in parallelo su due parti dei dati: con n_A e n_B dati, n = n_A + n_B e δ = M_B - M_A, la media è M_A + δ n_B/n e la somma dei quadrati SS_A + SS_B + δ² n_A n_B/n (Chan, Golub e LeVeque, 1979). Con n_B = 1 è di nuovo la formula di Welford.',
    ],
  },
  steps: {
    intro: [
      'La tabella e il grafico applicano le tre formule di aggiornamento ai dati del campo, uno alla volta. Per ogni passo k: il dato x_k, lo scarto δ_k = x_k - M_(k-1) dalla media vecchia, la media nuova M_k, lo scarto x_k - M_k dalla media nuova, il loro prodotto (l’incremento di SS), SS_k e la varianza campionaria s_k². Nel grafico i punti sono i dati e la linea la media corrente, con la fascia M_k ± s_k; al passo evidenziato il segmento giallo è δ_k, da M_(k-1) a x_k, e quello viola x_k - M_k, i due fattori dell’incremento.',
      `I dati iniziali sono l’esempio classico 2, 4, 4, 4, 5, 5, 7, 9: media 5, varianza della popolazione 4, varianza campionaria 32/7. Si possono scrivere altri numeri, da 2 a ${DATA_MAX}.`,
    ],
    dataLabel: `I dati (da 2 a ${DATA_MAX} numeri)`,
    dataHint: 'Separati da spazi o da punto e virgola; 2,5 e 2.5 sono lo stesso numero.',
    errors: {
      empty: () => 'Scrivi almeno due numeri.',
      tooMany: () => `Al massimo ${DATA_MAX} numeri.`,
      notNumber: (t) => `"${t}" non è un numero.`,
      tooLarge: (t) => `"${t}" è troppo grande: al massimo 10^15 in valore assoluto.`,
      tooFew: () => 'Servono almeno due numeri.',
    },
    restore: 'Ripristina i dati iniziali',
    stale: 'Finché il campo contiene un errore, la tabella usa gli ultimi dati validi.',
    play: 'Avvia',
    pause: 'Pausa',
    resume: 'Riprendi',
    step: 'Un passo',
    reset: 'Dall’inizio',
    end: 'Alla fine',
    chart: (k, K) => `Le formule ricorsive al passo ${k} di ${K}`,
    legend: ['dati x_k', 'media corrente M_k', 'fascia M_k ± s_k', 'δ_k = x_k - M_(k-1)', 'x_k - M_k'],
    line: (r, previous) => {
      const F = IT;
      if (r.k === 1) return `Passo 1: M_1 = x_1 = ${F.sig(r.x)}, SS_1 = 0; la varianza campionaria non è ancora definita.`;
      return `Passo ${r.k}: δ = ${F.sig(r.x)} - ${F.sig(r.previous)} = ${F.sig(r.delta)}; M_${r.k} = ${F.sig(r.previous)} + ${F.sig(r.delta)}/${r.k} = ${F.sig(r.mean)}; SS_${r.k} = ${F.sig(previous.ss)} + ${F.sig(r.delta)} × ${F.sig(r.after)} = ${F.sig(r.ss)}; s²_${r.k} = ${F.sig(r.ss)}/${r.k - 1} = ${F.sig(r.variance)}.`;
    },
    tableTitle: 'Le formule di aggiornamento, passo per passo',
    cols: { k: 'k', x: 'x_k', delta: 'δ_k', mean: 'M_k', after: 'x_k - M_k', increment: 'δ_k (x_k - M_k)', ss: 'SS_k', variance: 's_k²' },
    check: (c) => {
      const F = IT;
      return `Alla fine: media ${F.sig(c.mean, 10)}; varianza campionaria con Welford ${F.sig(c.welford, 10)}, con le due passate ${F.sig(c.twoPass, 10)}, con la formula da manuale ${F.sig(c.naive, 10)}${c.naiveError > 1e-9 ? ` (errore relativo ${F.sci(c.naiveError)})` : ''}.`;
    },
    after: [
      'Nella tabella si vedono due cose. L’incremento di SS non è mai negativo, perché δ_k e x_k - M_k hanno lo stesso segno. E un dato lontano dalla media conta due volte: sposta la media di δ_k/k e aggiunge a SS circa δ_k², che è il motivo per cui la varianza è così sensibile ai valori anomali. Provando per esempio 2 4 4 4 5 5 7 90 si vede l’ultimo passo moltiplicare SS per più di cento.',
    ],
  },
  stability: {
    intro: [
      'La varianza si può calcolare in una passata anche con la formula da manuale, SS = Σx² - (Σx)²/n, che tiene soltanto Σx e Σx². In aritmetica esatta è identica alle altre; in virgola mobile è pericolosa, perché sottrae due numeri enormi e quasi uguali. Se i dati hanno media c e deviazione standard σ, Σx² e (Σx)²/n valgono circa n c², la loro differenza circa n σ², e delle circa 16 cifre decimali dei double (53 bit di mantissa, IEEE 754) se ne perdono circa 2 log₁₀(c/σ): è la cancellazione catastrofica. La formula di Welford non sottrae mai quantità grandi fra loro: lavora con gli scarti, che hanno la dimensione di σ.',
      'La tabella usa l’esempio classico 4, 7, 13, 16, con varianza 30, spostato di una costante c: lo spostamento non cambia la varianza, ma la formula da manuale sì.',
    ],
    tableTitle: 'Le tre formule su 4, 7, 13, 16 + c (varianza esatta 30)',
    cols: { offset: 'c', naive: 'Formula da manuale', twoPass: 'Due passate', welford: 'Welford' },
    chartTitle: (size) => `Errore relativo sulla varianza di ${size} punteggi spostati di c = 10^x, per x da 0 a 14 (scala logaritmica)`,
    legend: ['formula da manuale', 'due passate', 'Welford'],
    facts: stabilityIt,
    after: [
      'Il perché sta nella dimensione dei numeri che si sottraggono. Welford calcola x_k - M_(k-1), una differenza della dimensione di σ fra numeri della dimensione di c: l’errore di arrotondamento di M, circa c ε con ε = 2^-53 ≈ 1,1 × 10^-16, passa negli scarti, e l’errore relativo della varianza cresce all’incirca in proporzione a c, una cifra persa per ogni fattore 10. La formula da manuale perde in proporzione a c²: due cifre per ogni fattore 10, come si vede dalla pendenza doppia nel grafico. Il problema e le sue soluzioni sono analizzati da Chan, Golub e LeVeque (1983).',
      'Per i punteggi della Part 2, fra 0 e 10, la cancellazione non conta: anche la formula da manuale darebbe quasi tutte le cifre. Conta con misure che hanno un grande valore di fondo e piccole variazioni, come i tempi in millisecondi dall’epoca Unix (circa 1,8 × 10^12) o i contatori di byte delle interfacce di rete: proprio i dati che in sicurezza si analizzano in flusso, e su cui la formula da manuale darebbe varianze prive di senso.',
    ],
  },
  checks: {
    intro: 'Le formule, il generatore e le funzioni statistiche sono controllati contro riferimenti indipendenti: le formule di aggiornamento contro il modulo statistics di Python, che calcola con le frazioni e quindi in modo esatto, e contro NumPy 2.4.6; xoshiro128** e SplitMix64 contro il loro codice C di riferimento; i punteggi dell’hacker 1, con tutte e quattro le leggi, contro lo stesso programma C; leggi, quantili e funzioni speciali contro SciPy 1.17.1; le formule di Var(s²) e Cov(M, s²) della sezione 2.6 contro l’enumerazione esatta, con le frazioni di Python, di tutti i campioni di 2 e di 3 punteggi.',
    summary: (ok, total) => `${ok} verifiche su ${total} superate.`,
    details: (total) => `Le ${total} verifiche`,
    groups: { welford: 'Le formule ricorsive', generator: 'Generatore e punteggi', functions: 'Leggi, momenti e funzioni speciali' },
    cols: { check: 'Verifica', expected: 'Valore atteso', result: 'Esito' },
    ok: 'superata',
    failed: 'fallita',
  },
  part2: {
    intro: [
      'La Part 2 riprende gli attaccanti dell’Homework #3, che qui sono gli hacker della consegna, e dà un punteggio a ogni tentativo. Ogni hacker produce una traiettoria di n punteggi X_1, ..., X_n, indipendenti e con la stessa legge di media μ e varianza σ², e la riassume con le formule di aggiornamento della Part 1 nella media campionaria M_n e nella varianza campionaria s_n² = SS_n/(n - 1). Gli m hacker sono m campioni indipendenti: le loro medie e varianze sono m estrazioni delle statistiche M_n e s_n², e la media di queste estrazioni dice quanto valgono in media, cioè se M_n e s_n² sono stimatori corretti di μ e σ².',
    ],
  },
  scores: {
    intro: (p) => {
      const L = scoreLaw('outcome', p);
      return [
        `La distribuzione iniziale estende l’Homework #3 nel modo più diretto: ogni tentativo riesce con probabilità p, come prima, e il punteggio dice quanto è andato bene. Un tentativo fallito vale un intero uniforme fra 0 e 4, uno riuscito un intero uniforme fra 6 e 10. Con p = ${IT.plain(p)} la media è μ = 2 + 6p = ${IT.sig(L.mu)} e la varianza σ² = 2 + 36 p (1 - p) = ${IT.sig(L.variance)}: la varianza dentro i due gruppi, 2, più quella fra i due gruppi, 36 p (1 - p). Il generatore dei successi è quello dell’Homework #3: con lo stesso seme e lo stesso p, l’hacker j riesce e fallisce sugli stessi sistemi dell’attaccante j.`,
        `Le altre tre leggi servono a vedere che cosa dipende dalla forma della distribuzione: la binomiale Bin(${BINOMIAL.trials}; ${IT.plain(BINOMIAL.q)}), dieci passi ognuno riuscito con probabilità ${IT.plain(BINOMIAL.q)}, è quasi a campana; l’uniforme sugli interi da 0 a 10 è simmetrica e senza code; la Beta(${BETA.a}, ${BETA.b}) moltiplicata per 10 è continua e asimmetrica. Scegliere un’altra legge ripete la simulazione.`,
      ];
    },
    chooseLabel: 'Distribuzione dei punteggi',
    tableTitle: (p) => `Le quattro leggi e i loro momenti (p = ${IT.plain(p)} per la prima)`,
    cols: { law: 'Legge', values: 'Valori', mu: 'Media μ', variance: 'Varianza σ²', skewness: 'Asimmetria', kurtosis: 'Curtosi in eccesso', mu4: 'μ₄' },
    values: { outcome: '0..4, 6..10', binomial: '0..10', uniform: '0..10', beta: '[0, 10]' },
    after: [
      'μ e σ² bastano per le medie della sezione 2.4. La variabilità della varianza campionaria dipende anche dal momento centrale quarto μ₄, cioè dalla curtosi, e la sua correlazione con la media dal momento terzo μ₃, cioè dall’asimmetria: per questo la tabella riporta anche loro, e le quattro leggi si comportano in modo diverso nelle sezioni 2.6 e 2.7.',
    ],
    chartTitle: (name, simulated) => (simulated ? `I punteggi di tutti gli hacker contro la legge: ${name}` : `La legge dei punteggi: ${name}`),
    legend: (discrete, simulated) => {
      if (!simulated) return discrete ? ['legge'] : ['legge, per intervallo', null, 'densità'];
      return discrete ? ['punteggi simulati', 'legge'] : ['punteggi simulati, per intervallo', 'legge, per intervallo', 'densità'];
    },
  },
  input: {
    intro: `I valori iniziali sono quelli dell’Homework #3: p = ${IT.plain(DEFAULT_P)} (solo per la prima legge), n = ${IT.int(DEFAULT_N)} sistemi per hacker, m = ${IT.int(DEFAULT_M)} hacker e il seme ${DEFAULT_SEED}. Ogni hacker ha due generatori xoshiro128**, con lo stato ricavato da SplitMix64: il primo decide i successi ed è quello dell’attaccante dell’Homework #3, il secondo dà i punteggi. Con lo stesso seme la pagina, l’animazione e node homework4.js vedono gli stessi hacker e stampano gli stessi numeri. Media e varianza di ogni hacker si leggono a n = ${N_GRID.slice(0, 6).join(', ')}, ... e all’ultimo sistema, nella stessa simulazione: le formule di Welford danno i valori di ogni n strada facendo, ed è così che l’esperimento si ripete per diversi n. Con i valori iniziali si simulano ${IT.int(DEFAULT_N * DEFAULT_M)} punteggi; il tempo impiegato compare sotto i campi.`,
    pLabel: `Probabilità di successo p, prima legge (da ${IT.plain(LIMITS.p[0])} a ${IT.plain(LIMITS.p[1])})`,
    pHint: 'Con la virgola o con il punto: 0,2 e 0.2 sono lo stesso valore. Le altre leggi non dipendono da p.',
    nLabel: `Sistemi n per hacker (da ${IT.int(LIMITS.n[0])} a ${IT.int(LIMITS.n[1])})`,
    nHint: `La lunghezza delle traiettorie. Media e varianza si leggono a n = ${N_GRID.slice(0, 4).join(', ')}, ... e all’ultimo sistema.`,
    mLabel: `Hacker m (da ${IT.int(LIMITS.m[0])} a ${IT.int(LIMITS.m[1])})`,
    mHint: 'I campioni indipendenti. La media di m valori ha un errore di circa 1/√m volte la loro deviazione standard.',
    seedLabel: `Seme (da 0 a ${IT.int(LIMITS.seed[1])})`,
    seedHint: 'Lo stesso seme dà gli stessi hacker, qui e nel terminale (node homework4.js --seed ...).',
    randomSeed: 'Seme casuale',
    errors: {
      empty: () => 'Scrivi un valore.',
      notInteger: (t) => `"${t}" non è un intero scritto in cifre decimali.`,
      notNumber: (t) => `"${t}" non è un numero.`,
      range: (lo, hi) => `Il valore va da ${lo} a ${hi}.`,
    },
    limits: {
      p: [IT.plain(LIMITS.p[0]), IT.plain(LIMITS.p[1])],
      n: [IT.int(LIMITS.n[0]), IT.int(LIMITS.n[1])],
      m: [IT.int(LIMITS.m[0]), IT.int(LIMITS.m[1])],
      seed: [IT.int(LIMITS.seed[0]), IT.int(LIMITS.seed[1])],
    },
    defaultBadge: `Valori iniziali: esito dell’Homework #3 + punteggio, p = ${IT.plain(DEFAULT_P)}, n = ${IT.int(DEFAULT_N)} sistemi, m = ${IT.int(DEFAULT_M)} hacker, seme ${DEFAULT_SEED}.`,
    customBadge: 'Valori diversi da quelli iniziali.',
    restore: 'Ripristina i valori iniziali',
    stale: 'Finché un campo contiene un errore, la pagina usa il suo ultimo valore valido.',
    pending: 'Simulazione in corso con i nuovi valori: le sezioni seguenti si aggiornano appena finisce.',
    run: (s) => `Simulati ${IT.int(s.draws)} punteggi (${IT.int(s.params.m)} hacker, ${IT.int(s.params.n)} sistemi), con media e varianza di ogni hacker a ${s.points.length} valori di n, in ${IT.ms(s.ms)}.`,
  },
  trajectories: {
    intro: (shown, sample) => [
      `L’animazione mostra le formule al lavoro, punteggio dopo punteggio. A sinistra la media corrente M_k, o la varianza corrente s_k², dei primi ${IT.int(shown)} hacker, con il primo in rosso; a destra l’istogramma dei valori di ${IT.int(sample)} hacker al passo corrente, con la curva della normale che ha la media e la deviazione standard della teoria. La fascia verde è il valore vero ± 2 deviazioni standard, σ/√k per la media e √Var(s_k²) per la varianza; la linea tratteggiata verde è μ, o σ², e quella punteggiata gialla l’inviluppo della legge del logaritmo iterato.`,
      'All’inizio le traiettorie occupano tutto l’intervallo dei punteggi; poi si stringono attorno al valore vero, come 1/√k: è la legge dei grandi numeri, per la media e anche per la varianza, che a meno di un termine che svanisce è la media dei quadrati (X_i - μ)². L’animazione si apre sull’ultimo punteggio: Avvia la fa ripartire dal primo, Un punteggio avanza di un passo.',
    ],
    quantityLabel: 'Grandezza',
    speedLabel: 'Velocità',
    speeds: ['Lenta', 'Normale', 'Veloce'],
    play: 'Avvia',
    pause: 'Pausa',
    resume: 'Riprendi',
    step: 'Un punteggio',
    reset: 'Dall’inizio',
    end: 'Alla fine',
    legend: ['hacker', 'hacker 1', 'valore vero ± 2 deviazioni standard', 'logaritmo iterato'],
    caption: (st, name) => {
      if (!st.ready) return `Punteggio ${IT.int(st.k)} di ${IT.int(st.n)}: la varianza campionaria è definita da 2 punteggi in poi.`;
      return `Punteggio ${IT.int(st.k)} di ${IT.int(st.n)}: ${name} dei ${IT.int(st.sample)} hacker in media ${IT.num(st.mean, 4)} (teoria ${IT.num(st.theoryMean, 4)}), con deviazione standard ${IT.num(st.sd, 4)} (teoria ${IT.num(st.theorySd, 4)}); fuori dalla fascia il ${IT.pct(st.outside)}; hacker 1: ${IT.num(st.first, 4)}.`;
    },
    after: [
      'Le due grandezze si comportano in modo diverso. Con pochi punteggi l’istogramma delle varianze è asimmetrico, con una coda verso destra, e la normale arriva più tardi che per le medie: s_k² è una media di quadrati, che sono più asimmetrici dei punteggi stessi. E la fascia della varianza è più larga in proporzione, perché dipende da μ₄: stimare la variabilità di un hacker richiede più dati che stimarne la media.',
    ],
  },
  averages: {
    intro: (s) => [
      `Per ogni n la tabella prende le ${IT.int(s ? s.m : DEFAULT_M)} medie campionarie e le ${IT.int(s ? s.m : DEFAULT_M)} varianze campionarie degli hacker e ne fa la media: è il confronto chiesto dalla consegna. Accanto a ogni media c’è la sua distanza dal valore teorico in errori standard, z: la media di m valori indipendenti ha la deviazione standard di un valore divisa per √m, cioè σ/√(nm) per le medie e √(Var(s_n²)/m) per le varianze. Se gli stimatori sono corretti, |z| supera 1,96 circa una volta su venti.`,
      'L’ultima colonna fa la stessa media con SS_n/n, la varianza che divide per n invece che per n - 1: il suo valore atteso è σ² (n - 1)/n, sempre più piccolo di σ².',
    ],
    tableTitle: (m) => `Medie sugli ${IT.int(m)} hacker, per n`,
    cols: { n: 'n', mean: 'Media delle M_n', meanZ: 'z', variance: 'Media delle s_n²', varianceZ: 'z', biased: 'Media di SS_n/n', biasedTheory: 'σ² (n - 1)/n' },
    meansChart: (m) => `La media delle ${IT.int(m)} medie campionarie contro μ, per n (scala logaritmica)`,
    variancesChart: (m) => `La media delle ${IT.int(m)} varianze campionarie, e di SS_n/n, contro σ², per n`,
    legendMeans: ['μ, con la fascia al 95% per la media di m medie', 'media delle M_n'],
    legendVariances: ['σ², con la fascia al 95%', 'media delle s_n²', 'σ² (n - 1)/n', 'media di SS_n/n'],
    facts: (s) => {
      const a = averageFacts(s);
      const F = IT;
      const where = (rows, key) => rows.map((r) => `n = ${F.int(r.n)}, z = ${F.num(r[key], 2)}`).join('; ');
      const outsideMeans = a.meansOutside.length === 0 ? 'nessuna è fuori dalla sua fascia al 95%' : `${a.meansOutside.length === 1 ? 'una è' : `${a.meansOutside.length} sono`} fuori dalla fascia al 95% (${where(a.meansOutside, 'meanZ')})`;
      const outsideVariances = a.variancesOutside.length === 0 ? 'nessuna è fuori dalla fascia' : `${a.variancesOutside.length === 1 ? 'una è' : `${a.variancesOutside.length} sono`} fuori dalla fascia (${where(a.variancesOutside, 'varianceZ')})`;
      return [
        `Le medie delle medie campionarie stanno su μ = ${F.sig(s.law.mu)} per ogni n: ${outsideMeans}. Le medie delle varianze campionarie stanno su σ² = ${F.sig(s.law.variance)}: ${outsideVariances}. Con ${a.count} valori di n ci si aspettano in media ${F.num(a.expectedOutside, 1)} uscite per puro caso, e i punti non sono indipendenti, perché a ogni n gli hacker sono gli stessi e le loro medie a n diversi condividono i primi punteggi.`,
        `Le medie di SS_n/n invece seguono σ² (n - 1)/n, non σ²: a n = ${F.int(a.first.n)} valgono ${F.num(a.first.biased, 4)} contro un valore atteso di ${F.num(a.first.biasedTheory, 4)}, a n = ${F.int(a.small.n)} ${F.num(a.small.biased, 4)} contro ${F.num(a.small.biasedTheory, 4)}, e la distanza da σ², che è σ²/n, si perde nel rumore solo per n grande (${F.num(a.last.bias, 4)} a n = ${F.int(a.last.n)}).`,
      ];
    },
  },
  comparison: {
    formulasTitle: 'Perché M_n e s_n² sono corrette',
    paras: (s) => {
      const F = IT;
      const c = s ? comparisonFacts(s) : null;
      return {
        before: [
          'La prima conclusione è che la media campionaria e la varianza campionaria sono stimatori corretti, cioè non distorti: per ogni n, anche per n = 2, E[M_n] = μ e E[s_n²] = σ². La simulazione non lo dimostra, ma lo mette alla prova m volte per ogni n e con quattro leggi diverse, e i test della sezione 3 non trovano differenze. La dimostrazione è breve: la media è lineare, e SS_n si scompone attorno a μ.',
        ],
        after: [
          'La seconda è il perché del divisore n - 1. Gli scarti si misurano da M_n e non da μ, e M_n è proprio il punto che rende minima la somma dei quadrati degli scarti: SS_n è sempre al più Σ (X_i - μ)², e in media più piccola esattamente di n Var(M_n) = σ². Una delle n informazioni è servita a stimare la media, e restano n - 1 gradi di libertà. Dividere per n - 1 compensa: è la correzione di Bessel. Dividere per n dà lo stimatore di massima verosimiglianza per dati normali, distorto di -σ²/n, come mostra l’ultima colonna della tabella.',
          'La terza è che la correttezza non dipende dalla legge: la dimostrazione usa solo l’indipendenza e momenti finiti, non la normalità, e infatti con tutte e quattro le leggi le medie cadono su μ e σ². Vale anche per la varianza della popolazione corretta di qualunque legge, mentre non vale per la deviazione standard: s_n è distorta verso il basso, perché la radice è concava (disuguaglianza di Jensen).',
          c
            ? `L’ultima è che la correttezza è una proprietà della media su molti campioni, non di un campione solo. A n = ${F.int(c.n)} la media delle varianze degli hacker è σ², ma il 90% degli hacker ha una varianza fra ${F.num(c.variance5, 2)} e ${F.num(c.variance95, 2)}, e solo il ${F.pct(c.withinVariance, 0)} sta entro il 10% da σ² (per la media il ${F.pct(c.withinMean, 0)}). Quanto una stima si allontana dal vero è la domanda della sezione 2.6, ed è quella che conta quando, come quasi sempre, il campione è uno solo.`
            : 'L’ultima è che la correttezza è una proprietà della media su molti campioni, non di un campione solo: quanto una stima si allontana dal vero è la domanda della sezione 2.6.',
        ],
      };
    },
  },
  spread: {
    intro: [
      'La consegna chiede di ripetere l’esperimento per diversi n e di guardare la variabilità delle medie e delle varianze campionarie. Le formule esatte sono queste:',
    ],
    formulasTitle: 'La variabilità di M_n e s_n²',
    afterFormulas: [
      'Entrambe le varianze scendono come 1/n, e le deviazioni standard, cioè l’errore tipico di una stima fatta da un solo hacker, come 1/√n: per dimezzare l’errore servono quattro volte i sistemi. Le due statistiche sono consistenti: si concentrano sul valore vero quando n cresce. La varianza di s_n² però dipende da μ₄: con code pesanti la stima di σ² è molto più incerta di quella di μ, e la formula 2σ⁴/(n - 1) dei libri vale soltanto per dati normali, con curtosi in eccesso nulla.',
    ],
    axisLabel: 'Asse',
    axisNames: { fixed: 'Uguale per ogni n', own: 'Di questo n' },
    nLabel: (n) => `n = ${IT.int(n)} sistemi per hacker`,
    play: 'Scorri gli n',
    pause: 'Pausa',
    histMean: (n, m) => `Le ${IT.int(m)} medie campionarie a n = ${IT.int(n)}`,
    histVariance: (n, m) => `Le ${IT.int(m)} varianze campionarie a n = ${IT.int(n)}`,
    legendHist: ['hacker', 'normale della teoria'],
    histNote: (stats, theory, quantity) => {
      const F = IT;
      const isMean = quantity === 'mean';
      return `Media ${F.num(stats.mean, 4)} (teoria ${F.num(isMean ? theory.mean : theory.variance, 4)}), deviazione standard ${F.num(Math.sqrt(stats.variance), 4)} (teoria ${F.num(isMean ? theory.sdMean : theory.sdVariance, 4)}), asimmetria ${F.num(stats.skewness, 3)}${isMean ? ` (teoria ${F.num(theory.skewMean, 3)})` : ''}.`;
    },
    chartTitle: 'Varianza delle medie e delle varianze campionarie fra gli hacker, per n (scale logaritmiche), con la n degli istogrammi da trascinare',
    legend: ['Var(M_n) simulata', 'σ²/n', 'Var(s_n²) simulata', 'μ₄/n - σ⁴ (n - 3)/(n (n - 1))', '2σ⁴/(n - 1), dati normali'],
    tableTitle: 'La variabilità fra gli hacker, per n',
    cols: { n: 'n', varMean: 'Var(M_n)', varMeanTheory: 'σ²/n', varVariance: 'Var(s_n²)', varVarianceTheory: 'Teoria', normalVariance: 'Dati normali', skewMean: 'Asimmetria delle M_n' },
    facts: (s) => {
      const f = spreadFacts(s);
      const F = IT;
      const L = s.law;
      const ratio = f.normalRatioSmall;
      return [
        `Sulla scala logaritmica le due varianze sono rette di pendenza -1: i minimi quadrati danno ${F.num(f.meanSlope.slope, 3)} ± ${F.num(f.meanSlope.slopeError, 3)} per le medie e ${F.num(f.varianceSlope.slope, 3)} ± ${F.num(f.varianceSlope.slopeError, 3)} per le varianze (da n = ${SMALL_N}). Da n = ${F.int(f.first.n)} a n = ${F.int(f.last.n)} la deviazione standard delle medie si riduce di ${F.num(f.shrinkMean, 1)} volte e quella delle varianze di ${F.num(f.shrinkVariance, 1)}, contro √(${F.int(f.last.n)}/${F.int(f.first.n)}) = ${F.num(Math.sqrt(f.last.n / f.first.n), 1)}: a n piccolo la varianza di s_n² non è ancora proporzionale a 1/n.`,
        `Per la legge scelta, con curtosi in eccesso ${F.num(L.kurtosis, 3)}, la varianza di s_n² a n = ${F.int(f.small.n)} è ${F.num(ratio, 3)} volte quella che avrebbero dati normali con la stessa σ²: ${Math.abs(ratio - 1) < 0.05 ? 'quasi la stessa, perché la curtosi è vicina a quella della normale' : ratio > 1 ? 'più grande, perché le code pesano più che nella normale' : 'più piccola, perché le code pesano meno che nella normale'}. Simulata vale ${F.sig(f.small.varVariance, 4)}, la teoria esatta dà ${F.sig(f.small.varVarianceTheory, 4)} e la formula dei dati normali ${F.sig(f.small.normalVariance, 4)}.`,
        `Con la larghezza cambia anche la forma: a n piccolo le medie hanno l’asimmetria dei punteggi divisa per √n (${F.num(f.first.skewMean, 3)} a n = ${F.int(f.first.n)}, teoria ${F.num(f.first.skewMeanTheory, 3)}) e le varianze sono ancora più asimmetriche (${F.num(f.first.skewVariance, 3)}); poi entrambe diventano normali, per il teorema del limite centrale, perché s_n² è una media di quadrati più un termine che svanisce. Con l’asse uguale per ogni n i due istogrammi si stringono; con l’asse di ogni n si vede la forma diventare una campana.`,
      ];
    },
  },
  inference: {
    intro: [
      'In pratica non si hanno m hacker ma uno solo: un campione di n osservazioni, da cui stimare μ e σ² senza conoscerli. I risultati delle sezioni 2.4-2.6 sono proprio ciò che rende possibile farlo, e dire quanto ci si può sbagliare:',
    ],
    list: [
      'correttezza: M_n e s_n² centrano in media il bersaglio qualunque sia la legge, quindi media e varianza si stimano senza conoscerla, e il divisore n - 1 rende corretta anche la stima della varianza;',
      'consistenza: le loro varianze tendono a zero come 1/n, quindi con abbastanza dati la stima di un solo campione è vicina al vero (legge dei grandi numeri);',
      'errore standard: Var(M_n) = σ²/n si stima con s_n²/n proprio perché s_n² è corretta, e s_n/√n è l’incertezza che accompagna ogni media: è il motivo per cui la varianza si calcola insieme alla media;',
      'distribuzione campionaria: per il teorema del limite centrale (M_n - μ)/(s_n/√n) è circa normale, e per dati normali è esattamente una t di Student con n - 1 gradi di libertà (Gosset, 1908). Da qui gli intervalli di confidenza M_n ± t s_n/√n e i test sulla media.',
    ],
    afterList: [
      'La simulazione mette alla prova l’intervallo più usato, M_n ± t_(0,975; n-1) s_n/√n: per ogni n conta per quanti hacker l’intervallo contiene μ. Il grafico mostra anche l’intervallo per σ² basato sul chi quadrato, da (n - 1) s_n²/χ²_(0,975; n-1) a (n - 1) s_n²/χ²_(0,025; n-1), che è esatto soltanto per dati normali.',
    ],
    coverageTitle: 'Quota di hacker il cui intervallo al 95% contiene il valore vero, per n, con la n della dispersione da trascinare',
    coverageLegend: ['95%', 'limite dell’intervallo χ² per n grande', 'intervallo t per μ', 'intervallo χ² per σ²'],
    scatterTitle: (n, m) => `Le ${IT.int(m)} coppie (M_n, s_n²) a n = ${IT.int(n)}`,
    scatterLegend: ['hacker', '(μ, σ²)', 'retta teorica di pendenza μ₃/σ²'],
    nLabel: (n) => `n = ${IT.int(n)} sistemi per hacker`,
    tableTitle: 'Gli intervalli e la correlazione fra media e varianza, per n',
    cols: { n: 'n', t: 'Copertura t', tQuantile: 't_(0,975; n-1)', chi2: 'Copertura χ²', corr: 'corr(M_n, s_n²)', corrTheory: 'Teoria' },
    facts: (s) => {
      const i = inferenceFacts(s);
      const F = IT;
      const L = s.law;
      const kappa = L.kurtosis + 3;
      const symmetric = Math.abs(L.mu3) < 1e-12;
      return [
        `L’intervallo t funziona per qualunque legge quando n cresce: a n = ${F.int(i.last.n)} contiene μ per il ${F.pct(i.last.t)} degli hacker. A n piccolo copre meno del dichiarato (${F.pct(i.first.t)} a n = ${F.int(i.first.n)}, ${F.pct(i.small.t)} a n = ${F.int(i.small.n)}), perché i punteggi non sono normali: ${symmetric ? 'con code più leggere della normale la t è solo approssimata' : 'con dati asimmetrici M_n e s_n sono correlate, e l’intervallo si allarga e si stringe insieme alla media che si sposta'}.${i.ties > 0 ? ` A n = 2 c’è anche un limite più semplice: con probabilità Σ p_k² = ${F.num(i.ties, 3)} i due punteggi sono uguali, s_2 = 0 e l’intervallo è un punto solo.` : ''}`,
        `L’intervallo χ² invece non migliora con n: la sua copertura tende a ${F.pct(i.limit)}, non al 95%, perché assume per s_n² una varianza relativa di 2/(n - 1), mentre è circa (κ - 1)/n con κ = μ₄/σ⁴ = ${F.num(kappa, 3)}. ${Math.abs(kappa - 3) < 0.1 ? 'Qui κ è vicino a 3, il valore della normale, e l’errore è piccolo; con altre leggi non lo è.' : kappa > 3 ? 'Con code più pesanti della normale copre meno del dichiarato.' : 'Con code più leggere della normale copre più del dichiarato, ed è inutilmente largo.'} La stima della media è robusta, quella della varianza no: per questo i test sulla varianza, come il test F, si usano con cautela fuori dalla normalità.`,
        `Il grafico a dispersione mostra un fatto meno noto: M_n e s_n² sono correlate, con Cov(M_n, s_n²) = μ₃/n, nulla solo per leggi simmetriche. Per la legge scelta la correlazione teorica a n = ${F.int(i.last.n)} è ${F.num(i.last.corrTheory, 3)} e quella simulata ${F.num(i.last.corr, 3)}; ${symmetric ? 'qui μ₃ = 0 e le due statistiche sono scorrelate, anche se non indipendenti.' : `un hacker con una media alta tende ad avere anche una varianza alta, lungo la retta di pendenza μ₃/σ² = ${F.num(i.slope, 3)}.`} Per dati normali M_n e s_n² sono indipendenti, una proprietà che caratterizza la normale (Lukacs, 1942) e su cui si regge la t di Student.`,
      ];
    },
  },
  tryDrag: {
    intro: [
      'Trascinate i punti con il mouse o con il dito: l’ultimo, in rosso, è il dato nuovo x_k (il cursore sotto lo sposta anche da tastiera). Sulla retta ci sono le due medie, M_(k-1) tratteggiata e M_k continua, e i due scarti del dato nuovo: δ in giallo e x_k - M_k in viola. In basso a sinistra il rettangolo che ha per lati i due scarti: la sua area è l’incremento di SS, ed è il quadrato δ × δ senza una striscia di 1/k, perché x_k - M_k = ((k - 1)/k) δ. A destra SS_(k-1) più quell’area, contro SS_k calcolata da capo: le due barre restano sempre lunghe uguali, ed è la formula di Welford.',
    ],
    sliderLabel: (k, v) => `Il dato nuovo x_${k} = ${v}`,
    add: 'Aggiungi un dato',
    remove: 'Togli l’ultimo',
    reset: 'Ripristina',
    legend: ['dati', 'dato nuovo x_k', 'M_(k-1) e M_k', 'δ = x_k - M_(k-1)', 'x_k - M_k', 'SS_(k-1)', 'SS_k calcolata da capo'],
    caption: (st) => {
      const F = IT;
      return `Dato nuovo x_${st.k} = ${F.sig(st.x, 4)}: la media passa da M_${st.k - 1} = ${F.sig(st.previousMean, 4)} a M_${st.k} = ${F.sig(st.mean, 4)}; δ = ${F.sig(st.delta, 4)}, x_${st.k} - M_${st.k} = ${F.sig(st.after, 4)}, incremento ${F.sig(st.increment, 4)}. SS_${st.k} = ${F.sig(st.previousSS, 4)} + ${F.sig(st.increment, 4)} = ${F.sig(st.previousSS + st.increment, 4)}, come il calcolo diretto Σ (x_i - M_${st.k})² = ${F.sig(st.direct, 4)}; varianza campionaria s² = ${F.sig(st.variance, 4)}.`;
    },
    after: [
      'Provate a portare il dato nuovo sopra la media vecchia: δ si annulla, il rettangolo sparisce e SS non cambia. Allontanatelo: l’area cresce come il quadrato della distanza, ed è per questo che un solo valore anomalo pesa tanto sulla varianza. Con molti dati la striscia 1/k diventa sottile e l’incremento è quasi δ².',
    ],
  },
  tryDigits: {
    intro: [
      'Il cursore sposta i dati di c = 10^0, ..., 10^15: la varianza esatta non cambia. Per ciascuna delle tre formule le cifre uguali a quelle del valore esatto sono in verde e le altre in rosso. Sotto, i due numeri enormi che la formula da manuale sottrae: in grigio le cifre iniziali che hanno in comune e che la sottrazione cancella, in rosso quelle che restano, già sporcate dagli arrotondamenti.',
    ],
    powerLabel: (e) => `Spostamento c = 10^${e}`,
    datasetLabel: 'Dati',
    datasets: { classic: '4, 7, 13, 16', scores: '1.000 punteggi' },
    rows: { naive: 'Formula da manuale', twoPass: 'Due passate', welford: 'Welford' },
    exact: (v) => `Valore esatto della varianza: ${IT.sig(v, 15)}`,
    right: (r) => (r === 0 ? 'nessuna cifra giusta' : r >= 16 ? 'tutte le cifre giuste' : `${r} cifre giuste su 16`),
    error: (e) => (e === 0 ? 'errore nullo' : `errore relativo ${IT.sci(e)}`),
    sumsTitle: 'Dentro la formula da manuale: Σx² e (Σx)²/n',
    sumLabels: ['Σx²', '(Σx)²/n'],
    common: (d, total) =>
      d === 0
        ? 'I due numeri non hanno cifre iniziali in comune: la sottrazione non perde niente.'
        : d >= total
          ? `I due numeri sono identici in tutte le ${total} cifre: la differenza vale zero, e con lei la varianza.`
          : `I due numeri hanno in comune le prime ${d} cifre su ${total}: la sottrazione le cancella, e alla differenza restano ${total - d} cifre, quelle già sporcate dagli arrotondamenti.`,
  },
  tryBessel: {
    intro: [
      'Ogni pressione estrae altri campioni di n punteggi dalla legge della sezione 2.1: il campione j sono i primi n punteggi dell’hacker j della simulazione. Il grafico segue, al crescere del numero di campioni, la media delle s² (blu) e quella di SS/n (rossa): la prima si avvicina a σ², la seconda a σ² (n - 1)/n, e la distanza fra le due è proprio ciò che la correzione di Bessel toglie. La fascia verde è dove la media delle s² deve stare al 95% se s² è corretta, e si stringe come 1/√(numero di campioni). Con n piccolo le due medie restano lontane, con n grande quasi si toccano.',
    ],
    nLabel: (n) => `n = ${n} punteggi per campione`,
    one: '+1 campione',
    hundred: '+100',
    thousand: '+1.000',
    play: 'Avvia',
    pause: 'Pausa',
    reset: 'Ricomincia',
    chartTitle: (n) => `Media delle varianze di campioni di ${n} punteggi, al crescere del numero di campioni (scala logaritmica)`,
    legend: ['σ², con la fascia al 95%', 'σ² (n - 1)/n', 'media delle s²', 'media di SS/n'],
    status: (st, law) => {
      const F = IT;
      if (st.count === 0) return 'Nessun campione ancora: premete +1 campione o Avvia.';
      return `${F.int(st.count)} campioni: media delle s² ${F.num(st.sumVariance / st.count, 4)} (σ² = ${F.sig(law.variance, 4)}), media di SS/n ${F.num(st.sumBiased / st.count, 4)} (σ² (n - 1)/n = ${F.sig((law.variance * (st.n - 1)) / st.n, 4)}).`;
    },
    last: (sample) => {
      const F = IT;
      const shown = sample.values.slice(0, 12).map((v) => F.sig(v, 3)).join(', ');
      return `Ultimo campione (hacker ${F.int(sample.j + 1)}): ${shown}${sample.values.length > 12 ? ', ...' : ''}; media ${F.num(sample.mean, 3)}, s² ${F.num(sample.variance, 3)}, SS/n ${F.num(sample.biased, 3)}.`;
    },
    limit: 'Raggiunto il massimo di 20.000 campioni: Ricomincia o cambiate n.',
  },
  tryIntervals: {
    intro: [
      'Cento campioni di n punteggi, cioè cento hacker con n sistemi, e per ciascuno l’intervallo di confidenza: in verde quelli che contengono il valore vero (la linea tratteggiata), in rosso quelli che lo mancano. Un intervallo al 95% dovrebbe mancarlo circa 5 volte su 100. Si possono cambiare n, il livello, il parametro (μ con la t di Student, σ² con il chi quadrato) e la legge, e vedere quando la promessa è mantenuta; Nuovi 100 campioni passa ai cento hacker successivi e somma i conteggi.',
      'Due prove da fare: con la legge iniziale e n = 2 l’intervallo per μ manca il valore vero più spesso del dichiarato; con la legge uniforme l’intervallo per σ² non lo manca quasi mai, perché con code più leggere della normale è troppo largo.',
    ],
    nLabel: (n) => `n = ${n} punteggi per campione`,
    levelLabel: 'Livello',
    paramLabel: 'Parametro',
    params: { mean: 'μ (t di Student)', variance: 'σ² (chi quadrato)' },
    lawLabel: 'Legge',
    newBatch: 'Nuovi 100 campioni',
    chartTitle: (b, lawName) => `Intervalli al ${IT.pct(b.level, 0)} per ${b.param === 'mean' ? 'μ' : 'σ²'} con n = ${b.n}, ${lawName}`,
    legend: ['contiene il valore vero', 'manca il valore vero', 'valore vero'],
    counts: (misses, level, total, totalMisses) =>
      `In questa estrazione ${misses} intervalli su 100 mancano il valore vero (attesi circa ${Math.round(100 * (1 - level))}); in tutte le estrazioni con queste impostazioni ${IT.int(totalMisses)} su ${IT.int(total)}, cioè il ${IT.pct(totalMisses / total, 1)}, contro il ${IT.pct(1 - level, 0)} dichiarato.`,
  },
  stats: {
    verdict: { reject: 'H₀ rifiutata', notReject: 'H₀ non rifiutata' },
    expected: { reject: 'atteso: rifiuto', notReject: 'atteso: nessun rifiuto', either: 'dipende dalla potenza del test' },
    testLine: testLineIt,
    groups: { sim: 'Generatore', averages: 'Medie', spread: 'Variabilità', inference: 'Inferenza' },
    labels: {
      sim: {
        scores: 'I punteggi di tutti gli hacker seguono la legge scelta (χ²)',
        lag: 'Punteggi consecutivi scorrelati (z)',
      },
      averages: {
        meanSmall: `La media delle M_${SMALL_N} è μ (z)`,
        meanLarge: 'La media delle M_n all’ultimo n è μ (z)',
        varianceSmall: `La media delle s_${SMALL_N}² è σ² (z)`,
        varianceLarge: 'La media delle s_n² all’ultimo n è σ² (z)',
        biased: `La media di SS_${SMALL_N}/${SMALL_N} è σ² (z): falsa di proposito, SS_n/n è distorta`,
      },
      spread: {
        spreadMean: 'All’ultimo n la varianza delle M_n è σ²/n (z, grandi campioni)',
        spreadVariance: 'All’ultimo n la varianza delle s_n² è μ₄/n - σ⁴ (n - 3)/(n (n - 1)) (z, grandi campioni)',
        normalTheory: `A n = ${SMALL_N} la varianza delle s_n² è 2σ⁴/(n - 1), come per dati normali (z)`,
        normalSmall: `Le M_${SMALL_N} hanno asimmetria e curtosi di una normale (Jarque-Bera)`,
        normalLarge: 'All’ultimo n le M_n hanno asimmetria e curtosi di una normale (Jarque-Bera)',
        varianceNormal: 'All’ultimo n le s_n² hanno asimmetria e curtosi di una normale (Jarque-Bera)',
      },
      inference: {
        coverage: `All’ultimo n l’intervallo t al ${IT.pct(CONFIDENCE, 0)} contiene μ per il ${IT.pct(CONFIDENCE, 0)} degli hacker (z)`,
        correlation: 'All’ultimo n la correlazione fra M_n e s_n² è quella della teoria (Fisher)',
        independence: 'All’ultimo n M_n e s_n² sono scorrelate, come per dati normali (Fisher)',
      },
    },
  },
  tests: {
    intro: (s) => `I test d’ipotesi della pagina, con livello di significatività α = ${IT.num(SIGNIFICANCE, 2)}. Il generatore si controlla con la legge dei punteggi e con la correlazione fra punteggi consecutivi; la correttezza con le medie delle medie e delle varianze a n = ${SMALL_N} e a n = ${IT.int(s.params.n)}; la variabilità con le formule esatte e con la normalità delle due statistiche; l’inferenza con la copertura dell’intervallo t e con la correlazione fra media e varianza. Alcune ipotesi nulle sono false di proposito (SS_n/n è distorta, media e varianza non sono scorrelate per leggi asimmetriche, a n = ${SMALL_N} le medie non sono ancora normali), e il loro rifiuto è atteso.`,
    cols: { subject: 'Oggetto', hypothesis: 'Ipotesi nulla H₀', p: 'p-value', verdict: 'Esito', expected: 'Lettura' },
    after: (sum) => {
      const out = [`${sum.rejected} test su ${sum.count} rifiutano l’ipotesi nulla, ${sum.asExpected === sum.count ? 'tutti come atteso' : `${sum.asExpected} su ${sum.count} come atteso`}.`];
      const expectedFalse = IT.num(sum.nulls * SIGNIFICANCE, 2);
      const which = sum.falseRejections.map((t) => IT.pval(t.result.pValue)).join(', ');
      out.push(
        `Fra i ${sum.nulls} test con un’ipotesi nulla vera, al livello ${IT.num(SIGNIFICANCE, 2)} ci si aspettano in media ${expectedFalse} rifiuti per puro caso: ${sum.falseRejections.length === 0 ? 'qui non ce ne sono' : `qui ${sum.falseRejections.length === 1 ? 'ce n’è uno' : `ce ne sono ${sum.falseRejections.length}`} (p = ${which})`}. La correzione di Holm per i test multipli, che tiene sotto il 5% la probabilità anche di un solo rifiuto sbagliato, confronta il p-value più piccolo con ${IT.num(SIGNIFICANCE, 2)}/${sum.nulls} = ${IT.num(sum.holmThreshold, 4)}, il successivo con ${IT.num(SIGNIFICANCE, 2)}/${sum.nulls - 1} e così via: ${sum.holm === 0 ? 'nessun rifiuto sopravvive' : `${sum.holm === 1 ? 'sopravvive un rifiuto' : `sopravvivono ${sum.holm} rifiuti`}, da guardare come un possibile difetto`}.`,
      );
      out.push('Un’osservazione vale per tutti: con milioni di punteggi i test sui punteggi stessi vedono differenze minuscole, mentre quelli sulle medie degli hacker hanno m osservazioni e vedono differenze di circa 2/√m volte la deviazione standard della statistica. Significatività ed entità di una differenza sono due domande diverse: il rifiuto della normalità a n = 10 dice che la differenza c’è, non che è grande.');
      return out;
    },
  },
  history: {
    intro: 'Dai minimi quadrati di Gauss alle formule ricorsive di questa pagina, le idee usate nell’homework in ordine cronologico.',
    legend: { task: 'usato in questa pagina', context: 'contesto' },
    events: [
      { year: '1809', task: true, title: 'Gauss', text: 'Nella Theoria motus fonda i minimi quadrati: la media aritmetica è il valore che rende minima la somma dei quadrati degli scarti, la proprietà che la sezione 2.5 usa per spiegare il divisore n - 1.' },
      { year: '1810', task: true, title: 'Laplace', text: 'Il teorema del limite centrale per somme di variabili indipendenti: la ragione per cui le medie e le varianze degli hacker diventano normali al crescere di n.' },
      { year: '1823', task: true, title: 'Gauss', text: 'Nella Theoria combinationis observationum dimostra che la somma dei quadrati dei residui, divisa per il numero di osservazioni meno quello dei parametri stimati, è una stima corretta della varianza: con un solo parametro, la media, il divisore è n - 1. La correzione porta il nome di Bessel, che la usava nel calcolo degli errori delle osservazioni astronomiche.' },
      { year: '1853', task: true, title: 'Bienaymé', text: 'La varianza di una somma di variabili indipendenti è la somma delle varianze: da qui Var(M_n) = σ²/n, la legge della sezione 2.6.' },
      { year: '1900', task: true, title: 'Pearson', text: 'Il test chi quadrato di adattamento, usato qui per controllare i punteggi del generatore.' },
      { year: '1908', task: true, title: 'Gosset ("Student")', text: 'In The probable error of a mean, scritto da chimico della birreria Guinness con piccoli campioni, ricava la legge di (M_n - μ)/(s_n/√n) per dati normali: la t di Student dell’intervallo della sezione 2.7.' },
      { year: '1921', task: true, title: 'Fisher', text: 'La trasformazione z = atanh(r) del coefficiente di correlazione, approssimativamente normale con varianza 1/(m - 3): il test sulla correlazione fra media e varianza.' },
      { year: '1922', task: true, title: 'Fisher', text: 'On the mathematical foundations of theoretical statistics: consistenza, efficienza e sufficienza degli stimatori, e i gradi di libertà, il concetto dietro al divisore n - 1.' },
      { year: '1937', task: true, title: 'Neyman', text: 'La teoria degli intervalli di confidenza: un intervallo calcolato dal campione che contiene il parametro con una probabilità fissata, il 95% della sezione 2.7.' },
      { year: '1942', task: true, title: 'Lukacs', text: 'Se media e varianza campionarie sono indipendenti, la legge è normale: per qualunque altra legge sono dipendenti, e per una legge asimmetrica anche correlate, come mostra il grafico a dispersione.' },
      { year: '1949', task: true, title: 'Metropolis e Ulam', text: 'The Monte Carlo Method: stimare probabilità e valori attesi simulando molti campioni, il metodo della Part 2.' },
      { year: '1962', task: true, title: 'Welford', text: 'In Note on a method for calculating corrected sums of squares and products (Technometrics) propone l’aggiornamento di media e somma dei quadrati dato per dato, senza la cancellazione della formula da manuale: le formule della Part 1.' },
      { year: '1969', task: true, title: 'Knuth', text: 'The Art of Computer Programming, vol. 2, riporta le ricorsioni per media e deviazione standard citando Welford, nella parte sull’accuratezza dell’aritmetica in virgola mobile: la formula per la media della consegna.' },
      { year: '1979', task: true, title: 'Chan, Golub e LeVeque; Holm', text: 'Chan, Golub e LeVeque generalizzano Welford all’unione di due gruppi di dati (l’algoritmo a coppie), e nel 1983 ne analizzano la stabilità; Holm propone la correzione per i test multipli usata nella sezione 3.' },
      { year: '1980', task: true, title: 'Jarque e Bera', text: 'Il test di normalità basato sull’asimmetria e sulla curtosi, usato per le medie e le varianze degli hacker.' },
      { year: '1985', task: true, title: 'IEEE 754', text: 'Lo standard dell’aritmetica in virgola mobile: i double a 53 bit di mantissa con cui la sezione 1.5 misura la cancellazione.' },
      { year: '1996', task: false, title: 'Alon, Matias e Szegedy', text: 'La teoria degli algoritmi di flusso: quali statistiche si possono calcolare in una passata con poca memoria. Media e varianza sono il caso più semplice, e Welford la sua soluzione esatta.' },
      { year: '2014-2018', task: true, title: 'SplitMix e xoshiro', text: 'Steele, Lea e Flood pubblicano SplitMix (2014), Blackman e Vigna i generatori xoshiro (2018): sono i numeri casuali di questa pagina, come dell’Homework #3.' },
    ],
    after: 'La storia procede su due binari che questo homework unisce. Quello della stima (Gauss, Student, Fisher, Neyman) dice che cosa valgono M_n e s_n² come stimatori; quello del calcolo (Welford, Knuth, Chan, Golub e LeVeque) dice come calcolarli bene con una macchina, in una passata e senza perdere cifre. Le formule ricorsive della Part 1 stanno all’incrocio.',
  },
  conclusion: (s) => {
    const F = IT;
    const first = 'Part 1. Le formule di Welford si ricavano con lo stesso procedimento di quella di Knuth per la media: si scrive la grandezza dei primi k dati con quella dei primi k - 1 e lo scarto del dato nuovo. Ne vengono SS_k = SS_(k-1) + (x_k - M_(k-1))(x_k - M_k) e s_k² = SS_k/(k - 1), con la stessa forma per la varianza. Nel codice sono tre righe che lavorano in memoria costante e in una sola passata, e che, a differenza della formula da manuale, non perdono tutte le cifre quando i dati hanno un grande valore di fondo.';
    if (!s) return [first, 'Part 2. Con m hacker e n sistemi, la media delle medie campionarie coincide con μ e la media delle varianze campionarie con σ², per ogni n: sono stimatori corretti, e la loro variabilità scende come 1/n.'];
    const f = spreadFacts(s);
    const i = inferenceFacts(s);
    const small = s.points.find((pt) => pt.n === SMALL_N) || s.points[0];
    return [
      first,
      `Part 2. Con ${F.int(s.m)} hacker e fino a ${F.int(s.params.n)} sistemi, la media delle medie campionarie coincide con μ e la media delle varianze campionarie con σ² entro l’errore della simulazione, per ogni n e con tutte e quattro le leggi: sono stimatori corretti, mentre SS_n/n sottostima σ² di σ²/n. Al crescere di n la variabilità di entrambe scende come 1/n (pendenze ${F.num(f.meanSlope.slope, 3)} e ${F.num(f.varianceSlope.slope, 3)} sulla scala logaritmica), quindi l’errore della stima di un solo hacker scende come 1/√n; la varianza della varianza dipende dalla curtosi, e solo per dati normali vale 2σ⁴/(n - 1).`,
      `Per l’inferenza questi risultati sono la base: permettono di stimare μ e σ² da un solo campione, di accompagnare la stima con il suo errore standard s_n/√n e di costruire intervalli e test. La simulazione ne mostra anche i limiti: l’intervallo t per μ arriva al 95% con ogni legge (${F.pct(i.last.t)} a n = ${F.int(i.last.n)}), quello per σ² senza normalità converge a ${F.pct(i.limit)}; e media e varianza sono correlate quando la legge è asimmetrica.`,
      `Per hacker e sistemi la lezione è pratica. Il punteggio medio di un hacker su pochi sistemi dice poco: a n = ${F.int(small.n)} la sua deviazione standard è ${F.num(small.theory.sdMean, 2)}, contro una media di ${F.num(s.law.mu, 2)}. Ma l’incertezza si conosce, e scende con la radice del numero di tentativi. E stimare la variabilità di un hacker, per esempio per distinguere un attaccante costante da uno che alterna successi e fallimenti, richiede molti più dati che stimarne la media.`,
    ];
  },
  distNames: { outcome: 'Esito HW3 + punteggio', binomial: `Bin(${BINOMIAL.trials}; ${IT.plain(BINOMIAL.q)})`, uniform: 'Uniforme 0-10', beta: `Beta(${BETA.a}, ${BETA.b}) × 10` },
  quantityNames: { mean: 'M_k', variance: 's_k²' },
  tips: {
    trajectory: (hit, name) =>
      hit.kind === 'bin'
        ? `${name} fra ${IT.num(hit.from, 3)} e ${IT.num(hit.to, 3)} al punteggio ${IT.int(hit.k)}: ${IT.int(hit.count)} hacker su ${IT.int(hit.sample)}, ${IT.num(hit.expected, 1)} attesi dalla normale`
        : said(`Punteggio ${IT.int(hit.step)}`, [on(hit.show, 'first') && `${name} dell’hacker 1 ${IT.num(hit.first, 4)}`, on(hit.show, 'band') && `valore vero ${IT.num(hit.mean, 4)}, fascia fra ${IT.num(hit.mean - 2 * hit.sd, 4)} e ${IT.num(hit.mean + 2 * hit.sd, 4)}`], '; '),
    step: (r, show) => said(`Passo ${r.k}`, [on(show, 'points') && `x = ${IT.sig(r.x)}`, r.k > 1 && on(show, 'delta') && `δ = ${IT.sig(r.delta)}`, on(show, 'mean') && `M = ${IT.sig(r.mean)}`, r.k > 1 && on(show, 'after') && `x - M = ${IT.sig(r.after)}`, `SS = ${r.k === 1 ? '0' : IT.sig(r.ss)}`, r.k > 1 && on(show, 'band') && `s² = ${IT.sig(r.variance)}`]),
    stability: (r, show) => said(`c = 10^${r.power}, errore relativo`, [on(show, 'naive') && `${IT.sci(r.errors.naive)} (manuale)`, on(show, 'twoPass') && `${IT.sci(r.errors.twoPass)} (due passate)`, on(show, 'welford') && `${IT.sci(r.errors.welford)} (Welford)`]),
    score: (b, discrete, show) => {
      const where = discrete ? `Punteggio ${b.k}` : `Da ${b.k} a ${b.k + 1}`;
      return b.share === null ? `${where}: legge ${IT.pct(b.prob, 2)}` : said(where, [`simulazione ${IT.pct(b.share, 3)}`, on(show, 'law') && `legge ${IT.pct(b.prob, 3)}`]);
    },
    mean: (pt, law, m, show) => said(`n = ${IT.int(pt.n)}`, [on(show, 'average') && `media delle M_n ${IT.num(pt.meanStats.mean, 4)}`, on(show, 'truth') && `μ = ${IT.sig(law.mu)}, fascia ± ${IT.num(1.959963984540054 * pt.theory.sdMean / Math.sqrt(m), 4)}`]),
    variance: (pt, law, m, show) => said(`n = ${IT.int(pt.n)}`, [on(show, 'average') && `media delle s_n² ${IT.num(pt.varStats.mean, 4)}`, on(show, 'truth') && `σ² = ${IT.sig(law.variance)} (fascia ± ${IT.num(1.959963984540054 * pt.theory.sdVariance / Math.sqrt(m), 4)})`, on(show, 'biased') && `media di SS_n/n ${IT.num(pt.biased, 4)}`, on(show, 'biasedTheory') && `σ² (n - 1)/n ${IT.num(pt.theory.biased, 4)}`]),
    spread: (r, show) => said(`n = ${IT.int(r.n)}`, [on(show, 'varMean') && `Var(M_n) ${IT.small(r.varMean)}`, on(show, 'varMeanTheory') && `σ²/n ${IT.small(r.varMeanTheory)}`, on(show, 'varVariance') && `Var(s_n²) ${IT.small(r.varVariance)}`, on(show, 'varVarianceTheory') && `teoria ${IT.small(r.varVarianceTheory)}`, on(show, 'normalVariance') && `dati normali ${IT.small(r.normalVariance)}`]),
    bin: (from, to, share, normal) => `Da ${IT.sig(from, 4)} a ${IT.sig(to, 4)}: hacker ${IT.pct(share, 2)}${normal === null ? '' : `, normale ${IT.pct(normal, 2)}`}`,
    coverage: (r, show) => said(`n = ${IT.int(r.n)}`, [on(show, 't') && `intervallo t ${IT.pct(r.t, 2)} (t = ${IT.num(r.tQuantile, 3)})`, on(show, 'chi2') && `intervallo χ² ${IT.pct(r.chi2, 2)}`]),
    hacker: (j, mean, variance) => `Hacker ${IT.int(j)}: M_n = ${IT.num(mean, 4)}, s_n² = ${IT.num(variance, 4)}`,
    bessel: (count, variance, biased, show) => said(`${IT.int(count)} campioni`, [on(show, 'variance') && `media delle s² ${IT.num(variance, 4)}`, on(show, 'biased') && `media di SS/n ${IT.num(biased, 4)}`]),
    interval: (r, param) => `Hacker ${IT.int(r.hacker)}: media ${IT.num(r.mean, 3)}, s² ${IT.num(r.variance, 3)}; intervallo per ${param === 'mean' ? 'μ' : 'σ²'} da ${IT.num(r.lo, 3)} a ${IT.num(r.hi, 3)}, ${r.ok ? 'contiene' : 'manca'} il valore vero`,
  },
  download: {
    title: 'Scarica il codice',
    text: 'Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese: dopo aver estratto l’archivio si apre con un doppio clic su index.html, anche offline, con le stesse formule, simulazioni e animazioni. Con node homework4.js stampa nel terminale le formule passo per passo, la stabilità, le tabelle, un istogramma e i test; --dist, --p, --n, --m, --seed e --data cambiano i parametri.',
    contents: 'Contenuto: index.html, style.css, homework4.js (formule di Welford, generatore, simulazione, statistica, grafici e animazione), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework4',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'Le formule ricorsive di Welford, e la media e la varianza campionarie di m hacker su n sistemi.',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
    noscript: 'Questo programma ha bisogno di JavaScript.',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', ',', 'n/a', '×');

function testLineEn(t) {
  const F = EN;
  switch (t.kind) {
    case 'chi2':
      return `χ² = ${F.num(t.chi2, 1)} over ${F.int(t.classes)} classes (${F.int(t.df)} degrees of freedom), p = ${F.pval(t.pValue)}`;
    case 'mean':
      return `mean ${F.num(t.mean, 5)} against ${F.num(t.expected, 5)}, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'variance':
      return `variance ${F.sig(t.variance, 5)} against ${F.sig(t.expected, 5)} (ratio ${F.num(t.ratio, 4)}), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'jb':
      return `skewness ${F.num(t.skewness, 3)}, excess kurtosis ${F.num(t.excessKurtosis, 3)}, JB = ${F.num(t.statistic, 2)} (χ² with 2 degrees of freedom), p = ${F.pval(t.pValue)}`;
    case 'proportion':
      return `share ${F.pct(t.rate, 2)} against ${F.pct(t.expected, 0)} over ${F.int(t.m)} hackers, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'correlation':
      return `correlation ${F.num(t.r, 4)} against ${F.num(t.expected, 4)} over ${F.int(t.m)} hackers (Fisher’s transformation), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'lag':
      return `correlation ${F.num(t.r, 5)} over ${F.int(t.pairs)} pairs of consecutive scores, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    default:
      return `p = ${F.pval(t.pValue)}`;
  }
}

function stabilityEn(f) {
  const F = EN;
  const at = (power) => `c = ${F.pow(power)}`;
  const naive = `The textbook formula loses the sixth significant digit from ${at(f.naive.micro)} and all of them from ${at(f.naive.total)}: the error exceeds 100%${f.negative ? ', and the variance comes out wrong even in its sign' : ''}.`;
  const welford = f.welford.micro === null ? `Welford stays below a relative error of 10^-6 up to ${at(f.maxPower)}.` : `Welford stays below a relative error of 10^-6 up to ${at(f.welford.micro - 1)}, and at ${at(f.maxPower)} it is off by ${F.pct(f.welford.last, 1)}.`;
  const twoPass = f.twoPass.micro === null ? `The two passes stay exact up to ${at(f.maxPower)}.` : `The two passes stay below 10^-6 up to ${at(f.twoPass.micro - 1)} and at ${at(f.maxPower)} are off by ${F.pct(f.twoPass.last, 1)}: once c n exceeds 2^53 ≈ 9 × 10^15 the sum of the data is rounded too, and the mean from which the deviations start is wrong by a few units.`;
  return [`The chart uses the first ${F.int(f.size)} scores of hacker 1 of Part 2 (exact variance ${F.num(f.exact, 6)}) shifted by c = 10^0, ..., ${F.pow(f.maxPower)}. ${naive} ${welford} ${twoPass}`];
}

const en = {
  fmt: EN,
  formulas: { knuth: KNUTH_FORMULAS, ss: SS_FORMULAS, variance: VARIANCE_FORMULAS, unbiased: UNBIASED_FORMULAS, spread: spreadFormulas('for large n', 'for normal data, μ₄ = 3σ⁴') },
  ui: {
    index: 'Contents',
    indexTitle: 'Homework contents',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Simulation running...',
    language: 'Language',
    nHandle: (n) => `n = ${EN.int(n)}`,
    error: (m) => `Error: ${m}`,
  },
  sections: {
    assignment: '0. The assignment',
    part1: 'Part 1 - Welford’s recurrence formulas',
    knuth: '1.1 Knuth’s formula for the mean',
    ss: '1.2 The sum of squares: Welford’s formula',
    variance: '1.3 The variance',
    steps: '1.4 Step by step',
    stability: '1.5 Numerical stability',
    checks: '1.6 Checks',
    part2: 'Part 2 - Sampling mean and variance',
    scores: '2.1 The distribution of the scores',
    input: '2.2 Hackers, systems and seed',
    trajectories: '2.3 The trajectories, score after score',
    averages: '2.4 The averages over the hackers',
    comparison: '2.5 What the comparison says',
    spread: '2.6 Variability as n grows',
    inference: '2.7 Why it matters for inferential statistics',
    tryDrag: 'Try it: drag the data',
    tryDigits: 'Try it: the digits that get lost',
    tryBessel: 'Try it: Bessel live',
    tryIntervals: 'Try it: 100 confidence intervals',
    tests: '3. Summary of the statistical tests',
    history: '4. Historical context',
    conclusion: '5. Conclusions',
  },
  assignment: {
    intro: [
      'The assignment has two parts. Part 1 asks to derive Welford’s recurrence formulas for the sum of squares (SS) and for the variance, following the same approach as Knuth’s recurrence formula for the mean, and to write the code, whose core should take about three lines. Part 2 extends Homework #3: every penetration attempt gets a score between 0 and 10, drawn from a fixed distribution of one’s choice with mean μ and variance σ²; m hackers attack n systems each, and every hacker computes with Welford’s formulas the sampling mean and variance of its n scores. Over the m hackers, the average of the sampling means is compared with μ and the average of the sampling variances with σ², the conclusions and their use in inferential statistics are discussed, and the experiment is repeated for several n, to see how the variability of the sampling means and variances changes.',
      'Part 1 derives the formulas step by step, animates them on data chosen by the reader and measures their numerical stability against the textbook formula; the code asked for, in three lines, is in the downloadable program at the bottom of the page. Part 2 chooses the distribution of the scores, simulates the hackers, compares the averages with μ and σ², answers the three questions of the assignment (sections 2.5, 2.6 and 2.7) and connects the results to inference. Section 3 summarizes the statistical tests, section 4 places the ideas in time and section 5 draws the conclusions. Every number is computed in the browser, and the downloadable program prints the same ones. The charts move: they zoom (ctrl + wheel, or a rectangle dragged; double click for the whole chart again), those of the numerical stability and of the averages are drawn point by point, and in 2.6 and 2.7 the n of the samples can also be chosen by dragging its line on the chart.',
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As it was assigned. The only change is the dash of the two titles, written "-" as everywhere on this site.',
  },
  part1: {
    intro: [
      'The mean and the variance of x_1, x_2, ... can be computed in two ways: keeping all the data and making two passes (the mean first, then the deviations from it), or updating a few numbers with every new value, without keeping the data. The second way is needed when the data arrive as a stream (a sensor, a log, the traffic of a network) or are too many for the memory, and it is the one of the assignment. A recurrence formula says how to go from the statistic of the first k - 1 values to that of the first k using only the new value x_k.',
    ],
  },
  knuth: {
    intro: [
      'Let M_k = (x_1 + ... + x_k)/k be the mean of the first k values. Instead of keeping the sum, it is written with the previous mean: x_1 + ... + x_(k-1) = (k - 1) M_(k-1). It is enough to separate the new value from the others:',
    ],
    formulasTitle: 'The mean, from k - 1 to k values',
    after: [
      'The new mean is the old one corrected by a fraction 1/k of the deviation δ_k = x_k - M_(k-1) between the new value and the old mean. It is the recurrence that Knuth gives in The Art of Computer Programming (vol. 2, § 4.2.2), and with M_0 = 0 it also holds for k = 1. The approach has three steps, which repeat unchanged for SS: write the quantity of the first k values with that of the first k - 1, isolate the contribution of the new value, express everything with the deviation δ_k.',
      'Unlike the sum, the running mean stays as large as the data, it does not grow with k, and the correction δ_k/k keeps shrinking: after many values a new one moves the mean only a little. It is the same update as the algorithms with a decreasing step, such as the stochastic approximation of Robbins and Monro.',
    ],
  },
  ss: {
    intro: [
      'Let SS_k = Σ_(i≤k) (x_i - M_k)² be the sum of the squared deviations of the first k values from their mean. Same approach: separate the first k - 1 values from the new one, and write every deviation from the new mean as a deviation from the old mean minus the shift of the mean, which by Knuth’s formula is M_k - M_(k-1) = δ_k/k.',
    ],
    formulasTitle: 'The sum of squares, from k - 1 to k values',
    after: [
      'The last line is Welford’s formula (1962): the increment of SS is the product of the two deviations of the new value, before and after the update of the mean, because x_k - M_k = ((k - 1)/k) δ_k. The two factors always have the same sign, so every increment is ≥ 0 and SS cannot become negative, which the textbook formula does not guarantee (section 1.6).',
      'The same formula also follows from the decomposition SS_k = Σ x_i² - k M_k²: subtracting the one of the first k - 1 values and using k M_k = (k - 1) M_(k-1) + x_k leaves SS_k - SS_(k-1) = x_k² - k M_k² + (k - 1) M_(k-1)² = (x_k - M_(k-1))(x_k - M_k). The first route, though, shows why it works: the deviations from the old mean sum to zero, so moving the mean adds to SS only a term in δ_k².',
    ],
  },
  variance: {
    intro: [
      'The sample variance of the first k values is s_k² = SS_k/(k - 1), for k ≥ 2; the population variance, which is also the maximum likelihood estimator for normal data, is v_k = SS_k/k. Dividing Welford’s formula gives their recurrences, in the same form as Knuth’s:',
    ],
    formulasTitle: 'The two variances, from k - 1 to k values',
    after: [
      'The population variance is updated exactly like a mean: it is the running mean of the terms (x_k - M_(k-1))(x_k - M_k), and its recurrence is Knuth’s applied to them. The sample variance has the extra factor (k - 2)/(k - 1), which comes from the divisor k - 1; with two values it is s_2² = δ_2²/2 = (x_2 - x_1)²/2.',
      'It is better to update M and SS and divide only when the variance is needed: one division less per step, SS makes sense even when the variance is not defined yet (k = 1), and both variances come from the same SS. Why the right divisor is k - 1, Bessel’s correction, is the heart of Part 2: section 2.5 proves it and the simulation checks it.',
      'The three update formulas, δ_k = x_k - M_(k-1), M_k = M_(k-1) + δ_k/k and SS_k = SS_(k-1) + δ_k (x_k - M_k), are the whole algorithm: the third uses the mean already updated by the second, and that is how the product contains both deviations, before and after. Written in JavaScript they are the three lines the assignment asks for: they are in the function welford() of homework4.js, in the program of the section "Download the code" at the bottom of the page, and they are the same ones the page runs in the table of section 1.4, in the animation of section 2.3 and in the simulation of Part 2, once for every score of every hacker.',
      'The cost is constant per value and in memory: three numbers (k, M and SS) are enough for any n, and the mean and the variance can be read at every step. With the scores of a hacker arriving one system after the other, they are available at any time without going back to the data: this is what Part 2 uses to get the results of every n from a single simulation.',
      'Two partial results can also be merged, for example those computed in parallel on two parts of the data: with n_A and n_B values, n = n_A + n_B and δ = M_B - M_A, the mean is M_A + δ n_B/n and the sum of squares SS_A + SS_B + δ² n_A n_B/n (Chan, Golub and LeVeque, 1979). With n_B = 1 it is Welford’s formula again.',
    ],
  },
  steps: {
    intro: [
      'The table and the chart apply the three update formulas to the data of the field, one value at a time. For every step k: the value x_k, the deviation δ_k = x_k - M_(k-1) from the old mean, the new mean M_k, the deviation x_k - M_k from the new mean, their product (the increment of SS), SS_k and the sample variance s_k². In the chart the dots are the data and the line the running mean, with the band M_k ± s_k; at the highlighted step the yellow segment is δ_k, from M_(k-1) to x_k, and the purple one x_k - M_k, the two factors of the increment.',
      `The initial data are the classic example 2, 4, 4, 4, 5, 5, 7, 9: mean 5, population variance 4, sample variance 32/7. Other numbers can be written, from 2 to ${DATA_MAX} of them.`,
    ],
    dataLabel: `The data (from 2 to ${DATA_MAX} numbers)`,
    dataHint: 'Separated by spaces or semicolons; 2.5 and 2,5 are the same number.',
    errors: {
      empty: () => 'Write at least two numbers.',
      tooMany: () => `At most ${DATA_MAX} numbers.`,
      notNumber: (t) => `"${t}" is not a number.`,
      tooLarge: (t) => `"${t}" is too large: at most 10^15 in absolute value.`,
      tooFew: () => 'At least two numbers are needed.',
    },
    restore: 'Restore the initial data',
    stale: 'While the field contains an error, the table uses the last valid data.',
    play: 'Play',
    pause: 'Pause',
    resume: 'Resume',
    step: 'One step',
    reset: 'From the start',
    end: 'To the end',
    chart: (k, K) => `The recurrences at step ${k} of ${K}`,
    legend: ['data x_k', 'running mean M_k', 'band M_k ± s_k', 'δ_k = x_k - M_(k-1)', 'x_k - M_k'],
    line: (r, previous) => {
      const F = EN;
      if (r.k === 1) return `Step 1: M_1 = x_1 = ${F.sig(r.x)}, SS_1 = 0; the sample variance is not defined yet.`;
      return `Step ${r.k}: δ = ${F.sig(r.x)} - ${F.sig(r.previous)} = ${F.sig(r.delta)}; M_${r.k} = ${F.sig(r.previous)} + ${F.sig(r.delta)}/${r.k} = ${F.sig(r.mean)}; SS_${r.k} = ${F.sig(previous.ss)} + ${F.sig(r.delta)} × ${F.sig(r.after)} = ${F.sig(r.ss)}; s²_${r.k} = ${F.sig(r.ss)}/${r.k - 1} = ${F.sig(r.variance)}.`;
    },
    tableTitle: 'The update formulas, step by step',
    cols: { k: 'k', x: 'x_k', delta: 'δ_k', mean: 'M_k', after: 'x_k - M_k', increment: 'δ_k (x_k - M_k)', ss: 'SS_k', variance: 's_k²' },
    check: (c) => {
      const F = EN;
      return `At the end: mean ${F.sig(c.mean, 10)}; sample variance with Welford ${F.sig(c.welford, 10)}, with two passes ${F.sig(c.twoPass, 10)}, with the textbook formula ${F.sig(c.naive, 10)}${c.naiveError > 1e-9 ? ` (relative error ${F.sci(c.naiveError)})` : ''}.`;
    },
    after: [
      'The table shows two things. The increment of SS is never negative, because δ_k and x_k - M_k have the same sign. And a value far from the mean counts twice: it moves the mean by δ_k/k and adds about δ_k² to SS, which is why the variance is so sensitive to outliers. Trying for example 2 4 4 4 5 5 7 90 shows the last step multiplying SS by more than a hundred.',
    ],
  },
  stability: {
    intro: [
      'The variance can also be computed in one pass with the textbook formula, SS = Σx² - (Σx)²/n, which keeps only Σx and Σx². In exact arithmetic it equals the others; in floating point it is dangerous, because it subtracts two huge, almost equal numbers. If the data have mean c and standard deviation σ, Σx² and (Σx)²/n are about n c², their difference about n σ², and of the about 16 decimal digits of a double (53-bit mantissa, IEEE 754) about 2 log₁₀(c/σ) are lost: it is catastrophic cancellation. Welford’s formula never subtracts large quantities from each other: it works with the deviations, which are as large as σ.',
      'The table uses the classic example 4, 7, 13, 16, with variance 30, shifted by a constant c: the shift does not change the variance, but it changes the textbook formula.',
    ],
    tableTitle: 'The three formulas on 4, 7, 13, 16 + c (exact variance 30)',
    cols: { offset: 'c', naive: 'Textbook formula', twoPass: 'Two passes', welford: 'Welford' },
    chartTitle: (size) => `Relative error of the variance of ${size} scores shifted by c = 10^x, for x from 0 to 14 (logarithmic scale)`,
    legend: ['textbook formula', 'two passes', 'Welford'],
    facts: stabilityEn,
    after: [
      'The reason lies in the size of the numbers that are subtracted. Welford computes x_k - M_(k-1), a difference as large as σ between numbers as large as c: the rounding error of M, about c ε with ε = 2^-53 ≈ 1.1 × 10^-16, passes into the deviations, and the relative error of the variance grows roughly in proportion to c, one digit lost for every factor of 10. The textbook formula loses in proportion to c²: two digits for every factor of 10, as the doubled slope in the chart shows. The problem and its solutions are analysed by Chan, Golub and LeVeque (1983).',
      'For the scores of Part 2, between 0 and 10, cancellation does not matter: even the textbook formula would give almost every digit. It matters for measurements with a large baseline and small variations, such as times in milliseconds since the Unix epoch (about 1.8 × 10^12) or the byte counters of network interfaces: exactly the data that security analyses as a stream, and on which the textbook formula would give meaningless variances.',
    ],
  },
  checks: {
    intro: 'The formulas, the generator and the statistical functions are checked against independent references: the update formulas against Python’s statistics module, which computes with fractions and therefore exactly, and against NumPy 2.4.6; xoshiro128** and SplitMix64 against their reference C code; the scores of hacker 1, with all four laws, against the same C program; laws, quantiles and special functions against SciPy 1.17.1; the formulas of Var(s²) and Cov(M, s²) of section 2.6 against the exact enumeration, with Python fractions, of every sample of 2 and 3 scores.',
    summary: (ok, total) => `${ok} of ${total} checks passed.`,
    details: (total) => `The ${total} checks`,
    groups: { welford: 'The recurrences', generator: 'Generator and scores', functions: 'Laws, moments and special functions' },
    cols: { check: 'Check', expected: 'Expected value', result: 'Result' },
    ok: 'passed',
    failed: 'failed',
  },
  part2: {
    intro: [
      'Part 2 takes the attackers of Homework #3, here the hackers of the assignment, and gives every attempt a score. Every hacker produces a trajectory of n scores X_1, ..., X_n, independent and with the same law of mean μ and variance σ², and summarizes it with the update formulas of Part 1 in the sampling mean M_n and the sampling variance s_n² = SS_n/(n - 1). The m hackers are m independent samples: their means and variances are m draws of the statistics M_n and s_n², and the average of these draws tells what they are worth on average, that is whether M_n and s_n² are unbiased estimators of μ and σ².',
    ],
  },
  scores: {
    intro: (p) => {
      const L = scoreLaw('outcome', p);
      return [
        `The initial distribution extends Homework #3 in the most direct way: every attempt succeeds with probability p, as before, and the score says how well it went. A failed attempt is worth an integer uniform between 0 and 4, a successful one an integer uniform between 6 and 10. With p = ${EN.plain(p)} the mean is μ = 2 + 6p = ${EN.sig(L.mu)} and the variance σ² = 2 + 36 p (1 - p) = ${EN.sig(L.variance)}: the variance within the two groups, 2, plus the one between them, 36 p (1 - p). The generator of the successes is the one of Homework #3: with the same seed and the same p, hacker j succeeds and fails on the same systems as attacker j.`,
        `The other three laws show what depends on the shape of the distribution: the binomial Bin(${BINOMIAL.trials}, ${EN.plain(BINOMIAL.q)}), ten steps each successful with probability ${EN.plain(BINOMIAL.q)}, is almost bell-shaped; the uniform law on the integers from 0 to 10 is symmetric and without tails; Beta(${BETA.a}, ${BETA.b}) times 10 is continuous and skewed. Choosing another law repeats the simulation.`,
      ];
    },
    chooseLabel: 'Distribution of the scores',
    tableTitle: (p) => `The four laws and their moments (p = ${EN.plain(p)} for the first)`,
    cols: { law: 'Law', values: 'Values', mu: 'Mean μ', variance: 'Variance σ²', skewness: 'Skewness', kurtosis: 'Excess kurtosis', mu4: 'μ₄' },
    values: { outcome: '0..4, 6..10', binomial: '0..10', uniform: '0..10', beta: '[0, 10]' },
    after: [
      'μ and σ² are enough for the averages of section 2.4. The variability of the sampling variance also depends on the fourth central moment μ₄, that is on the kurtosis, and its correlation with the mean on the third moment μ₃, that is on the skewness: this is why the table also gives them, and why the four laws behave differently in sections 2.6 and 2.7.',
    ],
    chartTitle: (name, simulated) => (simulated ? `The scores of all the hackers against the law: ${name}` : `The law of the scores: ${name}`),
    legend: (discrete, simulated) => {
      if (!simulated) return discrete ? ['law'] : ['law, per interval', null, 'density'];
      return discrete ? ['simulated scores', 'law'] : ['simulated scores, per interval', 'law, per interval', 'density'];
    },
  },
  input: {
    intro: `The initial values are those of Homework #3: p = ${EN.plain(DEFAULT_P)} (for the first law only), n = ${EN.int(DEFAULT_N)} systems per hacker, m = ${EN.int(DEFAULT_M)} hackers and the seed ${DEFAULT_SEED}. Every hacker has two xoshiro128** generators, with the state derived from SplitMix64: the first decides the successes and is the one of the attacker of Homework #3, the second gives the scores. With the same seed the page, the animation and node homework4.js see the same hackers and print the same numbers. The mean and the variance of every hacker are read at n = ${N_GRID.slice(0, 6).join(', ')}, ... and at the last system, in the same simulation: Welford’s formulas give the values of every n along the way, and that is how the experiment is repeated for several n. With the initial values ${EN.int(DEFAULT_N * DEFAULT_M)} scores are simulated; the time taken appears under the fields.`,
    pLabel: `Probability of success p, first law (from ${EN.plain(LIMITS.p[0])} to ${EN.plain(LIMITS.p[1])})`,
    pHint: 'With a decimal point or comma: 0.2 and 0,2 are the same value. The other laws do not depend on p.',
    nLabel: `Systems n per hacker (from ${EN.int(LIMITS.n[0])} to ${EN.int(LIMITS.n[1])})`,
    nHint: `The length of the trajectories. The mean and the variance are read at n = ${N_GRID.slice(0, 4).join(', ')}, ... and at the last system.`,
    mLabel: `Hackers m (from ${EN.int(LIMITS.m[0])} to ${EN.int(LIMITS.m[1])})`,
    mHint: 'The independent samples. The average of m values has an error of about 1/√m times their standard deviation.',
    seedLabel: `Seed (from 0 to ${EN.int(LIMITS.seed[1])})`,
    seedHint: 'The same seed gives the same hackers, here and in the terminal (node homework4.js --seed ...).',
    randomSeed: 'Random seed',
    errors: {
      empty: () => 'Write a value.',
      notInteger: (t) => `"${t}" is not an integer written in decimal digits.`,
      notNumber: (t) => `"${t}" is not a number.`,
      range: (lo, hi) => `The value goes from ${lo} to ${hi}.`,
    },
    limits: {
      p: [EN.plain(LIMITS.p[0]), EN.plain(LIMITS.p[1])],
      n: [EN.int(LIMITS.n[0]), EN.int(LIMITS.n[1])],
      m: [EN.int(LIMITS.m[0]), EN.int(LIMITS.m[1])],
      seed: [EN.int(LIMITS.seed[0]), EN.int(LIMITS.seed[1])],
    },
    defaultBadge: `Initial values: outcome of Homework #3 + score, p = ${EN.plain(DEFAULT_P)}, n = ${EN.int(DEFAULT_N)} systems, m = ${EN.int(DEFAULT_M)} hackers, seed ${DEFAULT_SEED}.`,
    customBadge: 'Values different from the initial ones.',
    restore: 'Restore the initial values',
    stale: 'While a field contains an error, the page uses its last valid value.',
    pending: 'Simulation running with the new values: the following sections update as soon as it ends.',
    run: (s) => `Simulated ${EN.int(s.draws)} scores (${EN.int(s.params.m)} hackers, ${EN.int(s.params.n)} systems), with the mean and the variance of every hacker at ${s.points.length} values of n, in ${EN.ms(s.ms)}.`,
  },
  trajectories: {
    intro: (shown, sample) => [
      `The animation shows the formulas at work, score after score. On the left the running mean M_k, or the running variance s_k², of the first ${EN.int(shown)} hackers, with the first in red; on the right the histogram of the values of ${EN.int(sample)} hackers at the current step, with the curve of the normal law that has the mean and the standard deviation of the theory. The green band is the true value ± 2 standard deviations, σ/√k for the mean and √Var(s_k²) for the variance; the dashed green line is μ, or σ², and the dotted yellow one the envelope of the law of the iterated logarithm.`,
      'At first the trajectories fill the whole range of the scores; then they close in on the true value, like 1/√k: it is the law of large numbers, for the mean and also for the variance, which up to a vanishing term is the mean of the squares (X_i - μ)². The animation opens on the last score: Play starts it again from the first, One score moves one step.',
    ],
    quantityLabel: 'Quantity',
    speedLabel: 'Speed',
    speeds: ['Slow', 'Normal', 'Fast'],
    play: 'Play',
    pause: 'Pause',
    resume: 'Resume',
    step: 'One score',
    reset: 'From the start',
    end: 'To the end',
    legend: ['hackers', 'hacker 1', 'true value ± 2 standard deviations', 'iterated logarithm'],
    caption: (st, name) => {
      if (!st.ready) return `Score ${EN.int(st.k)} of ${EN.int(st.n)}: the sample variance is defined from 2 scores on.`;
      return `Score ${EN.int(st.k)} of ${EN.int(st.n)}: ${name} of the ${EN.int(st.sample)} hackers ${EN.num(st.mean, 4)} on average (theory ${EN.num(st.theoryMean, 4)}), with standard deviation ${EN.num(st.sd, 4)} (theory ${EN.num(st.theorySd, 4)}); outside the band ${EN.pct(st.outside)}; hacker 1: ${EN.num(st.first, 4)}.`;
    },
    after: [
      'The two quantities behave differently. With few scores the histogram of the variances is skewed, with a tail to the right, and the normal law arrives later than for the means: s_k² is a mean of squares, which are more skewed than the scores themselves. And the band of the variance is wider in proportion, because it depends on μ₄: estimating the variability of a hacker takes more data than estimating its mean.',
    ],
  },
  averages: {
    intro: (s) => [
      `For every n the table takes the ${EN.int(s ? s.m : DEFAULT_M)} sampling means and the ${EN.int(s ? s.m : DEFAULT_M)} sampling variances of the hackers and averages them: it is the comparison asked by the assignment. Next to every average is its distance from the theoretical value in standard errors, z: the average of m independent values has the standard deviation of one value divided by √m, that is σ/√(nm) for the means and √(Var(s_n²)/m) for the variances. If the estimators are unbiased, |z| exceeds 1.96 about once in twenty.`,
      'The last column averages SS_n/n, the variance that divides by n instead of n - 1: its expected value is σ² (n - 1)/n, always smaller than σ².',
    ],
    tableTitle: (m) => `Averages over the ${EN.int(m)} hackers, per n`,
    cols: { n: 'n', mean: 'Average of M_n', meanZ: 'z', variance: 'Average of s_n²', varianceZ: 'z', biased: 'Average of SS_n/n', biasedTheory: 'σ² (n - 1)/n' },
    meansChart: (m) => `The average of the ${EN.int(m)} sampling means against μ, per n (logarithmic scale)`,
    variancesChart: (m) => `The average of the ${EN.int(m)} sampling variances, and of SS_n/n, against σ², per n`,
    legendMeans: ['μ, with the 95% band for the average of m means', 'average of M_n'],
    legendVariances: ['σ², with the 95% band', 'average of s_n²', 'σ² (n - 1)/n', 'average of SS_n/n'],
    facts: (s) => {
      const a = averageFacts(s);
      const F = EN;
      const where = (rows, key) => rows.map((r) => `n = ${F.int(r.n)}, z = ${F.num(r[key], 2)}`).join('; ');
      const outsideMeans = a.meansOutside.length === 0 ? 'none is outside its 95% band' : `${a.meansOutside.length === 1 ? 'one is' : `${a.meansOutside.length} are`} outside the 95% band (${where(a.meansOutside, 'meanZ')})`;
      const outsideVariances = a.variancesOutside.length === 0 ? 'none is outside the band' : `${a.variancesOutside.length === 1 ? 'one is' : `${a.variancesOutside.length} are`} outside the band (${where(a.variancesOutside, 'varianceZ')})`;
      return [
        `The averages of the sampling means sit on μ = ${F.sig(s.law.mu)} for every n: ${outsideMeans}. The averages of the sampling variances sit on σ² = ${F.sig(s.law.variance)}: ${outsideVariances}. With ${a.count} values of n, ${F.num(a.expectedOutside, 1)} exits are expected on average by pure chance, and the points are not independent, because at every n the hackers are the same and their averages at different n share the first scores.`,
        `The averages of SS_n/n instead follow σ² (n - 1)/n, not σ²: at n = ${F.int(a.first.n)} they are ${F.num(a.first.biased, 4)} against an expected value of ${F.num(a.first.biasedTheory, 4)}, at n = ${F.int(a.small.n)} ${F.num(a.small.biased, 4)} against ${F.num(a.small.biasedTheory, 4)}, and the distance from σ², which is σ²/n, gets lost in the noise only for large n (${F.num(a.last.bias, 4)} at n = ${F.int(a.last.n)}).`,
      ];
    },
  },
  comparison: {
    formulasTitle: 'Why M_n and s_n² are unbiased',
    paras: (s) => {
      const F = EN;
      const c = s ? comparisonFacts(s) : null;
      return {
        before: [
          'The first conclusion is that the sampling mean and the sampling variance are unbiased estimators: for every n, even n = 2, E[M_n] = μ and E[s_n²] = σ². The simulation does not prove it, but it puts it to the test m times for every n and with four different laws, and the tests of section 3 find no difference. The proof is short: the mean is linear, and SS_n decomposes around μ.',
        ],
        after: [
          'The second is the reason for the divisor n - 1. The deviations are measured from M_n and not from μ, and M_n is precisely the point that minimizes the sum of the squared deviations: SS_n is always at most Σ (X_i - μ)², and on average smaller by exactly n Var(M_n) = σ². One of the n pieces of information was spent estimating the mean, and n - 1 degrees of freedom remain. Dividing by n - 1 compensates: it is Bessel’s correction. Dividing by n gives the maximum likelihood estimator for normal data, biased by -σ²/n, as the last column of the table shows.',
          'The third is that unbiasedness does not depend on the law: the proof uses only independence and finite moments, not normality, and indeed with all four laws the averages fall on μ and σ². It does not hold for the standard deviation, though: s_n is biased downwards, because the square root is concave (Jensen’s inequality).',
          c
            ? `The last is that unbiasedness is a property of the average over many samples, not of a single sample. At n = ${F.int(c.n)} the average of the hackers’ variances is σ², but 90% of the hackers have a variance between ${F.num(c.variance5, 2)} and ${F.num(c.variance95, 2)}, and only ${F.pct(c.withinVariance, 0)} are within 10% of σ² (for the mean ${F.pct(c.withinMean, 0)}). How far an estimate strays from the truth is the question of section 2.6, and it is the one that matters when, as almost always, there is a single sample.`
            : 'The last is that unbiasedness is a property of the average over many samples, not of a single sample: how far an estimate strays from the truth is the question of section 2.6.',
        ],
      };
    },
  },
  spread: {
    intro: [
      'The assignment asks to repeat the experiment for several n and to look at the variability of the sampling means and variances. The exact formulas are these:',
    ],
    formulasTitle: 'The variability of M_n and s_n²',
    afterFormulas: [
      'Both variances fall like 1/n, and the standard deviations, that is the typical error of an estimate made by a single hacker, like 1/√n: halving the error takes four times the systems. The two statistics are consistent: they concentrate on the true value as n grows. The variance of s_n², though, depends on μ₄: with heavy tails the estimate of σ² is far more uncertain than that of μ, and the textbook formula 2σ⁴/(n - 1) holds only for normal data, with zero excess kurtosis.',
    ],
    axisLabel: 'Axis',
    axisNames: { fixed: 'The same for every n', own: 'Of this n' },
    nLabel: (n) => `n = ${EN.int(n)} systems per hacker`,
    play: 'Run through n',
    pause: 'Pause',
    histMean: (n, m) => `The ${EN.int(m)} sampling means at n = ${EN.int(n)}`,
    histVariance: (n, m) => `The ${EN.int(m)} sampling variances at n = ${EN.int(n)}`,
    legendHist: ['hackers', 'normal law of the theory'],
    histNote: (stats, theory, quantity) => {
      const F = EN;
      const isMean = quantity === 'mean';
      return `Mean ${F.num(stats.mean, 4)} (theory ${F.num(isMean ? theory.mean : theory.variance, 4)}), standard deviation ${F.num(Math.sqrt(stats.variance), 4)} (theory ${F.num(isMean ? theory.sdMean : theory.sdVariance, 4)}), skewness ${F.num(stats.skewness, 3)}${isMean ? ` (theory ${F.num(theory.skewMean, 3)})` : ''}.`;
    },
    chartTitle: 'Variance of the sampling means and variances across the hackers, per n (logarithmic scales), with the n of the histograms to drag',
    legend: ['Var(M_n) simulated', 'σ²/n', 'Var(s_n²) simulated', 'μ₄/n - σ⁴ (n - 3)/(n (n - 1))', '2σ⁴/(n - 1), normal data'],
    tableTitle: 'The variability across the hackers, per n',
    cols: { n: 'n', varMean: 'Var(M_n)', varMeanTheory: 'σ²/n', varVariance: 'Var(s_n²)', varVarianceTheory: 'Theory', normalVariance: 'Normal data', skewMean: 'Skewness of M_n' },
    facts: (s) => {
      const f = spreadFacts(s);
      const F = EN;
      const L = s.law;
      const ratio = f.normalRatioSmall;
      return [
        `On the logarithmic scale the two variances are lines of slope -1: least squares give ${F.num(f.meanSlope.slope, 3)} ± ${F.num(f.meanSlope.slopeError, 3)} for the means and ${F.num(f.varianceSlope.slope, 3)} ± ${F.num(f.varianceSlope.slopeError, 3)} for the variances (from n = ${SMALL_N}). From n = ${F.int(f.first.n)} to n = ${F.int(f.last.n)} the standard deviation of the means shrinks ${F.num(f.shrinkMean, 1)} times and that of the variances ${F.num(f.shrinkVariance, 1)} times, against √(${F.int(f.last.n)}/${F.int(f.first.n)}) = ${F.num(Math.sqrt(f.last.n / f.first.n), 1)}: at small n the variance of s_n² is not yet proportional to 1/n.`,
        `For the chosen law, with excess kurtosis ${F.num(L.kurtosis, 3)}, the variance of s_n² at n = ${F.int(f.small.n)} is ${F.num(ratio, 3)} times that of normal data with the same σ²: ${Math.abs(ratio - 1) < 0.05 ? 'almost the same, because the kurtosis is close to that of the normal law' : ratio > 1 ? 'larger, because the tails weigh more than in the normal law' : 'smaller, because the tails weigh less than in the normal law'}. Simulated it is ${F.sig(f.small.varVariance, 4)}, the exact theory gives ${F.sig(f.small.varVarianceTheory, 4)} and the formula for normal data ${F.sig(f.small.normalVariance, 4)}.`,
        `The shape changes together with the width: at small n the means have the skewness of the scores divided by √n (${F.num(f.first.skewMean, 3)} at n = ${F.int(f.first.n)}, theory ${F.num(f.first.skewMeanTheory, 3)}) and the variances are even more skewed (${F.num(f.first.skewVariance, 3)}); then both become normal, by the central limit theorem, because s_n² is a mean of squares plus a vanishing term. With the same axis for every n the two histograms narrow; with the axis of each n the shape turns into a bell.`,
      ];
    },
  },
  inference: {
    intro: [
      'In practice there are not m hackers but one: a sample of n observations, from which μ and σ² must be estimated without knowing them. The results of sections 2.4-2.6 are exactly what makes this possible, and what says how wrong one can be:',
    ],
    list: [
      'unbiasedness: M_n and s_n² hit the target on average whatever the law, so the mean and the variance can be estimated without knowing it, and the divisor n - 1 makes the estimate of the variance unbiased too;',
      'consistency: their variances go to zero like 1/n, so with enough data the estimate from a single sample is close to the truth (law of large numbers);',
      'standard error: Var(M_n) = σ²/n is estimated by s_n²/n precisely because s_n² is unbiased, and s_n/√n is the uncertainty that goes with every mean: this is why the variance is computed together with the mean;',
      'sampling distribution: by the central limit theorem (M_n - μ)/(s_n/√n) is about normal, and for normal data it is exactly a Student t with n - 1 degrees of freedom (Gosset, 1908). Hence the confidence intervals M_n ± t s_n/√n and the tests on the mean.',
    ],
    afterList: [
      'The simulation puts the most used interval to the test, M_n ± t_(0.975; n-1) s_n/√n: for every n it counts for how many hackers the interval contains μ. The chart also shows the chi-square interval for σ², from (n - 1) s_n²/χ²_(0.975; n-1) to (n - 1) s_n²/χ²_(0.025; n-1), which is exact only for normal data.',
    ],
    coverageTitle: 'Share of hackers whose 95% interval contains the true value, per n, with the n of the scatter plot to drag',
    coverageLegend: ['95%', 'limit of the χ² interval for large n', 't interval for μ', 'χ² interval for σ²'],
    scatterTitle: (n, m) => `The ${EN.int(m)} pairs (M_n, s_n²) at n = ${EN.int(n)}`,
    scatterLegend: ['hackers', '(μ, σ²)', 'theoretical line of slope μ₃/σ²'],
    nLabel: (n) => `n = ${EN.int(n)} systems per hacker`,
    tableTitle: 'The intervals and the correlation between mean and variance, per n',
    cols: { n: 'n', t: 't coverage', tQuantile: 't_(0.975; n-1)', chi2: 'χ² coverage', corr: 'corr(M_n, s_n²)', corrTheory: 'Theory' },
    facts: (s) => {
      const i = inferenceFacts(s);
      const F = EN;
      const L = s.law;
      const kappa = L.kurtosis + 3;
      const symmetric = Math.abs(L.mu3) < 1e-12;
      return [
        `The t interval works for any law as n grows: at n = ${F.int(i.last.n)} it contains μ for ${F.pct(i.last.t)} of the hackers. At small n it covers less than declared (${F.pct(i.first.t)} at n = ${F.int(i.first.n)}, ${F.pct(i.small.t)} at n = ${F.int(i.small.n)}), because the scores are not normal: ${symmetric ? 'with tails lighter than the normal ones the t law is only an approximation' : 'with skewed data M_n and s_n are correlated, and the interval widens and narrows together with the mean that moves'}.${i.ties > 0 ? ` At n = 2 there is also a simpler limit: with probability Σ p_k² = ${F.num(i.ties, 3)} the two scores are equal, s_2 = 0 and the interval is a single point.` : ''}`,
        `The χ² interval instead does not improve with n: its coverage tends to ${F.pct(i.limit)}, not to 95%, because it assumes for s_n² a relative variance of 2/(n - 1), while it is about (κ - 1)/n with κ = μ₄/σ⁴ = ${F.num(kappa, 3)}. ${Math.abs(kappa - 3) < 0.1 ? 'Here κ is close to 3, the value of the normal law, and the error is small; with other laws it is not.' : kappa > 3 ? 'With tails heavier than the normal ones it covers less than declared.' : 'With tails lighter than the normal ones it covers more than declared, and it is needlessly wide.'} The estimate of the mean is robust, that of the variance is not: this is why the tests on the variance, such as the F test, are used with care outside normality.`,
        `The scatter plot shows a less known fact: M_n and s_n² are correlated, with Cov(M_n, s_n²) = μ₃/n, which is zero only for symmetric laws. For the chosen law the theoretical correlation at n = ${F.int(i.last.n)} is ${F.num(i.last.corrTheory, 3)} and the simulated one ${F.num(i.last.corr, 3)}; ${symmetric ? 'here μ₃ = 0 and the two statistics are uncorrelated, although not independent.' : `a hacker with a high mean tends to have a high variance too, along the line of slope μ₃/σ² = ${F.num(i.slope, 3)}.`} For normal data M_n and s_n² are independent, a property that characterizes the normal law (Lukacs, 1942) and on which Student’s t rests.`,
      ];
    },
  },
  tryDrag: {
    intro: [
      'Drag the points with the mouse or a finger: the last one, in red, is the new value x_k (the slider below moves it from the keyboard too). On the line are the two means, M_(k-1) dashed and M_k solid, and the two deviations of the new value: δ in yellow and x_k - M_k in purple. Below on the left is the rectangle whose sides are the two deviations: its area is the increment of SS, and it is the square δ × δ without a strip of 1/k, because x_k - M_k = ((k - 1)/k) δ. On the right, SS_(k-1) plus that area against SS_k computed from scratch: the two bars always stay equally long, and that is Welford’s formula.',
    ],
    sliderLabel: (k, v) => `The new value x_${k} = ${v}`,
    add: 'Add a value',
    remove: 'Remove the last',
    reset: 'Restore',
    legend: ['data', 'new value x_k', 'M_(k-1) and M_k', 'δ = x_k - M_(k-1)', 'x_k - M_k', 'SS_(k-1)', 'SS_k computed from scratch'],
    caption: (st) => {
      const F = EN;
      return `New value x_${st.k} = ${F.sig(st.x, 4)}: the mean goes from M_${st.k - 1} = ${F.sig(st.previousMean, 4)} to M_${st.k} = ${F.sig(st.mean, 4)}; δ = ${F.sig(st.delta, 4)}, x_${st.k} - M_${st.k} = ${F.sig(st.after, 4)}, increment ${F.sig(st.increment, 4)}. SS_${st.k} = ${F.sig(st.previousSS, 4)} + ${F.sig(st.increment, 4)} = ${F.sig(st.previousSS + st.increment, 4)}, as the direct computation Σ (x_i - M_${st.k})² = ${F.sig(st.direct, 4)}; sample variance s² = ${F.sig(st.variance, 4)}.`;
    },
    after: [
      'Try bringing the new value onto the old mean: δ vanishes, the rectangle disappears and SS does not change. Move it away: the area grows like the square of the distance, which is why a single outlier weighs so much on the variance. With many values the 1/k strip gets thin and the increment is almost δ².',
    ],
  },
  tryDigits: {
    intro: [
      'The slider shifts the data by c = 10^0, ..., 10^15: the exact variance does not change. For each of the three formulas the digits equal to those of the exact value are green and the others red. Below are the two huge numbers that the textbook formula subtracts: in grey the leading digits they share, which the subtraction cancels, in red those that remain, already spoiled by rounding.',
    ],
    powerLabel: (e) => `Shift c = 10^${e}`,
    datasetLabel: 'Data',
    datasets: { classic: '4, 7, 13, 16', scores: '1,000 scores' },
    rows: { naive: 'Textbook formula', twoPass: 'Two passes', welford: 'Welford' },
    exact: (v) => `Exact value of the variance: ${EN.sig(v, 15)}`,
    right: (r) => (r === 0 ? 'no right digit' : r >= 16 ? 'all digits right' : `${r} of 16 digits right`),
    error: (e) => (e === 0 ? 'no error' : `relative error ${EN.sci(e)}`),
    sumsTitle: 'Inside the textbook formula: Σx² and (Σx)²/n',
    sumLabels: ['Σx²', '(Σx)²/n'],
    common: (d, total) =>
      d === 0
        ? 'The two numbers share no leading digit: the subtraction loses nothing.'
        : d >= total
          ? `The two numbers are identical in all ${total} digits: their difference is zero, and so is the variance.`
          : `The two numbers share their first ${d} of ${total} digits: the subtraction cancels them, and the difference keeps ${total - d} digits, those already spoiled by rounding.`,
  },
  tryBessel: {
    intro: [
      'Every press draws more samples of n scores from the law of section 2.1: sample j is the first n scores of hacker j of the simulation. As the number of samples grows, the chart follows the average of s² (blue) and that of SS/n (red): the first approaches σ², the second σ² (n - 1)/n, and the gap between them is exactly what Bessel’s correction removes. The green band is where the average of s² must lie at 95% if s² is unbiased, and it narrows like 1/√(number of samples). With small n the two averages stay apart, with large n they almost touch.',
    ],
    nLabel: (n) => `n = ${n} scores per sample`,
    one: '+1 sample',
    hundred: '+100',
    thousand: '+1,000',
    play: 'Play',
    pause: 'Pause',
    reset: 'Start again',
    chartTitle: (n) => `Average of the variances of samples of ${n} scores, as the number of samples grows (logarithmic scale)`,
    legend: ['σ², with the 95% band', 'σ² (n - 1)/n', 'average of s²', 'average of SS/n'],
    status: (st, law) => {
      const F = EN;
      if (st.count === 0) return 'No samples yet: press +1 sample or Play.';
      return `${F.int(st.count)} samples: average of s² ${F.num(st.sumVariance / st.count, 4)} (σ² = ${F.sig(law.variance, 4)}), average of SS/n ${F.num(st.sumBiased / st.count, 4)} (σ² (n - 1)/n = ${F.sig((law.variance * (st.n - 1)) / st.n, 4)}).`;
    },
    last: (sample) => {
      const F = EN;
      const shown = sample.values.slice(0, 12).map((v) => F.sig(v, 3)).join(', ');
      return `Last sample (hacker ${F.int(sample.j + 1)}): ${shown}${sample.values.length > 12 ? ', ...' : ''}; mean ${F.num(sample.mean, 3)}, s² ${F.num(sample.variance, 3)}, SS/n ${F.num(sample.biased, 3)}.`;
    },
    limit: 'Reached the maximum of 20,000 samples: start again or change n.',
  },
  tryIntervals: {
    intro: [
      'A hundred samples of n scores, that is a hundred hackers with n systems, and for each its confidence interval: green those that contain the true value (the dashed line), red those that miss it. A 95% interval should miss it about 5 times in 100. n, the level, the parameter (μ with Student’s t, σ² with the chi-square) and the law can be changed, to see when the promise is kept; New 100 samples moves to the next hundred hackers and adds up the counts.',
      'Two things to try: with the initial law and n = 2 the interval for μ misses the true value more often than declared; with the uniform law the interval for σ² almost never misses it, because with tails lighter than the normal ones it is too wide.',
    ],
    nLabel: (n) => `n = ${n} scores per sample`,
    levelLabel: 'Level',
    paramLabel: 'Parameter',
    params: { mean: 'μ (Student’s t)', variance: 'σ² (chi-square)' },
    lawLabel: 'Law',
    newBatch: 'New 100 samples',
    chartTitle: (b, lawName) => `${EN.pct(b.level, 0)} intervals for ${b.param === 'mean' ? 'μ' : 'σ²'} with n = ${b.n}, ${lawName}`,
    legend: ['contains the true value', 'misses the true value', 'true value'],
    counts: (misses, level, total, totalMisses) =>
      `In this draw ${misses} of 100 intervals miss the true value (about ${Math.round(100 * (1 - level))} expected); over all the draws with these settings ${EN.int(totalMisses)} of ${EN.int(total)}, that is ${EN.pct(totalMisses / total, 1)}, against the declared ${EN.pct(1 - level, 0)}.`,
  },
  stats: {
    verdict: { reject: 'H₀ rejected', notReject: 'H₀ not rejected' },
    expected: { reject: 'expected: rejection', notReject: 'expected: no rejection', either: 'depends on the power of the test' },
    testLine: testLineEn,
    groups: { sim: 'Generator', averages: 'Averages', spread: 'Variability', inference: 'Inference' },
    labels: {
      sim: {
        scores: 'The scores of all the hackers follow the chosen law (χ²)',
        lag: 'Consecutive scores are uncorrelated (z)',
      },
      averages: {
        meanSmall: `The average of M_${SMALL_N} is μ (z)`,
        meanLarge: 'The average of M_n at the last n is μ (z)',
        varianceSmall: `The average of s_${SMALL_N}² is σ² (z)`,
        varianceLarge: 'The average of s_n² at the last n is σ² (z)',
        biased: `The average of SS_${SMALL_N}/${SMALL_N} is σ² (z): false on purpose, SS_n/n is biased`,
      },
      spread: {
        spreadMean: 'At the last n the variance of M_n is σ²/n (z, large samples)',
        spreadVariance: 'At the last n the variance of s_n² is μ₄/n - σ⁴ (n - 3)/(n (n - 1)) (z, large samples)',
        normalTheory: `At n = ${SMALL_N} the variance of s_n² is 2σ⁴/(n - 1), as for normal data (z)`,
        normalSmall: `M_${SMALL_N} has the skewness and kurtosis of a normal law (Jarque-Bera)`,
        normalLarge: 'At the last n M_n has the skewness and kurtosis of a normal law (Jarque-Bera)',
        varianceNormal: 'At the last n s_n² has the skewness and kurtosis of a normal law (Jarque-Bera)',
      },
      inference: {
        coverage: `At the last n the ${EN.pct(CONFIDENCE, 0)} t interval contains μ for ${EN.pct(CONFIDENCE, 0)} of the hackers (z)`,
        correlation: 'At the last n the correlation between M_n and s_n² is the theoretical one (Fisher)',
        independence: 'At the last n M_n and s_n² are uncorrelated, as for normal data (Fisher)',
      },
    },
  },
  tests: {
    intro: (s) => `The hypothesis tests of the page, at significance level α = ${EN.num(SIGNIFICANCE, 2)}. The generator is checked with the law of the scores and the correlation between consecutive scores; unbiasedness with the averages of the means and of the variances at n = ${SMALL_N} and at n = ${EN.int(s.params.n)}; variability with the exact formulas and the normality of the two statistics; inference with the coverage of the t interval and the correlation between mean and variance. Some null hypotheses are false on purpose (SS_n/n is biased, mean and variance are not uncorrelated for skewed laws, at n = ${SMALL_N} the means are not normal yet), and their rejection is expected.`,
    cols: { subject: 'Subject', hypothesis: 'Null hypothesis H₀', p: 'p-value', verdict: 'Outcome', expected: 'Reading' },
    after: (sum) => {
      const out = [`${sum.rejected} of ${sum.count} tests reject the null hypothesis, ${sum.asExpected === sum.count ? 'all as expected' : `${sum.asExpected} of ${sum.count} as expected`}.`];
      const expectedFalse = EN.num(sum.nulls * SIGNIFICANCE, 2);
      const which = sum.falseRejections.map((t) => EN.pval(t.result.pValue)).join(', ');
      out.push(
        `Among the ${sum.nulls} tests with a true null hypothesis, at level ${EN.num(SIGNIFICANCE, 2)} ${expectedFalse} rejections by pure chance are expected on average: ${sum.falseRejections.length === 0 ? 'here there are none' : `here there ${sum.falseRejections.length === 1 ? 'is one' : `are ${sum.falseRejections.length}`} (p = ${which})`}. Holm’s correction for multiple tests, which keeps below 5% the probability of even one wrong rejection, compares the smallest p-value with ${EN.num(SIGNIFICANCE, 2)}/${sum.nulls} = ${EN.num(sum.holmThreshold, 4)}, the next with ${EN.num(SIGNIFICANCE, 2)}/${sum.nulls - 1} and so on: ${sum.holm === 0 ? 'no rejection survives' : `${sum.holm === 1 ? 'one rejection survives' : `${sum.holm} rejections survive`}, to be looked at as a possible flaw`}.`,
      );
      out.push('One remark applies to all of them: with millions of scores the tests on the scores themselves see tiny differences, while those on the hackers’ averages have m observations and see differences of about 2/√m times the standard deviation of the statistic. Significance and size of a difference are two different questions: rejecting normality at n = 10 says that the difference exists, not that it is large.');
      return out;
    },
  },
  history: {
    intro: 'From Gauss’s least squares to the recurrence formulas of this page, the ideas used in the homework in chronological order.',
    legend: { task: 'used on this page', context: 'context' },
    events: [
      { year: '1809', task: true, title: 'Gauss', text: 'In the Theoria motus he founds least squares: the arithmetic mean is the value that minimizes the sum of the squared deviations, the property that section 2.5 uses to explain the divisor n - 1.' },
      { year: '1810', task: true, title: 'Laplace', text: 'The central limit theorem for sums of independent variables: the reason why the means and the variances of the hackers become normal as n grows.' },
      { year: '1823', task: true, title: 'Gauss', text: 'In the Theoria combinationis observationum he proves that the sum of the squared residuals, divided by the number of observations minus that of the estimated parameters, is an unbiased estimate of the variance: with one parameter, the mean, the divisor is n - 1. The correction bears the name of Bessel, who used it to compute the errors of astronomical observations.' },
      { year: '1853', task: true, title: 'Bienaymé', text: 'The variance of a sum of independent variables is the sum of the variances: hence Var(M_n) = σ²/n, the law of section 2.6.' },
      { year: '1900', task: true, title: 'Pearson', text: 'The chi-square goodness-of-fit test, used here to check the scores of the generator.' },
      { year: '1908', task: true, title: 'Gosset ("Student")', text: 'In The probable error of a mean, written as a chemist of the Guinness brewery working with small samples, he derives the law of (M_n - μ)/(s_n/√n) for normal data: the Student t of the interval of section 2.7.' },
      { year: '1921', task: true, title: 'Fisher', text: 'The transformation z = atanh(r) of the correlation coefficient, approximately normal with variance 1/(m - 3): the test on the correlation between mean and variance.' },
      { year: '1922', task: true, title: 'Fisher', text: 'On the mathematical foundations of theoretical statistics: consistency, efficiency and sufficiency of estimators, and degrees of freedom, the concept behind the divisor n - 1.' },
      { year: '1937', task: true, title: 'Neyman', text: 'The theory of confidence intervals: an interval computed from the sample that contains the parameter with a fixed probability, the 95% of section 2.7.' },
      { year: '1942', task: true, title: 'Lukacs', text: 'If the sample mean and variance are independent, the law is normal: for any other law they are dependent, and for a skewed law also correlated, as the scatter plot shows.' },
      { year: '1949', task: true, title: 'Metropolis and Ulam', text: 'The Monte Carlo Method: estimating probabilities and expected values by simulating many samples, the method of Part 2.' },
      { year: '1962', task: true, title: 'Welford', text: 'In Note on a method for calculating corrected sums of squares and products (Technometrics) he proposes updating the mean and the sum of squares value by value, without the cancellation of the textbook formula: the formulas of Part 1.' },
      { year: '1969', task: true, title: 'Knuth', text: 'The Art of Computer Programming, vol. 2, gives the recurrences for the mean and the standard deviation, citing Welford, in the part on the accuracy of floating-point arithmetic: the formula for the mean of the assignment.' },
      { year: '1979', task: true, title: 'Chan, Golub and LeVeque; Holm', text: 'Chan, Golub and LeVeque generalize Welford to the union of two groups of data (the pairwise algorithm), and in 1983 analyse its stability; Holm proposes the correction for multiple tests used in section 3.' },
      { year: '1980', task: true, title: 'Jarque and Bera', text: 'The normality test based on skewness and kurtosis, used for the means and the variances of the hackers.' },
      { year: '1985', task: true, title: 'IEEE 754', text: 'The standard of floating-point arithmetic: the doubles with a 53-bit mantissa with which section 1.5 measures cancellation.' },
      { year: '1996', task: false, title: 'Alon, Matias and Szegedy', text: 'The theory of streaming algorithms: which statistics can be computed in one pass with little memory. The mean and the variance are the simplest case, and Welford its exact solution.' },
      { year: '2014-2018', task: true, title: 'SplitMix and xoshiro', text: 'Steele, Lea and Flood publish SplitMix (2014), Blackman and Vigna the xoshiro generators (2018): they are the random numbers of this page, as of Homework #3.' },
    ],
    after: 'The history runs on two tracks that this homework joins. The one of estimation (Gauss, Student, Fisher, Neyman) says what M_n and s_n² are worth as estimators; the one of computation (Welford, Knuth, Chan, Golub and LeVeque) says how to compute them well with a machine, in one pass and without losing digits. The recurrence formulas of Part 1 sit where the two meet.',
  },
  conclusion: (s) => {
    const F = EN;
    const first = 'Part 1. Welford’s formulas are derived with the same approach as Knuth’s formula for the mean: the quantity of the first k values is written with that of the first k - 1 and the deviation of the new value. This gives SS_k = SS_(k-1) + (x_k - M_(k-1))(x_k - M_k) and s_k² = SS_k/(k - 1), with the same form for the variance. In code they are three lines that work in constant memory and in a single pass, and that, unlike the textbook formula, do not lose every digit when the data have a large baseline.';
    if (!s) return [first, 'Part 2. With m hackers and n systems, the average of the sampling means equals μ and the average of the sampling variances equals σ², for every n: they are unbiased estimators, and their variability falls like 1/n.'];
    const f = spreadFacts(s);
    const i = inferenceFacts(s);
    const small = s.points.find((pt) => pt.n === SMALL_N) || s.points[0];
    return [
      first,
      `Part 2. With ${F.int(s.m)} hackers and up to ${F.int(s.params.n)} systems, the average of the sampling means equals μ and the average of the sampling variances equals σ² within the error of the simulation, for every n and with all four laws: they are unbiased estimators, while SS_n/n underestimates σ² by σ²/n. As n grows the variability of both falls like 1/n (slopes ${F.num(f.meanSlope.slope, 3)} and ${F.num(f.varianceSlope.slope, 3)} on the logarithmic scale), so the error of the estimate of a single hacker falls like 1/√n; the variance of the variance depends on the kurtosis, and only for normal data is it 2σ⁴/(n - 1).`,
      `For inference these results are the foundation: they allow estimating μ and σ² from a single sample, attaching to the estimate its standard error s_n/√n and building intervals and tests. The simulation also shows their limits: the t interval for μ reaches 95% with every law (${F.pct(i.last.t)} at n = ${F.int(i.last.n)}), the one for σ² without normality converges to ${F.pct(i.limit)}; and the mean and the variance are correlated when the law is skewed.`,
      `For hackers and systems the lesson is practical. The average score of a hacker over a few systems says little: at n = ${F.int(small.n)} its standard deviation is ${F.num(small.theory.sdMean, 2)}, against a mean of ${F.num(s.law.mu, 2)}. But the uncertainty is known, and it falls with the square root of the number of attempts. And estimating the variability of a hacker, for example to tell a steady attacker from one that alternates successes and failures, takes far more data than estimating its mean.`,
    ];
  },
  distNames: { outcome: 'HW3 outcome + score', binomial: `Bin(${BINOMIAL.trials}, ${EN.plain(BINOMIAL.q)})`, uniform: 'Uniform 0-10', beta: `Beta(${BETA.a}, ${BETA.b}) × 10` },
  quantityNames: { mean: 'M_k', variance: 's_k²' },
  tips: {
    trajectory: (hit, name) =>
      hit.kind === 'bin'
        ? `${name} between ${EN.num(hit.from, 3)} and ${EN.num(hit.to, 3)} at score ${EN.int(hit.k)}: ${EN.int(hit.count)} hackers of ${EN.int(hit.sample)}, ${EN.num(hit.expected, 1)} expected from the normal law`
        : said(`Score ${EN.int(hit.step)}`, [on(hit.show, 'first') && `${name} of hacker 1 ${EN.num(hit.first, 4)}`, on(hit.show, 'band') && `true value ${EN.num(hit.mean, 4)}, band between ${EN.num(hit.mean - 2 * hit.sd, 4)} and ${EN.num(hit.mean + 2 * hit.sd, 4)}`], '; '),
    step: (r, show) => said(`Step ${r.k}`, [on(show, 'points') && `x = ${EN.sig(r.x)}`, r.k > 1 && on(show, 'delta') && `δ = ${EN.sig(r.delta)}`, on(show, 'mean') && `M = ${EN.sig(r.mean)}`, r.k > 1 && on(show, 'after') && `x - M = ${EN.sig(r.after)}`, `SS = ${r.k === 1 ? '0' : EN.sig(r.ss)}`, r.k > 1 && on(show, 'band') && `s² = ${EN.sig(r.variance)}`]),
    stability: (r, show) => said(`c = 10^${r.power}, relative error`, [on(show, 'naive') && `${EN.sci(r.errors.naive)} (textbook)`, on(show, 'twoPass') && `${EN.sci(r.errors.twoPass)} (two passes)`, on(show, 'welford') && `${EN.sci(r.errors.welford)} (Welford)`]),
    score: (b, discrete, show) => {
      const where = discrete ? `Score ${b.k}` : `From ${b.k} to ${b.k + 1}`;
      return b.share === null ? `${where}: law ${EN.pct(b.prob, 2)}` : said(where, [`simulation ${EN.pct(b.share, 3)}`, on(show, 'law') && `law ${EN.pct(b.prob, 3)}`]);
    },
    mean: (pt, law, m, show) => said(`n = ${EN.int(pt.n)}`, [on(show, 'average') && `average of M_n ${EN.num(pt.meanStats.mean, 4)}`, on(show, 'truth') && `μ = ${EN.sig(law.mu)}, band ± ${EN.num(1.959963984540054 * pt.theory.sdMean / Math.sqrt(m), 4)}`]),
    variance: (pt, law, m, show) => said(`n = ${EN.int(pt.n)}`, [on(show, 'average') && `average of s_n² ${EN.num(pt.varStats.mean, 4)}`, on(show, 'truth') && `σ² = ${EN.sig(law.variance)} (band ± ${EN.num(1.959963984540054 * pt.theory.sdVariance / Math.sqrt(m), 4)})`, on(show, 'biased') && `average of SS_n/n ${EN.num(pt.biased, 4)}`, on(show, 'biasedTheory') && `σ² (n - 1)/n ${EN.num(pt.theory.biased, 4)}`]),
    spread: (r, show) => said(`n = ${EN.int(r.n)}`, [on(show, 'varMean') && `Var(M_n) ${EN.small(r.varMean)}`, on(show, 'varMeanTheory') && `σ²/n ${EN.small(r.varMeanTheory)}`, on(show, 'varVariance') && `Var(s_n²) ${EN.small(r.varVariance)}`, on(show, 'varVarianceTheory') && `theory ${EN.small(r.varVarianceTheory)}`, on(show, 'normalVariance') && `normal data ${EN.small(r.normalVariance)}`]),
    bin: (from, to, share, normal) => `From ${EN.sig(from, 4)} to ${EN.sig(to, 4)}: hackers ${EN.pct(share, 2)}${normal === null ? '' : `, normal ${EN.pct(normal, 2)}`}`,
    coverage: (r, show) => said(`n = ${EN.int(r.n)}`, [on(show, 't') && `t interval ${EN.pct(r.t, 2)} (t = ${EN.num(r.tQuantile, 3)})`, on(show, 'chi2') && `χ² interval ${EN.pct(r.chi2, 2)}`]),
    hacker: (j, mean, variance) => `Hacker ${EN.int(j)}: M_n = ${EN.num(mean, 4)}, s_n² = ${EN.num(variance, 4)}`,
    bessel: (count, variance, biased, show) => said(`${EN.int(count)} samples`, [on(show, 'variance') && `average of s² ${EN.num(variance, 4)}`, on(show, 'biased') && `average of SS/n ${EN.num(biased, 4)}`]),
    interval: (r, param) => `Hacker ${EN.int(r.hacker)}: mean ${EN.num(r.mean, 3)}, s² ${EN.num(r.variance, 3)}; interval for ${param === 'mean' ? 'μ' : 'σ²'} from ${EN.num(r.lo, 3)} to ${EN.num(r.hi, 3)}, ${r.ok ? 'contains' : 'misses'} the true value`,
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English: after extracting the archive it opens with a double click on index.html, even offline, with the same formulas, simulations and animations. With node homework4.js it prints in the terminal the formulas step by step, the stability, the tables, a histogram and the tests; --dist, --p, --n, --m, --seed and --data change the parameters.',
    contents: 'Contents: index.html, style.css, homework4.js (Welford’s formulas, generator, simulation, statistics, charts and animation), app.js (interface and texts), README.txt.',
    zip: 'Download homework4',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'Welford’s recurrence formulas, and the sampling mean and variance of m hackers on n systems.',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
    noscript: 'This program needs JavaScript.',
  },
};

const HW4_TEXTS = { it, en };

return { originalAssignment, HW4_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw4/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework4.js); i pezzi di pagina e chi costruisce i grafici
// sono quelli del kit (chartkit/kitPage.js). La build
// (build/homework-standalone.js) lo unisce a view.js, guides.js e texts.js in
// un unico app.js, uno script classico che si apre anche da file:// con un
// doppio clic su index.html.
//
// Da file:// i worker non partono: la simulazione gira qui, a fette di pochi
// millisecondi, e la pagina resta reattiva mentre i numeri arrivano; intanto
// la Part 1 e l'animazione, che non ne hanno bisogno, funzionano gia'.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
const hw = Homework4;
const view = view$;
const { GUIDES } = guides$;
const { HW4_TEXTS, originalAssignment } = texts$;
const { el: h } = kitEl$;
const { chartMaker, choices, fill, indexPlayer, refresh, slider, ticker } = kitPage$;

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
    series: ['#7986cb', '#ff6b81', '#4fb39c', '#ffca28', '#ba68c8', '#4dd0e1', '#9e9e9e'],
  },
};
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const palette = () => (darkQuery.matches ? PALETTES.dark : PALETTES.light);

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

const state = {
  lang: initialLanguage(),
  fields: { ...view.DEFAULT_INPUTS },
  // l'ultimo valore valido di ogni campo, e quelli dell'ultima simulazione partita
  params: { ...view.DEFAULT_PARAMS },
  target: { ...view.DEFAULT_PARAMS },
  data: { text: view.DEFAULT_DATA_TEXT, values: [...hw.DEFAULT_DATA] },
  spread: { mode: 'fixed' },
  inference: { g: null },
  anim: { quantity: 'mean', speed: 1 },
  // whether the chart of 2.1 has the simulation already: its legend has one more item
  scoresSimulated: null,
  // gli esempi interattivi
  drag: { values: null },
  digits: { power: 8, dataset: 'classic' },
  bessel: { n: 5, run: null },
  intervals: { g: 3, level: 0.95, param: 'mean', dist: null, batch: 0, misses: [] },
};
let text = HW4_TEXTS[state.lang];
const regions = {};
const controls = { fields: {} };
let settling = null; // the fields have just changed: the simulation waits for them to stop

// I risultati gia' calcolati (gli ultimi), quelli mostrati e la simulazione in corso
const results = new Map();
const computation = { shown: null, error: null, running: null };
// the two canvases that draw themselves, as { source, chart } of the kit: the trajectories and the data to drag
let paths = null;
let dragged = null;

// ---------------------------------------------------------------------------
// I pezzi di pagina e i grafici
// ---------------------------------------------------------------------------

const paras = (list) => list.filter(Boolean).map((t) => h('p', { text: t }));
const title = (id, level, label) => h(HEADINGS[level], { id, tabindex: -1, class: 'anchor', text: label });
const subtitle = (label) => h('p', { class: 'table-title' }, h('strong', { text: label }));
const pending = () => (computation.error ? h('p', { class: 'note', text: text.ui.error(computation.error) }) : h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
const check = (ok, label) => h('p', { class: ok ? 'check is-ok' : 'check is-bad' }, h('strong', { text: label }));
const formulas = (content, label = null) => [label && subtitle(label), h('pre', { text: content })];

// the charts of the program, each with its guide and with what its legend hides, remembered by its name ('section/figure', as on the page)
const { figure, keep, shared, source, tie, tieAll } = chartMaker({ lib: hw, schedule: view.scheduleFrameJob, guides: GUIDES, lang: () => state.lang, palette });

/** A table: column headers, then rows of cells, each { text | node, class?, head? } (head: a row header, th); `id` for a table tied to a chart (view.LINKED_TABLES); `columns` gives the part of a chart each column belongs to, and a row can have its own `part`: hideParts() hides them with their curve. */
function table(className, headers, rows, id = null, columns = []) {
  return h(
    'table',
    { id, class: `table ${className}` },
    h('thead', null, h('tr', null, headers.map((x, i) => h('th', { text: x, 'data-part': columns[i] || null })))),
    h(
      'tbody',
      null,
      rows.map((row) => h(
        'tr',
        { class: row.class || null, 'data-part': row.part || null },
        row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { 'data-label': cell.head ? null : headers[i], class: cell.class || null, 'data-part': columns[i] || null }, cell.node || cell.text)),
      )),
    ),
  );
}

/** The hypothesis tests of one group, with what each should say. */
function tests(group, s) {
  const expected = view.expectedVerdicts(s);
  return h(
    'div',
    { class: 'tests' },
    view.statTests(s)[group].map(([key, t]) => {
      const rejected = t.verdict === 'reject';
      return h(
        'div',
        { class: `test ${rejected ? 'is-invalid' : 'is-valid'}` },
        h(
          'p',
          { class: 'test-head' },
          h('strong', { text: text.stats.labels[group][key] }),
          ' ',
          h('span', { class: `badge ${rejected ? 'is-invalid' : 'is-valid'}`, text: text.stats.verdict[rejected ? 'reject' : 'notReject'] }),
          h('span', { class: 'note', text: ` (${text.stats.expected[expected[group][key]]})` }),
        ),
        h('p', { text: text.stats.testLine(t) }),
      );
    }),
  );
}

/** A slider whose range and words come with the results: nothing to move until then. */
const emptySlider = (id, onChange) => slider(id, '', 0, 0, onChange);

// ---------------------------------------------------------------------------
// Quello che va avanti da solo: i passi della sezione 1.4, gli n della 2.6, i gruppi della prova sulla correzione di Bessel
// ---------------------------------------------------------------------------

let stepRowsCache = { values: null, rows: [] };
function stepRows() {
  if (stepRowsCache.values !== state.data.values) stepRowsCache = { values: state.data.values, rows: hw.welfordSteps(state.data.values) };
  return stepRowsCache.rows;
}

const lastIndex = () => (computation.shown ? computation.shown.points.length - 1 : 0);

const players = {
  steps: indexPlayer({ last: () => stepRows().length - 1, delay: 1000, update: () => updateSteps() }),
  spread: indexPlayer({ last: lastIndex, fallback: () => 0, update: () => updateSpread() }),
  // the groups come faster and faster, and stop at the most the page allows
  bessel: ticker({
    delay: 70,
    step() {
      const { run } = state.bessel;
      if (run.count >= view.BESSEL_MAX) return false;
      state.bessel.run = view.besselAdvance(run, Math.max(1, Math.ceil(run.count * 0.06)));
      return true;
    },
    update: () => updateBessel(),
  }),
};

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  return h(
    'section',
    { class: 'section' },
    title('hw4-assignment', 0, text.sections.assignment),
    paras(text.assignment.intro),
    h(
      'details',
      { class: 'original', open: true },
      h('summary', { text: text.assignment.originalTitle }),
      h('p', { class: 'note', text: text.assignment.originalNote }),
      h('blockquote', { lang: 'en' }, originalAssignment().map((block) => (block.type === 'h' ? h('p', null, h('strong', { text: block.text })) : h('p', { text: block.text })))),
    ),
  );
}

// ---------------------------------------------------------------------------
// Part 1: le formule, i passi, la stabilita' e le verifiche
// ---------------------------------------------------------------------------

const derivation = (block, content) => [paras(block.intro), formulas(content, block.formulasTitle), paras(block.after)];

function part1Section() {
  const S = text.sections;
  regions.verify = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw4-part1', 0, S.part1),
    paras(text.part1.intro),
    title('hw4-knuth', 1, S.knuth),
    derivation(text.knuth, text.formulas.knuth),
    title('hw4-ss', 1, S.ss),
    derivation(text.ss, text.formulas.ss),
    tryDragBlock(),
    title('hw4-variance', 1, S.variance),
    derivation(text.variance, text.formulas.variance),
    title('hw4-steps', 1, S.steps),
    stepsBlock(),
    title('hw4-stability', 1, S.stability),
    stabilityBlock(),
    tryDigitsBlock(),
    title('hw4-checks', 1, S.checks),
    regions.verify,
  );
}

// --- 1.4 Passo per passo -------------------------------------------------------------

function stepsBlock() {
  const S = text.steps;
  const input = h('input', {
    id: 'hw4-data',
    type: 'text',
    inputmode: 'decimal',
    ...PRIVATE_FIELD,
    maxlength: view.DATA_LENGTH,
    'aria-describedby': 'hw4-data-help',
    oninput: (e) => changeData(e.target.value.slice(0, view.DATA_LENGTH)),
  });
  input.value = state.data.text;
  controls.data = {
    input,
    help: h('p', { id: 'hw4-data-help', class: 'note', text: S.dataHint }),
    restore: h('button', {
      type: 'button',
      class: 'btn alt',
      text: S.restore,
      onclick: () => {
        input.value = view.DEFAULT_DATA_TEXT;
        changeData(view.DEFAULT_DATA_TEXT);
      },
    }),
    stale: h('p', { class: 'stale', role: 'status', text: S.stale }),
  };
  controls.stepsSlider = emptySlider('hw4-step', players.steps.choose);
  controls.stepsPlay = h('button', { type: 'button', class: 'btn', 'data-control': 'steps-play', text: S.play, onclick: players.steps.toggle });
  const stepButton = (label, target) => h('button', { type: 'button', class: 'btn alt', text: label, onclick: () => players.steps.choose(target()) });
  regions.steps = h('div');
  return [
    paras(S.intro),
    h('div', { class: 'param data' }, h('label', { for: 'hw4-data', text: S.dataLabel }), h('span', { class: 'param-row' }, input, controls.data.restore), controls.data.help),
    controls.data.stale,
    h(
      'div',
      { class: 'slider-row' },
      controls.stepsSlider.el,
      h(
        'span',
        { class: 'buttons' },
        controls.stepsPlay,
        stepButton(S.step, () => (players.steps.index() + 1) % stepRows().length),
        stepButton(S.reset, () => 0),
        stepButton(S.end, () => stepRows().length - 1),
      ),
    ),
    regions.steps,
    paras(S.after),
  ];
}

function changeData(value) {
  state.data.text = value;
  const r = hw.parseData(value);
  if (r.ok) {
    state.data.values = r.value;
    players.steps.choose(null);
  } else updateSteps();
}

/** The chart, the line with the numbers, the table and the final check of section 1.4. */
function updateSteps() {
  const S = text.steps;
  const F = text.fmt;
  const read = hw.parseData(state.data.text);
  const error = read.ok ? null : S.errors[read.error](read.text);
  const D = controls.data;
  D.input.setAttribute('aria-invalid', String(Boolean(error)));
  D.help.className = error ? 'field-error' : 'note';
  D.help.textContent = error || S.dataHint;
  if (error) D.help.setAttribute('role', 'alert');
  else D.help.removeAttribute('role');
  D.restore.hidden = state.data.text === view.DEFAULT_DATA_TEXT;
  D.stale.hidden = !error;

  const rows = stepRows();
  const last = rows.length - 1;
  const g = players.steps.index();
  const label = S.chart(g + 1, rows.length);
  controls.stepsSlider.set(last, g, label);
  let play = S.play;
  if (players.steps.playing()) play = S.pause;
  else if (g > 0 && g < last) play = S.resume;
  controls.stepsPlay.textContent = play;
  const c = view.stepsCheck(state.data.values);
  const cell = (v) => ({ text: F.sig(v) });
  // i dati, la media, la fascia, delta e x - M sono anche colonne della tabella
  const steps = table(
    'compact steps',
    ['k', 'x', 'delta', 'mean', 'after', 'increment', 'ss', 'variance'].map((key) => S.cols[key]),
    rows.map((r, i) => ({
      class: i === g ? 'is-current' : i > g ? 'is-future' : null,
      cells: [{ text: String(r.k), head: true }, cell(r.x), cell(r.delta), cell(r.mean), cell(r.after), cell(r.increment), cell(r.ss), { text: r.k > 1 ? F.sig(r.variance) : '-' }],
    })),
    view.LINKED_TABLES.steps,
    [null, 'points', 'delta', 'mean', 'after', null, null, 'band'],
  );
  // the chart stays while the steps go by, with its zoom and its guide; the caption, the table and the check are made again
  fill(
    regions.steps,
    figure('steps/chart', label, hw.drawWelfordChart, view.stepsChart(rows, g + 1, F.decimal), { tip: view.tips.steps(rows, text.tips), link: view.links.steps, ...tie('steps/chart', view.legends.steps(text), steps) }),
    h('p', { class: 'caption line', 'aria-live': players.steps.playing() ? 'off' : 'polite', text: S.line(rows[g], rows[g - 1]) }),
    subtitle(S.tableTitle),
    h('div', { class: rows.length > 16 ? 'scroll' : null }, steps),
    check(c.welfordError < 1e-9, S.check(c)),
  );
}

// --- 1.5 La stabilita' numerica --------------------------------------------------------

let stability = null;

function stabilityBlock() {
  const S = text.stability;
  const F = text.fmt;
  if (!stability) stability = { rows: hw.cancellationRows(), curve: hw.stabilityCurve() };
  const offset = (c) => (c === 0 ? '0' : F.pow(Math.round(Math.log10(c))));
  // le tre formule sono le tre curve del grafico e le tre colonne della tabella
  const cancellation = table(
    'compact cancellation',
    [S.cols.offset, S.cols.naive, S.cols.twoPass, S.cols.welford],
    stability.rows.map((r) => ({ cells: [{ text: offset(r.offset), head: true }, { text: F.sig(r.naive, 17), class: Math.abs(r.naive - 30) > 1e-9 ? 'over' : null }, { text: F.sig(r.twoPass, 17) }, { text: F.sig(r.welford, 17) }] })),
    view.LINKED_TABLES.cancellation,
    [null, 'series:0', 'series:1', 'series:2'],
  );
  return [
    paras(S.intro),
    subtitle(S.tableTitle),
    h('div', { class: 'scroll' }, cancellation),
    h(
      'div',
      { class: 'charts' },
      figure('stability/errors', S.chartTitle(F.int(stability.curve.size)), hw.drawLineChart, view.stabilityChart(stability.curve, F.decimal), {
        reveal: 200,
        tip: view.tips.stability(stability.curve, text.tips),
        link: view.links.cancellation,
        ...tie('stability/errors', view.legends.stability(text), cancellation),
      }),
    ),
    paras(S.facts(view.stabilityFacts(stability.curve))),
    paras(S.after),
  ];
}

// --- 1.6 Verifiche -----------------------------------------------------------------

let checkRows = null;

function updateVerify() {
  const V = text.checks;
  if (!checkRows) {
    fill(regions.verify, h('p', { text: V.intro }), h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
    return;
  }
  const ok = checkRows.filter((r) => r.ok).length;
  const groups = ['welford', 'generator', 'functions'].map((group) => ({ group, rows: checkRows.filter((r) => r.group === group) }));
  fill(
    regions.verify,
    h('p', { text: V.intro }),
    check(ok === checkRows.length, V.summary(ok, checkRows.length)),
    h(
      'details',
      { class: 'details' },
      h('summary', { text: V.details(checkRows.length) }),
      groups.map((g) => [
        subtitle(V.groups[g.group]),
        table(
          'discussion vectors',
          [V.cols.check, V.cols.expected, V.cols.result],
          g.rows.map((r) => ({ cells: [{ text: r.name, head: true }, { node: h('code', { text: r.expected }) }, { node: h('span', { 'aria-label': r.ok ? V.ok : V.failed, text: r.ok ? '✓' : '✗' }), class: r.ok ? 'is-ok' : 'is-bad' }] })),
        ),
      ]),
    ),
  );
}

// ---------------------------------------------------------------------------
// Part 2: i punteggi, i campi, l'animazione e i risultati
// ---------------------------------------------------------------------------

function part2Section() {
  const S = text.sections;
  const I = text.input;
  regions.scores = h('div');
  regions.status = h('div');
  regions.averages = h('div');
  regions.comparison = h('div');
  regions.spread = h('div');
  regions.inference = h('div');
  controls.spreadSlider = emptySlider('hw4-spread-n', players.spread.choose);
  controls.spreadPlay = h('button', { type: 'button', class: 'btn alt', 'data-control': 'spread-play', text: text.spread.play, onclick: players.spread.toggle });
  controls.inferenceSlider = emptySlider('hw4-scatter-n', (g) => {
    state.inference.g = g;
    updateInference();
  });
  return h(
    'section',
    { class: 'section' },
    title('hw4-part2', 0, S.part2),
    paras(text.part2.intro),
    title('hw4-scores', 1, S.scores),
    regions.scores,
    title('hw4-input', 1, S.input),
    h('p', { text: I.intro }),
    inputsBlock(),
    regions.status,
    title('hw4-trajectories', 1, S.trajectories),
    trajectoriesBlock(),
    title('hw4-averages', 1, S.averages),
    regions.averages,
    title('hw4-comparison', 1, S.comparison),
    regions.comparison,
    tryBesselBlock(),
    title('hw4-spread', 1, S.spread),
    paras(text.spread.intro),
    formulas(text.formulas.spread, text.spread.formulasTitle),
    paras(text.spread.afterFormulas),
    h(
      'div',
      { class: 'controls-block' },
      choices('spread-axis', text.spread.axisLabel, view.AXIS_MODES.map((m) => [m, text.spread.axisNames[m]]), state.spread.mode, (mode) => {
        state.spread.mode = mode;
        updateSpread();
      }),
      h('div', { class: 'slider-row' }, controls.spreadSlider.el, controls.spreadPlay),
    ),
    regions.spread,
    title('hw4-inference', 1, S.inference),
    paras(text.inference.intro),
    h('ul', { class: 'list' }, text.inference.list.map((item) => h('li', { text: item }))),
    paras(text.inference.afterList),
    h('div', { class: 'slider-row' }, controls.inferenceSlider.el),
    regions.inference,
    tryIntervalsBlock(),
  );
}

// --- 2.1 La distribuzione dei punteggi ------------------------------------------------------

function updateScores() {
  const S = text.scores;
  const F = text.fmt;
  const params = state.params;
  const law = hw.scoreLaw(params.dist, params.p);
  const s = computation.shown;
  const data = view.scoresChart(law, s, F.decimal);
  const simulated = Boolean(data.expected);
  const items = view.legends.scores(text, law.discrete, simulated);
  // la legenda cambia voci quando arriva la simulazione: si riparte con tutto visibile
  if (state.scoresSimulated !== simulated) keep('scores/hist').clear();
  state.scoresSimulated = simulated;
  fill(
    regions.scores,
    paras(S.intro(params.p)),
    choices('scores-law', S.chooseLabel, hw.DISTRIBUTIONS.map((d) => [d, text.distNames[d]]), params.dist, setDist),
    subtitle(S.tableTitle(params.p)),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact laws',
        [S.cols.law, S.cols.values, S.cols.mu, S.cols.variance, S.cols.skewness, S.cols.kurtosis, S.cols.mu4],
        view.lawRows(params.p).map((L) => ({
          class: L.dist === params.dist ? 'is-current' : null,
          cells: [{ text: text.distNames[L.dist], head: true }, { text: S.values[L.dist] }, { text: F.num(L.mu, 4) }, { text: F.num(L.variance, 4) }, { text: F.num(L.skewness, 4) }, { text: F.num(L.kurtosis, 4) }, { text: F.num(L.mu4, 3) }],
        })),
      ),
    ),
    paras(S.after),
    h('div', { class: 'charts' }, figure('scores/hist', S.chartTitle(text.distNames[params.dist], simulated), hw.drawHistogram, data, { tip: view.tips.scores(data, law.discrete, text.tips), items })),
    s && simulated && tests('sim', s),
  );
}

function setDist(dist) {
  const next = view.applyInputs(view.readInputs(state.fields), state.params, dist);
  if (next === state.params) return;
  state.params = next;
  updateScores();
  scheduleComputation();
  updateStatus();
}

// --- 2.2 I campi ----------------------------------------------------------------

const FIELDS = [
  ['p', 'pText', 'hw4-p', 'decimal'],
  ['n', 'nText', 'hw4-n', 'numeric'],
  ['m', 'mText', 'hw4-m', 'numeric'],
  ['seed', 'seedText', 'hw4-seed', 'numeric'],
];

function inputsBlock() {
  const I = text.input;
  const labels = { p: [I.pLabel, I.pHint], n: [I.nLabel, I.nHint], m: [I.mLabel, I.mHint], seed: [I.seedLabel, I.seedHint] };
  return h(
    'div',
    { class: 'params' },
    FIELDS.map(([key, name, id, mode]) => {
      const input = h('input', { id, type: 'text', inputmode: mode, ...PRIVATE_FIELD, maxlength: view.FIELD_LENGTH[key], 'aria-describedby': `${id}-help`, oninput: (e) => changeFields({ [name]: e.target.value.slice(0, view.FIELD_LENGTH[key]) }) });
      input.value = state.fields[name];
      const help = h('p', { id: `${id}-help`, class: 'note', text: labels[key][1] });
      controls.fields[key] = { input, help, hint: labels[key][1] };
      const extra = key === 'seed' ? h('button', { type: 'button', class: 'btn alt', text: I.randomSeed, onclick: () => changeFields({ seedText: String(hw.randomSeed()) }, true) }) : null;
      return h('div', { class: 'param' }, h('label', { for: id, text: labels[key][0] }), h('span', { class: 'param-row' }, input, extra), help);
    }),
  );
}

function changeFields(patch, fromButton = false) {
  Object.assign(state.fields, patch);
  if (fromButton) syncFields();
  updateInputs();
}

function syncFields() {
  for (const [key, name] of FIELDS) {
    const field = controls.fields[key];
    if (field && field.input.value !== state.fields[name]) field.input.value = state.fields[name];
  }
}

function restore() {
  state.fields = { ...view.DEFAULT_INPUTS };
  syncFields();
  const next = view.applyInputs(view.readInputs(state.fields), state.params, view.DEFAULT_PARAMS.dist);
  if (next !== state.params) {
    state.params = next;
    updateScores();
    scheduleComputation();
  }
  updateInputs();
}

function fieldError(r, key) {
  const I = text.input;
  if (r.ok) return null;
  if (r.error === 'range') return I.errors.range(...I.limits[key]);
  return I.errors[r.error](r.text);
}

/** A new simulation when the parameters settle. */
function scheduleComputation() {
  clearTimeout(settling);
  settling = setTimeout(() => {
    state.target = { ...state.params };
    startComputation();
    createAnimation();
    resetBessel();
    resetIntervals();
  }, 400);
}

/** The fields read again: errors, the last valid value of each, and a new simulation when they settle. */
function updateInputs() {
  const read = view.readInputs(state.fields);
  for (const [key] of FIELDS) {
    const field = controls.fields[key];
    const error = fieldError(read[key], key);
    field.input.setAttribute('aria-invalid', String(Boolean(error)));
    field.help.className = error ? 'field-error' : 'note';
    field.help.textContent = error || field.hint;
    if (error) field.help.setAttribute('role', 'alert');
    else field.help.removeAttribute('role');
  }
  const next = view.applyInputs(read, state.params);
  if (next !== state.params) {
    state.params = next;
    updateScores();
    scheduleComputation();
  }
  updateStatus();
}

/** Under the fields: the errors, the values in use, the simulation running or the time it took. */
function updateStatus() {
  const I = text.input;
  const read = view.readInputs(state.fields);
  const badge = view.inputBadge(state.params, I);
  const waiting = computation.running || view.paramsKey(state.params) !== view.paramsKey(state.target);
  const s = computation.shown;
  fill(
    regions.status,
    !view.allValid(read) && h('p', { class: 'stale', role: 'status', text: I.stale }),
    h('p', { class: badge.known ? 'badge-line is-task' : 'badge-line is-custom' }, h('span', { text: badge.text }), badge.restore && h('button', { type: 'button', class: 'btn alt', text: I.restore, onclick: restore })),
    waiting && s && h('p', { class: 'stale', role: 'status', text: I.pending }),
    computation.error && h('p', { class: 'note', text: text.ui.error(computation.error) }),
    s && !waiting && h('p', { class: 'note', role: 'status', text: I.run(s) }),
  );
}

// --- 2.3 Le traiettorie -----------------------------------------------------------

function trajectoriesBlock() {
  const T = text.trajectories;
  regions.trajectoriesIntro = h('div');
  regions.trajectories = h('div');
  const button = (label, action) => h('button', { type: 'button', class: 'btn alt', text: label, onclick: () => paths && paths.source[action]() });
  controls.play = h('button', { type: 'button', class: 'btn', 'data-control': 'paths-play', text: T.play, onclick: () => paths && paths.source[paths.source.status().playing ? 'pause' : 'play']() });
  const speed = h(
    'select',
    {
      onchange: (e) => {
        state.anim.speed = Number(e.target.value);
        if (paths) paths.source.setSpeed(view.ANIMATION.speeds[state.anim.speed]);
      },
    },
    T.speeds.map((name, i) => h('option', { value: i, text: name, selected: i === state.anim.speed })),
  );
  controls.caption = h('p', { class: 'caption', 'aria-live': 'polite' });
  return [
    regions.trajectoriesIntro,
    choices('paths-quantity', T.quantityLabel, hw.QUANTITIES.map((q) => [q, text.quantityNames[q]]), state.anim.quantity, (quantity) => {
      state.anim.quantity = quantity;
      if (!paths) return;
      paths.source.setQuantity(quantity);
      // another quantity has another range of values: the view goes back to the whole chart
      paths.chart.resetView();
    }),
    h('div', { class: 'controls' }, h('label', null, T.speedLabel, speed), h('span', { class: 'buttons' }, controls.play, button(T.step, 'step'), button(T.reset, 'reset'), button(T.end, 'toEnd'))),
    regions.trajectories,
    controls.caption,
    paras(T.after),
  ];
}

function updateCaption(st) {
  const T = text.trajectories;
  controls.caption.textContent = T.caption(st, text.quantityNames[st.quantity]);
  controls.caption.setAttribute('aria-live', st.playing ? 'off' : 'polite');
  let label = T.play;
  if (st.playing) label = T.pause;
  else if (st.k > 0 && !st.done) label = T.resume;
  controls.play.textContent = label;
}

/** The animation of the hackers of the last simulation started: other hackers, another canvas. */
function createAnimation() {
  if (!regions.trajectories.isConnected) return;
  const options = view.animationOptions(state.target);
  fill(regions.trajectoriesIntro, paras(text.trajectories.intro(options.shown, options.sample)));
  paths = source('trajectories/paths', {
    label: text.sections.trajectories,
    kind: 'anim',
    items: view.legends.trajectories(text),
    attrs: { role: 'img' },
    zoom: {},
    make: (canvas, common) => hw.createScoreAnimation(canvas, { ...options, ...common, quantity: state.anim.quantity, speed: view.ANIMATION.speeds[state.anim.speed], decimal: text.fmt.decimal, describe: view.tips.trajectory(text), onUpdate: updateCaption }),
  });
  fill(regions.trajectories, h('div', { class: 'figure' }, paths.stage), paths.legend);
}

// --- 2.4 e 2.5 Le medie e il confronto -------------------------------------------------------

const zCell = (z) => ({ text: text.fmt.num(z, 2), class: Math.abs(z) > 1.959963984540054 ? 'over' : null });

function updateAverages() {
  const A = text.averages;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.averages, paras(A.intro(null)), pending());
    return;
  }
  // i due grafici hanno una tabella sola: la media delle M_n, la media delle s_n² e le due versioni con n
  const averages = table(
    'compact averages',
    ['n', 'mean', 'meanZ', 'variance', 'varianceZ', 'biased', 'biasedTheory'].map((k) => A.cols[k]),
    view.averageRows(s).map((r) => ({ cells: [{ text: F.int(r.n), head: true }, { text: F.num(r.mean, 4) }, zCell(r.meanZ), { text: F.num(r.variance, 4) }, zCell(r.varianceZ), { text: F.num(r.biased, 4) }, { text: F.num(r.biasedTheory, 4) }] })),
    view.LINKED_TABLES.averages,
    [null, 'averages/means series:1', 'averages/means series:1', 'averages/variances series:1', 'averages/variances series:1', 'averages/variances series:3', 'averages/variances series:2'],
  );
  const legends = tieAll(averages, { 'averages/means': view.legends.means(text), 'averages/variances': view.legends.variances(text) });
  fill(
    regions.averages,
    paras(A.intro(s)),
    subtitle(A.tableTitle(s.m)),
    h('div', { class: 'scroll' }, averages),
    h(
      'div',
      { class: 'charts' },
      figure('averages/means', A.meansChart(s.m), hw.drawLineChart, view.meansChart(s, F.decimal), { wide: false, reveal: 160, tip: view.tips.means(s, text.tips), link: view.links.averages, ...legends['averages/means'] }),
      figure('averages/variances', A.variancesChart(s.m), hw.drawLineChart, view.variancesChart(s, F.decimal), { wide: false, reveal: 160, tip: view.tips.variances(s, text.tips), link: view.links.averages, ...legends['averages/variances'] }),
    ),
    paras(A.facts(s)),
    tests('averages', s),
  );
}

function updateComparison() {
  const C = text.comparison.paras(computation.shown);
  fill(regions.comparison, paras(C.before), formulas(text.formulas.unbiased, text.comparison.formulasTitle), paras(C.after));
}

// --- 2.6 La variabilita' al crescere di n ---------------------------------------------------------

function updateSpread() {
  const S = text.spread;
  const F = text.fmt;
  const s = computation.shown;
  controls.spreadPlay.textContent = players.spread.playing() ? S.pause : S.play;
  controls.spreadSlider.input.disabled = !s;
  if (!s) {
    controls.spreadSlider.set(0, 0, S.nLabel(0));
    fill(regions.spread, pending());
    return;
  }
  const g = players.spread.index();
  const pt = s.points[g];
  controls.spreadSlider.set(lastIndex(), g, S.nLabel(pt.n));
  const mean = view.spreadHistogram(s, g, 'mean', state.spread.mode, F.decimal);
  const variance = view.spreadHistogram(s, g, 'variance', state.spread.mode, F.decimal);
  const handles = { items: view.nHandle(s, g, text.ui.nHandle(pt.n)), onChange: (id, v) => players.spread.choose(view.nIndexAt(s, v)) };
  // another n or another axis: the same figures, changed in place (the zoom stays)
  if (sameFigures(spreadView, s)) {
    const { fig, histMean, histVariance } = spreadView;
    refresh(histMean, S.histMean(pt.n, s.m), mean, view.tips.histogram(mean, text.tips));
    histMean.kit.setNote(S.histNote(pt.meanStats, pt.theory, 'mean'));
    refresh(histVariance, S.histVariance(pt.n, s.m), variance, view.tips.histogram(variance, text.tips));
    histVariance.kit.setNote(S.histNote(pt.varStats, pt.theory, 'variance'));
    fig.kit.setHandles(handles);
    return;
  }
  // una legenda per i due istogrammi; le cinque curve del grafico sono cinque colonne della tabella
  const histMean = figure('spread/means', S.histMean(pt.n, s.m), hw.drawHistogram, mean, { wide: false, tip: view.tips.histogram(mean, text.tips), note: S.histNote(pt.meanStats, pt.theory, 'mean') });
  const histVariance = figure('spread/variances', S.histVariance(pt.n, s.m), hw.drawHistogram, variance, { wide: false, tip: view.tips.histogram(variance, text.tips), note: S.histNote(pt.varStats, pt.theory, 'variance') });
  const spread = table(
    'compact spread',
    ['n', 'varMean', 'varMeanTheory', 'varVariance', 'varVarianceTheory', 'normalVariance', 'skewMean'].map((k) => S.cols[k]),
    view.spreadRows(s).map((r) => ({ cells: [{ text: F.int(r.n), head: true }, { text: F.sig(r.varMean, 4) }, { text: F.sig(r.varMeanTheory, 4) }, { text: F.sig(r.varVariance, 4) }, { text: F.sig(r.varVarianceTheory, 4) }, { text: F.sig(r.normalVariance, 4) }, { text: `${F.num(r.skewMean, 3)} (${F.num(r.skewMeanTheory, 3)})` }] })),
    view.LINKED_TABLES.spread,
    [null, 'series:0', 'series:1', 'series:2', 'series:3', 'series:4', null],
  );
  const fig = figure('spread/chart', S.chartTitle, hw.drawLineChart, view.spreadChart(s, F.decimal), { tip: view.tips.spread(s, text.tips), link: view.links.spread, handles, ...tie('spread/chart', view.legends.spread(text), spread) });
  Object.assign(spreadView, { fig, data: s, page: regions.page, histMean, histVariance });
  fill(
    regions.spread,
    h('div', { class: 'charts' }, histMean, histVariance),
    shared('spread/histograms', view.legends.histograms(text), [histMean, histVariance]),
    h('div', { class: 'charts' }, fig),
    subtitle(S.tableTitle),
    h('div', { class: 'scroll' }, spread),
    paras(S.facts(s)),
    tests('spread', s),
  );
}

// --- 2.7 Statistica inferenziale ---------------------------------------------------------------------

function updateInference() {
  const I = text.inference;
  const F = text.fmt;
  const s = computation.shown;
  controls.inferenceSlider.input.disabled = !s;
  if (!s) {
    controls.inferenceSlider.set(0, 0, I.nLabel(0));
    fill(regions.inference, pending());
    return;
  }
  const last = lastIndex();
  const g = Math.min(state.inference.g === null ? last : state.inference.g, last);
  const pt = s.points[g];
  controls.inferenceSlider.set(last, g, I.nLabel(pt.n));
  const scatter = view.scatterData(s, g, F.decimal);
  const handles = {
    items: view.nHandle(s, g, text.ui.nHandle(pt.n)),
    onChange: (id, v) => {
      state.inference.g = view.nIndexAt(s, v);
      updateInference();
    },
  };
  // another n: the same figures, changed in place (the zoom stays)
  if (sameFigures(inferenceView, s)) {
    refresh(inferenceView.scatter, I.scatterTitle(pt.n, s.m), scatter, view.tips.scatter(scatter, text.tips));
    inferenceView.fig.kit.setHandles(handles);
    return;
  }
  // la copertura dei due intervalli e la correlazione degli hacker sono colonne della tabella
  const inference = table(
    'compact inference',
    ['n', 't', 'tQuantile', 'chi2', 'corr', 'corrTheory'].map((k) => I.cols[k]),
    view.inferenceRows(s).map((r) => ({ cells: [{ text: F.int(r.n), head: true }, { text: F.pct(r.t, 2) }, { text: F.num(r.tQuantile, 3) }, { text: F.pct(r.chi2, 2) }, { text: F.num(r.corr, 3) }, { text: F.num(r.corrTheory, 3) }] })),
    view.LINKED_TABLES.inference,
    [null, 'inference/coverage series:2', 'inference/coverage series:2', 'inference/coverage series:3', 'inference/scatter points', 'inference/scatter slope'],
  );
  const legends = tieAll(inference, { 'inference/coverage': view.legends.coverage(text), 'inference/scatter': view.legends.scatter(text) });
  const fig = figure('inference/coverage', I.coverageTitle, hw.drawLineChart, view.coverageChart(s, F.decimal), { wide: false, tip: view.tips.coverage(s, text.tips), link: view.links.inference, handles, ...legends['inference/coverage'] });
  const scatterFig = figure('inference/scatter', I.scatterTitle(pt.n, s.m), hw.drawScatter, scatter, { wide: false, tip: view.tips.scatter(scatter, text.tips), ...legends['inference/scatter'] });
  Object.assign(inferenceView, { fig, data: s, page: regions.page, scatter: scatterFig });
  fill(
    regions.inference,
    h('div', { class: 'charts' }, fig, scatterFig),
    subtitle(I.tableTitle),
    h('div', { class: 'scroll' }, inference),
    paras(I.facts(s)),
    tests('inference', s),
  );
}

// ---------------------------------------------------------------------------
// Gli esempi interattivi ("Prova")
// ---------------------------------------------------------------------------

// the charts of 2.6 and 2.7, kept while their slider, their player or their line moves
const spreadView = { fig: null, histMean: null, histVariance: null, data: null, page: null };
const inferenceView = { fig: null, scatter: null, data: null, page: null };
/** Whether the charts of a region can be changed in place: made for the same results, since the last drawing of the page. */
const sameFigures = (kept, results) => !!kept.fig && kept.data === results && kept.page === regions.page;

// --- 1.2 I dati da trascinare ---------------------------------------------------------

function tryDragBlock() {
  const D = text.tryDrag;
  const span = 10 * (view.DRAG.hi - view.DRAG.lo);
  regions.drag = h('div');
  const button = (label, action) => h('button', { type: 'button', class: 'btn alt', text: label, onclick: () => dragged && action(dragged.source) });
  controls.dragCaption = h('p', { class: 'caption line', 'aria-live': 'polite' });
  controls.dragSlider = emptySlider('hw4-drag-x', (v) => dragged && dragged.source.setValue(dragged.source.stats().k - 1, view.DRAG.lo + v / 10));
  controls.dragAdd = button(D.add, (data) => data.add(view.DRAG.lo + Math.round(Math.random() * span) / 10));
  controls.dragRemove = button(D.remove, (data) => data.removeLast());
  return h(
    'div',
    { class: 'try' },
    title('hw4-try-drag', 2, text.sections.tryDrag),
    paras(D.intro),
    h('div', { class: 'slider-row' }, controls.dragSlider.el, h('span', { class: 'buttons' }, controls.dragAdd, controls.dragRemove, button(D.reset, (data) => data.reset()))),
    regions.drag,
    controls.dragCaption,
    paras(D.after),
  );
}

function updateDrag(st) {
  const D = text.tryDrag;
  state.drag.values = st.values;
  controls.dragCaption.textContent = D.caption(st);
  controls.dragSlider.set(10 * (view.DRAG.hi - view.DRAG.lo), Math.round(10 * (st.x - view.DRAG.lo)), D.sliderLabel(st.k, text.fmt.sig(st.x, 3)));
  controls.dragAdd.disabled = st.k >= hw.DATA_MAX;
  controls.dragRemove.disabled = st.k <= 2;
}

/** The draggable data, again after every new drawing of the page (the data moved so far stay); the mouse and one finger move them, the rest of the zoom is for the line of the values. */
function createDrag() {
  if (!regions.drag.isConnected) return;
  dragged = source('tryDrag/data', {
    label: text.sections.tryDrag,
    kind: 'drag',
    items: view.legends.drag(text),
    attrs: { role: 'img' },
    zoom: { drag: false },
    make: (canvas, common) => hw.createWelfordDrag(canvas, { ...view.DRAG, ...common, initial: view.DRAG.values, values: state.drag.values || view.DRAG.values, decimal: text.fmt.decimal, onChange: updateDrag }),
  });
  fill(regions.drag, h('div', { class: 'figure' }, dragged.stage), dragged.legend);
}

// --- 1.5 Le cifre che si perdono -------------------------------------------------------

function tryDigitsBlock() {
  const D = text.tryDigits;
  regions.digits = h('div');
  controls.digitsSlider = emptySlider('hw4-digits-c', (e) => {
    state.digits.power = e;
    updateDigits();
  });
  return h(
    'div',
    { class: 'try' },
    title('hw4-try-digits', 2, text.sections.tryDigits),
    paras(D.intro),
    choices('digits-data', D.datasetLabel, view.DIGIT_DATASETS.map((d) => [d, D.datasets[d]]), state.digits.dataset, (d) => {
      state.digits.dataset = d;
      updateDigits();
    }),
    h('div', { class: 'slider-row' }, controls.digitsSlider.el),
    regions.digits,
  );
}

function updateDigits() {
  const D = text.tryDigits;
  const r = view.digitsReport(state.digits.power, state.digits.dataset);
  controls.digitsSlider.set(view.DIGIT_POWERS[1], state.digits.power, D.powerLabel(state.digits.power));
  const row = (name, ...value) => h('div', { class: 'digit-row' }, h('span', { class: 'digit-name', text: name }), ...value);
  fill(
    regions.digits,
    h('p', { class: 'note', text: D.exact(r.exact) }),
    h(
      'div',
      { class: 'digits' },
      r.rows.map((x) => row(D.rows[x.formula], h('span', { class: 'digit-value' }, x.parts.map((part) => h('span', { class: part.ok ? 'digit-ok' : 'digit-bad', text: part.text }))), h('span', { class: 'digit-note', text: `${D.right(x.right)}, ${D.error(x.error)}` }))),
    ),
    subtitle(D.sumsTitle),
    h(
      'div',
      { class: 'digits' },
      [r.sums.a, r.sums.b].map((num, i) => row(D.sumLabels[i], h('span', { class: 'digit-value' }, h('span', { class: 'digit-common', text: num.slice(0, r.sums.common) }), h('span', { class: 'digit-bad', text: num.slice(r.sums.common) }), h('span', { class: 'digit-common', text: r.sums.exponents[i] })))),
    ),
    h('p', { text: D.common(r.sums.commonDigits, r.sums.total) }),
  );
}

// --- 2.5 Bessel in diretta -----------------------------------------------------------------

function tryBesselBlock() {
  const B = text.tryBessel;
  regions.bessel = h('div');
  controls.besselSlider = emptySlider('hw4-bessel-n', (v) => {
    state.bessel.n = view.BESSEL_N[0] + v;
    resetBessel();
  });
  controls.besselPlay = h('button', { type: 'button', class: 'btn', 'data-control': 'bessel-play', text: B.play, onclick: players.bessel.toggle });
  controls.besselSteps = [
    [B.one, 1],
    [B.hundred, 100],
    [B.thousand, 1000],
  ].map(([label, count]) => h('button', { type: 'button', class: 'btn alt', text: label, onclick: () => advanceBessel(count) }));
  const reset = h('button', { type: 'button', class: 'btn alt', text: B.reset, onclick: resetBessel });
  const data = view.besselChart(view.besselStart(state.target, state.bessel.n), text.fmt.decimal);
  controls.besselFigure = figure('tryBessel/averages', B.chartTitle(state.bessel.n), hw.drawLineChart, data, { items: view.legends.bessel(text) });
  return h(
    'div',
    { class: 'try' },
    title('hw4-try-bessel', 2, text.sections.tryBessel),
    paras(B.intro),
    h('div', { class: 'slider-row' }, controls.besselSlider.el, h('span', { class: 'buttons' }, controls.besselPlay, controls.besselSteps, reset)),
    h('div', { class: 'charts' }, controls.besselFigure),
    regions.bessel,
  );
}

function resetBessel() {
  players.bessel.stop();
  state.bessel.run = view.besselStart(state.target, state.bessel.n);
  updateBessel();
}

function advanceBessel(count) {
  state.bessel.run = view.besselAdvance(state.bessel.run, count);
  updateBessel();
}

function updateBessel() {
  const B = text.tryBessel;
  const run = state.bessel.run;
  if (!run || !controls.besselFigure) return;
  const law = hw.scoreLaw(run.dist, run.p);
  const full = run.count >= view.BESSEL_MAX;
  controls.besselSlider.set(view.BESSEL_N[1] - view.BESSEL_N[0], run.n - view.BESSEL_N[0], B.nLabel(run.n));
  controls.besselPlay.textContent = players.bessel.playing() ? B.pause : B.play;
  controls.besselPlay.disabled = full;
  controls.besselSteps.forEach((b) => {
    b.disabled = full;
  });
  const data = view.besselChart(run, text.fmt.decimal);
  refresh(controls.besselFigure, B.chartTitle(run.n), data, view.tips.bessel(run, data, text.tips));
  fill(
    regions.bessel,
    h('p', { class: 'caption line', 'aria-live': players.bessel.playing() ? 'off' : 'polite', text: B.status(run, law) }),
    run.last && h('p', { class: 'note', text: B.last(run.last) }),
    full && h('p', { class: 'note', text: B.limit }),
  );
}

// --- 2.7 Cento intervalli di confidenza ------------------------------------------------

function tryIntervalsBlock() {
  const I = text.tryIntervals;
  const F = text.fmt;
  const S = state.intervals;
  regions.intervals = h('div');
  regions.intervalLaw = h('div');
  controls.intervalSlider = emptySlider('hw4-intervals-n', (g) => {
    S.g = g;
    resetIntervals();
  });
  controls.intervalButton = h('button', {
    type: 'button',
    class: 'btn',
    'data-control': 'intervals-new',
    text: I.newBatch,
    onclick: () => {
      S.batch += 1;
      updateIntervals();
    },
  });
  return h(
    'div',
    { class: 'try' },
    title('hw4-try-intervals', 2, text.sections.tryIntervals),
    paras(I.intro),
    choices('intervals-what', I.paramLabel, ['mean', 'variance'].map((v) => [v, I.params[v]]), S.param, (v) => {
      S.param = v;
      resetIntervals();
    }),
    choices('intervals-level', I.levelLabel, view.LEVELS.map((l) => [l, F.pct(l, 0)]), S.level, (v) => {
      S.level = v;
      resetIntervals();
    }),
    regions.intervalLaw,
    h('div', { class: 'slider-row' }, controls.intervalSlider.el, controls.intervalButton),
    regions.intervals,
  );
}

function resetIntervals() {
  state.intervals.batch = 0;
  state.intervals.misses = [];
  updateIntervals();
}

function updateIntervals() {
  const I = text.tryIntervals;
  const S = state.intervals;
  if (!regions.intervals) return;
  const dist = S.dist || state.target.dist;
  const n = view.INTERVAL_NS[S.g];
  fill(
    regions.intervalLaw,
    choices('intervals-law', I.lawLabel, hw.DISTRIBUTIONS.map((d) => [d, text.distNames[d]]), dist, (d) => {
      S.dist = d;
      resetIntervals();
    }),
  );
  controls.intervalSlider.set(view.INTERVAL_NS.length - 1, S.g, I.nLabel(n));
  controls.intervalButton.disabled = S.batch >= 99;
  const settings = { seed: state.target.seed, dist, p: state.target.p, n, level: S.level, param: S.param };
  const current = view.intervalBatch({ ...settings, batch: S.batch });
  for (let b = 0; b < S.batch; b++) if (S.misses[b] === undefined) S.misses[b] = view.intervalBatch({ ...settings, batch: b }).misses;
  S.misses[S.batch] = current.misses;
  let total = 0;
  for (let b = 0; b <= S.batch; b++) total += S.misses[b];
  const data = view.intervalChart(current, text.fmt.decimal);
  fill(
    regions.intervals,
    h(
      'div',
      { class: 'charts' },
      figure('tryIntervals/intervals', I.chartTitle(current, text.distNames[dist]), hw.drawIntervals, data, { tip: view.tips.intervals(current, text.tips), items: view.legends.intervals(text) }),
    ),
    h('p', { class: 'caption line', 'aria-live': 'polite', text: I.counts(current.misses, S.level, (S.batch + 1) * view.INTERVAL_SIZE, total) }),
  );
}

// ---------------------------------------------------------------------------
// 3, 4 e 5
// ---------------------------------------------------------------------------

function testsSection() {
  regions.tests = h('div');
  return h('section', { class: 'section' }, title('hw4-tests', 0, text.sections.tests), regions.tests);
}

function updateTests() {
  const T = text.tests;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.tests, pending());
    return;
  }
  const summary = view.testSummary(s);
  fill(
    regions.tests,
    h('p', { text: T.intro(s) }),
    table(
      'discussion summary-tests',
      [T.cols.subject, T.cols.hypothesis, T.cols.p, T.cols.verdict, T.cols.expected],
      summary.all.map((t) => {
        const rejected = t.result.verdict === 'reject';
        return {
          class: rejected ? 'is-rejected' : null,
          cells: [{ text: text.stats.groups[t.group], head: true }, { text: text.stats.labels[t.group][t.key] }, { text: F.pval(t.result.pValue) }, { text: text.stats.verdict[rejected ? 'reject' : 'notReject'] }, { text: text.stats.expected[t.expected] }],
        };
      }),
    ),
    paras(T.after(summary, s)),
  );
}

function historySection() {
  const H = text.history;
  return h(
    'section',
    { class: 'section' },
    title('hw4-history', 0, text.sections.history),
    h('p', { text: H.intro }),
    h('p', { class: 'legend' }, h('span', { class: 'legend-task', text: H.legend.task }), h('span', { class: 'legend-context', text: H.legend.context })),
    h(
      'ol',
      { class: 'timeline' },
      H.events.map((e) => h('li', { class: e.task ? 'is-task' : 'is-context' }, h('span', { class: 'year', text: e.year }), h('div', null, h('strong', { text: e.title }), h('p', { text: e.text })))),
    ),
    h('p', { text: H.after }),
  );
}

function conclusionSection() {
  regions.conclusion = h('div');
  return h('section', { class: 'section' }, title('hw4-conclusion', 0, text.sections.conclusion), regions.conclusion);
}

function updateConclusion() {
  fill(regions.conclusion, paras(text.conclusion(computation.shown)));
}

// ---------------------------------------------------------------------------
// La simulazione
// ---------------------------------------------------------------------------

const message = (error) => (error instanceof Error ? error.message : String(error));

/** A generator that stops early, returning null, once its token is cancelled. */
function* cancellable(steps, token) {
  let step = steps.next();
  while (!step.done) {
    if (token.cancelled) return null;
    yield;
    step = steps.next();
  }
  return step.value;
}

// gli ultimi risultati restano in memoria (ognuno pesa circa un megabyte)
function remember(key, value) {
  results.delete(key);
  results.set(key, value);
  while (results.size > 4) results.delete(results.keys().next().value);
}

/** Simulates the parameters of state.target; the one still running for other parameters stops at its next slice. */
function startComputation() {
  const params = state.target;
  const key = view.paramsKey(params);
  if (computation.running) computation.running.token.cancelled = true;
  computation.running = null;
  if (results.has(key)) {
    computation.shown = results.get(key);
    computation.error = null;
    updateResults();
    return;
  }
  const token = { cancelled: false };
  computation.running = { key, token };
  updateStatus();
  hw.runStepsAsync(() => cancellable(hw.exploreSteps(params), token)).then(
    (value) => {
      if (token.cancelled || value === null) return;
      remember(key, value);
      computation.running = null;
      computation.shown = value;
      computation.error = null;
      updateResults();
    },
    (error) => {
      if (token.cancelled) return;
      computation.running = null;
      computation.error = message(error);
      updateResults();
    },
  );
}

function updateResults() {
  updateStatus();
  updateScores();
  updateAverages();
  updateComparison();
  updateSpread();
  updateInference();
  updateTests();
  updateConclusion();
}

// ---------------------------------------------------------------------------
// Indice, lingua e avvio
// ---------------------------------------------------------------------------

const dialog = document.getElementById('index-dialog');
const FOLLOW_MS = 2500;

// Porta il titolo in cima e lo segue per un paio di secondi: se nel
// frattempo qualcosa sopra cambia altezza (una sezione che finisce di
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
  document.title = 'Homework #4 - Statistics';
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
  text = HW4_TEXTS[state.lang];
  Object.values(players).forEach((player) => player.stop());
  renderChrome();
  const app = document.getElementById('app');
  // the number of this drawing of the page: the charts of the one before are gone
  regions.page = (regions.page || 0) + 1;
  fill(app, assignmentSection(), part1Section(), part2Section(), testsSection(), historySection(), conclusionSection(), toTopButton());
  updateSteps();
  updateScores();
  updateInputs();
  updateVerify();
  updateResults();
  createAnimation();
  createDrag();
  updateDigits();
  if (!state.bessel.run || state.bessel.run.seed !== state.target.seed || state.bessel.run.dist !== state.target.dist || state.bessel.run.p !== state.target.p) resetBessel();
  else updateBessel();
  updateIntervals();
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
  // i colori dei grafici, delle legende e dell'animazione seguono il tema del sistema
  darkQuery.addEventListener('change', render);
  render();
  // le verifiche e la simulazione partono dopo il primo disegno della pagina
  setTimeout(() => {
    try {
      checkRows = hw.verifyAll();
    } catch (error) {
      checkRows = [{ group: 'functions', name: text.ui.error(message(error)), expected: '', actual: '', ok: false }];
    }
    updateVerify();
    startComputation();
  }, 50);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
})();
