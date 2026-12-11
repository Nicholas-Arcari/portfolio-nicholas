// src/pages/statistics/hw3/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework3.js); i pezzi di pagina e chi costruisce i grafici
// sono quelli del kit (chartkit/kitPage.js). La build
// (build/homework-standalone.js) lo unisce a view.js, guides.js e texts.js in
// un unico app.js, uno script classico che si apre anche da file:// con un
// doppio clic su index.html.
//
// Da file:// i worker non partono: la simulazione gira qui, a fette di pochi
// millisecondi, e la pagina resta reattiva mentre i numeri arrivano; intanto
// l'animazione delle traiettorie, che non ne ha bisogno, funziona gia'.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
import * as hw from '../homework3.js';
import * as view from '../view.js';
import { GUIDES } from '../guides.js';
import { HW3_TEXTS, originalAssignment } from '../texts.js';
import { el as h } from '../../chartkit/kitEl.js';
import { chartMaker, choices, fill, indexPlayer, refresh, slider } from '../../chartkit/kitPage.js';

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
  epsilon: hw.DEFAULT_EPSILON,
  sweep: { quantity: 'mean' },
  normal: { model: 'rademacher' },
  anim: { model: 'rademacher', quantity: 'sum', speed: 1 },
};
let text = HW3_TEXTS[state.lang];
const regions = {};
const controls = { fields: {} };
let settling = null; // the fields have just changed: the simulation waits for them to stop

// I risultati gia' calcolati (gli ultimi), quelli mostrati e la simulazione in corso
const results = new Map();
const computation = { shown: null, error: null, running: null };
// the animation of the trajectories, { source, chart, stage, legend } of the kit
let paths = null;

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
const { figure, shared, source, tie } = chartMaker({ lib: hw, schedule: view.scheduleFrameJob, guides: GUIDES, lang: () => state.lang, palette });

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

const modelOptions = () => hw.MODELS.map((m) => [m, text.modelNames[m]]);

// ---------------------------------------------------------------------------
// I due n che si possono far scorrere: quelli delle sezioni 2.1 e 5.1
// ---------------------------------------------------------------------------

const lastIndex = () => (computation.shown ? computation.shown.models.bernoulli.points.length - 1 : 0);

const players = {
  sweep: indexPlayer({ last: lastIndex, update: () => updateSweep() }),
  // si parte da n = 100: abbastanza grande per la campana, abbastanza piccolo per vedere i gradini
  normal: indexPlayer({ last: lastIndex, fallback: () => (computation.shown ? view.pointIndex(computation.shown.models.rademacher, 100) : 0), update: () => updateNormal() }),
};

// the charts of those two sections, changed in place while n runs (their zoom and their legends stay)
const sweepView = { figs: null, results: null, page: null };
const normalView = { figs: null, stats: null, results: null, page: null };
/** Whether the charts of a region can be changed in place: made for the same results, since the last drawing of the page. */
const sameFigures = (kept, results) => !!kept.figs && kept.results === results && kept.page === regions.page;

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  return h(
    'section',
    { class: 'section' },
    title('hw3-assignment', 0, text.sections.assignment),
    paras(text.assignment.intro),
    h(
      'details',
      { class: 'original', open: true },
      h('summary', { text: text.assignment.originalTitle }),
      h('p', { class: 'note', text: text.assignment.originalNote }),
      h('blockquote', { lang: 'en' }, originalAssignment().map((block) => h('p', { text: block.text }))),
    ),
  );
}

// ---------------------------------------------------------------------------
// 1. Il modello, i campi, l'animazione e le verifiche
// ---------------------------------------------------------------------------

