/*
 * Homework #10 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework10.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-10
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

// src/pages/statistics/hw10/view.js
// La logica di presentazione dell'Homework #10, comune alla pagina del sito e
// al programma scaricabile: le sezioni e il loro indice, i modelli (i
// parametri che i comandi cambiano e le simulazioni che ne dipendono), i dati
// dei grafici, le legende a pulsanti, le etichette sotto il puntatore, i
// legami fra grafici e tabelle, le righe del riepilogo dei test.
//
// Ogni sezione e' descritta una volta sola, come lista di blocchi (sezione 5:
// paragrafi, formule, comandi, grafici, tabelle, maniglie da trascinare). La
// pagina React e il programma in JavaScript puro sono due lettori di questi
// blocchi, e non sanno di che cosa parlano: un contenuto nuovo si aggiunge
// qui, e compare uguale in tutti e due. I calcoli sono in homework10.js, le
// parole in texts.js.
const hw = Homework10;
const { glue } = kitGlue$;

// ---------------------------------------------------------------------------
// 1. Le sezioni
// ---------------------------------------------------------------------------

/** The sections of the page, in order: the level of the title, and the models whose state they show. The index of the page and of the program is built from here. */
const SECTIONS = [
  { id: 'hw10-assignment', key: 'assignment', level: 0, uses: [] },
  { id: 'hw10-processes', key: 'processes', level: 0, uses: [] },
  { id: 'hw10-bridge', key: 'bridge', level: 1, uses: ['bridge'] },
  { id: 'hw10-gbm', key: 'gbm', level: 1, uses: ['gbm'] },
  { id: 'hw10-ou', key: 'ou', level: 1, uses: ['ou'] },
  { id: 'hw10-compare', key: 'compare', level: 1, uses: ['gbm', 'ou', 'calibration'] },
  { id: 'hw10-try-pair', key: 'tryPair', level: 2, uses: ['pair'] },
  { id: 'hw10-error', key: 'error', level: 1, uses: ['error'] },
  { id: 'hw10-try-euler', key: 'tryEuler', level: 2, uses: ['euler'] },
  { id: 'hw10-recognize', key: 'recognize', level: 1, uses: ['nulls', 'power'] },
  { id: 'hw10-try-guess', key: 'tryGuess', level: 2, uses: ['quiz'] },
  { id: 'hw10-real', key: 'real', level: 1, uses: ['real', 'nulls'] },
  { id: 'hw10-limit', key: 'limit', level: 0, uses: [] },
  { id: 'hw10-statement', key: 'statement', level: 1, uses: [] },
  { id: 'hw10-transform', key: 'transform', level: 1, uses: [] },
  { id: 'hw10-distance', key: 'distance', level: 1, uses: [] },
  { id: 'hw10-try-limit', key: 'tryLimit', level: 2, uses: ['limit'] },
  { id: 'hw10-samples', key: 'samples', level: 1, uses: ['samples'] },
  { id: 'hw10-converse', key: 'converse', level: 1, uses: [] },
  { id: 'hw10-inequalities', key: 'inequalities', level: 0, uses: [] },
  { id: 'hw10-markov', key: 'markov', level: 1, uses: [] },
  { id: 'hw10-chebyshev', key: 'chebyshev', level: 1, uses: [] },
  { id: 'hw10-equality', key: 'equality', level: 1, uses: [] },
  { id: 'hw10-try-masses', key: 'tryMasses', level: 2, uses: ['masses'] },
  { id: 'hw10-continuous', key: 'continuous', level: 1, uses: ['density'] },
  { id: 'hw10-tighter', key: 'tighter', level: 1, uses: [] },
  { id: 'hw10-alarm', key: 'alarm', level: 1, uses: ['alarm'] },
  { id: 'hw10-checks', key: 'checks', level: 0, uses: ['checks'] },
  { id: 'hw10-tests', key: 'tests', level: 0, uses: ['gbm', 'ou', 'nulls', 'samples', 'calibration'] },
  { id: 'hw10-history', key: 'history', level: 0, uses: [] },
  { id: 'hw10-conclusion', key: 'conclusion', level: 0, uses: ['gbm', 'ou', 'samples', 'checks'] },
];

/** The entries of the index: the sections with their titles in the current language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

/** The sections grouped as the page shows them: every title of level 0 opens a group, which holds the titles below it. */
const GROUPS = SECTIONS.reduce((groups, s) => {
  if (s.level === 0) groups.push([s]);
  else groups[groups.length - 1].push(s);
  return groups;
}, []);

// ---------------------------------------------------------------------------
// 2. I modelli (chartkit/kitSpec.js): parametri e simulazioni
// ---------------------------------------------------------------------------

/** The trajectories of a process and what they say, as one simulation. */
function* trajectories(process, { R, draw, ...params }) {
  const sim = yield* hw.trajectorySteps({ process, params, R, draw });
  return { sim, facts: hw.trajectoryFacts(sim) };
}

/** The laws of Dickey and Fuller's statistic under the null hypothesis: for the paths to guess and for the 730 days. */
function* nullLaws() {
  const quiz = yield* hw.dfNullSteps({ n: hw.QUIZ_STEPS, j: 0 });
  const days = yield* hw.dfNullSteps({ n: hw.SERIES_DAYS - 1, j: 1 });
  return { quiz, days };
}

/** The checks, one at a time. */
function* checkSteps() {
  const rows = [];
  for (const v of hw.CHECK_VECTORS) {
    rows.push(hw.verifyOne(v));
    yield { done: rows.length, total: hw.CHECK_VECTORS.length };
  }
  return rows;
}

/**
 * The models of the sections with controls or with a simulation: the
 * parameters as the page opens, and `simulate(params)`, a generator of the
 * library run in slices of a few milliseconds. The order is the one in which
 * the simulations run at the opening: that of the page.
 */
const MODELS = Object.freeze({
  bridge: { params: { n: hw.JUMP_RATE_DEFAULT, draw: 0 } },
  gbm: { params: { ...hw.GBM_DEFAULT, R: 2000, draw: 0 }, simulate: (p) => trajectories('gbm', p) },
  ou: { params: { ...hw.OU_DEFAULT, R: 2000, draw: 0 }, simulate: (p) => trajectories('ou', p) },
  pair: { params: { ...hw.PAIR_DEFAULT } },
  error: { params: { ...hw.STRONG_DEFAULT }, simulate: (p) => hw.strongSteps(p) },
  euler: { params: { ...hw.EULER_DEFAULT } },
  nulls: { params: {}, simulate: nullLaws },
  power: { params: {}, simulate: () => hw.powerSteps() },
  quiz: { params: { ...hw.QUIZ_DEFAULT } },
  real: { params: { series: 'scans', model: 'ou' } },
  limit: { params: { lambda: [...hw.LIMIT_DEFAULT.lambda], n: hw.LIMIT_DEFAULT.n, show: 'difference' } },
  masses: { params: { inequality: hw.MASS_DEFAULT.inequality, weights: [...hw.MASS_DEFAULT.weights], a: hw.MASS_DEFAULT.a, eps: hw.MASS_DEFAULT.eps } },
  density: { params: { ...hw.DENSITY_DEFAULT } },
  alarm: { params: { ...hw.ALARM_DEFAULT } },
  samples: { params: {}, simulate: () => hw.limitSampleSteps({ lambda: hw.LIMIT_DEFAULT.lambda }) },
  calibration: { params: {}, simulate: () => hw.calibrationSteps({ gbm: hw.GBM_DEFAULT, ou: hw.OU_DEFAULT }) },
  checks: { params: {}, simulate: checkSteps },
});

/**
 * One simulation at a time: those asked for while `opening` is true wait
 * their turn in the order of the page, those that come later, from the
 * reader's hand, go before them. Returns the `runner` of the models
 * (kitSpec.createModel) and `open(run)`, which calls run() as the opening.
 */
function takeTurns(run = hw.runStepsAsync) {
  const queue = [];
  let busy = false;
  let opening = false;
  const next = () => {
    const job = queue.shift();
    busy = !!job;
    if (!job) return;
    run(job.make).then(job.resolve, job.reject).then(next);
  };
  return {
    runner: (make) =>
      new Promise((resolve, reject) => {
        const job = { make, resolve, reject };
        if (opening) queue.push(job);
        else queue.unshift(job);
        if (!busy) {
          busy = true;
          Promise.resolve().then(next);
        }
      }),
    open(start) {
      opening = true;
      start();
      opening = false;
    },
  };
}

/**
 * All the models of the page, made with the kit's `createModel`, with their
 * simulations one at a time: { models, set(key, params), start(), destroy() }.
 * `set` is what the blocks call; it leaves a model alone when the parameters
 * are those it already has.
 */
function createModels(createModel) {
  const turns = takeTurns();
  const models = Object.fromEntries(Object.entries(MODELS).map(([key, options]) => [key, createModel({ ...options, runner: turns.runner })]));
  return {
    models,
    set(key, params) {
      if (JSON.stringify(models[key].get().params) !== JSON.stringify(params)) models[key].setParams(params);
    },
    start: () => turns.open(() => Object.keys(MODELS).forEach((key) => MODELS[key].simulate && models[key].setParams(models[key].get().params))),
    destroy: () => Object.values(models).forEach((model) => model.destroy()),
  };
}

/** Several models as one store: get() gives the list of their states, the same list until one of them changes. */
function joinModels(models, keys) {
  let last = null;
  return {
    subscribe(fn) {
      const offs = keys.map((key) => models[key].subscribe(fn));
      return () => offs.forEach((off) => off());
    },
    get() {
      const now = keys.map((key) => models[key].get());
      if (!last || now.some((s, i) => s !== last[i])) last = now;
      return last;
    },
  };
}

// ---------------------------------------------------------------------------
// 3. I dati dei grafici
// ---------------------------------------------------------------------------

/** The largest of some values given by a function over a list. */
const largest = (list, f = Math.abs) => list.reduce((m, v) => Math.max(m, f(v)), 0);

/** The counts of the values in `bins` classes of equal width on [lo, hi], as densities of the whole sample; what falls outside is counted in `outside`. */
function histogramOf(values, lo, hi, bins) {
  const width = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  let outside = 0;
  for (let i = 0; i < values.length; i++) {
    const k = Math.floor((values[i] - lo) / width);
    if (k >= 0 && k < bins) counts[k] += 1;
    else outside += 1;
  }
  return { bars: counts.map((count, k) => ({ from: lo + k * width, to: lo + (k + 1) * width, count, value: count / (values.length * width) })), outside, total: values.length };
}

/** The frames of a chart that grows with the time: `frames` steps, data(share) for the part of it up to now. */
const growing = (frames, ms, data) => ({ frames, ms, at: (t) => data((t + 1) / frames) });

// --- 1.1 Dalla passeggiata al moto browniano

/** The three paths of 1.1 up to the share `upto` of the time; the points answer the pointer but are not drawn. */
function bridgeData(b, F, names, upto = 1) {
  const cut = (points) => (upto >= 1 ? points : points.filter(([t]) => t <= upto));
  const layers = [
    { key: 'walk', points: b.walk, color: 0, width: 1.8 },
    { key: 'poisson', points: b.poisson, color: 1, width: 1.5 },
    { key: 'brownian', points: b.brownian, color: 2, width: 1.2 },
  ];
  const top = 1.08 * Math.max(2, ...layers.map((l) => largest(l.points, ([, y]) => Math.abs(y))));
  return {
    x0: 0,
    x1: 1,
    y0: -top,
    y1: top,
    xTicks: [0, 0.2, 0.4, 0.6, 0.8, 1],
    yTicks: hw.niceTicks(-top, top, 5),
    xName: names.time,
    aspect: 0.56,
    decimal: F.decimal,
    curves: layers.map((l) => ({ points: cut(l.points), color: l.color, width: l.width, part: l.key })),
    points: layers.map((l) => {
      const shown = cut(l.points);
      return { xs: shown.map(([t]) => t), ys: shown.map(([, y]) => y), part: l.key, ghost: true };
    }),
  };
}

/** The exact distances of 1.1 from the normal law at time 1, for every number of jumps, with the chosen one marked. */
const walkDistances = hw.JUMP_RATES.map(hw.walkDistance);
const poissonDistances = hw.JUMP_RATES.map(hw.poissonDistance);
function normalDistanceData(n, F) {
  const at = hw.JUMP_RATES.indexOf(n);
  const only = (list) => list.map((v, i) => (i === at ? v : null));
  return {
    x: hw.JUMP_RATES,
    logX: true,
    logY: true,
    yMin: 0.003,
    yMax: 0.3,
    yTicks: [0.003, 0.01, 0.03, 0.1, 0.3],
    xTicks: [4, 10, 100, 1000],
    decimal: F.decimal,
    series: [
      { values: walkDistances, colorIndex: 0 },
      { values: poissonDistances, colorIndex: 1 },
      { values: only(walkDistances), colorIndex: 0, dotsOnly: true },
      { values: only(poissonDistances), colorIndex: 1, dotsOnly: true },
    ],
  };
}
const bridgeFacts = (n) => ({ walk: hw.walkDistance(n), poisson: hw.poissonDistance(n) });

// --- 1.2, 1.3 Le traiettorie di un processo

const FAN_PATHS = Array.from({ length: hw.SHOWN }, (_, i) => `series:${i + 1}`);
/** The places of the lines of a fan chart after the trajectories; the guides (guides.js) light them one at a time. */
const FAN = Object.freeze({ band: 0, mean: hw.SHOWN + 1, median: hw.SHOWN + 2, measured: hw.SHOWN + 3 });

/** The vertical range of the trajectories: the band that holds nine in ten of them, with some room. */
function fanRange(key, params, T) {
  const law = hw.PROCESSES[key];
  const times = Array.from({ length: 20 }, (_, i) => ((i + 1) * T) / 20);
  const high = Math.max(params.start, ...times.map((t) => Math.max(law.quantile(0.985, t, params), law.mean(t, params))));
  const low = Math.min(params.start, ...times.map((t) => law.quantile(0.015, t, params)));
  return key === 'gbm' ? [0, 1.05 * high] : [low - 0.08 * (high - low), high + 0.08 * (high - low)];
}

/** The first trajectories of a simulation (thin lines) against the exact law at every time: the mean, the median (for Ornstein and Uhlenbeck's process the level), the band that holds 90% of them, and the simulated means as dots. */
function fanData({ sim, facts }, F) {
  const { process: key, params, shown, T, n } = sim;
  const law = hw.PROCESSES[key];
  const x = Float64Array.from({ length: n + 1 }, (_, i) => (i * T) / n);
  const [yMin, yMax] = fanRange(key, params, T);
  const over = (f) => Array.from(x, (t, i) => (i === 0 ? params.start : f(t)));
  return {
    x: Array.from(x),
    yMin,
    yMax,
    zoomed: true,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: hw.niceTicks(yMin, yMax, 5),
    decimal: F.decimal,
    series: [
      { values: over(() => null).fill(null), band: Array.from(x, (t, i) => (i === 0 ? [params.start, params.start] : [law.quantile(0.05, t, params), law.quantile(0.95, t, params)])), colorIndex: 0, fixed: true },
      ...shown.map((path) => ({ values: Array.from(path), colorIndex: 0, width: 1, alpha: 0.45, dots: false })),
      { values: over((t) => law.mean(t, params)), colorIndex: 1, dots: false, fixed: true, width: 2.4 },
      { values: key === 'gbm' ? over((t) => law.median(t, params)) : over(() => params.level).fill(params.level), colorIndex: 2, dashed: true, width: 2, fixed: true },
      { values: Array.from(x, (_, i) => (i > 0 && i % (4 * hw.KEEP_EVERY) === 0 ? facts.over[i / hw.KEEP_EVERY].mean : null)), colorIndex: 3, dotsOnly: true },
    ],
  };
}

/** An animation that draws the trajectories from left to right. */
function fanAnimation(chart) {
  const frames = 80;
  const last = chart.x.length - 1;
  return {
    frames,
    ms: 45,
    at: (t) => {
      const upto = Math.round((last * (t + 1)) / frames);
      return { ...chart, series: chart.series.map((s) => (s.fixed ? s : { ...s, values: s.values.map((v, i) => (i <= upto ? v : null)) })) };
    },
  };
}

const LAW_BINS = 44;

/** The range of the histogram of the values of a process, the same at every time. */
function lawRange(key, params, T) {
  const law = hw.PROCESSES[key];
  const high = Math.max(params.start, law.quantile(0.985, T, params));
  const low = Math.min(params.start, law.quantile(key === 'gbm' ? 0.001 : 0.002, T, params));
  const pad = 0.04 * (high - low);
  return [key === 'gbm' && low < 0.3 * high ? 0 : low - pad, high + pad];
}

/** The values of all the trajectories at the kept time k (bars) against the exact density at the same time (curve). The axes are those of the last time. */
function lawData({ sim }, F, k = sim.times.length - 1) {
  const { process: key, params, values, times, T } = sim;
  const law = hw.PROCESSES[key];
  const [lo, hi] = lawRange(key, params, T);
  const last = histogramOf(values[values.length - 1], lo, hi, LAW_BINS);
  const end = last.bars.map((b) => law.pdf((b.from + b.to) / 2, T, params));
  const now = histogramOf(values[k], lo, hi, LAW_BINS);
  const yMax = 1.5 * Math.max(...last.bars.map((b) => b.value), ...end);
  return {
    x0: lo,
    x1: hi,
    bars: now.bars,
    total: now.total,
    outside: now.outside,
    time: times[k],
    curve: k === 0 ? null : hw.curvePoints((x) => law.pdf(x, times[k], params), lo, hi, 240),
    marker: k === 0 ? params.start : law.mean(times[k], params),
    yMax,
    yTicks: hw.niceTicks(0, yMax, 4),
    xTicks: hw.niceTicks(lo, hi, 6),
    decimal: F.decimal,
  };
}

/** The law of the values as the time goes: one step for every kept time after the first. */
const lawAnimation = (result, F) => ({ frames: result.sim.times.length - 1, ms: 130, at: (t) => lawData(result, F, t + 1) });

/** The rows "theory against simulation" at the end: { key, theory, measured, share } (share: a probability). */
function endRows({ sim, facts }) {
  const law = hw.PROCESSES[sim.process];
  const { params, T } = sim;
  return [
    { key: 'mean', theory: law.mean(T, params), measured: facts.end.mean },
    { key: 'median', theory: law.median(T, params), measured: facts.end.median },
    { key: 'sd', theory: Math.sqrt(law.variance(T, params)), measured: facts.end.sd },
    { key: 'low', theory: law.quantile(0.05, T, params), measured: facts.end.low },
    { key: 'high', theory: law.quantile(0.95, T, params), measured: facts.end.high },
    { key: 'below', theory: hw.belowStart(sim.process, T, params), measured: facts.end.below, share: true },
  ];
}

// --- 1.4 Il confronto

/** The variance over the trajectories as the time goes, on a logarithmic axis: the exact curves of the two processes and of a Brownian motion with the same diffusion as the first at the start, the measured ones as dots. */
function varianceData(gbm, ou, F) {
  const times = gbm.sim.times.slice(1);
  const g = gbm.sim.params;
  const o = ou.sim.params;
  const exactG = times.map((t) => hw.GBM.variance(t, g));
  const exactO = times.map((t) => hw.OU.variance(t, o));
  const plain = times.map((t) => (g.sigma * g.start) ** 2 * t);
  const dots = (facts) => facts.over.slice(1).map((s, i) => ((i + 1) % 4 === 0 ? s.variance : null));
  const all = [...exactG, ...exactO, ...plain];
  const yMin = 10 ** Math.floor(Math.log10(Math.min(...all)));
  const yMax = 10 ** Math.ceil(Math.log10(Math.max(...all)));
  return {
    x: times,
    xMin: 0,
    xMax: times[times.length - 1],
    logY: true,
    yMin,
    yMax,
    yTicks: hw.axisTicks(yMin, yMax, true),
    xTicks: [0, 1, 2, 3, 4],
    decimal: F.decimal,
    series: [
      { values: exactG, colorIndex: 0, dots: false },
      { values: exactO, colorIndex: 1, dots: false },
      { values: plain, colorIndex: 6, dashed: true },
      { values: dots(gbm.facts), colorIndex: 0, dotsOnly: true },
      { values: dots(ou.facts), colorIndex: 1, dotsOnly: true },
    ],
  };
}

/** The memory of the two processes: the correlation between the value at half time and the later ones, exact (lines) and over the trajectories (dots). */
function memoryData(gbm, ou, F) {
  const x = gbm.facts.memory.lags;
  const dots = (list) => list.map((v, i) => (i % 2 === 0 ? v : null));
  return {
    x,
    yMin: Math.min(0, ...ou.facts.memory.measured) - 0.04,
    yMax: 1.05,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xTicks: [0, 0.5, 1, 1.5, 2],
    decimal: F.decimal,
    series: [
      { values: gbm.facts.memory.exact, colorIndex: 0, dots: false },
      { values: ou.facts.memory.exact, colorIndex: 1, dots: false },
      { values: dots(gbm.facts.memory.measured), colorIndex: 0, dotsOnly: true },
      { values: dots(ou.facts.memory.measured), colorIndex: 1, dotsOnly: true },
    ],
  };
}

// --- Prova: lo stesso rumore, due processi

/** The limits of the two lines to drag: the common start and the level. */
const PAIR_LIMITS = Object.freeze({ min: 40, max: 200, step: 5 });

/** Both processes on the same noise, and as dashed lines what they would have done without the push. The axis does not depend on the lines that are dragged, so it stays still under the pointer. */
function pairData(params, pair, F) {
  const still = hw.pairPaths({ ...params, start: hw.START, level: hw.START, shock: 0 });
  const high = 1.15 * Math.max(PAIR_LIMITS.max * 1.1, largest(Array.from(still.calm.gbm)), largest(Array.from(still.calm.ou)));
  const low = Math.min(0, 1.1 * Math.min(...still.calm.ou));
  const pushed = params.shock !== 0;
  const from = (list) => Array.from(list, (v, i) => (pushed && i >= pair.at - 1 ? v : null));
  return {
    x: Array.from(pair.times),
    yMin: low,
    yMax: high,
    zoomed: true,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: hw.niceTicks(low, high, 5),
    decimal: F.decimal,
    series: [
      { values: Array.from(pair.pushed.gbm), colorIndex: 0, dots: false, width: 1.8 },
      { values: Array.from(pair.pushed.ou), colorIndex: 1, dots: false, width: 1.8 },
      { values: from(pair.calm.gbm), colorIndex: 0, dashed: true, width: 1.4 },
      { values: from(pair.calm.ou), colorIndex: 1, dashed: true, width: 1.4 },
      { values: Array.from(pair.times, () => params.level), colorIndex: 6, dotted: true, fixed: true },
    ],
  };
}

/** The lines to drag on the chart of the pair: the start, the level and, when there is a push, its time. */
function pairHandles(params, words) {
  const items = [
    { id: 'start', axis: 'y', value: params.start, ...PAIR_LIMITS, label: words.start(params.start) },
    { id: 'level', axis: 'y', value: params.level, ...PAIR_LIMITS, label: words.level(params.level) },
  ];
  if (params.shock !== 0) items.push({ id: 'shockAt', axis: 'x', value: params.shockAt, min: 0.2, max: 3.8, step: 0.1, label: words.shock(params.shock) });
  return items;
}

/** The Brownian path that drives both processes. */
function noiseData(pair, F) {
  const top = 1.1 * Math.max(1, largest(Array.from(pair.noise)));
  return { x: Array.from(pair.times), yMin: -top, yMax: top, xTicks: [0, 1, 2, 3, 4], yTicks: hw.niceTicks(-top, top, 5), decimal: F.decimal, series: [{ values: Array.from(pair.noise), colorIndex: 2, dots: false, width: 1.5 }] };
}

/** What is left of a push after a time, as a share: all of it for geometric Brownian motion, e^(-theta t) for Ornstein and Uhlenbeck's process. */
function leftData(theta, F) {
  const x = Array.from({ length: 41 }, (_, i) => i / 20);
  return {
    x,
    yMin: 0,
    yMax: 1.1,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xTicks: [0, 0.5, 1, 1.5, 2],
    decimal: F.decimal,
    series: [
      { values: x.map(() => 1), colorIndex: 0, dots: false },
      { values: x.map((t) => Math.exp(-theta * t)), colorIndex: 1, dots: false },
    ],
  };
}

// --- 1.5 L'errore di Eulero-Maruyama

const SCHEMES = Object.freeze(['euler', 'milstein', 'ou']);

/** The strong errors against the number of steps, on logarithmic axes: the exact curves and the ones measured on the simulated paths. */
function errorData(curves, measured, F) {
  const all = SCHEMES.flatMap((s) => curves[s]);
  const yMin = 10 ** Math.floor(Math.log10(Math.min(...all)));
  const yMax = 10 ** Math.ceil(Math.log10(Math.max(...all)));
  return {
    x: hw.STRONG_STEPS,
    logX: true,
    logY: true,
    yMin,
    yMax,
    yTicks: hw.axisTicks(yMin, yMax, true),
    xTicks: hw.STRONG_STEPS,
    decimal: F.decimal,
    series: [
      ...SCHEMES.map((s, i) => ({ values: curves[s], colorIndex: i, dots: false })),
      ...SCHEMES.map((s, i) => ({ values: measured ? measured[s] : curves[s].map(() => null), colorIndex: i, dotsOnly: true })),
    ],
  };
}

/** The factor by which the last doubling of the steps divides the error: sqrt(2) for order 1/2, 2 for order 1. */
const halving = (list) => list[list.length - 2] / list[list.length - 1];

/** The exact path and the scheme with few steps, on the same noise; `upto` is the share of the time drawn. */
function eulerData(e, F, names, upto = 1) {
  const [lo, hi] = e.exact.reduce(([a, b], [, y]) => [Math.min(a, y), Math.max(b, y)], [0, 0]);
  const y0 = e.process === 'gbm' ? Math.min(0, -0.1 * hi) : Math.min(lo, 0) - 0.25 * (hi - lo);
  const y1 = e.process === 'gbm' ? 1.35 * hi : hi + 0.25 * (hi - lo);
  const exact = upto >= 1 ? e.exact : e.exact.filter(([t]) => t <= upto * e.T);
  const scheme = upto >= 1 ? e.scheme : e.scheme.filter(([t]) => t <= upto * e.T + 1e-9);
  return {
    x0: 0,
    x1: e.T,
    y0,
    y1,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: hw.niceTicks(y0, y1, 5),
    xName: names.time,
    decimal: F.decimal,
    lines: e.process === 'ou' ? [{ a: e.params.level, b: 0, along: 'x', color: 6, dashed: true, width: 1.2, part: 'level' }] : [{ a: 0, b: 0, along: 'x', color: 6, dashed: true, width: 1.2, part: 'level' }],
    curves: [
      { points: exact, color: 2, width: 1.4, part: 'exact' },
      { points: scheme, color: 1, width: 1.8, part: 'scheme' },
    ],
    points: [
      { xs: scheme.map(([t]) => t), ys: scheme.map(([, y]) => y), color: 1, size: e.steps > 64 ? 2 : 4, part: 'scheme' },
      { xs: exact.map(([t]) => t), ys: exact.map(([, y]) => y), part: 'exact', ghost: true },
    ],
  };
}

// --- 1.6 Il test di Dickey e Fuller

/** The simulated law of the statistic under the null hypothesis (bars), the standard normal density that it is often mistaken for (curve), the 5% point (marker). */
function nullData(law, F) {
  const h = histogramOf(law.sorted, -5, 3, 64);
  const yMax = 1.12 * Math.max(...h.bars.map((b) => b.value), hw.phi(0));
  return { x0: -5, x1: 3, bars: h.bars.map((b) => ({ ...b, color: b.to <= hw.dfCritical(hw.SIGNIFICANCE, law.n) ? 1 : 0 })), total: h.total, fisher: hw.curvePoints(hw.phi, -5, 3), marker: hw.dfCritical(hw.SIGNIFICANCE, law.n), yMax, yTicks: hw.niceTicks(0, yMax, 5), xTicks: [-5, -4, -3, -2, -1, 0, 1, 2, 3], decimal: F.decimal };
}

/** How often the test recognizes Ornstein and Uhlenbeck's process, against the length of the observation in units of 1/theta. */
function powerData(power, F) {
  return {
    x: power.lengths,
    logX: true,
    yMin: 0,
    yMax: 1.03,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xTicks: power.lengths,
    decimal: F.decimal,
    series: [...power.rates.map((values, i) => ({ values, colorIndex: i })), { values: power.lengths.map(() => hw.SIGNIFICANCE), colorIndex: 6, dashed: true, fixed: true }],
  };
}

/** The path of a round of the quiz. */
function quizData(q, F) {
  const path = Array.from(q.path);
  const lo = Math.min(...path);
  const hi = Math.max(...path);
  const pad = 0.12 * (hi - lo);
  return { x: path.map((_, i) => i), yMin: lo - pad, yMax: hi + pad, xTicks: [0, 50, 100, 150, 200, 250], yTicks: hw.niceTicks(lo - pad, hi + pad, 5), decimal: F.decimal, series: [{ values: path, colorIndex: 0, dots: false, width: 1.6 }] };
}

// --- 1.7 Le due serie vere

/** A date (ISO) as a number of years: 2025 is the first of January 2025. */
function yearOf(iso) {
  const time = Date.parse(`${iso}T00:00:00Z`);
  const year = Number(iso.slice(0, 4));
  return year + (time - Date.UTC(year, 0, 1)) / (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1));
}
/** The other way round, for the ticks of an axis of dates: the day nearest to the number, in words. */
const dayLabel = (F) => (v) => {
  const year = Math.floor(v + 1e-9);
  const day = 864e5;
  const days = Math.round(((v - year) * (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1))) / day);
  return F.when(new Date(Date.UTC(year, 0, 1) + days * day).toISOString().slice(0, 10));
};
const YEAR_OF_DAY = Array.from({ length: hw.SERIES_DAYS }, (_, i) => yearOf(hw.seriesDate(i)));
const YEAR_TICKS = ['2025-01-01', '2025-07-01', '2026-01-01', '2026-07-01'].map(yearOf);

/** The facts of the two series, computed once. */
const seriesCache = {};
const factsOfSeries = (key) => (seriesCache[key] ||= hw.seriesFacts(key));

/** One of the two series on a logarithmic axis, with the line and the 95% band of the model: fixed around the level for Ornstein and Uhlenbeck's process, wider and wider from the first day for geometric Brownian motion. */
function seriesData(f, model, F) {
  const z = hw.normalQuantile(0.975);
  const centre = Array.from(f.y, (_, i) => Math.exp(model === 'ou' ? f.ou.level : f.y[0] + f.gbm.growth * i));
  const spread = Array.from(f.y, (_, i) => Math.exp(z * (model === 'ou' ? f.ou.stationary : f.gbm.sigma * Math.sqrt(i))));
  const lo = Math.min(...f.values);
  const hi = Math.max(...f.values);
  return {
    x: YEAR_OF_DAY,
    logY: true,
    yMin: lo / 1.35,
    yMax: hi * 1.35,
    zoomed: true,
    yTicks: f.key === 'scans' ? [1000, 3000, 10000, 30000, 100000, 300000] : [1000, 1500, 2000, 3000, 4000, 5000],
    xTicks: YEAR_TICKS,
    xFormat: dayLabel(F),
    decimal: F.decimal,
    series: [
      { values: centre.map(() => null), band: centre.map((c, i) => [c / spread[i], c * spread[i]]), colorIndex: 1, fixed: true },
      { values: Array.from(f.values), colorIndex: 0, dots: false, width: 1.3 },
      { values: centre, colorIndex: 1, dashed: true, fixed: true },
    ],
  };
}

/** The standardized residuals of a model (bars) against the normal density (curve); those beyond 6 are in the last two classes. */
function residualData(f, model, F) {
  const clipped = Float64Array.from(f.residuals[model].values, (e) => Math.max(-5.99, Math.min(5.99, e)));
  const h = histogramOf(clipped, -6, 6, 48);
  const yMax = 1.08 * Math.max(...h.bars.map((b) => b.value), hw.phi(0));
  return { x0: -6, x1: 6, bars: h.bars, total: h.total, curve: hw.curvePoints(hw.phi, -6, 6), yMax, yTicks: hw.niceTicks(0, yMax, 5), xTicks: [-6, -4, -2, 0, 2, 4, 6], decimal: F.decimal };
}

// --- 2.3 La mappa delle due leggi congiunte e la distanza

/** The cells of the map of two counts: the multinomial probability, the one of two independent Poisson counts, and their difference. */
function mapCells([a, b], n) {
  const cells = [];
  let most = 0;
  for (let x = 0; x <= hw.MAP_SIDE; x++) {
    for (let y = 0; y <= hw.MAP_SIDE; y++) {
      const multinomial = hw.multinomialPmf([x, y], n, [a, b]);
      const poisson = hw.poissonProduct([x, y], [a, b]);
      most = Math.max(most, multinomial, poisson);
      cells.push({ x, y, multinomial, poisson, difference: multinomial - poisson });
    }
  }
  return { cells, most };
}

/** The scene of the map (drawPlane): the probabilities as the strength of the colour; in the differences one colour is for the pairs that the multinomial law makes more likely, the other for the less likely ones, and the full colour is worth a fifth of the largest probability. */
function mapScene(state) {
  const lambda = state.at.mean;
  const { n, show, names } = state.params;
  const { cells, most } = mapCells(lambda, n);
  const scale = show === 'difference' ? 0.2 * most : most;
  return {
    x0: -0.5,
    x1: hw.MAP_SIDE + 0.5,
    y0: -0.5,
    y1: hw.MAP_SIDE + 0.5,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: [0, 2, 4, 6, 8, 10],
    xName: names.x,
    yName: names.y,
    cells: cells.map((c) => {
      const v = c[show];
      return { ...c, x0: c.x - 0.5, x1: c.x + 0.5, y0: c.y - 0.5, y1: c.y + 0.5, alpha: (0.95 * Math.abs(v)) / scale, color: v < 0 ? 1 : 0, part: v < 0 ? 'less' : 'more' };
    }),
    segments: [{ list: [lambda[0], -0.5, lambda[0], lambda[1], -0.5, lambda[1], lambda[0], lambda[1]], color: 'highlight', alpha: 0.55, part: 'mean' }],
    markers: [{ x: lambda[0], y: lambda[1], color: 'highlight', radius: 7, part: 'mean' }],
  };
}
const MAP_STEP = 0.1;
const mapHandles = ([x, y]) => [{ id: 'mean', x, y, part: 'mean' }];
/** The expected counts stay on a grid of tenths, from 0.1 to LAMBDA_MAX. */
const mapConstrain = (id, x, y) => [x, y].map((v) => Number(Math.min(hw.LAMBDA_MAX, Math.max(0.1, Math.round(v * 10) / 10)).toFixed(1)));

/** The distance between the two laws against the number of trials, with its bounds, on logarithmic axes. */
function distanceData(L, n, F) {
  const x = hw.TRIALS;
  const exact = x.map((m) => hw.totalVariation(m, L));
  const first = hw.firstOrder(L);
  return {
    x,
    logX: true,
    logY: true,
    yMin: 1e-8,
    yMax: 10,
    yTicks: [1e-8, 1e-6, 1e-4, 1e-2, 1],
    xTicks: [10, 100, 1000, 10000, 100000, 1000000],
    decimal: F.decimal,
    series: [
      { values: exact, colorIndex: 0 },
      { values: x.map((m) => first / m), colorIndex: 3, dashed: true },
      { values: x.map((m) => hw.barbourHallBound(m, L)), colorIndex: 1, dashed: true },
      { values: x.map((m) => hw.leCamBound(m, L)), colorIndex: 2, dashed: true },
      { values: x.map((m, i) => (m === n ? exact[i] : null)), colorIndex: 0, dotsOnly: true },
    ],
  };
}

/** The numbers that the sentence under the map quotes. */
function limitFacts({ lambda, n }) {
  const L = lambda[0] + lambda[1];
  return { lambda, n, L, distance: hw.totalVariation(n, L), first: hw.firstOrder(L) / n, barbourHall: hw.barbourHallBound(n, L), leCam: hw.leCamBound(n, L), correlation: hw.countCorrelation(n, lambda) };
}

// --- 3.3 Le masse da trascinare

/** The handles of the box: the top of the mass on every point, and the threshold on the horizontal axis. */
function massHandles({ inequality, weights, a, eps }) {
  const law = hw.discreteLaw(weights);
  return [
    ...hw.ATOMS.map((x, i) => ({ id: `m${i}`, x, y: law.p[i], part: 'masses' })),
    { id: 'threshold', x: inequality === 'markov' ? a : law.mean + eps, y: 0, part: 'threshold' },
  ];
}
const MASS_STEP = 0.02;
const massesAt = (at) => hw.ATOMS.map((_, i) => at[`m${i}`][1]);
const meanAt = (at) => massesAt(at).reduce((s, p, i) => s + p * hw.ATOMS[i], 0);

/** A mass moves up and down between 0 and 1, if some other mass is left to share the rest; the threshold moves along the axis and is drawn to the points of the law. */
function massConstrain(id, x, y, state, magnet) {
  if (id !== 'threshold') {
    const i = Number(id.slice(1));
    const others = massesAt(state.at).reduce((s, p, k) => s + (k === i ? 0 : p), 0);
    return [hw.ATOMS[i], others < 1e-9 ? 1 : Math.min(0.98, Math.max(0, y < 0.004 ? 0 : y))];
  }
  const mean = meanAt(state.at);
  const near = hw.ATOMS.find((v) => Math.abs(v - x) <= Math.min(0.3, magnet));
  const at = Math.round((near ?? x) * 100) / 100;
  if (state.params.inequality === 'markov') return [Math.min(10.4, Math.max(0.5, at)), 0];
  return [Math.min(10.4, Math.max(mean + 0.25, near === undefined ? at : near)), 0];
}

/** When a mass changes the others share what is left in proportion, so that the sum stays 1; the threshold of Chebyshev's inequality keeps its distance from the mean. */
function massSettle(at, id, before) {
  if (id === 'threshold') return at;
  const i = Number(id.slice(1));
  const left = 1 - at[id][1];
  const others = massesAt(before).reduce((s, p, k) => s + (k === i ? 0 : p), 0);
  const out = { ...at };
  hw.ATOMS.forEach((x, k) => {
    if (k !== i) out[`m${k}`] = [x, others > 0 ? (before[`m${k}`][1] * left) / others : 0];
  });
  return out;
}

/** The masses of the box read back as parameters of its model. */
function massParams(state, params) {
  const weights = massesAt(state.at);
  const x = state.at.threshold[0];
  return params.inequality === 'markov' ? { ...params, weights, a: x } : { ...params, weights, eps: x - meanAt(state.at) };
}

/** The scene of the box: the masses as bars, those beyond the threshold in another colour (part 'beyond'), the mean and the threshold (on both sides of the mean for Chebyshev). */
function massScene(state) {
  const p = massesAt(state.at);
  const mean = meanAt(state.at);
  const markov = state.params.inequality === 'markov';
  const x = state.at.threshold[0];
  const eps = x - mean;
  const beyond = (v) => (markov ? v >= x - 1e-9 : Math.abs(v - mean) >= eps - 1e-9);
  const bar = (v, h) => [[v - 0.32, 0], [v - 0.32, h], [v + 0.32, h], [v + 0.32, 0]];
  const top = Math.min(1.04, Math.max(0.32, 1.25 * Math.max(...p)));
  const lines = markov ? [x, 0, x, top] : [x, 0, x, top, mean - eps, 0, mean - eps, top];
  return {
    x0: -0.7,
    x1: 10.7,
    y0: -0.06 * top,
    y1: top,
    aspect: 0.5,
    xTicks: hw.ATOMS,
    yTicks: hw.niceTicks(0, top, 5),
    polygons: p.map((h, i) => ({ points: bar(i, h), color: beyond(i) ? 1 : 0, alpha: 0.75, part: beyond(i) ? 'beyond' : 'masses' })),
    segments: [
      { list: lines, color: 'highlight', alpha: 1, part: 'threshold' },
      { list: [mean, 0, mean, top], color: 2, alpha: 1, part: 'mean' },
    ],
    markers: [...p.map((h, i) => ({ x: i, y: h, color: beyond(i) ? 1 : 0, radius: 5, part: 'masses' })), { x, y: 0, color: 'highlight', radius: 7, part: 'threshold' }],
  };
}

/** The survival function of a variable Y >= 0: the area under it is E Y, and the rectangle of base `level` and height P(Y >= level) lies inside it. */
function survivalData({ steps, level, exact, area }, F, names) {
  const end = Math.max(steps[steps.length - 1][0], level) * 1.04;
  const points = [...steps, [end, 0]];
  return {
    x0: 0,
    x1: end,
    y0: 0,
    y1: 1.06,
    aspect: 0.42,
    xTicks: hw.niceTicks(0, end, 6),
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xName: names.x,
    yName: names.y,
    decimal: F.decimal,
    area,
    polygons: [
      { points: [[0, 0], ...points], color: 0, alpha: 0.18, part: 'area' },
      { points: [[0, 0], [0, exact], [level, exact], [level, 0]], color: 1, alpha: 0.45, stroke: 1, width: 1.4, part: 'rectangle' },
    ],
    curves: [{ points, color: 0, width: 2, part: 'area' }],
    markers: exact > 0 ? [{ x: level, y: exact, color: 1, radius: 5, part: 'rectangle' }] : [],
    points: [{ xs: points.map(([t]) => t), ys: points.map(([, s]) => s), part: 'area', ghost: true }],
  };
}

// --- 3.4 Le leggi continue

/** The density of a law with the part beyond the threshold in another colour. */
function densityData(f, F, names) {
  const { law, threshold, inequality } = f;
  const x0 = inequality === 'markov' || law.nonnegative ? 0 : -0.6;
  const x1 = Math.max(law.end, 1.08 * (inequality === 'markov' ? threshold : hw.DENSITY_MEAN + threshold));
  const points = hw.curvePoints(law.pdf, x0, x1, 400);
  const y1 = 1.12 * Math.min(2.2, largest(points, ([, y]) => y));
  const area = (from, to) => {
    const inside = hw.curvePoints(law.pdf, Math.max(x0, from), Math.min(x1, to), 200);
    return inside.length > 1 && to > from ? [[inside[0][0], 0], ...inside, [inside[inside.length - 1][0], 0]] : [];
  };
  const tails = inequality === 'markov' ? [area(threshold, x1)] : [area(hw.DENSITY_MEAN + threshold, x1), area(x0, hw.DENSITY_MEAN - threshold)];
  return {
    x0,
    x1,
    y0: 0,
    y1,
    aspect: 0.42,
    xTicks: hw.niceTicks(x0, x1, 7),
    yTicks: hw.niceTicks(0, y1, 5),
    xName: names.x,
    yName: names.y,
    decimal: F.decimal,
    polygons: tails.filter((t) => t.length).map((t) => ({ points: t, color: 1, alpha: 0.5, part: 'tail' })),
    segments: [
      { list: [hw.DENSITY_MEAN, 0, hw.DENSITY_MEAN, y1], color: 2, alpha: 1, part: 'mean' },
      ...(inequality === 'markov' ? [] : [{ list: [hw.DENSITY_MEAN - threshold, 0, hw.DENSITY_MEAN - threshold, y1], color: 'highlight', alpha: 1, part: 'tail' }]),
    ],
    curves: [{ points, color: 0, width: 2, part: 'density' }],
    points: [{ xs: points.map(([x]) => x), ys: points.map(([, y]) => y), part: 'density', ghost: true }],
  };
}

/** The survival function of X, or of (X - 1)^2 for Chebyshev, as points for survivalData. */
function densitySurvival(f) {
  const end = f.inequality === 'markov' ? Math.max(f.end, 1.08 * f.threshold) : f.end;
  // closer points near 0, where the survival function of a square falls fastest
  const steps = Array.from({ length: 241 }, (_, i) => {
    const t = end * (i / 240) ** 2;
    return [t, f.survival(t)];
  });
  return { steps, level: f.level, exact: f.exact, area: f.area };
}

const TAIL_COLORS = [0, 2, 3, 4, 5];
const TAIL_LEVELS = Array.from({ length: 41 }, (_, i) => 1 + i / 8);

/** The laws an inequality speaks of: Markov's only of those without negative values. */
const lawsFor = (inequality) => hw.DENSITY_KEYS.filter((key) => inequality !== 'markov' || hw.DENSITIES[key].nonnegative);

/** The exact tails of those laws against the bound, as the threshold grows: the mean multiplied by a for Markov, k standard deviations for Chebyshev. */
function tailsData(inequality, F) {
  const markov = inequality === 'markov';
  const keys = lawsFor(inequality);
  const tail = (key, v) => {
    const law = hw.DENSITIES[key];
    return markov ? law.sf(v) : hw.densityBeyond(law, v * Math.sqrt(law.variance));
  };
  const yMin = markov ? 1e-3 : 1e-5;
  return {
    x: TAIL_LEVELS,
    logY: true,
    yMin,
    yMax: 1.2,
    zoomed: true,
    yTicks: hw.axisTicks(yMin, 1, true),
    xTicks: [1, 2, 3, 4, 5, 6],
    decimal: F.decimal,
    series: [
      { values: TAIL_LEVELS.map((v) => (markov ? hw.markovBound(hw.DENSITY_MEAN, v) : hw.chebyshevBound(v))), colorIndex: 1, dots: false, width: 2.6 },
      ...keys.map((key, i) => ({ values: TAIL_LEVELS.map((v) => tail(key, v)), colorIndex: TAIL_COLORS[i], dots: false, width: 1.6 })),
    ],
  };
}

// --- 3.5 Le disuguaglianze piu' strette

const TIGHT_LEVELS = Array.from({ length: 37 }, (_, i) => 1 + i / 8);
/** The curves of 3.5: the name, the function of k, the colour, and whether it is a bound (a line) or the exact normal tail (a dashed line). */
const TIGHT = Object.freeze([
  { key: 'chebyshev', f: hw.chebyshevBound, color: 1 },
  { key: 'unimodal', f: hw.unimodalBound, color: 3 },
  { key: 'normalTwo', f: (k) => hw.normalTwoSided(k).p, color: 6, dashed: true },
  { key: 'cantelli', f: hw.cantelliBound, color: 2 },
  { key: 'chernoff', f: hw.chernoffNormal, color: 4 },
  { key: 'normalOne', f: hw.normalSf, color: 0, dashed: true },
]);
function tighterData(F) {
  return {
    x: TIGHT_LEVELS,
    logY: true,
    yMin: 1e-8,
    yMax: 1.5,
    yTicks: [1e-8, 1e-6, 1e-4, 1e-2, 1],
    xTicks: [1, 2, 3, 4, 5],
    decimal: F.decimal,
    series: TIGHT.map((s) => ({ values: TIGHT_LEVELS.map(s.f), colorIndex: s.color, dots: false, dashed: !!s.dashed, width: 1.9 })),
  };
}

/** How many standard deviations each rule asks for to promise at most alpha, from the inverse of its bound. */
const NEEDED = Object.freeze({
  chebyshev: (alpha) => 1 / Math.sqrt(alpha),
  unimodal: (alpha) => (alpha <= 1 / 6 ? 2 / (3 * Math.sqrt(alpha)) : 2 / Math.sqrt(3 * alpha + 1)),
  normalTwo: (alpha) => hw.normalQuantile(1 - alpha / 2),
  cantelli: (alpha) => Math.sqrt(1 / alpha - 1),
  chernoff: (alpha) => Math.sqrt(-2 * Math.log(alpha)),
  normalOne: (alpha) => hw.normalQuantile(1 - alpha),
});
const NEEDED_LEVELS = Object.freeze([0.1, 0.05, 0.01, 0.001]);

// --- 3.6 La soglia di un allarme

/** The colours of the rules of 3.6, in the order of hw.RULES. */
const RULE_COLORS = [7, 1, 2, 3, 4, 5, 9];

/** The daily counts on a logarithmic axis, the days of the training in grey, and a horizontal line for every threshold. */
function alarmData(f, F) {
  const values = Array.from(hw.SERIES.scans);
  return {
    x: YEAR_OF_DAY,
    logY: true,
    yMin: 800,
    yMax: 2e6,
    yTicks: [1000, 10000, 100000, 1000000],
    xTicks: YEAR_TICKS,
    xFormat: dayLabel(F),
    decimal: F.decimal,
    series: [
      { values: values.map((v, i) => (i < f.days ? v : null)), colorIndex: 6, dots: false, width: 1.3 },
      { values: values.map((v, i) => (i >= f.days - 1 ? v : null)), colorIndex: 0, dots: false, width: 1.3 },
      ...f.rows.map((r, i) => ({ values: values.map(() => r.threshold), colorIndex: RULE_COLORS[i], dashed: true, width: 1.8 })),
    ],
  };
}

// ---------------------------------------------------------------------------
// 4. I blocchi: di che cosa e' fatta una sezione
// ---------------------------------------------------------------------------

/*
 * Every block is { type, key?, ... }; the two readers of the blocks (the
 * React page and the program) know these types and nothing else:
 *   paras      { list }                       paragraphs
 *   bold       { text }                       a theorem, a statement
 *   formulas   { text }                       lines of formulas
 *   note       { text }, pending { text }     a small note; a computation still running
 *   subtitle   { text }                       the title of a table
 *   controls   { model, list }                the controls of a model (kitSpec)
 *   buttons    { label, list: [{ label, pressed, run }] }, with or without the label
 *   charts     { list }                       figures side by side when there is room
 *   figure     { title, draw, data, tip, legend, link, note, animation, handles, pending, guide (the name of its guide) }
 *   linked     { figure, table }              a figure and the table its legend hides parts of
 *   table      { id, title, headers: [{ text, part }], rows: [{ part, cells: [{ text, head }] }], note }
 *   editor     { name, label, setup, handles, params, describe, tip, legend, onChange, guide }
 *   caption    { text }                       the reading of the numbers on screen, announced when it changes
 *   check      { ok, text }                   a line with its outcome
 *   details    { summary, open, blocks }      blocks that open on request
 *   cards      { kind, headers, rows }        a table of words: on phones each row becomes a card
 *   timeline   { items }, quote { items }     the history, the text of the assignment
 *   sources    { items: [{ text, label, href }] }
 * The key of a block is its place in the list, when it is not given.
 */
const paras = (...list) => ({ type: 'paras', list: list.flat().filter(Boolean).map(glue) });
const bold = (text) => ({ type: 'bold', text: glue(text) });
const formulas = (text) => ({ type: 'formulas', text });
const note = (text) => ({ type: 'note', text: glue(text) });
const caption = (key, text) => ({ type: 'caption', key, text: glue(text) });
const charts = (...list) => ({ type: 'charts', list });
const figure = (key, options) => ({ type: 'figure', key, ...options });
const controls = (model, list, key = model) => ({ type: 'controls', key, model, list });

/** The place of a result that is still being computed, or the reason why it is missing. */
const missing = (state, text) => ({ type: state.error ? 'note' : 'pending', text: state.error ? text.ui.error(state.error) : text.ui.computing });

/** The items of a legend: a line, a dashed line, an area or bars, with the parts of the drawing they hide. */
const series = (...indices) => indices.map((i) => `series:${i}`);
const line = (label, color, parts) => ({ label, color, parts });
const dashed = (label, color, parts) => ({ label, color, parts, dashed: true });
const area = (label, color, parts) => ({ label, color, parts, box: true });
/** The item of things that take the colours of the other items, such as the dots measured on every curve: it has no colour of its own. */
const neutral = (label, parts, look = { box: true }) => ({ label, paletteKey: 'text', parts, ...look });

/** The label of a line chart under the pointer: head(index, data), then what every entry { part, say(index, data) } says, without the parts hidden by the legend. */
const lineTip = (head, entries) => (hit, hidden = []) => {
  const said = entries.filter((e) => !hidden.includes(e.part)).map((e) => e.say(hit.index, hit.data)).filter(Boolean);
  return said.length ? `${head(hit.index, hit.data)}: ${said.join('; ')}` : null;
};

/** The entry of a line as it is drawn now: its name and its value there, or nothing where it has none. */
const valueOf = (i, name, format) => ({
  part: `series:${i}`,
  say: (index, data) => {
    const v = data.series[i].values[index];
    return v === null || v === undefined || Number.isNaN(v) ? null : `${name} ${format(v)}`;
  },
});

/** A chart tied to a table whose row k speaks of the point pointOf(k) of the chart. */
const tableLink = (id, rowOf = (index) => index, pointOf = (row) => row) => Object.freeze({ table: () => document.getElementById(id), row: (hit) => rowOf(hit.index), point: pointOf });

/** Lines to drag that write straight into the parameters of a model. */
const dragging = (model, states, set, items) => ({ items, onChange: (id, value) => set(model, { ...states[model].params, [id]: value }) });

const cell = (text) => ({ text: glue(text) });
const head = (text) => ({ text: glue(text), head: true });
const round = (values, step) => values.map((v) => Number((v * step).toFixed(4)));
const upTo = (from, to, step) => round(Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from / step + i), step);

/**
 * An editor brought to what its block says: the places first, so that the
 * rules of new parameters find the masses of the model and not the old
 * ones, then the parameters, when they change. While the reader drags, the
 * hand decides: the places are already those of the model.
 */
function followBlock(editor, { handles, params }) {
  const { at, dragging, params: now } = editor.state();
  const moved = ({ id, x, y }) => Math.abs(at[id][0] - x) > 1e-9 || Math.abs(at[id][1] - y) > 1e-9;
  if (dragging === null && handles.some(moved)) editor.restore(Object.fromEntries(handles.map((h) => [h.id, [h.x, h.y]])));
  if (JSON.stringify(now) !== JSON.stringify(params)) editor.setParams(params);
}

/** The parts of a section that stand for another page element: which titles open a box to try things in (level 2), and which groups are far from the top. */
const isTry = (section) => section.level === 2;
const FAR = Object.freeze(['checks', 'tests', 'history', 'conclusion']);
const isFar = (group) => FAR.includes(group[0].key);

// ---------------------------------------------------------------------------
// 5. Le sezioni, una funzione ciascuna: ({ text, states, set }) => blocchi
// ---------------------------------------------------------------------------

const LINKS = Object.freeze({
  errors: tableLink('hw10-errors-table'),
  power: tableLink('hw10-power-table'),
  distances: tableLink('hw10-distances-table'),
  bounds: tableLink('hw10-bounds-table', (index) => (index % 8 === 0 ? index / 8 : -1), (row) => 8 * row),
});

const newDraw = (label) => ({ kind: 'action', label, run: (p) => ({ ...p, draw: p.draw + 1 }) });
const slider = (key, values, label) => ({ key, kind: 'slider', values, label });
const choice = (key, options, label) => ({ key, kind: 'choice', options, label });

// --- 0 e 1.1 ---------------------------------------------------------------------

function assignmentPanel({ text }) {
  const A = text.assignment;
  return [paras(A.intro), { type: 'details', key: 'original', kind: 'original', open: true, summary: A.originalTitle, blocks: [note(A.originalNote), { type: 'quote', items: text.original }] }];
}

function bridgePanel({ text, states, set }) {
  const T = text.bridge;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.bridge;
  const b = hw.bridgePaths(params);
  const d = bridgeFacts(params.n);
  const names = [T.names.walk, T.names.poisson, T.names.brownian];
  return [
    paras(T.intro),
    formulas(T.loop),
    paras(T.scale),
    bold(T.definition),
    paras(T.limit),
    controls('bridge', [slider('n', hw.JUMP_RATES, C.jumps), newDraw(C.newPaths)]),
    charts(
      figure('paths', {
        title: T.pathsTitle(params.n),
        draw: hw.drawPlane,
        data: bridgeData(b, F, text.axes),
        animation: growing(90, 50, (share) => bridgeData(b, F, text.axes, share)),
        legend: [line(names[0], 0, ['walk']), line(names[1], 1, ['poisson']), line(names[2], 2, ['brownian'])],
        tip: (hit) => {
          const layer = hit.data.points[hit.set];
          return layer ? T.tip(names[hit.set], layer.xs[hit.index], layer.ys[hit.index]) : null;
        },
        note: T.pathsNote,
      }),
      figure('distance', {
        title: T.distanceTitle,
        draw: hw.drawLineChart,
        data: normalDistanceData(params.n, F),
        legend: [line(names[0], 0, series(0, 2)), line(names[1], 1, series(1, 3))],
        tip: lineTip((i) => T.jumps(hw.JUMP_RATES[i]), [valueOf(0, names[0], F.sig3), valueOf(1, names[1], F.sig3)]),
        handles: dragging('bridge', states, set, [{ id: 'n', axis: 'x', value: params.n, values: hw.JUMP_RATES, label: T.jumps(params.n) }]),
        note: T.distanceNote,
      }),
    ),
    caption('read', T.readout({ n: params.n, count: b.count, squares: b.squares, ...d })),
    paras(T.after),
  ];
}

// --- 1.2 e 1.3: la stessa sezione per i due processi --------------------------------

/** The controls of a process: its two parameters, how many trajectories, another draw. */
const processControls = {
  gbm: (C) => [slider('mu', hw.DRIFTS, C.mu), slider('sigma', hw.VOLATILITIES, C.sigma)],
  ou: (C) => [slider('theta', hw.PULLS, C.theta), slider('sigma', hw.DIFFUSIONS, C.diffusion)],
};

function processFigures(key, { text, state }) {
  const T = text.trajectories;
  const F = text.fmt;
  const { sim, facts } = state.sim;
  const { params } = sim;
  const law = hw.PROCESSES[key];
  const middle = T.middle[key];
  const fan = fanData(state.sim, F);
  const v = (x) => F.num(x, 1);
  return charts(
    figure('fan', {
      title: T.fanTitle[key](params, sim.R),
      draw: hw.drawLineChart,
      data: fan,
      animation: fanAnimation(fan),
      legend: [area(T.band, 0, series(FAN.band)), line(T.paths(hw.SHOWN), 0, FAN_PATHS), line(T.mean, 1, series(FAN.mean)), dashed(middle, 2, series(FAN.median)), line(T.measured(sim.R), 3, series(FAN.measured))],
      tip: lineTip((i, data) => T.time(data.x[i]), [
        valueOf(FAN.mean, T.mean, v),
        valueOf(FAN.median, middle, v),
        { part: 'series:0', say: (i, data) => T.inBand(...data.series[0].band[i].map(v)) },
        valueOf(FAN.measured, T.measured(sim.R), v),
      ]),
      note: T.fanNote[key],
      pending: state.pending,
    }),
    figure('law', {
      title: T.lawTitle[key](sim.R),
      draw: hw.drawHistogram,
      data: lawData(state.sim, F),
      animation: lawAnimation(state.sim, F),
      legend: [area(T.values, 0, ['bars']), line(T.density[key], 2, ['curve']), { label: T.mean, paletteKey: 'reference', dashed: true, parts: ['marker'] }],
      tip: ({ data, index }) => {
        const b = data.bars[index];
        return T.lawTip({ ...b, total: data.total, time: data.time, expected: law.cdf(b.to, data.time, params) - law.cdf(b.from, data.time, params) });
      },
      note: T.lawNote(facts.T),
      pending: state.pending,
    }),
  );
}

/** The table "theory against simulation" at the end. */
function endTable(text, result) {
  const T = text.trajectories;
  const F = text.fmt;
  const show = (r, v) => (r.share ? F.pct(v) : F.num(v, 2));
  return {
    type: 'table',
    key: 'end',
    title: T.endTitle(result.sim.T, result.sim.R),
    headers: [T.cols.quantity, T.cols.theory, T.cols.measured].map(cell),
    rows: endRows(result).map((r) => ({ cells: [head(T.rows[r.key]), cell(show(r, r.theory)), cell(show(r, r.measured))] })),
  };
}

const processPanel = (key) => function panel({ text, states }) {
  const T = text[key];
  const state = states[key];
  const C = text.controls;
  return [
    paras(T.intro),
    bold(T.theorem),
    formulas(T.proof),
    paras(T.proofNotes),
    controls(key, [...processControls[key](C), choice('R', hw.PATH_COUNTS.map((v) => [v, text.fmt.int(v)]), C.paths), newDraw(C.newPaths)]),
    ...(state.sim
      ? [processFigures(key, { text, state }), caption('read', T.readout(state.sim.sim.params, state.sim.facts)), endTable(text, state.sim), paras(T.after(state.sim.sim.params))]
      : [missing(state, text)]),
  ];
};

// --- 1.4 ---------------------------------------------------------------------------

function comparePanel({ text, states }) {
  const T = text.compare;
  const F = text.fmt;
  const { gbm, ou, calibration } = states;
  const table = { type: 'cards', key: 'differences', kind: 'words', headers: T.cols, rows: T.rows.map(([subject, ...rest]) => ({ cells: [head(subject), ...rest.map(cell)] })) };
  if (!gbm.sim || !ou.sim) return [paras(T.intro), table, missing(gbm.sim ? ou : gbm, text)];
  const facts = { gbm: gbm.sim.facts, ou: ou.sim.facts };
  const N = T.names;
  const times = gbm.sim.sim.times.slice(1);
  const v = (x) => F.sig(x, 3);
  return [
    paras(T.intro),
    table,
    paras(T.reading),
    charts(
      figure('variance', {
        title: T.varianceTitle,
        draw: hw.drawLineChart,
        data: varianceData(gbm.sim, ou.sim, F),
        legend: [line(N.gbm, 0, series(0)), line(N.ou, 1, series(1)), dashed(T.plain, 6, series(2)), neutral(T.dots, series(3, 4))],
        tip: lineTip((i) => text.trajectories.time(times[i]), [valueOf(0, N.gbm, v), valueOf(1, N.ou, v), valueOf(2, T.plain, v)]),
        note: T.varianceNote,
        pending: gbm.pending || ou.pending,
      }),
      figure('memory', {
        title: T.memoryTitle,
        draw: hw.drawLineChart,
        data: memoryData(gbm.sim, ou.sim, F),
        legend: [line(N.gbm, 0, series(0)), line(N.ou, 1, series(1)), neutral(T.dots, series(2, 3))],
        tip: lineTip((i) => T.lag(facts.gbm.memory.lags[i]), [valueOf(0, N.gbm, F.num3), valueOf(1, N.ou, F.num3)]),
        note: T.memoryNote,
        pending: gbm.pending || ou.pending,
      }),
    ),
    caption('read', T.readout(facts)),
    calibration.sim ? paras(T.calibration(calibration.sim)) : missing(calibration, text),
  ];
}

const PAIR_LINES = [
  ['start', upTo(PAIR_LIMITS.min, PAIR_LIMITS.max, PAIR_LIMITS.step)],
  ['level', upTo(PAIR_LIMITS.min, PAIR_LIMITS.max, PAIR_LIMITS.step)],
  ['shockAt', upTo(0.2, 3.8, 0.1)],
];

function tryPairPanel({ text, states, set }) {
  const T = text.tryPair;
  const F = text.fmt;
  const C = text.controls;
  const N = text.compare.names;
  const { params } = states.pair;
  const pair = hw.pairPaths(params);
  const data = pairData(params, pair, F);
  const v = (x) => F.num(x, 1);
  const end = hw.PAIR_STEPS;
  return [
    paras(T.intro),
    controls('pair', [slider('theta', hw.PULLS, C.theta), slider('sigma', hw.VOLATILITIES, C.sigma), slider('shock', hw.SHOCKS, C.shock), newDraw(C.newNoise)]),
    charts(
      figure('pair', {
        title: T.title,
        draw: hw.drawLineChart,
        data,
        animation: fanAnimation(data),
        legend: [line(N.gbm, 0, series(0)), line(N.ou, 1, series(1)), neutral(T.calm, series(2, 3), { dashed: true }), dashed(T.level, 6, series(4))],
        tip: lineTip((i, data) => text.trajectories.time(data.x[i]), [valueOf(0, N.gbm, v), valueOf(1, N.ou, v)]),
        handles: dragging('pair', states, set, pairHandles(params, T.handles)),
        note: T.note,
      }),
    ),
    { type: 'details', key: 'lines', summary: T.lines, blocks: [controls('pair', PAIR_LINES.map(([key, values]) => slider(key, values, C[key])), 'pair-lines')] },
    caption('read', T.readout({ params, push: params.shock, at: params.shockAt, end: { gbm: pair.pushed.gbm[end], ou: pair.pushed.ou[end] }, calm: { gbm: pair.calm.gbm[end], ou: pair.calm.ou[end] }, left: { gbm: pair.left.gbm[end], ou: pair.left.ou[end] } })),
    charts(
      figure('noise', {
        title: T.noiseTitle,
        draw: hw.drawLineChart,
        data: noiseData(pair, F),
        legend: [line(T.noiseName, 2, series(0))],
        tip: lineTip((i, data) => text.trajectories.time(data.x[i]), [valueOf(0, 'W', F.num3)]),
      }),
      figure('left', {
        title: T.leftTitle,
        draw: hw.drawLineChart,
        data: leftData(params.theta, F),
        legend: [line(N.gbm, 0, series(0)), line(N.ou, 1, series(1))],
        tip: lineTip((i, data) => T.later(data.x[i]), [valueOf(0, N.gbm, F.pct1), valueOf(1, N.ou, F.pct1)]),
      }),
    ),
    paras(T.after),
  ];
}

// --- 1.5 ---------------------------------------------------------------------------

/** The sliders of 1.5: fewer values than those of 1.2 and 1.3, where every curve stays readable. */
const ERROR_SIGMAS = Object.freeze([0.1, 0.2, 0.3, 0.5, 0.7, 1]);
const ERROR_THETAS = Object.freeze([0.5, 1, 2, 4, 8]);

function errorPanel({ text, states }) {
  const T = text.error;
  const F = text.fmt;
  const C = text.controls;
  const state = states.error;
  // the curves of the parameters chosen now, the dots of the last simulation: the two agree when nothing is pending
  const shown = state.sim || state.params;
  const curves = hw.strongCurves(shown);
  const measured = state.sim ? state.sim.measured : null;
  const names = SCHEMES.map((s) => T.names[s]);
  const v = (x) => F.sig(x, 3);
  return [
    paras(T.intro),
    formulas(T.schemes),
    paras(T.definition),
    formulas(T.orders),
    paras(T.proof),
    controls('error', [slider('sigma', ERROR_SIGMAS, C.sigma), slider('theta', ERROR_THETAS, C.theta)]),
    {
      type: 'linked',
      key: 'errors',
      figure: figure('errors', {
        title: T.title(shown),
        draw: hw.drawLineChart,
        data: errorData(curves, measured, F),
        legend: [...names.map((name, i) => line(name, i, series(i))), neutral(T.dots, series(3, 4, 5))],
        tip: lineTip((i) => T.steps(hw.STRONG_STEPS[i]), names.map((name, i) => valueOf(i, name, v))),
        link: LINKS.errors,
        note: T.note,
        pending: state.pending,
      }),
      table: {
        type: 'table',
        key: 'errors-table',
        id: 'hw10-errors-table',
        wide: true,
        title: T.tableTitle,
        headers: [cell(T.cols.steps), ...SCHEMES.flatMap((s, i) => [{ text: T.cols[s], part: `series:${i}` }, { text: T.cols.measured, part: `series:${i + 3}` }])],
        rows: hw.STRONG_STEPS.map((n, k) => ({ cells: [head(F.int(n)), ...SCHEMES.flatMap((s) => [cell(v(curves[s][k])), cell(measured ? v(measured[s][k]) : '...')])] })),
      },
    },
    caption('read', T.readout({ euler: halving(curves.euler), milstein: halving(curves.milstein), ou: halving(curves.ou), R: state.sim ? state.sim.R : null })),
    paras(T.after),
  ];
}

function tryEulerPanel({ text, states }) {
  const T = text.tryEuler;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.euler;
  const e = hw.eulerPaths(params);
  const names = [T.exact, T.scheme];
  return [
    paras(T.intro),
    controls(
      'euler',
      [
        choice('process', [['ou', text.compare.names.ou], ['gbm', text.compare.names.gbm]], C.process),
        slider('steps', hw.EULER_STEPS, (n) => C.steps(n, hw.HORIZON / n)),
        ...(params.process === 'ou' ? [slider('theta', hw.PULLS, C.theta)] : []),
        slider('sigma', hw.VOLATILITIES, params.process === 'ou' ? C.hundredSigma : C.sigma),
        newDraw(C.newNoise),
      ],
      `euler-${params.process}`,
    ),
    charts(
      figure('euler', {
        title: T.title[params.process](e),
        draw: hw.drawPlane,
        data: eulerData(e, F, text.axes),
        animation: growing(e.steps <= 64 ? e.steps : 64, Math.max(60, 2400 / Math.min(64, e.steps)), (share) => eulerData(e, F, text.axes, share)),
        legend: [line(names[0], 2, ['exact']), line(names[1], 1, ['scheme']), dashed(params.process === 'ou' ? T.level : T.zero, 6, ['level'])],
        tip: (hit) => {
          const layer = hit.data.points[hit.set];
          return layer ? text.bridge.tip(names[hit.set === 0 ? 1 : 0], layer.xs[hit.index], layer.ys[hit.index]) : null;
        },
      }),
    ),
    caption('read', T.readout({ ...e, dt: e.dt, theta: params.theta })),
    paras(T.after),
  ];
}

// --- 1.6 ---------------------------------------------------------------------------

function recognizePanel({ text, states }) {
  const T = text.recognize;
  const F = text.fmt;
  const { nulls, power } = states;
  const law = nulls.sim && nulls.sim.quiz;
  const names = hw.POWER_POINTS.map(T.points);
  return [
    paras(T.intro),
    formulas(T.model),
    paras(T.estimates),
    formulas(T.estimators),
    paras(T.errors),
    bold(T.test),
    paras(T.testNotes),
    law
      ? charts(
        figure('null', {
          title: T.nullTitle(law.R, law.n),
          draw: hw.drawHistogram,
          data: nullData(law, F),
          legend: [area(T.simulated, 0, ['bars']), { label: T.normal, color: 3, dashed: true, parts: ['fisher'] }, { label: T.critical(hw.dfCritical(hw.SIGNIFICANCE, law.n)), paletteKey: 'reference', dashed: true, parts: ['marker'] }],
          tip: ({ data, index }) => T.nullTip({ ...data.bars[index], total: data.total, expected: hw.normalCdf(data.bars[index].to) - hw.normalCdf(data.bars[index].from) }),
        }),
      )
      : missing(nulls, text),
    law ? caption('null', T.nullReadout({ R: law.R, mean: hw.summary(law.sorted).mean, critical: hw.dfCritical(hw.SIGNIFICANCE, law.n), wrong: hw.countAtMost(law.sorted, hw.normalQuantile(hw.SIGNIFICANCE)) / law.R, right: hw.countAtMost(law.sorted, hw.dfCritical(hw.SIGNIFICANCE, law.n)) / law.R })) : null,
    paras(T.powerIntro),
    power.sim
      ? {
        type: 'linked',
        key: 'power',
        figure: figure('power', {
          title: T.powerTitle(power.sim.R),
          draw: hw.drawLineChart,
          data: powerData(power.sim, F),
          legend: [...names.map((name, i) => line(name, i, series(i))), dashed(T.level, 6, series(hw.POWER_POINTS.length))],
          tip: lineTip((i) => T.length(power.sim.lengths[i]), names.map((name, i) => valueOf(i, name, F.pct1))),
          link: LINKS.power,
        }),
        table: {
          type: 'table',
          key: 'power-table',
          id: 'hw10-power-table',
          title: T.powerTable,
          headers: [cell(T.lengthCol), ...names.map((name, i) => ({ text: name, part: `series:${i}` }))],
          rows: power.sim.lengths.map((length, k) => ({ cells: [head(F.plain(length)), ...power.sim.rates.map((r) => cell(F.pct1(r[k])))] })),
        },
      }
      : missing(power, text),
    paras(T.after),
  ].filter(Boolean);
}

function tryGuessPanel({ text, states, set }) {
  const T = text.tryGuess;
  const F = text.fmt;
  const { params } = states.quiz;
  const q = hw.quizPath(params);
  const answer = hw.quizAnswer(params);
  const guess = (key) => ({ key, label: text.compare.names[key], pressed: answer === key, run: () => set('quiz', hw.quizGuess(params, key)) });
  return [
    paras(T.intro),
    controls('quiz', [choice('level', Object.keys(hw.QUIZ_LEVELS).map((key) => [key, T.levels[key]]), T.levelLabel)]),
    charts(
      figure('quiz', {
        title: T.title(params.round + 1),
        draw: hw.drawLineChart,
        data: quizData(q, F),
        legend: [line(T.path, 0, series(0))],
        tip: lineTip((i) => T.step(i), [valueOf(0, T.value, F.num3)]),
      }),
    ),
    { type: 'buttons', key: 'answers', label: T.question, list: [guess('gbm'), guess('ou')] },
    caption('read', answer ? T.answer({ ...q, guess: answer, score: params }) : T.ask(params)),
    { type: 'buttons', key: 'next', list: [{ key: 'next', label: T.next, run: () => set('quiz', hw.quizNext(params)) }] },
    paras(T.after),
  ];
}

// --- 1.7 ---------------------------------------------------------------------------

/** The rows of the table of 1.7: { key, values: [scans, ether] }, already in words. */
function seriesRows(text, nulls) {
  const F = text.fmt;
  const all = hw.SERIES_KEYS.map(factsOfSeries);
  const p = (f) => (nulls.sim ? F.p(hw.dfPValue(f.t, nulls.sim.days)) : '...');
  const days = (v) => (v === null ? text.real.none : F.num(v, 1));
  const rows = {
    sd: (f) => F.num(f.gbm.sigma, 4),
    growth: (f) => text.real.growth(f.gbm.growth, f.gbm.seGrowth),
    b: (f) => F.num(f.ou.b, 4),
    half: (f) => days(f.ou.halfLife),
    corrected: (f) => days(f.ou.corrected === null ? null : hw.halfLife(f.ou.corrected)),
    level: (f) => F.int(Math.exp(f.ou.level)),
    t: (f) => F.num(f.t, 3),
    p,
    insideOu: (f) => F.pct1(f.inside.ou),
    insideGbm: (f) => F.pct1(f.inside.gbm),
    box: (f) => F.p(f.residuals.gbm.box.p, f.residuals.gbm.box.log10p),
    squares: (f) => F.p(f.residuals.gbm.squares.p, f.residuals.gbm.squares.log10p),
    kurtosis: (f) => F.num(f.residuals.gbm.kurtosis, 1),
  };
  return Object.entries(rows).map(([key, show]) => ({ cells: [head(text.real.rows[key]), ...all.map((f) => cell(show(f)))] }));
}

function realPanel({ text, states }) {
  const T = text.real;
  const F = text.fmt;
  const C = text.controls;
  const { real, nulls } = states;
  const { series: key, model } = real.params;
  const f = factsOfSeries(key);
  const scans = factsOfSeries('scans');
  const ether = factsOfSeries('ether');
  const show = key === 'scans' ? F.int : (v) => F.num(v, 2);
  const pOf = (x) => (nulls.sim ? hw.dfPValue(x.t, nulls.sim.days) : null);
  return [
    paras(T.intro),
    { type: 'sources', key: 'sources', items: T.sources },
    controls('real', [choice('series', hw.SERIES_KEYS.map((k) => [k, T.names[k]]), C.series), choice('model', [['ou', text.compare.names.ou], ['gbm', text.compare.names.gbm]], C.model)]),
    charts(
      figure('series', {
        title: T.title[key](model),
        draw: hw.drawLineChart,
        data: seriesData(f, model, F),
        legend: [area(T.band, 1, series(0)), line(T.names[key], 0, series(1)), dashed(T.line[model], 1, series(2))],
        tip: lineTip((i) => T.date(hw.seriesDate(i)), [valueOf(1, T.names[key], show), { part: 'series:0', say: (i, data) => T.inBand(...data.series[0].band[i].map(show)) }]),
      }),
      figure('residuals', {
        title: T.residualsTitle(model),
        draw: hw.drawHistogram,
        data: residualData(f, model, F),
        legend: [area(T.residuals, 0, ['bars']), line(T.normal, 2, ['curve'])],
        tip: ({ data, index }) => T.residualTip({ ...data.bars[index], total: data.total, expected: hw.normalCdf(data.bars[index].to) - hw.normalCdf(data.bars[index].from) }),
        note: T.residualsNote,
      }),
    ),
    caption('read', T.readout({ key, model, inside: f.inside[model], days: f.days, residuals: f.residuals[model] })),
    { type: 'table', key: 'series', wide: true, title: T.tableTitle, headers: [cell(T.cols.quantity), cell(T.names.scans), cell(T.names.ether)], rows: seriesRows(text, nulls), note: T.tableNote },
    paras(T.after({ scans, ether, p: { scans: pOf(scans), ether: pOf(ether) } })),
  ];
}

// --- 2 -------------------------------------------------------------------------------

const MAP_SETUP = Object.freeze({ handles: mapHandles(hw.LIMIT_DEFAULT.lambda), scene: mapScene, constrain: mapConstrain, step: MAP_STEP, jump: true });

function tryLimitPanel({ text, states, set }) {
  const T = text.tryLimit;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.limit;
  const f = limitFacts(params);
  const v = (x) => F.sig(x, 3);
  const names = [T.lines.exact, T.lines.first, T.lines.barbourHall, T.lines.leCam];
  const data = distanceData(f.L, params.n, F);
  return [
    paras(T.intro),
    controls('limit', [slider('n', hw.TRIALS, C.trials), choice('show', ['difference', 'multinomial', 'poisson'].map((key) => [key, T.maps[key]]), C.map)]),
    {
      type: 'editor',
      // the probabilities have one colour, their difference two: another legend, so another drawing
      key: params.show === 'difference' ? 'map-difference' : 'map-probability',
      name: 'map',
      label: T.canvasLabel,
      setup: MAP_SETUP,
      handles: mapHandles(params.lambda),
      params: { n: params.n, show: params.show, names: T.axes },
      describe: (id, state) => T.handle(state.at.mean),
      tip: (hit, state) => (hit.kind === 'cell' ? T.cell(mapCells(state.at.mean, state.params.n).cells[hit.index]) : null),
      legend: params.show === 'difference' ? [area(T.more, 0, ['more']), area(T.less, 1, ['less']), { label: T.mean, paletteKey: 'highlight', parts: ['mean'] }] : [area(T.probability, 0, ['more']), { label: T.mean, paletteKey: 'highlight', parts: ['mean'] }],
      onChange: (state) => set('limit', { ...states.limit.params, lambda: state.at.mean }),
    },
    caption('read', T.readout(f)),
    {
      type: 'linked',
      key: 'distances',
      figure: figure('distances', {
        title: T.distanceTitle(params.lambda),
        draw: hw.drawLineChart,
        data,
        legend: [line(names[0], 0, series(0, 4)), dashed(names[1], 3, series(1)), dashed(names[2], 1, series(2)), dashed(names[3], 2, series(3))],
        tip: lineTip((i) => T.trials(hw.TRIALS[i]), names.map((name, i) => valueOf(i, name, v))),
        link: LINKS.distances,
        handles: dragging('limit', states, set, [{ id: 'n', axis: 'x', value: params.n, values: hw.TRIALS, label: T.trials(params.n) }]),
        note: T.distanceNote,
      }),
      table: {
        type: 'table',
        key: 'distances-table',
        id: 'hw10-distances-table',
        wide: true,
        title: T.tableTitle,
        headers: [cell(T.cols.n), ...names.map((name, i) => ({ text: name, part: `series:${i}` }))],
        rows: hw.TRIALS.map((n, k) => ({ current: n === params.n, cells: [head(F.int(n)), ...[0, 1, 2, 3].map((i) => cell(v(data.series[i].values[k])))] })),
      },
    },
    paras(T.after),
  ];
}

function samplesPanel({ text, states }) {
  const T = text.samples;
  const F = text.fmt;
  const { samples } = states;
  if (!samples.sim) return [paras(T.intro), missing(samples, text)];
  const { rows } = samples.sim;
  return [
    paras(T.intro),
    {
      type: 'table',
      key: 'samples',
      wide: true,
      title: T.title(samples.sim),
      headers: [T.cols.n, T.cols.distance, T.cols.correlation, T.cols.exact, T.cols.rejected].map(cell),
      rows: rows.map((r) => ({ cells: [head(F.int(r.n)), cell(F.sig(r.distance, 3)), cell(F.num(r.correlation, 4)), cell(F.sig(r.exactCorrelation, 3)), cell(F.pct1(r.rejected))] })),
    },
    caption('read', T.readout(samples.sim)),
    paras(T.after),
  ];
}

// --- 3 -------------------------------------------------------------------------------

const MASS_SETUP = Object.freeze({ handles: massHandles(MODELS.masses.params), scene: massScene, constrain: massConstrain, settle: massSettle, step: MASS_STEP });

function tryMassesPanel({ text, states, set }) {
  const T = text.tryMasses;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.masses;
  const f = hw.massFacts(params);
  const markov = params.inequality === 'markov';
  const preset = (key) => ({ key, label: T.presets[key], run: () => set('masses', { ...params, ...hw.MASS_PRESETS[key], weights: [...hw.MASS_PRESETS[key].weights], inequality: key === 'chebyshev' || key === 'markov' ? key : params.inequality }) });
  return [
    paras(T.intro),
    controls('masses', [choice('inequality', [['markov', T.names.markov], ['chebyshev', T.names.chebyshev]], C.inequality)]),
    {
      type: 'editor',
      key: 'masses',
      name: 'masses',
      label: T.canvasLabel,
      setup: MASS_SETUP,
      handles: massHandles(params),
      params: { inequality: params.inequality },
      describe: (id, state) => (id === 'threshold' ? T.threshold(params.inequality, state.at.threshold[0], state.at.threshold[0] - meanAt(state.at)) : T.mass(hw.ATOMS[Number(id.slice(1))], state.at[id][1])),
      legend: [area(T.masses, 0, ['masses']), area(markov ? T.beyond.markov : T.beyond.chebyshev, 1, ['beyond']), line(T.mean, 2, ['mean']), { label: T.thresholdName[params.inequality], paletteKey: 'highlight', parts: ['threshold'] }],
      onChange: (state) => set('masses', massParams(state, states.masses.params)),
    },
    { type: 'buttons', key: 'presets', label: T.presetsLabel, list: ['decreasing', 'flat', 'markov', 'chebyshev'].map(preset) },
    caption('read', T.readout(f)),
    charts(
      figure('survival', {
        title: T.survivalTitle[params.inequality],
        draw: hw.drawPlane,
        data: survivalData(f, F, T.survivalAxes[params.inequality]),
        legend: [area(T.area[params.inequality](f.area), 0, ['area']), area(T.rectangle, 1, ['rectangle'])],
        tip: (hit) => (hit.kind === 'marker' ? T.corner(f) : T.survivalTip(hit.data.points[0].xs[hit.index], hit.data.points[0].ys[hit.index])),
        note: T.survivalNote,
      }),
    ),
    paras(T.after),
  ];
}

const A_LEVELS = upTo(0.5, 5, 0.1);
const K_LEVELS = upTo(0.5, 5, 0.1);

function continuousPanel({ text, states, set }) {
  const T = text.continuous;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.density;
  const f = hw.densityFacts(params);
  const markov = f.inequality === 'markov';
  const names = lawsFor(params.inequality).map((key) => T.laws[key]);
  const p = (x) => F.sig(x, 3);
  // the line to drag: the threshold itself for Markov, the mean plus k standard deviations for Chebyshev
  const at = (k) => Number((hw.DENSITY_MEAN + k * f.sd).toFixed(9));
  const handle = markov
    ? { items: [{ id: 'a', axis: 'x', value: params.a, values: A_LEVELS, label: T.aLabel(params.a) }], onChange: (id, v) => set('density', { ...states.density.params, a: v }) }
    : { items: [{ id: 'k', axis: 'x', value: at(params.k), values: K_LEVELS.map(at), label: T.kLabel(params.k) }], onChange: (id, v) => set('density', { ...states.density.params, k: K_LEVELS.reduce((best, k) => (Math.abs(at(k) - v) < Math.abs(at(best) - v) ? k : best)) }) };
  return [
    paras(T.intro),
    formulas(T.proofs),
    paras(T.general),
    controls(
      'density',
      [choice('law', hw.DENSITY_KEYS.map((key) => [key, T.laws[key]]), C.law), choice('inequality', [['markov', text.tryMasses.names.markov], ['chebyshev', text.tryMasses.names.chebyshev]], C.inequality), markov ? slider('a', A_LEVELS, C.a) : slider('k', K_LEVELS, C.k)],
      `density-${markov ? 'a' : 'k'}`,
    ),
    f.inequality !== params.inequality ? note(T.negative) : null,
    charts(
      figure('density', {
        title: T.title(params.law, f),
        draw: hw.drawPlane,
        data: densityData(f, F, T.axes),
        legend: [line(T.density, 0, ['density']), area(markov ? T.tail : T.tails, 1, ['tail']), line(T.mean, 2, ['mean'])],
        tip: (hit) => (hit.kind === 'point' ? T.densityTip(hit.data.points[0].xs[hit.index], hit.data.points[0].ys[hit.index]) : null),
        handles: handle,
      }),
      figure('survival', {
        title: text.tryMasses.survivalTitle[f.inequality],
        draw: hw.drawPlane,
        data: survivalData(densitySurvival(f), F, text.tryMasses.survivalAxes[f.inequality]),
        legend: [area(text.tryMasses.area[f.inequality](f.area), 0, ['area']), area(text.tryMasses.rectangle, 1, ['rectangle'])],
        tip: (hit) => (hit.kind === 'marker' ? text.tryMasses.corner(f) : text.tryMasses.survivalTip(hit.data.points[0].xs[hit.index], hit.data.points[0].ys[hit.index])),
      }),
    ),
    caption('read', T.readout(params.law, f)),
    charts(
      figure(`tails-${params.inequality}`, {
        title: T.tailsTitle[params.inequality],
        draw: hw.drawLineChart,
        data: tailsData(params.inequality, F),
        legend: [line(T.bound[params.inequality], 1, series(0)), ...names.map((name, i) => line(name, TAIL_COLORS[i], series(i + 1)))],
        tip: lineTip((i, data) => T.level[params.inequality](data.x[i]), [valueOf(0, T.bound[params.inequality], p), ...names.map((name, i) => valueOf(i + 1, name, p))]),
        note: T.tailsNote,
      }),
    ),
    paras(T.after),
  ].filter(Boolean);
}

function tighterPanel({ text }) {
  const T = text.tighter;
  const F = text.fmt;
  const v = (x) => F.sig(x, 3);
  const names = TIGHT.map((s) => T.names[s.key]);
  return [
    paras(T.intro),
    bold(T.cantelli.statement),
    paras(T.cantelli.proof),
    bold(T.chernoff.statement),
    paras(T.chernoff.proof),
    bold(T.gauss.statement),
    paras(T.gauss.proof),
    {
      type: 'linked',
      key: 'bounds',
      figure: figure('bounds', {
        title: T.title,
        draw: hw.drawLineChart,
        data: tighterData(F),
        legend: TIGHT.map((s, i) => ({ label: names[i], color: s.color, dashed: !!s.dashed, parts: series(i) })),
        tip: lineTip((i, data) => text.continuous.level.chebyshev(data.x[i]), names.map((name, i) => valueOf(i, name, v))),
        link: LINKS.bounds,
        note: T.note,
      }),
      table: {
        type: 'table',
        key: 'bounds-table',
        id: 'hw10-bounds-table',
        wide: true,
        title: T.tableTitle,
        headers: [cell('k'), ...names.map((name, i) => ({ text: name, part: `series:${i}` }))],
        rows: [1, 2, 3, 4, 5].map((k) => ({ cells: [head(F.plain(k)), ...TIGHT.map((s) => cell(v(s.f(k))))] })),
      },
    },
    {
      type: 'table',
      key: 'needed',
      wide: true,
      title: T.neededTitle,
      headers: [cell(T.alpha), ...names.map(cell)],
      rows: NEEDED_LEVELS.map((alpha) => ({ cells: [head(F.pctPlain(alpha)), ...TIGHT.map((s) => cell(F.num(NEEDED[s.key](alpha), 2)))] })),
    },
    paras(T.after),
  ];
}

function alarmPanel({ text, states }) {
  const T = text.alarm;
  const F = text.fmt;
  const C = text.controls;
  const { params } = states.alarm;
  const f = hw.alarmFacts(params);
  const names = hw.RULES.map((rule) => T.rules[rule]);
  const values = hw.SERIES.scans;
  return [
    paras(T.intro),
    formulas(T.thresholds),
    controls('alarm', [choice('alpha', hw.ALPHAS.map((a) => [a, F.pctPlain(a)]), C.alpha), choice('training', [['first', T.training.first], ['all', T.training.all]], C.training)]),
    {
      type: 'linked',
      // learnt on all the days there are no other days to show: one item less in the legend
      key: `alarm-${params.training}`,
      figure: figure('alarm', {
        title: T.title(f),
        draw: hw.drawLineChart,
        data: alarmData(f, F),
        legend: [line(T.learnt, 6, series(0)), ...(f.laterDays ? [line(T.later, 0, series(1))] : []), ...names.map((name, i) => dashed(name, RULE_COLORS[i], series(i + 2)))],
        tip: (hit) => {
          const x = values[hit.index];
          return T.dayTip(hw.seriesDate(hit.index), x, f.rows.filter((r) => x >= r.threshold).length, f.rows.length);
        },
      }),
      table: {
        type: 'table',
        key: 'alarm-table',
        id: 'hw10-alarm-table',
        wide: true,
        title: T.tableTitle(f),
        headers: [T.cols.rule, T.cols.needs, T.cols.threshold, T.cols.learnt(f.days), T.cols.later(f.laterDays)].map(cell),
        rows: f.rows.map((r, i) => ({ part: `series:${i + 2}`, cells: [head(names[i]), cell(T.needs[r.rule]), cell(F.int(r.threshold)), cell(T.count(r.learnt, f.days)), cell(f.laterDays ? T.count(r.later, f.laterDays) : F.na)] })),
      },
    },
    caption('read', T.readout(f)),
    paras(T.after),
  ];
}

// --- 4, 5, 6, 7 -------------------------------------------------------------------------

function checksPanel({ text, states }) {
  const V = text.checks;
  const rows = states.checks.sim;
  if (!rows) return [paras(V.intro), missing(states.checks, text)];
  const ok = rows.filter((r) => r.ok).length;
  return [
    paras(V.intro),
    { type: 'check', ok: ok === rows.length, text: V.summary(ok, rows.length) },
    {
      type: 'details',
      key: 'all',
      summary: V.details(rows.length),
      blocks: hw.CHECK_GROUPS.flatMap((group) => [
        { type: 'subtitle', text: V.groups[group] },
        {
          type: 'cards',
          key: group,
          kind: 'checks',
          headers: [V.cols.check, V.cols.expected, V.cols.actual, V.cols.result],
          rows: rows.filter((r) => r.group === group).map((r) => ({ cells: [head(r.name), { text: r.expected, code: true }, { text: r.actual, code: true }, { text: r.ok ? '✓' : '✗', label: r.ok ? V.ok : V.failed, ok: r.ok }] })),
        },
      ]),
    },
  ];
}

/**
 * The rows of the summary of the tests, from what is ready: one test { key,
 * statistic, value, df, p, log10p, expected }, or many repetitions of it {
 * key, share, repetitions, expected, args }, whose share of rejections says
 * more than one p-value.
 */
function testRows({ gbm, ou, nulls, samples, calibration }) {
  const rows = [];
  const one = (key, statistic, value, test, expected) => rows.push({ key, statistic, value, df: test.df, p: test.p, log10p: test.log10p, reject: test.p < hw.SIGNIFICANCE, expected });
  for (const [key, state] of [['gbm', gbm], ['ou', ou]]) {
    if (!state.sim) continue;
    const { ks, noise } = state.sim.facts;
    one(`${key}End`, 'D', ks.D, ks, 'accept');
    one(`${key}Noise`, 'D', noise.ks.D, noise.ks, 'accept');
    one(`${key}Box`, 'Q', noise.box.Q, noise.box, 'accept');
  }
  if (calibration.sim) for (const key of ['gbm', 'ou']) rows.push({ key: `${key}Many`, share: calibration.sim[key].share, repetitions: hw.CALIBRATION.repetitions, expected: 'accept' });
  for (const key of hw.SERIES_KEYS) {
    const f = factsOfSeries(key);
    if (nulls.sim) one(`${key}Walk`, 't', f.t, { p: hw.dfPValue(f.t, nulls.sim.days) }, 'depends');
    one(`${key}Box`, 'Q', f.residuals.gbm.box.Q, f.residuals.gbm.box, 'depends');
    one(`${key}Squares`, 'Q', f.residuals.gbm.squares.Q, f.residuals.gbm.squares, 'depends');
  }
  if (samples.sim) for (const r of samples.sim.rows) rows.push({ key: 'limit', args: [r.n], share: r.rejected, repetitions: samples.sim.samples, expected: r.n <= hw.SAMPLE_TRIALS[1] ? 'reject' : 'accept' });
  return rows;
}

/** A row of the summary in words. */
function testCells(r, text) {
  const T = text.tests;
  const F = text.fmt;
  const row = typeof T.rows[r.key] === 'function' ? T.rows[r.key](...(r.args || [])) : T.rows[r.key];
  const many = r.share !== undefined;
  return {
    rejected: many ? r.share > 0.5 : r.reject,
    cells: [
      head(row.subject),
      cell(row.hypothesis),
      cell(many ? T.many(r.repetitions) : T.statistic[r.statistic](F.num(r.value, 3), r.df)),
      cell(many ? F.na : F.p(r.p, r.log10p)),
      cell(many ? T.share(r.share) : r.reject ? T.verdicts.reject : T.verdicts.accept),
      cell(T.expected[r.expected]),
    ],
  };
}

function testsPanel({ text, states }) {
  const T = text.tests;
  const waiting = ['gbm', 'ou', 'nulls', 'samples', 'calibration'].some((key) => !states[key].sim);
  return [
    paras(T.intro),
    { type: 'cards', key: 'tests', kind: 'tests', headers: [T.cols.subject, T.cols.hypothesis, T.cols.statistic, T.cols.p, T.cols.verdict, T.cols.expected], rows: testRows(states).map((r) => testCells(r, text)) },
    waiting ? { type: 'pending', text: T.pending } : null,
    paras(T.after),
  ].filter(Boolean);
}

const historyPanel = ({ text }) => [paras(text.history.intro), { type: 'timeline', items: text.history.items.map((e) => ({ ...e, text: glue(e.text) })) }, paras(text.history.after)];

function conclusionPanel({ text, states }) {
  const { gbm, ou, samples, checks } = states;
  if (!gbm.sim || !ou.sim || !samples.sim || !checks.sim) return [missing(gbm, text)];
  return [paras(text.conclusion.paras({ gbm: gbm.sim, ou: ou.sim, samples: samples.sim, checks: { ok: checks.sim.filter((r) => r.ok).length, total: checks.sim.length }, scans: factsOfSeries('scans'), ether: factsOfSeries('ether'), alarms: hw.alarmFacts(hw.ALARM_DEFAULT) }))];
}

/** A section made of words only: paragraphs, statements and formulas in the order the texts give them. */
const wordsPanel = (key) => ({ text }) => text[key].blocks.map((b) => {
  if (typeof b === 'string' || Array.isArray(b)) return paras(b);
  if (b.bold) return bold(b.bold);
  return b.note ? note(b.note) : formulas(b.formulas);
});

/**
 * What every section shows, by its key: ({ text, states, set }) => blocks.
 * `states` holds the state of the models the section uses (SECTIONS),
 * `set(model, params)` changes the parameters of one.
 */
const PANELS = Object.freeze({
  assignment: assignmentPanel,
  processes: wordsPanel('processes'),
  bridge: bridgePanel,
  gbm: processPanel('gbm'),
  ou: processPanel('ou'),
  compare: comparePanel,
  tryPair: tryPairPanel,
  error: errorPanel,
  tryEuler: tryEulerPanel,
  recognize: recognizePanel,
  tryGuess: tryGuessPanel,
  real: realPanel,
  limit: wordsPanel('limit'),
  statement: wordsPanel('statement'),
  transform: wordsPanel('transform'),
  distance: wordsPanel('distance'),
  tryLimit: tryLimitPanel,
  samples: samplesPanel,
  converse: wordsPanel('converse'),
  inequalities: wordsPanel('inequalities'),
  markov: wordsPanel('markov'),
  chebyshev: wordsPanel('chebyshev'),
  equality: wordsPanel('equality'),
  tryMasses: tryMassesPanel,
  continuous: continuousPanel,
  tighter: tighterPanel,
  alarm: alarmPanel,
  checks: checksPanel,
  tests: testsPanel,
  history: historyPanel,
  conclusion: conclusionPanel,
});

/** Every block with a key that is unique among its neighbours: its type with its own key, with that of its first figure or with its place. A key that stays the same keeps on screen what the reader did to the block (the zoom, the hidden lines). */
const withKeys = (blocks) =>
  blocks.map((b, i) => ({
    ...b,
    key: `${b.type}:${b.key ?? (b.type === 'charts' ? b.list[0].key : i)}`,
    ...(b.blocks ? { blocks: withKeys(b.blocks) } : {}),
    ...(b.type === 'charts' ? { list: withKeys(b.list) } : {}),
  }));

/** Every chart of a section with the name of its guide: 'section/figure', as in guides.js. */
const withGuides = (blocks, key) => {
  const guided = (b) => ({ ...b, guide: `${key}/${b.key}` });
  const walk = (list) =>
    list.map((b) => {
      if (b.type === 'figure' || b.type === 'editor') return guided(b);
      if (b.type === 'linked') return { ...b, figure: guided(b.figure) };
      if (b.type === 'charts') return { ...b, list: b.list.map(guided) };
      return b.blocks ? { ...b, blocks: walk(b.blocks) } : b;
    });
  return walk(blocks);
};

/** The blocks of a section, given the states of its models in the order of `uses`. */
function blocksOf(section, states, { text, set }) {
  const byModel = Object.fromEntries(section.uses.map((key, i) => [key, states[i]]));
  return withKeys(withGuides(PANELS[section.key]({ text, set, states: byModel }), section.key));
}

// ---------------------------------------------------------------------------
// 6. Aiuti dei testi e del disegno
// ---------------------------------------------------------------------------

/** A positive number as mantissa, rounded to `digits` decimals, and power of ten, from its base-10 logarithm: a p-value stays readable also below 10^-308, where p itself is 0. */
function pParts(p, log10p, digits = 2) {
  if (!Number.isFinite(log10p)) return { m: 0, e: 0 };
  const e = Math.floor(log10p);
  const unit = 10 ** digits;
  const m = Math.round(10 ** (log10p - e) * unit) / unit;
  return m >= 10 ? { m: 1, e: e + 1 } : { m, e };
}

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

return { SECTIONS, tocEntries, GROUPS, MODELS, createModels, joinModels, histogramOf, bridgeData, normalDistanceData, bridgeFacts, FAN_PATHS, FAN, fanData, fanAnimation, lawData, lawAnimation, endRows, varianceData, memoryData, PAIR_LIMITS, pairData, pairHandles, noiseData, leftData, errorData, halving, eulerData, nullData, powerData, quizData, factsOfSeries, seriesData, residualData, mapCells, mapScene, MAP_STEP, mapHandles, mapConstrain, distanceData, limitFacts, massHandles, MASS_STEP, massConstrain, massSettle, massParams, massScene, survivalData, densityData, densitySurvival, lawsFor, tailsData, TIGHT, tighterData, NEEDED, NEEDED_LEVELS, alarmData, followBlock, isTry, isFar, testRows, PANELS, blocksOf, pParts, scheduleFrameJob };
})();

var guides$ = (function () {
'use strict';

// src/pages/statistics/hw10/guides.js
// Le guide dei grafici dell'Homework #10, per chi non conosce la statistica:
// di ogni grafico la domanda a cui risponde, e pochi passi con parole di
// tutti i giorni (il vocabolario e' in chartkit/kitSteps.js). La chiave e'
// 'sezione/grafico', la stessa di view.js, che le attacca ai blocchi. Le due
// lingue stanno una accanto all'altra, [italiano, inglese], perche' dicano la
// stessa cosa. I numeri arrivano dal grafico, dai comandi o dalla libreria:
// nessuno e' scritto a mano, e tutti seguono i cursori.
const hw = Homework10;
const { FAN, FAN_PATHS, lawsFor } = view$;
const { crossings, highest, last, middleOf, valueAt, valuesOf } = kitRead$;
const { HIGHEST_BAR, POWERS, THE_TIME } = kitRecipes$;
const { find, gap, guide, level, light, look, move, pick, sketch, so, tell, watch } = kitSteps$;

// ---------------------------------------------------------------------------
// I numeri che le guide citano
// ---------------------------------------------------------------------------

/** A probability as a number out of 100, which needs no article before it. */
const ofHundred = (c, v) => c.F.hundred(v);
/** By how much the last doubling of the steps divides an error. */
const halved = (c, i) => valuesOf(c, i)[valuesOf(c, i).length - 2] / last(valuesOf(c, i));
/** The middle of the highest bar of a histogram. */
const peakOf = (c) => middleOf(highest(c));
/** The cell of the map with the largest probability. */
const likeliest = (c) => c.data.cells.reduce((a, b) => (b[c.params.show] > a[c.params.show] ? b : a));

// ---------------------------------------------------------------------------
// 1. I due processi
// ---------------------------------------------------------------------------

const bridgePaths = guide(
  ['Tanti piccoli salti possono fare una linea continua?', 'Can many small jumps make a continuous line?'],
  look(
    ['Ogni linea è una grandezza che cambia a caso mentre il tempo passa. Parte da zero e va dove capita.', 'Each line is a quantity that changes at random while time goes by. It starts from zero and goes wherever chance takes it.'],
    { x: THE_TIME, y: ['quanto è salita o scesa', 'how far up or down it is'] },
  ),
  light('walk', (c) => [
    `Questa è una passeggiata a caso: ${c.F.int(c.params.n)} lanci di moneta, testa un passo in su, croce un passo in giù.`,
    `This one is a random walk: ${c.F.int(c.params.n)} tosses of a coin, heads one step up, tails one step down.`,
  ]),
  light('poisson', [
    'Questa conta cose che capitano a caso, come gli attacchi a un server. Sale a ogni arrivo, e fra un arrivo e l\'altro scende piano, perché qualche arrivo ce lo si aspettava.',
    'This one counts things that happen at random, such as attacks on a server. It goes up at every arrival and slides down in between, because some arrivals were expected anyway.',
  ]),
  move('n', (p) => p.n >= 1000, (c) => [`Portate i salti ad almeno ${c.F.int(1000)} e guardate che fine fanno i gradini.`, `Take the jumps to at least ${c.F.int(1000)} and see what happens to the steps.`], {
    after: ['Spariti: le due linee sono frastagliate come la terza, che di gradini non ne ha mai avuti.', 'Gone: the two lines are as jagged as the third, which never had any.'],
  }),
  so([
    'Sì. Quando i salti sono tanti e piccoli non si vede più da dove viene la linea: resta il moto browniano, il mattone dei due processi che seguono.',
    'Yes. When the jumps are many and small you can no longer tell where the line came from: what is left is Brownian motion, the building block of the two processes below.',
  ]),
);

const bridgeDistance = guide(
  ['Quanti salti servono per arrivare alla curva a campana?', 'How many jumps does the bell curve need?'],
  look(
    ['Dopo tanti salti il punto di arrivo segue la famosa curva a campana. Ogni pallino dice quanto manca: più è in basso, più le somiglia.', 'After many jumps the place of arrival follows the famous bell curve. Each dot says how far off it still is: the lower, the closer.'],
    { x: ['sempre più salti', 'more and more jumps'], y: ['quanto manca alla campana', 'how far from the bell'] },
  ),
  pick(
    ['Con 100 volte più salti, di quanto ci si avvicina?', 'With 100 times more jumps, how much closer do we get?'],
    [
      [['100 volte', '100 times'], false, (c) => [`Molto meno. Da ${c.F.int(10)} a ${c.F.int(1000)} salti la passeggiata passa da ${c.F.sig3(valueAt(c, 0, 10))} a ${c.F.sig3(valueAt(c, 0, 1000))}: circa 10 volte.`, `Much less. From ${c.F.int(10)} to ${c.F.int(1000)} jumps the walk goes from ${c.F.sig3(valueAt(c, 0, 10))} to ${c.F.sig3(valueAt(c, 0, 1000))}: about 10 times.`]],
      [['10 volte', '10 times'], true, (c) => [`Da ${c.F.int(10)} a ${c.F.int(1000)} salti la passeggiata passa da ${c.F.sig3(valueAt(c, 0, 10))} a ${c.F.sig3(valueAt(c, 0, 1000))}.`, `From ${c.F.int(10)} to ${c.F.int(1000)} jumps the walk goes from ${c.F.sig3(valueAt(c, 0, 10))} to ${c.F.sig3(valueAt(c, 0, 1000))}.`]],
      [['Per niente', 'Not at all'], false, ['Si avvicina sempre, solo che lo fa piano: seguite una delle due linee.', 'It always gets closer, only slowly: follow one of the two lines.']],
    ],
  ),
  move('n', (p) => p.n >= 250, (c) => [`Trascinate la linea verticale verso destra, fino ad almeno ${c.F.int(250)} salti.`, `Drag the vertical line to the right, to at least ${c.F.int(250)} jumps.`], {
    handle: 'n',
    after: ['I due pallini grandi scendono insieme, e nel grafico accanto i gradini diventano più fini.', 'The two large dots go down together, and in the other chart the steps get finer.'],
  }),
  so(['Dipende da quanta precisione si vuole: per sbagliare la metà ci vogliono 4 volte più salti.', 'It depends on how close you want to be: to be off by half as much you need 4 times as many jumps.']),
);

const gbmFan = guide(
  [`Dove può finire un prezzo che parte da ${hw.START}?`, `Where can a price that starts at ${hw.START} end up?`],
  look(
    ['Ogni linea sottile è un futuro possibile dello stesso prezzo: a ogni istante sale o scende di una percentuale a caso.', 'Each thin line is one possible future of the same price: at every moment it goes up or down by a random percentage.'],
    { x: THE_TIME, y: ['il prezzo', 'the price'] },
  ),
  light(`series:${FAN.band}`, ['In questa fascia stanno 90 futuri su 100. Più si guarda lontano, più è larga: del domani si sa qualcosa, del futuro lontano quasi niente.', 'This band holds 90 futures out of 100. The further ahead you look, the wider it gets: we know something about tomorrow, almost nothing about the far future.'], {
    marks: (c) => {
      const i = Math.round(0.96 * (c.data.x.length - 1));
      return [gap(c.data.x[i], ...c.data.series[FAN.band].band[i], ['90 su 100', '90 in 100'])];
    },
  }),
  light([`series:${FAN.mean}`, `series:${FAN.median}`], (c) => [
    `La linea piena è la media: alla fine vale ${c.F.num(last(valuesOf(c, FAN.mean)), 0)}. Quella tratteggiata è la strada di mezzo, con metà dei futuri sopra e metà sotto: finisce a ${c.F.num(last(valuesOf(c, FAN.median)), 0)}.`,
    `The solid line is the average: it ends at ${c.F.num(last(valuesOf(c, FAN.mean)), 0)}. The dashed one is the middle road, with half of the futures above and half below: it ends at ${c.F.num(last(valuesOf(c, FAN.median)), 0)}.`,
  ]),
  pick(
    ['Perché la media finisce più in alto della strada di mezzo?', 'Why does the average end above the middle road?'],
    [
      [['Pochi futuri altissimi la tirano su', 'A few very high futures pull it up'], true, ['Un prezzo non può scendere sotto zero, ma può salire quanto vuole: bastano pochi fortunati.', 'A price cannot fall below zero, but it can rise without limit: a few lucky ones are enough.']],
      [['Quasi tutti i futuri salgono', 'Almost every future goes up'], false, ['No: metà dei futuri sta sempre sotto la linea tratteggiata, anche quando la media sale.', 'No: half of the futures are always below the dashed line, even when the average goes up.']],
      [['È un errore del computer', 'It is a computer error'], false, ['No: i pallini, che vengono dalle simulazioni, stanno sulla linea calcolata con la formula.', 'No: the dots, which come from the simulations, lie on the line given by the formula.']],
    ],
  ),
  so((c) => {
    const [lo, hi] = c.data.series[FAN.band].band[c.data.x.length - 1].map((v) => c.F.num(v, 0));
    return [
      `Fra ${lo} e ${hi}, in 90 casi su 100. E chi guarda solo la media si illude: il futuro tipico è quello tratteggiato.`,
      `Between ${lo} and ${hi}, 90 times out of 100. And the average alone is misleading: the typical future is the dashed one.`,
    ];
  }),
);

const gbmLaw = guide(
  ['Fra tutti i futuri, quali prezzi sono i più comuni?', 'Among all the futures, which prices are the most common?'],
  look(
    ['Ogni barra raccoglie i futuri che finiscono in quel pezzetto di prezzi. Più è alta, più sono.', 'Each bar collects the futures that end in that small range of prices. The taller, the more there are.'],
    { x: ['il prezzo', 'the price'], y: ['quanti futuri', 'how many futures'] },
  ),
  find('max', {
    part: 'bars',
    text: HIGHEST_BAR,
    after: (c) => (peakOf(c) < c.data.marker
      ? ['Sono i prezzi più comuni, e stanno più in basso della media, che è la linea tratteggiata.', 'These are the most common prices, and they lie below the average, the dashed line.']
      : ['Sono i prezzi più comuni. Con oscillazioni così piccole stanno quasi sulla media, la linea tratteggiata.', 'These are the most common prices. With swings this small they are almost on the average, the dashed line.']),
  }),
  light('curve', ['Questa curva viene da una formula, senza simulare niente. Le barre le stanno addosso: la simulazione fa quello che deve.', 'This curve comes from a formula, with nothing simulated. The bars follow it closely: the simulation does what it should.']),
  watch(['Premete Avvia e guardate i prezzi sparpagliarsi col passare del tempo.', 'Press Play and watch the prices spread out as time goes by.'], {
    after: ['La coda si allunga a destra: verso l\'alto non c\'è limite, verso il basso c\'è lo zero.', 'The tail grows to the right: there is no limit upwards, while downwards there is zero.'],
  }),
  so(['Quelli un po\' sotto la media. I prezzi altissimi sono rari, ma ci sono, e sono loro a spostare la media.', 'Those a little below the average. Very high prices are rare, but they exist, and they are what moves the average.']),
);

const ouFan = guide(
  ['E se qualcosa riporta sempre tutto al suo posto?', 'What if something always pulls things back into place?'],
  look(
    (c) => [
      `Ogni linea è una grandezza con un valore normale, come il carico di un server. Qui il valore normale è ${c.F.plain(hw.OU_DEFAULT.level)}, e si parte lontano: da ${c.F.plain(hw.OU_DEFAULT.start)}.`,
      `Each line is a quantity with a normal value, like the load of a server. Here the normal value is ${c.F.plain(hw.OU_DEFAULT.level)}, and we start far from it: from ${c.F.plain(hw.OU_DEFAULT.start)}.`,
    ],
    { x: THE_TIME, y: ['il valore', 'the value'] },
  ),
  light(`series:${FAN.median}`, ['Questo è il valore normale. Più una linea se ne allontana, più forte è la spinta che la riporta indietro, come una molla.', 'This is the normal value. The further a line moves away, the stronger the pull that brings it back, like a spring.']),
  sketch(`series:${FAN.mean}`, ['Che strada fanno, in media? Disegnatela dalla partenza in poi.', 'Which way do they go, on average? Draw it from the start onwards.'], {
    given: 0.03,
    hide: [`series:${FAN.band}`, `series:${FAN.measured}`, ...FAN_PATHS],
    after: ['Lontano dal valore normale corre, vicino rallenta: la molla tira sempre meno.', 'Far from the normal value it runs, near it it slows down: the spring pulls less and less.'],
  }),
  move('theta', (p) => p.theta >= 5, (c) => [`Ora una molla più dura: portate il richiamo ad almeno ${c.F.plain(5)}.`, `Now a stiffer spring: take the pull to at least ${c.F.plain(5)}.`], {
    after: ['Tornano subito, e la fascia intorno al valore normale si stringe.', 'They come back at once, and the band around the normal value narrows.'],
  }),
  so(['Allora niente scappa: ci si sparpaglia solo fino a un certo punto. Per questo qui si può dire quando un valore è strano.', 'Then nothing runs away: things spread out only up to a point. That is why here we can say when a value is odd.']),
);

const ouLaw = guide(
  ['Dove si ferma di solito una grandezza così?', 'Where does such a quantity usually settle?'],
  look(
    ['Ogni barra raccoglie le linee che hanno quel valore. Più è alta, più sono.', 'Each bar collects the lines with that value. The taller, the more there are.'],
    { x: ['il valore', 'the value'], y: ['quante linee', 'how many lines'] },
  ),
  find('max', {
    part: 'bars',
    text: HIGHEST_BAR,
    after: (c) => [`I valori più comuni stanno vicino alla media, ${c.F.num(c.data.marker, 0)}.`, `The most common values are near the average, ${c.F.num(c.data.marker, 0)}.`],
  }),
  light('curve', ['La curva della formula è simmetrica, la famosa campana: qui gli scarti in su e quelli in giù capitano allo stesso modo.', 'The curve from the formula is symmetric, the famous bell: here swings up and swings down happen equally often.']),
  watch((c) => [`Premete Avvia: partono tutte da ${c.F.plain(hw.OU_DEFAULT.start)}.`, `Press Play: they all start from ${c.F.plain(hw.OU_DEFAULT.start)}.`], {
    after: (c) => (c.params.theta >= 1
      ? ['Scivolano verso il valore normale, e poi la forma non cambia più: il caso le sparpaglia, la molla le raccoglie.', 'They slide towards the normal value, and then the shape stays the same: chance spreads them, the spring gathers them.']
      : ['Con una molla così debole non fanno in tempo ad arrivare al valore normale: provate ad aumentare il richiamo.', 'With a spring this weak they do not have time to reach the normal value: try a stronger pull.']),
  }),
  so(['Intorno al suo valore normale, sempre con la stessa larghezza. Il prezzo del grafico precedente, invece, non si ferma mai.', 'Around its normal value, always with the same width. The price of the previous chart, instead, never settles.']),
);

/** Whether the variance of the process with the spring has stopped growing by the end of the chart. */
const settled = (c) => last(valuesOf(c, 1)) < 1.15 * valuesOf(c, 1)[Math.floor(valuesOf(c, 1).length / 2)];
const compareVariance = guide(
  ['Più tempo passa, meno si sa?', 'The more time goes by, the less we know?'],
  look(
    ['Qui si misura quanto sono sparpagliate le linee dei due grafici precedenti, istante per istante.', 'This measures how spread out the lines of the two previous charts are, moment by moment.'],
    { x: THE_TIME, y: ['quanto sono sparpagliate', 'how spread out they are'] },
  ),
  tell(POWERS),
  sketch('series:1', ['Questa è la linea del prezzo. Disegnate come andrà quella con la molla.', 'This is the line of the price. Draw what the one with the spring will do.'], {
    given: 0.1,
    hide: 'series:4',
    after: (c) => (settled(c)
      ? ['Sale come l\'altra, poi si ferma: la molla toglie quello che il caso aggiunge.', 'It rises like the other, then it stops: the spring takes away what chance adds.']
      : ['Sale meno dell\'altra, ma con una molla così debole non ha ancora finito di salire.', 'It rises less than the other, but with a spring this weak it has not finished rising yet.']),
  }),
  so(['Per il prezzo sì: l\'incertezza si accumula. Con una molla no: oltre un certo tempo, domani e fra un anno sono incerti uguale.', 'For the price, yes: uncertainty piles up. With a spring, no: after a while, tomorrow and next year are equally uncertain.']),
);

const compareMemory = guide(
  ['Per quanto tempo il passato conta ancora?', 'For how long does the past still matter?'],
  look(
    ['Sapere il valore di adesso aiuta a indovinare quello di dopo? In alto vuol dire molto, a zero vuol dire per niente.', 'Does knowing the value now help to guess the one later? High means a lot, zero means not at all.'],
    { x: ['quanto tempo dopo', 'how much later'], y: ['quanto aiuta', 'how much it helps'] },
  ),
  light(['series:0', 'series:2'], (c) => [`Il prezzo ricorda a lungo: alla fine del grafico il passato conta ancora ${c.F.num(last(valuesOf(c, 0)), 2)}.`, `The price remembers for long: at the end of the chart the past still counts for ${c.F.num(last(valuesOf(c, 0)), 2)}.`]),
  find('last', {
    part: 'series:1',
    text: ['E con la molla? Andate in fondo a destra: passateci sopra, o toccatelo.', 'And with the spring? Go to the far right: move over it, or tap it.'],
    after: (c) => (last(valuesOf(c, 1)) < 0.5 ? ['Il passato non conta quasi più.', 'The past hardly counts any more.'] : ['Conta ancora parecchio, perché la molla è debole: provate ad aumentare il richiamo nella sezione precedente.', 'It still counts a lot, because the spring is weak: try a stronger pull in the previous section.']),
  }),
  so(['Per il prezzo a lungo, con la molla poco: un giorno strano viene presto dimenticato.', 'For the price, long; with the spring, not much: an odd day is soon forgotten.']),
);

// --- le prove

/** What is left at the end of the push given to the process with the spring, as a share. */
const leftOver = (c) => Math.exp(-c.params.theta * (hw.HORIZON - c.params.shockAt));
const pairChart = guide(
  ['Dopo uno scossone, chi torna come prima?', 'After a shock, who goes back to normal?'],
  look(
    ['Le due linee ricevono le stesse sorprese negli stessi istanti. Cambia la regola: una è un prezzo, l\'altra ha una molla che la tira verso il suo livello.', 'The two lines get the same surprises at the same moments. Only the rule differs: one is a price, the other has a spring that pulls it to its level.'],
    { x: THE_TIME, y: ['il valore', 'the value'] },
  ),
  move('shock', (p) => p.shock !== 0, ['Date a tutte e due lo stesso scossone.', 'Give them both the same shock.'], {
    after: ['Le linee tratteggiate mostrano che cosa sarebbe successo senza.', 'The dashed lines show what would have happened without it.'],
  }),
  pick(
    (c) => (c.params.shock === 0
      ? ['Serve prima uno scossone: tornate indietro di un passo. Poi: chi ne porta ancora i segni alla fine?', 'It takes a shock first: go back one step. Then: who still shows it at the end?']
      : ['Guardate la fine del grafico: chi porta ancora i segni dello scossone?', 'Look at the end of the chart: who still shows the shock?']),
    [
      [['Solo il prezzo', 'Only the price'], (c) => leftOver(c) < 0.2, (c) => [`Alla linea con la molla resta ${ofHundred(c, leftOver(c))} su 100 dello scossone, al prezzo tutto, in proporzione.`, `The line with the spring keeps ${ofHundred(c, leftOver(c))} out of 100 of the shock, the price all of it, in proportion.`]],
      [['Tutti e due', 'Both of them'], (c) => leftOver(c) >= 0.2, (c) => [`Alla linea con la molla resta ${ofHundred(c, leftOver(c))} su 100 dello scossone, al prezzo tutto, in proporzione.`, `The line with the spring keeps ${ofHundred(c, leftOver(c))} out of 100 of the shock, the price all of it, in proportion.`]],
      [['Nessuno dei due', 'Neither'], false, ['Il prezzo sì: la sua linea e quella tratteggiata restano separate fino in fondo.', 'The price does: its line and the dashed one stay apart to the very end.']],
    ],
  ),
  so(['Chi ha la molla. Un prezzo invece riparte da dove lo scossone lo ha lasciato, e non torna più indietro da solo.', 'The one with the spring. A price, instead, starts again from where the shock left it, and does not come back by itself.']),
);

const pairNoise = guide(
  ['Le due linee hanno avuto la stessa fortuna?', 'Did the two lines have the same luck?'],
  look(
    ['Queste sono le sorprese, sommate una dopo l\'altra. Il grafico qui sopra le usa per tutte e due le linee.', 'These are the surprises, added up one after the other. The chart above uses them for both lines.'],
    { x: THE_TIME, y: ['somma delle sorprese', 'sum of the surprises'] },
  ),
  find('max', { part: 'series:0', after: ['Cercate lo stesso istante nel grafico qui sopra: ogni saltello del prezzo viene da qui, uno per uno.', 'Look for the same moment in the chart above: every little jump of the price comes from here, one by one.'] }),
  so(['Sì, identica. Se le due linee finiscono in posti diversi è solo per la regola che seguono.', 'Yes, exactly the same. If the two lines end in different places, it is only because of the rule they follow.']),
);

const pairLeft = guide(
  ['Quanto resta di uno scossone dopo un po\'?', 'How much of a shock is left after a while?'],
  look(
    ['Uno vuol dire tutto, zero vuol dire niente. La linea piatta è il prezzo: non dimentica.', 'One means all of it, zero means nothing. The flat line is the price: it does not forget.'],
    { x: ['tempo dopo lo scossone', 'time since the shock'], y: ['quanto ne resta', 'how much is left'] },
  ),
  sketch('series:1', ['Disegnate la linea di chi ha la molla: parte da uno anche lei.', 'Draw the line of the one with the spring: it starts from one too.'], {
    given: 0.04,
    after: (c) => [`Ne perde metà ogni ${c.F.num(hw.halfLife(c.params.theta), 2)} unità di tempo, sempre la stessa.`, `It loses half of it every ${c.F.num(hw.halfLife(c.params.theta), 2)} units of time, always the same.`],
  }),
  move('theta', (p) => p.theta >= 5, (c) => [`Provate una molla più dura: richiamo ad almeno ${c.F.plain(5)}.`, `Try a stiffer spring: a pull of at least ${c.F.plain(5)}.`], { after: ['Lo scossone sparisce quasi subito.', 'The shock is gone almost at once.'] }),
  so(['Con la molla si dimezza a intervalli regolari, come una medicina nel sangue. Senza, resta tutto.', 'With the spring it halves at regular intervals, like a medicine in the blood. Without it, all of it stays.']),
);

const errorChart = guide(
  ['Conviene fare i conti a passi più corti?', 'Is it worth computing with shorter steps?'],
  look(
    ['Il computer non segue il tempo con continuità: va a passi, e a ogni passo sbaglia un po\'. Più una linea è in basso, meno quel metodo sbaglia.', 'A computer does not follow time continuously: it takes steps, and errs a little at each. The lower a line, the smaller the error of that method.'],
    { x: ['sempre più passi', 'more and more steps'], y: ['quanto sbaglia', 'how large the error is'] },
  ),
  light(['series:0', 'series:3'], (c) => [`Il metodo più semplice, sul prezzo: con il doppio dei passi l'errore si divide solo per ${c.F.num(halved(c, 0), 1)}.`, `The simplest method, on the price: with twice the steps the error is divided by ${c.F.num(halved(c, 0), 1)} only.`]),
  light(['series:1', 'series:4'], (c) => [`Lo stesso metodo con una correzione in più: con il doppio dei passi l'errore si divide per ${c.F.num(halved(c, 1), 1)}.`, `The same method with one more correction: with twice the steps the error is divided by ${c.F.num(halved(c, 1), 1)}.`]),
  pick(
    ['Con il metodo semplice, per sbagliare 10 volte meno quanti passi in più servono?', 'With the simple method, how many more steps for an error 10 times smaller?'],
    [
      [['10 volte', '10 times'], false, ['Non bastano: 10 volte i passi riducono l\'errore di circa 3 volte. Ne servono 100 volte tanti.', 'Not enough: 10 times the steps make the error about 3 times smaller. It takes 100 times as many.']],
      [['100 volte', '100 times'], true, ['È il prezzo di un metodo semplice. Con la correzione ne bastano circa 10 volte tanti.', 'That is the price of a simple method. With the correction about 10 times as many are enough.']],
    ],
  ),
  so(['Sì, ma conviene di più un metodo migliore: a parità di passi sbaglia molto meno.', 'Yes, but a better method pays more: with the same steps its error is much smaller.']),
);

const tooLong = (p) => p.process === 'ou' && (p.theta * hw.HORIZON) / p.steps > 2;
const eulerChart = guide(
  ['Quanto corti devono essere i passi?', 'How short do the steps have to be?'],
  look(
    ['La linea sottile è quella giusta. L\'altra la insegue a passi: a ogni pallino guarda dove andare, poi tira dritto fino al successivo.', 'The thin line is the right one. The other chases it in steps: at each dot it looks where to go, then goes straight until the next.'],
    { x: THE_TIME, y: ['il valore', 'the value'] },
  ),
  move('steps', (p) => p.steps >= 64, (c) => [`Aumentate i passi, almeno fino a ${c.F.int(64)}.`, `Increase the steps, to at least ${c.F.int(64)}.`], { after: ['Le due linee quasi si sovrappongono.', 'The two lines almost coincide.'] }),
  move('steps', (p) => p.steps <= 4, (c) => [`Ora pochissimi: ${c.F.int(4)} o meno.`, `Now very few: ${c.F.int(4)} or fewer.`], {
    after: (c) => (tooLong(c.params)
      ? ['Ogni passo scavalca il livello e finisce più lontano di prima: il conto impazzisce.', 'Every step jumps over the level and lands further away than before: the computation goes wild.']
      : ['L\'inseguitore taglia le curve e arriva da un\'altra parte.', 'The chaser cuts the corners and ends up somewhere else.']),
  }),
  so(['Abbastanza corti da non scavalcare il bersaglio: più la molla è dura, più devono essere corti.', 'Short enough not to overshoot the target: the stiffer the spring, the shorter they must be.']),
);

// --- riconoscere il processo

const nullChart = guide(
  ['Quanto deve essere strano un risultato per crederci?', 'How odd must a result be before we believe it?'],
  look(
    (c) => [
      `Si prendono ${c.F.int(c.data.total)} linee che di sicuro non hanno nessuna molla, e a ognuna si dà un voto: più è a sinistra, più sembra che la molla ci sia.`,
      `Take ${c.F.int(c.data.total)} lines that certainly have no spring, and give each a score: the further left, the more it looks as if there were one.`,
    ],
    { x: ['il voto della linea', 'the score of the line'], y: ['quante linee', 'how many lines'] },
  ),
  light('fisher', ['Verrebbe spontaneo usare la curva a campana. Ma le barre vere stanno molto più a sinistra: qui la campana inganna.', 'The bell curve would be the natural choice. But the true bars lie much further left: here the bell misleads.']),
  light('marker', (c) => [
    `Solo ${ofHundred(c, hw.SIGNIFICANCE)} linee su 100 finiscono per puro caso a sinistra di ${c.F.num(c.data.marker, 2)}. Da lì in poi si dice: qui la molla c'è.`,
    `Only ${ofHundred(c, hw.SIGNIFICANCE)} lines out of 100 land left of ${c.F.num(c.data.marker, 2)} by pure chance. From there on we say: here there is a spring.`,
  ]),
  pick(
    (c) => [`Fidandosi della campana la soglia sarebbe ${c.F.num(hw.normalQuantile(hw.SIGNIFICANCE), 2)}. Quante volte si vedrebbe una molla che non c'è?`, `Trusting the bell, the threshold would be ${c.F.num(hw.normalQuantile(hw.SIGNIFICANCE), 2)}. How often would we see a spring that is not there?`],
    [
      [['5 volte su 100', '5 times in 100'], false, ['È quello che la campana promette, ma non è quello che succede: guardate quante barre stanno a sinistra di quella soglia.', 'That is what the bell promises, not what happens: see how many bars lie left of that threshold.']],
      [['Quasi una volta su due', 'Almost one time in two'], true, ['Con la soglia sbagliata il test non varrebbe quasi niente.', 'With the wrong threshold the test would be worth almost nothing.']],
    ],
  ),
  so(['Più strano di quello che il caso fa quasi sempre. E per sapere che cosa fa il caso, qui lo si è simulato.', 'Odder than what chance does almost always. And to know what chance does, here we simulated it.']),
);

const powerChart = guide(
  ['Quanto a lungo bisogna guardare per accorgersene?', 'How long must we watch before we notice?'],
  look(
    ['Qui la molla c\'è davvero. Ogni pallino dice quante volte il test se ne accorge.', 'Here the spring is really there. Each dot says how often the test notices it.'],
    { x: ['si guarda sempre più a lungo', 'watching longer and longer'], y: ['quante volte se ne accorge', 'how often it notices'] },
  ),
  sketch('series:1', ['Disegnate quante volte, secondo voi, se ne accorge guardando sempre più a lungo.', 'Draw how often you think it notices, watching longer and longer.'], {
    hide: 'series:0',
    after: ['All\'inizio quasi mai, poi quasi sempre: in mezzo c\'è una salita ripida.', 'Almost never at first, then almost always: in between there is a steep climb.'],
  }),
  pick(
    (c) => [`Stessa durata, ma ${c.F.int(hw.POWER_POINTS[1])} misure invece di ${c.F.int(hw.POWER_POINTS[0])}: aiuta?`, `The same time, but ${c.F.int(hw.POWER_POINTS[1])} measures instead of ${c.F.int(hw.POWER_POINTS[0])}: does it help?`],
    [
      [['Moltissimo', 'A lot'], false, ['No: le due linee quasi coincidono.', 'No: the two lines almost coincide.']],
      [['Quasi per niente', 'Hardly at all'], true, ['Conta per quanto tempo si guarda, non quante volte.', 'What counts is how long you watch, not how many times.']],
    ],
  ),
  so(['Abbastanza da vedere la linea andarsene e tornare parecchie volte. Guardare più spesso non basta.', 'Long enough to see the line leave and come back several times. Looking more often is not enough.']),
);

const halfway = (c) => (Math.min(...valuesOf(c, 0)) + Math.max(...valuesOf(c, 0))) / 2;
const quizChart = guide(
  ['Questa linea ha una molla o va per conto suo?', 'Does this line have a spring, or does it wander?'],
  look(
    ['Una linea sola, nata da una delle due regole. Tocca a voi dire quale.', 'A single line, born from one of the two rules. It is up to you to say which.'],
    { x: THE_TIME, y: ['il valore', 'the value'] },
  ),
  tell((c) => [
    `Un trucco: guardate la riga a metà altezza. Chi ha la molla la attraversa di continuo, chi non ce l'ha resta a lungo da una parte. Questa la attraversa ${c.F.int(crossings(valuesOf(c, 0), halfway(c)))} volte.`,
    `A trick: look at the line halfway up. With a spring the path crosses it all the time, without one it stays on one side for long. This one crosses it ${c.F.int(crossings(valuesOf(c, 0), halfway(c)))} times.`,
  ], { marks: (c) => [level(halfway(c))] }),
  move(null, (p) => !!p.guesses && hw.quizAnswer(p) !== null, ['Scegliete con i pulsanti sotto il grafico: Ornstein-Uhlenbeck è quello con la molla.', 'Choose with the buttons below the chart: Ornstein-Uhlenbeck is the one with the spring.'], {
    after: (c) => (hw.quizPath(c.params).truth === 'ou' ? ['La molla c\'era.', 'There was a spring.'] : ['Nessuna molla: andava per conto suo.', 'No spring: it was wandering.']),
  }),
  so(['A occhio ci si sbaglia facilmente: anche una linea senza molla ogni tanto sembra tornare. Per questo serve un test.', 'The eye is easily fooled: even a line with no spring sometimes seems to come back. That is why we need a test.']),
);

const isScans = (c) => c.params.series === 'scans';
const seriesChart = guide(
  ['E nella realtà, quale delle due regole vale?', 'And in the real world, which of the two rules holds?'],
  look(
    (c) => (isScans(c)
      ? ['Due anni, giorno per giorno: quanti indirizzi hanno bussato alla porta SSH di una rete di sensori.', 'Two years, day by day: how many addresses knocked on the SSH port of a network of sensors.']
      : ['Due anni, giorno per giorno: quanti dollari valeva un ether.', 'Two years, day by day: how many dollars an ether was worth.']),
    { x: ['due anni, giorno per giorno', 'two years, day by day'], y: ['quanto vale quel giorno', 'its value on that day'] },
  ),
  light('series:0', ['Se il modello fosse giusto, 95 giorni su 100 starebbero in questa fascia.', 'If the model were right, 95 days out of 100 would be in this band.']),
  move('series', (p) => p.series === 'ether', ['Passate al prezzo di Ethereum.', 'Switch to the price of Ethereum.'], {
    after: ['Qui nessuna molla si vede: la linea se ne va da una parte e ci resta per mesi.', 'No spring to be seen here: the line drifts to one side and stays there for months.'],
  }),
  so(['Le scansioni hanno una molla: dopo un giorno strano tornano presto al solito livello. Il prezzo no, o almeno in due anni non si vede.', 'The scans have a spring: after an odd day they soon return to the usual level. The price does not, or at least two years do not show it.']),
);

/** The bar with something in it that lies furthest from the middle, and once in how many years the normal law would give a day like it or worse. */
const farthest = (c) => c.data.bars.reduce((best, b, i) => (b.count > 0 && (best < 0 || Math.abs(b.from + b.to) > Math.abs(c.data.bars[best].from + c.data.bars[best].to)) ? i : best), -1);
const yearsApart = (c) => {
  const b = c.data.bars[farthest(c)];
  return 1 / (2 * hw.normalSf(Math.min(Math.abs(b.from), Math.abs(b.to))) * 365.25);
};
const residualsChart = guide(
  ['Il modello si aspetta anche i giorni eccezionali?', 'Does the model expect exceptional days too?'],
  look(
    ['Ogni giorno il modello prevede il successivo. Qui si contano i suoi errori: in mezzo i piccoli, ai lati i grossi.', 'Every day the model predicts the next. Here are its errors: the small ones in the middle, the large ones at the sides.'],
    { x: ['quanto ha sbagliato', 'how wrong it was'], y: ['quanti giorni', 'how many days'] },
  ),
  light('curve', ['Se il modello fosse giusto le barre seguirebbero questa curva.', 'If the model were right the bars would follow this curve.']),
  find((c) => ({ index: farthest(c) }), {
    text: ['Trovate la barra più lontana dal centro: è piccolissima, cercatela ai due estremi.', 'Find the bar furthest from the middle: it is tiny, look at the two ends.'],
    after: (c) => [`Secondo la curva un giorno così capita una volta ogni ${c.F.int(Math.max(1, yearsApart(c)))} anni.`, `According to the curve a day like this happens once every ${c.F.int(Math.max(1, yearsApart(c)))} years.`],
  }),
  so(['No: nella realtà i giorni estremi sono molto più frequenti di quanto il modello creda. Va bene per i giorni normali.', 'No: in reality extreme days are far more frequent than the model believes. It is fine for ordinary days.']),
);

// ---------------------------------------------------------------------------
// 2. Dalla multinomiale alla Poisson
// ---------------------------------------------------------------------------

const COUNTS = { x: ['eventi del primo tipo', 'events of the first type'], y: ['eventi del secondo tipo', 'events of the second type'] };
const mapDifference = guide(
  ['La formula semplice può sostituire quella vera?', 'Can the simple formula stand in for the true one?'],
  look(
    (c) => [
      `Si fanno ${c.F.int(c.params.n)} prove, e ognuna può dare un evento di due tipi oppure niente. Ogni casella è un risultato possibile.`,
      `Make ${c.F.int(c.params.n)} trials, each of which gives an event of one of two types, or nothing. Each cell is a possible outcome.`,
    ],
    COUNTS,
  ),
  light('more', ['Più il colore è pieno, meno le due formule sono d\'accordo. Su queste caselle la formula vera dà più probabilità di quella semplice.', 'The fuller the colour, the less the two formulas agree. On these cells the true one gives more probability than the simple one.']),
  light('less', ['Su queste ne dà di meno: sono i risultati con tanti eventi, che con poche prove non ci stanno.', 'On these it gives less: they are the outcomes with many events, which do not fit in a few trials.']),
  move('n', (p) => p.n >= 100, (c) => [`Aumentate le prove, almeno fino a ${c.F.int(100)}.`, `Increase the trials, to at least ${c.F.int(100)}.`], { after: ['La mappa si svuota: le due formule dicono quasi la stessa cosa.', 'The map fades out: the two formulas say almost the same.'] }),
  so(['Sì, quando le prove sono tante e gli eventi rari: basta la formula di Poisson, una per ogni tipo di evento.', 'Yes, when the trials are many and the events rare: Poisson\'s formula is enough, one for each type of event.']),
);

const mapProbability = guide(
  ['Quali risultati sono i più probabili?', 'Which outcomes are the most likely?'],
  look(['Ogni casella è un risultato possibile: quanti eventi del primo tipo e quanti del secondo. Più è colorata, più è probabile.', 'Each cell is a possible outcome: how many events of the first type and how many of the second. The stronger the colour, the more likely.'], COUNTS),
  find((c) => likeliest(c), {
    text: ['Trovate la casella più colorata: passateci sopra, o toccatela.', 'Find the cell with the strongest colour: move over it, or tap it.'],
    after: ['Sta vicino al punto, che segna quanti eventi ci si aspetta in media.', 'It lies near the point, which marks how many events we expect on average.'],
  }),
  tell(['Ora trascinate il punto da un\'altra parte: la macchia di colore lo segue.', 'Now drag the point somewhere else: the patch of colour follows it.'], { light: 'mean' }),
  so(['Quelli vicini ai conteggi attesi. Più ci si allontana, più il colore svanisce.', 'Those near the expected counts. The further away, the more the colour fades.']),
);

const distancesChart = guide(
  ['Quanto si sbaglia usando la formula semplice?', 'How far off is the simple formula?'],
  look(
    ['Quanto sono diverse le due formule, con sempre più prove. In basso vuol dire quasi uguali.', 'How different the two formulas are, with more and more trials. Low means almost equal.'],
    { x: ['sempre più prove', 'more and more trials'], y: ['quanto sono diverse', 'how different they are'] },
  ),
  pick(
    ['Con 10 volte più prove, quanto si riduce l\'errore?', 'With 10 times more trials, how much smaller is the error?'],
    [
      [['Circa 10 volte', 'About 10 times'], true, (c) => [`Da ${c.F.int(1000)} a ${c.F.int(10000)} prove passa da ${c.F.sig3(valueAt(c, 0, 1000))} a ${c.F.sig3(valueAt(c, 0, 10000))}.`, `From ${c.F.int(1000)} to ${c.F.int(10000)} trials it goes from ${c.F.sig3(valueAt(c, 0, 1000))} to ${c.F.sig3(valueAt(c, 0, 10000))}.`]],
      [['Circa 3 volte', 'About 3 times'], false, (c) => [`Di più: da ${c.F.int(1000)} a ${c.F.int(10000)} prove passa da ${c.F.sig3(valueAt(c, 0, 1000))} a ${c.F.sig3(valueAt(c, 0, 10000))}, circa 10 volte.`, `More: from ${c.F.int(1000)} to ${c.F.int(10000)} trials it goes from ${c.F.sig3(valueAt(c, 0, 1000))} to ${c.F.sig3(valueAt(c, 0, 10000))}, about 10 times.`]],
    ],
  ),
  light(['series:2', 'series:3'], ['Queste due linee sono garanzie: l\'errore vero non le supera mai. Sono più alte del necessario, ma si calcolano in un attimo.', 'These two lines are guarantees: the true error never goes above them. They are higher than needed, but they take a moment to compute.']),
  so(['Poco, e sempre meno: l\'errore scende allo stesso ritmo con cui crescono le prove.', 'Little, and less and less: the error falls as fast as the trials grow.']),
);

// ---------------------------------------------------------------------------
// 3. Le disuguaglianze
// ---------------------------------------------------------------------------

const isMarkov = (c) => c.params.inequality === 'markov';
const massesChart = guide(
  ['Quanta probabilità può stare oltre una soglia?', 'How much probability can lie beyond a threshold?'],
  look(
    ['Ogni barra dice quanto è probabile un numero. Tutte insieme fanno 1.', 'Each bar says how likely a number is. All together they make 1.'],
    { x: ['il numero che esce', 'the number that comes up'], y: ['quanto è probabile', 'how likely it is'] },
  ),
  light(['beyond', 'threshold'], (c) => {
    const f = hw.massFacts(c.params);
    return isMarkov(c)
      ? [`Queste barre stanno dalla soglia in su. Insieme valgono ${c.F.num(f.exact, 3)}.`, `These bars are at the threshold or above it. Together they are worth ${c.F.num(f.exact, 3)}.`]
      : [`Queste barre stanno lontano dalla media, da una parte o dall'altra. Insieme valgono ${c.F.num(f.exact, 3)}.`, `These bars are far from the average, on one side or the other. Together they are worth ${c.F.num(f.exact, 3)}.`];
  }),
  move(null, (p) => (p.inequality === 'markov' ? p.a >= 8 : p.eps >= 5), (c) => [`Trascinate verso destra il punto sull'asse${isMarkov(c) ? `, almeno fino a ${c.F.plain(8)}` : ''}.`, `Drag the point on the axis to the right${isMarkov(c) ? `, at least to ${c.F.plain(8)}` : ''}.`], {
    after: (c) => {
      const f = hw.massFacts(c.params);
      return [`Ora oltre la soglia c'è ${c.F.num(f.exact, 3)}, e la garanzia è scesa a ${c.F.num(Math.min(1, f.bound), 3)}.`, `Now ${c.F.num(f.exact, 3)} lies beyond the threshold, and the guarantee has dropped to ${c.F.num(Math.min(1, f.bound), 3)}.`];
    },
  }),
  so((c) => {
    const f = hw.massFacts(c.params);
    return isMarkov(c)
      ? [`Mai più della media divisa per la soglia, qui ${c.F.num(Math.min(1, f.bound), 3)}. Vale qualunque forma abbiano le barre: provate a cambiarle.`, `Never more than the average divided by the threshold, here ${c.F.num(Math.min(1, f.bound), 3)}. It holds whatever the shape of the bars: try to change them.`]
      : [`Mai più di ${c.F.num(Math.min(1, f.bound), 3)}: lo garantiscono la media e quanto le barre sono sparpagliate, qualunque forma abbiano.`, `Never more than ${c.F.num(Math.min(1, f.bound), 3)}: the average and the spread of the bars guarantee it, whatever their shape.`];
  }),
);

/** The same picture for the box of 3.3 and for the continuous laws of 3.4: the area under the curve and the rectangle inside it. `factsOf(c)` gives its numbers, `ask` the question. */
const areaChart = (factsOf, ask) => {
  const markov = (c) => factsOf(c).inequality === 'markov';
  return guide(
    ask,
    look(
      (c) => (markov(c)
        ? ['La curva dice quanto è probabile arrivare almeno a una certa soglia. Parte da 1 e scende.', 'The curve says how likely it is to reach at least a certain threshold. It starts from 1 and goes down.']
        : ['La curva dice quanto è probabile allontanarsi dalla media almeno di un tanto (qui al quadrato). Parte da 1 e scende.', 'The curve says how likely it is to be at least so far from the average (here squared). It starts from 1 and goes down.']),
      { x: ['soglia sempre più alta', 'a higher and higher threshold'], y: ['probabilità di arrivarci', 'probability of reaching it'] },
    ),
    light('area', (c) => {
      const area = c.F.num(factsOf(c).area, 2);
      return markov(c)
        ? [`Tutta l'area sotto la curva vale ${area}: è proprio la media.`, `The whole area under the curve is ${area}: exactly the average.`]
        : [`Tutta l'area sotto la curva vale ${area}: è la varianza, cioè quanto i valori sono sparpagliati.`, `The whole area under the curve is ${area}: it is the variance, that is how spread out the values are.`];
    }),
    light('rectangle', (c) => {
      const f = factsOf(c);
      return [`Questo rettangolo è largo quanto la soglia e alto quanto la probabilità di superarla: la sua area è ${c.F.num(f.level * f.exact, 2)}.`, `This rectangle is as wide as the threshold and as tall as the probability of passing it: its area is ${c.F.num(f.level * f.exact, 2)}.`];
    }),
    pick(
      ['Può il rettangolo avere più area della curva?', 'Can the rectangle have more area than the curve?'],
      [
        [['Sì, con una soglia giusta', 'Yes, with the right threshold'], false, ['No: provate a spostare la soglia. Il rettangolo tocca la curva solo con l\'angolo, e il resto le sta sotto.', 'No: try to move the threshold. The rectangle touches the curve only with its corner, and the rest lies below it.']],
        [['No, ci sta sempre dentro', 'No, it always fits inside'], true, ['Tocca la curva solo con l\'angolo, e il resto le sta sotto.', 'It touches the curve only with its corner, and the rest lies below it.']],
      ],
    ),
    so((c) => (markov(c)
      ? ['Perché il rettangolo sta sempre dentro l\'area: soglia per probabilità non può superare la media.', 'Because the rectangle always fits inside the area: threshold times probability cannot exceed the average.']
      : ['Perché il rettangolo sta sempre dentro l\'area: soglia per probabilità non può superare la varianza.', 'Because the rectangle always fits inside the area: threshold times probability cannot exceed the variance.'])),
  );
};

/** The share of the probability beyond the threshold, in words. */
const beyondOf = (c) => {
  const f = hw.densityFacts(c.params);
  return { exact: ofHundred(c, f.exact), bound: ofHundred(c, Math.min(1, f.bound)), markov: f.inequality === 'markov' };
};
const densityChart = guide(
  ['Quanto è raro finire oltre la soglia?', 'How rare is it to land beyond the threshold?'],
  look(
    ['Dove la curva è alta i valori sono comuni, dove è bassa sono rari. La probabilità è l\'area sotto la curva, e tutta insieme fa 1.', 'Where the curve is high the values are common, where it is low they are rare. Probability is the area under the curve, and all of it makes 1.'],
    { x: ['il valore che esce', 'the value that comes up'], y: ['quanto è comune', 'how common it is'] },
  ),
  light('tail', (c) => {
    const { exact, markov } = beyondOf(c);
    return markov
      ? [`La parte colorata è oltre la soglia: ${exact} su 100.`, `The coloured part is beyond the threshold: ${exact} out of 100.`]
      : [`La parte colorata è lontana dalla media, da una parte e dall'altra: ${exact} su 100.`, `The coloured part is far from the average, on both sides: ${exact} out of 100.`];
  }),
  move((c) => (beyondOf(c).markov ? 'a' : 'k'), (p) => (hw.densityFacts(p).inequality === 'markov' ? p.a >= 4 : p.k >= 3), (c) => {
    const to = c.F.plain(beyondOf(c).markov ? 4 : 3);
    return [`Trascinate la soglia verso destra, almeno fino a ${to}.`, `Drag the threshold to the right, at least to ${to}.`];
  }, {
    handle: (c) => (beyondOf(c).markov ? 'a' : 'k'),
    after: (c) => {
      const { exact, bound } = beyondOf(c);
      return [`Ora oltre la soglia resta ${exact} su 100. La disuguaglianza, senza guardare la curva, ne garantiva al più ${bound}.`, `Now ${exact} out of 100 is left beyond it. The inequality, without looking at the curve, guaranteed at most ${bound}.`];
    },
  }),
  so(['Quasi sempre molto più raro di quanto la disuguaglianza prometta: lei deve valere per ogni curva, anche per la peggiore.', 'Almost always much rarer than the inequality promises: it has to hold for every curve, even for the worst.']),
);

const LAWS = { uniform: ['Uniforme', 'Uniform'], exponential: ['Esponenziale', 'Exponential'], lognormal: ['Lognormale', 'Lognormal'], pareto: ['Pareto', 'Pareto'], normal: ['Normale', 'Normal'] };
const tailsChart = (inequality) => {
  // the law whose true probability is the largest at the end of the chart
  const closest = (c) => lawsFor(inequality).reduce((best, key, i) => (last(valuesOf(c, i + 1)) > last(valuesOf(c, best + 1)) ? i : best), 0);
  const why = (c) => {
    const i = closest(c);
    const [bound, exact] = [last(valuesOf(c, 0)), last(valuesOf(c, i + 1))].map((v) => c.F.sig3(v));
    return [`All'ultimo valore la garanzia è ${bound}, e la più vicina è ${LAWS[lawsFor(inequality)[i]][0]} con ${exact}: ha la coda più pesante, cioè i valori estremi meno rari.`, `At the last value the guarantee is ${bound}, and the closest is ${LAWS[lawsFor(inequality)[i]][1]} with ${exact}: it has the heaviest tail, so extreme values are less rare.`];
  };
  return guide(
    ['La garanzia è molto più larga della realtà?', 'Is the guarantee much looser than reality?'],
    look(
      ['La linea spessa è la garanzia: la probabilità vera non la supera mai. Le altre sono le probabilità vere di leggi diverse.', 'The thick line is the guarantee: the true probability never goes above it. The others are the true probabilities of different laws.'],
      { x: ['soglia sempre più lontana', 'a threshold further and further'], y: ['probabilità di superarla', 'probability of passing it'] },
    ),
    tell([`${POWERS[0]} Anche una distanza piccola sul disegno, quindi, è grande davvero.`, `${POWERS[1]} So even a small distance on the drawing is a large one.`]),
    pick(
      ['Guardate in fondo a destra: quale legge resta più vicina alla garanzia?', 'Look at the far right: which law stays closest to the guarantee?'],
      lawsFor(inequality).map((key, i) => [LAWS[key], (c) => closest(c) === i, why]),
    ),
    so(['Quasi sempre sì: è il prezzo di una promessa che vale per tutte le leggi, senza sapere quale si ha davanti.', 'Almost always, yes: that is the price of a promise that holds for every law, without knowing which one we have.']),
  );
};

const THREE = 3;
const boundsChart = guide(
  ['Sapere di più permette di promettere di più?', 'Does knowing more let us promise more?'],
  look(
    ['Ogni linea continua è una promessa: "oltre questa distanza dalla media, non più di tanto". Più è in basso, più è utile.', 'Each solid line is a promise: "beyond this distance from the average, no more than this much". The lower, the more useful.'],
    { x: ['sempre più lontano dalla media', 'further from the average'], y: ['probabilità di arrivarci', 'probability of getting there'] },
  ),
  light('series:0', (c) => [`Chebyshev non sa niente della forma. A ${THREE} deviazioni standard promette al più ${ofHundred(c, hw.chebyshevBound(THREE))} su 100.`, `Chebyshev knows nothing about the shape. At ${THREE} standard deviations it promises at most ${ofHundred(c, hw.chebyshevBound(THREE))} out of 100.`]),
  light('series:1', (c) => [`Se si sa che la curva ha un solo picco, si scende a ${ofHundred(c, hw.unimodalBound(THREE))}.`, `If we know that the curve has a single peak, it goes down to ${ofHundred(c, hw.unimodalBound(THREE))}.`]),
  find((c) => ({ index: c.data.x.indexOf(THREE) }), {
    text: ['Trovate il punto a 3 deviazioni standard e leggete tutti i numeri insieme.', 'Find the point at 3 standard deviations and read all the numbers together.'],
    after: (c) => [`Le linee tratteggiate sono la curva a campana vera: appena ${ofHundred(c, hw.normalTwoSided(THREE).p)} su 100.`, `The dashed lines are the true bell curve: barely ${ofHundred(c, hw.normalTwoSided(THREE).p)} out of 100.`],
  }),
  so(['Sì, e molto. Ma se quello che si credeva di sapere è falso, la promessa non vale più.', 'Yes, and by a lot. But if what we thought we knew is false, the promise no longer holds.']),
);

const ruleRow = (c, rule) => hw.alarmFacts(c.params).rows.find((r) => r.rule === rule);
const days = (c, share) => (Math.round(100 * share) === 1 ? ['1 giorno su 100', '1 day out of 100'] : [`${ofHundred(c, share)} giorni su 100`, `${ofHundred(c, share)} days out of 100`]);
const alarmChart = guide(
  ['Quando deve suonare un allarme?', 'When should an alarm go off?'],
  look(
    ['Quanti indirizzi hanno bussato, giorno per giorno. Ogni linea tratteggiata è una regola: sopra la linea, l\'allarme suona.', 'How many addresses knocked, day by day. Each dashed line is a rule: above the line, the alarm goes off.'],
    { x: ['due anni, giorno per giorno', 'two years, day by day'], y: ['indirizzi al giorno', 'addresses per day'] },
  ),
  light('series:2', (c) => {
    const t = ruleRow(c, 'markov').threshold;
    const times = c.F.num(t / hw.alarmFacts(c.params).mean, 0);
    return [`Markov conosce solo la media, e per non sbagliare mette la soglia a ${c.F.int(t)}: ${times} volte la media. Non suona quasi mai.`, `Markov knows only the average, and to be safe puts the threshold at ${c.F.int(t)}: ${times} times the average. It almost never goes off.`];
  }),
  light('series:8', (c) => {
    const [it, en] = days(c, c.params.alpha);
    return [`Questa regola guarda i giorni passati, e sceglie la soglia superata solo in ${it}: ${c.F.int(ruleRow(c, 'quantile').threshold)}.`, `This rule looks at the past days, and picks the threshold passed on only ${en}: ${c.F.int(ruleRow(c, 'quantile').threshold)}.`];
  }),
  move('alpha', (p) => p.alpha <= 0.01, (c) => [`Chiedete meno falsi allarmi: al più ${days(c, 0.01)[0]}.`, `Ask for fewer false alarms: at most ${days(c, 0.01)[1]}.`], {
    after: ['Tutte le soglie salgono: meno falsi allarmi, ma è più facile che un attacco passi inosservato.', 'All the thresholds go up: fewer false alarms, but an attack goes unnoticed more easily.'],
  }),
  so(['Dipende da quanto ci si fida che domani somigli a ieri. Chi non si fida di niente mette una soglia sicura, ma quasi inutile.', 'It depends on how much we trust tomorrow to look like yesterday. Trusting nothing gives a threshold that is safe, but almost useless.']),
);

// ---------------------------------------------------------------------------

/** The guides by the name of their chart: 'section/figure', as in view.js. */
const GUIDES = Object.freeze({
  'bridge/paths': bridgePaths,
  'bridge/distance': bridgeDistance,
  'gbm/fan': gbmFan,
  'gbm/law': gbmLaw,
  'ou/fan': ouFan,
  'ou/law': ouLaw,
  'compare/variance': compareVariance,
  'compare/memory': compareMemory,
  'tryPair/pair': pairChart,
  'tryPair/noise': pairNoise,
  'tryPair/left': pairLeft,
  'error/errors': errorChart,
  'tryEuler/euler': eulerChart,
  'recognize/null': nullChart,
  'recognize/power': powerChart,
  'tryGuess/quiz': quizChart,
  'real/series': seriesChart,
  'real/residuals': residualsChart,
  'tryLimit/map-difference': mapDifference,
  'tryLimit/map-probability': mapProbability,
  'tryLimit/distances': distancesChart,
  'tryMasses/masses': massesChart,
  'tryMasses/survival': areaChart((c) => hw.massFacts(c.params), ['Perché quel limite non si può superare?', 'Why can that limit never be broken?']),
  'continuous/density': densityChart,
  'continuous/survival': areaChart((c) => hw.densityFacts(c.params), ['Perché la garanzia vale per ogni curva?', 'Why does the guarantee hold for every curve?']),
  'continuous/tails-markov': tailsChart('markov'),
  'continuous/tails-chebyshev': tailsChart('chebyshev'),
  'tighter/bounds': boundsChart,
  'alarm/alarm': alarmChart,
});

return { GUIDES };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw10/texts.js
// I testi dell'Homework #10 in italiano e in inglese, per la pagina del sito
// e per il programma scaricabile: le due versioni dicono le stesse cose con
// le stesse parole. Ogni numero arriva dagli argomenti (i calcoli) o dalle
// funzioni della libreria: nessuna frase contiene un risultato scritto a
// mano. Le sezioni di sole parole sono liste di blocchi (view.js, sezione 4):
// una stringa e' un paragrafo, { bold } un enunciato, { formulas } righe di
// formule.
const hw = Homework10;
const { pParts } = view$;

/** The assignment as the professor wrote it, in English. */
const ORIGINAL = Object.freeze([
  'Modify the previous simulation to generate (1) Geometric Brownian Motion and (2) Mean-Reverting (Ornstein-Uhlenbeck) processes, and compare their trajectories.',
  'Show that the Poisson distribution is the limiting distribution of the Multinomial distribution as n to infinity, while keeping lambda fixed.',
  "Prove Markov's and Chebyshev's inequalities, optionally extending the argument to continuous distributions.",
]);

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
  // significant digits, for numbers whose size is not known in advance (errors, distances, variances)
  const sig = (v, digits = 4) => {
    if (missing(v)) return na;
    if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e9 || a < 1e-4) {
      const { m, e } = pParts(1, Math.log10(a), digits - 1);
      return `${v < 0 ? '-' : ''}${local(m.toFixed(digits - 1))} ${times} 10^${e}`;
    }
    return num(v, Math.min(12, Math.max(0, digits - 1 - Math.floor(Math.log10(a)))));
  };
  const plain = (v) => (missing(v) ? na : local(String(Number(v.toPrecision(12)))));
  const pct = (v, digits = 1) => (missing(v) ? na : `${num(100 * v, digits)}%`);
  return {
    decimal,
    na,
    times,
    num,
    sig,
    plain,
    pct,
    int: (v) => num(v, 0),
    num3: (v) => num(v, 3),
    sig3: (v) => sig(v, 3),
    pct1: (v) => pct(v, 1),
    // a percentage without digits after the decimal point that say nothing: 5%, 0.1%
    pctPlain: (v) => `${plain(100 * v)}%`,
    // a number with its sign: +40, -20
    signed: (v, show = plain) => `${v > 0 ? '+' : ''}${show(v)}`,
    // a p-value: four decimals down to 0.001, then a power of ten, also below 10^-300 where p itself is 0
    p: (p, log10p = Math.log10(p)) => {
      if (missing(p) && missing(log10p)) return na;
      if (p >= 0.001) return local(p.toFixed(4));
      const { m, e } = pParts(p, log10p);
      return `${local(m.toFixed(2))} ${times} 10^${e}`;
    },
  };
}

/** A date for the axis of a chart: "Jul 2025" on the first of a month, otherwise "17 Jul 25". */
const shortDate = (months) => (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const month = months[m - 1].slice(0, 3);
  return d === 1 ? `${month} ${y}` : `${d} ${month} ${iso.slice(2, 4)}`;
};

// ---------------------------------------------------------------------------
// I numeri che le parole citano, calcolati una volta
// ---------------------------------------------------------------------------

/** A value computed the first time it is asked for. */
const once = (make) => {
  let value;
  return () => (value === undefined ? (value = make()) : value);
};

/** The mean and the variance of the daily scans, for the remark of 2.5 on counts that come in bursts. */
const scansSummary = once(() => hw.summary(Array.from(hw.SERIES.scans)));
/** The alarm rules of 3.6 as the page opens them, and their alarms in the days that follow the learnt ones. */
const openingAlarm = once(() => hw.alarmFacts(hw.ALARM_DEFAULT));
const laterAlarms = (rule) => openingAlarm().rows.find((r) => r.rule === rule).later;
/** The range where the share of rejections of r repetitions falls 95 times in 100, when the test is right. */
const usualShare = (r) => {
  const half = hw.normalQuantile(0.975) * Math.sqrt((hw.SIGNIFICANCE * (1 - hw.SIGNIFICANCE)) / r);
  return [hw.SIGNIFICANCE - half, hw.SIGNIFICANCE + half];
};
/** How long a path must be observed before a growth of `growth` is two standard errors away from zero. */
const yearsFor = (growth, sigma) => (2 * sigma / growth) ** 2;

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const MONTHS_IT = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/** A date of the series in words: 9 dicembre 2026. */
const dateIt = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_IT[m - 1]} ${y}`;
};
const IT = { ...formatters(',', '.', 'n/d', '×'), when: shortDate(MONTHS_IT) };
/** A percentage after an article or a preposition, as it is read aloud: il 5%, lo 0,5%, l'8%, nell'11%. */
const theIt = (word, shown) => {
  const stem = { il: 'l', nel: 'nell', al: 'all', del: 'dell' }[word];
  if (/^0/.test(shown)) return `${stem}o ${shown}`;
  return /^(8|11(?!\d)|1(?![\d.]))/.test(shown) ? `${stem}'${shown}` : `${word} ${shown}`;
};
const verdictIt = (p) => (p < hw.SIGNIFICANCE ? 'ipotesi rifiutata' : 'ipotesi non rifiutata');
/** What to say when a test rejects a hypothesis that is true by construction. */
const unluckyIt = (p) => (p < hw.SIGNIFICANCE ? ` Qui il test rifiuta un'ipotesi vera per costruzione: al livello ${theIt('del', IT.pctPlain(hw.SIGNIFICANCE))} capita una volta su ${IT.int(1 / hw.SIGNIFICANCE)}, e la 1.4 conta se capita davvero così di rado.` : '');
const timesIt = (bound, exact) => (exact > 0 ? `${IT.num(bound / exact, 1)} volte la probabilità vera` : 'ma la probabilità vera è zero');

const it = {
  fmt: IT,
  original: ORIGINAL,
  ui: {
    index: 'Indice',
    indexTitle: `Indice dell'homework`,
    close: 'Chiudi',
    backToTop: 'Torna su',
    computing: 'Calcolo in corso...',
    language: 'Lingua',
    error: (message) => `Il calcolo non è riuscito: ${message}`,
  },
  axes: { time: 't' },
  sections: {
    assignment: '0. La consegna',
    processes: '1. Moto browniano geometrico e Ornstein-Uhlenbeck',
    bridge: '1.1 Dalla simulazione precedente al moto browniano',
    gbm: '1.2 Il moto browniano geometrico',
    ou: '1.3 Il processo di Ornstein-Uhlenbeck',
    compare: '1.4 Le traiettorie a confronto',
    tryPair: 'Prova: lo stesso rumore, due processi',
    error: '1.5 Quanto è precisa la simulazione a passi',
    tryEuler: 'Prova: il passo di Eulero',
    recognize: '1.6 Quale dei due? Riconoscerli da una traiettoria',
    tryGuess: 'Prova: indovinate il processo',
    real: '1.7 Due serie vere: scansioni SSH e prezzo di Ethereum',
    limit: '2. Dalla multinomiale alla Poisson',
    statement: '2.1 Il limite, dimostrato',
    transform: '2.2 La stessa cosa con la funzione generatrice',
    distance: '2.3 Quanto è vicina la Poisson',
    tryLimit: 'Prova: la mappa dei due conteggi',
    samples: '2.4 La stessa domanda, fatta ai dati',
    converse: '2.5 Il viceversa, e un esempio di sicurezza',
    inequalities: '3. Le disuguaglianze di Markov e di Chebyshev',
    markov: '3.1 Markov',
    chebyshev: '3.2 Chebyshev',
    equality: '3.3 Quando il limite è raggiunto',
    tryMasses: 'Prova: spostate le masse',
    continuous: `3.4 L'estensione alle leggi continue`,
    tighter: '3.5 Disuguaglianze più strette',
    alarm: '3.6 La soglia di un allarme',
    checks: '4. Verifiche',
    tests: '5. Riepilogo dei test statistici',
    history: '6. Contesto storico',
    conclusion: '7. Conclusioni',
  },
  controls: {
    jumps: (n) => `Salti per unità di tempo: n = ${IT.int(n)}`,
    newPaths: 'Nuove traiettorie',
    newNoise: 'Nuovo rumore',
    paths: 'Traiettorie',
    mu: (v) => `Crescita media μ = ${IT.plain(v)}`,
    sigma: (v) => `Volatilità σ = ${IT.plain(v)}`,
    theta: (v) => `Richiamo θ = ${IT.plain(v)}`,
    diffusion: (v) => `Rumore σ = ${IT.plain(v)}`,
    hundredSigma: (v) => `Rumore σ = ${IT.plain(hw.START * v)}`,
    shock: (v) => `Spinta: ${v === 0 ? 'nessuna' : IT.signed(v)}`,
    start: (v) => `Partenza: ${IT.plain(v)}`,
    level: (v) => `Livello m: ${IT.plain(v)}`,
    shockAt: (v) => `Istante della spinta: ${IT.plain(v)}`,
    process: 'Processo',
    steps: (n, dt) => `Passi: ${IT.int(n)} (Δt = ${IT.plain(dt)})`,
    series: 'Serie',
    model: 'Modello',
    trials: (n) => `Prove: n = ${IT.int(n)}`,
    map: 'La mappa mostra',
    inequality: 'Disuguaglianza',
    law: 'Legge',
    a: (v) => `Soglia a = ${IT.plain(v)}`,
    k: (v) => `Soglia a k = ${IT.plain(v)} deviazioni standard`,
    alpha: 'Falsi allarmi promessi, al più',
    training: 'Soglie imparate su',
  },
  assignment: {
    intro: [
      `La consegna chiede tre cose, e la pagina le prende nello stesso ordine. La parte 1 modifica la simulazione precedente perché generi il moto browniano geometrico e il processo di Ornstein-Uhlenbeck, e ne confronta le traiettorie. La parte 2 mostra che la legge di Poisson è il limite della multinomiale quando n cresce e λ resta fisso. La parte 3 dimostra le disuguaglianze di Markov e di Chebyshev, con l'estensione facoltativa alle leggi continue.`,
      `La simulazione di partenza è quella dell'Homework #9, il processo di Poisson costruito con passi brevi; la passeggiata aleatoria dell'Homework #3 fa da ponte. Il ciclo resta lo stesso, cambia solo l'incremento.`,
      `Quattro sezioni vanno oltre la richiesta: quanto sbaglia la simulazione a passi (1.5), come si riconosce il processo da una sola traiettoria (1.6), che cosa dicono due serie vere (1.7), quali disuguaglianze stringono di più e che soglia danno a un allarme (3.5 e 3.6). I riquadri "Prova" sono da usare: linee, punti e barre si trascinano, i grafici si ingrandiscono (Ctrl + rotella, due dita, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera) e le voci delle legende nascondono le parti del disegno.`,
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Com\'è stato assegnato, in inglese.',
  },
  processes: {
    blocks: [
      `Un processo in tempo continuo è una quantità che cambia a caso mentre il tempo scorre. Quello dell'Homework #9 contava: saliva di 1 a ogni evento. I due di questa parte variano con continuità, e si comportano in modo opposto.`,
      `Il moto browniano geometrico (in breve GBM, dall'inglese) moltiplica: a ogni istante cresce o cala di una percentuale casuale, come un prezzo. Il processo di Ornstein-Uhlenbeck (OU) ritorna: più si allontana da un livello, più forte è la spinta che lo riporta indietro, come il carico di un server attorno al suo valore normale.`,
    ],
  },
  bridge: {
    intro: [
      `La simulazione dell'Homework #9 costruiva il processo di Poisson su una griglia di passi di durata Δt: a ogni passo il conteggio aumentava di 1 con probabilità λΔt, e altrimenti restava com'era. È un ciclo: il valore nuovo è il valore vecchio più un incremento casuale. Anche la passeggiata dell'Homework #3 è quel ciclo, con incrementi +1 e -1. Modificare la simulazione vuol dire tenere il ciclo e cambiare una riga sola.`,
    ],
    loop: `il ciclo:                     x_(i+1) = x_i + Δx_i,   t_i = i Δt

Poisson (Homework #9)         Δx = 1 con probabilità λΔt, altrimenti 0
passeggiata (Homework #3)     Δx = +√Δt oppure -√Δt, con probabilità 1/2
moto browniano                Δx = √Δt ε
moto browniano geometrico     Δx = μ x Δt + σ x √Δt ε
Ornstein-Uhlenbeck            Δx = θ (m - x) Δt + σ √Δt ε

ε ~ N(0, 1), un valore nuovo e indipendente a ogni passo`,
    scale: [
      `Perché √Δt e non Δt? In un tempo t ci sono t/Δt passi indipendenti, e le loro varianze si sommano. Un passo di ampiezza √Δt ha varianza Δt, quindi il totale ha varianza t, qualunque sia Δt. Con passi di ampiezza Δt il totale avrebbe varianza t Δt: affinando la griglia il caso sparirebbe. Con passi di ampiezza fissa crescerebbe senza limite.`,
    ],
    definition: 'Definizione. Il moto browniano W parte da W_0 = 0, ha incrementi indipendenti su intervalli disgiunti, W_t - W_s ~ N(0, t - s) per s < t, e traiettorie continue.',
    limit: [
      `La passeggiata con n passi per unità di tempo, divisa per √n, ci arriva quando n cresce. Il suo valore al tempo t somma circa nt segni indipendenti: ha media 0 e varianza t, e per il teorema del limite centrale (Homework #3) tende a N(0, t). Su intervalli disgiunti si sommano segni diversi, quindi gli incrementi sono indipendenti.`,
      `Vale lo stesso per il processo di Poisson di intensità n, tolta la media e diviso per √n: (N_t - nt)/√n ha media 0 e varianza t, e i suoi incrementi sono conteggi indipendenti. Che converga la traiettoria intera, e non solo i valori a un numero finito di istanti, è il teorema di Donsker (1951), qui citato e non dimostrato.`,
    ],
    names: { walk: 'Passeggiata, S_n/√n', poisson: 'Poisson senza la media, diviso √n', brownian: 'Moto browniano' },
    jumps: (n) => `n = ${IT.int(n)}`,
    tip: (name, t, v) => `${name}: t = ${IT.num(t, 3)}, valore ${IT.sig(v, 4)}`,
    pathsTitle: (n) => `Tre costruzioni diverse con n = ${IT.int(n)} salti per unità di tempo`,
    pathsNote: `Il Poisson senza la media scende in linea retta fra un evento e l'altro, e sale a ogni evento. Aumentando n le tre traiettorie diventano dello stesso tipo, anche se restano tre traiettorie diverse.`,
    distanceTitle: `Quanto il valore al tempo 1 è lontano dalla legge normale`,
    distanceNote: `In verticale, su scala logaritmica, la massima distanza fra la funzione di ripartizione esatta e quella normale. Con 100 volte più salti la distanza si divide per 10: scende come 1/√n. Trascinate la linea per cambiare n.`,
    readout: ({ n, count, squares, walk, poisson }) =>
      `n = ${IT.int(n)}. Distanza dalla legge normale al tempo 1: ${IT.sig(walk, 3)} per la passeggiata, ${IT.sig(poisson, 3)} per il Poisson. Somma dei quadrati dei salti: ${IT.plain(squares.walk)} per la passeggiata, ${IT.num(squares.poisson, 3)} per il Poisson (${IT.int(count)} eventi), ${IT.num(squares.brownian, 3)} per il moto browniano.`,
    after: [
      `La somma dei quadrati dei passi resta vicina alla durata anche quando i passi diventano piccolissimi: è la variazione quadratica. Per una funzione derivabile tenderebbe a zero. La regola che se ne ricava, (dW)² = dt, è quella che nella prossima sezione cambia la crescita del processo.`,
    ],
  },
  trajectories: {
    middle: { gbm: 'Mediana', ou: 'Livello m' },
    fanTitle: {
      gbm: (p) => `Traiettorie del GBM da S_0 = ${IT.plain(p.start)}, con μ = ${IT.plain(p.mu)} e σ = ${IT.plain(p.sigma)}`,
      ou: (p) => `Traiettorie dell'OU da x_0 = ${IT.plain(p.start)}, con m = ${IT.plain(p.level)}, θ = ${IT.plain(p.theta)} e σ = ${IT.plain(p.sigma)}`,
    },
    fanNote: {
      gbm: `La fascia contiene il 90% delle traiettorie a ogni istante. Le più alte escono dal grafico: sono poche, ma tirano su la media.`,
      ou: `La fascia contiene il 90% delle traiettorie a ogni istante. Dopo il rientro iniziale smette di allargarsi.`,
    },
    lawTitle: {
      gbm: (R) => `I valori di ${IT.int(R)} traiettorie e la densità lognormale esatta`,
      ou: (R) => `I valori di ${IT.int(R)} traiettorie e la densità normale esatta`,
    },
    lawNote: (T) => `All'apertura i valori sono quelli del tempo ${IT.plain(T)}; "Avvia" li mostra a ogni istante, da subito dopo la partenza.`,
    band: 'Fascia del 90%',
    paths: (n) => `${IT.int(n)} traiettorie`,
    mean: 'Media',
    measured: (R) => `Media di ${IT.int(R)} traiettorie`,
    values: 'Valori simulati',
    density: { gbm: 'Densità lognormale', ou: 'Densità normale' },
    time: (t) => `t = ${IT.num(t, 2)}`,
    inBand: (lo, hi) => `90% fra ${lo} e ${hi}`,
    lawTip: ({ from, to, count, total, time, expected }) => `t = ${IT.num(time, 1)}, fra ${IT.num(from, 1)} e ${IT.num(to, 1)}: ${IT.int(count)} traiettorie (${IT.pct1(count / total)}); la legge esatta ne prevede ${IT.pct1(expected)}`,
    endTitle: (T, R) => `Al tempo ${IT.plain(T)}: la teoria e ${IT.int(R)} traiettorie`,
    cols: { quantity: 'Quantità', theory: 'Teoria', measured: 'Simulazione' },
    rows: { mean: 'Media', median: 'Mediana', sd: 'Deviazione standard', low: 'Quantile 5%', high: 'Quantile 95%', below: 'Sotto il valore di partenza' },
  },
  gbm: {
    intro: [
      `Un prezzo che vale 100 e uno che vale 1 non si muovono degli stessi euro, ma spesso delle stesse percentuali. Il GBM traduce questa idea: in ogni istante la variazione è proporzionale al valore. μ è la crescita media, σ la volatilità, cioè l'ampiezza delle oscillazioni in proporzione al valore.`,
    ],
    theorem: 'Teorema. L\'equazione dS = μ S dt + σ S dW, con S_0 > 0, ha la soluzione S_t = S_0 exp((μ - σ²/2) t + σ W_t). Quindi ln S_t è normale, con media ln S_0 + (μ - σ²/2) t e varianza σ² t: S_t è lognormale, e sempre positivo.',
    proof: `dalla griglia, con t/Δt passi:
  S_(i+1) = S_i (1 + u_i),   u_i = μ Δt + σ √Δt ε_i
  ln S_(i+1) - ln S_i = ln(1 + u_i) = u_i - u_i²/2 + ...
                      = μ Δt + σ √Δt ε_i - (σ²/2) Δt ε_i² + (ordine Δt^(3/2))
  sommando sui passi:   Σ √Δt ε_i = W_t,     Σ Δt ε_i² → t
  ln S_t - ln S_0   →   (μ - σ²/2) t + σ W_t

con la formula di Itô, applicata a ln S:
  d(ln S) = dS/S - (1/2) (dS)²/S²,   (dS)² = σ² S² dt
          = (μ - σ²/2) dt + σ dW

i momenti, da E[e^(σ W_t)] = e^(σ² t/2):
  media     E S_t = S_0 e^(μt)
  mediana   S_0 e^((μ - σ²/2) t)
  varianza  S_0² e^(2μt) (e^(σ² t) - 1)`,
    proofNotes: [
      `Il passaggio che conta è u²/2. In una funzione derivabile i quadrati degli incrementi spariscono; qui u² contiene σ² Δt ε², che è dello stesso ordine di Δt, ed ε² vale 1 in media. Per la legge dei grandi numeri quei termini sommano a σ² t: la crescita della traiettoria tipica è μ - σ²/2, non μ. Il resto invece sparisce, perché t/Δt termini di ordine Δt^(3/2) sommano a un ordine √Δt.`,
      `Dalla soluzione segue il modo di simularlo: S(t + Δt) = S(t) exp((μ - σ²/2) Δt + σ √Δt ε). Questo passo è esatto, qualunque sia Δt, ed è quello usato qui. Quanto sbaglia invece il ciclo della 1.1 lo misura la 1.5.`,
    ],
    readout: (p, f) =>
      `Al tempo ${IT.plain(f.T)}, su ${IT.int(f.R)} traiettorie: media ${IT.num(f.end.mean, 1)} (esatta ${IT.num(hw.GBM.mean(f.T, p), 1)}), mediana ${IT.num(f.end.median, 1)} (esatta ${IT.num(hw.GBM.median(f.T, p), 1)}). Contro la lognormale esatta il test di Kolmogorov-Smirnov dà D = ${IT.num(f.ks.D, 4)}, p = ${IT.p(f.ks.p, f.ks.log10p)}: ${verdictIt(f.ks.p)}.${unluckyIt(f.ks.p)}`,
    after: (p) => {
      const g = hw.growthRate(p);
      const below = hw.belowStart('gbm', hw.HORIZON, p);
      const numbers = `Con questi valori μ - σ²/2 = ${IT.plain(Number(g.toFixed(6)))}`;
      let words = `${numbers}: la media e la mediana crescono tutte e due, ma la media più in fretta.`;
      if (g < 0 && p.mu > 0) words = `${numbers}, negativo, mentre μ è positivo: la media cresce e la traiettoria tipica scende. Le due cose stanno insieme perché poche traiettorie molto alte bastano a tirare su la media.`;
      else if (g < 0) words = `${numbers}: la traiettoria tipica scende, e più in fretta della media.`;
      else if (g === 0) words = `${numbers}: la mediana resta ferma al valore di partenza.`;
      return [`${words} Al tempo ${IT.plain(hw.HORIZON)} la probabilità di trovarsi sotto il valore di partenza è ${theIt('del', IT.pct1(below))}.`];
    },
  },
  ou: {
    intro: [
      `Qui gli scarti non si accumulano: più X è lontano dal livello m, più forte è il richiamo. θ è la forza del richiamo, σ l'ampiezza del rumore. Il modello è nato nel 1930 per la velocità di una particella in un fluido; oggi descrive tassi di interesse, latenze, carichi, qualunque misura che oscilla attorno al suo valore normale.`,
    ],
    theorem: 'Teorema. L\'equazione dX = θ (m - X) dt + σ dW, con θ > 0, ha la soluzione X_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s. X_t è normale, con media m + (x_0 - m) e^(-θt) e varianza σ² (1 - e^(-2θt))/(2θ); per t → ∞ la sua legge tende a N(m, σ²/(2θ)).',
    proof: `il fattore integrante, Y_t = e^(θt) (X_t - m):
  dY = θ e^(θt) (X - m) dt + e^(θt) dX
     = θ e^(θt) (X - m) dt + θ e^(θt) (m - X) dt + σ e^(θt) dW
     = σ e^(θt) dW
  Y_t = Y_0 + σ ∫_0^t e^(θs) dW_s,   poi si divide per e^(θt)

la legge: l'integrale è il limite di somme di valori normali indipendenti
  Σ e^(-θ(t - s_i)) (W_(i+1) - W_i),   ciascuno con varianza e^(-2θ(t - s_i)) Δs
  Var X_t = σ² ∫_0^t e^(-2θ(t-s)) ds = σ² (1 - e^(-2θt)) / (2θ)
  Cov(X_s, X_t) = e^(-θ(t-s)) Var X_s      per s ≤ t

il passo esatto, con a = e^(-θ Δt):
  X(t + Δt) = m + a (X(t) - m) + √(σ² (1 - a²) / (2θ)) ε`,
    proofNotes: [
      `In dY non compare nessuna correzione come quella della 1.2: e^(θt) non è casuale, quindi non c'è un prodotto fra due incrementi casuali. I due termini con θ si cancellano, e resta il solo rumore.`,
      `La varianza si ferma perché due forze si equilibrano: il rumore aggiunge σ² per unità di tempo, il richiamo toglie 2θ volte la varianza. Il punto di equilibrio è σ²/(2θ). Uno scarto, grande o piccolo, si dimezza sempre nello stesso tempo, ln 2/θ.`,
    ],
    readout: (p, f) =>
      `Al tempo ${IT.plain(f.T)}, su ${IT.int(f.R)} traiettorie: media ${IT.num(f.end.mean, 2)} (esatta ${IT.num(hw.OU.mean(f.T, p), 2)}), deviazione standard ${IT.num(f.end.sd, 2)} (esatta ${IT.num(Math.sqrt(hw.OU.variance(f.T, p)), 2)}). Contro la normale esatta il test di Kolmogorov-Smirnov dà D = ${IT.num(f.ks.D, 4)}, p = ${IT.p(f.ks.p, f.ks.log10p)}: ${verdictIt(f.ks.p)}.${unluckyIt(f.ks.p)}`,
    after: (p) => [
      `Con θ = ${IT.plain(p.theta)} uno scarto si dimezza in ${IT.sig(hw.halfLife(p.theta), 3)} unità di tempo, e la deviazione standard si assesta a σ/√(2θ) = ${IT.sig(hw.stationarySd(p), 3)}.`,
      `Su una griglia il processo è un'autoregressione di ordine 1: il nuovo scarto è una frazione a = e^(-θΔt) del vecchio, più un rumore indipendente. La 1.6 usa questa forma per stimare i parametri.`,
    ],
  },
  compare: {
    names: { gbm: 'Browniano geometrico', ou: 'Ornstein-Uhlenbeck' },
    intro: [
      `Le differenze vengono quasi tutte da due termini dell'equazione, il rumore e il richiamo. Nel GBM il rumore è proporzionale al valore e nessuno corregge gli scarti; nell'OU il rumore è costante e ogni scarto viene riassorbito.`,
    ],
    cols: ['Che cosa', 'Browniano geometrico', 'Ornstein-Uhlenbeck'],
    rows: [
      ['Rumore', 'moltiplicativo, σ S dW: cresce con il valore', 'additivo, σ dW: sempre uguale'],
      ['Valori possibili', 'solo positivi', 'anche negativi'],
      ['Legge al tempo t', 'lognormale, con una coda lunga a destra', 'normale, simmetrica'],
      ['Media', 'S_0 e^(μt), esponenziale', 'm + (x_0 - m) e^(-θt), tende a m'],
      ['Traiettoria tipica', 'cresce o cala al tasso μ - σ²/2', 'oscilla attorno a m'],
      ['Varianza', 'S_0² e^(2μt) (e^(σ²t) - 1), senza limite se 2μ + σ² > 0', 'σ² (1 - e^(-2θt))/(2θ), si ferma a σ²/(2θ)'],
      ['Legge stazionaria', 'nessuna', 'N(m, σ²/(2θ))'],
      ['Effetto di una spinta', 'resta per sempre, nella stessa proporzione', 'svanisce come e^(-θt)'],
      ['Correlazione fra s e t', '√(s/t) per ln S: lenta', 'circa e^(-θ(t-s)): veloce'],
      ['Che cosa si stima male', 'la crescita μ', 'il richiamo θ'],
      ['Che cos\'è un\'anomalia', 'una variazione troppo grande', 'un livello troppo lontano da m'],
    ],
    reading: [`I due grafici misurano le righe che contano di più, varianza e memoria, sulle traiettorie della 1.2 e della 1.3 con i parametri scelti lì.`],
    plain: 'Browniano senza moltiplicazione, (σ S_0)² t',
    dots: 'Misurato sulle traiettorie',
    varianceTitle: 'La varianza fra le traiettorie al passare del tempo',
    varianceNote: `Scala logaritmica. All'inizio le due curve salgono insieme, perché il rumore è simile; poi una prosegue e l'altra si ferma.`,
    memoryTitle: 'La memoria: correlazione fra il valore al tempo 2 e quelli successivi',
    memoryNote: 'Per il GBM la correlazione è quella dei logaritmi.',
    lag: (v) => `Dopo ${IT.num(v, 1)}`,
    readout: ({ gbm, ou }) => {
      const last = gbm.memory.exact.length - 1;
      return `Al tempo ${IT.plain(gbm.T)} la varianza è ${IT.sig(hw.GBM.variance(gbm.T, gbm.params), 3)} per il GBM (misurata ${IT.sig(gbm.end.variance, 3)}) e ${IT.sig(hw.OU.variance(ou.T, ou.params), 3)} per l'OU (misurata ${IT.sig(ou.end.variance, 3)}). Fra i valori ai tempi ${IT.plain(gbm.T - gbm.memory.lags[last])} e ${IT.plain(gbm.T)} la correlazione è ${IT.num(gbm.memory.exact[last], 3)} per il GBM, ${IT.num(ou.memory.exact[last], 3)} per l'OU.`;
    },
    calibration: (c) => {
      const { repetitions, paths } = hw.CALIBRATION;
      const [lo, hi] = usualShare(repetitions);
      return [`La simulazione è giusta? Un solo p-value non basta a dirlo: se l'ipotesi è vera può uscire qualunque valore fra 0 e 1, e 1 volta su ${IT.int(1 / hw.SIGNIFICANCE)} esce sotto ${IT.plain(hw.SIGNIFICANCE)}. Conviene contare. Rifacendo ${IT.int(repetitions)} volte la simulazione con ${IT.int(paths)} traiettorie, e ogni volta il test, i rifiuti sono ${theIt('il', IT.pct1(c.gbm.share))} per il GBM e ${theIt('il', IT.pct1(c.ou.share))} per l'OU. La quota promessa è ${theIt('il', IT.pctPlain(hw.SIGNIFICANCE))}, e con ${IT.int(repetitions)} ripetizioni sono normali i valori fra ${theIt('il', IT.pct1(lo))} e ${theIt('il', IT.pct1(hi))}.`];
    },
  },
  tryPair: {
    intro: [
      `I due processi partono dallo stesso valore e ricevono lo stesso rumore, passo per passo: ogni differenza viene dalle equazioni. Trascinate le linee orizzontali per cambiare la partenza e il livello m. Il cursore "Spinta" dà a tutti e due lo stesso scossone nell'istante che scegliete, e le linee tratteggiate mostrano che cosa sarebbe successo senza.`,
    ],
    title: 'Lo stesso rumore nei due processi',
    calm: 'Senza la spinta',
    level: 'Livello m',
    handles: { start: (v) => `partenza ${IT.plain(v)}`, level: (v) => `m = ${IT.plain(v)}`, shock: (v) => `spinta ${IT.signed(v)}` },
    note: `Il rumore dell'OU è σ per la partenza, così all'inizio i due si muovono con la stessa ampiezza.`,
    lines: 'Le stesse linee, con i cursori',
    readout: ({ push, at, end, calm, left }) => {
      if (push === 0) return `Alla fine: GBM ${IT.num(end.gbm, 1)}, OU ${IT.num(end.ou, 1)}. Date una spinta per vedere chi la dimentica.`;
      return `Spinta di ${IT.signed(push)} al tempo ${IT.plain(at)}. Alla fine il GBM vale ${IT.num(end.gbm, 1)} invece di ${IT.num(calm.gbm, 1)}: in proporzione resta ${theIt('il', IT.pct(left.gbm, 0))} dell'effetto. L'OU vale ${IT.num(end.ou, 1)} invece di ${IT.num(calm.ou, 1)}: ne resta ${theIt('il', IT.pct1(left.ou))}.`;
    },
    noiseTitle: 'Il rumore comune ai due processi',
    noiseName: 'W_t',
    leftTitle: 'Quanto resta di una spinta dopo un certo tempo',
    later: (t) => `Dopo ${IT.num(t, 2)}`,
    after: [
      `Nel GBM una spinta moltiplica tutto il futuro per lo stesso fattore: la distanza in percentuale fra le due linee non cambia più. Nell'OU la distanza si riduce a e^(-θt) e la storia viene dimenticata. Per questo un allarme a soglia fissa ha senso per una misura che ritorna al suo livello, e non per una che vaga.`,
    ],
  },
  error: {
    intro: [
      `I passi usati nella 1.2 e nella 1.3 sono esatti perché le due equazioni si sanno risolvere. Per quasi tutte le altre resta solo il ciclo della 1.1, il metodo di Eulero-Maruyama, che tiene fermi i coefficienti per la durata di un passo. Qui, dove la soluzione esatta è nota, si può misurare quanto sbaglia.`,
    ],
    schemes: `dx = a(x) dt + b(x) dW

Eulero-Maruyama:   x_(i+1) = x_i + a(x_i) Δt + b(x_i) ΔW_i
Milstein:          lo stesso, più  (1/2) b(x_i) b'(x_i) (ΔW_i² - Δt)

GBM:   a = μ x,         b = σ x,    b b' = σ² x
OU:    a = θ (m - x),   b = σ,      b b' = 0:  i due metodi coincidono`,
    definition: [
      `L'errore forte confronta le traiettorie: la soluzione esatta X_T e quella a passi Y_n usano lo stesso moto browniano, e si misura e(n) = √(E (X_T - Y_n)²). Il metodo ha ordine p se e(n) scende come Δt^p: raddoppiando i passi l'errore si divide per 2^p.`,
    ],
    orders: `Eulero sul GBM con S_0 = 1, T = 1, Δt = 1/n: ogni passo moltiplica per un fattore
indipendente dagli altri, quindi le medie sono potenze e l'errore è esatto:
  E S²  = e^(2μ + σ²)
  E S Y = (e^(μΔt) (1 + μΔt + σ²Δt))^n
  E Y²  = ((1 + μΔt)² + σ²Δt)^n
  e(n)² = E S² - 2 E S Y + E Y²`,
    proof: [
      `Da dove viene l'ordine. Durante un passo il coefficiente b(x) cambia, ed Eulero lo ignora: l'errore principale di un passo è b b' (ΔW² - Δt)/2, che ha media 0 e deviazione standard proporzionale a Δt. Gli errori dei passi sono incorrelati, quindi si sommano le varianze: n passi danno n Δt² = T Δt, e la radice è √Δt. L'ordine è 1/2.`,
      `Milstein aggiunge proprio quel termine: ciò che resta è di ordine Δt^(3/2) per passo, e la somma dà ordine 1. Nell'OU il rumore non dipende da x, b' = 0, il termine non c'è: Eulero ha già ordine 1.`,
    ],
    names: { euler: 'Eulero sul GBM', milstein: 'Milstein sul GBM', ou: `Eulero sull'OU` },
    title: (p) => `L'errore al tempo 1 al crescere dei passi: σ = ${IT.plain(p.sigma)} per il GBM, θ = ${IT.plain(p.theta)} per l'OU`,
    dots: 'Misurato sulle traiettorie simulate',
    steps: (n) => `${IT.int(n)} passi`,
    note: 'Assi logaritmici: pendenza -1/2 vuol dire ordine 1/2, pendenza -1 ordine 1. Le linee sono le formule esatte, i punti le simulazioni.',
    tableTitle: 'Errore esatto e misurato, passi per passi',
    cols: { steps: 'Passi', euler: 'Eulero, GBM', milstein: 'Milstein, GBM', ou: 'Eulero, OU', measured: 'misurato' },
    readout: ({ euler, milstein, ou, R }) => {
      const [from, to] = hw.STRONG_STEPS.slice(-2);
      return `Passando da ${IT.int(from)} a ${IT.int(to)} passi l'errore si divide per ${IT.num(euler, 3)} con Eulero sul GBM (√2 = ${IT.num(Math.SQRT2, 3)}), per ${IT.num(milstein, 3)} con Milstein e per ${IT.num(ou, 3)} con Eulero sull'OU.${R ? ` I punti vengono da ${IT.int(R)} traiettorie.` : ''}`;
    },
    after: [
      `Se interessa solo la legge del valore finale, e non la singola traiettoria, anche Eulero sul GBM ha ordine 1: gli errori casuali si compensano in media (è l'errore debole). In pratica: il passo esatto quando esiste; altrimenti Milstein, oppure Eulero con passi molto più corti.`,
    ],
  },
  tryEuler: {
    intro: [
      `La traiettoria esatta e quella a passi, sullo stesso rumore. Con pochi passi Eulero perde le oscillazioni. Sull'OU può andare peggio: se θΔt > 2 ogni passo corregge lo scarto più del doppio, e la soluzione a passi oscilla sempre di più. Sul GBM può scendere sotto zero, cosa impossibile per quello vero.`,
    ],
    title: {
      ou: (e) => `OU: la soluzione esatta e ${IT.int(e.steps)} passi di Eulero`,
      gbm: (e) => `GBM: la soluzione esatta e ${IT.int(e.steps)} passi di Eulero`,
    },
    exact: 'Soluzione esatta',
    scheme: 'Eulero-Maruyama',
    level: 'Livello m',
    zero: 'Zero',
    readout: (e) => {
      const gap = `Alla fine le due distano ${IT.num(Math.abs(e.gap), 1)}; l'errore tipico, √(E (X_T - Y_n)²), è ${IT.sig(e.expected, 3)}.`;
      if (e.process === 'gbm') return `Δt = ${IT.plain(e.dt)}. ${gap}${e.negative ? ' Questa soluzione a passi è scesa sotto zero.' : ''}`;
      const product = e.theta * e.dt;
      if (!e.stable) return `Δt = ${IT.plain(e.dt)}, θΔt = ${IT.plain(product)}: ${product === 2 ? 'al limite della stabilità' : 'instabile'}, lo scarto non si smorza. ${gap}`;
      return `Δt = ${IT.plain(e.dt)}, θΔt = ${IT.plain(product)}: stabile. La varianza su cui si assesta è ${IT.sig(hw.eulerStationaryVariance(e.params, e.dt), 3)} invece di ${IT.sig(hw.stationarySd(e.params) ** 2, 3)}. ${gap}`;
    },
    after: [
      `La condizione si legge in una riga: a ogni passo lo scarto medio si moltiplica per 1 - θΔt, e si smorza solo se quel fattore sta fra -1 e 1, cioè se θΔt < 2. Anche quando è stabile, la varianza stazionaria è σ²/(2θ - θ²Δt), più grande di quella vera.`,
    ],
  },
  recognize: {
    intro: [
      `Nella pratica il processo non è noto: si vede una traiettoria e bisogna decidere. Se il traffico si è spostato, tornerà indietro da solo? Osservati ogni Δt, i due processi sono casi dello stesso modello, una retta con rumore.`,
    ],
    model: `y_(i+1) = c + b y_i + e_i,   e_i indipendenti, N(0, s²)

GBM, y = ln S:   b = 1,              c = (μ - σ²/2) Δt,   s² = σ² Δt
OU,  y = X:      b = e^(-θΔt) < 1,   c = m (1 - b),       s² = σ² (1 - b²)/(2θ)`,
    estimates: [
      `La retta dei minimi quadrati di y_(i+1) su y_i (Homework #8) stima b e c; da lì si ricavano i parametri. Con errori normali è anche la stima di massima verosimiglianza, dato il primo valore.`,
    ],
    estimators: `GBM:  σ² = Var(Δy)/Δt,    crescita μ - σ²/2 = (y_n - y_0)/T
      errore standard:  σ/√T per la crescita,  σ/√(2n) per σ
OU:   θ = -ln(b)/Δt,       m = c/(1 - b),   σ² = s² 2θ/(1 - b²)
      b stimato è in media più basso del vero di circa (1 + 3b)/n`,
    errors: [
      `La crescita del GBM si stima male. Il suo errore standard, σ/√T, dipende dalla durata T e non da quante volte si guarda: la stima è la pendenza fra il primo e l'ultimo punto, e i punti in mezzo non aggiungono niente. Con σ = ${IT.plain(hw.GBM_DEFAULT.sigma)} all'anno servono ${IT.int(yearsFor(hw.GBM_DEFAULT.mu, hw.GBM_DEFAULT.sigma))} anni perché una crescita ${theIt('del', IT.pctPlain(hw.GBM_DEFAULT.mu))} disti due errori standard da zero.`,
      `Nell'OU è il richiamo a essere difficile. b è stimato in difetto, quindi il richiamo sembra più forte di quello vero, e anche una traiettoria che non ritorna ne mostra uno. Serve un test.`,
    ],
    test: 'Test di Dickey e Fuller. Ipotesi nulla: b = 1, nessun ritorno (GBM). Alternativa: b < 1, ritorno a un livello (OU). La statistica è la t della pendenza nella regressione di y_(i+1) - y_i su y_i, e si rifiuta quando è molto negativa.',
    testNotes: [
      `Sembra un test t qualunque, ma non lo è. Se b = 1 la variabile y_i è una passeggiata aleatoria: la sua varianza cresce con i, il teorema del limite centrale non si applica e t non segue la legge di Student, ma una legge spostata a sinistra. La si trova per simulazione, e la pagina la rifà qui.`,
    ],
    nullTitle: (R, n) => `La statistica t su ${IT.int(R)} traiettorie di ${IT.int(n)} passi che non ritornano`,
    simulated: 'Simulazioni sotto l\'ipotesi nulla',
    normal: 'Legge normale, quella sbagliata',
    critical: (v) => `Soglia al 5%: ${IT.num(v, 2)}`,
    nullTip: ({ from, to, count, total, expected }) => `t fra ${IT.num(from, 2)} e ${IT.num(to, 2)}: ${IT.int(count)} traiettorie (${IT.pct1(count / total)}); la legge normale ne prevedrebbe ${IT.pct1(expected)}`,
    nullReadout: ({ mean, critical, wrong, right }) => `In media t vale ${IT.num(mean, 2)}. Con la soglia della legge normale, ${IT.num(hw.normalQuantile(hw.SIGNIFICANCE), 2)}, si vedrebbe un ritorno che non c'è ${theIt('nel', IT.pct1(wrong))} dei casi; con quella giusta, ${IT.num(critical, 2)}, ${theIt('nel', IT.pct1(right))}.`,
    powerIntro: [
      `Quanto spesso il test si accorge del richiamo quando c'è? Dipende da quante volte la serie ha avuto il tempo di tornare, cioè dalla durata dell'osservazione in unità di 1/θ.`,
    ],
    points: (n) => `${IT.int(n)} osservazioni`,
    powerTitle: (R) => `Quota di OU riconosciuti dal test (${IT.int(R)} serie per punto)`,
    powerTable: 'La potenza del test',
    level: 'Livello 5%',
    length: (v) => `Durata ${IT.plain(v)}/θ`,
    lengthCol: 'Durata, in unità di 1/θ',
    after: [
      `Le due curve quasi coincidono: ${IT.int(hw.POWER_POINTS[0])} osservazioni valgono quanto ${IT.int(hw.POWER_POINTS[1])} sulla stessa durata. E "non rifiutata" non vuol dire "è un GBM": può voler dire che la serie è troppo corta per vedere un ritorno.`,
    ],
  },
  tryGuess: {
    intro: [
      `Un GBM (il suo logaritmo) o un OU? Metà e metà, estratti a caso, con lo stesso rumore. Guardate la traiettoria e scegliete; poi confrontate la vostra risposta con quella del test. Più la durata è lunga rispetto a 1/θ, più il ritorno si vede.`,
    ],
    levels: { easy: `Facile, durata ${hw.QUIZ_LEVELS.easy}/θ`, medium: `Media, ${hw.QUIZ_LEVELS.medium}/θ`, hard: `Difficile, ${hw.QUIZ_LEVELS.hard}/θ` },
    levelLabel: 'Difficoltà',
    title: (round) => `Traiettoria ${IT.int(round)}: quale processo l'ha generata?`,
    path: 'La traiettoria da riconoscere',
    step: (i) => `Passo ${IT.int(i)}`,
    value: 'valore',
    question: 'È un',
    next: `Un'altra traiettoria`,
    ask: (p) => (p.played ? `Punteggio: voi ${IT.int(p.hits)} su ${IT.int(p.played)}, il test ${IT.int(p.testHits)} su ${IT.int(p.played)}.` : 'Scegliete: il processo e la risposta del test compaiono qui.'),
    answer: ({ truth, theta, t, critical, test, guess, score }) => {
      const truthName = truth === 'ou' ? `un Ornstein-Uhlenbeck con θ = ${IT.plain(theta)}` : 'un moto browniano geometrico';
      return `${guess === truth ? 'Giusto' : 'Sbagliato'}: era ${truthName}. Il test: t = ${IT.num(t, 2)}, ${t < critical ? 'sotto' : 'sopra'} la soglia ${IT.num(critical, 2)}, quindi dice ${test === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}${test === truth ? '' : ', e sbaglia'}. Punteggio: voi ${IT.int(score.hits)} su ${IT.int(score.played)}, il test ${IT.int(score.testHits)} su ${IT.int(score.played)}.`;
    },
    after: [
      `Il test vede un ritorno inesistente in 1 GBM su ${IT.int(1 / hw.SIGNIFICANCE)}, e riconosce un OU con la potenza della tabella qui sopra: con le traiettorie difficili va poco meglio di una moneta. L'occhio si inganna facilmente: anche una passeggiata senza richiamo sembra tornare sui suoi passi.`,
    ],
  },
  real: {
    names: { scans: 'Scansioni SSH', ether: 'Prezzo di Ethereum' },
    intro: [
      `Due serie giornaliere di ${IT.int(hw.SERIES_DAYS)} giorni, dal ${dateIt(hw.seriesDate(0))} al ${dateIt(hw.seriesDate(hw.SERIES_DAYS - 1))}. La prima conta gli indirizzi IP diversi che ogni giorno hanno provato la porta 22 (SSH) dei sensori di DShield: il rumore di fondo di Internet. La seconda è il prezzo in dollari di Ethereum, la rete delle chiavi dell'Homework #1. Di tutte e due si studiano i logaritmi, con il giorno come unità di tempo.`,
    ],
    sources: [
      { text: 'Scansioni: SANS Internet Storm Center, DShield, porta 22, campo "sources". Licenza CC BY-NC-SA 4.0.', label: 'isc.sans.edu', href: 'https://isc.sans.edu/data/port/22' },
      { text: 'Prezzo: Coin Metrics, Community Data, metrica PriceUSD. Licenza CC BY-NC 4.0.', label: 'github.com/coinmetrics', href: 'https://github.com/coinmetrics/data' },
    ],
    title: {
      scans: (model) => `Indirizzi al giorno sulla porta 22, e il modello ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}`,
      ether: (model) => `Dollari per un ether, e il modello ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}`,
    },
    band: 'Fascia del 95% del modello',
    line: { ou: 'Livello stimato', gbm: 'Crescita stimata' },
    date: (iso) => dateIt(iso),
    inBand: (lo, hi) => `95% fra ${lo} e ${hi}`,
    residualsTitle: (model) => `I residui del modello ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}, in deviazioni standard`,
    residuals: 'Residui',
    normal: 'Legge normale',
    residualTip: ({ from, to, count, total, expected }) => `Fra ${IT.num(from, 2)} e ${IT.num(to, 2)}: ${IT.int(count)} giorni (${IT.pct1(count / total)}); la legge normale ne prevede ${IT.pct1(expected)}`,
    residualsNote: 'Il residuo è ciò che il modello non prevede del giorno dopo. Se il modello fosse giusto le barre seguirebbero la curva.',
    readout: ({ key, model, inside, days, residuals }) => `${key === 'scans' ? 'Scansioni' : 'Ethereum'}, modello ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}: ${theIt('il', IT.pct1(inside))} dei ${IT.int(days)} giorni sta nella fascia del 95%. Residui oltre 4 deviazioni standard: ${IT.int(residuals.beyond)}, contro ${IT.num(residuals.expectedBeyond, 2)} attesi da una legge normale; curtosi ${IT.num(residuals.kurtosis, 1)} invece di 3.`,
    tableTitle: 'Le due serie sotto i due modelli',
    cols: { quantity: 'Quantità' },
    rows: {
      sd: 'Deviazione standard della variazione giornaliera del logaritmo',
      growth: 'Crescita al giorno (errore standard)',
      b: 'b stimato',
      half: 'Tempo di dimezzamento di uno scarto, giorni',
      corrected: 'Lo stesso, tolta la distorsione di b',
      level: 'Livello stimato',
      t: 'Statistica di Dickey e Fuller',
      p: 'p-value, dalla simulazione',
      insideOu: 'Giorni nella fascia dell\'OU',
      insideGbm: 'Giorni nella fascia del GBM',
      box: 'Variazioni incorrelate? p-value di Ljung e Box',
      squares: 'Quadrati incorrelati? p-value di Ljung e Box',
      kurtosis: 'Curtosi delle variazioni',
    },
    tableNote: 'La fascia del GBM si allarga come √t, quella dell\'OU no: una serie che ritorna resta sempre dentro la prima, e ogni tanto esce dalla seconda.',
    growth: (v, se) => `${IT.num(v, 5)} (${IT.num(se, 5)})`,
    none: 'nessun ritorno',
    after: ({ scans, ether, p }) => [
      `Le scansioni ritornano. t = ${IT.num(scans.t, 2)} è molto sotto la soglia ${IT.num(scans.critical, 2)}${p.scans === null ? '' : ` (p = ${IT.p(p.scans)}, il più piccolo possibile con questa simulazione)`}, e uno scarto si dimezza in ${IT.num(scans.ou.halfLife, 1)} giorni. L'OU è però un'approssimazione: ogni tanto arriva un giorno che una legge normale non prevede, e i residui sono ancora correlati fra loro (p = ${IT.p(scans.residuals.ou.box.p, scans.residuals.ou.box.log10p)}).`,
      `Nel prezzo il ritorno non si vede. t = ${IT.num(ether.t, 2)} non esclude la passeggiata${p.ether === null ? '' : ` (p = ${IT.num(p.ether, 2)})`}. Le variazioni giornaliere non mostrano correlazione (p = ${IT.num(ether.residuals.gbm.box.p, 2)}), come vuole il GBM, ma i loro quadrati sì (p = ${IT.p(ether.residuals.gbm.squares.p, ether.residuals.gbm.squares.log10p)}): i giorni agitati arrivano a gruppi, e una volatilità costante è una semplificazione.`,
      `Due cautele. Non rifiutare il GBM non lo dimostra: con due anni di dati un ritorno molto lento sfuggirebbe al test, come dice la 1.6. E la linea della crescita passa per il primo e per l'ultimo giorno per costruzione, perché la crescita stimata è la loro differenza divisa per il tempo: non è una previsione.`,
    ],
  },
  limit: {
    blocks: [
      `Si fanno n prove indipendenti, e ogni prova può dare uno fra alcuni tipi di evento. I conteggi dei tipi seguono la legge multinomiale. Qui le prove sono tantissime e ogni tipo è raro: il tipo i ha probabilità λ_i/n, così il suo conteggio atteso resta λ_i anche quando n cresce. Quando i tipi sono più d'uno, "tenere fisso λ" vuol dire questo: λ è la lista dei conteggi attesi, λ_1, ..., λ_r.`,
      `Il risultato: al limite i conteggi sono variabili di Poisson, una per tipo, indipendenti fra loro. Con un tipo solo è il limite della binomiale, quello della griglia di lanci dell'Homework #9.`,
      `Una precisazione. Le probabilità devono sommare a 1, quindi c'è anche l'esito "nessuno di questi tipi", con probabilità 1 - Λ/n, dove Λ = λ_1 + ... + λ_r. Il suo conteggio è n meno tutti gli altri: cresce con n, e non tende a nessuna Poisson. Il teorema parla dei tipi rari.`,
    ],
  },
  statement: {
    blocks: [
      { bold: 'Teorema. Siano N_1, ..., N_r i conteggi dei tipi rari in n prove indipendenti, con probabilità λ_1/n, ..., λ_r/n. Per ogni scelta di x_1, ..., x_r, se n → ∞ con i λ_i fissi, P(N_1 = x_1, ..., N_r = x_r) → Π_i e^(-λ_i) λ_i^(x_i)/x_i!. Al limite i conteggi sono Poisson(λ_i), indipendenti.' },
      { formulas: `s = x_1 + ... + x_r,   Λ = λ_1 + ... + λ_r

P_n(x) = n!/(x_1! ... x_r! (n - s)!) · Π_i (λ_i/n)^(x_i) · (1 - Λ/n)^(n - s)

       = Π_i λ_i^(x_i)/x_i!  ·  A  ·  B  ·  C

  A = n!/((n - s)! n^s) = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n)   →  1
  B = (1 - Λ/n)^n                                                  →  e^(-Λ)
  C = (1 - Λ/n)^(-s)                                               →  1

P_n(x)  →  e^(-Λ) Π_i λ_i^(x_i)/x_i!  =  Π_i [ e^(-λ_i) λ_i^(x_i)/x_i! ]` },
      `I tre limiti, uno per uno. A è il prodotto di s - 1 fattori, e s è fisso: il loro numero non cresce con n, ciascuno tende a 1, quindi tende a 1 anche il prodotto. Per B si passa al logaritmo: n ln(1 - Λ/n) = -Λ - Λ²/(2n) - ... → -Λ. C è una potenza fissa di un numero che tende a 1.`,
      `L'ultimo passaggio distribuisce e^(-Λ) = Π_i e^(-λ_i) fra i tipi. La probabilità congiunta diventa un prodotto di fattori, ciascuno con un solo conteggio: è la definizione di indipendenza, e ogni fattore è una probabilità di Poisson.`,
      `La dimostrazione non cambia se le probabilità non sono esattamente λ_i/n, purché n p_i → λ_i. E vale per qualunque insieme di conteggi, non solo per uno alla volta: se le P_n convergono una per una a una P che somma a 1, anche Σ_x |P_n(x) - P(x)| → 0 (lemma di Scheffé). Infatti Σ_x (P(x) - P_n(x)) = 0, quindi la somma dei valori assoluti è il doppio della somma delle sole parti positive (P(x) - P_n(x))^+: ciascuna tende a 0 e non supera mai P(x), che ha somma 1.`,
    ],
  },
  transform: {
    blocks: [
      `La funzione generatrice G(z) = E[z_1^(N_1) ... z_r^(N_r)] contiene tutta la legge: il coefficiente di z_1^(x_1) ... z_r^(x_r) è la probabilità di quei conteggi. Per prove indipendenti è un prodotto, e il limite si legge in una riga.`,
      { formulas: `una prova:   vale z_i se esce il tipo i, 1 se non esce nessuno
             (1 - Λ/n) + Σ_i (λ_i/n) z_i  =  1 + Σ_i λ_i (z_i - 1)/n

n prove:     G_n(z) = (1 + Σ_i λ_i (z_i - 1)/n)^n  →  exp(Σ_i λ_i (z_i - 1))
                    = Π_i e^(λ_i (z_i - 1))

una Poisson: E z^N = Σ_k e^(-λ) (λz)^k/k! = e^(-λ) e^(λz) = e^(λ(z - 1))` },
      `Il limite è il prodotto delle funzioni generatrici di r Poisson: di nuovo Poisson, di nuovo indipendenti. Che dalla convergenza delle funzioni generatrici, per z_i fra 0 e 1, segua quella delle probabilità è il teorema di continuità; la dimostrazione della 2.1 non ne ha bisogno.`,
    ],
  },
  distance: {
    blocks: [
      `Un limite dice dove si arriva, non quanto manca. Per misurarlo serve una distanza fra le due leggi. La variazione totale è la più grande differenza fra le probabilità che le due danno allo stesso evento: TV(P, Q) = max_A |P(A) - Q(A)| = (1/2) Σ_x |P(x) - Q(x)|.`,
      { formulas: `il rapporto dipende solo dal totale s = x_1 + ... + x_r:
  P_n(x)/P(x) = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n) · (1 - Λ/n)^(n - s) · e^Λ

quindi la distanza è quella fra i totali:
  TV = (1/2) Σ_s |P(Bin(n, Λ/n) = s) - P(Poisson(Λ) = s)|

sviluppando il logaritmo del rapporto, per n grande:
  P_n(x)/P(x) - 1 ≈ (s - (s - Λ)²)/(2n)
  TV ≈ E|(N - Λ)² - N|/(4n),   N ~ Poisson(Λ)` },
      `Dato il totale, le due leggi lo dividono fra i tipi allo stesso modo (2.5): per questo la distanza non dipende da quanti sono i tipi, ma solo da Λ. E scende come 1/n.`,
      { bold: 'Teorema (Le Cam, 1960). TV ≤ Λ²/n.' },
      `Dimostrazione, abbinando le due leggi prova per prova. Il totale multinomiale è la somma di n variabili Bernoulli(p), con p = Λ/n. Una Poisson(Λ) è la somma di n Poisson(p) indipendenti. Una Bernoulli(p) e una Poisson(p) distano (1/2)(|1 - p - e^(-p)| + |p - p e^(-p)| + P(Poisson ≥ 2)) = p(1 - e^(-p)) ≤ p², quindi si possono costruire sullo stesso esperimento in modo che siano diverse con probabilità al più p². Le due somme sono diverse solo se lo è almeno una coppia: la probabilità è al più n p² = Λ²/n, e la distanza fra due leggi non supera mai la probabilità che due variabili con quelle leggi siano diverse.`,
      `Barbour e Hall (1984) migliorano la costante con un altro metodo, qui citato e non dimostrato: TV ≤ (1 - e^(-Λ)) Λ/n. Infine la dipendenza: due conteggi multinomiali hanno covarianza -n (λ_i/n)(λ_j/n) = -λ_i λ_j/n, negativa, perché una prova usata da un tipo è persa per gli altri. Al crescere di n svanisce anche lei.`,
    ],
  },
  tryLimit: {
    intro: [
      `Ogni casella è una coppia di conteggi: x eventi del primo tipo e y del secondo. Trascinate il punto per cambiare i due conteggi attesi (λ_1; λ_2), e il cursore per cambiare il numero di prove. La mappa delle differenze mostra quali coppie la multinomiale rende più o meno probabili della Poisson: più il colore è pieno, più grande è la differenza. Con tante prove si svuota.`,
    ],
    maps: { difference: 'Differenza', multinomial: 'Multinomiale', poisson: 'Due Poisson' },
    canvasLabel: 'Mappa delle probabilità dei due conteggi, con il punto dei conteggi attesi da trascinare',
    axes: { x: 'x', y: 'y' },
    handle: ([a, b]) => `λ = (${IT.plain(a)}; ${IT.plain(b)})`,
    cell: ({ x, y, multinomial, poisson, difference }) => `(${x}; ${y}): multinomiale ${IT.sig(multinomial, 3)}, due Poisson ${IT.sig(poisson, 3)}, differenza ${IT.sig(difference, 3)}`,
    more: 'Più probabile con la multinomiale',
    less: 'Più probabile con le due Poisson',
    mean: 'Conteggi attesi',
    probability: 'Probabilità',
    readout: ({ lambda, n, L, distance, first, barbourHall, leCam, correlation }) =>
      `n = ${IT.int(n)}, λ = (${IT.plain(lambda[0])}; ${IT.plain(lambda[1])}), Λ = ${IT.plain(L)}. Distanza esatta ${IT.sig(distance, 3)}; al primo ordine ${IT.sig(first, 3)}; limite di Barbour e Hall ${IT.sig(barbourHall, 3)}, di Le Cam ${IT.sig(leCam, 3)}${leCam > 1 ? ' (sopra 1 non dice niente)' : ''}. Correlazione fra i due conteggi: ${IT.sig(correlation, 3)} con la multinomiale, 0 con le due Poisson.`,
    lines: { exact: 'Distanza esatta', first: 'Primo ordine', barbourHall: 'Limite di Barbour e Hall', leCam: 'Limite di Le Cam' },
    distanceTitle: (lambda) => `La distanza fra le due leggi con λ = (${IT.plain(lambda[0])}; ${IT.plain(lambda[1])}), al crescere delle prove`,
    trials: (n) => `n = ${IT.int(n)}`,
    distanceNote: 'Assi logaritmici: tutte le linee scendono come 1/n. Trascinate la linea verticale per cambiare n.',
    tableTitle: 'La distanza e i suoi limiti',
    cols: { n: 'Prove n' },
    after: [
      `Quando n è almeno dieci volte Λ la stima al primo ordine sbaglia meno del 10%. I due limiti sono più larghi ma non chiedono conti: servono quando la distanza esatta non si può calcolare, per esempio se le prove hanno probabilità diverse.`,
    ],
  },
  samples: {
    intro: [
      `Le formule dicono che la distanza va a zero; i dati se ne accorgono? Per ogni n si simulano ${IT.int(hw.SAMPLES)} campioni di ${IT.int(hw.VECTORS)} coppie di conteggi multinomiali, e ogni volta il test chi-quadro confronta la tabella delle coppie con quella di due Poisson indipendenti. Non serve estrarre tutte le prove, che arrivano a ${IT.int(hw.SAMPLE_TRIALS[hw.SAMPLE_TRIALS.length - 1])}: quelle senza eventi si saltano con un salto geometrico.`,
    ],
    title: (s) => `Conteggi multinomiali contro due Poisson, λ = (${IT.plain(s.lambda[0])}; ${IT.plain(s.lambda[1])})`,
    cols: { n: 'Prove n', distance: 'Distanza esatta', correlation: 'Correlazione misurata', exact: 'Correlazione esatta', rejected: 'Campioni che rifiutano le Poisson' },
    readout: (s) => {
      const [a, b] = [s.rows[0], s.rows[s.rows.length - 1]];
      return `Con ${IT.int(a.n)} prove il test distingue le due leggi ${theIt('nel', IT.pct1(a.rejected))} dei campioni, con ${IT.int(b.n)} ${theIt('nel', IT.pct1(b.rejected))}: la quota di errore promessa è ${theIt('il', IT.pctPlain(hw.SIGNIFICANCE))}.`;
    },
    after: [
      `Con poche prove il test vede soprattutto la dipendenza: se un tipo ha preso molti eventi l'altro ne ha pochi, e la correlazione è negativa. Da circa 100 prove in poi i rifiuti sono quelli di un'ipotesi vera. Non vuol dire che le leggi siano uguali: con n = 100 la distanza è ancora ${IT.sig(hw.totalVariation(100, 3), 3)}, ma ${IT.int(hw.VECTORS)} coppie non bastano a vederla.`,
    ],
  },
  converse: {
    blocks: [
      `Il legame vale anche al contrario: partendo da conteggi di Poisson, il totale riporta alla multinomiale.`,
      { bold: 'Proposizione. Se N_1, ..., N_r sono Poisson(λ_i) indipendenti, allora, dato il totale N_1 + ... + N_r = s, il vettore dei conteggi è multinomiale con s prove e probabilità λ_i/Λ.' },
      { formulas: `il totale è Poisson(Λ), perché somma di Poisson indipendenti:

P(N = x | totale s) = Π_i e^(-λ_i) λ_i^(x_i)/x_i!  ÷  e^(-Λ) Λ^s/s!
                    = s!/(x_1! ... x_r!) · Π_i (λ_i/Λ)^(x_i)

per esempio  λ = (2; 1),  x = (2; 1),  s = 3:
  due Poisson dato il totale ${IT.num(hw.poissonGivenTotal([2, 1], [2, 1]), 6)}     multinomiale ${IT.num(hw.multinomialSplit([2, 1], [2, 1]), 6)}` },
      `È anche il motivo per cui nella 2.3 bastavano i totali. E spiega un uso pratico: nei registri di un server si contano gli attacchi, per tipo, su un numero enorme di richieste. Se ogni richiesta è un attacco per conto suo, con una probabilità piccola, i conteggi per tipo sono quasi Poisson indipendenti, anche senza sapere quante richieste sono passate.`,
      `Tutto sta in "per conto suo". Le scansioni SSH della 1.7 non rispettano questa ipotesi: una Poisson ha la varianza uguale alla media, qui la varianza dei conteggi giornalieri è ${IT.int(scansSummary().variance / scansSummary().mean)} volte la media. Gli indirizzi arrivano a gruppi, per esempio quando una campagna accende molte macchine insieme, e un modello di Poisson sottovaluterebbe di molto i giorni estremi.`,
    ],
  },
  inequalities: {
    blocks: [
      `Spesso di una quantità casuale si conoscono la media e la varianza, non la legge. Che cosa si può dire allora dei valori estremi? Le disuguaglianze di Markov e di Chebyshev danno un limite superiore alla loro probabilità che vale sempre, qualunque sia la legge. Costano poco: una riga di dimostrazione, e nessuna ipotesi oltre alla media e alla varianza finite.`,
    ],
  },
  markov: {
    blocks: [
      { bold: 'Teorema (Markov). Se X ≥ 0 ha media finita, per ogni a > 0 vale P(X ≥ a) ≤ E X/a.' },
      { formulas: `X discreta, con valori x_i ≥ 0 e probabilità p_i:

E X  =  Σ_i x_i p_i
     ≥  Σ_(i: x_i ≥ a) x_i p_i       i termini tolti sono x_i p_i ≥ 0
     ≥  Σ_(i: x_i ≥ a) a p_i         in quelli rimasti x_i ≥ a
     =  a P(X ≥ a)` },
      `Due sole disuguaglianze, e si usano due ipotesi: X ≥ 0 nella prima, la soglia nella seconda. Senza X ≥ 0 il teorema è falso: se X vale -1 o 1 con probabilità 1/2 la media è 0, ma P(X ≥ 1) = 1/2.`,
      `C'è anche una dimostrazione con un disegno. Per X ≥ 0 la media è un'area: X = ∫_0^∞ 1{X ≥ t} dt, e prendendo le medie E X = ∫_0^∞ P(X ≥ t) dt, l'area sotto la curva t → P(X ≥ t). Da 0 ad a la curva resta almeno P(X ≥ a), quindi sotto di lei sta il rettangolo di base a e altezza P(X ≥ a). La sua area, a P(X ≥ a), non supera quella sotto la curva, E X. Il grafico sotto le masse, nella "Prova" della 3.3, è questo disegno.`,
    ],
  },
  chebyshev: {
    blocks: [
      { bold: 'Teorema (Chebyshev). Se X ha media μ e varianza σ² finite, per ogni ε > 0 vale P(|X - μ| ≥ ε) ≤ σ²/ε². Con ε = kσ: P(|X - μ| ≥ kσ) ≤ 1/k².' },
      { formulas: `è Markov per Y = (X - μ)², che è sempre ≥ 0 e ha media σ²:

  |X - μ| ≥ ε   se e solo se   Y ≥ ε²
  P(|X - μ| ≥ ε) = P(Y ≥ ε²) ≤ E Y/ε² = σ²/ε²

direttamente, per X discreta:
  σ² = Σ_i (x_i - μ)² p_i ≥ Σ_(i: |x_i - μ| ≥ ε) (x_i - μ)² p_i ≥ ε² P(|X - μ| ≥ ε)` },
      `X può essere negativa: basta che lo scarto al quadrato non lo sia. E non dice niente per k ≤ 1, perché il limite è almeno 1.`,
      `Ne segue subito la legge debole dei grandi numeri. La media di n valori indipendenti con varianza σ² ha varianza σ²/n, quindi P(|X̄ - μ| ≥ ε) ≤ σ²/(nε²) → 0. È la disuguaglianza usata nell'Homework #3 per l'errore della frequenza relativa.`,
    ],
  },
  equality: {
    blocks: [
      `I limiti non si possono migliorare se si conoscono solo quei numeri, perché per alcune leggi sono raggiunti.`,
      { formulas: `Markov,  media m ≤ a:
  P(X = 0) = 1 - m/a,   P(X = a) = m/a
  E X = m,   P(X ≥ a) = m/a = E X/a

Chebyshev,  media μ, deviazione standard σ, k ≥ 1:
  P(X = μ) = 1 - 1/k²,   P(X = μ - kσ) = P(X = μ + kσ) = 1/(2k²)
  Var X = (kσ)²/k² = σ²,   P(|X - μ| ≥ kσ) = 1/k²` },
      `Queste sono le sole leggi con l'uguaglianza in Markov: nella dimostrazione le due disuguaglianze diventano uguaglianze solo se fra 0 e a non c'è massa, e se sopra a non ce n'è. Per avere un limite più piccolo bisogna sapere qualcosa di più sulla legge: se ne occupa la 3.5.`,
    ],
  },
  tryMasses: {
    intro: [
      `Una legge sui punti da 0 a 10. Trascinate la cima di una barra per cambiarne la probabilità: le altre si ridistribuiscono in proporzione, così la somma resta 1. Trascinate il punto sull'asse per cambiare la soglia. Gli esempi pronti comprendono i due casi in cui il limite è raggiunto.`,
    ],
    names: { markov: 'Markov', chebyshev: 'Chebyshev' },
    presets: { decreasing: 'Decrescente', flat: 'Uniforme', markov: 'Uguaglianza in Markov', chebyshev: 'Uguaglianza in Chebyshev' },
    presetsLabel: 'Esempi',
    canvasLabel: 'Barre delle probabilità dei valori da 0 a 10, da trascinare, con la soglia sull\'asse',
    threshold: (inequality, x, eps) => (inequality === 'markov' ? `a = ${IT.num(x, 2)}` : `μ + ε = ${IT.num(x, 2)}, ε = ${IT.num(eps, 2)}`),
    mass: (x, p) => `P(X = ${x}) = ${IT.num(p, 3)}`,
    masses: 'Sotto la soglia',
    beyond: { markov: 'Dalla soglia in su', chebyshev: 'Lontane almeno ε dalla media' },
    mean: 'Media',
    thresholdName: { markov: 'Soglia a', chebyshev: 'Soglie μ ± ε' },
    readout: (f) => {
      const tight = Math.abs(f.bound - f.exact) < 1e-9 ? 'il limite è raggiunto' : timesIt(f.bound, f.exact);
      if (f.inequality === 'markov') return `E X = ${IT.num(f.law.mean, 2)}. P(X ≥ ${IT.num(f.threshold, 2)}) = ${IT.num(f.exact, 3)}; il limite è E X/a = ${IT.num(f.bound, 3)}: ${tight}.${f.bound >= 1 ? ' Un limite da 1 in su non dice niente.' : ''}`;
      return `μ = ${IT.num(f.law.mean, 2)}, σ² = ${IT.num(f.law.variance, 2)}. P(|X - μ| ≥ ${IT.num(f.threshold, 2)}) = ${IT.num(f.exact, 3)}; il limite è σ²/ε² = ${IT.num(f.bound, 3)}: ${tight}.${f.bound >= 1 ? ' Un limite da 1 in su non dice niente.' : ''}`;
    },
    survivalTitle: { markov: 'La media è l\'area sotto la curva, e il rettangolo ci sta dentro', chebyshev: 'Lo stesso per (X - μ)², che ha media σ²' },
    survivalAxes: { markov: { x: 't', y: 'P(X ≥ t)' }, chebyshev: { x: 't', y: 'P((X - μ)² ≥ t)' } },
    area: { markov: (v) => `Area sotto la curva: E X = ${IT.num(v, 2)}`, chebyshev: (v) => `Area sotto la curva: σ² = ${IT.num(v, 2)}` },
    rectangle: 'Rettangolo: soglia per probabilità',
    corner: (f) => `Soglia ${IT.num(f.level, 2)}, probabilità ${IT.num(f.exact, 3)}: il rettangolo ha area ${IT.num(f.level * f.exact, 3)}, la curva ${IT.num(f.area, 3)}`,
    survivalTip: (t, s) => `t = ${IT.num(t, 2)}, probabilità ${IT.num(s, 3)}`,
    survivalNote: 'La disuguaglianza dice che il rettangolo sta sotto la curva. Quello che avanza fra i due è ciò che il limite spreca.',
    after: [
      `Provate a togliere tutto lo spreco. Per Markov ci si riesce solo spostando tutta la massa su 0 e sulla soglia; ogni massa altrove aggiunge area sotto la curva senza alzare il rettangolo.`,
    ],
  },
  continuous: {
    intro: [
      `La parte facoltativa della consegna. Per le leggi con una densità le due dimostrazioni restano le stesse, con gli integrali al posto delle somme.`,
    ],
    proofs: `Markov, X ≥ 0 con densità f:
  E X = ∫_0^∞ x f(x) dx  ≥  ∫_a^∞ x f(x) dx  ≥  ∫_a^∞ a f(x) dx  =  a P(X ≥ a)

Chebyshev, X con densità f, media μ, varianza σ²:
  σ² = ∫ (x - μ)² f(x) dx  ≥  ∫_(|x - μ| ≥ ε) (x - μ)² f(x) dx  ≥  ε² P(|X - μ| ≥ ε)

qualunque legge, discreta, continua o mista:
  a 1{X ≥ a} ≤ X   per X ≥ 0   →   a P(X ≥ a) ≤ E X`,
    general: [
      `L'ultima riga è la dimostrazione generale. 1{X ≥ a} vale 1 se X ≥ a e 0 altrimenti: nel primo caso a ≤ X, nel secondo 0 ≤ X. La media di 1{X ≥ a} è la probabilità P(X ≥ a), e prendere la media conserva le disuguaglianze. Anche il disegno della 3.1 vale per ogni legge: la curva t → P(X ≥ t) diventa continua, e il rettangolo ci sta sempre sotto.`,
    ],
    laws: { uniform: 'Uniforme su (0; 2)', exponential: 'Esponenziale', lognormal: 'Lognormale', pareto: 'Pareto', normal: 'Normale' },
    negative: 'La normale prende anche valori negativi: Markov non si può applicare. Il grafico mostra Chebyshev.',
    aLabel: (a) => `a = ${IT.plain(a)}`,
    kLabel: (k) => `k = ${IT.plain(k)}`,
    title: (key, f) => {
      const name = { uniform: 'uniforme', exponential: 'esponenziale', lognormal: 'lognormale', pareto: 'di Pareto', normal: 'normale' }[key];
      return f.inequality === 'markov' ? `Legge ${name}, media 1: la probabilità oltre a = ${IT.plain(f.threshold)}` : `Legge ${name}, media 1: la probabilità a più di ${IT.plain(f.k)} deviazioni standard`;
    },
    axes: { x: 'x', y: 'densità' },
    density: 'Densità',
    tail: 'Probabilità oltre la soglia',
    tails: 'Probabilità lontano dalla media',
    mean: 'Media',
    densityTip: (x, y) => `x = ${IT.num(x, 2)}, densità ${IT.num(y, 3)}`,
    readout: (key, f) => {
      const bound = f.inequality === 'markov' ? `limite di Markov 1/a = ${IT.num(f.bound, 3)}` : `limite di Chebyshev 1/k² = ${IT.num(f.bound, 3)}`;
      const exact = f.inequality === 'markov' ? `P(X ≥ ${IT.plain(f.threshold)})` : `P(|X - 1| ≥ ${IT.num(f.threshold, 3)})`;
      return `${exact} = ${IT.sig(f.exact, 3)}; ${bound}: ${timesIt(f.bound, f.exact)}.`;
    },
    tailsTitle: { markov: 'Il limite di Markov e la probabilità vera, al crescere della soglia (media 1)', chebyshev: 'Il limite di Chebyshev e la probabilità vera, al crescere della soglia' },
    bound: { markov: 'Limite di Markov, 1/a', chebyshev: 'Limite di Chebyshev, 1/k²' },
    level: { markov: (v) => `a = ${IT.num(v, 2)}`, chebyshev: (v) => `k = ${IT.num(v, 2)}` },
    tailsNote: 'Scala logaritmica. Dove una linea si interrompe la probabilità è zero: la uniforme, per esempio, finisce in 2.',
    after: [
      `La distanza dal limite dipende dalle code. A 5 deviazioni standard dalla media, Chebyshev dà 1/25: con la normale è ${IT.int(hw.chebyshevBound(5) / hw.densityBeyond(hw.DENSITIES.normal, 5 * Math.sqrt(hw.DENSITIES.normal.variance)))} volte la probabilità vera, con la Pareto, che ha code pesanti, ${IT.num(hw.chebyshevBound(5) / hw.densityBeyond(hw.DENSITIES.pareto, 5 * Math.sqrt(hw.DENSITIES.pareto.variance)), 1)}. Un limite che vale anche per le code pesanti non può essere stretto con quelle leggere.`,
    ],
  },
  tighter: {
    intro: [
      `Chi sa di più può promettere di più. Tre informazioni in più, tre limiti più stretti: guardare da un lato solo, conoscere la funzione generatrice dei momenti, sapere che la densità ha un solo picco.`,
    ],
    cantelli: {
      statement: 'Teorema (Cantelli, 1928). Da un lato solo, P(X - μ ≥ kσ) ≤ 1/(1 + k²) per ogni k > 0.',
      proof: [`Sia Y = X - μ. Per ogni u ≥ 0, se Y ≥ ε allora Y + u ≥ ε + u > 0 e quindi (Y + u)² ≥ (ε + u)². Markov su (Y + u)² dà P(Y ≥ ε) ≤ E(Y + u)²/(ε + u)² = (σ² + u²)/(ε + u)². Il limite vale per ogni u: conviene il più piccolo, che si trova in u = σ²/ε e vale σ²/(σ² + ε²). Con ε = kσ è 1/(1 + k²).`],
    },
    chernoff: {
      statement: 'Teorema (Chernoff, 1952). Per ogni s > 0, P(X ≥ a) ≤ e^(-sa) E e^(sX). Per la normale, P(X - μ ≥ kσ) ≤ e^(-k²/2).',
      proof: [`X ≥ a equivale a e^(sX) ≥ e^(sa), ed e^(sX) è positiva: è di nuovo Markov. Si sceglie poi il migliore s. Per la normale standard E e^(sZ) = e^(s²/2), quindi il limite è e^(s²/2 - sk), minimo in s = k. Scende in modo esponenziale, non come una potenza.`],
    },
    gauss: {
      statement: 'Teorema (Gauss, 1823). Se la densità ha un solo picco, in ν, e τ² = E(X - ν)², allora P(|X - ν| ≥ kτ) ≤ 4/(9k²).',
      proof: [
        `Una densità con un solo picco in ν è una mescolanza di densità uniformi su intervalli che hanno ν come estremo: X - ν = U·Y, con U uniforme su (0; 1) indipendente da Y. Dato Y = y, la probabilità che |U y| superi a è 1 - a/|y| se |y| > a, altrimenti 0. Per ogni y > 0 vale (1 - a/y)^+ ≤ 4y²/(27a²), con l'uguaglianza in y = 3a/2, dove (y - a)/y³ è massimo. Prendendo la media, P(|X - ν| ≥ a) ≤ 4 E Y²/(27a²); ma τ² = E U² E Y² = E Y²/3, e resta 4τ²/(9a²).`,
        `Vysochanskij e Petunin (1980) hanno portato lo stesso 4/(9k²) agli scarti dalla media, per k ≥ √(8/3), circa ${IT.num(Math.sqrt(8 / 3), 2)}. È la regola dei tre sigma senza la normale: oltre 3 deviazioni standard c'è al più ${theIt('il', IT.pct1(hw.unimodalBound(3)))}, se il picco è uno solo.`,
      ],
    },
    names: { chebyshev: 'Chebyshev, due lati', unimodal: 'Un solo picco, due lati', normalTwo: 'Normale esatta, due lati', cantelli: 'Cantelli, un lato', chernoff: 'Chernoff per la normale, un lato', normalOne: 'Normale esatta, un lato' },
    title: 'La probabilità a k deviazioni standard: limiti e legge normale',
    note: 'Scala logaritmica. Le linee tratteggiate sono le probabilità esatte della legge normale, quelle continue i limiti.',
    tableTitle: 'Gli stessi valori a 1, 2, 3, 4 e 5 deviazioni standard',
    neededTitle: 'Quante deviazioni standard servono per promettere al più α',
    alpha: 'α',
    after: [
      `Per promettere al più l'1% Chebyshev chiede ${IT.num(Math.sqrt(1 / 0.01), 1)} deviazioni standard, un solo picco ${IT.num(2 / (3 * Math.sqrt(0.01)), 1)}, la normale ${IT.num(hw.normalQuantile(0.995), 1)}. Chi promette di più chiede di più: che il picco sia uno solo, o addirittura che la legge sia normale. Se l'ipotesi è falsa la promessa non vale più.`,
    ],
  },
  alarm: {
    intro: [
      `Le disuguaglianze al lavoro. Si vuole un allarme sulle scansioni SSH della 1.7 che suoni, quando tutto è normale, al più in una certa quota di giorni. Sette regole, da quella che assume meno a quella che assume di più, imparano la soglia su un periodo; i giorni successivi dicono se la promessa è stata mantenuta.`,
    ],
    thresholds: `m e s: media e deviazione standard dei giorni imparati;   α: la quota di allarmi promessa

Markov            m/α
Chebyshev         m + s/√α
Cantelli          m + s √(1/α - 1)
un solo picco     m + 2s/(3√α)
normale           m + z s,          z = quantile 1 - α della normale
lognormale        come la normale, sui logaritmi dei conteggi
quantile          il valore che i giorni imparati hanno superato nella quota α`,
    training: { first: 'Il primo anno', all: 'Tutti i due anni' },
    title: (f) => `Scansioni al giorno e soglie, con al più ${IT.pctPlain(f.alpha)} di falsi allarmi promessi`,
    learnt: 'Giorni imparati',
    later: 'Giorni successivi',
    rules: { markov: 'Markov', chebyshev: 'Chebyshev', cantelli: 'Cantelli', unimodal: 'Un solo picco', normal: 'Normale', lognormal: 'Lognormale', quantile: 'Quantile' },
    needs: { markov: 'solo la media', chebyshev: 'media e varianza', cantelli: 'media e varianza', unimodal: 'media, varianza, un solo picco', normal: 'che la legge sia normale', lognormal: 'che i logaritmi siano normali', quantile: 'che il futuro sia come il passato' },
    dayTip: (date, x, above, total) => `${dateIt(date)}: ${IT.int(x)} indirizzi; sopra ${above === 1 ? 'una soglia' : `${above} soglie`} su ${total}`,
    tableTitle: (f) => `Le soglie, imparate su ${IT.int(f.days)} giorni`,
    cols: { rule: 'Regola', needs: 'Che cosa chiede', threshold: 'Soglia', learnt: (n) => `Allarmi nei ${IT.int(n)} giorni imparati`, later: (n) => (n ? `Allarmi nei ${IT.int(n)} successivi` : 'Allarmi dopo') },
    count: (k, n) => `${IT.int(k)} (${IT.pct1(k / n)})`,
    readout: (f) => {
      const row = (rule) => f.rows.find((r) => r.rule === rule);
      const after = f.laterDays ? ` Nei ${IT.int(f.laterDays)} giorni successivi gli allarmi sono ${IT.int(row('chebyshev').later)} con Chebyshev, ${IT.int(row('lognormal').later)} con la lognormale e ${IT.int(row('quantile').later)} con il quantile; ${theIt('il', IT.pctPlain(f.alpha))} sarebbero ${IT.num(f.alpha * f.laterDays, 0)}.` : '';
      return `Markov chiede ${IT.int(row('markov').threshold)} indirizzi, ${IT.num(row('markov').threshold / f.mean, 0)} volte la media; Chebyshev ${IT.int(row('chebyshev').threshold)}; il quantile ${IT.int(row('quantile').threshold)}.${after}`;
    },
    after: [
      `Sui giorni imparati Markov, Chebyshev e Cantelli mantengono la promessa sempre, per costruzione: sono le disuguaglianze applicate alla legge empirica di quei giorni, con s diviso per n. Sul futuro la promessa vale se il futuro segue la stessa legge. Nel secondo anno non è così: i giorni alti sono di più, e con α = ${IT.pctPlain(hw.ALARM_DEFAULT.alpha)} la soglia lognormale e quella del quantile suonano ${IT.int(laterAlarms('lognormal'))} e ${IT.int(laterAlarms('quantile'))} volte invece delle ${IT.num(hw.ALARM_DEFAULT.alpha * openingAlarm().laterDays, 0)} promesse.`,
      `Il prezzo della prudenza è nella colonna delle soglie: con Markov serve un giorno con 1/α volte gli indirizzi di quello medio prima che qualcuno se ne accorga. In pratica si usa una soglia stretta, ricalcolata spesso, oppure si cerca un modello che segua il livello, come l'OU della 1.7.`,
    ],
  },
  checks: {
    intro: 'Ogni calcolo di questa pagina è confrontato con un riferimento indipendente: i due generatori con il loro codice C; le simulazioni con una riscrittura degli stessi algoritmi in Python; i momenti, gli errori e le distanze con mpmath, a 40 cifre, partendo da altre formule; le stime e i test con NumPy e SciPy; i p-value di Kolmogorov e Smirnov con il determinante di Steck, calcolato con 600 cifre, perché SciPy si ferma a sei; le leggi discrete con le frazioni esatte. Le verifiche si rifanno ora, nel vostro browser.',
    summary: (ok, total) => `${ok} verifiche superate su ${total}`,
    details: (n) => `Le ${n} verifiche, una per una`,
    cols: { check: 'Verifica', expected: 'Atteso', actual: 'Ottenuto', result: 'Esito' },
    groups: { generator: 'Il generatore', processes: 'I processi (1.1-1.4)', error: 'L\'errore dei passi (1.5)', estimates: 'Le stime e le due serie (1.6-1.7)', limit: 'Dalla multinomiale alla Poisson (2)', inequalities: 'Le disuguaglianze (3)', laws: 'Le leggi dei test' },
    ok: 'superata',
    failed: 'fallita',
  },
  tests: {
    intro: [
      `I test di ipotesi della pagina, al livello ${theIt('del', IT.pctPlain(hw.SIGNIFICANCE))}. L'ultima colonna dice che cosa aspettarsi. "Accettare": l'ipotesi è vera per costruzione, e un rifiuto è un errore di prima specie, che capita 1 volta su ${IT.int(1 / hw.SIGNIFICANCE)}. "Rifiutare": è falsa per costruzione. Per la multinomiale con ${IT.int(hw.SAMPLE_TRIALS[2])} prove o più l'ipotesi è falsa, ma di così poco che ${IT.int(hw.VECTORS)} coppie di conteggi non bastano a vederlo: anche lì l'esito atteso è "accettare". "Dipende dai dati": nessuno sa quale sia la risposta giusta, ed è la domanda che si sta facendo.`,
      `Dove lo stesso test si ripete tante volte, al posto del p-value c'è la quota di rifiuti: se l'ipotesi è vera deve stare vicino ${theIt('al', IT.pctPlain(hw.SIGNIFICANCE))}.`,
    ],
    cols: { subject: 'Che cosa', hypothesis: 'Ipotesi nulla', statistic: 'Statistica', p: 'p-value', verdict: `Al ${IT.pctPlain(hw.SIGNIFICANCE)}`, expected: 'Atteso' },
    rows: {
      gbmEnd: { subject: 'GBM, i valori finali (1.2)', hypothesis: 'seguono la lognormale esatta' },
      gbmNoise: { subject: 'GBM, il rumore della prima traiettoria (1.2)', hypothesis: 'segue la normale N(0, 1)' },
      gbmBox: { subject: 'GBM, lo stesso rumore (1.2)', hypothesis: 'nessuna correlazione, fino a 10 passi di distanza' },
      ouEnd: { subject: 'OU, i valori finali (1.3)', hypothesis: 'seguono la normale esatta' },
      ouNoise: { subject: 'OU, il rumore della prima traiettoria (1.3)', hypothesis: 'segue la normale N(0, 1)' },
      ouBox: { subject: 'OU, lo stesso rumore (1.3)', hypothesis: 'nessuna correlazione, fino a 10 passi di distanza' },
      gbmMany: { subject: 'GBM, i valori finali, ripetuto (1.4)', hypothesis: 'seguono la lognormale esatta' },
      ouMany: { subject: 'OU, i valori finali, ripetuto (1.4)', hypothesis: 'seguono la normale esatta' },
      scansWalk: { subject: 'Scansioni SSH (1.7)', hypothesis: 'b = 1: nessun ritorno a un livello' },
      scansBox: { subject: 'Scansioni SSH, le variazioni (1.7)', hypothesis: 'incorrelate, fino a 10 giorni' },
      scansSquares: { subject: 'Scansioni SSH, le variazioni al quadrato (1.7)', hypothesis: 'incorrelate, fino a 10 giorni' },
      etherWalk: { subject: 'Ethereum (1.7)', hypothesis: 'b = 1: nessun ritorno a un livello' },
      etherBox: { subject: 'Ethereum, le variazioni (1.7)', hypothesis: 'incorrelate, fino a 10 giorni' },
      etherSquares: { subject: 'Ethereum, le variazioni al quadrato (1.7)', hypothesis: 'incorrelate, fino a 10 giorni' },
      limit: (n) => ({ subject: `Multinomiale con ${IT.int(n)} prove, ripetuto (2.4)`, hypothesis: 'le coppie di conteggi sono due Poisson indipendenti' }),
    },
    statistic: { D: (v) => `D = ${v}`, Q: (v, df) => `Q = ${v}, χ²(${df})`, t: (v) => `t = ${v}` },
    many: (n) => `${IT.int(n)} ripetizioni`,
    share: (v) => `rifiutata ${theIt('nel', IT.pct1(v))} dei casi`,
    verdicts: { reject: 'rifiutata', accept: 'non rifiutata' },
    expected: { accept: 'accettare', reject: 'rifiutare', depends: 'dipende dai dati' },
    pending: 'Le righe dei test ancora in calcolo arrivano appena pronte.',
    after: [
      `La prova che la simulazione è giusta non sta nei p-value singoli, ma nelle quote delle righe ripetute. Le ipotesi sulle serie vere restano aperte anche quando non sono rifiutate, come dice la 1.7.`,
    ],
  },
  history: {
    intro: ['In rosso le tappe che la consegna nomina direttamente; le altre sono il contesto.'],
    items: [
      { year: '1713', title: 'Jakob Bernoulli: la legge dei grandi numeri', text: 'Nell\'"Ars conjectandi", pubblicata postuma, dimostra che la frequenza relativa si avvicina alla probabilità. Con Chebyshev, un secolo e mezzo dopo, la stessa legge starà in una riga.' },
      { year: '1823', title: 'Gauss: un solo picco', text: 'Nella "Theoria combinationis observationum", scritta per giustificare i minimi quadrati, dimostra il limite 4/(9k²) per gli errori con un solo picco: la disuguaglianza della 3.5.' },
      { year: '1837', title: 'Poisson: la legge degli eventi rari', task: true, text: 'Nelle "Recherches sur la probabilité des jugements" ottiene la sua legge come limite della binomiale con molte prove e probabilità piccola: la parte 2 con un tipo solo.' },
      { year: '1853-1867', title: 'Bienaymé e Chebyshev', task: true, text: 'Bienaymé dimostra la disuguaglianza nel 1853, in una nota sui minimi quadrati; Chebyshev la ritrova nel 1867, e nel 1874 riconosce la precedenza di Bienaymé. Quella sulla sola media porta il nome di Andrej Markov, allievo di Chebyshev, ma era già nei lavori del maestro.' },
      { year: '1900', title: 'Bachelier: i prezzi come moto casuale', text: 'Nella sua tesi, "Théorie de la spéculation", descrive i prezzi della borsa di Parigi con un moto browniano, cinque anni prima di Einstein. Il suo prezzo può diventare negativo: il moltiplicativo della 1.2 arriverà dopo.' },
      { year: '1905-1908', title: 'Einstein e Langevin', text: 'Einstein spiega il moto browniano con gli urti delle molecole, e predice quanto si allontana una particella: il quadrato della distanza cresce come il tempo. Nel 1908 Langevin scrive l\'equazione con l\'attrito, la stessa della 1.3 per la velocità.' },
      { year: '1923', title: 'Wiener: il processo, matematicamente', text: 'Costruisce il moto browniano come una legge sulle funzioni continue: quello della 1.1, che oggi porta il suo nome.' },
      { year: '1928', title: 'Cantelli: da un lato solo', text: 'Presenta al Congresso dei matematici di Bologna la disuguaglianza per gli scarti in una direzione, la prima della 3.5.' },
      { year: '1930', title: 'Uhlenbeck e Ornstein', task: true, text: 'Risolvono l\'equazione di Langevin per la velocità di una particella: normale in ogni istante, con memoria che svanisce in modo esponenziale. È il processo della 1.3.' },
      { year: '1931', title: 'Gibrat: le crescite proporzionali', text: 'Le imprese crescono di percentuali casuali indipendenti dalla loro dimensione, quindi la loro grandezza diventa lognormale: lo stesso meccanismo moltiplicativo della 1.2.' },
      { year: '1944-1951', title: 'Itô: il calcolo con il caso', text: 'Definisce l\'integrale rispetto al moto browniano e la regola (dW)² = dt, che nella 1.2 fa crescere la traiettoria tipica al tasso μ - σ²/2.' },
      { year: '1951', title: 'Donsker: il limite per la traiettoria intera', text: 'La passeggiata aleatoria, riscalata, diventa moto browniano come traiettoria intera, non solo istante per istante: il teorema che la 1.1 cita.' },
      { year: '1952', title: 'Chernoff: limiti esponenziali', text: 'Markov applicato a e^(sX), con il migliore s, dà limiti che scendono in modo esponenziale: gli strumenti con cui oggi si dimostrano le garanzie degli algoritmi casuali.' },
      { year: '1955-1974', title: 'Maruyama e Milstein: simulare le equazioni', text: 'Maruyama dimostra che la simulazione a passi converge alla soluzione; Milstein, nel 1974, aggiunge il termine che porta l\'errore dall\'ordine 1/2 all\'ordine 1.' },
      { year: '1959-1973', title: 'Osborne, Samuelson, Black, Scholes e Merton', task: true, text: 'Osborne e Samuelson descrivono i prezzi con il moto browniano geometrico; nel 1973 Black, Scholes e Merton ne ricavano il prezzo delle opzioni. Le loro formule usano una volatilità costante, l\'ipotesi che la 1.7 mette in dubbio.' },
      { year: '1960-1984', title: 'Quanto è vicina la Poisson', text: 'Le Cam dimostra il limite Λ²/n nel 1960, McDonald studia la multinomiale nel 1980, Barbour e Hall trovano nel 1984 la costante (1 - e^(-Λ))Λ: i limiti della 2.3.' },
      { year: '1977', title: 'Vasicek: i tassi di interesse', text: 'Usa il processo di Ornstein-Uhlenbeck per i tassi di interesse, che tendono a tornare a un livello normale. Come tutti i processi della 1.3, può diventare negativo.' },
      { year: '1979-2010', title: 'Dickey e Fuller: il test della passeggiata', text: 'Trovano la legge della statistica t quando non c\'è ritorno, diversa da quella di Student. MacKinnon, nel 2010, ne pubblica le soglie con più decimali, quelle usate nella 1.6.' },
      { year: '1980', title: 'Vysochanskij e Petunin: la regola dei tre sigma', text: 'Estendono agli scarti dalla media il limite di Gauss, che valeva attorno al picco. Con un picco solo, oltre 3 deviazioni standard c\'è meno del 5%.' },
    ],
    after: [
      'Tre secoli, due idee. Una è una somma di piccoli passi casuali, che diventa moto browniano, poi prezzi e velocità. L\'altra è la risposta più prudente possibile quando della legge si conoscono solo uno o due numeri.',
    ],
  },
  conclusion: {
    paras: ({ gbm, ou, samples, checks, scans, ether, alarms }) => {
      const row = (rule) => alarms.rows.find((r) => r.rule === rule);
      const [few, many] = [samples.rows[0], samples.rows[2]];
      return [
        `Il ciclo dell'Homework #9 è rimasto lo stesso: è cambiata solo la riga dell'incremento. Con un incremento proporzionale al valore nasce il moto browniano geometrico; con uno che richiama verso un livello, il processo di Ornstein-Uhlenbeck. I passi usati sono esatti, e la 1.4 lo mette alla prova contando quante volte il test rifiuta.`,
        `Le traiettorie sono diverse in tutto ciò che conta. Al tempo ${IT.plain(hw.HORIZON)} la varianza del GBM è ${IT.sig(hw.GBM.variance(hw.HORIZON, gbm.sim.params), 3)} e continua a crescere; quella dell'OU è ${IT.sig(hw.OU.variance(hw.HORIZON, ou.sim.params), 3)} e si è già fermata. Il GBM ricorda ogni scossone, l'OU ne dimentica metà ogni ${IT.sig(hw.halfLife(ou.sim.params.theta), 2)} unità di tempo. Una traiettoria sola basta a distinguerli, se è abbastanza lunga: le scansioni SSH ritornano al loro livello (t = ${IT.num(scans.t, 2)}), per il prezzo di Ethereum il test non vede un ritorno (t = ${IT.num(ether.t, 2)}, soglia ${IT.num(ether.critical, 2)}).`,
        `Con tipi rari e tante prove la multinomiale diventa un prodotto di Poisson indipendenti, e la distanza scende come 1/n. Con ${IT.int(few.n)} prove il test distingue le due leggi ${theIt('nel', IT.pct1(few.rejected))} dei campioni, con ${IT.int(many.n)} ${theIt('nel', IT.pct1(many.rejected))}, come se fossero la stessa.`,
        `Markov e Chebyshev si dimostrano in due righe, valgono per ogni legge discreta, continua o mista, e non si possono migliorare senza sapere di più. La prova sul campo ha mostrato il loro prezzo e il loro valore: sul secondo anno di scansioni la soglia di Chebyshev ha dato ${IT.int(row('chebyshev').later)} allarmi, quella imparata dal passato ${IT.int(row('quantile').later)} invece dei ${IT.num(alarms.alpha * alarms.laterDays, 0)} promessi.`,
        `Le ${IT.int(checks.total)} verifiche contro riferimenti indipendenti sono ${checks.ok === checks.total ? 'tutte superate' : `superate in ${IT.int(checks.ok)} casi`}.`,
      ];
    },
  },
  download: {
    title: 'Scarica il codice',
    text: 'Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese: dopo aver estratto l\'archivio si apre con un doppio clic su index.html, anche offline. Con node homework10.js stampa nel terminale le verifiche e i numeri delle tre parti; le opzioni per cambiare le simulazioni sono nel README.',
    contents: 'Contenuto: index.html, style.css, homework10.js (calcoli, grafici e riga di comando), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework10',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'Moto browniano geometrico e Ornstein-Uhlenbeck, dalla multinomiale alla Poisson, Markov e Chebyshev',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** A date of the series in words: 9 December 2026. */
const dateEn = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_EN[m - 1]} ${y}`;
};
const EN = { ...formatters('.', ',', 'n/a', '×'), when: shortDate(MONTHS_EN) };
const verdictEn = (p) => (p < hw.SIGNIFICANCE ? 'hypothesis rejected' : 'hypothesis not rejected');
/** What to say when a test rejects a hypothesis that is true by construction. */
const unluckyEn = (p) => (p < hw.SIGNIFICANCE ? ` Here the test rejects a hypothesis that is true by construction: at the ${EN.pctPlain(hw.SIGNIFICANCE)} level it happens once in ${EN.int(1 / hw.SIGNIFICANCE)}, and 1.4 counts whether it really happens that rarely.` : '');
const timesEn = (bound, exact) => (exact > 0 ? `${EN.num(bound / exact, 1)} times the true probability` : 'but the true probability is zero');

const en = {
  fmt: EN,
  original: ORIGINAL,
  ui: {
    index: 'Contents',
    indexTitle: 'Homework contents',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Computing...',
    language: 'Language',
    error: (message) => `The computation did not succeed: ${message}`,
  },
  axes: { time: 't' },
  sections: {
    assignment: '0. The assignment',
    processes: '1. Geometric Brownian motion and Ornstein-Uhlenbeck',
    bridge: '1.1 From the previous simulation to Brownian motion',
    gbm: '1.2 Geometric Brownian motion',
    ou: '1.3 The Ornstein-Uhlenbeck process',
    compare: '1.4 The trajectories side by side',
    tryPair: 'Try it: the same noise, two processes',
    error: '1.5 How accurate the step-by-step simulation is',
    tryEuler: "Try it: Euler's step",
    recognize: '1.6 Which of the two? Telling them apart from one path',
    tryGuess: 'Try it: guess the process',
    real: '1.7 Two real series: SSH scans and the price of Ethereum',
    limit: '2. From the multinomial to the Poisson',
    statement: '2.1 The limit, proved',
    transform: '2.2 The same with the generating function',
    distance: '2.3 How close the Poisson is',
    tryLimit: 'Try it: the map of the two counts',
    samples: '2.4 The same question, asked to data',
    converse: '2.5 The converse, and an example from security',
    inequalities: "3. Markov's and Chebyshev's inequalities",
    markov: '3.1 Markov',
    chebyshev: '3.2 Chebyshev',
    equality: '3.3 When the bound is reached',
    tryMasses: 'Try it: move the masses',
    continuous: '3.4 The extension to continuous laws',
    tighter: '3.5 Tighter inequalities',
    alarm: '3.6 The threshold of an alarm',
    checks: '4. Checks',
    tests: '5. Summary of the statistical tests',
    history: '6. Historical background',
    conclusion: '7. Conclusions',
  },
  controls: {
    jumps: (n) => `Jumps per unit of time: n = ${EN.int(n)}`,
    newPaths: 'New paths',
    newNoise: 'New noise',
    paths: 'Paths',
    mu: (v) => `Mean growth μ = ${EN.plain(v)}`,
    sigma: (v) => `Volatility σ = ${EN.plain(v)}`,
    theta: (v) => `Pull θ = ${EN.plain(v)}`,
    diffusion: (v) => `Noise σ = ${EN.plain(v)}`,
    hundredSigma: (v) => `Noise σ = ${EN.plain(hw.START * v)}`,
    shock: (v) => `Push: ${v === 0 ? 'none' : EN.signed(v)}`,
    start: (v) => `Start: ${EN.plain(v)}`,
    level: (v) => `Level m: ${EN.plain(v)}`,
    shockAt: (v) => `Time of the push: ${EN.plain(v)}`,
    process: 'Process',
    steps: (n, dt) => `Steps: ${EN.int(n)} (Δt = ${EN.plain(dt)})`,
    series: 'Series',
    model: 'Model',
    trials: (n) => `Trials: n = ${EN.int(n)}`,
    map: 'The map shows',
    inequality: 'Inequality',
    law: 'Law',
    a: (v) => `Threshold a = ${EN.plain(v)}`,
    k: (v) => `Threshold at k = ${EN.plain(v)} standard deviations`,
    alpha: 'False alarms promised, at most',
    training: 'Thresholds learnt on',
  },
  assignment: {
    intro: [
      `The assignment asks three things, and the page takes them in the same order. Part 1 modifies the previous simulation so that it generates geometric Brownian motion and the Ornstein-Uhlenbeck process, and compares their trajectories. Part 2 shows that the Poisson law is the limit of the multinomial one when n grows and λ stays fixed. Part 3 proves Markov's and Chebyshev's inequalities, with the optional extension to continuous laws.`,
      `The simulation to start from is that of Homework #9, the Poisson process built with short steps; the random walk of Homework #3 is the bridge. The loop stays the same, only the increment changes.`,
      `Four sections go beyond the request: how wrong the step-by-step simulation is (1.5), how the process is recognized from a single path (1.6), what two real series say (1.7), which inequalities are tighter and what threshold they give to an alarm (3.5 and 3.6). The "Try it" boxes are meant to be used: lines, points and bars can be dragged, the charts zoom (Ctrl + wheel, two fingers, or a dragged rectangle; double click to see everything again), and the entries of the legends hide the parts of the drawing.`,
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As it was assigned.',
  },
  processes: {
    blocks: [
      `A process in continuous time is a quantity that changes at random while time passes. That of Homework #9 counted: it went up by 1 at every event. The two of this part move continuously, and behave in opposite ways.`,
      `Geometric Brownian motion (GBM) multiplies: at every instant it grows or falls by a random percentage, like a price. The Ornstein-Uhlenbeck process (OU) comes back: the further it is from a level, the stronger the pull towards it, like the load of a server around its normal value.`,
    ],
  },
  bridge: {
    intro: [
      `The simulation of Homework #9 built the Poisson process on a grid of steps of length Δt: at every step the count went up by 1 with probability λΔt, and otherwise stayed as it was. It is a loop: the new value is the old value plus a random increment. The walk of Homework #3 is the same loop, with increments +1 and -1. To modify the simulation means to keep the loop and change one line.`,
    ],
    loop: `the loop:                     x_(i+1) = x_i + Δx_i,   t_i = i Δt

Poisson (Homework #9)         Δx = 1 with probability λΔt, otherwise 0
random walk (Homework #3)     Δx = +√Δt or -√Δt, with probability 1/2
Brownian motion               Δx = √Δt ε
geometric Brownian motion     Δx = μ x Δt + σ x √Δt ε
Ornstein-Uhlenbeck            Δx = θ (m - x) Δt + σ √Δt ε

ε ~ N(0, 1), a new and independent value at every step`,
    scale: [
      `Why √Δt and not Δt? In a time t there are t/Δt independent steps, and their variances add up. A step of size √Δt has variance Δt, so the total has variance t, whatever Δt is. With steps of size Δt the total would have variance t Δt: refining the grid, chance would disappear. With steps of a fixed size it would grow without limit.`,
    ],
    definition: 'Definition. Brownian motion W starts from W_0 = 0, has independent increments over disjoint intervals, W_t - W_s ~ N(0, t - s) for s < t, and continuous paths.',
    limit: [
      `The walk with n steps per unit of time, divided by √n, gets there as n grows. Its value at time t adds up about nt independent signs: it has mean 0 and variance t, and by the central limit theorem (Homework #3) it tends to N(0, t). Over disjoint intervals it adds up different signs, so the increments are independent.`,
      `The same holds for the Poisson process with rate n, without its mean and divided by √n: (N_t - nt)/√n has mean 0 and variance t, and its increments are independent counts. That the whole path converges, and not only the values at finitely many times, is Donsker's theorem (1951), quoted here and not proved.`,
    ],
    names: { walk: 'Random walk, S_n/√n', poisson: 'Poisson without its mean, over √n', brownian: 'Brownian motion' },
    jumps: (n) => `n = ${EN.int(n)}`,
    tip: (name, t, v) => `${name}: t = ${EN.num(t, 3)}, value ${EN.sig(v, 4)}`,
    pathsTitle: (n) => `Three different constructions with n = ${EN.int(n)} jumps per unit of time`,
    pathsNote: `The Poisson without its mean goes down in a straight line between one event and the next, and up at every event. As n grows the three paths become of the same kind, even if they stay three different paths.`,
    distanceTitle: `How far the value at time 1 is from the normal law`,
    distanceNote: `Vertically, on a logarithmic scale, the largest distance between the exact distribution function and the normal one. With 100 times as many jumps the distance is divided by 10: it falls like 1/√n. Drag the line to change n.`,
    readout: ({ n, count, squares, walk, poisson }) =>
      `n = ${EN.int(n)}. Distance from the normal law at time 1: ${EN.sig(walk, 3)} for the walk, ${EN.sig(poisson, 3)} for the Poisson. Sum of the squares of the jumps: ${EN.plain(squares.walk)} for the walk, ${EN.num(squares.poisson, 3)} for the Poisson (${EN.int(count)} events), ${EN.num(squares.brownian, 3)} for Brownian motion.`,
    after: [
      `The sum of the squares of the steps stays close to the duration even when the steps become tiny: it is the quadratic variation. For a differentiable function it would tend to zero. The rule it gives, (dW)² = dt, is the one that changes the growth of the process in the next section.`,
    ],
  },
  trajectories: {
    middle: { gbm: 'Median', ou: 'Level m' },
    fanTitle: {
      gbm: (p) => `GBM paths from S_0 = ${EN.plain(p.start)}, with μ = ${EN.plain(p.mu)} and σ = ${EN.plain(p.sigma)}`,
      ou: (p) => `OU paths from x_0 = ${EN.plain(p.start)}, with m = ${EN.plain(p.level)}, θ = ${EN.plain(p.theta)} and σ = ${EN.plain(p.sigma)}`,
    },
    fanNote: {
      gbm: `The band holds 90% of the paths at every instant. The highest ones leave the chart: they are few, but they pull the mean up.`,
      ou: `The band holds 90% of the paths at every instant. After the first return it stops widening.`,
    },
    lawTitle: {
      gbm: (R) => `The values of ${EN.int(R)} paths and the exact lognormal density`,
      ou: (R) => `The values of ${EN.int(R)} paths and the exact normal density`,
    },
    lawNote: (T) => `At the opening the values are those at time ${EN.plain(T)}; "Play" shows them at every instant, from just after the start.`,
    band: '90% band',
    paths: (n) => `${EN.int(n)} paths`,
    mean: 'Mean',
    measured: (R) => `Mean of ${EN.int(R)} paths`,
    values: 'Simulated values',
    density: { gbm: 'Lognormal density', ou: 'Normal density' },
    time: (t) => `t = ${EN.num(t, 2)}`,
    inBand: (lo, hi) => `90% between ${lo} and ${hi}`,
    lawTip: ({ from, to, count, total, time, expected }) => `t = ${EN.num(time, 1)}, between ${EN.num(from, 1)} and ${EN.num(to, 1)}: ${EN.int(count)} paths (${EN.pct1(count / total)}); the exact law expects ${EN.pct1(expected)}`,
    endTitle: (T, R) => `At time ${EN.plain(T)}: the theory and ${EN.int(R)} paths`,
    cols: { quantity: 'Quantity', theory: 'Theory', measured: 'Simulation' },
    rows: { mean: 'Mean', median: 'Median', sd: 'Standard deviation', low: '5% quantile', high: '95% quantile', below: 'Below the starting value' },
  },
  gbm: {
    intro: [
      `A price worth 100 and one worth 1 do not move by the same euros, but often by the same percentages. GBM is this idea: at every instant the change is proportional to the value. μ is the mean growth, σ the volatility, the size of the swings in proportion to the value.`,
    ],
    theorem: 'Theorem. The equation dS = μ S dt + σ S dW, with S_0 > 0, has the solution S_t = S_0 exp((μ - σ²/2) t + σ W_t). So ln S_t is normal, with mean ln S_0 + (μ - σ²/2) t and variance σ² t: S_t is lognormal, and always positive.',
    proof: `from the grid, with t/Δt steps:
  S_(i+1) = S_i (1 + u_i),   u_i = μ Δt + σ √Δt ε_i
  ln S_(i+1) - ln S_i = ln(1 + u_i) = u_i - u_i²/2 + ...
                      = μ Δt + σ √Δt ε_i - (σ²/2) Δt ε_i² + (order Δt^(3/2))
  adding the steps up:   Σ √Δt ε_i = W_t,     Σ Δt ε_i² → t
  ln S_t - ln S_0   →   (μ - σ²/2) t + σ W_t

with Itô's formula, applied to ln S:
  d(ln S) = dS/S - (1/2) (dS)²/S²,   (dS)² = σ² S² dt
          = (μ - σ²/2) dt + σ dW

the moments, from E[e^(σ W_t)] = e^(σ² t/2):
  mean      E S_t = S_0 e^(μt)
  median    S_0 e^((μ - σ²/2) t)
  variance  S_0² e^(2μt) (e^(σ² t) - 1)`,
    proofNotes: [
      `The step that matters is u²/2. In a differentiable function the squares of the increments vanish; here u² contains σ² Δt ε², of the same order as Δt, and ε² is 1 on average. By the law of large numbers those terms add up to σ² t: the growth of the typical path is μ - σ²/2, not μ. The rest does vanish, because t/Δt terms of order Δt^(3/2) add up to order √Δt.`,
      `The solution also says how to simulate it: S(t + Δt) = S(t) exp((μ - σ²/2) Δt + σ √Δt ε). This step is exact, whatever Δt is, and it is the one used here. How wrong the loop of 1.1 is, instead, is measured in 1.5.`,
    ],
    readout: (p, f) =>
      `At time ${EN.plain(f.T)}, over ${EN.int(f.R)} paths: mean ${EN.num(f.end.mean, 1)} (exact ${EN.num(hw.GBM.mean(f.T, p), 1)}), median ${EN.num(f.end.median, 1)} (exact ${EN.num(hw.GBM.median(f.T, p), 1)}). Against the exact lognormal law the Kolmogorov-Smirnov test gives D = ${EN.num(f.ks.D, 4)}, p = ${EN.p(f.ks.p, f.ks.log10p)}: ${verdictEn(f.ks.p)}.${unluckyEn(f.ks.p)}`,
    after: (p) => {
      const g = hw.growthRate(p);
      const below = hw.belowStart('gbm', hw.HORIZON, p);
      const numbers = `With these values μ - σ²/2 = ${EN.plain(Number(g.toFixed(6)))}`;
      let words = `${numbers}: the mean and the median both grow, the mean faster.`;
      if (g < 0 && p.mu > 0) words = `${numbers}, negative, while μ is positive: the mean grows and the typical path falls. The two go together because a few very high paths are enough to pull the mean up.`;
      else if (g < 0) words = `${numbers}: the typical path falls, and faster than the mean.`;
      else if (g === 0) words = `${numbers}: the median stays at the starting value.`;
      return [`${words} At time ${EN.plain(hw.HORIZON)} the probability of being below the starting value is ${EN.pct1(below)}.`];
    },
  },
  ou: {
    intro: [
      `Here deviations do not add up: the further X is from the level m, the stronger the pull. θ is the strength of the pull, σ the size of the noise. The model was born in 1930 for the speed of a particle in a fluid; today it describes interest rates, latencies, loads, any measure that moves around its normal value.`,
    ],
    theorem: 'Theorem. The equation dX = θ (m - X) dt + σ dW, with θ > 0, has the solution X_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s. X_t is normal, with mean m + (x_0 - m) e^(-θt) and variance σ² (1 - e^(-2θt))/(2θ); as t → ∞ its law tends to N(m, σ²/(2θ)).',
    proof: `the integrating factor, Y_t = e^(θt) (X_t - m):
  dY = θ e^(θt) (X - m) dt + e^(θt) dX
     = θ e^(θt) (X - m) dt + θ e^(θt) (m - X) dt + σ e^(θt) dW
     = σ e^(θt) dW
  Y_t = Y_0 + σ ∫_0^t e^(θs) dW_s,   then divide by e^(θt)

the law: the integral is the limit of sums of independent normal values
  Σ e^(-θ(t - s_i)) (W_(i+1) - W_i),   each with variance e^(-2θ(t - s_i)) Δs
  Var X_t = σ² ∫_0^t e^(-2θ(t-s)) ds = σ² (1 - e^(-2θt)) / (2θ)
  Cov(X_s, X_t) = e^(-θ(t-s)) Var X_s      for s ≤ t

the exact step, with a = e^(-θ Δt):
  X(t + Δt) = m + a (X(t) - m) + √(σ² (1 - a²) / (2θ)) ε`,
    proofNotes: [
      `dY has no correction like that of 1.2: e^(θt) is not random, so there is no product of two random increments. The two terms with θ cancel, and only the noise is left.`,
      `The variance stops because two forces balance: the noise adds σ² per unit of time, the pull takes away 2θ times the variance. The balance point is σ²/(2θ). A deviation, large or small, always halves in the same time, ln 2/θ.`,
    ],
    readout: (p, f) =>
      `At time ${EN.plain(f.T)}, over ${EN.int(f.R)} paths: mean ${EN.num(f.end.mean, 2)} (exact ${EN.num(hw.OU.mean(f.T, p), 2)}), standard deviation ${EN.num(f.end.sd, 2)} (exact ${EN.num(Math.sqrt(hw.OU.variance(f.T, p)), 2)}). Against the exact normal law the Kolmogorov-Smirnov test gives D = ${EN.num(f.ks.D, 4)}, p = ${EN.p(f.ks.p, f.ks.log10p)}: ${verdictEn(f.ks.p)}.${unluckyEn(f.ks.p)}`,
    after: (p) => [
      `With θ = ${EN.plain(p.theta)} a deviation halves in ${EN.sig(hw.halfLife(p.theta), 3)} units of time, and the standard deviation settles at σ/√(2θ) = ${EN.sig(hw.stationarySd(p), 3)}.`,
      `On a grid the process is an autoregression of order 1: the new deviation is a fraction a = e^(-θΔt) of the old one, plus independent noise. 1.6 uses this form to estimate the parameters.`,
    ],
  },
  compare: {
    names: { gbm: 'Geometric Brownian', ou: 'Ornstein-Uhlenbeck' },
    intro: [
      `The differences come almost all from two terms of the equation, the noise and the pull. In GBM the noise is proportional to the value and nobody corrects the deviations; in OU the noise is constant and every deviation is reabsorbed.`,
    ],
    cols: ['What', 'Geometric Brownian', 'Ornstein-Uhlenbeck'],
    rows: [
      ['Noise', 'multiplicative, σ S dW: grows with the value', 'additive, σ dW: always the same'],
      ['Possible values', 'only positive', 'negative too'],
      ['Law at time t', 'lognormal, with a long tail on the right', 'normal, symmetric'],
      ['Mean', 'S_0 e^(μt), exponential', 'm + (x_0 - m) e^(-θt), tends to m'],
      ['Typical path', 'grows or falls at the rate μ - σ²/2', 'moves around m'],
      ['Variance', 'S_0² e^(2μt) (e^(σ²t) - 1), without limit if 2μ + σ² > 0', 'σ² (1 - e^(-2θt))/(2θ), stops at σ²/(2θ)'],
      ['Stationary law', 'none', 'N(m, σ²/(2θ))'],
      ['Effect of a push', 'stays for ever, in the same proportion', 'fades like e^(-θt)'],
      ['Correlation between s and t', '√(s/t) for ln S: slow', 'about e^(-θ(t-s)): fast'],
      ['What is hard to estimate', 'the growth μ', 'the pull θ'],
      ['What an anomaly is', 'a change that is too large', 'a level too far from m'],
    ],
    reading: [`The two charts measure the rows that matter most, variance and memory, on the paths of 1.2 and 1.3 with the parameters chosen there.`],
    plain: 'Brownian without multiplication, (σ S_0)² t',
    dots: 'Measured on the paths',
    varianceTitle: 'The variance between the paths as time passes',
    varianceNote: `Logarithmic scale. At the start the two curves go up together, because the noise is similar; then one goes on and the other stops.`,
    memoryTitle: 'The memory: correlation between the value at time 2 and the later ones',
    memoryNote: 'For GBM the correlation is that of the logarithms.',
    lag: (v) => `After ${EN.num(v, 1)}`,
    readout: ({ gbm, ou }) => {
      const last = gbm.memory.exact.length - 1;
      return `At time ${EN.plain(gbm.T)} the variance is ${EN.sig(hw.GBM.variance(gbm.T, gbm.params), 3)} for GBM (measured ${EN.sig(gbm.end.variance, 3)}) and ${EN.sig(hw.OU.variance(ou.T, ou.params), 3)} for OU (measured ${EN.sig(ou.end.variance, 3)}). Between the values at times ${EN.plain(gbm.T - gbm.memory.lags[last])} and ${EN.plain(gbm.T)} the correlation is ${EN.num(gbm.memory.exact[last], 3)} for GBM, ${EN.num(ou.memory.exact[last], 3)} for OU.`;
    },
    calibration: (c) => {
      const { repetitions, paths } = hw.CALIBRATION;
      const [lo, hi] = usualShare(repetitions);
      return [`Is the simulation right? One p-value is not enough to say: if the hypothesis is true any value between 0 and 1 can come out, and once in ${EN.int(1 / hw.SIGNIFICANCE)} it is below ${EN.plain(hw.SIGNIFICANCE)}. Counting is better. Repeating the simulation ${EN.int(repetitions)} times with ${EN.int(paths)} paths, and the test every time, the rejections are ${EN.pct1(c.gbm.share)} for GBM and ${EN.pct1(c.ou.share)} for OU. The promised share is ${EN.pctPlain(hw.SIGNIFICANCE)}, and with ${EN.int(repetitions)} repetitions values between ${EN.pct1(lo)} and ${EN.pct1(hi)} are normal.`];
    },
  },
  tryPair: {
    intro: [
      `The two processes start from the same value and receive the same noise, step by step: every difference comes from the equations. Drag the horizontal lines to change the start and the level m. The "Push" slider gives both the same shove at the time you choose, and the dashed lines show what would have happened without it.`,
    ],
    title: 'The same noise in the two processes',
    calm: 'Without the push',
    level: 'Level m',
    handles: { start: (v) => `start ${EN.plain(v)}`, level: (v) => `m = ${EN.plain(v)}`, shock: (v) => `push ${EN.signed(v)}` },
    note: `The noise of OU is σ times the start, so at the beginning the two move by the same amount.`,
    lines: 'The same lines, with the sliders',
    readout: ({ push, at, end, calm, left }) => {
      if (push === 0) return `At the end: GBM ${EN.num(end.gbm, 1)}, OU ${EN.num(end.ou, 1)}. Give a push to see which one forgets it.`;
      return `A push of ${EN.signed(push)} at time ${EN.plain(at)}. At the end GBM is ${EN.num(end.gbm, 1)} instead of ${EN.num(calm.gbm, 1)}: in proportion ${EN.pct(left.gbm, 0)} of the effect is left. OU is ${EN.num(end.ou, 1)} instead of ${EN.num(calm.ou, 1)}: ${EN.pct1(left.ou)} of it is left.`;
    },
    noiseTitle: 'The noise common to the two processes',
    noiseName: 'W_t',
    leftTitle: 'How much of a push is left after a certain time',
    later: (t) => `After ${EN.num(t, 2)}`,
    after: [
      `In GBM a push multiplies the whole future by the same factor: the distance between the two lines, as a percentage, does not change any more. In OU the distance shrinks to e^(-θt) and the story is forgotten. This is why an alarm with a fixed threshold makes sense for a measure that comes back to its level, and not for one that wanders.`,
    ],
  },
  error: {
    intro: [
      `The steps used in 1.2 and 1.3 are exact because the two equations can be solved. For almost all the others only the loop of 1.1 is left, the Euler-Maruyama method, which keeps the coefficients fixed for the length of a step. Here, where the exact solution is known, we can measure how wrong it is.`,
    ],
    schemes: `dx = a(x) dt + b(x) dW

Euler-Maruyama:    x_(i+1) = x_i + a(x_i) Δt + b(x_i) ΔW_i
Milstein:          the same, plus  (1/2) b(x_i) b'(x_i) (ΔW_i² - Δt)

GBM:   a = μ x,         b = σ x,    b b' = σ² x
OU:    a = θ (m - x),   b = σ,      b b' = 0:  the two methods are the same`,
    definition: [
      `The strong error compares the paths: the exact solution X_T and the step-by-step one Y_n use the same Brownian motion, and we measure e(n) = √(E (X_T - Y_n)²). The method has order p if e(n) falls like Δt^p: doubling the steps divides the error by 2^p.`,
    ],
    orders: `Euler on GBM with S_0 = 1, T = 1, Δt = 1/n: every step multiplies by a factor
independent of the others, so the means are powers and the error is exact:
  E S²  = e^(2μ + σ²)
  E S Y = (e^(μΔt) (1 + μΔt + σ²Δt))^n
  E Y²  = ((1 + μΔt)² + σ²Δt)^n
  e(n)² = E S² - 2 E S Y + E Y²`,
    proof: [
      `Where the order comes from. During a step the coefficient b(x) changes, and Euler ignores it: the main error of a step is b b' (ΔW² - Δt)/2, with mean 0 and a standard deviation proportional to Δt. The errors of the steps are uncorrelated, so the variances add up: n steps give n Δt² = T Δt, and the root is √Δt. The order is 1/2.`,
      `Milstein adds that very term: what is left is of order Δt^(3/2) per step, and the sum gives order 1. In OU the noise does not depend on x, b' = 0, the term is not there: Euler already has order 1.`,
    ],
    names: { euler: 'Euler on GBM', milstein: 'Milstein on GBM', ou: 'Euler on OU' },
    title: (p) => `The error at time 1 as the steps grow: σ = ${EN.plain(p.sigma)} for GBM, θ = ${EN.plain(p.theta)} for OU`,
    dots: 'Measured on the simulated paths',
    steps: (n) => `${EN.int(n)} steps`,
    note: 'Logarithmic axes: slope -1/2 means order 1/2, slope -1 order 1. The lines are the exact formulas, the dots the simulations.',
    tableTitle: 'Exact and measured error, step by step',
    cols: { steps: 'Steps', euler: 'Euler, GBM', milstein: 'Milstein, GBM', ou: 'Euler, OU', measured: 'measured' },
    readout: ({ euler, milstein, ou, R }) => {
      const [from, to] = hw.STRONG_STEPS.slice(-2);
      return `From ${EN.int(from)} to ${EN.int(to)} steps the error is divided by ${EN.num(euler, 3)} with Euler on GBM (√2 = ${EN.num(Math.SQRT2, 3)}), by ${EN.num(milstein, 3)} with Milstein and by ${EN.num(ou, 3)} with Euler on OU.${R ? ` The dots come from ${EN.int(R)} paths.` : ''}`;
    },
    after: [
      `If only the law of the final value matters, and not the single path, Euler on GBM has order 1 too: the random errors cancel on average (it is the weak error). In practice: the exact step when there is one; otherwise Milstein, or Euler with much shorter steps.`,
    ],
  },
  tryEuler: {
    intro: [
      `The exact path and the step-by-step one, on the same noise. With few steps Euler misses the oscillations. On OU it can be worse: if θΔt > 2 every step corrects the deviation by more than twice, and the step-by-step solution swings more and more. On GBM it can go below zero, which the true process never does.`,
    ],
    title: {
      ou: (e) => `OU: the exact solution and ${EN.int(e.steps)} steps of Euler`,
      gbm: (e) => `GBM: the exact solution and ${EN.int(e.steps)} steps of Euler`,
    },
    exact: 'Exact solution',
    scheme: 'Euler-Maruyama',
    level: 'Level m',
    zero: 'Zero',
    readout: (e) => {
      const gap = `At the end the two are ${EN.num(Math.abs(e.gap), 1)} apart; the typical error, √(E (X_T - Y_n)²), is ${EN.sig(e.expected, 3)}.`;
      if (e.process === 'gbm') return `Δt = ${EN.plain(e.dt)}. ${gap}${e.negative ? ' This step-by-step solution has gone below zero.' : ''}`;
      const product = e.theta * e.dt;
      if (!e.stable) return `Δt = ${EN.plain(e.dt)}, θΔt = ${EN.plain(product)}: ${product === 2 ? 'at the limit of stability' : 'unstable'}, the deviation does not die out. ${gap}`;
      return `Δt = ${EN.plain(e.dt)}, θΔt = ${EN.plain(product)}: stable. The variance it settles at is ${EN.sig(hw.eulerStationaryVariance(e.params, e.dt), 3)} instead of ${EN.sig(hw.stationarySd(e.params) ** 2, 3)}. ${gap}`;
    },
    after: [
      `The condition can be read in one line: at every step the mean deviation is multiplied by 1 - θΔt, and it dies out only if that factor is between -1 and 1, that is if θΔt < 2. Even when it is stable, its stationary variance is σ²/(2θ - θ²Δt), larger than the true one.`,
    ],
  },
  recognize: {
    intro: [
      `In practice the process is not known: one sees a path and has to decide. If the traffic has moved, will it come back by itself? Observed every Δt, the two processes are cases of the same model, a line with noise.`,
    ],
    model: `y_(i+1) = c + b y_i + e_i,   e_i independent, N(0, s²)

GBM, y = ln S:   b = 1,              c = (μ - σ²/2) Δt,   s² = σ² Δt
OU,  y = X:      b = e^(-θΔt) < 1,   c = m (1 - b),       s² = σ² (1 - b²)/(2θ)`,
    estimates: [
      `The least-squares line of y_(i+1) on y_i (Homework #8) estimates b and c; from there come the parameters. With normal errors it is also the maximum-likelihood estimate, given the first value.`,
    ],
    estimators: `GBM:  σ² = Var(Δy)/Δt,    growth μ - σ²/2 = (y_n - y_0)/T
      standard error:  σ/√T for the growth,  σ/√(2n) for σ
OU:   θ = -ln(b)/Δt,       m = c/(1 - b),   σ² = s² 2θ/(1 - b²)
      the estimate of b is on average about (1 + 3b)/n too low`,
    errors: [
      `The growth of GBM is hard to estimate. Its standard error, σ/√T, depends on the duration T and not on how often we look: the estimate is the slope between the first and the last point, and the points in between add nothing. With σ = ${EN.plain(hw.GBM_DEFAULT.sigma)} per year it takes ${EN.int(yearsFor(hw.GBM_DEFAULT.mu, hw.GBM_DEFAULT.sigma))} years for a growth of ${EN.pctPlain(hw.GBM_DEFAULT.mu)} to be two standard errors away from zero.`,
      `In OU it is the pull that is hard. The estimate of b is too low, so the pull looks stronger than the true one, and even a path that does not come back shows one. A test is needed.`,
    ],
    test: "Dickey and Fuller's test. Null hypothesis: b = 1, no return (GBM). Alternative: b < 1, return to a level (OU). The statistic is the t of the slope in the regression of y_(i+1) - y_i on y_i, and the test rejects when it is very negative.",
    testNotes: [
      `It looks like any t test, but it is not. If b = 1 the variable y_i is a random walk: its variance grows with i, the central limit theorem does not apply and t does not follow Student's law, but a law shifted to the left. It is found by simulation, and the page does it again here.`,
    ],
    nullTitle: (R, n) => `The t statistic on ${EN.int(R)} paths of ${EN.int(n)} steps that do not come back`,
    simulated: 'Simulations under the null hypothesis',
    normal: 'Normal law, the wrong one',
    critical: (v) => `5% threshold: ${EN.num(v, 2)}`,
    nullTip: ({ from, to, count, total, expected }) => `t between ${EN.num(from, 2)} and ${EN.num(to, 2)}: ${EN.int(count)} paths (${EN.pct1(count / total)}); the normal law would expect ${EN.pct1(expected)}`,
    nullReadout: ({ mean, critical, wrong, right }) => `On average t is ${EN.num(mean, 2)}. With the threshold of the normal law, ${EN.num(hw.normalQuantile(hw.SIGNIFICANCE), 2)}, one would see a return that is not there in ${EN.pct1(wrong)} of the cases; with the right one, ${EN.num(critical, 2)}, in ${EN.pct1(right)}.`,
    powerIntro: [
      `How often does the test notice the pull when there is one? It depends on how many times the series has had the time to come back, that is on the length of the observation in units of 1/θ.`,
    ],
    points: (n) => `${EN.int(n)} observations`,
    powerTitle: (R) => `Share of OU recognized by the test (${EN.int(R)} series per point)`,
    powerTable: 'The power of the test',
    level: '5% level',
    length: (v) => `Length ${EN.plain(v)}/θ`,
    lengthCol: 'Length, in units of 1/θ',
    after: [
      `The two curves almost coincide: ${EN.int(hw.POWER_POINTS[0])} observations are worth as much as ${EN.int(hw.POWER_POINTS[1])} over the same duration. And "not rejected" does not mean "it is a GBM": it may mean that the series is too short to see a return.`,
    ],
  },
  tryGuess: {
    intro: [
      `A GBM (its logarithm) or an OU? Half and half, drawn at random, with the same noise. Look at the path and choose; then compare your answer with that of the test. The longer the duration with respect to 1/θ, the more the return shows.`,
    ],
    levels: { easy: `Easy, length ${hw.QUIZ_LEVELS.easy}/θ`, medium: `Medium, ${hw.QUIZ_LEVELS.medium}/θ`, hard: `Hard, ${hw.QUIZ_LEVELS.hard}/θ` },
    levelLabel: 'Difficulty',
    title: (round) => `Path ${EN.int(round)}: which process made it?`,
    path: 'The path to recognize',
    step: (i) => `Step ${EN.int(i)}`,
    value: 'value',
    question: 'It is a',
    next: 'Another path',
    ask: (p) => (p.played ? `Score: you ${EN.int(p.hits)} out of ${EN.int(p.played)}, the test ${EN.int(p.testHits)} out of ${EN.int(p.played)}.` : 'Choose: the process and the answer of the test will appear here.'),
    answer: ({ truth, theta, t, critical, test, guess, score }) => {
      const truthName = truth === 'ou' ? `an Ornstein-Uhlenbeck with θ = ${EN.plain(theta)}` : 'a geometric Brownian motion';
      return `${guess === truth ? 'Right' : 'Wrong'}: it was ${truthName}. The test: t = ${EN.num(t, 2)}, ${t < critical ? 'below' : 'above'} the threshold ${EN.num(critical, 2)}, so it says ${test === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'}${test === truth ? '' : ', and it is wrong'}. Score: you ${EN.int(score.hits)} out of ${EN.int(score.played)}, the test ${EN.int(score.testHits)} out of ${EN.int(score.played)}.`;
    },
    after: [
      `The test sees a return that is not there in 1 GBM out of ${EN.int(1 / hw.SIGNIFICANCE)}, and recognizes an OU with the power of the table above: with the hard paths it does little better than a coin. The eye is easily misled: even a walk without a pull seems to retrace its steps.`,
    ],
  },
  real: {
    names: { scans: 'SSH scans', ether: 'Price of Ethereum' },
    intro: [
      `Two daily series of ${EN.int(hw.SERIES_DAYS)} days, from ${dateEn(hw.seriesDate(0))} to ${dateEn(hw.seriesDate(hw.SERIES_DAYS - 1))}. The first counts the different IP addresses that tried port 22 (SSH) of the DShield sensors every day: the background noise of the Internet. The second is the price in dollars of Ethereum, the network of the keys of Homework #1. Of both we study the logarithms, with the day as the unit of time.`,
    ],
    sources: [
      { text: 'Scans: SANS Internet Storm Center, DShield, port 22, field "sources". Licence CC BY-NC-SA 4.0.', label: 'isc.sans.edu', href: 'https://isc.sans.edu/data/port/22' },
      { text: 'Price: Coin Metrics, Community Data, metric PriceUSD. Licence CC BY-NC 4.0.', label: 'github.com/coinmetrics', href: 'https://github.com/coinmetrics/data' },
    ],
    title: {
      scans: (model) => `Addresses per day on port 22, and the ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'} model`,
      ether: (model) => `Dollars for one ether, and the ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'} model`,
    },
    band: '95% band of the model',
    line: { ou: 'Estimated level', gbm: 'Estimated growth' },
    date: (iso) => dateEn(iso),
    inBand: (lo, hi) => `95% between ${lo} and ${hi}`,
    residualsTitle: (model) => `The residuals of the ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'} model, in standard deviations`,
    residuals: 'Residuals',
    normal: 'Normal law',
    residualTip: ({ from, to, count, total, expected }) => `Between ${EN.num(from, 2)} and ${EN.num(to, 2)}: ${EN.int(count)} days (${EN.pct1(count / total)}); the normal law expects ${EN.pct1(expected)}`,
    residualsNote: 'A residual is what the model does not foresee of the next day. If the model were right the bars would follow the curve.',
    readout: ({ key, model, inside, days, residuals }) => `${key === 'scans' ? 'Scans' : 'Ethereum'}, ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'} model: ${EN.pct1(inside)} of the ${EN.int(days)} days are in the 95% band. Residuals beyond 4 standard deviations: ${EN.int(residuals.beyond)}, against ${EN.num(residuals.expectedBeyond, 2)} expected from a normal law; kurtosis ${EN.num(residuals.kurtosis, 1)} instead of 3.`,
    tableTitle: 'The two series under the two models',
    cols: { quantity: 'Quantity' },
    rows: {
      sd: 'Standard deviation of the daily change of the logarithm',
      growth: 'Growth per day (standard error)',
      b: 'Estimated b',
      half: 'Half-life of a deviation, days',
      corrected: 'The same, without the bias of b',
      level: 'Estimated level',
      t: "Dickey and Fuller's statistic",
      p: 'p-value, from the simulation',
      insideOu: 'Days inside the OU band',
      insideGbm: 'Days inside the GBM band',
      box: 'Changes uncorrelated? Ljung and Box p-value',
      squares: 'Squares uncorrelated? Ljung and Box p-value',
      kurtosis: 'Kurtosis of the changes',
    },
    tableNote: 'The GBM band widens like √t, the OU one does not: a series that comes back always stays inside the first, and now and then leaves the second.',
    growth: (v, se) => `${EN.num(v, 5)} (${EN.num(se, 5)})`,
    none: 'no return',
    after: ({ scans, ether, p }) => [
      `The scans come back. t = ${EN.num(scans.t, 2)} is far below the threshold ${EN.num(scans.critical, 2)}${p.scans === null ? '' : ` (p = ${EN.p(p.scans)}, the smallest possible with this simulation)`}, and a deviation halves in ${EN.num(scans.ou.halfLife, 1)} days. OU is an approximation though: now and then comes a day that a normal law does not foresee, and the residuals are still correlated with one another (p = ${EN.p(scans.residuals.ou.box.p, scans.residuals.ou.box.log10p)}).`,
      `In the price no return shows. t = ${EN.num(ether.t, 2)} does not rule out the walk${p.ether === null ? '' : ` (p = ${EN.num(p.ether, 2)})`}. The daily changes show no correlation (p = ${EN.num(ether.residuals.gbm.box.p, 2)}), as GBM wants, but their squares do (p = ${EN.p(ether.residuals.gbm.squares.p, ether.residuals.gbm.squares.log10p)}): the agitated days come in groups, and a constant volatility is a simplification.`,
      `Two cautions. Not rejecting GBM does not prove it: with two years of data a very slow return would escape the test, as 1.6 says. And the line of the growth goes through the first and the last day by construction, because the estimated growth is their difference divided by the time: it is not a forecast.`,
    ],
  },
  limit: {
    blocks: [
      `We make n independent trials, and every trial can give one of some types of event. The counts of the types follow the multinomial law. Here the trials are very many and every type is rare: type i has probability λ_i/n, so its expected count stays λ_i even when n grows. When the types are more than one, "keeping λ fixed" means this: λ is the list of the expected counts, λ_1, ..., λ_r.`,
      `The result: in the limit the counts are Poisson variables, one per type, independent of one another. With one type only it is the limit of the binomial, that of the grid of coin tosses of Homework #9.`,
      `One remark. The probabilities must add up to 1, so there is also the outcome "none of these types", with probability 1 - Λ/n, where Λ = λ_1 + ... + λ_r. Its count is n minus all the others: it grows with n, and tends to no Poisson. The theorem is about the rare types.`,
    ],
  },
  statement: {
    blocks: [
      { bold: 'Theorem. Let N_1, ..., N_r be the counts of the rare types in n independent trials, with probabilities λ_1/n, ..., λ_r/n. For every choice of x_1, ..., x_r, as n → ∞ with the λ_i fixed, P(N_1 = x_1, ..., N_r = x_r) → Π_i e^(-λ_i) λ_i^(x_i)/x_i!. In the limit the counts are Poisson(λ_i), independent.' },
      { formulas: `s = x_1 + ... + x_r,   Λ = λ_1 + ... + λ_r

P_n(x) = n!/(x_1! ... x_r! (n - s)!) · Π_i (λ_i/n)^(x_i) · (1 - Λ/n)^(n - s)

       = Π_i λ_i^(x_i)/x_i!  ·  A  ·  B  ·  C

  A = n!/((n - s)! n^s) = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n)   →  1
  B = (1 - Λ/n)^n                                                  →  e^(-Λ)
  C = (1 - Λ/n)^(-s)                                               →  1

P_n(x)  →  e^(-Λ) Π_i λ_i^(x_i)/x_i!  =  Π_i [ e^(-λ_i) λ_i^(x_i)/x_i! ]` },
      `The three limits, one by one. A is the product of s - 1 factors, and s is fixed: their number does not grow with n, each tends to 1, so the product does too. For B we take the logarithm: n ln(1 - Λ/n) = -Λ - Λ²/(2n) - ... → -Λ. C is a fixed power of a number that tends to 1.`,
      `The last step shares e^(-Λ) = Π_i e^(-λ_i) among the types. The joint probability becomes a product of factors, each with one count only: it is the definition of independence, and every factor is a Poisson probability.`,
      `The proof does not change if the probabilities are not exactly λ_i/n, as long as n p_i → λ_i. And it holds for any set of counts, not just for one at a time: if the P_n converge one by one to a P that adds up to 1, then Σ_x |P_n(x) - P(x)| → 0 too (Scheffé's lemma). Indeed Σ_x (P(x) - P_n(x)) = 0, so the sum of the absolute values is twice the sum of the positive parts (P(x) - P_n(x))^+ alone: each tends to 0 and never exceeds P(x), which has sum 1.`,
    ],
  },
  transform: {
    blocks: [
      `The generating function G(z) = E[z_1^(N_1) ... z_r^(N_r)] holds the whole law: the coefficient of z_1^(x_1) ... z_r^(x_r) is the probability of those counts. For independent trials it is a product, and the limit can be read in one line.`,
      { formulas: `one trial:   worth z_i if type i comes out, 1 if none does
             (1 - Λ/n) + Σ_i (λ_i/n) z_i  =  1 + Σ_i λ_i (z_i - 1)/n

n trials:    G_n(z) = (1 + Σ_i λ_i (z_i - 1)/n)^n  →  exp(Σ_i λ_i (z_i - 1))
                    = Π_i e^(λ_i (z_i - 1))

one Poisson: E z^N = Σ_k e^(-λ) (λz)^k/k! = e^(-λ) e^(λz) = e^(λ(z - 1))` },
      `The limit is the product of the generating functions of r Poisson variables: Poisson again, independent again. That the convergence of the generating functions, for z_i between 0 and 1, gives that of the probabilities is the continuity theorem; the proof of 2.1 does not need it.`,
    ],
  },
  distance: {
    blocks: [
      `A limit says where one arrives, not how much is missing. To measure it we need a distance between the two laws. The total variation is the largest difference between the probabilities that the two give to the same event: TV(P, Q) = max_A |P(A) - Q(A)| = (1/2) Σ_x |P(x) - Q(x)|.`,
      { formulas: `the ratio depends only on the total s = x_1 + ... + x_r:
  P_n(x)/P(x) = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n) · (1 - Λ/n)^(n - s) · e^Λ

so the distance is the one between the totals:
  TV = (1/2) Σ_s |P(Bin(n, Λ/n) = s) - P(Poisson(Λ) = s)|

expanding the logarithm of the ratio, for large n:
  P_n(x)/P(x) - 1 ≈ (s - (s - Λ)²)/(2n)
  TV ≈ E|(N - Λ)² - N|/(4n),   N ~ Poisson(Λ)` },
      `Given the total, the two laws share it among the types in the same way (2.5): this is why the distance does not depend on how many types there are, but only on Λ. And it falls like 1/n.`,
      { bold: 'Theorem (Le Cam, 1960). TV ≤ Λ²/n.' },
      `Proof, by matching the two laws trial by trial. The multinomial total is the sum of n Bernoulli(p) variables, with p = Λ/n. A Poisson(Λ) is the sum of n independent Poisson(p). A Bernoulli(p) and a Poisson(p) are (1/2)(|1 - p - e^(-p)| + |p - p e^(-p)| + P(Poisson ≥ 2)) = p(1 - e^(-p)) ≤ p² apart, so they can be built on the same experiment so that they differ with probability at most p². The two sums differ only if at least one pair does: the probability is at most n p² = Λ²/n, and the distance between two laws never exceeds the probability that two variables with those laws differ.`,
      `Barbour and Hall (1984) improve the constant with another method, quoted here and not proved: TV ≤ (1 - e^(-Λ)) Λ/n. Finally the dependence: two multinomial counts have covariance -n (λ_i/n)(λ_j/n) = -λ_i λ_j/n, negative, because a trial used by one type is lost for the others. As n grows it vanishes too.`,
    ],
  },
  tryLimit: {
    intro: [
      `Every cell is a pair of counts: x events of the first type and y of the second. Drag the point to change the two expected counts (λ_1, λ_2), and the slider to change the number of trials. The map of the differences shows which pairs the multinomial makes more or less likely than the Poisson: the fuller the colour, the larger the difference. With many trials it empties.`,
    ],
    maps: { difference: 'Difference', multinomial: 'Multinomial', poisson: 'Two Poisson' },
    canvasLabel: 'Map of the probabilities of the two counts, with the point of the expected counts to drag',
    axes: { x: 'x', y: 'y' },
    handle: ([a, b]) => `λ = (${EN.plain(a)}, ${EN.plain(b)})`,
    cell: ({ x, y, multinomial, poisson, difference }) => `(${x}, ${y}): multinomial ${EN.sig(multinomial, 3)}, two Poisson ${EN.sig(poisson, 3)}, difference ${EN.sig(difference, 3)}`,
    more: 'More likely with the multinomial',
    less: 'More likely with the two Poisson',
    mean: 'Expected counts',
    probability: 'Probability',
    readout: ({ lambda, n, L, distance, first, barbourHall, leCam, correlation }) =>
      `n = ${EN.int(n)}, λ = (${EN.plain(lambda[0])}, ${EN.plain(lambda[1])}), Λ = ${EN.plain(L)}. Exact distance ${EN.sig(distance, 3)}; at first order ${EN.sig(first, 3)}; Barbour and Hall's bound ${EN.sig(barbourHall, 3)}, Le Cam's ${EN.sig(leCam, 3)}${leCam > 1 ? ' (above 1 it says nothing)' : ''}. Correlation between the two counts: ${EN.sig(correlation, 3)} with the multinomial, 0 with the two Poisson.`,
    lines: { exact: 'Exact distance', first: 'First order', barbourHall: "Barbour and Hall's bound", leCam: "Le Cam's bound" },
    distanceTitle: (lambda) => `The distance between the two laws with λ = (${EN.plain(lambda[0])}, ${EN.plain(lambda[1])}), as the trials grow`,
    trials: (n) => `n = ${EN.int(n)}`,
    distanceNote: 'Logarithmic axes: all the lines fall like 1/n. Drag the vertical line to change n.',
    tableTitle: 'The distance and its bounds',
    cols: { n: 'Trials n' },
    after: [
      `When n is at least ten times Λ the first-order estimate is less than 10% off. The two bounds are wider but ask for no computation: they are needed when the exact distance cannot be computed, for example if the trials have different probabilities.`,
    ],
  },
  samples: {
    intro: [
      `The formulas say that the distance goes to zero; do data notice it? For every n we simulate ${EN.int(hw.SAMPLES)} samples of ${EN.int(hw.VECTORS)} pairs of multinomial counts, and every time the chi-square test compares the table of the pairs with that of two independent Poisson. There is no need to draw all the trials, which get to ${EN.int(hw.SAMPLE_TRIALS[hw.SAMPLE_TRIALS.length - 1])}: those without events are skipped with a geometric jump.`,
    ],
    title: (s) => `Multinomial counts against two Poisson, λ = (${EN.plain(s.lambda[0])}, ${EN.plain(s.lambda[1])})`,
    cols: { n: 'Trials n', distance: 'Exact distance', correlation: 'Measured correlation', exact: 'Exact correlation', rejected: 'Samples that reject the Poisson' },
    readout: (s) => {
      const [a, b] = [s.rows[0], s.rows[s.rows.length - 1]];
      return `With ${EN.int(a.n)} trials the test tells the two laws apart in ${EN.pct1(a.rejected)} of the samples, with ${EN.int(b.n)} in ${EN.pct1(b.rejected)}: the promised share of errors is ${EN.pctPlain(hw.SIGNIFICANCE)}.`;
    },
    after: [
      `With few trials the test sees mostly the dependence: if one type took many events the other has few, and the correlation is negative. From about 100 trials on the rejections are those of a true hypothesis. It does not mean that the laws are equal: with n = 100 the distance is still ${EN.sig(hw.totalVariation(100, 3), 3)}, but ${EN.int(hw.VECTORS)} pairs are not enough to see it.`,
    ],
  },
  converse: {
    blocks: [
      `The link works the other way round too: starting from Poisson counts, the total leads back to the multinomial.`,
      { bold: 'Proposition. If N_1, ..., N_r are independent Poisson(λ_i), then, given the total N_1 + ... + N_r = s, the vector of the counts is multinomial with s trials and probabilities λ_i/Λ.' },
      { formulas: `the total is Poisson(Λ), as a sum of independent Poisson variables:

P(N = x | total s) = Π_i e^(-λ_i) λ_i^(x_i)/x_i!  ÷  e^(-Λ) Λ^s/s!
                   = s!/(x_1! ... x_r!) · Π_i (λ_i/Λ)^(x_i)

for example  λ = (2, 1),  x = (2, 1),  s = 3:
  two Poisson given the total ${EN.num(hw.poissonGivenTotal([2, 1], [2, 1]), 6)}     multinomial ${EN.num(hw.multinomialSplit([2, 1], [2, 1]), 6)}` },
      `It is also why in 2.3 the totals were enough. And it explains a practical use: in the logs of a server the attacks are counted, by type, over a huge number of requests. If every request is an attack on its own, with a small probability, the counts by type are almost independent Poisson variables, even without knowing how many requests went by.`,
      `It all rests on "on its own". The SSH scans of 1.7 do not respect this hypothesis: a Poisson has a variance equal to its mean, here the variance of the daily counts is ${EN.int(scansSummary().variance / scansSummary().mean)} times the mean. The addresses come in groups, for example when a campaign turns many machines on together, and a Poisson model would greatly underestimate the extreme days.`,
    ],
  },
  inequalities: {
    blocks: [
      `Of a random quantity we often know the mean and the variance, not the law. What can we say then about its extreme values? Markov's and Chebyshev's inequalities give an upper bound on their probability that always holds, whatever the law is. They cost little: one line of proof, and no hypothesis beyond a finite mean and a finite variance.`,
    ],
  },
  markov: {
    blocks: [
      { bold: 'Theorem (Markov). If X ≥ 0 has a finite mean, for every a > 0 we have P(X ≥ a) ≤ E X/a.' },
      { formulas: `X discrete, with values x_i ≥ 0 and probabilities p_i:

E X  =  Σ_i x_i p_i
     ≥  Σ_(i: x_i ≥ a) x_i p_i       the terms left out are x_i p_i ≥ 0
     ≥  Σ_(i: x_i ≥ a) a p_i         in those that stay x_i ≥ a
     =  a P(X ≥ a)` },
      `Only two inequalities, and two hypotheses are used: X ≥ 0 in the first, the threshold in the second. Without X ≥ 0 the theorem is false: if X is -1 or 1 with probability 1/2 the mean is 0, but P(X ≥ 1) = 1/2.`,
      `There is also a proof with a drawing. For X ≥ 0 the mean is an area: X = ∫_0^∞ 1{X ≥ t} dt, and taking the means E X = ∫_0^∞ P(X ≥ t) dt, the area under the curve t → P(X ≥ t). From 0 to a the curve stays at least P(X ≥ a), so under it lies the rectangle of base a and height P(X ≥ a). Its area, a P(X ≥ a), does not exceed that under the curve, E X. The chart under the masses, in the "Try it" box of 3.3, is this drawing.`,
    ],
  },
  chebyshev: {
    blocks: [
      { bold: 'Theorem (Chebyshev). If X has a finite mean μ and a finite variance σ², for every ε > 0 we have P(|X - μ| ≥ ε) ≤ σ²/ε². With ε = kσ: P(|X - μ| ≥ kσ) ≤ 1/k².' },
      { formulas: `it is Markov for Y = (X - μ)², which is always ≥ 0 and has mean σ²:

  |X - μ| ≥ ε   if and only if   Y ≥ ε²
  P(|X - μ| ≥ ε) = P(Y ≥ ε²) ≤ E Y/ε² = σ²/ε²

directly, for a discrete X:
  σ² = Σ_i (x_i - μ)² p_i ≥ Σ_(i: |x_i - μ| ≥ ε) (x_i - μ)² p_i ≥ ε² P(|X - μ| ≥ ε)` },
      `X may be negative: it is enough that the squared deviation is not. And it says nothing for k ≤ 1, because the bound is at least 1.`,
      `The weak law of large numbers follows at once. The mean of n independent values with variance σ² has variance σ²/n, so P(|X̄ - μ| ≥ ε) ≤ σ²/(nε²) → 0. It is the inequality used in Homework #3 for the error of the relative frequency.`,
    ],
  },
  equality: {
    blocks: [
      `The bounds cannot be improved if only those numbers are known, because for some laws they are reached.`,
      { formulas: `Markov,  mean m ≤ a:
  P(X = 0) = 1 - m/a,   P(X = a) = m/a
  E X = m,   P(X ≥ a) = m/a = E X/a

Chebyshev,  mean μ, standard deviation σ, k ≥ 1:
  P(X = μ) = 1 - 1/k²,   P(X = μ - kσ) = P(X = μ + kσ) = 1/(2k²)
  Var X = (kσ)²/k² = σ²,   P(|X - μ| ≥ kσ) = 1/k²` },
      `These are the only laws with equality in Markov: in the proof the two inequalities become equalities only if there is no mass between 0 and a, and none above a. To get a smaller bound one must know something more about the law: 3.5 deals with this.`,
    ],
  },
  tryMasses: {
    intro: [
      `A law on the points from 0 to 10. Drag the top of a bar to change its probability: the others are rescaled in proportion, so the sum stays 1. Drag the point on the axis to change the threshold. The ready-made examples include the two cases in which the bound is reached.`,
    ],
    names: { markov: 'Markov', chebyshev: 'Chebyshev' },
    presets: { decreasing: 'Decreasing', flat: 'Uniform', markov: 'Equality in Markov', chebyshev: 'Equality in Chebyshev' },
    presetsLabel: 'Examples',
    canvasLabel: 'Bars of the probabilities of the values from 0 to 10, to drag, with the threshold on the axis',
    threshold: (inequality, x, eps) => (inequality === 'markov' ? `a = ${EN.num(x, 2)}` : `μ + ε = ${EN.num(x, 2)}, ε = ${EN.num(eps, 2)}`),
    mass: (x, p) => `P(X = ${x}) = ${EN.num(p, 3)}`,
    masses: 'Below the threshold',
    beyond: { markov: 'From the threshold up', chebyshev: 'At least ε away from the mean' },
    mean: 'Mean',
    thresholdName: { markov: 'Threshold a', chebyshev: 'Thresholds μ ± ε' },
    readout: (f) => {
      const tight = Math.abs(f.bound - f.exact) < 1e-9 ? 'the bound is reached' : timesEn(f.bound, f.exact);
      if (f.inequality === 'markov') return `E X = ${EN.num(f.law.mean, 2)}. P(X ≥ ${EN.num(f.threshold, 2)}) = ${EN.num(f.exact, 3)}; the bound is E X/a = ${EN.num(f.bound, 3)}: ${tight}.${f.bound >= 1 ? ' A bound of 1 or more says nothing.' : ''}`;
      return `μ = ${EN.num(f.law.mean, 2)}, σ² = ${EN.num(f.law.variance, 2)}. P(|X - μ| ≥ ${EN.num(f.threshold, 2)}) = ${EN.num(f.exact, 3)}; the bound is σ²/ε² = ${EN.num(f.bound, 3)}: ${tight}.${f.bound >= 1 ? ' A bound of 1 or more says nothing.' : ''}`;
    },
    survivalTitle: { markov: 'The mean is the area under the curve, and the rectangle fits in it', chebyshev: 'The same for (X - μ)², whose mean is σ²' },
    survivalAxes: { markov: { x: 't', y: 'P(X ≥ t)' }, chebyshev: { x: 't', y: 'P((X - μ)² ≥ t)' } },
    area: { markov: (v) => `Area under the curve: E X = ${EN.num(v, 2)}`, chebyshev: (v) => `Area under the curve: σ² = ${EN.num(v, 2)}` },
    rectangle: 'Rectangle: threshold times probability',
    corner: (f) => `Threshold ${EN.num(f.level, 2)}, probability ${EN.num(f.exact, 3)}: the rectangle has area ${EN.num(f.level * f.exact, 3)}, the curve ${EN.num(f.area, 3)}`,
    survivalTip: (t, s) => `t = ${EN.num(t, 2)}, probability ${EN.num(s, 3)}`,
    survivalNote: 'The inequality says that the rectangle lies under the curve. What is left between the two is what the bound wastes.',
    after: [
      `Try to remove all the waste. For Markov it can only be done by moving all the mass to 0 and to the threshold; any mass elsewhere adds area under the curve without raising the rectangle.`,
    ],
  },
  continuous: {
    intro: [
      `The optional part of the assignment. For laws with a density the two proofs stay the same, with integrals instead of sums.`,
    ],
    proofs: `Markov, X ≥ 0 with density f:
  E X = ∫_0^∞ x f(x) dx  ≥  ∫_a^∞ x f(x) dx  ≥  ∫_a^∞ a f(x) dx  =  a P(X ≥ a)

Chebyshev, X with density f, mean μ, variance σ²:
  σ² = ∫ (x - μ)² f(x) dx  ≥  ∫_(|x - μ| ≥ ε) (x - μ)² f(x) dx  ≥  ε² P(|X - μ| ≥ ε)

any law, discrete, continuous or mixed:
  a 1{X ≥ a} ≤ X   for X ≥ 0   →   a P(X ≥ a) ≤ E X`,
    general: [
      `The last line is the general proof. 1{X ≥ a} is 1 if X ≥ a and 0 otherwise: in the first case a ≤ X, in the second 0 ≤ X. The mean of 1{X ≥ a} is the probability P(X ≥ a), and taking the mean keeps the inequalities. The drawing of 3.1 holds for every law too: the curve t → P(X ≥ t) becomes continuous, and the rectangle always fits under it.`,
    ],
    laws: { uniform: 'Uniform on (0, 2)', exponential: 'Exponential', lognormal: 'Lognormal', pareto: 'Pareto', normal: 'Normal' },
    negative: 'The normal law takes negative values too: Markov cannot be applied. The chart shows Chebyshev.',
    aLabel: (a) => `a = ${EN.plain(a)}`,
    kLabel: (k) => `k = ${EN.plain(k)}`,
    title: (key, f) => {
      const name = { uniform: 'Uniform', exponential: 'Exponential', lognormal: 'Lognormal', pareto: 'Pareto', normal: 'Normal' }[key];
      return f.inequality === 'markov' ? `${name} law, mean 1: the probability beyond a = ${EN.plain(f.threshold)}` : `${name} law, mean 1: the probability more than ${EN.plain(f.k)} standard deviations away`;
    },
    axes: { x: 'x', y: 'density' },
    density: 'Density',
    tail: 'Probability beyond the threshold',
    tails: 'Probability far from the mean',
    mean: 'Mean',
    densityTip: (x, y) => `x = ${EN.num(x, 2)}, density ${EN.num(y, 3)}`,
    readout: (key, f) => {
      const bound = f.inequality === 'markov' ? `Markov's bound 1/a = ${EN.num(f.bound, 3)}` : `Chebyshev's bound 1/k² = ${EN.num(f.bound, 3)}`;
      const exact = f.inequality === 'markov' ? `P(X ≥ ${EN.plain(f.threshold)})` : `P(|X - 1| ≥ ${EN.num(f.threshold, 3)})`;
      return `${exact} = ${EN.sig(f.exact, 3)}; ${bound}: ${timesEn(f.bound, f.exact)}.`;
    },
    tailsTitle: { markov: "Markov's bound and the true probability, as the threshold grows (mean 1)", chebyshev: "Chebyshev's bound and the true probability, as the threshold grows" },
    bound: { markov: "Markov's bound, 1/a", chebyshev: "Chebyshev's bound, 1/k²" },
    level: { markov: (v) => `a = ${EN.num(v, 2)}`, chebyshev: (v) => `k = ${EN.num(v, 2)}` },
    tailsNote: 'Logarithmic scale. Where a line stops the probability is zero: the uniform, for example, ends at 2.',
    after: [
      `The distance from the bound depends on the tails. At 5 standard deviations from the mean Chebyshev gives 1/25: with the normal it is ${EN.int(hw.chebyshevBound(5) / hw.densityBeyond(hw.DENSITIES.normal, 5 * Math.sqrt(hw.DENSITIES.normal.variance)))} times the true probability, with the Pareto, which has heavy tails, ${EN.num(hw.chebyshevBound(5) / hw.densityBeyond(hw.DENSITIES.pareto, 5 * Math.sqrt(hw.DENSITIES.pareto.variance)), 1)}. A bound that holds for heavy tails too cannot be tight with light ones.`,
    ],
  },
  tighter: {
    intro: [
      `Who knows more can promise more. Three more pieces of information, three tighter bounds: looking at one side only, knowing the moment generating function, knowing that the density has one peak.`,
    ],
    cantelli: {
      statement: 'Theorem (Cantelli, 1928). On one side only, P(X - μ ≥ kσ) ≤ 1/(1 + k²) for every k > 0.',
      proof: [`Let Y = X - μ. For every u ≥ 0, if Y ≥ ε then Y + u ≥ ε + u > 0, so (Y + u)² ≥ (ε + u)². Markov on (Y + u)² gives P(Y ≥ ε) ≤ E(Y + u)²/(ε + u)² = (σ² + u²)/(ε + u)². The bound holds for every u: the best is the smallest, at u = σ²/ε, where it is σ²/(σ² + ε²). With ε = kσ it is 1/(1 + k²).`],
    },
    chernoff: {
      statement: 'Theorem (Chernoff, 1952). For every s > 0, P(X ≥ a) ≤ e^(-sa) E e^(sX). For the normal law, P(X - μ ≥ kσ) ≤ e^(-k²/2).',
      proof: [`X ≥ a is the same as e^(sX) ≥ e^(sa), and e^(sX) is positive: it is Markov again. Then one picks the best s. For the standard normal E e^(sZ) = e^(s²/2), so the bound is e^(s²/2 - sk), smallest at s = k. It falls exponentially, not like a power.`],
    },
    gauss: {
      statement: 'Theorem (Gauss, 1823). If the density has one peak, at ν, and τ² = E(X - ν)², then P(|X - ν| ≥ kτ) ≤ 4/(9k²).',
      proof: [
        `A density with one peak at ν is a mixture of uniform densities on intervals that have ν as an end: X - ν = U·Y, with U uniform on (0, 1) independent of Y. Given Y = y, the probability that |U y| exceeds a is 1 - a/|y| if |y| > a, otherwise 0. For every y > 0 we have (1 - a/y)^+ ≤ 4y²/(27a²), with equality at y = 3a/2, where (y - a)/y³ is largest. Taking the mean, P(|X - ν| ≥ a) ≤ 4 E Y²/(27a²); but τ² = E U² E Y² = E Y²/3, and 4τ²/(9a²) is left.`,
        `Vysochanskij and Petunin (1980) brought the same 4/(9k²) to the deviations from the mean, for k ≥ √(8/3), about ${EN.num(Math.sqrt(8 / 3), 2)}. It is the three-sigma rule without the normal law: beyond 3 standard deviations there is at most ${EN.pct1(hw.unimodalBound(3))}, if there is only one peak.`,
      ],
    },
    names: { chebyshev: 'Chebyshev, two sides', unimodal: 'One peak, two sides', normalTwo: 'Normal, exact, two sides', cantelli: 'Cantelli, one side', chernoff: 'Chernoff for the normal, one side', normalOne: 'Normal, exact, one side' },
    title: 'The probability at k standard deviations: bounds and normal law',
    note: 'Logarithmic scale. The dashed lines are the exact probabilities of the normal law, the continuous ones the bounds.',
    tableTitle: 'The same values at 1, 2, 3, 4 and 5 standard deviations',
    neededTitle: 'How many standard deviations it takes to promise at most α',
    alpha: 'α',
    after: [
      `To promise at most 1% Chebyshev needs ${EN.num(Math.sqrt(1 / 0.01), 1)} standard deviations, one peak ${EN.num(2 / (3 * Math.sqrt(0.01)), 1)}, the normal ${EN.num(hw.normalQuantile(0.995), 1)}. Who promises more asks for more: that there is one peak, or even that the law is normal. If the hypothesis is false the promise does not hold any more.`,
    ],
  },
  alarm: {
    intro: [
      `The inequalities at work. We want an alarm on the SSH scans of 1.7 that rings, when all is normal, at most on a certain share of the days. Seven rules, from the one that assumes least to the one that assumes most, learn the threshold from a period; the days that follow say whether the promise was kept.`,
    ],
    thresholds: `m and s: mean and standard deviation of the days learnt;   α: the share of alarms promised

Markov            m/α
Chebyshev         m + s/√α
Cantelli          m + s √(1/α - 1)
one peak          m + 2s/(3√α)
normal            m + z s,          z = the 1 - α quantile of the normal law
lognormal         like the normal, on the logarithms of the counts
quantile          the value that the days learnt exceeded in the share α`,
    training: { first: 'The first year', all: 'Both years' },
    title: (f) => `Scans per day and thresholds, with at most ${EN.pctPlain(f.alpha)} of false alarms promised`,
    learnt: 'Days learnt',
    later: 'Days that follow',
    rules: { markov: 'Markov', chebyshev: 'Chebyshev', cantelli: 'Cantelli', unimodal: 'One peak', normal: 'Normal', lognormal: 'Lognormal', quantile: 'Quantile' },
    needs: { markov: 'only the mean', chebyshev: 'mean and variance', cantelli: 'mean and variance', unimodal: 'mean, variance, one peak', normal: 'that the law is normal', lognormal: 'that the logarithms are normal', quantile: 'that the future is like the past' },
    dayTip: (date, x, above, total) => `${dateEn(date)}: ${EN.int(x)} addresses; above ${above === 1 ? 'one threshold' : `${above} thresholds`} out of ${total}`,
    tableTitle: (f) => `The thresholds, learnt on ${EN.int(f.days)} days`,
    cols: { rule: 'Rule', needs: 'What it needs', threshold: 'Threshold', learnt: (n) => `Alarms in the ${EN.int(n)} days learnt`, later: (n) => (n ? `Alarms in the next ${EN.int(n)}` : 'Alarms later') },
    count: (k, n) => `${EN.int(k)} (${EN.pct1(k / n)})`,
    readout: (f) => {
      const row = (rule) => f.rows.find((r) => r.rule === rule);
      const after = f.laterDays ? ` In the next ${EN.int(f.laterDays)} days the alarms are ${EN.int(row('chebyshev').later)} with Chebyshev, ${EN.int(row('lognormal').later)} with the lognormal and ${EN.int(row('quantile').later)} with the quantile; a share of ${EN.pctPlain(f.alpha)} would be ${EN.num(f.alpha * f.laterDays, 0)}.` : '';
      return `Markov asks for ${EN.int(row('markov').threshold)} addresses, ${EN.num(row('markov').threshold / f.mean, 0)} times the mean; Chebyshev for ${EN.int(row('chebyshev').threshold)}; the quantile for ${EN.int(row('quantile').threshold)}.${after}`;
    },
    after: [
      `On the days learnt Markov, Chebyshev and Cantelli always keep the promise, by construction: they are the inequalities applied to the empirical law of those days, with s dividing by n. On the future the promise holds if the future follows the same law. In the second year it does not: there are more high days, and with α = ${EN.pctPlain(hw.ALARM_DEFAULT.alpha)} the lognormal threshold and that of the quantile ring ${EN.int(laterAlarms('lognormal'))} and ${EN.int(laterAlarms('quantile'))} times instead of the ${EN.num(hw.ALARM_DEFAULT.alpha * openingAlarm().laterDays, 0)} promised.`,
      `The price of caution is in the column of the thresholds: with Markov it takes a day with 1/α times the addresses of an average one before anybody notices. In practice one uses a tight threshold, recomputed often, or looks for a model that follows the level, like the OU of 1.7.`,
    ],
  },
  checks: {
    intro: "Every computation of this page is compared with an independent reference: the two generators with their C code; the simulations with a port of the same algorithms to Python; the moments, the errors and the distances with mpmath, at 40 digits, starting from other formulas; the estimates and the tests with NumPy and SciPy; the p-values of Kolmogorov and Smirnov with Steck's determinant, computed with 600 digits, because SciPy stops at six; the discrete laws with exact fractions. The checks are repeated now, in your browser.",
    summary: (ok, total) => `${ok} of ${total} checks passed`,
    details: (n) => `The ${n} checks, one by one`,
    cols: { check: 'Check', expected: 'Expected', actual: 'Obtained', result: 'Result' },
    groups: { generator: 'The generator', processes: 'The processes (1.1-1.4)', error: 'The error of the steps (1.5)', estimates: 'The estimates and the two series (1.6-1.7)', limit: 'From the multinomial to the Poisson (2)', inequalities: 'The inequalities (3)', laws: 'The laws of the tests' },
    ok: 'passed',
    failed: 'failed',
  },
  tests: {
    intro: [
      `The hypothesis tests of the page, at the ${EN.pctPlain(hw.SIGNIFICANCE)} level. The last column says what to expect. "Accept": the hypothesis is true by construction, and a rejection is an error of the first kind, which happens once in ${EN.int(1 / hw.SIGNIFICANCE)}. "Reject": it is false by construction. For the multinomial with ${EN.int(hw.SAMPLE_TRIALS[2])} trials or more the hypothesis is false, but by so little that ${EN.int(hw.VECTORS)} pairs of counts cannot tell: there too the outcome to expect is "accept". "Depends on the data": nobody knows the right answer, and this is the question being asked.`,
      `Where the same test is repeated many times, the share of rejections takes the place of the p-value: if the hypothesis is true it must be close to ${EN.pctPlain(hw.SIGNIFICANCE)}.`,
    ],
    cols: { subject: 'What', hypothesis: 'Null hypothesis', statistic: 'Statistic', p: 'p-value', verdict: `At ${EN.pctPlain(hw.SIGNIFICANCE)}`, expected: 'Expected' },
    rows: {
      gbmEnd: { subject: 'GBM, the final values (1.2)', hypothesis: 'follow the exact lognormal law' },
      gbmNoise: { subject: 'GBM, the noise of the first path (1.2)', hypothesis: 'follows the normal law N(0, 1)' },
      gbmBox: { subject: 'GBM, the same noise (1.2)', hypothesis: 'no correlation, up to 10 steps apart' },
      ouEnd: { subject: 'OU, the final values (1.3)', hypothesis: 'follow the exact normal law' },
      ouNoise: { subject: 'OU, the noise of the first path (1.3)', hypothesis: 'follows the normal law N(0, 1)' },
      ouBox: { subject: 'OU, the same noise (1.3)', hypothesis: 'no correlation, up to 10 steps apart' },
      gbmMany: { subject: 'GBM, the final values, repeated (1.4)', hypothesis: 'follow the exact lognormal law' },
      ouMany: { subject: 'OU, the final values, repeated (1.4)', hypothesis: 'follow the exact normal law' },
      scansWalk: { subject: 'SSH scans (1.7)', hypothesis: 'b = 1: no return to a level' },
      scansBox: { subject: 'SSH scans, the changes (1.7)', hypothesis: 'uncorrelated, up to 10 days' },
      scansSquares: { subject: 'SSH scans, the squared changes (1.7)', hypothesis: 'uncorrelated, up to 10 days' },
      etherWalk: { subject: 'Ethereum (1.7)', hypothesis: 'b = 1: no return to a level' },
      etherBox: { subject: 'Ethereum, the changes (1.7)', hypothesis: 'uncorrelated, up to 10 days' },
      etherSquares: { subject: 'Ethereum, the squared changes (1.7)', hypothesis: 'uncorrelated, up to 10 days' },
      limit: (n) => ({ subject: `Multinomial with ${EN.int(n)} trials, repeated (2.4)`, hypothesis: 'the pairs of counts are two independent Poisson' }),
    },
    statistic: { D: (v) => `D = ${v}`, Q: (v, df) => `Q = ${v}, χ²(${df})`, t: (v) => `t = ${v}` },
    many: (n) => `${EN.int(n)} repetitions`,
    share: (v) => `rejected in ${EN.pct1(v)} of the cases`,
    verdicts: { reject: 'rejected', accept: 'not rejected' },
    expected: { accept: 'accept', reject: 'reject', depends: 'depends on the data' },
    pending: 'The rows of the tests still being computed arrive as soon as they are ready.',
    after: [
      `The proof that the simulation is right is not in the single p-values, but in the shares of the repeated rows. The hypotheses on the real series stay open even when they are not rejected, as 1.7 says.`,
    ],
  },
  history: {
    intro: ['In red the milestones that the assignment names directly; the others are the context.'],
    items: [
      { year: '1713', title: 'Jakob Bernoulli: the law of large numbers', text: 'In the "Ars conjectandi", published after his death, he proves that the relative frequency approaches the probability. With Chebyshev, a century and a half later, the same law will fit in one line.' },
      { year: '1823', title: 'Gauss: one peak', text: 'In the "Theoria combinationis observationum", written to justify least squares, he proves the bound 4/(9k²) for errors with one peak: the inequality of 3.5.' },
      { year: '1837', title: 'Poisson: the law of rare events', task: true, text: 'In the "Recherches sur la probabilité des jugements" he obtains his law as the limit of the binomial with many trials and a small probability: part 2 with one type only.' },
      { year: '1853-1867', title: 'Bienaymé and Chebyshev', task: true, text: 'Bienaymé proves the inequality in 1853, in a note on least squares; Chebyshev finds it again in 1867, and in 1874 acknowledges that Bienaymé came first. The one on the mean alone carries the name of Andrey Markov, a student of Chebyshev, but it was already in the works of the master.' },
      { year: '1900', title: 'Bachelier: prices as random motion', text: 'In his thesis, "Théorie de la spéculation", he describes the prices of the Paris stock exchange with a Brownian motion, five years before Einstein. His price can become negative: the multiplicative one of 1.2 will come later.' },
      { year: '1905-1908', title: 'Einstein and Langevin', text: 'Einstein explains Brownian motion with the collisions of molecules, and predicts how far a particle goes: the square of the distance grows like the time. In 1908 Langevin writes the equation with friction, the same as that of 1.3 for the speed.' },
      { year: '1923', title: 'Wiener: the process, mathematically', text: 'He builds Brownian motion as a law on continuous functions: that of 1.1, which today carries his name.' },
      { year: '1928', title: 'Cantelli: one side only', text: 'He presents at the Congress of mathematicians in Bologna the inequality for deviations in one direction, the first of 3.5.' },
      { year: '1930', title: 'Uhlenbeck and Ornstein', task: true, text: "They solve Langevin's equation for the speed of a particle: normal at every instant, with a memory that fades exponentially. It is the process of 1.3." },
      { year: '1931', title: 'Gibrat: proportional growth', text: 'Firms grow by random percentages that do not depend on their size, so their size becomes lognormal: the same multiplicative mechanism as in 1.2.' },
      { year: '1944-1951', title: 'Itô: calculus with chance', text: 'He defines the integral with respect to Brownian motion and the rule (dW)² = dt, which in 1.2 makes the typical path grow at the rate μ - σ²/2.' },
      { year: '1951', title: 'Donsker: the limit for the whole path', text: 'The random walk, rescaled, becomes Brownian motion as a whole path, not only instant by instant: the theorem that 1.1 quotes.' },
      { year: '1952', title: 'Chernoff: exponential bounds', text: 'Markov applied to e^(sX), with the best s, gives bounds that fall exponentially: the tools with which the guarantees of randomized algorithms are proved today.' },
      { year: '1955-1974', title: 'Maruyama and Milstein: simulating the equations', text: 'Maruyama proves that the step-by-step simulation converges to the solution; Milstein, in 1974, adds the term that takes the error from order 1/2 to order 1.' },
      { year: '1959-1973', title: 'Osborne, Samuelson, Black, Scholes and Merton', task: true, text: 'Osborne and Samuelson describe prices with geometric Brownian motion; in 1973 Black, Scholes and Merton derive the price of options from it. Their formulas use a constant volatility, the hypothesis that 1.7 calls into doubt.' },
      { year: '1960-1984', title: 'How close the Poisson is', text: 'Le Cam proves the bound Λ²/n in 1960, McDonald studies the multinomial in 1980, Barbour and Hall find in 1984 the constant (1 - e^(-Λ))Λ: the bounds of 2.3.' },
      { year: '1977', title: 'Vasicek: interest rates', text: 'He uses the Ornstein-Uhlenbeck process for interest rates, which tend to come back to a normal level. Like all the processes of 1.3, it can become negative.' },
      { year: '1979-2010', title: 'Dickey and Fuller: the test of the walk', text: "They find the law of the t statistic when there is no return, different from Student's. In 2010 MacKinnon publishes its thresholds with more decimals, those used in 1.6." },
      { year: '1980', title: 'Vysochanskij and Petunin: the three-sigma rule', text: "They extend to the deviations from the mean Gauss's bound, which held around the peak. With one peak, beyond 3 standard deviations there is less than 5%." },
    ],
    after: [
      'Three centuries, two ideas. One is a sum of small random steps, which becomes Brownian motion, then prices and speeds. The other is the most cautious answer possible when only one or two numbers of the law are known.',
    ],
  },
  conclusion: {
    paras: ({ gbm, ou, samples, checks, scans, ether, alarms }) => {
      const row = (rule) => alarms.rows.find((r) => r.rule === rule);
      const [few, many] = [samples.rows[0], samples.rows[2]];
      return [
        `The loop of Homework #9 stayed the same: only the line of the increment changed. With an increment proportional to the value geometric Brownian motion is born; with one that pulls towards a level, the Ornstein-Uhlenbeck process. The steps used are exact, and 1.4 puts it to the test by counting how often the test rejects.`,
        `The paths differ in everything that matters. At time ${EN.plain(hw.HORIZON)} the variance of GBM is ${EN.sig(hw.GBM.variance(hw.HORIZON, gbm.sim.params), 3)} and keeps growing; that of OU is ${EN.sig(hw.OU.variance(hw.HORIZON, ou.sim.params), 3)} and has already stopped. GBM remembers every shove, OU forgets half of it every ${EN.sig(hw.halfLife(ou.sim.params.theta), 2)} units of time. One path is enough to tell them apart, if it is long enough: the SSH scans come back to their level (t = ${EN.num(scans.t, 2)}), for the price of Ethereum the test sees no return (t = ${EN.num(ether.t, 2)}, threshold ${EN.num(ether.critical, 2)}).`,
        `With rare types and many trials the multinomial becomes a product of independent Poisson laws, and the distance falls like 1/n. With ${EN.int(few.n)} trials the test tells the two laws apart in ${EN.pct1(few.rejected)} of the samples, with ${EN.int(many.n)} in ${EN.pct1(many.rejected)}, as if they were the same.`,
        `Markov and Chebyshev are proved in two lines, hold for every discrete, continuous or mixed law, and cannot be improved without knowing more. The field test showed their price and their worth: in the second year of scans Chebyshev's threshold gave ${EN.int(row('chebyshev').later)} alarms, the one learnt from the past ${EN.int(row('quantile').later)} instead of the ${EN.num(alarms.alpha * alarms.laterDays, 0)} promised.`,
        `The ${EN.int(checks.total)} checks against independent references are ${checks.ok === checks.total ? 'all passed' : `passed in ${EN.int(checks.ok)} cases`}.`,
      ];
    },
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English: after extracting the archive it opens with a double click on index.html, even offline. With node homework10.js it prints the checks and the numbers of the three parts in the terminal; the options that change the simulations are in the README.',
    contents: 'Contents: index.html, style.css, homework10.js (computations, charts and command line), app.js (interface and texts), README.txt.',
    zip: 'Download homework10',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'Geometric Brownian motion and Ornstein-Uhlenbeck, from the multinomial to the Poisson, Markov and Chebyshev',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
  },
};

const HW10_TEXTS = { it, en };

return { HW10_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw10/standalone/app.js
// L'interfaccia del programma scaricabile dell'Homework #10, in JavaScript
// puro: niente React, niente dipendenze. La build
// (build/homework-standalone.js) la unisce al kit dei grafici, a view.js e a
// texts.js in un unico app.js, uno script classico che si apre anche da
// file:// con un doppio clic su index.html.
//
// Come la pagina del sito (Homework10.jsx) e' un lettore: ogni sezione e'
// descritta in view.js come una lista di blocchi, uguale per tutti e due, e
// questo file sa soltanto come si mostra ogni tipo di blocco. Quando un
// modello cambia (un cursore, una simulazione finita) i blocchi della sezione
// si confrontano con quelli sullo schermo per chiave: chi c'e' gia' si
// aggiorna dov'e', senza perdere il fuoco ne' lo zoom, chi non serve piu' se
// ne va, chi e' nuovo prende il suo posto.
//
// Ogni testo entra nella pagina con textContent, mai come HTML.
const hw = Homework10;
const view = view$;
const { GUIDES } = guides$;
const { HW10_TEXTS } = texts$;
const kit = kitDom$;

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

const state = { lang: initialLanguage() };
let text = HW10_TEXTS[state.lang];

// i modelli di tutte le sezioni: i parametri non dipendono dalla lingua, e restano quando la pagina si ridisegna
const homework = view.createModels(kit.createModel);
// quello che nella pagina di adesso segue i modelli: si stacca prima di ridisegnarla
let following = [];

// what the reader hid in the legends: it outlives the charts, which are made again when the language changes
const kept = {};
const keep = (name) => {
  if (!kept[name]) kept[name] = new Set();
  return kept[name];
};

// ---------------------------------------------------------------------------
// DOM
// ---------------------------------------------------------------------------

/** h('p', { class: 'note', text: '...' }, child, ...): text always via textContent. */
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

const title = (id, level, label) => h(HEADINGS[level], { id, tabindex: -1, class: 'anchor', text: label });
const subtitle = (label) => h('p', { class: 'table-title' }, h('strong', { text: label }));

/** Puts new children into a node, releasing the charts and the controls of the old ones. */
function fill(node, ...children) {
  kit.releaseFigures(node);
  node.replaceChildren(...children.flat(Infinity).filter(Boolean));
}

/** A new text in a node, only when it differs: a live region announces what changes, not what stays. */
const say = (node, label) => {
  if (node.textContent !== label) node.textContent = label;
};

// ---------------------------------------------------------------------------
// I blocchi: make(block, page) costruisce { node, update(block)?, release()? }
// ---------------------------------------------------------------------------

/** A block that is drawn again from scratch when something in it changes; `content(block)` gives its children. */
const redrawn = (node, content) => (block) => {
  let now = null;
  const update = (next) => {
    const key = JSON.stringify(next);
    if (key === now) return;
    now = key;
    fill(node, content(next));
  };
  update(block);
  return { node, update };
};
const simple = (tag, attrs, content) => (block) => redrawn(h(tag, attrs), content)(block);

/** A chart of the kit: the same figure follows the data, the label, the animation and the lines to drag of its block. */
function makeFigure(block, page, { wide = true, table = null } = {}) {
  const node = kit.createFigure({
    label: block.title,
    draw: block.draw,
    data: block.data,
    palette: palette(),
    lib: hw,
    schedule: view.scheduleFrameJob,
    lang: state.lang,
    tip: block.tip || null,
    items: block.legend || null,
    note: block.note || null,
    link: block.link || null,
    keep: keep(`${page.section}/${block.key}`),
    table,
    wide,
    animation: block.animation || null,
    handles: block.handles || null,
    pending: !!block.pending,
    guide: GUIDES[block.guide],
  });
  return {
    node,
    update(next) {
      node.kit.setData(next.data);
      if (next.animation) node.kit.setAnimation(next.animation);
      if (next.handles) node.kit.setHandles(next.handles);
      node.kit.setTip(next.tip || null);
      node.kit.setLabel(next.title);
      node.kit.setNote(next.note || '');
      if (next.legend) node.kit.relabel(next.legend);
      node.kit.setPending(!!next.pending);
    },
  };
}

/** The charts of a block, one by one by their keys. */
function makeCharts(block, page) {
  const node = h('div', { class: 'charts' });
  const list = keyed(node, (figure) => makeFigure(figure, page, { wide: block.list.length === 1 }));
  list(block.list);
  return { node, update: (next) => list(next.list) };
}

/** A table of numbers: its box stays, its rows are written again. The parts of a chart that a legend can hide are marked on rows and columns (data-part). */
function makeTable(block) {
  const heading = h('strong');
  const table = h('table', { id: block.id || null, class: block.wide ? 'table compact wide-table' : 'table compact' });
  const note = h('p', { class: 'note' });
  const node = h('div', null, h('p', { class: 'table-title' }, heading), h('div', { class: 'scroll whole', tabindex: 0 }, table), note);
  let now = null;
  const update = (next) => {
    const key = JSON.stringify([next.title, next.headers, next.rows, next.note]);
    if (key === now) return false;
    now = key;
    say(heading, next.title);
    say(note, next.note || '');
    note.hidden = !next.note;
    table.replaceChildren(
      h('thead', null, h('tr', null, next.headers.map((c) => h('th', { scope: 'col', 'data-part': c.part, text: c.text })))),
      h('tbody', null, next.rows.map((r) => h('tr', { class: r.current ? 'is-current' : null, 'data-part': r.part }, r.cells.map((c, i) => h(c.head ? 'th' : 'td', { scope: c.head ? 'row' : null, 'data-part': next.headers[i].part, text: c.text }))))),
    );
    return true;
  };
  update(block);
  return { node, update };
}

/** A chart and the table its legend hides parts of. */
function makeLinked(block, page) {
  const figure = makeFigure(block.figure, page, { table: block.table.id });
  const table = makeTable(block.table);
  const node = h('div', null, h('div', { class: 'charts' }, figure.node), table.node);
  return {
    node,
    update(next) {
      figure.update(next.figure);
      if (table.update(next.table)) kit.hideParts(table.node, kit.partsOf(next.figure.legend, keep(`${page.section}/${next.figure.key}`)));
    },
  };
}

/** The handles to drag (attachHandlesEditor), with the zoom that leaves mouse and finger to them, and their legend. */
function makeEditor(block, page) {
  let now = block;
  let chart = null;
  const hidden = keep(`${page.section}/${block.key}`);
  const canvas = h('canvas', { class: `chart editor ${block.name}`, tabindex: 0, role: 'application', 'aria-label': block.label });
  const editor = hw.attachHandlesEditor(canvas, {
    ...block.setup,
    handles: block.handles,
    params: block.params,
    palette: palette(),
    decimal: text.fmt.decimal,
    hidden: kit.partsOf(block.legend, hidden),
    describe: (id, at) => now.describe(id, at),
    tip: (hit, at) => (now.tip ? now.tip(hit, at) : null),
    onChange: (at) => now.onChange(at),
    requestDraw: () => chart && chart.redraw(),
  });
  const source = kit.createSourceStage(canvas, editor, { palette: palette(), lib: hw, lang: state.lang, zoom: { drag: false, panKeys: 'shift' }, guide: GUIDES[block.guide] });
  chart = source.chart;
  return {
    node: h('div', null, source.stage, kit.legend(block.legend, (parts) => editor.setHidden(parts), hidden, palette(), (parts) => chart.setLight(parts))),
    update(next) {
      now = next;
      view.followBlock(editor, next);
    },
    release: () => editor.destroy(),
  };
}

/** Choices that are not the parameter of a model: their buttons stay the same, what they do follows the block. */
function makeButtons(block) {
  let now = block;
  const buttons = block.list.map((b, i) => h('button', { type: 'button', class: 'btn alt', text: b.label, onclick: () => now.list[i].run() }));
  const update = (next) => {
    now = next;
    next.list.forEach((b, i) => {
      if (b.pressed !== undefined) buttons[i].setAttribute('aria-pressed', String(b.pressed));
    });
  };
  update(block);
  return { node: h('div', { class: 'choices', role: 'group', 'aria-label': block.label || null }, block.label && h('span', { class: 'choices-label', text: block.label }), buttons), update };
}

/** The box that opens on request stays open or closed while what it holds changes. */
function makeDetails(block, page) {
  const inside = h('div');
  const list = keyed(inside, (b) => makeBlock(b, page));
  list(block.blocks);
  return { node: h('details', { class: block.kind === 'original' ? 'original' : 'details', open: !!block.open }, h('summary', { text: block.summary }), inside), update: (next) => list(next.blocks) };
}

const cellContent = (c) => {
  if (c.code) return h('code', { text: c.text });
  return c.label ? h('span', { 'aria-label': c.label, text: c.text }) : c.text;
};
const outcomeClass = (c) => (c.ok === undefined ? null : c.ok ? 'is-ok' : 'is-bad');
const CARDS = { words: 'table discussion', checks: 'table discussion', tests: 'table discussion summary summary-tests' };

const MAKERS = {
  paras: simple('div', null, (b) => b.list.map((t) => h('p', { text: t }))),
  bold: simple('p', null, (b) => h('strong', { text: b.text })),
  formulas: simple('pre', { tabindex: 0 }, (b) => document.createTextNode(b.text)),
  note: simple('p', { class: 'note' }, (b) => document.createTextNode(b.text)),
  pending: simple('p', { class: 'note pending', role: 'status' }, (b) => document.createTextNode(b.text)),
  subtitle: simple('div', null, (b) => subtitle(b.text)),
  quote: simple('blockquote', { lang: 'en' }, (b) => h('ul', null, b.items.map((t) => h('li', { text: t })))),
  sources: simple('ul', { class: 'note' }, (b) => b.items.map((s) => h('li', null, `${s.text} `, h('a', { href: s.href, target: '_blank', rel: 'noopener noreferrer', text: s.label })))),
  timeline: simple('ol', { class: 'timeline' }, (b) => b.items.map((e) => h('li', { class: e.task ? 'is-task' : 'is-context' }, h('span', { class: 'year', text: e.year }), h('div', null, h('strong', { text: e.title }), h('p', { text: e.text }))))),
  caption: (block) => {
    const strong = h('strong', { text: block.text });
    return { node: h('div', { class: 'caption line', 'aria-live': 'polite' }, h('p', null, strong)), update: (next) => say(strong, next.text) };
  },
  check: (block) => {
    const strong = h('strong', { text: block.text });
    const node = h('p', { class: block.ok ? 'check is-ok' : 'check is-bad' }, strong);
    return {
      node,
      update(next) {
        node.className = next.ok ? 'check is-ok' : 'check is-bad';
        say(strong, next.text);
      },
    };
  },
  controls: (block) => ({ node: kit.modelControls(homework.models[block.model], block.list, state.lang) }),
  buttons: makeButtons,
  charts: makeCharts,
  linked: makeLinked,
  table: makeTable,
  editor: makeEditor,
  details: makeDetails,
  // words: on phones each row becomes a card, with the name of the column before every cell
  cards: (block) =>
    simple('table', { class: CARDS[block.kind] }, (b) => [
      h('thead', null, h('tr', null, b.headers.map((x) => h('th', { scope: 'col', text: x })))),
      h('tbody', null, b.rows.map((r) => h('tr', { class: r.rejected ? 'is-rejected' : null }, r.cells.map((c, i) => h(c.head ? 'th' : 'td', { scope: c.head ? 'row' : null, 'data-label': b.headers[i], class: outcomeClass(c) }, cellContent(c)))))),
    ])(block),
};

const makeBlock = (block, page) => MAKERS[block.type](block, page);

/**
 * The blocks inside a node, followed by their keys: the function it returns
 * takes the new list, updates where they are the blocks already there, takes
 * away those that are gone and puts the new ones in their places. The order
 * of the blocks that stay never changes.
 */
function keyed(parent, make) {
  const shown = new Map();
  return (list) => {
    const wanted = new Set(list.map((b) => b.key));
    for (const [key, item] of [...shown]) {
      if (wanted.has(key)) continue;
      const holder = h('div', null, item.node);
      kit.releaseFigures(holder);
      if (item.release) item.release();
      holder.remove();
      shown.delete(key);
    }
    let before = null;
    for (const block of list) {
      let item = shown.get(block.key);
      if (item) {
        if (item.update) item.update(block);
      } else {
        item = make(block);
        shown.set(block.key, item);
        if (before) before.after(item.node);
        else parent.prepend(item.node);
      }
      before = item.node;
    }
  };
}

// ---------------------------------------------------------------------------
// Le sezioni
// ---------------------------------------------------------------------------

/** A section: its title and its blocks, which follow the models it uses. */
function sectionNodes(section) {
  const holder = h('div');
  const list = keyed(holder, (block) => makeBlock(block, { section: section.key }));
  const store = view.joinModels(homework.models, section.uses);
  const draw = () => list(view.blocksOf(section, store.get(), { text, set: homework.set }));
  draw();
  following.push(store.subscribe(draw));
  const nodes = [title(section.id, section.level, text.sections[section.key]), holder];
  return view.isTry(section) ? h('div', { class: 'try' }, nodes) : nodes;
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
  const followTitle = () => {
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
    requestAnimationFrame(followTitle);
  };
  requestAnimationFrame(followTitle);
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
  document.title = 'Homework #10 - Statistics';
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
  text = HW10_TEXTS[state.lang];
  renderChrome();
  following.forEach((stop) => stop());
  following = [];
  fill(
    document.getElementById('app'),
    view.GROUPS.map((group) => h('section', { class: 'section' }, group.map(sectionNodes))),
    toTopButton(),
  );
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
  // le simulazioni partono dopo il primo disegno della pagina, una alla volta
  setTimeout(homework.start, 50);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
})();
