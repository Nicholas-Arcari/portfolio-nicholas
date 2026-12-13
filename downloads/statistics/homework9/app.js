/*
 * Homework #9 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework9.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-9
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

// src/pages/statistics/hw9/view.js
// La logica di presentazione dell'Homework #9, comune alla pagina del sito e
// al programma scaricabile: le sezioni e il loro indice, le scelte delle
// sezioni, i dati dei grafici, le legende a pulsanti, le etichette sotto il
// puntatore, i legami fra grafici e tabelle, le tabelle calcolate e le righe
// del riepilogo dei test. I calcoli sono in homework9.js, le parole in
// texts.js.
const hw = Homework9;

/** The sections of the page, in order, with the level of their title: the index of the page and of the program is built from here. */
const SECTIONS = [
  { id: 'hw9-assignment', key: 'assignment', level: 0 },
  { id: 'hw9-poisson', key: 'poisson', level: 0 },
  { id: 'hw9-definition', key: 'definition', level: 1 },
  { id: 'hw9-simulation', key: 'simulation', level: 1 },
  { id: 'hw9-try-live', key: 'tryLive', level: 2 },
  { id: 'hw9-interarrival', key: 'interarrival', level: 1 },
  { id: 'hw9-arrival', key: 'arrival', level: 1 },
  { id: 'hw9-counts', key: 'counts', level: 1 },
  { id: 'hw9-try-build', key: 'tryBuild', level: 2 },
  { id: 'hw9-superposition', key: 'superposition', level: 1 },
  { id: 'hw9-lab', key: 'lab', level: 1 },
  { id: 'hw9-cauchy', key: 'cauchy', level: 1 },
  { id: 'hw9-try-vectors', key: 'tryVectors', level: 2 },
  { id: 'hw9-normalization', key: 'normalization', level: 1 },
  { id: 'hw9-try-triangles', key: 'tryTriangles', level: 2 },
  { id: 'hw9-holder', key: 'holder', level: 1 },
  { id: 'hw9-try-young', key: 'tryYoung', level: 2 },
  { id: 'hw9-try-attack', key: 'tryAttack', level: 2 },
  { id: 'hw9-parabola', key: 'parabola', level: 0 },
  { id: 'hw9-dataset', key: 'dataset', level: 1 },
  { id: 'hw9-try-parabola', key: 'tryParabola', level: 2 },
  { id: 'hw9-problem', key: 'problem', level: 1 },
  { id: 'hw9-two', key: 'two', level: 1 },
  { id: 'hw9-determination', key: 'determination', level: 1 },
  { id: 'hw9-equality', key: 'equality', level: 1 },
  { id: 'hw9-try-equality', key: 'tryEquality', level: 2 },
  { id: 'hw9-inference', key: 'inference', level: 1 },
  { id: 'hw9-numerics', key: 'numerics', level: 1 },
  { id: 'hw9-checks', key: 'checks', level: 0 },
  { id: 'hw9-tests', key: 'tests', level: 0 },
  { id: 'hw9-history', key: 'history', level: 0 },
  { id: 'hw9-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index: the sections with their titles in the current language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

// ---------------------------------------------------------------------------
// Le scelte delle sezioni, come si aprono
// ---------------------------------------------------------------------------

/** The process of sections 1.2 to 1.5 as the page opens: indices of RATES, HORIZONS, REPETITIONS, the path drawn (draw) and the method of the path. */
const PROCESS_START = Object.freeze({
  lambda: hw.RATES.indexOf(hw.PROCESS_DEFAULT.lambda),
  T: hw.HORIZONS.indexOf(hw.PROCESS_DEFAULT.T),
  R: hw.REPETITIONS.indexOf(hw.PROCESS_DEFAULT.R),
  draw: 0,
  method: 'gaps',
});

/** The process as numbers, from the indices of the page. */
const processOf = (choice) => ({ lambda: hw.RATES[choice.lambda], T: hw.HORIZONS[choice.T], R: hw.REPETITIONS[choice.R], draw: choice.draw, method: choice.method });

/** The order k of 1.4 as the page opens. */
const ORDER_START = hw.ORDERS.indexOf(hw.ORDER_DEFAULT);

/** The streams of 1.6 as the page opens: indices of SUPER_RATES and THIN_PS. */
const SUPER_START = Object.freeze({ benign: hw.SUPER_RATES.indexOf(hw.SUPER_DEFAULT.benign), attack: hw.SUPER_RATES.indexOf(hw.SUPER_DEFAULT.attack), p: hw.THIN_PS.indexOf(hw.SUPER_DEFAULT.p), draw: 0 });
const superOf = (choice) => ({ benign: hw.SUPER_RATES[choice.benign], attack: hw.SUPER_RATES[choice.attack], p: hw.THIN_PS[choice.p], T: hw.SUPER_DEFAULT.T, R: hw.SUPER_DEFAULT.R, draw: choice.draw });

/** The grid of "Try it: building the process" as it opens: an index of GRID_PS. */
const GRID_START = hw.GRID_PS.indexOf(hw.GRID_START);

/** The stream of the laboratory shown in 1.7 as the page opens: the twenty benign hosts merged. */
const LAB_START = 'benign';

/** "Try it: the live process": the speeds of the clock, the length of the windows whose counts are shown, the rate as it opens, and the arrivals after which it stops by itself. */
const LIVE_SPEEDS = Object.freeze([1, 2, 5, 10]);
const LIVE_WINDOW = 1;
const LIVE_START = Object.freeze({ lambda: hw.RATES.indexOf(2), speed: 0, draw: 0 });
const LIVE_MAX_ARRIVALS = 5000;

/** The dataset of Exercise 2 as the page opens: the bytes of NSL-KDD in logarithms, as in the regression exercise of Homework #8; the other sources keep their settings. */
const DATA_DEFAULT = Object.freeze({
  source: 'nslkdd',
  n: hw.SIM_SIZES.indexOf(hw.SIM_DEFAULT.n),
  c: hw.CURVATURES.indexOf(hw.SIM_DEFAULT.c),
  sigma: hw.NOISES.indexOf(hw.SIM_DEFAULT.sigma),
  shift: hw.SHIFTS.indexOf(hw.SIM_DEFAULT.shift),
  draw: 0,
  x: hw.DEFAULT_NSL.x,
  y: hw.DEFAULT_NSL.y,
  cls: hw.DEFAULT_NSL.cls,
  transform: hw.DEFAULT_NSL.transform,
  set: 1,
});

/** The description of the dataset for hw.datasetPoints, from the choice of the page and the reader's points. */
function datasetChoice(choice, yours) {
  switch (choice.source) {
    case 'simulated':
      return { source: 'simulated', n: hw.SIM_SIZES[choice.n], c: hw.CURVATURES[choice.c], sigma: hw.NOISES[choice.sigma], shift: hw.SHIFTS[choice.shift], seed: hw.DEFAULT_SEED, draw: choice.draw };
    case 'yours':
      return { source: 'yours', xs: yours.xs, ys: yours.ys };
    case 'nslkdd':
      return { source: 'nslkdd', x: choice.x, y: choice.y, cls: choice.cls, transform: choice.transform };
    case 'anscombe':
      return { source: 'anscombe', set: choice.set };
    default:
      return { source: 'galton' };
  }
}

/** A key that changes when the points change: the charts and the slow computations are rebuilt only then. */
function datasetKey(choice, yours) {
  const c = datasetChoice(choice, yours);
  if (c.source === 'yours') return `yours|${Array.from(c.xs).join(',')}|${Array.from(c.ys).join(',')}`;
  return JSON.stringify(c);
}

/** The names of the two variables, as the axes and the texts show them. */
function datasetNames(choice, text, yoursNames = null) {
  if (choice.source === 'nslkdd') {
    const wrap = (v) => (choice.transform === 'log' ? `log10(1 + ${v})` : v);
    return { x: wrap(choice.x), y: wrap(choice.y) };
  }
  if (choice.source === 'galton') return { x: text.names.parent, y: text.names.child };
  if (choice.source === 'anscombe') return { x: 'x', y: 'y' };
  if (choice.source === 'yours' && yoursNames) return yoursNames;
  return { x: 'X', y: 'Y' };
}

/** What the dataset is, in a few words of the current language. */
function datasetLabel(choice, text) {
  const N = text.names;
  if (choice.source === 'simulated') return N.simulatedLabel(hw.SIM_SIZES[choice.n], hw.CURVATURES[choice.c], hw.NOISES[choice.sigma], hw.SHIFTS[choice.shift]);
  if (choice.source === 'yours') return N.yoursLabel;
  if (choice.source === 'anscombe') return N.anscombeLabel(['I', 'II', 'III', 'IV'][choice.set]);
  if (choice.source === 'galton') return N.galtonLabel;
  return N.nslLabel(choice.cls === 'all' ? N.allClasses : N.classes[choice.cls], choice.transform === 'log');
}

/** "Try it: when R^2 = r^2" as it opens: indices of CURVATURES, NOISES, SHIFTS, SIM_SIZES, and whether the p2 part of y is taken away. */
const EQUALITY_START = Object.freeze({ c: hw.CURVATURES.indexOf(1), sigma: hw.NOISES.indexOf(0.5), shift: hw.SHIFTS.indexOf(0), n: hw.SIM_SIZES.indexOf(100), flat: false });

/** The sample of "Try it: when R^2 = r^2": the simulated parabola, and with `flat` the same y without its part along p2, so that R^2 = r^2 exactly. */
function equalitySample(choice) {
  const n = hw.SIM_SIZES[choice.n];
  const s = hw.quadraticSample(n, hw.CURVATURES[choice.c], hw.NOISES[choice.sigma], hw.SHIFTS[choice.shift], hw.DEFAULT_SEED, 0);
  if (!choice.flat) return s;
  const o = hw.orthogonalPolynomials(s.xs, s.ys, 2);
  const ys = Float64Array.from(s.ys, (y, i) => y - o.alpha[2] * o.value(2, s.xs[i]));
  return { xs: s.xs, ys };
}

/** R^2 and r^2 of the sample of "Try it: when R^2 = r^2" for every curvature, the other settings as chosen. */
function equalityCurve(choice) {
  const r2 = [];
  const R2 = [];
  for (let k = 0; k < hw.CURVATURES.length; k++) {
    const s = equalitySample({ ...choice, c: k, flat: false });
    const q = hw.quadraticModel(s.xs, s.ys);
    r2.push(q.r2);
    R2.push(q.R2);
  }
  return { r2, R2 };
}

// ---------------------------------------------------------------------------
// Aiuti per i dati dei grafici
// ---------------------------------------------------------------------------

/** A quantile of a sorted list, by linear interpolation. */
function quantileOf(sorted, q) {
  const n = sorted.length;
  if (!n) return NaN;
  const h = (n - 1) * q;
  const i = Math.floor(h);
  return i + 1 < n ? sorted[i] + (h - i) * (sorted[i + 1] - sorted[i]) : sorted[n - 1];
}

/**
 * A histogram of a list on [x0, x1]: `bins` bars of equal width, as
 * densities (count/(n width), the same scale as a density curve) or as
 * shares; the values beyond x1 are counted in the total but not drawn.
 */
function histogram(values, { x0 = 0, x1, bins = 30, density = true } = {}) {
  const n = values.length;
  const width = (x1 - x0) / bins;
  const counts = new Array(bins).fill(0);
  for (let i = 0; i < n; i++) {
    const k = Math.floor((values[i] - x0) / width);
    if (k >= 0 && k < bins) counts[k] += 1;
    else if (values[i] === x1) counts[bins - 1] += 1;
  }
  return {
    total: n,
    bars: counts.map((count, k) => ({ from: x0 + k * width, to: x0 + (k + 1) * width, count, value: n ? (density ? count / (n * width) : count / n) : 0 })),
  };
}

/** The bins of a histogram: about the square root of the values, between 12 and 40. */
const binsFor = (n) => Math.max(12, Math.min(40, Math.round(Math.sqrt(n))));

/** Points [x, f(x)] of a density on [x0, x1]. */
const densityPoints = (f, x0, x1, steps = 200) => hw.curvePoints(f, x0, x1, steps);

/** The step function N(t) of a path up to time `end`: [[0, 0], [t1, 0], [t1, 1], ...]. */
function countSteps(times, end, upto = times.length) {
  const out = [[0, 0]];
  for (let i = 0; i < upto; i++) {
    out.push([times[i], i]);
    out.push([times[i], i + 1]);
  }
  out.push([end, upto]);
  return out;
}

// ---------------------------------------------------------------------------
// I dati dei grafici dell'Esercizio 1
// ---------------------------------------------------------------------------

/**
 * A path of the process: the steps of N(t) (part 'path'), a dot on every
 * arrival (part 'arrivals'), the line lambda t of the mean (part 'mean')
 * and the arrivals as ticks on the time axis (part 'rug'). With `upto`
 * only the first arrivals (the animation of the player).
 */
function pathData(arrivals, lambda, T, { upto = arrivals.length, decimal = '.', names = { x: 't', y: 'N(t)' } } = {}) {
  const top = Math.max(arrivals.length, lambda * T) * 1.06 + 1;
  const shown = arrivals.subarray(0, upto);
  const rug = new Float64Array(4 * upto);
  const tick = top * 0.03;
  for (let i = 0; i < upto; i++) rug.set([shown[i], 0, shown[i], tick], 4 * i);
  const end = upto < arrivals.length ? shown[upto - 1] ?? 0 : T;
  return {
    x0: 0,
    x1: T,
    y0: 0,
    y1: top,
    xTicks: hw.niceTicks(0, T, 6),
    yTicks: hw.niceTicks(0, top, 5),
    xName: names.x,
    yName: names.y,
    decimal,
    segments: [{ list: rug, part: 'rug', color: 6, alpha: 0.8 }],
    points: [{ xs: shown, ys: Float64Array.from({ length: upto }, (_, i) => i + 1), part: 'arrivals', size: arrivals.length > 400 ? 1.6 : 2.6 }],
    lines: [{ a: 0, b: lambda, along: 'x', color: 6, dashed: true, width: 1.4, part: 'mean' }],
    curves: [{ points: countSteps(arrivals, end, upto), color: 0, width: 1.8, part: 'path' }],
  };
}

/** The frames of the animation of a path: one arrival at a time, at most 240 frames. */
function pathAnimation(arrivals, lambda, T, options = {}) {
  const n = arrivals.length;
  const frames = Math.min(n, 240) + 1;
  const per = Math.max(1, Math.ceil(n / (frames - 1)));
  return { frames, ms: 70, at: (t) => pathData(arrivals, lambda, T, { ...options, upto: Math.min(n, t * per) }) };
}

/** The histogram of the gaps of a path against the density of Exp(lambda): bars (part 'bars') and curve (part 'curve'). */
function gapHistogramData(gaps, lambda, decimal = '.') {
  const sorted = Float64Array.from(gaps).sort();
  const x1 = Math.max(5 / lambda, quantileOf(sorted, 0.995)) * 1.02;
  const hist = histogram(gaps, { x0: 0, x1, bins: binsFor(gaps.length) });
  return { x0: 0, x1, bars: hist.bars, total: hist.total, curve: densityPoints((x) => hw.expPdf(x, lambda), 0, x1), xTicks: hw.niceTicks(0, x1, 6), decimal };
}

/**
 * An empirical distribution function against a continuous one: the steps
 * of F_n (part 'ecdf'), the curve of F (part 'cdf'), the vertical segment
 * where they are farthest apart, the KS distance D (part 'ks'), and the
 * steps as points that are not drawn but answer the pointer.
 */
function ecdfData(values, cdf, { x0 = null, x1 = null, decimal = '.', names = { x: 'x', y: 'F' } } = {}) {
  const sorted = Float64Array.from(values).sort();
  const n = sorted.length;
  const lo = x0 ?? Math.min(0, sorted[0]);
  const hi = x1 ?? sorted[n - 1] * 1.02;
  const ks = hw.ksStatistic(sorted, cdf);
  const i = sorted.indexOf(ks.at);
  const Fn = ks.above ? (i + 1) / n : i / n;
  return {
    sorted,
    ks,
    data: {
      x0: lo,
      x1: hi,
      y0: 0,
      y1: 1.04,
      xTicks: hw.niceTicks(lo, hi, 6),
      yTicks: [0, 0.25, 0.5, 0.75, 1],
      xName: names.x,
      yName: names.y,
      decimal,
      points: [{ xs: sorted, ys: Float64Array.from(sorted, (_, k) => (k + 1) / n), part: 'ecdf', ghost: true }],
      curves: [
        { points: hw.stepPoints(sorted, lo, hi), color: 0, width: 1.8, part: 'ecdf' },
        { points: hw.curvePoints(cdf, lo, hi, 240), color: 2, width: 2, part: 'cdf' },
      ],
      segments: [{ list: [ks.at, Fn, ks.at, cdf(ks.at)], part: 'ks', color: 'highlight', alpha: 1 }],
      markers: [{ x: ks.at, y: (Fn + cdf(ks.at)) / 2, color: 'highlight', radius: 4, part: 'ks' }],
    },
  };
}

/** The quantile plot of a sample against a law: the sorted values against the quantiles (i - 1/2)/n of the law (part 'points'), and the diagonal (part 'diagonal'). */
function qqData(values, quantile, { decimal = '.', names = { x: 'q', y: 'x' }, limit = null } = {}) {
  const sorted = Float64Array.from(values).sort();
  const n = sorted.length;
  const qs = Float64Array.from({ length: n }, (_, i) => quantile((i + 0.5) / n));
  const top = limit ?? Math.max(qs[n - 1], sorted[n - 1]) * 1.04;
  return {
    sorted,
    qs,
    data: {
      x0: 0,
      x1: top,
      y0: 0,
      y1: top,
      xTicks: hw.niceTicks(0, top, 6),
      yTicks: hw.niceTicks(0, top, 5),
      xName: names.x,
      yName: names.y,
      decimal,
      points: [{ xs: qs, ys: sorted, part: 'points' }],
      lines: [{ a: 0, b: 1, along: 'x', color: 2, dashed: true, width: 1.6, part: 'diagonal' }],
    },
  };
}

/** The lack of memory: for every shift s, the share of the gaps longer than s + t among those longer than s (series 0 to 3), and e^(-lambda t) (series 4, dashed). */
function memoryData(memory, decimal = '.') {
  return {
    x: memory.ts,
    xTicks: hw.niceTicks(memory.ts[0], memory.ts[memory.ts.length - 1], 6),
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [...memory.curves.map((c, i) => ({ values: c.values, colorIndex: [0, 1, 3, 4][i], dots: false })), { values: memory.theory, colorIndex: 2, dashed: true }],
  };
}

/** The arrival times T_k of the repetitions against Gamma(k, lambda) (part 'curve') and the normal law with the same mean and variance (part 'fisher', dashed: the central limit theorem). */
function orderHistogramData(times, k, lambda, decimal = '.') {
  const sorted = Float64Array.from(times).sort();
  const mean = k / lambda;
  const sd = Math.sqrt(k) / lambda;
  const x1 = Math.max(mean + 4.5 * sd, quantileOf(sorted, 0.998) * 1.02);
  const x0 = k >= 10 ? Math.max(0, Math.min(mean - 4.5 * sd, sorted[0])) : 0;
  const hist = histogram(times, { x0, x1, bins: 40 });
  return {
    x0,
    x1,
    bars: hist.bars,
    total: hist.total,
    curve: densityPoints((t) => hw.gammaPdf(t, k, lambda), x0, x1),
    fisher: densityPoints((t) => hw.phi((t - mean) / sd) / sd, x0, x1),
    xTicks: hw.niceTicks(x0, x1, 6),
    decimal,
  };
}

/** The counts N(T) of the repetitions as shares (bars, part 'bars') against the Poisson probabilities (dots, part 'pmf'). */
function countsData(counts, mu, decimal = '.') {
  const lo = Math.min(...counts);
  const hi = Math.max(...counts);
  const x0 = Math.max(-0.5, Math.min(lo, Math.floor(mu - 4 * Math.sqrt(mu))) - 0.5);
  const x1 = Math.max(hi, Math.ceil(mu + 4 * Math.sqrt(mu))) + 0.5;
  const R = counts.length;
  const freq = new Map();
  for (const c of counts) freq.set(c, (freq.get(c) || 0) + 1);
  const bars = [];
  for (let k = Math.ceil(x0); k <= Math.floor(x1); k++) bars.push({ from: k - 0.5, to: k + 0.5, k, count: freq.get(k) || 0, value: (freq.get(k) || 0) / R });
  const pmf = bars.map((b) => [b.k, hw.poissonPmf(b.k, mu)]);
  return { x0, x1, bars, total: R, dots: [{ points: pmf, color: 2, part: 'pmf', radius: bars.length > 60 ? 2.2 : 3.2 }], xTicks: hw.niceTicks(x0, x1, 6).filter((v) => Number.isInteger(v)), decimal };
}

/** The counts of the grid against Poisson(lambda T) (part 'poisson') and Bin(n, p) (part 'binomial'): smaller dots when the values are many. */
function gridCountsData(counts, n, p, decimal = '.') {
  const mu = n * p;
  const base = countsData(counts, mu, decimal);
  const many = base.bars.length > 60;
  base.dots = [
    { points: base.bars.map((b) => [b.k, hw.poissonPmf(b.k, mu)]), color: 2, part: 'poisson', radius: many ? 2.4 : 3.4 },
    { points: base.bars.map((b) => [b.k, hw.binomialPmf(b.k, n, p)]), color: 3, part: 'binomial', radius: many ? 1.4 : 2.2 },
  ];
  return base;
}

/** The distances of the grid from the process, for every p of GRID_PS (ascending on a logarithmic axis): total variation, the bound of Barbour and Hall, the Kolmogorov distance of the gaps. */
function distancesData(rows, decimal = '.') {
  const x = rows.map((r) => r.p);
  const all = rows.flatMap((r) => [r.tv, r.barbourHall, r.gap]);
  const lo = Math.min(...all) / 1.6;
  const hi = Math.max(...all) * 1.6;
  return {
    x,
    logX: true,
    logY: true,
    xTicks: hw.axisTicks(x[0], x[x.length - 1], true),
    yMin: lo,
    yMax: hi,
    yTicks: hw.axisTicks(lo, hi, true),
    decimal,
    series: [
      { values: rows.map((r) => r.tv), colorIndex: 0 },
      { values: rows.map((r) => r.barbourHall), colorIndex: 1, dashed: true },
      { values: rows.map((r) => r.gap), colorIndex: 2 },
    ],
  };
}

/** The rows of the distances, by ascending p. */
function distanceRows(lambdaT) {
  return hw.GRID_PS.slice().sort((a, b) => a - b).map((p) => ({ p, ...hw.gridDistances(lambdaT, p) }));
}

/** The two streams of 1.6 and their sum as counting functions on (0, T]: benign (part 'benign'), attacks (part 'attack'), merged (part 'merged'). */
function superData(s, T, decimal = '.', names = { x: 't', y: 'N(t)' }) {
  const top = s.times.length * 1.06 + 1;
  return {
    x0: 0,
    x1: T,
    y0: 0,
    y1: top,
    xTicks: hw.niceTicks(0, T, 6),
    yTicks: hw.niceTicks(0, top, 5),
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: s.times, ys: Float64Array.from(s.times, (_, i) => i + 1), part: 'merged', ghost: true }],
    curves: [
      { points: countSteps(s.benign, T), color: 0, width: 1.6, part: 'benign' },
      { points: countSteps(s.attack, T), color: 1, width: 1.8, part: 'attack' },
      { points: countSteps(s.times, T), color: 2, width: 2, part: 'merged' },
    ],
  };
}

/** The counts of the two thinned streams in every repetition, kept against rest: at random (part 'random') and one every 1/p (part 'regular'). */
function thinScatterData(repeats, decimal = '.', names = { x: 'kept', y: 'rest' }) {
  const r = repeats.random;
  const g = repeats.regular;
  const xs = [...r.kept, ...g.kept];
  const ys = [...r.rest, ...g.rest];
  const axes = hw.planeAxes(xs, ys, { pad: 0.05 });
  const gr = hw.groupPoints(r.kept, r.rest);
  const gg = hw.groupPoints(g.kept, g.rest);
  return {
    groups: [gr, gg],
    data: {
      ...axes,
      xName: names.x,
      yName: names.y,
      decimal,
      points: [
        { xs: gr.xs, ys: gr.ys, weights: gr.weights, color: 0, part: 'random', alpha: 0.55 },
        { xs: gg.xs, ys: gg.ys, weights: gg.weights, color: 1, part: 'regular', alpha: 0.55 },
      ],
    },
  };
}

/** The quantile plot of a stream of the laboratory against the fitted exponential, up to the 99th percentile of the gaps and of the law: beyond it a few long gaps would squeeze all the others into a corner. */
function labQqData(gaps, rate, decimal = '.', names = { x: 'q', y: 'x' }) {
  const sorted = Float64Array.from(gaps).sort();
  const limit = Math.max(quantileOf(sorted, 0.99), hw.expQuantile(0.99, rate)) * 1.05;
  return qqData(gaps, (u) => hw.expQuantile(u, rate), { decimal, names, limit });
}

/** The gaps of a stream of the laboratory against the exponential with the same mean (part 'curve'), up to their 99th percentile. */
function labHistogramData(gaps, rate, decimal = '.') {
  const sorted = Float64Array.from(gaps).sort();
  const x1 = quantileOf(sorted, 0.99) * 1.05;
  const hist = histogram(gaps, { x0: 0, x1, bins: binsFor(gaps.length) });
  return { x0: 0, x1, bars: hist.bars, total: hist.total, curve: densityPoints((x) => hw.expPdf(x, rate), 0, x1), xTicks: hw.niceTicks(0, x1, 6), decimal };
}

/**
 * The arrivals of a stream in time: the rate in 40 windows of equal length
 * from the first to the last arrival (part 'bars', arrivals per second) and
 * the mean rate (part 'mean', dashed). A Poisson process keeps its bars
 * around the line, within about the square root of their counts; a start
 * together, a slow end or bursts do not.
 */
function labRateData(times, decimal = '.') {
  const x0 = times[0];
  const x1 = times[times.length - 1];
  const hist = histogram(Float64Array.from(times), { x0, x1, bins: 40, density: false });
  const width = (x1 - x0) / 40;
  const bars = hist.bars.map((b) => ({ ...b, value: b.count / width }));
  const mean = (times.length - 1) / (x1 - x0);
  return { x0, x1, bars, total: hist.total, width, mean, curves: [{ points: [[x0, mean], [x1, mean]], color: 2, dashed: true, part: 'mean' }], xTicks: hw.niceTicks(x0, x1, 6), decimal };
}

// ---------------------------------------------------------------------------
// L'Esercizio 1.B: le scene da trascinare e i dati dei grafici
// ---------------------------------------------------------------------------

/** The height over the width of the planes of 1.B: squarer than the others, since a circle must look round there. */
const squareAspect = (width) => (width < 520 ? 0.95 : 0.72);
const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const hundredths = (v) => Math.round(v * 100) / 100;

// --- Prova: due vettori e la parabola ---

/** The two vectors as the box opens, the grid of their tips and how far they reach. */
const VECTORS_START = Object.freeze({ x: Object.freeze([3, 1]), y: Object.freeze([1, 2]) });
const VECTORS_STEP = 0.25;
const VECTORS_REACH = 4;

/** The handles of the box: the tips of x and of y. */
const vectorsHandles = () => [
  { id: 'x', x: VECTORS_START.x[0], y: VECTORS_START.x[1], part: 'x' },
  { id: 'y', x: VECTORS_START.y[0], y: VECTORS_START.y[1], part: 'y' },
];

/** The rule of the tips: a grid of quarters in [-4, 4]^2 (the products stay exact), and y never the zero vector, which has no line to project on. */
function vectorsConstrain(id, x, y) {
  const snap = (v) => clampTo(Math.round(v / VECTORS_STEP) * VECTORS_STEP, -VECTORS_REACH, VECTORS_REACH);
  const p = [snap(x), snap(y)];
  if (id === 'y' && p[0] === 0 && p[1] === 0) return null;
  return p;
}

/**
 * The picture of the two vectors: x and y as arrows from the origin
 * (parts 'x' and 'y'), the line of y (part 'span'), the projection t* y
 * (part 'projection'), z = x - t* y with its right angle (part 'residual'),
 * the parallelogram of x and y, whose area squared is ||x||^2 ||y||^2 -
 * (x.y)^2 (part 'parallelogram'), and the angle theta (part 'angle').
 */
function vectorsScene(state, width) {
  const x = state.at.x;
  const y = state.at.y;
  const f = hw.cauchySchwarz(x, y);
  const names = (state.params && state.params.names) || { x: '1', y: '2' };
  const axes = hw.equalAxes({ x0: -4.6, x1: 4.6, y0: -4.6, y1: 4.6 }, width, squareAspect(width));
  const ty = [f.projection[0], f.projection[1]];
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    polygons: [{ points: [[0, 0], [x[0], x[1]], [x[0] + y[0], x[1] + y[1]], [y[0], y[1]]], color: 3, alpha: 0.16, stroke: 3, width: 1, part: 'parallelogram' }],
    lines: [Math.abs(y[0]) >= Math.abs(y[1]) ? { a: 0, b: y[1] / y[0], along: 'x', color: 6, dashed: true, width: 1.2, part: 'span' } : { a: 0, b: y[0] / y[1], along: 'y', color: 6, dashed: true, width: 1.2, part: 'span' }],
    curves: [],
    arrows: [
      { from: [0, 0], to: ty, color: 2, width: 2, part: 'projection' },
      { from: ty, to: [x[0], x[1]], color: 1, width: 1.8, dashed: true, part: 'residual' },
      { from: [0, 0], to: [y[0], y[1]], color: 4, width: 2.6, part: 'y' },
      { from: [0, 0], to: [x[0], x[1]], color: 0, width: 2.6, part: 'x' },
    ],
    markers: [
      { x: y[0], y: y[1], color: 4, radius: 4.5, part: 'y' },
      { x: x[0], y: x[1], color: 0, radius: 4.5, part: 'x' },
    ],
    texts: [
      { x: x[0], y: x[1], text: 'x', color: 0, bold: true, dx: 9, dy: -9, part: 'x' },
      { x: y[0], y: y[1], text: 'y', color: 4, bold: true, dx: 9, dy: -9, part: 'y' },
      { x: ty[0], y: ty[1], text: 't*y', color: 2, dx: 8, dy: 16, part: 'projection' },
      { x: (ty[0] + x[0]) / 2, y: (ty[1] + x[1]) / 2, text: 'z', color: 1, dx: 7, dy: -7, part: 'residual' },
    ],
  };
  // the right angle between the line of y and z: a small square at t* y
  const zn = Math.hypot(f.z[0], f.z[1]);
  const side = 0.028 * (axes.x1 - axes.x0);
  if (zn > 2 * side && Math.abs(f.t) * f.normY > 2 * side) {
    const u = [(-Math.sign(f.t) * y[0]) / f.normY, (-Math.sign(f.t) * y[1]) / f.normY];
    const v = [f.z[0] / zn, f.z[1] / zn];
    data.polygons.push({ points: [ty, [ty[0] + side * u[0], ty[1] + side * u[1]], [ty[0] + side * (u[0] + v[0]), ty[1] + side * (u[1] + v[1])], [ty[0] + side * v[0], ty[1] + side * v[1]]], fill: false, stroke: 'text', width: 1, part: 'residual' });
  }
  // the angle theta between x and y: an arc near the origin
  if (f.normX > 0) {
    const ax = Math.atan2(x[1], x[0]);
    const ay = Math.atan2(y[1], y[0]);
    let d = ax - ay;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d <= -Math.PI) d += 2 * Math.PI;
    const rho = Math.min(0.9, 0.45 * Math.min(f.normX, f.normY));
    data.curves.push({ points: Array.from({ length: 41 }, (_, k) => [rho * Math.cos(ay + (d * k) / 40), rho * Math.sin(ay + (d * k) / 40)]), color: 1, width: 1.6, part: 'angle' });
    const mid = ay + d / 2;
    data.texts.push({ x: (rho + 0.32) * Math.cos(mid), y: (rho + 0.32) * Math.sin(mid), text: 'θ', color: 1, dx: -4, dy: 4, part: 'angle' });
  }
  return data;
}

/**
 * The parabola q(t) = ||x - t y||^2 of the box (part 'curve'), never below
 * zero: its minimum ||z||^2 at t* (part 'minimum'), q(0) = ||x||^2 (part
 * 'start'), the zero line (part 'zero'); the curve also as hidden points
 * that answer the pointer. The window is t* +- 2.
 */
function schwarzParabolaData(f, decimal = '.') {
  const t0 = f.t - 2;
  const t1 = f.t + 2;
  const top = Math.max(1, f.least + 4 * f.yy) * 1.08;
  const ts = Float64Array.from({ length: 81 }, (_, k) => t0 + (k / 80) * (t1 - t0));
  return {
    x0: t0,
    x1: t1,
    y0: -0.06 * top,
    y1: top,
    xTicks: hw.niceTicks(t0, t1, 6),
    yTicks: hw.niceTicks(0, top, 5),
    xName: 't',
    yName: 'q(t)',
    decimal,
    points: [{ xs: ts, ys: ts.map((t) => f.at(t)), ghost: true, part: 'curve' }],
    lines: [{ a: 0, b: 0, along: 'x', color: 6, width: 1.2, part: 'zero' }],
    curves: [{ points: hw.curvePoints(f.at, t0, t1, 200), color: 0, width: 2.4, part: 'curve' }],
    markers: [
      { x: 0, y: f.xx, color: 4, radius: 4.5, part: 'start' },
      { x: f.t, y: f.least, color: 'highlight', radius: 5.5, part: 'minimum' },
    ],
  };
}

// --- 1.9 La normalizzazione di r: la legge di r, e i triangoli ---

/** The size n of the law of r as the section opens (an index of hw.R_SIZES). */
const R_LAW_START = hw.R_SIZES.indexOf(hw.R_SIZE_DEFAULT);

const rLawCache = new Map();

/** The law of r for n pairs, simulated once and kept. */
function rLawFacts(n) {
  if (!rLawCache.has(n)) rLawCache.set(n, hw.rLaw(n));
  return rLawCache.get(n);
}

/** The histogram of the simulated r (part 'bars') against its exact density (part 'curve') and the normal law N(0, 1/(n - 1)) with the same variance (part 'normal'). */
function rLawData(law, decimal = '.') {
  const hist = histogram(law.rs, { x0: -1, x1: 1, bins: hw.R_BINS });
  const sd = Math.sqrt(1 / (law.n - 1));
  return {
    x0: -1,
    x1: 1,
    bars: hist.bars,
    total: hist.total,
    curve: densityPoints((r) => hw.rDensity(r, law.n), -1, 1, 400),
    curves: [{ points: densityPoints((r) => hw.phi(r / sd) / sd, -1, 1, 200), color: 3, dashed: true, part: 'normal' }],
    xTicks: [-1, -0.5, 0, 0.5, 1],
    decimal,
  };
}

/** Anscombe's four sets as triangles: r, 1 - r^2, the sum of (2A)^2 over the 165 triples, n Sxx Syy, and the two identities checked in exact arithmetic. */
function anscombeTriangles() {
  return [0, 1, 2, 3].map((k) => {
    const { xs, ys } = hw.anscombeSet(k);
    const m = hw.bivariate(xs, ys);
    const t = hw.triangleList(xs, ys, { limit: Infinity });
    const e = hw.trianglesExact(xs, ys);
    return { set: k, r: m.r, oneMinus: 1 - m.r * m.r, ratio: t.sum / (xs.length * m.sxx * m.syy), count: t.count, sum: t.sum, denominator: xs.length * m.sxx * m.syy, cauchyBinet: e.cauchyBinet, centred: e.centred };
  });
}

/** "Try it: 1 - r^2 as triangles" as it opens: Anscombe's set I, the triangles of the triples. */
const TRIANGLES_START = Object.freeze({ xs: hw.ANSCOMBE.x[0], ys: hw.ANSCOMBE.y[0] });
const TRIANGLE_MODES = Object.freeze(['triples', 'centroid']);
const TRIANGLES_EXACT_MAX = 25;

/** The triangles drawn over the points (part 'triangles'), so pale that only where many overlap they darken; the largest outlined (part 'largest'); the centroid (part 'centre'). */
function trianglesDecoration(mode) {
  return (xs, ys) => {
    const n = xs.length;
    if (n < 3) return {};
    const t = hw.triangleList(xs, ys, { centroid: mode === 'centroid' });
    const gx = hw.sum(xs) / n;
    const gy = hw.sum(ys) / n;
    const corner = (k) => (k < 0 ? [gx, gy] : [xs[k], ys[k]]);
    const alpha = clampTo(3 / Math.max(1, t.list.length), 0.012, 0.2);
    const polygons = t.list.map((tr) => ({ points: [corner(tr.i), corner(tr.j), corner(tr.k)], color: 3, alpha, part: 'triangles' }));
    if (t.largest && t.largest.area > 0) polygons.push({ points: [corner(t.largest.i), corner(t.largest.j), corner(t.largest.k)], fill: false, stroke: 1, width: 1.6, part: 'largest' });
    return { polygons, markers: [{ x: gx, y: gy, color: 'text', radius: 4.5, part: 'centre' }] };
  };
}

/** What the box says of the points: r, 1 - r^2 and the same number from the triangles, their count and the largest one, the exact check up to 25 points. */
function trianglesFacts(xs, ys, mode) {
  const n = xs.length;
  if (n < 3) return null;
  const m = hw.bivariate(xs, ys);
  if (m.r === null) return { n, constant: true };
  const centroid = mode === 'centroid';
  const t = hw.triangleList(xs, ys, { centroid, limit: Infinity });
  const denominator = centroid ? m.sxx * m.syy : n * m.sxx * m.syy;
  const exact = n <= TRIANGLES_EXACT_MAX ? hw.trianglesExact(xs, ys) : null;
  const largest = t.largest ? (2 * t.largest.area) ** 2 : 0;
  return { n, centroid, r: m.r, oneMinus: 1 - m.r * m.r, count: t.count, sum: t.sum, denominator, ratio: t.sum / denominator, largestShare: t.sum > 0 ? largest / t.sum : 0, exact: exact ? (centroid ? exact.centred : exact.cauchyBinet) : null };
}

// --- 1.10 Hölder: le medie di potenza, il rapporto di Hölder ---

let meansCache = null;

/** The power means of 1.10, computed once. */
function powerMeans() {
  if (!meansCache) meansCache = hw.powerMeanCurves();
  return meansCache;
}

/** M_p/M_infinity against p (logarithmic axis) for the columns of hw.MEAN_COLUMNS, one series each ('series:i'): curves that never go down (Lyapunov). */
function powerMeanData(curves, decimal = '.') {
  return {
    x: hw.MEAN_PS.slice(),
    logX: true,
    xMin: hw.MEAN_PS[0],
    xMax: hw.MEAN_PS[hw.MEAN_PS.length - 1],
    xTicks: [0.25, 1, 4, 16, 64],
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: curves.map((c, i) => ({ values: c.ratios, colorIndex: [0, 1, 2, 4][i] })),
  };
}

/** The partner of Hölder's chart as it opens, and the specs of its handle: theta0 = 1/p0 among the partners of hw.PARTNER_PS. */
const PARTNER_START = hw.HOLDER_P_DEFAULT;
const partnerHandles = (p0, F) => [{ id: 'p0', axis: 'x', value: 1 / p0, values: hw.PARTNER_PS.map((p) => 1 / p), label: `p0 = ${F.plain(p0)}` }];

/** Hölder's ratio against theta = 1/p: the pair of NSL-KDD (series 0), the partner of p0 (series 1, dashed), the bound 1 (series 2, dotted). */
function holderData(curves, decimal = '.') {
  return {
    x: hw.THETAS.slice(),
    xMin: 0,
    xMax: 1,
    xTicks: [0, 0.25, 0.5, 0.75, 1],
    yMin: 0,
    yMax: 1.05,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [
      { values: curves.data, colorIndex: 0 },
      { values: curves.partner, colorIndex: 2, dashed: true },
      { values: hw.THETAS.map(() => 1), colorIndex: 6, dotted: true },
    ],
  };
}

// --- Prova: Young e le palle di l^p ---

/** The exponent p as the box opens (an index of hw.HOLDER_PS), the corner (a, b) and the directions (in degrees) of x and y. */
const YOUNG_START = Object.freeze({ p: hw.HOLDER_PS.indexOf(hw.HOLDER_P_DEFAULT), a: 1.2, b: 0.8 });
const YOUNG_BOX = 2;
const BALLS_START = Object.freeze({ x: 30, y: 100 });

/** The rule of the corner (a, b): within [0, 2]^2 in hundredths, b <= 1 when p = 1 and a <= 1 when p = infinity; near the curve b = a^(p - 1) it sits on it, the case of equality. */
function youngConstrain(id, x, y, state, magnet) {
  const p = state.params.p;
  let a = hundredths(clampTo(x, 0, YOUNG_BOX));
  let b = hundredths(clampTo(y, 0, YOUNG_BOX));
  if (p === 1) {
    b = Math.min(b, 1);
    if (Math.abs(b - 1) <= magnet) b = 1;
  } else if (p === Infinity) {
    a = Math.min(a, 1);
    if (Math.abs(a - 1) <= magnet) a = 1;
  } else {
    const c = a ** (p - 1);
    if (c <= YOUNG_BOX && Math.abs(b - c) <= magnet) b = c;
  }
  return [a, b];
}

/** The handle of Young's box: the corner (a, b) of the rectangle. */
const youngHandles = () => [{ id: 'corner', x: YOUNG_START.a, y: YOUNG_START.b }];

/**
 * Young's inequality as areas: the curve s = t^(p - 1) (part 'curve'), the
 * area under it from 0 to a, a^p/p (part 'left'), the area at its left from
 * 0 to b, b^q/q (part 'right'), and the rectangle a b (part 'rectangle'),
 * which the two areas always cover. For p = 1 the curve is the line s = 1,
 * for p = infinity the line t = 1.
 */
function youngScene(state, width) {
  const p = state.params.p;
  const q = hw.conjugate(p);
  const [a, b] = state.at.corner;
  const axes = hw.equalAxes({ x0: 0, x1: 2.1, y0: 0, y1: 2.1 }, width, squareAspect(width), 'origin');
  const data = { ...axes, xName: 't', yName: 's', polygons: [], lines: [], curves: [], markers: [], texts: [] };
  if (p === 1) {
    data.lines.push({ a: 1, b: 0, along: 'x', color: 6, width: 2, part: 'curve' });
    data.polygons.push({ points: [[0, 0], [a, 0], [a, 1], [0, 1]], color: 0, alpha: 0.28, part: 'left' });
  } else if (p === Infinity) {
    data.lines.push({ a: 1, b: 0, along: 'y', color: 6, width: 2, part: 'curve' });
    data.polygons.push({ points: [[0, 0], [1, 0], [1, b], [0, b]], color: 2, alpha: 0.28, part: 'right' });
  } else {
    const f = (t) => t ** (p - 1);
    const g = (s) => s ** (q - 1);
    data.curves.push({ points: hw.curvePoints(f, 0, axes.x1, 240), color: 6, width: 2, part: 'curve' });
    if (a > 0) data.polygons.push({ points: [[0, 0], ...hw.curvePoints(f, 0, a, 120), [a, 0]], color: 0, alpha: 0.28, part: 'left' });
    if (b > 0) data.polygons.push({ points: [[0, 0], ...hw.curvePoints(g, 0, b, 120).map(([s, t]) => [t, s]), [0, b]], color: 2, alpha: 0.28, part: 'right' });
  }
  data.polygons.push({ points: [[0, 0], [a, 0], [a, b], [0, b]], fill: false, stroke: 1, width: 2, dashed: true, part: 'rectangle' });
  data.markers.push({ x: a, y: b, color: 1, radius: 6 });
  data.texts.push({ x: a, y: b, text: '(a, b)', color: 1, bold: true, dx: 9, dy: -9 });
  return data;
}

/** A point of the plane brought onto the unit sphere of l^p along its direction (null for the origin). */
const onSphere = (x, y, p) => {
  const r = hw.pNorm([x, y], p);
  return r > 0 ? [x / r, y / r] : null;
};

/** The handles of the box of the balls: x on the sphere of l^p, y on the sphere of l^q. */
function ballsHandles(p) {
  const q = hw.conjugate(p);
  const dir = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const x = onSphere(...dir(BALLS_START.x), p);
  const y = onSphere(...dir(BALLS_START.y), q);
  return [
    { id: 'x', x: x[0], y: x[1], part: 'x' },
    { id: 'y', x: y[0], y: y[1], part: 'y' },
  ];
}

/** The rule of the balls: x stays on the sphere of l^p, y on the sphere of l^q, and near y* (the dual of x) y sits on it. */
function ballsConstrain(id, x, y, state, magnet) {
  const p = state.params.p;
  if (id === 'x') return onSphere(x, y, p);
  const s = onSphere(x, y, hw.conjugate(p));
  if (!s) return null;
  const star = hw.dualVector(state.at.x, p);
  if (Math.hypot(s[0] - star[0], s[1] - star[1]) <= magnet) return [star[0], star[1]];
  return s;
}

/**
 * The two unit spheres in the plane: of l^p (part 'ballP', with its ball)
 * and of l^q (part 'ballQ', dashed); x and y on them (parts 'x' and 'y');
 * y*, the dual of x, with the line y*.z = 1 that touches the ball of l^p in
 * x and leaves it all on one side (part 'dual'): that is Hölder, x.y <= 1
 * for every y of the sphere of l^q, with equality at y*.
 */
function ballsScene(state, width) {
  const { p, names = { x: '1', y: '2' } } = state.params;
  const q = hw.conjugate(p);
  const x = state.at.x;
  const y = state.at.y;
  const star = hw.dualVector(x, p);
  const axes = hw.equalAxes({ x0: -1.45, x1: 1.45, y0: -1.45, y1: 1.45 }, width, squareAspect(width));
  const tangent = Math.abs(star[1]) >= Math.abs(star[0]) ? { a: 1 / star[1], b: -star[0] / star[1], along: 'x' } : { a: 1 / star[0], b: -star[1] / star[0], along: 'y' };
  return {
    ...axes,
    xName: names.x,
    yName: names.y,
    polygons: [
      { points: hw.unitSphere(p), color: 0, alpha: 0.1, stroke: 0, width: 2, part: 'ballP' },
      { points: hw.unitSphere(q), fill: false, stroke: 2, width: 1.8, dashed: true, part: 'ballQ' },
    ],
    lines: [{ ...tangent, color: 3, dashed: true, width: 1.4, part: 'dual' }],
    arrows: [
      { from: [0, 0], to: [x[0], x[1]], color: 0, width: 2.2, part: 'x' },
      { from: [0, 0], to: [y[0], y[1]], color: 2, width: 2.2, part: 'y' },
    ],
    markers: [
      { x: star[0], y: star[1], color: 3, radius: 5, part: 'dual' },
      { x: y[0], y: y[1], color: 2, radius: 4.5, part: 'y' },
      { x: x[0], y: x[1], color: 0, radius: 4.5, part: 'x' },
    ],
    texts: [
      { x: x[0], y: x[1], text: 'x', color: 0, bold: true, dx: 9, dy: -9, part: 'x' },
      { x: y[0], y: y[1], text: 'y', color: 2, bold: true, dx: 9, dy: -9, part: 'y' },
      { x: star[0], y: star[1], text: 'y*', color: 3, dx: 9, dy: 16, part: 'dual' },
    ],
  };
}

// --- Prova: l'attacco peggiore a un IDS ---

/** The box as it opens: indices of hw.ATTACK_PS and hw.ATTACK_EPS. */
const ATTACK_START = Object.freeze({ p: hw.ATTACK_PS.indexOf(hw.ATTACK_DEFAULT.p), eps: hw.ATTACK_EPS.indexOf(hw.ATTACK_DEFAULT.eps) });

let attackCache = null;

/** The plane of the attack: the detector of the two columns, the records grouped by class on a grid of fiftieths (part 'normal' and part 'attacks'), the box of the axes and the record the box opens on. */
function attackPlane() {
  if (attackCache) return attackCache;
  const det = hw.linearDetector(hw.DETECTOR_PAIR);
  const [f1, f2] = det.features;
  const fifty = (v) => Math.round(v * 50) / 50;
  const groups = [0, 1].map((cls) => {
    const xs = [];
    const ys = [];
    for (let i = 0; i < det.n; i++) {
      if (det.label[i] !== cls) continue;
      xs.push(fifty(f1.z[i]));
      ys.push(fifty(f2.z[i]));
    }
    return hw.groupPoints(xs, ys);
  });
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < det.n; i++) {
    x0 = Math.min(x0, f1.z[i]);
    x1 = Math.max(x1, f1.z[i]);
    y0 = Math.min(y0, f2.z[i]);
    y1 = Math.max(y1, f2.z[i]);
  }
  const pad = 0.25;
  attackCache = { det, groups, box: { x0: x0 - pad, x1: x1 + pad, y0: y0 - pad, y1: y1 + pad }, start: hw.attackStart() };
  return attackCache;
}

/** The handle of the box: the record the attacker starts from. */
function attackHandles() {
  const { start } = attackPlane();
  return [{ id: 'record', x: hundredths(start.z[0]), y: hundredths(start.z[1]) }];
}

/** The record moves anywhere in the box, in hundredths of a standard deviation. */
function attackConstrain(id, x, y) {
  const { box } = attackPlane();
  return [hundredths(clampTo(x, box.x0, box.x1)), hundredths(clampTo(y, box.y0, box.y1))];
}

/** What the box computes for the record z0: its score, the drop eps ||w||_q of the worst move, the landing point and whether it passes; the distance s/||w||_q. */
function attackFacts(z0, p, eps) {
  const { det } = attackPlane();
  const move = hw.worstAttack(det.w, p, eps);
  const score = det.b + det.w[0] * z0[0] + det.w[1] * z0[1];
  const land = [z0[0] + move.delta[0], z0[1] + move.delta[1]];
  const after = score - move.drop;
  return { z: z0, p, q: move.q, eps, score, normW: move.normW, drop: move.drop, delta: move.delta, land, after, alarm: score > 0, evades: score > 0 && after <= 0, distance: score / move.normW };
}

/**
 * The plane of the attack: the records (normal and attacks), the
 * threshold s(z) = 0 of the detector (part 'boundary'), the strip of the
 * alarms that a move of size eps undoes, 0 < s <= eps ||w||_q (part
 * 'strip'), the ball of l^p of radius eps around the record (part 'ball'),
 * and the worst move delta* with the landing point (part 'move').
 */
function attackScene(state, width) {
  const { det, groups, box } = attackPlane();
  const { p, eps } = state.params;
  const names = state.params.names || { x: 'z1', y: 'z2' };
  const z0 = state.at.record;
  const a = attackFacts(z0, p, eps);
  const axes = hw.equalAxes(box, width, width < 520 ? 0.95 : 0.66);
  const level = (s) => ({ a: (s - det.b) / det.w[1], b: -det.w[0] / det.w[1] });
  const L0 = level(0);
  const L1 = level(a.drop);
  const on = (L, x) => L.a + L.b * x;
  return {
    ...axes,
    xName: names.x,
    yName: names.y,
    points: [
      { xs: groups[0].xs, ys: groups[0].ys, weights: groups[0].weights, color: 2, alpha: 0.4, part: 'normal' },
      { xs: groups[1].xs, ys: groups[1].ys, weights: groups[1].weights, color: 1, alpha: 0.4, part: 'attacks' },
    ],
    polygons: [
      { points: [[axes.x0, on(L0, axes.x0)], [axes.x1, on(L0, axes.x1)], [axes.x1, on(L1, axes.x1)], [axes.x0, on(L1, axes.x0)]], color: 3, alpha: 0.16, part: 'strip' },
      { points: hw.unitSphere(p, 120).map(([u, v]) => [z0[0] + eps * u, z0[1] + eps * v]), color: 4, alpha: 0.12, stroke: 4, width: 1.6, part: 'ball' },
    ],
    lines: [
      { a: L0.a, b: L0.b, along: 'x', color: 'text', width: 1.8, part: 'boundary' },
      { a: L1.a, b: L1.b, along: 'x', color: 3, dashed: true, width: 1.2, part: 'strip' },
    ],
    arrows: eps > 0 ? [{ from: z0, to: a.land, color: 4, width: 2.4, part: 'move' }] : [],
    markers: [
      { x: a.land[0], y: a.land[1], color: a.evades ? 2 : 4, radius: 4.5, part: 'move' },
      { x: z0[0], y: z0[1], color: 'highlight', radius: 6.5 },
    ],
  };
}

let evasionCache = null;

/** The share of the detected attacks that the worst move undoes, for the three norms, with the detector of two columns (pair) and of fourteen (full). */
function evasionCurves() {
  if (!evasionCache) {
    const pair = hw.linearDetector(hw.DETECTOR_PAIR);
    const full = hw.fullDetector();
    evasionCache = { pair: hw.ATTACK_PS.map((p) => hw.evasion(pair, p)), full: hw.ATTACK_PS.map((p) => hw.evasion(full, p)), detectors: { pair, full } };
  }
  return evasionCache;
}

/** The shares against eps: the detector of two columns solid (series 0 to 2: p = infinity, 2, 1), of fourteen dashed (series 3 to 5). */
function evasionData(curves, decimal = '.') {
  return {
    x: hw.ATTACK_EPS.slice(),
    xMin: 0,
    xMax: 3,
    xTicks: [0, 0.5, 1, 1.5, 2, 2.5, 3],
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [...curves.pair.map((e, i) => ({ values: e.shares, colorIndex: i })), ...curves.full.map((e, i) => ({ values: e.shares, colorIndex: i, dashed: true }))],
  };
}

/** The handle of the chart of the shares: eps, the same as the slider. */
const epsHandles = (eps, F) => [{ id: 'eps', axis: 'x', value: eps, values: hw.ATTACK_EPS, label: `ε = ${F.plain(eps)}` }];

// ---------------------------------------------------------------------------
// I dati dei grafici dell'Esercizio 2
// ---------------------------------------------------------------------------

/**
 * The scatter of a dataset with the line of least squares (part 'line'),
 * the parabola (part 'parabola') and the centre (part 'centre'); equal
 * points once, larger when they are many. `groups` says which points each
 * dot stands for (the label).
 */
function scatterData(points, q, names, { decimal = '.', line = true, parabola = true } = {}) {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys);
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
    lines: [],
    curves: [],
    markers: [{ x: q.m.meanX, y: q.m.meanY, color: 'text', radius: 4.5, part: 'centre' }],
  };
  if (line && q.line) data.lines.push({ a: q.line.coef[0], b: q.line.coef[1], along: 'x', color: 1, part: 'line' });
  if (parabola && q.parabola) data.curves.push({ points: hw.curvePoints(q.parabola.at, axes.x0, axes.x1), color: 2, width: 2.4, part: 'parabola' });
  return { data, groups };
}

/** The two parabolas: y on x (part 'yx') and x on y (part 'xy', dashed), with the two lines thin (parts 'lineYx' and 'lineXy'). */
function twoParabolasData(points, two, names, decimal = '.') {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys);
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points', alpha: 0.6 }],
    lines: [],
    curves: [],
  };
  const { yx, xy } = two;
  if (yx.line) data.lines.push({ a: yx.line.coef[0], b: yx.line.coef[1], along: 'x', color: 1, width: 1.2, part: 'lineYx' });
  if (xy.line) data.lines.push({ a: xy.line.coef[0], b: xy.line.coef[1], along: 'y', color: 6, dashed: true, width: 1.2, part: 'lineXy' });
  if (yx.parabola) data.curves.push({ points: hw.curvePoints(yx.parabola.at, axes.x0, axes.x1), color: 2, width: 2.4, part: 'yx' });
  if (xy.parabola) data.curves.push({ points: hw.curvePoints(xy.parabola.at, axes.y0, axes.y1).map(([y, x]) => [x, y]), color: 3, width: 2.4, dashed: true, part: 'xy' });
  return { data, groups };
}

/** The residuals of the line (part 'line') and of the parabola (part 'parabola') against x, with the line at 0. */
function residualsData(points, q, names, decimal = '.') {
  const eLine = q.line.residuals;
  const ePar = q.parabola ? q.parabola.residuals : eLine;
  const all = [...eLine, ...ePar];
  const axes = hw.planeAxes([...points.xs, ...points.xs], all);
  const gl = hw.groupPoints(points.xs, eLine);
  const gp = hw.groupPoints(points.xs, ePar);
  return {
    groups: [gl, gp],
    data: {
      ...axes,
      xName: names.x,
      yName: names.residual,
      decimal,
      points: [
        { xs: gl.xs, ys: gl.ys, weights: gl.weights.some((w) => w > 1) ? gl.weights : undefined, color: 1, part: 'line', alpha: 0.6 },
        { xs: gp.xs, ys: gp.ys, weights: gp.weights.some((w) => w > 1) ? gp.weights : undefined, color: 2, part: 'parabola', alpha: 0.6 },
      ],
      lines: [{ a: 0, b: 0, along: 'x', color: 6, width: 1.2, part: 'zero' }],
    },
  };
}

/** R^2 of the parabola (series 0) and r^2 of the line (series 1) as the curvature c goes from -2 to 2. */
function equalityCurveData(curve, decimal = '.') {
  return {
    x: hw.CURVATURES.slice(),
    xTicks: [-2, -1, 0, 1, 2],
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [
      { values: curve.R2, colorIndex: 2 },
      { values: curve.r2, colorIndex: 1 },
    ],
  };
}

/** R^2 (series 0) and adjusted R^2 (series 1) by degree. */
function degreeData(rows, decimal = '.') {
  const all = rows.flatMap((r) => [r.r2, r.adjR2]).filter(Number.isFinite);
  const lo = Math.max(-0.05, Math.min(0, ...all) - 0.05);
  return {
    x: rows.map((r) => r.degree),
    xTicks: rows.map((r) => r.degree),
    yMin: lo,
    yMax: 1.02,
    yTicks: hw.niceTicks(lo, 1, 5),
    decimal,
    series: [
      { values: rows.map((r) => r.r2), colorIndex: 2 },
      { values: rows.map((r) => (Number.isFinite(r.adjR2) ? r.adjR2 : null)), colorIndex: 1 },
    ],
  };
}

/** The polynomial of degree d on the data (part 'fit'), with the points; the animation goes through the degrees, and its last step is the highest one. */
function degreeFitData(points, rows, degree, names, decimal = '.') {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys, { pad: 0.12 });
  const row = rows.find((r) => r.degree === degree) || rows[rows.length - 1];
  return {
    groups,
    data: {
      ...axes,
      xName: names.x,
      yName: names.y,
      decimal,
      points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
      curves: row ? [{ points: hw.curvePoints(row.fit.at, axes.x0, axes.x1, 320), color: 2, width: 2.2, part: 'fit' }] : [],
    },
  };
}

/** The animation of 2.6: one degree per step, from the line to the highest degree. */
function degreeAnimation(points, rows, names, decimal = '.') {
  return { frames: rows.length, ms: 900, at: (t) => degreeFitData(points, rows, rows[t].degree, names, decimal).data };
}

// ---------------------------------------------------------------------------
// Le legende: ogni voce { label, color | paletteKey, dashed?, box?, parts }
// e' un pulsante che nasconde le sue parti del disegno (`hidden` dei dati)
// ---------------------------------------------------------------------------

const legends = {
  path: (text) => [
    { label: text.legends.path, color: 0, parts: ['path'] },
    { label: text.legends.arrivals, color: 0, box: true, parts: ['arrivals', 'rug'] },
    { label: text.legends.mean, color: 6, dashed: true, parts: ['mean'] },
  ],
  gaps: (text) => [
    { label: text.legends.gapsBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.expDensity, color: 2, parts: ['curve'] },
  ],
  ecdf: (text, theory) => [
    { label: text.legends.ecdf, color: 0, parts: ['ecdf'] },
    { label: theory, color: 2, parts: ['cdf'] },
    { label: text.legends.ks, paletteKey: 'highlight', parts: ['ks'] },
  ],
  qq: (text) => [
    { label: text.legends.quantiles, color: 0, box: true, parts: ['points'] },
    { label: text.legends.diagonal, color: 2, dashed: true, parts: ['diagonal'] },
  ],
  memory: (text, lambda, F) => [
    ...hw.MEMORY_SHIFTS.map((f, i) => ({ label: text.legends.memoryShift(f, lambda, F), color: [0, 1, 3, 4][i], parts: [`series:${i}`] })),
    { label: text.legends.memoryTheory, color: 2, dashed: true, parts: ['series:4'] },
  ],
  order: (text, k) => [
    { label: text.legends.orderBars(k), color: 0, box: true, parts: ['bars'] },
    { label: text.legends.gammaDensity(k), color: 2, parts: ['curve'] },
    { label: text.legends.normalApprox, color: 3, dashed: true, parts: ['fisher'] },
  ],
  counts: (text) => [
    { label: text.legends.countBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.poissonPmf, color: 2, box: true, parts: ['pmf'] },
  ],
  liveGaps: (text) => [
    { label: text.legends.gapsBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.expDensity, color: 2, parts: ['curve'] },
  ],
  liveCounts: (text) => [
    { label: text.legends.windowBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.poissonPmf, color: 2, box: true, parts: ['pmf'] },
  ],
  gridCounts: (text) => [
    { label: text.legends.gridBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.poissonPmf, color: 2, box: true, parts: ['poisson'] },
    { label: text.legends.binomialPmf, color: 3, box: true, parts: ['binomial'] },
  ],
  distances: (text) => [
    { label: text.legends.tv, color: 0, parts: ['series:0'] },
    { label: text.legends.barbourHall, color: 1, dashed: true, parts: ['series:1'] },
    { label: text.legends.gapDistance, color: 2, parts: ['series:2'] },
  ],
  super: (text) => [
    { label: text.legends.benign, color: 0, parts: ['benign'] },
    { label: text.legends.attack, color: 1, parts: ['attack'] },
    { label: text.legends.merged, color: 2, parts: ['merged'] },
  ],
  thin: (text) => [
    { label: text.legends.randomThin, color: 0, box: true, parts: ['random'] },
    { label: text.legends.regularThin, color: 1, box: true, parts: ['regular'] },
  ],
  labHist: (text) => [
    { label: text.legends.labBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.labExp, color: 2, parts: ['curve'] },
  ],
  labRate: (text) => [
    { label: text.legends.labRate, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.labMeanRate, color: 2, dashed: true, parts: ['mean'] },
  ],
  scatter: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.line, color: 1, parts: ['line'] },
    { label: text.legends.parabola, color: 2, parts: ['parabola'] },
    { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
  ],
  editor: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.line, color: 1, parts: ['line'] },
    { label: text.legends.parabola, color: 2, parts: ['parabola'] },
  ],
  two: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.parabolaYx, color: 2, parts: ['yx'] },
    { label: text.legends.parabolaXy, color: 3, dashed: true, parts: ['xy'] },
    { label: text.legends.lineYx, color: 1, parts: ['lineYx'] },
    { label: text.legends.lineXy, color: 6, dashed: true, parts: ['lineXy'] },
  ],
  residuals: (text) => [
    { label: text.legends.residualsLine, color: 1, box: true, parts: ['line'] },
    { label: text.legends.residualsParabola, color: 2, box: true, parts: ['parabola'] },
    { label: text.legends.zero, color: 6, parts: ['zero'] },
  ],
  equalityCurve: (text) => [
    { label: text.legends.R2, color: 2, parts: ['series:0'] },
    { label: text.legends.r2, color: 1, parts: ['series:1'] },
  ],
  degrees: (text) => [
    { label: text.legends.R2, color: 2, parts: ['series:0'] },
    { label: text.legends.adjR2, color: 1, parts: ['series:1'] },
  ],
  degreeFit: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.polynomial, color: 2, parts: ['fit'] },
  ],
  vectors: (text) => [
    { label: text.legends.vectorX, color: 0, parts: ['x'] },
    { label: text.legends.vectorY, color: 4, parts: ['y'] },
    { label: text.legends.projection, color: 2, parts: ['projection'] },
    { label: text.legends.residualZ, color: 1, dashed: true, parts: ['residual'] },
    { label: text.legends.span, color: 6, dashed: true, parts: ['span'] },
    { label: text.legends.parallelogram, color: 3, box: true, parts: ['parallelogram'] },
    { label: text.legends.angle, color: 1, parts: ['angle'] },
  ],
  schwarzParabola: (text) => [
    { label: text.legends.qCurve, color: 0, parts: ['curve'] },
    { label: text.legends.qMinimum, paletteKey: 'highlight', box: true, parts: ['minimum'] },
    { label: text.legends.qStart, color: 4, box: true, parts: ['start'] },
    { label: text.legends.zero, color: 6, parts: ['zero'] },
  ],
  rLaw: (text, n) => [
    { label: text.legends.rBars(n), color: 0, box: true, parts: ['bars'] },
    { label: text.legends.rDensity(n), color: 2, parts: ['curve'] },
    { label: text.legends.rNormal(n), color: 3, dashed: true, parts: ['normal'] },
  ],
  triangles: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.line, color: 1, parts: ['line'] },
    { label: text.legends.triangles, color: 3, box: true, parts: ['triangles'] },
    { label: text.legends.largest, color: 1, parts: ['largest'] },
    { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
  ],
  powerMeans: (text) => hw.MEAN_COLUMNS.map((c, i) => ({ label: text.legends.meanColumn(c), color: [0, 1, 2, 4][i], parts: [`series:${i}`] })),
  holder: (text) => [
    { label: text.legends.holderPair, color: 0, parts: ['series:0'] },
    { label: text.legends.holderPartner, color: 2, dashed: true, parts: ['series:1'] },
    { label: text.legends.holderBound, color: 6, dashed: true, parts: ['series:2'] },
  ],
  young: (text) => [
    { label: text.legends.youngCurve, color: 6, parts: ['curve'] },
    { label: text.legends.youngLeft, color: 0, box: true, parts: ['left'] },
    { label: text.legends.youngRight, color: 2, box: true, parts: ['right'] },
    { label: text.legends.youngRectangle, color: 1, dashed: true, parts: ['rectangle'] },
  ],
  balls: (text) => [
    { label: text.legends.ballP, color: 0, parts: ['ballP'] },
    { label: text.legends.ballQ, color: 2, dashed: true, parts: ['ballQ'] },
    { label: text.legends.vectorX, color: 0, box: true, parts: ['x'] },
    { label: text.legends.vectorY, color: 2, box: true, parts: ['y'] },
    { label: text.legends.dual, color: 3, dashed: true, parts: ['dual'] },
  ],
  attack: (text) => [
    { label: text.legends.normalRecords, color: 2, box: true, parts: ['normal'] },
    { label: text.legends.attackRecords, color: 1, box: true, parts: ['attacks'] },
    { label: text.legends.boundary, paletteKey: 'text', parts: ['boundary'] },
    { label: text.legends.strip, color: 3, box: true, parts: ['strip'] },
    { label: text.legends.ball, color: 4, box: true, parts: ['ball'] },
    { label: text.legends.move, color: 4, parts: ['move'] },
  ],
  evasion: (text) => [
    ...hw.ATTACK_PS.map((p, i) => ({ label: text.legends.evasionPair(p), color: i, parts: [`series:${i}`] })),
    ...hw.ATTACK_PS.map((p, i) => ({ label: text.legends.evasionFull(p), color: i, dashed: true, parts: [`series:${i + 3}`] })),
  ],
};

// ---------------------------------------------------------------------------
// Le etichette sotto il puntatore: (hit, hidden) => testo, o null
// ---------------------------------------------------------------------------

const seriesOn = (hidden, i) => !hidden.includes(`series:${i}`);

const tips = {
  /** An arrival of a path: its number, its time and its gap from the one before. */
  path: (arrivals, T) => (hit) => {
    if (hit.set !== 0) return null;
    const i = hit.index;
    return T.arrival(i + 1, arrivals[i], i ? arrivals[i] - arrivals[i - 1] : arrivals[i]);
  },
  /** A bar of a histogram: its range, its count and its share. */
  bar: (chart, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.bar(b.from, b.to, b.count, chart.total ? b.count / chart.total : 0) : null;
  },
  /** A bar of the counts: k, how many times, against the expected. */
  count: (chart, expected, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.count(b.k, b.count, chart.total, expected(b.k)) : null;
  },
  /** A step of an empirical distribution function: the value, F_n there and F. */
  ecdf: (sorted, cdf, T) => (hit) => {
    if (hit.kind === 'marker') return null;
    const i = hit.index;
    return T.ecdf(sorted[i], (i + 1) / sorted.length, cdf(sorted[i]));
  },
  /** A point of a quantile plot. */
  qq: (qq, T) => (hit) => (hit.set === 0 ? T.qq(hit.index + 1, qq.qs[hit.index], qq.sorted[hit.index]) : null),
  /** The curves of the lack of memory at t. */
  memory: (memory, F, T) => (hit, hidden = []) => {
    const i = hit.index;
    const parts = memory.curves.map((c, k) => (seriesOn(hidden, k) && c.values[i] !== null ? T.memoryPart(hw.MEMORY_SHIFTS[k], c.values[i]) : null)).filter(Boolean);
    return T.memory(memory.ts[i], parts, seriesOn(hidden, 4) ? memory.theory[i] : null);
  },
  /** The distances of the grid at p. */
  distances: (rows, T) => (hit, hidden = []) => {
    const r = rows[hit.index];
    return T.distances(r.p, r.n, seriesOn(hidden, 0) ? r.tv : null, seriesOn(hidden, 1) ? r.barbourHall : null, seriesOn(hidden, 2) ? r.gap : null);
  },
  /** The merged stream at an arrival. */
  super: (s, T) => (hit) => {
    if (hit.set !== 0) return null;
    const i = hit.index;
    return T.merged(i + 1, s.times[i], !!s.isAttack[i]);
  },
  /** The counts of a repetition of the thinning. */
  thin: (chart, T) => (hit) => {
    const g = chart.groups[hit.set];
    if (!g) return null;
    return T.thin(hit.set === 0, g.xs[hit.index], g.ys[hit.index], g.weights[hit.index]);
  },
  /** A window of the rate of a stream of the laboratory. */
  labRate: (chart, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.labRate(b.from, b.to, b.count, b.value, chart.mean) : null;
  },
  /** A dot of a scatter: its coordinates and how many points it stands for; the centre. */
  scatter: (groups, q, names, T) => (hit) => {
    if (hit.kind === 'marker') return T.centre(q.m.meanX, q.m.meanY);
    if (hit.set !== 0) return null;
    const x = groups.xs[hit.index];
    return T.point(names, x, groups.ys[hit.index], groups.weights[hit.index], q.line ? q.line.at(x) : null, q.parabola ? q.parabola.at(x) : null);
  },
  /** A residual of the line or of the parabola. */
  residuals: (chart, names, T) => (hit) => {
    const g = chart.groups[hit.set];
    if (!g) return null;
    return T.residual(hit.set === 0, names.x, g.xs[hit.index], g.ys[hit.index], g.weights[hit.index]);
  },
  /** R^2 and r^2 at a curvature. */
  equality: (curve, T) => (hit, hidden = []) => {
    const i = hit.index;
    return T.equalityAt(hw.CURVATURES[i], seriesOn(hidden, 0) ? curve.R2[i] : null, seriesOn(hidden, 1) ? curve.r2[i] : null);
  },
  /** A point of the chart of the polynomials: its coordinates and how many points it stands for. */
  fitPoint: (groups, names, T) => (hit) => (hit.set === 0 ? T.point(names, groups.xs[hit.index], groups.ys[hit.index], groups.weights[hit.index], null, null) : null),
  /** A degree: R^2 and adjusted R^2. */
  degrees: (rows, T) => (hit, hidden = []) => {
    const r = rows[hit.index];
    return T.degree(r.degree, seriesOn(hidden, 0) ? r.r2 : null, seriesOn(hidden, 1) ? r.adjR2 : null);
  },
  /** The parabola q(t): a value of the curve, its minimum, its value at t = 0. */
  schwarzParabola: (f, T) => (hit) => {
    if (hit.kind === 'marker') return hit.index === 0 ? T.qStart(f.xx) : T.qMinimum(f.t, f.least);
    if (hit.set !== 0) return null;
    const t = f.t - 2 + hit.index / 20;
    return T.qAt(t, f.at(t));
  },
  /** The power means at p, one value per column shown. */
  powerMeans: (curves, T) => (hit, hidden = []) => {
    const parts = curves.map((c, k) => (seriesOn(hidden, k) ? T.meanPart(c.name, c.ratios[hit.index]) : null)).filter(Boolean);
    return T.means(hw.MEAN_PS[hit.index], parts);
  },
  /** Hölder's ratio at theta = 1/p, for the pair and for the partner. */
  holder: (curves, T) => (hit, hidden = []) => {
    const theta = hw.THETAS[hit.index];
    return T.holderAt(theta, hw.thetaP(theta), seriesOn(hidden, 0) ? curves.data[hit.index] : null, seriesOn(hidden, 1) ? curves.partner[hit.index] : null, curves.p0);
  },
  /** The shares of the attacks undone at eps, by norm and by detector. */
  evasion: (curves, T) => (hit, hidden = []) => {
    const parts = [];
    curves.pair.forEach((e, i) => {
      if (seriesOn(hidden, i)) parts.push(T.evasionPart(e.p, false, e.shares[hit.index]));
    });
    curves.full.forEach((e, i) => {
      if (seriesOn(hidden, i + 3)) parts.push(T.evasionPart(e.p, true, e.shares[hit.index]));
    });
    return T.evasion(hw.ATTACK_EPS[hit.index], parts);
  },
  /** A dot of the plane of the attack: how many records of that class it stands for, and their score. */
  attackPoint: (T) => (hit) => {
    if (!(hit.set === 0 || hit.set === 1)) return null;
    const { groups, det } = attackPlane();
    const g = groups[hit.set];
    const z = [g.xs[hit.index], g.ys[hit.index]];
    return T.record(hit.set === 1, g.weights[hit.index], z, det.b + det.w[0] * z[0] + det.w[1] * z[1]);
  },
};

// ---------------------------------------------------------------------------
// Tabelle legate ai grafici
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
const LINKED_TABLES = Object.freeze({
  distances: 'hw9-distances-table',
  degrees: 'hw9-degrees-table',
  holder: 'hw9-holder-table',
});

const tableById = (id) => () => document.getElementById(id);

const links = {
  /** The distances of the grid: a row is a value of p, the same point of the chart. */
  distances: Object.freeze({ table: tableById(LINKED_TABLES.distances), row: (hit) => hit.index, point: (row) => row }),
  /** The degrees: a row is a degree, the same point of the chart. */
  degrees: Object.freeze({ table: tableById(LINKED_TABLES.degrees), row: (hit) => hit.index, point: (row) => row }),
  /** Hölder: a row is an exponent p, the point theta = 1/p of the chart. */
  holder: Object.freeze({
    table: tableById(LINKED_TABLES.holder),
    row: (hit) => hw.HOLDER_TABLE_PS.findIndex((p) => hw.THETAS[hit.index] === (p === Infinity ? 0 : 1 / p)),
    point: (row) => hw.THETAS.indexOf(hw.HOLDER_TABLE_PS[row] === Infinity ? 0 : 1 / hw.HOLDER_TABLE_PS[row]),
  }),
};

// ---------------------------------------------------------------------------
// Le tabelle calcolate
// ---------------------------------------------------------------------------

/** One row of the comparison of 1.2: the R counts N(T) of a method (variance, dispersion, chi-square against Poisson) and the KS test of the gaps of one path. */
function methodRow(method, counts, { lambda, T }) {
  const disp = hw.dispersionTest(counts);
  const fit = hw.poissonFitTest(counts, lambda * T);
  const path = hw.simulateProcess({ lambda, T, method });
  const ks = path.length >= 3 ? hw.ksAgainst(hw.gapsOf(path), (x) => hw.expCdf(x, lambda)) : null;
  return { method, mean: disp.mean, variance: disp.variance, ratio: disp.ratio, dispersion: disp, fit, ks, n: path.length };
}

/** The comparison of the three methods of 1.2, a little at a time: it yields { done, total } repetitions and returns the three rows. */
function* methodRowSteps({ lambda, T, R }) {
  const rows = [];
  for (let m = 0; m < hw.METHODS.length; m++) {
    const method = hw.METHODS[m];
    const steps = hw.methodCountSteps(method, { lambda, T, R });
    let step = steps.next();
    while (!step.done) {
      yield { done: m * R + step.value.done, total: hw.METHODS.length * R };
      step = steps.next();
    }
    rows.push(methodRow(method, step.value, { lambda, T }));
  }
  return rows;
}

/** The same in one call. */
function methodRows(options) {
  const steps = methodRowSteps(options);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** The arrival times T_k for every order: the moments and the KS test against Gamma(k, lambda). */
function orderRows(reps, lambda) {
  return hw.ORDERS.map((k, i) => hw.orderAnalysis(reps.times[i], k, lambda));
}

/** The streams of the laboratory with their analysis: the hosts, the twenty merged (all, and while all are active), -T4 and -T1. */
function labRows() {
  return hw.labSets().map((s) => ({ key: s.key, kind: s.kind, scenario: s.scenario, host: s.host, ...hw.labAnalysis(s.gaps) }));
}

/** The exponential samples simulated for every Lilliefors p-value: the smallest p-value is then 1/1000. */
const LILLIEFORS_B = 999;

/** The streams whose Lilliefors p-value is simulated and enters the summary of the tests: one host, the merged streams and the scanner. */
const LAB_TESTED = Object.freeze(['host-10.10.1.11', 'benign', 'benign-active', 'nmap-T4', 'nmap-T1']);

/**
 * Lilliefors' p-value of every stream of the laboratory, a little at a
 * time: it yields { done, total } streams and returns them by key. Each
 * stream has its own repetition of the generator, so a value does not
 * depend on the order.
 */
function* labLillieforsSteps() {
  const sets = hw.labSets();
  const out = {};
  for (let i = 0; i < sets.length; i++) {
    const steps = hw.lillieforsSteps(sets[i].gaps, { B: LILLIEFORS_B, j: i });
    let step = steps.next();
    while (!step.done) {
      yield { done: i, total: sets.length };
      step = steps.next();
    }
    out[sets[i].key] = step.value;
  }
  return out;
}

/** The delay of nmap -T1 between probes, in seconds (nmap's documentation: the "sneaky" template waits 15 seconds). */
const T1_DELAY = 15;

/**
 * What the texts of 1.7 quote about the laboratory, all measured: the
 * range over the twenty hosts (coefficient of variation, share of short
 * gaps, gaps longer than half a second, shortest gap), the window where all
 * of them are active and the rate in it (in its first two seconds and
 * after), when the last host ends, and how the gaps of -T1 fall on the
 * multiples of its delay.
 */
function labFacts(rows) {
  const sets = hw.labSets();
  const hosts = sets.filter((s) => s.kind === 'host');
  const hostRows = rows.filter((r) => r.kind === 'host');
  const longs = hosts.map((s) => Array.from(s.gaps).filter((g) => g > 0.5).length);
  const active = sets.find((s) => s.key === 'benign-active');
  const start = Array.from(active.times).filter((t) => t < active.from + 2).length;
  const t1 = sets.find((s) => s.key === 'nmap-T1');
  const t1gaps = Array.from(t1.gaps);
  const row = (key) => rows.find((r) => r.key === key);
  return {
    hosts: hosts.length,
    cvMin: Math.min(...hostRows.map((r) => r.cv)),
    cvMax: Math.max(...hostRows.map((r) => r.cv)),
    shortMin: Math.min(...hostRows.map((r) => r.shortShare)),
    shortMax: Math.max(...hostRows.map((r) => r.shortShare)),
    shortExpected: hostRows[0].shortExpected,
    longMin: Math.min(...longs),
    longMax: Math.max(...longs),
    minGap: Math.min(...hosts.map((s) => Math.min(...s.gaps))),
    from: active.from,
    to: active.to,
    end: Math.max(...hosts.map((s) => s.times[s.times.length - 1])),
    rateStart: start / 2,
    rateRest: (active.times.length - start) / (active.to - active.from - 2),
    merged: row('benign'),
    active: row('benign-active'),
    t4: row('nmap-T4'),
    t1: row('nmap-T1'),
    t1n: t1gaps.length,
    t1multiples: [1, 2, 3].map((k) => t1gaps.filter((g) => Math.abs(g - k * T1_DELAY) < 0.05).length),
    t1near0: t1gaps.filter((g) => g < 0.001).length,
  };
}

/** The datasets of the table of 2.5 besides the one chosen: the four of Anscombe, Galton, two pairs of NSL-KDD, the simulated parabola at c = 0 and at c = 1 with the x symmetric. */
const EQUALITY_DATASETS = Object.freeze([
  { key: 'anscombe1', choice: { source: 'anscombe', set: 0 } },
  { key: 'anscombe2', choice: { source: 'anscombe', set: 1 } },
  { key: 'anscombe3', choice: { source: 'anscombe', set: 2 } },
  { key: 'anscombe4', choice: { source: 'anscombe', set: 3 } },
  { key: 'galton', choice: { source: 'galton' } },
  { key: 'nslBytes', choice: { source: 'nslkdd', x: 'src_bytes', y: 'dst_bytes', cls: 'all', transform: 'log' } },
  { key: 'nslSame', choice: { source: 'nslkdd', x: 'same_srv_rate', y: 'diff_srv_rate', cls: 'all', transform: 'none' } },
  { key: 'simulatedLine', choice: { source: 'simulated', n: 100, c: 0, sigma: 0.5, shift: 0, seed: hw.DEFAULT_SEED, draw: 0 } },
  { key: 'simulatedCurve', choice: { source: 'simulated', n: 100, c: 1, sigma: 0.5, shift: 0, seed: hw.DEFAULT_SEED, draw: 0 } },
]);

/** One row of the table of 2.5: r^2, R^2, their difference, the partial correlation, the F test, and the exact identities. */
function equalityRow(points) {
  const q = hw.quadraticModel(points.xs, points.ys);
  if (q.R2 === null) return null;
  const e = hw.exactQuadratic(points.xs, points.ys);
  return { n: q.n, r2: q.r2, R2: q.R2, gap: q.gap, partial: q.partial, identifiable: q.identifiable, pF: q.pF, log10pF: q.log10pF, F: q.F, fitEqual: e.ok ? e.fitEqual : null, decomposition: e.ok ? e.decompositionEqual : null, singular: !e.ok && e.reason === 'singular' };
}

/** The table of 2.5, computed once. */
function equalityRows() {
  return EQUALITY_DATASETS.map((d) => ({ key: d.key, ...equalityRow(hw.datasetPoints(d.choice)) }));
}

/** The table of the numerics of 2.7: one row per offset. */
const numericRows = () => hw.NUMERIC_OFFSETS.map((_, k) => hw.numericRow(k));

// ---------------------------------------------------------------------------
// "Prova: il processo dal vivo": lo stato del processo che scorre
// ---------------------------------------------------------------------------

/**
 * A live process of rate lambda (stream 'live', repetition `draw`): its
 * clock advances with `advance(dt)`; it keeps the arrivals so far, their
 * gaps and the counts of the windows of length LIVE_WINDOW already closed.
 */
function createLive(lambda, draw = 0) {
  const next = hw.generator(hw.DEFAULT_SEED, 'live', draw);
  const arrivals = [];
  let clock = 0;
  let upcoming = hw.exponentialValue(next, lambda);
  return {
    lambda,
    get clock() {
      return clock;
    },
    arrivals,
    advance(dt) {
      clock += Math.max(0, dt);
      while (upcoming <= clock && arrivals.length < LIVE_MAX_ARRIVALS) {
        arrivals.push(upcoming);
        upcoming += hw.exponentialValue(next, lambda);
      }
      if (arrivals.length >= LIVE_MAX_ARRIVALS) clock = Math.min(clock, arrivals[arrivals.length - 1]);
    },
    get full() {
      return arrivals.length >= LIVE_MAX_ARRIVALS;
    },
    /** A copy of the state, for the charts: { lambda, clock, arrivals }. */
    snapshot() {
      return { lambda, clock, arrivals: Float64Array.from(arrivals) };
    },
  };
}

/** The arrivals of a live process per window of LIVE_WINDOW seconds, only the windows already closed. */
function liveWindows(snap) {
  const closed = Math.max(0, Math.floor(snap.clock / LIVE_WINDOW));
  const counts = new Int32Array(closed);
  for (const t of snap.arrivals) {
    const w = Math.floor(t / LIVE_WINDOW);
    if (w < closed) counts[w] += 1;
  }
  return counts;
}

/** The three charts of the live process, from a snapshot of it: the path so far, the gaps against Exp(lambda), the counts of the windows against Poisson(lambda w). */
function liveCharts(snap, decimal = '.', names = { x: 't', y: 'N(t)' }) {
  const lambda = snap.lambda;
  const T = Math.max(10 / lambda, snap.clock);
  const arrivals = snap.arrivals;
  const path = pathData(arrivals, lambda, T, { decimal, names });
  path.curves[0].points[path.curves[0].points.length - 1][0] = snap.clock;
  const gaps = hw.gapsOf(arrivals);
  const x1 = 5 / lambda;
  const hist = histogram(gaps, { x0: 0, x1, bins: 25 });
  const gapsChart = { x0: 0, x1, bars: hist.bars, total: hist.total, curve: densityPoints((x) => hw.expPdf(x, lambda), 0, x1), xTicks: hw.niceTicks(0, x1, 6), yMax: lambda * 1.25, decimal };
  const windows = liveWindows(snap);
  const mu = lambda * LIVE_WINDOW;
  const hi = Math.ceil(mu + 4 * Math.sqrt(mu) + 2);
  const freq = new Array(hi + 1).fill(0);
  for (const c of windows) if (c <= hi) freq[c] += 1;
  const bars = freq.map((count, k) => ({ from: k - 0.5, to: k + 0.5, k, count, value: windows.length ? count / windows.length : 0 }));
  const top = Math.max(...bars.map((b) => b.value), ...bars.map((b) => hw.poissonPmf(b.k, mu))) * 1.15;
  const countsChart = { x0: -0.5, x1: hi + 0.5, bars, total: windows.length, dots: [{ points: bars.map((b) => [b.k, hw.poissonPmf(b.k, mu)]), color: 2, part: 'pmf', radius: 3.4 }], xTicks: hw.niceTicks(0, hi, 6).filter((v) => Number.isInteger(v)), yMax: Math.max(top, 0.05), decimal };
  const ks = gaps.length >= 5 ? hw.ksAgainst(gaps, (x) => hw.expCdf(x, lambda)) : null;
  return { path, gapsChart, countsChart, gaps, windows, ks, mu };
}

// ---------------------------------------------------------------------------
// Il riepilogo dei test
// ---------------------------------------------------------------------------

/**
 * The rows of the summary of the tests: { key, statistic, value, p,
 * log10p, reject, expected, ... }, `expected` being 'accept' (the
 * hypothesis is true by construction: a rejection is an error of the first
 * kind), 'reject' (it is false) or 'depends' (real data, or a choice of the
 * reader).
 */
function testRows({ path, reps, k, superposition, repeats, thin, lab, lilliefors, rLaw, model, label, equality }) {
  const rows = [];
  const add = (key, statistic, value, p, log10p, expected, extra = {}) => rows.push({ key, statistic, value, p, log10p, reject: p < hw.SIGNIFICANCE, expected, ...extra });
  if (path) {
    add('gapsKs', 'D', path.ks.D, path.ks.p, path.ks.log10p, 'accept');
    add('gapsLb', 'Q', path.lb.Q, path.lb.p, path.lb.log10p, 'accept');
    if (path.uniform) add('uniform', 'D', path.uniform.ks.D, path.uniform.ks.p, path.uniform.ks.log10p, 'accept');
  }
  if (reps) {
    const order = reps.orders[hw.ORDERS.indexOf(k)];
    add('order', 'D', order.ks.D, order.ks.p, order.ks.log10p, 'accept', { k });
    const smallest = Math.min(...reps.orders.map((o) => o.ks.p));
    const bonferroni = Math.min(1, smallest * reps.orders.length);
    add('bonferroni', 'pmin', smallest, bonferroni, Math.log10(bonferroni), 'accept', { tests: reps.orders.length });
    add('counts', 'X2', reps.fit.X2, reps.fit.p, reps.fit.log10p, 'accept', { df: reps.fit.df });
    add('dispersion', 'Dd', reps.dispersion.D, reps.dispersion.p, reps.dispersion.log10p, 'accept');
  }
  if (superposition) {
    add('merged', 'D', superposition.ks.D, superposition.ks.p, superposition.ks.log10p, 'accept');
    add('share', 'z', superposition.z, superposition.p, superposition.log10p, 'accept');
  }
  if (repeats) {
    add('first', 'z', repeats.firstTest.z, repeats.firstTest.p, repeats.firstTest.log10p, 'accept');
    add('randomCorr', 'r', repeats.random.m.r, repeats.random.m.p, repeats.random.m.log10p, 'accept');
    add('regularCorr', 'r', repeats.regular.m.r, repeats.regular.m.p, repeats.regular.m.log10p, 'reject');
  }
  if (thin) {
    add('randomThin', 'D', thin.ksRandom.D, thin.ksRandom.p, thin.ksRandom.log10p, 'accept');
    add('regularThin', 'D', thin.ksRegular.D, thin.ksRegular.p, thin.ksRegular.log10p, 'reject');
  }
  if (lab && lilliefors) {
    for (const key of LAB_TESTED) {
      const row = lab.find((r) => r.key === key);
      const l = lilliefors[key];
      if (row && l) rows.push({ key: `lab:${key}`, statistic: 'D', value: row.ks.D, p: l.p, log10p: Math.log10(l.p), reject: l.p < hw.SIGNIFICANCE, expected: 'depends', lab: key, B: l.B });
    }
  }
  if (rLaw) add('rLaw', 'D', rLaw.ks.D, rLaw.ks.p, rLaw.ks.log10p, 'accept', { n: rLaw.n });
  if (model && model.identifiable && model.df > 0) add('chosenF', 'F', model.F, model.pF, model.log10pF, 'depends', { label });
  if (equality) {
    const byKey = Object.fromEntries(equality.map((r) => [r.key, r]));
    for (const [key, expected] of [['anscombe2', 'reject'], ['anscombe1', 'depends'], ['galton', 'depends'], ['simulatedLine', 'accept'], ['simulatedCurve', 'reject']]) {
      const r = byKey[key];
      if (r && r.identifiable) add(`F:${key}`, 'F', r.F, r.pF, r.log10pF, expected, { dataset: key });
    }
  }
  return rows;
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
function scheduleFrameJob(job) {
  frameJobs.push(job);
  if (!frameRequested) {
    frameRequested = true;
    requestAnimationFrame(runFrameJobs);
  }
}

// ---------------------------------------------------------------------------
// I numeri che i testi citano
// ---------------------------------------------------------------------------

/** A p-value as mantissa and power of ten, from its base-10 logarithm: readable also below 10^-308, where p itself is 0. */
function pParts(p, log10p) {
  if (!Number.isFinite(log10p)) return { m: 0, e: 0 };
  const e = Math.floor(log10p);
  let m = 10 ** (log10p - e);
  if (m >= 9.995) return { m: 1, e: e + 1 };
  m = Math.round(m * 100) / 100;
  return { m, e };
}

/** Everything the section of the path quotes: the path, its gaps against Exp(lambda), the lack of memory, the uniform times. */
function pathFacts({ lambda, T, draw, method }) {
  const arrivals = hw.simulateProcess({ lambda, T, method, draw });
  const gaps = hw.gapsOf(arrivals);
  const analysis = arrivals.length >= 3 ? hw.gapAnalysis(gaps, lambda) : null;
  const sorted = Float64Array.from(gaps).sort();
  return {
    arrivals,
    gaps,
    sorted,
    analysis,
    median: quantileOf(sorted, 0.5),
    beyondMean: gaps.length ? Array.from(gaps).filter((g) => g > 1 / lambda).length / gaps.length : NaN,
    memory: arrivals.length >= 10 ? hw.memoryCurves(gaps, lambda) : null,
    uniform: arrivals.length >= 3 ? hw.uniformAnalysis(arrivals, T) : null,
  };
}

/** The repetitions summarised: every order against Gamma, the counts against Poisson and their dispersion. */
function repsFacts(reps, lambda, T) {
  return { reps, orders: orderRows(reps, lambda), fit: hw.poissonFitTest(reps.counts, lambda * T), dispersion: hw.dispersionTest(reps.counts) };
}

/** The facts of 1.8 to 1.10 that the texts quote, computed once (a few tenths of a second, after the first drawing): the pair of NSL-KDD as two vectors, Anscombe's triangles, the detectors. */
function inequalityFacts() {
  const { xs, ys, weights } = hw.holderPair();
  const cs = hw.holderSides(xs, ys, 2, weights);
  const m = hw.bivariate(hw.inequalityColumn(hw.HOLDER_PAIR[0]), hw.inequalityColumn(hw.HOLDER_PAIR[1]));
  const ev = evasionCurves();
  const at = (e, eps) => e.at(eps);
  return {
    n: m.n,
    dot: cs.dot,
    normX: cs.normX,
    normY: cs.normY,
    cosine: cs.ratio,
    r: m.r,
    anscombe: anscombeTriangles(),
    detectors: ev.detectors,
    pair: ev.pair.map((e) => ({ p: e.p, normW: e.normW, median: e.median, half: at(e, 0.5), one: at(e, 1) })),
    full: ev.full.map((e) => ({ p: e.p, normW: e.normW, median: e.median, half: at(e, 0.5), one: at(e, 1) })),
  };
}

/** The fixed facts the texts quote, computed once: they do not depend on the reader's choices. */
function pageFacts() {
  const memoryless = { half: Math.exp(-0.5), one: Math.exp(-1), median: Math.LN2 };
  const square = (() => {
    const xs = Float64Array.from([-3, -2, -1, 0, 1, 2, 3]);
    const ys = xs.map((x) => x * x);
    return hw.quadraticModel(xs, ys);
  })();
  const anscombe = [0, 1, 2, 3].map((k) => {
    const p = hw.anscombeSet(k);
    return hw.quadraticModel(p.xs, p.ys);
  });
  const galton = (() => {
    const g = hw.galtonData();
    return hw.quadraticModel(g.xs, g.ys);
  })();
  const nslPoints = hw.datasetPoints(datasetChoice(DATA_DEFAULT, null));
  const nsl = hw.quadraticModel(nslPoints.xs, nslPoints.ys);
  return { memoryless, square, anscombe, galton, nsl, short: -Math.expm1(-0.1), kappaAnscombe: hw.conditionNumbers(hw.anscombeSet(1).xs) };
}

return { SECTIONS, tocEntries, PROCESS_START, processOf, ORDER_START, SUPER_START, superOf, GRID_START, LAB_START, LIVE_SPEEDS, LIVE_WINDOW, LIVE_START, LIVE_MAX_ARRIVALS, DATA_DEFAULT, datasetChoice, datasetKey, datasetNames, datasetLabel, EQUALITY_START, equalitySample, equalityCurve, quantileOf, histogram, binsFor, pathData, pathAnimation, gapHistogramData, ecdfData, qqData, memoryData, orderHistogramData, countsData, gridCountsData, distancesData, distanceRows, superData, thinScatterData, labQqData, labHistogramData, labRateData, VECTORS_START, VECTORS_STEP, vectorsHandles, vectorsConstrain, vectorsScene, schwarzParabolaData, R_LAW_START, rLawFacts, rLawData, anscombeTriangles, TRIANGLES_START, TRIANGLE_MODES, TRIANGLES_EXACT_MAX, trianglesDecoration, trianglesFacts, powerMeans, powerMeanData, PARTNER_START, partnerHandles, holderData, YOUNG_START, youngConstrain, youngHandles, youngScene, ballsHandles, ballsConstrain, ballsScene, ATTACK_START, attackPlane, attackHandles, attackConstrain, attackFacts, attackScene, evasionCurves, evasionData, epsHandles, scatterData, twoParabolasData, residualsData, equalityCurveData, degreeData, degreeFitData, degreeAnimation, legends, tips, LINKED_TABLES, links, methodRowSteps, methodRows, orderRows, labRows, LILLIEFORS_B, LAB_TESTED, labLillieforsSteps, T1_DELAY, labFacts, EQUALITY_DATASETS, equalityRow, equalityRows, numericRows, createLive, liveCharts, testRows, scheduleFrameJob, pParts, pathFacts, repsFacts, inequalityFacts, pageFacts };
})();

var guides$ = (function () {
'use strict';

// src/pages/statistics/hw9/guides.js
// Le guide dei grafici dell'Homework #9, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, i grafici che
// tornano in ogni homework in chartkit/kitRecipes.js, quello che si legge dai
// dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma.
const hw = Homework9;
const view = view$;
const { explainedBy, heightAt, highest, last, layerOf, linkOf, middleOf, sizeOf, typicalHeight, valueAt, valuesOf } = kitRead$;
const { HIGHEST_BAR, POWERS, TALLER, THE_TIME, TWO_MEASURES, bothWays, join, leftOver, pairs, quantiles, staircase } = kitRecipes$;
const { find, guide, light, look, move, pick, sketch, so, tell, watch } = kitSteps$;

// ---------------------------------------------------------------------------
// I numeri che le guide citano
// ---------------------------------------------------------------------------

/** The process chosen at the top of the first exercise: its rate and how many arrivals it makes on average. */
const rateOf = (c) => hw.RATES[c.params.lambda];
const expectedOf = (c) => rateOf(c) * hw.HORIZONS[c.params.horizon];
/** The p-value of the largest gap between a staircase and its curve. */
const ksOf = ({ D, n }) => hw.ksTest(D, n).p;
/** Two answers, according to whether chance is enough to explain the gap. */
const ifChance = (yes, no) => (c, g) => (ksOf(g) >= 0.05 ? yes : no);

const COUNT_SO_FAR = ['quanti arrivi finora', 'how many arrivals so far'];
const THE_WAIT = ['quanto si è aspettato', 'how long the wait was'];
const HOW_MANY_WAITS = ['quante attese', 'how many waits'];
const WAITS = (what) => join(what, TALLER);

// ---------------------------------------------------------------------------
// 1. Il processo di Poisson
// ---------------------------------------------------------------------------

const path = guide(
  ['Quando arriva il prossimo?', 'When does the next one arrive?'],
  look(['La linea sale di un gradino a ogni arrivo, per esempio a ogni connessione a un server.', 'The line goes up one step at every arrival, for example at every connection to a server.'], { x: THE_TIME, y: COUNT_SO_FAR }),
  light('rug', ['I trattini in basso sono gli istanti degli arrivi. Ci sono mucchi e ci sono vuoti, e non li ha messi lì nessuno: li fa il caso.', 'The ticks at the bottom are the moments of the arrivals. There are clusters and there are gaps, and nobody put them there: chance did.']),
  light('mean', (c) => [`La linea tratteggiata è il ritmo medio: ${c.F.plain(layerOf(c, 'mean').b)} arrivi al secondo, sempre quello.`, `The dashed line is the average pace: ${c.F.plain(layerOf(c, 'mean').b)} arrivals per second, always the same.`]),
  watch(['Premete Avvia e guardate il conteggio salire accanto alla linea media.', 'Press Play and watch the count go up next to the average line.'], {
    after: (c) => [`Alla fine sono ${c.F.int(sizeOf(layerOf(c, 'arrivals')))}, e in media se ne aspettavano ${c.F.int(layerOf(c, 'mean').b * c.data.x1)}.`, `In the end there are ${c.F.int(sizeOf(layerOf(c, 'arrivals')))}, and ${c.F.int(layerOf(c, 'mean').b * c.data.x1)} were expected on average.`],
  }),
  so(['Non si può sapere: ogni istante vale l\'altro. Si conosce solo il ritmo, e su tempi lunghi il conteggio gli resta vicino.', 'There is no way to know: any moment is as good as any other. Only the pace is known, and over long times the count stays close to it.']),
);

// --- il processo dal vivo

const RUN = 'live-run';
const livePath = guide(
  ['E se lo guardassimo accadere?', 'What if we watched it happen?'],
  look(['Qui il tempo scorre davvero, un secondo dopo l\'altro, e la linea sale a ogni arrivo.', 'Here time really goes by, one second after another, and the line goes up at every arrival.'], { x: THE_TIME, y: COUNT_SO_FAR }),
  move(RUN, (p, c) => sizeOf(layerOf(c, 'arrivals')) >= 10, ['Fatelo partire e aspettate una decina di arrivi. Provate a indovinare quando arriva il prossimo.', 'Start it and wait for ten arrivals or so. Try to guess when the next one comes.'], {
    after: ['Difficile, vero? Non c\'è nessuno schema da scoprire.', 'Hard, isn\'t it? There is no pattern to discover.'],
  }),
  move('speed', (p) => view.LIVE_SPEEDS[p.speed] >= 5, ['Ora fate correre il tempo: almeno 5 volte più veloce.', 'Now let time run: at least 5 times faster.'], {
    after: ['Da lontano i mucchi e i vuoti si compensano, e il conteggio segue la linea tratteggiata.', 'From afar the clusters and the gaps even out, and the count follows the dashed line.'],
  }),
  so(['Da vicino è tutto a caso, da lontano è quasi una retta. È la stessa cosa, guardata per più tempo.', 'Up close it is all chance, from afar it is almost a straight line. It is the same thing, watched for longer.']),
);

const liveGaps = guide(
  ['Quante attese servono per vedere la regola?', 'How many waits before the rule shows?'],
  look(WAITS(['Ogni barra raccoglie le attese di quella durata, fra un arrivo e il successivo.', 'Each bar collects the waits of that length, between one arrival and the next.']), { x: THE_WAIT, y: HOW_MANY_WAITS }),
  light('curve', ['Questa è la regola: tante attese corte, poche lunghe.', 'This is the rule: many short waits, few long ones.']),
  move(RUN, (p, c) => c.data.total >= 100, ['Fatelo correre finché ha raccolto un centinaio di attese. Con la velocità al massimo si fa prima.', 'Let it run until it has collected a hundred waits or so. At full speed it takes less.'], {
    after: ['Le barre si sono sistemate lungo la curva. All\'inizio ogni arrivo le faceva saltare.', 'The bars have settled along the curve. At the start every arrival made them jump.'],
  }),
  so(['Un centinaio per intravederla, qualche migliaio per vederla bene. Con poche attese si vede solo il caso.', 'About a hundred to glimpse it, a few thousand to see it well. With few waits all you see is chance.']),
);

/** The probability of a second with no arrivals, from the dots of the chart. */
const emptySecond = (c) => layerOf({ data: { curves: c.data.dots } }, 'pmf').points[0][1];
const liveCounts = guide(
  ['Quanti arrivi in un secondo?', 'How many arrivals in one second?'],
  look(join(['Il tempo è diviso in secondi. Ogni barra raccoglie i secondi con quel numero di arrivi.', 'Time is divided into seconds. Each bar collects the seconds with that number of arrivals.'], TALLER), { x: ['arrivi in un secondo', 'arrivals in one second'], y: ['quanti secondi', 'how many seconds'] }),
  light('pmf', ['I pallini dicono che cosa aspettarsi. Li calcola la formula di Poisson, che conosce solo il ritmo.', 'The dots say what to expect. They come from Poisson\'s formula, which knows only the pace.']),
  pick(
    (c) => [`In media ne arrivano ${c.F.plain(hw.RATES[c.params['live-lambda']])} al secondo. Può passare un secondo senza nessuno?`, `On average ${c.F.plain(hw.RATES[c.params['live-lambda']])} arrive per second. Can a second go by with none?`],
    [
      [['No', 'No'], false, (c) => [`Invece succede ${c.F.often(emptySecond(c))}: guardate il pallino sopra lo zero.`, `It does happen, ${c.F.often(emptySecond(c))}: look at the dot above zero.`]],
      [['Sì', 'Yes'], true, (c) => [`Succede ${c.F.often(emptySecond(c))}: è il pallino sopra lo zero.`, `It happens ${c.F.often(emptySecond(c))}: it is the dot above zero.`]],
    ],
  ),
  so(['Di solito un numero vicino al ritmo, ogni tanto nessuno, ogni tanto il doppio. Un secondo pieno, da solo, non vuol dire un attacco.', 'Usually a number near the pace, now and then none, now and then twice as many. One busy second, alone, does not mean an attack.']),
);

// --- le attese

/** The rate of the exponential law drawn over the bars: its height at zero. */
const drawnRate = (c) => c.data.curve[0][1];
const gaps = guide(
  ['Quanto si aspetta fra un arrivo e il successivo?', 'How long is the wait between one arrival and the next?'],
  look(WAITS(['Ogni barra raccoglie le attese di quella durata.', 'Each bar collects the waits of that length.']), { x: THE_WAIT, y: HOW_MANY_WAITS }),
  find('max', { part: 'bars', text: HIGHEST_BAR, after: ['È la prima: le attese più comuni sono le più corte. Il caso ama i grappoli.', 'It is the first one: the most common waits are the shortest. Chance likes clusters.'] }),
  light('curve', (c) => [`La curva viene da una formula che conosce solo il ritmo: in media ${c.F.plain(1 / drawnRate(c))} secondi fra un arrivo e l'altro.`, `The curve comes from a formula that knows only the pace: ${c.F.plain(1 / drawnRate(c))} seconds between arrivals, on average.`]),
  pick(
    ['Quante attese sono più corte della media?', 'How many waits are shorter than the average?'],
    [
      [['Metà', 'Half of them'], false, ['Di più, circa 63 su 100: le poche lunghissime, da sole, alzano la media.', 'More, about 63 out of 100: the few very long ones, alone, raise the average.']],
      [['Circa 63 su 100', 'About 63 out of 100'], true, ['Quasi due su tre. Le poche lunghissime, da sole, alzano la media.', 'Almost two in three. The few very long ones, alone, raise the average.']],
      [['Circa 90 su 100', 'About 90 out of 100'], false, ['Meno, circa 63 su 100: guardate quante barre stanno a destra della media.', 'Fewer, about 63 out of 100: see how many bars lie to the right of the average.']],
    ],
  ),
  so((c) => [
    `Di solito poco: metà delle volte meno di ${c.F.sig(Math.LN2 / drawnRate(c), 2)} secondi. Ma una volta su 100 più di ${c.F.sig(Math.log(100) / drawnRate(c), 2)}, senza che ci sia un motivo.`,
    `Usually not long: half of the time less than ${c.F.sig(Math.LN2 / drawnRate(c), 2)} seconds. But once in 100 more than ${c.F.sig(Math.log(100) / drawnRate(c), 2)}, for no reason at all.`,
  ]),
);

const gapsStairs = staircase({
  ask: ['Le attese seguono davvero la formula?', 'Do the waits really follow the formula?'],
  what: ['Si mettono in fila tutte le attese, dalla più corta alla più lunga.', 'Line up all the waits, from the shortest to the longest.'],
  x: THE_WAIT,
  test: ksOf,
  answer: ifChance(
    ['Sì: differenze così le fa il caso da solo. Se fossero state molto più grandi, la formula sarebbe stata quella sbagliata.', 'Yes: chance alone makes differences like these. Had they been much larger, the formula would have been the wrong one.'],
    ['Qui la differenza è un po\' troppo grande per il solo caso. Ma capita 5 volte su 100 anche quando la formula è giusta: provate con un altro percorso.', 'Here the difference is a little too large for chance alone. But it happens 5 times in 100 even when the formula is right: try another path.'],
  ),
});

const gapsQuantiles = quantiles({
  ask: ['Tornano anche le attese più lunghe?', 'Do the longest waits fit too?'],
  what: ['Ogni punto è un\'attesa, dalla più corta alla più lunga.', 'Each point is a wait, from the shortest to the longest.'],
  x: ['quanto doveva durare', 'how long it should be'],
  y: ['quanto è durata', 'how long it was'],
  last: (c, p) => [`La più lunga doveva durare ${c.F.sig(p.x, 3)} secondi ed è durata ${c.F.sig(p.y, 3)}. Per una sola attesa, il caso può fare molto.`, `The longest should have lasted ${c.F.sig(p.x, 3)} seconds and lasted ${c.F.sig(p.y, 3)}. On a single wait chance can do a lot.`],
  answer: ['Quasi: i punti restano sulla linea, tranne gli ultimi. Le attese lunghissime sono poche, e di poche non ci si può fidare.', 'Almost: the points stay on the line, except the last few. Very long waits are rare, and a handful of them cannot be trusted.'],
});

const memory = guide(
  ['Dopo un lungo silenzio, un arrivo è "in ritardo"?', 'After a long silence, is an arrival "overdue"?'],
  look(['Si parte da tutte le attese e si guarda quante durano ancora. Più passa il tempo, meno ne restano.', 'Start with all the waits and see how many are still going on. The more time goes by, the fewer are left.'], { x: ['ancora quanto si aspetta', 'how much longer the wait is'], y: ['quante durano ancora', 'how many are still going on'] }),
  light('series:0', ['Questa linea prende tutte le attese, dal loro inizio.', 'This line takes all the waits, from their beginning.']),
  pick(
    ['Adesso si prende solo chi ha già aspettato a lungo. Come sarà la sua linea?', 'Now take only those who have already waited for long. What will their line be like?'],
    [
      [['Più bassa: ormai manca poco', 'Lower: it cannot be long now'], false, ['È quello che verrebbe da pensare. Invece le linee sono quasi la stessa: aver già aspettato non conta niente.', 'It is what one would think. Instead the lines are almost the same: having waited already counts for nothing.']],
      [['La stessa di prima', 'The same as before'], true, ['Le linee sono quasi una sopra l\'altra: aver già aspettato non conta niente.', 'The lines lie almost on top of each other: having waited already counts for nothing.']],
      [['Più alta: si aspetta di più', 'Higher: the wait gets longer'], false, ['Né più alta né più bassa: le linee sono quasi la stessa. Aver già aspettato non conta niente.', 'Neither higher nor lower: the lines are almost the same. Having waited already counts for nothing.']],
    ],
    { hide: ['series:1', 'series:2', 'series:3', 'series:4'] },
  ),
  so(['Mai. Questi arrivi non hanno memoria: dopo un\'ora di silenzio, il prossimo è lontano esattamente quanto lo era all\'inizio.', 'Never. These arrivals have no memory: after an hour of silence, the next one is exactly as far away as it was at the start.']),
);

// --- l'arrivo numero k

const orderOf = (c) => c.params.order;
const arrivalHist = guide(
  (c) => [`Quanto si aspetta per avere ${c.F.int(orderOf(c))} arrivi?`, `How long is the wait for ${c.F.int(orderOf(c))} arrivals?`],
  look((c) => [`Si fa partire il cronometro e lo si ferma dopo ${c.F.int(orderOf(c))} arrivi, e si rifà tutto ${c.F.int(c.data.total)} volte. Ogni barra raccoglie le prove che sono durate così.`, `Start the clock, stop it after ${c.F.int(orderOf(c))} arrivals, and do it all ${c.F.int(c.data.total)} times. Each bar collects the runs that took that long.`], { x: ['quanto c\'è voluto', 'how long it took'], y: ['quante prove', 'how many runs'] }),
  find('max', { part: 'bars', text: HIGHEST_BAR, after: (c) => (orderOf(c) > 1 ? ['Non è più la prima: perché le attese siano tutte corte ci vuole troppa fortuna.', 'It is no longer the first one: it would take too much luck for all the waits to be short.'] : ['Con un arrivo solo vince ancora la prima: le attese corte sono le più comuni.', 'With a single arrival the first one still wins: short waits are the most common.']) }),
  move('order', (p) => p.order >= 20, ['Aspettate almeno 20 arrivi.', 'Wait for at least 20 arrivals.'], {
    after: ['Le barre fanno una campana, come quella tratteggiata: sommando tante attese, i capricci di ognuna si compensano.', 'The bars make a bell, like the dashed one: adding up many waits, the whims of each even out.'],
  }),
  so((c) => [`In media ${c.F.plain(orderOf(c) / rateOf(c))} secondi: ${c.F.int(orderOf(c))} attese da ${c.F.plain(1 / rateOf(c))}. Più attese si sommano, più il totale è prevedibile.`, `On average ${c.F.plain(orderOf(c) / rateOf(c))} seconds: ${c.F.int(orderOf(c))} waits of ${c.F.plain(1 / rateOf(c))}. The more waits you add, the more predictable the total.`]),
);

const arrivalStairs = staircase({
  ask: ['Vale una formula anche per le attese sommate?', 'Is there a formula for waits added together too?'],
  what: ['Si mettono in fila tutte le prove, dalla più breve alla più lunga.', 'Line up all the runs, from the shortest to the longest.'],
  x: ['quanto c\'è voluto', 'how long it took'],
  test: ksOf,
  answer: ifChance(
    ['Sì, e si ricava da quella di un\'attesa sola. La distanza fra le due linee è quella che fa il caso.', 'Yes, and it follows from the one for a single wait. The distance between the two lines is the one chance makes.'],
    ['Sì, anche se qui la distanza è un po\' più grande di quella che fa di solito il caso. Succede 5 volte su 100.', 'Yes, even if here the distance is a little larger than the one chance usually makes. It happens 5 times in 100.'],
  ),
});

// --- quanti arrivi

const counts = guide(
  ['Rifacendo tutto, gli arrivi sono sempre tanti uguali?', 'If we did it all again, would there be as many arrivals?'],
  look((c) => [`Lo stesso esperimento, rifatto ${c.F.int(c.data.total)} volte. Ogni barra dice quante volte sono usciti tanti arrivi.`, `The same experiment, done ${c.F.int(c.data.total)} times. Each bar says how often that many arrivals came out.`], { x: ['arrivi contati', 'arrivals counted'], y: ['quante volte', 'how many times'] }),
  light('pmf', (c) => [`I pallini sono la formula di Poisson. Le basta un numero: gli arrivi che ci si aspetta in media, qui ${c.F.int(expectedOf(c))}.`, `The dots are Poisson's formula. One number is enough for it: the arrivals expected on average, here ${c.F.int(expectedOf(c))}.`]),
  pick(
    (c) => [`Di quanto ci si allontana di solito da ${c.F.int(expectedOf(c))}?`, `How far from ${c.F.int(expectedOf(c))} does one usually land?`],
    [
      [(c) => [`Di circa ${c.F.int(Math.sqrt(expectedOf(c)))}`, `By about ${c.F.int(Math.sqrt(expectedOf(c)))}`], true, ['È la radice quadrata della media. Con 100 arrivi attesi ci si allontana di 10, con 10 mila di 100.', 'It is the square root of the average. With 100 expected arrivals one is off by 10, with 10 thousand by 100.']],
      [(c) => [`Di circa ${c.F.int(expectedOf(c) / 2)}`, `By about ${c.F.int(expectedOf(c) / 2)}`], false, (c) => [`Molto meno: di circa ${c.F.int(Math.sqrt(expectedOf(c)))}, la radice quadrata della media.`, `Much less: by about ${c.F.int(Math.sqrt(expectedOf(c)))}, the square root of the average.`]],
    ],
  ),
  so((c) => {
    const [m, s] = [expectedOf(c), Math.sqrt(expectedOf(c))];
    const [lo, hi] = [Math.max(0, m - 2 * s), m + 2 * s].map((v) => c.F.int(v));
    return [`No, ma quasi sempre stanno fra ${lo} e ${hi}. Un conteggio fuori di lì merita un'occhiata.`, `No, but they almost always lie between ${lo} and ${hi}. A count outside deserves a look.`];
  }),
);

const uniformStairs = staircase({
  ask: ['Gli arrivi preferiscono qualche momento?', 'Do the arrivals prefer some moments?'],
  what: ['Si mettono in fila tutti gli istanti di arrivo, dall\'inizio alla fine.', 'Line up all the moments of arrival, from the start to the end.'],
  x: THE_TIME,
  law: ['La linea dritta è come andrebbe senza nessuna preferenza: in metà del tempo, metà degli arrivi.', 'The straight line is how it would go with no preference at all: in half of the time, half of the arrivals.'],
  test: ksOf,
  answer: ifChance(
    ['No. Sapendo quanti sono, è come averli buttati sul tempo a occhi chiusi.', 'No. Once you know how many they are, it is as if they had been thrown on the time line with eyes closed.'],
    ['Qui sembrerebbe di sì, ma è il caso: succede 5 volte su 100. Con un altro percorso, molto probabilmente, sparisce.', 'Here it would seem so, but it is chance: it happens 5 times in 100. With another path it will most likely go away.'],
  ),
});

// --- costruire il processo

const gridP = (p) => hw.GRID_PS[p['grid-p']];
const FINER = (c) => [`Accorciate i passi: portate la probabilità di un arrivo a ogni passo a ${c.F.plain(0.01)} o meno.`, `Make the steps shorter: bring the probability of an arrival at each step to ${c.F.plain(0.01)} or less.`];
const buildCounts = guide(
  ['Si possono fabbricare arrivi a caso con una moneta?', 'Can a coin make random arrivals?'],
  look(['Il tempo è tagliato in passi corti, e a ogni passo si tira una moneta truccata: testa, un arrivo. Ogni barra raccoglie le prove con quel numero di arrivi.', 'Time is cut into short steps, and at each one a biased coin is tossed: heads, one arrival. Each bar collects the runs with that number of arrivals.'], { x: ['arrivi contati', 'arrivals counted'], y: ['quante prove', 'how many runs'] }),
  light(['poisson', 'binomial'], ['Due file di pallini: una è la formula delle monete, l\'altra quella del caso vero, che non va a passi.', 'Two rows of dots: one is the formula of the coins, the other that of true chance, which does not go in steps.']),
  move('grid-p', (p) => gridP(p) <= 0.01, FINER, {
    after: ['Le due file di pallini ora sono una sopra l\'altra.', 'The two rows of dots now lie one on top of the other.'],
  }),
  so(['Sì, purché i passi siano cortissimi e testa sia rara. È uno dei modi in cui questa pagina fabbrica i suoi arrivi.', 'Yes, as long as the steps are very short and heads is rare. It is one of the ways this page makes its arrivals.']),
);

const buildGaps = staircase({
  ask: ['Con le monete vengono giuste anche le attese?', 'Do the waits come out right too, with coins?'],
  what: ['Si mettono in fila le attese fra una testa e l\'altra.', 'Line up the waits between one head and the next.'],
  x: THE_WAIT,
  steps: [
    move('grid-p', (p) => gridP(p) <= 0.01, FINER, {
      after: ['La scala si confonde con la linea liscia.', 'The staircase blends into the smooth line.'],
    }),
  ],
  answer: () => ['Quasi: ogni attesa è un numero intero di passi. Più i passi sono corti, meno ce ne si accorge.', 'Almost: every wait is a whole number of steps. The shorter the steps, the less one can tell.'],
});

const buildDistances = guide(
  ['Quanto devono essere corti i passi?', 'How short must the steps be?'],
  look(['Quanto le monete sono diverse dal caso vero, con passi sempre più corti andando verso sinistra. In basso vuol dire quasi uguali.', 'How different the coins are from true chance, with shorter and shorter steps going left. Low means almost the same.'], { x: ['passi più corti a sinistra', 'shorter steps to the left'], y: ['quanto sono diverse', 'how different they are'] }),
  tell(POWERS),
  pick(
    ['Con passi 10 volte più corti, di quanto cala la differenza?', 'With steps 10 times shorter, how much smaller is the difference?'],
    [
      [['Circa 10 volte', 'About 10 times'], true, (c) => [`Passa da ${c.F.sig3(valueAt(c, 0, 0.1))} a ${c.F.sig3(valueAt(c, 0, 0.01))}.`, `It goes from ${c.F.sig3(valueAt(c, 0, 0.1))} to ${c.F.sig3(valueAt(c, 0, 0.01))}.`]],
      [['Circa 3 volte', 'About 3 times'], false, (c) => [`Di più, circa 10 volte: passa da ${c.F.sig3(valueAt(c, 0, 0.1))} a ${c.F.sig3(valueAt(c, 0, 0.01))}.`, `More, about 10 times: it goes from ${c.F.sig3(valueAt(c, 0, 0.1))} to ${c.F.sig3(valueAt(c, 0, 0.01))}.`]],
    ],
  ),
  light('series:1', ['Questa linea è una garanzia: si calcola in un attimo, e la differenza vera non la supera mai.', 'This line is a guarantee: it takes a moment to compute, and the true difference never goes above it.']),
  so(['Dipende da quanto si vuole essere precisi: un errore 10 volte più piccolo costa 10 volte più lanci.', 'It depends on how close you want to be: an error 10 times smaller costs 10 times more tosses.']),
);

// --- sommare e dividere

const attackRate = (p) => hw.SUPER_RATES[p['super-attack']];
const sum = guide(
  ['Due flussi a caso, insieme, che cosa fanno?', 'What do two random streams make together?'],
  look(['Una linea conta le connessioni normali, un\'altra quelle di un attacco. Ognuna sale per conto suo, a caso.', 'One line counts the ordinary connections, another those of an attack. Each goes up on its own, at random.'], { x: THE_TIME, y: COUNT_SO_FAR }),
  light('merged', ['Questa le conta tutte insieme. È quello che vede il server, che non sa chi è chi.', 'This one counts them all together. It is what the server sees, without knowing who is who.']),
  move('super-attack', (p) => attackRate(p) >= 2, (c) => [`Rendete l'attacco più intenso: almeno ${c.F.plain(2)} connessioni al secondo.`, `Make the attack stronger: at least ${c.F.plain(2)} connections per second.`], {
    after: ['La somma sale più in fretta, ma ha lo stesso aspetto di prima: una scala a caso.', 'The sum climbs faster, but it looks just like before: a random staircase.'],
  }),
  so((c) => [`Un altro flusso a caso, e il suo ritmo è la somma dei due: ${c.F.plain(hw.SUPER_RATES[c.params['super-benign']] + attackRate(c.params))} al secondo.`, `Another random stream, and its pace is the sum of the two: ${c.F.plain(hw.SUPER_RATES[c.params['super-benign']] + attackRate(c.params))} per second.`]),
);

const sumGaps = guide(
  ['Le attese tradiscono che c\'è un attacco?', 'Do the waits give the attack away?'],
  look(WAITS(['Ogni barra raccoglie le attese di quella durata, fra una connessione qualunque e la successiva.', 'Each bar collects the waits of that length, between any connection and the next.']), { x: THE_WAIT, y: HOW_MANY_WAITS }),
  light('curve', ['La curva è quella di un flusso solo, che abbia il ritmo dei due messi insieme.', 'The curve is that of a single stream, with the pace of the two put together.']),
  pick(
    ['Le barre seguono la curva. Che cosa vuol dire?', 'The bars follow the curve. What does it mean?'],
    [
      [['Che i flussi sono due, e si vede', 'That there are two streams, and it shows'], false, ['Il contrario: due flussi a caso mescolati sono identici a uno solo più veloce.', 'The opposite: two random streams mixed together are identical to a single faster one.']],
      [['Che sembra un flusso solo', 'That it looks like a single stream'], true, ['Due flussi a caso mescolati sono identici a uno solo più veloce.', 'Two random streams mixed together are identical to a single faster one.']],
    ],
  ),
  so(['No: si accorciano e basta. Per accorgersene bisogna conoscere il ritmo normale, e notare che è salito.', 'No: they just get shorter. To notice, one has to know the normal pace, and see that it has gone up.']),
);

const oneEvery = (c) => Math.round(1 / hw.THIN_PS[c.params.thin]);
const thin = guide(
  ['Scartare a caso o a turno è la stessa cosa?', 'Is dropping at random the same as dropping in turn?'],
  look((c) => [`Un registro pieno si sfoltisce tenendo un arrivo su ${c.F.int(oneEvery(c))}. Ogni pallino è una prova: quanti se ne sono tenuti e quanti scartati.`, `A crowded log is thinned by keeping one arrival in ${c.F.int(oneEvery(c))}. Each dot is a run: how many were kept and how many dropped.`], { x: ['quanti se ne tengono', 'how many are kept'], y: ['quanti se ne scartano', 'how many are dropped'] }),
  light('regular', (c) => [`Tenendone uno ogni ${c.F.int(oneEvery(c))}, i pallini stanno in fila: sapendo quanti sono i tenuti, si sa già quanti sono gli altri.`, `Keeping one every ${c.F.int(oneEvery(c))}, the dots line up: the number kept already tells how many the others are.`]),
  light('random', ['Scegliendo a sorte, i pallini fanno una nuvola senza direzione: i tenuti non dicono niente degli scartati.', 'Choosing at random, the dots make a cloud with no direction: those kept say nothing about those dropped.']),
  so(['No. A sorte restano due flussi a caso, uno indipendente dall\'altro. A turno si tiene un flusso troppo regolare, che il caso non farebbe.', 'No. Choosing at random leaves two random streams, independent of each other. Taking turns leaves a stream that is too regular, unlike anything chance would make.']),
);

// --- il laboratorio

const labCache = new Map();
/** The stream of the laboratory chosen in the list: its gaps and their analysis. */
const labOf = (c) => {
  const key = c.params['lab-stream'];
  if (!labCache.has(key)) labCache.set(key, hw.labAnalysis(hw.labSets().find((s) => s.key === key).gaps));
  return labCache.get(key);
};
/** Three answers, according to whether the gaps vary more than chance, like it, or less. */
const byHabit = (bursts, chance, regular) => (c) => (labOf(c).cv > 1.25 ? bursts : labOf(c).cv < 0.8 ? regular : chance);
const labHist = guide(
  ['In una rete vera gli arrivi sono così a caso?', 'In a real network, are arrivals this random?'],
  look(WAITS(['Attese vere, registrate in un piccolo laboratorio. Ogni barra raccoglie quelle di quella durata.', 'Real waits, recorded in a small laboratory. Each bar collects those of that length.']), { x: THE_WAIT, y: HOW_MANY_WAITS }),
  light('curve', ['Così sarebbero se le connessioni arrivassero a caso, con lo stesso ritmo medio.', 'This is how they would be if the connections arrived at random, with the same average pace.']),
  find('max', {
    part: 'bars',
    text: HIGHEST_BAR,
    after: (c) => {
      const bar = highest(c);
      const times = bar.value / heightAt(c.data.curve, middleOf(bar));
      return times > 1.25 ? [`Attese così sono ${c.F.fold(times)} volte più comuni di quanto farebbe il caso.`, `Waits like these are ${c.F.fold(times)} times as common as chance would make them.`] : ['Qui il caso ne farebbe quasi altrettante.', 'Here chance would make almost as many.'];
    },
  }),
  move('lab-stream', (p) => p['lab-stream'] === 'nmap-T1', ['Scegliete nell\'elenco lo scanner lento, quello che cerca di non farsi notare: nmap -T1.', 'Choose the slow scanner in the list, the one that tries to go unnoticed: nmap -T1.'], {
    after: (c) => [`Aspetta quasi sempre lo stesso tempo, circa ${c.F.int(labOf(c).median)} secondi. È lento, ma è l'orologio che lo tradisce.`, `It almost always waits the same time, about ${c.F.int(labOf(c).median)} seconds. It is slow, but its clock gives it away.`],
  }),
  so(byHabit(
    ['No: qui le connessioni arrivano a raffiche, molte attese cortissime e qualcuna lunghissima.', 'No: here the connections come in bursts, many very short waits and a few very long ones.'],
    ['Quasi: le abitudini di tanti computer, mescolate, finiscono per somigliare al caso.', 'Almost: the habits of many computers, mixed together, end up looking like chance.'],
    ['No: qui le attese sono troppo regolari. Dietro c\'è un programma con un orologio, non il caso.', 'No: here the waits are too regular. Behind them there is a program with a clock, not chance.'],
  )),
);

const labQuantiles = quantiles({
  ask: ['Il caso spiegherebbe anche le pause lunghe?', 'Would chance explain the long pauses too?'],
  what: ['Ogni punto è un\'attesa vera, dalla più corta in su.', 'Each point is a real wait, from the shortest up.'],
  x: ['quanto durerebbe per caso', 'how long it would be by chance'],
  y: ['quanto è durata', 'how long it was'],
  last: (c, p) => [`Per caso sarebbe durata ${c.F.sig(p.x, 2)} secondi, invece è durata ${c.F.sig(p.y, 2)}.`, `By chance it would have lasted ${c.F.sig(p.x, 2)} seconds, instead it lasted ${c.F.sig(p.y, 2)}.`],
  answer: byHabit(
    ['No: i punti lasciano la linea. Le attese corte sono troppo corte, e le poche lunghissime non stanno nemmeno nel grafico.', 'No: the points leave the line. The short waits are too short, and the few very long ones do not even fit in the chart.'],
    ['Più o meno: i punti restano vicini alla linea per quasi tutta la strada.', 'More or less: the points stay close to the line most of the way.'],
    ['No: i punti fanno dei gradini, perché le attese vere hanno quasi tutte la stessa durata.', 'No: the points make steps, because the real waits almost all last the same.'],
  ),
});

const labRate = guide(
  ['Il ritmo resta sempre lo stesso?', 'Does the pace stay the same?'],
  look(['La registrazione è divisa in 40 pezzi uguali. Ogni barra dice quante connessioni al secondo ci sono state in quel pezzo.', 'The recording is divided into 40 equal pieces. Each bar says how many connections per second there were in that piece.'], { x: THE_TIME, y: ['connessioni al secondo', 'connections per second'] }),
  light('mean', (c) => [`La linea tratteggiata è il ritmo medio: ${c.F.sig(c.data.mean, 3)} al secondo.`, `The dashed line is the average pace: ${c.F.sig(c.data.mean, 3)} per second.`]),
  find('max', {
    part: 'bars',
    text: ['Trovate il momento più affollato: passateci sopra, o toccatelo.', 'Find the busiest moment: move over it, or tap it.'],
    after: (c) => [`Qui il ritmo è ${c.F.fold(highest(c).value / c.data.mean)} volte quello medio.`, `Here the pace is ${c.F.fold(highest(c).value / c.data.mean)} times the average.`],
  }),
  so((c) => {
    // a constant pace leaves each bar within about two square roots of its expected count
    const each = c.data.mean * c.data.width;
    const out = c.data.bars.filter((b) => Math.abs(b.count - each) > 2 * Math.sqrt(each)).length / c.data.bars.length;
    return out > 0.15
      ? ['No: cambia durante la registrazione, molto più di quanto farebbe il caso. Un modello con un ritmo solo qui non basta.', 'No: it changes during the recording, much more than chance would make it. A model with a single pace is not enough here.']
      : ['Più o meno sì: le barre si muovono intorno alla linea come farebbe il caso.', 'More or less, yes: the bars move around the line as chance would make them.'];
  }),
);

// ---------------------------------------------------------------------------
// 1.B Cauchy-Schwarz, r, Hölder
// ---------------------------------------------------------------------------

/** The two arrows of the box and how far the first is from the line of the second. */
const tipOf = (c, part) => layerOf(c, part, 'arrows').to;
const aside = (c) => {
  const [x, y] = [tipOf(c, 'x'), tipOf(c, 'y')];
  return Math.abs(x[0] * y[1] - x[1] * y[0]);
};
const vectors = guide(
  ['Quanto di una freccia va nella direzione dell\'altra?', 'How much of one arrow goes the other\'s way?'],
  look(['Due frecce che partono dallo stesso punto, x e y. Si possono trascinare prendendole per la punta.', 'Two arrows that start from the same point, x and y. Drag them by their tips.'], { x: ['passi a destra', 'steps to the right'], y: ['passi in su', 'steps up'] }),
  light(['projection', 'span'], ['Questa è l\'ombra di x sulla direzione di y: la parte di x che va nello stesso verso.', 'This is the shadow of x on the direction of y: the part of x that goes the same way.']),
  light(['residual', 'x'], ['E questo è quello che resta, sempre ad angolo retto con y: la parte di x che con y non c\'entra niente.', 'And this is what is left, always at a right angle to y: the part of x that has nothing to do with y.']),
  move(null, (p, c) => aside(c) < 1e-9, ['Trascinate una punta finché le due frecce stanno sulla stessa linea.', 'Drag a tip until the two arrows lie on the same line.'], {
    after: ['Non resta più niente: l\'ombra è lunga quanto la freccia.', 'Nothing is left over: the shadow is as long as the arrow.'],
  }),
  so(['Al massimo tutta, mai di più: un\'ombra non è più lunga della sua freccia. È la disuguaglianza di Cauchy-Schwarz.', 'At most all of it, never more: a shadow is no longer than its arrow. This is the Cauchy-Schwarz inequality.']),
);

const vectorsParabola = guide(
  ['Perché questa curva non scende mai sotto lo zero?', 'Why does this curve never go below zero?'],
  look(['Da x si toglie un po\' di y, e si misura quanto è lungo quello che resta, al quadrato. Più in basso, meno resta.', 'Take some of y away from x, and measure how long what is left is, squared. The lower, the less is left.'], { x: ['quante y si tolgono', 'how many y are taken away'], y: ['quanto resta, al quadrato', 'what is left, squared'] }),
  light('start', ['Qui non si è ancora tolto niente: resta tutta la freccia x.', 'Here nothing has been taken away yet: the whole arrow x is left.']),
  find((c) => layerOf(c, 'minimum', 'markers'), {
    quiet: true,
    text: ['Trovate il punto più basso: è la quantità giusta da togliere.', 'Find the lowest point: it is the right amount to take away.'],
    after: (c) => [`Di meglio non si può fare: resta ${c.F.sig(Math.sqrt(Math.max(0, layerOf(c, 'minimum', 'markers').y)), 3)}, la distanza di x dalla direzione di y.`, `This is the best one can do: ${c.F.sig(Math.sqrt(Math.max(0, layerOf(c, 'minimum', 'markers').y)), 3)} is left, the distance of x from the direction of y.`],
  }),
  so(['Perché misura una lunghezza al quadrato. Tocca lo zero solo quando x e y stanno sulla stessa linea.', 'Because it measures a squared length. It touches zero only when x and y lie on the same line.']),
);

const pairsOf = (c) => hw.R_SIZES[c.params.size];
const rLaw = guide(
  ['Due cose che non c\'entrano possono sembrare legate?', 'Can two unrelated things look related?'],
  look((c) => [`Si estraggono a caso ${c.F.int(pairsOf(c))} coppie di numeri senza nessun legame e si calcola r, ${c.F.int(c.data.total)} volte. Ogni barra raccoglie i casi con quel valore.`, `Draw ${c.F.int(pairsOf(c))} pairs of unrelated numbers at random and compute r, ${c.F.int(c.data.total)} times. Each bar collects the cases with that value.`], { x: ['r: 0 nessun legame, 1 e -1 perfetto', 'r: 0 no link, 1 and -1 perfect'], y: ['quanti casi', 'how many cases'] }),
  move('size', (p) => hw.R_SIZES[p.size] === 4, (c) => (pairsOf(c) === 4 ? [`Qui le coppie sono soltanto ${c.F.int(4)}: guardate le barre.`, `Here the pairs are only ${c.F.int(4)}: look at the bars.`] : [`Scegliete ${c.F.int(4)} coppie soltanto.`, `Choose only ${c.F.int(4)} pairs.`]), {
    after: ['Tutti i valori sono ugualmente comuni: con 4 coppie anche un legame quasi perfetto capita per caso.', 'Every value is equally common: with 4 pairs even an almost perfect link happens by chance.'],
  }),
  move('size', (p) => hw.R_SIZES[p.size] >= 30, (c) => [`Ora ${c.F.int(30)} coppie.`, `Now ${c.F.int(30)} pairs.`], {
    after: ['Le barre si stringono intorno allo zero: adesso un r grande vorrebbe dire qualcosa.', 'The bars gather around zero: now a large r would mean something.'],
  }),
  so(['Sì, e succede spesso quando i dati sono pochi. Prima di credere a un legame, guardate quante coppie ci sono.', 'Yes, and it often happens when the data are few. Before believing in a link, look at how many pairs there are.']),
);

const inARow = (c) => linkOf(layerOf(c, 'points', 'points'));
const triangles = guide(
  ['Quanto sono lontani i punti dallo stare in fila?', 'How far are the points from lying in a row?'],
  look(['Ogni tre punti fanno un triangolo. Se i tre punti sono in fila, il triangolo è schiacciato e non occupa spazio.', 'Every three points make a triangle. If the three are in a row, the triangle is flat and takes no room.'], { x: ['x', 'x'], y: ['y', 'y'] }),
  light('largest', ['Questo è il più grande di tutti: c\'entra quasi sempre il punto più fuori posto.', 'This is the largest of all: the point most out of place almost always has a part in it.']),
  move(null, (p, c) => Math.abs(inARow(c)) >= 0.9, ['Trascinate i punti più lontani verso la fila degli altri, finché r supera 0,9 (o scende sotto -0,9).', 'Drag the points that lie furthest towards the row of the others, until r goes above 0.9 (or below -0.9).'], {
    after: ['I triangoli si sono schiacciati, e il colore è quasi sparito.', 'The triangles have flattened, and the colour has almost gone.'],
  }),
  so((c) => [`Lo dice la somma dei triangoli: se è zero i punti sono in fila e r vale 1 o -1. Adesso r è ${c.F.num(inARow(c), 2)}.`, `The sum of the triangles tells: if it is zero the points are in a row and r is 1 or -1. Now r is ${c.F.num(inARow(c), 2)}.`]),
);

const means = guide(
  ['E se la media desse più peso ai valori grandi?', 'What if the average gave more weight to large values?'],
  look(['Ogni linea è una colonna di dati veri. A sinistra una media che bada soprattutto ai valori piccoli, a destra una che guarda quasi solo il più grande.', 'Each line is a column of real data. On the left an average that minds the small values most, on the right one that looks almost only at the largest.'], { x: ['sempre più peso ai valori grandi', 'more and more weight to large values'], y: ['la media, rispetto al massimo', 'the average, against the maximum'] }),
  pick(
    ['Andando verso destra, una di queste linee potrebbe scendere?', 'Going right, could one of these lines go down?'],
    [
      [['Sì, con i dati giusti', 'Yes, with the right data'], false, ['Non esistono dati così: dando più peso ai valori grandi la media può solo salire.', 'There are no such data: with more weight to the large values the average can only go up.']],
      [['No, mai', 'No, never'], true, ['Dando più peso ai valori grandi la media può solo salire, con qualunque colonna di numeri.', 'With more weight to the large values the average can only go up, whatever the column of numbers.']],
    ],
  ),
  light('series:0', ['Questa colonna è quasi tutta zeri, con pochi valori altissimi: la media normale è bassissima, quella a destra corre verso il massimo.', 'This column is almost all zeros, with a few huge values: the ordinary average is tiny, the one on the right runs towards the maximum.']),
  so(['Sale, sempre, fino al valore più grande. La media che si sceglie decide che cosa si vede: i valori comuni o quelli eccezionali.', 'It rises, always, up to the largest value. The average you choose decides what you see: the common values or the exceptional ones.']),
);

const ratioTop = (c) => Math.max(...valuesOf(c, 0));
const ratio = guide(
  ['Quanto è vicina la garanzia alla realtà?', 'How close is the guarantee to reality?'],
  look(['Si confrontano due colonne di dati con il massimo che la disuguaglianza concede. La riga in alto, 1, è il limite: nessuno la supera.', 'Two columns of data are compared with the most the inequality allows. The line at the top, 1, is the limit: nobody goes above it.'], { x: ['come si misura la grandezza', 'how size is measured'], y: ['quanto del limite si usa', 'how much of the limit is used'] }),
  light('series:0', (c) => [`I byte inviati e ricevuti, di connessioni vere: arrivano al più a ${c.F.hundred(ratioTop(c))} su 100 del limite.`, `The bytes sent and received, in real connections: they get to ${c.F.hundred(ratioTop(c))} out of 100 of the limit at most.`]),
  light('series:1', ['Questa coppia è costruita apposta per toccare il limite, in un punto solo: il massimo dove sta la linea verticale.', 'This pair is built on purpose to touch the limit, at one point only: the top, where the vertical line is.']),
  tell(['Trascinate la linea verticale: la coppia viene ricostruita, e il punto in cui tocca il limite la segue.', 'Drag the vertical line: the pair is built again, and the point where it touches the limit follows it.'], { light: 'series:1' }),
  so(['Può essere esatta, ma solo per una coppia fatta apposta. Con i dati veri resta un margine, ed è il prezzo di valere per tutti.', 'It can be exact, but only for a pair made on purpose. With real data some margin is left: it is the price of holding for everyone.']),
);

const exponent = (c) => hw.HOLDER_PS[c.params['young-p']];
/** How much the two coloured areas of Young's box stick out of the rectangle. */
const spare = (c) => {
  const [, , corner] = layerOf(c, 'rectangle', 'polygons').points;
  return hw.young(corner[0], corner[1], exponent(c)).gap;
};
const young = guide(
  ['Due aree possono sempre coprire un rettangolo?', 'Can two areas always cover a rectangle?'],
  look(['Una curva parte dall\'angolo in basso e divide il foglio in due. L\'angolo tratteggiato del rettangolo si può trascinare.', 'A curve starts from the bottom corner and splits the sheet in two. The dashed corner of the rectangle can be dragged.'], { x: ['larghezza del rettangolo', 'width of the rectangle'], y: ['altezza del rettangolo', 'height of the rectangle'] }),
  light(['left', 'right'], ['Un\'area sta sotto la curva, l\'altra alla sua sinistra. Insieme coprono tutto il rettangolo, e qualcosa avanza.', 'One area lies under the curve, the other to its left. Together they cover the whole rectangle, with something to spare.']),
  move(null, (p, c) => spare(c) < 1e-9, ['Trascinate l\'angolo del rettangolo finché non avanza più niente.', 'Drag the corner of the rectangle until nothing is left over.'], {
    after: ['L\'angolo è proprio sulla curva: lì le due aree fanno esattamente il rettangolo.', 'The corner is right on the curve: there the two areas make exactly the rectangle.'],
  }),
  so(['Sempre. Avanza qualcosa dappertutto, tranne quando l\'angolo è sulla curva. È la disuguaglianza di Young.', 'Always. Something is left over everywhere, except when the corner is on the curve. It is Young\'s inequality.']),
);

const balls = guide(
  ['E se la distanza si misurasse in un altro modo?', 'What if distance were measured another way?'],
  look((c) => (hw.HOLDER_PS[c.params['young-p']] === 2 ? ['I punti di questa forma sono tutti a distanza 1 dal centro. È un cerchio, perché qui la distanza è quella di tutti i giorni.', 'The points of this shape are all at distance 1 from the centre. It is a circle, because here distance is the everyday one.'] : ['I punti di questa forma sono tutti a distanza 1 dal centro. Non è un cerchio perché la distanza, qui, si misura in un altro modo.', 'The points of this shape are all at distance 1 from the centre. It is not a circle because distance, here, is measured another way.']), { x: ['passi a destra', 'steps to the right'], y: ['passi in su', 'steps up'] }),
  move('young-p', (p) => hw.HOLDER_PS[p['young-p']] === 2, (c) => [`Portate p a ${c.F.int(2)}: è la distanza del righello.`, `Bring p to ${c.F.int(2)}: it is the distance of the ruler.`], { after: ['Ecco il cerchio. Le due forme sono diventate la stessa.', 'Here is the circle. The two shapes have become the same.'] }),
  move('young-p', (p) => hw.HOLDER_PS[p['young-p']] === 1, (c) => [`Ora p uguale a ${c.F.int(1)}: si cammina solo lungo le strade, come in una città a isolati.`, `Now p equal to ${c.F.int(1)}: you can only walk along the streets, as in a city of blocks.`], { after: ['Il "cerchio" è un rombo, e la forma compagna, tratteggiata, un quadrato.', 'The "circle" is a diamond, and its companion shape, dashed, a square.'] }),
  so(['Cambia la forma di quello che sta "vicino". Per un attacco vuol dire altre modifiche possibili a parità di distanza, e quindi altre difese.', 'The shape of what is "near" changes. For an attack it means other possible changes at the same distance, and so other defences.']),
);

const attackOf = (c) => view.attackFacts([c.data.markers[1].x, c.data.markers[1].y], hw.ATTACK_PS[c.params.norm], hw.ATTACK_EPS[c.params['attack-eps']]);
const attack = guide(
  ['Di quanto deve cambiare un attacco per non farsi vedere?', 'How much must an attack change to go unseen?'],
  look(['Ogni punto è una connessione vera, descritta da due numeri. La linea nera divide il foglio: da una parte suona l\'allarme, dall\'altra no.', 'Each dot is a real connection, described by two numbers. The solid line splits the sheet: on one side the alarm goes off, on the other it does not.'], { x: ['byte ricevuti', 'bytes received'], y: ['uso del servizio', 'use of the service'] }),
  light('attacks', ['Questi sono gli attacchi. Quasi tutti stanno dalla parte dell\'allarme, ma parecchi sono vicini alla linea.', 'These are the attacks. Almost all lie on the side of the alarm, but many are close to the line.']),
  move('attack-eps', (p, c) => attackOf(c).evades, ['Chi attacca può ritoccare la sua connessione: la freccia è il ritocco migliore. Allungatela finché supera la linea.', 'An attacker can change the connection a little: the arrow is the best way to do it. Make it longer until it crosses the line.'], {
    after: ['Allarme spento: l\'attacco è lo stesso, ma il rivelatore non lo riconosce più.', 'The alarm is off: the attack is the same, but the detector no longer recognizes it.'],
  }),
  so((c) => (attackOf(c).alarm
    ? [`Poco: a questa connessione basta un ritocco di ${c.F.num(attackOf(c).distance, 2)}. La fascia colorata raccoglie tutte quelle che con il ritocco scelto la farebbero franca.`, `Little: a change of ${c.F.num(attackOf(c).distance, 2)} is enough for this connection. The coloured band holds all those that would get away with the change chosen above.`]
    : ['Dipende da quanto è vicino alla linea. Questa connessione sta già dalla parte tranquilla: spostatela dall\'altra parte.', 'It depends on how close it is to the line. This connection already lies on the quiet side: move it to the other.'])),
);

const evasion = guide(
  ['Quanti attacchi sfuggono cambiando poco?', 'How many attacks escape with a small change?'],
  look(['Ogni linea dice quanti degli attacchi scoperti sfuggirebbero, lasciando a chi attacca ritocchi sempre più grandi.', 'Each line says how many of the attacks detected would escape, allowing the attacker larger and larger changes.'], { x: ['ritocchi sempre più grandi', 'larger and larger changes'], y: ['attacchi che sfuggono', 'attacks that escape'] }),
  light(['series:0', 'series:1', 'series:2'], (c) => [`Il rivelatore che guarda due sole colonne. Con un ritocco grande ${c.F.plain(1)} su ogni colonna ne sfuggono già ${c.F.hundred(valueAt(c, 0, 1))} su 100.`, `The detector that looks at two columns only. With a change of ${c.F.plain(1)} in each column ${c.F.hundred(valueAt(c, 0, 1))} out of 100 already escape.`]),
  pick(
    ['Un rivelatore che guarda quattordici colonne è più difficile da ingannare?', 'Is a detector that looks at fourteen columns harder to fool?'],
    [
      [['Sempre', 'Always'], false, (c) => [`Non se si possono ritoccare tutte: allora con un ritocco di ${c.F.plain(1)} ne sfuggono ${c.F.hundred(valueAt(c, 3, 1))} su 100, contro ${c.F.hundred(valueAt(c, 0, 1))}.`, `Not if they can all be changed: then with a change of ${c.F.plain(1)} ${c.F.hundred(valueAt(c, 3, 1))} out of 100 escape, against ${c.F.hundred(valueAt(c, 0, 1))}.`]],
      [['Dipende da che cosa si può ritoccare', 'It depends on what can be changed'], true, (c) => [`Ritoccandole tutte di ${c.F.plain(1)} ne sfuggono ${c.F.hundred(valueAt(c, 3, 1))} su 100; se il ritocco va diviso fra le colonne, ${c.F.hundred(valueAt(c, 5, 1))}.`, `Changing them all by ${c.F.plain(1)}, ${c.F.hundred(valueAt(c, 3, 1))} out of 100 escape; if the change has to be split among them, ${c.F.hundred(valueAt(c, 5, 1))}.`]],
    ],
  ),
  so(['Tanti. Un buon rivelatore non si giudica solo da quanti attacchi scopre, ma anche da quanto costa ingannarlo.', 'Many. A good detector is judged not only by how many attacks it finds, but also by how much it costs to fool it.']),
);

// ---------------------------------------------------------------------------
// 2. La regressione con una parabola
// ---------------------------------------------------------------------------

/** How much the line and the parabola of a chart explain. */
const line = (c) => explainedBy(layerOf(c, 'points', 'points'), layerOf(c, 'line', 'lines'));
const parabola = (c) => (layerOf(c, 'parabola', 'curves') ? explainedBy(layerOf(c, 'points', 'points'), layerOf(c, 'parabola', 'curves')) : line(c));
const THE_LINE = ['Questa è la retta che passa più vicina ai punti, contando gli errori in verticale.', 'This is the line that passes closest to the points, counting the errors vertically.'];
const THE_CURVE = ['E questa è la parabola più vicina: può fare tutto quello che fa la retta, e in più piegarsi.', 'And this is the closest parabola: it can do all that the line does, and bend as well.'];
const EXPLAINED = (c) => [`La retta spiega ${c.F.hundred(line(c))} parti su 100 delle differenze fra i punti, la parabola ${c.F.hundred(parabola(c))}.`, `The line accounts for ${c.F.hundred(line(c))} parts out of 100 of the differences between the points, the parabola for ${c.F.hundred(parabola(c))}.`];

const scatter = guide(
  ['Una curva racconta i dati meglio di una retta?', 'Does a curve tell the data better than a line?'],
  look(pairs, TWO_MEASURES),
  light('line', THE_LINE),
  light('parabola', THE_CURVE),
  so((c) => join(EXPLAINED, parabola(c) - line(c) < 0.02 ? ['Piegarsi, qui, non serve quasi a niente.', 'Here bending is hardly any use.'] : parabola(c) - line(c) < 0.15 ? ['Piegarsi, qui, aiuta un po\'.', 'Here bending helps a little.'] : ['Piegarsi, qui, cambia tutto.', 'Here bending changes everything.'])(c)),
);

const tryParabola = guide(
  ['Quanto conta un punto solo?', 'How much does a single point matter?'],
  look(['Questi punti sono vostri: si trascinano, e con un clic nel vuoto se ne aggiunge uno. La retta e la parabola li inseguono.', 'These points are yours: drag them, or click an empty place to add one. The line and the parabola chase them.'], TWO_MEASURES),
  move(null, (p, c) => parabola(c) < 0.9, (c) => [`Adesso la parabola passa quasi per tutti i punti. Rovinatela: trascinate un punto finché spiega meno di ${c.F.int(90)} parti su 100.`, `Now the parabola goes through almost every point. Spoil it: drag a point until it accounts for less than ${c.F.int(90)} parts out of 100.`], {
    after: EXPLAINED,
  }),
  so(['Molto, se sta lontano dagli altri: gli errori si contano al quadrato, e uno grande pesa più di tanti piccoli.', 'A lot, if it lies far from the others: errors are counted squared, and one large error weighs more than many small ones.']),
);

const two = bothWays({
  ask: ['Prevedere y da x è lo stesso che prevedere x da y?', 'Is predicting y from x the same as x from y?'],
  what: ['curva', 'curve'],
  answer: ['No: sono due domande diverse, e hanno due risposte diverse. Coinciderebbero solo se i punti stessero tutti sulla stessa curva.', 'No: they are two different questions, with two different answers. They would agree only if the points all lay on the same curve.'],
});

const typical = (c, part) => c.F.sig(typicalHeight(layerOf(c, part, 'points')), 2);
const residuals = leftOver({
  ask: ['Che cosa resta dopo aver fatto la previsione?', 'What is left after the prediction?'],
  steps: [
    light('line', (c) => [`Gli errori della retta: in genere sbaglia di ${typical(c, 'line')}.`, `The errors of the line: it is typically off by ${typical(c, 'line')}.`]),
    light('parabola', (c) => [`Gli errori della parabola: in genere ${typical(c, 'parabola')}. Mai più di quelli della retta, perché può fare tutto quello che fa lei.`, `The errors of the parabola: typically ${typical(c, 'parabola')}. Never more than those of the line, because it can do all that the line does.`]),
  ],
});

const bend = (p) => hw.CURVATURES[p['eq-c']];
const equality = guide(
  ['Quando la curva non serve a niente?', 'When is the curve of no use?'],
  look((c) => [`${c.F.int(sizeOf(layerOf(c, 'points', 'points')))} punti inventati, che seguono una curva e poi si sparpagliano un po'. Quanto la curva è piegata lo decidete voi.`, `${c.F.int(sizeOf(layerOf(c, 'points', 'points')))} made-up points, which follow a curve and then scatter a little. How bent the curve is, you decide.`], TWO_MEASURES),
  move('eq-c', (p) => Math.abs(bend(p)) < 1e-9, ['Raddrizzate la curva: portate la curvatura a zero.', 'Straighten the curve: bring the curvature to zero.'], { after: EXPLAINED }),
  move('eq-c', (p) => Math.abs(bend(p)) >= 1.5, (c) => [`Ora piegatela forte: almeno ${c.F.plain(1.5)}, oppure ${c.F.plain(-1.5)}.`, `Now bend it hard: at least ${c.F.plain(1.5)}, or ${c.F.plain(-1.5)}.`], { after: EXPLAINED }),
  so(['Quando i dati non si piegano: allora la parabola si raddrizza e diventa la retta. Non può fare peggio, ma solo un po\' meglio per caso.', 'When the data do not bend: then the parabola straightens and becomes the line. It cannot do worse, only a little better by chance.']),
);

const equalityCurve = guide(
  ['Quanto guadagna la curva sulla retta?', 'How much does the curve gain over the line?'],
  look(['In alto si spiega quasi tutto, in basso quasi niente. In mezzo, dove la curvatura è zero, i dati vanno diritti.', 'High up almost everything is accounted for, low down almost nothing. In the middle, where the curvature is zero, the data go straight.'], { x: ['quanto sono piegati i dati', 'how bent the data are'], y: ['quanto si spiega', 'how much is accounted for'] }),
  light('series:1', ['Questa è la retta.', 'This is the line.']),
  sketch('series:0', ['Disegnate la parabola: quanto spiega, con i dati sempre più piegati?', 'Draw the parabola: how much does it account for, as the data bend more and more?'], {
    after: ['Più i dati si piegano, più la parabola li segue. Al centro le due linee si toccano quasi.', 'The more the data bend, the better the parabola follows them. In the middle the two lines almost touch.'],
  }),
  so((c) => {
    const most = Math.max(...valuesOf(c, 0).map((v, i) => v - valuesOf(c, 1)[i]));
    return [`Quasi niente se i dati vanno diritti, e sempre di più man mano che si piegano: qui fino a ${c.F.hundred(most)} parti su 100.`, `Hardly anything if the data go straight, and more and more as they bend: here up to ${c.F.hundred(most)} parts out of 100.`];
  }),
);

/** The largest difference between how much the curves account for and the same with the price of their bends taken off. */
const priceOf = (c) => Math.max(...valuesOf(c, 0).map((v, i) => (Number.isFinite(valuesOf(c, 1)[i]) ? v - valuesOf(c, 1)[i] : 1)));
const degrees = guide(
  ['Più la curva è complicata, meglio è?', 'The more complicated the curve, the better?'],
  look(['Curve con sempre più pieghe, dalla retta in poi. Più in alto, più la curva spiega i punti che ha già visto.', 'Curves with more and more bends, from the straight line on. The higher, the better the curve accounts for the points it has already seen.'], { x: ['sempre più pieghe', 'more and more bends'], y: ['quanto spiega', 'how much it accounts for'] }),
  light('series:0', ['Questa linea non scende mai: una piega in più può solo avvicinare la curva ai punti.', 'This line never goes down: one more bend can only bring the curve closer to the points.']),
  light('series:1', join(['Questa toglie qualcosa per ogni piega in più, e scende quando una piega non si guadagna il posto.', 'This one takes something away for every extra bend, and goes down when a bend does not earn its place.'], (c) => (priceOf(c) < 0.005 ? ['Con tanti punti il prezzo è minuscolo, e le due linee si coprono.', 'With many points the price is tiny, and the two lines overlap.'] : null))),
  find('max', {
    part: 'series:1',
    after: ['È la curva che spiega di più, tolto il prezzo delle pieghe.', 'It is the curve that accounts for most, once the price of the bends is taken off.'],
  }),
  so((c) => {
    const [r2, adjusted] = [valuesOf(c, 0), valuesOf(c, 1).map((v) => (Number.isFinite(v) ? v : -Infinity))];
    const best = adjusted.indexOf(Math.max(...adjusted));
    if (best < r2.length - 1) return [`No: il punto più alto della seconda linea è a ${c.F.int(c.data.x[best])}. Le pieghe dopo avvicinano la curva a questi punti, non ai prossimi.`, `No: the highest point of the second line is at ${c.F.int(c.data.x[best])}. The bends after it bring the curve closer to these points, not to the next ones.`];
    if (r2.length < 3) return ['Qui i punti sono troppo pochi per dirlo: ogni piega in più li segue e basta.', 'Here the points are too few to tell: every extra bend just follows them.'];
    const [first, others] = [r2[1] - r2[0], last(r2) - r2[1]].map((v) => c.F.hundred(v));
    return [`Qui sembra di sì, ma sempre meno: la prima piega vale ${first} parti su 100, le altre ${c.F.int(r2.length - 2)} tutte insieme ${others}. Conviene fermarsi presto.`, `Here it seems so, but less and less: the first bend is worth ${first} parts out of 100, the other ${c.F.int(r2.length - 2)} all together ${others}. It pays to stop early.`];
  }),
);

const degreesFit = guide(
  ['Che cosa fa una curva troppo libera?', 'What does a curve with too much freedom do?'],
  look(pairs, TWO_MEASURES),
  watch(['Premete Avvia: a ogni passo la curva può fare una piega in più.', 'Press Play: at every step the curve may bend once more.'], {
    after: ['Si agita sempre di più, soprattutto ai bordi, dove di punti ce ne sono pochi.', 'It wriggles more and more, above all at the edges, where there are few points.'],
  }),
  pick(
    ['Di quale curva vi fidereste, per un punto nuovo appena fuori dal grafico?', 'Which curve would you trust for a new point just outside the chart?'],
    [
      [['La più complicata: spiega meglio i punti', 'The most complicated: it fits the points best'], false, ['Spiega meglio quelli che ha visto. Fuori dai bordi parte verso l\'alto o verso il basso, e sbaglia di grosso.', 'It fits best those it has seen. Beyond the edges it shoots up or down, and misses by far.']],
      [['Una semplice', 'A simple one'], true, ['Spiega un po\' meno i punti visti, ma non fa sciocchezze appena fuori.', 'It fits the points seen a little less, but does nothing silly just outside.']],
    ],
  ),
  so(['Impara a memoria. Segue i capricci di questi punti, e su punti nuovi sbaglia di più. Si chiama sovradattamento.', 'It learns by heart. It follows the whims of these points, and on new ones it errs more. It is called overfitting.']),
);

// ---------------------------------------------------------------------------

/** The guides by the name of their chart: 'section/figure', the same in the page and in the program. */
const GUIDES = Object.freeze({
  'simulation/path': path,
  'tryLive/path': livePath,
  'tryLive/gaps': liveGaps,
  'tryLive/counts': liveCounts,
  'interarrival/hist': gaps,
  'interarrival/ecdf': gapsStairs,
  'interarrival/qq': gapsQuantiles,
  'interarrival/memory': memory,
  'arrival/hist': arrivalHist,
  'arrival/ecdf': arrivalStairs,
  'counts/hist': counts,
  'counts/uniform': uniformStairs,
  'tryBuild/counts': buildCounts,
  'tryBuild/gaps': buildGaps,
  'tryBuild/distances': buildDistances,
  'superposition/sum': sum,
  'superposition/gaps': sumGaps,
  'superposition/thin': thin,
  'lab/hist': labHist,
  'lab/qq': labQuantiles,
  'lab/rate': labRate,
  'tryVectors/vectors': vectors,
  'tryVectors/parabola': vectorsParabola,
  'normalization/r': rLaw,
  'tryTriangles/triangles': triangles,
  'holder/means': means,
  'holder/ratio': ratio,
  'tryYoung/young': young,
  'tryYoung/balls': balls,
  'tryAttack/plane': attack,
  'tryAttack/evasion': evasion,
  'dataset/scatter': scatter,
  'tryParabola/points': tryParabola,
  'two/parabolas': two,
  'determination/residuals': residuals,
  'tryEquality/scatter': equality,
  'tryEquality/curve': equalityCurve,
  'inference/degrees': degrees,
  'inference/fit': degreesFit,
});

return { GUIDES };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw9/texts.js
// I testi dell'Homework #9 in italiano e in inglese, per la pagina del sito
// e per il programma scaricabile: le due versioni dicono le stesse cose con
// le stesse parole. Ogni numero arriva dagli argomenti (i calcoli sui dati)
// o dalle costanti della libreria: nessuna frase contiene un risultato
// scritto a mano.
const { DATA_SOURCE, DEFAULT_SEED, EDITOR_MAX, GALTON, GRID_P, LAB, LIMITS, ORDERS, SHIFTS, SIGNIFICANCE } = Homework9;
const { LILLIEFORS_B, LIVE_WINDOW, T1_DELAY, TRIANGLES_EXACT_MAX, pParts } = view$;

/** The assignment as the professor wrote it, in English: the two exercises, and part 1.B between them. */
const originalAssignment = () => [
  { type: 'item', text: 'Exercise 1. Simulate a Poisson process with rate λ. Determine the empirical distributions of the arrival times and interarrival times, compare them with the corresponding theoretical distributions, and prove the theoretical results.' },
  { type: 'item', text: "1.B Prove the Cauchy-Schwarz inequality |x·y| ≤ ‖x‖ ‖y‖, useful for the normalization of r, and optionally its generalization, Hölder's inequality." },
  { type: 'item', text: 'Exercise 2. Perform the regression exercise using a parabola instead of a straight line. Discuss the coefficient of determination (R²), highlighting the differences from the linear case and examining whether, and under what conditions, it coincides with the square of the Pearson correlation coefficient.' },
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
  // significant digits, for numbers whose size is not known in advance (coefficients, sums of squares)
  const sig = (v, digits = 4) => {
    if (missing(v)) return na;
    if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e9 || a < 1e-4) {
      const e = Math.floor(Math.log10(a));
      return `${local((v / 10 ** e).toFixed(digits - 1))} ${times} 10^${e}`;
    }
    const decimals = Math.max(0, digits - 1 - Math.floor(Math.log10(a)));
    return num(v, Math.min(decimals, 12));
  };
  return {
    decimal,
    na,
    times,
    int: (v) => (missing(v) ? na : `${v < 0 ? '-' : ''}${group(String(Math.round(Math.abs(Number(v)))))}`),
    num,
    sig,
    pct: (v, digits = 1) => (missing(v) ? na : `${local((100 * v).toFixed(digits))}%`),
    // a p-value: four decimals down to 0.001, then a power of ten, also below 10^-300 where p itself is 0
    p: (p, log10p = Math.log10(p)) => {
      if (missing(p) && missing(log10p)) return na;
      if (p >= 0.001) return local(p.toFixed(4));
      const { m, e } = pParts(p, log10p);
      return `${local(m.toFixed(2))} ${times} 10^${e}`;
    },
    // a power of ten: 10^-4
    power: (v) => (v > 0 ? `10^${Math.round(Math.log10(v))}` : na),
    // a term of a sum with its sign: "+ 0.5", "- 0.1267"
    signed: (v, digits = 4) => (missing(v) ? `+ ${na}` : v < 0 ? `- ${sig(-v, digits)}` : `+ ${sig(v, digits)}`),
    plain: (v) => (missing(v) ? na : local(String(v))),
    // a number exactly as computed, every digit (the double, shortest form)
    exact: (v) => (missing(v) ? na : local(String(v))),
    // significant digits without the zeros at the end: 2,5 and not 2,5000
    short: (v, digits = 5) => {
      const t = sig(v, digits);
      if (t.includes(times) || !t.includes(decimal)) return t;
      let end = t.length;
      while (t[end - 1] === '0') end--;
      if (t[end - 1] === decimal) end--;
      return t.slice(0, end);
    },
  };
}

/** A list in words: a, b and c. */
const listOf = (items, and) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`);

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const IT = formatters(',', '.', 'n/d', '×');
// l'articolo davanti a un numero segue il numero letto a voce: si elide
// quando comincia per vocale (l'8%, l'11%, l'84,4%, l'1,5%, ma il 18%,
// il 6,0%, il 1.127), diventa lo davanti allo zero (lo 0,5%)
const ELIDED = { il: "l'", nel: "nell'", del: "dell'", al: "all'", dal: "dall'", sul: "sull'" };
const ZERO = { il: 'lo', nel: 'nello', del: 'dello', al: 'allo', dal: 'dallo', sul: 'sullo' };
const art = (prep, number) => {
  if (/^(8|11(?!\d)|1(?![\d.]))/.test(number)) return `${ELIDED[prep]}${number}`;
  return `${/^0/.test(number) ? ZERO[prep] : prep} ${number}`;
};
const verdictIt = (p) => (p < SIGNIFICANCE ? 'rifiutata' : 'non rifiutata');

const it = {
  fmt: IT,
  ui: {
    index: 'Indice',
    indexTitle: `Indice dell'homework`,
    close: 'Chiudi',
    backToTop: 'Torna su',
    computing: 'Calcolo in corso...',
    language: 'Lingua',
    error: (message) => `Il calcolo non è riuscito: ${message}`,
    yes: 'sì',
    no: 'no',
  },
  names: {
    sources: { simulated: 'Parabola simulata', yours: 'I vostri punti', nslkdd: 'NSL-KDD', anscombe: 'Anscombe', galton: 'Galton' },
    classes: { normal: 'normali', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    allClasses: 'tutte le connessioni',
    transforms: { none: 'valori', log: 'log10(1 + v)' },
    parent: 'media dei genitori (pollici)',
    child: 'figlio (pollici)',
    residual: 'residuo',
    simulatedLabel: (n, c, sigma, shift) => `${IT.int(n)} punti di y = 1 + x/2 + ${IT.num(c, 1)} x² + ${IT.num(sigma, 2)} Z, x uniforme su [${IT.num(shift - 1, 2)}; ${IT.num(shift + 1, 2)}]`,
    yoursLabel: 'i vostri punti',
    anscombeLabel: (k) => `l'insieme ${k} di Anscombe`,
    galtonLabel: 'le 928 coppie genitori-figlio di Galton',
    nslLabel: (cls, log) => `NSL-KDD, ${cls}${log ? ', in logaritmo' : ''}`,
    datasets: {
      chosen: 'Il dataset scelto',
      anscombe1: 'Anscombe I',
      anscombe2: 'Anscombe II',
      anscombe3: 'Anscombe III',
      anscombe4: 'Anscombe IV',
      galton: 'Galton',
      nslBytes: 'NSL-KDD, log dei byte inviati e ricevuti',
      nslSame: 'NSL-KDD, same_srv_rate e diff_srv_rate',
      simulatedLine: 'Simulato, c = 0 (una retta)',
      simulatedCurve: 'Simulato, c = 1, x simmetrica',
    },
    methods: { gaps: 'Interarrivi esponenziali', uniforms: 'Prima il numero, poi tempi uniformi', grid: `Griglia di Bernoulli, p = ${String(GRID_P).replace('.', ',')}` },
    streams: { benign: 'I 20 host benigni uniti', 'benign-active': 'I 20 uniti, finché sono tutti attivi', 'nmap-T4': 'nmap -T4: lo scanner', 'nmap-T1': 'nmap -T1: lo scanner', host: (h) => `Host benigno ${h}` },
    streamsShort: { benign: 'uniti', 'benign-active': 'uniti, attivi', 'nmap-T4': 'nmap -T4', 'nmap-T1': 'nmap -T1' },
    time: 't (secondi)',
    count: 'N(t)',
    gap: 'interarrivo (secondi)',
    expQuantile: 'quantile di Exp(λ)',
    expQuantileFitted: `quantile dell'esponenziale stimata`,
    sample: 'interarrivi, ordinati',
    ecdfY: 'funzione di ripartizione',
    kept: 'arrivi tenuti',
    rest: 'arrivi scartati',
    index: 'numero di interarrivo',
    tk: (k) => `T_${k} (secondi)`,
    share: 'T_i / T',
  },
  sections: {
    assignment: '0. La consegna',
    poisson: '1. Esercizio 1: il processo di Poisson e la disuguaglianza di Cauchy-Schwarz',
    definition: '1.1 Il processo e le sue tre definizioni',
    simulation: '1.2 Simularlo, in tre modi',
    tryLive: 'Prova: il processo dal vivo',
    interarrival: '1.3 I tempi di interarrivo: Exp(λ)',
    arrival: '1.4 I tempi di arrivo: Gamma(k, λ)',
    counts: '1.5 I conteggi, e gli arrivi dato il loro numero',
    tryBuild: 'Prova: costruire il processo con lanci di moneta',
    superposition: '1.6 Sovrapposizione e diradamento',
    lab: '1.7 Arrivi veri: il laboratorio della tesina',
    cauchy: '1.8 Esercizio 1.B: Cauchy-Schwarz, tre dimostrazioni',
    tryVectors: 'Prova: due vettori e la parabola',
    normalization: '1.9 La normalizzazione di r',
    tryTriangles: 'Prova: 1 - r² come triangoli',
    holder: '1.10 La disuguaglianza di Hölder',
    tryYoung: 'Prova: Young e le palle ℓ^p',
    tryAttack: "Prova: l'attacco peggiore a un IDS",
    parabola: '2. Esercizio 2: la parabola',
    dataset: '2.1 Il dataset (X, Y)',
    tryParabola: 'Prova: la parabola da trascinare',
    problem: '2.2 Il problema: il funzionale F(a, b, c)',
    two: '2.3 Le due parabole di regressione',
    determination: "2.4 R² per la parabola: che cosa cambia",
    equality: '2.5 Quando R² è uguale a r²?',
    tryEquality: 'Prova: quando R² = r²',
    inference: '2.6 Il test F, R² corretto e i gradi più alti',
    numerics: '2.7 Calcolarlo: condizionamento e aritmetica esatta',
    checks: '3. Verifiche',
    tests: '4. Riepilogo dei test statistici',
    history: '5. Contesto storico',
    conclusion: '6. Conclusioni',
  },
  assignment: {
    intro: [
      `La consegna ha due esercizi e una parte 1.B fra loro. Il primo chiede di simulare un processo di Poisson di intensità λ, di ricavare le distribuzioni empiriche dei tempi di arrivo e dei tempi di interarrivo, di confrontarle con quelle teoriche e di dimostrare i risultati teorici. La parte 1.B chiede di dimostrare la disuguaglianza di Cauchy-Schwarz |x·y| ≤ ‖x‖ ‖y‖, utile per la normalizzazione di r, e se si vuole la sua generalizzazione, la disuguaglianza di Hölder. Il secondo chiede di rifare l'esercizio di regressione dell'Homework #8 con una parabola al posto della retta e di discutere il coefficiente di determinazione R²: che cosa cambia rispetto al caso lineare, e se e quando coincide con il quadrato del coefficiente di correlazione di Pearson.`,
      `La sezione 1 segue il primo esercizio. Definisce il processo in tre modi equivalenti (1.1) e lo simula in tre modi che seguono le tre definizioni (1.2). Gli interarrivi sono confrontati con Exp(λ) e il risultato è dimostrato (1.3); i tempi di arrivo sono confrontati con Gamma(k, λ) e dimostrati tre volte (1.4). I conteggi N(T) e gli arrivi dato il loro numero completano il quadro (1.5). Seguono due risultati che contano in sicurezza, la sovrapposizione e il diradamento (1.6), e poi una domanda a cui la simulazione non può rispondere: gli arrivi veri sono di Poisson? Le connessioni del laboratorio della mia tesina dicono di no, e dicono perché (1.7). La parte 1.B chiude la sezione: tre dimostrazioni di Cauchy-Schwarz, con il caso di uguaglianza (1.8); che cosa ne segue per r, il coseno di un angolo, con 1 - r² scritto come una somma di aree di triangoli e la legge esatta di r per dati indipendenti (1.9); la disuguaglianza di Hölder, dimostrata con quella di Young, con Minkowski, Lyapunov e la dualità delle norme, che dice qual è l'attacco peggiore a un rivelatore lineare (1.10).`,
      `La sezione 2 segue il secondo esercizio, sugli stessi dataset dell'Homework #8. Pone e risolve il problema dei minimi quadrati per la parabola (2.2), disegna le due parabole, y su x e x su y, come l'Homework #8 disegnava le due rette (2.3), definisce R² per la parabola ed elenca che cosa cambia (2.4). Alla domanda della consegna risponde un teorema con la sua dimostrazione (2.5): R² = r² esattamente quando i residui della retta sono incorrelati con x², con i casi in cui succede. Seguono il test F, R² corretto e i gradi più alti (2.6), e poi come calcolare tutto questo senza perdere cifre, verificato in aritmetica esatta (2.7). La pagina si chiude con le verifiche, il riepilogo dei test, il contesto storico e le conclusioni.`,
      `Tutti i numeri sono calcolati nel browser dal generatore con seme 2026, e il programma scaricabile stampa gli stessi. I grafici si ingrandiscono (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera) e le voci delle legende sono pulsanti che nascondono le parti del disegno.`,
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Come lo ha scritto il professore, in inglese.',
  },
  poisson: {
    intro: `Eventi che accadono uno alla volta, in istanti casuali, senza memoria del passato e con una frequenza media costante: i tentativi di connessione che arrivano a un server, i login falliti su un account, gli allarmi di un sistema di rilevamento delle intrusioni in una giornata tranquilla. Il processo di Poisson è il modello di questi arrivi, e il riferimento rispetto al quale si misura un'anomalia.`,
  },
  definition: {
    paras: [
      `Un processo di conteggio N(t), t ≥ 0, conta gli arrivi in (0, t]: parte da N(0) = 0, assume valori interi e non decresce mai. I tempi di arrivo sono T_1 < T_2 < ..., gli istanti dei salti, e i tempi di interarrivo (gli interarrivi) sono X_1 = T_1, X_i = T_i - T_(i-1). Il processo di Poisson di intensità λ > 0 ha tre definizioni classiche, ed esse sono equivalenti:`,
    ],
    formulas: 'A. Incrementi indipendenti e stazionari, e N(t) ~ Poisson(λt):\n     P(N(s + t) - N(s) = n) = e^(-λt) (λt)^n / n!,   n = 0, 1, 2, ...\nB. Incrementi indipendenti e stazionari, e in un intervallo breve h:\n     P(N(h) = 1) = λh + o(h),   P(N(h) ≥ 2) = o(h)\nC. Gli interarrivi X_1, X_2, ... sono indipendenti, ciascuno Exp(λ):\n     P(X_i > t) = e^(-λt),   T_n = X_1 + ... + X_n,   N(t) = max { n : T_n ≤ t }',
    after: [
      `Da A a B: P(N(h) = 1) = λh e^(-λh) = λh + o(h) e P(N(h) ≥ 2) = 1 - e^(-λh)(1 + λh) = o(h). Da B ad A: con P_n(t) = P(N(t) = n), l'indipendenza degli incrementi dà P_n(t + h) = P_n(t)(1 - λh) + P_(n-1)(t) λh + o(h), quindi P_n'(t) = -λ P_n(t) + λ P_(n-1)(t), con P_0(0) = 1 e P_n(0) = 0 per n ≥ 1; la soluzione, per induzione su n, è P_n(t) = e^(-λt)(λt)^n/n!. Da A a C è il teorema di 1.3, da C ad A la dualità di 1.4: le tre definizioni descrivono lo stesso processo.`,
      `La definizione B è quella che un analista di sicurezza riconosce: in un intervallo breve al più un evento, con probabilità proporzionale alla sua durata, indipendentemente dal passato. La definizione C è quella che un computer sa simulare. La definizione A è quella che un test sa controllare, contando.`,
    ],
  },
  simulation: {
    intro: `Scegliete l'intensità λ, l'orizzonte T e il numero R di ripetizioni. Ogni scelta ricalcola le sezioni da 1.2 a 1.5; "Un'altra traiettoria" ne estrae una nuova con le stesse impostazioni.`,
    lambdaLabel: (v) => `Intensità λ: ${IT.plain(v)} arrivi al secondo`,
    horizonLabel: (v) => `Orizzonte T: ${IT.int(v)} secondi`,
    repetitionsLabel: (v) => `Ripetizioni R: ${IT.int(v)}`,
    methodLabel: 'La traiettoria disegnata è ottenuta con',
    newPath: `Un'altra traiettoria`,
    algorithms: [
      `Primo modo, dalla definizione C: estrarre gli interarrivi. Se U è uniforme su (0, 1), X = -ln(U)/λ è Exp(λ), perché P(X > t) = P(U < e^(-λt)) = e^(-λt): l'inversa della funzione di ripartizione trasforma un'uniforme in qualunque legge continua. Gli arrivi sono le somme progressive degli interarrivi, finché non superano T.`,
      `Secondo modo, da 1.5: estrarre prima quanti arrivi ci sono, N(T) ~ Poisson(λT), per inversione (il più piccolo n la cui funzione di ripartizione raggiunge U, cercato a partire dalla moda), poi collocarli uniformemente in (0, T] e ordinarli. Serve il teorema di 1.5: dato N(T) = n, i tempi di arrivo sono distribuiti come n tempi uniformi ordinati.`,
      `Terzo modo, dalla definizione B: dividere il tempo in passi di durata dt = p/λ e in ogni passo lanciare una moneta che dà un arrivo con probabilità p. Con p piccolo il processo è vicino a quello di Poisson; "Prova: costruire il processo con lanci di moneta" misura quanto. I passi senza arrivo non vanno lanciati uno per uno: il loro numero prima del prossimo arrivo è geometrico, e lo dà una sola uniforme.`,
    ],
    formulas: 'interarrivi:  X = -ln(U)/λ,   T_i = T_(i-1) + X_i\nconteggio:    N = min { n : P(Poisson(λT) ≤ n) ≥ U },   poi T_(i) = T · U_(i), ordinati\ngriglia:      passi di dt = p/λ;  G = ceil(ln U / ln(1 - p)) passi fino al prossimo arrivo',
    pathTitle: (lambda, T, method) => `Una traiettoria del processo: λ = ${IT.plain(lambda)}, T = ${IT.int(T)} s, con ${method.toLowerCase()}`,
    pathNote: `Il riproduttore scorre gli arrivi uno alla volta: ogni gradino della scala è un arrivo, ogni tratto orizzontale un interarrivo.`,
    readout: (f, lambda, T) => `${IT.int(f.arrivals.length)} arrivi in ${IT.int(T)} secondi, contro λT = ${IT.num(lambda * T, 0)} attesi (deviazione standard √(λT) = ${IT.num(Math.sqrt(lambda * T), 1)}); interarrivo medio ${IT.num(f.analysis.mean, 4)} s contro 1/λ = ${IT.num(1 / lambda, 4)} s.`,
    methodsTitle: (R) => `I tre modi a confronto, ${IT.int(R)} ripetizioni ciascuno`,
    cols: { method: 'Modo', mean: 'Media N(T)', variance: 'Varianza', ratio: 'Var/media', fit: 'p del χ²', dispersion: 'p dispersione', ks: 'p del KS' },
    short: { gaps: 'Interarrivi', uniforms: 'Conteggio', grid: 'Griglia' },
    tableNote: `Le colonne: media e varianza degli R conteggi N(T); p del test χ² dei conteggi contro Poisson(λT) e del loro indice di dispersione; p del test KS degli interarrivi di una traiettoria contro Exp(λ). "Conteggio" è il secondo modo (prima N(T), poi tempi uniformi), "Griglia" il terzo.`,
    methodsResult: (rows, lambda, T) => `I tre modi danno conteggi con media e varianza entrambe vicine a λT = ${IT.num(lambda * T, 0)} (varianza/media ${listOf(rows.map((r) => IT.num(r.ratio, 3)), 'e')}), conteggi che il test χ² non distingue da Poisson(λT) (p = ${listOf(rows.map((r) => IT.p(r.fit.p, r.fit.log10p)), 'e')}) e interarrivi che il test KS non distingue da Exp(λ). La griglia è un'approssimazione, ma con p = ${IT.plain(GRID_P)} è già invisibile a queste numerosità: il riquadro successivo mostra dove diventa visibile.`,
    running: (done, total) => `Ripetizioni: ${IT.int(done)} di ${IT.int(total)}...`,
    tooFew: (n) => `Questa traiettoria ha solo ${IT.int(n)} arrivi: troppo pochi per i confronti di 1.3. Estraetene un'altra o scegliete λ o T più grandi.`,
  },
  tryLive: {
    intro: [
      `Un processo di Poisson che scorre mentre lo guardate: l'orologio avanza (un secondo simulato al secondo, o più in fretta) e ogni arrivo è disegnato quando accade. Sotto, gli interarrivi raccolti finora contro la densità di Exp(λ), e i conteggi delle finestre di un secondo già chiuse contro Poisson(λ). All'inizio gli istogrammi sono grossolani; dopo un minuto o due si adagiano sulle curve: è la legge dei grandi numeri al lavoro sulle distribuzioni empiriche.`,
    ],
    lambdaLabel: (v) => `Intensità λ: ${IT.plain(v)} al secondo`,
    speedLabel: `Velocità dell'orologio`,
    play: 'Avvia',
    pause: 'Pausa',
    restart: 'Ricomincia',
    pathTitle: (lambda) => `Il processo mentre scorre, λ = ${IT.plain(lambda)} al secondo`,
    gapsTitle: (lambda) => `Gli interarrivi finora contro la densità di Exp(${IT.plain(lambda)})`,
    countsTitle: (lambda) => `Arrivi per finestra di ${IT.int(LIVE_WINDOW)} s contro Poisson(${IT.plain(lambda * LIVE_WINDOW)})`,
    stopped: (n) => `Il processo si è fermato dopo ${IT.int(n)} arrivi: "Ricomincia" lo fa ripartire da zero.`,
    readout: (live, charts) => `Orologio: ${IT.num(live.clock, 1)} s; ${IT.int(live.arrivals.length)} arrivi (λt = ${IT.num(live.lambda * live.clock, 1)}); ${charts.windows.length === 1 ? '1 finestra chiusa' : `${IT.int(charts.windows.length)} finestre chiuse`}${charts.ks ? `; distanza KS degli interarrivi da Exp(λ) ${IT.num(charts.ks.D, 3)}, p = ${IT.p(charts.ks.p, charts.ks.log10p)}` : ''}.`,
  },
  interarrival: {
    theorem: 'Teorema. In un processo di Poisson di intensità λ (definizione A) gli interarrivi X_1, X_2, ... sono indipendenti e hanno ciascuno la legge esponenziale di parametro λ: P(X_i > t) = e^(-λt), densità λ e^(-λt), media 1/λ, varianza 1/λ².',
    proof: [
      `Dimostrazione. Il primo interarrivo supera t esattamente quando (0, t] non contiene arrivi: P(X_1 > t) = P(N(t) = 0) = e^(-λt). Per il secondo si condiziona al primo arrivo: dato X_1 = s, X_2 > t vuol dire nessun arrivo in (s, s + t]. Quell'incremento è indipendente da ciò che è successo in (0, s] (incrementi indipendenti) e ha la legge di N(t) (incrementi stazionari), quindi P(X_2 > t | X_1 = s) = P(N(t) = 0) = e^(-λt), qualunque sia s. Dunque X_2 è indipendente da X_1 ed è Exp(λ). Lo stesso argomento, condizionando a T_(n-1) = s, vale per ogni X_n. (Il condizionamento all'evento X_1 = s, di probabilità nulla, si rende rigoroso con la proprietà di Markov forte del processo nei tempi d'arresto T_n.)`,
      `La legge esponenziale è l'unica legge continua senza memoria: P(X > s + t | X > s) = P(X > t) per ogni s, t ≥ 0. Infatti con g(t) = P(X > t) la condizione è g(s + t) = g(s) g(t); g è monotona, quindi le sole soluzioni sono g(t) = e^(-λt) (l'equazione funzionale di Cauchy). Un processo con interarrivi dotati di memoria non avrebbe incrementi indipendenti: l'assenza di memoria degli interarrivi è l'indipendenza degli incrementi, vista dagli arrivi.`,
    ],
    formulas: 'P(X_1 > t) = P(N(t) = 0) = e^(-λt)\nP(X_n > t | T_(n-1) = s) = P(N(s + t) - N(s) = 0) = e^(-λt)\nE[X] = 1/λ,   Var[X] = 1/λ²,   mediana = ln 2/λ,   P(X > s + t | X > s) = e^(-λt)',
    histTitle: (lambda) => `Gli interarrivi della traiettoria contro la densità di Exp(${IT.plain(lambda)})`,
    ecdfTitle: (lambda) => `Funzione di ripartizione empirica degli interarrivi contro quella di Exp(${IT.plain(lambda)}), con la distanza KS`,
    qqTitle: (lambda) => `Grafico quantile-quantile: gli interarrivi, ordinati, contro i quantili di Exp(${IT.plain(lambda)})`,
    memoryTitle: (lambda) => `L'assenza di memoria: fra gli interarrivi più lunghi di s, la quota più lunga di s + t, contro e^(-${IT.plain(lambda)} t)`,
    memoryText: `Se gli interarrivi non hanno memoria, la quota di quelli più lunghi di s + t fra quelli più lunghi di s non dipende da s: le curve per s = 0, mezzo interarrivo medio, uno e due interarrivi medi dovrebbero stare sulla stessa esponenziale. Più s è grande, meno interarrivi restano, e più la curva è rumorosa.`,
    tableTitle: 'Gli interarrivi della traiettoria contro Exp(λ)',
    cols: { quantity: 'Quantità', sample: 'Nella traiettoria', theory: 'Exp(λ)' },
    rows: { n: 'Interarrivi', mean: 'Media', sd: 'Deviazione standard', cv: 'Coefficiente di variazione', median: 'Mediana', beyond: 'Quota più lunga della media 1/λ' },
    tests: `I due test. Kolmogorov-Smirnov confronta la funzione di ripartizione empirica con quella di Exp(λ): la sua statistica D è la massima distanza verticale fra le due, e la sua legge sotto l'ipotesi è nota esattamente per ogni n (Kolmogorov, 1933; il calcolo esatto segue Durbin, 1973, come lo hanno scritto Marsaglia, Tsang e Wang nel 2003). Ljung-Box controlla l'indipendenza: somma i quadrati delle autocorrelazioni degli interarrivi fino al ritardo 10, che con l'indipendenza è circa un χ² con 10 gradi di libertà.`,
    result: (f, lambda) => `Nella traiettoria: interarrivo medio ${IT.num(f.analysis.mean, 4)} s contro 1/λ = ${IT.num(1 / lambda, 4)}; coefficiente di variazione ${IT.num(f.analysis.cv, 3)} contro 1; distanza KS D = ${IT.num(f.analysis.ks.D, 4)} con n = ${IT.int(f.analysis.n)}, p = ${IT.p(f.analysis.ks.p, f.analysis.ks.log10p)} (${verdictIt(f.analysis.ks.p)} al 5%); Ljung-Box Q = ${IT.num(f.analysis.lb.Q, 2)}, p = ${IT.p(f.analysis.lb.p, f.analysis.lb.log10p)} (${verdictIt(f.analysis.lb.p)}).`,
  },
  arrival: {
    theorem: 'Teorema. Il k-esimo tempo di arrivo T_k = X_1 + ... + X_k ha la legge Gamma di forma k e intensità λ (la legge di Erlang): densità f(t) = λ^k t^(k-1) e^(-λt)/(k - 1)!, media k/λ, varianza k/λ².',
    proofs: [
      `Prima dimostrazione, per dualità con i conteggi. Il k-esimo arrivo avviene entro t esattamente quando in (0, t] ci sono almeno k arrivi: {T_k ≤ t} = {N(t) ≥ k}. Quindi P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!. Derivando, la somma è telescopica: d/dt [e^(-λt)(λt)^j/j!] = λ e^(-λt)(λt)^(j-1)/(j-1)! - λ e^(-λt)(λt)^j/j!, e sopravvive solo l'ultimo termine, f(t) = λ e^(-λt)(λt)^(k-1)/(k-1)!.`,
      `Seconda dimostrazione, per convoluzione e induzione. T_1 = X_1 è Exp(λ), cioè Gamma(1, λ). Se T_k è Gamma(k, λ), T_(k+1) = T_k + X_(k+1) con X_(k+1) indipendente, quindi la sua densità è ∫_0^t λ^k s^(k-1) e^(-λs)/(k-1)! · λ e^(-λ(t-s)) ds = λ^(k+1) e^(-λt) t^k/k!.`,
      `Terza dimostrazione, con le funzioni generatrici dei momenti. E[e^(uX)] = λ/(λ - u) per u < λ; una somma di variabili indipendenti ha il prodotto, quindi E[e^(u T_k)] = (λ/(λ - u))^k, la generatrice di Gamma(k, λ), che determina la legge. Media e varianza si sommano: k/λ e k/λ². Per il teorema del limite centrale, per k grande T_k è vicino alla legge normale con la stessa media e la stessa varianza: la curva tratteggiata del grafico.`,
      `La legge congiunta dei primi n arrivi segue dagli interarrivi con il cambio di variabili t_i = x_1 + ... + x_i, il cui jacobiano vale 1: f(t_1, ..., t_n) = λ^n e^(-λ t_n) su 0 < t_1 < ... < t_n. Dipende solo dall'ultimo tempo: la usa la sezione 1.5.`,
    ],
    formulas: '{T_k ≤ t} = {N(t) ≥ k}   =>   P(T_k ≤ t) = 1 - Σ_(j=0)^(k-1) e^(-λt) (λt)^j / j!\nf_(T_k)(t) = λ^k t^(k-1) e^(-λt) / (k - 1)!,   E[T_k] = k/λ,   Var[T_k] = k/λ²\nE[e^(u T_k)] = (λ / (λ - u))^k',
    orderLabel: `Ordine k dell'arrivo`,
    intro: (R) => `La distribuzione empirica di T_k richiede molte traiettorie: la pagina ripete il processo R = ${IT.int(R)} volte (ciascuna seguita finché ha superato T e ha almeno ${ORDERS[ORDERS.length - 1]} arrivi) e conserva i tempi di arrivo per k = ${listOf(ORDERS.map(String), 'e')}.`,
    histTitle: (k, lambda, R) => `T_${k} in ${IT.int(R)} ripetizioni contro Gamma(${k}; ${IT.plain(lambda)}), e la legge normale con la stessa media e la stessa varianza`,
    ecdfTitle: (k, lambda) => `Funzione di ripartizione empirica di T_${k} contro quella di Gamma(${k}; ${IT.plain(lambda)})`,
    tableTitle: (R) => `Ogni ordine k: i momenti di T_k in ${IT.int(R)} ripetizioni e il test KS contro Gamma(k, λ)`,
    cols: { k: 'k', mean: 'Media', theoryMean: 'k/λ', variance: 'Varianza', theoryVariance: 'k/λ²', D: 'D del KS', p: 'p' },
    result: (o, lambda) => `T_${o.k}: media ${IT.num(o.mean, 4)} contro k/λ = ${IT.num(o.theoryMean, 4)}, varianza ${IT.num(o.variance, 4)} contro k/λ² = ${IT.num(o.theoryVariance, 4)}; distanza KS da Gamma(${o.k}; ${IT.plain(lambda)}) D = ${IT.num(o.ks.D, 4)}, p = ${IT.p(o.ks.p, o.ks.log10p)} (${verdictIt(o.ks.p)} al 5%).`,
    multiple: (orders) => {
      const rejected = orders.filter((o) => o.ks.p < SIGNIFICANCE);
      const smallest = Math.min(...orders.map((o) => o.ks.p));
      const bonferroni = Math.min(1, smallest * orders.length);
      const head = rejected.length
        ? `Al 5% ${rejected.length === 1 ? `uno dei ${orders.length} test rifiuta (k = ${rejected[0].k})` : `${rejected.length} dei ${orders.length} test rifiutano (k = ${listOf(rejected.map((o) => String(o.k)), 'e')})`}, benché ogni ipotesi sia vera per costruzione.`
        : `Al 5% nessuno dei ${orders.length} test rifiuta.`;
      return `${head} Con ${orders.length} test al 5% ci si aspettano in media ${IT.num(0.05 * orders.length, 2)} rifiuti falsi, e la probabilità di almeno uno è vicina a 1 - 0,95^${orders.length} = ${IT.pct(1 - 0.95 ** orders.length, 0)} (un po' meno qui, perché i test usano le stesse ripetizioni). Alla domanda sull'intera famiglia risponde la correzione di Bonferroni: il p-value più piccolo per il numero dei test, ${IT.p(smallest)} × ${orders.length} = ${IT.p(bonferroni)}, ${bonferroni < SIGNIFICANCE ? 'che rifiuta ancora' : 'che non rifiuta'}.`;
    },
  },
  counts: {
    theorem: 'Teorema. N(t) ~ Poisson(λt): media e varianza valgono entrambe λt, e il rapporto varianza/media, l\'indice di dispersione, vale 1.',
    proof: 'Dimostrazione dalla definizione C, con la dualità di 1.4: P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = [1 - Σ_(j<n) ...] - [1 - Σ_(j≤n) ...] = e^(-λt)(λt)^n/n!. Quindi la definizione C dà la definizione A, e le tre definizioni chiudono il cerchio.',
    uniformTheorem: 'Teorema. Dato N(T) = n, i tempi di arrivo T_1 < ... < T_n sono distribuiti come le statistiche d\'ordine di n tempi indipendenti uniformi su (0, T).',
    uniformProof: `Dimostrazione. Dalla densità congiunta di 1.4, l'evento {T_1 ∈ dt_1, ..., T_n ∈ dt_n, N(T) = n} ha densità λ^n e^(-λ t_n) · e^(-λ(T - t_n)) = λ^n e^(-λT) su 0 < t_1 < ... < t_n < T (l'ultimo fattore: nessun arrivo in (t_n, T]). Divisa per P(N(T) = n) = e^(-λT)(λT)^n/n!, dà n!/T^n sull'insieme ordinato: la densità di n uniformi ordinate. È costante, quindi il processo non mette arrivi in posti privilegiati, e il secondo modo di simulare di 1.2 è esatto.`,
    formulas: 'P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = e^(-λt) (λt)^n / n!\nf(t_1, ..., t_n | N(T) = n) = n! / T^n   su 0 < t_1 < ... < t_n < T',
    tests: `I conteggi sono provati in due modi. Il χ² di Pearson confronta le frequenze dei valori di N(T) con le probabilità di Poisson, raggruppando le code finché ogni classe ne attende almeno 5. L'indice di dispersione di Fisher, Σ (N_j - N̄)²/N̄, è circa un χ² con R - 1 gradi di libertà quando i conteggi sono di Poisson, e si legge da entrambe le parti: conteggi troppo regolari sono sospetti quanto conteggi a raffiche.`,
    countsTitle: (lambda, T, R) => `N(${IT.int(T)}) in ${IT.int(R)} ripetizioni contro Poisson(${IT.num(lambda * T, 0)})`,
    uniformTitle: (n, T) => `I ${IT.int(n)} arrivi della traiettoria divisi per T = ${IT.int(T)}, contro la legge uniforme`,
    result: (r, lambda, T) => `N(T) nelle ripetizioni: media ${IT.num(r.dispersion.mean, 3)} e varianza ${IT.num(r.dispersion.variance, 3)} contro λT = ${IT.num(lambda * T, 0)}; indice di dispersione ${IT.num(r.dispersion.ratio, 4)}, p = ${IT.p(r.dispersion.p, r.dispersion.log10p)}; χ² = ${IT.num(r.fit.X2, 2)} con ${r.fit.df} gradi di libertà, p = ${IT.p(r.fit.p, r.fit.log10p)} (${verdictIt(r.fit.p)} al 5%).`,
    uniformResult: (u) => `Gli arrivi della traiettoria, divisi per T, contro la legge uniforme: distanza KS D = ${IT.num(u.ks.D, 4)} con n = ${IT.int(u.n)}, p = ${IT.p(u.ks.p, u.ks.log10p)} (${verdictIt(u.ks.p)}).`,
  },
  tryBuild: {
    intro: [
      `La definizione B in pratica: passi di durata dt = p/λ, in ciascuno un arrivo con probabilità p, indipendentemente. Il conteggio in (0, T] è allora binomiale, Bin(n, p) con n = λT/p passi e media np = λT, e l'interarrivo è dt per un numero geometrico di passi. Al diminuire di p la binomiale diventa Poisson (il teorema limite di Poisson, 1837) e l'interarrivo geometrico diventa esponenziale: il processo dei lanci di moneta diventa il processo di Poisson.`,
      `Il cursore cambia p. Il primo grafico mostra i conteggi di molte griglie contro le probabilità di Poisson e della binomiale, il secondo gli interarrivi di una griglia contro Exp(λ) (ingrandite vicino a 0 per vedere i gradini), il terzo quanto la griglia dista dal processo per ogni p: la distanza in variazione totale fra le due leggi del conteggio, il suo limite superiore di Barbour e Hall (1984), e la massima distanza fra le funzioni di ripartizione degli interarrivi. Ogni distanza scende in proporzione a p.`,
    ],
    pLabel: (p, dt) => `Probabilità di un arrivo in un passo p = ${IT.plain(p)} (passo dt = ${IT.sig(dt, 3)} s)`,
    countsTitle: (n, p, R) => `Il conteggio di ${IT.int(R)} griglie di ${IT.int(n)} passi con p = ${IT.plain(p)}, contro Poisson e Bin(${IT.int(n)}; ${IT.plain(p)})`,
    gapsTitle: (dt) => `Gli interarrivi di una griglia (multipli di dt = ${IT.sig(dt, 3)} s) contro Exp(λ)`,
    distancesTitle: (lambdaT) => `Quanto la griglia dista dal processo, per λT = ${IT.num(lambdaT, 0)}`,
    tableTitle: 'Le distanze, p per p',
    cols: { p: 'p', n: 'Passi n', tv: 'Variazione totale', bound: 'Limite di Barbour-Hall', gap: 'Interarrivi: distanza KS' },
    formulas: 'conteggio:    Bin(n, p) con n = λT/p   →   Poisson(λT)   per p → 0\nd_TV(Bin(n, p), Poisson(np)) ≤ p (1 - e^(-np))   (Barbour e Hall, 1984)\ninterarrivo:  dt · Geom(p),  P(X > x) = (1 - p)^floor(x/dt)   →   e^(-λx)',
    readout: (g, d) => `Con p = ${IT.plain(g.p)}: ${IT.int(g.n)} passi; variazione totale fra Bin(n, p) e Poisson(λT) ${IT.sig(g.tv, 3)} (limite ${IT.sig(g.barbourHall, 3)}); massima distanza fra le funzioni di ripartizione degli interarrivi ${IT.sig(g.gap, 3)}. I ${IT.int(g.R)} conteggi hanno media ${IT.num(d.mean, 2)} e varianza ${IT.num(d.variance, 2)}, contro np(1 - p) = ${IT.num(g.mu * (1 - g.p), 2)} per la binomiale e λT = ${IT.num(g.mu, 0)} per Poisson: la varianza binomiale è più piccola del fattore 1 - p, che tende a 1.`,
  },
  superposition: {
    intro: `Due risultati fanno del processo di Poisson il modello del traffico di rete per un rilevatore di intrusioni. La sovrapposizione: il traffico benigno e un attacco, ciascuno di Poisson e indipendente dall'altro, si sommano in un processo di Poisson. Il diradamento: gli arrivi di un processo di Poisson, ciascuno tenuto con probabilità p indipendentemente, formano un processo di Poisson di intensità pλ, e quelli scartati un altro processo di Poisson, indipendente dal primo.`,
    theorems: [
      `Sovrapposizione. Se N_1 e N_2 sono processi di Poisson indipendenti di intensità λ_1 e λ_2, N_1 + N_2 è un processo di Poisson di intensità λ_1 + λ_2, e ciascuno dei suoi arrivi viene dal secondo con probabilità λ_2/(λ_1 + λ_2), indipendentemente dagli altri. Dimostrazione: gli incrementi restano indipendenti e stazionari, e una somma di conteggi di Poisson indipendenti è di Poisson con la somma delle medie (la funzione generatrice e^(λ_1 t(s - 1)) e^(λ_2 t(s - 1)) = e^((λ_1 + λ_2) t(s - 1))). Il primo arrivo è il minimo di due esponenziali indipendenti: P(X_2 < X_1) = ∫ λ_2 e^(-λ_2 x) e^(-λ_1 x) dx = λ_2/(λ_1 + λ_2), la gara fra due esponenziali.`,
      `Diradamento. Se ogni arrivo di un processo di Poisson di intensità λ è tenuto con probabilità p, indipendentemente da tutto il resto, gli arrivi tenuti e gli altri sono due processi di Poisson indipendenti di intensità pλ e (1 - p)λ. Dimostrazione: dato N(t) = n, i tenuti sono Bin(n, p), quindi P(N_A = a, N_B = b) = e^(-λt)(λt)^(a+b)/(a+b)! · C(a+b, a) p^a (1 - p)^b = [e^(-pλt)(pλt)^a/a!] · [e^(-(1-p)λt)((1-p)λt)^b/b!]: la legge congiunta si fattorizza, quindi i due conteggi sono indipendenti e di Poisson.`,
      `La parola "indipendentemente" è tutto il teorema. Un campionatore che tiene un pacchetto ogni n, come fanno alcuni esportatori di flussi, dirada in modo deterministico: i suoi interarrivi sono somme di n esponenziali, Gamma(n, λ), con coefficiente di variazione 1/√n invece di 1, e i suoi conteggi si muovono insieme agli altri. Il grafico dei conteggi lo mostra: il diradamento casuale dà una nuvola senza pendenza, quello regolare una retta.`,
    ],
    formulas: 'N_1 + N_2 ~ PP(λ_1 + λ_2),   P(primo arrivo da N_2) = λ_2/(λ_1 + λ_2)\ndiradamento con p:  N_A ~ PP(pλ),  N_B ~ PP((1 - p)λ),  N_A indipendente da N_B\nuno ogni n:         interarrivi ~ Gamma(n, λ),   cv = 1/√n',
    benignLabel: (v) => `Traffico benigno λ_1: ${IT.plain(v)} al secondo`,
    attackLabel: (v) => `Attacco λ_2: ${IT.plain(v)} al secondo`,
    pLabel: (p) => `Diradamento: tenuto con probabilità p = ${IT.plain(p)}, oppure uno ogni ${IT.int(Math.round(1 / p))}`,
    newDraw: 'Altre traiettorie',
    superTitle: (a, b) => `Il traffico benigno (${IT.plain(a)}/s), l'attacco (${IT.plain(b)}/s) e la loro somma, come conteggi`,
    mergedTitle: (rate) => `Gli interarrivi della somma contro la densità di Exp(${IT.plain(rate)})`,
    thinTitle: (p, R) => `${IT.int(R)} ripetizioni: arrivi tenuti contro arrivi scartati, a caso con p = ${IT.plain(p)} e uno ogni ${IT.int(Math.round(1 / p))}`,
    tableTitle: 'Le verifiche dei due teoremi',
    cols: { check: 'Che cosa si verifica', value: 'Misurato', theory: 'Teoria', p: 'p' },
    rows: {
      merged: 'Interarrivi della somma contro Exp(λ_1 + λ_2), distanza KS',
      rejections: (R) => `Test KS della somma che rifiutano al 5%, in ${IT.int(R)} ripetizioni`,
      share: 'Quota di attacchi fra gli arrivi della traiettoria',
      first: (R) => `Primo arrivo da un attacco, in ${IT.int(R)} ripetizioni`,
      counts: (R) => `Conteggi della somma in ${IT.int(R)} ripetizioni, χ² contro Poisson`,
      random: 'Diradamento casuale: interarrivi contro Exp(pλ), distanza KS',
      regular: 'Uno ogni n: interarrivi contro Exp(pλ), distanza KS',
      cvRandom: 'Diradamento casuale: coefficiente di variazione degli interarrivi',
      cvRegular: 'Uno ogni n: coefficiente di variazione degli interarrivi',
      corrRandom: 'Diradamento casuale: correlazione fra conteggi tenuti e scartati',
      corrRegular: 'Uno ogni n: correlazione fra conteggi tenuti e scartati',
    },
    result: (s, r, t, c) => `La traiettoria della somma ha ${IT.int(s.times.length)} arrivi, ${IT.int(s.attack.length)} dei quali di attacco (${IT.pct(s.share)} contro ${IT.pct(s.expected)}). I suoi interarrivi contro Exp(${IT.plain(s.rate)}): D = ${IT.num(s.ks.D, 4)}, p = ${IT.p(s.ks.p, s.ks.log10p)}${s.ks.p < SIGNIFICANCE ? `: questa traiettoria è una di quelle, ${art('il', IT.pct(SIGNIFICANCE, 0))} delle volte, che rifiutano un'ipotesi vera, come mostrano i ${IT.int(r.mergedRejections)} rifiuti su ${IT.int(r.R)} ripetizioni (${IT.pct(r.mergedRejections / r.R)})` : ''}. Il primo arrivo è un attacco ${art('nel', IT.pct(r.share))} delle ripetizioni, contro λ_2/(λ_1 + λ_2) = ${IT.pct(r.expected)}. Diradamento casuale con p = ${IT.plain(c.p)}: interarrivi con coefficiente di variazione ${IT.num(t.cvRandom, 3)}, p del KS = ${IT.p(t.ksRandom.p, t.ksRandom.log10p)}, conteggi correlati ${IT.num(r.random.m.r, 3)}; uno ogni ${IT.int(t.every)}: coefficiente di variazione ${IT.num(t.cvRegular, 3)} contro 1/√${IT.int(t.every)} = ${IT.num(1 / Math.sqrt(t.every), 3)}, p del KS = ${IT.p(t.ksRegular.p, t.ksRegular.log10p)}, conteggi correlati ${IT.num(r.regular.m.r, 3)}.`,
    security: `Per un rilevatore questo vuol dire due cose. L'intensità degli allarmi di una miscela è la somma delle intensità, quindi un attacco si vede come un aumento dell'intensità prima che una singola connessione sembri sbagliata; e un campione casuale del traffico conserva la struttura di Poisson su cui si basano i test, mentre un campione di un pacchetto ogni n no.`,
  },
  lab: {
    intro: [
      `Gli arrivi simulati sono di Poisson per costruzione. E quelli veri? La mia tesina ha usato un piccolo laboratorio: venti host benigni che contattano server web e uno scanner che esegue nmap con i modelli di temporizzazione -T4 (aggressivo) e -T1 (furtivo), catturati al gateway e trasformati da Zeek in registri delle connessioni. Qui gli arrivi di quei registri sono messi alla prova di 1.3.`,
      `Come è stato prodotto il traffico conta. Ogni host benigno contatta 200 server web uno dopo l'altro: apre una connessione, aspetta che riesca o che fallisca (una destinazione su cinque non esiste, e il timeout è di 1 secondo), poi fa una pausa di durata uniforme fra 10 e 50 millisecondi. nmap -T4 manda le sue sonde a raffiche parallele; -T1 aspetta ${T1_DELAY} secondi fra una sonda e la successiva. Nessuno dei tre è un processo di Poisson, e i test dovrebbero vederlo.`,
    ],
    streamLabel: 'Flusso',
    hostLabel: 'Host',
    palm: (f) => `Il traffico unito di molti host è un caso di un risultato classico (Palm, 1943; Khintchine, 1955): la sovrapposizione di molti flussi indipendenti e radi, qualunque sia la legge dei loro interarrivi, tende a un processo di Poisson. Finché tutti i ${f.hosts} host sono attivi, da ${IT.num(f.from, 2)} a ${IT.num(f.to, 2)} secondi, gli interarrivi uniti hanno coefficiente di variazione ${IT.num(f.active.cv, 3)}, vicino all'1 di Poisson, contro valori fra ${IT.num(f.cvMin, 2)} e ${IT.num(f.cvMax, 2)} per un singolo host. Sull'intera cattura vale ${IT.num(f.merged.cv, 2)}, perché gli host finiscono uno dopo l'altro fino a ${IT.num(f.end, 2)} secondi e l'intensità cala con loro: un processo la cui intensità cambia nel tempo non è un processo di Poisson, anche quando ogni suo tratto è vicino a esserlo. Anche finché sono tutti attivi l'intensità non è del tutto costante: circa ${IT.int(f.rateStart)} connessioni al secondo nei primi due secondi, quando i ${f.hosts} host partono insieme, e ${IT.int(f.rateRest)} dopo. Con ${IT.int(f.active.n)} interarrivi, i test vedono differenze così piccole.`,
    estimated: `Una cautela. L'intensità dei dati veri non è nota: la si stima come 1/media, e il test KS con un parametro stimato dagli stessi dati è troppo indulgente se letto con la legge di Kolmogorov (la sua statistica viene più piccola). Il p-value giusto è quello di Lilliefors (1969): la legge di D con l'intensità stimata, che non dipende dall'intensità, ottenuta qui simulando ${IT.int(LILLIEFORS_B)} campioni esponenziali della stessa numerosità. Con ${IT.int(LILLIEFORS_B)} campioni il p-value più piccolo che può dare è ${IT.p(1 / (LILLIEFORS_B + 1))}.`,
    histTitle: (name) => `${name}: gli interarrivi contro l'esponenziale con la stessa media, fino al 99° percentile`,
    qqTitle: (name) => `${name}: grafico quantile-quantile contro l'esponenziale stimata, fino al 99° percentile`,
    rateTitle: (name) => `${name}: arrivi al secondo in 40 finestre, contro l'intensità media`,
    tableTitle: `Ogni flusso contro il modello esponenziale`,
    cols: { stream: 'Flusso', n: 'n', mean: 'Media (s)', cv: 'CV', short: '< media/10', D: 'D', p: 'p, λ nota', lilliefors: 'p, Lilliefors', lb: 'p, Ljung-Box' },
    tableNote: (expected) => `n: gli interarrivi; media: l'interarrivo medio; CV: il coefficiente di variazione (1 per Poisson); < media/10: la quota di interarrivi più brevi di un decimo della media (${IT.pct(expected)} per un'esponenziale); D: la distanza KS dall'esponenziale con la stessa media; p con λ nota: il p-value della legge di Kolmogorov, troppo indulgente qui; p di Lilliefors: quello giusto, con λ stimata; p di Ljung-Box: l'autocorrelazione fino al ritardo 10.`,
    result: (row, l, name) => `${name}: ${IT.int(row.n)} interarrivi con media ${IT.sig(row.mean, 4)} s; coefficiente di variazione ${IT.num(row.cv, 3)} contro 1 per Poisson; interarrivi più brevi di un decimo della media ${IT.pct(row.shortShare)} contro ${IT.pct(row.shortExpected)}; distanza KS dall'esponenziale stimata ${IT.num(row.ks.D, 4)}${l ? `, p di Lilliefors = ${IT.p(l.p)} (${l.above} dei ${IT.int(l.B)} campioni simulati sono arrivati altrettanto lontano)` : ''}; p di Ljung-Box = ${IT.p(row.lb.p, row.lb.log10p)}.`,
    reading: (f) => `Ogni flusso rifiuta il modello esponenziale, ciascuno per una ragione che si vede. Gli host benigni hanno coefficienti di variazione fra ${IT.num(f.cvMin, 2)} e ${IT.num(f.cvMax, 2)}. La maggior parte dei loro interarrivi è la pausa di 10-50 millisecondi più una connessione breve; fra ${f.longMin} e ${f.longMax} per host durano circa un secondo (i contatti a un indirizzo inesistente che hanno aspettato il timeout: gli altri falliscono subito, perché il gateway risponde che l'indirizzo è irraggiungibile); nessuno è più breve di ${IT.num(1000 * f.minGap, 1)} millisecondi. Quindi gli interarrivi brevi sono troppo pochi (sotto un decimo della media: fra ${art('il', IT.pct(f.shortMin))} e ${art('il', IT.pct(f.shortMax))}, contro ${art('il', IT.pct(f.shortExpected))} di un'esponenziale) e quelli lunghi troppi. Lo scanner è l'opposto nei suoi due modi. Con -T4 manda le sonde a raffiche: ${art('il', IT.pct(f.t4.shortShare))} dei suoi interarrivi è sotto un decimo della media, e il coefficiente di variazione è ${IT.num(f.t4.cv, 2)}. Con -T1 segue un orologio: dei suoi ${f.t1n} interarrivi, ${f.t1multiples[0]} sono di ${T1_DELAY} secondi, ${f.t1multiples[1]} di ${2 * T1_DELAY} e ${f.t1multiples[2]} di ${3 * T1_DELAY}, a meno di 50 millisecondi, e ${f.t1near0} sono più brevi di un millisecondo (sonde mandate insieme); il suo coefficiente di variazione è ${IT.num(f.t1.cv, 2)}, sotto l'1 di un processo di Poisson.`,
    security: `Ecco perché un test degli interarrivi è un rilevatore. Uno scanner che si nasconde dietro un'intensità bassa, come fa -T1, si tradisce con il suo orologio: i suoi interarrivi sono multipli del suo ritardo, e il test degli interarrivi rifiuta il modello esponenziale con poche decine di essi, benché una connessione ogni ${T1_DELAY} secondi stia sotto qualunque soglia sull'intensità. Il traffico a raffiche, all'opposto, è quello che il classico studio di Paxson e Floyd (1995) ha trovato nelle reti geografiche: gli arrivi delle sessioni degli utenti sono vicini a Poisson, le connessioni e i pacchetti al loro interno no.`,
    citation: `Dati: ${LAB.thesis}. La tesina, il suo PDF e il suo zip sono all'indirizzo ${LAB.url}; i registri sono i file di Zeek data/lab/benign/conn.log, data/lab/nmap-T4/conn.log e data/lab/nmap-T1/conn.log dello zip, letti nella pagina con le loro impronte SHA-256.`,
    thesisLink: 'La tesina (PDF, zip e codice)',
    zipLink: 'Lo zip della tesina',
    files: (f) => Object.values(f).map((v) => `${v.path}: ${IT.int(v.connections)} connessioni, SHA-256 ${v.sha256.slice(0, 16)}...`),
    pending: 'Si stanno simulando i p-value di Lilliefors...',
  },
  cauchy: {
    intro: `La parte 1.B chiede di dimostrare la disuguaglianza di Cauchy-Schwarz, che serve alla normalizzazione di r, e se si vuole la sua generalizzazione, la disuguaglianza di Hölder. Per vettori x, y di R^n, con il prodotto scalare x·y = x_1 y_1 + ... + x_n y_n e la norma ‖x‖ = √(x·x):`,
    theorem: `Teorema (Cauchy-Schwarz). |x·y| ≤ ‖x‖ ‖y‖, con l'uguaglianza se e solo se x e y sono linearmente dipendenti, cioè se uno dei due è un multiplo dell'altro.`,
    proofsIntro: `Tre dimostrazioni, ciascuna con un'idea che torna più avanti: un polinomio di secondo grado che non diventa mai negativo, una proiezione ortogonale, una somma di quadrati.`,
    formulas: `Dimostrazione 1 (il discriminante, l'idea di Schwarz).
Se y = 0 i due lati valgono 0. Altrimenti, per ogni t reale,
   q(t) = ‖x - t y‖² = ‖y‖² t² - 2 (x·y) t + ‖x‖² ≥ 0.
Una parabola con il coefficiente di t² positivo che non scende mai sotto
lo zero ha al più una radice reale, quindi il suo discriminante non è
positivo:
   Δ/4 = (x·y)² - ‖x‖² ‖y‖² ≤ 0,   cioè   |x·y| ≤ ‖x‖ ‖y‖.
Uguaglianza: Δ = 0, cioè q(t*) = ‖x - t* y‖² = 0 per un t*, cioè x = t* y.

Dimostrazione 2 (la proiezione). Con y ≠ 0 siano t* = x·y / ‖y‖² e
z = x - t* y. Allora z·y = x·y - t* ‖y‖² = 0: z è ortogonale a y, e
x = t* y + z. Per Pitagora
   ‖x‖² = t*² ‖y‖² + ‖z‖² = (x·y)² / ‖y‖² + ‖z‖² ≥ (x·y)² / ‖y‖²,
che è la disuguaglianza; l'uguaglianza vale quando z = 0. È lo stesso t*
che rende minima q(t): la retta dei minimi quadrati per l'origine, con y
come regressore e x come risposta, e ‖z‖² = q(t*) la sua somma dei
quadrati dei residui.

Dimostrazione 3 (l'identità di Lagrange). Sviluppando i prodotti,
   ‖x‖² ‖y‖² - (x·y)² = Σ_i Σ_j (x_i² y_j² - x_i y_i x_j y_j)
                      = ½ Σ_i Σ_j (x_i y_j - x_j y_i)²
                      = Σ_(i<j) (x_i y_j - x_j y_i)²,
una somma di quadrati, quindi non negativa. Vale 0 solo se tutti i minori
x_i y_j - x_j y_i sono nulli, cioè se x e y sono proporzionali. Per n = 2
c'è un solo termine, (x_1 y_2 - x_2 y_1)²: l'area del parallelogramma di
x e y, al quadrato.`,
    after: (f) => [
      `Le prime due dimostrazioni non guardano le coordinate: usano solo che x·y è bilineare e simmetrico e che x·x ≥ 0. Per questo la disuguaglianza vale in ogni spazio con un prodotto interno, e anche con un prodotto solo semidefinito positivo. Per le funzioni di quadrato integrabile diventa (∫ f g)² ≤ ∫ f² ∫ g², la forma di Bunyakovsky e di Schwarz; per le variabili aleatorie con momento secondo finito, con il prodotto E[XY], diventa E[XY]² ≤ E[X²] E[Y²]; applicata a X - E[X] e Y - E[Y], con il prodotto Cov(X, Y), diventa Cov(X, Y)² ≤ Var(X) Var(Y). Quest'ultima è la forma che normalizza r (1.9).`,
      `Sui dati della pagina: i logaritmi dei byte inviati e ricevuti delle ${IT.int(f.n)} connessioni di NSL-KDD, presi come due vettori x e y con ${IT.int(f.n)} coordinate, hanno x·y = ${IT.sig(f.dot, 6)} e ‖x‖ ‖y‖ = ${IT.sig(f.normX * f.normY, 6)}: il rapporto |x·y|/(‖x‖ ‖y‖) vale ${IT.num(f.cosine, 4)}. Tolte le medie, lo stesso rapporto è r = ${IT.num(f.r, 4)}. Cauchy-Schwarz limita entrambi; il primo è più grande perché due vettori con le coordinate tutte non negative formano sempre un angolo di al più 90 gradi, anche quando le due variabili sono poco legate.`,
    ],
  },
  tryVectors: {
    intro: [
      `Trascinate le punte di x e di y. Le coordinate stanno su una griglia di quarti, così ogni prodotto qui sotto è esatto. La regione colorata è il parallelogramma di x e y: la sua area al quadrato è ‖x‖² ‖y‖² - (x·y)², quanto manca all'uguaglianza. Il grafico sotto è la parabola q(t) = ‖x - t y‖² della prima dimostrazione: non scende mai sotto lo zero, e lo tocca solo quando x e y sono allineati, cioè quando il parallelogramma diventa piatto.`,
      'Da tastiera, con il disegno selezionato: le frecce spostano la punta scelta di un quarto, Pagina su e Pagina giù scelgono l\'altro vettore.',
    ],
    canvasLabel: 'Due vettori del piano da trascinare: frecce per spostare la punta scelta, Pagina su e Pagina giù per scegliere l\'altro vettore',
    names: { x: 'coordinata 1', y: 'coordinata 2' },
    handle: (id, x, y) => `${id} = (${IT.plain(x)}; ${IT.plain(y)})`,
    parabolaTitle: 'q(t) = ‖x - t y‖², la parabola della prima dimostrazione',
    readout: (f, x, y) => {
      if (f.xx === 0) return `x è il vettore nullo: x·y = 0 = ‖x‖ ‖y‖, l'uguaglianza vale (x = 0 y), e q(t) = ‖y‖² t² tocca lo zero in t = 0.`;
      const det = x[0] * y[1] - x[1] * y[0];
      const head = `x·y = ${IT.plain(f.dot)} e ‖x‖ ‖y‖ = ${IT.short(f.product, 5)}`;
      if (f.gap === 0) return `${head}: x e y sono allineati, |x·y| = ‖x‖ ‖y‖ e cos θ = ${IT.num(f.cos, 0)}. Il parallelogramma è piatto e q(t) tocca lo zero in t* = ${IT.short(f.t, 5)}: x = t* y.`;
      return `${head}: |x·y| < ‖x‖ ‖y‖, e il loro rapporto è cos θ = ${IT.num(f.cos, 4)} (θ = ${IT.num(f.angle, 1)}°). ‖x‖² ‖y‖² - (x·y)² = ${IT.plain(f.xx * f.yy)} - ${IT.plain(f.dot * f.dot)} = ${IT.plain(f.gap)} = (x_1 y_2 - x_2 y_1)² = ${det < 0 ? `(${IT.plain(det)})` : IT.plain(det)}², l'area del parallelogramma al quadrato. q(t) ha il minimo ‖z‖² = ${IT.short(f.least, 5)} in t* = ${IT.short(f.t, 5)}.`;
    },
    reset: 'Torna ai vettori di partenza',
  },
  normalization: {
    intro: `Il coefficiente di Pearson è r = S_xy/√(S_xx S_yy), con S_xy = Σ (x_i - x̄)(y_i - ȳ), S_xx = Σ (x_i - x̄)² e S_yy = Σ (y_i - ȳ)². Sono prodotti scalari dei vettori centrati u = (x_1 - x̄, ..., x_n - x̄) e v = (y_1 - ȳ, ..., y_n - ȳ): S_xy = u·v, S_xx = ‖u‖², S_yy = ‖v‖². Quindi r = u·v/(‖u‖ ‖v‖) è il coseno dell'angolo fra u e v, e Cauchy-Schwarz dice esattamente che -1 ≤ r ≤ 1. È la normalizzazione di cui parla la consegna: dividere la covarianza per il prodotto delle deviazioni standard porta il numero in [-1, 1], e i due estremi hanno un significato preciso.`,
    formulas: `r = u·v / (‖u‖ ‖v‖) = cos θ,     |r| ≤ 1     (Cauchy-Schwarz per u e v)
|r| = 1  ⟺  v = t u per un t ≠ 0  ⟺  y_i = ȳ + t (x_i - x̄) per ogni i:
           i punti stanno su una retta, crescente se r = 1,
           decrescente se r = -1
SSE = Σ (y_i - a - b x_i)² = S_yy (1 - r²) = ‖z‖²,   z = v - t* u
           (la dimostrazione 2): 1 - r² è la parte di ‖v‖² che la
           proiezione su u non spiega
Nella popolazione: Cov(X, Y)² ≤ Var(X) Var(Y), quindi |ρ| ≤ 1.`,
    triangles: `Il caso di uguaglianza è il punto: r = ±1 non vuol dire "molto correlati", vuol dire che i punti stanno esattamente su una retta. E l'identità di Lagrange dice di più: dice quanto manca all'uguaglianza, come una somma di termini con un significato geometrico.`,
    trianglesFormulas: `Lagrange sui vettori centrati:
   S_xx S_yy - S_xy²
      = Σ_(i<j) ((x_i - x̄)(y_j - ȳ) - (x_j - x̄)(y_i - ȳ))²
      = Σ_(i<j) (2 A_Gij)²,
   con A_Gij l'area del triangolo che ha per vertici il baricentro
   G = (x̄, ȳ) e i punti i e j.
Cauchy-Binet sulla matrice M = [1, x, y] di n righe:
   det(M'M) = n (S_xx S_yy - S_xy²) = Σ_(i<j<k) det(M_ijk)²
            = Σ_(i<j<k) (2 A_ijk)²,
   con A_ijk l'area del triangolo dei punti i, j, k
   (M_ijk: le righe i, j, k di M).
Quindi
   1 - r² = Σ_(i<j<k) (2 A_ijk)² / (n S_xx S_yy)
          = Σ_(i<j) (2 A_Gij)² / (S_xx S_yy):
r = ±1 esattamente quando tutti i triangoli sono piatti.`,
    anscombe: `Il quartetto di Anscombe è costruito apposta: quattro insiemi di 11 punti con la stessa r alla terza cifra e forme diverse. Le aree dei loro 165 triangoli sono diverse, ma la somma dei quadrati è quasi la stessa nei quattro insiemi, perché lo sono r, S_xx e S_yy; e l'identità di Cauchy-Binet vale cifra per cifra, verificata in aritmetica esatta sulle cifre decimali dei dati.`,
    tableTitle: 'Il quartetto di Anscombe in triangoli',
    cols: { set: 'Insieme', r: 'r', oneMinus: '1 - r²', sum: 'Σ (2A)²', denominator: 'n S_xx S_yy', ratio: 'Σ (2A)² / (n S_xx S_yy)', exact: 'Esatta' },
    exact: (a, b) => `${a ? 'sì' : 'no'}, ${b ? 'sì' : 'no'}`,
    tableNote: `Σ (2A)²: la somma dei quadrati del doppio delle aree dei 165 triangoli dei punti presi a tre a tre; esatta: le due identità (Cauchy-Binet e Lagrange con il baricentro) verificate sui numeri interi, con le cifre decimali dei dati.`,
    lawIntro: `Che cosa vuol dire un valore di r dipende da n. Se X e Y sono normali e indipendenti, r ha una legge esatta (Fisher, 1915), la stessa che sta dietro il test di r = 0:`,
    lawFormulas: `f_n(r) = (1 - r²)^((n - 4)/2) / B(1/2, (n - 2)/2),     -1 < r < 1
equivalentemente  (1 + r)/2 ~ Beta(n/2 - 1, n/2 - 1),
oppure            t = r √(n - 2) / √(1 - r²) ~ t di Student
                  con n - 2 gradi di libertà;
E[r] = 0,   Var(r) = 1/(n - 1).
Per n = 4 la densità è costante, 1/2: r è uniforme su (-1, 1).`,
    lawWhy: `Il caso n = 4 ha una ragione geometrica. Centrati, u e v stanno nel sottospazio di dimensione n - 1 ortogonale a (1, ..., 1), e se Y è normale con varianza costante, la direzione di v è uniforme sulla sfera di quel sottospazio, indipendente da u. Allora r è il coseno fra una direzione fissa e una uniforme, cioè una coordinata di un punto uniforme sulla sfera; per n = 4 la sfera è quella di R³, e per il teorema della cappelliera di Archimede (l'area di una fascia della sfera fra due piani paralleli dipende solo dalla loro distanza) quella coordinata è uniforme su (-1, 1). Con più punti la sfera ha più dimensioni e la legge si stringe intorno a 0.`,
    sizeLabel: 'Numero di coppie n',
    chartTitle: (n, R) => `r di n = ${n} coppie indipendenti, ${IT.int(R)} ripetizioni, contro la legge esatta`,
    chartNote: (R) => `Ogni ripetizione estrae n coppie di normali indipendenti dal flusso 'null-r' del generatore (prima le n x, poi le n y) e ne calcola r; il test KS confronta i ${IT.int(R)} valori con la funzione di ripartizione esatta.`,
    readout: (law) => `n = ${law.n}: la media dei ${IT.int(law.R)} valori di r è ${IT.num(law.mean, 4)} (0 in teoria), la varianza ${IT.num(law.variance, 4)} contro 1/(n - 1) = ${IT.num(law.theoryVariance, 4)}; la distanza KS dalla legge esatta è D = ${IT.num(law.ks.D, 4)}, p = ${IT.p(law.ks.p, law.ks.log10p)}.`,
    after: (p4, p30) => `La stessa legge, letta su un'altra scala, è quella della statistica t del test di indipendenza dell'Homework #8 e della 1.6. E dice che lo stesso r significa cose diverse: |r| ≥ 0,5 capita con probabilità ${IT.num(p4, 4)} con 4 coppie indipendenti, e con probabilità ${IT.num(p30, 4)} con 30.`,
  },
  tryTriangles: {
    intro: [
      `All'apertura i punti sono quelli dell'insieme I di Anscombe. Trascinateli: un clic su un posto vuoto aggiunge un punto, un doppio clic lo toglie (da ${LIMITS.points[0]} a ${EDITOR_MAX} punti). I triangoli che i punti formano a tre a tre sono disegnati così trasparenti che il colore si scurisce solo dove molti si sovrappongono; la somma dei quadrati delle loro aree, raddoppiate e divise per n S_xx S_yy, è 1 - r². Mettete i punti su una retta e i triangoli spariscono: r diventa ±1. Con "il baricentro" i triangoli sono quelli che ogni coppia di punti forma con G, e la somma si divide per S_xx S_yy.`,
      `Oltre ${TRIANGLES_EXACT_MAX} punti il disegno mostra i 2.300 triangoli più grandi e la verifica esatta si ferma; la somma resta su tutti.`,
    ],
    canvasLabel: 'I punti dei triangoli, da trascinare: frecce per spostare il punto scelto, Pagina su e Pagina giù per sceglierne un altro, + per aggiungerne uno, Canc per toglierlo',
    point: (i, x, y) => `Punto ${i + 1}: (${IT.plain(x)}; ${IT.plain(y)})`,
    modeLabel: 'Triangoli',
    modes: { triples: 'dei punti a tre a tre (Cauchy-Binet)', centroid: 'con il baricentro (Lagrange)' },
    summary: (t) => {
      if (!t) return `Servono almeno ${LIMITS.points[0]} punti.`;
      if (t.constant) return 'Una delle due coordinate ha un solo valore: r non esiste.';
      const what = t.centroid ? `I ${IT.int(t.count)} triangoli con il baricentro hanno Σ (2A)² = ${IT.sig(t.sum, 7)}; divisa per S_xx S_yy = ${IT.sig(t.denominator, 7)}` : `I ${IT.int(t.count)} triangoli hanno Σ (2A)² = ${IT.sig(t.sum, 7)}; divisa per n S_xx S_yy = ${IT.sig(t.denominator, 7)}`;
      const exact = t.exact === null ? `la verifica esatta si fa fino a ${TRIANGLES_EXACT_MAX} punti` : `in aritmetica esatta l'identità ${t.exact ? 'vale' : 'non vale'}`;
      return `n = ${IT.int(t.n)}: r = ${IT.num(t.r, 6)}, 1 - r² = ${IT.num(t.oneMinus, 6)}. ${what} dà ${IT.num(t.ratio, 6)}, lo stesso numero; il triangolo più grande ne fa da solo ${art('il', IT.pct(t.largestShare))}. ${exact[0].toUpperCase()}${exact.slice(1)}.`;
    },
    reset: 'Torna ad Anscombe I',
  },
  holder: {
    intro: `Cauchy-Schwarz misura x e y con la stessa norma, quella euclidea. Hölder li misura con due norme diverse, purché coniugate: per 1 ≤ p ≤ ∞ e q con 1/p + 1/q = 1 (q = ∞ se p = 1, e viceversa),`,
    formulas: `‖x‖_p = (|x_1|^p + ... + |x_n|^p)^(1/p),     ‖x‖_∞ = max |x_i|,
|x·y| ≤ Σ |x_i y_i| ≤ ‖x‖_p ‖y‖_q          (Rogers, 1888; Hölder, 1889).
p = q = 2 è Cauchy-Schwarz; p = 1, q = ∞ dice
|Σ x_i y_i| ≤ max |y_i| · Σ |x_i|.`,
    youngIntro: `La dimostrazione passa per una disuguaglianza fra due numeri, quella di Young:`,
    youngFormulas: `Per a, b ≥ 0 e 1 < p < ∞:   a b ≤ a^p/p + b^q/q,
uguale se e solo se a^p = b^q, cioè b = a^(p-1).
Prima dimostrazione (la concavità del logaritmo). Per a, b > 0,
   log(a^p/p + b^q/q) ≥ (1/p) log a^p + (1/q) log b^q = log(a b):
   la disuguaglianza di Jensen per il logaritmo, concavo, con i pesi 1/p
   e 1/q, uguale solo se a^p = b^q (il logaritmo è strettamente concavo).
Seconda dimostrazione (le aree). La curva s = t^(p-1) e la sua inversa
   t = s^(q-1) ((p - 1)(q - 1) = 1) separano due regioni:
   quella sotto la curva fino ad a ha area ∫_0^a t^(p-1) dt = a^p/p,
   quella alla sua sinistra fino a b ha area ∫_0^b s^(q-1) ds = b^q/q.
   Insieme coprono il rettangolo [0, a] x [0, b], di area a b, con un
   avanzo che si annulla solo se l'angolo (a, b) sta sulla curva.`,
    proofIntro: `Da Young a Hölder basta una normalizzazione, e il caso di uguaglianza dice qual è il vettore che rende vera l'uguaglianza:`,
    proofFormulas: `Se x = 0 o y = 0 non c'è nulla da dimostrare. Altrimenti si applica Young
ad a = |x_i| / ‖x‖_p e b = |y_i| / ‖y‖_q e si somma su i:
   Σ |x_i y_i| / (‖x‖_p ‖y‖_q)
      ≤ (1/p) Σ |x_i|^p / ‖x‖_p^p + (1/q) Σ |y_i|^q / ‖y‖_q^q
      = 1/p + 1/q = 1.
Uguaglianza: ogni Young è un'uguaglianza,
   |y_i|^q / ‖y‖_q^q = |x_i|^p / ‖x‖_p^p,
cioè |y_i| è proporzionale a |x_i|^(p-1); e |x·y| = Σ |x_i y_i| vuole i
segni di x_i y_i tutti uguali. Il vettore dell'uguaglianza con ‖y*‖_q = 1
è il duale di x:
   y*_i = sign(x_i) |x_i|^(p-1) / ‖x‖_p^(p-1),     x·y* = ‖x‖_p,
quindi ‖x‖_p = max { x·y : ‖y‖_q ≤ 1 }: la norma di ℓ^p è la norma
duale di quella di ℓ^q. (p = 1: y* = sign(x); p = ∞: y* = sign(x_k) e_k,
con k la coordinata più grande in valore assoluto.)`,
    consequencesIntro: `Tre conseguenze, tutte usate più avanti:`,
    consequences: `Minkowski, la disuguaglianza triangolare di ‖·‖_p (per questo è una norma):
   ‖x + y‖_p = max_(‖z‖_q ≤ 1) (x + y)·z
             ≤ max_z x·z + max_z y·z = ‖x‖_p + ‖y‖_p.
Il confronto fra le norme, per 1 ≤ p ≤ r ≤ ∞ in R^n:
   ‖x‖_r ≤ ‖x‖_p ≤ n^(1/p - 1/r) ‖x‖_r
   (la seconda è Hölder per |x|^p e 1, con l'esponente r/p).
Lyapunov, i momenti: per 0 < p < r, con le medie di potenza
   M_p = (Σ |x_i|^p / n)^(1/p),   M_p ≤ M_r,
   e per una variabile aleatoria (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r):
   Hölder con gli esponenti r/p e r/(r - p) applicato a |X|^p e a 1.
La log-convessità: log ‖x‖_(1/θ) è convessa in θ in [0, 1] (ancora
   Hölder), quindi il rapporto |x·y| / (‖x‖_p ‖y‖_q), letto in θ = 1/p,
   è log-concavo: ha un solo picco.`,
    meansText: (c) => `Le medie di potenza crescono con p, e il grafico le mostra divise per il massimo M_∞ per quattro colonne di NSL-KDD (byte e durate in logaritmo). Una colonna concentrata su pochi valori grandi parte bassa e sale tardi: la durata, nulla ${art('nel', IT.pct(c[0].zeros))} delle connessioni, ha M_1 pari ${art('al', IT.pct(c[0].ratios[8]))} del massimo; same_srv_rate, quasi sempre vicino al suo massimo 1, parte ${art('dal', IT.pct(c[3].ratios[8]))}. Nessuna curva scende: è Lyapunov.`,
    meansTitle: 'Le medie di potenza M_p / M_∞ di quattro colonne di NSL-KDD',
    meansTableTitle: 'Le medie di potenza, nei valori delle colonne',
    meansCols: { column: 'Colonna', m1: 'M_1', m2: 'M_2', m4: 'M_4', m16: 'M_16', max: 'M_∞ (massimo)', zeros: 'Zeri' },
    column: (c) => (['duration', 'src_bytes', 'dst_bytes'].includes(c) ? `log10(1 + ${c})` : c),
    ratioText: (rows, p0) => `Il grafico che segue mostra il rapporto |x·y|/(‖x‖_p ‖y‖_q) per i due vettori della 1.8 (i logaritmi dei byte inviati e ricevuti) in funzione di θ = 1/p. Sta sotto 1 per ogni p, come vuole Hölder, e ha un solo picco: in θ = 1/2 (p = q = 2) vale ${IT.num(rows[2].ratio, 4)}, il rapporto di Cauchy-Schwarz della 1.8; agli estremi, p = ∞ e p = 1, scende a ${IT.num(rows[5].ratio, 4)} e ${IT.num(rows[0].ratio, 4)}. La curva tratteggiata usa al posto di y il compagno di x per p0, y = |x|^(p0 - 1): per quella coppia Hölder con p = p0 è un'uguaglianza, e la curva tocca 1 proprio in θ = 1/p0 (all'apertura p0 = ${p0}). Trascinate la linea per cambiare p0.`,
    ratioTitle: (p0) => `Il rapporto di Hölder contro θ = 1/p, per i byte di NSL-KDD e per il compagno di p0 = ${IT.plain(p0)}`,
    tableTitle: 'Hölder e Minkowski sui byte di NSL-KDD',
    cols: { p: 'p', q: 'q', normX: '‖x‖_p', normY: '‖y‖_q', dot: '|x·y|', ratio: 'Rapporto', sum: '‖x + y‖_p', bound: '‖x‖_p + ‖y‖_p' },
    tableNote: `Una riga per ogni p: i due lati di Hölder e il loro rapporto, e i due lati di Minkowski. Il puntatore su una riga indica il suo punto nel grafico, e viceversa.`,
    security: (f) => [
      `In sicurezza la dualità di Hölder risponde a una domanda precisa. Un rivelatore lineare dà a una connessione z il punteggio s(z) = b + w·z e dà l'allarme quando s(z) > 0. Un attaccante può cambiare la sua connessione di un δ piccolo in qualche norma, ‖δ‖_p ≤ ε. Di quanto può abbassare il punteggio? Per Hölder w·δ ≥ -‖w‖_q ‖δ‖_p ≥ -ε ‖w‖_q, e il caso di uguaglianza dice qual è la mossa migliore: δ* = -ε y*, con y* il duale di w per la norma q. L'attacco riesce quindi se e solo se s(z) ≤ ε ‖w‖_q, e la distanza in norma ℓ^p della connessione dalla soglia è s(z)/‖w‖_q. Con p = ∞ (ogni coordinata cambia al più di ε) la mossa è δ* = -ε sign(w): è il "fast gradient sign method" di Goodfellow, Shlens e Szegedy (2015), esatto per un modello lineare; con p = 1 conviene spostare soltanto la coordinata con il peso più grande in valore assoluto.`,
      `Sui dati: un rivelatore lineare ai minimi quadrati sulle colonne standardizzate di NSL-KDD (byte e durate in logaritmo, l'allarme quando il valore adattato supera 1/2) riconosce ${IT.int(f.detectors.pair.detected)} attacchi su ${IT.int(f.detectors.pair.attacks)} con ${IT.int(f.detectors.pair.falseAlarms)} falsi allarmi usando due colonne, e ${IT.int(f.detectors.full.detected)} con ${IT.int(f.detectors.full.falseAlarms)} usando tutte le quattordici. Con quattordici colonne ‖w‖_1 = ${IT.num(f.full[0].normW, 3)} è molto più grande di ‖w‖_2 = ${IT.num(f.full[1].normW, 3)}: con ε = 0,5 deviazioni standard per colonna, l'attacco in norma ∞ fa passare ${art('il', IT.pct(f.full[0].half))} degli attacchi rilevati, quello in norma 2 ${art('il', IT.pct(f.full[1].half))}. È la spiegazione lineare di Goodfellow e colleghi: in molte dimensioni tanti cambiamenti piccoli, ciascuno sotto ε, si sommano lungo w.`,
      `Un limite da dire: lo spazio è quello delle caratteristiche standardizzate, non quello delle connessioni. Non ogni z è una connessione possibile (i byte non scendono sotto zero, un conteggio è intero) e un attacco vero deve restare un attacco: la disuguaglianza dà il caso peggiore per il rivelatore, non un attacco pronto da usare.`,
    ],
  },
  tryYoung: {
    intro: [
      `Lo slider sceglie p, e q = p/(p - 1), per i due disegni. A sinistra Young: trascinate l'angolo (a, b) del rettangolo. Le due aree colorate, a^p/p sotto la curva e b^q/q alla sua sinistra, lo coprono sempre; l'avanzo che esce dal rettangolo sparisce quando l'angolo tocca la curva s = t^(p-1), dove si aggancia.`,
      `A destra le sfere unitarie di ℓ^p (piena) e di ℓ^q (tratteggiata): x si muove sulla prima, y sulla seconda, e x·y non supera mai ‖x‖_p ‖y‖_q = 1. Il punto y* è il duale di x: lì vale l'uguaglianza, y vi si aggancia, e la retta y*·z = 1 tocca la palla di ℓ^p proprio in x lasciandola tutta da una parte. Con p = 2 le due sfere coincidono e y* è x stesso; con p = 1 e p = ∞ diventano un rombo e un quadrato.`,
      'Da tastiera, con un disegno selezionato: le frecce spostano il punto scelto, Pagina su e Pagina giù ne scelgono un altro.',
    ],
    pLabel: (p, q) => `p = ${p === Infinity ? '∞' : IT.plain(p)}, q = ${q === Infinity ? '∞' : IT.short(q, 4)}`,
    youngTitle: 'Young: a b ≤ a^p/p + b^q/q',
    ballsTitle: 'Le sfere unitarie di ℓ^p e di ℓ^q',
    youngLabel: "Il rettangolo di Young: trascinate l'angolo (a, b), o usate le frecce",
    ballsLabel: 'Le sfere di ℓ^p e di ℓ^q: trascinate x e y, frecce per spostare il punto scelto, Pagina su e Pagina giù per sceglierne un altro',
    corner: (a, b) => `Angolo (a; b) = (${IT.short(a, 4)}; ${IT.short(b, 4)})`,
    point: (id, v) => `${id} = (${IT.num(v[0], 3)}; ${IT.num(v[1], 3)})`,
    youngReadout: (y) => {
      if (y.p === 1) return `Con p = 1 la curva è la retta s = 1 e q = ∞: a b ≤ a finché b ≤ 1. Qui a b = ${IT.short(y.product, 4)} ≤ a = ${IT.short(y.a, 4)}, con l'uguaglianza per b = 1.`;
      if (y.p === Infinity) return `Con p = ∞ la curva è la retta t = 1 e q = 1: a b ≤ b finché a ≤ 1. Qui a b = ${IT.short(y.product, 4)} ≤ b = ${IT.short(y.b, 4)}, con l'uguaglianza per a = 1.`;
      const equal = y.gap <= 1e-12 * Math.max(1, y.bound);
      return `a = ${IT.short(y.a, 4)}, b = ${IT.short(y.b, 4)}: a b = ${IT.short(y.product, 4)} ${equal ? '=' : '<'} a^p/p + b^q/q = ${IT.short(y.left, 4)} + ${IT.short(y.right, 4)} = ${IT.short(y.bound, 4)}${equal ? ': l\'angolo sta sulla curva, b = a^(p-1), ed è l\'uguaglianza.' : `; l'avanzo è ${IT.short(y.gap, 3)}, e si annulla per b = a^(p-1) = ${IT.short(y.curve, 4)}.`}`;
    },
    ballsReadout: (b) => `x = (${IT.num(b.x[0], 3)}; ${IT.num(b.x[1], 3)}) con ‖x‖_p = 1, y = (${IT.num(b.y[0], 3)}; ${IT.num(b.y[1], 3)}) con ‖y‖_q = 1: x·y = ${IT.num(b.dot, 4)} ≤ ‖x‖_p ‖y‖_q = 1. ${b.equal ? 'y è il duale di x: x·y = 1, l\'uguaglianza.' : `Il duale di x è y* = (${IT.num(b.star[0], 3)}; ${IT.num(b.star[1], 3)}), con x·y* = 1.`}`,
  },
  tryAttack: {
    intro: [
      `Il piano mostra le connessioni di NSL-KDD su due colonne standardizzate, i byte ricevuti in logaritmo e dst_host_srv_count, le normali e gli attacchi, e la soglia del rivelatore lineare costruito su quelle due colonne: dalla parte delle connessioni con pochi byte ricevuti e poche connessioni allo stesso servizio scatta l'allarme. Trascinate la connessione dell'attaccante (il punto evidenziato), o scegliete un punto con un clic. La regione colorata intorno a lei è la palla di ℓ^p di raggio ε, la freccia è la mossa peggiore δ*, e la fascia è dove stanno gli allarmi che una mossa di quella misura cancella.`,
      `Cambiate la norma: la palla cambia forma e la freccia direzione, sempre verso il punto della palla più lontano lungo -w. Il grafico sotto conta, per ogni ε, la quota di attacchi rilevati che la mossa peggiore fa passare, con il rivelatore a due colonne (linee piene) e con quello a quattordici (tratteggiate): la linea verticale è la ε dello slider, e si trascina anche lei.`,
      'Da tastiera, con il piano selezionato: le frecce spostano la connessione.',
    ],
    canvasLabel: "Il piano dell'attacco: trascinate la connessione dell'attaccante, o usate le frecce",
    names: { x: 'log10(1 + dst_bytes), standardizzato', y: 'dst_host_srv_count, standardizzato' },
    pLabel: "Norma dell'attaccante",
    norms: { inf: 'ℓ^∞: ogni colonna di al più ε', two: 'ℓ^2: la distanza euclidea', one: 'ℓ^1: la somma dei cambiamenti' },
    epsLabel: (eps) => `ε = ${IT.num(eps, 2)} deviazioni standard`,
    handle: (z, s) => `Connessione in (${IT.num(z[0], 2)}; ${IT.num(z[1], 2)}): punteggio s = ${IT.num(s, 3)}`,
    readout: (a, share) => {
      const norm = a.q === Infinity ? '‖w‖_∞' : `‖w‖_${a.q}`;
      const head = `Connessione in (${IT.num(a.z[0], 2)}; ${IT.num(a.z[1], 2)}): punteggio s = ${IT.num(a.score, 3)}`;
      if (!a.alarm) return `${head}, sotto la soglia: nessun allarme da cancellare. Spostatela dalla parte degli allarmi.`;
      const verdict = a.evades ? `l'allarme sparisce` : `l'allarme resta`;
      return `${head}, allarme. Con ‖δ‖_${a.p === Infinity ? '∞' : a.p} ≤ ${IT.num(a.eps, 2)} la mossa peggiore abbassa s di ε ${norm} = ${IT.num(a.drop, 3)}, a ${IT.num(a.after, 3)}: ${verdict}. Serve ε ≥ s/${norm} = ${IT.num(a.distance, 3)}. Con questa ε la mossa peggiore fa passare ${art('il', IT.pct(share))} degli attacchi rilevati dal rivelatore a due colonne.`;
    },
    chartTitle: 'La quota di attacchi rilevati che la mossa peggiore fa passare, contro ε',
    tableTitle: 'Le norme dei pesi e le distanze dalla soglia',
    cols: { p: 'Norma', q: 'q', normPair: '‖w‖_q (2 colonne)', medianPair: 'ε mediana (2 colonne)', sharePair: (eps) => `Passano con ε = ${IT.num(eps, 2)} (2 colonne)`, normFull: '‖w‖_q (14 colonne)', medianFull: 'ε mediana (14 colonne)', shareFull: (eps) => `Passano con ε = ${IT.num(eps, 2)} (14 colonne)` },
    tableNote: `‖w‖_q: la norma duale dei pesi (q = 1 per p = ∞); ε mediana: la mediana di s/‖w‖_q fra gli attacchi rilevati, la misura dell'attacco che basta per metà di loro; passano: la quota degli attacchi rilevati che una mossa di misura ε porta sotto la soglia.`,
    reset: 'Torna alla connessione di partenza',
  },
  parabola: {
    intro: `L'esercizio di regressione dell'Homework #8 adattava una retta y = a + b x a un dataset (X, Y) con i minimi quadrati, e trovava che r² era sia la quota di varianza spiegata dalla retta sia il prodotto dei due coefficienti di regressione. Qui la retta diventa una parabola, y = a + b x + c x²: lo stesso funzionale con un coefficiente in più, e un coefficiente di determinazione R² che non è più il quadrato di una correlazione fra X e Y.`,
  },
  dataset: {
    intro: (q) => `Scegliete la fonte dei dati. All'apertura sono i byte inviati e ricevuti delle ${IT.int(DATA_SOURCE.records)} connessioni di NSL-KDD in logaritmo, il dataset predefinito dell'esercizio di regressione dell'Homework #8: lì la retta spiegava ${art('il', IT.pct(q.r2))} della varianza, qui la parabola ne spiega ${art('il', IT.pct(q.R2))}. Ogni scelta ricalcola la sezione 2.`,
    sourceLabel: 'Fonte',
    nLabel: (v) => `Punti: ${IT.int(v)}`,
    cLabel: (v) => `Curvatura c: ${IT.num(v, 1)}`,
    sigmaLabel: (v) => `Rumore σ: ${IT.num(v, 2)}`,
    shiftLabel: (v) => `x uniforme su [${IT.num(v - 1, 2)}; ${IT.num(v + 1, 2)}]`,
    newSample: 'Un altro campione',
    xLabel: 'X',
    yLabel: 'Y',
    classLabel: 'Connessioni',
    transformLabel: 'Scala',
    setLabel: 'Insieme',
    yoursNote: `I punti sono quelli del riquadro "Prova: la parabola da trascinare", qui sotto: modificateli lì.`,
    statsTitle: (label) => `Le statistiche di ${label}`,
    statsCols: { quantity: 'Quantità', x: 'X', y: 'Y' },
    statsRows: { n: 'Punti n', mean: 'Media', sd: 'Deviazione standard (n - 1)', min: 'Minimo', max: 'Massimo', distinct: 'Valori distinti' },
    together: (q) => (q.identifiable ? `Retta: r = ${IT.num(q.m.r, 4)}, r² = ${IT.num(q.r2, 4)}. Parabola: R² = ${IT.num(q.R2, 4)}. La parabola spiega ${IT.num(100 * q.gap, 2)} punti percentuali di varianza in più della retta.` : `Retta: r = ${IT.num(q.m.r, 4)}, r² = ${IT.num(q.r2, 4)}. x assume solo ${q.distinct} valori distinti: la parabola non è unica, e R² = r².`),
    chartTitle: (names) => `${names.y} contro ${names.x}: i punti, la retta e la parabola dei minimi quadrati`,
    weightsNote: 'I punti uguali sono disegnati una volta sola, con un cerchio tanto più grande quante più volte compaiono.',
    constant: (name) => `${name} ha un solo valore in questi dati: nessuna regressione esiste. Scegliete un'altra coppia o un'altra classe.`,
    citation: `Dati: ${DATA_SOURCE.dataset}, ${IT.int(DATA_SOURCE.records)} record. Licenza: "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below." Articolo: ${DATA_SOURCE.paper}.`,
    datasetLink: 'La pagina del dataset (UNB)',
    paperLink: `L'articolo (IEEE)`,
    galtonSource: `Dati: ${GALTON.source}. Le altezze delle donne, madri e figlie, sono moltiplicate per 1,08, come faceva Galton; le classi aperte agli estremi hanno i valori del data frame.`,
    anscombeSource: 'Dati: F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician 27(1), 1973, 17-21.',
    simulatedNote: (n, c, sigma, shift) => `Il campione simulato: ${IT.int(n)} punti con x uniforme su [${IT.num(shift - 1, 2)}; ${IT.num(shift + 1, 2)}] e y = 1 + x/2 + ${IT.num(c, 1)} x² + ${IT.num(sigma, 2)} Z, Z normale standard, seme ${DEFAULT_SEED}. Con x simmetrica attorno a 0 la retta non vede affatto c x²; spostata a destra, sui dati x² cresce quasi linearmente con x, e la retta cattura gran parte della curvatura.`,
  },
  tryParabola: {
    intro: (facts) => [
      `Un clic su un punto vuoto del grafico aggiunge un punto, un punto si trascina con il mouse o con un dito, un doppio clic lo toglie (ne restano sempre almeno ${LIMITS.points[0]}, al massimo ${EDITOR_MAX}). La retta e la parabola seguono mentre si trascina. All'apertura ci sono i punti dell'insieme II di Anscombe, che stanno su una parabola: R² = ${IT.num(facts.anscombe[1].R2, 6)} mentre r² = ${IT.num(facts.anscombe[1].r2, 4)}. Provate a rendere R² = r²: trascinate i punti finché stanno su una retta, oppure metteteli tutti su due rette verticali.`,
      'Da tastiera, con il grafico selezionato: le frecce spostano il punto scelto, Pagina su e Pagina giù ne scelgono un altro, + ne aggiunge uno al centro, Canc lo toglie.',
    ],
    canvasLabel: 'I vostri punti, da trascinare: frecce per spostare il punto scelto, Pagina su e Pagina giù per sceglierne un altro, + per aggiungerne uno, Canc per toglierlo',
    point: (i, x, y) => `Punto ${i + 1}: (${IT.plain(x)}; ${IT.plain(y)})`,
    textLabel: `Oppure scrivete o incollate i punti, uno per riga: x e y separati da una virgola, un punto e virgola, una tabulazione o uno spazio (con la virgola decimale usate il punto e virgola o lo spazio)`,
    headerLabel: 'La prima riga contiene i nomi delle colonne',
    reset: `Torna ad Anscombe II`,
    use: 'Usali come dataset della pagina',
    inUse: 'Sono il dataset della pagina',
    errors: {
      empty: 'Non ci sono punti.',
      line: (n, text) => `La riga ${n} ("${text}") non contiene due numeri.`,
      tooMany: `Al massimo ${IT.int(LIMITS.points[1])} punti.`,
      tooFew: `Servono almeno ${LIMITS.points[0]} punti.`,
      constant: 'Una delle due colonne ha un solo valore: nessuna regressione esiste.',
      editor: (n) => `Nel grafico si trascinano al massimo ${EDITOR_MAX} punti: questi (${IT.int(n)}) restano solo nel testo e nei calcoli.`,
    },
    summary: (q) => (q.identifiable ? `n = ${IT.int(q.n)}; retta y = ${IT.sig(q.line.coef[0])} ${IT.signed(q.line.coef[1])} x, r² = ${IT.num(q.r2, 6)}; parabola y = ${IT.sig(q.coef.a)} ${IT.signed(q.coef.b)} x ${IT.signed(q.coef.c)} x², R² = ${IT.num(q.R2, 6)}; R² - r² = ${IT.num(q.gap, 6)}${q.df > 0 ? `, test F di c = 0: p = ${IT.p(q.pF, q.log10pF)}` : ''}.` : `n = ${IT.int(q.n)}; retta r² = ${IT.num(q.r2, 4)}; x assume ${q.distinct} valori distinti, quindi la parabola non è unica e R² = r².`),
  },
  problem: {
    paras: [
      'Il problema dei minimi quadrati per la parabola: trovare a, b, c che rendono minima la somma dei quadrati delle distanze verticali dai punti,',
    ],
    formulas: 'F(a, b, c) = Σ (y_i - a - b x_i - c x_i²)²',
    derivatives: 'F è un polinomio di grado 2 in (a, b, c). Le sue derivate parziali si annullano nel minimo, il che dà tre equazioni lineari, le equazioni normali, scritte con le somme delle potenze di x:',
    formulasNormal: "∂F/∂a = 0:   a n      + b Σx    + c Σx²  = Σy\n∂F/∂b = 0:   a Σx     + b Σx²   + c Σx³  = Σxy\n∂F/∂c = 0:   a Σx²    + b Σx³   + c Σx⁴  = Σx²y\nin forma matriciale:  X'X β = X'y,   X = [1, x, x²],   β = (a, b, c)",
    hessian: `L'hessiana di F è 2 X'X. È definita positiva esattamente quando x assume almeno tre valori distinti: per ogni v = (v_0, v_1, v_2) ≠ 0, v'X'X v = Σ (v_0 + v_1 x_i + v_2 x_i²)², una somma di quadrati che si annulla solo se il polinomio v_0 + v_1 x + v_2 x² vale zero in ogni x_i, impossibile per un polinomio non nullo di grado al più 2 con tre radici distinte. Allora il minimo esiste, è unico ed è la soluzione delle equazioni normali. Con due valori distinti (Anscombe IV) X'X è singolare e infinite parabole si adattano altrettanto bene.`,
    square: `Il secondo modo, come l'Homework #8 completava i quadrati: poiché i residui e = y - Xβ* sono ortogonali alle colonne di X (è quello che dicono le equazioni normali), per ogni β`,
    formulasSquare: "F(β) = |y - Xβ* - X(β - β*)|² = |e|² + (β - β*)' X'X (β - β*) = F(β*) + (β - β*)' X'X (β - β*)",
    squareAfter: `e il secondo termine è positivo a meno che β = β*: β* è l'unico minimo e F(β*) = SSE è il suo valore. Gli insiemi di livello di F sono ellissoidi attorno a β*, come le ellissi dell'Homework #8 lo erano per (a, b).`,
    orthogonal: 'In una base migliore le tre equazioni si separano. Si sostituiscano 1, x, x² con i polinomi ortogonali dei dati, p_0 = 1, p_1 = x - x̄ e p_2 = x² meno la sua proiezione su p_0 e p_1, così che Σ p_j(x_i) p_k(x_i) = 0 per j ≠ k. Scrivendo la parabola come γ_0 p_0 + γ_1 p_1 + γ_2 p_2 il funzionale diventa una somma di quadrati separati, ciascun coefficiente minimizzato per conto suo: è il completamento dei quadrati dell\'Homework #8 per qualunque grado.',
    formulasOrthogonal: 'F = SSE + Σ_k |p_k|² (γ_k - α_k)²,   α_k = Σ y_i p_k(x_i) / Σ p_k(x_i)²\nα_0 = ȳ,   α_1 = Sxy / Sxx  (la pendenza della retta),   α_2 = ciò che la parabola aggiunge',
    tableTitle: (names) => `I due adattamenti di ${names.y} su ${names.x}: coefficienti, errori standard e test t`,
    cols: { model: 'Modello', term: 'Termine', estimate: 'Stima', se: 'Errore standard', t: 't', p: 'p' },
    models: { line: 'Retta', parabola: 'Parabola' },
    terms: { a: 'a (intercetta)', b: 'b (x)', c: 'c (x²)' },
    result: (q) => (q.identifiable ? `La parabola ${q.coef.c > 0 ? 'è rivolta verso l\'alto' : 'è rivolta verso il basso'}${q.vertex !== null ? `, con il vertice in x = ${IT.sig(q.vertex, 4)}` : ''}; c vale ${IT.sig(q.coef.c, 4)} ± ${IT.sig(q.parabola.se[2], 3)}, t = ${IT.num(q.tc, 2)}. I coefficienti ortogonali: α_1 = ${IT.sig(q.orthogonal.alpha[1], 5)} (la pendenza della retta, ${IT.sig(q.line.coef[1], 5)}) e α_2 = ${IT.sig(q.orthogonal.alpha[2], 5)}.` : `x assume ${q.distinct} valori distinti: X'X è singolare e la parabola non è unica.`),
  },
  two: {
    paras: [
      `L'Homework #8 disegnava due rette, Y su X e X su Y, e mostrava che r² = byx · bxy. Con le parabole i problemi sono di nuovo due: y = a + b x + c x², che minimizza le distanze verticali, e x = a' + b' y + c' y², che minimizza quelle orizzontali. Sono curve diverse e, a differenza delle rette, non sono nemmeno lo stesso tipo di curva nel piano: la prima è una parabola con l'asse verticale, la seconda con l'asse orizzontale.`,
    ],
    formulas: "y su x:  min Σ (y_i - a - b x_i - c x_i²)²    R²_(y|x) = corr(y, ŷ)²\nx su y:  min Σ (x_i - a' - b' y_i - c' y_i²)²    R²_(x|y) = corr(x, x̂)²\nrette:   r²_(y|x) = r²_(x|y) = r² = byx · bxy",
    after: `Che cosa cambia: per le rette il coefficiente di determinazione è lo stesso nelle due direzioni, r², perché r è simmetrico in X e Y. Per le parabole no: R²_(y|x) misura quanto bene una funzione di x prevede y, R²_(x|y) quanto bene una funzione di y prevede x, e una relazione può essere una buona funzione in una direzione e una cattiva nell'altra (una forma a U è una funzione di x ma non di y). L'identità della media geometrica non si trasferisce: il prodotto dei due coefficienti lineari non è nessuno dei due R².`,
    chartTitle: (names) => `Le due parabole: ${names.y} su ${names.x} e ${names.x} su ${names.y}, con le due rette`,
    tableTitle: 'Le due direzioni',
    cols: { direction: 'Direzione', line: 'r² della retta', parabola: 'R² della parabola', coef: 'Parabola' },
    rows: { yx: 'Y su X', xy: 'X su Y' },
    result: (two) => (two.yx.identifiable && two.xy.identifiable ? `Le due rette hanno lo stesso r² = ${IT.num(two.yx.r2, 4)}; le due parabole hanno R² = ${IT.num(two.yx.R2, 4)} (y su x) e ${IT.num(two.xy.R2, 4)} (x su y). Il prodotto dei coefficienti lineari delle due parabole è ${IT.num(two.yx.coef.b * two.xy.coef.b, 4)}: né r² né R².` : 'In una delle due direzioni la variabile assume meno di tre valori distinti: quella parabola non è unica.'),
  },
  determination: {
    paras: [
      `Le definizioni dell'Homework #8 si trasportano invariate. Con l'intercetta nel modello, SST = SSR + SSE: la variazione totale di y si divide nella parte che l'adattamento spiega e nella parte residua. Dimostrazione: y - ȳ = (ŷ - ȳ) + e, e Σ (ŷ_i - ȳ) e_i = 0, perché e è ortogonale a ogni colonna di X (le equazioni normali), quindi a ŷ, e alla colonna costante, quindi Σ e_i = 0. Allora R² = SSR/SST = 1 - SSE/SST, la quota della varianza spiegata dalla parabola.`,
      `La stessa ortogonalità dà una seconda lettura: Σ (y_i - ȳ)(ŷ_i - ȳ) = Σ (ŷ_i - ȳ)² = SSR, quindi il quadrato della correlazione fra y e i valori adattati è SSR²/(SST · SSR) = R². R² è il quadrato di una correlazione, ma fra y e ŷ, non fra y e x: la correlazione multipla di y con (x, x²). Geometricamente è il quadrato del coseno dell'angolo fra y centrato e la sua proiezione sul piano generato da x e x² centrati.`,
    ],
    formulas: 'SST = Σ (y_i - ȳ)²,   SSR = Σ (ŷ_i - ȳ)²,   SSE = Σ (y_i - ŷ_i)²\nSST = SSR + SSE   (richiede l\'intercetta)\nR² = SSR/SST = 1 - SSE/SST = corr(y, ŷ)²',
    differencesTitle: 'Che cosa cambia rispetto alla retta',
    differences: [
      'Non è il quadrato di corr(X, Y). Per la retta ŷ = a + b x è una funzione lineare di x, quindi corr(y, ŷ)² = corr(y, x)² = r². Per la parabola ŷ non è una funzione lineare di x, e R² = corr(y, ŷ)² differisce da r².',
      `Non è mai più piccolo. La retta è la parabola con c = 0, quindi la parabola minimizza F su un insieme più grande: SSE della parabola ≤ SSE della retta, R² ≥ r². Un modello con più coefficienti spiega sempre almeno altrettanto, anche quando il coefficiente in più è rumore: per questo la 2.6 ha bisogno del test F e di R² corretto.`,
      'Non è simmetrico in X e Y: la 2.3.',
      'Non cambia con i cambi di unità di nessuna delle due variabili (x → αx + β, y → γy + δ, α, γ ≠ 0), come r²: il piano generato da 1, x e x² non cambia.',
      'Misura l\'adattamento di una famiglia di curve, non la forza di una relazione. Y = X² su -3, ..., 3 ha r = 0 e R² = 1: una relazione perfetta che la retta non vede affatto.',
      'Senza intercetta la scomposizione non vale, e l\'R² che alcuni programmi stampano (Σ ŷ²/Σ y², non centrato) è un altro numero, non confrontabile con r².',
    ],
    chartTitle: (names) => `I residui della retta e della parabola contro ${names.x}`,
    chartNote: 'Se i residui della retta seguono una curva, la retta ha mancato una curvatura che la parabola toglie: i residui della parabola dovrebbero sembrare rumore attorno a 0.',
    tableTitle: 'La scomposizione della varianza, retta e parabola',
    cols: { part: 'Parte', line: 'Retta', parabola: 'Parabola' },
    rows: { sst: 'SST, totale', ssr: 'SSR, spiegata', sse: 'SSE, residua', R2: 'SSR/SST', oneMinus: '1 - SSE/SST', corr: 'corr(y, ŷ)²', adj: 'R² corretto' },
    result: (q, facts) => `${q.identifiable ? `Qui r² = ${IT.num(q.r2, 6)} e R² = ${IT.num(q.R2, 6)}; corr(y, ŷ)² = ${IT.num(q.fitCorr2, 6)} per la parabola.` : 'Qui la parabola non è unica, e R² = r².'} Su Y = X², x = -3, ..., 3: r² = ${IT.num(facts.square.r2, 4)}, R² = ${IT.num(facts.square.R2, 4)}.`,
  },
  equality: {
    theorem: 'Teorema. Quando x assume almeno tre valori distinti, R² della parabola è uguale a r² della retta esattamente quando il coefficiente c della parabola vale 0, cioè quando i residui della retta sono incorrelati con x². In generale',
    formulas: 'R² = r² + (1 - r²) ρ²,   ρ = corr(e, w) = la correlazione parziale di y e x² dato x\n  e = i residui di y su (1, x),   w = i residui di x² su (1, x)\nR² = r²   <=>   ρ = 0   <=>   ĉ = 0   <=>   Σ e_i x_i² = 0',
    proof: [
      `Dimostrazione. La parabola proietta y sul piano di 1, x e x², la retta su quello di 1 e x. Si scomponga il più grande nel più piccolo più la direzione w, la parte di x² ortogonale a 1 e x (il polinomio ortogonale p_2 della 2.2). La proiezione sul più grande è la proiezione sul più piccolo più la proiezione su w, quindi SSE_parabola = SSE_retta - (e · w)²/|w|², perché e è ciò che resta di y dopo la retta, e la sua parte lungo w è ciò che la parabola toglie in più.`,
      `Dividendo per SST: R² - r² = (e · w)²/(|w|² SST) = (1 - r²) (e · w)²/(|e|² |w|²) = (1 - r²) ρ², poiché |e|² = SSE_retta = (1 - r²) SST. Quindi R² - r² ≥ 0, con l'uguaglianza esattamente quando e · w = 0. E ĉ è il coefficiente di w nella proiezione, (e · w)/|w|², quindi ĉ = 0 è la stessa condizione. Poiché e è ortogonale a 1 e x, e · w = e · x² = Σ e_i x_i².`,
    ],
    casesTitle: 'Quando succede',
    cases: [
      'I punti stanno su una retta: e = 0, ρ = 0, R² = r² = 1.',
      'x assume solo due valori distinti (Anscombe IV): sui dati x² è una funzione lineare di x, w = 0, la parabola è la retta e non è nemmeno unica.',
      `I residui della retta risultano ortogonali a x²: una coincidenza del campione, o una costruzione (il pulsante del riquadro successivo toglie a y la sua parte lungo w, e R² = r² risulta esatto).`,
      `Mai per caso con dati veri: se la relazione vera è una retta più rumore, ĉ è una variabile aleatoria continua, e vale 0 con probabilità 0. R² supera r² di poco, in media (1 - r²)/(n - 2) sotto l'ipotesi nulla, e il test F della 2.6 dice se l'eccesso è più di questo.`,
      `Con x simmetrica attorno alla sua media, Σ (x_i - x̄)³ = 0: (x - x̄)² è già ortogonale a x - x̄, w è semplicemente (x - x̄)² meno la sua media, e la parabola scritta nelle potenze di x - x̄ ha esattamente la pendenza della retta. Allora R² = r² vuol dire Σ e_i (x_i - x̄)² = 0: i residui della retta non mostrano alcuna curvatura. È il caso in cui la retta è più cieca a una curvatura, perché una U simmetrica non aggiunge nulla alla pendenza.`,
      `Un'altra lettura: R² è il più grande quadrato di correlazione fra y e una qualunque combinazione b x + c x², raggiunto dalla parabola; r² è il valore per c = 0. Coincidono quando c = 0 è già il migliore.`,
    ],
    tableTitle: 'Il teorema su ogni dataset della pagina',
    cols: { dataset: 'Dataset', n: 'n', r2: 'r²', R2: 'R²', gap: 'R² - r²', partial: 'ρ', p: 'p del test F', exact: 'Esatto' },
    tableNote: (label) => `ρ: la correlazione parziale di y e x² dato x; p del test F: di c = 0 (2.6); esatto: le due identità corr(y, ŷ)² = R² e R² = r² + (1 - r²)ρ², verificate in aritmetica esatta. Il dataset scelto è ${label}.`,
    singular: "X'X singolare",
    result: (rows) => `Su ${rows.length} dataset l'identità R² = r² + (1 - r²)ρ² vale in aritmetica esatta su ${rows.filter((r) => r.decomposition).length} (gli altri: ${rows.filter((r) => r.decomposition === null).length} con X'X singolare, dove R² = r² per il secondo caso). Lo scarto R² - r² va da ${IT.sig(Math.min(...rows.map((r) => r.gap ?? 0)), 2)} a ${IT.num(Math.max(...rows.map((r) => r.gap ?? 0)), 3)}.`,
  },
  tryEquality: {
    intro: [
      `Una parabola simulata, y = 1 + x/2 + c x² + σ Z, per vedere il teorema al lavoro. Con le x simmetriche attorno a 0 e c = 0 la retta è il modello giusto e R² supera r² solo per il rumore. Allontanate c da 0: R² cresce, r² no, perché la retta non vede una curvatura simmetrica. Poi spostate le x a destra: su [${IT.plain(SHIFTS[SHIFTS.length - 1] - 1)}; ${IT.plain(SHIFTS[SHIFTS.length - 1] + 1)}] x² è quasi una funzione lineare di x, quindi la retta cattura gran parte della curvatura e r² torna vicino a R².`,
      `Il pulsante toglie a y la sua parte lungo w (il polinomio ortogonale p_2): ciò che resta ha ĉ = 0, e R² = r². Il confronto è fatto anche in aritmetica esatta: la differenza è piccola quanto l'arrotondamento dei dati lo consente, dell'ordine dell'ultima cifra.`,
    ],
    cLabel: (v) => `Curvatura c: ${IT.num(v, 1)}`,
    sigmaLabel: (v) => `Rumore σ: ${IT.num(v, 2)}`,
    shiftLabel: (v) => `x uniforme su [${IT.num(v - 1, 2)}; ${IT.num(v + 1, 2)}]`,
    nLabel: (v) => `Punti: ${IT.int(v)}`,
    flatOn: 'Restituisci la parte lungo p_2',
    flatOff: 'Togli la parte lungo p_2',
    scatterTitle: (flat) => (flat ? 'Il campione senza la sua parte lungo p_2: retta e parabola coincidono' : 'Il campione, con la retta e la parabola dei minimi quadrati'),
    curveTitle: 'R² e r² al variare della curvatura c da -2 a 2, le altre impostazioni come scelte',
    readout: (q, e) => (q.identifiable ? `r² = ${IT.num(q.r2, 6)}, R² = ${IT.num(q.R2, 6)}, R² - r² = ${IT.sig(q.gap, 3)}; correlazione parziale ρ = ${IT.num(q.partial, 4)}; ĉ = ${IT.sig(q.coef.c, 4)}, test F di c = 0: p = ${IT.p(q.pF, q.log10pF)}.${e && e.ok ? ` Aritmetica esatta: R² - r² = ${IT.sig(e.gapDouble, 3)}.` : ''}` : 'La parabola non è unica.'),
  },
  inference: {
    paras: [
      `La parabola è migliore della retta, o R² cresce solo perché c'è un coefficiente in più? I due modelli sono annidati (la retta è la parabola con c = 0), e la domanda è il test di H0: c = 0 in y = a + b x + c x² + ε con ε normale, indipendente, di varianza costante. La riduzione della somma dei quadrati dei residui, divisa per la varianza residua del modello più grande, ha la legge F di Fisher con 1 e n - 3 gradi di libertà; con un solo coefficiente è il quadrato della statistica t di ĉ.`,
      `R² corretto (Ezekiel, 1930) corregge R² per i gradi di libertà: divide SSE e SST per n - p - 1 e n - 1 invece che per n, così cresce solo quando il nuovo coefficiente riduce SSE più della sua quota. I gradi più alti continuano la stessa storia: R² non diminuisce mai con il grado, e con n valori distinti di x un polinomio di grado n - 1 passa per ogni punto, R² = 1 e nulla spiegato. Il test F di ogni grado contro il precedente, R² corretto e i criteri di Akaike e di Schwarz sono i freni.`,
    ],
    formulas: 'F = (SSE_retta - SSE_parabola) / (SSE_parabola / (n - 3))  ~  F(1, n - 3)  sotto H0: c = 0\nF = t²,  t = ĉ / SE(ĉ)\nR² corretto = 1 - (1 - R²) (n - 1)/(n - p - 1),   p = numero dei regressori (2 per la parabola)\nAIC = n ln(SSE/n) + 2(p + 1),   BIC = n ln(SSE/n) + (p + 1) ln n',
    degreesTitle: (names) => `R² e R² corretto dei polinomi di ${names.y} su ${names.x}, per grado`,
    fitTitle: (d) => `I polinomi dei minimi quadrati, dal grado 1 al grado ${d}`,
    fitNote: 'Il riproduttore scorre i gradi uno alla volta: il passo è il grado.',
    tableTitle: 'Ogni grado',
    cols: { degree: 'Grado', r2: 'R²', adj: 'R² corretto', s: 'Deviazione standard residua', F: 'F contro grado - 1', p: 'p', aic: 'AIC', bic: 'BIC' },
    result: (q, rows) => {
      const best = rows.reduce((a, r) => (Number.isFinite(r.adjR2) && r.adjR2 > a.adjR2 ? r : a), rows[0]);
      const bic = rows.reduce((a, r) => (r.bic < a.bic ? r : a), rows[0]);
      return `${q.identifiable && q.df > 0 ? `Per la parabola: F = ${IT.num(q.F, 3)} con 1 e ${IT.int(q.df)} gradi di libertà, p = ${IT.p(q.pF, q.log10pF)} (${q.pF < SIGNIFICANCE ? 'c = 0 rifiutata al 5%: la curvatura è reale' : 'c = 0 non rifiutata: la curvatura sta dentro il rumore'}); R² corretto ${IT.num(q.adjLine, 4)} per la retta e ${IT.num(q.adjParabola, 4)} per la parabola. ` : ''}Sui gradi da 1 a ${rows[rows.length - 1].degree}, R² va da ${IT.num(rows[0].r2, 4)} a ${IT.num(rows[rows.length - 1].r2, 4)}; R² corretto è massimo al grado ${best.degree}, BIC è minimo al grado ${bic.degree}.`;
    },
  },
  numerics: {
    paras: [
      `Sulla carta le equazioni normali sono la soluzione. Su un computer sono una trappola: X'X contiene somme fino a x⁴, e il suo numero di condizionamento, il rapporto fra il suo autovalore più grande e il più piccolo, è il quadrato di quello di X. L'errore relativo di una soluzione calcolata in virgola mobile può arrivare al numero di condizionamento per l'unità di arrotondamento dei double, circa 1,1 × 10^-16: si possono perdere circa log10 κ delle 16 cifre. Quando le x stanno lontane da 0 le colonne 1, x e x² sono quasi parallele, il numero di condizionamento esplode, e oltre 10^16 il limite non promette più alcuna cifra corretta.`,
      `I rimedi sono tre, e la pagina li usa tutti. Centrare e scalare x prima di costruire le colonne (u = (x - x̄)/s), il che toglie il quasi parallelismo. Non formare mai X'X: risolvere il problema dei minimi quadrati con la fattorizzazione QR di X, con le riflessioni di Householder (Golub, 1965), il cui errore dipende dal condizionamento di X, non del suo quadrato. Oppure usare i polinomi ortogonali della 2.2 (Forsythe, 1957), per i quali la matrice è diagonale. Poi controllare il risultato senza arrotondamenti: i dati sono numeri decimali, quindi frazioni di interi, e le equazioni normali si possono risolvere esattamente con interi di qualunque lunghezza.`,
    ],
    formulas: "κ(X'X) = κ(X)²,   errore relativo fino a circa κ · u,   u = 2^-53 ≈ 1,1 × 10^-16\nX = QR (Householder):  min |y - Xβ|² = min |Q'y - Rβ|²  =>  Rβ = (Q'y)_(1..3)\nesatto:  β = adj(M) v / det M,   M = X'X,  v = X'y  (interi, dopo la scala)",
    tableTitle: `Anscombe II con uno spostamento sommato a x: le cifre corrette di R² della parabola, con tre metodi`,
    cols: { offset: 'Spostamento', kappaRaw: "κ(X'X)", normal: 'Equazioni normali', rawQr: 'QR', centred: 'QR, x centrata' },
    tableNote: (exact, kappa) => `Le cifre corrette sono -log10 dell'errore relativo rispetto al valore esatto, R² = ${exact.replace('.', ',')}..., uguale per ogni spostamento; 16 vuol dire il double più vicino. Le prime due colonne usano x così com'è; con x centrata e scalata κ(X'X) vale ${IT.num(kappa, 2)} per ogni spostamento.`,
    singularValue: 'singolare',
    after: (rows, r2, maxUlps) => `Con x così com'è, le equazioni normali perdono la curvatura: con uno spostamento di ${IT.power(rows[2].offset)} R² è già ${IT.exact(rows[2].normal)} invece di ${IT.num(rows[2].exact, 12)}, con ${IT.power(rows[3].offset)} scende a ${IT.num(rows[3].normal, 6)}, l'r² della retta (${IT.num(r2, 6)}): la curvatura si è persa negli arrotondamenti. QR su x grezza resiste più a lungo, ma con ${IT.power(rows[4].offset)} la colonna x² si perde nell'arrotondamento di x e il problema sembra singolare. QR su x centrata e scalata ${maxUlps === 0 ? 'dà il double più vicino al valore esatto' : `resta entro ${IT.int(maxUlps)} unità dell'ultima cifra dal valore esatto`} per ogni spostamento: il condizionamento del problema centrato non dipende affatto dallo spostamento.`,
    exactTitle: 'Il dataset scelto, in aritmetica esatta',
    exact: (e, q, ulps) => (e.ok ? `R² = ${e.R2text.replace('.', ',')}... e r² = ${e.r2text.replace('.', ',')}... (frazioni di ${e.digits.num} cifre su ${e.digits.den}); corr(y, ŷ)² = R² esattamente: ${e.fitEqual ? 'sì' : 'no'}; R² = r² + (1 - r²)ρ² esattamente: ${e.decompositionEqual ? 'sì' : 'no'}; l'R² della pagina (QR in virgola mobile) è ${ulps === 0 ? 'il double più vicino al valore esatto' : `a ${IT.int(ulps)} unità dell'ultima cifra da esso`}.` : e.reason === 'singular' ? `X'X è singolare (det = 0): x assume meno di tre valori distinti. r² = ${e.r2text.replace('.', ',')}... esattamente, e R² = r².` : 'Una delle colonne è costante: nessuna regressione.'),
    note: `I valori esatti vengono dalle cifre decimali dei dati come il programma li contiene (8,04 è 804/100, non il numero binario più vicino), quindi sono le risposte esatte per quei dati. I logaritmi di NSL-KDD li calcola il browser, e Math.log10 può arrotondare l'ultima cifra binaria in modo diverso da un motore all'altro: su quei dati le ultime cifre esatte possono cambiare fra un browser e l'altro, mentre le verifiche, che confrontano ogni risultato con quello esatto sugli stessi dati, no.`,
  },
  checks: {
    intro: `Ogni numero della pagina è controllato contro un riferimento indipendente: il laboratorio contro una lettura in Python dei file conn.log originali; il generatore, le traiettorie, le ripetizioni, i flussi della 1.6, i campioni della 1.9 e la parabola simulata contro un porting indipendente in Python degli stessi algoritmi; le identità della 1.B contro le frazioni esatte di Python (Lagrange e Cauchy-Binet), i prodotti, le norme, le medie di potenza, il rivelatore e l'attacco contro NumPy, la legge di r contro la legge Beta di SciPy e Young contro mpmath; le leggi contro SciPy 1.17.1 e mpmath (la legge esatta di Kolmogorov anche contro la matrice di Durbin ricalcolata a 40 cifre, dove SciPy usa un'approssimazione sopra le 140 osservazioni); i test contro kstest di SciPy e le formule riscritte in NumPy; le parabole contro le equazioni normali risolte sulle frazioni esatte di Python e contro polyfit di NumPy; le equazioni normali della 2.7 contro le stesse operazioni in Python e i numeri di condizionamento contro numpy.linalg.cond.`,
    summary: (ok, total) => `${ok} verifiche superate su ${total}`,
    details: (n) => `Le ${n} verifiche, una per una`,
    cols: { check: 'Verifica', expected: 'Atteso', actual: 'Ottenuto', result: 'Esito' },
    groups: { data: 'I dati', process: 'Il processo e le sue simulazioni', laws: 'Le leggi', tests: 'I test', inequalities: 'Le disuguaglianze (1.B)', regression: 'La parabola', exact: 'Aritmetica esatta', numerics: 'I metodi di calcolo', generator: 'Il generatore' },
    ok: 'superata',
    failed: 'fallita',
  },
  tests: {
    intro: `Ogni test della pagina in una tabella, al livello 5%. L'ultima colonna dice che cosa aspettarsi: "accettare" quando l'ipotesi è vera per costruzione (un rifiuto è allora un errore di prima specie, che capita 1 volta su 20), "rifiutare" quando è falsa per costruzione, "dipende" per i dati veri o le scelte di chi legge.`,
    cols: { subject: 'Che cosa', hypothesis: 'Ipotesi nulla', statistic: 'Statistica', p: 'p-value', verdict: 'Al 5%', expected: 'Atteso' },
    verdicts: { reject: 'rifiutata', accept: 'non rifiutata' },
    expected: { accept: 'accettare', reject: 'rifiutare', depends: 'dipende' },
    rows: {
      gapsKs: { subject: 'Interarrivi della traiettoria (1.3)', hypothesis: 'X_i ~ Exp(λ)' },
      gapsLb: { subject: 'Interarrivi della traiettoria (1.3)', hypothesis: 'nessuna autocorrelazione fino al ritardo 10' },
      uniform: { subject: 'Arrivi della traiettoria dato N(T) (1.5)', hypothesis: 'T_i/T uniforme su (0, 1)' },
      order: (k) => ({ subject: `T_${k} nelle ripetizioni (1.4)`, hypothesis: `T_${k} ~ Gamma(${k}, λ)` }),
      bonferroni: (n) => ({ subject: `Tutti i ${n} ordini insieme (1.4)`, hypothesis: 'ogni T_k ~ Gamma(k, λ) (Bonferroni)' }),
      counts: { subject: 'N(T) nelle ripetizioni (1.5)', hypothesis: 'N(T) ~ Poisson(λT)' },
      dispersion: { subject: 'N(T) nelle ripetizioni (1.5)', hypothesis: 'varianza = media (indice di dispersione)' },
      merged: { subject: 'Somma di due flussi (1.6)', hypothesis: 'interarrivi ~ Exp(λ_1 + λ_2)' },
      share: { subject: 'Somma di due flussi (1.6)', hypothesis: 'ogni arrivo da un attacco con probabilità λ_2/(λ_1 + λ_2)' },
      first: { subject: 'Primi arrivi, ripetizioni (1.6)', hypothesis: 'P(il primo è un attacco) = λ_2/(λ_1 + λ_2)' },
      randomCorr: { subject: 'Diradamento casuale, ripetizioni (1.6)', hypothesis: 'conteggi tenuti e scartati incorrelati' },
      regularCorr: { subject: 'Uno ogni n, ripetizioni (1.6)', hypothesis: 'conteggi tenuti e scartati incorrelati' },
      randomThin: { subject: 'Diradamento casuale (1.6)', hypothesis: 'interarrivi tenuti ~ Exp(pλ)' },
      regularThin: { subject: 'Uno ogni n (1.6)', hypothesis: 'interarrivi tenuti ~ Exp(pλ)' },
      lab: (name) => ({ subject: `${name} (1.7)`, hypothesis: 'interarrivi esponenziali, intensità stimata (Lilliefors)' }),
      rLaw: (n) => ({ subject: `r di ${n} coppie indipendenti, ripetizioni (1.9)`, hypothesis: 'r segue la legge esatta (Fisher, 1915)' }),
      chosenF: (label) => ({ subject: `${label} (2.6)`, hypothesis: 'c = 0: la parabola non aggiunge nulla alla retta' }),
      F: (name) => ({ subject: `${name} (2.5)`, hypothesis: 'c = 0' }),
    },
    statistic: { D: 'D', Q: 'Q', X2: 'χ²', Dd: 'D', z: 'z', r: 'r', F: 'F', pmin: 'p min' },
    pending: 'Le righe del laboratorio arrivano quando sono simulati i p-value di Lilliefors.',
  },
  history: {
    intro: `La consegna incontra tre filoni di storia: la legge degli eventi rari, che è diventata il modello degli arrivi e del traffico delle reti; le disuguaglianze di Cauchy-Schwarz e di Hölder, nate per le somme e gli integrali e diventate la geometria degli spazi di funzioni; i minimi quadrati, che da una retta sono diventati qualunque polinomio.`,
    items: [
      { year: '1773', title: "Lagrange: un'identità sulle piramidi", text: `Studiando le piramidi triangolari Lagrange scrive l'identità (a² + b² + c²)(x² + y² + z²) - (ax + by + cz)² = (ay - bx)² + (bz - cy)² + (cx - az)²: la terza dimostrazione della 1.8, in tre dimensioni.` },
      { year: '1805-1809', title: 'Legendre e Gauss: i minimi quadrati', text: 'Legendre pubblica il metodo dei minimi quadrati nel 1805 per adattare le orbite delle comete; Gauss lo giustifica nel 1809 con la legge normale degli errori. Le equazioni normali sono loro.' },
      { year: '1812', title: 'Binet e Cauchy: il prodotto dei determinanti', text: `Il 30 novembre 1812 Binet e Cauchy presentano all'Institut de France, ciascuno per conto suo, il teorema sul determinante di un prodotto di matrici: la formula di Cauchy-Binet, che nella 1.9 scrive 1 - r² come una somma di aree di triangoli.` },
      { year: '1815', title: 'Gergonne: i polinomi e il loro disegno', text: `Gergonne studia i minimi quadrati con i polinomi e come scegliere i punti in cui misurare: il primo lavoro sul disegno degli esperimenti per la regressione polinomiale.` },
      { year: '1821', title: 'Cauchy: la disuguaglianza per le somme', text: `Nella Nota II del suo "Cours d'analyse" Cauchy dimostra |Σ a_i b_i| ≤ √(Σ a_i²) √(Σ b_i²) per le somme finite, con l'identità di Lagrange.` },
      { year: '1837', title: 'Poisson: la legge degli eventi rari', text: `Nelle sue "Recherches sur la probabilité des jugements" Poisson ottiene la legge che porta il suo nome come limite della binomiale con molte prove e probabilità piccola: il limite di "Prova: costruire il processo con lanci di moneta".` },
      { year: '1859', title: 'Bunyakovsky: gli integrali', text: `Bunyakovsky dimostra la forma per gli integrali, (∫ f g)² ≤ ∫ f² ∫ g², in una memoria dell'Accademia delle scienze di San Pietroburgo: in Russia e altrove la disuguaglianza porta anche il suo nome.` },
      { year: '1885-1888', title: 'Schwarz: il discriminante', text: `In un lavoro sulle superfici di area minima, scritto per i settant'anni di Weierstrass e stampato negli atti della Società delle scienze di Finlandia, Schwarz ritrova la forma per gli integrali doppi con la dimostrazione del discriminante, la prima della 1.8.` },
      { year: '1888-1889', title: 'Rogers e Hölder', text: `Rogers pubblica la disuguaglianza con gli esponenti coniugati nel 1888, nel Messenger of Mathematics; Hölder la ritrova un anno dopo nelle Göttinger Nachrichten, da una disuguaglianza per le funzioni convesse che anticipa quella di Jensen, e cita Rogers. Il nome rimasto è quello di Hölder.` },
      { year: '1896', title: 'Minkowski: la geometria dei numeri', text: `Nella "Geometrie der Zahlen" Minkowski studia i corpi convessi e le distanze che definiscono; la disuguaglianza triangolare di ‖·‖_p, che ne fa una norma, porta il suo nome.` },
      { year: '1898', title: 'Bortkiewicz: i calci dei cavalli', text: `Bortkiewicz adatta con la legge di Poisson i morti per calcio di cavallo nei corpi dell'esercito prussiano in vent'anni: la "legge dei piccoli numeri", i primi dati che la seguono.` },
      { year: '1900', title: 'Pearson: il test χ²', text: `Karl Pearson introduce il test χ² di adattamento, usato qui sui conteggi N(T).` },
      { year: '1901', title: 'Lyapunov: i momenti', text: `Nella sua dimostrazione del teorema del limite centrale Lyapunov usa la disuguaglianza fra i momenti, (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r) per p < r: le medie di potenza della 1.10.` },
      { year: '1903-1909', title: 'Lundberg ed Erlang: il processo nel tempo', text: `Lundberg modella i sinistri di un assicuratore come un processo di Poisson nel tempo (1903); Erlang, ingegnere della Compagnia telefonica di Copenaghen, le chiamate che arrivano a una centrale (1909). La legge Gamma dei tempi di arrivo con forma intera porta il suo nome.` },
      { year: '1908', title: 'Student: la legge di r indovinata', text: `In "The probable error of a correlation coefficient" Student studia r in piccoli campioni, anche estraendoli a mano da dati veri, e indovina la sua densità quando la correlazione vera è zero, proporzionale a (1 - r²)^((n - 4)/2): quella della 1.9.` },
      { year: '1910', title: 'Rutherford e Geiger: le particelle α', text: 'I conteggi delle particelle α emesse dal polonio in intervalli di 7,5 secondi seguono la legge di Poisson: la fisica trova il processo in natura.' },
      { year: '1910', title: 'Riesz: gli spazi L^p', text: `Riesz introduce gli spazi delle funzioni con |f|^p integrabile, scrive Hölder con 1/p + 1/q = 1 e mostra che i funzionali lineari continui su L^p si rappresentano con le funzioni di L^q: la dualità che nella 1.10 trova l'attacco peggiore.` },
      { year: '1912', title: 'W. H. Young: la disuguaglianza dei prodotti', text: `In una nota alla Royal Society sulle serie di Fourier William Henry Young dimostra a b ≤ ∫_0^a φ + ∫_0^b φ^(-1) per una funzione crescente φ: con φ(t) = t^(p-1) è la disuguaglianza di Young della 1.10, con le aree di "Prova: Young e le palle ℓ^p".` },
      { year: '1915', title: 'Fisher: la legge esatta di r', text: `Con un argomento geometrico nello spazio a n dimensioni Fisher ottiene la legge di r per ogni correlazione vera ρ; con ρ = 0 è quella indovinata da Student e messa alla prova nella 1.9.` },
      { year: '1921-1930', title: 'Wright ed Ezekiel: R² e la sua correzione', text: 'Sewall Wright chiama il quadrato della correlazione "coefficiente di determinazione" (1921); Ezekiel (1930) introduce la correzione per i gradi di libertà che porta il suo nome.' },
      { year: '1925-1934', title: 'Fisher e Snedecor: la legge F', text: `L'analisi della varianza di Fisher confronta le riduzioni della somma dei quadrati; Snedecor tabula la legge e la chiama F in onore di Fisher (1934). Il test di c = 0 è uno dei suoi casi più semplici.` },
      { year: '1933', title: 'Kolmogorov e Smirnov', text: `Kolmogorov trova la legge limite della massima distanza fra la funzione di ripartizione empirica e quella vera; Smirnov (1939) la estende. Durbin (1973) dà la legge esatta per ogni n, calcolata qui come l'hanno scritta Marsaglia, Tsang e Wang (2003).` },
      { year: '1943-1955', title: 'Palm e Khintchine: la sovrapposizione', text: 'Palm (1943) e Khintchine (1955) dimostrano che la sovrapposizione di molti flussi indipendenti e radi tende a un processo di Poisson: perché il traffico unito della 1.7 vi si avvicina.' },
      { year: '1957-1965', title: 'Forsythe e Golub: calcolarlo bene', text: 'Forsythe adatta polinomi con polinomi ortogonali generati da una ricorrenza (1957); Golub risolve i minimi quadrati con la QR di Householder (1965). Le equazioni normali smettono di essere il modo di calcolare.' },
      { year: '1967-1969', title: 'Lilliefors: i parametri stimati', text: 'Lilliefors mostra che il test KS con parametri stimati dai dati richiede una legge propria, e la tabula per simulazione, per la legge normale (1967) e per l\'esponenziale (1969): i p-value della 1.7.' },
      { year: '1995', title: 'Paxson e Floyd: il fallimento del modello di Poisson', text: '"Wide area traffic: the failure of Poisson modeling": gli arrivi delle sessioni degli utenti sono vicini a Poisson, le connessioni e i pacchetti al loro interno arrivano a raffiche su molte scale di tempo. Da allora un test degli interarrivi è un test della natura del traffico.' },
      { year: '2015', title: 'Goodfellow, Shlens e Szegedy: gli esempi avversari', text: `"Explaining and harnessing adversarial examples": la fragilità delle reti neurali ai piccoli cambiamenti dell'ingresso si spiega con il loro comportamento quasi lineare, e la mossa -ε sign(w), il "fast gradient sign method", è il caso p = ∞ della dualità di Hölder.` },
    ],
    after: `In sicurezza il processo di Poisson è l'ipotesi nulla di ogni rilevatore di intensità: un allarme sul numero di login falliti, una soglia sulle connessioni al secondo, un test della regolarità di uno scanner. La parabola è il primo passo oltre la retta nel modellare una relazione fra due misure del traffico: ciò che aggiunge si può provare, e il suo R² va letto per quello che è. E la dualità di Hölder misura gli attacchi: quanto un avversario con un budget ε in una norma può spostare il punteggio di un modello lineare è ε per la norma duale dei pesi, e per un modello lineare essere robusto vuol dire tenere piccola quella norma.`,
  },
  conclusion: {
    paras: (f) => [
      `Esercizio 1. Il processo di Poisson è stato simulato in tre modi che seguono le sue tre definizioni, e i loro conteggi e interarrivi non si distinguono (il χ² dei loro conteggi dà p = ${listOf(f.methods.map((m) => IT.p(m.fit.p, m.fit.log10p)), 'e')}). Nella traiettoria della pagina i ${IT.int(f.path.n)} interarrivi hanno media ${IT.num(f.path.mean, 4)} contro 1/λ = ${IT.num(1 / f.lambda, 4)} e coefficiente di variazione ${IT.num(f.path.cv, 3)}; il test KS contro Exp(λ) dà p = ${IT.p(f.path.ks.p, f.path.ks.log10p)}. I tempi di arrivo di ${IT.int(f.R)} ripetizioni seguono Gamma(k, λ) per ogni k (p di Bonferroni = ${IT.p(f.bonferroni)}), i conteggi seguono Poisson(λT) con indice di dispersione ${IT.num(f.dispersion, 3)}. Ogni legge teorica è stata dimostrata: gli interarrivi dall'indipendenza degli incrementi, i tempi di arrivo in tre modi, i conteggi per dualità, gli arrivi uniformi dalla densità congiunta.`,
      `La sovrapposizione e il diradamento mantengono il processo di Poisson, purché il diradamento sia casuale: un pacchetto ogni ${IT.int(f.every)} dà interarrivi con coefficiente di variazione ${IT.num(f.cvRegular, 3)} e conteggi correlati ${IT.num(f.corrRegular, 3)}. Gli arrivi veri del laboratorio non sono di Poisson, per ragioni che si leggono nei dati: gli host benigni per le pause e i timeout (coefficiente di variazione fino a ${IT.num(f.lab.cvMax, 2)}), lo scanner per le raffiche con -T4 (${IT.num(f.lab.t4.cv, 2)}) e per il suo orologio con -T1 (${IT.num(f.lab.t1.cv, 2)}). Uniti, i venti host si avvicinano a Poisson finché sono tutti attivi (${IT.num(f.lab.active.cv, 3)}), come prevedono Palm e Khintchine, e se ne allontanano quando finiscono uno dopo l'altro. Un test degli interarrivi distingue uno scanner furtivo da traffico casuale della stessa intensità.`,
      `Esercizio 1.B. La disuguaglianza di Cauchy-Schwarz è stata dimostrata in tre modi, con il caso di uguaglianza: il discriminante di ‖x - t y‖², la proiezione ortogonale e l'identità di Lagrange. Sui vettori centrati dice che r è il coseno di un angolo, quindi sta in [-1, 1] ed è ±1 solo per punti allineati; con l'identità di Cauchy-Binet, 1 - r² è la somma dei quadrati delle aree dei triangoli dei punti divisa per n S_xx S_yy, verificata in aritmetica esatta sui quattro insiemi di Anscombe. La legge esatta di r per coppie indipendenti, uniforme per n = 4, regge al test KS (${IT.int(f.rLaw.R)} ripetizioni, p = ${IT.p(f.rLaw.ks.p, f.rLaw.ks.log10p)}). La disuguaglianza di Hölder è stata dimostrata con quella di Young, con il vettore duale del caso di uguaglianza, Minkowski, Lyapunov e il confronto fra le norme. La dualità dà l'attacco peggiore a un rivelatore lineare${f.inequality ? `: con le quattordici colonne di NSL-KDD e ε = 0,5 deviazioni standard la mossa in norma ∞ fa passare ${art('il', IT.pct(f.inequality.full[0].half))} degli attacchi rilevati, quella in norma 2 ${art('il', IT.pct(f.inequality.full[1].half))}` : ''}.`,
      `Esercizio 2. Su ${f.label}, la retta spiega r² = ${IT.num(f.r2, 4)} della varianza, la parabola R² = ${IT.num(f.R2, 4)}${f.pF !== null ? `, e il test F di c = 0 dà p = ${IT.p(f.pF, f.log10pF)}` : ''}. R² della parabola è il quadrato di una correlazione, ma fra y e i valori adattati, non fra y e x: non è mai più piccolo di r², non è simmetrico in X e Y, ed è uguale a r² esattamente quando i residui della retta sono incorrelati con x², per l'identità R² = r² + (1 - r²)ρ², verificata in aritmetica esatta su ogni dataset della pagina. Calcolato con le equazioni normali perde le sue cifre appena x si allontana da 0; QR su x centrata le conserva tutte.`,
      `Tutte le ${f.checks} verifiche concordano con SciPy, mpmath, NumPy, le frazioni esatte di Python e un porting indipendente del generatore.`,
    ],
  },
  legends: {
    path: 'N(t), il conteggio',
    arrivals: 'arrivi',
    mean: 'λt, la media',
    gapsBars: 'interarrivi (densità)',
    expDensity: 'densità di Exp(λ)',
    ecdf: 'funzione di ripartizione empirica',
    ks: 'distanza KS D',
    quantiles: 'interarrivi contro quantili',
    diagonal: 'diagonale y = x',
    memoryShift: (f, lambda, F) => (f === 0 ? 's = 0' : `s = ${F.plain(f)}/λ = ${F.sig(f / lambda, 3)} s`),
    memoryTheory: 'e^(-λt)',
    orderBars: (k) => `T_${k} (densità)`,
    gammaDensity: (k) => `densità di Gamma(${k}, λ)`,
    normalApprox: 'legge normale, stessa media e varianza',
    countBars: 'conteggi (quota)',
    poissonPmf: 'probabilità di Poisson',
    windowBars: 'finestre (quota)',
    gridBars: 'conteggi della griglia (quota)',
    binomialPmf: 'probabilità binomiali',
    tv: 'variazione totale del conteggio',
    barbourHall: 'limite di Barbour-Hall',
    gapDistance: 'distanza KS degli interarrivi',
    benign: 'traffico benigno',
    attack: 'attacco',
    merged: 'somma',
    randomThin: 'diradamento casuale',
    regularThin: 'uno ogni n',
    labBars: 'interarrivi veri (densità)',
    labExp: 'esponenziale, stessa media',
    labRate: 'arrivi al secondo',
    labMeanRate: 'intensità media',
    points: 'punti',
    line: 'retta dei minimi quadrati',
    parabola: 'parabola dei minimi quadrati',
    centre: 'centro (x̄, ȳ)',
    parabolaYx: 'parabola y su x',
    parabolaXy: 'parabola x su y',
    lineYx: 'retta y su x',
    lineXy: 'retta x su y',
    residualsLine: 'residui della retta',
    residualsParabola: 'residui della parabola',
    zero: 'zero',
    R2: 'R² della parabola',
    r2: 'r² della retta',
    adjR2: 'R² corretto',
    polynomial: 'polinomio dei minimi quadrati',
    vectorX: 'vettore x',
    vectorY: 'vettore y',
    projection: 'proiezione t* y',
    residualZ: 'z = x - t* y, ortogonale a y',
    span: 'retta di y',
    parallelogram: 'parallelogramma di x e y',
    angle: 'angolo θ',
    qCurve: 'q(t) = ‖x - t y‖²',
    qMinimum: 'minimo ‖z‖² in t*',
    qStart: 'q(0) = ‖x‖²',
    rBars: (n) => `r di ${n} coppie (densità)`,
    rDensity: (n) => `densità esatta di r, n = ${n}`,
    rNormal: (n) => `normale N(0, 1/${n - 1})`,
    triangles: 'triangoli',
    largest: 'triangolo più grande',
    meanColumn: (c) => (['duration', 'src_bytes', 'dst_bytes'].includes(c) ? `log10(1 + ${c})` : c),
    holderPair: 'byte inviati e ricevuti (log)',
    holderPartner: 'x e il compagno |x|^(p0 - 1)',
    holderBound: 'limite 1 di Hölder',
    youngCurve: 'curva s = t^(p-1)',
    youngLeft: 'a^p/p, sotto la curva',
    youngRight: 'b^q/q, a sinistra della curva',
    youngRectangle: 'rettangolo a b',
    ballP: 'sfera unitaria di ℓ^p',
    ballQ: 'sfera unitaria di ℓ^q',
    dual: 'duale y* e retta y*·z = 1',
    normalRecords: 'connessioni normali',
    attackRecords: 'attacchi',
    boundary: 'soglia s(z) = 0',
    strip: 'allarmi cancellati da una mossa di misura ε',
    ball: 'palla di ℓ^p di raggio ε',
    move: 'mossa peggiore δ*',
    evasionPair: (p) => `p = ${p === Infinity ? '∞' : p}, 2 colonne`,
    evasionFull: (p) => `p = ${p === Infinity ? '∞' : p}, 14 colonne`,
  },
  tips: {
    arrival: (i, t, gap) => `Arrivo ${IT.int(i)} a t = ${IT.num(t, 3)} s, ${IT.num(gap, 3)} s dopo il precedente`,
    bar: (from, to, count, share) => `Da ${IT.sig(from, 3)} a ${IT.sig(to, 3)}: ${IT.int(count)} valori (${IT.pct(share)})`,
    count: (k, count, total, expected) => `N = ${IT.int(k)}: ${IT.int(count)} volte su ${IT.int(total)} (${IT.pct(total ? count / total : 0)}); atteso ${IT.pct(expected)}`,
    ecdf: (x, Fn, F) => `x = ${IT.sig(x, 4)}: empirica ${IT.num(Fn, 4)}, teorica ${IT.num(F, 4)}, differenza ${IT.num(Fn - F, 4)}`,
    qq: (i, q, x) => `Valore ${IT.int(i)}: quantile teorico ${IT.sig(q, 4)}, interarrivo ${IT.sig(x, 4)}`,
    memoryPart: (f, v) => `${f === 0 ? 's = 0' : `s = ${IT.plain(f)}/λ`}: ${IT.num(v, 3)}`,
    memory: (t, parts, theory) => `t = ${IT.sig(t, 3)} s: ${parts.join('; ')}${theory !== null ? `; e^(-λt) = ${IT.num(theory, 3)}` : ''}`,
    distances: (p, n, tv, bound, gap) => `p = ${IT.plain(p)} (${IT.int(n)} passi)${tv !== null ? `: variazione totale ${IT.sig(tv, 3)}` : ''}${bound !== null ? `, limite ${IT.sig(bound, 3)}` : ''}${gap !== null ? `, interarrivi ${IT.sig(gap, 3)}` : ''}`,
    merged: (i, t, attack) => `Arrivo ${IT.int(i)} della somma a t = ${IT.num(t, 3)} s: ${attack ? 'un attacco' : 'benigno'}`,
    thin: (random, kept, rest, w) => `${random ? 'Diradamento casuale' : 'Uno ogni n'}: ${IT.int(kept)} tenuti e ${IT.int(rest)} scartati${w > 1 ? ` (${IT.int(w)} ripetizioni)` : ''}`,
    labRate: (from, to, count, rate, mean) => `Da ${IT.sig(from, 4)} a ${IT.sig(to, 4)} s: ${IT.int(count)} arrivi, ${IT.sig(rate, 3)} al secondo contro una media di ${IT.sig(mean, 3)}`,
    centre: (x, y) => `Centro (${IT.sig(x, 5)}; ${IT.sig(y, 5)})`,
    point: (names, x, y, w, line, parabola) => `${names.x} = ${IT.sig(x, 5)}, ${names.y} = ${IT.sig(y, 5)}${w > 1 ? ` (${IT.int(w)} punti)` : ''}${line !== null ? `; retta ${IT.sig(line, 4)}` : ''}${parabola !== null ? `, parabola ${IT.sig(parabola, 4)}` : ''}`,
    residual: (line, xName, x, e, w) => `${line ? 'Retta' : 'Parabola'}: ${xName} = ${IT.sig(x, 5)}, residuo ${IT.sig(e, 4)}${w > 1 ? ` (${IT.int(w)} punti)` : ''}`,
    equalityAt: (c, R2, r2) => `c = ${IT.num(c, 1)}${R2 !== null ? `: R² = ${IT.num(R2, 4)}` : ''}${r2 !== null ? `, r² = ${IT.num(r2, 4)}` : ''}`,
    degree: (d, r2, adj) => `Grado ${d}${r2 !== null ? `: R² = ${IT.num(r2, 5)}` : ''}${adj !== null && Number.isFinite(adj) ? `, corretto ${IT.num(adj, 5)}` : ''}`,
    qStart: (xx) => `t = 0: q(0) = ‖x‖² = ${IT.sig(xx, 5)}`,
    qMinimum: (t, least) => `Minimo in t* = ${IT.sig(t, 5)}: q(t*) = ‖z‖² = ${IT.sig(least, 5)}`,
    qAt: (t, q) => `t = ${IT.sig(t, 4)}: q(t) = ${IT.sig(q, 4)}`,
    meanPart: (name, ratio) => `${name} ${IT.num(ratio, 3)}`,
    means: (p, parts) => `p = ${IT.short(p, 4)}, M_p / M_∞: ${parts.join('; ')}`,
    holderAt: (theta, p, data, partner, p0) => {
      const parts = [];
      if (data !== null) parts.push(`byte ${IT.num(data, 4)}`);
      if (partner !== null) parts.push(`compagno (p0 = ${IT.plain(p0)}) ${IT.num(partner, 4)}`);
      return `θ = ${IT.num(theta, 3)}, p = ${p === Infinity ? '∞' : IT.short(p, 4)}${parts.length ? `: ${parts.join('; ')}` : ''}`;
    },
    evasionPart: (p, full, share) => `p = ${p === Infinity ? '∞' : p}, ${full ? 14 : 2} colonne: ${IT.pct(share)}`,
    evasion: (eps, parts) => `ε = ${IT.num(eps, 2)}: ${parts.join('; ')}`,
    record: (isAttack, weight, z, score) => `${weight > 1 ? `${IT.int(weight)} ${isAttack ? 'attacchi' : 'connessioni normali'}` : isAttack ? 'Un attacco' : 'Una connessione normale'} in (${IT.num(z[0], 2)}; ${IT.num(z[1], 2)}): punteggio s = ${IT.num(score, 3)}, ${score > 0 ? 'allarme' : 'nessun allarme'}`,
  },
  download: {
    title: 'Scarica il codice',
    text: `Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese, con gli arrivi del laboratorio e i dati di NSL-KDD, Anscombe e Galton dentro: dopo aver estratto l'archivio si apre con un doppio clic su index.html, anche offline. Con node homework9.js stampa nel terminale il processo (traiettoria, interarrivi, tempi di arrivo, conteggi, il laboratorio), le disuguaglianze della 1.B (Cauchy-Schwarz sui dati, i triangoli di Anscombe, la legge di r, Hölder, l'attacco peggiore), la parabola (R², r², il test F, la verifica esatta) e le verifiche; --lambda, --T, --R, --k, --seed, --data, --file (un CSV qualsiasi), --x, --y, --class, --log, --n, --c, --sigma e --shift cambiano i parametri.`,
    contents: 'Contenuto: index.html, style.css, homework9.js (dati, calcoli, grafici e riga di comando), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework9',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: "Il processo di Poisson, simulato in tre modi, con le leggi dei suoi interarrivi e dei suoi tempi di arrivo dimostrate e provate, e arrivi veri da un laboratorio; le disuguaglianze di Cauchy-Schwarz e di Hölder, la normalizzazione di r e l'attacco peggiore a un rivelatore lineare; la regressione con una parabola, R² e quando è uguale a r².",
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', ',', 'n/a', '×');
const verdictEn = (p) => (p < SIGNIFICANCE ? 'rejected' : 'not rejected');

const en = {
  fmt: EN,
  ui: {
    index: 'Contents',
    indexTitle: 'Homework contents',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Computing...',
    language: 'Language',
    error: (message) => `The computation failed: ${message}`,
    yes: 'yes',
    no: 'no',
  },
  names: {
    sources: { simulated: 'Simulated parabola', yours: 'Your points', nslkdd: 'NSL-KDD', anscombe: 'Anscombe', galton: 'Galton' },
    classes: { normal: 'normal', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    allClasses: 'all the connections',
    transforms: { none: 'values', log: 'log10(1 + v)' },
    parent: 'mid-parent (inches)',
    child: 'child (inches)',
    residual: 'residual',
    simulatedLabel: (n, c, sigma, shift) => `${EN.int(n)} points of y = 1 + x/2 + ${EN.num(c, 1)} x² + ${EN.num(sigma, 2)} Z, x uniform on [${EN.num(shift - 1, 2)}, ${EN.num(shift + 1, 2)}]`,
    yoursLabel: 'your points',
    anscombeLabel: (k) => `set ${k} of Anscombe`,
    galtonLabel: 'Galton\'s 928 parent-child pairs',
    nslLabel: (cls, log) => `NSL-KDD, ${cls}${log ? ', in logarithms' : ''}`,
    datasets: {
      chosen: 'The dataset chosen',
      anscombe1: 'Anscombe I',
      anscombe2: 'Anscombe II',
      anscombe3: 'Anscombe III',
      anscombe4: 'Anscombe IV',
      galton: 'Galton',
      nslBytes: 'NSL-KDD, log bytes sent and received',
      nslSame: 'NSL-KDD, same_srv_rate and diff_srv_rate',
      simulatedLine: 'Simulated, c = 0 (a line)',
      simulatedCurve: 'Simulated, c = 1, x symmetric',
    },
    methods: { gaps: 'Exponential gaps', uniforms: 'Count, then uniform times', grid: `Bernoulli grid, p = ${GRID_P}` },
    streams: { benign: 'The 20 benign hosts merged', 'benign-active': 'The 20 merged, while all are active', 'nmap-T4': 'nmap -T4: the scanner', 'nmap-T1': 'nmap -T1: the scanner', host: (h) => `Benign host ${h}` },
    streamsShort: { benign: 'merged', 'benign-active': 'merged, active', 'nmap-T4': 'nmap -T4', 'nmap-T1': 'nmap -T1' },
    time: 't (seconds)',
    count: 'N(t)',
    gap: 'gap (seconds)',
    expQuantile: 'quantile of Exp(λ)',
    expQuantileFitted: 'quantile of the fitted exponential',
    sample: 'gaps, sorted',
    ecdfY: 'distribution function',
    kept: 'arrivals kept',
    rest: 'arrivals left',
    index: 'gap number',
    tk: (k) => `T_${k} (seconds)`,
    share: 'T_i / T',
  },
  sections: {
    assignment: '0. The assignment',
    poisson: '1. Exercise 1: the Poisson process and the Cauchy-Schwarz inequality',
    definition: '1.1 The process and its three definitions',
    simulation: '1.2 Simulating it, in three ways',
    tryLive: 'Try it: the live process',
    interarrival: '1.3 The interarrival times: Exp(λ)',
    arrival: '1.4 The arrival times: Gamma(k, λ)',
    counts: '1.5 The counts, and the arrivals given their number',
    tryBuild: 'Try it: building the process from coin tosses',
    superposition: '1.6 Superposition and thinning',
    lab: '1.7 Real arrivals: the laboratory of the thesis',
    cauchy: '1.8 Exercise 1.B: Cauchy-Schwarz, three proofs',
    tryVectors: 'Try it: two vectors and the parabola',
    normalization: '1.9 The normalization of r',
    tryTriangles: 'Try it: 1 - r² as triangles',
    holder: "1.10 Hölder's inequality",
    tryYoung: 'Try it: Young and the ℓ^p balls',
    tryAttack: 'Try it: the worst attack on an IDS',
    parabola: '2. Exercise 2: the parabola',
    dataset: '2.1 The dataset (X, Y)',
    tryParabola: 'Try it: the parabola to drag',
    problem: '2.2 The problem: the functional F(a, b, c)',
    two: '2.3 The two regression parabolas',
    determination: '2.4 R² for the parabola: what changes',
    equality: '2.5 When is R² equal to r²?',
    tryEquality: 'Try it: when R² = r²',
    inference: '2.6 The F test, adjusted R² and higher degrees',
    numerics: '2.7 Computing it: conditioning and exact arithmetic',
    checks: '3. Checks',
    tests: '4. Summary of the statistical tests',
    history: '5. Historical context',
    conclusion: '6. Conclusions',
  },
  assignment: {
    intro: [
      "The assignment has two exercises and a part 1.B between them. The first asks to simulate a Poisson process with rate λ, to find the empirical distributions of the arrival times and of the interarrival times, to compare them with the theoretical ones, and to prove the theoretical results. Part 1.B asks to prove the Cauchy-Schwarz inequality |x·y| ≤ ‖x‖ ‖y‖, useful for the normalization of r, and optionally its generalization, Hölder's inequality. The second asks to redo the regression exercise of Homework #8 with a parabola instead of a straight line, and to discuss the coefficient of determination R²: what changes from the linear case, and whether and when it coincides with the square of Pearson's correlation coefficient.",
      "Section 1 follows the first exercise. It defines the process in three equivalent ways (1.1) and simulates it in three ways that follow the three definitions (1.2). The interarrival times are compared with Exp(λ) and the result is proved (1.3), and the arrival times are compared with Gamma(k, λ) and proved three times (1.4). The counts N(T) and the arrivals given their number complete the picture (1.5). Two results that matter in security come next, superposition and thinning (1.6), and then a question the simulation cannot answer: are real arrivals Poisson? The connections of the laboratory of my thesis say no, and say why (1.7). Part 1.B closes the section: three proofs of Cauchy-Schwarz, with the case of equality (1.8); what follows for r, the cosine of an angle, with 1 - r² written as a sum of areas of triangles and the exact law of r for independent data (1.9); Hölder's inequality, proved through Young's, with Minkowski, Lyapunov and the duality of the norms, which says which is the worst attack on a linear detector (1.10).",
      'Section 2 follows the second exercise on the same datasets as Homework #8. It poses and solves the least squares problem for the parabola (2.2), draws the two parabolas, y on x and x on y, as Homework #8 drew the two lines (2.3), and defines R² for the parabola and lists what changes (2.4). The question of the assignment is answered with a theorem and its proof (2.5): R² = r² exactly when the residuals of the line are uncorrelated with x², with the cases where it happens. The F test, adjusted R² and higher degrees follow (2.6), and then how to compute all this without losing digits, checked in exact arithmetic (2.7). The page ends with the checks, the summary of the tests, the historical context and the conclusions.',
      'All the numbers are computed in the browser from the generator with seed 2026, and the downloadable program prints the same ones. The charts zoom (Ctrl + wheel, or a dragged rectangle; double click for the whole view), and the entries of the legends are buttons that hide the parts of the drawing.',
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As the professor wrote it, in English.',
  },
  poisson: {
    intro: 'Events that happen one at a time, at random instants, with no memory of the past and at a constant average rate: the connection attempts reaching a server, the failed logins on an account, the alarms of an intrusion detection system on a quiet day. The Poisson process is the model of these arrivals, and the reference against which an anomaly is measured.',
  },
  definition: {
    paras: [
      'A counting process N(t), t ≥ 0, counts the arrivals in (0, t]: it starts from N(0) = 0, takes whole values and never decreases. The arrival times are T_1 < T_2 < ..., the instants of the jumps, and the interarrival times (the gaps) are X_1 = T_1, X_i = T_i - T_(i-1). The Poisson process of rate λ > 0 has three classical definitions, and they are equivalent:',
    ],
    formulas: 'A. Independent and stationary increments, and N(t) ~ Poisson(λt):\n     P(N(s + t) - N(s) = n) = e^(-λt) (λt)^n / n!,   n = 0, 1, 2, ...\nB. Independent and stationary increments, and in a short interval h:\n     P(N(h) = 1) = λh + o(h),   P(N(h) ≥ 2) = o(h)\nC. The gaps X_1, X_2, ... are independent, each Exp(λ):\n     P(X_i > t) = e^(-λt),   T_n = X_1 + ... + X_n,   N(t) = max { n : T_n ≤ t }',
    after: [
      'From A to B: P(N(h) = 1) = λh e^(-λh) = λh + o(h) and P(N(h) ≥ 2) = 1 - e^(-λh)(1 + λh) = o(h). From B to A: with P_n(t) = P(N(t) = n), independent increments give P_n(t + h) = P_n(t)(1 - λh) + P_(n-1)(t) λh + o(h), so P_n\'(t) = -λ P_n(t) + λ P_(n-1)(t), with P_0(0) = 1 and P_n(0) = 0 for n ≥ 1; the solution, by induction on n, is P_n(t) = e^(-λt)(λt)^n/n!. From A to C is the theorem of 1.3, from C to A the duality of 1.4: the three definitions describe the same process.',
      'Definition B is the one a security analyst recognises: in a short interval at most one event, with probability proportional to its length, independently of the past. Definition C is the one a computer can simulate. Definition A is the one a test can check, by counting.',
    ],
  },
  simulation: {
    intro: 'Choose the rate λ, the horizon T and the number R of repetitions. Every choice recomputes sections 1.2 to 1.5; "Another path" draws a new path with the same settings.',
    lambdaLabel: (v) => `Rate λ: ${EN.plain(v)} arrivals per second`,
    horizonLabel: (v) => `Horizon T: ${EN.int(v)} seconds`,
    repetitionsLabel: (v) => `Repetitions R: ${EN.int(v)}`,
    methodLabel: 'The path drawn by',
    newPath: 'Another path',
    algorithms: [
      'First way, from definition C: draw the gaps. If U is uniform on (0, 1), X = -ln(U)/λ is Exp(λ), because P(X > t) = P(U < e^(-λt)) = e^(-λt): the inverse of the distribution function turns a uniform into any continuous law. The arrivals are the running sums of the gaps, until they pass T.',
      'Second way, from 1.5: draw first how many arrivals there are, N(T) ~ Poisson(λT), by inversion (the smallest n whose distribution function reaches U, searched from the mode), then place them uniformly on (0, T] and sort them. It needs the theorem of 1.5: given N(T) = n, the arrival times are distributed as n sorted uniform times.',
      'Third way, from definition B: cut the time into steps of length dt = p/λ, and in every step toss a coin that gives an arrival with probability p. With p small the process is close to the Poisson one; "Try it: building the process" measures how close. The steps without an arrival need not be tossed one by one: their number before the next arrival is geometric, and one uniform gives it.',
    ],
    formulas: 'gaps:      X = -ln(U)/λ,   T_i = T_(i-1) + X_i\ncount:     N = min { n : P(Poisson(λT) ≤ n) ≥ U },   then T_(i) = T · U_(i), sorted\ngrid:      steps of dt = p/λ;  G = ceil(ln U / ln(1 - p)) steps to the next arrival',
    pathTitle: (lambda, T, method) => `A path of the process: λ = ${EN.plain(lambda)}, T = ${EN.int(T)} s, by ${method.toLowerCase()}`,
    pathNote: 'The player goes through the arrivals one at a time: each step of the staircase is an arrival, each run of the staircase a gap.',
    readout: (f, lambda, T) => `${EN.int(f.arrivals.length)} arrivals in ${EN.int(T)} seconds, against λT = ${EN.num(lambda * T, 0)} expected (standard deviation √(λT) = ${EN.num(Math.sqrt(lambda * T), 1)}); mean gap ${EN.num(f.analysis.mean, 4)} s against 1/λ = ${EN.num(1 / lambda, 4)} s.`,
    methodsTitle: (R) => `The three ways compared, ${EN.int(R)} repetitions each`,
    cols: { method: 'Way', mean: 'Mean N(T)', variance: 'Variance', ratio: 'Var/mean', fit: 'χ² p', dispersion: 'Dispersion p', ks: 'KS p' },
    short: { gaps: 'Gaps', uniforms: 'Count', grid: 'Grid' },
    tableNote: 'The columns: mean and variance of the R counts N(T); p of the χ² test of the counts against Poisson(λT) and of their index of dispersion; p of the KS test of the gaps of one path against Exp(λ). "Count" is the second way (first N(T), then uniform times), "Grid" the third.',
    methodsResult: (rows, lambda, T) => `The three ways give counts with mean and variance both close to λT = ${EN.num(lambda * T, 0)} (variance/mean ${listOf(rows.map((r) => EN.num(r.ratio, 3)), 'and')}), counts that the χ² test does not tell from Poisson(λT) (p = ${listOf(rows.map((r) => EN.p(r.fit.p, r.fit.log10p)), 'and')}) and gaps that the KS test does not tell from Exp(λ). The grid is an approximation, but with p = ${GRID_P} it is already invisible at these sample sizes: the next box shows where it becomes visible.`,
    running: (done, total) => `Repetitions: ${EN.int(done)} of ${EN.int(total)}...`,
    tooFew: (n) => `This path has only ${EN.int(n)} arrivals: too few for the comparisons of 1.3. Draw another path or choose a larger λ or T.`,
  },
  tryLive: {
    intro: [
      'A Poisson process that runs while you watch: the clock advances (one simulated second per second, or faster) and every arrival is drawn as it happens. Below, the gaps collected so far against the density of Exp(λ), and the counts of the windows of one second already closed against Poisson(λ). At first the histograms are rough; after a minute or two they settle on the curves, which is the law of large numbers at work on the empirical distributions.',
    ],
    lambdaLabel: (v) => `Rate λ: ${EN.plain(v)} per second`,
    speedLabel: 'Speed of the clock',
    play: 'Start',
    pause: 'Pause',
    restart: 'Start again',
    pathTitle: (lambda) => `The process as it runs, λ = ${EN.plain(lambda)} per second`,
    gapsTitle: (lambda) => `The gaps so far against the density of Exp(${EN.plain(lambda)})`,
    countsTitle: (lambda) => `Arrivals per window of ${EN.int(LIVE_WINDOW)} s against Poisson(${EN.plain(lambda * LIVE_WINDOW)})`,
    stopped: (n) => `The process stopped after ${EN.int(n)} arrivals: "Start again" runs it again from zero.`,
    readout: (live, charts) => `Clock: ${EN.num(live.clock, 1)} s; ${EN.int(live.arrivals.length)} arrivals (λt = ${EN.num(live.lambda * live.clock, 1)}); ${charts.windows.length === 1 ? '1 window closed' : `${EN.int(charts.windows.length)} windows closed`}${charts.ks ? `; KS distance of the gaps from Exp(λ) ${EN.num(charts.ks.D, 3)}, p = ${EN.p(charts.ks.p, charts.ks.log10p)}` : ''}.`,
  },
  interarrival: {
    theorem: 'Theorem. In a Poisson process of rate λ (definition A) the gaps X_1, X_2, ... are independent and each has the exponential law of rate λ: P(X_i > t) = e^(-λt), density λ e^(-λt), mean 1/λ, variance 1/λ².',
    proof: [
      'Proof. The first gap is longer than t exactly when (0, t] has no arrival: P(X_1 > t) = P(N(t) = 0) = e^(-λt). For the second, condition on the first arrival: given X_1 = s, X_2 > t means no arrival in (s, s + t]. That increment is independent of what happened in (0, s] (independent increments) and has the law of N(t) (stationary increments), so P(X_2 > t | X_1 = s) = P(N(t) = 0) = e^(-λt), whatever s is. Hence X_2 is independent of X_1 and Exp(λ). The same argument, conditioning on T_(n-1) = s, gives every X_n. (The conditioning on a continuous X_1 = s is made rigorous by the strong Markov property of the process at the stopping times T_n.)',
      'The exponential law is the only continuous law without memory: P(X > s + t | X > s) = P(X > t) for all s, t ≥ 0. Indeed with g(t) = P(X > t) the condition is g(s + t) = g(s) g(t); g is monotone, so the only solutions are g(t) = e^(-λt) (Cauchy\'s functional equation). A process whose gaps had memory would not have independent increments: the lack of memory of the gaps is the independence of the increments, seen from the arrivals.',
    ],
    formulas: 'P(X_1 > t) = P(N(t) = 0) = e^(-λt)\nP(X_n > t | T_(n-1) = s) = P(N(s + t) - N(s) = 0) = e^(-λt)\nE[X] = 1/λ,   Var[X] = 1/λ²,   median = ln 2/λ,   P(X > s + t | X > s) = e^(-λt)',
    histTitle: (lambda) => `The gaps of the path against the density of Exp(${EN.plain(lambda)})`,
    ecdfTitle: (lambda) => `Empirical distribution function of the gaps against that of Exp(${EN.plain(lambda)}), with the KS distance`,
    qqTitle: (lambda) => `Quantile plot: the gaps, sorted, against the quantiles of Exp(${EN.plain(lambda)})`,
    memoryTitle: (lambda) => `The lack of memory: among the gaps longer than s, the share longer than s + t, against e^(-${EN.plain(lambda)} t)`,
    memoryText: 'If the gaps have no memory, the share of those longer than s + t among those longer than s does not depend on s: the curves for s = 0, half the mean gap, one and two mean gaps should lie on the same exponential. The larger s, the fewer gaps are left, and the noisier the curve.',
    tableTitle: 'The gaps of the path against Exp(λ)',
    cols: { quantity: 'Quantity', sample: 'In the path', theory: 'Exp(λ)' },
    rows: { n: 'Gaps', mean: 'Mean', sd: 'Standard deviation', cv: 'Coefficient of variation', median: 'Median', beyond: 'Share longer than the mean 1/λ' },
    tests: 'The two tests. Kolmogorov-Smirnov compares the empirical distribution function with that of Exp(λ): its statistic D is the largest vertical distance between the two, and its law under the hypothesis is known exactly for every n (Kolmogorov, 1933; the exact computation follows Durbin, 1973, as Marsaglia, Tsang and Wang wrote it in 2003). Ljung-Box checks the independence: it adds up the squared autocorrelations of the gaps up to lag 10, which under independence is about χ² with 10 degrees of freedom.',
    result: (f, lambda) => `In the path: mean gap ${EN.num(f.analysis.mean, 4)} s against 1/λ = ${EN.num(1 / lambda, 4)}; coefficient of variation ${EN.num(f.analysis.cv, 3)} against 1; KS distance D = ${EN.num(f.analysis.ks.D, 4)} with n = ${EN.int(f.analysis.n)}, p = ${EN.p(f.analysis.ks.p, f.analysis.ks.log10p)} (${verdictEn(f.analysis.ks.p)} at 5%); Ljung-Box Q = ${EN.num(f.analysis.lb.Q, 2)}, p = ${EN.p(f.analysis.lb.p, f.analysis.lb.log10p)} (${verdictEn(f.analysis.lb.p)}).`,
  },
  arrival: {
    theorem: 'Theorem. The k-th arrival time T_k = X_1 + ... + X_k has the Gamma law of shape k and rate λ (the Erlang law): density f(t) = λ^k t^(k-1) e^(-λt)/(k - 1)!, mean k/λ, variance k/λ².',
    proofs: [
      'First proof, by duality with the counts. The k-th arrival comes by t exactly when there are at least k arrivals in (0, t]: {T_k ≤ t} = {N(t) ≥ k}. So P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!. Differentiating, the sum telescopes: d/dt [e^(-λt)(λt)^j/j!] = λ e^(-λt)(λt)^(j-1)/(j-1)! - λ e^(-λt)(λt)^j/j!, and only the last term survives, f(t) = λ e^(-λt)(λt)^(k-1)/(k-1)!.',
      'Second proof, by convolution and induction. T_1 = X_1 is Exp(λ), Gamma(1, λ). If T_k is Gamma(k, λ), T_(k+1) = T_k + X_(k+1) with X_(k+1) independent, so its density is ∫_0^t λ^k s^(k-1) e^(-λs)/(k-1)! · λ e^(-λ(t-s)) ds = λ^(k+1) e^(-λt) t^k/k!.',
      'Third proof, by moment generating functions. E[e^(uX)] = λ/(λ - u) for u < λ; a sum of independent variables has the product, so E[e^(u T_k)] = (λ/(λ - u))^k, the generating function of Gamma(k, λ), which determines the law. Mean and variance add up: k/λ and k/λ². By the central limit theorem, for large k T_k is close to the normal law with the same mean and variance: the dashed curve of the chart.',
      'The joint law of the first n arrivals follows from the gaps by the change of variables t_i = x_1 + ... + x_i, whose Jacobian is 1: f(t_1, ..., t_n) = λ^n e^(-λ t_n) on 0 < t_1 < ... < t_n. It depends only on the last time: section 1.5 uses it.',
    ],
    formulas: '{T_k ≤ t} = {N(t) ≥ k}   =>   P(T_k ≤ t) = 1 - Σ_(j=0)^(k-1) e^(-λt) (λt)^j / j!\nf_(T_k)(t) = λ^k t^(k-1) e^(-λt) / (k - 1)!,   E[T_k] = k/λ,   Var[T_k] = k/λ²\nE[e^(u T_k)] = (λ / (λ - u))^k',
    orderLabel: 'Order k of the arrival',
    intro: (R) => `The empirical distribution of T_k needs many paths: the page repeats the process R = ${EN.int(R)} times (each one followed until it has passed T and has at least ${ORDERS[ORDERS.length - 1]} arrivals) and keeps the arrival times for k = ${listOf(ORDERS.map(String), 'and')}.`,
    histTitle: (k, lambda, R) => `T_${k} in ${EN.int(R)} repetitions against Gamma(${k}, ${EN.plain(lambda)}), and the normal law with the same mean and variance`,
    ecdfTitle: (k, lambda) => `Empirical distribution function of T_${k} against that of Gamma(${k}, ${EN.plain(lambda)})`,
    tableTitle: (R) => `Every order k: the moments of T_k in ${EN.int(R)} repetitions and the KS test against Gamma(k, λ)`,
    cols: { k: 'k', mean: 'Mean', theoryMean: 'k/λ', variance: 'Variance', theoryVariance: 'k/λ²', D: 'KS D', p: 'p' },
    result: (o, lambda) => `T_${o.k}: mean ${EN.num(o.mean, 4)} against k/λ = ${EN.num(o.theoryMean, 4)}, variance ${EN.num(o.variance, 4)} against k/λ² = ${EN.num(o.theoryVariance, 4)}; KS distance from Gamma(${o.k}, ${EN.plain(lambda)}) D = ${EN.num(o.ks.D, 4)}, p = ${EN.p(o.ks.p, o.ks.log10p)} (${verdictEn(o.ks.p)} at 5%).`,
    multiple: (orders) => {
      const rejected = orders.filter((o) => o.ks.p < SIGNIFICANCE);
      const smallest = Math.min(...orders.map((o) => o.ks.p));
      const bonferroni = Math.min(1, smallest * orders.length);
      const head = rejected.length
        ? `At 5% ${rejected.length === 1 ? `one of the ${orders.length} tests rejects (k = ${rejected[0].k})` : `${rejected.length} of the ${orders.length} tests reject (k = ${listOf(rejected.map((o) => String(o.k)), 'and')})`}, although every hypothesis is true by construction.`
        : `At 5% none of the ${orders.length} tests rejects.`;
      return `${head} With ${orders.length} tests at 5% about ${EN.num(0.05 * orders.length, 2)} false rejections are expected on average, and the chance of at least one is close to 1 - 0.95^${orders.length} = ${EN.pct(1 - 0.95 ** orders.length, 0)} (a little less here, because the tests share the same repetitions). The question for the whole family is answered by Bonferroni's correction: the smallest p-value times the number of tests, ${EN.p(smallest)} × ${orders.length} = ${EN.p(bonferroni)}, ${bonferroni < SIGNIFICANCE ? 'which still rejects' : 'which does not reject'}.`;
    },
  },
  counts: {
    theorem: 'Theorem. N(t) ~ Poisson(λt): mean and variance are both λt, and the variance/mean ratio, the index of dispersion, is 1.',
    proof: 'Proof from definition C, by the duality of 1.4: P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = [1 - Σ_(j<n) ...] - [1 - Σ_(j≤n) ...] = e^(-λt)(λt)^n/n!. So definition C gives definition A, and the three definitions close the circle.',
    uniformTheorem: 'Theorem. Given N(T) = n, the arrival times T_1 < ... < T_n are distributed as the order statistics of n independent uniform times on (0, T).',
    uniformProof: 'Proof. From the joint density of 1.4, the event {T_1 ∈ dt_1, ..., T_n ∈ dt_n, N(T) = n} has density λ^n e^(-λ t_n) · e^(-λ(T - t_n)) = λ^n e^(-λT) on 0 < t_1 < ... < t_n < T (the last factor: no arrival in (t_n, T]). Divided by P(N(T) = n) = e^(-λT)(λT)^n/n!, it gives n!/T^n on the ordered set: the density of n sorted uniforms. It is constant, so the process puts no arrival in a privileged place, and the second way of simulating of 1.2 is exact.',
    formulas: 'P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = e^(-λt) (λt)^n / n!\nf(t_1, ..., t_n | N(T) = n) = n! / T^n   on 0 < t_1 < ... < t_n < T',
    tests: 'The counts are tested in two ways. Pearson\'s χ² compares the frequencies of the values of N(T) with the Poisson probabilities, grouping the tails until every class expects at least 5. Fisher\'s index of dispersion, Σ (N_j - N̄)²/N̄, is about χ² with R - 1 degrees of freedom when the counts are Poisson, and is read on both sides: counts too regular are as suspicious as counts in bursts.',
    countsTitle: (lambda, T, R) => `N(${EN.int(T)}) in ${EN.int(R)} repetitions against Poisson(${EN.num(lambda * T, 0)})`,
    uniformTitle: (n, T) => `The ${EN.int(n)} arrivals of the path divided by T = ${EN.int(T)}, against the uniform law`,
    result: (r, lambda, T) => `N(T) in the repetitions: mean ${EN.num(r.dispersion.mean, 3)} and variance ${EN.num(r.dispersion.variance, 3)} against λT = ${EN.num(lambda * T, 0)}; index of dispersion ${EN.num(r.dispersion.ratio, 4)}, p = ${EN.p(r.dispersion.p, r.dispersion.log10p)}; χ² = ${EN.num(r.fit.X2, 2)} on ${r.fit.df} degrees of freedom, p = ${EN.p(r.fit.p, r.fit.log10p)} (${verdictEn(r.fit.p)} at 5%).`,
    uniformResult: (u) => `The arrivals of the path, divided by T, against the uniform law: KS distance D = ${EN.num(u.ks.D, 4)} with n = ${EN.int(u.n)}, p = ${EN.p(u.ks.p, u.ks.log10p)} (${verdictEn(u.ks.p)}).`,
  },
  tryBuild: {
    intro: [
      'Definition B in practice: steps of length dt = p/λ, in each an arrival with probability p, independently. The count in (0, T] is then binomial, Bin(n, p) with n = λT/p steps and mean np = λT, and the gap is dt times a geometric number of steps. As p shrinks the binomial becomes Poisson (Poisson\'s limit theorem, 1837) and the geometric gap becomes exponential: the process of coin tosses becomes the Poisson process.',
      'The slider changes p. The first chart shows the counts of many grids against the Poisson and the binomial probabilities, the second the gaps of one grid against Exp(λ) (zoom near 0 to see the steps), the third how far the grid is from the process for every p: the total variation distance between the two laws of the count, its bound by Barbour and Hall (1984), and the largest distance between the distribution functions of the gaps. Every distance falls in proportion to p.',
    ],
    pLabel: (p, dt) => `Probability of an arrival in a step p = ${EN.plain(p)} (step dt = ${EN.sig(dt, 3)} s)`,
    countsTitle: (n, p, R) => `The count of ${EN.int(R)} grids of ${EN.int(n)} steps with p = ${EN.plain(p)}, against Poisson and Bin(${EN.int(n)}, ${EN.plain(p)})`,
    gapsTitle: (dt) => `The gaps of one grid (multiples of dt = ${EN.sig(dt, 3)} s) against Exp(λ)`,
    distancesTitle: (lambdaT) => `How far the grid is from the process, for λT = ${EN.num(lambdaT, 0)}`,
    tableTitle: 'The distances, p by p',
    cols: { p: 'p', n: 'Steps n', tv: 'Total variation', bound: 'Barbour-Hall bound', gap: 'Gaps: KS distance' },
    formulas: 'count:  Bin(n, p) with n = λT/p   →   Poisson(λT)   as p → 0\nd_TV(Bin(n, p), Poisson(np)) ≤ p (1 - e^(-np))   (Barbour and Hall, 1984)\ngap:    dt · Geometric(p)  with  P(gap > x) = (1 - p)^floor(x/dt)   →   e^(-λx)',
    readout: (g, d) => `With p = ${EN.plain(g.p)}: ${EN.int(g.n)} steps; total variation between Bin(n, p) and Poisson(λT) ${EN.sig(g.tv, 3)} (bound ${EN.sig(g.barbourHall, 3)}); largest distance between the distribution functions of the gaps ${EN.sig(g.gap, 3)}. The ${EN.int(g.R)} counts have mean ${EN.num(d.mean, 2)} and variance ${EN.num(d.variance, 2)}, against np(1 - p) = ${EN.num(g.mu * (1 - g.p), 2)} for the binomial and λT = ${EN.num(g.mu, 0)} for Poisson: the binomial variance is smaller by the factor 1 - p, which tends to 1.`,
  },
  superposition: {
    intro: 'Two results make the Poisson process the model of network traffic for an intrusion detector. Superposition: the benign traffic and an attack, each Poisson and independent of the other, add up to a Poisson process. Thinning: the arrivals of a Poisson process, each kept with probability p independently, form a Poisson process of rate pλ, and the ones left are another Poisson process, independent of the first.',
    theorems: [
      'Superposition. If N_1 and N_2 are independent Poisson processes of rates λ_1 and λ_2, N_1 + N_2 is a Poisson process of rate λ_1 + λ_2, and each of its arrivals comes from the second with probability λ_2/(λ_1 + λ_2), independently of the others. Proof: increments stay independent and stationary, and a sum of independent Poisson counts is Poisson with the sum of the means (the generating function e^(λ_1 t(s - 1)) e^(λ_2 t(s - 1)) = e^((λ_1 + λ_2) t(s - 1))). The first arrival is the minimum of two independent exponentials: P(X_2 < X_1) = ∫ λ_2 e^(-λ_2 x) e^(-λ_1 x) dx = λ_2/(λ_1 + λ_2), the race of two exponentials.',
      'Thinning. If every arrival of a Poisson process of rate λ is kept with probability p, independently of everything else, the kept arrivals and the others are two independent Poisson processes of rates pλ and (1 - p)λ. Proof: given N(t) = n, the kept ones are Bin(n, p), so P(N_A = a, N_B = b) = e^(-λt)(λt)^(a+b)/(a+b)! · C(a+b, a) p^a (1 - p)^b = [e^(-pλt)(pλt)^a/a!] · [e^(-(1-p)λt)((1-p)λt)^b/b!]: the joint law factorises, so the two counts are independent and Poisson.',
      'The word "independently" is the whole theorem. A sampler that keeps one packet every n, as some flow exporters do, thins deterministically: its gaps are sums of n exponentials, Gamma(n, λ), with coefficient of variation 1/√n instead of 1, and its counts move together with the others. The chart of the counts shows it: the random thinning gives a cloud with no slope, the regular one a line.',
    ],
    formulas: 'N_1 + N_2 ~ PP(λ_1 + λ_2),   P(first arrival from N_2) = λ_2/(λ_1 + λ_2)\nthinning with p:  N_A ~ PP(pλ),  N_B ~ PP((1 - p)λ),  N_A independent of N_B\none every n:      gaps ~ Gamma(n, λ),   cv = 1/√n',
    benignLabel: (v) => `Benign traffic λ_1: ${EN.plain(v)} per second`,
    attackLabel: (v) => `Attack λ_2: ${EN.plain(v)} per second`,
    pLabel: (p) => `Thinning: kept with probability p = ${EN.plain(p)}, or one every ${EN.int(Math.round(1 / p))}`,
    newDraw: 'Other paths',
    superTitle: (a, b) => `The benign traffic (${EN.plain(a)}/s), the attack (${EN.plain(b)}/s) and their sum, as counts`,
    mergedTitle: (rate) => `The gaps of the sum against the density of Exp(${EN.plain(rate)})`,
    thinTitle: (p, R) => `${EN.int(R)} repetitions: arrivals kept against arrivals left, at random with p = ${EN.plain(p)} and one every ${EN.int(Math.round(1 / p))}`,
    tableTitle: 'The checks of the two theorems',
    cols: { check: 'What is checked', value: 'Measured', theory: 'Theory', p: 'p' },
    rows: {
      merged: 'Gaps of the sum against Exp(λ_1 + λ_2), KS distance',
      rejections: (R) => `KS tests of the sum that reject at 5%, in ${EN.int(R)} repetitions`,
      share: 'Share of attacks among the arrivals of the path',
      first: (R) => `First arrival is an attack, in ${EN.int(R)} repetitions`,
      counts: (R) => `Counts of the sum in ${EN.int(R)} repetitions, χ² against Poisson`,
      random: 'Random thinning: gaps against Exp(pλ), KS distance',
      regular: 'One every n: gaps against Exp(pλ), KS distance',
      cvRandom: 'Random thinning: coefficient of variation of the gaps',
      cvRegular: 'One every n: coefficient of variation of the gaps',
      corrRandom: 'Random thinning: correlation of kept and left counts',
      corrRegular: 'One every n: correlation of kept and left counts',
    },
    result: (s, r, t, c) => `The path of the sum has ${EN.int(s.times.length)} arrivals, ${EN.int(s.attack.length)} of them attacks (${EN.pct(s.share)} against ${EN.pct(s.expected)}). Its gaps against Exp(${EN.plain(s.rate)}): D = ${EN.num(s.ks.D, 4)}, p = ${EN.p(s.ks.p, s.ks.log10p)}${s.ks.p < SIGNIFICANCE ? `: this path is one of the ${EN.pct(SIGNIFICANCE, 0)} that reject a true hypothesis, as the ${EN.int(r.mergedRejections)} rejections in ${EN.int(r.R)} repetitions (${EN.pct(r.mergedRejections / r.R)}) show` : ''}. The first arrival is an attack in ${EN.pct(r.share)} of the repetitions, against λ_2/(λ_1 + λ_2) = ${EN.pct(r.expected)}. Random thinning with p = ${EN.plain(c.p)}: gaps with coefficient of variation ${EN.num(t.cvRandom, 3)}, KS p = ${EN.p(t.ksRandom.p, t.ksRandom.log10p)}, counts correlated ${EN.num(r.random.m.r, 3)}; one every ${EN.int(t.every)}: coefficient of variation ${EN.num(t.cvRegular, 3)} against 1/√${EN.int(t.every)} = ${EN.num(1 / Math.sqrt(t.every), 3)}, KS p = ${EN.p(t.ksRegular.p, t.ksRegular.log10p)}, counts correlated ${EN.num(r.regular.m.r, 3)}.`,
    security: 'For a detector this means two things. The rate of the alarms of a mixture is the sum of the rates, so an attack shows up as an increase of the rate before any single connection looks wrong; and a random sample of the traffic keeps the Poisson structure that the tests rely on, while a sample of one packet every n does not.',
  },
  lab: {
    intro: [
      'Simulated arrivals are Poisson by construction. Real ones? My thesis ran a small laboratory: twenty benign hosts that contact web servers, and a scanner running nmap with the timing templates -T4 (aggressive) and -T1 (sneaky), captured at the gateway and turned into connection logs by Zeek. Here the arrivals of those logs are put to the test of 1.3.',
      `How the traffic was made matters. Every benign host contacts 200 web servers one after the other: it opens a connection, waits for it to succeed or to fail (one destination in five does not exist, and the timeout is 1 second), then pauses for a uniform time between 10 and 50 milliseconds. nmap -T4 sends its probes in parallel bursts; -T1 waits ${T1_DELAY} seconds between one probe and the next. None of the three is a Poisson process, and the tests should see it.`,
    ],
    streamLabel: 'Stream',
    hostLabel: 'Host',
    palm: (f) => `The merged traffic of many hosts is a case of a classical result (Palm, 1943; Khintchine, 1955): the superposition of many independent sparse streams, whatever the law of their gaps, tends to a Poisson process. While all ${f.hosts} hosts are active, from ${EN.num(f.from, 2)} to ${EN.num(f.to, 2)} seconds, the merged gaps have coefficient of variation ${EN.num(f.active.cv, 3)}, close to the 1 of Poisson, against values between ${EN.num(f.cvMin, 2)} and ${EN.num(f.cvMax, 2)} for a single host. Over the whole capture it is ${EN.num(f.merged.cv, 2)}, because the hosts end one after another until ${EN.num(f.end, 2)} seconds and the rate falls with them: a process whose rate changes in time is not a Poisson process, even when each stretch of it is close to one. Even while all are active the rate is not quite constant: about ${EN.int(f.rateStart)} connections per second in the first two seconds, when the ${f.hosts} hosts start together, and ${EN.int(f.rateRest)} afterwards. With ${EN.int(f.active.n)} gaps, the tests see differences that small.`,
    estimated: `One caution. The rate of real data is not known: it is estimated as 1/mean, and the KS test with a parameter estimated from the same data is too lenient if read with Kolmogorov's law (its statistic comes out smaller). The right p-value is Lilliefors' (1969): the law of D with the rate estimated, which does not depend on the rate, obtained here by simulating ${EN.int(LILLIEFORS_B)} exponential samples of the same size. With ${EN.int(LILLIEFORS_B)} samples the smallest p-value it can give is ${EN.p(1 / (LILLIEFORS_B + 1))}.`,
    histTitle: (name) => `${name}: the gaps against the exponential with the same mean, up to the 99th percentile`,
    qqTitle: (name) => `${name}: quantile plot against the fitted exponential, up to the 99th percentile`,
    rateTitle: (name) => `${name}: arrivals per second in 40 windows, against the mean rate`,
    tableTitle: 'Every stream against the exponential model',
    cols: { stream: 'Stream', n: 'n', mean: 'Mean (s)', cv: 'CV', short: '< mean/10', D: 'D', p: 'p, λ known', lilliefors: 'p, Lilliefors', lb: 'p, Ljung-Box' },
    tableNote: (expected) => `n: the gaps; mean: the mean gap; CV: the coefficient of variation (1 for Poisson); < mean/10: the share of gaps shorter than a tenth of the mean (${EN.pct(expected)} for an exponential); D: the KS distance from the exponential with the same mean; p with λ known: the p-value of Kolmogorov's law, too lenient here; p of Lilliefors: the right one, with λ estimated; p of Ljung-Box: the autocorrelation up to lag 10.`,
    result: (row, l, name) => `${name}: ${EN.int(row.n)} gaps with mean ${EN.sig(row.mean, 4)} s; coefficient of variation ${EN.num(row.cv, 3)} against 1 for Poisson; gaps shorter than a tenth of the mean ${EN.pct(row.shortShare)} against ${EN.pct(row.shortExpected)}; KS distance from the fitted exponential ${EN.num(row.ks.D, 4)}${l ? `, Lilliefors p = ${EN.p(l.p)} (${l.above} of ${EN.int(l.B)} simulated samples went as far)` : ''}; Ljung-Box p = ${EN.p(row.lb.p, row.lb.log10p)}.`,
    reading: (f) => `Every stream rejects the exponential model, each for a reason that can be seen. The benign hosts have coefficients of variation between ${EN.num(f.cvMin, 2)} and ${EN.num(f.cvMax, 2)}. Most of their gaps are the pause of 10 to 50 milliseconds plus a short connection; between ${f.longMin} and ${f.longMax} per host last about a second (the contacts to a nonexistent address that waited for the timeout: the others fail at once, because the gateway answers that the address is unreachable); none is shorter than ${EN.num(1000 * f.minGap, 1)} milliseconds. So there are too few short gaps (below a tenth of the mean: between ${EN.pct(f.shortMin)} and ${EN.pct(f.shortMax)} of them, against ${EN.pct(f.shortExpected)} for an exponential) and too many long ones. The scanner is the opposite in its two modes. With -T4 it sends its probes in bursts: ${EN.pct(f.t4.shortShare)} of its gaps are below a tenth of the mean, and the coefficient of variation is ${EN.num(f.t4.cv, 2)}. With -T1 it follows a clock: of its ${f.t1n} gaps, ${f.t1multiples[0]} are ${T1_DELAY} seconds, ${f.t1multiples[1]} are ${2 * T1_DELAY} and ${f.t1multiples[2]} are ${3 * T1_DELAY}, to within 50 milliseconds, and ${f.t1near0} are shorter than a millisecond (probes sent together); its coefficient of variation is ${EN.num(f.t1.cv, 2)}, below the 1 of a Poisson process.`,
    security: `This is why a test of the gaps is a detector. A scanner that hides behind a low rate, as -T1 does, gives itself away by its clock: its gaps are multiples of its delay, and the test of the gaps rejects the exponential model with only a few dozen of them, although one connection every ${T1_DELAY} seconds is below any threshold on the rate. Traffic in bursts, the other way round, is what the classic study of Paxson and Floyd (1995) found in wide-area networks: the arrivals of user sessions are close to Poisson, the connections and the packets inside them are not.`,
    citation: `Data: ${LAB.thesis}. The thesis, its PDF and its zip are at ${LAB.url}; the logs are the Zeek files data/lab/benign/conn.log, data/lab/nmap-T4/conn.log and data/lab/nmap-T1/conn.log of the zip, read into the page with their SHA-256 fingerprints.`,
    thesisLink: 'The thesis (PDF, zip and code)',
    zipLink: 'The zip of the thesis',
    files: (f) => Object.values(f).map((v) => `${v.path}: ${EN.int(v.connections)} connections, SHA-256 ${v.sha256.slice(0, 16)}...`),
    pending: 'Lilliefors\' p-values are being simulated...',
  },
  cauchy: {
    intro: `Part 1.B asks to prove the Cauchy-Schwarz inequality, which is what normalizes r, and optionally its generalization, Hölder's inequality. For vectors x, y of R^n, with the dot product x·y = x_1 y_1 + ... + x_n y_n and the norm ‖x‖ = √(x·x):`,
    theorem: `Theorem (Cauchy-Schwarz). |x·y| ≤ ‖x‖ ‖y‖, with equality if and only if x and y are linearly dependent, that is if one of them is a multiple of the other.`,
    proofsIntro: `Three proofs, each with an idea that comes back later: a polynomial of degree two that is never negative, an orthogonal projection, a sum of squares.`,
    formulas: `Proof 1 (the discriminant, Schwarz's idea). If y = 0 both sides are 0.
Otherwise, for every real t,
   q(t) = ‖x - t y‖² = ‖y‖² t² - 2 (x·y) t + ‖x‖² ≥ 0.
A parabola with a positive coefficient of t² that never goes below zero
has at most one real root, so its discriminant is not positive:
   Δ/4 = (x·y)² - ‖x‖² ‖y‖² ≤ 0,   that is   |x·y| ≤ ‖x‖ ‖y‖.
Equality: Δ = 0, that is q(t*) = ‖x - t* y‖² = 0 for some t*, that is
x = t* y.

Proof 2 (the projection). With y ≠ 0 let t* = x·y / ‖y‖² and z = x - t* y.
Then z·y = x·y - t* ‖y‖² = 0: z is orthogonal to y, and x = t* y + z.
By Pythagoras
   ‖x‖² = t*² ‖y‖² + ‖z‖² = (x·y)² / ‖y‖² + ‖z‖² ≥ (x·y)² / ‖y‖²,
which is the inequality; equality holds when z = 0. It is the same t*
that minimizes q(t): the least squares line through the origin, with y
as the regressor and x as the response, and ‖z‖² = q(t*) its residual
sum of squares.

Proof 3 (Lagrange's identity). Expanding the products,
   ‖x‖² ‖y‖² - (x·y)² = Σ_i Σ_j (x_i² y_j² - x_i y_i x_j y_j)
                      = ½ Σ_i Σ_j (x_i y_j - x_j y_i)²
                      = Σ_(i<j) (x_i y_j - x_j y_i)²,
a sum of squares, hence not negative. It is 0 only if all the minors
x_i y_j - x_j y_i vanish, that is if x and y are proportional. For n = 2
there is a single term, (x_1 y_2 - x_2 y_1)²: the area of the
parallelogram of x and y, squared.`,
    after: (f) => [
      `The first two proofs do not look at the coordinates: they only use that x·y is bilinear and symmetric and that x·x ≥ 0. This is why the inequality holds in every space with an inner product, and also with a product that is only positive semidefinite. For square integrable functions it becomes (∫ f g)² ≤ ∫ f² ∫ g², the form of Bunyakovsky and of Schwarz; for random variables with a finite second moment, with the product E[XY], it becomes E[XY]² ≤ E[X²] E[Y²]; applied to X - E[X] and Y - E[Y], with the product Cov(X, Y), it becomes Cov(X, Y)² ≤ Var(X) Var(Y). This last one is the form that normalizes r (1.9).`,
      `On the data of the page: the logarithms of the bytes sent and received of the ${EN.int(f.n)} connections of NSL-KDD, taken as two vectors x and y with ${EN.int(f.n)} coordinates, have x·y = ${EN.sig(f.dot, 6)} and ‖x‖ ‖y‖ = ${EN.sig(f.normX * f.normY, 6)}: the ratio |x·y|/(‖x‖ ‖y‖) is ${EN.num(f.cosine, 4)}. With the means taken away, the same ratio is r = ${EN.num(f.r, 4)}. Cauchy-Schwarz bounds both; the first is larger because two vectors with all their coordinates non-negative always form an angle of at most 90 degrees, even when the two variables are loosely related.`,
    ],
  },
  tryVectors: {
    intro: [
      `Drag the tips of x and of y. The coordinates lie on a grid of quarters, so every product below is exact. The coloured region is the parallelogram of x and y: its area squared is ‖x‖² ‖y‖² - (x·y)², how far the inequality is from equality. The chart below is the parabola q(t) = ‖x - t y‖² of the first proof: it never goes below zero, and it touches zero only when x and y are aligned, that is when the parallelogram becomes flat.`,
      'From the keyboard, with the drawing selected: the arrows move the chosen tip by a quarter, Page Up and Page Down choose the other vector.',
    ],
    canvasLabel: 'Two vectors of the plane to drag: arrows to move the chosen tip, Page Up and Page Down to choose the other vector',
    names: { x: 'coordinate 1', y: 'coordinate 2' },
    handle: (id, x, y) => `${id} = (${EN.plain(x)}, ${EN.plain(y)})`,
    parabolaTitle: 'q(t) = ‖x - t y‖², the parabola of the first proof',
    readout: (f, x, y) => {
      if (f.xx === 0) return `x is the zero vector: x·y = 0 = ‖x‖ ‖y‖, equality holds (x = 0 y), and q(t) = ‖y‖² t² touches zero at t = 0.`;
      const det = x[0] * y[1] - x[1] * y[0];
      const head = `x·y = ${EN.plain(f.dot)} and ‖x‖ ‖y‖ = ${EN.short(f.product, 5)}`;
      if (f.gap === 0) return `${head}: x and y are aligned, |x·y| = ‖x‖ ‖y‖ and cos θ = ${EN.num(f.cos, 0)}. The parallelogram is flat and q(t) touches zero at t* = ${EN.short(f.t, 5)}: x = t* y.`;
      return `${head}: |x·y| < ‖x‖ ‖y‖, and their ratio is cos θ = ${EN.num(f.cos, 4)} (θ = ${EN.num(f.angle, 1)}°). ‖x‖² ‖y‖² - (x·y)² = ${EN.plain(f.xx * f.yy)} - ${EN.plain(f.dot * f.dot)} = ${EN.plain(f.gap)} = (x_1 y_2 - x_2 y_1)² = ${det < 0 ? `(${EN.plain(det)})` : EN.plain(det)}², the area of the parallelogram squared. q(t) has its minimum ‖z‖² = ${EN.short(f.least, 5)} at t* = ${EN.short(f.t, 5)}.`;
    },
    reset: 'Back to the starting vectors',
  },
  normalization: {
    intro: `Pearson's coefficient is r = S_xy/√(S_xx S_yy), with S_xy = Σ (x_i - x̄)(y_i - ȳ), S_xx = Σ (x_i - x̄)² and S_yy = Σ (y_i - ȳ)². They are dot products of the centred vectors u = (x_1 - x̄, ..., x_n - x̄) and v = (y_1 - ȳ, ..., y_n - ȳ): S_xy = u·v, S_xx = ‖u‖², S_yy = ‖v‖². So r = u·v/(‖u‖ ‖v‖) is the cosine of the angle between u and v, and Cauchy-Schwarz says exactly that -1 ≤ r ≤ 1. This is the normalization the assignment speaks of: dividing the covariance by the product of the standard deviations brings the number into [-1, 1], and the two ends have a precise meaning.`,
    formulas: `r = u·v / (‖u‖ ‖v‖) = cos θ,     |r| ≤ 1     (Cauchy-Schwarz for u and v)
|r| = 1  ⟺  v = t u for some t ≠ 0  ⟺  y_i = ȳ + t (x_i - x̄) for every i:
           the points lie on a line, increasing if r = 1,
           decreasing if r = -1
SSE = Σ (y_i - a - b x_i)² = S_yy (1 - r²) = ‖z‖²,   z = v - t* u
           (proof 2): 1 - r² is the part of ‖v‖² that the projection
           on u does not explain
In the population: Cov(X, Y)² ≤ Var(X) Var(Y), so |ρ| ≤ 1.`,
    triangles: `The case of equality is the point: r = ±1 does not mean "very correlated", it means that the points lie exactly on a line. And Lagrange's identity says more: it says how far from equality we are, as a sum of terms with a geometric meaning.`,
    trianglesFormulas: `Lagrange on the centred vectors:
   S_xx S_yy - S_xy²
      = Σ_(i<j) ((x_i - x̄)(y_j - ȳ) - (x_j - x̄)(y_i - ȳ))²
      = Σ_(i<j) (2 A_Gij)²,
   with A_Gij the area of the triangle whose corners are the centroid
   G = (x̄, ȳ) and the points i and j.
Cauchy-Binet on the matrix M = [1, x, y] with n rows:
   det(M'M) = n (S_xx S_yy - S_xy²) = Σ_(i<j<k) det(M_ijk)²
            = Σ_(i<j<k) (2 A_ijk)²,
   with A_ijk the area of the triangle of the points i, j, k
   (M_ijk: the rows i, j, k of M).
Hence
   1 - r² = Σ_(i<j<k) (2 A_ijk)² / (n S_xx S_yy)
          = Σ_(i<j) (2 A_Gij)² / (S_xx S_yy):
r = ±1 exactly when every triangle is flat.`,
    anscombe: `Anscombe's quartet is built on purpose: four sets of 11 points with the same r to the third digit and different shapes. The areas of their 165 triangles are different, but the sum of the squares is almost the same in the four sets, because r, S_xx and S_yy are; and the Cauchy-Binet identity holds digit by digit, checked in exact arithmetic on the decimal digits of the data.`,
    tableTitle: "Anscombe's quartet in triangles",
    cols: { set: 'Set', r: 'r', oneMinus: '1 - r²', sum: 'Σ (2A)²', denominator: 'n S_xx S_yy', ratio: 'Σ (2A)² / (n S_xx S_yy)', exact: 'Exact' },
    exact: (a, b) => `${a ? 'yes' : 'no'}, ${b ? 'yes' : 'no'}`,
    tableNote: `Σ (2A)²: the sum of the squares of twice the areas of the 165 triangles of the points taken three at a time; exact: the two identities (Cauchy-Binet, and Lagrange with the centroid) checked on whole numbers, with the decimal digits of the data.`,
    lawIntro: `What a value of r means depends on n. If X and Y are normal and independent, r has an exact law (Fisher, 1915), the same that lies behind the test of r = 0:`,
    lawFormulas: `f_n(r) = (1 - r²)^((n - 4)/2) / B(1/2, (n - 2)/2),     -1 < r < 1
equivalently  (1 + r)/2 ~ Beta(n/2 - 1, n/2 - 1),
or            t = r √(n - 2) / √(1 - r²) ~ Student's t
              with n - 2 degrees of freedom;
E[r] = 0,   Var(r) = 1/(n - 1).
For n = 4 the density is constant, 1/2: r is uniform on (-1, 1).`,
    lawWhy: `The case n = 4 has a geometric reason. Once centred, u and v lie in the subspace of dimension n - 1 orthogonal to (1, ..., 1), and if Y is normal with constant variance the direction of v is uniform on the sphere of that subspace, independent of u. Then r is the cosine between a fixed direction and a uniform one, that is a coordinate of a uniform point on the sphere; for n = 4 the sphere is that of R³, and by Archimedes' hat-box theorem (the area of a band of the sphere between two parallel planes depends only on their distance) that coordinate is uniform on (-1, 1). With more points the sphere has more dimensions and the law narrows around 0.`,
    sizeLabel: 'Number of pairs n',
    chartTitle: (n, R) => `r of n = ${n} independent pairs, ${EN.int(R)} repetitions, against the exact law`,
    chartNote: (R) => `Every repetition draws n pairs of independent normals from the stream 'null-r' of the generator (first the n x, then the n y) and computes their r; the KS test compares the ${EN.int(R)} values with the exact distribution function.`,
    readout: (law) => `n = ${law.n}: the mean of the ${EN.int(law.R)} values of r is ${EN.num(law.mean, 4)} (0 in theory), their variance ${EN.num(law.variance, 4)} against 1/(n - 1) = ${EN.num(law.theoryVariance, 4)}; the KS distance from the exact law is D = ${EN.num(law.ks.D, 4)}, p = ${EN.p(law.ks.p, law.ks.log10p)}.`,
    after: (p4, p30) => `The same law, read on another scale, is that of the t statistic of the test of independence of Homework #8 and of 1.6. And it says that the same r means different things: |r| ≥ 0.5 happens with probability ${EN.num(p4, 4)} with 4 independent pairs, and with probability ${EN.num(p30, 4)} with 30.`,
  },
  tryTriangles: {
    intro: [
      `The page opens on the points of Anscombe's set I. Drag them: a click on an empty place adds a point, a double click removes it (from ${LIMITS.points[0]} to ${EDITOR_MAX} points). The triangles that the points form three at a time are drawn so transparent that the colour darkens only where many overlap; the sum of the squares of their areas, doubled and divided by n S_xx S_yy, is 1 - r². Put the points on a line and the triangles vanish: r becomes ±1. With "the centroid" the triangles are those that every pair of points forms with G, and the sum is divided by S_xx S_yy.`,
      `Beyond ${TRIANGLES_EXACT_MAX} points the drawing shows the 2,300 largest triangles and the exact check stops; the sum still runs over all of them.`,
    ],
    canvasLabel: 'The points of the triangles, to drag: arrows to move the chosen point, Page Up and Page Down to choose another, + to add one, Delete to remove it',
    point: (i, x, y) => `Point ${i + 1}: (${EN.plain(x)}, ${EN.plain(y)})`,
    modeLabel: 'Triangles',
    modes: { triples: 'of the points three at a time (Cauchy-Binet)', centroid: 'with the centroid (Lagrange)' },
    summary: (t) => {
      if (!t) return `At least ${LIMITS.points[0]} points are needed.`;
      if (t.constant) return 'One of the two coordinates has a single value: r does not exist.';
      const what = t.centroid ? `The ${EN.int(t.count)} triangles with the centroid have Σ (2A)² = ${EN.sig(t.sum, 7)}; divided by S_xx S_yy = ${EN.sig(t.denominator, 7)}` : `The ${EN.int(t.count)} triangles have Σ (2A)² = ${EN.sig(t.sum, 7)}; divided by n S_xx S_yy = ${EN.sig(t.denominator, 7)}`;
      const exact = t.exact === null ? `the exact check is made up to ${TRIANGLES_EXACT_MAX} points` : `in exact arithmetic the identity ${t.exact ? 'holds' : 'fails'}`;
      return `n = ${EN.int(t.n)}: r = ${EN.num(t.r, 6)}, 1 - r² = ${EN.num(t.oneMinus, 6)}. ${what} it gives ${EN.num(t.ratio, 6)}, the same number; the largest triangle alone makes ${EN.pct(t.largestShare)} of it. ${exact[0].toUpperCase()}${exact.slice(1)}.`;
    },
    reset: "Back to Anscombe's set I",
  },
  holder: {
    intro: `Cauchy-Schwarz measures x and y with the same norm, the Euclidean one. Hölder measures them with two different norms, as long as they are conjugate: for 1 ≤ p ≤ ∞ and q with 1/p + 1/q = 1 (q = ∞ if p = 1, and the other way round),`,
    formulas: `‖x‖_p = (|x_1|^p + ... + |x_n|^p)^(1/p),     ‖x‖_∞ = max |x_i|,
|x·y| ≤ Σ |x_i y_i| ≤ ‖x‖_p ‖y‖_q          (Rogers, 1888; Hölder, 1889).
p = q = 2 is Cauchy-Schwarz; p = 1, q = ∞ says
|Σ x_i y_i| ≤ max |y_i| · Σ |x_i|.`,
    youngIntro: `The proof goes through an inequality between two numbers, Young's:`,
    youngFormulas: `For a, b ≥ 0 and 1 < p < ∞:   a b ≤ a^p/p + b^q/q,
equal if and only if a^p = b^q, that is b = a^(p-1).
First proof (the concavity of the logarithm). For a, b > 0,
   log(a^p/p + b^q/q) ≥ (1/p) log a^p + (1/q) log b^q = log(a b):
   Jensen's inequality for the logarithm, which is concave, with the
   weights 1/p and 1/q, equal only if a^p = b^q (the logarithm is
   strictly concave).
Second proof (the areas). The curve s = t^(p-1) and its inverse
   t = s^(q-1) ((p - 1)(q - 1) = 1) separate two regions:
   the one under the curve up to a has area ∫_0^a t^(p-1) dt = a^p/p,
   the one at its left up to b has area ∫_0^b s^(q-1) ds = b^q/q.
   Together they cover the rectangle [0, a] x [0, b], of area a b, with
   a leftover that vanishes only if the corner (a, b) lies on the curve.`,
    proofIntro: `From Young to Hölder a normalization is enough, and the case of equality says which vector makes the inequality an equality:`,
    proofFormulas: `If x = 0 or y = 0 there is nothing to prove. Otherwise apply Young to
a = |x_i| / ‖x‖_p and b = |y_i| / ‖y‖_q and sum over i:
   Σ |x_i y_i| / (‖x‖_p ‖y‖_q)
      ≤ (1/p) Σ |x_i|^p / ‖x‖_p^p + (1/q) Σ |y_i|^q / ‖y‖_q^q
      = 1/p + 1/q = 1.
Equality: every Young is an equality,
   |y_i|^q / ‖y‖_q^q = |x_i|^p / ‖x‖_p^p,
that is |y_i| is proportional to |x_i|^(p-1); and |x·y| = Σ |x_i y_i|
needs the signs of x_i y_i all equal. The vector of the equality with
‖y*‖_q = 1 is the dual of x:
   y*_i = sign(x_i) |x_i|^(p-1) / ‖x‖_p^(p-1),     x·y* = ‖x‖_p,
so ‖x‖_p = max { x·y : ‖y‖_q ≤ 1 }: the norm of ℓ^p is the dual norm of
that of ℓ^q. (p = 1: y* = sign(x); p = ∞: y* = sign(x_k) e_k, with k the
largest coordinate in absolute value.)`,
    consequencesIntro: `Three consequences, all used further on:`,
    consequences: `Minkowski, the triangle inequality of ‖·‖_p (this is why it is a norm):
   ‖x + y‖_p = max_(‖z‖_q ≤ 1) (x + y)·z
             ≤ max_z x·z + max_z y·z = ‖x‖_p + ‖y‖_p.
The comparison of the norms, for 1 ≤ p ≤ r ≤ ∞ in R^n:
   ‖x‖_r ≤ ‖x‖_p ≤ n^(1/p - 1/r) ‖x‖_r
   (the second is Hölder for |x|^p and 1, with the exponent r/p).
Lyapunov, the moments: for 0 < p < r, with the power means
   M_p = (Σ |x_i|^p / n)^(1/p),   M_p ≤ M_r,
   and for a random variable (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r):
   Hölder with the exponents r/p and r/(r - p) applied to |X|^p and 1.
Log-convexity: log ‖x‖_(1/θ) is convex in θ in [0, 1] (Hölder again),
   so the ratio |x·y| / (‖x‖_p ‖y‖_q), read at θ = 1/p, is log-concave:
   it has a single peak.`,
    meansText: (c) => `The power means grow with p, and the chart shows them divided by the largest value M_∞ for four columns of NSL-KDD (bytes and durations in logarithms). A column concentrated on a few large values starts low and rises late: the duration, zero in ${EN.pct(c[0].zeros)} of the connections, has M_1 at ${EN.pct(c[0].ratios[8])} of its maximum; same_srv_rate, almost always close to its maximum 1, starts from ${EN.pct(c[3].ratios[8])}. No curve goes down: that is Lyapunov.`,
    meansTitle: 'The power means M_p / M_∞ of four columns of NSL-KDD',
    meansTableTitle: 'The power means, in the values of the columns',
    meansCols: { column: 'Column', m1: 'M_1', m2: 'M_2', m4: 'M_4', m16: 'M_16', max: 'M_∞ (largest)', zeros: 'Zeros' },
    column: (c) => (['duration', 'src_bytes', 'dst_bytes'].includes(c) ? `log10(1 + ${c})` : c),
    ratioText: (rows, p0) => `The next chart shows the ratio |x·y|/(‖x‖_p ‖y‖_q) for the two vectors of 1.8 (the logarithms of the bytes sent and received) as a function of θ = 1/p. It stays below 1 for every p, as Hölder says, and it has a single peak: at θ = 1/2 (p = q = 2) it is ${EN.num(rows[2].ratio, 4)}, the Cauchy-Schwarz ratio of 1.8; at the ends, p = ∞ and p = 1, it drops to ${EN.num(rows[5].ratio, 4)} and ${EN.num(rows[0].ratio, 4)}. The dashed curve uses, instead of y, the partner of x for p0, y = |x|^(p0 - 1): for that pair Hölder with p = p0 is an equality, and the curve touches 1 exactly at θ = 1/p0 (p0 = ${p0} as the page opens). Drag the line to change p0.`,
    ratioTitle: (p0) => `Hölder's ratio against θ = 1/p, for the bytes of NSL-KDD and for the partner of p0 = ${EN.plain(p0)}`,
    tableTitle: 'Hölder and Minkowski on the bytes of NSL-KDD',
    cols: { p: 'p', q: 'q', normX: '‖x‖_p', normY: '‖y‖_q', dot: '|x·y|', ratio: 'Ratio', sum: '‖x + y‖_p', bound: '‖x‖_p + ‖y‖_p' },
    tableNote: `One row for every p: the two sides of Hölder and their ratio, and the two sides of Minkowski. The pointer on a row shows its point on the chart, and the other way round.`,
    security: (f) => [
      `In security the duality of Hölder answers a precise question. A linear detector gives a connection z the score s(z) = b + w·z and raises the alarm when s(z) > 0. An attacker can change their connection by a small δ in some norm, ‖δ‖_p ≤ ε. How much can they lower the score? By Hölder w·δ ≥ -‖w‖_q ‖δ‖_p ≥ -ε ‖w‖_q, and the case of equality says which move is the best: δ* = -ε y*, with y* the dual of w for the norm q. So the attack succeeds if and only if s(z) ≤ ε ‖w‖_q, and the ℓ^p distance of the connection from the threshold is s(z)/‖w‖_q. With p = ∞ (every coordinate changes by at most ε) the move is δ* = -ε sign(w): the "fast gradient sign method" of Goodfellow, Shlens and Szegedy (2015), exact for a linear model; with p = 1 it is best to move only the coordinate with the largest weight in absolute value.`,
      `On the data: a least squares linear detector on the standardized columns of NSL-KDD (bytes and durations in logarithms, the alarm when the fitted value exceeds 1/2) recognizes ${EN.int(f.detectors.pair.detected)} attacks out of ${EN.int(f.detectors.pair.attacks)} with ${EN.int(f.detectors.pair.falseAlarms)} false alarms using two columns, and ${EN.int(f.detectors.full.detected)} with ${EN.int(f.detectors.full.falseAlarms)} using all fourteen. With fourteen columns ‖w‖_1 = ${EN.num(f.full[0].normW, 3)} is much larger than ‖w‖_2 = ${EN.num(f.full[1].normW, 3)}: with ε = 0.5 standard deviations per column, the attack in the ∞ norm lets ${EN.pct(f.full[0].half)} of the detected attacks through, the one in the 2 norm ${EN.pct(f.full[1].half)}. This is the linear explanation of Goodfellow and colleagues: in many dimensions many small changes, each below ε, add up along w.`,
      `A limit to state: the space is that of the standardized features, not that of the connections. Not every z is a possible connection (bytes do not go below zero, a count is a whole number) and a real attack must remain an attack: the inequality gives the worst case for the detector, not an attack ready to use.`,
    ],
  },
  tryYoung: {
    intro: [
      `The slider chooses p, and q = p/(p - 1), for both drawings. On the left, Young: drag the corner (a, b) of the rectangle. The two coloured areas, a^p/p under the curve and b^q/q at its left, always cover it; the leftover that sticks out of the rectangle vanishes when the corner touches the curve s = t^(p-1), where it snaps.`,
      `On the right, the unit spheres of ℓ^p (solid) and of ℓ^q (dashed): x moves on the first, y on the second, and x·y never exceeds ‖x‖_p ‖y‖_q = 1. The point y* is the dual of x: there equality holds, y snaps to it, and the line y*·z = 1 touches the ball of ℓ^p exactly at x, leaving all of it on one side. With p = 2 the two spheres coincide and y* is x itself; with p = 1 and p = ∞ they become a diamond and a square.`,
      'From the keyboard, with a drawing selected: the arrows move the chosen point, Page Up and Page Down choose another.',
    ],
    pLabel: (p, q) => `p = ${p === Infinity ? '∞' : EN.plain(p)}, q = ${q === Infinity ? '∞' : EN.short(q, 4)}`,
    youngTitle: 'Young: a b ≤ a^p/p + b^q/q',
    ballsTitle: 'The unit spheres of ℓ^p and of ℓ^q',
    youngLabel: "Young's rectangle: drag the corner (a, b), or use the arrows",
    ballsLabel: 'The spheres of ℓ^p and of ℓ^q: drag x and y, arrows to move the chosen point, Page Up and Page Down to choose another',
    corner: (a, b) => `Corner (a, b) = (${EN.short(a, 4)}, ${EN.short(b, 4)})`,
    point: (id, v) => `${id} = (${EN.num(v[0], 3)}, ${EN.num(v[1], 3)})`,
    youngReadout: (y) => {
      if (y.p === 1) return `With p = 1 the curve is the line s = 1 and q = ∞: a b ≤ a as long as b ≤ 1. Here a b = ${EN.short(y.product, 4)} ≤ a = ${EN.short(y.a, 4)}, with equality for b = 1.`;
      if (y.p === Infinity) return `With p = ∞ the curve is the line t = 1 and q = 1: a b ≤ b as long as a ≤ 1. Here a b = ${EN.short(y.product, 4)} ≤ b = ${EN.short(y.b, 4)}, with equality for a = 1.`;
      const equal = y.gap <= 1e-12 * Math.max(1, y.bound);
      return `a = ${EN.short(y.a, 4)}, b = ${EN.short(y.b, 4)}: a b = ${EN.short(y.product, 4)} ${equal ? '=' : '<'} a^p/p + b^q/q = ${EN.short(y.left, 4)} + ${EN.short(y.right, 4)} = ${EN.short(y.bound, 4)}${equal ? ': the corner lies on the curve, b = a^(p-1), and this is the equality.' : `; the leftover is ${EN.short(y.gap, 3)}, and it vanishes for b = a^(p-1) = ${EN.short(y.curve, 4)}.`}`;
    },
    ballsReadout: (b) => `x = (${EN.num(b.x[0], 3)}, ${EN.num(b.x[1], 3)}) with ‖x‖_p = 1, y = (${EN.num(b.y[0], 3)}, ${EN.num(b.y[1], 3)}) with ‖y‖_q = 1: x·y = ${EN.num(b.dot, 4)} ≤ ‖x‖_p ‖y‖_q = 1. ${b.equal ? 'y is the dual of x: x·y = 1, the equality.' : `The dual of x is y* = (${EN.num(b.star[0], 3)}, ${EN.num(b.star[1], 3)}), with x·y* = 1.`}`,
  },
  tryAttack: {
    intro: [
      `The plane shows the connections of NSL-KDD on two standardized columns, the bytes received in logarithms and dst_host_srv_count, the normal ones and the attacks, and the threshold of the linear detector built on those two columns: on the side of the connections with few bytes received and few connections to the same service, the alarm goes off. Drag the attacker's connection (the highlighted point), or pick a place with a click. The coloured region around it is the ℓ^p ball of radius ε, the arrow is the worst move δ*, and the band is where the alarms lie that a move of that size undoes.`,
      `Change the norm: the ball changes shape and the arrow direction, always towards the point of the ball farthest along -w. The chart below counts, for every ε, the share of the detected attacks that the worst move lets through, with the detector on two columns (solid lines) and with the one on fourteen (dashed): the vertical line is the ε of the slider, and it can be dragged too.`,
      'From the keyboard, with the plane selected: the arrows move the connection.',
    ],
    canvasLabel: "The plane of the attack: drag the attacker's connection, or use the arrows",
    names: { x: 'log10(1 + dst_bytes), standardized', y: 'dst_host_srv_count, standardized' },
    pLabel: "The attacker's norm",
    norms: { inf: 'ℓ^∞: every column by at most ε', two: 'ℓ^2: the Euclidean distance', one: 'ℓ^1: the sum of the changes' },
    epsLabel: (eps) => `ε = ${EN.num(eps, 2)} standard deviations`,
    handle: (z, s) => `Connection at (${EN.num(z[0], 2)}, ${EN.num(z[1], 2)}): score s = ${EN.num(s, 3)}`,
    readout: (a, share) => {
      const norm = a.q === Infinity ? '‖w‖_∞' : `‖w‖_${a.q}`;
      const head = `Connection at (${EN.num(a.z[0], 2)}, ${EN.num(a.z[1], 2)}): score s = ${EN.num(a.score, 3)}`;
      if (!a.alarm) return `${head}, below the threshold: no alarm to undo. Move it to the side of the alarms.`;
      const verdict = a.evades ? 'the alarm is gone' : 'the alarm stays';
      return `${head}, alarm. With ‖δ‖_${a.p === Infinity ? '∞' : a.p} ≤ ${EN.num(a.eps, 2)} the worst move lowers s by ε ${norm} = ${EN.num(a.drop, 3)}, to ${EN.num(a.after, 3)}: ${verdict}. It takes ε ≥ s/${norm} = ${EN.num(a.distance, 3)}. With this ε the worst move lets ${EN.pct(share)} of the attacks detected by the two-column detector through.`;
    },
    chartTitle: 'The share of the detected attacks that the worst move lets through, against ε',
    tableTitle: 'The norms of the weights and the distances from the threshold',
    cols: { p: 'Norm', q: 'q', normPair: '‖w‖_q (2 columns)', medianPair: 'Median ε (2 columns)', sharePair: (eps) => `Through with ε = ${EN.num(eps, 2)} (2 columns)`, normFull: '‖w‖_q (14 columns)', medianFull: 'Median ε (14 columns)', shareFull: (eps) => `Through with ε = ${EN.num(eps, 2)} (14 columns)` },
    tableNote: `‖w‖_q: the dual norm of the weights (q = 1 for p = ∞); median ε: the median of s/‖w‖_q among the detected attacks, the size of the attack that is enough for half of them; through: the share of the detected attacks that a move of size ε brings below the threshold.`,
    reset: 'Back to the starting connection',
  },
  parabola: {
    intro: 'The regression exercise of Homework #8 fitted a straight line y = a + b x to a dataset (X, Y) by least squares, and found that r² was both the share of variance explained by the line and the product of the two regression coefficients. Here the line becomes a parabola, y = a + b x + c x²: the same functional with one more coefficient, and a coefficient of determination R² that is no longer the square of a correlation between X and Y.',
  },
  dataset: {
    intro: (q) => `Choose the source of the data. The page opens on the bytes sent and received of the ${EN.int(DATA_SOURCE.records)} connections of NSL-KDD in logarithms, the default dataset of the regression exercise of Homework #8: there the line explained ${EN.pct(q.r2)} of the variance, here the parabola explains ${EN.pct(q.R2)}. Every choice recomputes section 2.`,
    sourceLabel: 'Source',
    nLabel: (v) => `Points: ${EN.int(v)}`,
    cLabel: (v) => `Curvature c: ${EN.num(v, 1)}`,
    sigmaLabel: (v) => `Noise σ: ${EN.num(v, 2)}`,
    shiftLabel: (v) => `x uniform on [${EN.num(v - 1, 2)}, ${EN.num(v + 1, 2)}]`,
    newSample: 'Another sample',
    xLabel: 'X',
    yLabel: 'Y',
    classLabel: 'Connections',
    transformLabel: 'Scale',
    setLabel: 'Set',
    yoursNote: 'The points are those of the box "Try it: the parabola to drag", below: change them there.',
    statsTitle: (label) => `The statistics of ${label}`,
    statsCols: { quantity: 'Quantity', x: 'X', y: 'Y' },
    statsRows: { n: 'Points n', mean: 'Mean', sd: 'Standard deviation (n - 1)', min: 'Minimum', max: 'Maximum', distinct: 'Distinct values' },
    together: (q) => (q.identifiable ? `Line: r = ${EN.num(q.m.r, 4)}, r² = ${EN.num(q.r2, 4)}. Parabola: R² = ${EN.num(q.R2, 4)}. The parabola explains ${EN.num(100 * q.gap, 2)} percentage points of variance more than the line.` : `Line: r = ${EN.num(q.m.r, 4)}, r² = ${EN.num(q.r2, 4)}. x takes only ${q.distinct} distinct values: the parabola is not unique, and R² = r².`),
    chartTitle: (names) => `${names.y} against ${names.x}: the points, the line and the parabola of least squares`,
    weightsNote: 'Equal points are drawn once, with a circle the larger the more times they appear.',
    constant: (name) => `${name} has a single value in these data: no regression exists. Choose another pair or another class.`,
    citation: `Data: ${DATA_SOURCE.dataset}, ${EN.int(DATA_SOURCE.records)} records. Licence: "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below." Paper: ${DATA_SOURCE.paper}.`,
    datasetLink: 'The page of the dataset (UNB)',
    paperLink: 'The paper (IEEE)',
    galtonSource: `Data: ${GALTON.source}. The heights of the women, mothers and daughters, are multiplied by 1.08, as Galton did; the open classes at the ends have the values of the data frame.`,
    anscombeSource: 'Data: F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician 27(1), 1973, 17-21.',
    simulatedNote: (n, c, sigma, shift) => `The simulated sample: ${EN.int(n)} points with x uniform on [${EN.num(shift - 1, 2)}, ${EN.num(shift + 1, 2)}] and y = 1 + x/2 + ${EN.num(c, 1)} x² + ${EN.num(sigma, 2)} Z, Z standard normal, seed ${DEFAULT_SEED}. With x symmetric around 0 the line cannot see c x² at all; moved to the right, x² grows almost linearly with x on the data, and the line catches most of the curvature.`,
  },
  tryParabola: {
    intro: (facts) => [
      `A click on an empty place of the chart adds a point, a point is dragged with the mouse or a finger, a double click removes it (at least ${LIMITS.points[0]} always stay, at most ${EDITOR_MAX}). The line and the parabola follow while you drag. The points start as set II of Anscombe, which lies on a parabola: R² = ${EN.num(facts.anscombe[1].R2, 6)} while r² = ${EN.num(facts.anscombe[1].r2, 4)}. Try to make R² = r²: drag the points until they lie on a line, or put them all on two vertical lines.`,
      'From the keyboard, with the chart selected: the arrows move the chosen point, Page Up and Page Down choose another, + adds one in the middle, Delete removes it.',
    ],
    canvasLabel: 'Your points, to drag: arrows to move the chosen point, Page Up and Page Down to choose another, + to add one, Delete to remove it',
    point: (i, x, y) => `Point ${i + 1}: (${EN.plain(x)}, ${EN.plain(y)})`,
    textLabel: 'Or type or paste the points, one per line: x and y separated by a comma, a semicolon, a tab or a space (with a decimal comma use the semicolon or the space)',
    headerLabel: 'The first line holds the names of the columns',
    reset: 'Back to Anscombe II',
    use: 'Use them as the dataset of the page',
    inUse: 'They are the dataset of the page',
    errors: {
      empty: 'There are no points.',
      line: (n, text) => `Line ${n} ("${text}") does not hold two numbers.`,
      tooMany: `At most ${EN.int(LIMITS.points[1])} points.`,
      tooFew: `At least ${LIMITS.points[0]} points are needed.`,
      constant: 'One of the two columns has a single value: no regression exists.',
      editor: (n) => `The chart drags at most ${EDITOR_MAX} points: these (${EN.int(n)}) stay only in the text and in the computations.`,
    },
    summary: (q) => (q.identifiable ? `n = ${EN.int(q.n)}; line y = ${EN.sig(q.line.coef[0])} ${EN.signed(q.line.coef[1])} x, r² = ${EN.num(q.r2, 6)}; parabola y = ${EN.sig(q.coef.a)} ${EN.signed(q.coef.b)} x ${EN.signed(q.coef.c)} x², R² = ${EN.num(q.R2, 6)}; R² - r² = ${EN.num(q.gap, 6)}${q.df > 0 ? `, F test of c = 0: p = ${EN.p(q.pF, q.log10pF)}` : ''}.` : `n = ${EN.int(q.n)}; line r² = ${EN.num(q.r2, 4)}; x takes ${q.distinct} distinct values, so the parabola is not unique and R² = r².`),
  },
  problem: {
    paras: [
      'The least squares problem for the parabola: find a, b, c that make the sum of the squared vertical distances from the points smallest,',
    ],
    formulas: 'F(a, b, c) = Σ (y_i - a - b x_i - c x_i²)²',
    derivatives: 'F is a polynomial of degree 2 in (a, b, c). Its partial derivatives vanish at the minimum, which gives three linear equations, the normal equations, written with the sums of the powers of x:',
    formulasNormal: '∂F/∂a = 0:   a n      + b Σx    + c Σx²  = Σy\n∂F/∂b = 0:   a Σx     + b Σx²   + c Σx³  = Σxy\n∂F/∂c = 0:   a Σx²    + b Σx³   + c Σx⁴  = Σx²y\nin matrix form:  X\'X β = X\'y,   X = [1, x, x²],   β = (a, b, c)',
    hessian: 'The Hessian of F is 2 X\'X. It is positive definite exactly when x takes at least three distinct values: for any v = (v_0, v_1, v_2) ≠ 0, v\'X\'X v = Σ (v_0 + v_1 x_i + v_2 x_i²)², a sum of squares that vanishes only if the polynomial v_0 + v_1 x + v_2 x² is zero at every x_i, impossible for a nonzero polynomial of degree at most 2 with three distinct roots. Then the minimum exists, is unique, and is the solution of the normal equations. With two distinct values (Anscombe IV) X\'X is singular and infinitely many parabolas fit equally well.',
    square: 'The second way, as Homework #8 completed the squares: since the residuals e = y - Xβ* are orthogonal to the columns of X (that is what the normal equations say), for any β',
    formulasSquare: 'F(β) = |y - Xβ* - X(β - β*)|² = |e|² + (β - β*)\' X\'X (β - β*) = F(β*) + (β - β*)\' X\'X (β - β*)',
    squareAfter: 'and the second term is positive unless β = β*: β* is the unique minimum and F(β*) = SSE is its value. The level sets of F are ellipsoids around β*, as the ellipses of Homework #8 were for (a, b).',
    orthogonal: 'In a better basis the three equations separate. Replace 1, x, x² with the orthogonal polynomials of the data, p_0 = 1, p_1 = x - x̄ and p_2 = x² minus its projection on p_0 and p_1, so that Σ p_j(x_i) p_k(x_i) = 0 for j ≠ k. Writing the parabola as γ_0 p_0 + γ_1 p_1 + γ_2 p_2 the functional becomes a sum of separate squares, each coefficient minimised on its own: this is the completing of the squares of Homework #8 for any degree.',
    formulasOrthogonal: 'F = SSE + Σ_k |p_k|² (γ_k - α_k)²,   α_k = Σ y_i p_k(x_i) / Σ p_k(x_i)²\nα_0 = ȳ,   α_1 = Sxy / Sxx  (the slope of the line),   α_2 = what the parabola adds',
    tableTitle: (names) => `The two fits of ${names.y} on ${names.x}: coefficients, standard errors and t tests`,
    cols: { model: 'Model', term: 'Term', estimate: 'Estimate', se: 'Standard error', t: 't', p: 'p' },
    models: { line: 'Line', parabola: 'Parabola' },
    terms: { a: 'a (intercept)', b: 'b (x)', c: 'c (x²)' },
    result: (q) => (q.identifiable ? `The parabola ${q.coef.c > 0 ? 'opens upwards' : 'opens downwards'}${q.vertex !== null ? `, with its vertex at x = ${EN.sig(q.vertex, 4)}` : ''}; c is ${EN.sig(q.coef.c, 4)} ± ${EN.sig(q.parabola.se[2], 3)}, t = ${EN.num(q.tc, 2)}. The orthogonal coefficients: α_1 = ${EN.sig(q.orthogonal.alpha[1], 5)} (the slope of the line, ${EN.sig(q.line.coef[1], 5)}) and α_2 = ${EN.sig(q.orthogonal.alpha[2], 5)}.` : `x takes ${q.distinct} distinct values: X'X is singular and the parabola is not unique.`),
  },
  two: {
    paras: [
      'Homework #8 drew two lines, Y on X and X on Y, and showed that r² = byx · bxy. With parabolas there are again two problems: y = a + b x + c x², which minimises the vertical distances, and x = a\' + b\' y + c\' y², which minimises the horizontal ones. They are different curves, and unlike the lines they are not even the same kind of curve on the plane: the first is a parabola with a vertical axis, the second one with a horizontal axis.',
    ],
    formulas: 'y on x:  min Σ (y_i - a - b x_i - c x_i²)²    R²_(y|x) = corr(y, ŷ)²\nx on y:  min Σ (x_i - a\' - b\' y_i - c\' y_i²)²    R²_(x|y) = corr(x, x̂)²\nlines:   r²_(y|x) = r²_(x|y) = r² = byx · bxy',
    after: 'What changes: for the lines the coefficient of determination is the same in both directions, r², because r is symmetric in X and Y. For the parabolas it is not: R²_(y|x) measures how well a function of x predicts y, R²_(x|y) how well a function of y predicts x, and a relation can be a good function in one direction and a poor one in the other (a U shape is a function of x but not of y). The identity of the geometric mean does not carry over: the product of the two linear coefficients is neither of the two R².',
    chartTitle: (names) => `The two parabolas: ${names.y} on ${names.x} and ${names.x} on ${names.y}, with the two lines`,
    tableTitle: 'The two directions',
    cols: { direction: 'Direction', line: 'r² of the line', parabola: 'R² of the parabola', coef: 'Parabola' },
    rows: { yx: 'Y on X', xy: 'X on Y' },
    result: (two) => (two.yx.identifiable && two.xy.identifiable ? `The two lines have the same r² = ${EN.num(two.yx.r2, 4)}; the two parabolas have R² = ${EN.num(two.yx.R2, 4)} (y on x) and ${EN.num(two.xy.R2, 4)} (x on y). The product of the linear coefficients of the two parabolas is ${EN.num(two.yx.coef.b * two.xy.coef.b, 4)}: not r², not R².` : 'In one of the two directions the variable takes fewer than three distinct values: that parabola is not unique.'),
  },
  determination: {
    paras: [
      'The definitions of Homework #8 carry over unchanged. With an intercept in the model, SST = SSR + SSE: the total variation of y splits into the part the fit explains and the residual part. Proof: y - ȳ = (ŷ - ȳ) + e, and Σ (ŷ_i - ȳ) e_i = 0, because e is orthogonal to every column of X (the normal equations), so to ŷ, and to the constant column, so Σ e_i = 0. Then R² = SSR/SST = 1 - SSE/SST, the share of the variance explained by the parabola.',
      'The same orthogonality gives a second reading: Σ (y_i - ȳ)(ŷ_i - ȳ) = Σ (ŷ_i - ȳ)² = SSR, so the squared correlation between y and the fitted values is SSR²/(SST · SSR) = R². R² is a squared correlation, but between y and ŷ, not between y and x: the multiple correlation of y with (x, x²). Geometrically it is the squared cosine of the angle between the centred y and its projection on the plane spanned by the centred x and x².',
    ],
    formulas: 'SST = Σ (y_i - ȳ)²,   SSR = Σ (ŷ_i - ȳ)²,   SSE = Σ (y_i - ŷ_i)²\nSST = SSR + SSE   (needs the intercept)\nR² = SSR/SST = 1 - SSE/SST = corr(y, ŷ)²',
    differencesTitle: 'What changes from the line',
    differences: [
      'It is not the square of corr(X, Y). For the line ŷ = a + b x is a linear function of x, so corr(y, ŷ)² = corr(y, x)² = r². For the parabola ŷ is not a linear function of x, and R² = corr(y, ŷ)² differs from r².',
      'It is never smaller. The line is the parabola with c = 0, so the parabola minimises F over a larger set: SSE of the parabola ≤ SSE of the line, R² ≥ r². A model with more coefficients always explains at least as much, even when the extra coefficient is noise: this is why 2.6 needs the F test and the adjusted R².',
      'It is not symmetric in X and Y: 2.3.',
      'It is unchanged by changes of units of either variable (x → αx + β, y → γy + δ, α, γ ≠ 0), as r²: the plane spanned by 1, x and x² does not change.',
      'It measures the fit of a family of curves, not the strength of a relation. Y = X² on -3, ..., 3 has r = 0 and R² = 1: a perfect relation that the line does not see at all.',
      'Without the intercept the decomposition fails, and the R² that some programs print (Σ ŷ²/Σ y², uncentred) is another number, not comparable with r².',
    ],
    chartTitle: (names) => `The residuals of the line and of the parabola against ${names.x}`,
    chartNote: 'If the residuals of the line follow a curve, the line has missed a curvature that the parabola takes away: the residuals of the parabola should look like noise around 0.',
    tableTitle: 'The decomposition of the variance, line and parabola',
    cols: { part: 'Part', line: 'Line', parabola: 'Parabola' },
    rows: { sst: 'SST, total', ssr: 'SSR, explained', sse: 'SSE, residual', R2: 'SSR/SST', oneMinus: '1 - SSE/SST', corr: 'corr(y, ŷ)²', adj: 'Adjusted R²' },
    result: (q, facts) => `${q.identifiable ? `Here r² = ${EN.num(q.r2, 6)} and R² = ${EN.num(q.R2, 6)}; corr(y, ŷ)² = ${EN.num(q.fitCorr2, 6)} for the parabola.` : 'Here the parabola is not unique, and R² = r².'} On Y = X², x = -3, ..., 3: r² = ${EN.num(facts.square.r2, 4)}, R² = ${EN.num(facts.square.R2, 4)}.`,
  },
  equality: {
    theorem: 'Theorem. When x takes at least three distinct values, R² of the parabola equals r² of the line exactly when the coefficient c of the parabola is 0, that is, when the residuals of the line are uncorrelated with x². In general',
    formulas: 'R² = r² + (1 - r²) ρ²,   ρ = corr(e, w) = the partial correlation of y and x² given x\n  e = the residuals of y on (1, x),   w = the residuals of x² on (1, x)\nR² = r²   <=>   ρ = 0   <=>   ĉ = 0   <=>   Σ e_i x_i² = 0',
    proof: [
      'Proof. The parabola projects y on the plane of 1, x and x², the line on the plane of 1 and x. Split the larger one into the smaller plus the direction w, the part of x² orthogonal to 1 and x (the orthogonal polynomial p_2 of 2.2). The projection on the larger is the projection on the smaller plus the projection on w, so SSE_parabola = SSE_line - (e · w)²/|w|², because e is what is left of y after the line, and its part along w is what the parabola removes in addition.',
      'Dividing by SST: R² - r² = (e · w)²/(|w|² SST) = (1 - r²) (e · w)²/(|e|² |w|²) = (1 - r²) ρ², since |e|² = SSE_line = (1 - r²) SST. So R² - r² ≥ 0, with equality exactly when e · w = 0. And ĉ is the coefficient of w in the projection, (e · w)/|w|², so ĉ = 0 is the same condition. Since e is orthogonal to 1 and x, e · w = e · x² = Σ e_i x_i².',
    ],
    casesTitle: 'When it happens',
    cases: [
      'The points lie on a line: e = 0, ρ = 0, R² = r² = 1.',
      'x takes only two distinct values (Anscombe IV): on the data x² is a linear function of x, w = 0, the parabola is the line and is not even unique.',
      'The residuals of the line happen to be orthogonal to x²: a coincidence of the sample, or a construction (the button of the next box takes the part of y along w away, and R² = r² comes out exact).',
      'Never by chance with real data: if the true relation is a line plus noise, ĉ is a continuous random variable, and it is 0 with probability 0. R² exceeds r² by a little, (1 - r²)/(n - 2) on average under the null hypothesis, and the F test of 2.6 tells whether the excess is more than that.',
      'With x symmetric around its mean, Σ (x_i - x̄)³ = 0: (x - x̄)² is already orthogonal to x - x̄, w is simply (x - x̄)² minus its mean, and the parabola written in powers of x - x̄ has exactly the slope of the line. Then R² = r² means Σ e_i (x_i - x̄)² = 0: the residuals of the line show no curvature at all. This is the case where the line is blindest to a curvature, because a symmetric U adds nothing to the slope.',
      'Another reading: R² is the largest squared correlation between y and any combination b x + c x², reached by the parabola; r² is the value for c = 0. They coincide when c = 0 is already the best.',
    ],
    tableTitle: 'The theorem on every dataset of the page',
    cols: { dataset: 'Dataset', n: 'n', r2: 'r²', R2: 'R²', gap: 'R² - r²', partial: 'ρ', p: 'F test p', exact: 'Exact' },
    tableNote: (label) => `ρ: the partial correlation of y and x² given x; F test p: of c = 0 (2.6); exact: the two identities corr(y, ŷ)² = R² and R² = r² + (1 - r²)ρ², checked in exact arithmetic. The dataset chosen is ${label}.`,
    singular: 'X\'X singular',
    result: (rows) => `On ${rows.length} datasets the identity R² = r² + (1 - r²)ρ² holds in exact arithmetic on ${rows.filter((r) => r.decomposition).length} (the others: ${rows.filter((r) => r.decomposition === null).length} with X'X singular, where R² = r² by the second case). The gap R² - r² ranges from ${EN.sig(Math.min(...rows.map((r) => r.gap ?? 0)), 2)} to ${EN.num(Math.max(...rows.map((r) => r.gap ?? 0)), 3)}.`,
  },
  tryEquality: {
    intro: [
      `A simulated parabola, y = 1 + x/2 + c x² + σ Z, to see the theorem at work. With the x symmetric around 0 and c = 0 the line is the right model and R² exceeds r² only by noise. Move c away from 0: R² grows, r² does not, because the line cannot see a symmetric curvature. Then move the x to the right: on [${SHIFTS[SHIFTS.length - 1] - 1}, ${SHIFTS[SHIFTS.length - 1] + 1}] x² is almost a linear function of x, so the line catches most of the curvature and r² comes back close to R².`,
      'The button takes away from y its part along w (the orthogonal polynomial p_2): what is left has ĉ = 0, and R² = r². The comparison is done also in exact arithmetic: the difference is as small as the rounding of the data allows, of the order of the last digit.',
    ],
    cLabel: (v) => `Curvature c: ${EN.num(v, 1)}`,
    sigmaLabel: (v) => `Noise σ: ${EN.num(v, 2)}`,
    shiftLabel: (v) => `x uniform on [${EN.num(v - 1, 2)}, ${EN.num(v + 1, 2)}]`,
    nLabel: (v) => `Points: ${EN.int(v)}`,
    flatOn: 'Give back the part along p_2',
    flatOff: 'Take away the part along p_2',
    scatterTitle: (flat) => (flat ? 'The sample without its part along p_2: line and parabola coincide' : 'The sample, with the line and the parabola of least squares'),
    curveTitle: 'R² and r² as the curvature c goes from -2 to 2, the other settings as chosen',
    readout: (q, e) => (q.identifiable ? `r² = ${EN.num(q.r2, 6)}, R² = ${EN.num(q.R2, 6)}, R² - r² = ${EN.sig(q.gap, 3)}; partial correlation ρ = ${EN.num(q.partial, 4)}; ĉ = ${EN.sig(q.coef.c, 4)}, F test of c = 0: p = ${EN.p(q.pF, q.log10pF)}.${e && e.ok ? ` Exact arithmetic: R² - r² = ${EN.sig(e.gapDouble, 3)}.` : ''}` : 'The parabola is not unique.'),
  },
  inference: {
    paras: [
      'Is the parabola better than the line, or does R² grow only because there is one more coefficient? The two models are nested (the line is the parabola with c = 0), and the question is the test of H0: c = 0 in y = a + b x + c x² + ε with ε normal, independent, of constant variance. The reduction of the residual sum of squares, divided by the residual variance of the larger model, has Fisher\'s F law with 1 and n - 3 degrees of freedom; with one coefficient it is the square of the t statistic of ĉ.',
      'The adjusted R² (Ezekiel, 1930) corrects R² for the degrees of freedom: it divides SSE and SST by n - p - 1 and n - 1 instead of n, so it grows only when the new coefficient reduces SSE by more than its share. Higher degrees continue the same story: R² never decreases with the degree, and with n distinct x a polynomial of degree n - 1 passes through every point, R² = 1 and nothing explained. The F test of each degree against the previous one, the adjusted R² and the criteria of Akaike and Schwarz are the brakes.',
    ],
    formulas: 'F = (SSE_line - SSE_parabola) / (SSE_parabola / (n - 3))  ~  F(1, n - 3)  under H0: c = 0\nF = t²,  t = ĉ / SE(ĉ)\nadjusted R² = 1 - (1 - R²) (n - 1)/(n - p - 1),   p = number of regressors (2 for the parabola)\nAIC = n ln(SSE/n) + 2(p + 1),   BIC = n ln(SSE/n) + (p + 1) ln n',
    degreesTitle: (names) => `R² and adjusted R² of the polynomials of ${names.y} on ${names.x}, by degree`,
    fitTitle: (d) => `The polynomials of least squares, from degree 1 to degree ${d}`,
    fitNote: 'The player goes through the degrees one at a time: the step is the degree.',
    tableTitle: 'Every degree',
    cols: { degree: 'Degree', r2: 'R²', adj: 'Adjusted R²', s: 'Residual standard deviation', F: 'F against degree - 1', p: 'p', aic: 'AIC', bic: 'BIC' },
    result: (q, rows) => {
      const best = rows.reduce((a, r) => (Number.isFinite(r.adjR2) && r.adjR2 > a.adjR2 ? r : a), rows[0]);
      const bic = rows.reduce((a, r) => (r.bic < a.bic ? r : a), rows[0]);
      return `${q.identifiable && q.df > 0 ? `For the parabola: F = ${EN.num(q.F, 3)} on 1 and ${EN.int(q.df)} degrees of freedom, p = ${EN.p(q.pF, q.log10pF)} (${q.pF < SIGNIFICANCE ? 'c = 0 rejected at 5%: the curvature is real' : 'c = 0 not rejected: the curvature is within the noise'}); adjusted R² ${EN.num(q.adjLine, 4)} for the line and ${EN.num(q.adjParabola, 4)} for the parabola. ` : ''}Over the degrees from 1 to ${rows[rows.length - 1].degree}, R² goes from ${EN.num(rows[0].r2, 4)} to ${EN.num(rows[rows.length - 1].r2, 4)}; the adjusted R² is largest at degree ${best.degree}, BIC is smallest at degree ${bic.degree}.`;
    },
  },
  numerics: {
    paras: [
      'On paper the normal equations are the solution. On a computer they are a trap: X\'X holds sums up to x⁴, and its condition number, the ratio of its largest to its smallest eigenvalue, is the square of that of X. The relative error of a solution computed in floating point can be as large as the condition number times the unit roundoff of doubles, about 1.1 × 10^-16: about log10 κ of the 16 digits can be lost. When the x lie far from 0 the columns 1, x and x² are almost parallel, the condition number explodes, and beyond 10^16 the bound promises no correct digit at all.',
      'The remedies are three, and the page uses them all. Centre and scale x before building the columns (u = (x - x̄)/s), which removes the near parallelism. Never form X\'X: solve the least squares problem with the QR factorisation of X, by Householder\'s reflections (Golub, 1965), whose error depends on the condition number of X, not of its square. Or use the orthogonal polynomials of 2.2 (Forsythe, 1957), for which the matrix is diagonal. Then check the result without rounding: the data are decimal numbers, so fractions of integers, and the normal equations can be solved exactly with integers of any length.',
    ],
    formulas: 'κ(X\'X) = κ(X)²,   relative error up to about κ · u,   u = 2^-53 ≈ 1.1 × 10^-16\nX = QR (Householder):  min |y - Xβ|² = min |Q\'y - Rβ|²  =>  Rβ = (Q\'y)_(1..3)\nexact:  β = adj(M) v / det M,   M = X\'X,  v = X\'y  (integers, after scaling)',
    tableTitle: 'Anscombe II with an offset added to x: the correct digits of R² of the parabola, by three methods',
    cols: { offset: 'Offset', kappaRaw: 'κ(X\'X)', normal: 'Normal equations', rawQr: 'QR', centred: 'QR, x centred' },
    tableNote: (exact, kappa) => `The correct digits are -log10 of the relative error from the exact value, R² = ${exact}..., the same for every offset; 16 means the nearest double. The first two columns use x as given; with x centred and scaled κ(X'X) is ${EN.num(kappa, 2)} at every offset.`,
    singularValue: 'singular',
    after: (rows, r2, maxUlps) => `With x as given, the normal equations lose the curvature: at an offset of ${EN.power(rows[2].offset)} R² is already ${EN.exact(rows[2].normal)} instead of ${EN.num(rows[2].exact, 12)}, at ${EN.power(rows[3].offset)} it falls to ${EN.num(rows[3].normal, 6)}, the r² of the line (${EN.num(r2, 6)}): the curvature has been lost in the rounding. QR on the raw x holds longer, but at ${EN.power(rows[4].offset)} the column x² is lost in the rounding of x and the problem looks singular. QR on the centred and scaled x ${maxUlps === 0 ? 'gives the double nearest to the exact value' : `stays within ${EN.int(maxUlps)} units in the last place of the exact value`} at every offset: the condition number of the centred problem does not depend on the offset at all.`,
    exactTitle: 'The dataset chosen, in exact arithmetic',
    exact: (e, q, ulps) => (e.ok ? `R² = ${e.R2text}... and r² = ${e.r2text}... (fractions of ${e.digits.num} digits over ${e.digits.den}); corr(y, ŷ)² = R² exactly: ${e.fitEqual ? 'yes' : 'no'}; R² = r² + (1 - r²)ρ² exactly: ${e.decompositionEqual ? 'yes' : 'no'}; the R² of the page (QR in floating point) is ${ulps === 0 ? 'the double nearest to the exact value' : `${EN.int(ulps)} units in the last place from it`}.` : e.reason === 'singular' ? `X'X is singular (det = 0): x takes fewer than three distinct values. r² = ${e.r2text}... exactly, and R² = r².` : 'One of the columns is constant: no regression.'),
    note: 'The exact values come from the decimal digits of the data as the program holds them (8.04 is 804/100, not the binary number nearest to it), so they are the exact answers for those data. The logarithms of NSL-KDD are computed by the browser, and Math.log10 may round the last binary digit differently from one engine to another: on those data the last exact digits can change from one browser to another, while the checks, which compare each result with the exact one on the same data, do not.',
  },
  checks: {
    intro: 'Every number of the page is checked against an independent reference: the laboratory against a Python reading of the original conn.log files; the generator, the paths, the repetitions, the streams of 1.6, the samples of 1.9 and the simulated parabola against an independent port in Python of the same algorithms; the identities of 1.B against Python\'s exact fractions (Lagrange and Cauchy-Binet), the products, the norms, the power means, the detector and the attack against NumPy, the law of r against SciPy\'s Beta law and Young against mpmath; the laws against SciPy 1.17.1 and mpmath (Kolmogorov\'s exact law also against Durbin\'s matrix computed again at 40 digits, where SciPy uses an approximation above 140 observations); the tests against SciPy\'s kstest and the formulas written again in NumPy; the parabolas against the normal equations solved on Python\'s exact fractions and NumPy\'s polyfit; the normal equations of 2.7 against the same operations in Python and the condition numbers against numpy.linalg.cond.',
    summary: (ok, total) => `${ok} of ${total} checks passed`,
    details: (n) => `The ${n} checks, one by one`,
    cols: { check: 'Check', expected: 'Expected', actual: 'Obtained', result: 'Result' },
    groups: { data: 'The data', process: 'The process and its simulations', laws: 'The laws', tests: 'The tests', inequalities: 'The inequalities (1.B)', regression: 'The parabola', exact: 'Exact arithmetic', numerics: 'The methods of computation', generator: 'The generator' },
    ok: 'passed',
    failed: 'failed',
  },
  tests: {
    intro: 'Every test of the page in one table, at the level 5%. The last column says what to expect: "accept" when the hypothesis is true by construction (a rejection is then an error of the first kind, which happens 1 time in 20), "reject" when it is false by construction, "depends" for real data or the reader\'s choices.',
    cols: { subject: 'What', hypothesis: 'Null hypothesis', statistic: 'Statistic', p: 'p-value', verdict: 'At 5%', expected: 'Expected' },
    verdicts: { reject: 'rejected', accept: 'not rejected' },
    expected: { accept: 'accept', reject: 'reject', depends: 'depends' },
    rows: {
      gapsKs: { subject: 'Gaps of the path (1.3)', hypothesis: 'X_i ~ Exp(λ)' },
      gapsLb: { subject: 'Gaps of the path (1.3)', hypothesis: 'no autocorrelation up to lag 10' },
      uniform: { subject: 'Arrivals of the path given N(T) (1.5)', hypothesis: 'T_i/T uniform on (0, 1)' },
      order: (k) => ({ subject: `T_${k} in the repetitions (1.4)`, hypothesis: `T_${k} ~ Gamma(${k}, λ)` }),
      bonferroni: (n) => ({ subject: `All ${n} orders together (1.4)`, hypothesis: 'every T_k ~ Gamma(k, λ) (Bonferroni)' }),
      counts: { subject: 'N(T) in the repetitions (1.5)', hypothesis: 'N(T) ~ Poisson(λT)' },
      dispersion: { subject: 'N(T) in the repetitions (1.5)', hypothesis: 'variance = mean (index of dispersion)' },
      merged: { subject: 'Sum of two streams (1.6)', hypothesis: 'gaps ~ Exp(λ_1 + λ_2)' },
      share: { subject: 'Sum of two streams (1.6)', hypothesis: 'each arrival an attack with probability λ_2/(λ_1 + λ_2)' },
      first: { subject: 'First arrivals, repetitions (1.6)', hypothesis: 'P(first is an attack) = λ_2/(λ_1 + λ_2)' },
      randomCorr: { subject: 'Random thinning, repetitions (1.6)', hypothesis: 'kept and left counts uncorrelated' },
      regularCorr: { subject: 'One every n, repetitions (1.6)', hypothesis: 'kept and left counts uncorrelated' },
      randomThin: { subject: 'Random thinning (1.6)', hypothesis: 'kept gaps ~ Exp(pλ)' },
      regularThin: { subject: 'One every n (1.6)', hypothesis: 'kept gaps ~ Exp(pλ)' },
      lab: (name) => ({ subject: `${name} (1.7)`, hypothesis: 'gaps exponential, rate estimated (Lilliefors)' }),
      rLaw: (n) => ({ subject: `r of ${n} independent pairs, repetitions (1.9)`, hypothesis: 'r follows the exact law (Fisher, 1915)' }),
      chosenF: (label) => ({ subject: `${label} (2.6)`, hypothesis: 'c = 0: the parabola adds nothing to the line' }),
      F: (name) => ({ subject: `${name} (2.5)`, hypothesis: 'c = 0' }),
    },
    statistic: { D: 'D', Q: 'Q', X2: 'χ²', Dd: 'D', z: 'z', r: 'r', F: 'F', pmin: 'min p' },
    pending: 'The rows of the laboratory arrive when Lilliefors\' p-values are simulated.',
  },
  history: {
    intro: "The assignment meets three lines of history: the law of rare events, which became the model of arrivals and of the traffic of networks; the inequalities of Cauchy-Schwarz and Hölder, born for sums and integrals and become the geometry of the spaces of functions; the least squares, which from a line became any polynomial.",
    items: [
      { year: '1773', title: 'Lagrange: an identity on pyramids', text: 'Studying triangular pyramids, Lagrange writes the identity (a² + b² + c²)(x² + y² + z²) - (ax + by + cz)² = (ay - bx)² + (bz - cy)² + (cx - az)²: the third proof of 1.8, in three dimensions.' },
      { year: '1805-1809', title: 'Legendre and Gauss: least squares', text: 'Legendre publishes the method of least squares in 1805 to fit the orbits of comets; Gauss justifies it in 1809 with the normal law of the errors. The normal equations are theirs.' },
      { year: '1812', title: 'Binet and Cauchy: the product of determinants', text: 'On 30 November 1812 Binet and Cauchy present to the Institut de France, each on his own, the theorem on the determinant of a product of matrices: the Cauchy-Binet formula, which in 1.9 writes 1 - r² as a sum of areas of triangles.' },
      { year: '1815', title: 'Gergonne: polynomials and their design', text: 'Gergonne studies least squares with polynomials and how to choose the points where to measure: the first paper on the design of experiments for polynomial regression.' },
      { year: '1821', title: 'Cauchy: the inequality for sums', text: 'In Note II of his "Cours d\'analyse" Cauchy proves |Σ a_i b_i| ≤ √(Σ a_i²) √(Σ b_i²) for finite sums, with Lagrange\'s identity.' },
      { year: '1837', title: 'Poisson: the law of rare events', text: 'In his "Recherches sur la probabilité des jugements" Poisson obtains the law that bears his name as the limit of the binomial with many trials and a small probability: the limit of "Try it: building the process".' },
      { year: '1859', title: 'Bunyakovsky: the integrals', text: 'Bunyakovsky proves the form for integrals, (∫ f g)² ≤ ∫ f² ∫ g², in a memoir of the Academy of Sciences of Saint Petersburg: in Russia and elsewhere the inequality bears his name too.' },
      { year: '1885-1888', title: 'Schwarz: the discriminant', text: 'In a paper on surfaces of least area, written for the seventieth birthday of Weierstrass and printed in the acts of the Finnish Society of Sciences, Schwarz finds the form for double integrals again, with the proof of the discriminant, the first of 1.8.' },
      { year: '1888-1889', title: 'Rogers and Hölder', text: 'Rogers publishes the inequality with conjugate exponents in 1888, in the Messenger of Mathematics; Hölder finds it again a year later in the Göttinger Nachrichten, from an inequality for convex functions that anticipates Jensen\'s, and cites Rogers. The name that stayed is Hölder\'s.' },
      { year: '1896', title: 'Minkowski: the geometry of numbers', text: 'In the "Geometrie der Zahlen" Minkowski studies convex bodies and the distances they define; the triangle inequality of ‖·‖_p, which makes it a norm, bears his name.' },
      { year: '1898', title: 'Bortkiewicz: the horse kicks', text: 'Bortkiewicz fits the deaths by horse kicks in the corps of the Prussian army over twenty years with the Poisson law: the "law of small numbers", the first data that follow it.' },
      { year: '1900', title: 'Pearson: the χ² test', text: 'Karl Pearson introduces the χ² test of goodness of fit, used here on the counts N(T).' },
      { year: '1901', title: 'Lyapunov: the moments', text: 'In his proof of the central limit theorem Lyapunov uses the inequality between moments, (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r) for p < r: the power means of 1.10.' },
      { year: '1903-1909', title: 'Lundberg and Erlang: the process in time', text: 'Lundberg models the claims of an insurer as a Poisson process in time (1903); Erlang, an engineer of the Copenhagen Telephone Company, the calls reaching an exchange (1909). The Gamma law of the arrival times with whole shape is named after him.' },
      { year: '1908', title: 'Student: the law of r guessed', text: 'In "The probable error of a correlation coefficient" Student studies r in small samples, also drawing them by hand from real data, and guesses its density when the true correlation is zero, proportional to (1 - r²)^((n - 4)/2): the one of 1.9.' },
      { year: '1910', title: 'Rutherford and Geiger: the α particles', text: 'The counts of the α particles emitted by polonium in intervals of 7.5 seconds follow the Poisson law: physics finds the process in nature.' },
      { year: '1910', title: 'Riesz: the L^p spaces', text: 'Riesz introduces the spaces of the functions with |f|^p integrable, writes Hölder with 1/p + 1/q = 1 and shows that the continuous linear functionals on L^p are represented by the functions of L^q: the duality that in 1.10 finds the worst attack.' },
      { year: '1912', title: 'W. H. Young: the inequality of products', text: 'In a note to the Royal Society on Fourier series William Henry Young proves a b ≤ ∫_0^a φ + ∫_0^b φ^(-1) for an increasing function φ: with φ(t) = t^(p-1) it is the Young inequality of 1.10, with the areas of "Try it: Young and the ℓ^p balls".' },
      { year: '1915', title: 'Fisher: the exact law of r', text: 'With a geometric argument in the space of n dimensions Fisher obtains the law of r for every true correlation ρ; with ρ = 0 it is the one Student guessed, put to the test in 1.9.' },
      { year: '1921-1930', title: 'Wright and Ezekiel: R² and its correction', text: 'Sewall Wright calls the square of the correlation the "coefficient of determination" (1921); Ezekiel (1930) introduces the adjustment for the degrees of freedom that bears his name.' },
      { year: '1925-1934', title: 'Fisher and Snedecor: the F law', text: 'Fisher\'s analysis of variance compares the reductions of the sum of squares; Snedecor tabulates the law and calls it F after Fisher (1934). The test of c = 0 is one of its simplest cases.' },
      { year: '1933', title: 'Kolmogorov and Smirnov', text: 'Kolmogorov finds the limit law of the largest distance between the empirical and the true distribution function; Smirnov (1939) extends it. Durbin (1973) gives the exact law for every n, computed here as Marsaglia, Tsang and Wang wrote it (2003).' },
      { year: '1943-1955', title: 'Palm and Khintchine: superposition', text: 'Palm (1943) and Khintchine (1955) prove that the superposition of many independent sparse streams tends to a Poisson process: why the merged traffic of 1.7 gets closer to it.' },
      { year: '1957-1965', title: 'Forsythe and Golub: computing it right', text: 'Forsythe fits polynomials with orthogonal polynomials generated by a recurrence (1957); Golub solves least squares with Householder\'s QR (1965). The normal equations stop being the way to compute.' },
      { year: '1967-1969', title: 'Lilliefors: estimated parameters', text: 'Lilliefors shows that the KS test with parameters estimated from the data needs its own law, and tabulates it by simulation, for the normal law (1967) and for the exponential (1969): the p-values of 1.7.' },
      { year: '1995', title: 'Paxson and Floyd: the failure of Poisson modelling', text: '"Wide area traffic: the failure of Poisson modeling": the arrivals of user sessions are close to Poisson, the connections and packets inside them come in bursts at many time scales. Since then a test of the gaps is a test of the nature of the traffic.' },
      { year: '2015', title: 'Goodfellow, Shlens and Szegedy: adversarial examples', text: '"Explaining and harnessing adversarial examples": the fragility of neural networks to small changes of the input is explained by their nearly linear behaviour, and the move -ε sign(w), the "fast gradient sign method", is the case p = ∞ of Hölder\'s duality.' },
    ],
    after: 'In security the Poisson process is the null hypothesis of every detector of rates: an alarm on the number of failed logins, a threshold on the connections per second, a test of the regularity of a scanner. The parabola is the first step beyond the line in modelling a relation between two measures of the traffic: what it adds can be tested, and its R² read for what it is. And Hölder\'s duality measures attacks: how far an adversary with a budget ε in a norm can move the score of a linear model is ε times the dual norm of the weights, and for a linear model being robust means keeping that norm small.',
  },
  conclusion: {
    paras: (f) => [
      `Exercise 1. The Poisson process was simulated in three ways that follow its three definitions, and their counts and gaps cannot be told apart (the χ² of their counts gives p = ${listOf(f.methods.map((m) => EN.p(m.fit.p, m.fit.log10p)), 'and')}). In the path of the page the ${EN.int(f.path.n)} gaps have mean ${EN.num(f.path.mean, 4)} against 1/λ = ${EN.num(1 / f.lambda, 4)} and coefficient of variation ${EN.num(f.path.cv, 3)}; the KS test against Exp(λ) gives p = ${EN.p(f.path.ks.p, f.path.ks.log10p)}. The arrival times of ${EN.int(f.R)} repetitions follow Gamma(k, λ) for every k (Bonferroni p = ${EN.p(f.bonferroni)}), the counts follow Poisson(λT) with index of dispersion ${EN.num(f.dispersion, 3)}. Each theoretical law was proved: the gaps from the independence of the increments, the arrival times in three ways, the counts by duality, the uniform arrivals from the joint density.`,
      `Superposition and thinning keep the process Poisson, provided that the thinning is random: one packet every ${EN.int(f.every)} gives gaps with coefficient of variation ${EN.num(f.cvRegular, 3)} and counts correlated ${EN.num(f.corrRegular, 3)}. The real arrivals of the laboratory are not Poisson, for reasons that can be read in the data: the benign hosts by their pauses and timeouts (coefficient of variation up to ${EN.num(f.lab.cvMax, 2)}), the scanner by its bursts with -T4 (${EN.num(f.lab.t4.cv, 2)}) and by its clock with -T1 (${EN.num(f.lab.t1.cv, 2)}). Merged, the twenty hosts come close to Poisson while all are active (${EN.num(f.lab.active.cv, 3)}), as Palm and Khintchine predict, and move away from it when they end one after another. A test of the gaps tells a stealthy scanner from random traffic of the same rate.`,
      `Exercise 1.B. The Cauchy-Schwarz inequality was proved in three ways, with the case of equality: the discriminant of ‖x - t y‖², the orthogonal projection and Lagrange's identity. On the centred vectors it says that r is the cosine of an angle, so it lies in [-1, 1] and it is ±1 only for aligned points; with the Cauchy-Binet identity, 1 - r² is the sum of the squares of the areas of the triangles of the points divided by n S_xx S_yy, checked in exact arithmetic on the four sets of Anscombe. The exact law of r for independent pairs, uniform for n = 4, stands the KS test (${EN.int(f.rLaw.R)} repetitions, p = ${EN.p(f.rLaw.ks.p, f.rLaw.ks.log10p)}). Hölder's inequality was proved through Young's, with the dual vector of the case of equality, Minkowski, Lyapunov and the comparison of the norms. The duality gives the worst attack on a linear detector${f.inequality ? `: with the fourteen columns of NSL-KDD and ε = 0.5 standard deviations the move in the ∞ norm lets ${EN.pct(f.inequality.full[0].half)} of the detected attacks through, the one in the 2 norm ${EN.pct(f.inequality.full[1].half)}` : ''}.`,
      `Exercise 2. On ${f.label}, the line explains r² = ${EN.num(f.r2, 4)} of the variance, the parabola R² = ${EN.num(f.R2, 4)}${f.pF !== null ? `, and the F test of c = 0 gives p = ${EN.p(f.pF, f.log10pF)}` : ''}. R² of the parabola is a squared correlation, but between y and the fitted values, not between y and x: it is never smaller than r², it is not symmetric in X and Y, and it equals r² exactly when the residuals of the line are uncorrelated with x², by the identity R² = r² + (1 - r²)ρ², checked in exact arithmetic on every dataset of the page. Computed through the normal equations it loses its digits as soon as x moves away from 0; QR on the centred x keeps all of them.`,
      `All ${f.checks} checks agree with SciPy, mpmath, NumPy, Python's exact fractions and an independent port of the generator.`,
    ],
  },
  legends: {
    path: 'N(t), the count',
    arrivals: 'arrivals',
    mean: 'λt, the mean',
    gapsBars: 'gaps (density)',
    expDensity: 'Exp(λ) density',
    ecdf: 'empirical distribution function',
    ks: 'KS distance D',
    quantiles: 'gaps against quantiles',
    diagonal: 'diagonal y = x',
    memoryShift: (f, lambda, F) => (f === 0 ? 's = 0' : `s = ${F.plain(f)}/λ = ${F.sig(f / lambda, 3)} s`),
    memoryTheory: 'e^(-λt)',
    orderBars: (k) => `T_${k} (density)`,
    gammaDensity: (k) => `Gamma(${k}, λ) density`,
    normalApprox: 'normal law, same mean and variance',
    countBars: 'counts (share)',
    poissonPmf: 'Poisson probabilities',
    windowBars: 'windows (share)',
    gridBars: 'counts of the grid (share)',
    binomialPmf: 'binomial probabilities',
    tv: 'total variation of the count',
    barbourHall: 'Barbour-Hall bound',
    gapDistance: 'KS distance of the gaps',
    benign: 'benign traffic',
    attack: 'attack',
    merged: 'sum',
    randomThin: 'random thinning',
    regularThin: 'one every n',
    labBars: 'real gaps (density)',
    labExp: 'exponential, same mean',
    labRate: 'arrivals per second',
    labMeanRate: 'mean rate',
    points: 'points',
    line: 'line of least squares',
    parabola: 'parabola of least squares',
    centre: 'centre (x̄, ȳ)',
    parabolaYx: 'parabola y on x',
    parabolaXy: 'parabola x on y',
    lineYx: 'line y on x',
    lineXy: 'line x on y',
    residualsLine: 'residuals of the line',
    residualsParabola: 'residuals of the parabola',
    zero: 'zero',
    R2: 'R² of the parabola',
    r2: 'r² of the line',
    adjR2: 'adjusted R²',
    polynomial: 'polynomial of least squares',
    vectorX: 'vector x',
    vectorY: 'vector y',
    projection: 'projection t* y',
    residualZ: 'z = x - t* y, orthogonal to y',
    span: 'line of y',
    parallelogram: 'parallelogram of x and y',
    angle: 'angle θ',
    qCurve: 'q(t) = ‖x - t y‖²',
    qMinimum: 'minimum ‖z‖² at t*',
    qStart: 'q(0) = ‖x‖²',
    rBars: (n) => `r of ${n} pairs (density)`,
    rDensity: (n) => `exact density of r, n = ${n}`,
    rNormal: (n) => `normal N(0, 1/${n - 1})`,
    triangles: 'triangles',
    largest: 'largest triangle',
    meanColumn: (c) => (['duration', 'src_bytes', 'dst_bytes'].includes(c) ? `log10(1 + ${c})` : c),
    holderPair: 'bytes sent and received (log)',
    holderPartner: 'x and the partner |x|^(p0 - 1)',
    holderBound: "Hölder's bound 1",
    youngCurve: 'curve s = t^(p-1)',
    youngLeft: 'a^p/p, under the curve',
    youngRight: 'b^q/q, left of the curve',
    youngRectangle: 'rectangle a b',
    ballP: 'unit sphere of ℓ^p',
    ballQ: 'unit sphere of ℓ^q',
    dual: 'dual y* and line y*·z = 1',
    normalRecords: 'normal connections',
    attackRecords: 'attacks',
    boundary: 'threshold s(z) = 0',
    strip: 'alarms undone by a move of size ε',
    ball: 'ℓ^p ball of radius ε',
    move: 'worst move δ*',
    evasionPair: (p) => `p = ${p === Infinity ? '∞' : p}, 2 columns`,
    evasionFull: (p) => `p = ${p === Infinity ? '∞' : p}, 14 columns`,
  },
  tips: {
    arrival: (i, t, gap) => `Arrival ${EN.int(i)} at t = ${EN.num(t, 3)} s, ${EN.num(gap, 3)} s after the one before`,
    bar: (from, to, count, share) => `From ${EN.sig(from, 3)} to ${EN.sig(to, 3)}: ${EN.int(count)} values (${EN.pct(share)})`,
    count: (k, count, total, expected) => `N = ${EN.int(k)}: ${EN.int(count)} times out of ${EN.int(total)} (${EN.pct(total ? count / total : 0)}); expected ${EN.pct(expected)}`,
    ecdf: (x, Fn, F) => `x = ${EN.sig(x, 4)}: empirical ${EN.num(Fn, 4)}, theoretical ${EN.num(F, 4)}, difference ${EN.num(Fn - F, 4)}`,
    qq: (i, q, x) => `Value ${EN.int(i)}: theoretical quantile ${EN.sig(q, 4)}, gap ${EN.sig(x, 4)}`,
    memoryPart: (f, v) => `${f === 0 ? 's = 0' : `s = ${EN.plain(f)}/λ`}: ${EN.num(v, 3)}`,
    memory: (t, parts, theory) => `t = ${EN.sig(t, 3)} s: ${parts.join('; ')}${theory !== null ? `; e^(-λt) = ${EN.num(theory, 3)}` : ''}`,
    distances: (p, n, tv, bound, gap) => `p = ${EN.plain(p)} (${EN.int(n)} steps)${tv !== null ? `: total variation ${EN.sig(tv, 3)}` : ''}${bound !== null ? `, bound ${EN.sig(bound, 3)}` : ''}${gap !== null ? `, gaps ${EN.sig(gap, 3)}` : ''}`,
    merged: (i, t, attack) => `Arrival ${EN.int(i)} of the sum at t = ${EN.num(t, 3)} s: ${attack ? 'an attack' : 'benign'}`,
    thin: (random, kept, rest, w) => `${random ? 'Random thinning' : 'One every n'}: ${EN.int(kept)} kept and ${EN.int(rest)} left${w > 1 ? ` (${EN.int(w)} repetitions)` : ''}`,
    labRate: (from, to, count, rate, mean) => `From ${EN.sig(from, 4)} to ${EN.sig(to, 4)} s: ${EN.int(count)} arrivals, ${EN.sig(rate, 3)} per second against a mean of ${EN.sig(mean, 3)}`,
    centre: (x, y) => `Centre (${EN.sig(x, 5)}, ${EN.sig(y, 5)})`,
    point: (names, x, y, w, line, parabola) => `${names.x} = ${EN.sig(x, 5)}, ${names.y} = ${EN.sig(y, 5)}${w > 1 ? ` (${EN.int(w)} points)` : ''}${line !== null ? `; line ${EN.sig(line, 4)}` : ''}${parabola !== null ? `, parabola ${EN.sig(parabola, 4)}` : ''}`,
    residual: (line, xName, x, e, w) => `${line ? 'Line' : 'Parabola'}: ${xName} = ${EN.sig(x, 5)}, residual ${EN.sig(e, 4)}${w > 1 ? ` (${EN.int(w)} points)` : ''}`,
    equalityAt: (c, R2, r2) => `c = ${EN.num(c, 1)}${R2 !== null ? `: R² = ${EN.num(R2, 4)}` : ''}${r2 !== null ? `, r² = ${EN.num(r2, 4)}` : ''}`,
    degree: (d, r2, adj) => `Degree ${d}${r2 !== null ? `: R² = ${EN.num(r2, 5)}` : ''}${adj !== null && Number.isFinite(adj) ? `, adjusted ${EN.num(adj, 5)}` : ''}`,
    qStart: (xx) => `t = 0: q(0) = ‖x‖² = ${EN.sig(xx, 5)}`,
    qMinimum: (t, least) => `Minimum at t* = ${EN.sig(t, 5)}: q(t*) = ‖z‖² = ${EN.sig(least, 5)}`,
    qAt: (t, q) => `t = ${EN.sig(t, 4)}: q(t) = ${EN.sig(q, 4)}`,
    meanPart: (name, ratio) => `${name} ${EN.num(ratio, 3)}`,
    means: (p, parts) => `p = ${EN.short(p, 4)}, M_p / M_∞: ${parts.join('; ')}`,
    holderAt: (theta, p, data, partner, p0) => {
      const parts = [];
      if (data !== null) parts.push(`bytes ${EN.num(data, 4)}`);
      if (partner !== null) parts.push(`partner (p0 = ${EN.plain(p0)}) ${EN.num(partner, 4)}`);
      return `θ = ${EN.num(theta, 3)}, p = ${p === Infinity ? '∞' : EN.short(p, 4)}${parts.length ? `: ${parts.join('; ')}` : ''}`;
    },
    evasionPart: (p, full, share) => `p = ${p === Infinity ? '∞' : p}, ${full ? 14 : 2} columns: ${EN.pct(share)}`,
    evasion: (eps, parts) => `ε = ${EN.num(eps, 2)}: ${parts.join('; ')}`,
    record: (isAttack, weight, z, score) => `${weight > 1 ? `${EN.int(weight)} ${isAttack ? 'attacks' : 'normal connections'}` : isAttack ? 'An attack' : 'A normal connection'} at (${EN.num(z[0], 2)}, ${EN.num(z[1], 2)}): score s = ${EN.num(score, 3)}, ${score > 0 ? 'alarm' : 'no alarm'}`,
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English, with the arrivals of the laboratory and the data of NSL-KDD, Anscombe and Galton inside: after extracting the archive it opens with a double click on index.html, even offline. With node homework9.js it prints the process (path, gaps, arrival times, counts, the laboratory), the inequalities of 1.B (Cauchy-Schwarz on the data, Anscombe\'s triangles, the law of r, Hölder, the worst attack), the parabola (R², r², the F test, the exact check) and the checks in the terminal; --lambda, --T, --R, --k, --seed, --data, --file (any CSV), --x, --y, --class, --log, --n, --c, --sigma and --shift change the parameters.',
    contents: 'Contents: index.html, style.css, homework9.js (data, computations, charts and command line), app.js (interface and texts), README.txt.',
    zip: 'Download homework9',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'The Poisson process, simulated in three ways, with the laws of its gaps and of its arrival times proved and tested, and real arrivals from a laboratory; the inequalities of Cauchy-Schwarz and Hölder, the normalization of r and the worst attack on a linear detector; the regression with a parabola, R² and when it equals r².',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
  },
};

const HW9_TEXTS = { it, en };

return { originalAssignment, HW9_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw9/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework9.js, con gli arrivi del laboratorio della tesina
// e i dati di NSL-KDD, Anscombe e Galton), Esercizio 1.B compreso. La build
// (build/homework-standalone.js) lo unisce a view.js e texts.js in un unico
// app.js, uno script classico che si apre anche da file:// con un doppio
// clic su index.html.
//
// I calcoli lunghi (le ripetizioni, il confronto dei tre modi, i p-value di
// Lilliefors) avanzano a fette di pochi millisecondi; quelli lenti ma brevi
// (le verifiche, le tabelle su tutti i dataset) partono dopo il primo
// disegno. Il processo dal vivo avanza a ogni fotogramma.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
const hw = Homework9;
const view = view$;
const { GUIDES } = guides$;
const { HW9_TEXTS, originalAssignment } = texts$;
const { el: h } = kitEl$;
const { chartMaker, choices, fill, refresh, select, slider } = kitPage$;
const { createRun } = kitRuns$;

const HEADINGS = ['h2', 'h3', 'h4'];
const LANGUAGES = ['it', 'en'];
const THESIS = hw.LAB.url;
const THESIS_ZIP = hw.LAB.zip;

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

const startPoints = () => ({ xs: Float64Array.from(hw.START_POINTS.xs), ys: Float64Array.from(hw.START_POINTS.ys), names: null });

const state = {
  lang: initialLanguage(),
  // il processo delle sezioni da 1.2 a 1.5, e l'ordine k di 1.4
  process: { ...view.PROCESS_START },
  k: hw.ORDER_DEFAULT,
  // "Prova: il processo dal vivo"
  live: { ...view.LIVE_START, playing: false },
  // "Prova: costruire il processo con lanci di moneta"
  grid: view.GRID_START,
  // i flussi della 1.6 e il flusso del laboratorio della 1.7
  super: { ...view.SUPER_START },
  lab: view.LAB_START,
  // il dataset (X, Y) della sezione 2, e i punti di chi legge
  choice: { ...view.DATA_DEFAULT },
  yours: startPoints(),
  draft: null,
  // "Prova: quando R^2 = r^2"
  equality: { ...view.EQUALITY_START },
  // l'Esercizio 1.B: i due vettori, la legge di r, i punti dei triangoli,
  // il partner di Hölder, l'esponente e i punti di Young e delle sfere,
  // la norma, epsilon e il record dell'attacco (null: quelli di partenza)
  vectors: { x: view.VECTORS_START.x.slice(), y: view.VECTORS_START.y.slice() },
  rSize: view.R_LAW_START,
  triangles: null,
  trianglesMode: view.TRIANGLE_MODES[0],
  p0: view.PARTNER_START,
  youngP: view.YOUNG_START.p,
  corner: [view.YOUNG_START.a, view.YOUNG_START.b],
  balls: null,
  attackP: view.ATTACK_START.p,
  attackEps: view.ATTACK_START.eps,
  record: null,
};
let text = HW9_TEXTS[state.lang];
const regions = {};

// i fatti fissi, calcolati una volta
let facts = null;
let labRows = null;
let labFacts = null;
// il processo scelto: la traiettoria e i calcoli lunghi, a fette di pochi millisecondi (chartkit/kitRuns.js)
let path = null;
const runs = { reps: createRun(), methods: createRun(), lilliefors: createRun() };
// i flussi della 1.6
let streams = null;
// le ultime ripetizioni finite: il loro grafico resta mentre si calcolano le nuove
let lastRepeats = null;
// il dataset scelto e i suoi numeri: { key, points, q, names, label, two, degrees, exact }
let data = null;
// i calcoli lenti, fatti una volta dopo il primo disegno
let equalityRows = null;
let checkRows = null;
// i numeri fissi dell'Esercizio 1.B (la coppia di NSL-KDD, Anscombe, i rivelatori)
let ineq = null;
// il processo dal vivo: l'oggetto che scorre e il fotogramma in attesa
const live = { process: null, frame: 0, figures: null };

// ---------------------------------------------------------------------------
// DOM: un aiutante minimo, i grafici e il loro ridisegno
// ---------------------------------------------------------------------------

const paras = (list) => (Array.isArray(list) ? list : [list]).filter(Boolean).map((t) => h('p', { text: t }));
const title = (id, level, label) => h(HEADINGS[level], { id, tabindex: -1, class: 'anchor', text: label });
const subtitle = (label) => h('p', { class: 'table-title' }, h('strong', { text: label }));
const check = (ok, label) => h('p', { class: ok ? 'check is-ok' : 'check is-bad' }, h('strong', { text: label }));
const formulas = (content) => h('pre', { text: content });
const caption = (label, live = 'polite') => h('div', { class: 'caption line', 'aria-live': live }, h('p', null, h('strong', { text: label })));
/** A new text for a caption, in place: the live region stays the same and announces it. */
const setCaption = (el, label) => {
  el.querySelector('strong').textContent = label;
};
const strong = (t) => h('p', null, h('strong', { text: t }));
const theorem = (t) => h('p', null, h('strong', { text: t }));
const note = (t) => h('p', { class: 'note', text: t });
const pending = (t) => h('p', { class: 'note pending', role: 'status', text: t });
const list = (items) => h('ul', null, items.map((t) => h('li', { text: t })));
const tryBox = (id, label, ...children) => h('div', { class: 'try' }, title(id, 2, label), children);
const charts = (...figures) => h('div', { class: 'charts' }, figures);

// i grafici dell'homework (chartkit/kitPage.js): ognuno ha un nome, 'sezione/grafico', con cui trova la sua guida (guides.js) e resta al suo posto quando la sua regione si ridisegna
const { figure, source } = chartMaker({ lib: hw, schedule: view.scheduleFrameJob, guides: GUIDES, lang: () => state.lang, palette });

/** A table: column headers, then rows of cells, each { text | node, class?, head? }, with the part of the chart a row belongs to (`part`: the legend hides it); `id` for a table tied to a chart. */
function table(className, headers, rows, id = null) {
  return h(
    'div',
    { class: 'scroll' },
    h(
      'table',
      { id, class: `table ${className}` },
      h('thead', null, h('tr', null, headers.map((x) => h('th', { scope: 'col', text: x })))),
      h(
        'tbody',
        null,
        rows.map((row) => h(
          'tr',
          { class: row.class || null, 'data-part': row.part || null },
          row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { scope: cell.head ? 'row' : null, 'data-label': cell.head ? null : headers[i], class: cell.class || null }, cell.node || cell.text)),
        )),
      ),
    ),
  );
}

/** A table of text in a few columns: on phones each row becomes a card (no scrolling box). */
function discussion(className, headers, rows) {
  return h(
    'table',
    { class: `table discussion ${className}` },
    h('thead', null, h('tr', null, headers.map((x) => h('th', { scope: 'col', text: x })))),
    h('tbody', null, rows.map((row) => h('tr', { class: row.class || null }, row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { scope: cell.head ? 'row' : null, 'data-label': headers[i], class: cell.class || null }, cell.node || cell.text))))),
  );
}

const SECTION_CLASS = 'section';

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw9-assignment', 0, text.sections.assignment),
    paras(text.assignment.intro),
    h(
      'details',
      { class: 'original', open: true },
      h('summary', { text: text.assignment.originalTitle }),
      note(text.assignment.originalNote),
      h('blockquote', { lang: 'en' }, h('ul', { class: 'plain-list' }, originalAssignment().map((block) => h('li', { text: block.text })))),
    ),
  );
}

// ---------------------------------------------------------------------------
// 1.2 La simulazione
// ---------------------------------------------------------------------------

const processNow = () => view.processOf(state.process);
const processKey = () => {
  const { lambda, T, R } = processNow();
  return `${lambda}|${T}|${R}`;
};

/** The chosen process changed: a new path at once, the repetitions and the comparison a little at a time. */
function changeProcess() {
  const p = processNow();
  path = view.pathFacts({ lambda: p.lambda, T: p.T, draw: state.process.draw, method: state.process.method });
  updatePath();
  updateMethods();
  updateInterarrival();
  updateArrival();
  updateCounts();
  updateTryBuild();
  startProcessRuns();
  updateTests();
  updateConclusion();
}

function startProcessRuns() {
  const { lambda, T, R } = processNow();
  const key = processKey();
  runs.reps.start(key, () => hw.replicationSteps({ lambda, T, R }), () => {
    if (!runs.reps.value) {
      if (regions.arrivalProgress) regions.arrivalProgress.textContent = arrivalProgress();
      return;
    }
    updateArrival();
    updateCounts();
    updateTests();
    updateConclusion();
  });
  runs.methods.start(key, () => view.methodRowSteps({ lambda, T, R }), () => {
    updateMethods();
    if (runs.methods.value) updateConclusion();
  });
}

const repsFacts = () => {
  if (!runs.reps.value || runs.reps.key !== processKey()) return null;
  const { lambda, T } = processNow();
  if (!runs.reps.facts || runs.reps.facts.key !== runs.reps.key) runs.reps.facts = { key: runs.reps.key, value: view.repsFacts(runs.reps.value, lambda, T) };
  return runs.reps.facts.value;
};

function simulationControls() {
  const S = text.simulation;
  const F = text.fmt;
  const c = state.process;
  const set = (patch) => {
    Object.assign(state.process, patch);
    changeProcess();
  };
  const lambda = slider('hw9-lambda', S.lambdaLabel(hw.RATES[c.lambda]), hw.RATES.length - 1, c.lambda, (v) => {
    lambda.label(S.lambdaLabel(hw.RATES[v]));
    set({ lambda: v });
  });
  const horizon = slider('hw9-horizon', S.horizonLabel(hw.HORIZONS[c.T]), hw.HORIZONS.length - 1, c.T, (v) => {
    horizon.label(S.horizonLabel(hw.HORIZONS[v]));
    set({ T: v });
  });
  const repsBox = h('div');
  const repsChoices = () => choices('repetitions', S.repetitionsLabel(hw.REPETITIONS[c.R]), hw.REPETITIONS.map((v, i) => [i, F.int(v)]), c.R, (v) => {
    set({ R: v });
    repsBox.replaceChildren(repsChoices());
  });
  repsBox.append(repsChoices());
  return [
    lambda.el,
    horizon.el,
    repsBox,
    choices('method', S.methodLabel, hw.METHODS.map((m) => [m, text.names.methods[m]]), c.method, (method) => set({ method })),
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: S.newPath, onclick: () => set({ draw: state.process.draw + 1 }) })),
  ];
}

function updatePath() {
  const S = text.simulation;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T } = processNow();
  const names = { x: N.time, y: N.count };
  const chartData = view.pathData(path.arrivals, lambda, T, { decimal: F.decimal, names });
  fill(
    regions.path,
    charts(figure('simulation/path', S.pathTitle(lambda, T, N.methods[state.process.method]), hw.drawPlane, chartData, { wide: true, tip: view.tips.path(path.arrivals, text.tips), items: view.legends.path(text), note: S.pathNote, animation: view.pathAnimation(path.arrivals, lambda, T, { decimal: F.decimal, names }) })),
    caption(path.analysis ? S.readout(path, lambda, T) : S.tooFew(path.arrivals.length)),
  );
}

function updateMethods() {
  const S = text.simulation;
  const F = text.fmt;
  const { lambda, T, R } = processNow();
  const run = runs.methods;
  const rows = run.key === processKey() ? run.value : null;
  if (!rows) {
    fill(regions.methods, subtitle(S.methodsTitle(R)), pending(run.progress ? S.running(run.progress.done, run.progress.total) : text.ui.computing));
    return;
  }
  fill(
    regions.methods,
    subtitle(S.methodsTitle(R)),
    table(
      'compact num wide-table',
      ['method', 'mean', 'variance', 'ratio', 'fit', 'dispersion', 'ks'].map((c) => S.cols[c]),
      rows.map((r) => ({ cells: [{ head: true, text: S.short[r.method] }, { text: F.num(r.mean, 3) }, { text: F.num(r.variance, 3) }, { text: F.num(r.ratio, 4) }, { text: F.p(r.fit.p, r.fit.log10p) }, { text: F.p(r.dispersion.p, r.dispersion.log10p) }, { text: r.ks ? F.p(r.ks.p, r.ks.log10p) : F.na }] })),
    ),
    note(S.tableNote),
    h('p', { text: S.methodsResult(rows, lambda, T) }),
  );
}

// ---------------------------------------------------------------------------
// Prova: il processo dal vivo
// ---------------------------------------------------------------------------

function liveCharts() {
  const snap = live.process.snapshot();
  return { snap, charts: view.liveCharts(snap, text.fmt.decimal, { x: text.names.time, y: text.names.count }) };
}

function drawLive() {
  const T = text.tryLive;
  const { snap, charts: c } = liveCharts();
  const lambda = snap.lambda;
  const f = live.figures;
  refresh(f.path, T.pathTitle(lambda), c.path, view.tips.path(snap.arrivals, text.tips));
  refresh(f.gaps, T.gapsTitle(lambda), c.gapsChart, view.tips.bar(c.gapsChart, text.tips));
  refresh(f.counts, T.countsTitle(lambda), c.countsChart, view.tips.count(c.countsChart, (k) => hw.poissonPmf(k, c.mu), text.tips));
  f.readout.replaceChildren(h('p', null, h('strong', { text: T.readout(snap, c) })));
  f.stopped.hidden = !live.process.full;
  f.stopped.textContent = live.process.full ? T.stopped(snap.arrivals.length) : '';
  f.play.textContent = state.live.playing ? T.pause : T.play;
  f.play.setAttribute('aria-pressed', String(state.live.playing));
  f.play.disabled = live.process.full;
}

function stopLive() {
  cancelAnimationFrame(live.frame);
  live.frame = 0;
}

function playLive() {
  stopLive();
  let last = performance.now();
  let shown = 0;
  const tick = (now) => {
    // the time of a frame can come before the moment the loop started: never a step back
    live.process.advance((Math.max(0, Math.min(250, now - last)) / 1000) * view.LIVE_SPEEDS[state.live.speed]);
    last = now;
    if (now - shown > 100 || live.process.full) {
      shown = now;
      if (live.process.full) state.live.playing = false;
      drawLive();
    }
    if (live.process.full) {
      live.frame = 0;
      return;
    }
    live.frame = requestAnimationFrame(tick);
  };
  live.frame = requestAnimationFrame(tick);
}

function tryLiveBlock() {
  const T = text.tryLive;
  const F = text.fmt;
  const s = state.live;
  if (!live.process || live.process.lambda !== hw.RATES[s.lambda]) live.process = view.createLive(hw.RATES[s.lambda], s.draw);
  const { snap, charts: c } = liveCharts();
  const lambda = snap.lambda;
  const fresh = () => {
    live.process = view.createLive(hw.RATES[s.lambda], s.draw);
  };
  const lambdaSlider = slider('hw9-live-lambda', T.lambdaLabel(hw.RATES[s.lambda]), hw.RATES.length - 1, s.lambda, (v) => {
    s.lambda = v;
    lambdaSlider.label(T.lambdaLabel(hw.RATES[v]));
    fresh();
    drawLive();
  });
  const play = h('button', { type: 'button', 'data-control': 'live-run', class: 'btn', 'aria-pressed': String(s.playing), text: s.playing ? T.pause : T.play, onclick: () => {
    s.playing = !s.playing;
    if (s.playing) playLive();
    else stopLive();
    drawLive();
  } });
  const restart = h('button', { type: 'button', class: 'btn alt', text: T.restart, onclick: () => {
    s.draw += 1;
    fresh();
    s.playing = true;
    playLive();
    drawLive();
  } });
  live.figures = {
    path: figure('tryLive/path', T.pathTitle(lambda), hw.drawPlane, c.path, { wide: true, tip: view.tips.path(snap.arrivals, text.tips), items: view.legends.path(text) }),
    gaps: figure('tryLive/gaps', T.gapsTitle(lambda), hw.drawHistogram, c.gapsChart, { tip: view.tips.bar(c.gapsChart, text.tips), items: view.legends.liveGaps(text) }),
    counts: figure('tryLive/counts', T.countsTitle(lambda), hw.drawHistogram, c.countsChart, { tip: view.tips.count(c.countsChart, (k) => hw.poissonPmf(k, c.mu), text.tips), items: view.legends.liveCounts(text) }),
    readout: h('div', { class: 'caption line', 'aria-live': 'off' }, h('p', null, h('strong', { text: T.readout(snap, c) }))),
    stopped: h('p', { class: 'note', hidden: !live.process.full, text: live.process.full ? T.stopped(snap.arrivals.length) : '' }),
    play,
  };
  if (s.playing) playLive();
  return tryBox(
    'hw9-try-live',
    text.sections.tryLive,
    paras(T.intro),
    lambdaSlider.el,
    choices('speed', T.speedLabel, view.LIVE_SPEEDS.map((v, i) => [i, `${F.int(v)}×`]), s.speed, (v) => {
      s.speed = v;
    }),
    h('p', { class: 'actions' }, play, restart),
    charts(live.figures.path),
    charts(live.figures.gaps, live.figures.counts),
    live.figures.readout,
    live.figures.stopped,
  );
}

// ---------------------------------------------------------------------------
// 1.3 I tempi di interarrivo
// ---------------------------------------------------------------------------

function updateInterarrival() {
  const I = text.interarrival;
  const F = text.fmt;
  const N = text.names;
  const { lambda } = processNow();
  const a = path.analysis;
  const head = [theorem(I.theorem), paras(I.proof), formulas(I.formulas)];
  if (!a) {
    fill(regions.interarrival, head, note(text.simulation.tooFew(path.arrivals.length)));
    return;
  }
  const cdf = (x) => hw.expCdf(x, lambda);
  const hist = view.gapHistogramData(path.gaps, lambda, F.decimal);
  const ecdf = view.ecdfData(path.gaps, cdf, { decimal: F.decimal, names: { x: N.gap, y: N.ecdfY } });
  const qq = view.qqData(path.gaps, (u) => hw.expQuantile(u, lambda), { decimal: F.decimal, names: { x: N.expQuantile, y: N.sample } });
  const theory = { n: F.na, mean: F.num(1 / lambda, 4), sd: F.num(1 / lambda, 4), cv: F.num(1, 3), median: F.num(Math.LN2 / lambda, 4), beyond: F.pct(Math.exp(-1)) };
  const sample = { n: F.int(a.n), mean: F.num(a.mean, 4), sd: F.num(a.sd, 4), cv: F.num(a.cv, 3), median: F.num(path.median, 4), beyond: F.pct(path.beyondMean) };
  fill(
    regions.interarrival,
    head,
    charts(
      figure('interarrival/hist', I.histTitle(lambda), hw.drawHistogram, hist, { tip: view.tips.bar(hist, text.tips), items: view.legends.gaps(text) }),
      figure('interarrival/ecdf', I.ecdfTitle(lambda), hw.drawPlane, ecdf.data, { tip: view.tips.ecdf(ecdf.sorted, cdf, text.tips), items: view.legends.ecdf(text, '1 - e^(-λx)') }),
      figure('interarrival/qq', I.qqTitle(lambda), hw.drawPlane, qq.data, { tip: view.tips.qq(qq, text.tips), items: view.legends.qq(text) }),
      path.memory && figure('interarrival/memory', I.memoryTitle(lambda), hw.drawLineChart, view.memoryData(path.memory, F.decimal), { tip: view.tips.memory(path.memory, F, text.tips), items: view.legends.memory(text, lambda, F) }),
    ),
    h('p', { text: I.memoryText }),
    subtitle(I.tableTitle),
    table('compact num', [I.cols.quantity, I.cols.sample, I.cols.theory], ['n', 'mean', 'sd', 'cv', 'median', 'beyond'].map((k) => ({ cells: [{ head: true, text: I.rows[k] }, { text: sample[k] }, { text: theory[k] }] }))),
    h('p', { text: I.tests }),
    caption(I.result(path, lambda)),
  );
}

// ---------------------------------------------------------------------------
// 1.4 I tempi di arrivo
// ---------------------------------------------------------------------------

const arrivalProgress = () => {
  const { progress, key } = runs.reps;
  return progress && key === processKey() ? text.simulation.running(progress.done, processNow().R) : text.ui.computing;
};

/** The charts of the last run that is over, with its own parameters: while another one is going on they stay on screen, marked as waiting. */
function arrivalCharts(k) {
  const last = runs.reps.last;
  if (!last) return null;
  const A = text.arrival;
  const F = text.fmt;
  const N = text.names;
  const { lambda, R } = last;
  const times = last.times[hw.ORDERS.indexOf(k)];
  const cdf = (t) => hw.gammaCdf(t, k, lambda);
  const hist = view.orderHistogramData(times, k, lambda, F.decimal);
  const ecdf = view.ecdfData(times, cdf, { decimal: F.decimal, names: { x: N.tk(k), y: N.ecdfY } });
  const waiting = !repsFacts();
  return charts(
    figure('arrival/hist', A.histTitle(k, lambda, R), hw.drawHistogram, hist, { tip: view.tips.bar(hist, text.tips), items: view.legends.order(text, k), pending: waiting }),
    figure('arrival/ecdf', A.ecdfTitle(k, lambda), hw.drawPlane, ecdf.data, { tip: view.tips.ecdf(ecdf.sorted, cdf, text.tips), items: view.legends.ecdf(text, `P(Gamma(${k}, λ) ≤ t)`), pending: waiting }),
  );
}

function updateArrival() {
  const A = text.arrival;
  const F = text.fmt;
  const { lambda, R } = processNow();
  const k = state.k;
  const reps = repsFacts();
  const order = reps && reps.orders[hw.ORDERS.indexOf(k)];
  regions.arrivalProgress = reps ? null : pending(arrivalProgress());
  fill(
    regions.arrival,
    theorem(A.theorem),
    paras(A.proofs),
    formulas(A.formulas),
    h('p', { text: A.intro(R) }),
    choices('order', A.orderLabel, hw.ORDERS.map((v) => [v, `k = ${v}`]), k, (v) => {
      state.k = v;
      updateArrival();
      updateTests();
    }),
    arrivalCharts(k),
    reps
      ? [
        caption(A.result(order, lambda)),
        subtitle(A.tableTitle(R)),
        table(
          'compact num wide-table',
          ['k', 'mean', 'theoryMean', 'variance', 'theoryVariance', 'D', 'p'].map((c) => A.cols[c]),
          reps.orders.map((o) => ({ class: o.k === k ? 'is-marked' : null, cells: [{ head: true, text: String(o.k) }, { text: F.num(o.mean, 4) }, { text: F.num(o.theoryMean, 4) }, { text: F.num(o.variance, 4) }, { text: F.num(o.theoryVariance, 4) }, { text: F.num(o.ks.D, 4) }, { text: F.p(o.ks.p, o.ks.log10p) }] })),
        ),
        h('p', { text: A.multiple(reps.orders) }),
      ]
      : regions.arrivalProgress,
  );
}

// ---------------------------------------------------------------------------
// 1.5 I conteggi
// ---------------------------------------------------------------------------

function updateCounts() {
  const C = text.counts;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T } = processNow();
  const reps = repsFacts();
  // the last repetitions that are over, with their own parameters
  const last = runs.reps.last;
  const mu = last ? last.lambda * last.T : 0;
  const shares = Float64Array.from(path.arrivals, (t) => t / T);
  const uniformCdf = (u) => Math.min(1, Math.max(0, u));
  const uniform = shares.length >= 3 ? view.ecdfData(shares, uniformCdf, { x0: 0, x1: 1, decimal: F.decimal, names: { x: N.share, y: N.ecdfY } }) : null;
  const counts = last ? view.countsData(last.counts, mu, F.decimal) : null;
  fill(
    regions.counts,
    theorem(C.theorem),
    h('p', { text: C.proof }),
    theorem(C.uniformTheorem),
    h('p', { text: C.uniformProof }),
    formulas(C.formulas),
    h('p', { text: C.tests }),
    charts(
      counts && figure('counts/hist', C.countsTitle(last.lambda, last.T, last.R), hw.drawHistogram, counts, { tip: view.tips.count(counts, (k) => hw.poissonPmf(k, mu), text.tips), items: view.legends.counts(text), pending: !reps }),
      uniform && figure('counts/uniform', C.uniformTitle(path.arrivals.length, T), hw.drawPlane, uniform.data, { tip: view.tips.ecdf(uniform.sorted, uniformCdf, text.tips), items: view.legends.ecdf(text, 'F(u) = u') }),
    ),
    reps ? caption(C.result(reps, lambda, T)) : pending(text.ui.computing),
    path.uniform && h('p', { text: C.uniformResult(path.uniform) }),
  );
}

// ---------------------------------------------------------------------------
// Prova: costruire il processo con lanci di moneta
// ---------------------------------------------------------------------------

function updateTryBuild() {
  const B = text.tryBuild;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T } = processNow();
  const p = hw.GRID_PS[state.grid];
  const grid = hw.gridExperiment({ lambda, T, p });
  if (regions.gridLabel) regions.gridLabel.label(B.pLabel(p, grid.dt));
  const counts = view.gridCountsData(grid.counts, grid.n, p, F.decimal);
  const cdf = (x) => hw.expCdf(x, lambda);
  const gaps = grid.gaps.length >= 3 ? view.ecdfData(grid.gaps, cdf, { decimal: F.decimal, names: { x: N.gap, y: N.ecdfY } }) : null;
  const rows = view.distanceRows(lambda * T);
  fill(
    regions.tryBuild,
    charts(
      figure('tryBuild/counts', B.countsTitle(grid.n, p, grid.R), hw.drawHistogram, counts, { tip: view.tips.count(counts, (k) => hw.poissonPmf(k, grid.mu), text.tips), items: view.legends.gridCounts(text) }),
      gaps && figure('tryBuild/gaps', B.gapsTitle(grid.dt), hw.drawPlane, gaps.data, { tip: view.tips.ecdf(gaps.sorted, cdf, text.tips), items: view.legends.ecdf(text, '1 - e^(-λx)') }),
    ),
    charts(figure('tryBuild/distances', B.distancesTitle(lambda * T), hw.drawLineChart, view.distancesData(rows, F.decimal), { wide: true, tip: view.tips.distances(rows, text.tips), items: view.legends.distances(text), link: view.links.distances, table: view.LINKED_TABLES.distances })),
    caption(B.readout(grid, hw.dispersionTest(grid.counts))),
    h(
      'details',
      { class: 'details' },
      h('summary', { text: B.tableTitle }),
      table('compact num', ['p', 'n', 'tv', 'bound', 'gap'].map((c) => B.cols[c]), rows.map((r) => ({ class: r.p === p ? 'is-marked' : null, cells: [{ head: true, text: F.plain(r.p) }, { text: F.int(r.n) }, { text: F.sig(r.tv, 3) }, { text: F.sig(r.barbourHall, 3) }, { text: F.sig(r.gap, 3) }] })), view.LINKED_TABLES.distances),
    ),
  );
}

function tryBuildBlock() {
  const B = text.tryBuild;
  const { lambda } = processNow();
  const label = (i) => B.pLabel(hw.GRID_PS[i], hw.GRID_PS[i] / lambda);
  const pSlider = slider('hw9-grid-p', label(state.grid), hw.GRID_PS.length - 1, state.grid, (v) => {
    state.grid = v;
    pSlider.label(B.pLabel(hw.GRID_PS[v], hw.GRID_PS[v] / processNow().lambda));
    updateTryBuild();
  });
  regions.tryBuild = h('div');
  regions.gridLabel = pSlider;
  return tryBox('hw9-try-build', text.sections.tryBuild, paras(B.intro), formulas(B.formulas), pSlider.el, regions.tryBuild);
}

// ---------------------------------------------------------------------------
// 1.6 Sovrapposizione e diradamento
// ---------------------------------------------------------------------------

function computeStreams() {
  const c = view.superOf(state.super);
  streams = {
    key: `${c.benign}|${c.attack}|${c.p}|${c.draw}`,
    c,
    merged: hw.superposition({ benign: c.benign, attack: c.attack, T: c.T, draw: c.draw }),
    thin: hw.thinning({ lambda: c.benign, p: c.p, T: c.T, draw: c.draw }),
    repeats: null,
  };
}

function updateSuperposition() {
  const P = text.superposition;
  const F = text.fmt;
  const N = text.names;
  const { c, merged, thin, repeats } = streams;
  const sum = view.superData(merged, c.T, F.decimal, { x: N.time, y: N.count });
  const gaps = view.gapHistogramData(merged.gaps, merged.rate, F.decimal);
  const shown = repeats || lastRepeats;
  const scatter = shown ? view.thinScatterData(shown, F.decimal, { x: N.kept, y: N.rest }) : null;
  const rowName = (k) => (typeof P.rows[k] === 'function' ? P.rows[k](repeats.R) : P.rows[k]);
  const every = thin.every;
  const rows = repeats
    ? [
        ['merged', F.num(merged.ks.D, 4), F.na, F.p(merged.ks.p, merged.ks.log10p)],
        ['rejections', F.pct(repeats.mergedRejections / repeats.R), F.pct(hw.SIGNIFICANCE, 0), F.na],
        ['share', F.pct(merged.share), F.pct(merged.expected), F.p(merged.p, merged.log10p)],
        ['first', F.pct(repeats.share), F.pct(repeats.expected), F.p(repeats.firstTest.p, repeats.firstTest.log10p)],
        ['counts', `χ² = ${F.num(repeats.mergedFit.X2, 2)}`, `${repeats.mergedFit.df}`, F.p(repeats.mergedFit.p, repeats.mergedFit.log10p)],
        ['random', F.num(thin.ksRandom.D, 4), F.na, F.p(thin.ksRandom.p, thin.ksRandom.log10p)],
        ['regular', F.num(thin.ksRegular.D, 4), F.na, F.p(thin.ksRegular.p, thin.ksRegular.log10p)],
        ['cvRandom', F.num(thin.cvRandom, 3), F.num(1, 3), F.na],
        ['cvRegular', F.num(thin.cvRegular, 3), `1/√${every} = ${F.num(1 / Math.sqrt(every), 3)}`, F.na],
        ['corrRandom', F.num(repeats.random.m.r, 3), F.num(0, 3), F.p(repeats.random.m.p, repeats.random.m.log10p)],
        ['corrRegular', F.num(repeats.regular.m.r, 3), F.num(0, 3), F.p(repeats.regular.m.p, repeats.regular.m.log10p)],
      ]
    : [];
  fill(
    regions.superposition,
    charts(figure('superposition/sum', P.superTitle(c.benign, c.attack), hw.drawPlane, sum, { wide: true, tip: view.tips.super(merged, text.tips), items: view.legends.super(text) })),
    charts(
      figure('superposition/gaps', P.mergedTitle(merged.rate), hw.drawHistogram, gaps, { tip: view.tips.bar(gaps, text.tips), items: view.legends.gaps(text) }),
      scatter && figure('superposition/thin', P.thinTitle(shown.p, shown.R), hw.drawPlane, scatter.data, { tip: view.tips.thin(scatter, text.tips), items: view.legends.thin(text), pending: !repeats }),
    ),
    repeats
      ? [
        subtitle(P.tableTitle),
        discussion('', ['check', 'value', 'theory', 'p'].map((k) => P.cols[k]), rows.map(([k, value, theory, p]) => ({ cells: [{ head: true, text: rowName(k) }, { text: value }, { text: theory }, { text: p }] }))),
        caption(P.result(merged, repeats, thin, c)),
      ]
      : pending(text.ui.computing),
    h('p', { text: P.security }),
  );
}

/** The streams changed: the path and the thinning at once, the repetitions after the drawing. */
function changeStreams() {
  computeStreams();
  updateSuperposition();
  const mine = streams;
  setTimeout(() => {
    if (streams !== mine) return;
    const { c } = mine;
    mine.repeats = hw.streamRepeats({ benign: c.benign, attack: c.attack, p: c.p, T: c.T, R: c.R });
    lastRepeats = mine.repeats;
    updateSuperposition();
    updateTests();
    updateConclusion();
  }, 30);
}

function superpositionBlock() {
  const P = text.superposition;
  const F = text.fmt;
  const s = state.super;
  const c = view.superOf(s);
  const set = (patch) => {
    Object.assign(state.super, patch);
    changeStreams();
  };
  const benign = slider('hw9-super-benign', P.benignLabel(c.benign), hw.SUPER_RATES.length - 1, s.benign, (v) => {
    benign.label(P.benignLabel(hw.SUPER_RATES[v]));
    set({ benign: v });
  });
  const attack = slider('hw9-super-attack', P.attackLabel(c.attack), hw.SUPER_RATES.length - 1, s.attack, (v) => {
    attack.label(P.attackLabel(hw.SUPER_RATES[v]));
    set({ attack: v });
  });
  const pBox = h('div');
  const pChoices = () => choices('thin', P.pLabel(hw.THIN_PS[s.p]), hw.THIN_PS.map((v, i) => [i, F.plain(v)]), s.p, (v) => {
    set({ p: v });
    pBox.replaceChildren(pChoices());
  });
  pBox.append(pChoices());
  regions.superposition = h('div');
  return [
    h('p', { text: P.intro }),
    paras(P.theorems),
    formulas(P.formulas),
    benign.el,
    attack.el,
    pBox,
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: P.newDraw, onclick: () => set({ draw: state.super.draw + 1 }) })),
    regions.superposition,
  ];
}

// ---------------------------------------------------------------------------
// 1.7 Gli arrivi del laboratorio
// ---------------------------------------------------------------------------

const streamName = (row) => (row.kind === 'host' ? text.names.streams.host(row.host) : text.names.streams[row.key]);

function updateLabCharts() {
  const L = text.lab;
  const F = text.fmt;
  const N = text.names;
  const set = hw.labSets().find((s) => s.key === state.lab);
  const row = labRows.find((r) => r.key === state.lab);
  const name = streamName(row);
  const hist = view.labHistogramData(set.gaps, row.rate, F.decimal);
  const qq = view.labQqData(set.gaps, row.rate, F.decimal, { x: N.expQuantileFitted, y: N.sample });
  const rate = view.labRateData(set.times, F.decimal);
  const lill = runs.lilliefors.value;
  fill(
    regions.labCharts,
    charts(
      figure('lab/hist', L.histTitle(name), hw.drawHistogram, hist, { tip: view.tips.bar(hist, text.tips), items: view.legends.labHist(text) }),
      figure('lab/qq', L.qqTitle(name), hw.drawPlane, qq.data, { tip: view.tips.qq(qq, text.tips), items: view.legends.qq(text) }),
    ),
    charts(figure('lab/rate', L.rateTitle(name), hw.drawHistogram, rate, { wide: true, tip: view.tips.labRate(rate, text.tips), items: view.legends.labRate(text) })),
    caption(L.result(row, lill ? lill[state.lab] : null, name)),
  );
}

function updateLabTable() {
  const L = text.lab;
  const F = text.fmt;
  const N = text.names;
  const lill = runs.lilliefors.value;
  fill(
    regions.labTable,
    subtitle(L.tableTitle),
    table(
      'compact num wide-table',
      ['stream', 'n', 'mean', 'cv', 'short', 'D', 'p', 'lilliefors', 'lb'].map((c) => L.cols[c]),
      labRows.map((r) => ({
        class: r.key === state.lab ? 'is-marked' : null,
        cells: [{ head: true, text: r.kind === 'host' ? r.host : N.streamsShort[r.key] }, { text: F.int(r.n) }, { text: F.sig(r.mean, 4) }, { text: F.num(r.cv, 3) }, { text: F.pct(r.shortShare) }, { text: F.num(r.ks.D, 4) }, { text: F.p(r.ks.p, r.ks.log10p) }, { text: lill ? F.p(lill[r.key].p) : '...' }, { text: F.p(r.lb.p, r.lb.log10p) }],
      })),
    ),
    note(L.tableNote(labRows[0].shortExpected)),
    !lill && pending(L.pending),
  );
}

function labBlock() {
  const L = text.lab;
  regions.labCharts = h('div');
  regions.labTable = h('div');
  updateLabCharts();
  updateLabTable();
  return [
    paras(L.intro),
    select('hw9-lab-stream', L.streamLabel, labRows.map((r) => [r.key, streamName(r)]), state.lab, (key) => {
      state.lab = key;
      updateLabCharts();
      updateLabTable();
    }),
    regions.labCharts,
    h('p', { text: L.estimated }),
    regions.labTable,
    h('p', { text: L.reading(labFacts) }),
    h('p', { text: L.palm(labFacts) }),
    h('p', { text: L.security }),
    note(L.citation),
    h('ul', { class: 'note' }, L.files(hw.LAB.files).map((line) => h('li', null, h('code', { text: line })))),
    h('p', { class: 'actions' }, h('a', { href: THESIS, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: L.thesisLink }), h('a', { href: THESIS_ZIP, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: L.zipLink })),
  ];
}

function poissonSection() {
  const S = text.sections;
  regions.path = h('div');
  regions.methods = h('div');
  regions.interarrival = h('div');
  regions.arrival = h('div');
  regions.counts = h('div');
  regions.security = h('div', null, securityText());
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw9-poisson', 0, S.poisson),
    h('p', { text: text.poisson.intro }),
    title('hw9-definition', 1, S.definition),
    paras(text.definition.paras),
    formulas(text.definition.formulas),
    paras(text.definition.after),
    title('hw9-simulation', 1, S.simulation),
    h('p', { text: text.simulation.intro }),
    simulationControls(),
    paras(text.simulation.algorithms),
    formulas(text.simulation.formulas),
    regions.path,
    regions.methods,
    tryLiveBlock(),
    title('hw9-interarrival', 1, S.interarrival),
    regions.interarrival,
    title('hw9-arrival', 1, S.arrival),
    regions.arrival,
    title('hw9-counts', 1, S.counts),
    regions.counts,
    tryBuildBlock(),
    title('hw9-superposition', 1, S.superposition),
    superpositionBlock(),
    title('hw9-lab', 1, S.lab),
    labBlock(),
    title('hw9-cauchy', 1, S.cauchy),
    cauchyBlock(),
    tryVectorsBlock(),
    title('hw9-normalization', 1, S.normalization),
    normalizationBlock(),
    tryTrianglesBlock(),
    title('hw9-holder', 1, S.holder),
    holderBlock(),
    tryYoungBlock(),
    regions.security,
    tryAttackBlock(),
  );
}

// ---------------------------------------------------------------------------
// 1.8 - 1.10 L'Esercizio 1.B: Cauchy-Schwarz, la normalizzazione di r, Hölder
// ---------------------------------------------------------------------------

/**
 * Handles to drag on a plane (attachHandlesEditor of homework9.js), or points
 * (attachPointsEditor), as charts of the kit with their legend: `kind` names
 * the canvas for the style sheet, `options` holds the handles or the points,
 * the rule and what happens when they move. Returns { source, stage, legend }:
 * the source is the editor.
 */
const handlesBox = (name, kind, label, items, options) => source(name, { kind, label, items, make: (canvas, common) => hw.attachHandlesEditor(canvas, { ...options, ...common, decimal: text.fmt.decimal }) });
const pointsBox = (name, kind, label, items, options) => source(name, { kind, label, items, make: (canvas, common) => hw.attachPointsEditor(canvas, { ...options, ...common, decimal: text.fmt.decimal }) });

/** The handles of a box at the places the reader left them: the same ids and parts, the positions of `at`. */
const placed = (handles, at) => handles.map((x) => ({ ...x, x: at[x.id][0], y: at[x.id][1] }));

const actions = (label, onclick) => h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: label, onclick }));

const cauchyAfter = () => (ineq ? paras(text.cauchy.after(ineq)) : pending(text.ui.computing));

function cauchyBlock() {
  const C = text.cauchy;
  regions.cauchyAfter = h('div', null, cauchyAfter());
  return [h('p', { text: C.intro }), theorem(C.theorem), h('p', { text: C.proofsIntro }), formulas(C.formulas), regions.cauchyAfter];
}

function tryVectorsBlock() {
  const T = text.tryVectors;
  const F = text.fmt;
  const facts = () => hw.cauchySchwarz(state.vectors.x, state.vectors.y);
  const f0 = facts();
  const readout = caption(T.readout(f0, state.vectors.x, state.vectors.y));
  const parabola = figure('tryVectors/parabola', T.parabolaTitle, hw.drawPlane, view.schwarzParabolaData(f0, F.decimal), { wide: true, tip: view.tips.schwarzParabola(f0, text.tips), items: view.legends.schwarzParabola(text) });
  const vectors = handlesBox('tryVectors/vectors', 'vectors', T.canvasLabel, view.legends.vectors(text), {
    handles: placed(view.vectorsHandles(), state.vectors),
    scene: view.vectorsScene,
    constrain: view.vectorsConstrain,
    step: view.VECTORS_STEP,
    params: { names: T.names },
    describe: (id, st) => T.handle(id, st.at[id][0], st.at[id][1]),
    onChange: (st) => {
      state.vectors = { x: st.at.x, y: st.at.y };
      const f = facts();
      setCaption(readout, T.readout(f, state.vectors.x, state.vectors.y));
      refresh(parabola, T.parabolaTitle, view.schwarzParabolaData(f, F.decimal), view.tips.schwarzParabola(f, text.tips));
    },
  });
  return tryBox(
    'hw9-try-vectors',
    text.sections.tryVectors,
    paras(T.intro),
    vectors.stage,
    vectors.legend,
    readout,
    charts(parabola),
    actions(T.reset, () => vectors.source.setAt({ x: view.VECTORS_START.x, y: view.VECTORS_START.y })),
  );
}

function anscombeTable() {
  const N = text.normalization;
  const F = text.fmt;
  if (!ineq) return pending(text.ui.computing);
  return table(
    'compact num wide-table',
    ['set', 'r', 'oneMinus', 'sum', 'denominator', 'ratio', 'exact'].map((c) => N.cols[c]),
    ineq.anscombe.map((a) => ({ cells: [{ head: true, text: ['I', 'II', 'III', 'IV'][a.set] }, { text: F.num(a.r, 6) }, { text: F.num(a.oneMinus, 6) }, { text: F.sig(a.sum, 7) }, { text: F.sig(a.denominator, 7) }, { text: F.num(a.ratio, 6) }, { text: N.exact(a.cauchyBinet, a.centred) }] })),
  );
}

function updateRLaw() {
  const N = text.normalization;
  const F = text.fmt;
  const n = hw.R_SIZES[state.rSize];
  const law = view.rLawFacts(n);
  const chartData = view.rLawData(law, F.decimal);
  fill(regions.rLaw, charts(figure('normalization/r', N.chartTitle(n, law.R), hw.drawHistogram, chartData, { wide: true, tip: view.tips.bar(chartData, text.tips), items: view.legends.rLaw(text, n), note: N.chartNote(law.R) })), caption(N.readout(law)));
}

function normalizationBlock() {
  const N = text.normalization;
  regions.anscombe = h('div', null, anscombeTable());
  regions.rLaw = h('div');
  updateRLaw();
  // P(|r| >= 1/2) for independent pairs: a half with 4 pairs, almost nothing with 30
  const beyond = (size) => 2 * (1 - hw.rCdf(0.5, size));
  return [
    h('p', { text: N.intro }),
    formulas(N.formulas),
    h('p', { text: N.triangles }),
    formulas(N.trianglesFormulas),
    h('p', { text: N.anscombe }),
    subtitle(N.tableTitle),
    regions.anscombe,
    note(N.tableNote),
    h('p', { text: N.lawIntro }),
    formulas(N.lawFormulas),
    h('p', { text: N.lawWhy }),
    choices('size', N.sizeLabel, hw.R_SIZES.map((v, i) => [i, String(v)]), state.rSize, (i) => {
      state.rSize = i;
      updateRLaw();
      updateTests();
    }),
    regions.rLaw,
    h('p', { text: N.after(beyond(4), beyond(30)) }),
  ];
}

const trianglesStart = () => ({ xs: Float64Array.from(view.TRIANGLES_START.xs), ys: Float64Array.from(view.TRIANGLES_START.ys) });

function tryTrianglesBlock() {
  const T = text.tryTriangles;
  if (!state.triangles) state.triangles = trianglesStart();
  const summary = () => T.summary(view.trianglesFacts(state.triangles.xs, state.triangles.ys, state.trianglesMode));
  const readout = caption(summary());
  const triangles = pointsBox('tryTriangles/triangles', 'triangles', T.canvasLabel, view.legends.triangles(text), {
    xs: state.triangles.xs,
    ys: state.triangles.ys,
    labels: { point: T.point, xName: 'X', yName: 'Y' },
    fits: ['line'],
    decorate: view.trianglesDecoration(state.trianglesMode),
    onChange: (pts) => {
      state.triangles = { xs: pts.xs, ys: pts.ys };
      setCaption(readout, summary());
    },
  });
  const reset = () => {
    state.triangles = trianglesStart();
    triangles.source.setPoints(state.triangles.xs, state.triangles.ys);
    setCaption(readout, summary());
  };
  return tryBox(
    'hw9-try-triangles',
    text.sections.tryTriangles,
    paras(T.intro),
    choices('mode', T.modeLabel, view.TRIANGLE_MODES.map((m) => [m, T.modes[m]]), state.trianglesMode, (m) => {
      state.trianglesMode = m;
      triangles.source.setDecorate(view.trianglesDecoration(m));
      setCaption(readout, summary());
    }),
    triangles.stage,
    triangles.legend,
    readout,
    actions(T.reset, reset),
  );
}

// the table of the power means: a column hidden in the legend of the chart leaves the table too
const MEANS_TABLE = 'hw9-means-table';

function holderBlock() {
  const H = text.holder;
  const F = text.fmt;
  const means = view.powerMeans();
  const pText = (p) => (p === Infinity ? '∞' : F.short(p, 4));
  const rows = hw.holderRows();
  const ratioOf = (p0) => {
    const curves = hw.holderCurves(p0);
    return { data: view.holderData(curves, F.decimal), tip: view.tips.holder(curves, text.tips) };
  };
  const first = ratioOf(state.p0);
  let ratio = null;
  // the line of p0 snaps to the exponents of the partners
  const partner = (id, theta) => {
    const p0 = hw.PARTNER_PS.reduce((best, v) => (Math.abs(1 / v - theta) < Math.abs(1 / best - theta) ? v : best), hw.PARTNER_PS[0]);
    if (p0 === state.p0) return;
    state.p0 = p0;
    const next = ratioOf(p0);
    refresh(ratio, H.ratioTitle(p0), next.data, next.tip);
    ratio.kit.setHandles({ items: view.partnerHandles(p0, F), onChange: partner });
  };
  ratio = figure('holder/ratio', H.ratioTitle(state.p0), hw.drawLineChart, first.data, { wide: true, tip: first.tip, items: view.legends.holder(text), link: view.links.holder, handles: { items: view.partnerHandles(state.p0, F), onChange: partner } });
  return [
    h('p', { text: H.intro }),
    formulas(H.formulas),
    h('p', { text: H.youngIntro }),
    formulas(H.youngFormulas),
    h('p', { text: H.proofIntro }),
    formulas(H.proofFormulas),
    h('p', { text: H.consequencesIntro }),
    formulas(H.consequences),
    h('p', { text: H.meansText(means) }),
    charts(figure('holder/means', H.meansTitle, hw.drawLineChart, view.powerMeanData(means, F.decimal), { wide: true, tip: view.tips.powerMeans(means, text.tips), items: view.legends.powerMeans(text), table: MEANS_TABLE })),
    subtitle(H.meansTableTitle),
    table(
      'compact num wide-table whole',
      ['column', 'm1', 'm2', 'm4', 'm16', 'max', 'zeros'].map((c) => H.meansCols[c]),
      means.map((c, i) => ({ part: `series:${i}`, cells: [{ head: true, text: H.column(c.name) }, ...c.table.map((v) => ({ text: F.sig(v, 4) })), { text: F.sig(c.max, 4) }, { text: F.pct(c.zeros) }] })),
      MEANS_TABLE,
    ),
    h('p', { text: H.ratioText(rows, view.PARTNER_START) }),
    charts(ratio),
    subtitle(H.tableTitle),
    table(
      'compact num wide-table whole',
      ['p', 'q', 'normX', 'normY', 'dot', 'ratio', 'sum', 'bound'].map((c) => H.cols[c]),
      rows.map((r) => ({ class: r.p === 2 ? 'is-marked' : null, cells: [{ head: true, text: pText(r.p) }, { text: pText(r.q) }, { text: F.sig(r.normX, 6) }, { text: F.sig(r.normY, 6) }, { text: F.sig(Math.abs(r.dot), 6) }, { text: F.num(r.ratio, 4) }, { text: F.sig(r.sumNorm, 6) }, { text: F.sig(r.normXp + r.normYp, 6) }] })),
      view.LINKED_TABLES.holder,
    ),
    note(H.tableNote),
  ];
}

function tryYoungBlock() {
  const T = text.tryYoung;
  const p = () => hw.HOLDER_PS[state.youngP];
  const params = () => ({ p: p(), names: text.tryVectors.names });
  const ballsStart = view.ballsHandles(hw.HOLDER_PS[view.YOUNG_START.p]);
  if (!state.balls) state.balls = Object.fromEntries(ballsStart.map((x) => [x.id, [x.x, x.y]]));
  const youngText = () => T.youngReadout(hw.young(state.corner[0], state.corner[1], p()));
  const ballsText = () => {
    const { x, y } = state.balls;
    const star = hw.dualVector(x, p());
    const equal = Math.hypot(y[0] - star[0], y[1] - star[1]) < 1e-9;
    return T.ballsReadout({ x, y, dot: x[0] * y[0] + x[1] * y[1], equal, star });
  };
  const youngCaption = caption(youngText());
  const ballsCaption = caption(ballsText());
  const young = handlesBox('tryYoung/young', 'young', T.youngLabel, view.legends.young(text), {
    handles: placed(view.youngHandles(), { corner: state.corner }),
    scene: view.youngScene,
    constrain: view.youngConstrain,
    step: 0.05,
    params: params(),
    describe: (id, st) => T.corner(st.at.corner[0], st.at.corner[1]),
    onChange: (st) => {
      state.corner = st.at.corner;
      setCaption(youngCaption, youngText());
    },
  });
  const balls = handlesBox('tryYoung/balls', 'balls', T.ballsLabel, view.legends.balls(text), {
    handles: placed(ballsStart, state.balls),
    scene: view.ballsScene,
    constrain: view.ballsConstrain,
    step: 0.05,
    params: params(),
    describe: (id, st) => T.point(id, st.at[id]),
    onChange: (st) => {
      state.balls = { x: st.at.x, y: st.at.y };
      setCaption(ballsCaption, ballsText());
    },
  });
  const exponent = slider('hw9-young-p', T.pLabel(p(), hw.conjugate(p())), hw.HOLDER_PS.length - 1, state.youngP, (i) => {
    state.youngP = i;
    exponent.label(T.pLabel(p(), hw.conjugate(p())));
    young.source.setParams(params());
    balls.source.setParams(params());
    setCaption(youngCaption, youngText());
    setCaption(ballsCaption, ballsText());
  });
  const boxed = ({ stage, legend }, label) => h('figure', { class: 'figure kit-figure' }, stage, legend, h('figcaption', { text: label }));
  return tryBox(
    'hw9-try-young',
    text.sections.tryYoung,
    paras(T.intro),
    exponent.el,
    charts(boxed(young, T.youngTitle), boxed(balls, T.ballsTitle)),
    youngCaption,
    ballsCaption,
  );
}

const securityText = () => (ineq ? paras(text.holder.security(ineq)) : pending(text.ui.computing));

function tryAttackBlock() {
  const T = text.tryAttack;
  const F = text.fmt;
  const plane = view.attackPlane();
  const curves = view.evasionCurves();
  const start = view.attackHandles();
  if (!state.record) state.record = [start[0].x, start[0].y];
  const p = () => hw.ATTACK_PS[state.attackP];
  const eps = () => hw.ATTACK_EPS[state.attackEps];
  const params = () => ({ p: p(), eps: eps(), names: T.names });
  const score = (v) => plane.det.b + plane.det.w[0] * v[0] + plane.det.w[1] * v[1];
  const readoutText = () => T.readout(view.attackFacts(state.record, p(), eps()), curves.pair[state.attackP].shares[state.attackEps]);
  const readout = caption(readoutText());
  const attack = handlesBox('tryAttack/plane', 'attack', T.canvasLabel, view.legends.attack(text), {
    handles: placed(start, { record: state.record }),
    scene: view.attackScene,
    constrain: view.attackConstrain,
    step: 0.05,
    jump: true,
    params: params(),
    describe: (id, st) => T.handle(st.at.record, score(st.at.record)),
    tip: view.tips.attackPoint(text.tips),
    onChange: (st) => {
      state.record = st.at.record;
      setCaption(readout, readoutText());
    },
  });
  const normName = (v) => (v === Infinity ? T.norms.inf : v === 2 ? T.norms.two : T.norms.one);
  const pText = (v) => (v === Infinity ? '∞' : F.plain(v));
  const tableRegion = h('div');
  const updateTable = () => fill(
    tableRegion,
    table(
      'compact num wide-table whole',
      ['p', 'q', 'normPair', 'medianPair', 'sharePair', 'normFull', 'medianFull', 'shareFull'].map((c) => (typeof T.cols[c] === 'function' ? T.cols[c](eps()) : T.cols[c])),
      hw.ATTACK_PS.map((v, i) => {
        const pair = curves.pair[i];
        const full = curves.full[i];
        return { class: i === state.attackP ? 'is-marked' : null, cells: [{ head: true, text: `ℓ^${pText(v)}` }, { text: pText(hw.conjugate(v)) }, { text: F.sig(pair.normW, 4) }, { text: F.num(pair.median, 3) }, { text: F.pct(pair.shares[state.attackEps]) }, { text: F.sig(full.normW, 4) }, { text: F.num(full.median, 3) }, { text: F.pct(full.shares[state.attackEps]) }] };
      }),
    ),
  );
  let evasionFigure = null;
  let epsSlider = null;
  const changed = () => {
    attack.source.setParams(params());
    setCaption(readout, readoutText());
    updateTable();
  };
  const setEps = (i) => {
    state.attackEps = i;
    epsSlider.label(T.epsLabel(eps()));
    epsSlider.input.value = String(i);
    evasionFigure.kit.setHandles({ items: view.epsHandles(eps(), F), onChange: onEps });
    changed();
  };
  // the line of epsilon on the chart snaps to the sizes of the slider
  function onEps(id, v) {
    const i = hw.ATTACK_EPS.reduce((best, e, k) => (Math.abs(e - v) < Math.abs(hw.ATTACK_EPS[best] - v) ? k : best), 0);
    if (i !== state.attackEps) setEps(i);
  }
  epsSlider = slider('hw9-attack-eps', T.epsLabel(eps()), hw.ATTACK_EPS.length - 1, state.attackEps, (i) => setEps(i));
  evasionFigure = figure('tryAttack/evasion', T.chartTitle, hw.drawLineChart, view.evasionData(curves, F.decimal), { wide: true, tip: view.tips.evasion(curves, text.tips), items: view.legends.evasion(text), handles: { items: view.epsHandles(eps(), F), onChange: onEps } });
  updateTable();
  return tryBox(
    'hw9-try-attack',
    text.sections.tryAttack,
    paras(T.intro),
    choices('norm', T.pLabel, hw.ATTACK_PS.map((v, i) => [i, normName(v)]), state.attackP, (i) => {
      state.attackP = i;
      changed();
    }),
    epsSlider.el,
    attack.stage,
    attack.legend,
    readout,
    charts(evasionFigure),
    subtitle(T.tableTitle),
    tableRegion,
    note(T.tableNote),
    actions(T.reset, () => attack.source.setAt({ record: [start[0].x, start[0].y] })),
  );
}

// ---------------------------------------------------------------------------
// 2.1 Il dataset
// ---------------------------------------------------------------------------

function computeDataset() {
  const points = hw.datasetPoints(view.datasetChoice(state.choice, state.yours));
  const q = hw.quadraticModel(points.xs, points.ys);
  const ok = q.m.r !== null;
  data = {
    key: view.datasetKey(state.choice, state.yours),
    points,
    q,
    usable: ok,
    names: view.datasetNames(state.choice, text, state.yours.names),
    label: view.datasetLabel(state.choice, text),
    two: ok ? hw.twoParabolas(points.xs, points.ys) : null,
    chosen: ok ? view.equalityRow(points) : null,
    degrees: null,
    exact: null,
  };
}

function datasetControls() {
  const D = text.dataset;
  const N = text.names;
  const c = state.choice;
  const set = (patch) => {
    Object.assign(state.choice, patch);
    if ('source' in patch) fill(regions.controls, datasetControls());
    changeDataset();
  };
  const out = [choices('source', D.sourceLabel, hw.SOURCES.map((s) => [s, N.sources[s]]), c.source, (source) => set({ source }))];
  if (c.source === 'simulated') {
    const cs = slider('hw9-sim-c', D.cLabel(hw.CURVATURES[c.c]), hw.CURVATURES.length - 1, c.c, (v) => {
      cs.label(D.cLabel(hw.CURVATURES[v]));
      set({ c: v });
    });
    const sigma = slider('hw9-sim-sigma', D.sigmaLabel(hw.NOISES[c.sigma]), hw.NOISES.length - 1, c.sigma, (v) => {
      sigma.label(D.sigmaLabel(hw.NOISES[v]));
      set({ sigma: v });
    });
    const shift = slider('hw9-sim-shift', D.shiftLabel(hw.SHIFTS[c.shift]), hw.SHIFTS.length - 1, c.shift, (v) => {
      shift.label(D.shiftLabel(hw.SHIFTS[v]));
      set({ shift: v });
    });
    const n = slider('hw9-sim-n', D.nLabel(hw.SIM_SIZES[c.n]), hw.SIM_SIZES.length - 1, c.n, (v) => {
      n.label(D.nLabel(hw.SIM_SIZES[v]));
      set({ n: v });
    });
    out.push(cs.el, sigma.el, shift.el, n.el, h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: D.newSample, onclick: () => set({ draw: c.draw + 1 }) })));
  } else if (c.source === 'nslkdd') {
    const variables = (other) => hw.NSL_VARIABLES.filter((v) => v !== other).map((v) => [v, v]);
    out.push(
      h('div', { class: 'selects' }, select('hw9-nsl-x', D.xLabel, variables(c.y), c.x, (x) => set({ x, source: 'nslkdd' })), select('hw9-nsl-y', D.yLabel, variables(c.x), c.y, (y) => set({ y, source: 'nslkdd' }))),
      choices('class', D.classLabel, [['all', N.allClasses], ...hw.CLASSES.map((k) => [k, N.classes[k]])], c.cls, (cls) => set({ cls })),
      choices('transform', D.transformLabel, hw.TRANSFORMS.map((t) => [t, N.transforms[t]]), c.transform, (transform) => set({ transform })),
    );
  } else if (c.source === 'anscombe') {
    out.push(choices('set', D.setLabel, [0, 1, 2, 3].map((k) => [k, ['I', 'II', 'III', 'IV'][k]]), c.set, (s) => set({ set: s })));
  } else if (c.source === 'yours') out.push(note(D.yoursNote));
  return out;
}

function datasetStats() {
  const D = text.dataset;
  const F = text.fmt;
  const { points, q } = data;
  const m = q.m;
  const rows = [
    [D.statsRows.mean, F.sig(m.meanX, 6), F.sig(m.meanY, 6)],
    [D.statsRows.sd, F.sig(m.sdX, 5), F.sig(m.sdY, 5)],
    [D.statsRows.min, F.sig(m.minX, 6), F.sig(m.minY, 6)],
    [D.statsRows.max, F.sig(m.maxX, 6), F.sig(m.maxY, 6)],
    [D.statsRows.distinct, F.int(hw.distinctCount(points.xs)), F.int(hw.distinctCount(points.ys))],
  ];
  return [
    subtitle(D.statsTitle(data.label)),
    table('compact num', [D.statsCols.quantity, D.statsCols.x, D.statsCols.y], [{ cells: [{ head: true, text: D.statsRows.n }, { text: F.int(m.n) }, { text: '' }] }, ...rows.map(([name, x, y]) => ({ cells: [{ head: true, text: name }, { text: x }, { text: y }] }))]),
    m.r !== null && strong(D.together(q)),
  ];
}

function datasetSources() {
  const D = text.dataset;
  const c = state.choice;
  if (c.source === 'galton') return note(D.galtonSource);
  if (c.source === 'anscombe') return note(D.anscombeSource);
  if (c.source === 'simulated') return note(D.simulatedNote(hw.SIM_SIZES[c.n], hw.CURVATURES[c.c], hw.NOISES[c.sigma], hw.SHIFTS[c.shift]));
  if (c.source !== 'nslkdd') return null;
  return [
    note(D.citation),
    h('p', { class: 'actions' }, h('a', { href: hw.DATA_SOURCE.url, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: D.datasetLink }), h('a', { href: hw.DATA_SOURCE.paperUrl, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: D.paperLink })),
  ];
}

function datasetChart() {
  const D = text.dataset;
  const F = text.fmt;
  const { points, q, names } = data;
  if (!data.usable) return h('p', { text: D.constant(q.m.constantX ? names.x : names.y) });
  const chart = view.scatterData(points, q, names, { decimal: F.decimal });
  return charts(figure('dataset/scatter', D.chartTitle(names), hw.drawPlane, chart.data, { wide: true, tip: view.tips.scatter(chart.groups, q, names, text.tips), items: view.legends.scatter(text), note: chart.data.points[0].weights ? D.weightsNote : null }));
}

// ---------------------------------------------------------------------------
// Prova: la parabola da trascinare
// ---------------------------------------------------------------------------

function pointsSummary() {
  const T = text.tryParabola;
  const q = hw.quadraticModel(state.yours.xs, state.yours.ys);
  const out = [];
  if (state.yours.xs.length > hw.EDITOR_MAX) out.push(note(T.errors.editor(state.yours.xs.length)));
  out.push(caption(q.m.r === null ? T.errors.constant : T.summary(q)));
  return out;
}

/** The points changed (dragged, typed or reset): the summary follows, and the page if they are its dataset. */
function pointsChanged() {
  fill(regions.pointsSummary, pointsSummary());
  if (state.choice.source === 'yours') scheduleDatasetChange();
}

function tryParabolaBlock() {
  const T = text.tryParabola;
  const F = text.fmt;
  if (state.draft === null) state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, F.decimal), header: false };
  const labels = { point: T.point, xName: state.yours.names ? state.yours.names.x : 'X', yName: state.yours.names ? state.yours.names.y : 'Y' };
  const shown = state.yours.xs.length <= hw.EDITOR_MAX ? state.yours : { xs: state.yours.xs.slice(0, hw.EDITOR_MAX), ys: state.yours.ys.slice(0, hw.EDITOR_MAX) };
  const textarea = h('textarea', { id: 'hw9-points-input', rows: 8, ...PRIVATE_FIELD, 'aria-describedby': 'hw9-points-help' });
  textarea.value = state.draft.text;
  const help = h('p', { id: 'hw9-points-help', class: 'note', 'aria-live': 'polite' });
  const header = h('input', { type: 'checkbox' });
  header.checked = state.draft.header;
  const points = pointsBox('tryParabola/points', '', T.canvasLabel, view.legends.editor(text), {
    xs: shown.xs,
    ys: shown.ys,
    labels,
    onChange: (p) => {
      state.yours = { ...state.yours, xs: p.xs, ys: p.ys };
      state.draft = { text: hw.formatPoints(p.xs, p.ys, F.decimal), header: false };
      textarea.value = state.draft.text;
      header.checked = false;
      textarea.removeAttribute('aria-invalid');
      help.textContent = '';
      help.className = 'note';
      pointsChanged();
    },
  });
  const editor = points.source;
  const typed = () => {
    state.draft = { text: textarea.value.slice(0, 2000000), header: header.checked };
    const r = hw.parsePoints(state.draft.text, { header: state.draft.header });
    if (!r.ok) {
      textarea.setAttribute('aria-invalid', 'true');
      help.className = 'check is-bad';
      help.textContent = r.error === 'line' ? T.errors.line(r.line, r.text) : T.errors[r.error];
      return;
    }
    textarea.removeAttribute('aria-invalid');
    help.className = 'note';
    help.textContent = '';
    state.yours = { xs: r.xs, ys: r.ys, names: r.names };
    const first = r.xs.length <= hw.EDITOR_MAX ? r : { xs: r.xs.slice(0, hw.EDITOR_MAX), ys: r.ys.slice(0, hw.EDITOR_MAX) };
    editor.setLabels({ point: T.point, xName: r.names ? r.names.x : 'X', yName: r.names ? r.names.y : 'Y' });
    editor.setPoints(first.xs, first.ys);
    pointsChanged();
  };
  textarea.addEventListener('input', typed);
  header.addEventListener('change', typed);
  const reset = () => {
    state.yours = startPoints();
    state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, F.decimal), header: false };
    textarea.value = state.draft.text;
    header.checked = false;
    textarea.removeAttribute('aria-invalid');
    help.textContent = '';
    editor.setLabels({ point: T.point, xName: 'X', yName: 'Y' });
    editor.setPoints(state.yours.xs, state.yours.ys);
    pointsChanged();
  };
  const useButton = h('button', { type: 'button', class: 'btn', text: state.choice.source === 'yours' ? T.inUse : T.use, disabled: state.choice.source === 'yours', onclick: () => {
    state.choice.source = 'yours';
    fill(regions.controls, datasetControls());
    changeDataset();
  } });
  regions.useButton = useButton;
  regions.pointsSummary = h('div', null, pointsSummary());
  return tryBox(
    'hw9-try-parabola',
    text.sections.tryParabola,
    paras(T.intro(facts)),
    points.stage,
    points.legend,
    regions.pointsSummary,
    h('div', { class: 'pairs-input' }, h('label', { for: 'hw9-points-input', text: T.textLabel }), textarea, h('label', { class: 'checkbox' }, header, T.headerLabel), help),
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: T.reset, onclick: reset }), useButton),
  );
}

// ---------------------------------------------------------------------------
// 2.2 - 2.4 Il problema, le due parabole, R^2
// ---------------------------------------------------------------------------

function problemBlock() {
  const P = text.problem;
  const F = text.fmt;
  const { q, names } = data;
  const fits = q.identifiable ? [['line', q.line, ['a', 'b']], ['parabola', q.parabola, ['a', 'b', 'c']]] : [['line', q.line, ['a', 'b']]];
  const pOf = (test) => F.p(test.p, test.log10p);
  return [
    subtitle(P.tableTitle(names)),
    table(
      'compact num wide-table',
      ['model', 'term', 'estimate', 'se', 't', 'p'].map((c) => P.cols[c]),
      fits.flatMap(([model, fit, terms]) => terms.map((term, m) => ({ cells: [{ head: true, text: m === 0 ? P.models[model] : '' }, { text: P.terms[term] }, { text: F.sig(fit.coef[m], 6) }, { text: F.sig(fit.se[m], 4) }, { text: F.num(fit.t[m], 3) }, { text: fit.df > 0 ? pOf(hw.studentTwoSided(fit.t[m], fit.df)) : F.na }] }))),
    ),
    caption(P.result(q)),
  ];
}

function twoBlock() {
  const W = text.two;
  const F = text.fmt;
  const { points, two, names } = data;
  const chart = view.twoParabolasData(points, two, names, F.decimal);
  const equation = (fit, a, b) => (fit && fit.identifiable ? `${b} = ${F.sig(fit.coef.a, 4)} ${F.signed(fit.coef.b, 4)} ${a} ${F.signed(fit.coef.c, 4)} ${a}²` : F.na);
  return [
    charts(figure('two/parabolas', W.chartTitle(names), hw.drawPlane, chart.data, { wide: true, tip: view.tips.scatter(chart.groups, two.yx, names, text.tips), items: view.legends.two(text) })),
    subtitle(W.tableTitle),
    table('compact num', ['direction', 'line', 'parabola', 'coef'].map((c) => W.cols[c]), [
      { cells: [{ head: true, text: W.rows.yx }, { text: F.num(two.yx.r2, 6) }, { text: F.num(two.yx.R2, 6) }, { text: equation(two.yx, 'x', 'y') }] },
      { cells: [{ head: true, text: W.rows.xy }, { text: F.num(two.xy.r2, 6) }, { text: F.num(two.xy.R2, 6) }, { text: equation(two.xy, 'y', 'x') }] },
    ]),
    caption(W.result(two)),
  ];
}

function determinationBlock() {
  const D = text.determination;
  const F = text.fmt;
  const { points, q, names } = data;
  const chart = view.residualsData(points, q, { x: names.x, residual: text.names.residual }, F.decimal);
  const par = q.identifiable ? q.parabola : null;
  const cell = (fit, f) => (fit ? f(fit) : F.na);
  const rows = [
    ['sst', (f) => F.sig(f.sst, 6)],
    ['ssr', (f) => F.sig(f.ssr, 6)],
    ['sse', (f) => F.sig(f.sse, 6)],
    ['R2', (f) => F.num(f.ssr / f.sst, 6)],
    ['oneMinus', (f) => F.num(1 - f.sse / f.sst, 6)],
  ];
  return [
    charts(figure('determination/residuals', D.chartTitle(names), hw.drawPlane, chart.data, { wide: true, tip: view.tips.residuals(chart, names, text.tips), items: view.legends.residuals(text), note: D.chartNote })),
    subtitle(D.tableTitle),
    table('compact num', ['part', 'line', 'parabola'].map((c) => D.cols[c]), [
      ...rows.map(([k, f]) => ({ cells: [{ head: true, text: D.rows[k] }, { text: cell(q.line, f) }, { text: cell(par, f) }] })),
      { cells: [{ head: true, text: D.rows.corr }, { text: F.num(q.r2, 6) }, { text: q.identifiable ? F.num(q.fitCorr2, 6) : F.na }] },
      { cells: [{ head: true, text: D.rows.adj }, { text: F.num(q.adjLine, 6) }, { text: q.identifiable ? F.num(q.adjParabola, 6) : F.na }] },
    ]),
    caption(D.result(q, facts)),
  ];
}

// ---------------------------------------------------------------------------
// 2.5 Quando R^2 = r^2, e la sua prova
// ---------------------------------------------------------------------------

function updateEquality() {
  const E = text.equality;
  const F = text.fmt;
  const N = text.names;
  if (!equalityRows) {
    fill(regions.equality, pending(text.ui.computing));
    return;
  }
  const all = [...(data.chosen ? [{ key: 'chosen', ...data.chosen }] : []), ...equalityRows];
  const exact = (r) => {
    if (r.singular) return E.singular;
    if (r.fitEqual === null || r.fitEqual === undefined) return F.na;
    return `${r.fitEqual ? text.ui.yes : text.ui.no} / ${r.decomposition ? text.ui.yes : text.ui.no}`;
  };
  fill(
    regions.equality,
    table(
      'compact num wide-table',
      ['dataset', 'n', 'r2', 'R2', 'gap', 'partial', 'p', 'exact'].map((c) => E.cols[c]),
      all.map((r) => ({ class: r.key === 'chosen' ? 'is-marked' : null, cells: [{ head: true, text: N.datasets[r.key] }, { text: F.int(r.n) }, { text: F.num(r.r2, 6) }, { text: F.num(r.R2, 6) }, { text: F.sig(r.gap, 3) }, { text: r.identifiable ? F.num(r.partial, 4) : F.na }, { text: r.identifiable && Number.isFinite(r.pF) ? F.p(r.pF, r.log10pF) : F.na }, { text: exact(r) }] })),
    ),
    note(E.tableNote(data.label)),
    h('p', { text: E.result(all) }),
  );
}

function tryEqualityBlock() {
  const T = text.tryEquality;
  const F = text.fmt;
  const s = state.equality;
  const chartsBox = h('div');
  const readout = h('div');
  const names = { x: 'x', y: 'y' };
  let curveKey = null;
  let curve = null;
  const flatButton = h('button', { type: 'button', 'data-control': 'flat', class: 'btn', 'aria-pressed': String(s.flat), text: s.flat ? T.flatOn : T.flatOff, onclick: () => {
    s.flat = !s.flat;
    flatButton.textContent = s.flat ? T.flatOn : T.flatOff;
    flatButton.setAttribute('aria-pressed', String(s.flat));
    update();
  } });
  function update() {
    const sample = view.equalitySample(s);
    const q = hw.quadraticModel(sample.xs, sample.ys);
    const exactCheck = hw.exactQuadratic(sample.xs, sample.ys);
    const scatter = view.scatterData(sample, q, names, { decimal: F.decimal });
    const key = `${s.sigma}|${s.shift}|${s.n}`;
    if (key !== curveKey) {
      curveKey = key;
      curve = view.equalityCurve({ c: 0, sigma: s.sigma, shift: s.shift, n: s.n, flat: false });
    }
    fill(
      chartsBox,
      charts(
        figure('tryEquality/scatter', T.scatterTitle(s.flat), hw.drawPlane, scatter.data, { tip: view.tips.scatter(scatter.groups, q, names, text.tips), items: view.legends.scatter(text) }),
        figure('tryEquality/curve', T.curveTitle, hw.drawLineChart, view.equalityCurveData(curve, F.decimal), { tip: view.tips.equality(curve, text.tips), items: view.legends.equalityCurve(text) }),
      ),
    );
    readout.replaceChildren(caption(T.readout(q, exactCheck)));
  }
  const sliderOf = (id, label, values, key) => {
    const sl = slider(id, label(values[s[key]]), values.length - 1, s[key], (v) => {
      s[key] = v;
      sl.label(label(values[v]));
      update();
    });
    return sl.el;
  };
  update();
  return tryBox(
    'hw9-try-equality',
    text.sections.tryEquality,
    paras(T.intro),
    sliderOf('hw9-eq-c', T.cLabel, hw.CURVATURES, 'c'),
    sliderOf('hw9-eq-sigma', T.sigmaLabel, hw.NOISES, 'sigma'),
    sliderOf('hw9-eq-shift', T.shiftLabel, hw.SHIFTS, 'shift'),
    sliderOf('hw9-eq-n', T.nLabel, hw.SIM_SIZES, 'n'),
    h('p', { class: 'actions' }, flatButton),
    chartsBox,
    readout,
  );
}

// ---------------------------------------------------------------------------
// 2.6 Il test F e i gradi, 2.7 il condizionamento
// ---------------------------------------------------------------------------

function updateInference() {
  const I = text.inference;
  const F = text.fmt;
  if (!data.usable) {
    fill(regions.inference);
    return;
  }
  const rows = data.degrees;
  if (!rows) {
    // the charts of the dataset of before stay for the moment it takes to compute the new ones
    if (!regions.inference.querySelector('figure')) fill(regions.inference, pending(text.ui.computing));
    return;
  }
  const { points, q, names } = data;
  const top = rows[rows.length - 1].degree;
  const fit = view.degreeFitData(points, rows, top, names, F.decimal);
  const animation = rows.length > 1 ? view.degreeAnimation(points, rows, names, F.decimal) : null;
  fill(
    regions.inference,
    charts(
      figure('inference/degrees', I.degreesTitle(names), hw.drawLineChart, view.degreeData(rows, F.decimal), { tip: view.tips.degrees(rows, text.tips), items: view.legends.degrees(text), link: view.links.degrees, table: view.LINKED_TABLES.degrees }),
      figure('inference/fit', I.fitTitle(top), hw.drawPlane, fit.data, { tip: view.tips.fitPoint(fit.groups, names, text.tips), items: view.legends.degreeFit(text), note: animation ? I.fitNote : null, animation }),
    ),
    subtitle(I.tableTitle),
    table(
      'compact num wide-table',
      ['degree', 'r2', 'adj', 's', 'F', 'p', 'aic', 'bic'].map((c) => I.cols[c]),
      rows.map((r) => ({ class: r.degree === 2 ? 'is-marked' : null, cells: [{ head: true, text: String(r.degree) }, { text: F.num(r.r2, 6) }, { text: Number.isFinite(r.adjR2) ? F.num(r.adjR2, 6) : F.na }, { text: F.sig(r.s, 5) }, { text: r.F === null ? F.na : F.sig(r.F, 5) }, { text: r.p === null ? F.na : F.p(r.p, r.log10p) }, { text: F.num(r.aic, 2) }, { text: F.num(r.bic, 2) }] })),
      view.LINKED_TABLES.degrees,
    ),
    caption(I.result(q, rows)),
  );
}

function numericsTable() {
  const M = text.numerics;
  const F = text.fmt;
  const rows = view.numericRows();
  const maxUlps = Math.max(...rows.map((r) => hw.ulpDistance(r.centred, r.exact)));
  // the correct digits of a result: -log10 of its relative error from the exact value, 16 for the nearest double
  const digits = (v, exactValue) => {
    if (!Number.isFinite(v)) return M.singularValue;
    if (v === exactValue) return F.num(16, 1);
    return F.num(Math.min(16, Math.max(0, -Math.log10(Math.abs(v - exactValue) / Math.abs(exactValue)))), 1);
  };
  const kappa = (v) => (v === null || !Number.isFinite(v) ? M.singularValue : F.sig(v, 3));
  return [
    subtitle(M.tableTitle),
    table('compact num', ['offset', 'kappaRaw', 'normal', 'rawQr', 'centred'].map((c) => M.cols[c]), rows.map((r) => ({ cells: [{ head: true, text: r.offset === 0 ? '0' : F.power(r.offset) }, { text: kappa(r.kappa.raw) }, { text: digits(r.normal, r.exact) }, { text: digits(r.rawQr, r.exact) }, { text: digits(r.centred, r.exact) }] }))),
    note(M.tableNote(rows[0].exactText.slice(0, 22), rows[0].kappa.scaled)),
    h('p', { text: M.after(rows, facts.anscombe[1].r2, maxUlps) }),
  ];
}

function updateExact() {
  const M = text.numerics;
  const e = data.exact;
  if (!data.usable) {
    fill(regions.exact, subtitle(M.exactTitle), note(M.note));
    return;
  }
  if (!e) {
    fill(regions.exact, subtitle(M.exactTitle), pending(text.ui.computing));
    return;
  }
  const ulps = e.ok && data.q.R2 !== null ? hw.ulpDistance(data.q.R2, e.R2double) : null;
  fill(regions.exact, subtitle(M.exactTitle), check(e.ok ? e.fitEqual && e.decompositionEqual : e.reason === 'singular', M.exact(e, data.q, ulps)), note(M.note));
}

function parabolaSection() {
  const S = text.sections;
  const P = text.problem;
  const W = text.two;
  const D = text.determination;
  const E = text.equality;
  const I = text.inference;
  const M = text.numerics;
  regions.controls = h('div', null, datasetControls());
  regions.stats = h('div');
  regions.chart = h('div');
  regions.sources = h('div');
  regions.problem = h('div');
  regions.two = h('div');
  regions.determination = h('div');
  regions.equality = h('div');
  regions.inference = h('div');
  regions.exact = h('div');
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw9-parabola', 0, S.parabola),
    h('p', { text: text.parabola.intro }),
    title('hw9-dataset', 1, S.dataset),
    h('p', { text: text.dataset.intro(facts.nsl) }),
    regions.controls,
    regions.stats,
    regions.chart,
    regions.sources,
    tryParabolaBlock(),
    title('hw9-problem', 1, S.problem),
    paras(P.paras),
    formulas(P.formulas),
    h('p', { text: P.derivatives }),
    formulas(P.formulasNormal),
    h('p', { text: P.hessian }),
    h('p', { text: P.square }),
    formulas(P.formulasSquare),
    h('p', { text: P.squareAfter }),
    h('p', { text: P.orthogonal }),
    formulas(P.formulasOrthogonal),
    regions.problem,
    title('hw9-two', 1, S.two),
    paras(W.paras),
    formulas(W.formulas),
    h('p', { text: W.after }),
    regions.two,
    title('hw9-determination', 1, S.determination),
    paras(D.paras),
    formulas(D.formulas),
    subtitle(D.differencesTitle),
    list(D.differences),
    regions.determination,
    title('hw9-equality', 1, S.equality),
    theorem(E.theorem),
    formulas(E.formulas),
    paras(E.proof),
    subtitle(E.casesTitle),
    list(E.cases),
    subtitle(E.tableTitle),
    regions.equality,
    tryEqualityBlock(),
    title('hw9-inference', 1, S.inference),
    paras(I.paras),
    formulas(I.formulas),
    regions.inference,
    title('hw9-numerics', 1, S.numerics),
    paras(M.paras),
    formulas(M.formulas),
    numericsTable(),
    regions.exact,
  );
}

// ---------------------------------------------------------------------------
// 3. Le verifiche, 4. il riepilogo, 5. la storia, 6. le conclusioni
// ---------------------------------------------------------------------------

function updateVerify() {
  const V = text.checks;
  if (!checkRows) {
    fill(regions.checks, h('p', { text: V.intro }), pending(text.ui.computing));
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
              cells: [{ head: true, text: r.name }, { node: h('code', { text: String(r.expected) }) }, { node: h('code', { text: String(r.actual) }) }, { class: r.ok ? 'is-ok' : 'is-bad', node: h('span', { 'aria-label': r.ok ? V.ok : V.failed, text: r.ok ? '✓' : '✗' }) }],
            })),
        ),
      ]),
    ),
  );
}

/** The cells of a row of the summary of the tests, in the words of the current language. */
function testCells(r) {
  const T = text.tests;
  const F = text.fmt;
  const rows = T.rows;
  let head;
  if (r.key === 'order') head = rows.order(r.k);
  else if (r.key === 'bonferroni') head = rows.bonferroni(r.tests);
  else if (r.key === 'chosenF') head = rows.chosenF(data.label);
  else if (r.key === 'rLaw') head = rows.rLaw(r.n);
  else if (r.key.startsWith('lab:')) head = rows.lab(streamName(labRows.find((x) => x.key === r.lab)));
  else if (r.key.startsWith('F:')) head = rows.F(text.names.datasets[r.dataset]);
  else head = rows[r.key];
  const statistic = r.statistic === 'pmin' ? `${T.statistic.pmin} = ${F.p(r.value)}` : `${T.statistic[r.statistic]} = ${F.sig(r.value, 4)}`;
  return { ...head, statistic, p: F.p(r.p, r.log10p), verdict: r.reject ? T.verdicts.reject : T.verdicts.accept, expected: T.expected[r.expected], rejected: r.reject };
}

function updateTests() {
  if (!regions.tests) return;
  const T = text.tests;
  const reps = repsFacts();
  if (!reps || !streams || !streams.repeats || !equalityRows) {
    fill(regions.tests, h('p', { text: T.intro }), pending(text.ui.computing));
    return;
  }
  const lill = runs.lilliefors.value;
  const rows = view.testRows({
    path: path.analysis ? { ...path.analysis, uniform: path.uniform } : null,
    reps,
    k: state.k,
    superposition: streams.merged,
    repeats: streams.repeats,
    thin: streams.thin,
    lab: labRows,
    lilliefors: lill,
    rLaw: view.rLawFacts(hw.R_SIZES[state.rSize]),
    model: data.usable ? data.q : null,
    label: data.label,
    equality: equalityRows,
  });
  fill(
    regions.tests,
    h('p', { text: T.intro }),
    table(
      'discussion summary summary-tests',
      [T.cols.subject, T.cols.hypothesis, T.cols.statistic, T.cols.p, T.cols.verdict, T.cols.expected],
      rows.map((r) => {
        const c = testCells(r);
        return { class: c.rejected ? 'is-rejected' : null, cells: [{ head: true, text: c.subject }, { text: c.hypothesis }, { text: c.statistic }, { text: c.p }, { text: c.verdict }, { text: c.expected }] };
      }),
    ),
    !lill && note(T.pending),
  );
}

function historySection() {
  const H = text.history;
  return h(
    'section',
    { class: `${SECTION_CLASS} far` },
    title('hw9-history', 0, text.sections.history),
    h('p', { text: H.intro }),
    h('ol', { class: 'timeline' }, H.items.map((e) => h('li', { class: 'is-context' }, h('span', { class: 'year', text: e.year }), h('div', null, h('strong', { text: e.title }), h('p', { text: e.text }))))),
    h('p', { text: H.after }),
  );
}

function updateConclusion() {
  if (!regions.conclusion) return;
  const reps = repsFacts();
  const methods = runs.methods.key === processKey() ? runs.methods.value : null;
  if (!reps || !methods || !streams || !streams.repeats || !checkRows || !path.analysis) {
    fill(regions.conclusion, pending(text.ui.computing));
    return;
  }
  const smallest = Math.min(...reps.orders.map((o) => o.ks.p));
  const { lambda, R } = processNow();
  const q = data.q;
  fill(
    regions.conclusion,
    paras(text.conclusion.paras({
      methods,
      path: path.analysis,
      lambda,
      R,
      bonferroni: Math.min(1, smallest * reps.orders.length),
      dispersion: reps.dispersion.ratio,
      every: streams.thin.every,
      cvRegular: streams.thin.cvRegular,
      corrRegular: streams.repeats.regular.m.r,
      lab: labFacts,
      label: data.label,
      r2: q.r2,
      R2: q.R2,
      pF: data.usable && q.identifiable && q.df > 0 ? q.pF : null,
      log10pF: q.log10pF,
      checks: checkRows.length,
      rLaw: view.rLawFacts(4),
      inequality: ineq,
    })),
  );
}

// ---------------------------------------------------------------------------
// Il dataset cambia: le sezioni che ne dipendono si ridisegnano
// ---------------------------------------------------------------------------

function changeDataset() {
  computeDataset();
  fill(regions.stats, datasetStats());
  fill(regions.chart, datasetChart());
  fill(regions.sources, datasetSources());
  if (regions.useButton) {
    const inUse = state.choice.source === 'yours';
    regions.useButton.disabled = inUse;
    regions.useButton.textContent = inUse ? text.tryParabola.inUse : text.tryParabola.use;
  }
  const ok = data.usable;
  fill(regions.problem, ok && problemBlock());
  fill(regions.two, ok && data.two && twoBlock());
  fill(regions.determination, ok && determinationBlock());
  updateEquality();
  updateInference();
  updateExact();
  updateTests();
  updateConclusion();
  // the degrees and the exact arithmetic after the drawing
  const mine = data;
  setTimeout(() => {
    if (data !== mine || !mine.usable) return;
    mine.degrees = hw.degreeTable(mine.points.xs, mine.points.ys);
    mine.exact = hw.exactQuadratic(mine.points.xs, mine.points.ys);
    updateInference();
    updateExact();
  }, 30);
}

// dragging the reader's points while they are the dataset: one redrawing per frame
let datasetFrame = 0;
function scheduleDatasetChange() {
  if (datasetFrame) return;
  datasetFrame = requestAnimationFrame(() => {
    datasetFrame = 0;
    changeDataset();
  });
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
  document.title = 'Homework #9 - Statistics';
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
  text = HW9_TEXTS[state.lang];
  stopLive();
  renderChrome();
  // the reader's points are written again with the decimal separator of the language
  state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, text.fmt.decimal), header: false };
  const p = processNow();
  path = view.pathFacts({ lambda: p.lambda, T: p.T, draw: state.process.draw, method: state.process.method });
  computeDataset();
  regions.checks = h('div');
  regions.tests = h('div');
  regions.conclusion = h('div');
  const app = document.getElementById('app');
  fill(
    app,
    assignmentSection(),
    poissonSection(),
    parabolaSection(),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw9-checks', 0, text.sections.checks), regions.checks),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw9-tests', 0, text.sections.tests), regions.tests),
    historySection(),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw9-conclusion', 0, text.sections.conclusion), regions.conclusion),
    toTopButton(),
  );
  updatePath();
  updateMethods();
  updateInterarrival();
  updateArrival();
  updateCounts();
  updateTryBuild();
  if (!streams) computeStreams();
  updateSuperposition();
  changeDataset();
  updateVerify();
  startProcessRuns();
  if (!streams.repeats) changeStreams();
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
  facts = view.pageFacts();
  labRows = view.labRows();
  labFacts = view.labFacts(labRows);
  render();
  // i p-value di Lilliefors a fette, una volta sola
  runs.lilliefors.start('lab', () => view.labLillieforsSteps(), () => {
    if (!runs.lilliefors.value) return;
    updateLabCharts();
    updateLabTable();
    updateTests();
  });
  // i calcoli lenti partono dopo il primo disegno della pagina
  setTimeout(() => {
    try {
      equalityRows = view.equalityRows();
      ineq = view.inequalityFacts();
      checkRows = hw.verifyAll();
    } catch (error) {
      checkRows = [{ group: 'data', name: text.ui.error(error instanceof Error ? error.message : String(error)), expected: '', actual: '', ok: false }];
    }
    updateEquality();
    fill(regions.cauchyAfter, cauchyAfter());
    fill(regions.anscombe, anscombeTable());
    fill(regions.security, securityText());
    updateVerify();
    updateTests();
    updateConclusion();
  }, 50);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
})();
