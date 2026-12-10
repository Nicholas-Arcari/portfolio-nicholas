// src/pages/statistics/hw10/standalone/app.js
// L'interfaccia del programma scaricabile dell'Homework #10, in JavaScript
// puro: niente React, niente dipendenze. Disegna le stesse sezioni della
// pagina del sito con gli stessi testi (texts.js), la stessa logica di
// presentazione (view.js) e gli stessi calcoli (homework10.js). La build
// (build/homework-standalone.js) lo unisce al kit dei grafici, a view.js e a
// texts.js in un unico app.js, uno script classico che si apre anche da
// file:// con un doppio clic su index.html.
//
// E' lo scheletro pronto prima della consegna: il generatore messo alla
// prova, con i comandi e il grafico interattivo, le verifiche e il riepilogo
// dei test funzionano gia'. Le sezioni del compito si aggiungono in render(),
// nell'ordine della pagina.
//
// Ogni testo entra nella pagina con textContent, mai come HTML.
import * as hw from '../homework10.js';
import * as view from '../view.js';
import { HW10_TEXTS, originalAssignment } from '../texts.js';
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
const regions = {};

// i modelli delle sezioni con i comandi: i loro parametri non dipendono dalla lingua, e restano quando la pagina si ridisegna
const models = { sample: kit.createModel(view.MODELS.sample) };
// quello che nella pagina di adesso segue un modello: si stacca prima di ridisegnarla
let following = [];
const follow = (model, update) => following.push(model.subscribe(update));

// le verifiche, calcolate una volta dopo il primo disegno
let checkRows = null;

// ---------------------------------------------------------------------------
// DOM: un aiutante minimo, i grafici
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
const note = (t) => h('p', { class: 'note', text: t });
const pending = (t) => h('p', { class: 'note pending', role: 'status', text: t });
const section = (...children) => h('section', { class: 'section' }, children);
const charts = (...figures) => h('div', { class: 'charts' }, figures);
const caption = (label) => h('div', { class: 'caption line', 'aria-live': 'polite' }, h('p', null, h('strong', { text: label })));
/** A new text for a caption, in place: the live region stays the same and announces it. */
const setCaption = (el, label) => {
  el.querySelector('strong').textContent = label;
};

// what the reader hid in the legends: it outlives the charts, which are made again when the language changes
const kept = {};
const keep = (name) => {
  if (!kept[name]) kept[name] = new Set();
  return kept[name];
};

/**
 * A chart (chartkit/kitDom.js): drawn by homework10.js, with its legend
 * (`items`), its label under the pointer (`tip`), the zoom and the player of
 * an `animation`. `keep` is the set of the hidden items that outlives it.
 */
function figure(label, draw, data, { wide = false, tip = null, items = null, note: noteText = null, keep: hiddenItems = null, animation = null } = {}) {
  return kit.createFigure({ label, draw, data, palette: palette(), lib: hw, schedule: view.scheduleFrameJob, lang: state.lang, tip, items, note: noteText, keep: hiddenItems, wide, animation });
}

/** Replaces the content of a region, releasing the charts it contained and their labels. */
function fill(region, ...nodes) {
  kit.releaseFigures(region);
  region.replaceChildren(...nodes.flat(Infinity).filter((n) => n !== null && n !== undefined && n !== false));
}

