/*
 * Homework #5 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework5.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-5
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

// src/pages/statistics/hw5/view.js
// Logica di presentazione dell'Homework #5, condivisa fra la pagina del sito
// (React) e il programma scaricabile (DOM puro): le sezioni, la lettura dei
// campi, le righe delle tabelle, i dati dei grafici e i fatti che i testi
// citano. Tenerla qui impedisce che le due versioni dicano cose diverse
// sugli stessi numeri.
const hw = Homework5;
const { reveal: revealChart } = kitReveal$;

/** The sections of the homework, in page order: ids for the anchors, keys for the titles. */
const SECTIONS = [
  { id: 'hw5-assignment', key: 'assignment', level: 0 },
  { id: 'hw5-exercise1', key: 'exercise1', level: 0 },
  { id: 'hw5-idea', key: 'idea', level: 1 },
  { id: 'hw5-try-coins', key: 'tryCoins', level: 2 },
  { id: 'hw5-functions', key: 'functions', level: 1 },
  { id: 'hw5-riemann', key: 'riemann', level: 1 },
  { id: 'hw5-lebesgue', key: 'lebesgue', level: 1 },
  { id: 'hw5-try-slices', key: 'trySlices', level: 2 },
  { id: 'hw5-results', key: 'results', level: 1 },
  { id: 'hw5-compare', key: 'compare', level: 1 },
  { id: 'hw5-efficiency', key: 'efficiency', level: 1 },
  { id: 'hw5-pathological', key: 'pathological', level: 1 },
  { id: 'hw5-traffic', key: 'traffic', level: 1 },
  { id: 'hw5-montecarlo', key: 'montecarlo', level: 1 },
  { id: 'hw5-try-mc', key: 'tryMc', level: 2 },
  { id: 'hw5-exercise2', key: 'exercise2', level: 0 },
  { id: 'hw5-liouville', key: 'liouville', level: 1 },
  { id: 'hw5-erf', key: 'erf', level: 1 },
  { id: 'hw5-area', key: 'area', level: 1 },
  { id: 'hw5-try-area', key: 'tryArea', level: 2 },
  { id: 'hw5-rules', key: 'rules', level: 1 },
  { id: 'hw5-infinity', key: 'infinity', level: 1 },
  { id: 'hw5-convergence', key: 'convergence', level: 1 },
  { id: 'hw5-series', key: 'series', level: 1 },
  { id: 'hw5-approximations', key: 'approximations', level: 1 },
  { id: 'hw5-ours', key: 'ours', level: 1 },
  { id: 'hw5-reference', key: 'reference', level: 1 },
  { id: 'hw5-methods', key: 'methods', level: 1 },
  { id: 'hw5-table', key: 'table', level: 1 },
  { id: 'hw5-quantiles', key: 'quantiles', level: 1 },
  { id: 'hw5-tails', key: 'tails', level: 1 },
  { id: 'hw5-try-alarm', key: 'tryAlarm', level: 2 },
  { id: 'hw5-data', key: 'data', level: 1 },
  { id: 'hw5-checks', key: 'checks', level: 0 },
  { id: 'hw5-tests', key: 'tests', level: 0 },
  { id: 'hw5-history', key: 'history', level: 0 },
  { id: 'hw5-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index: the sections with their titles in the current language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

/** Points [x, f(x)] of a curve, the infinite values cut at the cap. */
function curveOf(f, a, b, count, cap = Infinity) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = a + ((b - a) * i) / count;
    const v = f(x);
    if (Number.isNaN(v)) return [x, NaN];
    return [x, Math.max(-cap, Math.min(cap, v))];
  });
}

const clampLog = (v) => Math.min(10, Math.max(1e-17, v));

// ---------------------------------------------------------------------------
// Part 1, sezioni 1.1 e Prova: l'area sotto la campana
// ---------------------------------------------------------------------------

/** The controls of the first example: mu, sigma, z on a grid of 0.01, the rule, n, and two of the three ways around -infinity. */
const AREA = Object.freeze({
  zRange: Object.freeze([-4, 4]),
  zStep: 0.01,
  mus: Object.freeze([-2, -1, 0, 1, 2]),
  sigmas: Object.freeze([0.5, 1, 2]),
  nMax: 32,
  strategies: Object.freeze(['symmetry', 'truncation']),
  defaults: Object.freeze({ mu: 0, sigma: 1, z: 1.96, rule: 'simpson', n: 4, strategy: 'symmetry' }),
});

const Z_STEPS = Math.round((AREA.zRange[1] - AREA.zRange[0]) / AREA.zStep);
const zOfIndex = (i) => Number((AREA.zRange[0] + i * AREA.zStep).toFixed(2));
const indexOfZ = (z) => Math.round((z - AREA.zRange[0]) / AREA.zStep);

/**
 * The first example: F(x) for X ~ N(mu, sigma^2) with one rule and n
 * pieces. With the symmetry the pieces cover [mu, x] and the half to the
 * left of mu counts 1/2 (for x < mu they cover [x, mu] and are taken away
 * from 1/2); with the truncation they cover [mu - 4 sigma, x], and
 * Phi(-4) = 3.2e-5 is left out.
 */
function areaState({ mu, sigma, z, rule, n, strategy }, decimal = '.') {
  const x = mu + sigma * z;
  const x0 = mu - 4 * sigma;
  const x1 = mu + 4 * sigma;
  const f = (t) => hw.normalDensity(t, mu, sigma);
  const k = hw.validN(rule, n);
  let a = x0;
  let b = Math.max(x, x0);
  let base = 0;
  let sign = 1;
  if (strategy === 'symmetry') {
    base = 0.5;
    a = Math.min(mu, x);
    b = Math.max(mu, x);
    sign = x >= mu ? 1 : -1;
  }
  const pieces = b > a ? hw.rulePieces(f, a, b, rule, k) : [];
  const sum = pieces.reduce((s, p) => s + p.area, 0);
  const value = base + sign * sum;
  const exact = hw.normalCdf(z);
  const yMax = (1.15 * hw.phi(0)) / sigma;
  return {
    x,
    n: k,
    value,
    exact,
    error: Math.abs(value - exact),
    evaluations: b > a ? hw.evaluationsOf(rule, k) : 0,
    a,
    b,
    sign,
    base,
    sum,
    // the area as the rule gives it and as it is (`total`, `exact`): the guide of the chart speaks of them
    chart: { x0, x1, yMin: 0, yMax, curve: curveOf(f, x0, x1, 240), from: x0, to: x, pieces, xTicks: hw.niceTicks(x0, x1, 9), yTicks: hw.niceTicks(0, yMax, 4), decimal, total: value, exact },
  };
}

/** The point x of "Try it: the area under the bell" as a vertical line to drag, on the grid of z. */
const zHandle = (state, mu, sigma, label) => [{ id: 'z', axis: 'x', value: state.x, min: mu + sigma * AREA.zRange[0], max: mu + sigma * AREA.zRange[1], step: sigma * AREA.zStep, label }];

/** The index of z (the slider) for the point x where the line of zHandle is. */
const zIndexAt = (x, mu, sigma) => Math.min(Z_STEPS, Math.max(0, indexOfZ((x - mu) / sigma)));

/** An animation that draws a line chart point by point, as its x grows (chartkit/kitReveal.js): n, the steps, the terms. */
const reveal = revealChart;

/** The picture of section 1.1: Phi(1.96) = 0.975 as the area under the bell, with no pieces. */
function bellChart(decimal = '.') {
  const s = areaState({ ...AREA.defaults, n: 2 }, decimal);
  return { ...s.chart, pieces: [], mu: AREA.defaults.mu, sigma: AREA.defaults.sigma };
}

// ---------------------------------------------------------------------------
// 1.2 Le cinque regole
// ---------------------------------------------------------------------------

/** The rules and the n of the table of section 1.2. */
const RULES_N = 16;

/** The five rules on Phi(1.96) with n = 16: value, error, values of phi used. */
const ruleRows = () =>
  hw.RULES.map((rule) => {
    const n = hw.validN(rule, RULES_N);
    const value = hw.cdfStandard(hw.CONVERGENCE_Z, { rule, n });
    return { rule, n, value, error: Math.abs(value - hw.normalCdf(hw.CONVERGENCE_Z)), evaluations: hw.evaluationsOf(rule, n) };
  });

/** The nodes and weights of Gauss-Legendre with 5 points, on [-1, 1]. */
function gaussRows(n = 5) {
  const { nodes, weights } = hw.gaussLegendre(n);
  return nodes.map((t, i) => ({ i: i + 1, node: t, weight: weights[i] }));
}

// ---------------------------------------------------------------------------
// 1.3 Il problema di -infinito
// ---------------------------------------------------------------------------

/** The columns of the table of section 1.3: the symmetry, the truncation at -4 and at -8, the substitution. */
const STRATEGY_COLUMNS = Object.freeze([
  Object.freeze({ strategy: 'symmetry', lower: null }),
  Object.freeze({ strategy: 'truncation', lower: 4 }),
  Object.freeze({ strategy: 'truncation', lower: 8 }),
  Object.freeze({ strategy: 'substitution', lower: null }),
]);

/** The rows of section 1.3 for one rule: z, Phi(z), and the error of every way around -infinity. */
function strategyTable(rule) {
  return hw.strategyRows().map((row) => ({
    z: row.z,
    reference: row.reference,
    errors: STRATEGY_COLUMNS.map((c) => row.cells.find((cell) => cell.rule === rule && cell.strategy === c.strategy && (c.lower === null || cell.lower === c.lower)).error),
  }));
}

/** What the text of section 1.3 says: the largest error of every column for both rules, and what the truncation at -4 leaves out. */
function strategyFacts() {
  const out = {};
  for (const { rule } of hw.STRATEGY_RULES) out[rule] = STRATEGY_COLUMNS.map((_, c) => Math.max(...strategyTable(rule).map((r) => r.errors[c])));
  return { ...out, leftOut4: hw.normalCdf(-4), leftOut8: hw.normalCdf(-8), n: hw.STRATEGY_RULES[0].n };
}

// ---------------------------------------------------------------------------
// 1.4 Quanti punti servono
// ---------------------------------------------------------------------------

/** The convergence chart: error against n for the five rules, on logarithmic axes. */
function convergenceChart(study, decimal = '.') {
  return {
    x: study.rows.map((r) => r.n),
    logX: true,
    logY: true,
    yMin: 1e-17,
    yMax: 1,
    yTicks: [1e-16, 1e-12, 1e-8, 1e-4, 1],
    xTicks: [2, 16, 128, 1024, 8192],
    decimal,
    series: hw.RULES.map((rule, i) => ({ values: study.rows.map((r) => (r.errors[rule] === null ? null : clampLog(r.errors[rule]))), colorIndex: i })),
  };
}

/** The numbers the text of section 1.4 quotes. */
function convergenceFacts(study) {
  const at = (n) => study.rows.find((r) => r.n === n);
  return { orders: study.orders, enough: study.enough, simpson16: at(16).errors.simpson, gauss8: at(8).errors.gauss, left16384: at(16384).errors.left, midpoint16384: at(16384).errors.midpoint, reference: study.reference, z: study.z };
}

// ---------------------------------------------------------------------------
// 1.5 La tavola, 1.6 i quantili
// ---------------------------------------------------------------------------

/** The cells of the table that the text points at: the z of the most used quantiles. */
const ZTABLE_MARKS = Object.freeze([1.28, 1.64, 1.65, 1.96, 2.33, 2.57, 2.58]);

const isMarkedZ = (z) => ZTABLE_MARKS.some((m) => Math.abs(m - z) < 1e-9);

/** The quantiles of section 1.6, with the difference from the reference (Acklam's approximation and one step of Halley). */
const quantileRows = () =>
  hw.QUANTILE_LEVELS.map((p) => {
    const q = hw.quantileNewton(p);
    return { p, z: q.z, steps: q.steps.length, reference: q.reference, difference: Math.abs(q.z - q.reference) };
  });

/** The level whose Newton steps the page shows one by one: the 1.96 of every 95% interval. */
const NEWTON_P = 0.975;

/** The steps of Newton's method for NEWTON_P, with the error of each against the final value. */
function newtonRows(p = NEWTON_P) {
  const q = hw.quantileNewton(p);
  return q.steps.map((s) => ({ ...s, error: Math.abs(s.z - q.z) }));
}

/** The chart of the Newton steps: the error after each step, on a logarithmic axis; `goal` is the value they reach. */
function newtonChart(rows, decimal = '.') {
  return {
    x: rows.map((r) => r.k),
    logY: true,
    yMin: 1e-17,
    yMax: 10,
    yTicks: [1e-16, 1e-12, 1e-8, 1e-4, 1],
    xTicks: rows.map((r) => r.k).filter((k) => k % 2 === 1),
    decimal,
    goal: rows[rows.length - 1].z,
    series: [{ values: rows.map((r) => (r.error === 0 ? 1e-17 : clampLog(r.error))), colorIndex: 0 }],
  };
}

// ---------------------------------------------------------------------------
// 1.7 Le code e le soglie d'allarme
// ---------------------------------------------------------------------------

/** The chart of the tails: the relative error of 1 - Phi(k) and of Phi(-k) integrated directly. */
function tailChart(rows, decimal = '.') {
  return {
    x: rows.map((r) => r.k),
    logY: true,
    yMin: 1e-17,
    yMax: 1e4,
    yTicks: [1e-16, 1e-12, 1e-8, 1e-4, 1],
    xTicks: rows.map((r) => r.k),
    decimal,
    series: [
      { values: rows.map((r) => clampLog(r.subtractionError || 1e-17)), colorIndex: 1 },
      { values: rows.map((r) => clampLog(r.directError || 1e-17)), colorIndex: 2 },
    ],
  };
}

/** What the text of section 1.7 quotes: where the subtraction loses digits, and the worst error of the direct integral. */
function tailFacts(rows) {
  const first = (limit) => {
    const r = rows.find((row) => row.subtractionError > limit);
    return r ? r.k : null;
  };
  return { micro: first(1e-6), total: first(0.5), worstDirect: Math.max(...rows.map((r) => r.directError)), at8: rows.find((r) => r.k === 8), at9: rows.find((r) => r.k === 9) };
}

/** The events a day and the false alarms the reader accepts, in the example of the alarm threshold. */
const ALARM_EVENTS = Object.freeze([1e4, 1e5, 1e6, 1e7]);
const ALARM_RATES = Object.freeze({ tenDay: 10, day: 1, week: 1 / 7, month: 1 / 30 });
const ALARM_DEFAULT = Object.freeze({ events: 1e6, rate: 'day' });

/** The accepted rate of "Try it: the alarm threshold" as a line to drag on the axis of the tails (logarithmic), among the rates of the choices. */
const rateHandle = (state, label) => [{ id: 'rate', axis: 'y', value: state.target, values: Object.values(ALARM_RATES).map((r) => r / state.events), label }];

/** The rate of the choices whose line lies nearest, in the logarithms, to the value v. */
const rateAt = (v, events) => Object.keys(ALARM_RATES).reduce((a, b) => (Math.abs(Math.log10(ALARM_RATES[b] / events / v)) < Math.abs(Math.log10(ALARM_RATES[a] / events / v)) ? b : a));

/** The thresholds of the table of section 1.7, with a million events a day. */
const ALARM_KS = Object.freeze([2, 3, 4, 5, 6]);

const alarmRows = (events = 1e6) =>
  ALARM_KS.map((k) => {
    const normal = hw.tailDirect(k);
    const heavy = hw.heavySf(k);
    return { k, normal, heavy, normalPerDay: events * normal, heavyPerDay: events * heavy, ratio: heavy / normal };
  });

/** The example of the alarm threshold: the k for the accepted rate, and what heavy tails would make of it. */
function alarmState(events, rate) {
  const perDay = ALARM_RATES[rate];
  const target = perDay / events;
  const t = hw.alarmThreshold(target);
  return { events, rate, perDay, target, k: t.k, steps: t.steps, heavyRate: hw.heavySf(t.k), heavyPerDay: events * hw.heavySf(t.k) };
}

/** The chart of the example: the two tails on a logarithmic axis, and the accepted rate as a dashed line; with the events a day, the threshold and what heavy tails make of it. */
function alarmChart(state, decimal = '.') {
  const ks = Array.from({ length: 81 }, (_, i) => i / 10);
  return {
    x: ks,
    logY: true,
    yMin: 1e-16,
    yMax: 1,
    yTicks: [1e-15, 1e-12, 1e-9, 1e-6, 1e-3, 1],
    xTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    decimal,
    events: state.events,
    threshold: state.k,
    heavyPerDay: state.heavyPerDay,
    series: [
      { values: ks.map((k) => hw.tailDirect(k)), colorIndex: 0, dots: false },
      { values: ks.map((k) => hw.heavySf(k)), colorIndex: 1, dots: false },
      { values: ks.map(() => state.target), colorIndex: 6, dashed: true },
    ],
  };
}

// ---------------------------------------------------------------------------
// 1.8 Il modello alla prova dei dati: i campi e la funzione di ripartizione empirica
// ---------------------------------------------------------------------------

/** How many characters each field accepts. */
const FIELD_LENGTH = Object.freeze({ seed: 10, sample: 6, points: 5, reps: 4 });

const DEFAULT_PARAMS = Object.freeze({ seed: hw.DEFAULT_SEED, sample: hw.DEFAULT_SAMPLE, points: hw.DEFAULT_POINTS, reps: hw.DEFAULT_REPS });

/** The text of the fields for some parameters. */
const fieldsOf = (params) => ({ seedText: String(params.seed), sampleText: String(params.sample), pointsText: String(params.points), repsText: String(params.reps) });

const DEFAULT_INPUTS = Object.freeze(fieldsOf(DEFAULT_PARAMS));

/** The four fields, read and checked. */
const readInputs = ({ seedText, sampleText, pointsText, repsText }) => ({
  seed: hw.parseInteger(seedText, hw.LIMITS.seed),
  sample: hw.parseInteger(sampleText, hw.LIMITS.sample),
  points: hw.parseInteger(pointsText, hw.LIMITS.points),
  reps: hw.parseInteger(repsText, hw.LIMITS.reps),
});

const sameParams = (a, b) => a.seed === b.seed && a.sample === b.sample && a.points === b.points && a.reps === b.reps;

/** The parameters after a change of the fields: every valid field takes its new value, the others keep the last valid one. */
function applyInputs(read, previous) {
  const pick = (r, old) => (r.ok ? r.value : old);
  const next = { seed: pick(read.seed, previous.seed), sample: pick(read.sample, previous.sample), points: pick(read.points, previous.points), reps: pick(read.reps, previous.reps) };
  return sameParams(next, previous) ? previous : next;
}

const allValid = (read) => read.seed.ok && read.sample.ok && read.points.ok && read.reps.ok;

/** The parameters as one string, the key of the cache of results. */
const paramsKey = (params) => `${params.seed}|${params.sample}|${params.points}|${params.reps}`;
function parseParamsKey(key) {
  const [seed, sample, points, reps] = key.split('|').map(Number);
  return { seed, sample, points, reps };
}

/** The line under the fields: the parameters of the page, or the reader's, with the button to go back. */
function inputBadge(params, I) {
  const known = sameParams(params, DEFAULT_PARAMS);
  return { known, restore: !known, text: known ? I.badgeTask : I.badgeCustom(params) };
}

/** The window of the charts of section 1.8: the same for both samples, so that the two curves can be compared; a few extreme values of the heavy tails fall outside. */
const ECDF_WINDOW = Object.freeze([-5, 5]);

/** The empirical distribution function of a sample against the numerical Phi, in ECDF_WINDOW; with how many values there are and their test. */
function ecdfChart(report, decimal = '.') {
  const [lo, hi] = ECDF_WINDOW;
  const points = report.ecdf.filter(([v]) => v >= lo && v <= hi);
  const x = points.map(([v]) => v);
  return {
    x,
    points,
    count: report.n,
    test: report.ks,
    yMin: 0,
    yMax: 1,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xTicks: [-4, -2, 0, 2, 4],
    decimal,
    series: [
      { values: points.map(([, F]) => F), colorIndex: 0, dots: false },
      { values: x.map((v) => hw.cdfStandard(v)), colorIndex: 2, dashed: true },
    ],
  };
}

// ---------------------------------------------------------------------------
// Exercise 1: le funzioni, la funzione scritta da chi legge, i grafici di Riemann e di Lebesgue
// ---------------------------------------------------------------------------

/** The functions of the choice of Exercise 1: the nine of the library and the reader's. */
const FUNCTION_KEYS = Object.freeze([...hw.FUNCTIONS, hw.CUSTOM]);

/** The fields of the reader's function, as the page opens. */
const DEFAULT_CUSTOM = Object.freeze({ formula: hw.DEFAULT_FORMULA, aText: String(hw.DEFAULT_RANGE[0]), bText: String(hw.DEFAULT_RANGE[1]) });
const RANGE_LENGTH = 12;

/** The reader's function, read and checked: the two ends and the formula, with the first problem found. */
function readCustom({ formula, aText, bText }) {
  const a = hw.parseNumber(aText, [-hw.RANGE_LIMIT, hw.RANGE_LIMIT]);
  const b = hw.parseNumber(bText, [-hw.RANGE_LIMIT, hw.RANGE_LIMIT]);
  if (!a.ok || !b.ok) return { ok: false, a, b, error: 'range', field: !a.ok ? 'a' : 'b' };
  if (!(a.value < b.value)) return { ok: false, a, b, error: 'order', field: 'b' };
  const result = hw.customFunction(formula, a.value, b.value);
  return result.ok ? { ...result, ok: true } : { ...result, ok: false, field: 'formula' };
}

/** One function of the choice: the library's, or the reader's when it is valid (otherwise the last valid one). */
const specOf = (key, custom) => hw.functionOf(key, custom);

/** The y range of the pictures: the values of f with a margin, an unbounded function cut where most of it is visible. */
function rangeOf(spec) {
  const values = curveOf(spec.f, spec.a, spec.b, 600).map(([, v]) => v).filter(Number.isFinite);
  values.sort((p, q) => p - q);
  let lo = Math.min(0, values[0]);
  let hi = Math.max(0, values[values.length - 1]);
  if (Number.isFinite(spec.cap) || spec.key === hw.CUSTOM) {
    // the top 2% of the values may run to infinity: the picture stops at 1.5 times the 98th percentile
    const p98 = values[Math.floor(0.98 * (values.length - 1))];
    if (hi > 3 * Math.max(1e-12, p98)) hi = 1.5 * p98;
    const p02 = values[Math.floor(0.02 * (values.length - 1))];
    if (lo < 3 * Math.min(-1e-12, p02)) lo = 1.5 * p02;
  }
  const pad = (hi - lo) * 0.06 || 1;
  return [lo < 0 ? lo - pad : 0, hi + pad];
}

/**
 * The picture of a function with Riemann's strips or Lebesgue's layers:
 * n strips with the value at `kind`, or K levels from the smallest value
 * to the largest (or the cap), with their level sets. `exact` is the true
 * integral (referenceOf): the guide of the chart compares the sum of the
 * picture (`total`) with it.
 */
function integralChart(spec, mode, { n = 10, K = 10, kind = 'midpoint', exact = NaN } = {}, decimal = '.') {
  const [yMin, yMax] = rangeOf(spec);
  const cap = Number.isFinite(spec.cap) ? spec.cap : Infinity;
  const base = { a: spec.a, b: spec.b, yMin, yMax, curve: curveOf(spec.f, spec.a, spec.b, 800, Math.max(Math.abs(yMin), Math.abs(yMax)) * 4), mode, kind, xTicks: hw.niceTicks(spec.a, spec.b, 6), yTicks: hw.niceTicks(yMin, yMax, 5), decimal, exact };
  if (mode === 'riemann') {
    const r = hw.riemannSums(spec.f, spec.a, spec.b, n);
    return { chart: { ...base, strips: r.strips, levels: [], sets: [], total: r[kind] }, sums: r };
  }
  const l = hw.lebesgueSums(spec.f, spec.a, spec.b, K, { cap, collect: true });
  return { chart: { ...base, strips: [], levels: l.levels, sets: l.sets, total: l.midpoint, capped: l.capped }, sums: l };
}

/** The numbers of strips and levels of the tables of sections 2.3 and 2.4. */
const SUM_SIZES = Object.freeze([10, 100, 1000]);

/** The Riemann sums of a function for n = 10, 100, 1000. */
const riemannRows = (spec) =>
  SUM_SIZES.map((n) => {
    const r = hw.riemannSums(spec.f, spec.a, spec.b, n);
    return { n, left: r.left, right: r.right, midpoint: r.midpoint, lower: r.lower, upper: r.upper, gap: r.upper - r.lower };
  });

/** The Lebesgue sums of a function for K = 10, 100, 1000 levels. */
const lebesgueRows = (spec) =>
  SUM_SIZES.map((K) => {
    const l = hw.lebesgueSums(spec.f, spec.a, spec.b, K, { cap: spec.cap });
    return { K, lower: l.lower, upper: l.upper, midpoint: l.midpoint, gap: l.upper - l.lower, m: l.m, M: l.M, capped: l.capped };
  });

/** The integral the errors are measured against: the exact one, or hw.referenceIntegral for the reader's function. */
function referenceOf(spec) {
  if (spec.exact !== null) return { value: spec.exact, exact: true, method: 'exact', uncertainty: null };
  return { ...hw.referenceIntegral(spec.f, spec.a, spec.b), exact: false };
}

/** The distribution function of the values, y -> mu{f >= y}, at 200 levels: Lebesgue's view of the function. */
function distributionChart(spec, decimal = '.') {
  const l = hw.lebesgueSums(spec.f, spec.a, spec.b, 200, { cap: spec.cap });
  const width = spec.b - spec.a;
  return {
    x: l.levels,
    yMin: 0,
    yMax: width * 1.05,
    yTicks: hw.niceTicks(0, width, 4),
    xTicks: hw.niceTicks(l.levels[0], l.levels[l.levels.length - 1], 6),
    decimal,
    series: [{ values: l.measures.map((m, k) => (k === 0 ? width : m)), colorIndex: 0, dots: false }],
  };
}

/** The function and its decreasing rearrangement f*, on the same axis s from 0 to b - a: same area, values in another order. */
function rearrangementChart(spec, decimal = '.') {
  const count = 400;
  const r = hw.rearrangement(spec.f, spec.a, spec.b, count, spec.cap);
  const [yMin, yMax] = rangeOf(spec);
  const original = r.s.map((s) => {
    const v = spec.f(spec.a + s);
    return Number.isFinite(v) ? v : v > 0 ? spec.cap : -spec.cap;
  });
  return {
    chart: {
      x: r.s,
      yMin,
      yMax,
      yTicks: hw.niceTicks(yMin, yMax, 5),
      xTicks: hw.niceTicks(0, spec.b - spec.a, 6),
      decimal,
      series: [
        { values: original, colorIndex: 4, dots: false },
        { values: r.values, colorIndex: 0, dots: false },
      ],
    },
    area: r.area,
  };
}

/** The comparison of section 2.5: the error of the two midpoint sums and the gap between lower and upper, against n = K. */
function compareChart(study, decimal = '.') {
  const pick = (v) => (Number.isFinite(v) ? Math.max(1e-14, v) : null);
  // the axis follows the data: from the decade of the smallest value to that of the largest
  const values = study.rows.flatMap((r) => [r.errors.riemann, r.errors.lebesgue, r.gaps.riemann, r.gaps.lebesgue]).filter((v) => Number.isFinite(v) && v > 0);
  const lo = Math.floor(Math.log10(Math.max(1e-14, Math.min(...values))));
  const hi = Math.ceil(Math.log10(Math.max(...values)));
  const every = Math.max(1, Math.ceil((hi - lo) / 5));
  const yTicks = [];
  for (let e = hi; e >= lo; e -= every) yTicks.unshift(10 ** e);
  return {
    x: study.rows.map((r) => r.n),
    logX: true,
    logY: true,
    yMin: 10 ** lo,
    yMax: 10 ** hi,
    yTicks,
    xTicks: hw.COMPARE_N,
    decimal,
    exact: study.reference,
    series: [
      { values: study.rows.map((r) => pick(r.errors.riemann)), colorIndex: 1 },
      { values: study.rows.map((r) => pick(r.errors.lebesgue)), colorIndex: 0 },
      { values: study.rows.map((r) => pick(r.gaps.riemann)), colorIndex: 1, dashed: true },
      { values: study.rows.map((r) => pick(r.gaps.lebesgue)), colorIndex: 0, dashed: true },
    ],
  };
}

/** The numbers the text of section 2.5 quotes for one function: the winner at the largest n and how the errors fall. */
function compareFacts(study) {
  const rows = study.rows;
  const last = rows[rows.length - 1];
  const slope = (pick) => hw.measuredOrder(rows.map((r) => r.n), rows.map(pick));
  const winner = last.errors.lebesgue < last.errors.riemann ? 'lebesgue' : 'riemann';
  return {
    n: last.n,
    riemann: last.errors.riemann,
    lebesgue: last.errors.lebesgue,
    winner,
    ratio: winner === 'lebesgue' ? last.errors.riemann / last.errors.lebesgue : last.errors.lebesgue / last.errors.riemann,
    riemannOrder: slope((r) => r.errors.riemann),
    lebesgueOrder: slope((r) => r.errors.lebesgue),
    gapOrder: slope((r) => r.gaps.lebesgue),
    riemannInfinite: rows.some((r) => !Number.isFinite(r.gaps.riemann)),
  };
}

/** The second and the last n of the comparison: the overview of section 1.6 shows the errors at these two. */
const SUMMARY_N = Object.freeze([hw.COMPARE_N[1], hw.COMPARE_N[hw.COMPARE_N.length - 1]]);

/** The overview of section 1.6: every function, its two errors at n = K = 9 and 729, the orders measured on all six n, and the winner. */
const summaryRows = (s) =>
  hw.FUNCTIONS.map((key) => {
    const st = s.compare[key];
    const small = st.rows.find((r) => r.n === SUMMARY_N[0]);
    const facts = compareFacts(st);
    return { key, small: small.errors, large: { riemann: facts.riemann, lebesgue: facts.lebesgue }, orders: st.orders, winner: facts.winner, ratio: facts.ratio };
  });

// ---------------------------------------------------------------------------
// Exercise 1, sezione 1.5: i risultati fianco a fianco
// ---------------------------------------------------------------------------

/**
 * The answer of every function to the question of the assignment, do the
 * two approaches reach the same value? Yes for every function Riemann can
 * integrate; for 1/sqrt(x) only as an improper limit; for Dirichlet's
 * function Riemann has no value at all.
 */
const SAME_LIMIT = Object.freeze({ sine: 'yes', square: 'yes', jump: 'yes', vee: 'yes', unbounded: 'improper', indicator: 'yes', sinc: 'yes', oscillating: 'yes', traffic: 'yes', custom: 'unknown', dirichlet: 'noRiemann', thomae: 'yes' });

/**
 * The table of section 1.5: every function with its integral and the two
 * midpoint sums with 729 strips and 729 levels, with their errors and the
 * verdict; the typed function when there is one; then Dirichlet and Thomae
 * from the exact fractions of section 1.8 (their Riemann value is the
 * upper sum with 10,000 strips: the lower one is always 0).
 */
function resultsRows(s, customStudy = null, patho = null) {
  const row = (key, st) => {
    const last = st.rows[st.rows.length - 1];
    return { key, kind: 'regular', n: last.n, reference: st.reference, exact: st.exact !== null, method: st.referenceMethod, uncertainty: st.uncertainty, riemann: last.riemann.midpoint, lebesgue: last.lebesgue.midpoint, errors: last.errors, verdict: SAME_LIMIT[key], capped: st.capped, cap: st.cap };
  };
  const rows = s ? hw.FUNCTIONS.map((key) => row(key, s.compare[key])) : [];
  if (customStudy) rows.push(row(hw.CUSTOM, customStudy));
  if (patho) {
    const d = patho.dirichlet[patho.dirichlet.length - 1];
    const t = patho.thomae[patho.thomae.length - 1];
    rows.push({ key: 'dirichlet', kind: 'dirichlet', n: d.n, reference: 0, exact: true, riemann: null, lower: d.lower, upper: d.upper, lebesgue: 0, errors: { riemann: null, lebesgue: 0 }, verdict: SAME_LIMIT.dirichlet });
    rows.push({ key: 'thomae', kind: 'thomae', n: t.n, reference: 0, exact: true, riemann: t.upper, lower: t.lower, upper: t.upper, lebesgue: 0, errors: { riemann: t.upper, lebesgue: 0 }, verdict: SAME_LIMIT.thomae });
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Exercise 1, sezione 1.7: quanto costano
// ---------------------------------------------------------------------------

/** The table of section 1.7: for every function, the first n that brings each approach within each relative accuracy. */
const efficiencyRows = (s) => hw.FUNCTIONS.map((key) => ({ key, reference: s.efficiency[key].reference, targets: s.efficiency[key].targets }));

/**
 * The numbers the text of section 1.7 quotes, for a relative error of 1%:
 * how many times the values of f of Riemann Lebesgue needs, where both get
 * there; where Lebesgue needs fewer levels than Riemann needs strips; where
 * only one of the two gets there with 729.
 */
function efficiencyFacts(s) {
  const rows = hw.FUNCTIONS.map((key) => {
    const t = s.efficiency[key].targets[0];
    return { key, r: t.riemann, l: t.lebesgue };
  });
  const both = rows.filter((x) => x.r && x.l);
  const ratios = both.map((x) => x.l.lebesgue.evaluations / x.r.riemann.evaluations);
  return {
    minRatio: ratios.length ? Math.min(...ratios) : NaN,
    maxRatio: ratios.length ? Math.max(...ratios) : NaN,
    fewerLevels: both.filter((x) => x.l.n < x.r.n).map((x) => x.key),
    onlyLebesgue: rows.filter((x) => !x.r && x.l).map((x) => x.key),
    onlyRiemann: rows.filter((x) => x.r && !x.l).map((x) => x.key),
  };
}

/** The chart of section 1.7: the relative error of the two approaches against the values of f they took, on logarithmic scales. */
function efficiencyChart(study, decimal = '.') {
  const ref = Math.abs(study.reference) || 1;
  const x = [...new Set(study.rows.flatMap((r) => [r.riemann.evaluations, r.lebesgue.evaluations]))].sort((p, q) => p - q);
  const along = (method) =>
    x.map((v) => {
      const row = study.rows.find((r) => r[method].evaluations === v);
      return row && Number.isFinite(row[method].error) ? Math.max(1e-16, row[method].error / ref) : NaN;
    });
  const riemann = along('riemann');
  const lebesgue = along('lebesgue');
  const values = [...riemann, ...lebesgue].filter((v) => Number.isFinite(v));
  const lo = Math.floor(Math.log10(Math.min(...values)));
  const hi = Math.max(lo + 1, Math.ceil(Math.log10(Math.max(...values))));
  const every = Math.max(1, Math.ceil((hi - lo) / 5));
  const yTicks = [];
  for (let e = hi; e >= lo; e -= every) yTicks.unshift(10 ** e);
  const xTicks = [];
  for (let e = 0; 10 ** e <= x[x.length - 1] * 10; e++) xTicks.push(10 ** e);
  return {
    x,
    logX: true,
    logY: true,
    yMin: 10 ** lo,
    yMax: 10 ** hi,
    yTicks,
    xTicks,
    decimal,
    series: [
      { values: riemann, colorIndex: 1 },
      { values: lebesgue, colorIndex: 0 },
    ],
  };
}

// ---------------------------------------------------------------------------
// Exercise 1, sezione 1.8: Dirichlet e Thomae
// ---------------------------------------------------------------------------

/** The fractions in the picture of Thomae's function, and the strips of its upper sum there. */
const THOMAE_Q = 40;
const THOMAE_STRIPS = 10;

let pathologicalCache = null;

/** The sums of section 1.8, computed once: they do not depend on anything the reader changes. */
const pathological = () => {
  if (!pathologicalCache) pathologicalCache = hw.pathologicalStudy();
  return pathologicalCache;
};

/** Thomae's function in a picture: a stem of height 1/q on every p/q with q up to THOMAE_Q, and the staircase of the upper sum with THOMAE_STRIPS strips. */
function thomaeChart(decimal = '.') {
  const bars = [];
  for (let q = 1; q <= THOMAE_Q; q++) {
    for (let p = 0; p <= q; p++) if (hw.gcd(p, q) === 1) bars.push({ from: p / q - 0.0015, to: p / q + 0.0015, value: 1 / q, p, q });
  }
  const curve = [];
  for (let i = 0; i < THOMAE_STRIPS; i++) {
    const top = 1 / hw.smallestDenominator(i, THOMAE_STRIPS);
    curve.push([i / THOMAE_STRIPS, top], [(i + 1) / THOMAE_STRIPS, top]);
  }
  return { x0: 0, x1: 1, bars, curve, snap: 6, strips: THOMAE_STRIPS, yMax: 1.05, xTicks: [0, 0.2, 0.4, 0.6, 0.8, 1], decimal };
}

/** The upper sum of the picture: the area under the staircase. */
const thomaeUpper = () => {
  let s = 0;
  for (let i = 0; i < THOMAE_STRIPS; i++) s += 1 / hw.smallestDenominator(i, THOMAE_STRIPS);
  return s / THOMAE_STRIPS;
};

// ---------------------------------------------------------------------------
// 2.6 Il traffico
// ---------------------------------------------------------------------------

/** "21:07" for 21.12 hours. */
function clock(hours) {
  const minutes = Math.round(hours * 60);
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** The traffic of the day in Lebesgue's view: the bands of the thresholds, each over the hours the link stays above it. */
function trafficChart(report, decimal = '.') {
  const d = hw.FUNCTION_DEFS.traffic;
  const levels = [0, ...hw.TRAFFIC_THRESHOLDS];
  return {
    a: d.a,
    b: d.b,
    yMin: 0,
    yMax: 1000,
    curve: curveOf(d.f, d.a, d.b, 24 * 60),
    mode: 'lebesgue',
    strips: [],
    levels,
    sets: report.rows.map((r) => r.intervals),
    xTicks: [0, 3, 6, 9, 12, 15, 18, 21, 24],
    yTicks: [0, 200, 400, 600, 800, 1000],
    decimal,
  };
}

/** The load duration curve: the traffic of the day sorted from the busiest minute, hours on the x axis. */
function durationChart(decimal = '.') {
  const d = hw.FUNCTION_DEFS.traffic;
  const r = hw.rearrangement(d.f, d.a, d.b, 24 * 60);
  const step = 6;
  const x = r.s.filter((_, i) => i % step === 0);
  return {
    x,
    yMin: 0,
    yMax: 1000,
    yTicks: [0, 200, 400, 600, 800, 1000],
    xTicks: [0, 3, 6, 9, 12, 15, 18, 21, 24],
    decimal,
    series: [
      { values: r.values.filter((_, i) => i % step === 0), colorIndex: 0, dots: false },
      ...hw.TRAFFIC_THRESHOLDS.filter((y) => y >= 350).map((y) => ({ values: x.map(() => y), colorIndex: 6, dashed: true })),
    ],
  };
}

// ---------------------------------------------------------------------------
// 2.7 Monte Carlo
// ---------------------------------------------------------------------------

/** The rows of section 2.7: every function, the exact integral, the mean and spread of the estimates, their coverage. */
const mcRows = (s) => hw.FUNCTIONS.map((key) => ({ key, ...s.mc[key] }));

/** The histogram of the estimates of one function, with the normal law of the central limit theorem and the exact value. */
function mcHistogram(s, key, decimal = '.') {
  const m = s.mc[key];
  const lo = m.exact - 4.5 * m.sd;
  const hi = m.exact + 4.5 * m.sd;
  const bins = 36;
  const width = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  let outside = 0;
  for (const v of m.estimates) {
    const b = Math.floor((v - lo) / width);
    if (b >= 0 && b < bins) counts[b]++;
    else outside++;
  }
  const total = m.estimates.length;
  const bars = counts.map((c, i) => ({ from: lo + i * width, to: lo + (i + 1) * width, value: c / (total * width), count: c, share: c / total }));
  const curve = Array.from({ length: 121 }, (_, i) => {
    const x = lo + ((hi - lo) * i) / 120;
    return [x, hw.normalDensity(x, m.exact, m.meanSe)];
  });
  return { x0: lo, x1: hi, bars, curve, marker: m.exact, xTicks: hw.niceTicks(lo, hi, 6), decimal, outside, perRun: s.params.points, runs: total };
}

/** The checkpoints of the live example: from 10 to 100000 points, about ten per decade. */
const MC_CHECKPOINTS = Object.freeze(Array.from({ length: 41 }, (_, i) => Math.round(10 ** (1 + i / 10))));

/** A run of the live example: the running estimate of one function, the `run`-th of the seed. */
function mcPath(seed, key, run) {
  const spec = hw.functionOf(key);
  const index = hw.FUNCTIONS.indexOf(key);
  return { key, exact: spec.exact, path: hw.monteCarloPath(spec.f, spec.a, spec.b, MC_CHECKPOINTS, hw.generator(seed, 'mc', 100000 + index * 1000 + run)) };
}

/** The chart of the live example up to the `shown`-th checkpoint: the estimate with its 95% band, and the exact value. The axis covers the whole run from the start, so it stays still while the points arrive. */
function mcPathChart(run, shown, decimal = '.') {
  const { path, exact } = run;
  let lo = exact;
  let hi = exact;
  for (const p of path) {
    if (Number.isFinite(p.se)) {
      lo = Math.min(lo, p.estimate - hw.Z95 * p.se);
      hi = Math.max(hi, p.estimate + hw.Z95 * p.se);
    }
  }
  const pad = (hi - lo) * 0.08 || Math.abs(exact) * 0.1 || 1;
  const yTicks = hw.niceTicks(lo - pad, hi + pad, 5);
  return {
    x: path.map((p) => p.k),
    path,
    logX: true,
    yMin: Math.min(lo - pad, yTicks[0]),
    yMax: Math.max(hi + pad, yTicks[yTicks.length - 1]),
    yTicks,
    xTicks: [10, 100, 1000, 10000, 100000],
    decimal,
    series: [
      { values: path.map((p, i) => (i < shown ? p.estimate : null)), band: path.map((p, i) => (i < shown && Number.isFinite(p.se) ? [p.estimate - hw.Z95 * p.se, p.estimate + hw.Z95 * p.se] : null)), colorIndex: 0, dots: false },
      { values: path.map(() => exact), colorIndex: 1, dashed: true },
    ],
  };
}

// ---------------------------------------------------------------------------
// 2.8 Dirichlet
// ---------------------------------------------------------------------------

/** The numbers of the example of section 2.8, as the computer stores them. */
const DIRICHLET_NUMBERS = Object.freeze([
  Object.freeze({ key: 'tenth', value: 0.1 }),
  Object.freeze({ key: 'third', value: 1 / 3 }),
  Object.freeze({ key: 'pi4', value: Math.PI / 4 }),
  Object.freeze({ key: 'sqrt2', value: Math.SQRT2 }),
  Object.freeze({ key: 'e', value: Math.E }),
]);

// ---------------------------------------------------------------------------
// Exercise 2, sezioni 2.1, 2.2 e 2.7 - 2.11: Liouville, erf, le serie, le approssimazioni, il metodo, il confronto
// ---------------------------------------------------------------------------

/** The values of z the chart of the series offers, and how many terms it follows. */
const SERIES_CHOICES = Object.freeze([1, 3, 5, 8]);
const SERIES_TERMS = 120;

/** The chart of section 2.7: the error of the two series against the number of terms at one z, with the bound of the alternating series. */
function seriesChart(z, decimal = '.') {
  const path = hw.seriesPath(z, SERIES_TERMS);
  const pick = (v) => (Number.isFinite(v) ? Math.max(1e-17, v) : NaN);
  const values = path.flatMap((p) => [p.alternating, p.bound, p.positive]).filter((v) => Number.isFinite(v) && v > 0);
  const hi = Math.min(16, Math.max(0, Math.ceil(Math.log10(Math.max(...values)))));
  const lo = -17;
  const every = Math.max(1, Math.ceil((hi - lo) / 6));
  const yTicks = [];
  for (let e = hi; e >= lo; e -= every) yTicks.unshift(10 ** e);
  return {
    x: path.map((p) => p.terms),
    path,
    z,
    logY: true,
    yMin: 10 ** lo,
    yMax: 10 ** hi,
    yTicks,
    xTicks: [1, 20, 40, 60, 80, 100, 120],
    decimal,
    series: [
      { values: path.map((p) => pick(p.alternating)), colorIndex: 1, dots: false },
      { values: path.map((p) => pick(p.bound)), colorIndex: 1, dashed: true },
      { values: path.map((p) => pick(p.positive)), colorIndex: 0, dots: false },
    ],
  };
}

/** The grid of the chart of the approximations: z from -6 to 6 by 0.02. */
const APPROX_Z = Array.from({ length: 601 }, (_, i) => -6 + i * 0.02);

/** The chart of section 2.8: the signed error of the two formulas of Abramowitz and Stegun along z, with their published bound. */
function approximationChart(decimal = '.') {
  const bound = hw.CDF_ZS.bound;
  return {
    x: APPROX_Z,
    yMin: -1e-7,
    yMax: 1e-7,
    yTicks: [-1e-7, -5e-8, 0, 5e-8, 1e-7],
    xTicks: [-6, -4, -2, 0, 2, 4, 6],
    decimal,
    series: [
      { values: APPROX_Z.map((z) => hw.cdfAS(z) - hw.normalCdf(z)), colorIndex: 0, dots: false },
      { values: APPROX_Z.map((z) => hw.cdfZS(z) - hw.normalCdf(z)), colorIndex: 1, dots: false },
      { values: APPROX_Z.map(() => bound), colorIndex: 6, dashed: true },
      { values: APPROX_Z.map(() => -bound), colorIndex: 6, dashed: true },
    ],
  };
}

/** The largest errors of the two approximations, for the text. */
function approximationFacts() {
  const as = hw.accuracyOf(hw.cdfAS);
  const zs = hw.accuracyOf(hw.cdfZS);
  return { as: as.absolute, asAt: as.absAt, zs: zs.absolute, zsAt: zs.absAt, asBound: hw.ERF_AS.bound / 2, zsBound: hw.CDF_ZS.bound, zsRelative: zs.relative, asTail: hw.cdfAS(-9) };
}

/** The colors and dashes of the methods in the chart of section 2.11. */
const METHOD_STYLE = Object.freeze({
  trapezoid: { colorIndex: 6 },
  simpson: { colorIndex: 3 },
  gauss: { colorIndex: 2 },
  alternating: { colorIndex: 4 },
  positive: { colorIndex: 5 },
  abramowitz: { colorIndex: 0 },
  zelen: { colorIndex: 0, dashed: true },
  ours: { colorIndex: 1 },
});

/** The grid of mpmath: z = -8, -7.9, ..., 8. */
const GRID_Z = Array.from({ length: 161 }, (_, i) => (i - 80) / 10);

/** The chart of section 2.11: the error of every method against mpmath along z, on a logarithmic axis. */
function methodsChart(decimal = '.') {
  const pick = (v) => (Number.isFinite(v) ? Math.min(1, Math.max(1e-17, v)) : 1);
  return {
    x: GRID_Z,
    logY: true,
    yMin: 1e-17,
    yMax: 1,
    yTicks: [1e-16, 1e-12, 1e-8, 1e-4, 1],
    xTicks: [-8, -6, -4, -2, 0, 2, 4, 6, 8],
    decimal,
    series: hw.CDF_METHODS.map((key) => ({ values: GRID_Z.map((z) => pick(Math.abs(hw.cdfBy[key](z) - hw.referencePhi(z)))), dots: false, ...METHOD_STYLE[key] })),
  };
}

let methodsCache = null;

/** The accuracy and the cost of every method, computed once; the times come from the experiments, when they are there. */
function methodsRows(s) {
  if (!methodsCache) methodsCache = hw.CDF_METHODS.map((key) => ({ key, ...hw.accuracyOf(hw.cdfBy[key]), exp: hw.EXP_CALLS[key], terms: hw.termsOf(key) }));
  return methodsCache.map((row) => ({ ...row, time: s ? s.timing[row.key] : null }));
}

/** The numbers the texts of sections 2.9 - 2.11 quote. */
function methodsFacts(s) {
  const rows = methodsRows(s);
  const by = Object.fromEntries(rows.map((r) => [r.key, r]));
  const timed = s ? rows.filter((r) => r.time) : [];
  const fastest = timed.length ? timed.reduce((p, q) => (q.time.median < p.time.median ? q : p)) : null;
  return {
    ours: by.ours,
    gauss: by.gauss,
    abramowitz: by.abramowitz,
    fastest: fastest ? fastest.key : null,
    speedup: s ? by.gauss.time.median / by.ours.time.median : null,
    slowdown: s ? by.ours.time.median / by.abramowitz.time.median : null,
    coverage: s ? by.ours.time.coverage : null,
    switchZ: hw.SWITCH_Z,
    seriesTerms: Math.max(...Array.from({ length: 2 * hw.SWITCH_Z * 10 - 1 }, (_, i) => hw.cdfOursDetail((i + 1 - hw.SWITCH_Z * 10) / 10).terms)),
  };
}

let referenceCache = null;

/** Section 2.10, computed once: the points against NIST and mpmath, and every cell of the NIST table. */
function referenceFacts() {
  if (!referenceCache) referenceCache = { rows: hw.referenceRows(), nist: hw.nistComparison() };
  return referenceCache;
}

// ---------------------------------------------------------------------------
// I test
// ---------------------------------------------------------------------------

const TEST_GROUPS = ['model', 'coverage', 'bias'];

const statTests = hw.statisticalTests;

/**
 * What every test should say, from theory and not from the data: the
 * normal sample fits; the heavy-tailed one does not, when the sample is
 * large enough for the test to see the difference; Monte Carlo is unbiased
 * and its intervals cover 95% for every function with a finite variance,
 * while for 1/sqrt(x) the variance is infinite and the intervals may fall
 * short, depending on how many repetitions there are.
 */
function expectedVerdicts(s) {
  const n = s.params.sample;
  const powerful = (z) => (z > 4 ? 'reject' : 'either');
  // the gap the KS test must see, times sqrt(n), and the excess of the share above 3
  const ksZ = Math.sqrt(n) * s.heavyDistance.distance;
  const p0 = hw.tailDirect(hw.ALARM_K);
  const p1 = hw.heavySf(hw.ALARM_K);
  const tailZ = (p1 - p0) / Math.sqrt((p0 * (1 - p0)) / n);
  const coverage = {};
  const bias = {};
  for (const key of hw.FUNCTIONS) {
    coverage[key] = key === 'unbounded' ? 'either' : 'notReject';
    bias[key] = key === 'unbounded' ? 'either' : 'notReject';
  }
  // KS rejects at 5% above 1.36: with sqrt(n) D a good 2 above that, the rejection is all but certain
  return { model: { ksNormal: 'notReject', tailNormal: 'notReject', ksHeavy: ksZ > 3.4 ? 'reject' : 'either', tailHeavy: powerful(tailZ) }, coverage, bias };
}

/** The overview of section 3: every test, how many reject, how many as expected, and Holm's correction. */
function testSummary(s) {
  const expected = expectedVerdicts(s);
  const all = [];
  for (const [group, list] of Object.entries(statTests(s))) for (const [key, result] of list) all.push({ group, key, result, expected: expected[group][key] });
  const rejected = all.filter((t) => t.result.verdict === 'reject').length;
  const asExpected = all.filter((t) => t.expected === 'either' || (t.expected === 'reject') === (t.result.verdict === 'reject')).length;
  const nullTrue = all.filter((t) => t.expected === 'notReject');
  const falseRejections = nullTrue.filter((t) => t.result.verdict === 'reject');
  // Holm: the smallest p-value against alpha/m, the next against alpha/(m - 1), ...
  const sorted = [...nullTrue].sort((a, b) => a.result.pValue - b.result.pValue);
  let holm = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].result.pValue < hw.SIGNIFICANCE / (sorted.length - i)) holm++;
    else break;
  }
  return { all, count: all.length, rejected, asExpected, nulls: nullTrue.length, falseRejections, holm, holmThreshold: hw.SIGNIFICANCE / Math.max(1, nullTrue.length) };
}

// ---------------------------------------------------------------------------
// Etichette dei grafici
// ---------------------------------------------------------------------------

/** The texts under the pointer: functions of the hit, built from the data of a chart and the words of a language (T = text.tips). */
// ---------------------------------------------------------------------------
// Le legende dei grafici, per la pagina e per il programma scaricabile: ogni
// voce { label, color | paletteKey, dashed?, box?, parts } e' un pulsante che
// nasconde le sue parti del disegno (`hidden` dei dati di ogni grafico)
// ---------------------------------------------------------------------------

const seriesItem = (label, color, i, extra = {}) => ({ label, color, parts: [`series:${i}`], ...extra });

// la densita', l'area, i pezzi della regola e l'estremo (sezioni 1.3 e 2.3)
const areaItems = (labels, withPieces) => [
  { label: labels[0], color: 0, parts: ['curve'] },
  { label: labels[1], color: 0, box: true, parts: ['area'] },
  ...(withPieces ? [{ label: labels[2], color: 1, box: true, parts: ['pieces'] }] : []),
  { label: labels[withPieces ? 3 : 2], paletteKey: 'reference', dashed: true, parts: ['marker'] },
];

// f e le strisce di Riemann, o f e gli strati di Lebesgue
const integralItems = (labels, mode) => [
  { label: labels[0], color: 4, parts: ['curve'] },
  mode === 'riemann' ? { label: labels[1], color: 1, box: true, parts: ['strips'] } : { label: labels[1], color: 0, box: true, parts: ['layers'] },
];

const legends = {
  bell: (text) => areaItems(text.legends.bell(AREA.defaults.z), false),
  area: (text) => areaItems(text.legends.area, true),
  convergence: (text) => hw.RULES.map((r, i) => seriesItem(text.ruleNames[r], i, i)),
  tails: (text) => [seriesItem(text.tails.legend[0], 1, 0), seriesItem(text.tails.legend[1], 2, 1)],
  alarm: (text) => [seriesItem(text.tryAlarm.legend[0], 0, 0), seriesItem(text.tryAlarm.legend[1], 1, 1), seriesItem(text.tryAlarm.legend[2], 6, 2, { dashed: true })],
  ecdf: (text) => [seriesItem(text.data.legend[0], 0, 0), seriesItem(text.data.legend[1], 2, 1, { dashed: true })],
  riemann: (text) => integralItems(text.legends.riemann, 'riemann'),
  lebesgue: (text) => integralItems(text.legends.lebesgue, 'lebesgue'),
  rearrangement: (text) => [seriesItem(text.legends.rearrangement[0], 4, 0), seriesItem(text.legends.rearrangement[1], 0, 1)],
  compare: (text) => [
    seriesItem(text.compare.legend[0], 1, 0),
    seriesItem(text.compare.legend[1], 0, 1),
    seriesItem(text.compare.legend[2], 1, 2, { dashed: true }),
    seriesItem(text.compare.legend[3], 0, 3, { dashed: true }),
  ],
  traffic: (text) => [{ label: text.legends.traffic[0], color: 4, parts: ['curve'] }, { label: text.legends.traffic[1], color: 0, box: true, parts: ['layers'] }],
  // la curva di durata e, con un solo pulsante, tutte le soglie
  duration: (text, chart) => [seriesItem(text.legends.duration[0], 0, 0), { label: text.legends.duration[1], color: 6, dashed: true, parts: chart.series.slice(1).map((_, i) => `series:${i + 1}`) }],
  estimates: (text) => [
    { label: text.montecarlo.legend[0], color: 0, box: true, parts: ['bars'] },
    { label: text.montecarlo.legend[1], color: 2, parts: ['curve'] },
    { label: text.montecarlo.legend[2], color: 1, dashed: true, parts: ['marker'] },
  ],
  mcPath: (text) => [seriesItem(text.tryMc.legend[0], 0, 0), seriesItem(text.tryMc.legend[1], 1, 1, { dashed: true })],
  cost: (text) => [seriesItem(text.efficiency.legend[0], 1, 0), seriesItem(text.efficiency.legend[1], 0, 1)],
  thomae: (text) => [{ label: text.legends.thomae[0], color: 0, box: true, parts: ['bars'] }, { label: text.legends.thomae[1], color: 2, parts: ['curve'] }],
  series: (text) => [seriesItem(text.series.legend[0], 1, 0), seriesItem(text.series.legend[1], 1, 1, { dashed: true }), seriesItem(text.series.legend[2], 0, 2)],
  approximation: (text) => [
    seriesItem(text.approximations.legend[0], 0, 0),
    seriesItem(text.approximations.legend[1], 1, 1),
    { label: text.approximations.legend[2], color: 6, dashed: true, parts: ['series:2', 'series:3'] },
  ],
  methods: (text) => hw.CDF_METHODS.map((key, i) => seriesItem(text.methodNames[key], METHOD_STYLE[key].colorIndex, i, { dashed: !!METHOD_STYLE[key].dashed })),
};

/** Whether series i of a chart is on screen: the reader can hide it from the legend (ChartLegend.jsx). */
const seriesOn = (hidden, i) => !hidden.includes(`series:${i}`);

/**
 * The labels under the pointer, one factory per chart: each returns
 * (hit, hidden) => text, where `hidden` lists the parts of the chart that
 * the reader turned off in the legend, and the label leaves them out.
 */
const tips = {
  area: (state, T) => (hit) => T.piece(state.chart.pieces[hit.index], hit.index, state.sign),
  convergence: (study, T) => (hit, hidden = []) => T.convergence(study.rows[hit.index], hw.RULES.filter((_, i) => seriesOn(hidden, i))),
  newton: (rows, T) => (hit, hidden = []) => (seriesOn(hidden, 0) ? T.newton(rows[hit.index]) : null),
  tails: (rows, T) => (hit, hidden = []) => T.tail(rows[hit.index], { subtraction: seriesOn(hidden, 0), direct: seriesOn(hidden, 1) }),
  alarm: (state, chart, T) => (hit, hidden = []) => T.alarm(chart.x[hit.index], state.events, { normal: seriesOn(hidden, 0), heavy: seriesOn(hidden, 1) }),
  ecdf: (chart, T) => (hit, hidden = []) => {
    const [x, F] = chart.points[hit.index];
    return T.ecdf(x, F, hw.cdfStandard(x), { empirical: seriesOn(hidden, 0), normal: seriesOn(hidden, 1) });
  },
  strip: (chart, T) => (hit) => T.strip(chart.strips[hit.index], chart.kind),
  level: (chart, T) => (hit) => T.level(chart.levels[hit.index - 1], chart.levels[hit.index], (chart.sets[hit.index - 1] || []).reduce((s, [a, b]) => s + b - a, 0), (chart.sets[hit.index - 1] || []).length),
  traffic: (chart, T) => (hit) => T.traffic(chart.levels[hit.index], chart.sets[hit.index - 1] || []),
  distribution: (chart, T) => (hit, hidden = []) => (seriesOn(hidden, 0) ? T.distribution(chart.x[hit.index], chart.series[0].values[hit.index]) : null),
  rearrangement: (chart, T) => (hit, hidden = []) => T.rearrangement(chart.x[hit.index], chart.series[1].values[hit.index], chart.series[0].values[hit.index], { sorted: seriesOn(hidden, 1), original: seriesOn(hidden, 0) }),
  duration: (chart, T) => (hit, hidden = []) => (seriesOn(hidden, 0) ? T.duration(chart.x[hit.index], chart.series[0].values[hit.index]) : null),
  compare: (study, T) => (hit, hidden = []) => T.compare(study.rows[hit.index], { riemann: seriesOn(hidden, 0), lebesgue: seriesOn(hidden, 1), riemannGap: seriesOn(hidden, 2), lebesgueGap: seriesOn(hidden, 3) }),
  histogram: (h, T) => (hit) => {
    const b = h.bars[hit.index];
    return b ? T.estimates(b.from, b.to, b.count, b.share) : null;
  },
  cost: (chart, T) => (hit, hidden = []) => T.cost(chart.x[hit.index], seriesOn(hidden, 0) ? chart.series[0].values[hit.index] : NaN, seriesOn(hidden, 1) ? chart.series[1].values[hit.index] : NaN),
  thomae: (chart, T) => (hit, hidden = []) => {
    const b = chart.bars[hit.index];
    if (!b) return null;
    // lo stelo sta nella striscia che lo contiene; uno sul bordo fra due strisce conta per entrambe
    const at = b.p / b.q;
    const strips = [];
    if (!hidden.includes('curve')) for (let i = 0; i < chart.strips; i++) if (at >= i / chart.strips - 1e-12 && at <= (i + 1) / chart.strips + 1e-12) strips.push(i);
    return T.thomae(b.p, b.q, strips.map((i) => ({ from: i / chart.strips, to: (i + 1) / chart.strips, top: 1 / hw.smallestDenominator(i, chart.strips) })));
  },
  bell: (chart, T) => (hit) => {
    const point = chart.curve[hit.index];
    if (!point) return null;
    const [x, density] = point;
    return T.bell(x, density, hw.normalCdf((x - chart.mu) / chart.sigma));
  },
  series: (chart, T) => (hit, hidden = []) => {
    const p = chart.path[hit.index];
    return p ? T.series(chart.z, p, { alternating: seriesOn(hidden, 0), bound: seriesOn(hidden, 1), positive: seriesOn(hidden, 2) }) : null;
  },
  approximation: (chart, T) => (hit, hidden = []) =>
    T.approximation(
      chart.x[hit.index],
      seriesOn(hidden, 0) ? chart.series[0].values[hit.index] : null,
      seriesOn(hidden, 1) ? chart.series[1].values[hit.index] : null,
      seriesOn(hidden, 2) ? chart.series[2].values[hit.index] : null,
    ),
  methods: (chart, T, names) => (hit, hidden = []) => {
    const z = chart.x[hit.index];
    const shown = hw.CDF_METHODS.filter((_, i) => seriesOn(hidden, i));
    return T.methods(z, shown.map((key) => ({ name: names[key], error: Math.abs(hw.cdfBy[key](z) - hw.referencePhi(z)) })));
  },
  mcPath: (run, T) => (hit, hidden = []) => {
    const p = run.path[hit.index];
    return p ? T.mcPath(p, run.exact, { estimate: seriesOn(hidden, 0), exact: seriesOn(hidden, 1) }) : null;
  },
};

// ---------------------------------------------------------------------------
// Tabelle legate ai grafici
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
const LINKED_TABLES = Object.freeze({
  convergence: 'hw5-convergence-table',
  newton: 'hw5-newton-table',
  tails: 'hw5-tails-table',
  compare: 'hw5-compare-table',
});

const tableById = (id) => () => document.getElementById(id);

// one row per point of the chart, in the same order
const rowPerPoint = (id) => Object.freeze({ table: tableById(id), row: (hit) => hit.index, point: (row) => row });

/**
 * The links of the charts (chartkit/kitChart.js), { table, row, point }: the point
 * under the pointer marks its row of the table, and a row under the
 * pointer outlines its point.
 */
const links = {
  convergence: rowPerPoint(LINKED_TABLES.convergence),
  newton: rowPerPoint(LINKED_TABLES.newton),
  tails: rowPerPoint(LINKED_TABLES.tails),
  compare: rowPerPoint(LINKED_TABLES.compare),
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

return { SECTIONS, tocEntries, AREA, Z_STEPS, zOfIndex, indexOfZ, areaState, zHandle, zIndexAt, reveal, bellChart, RULES_N, ruleRows, gaussRows, STRATEGY_COLUMNS, strategyTable, strategyFacts, convergenceChart, convergenceFacts, ZTABLE_MARKS, isMarkedZ, quantileRows, NEWTON_P, newtonRows, newtonChart, tailChart, tailFacts, ALARM_EVENTS, ALARM_RATES, ALARM_DEFAULT, rateHandle, rateAt, ALARM_KS, alarmRows, alarmState, alarmChart, FIELD_LENGTH, DEFAULT_PARAMS, fieldsOf, DEFAULT_INPUTS, readInputs, sameParams, applyInputs, allValid, paramsKey, parseParamsKey, inputBadge, ECDF_WINDOW, ecdfChart, FUNCTION_KEYS, DEFAULT_CUSTOM, RANGE_LENGTH, readCustom, specOf, integralChart, SUM_SIZES, riemannRows, lebesgueRows, referenceOf, distributionChart, rearrangementChart, compareChart, compareFacts, SUMMARY_N, summaryRows, SAME_LIMIT, resultsRows, efficiencyRows, efficiencyFacts, efficiencyChart, THOMAE_Q, THOMAE_STRIPS, pathological, thomaeChart, thomaeUpper, clock, trafficChart, durationChart, mcRows, mcHistogram, MC_CHECKPOINTS, mcPath, mcPathChart, DIRICHLET_NUMBERS, SERIES_CHOICES, SERIES_TERMS, seriesChart, approximationChart, approximationFacts, METHOD_STYLE, methodsChart, methodsRows, methodsFacts, referenceFacts, TEST_GROUPS, statTests, expectedVerdicts, testSummary, legends, tips, LINKED_TABLES, links, scheduleFrameJob };
})();

var guides$ = (function () {
'use strict';

// src/pages/statistics/hw5/guides.js
// Le guide dei grafici dell'Homework #5, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, quello che si legge
// dai dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma. La funzione
// dell'Esercizio 1 la sceglie chi legge, o la scrive: le parole reggono con
// tutte, perche' guardano la curva com'e' adesso.
const hw = Homework5;
const view = view$;
const { firstWhere, last, middleShare, valuesOf } = kitRead$;
const { HIGHEST_BAR, gridOf, join } = kitRecipes$;
const { find, guide, light, look, move, pick, sketch, so } = kitSteps$;

// ---------------------------------------------------------------------------
// Parole e numeri che tornano
// ---------------------------------------------------------------------------

const HEIGHT = ['quanto è alta', 'how high it is'];
const HOW_WRONG = ['di quanto si sbaglia', 'how far off it is'];
const HOW_OFTEN = ['quanto spesso, per caso', 'how often, by chance'];

const sum = (list) => list.reduce((s, v) => s + v, 0);
/** The digits that are right in a result near 1, from its error: at most the 16 of the computer. */
const digitsOf = (error) => Math.min(16, Math.max(0, Math.floor(-Math.log10(Math.max(error, 1e-16)))));
/** A number of any size with two digits that count, from the billions on by name: [italiano, inglese]. */
const large = (F, v) => {
  if (v >= 1e9) return ['miliardi', 'billion'].map((name) => `${F.num(Number((v / 1e9).toPrecision(2)))} ${name}`);
  const n = v < 10 ? F.plain(Number(v.toPrecision(2))) : F.num(Number(v.toPrecision(2)));
  return [n, n];
};
/** The parts of a thing measured, and the cases that may happen: one, many, [italiano, inglese]. */
const PARTS = Object.freeze({ one: ['parte', 'part'], many: ['parti', 'parts'] });
const CASES = Object.freeze({ one: ['caso', 'case'], many: ['casi', 'cases'] });
/** An error as a share of the whole: "6 parti su 100", "1 parte su 2.000". */
function partOf(F, share, { one, many } = PARTS) {
  if (!Number.isFinite(share)) return ['una quantità infinita', 'an infinite amount'];
  if (share < 1e-12) return ['quasi niente', 'next to nothing'];
  if (share >= 1.05) return [`${F.fold(share)} volte il valore giusto`, `${F.fold(share)} times the right value`];
  if (share >= 0.0195) return [`${F.hundred(share)} ${many[0]} su 100`, `${F.hundred(share)} ${many[1]} out of 100`];
  const [it, en] = large(F, 1 / share);
  return [`1 ${one[0]} su ${it}`, `1 ${one[1]} in ${en}`];
}
/** An error as a part of a true value; as it is, when the true value is zero. */
const shareOf = (error, exact) => error / (Math.abs(exact) || 1);

// ---------------------------------------------------------------------------
// Esercizio 1. Le strisce di Riemann e gli strati di Lebesgue
// ---------------------------------------------------------------------------

/** By how much a picture of strips or layers is wrong, as a part of the true area. */
const missOf = ({ data }) => shareOf(Math.abs(data.total - data.exact), data.exact);
const missed = (c) => partOf(c.F, missOf(c));
const isRight = (c) => missOf(c) < 1e-13;

const BELOW = (c) => (c.data.yMin < 0 ? ['Dove la linea scende sotto lo zero, l\'area si toglie.', 'Where the line goes below zero, the area is taken away.'] : null);

/** The area between the curve and the rectangle of a strip: how badly it follows. */
function astray(c, strip) {
  const height = strip[c.data.kind];
  if (!Number.isFinite(height)) return Infinity;
  const inside = c.data.curve.filter(([x, y]) => x >= strip.x0 && x <= strip.x1 && Number.isFinite(y));
  return sum(inside.slice(1).map(([x, y], i) => ((x - inside[i][0]) * (Math.abs(y - height) + Math.abs(inside[i][1] - height))) / 2));
}
/** The strips that follow the curve worst, where to point at them: the worst one, and those as bad as it to the eye. */
function worstStrips(c) {
  const list = c.data.strips.map((s) => ({ s, off: astray(c, s) })).sort((p, q) => q.off - p.off);
  return list.filter(({ off }) => off >= 0.9 * list[0].off).map(({ s }) => ({ x: (s.x0 + s.x1) / 2, y: 0 }));
}
/** Whether some strip is wrong enough to be seen: more than 2% of the plot above and below it. */
const someAstray = (c) => Math.max(...c.data.strips.map((s) => astray(c, s))) > (0.02 * (c.data.yMax - c.data.yMin) * (c.data.b - c.data.a)) / c.data.strips.length;
const boundOf = (c, side) => sum(c.data.strips.map((s) => s[side] * (s.x1 - s.x0)));

const strips = guide(
  ['Come si misura un\'area con il bordo curvo?', 'How is an area with a curved edge measured?'],
  look(join(['La linea è il bordo di una figura. L\'integrale è la sua area, quella fra la linea e lo zero.', 'The line is the edge of a figure. The integral is its area, the one between the line and zero.'], BELOW), { y: HEIGHT, light: 'curve' }),
  light('strips', (c) => [`Riemann la taglia in ${c.F.int(c.data.strips.length)} strisce larghe uguali, e al posto di ognuna mette un rettangolo: l'area di un rettangolo si sa fare.`, `Riemann cuts it into ${c.F.int(c.data.strips.length)} strips of equal width, and puts a rectangle in the place of each: the area of a rectangle is easy.`]),
  find(worstStrips, {
    when: someAstray,
    quiet: true,
    text: ['Quale rettangolo segue peggio la linea? Passateci sopra, o toccatelo.', 'Which rectangle follows the line worst? Move over it, or tap it.'],
    after: ['Qui la linea cambia in fretta, e un\'altezza sola non può andare bene per tutta la striscia.', 'Here the line changes fast, and a single height cannot be right for the whole strip.'],
  }),
  move('strip-height', (p) => p['strip-height'] === 'upper', ['Ora, in ogni striscia, prendete l\'altezza del punto più alto: scegliete «Massimo».', 'Now, in every strip, take the height of the highest point: choose "Maximum".'], {
    when: (c) => c.params['strip-height'] !== 'upper',
    after: (c) => {
      if (!Number.isFinite(boundOf(c, 'upper'))) return ['Qui la prima striscia arriva all\'infinito, e il conto non finisce: per questa curva le strisce, da sole, non bastano.', 'Here the first strip runs to infinity, and the count never ends: for this curve the strips alone are not enough.'];
      const [most, least, exact] = [boundOf(c, 'upper'), boundOf(c, 'lower'), c.data.exact].map((v) => c.F.sig(v, 3));
      return [
        `Così i rettangoli coprono tutta la figura, e il conto non può venire troppo piccolo: ${most}. Con il punto più basso non può venire troppo grande: ${least}. Il valore vero non può uscire da lì: è ${exact}.`,
        `This way the rectangles cover the whole figure, and the count cannot be too small: ${most}. With the lowest point it cannot be too large: ${least}. The true value cannot get out of there: it is ${exact}.`,
      ];
    },
  }),
  so(['Con tanti rettangoli sottili. Se prendendo il punto più alto e prendendo il più basso si finisce per trovare lo stesso numero, quello è l\'integrale.', 'With many thin rectangles. If taking the highest point and taking the lowest one end up giving the same number, that is the integral.']),
);

/** The layer k of the picture: from which height to which, over how much of the base and in how many pieces, and whether it lies above zero. */
function layerAt(c, k) {
  const { levels, sets, a, b } = c.data;
  const pieces = sets[k - 1] || [];
  const length = sum(pieces.map(([x0, x1]) => x1 - x0));
  const above = levels[k] > 0;
  return { k, from: levels[k - 1], to: levels[k], above, share: (above ? length : b - a - length) / (b - a), pieces: pieces.length };
}
/** The layers on the chart, the longest first: those above zero, if there are any. */
function layersOf(c) {
  const all = c.data.levels.slice(1).map((level, i) => layerAt(c, i + 1)).filter((layer) => layer.from < c.data.yMax && layer.to > c.data.yMin);
  const above = all.filter((layer) => layer.above);
  return (above.length ? above : all).sort((p, q) => q.share - p.share);
}
/** The place on the chart of a layer. */
const placeOfLayer = (c) => (layer) => ({ x: (c.data.a + c.data.b) / 2, y: (Math.max(layer.from, c.data.yMin) + Math.min(layer.to, c.data.yMax)) / 2, layer });
const longest = (c) => {
  const list = layersOf(c);
  return list.filter((layer) => layer.share >= list[0].share - 1e-9).map(placeOfLayer(c));
};

/** The part under the lowest height of the curve, drawn in grey: no level cuts it. */
const GROUND = (c) => (c.data.levels[0] > 0 ? ['Il grigio in fondo c\'è dappertutto: la linea non scende mai fin lì.', 'The grey at the bottom is everywhere: the line never goes down that far.'] : null);

const layers = guide(
  ['E se l\'area si tagliasse in orizzontale?', 'What if the area were cut across instead?'],
  look(['Riemann la taglia in verticale, a strisce. Lebesgue taglia la stessa area in orizzontale, a strati, come una torta.', 'Riemann cuts it vertically, into strips. Lebesgue cuts the same area across, into layers, like a cake.'], { y: HEIGHT }),
  light('layers', join(['Ogni strato colorato sta solo dove la linea arriva fino a quell\'altezza: dove resta più bassa, si interrompe.', 'Each coloured layer is only where the line gets up to that height: where it stays lower, it breaks off.'], GROUND)),
  find(longest, {
    quiet: true,
    text: ['Trovate lo strato colorato più lungo: passateci sopra, o toccatelo.', 'Find the longest coloured layer: move over it, or tap it.'],
    after: (c) => {
      const { layer } = c.found;
      const list = layersOf(c);
      const share = c.F.hundred(layer.share);
      if (list.length > 1 && list[0].share - list[list.length - 1].share < 1e-9) return [`Qui sono lunghi tutti uguali: ${share} parti su 100 della base.`, `Here they are all equally long: ${share} parts out of 100 of the base.`];
      const inPieces = layer.above && layer.pieces > 1 ? [`, divise in ${c.F.int(layer.pieces)} pezzi`, `, in ${c.F.int(layer.pieces)} pieces`] : ['', ''];
      return [`Copre ${share} parti su 100 della base${inPieces[0]}.`, `It covers ${share} parts out of 100 of the base${inPieces[1]}.`];
    },
  }),
  pick(
    ['Per misurare uno strato, che cosa bisogna sapere?', 'What must be known to measure a layer?'],
    [
      [['Dove comincia e dove finisce', 'Where it starts and where it ends'], false, ['Non serve: conta quanto è lungo in tutto. Se è in tanti pezzi sparsi, basta sommarli.', 'That is not needed: what counts is how long it is in all. If it is in many scattered pieces, adding them is enough.']],
      [['Quanto è lungo in tutto, anche a pezzi', 'How long it is in all, even in pieces'], true, ['Lunghezza per altezza, come in un rettangolo. La lunghezza in tutto, pezzi compresi, si chiama misura.', 'Length times height, as in a rectangle. The length in all, pieces included, is called measure.']],
      [['Quanto è alta la linea in ogni punto', 'How high the line is at every point'], false, ['Basta sapere per quanto spazio la linea arriva a quell\'altezza, non quanto è alta punto per punto.', 'It is enough to know over how much space the line gets to that height, not how high it is point by point.']],
    ],
  ),
  so(['Con strati sempre più sottili viene la stessa area, contata in un altro modo: non quanto è alta la linea qui o là, ma per quanto spazio arriva a ogni altezza. Funziona anche con certe curve che le strisce non sanno misurare.', 'With ever thinner layers the same area comes out, counted another way: not how high the line is here or there, but over how much space it gets to each height. It works even with certain curves that the strips cannot measure.']),
);

const baseOf = (c) => valuesOf(c, 0)[0];
/** The heights that the curve reaches for about half of the space: the nearest to half, and those as near as it. */
function halfHeights(c) {
  const half = baseOf(c) / 2;
  const off = valuesOf(c, 0).map((v) => Math.abs(v - half));
  const best = Math.min(...off);
  return c.data.x.map((x, i) => ({ x, y: valuesOf(c, 0)[i], off: off[i] })).filter((p) => p.off <= best + 0.01 * half).sort((p, q) => p.off - q.off);
}
const measures = guide(
  ['Per quanto spazio la curva arriva a ogni altezza?', 'Over how much space does the curve reach each height?'],
  look(['La stessa curva come la vede Lebesgue: per ogni altezza, la linea dice per quanto spazio la curva ci arriva o va più su.', 'The same curve as Lebesgue sees it: for every height, the line says over how much space the curve gets there or goes higher.'], { x: ['le altezze', 'the heights'], y: ['per quanto spazio', 'over how much space'] }),
  sketch('series:0', ['Continuatela voi: salendo, lo spazio aumenta o diminuisce?', 'Go on with it yourself: going up, does the space grow or shrink?'], {
    given: 0.12,
    after: ['Non può mai aumentare: dove la curva arriva più in alto, è passata anche da più in basso.', 'It can never grow: where the curve gets higher, it has passed the lower heights, too.'],
  }),
  find(halfHeights, {
    quiet: true,
    text: ['Trovate un\'altezza che la curva raggiunge per circa metà dello spazio: passate sulla linea, o toccatela.', 'Find a height that the curve reaches over about half of the space: move over the line, or tap it.'],
    after: (c) => {
      const [share, height] = [c.F.hundred(c.found.y / baseOf(c)), c.F.sig(c.found.x, 3)];
      return [`Per ${share} parti su 100 dello spazio la curva arriva almeno a ${height}; nel resto è più bassa.`, `Over ${share} parts out of 100 of the space the curve gets to at least ${height}; in the rest it is lower.`];
    },
  }),
  so(['Sempre meno, andando verso l\'alto. A Lebesgue questa linea basta per calcolare l\'area: non gli serve sapere dove la curva è alta, solo per quanto.', 'Less and less, going up. This line is all Lebesgue needs to work out the area: not where the curve is high, only over how much space.']),
);

/** Whether the heights were in order from the start. */
const inOrder = (c) => valuesOf(c, 0).every((v, i) => Math.abs(v - valuesOf(c, 1)[i]) < 1e-9 * Math.max(1, Math.abs(v)));
const SAME_STICKS = ['Ogni bastoncino è ancora lì, lungo come prima: è cambiato solo il posto.', 'Every stick is still there, as long as before: only its place has changed.'];
const rearranged = guide(
  ['L\'area cambia se si rimettono in ordine le altezze?', 'Does the area change if the heights are put in order?'],
  light('series:0', ['La curva di partenza. Immaginate di riempirla di bastoncini in piedi, uno accanto all\'altro, ognuno alto quanto la curva in quel punto.', 'The curve at the start. Imagine filling it with standing sticks, one next to the other, each as tall as the curve at that point.']),
  sketch('series:1', ['Ora metteteli in fila dal più lungo al più corto: che linea fanno le punte?', 'Now line them up from the longest to the shortest: what line do the tips make?'], {
    after: (c) => (inOrder(c) ? ['Qui erano già in ordine, e le due linee sono una sopra l\'altra.', 'Here they were in order already, and the two lines lie one on the other.'] : ['Scende sempre: sono gli stessi bastoncini, rimessi in ordine.', 'It always goes down: they are the same sticks, put in order.']),
  }),
  pick(
    ['Quanto è grande adesso l\'area sotto?', 'How large is the area below now?'],
    [
      [['Più grande di prima', 'Larger than before'], false, SAME_STICKS],
      [['Uguale a prima', 'The same as before'], true, SAME_STICKS],
      [['Più piccola di prima', 'Smaller than before'], false, SAME_STICKS],
    ],
  ),
  so(['No. Per l\'area conta per quanto spazio c\'è ogni altezza, non dove: è l\'idea di Lebesgue. Si fa così anche per capire quanto a lungo una rete resta carica.', 'No. What counts for the area is how much space each height takes up, not where it is: that is Lebesgue\'s idea. The same is done to see for how long a network stays busy.']),
);

// --- la prova: piu' strisce, piu' strati

/** The functions with a step or a corner in the middle: with an even number of strips it falls on the edge of two, and the count is right by luck. */
const LUCKY = Object.freeze(['jump', 'indicator', 'vee']);
const luck = (c) => (isRight(c) && LUCKY.includes(c.params.function)
  ? ['Qui viene giusto per fortuna: la curva cambia di colpo proprio sul bordo fra due strisce. Provate con una striscia in più.', 'Here it comes out right by luck: the curve changes suddenly right on the edge between two strips. Try with one more strip.']
  : null);
const wrongBy = (c) => {
  const [it, en] = missed(c);
  return isRight(c) ? ['Il conto viene giusto.', 'The count comes out right.'] : [`Il conto sbaglia di ${it}.`, `The count is off by ${en}.`];
};
const slices = guide(
  ['Quante strisce bastano?', 'How many strips are enough?'],
  light('strips', join((c) => (c.data.strips.length === 1 ? ['Qui c\'è una striscia sola.', 'Here there is a single strip.'] : [`Qui le strisce sono ${c.F.int(c.data.strips.length)}.`, `Here there are ${c.F.int(c.data.strips.length)} strips.`]), wrongBy)),
  move('slices-n', (p) => p['slices-n'] + 1 >= 32, (c) => [`Tagliate più fine: portate le strisce ad almeno ${c.F.int(32)}.`, `Cut finer: bring the strips to at least ${c.F.int(32)}.`], {
    after: join(wrongBy, (c) => luck(c) || ['I rettangoli seguono la linea più da vicino.', 'The rectangles follow the line more closely.']),
  }),
  so(['Dipende dalla curva: dove è liscia ne bastano poche, dove ha gradini, punte o va su e giù in fretta ne servono tante. I programmi veri le fanno strette solo lì.', 'It depends on the curve: where it is smooth a few will do, where it has steps, peaks or fast ups and downs it takes many. Real programs make them narrow only there.']),
);
const cake = guide(
  ['Con più strati si sbaglia di meno?', 'Do more layers mean a smaller error?'],
  light('layers', join((c) => (c.data.levels.length === 2 ? ['Qui c\'è uno strato solo.', 'Here there is a single layer.'] : [`La stessa area, tagliata in ${c.F.int(c.data.levels.length - 1)} strati.`, `The same area, cut into ${c.F.int(c.data.levels.length - 1)} layers.`]), wrongBy)),
  move('slices-play', (p) => p['slices-k'] + 1 >= 32, ['Premete Avvia: strisce e strati aumentano insieme, da soli.', 'Press Play: strips and layers grow together, by themselves.'], { after: wrongBy }),
  so((c) => (c.data.capped
    ? ['Sì, finché la curva resta finita: lo sbaglio non supera lo spessore di uno strato lungo quanto la base. Questa va all\'infinito, e quello che sta sopra l\'ultimo strato resta fuori.', 'Yes, as long as the curve stays finite: the error never exceeds one layer as long as the base. This one runs to infinity, and what lies above the last layer is left out.']
    : ['Sì, e per qualunque curva che non vada all\'infinito: lo sbaglio non supera mai uno strato lungo quanto la base. Più gli strati sono sottili, meno si può sbagliare.', 'Yes, and for any curve that does not run to infinity: the error never exceeds one layer as long as the base. The thinner the layers, the less it can be off.'])),
);

// --- il confronto e il costo

const PIECES = ['quante strisce, o strati', 'how many strips, or layers'];
/** The error of the strips and that of the layers with the most pieces of the chart. */
const finals = (c) => [0, 1].map((i) => valuesOf(c, i)[c.data.x.length - 1]);
const duel = (c) => {
  const [s, l] = finals(c).map((v) => partOf(c.F, shareOf(v, c.data.exact)));
  return [`Le strisce sbagliano di ${s[0]}, gli strati di ${l[0]}.`, `The strips are off by ${s[1]}, the layers by ${l[1]}.`];
};
const SMOOTH_OR_NOT = ['Di solito le strisce vincono sulle curve lisce, gli strati su quelle che hanno gradini o spigoli, o che vanno all\'infinito.', 'Usually the strips win on smooth curves, the layers on those with steps or corners, or that run to infinity.'];
const compare = guide(
  ['Strisce o strati: chi sbaglia di meno?', 'Strips or layers: which one is less wrong?'],
  look(join(['Andando a destra i pezzi aumentano, e più una linea è bassa meno si sbaglia.', 'Going right the pieces grow in number, and the lower a line, the smaller the error.'], gridOf), { x: PIECES, y: HOW_WRONG }),
  light(['series:0', 'series:2'], (c) => (valuesOf(c, 2).some((v) => v !== null)
    ? ['Le strisce di Riemann. La linea piena è lo sbaglio vero; la tratteggiata è il massimo possibile, e si sa anche senza conoscere il risultato giusto.', 'Riemann\'s strips. The solid line is the true error; the dashed one is the largest possible, known even without knowing the right result.']
    : ['Le strisce di Riemann. Una garanzia su quanto si può sbagliare, qui, non c\'è: la prima striscia arriva all\'infinito.', 'Riemann\'s strips. Here there is no guarantee on how far off it can be: the first strip runs to infinity.'])),
  light(['series:1', 'series:3'], ['Gli strati di Lebesgue. Anche qui la linea piena è lo sbaglio vero, e la tratteggiata il massimo possibile.', 'Lebesgue\'s layers. Here, too, the solid line is the true error, and the dashed one the largest possible.']),
  pick(
    (c) => [`Guardate l'ultimo punto a destra: con ${c.F.int(last(c.data.x))} pezzi, chi sbaglia di meno?`, `Look at the last point on the right: with ${c.F.int(last(c.data.x))} pieces, which one is less wrong?`],
    [
      [['Le strisce', 'The strips'], (c) => finals(c)[0] < finals(c)[1], duel],
      [['Gli strati', 'The layers'], (c) => finals(c)[0] >= finals(c)[1], duel],
    ],
    { light: ['series:0', 'series:1'] },
  ),
  so(join((c) => (finals(c)[0] < finals(c)[1] ? ['Su questa curva, le strisce.', 'On this curve, the strips.'] : ['Su questa curva, gli strati.', 'On this curve, the layers.']), SMOOTH_OR_NOT)),
);

const GOOD_ENOUGH = 0.01;
/** How many calculations each of the two takes to be off by less than one part in a hundred; null if it never gets there. */
const prices = (c) => [0, 1].map((i) => {
  const at = firstWhere(c, i, (v) => v <= GOOD_ENOUGH);
  return at < 0 ? null : c.data.x[at];
});
const costWords = (c) => {
  const [s, l] = prices(c);
  const most = c.F.int([0, 1].map((i) => last(c.data.x.map((x, k) => (Number.isFinite(valuesOf(c, i)[k]) ? x : null))))[s === null ? 0 : 1]);
  if (s === null && l === null) return ['Nessuno dei due ci arriva, con i calcoli fatti qui.', 'Neither gets there, with the calculations made here.'];
  if (s === null) return [`Le strisce non ci arrivano, nemmeno con ${most} calcoli; agli strati ne servono ${c.F.int(l)}.`, `The strips do not get there, not even with ${most} calculations; the layers need ${c.F.int(l)}.`];
  if (l === null) return [`Alle strisce ne bastano ${c.F.int(s)}; gli strati non ci arrivano nemmeno con ${most}.`, `The strips need only ${c.F.int(s)}; the layers do not get there even with ${most}.`];
  return [`Alle strisce ne bastano ${c.F.int(s)}, agli strati ne servono ${c.F.int(l)}.`, `The strips need only ${c.F.int(s)}, the layers ${c.F.int(l)}.`];
};
const cost = guide(
  ['Quanta fatica costa un risultato preciso?', 'How much work does a precise result take?'],
  look(join(['Per fare il conto si calcola quanto è alta la curva in tanti punti. Più a destra, più calcoli; più in basso, meno si sbaglia.', 'To do the sum, the height of the curve is worked out at many points. Further right, more calculations; further down, a smaller error.'], gridOf), { x: ['quanti calcoli', 'how many calculations'], y: HOW_WRONG }),
  light('series:0', (c) => [`Alle strisce di Riemann basta un calcolo per striscia: si parte da ${c.F.int(c.data.x[firstWhere(c, 0, () => true)])}.`, `Riemann's strips take one calculation each: they start from ${c.F.int(c.data.x[firstWhere(c, 0, () => true)])}.`]),
  light('series:1', (c) => [`Gli strati di Lebesgue devono prima cercare dove la curva passa per ogni altezza: si parte già da ${c.F.int(c.data.x[firstWhere(c, 1, () => true)])}.`, `Lebesgue's layers must first look for where the curve crosses each height: they start from ${c.F.int(c.data.x[firstWhere(c, 1, () => true)])}.`]),
  pick(
    ['Chi arriva con meno calcoli a sbagliare meno di 1 parte su 100?', 'Which one gets below an error of 1 part in 100 with fewer calculations?'],
    [
      [['Le strisce', 'The strips'], (c) => prices(c)[0] !== null && (prices(c)[1] === null || prices(c)[0] < prices(c)[1]), costWords],
      [['Gli strati', 'The layers'], (c) => prices(c)[1] !== null && (prices(c)[0] === null || prices(c)[1] <= prices(c)[0]), costWords],
      [['Nessuno dei due', 'Neither of them'], (c) => prices(c).every((v) => v === null), costWords],
    ],
  ),
  so(['Alle strisce quasi sempre molta meno. Gli strati convengono quando si sa già per quanto spazio si arriva a ogni altezza: come con le monete già divise per valore.', 'Strips almost always take far less. Layers pay off when it is already known over how much space each height is reached: as with coins already sorted by value.']),
);

// --- Thomae: un filo sopra ogni frazione

/** The area under the staircase of the chart. */
const stairs = (c) => sum(c.data.curve.slice(1).map(([x, y], i) => (x - c.data.curve[i][0]) * ((y + c.data.curve[i][1]) / 2)));
/** Half way up the thread of a fraction. */
const threadAt = (p, q) => ({ x: p / q, y: 1 / (2 * q) });
/** With finer strips, from the table of the section: how many, and the area of the staircase. */
const finest = () => {
  const rows = view.pathological().thomae;
  return rows[rows.length - 1];
};
const SHRINKS = (c) => [`I fili alti sono pochi, e strisce più sottili li coprono con meno spazio: con ${c.F.int(finest().n)} strisce l'area è già ${c.F.sig(finest().upper, 2)}.`, `The tall threads are few, and thinner strips cover them with less space: with ${c.F.int(finest().n)} strips the area is already ${c.F.sig(finest().upper, 2)}.`];
const threads = guide(
  ['Si può misurare una figura fatta solo di fili?', 'Can a figure made only of threads be measured?'],
  look(['Sopra ogni frazione c\'è un filo: alto 1/2 sopra 1/2, alto 1/3 sopra 1/3 e 2/3, e così via. Sopra tutti gli altri numeri non c\'è niente.', 'Over every fraction there is a thread: 1/2 tall over 1/2, 1/3 tall over 1/3 and 2/3, and so on. Over all the other numbers there is nothing.'], { x: ['i numeri da 0 a 1', 'the numbers from 0 to 1'], y: ['quanto è alto il filo', 'how tall the thread is'] }),
  find(() => threadAt(1, 2), {
    quiet: true,
    text: ['Trovate il filo di 1/2: passateci sopra, o toccatelo.', 'Find the thread of 1/2: move over it, or tap it.'],
    after: (c) => {
      const q = Math.max(...c.data.bars.map((b) => b.q));
      return [`È alto 1/2. Più è grande il numero sotto la frazione, più il filo è corto: quello di 1/${q} è alto solo 1/${q}.`, `It is 1/2 tall. The larger the number below in the fraction, the shorter the thread: that of 1/${q} is only 1/${q} tall.`];
    },
  }),
  light('curve', (c) => [`La scala è il conto di Riemann: di ogni striscia prende il filo più alto. Con ${c.F.int(c.data.strips)} strisce l'area viene ${c.F.sig(stairs(c), 2)}.`, `The staircase is Riemann's count: in every strip it takes the tallest thread. With ${c.F.int(c.data.strips)} strips the area is ${c.F.sig(stairs(c), 2)}.`]),
  pick(
    ['E con strisce sempre più sottili, quanto viene?', 'And with ever thinner strips, how much is it?'],
    [
      [['Sempre circa uguale', 'Always about the same'], false, SHRINKS],
      [['Sempre più vicino a zero', 'Ever closer to zero'], true, SHRINKS],
      [['Sempre di più', 'More and more'], false, SHRINKS],
    ],
  ),
  so(['Sì, e viene zero: i fili sono infiniti, ma senza spessore, e quelli alti sono pochi. Se fossero tutti alti 1, come in Dirichlet, le strisce non darebbero più un numero solo.', 'Yes, and it is zero: the threads are infinitely many, but have no thickness, and the tall ones are few. If they were all 1 tall, as in Dirichlet, the strips would no longer give a single number.']),
);

// --- il traffico di un giorno

const TRAFFIC = ['traffico, in Mb/s', 'traffic, in Mb/s'];
/** How long the traffic stayed above the threshold of the layer k of the chart, in hours. */
const hoursAbove = (c, k) => sum((c.data.sets[k - 1] || []).map(([from, to]) => to - from));
const inMinutes = (F, hours) => [`${F.int(hours * 60)} minuti`, `${F.int(hours * 60)} minutes`];
const inTime = (F, hours) => (hours >= 1.5 ? [`circa ${F.int(hours)} ore`, `about ${F.int(hours)} hours`] : inMinutes(F, hours));
const topLayer = (c) => c.data.levels.length - 1;
const LOST = (c) => {
  const share = c.F.hundred(hw.trafficReport().attackShare);
  return [`L'attacco è solo ${share} parti su 100 del traffico del giorno: nel totale si perde.`, `The attack is only ${share} parts out of 100 of the traffic of the day: in the total it gets lost.`];
};
const day = guide(
  ['Per quanto tempo il traffico è stato alto?', 'For how long was the traffic high?'],
  look(['Il traffico di un server in un giorno. Nel pomeriggio cresce; di sera fa un picco sottile: lo stanno attaccando.', 'The traffic of a server over a day. In the afternoon it grows; in the evening there is a thin peak: it is under attack.'], { x: ['le ore del giorno', 'the hours of the day'], y: TRAFFIC, light: 'curve' }),
  light('layers', ['Ogni strato copre le ore in cui il traffico supera una certa soglia: si legge per quanto tempo, non solo quanto.', 'Each layer covers the hours when the traffic is above a certain threshold: it shows for how long, not only how much.']),
  find((c) => ({ x: (c.data.sets[topLayer(c) - 1][0][0] + c.data.sets[topLayer(c) - 1][0][1]) / 2, y: (c.data.levels[topLayer(c)] + c.data.levels[topLayer(c) - 1]) / 2 }), {
    quiet: true,
    text: ['Trovate lo strato più in alto: passateci sopra, o toccatelo.', 'Find the top layer: move over it, or tap it.'],
    after: (c) => {
      const [it, en] = inMinutes(c.F, hoursAbove(c, topLayer(c)));
      return [`Sopra ${c.F.int(c.data.levels[topLayer(c)])} Mb/s il traffico ci è stato solo ${it}: è l'attacco.`, `Above ${c.F.int(c.data.levels[topLayer(c)])} Mb/s the traffic stayed for only ${en}: it is the attack.`];
    },
  }),
  pick(
    ['Chi guarda solo quanto traffico c\'è stato in tutto il giorno, se ne accorge?', 'Does someone who only looks at the total traffic of the day notice it?'],
    [
      [['Sì, il totale esplode', 'Yes, the total explodes'], false, LOST],
      [['No, il totale cambia poco', 'No, the total hardly changes'], true, LOST],
    ],
  ),
  so((c) => {
    const low = c.data.levels.indexOf(300);
    const [[it, en], [itTop, enTop]] = [inTime(c.F, hoursAbove(c, low)), inMinutes(c.F, hoursAbove(c, topLayer(c)))];
    return [
      `Dipende da che cosa vuol dire alto: sopra ${c.F.int(c.data.levels[low])} Mb/s per ${it}, sopra ${c.F.int(c.data.levels[topLayer(c)])} per ${itTop}. Tagliare a strati, come Lebesgue, risponde proprio a questo.`,
      `It depends on what high means: above ${c.F.int(c.data.levels[low])} Mb/s for ${en}, above ${c.F.int(c.data.levels[topLayer(c)])} for ${enTop}. Cutting into layers, as Lebesgue does, answers just that.`,
    ];
  }),
);

/** The speeds drawn on the duration curve, from the lowest, and how long the traffic of the day stays above one of them. */
const speeds = (c) => c.data.series.slice(1).map((s) => s.values[0]);
const timeAbove = (y) => hw.trafficReport().rows.find((r) => r.y === y).hours;
const ENOUGH = 500;
const LEFT_OUT = (c) => [`Il traffico supera ${c.F.int(ENOUGH)} Mb/s per ${inMinutes(c.F, timeAbove(ENOUGH))[0]} in tutto il giorno.`, `The traffic is above ${c.F.int(ENOUGH)} Mb/s for ${inMinutes(c.F, timeAbove(ENOUGH))[1]} in the whole day.`];
const duration = guide(
  ['Quanta banda serve perché basti quasi sempre?', 'How much bandwidth is enough almost all the time?'],
  look(['Gli stessi minuti del giorno rimessi in ordine: a sinistra i più carichi, a destra i più tranquilli.', 'The same minutes of the day put in order: the busiest on the left, the quietest on the right.'], { x: ['quante ore del giorno', 'how many hours of the day'], y: TRAFFIC }),
  light((c) => speeds(c).map((y, i) => `series:${i + 1}`), (c) => [`Le linee tratteggiate sono ${c.F.int(speeds(c).length)} connessioni che si potrebbero comprare, da ${c.F.int(speeds(c)[0])} a ${c.F.int(last(speeds(c)))} Mb/s.`, `The dashed lines are ${c.F.int(speeds(c).length)} connections one could buy, from ${c.F.int(speeds(c)[0])} to ${c.F.int(last(speeds(c)))} Mb/s.`]),
  find((c) => {
    const i = firstWhere(c, 0, (v) => v < speeds(c)[0]);
    return { x: c.data.x[i], y: valuesOf(c, 0)[i] };
  }, {
    light: ['series:0', 'series:1'],
    quiet: true,
    text: ['Dove il traffico scende sotto la più bassa delle linee tratteggiate? Passateci sopra, o toccatelo.', 'Where does the traffic go below the lowest of the dashed lines? Move over it, or tap it.'],
    after: (c) => [`Da qui in poi bastano ${c.F.int(speeds(c)[0])} Mb/s. Restano fuori le ${c.F.num(timeAbove(speeds(c)[0]), 1)} ore più cariche del giorno.`, `From here on ${c.F.int(speeds(c)[0])} Mb/s are enough. The ${c.F.num(timeAbove(speeds(c)[0]), 1)} busiest hours of the day are left out.`],
  }),
  pick(
    (c) => [`E con ${c.F.int(ENOUGH)} Mb/s, per quanto tempo al giorno la connessione sarebbe troppo stretta?`, `And with ${c.F.int(ENOUGH)} Mb/s, for how long a day would the connection be too narrow?`],
    [
      [['Pochi minuti', 'A few minutes'], () => timeAbove(ENOUGH) < 1, LEFT_OUT],
      [['Qualche ora', 'A few hours'], () => timeAbove(ENOUGH) >= 1 && timeAbove(ENOUGH) < 12, LEFT_OUT],
      [['Quasi tutto il giorno', 'Almost all day'], () => timeAbove(ENOUGH) >= 12, LEFT_OUT],
    ],
  ),
  so((c) => {
    const top = c.F.int(Math.ceil(hw.trafficReport().peak / 100) * 100);
    const [it, en] = inMinutes(c.F, timeAbove(ENOUGH));
    return [`Con ${c.F.int(ENOUGH)} Mb/s si è coperti per tutto il giorno tranne ${it}. Per coprire anche il picco ne servirebbero quasi ${top}: il doppio, per così poco tempo.`, `With ${c.F.int(ENOUGH)} Mb/s the whole day is covered except ${en}. To cover the peak as well it would take almost ${top}: twice as much, for so little time.`];
  }),
);

// --- Monte Carlo

const ESTIMATE = ['l\'area stimata', 'the estimated area'];
/** The function whose estimates now and then jump: its values have no top. */
const JUMPY = 'unbounded';
const darts = guide(
  ['Si può misurare un\'area tirando a caso?', 'Can an area be measured by throwing at random?'],
  look((c) => [`Si scelgono ${c.F.int(c.data.perRun)} punti a caso sulla base, e dall'altezza media della curva si ricava l'area. Rifatto ${c.F.int(c.data.runs)} volte: ogni barra conta le stime uscite lì.`, `${c.F.int(c.data.perRun)} points are chosen at random on the base, and the average height of the curve gives the area. Done ${c.F.int(c.data.runs)} times over: each bar counts the estimates that came out there.`], { x: ESTIMATE, y: ['quante volte', 'how many times'] }),
  light('marker', (c) => [`La riga tratteggiata è l'area vera, ${c.F.sig(c.data.marker, 4)}. Le stime le stanno intorno, un po' sopra e un po' sotto.`, `The dashed line is the true area, ${c.F.sig(c.data.marker, 4)}. The estimates lie around it, some above and some below.`]),
  find('max', {
    part: 'bars',
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) => {
      const tallest = c.data.bars.reduce((a, b) => (b.count > a.count ? b : a));
      return [`Qui sono finite ${c.F.int(tallest.count)} stime su ${c.F.int(c.data.runs)}. Andando via dal centro sono sempre di meno.`, `${c.F.int(tallest.count)} estimates out of ${c.F.int(c.data.runs)} ended up here. Away from the centre there are fewer and fewer.`];
    },
  }),
  light('curve', (c) => (c.params['mc-function'] === JUMPY
    ? ['La linea è la forma che gli sbagli dovrebbero avere, una campana. Qui la seguono male: ogni tanto un punto cade dove la curva è altissima, e la stima salta.', 'The line is the shape the errors should have, a bell. Here they follow it badly: now and then a point falls where the curve is very high, and the estimate jumps.']
    : ['La linea è la forma che gli sbagli devono avere secondo la teoria: una campana. Le barre la seguono.', 'The line is the shape the errors must have according to the theory: a bell. The bars follow it.'])),
  so((c) => {
    const [from, to] = middleShare(c, 0.95).map((v) => c.F.sig(v, 4));
    return [`Sì. Una stima sola sbaglia un po', ma si sa di quanto: 95 volte su 100 sta fra ${from} e ${to}. Di solito, con 4 volte i punti lo sbaglio si dimezza.`, `Yes. A single estimate is a little off, but it is known by how much: 95 times out of 100 it lies between ${from} and ${to}. Usually, with 4 times the points the error halves.`];
  }),
);

/** Whether the estimate has got to the last point. */
const drawn = (c) => Number.isFinite(valuesOf(c, 0)[c.data.x.length - 1]);
/** How uncertain the estimate is with k points. */
const doubtAt = (c, k) => c.data.path.find((p) => p.k === k).se;
const FEW = 1000;
const NARROWER = (c) => {
  const many = last(c.data.x);
  const times = c.F.fold(doubtAt(c, FEW) / doubtAt(c, many));
  return [`Da ${c.F.int(FEW)} a ${c.F.int(many)} punti sono ${c.F.int(many / FEW)} volte tanti, e la fascia si è ristretta solo di ${times} volte.`, `From ${c.F.int(FEW)} to ${c.F.int(many)} points there are ${c.F.int(many / FEW)} times as many, and the band has become only ${times} times narrower.`];
};
const path = guide(
  ['Quanti punti a caso servono?', 'How many random points does it take?'],
  look(['Si aggiungono punti a caso, sempre di più, e ogni volta si rifà la stima dell\'area. La riga tratteggiata è il valore vero.', 'Random points are added, more and more, and each time the area is estimated again. The dashed line is the true value.'], { x: ['quanti punti', 'how many points'], y: ESTIMATE }),
  move('mc-play', (p, c) => drawn(c), ['Premete Avvia: come si muove la stima all\'inizio, e come dopo?', 'Press Play: how does the estimate move at the start, and how later?'], {
    after: (c) => [`All'inizio salta, poi si calma. Dopo ${c.F.int(last(c.data.x))} punti dice ${c.F.sig(last(valuesOf(c, 0)), 4)}; il valore vero è ${c.F.sig(valuesOf(c, 1)[0], 4)}.`, `At the start it jumps, then it calms down. After ${c.F.int(last(c.data.x))} points it says ${c.F.sig(last(valuesOf(c, 0)), 4)}; the true value is ${c.F.sig(valuesOf(c, 1)[0], 4)}.`],
  }),
  light('series:0', ['La fascia dice quanto ci si può fidare: di solito il valore vero ci sta dentro 95 volte su 100. Con più punti si stringe.', 'The band says how far the estimate can be trusted: usually the true value lies inside it 95 times out of 100. With more points it narrows.']),
  pick(
    ['Guardate la fascia: con 100 volte i punti, diventa 100 volte più stretta?', 'Look at the band: with 100 times the points, does it become 100 times narrower?'],
    [
      [['Sì', 'Yes'], false, NARROWER],
      [['No, molto meno', 'No, much less'], true, NARROWER],
    ],
  ),
  so(['Dipende da quanto si vuole essere precisi: di solito una cifra giusta in più costa 100 volte i punti. Per una curva sola conviene tagliare; il caso vince quando le cose da misurare sono tante insieme.', 'It depends on how precise one wants to be: usually one more right digit costs 100 times the points. For a single curve cutting is better; chance wins when many things are measured at once.']),
);

// ---------------------------------------------------------------------------
// Esercizio 2. L'area sotto la campana
// ---------------------------------------------------------------------------

const centreOfBell = (c) => (c.data.x0 + c.data.x1) / 2;
const below = (c) => hw.normalCdf(c.data.to);
const inside = (c) => [`Sono ${c.F.num(100 * below(c), 1)} su 100: fuori ne restano solo ${c.F.num(100 * (1 - below(c)), 1)}.`, `They are ${c.F.num(100 * below(c), 1)} out of 100: only ${c.F.num(100 * (1 - below(c)), 1)} are left out.`];
const bell = guide(
  ['Quanto spesso un valore sta sotto una soglia?', 'How often does a value stay below a threshold?'],
  look(['La campana dice quali valori capitano di più: spesso dove è alta, di rado dove è bassa.', 'The bell says which values come up most: often where it is high, seldom where it is low.'], { x: ['i valori possibili', 'the possible values'], y: ['quanto spesso capitano', 'how often they come up'] }),
  light('area', (c) => [`Tutta l'area sotto la campana sono tutti i casi. Quella colorata sono i casi in cui il valore sta sotto ${c.F.plain(c.data.to)}.`, `The whole area under the bell is all the cases. The coloured one is the cases where the value stays below ${c.F.plain(c.data.to)}.`]),
  pick(
    ['A occhio, quanti casi su 100 sono nella parte colorata?', 'By eye, how many cases out of 100 are in the coloured part?'],
    [
      [['Circa la metà', 'About half'], (c) => below(c) >= 0.35 && below(c) < 0.65, inside],
      [['Circa 80', 'About 80'], (c) => below(c) >= 0.65 && below(c) < 0.9, inside],
      [['Più di 95', 'More than 95'], (c) => below(c) >= 0.95, inside],
    ],
  ),
  find((c) => ({ x: centreOfBell(c), y: 0 }), {
    quiet: true,
    text: ['Trovate la soglia che lascia sotto proprio la metà dei casi: passateci sopra, o toccatela.', 'Find the threshold that leaves exactly half of the cases below: move over it, or tap it.'],
    after: ['È il centro, sotto la cima: la campana è uguale dalle due parti.', 'It is the centre, below the top: the bell is the same on both sides.'],
  }),
  so(['Lo dice l\'area a sinistra della soglia. Una formula esatta, fatta con le operazioni di sempre, non esiste, ed è dimostrato: l\'area si può solo approssimare, e il resto dell\'esercizio dice come.', 'The area to the left of the threshold tells. No exact formula made of the usual operations exists, and this is proved: the area can only be approximated, and the rest of the exercise says how.']),
);

/** What each piece of a rule is like, after "ogni pezzo". */
const SHAPES = Object.freeze({
  left: ['ha la cima piatta, all\'altezza della campana sul suo bordo sinistro', 'has a flat top, at the height of the bell on its left edge'],
  midpoint: ['ha la cima piatta, all\'altezza della campana nel suo mezzo', 'has a flat top, at the height of the bell in its middle'],
  trapezoid: ['ha la cima inclinata, e tocca la campana alle due estremità', 'has a slanted top, and touches the bell at both ends'],
  simpson: ['ha la cima curva, e tocca la campana in tre punti', 'has a curved top, and touches the bell at three points'],
  gauss: ['ha la sua larghezza, ed è alto come la campana nel punto scelto da Gauss', 'has its own width, and is as high as the bell at the point chosen by Gauss'],
});
const RULE = 'area-rule';
/** How far off the rule is, in cases out of all of them: next to an area of almost nothing any error would look huge. */
const howFar = (c) => {
  const [it, en] = partOf(c.F, Math.abs(c.data.total - c.data.exact), CASES);
  return [`Sbaglia di ${it}.`, `It is off by ${en}.`];
};
/** The line of the chart dragged to the other side of the bell. */
const across = (side, words) =>
  move('area-z', (p) => side * view.zOfIndex(p['area-z']) >= 0.5, words, {
    when: (c) => side * view.zOfIndex(c.params['area-z']) < 0.5 && (side < 0 || view.zOfIndex(c.params['area-z']) <= -0.5),
    handle: 'z',
    after: (c) => [`A sinistra della riga ora stanno ${c.F.hundred(c.data.exact)} casi su 100: mentre la trascinate, l'area si ricalcola.`, `To the left of the line there are now ${c.F.hundred(c.data.exact)} cases out of 100: while you drag it, the area is worked out again.`],
  });
const ruleArea = guide(
  ['Come fa il computer a misurare quest\'area?', 'How does the computer measure this area?'],
  light('pieces', (c) => {
    const { length } = c.data.pieces;
    if (!length) return ['Al centro non c\'è niente da calcolare: a sinistra sta metà dell\'area, perché la campana è uguale dalle due parti.', 'At the centre there is nothing to work out: half of the area is on the left, because the bell is the same on both sides.'];
    const [it, en] = SHAPES[c.params[RULE]];
    return length === 1
      ? [`Qui usa un pezzo solo, che ${it}.`, `Here it uses a single piece, which ${en}.`]
      : [`La taglia in ${c.F.int(length)} pezzi e li somma. Ogni pezzo ${it}.`, `It cuts it into ${c.F.int(length)} pieces and adds them. Each piece ${en}.`];
  }),
  across(-1, ['Trascinate la riga rossa a sinistra del centro della campana.', 'Drag the red line to the left of the centre of the bell.']),
  across(1, ['Trascinate la riga rossa a destra del centro della campana.', 'Drag the red line to the right of the centre of the bell.']),
  move(RULE, (p) => p[RULE] === 'left', ['Provate i pezzi più semplici: scegliete «Rettangoli».', 'Try the simplest pieces: choose "Rectangles".'], {
    when: (c) => c.params[RULE] !== 'left',
    after: join(howFar, ['Le cime piatte seguono male la campana.', 'Flat tops follow the bell badly.']),
  }),
  move(RULE, (p) => p[RULE] === 'gauss', ['Adesso scegliete «Gauss-Legendre»: decide lui in quali punti guardare la campana.', 'Now choose "Gauss-Legendre": it decides at which points to look at the bell.'], { after: howFar }),
  so(['La taglia in pezzi facili e li somma. Il trucco non è farne tantissimi, ma scegliere bene la loro forma e i punti in cui guardare la curva.', 'It cuts it into easy pieces and adds them. The trick is not to make a great many, but to choose well their shape and the points at which to look at the curve.']),
);

// --- le regole al crescere dei pezzi

const NUMBER_OF_PIECES = ['quanti pezzi', 'how many pieces'];
const RACE = Object.freeze({ left: 'series:0', simpson: 'series:3', gauss: 'series:4' });
const finalError = (c, i) => last(valuesOf(c, i));
const convergence = guide(
  ['Quale metodo sbaglia di meno con pochi calcoli?', 'Which method is least wrong with few calculations?'],
  look(join(['Cinque modi di tagliare la stessa area, con sempre più pezzi. Più una linea è bassa, meno sbaglia.', 'Five ways to cut the same area, with more and more pieces. The lower a line, the smaller the error.'], gridOf), { x: NUMBER_OF_PIECES, y: HOW_WRONG }),
  light(RACE.left, (c) => [`I rettangoli: con il doppio dei pezzi sbagliano la metà. Sembra bene, ma con ${c.F.int(last(c.data.x))} pezzi hanno appena ${c.F.int(digitsOf(finalError(c, 0)))} cifre giuste.`, `The rectangles: with twice the pieces they are half as wrong. It sounds good, but with ${c.F.int(last(c.data.x))} pieces they have just ${c.F.int(digitsOf(finalError(c, 0)))} right digits.`]),
  sketch(RACE.simpson, ['Questo è Simpson, quello con le cime curve. Continuatela voi: quanto scende?', 'This is Simpson, the one with curved tops. Go on with it yourself: how far down does it go?'], {
    given: 0.25,
    after: ['Con il doppio dei pezzi sbaglia 16 volte di meno. Poi si ferma: il computer tiene circa 16 cifre, e sono finite.', 'With twice the pieces it is 16 times less wrong. Then it stops: the computer keeps about 16 digits, and they are used up.'],
  }),
  light(RACE.gauss, (c) => {
    const i = c.data.x.indexOf(8);
    return [`Gauss sceglie da solo i punti in cui guardare la curva: con ${c.F.int(c.data.x[i])} ha già ${c.F.int(digitsOf(valuesOf(c, 4)[i]))} cifre giuste.`, `Gauss chooses by itself the points at which to look at the curve: with ${c.F.int(c.data.x[i])} it already has ${c.F.int(digitsOf(valuesOf(c, 4)[i]))} right digits.`];
  }),
  so(['Gauss, di gran lunga. Scegliere bene dove guardare la curva conta più che guardarla in tantissimi punti.', 'Gauss, by far. Choosing well where to look at the curve counts more than looking at it in a great many points.']),
);

// --- le serie

const TERMS = ['quanti numeri si sommano', 'how many numbers are added'];
const SERIES_Z = 'series-z';
const HARD_Z = 8;
/** Where the error of the series with changing signs is largest: the place and how much. */
const worstTerm = (c) => valuesOf(c, 0).reduce((best, v, i, list) => (Number.isFinite(v) && v > list[best] ? i : best), 0);
const digitsLeft = (c, i) => digitsOf(finalError(c, i));
const seriesErrors = guide(
  ['Sommare più numeri fa sempre bene?', 'Does adding more numbers always help?'],
  look(join(['L\'area si può scrivere come una somma che non finisce mai: ci si ferma a un certo punto, e si guarda di quanto si sbaglia.', 'The area can be written as a sum that never ends: one stops at some point, and looks at how far off it is.'], gridOf), { x: TERMS, y: HOW_WRONG }),
  light('series:0', (c) => {
    const i = worstTerm(c);
    const worst = valuesOf(c, 0)[i];
    const [it, en] = large(c.F, worst);
    const peak = worst > 1.2
      ? [`Con z = ${c.F.plain(c.data.z)} all'inizio va sempre peggio: dopo ${c.F.int(c.data.x[i])} numeri sbaglia di ${it}, e il valore giusto è meno di 1.`, `With z = ${c.F.plain(c.data.z)} it gets worse and worse at first: after ${c.F.int(c.data.x[i])} numbers it is off by ${en}, and the right value is less than 1.`]
      : ['Qui va bene: lo sbaglio scende subito.', 'Here it works: the error goes down at once.'];
    return join(['In questa somma un numero si aggiunge e il successivo si toglie.', 'In this sum one number is added and the next is taken away.'], peak)(c);
  }),
  light('series:2', (c) => [`In quest'altra si aggiunge e basta, senza mai togliere: alla fine ha ${c.F.int(digitsLeft(c, 2))} cifre giuste. Di più, il computer non ne tiene.`, `In this other one numbers are only added, never taken away: in the end it has ${c.F.int(digitsLeft(c, 2))} right digits. The computer keeps no more than that.`]),
  move(SERIES_Z, (p) => p[SERIES_Z] === HARD_Z, (c) => [`Scegliete z = ${c.F.int(HARD_Z)}, un valore molto lontano dal centro della campana.`, `Choose z = ${c.F.int(HARD_Z)}, a value very far from the centre of the bell.`], {
    when: (c) => c.params[SERIES_Z] !== HARD_Z,
    after: (c) => {
      const [it, en] = large(c.F, valuesOf(c, 0)[worstTerm(c)]);
      const [first, second] = [0, 2].map((i) => c.F.int(digitsLeft(c, i)));
      return [`La prima somma passa per ${it} prima di tornare vicino a 1: alla fine le restano ${first} cifre giuste, all'altra ${second}.`, `The first sum goes through ${en} before coming back near 1: in the end it has ${first} right digits left, the other one ${second}.`];
    },
  }),
  move(SERIES_Z, (p) => p[SERIES_Z] === 1, (c) => [`Scegliete z = ${c.F.int(1)}, un valore vicino al centro della campana.`, `Choose z = ${c.F.int(1)}, a value near the centre of the bell.`], {
    when: (c) => c.params[SERIES_Z] === HARD_Z,
    after: ['Qui i numeri da sommare sono piccoli, e le due somme vanno bene allo stesso modo.', 'Here the numbers to add are small, and the two sums do equally well.'],
  }),
  so(['Non se in mezzo si tolgono numeri enormi. Il computer tiene circa 16 cifre: quando due giganti si cancellano, quelle che restano sono quasi tutte sbagliate.', 'Not if huge numbers are taken away along the way. The computer keeps about 16 digits: when two giants cancel out, the ones that remain are almost all wrong.']),
);

// --- le formule brevi dei manuali

/** One in how many, from a share. */
const oneIn = (F, share) => F.num(Number((1 / share).toPrecision(2)));
const promise = (c) => valuesOf(c, 2)[0];
/** The places where one of the two formulas is furthest from the truth, the worst first. */
function worstPlaces(c) {
  const all = [0, 1].flatMap((i) => c.data.x.map((x, k) => ({ x, y: valuesOf(c, i)[k] })));
  const worst = Math.max(...all.map((p) => Math.abs(p.y)));
  return all.filter((p) => Math.abs(p.y) >= 0.98 * worst).sort((p, q) => Math.abs(q.y) - Math.abs(p.y));
}
const RARE = 1e9;
const TOO_COARSE = (c) => {
  const times = c.F.num(Number((promise(c) * RARE).toPrecision(1)));
  return [`Lo sbaglio può essere circa ${times} volte più grande del numero cercato: sarebbe come pesare una lettera su una bilancia per camion.`, `The error can be about ${times} times larger than the number sought: it would be like weighing a letter on a scale for lorries.`];
};
const shortcuts = guide(
  ['Una formula corta può bastare?', 'Can a short formula be enough?'],
  look(['Due formule brevi prese da un manuale, al posto del conto lungo. Sopra lo zero danno un po\' troppo, sotto un po\' troppo poco.', 'Two short formulas from a handbook, in place of the long calculation. Above zero they give a little too much, below a little too little.'], { x: ['il valore z', 'the value z'], y: HOW_WRONG }),
  light(['series:2', 'series:3'], (c) => [`Le righe tratteggiate sono la promessa del manuale: mai più di 1 parte su ${oneIn(c.F, promise(c))}.`, `The dashed lines are the promise of the handbook: never more than 1 part in ${oneIn(c.F, promise(c))}.`]),
  find(worstPlaces, {
    quiet: true,
    text: ['Dove una delle due arriva più vicina a una riga tratteggiata? Passateci sopra, o toccatela.', 'Where does one of them come closest to a dashed line? Move over it, or tap it.'],
    after: (c) => [`Qui sbaglia di 1 parte su ${oneIn(c.F, Math.abs(c.found.y))}. La promessa è mantenuta, ma per poco.`, `Here it is off by 1 part in ${oneIn(c.F, Math.abs(c.found.y))}. The promise is kept, but only just.`],
  }),
  pick(
    ['Andrebbero bene anche per un evento che capita 1 volta su un miliardo?', 'Would they also do for something that happens 1 time in a billion?'],
    [
      [['Sì, sbagliano pochissimo', 'Yes, they are hardly wrong at all'], false, TOO_COARSE],
      [['No, non si vedrebbe nemmeno', 'No, it would not even show'], true, TOO_COARSE],
    ],
  ),
  so((c) => [`Quasi sempre sì: ${c.F.int(digitsOf(promise(c)))} cifre giuste bastano per quasi tutto. Non per gli eventi rarissimi, quelli che contano per un allarme: lì lo sbaglio può superare la risposta.`, `Almost always yes: ${c.F.int(digitsOf(promise(c)))} right digits are enough for almost everything. Not for the rarest events, the ones that matter for an alarm: there the error can exceed the answer.`]),
);

// --- tutti i metodi insieme

const METHOD = Object.freeze(Object.fromEntries(hw.CDF_METHODS.map((key, i) => [key, i])));
const partOfMethod = (key) => `series:${METHOD[key]}`;
const worstOf = (c, key) => Math.max(...valuesOf(c, METHOD[key]));
/** The places where a method is at its worst, or nearly. */
const worstOfMethod = (key) => (c) => {
  const worst = worstOf(c, key);
  return c.data.x.map((x, i) => ({ x, y: valuesOf(c, METHOD[key])[i] })).filter((p) => p.y >= 0.5 * worst).sort((p, q) => q.y - p.y);
};
const methods = guide(
  ['Di quale metodo ci si può fidare sempre?', 'Which method can always be trusted?'],
  look(join(['Otto modi di calcolare la stessa area, e di quanto sbaglia ognuno per ogni valore. In basso, i più precisi.', 'Eight ways to work out the same area, and how wrong each one is for every value. At the bottom, the most precise.'], gridOf), { x: ['il valore z', 'the value z'], y: HOW_WRONG }),
  light(partOfMethod('trapezoid'), (c) => [`Il più semplice, quello dei trapezi: nel punto peggiore ha ${c.F.int(digitsOf(worstOf(c, 'trapezoid')))} cifre giuste. Per tante cose bastano.`, `The simplest one, the trapezoids: at its worst it has ${c.F.int(digitsOf(worstOf(c, 'trapezoid')))} right digits. For many things they are enough.`]),
  find(worstOfMethod('alternating'), {
    part: partOfMethod('alternating'),
    light: partOfMethod('alternating'),
    quiet: true,
    text: ['Questa è la serie che aggiunge e toglie. Dove sbaglia di più? Passateci sopra, o toccatela.', 'This is the series that adds and takes away. Where is it most wrong? Move over it, or tap it.'],
    after: (c) => [`Ai lati, lontano dal centro: lì le restano ${c.F.int(digitsOf(worstOf(c, 'alternating')))} cifre giuste, mentre in mezzo le ha quasi tutte.`, `At the sides, far from the centre: there it has ${c.F.int(digitsOf(worstOf(c, 'alternating')))} right digits left, while in the middle it has almost all of them.`],
  }),
  light(partOfMethod('ours'), (c) => [`Quello della pagina ne unisce due: al centro una somma senza sottrazioni, ai lati una frazione ripetuta tante volte. Ha ${c.F.int(digitsOf(worstOf(c, 'ours')))} cifre giuste ovunque.`, `The one of this page joins two: in the middle a sum with no subtractions, at the sides a fraction repeated many times. It has ${c.F.int(digitsOf(worstOf(c, 'ours')))} right digits everywhere.`]),
  so(['Di nessuno a occhi chiusi: ognuno va bene in una zona, e bisogna provarlo contro valori sicuri. I programmi veri ne usano più d\'uno, e scelgono in base al valore.', 'None of them blindly: each does well in one area, and has to be tested against values known for sure. Real programs use more than one, and choose by the value.']),
);

// --- Newton: il quantile trovato all'indietro

const ATTEMPTS = ['i tentativi', 'the attempts'];
/** The first attempt that is off by less than one part in a thousand: from there the error collapses. How far off it is, and the next one. */
const CLOSE = 1e-3;
const leap = (c) => {
  const i = firstWhere(c, 0, (v) => v / c.data.goal < CLOSE);
  return { k: c.data.x[i], now: valuesOf(c, 0)[i] / c.data.goal, next: valuesOf(c, 0)[i + 1] / c.data.goal };
};
const THE_LEAP = (c) => {
  const { now, next } = leap(c);
  const [there, times] = [partOf(c.F, next), large(c.F, now / next)];
  return [`Sbaglia di ${there[0]}: ${times[0]} volte di meno.`, `It is off by ${there[1]}: ${times[1]} times less.`];
};
const newton = guide(
  ['Quanti tentativi servono per trovare il numero giusto?', 'How many attempts does it take to find the right number?'],
  look((c) => join([`Si cerca la soglia che lascia sotto ${c.F.plain(100 * view.NEWTON_P)} casi su 100. Si fa un tentativo, si guarda di quanto si è sbagliato e si corregge.`, `The goal is the threshold with ${c.F.plain(100 * view.NEWTON_P)} cases out of 100 below it. One makes an attempt, looks at how wrong it is and corrects it.`], gridOf)(c), { x: ATTEMPTS, y: HOW_WRONG }),
  sketch('series:0', ['Continuatela voi: come va avanti, tentativo dopo tentativo?', 'Go on with it yourself: how does it go on, attempt after attempt?'], {
    given: 0.3,
    after: ['Prima scende piano, poi precipita.', 'It goes down slowly at first, then it plunges.'],
  }),
  pick(
    (c) => {
      const [it, en] = partOf(c.F, leap(c).now);
      return [`Al tentativo ${c.F.int(leap(c).k)} sbaglia di ${it}. E al prossimo?`, `At attempt ${c.F.int(leap(c).k)} it is off by ${en}. And at the next?`];
    },
    [
      [['Circa la metà', 'About half as much'], false, THE_LEAP],
      [['10 volte di meno', '10 times less'], false, THE_LEAP],
      [['Migliaia di volte di meno', 'Thousands of times less'], true, THE_LEAP],
    ],
  ),
  so((c) => [`Pochissimi: dopo ${c.F.int(c.data.x[firstWhere(c, 0, (v) => v < 1e-15)])} le cifre giuste sono tutte quelle del computer. Il metodo di Newton guarda quanto è ripida la curva per decidere di quanto correggere.`, `Very few: after ${c.F.int(c.data.x[firstWhere(c, 0, (v) => v < 1e-15)])} the right digits are all those of the computer. Newton's method looks at how steep the curve is to decide how much to correct.`]),
);

// --- le code e la soglia d'allarme

/** The first threshold where taking away from 1 gets more than half of the answer wrong. */
const lostAt = (c) => firstWhere(c, 0, (v) => v > 0.5);
const tails = guide(
  ['Una formula giusta può dare numeri sbagliati?', 'Can a right formula give wrong numbers?'],
  look(join(['Quanto è raro un valore lontanissimo dal centro della campana? Si calcola in due modi: ecco di quanto sbaglia ognuno.', 'How rare is a value very far from the centre of the bell? It is worked out in two ways: here is how wrong each one is.'], gridOf), { x: ['quanto è lontano', 'how far it is'], y: HOW_WRONG }),
  light('series:0', ['Il primo modo calcola tutti gli altri casi e li toglie da 1. Più il valore è raro, più sbaglia.', 'The first way works out all the other cases and takes them away from 1. The rarer the value, the more it is wrong.']),
  find((c) => ({ x: c.data.x[lostAt(c)], y: valuesOf(c, 0)[lostAt(c)] }), {
    part: 'series:0',
    light: 'series:0',
    quiet: true,
    text: ['Da dove in poi sbaglia di più della metà della risposta? Passateci sopra, o toccatelo.', 'From where on is it wrong by more than half of the answer? Move over it, or tap it.'],
    after: (c) => [`Da ${c.F.int(c.data.x[lostAt(c)])} in poi il numero cercato è così piccolo che, accanto a 1, il computer non lo vede quasi più.`, `From ${c.F.int(c.data.x[lostAt(c)])} on, the number sought is so small that, next to 1, the computer can hardly see it.`],
  }),
  light('series:1', (c) => [`Il secondo modo calcola subito la parte piccola, senza togliere niente: ha almeno ${c.F.int(digitsOf(Math.max(...valuesOf(c, 1))))} cifre giuste dappertutto.`, `The second way works out the small part directly, without taking anything away: it has at least ${c.F.int(digitsOf(Math.max(...valuesOf(c, 1))))} right digits everywhere.`]),
  so(['Sì. Il computer tiene circa 16 cifre: togliendo da 1 un numero quasi uguale a 1 spariscono proprio quelle che servivano. Sulla carta le due formule sono uguali, nel computer no.', 'Yes. The computer keeps about 16 digits: taking a number almost equal to 1 away from 1 wipes out just the ones that were needed. On paper the two formulas are equal, in the computer they are not.']),
);

const RATE = 'alarm-rate';
const ACCEPTED = Object.freeze({
  tenDay: ['10 falsi allarmi al giorno', '10 false alarms a day'],
  day: ['1 falso allarme al giorno', '1 false alarm a day'],
  week: ['1 falso allarme a settimana', '1 false alarm a week'],
  month: ['1 falso allarme al mese', '1 false alarm a month'],
});
const alarm = guide(
  ['Quando deve scattare un allarme?', 'When should an alarm go off?'],
  look((c) => join([`Ogni evento riceve un punteggio di stranezza, e al giorno ne passano ${c.F.int(c.data.events)}. La linea dice quanto spesso un evento normale supera ogni punteggio, per caso.`, `Every event gets a score of strangeness, and ${c.F.int(c.data.events)} go by every day. The line says how often a normal event exceeds each score, by chance.`], gridOf)(c), { x: ['il punteggio', 'the score'], y: HOW_OFTEN, light: 'series:0' }),
  light('series:2', (c) => [`La linea orizzontale è quanto si è disposti a sopportare: ${ACCEPTED[c.params[RATE]][0]}.`, `The horizontal line is how much one is willing to put up with: ${ACCEPTED[c.params[RATE]][1]}.`]),
  find((c) => ({ x: c.data.threshold, y: c.data.series[2].values[0] }), {
    light: ['series:0', 'series:2'],
    quiet: true,
    text: ['Dove le due linee si incrociano c\'è la soglia: passateci sopra, o toccatela.', 'Where the two lines cross, there is the threshold: move over it, or tap it.'],
    after: (c) => [`L'allarme scatta sopra ${c.F.num(c.data.threshold, 1)}. Con una soglia più bassa i falsi allarmi sarebbero di più.`, `The alarm goes off above ${c.F.num(c.data.threshold, 1)}. With a lower threshold there would be more false alarms.`],
  }),
  light('series:1', (c) => [`Ma se i valori estremi capitano più spesso di quanto dica la campana, come succede spesso nei dati veri, la stessa soglia dà ${c.F.num(Number(c.data.heavyPerDay.toPrecision(2)))} falsi allarmi al giorno.`, `But if extreme values come up more often than the bell says, as often happens with real data, the same threshold gives ${c.F.num(Number(c.data.heavyPerDay.toPrecision(2)))} false alarms a day.`]),
  move(RATE, (p) => p[RATE] === 'month', ['Siate più severi: trascinate la linea orizzontale in basso, fino a 1 falso allarme al mese.', 'Be stricter: drag the horizontal line down, to 1 false alarm a month.'], {
    when: (c) => c.params[RATE] !== 'month',
    handle: 'rate',
    after: (c) => [`La soglia sale solo a ${c.F.num(c.data.threshold, 1)}. Se però la campana non va bene per quei dati, i falsi allarmi restano ${c.F.num(Number(c.data.heavyPerDay.toPrecision(2)))} al giorno.`, `The threshold only rises to ${c.F.num(c.data.threshold, 1)}. But if the bell does not suit those data, there are still ${c.F.num(Number(c.data.heavyPerDay.toPrecision(2)))} false alarms a day.`],
  }),
  so(['Dove un evento normale non arriva quasi mai. Prima però bisogna sapere come sono fatti i dati: se i valori estremi non sono rari, la soglia della campana non protegge.', 'Where a normal event hardly ever gets. But first one must know what the data are like: if extreme values are not rare, the threshold of the bell does not protect.']),
);

// --- il modello contro i dati

const IN_A_ROW = (c) => [`${c.F.int(c.data.count)} numeri a caso, in fila dal più piccolo al più grande. La linea dice quanti ne sono già passati quando si arriva a ogni valore.`, `${c.F.int(c.data.count)} random numbers, lined up from the smallest to the largest. The line says how many have already gone by when each value is reached.`];
const ROW = { x: ['i valori', 'the values'], y: ['quanti sono già passati', 'how many have gone by'] };
const PREDICTED = ['La linea tratteggiata è quella che la campana prevede, calcolata con il metodo della pagina.', 'The dashed line is the one the bell predicts, worked out with the method of this page.'];
const farthest = (c) => c.data.test.D;
const AT_MOST = (c) => [`Nel punto peggiore la differenza è di ${c.F.hundred(farthest(c))} su 100.`, `At the worst point the difference is ${c.F.hundred(farthest(c))} out of 100.`];
/** How far apart the two lines are, to guess by eye. */
const byEye = pick(
  ['Quanto sono lontane le due linee, al massimo?', 'How far apart are the two lines, at most?'],
  [
    [['Meno di 2 su 100', 'Less than 2 out of 100'], (c) => farthest(c) < 0.02, AT_MOST],
    [['Fra 2 e 20 su 100', 'Between 2 and 20 out of 100'], (c) => farthest(c) >= 0.02 && farthest(c) < 0.2, AT_MOST],
    [['Più di 20 su 100', 'More than 20 out of 100'], (c) => farthest(c) >= 0.2, AT_MOST],
  ],
);
/** Whether the test that the section makes sees a difference that chance alone would seldom make. */
const refused = (c) => c.data.test.pValue < hw.SIGNIFICANCE;
const byLuck = (c) => [`Chi segue davvero la campana si allontana così tanto, o di più, ${c.F.often(c.data.test.pValue)}.`, `Numbers that really follow the bell stray this far, or further, ${c.F.often(c.data.test.pValue)}.`];
const normalData = guide(
  ['I numeri a caso del computer seguono la campana?', 'Do the computer\'s random numbers follow the bell?'],
  look(IN_A_ROW, ROW),
  light('series:1', PREDICTED),
  byEye,
  so((c) => join(refused(c) ? ['Di solito sì, ma non questa volta: può capitare.', 'Usually yes, but not this time: it can happen.'] : ['Sì: questa differenza la fa anche il caso da solo.', 'Yes: chance alone makes this difference, too.'], byLuck)(c)),
);

const EXTREME = hw.ALARM_K;
const moreOften = () => hw.heavySf(EXTREME) / hw.tailDirect(EXTREME);
const AT_THE_SIDES = (c) => [`I valori oltre ${c.F.int(EXTREME)} capitano ${c.F.fold(moreOften())} volte più del previsto, e sono proprio quelli che fanno scattare un allarme.`, `Values beyond ${c.F.int(EXTREME)} come up ${c.F.fold(moreOften())} times more often than predicted, and they are the very ones that set off an alarm.`];
/** Where the two lines are furthest apart, on either side of the centre. */
function gapsOf(c) {
  const off = valuesOf(c, 0).map((v, i) => Math.abs(v - valuesOf(c, 1)[i]));
  const worst = Math.max(...off);
  return c.data.x.map((x, i) => ({ x, y: valuesOf(c, 0)[i], off: off[i] })).filter((p) => p.off >= 0.9 * worst).sort((p, q) => q.off - p.off);
}
const heavyData = guide(
  ['E se i valori estremi capitano più spesso?', 'And if extreme values come up more often?'],
  look(join(IN_A_ROW, ['Questi non seguono la campana.', 'These do not follow the bell.']), ROW),
  light('series:1', PREDICTED),
  find(gapsOf, {
    quiet: true,
    text: ['Dove sono più lontane le due linee? Passateci sopra, o toccatele.', 'Where are the two lines furthest apart? Move over them, or tap them.'],
    after: (c) => [`Qui differiscono di ${c.F.hundred(c.found.off)} su 100.`, `Here they differ by ${c.F.hundred(c.found.off)} out of 100.`],
  }),
  pick(
    ['Dove questa differenza fa più danni?', 'Where does this difference do most harm?'],
    [
      [['In mezzo, dove ci sono più dati', 'In the middle, where most data are'], false, AT_THE_SIDES],
      [['Ai lati, nei valori estremi', 'At the sides, in the extreme values'], true, AT_THE_SIDES],
    ],
  ),
  so((c) => join(['La campana non va più bene: un allarme regolato su di lei scatterebbe di continuo.', 'The bell no longer fits: an alarm set with it would go off all the time.'], refused(c) ? ['Un test sui dati se ne accorge.', 'A test on the data can tell.'] : ['E con così pochi dati un test può non accorgersene.', 'And with so few data a test may not notice.'])(c)),
);

/** The guides by the name of their chart, 'section/figure'. */
const GUIDES = Object.freeze({
  'riemann/strips': strips,
  'lebesgue/layers': layers,
  'lebesgue/measures': measures,
  'lebesgue/rearranged': rearranged,
  'trySlices/strips': slices,
  'trySlices/layers': cake,
  'compare/errors': compare,
  'efficiency/cost': cost,
  'pathological/threads': threads,
  'traffic/day': day,
  'traffic/duration': duration,
  'montecarlo/hist': darts,
  'tryMc/path': path,
  'area/bell': bell,
  'tryArea/area': ruleArea,
  'convergence/errors': convergence,
  'series/errors': seriesErrors,
  'approximations/errors': shortcuts,
  'methods/errors': methods,
  'quantiles/newton': newton,
  'tails/errors': tails,
  'tryAlarm/tails': alarm,
  'data/normal': normalData,
  'data/heavy': heavyData,
});

return { GUIDES };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw5/texts.js
// I testi dell'Homework #5 in italiano e in inglese. Li usano sia la pagina
// del sito sia il programma scaricabile, cosi' le due versioni dicono le
// stesse cose con le stesse parole. Ogni numero arriva dagli argomenti (i
// risultati dei calcoli e delle simulazioni) o dalle costanti della
// libreria: nessuna frase contiene un risultato scritto a mano.
const { ALARM_K, CONFIDENCE, DARBOUX_SAMPLES, FORMULA_MAX, FORMULA_NAMES, FUNCTIONS, HANDFUL, HEAVY_DF, LEVEL_CELLS, LIMITS, SIGNIFICANCE, TRAFFIC, TRUNCATIONS, heavySf, tailDirect } = Homework5;
const { NEWTON_P, RULES_N, clock } = view$;

/** Number formatting of one language: decimal and thousands separators, the "not available" marker, the multiplication sign. */
function formatters(decimal, thousands, na, times) {
  const local = (s) => (decimal === '.' ? s : s.replace('.', decimal));
  const missing = (v) => v === null || v === undefined || Number.isNaN(v);
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  const sci = (v, digits = 1) => {
    if (missing(v)) return na;
    if (v === Infinity) return '∞';
    if (v === -Infinity) return '-∞';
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
    if (v === Infinity) return '∞';
    if (v === -Infinity) return '-∞';
    const [whole, part] = Math.abs(v).toFixed(digits).split('.');
    const negative = v < 0 && Math.abs(v) >= 0.5 * 10 ** -digits;
    return `${negative ? '-' : ''}${group(whole)}${part ? `${decimal}${part}` : ''}`;
  };
  // significant digits, for numbers of any size
  const sig = (v, digits = 6) => {
    if (missing(v)) return na;
    if (v === Infinity) return '∞';
    if (v === -Infinity) return '-∞';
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
    // a number as written in the code or in a field: 0.2 -> 0,2
    plain: (v) => (missing(v) ? na : local(String(v))),
    pval: (v) => (missing(v) ? na : v === 0 ? `< ${local('1e-300')}` : v < 0.001 ? sci(v) : local(v.toFixed(3))),
    pct: (v, digits = 1) => (missing(v) ? na : `${local((100 * v).toFixed(digits))}%`),
    // an error: 0, or a power of ten
    err: (v) => (missing(v) ? na : v === 0 ? '0' : !Number.isFinite(v) ? '∞' : sci(v)),
    sci,
    ms: (v) => (missing(v) ? na : v >= 1000 ? `${local((v / 1000).toFixed(2))} s` : `${Math.max(1, Math.round(v))} ms`),
    // a short duration: 0,4 µs, 12 µs, 3,1 ms
    dur: (v) => (missing(v) ? na : v < 0.01 ? `${local((v * 1000).toFixed(1))} µs` : v < 1 ? `${Math.round(v * 1000)} µs` : `${local(v.toFixed(1))} ms`),
    pow: (e) => `10^${e}`,
    // a number of events: 10^6 for a million
    events: (v) => `10^${Math.round(Math.log10(v))}`,
    // cents: 1,85 € or € 1.85
    euro: (cents) => (decimal === ',' ? `${local((cents / 100).toFixed(2))} €` : `€ ${(cents / 100).toFixed(2)}`),
  };
}

/**
 * The labels under the pointer list only what is on screen: `show` says
 * which parts of the chart the reader has not hidden (a missing key counts
 * as shown), and a label with nothing left to say is null.
 */
const on = (show, key) => !show || show[key] !== false;
const said = (head, items) => {
  const kept = items.filter(Boolean);
  return kept.length ? `${head}: ${kept.join(', ')}` : null;
};

/** A name inside a sentence: the first letter in lower case ("traffico di un giorno"). */
const inline = (name) => name.charAt(0).toLowerCase() + name.slice(1);

/** The value of a coin, as it is written on it: 1 c, 50 c, 1 €, 2 €. */
const coinLabel = (cents) => (cents >= 100 ? `${cents / 100} €` : `${cents} c`);

/** The notes of the course that the assignment links. */
const NOTES_URL = 'https://faculty.etsu.edu/gardnerr/4047/notes-Hogg-McKean-Craig/Hogg-McKean-Craig-3-4.pdf';

/**
 * The assignment as the professor wrote it, in English. The only changes:
 * the lists are laid out as lists, the long dashes of the two titles are
 * written as hyphens, and the line of dashes between the two exercises is
 * left out.
 */
const originalAssignment = () => [
  { type: 'title', text: 'HOMEWORK' },
  { type: 'title', text: 'Es 1 - Riemann and Lebesgue Integration' },
  { type: 'p', text: 'Choose a collection of interesting functions f1, f2, ... and compute their integrals numerically. Approximate the integrals using approaches inspired by both the Riemann definition (partitioning the domain into subintervals) and the Lebesgue definition (partitioning the range of function values into measurable subsets and considering their preimages in the domain).' },
  { type: 'p', text: 'Compare the two numerical approaches in terms of accuracy, convergence, and computational efficiency.' },
  { type: 'p', text: 'For functions that are Riemann-integrable, compare the numerical results and discuss whether the two approaches converge to the same value.' },
  { type: 'p', text: 'Include examples of functions for which the two approaches behave differently, if possible.' },
  { type: 'p', text: 'Examples:' },
  { type: 'list', items: ['f(x) = sin(x), x in [0, pi]', 'f(x) = x^2, x in [0, 1]', 'f(x) = 1 if x < 0.5, 3 if x >= 0.5, x in [0, 1]', 'f(x) = |x - 0.5|, x in [0, 1]', 'f(x) = 1 / sqrt(x), x in (0, 1]', 'f(x) = 1 if x < 0.5, 0 if x >= 0.5, x in [0, 1]', 'f(x) = sin(x) / x, x in [0, pi]'] },
  { type: 'p', text: '"Pathological" functions:' },
  { type: 'list', items: ['f(x) = 1 if x is rational, 0 if x is irrational, x in [0, 1] (Dirichlet function)', "f(x) = 1/q if x = p/q in lowest terms, 0 if x is irrational, x in [0, 1] (Thomae's function)", '...'] },
  { type: 'title', text: 'Es 2 - Numerical Computation of the Normal CDF' },
  { type: 'p', text: 'Develop an efficient numerical method to compute the cumulative distribution function (CDF) of the standard normal distribution.' },
  { type: 'p', text: "Implement the method and evaluate the CDF at several points, comparing the results with a trusted numerical reference found on the web. Investigate the numerical efficiency and accuracy of your implementation. Explain why the normal CDF cannot be expressed in terms of elementary functions, discussing the mathematical result behind this fact (Liouville's theorem)." },
  { type: 'p', text: 'Explain how the introduction of special functions, such as the error function (erf), provides an exact analytical representation of the CDF, and why numerical methods are still necessary for its practical computation.' },
  { type: 'p', text: 'Explore possible numerical approaches, such as numerical integration, series expansions, or approximations based on the error function.' },
  { type: 'link', text: NOTES_URL, href: NOTES_URL },
  { type: 'p', text: 'examples of approaches:' },
  { type: 'list', items: ["Numerical integration: using the trapezoidal rule or Simpson's rule.", 'Series expansion: using the power series expansion of the error function.', 'Error function (erf): using the mathematical relationship between the normal CDF and the error function.', '...'] },
];


// ---------------------------------------------------------------------------
// Le formule, scritte una volta: le parole cambiano con la lingua
// ---------------------------------------------------------------------------

const CDF_FORMULAS = [
  'F(x) = P(X ≤ x) = ∫_(-∞)^x 1/(σ√(2π)) e^(-(t - μ)²/(2σ²)) dt = Φ((x - μ)/σ)',
  'Φ(z) = ∫_(-∞)^z φ(t) dt,        φ(t) = e^(-t²/2)/√(2π)',
].join('\n');

const ruleFormulas = (w) =>
  [
    'h = (b - a)/n,   x_i = a + i h',
    `${w.left.padEnd(16)} h [f(x_0) + f(x_1) + ... + f(x_(n-1))]                       ${w.error} O(h)`,
    `${w.midpoint.padEnd(16)} h [f(x_(1/2)) + f(x_(3/2)) + ... + f(x_(n-1/2))]             ${w.error} O(h²)`,
    `${w.trapezoid.padEnd(16)} h [f(x_0)/2 + f(x_1) + ... + f(x_(n-1)) + f(x_n)/2]          ${w.error} O(h²)`,
    `${w.simpson.padEnd(16)} h/3 [f(x_0) + 4f(x_1) + 2f(x_2) + ... + 4f(x_(n-1)) + f(x_n)]   ${w.error} O(h⁴), n ${w.even}`,
    `${w.gauss.padEnd(16)} (b - a)/2 Σ w_i f((a + b)/2 + (b - a)/2 t_i)                ${w.exact}`,
  ].join('\n');

const strategyFormulas = (w) =>
  [
    `${w.symmetry.padEnd(14)} Φ(z) = 1/2 + ∫_0^z φ(t) dt                     (z ≥ 0;  z < 0: 1/2 - ∫_z^0 φ(t) dt)`,
    `${w.truncation.padEnd(14)} Φ(z) ≈ ∫_(-L)^z φ(t) dt                      (${w.leftOut} Φ(-L))`,
    `${w.substitution.padEnd(14)} t = z - (1 - u)/u,  dt = du/u²:  Φ(z) = ∫_0^1 φ(z - (1 - u)/u) du/u²`,
  ].join('\n');

const NEWTON_FORMULAS = [
  'Φ(z_p) = p,   Φ′(z) = φ(z)',
  'z_(k+1) = z_k - (Φ(z_k) - p)/φ(z_k)',
  'q = 1 - p:   w_(k+1) = w_k + (P(Z > w_k) - q)/φ(w_k),   z_p = w',
].join('\n');

const RIEMANN_FORMULAS = [
  'a = x_0 < x_1 < ... < x_n = b,   t_i ∈ [x_(i-1), x_i]',
  'S = Σ_(i=1)^n f(t_i) (x_i - x_(i-1))',
  'm_i = inf_[x_(i-1), x_i] f,   M_i = sup_[x_(i-1), x_i] f',
  'L = Σ m_i (x_i - x_(i-1))  ≤  S  ≤  U = Σ M_i (x_i - x_(i-1))',
].join('\n');

const lebesgueFormulas = (w) =>
  [
    `m = y_0 < y_1 < ... < y_K = M,   E_k = {x : f(x) ≥ y_k},   μ = ${w.measure}`,
    'L_K = m (b - a) + Σ_(k=1)^K (y_k - y_(k-1)) μ(E_k)',
    'U_K = m (b - a) + Σ_(k=1)^K (y_k - y_(k-1)) μ(E_(k-1)),      U_K - L_K = (M - m)(b - a)/K',
    `∫ f dμ = ∫_0^∞ μ{f > y} dy      (f ≥ 0: ${w.layer})`,
  ].join('\n');

const MC_FORMULAS = [
  '∫_a^b f(x) dx = (b - a) E[f(U)],   U ~ U(a, b)',
  'Î_N = (b - a)/N Σ_(i=1)^N f(U_i),   SE = (b - a) s_N/√N,   Î_N ± 1,96 SE',
].join('\n');

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const IT = formatters(',', '.', 'n/d', '×');

/** The line of numbers under a hypothesis test, whatever its kind. */
function testLineIt(t) {
  const F = IT;
  switch (t.kind) {
    case 'ks':
      return `D = ${F.num(t.D, 4)} su ${F.int(t.n)} valori (scarto massimo a x = ${F.num(t.at, 2)}), √n D corretto = ${F.num(t.statistic, 3)}, p = ${F.pval(t.pValue)}`;
    case 'proportion':
      return `${F.int(t.count)} su ${F.int(t.m)}, cioè ${F.pct(t.rate, 3)} contro ${F.pct(t.expected, 3)}, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'bias':
      return `media delle stime ${F.sig(t.mean, 7)} contro ${F.sig(t.expected, 7)} su ${F.int(t.m)} ripetizioni, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    default:
      return `p = ${F.pval(t.pValue)}`;
  }
}

/** How the reference integral of a table was obtained: exact, or one of the two estimates of referenceIntegral. */
const refIt = (ref) => (ref.exact ? 'esatto' : ref.method === 'composite' ? `di riferimento (Gauss composta, ± ${IT.err(ref.uncertainty)})` : 'secondo Simpson adattivo');

const ruleNamesIt = { left: 'Rettangoli', midpoint: 'Punti medi', trapezoid: 'Trapezi', simpson: 'Simpson', gauss: 'Gauss-Legendre' };
// i nomi dentro una frase: "con i trapezi", "con Simpson"
const ruleInlineIt = { left: 'i rettangoli', midpoint: 'i punti medi', trapezoid: 'i trapezi', simpson: 'Simpson', gauss: 'Gauss-Legendre' };
const functionNamesIt = { sine: 'sin x su [0, π]', square: 'x² su [0, 1]', jump: 'Gradino da 1 a 3', vee: '|x - 0,5|', unbounded: '1/√x', indicator: 'Gradino da 1 a 0', sinc: 'sin(x)/x su [0, π]', oscillating: 'sin(1/x)', traffic: 'Traffico di un giorno', custom: 'Scritta da voi', dirichlet: 'Dirichlet', thomae: 'Thomae' };
const methodNamesIt = { trapezoid: 'Trapezi, n = 64', simpson: 'Simpson, n = 64', gauss: 'Gauss-Legendre, 64 nodi', alternating: 'Serie degli appunti', positive: 'Serie a termini positivi', abramowitz: 'Abramowitz-Stegun 7.1.26', zelen: 'Zelen-Severo 26.2.17', ours: 'Metodo della pagina' };

const it = {
  fmt: IT,
  formulas: {
    cdf: CDF_FORMULAS,
    rules: ruleFormulas({ left: 'rettangoli', midpoint: 'punti medi', trapezoid: 'trapezi', simpson: 'Simpson', gauss: 'Gauss-Legendre', error: 'errore', even: 'pari', exact: 'esatta fino al grado 2n - 1' }),
    strategies: strategyFormulas({ symmetry: 'simmetria', truncation: 'troncamento', substitution: 'sostituzione', leftOut: 'resta fuori' }),
    newton: NEWTON_FORMULAS,
    riemann: RIEMANN_FORMULAS,
    lebesgue: lebesgueFormulas({ measure: 'lunghezza totale', layer: 'la torta a strati' }),
    montecarlo: MC_FORMULAS,
  },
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
    exercise1: 'Esercizio 1 - Integrale di Riemann e di Lebesgue',
    idea: '1.1 Due modi di contare',
    tryCoins: 'Prova: le monete di Lebesgue',
    functions: '1.2 Le funzioni',
    riemann: '1.3 Riemann: strisce verticali',
    lebesgue: '1.4 Lebesgue: fette orizzontali',
    trySlices: 'Prova: verticale o orizzontale',
    results: '1.5 I risultati, fianco a fianco',
    compare: '1.6 Precisione e convergenza',
    efficiency: '1.7 Quanto costano',
    pathological: '1.8 Dove le due strade si separano: Dirichlet e Thomae',
    traffic: '1.9 Il traffico di un server',
    montecarlo: '1.10 Monte Carlo, il Lebesgue dei dadi',
    tryMc: 'Prova: Monte Carlo dal vivo',
    exercise2: 'Esercizio 2 - La funzione di ripartizione della normale',
    liouville: '2.1 Perché non c’è una formula: Liouville',
    erf: '2.2 erf: una formula esatta che va comunque calcolata',
    area: '2.3 La CDF è un’area',
    tryArea: 'Prova: l’area sotto la campana',
    rules: '2.4 Cinque modi di sommare fette',
    infinity: '2.5 Il problema di -∞',
    convergence: '2.6 Quanti punti servono',
    series: '2.7 Le serie: quella degli appunti e quella a termini positivi',
    approximations: '2.8 Le approssimazioni costruite su erf',
    ours: '2.9 Un metodo efficiente',
    reference: '2.10 Il confronto con un riferimento dal web',
    methods: '2.11 Precisione e velocità di ogni metodo',
    table: '2.12 La tavola della normale, ricostruita',
    quantiles: '2.13 All’indietro: i quantili',
    tails: '2.14 Le code lontane e le soglie d’allarme',
    tryAlarm: 'Prova: la soglia d’allarme',
    data: '2.15 Il modello alla prova dei dati',
    checks: '3. Verifiche',
    tests: '4. I test d’ipotesi',
    history: '5. Il contesto storico',
    conclusion: '6. Conclusioni',
  },
  assignment: {
    intro: [
      'La consegna ha due esercizi. Il primo chiede di scegliere una collezione di funzioni interessanti e di integrarle numericamente con due approcci ispirati alle due definizioni: quella di Riemann, che divide il dominio in intervalli, e quella di Lebesgue, che divide l’insieme dei valori e ne misura le controimmagini; poi di confrontarli per precisione, convergenza e costo, di discutere se arrivano allo stesso valore e di mostrare dove si comportano diversamente. Il secondo chiede un metodo efficiente per la funzione di ripartizione della normale standard, da confrontare con un riferimento affidabile trovato sul web, insieme alle ragioni per cui non ha una formula elementare (il teorema di Liouville) e al ruolo della funzione degli errori erf.',
      'La pagina procede per esempi, con ogni numero calcolato qui. L’Esercizio 1 integra le nove funzioni della consegna e due della pagina e ne mette i risultati fianco a fianco (1.5), misura come convergono (1.6) e quanto costano (1.7), e calcola Dirichlet e Thomae con le frazioni esatte (1.8). L’Esercizio 2 parte da Liouville e da erf (2.1, 2.2), prova l’integrazione numerica, le serie e le approssimazioni dei manuali (2.3 - 2.8), ne ricava un metodo efficiente (2.9), lo confronta con la tavola del NIST e con mpmath (2.10) e misura precisione e velocità di tutti i metodi (2.11). I grafici si muovono: si ingrandiscono (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera), quelli che seguono n, i passi o i termini si disegnano punto per punto, e nei riquadri dell’area e della soglia d’allarme il punto x e la frequenza accettata si trascinano sul grafico.',
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Com’è stato assegnato, in inglese: gli elenchi sono impaginati come elenchi, i trattini lunghi dei due titoli sono scritti come trattini corti e la riga di trattini fra i due esercizi è tolta.',
  },
  exercise2: {
    intro: [
      'X ~ N(μ, σ²) ha densità a campana e funzione di ripartizione F(x) = P(X ≤ x), l’area sotto la campana a sinistra di x. Ogni N(μ, σ²) si riporta alla normale standard con z = (x - μ)/σ, quindi basta saper calcolare Φ. Quell’area non ha una formula elementare (2.1), e la funzione erf la scrive in modo esatto senza calcolarla (2.2). Per calcolarla la pagina prova le tre famiglie di metodi della consegna, l’integrazione numerica (2.3 - 2.6), le serie (2.7) e le approssimazioni costruite su erf (2.8), ne ricava un metodo efficiente (2.9), lo confronta con un riferimento trovato sul web (2.10) e misura precisione e velocità di tutti (2.11). Le ultime sezioni la mettono al lavoro: la tavola, i quantili, le soglie d’allarme, un test contro dati simulati.',
    ],
  },
  area: {
    intro: [
      'Il grafico è la densità della normale standard e l’area colorata è Φ(1,96) = 0,975: la probabilità che una normale stia sotto 1,96 deviazioni standard dalla media, il numero dietro a ogni intervallo di confidenza al 95%. Integrare numericamente vuol dire sostituire quell’area con pezzi di cui si sa calcolare l’area: rettangoli, trapezi, archi di parabola.',
    ],
    chartTitle: 'La densità della normale standard e Φ(1,96) = 0,975, l’area colorata',
  },
  tryArea: {
    intro: [
      'Scegliete μ, σ e il punto x, la regola e il numero di pezzi n. Con la simmetria i pezzi coprono [μ, x] e la metà a sinistra di μ vale 1/2 senza calcoli; con il troncamento coprono [μ - 4σ, x], e quello che sta a sinistra di μ - 4σ (3,2 × 10^-5) resta fuori. Passate sopra un pezzo per vederne l’area. Provate Simpson con n = 2, poi Gauss con 2 nodi: con gli stessi due valori della funzione, Gauss sbaglia molto meno. Il punto x si sposta anche trascinando la sua linea sul grafico.',
    ],
    muLabel: 'μ',
    sigmaLabel: 'σ',
    zLabel: (x, z) => `x = ${IT.num(x, 2)}  (z = ${IT.num(z, 2)})`,
    handleLabel: (x) => `x = ${IT.num(x, 2)}`,
    ruleLabel: 'Regola',
    nLabel: (n, rule) => (rule === 'gauss' ? `n = ${n} nodi` : `n = ${n} pezzi`),
    strategyLabel: '-∞',
    strategies: { symmetry: 'Simmetria', truncation: 'Troncamento a -4σ' },
    result: (st, rule) => {
      const F = IT;
      const how = st.base ? `1/2 ${st.sign > 0 ? '+' : '-'} ${F.num(st.sum, 8)}` : F.num(st.sum, 8);
      return `F(${F.num(st.x, 2)}) ≈ ${how} = ${F.num(st.value, 8)} con ${ruleInlineIt[rule]} e n = ${st.n} (${st.evaluations} valori della densità). Valore esatto ${F.num(st.exact, 8)}, errore ${F.err(st.error)}.`;
    },
    chartTitle: (st, rule) => `F(${IT.num(st.x, 2)}) con ${ruleInlineIt[rule]}, n = ${st.n}`,
  },
  rules: {
    intro: [
      'Cinque regole, dalla più ingenua alla più furba. Le prime quattro usano punti equidistanti: i rettangoli prendono il valore all’estremo sinistro di ogni pezzo, i punti medi quello al centro, i trapezi uniscono i due estremi con un segmento, Simpson tre punti con un arco di parabola. Gauss-Legendre sceglie invece dove valutare la funzione: n nodi e n pesi calcolati perché la regola sia esatta per ogni polinomio di grado fino a 2n - 1.',
    ],
    formulasTitle: 'Le cinque regole su [a, b]',
    tableTitle: (n) => `Φ(1,96) con n = ${n}: valore, errore e valori della densità usati`,
    cols: { rule: 'Regola', n: 'n', evaluations: 'Valori di φ', value: 'Φ(1,96) calcolata', error: 'Errore' },
    gaussTitle: 'Gauss-Legendre con 5 nodi su [-1, 1]: le radici del polinomio di Legendre P_5 e i loro pesi',
    gaussCols: { i: 'i', node: 'Nodo t_i', weight: 'Peso w_i' },
    after: (rows) => {
      const F = IT;
      const g = rows.find((r) => r.rule === 'gauss');
      const s = rows.find((r) => r.rule === 'simpson');
      const l = rows.find((r) => r.rule === 'left');
      return [`Con ${RULES_N} pezzi i rettangoli sbagliano di ${F.err(l.error)}, Simpson di ${F.err(s.error)}, Gauss con ${g.n} nodi ${g.error === 0 ? 'non sbaglia nessuna cifra: il risultato coincide con il riferimento fino all’ultima' : `di ${F.err(g.error)}`}. Non è magia: φ è una funzione liscissima, e Gauss sfrutta tutta la sua regolarità. Nel grafico di Gauss ogni nodo sta dentro un rettangolo largo quanto il suo peso: anche Gauss è una somma di Riemann, con strisce e punti scelti bene.`];
    },
  },
  infinity: {
    intro: [
      'Il limite inferiore di Φ è -∞, e nessuna regola integra su un intervallo infinito. Tre modi per aggirarlo. La simmetria: φ è pari e l’area totale è 1, quindi la metà sinistra vale 1/2 esatto e resta da integrare solo [0, z]. Il troncamento: ci si ferma a -L e si accetta di perdere Φ(-L). La sostituzione: un cambio di variabile porta (-∞, z] su (0, 1], e l’integranda va a zero all’estremo.',
    ],
    formulasTitle: 'Tre modi di evitare -∞',
    chooseLabel: 'Regola',
    tableTitle: (rule, n) => `Errore su Φ(z) con ${rule === 'gauss' ? `Gauss-Legendre, ${n} nodi` : `Simpson, n = ${n}`}`,
    cols: { z: 'z', reference: 'Φ(z)', symmetry: 'Simmetria', trunc4: `Troncamento a -${TRUNCATIONS[0]}`, trunc8: `Troncamento a -${TRUNCATIONS[1]}`, substitution: 'Sostituzione' },
    after: (f) => {
      const F = IT;
      return [
        `Con ${f.n} nodi di Gauss la simmetria sbaglia al massimo di ${F.err(f.gauss[0])}: integra sull’intervallo più corto e la metà sinistra la conosce esatta. Il troncamento a -${TRUNCATIONS[0]} non scende mai sotto ${F.err(f.leftOut4)}, l’area che lascia fuori, qualunque regola si usi; a -${TRUNCATIONS[1]} quell’area è ${F.err(f.leftOut8)}, ma l’intervallo è lungo e servono più punti (errore fino a ${F.err(f.gauss[2])}). La sostituzione non perde niente per strada, ma comprime la campana vicino a u = 1 e con pochi punti fa peggio (fino a ${F.err(f.gauss[3])}).`,
        'La lezione pratica: prima di aumentare i punti conviene sfruttare quello che si sa della funzione. Qui una sola osservazione, la simmetria, vale più di mille punti in più.',
      ];
    },
  },
  convergence: {
    intro: [
      'Quanti punti servono? Il grafico misura l’errore su Φ(1,96) raddoppiando n, su scale logaritmiche: ogni regola diventa una retta, con pendenza pari al suo ordine. I rettangoli dimezzano l’errore quando si raddoppiano i punti, punti medi e trapezi lo dividono per 4, Simpson per 16; Gauss-Legendre scende ancora più in fretta, finché incontra il pavimento degli arrotondamenti dei numeri a 64 bit, intorno a 10^-16.',
    ],
    chartTitle: (z) => `Errore su Φ(${IT.num(z, 2)}) al crescere di n (scale logaritmiche)`,
    tableTitle: 'Errore per n raddoppiato',
    cols: { n: 'n' },
    after: (f) => {
      const F = IT;
      const order = (r) => F.num(f.orders[r], 2);
      return [
        `Gli ordini misurati sulle rette sono ${order('left')} per i rettangoli, ${order('midpoint')} per i punti medi, ${order('trapezoid')} per i trapezi e ${order('simpson')} per Simpson, come dice la teoria (1, 2, 2, 4). Per avere dieci decimali giusti Simpson usa ${F.int(f.enough.simpson)} valori di φ e Gauss ${F.int(f.enough.gauss)}; i rettangoli non ci arrivano nemmeno con 16.384 (errore ${F.err(f.left16384)}), i punti medi neppure (${F.err(f.midpoint16384)}).`,
        'Due avvertenze pratiche. Oltre il pavimento più punti non aiutano: l’errore risale, perché si sommano più arrotondamenti. E l’ordine vale per funzioni lisce: con un salto o un angolo anche Simpson torna al primo ordine, come si vede nell’Esercizio 1.',
      ];
    },
  },
  table: {
    intro: [
      'In fondo a ogni libro di statistica c’è la tavola di Φ(z): righe per la prima cifra decimale di z, colonne per la seconda. Qui la ricostruiamo: Φ(0) = 1/2, poi un arco di parabola di Simpson per ogni passo di 0,01, sommato al precedente. Due valori di φ per cella. Passate sopra le celle evidenziate: sono gli z dei quantili più usati.',
    ],
    title: (zt) => `Φ(z) per z = riga + colonna, ${IT.int(zt.evaluations)} valori di φ in tutto`,
    after: (zt) => {
      const cell = (z) => zt.table[Math.floor(Math.round(z * 100) / 10)].cells[Math.round(z * 100) % 10].value;
      return [`La cella peggiore sbaglia di ${IT.err(zt.maxError)} (a z = ${IT.num(zt.at, 2)}): ben sotto la mezza unità della quarta cifra, l’ultima che la tavola stampa. Il valore ${IT.num(cell(1.96), 4)} nella riga 1,9 e colonna ,06 è l’1,96 degli intervalli al 95%; 0,95 cade fra ${IT.num(cell(1.64), 4)} (1,64) e ${IT.num(cell(1.65), 4)} (1,65), ed è da lì che viene 1,645.`];
    },
  },
  quantiles: {
    intro: [
      'La tavola si usa anche all’indietro: dato p, trovare z_p con Φ(z_p) = p. È un’equazione, e il metodo di Newton la risolve usando la derivata di Φ, che è φ, nota esattamente: ogni passo corregge z dell’errore diviso la pendenza. Per non perdere cifre nella coda conviene lavorare sulla probabilità più piccola, q = 1 - p, integrata direttamente.',
    ],
    formulasTitle: 'Il metodo di Newton per il quantile',
    tableTitle: 'I quantili della normale, trovati all’indietro',
    cols: { p: 'p', z: 'z_p con Newton', steps: 'Passi', reference: 'Riferimento', difference: 'Differenza' },
    newtonTitle: (p) => `Newton passo per passo per p = ${IT.plain(p)}, partendo da z = 0`,
    newtonCols: { k: 'Passo', z: 'z_k', F: 'Φ(z_k)', dz: 'Correzione', error: 'Errore' },
    chartTitle: 'Errore di z_k dopo ogni passo (scala logaritmica)',
    after: (rows) => {
      const last = rows.find((r) => r.p === NEWTON_P);
      return [`z_0,975 = ${IT.num(last.z, 12)} è l’1,96 dell’Homework #4: lo moltiplicavamo per l’errore standard per avere gli intervalli al 95%. Nei primi passi Newton avanza lento, perché la campana si appiattisce; vicino alla radice ogni passo raddoppia le cifre giuste, come mostra la retta sempre più ripida del grafico.`];
    },
  },
  tails: {
    intro: [
      'Lontano nella coda le probabilità diventano minuscole, e il modo di calcolarle conta. Viene naturale calcolare P(Z > k) come 1 - Φ(k), ma Φ(k) è vicinissimo a 1 e la sottrazione cancella le cifre: è la stessa cancellazione della formula da manuale della varianza nell’Homework #4. Integrando direttamente la coda, Φ(-k) con la sostituzione, non si sottrae niente.',
    ],
    tableTitle: 'P(Z > k) nei due modi, con l’errore relativo',
    cols: { k: 'k', reference: 'P(Z > k)', subtraction: '1 - Φ(k)', subtractionError: 'Errore', direct: 'Diretta', directError: 'Errore' },
    chartTitle: 'Errore relativo dei due modi al crescere di k (scala logaritmica)',
    legend: ['1 - Φ(k)', 'coda integrata direttamente'],
    after: (f) => {
      const F = IT;
      return [`La sottrazione perde la sesta cifra da k = ${f.micro} e da k = ${f.total} sbaglia di più del 50%: a k = 8 dà ${F.sci(f.at8.subtraction)} invece di ${F.sci(f.at8.reference)}, a k = 9 ${F.sci(f.at9.subtraction)} invece di ${F.sci(f.at9.reference)}. La coda diretta non sbaglia mai più di ${F.err(f.worstDirect)} in relativo.`];
    },
    alarmIntro: [
      'A cosa serve una coda così lontana? A un sistema che segnala anomalie: un IDS che allarma quando il numero di richieste al minuto, i byte di una sessione o il tempo di risposta di un login superano la media di k deviazioni standard. Se i dati sono normali, la frazione di eventi legittimi segnalati per errore è proprio P(Z > k), e con un milione di eventi al giorno anche 10^-6 vuol dire un falso allarme al giorno.',
    ],
    alarmTitle: 'Soglie a k deviazioni standard, con un milione di eventi al giorno',
    alarmCols: { k: 'k', normal: 'Falsi allarmi, dati normali', normalPerDay: 'Al giorno', heavy: `Code pesanti (t di Student, ${HEAVY_DF} g.d.l.)`, heavyPerDay: 'Al giorno', ratio: 'Rapporto' },
    alarmAfter: (rows) => {
      const r3 = rows.find((r) => r.k === 3);
      const r5 = rows.find((r) => r.k === 5);
      return [`Il guaio è che la soglia giusta dipende dalla coda, e le code dei dati veri raramente sono normali. Con dati a code pesanti (una t di Student con ${HEAVY_DF} gradi di libertà, riscalata per avere la stessa media e la stessa varianza) la regola dei tre sigma segnala ${IT.num(r3.ratio, 1)} volte più eventi del previsto, e a 5 sigma ${IT.int(r5.ratio)} volte: la soglia d’allarme calcolata sulla normale sommerge chi la usa di falsi allarmi. La sezione 1.8 mostra come accorgersene dai dati.`];
    },
  },
  tryAlarm: {
    intro: [
      'Dite quanti eventi passano al giorno e quanti falsi allarmi siete disposti a sopportare: la pagina trova la soglia k con il metodo di Newton sulla coda integrata direttamente, e mostra cosa succederebbe con le stesse soglie se i dati avessero code pesanti. La frequenza accettata si sceglie anche trascinando la sua linea sul grafico.',
    ],
    eventsLabel: 'Eventi al giorno',
    rateLabel: 'Falsi allarmi accettati',
    rates: { tenDay: '10 al giorno', day: '1 al giorno', week: '1 a settimana', month: '1 al mese' },
    result: (st) => {
      const F = IT;
      return `Con ${F.events(st.events)} eventi al giorno, P(Z > k) deve valere ${F.sci(st.target)}: la soglia è k = ${F.num(st.k, 4)} deviazioni standard (${st.steps} passi di Newton). Se i dati hanno code pesanti, la stessa soglia dà ${F.num(st.heavyPerDay, 1)} falsi allarmi al giorno invece di ${F.sig(st.perDay, 3)}.`;
    },
    chartTitle: 'P(Z > k) per la normale e per i dati a code pesanti, con la frequenza accettata tratteggiata, da trascinare (scala logaritmica)',
    legend: ['dati normali', `code pesanti, t con ${HEAVY_DF} g.d.l.`, 'frequenza accettata'],
  },
  data: {
    intro: [
      'Una CDF calcolata si può mettere alla prova contro dei dati. Qui i dati sono simulati con il metodo di Box e Muller, che trasforma coppie di numeri uniformi in coppie di normali indipendenti; il test di Kolmogorov e Smirnov misura lo scarto massimo D fra la funzione di ripartizione empirica dei dati e la nostra Φ numerica. Lo stesso test, sui dati a code pesanti della sezione 1.7, deve accorgersi che non sono normali: è il controllo da fare prima di fidarsi di una soglia.',
    ],
    fieldsIntro: 'Il seme e il numero di valori simulati; gli stessi semi alimentano anche Monte Carlo nella sezione 1.10.',
    seedLabel: 'Seme',
    seedHint: `da 0 a ${IT.int(LIMITS.seed[1])}`,
    sampleLabel: 'Valori simulati n',
    sampleHint: `da ${IT.int(LIMITS.sample[0])} a ${IT.int(LIMITS.sample[1])}`,
    randomSeed: 'Seme a caso',
    restore: 'Valori della pagina',
    stale: 'Un campo non è valido: i risultati restano quelli degli ultimi valori validi.',
    pending: 'Nuova simulazione in corso...',
    badgeTask: 'Valori della pagina: seme 2026, 10.000 valori, Monte Carlo con 1.000 punti e 1.000 ripetizioni.',
    badgeCustom: (p) => `Valori vostri: seme ${p.seed}, ${IT.int(p.sample)} valori, Monte Carlo con ${IT.int(p.points)} punti e ${IT.int(p.reps)} ripetizioni.`,
    run: (s) => `${IT.int(s.draws)} valori generati e ${IT.ms(s.simMs)} di calcolo, nel worker del browser.`,
    errors: {
      empty: 'Il campo è vuoto.',
      notInteger: 'Serve un numero intero, senza segni né decimali.',
      range: (min, max) => `Serve un numero fra ${IT.int(min)} e ${IT.int(max)}.`,
    },
    normalTitle: (n) => `Box-Muller: funzione di ripartizione empirica di ${IT.int(n)} valori contro Φ numerica`,
    heavyTitle: (n) => `Code pesanti: funzione di ripartizione empirica di ${IT.int(n)} valori contro Φ numerica`,
    legend: ['empirica', 'Φ numerica'],
    after: (s) => {
      const F = IT;
      return [
        `Sui dati di Box-Muller lo scarto massimo è D = ${F.num(s.normal.ks.D, 4)} (p = ${F.pval(s.normal.ks.pValue)}), e sopra 3 deviazioni standard cade il ${F.pct(s.normal.tail.rate, 3)} dei valori contro il ${F.pct(s.normal.tail.expected, 3)} teorico. Sui dati a code pesanti D = ${F.num(s.heavy.ks.D, 4)} (p = ${F.pval(s.heavy.ks.pValue)}), e sopra 3 deviazioni standard ne cade il ${F.pct(s.heavy.tail.rate, 3)}: ${F.num(s.heavy.tail.rate / s.heavy.tail.expected, 1)} volte il teorico, proprio i falsi allarmi in più della sezione 1.7.`,
        'Si noti dove la funzione empirica si stacca dalla normale: al centro, non solo nelle code. Una t riscalata ha la stessa varianza della normale ma è più stretta in mezzo e più larga ai lati, e il test lo vede guardando tutta la curva.',
      ];
    },
  },
  checks: {
    intro: 'Ogni regola e ogni costante della pagina è controllata contro un riferimento indipendente: i nodi di Gauss contro la loro formula chiusa e NumPy, le regole contro polinomi che devono integrare esattamente, Φ, le code e i quantili contro mpmath a 40 cifre, gli integrali esatti dell’Esercizio 1 contro mpmath, la t di Student e la legge di Kolmogorov contro SciPy, i generatori contro il codice C di riferimento e contro un’implementazione Python scritta a parte. Il riferimento di Φ usato nelle tabelle (la funzione gamma incompleta) non usa nessuna regola di quadratura: una regola controllata con sé stessa non dimostrerebbe niente. Le serie, le formule dei manuali e il metodo della pagina sono controllati contro mpmath, e la tavola del NIST cella per cella.',
    summary: (ok, total) => `${ok} controlli su ${total} superati.`,
    details: (n) => `Tutti i ${n} controlli`,
    groups: { quadrature: 'Le regole', normal: 'La normale', cdf: 'I metodi per Φ', integrals: 'Gli integrali', generator: 'I generatori' },
    cols: { check: 'Controllo', expected: 'Atteso', result: 'Esito' },
    ok: 'superato',
    failed: 'fallito',
  },
  exercise1: {
    intro: [
      'Un integrale si può approssimare in due modi. Riemann divide il dominio in strisce e somma le aree dei rettangoli; Lebesgue divide l’insieme dei valori in livelli e somma, livello per livello, la misura dell’insieme dove la funzione sta sopra, cioè della sua controimmagine. Sulle funzioni integrabili secondo Riemann le due strade portano allo stesso numero (1.5), con velocità (1.6) e costi (1.7) diversi; sulle funzioni patologiche si separano (1.8). Le sezioni 1.9 e 1.10 mostrano dove l’idea di Lebesgue serve davvero: il tempo passato sopra una soglia, e Monte Carlo.',
    ],
  },
  idea: {
    intro: [
      'Lebesgue spiegava la differenza con le monete. Dovete pagare un debito con le monete che avete in tasca. Potete tirarle fuori una alla volta e sommarle nell’ordine in cui escono: è Riemann, che percorre l’asse x da sinistra a destra. Oppure potete prima dividerle per valore, contare quante sono di ogni tipo e moltiplicare: è Lebesgue, che raggruppa i punti per valore della funzione. Il totale è lo stesso; il secondo modo però non si preoccupa dell’ordine, e per questo funziona anche quando l’ordine è un caos.',
    ],
  },
  tryCoins: {
    intro: [
      `Una manciata di ${HANDFUL} monete. Sopra, nell’ordine in cui escono dalla tasca, con la somma che cresce moneta dopo moneta (Riemann). Sotto, le stesse monete divise per valore: quante ce ne sono di ogni tipo, per il loro valore (Lebesgue). Le somme sono in centesimi interi, quindi nessun arrotondamento può nascondere una differenza.`,
    ],
    orderTitle: 'Riemann: nell’ordine in cui escono',
    groupTitle: 'Lebesgue: raggruppate per valore',
    running: (total) => `Somma progressiva: ${IT.euro(total)}`,
    groupLine: (g) => `${g.count} × ${coinLabel(g.value)} = ${IT.euro(g.subtotal)}`,
    total: (h) => `Riemann ${IT.euro(h.total)}, Lebesgue ${IT.euro(h.byGroups)}: ${h.total === h.byGroups ? 'uguali' : 'diversi'}.`,
    another: 'Un’altra manciata',
    coinLabel,
  },
  functions: {
    intro: [
      'Le sette funzioni della consegna, più due della pagina. sin x e x² sono lisce; i due gradini sono funzioni semplici, il mattone di Lebesgue; |x - 0,5| è continua ma ha un angolo; 1/√x è infinita in 0 ma ha area finita; sin(x)/x è liscia, una volta fissato il suo valore 1 in 0. Le due della pagina: sin(1/x), che oscilla infinite volte vicino a 0 restando limitata, e il traffico di un server in un giorno, con un attacco. Le due funzioni patologiche della consegna, Dirichlet e Thomae, hanno la loro sezione (1.8): nessun numero memorizzato in un computer è irrazionale, quindi vanno calcolate con le frazioni esatte. In fondo, una funzione che scrivete voi.',
    ],
    tableTitle: 'Le funzioni e i loro integrali esatti',
    cols: { name: 'Funzione', interval: 'Intervallo', formula: 'f(x)', integral: 'Integrale esatto', feature: 'Che cosa mostra' },
    features: {
      sine: 'Liscia: entrambi i metodi funzionano',
      square: 'Liscia e monotona, piatta in 0',
      jump: 'Semplice: Lebesgue inferiore è esatto',
      vee: 'Continua, con un angolo',
      unbounded: 'Illimitata, con area finita',
      indicator: 'L’indicatrice di un insieme',
      sinc: 'Liscia; la primitiva Si non è elementare',
      oscillating: 'Infinite oscillazioni vicino a 0',
      traffic: 'Dati di un giorno, con un attacco',
    },
    chooseLabel: 'Funzione',
    customTitle: 'La vostra funzione',
    formulaLabel: 'f(x) =',
    formulaHint: `Numeri, x, ${FORMULA_NAMES.constants.join(', ')}, + - * / ^, parentesi, |...| per il valore assoluto, e ${FORMULA_NAMES.functions.join(', ')}. Al massimo ${FORMULA_MAX} caratteri; 2x vale 2*x.`,
    aLabel: 'da a =',
    bLabel: 'a b =',
    restore: 'Ripristina',
    errors: {
      empty: 'Scrivete una formula.',
      tooLong: `Al massimo ${FORMULA_MAX} caratteri.`,
      character: (e) => `Carattere non ammesso "${e.text}" in posizione ${e.at + 1}.`,
      unknown: (e) => `Nome sconosciuto "${e.text}" in posizione ${e.at + 1}.`,
      call: (e) => `${e.text} vuole le parentesi: ${e.text}(x).`,
      parens: () => 'Parentesi non bilanciate.',
      bars: () => 'Barre del valore assoluto non bilanciate.',
      syntax: (e) => `Formula incompleta o simbolo inatteso in posizione ${e.at + 1}.`,
      end: () => 'La formula finisce troppo presto.',
      deep: () => 'Troppe parentesi annidate.',
      notDefined: (e) => `La funzione non è definita su ${IT.pct(e.share, 0)} dei punti dell’intervallo.`,
      range: () => 'Estremi non validi: servono due numeri fra -1.000.000 e 1.000.000.',
      order: () => 'Serve a < b.',
    },
    stale: 'Formula non valida: le sezioni mostrano l’ultima funzione valida.',
    customNote: (c) => [c.undefinedPoints ? `In ${c.undefinedPoints} punti su 2.001 la formula non è definita: lì vale 0, che non cambia l’integrale finché sono punti isolati.` : null, c.infinite ? `In ${c.infinite} punti è infinita: Riemann lo segnala, Lebesgue la taglia a 1.000.` : null].filter(Boolean).join(' '),
  },
  functionNames: functionNamesIt,
  methodNames: methodNamesIt,
  riemann: {
    intro: [
      'Riemann divide [a, b] in n strisce e in ogni striscia prende il valore della funzione in un punto: l’estremo sinistro, il destro, il centro. La funzione è integrabile secondo Riemann se, stringendo le strisce, ogni scelta dei punti porta allo stesso numero; il test di Darboux lo verifica con la somma inferiore (il valore più basso di ogni striscia) e quella superiore (il più alto), che devono avvicinarsi.',
    ],
    formulasTitle: 'Somme di Riemann e di Darboux',
    kindLabel: 'Altezza della striscia',
    kinds: { left: 'Sinistra', right: 'Destra', midpoint: 'Centro', lower: 'Minimo', upper: 'Massimo' },
    chartTitle: (name, n, kind) => `${name}: ${n} strisce, altezza al ${{ left: 'estremo sinistro', right: 'estremo destro', midpoint: 'centro', lower: 'minimo', upper: 'massimo' }[kind]}`,
    tableTitle: (ref) => `Somme di Riemann (integrale ${refIt(ref)} ${IT.sig(ref.value, 10)})`,
    cols: { n: 'n', left: 'Sinistra', right: 'Destra', midpoint: 'Centro', lower: 'Inferiore', upper: 'Superiore', gap: 'Sup. - inf.' },
    note: `Minimo e massimo di ogni striscia sono stimati su ${DARBOUX_SAMPLES + 1} punti della striscia: esatti per i tratti monotoni, vicini per quelli lisci.`,
    after: (rows, key) => {
      const last = rows[rows.length - 1];
      if (!Number.isFinite(last.gap)) return ['Qui la somma superiore è infinita per ogni n: la prima striscia contiene lo 0, dove la funzione vale infinito. In senso proprio la funzione non è integrabile secondo Riemann, e il suo integrale esiste solo come limite (integrale improprio): le somme al centro si avvicinano a 2, ma lentamente.'];
      if (key === 'jump' || key === 'indicator') return [`Con n = ${IT.int(last.n)} strisce sup. - inf. vale ${IT.err(last.gap)}: la differenza viene solo dalle strisce che toccano il salto, e scende come 1/n.`];
      if (key === 'oscillating') return [`Vicino a 0 ogni striscia contiene infinite onde, e minimo e massimo valgono -1 e 1: sup. - inf. scende lentamente (${IT.err(last.gap)} con n = ${IT.int(last.n)}). La funzione resta integrabile secondo Riemann, perché le strisce cattive occupano uno spazio sempre più piccolo.`];
      return [`Con n = ${IT.int(last.n)} strisce sup. - inf. vale ${IT.err(last.gap)}: inferiore e superiore si stringono intorno all’integrale, ed è la definizione di Riemann vista all’opera.`];
    },
  },
  lebesgue: {
    intro: [
      'Lebesgue divide invece i valori: K livelli fra il valore più basso m e il più alto M. Per ogni livello misura l’insieme dove la funzione sta sopra, qualunque forma abbia: un intervallo, dieci, infiniti. Ogni fascia orizzontale ha altezza (M - m)/K e larghezza pari a quella misura. La somma inferiore e quella superiore differiscono di (M - m)(b - a)/K, qualunque sia la funzione: è questa garanzia, che non dipende da come la funzione si comporta lungo x, a rendere Lebesgue così potente.',
      `Il prezzo è misurare gli insiemi di livello. Qui lo fa una griglia di ${IT.int(LEVEL_CELLS)} celle, raffinata con la bisezione dove la funzione attraversa il livello: gli estremi sono esatti anche in un salto, ma un’onda che nasce e muore dentro una cella non si vede. Le funzioni illimitate si tagliano a un tetto T, e quello che sta sopra resta fuori.`,
    ],
    formulasTitle: 'Somme di Lebesgue con K livelli',
    chartTitle: (name, K) => `${name}: ${K} livelli, ogni fascia sopra l’insieme dove f supera il suo livello`,
    tableTitle: (ref) => `Somme di Lebesgue (integrale ${refIt(ref)} ${IT.sig(ref.value, 10)})`,
    cols: { K: 'K', lower: 'Inferiore', upper: 'Superiore', midpoint: 'Media', gap: 'Sup. - inf.' },
    capNote: (cap, exact) => `Valori tagliati a T = ${IT.int(cap)}: le somme integrano min(f, T), che vale ${IT.sig(exact, 8)}; la parte sopra il tetto, 1/T = ${IT.sig(1 / cap, 3)}, resta fuori.`,
    distributionTitle: 'Lo sguardo di Lebesgue: μ{f ≥ y}, la misura dell’insieme sopra ogni livello y',
    rearrangementTitle: 'La funzione (viola) e la stessa con i valori riordinati dal più alto (blu): stessa area',
    after: (rows, key) => {
      const last = rows[rows.length - 1];
      if (key === 'jump' || key === 'indicator') return [`I due valori della funzione, ${IT.plain(rows[0].m)} e ${IT.plain(rows[0].M)}, sono il livello più basso e il più alto, quindi cadono su un livello per ogni K: con K = ${rows[0].K} la somma inferiore è già esatta, ${IT.sig(rows[0].lower, 10)}. Una funzione semplice è fatta di pochi valori, e Lebesgue li conta: valore per misura dell’insieme dove la funzione lo assume.`];
      return [`Con K = ${IT.int(last.K)} livelli inferiore e superiore distano ${IT.err(last.gap)}, esattamente (M - m)(b - a)/K. Il secondo grafico ordina i valori della funzione dal più alto al più basso: la curva che ne esce (il riordinamento decrescente) ha la stessa area, ed è il grafico a sinistra letto di traverso.`];
    },
  },
  trySlices: {
    intro: [
      'Le stesse strisce e fette dal vivo: muovete n e K e confrontate. Con i gradini la somma inferiore di Lebesgue è esatta per ogni K, mentre Riemann paga il salto; con x² le strisce di Riemann vanno più veloci; con sin(1/x) entrambi faticano vicino a 0. Avvia fa crescere n e K insieme da 1 a 64.',
    ],
    nLabel: (n) => `n = ${n} strisce`,
    kLabel: (K) => `K = ${K} livelli`,
    play: 'Avvia',
    pause: 'Pausa',
    values: (r, l, ref) => {
      const F = IT;
      const e = (v) => (Number.isFinite(v) ? F.err(Math.abs(v - ref.value)) : '∞');
      return `Riemann al centro ${F.sig(r.midpoint, 8)} (errore ${e(r.midpoint)}), fra ${F.sig(r.lower, 6)} e ${F.sig(r.upper, 6)}. Lebesgue ${F.sig(l.midpoint, 8)} (errore ${e(l.midpoint)}), fra ${F.sig(l.lower, 6)} e ${F.sig(l.upper, 6)}. Integrale ${refIt(ref)} ${F.sig(ref.value, 10)}.`;
    },
    riemannTitle: (n) => `Riemann, ${n} strisce`,
    lebesgueTitle: (K) => `Lebesgue, ${K} livelli`,
  },
  results: {
    intro: [
      'La risposta alla consegna in una tabella: ogni funzione con il suo integrale, la somma di Riemann e quella di Lebesgue con 729 strisce e 729 livelli (valutate al centro), i due errori e il verdetto sulla domanda della consegna: i due approcci arrivano allo stesso valore? 729 = 3⁶ è un numero dispari di strisce, quindi il salto in 0,5 dei due gradini cade dentro una striscia, come capita a un salto di cui non si conosce la posizione. Dirichlet e Thomae arrivano dalla sezione 1.8, calcolate con le frazioni esatte.',
    ],
    tableTitle: 'Riemann e Lebesgue su ogni funzione, con 729 strisce e 729 livelli',
    cols: { name: 'Funzione', integral: 'Integrale', riemann: 'Riemann', lebesgue: 'Lebesgue', riemannError: 'Errore R', lebesgueError: 'Errore L', verdict: 'Stesso valore?' },
    verdicts: { yes: 'Sì', improper: 'Sì, come limite improprio', noRiemann: 'No: Riemann non esiste', unknown: 'Sì, se è integrabile' },
    integralCell: (row) => `${IT.sig(row.reference, 10)}${row.exact ? '' : ' (rif.)'}`,
    riemannCell: (row) => (row.kind === 'dirichlet' ? 'nessuno: inf. 0, sup. 1' : row.kind === 'thomae' ? `fra 0 e ${IT.sig(row.upper, 3)}` : IT.sig(row.riemann, 10)),
    lebesgueCell: (row) => (row.kind === 'regular' ? IT.sig(row.lebesgue, 10) : '0'),
    errorCell: (v) => (v === null ? '-' : IT.err(v)),
    pending: 'Le somme delle nove funzioni si calcolano insieme alle simulazioni: qualche secondo. Dirichlet e Thomae sono già qui.',
    after: (rows) => {
      const F = IT;
      const regular = rows.filter((r) => r.kind === 'regular' && r.key !== 'custom');
      const names = (list) => list.map((r) => inline(functionNamesIt[r.key])).join(', ') || 'nessuna';
      const unbounded = rows.find((r) => r.key === 'unbounded');
      const thomae = rows.find((r) => r.key === 'thomae');
      return [
        `Sulle funzioni integrabili secondo Riemann i due numeri arrivano allo stesso valore: con 729 strisce e livelli gli errori sono tutti piccoli, e la sezione 1.6 mostra che scendono ancora al crescere di n e K. Con 729 Riemann è più vicino su ${names(regular.filter((r) => r.errors.riemann <= r.errors.lebesgue))}; Lebesgue su ${names(regular.filter((r) => r.errors.lebesgue < r.errors.riemann))}.`,
        `Le eccezioni sono quelle volute dalla consegna. 1/√x è illimitata: per Riemann ha un integrale solo come limite improprio, e le somme al centro ci arrivano piano (errore ${F.err(unbounded ? unbounded.errors.riemann : null)}); per Lebesgue l’integrale esiste direttamente, ma il calcolo deve tagliare i valori a un tetto. La funzione di Dirichlet non ha integrale di Riemann, perché ogni somma inferiore vale 0 e ogni superiore 1; ha integrale di Lebesgue 0. Thomae ha entrambi gli integrali, uguali a 0: la sua somma superiore con ${F.int(thomae ? thomae.n : 0)} strisce vale ${F.sig(thomae ? thomae.upper : null, 3)} e continua a scendere.`,
      ];
    },
  },
  efficiency: {
    intro: [
      'Il costo si conta in valori di f, che è ciò che pesa quando f è cara da calcolare (una simulazione, una misura). Riemann con n strisce al centro ne chiede n. Lebesgue ne chiede molti di più, perché per misurare un insieme di livello deve sapere dove f attraversa il livello: qui una griglia di 4.097 punti, poi 44 bisezioni per ogni attraversamento di ogni livello. Al computer, insomma, anche Lebesgue divide il dominio: lo fa per misurare le controimmagini. La tabella riporta, per un errore relativo dell’1% e dello 0,01%, il primo n = K che ci arriva, i valori di f che costa e il tempo di una somma nel vostro browser.',
    ],
    chartTitle: (name) => `${name}: errore relativo contro valori di f (scale logaritmiche)`,
    legend: ['Riemann, centro', 'Lebesgue, media'],
    tableTitle: 'Quanto serve per un errore relativo di 10^-2 e di 10^-4',
    cols: { name: 'Funzione', target: 'Errore', riemann: 'Riemann', lebesgue: 'Lebesgue' },
    cell: (hit, method) => (hit ? `n = ${IT.int(hit.n)}: ${IT.int(hit[method].evaluations)} valori, ${IT.dur(hit[method].ms)}` : 'non con 729'),
    pending: 'I costi si misurano insieme alle simulazioni: qualche secondo.',
    after: (f) => {
      const F = IT;
      const names = (keys) => keys.map((k) => inline(functionNamesIt[k])).join(', ');
      const out = [`Per un errore dell’1%, dove ci arrivano entrambi, Lebesgue chiede da ${F.int(f.minRatio)} a ${F.int(f.maxRatio)} volte i valori di f di Riemann. Il motivo non è il numero di livelli, che a volte è più piccolo del numero di strisce${f.fewerLevels.length ? ` (succede con ${names(f.fewerLevels)})` : ''}: è la misura degli insiemi di livello, che costa una griglia e una bisezione per ogni attraversamento.`];
      if (f.onlyLebesgue.length) out.push(`Ci arriva solo Lebesgue su ${names(f.onlyLebesgue)}: è dove le strisce di Riemann soffrono, e ogni livello in più vale la sua spesa.`);
      if (f.onlyRiemann.length) out.push(`Ci arriva solo Riemann su ${names(f.onlyRiemann)}.`);
      out.push('In sintesi: come algoritmo generico Riemann è più economico, e lo è di molto; Lebesgue conviene quando la misura delle controimmagini si conosce già o costa poco: per le funzioni semplici, per una funzione data come elenco di valori (dove contarli è facile), o quando serve sapere per quanto tempo f resta sopra una soglia, come nel traffico della sezione 1.9.');
      return out;
    },
  },
  pathological: {
    intro: [
      'Le due funzioni patologiche della consegna. Quella di Dirichlet vale 1 sui razionali e 0 sugli irrazionali di [0, 1]; quella di Thomae vale 1/q nel razionale p/q ridotto ai minimi termini e 0 sugli irrazionali. Ogni striscia di Riemann contiene razionali e irrazionali, quindi per entrambe la somma inferiore vale sempre 0; la superiore vale sempre 1 per Dirichlet, mentre per Thomae scende verso 0. Così Dirichlet non è integrabile secondo Riemann e Thomae sì, con integrale 0. Per Lebesgue valgono entrambe 0: l’insieme dove Dirichlet supera un livello sono i razionali, un insieme numerabile e quindi di misura 0; quello dove Thomae vale almeno 1/Q è un insieme finito di frazioni.',
      'Al computer però non si calcolano come le altre, e il motivo è pratico: ogni numero che un programma memorizza è razionale. Un double è sempre una frazione m/2^k: l’irrazionale non esiste, nemmeno π. La tabella mostra la frazione esatta di alcuni numeri come li memorizza il browser: per il computer la funzione di Dirichlet vale 1 dappertutto, e il suo “integrale numerico” vale 1, non 0.',
    ],
    numbers: { tenth: '0,1', third: '1/3', pi4: 'π/4', sqrt2: '√2', e: 'e' },
    cols: { number: 'Numero', fraction: 'Frazione esatta memorizzata', value: 'Dirichlet al computer' },
    thomaeIntro: 'Per questo la pagina calcola le due funzioni con l’aritmetica esatta delle frazioni. I punti delle somme sono frazioni i/n, oppure numeri irrazionali scritti come tali, (i + 1/√2)/n; il massimo di Thomae su una striscia è 1/q, con q il più piccolo denominatore di una frazione dentro la striscia, trovato con i soli interi. Il grafico mostra Thomae con le frazioni fino a q = 40 e la scala della sua somma superiore con 10 strisce.',
    chartTitle: (upper) => `La funzione di Thomae (q ≤ 40) e la scala della somma superiore con 10 strisce, ${IT.sig(upper, 4)}`,
    tableTitle: 'Le somme di Thomae, con le frazioni esatte',
    thomaeCols: { n: 'n', rational: 'Punti i/n', irrational: 'Punti irrazionali', lower: 'Inferiore', upper: 'Superiore', doubles: 'Punti i/n come double' },
    after: (p) => {
      const F = IT;
      const first = p.thomae[0];
      const last = p.thomae[p.thomae.length - 1];
      const mid = p.thomae.find((r) => r.n === 1000) || last;
      return [
        `La somma superiore di Thomae scende da ${F.sig(first.upper, 3)} con ${F.int(first.n)} strisce a ${F.sig(last.upper, 3)} con ${F.int(last.n)}, con ordine misurato ${F.num(p.upperOrder, 2)}: quasi 1/√n, perché ogni striscia larga 1/n contiene una frazione con denominatore vicino a √n. L’inferiore vale sempre 0, quindi l’integrale di Riemann esiste e vale 0, e le somme con i punti i/n ci arrivano anche loro. Per Lebesgue l’insieme dove Thomae vale almeno 1/Q contiene ${p.farey.map((r) => `${F.int(r.points)} frazioni per Q = ${F.int(r.Q)}`).join(', ')}: tanti punti, ma un insieme finito di punti ha misura 0, e ogni somma di Lebesgue vale esattamente 0.`,
        `Con i double, invece, un programma vede i/n arrotondato: 0,1 diventa 3602879701896397/2^55, e lì Thomae vale 2^-55. Sopravvivono solo le frazioni diadiche, 1/2, 1/4, 3/8 e così via: con n = ${F.int(mid.n)} la somma vale ${F.sig(mid.doubles, 3)} invece di ${F.sig(mid.rational, 3)}, un numero che non viene né dalla matematica né dall’errore di discretizzazione, ma dalla rappresentazione binaria. Su Dirichlet va peggio: con i double ogni somma vale 1, l’integrale vero è 0. Sono le uniche funzioni della pagina che la matematica integra e il calcolo in virgola mobile no.`,
      ];
    },
  },
  liouville: {
    intro: [
      'Φ(z) è l’integrale di φ(t) = e^(-t²/2)/√(2π) fino a z, e quell’integrale non si scrive con un numero finito di funzioni elementari (polinomi, esponenziali, logaritmi, funzioni trigonometriche, radici e loro composizioni). Gli appunti del corso correggono qui il libro: una primitiva esiste, è Φ stessa, ma non è elementare. Lo dice il teorema di Liouville (1835), nella forma di Rosenlicht che gli appunti citano: se f e g sono razionali e g non è costante, l’integrale di f e^g è elementare solo se vale R e^g, con R razionale e R′ + g′R = f.',
      'Per la campana f = 1 e g = -x²/2, quindi servirebbe una R razionale con R′ - xR = 1. Se R fosse un polinomio di grado d, il termine -xR avrebbe grado d + 1 e niente lo cancellerebbe; se R avesse un polo di ordine m, R′ ne avrebbe uno di ordine m + 1, e anche lì niente lo cancellerebbe. Quindi R non esiste e Φ non è elementare. Lo si vede anche con i numeri: tutte le soluzioni di R′ - xR = 1 sono S(x) + C e^(x²/2), con S(x) = (Φ(x) - 1/2)/φ(x), e S cresce come e^(x²/2), più in fretta di qualunque funzione razionale.',
    ],
    formulas: "R′(x) - x R(x) = 1\nS(x) = (Φ(x) - 1/2)/φ(x) = x + x³/3 + x⁵/(3·5) + x⁷/(3·5·7) + ...,      S′ = 1 + x S",
    tableTitle: 'S(x) = (Φ(x) - 1/2)/φ(x): la candidata, e perché non è razionale',
    cols: { x: 'x', S: 'S(x)', ratio: 'S(x)/e^(x²/2)', degree: 'Grado apparente x S′/S' },
    after: (rows) => {
      const F = IT;
      const last = rows[rows.length - 1];
      return [`Il rapporto S(x)/e^(x²/2) si ferma a √(π/2) = ${F.num(Math.sqrt(Math.PI / 2), 4)}: S cresce come un’esponenziale di x². Il grado apparente x S′(x)/S(x), che per una funzione razionale tende al suo grado, vale ${F.num(rows[0].degree, 2)} per x = ${rows[0].x} e ${F.num(last.degree, 2)} per x = ${last.x}, e continua a crescere come x². Nessuna funzione razionale fa così: è la dimostrazione di Liouville vista nei numeri. La stessa S, scritta come serie, è la serie a termini positivi della sezione 2.7 e il cuore del metodo della sezione 2.9. Lo stesso teorema dice che anche la primitiva di sin(x)/x, una delle funzioni dell’Esercizio 1, non è elementare: per questo il suo integrale esatto viene dalla funzione seno integrale Si(π).`];
    },
  },
  erf: {
    intro: [
      'Con la funzione degli errori, erf(x) = (2/√π) ∫_0^x e^(-t²) dt, la formula diventa esatta: Φ(z) = (1 + erf(z/√2))/2, e P(|Z| < k) = erf(k/√2). Ma erf è solo il nome dato a quell’integrale, e un nome non calcola nulla: è come scrivere √2 o π, simboli esatti le cui cifre vanno comunque ottenute con un algoritmo. Ogni erf di ogni libreria è un programma: le librerie matematiche del C usano approssimazioni razionali su intervalli diversi, gli appunti del corso la serie di Taylor. JavaScript, il linguaggio di questa pagina, non ha nemmeno una erf: Math.erf non esiste, e la pagina se la scrive.',
      'Un esempio pratico è la regola 68-95-99,7, cioè P(|Z| < k) = erf(k/√2) per k = 1, 2, 3. Gli appunti la ricavano da una tavola a 4 decimali, raddoppiando Φ(k) già arrotondata; la tabella la confronta con il metodo della pagina e con mpmath.',
    ],
    formulas: 'erf(x) = (2/√π) ∫_0^x e^(-t²) dt\nΦ(z) = (1 + erf(z/√2))/2,      P(|Z| < k) = erf(k/√2) = 2Φ(k) - 1',
    tableTitle: 'La regola 68-95-99,7: P(|Z| < k) = erf(k/√2)',
    cols: { k: 'k', value: 'Metodo della pagina', reference: 'mpmath', rounded: 'Da una tavola a 4 decimali' },
    after: (rows) => {
      const F = IT;
      return [`Arrotondare Φ(k) a 4 decimali prima di raddoppiarla costa l’ultima cifra: ${rows.map((r) => `per k = ${r.k} la tavola dà ${F.num(r.rounded, 4)} invece di ${F.num(r.reference, 4)}`).join(', ')}. Il metodo della pagina differisce da mpmath al più di un’unità nella sedicesima cifra. Da qui la pagina prova le tre famiglie di metodi che la consegna suggerisce: l’integrazione numerica (2.3 - 2.6), le serie (2.7) e le approssimazioni costruite su erf (2.8).`];
    },
  },
  series: {
    intro: [
      'Gli appunti del corso calcolano Φ integrando termine a termine la serie di Taylor di e^(-t²/2), cioè la serie di potenze di erf. È una serie a segni alterni, e il teorema delle serie alterne garantisce che l’errore non supera il primo termine trascurato. In aritmetica esatta funziona per ogni z; al computer no. Per z grande i termini crescono fino a circa e^(z²/2) prima di calare, e sommare numeri enormi di segno opposto per ottenere un numero vicino a 1 costa cifre: ne perde una per ogni potenza di dieci del termine più grande.',
      'La stessa funzione si scrive anche con tutti i termini positivi (Marsaglia, 2004): la somma è proprio la S di Liouville della sezione 2.1. Niente cancellazione dentro la somma, un solo esponenziale fuori. La tabella confronta le due serie per z da 1 a 8; il grafico segue l’errore al crescere del numero di termini.',
    ],
    formulas: 'Φ(z) = 1/2 + (1/√(2π)) Σ_(k≥0) (-1)^k z^(2k+1)/(2^k (2k+1) k!)          (appunti, serie alterna)\nΦ(z) = 1/2 + φ(z) Σ_(k≥0) z^(2k+1)/(1·3·5···(2k+1))                     (termini positivi)',
    tableTitle: 'Le due serie: termini necessari, cifre perse, errori',
    cols: { z: 'z', altTerms: 'Appunti: termini', largest: 'Termine più grande', lost: 'Cifre perse', altError: 'Errore', posTerms: 'Positiva: termini', posError: 'Errore' },
    chooseLabel: 'z',
    chartTitle: (z) => `Φ(${IT.plain(z)}): errore contro numero di termini (scala logaritmica)`,
    legend: ['Serie degli appunti', 'Primo termine trascurato (il limite delle serie alterne)', 'Serie a termini positivi'],
    after: (rows) => {
      const F = IT;
      const at = (z) => rows.find((r) => r.z === z);
      const five = at(5);
      const eight = at(8);
      return [`Fino a z = 3 le due serie si equivalgono. Poi quella degli appunti perde cifre: a z = 5 il suo termine più grande vale ${F.sci(five.alternating.largest)} e l’errore sale a ${F.err(five.alternating.error)}; a z = 8 il termine più grande vale ${F.sci(eight.alternating.largest)}, le cifre perse sono ${F.num(eight.alternating.lost, 1)} e l’errore è ${F.err(eight.alternating.error)}, mentre la serie positiva resta a ${F.err(eight.positive.error)}. Il limite delle serie alterne vale solo in aritmetica esatta: nel grafico, per z grande, l’errore si ferma molto sopra il primo termine trascurato, al livello degli arrotondamenti dei termini più grandi. I termini necessari crescono come z²: ${eight.positive.terms} per la serie positiva a z = 8.`];
    },
  },
  approximations: {
    intro: [
      'Le approssimazioni costruite su erf sono quelle dei manuali: una formula fissa, un esponenziale e cinque coefficienti trovati una volta per tutte. La 7.1.26 di Abramowitz e Stegun (da Hastings, 1955) scrive erf(x) ≈ 1 - t(a₁ + a₂t + a₃t² + a₄t³ + a₅t⁴) e^(-x²), con t = 1/(1 + 0,3275911 x) e un errore al massimo di 1,5 × 10^-7; per Φ l’errore si dimezza. La 26.2.17 (Zelen e Severo) approssima direttamente la coda P(Z > z) con una formula dello stesso tipo, con errore sotto 7,5 × 10^-8.',
    ],
    chartTitle: 'Errore delle due formule lungo z, con il limite pubblicato ±7,5 × 10^-8',
    legend: ['Abramowitz-Stegun 7.1.26', 'Zelen-Severo 26.2.17', 'Limite pubblicato'],
    after: (f) => {
      const F = IT;
      return [`Gli errori ondeggiano: è la firma delle approssimazioni costruite per rendere uniforme l’errore invece di concentrarlo in un punto. Gli scarti più grandi, ${F.err(f.as)} a z = ${F.num(f.asAt, 1)} e ${F.err(f.zs)} a z = ${F.num(f.zsAt, 1)}, rispettano i limiti pubblicati (${F.sci(f.asBound)} e ${F.sci(f.zsBound)}). Sono le più veloci (2.11) e bastano per una tavola a 5 decimali, ma non danno più di 7 cifre, e lontano nella coda sbagliano in proporzione: a z = -9, dove Φ vale 1,1 × 10^-19, la 7.1.26 restituisce ${F.sig(f.asTail, 3)}, e la 26.2.17 a z = -37 ha un errore relativo del ${F.pct(f.zsRelative, 0)}.`];
    },
  },
  ours: {
    intro: (f) => [
      `Il metodo della pagina mette insieme i due pezzi migliori. Per |z| < ${f.switchZ} usa la serie a termini positivi della sezione 2.7, che non cancella nulla e lì chiede al massimo ${f.seriesTerms} termini. Per |z| ≥ ${f.switchZ} usa la frazione continua di Laplace (1805) per il rapporto di Mills, P(Z > w)/φ(w), calcolata con il metodo di Lentz: converge per ogni w > 0, tanto più in fretta quanto più w è grande, e lavora direttamente sulla coda, quindi tiene tutte le cifre anche di probabilità come 10^-300. In entrambi i casi basta un solo esponenziale.`,
    ],
    formulas: 'Φ(z) = 1/2 + φ(z) Σ_(k≥0) z^(2k+1)/(1·3·5···(2k+1))                  |z| < 2\nP(Z > w) = φ(w) / (w + 1/(w + 2/(w + 3/(w + ...))))                   w = |z| ≥ 2,   Φ(-w) = P(Z > w)',
    after: (f) => {
      const F = IT;
      return [`Contro mpmath, su z da -8 a 8 e nella coda fino a z = -37: errore assoluto massimo ${F.err(f.ours.absolute)}, errore relativo massimo ${F.err(f.ours.relative)} (a z = ${F.num(f.ours.relAt, 1)}, dove la serie sottrae ancora φS da 1/2). Vuol dire circa 15 cifre corrette dappertutto, contro le 7 delle formule dei manuali, con al più ${f.ours.terms} termini. Il prezzo si misura nella sezione 2.11.`];
    },
  },
  reference: {
    intro: [
      'Il riferimento affidabile trovato sul web è doppio. Il primo è la tavola della normale del NIST/SEMATECH e-Handbook of Statistical Methods (sezione 1.3.6.7.1), che dà P(0 ≤ Z ≤ z) con 5 decimali per z da 0 a 4,09: la tavola classica, controllabile da chiunque. Cinque decimali però non vedono errori sotto 5 × 10^-6, quindi il secondo riferimento è mpmath, una libreria Python open source a precisione arbitraria, qui usata con 60 cifre.',
    ],
    link: 'La tavola del NIST',
    tableTitle: 'Φ(z) in alcuni punti: NIST, mpmath e il metodo della pagina',
    cols: { z: 'z', nist: 'NIST, 5 decimali', mpmath: 'mpmath, 60 cifre', ours: 'Metodo della pagina', error: 'Errore', nistError: 'Errore del NIST' },
    nist: (n) => `Tutta la tavola: ${n.agree} celle su ${n.total} coincidono con il metodo della pagina arrotondato a 5 decimali.`,
    mismatch: (m) => `L’unica che non coincide è z = ${IT.num(m.z, 2)}: la tavola stampa ${IT.num(m.table, 5)}, il metodo dà ${IT.num(m.ours, 10)}, che si arrotonda a ${IT.num(m.rounded, 5)}. mpmath dà ragione al metodo: è un errore di un’unità nell’ultima cifra della tavola.`,
    after: (rows) => {
      const F = IT;
      const worst = Math.max(...rows.map((r) => r.error));
      const nistWorst = Math.max(...rows.filter((r) => r.nistError !== null && r.z !== 1.36).map((r) => r.nistError));
      return [`Sui punti della tabella l’errore del metodo contro mpmath non supera ${F.err(worst)}, cioè l’ultima cifra di un double. Quello della tavola del NIST resta sotto 5 × 10^-6, mezza unità del quinto decimale (al massimo ${F.err(nistWorst)}), tranne a z = 1,36. Un riferimento va controllato come un risultato: per questo la pagina ne usa due.`];
    },
  },
  methods: {
    intro: [
      'Tutti i metodi a confronto, contro mpmath: l’errore assoluto più grande per z da -8 a 8, l’errore relativo più grande sotto la media, dove Φ è piccola (fino a z = -37), quanti esponenziali e quanti termini chiede una chiamata, e quanto dura. Il tempo è misurato qui, nel vostro browser: ogni metodo calcola Φ su 1.001 punti fra -8 e 8, ripetendo finché passano almeno 8 millisecondi, e la misura si ripete 11 volte, a turno fra i metodi. La tabella riporta la mediana con il suo intervallo di confidenza dalle statistiche d’ordine, che non suppone nulla sulla forma della distribuzione dei tempi.',
    ],
    tableTitle: 'Precisione, costo e tempo di ogni metodo',
    cols: { method: 'Metodo', absolute: 'Errore assoluto', relative: 'Errore relativo nella coda', exp: 'exp', terms: 'Termini', time: 'ns per chiamata' },
    relativeCell: (v) => (!Number.isFinite(v) ? '∞' : v >= 1 ? '≥ 1' : IT.err(v)),
    timeCell: (t) => (t ? `${IT.int(t.median)} [${IT.int(t.lo)}, ${IT.int(t.hi)}]` : 'in misura'),
    chartTitle: 'Errore di ogni metodo lungo z, contro mpmath (scala logaritmica)',
    after: (f) => {
      const F = IT;
      const out = [`Il metodo della pagina è l’unico che tiene circa 15 cifre sia in senso assoluto sia in senso relativo. Gauss-Legendre con 64 nodi arriva alla stessa precisione assoluta, ma chiede 64 esponenziali e nella coda bassa perde le cifre nella sottrazione da 1/2. Le formule dei manuali sono le più veloci, ma si fermano a 7 cifre. Le serie da sole non bastano: quella degli appunti perde cifre per z grande, quella positiva perde la precisione relativa nella coda bassa.`];
      if (f.speedup) out.push(`Nel vostro browser il metodo della pagina è ${F.num(f.speedup, 1)} volte più veloce di Gauss-Legendre e costa ${F.num(f.slowdown, 1)} volte la 7.1.26 (intervalli al ${F.pct(f.coverage, 1)}). È lo stesso compromesso delle librerie vere: una formula rapida dove basta, una diversa nella coda.`);
      return out;
    },
  },
  compare: {
    intro: [
      'Come convergono? Il grafico segue l’errore delle due somme medie al crescere di n = K = 3, 9, 27, ..., 729, e tratteggiata la distanza fra inferiore e superiore di ciascun metodo, che è la loro garanzia. La tabella in fondo misura su tutte le funzioni l’ordine di convergenza, cioè la pendenza della retta log errore contro log n: ordine 2 vuol dire che triplicando n l’errore si divide per 9.',
    ],
    chartTitle: (name) => `${name}: errore al crescere di n = K (scale logaritmiche)`,
    legend: ['Riemann, centro', 'Lebesgue, media', 'Riemann, sup. - inf.', 'Lebesgue, sup. - inf.'],
    tableTitle: 'Errori e garanzie per n = K triplicato',
    cols: { n: 'n = K', riemann: 'Errore di Riemann', lebesgue: 'Errore di Lebesgue', riemannGap: 'Garanzia di Riemann', lebesgueGap: 'Garanzia di Lebesgue' },
    customPending: 'Il confronto della vostra funzione si calcola qui, nel browser: qualche decimo di secondo.',
    after: (f, name) => {
      const F = IT;
      const winner = f.winner === 'lebesgue' ? 'Lebesgue' : 'Riemann';
      return [`${name}: con n = K = ${F.int(f.n)} vince ${winner}, di ${F.num(f.ratio, 1)} volte (errori ${F.err(f.riemann)} per Riemann e ${F.err(f.lebesgue)} per Lebesgue). L’errore di Riemann scende con ordine ${F.num(f.riemannOrder, 2)}, quello di Lebesgue con ordine ${F.num(f.lebesgueOrder, 2)}${f.riemannInfinite ? '; la garanzia di Riemann è infinita, quella di Lebesgue no' : ''}.`];
    },
    summaryTitle: 'Tutte le funzioni: errori con n = K = 9 e 729, e ordini di convergenza misurati',
    summaryCols: { name: 'Funzione', riemannSmall: 'Riemann, 9', lebesgueSmall: 'Lebesgue, 9', riemannLarge: 'Riemann, 729', lebesgueLarge: 'Lebesgue, 729', orderRiemann: 'Ordine R', orderLebesgue: 'Ordine L', winner: 'Vince' },
    orderCell: (v) => (Number.isFinite(v) ? IT.num(v, 2) : 'esatto'),
    summaryAfter: (rows) => {
      const F = IT;
      const names = (who) => rows.filter((r) => r.winner === who).map((r) => inline(functionNamesIt[r.key])).join(', ') || 'nessuna';
      const order = (key, m) => {
        const r = rows.find((x) => x.key === key);
        return r ? F.num(r.orders[m], 2) : F.na;
      };
      return [
        `Con n = K = 729 Riemann vince su: ${names('riemann')}; Lebesgue su: ${names('lebesgue')}.`,
        `Gli ordini dicono il perché. Sulle funzioni lisce Riemann al centro ha ordine 2 (${order('sine', 'riemann')} su sin x, ${order('square', 'riemann')} su x²), Lebesgue circa 1,5 (${order('sine', 'lebesgue')} e ${order('square', 'lebesgue')}): dove f è piatta, al massimo di sin x o al minimo di x², l’insieme sopra un livello cambia come una radice quadrata, e le fette di Lebesgue lo seguono male. Su |x - 0,5| invece la misura sopra il livello y è 1 - 2y, una retta, e Lebesgue è esatto già con 3 livelli. Sui gradini l’ordine è 1 per entrambi, perché il salto cade dentro una striscia, ma l’errore di Lebesgue è la metà. Su 1/√x l’ordine di Riemann scende a ${order('unbounded', 'riemann')} e quello di Lebesgue resta ${order('unbounded', 'lebesgue')}; su sin(1/x) faticano entrambi (${order('oscillating', 'riemann')} e ${order('oscillating', 'lebesgue')}).`,
        'Il vero vantaggio di Lebesgue non è la velocità: è che la sua garanzia, (M - m)(b - a)/K, non dipende da come la funzione si comporta lungo x, e che i suoi teoremi sui limiti (convergenza monotona e dominata) permettono di scambiare limite e integrale, cosa su cui la probabilità e la statistica sono costruite.',
      ];
    },
  },
  traffic: {
    intro: [
      `Un esempio da sicurezza informatica. Il traffico di un server in un giorno, in Mb/s: ${TRAFFIC.base} di notte, una campana di ${TRAFFIC.day} intorno alle ${TRAFFIC.peak}:00, e alle ${TRAFFIC.at}:00 un attacco che per un quarto d’ora aggiunge fino a ${TRAFFIC.attack} Mb/s. Riemann e Lebesgue rispondono a due domande diverse sulla stessa curva. Riemann somma minuto dopo minuto e dà il totale trasferito, quello che compare in bolletta. Lebesgue chiede, per ogni soglia, quante ore il collegamento ci è rimasto sopra: è la domanda di chi dimensiona la banda o una difesa da DDoS.`,
    ],
    chartTitle: 'Il traffico del giorno (Mb/s): ogni fascia copre le ore in cui il traffico supera la sua soglia',
    tableTitle: 'Le ore sopra ogni soglia (insiemi di livello di Lebesgue)',
    cols: { y: 'Soglia (Mb/s)', hours: 'Ore sopra', minutes: 'Minuti sopra', when: 'Quando' },
    durationTitle: 'La curva di durata del carico: il traffico ordinato dal minuto più carico, con le soglie da 350 Mb/s in su',
    after: (r) => {
      const F = IT;
      const above500 = r.rows.find((row) => row.y === 500);
      return [
        `In tutto il giorno passano ${F.num(r.total, 1)} Mb/s × ore, cioè ${F.int(r.gigabytes)} GB (le somme di Riemann minuto per minuto danno ${F.num(r.riemann, 1)}). L’attacco ne è solo il ${F.pct(r.attackShare, 1)}: nel totale si vede appena. Negli insiemi di livello invece è l’unico protagonista: sopra 500 Mb/s il collegamento resta ${F.num(above500.hours * 60, 1)} minuti, tutti fra le ${clock(above500.intervals[0][0])} e le ${clock(above500.intervals[above500.intervals.length - 1][1])}, e il picco arriva a ${F.int(r.peak)} Mb/s.`,
        'La curva di durata del carico, il traffico riordinato dal minuto più carico al più scarico, è il riordinamento decrescente della sezione 1.4: ingegneri delle reti e dell’energia la usano da decenni senza chiamarla Lebesgue. La sua area è di nuovo il totale.',
      ];
    },
  },
  montecarlo: {
    intro: [
      'Monte Carlo integra estraendo punti a caso: l’integrale di f su [a, b] è (b - a) volte il valore atteso di f(U), con U uniforme, e la media di N valori lo stima. Non guarda mai l’ordine dei punti sull’asse x, solo quanti valori cadono dove: è un parente statistico di Lebesgue. Il suo errore scende come 1/√N qualunque sia la regolarità della funzione, e ogni stima viene con il suo intervallo di confidenza, calcolato con le tre righe di Welford dell’Homework #4.',
    ],
    formulasTitle: 'Monte Carlo',
    fieldsIntro: 'Quanti punti usa ogni stima e quante stime indipendenti si fanno per ogni funzione; il seme è quello della sezione 2.15.',
    pointsLabel: 'Punti per stima N',
    pointsHint: `da ${IT.int(LIMITS.points[0])} a ${IT.int(LIMITS.points[1])}`,
    repsLabel: 'Ripetizioni',
    repsHint: `da ${IT.int(LIMITS.reps[0])} a ${IT.int(LIMITS.reps[1])}`,
    tableTitle: (s) => `${IT.int(s.params.reps)} stime di ${IT.int(s.params.points)} punti per ogni funzione`,
    cols: { name: 'Funzione', exact: 'Integrale esatto', mean: 'Media delle stime', sd: 'Deviazione standard', se: 'Errore standard medio', coverage: `Intervalli al ${IT.pct(CONFIDENCE, 0)} che lo contengono` },
    chooseLabel: 'Istogramma di',
    histogramTitle: (name, s) => `${name}: le ${IT.int(s.params.reps)} stime, con la normale del teorema del limite centrale e il valore esatto`,
    legend: ['stime', 'normale attesa', 'valore esatto'],
    after: (s) => {
      const F = IT;
      const u = s.mc.unbounded;
      const ok = FUNCTIONS.filter((key) => key !== 'unbounded').map((key) => `${inline(functionNamesIt[key])} ${F.pct(s.mc[key].coverage, 1)}`).join(', ');
      return [
        `Per le ${FUNCTIONS.length - 1} funzioni con varianza finita gli intervalli al 95% contengono l’integrale esatto in queste quote: ${ok}. È la promessa dell’intervallo, e i test della sezione 4 dicono se è mantenuta.`,
        `Con 1/√x la quota è ${F.pct(u.coverage, 1)}${u.coverage < 0.94 ? ', sotto la promessa' : ''}. Le stime restano giuste in media (${F.sig(u.mean, 6)} contro 2), ma f(U) = 1/√U ha varianza infinita: ogni tanto U cade vicinissimo a 0 e un solo punto sposta tutta la media. L’istogramma lo mostra: una coda lunga a destra e un picco spostato a sinistra, e la deviazione standard di un campione sottovaluta quasi sempre la vera incertezza. È la stessa funzione che Riemann non integra in senso proprio: anche Monte Carlo, che non guarda l’ordine dei punti, sente l’infinito.`,
      ];
    },
  },
  tryMc: {
    intro: [
      'Monte Carlo dal vivo: Avvia estrae punti da 10 fino a 100.000, e il grafico segue la stima con la sua fascia al 95%, contro il valore esatto tratteggiato. Con le funzioni limitate la fascia si stringe come 1/√N e contiene quasi sempre il valore esatto; con 1/√x guardate i salti: un punto vicinissimo a 0 sposta la stima di colpo. Un’altra estrazione rifà tutto con punti nuovi.',
    ],
    chooseLabel: 'Funzione',
    play: 'Avvia',
    pause: 'Pausa',
    again: 'Un’altra estrazione',
    chartTitle: (name) => `${name}: la stima al crescere dei punti (scala logaritmica), con la fascia al 95%`,
    legend: ['stima e fascia al 95%', 'valore esatto'],
    status: (p, exact) => (p ? `${IT.int(p.k)} punti: stima ${IT.sig(p.estimate, 7)} ± ${IT.sig(1.96 * p.se, 3)}, valore esatto ${IT.sig(exact, 7)}.` : 'Premete Avvia.'),
  },
  stats: {
    verdict: { reject: 'H₀ rifiutata', notReject: 'H₀ non rifiutata' },
    expected: { reject: 'atteso: rifiuto', notReject: 'atteso: nessun rifiuto', either: 'dipende dalla potenza del test' },
    testLine: testLineIt,
    groups: { model: 'Il modello normale', coverage: 'Copertura di Monte Carlo', bias: 'Distorsione di Monte Carlo' },
    labels: {
      model: {
        ksNormal: 'I dati di Box-Muller seguono la Φ numerica (Kolmogorov-Smirnov)',
        tailNormal: `Nei dati di Box-Muller la quota sopra ${ALARM_K} deviazioni standard è P(Z > ${ALARM_K}) (z)`,
        ksHeavy: 'I dati a code pesanti seguono la stessa normale (falsa di proposito)',
        tailHeavy: `Nei dati a code pesanti la quota sopra ${ALARM_K} deviazioni standard è P(Z > ${ALARM_K}) (falsa di proposito)`,
      },
      coverage: Object.fromEntries(Object.entries(functionNamesIt).map(([key, name]) => [key, `${name}: gli intervalli al ${IT.pct(CONFIDENCE, 0)} contengono l’integrale il ${IT.pct(CONFIDENCE, 0)} delle volte (z)`])),
      bias: Object.fromEntries(Object.entries(functionNamesIt).map(([key, name]) => [key, `${name}: le stime hanno in media l’integrale esatto (z)`])),
    },
  },
  tests: {
    intro: (s) => `I test d’ipotesi della pagina, con livello di significatività α = ${IT.num(SIGNIFICANCE, 2)}. Il modello normale si controlla sui ${IT.int(s.params.sample)} valori di Box-Muller e su altrettanti a code pesanti, con il test di Kolmogorov-Smirnov e con la quota oltre la soglia dei tre sigma; Monte Carlo con la copertura degli intervalli e con la media delle stime, su ${IT.int(s.params.reps)} ripetizioni di ${IT.int(s.params.points)} punti per ogni funzione. Due ipotesi nulle sono false di proposito (i dati a code pesanti non sono normali), e il loro rifiuto è atteso.`,
    cols: { subject: 'Oggetto', hypothesis: 'Ipotesi nulla H₀', p: 'p-value', verdict: 'Esito', expected: 'Lettura' },
    after: (sum) => {
      const out = [`${sum.rejected} test su ${sum.count} rifiutano l’ipotesi nulla, ${sum.asExpected === sum.count ? 'tutti come atteso' : `${sum.asExpected} su ${sum.count} come atteso`}.`];
      const expectedFalse = IT.num(sum.nulls * SIGNIFICANCE, 2);
      const which = sum.falseRejections.map((t) => IT.pval(t.result.pValue)).join(', ');
      out.push(
        `Fra i ${sum.nulls} test con un’ipotesi nulla vera, al livello ${IT.num(SIGNIFICANCE, 2)} ci si aspettano in media ${expectedFalse} rifiuti per puro caso: ${sum.falseRejections.length === 0 ? 'qui non ce ne sono' : `qui ${sum.falseRejections.length === 1 ? 'ce n’è uno' : `ce ne sono ${sum.falseRejections.length}`} (p = ${which})`}. La correzione di Holm per i test multipli confronta il p-value più piccolo con ${IT.num(SIGNIFICANCE, 2)}/${sum.nulls} = ${IT.num(sum.holmThreshold, 4)}, il successivo con ${IT.num(SIGNIFICANCE, 2)}/${sum.nulls - 1} e così via: ${sum.holm === 0 ? 'nessun rifiuto sopravvive' : `${sum.holm === 1 ? 'sopravvive un rifiuto' : `sopravvivono ${sum.holm} rifiuti`}, da guardare come un possibile difetto`}.`,
      );
      out.push('La copertura di Monte Carlo per 1/√x è segnata come “dipende dalla potenza”: la teoria dice che senza varianza finita l’intervallo non mantiene la promessa del 95% per N fissato, e con abbastanza ripetizioni il test se ne accorge; con poche ripetizioni può non vederlo.');
      return out;
    },
  },
  history: {
    intro: 'Dalle botti di Keplero ai generatori di questa pagina, le idee usate nell’homework in ordine cronologico.',
    legend: { task: 'usato in questa pagina', context: 'contesto' },
    events: [
      { year: '1615', task: true, title: 'Keplero', text: 'Nella Nova stereometria doliorum vinariorum calcola il volume delle botti di vino con una regola a tre punti: l’antenata della regola di Simpson.' },
      { year: '1676-1722', task: true, title: 'Newton e Cotes', text: 'Le formule per integrare con punti equidistanti, che oggi portano i loro nomi: i trapezi e Simpson ne sono i primi due casi.' },
      { year: '1733', task: true, title: 'de Moivre', text: 'La curva normale compare come approssimazione della binomiale: è la densità che l’Esercizio 2 integra.' },
      { year: '1743', task: true, title: 'Simpson', text: 'Thomas Simpson pubblica la regola delle parabole che porta il suo nome, già nota a Cavalieri e a James Gregory.' },
      { year: '1799', task: true, title: 'Kramp', text: 'Christian Kramp calcola la prima tavola dell’integrale di e^(-t²), per la rifrazione astronomica: la prima tavola della normale.' },
      { year: '1805', task: true, title: 'Laplace', text: 'Nel quarto volume del Traité de mécanique céleste la frazione continua per la coda della normale: è la seconda metà del metodo della sezione 2.9.' },
      { year: '1809', task: true, title: 'Gauss', text: 'Nella Theoria motus la normale diventa la legge degli errori di osservazione.' },
      { year: '1814', task: true, title: 'Gauss', text: 'Methodus nova integralium valores per approximationem inveniendi: nodi e pesi scelti per integrare esattamente i polinomi del grado più alto possibile, la regola di Gauss della pagina.' },
      { year: '1826', task: true, title: 'Jacobi', text: 'Collega i nodi di Gauss alle radici dei polinomi di Legendre, come li calcola gaussLegendre() con il metodo di Newton.' },
      { year: '1829', task: true, title: 'Dirichlet', text: 'Nell’articolo sulla convergenza delle serie di Fourier propone una funzione che vale una costante sui razionali e un’altra sugli irrazionali, come esempio di funzione che non si sa integrare: la prima patologica della consegna.' },
      { year: '1835', task: true, title: 'Liouville', text: 'Dimostra che certi integrali, fra cui quello di e^(-t²), non si esprimono con un numero finito di funzioni elementari: Φ va calcolata numericamente (sezione 2.1).' },
      { year: '1854', task: true, title: 'Riemann', text: 'Nella tesi di abilitazione sulle serie trigonometriche, pubblicata dopo la sua morte, definisce l’integrale come limite delle somme sulle strisce.' },
      { year: '1871', task: true, title: 'Glaisher', text: 'Dà il nome alla funzione degli errori, erf, con cui oggi si scrive Φ(z) = (1 + erf(z/√2))/2 (sezione 2.2).' },
      { year: '1875', task: true, title: 'Darboux', text: 'Le somme inferiore e superiore: una funzione è integrabile secondo Riemann se e solo se la loro differenza tende a zero.' },
      { year: '1875', task: true, title: 'Thomae', text: 'Nel suo libro sugli integrali definiti la funzione che vale 1/q in p/q: discontinua su ogni razionale, eppure integrabile secondo Riemann. È la seconda patologica della consegna.' },
      { year: '1898', task: false, title: 'Borel', text: 'Costruisce la misura degli insiemi della retta, additiva sulle successioni numerabili: il terreno su cui lavorerà Lebesgue.' },
      { year: '1902', task: true, title: 'Lebesgue', text: 'La tesi Intégrale, longueur, aire, pubblicata negli Annali di Matematica Pura ed Applicata: l’integrale per livelli e la misura degli insiemi di livello.' },
      { year: '1903', task: false, title: 'Sheppard', text: 'Le tavole della normale su Biometrika, il modello delle tavole che ogni libro di statistica riporta ancora.' },
      { year: '1905', task: false, title: 'Vitali', text: 'Giuseppe Vitali costruisce un insieme non misurabile: anche Lebesgue ha un limite, e la misura non si può dare a ogni sottoinsieme della retta.' },
      { year: '1933', task: true, title: 'Kolmogorov', text: 'Nei Grundbegriffe la probabilità diventa una misura e il valore atteso un integrale di Lebesgue; nello stesso anno, sul Giornale dell’Istituto Italiano degli Attuari, il test sullo scarto massimo fra la funzione di ripartizione empirica e quella teorica.' },
      { year: '1949', task: true, title: 'Metropolis e Ulam', text: 'The Monte Carlo Method: integrare e stimare probabilità estraendo numeri a caso.' },
      { year: '1955', task: true, title: 'Hastings', text: 'Approximations for Digital Computers: formule con pochi coefficienti per i primi calcolatori, fra cui quella di erf che Abramowitz e Stegun riporteranno come 7.1.26.' },
      { year: '1958', task: true, title: 'Box e Muller', text: 'La trasformazione di due uniformi in due normali indipendenti, usata per i dati della sezione 2.15.' },
      { year: '1964', task: true, title: 'Abramowitz e Stegun', text: 'Lo Handbook of Mathematical Functions del National Bureau of Standards, con le formule 7.1.26 e 26.2.17 (Zelen e Severo) della sezione 2.8.' },
      { year: '1969', task: false, title: 'Cody', text: 'Le approssimazioni razionali di erf che usano ancora molte librerie numeriche: oggi Φ si calcola così, non con le regole di quadratura.' },
      { year: '1970', task: true, title: 'Stephens', text: 'La correzione del test di Kolmogorov-Smirnov per campioni finiti, (√n + 0,12 + 0,11/√n) D, usata nella pagina.' },
      { year: '1972', task: true, title: 'Rosenlicht', text: 'Integration in Finite Terms, sull’American Mathematical Monthly: la forma del teorema di Liouville citata dagli appunti del corso e usata nella sezione 2.1.' },
      { year: '1976', task: true, title: 'Lentz', text: 'Un modo stabile di calcolare le frazioni continue dall’alto verso il basso, fermandosi quando il risultato non cambia più: è come la pagina calcola quella di Laplace.' },
      { year: '1985', task: true, title: 'IEEE 754', text: 'Lo standard dei numeri in virgola mobile: ogni double è una frazione m/2^k, ed è per questo che al computer la funzione di Dirichlet vale sempre 1 (sezione 1.8).' },
      { year: '2004', task: true, title: 'Marsaglia', text: 'Evaluating the Normal Distribution, sul Journal of Statistical Software: la serie a termini positivi della sezione 2.7, poche righe di codice per 15 cifre.' },
      { year: '2014-2018', task: true, title: 'SplitMix e xoshiro', text: 'I generatori di numeri casuali di questa pagina, come degli Homework #3 e #4.' },
    ],
    after: 'La storia corre su due binari che questo homework mette insieme. Uno è la definizione dell’integrale, da Riemann a Lebesgue a Kolmogorov, che porta alla probabilità moderna e all’Esercizio 1; l’altro è il calcolo dell’area sotto la campana, dalle botti di Keplero a Gauss, Laplace e alle formule dei manuali, che porta all’Esercizio 2.',
  },
  conclusion: (s, facts) => {
    const F = IT;
    const out = [
      'Esercizio 1. Riemann e Lebesgue arrivano allo stesso numero su tutte le funzioni integrabili secondo Riemann, ma ci arrivano in modi diversi. Sulle funzioni lisce le strisce di Riemann al centro scendono come 1/n², mentre Lebesgue rallenta dove la funzione è piatta, perché lì l’insieme di livello cambia in fretta; Lebesgue è esatto su |x - 0,5|, alla pari sui gradini e più veloce dove Riemann soffre, su 1/√x e su sin(1/x). Come algoritmo però costa di più, perché misurare le controimmagini vuol dire comunque dividere il dominio. Il suo vantaggio vero è un altro: integra funzioni che per Riemann non hanno integrale, come quella di Dirichlet, e permette di scambiare limite e integrale, su cui è costruita la probabilità. Al computer Dirichlet e Thomae vanno calcolate con le frazioni esatte, perché ogni double è razionale.',
      `Esercizio 2. Φ non ha una formula elementare (Liouville), ed erf la scrive in modo esatto senza calcolarla. Delle tre famiglie di metodi della consegna l’integrazione numerica converge con gli ordini della teoria (misurati: ${F.num(facts.orders.left, 2)}, ${F.num(facts.orders.midpoint, 2)}, ${F.num(facts.orders.trapezoid, 2)} e ${F.num(facts.orders.simpson, 2)}, contro 1, 2, 2 e 4), la serie degli appunti perde cifre per z grande, e le formule dei manuali si fermano a 7 cifre. Il metodo della pagina, la serie a termini positivi vicino al centro e la frazione continua di Laplace nelle code, tiene circa 15 cifre ovunque con un solo esponenziale, coincide con mpmath e con ${F.int(facts.nist.agree)} celle su ${F.int(facts.nist.total)} della tavola del NIST, e l’unica cella diversa è un errore della tavola.`,
    ];
    if (s) {
      const u = s.mc.unbounded;
      out.push(`Monte Carlo, il cugino statistico di Lebesgue, mantiene la promessa del 95% sulle funzioni con varianza finita; su 1/√x, che ha varianza infinita, gli intervalli contengono l’integrale il ${F.pct(u.coverage, 1)} delle volte: è la stessa funzione che Riemann non integra in senso proprio.`);
    }
    return out;
  },
  ruleNames: ruleNamesIt,
  // le legende dei grafici che prima non ne avevano: ogni voce si preme per nascondere la sua parte
  legends: {
    bell: (z) => ['densità φ', `area Φ(${IT.plain(z)})`, `estremo x = ${IT.plain(z)}`],
    area: ['densità', 'area esatta', 'pezzi della regola', 'estremo x'],
    riemann: ['f', 'strisce di Riemann'],
    lebesgue: ['f', 'strati di Lebesgue'],
    rearrangement: ['f originale', 'f riordinata dal valore più alto'],
    traffic: ['traffico del giorno', 'strati sopra le soglie'],
    duration: ['curva di durata', 'soglie da 350 Mb/s in su'],
    thomae: ['f di Thomae: un’asta alta 1/q su ogni p/q', 'somma superiore con 10 strisce'],
  },
  tips: {
    piece: (p, i, sign) => {
      const F = IT;
      const what = { rect: 'rettangolo', trap: 'trapezio', parab: 'arco di parabola', node: 'nodo di Gauss' }[p.kind];
      return `${what[0].toUpperCase()}${what.slice(1)} ${i + 1}: da ${F.num(p.x0, 3)} a ${F.num(p.x1, 3)}${p.kind === 'node' ? `, nodo in ${F.num(p.tag, 3)}, peso ${F.num(p.weight, 4)}` : ''}, area ${F.num(p.area, 6)}${sign < 0 ? ' (tolta da 1/2)' : ''}`;
    },
    convergence: (r, rules = Object.keys(r.errors)) => said(`n = ${IT.int(r.n)}`, rules.map((rule) => `${ruleNamesIt[rule]} ${r.errors[rule] === null ? '-' : IT.err(r.errors[rule])}`)),
    newton: (r) => `Passo ${r.k}: z = ${IT.num(r.z, 12)}, errore ${IT.err(r.error)}`,
    tail: (r, show) => said(`k = ${r.k}, P(Z > k) = ${IT.sci(r.reference, 3)}`, [on(show, 'subtraction') && `1 - Φ(k) sbaglia di ${IT.err(r.subtractionError)}`, on(show, 'direct') && `la coda diretta di ${IT.err(r.directError)}`]),
    alarm: (k, events, show) => said(`k = ${IT.num(k, 1)}`, [on(show, 'normal') && `dati normali ${IT.sci(tailDirect(k))} (${IT.num(events * tailDirect(k), 1)} al giorno)`, on(show, 'heavy') && `code pesanti ${IT.sci(heavySf(k))} (${IT.num(events * heavySf(k), 1)} al giorno)`]),
    ecdf: (x, F, P, show) => said(`x = ${IT.num(x, 3)}`, [on(show, 'empirical') && `empirica ${IT.num(F, 4)}`, on(show, 'normal') && `Φ ${IT.num(P, 4)}`, on(show, 'empirical') && on(show, 'normal') && `scarto ${IT.num(Math.abs(F - P), 4)}`]),
    strip: (s, kind) => `Da ${IT.sig(s.x0, 4)} a ${IT.sig(s.x1, 4)}: altezza ${IT.sig(s[kind], 5)}, minimo ${IT.sig(s.lower, 5)}, massimo ${IT.sig(s.upper, 5)}`,
    level: (y0, y1, measure, pieces) => `Fascia da ${IT.sig(y0, 4)} a ${IT.sig(y1, 4)}: f ≥ ${IT.sig(y1, 4)} su una lunghezza ${IT.sig(measure, 5)} (${pieces} ${pieces === 1 ? 'intervallo' : 'intervalli'}), area ${IT.sig((y1 - y0) * measure, 5)}`,
    traffic: (y, set) => `Sopra ${IT.int(y)} Mb/s: ${IT.num(set.reduce((s, [a, b]) => s + b - a, 0) * 60, 1)} minuti${set.length ? `, ${set.map(([a, b]) => `${clock(a)}-${clock(b)}`).join(', ')}` : ''}`,
    distribution: (y, m) => `y = ${IT.sig(y, 4)}: f ≥ y su una lunghezza ${IT.sig(m, 5)}`,
    rearrangement: (s, sorted, original, show) => said(`s = ${IT.sig(s, 4)}`, [on(show, 'sorted') && `riordinata ${IT.sig(sorted, 5)}`, on(show, 'original') && `originale ${IT.sig(original, 5)}`]),
    duration: (h, v) => `${IT.num(h, 2)} ore al giorno sopra ${IT.int(v)} Mb/s`,
    compare: (r, show) => said(`n = K = ${IT.int(r.n)}`, [on(show, 'riemann') && `Riemann ${IT.err(r.errors.riemann)}`, on(show, 'lebesgue') && `Lebesgue ${IT.err(r.errors.lebesgue)}`, on(show, 'riemannGap') && `garanzia di Riemann ${IT.err(r.gaps.riemann)}`, on(show, 'lebesgueGap') && `garanzia di Lebesgue ${IT.err(r.gaps.lebesgue)}`]),
    estimates: (from, to, count, share) => `Da ${IT.sig(from, 5)} a ${IT.sig(to, 5)}: ${IT.int(count)} stime, ${IT.pct(share, 1)}`,
    cost: (n, r, l) => said(`${IT.int(n)} valori di f, errore relativo`, [Number.isFinite(r) && `di Riemann ${IT.err(r)}`, Number.isFinite(l) && `di Lebesgue ${IT.err(l)}`]),
    thomae: (p, q, strips) => [`x = ${p}/${q}: Thomae vale 1/${q} = ${IT.sig(1 / q, 4)}`, ...strips.map((st) => `nella striscia da ${IT.num(st.from, 1)} a ${IT.num(st.to, 1)} la somma superiore prende ${IT.sig(st.top, 4)}`)].join('; '),
    bell: (x, density, area) => `x = ${IT.num(x, 2)}: densità φ(x) = ${IT.num(density, 4)}, area a sinistra Φ(x) = ${IT.num(area, 4)}`,
    series: (z, p, show) => said(`z = ${IT.plain(z)}, ${p.terms} termini`, [on(show, 'alternating') && `serie degli appunti ${IT.err(p.alternating)}`, on(show, 'bound') && `limite della serie degli appunti ${IT.err(p.bound)}`, on(show, 'positive') && `serie a termini positivi ${IT.err(p.positive)}`]),
    approximation: (z, as, zs, bound) => said(`z = ${IT.num(z, 2)}`, [as !== null && `errore di 7.1.26 ${IT.sig(as, 3)}`, zs !== null && `errore di 26.2.17 ${IT.sig(zs, 3)}`, bound !== null && `limite pubblicato ± ${IT.sig(bound, 3)}`]),
    methods: (z, list) => (list.length ? `z = ${IT.num(z, 1)}: ${list.map((m) => `${m.name}: ${IT.err(m.error)}`).join('; ')}` : null),
    mcPath: (p, exact, show) => said(`${IT.int(p.k)} punti`, [on(show, 'estimate') && `stima ${IT.sig(p.estimate, 6)} ± ${IT.sig(1.96 * p.se, 3)}`, on(show, 'exact') && `esatto ${IT.sig(exact, 6)}`]),
  },
  download: {
    title: 'Scarica il codice',
    text: 'Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese: dopo aver estratto l’archivio si apre con un doppio clic su index.html, anche offline, con gli stessi calcoli, grafici ed esempi interattivi. Con node homework5.js stampa nel terminale le cinque regole, la tavola della normale, i quantili, le code, le somme di Riemann e di Lebesgue di ogni funzione, Monte Carlo e i test; --z, --mu, --sigma, --rule, --n, --function, --formula, --a, --b e --seed cambiano i parametri.',
    contents: 'Contenuto: index.html, style.css, homework5.js (Riemann, Lebesgue, Dirichlet e Thomae con le frazioni esatte, regole di quadratura, serie, frazione continua, la CDF, generatori, statistica e grafici), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework5',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'Gli integrali di Riemann e di Lebesgue calcolati numericamente, e la funzione di ripartizione della normale.',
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
    case 'ks':
      return `D = ${F.num(t.D, 4)} over ${F.int(t.n)} values (largest gap at x = ${F.num(t.at, 2)}), corrected √n D = ${F.num(t.statistic, 3)}, p = ${F.pval(t.pValue)}`;
    case 'proportion':
      return `${F.int(t.count)} out of ${F.int(t.m)}, that is ${F.pct(t.rate, 3)} against ${F.pct(t.expected, 3)}, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    case 'bias':
      return `mean of the estimates ${F.sig(t.mean, 7)} against ${F.sig(t.expected, 7)} over ${F.int(t.m)} repetitions, z = ${F.num(t.z, 2)}, p = ${F.pval(t.pValue)}`;
    default:
      return `p = ${F.pval(t.pValue)}`;
  }
}

const refEn = (ref) => (ref.exact ? 'exact' : ref.method === 'composite' ? `reference (composite Gauss, ± ${EN.err(ref.uncertainty)})` : 'adaptive Simpson');

const ruleNamesEn = { left: 'Rectangles', midpoint: 'Midpoints', trapezoid: 'Trapezoids', simpson: 'Simpson', gauss: 'Gauss-Legendre' };
const ruleInlineEn = { left: 'rectangles', midpoint: 'midpoints', trapezoid: 'trapezoids', simpson: 'Simpson', gauss: 'Gauss-Legendre' };
const functionNamesEn = { sine: 'sin x on [0, π]', square: 'x² on [0, 1]', jump: 'Step from 1 to 3', vee: '|x - 0.5|', unbounded: '1/√x', indicator: 'Step from 1 to 0', sinc: 'sin(x)/x on [0, π]', oscillating: 'sin(1/x)', traffic: 'Traffic of a day', custom: 'Your own', dirichlet: 'Dirichlet', thomae: 'Thomae' };
const methodNamesEn = { trapezoid: 'Trapezoids, n = 64', simpson: 'Simpson, n = 64', gauss: 'Gauss-Legendre, 64 nodes', alternating: 'Series of the notes', positive: 'Positive series', abramowitz: 'Abramowitz-Stegun 7.1.26', zelen: 'Zelen-Severo 26.2.17', ours: 'Method of the page' };

const en = {
  fmt: EN,
  formulas: {
    cdf: CDF_FORMULAS,
    rules: ruleFormulas({ left: 'rectangles', midpoint: 'midpoints', trapezoid: 'trapezoids', simpson: 'Simpson', gauss: 'Gauss-Legendre', error: 'error', even: 'even', exact: 'exact up to degree 2n - 1' }),
    strategies: strategyFormulas({ symmetry: 'symmetry', truncation: 'truncation', substitution: 'substitution', leftOut: 'left out:' }),
    newton: NEWTON_FORMULAS,
    riemann: RIEMANN_FORMULAS,
    lebesgue: lebesgueFormulas({ measure: 'total length', layer: 'the layer cake' }),
    montecarlo: MC_FORMULAS.replace('1,96', '1.96'),
  },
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
    exercise1: 'Exercise 1 - The Riemann and the Lebesgue integral',
    idea: '1.1 Two ways of counting',
    tryCoins: 'Try it: Lebesgue’s coins',
    functions: '1.2 The functions',
    riemann: '1.3 Riemann: vertical strips',
    lebesgue: '1.4 Lebesgue: horizontal slices',
    trySlices: 'Try it: vertical or horizontal',
    results: '1.5 The results, side by side',
    compare: '1.6 Accuracy and convergence',
    efficiency: '1.7 What they cost',
    pathological: '1.8 Where the two roads part: Dirichlet and Thomae',
    traffic: '1.9 The traffic of a server',
    montecarlo: '1.10 Monte Carlo, Lebesgue with dice',
    tryMc: 'Try it: Monte Carlo live',
    exercise2: 'Exercise 2 - The distribution function of the normal law',
    liouville: '2.1 Why there is no formula: Liouville',
    erf: '2.2 erf: an exact formula that still has to be computed',
    area: '2.3 The CDF is an area',
    tryArea: 'Try it: the area under the bell',
    rules: '2.4 Five ways of adding up slices',
    infinity: '2.5 The problem of -∞',
    convergence: '2.6 How many points are needed',
    series: '2.7 The series: the one of the notes and the one with positive terms',
    approximations: '2.8 The approximations built on erf',
    ours: '2.9 An efficient method',
    reference: '2.10 Against a reference from the web',
    methods: '2.11 Accuracy and speed of every method',
    table: '2.12 The table of the normal, rebuilt',
    quantiles: '2.13 Backwards: the quantiles',
    tails: '2.14 Far tails and alarm thresholds',
    tryAlarm: 'Try it: the alarm threshold',
    data: '2.15 The model against data',
    checks: '3. Checks',
    tests: '4. Hypothesis tests',
    history: '5. Historical context',
    conclusion: '6. Conclusions',
  },
  assignment: {
    intro: [
      'The assignment has two exercises. The first asks to choose a collection of interesting functions and to integrate them numerically with two approaches inspired by the two definitions: Riemann’s, which cuts the domain into intervals, and Lebesgue’s, which cuts the range of values and measures their preimages; then to compare them in accuracy, convergence and cost, to discuss whether they reach the same value and to show where they behave differently. The second asks for an efficient method for the distribution function of the standard normal law, to be compared with a trusted reference found on the web, together with the reasons why it has no elementary formula (Liouville’s theorem) and the role of the error function erf.',
      'The page goes by examples, with every number computed here. Exercise 1 integrates the nine functions of the assignment and two of the page and puts their results side by side (1.5), measures how they converge (1.6) and what they cost (1.7), and computes Dirichlet’s and Thomae’s functions with exact fractions (1.8). Exercise 2 starts from Liouville and erf (2.1, 2.2), tries numerical integration, series and the handbook approximations (2.3 - 2.8), derives an efficient method from them (2.9), compares it with the NIST table and with mpmath (2.10) and measures the accuracy and speed of every method (2.11). The charts move: they zoom (ctrl + wheel, or a rectangle dragged; double click for the whole chart again), those that follow n, the steps or the terms are drawn point by point, and in the boxes of the area and of the alarm threshold the point x and the accepted rate can be dragged on the chart.',
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As it was assigned: the lists are laid out as lists, the long dashes of the two titles are written as hyphens and the line of dashes between the two exercises is left out.',
  },
  exercise2: {
    intro: [
      'X ~ N(μ, σ²) has a bell-shaped density and distribution function F(x) = P(X ≤ x), the area under the bell to the left of x. Every N(μ, σ²) goes back to the standard normal with z = (x - μ)/σ, so it is enough to compute Φ. That area has no elementary formula (2.1), and the function erf writes it exactly without computing it (2.2). To compute it the page tries the three families of methods of the assignment, numerical integration (2.3 - 2.6), series (2.7) and the approximations built on erf (2.8), derives an efficient method (2.9), compares it with a reference found on the web (2.10) and measures the accuracy and speed of all of them (2.11). The last sections put it to work: the table, the quantiles, alarm thresholds, a test against simulated data.',
    ],
  },
  area: {
    intro: [
      'The chart is the density of the standard normal and the coloured area is Φ(1.96) = 0.975: the probability that a normal falls below 1.96 standard deviations from its mean, the number behind every 95% confidence interval. Integrating numerically means replacing that area with pieces whose area is known: rectangles, trapezoids, arcs of parabola.',
    ],
    chartTitle: 'The density of the standard normal and Φ(1.96) = 0.975, the coloured area',
  },
  tryArea: {
    intro: [
      'Choose μ, σ and the point x, the rule and the number of pieces n. With the symmetry the pieces cover [μ, x] and the half to the left of μ counts 1/2 without computing; with the truncation they cover [μ - 4σ, x], and what lies to the left of μ - 4σ (3.2 × 10^-5) is left out. Hover over a piece to see its area. Try Simpson with n = 2, then Gauss with 2 nodes: with the same two values of the function, Gauss is far more accurate. The point x also moves by dragging its line on the chart.',
    ],
    muLabel: 'μ',
    sigmaLabel: 'σ',
    zLabel: (x, z) => `x = ${EN.num(x, 2)}  (z = ${EN.num(z, 2)})`,
    handleLabel: (x) => `x = ${EN.num(x, 2)}`,
    ruleLabel: 'Rule',
    nLabel: (n, rule) => (rule === 'gauss' ? `n = ${n} nodes` : `n = ${n} pieces`),
    strategyLabel: '-∞',
    strategies: { symmetry: 'Symmetry', truncation: 'Truncation at -4σ' },
    result: (st, rule) => {
      const F = EN;
      const how = st.base ? `1/2 ${st.sign > 0 ? '+' : '-'} ${F.num(st.sum, 8)}` : F.num(st.sum, 8);
      return `F(${F.num(st.x, 2)}) ≈ ${how} = ${F.num(st.value, 8)} with ${ruleInlineEn[rule]} and n = ${st.n} (${st.evaluations} values of the density). Exact value ${F.num(st.exact, 8)}, error ${F.err(st.error)}.`;
    },
    chartTitle: (st, rule) => `F(${EN.num(st.x, 2)}) with ${ruleInlineEn[rule]}, n = ${st.n}`,
  },
  rules: {
    intro: [
      'Five rules, from the most naive to the smartest. The first four use equally spaced points: rectangles take the value at the left end of every piece, midpoints the one at the centre, trapezoids join the two ends with a segment, Simpson joins three points with an arc of parabola. Gauss-Legendre chooses instead where to evaluate the function: n nodes and n weights computed so that the rule is exact for every polynomial of degree up to 2n - 1.',
    ],
    formulasTitle: 'The five rules on [a, b]',
    tableTitle: (n) => `Φ(1.96) with n = ${n}: value, error and values of the density used`,
    cols: { rule: 'Rule', n: 'n', evaluations: 'Values of φ', value: 'Computed Φ(1.96)', error: 'Error' },
    gaussTitle: 'Gauss-Legendre with 5 nodes on [-1, 1]: the roots of the Legendre polynomial P_5 and their weights',
    gaussCols: { i: 'i', node: 'Node t_i', weight: 'Weight w_i' },
    after: (rows) => {
      const F = EN;
      const g = rows.find((r) => r.rule === 'gauss');
      const s = rows.find((r) => r.rule === 'simpson');
      const l = rows.find((r) => r.rule === 'left');
      return [`With ${RULES_N} pieces the rectangles are off by ${F.err(l.error)}, Simpson by ${F.err(s.error)}, Gauss with ${g.n} nodes ${g.error === 0 ? 'by nothing at all: the result agrees with the reference to the last digit' : `by ${F.err(g.error)}`}. It is not magic: φ is a very smooth function, and Gauss uses all of its smoothness. In the picture of Gauss every node lies inside a rectangle as wide as its weight: Gauss too is a Riemann sum, with well chosen strips and points.`];
    },
  },
  infinity: {
    intro: [
      'The lower limit of Φ is -∞, and no rule integrates over an infinite interval. Three ways around it. The symmetry: φ is even and its total area is 1, so the left half is exactly 1/2 and only [0, z] is left to integrate. The truncation: stop at -L and accept to lose Φ(-L). The substitution: a change of variable maps (-∞, z] onto (0, 1], and the integrand goes to zero at the end.',
    ],
    formulasTitle: 'Three ways of avoiding -∞',
    chooseLabel: 'Rule',
    tableTitle: (rule, n) => `Error on Φ(z) with ${rule === 'gauss' ? `Gauss-Legendre, ${n} nodes` : `Simpson, n = ${n}`}`,
    cols: { z: 'z', reference: 'Φ(z)', symmetry: 'Symmetry', trunc4: `Truncation at -${TRUNCATIONS[0]}`, trunc8: `Truncation at -${TRUNCATIONS[1]}`, substitution: 'Substitution' },
    after: (f) => {
      const F = EN;
      return [
        `With ${f.n} Gauss nodes the symmetry is off by at most ${F.err(f.gauss[0])}: it integrates over the shortest interval and knows the left half exactly. The truncation at -${TRUNCATIONS[0]} never goes below ${F.err(f.leftOut4)}, the area it leaves out, whatever the rule; at -${TRUNCATIONS[1]} that area is ${F.err(f.leftOut8)}, but the interval is long and needs more points (errors up to ${F.err(f.gauss[2])}). The substitution loses nothing on the way, but it squeezes the bell near u = 1 and with few points does worse (up to ${F.err(f.gauss[3])}).`,
        'The practical lesson: before adding points, use what is known about the function. Here a single observation, the symmetry, is worth more than a thousand extra points.',
      ];
    },
  },
  convergence: {
    intro: [
      'How many points are needed? The chart measures the error on Φ(1.96) as n doubles, on logarithmic scales: every rule becomes a straight line, with a slope equal to its order. Rectangles halve the error when the points double, midpoints and trapezoids divide it by 4, Simpson by 16; Gauss-Legendre falls faster still, until it meets the floor of the rounding of 64-bit numbers, around 10^-16.',
    ],
    chartTitle: (z) => `Error on Φ(${EN.num(z, 2)}) as n grows (logarithmic scales)`,
    tableTitle: 'Error for doubling n',
    cols: { n: 'n' },
    after: (f) => {
      const F = EN;
      const order = (r) => F.num(f.orders[r], 2);
      return [
        `The orders measured on the lines are ${order('left')} for rectangles, ${order('midpoint')} for midpoints, ${order('trapezoid')} for trapezoids and ${order('simpson')} for Simpson, as the theory says (1, 2, 2, 4). For ten correct decimals Simpson uses ${F.int(f.enough.simpson)} values of φ and Gauss ${F.int(f.enough.gauss)}; rectangles do not get there even with 16,384 (error ${F.err(f.left16384)}), and neither do midpoints (${F.err(f.midpoint16384)}).`,
        'Two practical warnings. Beyond the floor more points do not help: the error goes back up, because more roundings add up. And the order holds for smooth functions: with a jump or a corner even Simpson falls back to the first order, as Exercise 1 shows.',
      ];
    },
  },
  table: {
    intro: [
      'At the back of every statistics book there is the table of Φ(z): rows for the first decimal of z, columns for the second. Here it is rebuilt: Φ(0) = 1/2, then one Simpson parabola for every step of 0.01, added to the previous cell. Two values of φ per cell. Hover over the highlighted cells: they are the z of the most used quantiles.',
    ],
    title: (zt) => `Φ(z) for z = row + column, ${EN.int(zt.evaluations)} values of φ in all`,
    after: (zt) => {
      const cell = (z) => zt.table[Math.floor(Math.round(z * 100) / 10)].cells[Math.round(z * 100) % 10].value;
      return [`The worst cell is off by ${EN.err(zt.maxError)} (at z = ${EN.num(zt.at, 2)}): far below half a unit of the fourth digit, the last one the table prints. The value ${EN.num(cell(1.96), 4)} in row 1.9 and column .06 is the 1.96 of 95% intervals; 0.95 falls between ${EN.num(cell(1.64), 4)} (1.64) and ${EN.num(cell(1.65), 4)} (1.65), which is where 1.645 comes from.`];
    },
  },
  quantiles: {
    intro: [
      'The table also works backwards: given p, find z_p with Φ(z_p) = p. It is an equation, and Newton’s method solves it using the derivative of Φ, which is φ, known exactly: every step corrects z by the error divided by the slope. Not to lose digits in the tail, it is better to work on the smaller probability, q = 1 - p, integrated directly.',
    ],
    formulasTitle: 'Newton’s method for the quantile',
    tableTitle: 'The quantiles of the normal, found backwards',
    cols: { p: 'p', z: 'z_p with Newton', steps: 'Steps', reference: 'Reference', difference: 'Difference' },
    newtonTitle: (p) => `Newton step by step for p = ${EN.plain(p)}, starting from z = 0`,
    newtonCols: { k: 'Step', z: 'z_k', F: 'Φ(z_k)', dz: 'Correction', error: 'Error' },
    chartTitle: 'Error of z_k after every step (logarithmic scale)',
    after: (rows) => {
      const last = rows.find((r) => r.p === NEWTON_P);
      return [`z_0.975 = ${EN.num(last.z, 12)} is the 1.96 of Homework #4: we multiplied it by the standard error to get 95% intervals. In the first steps Newton advances slowly, because the bell flattens out; near the root every step doubles the correct digits, as the ever steeper line of the chart shows.`];
    },
  },
  tails: {
    intro: [
      'Far in the tail the probabilities become tiny, and the way of computing them matters. It feels natural to compute P(Z > k) as 1 - Φ(k), but Φ(k) is very close to 1 and the subtraction cancels the digits: it is the same cancellation as the textbook formula of the variance in Homework #4. Integrating the tail directly, Φ(-k) with the substitution, subtracts nothing.',
    ],
    tableTitle: 'P(Z > k) in the two ways, with the relative error',
    cols: { k: 'k', reference: 'P(Z > k)', subtraction: '1 - Φ(k)', subtractionError: 'Error', direct: 'Direct', directError: 'Error' },
    chartTitle: 'Relative error of the two ways as k grows (logarithmic scale)',
    legend: ['1 - Φ(k)', 'tail integrated directly'],
    after: (f) => {
      const F = EN;
      return [`The subtraction loses the sixth digit from k = ${f.micro} and from k = ${f.total} it is off by more than 50%: at k = 8 it gives ${F.sci(f.at8.subtraction)} instead of ${F.sci(f.at8.reference)}, at k = 9 ${F.sci(f.at9.subtraction)} instead of ${F.sci(f.at9.reference)}. The direct tail is never off by more than ${F.err(f.worstDirect)} in relative terms.`];
    },
    alarmIntro: [
      'What is such a far tail good for? For a system that flags anomalies: an IDS that raises an alarm when the requests per minute, the bytes of a session or the response time of a login exceed the mean by k standard deviations. If the data are normal, the share of legitimate events flagged by mistake is exactly P(Z > k), and with a million events a day even 10^-6 means a false alarm a day.',
    ],
    alarmTitle: 'Thresholds at k standard deviations, with a million events a day',
    alarmCols: { k: 'k', normal: 'False alarms, normal data', normalPerDay: 'Per day', heavy: `Heavy tails (Student’s t, ${HEAVY_DF} df)`, heavyPerDay: 'Per day', ratio: 'Ratio' },
    alarmAfter: (rows) => {
      const r3 = rows.find((r) => r.k === 3);
      const r5 = rows.find((r) => r.k === 5);
      return [`The trouble is that the right threshold depends on the tail, and the tails of real data are rarely normal. With heavy-tailed data (a Student’s t with ${HEAVY_DF} degrees of freedom, rescaled to the same mean and variance) the three-sigma rule flags ${EN.num(r3.ratio, 1)} times more events than expected, and at 5 sigma ${EN.int(r5.ratio)} times: the alarm threshold computed on the normal law buries its users in false alarms. Section 1.8 shows how to notice it from the data.`];
    },
  },
  tryAlarm: {
    intro: [
      'Say how many events pass every day and how many false alarms you are ready to put up with: the page finds the threshold k with Newton’s method on the tail integrated directly, and shows what the same threshold would do if the data had heavy tails. The accepted rate can also be chosen by dragging its line on the chart.',
    ],
    eventsLabel: 'Events a day',
    rateLabel: 'False alarms accepted',
    rates: { tenDay: '10 a day', day: '1 a day', week: '1 a week', month: '1 a month' },
    result: (st) => {
      const F = EN;
      return `With ${F.events(st.events)} events a day, P(Z > k) must be ${F.sci(st.target)}: the threshold is k = ${F.num(st.k, 4)} standard deviations (${st.steps} Newton steps). If the data have heavy tails, the same threshold gives ${F.num(st.heavyPerDay, 1)} false alarms a day instead of ${F.sig(st.perDay, 3)}.`;
    },
    chartTitle: 'P(Z > k) for the normal law and for heavy-tailed data, with the accepted rate dashed, to drag (logarithmic scale)',
    legend: ['normal data', `heavy tails, t with ${HEAVY_DF} df`, 'accepted rate'],
  },
  data: {
    intro: [
      'A computed CDF can be tested against data. Here the data are simulated with Box and Muller’s method, which turns pairs of uniform numbers into pairs of independent normals; the Kolmogorov-Smirnov test measures the largest gap D between the empirical distribution function of the data and our numerical Φ. The same test, on the heavy-tailed data of section 1.7, must notice that they are not normal: it is the check to make before trusting a threshold.',
    ],
    fieldsIntro: 'The seed and the number of simulated values; the same seeds also feed Monte Carlo in section 1.10.',
    seedLabel: 'Seed',
    seedHint: `from 0 to ${EN.int(LIMITS.seed[1])}`,
    sampleLabel: 'Simulated values n',
    sampleHint: `from ${EN.int(LIMITS.sample[0])} to ${EN.int(LIMITS.sample[1])}`,
    randomSeed: 'Random seed',
    restore: 'Page values',
    stale: 'A field is not valid: the results stay those of the last valid values.',
    pending: 'New simulation running...',
    badgeTask: 'Page values: seed 2026, 10,000 values, Monte Carlo with 1,000 points and 1,000 repetitions.',
    badgeCustom: (p) => `Your values: seed ${p.seed}, ${EN.int(p.sample)} values, Monte Carlo with ${EN.int(p.points)} points and ${EN.int(p.reps)} repetitions.`,
    run: (s) => `${EN.int(s.draws)} values generated and ${EN.ms(s.simMs)} of computation, in the browser’s worker.`,
    errors: {
      empty: 'The field is empty.',
      notInteger: 'An integer is needed, with no sign and no decimals.',
      range: (min, max) => `A number between ${EN.int(min)} and ${EN.int(max)} is needed.`,
    },
    normalTitle: (n) => `Box-Muller: empirical distribution function of ${EN.int(n)} values against the numerical Φ`,
    heavyTitle: (n) => `Heavy tails: empirical distribution function of ${EN.int(n)} values against the numerical Φ`,
    legend: ['empirical', 'numerical Φ'],
    after: (s) => {
      const F = EN;
      return [
        `On the Box-Muller data the largest gap is D = ${F.num(s.normal.ks.D, 4)} (p = ${F.pval(s.normal.ks.pValue)}), and ${F.pct(s.normal.tail.rate, 3)} of the values fall above 3 standard deviations against the theoretical ${F.pct(s.normal.tail.expected, 3)}. On the heavy-tailed data D = ${F.num(s.heavy.ks.D, 4)} (p = ${F.pval(s.heavy.ks.pValue)}), and ${F.pct(s.heavy.tail.rate, 3)} fall above 3 standard deviations: ${F.num(s.heavy.tail.rate / s.heavy.tail.expected, 1)} times the theoretical share, exactly the extra false alarms of section 1.7.`,
        'Notice where the empirical function departs from the normal: in the middle, not only in the tails. A rescaled t has the same variance as the normal but is narrower in the middle and wider at the sides, and the test sees it by looking at the whole curve.',
      ];
    },
  },
  checks: {
    intro: 'Every rule and every constant of the page is checked against an independent reference: the Gauss nodes against their closed form and NumPy, the rules against polynomials they must integrate exactly, Φ, the tails and the quantiles against mpmath at 40 digits, the exact integrals of Exercise 1 against mpmath, Student’s t and Kolmogorov’s law against SciPy, the generators against their reference C code and against a separate Python implementation. The reference Φ used in the tables (the incomplete gamma function) uses no quadrature rule: a rule checked against itself would prove nothing. The series, the handbook formulas and the method of the page are checked against mpmath, and the NIST table cell by cell.',
    summary: (ok, total) => `${ok} checks out of ${total} passed.`,
    details: (n) => `All ${n} checks`,
    groups: { quadrature: 'The rules', normal: 'The normal law', cdf: 'The methods for Φ', integrals: 'The integrals', generator: 'The generators' },
    cols: { check: 'Check', expected: 'Expected', result: 'Result' },
    ok: 'passed',
    failed: 'failed',
  },
  exercise1: {
    intro: [
      'An integral can be approximated in two ways. Riemann cuts the domain into strips and adds up the areas of the rectangles; Lebesgue cuts the range of values into levels and adds up, level by level, the measure of the set where the function is above, its preimage. On the functions that are Riemann-integrable the two roads lead to the same number (1.5), at different speeds (1.6) and costs (1.7); on the pathological functions they part (1.8). Sections 1.9 and 1.10 show where Lebesgue’s idea really pays: the time spent above a threshold, and Monte Carlo.',
    ],
  },
  idea: {
    intro: [
      'Lebesgue explained the difference with coins. You have to pay a debt with the coins in your pocket. You can take them out one at a time and add them up in the order they come: that is Riemann, who walks along the x axis from left to right. Or you can first sort them by value, count how many there are of each kind and multiply: that is Lebesgue, who groups the points by the value of the function. The total is the same; the second way, though, does not care about the order, and that is why it works even when the order is chaos.',
    ],
  },
  tryCoins: {
    intro: [
      `A handful of ${HANDFUL} coins. Above, in the order they come out of the pocket, with the sum growing coin after coin (Riemann). Below, the same coins sorted by value: how many there are of each kind, times their value (Lebesgue). The sums are in whole cents, so no rounding can hide a difference.`,
    ],
    orderTitle: 'Riemann: in the order they come out',
    groupTitle: 'Lebesgue: grouped by value',
    running: (total) => `Running sum: ${EN.euro(total)}`,
    groupLine: (g) => `${g.count} × ${coinLabel(g.value)} = ${EN.euro(g.subtotal)}`,
    total: (h) => `Riemann ${EN.euro(h.total)}, Lebesgue ${EN.euro(h.byGroups)}: ${h.total === h.byGroups ? 'the same' : 'different'}.`,
    another: 'Another handful',
    coinLabel,
  },
  functions: {
    intro: [
      'The seven functions of the assignment, plus two of the page. sin x and x² are smooth; the two step functions are simple functions, Lebesgue’s building block; |x - 0.5| is continuous but has a corner; 1/√x is infinite at 0 but has a finite area; sin(x)/x is smooth, once its value 1 at 0 is set. The two of the page: sin(1/x), which oscillates infinitely often near 0 while staying bounded, and the traffic of a server over a day, with an attack. The two pathological functions of the assignment, Dirichlet’s and Thomae’s, have their own section (1.8): no number stored in a computer is irrational, so they have to be computed with exact fractions. At the bottom, a function you type yourself.',
    ],
    tableTitle: 'The functions and their exact integrals',
    cols: { name: 'Function', interval: 'Interval', formula: 'f(x)', integral: 'Exact integral', feature: 'What it shows' },
    features: {
      sine: 'Smooth: both methods work',
      square: 'Smooth and monotone, flat at 0',
      jump: 'Simple: Lebesgue’s lower sum is exact',
      vee: 'Continuous, with a corner',
      unbounded: 'Unbounded, with a finite area',
      indicator: 'The indicator of a set',
      sinc: 'Smooth; its antiderivative Si is not elementary',
      oscillating: 'Infinitely many oscillations near 0',
      traffic: 'Data of one day, with an attack',
    },
    chooseLabel: 'Function',
    customTitle: 'Your function',
    formulaLabel: 'f(x) =',
    formulaHint: `Numbers, x, ${FORMULA_NAMES.constants.join(', ')}, + - * / ^, parentheses, |...| for the absolute value, and ${FORMULA_NAMES.functions.join(', ')}. At most ${FORMULA_MAX} characters; 2x means 2*x.`,
    aLabel: 'from a =',
    bLabel: 'to b =',
    restore: 'Restore',
    errors: {
      empty: 'Type a formula.',
      tooLong: `At most ${FORMULA_MAX} characters.`,
      character: (e) => `Character "${e.text}" not allowed at position ${e.at + 1}.`,
      unknown: (e) => `Unknown name "${e.text}" at position ${e.at + 1}.`,
      call: (e) => `${e.text} needs parentheses: ${e.text}(x).`,
      parens: () => 'Unbalanced parentheses.',
      bars: () => 'Unbalanced absolute value bars.',
      syntax: (e) => `Incomplete formula or unexpected symbol at position ${e.at + 1}.`,
      end: () => 'The formula ends too early.',
      deep: () => 'Too many nested parentheses.',
      notDefined: (e) => `The function is not defined at ${EN.pct(e.share, 0)} of the points of the interval.`,
      range: () => 'Invalid ends: two numbers between -1,000,000 and 1,000,000 are needed.',
      order: () => 'a < b is needed.',
    },
    stale: 'Invalid formula: the sections show the last valid function.',
    customNote: (c) => [c.undefinedPoints ? `At ${c.undefinedPoints} points out of 2,001 the formula is not defined: there it counts as 0, which does not change the integral as long as they are isolated points.` : null, c.infinite ? `At ${c.infinite} points it is infinite: Riemann reports it, Lebesgue cuts it at 1,000.` : null].filter(Boolean).join(' '),
  },
  functionNames: functionNamesEn,
  methodNames: methodNamesEn,
  riemann: {
    intro: [
      'Riemann divides [a, b] into n strips and in every strip takes the value of the function at one point: the left end, the right end, the centre. The function is Riemann integrable if, as the strips narrow, every choice of points leads to the same number; Darboux’s test checks it with the lower sum (the lowest value of every strip) and the upper sum (the highest), which must come together.',
    ],
    formulasTitle: 'Riemann and Darboux sums',
    kindLabel: 'Height of the strip',
    kinds: { left: 'Left', right: 'Right', midpoint: 'Centre', lower: 'Minimum', upper: 'Maximum' },
    chartTitle: (name, n, kind) => `${name}: ${n} strips, height at the ${{ left: 'left end', right: 'right end', midpoint: 'centre', lower: 'minimum', upper: 'maximum' }[kind]}`,
    tableTitle: (ref) => `Riemann sums (${refEn(ref)} integral ${EN.sig(ref.value, 10)})`,
    cols: { n: 'n', left: 'Left', right: 'Right', midpoint: 'Centre', lower: 'Lower', upper: 'Upper', gap: 'Upper - lower' },
    note: `The minimum and maximum of every strip are estimated on ${DARBOUX_SAMPLES + 1} points of the strip: exact on monotone stretches, close on smooth ones.`,
    after: (rows, key) => {
      const last = rows[rows.length - 1];
      if (!Number.isFinite(last.gap)) return ['Here the upper sum is infinite for every n: the first strip contains 0, where the function is infinite. In the proper sense the function is not Riemann integrable, and its integral exists only as a limit (an improper integral): the sums at the centre approach 2, but slowly.'];
      if (key === 'jump' || key === 'indicator') return [`With n = ${EN.int(last.n)} strips upper - lower is ${EN.err(last.gap)}: the difference comes only from the strips that touch the jump, and it falls like 1/n.`];
      if (key === 'oscillating') return [`Near 0 every strip contains infinitely many waves, and its minimum and maximum are -1 and 1: upper - lower falls slowly (${EN.err(last.gap)} with n = ${EN.int(last.n)}). The function is still Riemann integrable, because the bad strips take less and less room.`];
      return [`With n = ${EN.int(last.n)} strips upper - lower is ${EN.err(last.gap)}: lower and upper close in on the integral, and that is Riemann’s definition at work.`];
    },
  },
  lebesgue: {
    intro: [
      'Lebesgue divides the values instead: K levels between the lowest value m and the highest M. For every level he measures the set where the function lies above it, whatever its shape: one interval, ten, infinitely many. Every horizontal band has height (M - m)/K and a width equal to that measure. The lower and the upper sum differ by (M - m)(b - a)/K, whatever the function: this guarantee, which does not depend on how the function behaves along x, is what makes Lebesgue so powerful.',
      `The price is measuring the level sets. Here a grid of ${EN.int(LEVEL_CELLS)} cells does it, refined with bisection where the function crosses the level: the ends are exact even at a jump, but a wave that starts and ends inside one cell goes unseen. Unbounded functions are cut at a cap T, and what lies above it is left out.`,
    ],
    formulasTitle: 'Lebesgue sums with K levels',
    chartTitle: (name, K) => `${name}: ${K} levels, every band over the set where f exceeds its level`,
    tableTitle: (ref) => `Lebesgue sums (${refEn(ref)} integral ${EN.sig(ref.value, 10)})`,
    cols: { K: 'K', lower: 'Lower', upper: 'Upper', midpoint: 'Mean', gap: 'Upper - lower' },
    capNote: (cap, exact) => `Values cut at T = ${EN.int(cap)}: the sums integrate min(f, T), which is ${EN.sig(exact, 8)}; the part above the cap, 1/T = ${EN.sig(1 / cap, 3)}, is left out.`,
    distributionTitle: 'Lebesgue’s view: μ{f ≥ y}, the measure of the set above every level y',
    rearrangementTitle: 'The function (purple) and the same with its values sorted from the highest (blue): the same area',
    after: (rows, key) => {
      const last = rows[rows.length - 1];
      if (key === 'jump' || key === 'indicator') return [`The two values of the function, ${EN.plain(rows[0].m)} and ${EN.plain(rows[0].M)}, are the lowest and the highest level, so they fall on a level for every K: with K = ${rows[0].K} the lower sum is already exact, ${EN.sig(rows[0].lower, 10)}. A simple function is made of a few values, and Lebesgue counts them: value times the measure of the set where the function takes it.`];
      return [`With K = ${EN.int(last.K)} levels lower and upper are ${EN.err(last.gap)} apart, exactly (M - m)(b - a)/K. The second chart sorts the values of the function from the highest to the lowest: the curve that comes out (the decreasing rearrangement) has the same area, and it is the chart on the left read sideways.`];
    },
  },
  trySlices: {
    intro: [
      'The same strips and slices live: move n and K and compare. With the step functions Lebesgue’s lower sum is exact for every K, while Riemann pays for the jump; with x² Riemann’s strips are faster; with sin(1/x) both struggle near 0. Play grows n and K together from 1 to 64.',
    ],
    nLabel: (n) => `n = ${n} strips`,
    kLabel: (K) => `K = ${K} levels`,
    play: 'Play',
    pause: 'Pause',
    values: (r, l, ref) => {
      const F = EN;
      const e = (v) => (Number.isFinite(v) ? F.err(Math.abs(v - ref.value)) : '∞');
      return `Riemann at the centre ${F.sig(r.midpoint, 8)} (error ${e(r.midpoint)}), between ${F.sig(r.lower, 6)} and ${F.sig(r.upper, 6)}. Lebesgue ${F.sig(l.midpoint, 8)} (error ${e(l.midpoint)}), between ${F.sig(l.lower, 6)} and ${F.sig(l.upper, 6)}. Integral (${refEn(ref)}) ${F.sig(ref.value, 10)}.`;
    },
    riemannTitle: (n) => `Riemann, ${n} strips`,
    lebesgueTitle: (K) => `Lebesgue, ${K} levels`,
  },
  results: {
    intro: [
      'The answer to the assignment in one table: every function with its integral, the Riemann sum and the Lebesgue sum with 729 strips and 729 levels (taken at the midpoints), their two errors and the verdict on the question of the assignment: do the two approaches reach the same value? 729 = 3⁶ is an odd number of strips, so the jump at 0.5 of the two step functions falls inside a strip, as happens to a jump whose position is unknown. Dirichlet and Thomae come from section 1.8, computed with exact fractions.',
    ],
    tableTitle: 'Riemann and Lebesgue on every function, with 729 strips and 729 levels',
    cols: { name: 'Function', integral: 'Integral', riemann: 'Riemann', lebesgue: 'Lebesgue', riemannError: 'Error R', lebesgueError: 'Error L', verdict: 'Same value?' },
    verdicts: { yes: 'Yes', improper: 'Yes, as an improper limit', noRiemann: 'No: Riemann does not exist', unknown: 'Yes, if it is integrable' },
    integralCell: (row) => `${EN.sig(row.reference, 10)}${row.exact ? '' : ' (ref.)'}`,
    riemannCell: (row) => (row.kind === 'dirichlet' ? 'none: lower 0, upper 1' : row.kind === 'thomae' ? `between 0 and ${EN.sig(row.upper, 3)}` : EN.sig(row.riemann, 10)),
    lebesgueCell: (row) => (row.kind === 'regular' ? EN.sig(row.lebesgue, 10) : '0'),
    errorCell: (v) => (v === null ? '-' : EN.err(v)),
    pending: 'The sums of the nine functions are computed with the simulations: a few seconds. Dirichlet and Thomae are already here.',
    after: (rows) => {
      const F = EN;
      const regular = rows.filter((r) => r.kind === 'regular' && r.key !== 'custom');
      const names = (list) => list.map((r) => inline(functionNamesEn[r.key])).join(', ') || 'none';
      const unbounded = rows.find((r) => r.key === 'unbounded');
      const thomae = rows.find((r) => r.key === 'thomae');
      return [
        `On the functions that are Riemann-integrable the two numbers reach the same value: with 729 strips and levels the errors are all small, and section 1.6 shows that they keep falling as n and K grow. With 729 Riemann is closer on ${names(regular.filter((r) => r.errors.riemann <= r.errors.lebesgue))}; Lebesgue on ${names(regular.filter((r) => r.errors.lebesgue < r.errors.riemann))}.`,
        `The exceptions are the ones the assignment asks for. 1/√x is unbounded: for Riemann it has an integral only as an improper limit, and the midpoint sums get there slowly (error ${F.err(unbounded ? unbounded.errors.riemann : null)}); for Lebesgue the integral exists directly, but the computation has to cut the values at a ceiling. Dirichlet’s function has no Riemann integral, because every lower sum is 0 and every upper sum 1; its Lebesgue integral is 0. Thomae’s function has both integrals, equal to 0: its upper sum with ${F.int(thomae ? thomae.n : 0)} strips is ${F.sig(thomae ? thomae.upper : null, 3)} and keeps falling.`,
      ];
    },
  },
  efficiency: {
    intro: [
      'The cost is counted in values of f, which is what matters when f is expensive to compute (a simulation, a measurement). Riemann with n strips at their midpoints needs n of them. Lebesgue needs many more, because to measure a level set it has to know where f crosses the level: here a grid of 4,097 points, then 44 bisections for every crossing of every level. On a computer, in short, Lebesgue cuts the domain too: it does so to measure the preimages. The table gives, for a relative error of 1% and of 0.01%, the first n = K that reaches it, the values of f it costs and the time of one sum in your browser.',
    ],
    chartTitle: (name) => `${name}: relative error against values of f (logarithmic scales)`,
    legend: ['Riemann, midpoints', 'Lebesgue, mean'],
    tableTitle: 'What a relative error of 10^-2 and of 10^-4 takes',
    cols: { name: 'Function', target: 'Error', riemann: 'Riemann', lebesgue: 'Lebesgue' },
    cell: (hit, method) => (hit ? `n = ${EN.int(hit.n)}: ${EN.int(hit[method].evaluations)} values, ${EN.dur(hit[method].ms)}` : 'not with 729'),
    pending: 'The costs are measured with the simulations: a few seconds.',
    after: (f) => {
      const F = EN;
      const names = (keys) => keys.map((k) => inline(functionNamesEn[k])).join(', ');
      const out = [`For an error of 1%, where both get there, Lebesgue needs from ${F.int(f.minRatio)} to ${F.int(f.maxRatio)} times the values of f that Riemann needs. The reason is not the number of levels, which is sometimes smaller than the number of strips${f.fewerLevels.length ? ` (it happens with ${names(f.fewerLevels)})` : ''}: it is measuring the level sets, which costs a grid and a bisection for every crossing.`];
      if (f.onlyLebesgue.length) out.push(`Only Lebesgue gets there on ${names(f.onlyLebesgue)}: this is where Riemann’s strips suffer, and every extra level is worth its cost.`);
      if (f.onlyRiemann.length) out.push(`Only Riemann gets there on ${names(f.onlyRiemann)}.`);
      out.push('In short: as a general algorithm Riemann is cheaper, by far; Lebesgue pays off when the measure of the preimages is already known or cheap: for simple functions, for a function given as a list of values (where counting them is easy), or when the question is how long f stays above a threshold, as in the traffic of section 1.9.');
      return out;
    },
  },
  pathological: {
    intro: [
      'The two pathological functions of the assignment. Dirichlet’s is 1 on the rationals and 0 on the irrationals of [0, 1]; Thomae’s is 1/q at the rational p/q in lowest terms and 0 on the irrationals. Every Riemann strip holds rationals and irrationals, so for both the lower sum is always 0; the upper sum is always 1 for Dirichlet, while for Thomae it falls towards 0. So Dirichlet’s function is not Riemann-integrable and Thomae’s is, with integral 0. For Lebesgue both are 0: the set where Dirichlet’s function is above a level is the set of the rationals, which is countable and so of measure 0; the set where Thomae’s is at least 1/Q is a finite set of fractions.',
      'On a computer, though, they cannot be computed like the others, and the reason is practical: every number a program stores is rational. A double is always a fraction m/2^k: irrational numbers do not exist, not even π. The table shows the exact fraction of a few numbers as the browser stores them: for the computer Dirichlet’s function is 1 everywhere, and its “numerical integral” is 1, not 0.',
    ],
    numbers: { tenth: '0.1', third: '1/3', pi4: 'π/4', sqrt2: '√2', e: 'e' },
    cols: { number: 'Number', fraction: 'Exact fraction stored', value: 'Dirichlet on the computer' },
    thomaeIntro: 'This is why the page computes the two functions with the exact arithmetic of fractions. The points of the sums are fractions i/n, or irrational numbers written down as such, (i + 1/√2)/n; the largest value of Thomae’s function on a strip is 1/q, with q the smallest denominator of a fraction inside the strip, found with integers only. The chart shows Thomae’s function with the fractions up to q = 40 and the staircase of its upper sum with 10 strips.',
    chartTitle: (upper) => `Thomae’s function (q ≤ 40) and the staircase of its upper sum with 10 strips, ${EN.sig(upper, 4)}`,
    tableTitle: 'The sums of Thomae’s function, with exact fractions',
    thomaeCols: { n: 'n', rational: 'Points i/n', irrational: 'Irrational points', lower: 'Lower', upper: 'Upper', doubles: 'Points i/n as doubles' },
    after: (p) => {
      const F = EN;
      const first = p.thomae[0];
      const last = p.thomae[p.thomae.length - 1];
      const mid = p.thomae.find((r) => r.n === 1000) || last;
      return [
        `The upper sum of Thomae’s function falls from ${F.sig(first.upper, 3)} with ${F.int(first.n)} strips to ${F.sig(last.upper, 3)} with ${F.int(last.n)}, with measured order ${F.num(p.upperOrder, 2)}: almost 1/√n, because every strip of width 1/n holds a fraction with a denominator close to √n. The lower sum is always 0, so the Riemann integral exists and is 0, and the sums with the points i/n get there too. For Lebesgue the set where Thomae’s function is at least 1/Q holds ${p.farey.map((r) => `${F.int(r.points)} fractions for Q = ${F.int(r.Q)}`).join(', ')}: many points, but a finite set of points has measure 0, and every Lebesgue sum is exactly 0.`,
        `With doubles, instead, a program sees i/n rounded: 0.1 becomes 3602879701896397/2^55, and there Thomae’s function is 2^-55. Only the dyadic fractions survive, 1/2, 1/4, 3/8 and so on: with n = ${F.int(mid.n)} the sum is ${F.sig(mid.doubles, 3)} instead of ${F.sig(mid.rational, 3)}, a number that comes neither from mathematics nor from the discretization error, but from the binary representation. Dirichlet’s function fares worse: with doubles every sum is 1, the true integral is 0. These are the only functions of the page that mathematics integrates and floating point does not.`,
      ];
    },
  },
  liouville: {
    intro: [
      'Φ(z) is the integral of φ(t) = e^(-t²/2)/√(2π) up to z, and that integral cannot be written with a finite number of elementary functions (polynomials, exponentials, logarithms, trigonometric functions, roots and their compositions). The notes of the course correct the book here: an antiderivative exists, Φ itself, but it is not elementary. This is Liouville’s theorem (1835), in the form of Rosenlicht that the notes quote: if f and g are rational and g is not constant, the integral of f e^g is elementary only if it equals R e^g, with R rational and R′ + g′R = f.',
      'For the bell f = 1 and g = -x²/2, so a rational R with R′ - xR = 1 would be needed. If R were a polynomial of degree d, the term -xR would have degree d + 1 and nothing would cancel it; if R had a pole of order m, R′ would have one of order m + 1, and nothing would cancel that either. So R does not exist and Φ is not elementary. The numbers show it too: every solution of R′ - xR = 1 is S(x) + C e^(x²/2), with S(x) = (Φ(x) - 1/2)/φ(x), and S grows like e^(x²/2), faster than any rational function.',
    ],
    formulas: "R′(x) - x R(x) = 1\nS(x) = (Φ(x) - 1/2)/φ(x) = x + x³/3 + x⁵/(3·5) + x⁷/(3·5·7) + ...,      S′ = 1 + x S",
    tableTitle: 'S(x) = (Φ(x) - 1/2)/φ(x): the candidate, and why it is not rational',
    cols: { x: 'x', S: 'S(x)', ratio: 'S(x)/e^(x²/2)', degree: 'Apparent degree x S′/S' },
    after: (rows) => {
      const F = EN;
      const last = rows[rows.length - 1];
      return [`The ratio S(x)/e^(x²/2) settles at √(π/2) = ${F.num(Math.sqrt(Math.PI / 2), 4)}: S grows like an exponential of x². The apparent degree x S′(x)/S(x), which for a rational function tends to its degree, is ${F.num(rows[0].degree, 2)} at x = ${rows[0].x} and ${F.num(last.degree, 2)} at x = ${last.x}, and keeps growing like x². No rational function does that: it is Liouville’s proof seen in numbers. The same S, written as a series, is the positive series of section 2.7 and the heart of the method of section 2.9. The same theorem says that the antiderivative of sin(x)/x, one of the functions of Exercise 1, is not elementary either: this is why its exact integral comes from the sine integral Si(π).`];
    },
  },
  erf: {
    intro: [
      'With the error function, erf(x) = (2/√π) ∫_0^x e^(-t²) dt, the formula becomes exact: Φ(z) = (1 + erf(z/√2))/2, and P(|Z| < k) = erf(k/√2). But erf is only the name given to that integral, and a name computes nothing: it is like writing √2 or π, exact symbols whose digits still have to be obtained with an algorithm. Every erf of every library is a program: the mathematical libraries of C use rational approximations on several intervals, the notes of the course the Taylor series. JavaScript, the language of this page, does not even have an erf: Math.erf does not exist, and the page writes its own.',
      'A practical example is the 68-95-99.7 rule, that is P(|Z| < k) = erf(k/√2) for k = 1, 2, 3. The notes derive it from a table with 4 decimals, doubling Φ(k) after rounding it; the table compares it with the method of the page and with mpmath.',
    ],
    formulas: 'erf(x) = (2/√π) ∫_0^x e^(-t²) dt\nΦ(z) = (1 + erf(z/√2))/2,      P(|Z| < k) = erf(k/√2) = 2Φ(k) - 1',
    tableTitle: 'The 68-95-99.7 rule: P(|Z| < k) = erf(k/√2)',
    cols: { k: 'k', value: 'Method of the page', reference: 'mpmath', rounded: 'From a table with 4 decimals' },
    after: (rows) => {
      const F = EN;
      return [`Rounding Φ(k) to 4 decimals before doubling it costs the last digit: ${rows.map((r) => `for k = ${r.k} the table gives ${F.num(r.rounded, 4)} instead of ${F.num(r.reference, 4)}`).join(', ')}. The method of the page differs from mpmath by at most one unit in the sixteenth digit. From here the page tries the three families of methods the assignment suggests: numerical integration (2.3 - 2.6), series (2.7) and the approximations built on erf (2.8).`];
    },
  },
  series: {
    intro: [
      'The notes of the course compute Φ by integrating term by term the Taylor series of e^(-t²/2), that is the power series of erf. It is an alternating series, and the alternating series theorem guarantees that the error is no larger than the first term left out. In exact arithmetic it works for every z; on a computer it does not. For large z the terms grow up to about e^(z²/2) before they fall, and adding huge numbers of opposite signs to get a number close to 1 costs digits: one for every power of ten of the largest term.',
      'The same function can also be written with all its terms positive (Marsaglia, 2004): the sum is exactly Liouville’s S of section 2.1. No cancellation inside the sum, one exponential outside it. The table compares the two series for z from 1 to 8; the chart follows the error as the number of terms grows.',
    ],
    formulas: 'Φ(z) = 1/2 + (1/√(2π)) Σ_(k≥0) (-1)^k z^(2k+1)/(2^k (2k+1) k!)          (notes, alternating)\nΦ(z) = 1/2 + φ(z) Σ_(k≥0) z^(2k+1)/(1·3·5···(2k+1))                     (positive terms)',
    tableTitle: 'The two series: terms needed, digits lost, errors',
    cols: { z: 'z', altTerms: 'Notes: terms', largest: 'Largest term', lost: 'Digits lost', altError: 'Error', posTerms: 'Positive: terms', posError: 'Error' },
    chooseLabel: 'z',
    chartTitle: (z) => `Φ(${EN.plain(z)}): error against the number of terms (logarithmic scale)`,
    legend: ['Series of the notes', 'First term left out (the alternating series bound)', 'Series with positive terms'],
    after: (rows) => {
      const F = EN;
      const at = (z) => rows.find((r) => r.z === z);
      const five = at(5);
      const eight = at(8);
      return [`Up to z = 3 the two series are equivalent. Then the series of the notes loses digits: at z = 5 its largest term is ${F.sci(five.alternating.largest)} and the error rises to ${F.err(five.alternating.error)}; at z = 8 the largest term is ${F.sci(eight.alternating.largest)}, the digits lost are ${F.num(eight.alternating.lost, 1)} and the error is ${F.err(eight.alternating.error)}, while the positive series stays at ${F.err(eight.positive.error)}. The alternating series bound holds only in exact arithmetic: in the chart, for large z, the error stops far above the first term left out, at the level of the roundings of the largest terms. The terms needed grow like z²: ${eight.positive.terms} for the positive series at z = 8.`];
    },
  },
  approximations: {
    intro: [
      'The approximations built on erf are the ones of the handbooks: a fixed formula, one exponential and five coefficients found once and for all. Formula 7.1.26 of Abramowitz and Stegun (from Hastings, 1955) writes erf(x) ≈ 1 - t(a₁ + a₂t + a₃t² + a₄t³ + a₅t⁴) e^(-x²), with t = 1/(1 + 0.3275911 x) and an error of at most 1.5 × 10^-7; for Φ the error is halved. Formula 26.2.17 (Zelen and Severo) approximates the tail P(Z > z) directly with a formula of the same kind, with an error below 7.5 × 10^-8.',
    ],
    chartTitle: 'Error of the two formulas along z, with the published bound ±7.5 × 10^-8',
    legend: ['Abramowitz-Stegun 7.1.26', 'Zelen-Severo 26.2.17', 'Published bound'],
    after: (f) => {
      const F = EN;
      return [`The errors wave: it is the signature of approximations built to spread the error evenly instead of piling it up in one place. The largest gaps, ${F.err(f.as)} at z = ${F.num(f.asAt, 1)} and ${F.err(f.zs)} at z = ${F.num(f.zsAt, 1)}, keep within the published bounds (${F.sci(f.asBound)} and ${F.sci(f.zsBound)}). They are the fastest (2.11) and enough for a table with 5 decimals, but they give no more than 7 digits, and far in the tail they are wrong in proportion: at z = -9, where Φ is 1.1 × 10^-19, formula 7.1.26 returns ${F.sig(f.asTail, 3)}, and 26.2.17 at z = -37 has a relative error of ${F.pct(f.zsRelative, 0)}.`];
    },
  },
  ours: {
    intro: (f) => [
      `The method of the page puts together the best two pieces. For |z| < ${f.switchZ} it uses the positive series of section 2.7, which cancels nothing and needs at most ${f.seriesTerms} terms there. For |z| ≥ ${f.switchZ} it uses Laplace’s continued fraction (1805) for Mills’ ratio, P(Z > w)/φ(w), computed with Lentz’s method: it converges for every w > 0, the faster the larger w is, and works on the tail directly, so it keeps every digit even of probabilities like 10^-300. Either way one exponential is enough.`,
    ],
    formulas: 'Φ(z) = 1/2 + φ(z) Σ_(k≥0) z^(2k+1)/(1·3·5···(2k+1))                  |z| < 2\nP(Z > w) = φ(w) / (w + 1/(w + 2/(w + 3/(w + ...))))                   w = |z| ≥ 2,   Φ(-w) = P(Z > w)',
    after: (f) => {
      const F = EN;
      return [`Against mpmath, for z from -8 to 8 and in the tail down to z = -37: largest absolute error ${F.err(f.ours.absolute)}, largest relative error ${F.err(f.ours.relative)} (at z = ${F.num(f.ours.relAt, 1)}, where the series still subtracts φS from 1/2). That means about 15 correct digits everywhere, against the 7 of the handbook formulas, with at most ${f.ours.terms} terms. Section 2.11 measures the price.`];
    },
  },
  reference: {
    intro: [
      'The trusted reference found on the web is twofold. The first is the table of the normal law of the NIST/SEMATECH e-Handbook of Statistical Methods (section 1.3.6.7.1), which gives P(0 ≤ Z ≤ z) with 5 decimals for z from 0 to 4.09: the classic table, which anyone can check. Five decimals, though, cannot see errors below 5 × 10^-6, so the second reference is mpmath, an open-source Python library with arbitrary precision, used here with 60 digits.',
    ],
    link: 'The NIST table',
    tableTitle: 'Φ(z) at a few points: NIST, mpmath and the method of the page',
    cols: { z: 'z', nist: 'NIST, 5 decimals', mpmath: 'mpmath, 60 digits', ours: 'Method of the page', error: 'Error', nistError: 'Error of NIST' },
    nist: (n) => `The whole table: ${n.agree} cells out of ${n.total} agree with the method of the page rounded to 5 decimals.`,
    mismatch: (m) => `The only one that does not is z = ${EN.num(m.z, 2)}: the table prints ${EN.num(m.table, 5)}, the method gives ${EN.num(m.ours, 10)}, which rounds to ${EN.num(m.rounded, 5)}. mpmath sides with the method: the table is off by one unit in its last digit.`,
    after: (rows) => {
      const F = EN;
      const worst = Math.max(...rows.map((r) => r.error));
      const nistWorst = Math.max(...rows.filter((r) => r.nistError !== null && r.z !== 1.36).map((r) => r.nistError));
      return [`At the points of the table the error of the method against mpmath is at most ${F.err(worst)}, the last digit of a double. The error of the NIST table stays below 5 × 10^-6, half a unit of the fifth decimal (at most ${F.err(nistWorst)}), except at z = 1.36. A reference has to be checked like a result: this is why the page uses two.`];
    },
  },
  methods: {
    intro: [
      'All the methods side by side, against mpmath: the largest absolute error for z from -8 to 8, the largest relative error below the mean, where Φ is small (down to z = -37), how many exponentials and how many terms one call takes, and how long it lasts. The time is measured here, in your browser: every method computes Φ at 1,001 points between -8 and 8, repeating until at least 8 milliseconds have passed, and the measure is repeated 11 times, taking turns between the methods. The table gives the median with its confidence interval from the order statistics, which assumes nothing about the shape of the distribution of the times.',
    ],
    tableTitle: 'Accuracy, cost and time of every method',
    cols: { method: 'Method', absolute: 'Absolute error', relative: 'Relative error in the tail', exp: 'exp', terms: 'Terms', time: 'ns per call' },
    relativeCell: (v) => (!Number.isFinite(v) ? '∞' : v >= 1 ? '≥ 1' : EN.err(v)),
    timeCell: (t) => (t ? `${EN.int(t.median)} [${EN.int(t.lo)}, ${EN.int(t.hi)}]` : 'measuring'),
    chartTitle: 'Error of every method along z, against mpmath (logarithmic scale)',
    after: (f) => {
      const F = EN;
      const out = [`The method of the page is the only one that keeps about 15 digits both in absolute and in relative terms. Gauss-Legendre with 64 nodes reaches the same absolute accuracy, but takes 64 exponentials and in the lower tail loses its digits in the subtraction from 1/2. The handbook formulas are the fastest, but stop at 7 digits. The series alone are not enough: the one of the notes loses digits for large z, the positive one loses the relative accuracy in the lower tail.`];
      if (f.speedup) out.push(`In your browser the method of the page is ${F.num(f.speedup, 1)} times faster than Gauss-Legendre and costs ${F.num(f.slowdown, 1)} times formula 7.1.26 (intervals at ${F.pct(f.coverage, 1)}). It is the same trade-off as real libraries: a quick formula where it is enough, a different one in the tail.`);
      return out;
    },
  },
  compare: {
    intro: [
      'How do they converge? The chart follows the error of the two mean sums as n = K = 3, 9, 27, ..., 729 grows, and dashed the gap between lower and upper of each method, which is their guarantee. The table at the bottom measures the order of convergence on every function, the slope of the line of log error against log n: order 2 means that tripling n divides the error by 9.',
    ],
    chartTitle: (name) => `${name}: error as n = K grows (logarithmic scales)`,
    legend: ['Riemann, centre', 'Lebesgue, mean', 'Riemann, upper - lower', 'Lebesgue, upper - lower'],
    tableTitle: 'Errors and guarantees for tripling n = K',
    cols: { n: 'n = K', riemann: 'Riemann’s error', lebesgue: 'Lebesgue’s error', riemannGap: 'Riemann’s guarantee', lebesgueGap: 'Lebesgue’s guarantee' },
    customPending: 'The comparison of your function is computed here, in the browser: a few tenths of a second.',
    after: (f, name) => {
      const F = EN;
      const winner = f.winner === 'lebesgue' ? 'Lebesgue' : 'Riemann';
      return [`${name}: with n = K = ${F.int(f.n)} ${winner} wins, by ${F.num(f.ratio, 1)} times (errors ${F.err(f.riemann)} for Riemann and ${F.err(f.lebesgue)} for Lebesgue). Riemann’s error falls with order ${F.num(f.riemannOrder, 2)}, Lebesgue’s with order ${F.num(f.lebesgueOrder, 2)}${f.riemannInfinite ? '; Riemann’s guarantee is infinite, Lebesgue’s is not' : ''}.`];
    },
    summaryTitle: 'All functions: errors with n = K = 9 and 729, and measured orders of convergence',
    summaryCols: { name: 'Function', riemannSmall: 'Riemann, 9', lebesgueSmall: 'Lebesgue, 9', riemannLarge: 'Riemann, 729', lebesgueLarge: 'Lebesgue, 729', orderRiemann: 'Order R', orderLebesgue: 'Order L', winner: 'Wins' },
    orderCell: (v) => (Number.isFinite(v) ? EN.num(v, 2) : 'exact'),
    summaryAfter: (rows) => {
      const F = EN;
      const names = (who) => rows.filter((r) => r.winner === who).map((r) => inline(functionNamesEn[r.key])).join(', ') || 'none';
      const order = (key, m) => {
        const r = rows.find((x) => x.key === key);
        return r ? F.num(r.orders[m], 2) : F.na;
      };
      return [
        `With n = K = 729 Riemann wins on: ${names('riemann')}; Lebesgue on: ${names('lebesgue')}.`,
        `The orders tell why. On smooth functions Riemann at the midpoints has order 2 (${order('sine', 'riemann')} on sin x, ${order('square', 'riemann')} on x²), Lebesgue about 1.5 (${order('sine', 'lebesgue')} and ${order('square', 'lebesgue')}): where f is flat, at the maximum of sin x or the minimum of x², the set above a level changes like a square root, and Lebesgue’s slices follow it poorly. On |x - 0.5|, instead, the measure above the level y is 1 - 2y, a straight line, and Lebesgue is exact with 3 levels already. On the step functions the order is 1 for both, because the jump falls inside a strip, but Lebesgue’s error is half of Riemann’s. On 1/√x Riemann’s order drops to ${order('unbounded', 'riemann')} while Lebesgue’s stays at ${order('unbounded', 'lebesgue')}; on sin(1/x) both struggle (${order('oscillating', 'riemann')} and ${order('oscillating', 'lebesgue')}).`,
        'Lebesgue’s real advantage is not speed: it is that its guarantee, (M - m)(b - a)/K, does not depend on how the function behaves along x, and that its theorems on limits (monotone and dominated convergence) allow limits and integrals to be swapped, which probability and statistics are built on.',
      ];
    },
  },
  traffic: {
    intro: [
      `An example from cybersecurity. The traffic of a server over a day, in Mb/s: ${TRAFFIC.base} at night, a bell of ${TRAFFIC.day} around ${TRAFFIC.peak}:00, and at ${TRAFFIC.at}:00 an attack that for a quarter of an hour adds up to ${TRAFFIC.attack} Mb/s. Riemann and Lebesgue answer two different questions about the same curve. Riemann adds up minute after minute and gives the total transferred, the figure on the bill. Lebesgue asks, for every threshold, how many hours the link stayed above it: the question of whoever sizes the bandwidth or a DDoS defence.`,
    ],
    chartTitle: 'The traffic of the day (Mb/s): every band covers the hours in which the traffic exceeds its threshold',
    tableTitle: 'The hours above every threshold (Lebesgue’s level sets)',
    cols: { y: 'Threshold (Mb/s)', hours: 'Hours above', minutes: 'Minutes above', when: 'When' },
    durationTitle: 'The load duration curve: the traffic sorted from the busiest minute, with the thresholds from 350 Mb/s up',
    after: (r) => {
      const F = EN;
      const above500 = r.rows.find((row) => row.y === 500);
      return [
        `Over the whole day ${F.num(r.total, 1)} Mb/s × hours go through, that is ${F.int(r.gigabytes)} GB (the Riemann sums minute by minute give ${F.num(r.riemann, 1)}). The attack is only ${F.pct(r.attackShare, 1)} of it: in the total it hardly shows. In the level sets, instead, it is the only protagonist: above 500 Mb/s the link stays ${F.num(above500.hours * 60, 1)} minutes, all between ${clock(above500.intervals[0][0])} and ${clock(above500.intervals[above500.intervals.length - 1][1])}, and the peak reaches ${F.int(r.peak)} Mb/s.`,
        'The load duration curve, the traffic sorted from the busiest minute to the quietest, is the decreasing rearrangement of section 1.4: network and power engineers have used it for decades without calling it Lebesgue. Its area is the total again.',
      ];
    },
  },
  montecarlo: {
    intro: [
      'Monte Carlo integrates by drawing points at random: the integral of f on [a, b] is (b - a) times the expected value of f(U), with U uniform, and the mean of N values estimates it. It never looks at the order of the points along the x axis, only at how many values fall where: it is a statistical relative of Lebesgue. Its error falls as 1/√N whatever the smoothness of the function, and every estimate comes with its confidence interval, computed with the three lines of Welford from Homework #4.',
    ],
    formulasTitle: 'Monte Carlo',
    fieldsIntro: 'How many points every estimate uses and how many independent estimates are made for every function; the seed is the one of section 2.15.',
    pointsLabel: 'Points per estimate N',
    pointsHint: `from ${EN.int(LIMITS.points[0])} to ${EN.int(LIMITS.points[1])}`,
    repsLabel: 'Repetitions',
    repsHint: `from ${EN.int(LIMITS.reps[0])} to ${EN.int(LIMITS.reps[1])}`,
    tableTitle: (s) => `${EN.int(s.params.reps)} estimates of ${EN.int(s.params.points)} points for every function`,
    cols: { name: 'Function', exact: 'Exact integral', mean: 'Mean of the estimates', sd: 'Standard deviation', se: 'Mean standard error', coverage: `${EN.pct(CONFIDENCE, 0)} intervals containing it` },
    chooseLabel: 'Histogram of',
    histogramTitle: (name, s) => `${name}: the ${EN.int(s.params.reps)} estimates, with the normal law of the central limit theorem and the exact value`,
    legend: ['estimates', 'expected normal', 'exact value'],
    after: (s) => {
      const F = EN;
      const u = s.mc.unbounded;
      const ok = FUNCTIONS.filter((key) => key !== 'unbounded').map((key) => `${inline(functionNamesEn[key])} ${F.pct(s.mc[key].coverage, 1)}`).join(', ');
      return [
        `For the ${FUNCTIONS.length - 1} functions with a finite variance the 95% intervals contain the exact integral in these shares: ${ok}. That is the promise of the interval, and the tests of section 4 say whether it is kept.`,
        `With 1/√x the share is ${F.pct(u.coverage, 1)}${u.coverage < 0.94 ? ', below the promise' : ''}. The estimates stay right on average (${F.sig(u.mean, 6)} against 2), but f(U) = 1/√U has an infinite variance: every now and then U falls very close to 0 and a single point moves the whole mean. The histogram shows it: a long tail to the right and a peak shifted to the left, and the standard deviation of a sample almost always underestimates the true uncertainty. It is the same function that Riemann does not integrate in the proper sense: even Monte Carlo, which does not look at the order of the points, feels the infinity.`,
      ];
    },
  },
  tryMc: {
    intro: [
      'Monte Carlo live: Play draws points from 10 up to 100,000, and the chart follows the estimate with its 95% band, against the exact value dashed. With bounded functions the band narrows as 1/√N and almost always contains the exact value; with 1/√x watch the jumps: a point very close to 0 moves the estimate at once. Another draw starts again with new points.',
    ],
    chooseLabel: 'Function',
    play: 'Play',
    pause: 'Pause',
    again: 'Another draw',
    chartTitle: (name) => `${name}: the estimate as the points grow (logarithmic scale), with its 95% band`,
    legend: ['estimate and 95% band', 'exact value'],
    status: (p, exact) => (p ? `${EN.int(p.k)} points: estimate ${EN.sig(p.estimate, 7)} ± ${EN.sig(1.96 * p.se, 3)}, exact value ${EN.sig(exact, 7)}.` : 'Press Play.'),
  },
  stats: {
    verdict: { reject: 'H₀ rejected', notReject: 'H₀ not rejected' },
    expected: { reject: 'expected: rejection', notReject: 'expected: no rejection', either: 'depends on the power of the test' },
    testLine: testLineEn,
    groups: { model: 'The normal model', coverage: 'Monte Carlo coverage', bias: 'Monte Carlo bias' },
    labels: {
      model: {
        ksNormal: 'The Box-Muller data follow the numerical Φ (Kolmogorov-Smirnov)',
        tailNormal: `In the Box-Muller data the share above ${ALARM_K} standard deviations is P(Z > ${ALARM_K}) (z)`,
        ksHeavy: 'The heavy-tailed data follow the same normal law (false on purpose)',
        tailHeavy: `In the heavy-tailed data the share above ${ALARM_K} standard deviations is P(Z > ${ALARM_K}) (false on purpose)`,
      },
      coverage: Object.fromEntries(Object.entries(functionNamesEn).map(([key, name]) => [key, `${name}: the ${EN.pct(CONFIDENCE, 0)} intervals contain the integral ${EN.pct(CONFIDENCE, 0)} of the times (z)`])),
      bias: Object.fromEntries(Object.entries(functionNamesEn).map(([key, name]) => [key, `${name}: the estimates have the exact integral as their mean (z)`])),
    },
  },
  tests: {
    intro: (s) => `The hypothesis tests of the page, at significance level α = ${EN.num(SIGNIFICANCE, 2)}. The normal model is checked on the ${EN.int(s.params.sample)} Box-Muller values and on as many heavy-tailed ones, with the Kolmogorov-Smirnov test and with the share beyond the three-sigma threshold; Monte Carlo with the coverage of the intervals and with the mean of the estimates, over ${EN.int(s.params.reps)} repetitions of ${EN.int(s.params.points)} points for every function. Two null hypotheses are false on purpose (the heavy-tailed data are not normal), and their rejection is expected.`,
    cols: { subject: 'Subject', hypothesis: 'Null hypothesis H₀', p: 'p-value', verdict: 'Outcome', expected: 'Reading' },
    after: (sum) => {
      const out = [`${sum.rejected} tests out of ${sum.count} reject the null hypothesis, ${sum.asExpected === sum.count ? 'all as expected' : `${sum.asExpected} out of ${sum.count} as expected`}.`];
      const expectedFalse = EN.num(sum.nulls * SIGNIFICANCE, 2);
      const which = sum.falseRejections.map((t) => EN.pval(t.result.pValue)).join(', ');
      out.push(
        `Among the ${sum.nulls} tests with a true null hypothesis, at level ${EN.num(SIGNIFICANCE, 2)} one expects on average ${expectedFalse} rejections by pure chance: ${sum.falseRejections.length === 0 ? 'here there are none' : `here there ${sum.falseRejections.length === 1 ? 'is one' : `are ${sum.falseRejections.length}`} (p = ${which})`}. Holm’s correction for multiple tests compares the smallest p-value with ${EN.num(SIGNIFICANCE, 2)}/${sum.nulls} = ${EN.num(sum.holmThreshold, 4)}, the next with ${EN.num(SIGNIFICANCE, 2)}/${sum.nulls - 1} and so on: ${sum.holm === 0 ? 'no rejection survives' : `${sum.holm === 1 ? 'one rejection survives' : `${sum.holm} rejections survive`}, to be looked at as a possible defect`}.`,
      );
      out.push('The Monte Carlo coverage of 1/√x is marked “depends on the power”: the theory says that without a finite variance the interval does not keep its 95% promise for a fixed N, and with enough repetitions the test notices it; with few repetitions it may not see it.');
      return out;
    },
  },
  history: {
    intro: 'From Kepler’s barrels to the generators of this page, the ideas used in the homework in chronological order.',
    legend: { task: 'used in this page', context: 'context' },
    events: [
      { year: '1615', task: true, title: 'Kepler', text: 'In the Nova stereometria doliorum vinariorum he computes the volume of wine barrels with a three-point rule: the ancestor of Simpson’s rule.' },
      { year: '1676-1722', task: true, title: 'Newton and Cotes', text: 'The formulas for integrating with equally spaced points that bear their names today: trapezoids and Simpson are their first two cases.' },
      { year: '1733', task: true, title: 'de Moivre', text: 'The normal curve appears as an approximation of the binomial: it is the density that Exercise 2 integrates.' },
      { year: '1743', task: true, title: 'Simpson', text: 'Thomas Simpson publishes the rule of parabolas that bears his name, already known to Cavalieri and James Gregory.' },
      { year: '1799', task: true, title: 'Kramp', text: 'Christian Kramp computes the first table of the integral of e^(-t²), for astronomical refraction: the first table of the normal law.' },
      { year: '1805', task: true, title: 'Laplace', text: 'In the fourth volume of the Traité de mécanique céleste, the continued fraction for the tail of the normal law: the second half of the method of section 2.9.' },
      { year: '1809', task: true, title: 'Gauss', text: 'In the Theoria motus the normal law becomes the law of observation errors.' },
      { year: '1814', task: true, title: 'Gauss', text: 'Methodus nova integralium valores per approximationem inveniendi: nodes and weights chosen to integrate exactly the polynomials of the highest possible degree, the Gauss rule of the page.' },
      { year: '1826', task: true, title: 'Jacobi', text: 'He links Gauss’s nodes to the roots of the Legendre polynomials, as gaussLegendre() computes them with Newton’s method.' },
      { year: '1829', task: true, title: 'Dirichlet', text: 'In the paper on the convergence of Fourier series he proposes a function that is one constant on the rationals and another on the irrationals, as an example of a function nobody knows how to integrate: the first pathological function of the assignment.' },
      { year: '1835', task: true, title: 'Liouville', text: 'He proves that some integrals, among them that of e^(-t²), cannot be written with a finite number of elementary functions: Φ has to be computed numerically (section 2.1).' },
      { year: '1854', task: true, title: 'Riemann', text: 'In his habilitation thesis on trigonometric series, published after his death, he defines the integral as the limit of the sums over strips.' },
      { year: '1871', task: true, title: 'Glaisher', text: 'He names the error function, erf, with which Φ(z) = (1 + erf(z/√2))/2 is written today (section 2.2).' },
      { year: '1875', task: true, title: 'Darboux', text: 'The lower and upper sums: a function is Riemann-integrable if and only if their difference goes to zero.' },
      { year: '1875', task: true, title: 'Thomae', text: 'In his book on definite integrals, the function that is 1/q at p/q: discontinuous at every rational, and yet Riemann-integrable. It is the second pathological function of the assignment.' },
      { year: '1898', task: false, title: 'Borel', text: 'He builds the measure of the sets of the line, additive over countable sequences: the ground Lebesgue will work on.' },
      { year: '1902', task: true, title: 'Lebesgue', text: 'The thesis Intégrale, longueur, aire, published in the Annali di Matematica Pura ed Applicata: the integral by levels and the measure of the level sets.' },
      { year: '1903', task: false, title: 'Sheppard', text: 'The tables of the normal law in Biometrika, the model of the tables every statistics book still prints.' },
      { year: '1905', task: false, title: 'Vitali', text: 'Giuseppe Vitali builds a non-measurable set: Lebesgue too has a limit, and a measure cannot be given to every subset of the line.' },
      { year: '1933', task: true, title: 'Kolmogorov', text: 'In the Grundbegriffe probability becomes a measure and the expected value a Lebesgue integral; the same year, in the Giornale dell’Istituto Italiano degli Attuari, the test on the largest gap between the empirical and the theoretical distribution function.' },
      { year: '1949', task: true, title: 'Metropolis and Ulam', text: 'The Monte Carlo Method: integrating and estimating probabilities by drawing random numbers.' },
      { year: '1955', task: true, title: 'Hastings', text: 'Approximations for Digital Computers: formulas with few coefficients for the first computers, among them the one for erf that Abramowitz and Stegun will print as 7.1.26.' },
      { year: '1958', task: true, title: 'Box and Muller', text: 'The transformation of two uniforms into two independent normals, used for the data of section 2.15.' },
      { year: '1964', task: true, title: 'Abramowitz and Stegun', text: 'The Handbook of Mathematical Functions of the National Bureau of Standards, with formulas 7.1.26 and 26.2.17 (Zelen and Severo) of section 2.8.' },
      { year: '1969', task: false, title: 'Cody', text: 'The rational approximations of erf that many numerical libraries still use: Φ is computed this way today, not with quadrature rules.' },
      { year: '1970', task: true, title: 'Stephens', text: 'The correction of the Kolmogorov-Smirnov test for finite samples, (√n + 0.12 + 0.11/√n) D, used in the page.' },
      { year: '1972', task: true, title: 'Rosenlicht', text: 'Integration in Finite Terms, in the American Mathematical Monthly: the form of Liouville’s theorem quoted by the notes of the course and used in section 2.1.' },
      { year: '1976', task: true, title: 'Lentz', text: 'A stable way of computing continued fractions from the top down, stopping when the result no longer changes: it is how the page computes Laplace’s.' },
      { year: '1985', task: true, title: 'IEEE 754', text: 'The standard of floating-point numbers: every double is a fraction m/2^k, which is why on a computer Dirichlet’s function is always 1 (section 1.8).' },
      { year: '2004', task: true, title: 'Marsaglia', text: 'Evaluating the Normal Distribution, in the Journal of Statistical Software: the positive series of section 2.7, a few lines of code for 15 digits.' },
      { year: '2014-2018', task: true, title: 'SplitMix and xoshiro', text: 'The random number generators of this page, as of Homeworks #3 and #4.' },
    ],
    after: 'The story runs on two tracks that this homework brings together. One is the definition of the integral, from Riemann to Lebesgue to Kolmogorov, which leads to modern probability and to Exercise 1; the other is the computation of the area under the bell, from Kepler’s barrels to Gauss, Laplace and the handbook formulas, which leads to Exercise 2.',
  },
  conclusion: (s, facts) => {
    const F = EN;
    const out = [
      'Exercise 1. Riemann and Lebesgue reach the same number on every Riemann-integrable function, but they get there in different ways. On smooth functions Riemann’s strips at their midpoints fall like 1/n², while Lebesgue slows down where the function is flat, because there the level set changes fast; Lebesgue is exact on |x - 0.5|, even on the step functions and faster where Riemann suffers, on 1/√x and on sin(1/x). As an algorithm, though, it costs more, because measuring the preimages still means cutting the domain. Its real advantage is another: it integrates functions that have no Riemann integral, such as Dirichlet’s, and it allows limits and integrals to be swapped, which probability is built on. On a computer Dirichlet’s and Thomae’s functions have to be computed with exact fractions, because every double is rational.',
      `Exercise 2. Φ has no elementary formula (Liouville), and erf writes it exactly without computing it. Of the three families of methods of the assignment, numerical integration converges with the orders of the theory (measured: ${F.num(facts.orders.left, 2)}, ${F.num(facts.orders.midpoint, 2)}, ${F.num(facts.orders.trapezoid, 2)} and ${F.num(facts.orders.simpson, 2)}, against 1, 2, 2 and 4), the series of the notes loses digits for large z, and the handbook formulas stop at 7 digits. The method of the page, the positive series near the centre and Laplace’s continued fraction in the tails, keeps about 15 digits everywhere with a single exponential, agrees with mpmath and with ${F.int(facts.nist.agree)} cells out of ${F.int(facts.nist.total)} of the NIST table, and the only cell that differs is an error of the table.`,
    ];
    if (s) {
      const u = s.mc.unbounded;
      out.push(`Monte Carlo, Lebesgue’s statistical cousin, keeps the 95% promise on the functions with finite variance; on 1/√x, which has infinite variance, the intervals contain the integral ${F.pct(u.coverage, 1)} of the times: it is the same function that Riemann does not integrate in the proper sense.`);
    }
    return out;
  },
  ruleNames: ruleNamesEn,
  // the legends of the charts that had none: every item can be pressed to hide its part
  legends: {
    bell: (z) => ['density φ', `area Φ(${EN.plain(z)})`, `end point x = ${EN.plain(z)}`],
    area: ['density', 'exact area', 'pieces of the rule', 'end point x'],
    riemann: ['f', 'Riemann strips'],
    lebesgue: ['f', 'Lebesgue layers'],
    rearrangement: ['original f', 'f sorted from the highest value'],
    traffic: ['traffic of the day', 'layers above the thresholds'],
    duration: ['load duration curve', 'thresholds from 350 Mb/s up'],
    thomae: ['Thomae’s function: a stem 1/q high on every p/q', 'upper sum with 10 strips'],
  },
  tips: {
    piece: (p, i, sign) => {
      const F = EN;
      const what = { rect: 'rectangle', trap: 'trapezoid', parab: 'arc of parabola', node: 'Gauss node' }[p.kind];
      return `${what[0].toUpperCase()}${what.slice(1)} ${i + 1}: from ${F.num(p.x0, 3)} to ${F.num(p.x1, 3)}${p.kind === 'node' ? `, node at ${F.num(p.tag, 3)}, weight ${F.num(p.weight, 4)}` : ''}, area ${F.num(p.area, 6)}${sign < 0 ? ' (taken away from 1/2)' : ''}`;
    },
    convergence: (r, rules = Object.keys(r.errors)) => said(`n = ${EN.int(r.n)}`, rules.map((rule) => `${ruleNamesEn[rule]} ${r.errors[rule] === null ? '-' : EN.err(r.errors[rule])}`)),
    newton: (r) => `Step ${r.k}: z = ${EN.num(r.z, 12)}, error ${EN.err(r.error)}`,
    tail: (r, show) => said(`k = ${r.k}, P(Z > k) = ${EN.sci(r.reference, 3)}`, [on(show, 'subtraction') && `1 - Φ(k) is off by ${EN.err(r.subtractionError)}`, on(show, 'direct') && `the direct tail by ${EN.err(r.directError)}`]),
    alarm: (k, events, show) => said(`k = ${EN.num(k, 1)}`, [on(show, 'normal') && `normal data ${EN.sci(tailDirect(k))} (${EN.num(events * tailDirect(k), 1)} a day)`, on(show, 'heavy') && `heavy tails ${EN.sci(heavySf(k))} (${EN.num(events * heavySf(k), 1)} a day)`]),
    ecdf: (x, F, P, show) => said(`x = ${EN.num(x, 3)}`, [on(show, 'empirical') && `empirical ${EN.num(F, 4)}`, on(show, 'normal') && `Φ ${EN.num(P, 4)}`, on(show, 'empirical') && on(show, 'normal') && `gap ${EN.num(Math.abs(F - P), 4)}`]),
    strip: (s, kind) => `From ${EN.sig(s.x0, 4)} to ${EN.sig(s.x1, 4)}: height ${EN.sig(s[kind], 5)}, minimum ${EN.sig(s.lower, 5)}, maximum ${EN.sig(s.upper, 5)}`,
    level: (y0, y1, measure, pieces) => `Band from ${EN.sig(y0, 4)} to ${EN.sig(y1, 4)}: f ≥ ${EN.sig(y1, 4)} over a length ${EN.sig(measure, 5)} (${pieces} ${pieces === 1 ? 'interval' : 'intervals'}), area ${EN.sig((y1 - y0) * measure, 5)}`,
    traffic: (y, set) => `Above ${EN.int(y)} Mb/s: ${EN.num(set.reduce((s, [a, b]) => s + b - a, 0) * 60, 1)} minutes${set.length ? `, ${set.map(([a, b]) => `${clock(a)}-${clock(b)}`).join(', ')}` : ''}`,
    distribution: (y, m) => `y = ${EN.sig(y, 4)}: f ≥ y over a length ${EN.sig(m, 5)}`,
    rearrangement: (s, sorted, original, show) => said(`s = ${EN.sig(s, 4)}`, [on(show, 'sorted') && `sorted ${EN.sig(sorted, 5)}`, on(show, 'original') && `original ${EN.sig(original, 5)}`]),
    duration: (h, v) => `${EN.num(h, 2)} hours a day above ${EN.int(v)} Mb/s`,
    compare: (r, show) => said(`n = K = ${EN.int(r.n)}`, [on(show, 'riemann') && `Riemann ${EN.err(r.errors.riemann)}`, on(show, 'lebesgue') && `Lebesgue ${EN.err(r.errors.lebesgue)}`, on(show, 'riemannGap') && `Riemann’s guarantee ${EN.err(r.gaps.riemann)}`, on(show, 'lebesgueGap') && `Lebesgue’s guarantee ${EN.err(r.gaps.lebesgue)}`]),
    estimates: (from, to, count, share) => `From ${EN.sig(from, 5)} to ${EN.sig(to, 5)}: ${EN.int(count)} estimates, ${EN.pct(share, 1)}`,
    cost: (n, r, l) => said(`${EN.int(n)} values of f, relative error`, [Number.isFinite(r) && `of Riemann ${EN.err(r)}`, Number.isFinite(l) && `of Lebesgue ${EN.err(l)}`]),
    thomae: (p, q, strips) => [`x = ${p}/${q}: Thomae's function is 1/${q} = ${EN.sig(1 / q, 4)}`, ...strips.map((st) => `in the strip from ${EN.num(st.from, 1)} to ${EN.num(st.to, 1)} the upper sum takes ${EN.sig(st.top, 4)}`)].join('; '),
    bell: (x, density, area) => `x = ${EN.num(x, 2)}: density φ(x) = ${EN.num(density, 4)}, area to the left Φ(x) = ${EN.num(area, 4)}`,
    series: (z, p, show) => said(`z = ${EN.plain(z)}, ${p.terms} terms`, [on(show, 'alternating') && `series of the notes ${EN.err(p.alternating)}`, on(show, 'bound') && `bound of the series of the notes ${EN.err(p.bound)}`, on(show, 'positive') && `positive series ${EN.err(p.positive)}`]),
    approximation: (z, as, zs, bound) => said(`z = ${EN.num(z, 2)}`, [as !== null && `error of 7.1.26 ${EN.sig(as, 3)}`, zs !== null && `error of 26.2.17 ${EN.sig(zs, 3)}`, bound !== null && `published bound ± ${EN.sig(bound, 3)}`]),
    methods: (z, list) => (list.length ? `z = ${EN.num(z, 1)}: ${list.map((m) => `${m.name}: ${EN.err(m.error)}`).join('; ')}` : null),
    mcPath: (p, exact, show) => said(`${EN.int(p.k)} points`, [on(show, 'estimate') && `estimate ${EN.sig(p.estimate, 6)} ± ${EN.sig(1.96 * p.se, 3)}`, on(show, 'exact') && `exact ${EN.sig(exact, 6)}`]),
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English: after extracting the archive it opens with a double click on index.html, even offline, with the same computations, charts and interactive examples. With node homework5.js it prints in the terminal the five rules, the table of the normal, the quantiles, the tails, the Riemann and Lebesgue sums of every function, Monte Carlo and the tests; --z, --mu, --sigma, --rule, --n, --function, --formula, --a, --b and --seed change the parameters.',
    contents: 'Contents: index.html, style.css, homework5.js (Riemann, Lebesgue, Dirichlet and Thomae with exact fractions, quadrature rules, series, continued fraction, the CDF, generators, statistics and charts), app.js (interface and texts), README.txt.',
    zip: 'Download homework5',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'The Riemann and Lebesgue integrals computed numerically, and the distribution function of the normal law.',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
    noscript: 'This program needs JavaScript.',
  },
};

const HW5_TEXTS = { it, en };

return { NOTES_URL, originalAssignment, HW5_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw5/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework5.js); i pezzi di pagina e chi costruisce i grafici
// sono quelli del kit (chartkit/kitPage.js). La build
// (build/homework-standalone.js) lo unisce a view.js, guides.js e texts.js in
// un unico app.js, uno script classico che si apre anche da file:// con un
// doppio clic su index.html.
//
// Da file:// i worker non partono: le simulazioni girano qui, a fette di
// pochi millisecondi, e la pagina resta reattiva mentre i numeri arrivano;
// intanto l'Esercizio 2 e gli esempi interattivi, che non ne hanno bisogno,
// funzionano gia'.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
const hw = Homework5;
const view = view$;
const { GUIDES } = guides$;
const { HW5_TEXTS, originalAssignment } = texts$;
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

const SLICES_MAX = 64;

const state = {
  lang: initialLanguage(),
  fields: { ...view.DEFAULT_INPUTS },
  // l'ultimo valore valido di ogni campo, e quelli dell'ultima simulazione partita
  params: { ...view.DEFAULT_PARAMS },
  target: { ...view.DEFAULT_PARAMS },
  // gli esempi e le scelte
  area: { ...view.AREA.defaults },
  infinityRule: 'gauss',
  alarm: { ...view.ALARM_DEFAULT },
  coins: 0,
  fnKey: 'square',
  custom: { ...view.DEFAULT_CUSTOM },
  validCustom: view.readCustom(view.DEFAULT_CUSTOM),
  riemannKind: 'midpoint',
  slices: { n: 4, K: 4 },
  histKey: 'unbounded',
  mc: { key: 'unbounded', draw: 0 },
};
let text = HW5_TEXTS[state.lang];
const regions = {};
const controls = { fields: {}, custom: {} };
let settling = null; // the fields have just changed: the simulation waits for them to stop

// I risultati gia' calcolati (gli ultimi), quelli mostrati e il calcolo in corso
const results = new Map();
const computation = { shown: null, error: null, running: null };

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
const { figure, tie } = chartMaker({ lib: hw, schedule: view.scheduleFrameJob, guides: GUIDES, lang: () => state.lang, palette });

/**
 * A table: column headers, then rows of cells, each { text | node, class?,
 * head?, title? } (head: a row header, th); `id` for a table tied to a chart
 * (view.LINKED_TABLES). `columns` gives the part of the chart each column
 * belongs to, and a row can have its own `part`: the legend of the chart
 * the table is tied to (tie) hides them with their curve.
 */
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
        row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { 'data-label': cell.head ? null : headers[i], class: cell.class || null, title: cell.title || null, 'data-part': columns[i] || null }, cell.node || cell.text)),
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

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  return h(
    'section',
    { class: 'section' },
    title('hw5-assignment', 0, text.sections.assignment),
    paras(text.assignment.intro),
    h(
      'details',
      { class: 'original', open: true },
      h('summary', { text: text.assignment.originalTitle }),
      h('p', { class: 'note', text: text.assignment.originalNote }),
      h(
        'blockquote',
        { lang: 'en' },
        originalAssignment().map((block) => {
          if (block.type === 'title') return h('p', null, h('strong', { text: block.text }));
          if (block.type === 'list') return h('ul', null, block.items.map((item) => h('li', { text: item })));
          if (block.type === 'link') return h('p', null, h('a', { href: block.href, target: '_blank', rel: 'noopener noreferrer', text: block.text }));
          return h('p', { text: block.text });
        }),
      ),
    ),
  );
}

// --- Prova: l'area sotto la campana -------------------------------------------------------

const tryArea = { fig: null, line: null, z: null, n: null };

function tryAreaBlock() {
  const T = text.tryArea;
  const F = text.fmt;
  const a = state.area;
  const st = view.areaState(a, F.decimal);
  tryArea.z = slider('hw5-area-z', T.zLabel(st.x, a.z), view.Z_STEPS, view.indexOfZ(a.z), (i) => {
    a.z = view.zOfIndex(i);
    updateArea();
  });
  tryArea.n = slider('hw5-area-n', T.nLabel(st.n, a.rule), view.AREA.nMax - 1, a.n - 1, (i) => {
    a.n = i + 1;
    updateArea();
  });
  tryArea.fig = figure('tryArea/area', T.chartTitle(st, a.rule), hw.drawQuadrature, st.chart, { tip: view.tips.area(st, text.tips), items: view.legends.area(text), handles: areaHandles(st) });
  tryArea.line = h('p', { class: 'caption line', 'aria-live': 'polite' });
  return h(
    'div',
    { class: 'try' },
    title('hw5-try-area', 2, text.sections.tryArea),
    paras(T.intro),
    choices('area-mu', T.muLabel, view.AREA.mus.map((m) => [m, F.plain(m)]), a.mu, (v) => {
      a.mu = v;
      updateArea();
    }),
    choices('area-sigma', T.sigmaLabel, view.AREA.sigmas.map((v) => [v, F.plain(v)]), a.sigma, (v) => {
      a.sigma = v;
      updateArea();
    }),
    choices('area-rule', T.ruleLabel, hw.RULES.map((r) => [r, text.ruleNames[r]]), a.rule, (v) => {
      a.rule = v;
      updateArea();
    }),
    choices('area-strategy', T.strategyLabel, view.AREA.strategies.map((s) => [s, T.strategies[s]]), a.strategy, (v) => {
      a.strategy = v;
      updateArea();
    }),
    h('div', { class: 'slider-row' }, tryArea.z.el, tryArea.n.el),
    h('div', { class: 'charts' }, tryArea.fig),
    tryArea.line,
  );
}

/** The point x as a line to drag on the chart, on the grid of the slider. */
function areaHandles(st) {
  const a = state.area;
  return {
    items: view.zHandle(st, a.mu, a.sigma, text.tryArea.handleLabel(st.x)),
    onChange: (id, v) => {
      a.z = view.zOfIndex(view.zIndexAt(v, a.mu, a.sigma));
      updateArea();
    },
  };
}

function updateArea() {
  const T = text.tryArea;
  const a = state.area;
  const st = view.areaState(a, text.fmt.decimal);
  tryArea.z.set(view.Z_STEPS, view.indexOfZ(a.z), T.zLabel(st.x, a.z));
  tryArea.n.set(view.AREA.nMax - 1, a.n - 1, T.nLabel(st.n, a.rule));
  refresh(tryArea.fig, T.chartTitle(st, a.rule), st.chart, view.tips.area(st, text.tips));
  tryArea.fig.kit.setHandles(areaHandles(st));
  tryArea.line.textContent = T.result(st, a.rule);
}

// --- 1.2 Le regole ---------------------------------------------------------------------------------

function rulesBlock() {
  const R = text.rules;
  const F = text.fmt;
  const rows = view.ruleRows();
  return [
    paras(R.intro),
    formulas(text.formulas.rules, R.formulasTitle),
    subtitle(R.tableTitle(view.RULES_N)),
    table(
      'discussion rules',
      [R.cols.rule, R.cols.n, R.cols.evaluations, R.cols.value, R.cols.error],
      rows.map((r) => ({ cells: [{ text: text.ruleNames[r.rule], head: true }, { text: String(r.n) }, { text: String(r.evaluations) }, { text: F.num(r.value, 15) }, { text: F.err(r.error) }] })),
    ),
    subtitle(R.gaussTitle),
    table(
      'compact gauss',
      [R.gaussCols.i, R.gaussCols.node, R.gaussCols.weight],
      view.gaussRows(5).map((r) => ({ cells: [{ text: String(r.i), head: true }, { text: F.num(r.node, 15) }, { text: F.num(r.weight, 15) }] })),
    ),
    paras(R.after(rows)),
  ];
}

// --- 1.3 Il -infinito ------------------------------------------------------------------------------

function updateInfinity() {
  const I = text.infinity;
  const F = text.fmt;
  const rule = state.infinityRule;
  const n = hw.STRATEGY_RULES.find((r) => r.rule === rule).n;
  const keys = ['symmetry', 'trunc4', 'trunc8', 'substitution'];
  fill(
    regions.infinity,
    subtitle(I.tableTitle(rule, n)),
    table(
      'discussion strategies',
      [I.cols.z, I.cols.reference, ...keys.map((k) => I.cols[k])],
      view.strategyTable(rule).map((r) => ({ cells: [{ text: F.plain(r.z), head: true }, { text: F.num(r.reference, 8) }, ...r.errors.map((e) => ({ text: F.err(e) }))] })),
    ),
    paras(I.after(view.strategyFacts())),
  );
}

// --- 1.4 La convergenza, 1.5 la tavola, 1.6 i quantili ---------------------------------------------------------

function convergenceBlock() {
  const C = text.convergence;
  const F = text.fmt;
  const study = hw.convergenceStudy();
  // una regola nascosta nella legenda sparisce anche dalle colonne della tabella
  const rules = table(
    'compact convergence',
    [C.cols.n, ...hw.RULES.map((r) => text.ruleNames[r])],
    study.rows.map((r) => ({ cells: [{ text: F.int(r.n), head: true }, ...hw.RULES.map((rule) => ({ text: r.errors[rule] === null ? '-' : F.err(r.errors[rule]) }))] })),
    view.LINKED_TABLES.convergence,
    [null, ...hw.RULES.map((_, i) => `series:${i}`)],
  );
  return [
    paras(C.intro),
    h(
      'div',
      { class: 'charts' },
      figure('convergence/errors', C.chartTitle(study.z), hw.drawLineChart, view.convergenceChart(study, F.decimal), { reveal: 160, tip: view.tips.convergence(study, text.tips), link: view.links.convergence, ...tie('convergence/errors', view.legends.convergence(text), rules) }),
    ),
    subtitle(C.tableTitle),
    h('div', { class: 'scroll' }, rules),
    paras(C.after(view.convergenceFacts(study))),
  ];
}

function zTableBlock() {
  const Z = text.table;
  const F = text.fmt;
  const zt = hw.zTable();
  return [
    paras(Z.intro),
    subtitle(Z.title(zt)),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact ztable',
        ['z', ...Array.from({ length: hw.ZTABLE.cols }, (_, c) => `${F.decimal}0${c}`)],
        zt.table.map((row) => ({
          cells: [{ text: F.num(row.row, 1), head: true }, ...row.cells.map((c) => (view.isMarkedZ(c.z) ? { text: F.num(c.value, 4), class: 'is-mark', title: `Φ(${F.num(c.z, 2)}) = ${F.num(c.value, 8)}` } : { text: F.num(c.value, 4) }))],
        })),
      ),
    ),
    paras(Z.after(zt)),
  ];
}

function quantilesBlock() {
  const Q = text.quantiles;
  const F = text.fmt;
  const rows = view.quantileRows();
  const steps = view.newtonRows();
  return [
    paras(Q.intro),
    formulas(text.formulas.newton, Q.formulasTitle),
    subtitle(Q.tableTitle),
    table(
      'discussion quantiles',
      [Q.cols.p, Q.cols.z, Q.cols.steps, Q.cols.reference, Q.cols.difference],
      rows.map((r) => ({ cells: [{ text: F.plain(r.p), head: true }, { text: F.num(r.z, 12) }, { text: String(r.steps) }, { text: F.num(r.reference, 12) }, { text: F.err(r.difference) }] })),
    ),
    subtitle(Q.newtonTitle(view.NEWTON_P)),
    table(
      'compact newton',
      [Q.newtonCols.k, Q.newtonCols.z, Q.newtonCols.F, Q.newtonCols.dz, Q.newtonCols.error],
      steps.map((r) => ({ cells: [{ text: String(r.k), head: true }, { text: F.num(r.z, 15) }, { text: F.num(r.F, 15) }, { text: F.sig(r.dz, 4) }, { text: F.err(r.error) }] })),
      view.LINKED_TABLES.newton,
    ),
    h('div', { class: 'charts' }, figure('quantiles/newton', Q.chartTitle, hw.drawLineChart, view.newtonChart(steps, F.decimal), { reveal: 320, tip: view.tips.newton(steps, text.tips), link: view.links.newton })),
    paras(Q.after(rows)),
  ];
}

// --- 1.7 Le code e la prova delle soglie ------------------------------------------------------------------------

function tailsBlock() {
  const T = text.tails;
  const F = text.fmt;
  const rows = hw.tailRows();
  const alarms = view.alarmRows();
  // nascondere una curva toglie dalla tabella il suo valore e il suo errore
  const tails = table(
    'compact tails',
    [T.cols.k, T.cols.reference, T.cols.subtraction, T.cols.subtractionError, T.cols.direct, T.cols.directError],
    rows.map((r) => ({ cells: [{ text: String(r.k), head: true }, { text: F.sci(r.reference, 2) }, { text: F.sci(r.subtraction, 2) }, { text: F.err(r.subtractionError), class: r.subtractionError > 1e-6 ? 'over' : null }, { text: F.sci(r.direct, 2) }, { text: F.err(r.directError) }] })),
    view.LINKED_TABLES.tails,
    [null, null, 'series:0', 'series:0', 'series:1', 'series:1'],
  );
  return [
    paras(T.intro),
    subtitle(T.tableTitle),
    tails,
    h('div', { class: 'charts' }, figure('tails/errors', T.chartTitle, hw.drawLineChart, view.tailChart(rows, F.decimal), { reveal: 200, tip: view.tips.tails(rows, text.tips), link: view.links.tails, ...tie('tails/errors', view.legends.tails(text), tails) })),
    paras(T.after(view.tailFacts(rows))),
    paras(T.alarmIntro),
    subtitle(T.alarmTitle),
    table(
      'discussion alarms',
      [T.alarmCols.k, T.alarmCols.normal, T.alarmCols.normalPerDay, T.alarmCols.heavy, T.alarmCols.heavyPerDay, T.alarmCols.ratio],
      alarms.map((r) => ({ cells: [{ text: String(r.k), head: true }, { text: F.sci(r.normal, 2) }, { text: F.sig(r.normalPerDay, 4) }, { text: F.sci(r.heavy, 2) }, { text: F.sig(r.heavyPerDay, 4) }, { text: F.num(r.ratio, 1) }] })),
    ),
    paras(T.alarmAfter(alarms)),
  ];
}

const tryAlarm = { fig: null, line: null, rate: null };

/** The accepted rate as a line to drag on the chart, among the rates of the choices. */
function alarmHandles(st) {
  return {
    items: view.rateHandle(st, text.tryAlarm.rates[state.alarm.rate]),
    onChange: (id, v) => {
      state.alarm.rate = view.rateAt(v, state.alarm.events);
      updateAlarm();
    },
  };
}

function tryAlarmBlock() {
  const T = text.tryAlarm;
  const F = text.fmt;
  const st = view.alarmState(state.alarm.events, state.alarm.rate);
  const data = view.alarmChart(st, F.decimal);
  tryAlarm.fig = figure('tryAlarm/tails', T.chartTitle, hw.drawLineChart, data, { tip: view.tips.alarm(st, data, text.tips), items: view.legends.alarm(text), handles: alarmHandles(st) });
  tryAlarm.line = h('p', { class: 'caption line', 'aria-live': 'polite', text: T.result(st) });
  return h(
    'div',
    { class: 'try' },
    title('hw5-try-alarm', 2, text.sections.tryAlarm),
    paras(T.intro),
    choices('alarm-events', T.eventsLabel, view.ALARM_EVENTS.map((e) => [e, F.events(e)]), state.alarm.events, (v) => {
      state.alarm.events = v;
      updateAlarm();
    }),
    (tryAlarm.rate = choices('alarm-rate', T.rateLabel, Object.keys(view.ALARM_RATES).map((r) => [r, T.rates[r]]), state.alarm.rate, (v) => {
      state.alarm.rate = v;
      updateAlarm();
    })),
    h('div', { class: 'charts' }, tryAlarm.fig),
    tryAlarm.line,
  );
}

function updateAlarm() {
  const T = text.tryAlarm;
  const st = view.alarmState(state.alarm.events, state.alarm.rate);
  const data = view.alarmChart(st, text.fmt.decimal);
  refresh(tryAlarm.fig, T.chartTitle, data, view.tips.alarm(st, data, text.tips));
  tryAlarm.fig.kit.setHandles(alarmHandles(st));
  tryAlarm.rate.set(state.alarm.rate);
  tryAlarm.line.textContent = T.result(st);
}

// --- 1.8 I dati, con i campi ---------------------------------------------------------------------------------

// i campi: chiave, nome nello stato, id, tastiera, sezione
const FIELDS = [
  ['seed', 'seedText', 'hw5-seed', 'numeric'],
  ['sample', 'sampleText', 'hw5-sample', 'numeric'],
  ['points', 'pointsText', 'hw5-points', 'numeric'],
  ['reps', 'repsText', 'hw5-reps', 'numeric'],
];

function fieldBlock(keys) {
  const D = text.data;
  const M = text.montecarlo;
  const labels = { seed: [D.seedLabel, D.seedHint], sample: [D.sampleLabel, D.sampleHint], points: [M.pointsLabel, M.pointsHint], reps: [M.repsLabel, M.repsHint] };
  return h(
    'div',
    { class: 'params' },
    FIELDS.filter(([key]) => keys.includes(key)).map(([key, name, id, mode]) => {
      const input = h('input', { id, type: 'text', inputmode: mode, ...PRIVATE_FIELD, maxlength: view.FIELD_LENGTH[key], 'aria-describedby': `${id}-help`, oninput: (e) => changeFields({ [name]: e.target.value.slice(0, view.FIELD_LENGTH[key]) }) });
      input.value = state.fields[name];
      const help = h('p', { id: `${id}-help`, class: 'note', text: labels[key][1] });
      controls.fields[key] = { input, help, hint: labels[key][1] };
      const extra = key === 'seed' ? h('button', { type: 'button', class: 'btn alt', text: D.randomSeed, onclick: () => changeFields({ seedText: String(hw.randomSeed()) }, true) }) : null;
      return h('div', { class: 'param' }, h('label', { for: id, text: labels[key][0] }), h('span', { class: 'param-row' }, input, extra), help);
    }),
  );
}

function dataBlock() {
  const D = text.data;
  regions.status = h('div');
  regions.data = h('div');
  return [paras(D.intro), h('p', { text: D.fieldsIntro }), fieldBlock(['seed', 'sample']), regions.status, regions.data];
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
  updateInputs();
}

function fieldError(r, key) {
  if (r.ok) return null;
  if (r.error === 'range') return text.data.errors.range(...hw.LIMITS[key]);
  const m = text.data.errors[r.error];
  return typeof m === 'function' ? m(r.text) : m;
}

/** A new simulation when the parameters settle. */
function scheduleComputation() {
  clearTimeout(settling);
  settling = setTimeout(() => {
    state.target = { ...state.params };
    startComputation();
    updateCoins();
    resetMc();
  }, 400);
}

/** The fields read again: errors, the last valid value of each, and a new simulation when they settle. */
function updateInputs() {
  const read = view.readInputs(state.fields);
  for (const [key] of FIELDS) {
    const field = controls.fields[key];
    if (!field) continue;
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
    scheduleComputation();
  }
  updateStatus();
}

/** Under the fields: the errors, the values in use, the simulation running or the time it took. */
function updateStatus() {
  const D = text.data;
  const read = view.readInputs(state.fields);
  const badge = view.inputBadge(state.params, D);
  const waiting = Boolean(computation.running) || view.paramsKey(state.params) !== view.paramsKey(state.target);
  const s = computation.shown;
  const stale = !view.allValid(read) && h('p', { class: 'stale', role: 'status', text: D.stale });
  const running = waiting && s && h('p', { class: 'stale', role: 'status', text: D.pending });
  const error = computation.error && h('p', { class: 'note', text: text.ui.error(computation.error) });
  fill(
    regions.status,
    stale,
    h('p', { class: badge.known ? 'badge-line is-task' : 'badge-line is-custom' }, h('span', { text: badge.text }), badge.restore && h('button', { type: 'button', class: 'btn alt', text: D.restore, onclick: restore })),
    running,
    error,
    s && !waiting && h('p', { class: 'note', role: 'status', text: D.run(s) }),
  );
  if (regions.mcStatus) fill(regions.mcStatus, !view.allValid(read) && h('p', { class: 'stale', role: 'status', text: D.stale }), waiting && s && h('p', { class: 'stale', role: 'status', text: D.pending }), computation.error && h('p', { class: 'note', text: text.ui.error(computation.error) }));
}

function updateData() {
  const D = text.data;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.data, pending());
    return;
  }
  const items = view.legends.ecdf(text);
  const normal = view.ecdfChart(s.normal, F.decimal);
  const heavy = view.ecdfChart(s.heavy, F.decimal);
  fill(
    regions.data,
    h(
      'div',
      { class: 'charts' },
      figure('data/normal', D.normalTitle(s.normal.n), hw.drawLineChart, normal, { wide: false, tip: view.tips.ecdf(normal, text.tips), items }),
      figure('data/heavy', D.heavyTitle(s.heavy.n), hw.drawLineChart, heavy, { wide: false, tip: view.tips.ecdf(heavy, text.tips), items }),
    ),
    tests('model', s),
    paras(D.after(s)),
  );
}

// --- 1.9 Le verifiche -------------------------------------------------------------------------------------

let checkRows = null;

function updateVerify() {
  const V = text.checks;
  if (!checkRows) {
    fill(regions.verify, h('p', { text: V.intro }), h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
    return;
  }
  const ok = checkRows.filter((r) => r.ok).length;
  fill(
    regions.verify,
    h('p', { text: V.intro }),
    check(ok === checkRows.length, V.summary(ok, checkRows.length)),
    h(
      'details',
      { class: 'details' },
      h('summary', { text: V.details(checkRows.length) }),
      ['quadrature', 'normal', 'cdf', 'integrals', 'generator'].map((group) => [
        subtitle(V.groups[group]),
        table(
          'discussion checks',
          [V.cols.check, V.cols.expected, V.cols.result],
          checkRows.filter((r) => r.group === group).map((r) => ({ cells: [{ text: r.name, head: true }, { node: h('code', { text: r.expected }) }, { node: h('span', { 'aria-label': r.ok ? V.ok : V.failed, text: r.ok ? '✓' : '✗' }), class: r.ok ? 'is-ok' : 'is-bad' }] })),
        ),
      ]),
    ),
  );
}

// ---------------------------------------------------------------------------
// Esercizio 1: le monete, le funzioni, Riemann, Lebesgue, i risultati, il
// confronto, i costi, Dirichlet e Thomae, il traffico, Monte Carlo
// ---------------------------------------------------------------------------

function exercise1Section() {
  const S = text.sections;
  regions.coins = h('div');
  regions.custom = h('div');
  regions.riemann = h('div');
  regions.lebesgue = h('div');
  regions.results = h('div');
  regions.compare = h('div');
  regions.efficiency = h('div');
  regions.mc = h('div');
  regions.mcStatus = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw5-exercise1', 0, S.exercise1),
    paras(text.exercise1.intro),
    title('hw5-idea', 1, S.idea),
    paras(text.idea.intro),
    h('div', { class: 'try' }, title('hw5-try-coins', 2, S.tryCoins), paras(text.tryCoins.intro), regions.coins),
    title('hw5-functions', 1, S.functions),
    functionsBlock(),
    title('hw5-riemann', 1, S.riemann),
    paras(text.riemann.intro),
    formulas(text.formulas.riemann, text.riemann.formulasTitle),
    choices('strip-height', text.riemann.kindLabel, hw.RIEMANN_KINDS.map((k) => [k, text.riemann.kinds[k]]), state.riemannKind, (k) => {
      state.riemannKind = k;
      updateRiemann();
    }),
    regions.riemann,
    title('hw5-lebesgue', 1, S.lebesgue),
    paras(text.lebesgue.intro),
    formulas(text.formulas.lebesgue, text.lebesgue.formulasTitle),
    regions.lebesgue,
    trySlicesBlock(),
    title('hw5-results', 1, S.results),
    paras(text.results.intro),
    regions.results,
    title('hw5-compare', 1, S.compare),
    paras(text.compare.intro),
    regions.compare,
    title('hw5-efficiency', 1, S.efficiency),
    paras(text.efficiency.intro),
    regions.efficiency,
    title('hw5-pathological', 1, S.pathological),
    pathologicalBlock(),
    title('hw5-traffic', 1, S.traffic),
    trafficBlock(),
    title('hw5-montecarlo', 1, S.montecarlo),
    paras(text.montecarlo.intro),
    formulas(text.formulas.montecarlo, text.montecarlo.formulasTitle),
    h('p', { text: text.montecarlo.fieldsIntro }),
    fieldBlock(['points', 'reps']),
    regions.mcStatus,
    regions.mc,
    tryMcBlock(),
  );
}

// The comparison of the reader's function, computed once for sections 1.5 - 1.7.
let customStudyCache = { spec: null, study: null };

function customStudy() {
  if (state.fnKey !== hw.CUSTOM) return null;
  const { spec } = current();
  if (customStudyCache.spec !== spec) customStudyCache = { spec, study: hw.comparisonStudy(spec) };
  return customStudyCache.study;
}

// --- 1.5 I risultati -----------------------------------------------------------------------------------------

function updateResultsTable() {
  const R = text.results;
  const s = computation.shown;
  const rows = view.resultsRows(s, customStudy(), view.pathological());
  fill(
    regions.results,
    !s && pending(),
    subtitle(R.tableTitle),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact results',
        [R.cols.name, R.cols.integral, R.cols.riemann, R.cols.lebesgue, R.cols.riemannError, R.cols.lebesgueError, R.cols.verdict],
        rows.map((r) => ({ cells: [{ text: text.functionNames[r.key], head: true }, { text: R.integralCell(r) }, { text: R.riemannCell(r) }, { text: R.lebesgueCell(r) }, { text: R.errorCell(r.errors.riemann) }, { text: R.errorCell(r.errors.lebesgue) }, { text: R.verdicts[r.verdict] }] })),
      ),
    ),
    s && paras(R.after(rows)),
  );
}

// --- 1.7 Quanto costano -----------------------------------------------------------------------------------

let efficiencyCache = { study: null, result: null };

function updateEfficiency() {
  const E = text.efficiency;
  const F = text.fmt;
  const s = computation.shown;
  let study = null;
  if (state.fnKey === hw.CUSTOM) {
    const cs = customStudy();
    if (efficiencyCache.study !== cs) efficiencyCache = { study: cs, result: hw.efficiencyStudy(current().spec, cs.reference) };
    study = efficiencyCache.result;
  } else if (s) {
    study = s.efficiency[state.fnKey];
  }
  const rows = s ? view.efficiencyRows(s) : null;
  // le due curve sono le colonne Riemann e Lebesgue della tabella
  const costs = rows
    ? table(
        'compact efficiency',
        [E.cols.name, E.cols.target, E.cols.riemann, E.cols.lebesgue],
        rows.flatMap((r) => r.targets.map((t) => ({ cells: [{ text: text.functionNames[r.key], head: true }, { text: F.pow(Math.round(Math.log10(t.target))) }, { text: E.cell(t.riemann, 'riemann') }, { text: E.cell(t.lebesgue, 'lebesgue') }] }))),
        null,
        [null, null, 'series:0', 'series:1'],
      )
    : null;
  const errors = study && view.efficiencyChart(study, F.decimal);
  fill(
    regions.efficiency,
    !errors
      ? pending()
      : h('div', { class: 'charts' }, figure('efficiency/cost', E.chartTitle(text.functionNames[state.fnKey]), hw.drawLineChart, errors, { reveal: 200, tip: view.tips.cost(errors, text.tips), ...tie('efficiency/cost', view.legends.cost(text), costs) })),
    rows && [
      subtitle(E.tableTitle),
      h('div', { class: 'scroll' }, costs),
      paras(E.after(view.efficiencyFacts(s))),
    ],
  );
}

// --- 1.8 Dirichlet e Thomae --------------------------------------------------------------------------------

function pathologicalBlock() {
  const P = text.pathological;
  const F = text.fmt;
  const study = view.pathological();
  const threads = view.thomaeChart(F.decimal);
  return [
    paras(P.intro),
    table(
      'discussion dirichlet',
      [P.cols.number, P.cols.fraction, P.cols.value],
      view.DIRICHLET_NUMBERS.map((d) => {
        const f = hw.exactFraction(d.value);
        return { cells: [{ text: P.numbers[d.key], head: true }, { node: h('code', { text: `${f.numerator}/2^${f.power}` }) }, { text: '1' }] };
      }),
    ),
    h('p', { text: P.thomaeIntro }),
    h('div', { class: 'charts' }, figure('pathological/threads', P.chartTitle(view.thomaeUpper()), hw.drawHistogram, threads, { tip: view.tips.thomae(threads, text.tips), items: view.legends.thomae(text) })),
    subtitle(P.tableTitle),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact thomae',
        [P.thomaeCols.n, P.thomaeCols.rational, P.thomaeCols.irrational, P.thomaeCols.lower, P.thomaeCols.upper, P.thomaeCols.doubles],
        study.thomae.map((r) => ({ cells: [{ text: F.int(r.n), head: true }, { text: F.sig(r.rational, 4) }, { text: F.int(r.irrational) }, { text: F.int(r.lower) }, { text: F.sig(r.upper, 4) }, { text: F.sig(r.doubles, 4) }] })),
      ),
    ),
    paras(P.after(study)),
  ];
}

// ---------------------------------------------------------------------------
// Esercizio 2: Liouville, erf, l'area, le regole, il -infinito, la
// convergenza, le serie, le approssimazioni, il metodo, il riferimento, il
// confronto, la tavola, i quantili, le code e i dati
// ---------------------------------------------------------------------------

function exercise2Section() {
  const S = text.sections;
  const F = text.fmt;
  regions.infinity = h('div');
  regions.ours = h('div');
  regions.methods = h('div');
  const bell = view.bellChart(F.decimal);
  return h(
    'section',
    { class: 'section' },
    title('hw5-exercise2', 0, S.exercise2),
    paras(text.exercise2.intro),
    title('hw5-liouville', 1, S.liouville),
    liouvilleBlock(),
    title('hw5-erf', 1, S.erf),
    erfBlock(),
    title('hw5-area', 1, S.area),
    paras(text.area.intro),
    formulas(text.formulas.cdf),
    h('div', { class: 'charts' }, figure('area/bell', text.area.chartTitle, hw.drawQuadrature, bell, { tip: view.tips.bell(bell, text.tips), items: view.legends.bell(text) })),
    tryAreaBlock(),
    title('hw5-rules', 1, S.rules),
    rulesBlock(),
    title('hw5-infinity', 1, S.infinity),
    paras(text.infinity.intro),
    formulas(text.formulas.strategies, text.infinity.formulasTitle),
    choices('infinity-rule', text.infinity.chooseLabel, hw.STRATEGY_RULES.map((r) => [r.rule, text.ruleNames[r.rule]]), state.infinityRule, (rule) => {
      state.infinityRule = rule;
      updateInfinity();
    }),
    regions.infinity,
    title('hw5-convergence', 1, S.convergence),
    convergenceBlock(),
    title('hw5-series', 1, S.series),
    seriesBlock(),
    title('hw5-approximations', 1, S.approximations),
    approximationsBlock(),
    title('hw5-ours', 1, S.ours),
    regions.ours,
    title('hw5-reference', 1, S.reference),
    referenceBlock(),
    title('hw5-methods', 1, S.methods),
    paras(text.methods.intro),
    regions.methods,
    title('hw5-table', 1, S.table),
    zTableBlock(),
    title('hw5-quantiles', 1, S.quantiles),
    quantilesBlock(),
    title('hw5-tails', 1, S.tails),
    tailsBlock(),
    tryAlarmBlock(),
    title('hw5-data', 1, S.data),
    dataBlock(),
  );
}

function checksSection() {
  regions.verify = h('div');
  return h('section', { class: 'section' }, title('hw5-checks', 0, text.sections.checks), regions.verify);
}

// --- 2.1 Liouville e 2.2 erf ---------------------------------------------------------------------------------

function liouvilleBlock() {
  const L = text.liouville;
  const F = text.fmt;
  const rows = hw.liouvilleRows();
  return [
    paras(L.intro),
    formulas(L.formulas),
    subtitle(L.tableTitle),
    h('div', { class: 'scroll' }, table('compact liouville', [L.cols.x, L.cols.S, L.cols.ratio, L.cols.degree], rows.map((r) => ({ cells: [{ text: F.int(r.x), head: true }, { text: r.S >= 1e5 ? F.sci(r.S, 6) : F.sig(r.S, 7) }, { text: F.num(r.ratio, 6) }, { text: F.num(r.degree, 2) }] })))),
    paras(L.after(rows)),
  ];
}

function erfBlock() {
  const E = text.erf;
  const F = text.fmt;
  const rows = hw.empiricalRuleRows();
  return [
    paras(E.intro),
    formulas(E.formulas),
    subtitle(E.tableTitle),
    h('div', { class: 'scroll' }, table('compact erf', [E.cols.k, E.cols.value, E.cols.reference, E.cols.rounded], rows.map((r) => ({ cells: [{ text: String(r.k), head: true }, { text: F.num(r.value, 16) }, { text: F.num(r.reference, 16) }, { text: F.num(r.rounded, 4) }] })))),
    paras(E.after(rows)),
  ];
}

// --- 2.7 - 2.11 --------------------------------------------------------------------------------------------

const series = { fig: null, z: view.SERIES_CHOICES[2] };

function seriesBlock() {
  const S = text.series;
  const F = text.fmt;
  const rows = hw.seriesRows();
  // la serie degli appunti ha quattro colonne, quella a termini positivi due; il limite non ne ha
  const terms = table(
    'compact series',
    [S.cols.z, S.cols.altTerms, S.cols.largest, S.cols.lost, S.cols.altError, S.cols.posTerms, S.cols.posError],
    rows.map((r) => ({ cells: [{ text: String(r.z), head: true }, { text: String(r.alternating.terms) }, { text: F.sci(r.alternating.largest) }, { text: F.num(r.alternating.lost, 1) }, { text: F.err(r.alternating.error) }, { text: String(r.positive.terms) }, { text: F.err(r.positive.error) }] })),
    null,
    [null, 'series:0', 'series:0', 'series:0', 'series:0', 'series:2', 'series:2'],
  );
  const errors = view.seriesChart(series.z, F.decimal);
  series.fig = figure('series/errors', S.chartTitle(series.z), hw.drawLineChart, errors, { reveal: 50, tip: view.tips.series(errors, text.tips), ...tie('series/errors', view.legends.series(text), terms) });
  return [
    paras(S.intro),
    formulas(S.formulas),
    subtitle(S.tableTitle),
    h('div', { class: 'scroll' }, terms),
    choices('series-z', S.chooseLabel, view.SERIES_CHOICES.map((v) => [v, F.plain(v)]), series.z, (z) => {
      series.z = z;
      const data = view.seriesChart(z, F.decimal);
      refresh(series.fig, S.chartTitle(z), data, view.tips.series(data, text.tips));
    }),
    h('div', { class: 'charts' }, series.fig),
    paras(S.after(rows)),
  ];
}

function approximationsBlock() {
  const A = text.approximations;
  const errors = view.approximationChart(text.fmt.decimal);
  return [
    paras(A.intro),
    h('div', { class: 'charts' }, figure('approximations/errors', A.chartTitle, hw.drawLineChart, errors, { tip: view.tips.approximation(errors, text.tips), items: view.legends.approximation(text) })),
    paras(A.after(view.approximationFacts())),
  ];
}

function updateOurs() {
  const O = text.ours;
  const facts = view.methodsFacts(computation.shown);
  fill(regions.ours, paras(O.intro(facts)), formulas(O.formulas), paras(O.after(facts)));
}

function referenceBlock() {
  const R = text.reference;
  const F = text.fmt;
  const { rows, nist } = view.referenceFacts();
  return [
    paras(R.intro),
    h('p', null, h('a', { href: hw.NIST_URL, target: '_blank', rel: 'noopener noreferrer', text: R.link })),
    subtitle(R.tableTitle),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact reference',
        [R.cols.z, R.cols.nist, R.cols.mpmath, R.cols.ours, R.cols.error, R.cols.nistError],
        rows.map((r) => ({
          class: nist.mismatches.some((m) => m.z === r.z) ? 'misprint' : null,
          cells: [{ text: F.plain(r.z), head: true }, { text: r.nist === null ? '-' : F.num(r.nist, 5) }, { text: F.sig(r.mpmath, 16) }, { text: F.sig(r.value, 16) }, { text: F.err(r.error) }, { text: r.nistError === null ? '-' : F.err(r.nistError) }],
        })),
      ),
    ),
    h('p', { text: R.nist(nist) }),
    nist.mismatches.map((m) => h('p', { text: R.mismatch(m) })),
    paras(R.after(rows)),
  ];
}

function updateMethods() {
  const M = text.methods;
  const F = text.fmt;
  const s = computation.shown;
  const rows = view.methodsRows(s);
  // ogni metodo e' una curva del grafico e una riga della tabella: nascosto nella legenda, sparisce da entrambi
  const methods = table(
    'compact methods',
    [M.cols.method, M.cols.absolute, M.cols.relative, M.cols.exp, M.cols.terms, M.cols.time],
    rows.map((r) => ({ class: r.key === 'ours' ? 'ours' : null, part: `series:${hw.CDF_METHODS.indexOf(r.key)}`, cells: [{ text: text.methodNames[r.key], head: true }, { text: F.err(r.absolute) }, { text: M.relativeCell(r.relative) }, { text: F.int(r.exp) }, { text: r.terms ? F.int(r.terms) : '-' }, { text: M.timeCell(r.time) }] })),
  );
  const errors = view.methodsChart(F.decimal);
  fill(
    regions.methods,
    subtitle(M.tableTitle),
    h('div', { class: 'scroll' }, methods),
    !s && pending(),
    h('div', { class: 'charts' }, figure('methods/errors', M.chartTitle, hw.drawLineChart, errors, { tip: view.tips.methods(errors, text.tips, text.methodNames), ...tie('methods/errors', view.legends.methods(text), methods) })),
    paras(M.after(view.methodsFacts(s))),
  );
}

// --- Prova: le monete ------------------------------------------------------------------------------------

const coinClass = (cents) => (cents < 10 ? 'is-copper' : cents < 100 ? 'is-gold' : 'is-bimetal');

function updateCoins() {
  const T = text.tryCoins;
  const F = text.fmt;
  const hand = hw.handful(state.target.seed, state.coins);
  fill(
    regions.coins,
    subtitle(T.orderTitle),
    h('ol', { class: 'coins' }, hand.coins.map((c, i) => h('li', null, h('span', { class: `coin ${coinClass(c)}`, text: T.coinLabel(c) }), h('small', { text: F.euro(hand.running[i]) })))),
    h('p', { class: 'note', text: T.running(hand.total) }),
    subtitle(T.groupTitle),
    h('ul', { class: 'coin-groups' }, hand.groups.map((g) => h('li', null, h('span', { class: `coin ${coinClass(g.value)}`, text: T.coinLabel(g.value) }), h('span', { text: T.groupLine(g) })))),
    h('p', { class: 'caption line', 'aria-live': 'polite', text: T.total(hand) }),
    h('button', { type: 'button', class: 'btn', text: T.another, onclick: () => {
      state.coins += 1;
      updateCoins();
    } }),
  );
}

// --- 2.2 Le funzioni, e quella scritta da chi legge ------------------------------------------------------------------

function functionsBlock() {
  const Fn = text.functions;
  const F = text.fmt;
  return [
    paras(Fn.intro),
    subtitle(Fn.tableTitle),
    table(
      'discussion functions',
      [Fn.cols.name, Fn.cols.interval, Fn.cols.formula, Fn.cols.integral, Fn.cols.feature],
      hw.FUNCTIONS.map((key) => {
        const d = hw.FUNCTION_DEFS[key];
        return { cells: [{ text: text.functionNames[key], head: true }, { text: `[${F.plain(d.a)}, ${F.plain(d.b)}]` }, { node: h('code', { text: d.formula }) }, { text: F.sig(d.exact, 12) }, { text: Fn.features[key] }] };
      }),
    ),
    choices('function', Fn.chooseLabel, view.FUNCTION_KEYS.map((k) => [k, text.functionNames[k]]), state.fnKey, (k) => {
      state.fnKey = k;
      updateCustom();
      updateFunctionSections();
    }),
    regions.custom,
  ];
}

// il messaggio di un errore della formula: una frase fissa o costruita dall'errore
function formulaMessage(result) {
  const m = text.functions.errors[result.error];
  return typeof m === 'function' ? m(result) : m;
}

function customField(key, id, label, hint, maxLength, mode, wide = false) {
  const input = h('input', { id, type: 'text', inputmode: mode, ...PRIVATE_FIELD, maxlength: maxLength, 'aria-describedby': `${id}-help`, oninput: (e) => changeCustom({ [key]: e.target.value.slice(0, maxLength) }) });
  input.value = state.custom[key];
  const help = h('p', { id: `${id}-help`, class: 'note', text: hint });
  controls.custom[key] = { input, help, hint };
  return h('div', { class: wide ? 'param param-wide' : 'param' }, h('label', { for: id, text: label }), h('span', { class: 'param-row' }, input), help);
}

/** The block of the reader's function: built once when it is chosen, then only its messages change. */
function updateCustom() {
  const Fn = text.functions;
  if (state.fnKey !== hw.CUSTOM) {
    fill(regions.custom);
    controls.custom = {};
    return;
  }
  regions.customNote = h('div');
  fill(
    regions.custom,
    h(
      'div',
      { class: 'custom' },
      subtitle(Fn.customTitle),
      h(
        'div',
        { class: 'params' },
        customField('formula', 'hw5-formula', Fn.formulaLabel, Fn.formulaHint, hw.FORMULA_MAX, 'text', true),
        customField('aText', 'hw5-a', Fn.aLabel, '', view.RANGE_LENGTH, 'decimal'),
        customField('bText', 'hw5-b', Fn.bLabel, '', view.RANGE_LENGTH, 'decimal'),
      ),
      regions.customNote,
    ),
  );
  updateCustomMessages();
}

function changeCustom(patch) {
  Object.assign(state.custom, patch);
  const read = view.readCustom(state.custom);
  const before = state.validCustom;
  if (read.ok) state.validCustom = read;
  updateCustomMessages();
  if (state.validCustom !== before) updateFunctionSections();
}

function updateCustomMessages() {
  const Fn = text.functions;
  const read = view.readCustom(state.custom);
  const keyOf = { formula: 'formula', a: 'aText', b: 'bText' };
  for (const [key, field] of Object.entries(controls.custom)) {
    const error = !read.ok && keyOf[read.field] === key ? formulaMessage(read) : null;
    field.input.setAttribute('aria-invalid', String(Boolean(error)));
    field.help.className = error ? 'field-error' : 'note';
    field.help.textContent = error || field.hint;
  }
  const changed = state.custom.formula !== view.DEFAULT_CUSTOM.formula || state.custom.aText !== view.DEFAULT_CUSTOM.aText || state.custom.bText !== view.DEFAULT_CUSTOM.bText;
  const note = read.ok ? Fn.customNote(read) : '';
  fill(
    regions.customNote,
    !read.ok && h('p', { class: 'stale', role: 'status', text: Fn.stale }),
    note && h('p', { class: 'note', text: note }),
    changed && h('button', { type: 'button', class: 'btn alt', text: Fn.restore, onclick: () => {
      state.custom = { ...view.DEFAULT_CUSTOM };
      for (const [key, field] of Object.entries(controls.custom)) field.input.value = state.custom[key];
      changeCustom({});
    } }),
  );
}

// --- La funzione scelta: Riemann, Lebesgue, la prova e il confronto ----------------------------------------------------

let specCache = { key: null, custom: null, spec: null, reference: null };

/** The function of Exercise 1 and its reference integral, computed again only when the choice changes. */
function current() {
  if (specCache.key !== state.fnKey || specCache.custom !== state.validCustom) {
    const spec = view.specOf(state.fnKey, state.validCustom);
    specCache = { key: state.fnKey, custom: state.validCustom, spec, reference: view.referenceOf(spec) };
  }
  return specCache;
}

function updateFunctionSections() {
  updateRiemann();
  updateLebesgue();
  updateSlices();
  updateResultsTable();
  updateCompare();
  updateEfficiency();
}

const sumCells = (r, keys, F) => keys.map((k) => ({ text: k === 'gap' ? F.err(r[k]) : F.sig(r[k], 9) }));

function updateRiemann() {
  const R = text.riemann;
  const F = text.fmt;
  const { spec, reference } = current();
  const kind = state.riemannKind;
  const name = text.functionNames[state.fnKey];
  const chart = view.integralChart(spec, 'riemann', { n: 10, kind, exact: reference.value }, F.decimal);
  const rows = view.riemannRows(spec);
  const keys = ['left', 'right', 'midpoint', 'lower', 'upper', 'gap'];
  fill(
    regions.riemann,
    h('div', { class: 'charts' }, figure('riemann/strips', R.chartTitle(name, 10, kind), hw.drawIntegral, chart.chart, { tip: view.tips.strip(chart.chart, text.tips), items: view.legends.riemann(text) })),
    subtitle(R.tableTitle(reference)),
    table('discussion sums', [R.cols.n, ...keys.map((k) => R.cols[k])], rows.map((r) => ({ cells: [{ text: String(r.n), head: true }, ...sumCells(r, keys, F)] }))),
    h('p', { class: 'note', text: R.note }),
    paras(R.after(rows, state.fnKey)),
  );
}

function updateLebesgue() {
  const L = text.lebesgue;
  const F = text.fmt;
  const { spec, reference } = current();
  const name = text.functionNames[state.fnKey];
  const chart = view.integralChart(spec, 'lebesgue', { K: 10, exact: reference.value }, F.decimal);
  const rows = view.lebesgueRows(spec);
  const keys = ['lower', 'upper', 'midpoint', 'gap'];
  const dist = view.distributionChart(spec, F.decimal);
  const rear = view.rearrangementChart(spec, F.decimal);
  fill(
    regions.lebesgue,
    h('div', { class: 'charts' }, figure('lebesgue/layers', L.chartTitle(name, 10), hw.drawIntegral, chart.chart, { tip: view.tips.level(chart.chart, text.tips), items: view.legends.lebesgue(text) })),
    subtitle(L.tableTitle(reference)),
    table('discussion sums', [L.cols.K, ...keys.map((k) => L.cols[k])], rows.map((r) => ({ cells: [{ text: String(r.K), head: true }, ...sumCells(r, keys, F)] }))),
    state.fnKey === 'unbounded' && h('p', { class: 'note', text: L.capNote(spec.cap, 2 - 1 / spec.cap) }),
    h(
      'div',
      { class: 'charts' },
      figure('lebesgue/measures', L.distributionTitle, hw.drawLineChart, dist, { wide: false, tip: view.tips.distribution(dist, text.tips) }),
      figure('lebesgue/rearranged', L.rearrangementTitle, hw.drawLineChart, rear.chart, { wide: false, tip: view.tips.rearrangement(rear.chart, text.tips), items: view.legends.rearrangement(text) }),
    ),
    paras(L.after(rows, state.fnKey)),
  );
}

const trySlices = { riemann: null, lebesgue: null, n: null, K: null, play: null, line: null };
const tryMc = { fig: null, play: null, line: null, run: null };

/** What goes on by itself: the strips and the layers, one more of each at a time, and the path of the live estimate. */
const players = {
  slices: ticker({
    delay: 380,
    step() {
      const { slices } = state;
      slices.n = Math.min(SLICES_MAX, slices.n + 1);
      slices.K = Math.min(SLICES_MAX, slices.K + 1);
      return slices.n < SLICES_MAX || slices.K < SLICES_MAX;
    },
    rewind() {
      const { slices } = state;
      if (slices.n >= SLICES_MAX && slices.K >= SLICES_MAX) Object.assign(slices, { n: 1, K: 1 });
    },
    update: () => updateSlices(),
  }),
  mc: indexPlayer({ last: () => tryMc.run.path.length, fallback: () => 0, delay: 160, update: () => updateTryMc() }),
};

function trySlicesBlock() {
  const T = text.trySlices;
  regions.slicesCharts = h('div', { class: 'charts' });
  trySlices.n = slider('hw5-slices-n', T.nLabel(state.slices.n), SLICES_MAX - 1, state.slices.n - 1, (i) => {
    players.slices.stop();
    state.slices.n = i + 1;
    updateSlices();
  });
  trySlices.K = slider('hw5-slices-k', T.kLabel(state.slices.K), SLICES_MAX - 1, state.slices.K - 1, (i) => {
    players.slices.stop();
    state.slices.K = i + 1;
    updateSlices();
  });
  trySlices.play = h('button', { type: 'button', class: 'btn', 'data-control': 'slices-play', text: T.play, onclick: players.slices.toggle });
  trySlices.line = h('p', { class: 'caption line', 'aria-live': 'polite' });
  trySlices.riemann = null;
  trySlices.lebesgue = null;
  return h(
    'div',
    { class: 'try' },
    title('hw5-try-slices', 2, text.sections.trySlices),
    paras(T.intro),
    h('div', { class: 'slider-row' }, trySlices.n.el, trySlices.K.el, trySlices.play),
    regions.slicesCharts,
    trySlices.line,
  );
}

function updateSlices() {
  const T = text.trySlices;
  const F = text.fmt;
  const { spec, reference } = current();
  const { n, K } = state.slices;
  const r = view.integralChart(spec, 'riemann', { n, kind: 'midpoint', exact: reference.value }, F.decimal);
  const l = view.integralChart(spec, 'lebesgue', { K, exact: reference.value }, F.decimal);
  if (trySlices.riemann) {
    refresh(trySlices.riemann, T.riemannTitle(n), r.chart, view.tips.strip(r.chart, text.tips));
    refresh(trySlices.lebesgue, T.lebesgueTitle(K), l.chart, view.tips.level(l.chart, text.tips));
  } else {
    trySlices.riemann = figure('trySlices/strips', T.riemannTitle(n), hw.drawIntegral, r.chart, { wide: false, tip: view.tips.strip(r.chart, text.tips), items: view.legends.riemann(text) });
    trySlices.lebesgue = figure('trySlices/layers', T.lebesgueTitle(K), hw.drawIntegral, l.chart, { wide: false, tip: view.tips.level(l.chart, text.tips), items: view.legends.lebesgue(text) });
    fill(regions.slicesCharts, trySlices.riemann, trySlices.lebesgue);
  }
  trySlices.n.set(SLICES_MAX - 1, n - 1, T.nLabel(n));
  trySlices.K.set(SLICES_MAX - 1, K - 1, T.kLabel(K));
  trySlices.play.textContent = players.slices.playing() ? T.pause : T.play;
  trySlices.line.setAttribute('aria-live', players.slices.playing() ? 'off' : 'polite');
  trySlices.line.textContent = T.values(r.sums, l.sums, reference);
}

function updateCompare() {
  const C = text.compare;
  const F = text.fmt;
  const s = computation.shown;
  const name = text.functionNames[state.fnKey];
  // the nine functions come with the simulation; the reader's one is compared here
  const study = state.fnKey === hw.CUSTOM ? customStudy() : s ? s.compare[state.fnKey] : null;
  const summary = s ? view.summaryRows(s) : null;
  // le quattro curve sono le quattro colonne della tabella, nello stesso ordine
  const compared = study
    ? table(
        'compact compare',
        [C.cols.n, C.cols.riemann, C.cols.lebesgue, C.cols.riemannGap, C.cols.lebesgueGap],
        study.rows.map((r) => ({
          cells: [
            { text: F.int(r.n), head: true },
            { text: F.err(r.errors.riemann), class: r.errors.riemann < r.errors.lebesgue ? 'win' : null },
            { text: F.err(r.errors.lebesgue), class: r.errors.lebesgue < r.errors.riemann ? 'win' : null },
            { text: F.err(r.gaps.riemann) },
            { text: F.err(r.gaps.lebesgue) },
          ],
        })),
        view.LINKED_TABLES.compare,
        [null, 'series:0', 'series:1', 'series:2', 'series:3'],
      )
    : null;
  fill(
    regions.compare,
    state.fnKey === hw.CUSTOM && h('p', { class: 'note', text: C.customPending }),
    !study
      ? pending()
      : [
        h(
          'div',
          { class: 'charts' },
          figure('compare/errors', C.chartTitle(name), hw.drawLineChart, view.compareChart(study, F.decimal), {
            reveal: 380,
            tip: view.tips.compare(study, text.tips),
            link: view.links.compare,
            ...tie('compare/errors', view.legends.compare(text), compared),
          }),
        ),
        subtitle(C.tableTitle),
        h(
          'div',
          { class: 'scroll' },
          compared,
        ),
        paras(C.after(view.compareFacts(study), name)),
      ],
    summary && [
      subtitle(C.summaryTitle),
      table(
        'discussion summary-compare',
        [C.summaryCols.name, C.summaryCols.riemannSmall, C.summaryCols.lebesgueSmall, C.summaryCols.riemannLarge, C.summaryCols.lebesgueLarge, C.summaryCols.orderRiemann, C.summaryCols.orderLebesgue, C.summaryCols.winner],
        summary.map((r) => ({ cells: [{ text: text.functionNames[r.key], head: true }, { text: F.err(r.small.riemann) }, { text: F.err(r.small.lebesgue) }, { text: F.err(r.large.riemann) }, { text: F.err(r.large.lebesgue) }, { text: C.orderCell(r.orders.riemann) }, { text: C.orderCell(r.orders.lebesgue) }, { text: r.winner === 'lebesgue' ? 'Lebesgue' : 'Riemann' }] })),
      ),
      paras(C.summaryAfter(summary)),
    ],
  );
}

// --- 2.6 Il traffico ---------------------------------------------------------------------------------------

function trafficBlock() {
  const T = text.traffic;
  const F = text.fmt;
  const report = hw.trafficReport();
  const chart = view.trafficChart(report, F.decimal);
  const duration = view.durationChart(F.decimal);
  return [
    paras(T.intro),
    h('div', { class: 'charts' }, figure('traffic/day', T.chartTitle, hw.drawIntegral, chart, { tip: view.tips.traffic(chart, text.tips), items: view.legends.traffic(text) })),
    subtitle(T.tableTitle),
    table(
      'discussion traffic',
      [T.cols.y, T.cols.hours, T.cols.minutes, T.cols.when],
      report.rows.map((r) => ({ cells: [{ text: F.int(r.y), head: true }, { text: F.num(r.hours, 3) }, { text: F.num(r.hours * 60, 1) }, { text: r.intervals.map(([a, b]) => `${view.clock(a)}-${view.clock(b)}`).join(', ') }] })),
    ),
    h('div', { class: 'charts' }, figure('traffic/duration', T.durationTitle, hw.drawLineChart, duration, { tip: view.tips.duration(duration, text.tips), items: view.legends.duration(text, duration) })),
    paras(T.after(report)),
  ];
}

// --- 2.7 Monte Carlo e la prova dal vivo ----------------------------------------------------------------------

function updateMc() {
  const M = text.montecarlo;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.mc, pending());
    return;
  }
  const hist = view.mcHistogram(s, state.histKey, F.decimal);
  fill(
    regions.mc,
    subtitle(M.tableTitle(s)),
    table(
      'discussion mc',
      [M.cols.name, M.cols.exact, M.cols.mean, M.cols.sd, M.cols.se, M.cols.coverage],
      view.mcRows(s).map((r) => ({ cells: [{ text: text.functionNames[r.key], head: true }, { text: F.sig(r.exact, 8) }, { text: F.sig(r.mean, 8) }, { text: F.sig(r.sd, 4) }, { text: F.sig(r.meanSe, 4) }, { text: F.pct(r.coverage, 1), class: r.coverageTest.verdict === 'reject' ? 'over' : null }] })),
    ),
    choices('mc-function', M.chooseLabel, hw.FUNCTIONS.map((k) => [k, text.functionNames[k]]), state.histKey, (k) => {
      state.histKey = k;
      updateMc();
    }),
    h('div', { class: 'charts' }, figure('montecarlo/hist', M.histogramTitle(text.functionNames[state.histKey], s), hw.drawHistogram, hist, { tip: view.tips.histogram(hist, text.tips), items: view.legends.estimates(text) })),
    tests('coverage', s),
    paras(M.after(s)),
  );
}

function tryMcBlock() {
  const T = text.tryMc;
  regions.tryMcChoice = h('div');
  tryMc.play = h('button', { type: 'button', class: 'btn', 'data-control': 'mc-play', text: T.play, onclick: players.mc.toggle });
  tryMc.line = h('p', { class: 'caption line', 'aria-live': 'polite' });
  tryMc.run = view.mcPath(state.target.seed, state.mc.key, state.mc.draw);
  tryMc.fig = figure('tryMc/path', T.chartTitle(text.functionNames[state.mc.key]), hw.drawLineChart, view.mcPathChart(tryMc.run, players.mc.index(), text.fmt.decimal), { tip: view.tips.mcPath(tryMc.run, text.tips), items: view.legends.mcPath(text) });
  return h(
    'div',
    { class: 'try' },
    title('hw5-try-mc', 2, text.sections.tryMc),
    paras(T.intro),
    choices('mc-path-function', T.chooseLabel, hw.FUNCTIONS.map((k) => [k, text.functionNames[k]]), state.mc.key, (k) => {
      state.mc.key = k;
      resetMc();
    }),
    h('div', { class: 'slider-row' }, h('span', { class: 'buttons' }, tryMc.play, h('button', { type: 'button', class: 'btn alt', text: T.again, onclick: () => {
      state.mc.draw += 1;
      resetMc();
    } }))),
    h('div', { class: 'charts' }, tryMc.fig),
    tryMc.line,
  );
}

/** A new run of the live example: another function, another draw or another seed. */
function resetMc() {
  tryMc.run = view.mcPath(state.target.seed, state.mc.key, state.mc.draw);
  players.mc.choose(null);
}

function updateTryMc() {
  const T = text.tryMc;
  const run = tryMc.run;
  const shown = players.mc.index();
  refresh(tryMc.fig, T.chartTitle(text.functionNames[state.mc.key]), view.mcPathChart(run, shown, text.fmt.decimal), view.tips.mcPath(run, text.tips));
  tryMc.play.textContent = players.mc.playing() ? T.pause : T.play;
  tryMc.line.setAttribute('aria-live', players.mc.playing() ? 'off' : 'polite');
  tryMc.line.textContent = T.status(shown > 0 ? run.path[shown - 1] : null, run.exact);
}

// --- 2.8 Dirichlet ---------------------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 3, 4 e 5
// ---------------------------------------------------------------------------

function testsSection() {
  regions.tests = h('div');
  return h('section', { class: 'section' }, title('hw5-tests', 0, text.sections.tests), regions.tests);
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
    paras(T.after(summary)),
  );
}

function historySection() {
  const H = text.history;
  return h(
    'section',
    { class: 'section' },
    title('hw5-history', 0, text.sections.history),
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

// i fatti delle conclusioni che non dipendono dalle simulazioni
let staticFacts = null;

function conclusionSection() {
  regions.conclusion = h('div');
  return h('section', { class: 'section' }, title('hw5-conclusion', 0, text.sections.conclusion), regions.conclusion);
}

function updateConclusion() {
  if (!staticFacts) staticFacts = { ...view.convergenceFacts(hw.convergenceStudy()), tailTotal: view.tailFacts(hw.tailRows()).total, nist: view.referenceFacts().nist };
  fill(regions.conclusion, paras(text.conclusion(computation.shown, staticFacts)));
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

// gli ultimi risultati restano in memoria
function remember(key, value) {
  results.delete(key);
  results.set(key, value);
  while (results.size > 4) results.delete(results.keys().next().value);
}

/** Computes the parameters of state.target; the computation still running for other parameters stops at its next slice. */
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
  updateData();
  updateResultsTable();
  updateCompare();
  updateEfficiency();
  updateOurs();
  updateMethods();
  updateMc();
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
  document.title = 'Homework #5 - Statistics';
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
  text = HW5_TEXTS[state.lang];
  Object.values(players).forEach((player) => player.stop());
  controls.fields = {};
  renderChrome();
  const app = document.getElementById('app');
  fill(app, assignmentSection(), exercise1Section(), exercise2Section(), checksSection(), testsSection(), historySection(), conclusionSection(), toTopButton());
  updateArea();
  updateInfinity();
  updateInputs();
  updateVerify();
  updateCoins();
  updateCustom();
  updateFunctionSections();
  updateTryMc();
  updateResults();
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
  // le verifiche e le simulazioni partono dopo il primo disegno della pagina
  setTimeout(() => {
    try {
      checkRows = hw.verifyAll();
    } catch (error) {
      checkRows = [{ group: 'quadrature', name: text.ui.error(message(error)), expected: '', actual: '', ok: false }];
    }
    updateVerify();
    startComputation();
  }, 50);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
})();
