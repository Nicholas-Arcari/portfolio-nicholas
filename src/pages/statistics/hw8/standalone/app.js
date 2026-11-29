// src/pages/statistics/hw8/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework8.js, con i dati di NSL-KDD, Anscombe e Galton).
// La build (build/homework-standalone.js) lo unisce a view.js e texts.js in
// un unico app.js, uno script classico che si apre anche da file:// con un
// doppio clic su index.html.
//
// I calcoli lenti (le verifiche, le tabelle su tutti i dataset) partono dopo
// il primo disegno; la simulazione della legge di r avanza un poco a ogni
// fotogramma, cosi' l'istogramma cresce sotto gli occhi.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
import * as hw from '../homework8.js';
import * as view from '../view.js';
import { HW8_TEXTS, originalAssignment } from '../texts.js';
import * as kit from '../../chartkit/kitDom.js';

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

const startPoints = () => ({ xs: Float64Array.from(hw.START_POINTS.xs), ys: Float64Array.from(hw.START_POINTS.ys), names: null });

const state = {
  lang: initialLanguage(),
  // il dataset (X, Y) delle sezioni 1 e 2, e i punti di chi legge
  choice: { ...view.DATA_DEFAULT },
  yours: startPoints(),
  draft: null,
  sampling: { ...view.SAMPLING_START, replay: 0 },
  line: null,
  centred: false,
  rho: view.RHO_DEFAULT,
  mean: view.MEAN_START,
  matrix: { ...view.MATRIX_START },
  cpa: { ...view.CPA_START },
};
let text = HW8_TEXTS[state.lang];
const regions = {};
// il dataset scelto e i suoi numeri: { key, points, m, names, label, exact }
let data = null;
// i calcoli lenti, fatti una volta dopo il primo disegno
let facts = null;
let identity = null;
let ranks = null;
let checkRows = null;
// i risultati delle prove che entrano nel riepilogo e nelle conclusioni
let samplingRun = null;
let attack = null;
let topPairs = null;
// la simulazione della legge di r: il fotogramma in attesa
const sampling = { frame: 0 };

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
const caption = (...children) => h('div', { class: 'caption line', 'aria-live': 'polite' }, children);
const strong = (t) => h('p', null, h('strong', { text: t }));
const note = (t) => h('p', { class: 'note', text: t });
const tryBox = (id, label, ...children) => h('div', { class: 'try' }, title(id, 2, label), children);

// what the reader hid in the legends of the charts that are built again (another dataset, a slider)
const kept = {};
const keep = (name) => {
  if (!kept[name]) kept[name] = new Set();
  return kept[name];
};

/**
 * A chart (chartkit/kitDom.js): drawn by homework8.js, with its legend
 * (`items`), its label under the pointer, the table tied to it (`link`)
 * and zoom on every chart with continuous axes. `keep` is the set of
 * hidden items that outlives the chart.
 */
function figure(label, draw, chartData, { wide = true, tip = null, items = null, note: noteText = null, link = null, table: tableId = null, keep: hiddenItems = null } = {}) {
  return kit.createFigure({ label, draw, data: chartData, palette: palette(), lib: hw, schedule: view.scheduleFrameJob, lang: state.lang, tip, items, note: noteText, link, table: tableId, keep: hiddenItems, wide });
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

/** A table: column headers, then rows of cells, each { text | node, class?, head? }; `id` for a table tied to a chart. */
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
          { class: row.class || null },
          row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { scope: cell.head ? 'row' : null, 'data-label': cell.head ? null : headers[i], class: cell.class || null }, cell.node || cell.text)),
        )),
      ),
    ),
  );
}