function modelSection() {
  const S = text.sections;
  const I = text.input;
  const Q = text.quantities;
  regions.models = h('div');
  regions.status = h('div');
  regions.verify = h('div');
  regions.simTests = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw3-model', 0, S.model),
    paras(text.model.intro),
    formulas(text.model.formulas, text.model.formulasTitle),
    title('hw3-models', 1, S.models),
    regions.models,
    title('hw3-quantities', 1, S.quantities),
    paras(Q.intro),
    subtitle(Q.tableTitle),
    table('discussion quantities', [Q.cols.quantity, Q.cols.mean, Q.cols.variance, Q.cols.sd, Q.cols.trend], Q.rows.map((row) => ({ cells: [{ text: row[0], head: true }, { text: row[1] }, { text: row[2] }, { text: row[3] }, { text: row[4] }] }))),
    paras(Q.after),
    title('hw3-input', 1, S.input),
    h('p', { text: I.intro }),
    inputsBlock(),
    regions.status,
    title('hw3-trajectories', 1, S.trajectories),
    trajectoriesBlock(),
    title('hw3-verify', 1, S.verify),
    regions.verify,
    regions.simTests,
  );
}

function updateModels() {
  const M = text.models;
  const F = text.fmt;
  const p = state.params.p;
  fill(
    regions.models,
    paras(M.intro),
    subtitle(M.tableTitle(p)),
    table(
      'discussion models',
      [M.cols.model, M.cols.values, M.cols.mu, M.cols.variance, M.cols.rho, M.cols.skewness],
      hw.MODELS.map((model) => {
        const mom = hw.modelMoments(model, p);
        return { cells: [{ text: text.modelNames[model], head: true }, { text: model === 'bernoulli' ? '{0, 1}' : '{-1, +1}' }, { text: F.num(mom.mu, 4) }, { text: F.num(mom.variance, 4) }, { text: F.num(mom.rho, 4) }, { text: F.num(mom.skewness, 4) }] };
      }),
    ),
    paras(M.after),
  );
}

// --- 1.3 I campi ----------------------------------------------------------------

const FIELDS = [
  ['p', 'pText', 'hw3-p', 'decimal'],
  ['n', 'nText', 'hw3-n', 'numeric'],
  ['m', 'mText', 'hw3-m', 'numeric'],
  ['seed', 'seedText', 'hw3-seed', 'numeric'],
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
  updateInputs();
}