/** A table of text in a few columns: on phones each row becomes a card. Rows of cells, each { text | node, class?, head? } (head: a row header, th). */
function discussion(className, headers, rows) {
  return h(
    'table',
    { class: `table discussion ${className}` },
    h('thead', null, h('tr', null, headers.map((x) => h('th', { scope: 'col', text: x })))),
    h('tbody', null, rows.map((row) => h('tr', { class: row.class || null }, row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { scope: cell.head ? 'row' : null, 'data-label': headers[i], class: cell.class || null }, cell.node || cell.text))))),
  );
}

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  const A = text.assignment;
  const blocks = originalAssignment();
  return section(
    title('hw10-assignment', 0, text.sections.assignment),
    paras(A.intro),
    h(
      'details',
      { class: 'original', open: true },
      h('summary', { text: A.originalTitle }),
      blocks.length === 0
        ? note(A.missing)
        : [
          note(A.originalNote),
          h(
            'blockquote',
            { lang: 'en' },
            blocks.map((block) => {
              if (block.type === 'title') return h('p', null, h('strong', { text: block.text }));
              if (block.type === 'list') return h('ul', null, block.items.map((item) => h('li', { text: item })));
              if (block.type === 'link') return h('p', null, h('a', { href: block.href, target: '_blank', rel: 'noopener noreferrer', text: block.text }));
              return h('p', { text: block.text });
            }),
          ),
        ],
    ),
  );
}

// ---------------------------------------------------------------------------
// 1.1 Il generatore alla prova
// ---------------------------------------------------------------------------

/** What 1.1 shows with the parameters of now: the sample, the data and the animation of its chart, its words. */
function sampleChart() {
  const sample = hw.drawSample(models.sample.get().params);
  const data = view.sampleData(sample, text.fmt.decimal);
  return {
    sample,
    data,
    animation: view.sampleAnimation(sample, data),
    tip: view.tips.sample(sample, text.tips),
    label: text.generator.chartTitle(sample),
    readout: text.generator.readout(sample, hw.LAWS[sample.law]),
  };
}

function generatorBlock() {
  const G = text.generator;
  const start = sampleChart();
  const fig = figure(start.label, hw.drawHistogram, start.data, { wide: true, tip: start.tip, items: view.legends.sample(text.legends), note: G.note, keep: keep('sample'), animation: start.animation });
  const readout = caption(start.readout);
  updateTests(start.sample);
  follow(models.sample, () => {
    const now = sampleChart();
    fig.kit.setData(now.data);
    fig.kit.setAnimation(now.animation);
    fig.kit.setTip(now.tip);
    fig.kit.setLabel(now.label);
    setCaption(readout, now.readout);
    updateTests(now.sample);
  });
  return [paras(G.intro), formulas(G.formulas), kit.modelControls(models.sample, view.controls.sample(text.controls), state.lang), charts(fig), readout, h('p', { text: G.after })];
}

// ---------------------------------------------------------------------------
// 1.2 Le verifiche, 2. il riepilogo dei test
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
        discussion(
          '',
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

function updateTests(sample) {
  const T = text.tests;
  fill(
    regions.tests,
    h('p', { text: T.intro }),
    discussion(
      'summary summary-tests',
      [T.cols.subject, T.cols.hypothesis, T.cols.statistic, T.cols.p, T.cols.verdict, T.cols.expected],
      view.testRows(sample).map((r) => {
        const c = view.testCells(r, text);
        return { class: c.rejected ? 'is-rejected' : null, cells: [{ head: true, text: c.subject }, { text: c.hypothesis }, { text: c.statistic }, { text: c.p }, { text: c.verdict }, { text: c.expected }] };
      }),
    ),
  );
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
  const S = text.sections;
  renderChrome();
  following.forEach((stop) => stop());
  following = [];
  regions.checks = h('div');
  regions.tests = h('div');
  fill(
    document.getElementById('app'),
    assignmentSection(),
    section(
      title('hw10-task', 0, S.task),
      paras(text.task.intro),
      title('hw10-generator', 1, S.generator),
      generatorBlock(),
      title('hw10-checks', 1, S.checks),
      regions.checks,
    ),
    section(title('hw10-tests', 0, S.tests), regions.tests),
    section(title('hw10-history', 0, S.history), paras(text.history.intro)),
    section(title('hw10-conclusion', 0, S.conclusion), paras(text.conclusion.paras)),
    toTopButton(),
  );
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
  render();
  // le verifiche partono dopo il primo disegno della pagina
  setTimeout(() => {
    checkRows = hw.verifyAll();
    updateVerify();
  }, 50);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
