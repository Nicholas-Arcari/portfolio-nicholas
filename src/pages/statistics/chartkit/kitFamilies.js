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
import { GEOMETRY } from './kitMorph.js';

const finite = (v) => typeof v === 'number' && Number.isFinite(v);
const unique = (list) => [...new Set(list.filter(Boolean))];
const none = () => false;

/** The special point of a list of points [x, y] (or null): the highest, the lowest, the first or the last. */
export function special(points, goal) {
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
export const FAMILIES = Object.freeze({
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
export const familyOf = (map, draw) => FAMILIES[(map && map.get(draw)) || 'whole'] || WHOLE;

/**
 * The family of a canvas that draws itself (kitSource.js): a source that says
 * of which `kind` its drawing is, and gives the data of it as it is now
 * (data()), has the parts and the curves of that family; any other one is a
 * drawing with no parts.
 */
export function familyOfSource(source) {
  const base = (source.data && FAMILIES[source.kind]) || WHOLE;
  if (base === WHOLE) return WHOLE;
  return Object.freeze({ ...base, parts: () => base.parts(source.data()), names: () => base.names(source.data()), bare: (d) => ({ ...d, bare: true }), trace: (data, part) => base.trace(source.data(), part), place: (data, goal, part) => base.place(source.data(), goal, part) });
}