function fieldError(r, key) {
  const I = text.input;
  if (r.ok) return null;
  if (r.error === 'range') return I.errors.range(...I.limits[key]);
  return I.errors[r.error](r.text);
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
    updateModels();
    clearTimeout(settling);
    settling = setTimeout(() => {
      state.target = { ...state.params };
      startComputation();
      createAnimation();
    }, 400);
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

// --- 1.4 Le traiettorie -----------------------------------------------------------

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
    choices('paths-model', T.modelLabel, modelOptions(), state.anim.model, (model) => {
      state.anim.model = model;
      createAnimation();
    }),
    choices('paths-quantity', T.quantityLabel, hw.QUANTITIES.map((q) => [q, text.trajectoryNames[q]]), state.anim.quantity, (quantity) => {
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
  controls.caption.textContent = T.caption(st, text.trajectoryNames[st.quantity]);
  controls.caption.setAttribute('aria-live', st.playing ? 'off' : 'polite');
  let label = T.play;
  if (st.playing) label = T.pause;
  else if (st.k > 0 && !st.done) label = T.resume;
  controls.play.textContent = label;
}

/** The animation of the attackers of the last simulation started, for the chosen model: other attackers, another canvas. */
function createAnimation() {
  if (!regions.trajectories.isConnected) return;
  const options = view.animationOptions(state.target, state.anim.model);
  fill(regions.trajectoriesIntro, paras(text.trajectories.intro(options.shown, options.sample)));
  paths = source('trajectories/paths', {
    label: text.sections.trajectories,
    kind: 'anim',
    items: view.legends.trajectories(text),
    attrs: { role: 'img' },
    zoom: {},
    make: (canvas, common) => hw.createTrajectoryAnimation(canvas, { ...options, ...common, quantity: state.anim.quantity, speed: view.ANIMATION.speeds[state.anim.speed], decimal: text.fmt.decimal, describe: view.tips.trajectory(text), onUpdate: updateCaption }),
  });
  fill(regions.trajectories, h('div', { class: 'figure' }, paths.stage), paths.legend);
}

// --- 1.5 Verifiche -----------------------------------------------------------------

let checkRows = null;

function updateVerify() {
  const V = text.verify;
  if (!checkRows) {
    fill(regions.verify, h('p', { text: V.intro }), h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
    return;
  }
  const ok = checkRows.filter((r) => r.ok).length;
  const groups = ['generator', 'functions'].map((group) => ({ group, rows: checkRows.filter((r) => r.group === group) }));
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

function updateSimTests() {
  const s = computation.shown;
  fill(regions.simTests, s && tests('sim', s));
}

// ---------------------------------------------------------------------------
// 2. Le distribuzioni
// ---------------------------------------------------------------------------

function distributionsSection() {
  const S = text.sections;
  const W = text.sweep;
  regions.sweep = h('div');
  regions.moments = h('div');
  regions.choice = h('div');
  controls.sweepSlider = emptySlider('hw3-sweep-n', players.sweep.choose);
  controls.sweepPlay = h('button', { type: 'button', class: 'btn alt', 'data-control': 'sweep-play', text: W.play, onclick: players.sweep.toggle });
  return h(
    'section',
    { class: 'section' },
    title('hw3-distributions', 0, S.distributions),
    paras(text.distributions.intro),
    title('hw3-sweep', 1, S.sweep),
    paras(W.intro),
    choices('sweep-quantity', W.quantityLabel, hw.QUANTITIES.map((q) => [q, text.quantityNames[q]]), state.sweep.quantity, (quantity) => {
      state.sweep.quantity = quantity;
      updateSweep();
    }),
    h('div', { class: 'slider-row' }, controls.sweepSlider.el, controls.sweepPlay),
    regions.sweep,
    paras(W.after),
    title('hw3-moments', 1, S.moments),
    regions.moments,
    title('hw3-choice', 1, S.choice),
    regions.choice,
  );
}

function updateSweep() {
  const W = text.sweep;
  const s = computation.shown;
  controls.sweepPlay.textContent = players.sweep.playing() ? W.pause : W.play;
  controls.sweepSlider.input.disabled = !s;
  if (!s) {
    controls.sweepSlider.set(0, 0, W.nLabel(0));
    fill(regions.sweep, pending());
    return;
  }
  const g = players.sweep.index();
  const { quantity } = state.sweep;
  const { n } = s.models.bernoulli.points[g];
  controls.sweepSlider.set(lastIndex(), g, W.nLabel(n));
  const charts = hw.MODELS.map((model) => {
    const data = view.sweepChart(s.models[model], g, quantity, text.fmt.decimal);
    return { model, label: W.chart(text.modelNames[model], text.quantityNames[quantity], n, s.params.m), data, tip: view.tips.histogram(data, text.tips), note: W.stats(text.modelNames[model], view.quantityStats(s.models[model], g, quantity), quantity) };
  });
  // another n or another quantity: the same figures, changed in place
  if (sameFigures(sweepView, s)) {
    charts.forEach((c, i) => {
      refresh(sweepView.figs[i], c.label, c.data, c.tip);
      sweepView.figs[i].kit.setNote(c.note);
    });
    return;
  }
  const figs = charts.map((c) => figure(`sweep/${c.model}`, c.label, hw.drawHistogram, c.data, { wide: false, tip: c.tip, note: c.note }));
  Object.assign(sweepView, { figs, results: s, page: regions.page });
  // una legenda sola per i due istogrammi
  fill(regions.sweep, h('div', { class: 'charts' }, figs), shared('sweep', view.legends.sweep(text), figs));
}

function updateMoments() {
  const M = text.moments;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.moments, pending());
    return;
  }
  const B = s.models.bernoulli.mom;
  const R = s.models.rademacher.mom;
  fill(
    regions.moments,
    h('p', { text: M.intro }),
    subtitle(M.tableTitle),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact moments',
        [M.cols.n, `${M.cols.bMean} (${F.num(B.mu, 4)})`, `${M.cols.bVar} (${F.num(B.variance, 4)})`, `${M.cols.rMean} (${F.num(R.mu, 4)})`, `${M.cols.rVar} (${F.num(R.variance, 4)})`],
        view.momentRows(s).map((r) => ({ cells: [{ text: F.int(r.n) }, { text: F.num(r.bMean, 4) }, { text: F.num(r.bVar, 4) }, { text: F.num(r.rMean, 4) }, { text: F.num(r.rVar, 4) }] })),
      ),
    ),
    paras(M.after(s)),
  );
}

