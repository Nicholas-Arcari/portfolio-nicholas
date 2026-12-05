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
import * as hw from '../homework9.js';
import * as view from '../view.js';
import { HW9_TEXTS, originalAssignment } from '../texts.js';
import * as kit from '../../chartkit/kitDom.js';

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
// il processo scelto: la traiettoria e i risultati dei calcoli lunghi, con la chiave dei loro parametri
let path = null;
const runs = { reps: { key: null, value: null, progress: null }, methods: { key: null, value: null, progress: null }, lilliefors: { key: null, value: null, progress: null } };
// i flussi della 1.6
let streams = null;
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

/** h('p', { class: 'note', text: '...' }, child, ...): text always via textContent. */
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = value;
    else if (key === 'style') Object.assign(el.style, value);
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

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

// what the reader hid in the legends of the charts that are built again (another choice, a slider)
const kept = {};
const keep = (name) => {
  if (!kept[name]) kept[name] = new Set();
  return kept[name];
};

/**
 * A chart (chartkit/kitDom.js): drawn by homework9.js, with its legend
 * (`items`), its label under the pointer, the table tied to it (`link`),
 * zoom, and the player of an `animation`. `keep` is the set of hidden
 * items that outlives the chart.
 */
function figure(label, draw, chartData, { wide = false, tip = null, items = null, note: noteText = null, link = null, table: tableId = null, keep: hiddenItems = null, animation = null, handles = null } = {}) {
  return kit.createFigure({ label, draw, data: chartData, palette: palette(), lib: hw, schedule: view.scheduleFrameJob, lang: state.lang, tip, items, note: noteText, link, table: tableId, keep: hiddenItems, wide, animation, handles });
}

/** Redraws a chart in place, with new data, label and tip, without replacing its canvas. */
function refreshFigure(fig, label, chartData, tip) {
  fig.kit.setData(chartData);
  fig.kit.setTip(tip);
  fig.kit.setLabel(label);
}

/** Replaces the content of a region, releasing the charts it contained and their labels. */
function fill(region, ...nodes) {
  if (!region) return;
  kit.releaseFigures(region);
  region.replaceChildren(...nodes.flat(Infinity).filter((n) => n !== null && n !== undefined && n !== false));
}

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

/** A choice among a few values: the pressed button is the active one. */
function choices(label, options, value, onChange) {
  const buttons = options.map(([key, name]) => h('button', { type: 'button', class: 'btn alt', 'aria-pressed': String(key === value), text: name, onclick: () => pick(key) }));
  function pick(key) {
    options.forEach(([k], i) => buttons[i].setAttribute('aria-pressed', String(k === key)));
    onChange(key);
  }
  return h('div', { class: 'choices', role: 'group', 'aria-label': label }, h('span', { class: 'choices-label', text: label }), buttons);
}

/** A slider on indices from 0 to max; label(text) changes its label. */
function slider(id, label, max, value, onChange) {
  const labelEl = h('label', { for: id, text: label });
  const input = h('input', { id, type: 'range', min: 0, max, step: 1, value, 'aria-valuetext': label, oninput: (e) => onChange(Number(e.target.value)) });
  return {
    el: h('div', { class: 'slider' }, labelEl, input),
    input,
    label(textLabel) {
      labelEl.textContent = textLabel;
      input.setAttribute('aria-valuetext', textLabel);
    },
  };
}

/** A choice from a long list (the streams of the laboratory, the variables of NSL-KDD). */
function select(id, label, options, value, onChange) {
  return h(
    'div',
    null,
    h('label', { for: id, text: label }),
    h('select', { id, onchange: (e) => onChange(e.target.value) }, options.map(([key, name]) => h('option', { value: key, text: name, selected: String(key) === String(value) }))),
  );
}

const SECTION_CLASS = 'section';

// ---------------------------------------------------------------------------
// I calcoli lunghi, a fette di pochi millisecondi
// ---------------------------------------------------------------------------

/**
 * Runs a generator of the library a little at a time and keeps its result
 * in runs[name] with the key of its parameters: a run with the same key is
 * not done twice (a change of language keeps the results), a new key stops
 * the old run.
 */
