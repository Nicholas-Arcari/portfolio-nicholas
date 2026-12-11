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
import * as hw from '../homework4.js';
import * as view from '../view.js';
import { GUIDES } from '../guides.js';
import { HW4_TEXTS, originalAssignment } from '../texts.js';
import { el as h } from '../../chartkit/kitEl.js';
import { chartMaker, choices, fill, indexPlayer, refresh, slider, ticker } from '../../chartkit/kitPage.js';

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
