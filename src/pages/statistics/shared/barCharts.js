// src/pages/statistics/shared/barCharts.js
// Le barre e le mappe di calore degli Homework #1 e #2: tante quantita' una
// accanto all'altra, o una tabella di numeri in colori. Una specie di disegno
// e' un oggetto con le funzioni che i grafici interattivi chiedono a una
// libreria (chartkit/kitChart.js), cosi' ogni libreria le gira al disegno
// giusto senza sapere come e' fatto:
//   draw(canvas, data, colours)
//   height(data, width)      quanto e' alto su una tela di questa larghezza
//   frame(data, width)       dove sta il disegno, e fra quali valori vanno gli assi
//   view(data, { x, y })     gli stessi dati visti da piu' vicino
//   hit(data, width, x, y)   che cosa c'e' sotto un punto della tela
//   at(data, width, index)   il contrario: dove sta la barra numero index
// Una specie nuova e' un oggetto in piu'. Finisce dentro la libreria
// dell'homework (`inner` in build/homework-standalone.js), che ci mette i
// suoi colori: background, text, grid, bars, reference, highlight per le
// barre; heatNegative, heatZero, heatPositive, heatNull per le mappe.
import { chartNumber, setupCanvas } from './canvas.js';

// ---------------------------------------------------------------------------
// Barre
// ---------------------------------------------------------------------------

const BAR_ASPECT = 0.42;
const BAR_MARGIN = Object.freeze({ left: 34, right: 8, top: 10, bottom: 22 });
/** The least room between two labels under the bars, in pixels. */
const LABEL_GAP = 2;

/** The reference of every bar: `expected` may be a list, one number for all, or nothing. */
const referencesOf = ({ values, expected = null }) => (expected === null ? [] : Array.isArray(expected) ? expected : values.map(() => expected));

/** The bars a chart shows: all of them, or the whole bars of a zoomed view (xMin and xMax in bars, counted from 0). */
function barsShown({ values, xMin = null, xMax = null }) {
  const n = values.length;
  if (xMin === null) return { first: 0, last: n };
  const first = Math.max(0, Math.min(n - 1, Math.floor(xMin + 1e-9)));
  return { first, last: Math.max(first + 1, Math.min(n, Math.ceil(xMax - 1e-9))) };
}

/** The top of the bars' axis: `max`, or 10% above the tallest bar or reference. */
const topOfBars = (data) => data.max ?? Math.max(1e-9, ...data.values, ...referencesOf(data)) * 1.1;

/**
 * Where the bars lie on a canvas of this width: the plot area and its pixel
 * columns, each showing perColumn bars (more than one when there are more
 * bars than pixels). column(c) says which bars the column c stands for, the
 * values [from, to), and the rectangle it takes.
 */
function barLayout(data, width) {
  const { first, last } = barsShown(data);
  const { left, right, top, bottom } = BAR_MARGIN;
  const height = Math.round(width * BAR_ASPECT);
  const [w, h] = [width - left - right, height - top - bottom];
  const columns = Math.min(last - first, Math.max(1, Math.floor(w)));
  const perColumn = (last - first) / columns;
  const colW = w / columns;
  const start = (c) => first + Math.floor(c * perColumn);
  const column = (c) => ({ from: start(c), to: Math.max(start(c + 1), start(c) + 1), rect: { x: left + c * colW, y: top, width: colW, height: h } });
  return { margin: BAR_MARGIN, w, h, height, first, last, columns, perColumn, colW, start, column };
}

/** Which of the bars on screen have their label under them: the first, the middle and the last one or, with `all`, as many as fit without touching, one every so many. */
function labelsUnder(ctx, texts, barW, all) {
  const last = texts.length - 1;
  if (!all) return [...new Set([0, Math.floor(last / 2), last])];
  const widths = texts.map((text) => ctx.measureText(text).width);
  const touch = (step) => widths.some((w, i) => i % step === 0 && i + step <= last && (w + widths[i + step]) / 2 + LABEL_GAP > step * barW);
  let step = 1;
  while (touch(step)) step++;
  return texts.map((_, i) => i).filter((i) => i % step === 0);
}