/** A choice among a few values: the pressed button is the active one. */
function choices(label, options, value, onChange) {
  const buttons = options.map(([key, name]) => h('button', { type: 'button', class: 'btn alt', 'aria-pressed': String(key === value), text: name, onclick: () => select(key) }));
  function select(key) {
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

/** A choice from a long list (the variables of NSL-KDD, the bytes of the key). */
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
// Il dataset scelto e i suoi numeri
// ---------------------------------------------------------------------------

function computeDataset() {
  const points = hw.datasetPoints(view.datasetChoice(state.choice, state.yours));
  const m = hw.bivariate(points.xs, points.ys);
  let exact = null;
  if (m.r !== null) {
    const e = hw.exactCheck(points.xs, points.ys);
    exact = { e, ulps: e.ok ? hw.ulpDistance(m.r, e.rDouble) : null };
  }
  data = {
    key: view.datasetKey(state.choice, state.yours),
    points,
    m,
    names: view.datasetNames(state.choice, text, state.yours.names),
    label: view.datasetLabel(state.choice, text),
    exact,
  };
}

const usable = () => data && data.m.r !== null;

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw8-assignment', 0, text.sections.assignment),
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
// 1.1 Il dataset
// ---------------------------------------------------------------------------

function datasetControls() {
  const D = text.dataset;
  const N = text.names;
  const F = text.fmt;
  const c = state.choice;
  const set = (patch) => {
    Object.assign(state.choice, patch);
    if ('source' in patch) fill(regions.controls, datasetControls());
    changeDataset();
  };
  const out = [choices(D.sourceLabel, hw.SOURCES.map((s) => [s, N.sources[s]]), c.source, (source) => set({ source }))];
  if (c.source === 'simulated') {
    const rho = slider('hw8-sim-rho', D.rhoLabel(hw.RHOS[c.rho]), hw.RHOS.length - 1, c.rho, (v) => {
      rho.label(D.rhoLabel(hw.RHOS[v]));
      set({ rho: v });
    });
    const n = slider('hw8-sim-n', D.nLabel(hw.SIM_SIZES[c.n]), hw.SIM_SIZES.length - 1, c.n, (v) => {
      n.label(D.nLabel(hw.SIM_SIZES[v]));
      set({ n: v });
    });
    out.push(rho.el, n.el, h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: D.newSample, onclick: () => set({ draw: c.draw + 1 }) })));
  } else if (c.source === 'nslkdd') {
    const variables = (other) => hw.NSL_VARIABLES.filter((v) => v !== other).map((v) => [v, v]);
    out.push(
      h('div', { class: 'selects' }, select('hw8-nsl-x', D.xLabel, variables(c.y), c.x, (x) => set({ x, source: 'nslkdd' })), select('hw8-nsl-y', D.yLabel, variables(c.x), c.y, (y) => set({ y, source: 'nslkdd' }))),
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
  const { m } = data;
  const rows = [
    [D.statsRows.mean, F.sig(m.meanX, 6), F.sig(m.meanY, 6)],
    [D.statsRows.sd, F.sig(m.sdX, 5), F.sig(m.sdY, 5)],
    [D.statsRows.min, F.sig(m.minX, 6), F.sig(m.minY, 6)],
    [D.statsRows.max, F.sig(m.maxX, 6), F.sig(m.maxY, 6)],
  ];
  return [
    subtitle(D.statsTitle(data.label)),
    table('compact num', [D.statsCols.quantity, D.statsCols.x, D.statsCols.y], [{ cells: [{ head: true, text: D.statsRows.n }, { text: F.int(m.n) }, { text: '' }] }, ...rows.map(([name, x, y]) => ({ cells: [{ head: true, text: name }, { text: x }, { text: y }] }))]),
    m.r !== null && strong(D.together(m)),
  ];
}

function datasetSources() {
  const D = text.dataset;
  const c = state.choice;
  if (c.source === 'galton') return note(D.galtonSource);
  if (c.source === 'anscombe') return note(D.anscombeSource);
  if (c.source !== 'nslkdd') return null;
  return [
    h('details', { class: 'details' }, h('summary', { text: D.variablesTitle }), table('compact', [D.variablesCols.name, D.variablesCols.meaning], hw.NSL_VARIABLES.map((v) => ({ cells: [{ head: true, node: h('code', { text: v }) }, { text: D.variables[v] }] })))),
    note(D.citation),
    h('p', { class: 'actions' }, h('a', { href: hw.DATA_SOURCE.url, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: D.datasetLink }), h('a', { href: hw.DATA_SOURCE.paperUrl, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: D.paperLink })),
  ];
}

function datasetChart() {
  const D = text.dataset;
  const F = text.fmt;
  const { points, m, names } = data;
  if (m.r === null) return h('p', { text: D.constant(m.constantX ? names.x : names.y) });
  const chart = view.scatterData(points, m, names, { decimal: F.decimal });
  return h('div', { class: 'charts' }, figure(D.chartTitle(names), hw.drawPlane, chart.data, { tip: view.tips.scatter(chart.groups, m, names, text.tips), items: view.legends.scatter(text), keep: keep('dataset'), note: chart.data.points[0].weights ? D.weightsNote : null }));
}

// ---------------------------------------------------------------------------
// Prova: i vostri punti
// ---------------------------------------------------------------------------

function pointsSummary() {
  const T = text.tryPoints;
  const m = hw.bivariate(state.yours.xs, state.yours.ys);
  const out = [];
  if (state.yours.xs.length > hw.EDITOR_MAX) out.push(note(T.errors.editor(state.yours.xs.length)));
  out.push(caption(h('p', null, h('strong', { text: m.r === null ? T.errors.constant : T.summary(m) }))));
  return out;
}

/** The points changed (dragged, typed or reset): the summary follows, and the page if they are its dataset. */
function pointsChanged() {
  fill(regions.pointsSummary, pointsSummary());
  if (state.choice.source === 'yours') scheduleDatasetChange();
}

function tryPointsBlock() {
  const T = text.tryPoints;
  const F = text.fmt;
  if (state.draft === null) state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, F.decimal), header: false };
  const canvas = h('canvas', { class: 'chart editor', tabindex: 0, role: 'application', 'aria-label': T.canvasLabel });
  const labels = { point: T.point, xName: state.yours.names ? state.yours.names.x : 'X', yName: state.yours.names ? state.yours.names.y : 'Y' };
  const shown = state.yours.xs.length <= hw.EDITOR_MAX ? state.yours : { xs: state.yours.xs.slice(0, hw.EDITOR_MAX), ys: state.yours.ys.slice(0, hw.EDITOR_MAX) };
  let editorChart = null;
  const textarea = h('textarea', { id: 'hw8-points-input', rows: 8, ...PRIVATE_FIELD, 'aria-describedby': 'hw8-points-help' });
  textarea.value = state.draft.text;
  const help = h('p', { id: 'hw8-points-help', class: 'note', 'aria-live': 'polite' });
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
  const items = view.legends.scatter(text);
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
  const header = h('input', { type: 'checkbox', onchange: typed });
  header.checked = state.draft.header;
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
    'hw8-try-points',
    text.sections.tryPoints,
    paras(T.intro),
    stage,
    legendEl,
    regions.pointsSummary,
    h('div', { class: 'pairs-input' }, h('label', { for: 'hw8-points-input', text: T.textLabel }), textarea, h('label', { class: 'checkbox' }, header, T.headerLabel), help),
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: T.reset, onclick: reset }), useButton),
  );
}

// ---------------------------------------------------------------------------
// 1.2 - 1.7
// ---------------------------------------------------------------------------

const QUADRANTS = ['upRight', 'downLeft', 'upLeft', 'downRight', 'axes'];