function runSteps(name, key, make, onChange) {
  const run = runs[name];
  if (run.key === key && (run.value || run.timer)) return;
  clearTimeout(run.timer);
  Object.assign(run, { key, value: null, progress: null, timer: 0 });
  let steps = null;
  const tick = () => {
    if (run.key !== key) return;
    if (!steps) steps = make();
    const end = performance.now() + 12;
    let step = steps.next();
    while (!step.done && performance.now() < end) step = steps.next();
    if (run.key !== key) return;
    if (step.done) {
      run.value = step.value;
      run.progress = null;
      run.timer = 0;
    } else {
      run.progress = step.value;
      run.timer = setTimeout(tick, 0);
    }
    onChange();
  };
  run.timer = setTimeout(tick, 0);
}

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
  runSteps('reps', key, () => hw.replicationSteps({ lambda, T, R }), () => {
    updateArrival();
    if (runs.reps.value) {
      updateCounts();
      updateTests();
      updateConclusion();
    }
  });
  runSteps('methods', key, () => view.methodRowSteps({ lambda, T, R }), () => {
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
  const repsChoices = () => choices(S.repetitionsLabel(hw.REPETITIONS[c.R]), hw.REPETITIONS.map((v, i) => [i, F.int(v)]), c.R, (v) => {
    set({ R: v });
    repsBox.replaceChildren(repsChoices());
  });
  repsBox.append(repsChoices());
  return [
    lambda.el,
    horizon.el,
    repsBox,
    choices(S.methodLabel, hw.METHODS.map((m) => [m, text.names.methods[m]]), c.method, (method) => set({ method })),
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
    charts(figure(S.pathTitle(lambda, T, N.methods[state.process.method]), hw.drawPlane, chartData, { wide: true, tip: view.tips.path(path.arrivals, text.tips), items: view.legends.path(text), keep: keep('path'), note: S.pathNote, animation: view.pathAnimation(path.arrivals, lambda, T, { decimal: F.decimal, names }) })),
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
  refreshFigure(f.path, T.pathTitle(lambda), c.path, view.tips.path(snap.arrivals, text.tips));
  refreshFigure(f.gaps, T.gapsTitle(lambda), c.gapsChart, view.tips.bar(c.gapsChart, text.tips));
  refreshFigure(f.counts, T.countsTitle(lambda), c.countsChart, view.tips.count(c.countsChart, (k) => hw.poissonPmf(k, c.mu), text.tips));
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
  const play = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(s.playing), text: s.playing ? T.pause : T.play, onclick: () => {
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
    path: figure(T.pathTitle(lambda), hw.drawPlane, c.path, { wide: true, tip: view.tips.path(snap.arrivals, text.tips), items: view.legends.path(text), keep: keep('live-path') }),
    gaps: figure(T.gapsTitle(lambda), hw.drawHistogram, c.gapsChart, { tip: view.tips.bar(c.gapsChart, text.tips), items: view.legends.liveGaps(text), keep: keep('live-gaps') }),
    counts: figure(T.countsTitle(lambda), hw.drawHistogram, c.countsChart, { tip: view.tips.count(c.countsChart, (k) => hw.poissonPmf(k, c.mu), text.tips), items: view.legends.liveCounts(text), keep: keep('live-counts') }),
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
    choices(T.speedLabel, view.LIVE_SPEEDS.map((v, i) => [i, `${F.int(v)}×`]), s.speed, (v) => {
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
      figure(I.histTitle(lambda), hw.drawHistogram, hist, { tip: view.tips.bar(hist, text.tips), items: view.legends.gaps(text), keep: keep('gaps') }),
      figure(I.ecdfTitle(lambda), hw.drawPlane, ecdf.data, { tip: view.tips.ecdf(ecdf.sorted, cdf, text.tips), items: view.legends.ecdf(text, '1 - e^(-λx)'), keep: keep('gaps-ecdf') }),
      figure(I.qqTitle(lambda), hw.drawPlane, qq.data, { tip: view.tips.qq(qq, text.tips), items: view.legends.qq(text), keep: keep('gaps-qq') }),
      path.memory && figure(I.memoryTitle(lambda), hw.drawLineChart, view.memoryData(path.memory, F.decimal), { tip: view.tips.memory(path.memory, F, text.tips), items: view.legends.memory(text, lambda, F), keep: keep('memory') }),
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

function updateArrival() {
  const A = text.arrival;
  const F = text.fmt;
  const N = text.names;
  const { lambda, R } = processNow();
  const k = state.k;
  const reps = repsFacts();
  const head = [
    theorem(A.theorem),
    paras(A.proofs),
    formulas(A.formulas),
    h('p', { text: A.intro(R) }),
    choices(A.orderLabel, hw.ORDERS.map((v) => [v, `k = ${v}`]), k, (v) => {
      state.k = v;
      updateArrival();
      updateTests();
    }),
  ];
  if (!reps) {
    const run = runs.reps;
    fill(regions.arrival, head, pending(run.progress && run.key === processKey() ? text.simulation.running(run.progress.done, R) : text.ui.computing));
    return;
  }
  const index = hw.ORDERS.indexOf(k);
  const order = reps.orders[index];
  const times = reps.reps.times[index];
  const cdf = (t) => hw.gammaCdf(t, k, lambda);
  const hist = view.orderHistogramData(times, k, lambda, F.decimal);
  const ecdf = view.ecdfData(times, cdf, { decimal: F.decimal, names: { x: N.tk(k), y: N.ecdfY } });
  fill(
    regions.arrival,
    head,
    charts(
      figure(A.histTitle(k, lambda, R), hw.drawHistogram, hist, { tip: view.tips.bar(hist, text.tips), items: view.legends.order(text, k), keep: keep('order') }),
      figure(A.ecdfTitle(k, lambda), hw.drawPlane, ecdf.data, { tip: view.tips.ecdf(ecdf.sorted, cdf, text.tips), items: view.legends.ecdf(text, `P(Gamma(${k}, λ) ≤ t)`), keep: keep('order-ecdf') }),
    ),
    caption(A.result(order, lambda)),
    subtitle(A.tableTitle(R)),
    table(
      'compact num wide-table',
      ['k', 'mean', 'theoryMean', 'variance', 'theoryVariance', 'D', 'p'].map((c) => A.cols[c]),
      reps.orders.map((o) => ({ class: o.k === k ? 'is-marked' : null, cells: [{ head: true, text: String(o.k) }, { text: F.num(o.mean, 4) }, { text: F.num(o.theoryMean, 4) }, { text: F.num(o.variance, 4) }, { text: F.num(o.theoryVariance, 4) }, { text: F.num(o.ks.D, 4) }, { text: F.p(o.ks.p, o.ks.log10p) }] })),
    ),
    h('p', { text: A.multiple(reps.orders) }),
  );
}

// ---------------------------------------------------------------------------
// 1.5 I conteggi
// ---------------------------------------------------------------------------

function updateCounts() {
  const C = text.counts;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T, R } = processNow();
  const mu = lambda * T;
  const reps = repsFacts();
  const shares = Float64Array.from(path.arrivals, (t) => t / T);
  const uniformCdf = (u) => Math.min(1, Math.max(0, u));
  const uniform = shares.length >= 3 ? view.ecdfData(shares, uniformCdf, { x0: 0, x1: 1, decimal: F.decimal, names: { x: N.share, y: N.ecdfY } }) : null;
  const counts = reps ? view.countsData(reps.reps.counts, mu, F.decimal) : null;
  fill(
    regions.counts,
    theorem(C.theorem),
    h('p', { text: C.proof }),
    theorem(C.uniformTheorem),
    h('p', { text: C.uniformProof }),
    formulas(C.formulas),
    h('p', { text: C.tests }),
    charts(
      counts && figure(C.countsTitle(lambda, T, R), hw.drawHistogram, counts, { tip: view.tips.count(counts, (k) => hw.poissonPmf(k, mu), text.tips), items: view.legends.counts(text), keep: keep('counts') }),
      uniform && figure(C.uniformTitle(path.arrivals.length, T), hw.drawPlane, uniform.data, { tip: view.tips.ecdf(uniform.sorted, uniformCdf, text.tips), items: view.legends.ecdf(text, 'F(u) = u'), keep: keep('uniform') }),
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
      figure(B.countsTitle(grid.n, p, grid.R), hw.drawHistogram, counts, { tip: view.tips.count(counts, (k) => hw.poissonPmf(k, grid.mu), text.tips), items: view.legends.gridCounts(text), keep: keep('grid-counts') }),
      gaps && figure(B.gapsTitle(grid.dt), hw.drawPlane, gaps.data, { tip: view.tips.ecdf(gaps.sorted, cdf, text.tips), items: view.legends.ecdf(text, '1 - e^(-λx)'), keep: keep('grid-gaps') }),
    ),
    charts(figure(B.distancesTitle(lambda * T), hw.drawLineChart, view.distancesData(rows, F.decimal), { wide: true, tip: view.tips.distances(rows, text.tips), items: view.legends.distances(text), keep: keep('distances'), link: view.links.distances, table: view.LINKED_TABLES.distances })),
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
  const scatter = repeats ? view.thinScatterData(repeats, F.decimal, { x: N.kept, y: N.rest }) : null;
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
    charts(figure(P.superTitle(c.benign, c.attack), hw.drawPlane, sum, { wide: true, tip: view.tips.super(merged, text.tips), items: view.legends.super(text), keep: keep('super') })),
    charts(
      figure(P.mergedTitle(merged.rate), hw.drawHistogram, gaps, { tip: view.tips.bar(gaps, text.tips), items: view.legends.gaps(text), keep: keep('merged') }),
      scatter && figure(P.thinTitle(c.p, repeats.R), hw.drawPlane, scatter.data, { tip: view.tips.thin(scatter, text.tips), items: view.legends.thin(text), keep: keep('thin') }),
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
  const pChoices = () => choices(P.pLabel(hw.THIN_PS[s.p]), hw.THIN_PS.map((v, i) => [i, F.plain(v)]), s.p, (v) => {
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
      figure(L.histTitle(name), hw.drawHistogram, hist, { tip: view.tips.bar(hist, text.tips), items: view.legends.labHist(text), keep: keep('lab-hist') }),
      figure(L.qqTitle(name), hw.drawPlane, qq.data, { tip: view.tips.qq(qq, text.tips), items: view.legends.qq(text), keep: keep('lab-qq') }),
    ),
    charts(figure(L.rateTitle(name), hw.drawHistogram, rate, { wide: true, tip: view.tips.labRate(rate, text.tips), items: view.legends.labRate(text), keep: keep('lab-rate') })),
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
 * Handles to drag on a plane (attachHandlesEditor of homework9.js) in the
 * box of the kit: `kind` names the canvas (vectors, young, balls, attack),
 * `setup` holds the handles, the scene, the rule and the step. Returns the
 * stage that goes into the page and the editor.
 */
function handlesStage(kind, label, setup, { params, hidden, describe, tip = null, onChange }) {
  const canvas = h('canvas', { class: `chart editor ${kind}`, tabindex: 0, role: 'application', 'aria-label': label });
  let stageChart = null;
  const editor = hw.attachHandlesEditor(canvas, { ...setup, params, palette: palette(), decimal: text.fmt.decimal, hidden, describe, tip, onChange, requestDraw: () => stageChart && stageChart.redraw() });
  const { stage, chart } = kit.createSourceStage(canvas, editor, { palette: palette(), lib: hw, lang: state.lang, zoom: { drag: false, panKeys: 'shift' } });
  stageChart = chart;
  return { stage, editor };
}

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
  const items = view.legends.vectors(text);
  const hidden = keep('vectors');
  const f0 = facts();
  const readout = caption(T.readout(f0, state.vectors.x, state.vectors.y));
  const parabola = figure(T.parabolaTitle, hw.drawPlane, view.schwarzParabolaData(f0, F.decimal), { wide: true, tip: view.tips.schwarzParabola(f0, text.tips), items: view.legends.schwarzParabola(text), keep: keep('schwarz-parabola') });
  const setup = { handles: placed(view.vectorsHandles(), state.vectors), scene: view.vectorsScene, constrain: view.vectorsConstrain, step: view.VECTORS_STEP };
  const { stage, editor } = handlesStage('vectors', T.canvasLabel, setup, {
    params: { names: T.names },
    hidden: kit.partsOf(items, hidden),
    describe: (id, st) => T.handle(id, st.at[id][0], st.at[id][1]),
    onChange: (st) => {
      state.vectors = { x: st.at.x, y: st.at.y };
      const f = facts();
      setCaption(readout, T.readout(f, state.vectors.x, state.vectors.y));
      refreshFigure(parabola, T.parabolaTitle, view.schwarzParabolaData(f, F.decimal), view.tips.schwarzParabola(f, text.tips));
    },
  });
  return tryBox(
    'hw9-try-vectors',
    text.sections.tryVectors,
    paras(T.intro),
    stage,
    kit.legend(items, (parts) => editor.setHidden(parts), hidden, palette()),
    readout,
    charts(parabola),
    actions(T.reset, () => editor.setAt({ x: view.VECTORS_START.x, y: view.VECTORS_START.y })),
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
  fill(regions.rLaw, charts(figure(N.chartTitle(n, law.R), hw.drawHistogram, chartData, { wide: true, tip: view.tips.bar(chartData, text.tips), items: view.legends.rLaw(text, n), keep: keep('r-law'), note: N.chartNote(law.R) })), caption(N.readout(law)));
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
    choices(N.sizeLabel, hw.R_SIZES.map((v, i) => [i, String(v)]), state.rSize, (i) => {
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
  const F = text.fmt;
  if (!state.triangles) state.triangles = trianglesStart();
  const summary = () => T.summary(view.trianglesFacts(state.triangles.xs, state.triangles.ys, state.trianglesMode));
  const readout = caption(summary());
  const canvas = h('canvas', { class: 'chart editor triangles', tabindex: 0, role: 'application', 'aria-label': T.canvasLabel });
  let editorChart = null;
  const editor = hw.attachPointsEditor(canvas, {
    xs: state.triangles.xs,
    ys: state.triangles.ys,
    palette: palette(),
    decimal: F.decimal,
    labels: { point: T.point, xName: 'X', yName: 'Y' },
    fits: ['line'],
    decorate: view.trianglesDecoration(state.trianglesMode),
    onChange: (pts) => {
      state.triangles = { xs: pts.xs, ys: pts.ys };
      setCaption(readout, summary());
    },
    requestDraw: () => editorChart && editorChart.redraw(),
  });
  const { stage, chart } = kit.createSourceStage(canvas, editor, { palette: palette(), lib: hw, lang: state.lang, zoom: { drag: false, panKeys: 'shift' } });
  editorChart = chart;
  const items = view.legends.triangles(text);
  const hidden = keep('triangles');
  editor.setHidden(kit.partsOf(items, hidden));
  const reset = () => {
    state.triangles = trianglesStart();
    editor.setPoints(state.triangles.xs, state.triangles.ys);
    setCaption(readout, summary());
  };
  return tryBox(
    'hw9-try-triangles',
    text.sections.tryTriangles,
    paras(T.intro),
    choices(T.modeLabel, view.TRIANGLE_MODES.map((m) => [m, T.modes[m]]), state.trianglesMode, (m) => {
      state.trianglesMode = m;
      editor.setDecorate(view.trianglesDecoration(m));
      setCaption(readout, summary());
    }),
    stage,
    kit.legend(items, (parts) => editor.setHidden(parts), hidden, palette()),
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
    refreshFigure(ratio, H.ratioTitle(p0), next.data, next.tip);
    ratio.kit.setHandles({ items: view.partnerHandles(p0, F), onChange: partner });
  };
  ratio = figure(H.ratioTitle(state.p0), hw.drawLineChart, first.data, { wide: true, tip: first.tip, items: view.legends.holder(text), keep: keep('holder'), link: view.links.holder, handles: { items: view.partnerHandles(state.p0, F), onChange: partner } });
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
    charts(figure(H.meansTitle, hw.drawLineChart, view.powerMeanData(means, F.decimal), { wide: true, tip: view.tips.powerMeans(means, text.tips), items: view.legends.powerMeans(text), keep: keep('means'), table: MEANS_TABLE })),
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
  const youngItems = view.legends.young(text);
  const ballsItems = view.legends.balls(text);
  const youngHidden = keep('young');
  const ballsHidden = keep('balls');
  const young = handlesStage('young', T.youngLabel, { handles: placed(view.youngHandles(), { corner: state.corner }), scene: view.youngScene, constrain: view.youngConstrain, step: 0.05 }, {
    params: { p: p() },
    hidden: kit.partsOf(youngItems, youngHidden),
    describe: (id, st) => T.corner(st.at.corner[0], st.at.corner[1]),
    onChange: (st) => {
      state.corner = st.at.corner;
      setCaption(youngCaption, youngText());
    },
  });
  const balls = handlesStage('balls', T.ballsLabel, { handles: placed(ballsStart, state.balls), scene: view.ballsScene, constrain: view.ballsConstrain, step: 0.05 }, {
    params: { p: p() },
    hidden: kit.partsOf(ballsItems, ballsHidden),
    describe: (id, st) => T.point(id, st.at[id]),
    onChange: (st) => {
      state.balls = { x: st.at.x, y: st.at.y };
      setCaption(ballsCaption, ballsText());
    },
  });
  const exponent = slider('hw9-young-p', T.pLabel(p(), hw.conjugate(p())), hw.HOLDER_PS.length - 1, state.youngP, (i) => {
    state.youngP = i;
    exponent.label(T.pLabel(p(), hw.conjugate(p())));
    young.editor.setParams({ p: p() });
    balls.editor.setParams({ p: p() });
    setCaption(youngCaption, youngText());
    setCaption(ballsCaption, ballsText());
  });
  const pair = (stage, items, hidden, editor, label) => h('figure', { class: 'figure kit-figure' }, stage, kit.legend(items, (parts) => editor.setHidden(parts), hidden, palette()), h('figcaption', { text: label }));
  return tryBox(
    'hw9-try-young',
    text.sections.tryYoung,
    paras(T.intro),
    exponent.el,
    charts(pair(young.stage, youngItems, youngHidden, young.editor, T.youngTitle), pair(balls.stage, ballsItems, ballsHidden, balls.editor, T.ballsTitle)),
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
  const items = view.legends.attack(text);
  const hidden = keep('attack');
  const attack = handlesStage('attack', T.canvasLabel, { handles: placed(start, { record: state.record }), scene: view.attackScene, constrain: view.attackConstrain, step: 0.05, jump: true }, {
    params: params(),
    hidden: kit.partsOf(items, hidden),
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
    attack.editor.setParams(params());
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
  evasionFigure = figure(T.chartTitle, hw.drawLineChart, view.evasionData(curves, F.decimal), { wide: true, tip: view.tips.evasion(curves, text.tips), items: view.legends.evasion(text), keep: keep('evasion'), handles: { items: view.epsHandles(eps(), F), onChange: onEps } });
  updateTable();
  return tryBox(
    'hw9-try-attack',
    text.sections.tryAttack,
    paras(T.intro),
    choices(T.pLabel, hw.ATTACK_PS.map((v, i) => [i, normName(v)]), state.attackP, (i) => {
      state.attackP = i;
      changed();
    }),
    epsSlider.el,
    attack.stage,
    kit.legend(items, (parts) => attack.editor.setHidden(parts), hidden, palette()),
    readout,
    charts(evasionFigure),
    subtitle(T.tableTitle),
    tableRegion,
    note(T.tableNote),
    actions(T.reset, () => attack.editor.setAt({ record: [start[0].x, start[0].y] })),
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
  const out = [choices(D.sourceLabel, hw.SOURCES.map((s) => [s, N.sources[s]]), c.source, (source) => set({ source }))];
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
      choices(D.classLabel, [['all', N.allClasses], ...hw.CLASSES.map((k) => [k, N.classes[k]])], c.cls, (cls) => set({ cls })),
      choices(D.transformLabel, hw.TRANSFORMS.map((t) => [t, N.transforms[t]]), c.transform, (transform) => set({ transform })),
    );
  } else if (c.source === 'anscombe') {
    out.push(choices(D.setLabel, [0, 1, 2, 3].map((k) => [k, ['I', 'II', 'III', 'IV'][k]]), c.set, (s) => set({ set: s })));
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
  return charts(figure(D.chartTitle(names), hw.drawPlane, chart.data, { wide: true, tip: view.tips.scatter(chart.groups, q, names, text.tips), items: view.legends.scatter(text), keep: keep('dataset'), note: chart.data.points[0].weights ? D.weightsNote : null }));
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
  const canvas = h('canvas', { class: 'chart editor', tabindex: 0, role: 'application', 'aria-label': T.canvasLabel });
  const labels = { point: T.point, xName: state.yours.names ? state.yours.names.x : 'X', yName: state.yours.names ? state.yours.names.y : 'Y' };
  const shown = state.yours.xs.length <= hw.EDITOR_MAX ? state.yours : { xs: state.yours.xs.slice(0, hw.EDITOR_MAX), ys: state.yours.ys.slice(0, hw.EDITOR_MAX) };
  let editorChart = null;
  const textarea = h('textarea', { id: 'hw9-points-input', rows: 8, ...PRIVATE_FIELD, 'aria-describedby': 'hw9-points-help' });
  textarea.value = state.draft.text;
  const help = h('p', { id: 'hw9-points-help', class: 'note', 'aria-live': 'polite' });
  const header = h('input', { type: 'checkbox' });
  header.checked = state.draft.header;
  const editor = hw.attachPointsEditor(canvas, {
    xs: shown.xs,
    ys: shown.ys,
    palette: palette(),
    decimal: F.decimal,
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
    requestDraw: () => editorChart && editorChart.redraw(),
  });
  const { stage, chart } = kit.createSourceStage(canvas, editor, { palette: palette(), lib: hw, lang: state.lang, zoom: { drag: false, panKeys: 'shift' } });
  editorChart = chart;
  const items = view.legends.editor(text);
  const hidden = keep('points');
  editor.setHidden(kit.partsOf(items, hidden));
  const legendEl = kit.legend(items, (parts) => editor.setHidden(parts), hidden, palette());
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
    stage,
    legendEl,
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
    charts(figure(W.chartTitle(names), hw.drawPlane, chart.data, { wide: true, tip: view.tips.scatter(chart.groups, two.yx, names, text.tips), items: view.legends.two(text), keep: keep('two') })),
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
    charts(figure(D.chartTitle(names), hw.drawPlane, chart.data, { wide: true, tip: view.tips.residuals(chart, names, text.tips), items: view.legends.residuals(text), keep: keep('residuals'), note: D.chartNote })),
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
  const flatButton = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(s.flat), text: s.flat ? T.flatOn : T.flatOff, onclick: () => {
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
        figure(T.scatterTitle(s.flat), hw.drawPlane, scatter.data, { tip: view.tips.scatter(scatter.groups, q, names, text.tips), items: view.legends.scatter(text), keep: keep('equality-scatter') }),
        figure(T.curveTitle, hw.drawLineChart, view.equalityCurveData(curve, F.decimal), { tip: view.tips.equality(curve, text.tips), items: view.legends.equalityCurve(text), keep: keep('equality-curve') }),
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
    fill(regions.inference, pending(text.ui.computing));
    return;
  }
  const { points, q, names } = data;
  const top = rows[rows.length - 1].degree;
  const fit = view.degreeFitData(points, rows, top, names, F.decimal);
  const animation = rows.length > 1 ? view.degreeAnimation(points, rows, names, F.decimal) : null;
  fill(
    regions.inference,
    charts(
      figure(I.degreesTitle(names), hw.drawLineChart, view.degreeData(rows, F.decimal), { tip: view.tips.degrees(rows, text.tips), items: view.legends.degrees(text), keep: keep('degrees'), link: view.links.degrees, table: view.LINKED_TABLES.degrees }),
      figure(I.fitTitle(top), hw.drawPlane, fit.data, { tip: view.tips.fitPoint(fit.groups, names, text.tips), items: view.legends.degreeFit(text), keep: keep('degree-fit'), note: animation ? I.fitNote : null, animation }),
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
  runSteps('lilliefors', 'lab', () => view.labLillieforsSteps(), () => {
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