/**
 * Bar chart of `values` with an optional dashed reference (`expected`, one
 * value per bar or a single number), labels under the first, the middle and
 * the last bar (or, with `allLabels`, under every bar, or under one every
 * few where they would touch), and the bars of `highlight` in another
 * colour. With more bars than pixels each pixel column shows the largest of
 * its bars, so that no value disappears. `hidden` are the parts hidden from
 * the legend ('bars', 'expected', 'highlight'), `decimal` is the decimal
 * separator of the axis, and xMin, xMax, yMin, max a zoomed view.
 */
function drawBars(canvas, data, colours) {
  const { values, labels = null, allLabels = false, highlight = [], yMin = 0, hidden = [], decimal = '.', width: knownWidth = 0 } = data;
  const { ctx, width, height } = setupCanvas(canvas, BAR_ASPECT, knownWidth);
  const { margin, w, h, first, last, columns, colW, start, column } = barLayout(data, width);
  const count = last - first;
  const refs = referencesOf(data);
  const top = topOfBars(data);
  const span = top - yMin;
  ctx.fillStyle = colours.background;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = colours.grid;
  ctx.strokeRect(margin.left, margin.top, w, h);
  const gap = columns === count ? colW * 0.12 : 0;
  for (let c = 0; c < columns; c++) {
    const { from, to } = column(c);
    let v = 0;
    let marked = false;
    for (let i = from; i < to; i++) {
      v = Math.max(v, values[i] ?? 0);
      if (highlight.includes(i)) marked = true;
    }
    const bh = Math.min(h, Math.max(0, ((v - yMin) / span) * h));
    // the legend can hide the bars and the highlighted ones apart; a highlight hidden leaves an ordinary bar
    const asHighlight = marked && !hidden.includes('highlight');
    if (!asHighlight && hidden.includes('bars')) continue;
    ctx.fillStyle = asHighlight ? colours.highlight : colours.bars;
    ctx.fillRect(margin.left + c * colW + gap, margin.top + h - bh, Math.max(0.6, colW - 2 * gap), bh);
  }
  if (refs.length && !hidden.includes('expected')) {
    ctx.strokeStyle = colours.reference;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let pen = null; // the height of the piece just drawn
    for (let c = 0; c < columns; c++) {
      const ref = refs[start(c)] ?? 0;
      // a reference outside the heights of a zoomed view is left out
      const y = ref < yMin || ref > top ? null : margin.top + h - ((ref - yMin) / span) * h;
      if (y !== null) {
        // bars with the same reference have one line: piece by piece, over thin bars, its dashes would not show
        if (y !== pen) ctx.moveTo(margin.left + c * colW, y);
        ctx.lineTo(margin.left + (c + 1) * colW, y);
      }
      pen = y;
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = colours.text;
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  const fmt = (v) => chartNumber(top <= 1.5 ? v.toFixed(2) : String(Math.round(v)), decimal);
  ctx.fillText(fmt(top), margin.left - 4, margin.top + 9);
  ctx.fillText(fmt(yMin), margin.left - 4, margin.top + h);
  if (labels) {
    ctx.textAlign = 'center';
    const barW = w / count;
    for (const i of labelsUnder(ctx, labels.slice(first, last), barW, allLabels)) {
      // a long label under the first or the last bar stays on the canvas
      const half = ctx.measureText(labels[first + i]).width / 2 + 1;
      ctx.fillText(labels[first + i], Math.min(width - half, Math.max(half, margin.left + (i + 0.5) * barW)), margin.top + h + 15);
    }
  }
}

/** The bars: one for each value, or one pixel column for a few of them when they are too many. The x axis counts the bars from 0. */
export const BARS = Object.freeze({
  draw: drawBars,
  height: (data, width) => barLayout({ values: data.values }, width).height,
  frame(data, width) {
    const L = barLayout(data, width);
    return { plot: { x: L.margin.left, y: L.margin.top, w: L.w, h: L.h }, x: { min: L.first, max: L.last, log: false }, y: { min: data.yMin || 0, max: topOfBars(data), log: false }, zoom: 'xy' };
  },
  view(data, { x, y }) {
    const out = { ...data };
    if (x) Object.assign(out, { xMin: x[0], xMax: x[1] });
    if (y) Object.assign(out, { yMin: y[0], max: y[1] });
    return out;
  },
  hit(data, width, x, y) {
    const { margin, w, h, columns, colW, column } = barLayout(data, width);
    if (x < margin.left || x >= margin.left + w || y < margin.top || y > margin.top + h) return null;
    const { from, to, rect } = column(Math.min(columns - 1, Math.floor((x - margin.left) / colW)));
    // a bar hidden from the legend is not under the pointer
    const off = data.hidden || [];
    const marked = (data.highlight || []).some((i) => i >= from && i < to);
    if (off.includes('bars') && !(marked && !off.includes('highlight'))) return null;
    return { kind: 'bar', from, to, rect };
  },
  at(data, width, index) {
    const { first, last, columns, perColumn, start, column } = barLayout(data, width);
    // a bar outside the view (zoomed) has nothing to outline
    if (!(index >= first && index < last)) return null;
    // the pixel column of the bar: the last one that starts at or before it
    let c = Math.min(columns - 1, Math.floor((index - first) / perColumn));
    while (c + 1 < columns && start(c + 1) <= index) c += 1;
    return { kind: 'bar', ...column(c) };
  },
});

// ---------------------------------------------------------------------------
// Mappe di calore
// ---------------------------------------------------------------------------

const MAP_MARGIN = Object.freeze({ left: 34, right: 8, top: 18, bottom: 34 });
/** The room for the buttons of the zoom next to the scale of the colours, in pixels. */
const MAP_TOOLS = 110;

const hexToRgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, f) => {
  const [p, q] = [a, b].map(hexToRgb);
  return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * f)).join(', ')})`;
};

/**
 * A heatmap: a matrix of numbers in [-range, range] around 0 (negative in
 * one colour, positive in the other, null cells in grey), with the scale of
 * the colours below and the name of the rows on the left (rowLabel). The
 * columns have one name (colLabel), or two (colLabels) when a line splits
 * them in two groups before the column `split`. `minCell`: the side of a
 * cell when the canvas is too narrow for all of them; `rowNumbers`: about
 * eight numbers along the rows. In the frame the rows are counted from the
 * bottom, and the buttons of the zoom stand below the map: in its corner they
 * would cover some cells.
 */
export function heatmap({ minCell = 2, rowNumbers = false } = {}) {
  const layout = (values, width) => {
    const rows = values.length;
    const cols = rows ? values[0].length : 0;
    const cell = Math.max(minCell, (width - MAP_MARGIN.left - MAP_MARGIN.right) / Math.max(1, cols));
    return { margin: MAP_MARGIN, rows, cols, cell, height: Math.round(MAP_MARGIN.top + MAP_MARGIN.bottom + rows * cell) };
  };
  // the cells on screen and their size: all of them, square, or the whole rows and columns of a zoomed view
  // (colMin, colMax, rowMin, rowMax, counted from 0), stretched over the same box
  const shown = ({ values, colMin = null, colMax = null, rowMin = null, rowMax = null }, width) => {
    const L = layout(values, width);
    if (colMin === null) return { ...L, c0: 0, c1: L.cols, r0: 0, r1: L.rows, cw: L.cell, ch: L.cell };
    const whole = (lo, hi, n) => {
      const a = Math.max(0, Math.min(n - 1, Math.floor(lo + 1e-9)));
      return [a, Math.max(a + 1, Math.min(n, Math.ceil(hi - 1e-9)))];
    };
    const [c0, c1] = whole(colMin, colMax, L.cols);
    const [r0, r1] = whole(rowMin, rowMax, L.rows);
    return { ...L, c0, c1, r0, r1, cw: (L.cols * L.cell) / (c1 - c0), ch: (L.rows * L.cell) / (r1 - r0) };
  };

  function draw(canvas, data, colours) {
    const { values, range = 1, split = null, rowLabel = '', colLabel = '', colLabels = ['', ''], decimal = '.', width: knownWidth = 0 } = data;
    const width = knownWidth > 0 ? knownWidth : canvas.clientWidth || 480;
    const { margin, rows, cols, cell, c0, c1, r0, r1, cw, ch } = shown(data, width);
    const { ctx, height } = setupCanvas(canvas, (margin.top + margin.bottom + rows * cell) / width, width);
    ctx.fillStyle = colours.background;
    ctx.fillRect(0, 0, width, height);
    const colour = (v) => {
      if (v === null || Number.isNaN(v)) return colours.heatNull;
      const f = Math.max(-1, Math.min(1, v / range));
      return f < 0 ? mix(colours.heatZero, colours.heatNegative, -f) : mix(colours.heatZero, colours.heatPositive, f);
    };
    const side = (length) => Math.max(1, length - (length > 4 ? 1 : 0));
    for (let i = r0; i < r1; i++) {
      for (let j = c0; j < c1; j++) {
        ctx.fillStyle = colour(values[i][j]);
        ctx.fillRect(margin.left + (j - c0) * cw, margin.top + (i - r0) * ch, side(cw), side(ch));
      }
    }
    ctx.fillStyle = colours.text;
    ctx.font = '10px sans-serif';
    if (rowNumbers) {
      ctx.textAlign = 'right';
      for (let i = r0; i < r1; i += Math.max(1, Math.ceil((r1 - r0) / 8))) ctx.fillText(String(i), margin.left - 4, margin.top + (i - r0) * ch + ch * 0.7);
    }
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(10, margin.top + (rows * cell) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(rowLabel, 0, 0);
    ctx.restore();
    if (split === null) ctx.fillText(colLabel, margin.left + (cols * cell) / 2, margin.top - 6);
    else {
      // the line between the two groups of columns, when it is in view, and each name over the part of its group in view
      const from = Math.max(split, c0);
      if (split >= c0 && split <= c1) {
        ctx.strokeStyle = colours.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(margin.left + (split - c0) * cw - 0.5, margin.top - 4);
        ctx.lineTo(margin.left + (split - c0) * cw - 0.5, margin.top + rows * cell + 4);
        ctx.stroke();
      }
      if (split > c0) ctx.fillText(colLabels[0], margin.left + ((Math.min(split, c1) - c0) * cw) / 2, margin.top - 6);
      if (split < c1) ctx.fillText(colLabels[1], margin.left + (from - c0) * cw + ((c1 - from) * cw) / 2, margin.top - 6);
    }
    // the scale of the colours
    const ly = margin.top + rows * cell + 12;
    const lw = Math.min(200, width - margin.left - margin.right - MAP_TOOLS);
    for (let s = 0; s < lw; s++) {
      ctx.fillStyle = colour(((s / (lw - 1)) * 2 - 1) * range);
      ctx.fillRect(margin.left + s, ly, 1, 8);
    }
    ctx.fillStyle = colours.text;
    ctx.textAlign = 'left';
    ctx.fillText(`-${chartNumber(String(range), decimal)}`, margin.left, ly + 19);
    ctx.textAlign = 'center';
    ctx.fillText('0', margin.left + lw / 2, ly + 19);
    ctx.textAlign = 'right';
    ctx.fillText(`+${chartNumber(String(range), decimal)}`, margin.left + lw, ly + 19);
  }

  return Object.freeze({
    draw,
    height: (data, width) => layout(data.values, width).height,
    frame(data, width) {
      const V = shown(data, width);
      return { plot: { x: V.margin.left, y: V.margin.top, w: V.cols * V.cell, h: V.rows * V.cell }, x: { min: V.c0, max: V.c1, log: false }, y: { min: V.rows - V.r1, max: V.rows - V.r0, log: false }, zoom: 'xy', tools: 'below' };
    },
    view(data, { x, y }) {
      const rows = data.values.length;
      const [cols, down] = [x || [0, rows ? data.values[0].length : 0], y || [0, rows]];
      return { ...data, colMin: cols[0], colMax: cols[1], rowMin: rows - down[1], rowMax: rows - down[0] };
    },
    hit(data, width, x, y) {
      const { margin, c0, c1, r0, r1, cw, ch } = shown(data, width);
      const col = c0 + Math.floor((x - margin.left) / cw);
      const row = r0 + Math.floor((y - margin.top) / ch);
      if (row < r0 || row >= r1 || col < c0 || col >= c1) return null;
      return { kind: 'cell', row, col, rect: { x: margin.left + (col - c0) * cw, y: margin.top + (row - r0) * ch, width: cw, height: ch } };
    },
    // a cell has two numbers, not one: no row of a table points at it
    at: () => null,
  });
}