function covarianceBlock() {
  const C = text.covariance;
  const F = text.fmt;
  const { points, m, names } = data;
  const chart = view.scatterData(points, m, names, { quadrants: true, lines: false, both: false, decimal: F.decimal });
  const q = view.quadrantSums(points, m);
  return [
    paras(C.paras),
    formulas(C.formulas),
    h('p', { text: C.after }),
    h('div', { class: 'charts' }, figure(C.chartTitle(names), hw.drawPlane, chart.data, { tip: view.tips.scatter(chart.groups, m, names, text.tips), items: view.legends.quadrants(text), keep: keep('quadrants') })),
    subtitle(C.tableTitle),
    table(
      'compact num',
      [C.cols.quadrant, C.cols.count, C.cols.sum, C.cols.share],
      QUADRANTS.filter((k) => k !== 'axes' || q.axes.count > 0).map((k) => ({ cells: [{ head: true, text: text.names.quadrants[k] }, { text: F.int(q[k].count) }, { text: F.sig(q[k].sum, 5) }, { text: m.sxy !== 0 ? F.pct(q[k].sum / m.sxy) : F.na }] })),
    ),
    caption(h('p', null, h('strong', { text: C.result(m, q) }))),
  ];
}

function geometryBlock() {
  const G = text.geometry;
  return [paras(G.paras), formulas(G.formulas), caption(h('p', null, h('strong', { text: G.result(data.m) }))), paras(G.after)];
}

function limitsBlock() {
  const L = text.limits;
  const F = text.fmt;
  const sets = view.anscombeData(F.decimal);
  const items = view.legends.anscombe(text);
  const hidden = keep('anscombe');
  const figs = sets.map((s, k) => figure(L.chartTitle(k), hw.drawPlane, s.data, { wide: false, tip: view.tips.anscombe(k, text.tips) }));
  const parts = () => kit.partsOf(items, hidden);
  figs.forEach((fig) => fig.kit.setHidden(parts()));
  const b = facts.bytes;
  return [
    h('p', { text: L.intro }),
    subtitle(L.anscombeTitle),
    h('p', { text: L.anscombe(facts.anscombe) }),
    h('div', { class: 'charts' }, figs),
    kit.legend(items, (p) => figs.forEach((fig) => fig.kit.setHidden(p)), hidden, palette()),
    subtitle(L.tableTitle),
    table(
      'compact num',
      ['set', 'meanX', 'meanY', 'varX', 'varY', 'r', 'line'].map((c) => L.cols[c]),
      facts.anscombe.map((m, k) => ({ cells: [{ head: true, text: ['I', 'II', 'III', 'IV'][k] }, { text: F.num(m.meanX, 3) }, { text: F.num(m.meanY, 3) }, { text: F.num(m.varX, 3) }, { text: F.num(m.varY, 3) }, { text: F.num(m.r, 4) }, { text: `y = ${F.num(m.ayx, 3)} + ${F.num(m.byx, 4)} x` }] })),
    ),
    subtitle(L.nonlinearTitle),
    h('p', { text: L.nonlinear(facts) }),
    subtitle(L.outlierTitle),
    h('p', { text: L.outlier }),
    subtitle(L.tailsTitle),
    h('p', { text: L.tails(b) }),
    subtitle(L.mixTitle),
    table('compact num', [L.mixCols.cls, L.mixCols.n, L.mixCols.r], b.byClass.map((c) => ({ cells: [{ head: true, text: c.cls === 'all' ? text.names.allClasses : text.names.classes[c.cls] }, { text: F.int(c.n) }, { text: F.num(c.r, 3) }] }))),
    h('p', { text: L.mix(b, text.names.classes) }),
    subtitle(L.causeTitle),
    h('p', { text: L.cause }),
  ];
}

function samplingBlock() {
  const S = text.sampling;
  const mean = hw.rMean(hw.SAMPLING_DEFAULT.rho, hw.SAMPLING_DEFAULT.n);
  return [paras(S.paras), formulas(S.formulas), h('p', { text: S.after(mean, hw.SAMPLING_DEFAULT.n, hw.SAMPLING_DEFAULT.rho) }), usable() && caption(h('p', null, h('strong', { text: S.result(data.m) })))];
}

function trySamplingBlock() {
  const T = text.trySampling;
  const F = text.fmt;
  const s = state.sampling;
  const chartBox = h('div', { class: 'charts' });
  const status = h('div', { class: 'caption line', 'aria-live': 'polite' });
  let fig = null;
  const params = () => ({ n: hw.SAMPLING_SIZES[s.n], rho: hw.SAMPLING_RHOS[s.rho], B: hw.SAMPLING_COUNTS[s.B] });
  const draw = (rs, done, final) => {
    const { n, rho, B } = params();
    const chart = hw.samplingChart({ rs, rho, n }, { decimal: F.decimal });
    const label = T.chartTitle(n, rho, final ? B : done);
    const tip = view.tips.sampling(chart, text.tips);
    if (fig) refreshFigure(fig, label, chart, tip);
    else {
      fig = figure(label, hw.drawHistogram, chart, { tip, items: view.legends.sampling(text), keep: keep('sampling') });
      chartBox.replaceChildren(fig);
    }
  };
  const run = () => {
    cancelAnimationFrame(sampling.frame);
    const { n, rho, B } = params();
    const mean = hw.rMean(rho, n);
    const steps = hw.samplingSteps(n, rho, B, hw.DEFAULT_SEED, { slice: reducedMotion() ? B + 1 : view.samplingSlice(n) });
    const tick = () => {
      const step = steps.next();
      if (step.done) {
        samplingRun = step.value;
        draw(step.value.rs, B, true);
        status.replaceChildren(h('p', null, h('strong', { text: T.result(step.value, mean) })));
        updateTests();
      } else {
        draw(step.value.rs, step.value.done, false);
        status.replaceChildren(h('p', null, h('strong', { text: T.running(step.value.done, B) })));
        sampling.frame = requestAnimationFrame(tick);
      }
    };
    sampling.frame = requestAnimationFrame(tick);
  };
  const nSlider = slider('hw8-sampling-n', T.nLabel(params().n), hw.SAMPLING_SIZES.length - 1, s.n, (v) => {
    s.n = v;
    nSlider.label(T.nLabel(params().n));
    run();
  });
  const rhoSlider = slider('hw8-sampling-rho', T.rhoLabel(params().rho), hw.SAMPLING_RHOS.length - 1, s.rho, (v) => {
    s.rho = v;
    rhoSlider.label(T.rhoLabel(params().rho));
    run();
  });
  const countBox = h('div');
  const countChoices = () => choices(T.countLabel(params().B), hw.SAMPLING_COUNTS.map((v, i) => [i, F.int(v)]), s.B, (v) => {
    s.B = v;
    countBox.replaceChildren(countChoices());
    run();
  });
  countBox.append(countChoices());
  run();
  return tryBox(
    'hw8-try-sampling',
    text.sections.trySampling,
    h('p', { text: T.intro }),
    nSlider.el,
    rhoSlider.el,
    countBox,
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn', text: T.run, onclick: run })),
    chartBox,
    status,
  );
}

