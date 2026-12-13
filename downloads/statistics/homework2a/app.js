/*
 * Homework #2 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework2a.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-2a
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

// src/pages/statistics/hw2a/view.js
// Logica di presentazione dell'Homework #2, condivisa fra la pagina del sito
// (React) e il programma scaricabile (DOM puro): le sezioni, la lettura dei
// campi, le righe delle tabelle e i dati dei grafici. Tenerla qui impedisce
// che le due versioni dicano cose diverse sugli stessi numeri.
const hw = Homework2a;
const { reveal: revealChart } = kitReveal$;

/** The sections of the homework, in page order: ids for the anchors, keys for the titles. */
const SECTIONS = [
  { id: 'hw2a-assignment', key: 'assignment', level: 0 },
  { id: 'hw2a-scheme', key: 'scheme', level: 0 },
  { id: 'hw2a-input', key: 'input', level: 1 },
  { id: 'hw2a-keys', key: 'keys', level: 1 },
  { id: 'hw2a-encrypt', key: 'encrypt', level: 1 },
  { id: 'hw2a-decrypt', key: 'decrypt', level: 1 },
  { id: 'hw2a-roles', key: 'roles', level: 1 },
  { id: 'hw2a-verify', key: 'verify', level: 1 },
  { id: 'hw2a-caesar', key: 'caesar', level: 0 },
  { id: 'hw2a-caesar-cipher', key: 'caesarCipher', level: 1 },
  { id: 'hw2a-compare', key: 'compare', level: 1 },
  { id: 'hw2a-properties', key: 'properties', level: 1 },
  { id: 'hw2a-cryptanalysis', key: 'cryptanalysis', level: 0 },
  { id: 'hw2a-corpus', key: 'corpus', level: 1 },
  { id: 'hw2a-algorithm', key: 'algorithm', level: 1 },
  { id: 'hw2a-lengths', key: 'lengths', level: 1 },
  { id: 'hw2a-methods', key: 'methods', level: 1 },
  { id: 'hw2a-limits', key: 'limits', level: 1 },
  { id: 'hw2a-attack', key: 'attack', level: 0 },
  { id: 'hw2a-exhaustive', key: 'exhaustive', level: 1 },
  { id: 'hw2a-bsgs', key: 'bsgs', level: 1 },
  { id: 'hw2a-kangaroo', key: 'kangaroo', level: 1 },
  { id: 'hw2a-scaling', key: 'scaling', level: 1 },
  { id: 'hw2a-differences', key: 'differences', level: 1 },
  { id: 'hw2a-real', key: 'real', level: 1 },
  { id: 'hw2a-weaknesses', key: 'weaknesses', level: 1 },
  { id: 'hw2a-tests', key: 'tests', level: 0 },
  { id: 'hw2a-history', key: 'history', level: 0 },
  { id: 'hw2a-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index, with their titles in the chosen language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

// ---------------------------------------------------------------------------
// The fields: private key, message, shift
// ---------------------------------------------------------------------------

/** Longest texts the fields accept: the message is checked again in bytes. */
const KEY_MAX_LENGTH = 12;
const MESSAGE_MAX_LENGTH = hw.MESSAGE_MAX_BYTES;
const SHIFT_MAX_LENGTH = 3;

/** The values the page starts from, and returns to with "restore". */
const DEFAULT_INPUTS = Object.freeze({
  keyText: String(hw.DEFAULT_KEY),
  message: hw.DEFAULT_MESSAGE,
  shiftText: String(hw.DEFAULT_SHIFT),
});

/** The message typed by the user: not empty, and at most MESSAGE_MAX_BYTES bytes of UTF-8. */
function parseMessage(text) {
  if (text === '') return { ok: false, error: 'empty' };
  const bytes = hw.utf8(text).length;
  if (bytes > hw.MESSAGE_MAX_BYTES) return { ok: false, error: 'tooLong', bytes };
  return { ok: true, value: text, bytes };
}

/** The three fields, each read on its own: an error in one does not stop the sections that depend on the others. */
const readInputs = ({ keyText, message, shiftText }) => ({
  key: hw.parsePrivateKey(keyText),
  message: parseMessage(message),
  shift: hw.parseShift(shiftText),
});

/** Whether the fields hold the starting key and message, with the reproducible nonces. */
const isDefaultInput = (fields, nonces) => nonces === 'seeded' && fields.keyText.trim() === DEFAULT_INPUTS.keyText && fields.message === DEFAULT_INPUTS.message;

/** The line under the fields: the known values with their expected public key, and whether "restore" makes sense. */
function inputBadge(fields, nonces, I) {
  if (isDefaultInput(fields, nonces)) return { known: true, restore: fields.shiftText.trim() !== DEFAULT_INPUTS.shiftText, text: I.defaultBadge(hw.DEFAULT_PUBLIC_KEY) };
  return { known: false, restore: true, text: I.customBadge };
}

// ---------------------------------------------------------------------------
// 1. The toy scheme
// ---------------------------------------------------------------------------

/** Short form of a long hexadecimal string. */
const shortHex = (hex, keep = 8) => (hex.length > 2 * keep + 3 ? `${hex.slice(0, keep)}...${hex.slice(-keep)}` : hex);

const hex256 = (n) => n.toString(16).padStart(64, '0');

/** A byte as the tables show it: the character when it is printable ASCII, a middle dot otherwise. */
function charOf(byte) {
  if (byte === 32) return '␣';
  return byte > 32 && byte < 127 ? String.fromCharCode(byte) : '·';
}

/** The facts of section 1.2 about a key pair. */
function keyFacts(scheme) {
  const { k, K } = scheme;
  return {
    k: k.toString(),
    hex: `0x${k.toString(16)}`,
    bits: k.toString(2).length,
    binary: k.toString(2).padStart(hw.KEY_BITS, '0'),
    x: hex256(K.x),
    y: hex256(K.y),
    compressed: hw.pointHex(K),
    even: K.y % 2n === 0n,
    onCurve: hw.isOnSecp256k1(K),
    isDefault: k === hw.DEFAULT_KEY,
    matchesReference: hw.pointHex(K) === hw.DEFAULT_PUBLIC_KEY,
  };
}

/** One row per block of the ciphertext: position, byte, nonce and the two points. */
const blockRows = (blocks) =>
  blocks.map((b) => ({
    position: b.index + 1,
    byte: b.byte,
    char: charOf(b.byte),
    r: shortHex(hex256(b.r), 6),
    C1: shortHex(hw.pointHex(b.C1), 6),
    C2: shortHex(hw.pointHex(b.C2), 6),
  }));

/** The first block, step by step, for section 1.4: what the receiver computes. */
function firstBlock(blocks, decrypted) {
  if (!blocks.length) return null;
  const b = blocks[0];
  const d = decrypted.blocks[0];
  return {
    byte: b.byte,
    char: charOf(b.byte),
    C1: hw.pointHex(b.C1),
    C2: hw.pointHex(b.C2),
    S: hw.pointHex(d.S),
    M: hw.pointHex(d.M),
    decoded: d.byte,
    sameS: hw.pointsEqual(d.S, b.S),
  };
}

/** The size of the ciphertext: 66 bytes per byte of message. */
const ciphertextSize = (blocks) => ({ bytes: blocks.length, total: 66 * blocks.length });

/**
 * The line under the nonce buttons: the ciphertext of section 1.3 by its
 * size and SHA-256, so that a new draw shows next to the button that made
 * it, and whether k still decrypts it to the message.
 */
function cipherSummary(encryption, decryption, nonces, draw) {
  const bytes = hw.ciphertextBytes(encryption.blocks);
  return {
    mode: nonces,
    draw,
    total: bytes.length,
    digest: shortHex(hw.toHex(hw.sha256(bytes))),
    ok: decryption.ok && decryption.text === encryption.text,
  };
}

/** The rows of the checks of section 1.6, grouped. */
function checkGroups(rows) {
  const groups = [];
  for (const row of rows) {
    if (!groups.length || groups[groups.length - 1].group !== row.group) groups.push({ group: row.group, rows: [] });
    groups[groups.length - 1].rows.push(row);
  }
  return groups;
}

// ---------------------------------------------------------------------------
// 2. The Caesar cipher and the two ciphertexts
// ---------------------------------------------------------------------------

const UPPER = hw.ALPHABET.toUpperCase().split('');

/** The substitution table of a shift: the plain alphabet and the cipher alphabet. */
const substitution = (shift) => ({ plain: UPPER, cipher: UPPER.map((_, i) => UPPER[(i + shift) % 26]) });

/** The Caesar cipher on the message: ciphertext, decryption, and the most frequent letter with its image. */
function caesarFacts(message, shift) {
  const cipher = hw.caesar(message, shift);
  const decrypted = hw.caesarDecrypt(cipher, shift);
  const counts = hw.letterCounts(hw.letterIndices(message));
  const letters = counts.reduce((s, c) => s + c, 0);
  const top = counts.indexOf(Math.max(...counts));
  return {
    cipher,
    decrypted,
    ok: decrypted === message,
    letters,
    top: letters ? { letter: hw.ALPHABET[top], count: counts[top], image: hw.ALPHABET[(top + shift) % 26] } : null,
  };
}

/**
 * The letter counts of a text for a bar chart, with the counts expected
 * from the frequencies of the training chapters (L q) as the dashed
 * reference; for a Caesar ciphertext, `shift` says by how much.
 */
function letterChart(text, decimal = '.', shift = 0) {
  const counts = hw.letterCounts(hw.letterIndices(text));
  const L = counts.reduce((s, c) => s + c, 0);
  const english = hw.trainingFrequencies();
  return { values: counts, expected: english.map((q) => q * L), labels: UPPER, allLabels: true, decimal, letters: L, english, shift };
}

/** The table of section 2.3: entropy and index of coincidence of the plaintext and of the two ciphertexts. */
function cipherRows(s) {
  const c = s.ciphers;
  return [
    { key: 'plain', symbols: c.plain.letters, entropy: c.plain.entropy, max: Math.log2(26), ic: c.plain.ic, uniformIc: 1 / 26 },
    { key: 'caesar', symbols: c.plain.letters, entropy: c.caesar.entropy, max: Math.log2(26), ic: c.caesar.ic, uniformIc: 1 / 26 },
    { key: 'ec', symbols: c.ec.counts.reduce((a, b) => a + b, 0), entropy: c.ec.entropy, max: 8, ic: c.ec.ic, uniformIc: 1 / 256 },
  ];
}

/** The bytes of x(C1) and x(C2) of the toy ciphertext, against the uniform expectation. */
function ecBytesChart(s, decimal = '.') {
  const counts = s.ciphers.ec.counts;
  const N = counts.reduce((a, b) => a + b, 0);
  return { values: counts, expected: N / 256, labels: counts.map((_, i) => String(i)), decimal, total: N, pValue: s.ciphers.ec.uniform.pValue };
}

// ---------------------------------------------------------------------------
// 3. Statistical cryptanalysis
// ---------------------------------------------------------------------------

/** The role of every chapter of the corpus. */
function chapterRows(s) {
  const role = (n) => {
    if (hw.SPLIT.test.includes(n)) return 'test';
    return hw.SPLIT.validation.includes(n) ? 'validation' : 'fit';
  };
  return s.corpus.chapters.map((c) => ({ ...c, role: role(c.number) }));
}

/** The letter frequencies of the training chapters (bars) and of the test chapters (dashed). */
function corpusChart(s, decimal = '.') {
  const share = (counts) => {
    const N = counts.reduce((a, b) => a + b, 0);
    return counts.map((c) => c / N);
  };
  return { values: share(s.corpus.training.counts), expected: share(s.corpus.test.counts), labels: UPPER, allLabels: true, decimal };
}

/** One row per order of the language models: smoothing, cross-entropy on the test chapters, redundancy, unicity distance. */
const modelRows = (s) =>
  s.models.crossEntropy.map((h, i) => ({ order: i + 1, beta: s.models.betas[i], crossEntropy: h, redundancy: s.models.redundancy[i], unicity: s.models.unicity[i] }));

/** The candidate decryptions of the live attack, from the most to the least probable. */
function candidateRows(crack, limit = 5) {
  return crack.candidates
    .map((c) => ({ ...c, posterior: crack.posterior[c.shift] }))
    .sort((a, b) => b.posterior - a.posterior || b.logLikelihood - a.logLikelihood)
    .slice(0, limit);
}

/** The posterior of the 26 shifts, with the best one in another colour; `shift` is the one used. */
const posteriorChart = (crack, shift, decimal = '.') => ({
  values: crack.posterior,
  labels: Array.from({ length: 26 }, (_, s) => String(s)),
  allLabels: true,
  highlight: crack.key === null ? [] : [crack.key],
  max: 1,
  decimal,
  letters: crack.letters,
  key: crack.key,
  shift,
});

/** The check of the live attack: the letters decrypted with the best shift, and with the second best, against the English frequencies. */
function fitChecks(crack, models) {
  if (crack.key === null) return null;
  const second = candidateRows(crack, 2)[1];
  return {
    best: { shift: crack.key, test: hw.letterFit(crack.counts, crack.key, models) },
    second: second ? { shift: second.shift, test: hw.letterFit(crack.counts, second.shift, models) } : null,
  };
}

/** An animation that draws a line chart point by point, as the length or the key grows (chartkit/kitReveal.js); the bounds and the lines of the theory stay whole. */
const reveal = revealChart;

/** The ticks of the length axis, on a logarithmic scale. */
const LENGTH_TICKS = [1, 2, 5, 10, 20, 50, 100, 200];
const PERCENT_TICKS = [0, 0.25, 0.5, 0.75, 1];

/** Success of maximum likelihood by length: the rate, its 95% interval and Chernoff's lower bound. */
function successChart(s, decimal = '.') {
  const c = s.caesar;
  return {
    x: c.lengths,
    logX: true,
    series: [
      { values: c.rates.unigram, band: c.intervals.unigram },
      { values: c.bound, dashed: true, fixed: true },
    ],
    yMin: 0,
    yMax: 1,
    yTicks: PERCENT_TICKS,
    xTicks: LENGTH_TICKS,
    yFormat: (v) => `${Math.round(100 * v)}%`,
    decimal,
  };
}

/** Success of every method by length. */
function methodsChart(s, decimal = '.') {
  const c = s.caesar;
  return {
    x: c.lengths,
    logX: true,
    series: hw.METHODS.map((m) => ({ values: c.rates[m] })),
    yMin: 0,
    yMax: 1,
    yTicks: PERCENT_TICKS,
    xTicks: LENGTH_TICKS,
    yFormat: (v) => `${Math.round(100 * v)}%`,
    decimal,
  };
}

/** The success levels of the comparison table. */
const LEVELS = [0.5, 0.9, 0.99];

/** For every method, the shortest length tried that reaches each success level (null if none does). */
function thresholds(s) {
  const c = s.caesar;
  return hw.METHODS.map((m) => ({
    method: m,
    levels: LEVELS.map((level) => {
      const i = c.rates[m].findIndex((r) => r >= level);
      return i < 0 ? null : c.lengths[i];
    }),
  }));
}

/** The success rate of one method at one length (null if that length was not tried). */
function rateAt(s, method, length) {
  const i = s.caesar.lengths.indexOf(length);
  return i < 0 ? null : s.caesar.rates[method][i];
}

/** One row per length: trials, rate of every method, interval of maximum likelihood, bound. */
const lengthRows = (s) =>
  s.caesar.lengths.map((L, i) => ({
    length: L,
    trials: s.caesar.trials[i],
    rates: Object.fromEntries(hw.METHODS.map((m) => [m, s.caesar.rates[m][i]])),
    interval: s.caesar.intervals.unigram[i],
    bound: s.caesar.bound[i],
  }));

// ---------------------------------------------------------------------------
// 4. The attacks
// ---------------------------------------------------------------------------

/** Exhaustive search on the key of section 1: speed, and the time it would take to reach k and to cover the whole range. */
function exhaustiveSummary(result, key) {
  const rate = result.ms > 0 ? (1000 * result.ops) / result.ms : NaN;
  return {
    ...result,
    rate,
    toKey: Number(key) / rate,
    toAll: Number(hw.KEY_MAX) / rate,
  };
}

/** Baby-step giant-step on the key of section 1: k = i m + j, with the counts of steps. */
function bsgsSummary(result) {
  if (!result.found) return { ...result, m: result.baby, i: null, j: null };
  const m = result.baby;
  const i = result.giant - 1;
  return { ...result, m, i, j: result.key - i * m };
}

/** All the sizes of the scaling experiment, in order. */
const scalingBits = (sc) => [...new Set(Object.values(sc.rows).flatMap((rows) => rows.map((r) => r.bits)))].sort((a, b) => a - b);

/** The three attacks of the scaling experiment, in the order of the charts and the tables. */
const ATTACKS = ['exhaustive', 'bsgs', 'kangaroo'];

/** log2 of the mean operations by key size, measured (points) and as the theory's line with the fitted constant (dashed). */
function scalingChart(sc, decimal = '.') {
  const bits = scalingBits(sc);
  const measured = ATTACKS.map((m) => ({ values: bits.map((b) => {
    const row = sc.rows[m].find((r) => r.bits === b);
    return row ? Math.log2(row.mean) : null;
  }) }));
  const theory = ATTACKS.map((m, i) => ({ values: bits.map((b) => sc.fits[m].constant + sc.fits[m].exponent * b), dashed: true, colorIndex: i, fixed: true }));
  return {
    x: bits,
    logX: false,
    series: [...measured, ...theory],
    yMin: 0,
    yMax: 34,
    yTicks: [0, 8, 16, 24, 32],
    xTicks: [8, 16, 24, 32],
    yFormat: (v) => String(v),
    decimal,
    fits: sc.fits,
  };
}

/** The key sizes of the extrapolation table. */
const EXTRAPOLATION_BITS = [32, 64, 128, 256];

/** A fast machine, for the extrapolation: 10^12 group operations per second. */
const FAST_RATE = 1e12;

/**
 * The cost of every attack at larger key sizes, with the theory's exponent
 * and the fitted constant, as log2 of the group operations; the time of the
 * best attack at the speed measured here and at FAST_RATE; and the memory
 * of baby-step giant-step, in points.
 */
function extrapolationRows(sc) {
  return EXTRAPOLATION_BITS.map((bits) => {
    const log2 = Object.fromEntries(ATTACKS.map((m) => [m, sc.fits[m].constant + sc.fits[m].exponent * bits]));
    const best = Math.min(log2.bsgs, log2.kangaroo);
    return { bits, log2, best, here: 2 ** best / sc.rate, fast: 2 ** best / FAST_RATE, memory: bits / 2 };
  });
}

/** The flawed variant of section 4.7: the message with one nonce for every byte, and the attack that reads it without k. */
function reuseDemo(key, message) {
  const blocks = hw.toyScheme(key, { nonces: () => hw.REUSED_NONCE }).encrypt(message).blocks;
  return { blocks, attack: hw.nonceReuseAttack(blocks) };
}

/** The malleability of section 4.7: every C2 plus G, decrypted with k. */
const augustusDemo = (scheme, blocks) => scheme.decrypt(hw.shiftCiphertext(blocks, 1));

// ---------------------------------------------------------------------------
// 5. The hypothesis tests
// ---------------------------------------------------------------------------

/** The subjects of the tests, in page order. */
const TEST_GROUPS = ['corpus', 'caesar', 'ec', 'keys'];

/** What each test should say if everything works as explained: some rejections are the point. */
const EXPECTED_VERDICTS = Object.freeze({
  corpus: { homogeneity: 'either' },
  caesar: { uniform: 'reject', dependence: 'reject' },
  ec: { uniform: 'notReject', parity: 'notReject', independence: 'notReject' },
  keys: { small: 'notReject', full: 'notReject' },
});

/** Every hypothesis test of the exploration, by subject: [key, test]. The texts name each key. */
const statTests = hw.statisticalTests;

/** The tests as one list, with how many were rejected and how many as expected. */
function testSummary(s) {
  const all = TEST_GROUPS.flatMap((group) => statTests(s)[group].map(([key, result]) => ({ group, key, result, expected: EXPECTED_VERDICTS[group][key] })));
  return {
    all,
    count: all.length,
    rejected: all.filter((t) => t.result.verdict === 'reject').length,
    asExpected: all.filter((t) => t.expected === 'either' || t.expected === t.result.verdict).length,
  };
}

// ---------------------------------------------------------------------------
// Chart labels under the pointer
// ---------------------------------------------------------------------------

/**
 * What the label over each chart says for the bar or the point under the
 * pointer (attachPointerLabel), from the same data the chart draws. P
 * is the `tips` part of the texts.
 */
// ---------------------------------------------------------------------------
// Le legende dei grafici, per la pagina e per il programma scaricabile: ogni
// voce { label, color | paletteKey, dashed?, box?, parts } e' un pulsante che
// nasconde le sue parti del disegno (`hidden` dei dati di ogni grafico)
// ---------------------------------------------------------------------------

const seriesItem = (label, color, i, extra = {}) => ({ label, color, parts: [`series:${i}`], ...extra });

// a bar chart: the counts and the expected values (dashed)
const barItems = (labels) => [
  { label: labels[0], paletteKey: 'bars', box: true, parts: ['bars'] },
  { label: labels[1], paletteKey: 'reference', dashed: true, parts: ['expected'] },
];

const legends = {
  letters: (text) => barItems(text.legends.letters),
  cipher: (text) => barItems(text.legends.cipher),
  bytes: (text) => barItems(text.legends.bytes),
  corpus: (text) => barItems(text.legends.corpus),
  posterior: (text) => [
    { label: text.legends.posterior[0], paletteKey: 'bars', box: true, parts: ['bars'] },
    { label: text.legends.posterior[1], paletteKey: 'highlight', box: true, parts: ['highlight'] },
  ],
  success: (text) => [seriesItem(text.lengths.legend[0], 0, 0), seriesItem(text.lengths.legend[1], 1, 1, { dashed: true })],
  methods: (text) => hw.METHODS.map((m, i) => seriesItem(text.methodNames[m], i, i)),
  // every attack: its measured points and its fitted line
  scaling: (text) => ATTACKS.map((m, i) => ({ label: text.scaling.legend[i], color: i, parts: [`series:${i}`, `series:${ATTACKS.length + i}`] })),
};

/** Whether series i of a chart is on screen: the reader can hide it from the legend. */
const seriesOn = (hidden, i) => !hidden.includes(`series:${i}`);

/**
 * The labels under the pointer, one factory per chart: each returns
 * (hit, hidden) => text, where `hidden` lists the parts of the chart that
 * the reader turned off in the legend, and the label leaves them out.
 */
const tips = {
  letters: (data, P) => ({ from }, hidden = []) => P.letter(UPPER[from], data.values[from], hidden.includes('expected') ? null : data.expected[from]),
  ecBytes: (data, P) => ({ from, to }, hidden = []) => {
    const part = data.values.slice(from, to);
    const expected = hidden.includes('expected') ? null : data.expected;
    return to - from === 1 ? P.byte(from, data.values[from], expected) : P.bytes(from, to - 1, Math.min(...part), Math.max(...part), expected);
  },
  corpus: (data, P) => ({ from }, hidden = []) => P.frequency(UPPER[from], data.values[from], hidden.includes('expected') ? null : data.expected[from]),
  posterior: (crack, P) => ({ from }) => P.shift(from, crack.posterior[from], crack.candidates[from].text),
  success: (s, P) => ({ index }, hidden = []) =>
    P.success(s.caesar.lengths[index], s.caesar.trials[index], seriesOn(hidden, 0) ? s.caesar.rates.unigram[index] : null, s.caesar.intervals.unigram[index], seriesOn(hidden, 1) ? s.caesar.bound[index] : null),
  methods: (s, P) => ({ index }, hidden = []) => P.methods(s.caesar.lengths[index], hw.METHODS.map((m, i) => (seriesOn(hidden, i) ? s.caesar.rates[m][index] : null))),
  scaling: (sc, P) => ({ index }, hidden = []) => {
    const bits = scalingBits(sc)[index];
    return P.scaling(bits, ATTACKS.map((m, i) => {
      if (!seriesOn(hidden, i)) return null;
      const row = sc.rows[m].find((r) => r.bits === bits);
      return row ? row.mean : null;
    }));
  },
};

// ---------------------------------------------------------------------------
// Tables tied to a chart
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
const LINKED_TABLES = Object.freeze({ candidates: 'hw2a-candidates-table', lengths: 'hw2a-lengths-table' });

const tableById = (id) => () => document.getElementById(id);

/**
 * The links of the charts (chartkit/kitChart.js), { table, row, point }: the bar or
 * the point under the pointer marks its row of the table, and a row under
 * the pointer outlines its bar or point.
 */
const links = {
  // the 26 shifts against the best candidates (candidateRows): a shift without a row marks nothing
  candidates: (rows) => ({
    table: tableById(LINKED_TABLES.candidates),
    row: ({ from }) => rows.findIndex((r) => r.shift === from),
    point: (row) => (rows[row] ? rows[row].shift : -1),
  }),
  // one row per length, in the order of the chart
  lengths: Object.freeze({ table: tableById(LINKED_TABLES.lengths), row: ({ index }) => index, point: (row) => row }),
};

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
 * Runs drawing work a few milliseconds per frame: a page with many charts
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

return { SECTIONS, tocEntries, KEY_MAX_LENGTH, MESSAGE_MAX_LENGTH, SHIFT_MAX_LENGTH, DEFAULT_INPUTS, parseMessage, readInputs, isDefaultInput, inputBadge, shortHex, charOf, keyFacts, blockRows, firstBlock, ciphertextSize, cipherSummary, checkGroups, substitution, caesarFacts, letterChart, cipherRows, ecBytesChart, chapterRows, corpusChart, modelRows, candidateRows, posteriorChart, fitChecks, reveal, LENGTH_TICKS, successChart, methodsChart, LEVELS, thresholds, rateAt, lengthRows, exhaustiveSummary, bsgsSummary, scalingBits, ATTACKS, scalingChart, EXTRAPOLATION_BITS, FAST_RATE, extrapolationRows, reuseDemo, augustusDemo, TEST_GROUPS, EXPECTED_VERDICTS, statTests, testSummary, legends, tips, LINKED_TABLES, links, scheduleFrameJob };
})();