/** Section 2.3: the attackers needed at every n, in red when more than the simulated ones. */
function updateChoice() {
  const C = text.choice;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.choice, pending());
    return;
  }
  const m = s.params.m;
  const need = (v) => ({ text: C.count(v), class: v > m ? 'over' : null });
  fill(
    regions.choice,
    paras(C.intro),
    formulas(C.formulas, C.formulasTitle),
    subtitle(C.tableTitle(state.epsilon, m)),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact choice',
        ['n', 'pB', 'mB', 'pR', 'mR', 'd', 'mD'].map((k) => C.cols[k]),
        view.choiceRows(s, state.epsilon).map((r) => ({ cells: [{ text: F.int(r.n) }, { text: F.small(r.pB) }, need(r.mB), { text: F.small(r.pR) }, need(r.mR), { text: F.num(r.d, 4) }, need(r.mD)] })),
      ),
    ),
    paras(C.after(s, state.epsilon)),
  );
}

// ---------------------------------------------------------------------------
// 3. La legge dei grandi numeri
// ---------------------------------------------------------------------------

function llnSection() {
  const S = text.sections;
  const C = text.convergence;
  const [lo, hi] = hw.EPSILON_RANGE;
  regions.convergence = h('div');
  regions.bounds = h('div');
  const label = h('label', { for: 'hw3-epsilon', text: C.epsilonLabel(state.epsilon) });
  const input = h('input', {
    id: 'hw3-epsilon',
    'data-control': 'epsilon',
    type: 'range',
    min: Math.round(lo * 100),
    max: Math.round(hi * 100),
    step: 1,
    'aria-valuetext': C.epsilonLabel(state.epsilon),
    oninput: (e) => {
      state.epsilon = Number(e.target.value) / 100;
      label.textContent = C.epsilonLabel(state.epsilon);
      input.setAttribute('aria-valuetext', label.textContent);
      updateConvergence();
      updateBounds();
      updateChoice();
    },
  });
  input.value = String(Math.round(state.epsilon * 100));
  return h(
    'section',
    { class: 'section' },
    title('hw3-lln', 0, S.lln),
    paras(text.lln.intro),
    title('hw3-convergence', 1, S.convergence),
    h('p', { text: C.intro }),
    h('div', { class: 'slider-row' }, h('div', { class: 'slider' }, label, input)),
    regions.convergence,
    title('hw3-bounds', 1, S.bounds),
    regions.bounds,
    title('hw3-strong', 1, S.strong),
    paras(text.strong.paras),
  );
}