function updateRanks() {
  const R = text.ranks;
  const F = text.fmt;
  fill(
    regions.ranks,
    paras(R.paras),
    formulas(R.formulas),
    h('p', { text: R.knight(facts) }),
    subtitle(R.tableTitle),
    ranks
      ? [
        table('compact num', ['dataset', 'n', 'r', 'rho', 'tau'].map((c) => R.cols[c]), ranks.map((r) => ({ cells: [{ head: true, text: text.names.datasets[r.key] }, { text: F.int(r.n) }, { text: F.num(r.r, 4) }, { text: F.num(r.rho, 4) }, { text: F.num(r.tau, 4) }] }))),
        h('p', { text: R.after(ranks) }),
      ]
      : h('p', { class: 'note pending', role: 'status', text: text.ui.computing }),
  );
}

function numericsBlock() {
  const N = text.numerics;
  const F = text.fmt;
  const rows = view.cancellationRows();
  const show = (r, sxx) => (Number.isFinite(r) ? F.exact(r) : N.undefinedR(sxx));
  return [
    paras(N.paras),
    formulas(N.formulas),
    subtitle(N.tableTitle),
    table('compact', ['offset', 'naive', 'welford', 'twoPass', 'exact'].map((c) => N.cols[c]), rows.map((r, k) => ({ cells: [{ head: true, text: N.offsets[k] }, { node: h('code', { text: show(r.naive, r.naiveSxx) }) }, { node: h('code', { text: F.exact(r.welford) }) }, { node: h('code', { text: F.exact(r.twoPass) }) }, { node: h('code', { text: r.exactText.slice(0, 20) }) }] }))),
    h('p', { text: N.after(rows, facts.bytes) }),
    h('p', { text: N.engines }),
  ];
}

function correlationSection() {
  const S = text.sections;
  regions.controls = h('div', null, datasetControls());
  regions.stats = h('div');
  regions.chart = h('div');
  regions.sources = h('div');
  regions.covariance = h('div');
  regions.geometry = h('div');
  regions.sampling = h('div');
  regions.ranks = h('div');
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw8-correlation', 0, S.correlation),
    h('p', { text: text.correlation.intro }),
    title('hw8-dataset', 1, S.dataset),
    h('p', { text: text.dataset.intro }),
    regions.controls,
    regions.stats,
    regions.chart,
    regions.sources,
    tryPointsBlock(),
    title('hw8-covariance', 1, S.covariance),
    regions.covariance,
    title('hw8-geometry', 1, S.geometry),
    regions.geometry,
    title('hw8-limits', 1, S.limits),
    limitsBlock(),
    title('hw8-sampling', 1, S.sampling),
    regions.sampling,
    trySamplingBlock(),
    title('hw8-ranks', 1, S.ranks),
    regions.ranks,
    title('hw8-numerics', 1, S.numerics),
    numericsBlock(),
  );
}

// ---------------------------------------------------------------------------
// 2. La regressione
// ---------------------------------------------------------------------------

function solutionBlock() {
  const S = text.solution;
  const c = hw.normalCondition(data.m);
  return [h('p', { text: S.derivatives }), formulas(S.formulasDerivatives), h('p', { text: S.normal }), formulas(S.formulasSolution), h('p', { text: S.hessian }), h('p', { text: S.square }), formulas(S.formulasSquare), h('p', { text: S.squareAfter }), h('p', { text: S.ellipses(c, data.m) })];
}

const PARTS = ['level', 'slope', 'min', 'total'];

