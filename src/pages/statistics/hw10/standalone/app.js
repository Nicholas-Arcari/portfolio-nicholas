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
import * as hw from '../homework10.js';
import * as view from '../view.js';
import { HW10_TEXTS } from '../texts.js';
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
    guide: block.guide || null,
    format: block.format || null,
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
  const source = kit.createSourceStage(canvas, editor, { palette: palette(), lib: hw, lang: state.lang, zoom: { drag: false, panKeys: 'shift' }, guide: block.guide || null, format: block.format || null });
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