function updateConvergence() {
  const C = text.convergence;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.convergence, pending());
    return;
  }
  const eps = state.epsilon;
  const rows = view.llnRows(s, eps);
  // la frazione, e sotto il suo intervallo al 95%
  const cell = (x) => h('span', null, F.num(x.rate, 4), h('span', { class: 'interval', text: `${F.num(x.interval[0], 4)}-${F.num(x.interval[1], 4)}` }));
  const B = text.modelNames.bernoulli;
  const R = text.modelNames.rademacher;
  // una legenda per i due grafici; la frazione simulata e quella esatta sono anche le colonne della tabella
  const figs = hw.MODELS.map((model) => figure(`convergence/${model}`, C.chart(text.modelNames[model], eps), hw.drawLineChart, view.llnChart(rows[model], F.decimal), { wide: false, reveal: 180, tip: view.tips.lln(rows[model], text.tips), link: view.links.lln }));
  const frequencies = table(
    'compact lln',
    [C.cols.n, `${B}: ${C.cols.simulated}`, `${B}: ${C.cols.exact}`, `${R}: ${C.cols.simulated}`, `${R}: ${C.cols.exact}`],
    rows.bernoulli.map((b, i) => ({ cells: [{ text: F.int(b.n) }, { node: cell(b) }, { text: F.small(b.exact) }, { node: cell(rows.rademacher[i]) }, { text: F.small(rows.rademacher[i].exact) }] })),
    view.LINKED_TABLES.lln,
    [null, 'series:0', 'series:1', 'series:0', 'series:1'],
  );
  const legend = tie('convergence', view.legends.lln(text), frequencies);
  fill(
    regions.convergence,
    h('div', { class: 'charts' }, figs),
    shared('convergence', legend.items, figs, legend.onHide),
    subtitle(C.tableTitle(eps)),
    h('div', { class: 'scroll' }, frequencies),
    paras(C.after(s, eps)),
    tests('lln', s),
  );
}

function updateBounds() {
  const s = computation.shown;
  fill(regions.bounds, s ? paras(text.bounds.paras(s, state.epsilon)) : pending());
}

// ---------------------------------------------------------------------------
// 4. La varianza
// ---------------------------------------------------------------------------

function varianceSection() {
  regions.variance = h('div');
  return h('section', { class: 'section' }, title('hw3-variance', 0, text.sections.variance), regions.variance);
}

function updateVariance() {
  const V = text.variance;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.variance, pending());
    return;
  }
  const fits = view.varianceFits(s);
  // una legenda per i due grafici: le tre grandezze sono anche le righe della tabella, i valori esatti la colonna della teoria
  const figs = hw.MODELS.map((model) => figure(`variance/${model}`, V.chart(text.modelNames[model]), hw.drawLineChart, view.varianceChart(s.models[model], F.decimal), { wide: false, reveal: 180, tip: view.tips.variance(s.models[model], text.tips) }));
  const slopes = table(
    'discussion fits',
    [V.fitCols.quantity, V.fitCols.bernoulli, V.fitCols.rademacher, V.fitCols.theory],
    hw.QUANTITIES.map((q, i) => ({
      part: `series:${2 * i}`,
      cells: [
        { text: text.quantityNames[q], head: true },
        { text: `${F.num(fits.bernoulli[q], 4)} ± ${F.num(fits.bernoulli.error, 4)}` },
        { text: `${F.num(fits.rademacher[q], 4)} ± ${F.num(fits.rademacher.error, 4)}` },
        { text: F.int(view.VARIANCE_SLOPES[q]) },
      ],
    })),
    null,
    [null, null, null, 'theory'],
  );
  const legend = tie('variance', view.legends.variance(text), slopes);
  fill(
    regions.variance,
    h('p', { text: V.intro }),
    h('div', { class: 'charts' }, figs),
    shared('variance', legend.items, figs, legend.onHide),
    subtitle(V.fitTitle),
    slopes,
    paras(V.after(s)),
  );
}

// ---------------------------------------------------------------------------
// 5. Il teorema del limite centrale
// ---------------------------------------------------------------------------

function cltSection() {
  const S = text.sections;
  const N = text.normal;
  regions.normal = h('div');
  regions.speed = h('div');
  regions.drift = h('div');
  controls.normalSlider = emptySlider('hw3-clt-n', players.normal.choose);
  controls.normalPlay = h('button', { type: 'button', class: 'btn alt', 'data-control': 'clt-play', text: text.sweep.play, onclick: players.normal.toggle });
  return h(
    'section',
    { class: 'section' },
    title('hw3-clt', 0, S.clt),
    paras(text.clt.intro),
    title('hw3-normal', 1, S.normal),
    h('p', { text: N.intro }),
    choices('clt-model', N.modelLabel, ['rademacher', 'bernoulli'].map((m) => [m, N.models[m]]), state.normal.model, (model) => {
      state.normal.model = model;
      updateNormal();
    }),
    h('div', { class: 'slider-row' }, controls.normalSlider.el, controls.normalPlay),
    regions.normal,
    title('hw3-speed', 1, S.speed),
    regions.speed,
    title('hw3-bernoulli', 1, S.bernoulli),
    regions.drift,
  );
}