function tryLineBlock() {
  const T = text.tryLine;
  const F = text.fmt;
  const { points, m, names } = data;
  if (!state.line) state.line = view.lineStart(m);
  const lineBox = h('div', { class: 'charts' });
  const readout = h('div');
  let lineFig = null;
  let planeFig = null;
  const bSlider = slider('hw8-line-b', T.bLabel(state.line.b), view.LINE_B_STEPS, view.lineIndexB(m, state.line.b), (k) => {
    state.line = view.lineOf(m, view.lineB(m, k), state.line.c);
    update();
  });
  const cSlider = slider('hw8-line-c', T.cLabel(state.line.c), view.LINE_C_STEPS, view.lineIndexC(m, state.line.c), (k) => {
    state.line = view.lineOf(m, state.line.b, view.lineC(m, k));
    update();
  });
  const planeNames = { a: 'a', b: 'b', centred: "a'" };
  function update() {
    const line = state.line;
    bSlider.label(T.bLabel(line.b));
    cSlider.label(T.cLabel(line.c));
    bSlider.input.value = view.lineIndexB(m, line.b);
    cSlider.input.value = view.lineIndexC(m, line.c);
    const lineChart = view.lineData(points, m, line, names, F.decimal);
    const plane = view.functionalData(m, line, { centred: state.centred, decimal: F.decimal, names: planeNames });
    const lineTip = view.tips.scatter(lineChart.groups, m, names, text.tips);
    const planeTip = view.tips.functional(m, line, state.centred, text.tips);
    if (!lineFig) {
      lineFig = figure(T.lineTitle(names), hw.drawPlane, lineChart.data, { wide: false, tip: lineTip, items: view.legends.line(text), keep: keep('line'), note: points.xs.length > view.RESIDUALS_LIMIT ? T.tooMany : null });
      planeFig = figure(T.planeTitle(state.centred), hw.drawPlane, plane, { wide: false, tip: planeTip, items: view.legends.functional(text), keep: keep('plane') });
      lineBox.replaceChildren(lineFig, planeFig);
    } else {
      refreshFigure(lineFig, T.lineTitle(names), lineChart.data, lineTip);
      refreshFigure(planeFig, T.planeTitle(state.centred), plane, planeTip);
    }
    const parts = hw.functionalParts(m, line.a, line.b);
    readout.replaceChildren(
      table('compact', [T.cols.term, T.cols.value, T.cols.zero], PARTS.map((k) => ({ class: k === 'total' ? 'is-marked' : null, cells: [{ head: true, text: T.terms[k] }, { text: F.sig(parts[k], 6) }, { text: T.zeros[k] }] }))),
      caption(h('p', null, h('strong', { text: T.readout(line, parts, m) }))),
    );
  }
  const axisChoice = choices(T.axisLabel, [[false, T.axes.a], [true, T.axes.centred]], state.centred, (v) => {
    state.centred = v;
    update();
  });
  update();
  return tryBox(
    'hw8-try-line',
    text.sections.tryLine,
    h('p', { text: T.intro }),
    bSlider.el,
    cSlider.el,
    h(
      'p',
      { class: 'actions' },
      h('button', { type: 'button', class: 'btn', text: T.best, onclick: () => {
        state.line = view.lineBest(m);
        update();
      } }),
      h('button', { type: 'button', class: 'btn alt', text: T.restart, onclick: () => {
        state.line = view.lineStart(m);
        update();
      } }),
    ),
    lineBox,
    axisChoice,
    readout,
  );
}

function linesBlock() {
  const L = text.lines;
  const F = text.fmt;
  const { points, m, names } = data;
  const chart = view.scatterData(points, m, names, { decimal: F.decimal });
  return [
    paras(L.paras),
    formulas(L.formulas),
    h('p', { text: L.after }),
    h('div', { class: 'charts' }, figure(L.chartTitle(names), hw.drawPlane, chart.data, { tip: view.tips.scatter(chart.groups, m, names, text.tips), items: view.legends.scatter(text), keep: keep('lines') })),
    caption(h('p', null, h('strong', { text: L.result(m, names, view.linesAngle(m)) }))),
  ];
}

function tryRhoBlock() {
  const T = text.tryRho;
  const F = text.fmt;
  let sample = view.rhoData(state.rho, F.decimal);
  const fig = figure(T.chartTitle(sample.rho), hw.drawPlane, sample.data, { tip: view.tips.rho(sample.points, text.tips), items: view.legends.rho(text), keep: keep('rho') });
  const readout = caption(h('p', null, h('strong', { text: T.readout(sample.m, sample.rho, view.linesAngle(sample.m)) })));
  const s = slider('hw8-rho', T.rhoLabel(sample.rho), hw.RHOS.length - 1, state.rho, (v) => {
    state.rho = v;
    sample = view.rhoData(v, F.decimal);
    s.label(T.rhoLabel(sample.rho));
    refreshFigure(fig, T.chartTitle(sample.rho), sample.data, view.tips.rho(sample.points, text.tips));
    readout.replaceChildren(h('p', null, h('strong', { text: T.readout(sample.m, sample.rho, view.linesAngle(sample.m)) })));
  });
  return tryBox('hw8-try-rho', text.sections.tryRho, h('p', { text: T.intro }), s.el, h('div', { class: 'charts' }, fig), readout);
}

function updateGeometric() {
  const G = text.geometric;
  const F = text.fmt;
  if (!usable()) {
    fill(regions.geometric);
    return;
  }
  const { m, exact } = data;
  const chosen = { key: 'chosen', n: m.n, byx: m.byx, bxy: m.bxy, gm: m.gm, r: m.r, ulps: hw.ulpDistance(m.gm, m.r), exact: exact.e.ok ? exact.e.equal : null };
  const rows = [chosen, ...(identity || [])];
  fill(
    regions.geometric,
    paras(G.paras),
    formulas(G.formulas),
    paras(G.after),
    subtitle(G.tableTitle),
    table(
      'compact num',
      ['dataset', 'n', 'byx', 'bxy', 'gm', 'r', 'ulps', 'exact'].map((c) => G.cols[c]),
      rows.map((r) => ({ class: r.key === 'chosen' ? 'is-marked' : null, cells: [{ head: true, text: text.names.datasets[r.key] }, { text: F.int(r.n) }, { node: h('code', { text: F.sig(r.byx, 8) }) }, { node: h('code', { text: F.sig(r.bxy, 8) }) }, { node: h('code', { text: F.exact(r.gm) }) }, { node: h('code', { text: F.exact(r.r) }) }, { text: F.int(r.ulps) }, { text: r.exact === null ? F.na : r.exact ? text.ui.yes : text.ui.no }] })),
    ),
    !identity && h('p', { class: 'note pending', role: 'status', text: text.ui.computing }),
    subtitle(G.exactTitle),
    exact.e.ok && caption(h('p', null, h('strong', { text: G.exact(exact.e, exact.ulps) }))),
    identity && h('p', { text: G.result(identity) }),
  );
}