var guides$ = (function () {
'use strict';

// src/pages/statistics/hw2a/guides.js
// Le guide dei grafici dell'Homework #2, per chi non conosce la statistica ne'
// la crittografia: sotto ogni grafico la domanda a cui risponde, e in pochi
// passi la risposta, con parole di tutti i giorni e qualcosa da fare con le
// proprie mani. Le parole con cui si scrivono sono in chartkit/kitSteps.js,
// quello che si legge dai dati in chartkit/kitRead.js. Ogni guida porta il
// nome del suo grafico, 'sezione/grafico', lo stesso nella pagina e nel
// programma. Il messaggio e lo spostamento li sceglie chi legge, anche dentro
// la scheda: puo' essere una frase lunga, una parola, o niente lettere.
const hw = Homework2a;
const { FAST_RATE } = view$;
const { firstWhere, last, valueAt, valuesOf } = kitRead$;
const { HIGHEST_BAR, join } = kitRecipes$;
const { axis, find, guide, light, look, move, moved, pick, sketch, so } = kitSteps$;

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

const HOW_MANY_TIMES = ['quante volte', 'how many times'];
/** The axes of the charts by length. */
const BY_LENGTH = [axis('x', ['quante lettere ha il testo', 'how many letters it has']), axis('y', ['quante volte trova la chiave', 'how often it finds the key'])];

/** The index of E, the most used letter in English. */
const E = 4;
const top = (values) => values.indexOf(Math.max(...values));
const hasLetters = (c) => c.data.letters > 0;
/** So many times, so many letters, in words. */
const times = ({ F }, n) => (n === 1 ? ['1 volta', '1 time'] : [`${F.int(n)} volte`, `${F.int(n)} times`]);
const letters = ({ F }, n) => (n === 1 ? ['1 lettera', '1 letter'] : [`${F.int(n)} lettere`, `${F.int(n)} letters`]);

// ---------------------------------------------------------------------------
// 2.3 Le lettere del messaggio, quelle del cifrato, i byte sulla curva
// ---------------------------------------------------------------------------

/** From so many letters on, a message begins to look like its language. */
const A_SENTENCE = 40;
/** The most used letters of English, and how much of a text they make. */
const MOST_USED = 8;
const favourites = ({ data: { english } }) => english.map((q, i) => i).sort((a, b) => english[b] - english[a]).slice(0, MOST_USED);
const shareOf = (list, values) => list.reduce((s, i) => s + values[i], 0);
const fingerprint = guide(
  ['Una lingua ha un\'impronta digitale?', 'Does a language have a fingerprint?'],
  look(['Ogni barra conta una lettera del messaggio scritto nella sezione 1.1: più è alta, più volte compare.', 'Each bar counts one letter of the message written in section 1.1: the taller, the more often it appears.'], { x: ['le lettere dell\'alfabeto', 'the letters of the alphabet'], y: HOW_MANY_TIMES }),
  light('expected', ['I trattini dicono quante volte quella lettera compare di solito in un testo inglese lungo uguale. Vengono da un libro, Alice nel paese delle meraviglie.', 'The dashes say how often that letter usually appears in an English text just as long. They come from a book, Alice in Wonderland.'], { when: hasLetters }),
  find('max', {
    quiet: true,
    when: hasLetters,
    text: HIGHEST_BAR,
    after(c) {
      const { values, labels, english } = c.data;
      const i = c.found.index;
      const [n, all, usual] = [times(c, values[i]), letters(c, c.data.letters), c.F.hundred(english[i])];
      return [`La ${labels[i]} compare ${n[0]} su ${all[0]}: ${c.F.hundred(values[i] / c.data.letters)} su 100. In inglese di solito sono ${usual}.`, `${labels[i]} appears ${n[1]} in ${all[1]}: ${c.F.hundred(values[i] / c.data.letters)} out of 100. In English it is usually ${usual}.`];
    },
  }),
  move('message', (p, c, start) => p.message !== start.message && c.data.letters >= A_SENTENCE, [`Ora scrivete voi, in inglese, una frase di almeno ${A_SENTENCE} lettere: le barre vanno verso i trattini?`, `Now write your own sentence in English, at least ${A_SENTENCE} letters long: do the bars move towards the dashes?`], {
    after(c) {
      const list = favourites(c);
      const names = list.map((i) => c.data.labels[i]).join(' ');
      const [here, usual] = [shareOf(list, c.data.values) / c.data.letters, shareOf(list, c.data.english)].map(c.F.hundred);
      return [`Le otto lettere più usate in inglese sono ${names}: qui fanno ${here} lettere su 100, in un libro ${usual}.`, `The eight most used letters in English are ${names}: here they make ${here} letters out of 100, in a book ${usual}.`];
    },
  }),
  so(['Sì: quali lettere usa, e quanto spesso. In una frase si intravede, in una pagina è chiara. È da qui che comincia chi vuole leggere un messaggio segreto.', 'Yes: which letters it uses, and how often. In a sentence it can be glimpsed, in a page it is clear. This is where anyone who wants to read a secret message begins.']),
);

/** A shift, in words. */
const places = (s) => (s === 1 ? ['1 posto', '1 place'] : [`${s} posti`, `${s} places`]);
/** The letter of the message that became the one found in the ciphertext. */
const before = (c) => (c.found.index - c.data.shift + 26) % 26;
const shifted = guide(
  ['Spostare le lettere basta a nascondere un messaggio?', 'Is shifting the letters enough to hide a message?'],
  look((c) => join(c.data.shift === 0 ? ['Con spostamento 0 ogni lettera resta com\'è.', 'With shift 0 every letter stays as it is.'] : [`Ogni lettera è diventata quella ${places(c.data.shift)[0]} più avanti: la A è diventata ${c.data.labels[c.data.shift]}.`, `Every letter became the one ${places(c.data.shift)[1]} further on: A became ${c.data.labels[c.data.shift]}.`], ['Le barre contano le lettere del messaggio cifrato.', 'The bars count the letters of the encrypted message.'])(c), { x: ['le lettere del cifrato', 'the letters of the ciphertext'], y: HOW_MANY_TIMES }),
  find('max', {
    quiet: true,
    when: hasLetters,
    text: HIGHEST_BAR,
    after: (c) => (before(c) === E ? ['Nel messaggio era una E, la lettera più usata in inglese. Chi lo indovina sa già di quanti posti tornare indietro.', 'In the message it was an E, the most used letter in English. Whoever guesses that already knows how many places to go back.'] : [`Nel messaggio era una ${c.data.labels[before(c)]}, non la E come ci si aspetterebbe: una lettera sola può ingannare, la forma di tutte insieme no.`, `In the message it was ${c.data.labels[before(c)]}, not E as one would expect: a single letter can mislead, the shape of them all together does not.`]),
  }),
  move('shift', moved('shift'), ['Cambiate lo spostamento, e guardate la forma che fanno le barre.', 'Change the shift, and watch the shape the bars make.'], { after: ['La forma resta la stessa: scorre di lato, e quello che esce da una parte rientra dall\'altra.', 'The shape stays the same: it slides sideways, and what goes out on one side comes back in on the other.'] }),
  move('shift', (p) => p.shift === 0, ['Ora mettetevi nei panni di chi attacca: muovetelo finché le barre cadono sui trattini, che sono le lettere di un libro inglese.', 'Now put yourself in the shoes of an attacker: move it until the bars fall on the dashes, which are the letters of an English book.'], {
    when: (c) => c.data.letters >= A_SENTENCE,
    after: ['Ci siete: con 0 ogni lettera è tornata al suo posto, e il messaggio si legge.', 'There you are: with 0 every letter is back in its place, and the message can be read.'],
  }),
  so(['No: le barre cambiano posto, ma non forma, e gli spostamenti possibili sono solo 26. Chi conosce la lingua li prova tutti e ritrova il messaggio.', 'No: the bars change place but not shape, and there are only 26 possible shifts. Whoever knows the language tries them all and gets the message back.']),
);

const ALIKE = ['Ogni numero esce quasi lo stesso numero di volte, in qualunque lingua sia il messaggio: non c\'è una forma da riconoscere.', 'Every number comes up almost equally often, whatever the language of the message: there is no shape to recognise.'];
const scrambled = guide(
  ['Che aspetto ha un messaggio cifrato bene?', 'What does a well encrypted message look like?'],
  look(['Un brano inglese, cifrato con la curva ellittica, è diventato una fila di numeri da 0 a 255. Ogni barra conta quante volte è uscito un numero.', 'A piece of English, encrypted with the elliptic curve, became a string of numbers from 0 to 255. Each bar counts how often one number came up.'], { x: ['i 256 numeri possibili', 'the 256 possible numbers'], y: HOW_MANY_TIMES }),
  light('expected', ({ data, F }) => [`La linea tratteggiata è quello che farebbe un dado con 256 facce: ogni numero circa ${F.int(data.expected)} volte.`, `The dashed line is what a die with 256 faces would do: every number about ${F.int(data.expected)} times.`]),
  find('max', {
    quiet: true,
    text: ['Trovate il numero uscito più spesso, la barra più alta: passateci sopra, o toccatela.', 'Find the number that came up most often, the tallest bar: move over it, or tap it.'],
    after({ data, F, found }) {
      const n = F.int(data.values[found.index]);
      return [`È uscito ${n} volte. Con 256 numeri è normale: il caso, da solo, fa differenze così grandi ${F.often(data.pValue)}.`, `It came up ${n} times. With 256 numbers that is normal: chance alone makes differences this large ${F.often(data.pValue)}.`];
    },
  }),
  pick(['Da queste barre si può capire in che lingua era scritto il messaggio?', 'Can these bars tell in which language the message was written?'], [
    [['Sì, dalle barre più alte', 'Yes, from the tallest bars'], false, ALIKE],
    [['No', 'No'], true, ALIKE],
    [['Solo se il messaggio è lungo', 'Only if the message is long'], false, ALIKE],
  ]),
  so(['Sembra fatto a caso: barre quasi uguali, che non dicono niente del testo. Quando le lettere si spostano soltanto, invece, la forma della lingua resta lì da vedere.', 'It looks random: bars nearly all alike, which say nothing about the text. When letters are only shifted, instead, the shape of the language is there for all to see.']),
);

// ---------------------------------------------------------------------------
// 3. La crittanalisi: il corpus, la chiave, quante lettere servono, i metodi
// ---------------------------------------------------------------------------

/** Where the dashes are furthest from the bars, and how far that is. */
const furthest = ({ data: { values, expected } }) => {
  const apart = values.map((v, i) => Math.abs(v - expected[i]));
  return { index: top(apart), by: Math.max(...apart) };
};
const MOST_USED_IS = (c) => {
  const i = top(c.data.values);
  return [`In questo libro la più usata è la ${c.data.labels[i]}: ${c.F.hundred(c.data.values[i])} lettere su 100.`, `In this book the most used is ${c.data.labels[i]}: ${c.F.hundred(c.data.values[i])} letters out of 100.`];
};
const usedMost = (letter) => [[letter, letter], (c) => c.data.labels[top(c.data.values)] === letter, MOST_USED_IS];
const chapters = guide(
  ['Ogni capitolo di un libro usa le stesse lettere?', 'Does every chapter of a book use the same letters?'],
  pick(['Prima una scommessa: in inglese, qual è la lettera più usata?', 'First a guess: in English, which letter is used most?'], ['A', 'E', 'S', 'T'].map(usedMost), { hide: ['bars', 'expected'] }),
  look([`Le barre vengono dai primi ${hw.SPLIT.training.length} capitoli di Alice nel paese delle meraviglie: più una barra è alta, più quella lettera è usata.`, `The bars come from the first ${hw.SPLIT.training.length} chapters of Alice in Wonderland: the taller a bar, the more that letter is used.`], { x: ['le lettere dell\'alfabeto', 'the letters of the alphabet'], y: ['che parte del testo', 'how much of the text'] }),
  light('expected', [`I trattini sono gli altri ${hw.SPLIT.test.length} capitoli, contati a parte.`, `The dashes are the other ${hw.SPLIT.test.length} chapters, counted separately.`]),
  find((c) => ({ index: furthest(c).index }), {
    quiet: true,
    text: ['Quale lettera cambia di più da una parte all\'altra del libro? Cercate il trattino più lontano dalla cima della sua barra.', 'Which letter changes most from one part of the book to the other? Look for the dash furthest from the top of its bar.'],
    after(c) {
      const i = furthest(c).index;
      const [a, b] = [c.data.values[i], c.data.expected[i]].map(c.F.hundred);
      return [`La ${c.data.labels[i]}: ${a} su 100 nei primi capitoli, ${b} negli ultimi.`, `${c.data.labels[i]}: ${a} out of 100 in the first chapters, ${b} in the last ones.`];
    },
  }),
  so((c) => [`Quasi: anche la lettera che cambia di più cambia di ${c.F.hundred(furthest(c).by)} su 100. Per questo le lettere contate in un libro aiutano a riconoscere altri testi della stessa lingua.`, `Almost: even the letter that changes most changes by ${c.F.hundred(furthest(c).by)} out of 100. That is why the letters counted in one book help to recognise other texts in the same language.`]),
);

/** At most so many letters: a message too short for the method. */
const A_WORD = 5;
const guessed = (c) => c.data.key === c.data.shift;
const NO_LETTERS = ['Il messaggio non ha lettere: nessuno spostamento è più credibile degli altri.', 'The message has no letters: no shift is more believable than the others.'];
const keyless = guide(
  ['Come si trova una chiave senza conoscerla?', 'How can you find a key you do not know?'],
  look(['Chi attacca prova tutti i 26 spostamenti. Per ognuno si chiede: il testo che ne esce sembra inglese? La barra dice quanto quello spostamento è credibile.', 'The attacker tries all 26 shifts. For each one: does the text that comes out look like English? The bar says how believable that shift is.'], { x: ['i 26 spostamenti possibili', 'the 26 possible shifts'], y: ['quanto è credibile', 'how believable it is'] }),
  find('max', {
    quiet: true,
    when: (c) => c.data.key !== null,
    text: HIGHEST_BAR,
    after: (c) => (guessed(c) ? [`È ${c.data.key}, proprio lo spostamento usato per cifrare: trovato senza chiederlo a nessuno.`, `It is ${c.data.key}, the very shift used to encrypt: found without asking anybody.`] : [`È ${c.data.key}, ma per cifrare si è usato ${c.data.shift}: il messaggio è corto, o non somiglia abbastanza all'inglese.`, `It is ${c.data.key}, but the shift used to encrypt is ${c.data.shift}: the message is short, or not enough like English.`]),
  }),
  move('shift', moved('shift'), ['Cambiate lo spostamento con cui si cifra. Il metodo se ne accorge?', 'Change the shift used to encrypt. Does the method notice?'], {
    after(c) {
      if (c.data.key === null) return NO_LETTERS;
      return guessed(c) ? [`Sì: adesso la barra alta è su ${c.data.key}, lo spostamento nuovo.`, `Yes: the tall bar is now at ${c.data.key}, the new shift.`] : [`Si sposta, ma su ${c.data.key} invece che su ${c.data.shift}: con questo messaggio il metodo si confonde.`, `It moves, but to ${c.data.key} instead of ${c.data.shift}: with this message the method gets confused.`];
    },
  }),
  move('message', (p, c, start) => p.message !== start.message && c.data.letters > 0 && c.data.letters <= A_WORD, [`Ora scrivete un messaggio cortissimo: una parola inglese di ${A_WORD} lettere o meno.`, `Now write a very short message: an English word of ${A_WORD} letters or fewer.`], {
    when: (c) => c.data.letters > A_WORD,
    after(c) {
      const most = c.F.hundred(Math.max(...c.data.values));
      return guessed(c) ? [`Trova ancora la chiave, ma con meno certezza: ${most} su 100. Con un'altra parola potrebbe sbagliare.`, `It still finds the key, but with less certainty: ${most} out of 100. With another word it might be wrong.`] : [`Sbaglia: dice ${c.data.key}, ma quella vera è ${c.data.shift}. Con così poche lettere tante parole diverse sembrano inglesi.`, `It is wrong: it says ${c.data.key}, but the true one is ${c.data.shift}. With so few letters, many different words look like English.`];
    },
  }),
  so(['Provandole tutte, e tenendo quella che dà il testo più simile all\'inglese. Servono abbastanza lettere: con una parola sola vince spesso una chiave sbagliata.', 'By trying them all, and keeping the one whose text looks most like English. It takes enough letters: with a single word a wrong key often wins.']),
);

/** From here on the method is hardly ever wrong. */
const ALMOST_ALWAYS = 0.99;
const enough = (c) => firstWhere(c, 0, (v) => v >= ALMOST_ALWAYS);
/** How often the line i finds the key with so many letters, in words. */
const often = (c, i, n) => c.F.often(valueAt(c, i, n));
const howLong = guide(
  ['Quanto deve essere lungo un messaggio per tradirsi?', 'How long must a message be to give itself away?'],
  sketch('series:0', (c) => [`Si cifra un pezzo di libro, e si cerca la chiave contando le lettere. Con 1 lettera la si trova ${often(c, 0, 1)}. Più a destra ci sono più lettere: continuate voi la linea.`, `Encrypt a piece of a book, then look for the key by counting the letters. With 1 letter it is found ${often(c, 0, 1)}. Further right there are more letters: go on with the line yourself.`], {
    given: 0.2,
    hide: 'series:1',
    marks: BY_LENGTH,
    after: (c) => [`Sale in fretta. 10 lettere: ${often(c, 0, 10)}. 20 lettere: ${often(c, 0, 20)}.`, `It climbs fast. 10 letters: ${often(c, 0, 10)}. 20 letters: ${often(c, 0, 20)}.`],
  }),
  find((c) => ({ index: enough(c) }), {
    quiet: true,
    light: 'series:0',
    text: (c) => [`Da quante lettere in poi trova la chiave almeno ${c.F.hundred(ALMOST_ALWAYS)} volte su 100? Cercate il primo pallino che ci arriva.`, `From how many letters on does it find the key at least ${c.F.hundred(ALMOST_ALWAYS)} times out of 100? Look for the first dot that gets there.`],
    after: (c) => [`Da ${c.data.x[enough(c)]}: meno di una riga di testo.`, `From ${c.data.x[enough(c)]}: less than a line of text.`],
  }),
  light('series:1', ['Questa linea è una garanzia, calcolata senza provare niente: se le lettere fossero estratte a caso, il metodo non potrebbe andare peggio di così. Sui testi corti non promette niente.', 'This line is a guarantee, computed without trying anything: if the letters were drawn at random, the method could not do worse than this. On short texts it promises nothing.']),
  so((c) => [`Pochissimo: con ${c.data.x[enough(c)]} lettere, meno di una riga, la chiave si trova quasi sempre. Ogni lettera in più è un indizio, e gli indizi si sommano.`, `Not long at all: with ${c.data.x[enough(c)]} letters, less than a line, the key is almost always found. Every further letter is a clue, and clues add up.`]),
);

/** Three of the methods (hw.METHODS): the most frequent letter alone, all the letters, four letters in a row. */
const [ONE_LETTER, ALL_LETTERS, IN_A_ROW] = ['top', 'unigram', 'quadgram'].map((m) => hw.METHODS.indexOf(m));
const line = (i) => `series:${i}`;
const ONE_CLUE = (c) => [`Indovina ${c.F.often(last(valuesOf(c, ONE_LETTER)))}: a volte la lettera più usata è un'altra, come la T o la A.`, `It is right ${c.F.often(last(valuesOf(c, ONE_LETTER)))}: sometimes the most used letter is another one, such as T or A.`];
const rightBetween = (lo, hi) => (c) => {
  const p = last(valuesOf(c, ONE_LETTER));
  return p >= lo && p < hi;
};
const clues = guide(
  ['Basta sapere che la E è la lettera più usata?', 'Is it enough to know that E is the most used letter?'],
  pick((c) => [`Ogni linea è un modo di cercare la chiave. Manca il più semplice: dire che la lettera più usata nel cifrato è una E, e basta. Con ${last(c.data.x)} lettere quante volte indovina?`, `Each line is a way to look for the key. The simplest is missing: saying that the most used letter in the ciphertext is an E, and that is all. With ${last(c.data.x)} letters, how often is it right?`], [
    [['Quasi sempre', 'Almost always'], rightBetween(0.9, 2), ONE_CLUE],
    [['Circa 3 volte su 4', 'About 3 times out of 4'], rightBetween(0.5, 0.9), ONE_CLUE],
    [['Quasi mai', 'Hardly ever'], rightBetween(0, 0.5), ONE_CLUE],
  ], { hide: line(ONE_LETTER), marks: BY_LENGTH }),
  light([line(ONE_LETTER), line(ALL_LETTERS)], (c) => {
    const n = c.data.x[firstWhere(c, ALL_LETTERS, (v) => v >= 0.9)];
    return [`Eccolo, in basso. La linea alta invece conta tutte le lettere, non solo la più usata: con ${n} indovina già ${often(c, ALL_LETTERS, n)}.`, `Here it is, at the bottom. The high line counts all the letters instead, not only the most used: with ${n} it is already right ${often(c, ALL_LETTERS, n)}.`];
  }),
  light([line(ALL_LETTERS), line(IN_A_ROW)], (c) => [`Questa in più guarda l'ordine, quattro lettere alla volta: TION in inglese si vede spesso, NTOI no. Con ${A_WORD} lettere indovina ${often(c, IN_A_ROW, A_WORD)}; contandole soltanto, ${often(c, ALL_LETTERS, A_WORD)}.`, `The other one looks at the order too, four letters at a time: TION is common in English, NTOI is not. With ${A_WORD} letters it is right ${often(c, IN_A_ROW, A_WORD)}; just counting them, ${often(c, ALL_LETTERS, A_WORD)}.`]),
  so(['No: è un indizio solo, e spesso inganna. Chi conta tutte le lettere, e guarda in che ordine stanno, indovina con molto meno testo.', 'No: it is a single clue, and it often misleads. Whoever counts all the letters, and looks at their order, gets there with far less text.']),
);

// ---------------------------------------------------------------------------
// 4.4 Quanto costa rompere una chiave piu' lunga
// ---------------------------------------------------------------------------

/** The points and the line of an attack: trying every key, and the clever one that keeps a table. */
const [EVERY_KEY, CLEVER] = [0, 1].map((i) => [line(i), line(i + 3)]);
/** The operations an attack takes with a key of so many bits, from its line. */
const work = ({ data: { fits } }, attack, bits) => 2 ** (fits[attack].constant + fits[attack].exponent * bits);
/** The bits of a real key, and the age of the universe in seconds. */
const A_REAL_KEY = 256;
const UNIVERSE = 13.8e9 * 365.25 * 86400;
const ages = (c) => work(c, 'bsgs', A_REAL_KEY) / FAST_RATE / UNIVERSE;
const FOREVER = (c) => {
  const doublings = (A_REAL_KEY - last(c.data.x)) / 2;
  return [`Da ${last(c.data.x)} a ${A_REAL_KEY} bit il suo lavoro raddoppia ${doublings} volte: ci vorrebbero più di ${c.F.about(Math.floor(ages(c) / 1e8) / 10)} miliardi di volte l'età dell'universo.`, `From ${last(c.data.x)} to ${A_REAL_KEY} bits its work doubles ${doublings} times: it would take more than ${c.F.about(Math.floor(ages(c) / 1e8) / 10)} billion times the age of the universe.`];
};
const longer = guide(
  ['Quanto è più difficile rompere una chiave più lunga?', 'How much harder is a longer key to break?'],
  look((c) => {
    const [a, b] = c.data.yTicks;
    return [`Più a destra, chiavi più lunghe; più in alto, più tentativi per trovarle. Ogni riga della griglia vale ${2 ** (b - a)} volte quella sotto.`, `Further right, longer keys; further up, more tries to find them. Every line of the grid is worth ${2 ** (b - a)} times the one below.`];
  }, { x: ['quanto è lunga la chiave, in bit', 'how long the key is, in bits'], y: ['quanti tentativi', 'how many tries'] }),
  light(EVERY_KEY, ['Questo è chi prova tutte le chiavi, una per una. A ogni bit in più il lavoro raddoppia: con 10 bit in più è circa mille volte tanto.', 'This is whoever tries all the keys, one by one. With every further bit the work doubles: with 10 more bits it is about a thousand times as much.']),
  find('last', {
    part: line(1),
    light: CLEVER,
    quiet: true,
    text: (c) => [`Un metodo più furbo si prepara prima una tabella di appunti. Trovate il suo ultimo pallino, con una chiave di ${last(c.data.x)} bit.`, `A cleverer method first prepares a table of notes. Find its last dot, with a key of ${last(c.data.x)} bits.`],
    after(c) {
      const bits = last(c.data.x);
      const [few, many] = [c.F.about(2 ** last(valuesOf(c, 1))), c.F.about(work(c, 'exhaustive', bits) / 1e9)];
      return [`Gli bastano circa ${few} tentativi. Provandole tutte ne servirebbero circa ${many} miliardi.`, `About ${few} tries are enough for it. Trying them all would take about ${many} billion.`];
    },
  }),
  pick([`E una chiave vera, di ${A_REAL_KEY} bit? Quanto ci mette il metodo furbo, con mille miliardi di tentativi al secondo?`, `And a real key, of ${A_REAL_KEY} bits? How long does the clever method take, with a trillion tries a second?`], [
    [['Qualche giorno', 'A few days'], false, FOREVER],
    [['Qualche secolo', 'A few centuries'], false, FOREVER],
    [['Più dell\'età dell\'universo', 'Longer than the age of the universe'], (c) => ages(c) > 1, FOREVER],
  ]),
  so((c) => [`A provarle tutte, ogni bit in più raddoppia il lavoro; al metodo furbo ne servono due. A ${last(c.data.x)} bit è questione di un attimo, a ${A_REAL_KEY} non basta l'età dell'universo.`, `Trying them all, every further bit doubles the work; the clever method needs two. At ${last(c.data.x)} bits it is a matter of a moment, at ${A_REAL_KEY} the age of the universe is not enough.`]),
);

/** The guide of each chart, by its name. */
const GUIDES = Object.freeze({
  'properties/letters': fingerprint,
  'properties/cipher': shifted,
  'properties/bytes': scrambled,
  'corpus/letters': chapters,
  'algorithm/posterior': keyless,
  'lengths/success': howLong,
  'methods/success': clues,
  'scaling/cost': longer,
});

return { GUIDES };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw2a/texts.js
// I testi dell'Homework #2 in italiano e in inglese. Li usano sia la pagina
// del sito sia il programma scaricabile, cosi' le due versioni dicono le
// stesse cose con le stesse parole. Ogni numero arriva dagli argomenti (lo
// schema calcolato, i risultati degli esperimenti) o dalle costanti della
// libreria: nessuna frase contiene un risultato scritto a mano.
const { DEFAULT_SHIFT, EXHAUSTIVE_LIMIT, EXPLORE_SEED, KEY_BITS, KEY_MAX, LENGTHS, MESSAGE_MAX_BYTES, SAMPLES, SIGNIFICANCE, SPLIT } = Homework2a;
const { FAST_RATE, rateAt, thresholds } = view$;

/**
 * Number formatting of one language: decimal and thousands separators, the
 * "not available" marker and the names of the units of time.
 */
function formatters(decimal, thousands, na, units, times) {
  const local = (s) => (decimal === '.' ? s : s.replace('.', decimal));
  const missing = (v) => v === null || v === undefined || Number.isNaN(v);
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  const sci = (v, digits = 1) => {
    if (missing(v)) return na;
    if (v === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(v)));
    let m = v / 10 ** e;
    let exp = e;
    if (Number(m.toFixed(digits)) >= 10) {
      m /= 10;
      exp += 1;
    }
    return `${local(m.toFixed(digits))} ${times} 10^${exp}`;
  };
  return {
    na,
    decimal,
    int: (v) => (missing(v) ? na : `${v < 0 ? '-' : ''}${group(String(Math.round(Math.abs(Number(v)))))}`),
    big: (v) => group(String(v)),
    num: (v, digits = 3) => (missing(v) ? na : local((Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits))),
    pval: (v) => (missing(v) ? na : v === 0 ? `< ${local('1e-300')}` : v < 0.001 ? local(v.toExponential(1)) : local(v.toFixed(3))),
    pct: (v, digits = 1) => (missing(v) ? na : `${local((100 * v).toFixed(digits))}%`),
    // a probability with four decimals, or a bound when it is smaller than that
    prob: (v) => (missing(v) ? na : v < 1e-4 ? `< ${local('0.0001')}` : local(v.toFixed(4))),
    sci,
    pow2: (e, digits = 1) => (missing(e) ? na : `2^${local(e.toFixed(digits))}`),
    ms: (v) => (missing(v) ? na : v >= 1000 ? `${local((v / 1000).toFixed(2))} s` : `${Math.max(1, Math.round(v))} ms`),
    // a duration in seconds, in the largest unit that keeps it readable
    duration: (s) => {
      if (missing(s) || !Number.isFinite(s)) return na;
      const scale = [[units.years, 365.25 * 86400], [units.days, 86400], [units.hours, 3600], [units.minutes, 60], [units.seconds, 1]];
      for (const [name, size] of scale) {
        if (s >= size) {
          const v = s / size;
          return v >= 1e6 ? `${sci(v)} ${name}` : `${local(v.toFixed(1))} ${name}`;
        }
      }
      return `${Math.max(1, Math.round(s * 1000))} ms`;
    },
  };
}

/**
 * The assignment as the professor wrote it, block by block. The only
 * change is the long dash after the title, written "-" as everywhere on
 * this site.
 */
const originalAssignment = () => [
  { type: 'title', text: 'Homework 2' },
  {
    type: 'p',
    text: 'Using the toy cryptographic scheme based on the secp256k1 elliptic curve developed in Part 1 of the previous homework, encrypt and decrypt a simple message. Describe the main steps of the algorithm and the role of the keys.',
  },
  { type: 'p', text: 'The Caesar Cipher: Implement the Caesar cipher to encrypt and decrypt the same message.' },
  { type: 'p', text: 'Discuss the similarities and differences between the two schemes, focusing on their encryption and decryption procedures, key spaces, and statistical properties.' },
  {
    type: 'p',
    text: 'Statistical Cryptanalysis of the Caesar Cipher: Given a sufficiently large corpus of text in a known language, design and implement a simple algorithm to recover the key of the Caesar cipher by exploiting the statistical distribution of letters.',
  },
  { type: 'p', text: 'Test the algorithm on ciphertexts of different lengths and discuss its effectiveness and limitations.' },
  { type: 'p', text: 'Optional: Compare alternative approaches, such as exhaustive key search, letter-frequency analysis, and n-gram scoring.' },
  {
    type: 'p',
    text: 'The toy scheme developed in Part 1 uses the secp256k1 elliptic curve but restricts the private key to a small range to make experiments computationally feasible. Design and implement a simple attack to recover the private key, or otherwise decrypt the message, exploiting this restricted key space. Discuss the differences between this attack and the statistical attack against the Caesar cipher. Explain why the same approach would not necessarily be feasible against a properly configured ECC scheme using a sufficiently large private-key space. Optional: Discuss alternative attacks and explain which weaknesses arise from the restricted key space and which, if any, could arise from the design of the toy scheme itself.',
  },
];

const chapterRange = (list) => `${list[0]}-${list[list.length - 1]}`;

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const IT = formatters(',', '.', 'n/d', { years: 'anni', days: 'giorni', hours: 'ore', minutes: 'minuti', seconds: 'secondi' }, '×');

/** The line of numbers under a hypothesis test, whatever its kind. */
function testLineIt(t) {
  const F = IT;
  switch (t.kind) {
    case 'chi2':
      return t.classes === undefined
        ? `Σz² = ${F.num(t.chi2, 1)}, χ² con ${t.df} gradi di libertà, p = ${F.pval(t.pValue)}`
        : `χ² = ${F.num(t.chi2, 1)} su ${t.classes} classi (${t.df} gradi di libertà), p = ${F.pval(t.pValue)}`;
    case 'binomial':
      return `${F.int(t.successes)} su ${F.int(t.trials)} = ${F.pct(t.rate, 2)} (atteso ${F.pct(t.expectedRate, 2)}), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'independence':
      return `χ² = ${F.num(t.chi2, 1)} su una tabella ${t.rows} × ${t.cols} (${t.df} gradi di libertà, attesa minima ${F.num(t.minExpected, 1)}), V di Cramér = ${F.num(t.cramerV, 3)}, p = ${F.pval(t.pValue)}`;
    default:
      return `p = ${F.pval(t.pValue)}`;
  }
}

const methodNamesIt = {
  top: 'Lettera più frequente',
  chi2: 'χ² di Pearson',
  unigram: 'Massima verosimiglianza',
  bigram: 'Bigrammi',
  quadgram: 'Quadrigrammi',
  dictionary: 'Ricerca esaustiva con dizionario',
};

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
    scheme: '1. TASK: lo schema giocattolo su secp256k1, cifrare e decifrare',
    input: '1.1 Chiave privata, messaggio e nonce',
    keys: '1.2 Generazione delle chiavi',
    encrypt: '1.3 Cifratura',
    decrypt: '1.4 Decifratura',
    roles: '1.5 Il ruolo delle chiavi',
    verify: '1.6 Verifiche',
    caesar: '2. Il cifrario di Cesare e il confronto fra i due schemi',
    caesarCipher: '2.1 Cifrare e decifrare lo stesso messaggio',
    compare: '2.2 Procedure e spazi delle chiavi',
    properties: '2.3 Le proprietà statistiche dei due cifrati',
    cryptanalysis: '3. Crittanalisi statistica del cifrario di Cesare',
    corpus: '3.1 Il corpus e i modelli della lingua',
    algorithm: '3.2 L’algoritmo: massima verosimiglianza',
    lengths: '3.3 Testi cifrati di lunghezza diversa',
    methods: '3.4 Ricerca esaustiva, frequenze e n-grammi a confronto',
    limits: '3.5 Efficacia e limiti',
    attack: '4. L’attacco allo schema giocattolo',
    exhaustive: '4.1 La ricerca esaustiva',
    bsgs: '4.2 Baby-step giant-step',
    kangaroo: '4.3 Il metodo del canguro di Pollard',
    scaling: '4.4 Il costo al crescere della chiave',
    differences: '4.5 Due attacchi a confronto',
    real: '4.6 Perché non funziona contro ECC ben configurato',
    weaknesses: '4.7 Altri attacchi: spazio delle chiavi o progetto?',
    tests: '5. Riepilogo dei test statistici',
    history: '6. Contesto storico',
    conclusion: '7. Conclusioni',
  },
  assignment: {
    intro: [
      'La consegna ha tre parti. La prima chiede di cifrare e decifrare un messaggio con lo schema giocattolo basato su secp256k1 dell’homework precedente, descrivendo i passaggi dell’algoritmo e il ruolo delle chiavi; poi di cifrare lo stesso messaggio con il cifrario di Cesare e di confrontare i due schemi: procedure di cifratura e decifratura, spazi delle chiavi, proprietà statistiche. La seconda chiede di rompere il cifrario di Cesare con la statistica: dato un corpus abbastanza grande in una lingua nota, un algoritmo che ritrovi la chiave dalla distribuzione delle lettere, provato su testi di lunghezza diversa e, facoltativamente, confrontato con la ricerca esaustiva, l’analisi delle frequenze e i punteggi a n-grammi. La terza chiede di rompere lo schema giocattolo sfruttando lo spazio ridotto delle chiavi private, di confrontare questo attacco con quello statistico, di spiegare perché non funzionerebbe contro una crittografia su curva ellittica ben configurata e, facoltativamente, di distinguere le debolezze dovute allo spazio ridotto da quelle del progetto dello schema.',
      `Lo schema "della parte 1" va precisato. L’esercizio 1 dell’Homework #1 calcolava K = kG su curve giocattolo (y² = x³ + 7 su F_17, come chiedevano i parametri della consegna, e su campi primi un po’ più grandi); l’esercizio 2 usava secp256k1 con chiavi di 256 bit, senza cifrare nulla. Lo schema che questa consegna presuppone sta in mezzo: la curva vera, secp256k1, con la chiave privata ristretta a un intervallo piccolo, qui gli interi da 1 a 2^${KEY_BITS} - 1; e per cifrare il metodo standard per una coppia di chiavi K = kG, ElGamal su curva ellittica. La sezione 1 lo definisce e lo usa.`,
      'La pagina segue l’ordine della consegna: la sezione 1 cifra e decifra con lo schema giocattolo, la 2 con il cifrario di Cesare e confronta i due cifrati, la 3 rompe il cifrario di Cesare con la statistica di un corpus inglese, la 4 rompe lo schema giocattolo con tre algoritmi per il logaritmo discreto e discute perché lo stesso attacco non basta contro una chiave vera. La 5 riassume i test statistici, la 6 colloca le idee nel tempo e la 7 trae le conclusioni. Tutti i numeri sono calcolati nel browser, e il programma scaricabile stampa gli stessi. I grafici si muovono: si ingrandiscono (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera), le barre anche a gruppi, e le curve che seguono la lunghezza del messaggio o della chiave si disegnano punto per punto.',
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Com’è stato assegnato, in inglese.',
  },
  scheme: {
    intro: [
      'Lo schema è ElGamal su curva ellittica, proposto da Koblitz nel 1987 a partire dallo schema di ElGamal del 1985, sulla curva secp256k1 di Bitcoin ed Ethereum. Il ricevente sceglie una chiave privata k e pubblica K = kG. Per cifrare, il mittente trasforma ogni byte del messaggio in un punto M = bG, estrae un numero casuale r (il nonce) e invia la coppia C1 = rG, C2 = M + rK. Il ricevente calcola kC1 = k·rG = r·kG = rK, lo sottrae da C2 e ritrova M, e da M il byte. Chi non conosce né r né k vede due punti che, per quanto se ne sa, sono indistinguibili da punti casuali.',
      `Rispetto a uno schema reale ci sono due semplificazioni, entrambe volute. La chiave privata ha al più ${KEY_BITS} bit invece di 256: è la restrizione della consegna, che la sezione 4 sfrutta. E ogni byte è cifrato da solo, con un nonce suo: costa 66 byte di cifrato per ogni byte di messaggio, ma rende diretto il confronto con il cifrario di Cesare, che lavora una lettera alla volta.`,
    ],
    formulasTitle: 'Lo schema in tre passi',
    formulas: [
      `Generazione delle chiavi   k scelto a caso in [1, 2^${KEY_BITS} - 1]; K = kG`,
      'Cifratura del byte b       M = bG; r nuovo in [1, n - 1];',
      '                           C1 = rG, S = rK, C2 = M + S',
      'Decifratura                S = kC1 (= rK); M = C2 - S; b tale che bG = M',
    ].join('\n'),
    stale: 'Valori dell’ultimo input valido: i campi in 1.1 contengono un errore.',
  },
  input: {
    intro: 'La chiave privata iniziale è stata estratta una volta per tutte con un generatore crittografico; il messaggio è la frase con cui Svetonio descrive il cifrario di Cesare (Vita di Cesare, 56, nella traduzione inglese di J. C. Rolfe del 1914). Chiunque apra la pagina vede gli stessi valori, e node homework2a.js stampa gli stessi numeri. Chiave e messaggio si possono cambiare, e tutte le sezioni seguono, attacchi compresi.',
    keyLabel: `Chiave privata k (da 1 a ${IT.big(KEY_MAX)})`,
    keyHint: `Un intero di al più ${KEY_BITS} bit, in cifre decimali. Con una chiave piccola, per esempio 1000, anche la ricerca esaustiva della sezione 4.1 la trova.`,
    randomKey: 'Chiave casuale',
    keyError: {
      empty: 'Scrivi una chiave.',
      notInteger: (t) => `"${t}" non è un intero scritto in cifre decimali.`,
      range: `La chiave va da 1 a ${IT.big(KEY_MAX)} = 2^${KEY_BITS} - 1.`,
    },
    messageLabel: `Messaggio (al più ${MESSAGE_MAX_BYTES} byte in UTF-8)`,
    messageHint: (bytes) => `${bytes} byte su ${MESSAGE_MAX_BYTES}: ogni byte diventa un blocco del cifrato. Le lettere accentate occupano due byte.`,
    messageError: {
      empty: 'Scrivi un messaggio.',
      tooLong: (bytes) => `Il messaggio occupa ${bytes} byte in UTF-8: al più ${MESSAGE_MAX_BYTES}.`,
    },
    noncesLabel: 'Nonce',
    nonces: { seeded: 'Riproducibili', random: 'Casuali' },
    reroll: 'Nuovi nonce casuali',
    noncesHint: 'I nonce riproducibili vengono da SHA-256 di un seme fisso, così la pagina e il terminale mostrano lo stesso cifrato; per lo stesso motivo chiunque può ricalcolarli, ed è una delle debolezze della sezione 4.7. I nonce casuali vengono dal generatore crittografico del browser: il cifrato cambia a ogni estrazione, il messaggio decifrato no.',
    cipherNow: ({ mode, draw, total, digest, ok }) =>
      mode === 'random'
        ? `Estrazione ${IT.int(draw)}: il cifrato della sezione 1.3, ${IT.int(total)} byte, ha SHA-256 ${digest} e cambia a ogni estrazione; decifrato con k ${ok ? 'dà sempre il messaggio' : 'non dà il messaggio'}.`
        : `Il cifrato della sezione 1.3, ${IT.int(total)} byte, ha SHA-256 ${digest}: con i nonce riproducibili è sempre lo stesso, qui e nel terminale.`,
    defaultBadge: (pk) => `Valori iniziali: la chiave estratta per questo homework, la frase di Svetonio e i nonce riproducibili. Chiave pubblica attesa, ricalcolata anche con la libreria ethers 6.13.5: ${pk}.`,
    customBadge: 'Valori diversi da quelli iniziali.',
    restore: 'Ripristina i valori iniziali',
    stale: 'Finché un campo contiene un errore, le sezioni che ne dipendono restano all’ultimo valore valido.',
  },
  keys: {
    intro: [
      'La chiave privata k è un intero; la chiave pubblica è il punto K = kG, calcolato con la moltiplicazione scalare dell’esercizio 1 dell’Homework #1, qui sui numeri di 256 bit di secp256k1. Calcolare K da k costa al più 64 somme di punti con una tabella precalcolata dei multipli di G; tornare da K a k è il problema del logaritmo discreto.',
      `Su secp256k1, con k scelto fra 1 e n - 1, il miglior attacco noto richiede circa 2^128 operazioni. Con k di ${KEY_BITS} bit, come qui, ne bastano circa 2^17 (sezione 4): la curva è la stessa, cambia solo l’insieme in cui cercare k.`,
    ],
    kLabel: 'Chiave privata k (decimale)',
    hexLabel: 'k in esadecimale',
    binaryLabel: (bits) => `k in binario: ${bits} bit significativi su ${KEY_BITS}`,
    xLabel: 'Ascissa x di K',
    yLabel: 'Ordinata y di K',
    compressedLabel: (even) => `K in forma compressa (SEC 1): ${even ? '02, y pari' : '03, y dispari'}, poi x`,
    onCurve: (ok) => (ok ? 'K soddisfa y² = x³ + 7 (mod p): è un punto della curva. ✓' : 'K non è un punto della curva. ✗'),
    reference: (ok) => (ok ? 'Coincide con la chiave pubblica ricalcolata con ethers 6.13.5. ✓' : 'Non coincide con la chiave pubblica ricalcolata con ethers 6.13.5. ✗'),
    after: [
      `La chiave pubblica non tradisce la sua origine: x e y di K sembrano numeri casuali di 256 bit anche quando k ne ha solo ${KEY_BITS}, e il test della sezione 2.3 non distingue le chiavi pubbliche di chiavi private piccole da quelle di chiavi private di 256 bit. Il difetto dello schema giocattolo non è statistico ma algebrico: K = kG con k piccolo.`,
    ],
  },
  encrypt: {
    intro: [
      'Il messaggio diventa una sequenza di byte (UTF-8), e ogni byte b diventa il punto M = bG: il byte 0 è il punto all’infinito, il byte 255 è 255G. Per ogni byte si estrae un nonce r, intero fra 1 e n - 1, e si calcolano C1 = rG e il punto condiviso S = rK; il cifrato del byte è la coppia (C1, C2 = M + S), 66 byte in forma compressa.',
      'Il nonce si usa una volta e si dimentica: chi lo conoscesse calcolerebbe S = rK da K, che è pubblica, e decifrerebbe il blocco. C1 = rG lo trasmette senza rivelarlo, perché ricavare r da C1 è di nuovo un logaritmo discreto, e con r di 256 bit uno difficile.',
    ],
    tableTitle: 'I blocchi del cifrato',
    cols: { position: '#', byte: 'Byte', r: 'Nonce r', C1: 'C1 = rG', C2: 'C2 = bG + rK' },
    size: ({ bytes, total }) => `${IT.int(bytes)} byte di messaggio, ${IT.int(bytes)} blocchi, ${IT.int(total)} byte di cifrato.`,
    after: [
      'Lo stesso byte cifrato due volte dà due blocchi diversi, perché il nonce cambia: tutte le "e" del messaggio hanno un cifrato diverso. È la cifratura probabilistica (Goldwasser e Micali, 1984), la proprietà che manca al cifrario di Cesare e che la sezione 2.3 misura.',
    ],
  },
  decrypt: {
    intro: [
      'Il ricevente conosce k e nient’altro. Per ogni blocco calcola S = kC1, che coincide con rK perché kC1 = k(rG) = r(kG) = rK; sottrae S da C2 e ottiene M = bG. Resta da trovare b, ancora un logaritmo discreto, ma facile: b ha solo 256 valori, e una tabella dei punti 0G, ..., 255G, costruita una volta, lo dà con una ricerca.',
      `Con k di ${KEY_BITS} bit, kC1 costa una trentina di raddoppi e una quindicina di somme: la chiave piccola rende veloce anche la decifratura. È l’unico vantaggio, e lo paga la sicurezza.`,
    ],
    firstTitle: 'Il primo blocco, passo per passo',
    labels: {
      C1: 'C1, ricevuto',
      C2: 'C2, ricevuto',
      S: 'S = kC1',
      M: 'M = C2 - S',
    },
    decoded: (b, c) => (b < 0 ? 'M non è bG per nessun byte: il blocco non si decifra. ✗' : `M = ${b}G: il byte ${b}, "${c}". ✓`),
    sameS: (ok) => (ok ? 'kC1 coincide con il punto rK calcolato dal mittente. ✓' : 'kC1 non coincide con rK. ✗'),
    resultLabel: 'Il messaggio decifrato',
    check: (ok) => (ok ? 'Il messaggio decifrato coincide con l’originale. ✓' : 'Il messaggio decifrato non coincide con l’originale. ✗'),
  },
  roles: {
    intro: 'Ogni valore dello schema ha un proprietario e uno scopo, e ognuno, se trapela, fa un danno diverso.',
    cols: { value: 'Valore', who: 'Chi lo conosce', purpose: 'A cosa serve', leak: 'Se trapela' },
    rows: [
      {
        value: 'k, chiave privata',
        who: 'Solo il ricevente.',
        purpose: 'Decifrare: S = kC1.',
        leak: 'Chiunque decifra tutti i messaggi, passati e futuri, cifrati con K.',
      },
      {
        value: 'K = kG, chiave pubblica',
        who: 'Tutti.',
        purpose: 'Cifrare: S = rK. Chiunque può scrivere al ricevente.',
        leak: 'È pubblica per costruzione: protegge k finché il logaritmo discreto è difficile, e con k piccolo non lo è.',
      },
      {
        value: 'r, nonce',
        who: 'Solo il mittente, per il tempo di un blocco.',
        purpose: 'Rendere la cifratura probabilistica; C1 = rG lo trasmette senza rivelarlo.',
        leak: 'Chi conosce r calcola S = rK e decifra quel blocco. Un nonce riusato o prevedibile rompe lo schema anche con k sicuro (sezione 4.7).',
      },
      {
        value: 'S = rK = kC1, segreto condiviso',
        who: 'Mittente e ricevente.',
        purpose: 'La maschera che nasconde M: C2 = M + S. È uno scambio di Diffie-Hellman su curva.',
        leak: 'Decifra quel blocco, e solo quello.',
      },
      {
        value: 'M = bG, codifica',
        who: 'Non è un segreto.',
        purpose: 'Portare il byte nel gruppo dei punti, dove si può sommare S.',
        leak: 'Nulla: la tabella dei 256 punti è pubblica.',
      },
      {
        value: 'p, n, G, parametri della curva',
        who: 'Tutti.',
        purpose: 'Fissare il gruppo in cui si calcola.',
        leak: 'Nulla: sono pubblici per costruzione.',
      },
    ],
    after: 'La differenza con il cifrario di Cesare è già qui. Cesare ha una sola chiave, che cifra e decifra e deve restare segreta per entrambe le cose; lo schema su curva ne ha due, e quella che cifra può essere pubblicata. Il prezzo dell’asimmetria è un problema difficile che la sostenga: il logaritmo discreto, che la restrizione a 32 bit rende facile.',
  },
  verify: {
    intro: 'Tutto è scritto da zero, senza librerie. Prima di fidarsi dei numeri, la pagina li confronta con valori noti: i vettori di test di SHA-256 (FIPS 180-4), alcuni multipli di G ricalcolati con ethers 6.13.5 (calcolati sia con la tabella precalcolata sia con raddoppi e somme), nG = O, che dice che G ha ordine n, e il viaggio di andata e ritorno dei due cifrari sul messaggio iniziale.',
    summary: (ok, n) => `${ok} verifiche superate su ${n}.`,
    details: (n) => `Le ${n} verifiche`,
    groups: { sha256: 'SHA-256 (FIPS 180-4)', curve: 'secp256k1', scheme: 'Schema giocattolo', caesar: 'Cifrario di Cesare' },
    cols: { check: 'Verifica', expected: 'Valore atteso', result: 'Esito' },
    ok: 'superata',
    failed: 'fallita',
  },
  caesar: {
    intro: [
      'La seconda parte della consegna: lo stesso messaggio con il cifrario di Cesare, e il confronto fra i due schemi.',
    ],
  },
  caesarCipher: {
    intro: [
      `Il cifrario di Cesare sposta ogni lettera di s posti in avanti nell’alfabeto, ricominciando da A dopo Z: con s = ${DEFAULT_SHIFT}, lo spostamento che Svetonio attribuisce a Cesare, A diventa D, B diventa E, ..., Z diventa C. Decifrare vuol dire spostare indietro degli stessi s posti. In formule, con le lettere numerate da 0 (A) a 25 (Z): c = (p + s) mod 26 e p = (c - s) mod 26.`,
      'Qui maiuscole e minuscole restano tali, e tutto ciò che non è una lettera dalla A alla Z (spazi, punteggiatura, cifre, lettere accentate) resta com’è, come nella maggior parte delle implementazioni didattiche.',
    ],
    shiftLabel: 'Spostamento s (da 0 a 25)',
    shiftHint: 'Con s = 0 il testo resta in chiaro; s e 26 - s si annullano a vicenda.',
    shiftError: {
      empty: 'Scrivi uno spostamento.',
      notInteger: (t) => `"${t}" non è un intero scritto in cifre.`,
      range: 'Lo spostamento va da 0 a 25.',
    },
    tableTitle: 'La tabella di sostituzione',
    plainRow: 'Chiaro',
    cipherRow: 'Cifrato',
    cipherLabel: 'Il messaggio cifrato',
    decryptedLabel: 'Il messaggio decifrato',
    check: (ok) => (ok ? 'Il messaggio decifrato coincide con l’originale. ✓' : 'Il messaggio decifrato non coincide con l’originale. ✗'),
    top: (f) =>
      f.top
        ? `Il cifrato ha la stessa lunghezza, gli stessi spazi e la stessa punteggiatura del messaggio, e ogni lettera è sostituita sempre dalla stessa: la "${f.top.letter}", la lettera più frequente del messaggio (${f.top.count} volte su ${f.letters}), diventa sempre "${f.top.image}".`
        : 'Il messaggio non contiene lettere dalla A alla Z: il cifrario di Cesare lo lascia com’è.',
    stale: 'Valori dell’ultimo spostamento valido: il campo contiene un errore.',
  },
  compare: {
    intro: 'La tabella mette a confronto i due schemi e, per riferimento, ciò che si usa davvero per cifrare con una chiave su curva ellittica.',
    cols: ['', 'Cifrario di Cesare', 'Schema giocattolo (EC-ElGamal, k di 32 bit)', 'ECC ben configurato (ECIES)'],
    rows: (size) => [
      ['Tipo', 'Simmetrico: la stessa chiave cifra e decifra.', 'Asimmetrico: K cifra, k decifra.', 'Asimmetrico per la chiave, simmetrico per il messaggio (cifratura ibrida).'],
      ['Gruppo', 'Gli interi modulo 26, con la somma.', 'I punti di secp256k1, con la somma di punti; ordine n ≈ 2^256.', 'Lo stesso.'],
      ['Cifratura', 'c = p + s (mod 26), lettera per lettera, deterministica.', 'C1 = rG, C2 = bG + rK, byte per byte, con un nonce nuovo per ogni byte.', 'Un punto effimero rG, il segreto rK passato per una funzione di derivazione, e un cifrario autenticato (AES-GCM, ChaCha20-Poly1305) sull’intero messaggio.'],
      ['Decifratura', 'p = c - s (mod 26).', 'S = kC1, M = C2 - S, poi la tabella dei 256 punti.', 'S = k·rG, la stessa derivazione, e la verifica del tag prima di decifrare.'],
      ['Spazio delle chiavi', '26 spostamenti, uno dei quali (0) non cifra: log2 26 ≈ 4,7 bit.', `2^${KEY_BITS} - 1 chiavi private: ${KEY_BITS} bit, ma circa 16 di sicurezza contro baby-step giant-step e canguro.`, 'n - 1 ≈ 2^256 chiavi: circa 128 bit di sicurezza.'],
      ['Lunghezza del cifrato', 'Uguale al messaggio.', `66 byte per byte di messaggio: qui ${IT.int(size.bytes)} byte diventano ${IT.int(size.total)}.`, 'Il messaggio più 33 byte (il punto effimero) e 16 di tag.'],
      ['La stessa lettera due volte', 'Dà sempre la stessa lettera.', 'Dà due blocchi diversi.', 'Dà cifrati diversi.'],
      ['Che cosa trapela', 'Frequenze delle lettere, lunghezza delle parole, spazi, punteggiatura, lettere ripetute.', 'La lunghezza esatta in byte.', 'La lunghezza del messaggio.'],
      ['Integrità', 'Nessuna.', 'Nessuna: il cifrato è malleabile (sezione 4.7).', 'Il tag rifiuta ogni cifrato modificato.'],
      ['Miglior attacco', 'Statistico, dal solo cifrato: bastano poche lettere (sezione 3).', 'Algebrico, dalla sola chiave pubblica: circa 2^17 operazioni (sezione 4).', 'Algebrico: circa 2^128 operazioni, fuori portata.'],
    ],
    after: [
      'Le somiglianze sono strutturali. Entrambi cifrano sommando al chiaro un elemento di un gruppo e decifrano sottraendolo: Cesare somma s nel gruppo degli interi modulo 26, lo schema su curva somma S = rK nel gruppo dei punti. Entrambi lavorano un simbolo alla volta, e in entrambi la chiave sta in un insieme che si può elencare: 26 elementi in un caso, circa 4,3 miliardi nell’altro. In entrambi, decifrare con la chiave sbagliata dà un risultato senza senso, e chi attacca ha bisogno di un modo per riconoscere quella giusta.',
      'Le differenze stanno in tre punti. La chiave: Cesare ne ha una sola, segreta, che cifra e decifra; lo schema su curva separa chi può cifrare (chiunque, con K) da chi può decifrare (solo chi ha k), ed è questa asimmetria a richiedere un problema difficile come il logaritmo discreto. La traslazione: Cesare usa sempre la stessa, s, mentre lo schema su curva ne usa una nuova per ogni byte, S = rK con r casuale; è la differenza fra un cifrario a sostituzione e un one-time pad nel gruppo dei punti, e la sezione 4.7 mostra che basta riusare r per tornare a un cifrario di Cesare sui byte. E lo spazio delle chiavi: 26 contro 2^32, e soprattutto contro 2^256 in uno schema reale.',
    ],
  },
  properties: {
    intro: [
      'La consegna chiede di confrontare anche le proprietà statistiche. Il cifrario di Cesare è una permutazione fissa dell’alfabeto: le frequenze delle lettere del cifrato sono quelle del chiaro, ruotate di s posti. Lo schema su curva è probabilistico: il cifrato di ogni byte è una coppia di punti che, statisticamente, non dipende dal byte.',
    ],
    lettersChart: 'Le lettere del messaggio: conteggi (barre) e attese secondo le frequenze del corpus della sezione 3 (tratteggio)',
    cipherChart: (shift) => `Le lettere del cifrato di Cesare (barre), con le stesse attese (tratteggio): lo stesso profilo, spostato di ${shift} ${shift === 1 ? 'posto' : 'posti'}`,
    sampleIntro: (s) => `Un messaggio breve è poco per dei test. Per questi si usano i primi ${IT.int(s.ciphers.bytes)} byte dei capitoli di test del corpus (sezione 3.1), ${IT.int(s.ciphers.plain.letters)} lettere, cifrati con entrambi gli schemi: con Cesare (s = ${s.ciphers.shift}) e con lo schema giocattolo, con la chiave iniziale e nonce riproducibili da un seme diverso da quello della sezione 1.`,
    bytesChart: (s) => `I byte delle ascisse x(C1) e x(C2) del cifrato su curva: ${IT.int(s.ciphers.ec.counts.reduce((a, b) => a + b, 0))} byte, conteggi (barre) e attesa uniforme (tratteggio)`,
    tableTitle: 'Entropia e indice di coincidenza',
    cols: { text: 'Testo', symbols: 'Simboli', entropy: 'Entropia (bit per simbolo)', ic: 'Indice di coincidenza' },
    rowNames: { plain: 'Chiaro (lettere)', caesar: 'Cifrato di Cesare (lettere)', ec: 'Cifrato su curva (byte di x(C1) e x(C2))' },
    entropyCell: (v, max) => `${IT.num(v, 3)} su ${IT.num(max, 3)}`,
    icCell: (v, uniform) => `${IT.num(v, 5)} (uniforme: ${IT.num(uniform, 5)})`,
    repeated: (s) => {
      const r = s.ciphers.repeated;
      const letter = 'abcdefghijklmnopqrstuvwxyz'[r.letter];
      return `La lettera "${letter}" compare ${r.occurrences} volte nel testo: il cifrario di Cesare la trasforma ${r.occurrences} volte nella stessa lettera (${r.caesarDistinct} ${r.caesarDistinct === 1 ? 'cifrato diverso' : 'cifrati diversi'}), lo schema su curva in ${r.ecDistinct} blocchi tutti diversi.`;
    },
    explain: (s) => [
      `Le entropie e gli indici di coincidenza del chiaro e del cifrato di Cesare sono identici, non circa uguali: una permutazione dei simboli non cambia la distribuzione, ne rinomina i valori. Per questo l’indice di coincidenza (Friedman, 1922) dice che un testo è cifrato con un’unica sostituzione, ma non dice quale: la chiave si trova confrontando le frequenze con quelle della lingua (sezione 3). I test lo confermano: le lettere del cifrato sono tutt’altro che uniformi, e la lettera del cifrato dipende completamente da quella del chiaro (V di Cramér = ${IT.num(s.ciphers.caesar.dependence.cramerV, 3)}).`,
      `Il cifrato su curva ha un’entropia di ${IT.num(s.ciphers.ec.entropy, 4)} bit per byte su 8 e un indice di coincidenza di ${IT.num(s.ciphers.ec.ic, 5)}, contro 1/256 ≈ ${IT.num(1 / 256, 5)} per byte uniformi: le frequenze del chiaro sono sparite, e i test non trovano né uno scarto dall’uniforme né una dipendenza dal byte cifrato. Non è un caso fortunato: sotto l’ipotesi decisionale di Diffie-Hellman (DDH) su secp256k1, (rG, M + rK) è indistinguibile da una coppia di punti casuali qualunque sia M (Tsiounis e Yung, 1998). I test non possono dimostrarlo; possono solo non smentirlo.`,
      'Due avvertenze. Il cifrato su curva non è uniforme in ogni suo byte: il primo byte di un punto compresso è 02 o 03, la parità di y, e per questo i test usano le ascisse e verificano la parità a parte. E l’indistinguibilità vale contro chi non conosce k: con k di 32 bit, chiunque lo calcoli (sezione 4) rende il cifrato trasparente. Le statistiche del cifrato sono perfette e la sicurezza è nulla: la sicurezza di uno schema a chiave pubblica non si vede nei suoi cifrati.',
    ],
  },
  cryptanalysis: {
    intro: [
      'La seconda parte: ritrovare la chiave del cifrario di Cesare dal solo cifrato, con la statistica di un corpus in una lingua nota.',
    ],
  },
  corpus: {
    intro: [
      'Il corpus è Alice’s Adventures in Wonderland di Lewis Carroll (1865), di pubblico dominio, nella trascrizione di Project Gutenberg (eBook #11): 12 capitoli in inglese. Per misurare l’attacco su testo che non ha mai visto, i capitoli hanno tre ruoli, come in un esperimento di apprendimento statistico: i capitoli I-VII stimano i modelli, VIII-IX scelgono il grado di smoothing (validazione), e l’attacco si misura su X-XII (test), mai usati prima. I modelli finali usano tutti i capitoli I-IX.',
    ],
    chaptersTitle: 'I capitoli e il loro ruolo',
    cols: { number: 'Cap.', title: 'Titolo', letters: 'Lettere', role: 'Ruolo' },
    roles: { fit: 'stima', validation: 'validazione', test: 'test' },
    chart: (s) => `Frequenza delle lettere: capitoli di addestramento (${chapterRange(SPLIT.training)}, ${IT.int(s.corpus.training.letters)} lettere, barre) e di test (${chapterRange(SPLIT.test)}, ${IT.int(s.corpus.test.letters)} lettere, tratteggio)`,
    facts: (s) => [
      `Nei capitoli di addestramento la lettera più frequente è la "${'abcdefghijklmnopqrstuvwxyz'[s.models.top]}" (${IT.pct(s.models.q[s.models.top])}), l’entropia delle lettere è ${IT.num(s.corpus.training.entropy, 3)} bit su un massimo di log2 26 ≈ ${IT.num(Math.log2(26), 3)}, e l’indice di coincidenza è ${IT.num(s.corpus.training.ic, 4)}, contro 1/26 ≈ ${IT.num(1 / 26, 4)} per lettere uniformi: la distanza fra le due è la ridondanza che l’attacco sfrutta.`,
      `Il test del χ² rifiuta l’omogeneità fra addestramento e test: i capitoli ${chapterRange(SPLIT.test)}, con più dialoghi e personaggi nuovi (il Re, la Regina, il processo), hanno frequenze significativamente diverse (p = ${IT.pval(s.corpus.homogeneity.pValue)}). Ma la differenza è piccola: la distanza di variazione totale fra le due distribuzioni è ${IT.pct(s.corpus.tvd)}, e la V di Cramér ${IT.num(s.corpus.homogeneity.cramerV, 3)}. Con centomila lettere anche una differenza minima diventa significativa: significatività statistica e rilevanza pratica sono due cose diverse, e per l’attacco conta la seconda. Un corpus non è la lingua, è un campione con il suo stile; che i modelli reggano su capitoli diversi da quelli su cui sono stati stimati è proprio ciò che la sezione 3.3 misura.`,
    ],
    modelsIntro: [
      'Oltre alle frequenze delle singole lettere, l’attacco può usare le sequenze: un modello a n-grammi stima la probabilità di ogni lettera date le n - 1 precedenti, cioè una catena di Markov di ordine n - 1. I conteggi grezzi non bastano: con ottantamila lettere molti dei 456.976 quadrigrammi possibili non compaiono mai, e un modello che desse loro probabilità zero scarterebbe anche il testo giusto alla prima sequenza insolita.',
      'Le probabilità sono quindi lisciate verso il modello di ordine inferiore: un contesto visto spesso conta per i suoi conteggi, uno visto di rado prende in prestito dal contesto più corto, e uno mai visto ricade su di esso. È la media a posteriori con una distribuzione di Dirichlet a priori centrata sull’ordine inferiore e del peso di β osservazioni. Lo smoothing additivo, più comune, darebbe a un contesto mai visto la distribuzione uniforme: proprio i contesti insoliti che una decifratura sbagliata produce riceverebbero probabilità generose, e i quadrigrammi perderebbero buona parte del loro vantaggio. β si sceglie sui capitoli di validazione, minimizzando l’entropia incrociata.',
    ],
    formula: [
      'P_n(x | h) = ( c(h x) + β · P_(n-1)(x | h′) ) / ( c(h) + β )',
      'h = le n - 1 lettere precedenti; h′ = h senza la più vecchia; P_0(x) = 1/26',
      'entropia incrociata  H = -(1/N) Σ log2 P(x_t | contesto)   [bit per lettera]',
    ].join('\n'),
    modelsTitle: 'I modelli, misurati sui capitoli di test',
    modelCols: { order: 'Ordine', beta: 'β scelto', crossEntropy: 'Entropia incrociata (bit/lettera)', redundancy: 'Ridondanza D (bit/lettera)', unicity: 'Distanza di unicità (lettere)' },
    orderName: (n) => ['singole lettere', 'bigrammi', 'trigrammi', 'quadrigrammi'][n - 1],
    after: (s) => [
      `L’entropia incrociata scende da ${IT.num(s.models.crossEntropy[0], 2)} bit per lettera con le sole frequenze a ${IT.num(s.models.crossEntropy[3], 2)} con i quadrigrammi: più contesto, meno incertezza su ogni lettera. Shannon (1951) stimava per l’inglese, con contesti lunghi, fra 0,6 e 1,3 bit per lettera; la differenza è la parte della lingua che quattro lettere non vedono. Per le singole lettere la scelta di β è indifferente (le entropie di validazione differiscono alla sesta cifra), perché ogni lettera compare migliaia di volte.`,
      `La ridondanza D = log2 26 - H è ciò che rende possibile l’attacco. La distanza di unicità di Shannon (1949), U = H(K)/D = log2 26 / D, stima quante lettere di cifrato servono perché una sola chiave dia un testo plausibile: circa ${IT.num(s.models.unicity[0], 1)} con le sole frequenze, circa ${IT.num(s.models.unicity[3], 1)} con i quadrigrammi. La sezione 3.4 mostra che le lunghezze a cui l’attacco diventa affidabile hanno proprio questo ordine di grandezza.`,
    ],
  },
  algorithm: {
    intro: [
      'L’algoritmo: per ognuno dei 26 spostamenti s, decifrare e misurare quanto il risultato somiglia all’inglese; scegliere lo spostamento più plausibile. Il criterio naturale è la verosimiglianza. Se le lettere del chiaro fossero indipendenti con le frequenze q del corpus, la probabilità di osservare il cifrato con la chiave s sarebbe il prodotto delle q delle lettere decifrate; lo spostamento che la rende massima è lo stimatore di massima verosimiglianza della chiave, e con la chiave uniforme a priori anche lo stimatore bayesiano che, sotto quel modello, minimizza la probabilità di errore.',
      'In pratica bastano i 26 conteggi n_x del cifrato: decifrare con s trasforma la lettera cifrata x + s nella x, e la log-verosimiglianza è una somma di 26 termini, 26 × 26 operazioni qualunque sia la lunghezza del testo.',
    ],
    formula: [
      'ŝ = argmax_s  Σ_i log q(c_i - s)  =  argmax_s  Σ_x n_(x+s) · log q(x)',
      'P(s | cifrato) = exp(ℓ(s)) / Σ_t exp(ℓ(t))     (chiave uniforme a priori)',
    ].join('\n'),
    liveTitle: 'L’attacco sul cifrato di Cesare del messaggio',
    live: (crack, shift) =>
      crack.key === null
        ? 'Il cifrato non contiene lettere, o più spostamenti sono a pari merito: la verosimiglianza non sceglie.'
        : `Su ${crack.letters} lettere, lo spostamento più verosimile è s = ${crack.key}, con probabilità a posteriori ${IT.prob(crack.posterior[crack.key])}${crack.key === shift ? ': è quello usato in 2.1. ✓' : `, ma in 2.1 è stato usato s = ${shift}: con così poche lettere l’attacco sbaglia. ✗`}`,
    posteriorChart: 'Probabilità a posteriori dei 26 spostamenti, con il più probabile evidenziato',
    candidatesTitle: 'I cinque spostamenti più probabili',
    candidateCols: { shift: 's', perLetter: 'Log-verosimiglianza per lettera', posterior: 'Probabilità a posteriori', text: 'Decifrato' },
    fit: (checks) =>
      checks === null
        ? []
        : [
          `Verifica: le lettere decifrate con s = ${checks.best.shift} seguono le frequenze dell’inglese? Il χ² di adattamento dà p = ${IT.pval(checks.best.test.pValue)}: ${checks.best.test.verdict === 'reject' ? 'rifiutato, il testo è insolito per l’inglese' : 'non rifiutato, il testo è compatibile con l’inglese'}.${checks.second ? ` Con il secondo spostamento più probabile, s = ${checks.second.shift}, p = ${IT.pval(checks.second.test.pValue)}: ${checks.second.test.verdict === 'reject' ? 'rifiutato' : 'non rifiutato'}.` : ''}`,
        ],
    pending: 'L’attacco usa i modelli della sezione 3.1, ancora in calcolo.',
    after: [
      'Il χ² di Pearson, spesso usato allo stesso scopo, minimizza Σ (n_x(s) - L q_x)² / (L q_x): misura la stessa distanza fra frequenze osservate e attese, ma pesa molto le lettere rare (una "z" inattesa fa salire molto il χ²), e su testi corti sbaglia più spesso della verosimiglianza (sezione 3.4).',
      'Il punto debole del cifrario di Cesare non è solo il numero di chiavi: è che la sostituzione conserva la statistica del testo. Ogni lettera del cifrato porta un po’ di informazione sulla chiave, e la verosimiglianza la somma.',
    ],
  },
  lengths: {
    intro: (s) => [
      `Per misurare l’efficacia, l’algoritmo è stato provato sui capitoli di test, che non ha mai visto: per ogni lunghezza L da ${LENGTHS[0]} a ${LENGTHS[LENGTHS.length - 1]} lettere, fino a ${IT.int(SAMPLES.maxTrials)} brani disgiunti di L lettere consecutive, ognuno cifrato con uno spostamento casuale (seme ${EXPLORE_SEED}). Un tentativo vale 1 se la chiave trovata è giusta, 1/t se è fra t chiavi a pari merito (la probabilità di indovinarla tirando a sorte fra quelle), 0 altrimenti. Con brani lunghi i brani disgiunti sono meno (${s.caesar.trials[s.caesar.trials.length - 1]} da ${LENGTHS[LENGTHS.length - 1]} lettere), e gli intervalli di confidenza, di Wilson al 95%, più larghi.`,
    ],
    chart: 'Massima verosimiglianza sulle frequenze delle lettere: tasso di successo per lunghezza del cifrato (asse logaritmico)',
    legend: ['Tasso di successo, con l’intervallo di confidenza al 95%', 'Limite inferiore di Chernoff per lettere indipendenti'],
    tableTitle: 'Tasso di successo per lunghezza',
    cols: { length: 'Lettere', trials: 'Brani', rate: 'Successo', interval: 'Intervallo al 95%', bound: 'Limite di Chernoff' },
    explain: (s) => {
      const r = (L) => IT.pct(rateAt(s, 'unigram', L));
      const q = s.models.q[s.models.top];
      return [
        `Con una lettera sola l’algoritmo indovina nel ${r(1)} dei casi: sceglie lo spostamento che trasforma quella lettera in "${'abcdefghijklmnopqrstuvwxyz'[s.models.top]}", ed è giusto quando la lettera era proprio quella (nel corpus il ${IT.pct(q)} delle lettere). Con 10 lettere indovina nel ${r(10)} dei casi, con 20 nel ${r(20)}, con 50 nel ${r(50)}.`,
        `La forma della curva ha una spiegazione teorica. Se le lettere fossero indipendenti con frequenze q, lo spostamento giusto perderebbe contro uno sbagliato d con probabilità al più ρ_d^L, dove ρ_d = min_λ Σ_x q(x)^(1-λ) q(x-d)^λ (limite di Chernoff), e l’errore totale sarebbe al più Σ_d ρ_d^L. Lo spostamento più facile da confondere con quello giusto è d = ${s.caesar.confusable.shift} (o ${26 - s.caesar.confusable.shift}, il suo opposto), con ρ = ${IT.num(s.caesar.confusable.rho, 3)}: ogni lettera in più moltiplica il termine dominante dell’errore per ${IT.num(s.caesar.confusable.rho, 3)}, cioè porta ${IT.num(-Math.log2(s.caesar.confusable.rho), 2)} bit di evidenza a favore della chiave giusta. Il limite è prudente, perché somma 25 eventi che si sovrappongono, e diventa informativo solo oltre una decina di lettere, ma dice la cosa importante: l’errore decresce esponenzialmente con la lunghezza.`,
        s.caesar.rates.unigram.every((r, i) => r >= s.caesar.bound[i])
          ? 'Il testo vero non è fatto di lettere indipendenti: le parole ripetono sequenze, e due brani dello stesso capitolo si somigliano. Eppure la curva misurata sta sopra il limite a ogni lunghezza: la dipendenza fra lettere vicine non danneggia un attacco che la ignora, e la sfruttano gli n-grammi della sezione 3.4.'
          : 'Il testo vero non è fatto di lettere indipendenti, e il limite vale per un modello: a qualche lunghezza la curva misurata scende sotto il limite, segno che la dipendenza fra lettere vicine, o la differenza fra i capitoli, pesa. Gli n-grammi della sezione 3.4 la sfruttano invece di subirla.',
      ];
    },
  },
  methods: {
    intro: [
      'La consegna suggerisce di confrontare la ricerca esaustiva, l’analisi delle frequenze e i punteggi a n-grammi. Con 26 chiavi, ogni metodo le prova tutte: cambia il criterio con cui riconosce quella giusta, e quindi quanta informazione sulla lingua usa.',
    ],
    list: [
      { method: 'top', text: 'assume che la lettera più frequente del cifrato sia la "e". Usa un solo numero del corpus.' },
      { method: 'chi2', text: 'la distanza fra le frequenze delle lettere decifrate e quelle del corpus.' },
      { method: 'unigram', text: 'le frequenze del corpus come modello: l’algoritmo della sezione 3.2.' },
      { method: 'bigram', text: 'la verosimiglianza con il modello a bigrammi della sezione 3.1, che vede anche l’ordine di due lettere.' },
      { method: 'quadgram', text: 'la verosimiglianza con il modello a quadrigrammi: ogni lettera date le tre precedenti.' },
      { method: 'dictionary', text: 'decifra con ogni chiave e conta le lettere delle parole che compaiono nei capitoli di addestramento. È la ricerca esaustiva come la farebbe una persona, che legge le 26 decifrature e sceglie quella con parole vere.' },
    ],
    chart: 'Tasso di successo dei sei metodi per lunghezza del cifrato (asse logaritmico)',
    tableTitle: 'Lettere necessarie per raggiungere il 50%, il 90% e il 99% di successo',
    cols: { method: 'Metodo', levels: ['50%', '90%', '99%'] },
    never: 'oltre 200',
    explain: (s) => {
      const t = Object.fromEntries(thresholds(s).map((row) => [row.method, row.levels]));
      const L = (m, i) => (t[m][i] === null ? 'oltre 200' : String(t[m][i]));
      const r = (m, n) => IT.pct(rateAt(s, m, n));
      return [
        `L’ordine dei metodi è quello dell’informazione che usano. Il χ² e la massima verosimiglianza usano la stessa informazione, le frequenze, ma la verosimiglianza la usa meglio: è il criterio ottimo sotto il modello, e a 10 lettere vince ${r('unigram', 10)} contro ${r('chi2', 10)}. I quadrigrammi, che usano anche l’ordine delle lettere, arrivano al 90% con ${L('quadgram', 1)} lettere e al 99% con ${L('quadgram', 2)}; le frequenze da sole ne vogliono ${L('unigram', 1)} e ${L('unigram', 2)}. La distanza di unicità della sezione 3.1 prevedeva questo ordine di grandezza: circa ${IT.num(s.models.unicity[0], 0)} lettere con le sole frequenze, circa ${IT.num(s.models.unicity[3], 1)} con i quadrigrammi.`,
        `La ricerca esaustiva con dizionario (${IT.int(s.corpus.vocabulary)} parole diverse) sta in mezzo: ha bisogno di parole intere, e un brano corto taglia le parole ai bordi (a 5 lettere vale ${r('dictionary', 5)}, contro ${r('quadgram', 5)} dei quadrigrammi). E la si mette fuori gioco togliendo gli spazi, come facevano i crittografi classici scrivendo il cifrato in gruppi di cinque lettere, mentre gli n-grammi non se ne accorgono, perché leggono solo le lettere.`,
        `La lettera più frequente è il metodo peggiore: anche a 200 lettere indovina solo nel ${r('top', 200)} dei casi, perché in un brano breve la "e" non è sempre la lettera più frequente. È il metodo che si insegna per primo, ma ignora 25 frequenze su 26.`,
        'Il costo non distingue i metodi: tutti provano 26 chiavi. Le frequenze richiedono 26 × 26 operazioni qualunque sia la lunghezza, gli n-grammi 26 per lettera, il dizionario 26 ricerche per parola. Contro un cifrario con 26 chiavi il costo non conta mai: conta solo saper riconoscere la chiave giusta.',
      ];
    },
  },
  limits: {
    paras: [
      'Testi corti. Sotto le 5 lettere nessun metodo è affidabile, e con una o due lettere il problema non ha una soluzione unica: molte chiavi danno decifrature plausibili. È l’idea della distanza di unicità: sotto quella lunghezza il cifrario è inattaccabile, non perché sia robusto ma perché il messaggio stesso è ambiguo.',
      'La lingua. Il modello deve essere quello del testo: un messaggio in italiano attaccato con le frequenze dell’inglese spesso cade lo stesso, perché le due lingue hanno molte lettere frequenti in comune, ma servono più lettere; un testo di cifre, sigle o parole d’ordine casuali non ha ridondanza da sfruttare, e nessun metodo statistico lo rompe. Lo stesso vale per un testo atipico: Gadsby (1939) di Ernest Vincent Wright, un romanzo scritto senza la lettera "e", inganna il metodo della lettera più frequente e indebolisce gli altri.',
      'Il modello. L’indipendenza delle lettere è falsa (il limite di Chernoff vale per un testo che non esiste) e un corpus di un solo autore non è la lingua (sezione 3.1). Gli n-grammi correggono la prima approssimazione, un corpus più grande e vario la seconda; entrambe le correzioni fanno risparmiare lettere, non cambiano la conclusione.',
      'Il limite vero è altrove: l’attacco funziona perché il cifrario di Cesare è una sostituzione fissa. Anche la sostituzione monoalfabetica generale, con 26! ≈ 4·10^26 ≈ 2^88 chiavi, più delle 2^56 di DES, cade allo stesso modo, con un po’ più di testo e una ricerca più furba: un grande spazio delle chiavi è necessario ma non sufficiente. Serve che il cifrato non conservi la statistica del chiaro, ed è ciò che lo schema su curva garantisce (sezione 2.3).',
    ],
  },
  attack: {
    intro: [
      `Lo schema giocattolo è sicuro quanto è difficile ritrovare k da K = kG. Con k ristretto a ${KEY_BITS} bit, il problema diventa il logaritmo discreto in un intervallo noto, [1, 2^${KEY_BITS}): l’attaccante non ha bisogno del messaggio né di statistiche, gli basta la chiave pubblica, che è pubblica per definizione. Le sottosezioni attaccano la chiave della sezione 1 con tre algoritmi, misurano come cresce il costo con la dimensione della chiave e discutono che cosa cambia contro una chiave vera.`,
      'Il costo si misura in operazioni di gruppo, somme o raddoppi di punti: un numero che non dipende dal computer. I tempi, invece, sono quelli di questo browser.',
    ],
  },
  exhaustive: {
    intro: [
      `L’attacco più semplice: calcolare G, 2G, 3G, ..., una somma di punti per volta, finché si ottiene K. Il primo k con kG = K è la chiave, e non ci sono falsi positivi, a differenza dell’attacco statistico, perché la verifica è esatta. Il costo è k somme, in media 2^${KEY_BITS - 1} per una chiave uniforme a ${KEY_BITS} bit. La pagina prova i primi 2^${Math.log2(EXHAUSTIVE_LIMIT)} = ${IT.int(EXHAUSTIVE_LIMIT)} candidati sulla chiave della sezione 1, ne misura la velocità e stima il resto.`,
      'L’implementazione avanza 256 candidati alla volta: ognuno riceve la stessa somma, e una sola inversione modulare serve per tutti (il trucco di Montgomery), ma i candidati si controllano in ordine, così il numero di somme resta esattamente k.',
    ],
    found: (r) => `La chiave è fra i primi ${IT.int(r.limit)} candidati: k = ${IT.int(r.key)}, trovata dopo ${IT.int(r.ops)} somme, in ${IT.ms(r.ms)}. ✓`,
    notFound: (r, key) => `I primi ${IT.int(r.limit)} candidati in ${IT.ms(r.ms)}: ${IT.int(r.rate)} somme al secondo. La chiave non è fra loro. Per arrivare a k = ${IT.big(key)} servirebbero ${IT.big(key)} somme, circa ${IT.duration(r.toKey)} a questa velocità, e ${IT.duration(r.toAll)} per coprire l’intero intervallo.`,
    after: [
      'Ore in JavaScript, in un browser, su un solo processore. Un’implementazione ottimizzata in C, o su una scheda grafica, è più veloce di ordini di grandezza, e copre 2^32 candidati in secondi: la ricerca esaustiva è già sufficiente a rompere lo schema giocattolo. È ciò che è successo davvero con Profanity e con Milk Sad (sezione 6), dove le chiavi private venivano da un seme di 32 bit.',
    ],
  },
  bsgs: {
    intro: [
      `Baby-step giant-step (Shanks, 1971) scambia tempo con memoria. Ogni k in [1, 2^${KEY_BITS}) si scrive k = i·m + j con m = 2^${KEY_BITS / 2} e 0 ≤ i, j ≤ m. I passi piccoli calcolano jG per j = 1, ..., m e li mettono in una tabella indicizzata da x; i passi grandi calcolano K, K - mG, K - 2mG, ... finché K - i·mG è nella tabella, cioè coincide con jG, oppure con -jG, che ha la stessa x: allora k = i·m + j, oppure k = i·m - j. Al più m + 2^32/m ≈ 2^17 operazioni invece di 2^32, ma servono m punti in memoria.`,
    ],
    formula: [
      'passi piccoli    tabella x(jG) → j,  per j = 1, ..., m        (m = 2^16)',
      'passi grandi     Q_i = K - i·mG,  per i = 0, 1, 2, ...',
      'incontro         x(Q_i) = x(jG)  ⇒  k = i·m + j  (oppure i·m - j)',
    ].join('\n'),
    result: (r) => (r.found
      ? `k = ${IT.int(r.key)} = ${IT.int(r.i)} · ${IT.int(r.m)} + ${IT.int(r.j)}: trovata con ${IT.int(r.ops)} operazioni (${IT.int(r.baby)} passi piccoli e ${IT.int(r.giant)} grandi), in ${IT.ms(r.ms)}. ✓`
      : 'La chiave non è nell’intervallo. ✗'),
    decryptedLabel: 'Il messaggio della sezione 1, decifrato con la chiave ritrovata',
    check: (ok) => (ok ? 'Coincide con il messaggio originale: l’attaccante legge tutto, senza aver mai visto k. ✓' : 'Non coincide con il messaggio. ✗'),
    after: [
      'La tabella dei passi piccoli non dipende dalla chiave attaccata: costruita una volta, serve per tutte le chiavi dello stesso intervallo, e ogni nuova chiave costa in media solo 2^15 passi grandi. Contro molti utenti con chiavi piccole l’attacco diventa più conveniente, non meno.',
    ],
  },
  kangaroo: {
    intro: [
      `Il metodo del canguro (Pollard, 1978) ottiene lo stesso costo, circa 2·2^${KEY_BITS / 2} = 2^${KEY_BITS / 2 + 1} operazioni, con una memoria trascurabile. Due branchi di canguri saltano lungo il gruppo: i salti valgono 2^j·G, e j dipende dal punto in cui il canguro si trova, così due canguri che passano per lo stesso punto da lì in poi fanno gli stessi salti. I canguri "domestici" partono da multipli noti di G a metà dell’intervallo, quelli "selvatici" da K più un multiplo noto. Quando un selvatico cade sulle orme di un domestico i due percorsi si fondono, e lo si scopre al successivo punto distinto (un punto la cui x finisce con d zeri binari), che entrambi visitano e memorizzano con la distanza percorsa. Da lì: esponente del domestico = k + esponente del selvatico, e k segue.`,
      'È la versione parallela di van Oorschot e Wiener (1999): N canguri, metà per branco, con salto medio N·√w/4 per un intervallo di ampiezza w, la scelta che minimizza il lavoro atteso, circa 2√w salti in tutto.',
    ],
    result: (r) => (r.found
      ? `k = ${IT.int(r.key)}: trovata con ${IT.int(r.ops)} salti di ${r.N} canguri (attesi circa ${IT.int(r.expected)}), salto medio ${IT.int(r.meanJump)}, memorizzando solo ${IT.int(r.distinguished)} punti distinti, in ${IT.ms(r.ms)}. ✓`
      : 'La chiave non è stata trovata. ✗'),
    after: [
      'Rispetto a baby-step giant-step la memoria scende da 65.536 punti a qualche centinaio, e il lavoro si divide fra tanti processori quanti sono i canguri, quasi senza comunicazione: è il metodo usato in pratica per i logaritmi discreti in un intervallo. Il numero di salti varia da una chiave all’altra: è piccolo quando k è vicino al centro dell’intervallo, dove partono i domestici, grande quando è vicino ai bordi.',
    ],
  },
  scaling: {
    intro: (sc) => [
      `Per vedere come cresce il costo, i tre attacchi sono stati provati su chiavi casuali di dimensione crescente (seme ${sc.seed}): la ricerca esaustiva da ${sc.rows.exhaustive[0].bits} a ${sc.rows.exhaustive[sc.rows.exhaustive.length - 1].bits} bit, baby-step giant-step da ${sc.rows.bsgs[0].bits} a ${sc.rows.bsgs[sc.rows.bsgs.length - 1].bits}, il canguro da ${sc.rows.kangaroo[0].bits} a ${sc.rows.kangaroo[sc.rows.kangaroo.length - 1].bits}. Le operazioni non dipendono dalla macchina; la velocità sì, e questa ne fa ${IT.int(sc.rate)} al secondo.`,
    ],
    chart: 'log2 delle operazioni medie per dimensione della chiave: misurate (punti) e retta con l’esponente teorico (tratteggio)',
    legend: ['Ricerca esaustiva', 'Baby-step giant-step', 'Canguro'],
    fitsTitle: 'Le pendenze stimate',
    fitCols: { method: 'Attacco', slope: 'Pendenza stimata', theory: 'Teoria', constant: 'Costante (log2)' },
    extrapolationTitle: 'Estrapolazione',
    extrapolationCols: { bits: 'Bit della chiave', exhaustive: 'Ricerca esaustiva', best: 'BSGS o canguro', here: 'Tempo qui', fast: 'Tempo a 10^12 operazioni/s', memory: 'Memoria di BSGS' },
    memory: (e) => `2^${e} punti`,
    explain: (sc) => {
      const f = sc.fits;
      return [
        `Le pendenze stimate sono ${IT.num(f.exhaustive.slope, 2)} ± ${IT.num(f.exhaustive.slopeError, 2)} per la ricerca esaustiva, ${IT.num(f.bsgs.slope, 3)} ± ${IT.num(f.bsgs.slopeError, 3)} per baby-step giant-step e ${IT.num(f.kangaroo.slope, 2)} ± ${IT.num(f.kangaroo.slopeError, 2)} per il canguro: compatibili con 1 e con 1/2. Ogni bit in più di chiave raddoppia il lavoro della ricerca esaustiva e lo moltiplica per √2 negli altri due. La ricerca esaustiva è la più rumorosa perché il suo costo è la chiave stessa, uniforme fra 1 e 2^b.`,
        'L’estrapolazione tiene fisso l’esponente della teoria e stima dai dati solo la costante: estrapolare la pendenza stimata sarebbe imprudente, perché un errore di 0,02 sulla pendenza diventerebbe un fattore 2^5 a 256 bit. È la differenza fra un modello giustificato dalla teoria e una retta adattata ai dati.',
        `A ${KEY_BITS} bit l’attacco migliore costa circa 2^17 operazioni: meno di un secondo. A 256 bit ne costerebbe circa 2^129, e anche a 10^12 operazioni al secondo servirebbero circa ${IT.duration(2 ** 129 / FAST_RATE)}, un miliardo di volte l’età dell’universo.`,
      ];
    },
  },
  differences: {
    intro: 'La consegna chiede di confrontare questo attacco con quello statistico al cifrario di Cesare. Sono diversi in quasi tutto.',
    cols: ['', 'Attacco statistico a Cesare', 'Attacco allo schema giocattolo'],
    rows: [
      ['Che cosa ricostruisce', 'Il messaggio, e la chiave come sottoprodotto.', 'La chiave privata; il messaggio segue.'],
      ['Da che cosa', 'Dal cifrato (poche lettere) e da un modello della lingua.', 'Dalla sola chiave pubblica: il cifrato serve solo dopo, per leggere.'],
      ['Che cosa sfrutta', 'La ridondanza della lingua, che la sostituzione conserva.', 'La struttura algebrica K = kG e il piccolo intervallo di k.'],
      ['Natura', 'Un problema di stima: quale chiave rende il testo più plausibile.', 'Un problema di ricerca: quale k soddisfa kG = K.'],
      ['Esito', 'Probabilistico: con testi corti può sbagliare.', 'Certo: la chiave esiste ed è unica nell’intervallo.'],
      ['Verifica della chiave', 'Statistica: la più verosimile, non necessariamente quella giusta.', 'Esatta: kG = K, senza falsi positivi.'],
      ['Costo', '26 tentativi, qualunque sia il testo.', 'Fino a 2^32 operazioni con la ricerca esaustiva, circa 2^17 con BSGS o il canguro.'],
      ['Dipende dal messaggio?', 'Sì: lingua e lunghezza decidono il successo.', 'No: funziona anche se il messaggio è casuale.'],
      ['Rimedio', 'Nessuno dentro il cifrario: la sostituzione conserva la statistica per costruzione.', 'Allargare lo spazio delle chiavi a n - 1 ≈ 2^256.'],
    ],
    after: [
      'In una frase: l’attacco a Cesare è un problema di stima, quello allo schema giocattolo un problema di ricerca. Il primo usa la statistica del messaggio, il secondo la ignora; il primo può sbagliare, il secondo no; il primo non si ferma allargando lo spazio delle chiavi (la sostituzione monoalfabetica, con 2^88 chiavi, cade allo stesso modo), il secondo sì.',
      'Hanno però un punto in comune: entrambi provano chiavi e riconoscono quella giusta. Contro Cesare provare è banale e riconoscere è il problema; contro lo schema su curva riconoscere è banale (kG = K) e provare è il problema. La sicurezza di un cifrario moderno chiede che entrambe le cose siano difficili: nessun riconoscimento statistico dal cifrato (sezione 2.3), e nessuna ricerca possibile nello spazio delle chiavi.',
    ],
  },
  real: {
    paras: [
      'Contro secp256k1 con una chiave scelta uniformemente fra 1 e n - 1, la ricerca esaustiva richiederebbe in media 2^255 operazioni, e baby-step giant-step e il canguro circa 2^128, il primo con 2^128 punti in memoria. Non è un limite di questi algoritmi: Shoup (1997) ha dimostrato che ogni algoritmo generico, che usa il gruppo solo attraverso le sue operazioni, ha bisogno di Ω(√n) operazioni. Il rho di Pollard raggiunge questo limite senza memoria, ma non fa meglio.',
      'Gli attacchi non generici sfruttano una struttura che secp256k1 non ha. Pohlig-Hellman richiede che l’ordine del gruppo abbia fattori piccoli, e n è primo; MOV e Frey-Rück richiedono un grado di immersione piccolo, e quello di secp256k1 è enorme; l’attacco di Smart richiede una curva anomala, con #E = p, e secp256k1 non lo è. L’unica struttura in più, l’endomorfismo (x, y) → (βx, y), riduce il rho di un fattore √6 (Duursma, Gaudry e Morain, 1999): da 2^128 a circa 2^127 operazioni, come visto nell’esercizio 1 dell’Homework #1.',
      `L’asimmetria è ciò che rende la crittografia possibile. Il proprietario della chiave calcola K = kG con circa 256 raddoppi e 128 somme, un costo che cresce come il logaritmo di n; l’attaccante ha bisogno di circa √n operazioni. Passare da ${KEY_BITS} a 256 bit moltiplica per 8 il lavoro di chi usa la chiave e per 2^112 quello di chi la cerca.`,
      'Per questo "ben configurato" vuol dire anzitutto chiave generata bene: uniforme in [1, n - 1], da un generatore crittografico. Le chiavi deboli trovate nella realtà non erano corte per scelta, ma per un generatore difettoso: 32 bit di seme in Profanity (2022) e nel comando bx seed di Libbitcoin Explorer (Milk Sad, 2023). La curva era sicura, lo spazio delle chiavi effettivo no. Resta un’eccezione: un computer quantistico abbastanza grande risolverebbe il logaritmo discreto in tempo polinomiale con l’algoritmo di Shor, e lì nessuna lunghezza di chiave su curva basterebbe.',
    ],
  },
  weaknesses: {
    intro: 'La consegna chiede di separare le debolezze dovute allo spazio ridotto delle chiavi da quelle del progetto dello schema. La tabella le elenca; due si possono provare qui, sul messaggio della sezione 1.',
    cols: { weakness: 'Debolezza', origin: 'Origine', attack: 'Attacco', fix: 'Rimedio' },
    rows: [
      ['k di 32 bit', 'Spazio delle chiavi', 'Ricerca esaustiva, baby-step giant-step, canguro (4.1-4.3): k dalla sola K, con circa 2^17 operazioni.', 'k uniforme in [1, n - 1].'],
      ['Precalcolo e molti bersagli', 'Spazio delle chiavi', 'Una tabella di passi piccoli, o di punti distinti, costruita una volta serve per ogni chiave dello stesso intervallo, e ogni chiave in più costa meno (Bernstein e Lange, 2012).', 'Come sopra.'],
      ['Nonce riusato', 'Progetto (uso)', 'Tutti i C1 uguali, e C2_i - C2_j = (b_i - b_j)G rivela le differenze fra i byte: un cifrario di Cesare sui byte, rotto con le frequenze (prova qui sotto).', 'Un nonce nuovo per ogni cifratura, dal generatore crittografico.'],
      ['Nonce prevedibile o piccolo', 'Progetto (uso)', 'Chi ricalcola r (da un seme noto, come i nonce riproducibili di questa pagina) o lo trova con baby-step giant-step se è piccolo, calcola S = rK e decifra senza k.', 'Come sopra.'],
      ['Malleabilità', 'Progetto', 'Aggiungere δG a C2 aggiunge δ al byte decifrato, senza conoscere k (prova qui sotto); i blocchi si possono anche scambiare, togliere o duplicare.', 'Un cifrario autenticato, che rifiuta i cifrati modificati (ECIES).'],
      ['Cifrati scelti', 'Progetto', 'Chi può far decifrare un cifrato a piacere manda (C1 + tG, C2 + tK), che cifra lo stesso messaggio con il nonce r + t, e lo legge: lo schema non è sicuro contro attacchi a cifrato scelto (IND-CCA2).', 'Come sopra.'],
      ['Punti non validati', 'Implementazione', 'Se la decifratura non controllasse che C1 sta sulla curva, punti di curve diverse con sottogruppi piccoli rivelerebbero k modulo piccoli primi (attacchi a curva non valida: Biehl, Meyer e Müller, 2000). Questa implementazione rifiuta i punti che non stanno sulla curva.', 'Validare ogni punto ricevuto.'],
      ['Un byte per blocco', 'Progetto', 'Rivela la lunghezza esatta, moltiplica il cifrato per 66, e i blocchi sono indipendenti, come nella modalità ECB.', 'Cifrare l’intero messaggio con una chiave derivata (cifratura ibrida).'],
      ['Messaggi piccoli', 'Progetto, ma innocua', 'Ogni blocco ha solo 256 messaggi possibili, ma cifrarli tutti e confrontare non serve, perché il nonce cambia il cifrato ogni volta. Lo servirebbe in uno schema deterministico, come RSA senza padding.', 'Nessuno: la cifratura probabilistica lo protegge già.'],
    ],
    reuseTitle: 'Prova: lo stesso nonce per ogni byte',
    reuse: (demo) => {
      const a = demo.attack;
      if (!a || !a.candidates.length) return ['Il messaggio non dà candidati validi.'];
      return [
        `Il messaggio della sezione 1 cifrato con un solo nonce: i ${demo.blocks.length} C1 sono ${a.sameC1 ? 'tutti uguali, e lo vede chiunque' : 'diversi'}. Le differenze C2_i - C2_1 = (b_i - b_1)G danno b_i - b_1 con la tabella dei punti, e del messaggio resta ignoto un solo byte, b_1: ${a.range} valori possibili, di cui ${a.valid} danno un testo UTF-8 valido. Le frequenze dei byte nei capitoli di addestramento scelgono il più plausibile:`,
      ];
    },
    reuseResult: 'Il messaggio letto senza k',
    reuseCheck: (ok) => (ok ? 'Coincide con il messaggio originale: nessuna chiave privata, nessun logaritmo discreto difficile. ✓' : 'Non coincide con il messaggio originale: il messaggio è troppo corto o atipico. ✗'),
    augustusTitle: 'Prova: la malleabilità',
    augustus: 'Ogni C2 del cifrato della sezione 1 più G, decifrato con k:',
    augustusFail: 'Il messaggio contiene il byte 255, che più 1 non è più un byte: il blocco non si decifra.',
    augustusAfter: 'Ogni byte è aumentato di 1: le lettere sono diventate le successive, gli spazi punti esclamativi. È il cifrario di Augusto, che secondo Svetonio spostava ogni lettera di un posto, applicato da chi non conosce la chiave a un messaggio che non può leggere.',
    after: [
      'Delle debolezze, solo le prime due vengono dallo spazio ridotto delle chiavi, e scompaiono con k di 256 bit. Le altre sono del progetto o dell’implementazione, e resterebbero con qualunque chiave: è per questo che gli schemi reali non cifrano con ElGamal "nudo", ma con schemi ibridi autenticati come ECIES (da DHIES, Abdalla, Bellare e Rogaway, 2001), sicuri anche contro chi può far decifrare cifrati scelti.',
    ],
  },
  stats: {
    verdict: { reject: 'H₀ rifiutata', notReject: 'H₀ non rifiutata' },
    expected: { reject: 'atteso: rifiuto', notReject: 'atteso: nessun rifiuto', either: 'misura una differenza reale' },
    testLine: testLineIt,
    groups: { corpus: 'Corpus', caesar: 'Cesare', ec: 'Schema su curva', keys: 'Chiavi pubbliche' },
    labels: {
      corpus: { homogeneity: 'Addestramento e test hanno le stesse frequenze delle lettere (χ², 2 × 26)' },
      caesar: {
        uniform: 'Le lettere del cifrato di Cesare sono uniformi sulle 26 (χ²)',
        dependence: 'Lettera del chiaro e lettera del cifrato sono indipendenti (χ², Cesare)',
      },
      ec: {
        uniform: 'I byte di x(C1) e x(C2) sono uniformi sui 256 valori (χ²)',
        parity: 'La y di C2 è dispari con probabilità 1/2 (binomiale)',
        independence: 'Il byte in chiaro e i primi 2 bit di x(C2) sono indipendenti (χ²)',
      },
      keys: {
        small: 'I bit di x(kG) sono monete eque per chiavi di 32 bit: Σz² ~ χ²(256)',
        full: 'I bit di x(kG) sono monete eque per chiavi di 256 bit: Σz² ~ χ²(256)',
      },
    },
  },
  tests: {
    intro: `I test d’ipotesi della pagina, con livello di significatività α = ${IT.num(SIGNIFICANCE, 2)}. A differenza degli homework precedenti, qui alcuni rifiuti sono attesi e voluti: il cifrato di Cesare non è uniforme e dipende dal chiaro, ed è proprio ciò che lo rende attaccabile.`,
    cols: { subject: 'Oggetto', hypothesis: 'Ipotesi nulla H₀', p: 'p-value', verdict: 'Esito', expected: 'Lettura' },
    keysIntro: (s) => `Le chiavi pubbliche: ${IT.int(s.keys.small.N)} chiavi K = kG con k uniforme fra 1 e 2^32 - 1, e altrettante con k uniforme fra 1 e n - 1. Se la restrizione lasciasse un’impronta nelle coordinate, il primo test la vedrebbe.`,
    after: (sum) => [
      `${sum.rejected} test su ${sum.count} rifiutano l’ipotesi nulla, ${sum.asExpected === sum.count ? 'tutti come atteso' : `${sum.asExpected} su ${sum.count} come atteso`}. I rifiuti del cifrario di Cesare sono la sua debolezza (sezione 2.3); quello del corpus misura una differenza reale ma piccola fra capitoli (sezione 3.1). I test sullo schema su curva e sulle chiavi pubbliche non rifiutano nulla, eppure lo schema si rompe in meno di un secondo: i test statistici misurano l’assenza di difetti grossolani nelle uscite, non la difficoltà di invertire la funzione.`,
    ],
  },
  history: {
    intro: 'Dal cifrario di Cesare a ElGamal su curva ellittica, le idee di questa pagina in ordine cronologico, con le due vulnerabilità reali che riproducono lo schema giocattolo.',
    legend: { task: 'usato in questa pagina', context: 'contesto' },
    events: [
      { year: 'I secolo a.C.', task: true, title: 'Il cifrario di Cesare', text: 'Svetonio (Vite dei Cesari, circa 121 d.C.) racconta che Cesare scriveva le lettere riservate sostituendo ogni lettera con quella tre posti più avanti, e che Augusto usava la successiva. Il messaggio di questa pagina è la sua descrizione.' },
      { year: 'IX secolo', task: true, title: 'al-Kindi e l’analisi delle frequenze', text: 'Nel trattato sulla decifrazione dei messaggi crittografici, al-Kindi descrive il metodo della sezione 3: contare le lettere del cifrato e confrontarle con quelle di un testo lungo nella stessa lingua. È la più antica descrizione nota della crittanalisi statistica; il manoscritto, conservato a Istanbul, è stato pubblicato nel 1987.' },
      { year: '1467', task: false, title: 'Alberti', text: 'Leon Battista Alberti descrive il disco cifrante e la sostituzione polialfabetica: cambiare alfabeto durante il messaggio, così che le frequenze non sopravvivano.' },
      { year: '1553-1586', task: false, title: 'Bellaso e Vigenère', text: 'Il cifrario che porta il nome di Vigenère, descritto prima da Giovan Battista Bellaso: un cifrario di Cesare con uno spostamento diverso per ogni lettera, dato da una parola chiave. Resiste per tre secoli.' },
      { year: '1863', task: false, title: 'Kasiski', text: 'Friedrich Kasiski pubblica come trovare la lunghezza della chiave di Vigenère: il cifrato si divide allora in tanti cifrari di Cesare, e ognuno cade con le frequenze.' },
      { year: '1900', task: false, title: 'Pearson', text: 'Karl Pearson introduce il test del χ², il criterio di uno dei metodi della sezione 3.4 e di molti test di questa pagina.' },
      { year: '1920-1922', task: false, title: 'Friedman', text: 'William Friedman definisce l’indice di coincidenza (scritto nel 1920, pubblicato nel 1922): la statistica entra nella crittanalisi come misura, non più come intuizione.' },
      { year: '1949-1951', task: true, title: 'Shannon', text: 'La teoria matematica della segretezza: cifrari perfetti, entropia e distanza di unicità (1949), poi la stima dell’entropia dell’inglese (1951). Sono le grandezze della sezione 3.1.' },
      { year: '1971', task: true, title: 'Baby-step giant-step', text: 'Daniel Shanks, studiando i numeri di classe dei campi quadratici, trova il primo algoritmo in √n per il logaritmo discreto.' },
      { year: '1976', task: false, title: 'Diffie e Hellman', text: 'Nasce la crittografia a chiave pubblica, con lo scambio di chiavi che porta il loro nome: S = rK = kC1 è uno scambio di Diffie-Hellman su curva.' },
      { year: '1978', task: true, title: 'Pollard', text: 'John Pollard pubblica i metodi rho e canguro (lambda) per il logaritmo discreto: √n operazioni, senza tabelle.' },
      { year: '1984-1985', task: true, title: 'Cifratura probabilistica ed ElGamal', text: 'Goldwasser e Micali definiscono la sicurezza semantica e la cifratura probabilistica (1984); Taher ElGamal pubblica lo schema di cifratura e di firma basato sul logaritmo discreto (1985).' },
      { year: '1985-1987', task: true, title: 'Curve ellittiche', text: 'Miller (1985) e Koblitz (1987) propongono le curve ellittiche per la crittografia; Koblitz descrive anche l’analogo di ElGamal su curva e come rappresentare un messaggio con un punto.' },
      { year: '1997-1999', task: false, title: 'I limiti degli attacchi generici', text: 'Shoup dimostra che un algoritmo generico ha bisogno di Ω(√n) operazioni (1997); van Oorschot e Wiener parallelizzano rho e canguro con i punti distinti (1999).' },
      { year: '2000-2001', task: false, title: 'secp256k1 ed ECIES', text: 'SEC 2 pubblica i parametri di secp256k1 (2000); Abdalla, Bellare e Rogaway analizzano DHIES (2001), lo schema ibrido autenticato da cui viene ECIES, il modo corretto di cifrare con una chiave su curva.' },
      { year: '2022', task: true, title: 'Profanity', text: 'Un generatore di indirizzi Ethereum "personalizzati" ricava le chiavi private da un seme di 32 bit. A metà settembre 1inch rende pubblica la debolezza; pochi giorni dopo Wintermute perde circa 160 milioni di dollari. Lo spazio delle chiavi dello schema giocattolo, nella realtà.' },
      { year: '2023', task: true, title: 'Milk Sad', text: 'Il comando bx seed di Libbitcoin Explorer 3.x genera le frasi dei wallet con un Mersenne Twister inizializzato da 32 bit dell’orologio di sistema: i fondi vengono rubati fra giugno e luglio (CVE-2023-39910).' },
    ],
    after: 'Letta in ordine, la storia ripete la stessa lezione due volte. I cifrari classici sono caduti per la statistica, e ogni tentativo di salvarli (più alfabeti, chiavi più lunghe) ha solo spostato più in là il numero di lettere necessarie, finché Shannon ha dato la misura esatta del problema. La crittografia moderna ha risolto quel problema, con cifrati indistinguibili dal caso, e ha spostato la sicurezza sulla difficoltà di un calcolo: ma un calcolo difficile su uno spazio di chiavi piccolo è facile, come hanno scoperto nel 2022 e nel 2023 i proprietari di chiavi generate da 32 bit.',
  },
  conclusion: (s) => [
    `Lo stesso messaggio, cifrato con i due schemi, mostra due modi opposti di fallire. Il cifrario di Cesare cade perché conserva la statistica del testo: con le frequenze dell’inglese e la massima verosimiglianza ${s ? `bastano 20 lettere per ritrovare la chiave nel ${IT.pct(rateAt(s, 'unigram', 20), 0)} dei casi, e con i quadrigrammi 10 lettere per il ${IT.pct(rateAt(s, 'quadgram', 10), 0)}` : 'bastano poche decine di lettere per ritrovare la chiave quasi sempre'}. Lo schema su curva ha un cifrato statisticamente impeccabile, e cade lo stesso, in meno di un secondo, perché la chiave privata ha 32 bit: l’attacco non guarda il messaggio, risolve un logaritmo discreto in un intervallo piccolo.`,
    'Le due lezioni si completano. Uno spazio delle chiavi grande è necessario ma non sufficiente: la sostituzione monoalfabetica ha 2^88 chiavi e si rompe con le frequenze. Un cifrato indistinguibile dal caso è necessario ma non sufficiente: lo schema giocattolo ce l’ha e si rompe con 2^17 operazioni. ElGamal su curva con una chiave di 256 bit ha entrambe le proprietà, e il miglior attacco noto richiede circa 2^128 operazioni.',
    'Resta ciò che nessuna lunghezza di chiave sistema: nonce riusati o prevedibili, cifrati malleabili, punti non validati. Sono errori di progetto e di implementazione, e nella realtà fanno più danni degli algoritmi: le chiavi rubate con Profanity e con Milk Sad stavano su una curva sicura, ma erano state generate male.',
  ],
  methodNames: methodNamesIt,
  attackNames: { exhaustive: 'Ricerca esaustiva', bsgs: 'Baby-step giant-step', kangaroo: 'Canguro' },
  // le legende dei grafici a barre: ogni voce si preme per nascondere la sua parte
  legends: {
    letters: ['conteggi delle lettere', 'attese dalle frequenze del corpus'],
    cipher: ['conteggi delle lettere del cifrato', 'attese dalle frequenze del corpus'],
    bytes: ['conteggi dei byte', 'attesa uniforme'],
    corpus: ['capitoli di addestramento', 'capitoli di test'],
    posterior: ['probabilità a posteriori', 'spostamento più probabile'],
  },
  tips: {
    // a value hidden from the legend (null) is left out of the label
    letter: (letter, count, expected) => `${letter}: ${count} ${count === 1 ? 'volta' : 'volte'}${expected === null ? '' : `, attese ${IT.num(expected, 1)}`}`,
    byte: (b, count, expected) => `Byte ${b}: ${IT.int(count)} volte${expected === null ? '' : `, attese ${IT.num(expected, 1)}`}`,
    bytes: (from, to, min, max, expected) => `Byte da ${from} a ${to}: da ${IT.int(min)} a ${IT.int(max)} volte${expected === null ? '' : `, attese ${IT.num(expected, 1)} ciascuno`}`,
    frequency: (letter, training, test) => `${letter}: ${IT.pct(training, 2)} in addestramento${test === null ? '' : `, ${IT.pct(test, 2)} nel test`}`,
    shift: (s, p, text) => `s = ${s}: probabilità ${IT.prob(p)}; "${text.slice(0, 32)}${text.length > 32 ? '...' : ''}"`,
    success: (L, n, rate, interval, bound) => {
      const parts = [rate !== null && `successo ${IT.pct(rate)} (95%: ${IT.pct(interval[0])}-${IT.pct(interval[1])})`, bound !== null && `limite di Chernoff ${IT.pct(bound)}`].filter(Boolean);
      return parts.length ? `${L} ${L === 1 ? 'lettera' : 'lettere'}, ${n} brani: ${parts.join('; ')}` : null;
    },
    methods: (L, rates) => {
      const parts = rates.map((r, i) => r !== null && `${Object.values(methodNamesIt)[i]} ${IT.pct(r)}`).filter(Boolean);
      return parts.length ? `${L} ${L === 1 ? 'lettera' : 'lettere'}: ${parts.join(', ')}` : null;
    },
    scaling: (bits, means) => (means.some((m) => m !== null) ? `${bits} bit: ${means.map((m, i) => (m === null ? null : `${['ricerca esaustiva', 'BSGS', 'canguro'][i]} ${IT.int(m)}`)).filter(Boolean).join(', ')} operazioni in media` : null),
  },
  download: {
    title: 'Scarica il codice',
    text: 'Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese: dopo aver estratto l’archivio si apre con un doppio clic su index.html, anche offline. Con node homework2a.js stampa nel terminale lo schema, il cifrario di Cesare, gli attacchi e le statistiche; --key, --message, --shift e --random-nonces cambiano l’input.',
    contents: 'Contenuto: index.html, style.css, homework2a.js (schemi, attacchi, corpus e statistiche), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework2',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'Uno schema giocattolo su curva ellittica e il cifrario di Cesare: cifratura, crittanalisi statistica e attacchi.',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
    noscript: 'Questo programma ha bisogno di JavaScript.',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', ',', 'n/a', { years: 'years', days: 'days', hours: 'hours', minutes: 'minutes', seconds: 'seconds' }, '×');

/** The line of numbers under a hypothesis test, whatever its kind. */
function testLineEn(t) {
  const F = EN;
  switch (t.kind) {
    case 'chi2':
      return t.classes === undefined
        ? `Σz² = ${F.num(t.chi2, 1)}, χ² with ${t.df} degrees of freedom, p = ${F.pval(t.pValue)}`
        : `χ² = ${F.num(t.chi2, 1)} over ${t.classes} classes (${t.df} degrees of freedom), p = ${F.pval(t.pValue)}`;
    case 'binomial':
      return `${F.int(t.successes)} of ${F.int(t.trials)} = ${F.pct(t.rate, 2)} (expected ${F.pct(t.expectedRate, 2)}), z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'independence':
      return `χ² = ${F.num(t.chi2, 1)} on a ${t.rows} × ${t.cols} table (${t.df} degrees of freedom, smallest expected count ${F.num(t.minExpected, 1)}), Cramér's V = ${F.num(t.cramerV, 3)}, p = ${F.pval(t.pValue)}`;
    default:
      return `p = ${F.pval(t.pValue)}`;
  }
}

const methodNamesEn = {
  top: 'Most frequent letter',
  chi2: 'Pearson’s χ²',
  unigram: 'Maximum likelihood',
  bigram: 'Bigrams',
  quadgram: 'Quadgrams',
  dictionary: 'Exhaustive search with a dictionary',
};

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
    scheme: '1. TASK: the toy scheme on secp256k1, encrypting and decrypting',
    input: '1.1 Private key, message and nonces',
    keys: '1.2 Key generation',
    encrypt: '1.3 Encryption',
    decrypt: '1.4 Decryption',
    roles: '1.5 The role of the keys',
    verify: '1.6 Checks',
    caesar: '2. The Caesar cipher and the two schemes compared',
    caesarCipher: '2.1 Encrypting and decrypting the same message',
    compare: '2.2 Procedures and key spaces',
    properties: '2.3 The statistical properties of the two ciphertexts',
    cryptanalysis: '3. Statistical cryptanalysis of the Caesar cipher',
    corpus: '3.1 The corpus and the language models',
    algorithm: '3.2 The algorithm: maximum likelihood',
    lengths: '3.3 Ciphertexts of different lengths',
    methods: '3.4 Exhaustive search, frequencies and n-grams compared',
    limits: '3.5 Effectiveness and limitations',
    attack: '4. The attack on the toy scheme',
    exhaustive: '4.1 Exhaustive search',
    bsgs: '4.2 Baby-step giant-step',
    kangaroo: '4.3 Pollard’s kangaroo method',
    scaling: '4.4 The cost as the key grows',
    differences: '4.5 Two attacks compared',
    real: '4.6 Why it fails against properly configured ECC',
    weaknesses: '4.7 Other attacks: key space or design?',
    tests: '5. Summary of the statistical tests',
    history: '6. Historical context',
    conclusion: '7. Conclusions',
  },
  assignment: {
    intro: [
      'The assignment has three parts. The first asks to encrypt and decrypt a message with the toy scheme based on secp256k1 from the previous homework, describing the steps of the algorithm and the role of the keys; then to encrypt the same message with the Caesar cipher and to compare the two schemes: encryption and decryption procedures, key spaces, statistical properties. The second asks to break the Caesar cipher with statistics: given a large enough corpus in a known language, an algorithm that recovers the key from the distribution of letters, tested on texts of different lengths and, optionally, compared with exhaustive search, letter-frequency analysis and n-gram scoring. The third asks to break the toy scheme by exploiting the restricted space of private keys, to compare this attack with the statistical one, to explain why it would not work against properly configured elliptic-curve cryptography and, optionally, to tell the weaknesses due to the restricted key space from those of the scheme’s design.',
      `The scheme "of Part 1" needs to be made precise. Exercise 1 of Homework #1 computed K = kG on toy curves (y² = x³ + 7 over F_17, as the parameters of that assignment required, and over somewhat larger prime fields); Exercise 2 used secp256k1 with 256-bit keys, without encrypting anything. The scheme this assignment assumes lies in between: the real curve, secp256k1, with the private key restricted to a small range, here the integers from 1 to 2^${KEY_BITS} - 1; and, to encrypt, the standard method for a key pair K = kG, elliptic-curve ElGamal. Section 1 defines it and uses it.`,
      'The page follows the order of the assignment: section 1 encrypts and decrypts with the toy scheme, section 2 with the Caesar cipher and compares the two ciphertexts, section 3 breaks the Caesar cipher with the statistics of an English corpus, section 4 breaks the toy scheme with three discrete-logarithm algorithms and discusses why the same attack is not enough against a real key. Section 5 sums up the statistical tests, section 6 places the ideas in time and section 7 draws the conclusions. Every number is computed in the browser, and the downloadable program prints the same ones. The charts move: they zoom (ctrl + wheel, or a rectangle dragged; double click for the whole chart again), the bars by groups too, and the curves that follow the length of the message or of the key are drawn point by point.',
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As it was assigned.',
  },
  scheme: {
    intro: [
      'The scheme is elliptic-curve ElGamal, proposed by Koblitz in 1987 from ElGamal’s scheme of 1985, on the secp256k1 curve of Bitcoin and Ethereum. The receiver picks a private key k and publishes K = kG. To encrypt, the sender turns every byte of the message into a point M = bG, draws a random number r (the nonce) and sends the pair C1 = rG, C2 = M + rK. The receiver computes kC1 = k·rG = r·kG = rK, subtracts it from C2 and gets M back, and from M the byte. Whoever knows neither r nor k sees two points that, as far as anyone knows, cannot be told from random points.',
      `Compared with a real scheme there are two simplifications, both on purpose. The private key has at most ${KEY_BITS} bits instead of 256: this is the restriction of the assignment, which section 4 exploits. And every byte is encrypted on its own, with its own nonce: it costs 66 bytes of ciphertext for every byte of message, but makes the comparison with the Caesar cipher, which works one letter at a time, direct.`,
    ],
    formulasTitle: 'The scheme in three steps',
    formulas: [
      `Key generation      k drawn at random in [1, 2^${KEY_BITS} - 1]; K = kG`,
      'Encrypting byte b   M = bG; a fresh r in [1, n - 1];',
      '                    C1 = rG, S = rK, C2 = M + S',
      'Decryption          S = kC1 (= rK); M = C2 - S; b such that bG = M',
    ].join('\n'),
    stale: 'Values of the last valid input: the fields in 1.1 contain an error.',
  },
  input: {
    intro: 'The starting private key was drawn once and for all with a cryptographic generator; the message is the sentence in which Suetonius describes the Caesar cipher (Life of Julius Caesar, 56, in J. C. Rolfe’s English translation of 1914). Whoever opens the page sees the same values, and node homework2a.js prints the same numbers. Key and message can be changed, and every section follows, attacks included.',
    keyLabel: `Private key k (from 1 to ${EN.big(KEY_MAX)})`,
    keyHint: `An integer of at most ${KEY_BITS} bits, in decimal digits. With a small key, for example 1000, even the exhaustive search of section 4.1 finds it.`,
    randomKey: 'Random key',
    keyError: {
      empty: 'Type a key.',
      notInteger: (t) => `"${t}" is not an integer written in decimal digits.`,
      range: `The key goes from 1 to ${EN.big(KEY_MAX)} = 2^${KEY_BITS} - 1.`,
    },
    messageLabel: `Message (at most ${MESSAGE_MAX_BYTES} bytes of UTF-8)`,
    messageHint: (bytes) => `${bytes} of ${MESSAGE_MAX_BYTES} bytes: every byte becomes a block of the ciphertext. Accented letters take two bytes.`,
    messageError: {
      empty: 'Type a message.',
      tooLong: (bytes) => `The message takes ${bytes} bytes in UTF-8: at most ${MESSAGE_MAX_BYTES}.`,
    },
    noncesLabel: 'Nonces',
    nonces: { seeded: 'Reproducible', random: 'Random' },
    reroll: 'New random nonces',
    noncesHint: 'The reproducible nonces come from SHA-256 of a fixed seed, so that the page and the terminal show the same ciphertext; for the same reason anyone can recompute them, which is one of the weaknesses of section 4.7. The random nonces come from the browser’s cryptographic generator: the ciphertext changes with every draw, the decrypted message does not.',
    cipherNow: ({ mode, draw, total, digest, ok }) =>
      mode === 'random'
        ? `Draw ${EN.int(draw)}: the ciphertext of section 1.3, ${EN.int(total)} bytes, has SHA-256 ${digest} and changes with every draw; decrypted with k, it ${ok ? 'still gives the message' : 'does not give the message'}.`
        : `The ciphertext of section 1.3, ${EN.int(total)} bytes, has SHA-256 ${digest}: with the reproducible nonces it is always the same, here and in the terminal.`,
    defaultBadge: (pk) => `Starting values: the key drawn for this homework, the sentence of Suetonius and the reproducible nonces. Expected public key, also computed with the ethers 6.13.5 library: ${pk}.`,
    customBadge: 'Values different from the starting ones.',
    restore: 'Restore the starting values',
    stale: 'While a field contains an error, the sections that depend on it keep its last valid value.',
  },
  keys: {
    intro: [
      'The private key k is an integer; the public key is the point K = kG, computed with the scalar multiplication of Exercise 1 of Homework #1, here on the 256-bit numbers of secp256k1. Computing K from k costs at most 64 point additions with a precomputed table of multiples of G; going back from K to k is the discrete logarithm problem.',
      `On secp256k1, with k chosen between 1 and n - 1, the best known attack takes about 2^128 operations. With a ${KEY_BITS}-bit k, as here, about 2^17 are enough (section 4): the curve is the same, only the set in which k must be searched changes.`,
    ],
    kLabel: 'Private key k (decimal)',
    hexLabel: 'k in hexadecimal',
    binaryLabel: (bits) => `k in binary: ${bits} significant bits of ${KEY_BITS}`,
    xLabel: 'Abscissa x of K',
    yLabel: 'Ordinate y of K',
    compressedLabel: (even) => `K in compressed form (SEC 1): ${even ? '02, y even' : '03, y odd'}, then x`,
    onCurve: (ok) => (ok ? 'K satisfies y² = x³ + 7 (mod p): it is a point of the curve. ✓' : 'K is not a point of the curve. ✗'),
    reference: (ok) => (ok ? 'It matches the public key computed with ethers 6.13.5. ✓' : 'It does not match the public key computed with ethers 6.13.5. ✗'),
    after: [
      `The public key does not betray its origin: the x and y of K look like random 256-bit numbers even when k has only ${KEY_BITS} bits, and the test of section 2.3 cannot tell the public keys of small private keys from those of 256-bit private keys. The flaw of the toy scheme is not statistical but algebraic: K = kG with a small k.`,
    ],
  },
  encrypt: {
    intro: [
      'The message becomes a sequence of bytes (UTF-8), and every byte b becomes the point M = bG: byte 0 is the point at infinity, byte 255 is 255G. For every byte a nonce r is drawn, an integer between 1 and n - 1, and C1 = rG and the shared point S = rK are computed; the ciphertext of the byte is the pair (C1, C2 = M + S), 66 bytes in compressed form.',
      'The nonce is used once and forgotten: whoever knew it would compute S = rK from K, which is public, and decrypt the block. C1 = rG carries it without revealing it, because recovering r from C1 is again a discrete logarithm, and with a 256-bit r a hard one.',
    ],
    tableTitle: 'The blocks of the ciphertext',
    cols: { position: '#', byte: 'Byte', r: 'Nonce r', C1: 'C1 = rG', C2: 'C2 = bG + rK' },
    size: ({ bytes, total }) => `${EN.int(bytes)} bytes of message, ${EN.int(bytes)} blocks, ${EN.int(total)} bytes of ciphertext.`,
    after: [
      'The same byte encrypted twice gives two different blocks, because the nonce changes: all the "e"s of the message have a different ciphertext. This is probabilistic encryption (Goldwasser and Micali, 1984), the property the Caesar cipher lacks and section 2.3 measures.',
    ],
  },
  decrypt: {
    intro: [
      'The receiver knows k and nothing else. For every block it computes S = kC1, which equals rK because kC1 = k(rG) = r(kG) = rK; it subtracts S from C2 and gets M = bG. What is left is to find b, again a discrete logarithm, but an easy one: b has only 256 values, and a table of the points 0G, ..., 255G, built once, gives it with a lookup.',
      `With a ${KEY_BITS}-bit k, kC1 costs about thirty doublings and fifteen additions: the small key makes decryption fast too. It is its only advantage, and security pays for it.`,
    ],
    firstTitle: 'The first block, step by step',
    labels: {
      C1: 'C1, received',
      C2: 'C2, received',
      S: 'S = kC1',
      M: 'M = C2 - S',
    },
    decoded: (b, c) => (b < 0 ? 'M is not bG for any byte: the block does not decrypt. ✗' : `M = ${b}G: byte ${b}, "${c}". ✓`),
    sameS: (ok) => (ok ? 'kC1 equals the point rK computed by the sender. ✓' : 'kC1 does not equal rK. ✗'),
    resultLabel: 'The decrypted message',
    check: (ok) => (ok ? 'The decrypted message matches the original. ✓' : 'The decrypted message does not match the original. ✗'),
  },
  roles: {
    intro: 'Every value of the scheme has an owner and a purpose, and each, if it leaks, does a different kind of damage.',
    cols: { value: 'Value', who: 'Who knows it', purpose: 'What it is for', leak: 'If it leaks' },
    rows: [
      {
        value: 'k, private key',
        who: 'The receiver only.',
        purpose: 'Decrypting: S = kC1.',
        leak: 'Anyone decrypts every message, past and future, encrypted with K.',
      },
      {
        value: 'K = kG, public key',
        who: 'Everyone.',
        purpose: 'Encrypting: S = rK. Anyone can write to the receiver.',
        leak: 'It is public by design: it protects k as long as the discrete logarithm is hard, and with a small k it is not.',
      },
      {
        value: 'r, nonce',
        who: 'The sender only, for the time of one block.',
        purpose: 'Making encryption probabilistic; C1 = rG carries it without revealing it.',
        leak: 'Whoever knows r computes S = rK and decrypts that block. A reused or predictable nonce breaks the scheme even with a safe k (section 4.7).',
      },
      {
        value: 'S = rK = kC1, shared secret',
        who: 'Sender and receiver.',
        purpose: 'The mask that hides M: C2 = M + S. It is an elliptic-curve Diffie-Hellman exchange.',
        leak: 'It decrypts that block, and only that one.',
      },
      {
        value: 'M = bG, encoding',
        who: 'It is not a secret.',
        purpose: 'Bringing the byte into the group of points, where S can be added.',
        leak: 'Nothing: the table of the 256 points is public.',
      },
      {
        value: 'p, n, G, curve parameters',
        who: 'Everyone.',
        purpose: 'Fixing the group in which everything is computed.',
        leak: 'Nothing: they are public by design.',
      },
    ],
    after: 'The difference from the Caesar cipher is already here. Caesar has a single key, which encrypts and decrypts and must stay secret for both; the curve scheme has two, and the one that encrypts can be published. The price of the asymmetry is a hard problem to rest on: the discrete logarithm, which the 32-bit restriction makes easy.',
  },
  verify: {
    intro: 'Everything is written from scratch, with no libraries. Before trusting the numbers, the page compares them with known values: the test vectors of SHA-256 (FIPS 180-4), some multiples of G computed with ethers 6.13.5 (each computed both with the precomputed table and by doublings and additions), nG = O, which says that G has order n, and the round trip of both ciphers on the starting message.',
    summary: (ok, n) => `${ok} of ${n} checks passed.`,
    details: (n) => `The ${n} checks`,
    groups: { sha256: 'SHA-256 (FIPS 180-4)', curve: 'secp256k1', scheme: 'Toy scheme', caesar: 'Caesar cipher' },
    cols: { check: 'Check', expected: 'Expected value', result: 'Result' },
    ok: 'passed',
    failed: 'failed',
  },
  caesar: {
    intro: [
      'The second part of the assignment: the same message with the Caesar cipher, and the comparison between the two schemes.',
    ],
  },
  caesarCipher: {
    intro: [
      `The Caesar cipher moves every letter s places forward in the alphabet, starting again from A after Z: with s = ${DEFAULT_SHIFT}, the shift Suetonius attributes to Caesar, A becomes D, B becomes E, ..., Z becomes C. Decrypting means moving back by the same s places. In formulas, with the letters numbered from 0 (A) to 25 (Z): c = (p + s) mod 26 and p = (c - s) mod 26.`,
      'Here upper and lower case are kept, and anything that is not a letter from A to Z (spaces, punctuation, digits, accented letters) stays as it is, as in most textbook implementations.',
    ],
    shiftLabel: 'Shift s (from 0 to 25)',
    shiftHint: 'With s = 0 the text stays in the clear; s and 26 - s undo each other.',
    shiftError: {
      empty: 'Type a shift.',
      notInteger: (t) => `"${t}" is not an integer written in digits.`,
      range: 'The shift goes from 0 to 25.',
    },
    tableTitle: 'The substitution table',
    plainRow: 'Plain',
    cipherRow: 'Cipher',
    cipherLabel: 'The encrypted message',
    decryptedLabel: 'The decrypted message',
    check: (ok) => (ok ? 'The decrypted message matches the original. ✓' : 'The decrypted message does not match the original. ✗'),
    top: (f) =>
      f.top
        ? `The ciphertext has the same length, the same spaces and the same punctuation as the message, and every letter is always replaced by the same one: "${f.top.letter}", the most frequent letter of the message (${f.top.count} times out of ${f.letters}), always becomes "${f.top.image}".`
        : 'The message contains no letters from A to Z: the Caesar cipher leaves it as it is.',
    stale: 'Values of the last valid shift: the field contains an error.',
  },
  compare: {
    intro: 'The table compares the two schemes and, for reference, what is really used to encrypt with an elliptic-curve key.',
    cols: ['', 'Caesar cipher', 'Toy scheme (EC-ElGamal, 32-bit k)', 'Properly configured ECC (ECIES)'],
    rows: (size) => [
      ['Kind', 'Symmetric: the same key encrypts and decrypts.', 'Asymmetric: K encrypts, k decrypts.', 'Asymmetric for the key, symmetric for the message (hybrid encryption).'],
      ['Group', 'The integers modulo 26, with addition.', 'The points of secp256k1, with point addition; order n ≈ 2^256.', 'The same.'],
      ['Encryption', 'c = p + s (mod 26), letter by letter, deterministic.', 'C1 = rG, C2 = bG + rK, byte by byte, with a fresh nonce for every byte.', 'An ephemeral point rG, the secret rK passed through a key derivation function, and an authenticated cipher (AES-GCM, ChaCha20-Poly1305) over the whole message.'],
      ['Decryption', 'p = c - s (mod 26).', 'S = kC1, M = C2 - S, then the table of the 256 points.', 'S = k·rG, the same derivation, and the check of the tag before decrypting.'],
      ['Key space', '26 shifts, one of which (0) does not encrypt: log2 26 ≈ 4.7 bits.', `2^${KEY_BITS} - 1 private keys: ${KEY_BITS} bits, but about 16 bits of security against baby-step giant-step and the kangaroo.`, 'n - 1 ≈ 2^256 keys: about 128 bits of security.'],
      ['Ciphertext length', 'The same as the message.', `66 bytes per byte of message: here ${EN.int(size.bytes)} bytes become ${EN.int(size.total)}.`, 'The message plus 33 bytes (the ephemeral point) and 16 of tag.'],
      ['The same letter twice', 'Always gives the same letter.', 'Gives two different blocks.', 'Gives different ciphertexts.'],
      ['What leaks', 'Letter frequencies, word lengths, spaces, punctuation, repeated letters.', 'The exact length in bytes.', 'The length of the message.'],
      ['Integrity', 'None.', 'None: the ciphertext is malleable (section 4.7).', 'The tag rejects every modified ciphertext.'],
      ['Best attack', 'Statistical, from the ciphertext alone: a few letters are enough (section 3).', 'Algebraic, from the public key alone: about 2^17 operations (section 4).', 'Algebraic: about 2^128 operations, out of reach.'],
    ],
    after: [
      'The similarities are structural. Both encrypt by adding an element of a group to the plaintext and decrypt by subtracting it: Caesar adds s in the group of the integers modulo 26, the curve scheme adds S = rK in the group of points. Both work one symbol at a time, and in both the key lies in a set that can be listed: 26 elements in one case, about 4.3 billion in the other. In both, decrypting with the wrong key gives nonsense, and the attacker needs a way to recognize the right one.',
      'The differences lie in three places. The key: Caesar has a single secret key that encrypts and decrypts; the curve scheme separates who can encrypt (anyone, with K) from who can decrypt (only the holder of k), and it is this asymmetry that requires a hard problem such as the discrete logarithm. The translation: Caesar always uses the same one, s, while the curve scheme uses a new one for every byte, S = rK with a random r; it is the difference between a substitution cipher and a one-time pad in the group of points, and section 4.7 shows that reusing r is enough to fall back to a Caesar cipher on bytes. And the key space: 26 against 2^32, and above all against 2^256 in a real scheme.',
    ],
  },
  properties: {
    intro: [
      'The assignment asks to compare the statistical properties too. The Caesar cipher is a fixed permutation of the alphabet: the letter frequencies of the ciphertext are those of the plaintext, rotated by s places. The curve scheme is probabilistic: the ciphertext of every byte is a pair of points that, statistically, does not depend on the byte.',
    ],
    lettersChart: 'The letters of the message: counts (bars) and expected counts from the frequencies of the corpus of section 3 (dashed)',
    cipherChart: (shift) => `The letters of the Caesar ciphertext (bars), with the same expected counts (dashed): the same profile, shifted by ${shift} ${shift === 1 ? 'place' : 'places'}`,
    sampleIntro: (s) => `A short message is too little for tests. For those, the first ${EN.int(s.ciphers.bytes)} bytes of the test chapters of the corpus (section 3.1), ${EN.int(s.ciphers.plain.letters)} letters, are encrypted with both schemes: with Caesar (s = ${s.ciphers.shift}) and with the toy scheme, with the starting key and reproducible nonces from a seed other than that of section 1.`,
    bytesChart: (s) => `The bytes of the abscissas x(C1) and x(C2) of the curve ciphertext: ${EN.int(s.ciphers.ec.counts.reduce((a, b) => a + b, 0))} bytes, counts (bars) and uniform expectation (dashed)`,
    tableTitle: 'Entropy and index of coincidence',
    cols: { text: 'Text', symbols: 'Symbols', entropy: 'Entropy (bits per symbol)', ic: 'Index of coincidence' },
    rowNames: { plain: 'Plaintext (letters)', caesar: 'Caesar ciphertext (letters)', ec: 'Curve ciphertext (bytes of x(C1) and x(C2))' },
    entropyCell: (v, max) => `${EN.num(v, 3)} of ${EN.num(max, 3)}`,
    icCell: (v, uniform) => `${EN.num(v, 5)} (uniform: ${EN.num(uniform, 5)})`,
    repeated: (s) => {
      const r = s.ciphers.repeated;
      const letter = 'abcdefghijklmnopqrstuvwxyz'[r.letter];
      return `The letter "${letter}" occurs ${r.occurrences} times in the text: the Caesar cipher turns it ${r.occurrences} times into the same letter (${r.caesarDistinct} distinct ${r.caesarDistinct === 1 ? 'ciphertext' : 'ciphertexts'}), the curve scheme into ${r.ecDistinct} blocks, all different.`;
    },
    explain: (s) => [
      `The entropies and the indices of coincidence of the plaintext and of the Caesar ciphertext are identical, not about equal: a permutation of the symbols does not change the distribution, it renames its values. This is why the index of coincidence (Friedman, 1922) tells that a text is encrypted with a single substitution, but not which one: the key is found by comparing the frequencies with those of the language (section 3). The tests confirm it: the letters of the ciphertext are anything but uniform, and the ciphertext letter depends entirely on the plaintext letter (Cramér's V = ${EN.num(s.ciphers.caesar.dependence.cramerV, 3)}).`,
      `The curve ciphertext has an entropy of ${EN.num(s.ciphers.ec.entropy, 4)} bits per byte out of 8 and an index of coincidence of ${EN.num(s.ciphers.ec.ic, 5)}, against 1/256 ≈ ${EN.num(1 / 256, 5)} for uniform bytes: the frequencies of the plaintext are gone, and the tests find neither a departure from uniformity nor a dependence on the encrypted byte. It is not luck: under the decisional Diffie-Hellman assumption (DDH) on secp256k1, (rG, M + rK) cannot be told from a pair of random points whatever M is (Tsiounis and Yung, 1998). The tests cannot prove it; they can only fail to refute it.`,
      'Two caveats. The curve ciphertext is not uniform in every byte: the first byte of a compressed point is 02 or 03, the parity of y, which is why the tests use the abscissas and check the parity separately. And the indistinguishability holds against whoever does not know k: with a 32-bit k, anyone who computes it (section 4) makes the ciphertext transparent. The statistics of the ciphertext are perfect and the security is nil: the security of a public-key scheme cannot be seen in its ciphertexts.',
    ],
  },
  cryptanalysis: {
    intro: [
      'The second part: recovering the key of the Caesar cipher from the ciphertext alone, with the statistics of a corpus in a known language.',
    ],
  },
  corpus: {
    intro: [
      'The corpus is Lewis Carroll’s Alice’s Adventures in Wonderland (1865), in the public domain, in the Project Gutenberg transcription (eBook #11): 12 chapters in English. To measure the attack on text it has never seen, the chapters have three roles, as in a statistical learning experiment: chapters I-VII estimate the models, VIII-IX choose the amount of smoothing (validation), and the attack is measured on X-XII (test), never used before. The final models use all of chapters I-IX.',
    ],
    chaptersTitle: 'The chapters and their role',
    cols: { number: 'Ch.', title: 'Title', letters: 'Letters', role: 'Role' },
    roles: { fit: 'estimation', validation: 'validation', test: 'test' },
    chart: (s) => `Letter frequencies: training chapters (${chapterRange(SPLIT.training)}, ${EN.int(s.corpus.training.letters)} letters, bars) and test chapters (${chapterRange(SPLIT.test)}, ${EN.int(s.corpus.test.letters)} letters, dashed)`,
    facts: (s) => [
      `In the training chapters the most frequent letter is "${'abcdefghijklmnopqrstuvwxyz'[s.models.top]}" (${EN.pct(s.models.q[s.models.top])}), the entropy of the letters is ${EN.num(s.corpus.training.entropy, 3)} bits out of a maximum of log2 26 ≈ ${EN.num(Math.log2(26), 3)}, and the index of coincidence is ${EN.num(s.corpus.training.ic, 4)}, against 1/26 ≈ ${EN.num(1 / 26, 4)} for uniform letters: the distance between the two is the redundancy the attack exploits.`,
      `The χ² test rejects homogeneity between training and test: chapters ${chapterRange(SPLIT.test)}, with more dialogue and new characters (the King, the Queen, the trial), have significantly different frequencies (p = ${EN.pval(s.corpus.homogeneity.pValue)}). But the difference is small: the total variation distance between the two distributions is ${EN.pct(s.corpus.tvd)}, and Cramér's V ${EN.num(s.corpus.homogeneity.cramerV, 3)}. With a hundred thousand letters even a tiny difference becomes significant: statistical significance and practical relevance are two different things, and what matters to the attack is the second. A corpus is not the language, it is a sample with its own style; whether the models hold on chapters other than those they were estimated on is exactly what section 3.3 measures.`,
    ],
    modelsIntro: [
      'Besides the frequencies of single letters, the attack can use sequences: an n-gram model estimates the probability of every letter given the n - 1 before it, that is, a Markov chain of order n - 1. Raw counts are not enough: with eighty thousand letters many of the 456,976 possible quadgrams never occur, and a model giving them probability zero would discard even the right text at its first unusual sequence.',
      'The probabilities are therefore smoothed toward the model of lower order: a context seen often counts for its own counts, one seen rarely borrows from the shorter context, and one never seen falls back on it. It is the posterior mean under a Dirichlet prior centred on the lower order and worth β observations. Additive smoothing, more common, would give an unseen context the uniform distribution: the very unusual contexts that a wrong decryption produces would receive generous probabilities, and the quadgrams would lose much of their advantage. β is chosen on the validation chapters, by minimizing the cross-entropy.',
    ],
    formula: [
      'P_n(x | h) = ( c(h x) + β · P_(n-1)(x | h′) ) / ( c(h) + β )',
      'h = the n - 1 letters before; h′ = h without the oldest; P_0(x) = 1/26',
      'cross-entropy  H = -(1/N) Σ log2 P(x_t | context)   [bits per letter]',
    ].join('\n'),
    modelsTitle: 'The models, measured on the test chapters',
    modelCols: { order: 'Order', beta: 'Chosen β', crossEntropy: 'Cross-entropy (bits/letter)', redundancy: 'Redundancy D (bits/letter)', unicity: 'Unicity distance (letters)' },
    orderName: (n) => ['single letters', 'bigrams', 'trigrams', 'quadgrams'][n - 1],
    after: (s) => [
      `The cross-entropy falls from ${EN.num(s.models.crossEntropy[0], 2)} bits per letter with the frequencies alone to ${EN.num(s.models.crossEntropy[3], 2)} with quadgrams: more context, less uncertainty about each letter. Shannon (1951) estimated for English, with long contexts, between 0.6 and 1.3 bits per letter; the difference is the part of the language that four letters cannot see. For single letters the choice of β makes no difference (the validation entropies differ in the sixth digit), because every letter occurs thousands of times.`,
      `The redundancy D = log2 26 - H is what makes the attack possible. Shannon’s unicity distance (1949), U = H(K)/D = log2 26 / D, estimates how many ciphertext letters are needed for a single key to give a plausible text: about ${EN.num(s.models.unicity[0], 1)} with the frequencies alone, about ${EN.num(s.models.unicity[3], 1)} with quadgrams. Section 3.4 shows that the lengths at which the attack becomes reliable have just this order of magnitude.`,
    ],
  },
  algorithm: {
    intro: [
      'The algorithm: for each of the 26 shifts s, decrypt and measure how much the result looks like English; pick the most plausible shift. The natural criterion is the likelihood. If the letters of the plaintext were independent with the frequencies q of the corpus, the probability of observing the ciphertext under the key s would be the product of the q of the decrypted letters; the shift that maximizes it is the maximum-likelihood estimator of the key, and with a uniform prior on the key also the Bayes estimator that, under that model, minimizes the probability of error.',
      'In practice the 26 counts n_x of the ciphertext are enough: decrypting with s turns the cipher letter x + s into x, and the log-likelihood is a sum of 26 terms, 26 × 26 operations whatever the length of the text.',
    ],
    formula: [
      'ŝ = argmax_s  Σ_i log q(c_i - s)  =  argmax_s  Σ_x n_(x+s) · log q(x)',
      'P(s | ciphertext) = exp(ℓ(s)) / Σ_t exp(ℓ(t))     (uniform prior on the key)',
    ].join('\n'),
    liveTitle: 'The attack on the Caesar ciphertext of the message',
    live: (crack, shift) =>
      crack.key === null
        ? 'The ciphertext contains no letters, or several shifts tie: the likelihood does not choose.'
        : `Over ${crack.letters} letters, the most likely shift is s = ${crack.key}, with posterior probability ${EN.prob(crack.posterior[crack.key])}${crack.key === shift ? ': it is the one used in 2.1. ✓' : `, but s = ${shift} was used in 2.1: with so few letters the attack fails. ✗`}`,
    posteriorChart: 'Posterior probability of the 26 shifts, with the most probable one highlighted',
    candidatesTitle: 'The five most probable shifts',
    candidateCols: { shift: 's', perLetter: 'Log-likelihood per letter', posterior: 'Posterior probability', text: 'Decryption' },
    fit: (checks) =>
      checks === null
        ? []
        : [
          `Check: do the letters decrypted with s = ${checks.best.shift} follow the frequencies of English? The χ² goodness of fit gives p = ${EN.pval(checks.best.test.pValue)}: ${checks.best.test.verdict === 'reject' ? 'rejected, the text is unusual for English' : 'not rejected, the text is compatible with English'}.${checks.second ? ` With the second most probable shift, s = ${checks.second.shift}, p = ${EN.pval(checks.second.test.pValue)}: ${checks.second.test.verdict === 'reject' ? 'rejected' : 'not rejected'}.` : ''}`,
        ],
    pending: 'The attack uses the models of section 3.1, still being computed.',
    after: [
      'Pearson’s χ², often used for the same purpose, minimizes Σ (n_x(s) - L q_x)² / (L q_x): it measures the same distance between observed and expected frequencies, but weighs rare letters heavily (an unexpected "z" sends the χ² up), and on short texts it fails more often than the likelihood (section 3.4).',
      'The weakness of the Caesar cipher is not just the number of keys: it is that the substitution preserves the statistics of the text. Every letter of the ciphertext carries a little information about the key, and the likelihood adds it up.',
    ],
  },
  lengths: {
    intro: (s) => [
      `To measure its effectiveness, the algorithm was tried on the test chapters, which it has never seen: for every length L from ${LENGTHS[0]} to ${LENGTHS[LENGTHS.length - 1]} letters, up to ${EN.int(SAMPLES.maxTrials)} disjoint passages of L consecutive letters, each encrypted with a random shift (seed ${EXPLORE_SEED}). A trial counts 1 if the key found is right, 1/t if it is among t keys tied for best (the probability of guessing it by drawing among them), 0 otherwise. With long passages there are fewer disjoint ones (${s.caesar.trials[s.caesar.trials.length - 1]} of ${LENGTHS[LENGTHS.length - 1]} letters), and the 95% confidence intervals, Wilson’s, are wider.`,
    ],
    chart: 'Maximum likelihood on the letter frequencies: success rate by ciphertext length (logarithmic axis)',
    legend: ['Success rate, with the 95% confidence interval', 'Chernoff’s lower bound for independent letters'],
    tableTitle: 'Success rate by length',
    cols: { length: 'Letters', trials: 'Passages', rate: 'Success', interval: '95% interval', bound: 'Chernoff bound' },
    explain: (s) => {
      const r = (L) => EN.pct(rateAt(s, 'unigram', L));
      const q = s.models.q[s.models.top];
      return [
        `With a single letter the algorithm is right in ${r(1)} of the cases: it picks the shift that turns that letter into "${'abcdefghijklmnopqrstuvwxyz'[s.models.top]}", and it is right when the letter was just that one (${EN.pct(q)} of the letters of the corpus). With 10 letters it is right in ${r(10)} of the cases, with 20 in ${r(20)}, with 50 in ${r(50)}.`,
        `The shape of the curve has a theoretical explanation. If the letters were independent with frequencies q, the right shift would lose against a wrong shift d with probability at most ρ_d^L, where ρ_d = min_λ Σ_x q(x)^(1-λ) q(x-d)^λ (Chernoff bound), and the total error would be at most Σ_d ρ_d^L. The shift most easily confused with the right one is d = ${s.caesar.confusable.shift} (or ${26 - s.caesar.confusable.shift}, its opposite), with ρ = ${EN.num(s.caesar.confusable.rho, 3)}: every extra letter multiplies the dominant term of the error by ${EN.num(s.caesar.confusable.rho, 3)}, that is, it brings ${EN.num(-Math.log2(s.caesar.confusable.rho), 2)} bits of evidence in favour of the right key. The bound is cautious, because it adds up 25 overlapping events, and it becomes informative only beyond about ten letters, but it says the important thing: the error decreases exponentially with the length.`,
        s.caesar.rates.unigram.every((r, i) => r >= s.caesar.bound[i])
          ? 'Real text is not made of independent letters: words repeat sequences, and two passages of the same chapter resemble each other. Yet the measured curve lies above the bound at every length: the dependence between neighbouring letters does not harm an attack that ignores it, and the n-grams of section 3.4 exploit it.'
          : 'Real text is not made of independent letters, and the bound holds for a model: at some lengths the measured curve falls below the bound, a sign that the dependence between neighbouring letters, or the difference between chapters, weighs in. The n-grams of section 3.4 exploit it instead of suffering it.',
      ];
    },
  },
  methods: {
    intro: [
      'The assignment suggests comparing exhaustive key search, letter-frequency analysis and n-gram scoring. With 26 keys, every method tries them all: what changes is the criterion by which it recognizes the right one, and so how much information about the language it uses.',
    ],
    list: [
      { method: 'top', text: 'assumes that the most frequent letter of the ciphertext is "e". It uses a single number from the corpus.' },
      { method: 'chi2', text: 'the distance between the frequencies of the decrypted letters and those of the corpus.' },
      { method: 'unigram', text: 'the frequencies of the corpus as a model: the algorithm of section 3.2.' },
      { method: 'bigram', text: 'the likelihood under the bigram model of section 3.1, which also sees the order of two letters.' },
      { method: 'quadgram', text: 'the likelihood under the quadgram model: every letter given the three before it.' },
      { method: 'dictionary', text: 'decrypts with every key and counts the letters of the words that occur in the training chapters. It is exhaustive search as a person would do it, reading the 26 decryptions and picking the one with real words.' },
    ],
    chart: 'Success rate of the six methods by ciphertext length (logarithmic axis)',
    tableTitle: 'Letters needed to reach 50%, 90% and 99% success',
    cols: { method: 'Method', levels: ['50%', '90%', '99%'] },
    never: 'over 200',
    explain: (s) => {
      const t = Object.fromEntries(thresholds(s).map((row) => [row.method, row.levels]));
      const L = (m, i) => (t[m][i] === null ? 'over 200' : String(t[m][i]));
      const r = (m, n) => EN.pct(rateAt(s, m, n));
      return [
        `The order of the methods is that of the information they use. The χ² and maximum likelihood use the same information, the frequencies, but the likelihood uses it better: it is the optimal criterion under the model, and at 10 letters it wins ${r('unigram', 10)} against ${r('chi2', 10)}. The quadgrams, which also use the order of the letters, reach 90% with ${L('quadgram', 1)} letters and 99% with ${L('quadgram', 2)}; the frequencies alone need ${L('unigram', 1)} and ${L('unigram', 2)}. The unicity distance of section 3.1 predicted this order of magnitude: about ${EN.num(s.models.unicity[0], 0)} letters with the frequencies alone, about ${EN.num(s.models.unicity[3], 1)} with quadgrams.`,
        `Exhaustive search with a dictionary (${EN.int(s.corpus.vocabulary)} distinct words) lies in between: it needs whole words, and a short passage cuts the words at its edges (at 5 letters it scores ${r('dictionary', 5)}, against ${r('quadgram', 5)} for the quadgrams). And it is put out of action by removing the spaces, as classical cryptographers did by writing ciphertext in groups of five letters, while the n-grams do not notice, because they read only the letters.`,
        `The most frequent letter is the worst method: even at 200 letters it is right in only ${r('top', 200)} of the cases, because in a short passage "e" is not always the most frequent letter. It is the method taught first, but it ignores 25 of the 26 frequencies.`,
        'Cost does not separate the methods: they all try 26 keys. The frequencies take 26 × 26 operations whatever the length, the n-grams 26 per letter, the dictionary 26 lookups per word. Against a cipher with 26 keys cost never matters: only recognizing the right key does.',
      ];
    },
  },
  limits: {
    paras: [
      'Short texts. Below 5 letters no method is reliable, and with one or two letters the problem has no unique solution: many keys give plausible decryptions. This is the idea of the unicity distance: below that length the cipher cannot be broken, not because it is strong but because the message itself is ambiguous.',
      'The language. The model must be the text’s: a message in Italian attacked with English frequencies often falls anyway, because the two languages share many frequent letters, but more letters are needed; a text of digits, acronyms or random passwords has no redundancy to exploit, and no statistical method breaks it. The same holds for an atypical text: Ernest Vincent Wright’s Gadsby (1939), a novel written without the letter "e", fools the most-frequent-letter method and weakens the others.',
      'The model. The independence of letters is false (the Chernoff bound holds for a text that does not exist) and a corpus by a single author is not the language (section 3.1). The n-grams correct the first approximation, a larger and more varied corpus the second; both corrections save letters, neither changes the conclusion.',
      'The real limit lies elsewhere: the attack works because the Caesar cipher is a fixed substitution. Even the general monoalphabetic substitution, with 26! ≈ 4·10^26 ≈ 2^88 keys, more than DES’s 2^56, falls the same way, with a little more text and a smarter search: a large key space is necessary but not sufficient. The ciphertext must not preserve the statistics of the plaintext, and that is what the curve scheme guarantees (section 2.3).',
    ],
  },
  attack: {
    intro: [
      `The toy scheme is as safe as recovering k from K = kG is hard. With k restricted to ${KEY_BITS} bits, the problem becomes the discrete logarithm in a known interval, [1, 2^${KEY_BITS}): the attacker needs neither the message nor statistics, only the public key, which is public by definition. The subsections attack the key of section 1 with three algorithms, measure how the cost grows with the size of the key and discuss what changes against a real key.`,
      'The cost is measured in group operations, additions or doublings of points: a number that does not depend on the computer. The times, instead, are those of this browser.',
    ],
  },
  exhaustive: {
    intro: [
      `The simplest attack: compute G, 2G, 3G, ..., one point addition at a time, until K comes out. The first k with kG = K is the key, and there are no false positives, unlike the statistical attack, because the check is exact. The cost is k additions, 2^${KEY_BITS - 1} on average for a uniform ${KEY_BITS}-bit key. The page tries the first 2^${Math.log2(EXHAUSTIVE_LIMIT)} = ${EN.int(EXHAUSTIVE_LIMIT)} candidates on the key of section 1, measures the speed and estimates the rest.`,
      'The implementation advances 256 candidates at a time: each receives the same addition, and a single modular inversion serves them all (Montgomery’s trick), but the candidates are checked in order, so the number of additions stays exactly k.',
    ],
    found: (r) => `The key is among the first ${EN.int(r.limit)} candidates: k = ${EN.int(r.key)}, found after ${EN.int(r.ops)} additions, in ${EN.ms(r.ms)}. ✓`,
    notFound: (r, key) => `The first ${EN.int(r.limit)} candidates in ${EN.ms(r.ms)}: ${EN.int(r.rate)} additions per second. The key is not among them. Reaching k = ${EN.big(key)} would take ${EN.big(key)} additions, about ${EN.duration(r.toKey)} at this speed, and ${EN.duration(r.toAll)} to cover the whole range.`,
    after: [
      'Hours in JavaScript, in a browser, on a single core. An optimized implementation in C, or on a graphics card, is faster by orders of magnitude, and covers 2^32 candidates in seconds: exhaustive search alone is enough to break the toy scheme. This is what really happened with Profanity and with Milk Sad (section 6), where the private keys came from a 32-bit seed.',
    ],
  },
  bsgs: {
    intro: [
      `Baby-step giant-step (Shanks, 1971) trades time for memory. Every k in [1, 2^${KEY_BITS}) can be written k = i·m + j with m = 2^${KEY_BITS / 2} and 0 ≤ i, j ≤ m. The baby steps compute jG for j = 1, ..., m and put them in a table indexed by x; the giant steps compute K, K - mG, K - 2mG, ... until K - i·mG is in the table, that is, it equals jG, or -jG, which has the same x: then k = i·m + j, or k = i·m - j. At most m + 2^32/m ≈ 2^17 operations instead of 2^32, but m points must be kept in memory.`,
    ],
    formula: [
      'baby steps    table x(jG) → j,  for j = 1, ..., m        (m = 2^16)',
      'giant steps   Q_i = K - i·mG,  for i = 0, 1, 2, ...',
      'meeting       x(Q_i) = x(jG)  ⇒  k = i·m + j  (or i·m - j)',
    ].join('\n'),
    result: (r) => (r.found
      ? `k = ${EN.int(r.key)} = ${EN.int(r.i)} · ${EN.int(r.m)} + ${EN.int(r.j)}: found with ${EN.int(r.ops)} operations (${EN.int(r.baby)} baby steps and ${EN.int(r.giant)} giant ones), in ${EN.ms(r.ms)}. ✓`
      : 'The key is not in the range. ✗'),
    decryptedLabel: 'The message of section 1, decrypted with the recovered key',
    check: (ok) => (ok ? 'It matches the original message: the attacker reads everything without ever having seen k. ✓' : 'It does not match the message. ✗'),
    after: [
      'The table of baby steps does not depend on the key under attack: built once, it serves every key of the same range, and every new key costs on average only 2^15 giant steps. Against many users with small keys the attack becomes cheaper, not more expensive.',
    ],
  },
  kangaroo: {
    intro: [
      `The kangaroo method (Pollard, 1978) achieves the same cost, about 2·2^${KEY_BITS / 2} = 2^${KEY_BITS / 2 + 1} operations, with negligible memory. Two herds of kangaroos jump along the group: the jumps are worth 2^j·G, and j depends on the point where the kangaroo stands, so two kangaroos that pass through the same point make the same jumps from there on. The "tame" kangaroos start from known multiples of G in the middle of the interval, the "wild" ones from K plus a known multiple. When a wild kangaroo lands on the tracks of a tame one the two paths merge, and this shows at the next distinguished point (a point whose x ends with d zero bits), which both visit and store with the distance travelled. From there: exponent of the tame one = k + exponent of the wild one, and k follows.`,
      'This is the parallel version of van Oorschot and Wiener (1999): N kangaroos, half per herd, with mean jump N·√w/4 for an interval of width w, the choice that minimizes the expected work, about 2√w jumps in all.',
    ],
    result: (r) => (r.found
      ? `k = ${EN.int(r.key)}: found with ${EN.int(r.ops)} jumps of ${r.N} kangaroos (about ${EN.int(r.expected)} expected), mean jump ${EN.int(r.meanJump)}, storing only ${EN.int(r.distinguished)} distinguished points, in ${EN.ms(r.ms)}. ✓`
      : 'The key was not found. ✗'),
    after: [
      'Compared with baby-step giant-step, the memory falls from 65,536 points to a few hundred, and the work splits among as many processors as there are kangaroos, with almost no communication: it is the method used in practice for discrete logarithms in an interval. The number of jumps varies from key to key: it is small when k is near the middle of the interval, where the tame kangaroos start, large when it is near the edges.',
    ],
  },
  scaling: {
    intro: (sc) => [
      `To see how the cost grows, the three attacks were tried on random keys of increasing size (seed ${sc.seed}): exhaustive search from ${sc.rows.exhaustive[0].bits} to ${sc.rows.exhaustive[sc.rows.exhaustive.length - 1].bits} bits, baby-step giant-step from ${sc.rows.bsgs[0].bits} to ${sc.rows.bsgs[sc.rows.bsgs.length - 1].bits}, the kangaroo from ${sc.rows.kangaroo[0].bits} to ${sc.rows.kangaroo[sc.rows.kangaroo.length - 1].bits}. The operations do not depend on the machine; the speed does, and this one does ${EN.int(sc.rate)} per second.`,
    ],
    chart: 'log2 of the mean operations by key size: measured (points) and the line with the theoretical exponent (dashed)',
    legend: ['Exhaustive search', 'Baby-step giant-step', 'Kangaroo'],
    fitsTitle: 'The estimated slopes',
    fitCols: { method: 'Attack', slope: 'Estimated slope', theory: 'Theory', constant: 'Constant (log2)' },
    extrapolationTitle: 'Extrapolation',
    extrapolationCols: { bits: 'Key bits', exhaustive: 'Exhaustive search', best: 'BSGS or kangaroo', here: 'Time here', fast: 'Time at 10^12 operations/s', memory: 'BSGS memory' },
    memory: (e) => `2^${e} points`,
    explain: (sc) => {
      const f = sc.fits;
      return [
        `The estimated slopes are ${EN.num(f.exhaustive.slope, 2)} ± ${EN.num(f.exhaustive.slopeError, 2)} for exhaustive search, ${EN.num(f.bsgs.slope, 3)} ± ${EN.num(f.bsgs.slopeError, 3)} for baby-step giant-step and ${EN.num(f.kangaroo.slope, 2)} ± ${EN.num(f.kangaroo.slopeError, 2)} for the kangaroo: compatible with 1 and with 1/2. Every extra bit of key doubles the work of exhaustive search and multiplies it by √2 in the other two. Exhaustive search is the noisiest because its cost is the key itself, uniform between 1 and 2^b.`,
        'The extrapolation keeps the exponent of the theory fixed and estimates only the constant from the data: extrapolating the estimated slope would be unwise, because an error of 0.02 in the slope would become a factor 2^5 at 256 bits. It is the difference between a model justified by theory and a line fitted to the data.',
        `At ${KEY_BITS} bits the best attack costs about 2^17 operations: less than a second. At 256 bits it would cost about 2^129, and even at 10^12 operations per second it would take about ${EN.duration(2 ** 129 / FAST_RATE)}, a billion times the age of the universe.`,
      ];
    },
  },
  differences: {
    intro: 'The assignment asks to compare this attack with the statistical one against the Caesar cipher. They differ in almost everything.',
    cols: ['', 'Statistical attack on Caesar', 'Attack on the toy scheme'],
    rows: [
      ['What it rebuilds', 'The message, and the key as a by-product.', 'The private key; the message follows.'],
      ['From what', 'From the ciphertext (a few letters) and a model of the language.', 'From the public key alone: the ciphertext is needed only afterwards, to read.'],
      ['What it exploits', 'The redundancy of the language, which the substitution preserves.', 'The algebraic structure K = kG and the small range of k.'],
      ['Nature', 'An estimation problem: which key makes the text most plausible.', 'A search problem: which k satisfies kG = K.'],
      ['Outcome', 'Probabilistic: with short texts it can fail.', 'Certain: the key exists and is unique in the range.'],
      ['Check of the key', 'Statistical: the most likely key, not necessarily the right one.', 'Exact: kG = K, with no false positives.'],
      ['Cost', '26 trials, whatever the text.', 'Up to 2^32 operations with exhaustive search, about 2^17 with BSGS or the kangaroo.'],
      ['Depends on the message?', 'Yes: language and length decide success.', 'No: it works even if the message is random.'],
      ['Remedy', 'None within the cipher: the substitution preserves the statistics by construction.', 'Widening the key space to n - 1 ≈ 2^256.'],
    ],
    after: [
      'In one sentence: the attack on Caesar is an estimation problem, the one on the toy scheme a search problem. The first uses the statistics of the message, the second ignores them; the first can fail, the second cannot; the first is not stopped by widening the key space (the monoalphabetic substitution, with 2^88 keys, falls the same way), the second is.',
      'They do share one point: both try keys and recognize the right one. Against Caesar trying is trivial and recognizing is the problem; against the curve scheme recognizing is trivial (kG = K) and trying is the problem. The security of a modern cipher requires both to be hard: no statistical recognition from the ciphertext (section 2.3), and no feasible search of the key space.',
    ],
  },
  real: {
    paras: [
      'Against secp256k1 with a key chosen uniformly between 1 and n - 1, exhaustive search would take 2^255 operations on average, and baby-step giant-step and the kangaroo about 2^128, the former with 2^128 points in memory. This is not a limit of these algorithms: Shoup (1997) proved that every generic algorithm, one that uses the group only through its operations, needs Ω(√n) operations. Pollard’s rho reaches this bound without memory, but does no better.',
      'Non-generic attacks exploit a structure that secp256k1 lacks. Pohlig-Hellman requires the order of the group to have small factors, and n is prime; MOV and Frey-Rück require a small embedding degree, and that of secp256k1 is huge; Smart’s attack requires an anomalous curve, with #E = p, and secp256k1 is not one. Its only extra structure, the endomorphism (x, y) → (βx, y), reduces the rho by a factor √6 (Duursma, Gaudry and Morain, 1999): from 2^128 to about 2^127 operations, as seen in Exercise 1 of Homework #1.',
      `The asymmetry is what makes cryptography possible. The key owner computes K = kG with about 256 doublings and 128 additions, a cost that grows like the logarithm of n; the attacker needs about √n operations. Going from ${KEY_BITS} to 256 bits multiplies the work of the key’s user by 8 and that of whoever searches for it by 2^112.`,
      'This is why "properly configured" means above all a well-generated key: uniform in [1, n - 1], from a cryptographic generator. The weak keys found in the real world were not short by choice, but because of a faulty generator: 32 bits of seed in Profanity (2022) and in the bx seed command of Libbitcoin Explorer (Milk Sad, 2023). The curve was secure, the effective key space was not. One exception remains: a large enough quantum computer would solve the discrete logarithm in polynomial time with Shor’s algorithm, and then no elliptic-curve key length would be enough.',
    ],
  },
  weaknesses: {
    intro: 'The assignment asks to separate the weaknesses due to the restricted key space from those of the scheme’s design. The table lists them; two can be tried here, on the message of section 1.',
    cols: { weakness: 'Weakness', origin: 'Origin', attack: 'Attack', fix: 'Remedy' },
    rows: [
      ['32-bit k', 'Key space', 'Exhaustive search, baby-step giant-step, kangaroo (4.1-4.3): k from K alone, with about 2^17 operations.', 'k uniform in [1, n - 1].'],
      ['Precomputation and many targets', 'Key space', 'A table of baby steps, or of distinguished points, built once serves every key of the same range, and every further key costs less (Bernstein and Lange, 2012).', 'As above.'],
      ['Reused nonce', 'Design (usage)', 'All C1 equal, and C2_i - C2_j = (b_i - b_j)G reveals the differences between the bytes: a Caesar cipher on bytes, broken with frequencies (try it below).', 'A fresh nonce for every encryption, from the cryptographic generator.'],
      ['Predictable or small nonce', 'Design (usage)', 'Whoever recomputes r (from a known seed, like the reproducible nonces of this page) or finds it with baby-step giant-step when it is small computes S = rK and decrypts without k.', 'As above.'],
      ['Malleability', 'Design', 'Adding δG to C2 adds δ to the decrypted byte, without knowing k (try it below); blocks can also be swapped, removed or duplicated.', 'An authenticated cipher, which rejects modified ciphertexts (ECIES).'],
      ['Chosen ciphertexts', 'Design', 'Whoever can have any ciphertext decrypted sends (C1 + tG, C2 + tK), which encrypts the same message with nonce r + t, and reads it: the scheme is not secure against chosen-ciphertext attacks (IND-CCA2).', 'As above.'],
      ['Unvalidated points', 'Implementation', 'If decryption did not check that C1 lies on the curve, points of other curves with small subgroups would reveal k modulo small primes (invalid-curve attacks: Biehl, Meyer and Müller, 2000). This implementation rejects points that are not on the curve.', 'Validating every point received.'],
      ['One byte per block', 'Design', 'It reveals the exact length, multiplies the ciphertext by 66, and the blocks are independent, as in ECB mode.', 'Encrypting the whole message with a derived key (hybrid encryption).'],
      ['Small messages', 'Design, but harmless', 'Every block has only 256 possible messages, but encrypting them all and comparing does not help, because the nonce changes the ciphertext every time. It would in a deterministic scheme, such as RSA without padding.', 'None: probabilistic encryption already protects it.'],
    ],
    reuseTitle: 'Try it: the same nonce for every byte',
    reuse: (demo) => {
      const a = demo.attack;
      if (!a || !a.candidates.length) return ['The message gives no valid candidates.'];
      return [
        `The message of section 1 encrypted with a single nonce: its ${demo.blocks.length} C1 are ${a.sameC1 ? 'all equal, for anyone to see' : 'different'}. The differences C2_i - C2_1 = (b_i - b_1)G give b_i - b_1 through the table of points, and only one byte of the message stays unknown, b_1: ${a.range} possible values, of which ${a.valid} give valid UTF-8 text. The byte frequencies of the training chapters pick the most plausible:`,
      ];
    },
    reuseResult: 'The message read without k',
    reuseCheck: (ok) => (ok ? 'It matches the original message: no private key, no hard discrete logarithm. ✓' : 'It does not match the original message: the message is too short or too unusual. ✗'),
    augustusTitle: 'Try it: malleability',
    augustus: 'Every C2 of the ciphertext of section 1 plus G, decrypted with k:',
    augustusFail: 'The message contains byte 255, which plus 1 is no longer a byte: that block does not decrypt.',
    augustusAfter: 'Every byte went up by 1: the letters became the next ones, the spaces exclamation marks. It is the cipher of Augustus, who according to Suetonius moved every letter by one place, applied by someone who does not know the key to a message they cannot read.',
    after: [
      'Of these weaknesses, only the first two come from the restricted key space, and they vanish with a 256-bit k. The others belong to the design or the implementation and would remain with any key: this is why real systems do not encrypt with "bare" ElGamal, but with authenticated hybrid schemes such as ECIES (from DHIES, Abdalla, Bellare and Rogaway, 2001), secure even against whoever can have chosen ciphertexts decrypted.',
    ],
  },
  stats: {
    verdict: { reject: 'H₀ rejected', notReject: 'H₀ not rejected' },
    expected: { reject: 'expected: rejection', notReject: 'expected: no rejection', either: 'measures a real difference' },
    testLine: testLineEn,
    groups: { corpus: 'Corpus', caesar: 'Caesar', ec: 'Curve scheme', keys: 'Public keys' },
    labels: {
      corpus: { homogeneity: 'Training and test have the same letter frequencies (χ², 2 × 26)' },
      caesar: {
        uniform: 'The letters of the Caesar ciphertext are uniform over the 26 (χ²)',
        dependence: 'Plaintext letter and ciphertext letter are independent (χ², Caesar)',
      },
      ec: {
        uniform: 'The bytes of x(C1) and x(C2) are uniform over the 256 values (χ²)',
        parity: 'The y of C2 is odd with probability 1/2 (binomial)',
        independence: 'The plaintext byte and the first 2 bits of x(C2) are independent (χ²)',
      },
      keys: {
        small: 'The bits of x(kG) are fair coins for 32-bit keys: Σz² ~ χ²(256)',
        full: 'The bits of x(kG) are fair coins for 256-bit keys: Σz² ~ χ²(256)',
      },
    },
  },
  tests: {
    intro: `The hypothesis tests of the page, at significance level α = ${EN.num(SIGNIFICANCE, 2)}. Unlike the previous homework, here some rejections are expected and wanted: the Caesar ciphertext is not uniform and depends on the plaintext, which is exactly what makes it breakable.`,
    cols: { subject: 'Subject', hypothesis: 'Null hypothesis H₀', p: 'p-value', verdict: 'Outcome', expected: 'Reading' },
    keysIntro: (s) => `The public keys: ${EN.int(s.keys.small.N)} keys K = kG with k uniform between 1 and 2^32 - 1, and as many with k uniform between 1 and n - 1. If the restriction left a trace in the coordinates, the first test would see it.`,
    after: (sum) => [
      `${sum.rejected} of ${sum.count} tests reject the null hypothesis, ${sum.asExpected === sum.count ? 'all as expected' : `${sum.asExpected} of ${sum.count} as expected`}. The rejections of the Caesar cipher are its weakness (section 2.3); that of the corpus measures a real but small difference between chapters (section 3.1). The tests on the curve scheme and on the public keys reject nothing, and yet the scheme breaks in less than a second: statistical tests measure the absence of gross defects in the outputs, not how hard it is to invert the function.`,
    ],
  },
  history: {
    intro: 'From the Caesar cipher to elliptic-curve ElGamal, the ideas of this page in chronological order, with the two real vulnerabilities that reproduce the toy scheme.',
    legend: { task: 'used in this page', context: 'context' },
    events: [
      { year: '1st century BC', task: true, title: 'The Caesar cipher', text: 'Suetonius (Lives of the Caesars, about AD 121) tells that Caesar wrote his confidential letters by replacing every letter with the one three places further on, and that Augustus used the next one. The message of this page is his description.' },
      { year: '9th century', task: true, title: 'al-Kindi and frequency analysis', text: 'In his treatise on deciphering cryptographic messages, al-Kindi describes the method of section 3: count the letters of the ciphertext and compare them with those of a long text in the same language. It is the oldest known description of statistical cryptanalysis; the manuscript, kept in Istanbul, was published in 1987.' },
      { year: '1467', task: false, title: 'Alberti', text: 'Leon Battista Alberti describes the cipher disk and polyalphabetic substitution: changing alphabet during the message, so that the frequencies do not survive.' },
      { year: '1553-1586', task: false, title: 'Bellaso and Vigenère', text: 'The cipher named after Vigenère, first described by Giovan Battista Bellaso: a Caesar cipher with a different shift for every letter, given by a keyword. It held out for three centuries.' },
      { year: '1863', task: false, title: 'Kasiski', text: 'Friedrich Kasiski publishes how to find the key length of Vigenère: the ciphertext then splits into many Caesar ciphers, and each falls to frequencies.' },
      { year: '1900', task: false, title: 'Pearson', text: 'Karl Pearson introduces the χ² test, the criterion of one of the methods of section 3.4 and of many tests of this page.' },
      { year: '1920-1922', task: false, title: 'Friedman', text: 'William Friedman defines the index of coincidence (written in 1920, published in 1922): statistics enters cryptanalysis as a measurement, no longer as intuition.' },
      { year: '1949-1951', task: true, title: 'Shannon', text: 'The mathematical theory of secrecy: perfect ciphers, entropy and unicity distance (1949), then the estimate of the entropy of English (1951). They are the quantities of section 3.1.' },
      { year: '1971', task: true, title: 'Baby-step giant-step', text: 'Daniel Shanks, studying class numbers of quadratic fields, finds the first √n algorithm for the discrete logarithm.' },
      { year: '1976', task: false, title: 'Diffie and Hellman', text: 'Public-key cryptography is born, with the key exchange that bears their name: S = rK = kC1 is a Diffie-Hellman exchange on a curve.' },
      { year: '1978', task: true, title: 'Pollard', text: 'John Pollard publishes the rho and kangaroo (lambda) methods for the discrete logarithm: √n operations, with no tables.' },
      { year: '1984-1985', task: true, title: 'Probabilistic encryption and ElGamal', text: 'Goldwasser and Micali define semantic security and probabilistic encryption (1984); Taher ElGamal publishes the encryption and signature scheme based on the discrete logarithm (1985).' },
      { year: '1985-1987', task: true, title: 'Elliptic curves', text: 'Miller (1985) and Koblitz (1987) propose elliptic curves for cryptography; Koblitz also describes the elliptic-curve analogue of ElGamal and how to represent a message with a point.' },
      { year: '1997-1999', task: false, title: 'The limits of generic attacks', text: 'Shoup proves that a generic algorithm needs Ω(√n) operations (1997); van Oorschot and Wiener parallelize rho and the kangaroo with distinguished points (1999).' },
      { year: '2000-2001', task: false, title: 'secp256k1 and ECIES', text: 'SEC 2 publishes the parameters of secp256k1 (2000); Abdalla, Bellare and Rogaway analyse DHIES (2001), the authenticated hybrid scheme ECIES comes from, the right way to encrypt with a curve key.' },
      { year: '2022', task: true, title: 'Profanity', text: 'A generator of "vanity" Ethereum addresses derives the private keys from a 32-bit seed. In mid-September 1inch discloses the weakness; a few days later Wintermute loses about 160 million dollars. The key space of the toy scheme, in the real world.' },
      { year: '2023', task: true, title: 'Milk Sad', text: 'The bx seed command of Libbitcoin Explorer 3.x generates wallet sentences with a Mersenne Twister seeded with 32 bits of the system clock: funds are stolen in June and July (CVE-2023-39910).' },
    ],
    after: 'Read in order, history repeats the same lesson twice. Classical ciphers fell to statistics, and every attempt to save them (more alphabets, longer keys) only pushed the number of letters needed further away, until Shannon gave the exact measure of the problem. Modern cryptography solved that problem, with ciphertexts that cannot be told from random, and moved security onto the hardness of a computation: but a hard computation over a small key space is easy, as the owners of keys generated from 32 bits found out in 2022 and 2023.',
  },
  conclusion: (s) => [
    `The same message, encrypted with the two schemes, shows two opposite ways of failing. The Caesar cipher falls because it preserves the statistics of the text: with the frequencies of English and maximum likelihood ${s ? `20 letters are enough to recover the key in ${EN.pct(rateAt(s, 'unigram', 20), 0)} of the cases, and with quadgrams 10 letters for ${EN.pct(rateAt(s, 'quadgram', 10), 0)}` : 'a few dozen letters are enough to recover the key almost always'}. The curve scheme has a statistically flawless ciphertext, and falls all the same, in less than a second, because the private key has 32 bits: the attack does not look at the message, it solves a discrete logarithm in a small interval.`,
    'The two lessons complete each other. A large key space is necessary but not sufficient: the monoalphabetic substitution has 2^88 keys and breaks with frequencies. A ciphertext indistinguishable from random is necessary but not sufficient: the toy scheme has one and breaks with 2^17 operations. Elliptic-curve ElGamal with a 256-bit key has both properties, and the best known attack takes about 2^128 operations.',
    'What remains is what no key length fixes: reused or predictable nonces, malleable ciphertexts, unvalidated points. They are design and implementation errors, and in the real world they do more damage than the algorithms: the keys stolen through Profanity and Milk Sad lived on a secure curve, but had been badly generated.',
  ],
  methodNames: methodNamesEn,
  attackNames: { exhaustive: 'Exhaustive search', bsgs: 'Baby-step giant-step', kangaroo: 'Kangaroo' },
  // the legends of the bar charts: every item can be pressed to hide its part
  legends: {
    letters: ['letter counts', 'expected from the frequencies of the corpus'],
    cipher: ['letter counts of the ciphertext', 'expected from the frequencies of the corpus'],
    bytes: ['byte counts', 'uniform expectation'],
    corpus: ['training chapters', 'test chapters'],
    posterior: ['posterior probability', 'most probable shift'],
  },
  tips: {
    // a value hidden from the legend (null) is left out of the label
    letter: (letter, count, expected) => `${letter}: ${count} ${count === 1 ? 'time' : 'times'}${expected === null ? '' : `, ${EN.num(expected, 1)} expected`}`,
    byte: (b, count, expected) => `Byte ${b}: ${EN.int(count)} times${expected === null ? '' : `, ${EN.num(expected, 1)} expected`}`,
    bytes: (from, to, min, max, expected) => `Bytes ${from} to ${to}: ${EN.int(min)} to ${EN.int(max)} times${expected === null ? '' : `, ${EN.num(expected, 1)} expected each`}`,
    frequency: (letter, training, test) => `${letter}: ${EN.pct(training, 2)} in training${test === null ? '' : `, ${EN.pct(test, 2)} in test`}`,
    shift: (s, p, text) => `s = ${s}: probability ${EN.prob(p)}; "${text.slice(0, 32)}${text.length > 32 ? '...' : ''}"`,
    success: (L, n, rate, interval, bound) => {
      const parts = [rate !== null && `success ${EN.pct(rate)} (95%: ${EN.pct(interval[0])}-${EN.pct(interval[1])})`, bound !== null && `Chernoff bound ${EN.pct(bound)}`].filter(Boolean);
      return parts.length ? `${L} ${L === 1 ? 'letter' : 'letters'}, ${n} passages: ${parts.join('; ')}` : null;
    },
    methods: (L, rates) => {
      const parts = rates.map((r, i) => r !== null && `${Object.values(methodNamesEn)[i]} ${EN.pct(r)}`).filter(Boolean);
      return parts.length ? `${L} ${L === 1 ? 'letter' : 'letters'}: ${parts.join(', ')}` : null;
    },
    scaling: (bits, means) => (means.some((m) => m !== null) ? `${bits} bits: ${means.map((m, i) => (m === null ? null : `${['exhaustive search', 'BSGS', 'kangaroo'][i]} ${EN.int(m)}`)).filter(Boolean).join(', ')} operations on average` : null),
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English: once the archive is extracted, it opens with a double click on index.html, even offline. With node homework2a.js it prints the scheme, the Caesar cipher, the attacks and the statistics in a terminal; --key, --message, --shift and --random-nonces change the input.',
    contents: 'Contents: index.html, style.css, homework2a.js (schemes, attacks, corpus and statistics), app.js (interface and texts), README.txt.',
    zip: 'Download homework2',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'A toy elliptic-curve scheme and the Caesar cipher: encryption, statistical cryptanalysis and attacks.',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
    noscript: 'This program needs JavaScript.',
  },
};

const HW2A_TEXTS = { it, en };

return { originalAssignment, HW2A_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw2a/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework2a.js); i pezzi di pagina e chi costruisce i grafici
// sono quelli del kit (chartkit/kitPage.js). La build
// (build/homework-standalone.js) lo unisce a view.js, guides.js e texts.js in
// un unico app.js, uno script classico che si apre anche da file:// con un
// doppio clic su index.html.
//
// Da file:// i worker non partono: i calcoli lunghi (esplorazione, costo
// degli attacchi, attacchi sulla chiave) girano qui, a fette di pochi
// millisecondi, e la pagina resta reattiva mentre i numeri arrivano.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
const hw = Homework2a;
const view = view$;
const { GUIDES } = guides$;
const { HW2A_TEXTS, originalAssignment } = texts$;
const { el: h } = kitEl$;
const { chartMaker, fill } = kitPage$;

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
  applied: { key: hw.DEFAULT_KEY, message: hw.DEFAULT_MESSAGE, shift: hw.DEFAULT_SHIFT },
  nonces: 'seeded',
  // round cambia a ogni scelta sui nonce e ricrea lo schema; draw conta le
  // estrazioni casuali, compresa quella che fa da sola una chiave nuova
  round: 0,
  draw: 0,
};
let text = HW2A_TEXTS[state.lang];
const regions = {};
const controls = {};
// null while computing, then { value } or { error }
const computed = { verify: null, stats: null, scaling: null };
const attacks = { key: null, token: null, exhaustive: null, bsgs: null, kangaroo: null };

// Lo schema si ricrea solo se cambiano chiave o nonce; il cifrato solo se
// cambia anche il messaggio; il modello della lingua una volta sola.
const cache = { schemeId: null, scheme: null, message: null, encryption: null, decryption: null, augustus: null, reuseId: null, reuse: null, models: null };

function current() {
  const a = state.applied;
  const schemeId = `${a.key}|${state.nonces}|${state.round}`;
  if (cache.schemeId !== schemeId) {
    cache.schemeId = schemeId;
    cache.scheme = hw.toyScheme(a.key, { nonces: state.nonces });
    cache.message = null;
  }
  if (cache.message !== a.message) {
    cache.message = a.message;
    cache.encryption = cache.scheme.encrypt(a.message);
    cache.decryption = cache.scheme.decrypt(cache.encryption.blocks);
    cache.augustus = view.augustusDemo(cache.scheme, cache.encryption.blocks);
  }
  const reuseId = `${a.key}|${a.message}`;
  if (cache.reuseId !== reuseId) {
    cache.reuseId = reuseId;
    cache.reuse = view.reuseDemo(a.key, a.message);
  }
  return {
    scheme: cache.scheme,
    encryption: cache.encryption,
    decryption: cache.decryption,
    augustus: cache.augustus,
    reuse: cache.reuse,
    publicKey: hw.pointHex(cache.scheme.K),
    caesar: view.caesarFacts(a.message, a.shift),
  };
}

function languageModels() {
  const s = computed.stats && computed.stats.value;
  if (!s) return null;
  if (!cache.models) cache.models = hw.languageModels(s.models.betas);
  return cache.models;
}

// ---------------------------------------------------------------------------
// I pezzi della pagina e i grafici
// ---------------------------------------------------------------------------

const paras = (list) => list.filter(Boolean).map((t) => h('p', { text: t }));
const title = (id, level, label) => h(HEADINGS[level], { id, tabindex: -1, class: 'anchor', text: label });
const subtitle = (label) => h('p', { class: 'table-title' }, h('strong', { text: label }));
const pending = (result = null) => (result && result.error ? h('p', { class: 'note', text: text.ui.error(result.error) }) : h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
// La nota "valori dell'ultimo input valido" c'e' sempre, nascosta: la mostra
// il CSS quando la sezione ha la classe is-stale.
const staleNote = (label) => h('p', { class: 'stale stale-note', text: label });
const check = (ok, label) => h('p', { class: ok ? 'check is-ok' : 'check is-bad', text: label });
const formulas = (content, label = null) => [label && subtitle(label), h('pre', { text: content })];

/** A labelled value: the label above, the (long) value below. */
const value = (label, content, extra = '') => h('div', { class: `value ${extra}`.trim() }, h('span', { class: 'value-label', text: label }), h('code', null, content));

const { figure, tie } = chartMaker({ lib: hw, schedule: view.scheduleFrameJob, guides: GUIDES, lang: () => state.lang, palette });

/** A table: column headers, then rows of cells, each { text | node, class?, head? } (head: a row header, th); `id` for a table tied to a chart (view.LINKED_TABLES); `columns` gives the part of a chart each column belongs to, and a row can have its own `part`: the legend of the chart (tie) hides them with their curve. */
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

/** The hypothesis tests of one subject, with what each should say. */
function tests(group, s, only = null) {
  return h(
    'div',
    { class: 'tests' },
    view.statTests(s)[group].filter(([key]) => !only || only.includes(key)).map(([key, t]) => {
      const rejected = t.verdict === 'reject';
      const expected = view.EXPECTED_VERDICTS[group][key];
      return h(
        'div',
        { class: `test ${rejected ? 'is-invalid' : 'is-valid'}` },
        h(
          'p',
          { class: 'test-head' },
          h('strong', { text: text.stats.labels[group][key] }),
          ' ',
          h('span', { class: `badge ${rejected ? 'is-invalid' : 'is-valid'}`, text: text.stats.verdict[rejected ? 'reject' : 'notReject'] }),
          h('span', { class: 'note', text: ` (${text.stats.expected[expected]})` }),
        ),
        h('p', { text: text.stats.testLine(t) }),
      );
    }),
  );
}

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  const blocks = originalAssignment().map((block) => (block.type === 'title' ? h('p', null, h('strong', { text: block.text })) : h('p', { text: block.text })));
  return h(
    'section',
    { class: 'section' },
    title('hw2a-assignment', 0, text.sections.assignment),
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
// 1. Lo schema giocattolo
// ---------------------------------------------------------------------------

function schemeSection() {
  const S = text.sections;
  for (const name of ['keyHelp', 'messageHelp', 'nonces', 'cipherNow', 'stale', 'badge', 'keys', 'encrypt', 'decrypt', 'verify']) regions[name] = h('div');
  regions.scheme = h(
    'section',
    { class: 'section' },
    title('hw2a-scheme', 0, S.scheme),
    paras(text.scheme.intro),
    formulas(text.scheme.formulas, text.scheme.formulasTitle),

    title('hw2a-input', 1, S.input),
    inputBlock(),

    title('hw2a-keys', 1, S.keys),
    paras(text.keys.intro),
    regions.keys,
    paras(text.keys.after),

    title('hw2a-encrypt', 1, S.encrypt),
    paras(text.encrypt.intro),
    regions.encrypt,
    paras(text.encrypt.after),

    title('hw2a-decrypt', 1, S.decrypt),
    paras(text.decrypt.intro),
    regions.decrypt,

    title('hw2a-roles', 1, S.roles),
    h('p', { text: text.roles.intro }),
    table(
      'discussion key-roles',
      [text.roles.cols.value, text.roles.cols.who, text.roles.cols.purpose, text.roles.cols.leak],
      text.roles.rows.map((r) => ({ cells: [{ head: true, text: r.value }, { text: r.who }, { text: r.purpose }, { text: r.leak }] })),
    ),
    h('p', { text: text.roles.after }),

    title('hw2a-verify', 1, S.verify),
    h('p', { text: text.verify.intro }),
    regions.verify,
  );
  return regions.scheme;
}

// --- 1.1 I campi ----------------------------------------------------------------

function inputBlock() {
  const I = text.input;
  const f = state.fields;
  controls.key = h('input', {
    type: 'text',
    inputmode: 'numeric',
    class: 'key',
    ...PRIVATE_FIELD,
    maxlength: view.KEY_MAX_LENGTH,
    'aria-describedby': 'key-help',
    oninput: (e) => changeFields({ keyText: e.target.value.slice(0, view.KEY_MAX_LENGTH) }),
  });
  controls.key.value = f.keyText;
  controls.message = h('textarea', {
    'data-control': 'message',
    rows: 3,
    ...PRIVATE_FIELD,
    maxlength: view.MESSAGE_MAX_LENGTH,
    'aria-describedby': 'message-help',
    oninput: (e) => changeFields({ message: e.target.value.slice(0, view.MESSAGE_MAX_LENGTH) }),
  });
  controls.message.value = f.message;
  return [
    h('p', { text: I.intro }),
    h(
      'div',
      { class: 'fields' },
      h(
        'div',
        { class: 'controls' },
        h('label', null, h('span', { text: I.keyLabel }), controls.key),
        h('span', { class: 'buttons' }, h('button', { type: 'button', class: 'btn alt', text: I.randomKey, onclick: () => changeFields({ keyText: hw.randomPrivateKey().toString() }, true) })),
      ),
      regions.keyHelp,
      h('label', { class: 'mnemonic' }, h('span', { text: I.messageLabel }), controls.message),
      regions.messageHelp,
      regions.nonces,
      regions.cipherNow,
      h('p', { class: 'note', text: I.noncesHint }),
    ),
    regions.stale,
    regions.badge,
  ];
}

/** Puts the values of the state into the fields, after a button changed them. */
function syncFields() {
  const f = state.fields;
  if (controls.key.value !== f.keyText) controls.key.value = f.keyText;
  if (controls.message.value !== f.message) controls.message.value = f.message;
  if (controls.shift && controls.shift.value !== f.shiftText) controls.shift.value = f.shiftText;
}

function changeFields(patch, fromButton = false) {
  state.fields = { ...state.fields, ...patch };
  if (fromButton) syncFields();
  const read = view.readInputs(state.fields);
  const prev = state.applied;
  const next = {
    key: read.key.ok ? read.key.value : prev.key,
    message: read.message.ok ? read.message.value : prev.message,
    shift: read.shift.ok ? read.shift.value : prev.shift,
  };
  state.applied = next;
  if (next.key !== prev.key && state.nonces === 'random') state.draw++;
  updateInputs(read);
  if (next.key !== prev.key || next.message !== prev.message) updateScheme();
  else if (next.shift !== prev.shift) updateCaesar();
}

function chooseNonces(mode, reroll = false) {
  if (mode === state.nonces && !reroll) return;
  state.nonces = mode;
  state.round++;
  if (mode === 'random') state.draw++;
  updateInputs(view.readInputs(state.fields));
  updateScheme();
}

function restore() {
  state.fields = { ...view.DEFAULT_INPUTS };
  syncFields();
  state.applied = { key: hw.DEFAULT_KEY, message: hw.DEFAULT_MESSAGE, shift: hw.DEFAULT_SHIFT };
  if (state.nonces !== 'seeded') {
    state.nonces = 'seeded';
    state.round++;
  }
  updateInputs(view.readInputs(state.fields));
  updateScheme();
}

function updateInputs(read) {
  const I = text.input;
  const C = text.caesarCipher;
  let keyError = null;
  if (!read.key.ok) keyError = read.key.error === 'notInteger' ? I.keyError.notInteger(read.key.text) : I.keyError[read.key.error];
  let messageError = null;
  if (!read.message.ok) messageError = read.message.error === 'tooLong' ? I.messageError.tooLong(read.message.bytes) : I.messageError.empty;
  let shiftError = null;
  if (!read.shift.ok) shiftError = read.shift.error === 'notInteger' ? C.shiftError.notInteger(read.shift.text) : C.shiftError[read.shift.error];
  fill(regions.keyHelp, h('p', { id: 'key-help', class: keyError ? 'field-error' : 'note', role: keyError ? 'alert' : null, text: keyError || I.keyHint }));
  fill(regions.messageHelp, h('p', { id: 'message-help', class: messageError ? 'field-error' : 'note', role: messageError ? 'alert' : null, text: messageError || I.messageHint(read.message.bytes) }));
  if (regions.shiftHelp) fill(regions.shiftHelp, h('p', { id: 'shift-help', class: shiftError ? 'field-error' : 'note', role: shiftError ? 'alert' : null, text: shiftError || C.shiftHint }));
  controls.key.setAttribute('aria-invalid', String(!read.key.ok));
  controls.message.setAttribute('aria-invalid', String(!read.message.ok));
  if (controls.shift) controls.shift.setAttribute('aria-invalid', String(!read.shift.ok));
  fill(
    regions.nonces,
    h(
      'div',
      { class: 'nonces', role: 'group', 'aria-label': I.noncesLabel },
      h('span', { class: 'nonces-label', text: I.noncesLabel }),
      ['seeded', 'random'].map((mode) => h('button', { type: 'button', class: 'btn alt', 'aria-pressed': String(state.nonces === mode), text: I.nonces[mode], onclick: () => chooseNonces(mode) })),
      state.nonces === 'random' && h('button', { type: 'button', class: 'btn alt', text: I.reroll, onclick: () => chooseNonces('random', true) }),
    ),
  );
  const schemeStale = !read.key.ok || !read.message.ok;
  const caesarStale = !read.shift.ok || !read.message.ok;
  regions.scheme.classList.toggle('is-stale', schemeStale);
  regions.attack.classList.toggle('is-stale', schemeStale);
  regions.caesar.classList.toggle('is-stale', caesarStale);
  regions.cryptanalysis.classList.toggle('is-stale', caesarStale);
  fill(regions.stale, (schemeStale || caesarStale) && h('p', { class: 'stale', role: 'status', text: I.stale }));
  const badge = view.inputBadge(state.fields, state.nonces, I);
  fill(
    regions.badge,
    h(
      'p',
      { class: badge.known ? 'badge-line is-task' : 'badge-line is-custom' },
      h('span', { text: badge.text }),
      badge.restore && h('button', { type: 'button', class: 'btn alt restore', text: I.restore, onclick: restore }),
    ),
  );
}

// --- 1.2 - 1.4 Chiavi, cifratura e decifratura ------------------------------------

function updateKeys(c) {
  const K = text.keys;
  const f = view.keyFacts(c.scheme);
  fill(
    regions.keys,
    staleNote(text.scheme.stale),
    value(K.kLabel, f.k),
    value(K.hexLabel, f.hex),
    value(K.binaryLabel(f.bits), f.binary),
    value(K.xLabel, f.x),
    value(K.yLabel, f.y),
    value(K.compressedLabel(f.even), f.compressed),
    check(f.onCurve, K.onCurve(f.onCurve)),
    f.isDefault && check(f.matchesReference, K.reference(f.matchesReference)),
  );
}

function updateEncryption(c) {
  const E = text.encrypt;
  fill(
    regions.encrypt,
    subtitle(E.tableTitle),
    staleNote(text.scheme.stale),
    h('div', { class: 'scroll' }, table('compact blocks', [E.cols.position, E.cols.byte, E.cols.r, E.cols.C1, E.cols.C2], view.blockRows(c.encryption.blocks).map((r) => ({ cells: [{ text: r.position }, { text: `${r.byte} ${r.char}` }, { text: r.r }, { text: r.C1 }, { text: r.C2 }] })))),
    h('p', { class: 'note', text: E.size(view.ciphertextSize(c.encryption.blocks)) }),
  );
}

// Il cifrato di adesso sotto i pulsanti dei nonce: la tabella e' in 1.3, piu'
// in basso. La riga si illumina solo a una scelta sui nonce (o a una chiave
// nuova con i nonce casuali), non a ogni lettera del messaggio.
let cipherNowId = '0:0';

function updateCipherNow(c) {
  const id = `${state.round}:${state.draw}`;
  const flash = id !== cipherNowId;
  cipherNowId = id;
  const summary = view.cipherSummary(c.encryption, c.decryption, state.nonces, state.draw);
  fill(regions.cipherNow, h('p', { class: 'cipher-now' }, h('span', { class: flash ? 'flash' : null, text: text.input.cipherNow(summary) })));
}

function updateDecryption(c) {
  const D = text.decrypt;
  const first = view.firstBlock(c.encryption.blocks, c.decryption);
  const ok = c.decryption.ok && c.decryption.text === c.encryption.text;
  fill(
    regions.decrypt,
    first && [
      subtitle(D.firstTitle),
      staleNote(text.scheme.stale),
      value(D.labels.C1, first.C1),
      value(D.labels.C2, first.C2),
      value(D.labels.S, first.S),
      check(first.sameS, D.sameS(first.sameS)),
      value(D.labels.M, first.M),
      check(first.decoded >= 0, D.decoded(first.decoded, first.char)),
    ],
    value(D.resultLabel, c.decryption.text ?? ''),
    check(ok, D.check(ok)),
  );
}

function updateVerify() {
  const V = text.verify;
  const result = computed.verify;
  if (!result || !result.value) {
    fill(regions.verify, pending(result));
    return;
  }
  const rows = result.value;
  const ok = rows.filter((r) => r.ok).length;
  fill(
    regions.verify,
    h('p', { class: ok === rows.length ? 'check is-ok' : 'check is-bad' }, h('strong', { text: V.summary(ok, rows.length) })),
    h(
      'details',
      { class: 'details' },
      h('summary', { text: V.details(rows.length) }),
      view.checkGroups(rows).map((g) => [
        subtitle(V.groups[g.group]),
        table('discussion vectors', [V.cols.check, V.cols.expected, V.cols.result], g.rows.map((r) => ({
          cells: [{ head: true, text: r.name }, { node: h('code', { text: r.expected }) }, { class: r.ok ? 'is-ok' : 'is-bad', node: h('span', { 'aria-label': r.ok ? V.ok : V.failed, text: r.ok ? '✓' : '✗' }) }],
        }))),
      ]),
    ),
  );
}

// ---------------------------------------------------------------------------
// 2. Il cifrario di Cesare
// ---------------------------------------------------------------------------

function caesarSection() {
  const S = text.sections;
  const C = text.caesarCipher;
  for (const name of ['shiftHelp', 'caesarLive', 'compare', 'propertiesLive', 'propertiesStats']) regions[name] = h('div');
  controls.shift = h('input', {
    'data-control': 'shift',
    'data-min': 0,
    'data-max': 25,
    type: 'text',
    inputmode: 'numeric',
    class: 'shift',
    ...PRIVATE_FIELD,
    maxlength: view.SHIFT_MAX_LENGTH,
    'aria-describedby': 'shift-help',
    oninput: (e) => changeFields({ shiftText: e.target.value.slice(0, view.SHIFT_MAX_LENGTH) }),
  });
  controls.shift.value = state.fields.shiftText;
  regions.caesar = h(
    'section',
    { class: 'section' },
    title('hw2a-caesar', 0, S.caesar),
    paras(text.caesar.intro),
    title('hw2a-caesar-cipher', 1, S.caesarCipher),
    paras(C.intro),
    h('div', { class: 'controls' }, h('label', null, h('span', { text: C.shiftLabel }), controls.shift)),
    regions.shiftHelp,
    regions.caesarLive,
    title('hw2a-compare', 1, S.compare),
    regions.compare,
    title('hw2a-properties', 1, S.properties),
    paras(text.properties.intro),
    regions.propertiesLive,
    regions.propertiesStats,
  );
  return regions.caesar;
}

function updateCaesar() {
  const c = current();
  const C = text.caesarCipher;
  const P = text.properties;
  const shift = state.applied.shift;
  const table26 = view.substitution(shift);
  fill(
    regions.caesarLive,
    subtitle(C.tableTitle),
    h(
      'div',
      { class: 'subst', role: 'table', 'aria-label': C.tableTitle },
      h('div', { class: 'subst-row', role: 'row' }, h('span', { class: 'subst-head', role: 'rowheader', text: C.plainRow }), table26.plain.map((l) => h('span', { role: 'cell', text: l }))),
      h('div', { class: 'subst-row is-cipher', role: 'row' }, h('span', { class: 'subst-head', role: 'rowheader', text: C.cipherRow }), table26.cipher.map((l) => h('span', { role: 'cell', text: l }))),
    ),
    staleNote(C.stale),
    value(C.cipherLabel, c.caesar.cipher),
    value(C.decryptedLabel, c.caesar.decrypted),
    check(c.caesar.ok, C.check(c.caesar.ok)),
    h('p', { text: C.top(c.caesar) }),
  );
  const F = text.fmt;
  const letters = view.letterChart(state.applied.message, F.decimal);
  const cipherLetters = view.letterChart(c.caesar.cipher, F.decimal, shift);
  fill(
    regions.propertiesLive,
    h(
      'div',
      { class: 'charts' },
      figure('properties/letters', P.lettersChart, hw.drawBarChart, letters, { wide: false, tip: view.tips.letters(letters, text.tips), items: view.legends.letters(text) }),
      figure('properties/cipher', P.cipherChart(shift), hw.drawBarChart, cipherLetters, { wide: false, tip: view.tips.letters(cipherLetters, text.tips), items: view.legends.cipher(text) }),
    ),
  );
  updateAlgorithm();
}

function updateCompare() {
  const C = text.compare;
  const c = current();
  const rows = C.rows(view.ciphertextSize(c.encryption.blocks));
  fill(
    regions.compare,
    h('p', { text: C.intro }),
    table('discussion compare', C.cols, rows.map((row) => ({ cells: [{ head: true, text: row[0] }, ...row.slice(1).map((cell) => ({ text: cell }))] }))),
    paras(C.after),
  );
}

function updateProperties() {
  const P = text.properties;
  const F = text.fmt;
  const s = computed.stats && computed.stats.value;
  if (!s) {
    fill(regions.propertiesStats, pending(computed.stats));
    return;
  }
  const bytes = view.ecBytesChart(s, F.decimal);
  fill(
    regions.propertiesStats,
    h('p', { text: P.sampleIntro(s) }),
    figure('properties/bytes', P.bytesChart(s), hw.drawBarChart, bytes, { tip: view.tips.ecBytes(bytes, text.tips), items: view.legends.bytes(text) }),
    subtitle(P.tableTitle),
    table('discussion ciphers', [P.cols.text, P.cols.symbols, P.cols.entropy, P.cols.ic], view.cipherRows(s).map((r) => ({
      cells: [{ head: true, text: P.rowNames[r.key] }, { text: F.int(r.symbols) }, { text: P.entropyCell(r.entropy, r.max) }, { text: P.icCell(r.ic, r.uniformIc) }],
    }))),
    h('p', { text: P.repeated(s) }),
    tests('caesar', s),
    tests('ec', s),
    paras(P.explain(s)),
  );
}

// ---------------------------------------------------------------------------
// 3. Crittanalisi statistica
// ---------------------------------------------------------------------------

function cryptanalysisSection() {
  const S = text.sections;
  for (const name of ['corpus', 'algorithmLive', 'lengths', 'methods']) regions[name] = h('div');
  regions.cryptanalysis = h(
    'section',
    { class: 'section' },
    title('hw2a-cryptanalysis', 0, S.cryptanalysis),
    paras(text.cryptanalysis.intro),
    title('hw2a-corpus', 1, S.corpus),
    paras(text.corpus.intro),
    regions.corpus,
    title('hw2a-algorithm', 1, S.algorithm),
    paras(text.algorithm.intro),
    formulas(text.algorithm.formula),
    subtitle(text.algorithm.liveTitle),
    regions.algorithmLive,
    paras(text.algorithm.after),
    title('hw2a-lengths', 1, S.lengths),
    regions.lengths,
    title('hw2a-methods', 1, S.methods),
    paras(text.methods.intro),
    h('ul', { class: 'roles' }, text.methods.list.map((item) => h('li', null, h('strong', { text: text.methodNames[item.method] }), `: ${item.text}`))),
    regions.methods,
    title('hw2a-limits', 1, S.limits),
    paras(text.limits.paras),
  );
  return regions.cryptanalysis;
}

function updateCorpus() {
  const C = text.corpus;
  const F = text.fmt;
  const s = computed.stats && computed.stats.value;
  if (!s) {
    fill(regions.corpus, pending(computed.stats));
    return;
  }
  const chart = view.corpusChart(s, F.decimal);
  fill(
    regions.corpus,
    subtitle(C.chaptersTitle),
    table('discussion chapters', [C.cols.number, C.cols.title, C.cols.letters, C.cols.role], view.chapterRows(s).map((c) => ({
      class: `is-${c.role}`,
      cells: [{ head: true, text: c.number }, { text: c.title }, { text: F.int(c.letters) }, { text: C.roles[c.role] }],
    }))),
    figure('corpus/letters', C.chart(s), hw.drawBarChart, chart, { tip: view.tips.corpus(chart, text.tips), items: view.legends.corpus(text) }),
    paras(C.facts(s)),
    tests('corpus', s),
    paras(C.modelsIntro),
    formulas(C.formula),
    subtitle(C.modelsTitle),
    table('discussion models', ['order', 'beta', 'crossEntropy', 'redundancy', 'unicity'].map((k) => C.modelCols[k]), view.modelRows(s).map((r) => ({
      cells: [{ head: true, text: `${r.order} (${C.orderName(r.order)})` }, { text: F.num(r.beta, r.beta < 1 ? 1 : 0) }, { text: F.num(r.crossEntropy, 3) }, { text: F.num(r.redundancy, 3) }, { text: F.num(r.unicity, 1) }],
    }))),
    paras(C.after(s)),
  );
}

function updateAlgorithm() {
  const A = text.algorithm;
  const F = text.fmt;
  const models = languageModels();
  if (!models) {
    fill(regions.algorithmLive, computed.stats && computed.stats.error ? pending(computed.stats) : h('p', { class: 'note pending', role: 'status', text: A.pending }));
    return;
  }
  const c = current();
  const shift = state.applied.shift;
  const crack = hw.crackCaesar(c.caesar.cipher, models);
  const chart = view.posteriorChart(crack, shift, F.decimal);
  const candidates = view.candidateRows(crack);
  fill(
    regions.algorithmLive,
    check(crack.key === shift, A.live(crack, shift)),
    figure('algorithm/posterior', A.posteriorChart, hw.drawBarChart, chart, { tip: view.tips.posterior(crack, text.tips), link: view.links.candidates(candidates), items: view.legends.posterior(text) }),
    subtitle(A.candidatesTitle),
    table('discussion candidates', [A.candidateCols.shift, A.candidateCols.perLetter, A.candidateCols.posterior, A.candidateCols.text], candidates.map((r) => ({
      class: r.shift === crack.key ? 'is-current' : null,
      cells: [{ head: true, text: r.shift }, { text: F.num(r.perLetter, 3) }, { text: F.prob(r.posterior) }, { node: h('code', { text: r.text.length > 60 ? `${r.text.slice(0, 60)}...` : r.text }) }],
    })), view.LINKED_TABLES.candidates),
    paras(A.fit(view.fitChecks(crack, models))),
  );
}

function updateLengths() {
  const L = text.lengths;
  const F = text.fmt;
  const s = computed.stats && computed.stats.value;
  if (!s) {
    fill(regions.lengths, pending(computed.stats));
    return;
  }
  const chart = view.successChart(s, F.decimal);
  // il tasso di successo (con il suo intervallo) e il limite di Chernoff sono anche colonne della tabella
  const lengths = table('compact lengths', [L.cols.length, L.cols.trials, L.cols.rate, L.cols.interval, L.cols.bound], view.lengthRows(s).map((r) => ({
    cells: [{ text: r.length }, { text: F.int(r.trials) }, { text: F.pct(r.rates.unigram) }, { text: `${F.pct(r.interval[0])} - ${F.pct(r.interval[1])}` }, { text: F.pct(r.bound) }],
  })), view.LINKED_TABLES.lengths, [null, null, 'series:0', 'series:0', 'series:1']);
  const legend = tie('lengths/success', view.legends.success(text), lengths);
  fill(
    regions.lengths,
    paras(L.intro(s)),
    figure('lengths/success', L.chart, hw.drawLineChart, chart, { reveal: 200, tip: view.tips.success(s, text.tips), link: view.links.lengths, ...legend }),
    subtitle(L.tableTitle),
    h('div', { class: 'scroll' }, lengths),
    paras(L.explain(s)),
  );
}

function updateMethods() {
  const M = text.methods;
  const F = text.fmt;
  const s = computed.stats && computed.stats.value;
  if (!s) {
    fill(regions.methods, pending(computed.stats));
    return;
  }
  const chart = view.methodsChart(s, F.decimal);
  // ogni metodo e' una curva del grafico e una riga della tabella delle soglie
  const thresholds = table('discussion thresholds', [M.cols.method, ...M.cols.levels], view.thresholds(s).map((row) => ({
    part: `series:${hw.METHODS.indexOf(row.method)}`,
    cells: [{ head: true, text: text.methodNames[row.method] }, ...row.levels.map((v) => ({ text: v === null ? M.never : String(v) }))],
  })));
  const legend = tie('methods/success', view.legends.methods(text), thresholds);
  fill(
    regions.methods,
    figure('methods/success', M.chart, hw.drawLineChart, chart, { reveal: 200, tip: view.tips.methods(s, text.tips), ...legend }),
    subtitle(M.tableTitle),
    thresholds,
    paras(M.explain(s)),
  );
}

// ---------------------------------------------------------------------------
// 4. L'attacco allo schema giocattolo
// ---------------------------------------------------------------------------

function attackSection() {
  const S = text.sections;
  for (const name of ['exhaustive', 'bsgs', 'kangaroo', 'scaling', 'weaknessesLive']) regions[name] = h('div');
  const D = text.differences;
  const W = text.weaknesses;
  regions.attack = h(
    'section',
    { class: 'section' },
    title('hw2a-attack', 0, S.attack),
    paras(text.attack.intro),
    title('hw2a-exhaustive', 1, S.exhaustive),
    paras(text.exhaustive.intro),
    regions.exhaustive,
    paras(text.exhaustive.after),
    title('hw2a-bsgs', 1, S.bsgs),
    paras(text.bsgs.intro),
    formulas(text.bsgs.formula),
    regions.bsgs,
    paras(text.bsgs.after),
    title('hw2a-kangaroo', 1, S.kangaroo),
    paras(text.kangaroo.intro),
    regions.kangaroo,
    paras(text.kangaroo.after),
    title('hw2a-scaling', 1, S.scaling),
    regions.scaling,
    title('hw2a-differences', 1, S.differences),
    h('p', { text: D.intro }),
    table('discussion differences', D.cols, D.rows.map((row) => ({ cells: [{ head: true, text: row[0] }, { text: row[1] }, { text: row[2] }] }))),
    paras(D.after),
    title('hw2a-real', 1, S.real),
    paras(text.real.paras),
    title('hw2a-weaknesses', 1, S.weaknesses),
    h('p', { text: W.intro }),
    table('discussion weaknesses', [W.cols.weakness, W.cols.origin, W.cols.attack, W.cols.fix], W.rows.map((row) => ({ cells: [{ head: true, text: row[0] }, { text: row[1] }, { text: row[2] }, { text: row[3] }] }))),
    regions.weaknessesLive,
    paras(W.after),
  );
  return regions.attack;
}

function updateAttacks() {
  const c = current();
  const ready = attacks.key === c.publicKey;
  const X = text.exhaustive;
  const B = text.bsgs;
  const ex = ready && attacks.exhaustive;
  if (ex && ex.value) {
    const r = view.exhaustiveSummary(ex.value, state.applied.key);
    fill(regions.exhaustive, r.found ? check(true, X.found(r)) : h('p', { text: X.notFound(r, state.applied.key) }));
  } else fill(regions.exhaustive, pending(ex || null));
  const bs = ready && attacks.bsgs;
  if (bs && bs.value) {
    const r = view.bsgsSummary(bs.value);
    const recovered = r.found ? hw.toyScheme(BigInt(r.key)).decrypt(c.encryption.blocks) : null;
    fill(regions.bsgs, check(r.found, B.result(r)), recovered && [value(B.decryptedLabel, recovered.text ?? ''), check(recovered.ok, B.check(recovered.ok))]);
  } else fill(regions.bsgs, pending(bs || null));
  const ka = ready && attacks.kangaroo;
  if (ka && ka.value) fill(regions.kangaroo, check(ka.value.found, text.kangaroo.result(ka.value)));
  else fill(regions.kangaroo, pending(ka || null));
}

function updateScaling() {
  const C = text.scaling;
  const F = text.fmt;
  const sc = computed.scaling && computed.scaling.value;
  if (!sc) {
    fill(regions.scaling, pending(computed.scaling));
    return;
  }
  const chart = view.scalingChart(sc, F.decimal);
  // ogni attacco: i suoi punti, la sua retta e la sua riga della tabella delle pendenze
  const fits = table('discussion fits', [C.fitCols.method, C.fitCols.slope, C.fitCols.theory, C.fitCols.constant], view.ATTACKS.map((m, i) => ({
    part: `series:${i}`,
    cells: [{ head: true, text: text.attackNames[m] }, { text: `${F.num(sc.fits[m].slope, 3)} ± ${F.num(sc.fits[m].slopeError, 3)}` }, { text: F.num(sc.fits[m].exponent, 1) }, { text: F.num(sc.fits[m].constant, 2) }],
  })));
  const legend = tie('scaling/cost', view.legends.scaling(text), fits);
  fill(
    regions.scaling,
    paras(C.intro(sc)),
    figure('scaling/cost', C.chart, hw.drawLineChart, chart, { reveal: 220, tip: view.tips.scaling(sc, text.tips), ...legend }),
    subtitle(C.fitsTitle),
    fits,
    subtitle(C.extrapolationTitle),
    table('discussion extrapolation', ['bits', 'exhaustive', 'best', 'here', 'fast', 'memory'].map((k) => C.extrapolationCols[k]), view.extrapolationRows(sc).map((r) => ({
      cells: [{ head: true, text: r.bits }, { text: F.pow2(r.log2.exhaustive) }, { text: F.pow2(r.best) }, { text: F.duration(r.here) }, { text: F.duration(r.fast) }, { text: C.memory(r.memory) }],
    }))),
    paras(C.explain(sc)),
  );
}

function updateWeaknesses() {
  const W = text.weaknesses;
  const c = current();
  const best = c.reuse.attack && c.reuse.attack.candidates.length ? c.reuse.attack.candidates[0] : null;
  fill(
    regions.weaknessesLive,
    subtitle(W.reuseTitle),
    staleNote(text.scheme.stale),
    paras(W.reuse(c.reuse)),
    best && [value(W.reuseResult, best.text), check(best.text === state.applied.message, W.reuseCheck(best.text === state.applied.message))],
    subtitle(W.augustusTitle),
    h('p', { text: W.augustus }),
    c.augustus.ok ? value('', c.augustus.text ?? '') : h('p', { class: 'note', text: W.augustusFail }),
    h('p', { text: W.augustusAfter }),
  );
}

// ---------------------------------------------------------------------------
// 5, 6 e 7
// ---------------------------------------------------------------------------

function testsSection() {
  regions.tests = h('div');
  return h('section', { class: 'section' }, title('hw2a-tests', 0, text.sections.tests), h('p', { text: text.tests.intro }), regions.tests);
}

function updateTests() {
  const T = text.tests;
  const F = text.fmt;
  const s = computed.stats && computed.stats.value;
  if (!s) {
    fill(regions.tests, pending(computed.stats));
    return;
  }
  const summary = view.testSummary(s);
  fill(
    regions.tests,
    h('p', { text: T.keysIntro(s) }),
    tests('keys', s),
    table('discussion summary-tests', [T.cols.subject, T.cols.hypothesis, T.cols.p, T.cols.verdict, T.cols.expected], summary.all.map((t) => {
      const rejected = t.result.verdict === 'reject';
      return {
        class: rejected ? 'is-rejected' : null,
        cells: [{ head: true, text: text.stats.groups[t.group] }, { text: text.stats.labels[t.group][t.key] }, { text: F.pval(t.result.pValue) }, { text: text.stats.verdict[rejected ? 'reject' : 'notReject'] }, { text: text.stats.expected[t.expected] }],
      };
    })),
    paras(T.after(summary)),
  );
}

function historySection() {
  const H = text.history;
  return h(
    'section',
    { class: 'section' },
    title('hw2a-history', 0, text.sections.history),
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
  return h('section', { class: 'section' }, title('hw2a-conclusion', 0, text.sections.conclusion), regions.conclusion);
}

function updateConclusion() {
  fill(regions.conclusion, paras(text.conclusion((computed.stats && computed.stats.value) || null)));
}

// ---------------------------------------------------------------------------
// Aggiornamenti e calcoli lunghi
// ---------------------------------------------------------------------------

function updateStats() {
  updateProperties();
  updateCorpus();
  updateAlgorithm();
  updateLengths();
  updateMethods();
  updateTests();
  updateConclusion();
}

function updateScheme() {
  const c = current();
  updateKeys(c);
  updateEncryption(c);
  updateDecryption(c);
  updateCipherNow(c);
  updateCaesar();
  updateCompare();
  updateWeaknesses();
  updateAttacks();
  scheduleAttacks();
}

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

let attackTimer = null;

// Gli attacchi ripartono quando la chiave smette di cambiare; quelli sulla
// chiave vecchia vengono fermati alla fetta successiva.
function scheduleAttacks() {
  const publicKey = current().publicKey;
  if (attacks.key === publicKey) return;
  clearTimeout(attackTimer);
  attackTimer = setTimeout(() => startAttacks(publicKey), 400);
}

function startAttacks(publicKey) {
  if (attacks.token) attacks.token.cancelled = true;
  const token = { cancelled: false };
  Object.assign(attacks, { key: publicKey, token, exhaustive: null, bsgs: null, kangaroo: null });
  updateAttacks();
  const run = (name) => hw.runStepsAsync(() => cancellable(hw.attackSteps(name, publicKey), token)).then(
    (value) => {
      if (token.cancelled || value === null) return;
      attacks[name] = { value };
      updateAttacks();
    },
    (error) => {
      if (token.cancelled) return;
      attacks[name] = { error: message(error) };
      updateAttacks();
    },
  );
  // the quick ones first: the exhaustive search takes seconds
  run('bsgs').then(() => run('kangaroo')).then(() => run('exhaustive'));
}

function startComputations() {
  setTimeout(() => {
    try {
      computed.verify = { value: hw.verifyAll() };
    } catch (error) {
      computed.verify = { error: message(error) };
    }
    updateVerify();
  }, 50);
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
  hw.scalingAsync().then(
    (value) => {
      computed.scaling = { value };
      updateScaling();
    },
    (error) => {
      computed.scaling = { error: message(error) };
      updateScaling();
    },
  );
  startAttacks(current().publicKey);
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
  document.title = 'Homework #2 - Statistics';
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
  text = HW2A_TEXTS[state.lang];
  renderChrome();
  const app = document.getElementById('app');
  fill(app, assignmentSection(), schemeSection(), caesarSection(), cryptanalysisSection(), attackSection(), testsSection(), historySection(), conclusionSection(), toTopButton());
  updateInputs(view.readInputs(state.fields));
  const c = current();
  updateKeys(c);
  updateEncryption(c);
  updateDecryption(c);
  updateCipherNow(c);
  updateVerify();
  updateCaesar();
  updateCompare();
  updateWeaknesses();
  updateAttacks();
  updateScaling();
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