function updateNormal() {
  const N = text.normal;
  const F = text.fmt;
  const s = computation.shown;
  controls.normalPlay.textContent = players.normal.playing() ? text.sweep.pause : text.sweep.play;
  controls.normalSlider.input.disabled = !s;
  if (!s) {
    controls.normalSlider.set(0, 0, N.nLabel(0));
    fill(regions.normal, pending());
    return;
  }
  const M = s.models[state.normal.model];
  const g = players.normal.index();
  const { n } = M.points[g];
  const label = N.models[state.normal.model];
  controls.normalSlider.set(lastIndex(), g, N.nLabel(n));
  const hist = view.cltHistogram(M, g, F.decimal);
  const qq = view.qqData(M, g, F.decimal);
  const shape = N.stats(view.shapeAt(M, g));
  // another n or another model: the same figures, changed in place
  if (sameFigures(normalView, s)) {
    const [bell, quantiles] = normalView.figs;
    refresh(bell, N.histChart(label, n), hist, view.tips.histogram(hist, text.tips));
    refresh(quantiles, N.qqChart(label, n), qq, view.tips.qq(qq, text.tips));
    normalView.stats.textContent = shape;
    return;
  }
  const figs = [
    figure('normal/histogram', N.histChart(label, n), hw.drawHistogram, hist, { wide: false, tip: view.tips.histogram(hist, text.tips), items: view.legends.clt(text) }),
    figure('normal/quantiles', N.qqChart(label, n), hw.drawQQ, qq, { wide: false, tip: view.tips.qq(qq, text.tips), items: view.legends.qq(text) }),
  ];
  const stats = h('p', { class: 'stats', text: shape });
  Object.assign(normalView, { figs, stats, results: s, page: regions.page });
  fill(regions.normal, h('div', { class: 'charts' }, figs), stats, paras(N.after), tests('clt', s));
}

function updateSpeed() {
  const P = text.speed;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.speed, pending());
    return;
  }
  // una legenda per i due grafici
  const figs = ['rademacher', 'bernoulli'].map((model) => figure(`speed/${model}`, P.chart(text.modelNames[model]), hw.drawLineChart, view.distanceChart(s.models[model], s.params.m, F.decimal), { wide: false, reveal: 50, tip: view.tips.distance(s.models[model], text.tips) }));
  fill(
    regions.speed,
    h('p', { text: P.intro }),
    h('div', { class: 'charts' }, figs),
    shared('speed', view.legends.speed(text), figs),
    paras(P.after(s)),
  );
}

function updateDrift() {
  const D = text.bernoulli;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.drift, pending());
    return;
  }
  fill(
    regions.drift,
    h('p', { text: D.intro }),
    subtitle(D.tableTitle),
    h(
      'div',
      { class: 'scroll' },
      table(
        'compact drift',
        ['n', 'mean', 'sampleMean', 'skewness', 'sampleSkewness', 'distance'].map((k) => D.cols[k]),
        view.driftRows(s.models.bernoulli).map((r) => ({ cells: [{ text: F.int(r.n) }, { text: F.num(r.mean, 3) }, { text: F.num(r.sampleMean, 3) }, { text: F.num(r.skewness, 4) }, { text: F.num(r.sampleSkewness, 4) }, { text: F.num(r.distance, 4) }] })),
      ),
    ),
    paras(D.after(s)),
  );
}