function explainedBlock() {
  const E = text.explained;
  const F = text.fmt;
  const { points, m, names } = data;
  const chart = view.residualData(points, m, { x: names.x, residual: text.names.residual }, F.decimal);
  return [
    paras(E.paras),
    formulas(E.formulas),
    h('p', { text: E.after }),
    h('div', { class: 'charts' }, figure(E.chartTitle(names), hw.drawPlane, chart.data, { tip: view.tips.residuals(chart.groups, names, text.tips), items: view.legends.residuals(text), keep: keep('residuals') })),
    h('p', { text: E.reading }),
    subtitle(E.tableTitle),
    table('compact num', [E.cols.part, E.cols.value, E.cols.share], [['sst', m.syy], ['ssr', m.ssr], ['sse', m.sse]].map(([k, v]) => ({ cells: [{ head: true, text: E.rows[k] }, { text: F.sig(v, 6) }, { text: m.syy > 0 ? F.pct(v / m.syy, 2) : F.na }] }))),
  ];
}

function inferenceBlock() {
  const I = text.inference;
  return [paras(I.paras), formulas(I.formulas), h('p', { text: I.after }), caption(h('p', null, h('strong', { text: I.result(data.m, data.names) })))];
}

function meanBlock() {
  const M = text.mean;
  const F = text.fmt;
  const names = { parent: text.names.parent, child: text.names.child };
  const galton = view.galtonData(names, F.decimal);
  const hostsOf = () => hw.regressionToMean(hw.MEAN_DEFAULT.n, hw.MEAN_RHOS[state.mean], hw.MEAN_DEFAULT.top);
  let hosts = hostsOf();
  const fig = figure(M.hostsTitle(hw.MEAN_RHOS[state.mean]), hw.drawPlane, view.meanData(hosts, F.decimal), { tip: view.tips.mean(hosts, text.tips), items: view.legends.mean(text), keep: keep('mean') });
  const result = caption(h('p', null, h('strong', { text: M.result(hosts) })));
  const s = slider('hw8-mean-rho', M.rhoLabel(hw.MEAN_RHOS[state.mean]), hw.MEAN_RHOS.length - 1, state.mean, (v) => {
    state.mean = v;
    hosts = hostsOf();
    s.label(M.rhoLabel(hw.MEAN_RHOS[v]));
    refreshFigure(fig, M.hostsTitle(hw.MEAN_RHOS[v]), view.meanData(hosts, F.decimal), view.tips.mean(hosts, text.tips));
    result.replaceChildren(h('p', null, h('strong', { text: M.result(hosts) })));
  });
  return [
    h('p', { text: M.galton(facts.galton) }),
    h('div', { class: 'charts' }, figure(M.galtonTitle, hw.drawPlane, galton.data, { tip: view.tips.galton(galton.groups, galton.m, { x: names.parent, y: names.child }, text.tips), items: view.legends.galton(text), keep: keep('galton') })),
    h('p', { text: M.property(facts.galton) }),
    h('p', { text: M.security }),
    s.el,
    h('div', { class: 'charts' }, fig),
    result,
  ];
}

function regressionSection() {
  const S = text.sections;
  const P = text.problem;
  regions.solution = h('div');
  regions.tryLine = h('div');
  regions.lines = h('div');
  regions.geometric = h('div');
  regions.explained = h('div');
  regions.inference = h('div');
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw8-regression', 0, S.regression),
    h('p', { text: text.regression.intro }),
    title('hw8-problem', 1, S.problem),
    paras(P.paras),
    formulas(P.formulas),
    h('p', { text: P.why }),
    title('hw8-solution', 1, S.solution),
    regions.solution,
    regions.tryLine,
    title('hw8-lines', 1, S.lines),
    regions.lines,
    tryRhoBlock(),
    title('hw8-geometric', 1, S.geometric),
    regions.geometric,
    title('hw8-explained', 1, S.explained),
    regions.explained,
    title('hw8-inference', 1, S.inference),
    regions.inference,
    title('hw8-mean', 1, S.mean),
    meanBlock(),
  );
}

// ---------------------------------------------------------------------------
// 3. Nei dati di sicurezza
// ---------------------------------------------------------------------------

function nslkddBlock() {
  const K = text.nslkdd;
  const N = text.names;
  const F = text.fmt;
  const p = state.matrix;
  const box = h('div');
  const update = () => {
    const matrix = hw.correlationMatrix(hw.NSL_VARIABLES, p);
    const pairs = hw.strongestPairs(matrix, 10);
    if (p.method === 'pearson' && p.cls === 'all' && p.transform === 'none') topPairs = pairs;
    fill(
      box,
      h('div', { class: 'charts' }, figure(K.chartTitle(N.methods[p.method], p.cls === 'all' ? N.allClasses : N.classes[p.cls]), hw.drawHeatmap, view.heatmapData(matrix, F.decimal), { tip: view.tips.heatmap(matrix, text.tips), link: view.links.pairs(pairs) })),
      subtitle(K.pairsTitle),
      table('compact', [K.pairCols.rank, K.pairCols.x, K.pairCols.y, K.pairCols.r], pairs.map((q, k) => ({ cells: [{ head: true, text: String(k + 1) }, { node: h('code', { text: hw.NSL_VARIABLES[q.i] }) }, { node: h('code', { text: hw.NSL_VARIABLES[q.j] }) }, { text: F.num(q.r, 4) }] })), view.LINKED_TABLES.pairs),
      pairs.length >= 2 && h('p', { text: K.after(pairs, hw.NSL_VARIABLES) }),
      h('p', { text: K.caution }),
    );
    updateConclusion();
  };
  const set = (patch) => {
    Object.assign(p, patch);
    update();
  };
  update();
  return [
    paras(K.paras),
    choices(K.methodLabel, ['pearson', 'spearman'].map((v) => [v, N.methods[v]]), p.method, (method) => set({ method })),
    choices(K.classLabel, [['all', N.allClasses], ...hw.CLASSES.map((c) => [c, N.classes[c]])], p.cls, (cls) => set({ cls })),
    choices(K.transformLabel, hw.TRANSFORMS.map((t) => [t, N.transforms[t]]), p.transform, (transform) => set({ transform })),
    box,
  ];
}

