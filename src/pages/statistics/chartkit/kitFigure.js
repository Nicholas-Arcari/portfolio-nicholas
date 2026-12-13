// src/pages/statistics/chartkit/kitFigure.js
// Un piccolo grafico sul piano (shared/plane.js), fatto con il DOM, per una
// guida che lo mostra solo mentre e' aperta: nelle pagine di teoria sta
// dentro la scheda, sotto la domanda. Ha l'etichetta sotto il puntatore, la
// matita per indovinare una curva e i segni della guida, e non ha zoom: e'
// piccolo, e sopra di lui la rotella deve far scorrere la pagina. Le curve
// rispondono al puntatore come i punti: sotto ognuna c'e' uno strato
// fantasma (ghost) con i suoi punti, cosi' una guida puo' chiedere di
// trovarne uno. Che cosa dice l'etichetta lo dice ogni strato, curva o segno
// con say(x, y), gia' nella lingua della pagina.
import { attachPointerLabel } from '../shared/canvas.js';
import { PLANE } from '../shared/plane.js';
import { createChart } from './kitChart.js';
import { el } from './kitEl.js';
import { FAMILIES } from './kitFamilies.js';
import { marks as marksPlugin } from './kitMarks.js';
import { sketch as sketchPlugin } from './kitSketch.js';

/** The colours of the small charts in the two themes of the site, the same as those of the homework. */
export const FIGURE_PALETTES = Object.freeze({
  light: Object.freeze({
    background: '#ffffff',
    text: '#444444',
    grid: '#eeeeee',
    bars: '#5c6bc0',
    reference: '#d52349',
    highlight: '#d52349',
    series: Object.freeze(['#5c6bc0', '#d52349', '#2e7d6b', '#f0a500', '#8e24aa', '#00838f', '#777777', '#8d6e63']),
  }),
  dark: Object.freeze({
    background: '#111111',
    text: '#d6d6d6',
    grid: '#262626',
    bars: '#7986cb',
    reference: '#ff6b81',
    highlight: '#ff6b81',
    series: Object.freeze(['#7986cb', '#ff6b81', '#4fb39c', '#ffca28', '#ba68c8', '#4dd0e1', '#9e9e9e', '#bcaaa4']),
  }),
});

/** How tall the small chart is over its width: [on a wide card, on a phone]. */
const ASPECT = Object.freeze([0.44, 0.72]);

// the chart as a library of the kit sees it: one drawing, the plane
const LIB = Object.freeze({
  frame: (draw, data, width) => PLANE.frame(data, width),
  withView: (draw, data, view) => (view && (view.x || view.y) ? PLANE.view(data, view) : data),
  height: (draw, data, width) => PLANE.height(data, width),
  hitTest: (draw, data, width, x, y) => PLANE.hit(data, width, x, y),
  hitAt: (draw, data, width, index) => PLANE.at(data, width, index),
});

/** The data of the guide on the plane: an aspect for a card, and under every curve the ghost of its points, which answers the pointer. */
function onPlane(data) {
  const ghosts = (data.curves || []).filter((c) => c.points && c.points.length).map((c) => ({
    xs: c.points.map((p) => p[0]),
    ys: c.points.map((p) => p[1]),
    ghost: true,
    part: c.part,
    say: c.say,
  }));
  return { aspect: ASPECT, ...data, points: [...(data.points || []), ...ghosts] };
}

/** What the label says under the pointer: the words of the layer, the curve or the mark that is there. */
function describe(hit) {
  const d = hit.data;
  if (hit.kind === 'point') {
    const layer = d.points[hit.set];
    return layer && layer.say ? layer.say(layer.xs[hit.index], layer.ys[hit.index]) : null;
  }
  if (hit.kind === 'marker') {
    const m = d.markers[hit.index];
    return m && m.say ? m.say(m.x, m.y) : null;
  }
  const cell = hit.kind === 'cell' && d.cells[hit.index];
  return cell && cell.say ? cell.say((cell.x0 + cell.x1) / 2, (cell.y0 + cell.y1) / 2) : null;
}

/**
 * A small chart on the plane. `data` as in shared/plane.js, with say(x, y)
 * on its layers; `label` names it for who cannot see it. Returns { node (to
 * put where it shows), chart, marks, pencil, setData, setPalette, setLabel,
 * destroy }. It draws once it has a width: until then, out of the page, it waits.
 */
export function createPlaneFigure({ label, data, palette = FIGURE_PALETTES.light }) {
  const canvas = el('canvas', { class: 'hw1-canvas', role: 'img', 'aria-label': label });
  const plot = el('div', { class: 'kit-plot' }, canvas);
  const node = el('div', { class: 'kit-stage kit-guide-figure' }, plot);
  const marks = marksPlugin();
  const pencil = sketchPlugin();
  const chart = createChart(canvas, {
    draw: PLANE.draw,
    data: onPlane(data),
    palette,
    frame: LIB.frame,
    withView: LIB.withView,
    height: LIB.height,
    hitTest: LIB.hitTest,
    hitAt: LIB.hitAt,
    pointerLabel: attachPointerLabel,
    describe,
    plugins: [pencil, marks],
    family: FAMILIES.plane,
  });
  const observer = typeof ResizeObserver === 'function'
    ? new ResizeObserver((entries) => {
      const width = Math.round(entries[entries.length - 1].contentRect.width);
      if (width > 0) chart.resize(width);
    })
    : null;
  if (observer) observer.observe(canvas);
  return {
    node,
    chart,
    marks,
    pencil,
    setData: (next) => chart.setData(onPlane(next)),
    setPalette: (next) => chart.setPalette(next),
    setLabel: (next) => canvas.setAttribute('aria-label', next),
    destroy() {
      if (observer) observer.disconnect();
      chart.destroy();
    },
  };
}