// ---------------------------------------------------------------------------
// 6. Sistemi e attaccanti
// ---------------------------------------------------------------------------

function interpretationSection() {
  const S = text.sections;
  regions.size = h('div');
  regions.attackers = h('div');
  regions.aggregate = h('div');
  return h(
    'section',
    { class: 'section' },
    title('hw3-interpretation', 0, S.interpretation),
    paras(text.interpretation.intro),
    title('hw3-size', 1, S.size),
    regions.size,
    title('hw3-attackers', 1, S.attackers),
    regions.attackers,
    title('hw3-aggregate', 1, S.aggregate),
    regions.aggregate,
    title('hw3-limits', 1, S.limits),
    paras(text.limits.paras),
  );
}

function updateSize() {
  const Z = text.size;
  const s = computation.shown;
  if (!s) {
    fill(regions.size, pending());
    return;
  }
  const W = s.models.rademacher.walk;
  const data = view.arcsineChart(W, text.fmt.decimal);
  fill(
    regions.size,
    paras(Z.paras(s)),
    figure('size/ahead', Z.arcsineChart(W.even, s.params.m), hw.drawHistogram, data, { tip: view.tips.arcsine(data, text.tips), items: view.legends.arcsine(text) }),
    paras(Z.after),
    tests('walk', s),
  );
}

function updateAttackers() {
  const A = text.attackers;
  const F = text.fmt;
  const s = computation.shown;
  if (!s) {
    fill(regions.attackers, pending());
    return;
  }
  const G = s.models.bernoulli.groups;
  const n = s.params.n;
  fill(
    regions.attackers,
    h('p', { text: A.intro }),
    h(
      'div',
      { class: 'charts' },
      figure('attackers/best', A.bestChart(n), hw.drawLineChart, view.bestChart(G, F.decimal), { wide: false, reveal: 240, tip: view.tips.best(G, text.tips), items: view.legends.best(text) }),
      figure('attackers/found', A.probabilityChart(n), hw.drawLineChart, view.probabilityChart(G, F.decimal), { wide: false, reveal: 240, tip: view.tips.probability(G, text.tips), items: view.legends.probability(text) }),
    ),
    paras(A.after(s)),
  );
}

function updateAggregate() {
  const G = text.aggregate;
  const s = computation.shown;
  if (!s) {
    fill(regions.aggregate, pending());
    return;
  }
  const data = view.systemsChart(s.models.bernoulli, text.fmt.decimal);
  fill(
    regions.aggregate,
    paras(G.paras(s)),
    figure('aggregate/systems', G.systemsChart(s.params.n, s.params.m), hw.drawHistogram, data, { tip: view.tips.histogram(data, text.tips), items: view.legends.systems(text) }),
    paras(G.after),
  );
}

// ---------------------------------------------------------------------------
// 7, 8 e 9
// ---------------------------------------------------------------------------

function testsSection() {
  regions.tests = h('div');
  return h('section', { class: 'section' }, title('hw3-tests', 0, text.sections.tests), regions.tests);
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
    title('hw3-history', 0, text.sections.history),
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
  return h('section', { class: 'section' }, title('hw3-conclusion', 0, text.sections.conclusion), regions.conclusion);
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
  updateSimTests();
  updateSweep();
  updateMoments();
  updateChoice();
  updateConvergence();
  updateBounds();
  updateVariance();
  updateNormal();
  updateSpeed();
  updateDrift();
  updateSize();
  updateAttackers();
  updateAggregate();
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
  document.title = 'Homework #3 - Statistics';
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
  text = HW3_TEXTS[state.lang];
  regions.page = (regions.page || 0) + 1;
  renderChrome();
  const app = document.getElementById('app');
  fill(app, assignmentSection(), modelSection(), distributionsSection(), llnSection(), varianceSection(), cltSection(), interpretationSection(), testsSection(), historySection(), conclusionSection(), toTopButton());
  updateModels();
  updateInputs();
  updateVerify();
  updateResults();
  createAnimation();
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