function cpaBlock() {
  const C = text.cpa;
  const s = hw.cpaTheory(hw.CPA_DEFAULT.sigma, 'sbox');
  const x = hw.cpaTheory(hw.CPA_DEFAULT.sigma, 'xor');
  const d = s.ghost ^ hw.FIPS197_KEY[0];
  return [paras(C.paras), formulas(C.formulas), h('p', { text: C.regression }), h('p', { text: C.ghosts({ kappa: s.kappa[d], d }, { one: x.kappa[1], complement: x.kappa[0xff] }) }), h('p', { text: C.traces(hw.normalQuantile(1 - 1e-4)) }), note(C.simulated)];
}

const hexKey = (bytes) => bytes.map((b) => b.toString(16).padStart(2, '0')).join('');

function tryCpaBlock() {
  const T = text.tryCpa;
  const N = text.names;
  const F = text.fmt;
  const p = state.cpa;
  // the two charts are made once and then redrawn in place: the zoom stays while the sliders move
  const barsBox = h('div', { class: 'charts' });
  const evolutionBox = h('div', { class: 'charts' });
  const result = h('div');
  const after = h('div');
  let barsFig = null;
  let evolutionFig = null;
  const update = () => {
    const sigma = hw.CPA_NOISES[p.sigma];
    const count = hw.CPA_SIZES[p.N];
    const traces = hw.cpaTraces(count, sigma);
    attack = { ...hw.cpaByte(traces, p.byte, count, p.target), sigma };
    const theory = hw.cpaTheory(sigma, p.target, hw.FIPS197_KEY[p.byte]);
    const rows = hw.cpaEvolution(traces, p.byte, p.target);
    const key = hw.cpaKey(traces, count, p.target);
    const barsLabel = T.barsTitle(count, p.byte, N.targets[p.target]);
    const barsTip = view.tips.bars(attack, text.tips);
    const evolutionTip = view.tips.evolution(rows, text.tips);
    if (!barsFig) {
      barsFig = figure(barsLabel, hw.drawBars, view.barsData(attack, F.decimal), { tip: barsTip, items: view.legends.bars(text), keep: keep('bars') });
      evolutionFig = figure(T.evolutionTitle(p.byte), hw.drawLineChart, view.evolutionData(rows, F.decimal), { tip: evolutionTip, items: view.legends.evolution(text), keep: keep('evolution'), link: view.links.evolution });
      barsBox.replaceChildren(barsFig);
      evolutionBox.replaceChildren(evolutionFig);
    } else {
      refreshFigure(barsFig, barsLabel, view.barsData(attack, F.decimal), barsTip);
      refreshFigure(evolutionFig, T.evolutionTitle(p.byte), view.evolutionData(rows, F.decimal), evolutionTip);
    }
    result.replaceChildren(caption(h('p', null, h('strong', { text: T.result(attack, theory) }))), p.target === 'xor' ? h('p', { text: T.xor(attack) }) : '');
    after.replaceChildren(
      h('p', { text: T.needed(theory, view.stableFrom(rows)) }),
      h('details', { class: 'details' }, h('summary', { text: T.evolutionTitle(p.byte) }), table('compact num', ['N', 'right', 'wrong', 'key', 'rank'].map((c) => T.evolutionCols[c]), rows.map((r) => ({ cells: [{ head: true, text: F.int(r.N) }, { text: F.num(r.right, 4) }, { text: F.num(r.wrong, 4) }, { node: h('code', { text: F.hex(r.wrongKey) }) }, { text: F.int(r.rank) }] })), view.LINKED_TABLES.evolution)),
      subtitle(T.keyTitle(count)),
      table('compact num', ['byte', 'found', 'right', 'rank', 'r'].map((c) => T.keyCols[c]), key.bytes.map((b) => ({ class: b.best === b.right ? null : 'is-marked', cells: [{ head: true, text: String(b.j) }, { node: h('code', { text: F.hex(b.best) }) }, { node: h('code', { text: F.hex(b.right) }) }, { text: F.int(b.rank) }, { text: F.num(b.rRight, 4) }] }))),
      caption(h('p', null, h('strong', { text: T.keyResult(key, hexKey) }))),
    );
    updateTests();
    updateConclusion();
  };
  const sigmaSlider = slider('hw8-cpa-sigma', T.sigmaLabel(hw.CPA_NOISES[p.sigma]), hw.CPA_NOISES.length - 1, p.sigma, (v) => {
    p.sigma = v;
    sigmaSlider.label(T.sigmaLabel(hw.CPA_NOISES[v]));
    update();
  });
  const tracesSlider = slider('hw8-cpa-traces', T.tracesLabel(hw.CPA_SIZES[p.N]), hw.CPA_SIZES.length - 1, p.N, (v) => {
    p.N = v;
    tracesSlider.label(T.tracesLabel(hw.CPA_SIZES[v]));
    update();
  });
  update();
  return tryBox(
    'hw8-try-cpa',
    text.sections.tryCpa,
    h('p', { text: T.intro }),
    sigmaSlider.el,
    tracesSlider.el,
    h('div', { class: 'selects' }, select('hw8-cpa-byte', T.byteLabel, Array.from({ length: 16 }, (_, j) => [j, `${j} (${F.hex(hw.FIPS197_KEY[j])})`]), p.byte, (v) => {
      p.byte = Number(v);
      update();
    })),
    choices(T.targetLabel, hw.CPA_TARGETS.map((t) => [t, N.targets[t]]), p.target, (target) => {
      p.target = target;
      update();
    }),
    barsBox,
    result,
    evolutionBox,
    after,
  );
}

