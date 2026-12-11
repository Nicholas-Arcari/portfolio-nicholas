// src/pages/statistics/chartkit/kitGuide.js
// La guida di un grafico, per chi non conosce la statistica: la domanda a cui
// il grafico risponde e pochi passi con parole di tutti i giorni, che
// accendono una parte alla volta e chiedono di toccare, spostare, scegliere,
// disegnare. Che cosa dicono i passi e' scritto nelle guide dell'homework
// (kitSteps.js); qui c'e' come si fa, un tipo di passo alla volta (KINDS): un
// tipo nuovo e' una voce in piu' nella tabella. Le parole vanno nella scheda
// (kitCard.js), il resto lo fa il grafico (kitChart.js) con i suoi plugin.
import { createCard } from './kitCard.js';
import { kitLabels } from './kitLabels.js';
import { inWords } from './kitSteps.js';
import { pixelAt } from './kitView.js';

const listOf = (v) => (v === null || v === undefined ? [] : Array.isArray(v) ? v : [v]);
const given = (v, c) => (typeof v === 'function' ? v(c) : v);

/** How often a step that waits for something looks whether it has happened. */
const LOOK_MS = 150;

/** How close, in pixels, the pointer must come to the place to find. */
const NEAR = 10;

/** The controls of the page that change the parameter `key` (or any, without a key): the nearest before the chart, as an object { list, params, onChange } that their adapter puts on the node. */
function controlsNear(host, key) {
  const boxes = [...document.querySelectorAll('.kit-controls')].filter((box) => box.kitControls && (!key || box.kitControls.list.some((control) => control.key === key)));
  const before = boxes.filter((box) => box.compareDocumentPosition(host) & Node.DOCUMENT_POSITION_FOLLOWING);
  const box = before.length ? before[before.length - 1] : boxes[0];
  return box ? box.kitControls : null;
}

const specOf = (near, key) => near && near.list.find((control) => control.key === key);

// the place a `find` step asks for: from its function, or from the family of the chart
const placeOf = (step, stage) => (typeof step.goal === 'function' ? step.goal(stage.context()) : stage.chart.family.place(stage.chart.getData(), step.goal, step.part || undefined));

// whether the thing under the pointer is the one to find
function reached(hit, place, chart) {
  if (!place) return false;
  // many bars in one column of pixels: the pointer is on all of them
  if (place.index !== undefined) return hit.index === undefined ? place.index >= hit.from && place.index < hit.to : hit.index === place.index;
  const f = chart.getFrame();
  if (!f || !hit.rect) return false;
  const at = pixelAt(f, place.x, place.y);
  const { x, y, width, height } = hit.rect;
  return at.x >= x - NEAR && at.x <= x + width + NEAR && at.y >= y - NEAR && at.y <= y + height + NEAR;
}

/**
 * The kinds of steps. A kind has only the methods it needs; `m` is what the
 * step remembers while the guide is open (m.done: the reader did it), `stage`
 * the chart and its tools:
 *   task                     the step asks for something
 *   enter(step, m, stage)    prepares the chart; may return the function that puts it back
 *   check(step, m, stage)    whether the thing asked for has happened, looked at every now and then
 *   view(step, m, stage)     what the card shows besides the words: { text, note, after, answers, control, actions }
 *   act(id, value, step, m, stage)   the reader pressed something
 */
