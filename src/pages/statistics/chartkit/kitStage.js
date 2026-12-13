// src/pages/statistics/chartkit/kitStage.js
// Quello di cui parla una guida, come lo vede kitGuide.js: un grafico
// (kitChart.js) con le sue parti. Una guida delle pagine di teoria parla di
// un testo (kitText.js) e, quando aiuta, di un piccolo grafico che compare
// con lei (kitFigure.js): qui i due diventano un grafico solo, che accende e
// copre le parti dell'uno e dell'altro chiamate con lo stesso nome, e che sa
// far trovare un pezzo del testo (spot). Senza un grafico resta un grafico
// fermo, che non disegna niente e tiene i numeri della guida (stillChart).
// Il motore delle guide non vede la differenza (Liskov): per lui e' sempre
// un grafico.
import { FAMILIES } from './kitFamilies.js';

/** The marks of a guide with nothing to draw them on. */
export const NO_MARKS = Object.freeze({ set() {} });

/** The pencil of a guide with no curve to guess. */
export const NO_PENCIL = Object.freeze({ start: () => false, stop() {}, ready: () => false, reveal: () => null, clear() {} });

/**
 * A chart that draws nothing: it holds the data of a guide (the numbers its
 * words speak of), and tells whoever listens when they change, as a chart
 * does when it is drawn again.
 */
export function stillChart(data = {}) {
  let now = data;
  const listeners = {};
  const emit = (name, payload) => (listeners[name] || []).forEach((fn) => fn(payload));
  return {
    family: FAMILIES.whole,
    getData: () => now,
    setData(next) {
      now = next;
      emit('data', next);
      emit('render', {});
    },
    setLight() {},
    setVeil() {},
    unveil() {},
    read: () => null,
    getFrame: () => null,
    getView: () => null,
    setView() {},
    resetView() {},
    isZoomed: () => false,
    isMoving: () => false,
    redraw: () => emit('render', {}),
    on(name, fn) {
      (listeners[name] = listeners[name] || []).push(fn);
      return () => {
        listeners[name] = (listeners[name] || []).filter((f) => f !== fn);
      };
    },
    destroy() {
      for (const name of Object.keys(listeners)) delete listeners[name];
    },
  };
}

/**
 * A chart and a text as one chart: a name lights, or covers, the piece of
 * the text and the part of the chart that have it (both, when both have
 * it). spot(goal, found) asks to touch a piece of the text.
 */
export function withText(chart, text) {
  const split = (parts) => {
    const list = parts || [];
    const drawn = new Set(chart.family.parts(chart.getData()));
    return { own: list.filter((p) => text.has(p)), drawn: list.filter((p) => drawn.has(p)) };
  };
  return {
    ...chart,
    setLight(parts, who = 'legend') {
      const { own, drawn } = split(parts);
      text.setLight(own);
      chart.setLight(drawn.length ? drawn : null, who);
    },
    setVeil(parts, share = 0, begun = parts) {
      const { own, drawn } = split(parts);
      text.setVeil(own);
      chart.setVeil(drawn, share, split(begun).drawn);
    },
    unveil() {
      text.unveil();
      chart.unveil();
    },
    spot: (goal, found) => text.spot(goal, found),
  };
}