function securitySection() {
  const S = text.sections;
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw8-security', 0, S.security),
    h('p', { text: text.security.intro }),
    title('hw8-nslkdd', 1, S.nslkdd),
    nslkddBlock(),
    title('hw8-cpa', 1, S.cpa),
    cpaBlock(),
    tryCpaBlock(),
    title('hw8-defences', 1, S.defences),
    paras(text.defences.paras),
  );
}

// ---------------------------------------------------------------------------
// 4. Le verifiche, 5. il riepilogo, 6. la storia, 7. le conclusioni
// ---------------------------------------------------------------------------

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

/** The cells of a row of the summary of the tests, in the words of the current language. */
function testCells(r) {
  const T = text.tests;
  const F = text.fmt;
  const rows = T.rows;
  let head;
  if (r.key === 'chosen') head = rows.chosen(data.label);
  else if (r.key === 'sampling') head = rows.sampling(r.sampling);
  else if (r.key === 'cpa') head = rows.cpa(r.cpa);
  else head = rows[r.key];
  if (r.key === 'sampling') return { ...head, statistic: T.share(r.value), p: F.na, verdict: F.na, expected: T.expected[r.expected], rejected: false };
  if (r.key === 'identity') return { ...head, statistic: T.exactCount(r.value, r.total), p: F.na, verdict: F.na, expected: T.expected.identity, rejected: false };
  if (r.key === 'cpa') return { ...head, statistic: T.rank(r.value), p: F.na, verdict: r.value === 1 ? T.verdicts.reject : T.verdicts.accept, expected: T.expected.cpa, rejected: r.value === 1 };
  const symbols = { t: 't', r: 'r', rho_s: 'ρ_s', tau: 'τ_b' };
  return { ...head, statistic: `${symbols[r.statistic]} = ${F.num(r.value, 4)}`, p: F.p(r.p, r.log10p), verdict: r.reject ? T.verdicts.reject : T.verdicts.accept, expected: T.expected[r.expected], rejected: r.reject };
}

function updateTests() {
  if (!regions.tests) return;
  const T = text.tests;
  if (!ranks) {
    fill(regions.tests, h('p', { text: T.intro }), h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
    return;
  }
  const rows = view.testRows({ m: usable() ? data.m : null, sampling: samplingRun, identity, ranks, cpa: attack });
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
    !rows.some((r) => r.key === 'sampling') && note(T.pending),
  );
}

function historySection() {
  const H = text.history;
  return h(
    'section',
    { class: `${SECTION_CLASS} far` },
    title('hw8-history', 0, text.sections.history),
    h('p', { text: H.intro }),
    h('ol', { class: 'timeline' }, H.items.map((e) => h('li', { class: 'is-context' }, h('span', { class: 'year', text: e.year }), h('div', null, h('strong', { text: e.title }), h('p', { text: e.text }))))),
    h('p', { text: H.after }),
  );
}

function updateConclusion() {
  if (!regions.conclusion) return;
  if (!usable() || !identity || !attack || !topPairs) {
    fill(regions.conclusion, h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
    return;
  }
  fill(
    regions.conclusion,
    paras(text.conclusion.paras({ bytes: facts.bytes, label: data.label, m: data.m, exact: data.exact.e.ok && data.exact.e.equal, identity: identity.length + 1, topPair: topPairs[0].r, cpa: { N: attack.N, sigma: attack.sigma, j: attack.j, rank: attack.rank } })),
  );
}

// ---------------------------------------------------------------------------
// Il dataset cambia: le sezioni che ne dipendono si ridisegnano
// ---------------------------------------------------------------------------

function changeDataset() {
  computeDataset();
  state.line = usable() ? view.lineStart(data.m) : null;
  fill(regions.stats, datasetStats());
  fill(regions.chart, datasetChart());
  fill(regions.sources, datasetSources());
  if (regions.useButton) {
    const inUse = state.choice.source === 'yours';
    regions.useButton.disabled = inUse;
    regions.useButton.textContent = inUse ? text.tryPoints.inUse : text.tryPoints.use;
  }
  const ok = usable();
  fill(regions.covariance, ok && covarianceBlock());
  fill(regions.geometry, ok && geometryBlock());
  fill(regions.sampling, samplingBlock());
  fill(regions.solution, ok && solutionBlock());
  fill(regions.tryLine, ok && tryLineBlock());
  fill(regions.lines, ok && linesBlock());
  updateGeometric();
  fill(regions.explained, ok && explainedBlock());
  fill(regions.inference, ok && inferenceBlock());
  updateTests();
  updateConclusion();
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
  document.title = 'Homework #8 - Statistics';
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
  text = HW8_TEXTS[state.lang];
  cancelAnimationFrame(sampling.frame);
  renderChrome();
  computeDataset();
  // the reader's points are written again with the decimal separator of the language
  state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, text.fmt.decimal), header: false };
  regions.checks = h('div');
  regions.tests = h('div');
  regions.conclusion = h('div');
  const app = document.getElementById('app');
  fill(
    app,
    assignmentSection(),
    correlationSection(),
    regressionSection(),
    securitySection(),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw8-checks', 0, text.sections.checks), regions.checks),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw8-tests', 0, text.sections.tests), regions.tests),
    historySection(),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw8-conclusion', 0, text.sections.conclusion), regions.conclusion),
    toTopButton(),
  );
  changeDataset();
  updateRanks();
  updateVerify();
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
  render();
  // i calcoli lenti partono dopo il primo disegno della pagina
  setTimeout(() => {
    try {
      identity = view.identityRows();
      ranks = view.rankRows();
      checkRows = hw.verifyAll();
    } catch (error) {
      checkRows = [{ group: 'data', name: text.ui.error(error instanceof Error ? error.message : String(error)), expected: '', actual: '', ok: false }];
    }
    updateRanks();
    updateGeometric();
    updateVerify();
    updateTests();
    updateConclusion();
  }, 50);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