export const KINDS = {
  say: {},

  find: {
    task: true,
    enter(step, m, stage) {
      return stage.chart.on('hit', (said) => {
        if (m.done || !said || !reached(said.hit, placeOf(step, stage), stage.chart)) return;
        m.said = said.text;
        stage.done();
      });
    },
    view: (step, m, { labels }) => ({
      text: labels.find[typeof step.goal === 'string' ? step.goal : 'place'],
      after: m.said ? labels.read(m.said) : null,
      actions: m.done ? [] : [{ id: 'show', label: labels.show }],
    }),
    act(id, value, step, m, stage) {
      const place = placeOf(step, stage);
      const said = place && stage.chart.read(place);
      m.said = said && said.text;
      stage.done();
    },
    marks(step, m, stage) {
      const place = m.done && placeOf(step, stage);
      if (!place) return [];
      if (place.index === undefined) return [{ type: 'point', x: place.x, y: place.y }];
      const said = stage.chart.read(place);
      return said ? [{ type: 'rect', rect: said.hit.rect }] : [];
    },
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
      const hide = [...new Set([...listOf(step.part), ...listOf(step.hide)])];
      chart.resetView();
      chart.setVeil(hide, step.given);
      // the pencil needs to know where the axes are, so it starts with the first drawing of the chart as it is now
      const start = () => pencil.start({ points: chart.family.trace(chart.getData(), listOf(step.part)[0]), given: step.given, hint: labels.here, onChange: stage.refresh });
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
    enter(step, m, { handles, context }) {
      const handle = given(step.handle, context());
      if (!handles || !handle) return null;
      handles.call(handle);
      return () => handles.call(null);
    },
    check(step, m, { controls, context }) {
      const near = controls(given(step.key, context()));
      return !!step.until(near ? near.params : {}, context());
    },
    view(step, m, { controls, context }) {
      const key = given(step.key, context());
      const spec = key && specOf(controls(key), key);
      // the control is looked up again at every use: the page may have made it anew
      return { control: spec ? { spec, read: () => controls(key).params, change: (next) => controls(key).onChange(next) } : null };
    },
  },

  watch: {
    task: true,
    check: (step, m, { player }) => !!m.started && !!player && !player.state().playing && player.state().t >= player.state().frames - 1,
    view: (step, m, { player, labels }) => ({ actions: player ? [{ id: 'play', label: player.state().playing ? labels.pause : m.done ? labels.replay : labels.play, main: !m.done }] : [] }),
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
 * the chart has them. set(guide, { lang, format }) gives the guide (kitSteps.js;
 * null for none), the language and the functions that write the numbers:
 * called again, it changes them where they are. destroy() takes everything away.
 */
export function attachGuide(host, { chart, marks, pencil, handles = null, player = null }) {
  let now = null; // the guide
  let lang = 'en';
  let format = null;
  let open = false;
  let finished = false;
  let index = 0;
  let memory = [];
  let undo = null;
  let timer = 0;
  let waiting = 0; // a refresh asked for
  let card = null;
  let marked = '';

  const controls = (key) => controlsNear(host, key);
  const context = () => {
    const near = controls();
    return { data: chart.getData(), params: near ? near.params : {}, F: format, lang };
  };
  const say = (text) => inWords(text, context());
  const step = () => now.steps[index];
  const kind = () => KINDS[step().kind];

  const stage = {
    chart,
    marks,
    pencil,
    handles,
    player,
    controls,
    context,
    say,
    get labels() {
      return kitLabels(lang).guide;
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
    const busy = { x: names.x, y: names.y || (!!handles && handles.onTop()) };
    const list = [...listOf(given(s.marks, c)), ...own].map((m) => ({ ...m, busy: busy[m.axis], text: inWords(m.text, c) }));
    // marks that only follow the chart stay still; new ones beat
    const key = `${index}|${list.length}`;
    marks.set(list, { still: key === marked });
    marked = key;
  };

  function show() {
    if (!now) return;
    const labels = kitLabels(lang).guide;
    if (!open) {
      card.update({ question: say(now.ask), finished, open: false, labels });
      return;
    }
    const s = step();
    const m = memory[index];
    const more = kind().view ? kind().view(s, m, stage) : {};
    const after = m.done ? [more.after, say(s.after)].filter(Boolean).join(' ') : null;
    card.update({
      question: say(now.ask),
      finished,
      open: true,
      labels,
      index,
      count: now.steps.length,
      last: index === now.steps.length - 1,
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
    undo = (kind().enter && kind().enter(step(), m, stage)) || null;
    if (kind().check) {
      const look = () => {
        if (!m.done && kind().check(step(), m, stage)) stage.done();
      };
      look();
      timer = setInterval(look, LOOK_MS);
    }
    show();
  }

  const start = () => {
    open = true;
    memory = [];
    enter(0);
  };
  const stop = () => {
    if (!open) return;
    leave();
    open = false;
    chart.setLight(null, 'guide');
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
      if (index < now.steps.length - 1) {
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
    set(next, { lang: language = lang, format: f = format } = {}) {
      const other = next !== now;
      lang = language;
      format = f;
      if (!next) {
        stop();
        if (card) card.destroy();
        card = null;
        now = null;
        return;
      }
      if (other && open) stop();
      now = next;
      if (!card) card = createCard(host, act);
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
