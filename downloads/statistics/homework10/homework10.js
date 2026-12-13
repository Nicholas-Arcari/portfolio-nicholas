/*
 * Homework #10 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Data and computations: two real daily series of 730 days (the sources that probed port 22 of the DShield sensors, the price of Ethereum); Brownian
 * motion as the limit of the random walk and of the Poisson process, geometric Brownian motion and the Ornstein-Uhlenbeck process with their exact
 * steps and laws, the strong error of Euler-Maruyama and Milstein in closed form, estimates and the Dickey-Fuller test with its simulated law;
 * the multinomial against independent Poisson counts, their exact total variation and the bounds of Le Cam, Barbour and Hall; Markov, Chebyshev,
 * Cantelli, Chernoff and Gauss on discrete and continuous laws, the thresholds of an alarm; Kolmogorov's exact law, Ljung-Box and the chi-square;
 * xoshiro128** and SplitMix64, charts with labels and toggling legends, the handles to drag, and command line (node homework10.js [options]).
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-10
 */

var Homework10 = (function () {
'use strict';

var canvas$ = (function () {
'use strict';

// src/pages/statistics/shared/canvas.js
// Quello che serve a ogni grafico degli homework, qualunque cosa disegni: la
// tela alla densita' dello schermo, i numeri con la virgola o con il punto,
// l'etichetta sotto il puntatore. Finisce dentro la libreria di ogni homework
// (`inner` in build/homework-standalone.js).

/**
 * Sizes a canvas for drawing at the device's pixel density. `knownWidth`,
 * when given (for example by a ResizeObserver), avoids reading clientWidth,
 * which right after another canvas has been resized would force the browser
 * to lay out the whole page again.
 */
function setupCanvas(canvas, aspect, knownWidth = 0) {
  const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
  const width = knownWidth > 0 ? knownWidth : canvas.clientWidth || 480;
  const height = Math.round(width * aspect);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

/** A number for a chart label, with the decimal separator of the page's language. */
const chartNumber = (text, decimal) => (decimal === '.' ? text : text.replace('.', decimal));

/**
 * What is under the pointer on any canvas, or under the finger after a tap,
 * gets an outline and a label, inserted as plain text; both stay inside the
 * canvas's parent, which must be positioned. locate(x, y, width) says what is
 * there, as { rect, text, row? }, or null. With `link`, { table(), locate(row,
 * width) }, the row `row` of the table's body is marked (class is-marked)
 * while its point is under the pointer, and the other way round: locate(row,
 * width) gives the rectangle of a row on the canvas, or null. Returns the
 * function that removes them; its refresh() asks again what is under a
 * pointer that did not move.
 */
function attachPointerLabel(canvas, locate, link = null) {
  const box = canvas.parentElement;
  // where the element lies inside its box: the offsets of an HTML element (a canvas), the
  // difference of the rectangles for the others (an SVG drawing), which have no offsets
  const offset = () => {
    if (typeof canvas.offsetLeft === 'number') return { left: canvas.offsetLeft, top: canvas.offsetTop };
    const a = canvas.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return { left: a.left - b.left - box.clientLeft, top: a.top - b.top - box.clientTop };
  };
  const mark = document.createElement('div');
  const tip = document.createElement('div');
  mark.className = 'chart-mark';
  tip.className = 'chart-tip';
  // the canvas already has its description; the label only repeats numbers on screen
  mark.setAttribute('aria-hidden', 'true');
  tip.setAttribute('aria-hidden', 'true');
  mark.hidden = true;
  tip.hidden = true;
  box.append(mark, tip);
  canvas.classList.add('has-tip');
  let frame = 0;
  let shown = null;
  // where the pointer is while the label is on screen: refresh() asks again what is under it
  let pointer = null;
  // the marked row of the linked table, and whether the outline on the canvas comes from a row
  let marked = null;
  let fromRow = false;
  // a row marked from the chart and hidden in the scrolling box of its table comes into view,
  // just inside the edge; only the box scrolls, never the page, so the chart stays under the pointer
  const revealRow = (row) => {
    const table = row.closest('table');
    const area = table && table.parentElement;
    if (!area || !/auto|scroll/.test(getComputedStyle(area).overflowY)) return;
    const a = area.getBoundingClientRect();
    // the part of the box on screen, below the header that stays on top
    const top = Math.max(a.top + area.clientTop + (table.tHead ? table.tHead.offsetHeight : 0), 0);
    const bottom = Math.min(a.top + area.clientTop + area.clientHeight, window.innerHeight);
    if (bottom <= top) return;
    const r = row.getBoundingClientRect();
    let by = 0;
    if (r.top < top || r.height > bottom - top) by = r.top - top;
    else if (r.bottom > bottom) by = r.bottom - bottom;
    if (Math.abs(by) < 1) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    area.scrollTo({ top: area.scrollTop + by, behavior: reduced ? 'auto' : 'smooth' });
  };
  const markRow = (index, reveal = false) => {
    const table = link && link.table();
    const row = (table && index >= 0 && table.tBodies[0] && table.tBodies[0].rows[index]) || null;
    if (row === marked) return;
    if (marked) marked.classList.remove('is-marked');
    if (row) row.classList.add('is-marked');
    marked = row;
    if (row && reveal) revealRow(row);
  };
  const hide = () => {
    mark.hidden = true;
    tip.hidden = true;
    shown = null;
    pointer = null;
    fromRow = false;
    markRow(-1);
  };
  const place = (rect) => {
    const at = offset();
    Object.assign(mark.style, {
      left: `${at.left + rect.x}px`,
      top: `${at.top + rect.y}px`,
      width: `${Math.max(2, rect.width)}px`,
      height: `${rect.height}px`,
    });
    mark.classList.toggle('is-thin', rect.width < 6);
    mark.hidden = false;
  };
  const show = (clientX, clientY) => {
    pointer = { clientX, clientY };
    fromRow = false;
    const r = canvas.getBoundingClientRect();
    const x = clientX - r.left;
    const y = clientY - r.top;
    const hit = locate(x, y, r.width);
    if (!hit) {
      mark.hidden = true;
      tip.hidden = true;
      shown = null;
      markRow(-1);
      return;
    }
    const { text } = hit;
    const { left, top } = offset();
    place(hit.rect);
    markRow(hit.row ?? -1, true);
    if (text !== shown) {
      tip.textContent = text;
      shown = text;
    }
    tip.hidden = false;
    // above and to the right of the pointer, flipped near the edges of the figure
    let tx = left + x + 14;
    if (tx + tip.offsetWidth > box.clientWidth) tx = Math.max(0, left + x - tip.offsetWidth - 14);
    let ty = top + y - tip.offsetHeight - 12;
    if (ty < 0) ty = top + y + 18;
    tip.style.left = `${tx}px`;
    tip.style.top = `${ty}px`;
  };
  // the other way round: a row of the linked table under the mouse, or tapped, outlines its point
  const rowAt = (target) => {
    const table = link && link.table();
    const row = table && target instanceof Element ? target.closest('tr') : null;
    return row && row.parentElement.tagName === 'TBODY' && row.parentElement.parentElement === table ? row : null;
  };
  const showRow = (row) => {
    const rect = link.locate(row.sectionRowIndex, canvas.getBoundingClientRect().width);
    tip.hidden = true;
    shown = null;
    pointer = null;
    fromRow = true;
    if (rect) place(rect);
    else mark.hidden = true;
    markRow(rect ? row.sectionRowIndex : -1);
  };
  // while a drag zooms or moves the chart (chartkit), the label waits
  let suspended = false;
  const onMove = (e) => {
    if (e.pointerType === 'touch' || suspended) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => show(clientX, clientY));
  };
  // a finger leaves the canvas as soon as it is lifted: the label stays until a tap elsewhere
  const onLeave = (e) => {
    if (e.pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    hide();
  };
  const onDown = (e) => {
    if (e.pointerType === 'touch') show(e.clientX, e.clientY);
  };
  const onDocumentDown = (e) => {
    const row = rowAt(e.target);
    if (row) showRow(row);
    else if (e.target !== canvas) hide();
  };
  const onDocumentOver = (e) => {
    if (e.pointerType === 'touch') return;
    const row = rowAt(e.target);
    if (row) showRow(row);
    else if (fromRow) hide();
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  document.addEventListener('pointerdown', onDocumentDown);
  if (link) document.addEventListener('pointerover', onDocumentOver);
  const detach = () => {
    cancelAnimationFrame(frame);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointerdown', onDocumentDown);
    document.removeEventListener('pointerover', onDocumentOver);
    markRow(-1);
    canvas.classList.remove('has-tip');
    mark.remove();
    tip.remove();
  };
  // a chart that changes under a still pointer calls it after every frame
  detach.refresh = () => {
    if (pointer && !suspended) show(pointer.clientX, pointer.clientY);
  };
  // a drag on the chart hides the label until it ends
  detach.suspend = (on) => {
    suspended = on;
    if (on) {
      cancelAnimationFrame(frame);
      hide();
    }
  };
  return detach;
}

return { setupCanvas, chartNumber, attachPointerLabel };
})();

var axes$ = (function () {
'use strict';

// src/pages/statistics/shared/axes.js
// Gli assi e i colori dei disegni su canvas: le tacche a valori tondi, i
// numeri scritti corti, l'etichetta sotto una tacca che resta dentro la tela
// e il colore di uno strato. Li usano il piano (plane.js) e le librerie degli
// homework che disegnano con lui.
const { chartNumber } = canvas$;

/** A short number for an axis: 0, 0.05, 1.5, 200, 10000, and in powers of ten when it is long: 1e-4, 2.5e6. */
function axisLabel(v, decimal = '.') {
  if (v === 0) return '0';
  const a = Math.abs(v);
  let s;
  if (a >= 1e6 || a < 0.001) s = Number(v.toPrecision(3)).toExponential().replace('e+', 'e');
  else if (a >= 1) s = Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
  else s = String(Number(v.toPrecision(2)));
  return chartNumber(s, decimal);
}

/** About `count` round values covering [lo, hi], for the ticks of an axis. */
function niceTicks(lo, hi, count = 5) {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / Math.max(1, count - 1);
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = [1, 2, 2.5, 5, 10].map((f) => f * power).find((u) => u >= raw) || 10 * power;
  const ticks = [];
  for (let v = Math.ceil(lo / unit) * unit; v <= hi + unit * 1e-9; v += unit) ticks.push(Math.abs(v) < unit * 1e-9 ? 0 : Number(v.toPrecision(12)));
  return ticks;
}

/** A label under the x axis, centred on its tick but kept inside the canvas: the last tick of a chart often lies on its right edge. */
function xTickLabel(ctx, label, x, y, width) {
  const half = ctx.measureText(label).width / 2;
  ctx.fillText(label, Math.min(Math.max(x, half + 1), width - half - 1), y);
}

/** A colour of a layer: an index of palette.series, or the name of a colour of the palette. */
const colorOf = (pal, c) => (typeof c === 'number' ? pal.series[c % pal.series.length] : pal[c] || c);

return { axisLabel, niceTicks, xTickLabel, colorOf };
})();

var plane$ = (function () {
'use strict';

// src/pages/statistics/shared/plane.js
// Il piano: due assi continui e sopra, a strati, aree, segmenti, nuvole di
// punti, rette, curve, frecce, segni e nomi brevi. Nato con l'Homework #10,
// disegna anche i piccoli grafici delle guide delle pagine di teoria. E' una
// specie di disegno come quelle di barCharts.js, un oggetto con le funzioni
// che i grafici interattivi chiedono a una libreria (chartkit/kitChart.js):
//   draw(canvas, data, colours)   colori completi: background, text, grid, reference, highlight, series
//   height(data, width)           quanto e' alto su una tela di questa larghezza
//   frame(data, width)            dove sta il disegno, e fra quali valori vanno gli assi
//   view(data, { x, y })          gli stessi dati visti da piu' vicino
//   hit(data, width, x, y)        che cosa c'e' sotto un punto della tela
//   at(data, width, index)        il contrario: dove sta il punto numero index del primo strato
// e in piu', per chi disegna sopra il piano da se': layout (dove stanno il
// disegno e ogni valore), nearest (il punto piu' vicino) e cellAt (la casella
// sotto un punto).
const { setupCanvas } = canvas$;
const { axisLabel, colorOf, niceTicks, xTickLabel } = axes$;

const PLANE_MARGIN = { left: 50, right: 14, top: 12, bottom: 26 };

/** The height of a plane over its width: squarer on a phone, where a wide plot would be too flat; `aspect` may give it, or [wide, narrow]. */
const planeAspect = (data, width) => (Array.isArray(data.aspect) ? data.aspect[width < 520 ? 1 : 0] : data.aspect) ?? (width < 520 ? 0.86 : 0.62);

/** Where the plot of drawPlane lies, and the pixel of every value of the two axes. */
function planeLayout(data, width) {
  const height = Math.round(width * planeAspect(data, width));
  const margin = PLANE_MARGIN;
  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;
  const px = (v) => margin.left + (w * (v - data.x0)) / (data.x1 - data.x0);
  const py = (v) => margin.top + h * (1 - (v - data.y0) / (data.y1 - data.y0));
  return { margin, w, h, height, px, py };
}

/** The radius of the points of a layer: smaller when they are many, and growing with the square root of the weight when equal points are drawn once. */
function pointRadius(layer, count) {
  if (layer.size) return layer.size;
  if (count > 5000) return 1.5;
  if (count > 600) return 2.1;
  if (count > 60) return 2.8;
  return 4;
}

/**
 * A plane with continuous axes [x0, x1] x [y0, y1], drawn in layers, in
 * this order:
 *   quadrants  { x, y, part }: the four quadrants around a centre, the two
 *              where (x - mx)(y - my) > 0 in one colour, the others in another
 *   cells      [{ x0, x1, y0, y1, color, alpha, part }]: the squares of a map,
 *              which answer the pointer (the probabilities of two counts)
 *   polygons   [{ points: [[x, y], ...], color, alpha, fill (false: only the
 *              outline), stroke (the colour of the outline), width, dashed, part }]:
 *              areas (a parallelogram, triangles, a ball of l^p), under the rest
 *   segments   [{ list: [x1, y1, x2, y2, ...], color, part }]: the residuals
 *   points     [{ xs, ys, weights?, flags?, color, part, size?, alpha?, ghost? }]:
 *              weights draw equal points once, with area proportional to how
 *              many; flags mark the points drawn in the colour of `flagColor`;
 *              a ghost layer is not drawn but answers the pointer (the steps of
 *              an empirical distribution function)
 *   lines      [{ a, b, along: 'x' (y = a + b x) or 'y' (x = a + b y), color, dashed, width, part }]
 *   curves     [{ points: [[x, y], ...], color, dashed, width, part }]
 *   arrows     [{ from: [x, y], to: [x, y], color, width, dashed, head, part }]: vectors
 *   markers    [{ x, y, color, radius, part }]
 *   texts      [{ x, y, text, color, bold, dx, dy, align, part }]: short names beside the drawing
 * xTicks and yTicks, xFormat and yFormat (how a tick is written, when the
 * axis holds logarithms or dates: axisLabel by default), xName and yName (the
 * names of the axes, small, in two corners of the plot). `hidden` lists the
 * parts the legend hides. The colours are complete.
 */
function drawPlane(canvas, data, pal) {
  const { xTicks = [], yTicks = [], hidden = [], decimal = '.', width: knownWidth = 0 } = data;
  const [xLabel, yLabel] = [data.xFormat, data.yFormat].map((format) => format || ((v) => axisLabel(v, decimal)));
  const known = knownWidth > 0 ? knownWidth : canvas.clientWidth || 480;
  const { ctx, width, height } = setupCanvas(canvas, planeAspect(data, known), known);
  const { margin, w, h, px, py } = planeLayout(data, width);
  const on = (part) => !part || !hidden.includes(part);
  ctx.fillStyle = pal.background;
  ctx.fillRect(0, 0, width, height);
  ctx.font = '11px sans-serif';
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'right';
  for (const v of yTicks) {
    ctx.beginPath();
    ctx.moveTo(margin.left, py(v));
    ctx.lineTo(margin.left + w, py(v));
    ctx.stroke();
    ctx.fillText(yLabel(v), margin.left - 4, py(v) + 4);
  }
  ctx.textAlign = 'center';
  for (const v of xTicks) {
    ctx.beginPath();
    ctx.moveTo(px(v), margin.top);
    ctx.lineTo(px(v), margin.top + h);
    ctx.stroke();
    xTickLabel(ctx, xLabel(v), px(v), margin.top + h + 15, width);
  }
  ctx.strokeRect(margin.left, margin.top, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(margin.left, margin.top, w, h);
  ctx.clip();
  const q = data.quadrants;
  if (q && on(q.part)) {
    const X = Math.min(margin.left + w, Math.max(margin.left, px(q.x)));
    const Y = Math.min(margin.top + h, Math.max(margin.top, py(q.y)));
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = pal.series[1];
    ctx.fillRect(X, margin.top, margin.left + w - X, Y - margin.top);
    ctx.fillRect(margin.left, Y, X - margin.left, margin.top + h - Y);
    ctx.fillStyle = pal.series[0];
    ctx.fillRect(margin.left, margin.top, X - margin.left, Y - margin.top);
    ctx.fillRect(X, Y, margin.left + w - X, margin.top + h - Y);
    ctx.globalAlpha = 1;
  }
  for (const c of data.cells || []) {
    if (!on(c.part) || !(c.alpha > 0)) continue;
    ctx.globalAlpha = Math.min(1, c.alpha);
    ctx.fillStyle = colorOf(pal, c.color ?? 0);
    ctx.fillRect(px(c.x0) + 0.5, py(c.y1) + 0.5, px(c.x1) - px(c.x0) - 1, py(c.y0) - py(c.y1) - 1);
    ctx.globalAlpha = 1;
  }
  for (const g of data.polygons || []) {
    if (!on(g.part) || !g.points || g.points.length < 2) continue;
    ctx.beginPath();
    g.points.forEach(([x, y], k) => (k ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
    ctx.closePath();
    if (g.fill !== false) {
      ctx.globalAlpha = g.alpha ?? 0.18;
      ctx.fillStyle = colorOf(pal, g.color ?? 0);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (g.stroke !== undefined && g.stroke !== null) {
      ctx.strokeStyle = colorOf(pal, g.stroke);
      ctx.lineWidth = g.width ?? 1.4;
      ctx.setLineDash(g.dashed ? [5, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const s of data.segments || []) {
    if (!on(s.part)) continue;
    ctx.strokeStyle = colorOf(pal, s.color ?? 6);
    ctx.globalAlpha = s.alpha ?? 0.7;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k + 3 < s.list.length; k += 4) {
      ctx.moveTo(px(s.list[k]), py(s.list[k + 1]));
      ctx.lineTo(px(s.list[k + 2]), py(s.list[k + 3]));
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const layer of data.points || []) {
    if (!on(layer.part) || layer.ghost) continue;
    const n = layer.xs.length;
    const total = layer.weights ? layer.weights.reduce((a, b) => a + b, 0) : n;
    const base = pointRadius(layer, total);
    const color = colorOf(pal, layer.color ?? 0);
    const flagged = colorOf(pal, layer.flagColor ?? 'highlight');
    ctx.globalAlpha = layer.alpha ?? (total > 5000 ? 0.35 : total > 600 ? 0.5 : 0.8);
    for (let i = 0; i < n; i++) {
      const radius = layer.weights ? Math.min(16, base * Math.sqrt(layer.weights[i])) : base;
      ctx.fillStyle = layer.flags && layer.flags[i] ? flagged : color;
      ctx.beginPath();
      ctx.arc(px(layer.xs[i]), py(layer.ys[i]), radius, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (const line of data.lines || []) {
    if (!on(line.part)) continue;
    ctx.strokeStyle = colorOf(pal, line.color ?? 1);
    ctx.lineWidth = line.width ?? 2;
    ctx.setLineDash(line.dashed ? [7, 5] : []);
    ctx.beginPath();
    if (line.along === 'y') {
      ctx.moveTo(px(line.a + line.b * data.y0), py(data.y0));
      ctx.lineTo(px(line.a + line.b * data.y1), py(data.y1));
    } else {
      ctx.moveTo(px(data.x0), py(line.a + line.b * data.x0));
      ctx.lineTo(px(data.x1), py(line.a + line.b * data.x1));
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const curve of data.curves || []) {
    if (!on(curve.part) || curve.points.length < 2) continue;
    ctx.strokeStyle = colorOf(pal, curve.color ?? 2);
    ctx.lineWidth = curve.width ?? 1.6;
    ctx.setLineDash(curve.dashed ? [5, 4] : []);
    ctx.beginPath();
    curve.points.forEach(([x, y], k) => (k ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // the arrows (vectors): the shaft stops short of the tip, the head is a triangle drawn in pixels
  for (const a of data.arrows || []) {
    if (!on(a.part)) continue;
    const X0 = px(a.from[0]);
    const Y0 = py(a.from[1]);
    const X1 = px(a.to[0]);
    const Y1 = py(a.to[1]);
    const length = Math.hypot(X1 - X0, Y1 - Y0);
    if (!(length > 0.5)) continue;
    const head = Math.min(a.head ?? 11, length * 0.6);
    const ux = (X1 - X0) / length;
    const uy = (Y1 - Y0) / length;
    const color = colorOf(pal, a.color ?? 0);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = a.width ?? 2.2;
    ctx.setLineDash(a.dashed ? [6, 4] : []);
    ctx.beginPath();
    ctx.moveTo(X0, Y0);
    ctx.lineTo(X1 - ux * head * 0.8, Y1 - uy * head * 0.8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(X1, Y1);
    ctx.lineTo(X1 - ux * head - uy * head * 0.42, Y1 - uy * head + ux * head * 0.42);
    ctx.lineTo(X1 - ux * head + uy * head * 0.42, Y1 - uy * head - ux * head * 0.42);
    ctx.closePath();
    ctx.fill();
  }
  for (const m of data.markers || []) {
    if (!on(m.part)) continue;
    ctx.beginPath();
    ctx.arc(px(m.x), py(m.y), m.radius ?? 5, 0, 2 * Math.PI);
    ctx.fillStyle = colorOf(pal, m.color ?? 'highlight');
    ctx.fill();
    ctx.strokeStyle = pal.background;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // short names beside the drawing (x, y, t*y, θ), on a halo of background so that they stay readable
  for (const t of data.texts || []) {
    if (!on(t.part) || !t.text) continue;
    ctx.font = t.bold ? 'bold 13px sans-serif' : '12px sans-serif';
    ctx.textAlign = t.align || 'left';
    const X = px(t.x) + (t.dx ?? 6);
    const Y = py(t.y) + (t.dy ?? -6);
    ctx.strokeStyle = pal.background;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeText(t.text, X, Y);
    ctx.fillStyle = colorOf(pal, t.color ?? 'text');
    ctx.fillText(t.text, X, Y);
  }
  ctx.restore();
  // the names of the axes: y at the top left, x at the bottom right, on a strip of background.
  // A name longer than room goes on two lines, cut at its last ', ' or space that fits: the name of y
  // must leave free the top right corner, where the zoom buttons of the kit stand (always on a phone)
  const name = (text, x, y, align, room = Infinity) => {
    if (!text) return;
    ctx.font = '11px sans-serif';
    ctx.textAlign = align;
    let lines = [text];
    if (ctx.measureText(text).width > room) {
      for (const sep of [', ', ' ']) {
        let cut = -1;
        for (let i = text.indexOf(sep); i > 0; i = text.indexOf(sep, i + 1)) if (ctx.measureText(text.slice(0, i + sep.length - 1)).width <= room) cut = i;
        if (cut > 0) {
          lines = [text.slice(0, cut + sep.length - 1), text.slice(cut + sep.length)];
          break;
        }
      }
    }
    lines.forEach((line, k) => {
      const tw = ctx.measureText(line).width;
      const left = align === 'left' ? x - 3 : x - tw - 3;
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = pal.background;
      ctx.fillRect(left, y + k * 14 - 11, tw + 6, 15);
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.text;
      ctx.fillText(line, x, y + k * 14);
    });
  };
  // the kit's three buttons: 6 px from the edge, 3 x 28 px and two gaps of 4 px
  name(data.yName, margin.left + 6, margin.top + 14, 'left', width - 100 - (margin.left + 6));
  name(data.xName, margin.left + w - 6, margin.top + h - 6, 'right');
}

/** The point of a plane nearest to (x, y) within `reach` pixels, among the layers and markers on screen: { set, index } (set -1 for a marker). */
function planeNearest(data, width, x, y, reach) {
  const { px, py, margin, w, h } = planeLayout(data, width);
  const off = data.hidden || [];
  let best = null;
  let distance = reach * reach;
  const inside = (X, Y) => X >= margin.left - 1 && X <= margin.left + w + 1 && Y >= margin.top - 1 && Y <= margin.top + h + 1;
  (data.points || []).forEach((layer, s) => {
    if (layer.part && off.includes(layer.part)) return;
    for (let i = 0; i < layer.xs.length; i++) {
      const X = px(layer.xs[i]);
      const Y = py(layer.ys[i]);
      const d = (X - x) ** 2 + (Y - y) ** 2;
      if (d <= distance && inside(X, Y)) {
        distance = d;
        best = { set: s, index: i, X, Y };
      }
    }
  });
  (data.markers || []).forEach((m, i) => {
    if (m.part && off.includes(m.part)) return;
    const X = px(m.x);
    const Y = py(m.y);
    const d = (X - x) ** 2 + (Y - y) ** 2;
    if (d <= distance && inside(X, Y)) {
      distance = d;
      best = { set: -1, index: i, X, Y };
    }
  });
  return best;
}

/** The cell of a plane that holds the point (x, y), in pixels, or null: { index, rect }. */
function cellAt(data, width, x, y) {
  const { px, py, margin, w, h } = planeLayout(data, width);
  const off = data.hidden || [];
  if (x < margin.left || x > margin.left + w || y < margin.top || y > margin.top + h) return null;
  const index = (data.cells || []).findIndex((c) => !(c.part && off.includes(c.part)) && x >= px(c.x0) && x < px(c.x1) && y >= py(c.y1) && y < py(c.y0));
  if (index < 0) return null;
  const c = data.cells[index];
  return { index, rect: { x: px(c.x0), y: py(c.y1), width: px(c.x1) - px(c.x0), height: py(c.y0) - py(c.y1) } };
}

/** Points of a function on [x0, x1] for the curves of the plane: 160 steps. */
function curvePoints(f, x0, x1, steps = 160) {
  const out = [];
  for (let k = 0; k <= steps; k++) {
    const x = x0 + ((x1 - x0) * k) / steps;
    const y = f(x);
    if (Number.isFinite(y)) out.push([x, y]);
  }
  return out;
}

/** The plane, for the libraries that draw with it: { draw, height, frame, view, hit, at, layout, nearest, cellAt }. */
const PLANE = Object.freeze({
  draw: drawPlane,
  height: (data, width) => planeLayout(data, width).height,
  frame(data, width) {
    const L = planeLayout(data, width);
    return { plot: { x: L.margin.left, y: L.margin.top, w: L.w, h: L.h }, x: { min: data.x0, max: data.x1, log: false }, y: { min: data.y0, max: data.y1, log: false }, zoom: 'xy' };
  },
  view(data, { x, y }) {
    const out = { ...data };
    if (x) Object.assign(out, { x0: x[0], x1: x[1], xTicks: niceTicks(x[0], x[1], 6) });
    if (y) Object.assign(out, { y0: y[0], y1: y[1], yTicks: niceTicks(y[0], y[1], 5) });
    return out;
  },
  hit(data, width, x, y) {
    const hit = planeNearest(data, width, x, y, 14);
    const cell = hit ? null : cellAt(data, width, x, y);
    if (cell) return { kind: 'cell', index: cell.index, data, rect: cell.rect };
    if (!hit) return null;
    return { kind: hit.set < 0 ? 'marker' : 'point', set: hit.set, index: hit.index, data, rect: { x: hit.X - 6, y: hit.Y - 6, width: 12, height: 12 } };
  },
  at(data, width, index) {
    const layer = data.points && data.points[0];
    if (!layer || !(index >= 0 && index < layer.xs.length)) return null;
    const { px, py } = planeLayout(data, width);
    return { kind: 'point', set: 0, index, rect: { x: px(layer.xs[index]) - 6, y: py(layer.ys[index]) - 6, width: 12, height: 12 } };
  },
  layout: planeLayout,
  nearest: planeNearest,
  cellAt,
});

return { curvePoints, PLANE };
})();

var series$ = (function () {
'use strict';

// src/pages/statistics/hw10/series.js
// Le due serie vere dell'Homework #10: gli stessi 730 giorni, dal 2024-12-10 al
// 2026-12-09, senza giorni mancanti. Scaricate il 2026-12-10.
//
// SCANS: quanti indirizzi IP diversi hanno provato la porta 22 (SSH) dei
// sensori di DShield in ogni giorno. SANS Internet Storm Center,
// https://isc.sans.edu/api/porthistory/22/2024-12-10/2026-12-09?json, campo "sources",
// licenza Creative Commons BY-NC-SA 4.0.
//
// ETHER: il prezzo di Ethereum in dollari alla fine di ogni giorno (UTC),
// arrotondato al centesimo. Coin Metrics, Community Data, metrica PriceUSD,
// https://github.com/coinmetrics/data, licenza Creative Commons BY-NC 4.0.
//
// Le due licenze chiedono di citare la fonte e vietano gli usi commerciali; la
// prima chiede la stessa licenza per chi ridistribuisce i dati.

/** The first day of both series; every value is one day later than the one before it. */
const SERIES_START = '2024-12-10';

/** Distinct source addresses that probed port 22 of the DShield sensors, day by day. */
const SCANS = Object.freeze([
  16685, 16130, 12846, 13326, 12796, 15118, 15888, 15627, 15609, 16732, 15647, 11329, 15321, 17490, 15250, 14205, 15338, 14160, 14325, 14765, 12080,
  14525, 11140, 15070, 14466, 14808, 16035, 15539, 12652, 14172, 13934, 13620, 12776, 13202, 11983, 12767, 13324, 11962, 12381, 10984, 11582, 12113,
  12463, 11099, 13097, 13595, 12600, 14183, 13526, 14192, 14343, 14207, 13192, 13314, 13465, 13474, 14022, 13717, 12872, 12768, 13097, 12604, 13051,
  14449, 11225, 12617, 12839, 11981, 12284, 12821, 12456, 12438, 12495, 12636, 11880, 11617, 11510, 12443, 12203, 11946, 11893, 12171, 10650, 12287,
  12289, 11642, 12342, 11889, 11600, 10894, 12017, 11893, 12194, 12861, 11687, 9850, 12515, 12370, 13903, 13181, 11828, 11698, 12332, 13289, 12853,
  10850, 11136, 10578, 10521, 12273, 12967, 14629, 15975, 15017, 14575, 13532, 13309, 12866, 14367, 11322, 13866, 12282, 14206, 13772, 12835, 12050,
  11328, 11520, 10006, 12760, 12071, 12594, 12095, 11376, 10573, 12352, 13241, 10841, 11849, 12370, 10549, 12718, 13088, 11809, 11896, 10545, 12148,
  13153, 12970, 11591, 11036, 12614, 12865, 13053, 12976, 12836, 27235, 34338, 12796, 11528, 13116, 12386, 9622, 12141, 12003, 11719, 10830, 11889,
  11741, 12597, 11641, 11448, 11484, 12682, 13084, 10339, 12969, 12293, 11731, 11009, 10308, 12970, 13347, 12656, 12439, 12347, 9476, 11772, 9834,
  12176, 12394, 12116, 10546, 12814, 13088, 12069, 11906, 9934, 13698, 22719, 13923, 23037, 17259, 20113, 22745, 15868, 13358, 12051, 63991, 63241,
  69579, 28562, 4159, 2912, 32370, 14085, 12420, 13042, 14801, 44476, 27978, 11379, 13860, 11844, 12392, 12802, 12495, 10596, 13409, 13118, 12141,
  13329, 13628, 19748, 22966, 20775, 13950, 13555, 13289, 11582, 13691, 11389, 11099, 11422, 10844, 21403, 14715, 15018, 10922, 11132, 11301, 7370,
  12742, 10708, 10393, 12009, 10915, 5113, 990, 10492, 11646, 13003, 9988, 8044, 9586, 9443, 10370, 8169, 2844, 9310, 9238, 10129, 11349, 11288,
  11684, 10127, 9593, 10258, 11151, 11736, 9641, 108044, 358661, 28197, 10039, 9050, 10095, 12751, 12463, 12021, 12231, 12347, 12966, 10690, 2408,
  11284, 11550, 12693, 10850, 11150, 9717, 13638, 13794, 13667, 13438, 13233, 13348, 13359, 12512, 13571, 12108, 12596, 11750, 12767, 10286, 10476,
  10043, 10329, 9638, 9719, 10114, 11306, 11379, 10073, 10439, 10380, 14306, 11468, 11234, 9204, 11976, 13023, 10656, 12338, 12769, 9066, 12182,
  10316, 12583, 11444, 12244, 11999, 9902, 11777, 13484, 11866, 12532, 13418, 11500, 12551, 12216, 12103, 12120, 10863, 9532, 12086, 11589, 11996,
  9870, 10749, 24244, 46678, 15319, 14570, 14515, 22070, 16852, 13709, 10591, 18888, 55162, 66168, 67038, 41862, 23678, 33101, 29394, 23936, 13998,
  27429, 16203, 12946, 16921, 25379, 29470, 23789, 16593, 15718, 24049, 15728, 23749, 19523, 32614, 23673, 12149, 30906, 26454, 20713, 20608, 21947,
  16710, 12820, 9400, 5383, 13263, 12216, 12480, 11941, 12839, 11311, 11612, 12851, 10440, 9836, 11154, 10508, 11110, 9933, 10213, 11692, 12365,
  12782, 13003, 10858, 12086, 12996, 12757, 12296, 11887, 11261, 11288, 10886, 12052, 9239, 11278, 11088, 12529, 13011, 11020, 13210, 10319, 6793,
  6663, 8560, 12469, 12740, 16241, 16183, 13542, 12242, 11306, 11224, 12254, 12450, 13221, 12802, 13219, 11461, 12188, 12566, 11506, 12886, 10236,
  11128, 11400, 10242, 10997, 10694, 9752, 10308, 11447, 11679, 9801, 10243, 11280, 10275, 9006, 10591, 10343, 9598, 9963, 9658, 9693, 10259, 9733,
  8823, 10042, 8566, 10115, 9562, 9878, 9877, 9494, 9831, 9361, 10131, 9453, 9528, 11112, 10225, 9846, 9773, 9916, 8634, 10483, 8026, 9917, 9113,
  10118, 9807, 7582, 9728, 8919, 8575, 10109, 7976, 9863, 10051, 9152, 10054, 11468, 11308, 9754, 11357, 11390, 11361, 11084, 11978, 11294, 10993,
  11660, 11498, 7656, 10652, 9978, 11176, 10958, 11266, 11987, 11531, 11845, 11341, 10292, 10681, 9369, 9124, 11458, 9115, 10713, 11250, 10707,
  10437, 10351, 10868, 10055, 8627, 9962, 9908, 10076, 9007, 8231, 9107, 8545, 9136, 9449, 11494, 15484, 10391, 10594, 10619, 9255, 9923, 8626, 9236,
  8014, 10419, 10371, 11132, 10640, 11509, 12089, 12278, 12503, 11090, 10808, 10947, 10233, 13137, 11692, 9778, 12445, 19547, 16437, 10196, 11749,
  11674, 12602, 11671, 11574, 15944, 17301, 17523, 19009, 14935, 18261, 19683, 16833, 23975, 28403, 27602, 32276, 34467, 36514, 38043, 31636, 32351,
  33028, 30032, 29471, 30395, 24595, 31268, 31105, 33532, 25154, 37559, 31825, 26654, 32809, 24247, 26386, 29586, 27681, 22402, 28238, 27163, 25646,
  29505, 25142, 27211, 24171, 20341, 22718, 21025, 20417, 20722, 22080, 18986, 20587, 20637, 20426, 16456, 20720, 19657, 22560, 25842, 22525, 20516,
  23549, 17538, 20194, 23707, 23976, 27558, 25910, 22958, 28913, 21615, 24108, 27564, 25167, 17027, 24451, 18216, 19820, 26793, 18052, 17395, 16903,
  18666, 18520, 13212, 19491, 18854, 13249, 24746, 23000, 16482, 19876, 15039, 17797, 15070, 13661, 17453, 18213, 17106, 19172, 21099, 19901, 13696,
  20179, 23038, 26719, 19161, 18384, 18321, 14105, 18349, 17591, 16759, 17069, 12588, 12292, 9410, 13140, 16741, 16987, 16016, 16256, 20865, 19093,
  17759, 15628, 10847, 13417, 15815, 18084, 17705, 17167, 18308,
]);

/** The price of Ethereum in US dollars at the end of each day (UTC). */
const ETHER = Object.freeze([
  3632.35, 3836.85, 3877.05, 3905.45, 3868.6, 3947.67, 3995.18, 3877.74, 3636.54, 3429.87, 3471.52, 3328.84, 3278.35, 3422.52, 3494.75, 3490.75,
  3325.23, 3322.1, 3397.1, 3346.93, 3355.47, 3332.45, 3350.89, 3447.59, 3606.25, 3657.79, 3638.22, 3683.08, 3382.57, 3325.54, 3217.34, 3269.77,
  3286.38, 3258.17, 3133.14, 3226.58, 3441.04, 3303.13, 3478.9, 3303.37, 3204.05, 3285.43, 3322.64, 3239.68, 3335.84, 3310.43, 3323.47, 3241.02,
  3170.5, 3070.76, 3123.7, 3255.85, 3292.62, 3119.95, 2844.26, 2877.58, 2723.61, 2780.86, 2685.13, 2612.95, 2637.16, 2623.44, 2658.92, 2603.97,
  2738.65, 2674.91, 2725.08, 2694.22, 2662.07, 2743.38, 2667.12, 2718.18, 2740.72, 2655.74, 2766.36, 2821.86, 2519.5, 2499.37, 2330.43, 2298.5,
  2229.93, 2208.95, 2519.35, 2153.6, 2170.06, 2241.07, 2206.34, 2134.74, 2199.75, 2015.69, 1879.69, 1923.01, 1906.52, 1863.53, 1914.7, 1939.64,
  1884.7, 1927.87, 1930.51, 2056.97, 1978.2, 1966.11, 1978.73, 1997.88, 2073.91, 2065.11, 2005.43, 2003.37, 1896.03, 1823.6, 1802.8, 1823.44,
  1908.29, 1795.49, 1813.54, 1813, 1802.98, 1569.1, 1560.24, 1471.09, 1662.91, 1522.27, 1565.57, 1646.45, 1593.31, 1623.45, 1590.8, 1577.76, 1584.57,
  1589.18, 1614.76, 1585.28, 1576.97, 1758, 1797.82, 1769.48, 1789.57, 1820.05, 1793.4, 1799.89, 1792.95, 1795.28, 1838.21, 1841.31, 1835.44,
  1809.27, 1822.43, 1814.23, 1814.55, 2193.07, 2342.21, 2584.61, 2507.64, 2493.59, 2676.5, 2603.06, 2540.69, 2546.7, 2474.61, 2465.93, 2526.46,
  2525.32, 2557.99, 2657.42, 2521.84, 2529.65, 2547, 2561.93, 2661.42, 2677.12, 2633.37, 2525.28, 2532.56, 2539.24, 2608.39, 2595.08, 2609.93,
  2421.26, 2479.93, 2527.1, 2509.57, 2676.71, 2806.21, 2774.56, 2652.94, 2578.02, 2533.09, 2546.59, 2565.02, 2513.4, 2522.49, 2523.05, 2403.17,
  2266.04, 2227.35, 2421.45, 2443.17, 2417.99, 2415.25, 2422.04, 2438.22, 2503.22, 2488.96, 2400.7, 2579.96, 2590.32, 2510.09, 2518.46, 2569.75,
  2542.78, 2615.43, 2775.83, 2950.43, 2958.64, 2940.4, 2969.64, 3011.78, 3132.87, 3366.31, 3489.4, 3542.34, 3592.11, 3755.07, 3765.9, 3745.9,
  3629.55, 3709.51, 3722.56, 3743.36, 3863.5, 3790.9, 3790.87, 3800.86, 3701.45, 3482.3, 3393.52, 3504.17, 3719.13, 3614.08, 3682.02, 3904.24,
  4016.26, 4261.92, 4248.71, 4227.64, 4599.41, 4760.83, 4560.77, 4429.99, 4422.67, 4487.71, 4321.53, 4093.51, 4337.66, 4222.58, 4831.1, 4778.37,
  4787.25, 4377.51, 4601.97, 4507.04, 4504.05, 4366.79, 4372.11, 4396.61, 4300.58, 4322.34, 4455.87, 4316.9, 4308.77, 4277.16, 4316.1, 4305.12,
  4309.73, 4348.6, 4461.98, 4702.88, 4666.35, 4609.89, 4524.12, 4506.83, 4595.05, 4586.34, 4463.6, 4483.95, 4452.53, 4204.6, 4170.44, 4153.13,
  3875.38, 4031.71, 4020.12, 4136.48, 4220.42, 4141.04, 4338.29, 4478.62, 4519.82, 4488.75, 4518.09, 4695.78, 4464.01, 4529.19, 4368.91, 3867.08,
  3749.89, 4147.58, 4249.55, 4135.18, 3984.27, 3890.11, 3838.56, 3888.67, 3988.24, 3982.15, 3881.4, 3799.06, 3856.1, 3932.93, 3955.02, 4166.26,
  4118.91, 3984.37, 3902.84, 3791.08, 3851.15, 3871.7, 3892.97, 3595.68, 3282.72, 3428.02, 3303.67, 3438.07, 3405.3, 3576.41, 3570.59, 3419.72,
  3410.53, 3247.69, 3112.33, 3169.93, 3090.51, 3018.12, 3117.44, 3015.43, 2844.77, 2757.04, 2772.13, 2802.27, 2958.66, 2962.53, 3024.36, 3015.04,
  3035.43, 2991.33, 3002.61, 2804.79, 3003.38, 3189.75, 3136.48, 3021.45, 3036.22, 3048.1, 3125.15, 3325.94, 3329.81, 3237.48, 3087.8, 3114.87,
  3060.7, 2962.21, 2958.28, 2826.69, 2826.57, 2980.47, 2975.46, 3000.94, 3004.77, 2963.26, 2946.73, 2905.21, 2926.09, 2942.31, 2946.08, 2933.91,
  2969.2, 2968.13, 3000.89, 3124.26, 3125.25, 3140.12, 3229.65, 3291.04, 3163.43, 3109.11, 3085, 3082.06, 3112.55, 3091.07, 3322.3, 3356.5, 3314.54,
  3295.41, 3306.93, 3301.93, 3185.1, 2937.82, 2991.98, 2947.89, 2951.59, 2950.66, 2806.83, 2930.18, 3022.82, 3008.44, 2818.53, 2699.64, 2444.24,
  2270.23, 2345.61, 2231.43, 2147.39, 1850.04, 2064.08, 2086.31, 2093.81, 2107.03, 2017.26, 1940.06, 1944.86, 2048.51, 2086.64, 1960.28, 1996.39,
  1992.43, 1951.87, 1947.86, 1967.11, 1974.54, 1952.79, 1856.81, 1855.42, 2057.29, 2028.46, 1929.71, 1963.49, 1938.47, 2033.19, 1987.21, 2127.57,
  2076.63, 1982.56, 1970.39, 1942.91, 1997.01, 2034.95, 2055.77, 2078.94, 2092.09, 2096.33, 2177.81, 2351.36, 2323.32, 2200.48, 2138.02, 2146.58,
  2124.6, 2058.15, 2148.13, 2157.06, 2168.53, 2059.03, 1988.9, 1994.4, 1982.87, 2022.78, 2101.43, 2140.88, 2056.42, 2051.62, 2064.24, 2110.89,
  2101.86, 2247.91, 2188.63, 2190.25, 2244.53, 2286.85, 2190.14, 2373.18, 2323.21, 2356.78, 2349.63, 2422.27, 2353.92, 2265.86, 2313.77, 2323.71,
  2381.75, 2330.5, 2315.62, 2319.28, 2368.82, 2297.94, 2287.49, 2254.1, 2256.62, 2292.81, 2318.91, 2326.04, 2347.41, 2360.64, 2348.58, 2290.28,
  2306.36, 2326.39, 2374.79, 2339.08, 2277.52, 2257.21, 2288.83, 2223.05, 2180.5, 2143.14, 2130.2, 2112.01, 2125.17, 2132.13, 2066.77, 2116.17,
  2097.03, 2109.22, 2071.63, 2020.12, 2005.84, 2008.75, 2018.87, 2003.73, 2001.78, 1853.95, 1815.78, 1765.56, 1576.69, 1564.52, 1682.05, 1694.47,
  1636.68, 1619.28, 1672.22, 1662.8, 1679.85, 1722.3, 1790.22, 1792.05, 1747.23, 1707.71, 1706.5, 1739.29, 1706.92, 1724.97, 1663.12, 1617.58,
  1569.64, 1575.74, 1571.81, 1569.63, 1609.19, 1568.2, 1610.7, 1696.4, 1757.22, 1778.77, 1787.42, 1800.84, 1773.57, 1740.49, 1744.79, 1794.92,
  1792.48, 1804.54, 1768.16, 1887.3, 1918.68, 1861.5, 1840.49, 1860.93, 1869.57, 1901.11, 1923.16, 1930.22, 1879.54, 1859.35, 1873.03, 1952.36,
  1889.04, 1914.04, 1907.06, 1923.52, 1861.29, 1843.45, 1881.45, 1857.18, 1870.19, 1908.17, 1900.29, 1914.06, 1916.21, 1910.63, 1871.2, 1880.68,
  1876.21, 1884.42, 1879.18, 1881.2, 1873.48, 1911.73, 1917.51, 2250.52, 2326.67, 2520.78, 2420.77, 2458.14, 2481.76, 2445.66, 2502.97, 2512.72,
  2439.71, 2456.72, 2421.94, 2466.07, 2418.35, 2386.35, 2504.18, 2454.46, 2481.15, 2516.05, 2488.39, 2484.75, 2464.73, 2440.34, 2513.09, 2524.73,
  2475.49, 2518.81, 2400.69, 2413.72, 2446.26, 2612.57, 2632.92, 2641.69, 2773.8, 2754.95, 2683.91, 2689.17, 2691.98, 2694.31, 2685.19, 2689.04,
  2678.64, 2686.06, 2703.6, 2668.01, 2687.15, 2728.18, 2713.01, 2697.61, 2573.13, 2474.09, 2486.24, 2504.89, 2533.65, 2449.41, 2497.35, 2416.72,
  2439.26, 2420.09, 2394.94, 2403.2, 2405.71, 2446.3, 2473.58, 2382.65, 2378.26, 2351.99, 2325.8, 2316.6, 2347.56, 2356.99, 2256.03, 2240.23,
  2252.07, 2269.99, 2249.18, 2282.41, 2425.03, 2230.15, 2236.13, 2233.91, 2136.78, 2130.47, 2048.82, 2050.26, 2015.08, 1923.37, 1755.52, 1831.45,
  1819.71, 1823.03, 1773.99, 1753.14, 1618.83, 1681.21, 1719.96, 1709.9, 1677.97, 1689.96, 1685.39, 1659.09, 1646.08, 1646.3, 1664.45, 1661.2,
  1645.4, 1617.61, 1414.22, 1322.55, 1432.56, 1450.81, 1431.11, 1510.26,
]);

return { SERIES_START, SCANS, ETHER };
})();

// src/pages/statistics/hw10/homework10.js
// Homework #10 di Statistics: la libreria dei calcoli. Tre parti, nell'ordine
// della consegna:
//   1. la simulazione a passi brevi dell'Homework #9 (e la passeggiata del #3)
//      con un altro incremento: il moto browniano, il moto browniano geometrico
//      e il processo di Ornstein-Uhlenbeck, con le loro leggi esatte, il
//      confronto delle traiettorie, l'errore del metodo di Eulero-Maruyama, la
//      stima dei parametri, il test di Dickey e Fuller e due serie vere;
//   2. la legge multinomiale con i valori attesi fissi e la sua legge limite,
//      tante Poisson indipendenti: la distanza esatta, i limiti, i campioni;
//   3. le disuguaglianze di Markov e di Chebyshev, su leggi discrete e
//      continue, quelle piu' strette e la soglia di un allarme.
//
// Lo stesso file serve la pagina (import) e il programma scaricabile
// (homework10.js da solo, anche con node homework10.js): niente DOM fuori
// dalle funzioni di disegno, niente dipendenze. Le due serie vere sono in
// hw10/series.js. I valori di riferimento delle verifiche vengono dal codice C
// dei due generatori, da una riscrittura indipendente in Python (NumPy e
// frazioni esatte), da SciPy e da mpmath.
const { ETHER, SCANS, SERIES_START } = series$;
const { attachPointerLabel: pointerLabel, setupCanvas } = canvas$;
const { axisLabel: sharedAxisLabel, colorOf, niceTicks: sharedNiceTicks, xTickLabel } = axes$;
const { PLANE, curvePoints: sharedCurvePoints } = plane$;

const fail = (message) => {
  throw new RangeError(message);
};

// ---------------------------------------------------------------------------
// 1. I parametri
// ---------------------------------------------------------------------------

/** The seed of every random choice of the page. */
const DEFAULT_SEED = 2026;

/** The level of the tests of the page. */
const SIGNIFICANCE = 0.05;

/** The trajectories of 1.2-1.4: the time they cover, the steps of the grid, every how many steps the values of all of them are kept, and how many are drawn. */
const HORIZON = 4;
const STEPS = 200;
const KEEP_EVERY = 5;
const SHOWN = 20;

/** The value every process starts from, and the choices of the sliders. */
const START = 100;
const DRIFTS = Object.freeze([-0.4, -0.3, -0.2, -0.1, -0.05, 0, 0.05, 0.1, 0.2, 0.3, 0.4]);
const VOLATILITIES = Object.freeze([0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1]);
const PULLS = Object.freeze([0.1, 0.2, 0.5, 1, 2, 3, 5, 10, 20]);
const DIFFUSIONS = Object.freeze([5, 10, 20, 30, 40, 50, 60, 80]);
const PATH_COUNTS = Object.freeze([500, 2000, 10000]);

/** The parameters the page opens with. */
const GBM_DEFAULT = Object.freeze({ start: START, mu: 0.05, sigma: 0.4 });
const OU_DEFAULT = Object.freeze({ start: 180, level: 100, theta: 2, sigma: 40 });

/** The ranges the command line accepts. */
const LIMITS = Object.freeze({
  seed: Object.freeze([0, 4294967295]),
  paths: Object.freeze([100, 100000]),
  mu: Object.freeze([-2, 2]),
  sigma: Object.freeze([0.001, 3]),
  theta: Object.freeze([0.001, 50]),
  n: Object.freeze([10, 10000000]),
});

/** An integer of the range [min, max], in decimal digits. */
function parseInteger(text, [min, max]) {
  const t = String(text).trim();
  if (t === '') return { ok: false, error: 'empty', text: t };
  if (!/^\d{1,12}$/.test(t)) return { ok: false, error: 'notInteger', text: t };
  const value = Number(t);
  if (value < min || value > max) return { ok: false, error: 'range', text: t };
  return { ok: true, value };
}

/** A decimal number of the range [min, max], with a point or a comma. */
function parseDecimal(text, [min, max]) {
  const t = String(text).trim().replace(',', '.');
  if (t === '') return { ok: false, error: 'empty', text: t };
  if (!/^-?\d{1,9}(\.\d{1,9})?$/.test(t)) return { ok: false, error: 'notNumber', text: t };
  const value = Number(t);
  if (value < min || value > max) return { ok: false, error: 'range', text: t };
  return { ok: true, value };
}

// ---------------------------------------------------------------------------
// 2. Il generatore: SplitMix64 e xoshiro128** (Vigna), come negli Homework #3-#9
// ---------------------------------------------------------------------------

const MASK64 = (1n << 64n) - 1n;
const GOLDEN = 0x9e3779b97f4a7c15n;

/** SplitMix64 (Steele, Lea and Flood, 2014), as in Vigna's reference code: 64-bit outputs, as BigInt. */
function splitMix64(seed) {
  let x = BigInt.asUintN(64, BigInt(seed));
  return () => {
    x = (x + GOLDEN) & MASK64;
    let z = x;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK64;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK64;
    return z ^ (z >> 31n);
  };
}

const rotl = (x, k) => (x << k) | (x >>> (32 - k));

/** xoshiro128** 1.1 from the state (a, b, c, d), not all zero: unsigned 32-bit outputs. */
function xoshiro128ss(a, b, c, d) {
  let s0 = a | 0;
  let s1 = b | 0;
  let s2 = c | 0;
  let s3 = d | 0;
  if ((s0 | s1 | s2 | s3) === 0) fail('the state of xoshiro128** must not be all zero');
  return () => {
    const result = Math.imul(rotl(Math.imul(s1, 5), 7), 9) >>> 0;
    const t = s1 << 9;
    s2 ^= s0;
    s3 ^= s1;
    s1 ^= s2;
    s0 ^= s3;
    s2 ^= t;
    s3 = rotl(s3, 11);
    return result;
  };
}

/** The streams of the page: 'main' first (the one checked against Python), then one for every simulation, so that adding or changing one leaves the others as they were. */
const STREAMS = Object.freeze(['main', 'bridge', 'gbm', 'ou', 'pair', 'strong', 'euler', 'quiz', 'null', 'power', 'limit', 'calibration']);

/** The initial state of stream `stream`, repetition j (from 0): two outputs of SplitMix64 as four 32-bit words. */
function streamState(seed, stream, j) {
  const index = STREAMS.indexOf(stream);
  if (index < 0) fail(`unknown stream ${stream}`);
  const start = (BigInt(seed >>> 0) << 32n) | BigInt(j >>> 0);
  const next = splitMix64(start ^ ((GOLDEN * BigInt(index)) & MASK64));
  const a = next();
  const b = next();
  return [Number(a & 0xffffffffn), Number(a >> 32n), Number(b & 0xffffffffn), Number(b >> 32n)];
}

/** A stream: xoshiro128** from streamState. */
const generator = (seed, stream, j) => xoshiro128ss(...streamState(seed, stream, j));

/** A uniform double in (0, 1) from two outputs: 53 random bits, never 0 and never 1. */
const uniform53 = (next) => ((next() >>> 5) * 67108864 + (next() >>> 6) + 0.5) / 9007199254740992;

/** A new seed from the cryptographic generator, when there is one (the seed does not protect anything). */
function randomSeed() {
  const c = globalThis.crypto;
  if (c && typeof c.getRandomValues === 'function') return c.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 4294967296);
}

/** Standard normal values by Box-Muller (1958): two uniforms give two independent normals, sqrt(-2 ln u1) (cos, sin)(2 pi u2). */
function normalSampler(next) {
  let spare = null;
  return () => {
    if (spare !== null) {
      const v = spare;
      spare = null;
      return v;
    }
    const r = Math.sqrt(-2 * Math.log(uniform53(next)));
    const angle = 2 * Math.PI * uniform53(next);
    spare = r * Math.sin(angle);
    return r * Math.cos(angle);
  };
}

/** Runs a generator in slices of a few milliseconds, leaving the browser free to draw in between. */
function runStepsAsync(makeSteps, { sliceMs = 12, schedule = (run) => setTimeout(run, 0) } = {}) {
  return new Promise((resolve, reject) => {
    let steps;
    try {
      steps = makeSteps();
    } catch (error) {
      reject(error);
      return;
    }
    const run = () => {
      const end = Date.now() + sliceMs;
      try {
        let step = steps.next();
        while (!step.done && Date.now() < end) step = steps.next();
        if (step.done) resolve(step.value);
        else schedule(run);
      } catch (error) {
        reject(error);
      }
    };
    schedule(run);
  });
}

/** A generator of slices run to its end in one call. */
function runAll(steps) {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

// ---------------------------------------------------------------------------
// 3. Le leggi: normale, chi quadrato, Poisson, binomiale
// ---------------------------------------------------------------------------

const SQRT_2PI = Math.sqrt(2 * Math.PI);
const TINY = 1e-300;

/** ln Gamma(z): Lanczos's approximation with g = 7 (as in Homework #4). */
function logGamma(z) {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  const w = z - 1;
  let x = c[0];
  for (let i = 1; i < 9; i++) x += c[i] / (w + i);
  const t = w + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (w + 0.5) * Math.log(t) - t + Math.log(x);
}

/** The standard normal density. */
const phi = (z) => Math.exp(-0.5 * z * z) / SQRT_2PI;

/** Mills' ratio P(Z > w)/phi(w) for w > 0, by Laplace's continued fraction (Lentz), as in Homework #7. */
function millsRatio(w) {
  let f = w;
  let C = w;
  let D = 0;
  for (let k = 1; k <= 5000; k++) {
    D = w + k * D;
    D = 1 / (D === 0 ? TINY : D);
    C = w + k / C;
    if (C === 0) C = TINY;
    const delta = C * D;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return 1 / f;
}

/** The standard normal distribution function: the series with positive terms for |z| < 2, Laplace's continued fraction beyond (Homework #5 and #7). */
function normalCdf(z) {
  if (Number.isNaN(z)) return NaN;
  const w = Math.abs(z);
  if (w < 2) {
    let term = z;
    let total = z;
    for (let k = 1; k < 200; k++) {
      term *= (z * z) / (2 * k + 1);
      total += term;
      if (Math.abs(term) <= 1e-17 * Math.abs(total)) break;
    }
    return 0.5 + phi(z) * total;
  }
  if (w > 40) return z < 0 ? 0 : 1;
  const q = phi(w) * millsRatio(w);
  return z < 0 ? q : 1 - q;
}

/** P(Z > z), with its relative accuracy also far in the upper tail. */
const normalSf = (z) => normalCdf(-z);

/** P(|Z| >= |z|) and its base-10 logarithm, readable also where the number underflows. */
function normalTwoSided(z) {
  const w = Math.abs(z);
  if (Number.isNaN(w)) return { p: NaN, log10p: NaN };
  if (!Number.isFinite(w)) return { p: 0, log10p: -Infinity };
  if (w < 2) {
    const p = 2 * normalSf(w);
    return { p, log10p: Math.log10(p) };
  }
  const ln = Math.LN2 - 0.5 * w * w - Math.log(SQRT_2PI) + Math.log(millsRatio(w));
  return { p: Math.exp(ln), log10p: ln / Math.LN10 };
}

/** The standard normal quantile: Acklam's rational approximation, then one step of Halley's method (Homework #7). */
function normalQuantile(p) {
  if (!(p > 0 && p < 1)) return p === 0 ? -Infinity : p === 1 ? Infinity : NaN;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  let x;
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p > 1 - 0.02425) {
    const q = Math.sqrt(-2 * Math.log1p(-p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else {
    const q = p - 0.5;
    const r = q * q;
    x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const e = normalCdf(x) - p;
  const u = e / phi(x);
  return x - u / (1 + (x * u) / 2);
}

/**
 * The regularized incomplete gamma functions P(a, x) and Q(a, x) = 1 -
 * P(a, x): the series for x < a + 1, Legendre's continued fraction (Lentz)
 * beyond, each where it converges fast; with ln P and ln Q, readable where
 * the numbers underflow. They give the distribution functions of the
 * Gamma, Poisson and chi-square laws.
 */
function gammaRegularized(a, x) {
  if (!(x > 0)) return { P: 0, Q: 1, lnP: -Infinity, lnQ: 0 };
  const front = -x + a * Math.log(x) - logGamma(a);
  if (x < a + 1) {
    let term = 1 / a;
    let total = term;
    for (let k = 1; k < 100000; k++) {
      term *= x / (a + k);
      total += term;
      if (term < total * 1e-17) break;
    }
    const lnP = front + Math.log(total);
    const P = Math.exp(lnP);
    return { P, Q: 1 - P, lnP, lnQ: Math.log1p(-P) };
  }
  let b = x + 1 - a;
  let c = 1 / TINY;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 100000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < TINY) d = TINY;
    c = b + an / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  const lnQ = front + Math.log(h);
  const Q = Math.exp(lnQ);
  return { P: 1 - Q, Q, lnP: Math.log1p(-Q), lnQ };
}

/** P(chi^2_df >= x), with its base-10 logarithm. */
function chiSquareTest(x, df) {
  if (Number.isNaN(x)) return { p: NaN, log10p: NaN };
  if (!(x > 0)) return { p: 1, log10p: 0 };
  const g = gammaRegularized(df / 2, x / 2);
  return { p: g.Q, log10p: g.lnQ / Math.LN10 };
}

/** The Poisson probability P(N = k) = e^(-mu) mu^k/k!, in logarithms. */
function poissonPmf(k, mu) {
  if (k < 0 || !Number.isInteger(k)) return 0;
  if (mu === 0) return k === 0 ? 1 : 0;
  return Math.exp(-mu + k * Math.log(mu) - logGamma(k + 1));
}

/** The binomial probability P(B = k) for B ~ Bin(n, p), in logarithms. */
function binomialPmf(k, n, p) {
  if (k < 0 || k > n || !Number.isInteger(k)) return 0;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  return Math.exp(logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log1p(-p));
}

// ---------------------------------------------------------------------------
// 4. Le statistiche di un campione e i test
// ---------------------------------------------------------------------------

/** Mean, variance (divided by n - 1), skewness and kurtosis of a sample; the kurtosis of a normal law is 3. */
function summary(values) {
  const n = values.length;
  let mean = 0;
  let m2 = 0;
  for (let i = 0; i < n; i++) {
    const delta = values[i] - mean;
    mean += delta / (i + 1);
    m2 += delta * (values[i] - mean);
  }
  let m3 = 0;
  let m4 = 0;
  for (let i = 0; i < n; i++) {
    const d = values[i] - mean;
    m3 += d * d * d;
    m4 += d * d * d * d;
  }
  const s2 = m2 / n;
  return { n, mean, variance: m2 / (n - 1), sd: Math.sqrt(m2 / (n - 1)), skewness: m3 / n / s2 ** 1.5, kurtosis: m4 / n / (s2 * s2) };
}

/** The quantile q of a sorted sample, interpolated between its values (the rule of NumPy and R: position q (n - 1)). */
function sampleQuantile(sorted, q) {
  const at = q * (sorted.length - 1);
  const k = Math.min(sorted.length - 2, Math.floor(at));
  return sorted[k] + (at - k) * (sorted[k + 1] - sorted[k]);
}

/** The correlation of two samples of the same size. */
function correlation(xs, ys) {
  const n = xs.length;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i] / n;
    my += ys[i] / n;
  }
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
}

/**
 * The Kolmogorov-Smirnov statistic of a sample against a continuous
 * distribution function: D = sup |F_n(x) - F(x)|, with the point where it
 * is reached and the side (the empirical function above or below).
 */
function ksStatistic(values, cdf) {
  const x = Float64Array.from(values).sort();
  const n = x.length;
  let D = 0;
  let at = n ? x[0] : 0;
  let above = true;
  for (let i = 0; i < n; i++) {
    const F = cdf(x[i]);
    const up = (i + 1) / n - F;
    const down = F - i / n;
    if (up > D) {
      D = up;
      at = x[i];
      above = true;
    }
    if (down > D) {
      D = down;
      at = x[i];
      above = false;
    }
  }
  return { D, at, above, n, sorted: x };
}

/** The product of two square matrices of order m, stored by rows. */
function matrixProduct(a, b, m) {
  const c = new Float64Array(m * m);
  for (let i = 0; i < m; i++) {
    for (let k = 0; k < m; k++) {
      const v = a[i * m + k];
      if (v === 0) continue;
      for (let j = 0; j < m; j++) c[i * m + j] += v * b[k * m + j];
    }
  }
  return c;
}

/** H^n with the scale kept apart: { Q, e } with H^n = Q 10^e, the centre of Q brought back below 10^140 at every step. */
function matrixPower(H, m, n) {
  if (n === 1) return { Q: H.slice(), e: 0 };
  const half = matrixPower(H, m, Math.floor(n / 2));
  let Q = matrixProduct(half.Q, half.Q, m);
  let e = 2 * half.e;
  if (n % 2 === 1) Q = matrixProduct(H, Q, m);
  const centre = Math.floor(m / 2);
  if (Q[centre * m + centre] > 1e140) {
    for (let i = 0; i < m * m; i++) Q[i] *= 1e-140;
    e += 140;
  }
  return { Q, e };
}

/** The largest order of the matrix of the exact method; beyond it the p-value comes from Kolmogorov's limit. */
const KS_EXACT_MAX = 201;

/**
 * Kolmogorov's distribution P(D_n < d) exactly, by the method of Durbin
 * (1973) as Marsaglia, Tsang and Wang (2003) wrote it: an element of the
 * n-th power of a matrix of order 2k - 1, k = floor(n d) + 1, with the
 * powers of ten kept apart so nothing overflows.
 */
function kolmogorovCdf(n, d) {
  if (!(d > 0)) return 0;
  if (d >= 1) return 1;
  const k = Math.floor(n * d) + 1;
  const m = 2 * k - 1;
  const h = k - n * d;
  const H = new Float64Array(m * m);
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) H[i * m + j] = i - j + 1 < 0 ? 0 : 1;
  for (let i = 0; i < m; i++) {
    H[i * m] -= h ** (i + 1);
    H[(m - 1) * m + i] -= h ** (m - i);
  }
  H[(m - 1) * m] += 2 * h - 1 > 0 ? (2 * h - 1) ** m : 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < m; j++) {
      if (i - j + 1 > 0) for (let g = 1; g <= i - j + 1; g++) H[i * m + j] /= g;
    }
  }
  const { Q, e } = matrixPower(H, m, n);
  let s = Q[(k - 1) * m + (k - 1)];
  let eQ = e;
  for (let i = 1; i <= n; i++) {
    s = (s * i) / n;
    if (s < 1e-140) {
      s *= 1e140;
      eQ -= 140;
    }
  }
  return s * 10 ** eQ;
}

/** Kolmogorov's limit P(sqrt(n) D_n > z) for n large: 2 sum (-1)^(j - 1) e^(-2 j^2 z^2), or its other series for small z. */
function kolmogorovSf(z) {
  if (!(z > 0)) return 1;
  if (z < 1.18) {
    const w = (Math.PI * Math.PI) / (8 * z * z);
    let s = 0;
    for (let j = 1; j <= 7; j++) s += Math.exp(-(2 * j - 1) * (2 * j - 1) * w);
    return 1 - (Math.sqrt(2 * Math.PI) / z) * s;
  }
  let s = 0;
  for (let j = 1; j <= 100; j++) {
    const term = Math.exp(-2 * j * j * z * z);
    s += (j % 2 ? 1 : -1) * term;
    if (term < 1e-18) break;
  }
  return 2 * s;
}

/**
 * The p-value of the KS test, P(D_n >= D) with F known: exact (Durbin,
 * Marsaglia-Tsang-Wang) while the matrix stays small, Kolmogorov's limit
 * at sqrt(n) D otherwise; far in the tail, where the number underflows, the
 * base-10 logarithm of the first term of the limit, 2 e^(-2 n D^2).
 */
function ksTest(D, n) {
  const z = Math.sqrt(n) * D;
  const tail = () => {
    const ln = Math.LN2 - 2 * z * z;
    return { p: Math.exp(ln), log10p: ln / Math.LN10, method: 'limit' };
  };
  if (2 * z * z > 60) return tail();
  const k = Math.floor(n * D) + 1;
  if (2 * k - 1 <= KS_EXACT_MAX) {
    const p = 1 - kolmogorovCdf(n, D);
    if (p > 1e-12) return { p: Math.min(1, Math.max(0, p)), log10p: Math.log10(Math.min(1, Math.max(1e-300, p))), method: 'exact' };
    return tail();
  }
  const p = kolmogorovSf(z);
  return { p, log10p: Math.log10(p), method: 'limit' };
}

/** The KS test of a sample against F: statistic and p-value together. */
function ksAgainst(values, cdf) {
  const s = ksStatistic(values, cdf);
  return { ...s, ...ksTest(s.D, s.n) };
}

/**
 * Ljung and Box's test (1978) that a sequence has no autocorrelation up to
 * lag H: Q = n (n + 2) sum_h r_h^2/(n - h), chi-square with H degrees of
 * freedom when the values are independent.
 */
function ljungBox(values, H = 10) {
  const n = values.length;
  const { mean } = summary(values);
  let c0 = 0;
  for (let i = 0; i < n; i++) c0 += (values[i] - mean) ** 2;
  const r = [];
  let Q = 0;
  for (let h = 1; h <= H; h++) {
    let c = 0;
    for (let i = h; i < n; i++) c += (values[i] - mean) * (values[i - h] - mean);
    r.push(c / c0);
    Q += (c / c0) ** 2 / (n - h);
  }
  Q *= n * (n + 2);
  return { Q, df: H, r, ...chiSquareTest(Q, H) };
}

/** The fewest values a class of a chi-square test must expect. */
const MIN_EXPECTED = 5;

/**
 * Pearson's chi-square test of fit, sum (O - E)^2/E, for classes in any
 * order: those that expect at least MIN_EXPECTED values stay as they are,
 * all the others together make one more class (or join the one that expects
 * the least, when even together they expect too few). df is the number of
 * classes less one: no parameter is estimated.
 */
function chiSquareFit(observed, expected) {
  const classes = [];
  let restO = 0;
  let restE = 0;
  expected.forEach((e, k) => {
    if (e >= MIN_EXPECTED) classes.push([observed[k], e]);
    else {
      restO += observed[k];
      restE += e;
    }
  });
  if (restE >= MIN_EXPECTED) classes.push([restO, restE]);
  else if (restE > 0 || restO > 0) {
    const least = classes.reduce((best, c) => (c[1] < best[1] ? c : best));
    least[0] += restO;
    least[1] += restE;
  }
  const X2 = classes.reduce((sum, [o, e]) => sum + (o - e) ** 2 / e, 0);
  return { X2, df: classes.length - 1, ...chiSquareTest(X2, classes.length - 1) };
}

// ---------------------------------------------------------------------------
// 5. La griglia a passi brevi: lo stesso ciclo, un altro incremento
// ---------------------------------------------------------------------------

/**
 * A process on a grid of n steps, x_(i+1) = x_i + increment(x_i): the loop
 * of Homework #9, where the increment was 1 with probability lambda dt and 0
 * otherwise, and of Homework #3, where it was +1 or -1. Every process of
 * this page is this loop with another increment.
 */
function gridPath(n, start, increment) {
  const path = new Float64Array(n + 1);
  path[0] = start;
  for (let i = 0; i < n; i++) path[i + 1] = path[i] + increment(path[i], i);
  return path;
}

/**
 * The increments, each as a function of what it depends on and of `noise`,
 * a source of random values: uniform on (0, 1) for the first two, standard
 * normal for the others. The last two are the scheme of Euler and Maruyama
 * for dS = mu S dt + sigma S dW and dX = theta (level - X) dt + sigma dW.
 */
const INCREMENTS = Object.freeze({
  poisson: ({ lambda, dt }, noise) => () => (noise() < lambda * dt ? 1 : 0),
  signs: ({ dt }, noise) => () => (noise() < 0.5 ? Math.sqrt(dt) : -Math.sqrt(dt)),
  brownian: ({ dt }, noise) => () => Math.sqrt(dt) * noise(),
  gbm: ({ mu, sigma, dt }, noise) => (s) => mu * s * dt + sigma * s * Math.sqrt(dt) * noise(),
  ou: ({ theta, level, sigma, dt }, noise) => (x) => theta * (level - x) * dt + sigma * Math.sqrt(dt) * noise(),
});

// --- 1.1 Dalla passeggiata e dal processo di Poisson al moto browniano

/** How many jumps per unit of time the two processes of 1.1 make, and the steps of the grid of the Brownian motion beside them. */
const JUMP_RATES = Object.freeze([4, 10, 25, 50, 100, 250, 500, 1000, 2500]);
const JUMP_RATE_DEFAULT = 25;
const BROWNIAN_STEPS = 2000;

/**
 * The three paths of 1.1 on [0, 1], as lists of points: the walk of
 * Homework #3 with n steps of size 1/sqrt(n); the Poisson process of
 * Homework #9 with rate n, less its mean and divided by sqrt(n); Brownian
 * motion on a fine grid, the same whatever n is. `squares` is the sum of the
 * squared jumps of each: exactly 1 for the walk, close to 1 for the others.
 */
function bridgePaths({ n = JUMP_RATE_DEFAULT, draw = 0, seed = DEFAULT_SEED } = {}) {
  const uniform = generator(seed, 'bridge', 3 * draw);
  const walk = gridPath(n, 0, INCREMENTS.signs({ dt: 1 / n }, () => uniform53(uniform)));
  const gaps = generator(seed, 'bridge', 3 * draw + 1);
  const size = 1 / Math.sqrt(n);
  const poisson = [[0, 0]];
  let count = 0;
  for (let t = -Math.log(uniform53(gaps)) / n; t < 1; t += -Math.log(uniform53(gaps)) / n) {
    poisson.push([t, (count - n * t) * size], [t, (count + 1 - n * t) * size]);
    count += 1;
  }
  poisson.push([1, (count - n) * size]);
  const normal = normalSampler(generator(seed, 'bridge', 3 * draw + 2));
  const brownian = gridPath(BROWNIAN_STEPS, 0, INCREMENTS.brownian({ dt: 1 / BROWNIAN_STEPS }, normal));
  let squares = 0;
  for (let i = 0; i < BROWNIAN_STEPS; i++) squares += (brownian[i + 1] - brownian[i]) ** 2;
  return {
    n,
    draw,
    count,
    walk: Array.from(walk, (y, i) => [i / n, y]),
    poisson,
    brownian: Array.from(brownian, (y, i) => [i / BROWNIAN_STEPS, y]),
    squares: { walk: 1, poisson: count / n, brownian: squares },
  };
}

/** sup |P(X <= x) - Phi(x)| for a law on the points x_0 < x_1 < ... given as [x, probability]: the largest gap is at one of the points, just before or at its jump. */
function latticeDistance(points) {
  let below = 0;
  let D = 0;
  for (const [x, p] of points) {
    const F = normalCdf(x);
    D = Math.max(D, Math.abs(below - F));
    below += p;
    D = Math.max(D, Math.abs(below - F));
  }
  return D;
}

/** The exact Kolmogorov distance from N(0, 1) of the walk at time 1, S_n/sqrt(n) with S_n the sum of n signs: 2 Bin(n, 1/2) - n. */
function walkDistance(n) {
  const root = Math.sqrt(n);
  const lo = Math.max(0, Math.floor(n / 2 - 5 * root));
  const points = [];
  for (let k = lo; k <= n - lo; k++) points.push([(2 * k - n) / root, binomialPmf(k, n, 0.5)]);
  return latticeDistance(points);
}

/** The same for the Poisson process at time 1, (N - lambda)/sqrt(lambda). */
function poissonDistance(lambda) {
  const root = Math.sqrt(lambda);
  const points = [];
  for (let k = Math.max(0, Math.floor(lambda - 10 * root)); k <= lambda + 12 * root + 10; k++) points.push([(k - lambda) / root, poissonPmf(k, lambda)]);
  return latticeDistance(points);
}

// ---------------------------------------------------------------------------
// 6. I due processi: le leggi esatte e il passo della simulazione
// ---------------------------------------------------------------------------

/** The growth rate of the typical path of a geometric Brownian motion, mu - sigma^2/2. */
const growthRate = ({ mu, sigma }) => mu - (sigma * sigma) / 2;

/** The standard deviation of the stationary law of Ornstein and Uhlenbeck's process, sigma/sqrt(2 theta), and the time in which half of a deviation from the level is gone. */
const stationarySd = ({ theta, sigma }) => sigma / Math.sqrt(2 * theta);
const halfLife = (theta) => Math.LN2 / theta;

/**
 * Geometric Brownian motion, dS = mu S dt + sigma S dW from S_0 = start:
 * S_t = start exp((mu - sigma^2/2) t + sigma W_t), lognormal. Every
 * function takes the time and the parameters { start, mu, sigma }.
 */
const GBM = Object.freeze({
  key: 'gbm',
  mean: (t, p) => p.start * Math.exp(p.mu * t),
  median: (t, p) => p.start * Math.exp(growthRate(p) * t),
  variance: (t, p) => p.start ** 2 * Math.exp(2 * p.mu * t) * Math.expm1(p.sigma ** 2 * t),
  quantile: (q, t, p) => p.start * Math.exp(growthRate(p) * t + p.sigma * Math.sqrt(t) * normalQuantile(q)),
  cdf: (x, t, p) => (x <= 0 ? 0 : normalCdf((Math.log(x / p.start) - growthRate(p) * t) / (p.sigma * Math.sqrt(t)))),
  pdf: (x, t, p) => (x <= 0 ? 0 : phi((Math.log(x / p.start) - growthRate(p) * t) / (p.sigma * Math.sqrt(t))) / (x * p.sigma * Math.sqrt(t))),
  // the exact step: whatever dt is, the law of the next value is the true one
  step: (p, dt) => {
    const drift = growthRate(p) * dt;
    const spread = p.sigma * Math.sqrt(dt);
    return (x, z) => x * Math.exp(drift + spread * z);
  },
  // the scale on which the increments are independent and equal in law, and the normal value behind a step
  scale: (x) => Math.log(x),
  noise: (x, y, p, dt) => (Math.log(y / x) - growthRate(p) * dt) / (p.sigma * Math.sqrt(dt)),
});

/**
 * Ornstein and Uhlenbeck's process, dX = theta (level - X) dt + sigma dW
 * from X_0 = start: X_t = level + (start - level) e^(-theta t) + sigma
 * int_0^t e^(-theta (t - s)) dW_s, normal. The parameters are { start,
 * level, theta, sigma }; on a grid it is an autoregression of order 1.
 */
const OU = Object.freeze({
  key: 'ou',
  mean: (t, p) => p.level + (p.start - p.level) * Math.exp(-p.theta * t),
  median: (t, p) => p.level + (p.start - p.level) * Math.exp(-p.theta * t),
  variance: (t, p) => (-(p.sigma ** 2) * Math.expm1(-2 * p.theta * t)) / (2 * p.theta),
  quantile: (q, t, p) => OU.mean(t, p) + Math.sqrt(OU.variance(t, p)) * normalQuantile(q),
  cdf: (x, t, p) => normalCdf((x - OU.mean(t, p)) / Math.sqrt(OU.variance(t, p))),
  pdf: (x, t, p) => phi((x - OU.mean(t, p)) / Math.sqrt(OU.variance(t, p))) / Math.sqrt(OU.variance(t, p)),
  step: (p, dt) => {
    const a = Math.exp(-p.theta * dt);
    const b = Math.sqrt(OU.variance(dt, p));
    return (x, z) => p.level + a * (x - p.level) + b * z;
  },
  scale: (x) => x,
  noise: (x, y, p, dt) => (y - p.level - Math.exp(-p.theta * dt) * (x - p.level)) / Math.sqrt(OU.variance(dt, p)),
});

const PROCESSES = Object.freeze({ gbm: GBM, ou: OU });

/**
 * R trajectories of a process on [0, T] with n exact steps, a generator of
 * slices. Every KEEP_EVERY steps the values of all of them are kept
 * (`values[k][r]` at `times[k]`), and the first SHOWN trajectories are kept
 * whole (`shown`).
 */
function* trajectorySteps({ process: key, params, R = 2000, draw = 0, T = HORIZON, n = STEPS, seed = DEFAULT_SEED, slice = 40 }) {
  const law = PROCESSES[key];
  const step = law.step(params, T / n);
  const normal = normalSampler(generator(seed, key, draw));
  const values = Array.from({ length: n / KEEP_EVERY + 1 }, () => new Float64Array(R));
  const shown = [];
  for (let r = 0; r < R; r++) {
    let x = params.start;
    const path = r < SHOWN ? new Float64Array(n + 1) : null;
    if (path) path[0] = x;
    values[0][r] = x;
    for (let i = 1; i <= n; i++) {
      x = step(x, normal());
      if (path) path[i] = x;
      if (i % KEEP_EVERY === 0) values[i / KEEP_EVERY][r] = x;
    }
    if (path) shown.push(path);
    if ((r + 1) % slice === 0 && r + 1 < R) yield { done: r + 1, total: R };
  }
  return { process: key, params, R, T, n, draw, times: values.map((_, k) => (k * KEEP_EVERY * T) / n), values, shown };
}

/** The lag, in kept times, from which the memory of 1.4 is measured: halfway. */
const MEMORY_FROM = STEPS / KEEP_EVERY / 2;

/**
 * What the trajectories say against the theory: mean and variance at every
 * kept time, the figures at the end, the Kolmogorov-Smirnov test of the end
 * values against their exact law, the normal values behind the steps of the
 * first trajectory with their test and Ljung and Box's, and the memory: the
 * correlation, over the trajectories, between the value at T/2 and the later
 * ones (of the logarithm for geometric Brownian motion).
 */
function trajectoryFacts(sim) {
  const { process: key, params, values, times, shown, T, n, R } = sim;
  const law = PROCESSES[key];
  const over = values.map((v) => summary(v));
  const end = values[values.length - 1];
  const sorted = Float64Array.from(end).sort();
  const dt = T / n;
  const noise = Float64Array.from({ length: n }, (_, i) => law.noise(shown[0][i], shown[0][i + 1], params, dt));
  const scaled = values.slice(MEMORY_FROM).map((v) => v.map(law.scale));
  return {
    process: key,
    params,
    R,
    T,
    over,
    end: {
      mean: over[over.length - 1].mean,
      variance: over[over.length - 1].variance,
      sd: over[over.length - 1].sd,
      median: sampleQuantile(sorted, 0.5),
      low: sampleQuantile(sorted, 0.05),
      high: sampleQuantile(sorted, 0.95),
      below: end.reduce((c, x) => c + (x < params.start ? 1 : 0), 0) / R,
    },
    ks: ksAgainst(end, (x) => law.cdf(x, T, params)),
    noise: { ks: ksAgainst(noise, normalCdf), box: ljungBox(noise, 10) },
    memory: { lags: times.slice(MEMORY_FROM).map((t) => t - times[MEMORY_FROM]), measured: scaled.map((v) => correlation(scaled[0], v)), exact: times.slice(MEMORY_FROM).map((t) => memoryOf(key, times[MEMORY_FROM], t, params)) },
  };
}

/**
 * The exact correlation between the values at s <= t of a process that
 * starts from a point: for Ornstein and Uhlenbeck e^(-theta (t - s))
 * sd(s)/sd(t), for the logarithm of geometric Brownian motion sqrt(s/t).
 */
function memoryOf(key, s, t, params) {
  if (key === 'gbm') return Math.sqrt(s / t);
  return Math.exp(-params.theta * (t - s)) * Math.sqrt(OU.variance(s, params) / OU.variance(t, params));
}

/** The share of trajectories of each process below its start after a time t, the exact value: for the typical path of geometric Brownian motion what matters is mu - sigma^2/2. */
const belowStart = (key, t, params) => PROCESSES[key].cdf(params.start, t, params);

/** The repetitions behind the sentence of 1.4 on the level of the test: how many, of how many trajectories, with how many steps. */
const CALIBRATION = Object.freeze({ repetitions: 200, paths: 500, steps: 20 });

/**
 * A test at the level 5% rejects a true hypothesis once in twenty: the share
 * of rejections over many repetitions says whether the simulation follows
 * the exact law, which one p-value alone cannot. The Kolmogorov-Smirnov
 * test of the end values, repeated for both processes: a generator of slices.
 */
function* calibrationSteps({ gbm, ou }, { T = HORIZON, seed = DEFAULT_SEED } = {}) {
  const { repetitions, paths, steps } = CALIBRATION;
  const out = {};
  for (const [key, params] of [['gbm', gbm], ['ou', ou]]) {
    const law = PROCESSES[key];
    const step = law.step(params, T / steps);
    let rejected = 0;
    for (let j = 0; j < repetitions; j++) {
      const normal = normalSampler(generator(seed, 'calibration', 2 * j + (key === 'ou' ? 1 : 0)));
      const end = new Float64Array(paths);
      for (let r = 0; r < paths; r++) {
        let x = params.start;
        for (let i = 0; i < steps; i++) x = step(x, normal());
        end[r] = x;
      }
      if (ksAgainst(end, (x) => law.cdf(x, T, params)).p < SIGNIFICANCE) rejected += 1;
      yield { done: j + 1, total: repetitions };
    }
    out[key] = { rejected, share: rejected / repetitions };
  }
  return out;
}

// --- Prova: lo stesso rumore, due processi

const PAIR_STEPS = 400;
const SHOCKS = Object.freeze([-60, -40, -20, 0, 20, 40, 60]);
const PAIR_DEFAULT = Object.freeze({ start: START, level: 140, mu: 0.05, sigma: 0.4, theta: 2, shock: 0, shockAt: 2, draw: 0 });

/**
 * Both processes from the same start, driven by the same normal values: the
 * diffusion of Ornstein and Uhlenbeck's process is sigma times the start, so
 * that at the beginning the two move alike. At the time shockAt both
 * receive a push of `shock`: `calm` holds the paths without it, `left` what
 * remains of it after that time, as a share: of the value for the first,
 * of the push for the second.
 */
function pairPaths({ start, level, mu, sigma, theta, shock, shockAt, draw }, { T = HORIZON, n = PAIR_STEPS, seed = DEFAULT_SEED } = {}) {
  const dt = T / n;
  const normal = normalSampler(generator(seed, 'pair', draw));
  const gbm = { start, mu, sigma };
  const ou = { start, level, theta, sigma: sigma * start };
  const stepG = GBM.step(gbm, dt);
  const stepO = OU.step(ou, dt);
  const times = Float64Array.from({ length: n + 1 }, (_, i) => i * dt);
  const noise = new Float64Array(n + 1);
  const calm = { gbm: new Float64Array(n + 1).fill(start), ou: new Float64Array(n + 1).fill(start) };
  const pushed = { gbm: new Float64Array(n + 1).fill(start), ou: new Float64Array(n + 1).fill(start) };
  const left = { gbm: new Float64Array(n + 1), ou: new Float64Array(n + 1) };
  const at = Math.min(n - 1, Math.max(1, Math.round(shockAt / dt)));
  for (let i = 1; i <= n; i++) {
    const z = normal();
    noise[i] = noise[i - 1] + Math.sqrt(dt) * z;
    calm.gbm[i] = stepG(calm.gbm[i - 1], z);
    calm.ou[i] = stepO(calm.ou[i - 1], z);
    pushed.gbm[i] = stepG(pushed.gbm[i - 1], z);
    pushed.ou[i] = stepO(pushed.ou[i - 1], z);
    if (i === at && shock !== 0) {
      // a price cannot go below zero: the push stops at 5% of the value
      pushed.gbm[i] = Math.max(0.05 * pushed.gbm[i], pushed.gbm[i] + shock);
      pushed.ou[i] += shock;
    }
    if (i >= at && shock !== 0) {
      left.gbm[i] = (pushed.gbm[i] / calm.gbm[i] - 1) / (pushed.gbm[at] / calm.gbm[at] - 1);
      left.ou[i] = (pushed.ou[i] - calm.ou[i]) / shock;
    }
  }
  return { times, noise, calm, pushed, left, at, gbm, ou };
}

// ---------------------------------------------------------------------------
// 7. Quanto e' precisa la simulazione: Eulero-Maruyama contro la soluzione esatta
// ---------------------------------------------------------------------------

/**
 * The strong error of the schemes at time T with n steps, sqrt(E (exact -
 * approximate)^2) with the same Brownian path, in closed form. For geometric
 * Brownian motion every step multiplies the value by an independent factor,
 * so the three expectations E S^2, E S S', E S'^2 are n-th powers; the
 * subtraction is done with expm1, because the three are almost equal.
 * `milstein` adds to every step the term sigma^2 S (dW^2 - dt)/2.
 */
function strongErrorGbm({ start = 1, mu, sigma, T = 1, n, milstein = false }) {
  const d = T / n;
  const v = sigma * sigma * d;
  const extra = milstein ? (v * v) / 2 : 0;
  const exact = 2 * mu * T + sigma * sigma * T;
  const mixed = mu * T + n * Math.log1p(mu * d + v + extra);
  const scheme = n * Math.log1p(2 * mu * d + mu * mu * d * d + v + extra);
  return start * Math.exp(exact / 2) * Math.sqrt(Math.max(0, Math.expm1(scheme - exact) - 2 * Math.expm1(mixed - exact)));
}

/**
 * The same for Ornstein and Uhlenbeck's process started at a distance
 * `gap` from its level: the part that is not random, gap (e^(-theta T) - (1 -
 * theta dt)^n), and the variance of an integral, step by step.
 */
function strongErrorOu({ theta, sigma, gap, T = 1, n }) {
  const d = T / n;
  const r = 1 - theta * d;
  const single = -Math.expm1(-theta * d) / theta;
  const double = -Math.expm1(-2 * theta * d) / (2 * theta);
  let total = 0;
  for (let j = 0; j < n; j++) {
    const e = Math.exp(-theta * j * d);
    const power = r ** j;
    total += e * e * double - 2 * power * e * single + power * power * d;
  }
  const bias = gap * (Math.exp(-theta * T) - r ** n);
  return Math.sqrt(bias * bias + sigma * sigma * Math.max(0, total));
}

/** The variance on which the scheme settles for Ornstein and Uhlenbeck's process, sigma^2/(2 theta - theta^2 dt): infinite from theta dt = 2 on, where the scheme is no longer stable. */
const eulerStationaryVariance = ({ theta, sigma }, dt) => (theta * dt < 2 ? (sigma * sigma) / (2 * theta - theta * theta * dt) : Infinity);

/** The numbers of steps of 1.5, powers of two up to the finest grid. */
const STRONG_STEPS = Object.freeze([4, 8, 16, 32, 64, 128, 256, 512, 1024]);
const FINEST = STRONG_STEPS[STRONG_STEPS.length - 1];
const STRONG_DEFAULT = Object.freeze({ mu: 0.1, sigma: 0.5, theta: 2 });

/**
 * A Brownian path on the finest grid of [0, T], and with it, without any
 * error, the integral that Ornstein and Uhlenbeck's process needs in every
 * step, J = int e^(-theta (h - u)) dW_u: (dW, J) is a pair of normal values
 * with known variances and covariance, drawn together.
 */
function finePath(theta, T, normal, N = FINEST) {
  const h = T / N;
  const cov = -Math.expm1(-theta * h) / theta;
  const varJ = -Math.expm1(-2 * theta * h) / (2 * theta);
  const rest = Math.sqrt(Math.max(0, varJ - (cov * cov) / h));
  const W = new Float64Array(N + 1);
  const J = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const w = Math.sqrt(h) * normal();
    W[i + 1] = W[i] + w;
    J[i] = (cov / h) * w + rest * normal();
  }
  return { W, J, h };
}

/**
 * The strong errors of 1.5 measured on R paths (a generator of slices):
 * every path is drawn once on the finest grid, the exact values at T = 1
 * come from it, and the schemes use its increments summed over longer and
 * longer steps. Geometric Brownian motion starts from 1; Ornstein and
 * Uhlenbeck's process has level 0, sigma 1 and starts from 1.
 */
function* strongSteps({ mu, sigma, theta, R = 1000, seed = DEFAULT_SEED, slice = 5 }) {
  const squares = { euler: new Float64Array(STRONG_STEPS.length), milstein: new Float64Array(STRONG_STEPS.length), ou: new Float64Array(STRONG_STEPS.length) };
  for (let r = 0; r < R; r++) {
    const { W, J, h } = finePath(theta, 1, normalSampler(generator(seed, 'strong', r)));
    const S = Math.exp(mu - (sigma * sigma) / 2 + sigma * W[FINEST]);
    let X = 1;
    const a = Math.exp(-theta * h);
    for (let i = 0; i < FINEST; i++) X = a * X + J[i];
    STRONG_STEPS.forEach((n, k) => {
      const every = FINEST / n;
      const d = 1 / n;
      let euler = 1;
      let milstein = 1;
      let x = 1;
      for (let i = 0; i < n; i++) {
        const w = W[(i + 1) * every] - W[i * every];
        euler *= 1 + mu * d + sigma * w;
        milstein *= 1 + mu * d + sigma * w + ((sigma * sigma) / 2) * (w * w - d);
        x += -theta * x * d + w;
      }
      squares.euler[k] += (S - euler) ** 2;
      squares.milstein[k] += (S - milstein) ** 2;
      squares.ou[k] += (X - x) ** 2;
    });
    if ((r + 1) % slice === 0 && r + 1 < R) yield { done: r + 1, total: R };
  }
  const rms = (list) => Array.from(list, (v) => Math.sqrt(v / R));
  return { mu, sigma, theta, R, measured: { euler: rms(squares.euler), milstein: rms(squares.milstein), ou: rms(squares.ou) } };
}

/** The exact errors of the three schemes of 1.5 for every number of steps. */
function strongCurves({ mu, sigma, theta }) {
  return {
    euler: STRONG_STEPS.map((n) => strongErrorGbm({ mu, sigma, n })),
    milstein: STRONG_STEPS.map((n) => strongErrorGbm({ mu, sigma, n, milstein: true })),
    ou: STRONG_STEPS.map((n) => strongErrorOu({ theta, sigma: 1, gap: 1, n })),
  };
}

// --- Prova: il passo di Eulero

const EULER_STEPS = Object.freeze([2, 4, 8, 16, 32, 64, 128, 256]);
const EULER_DEFAULT = Object.freeze({ process: 'ou', sigma: 0.4, theta: 3, steps: 8, draw: 0 });

/**
 * An exact path on a fine grid and the scheme of Euler and Maruyama with few
 * steps, on the same noise: geometric Brownian motion from 100 with mu =
 * 0.05, or Ornstein and Uhlenbeck's process from 180 with level 100 and
 * diffusion 100 sigma. With the exact error expected at T.
 */
function eulerPaths({ process: key, sigma, theta, steps, draw }, { T = HORIZON, seed = DEFAULT_SEED } = {}) {
  const { W, J, h } = finePath(theta, T, normalSampler(generator(seed, 'euler', draw)));
  const gbm = { start: START, mu: GBM_DEFAULT.mu, sigma };
  const ou = { start: OU_DEFAULT.start, level: OU_DEFAULT.level, theta, sigma: START * sigma };
  const exact = new Float64Array(FINEST + 1);
  exact[0] = key === 'gbm' ? gbm.start : ou.start;
  const a = Math.exp(-theta * h);
  for (let i = 1; i <= FINEST; i++) exact[i] = key === 'gbm' ? gbm.start * Math.exp(growthRate(gbm) * i * h + sigma * W[i]) : ou.level + a * (exact[i - 1] - ou.level) + ou.sigma * J[i - 1];
  const d = T / steps;
  const every = FINEST / steps;
  const scheme = gridPath(steps, exact[0], (x, i) => {
    const w = W[(i + 1) * every] - W[i * every];
    return key === 'gbm' ? gbm.mu * x * d + sigma * x * w : theta * (ou.level - x) * d + ou.sigma * w;
  });
  return {
    process: key,
    params: key === 'gbm' ? gbm : ou,
    steps,
    dt: d,
    T,
    exact: Array.from(exact, (y, i) => [i * h, y]),
    scheme: Array.from(scheme, (y, i) => [i * d, y]),
    gap: scheme[steps] - exact[FINEST],
    expected: key === 'gbm' ? strongErrorGbm({ ...gbm, T, n: steps }) : strongErrorOu({ theta, sigma: ou.sigma, gap: ou.start - ou.level, T, n: steps }),
    negative: scheme.some((x) => x < 0),
    stable: key === 'gbm' || theta * d < 2,
  };
}

// ---------------------------------------------------------------------------
// 8. GBM o OU? Stima dei parametri e test di Dickey e Fuller
// ---------------------------------------------------------------------------

/**
 * The parameters of geometric Brownian motion from the logarithms y_0, ...,
 * y_n of a path observed every dt: the increments are independent N((mu -
 * sigma^2/2) dt, sigma^2 dt). The standard error of sigma is
 * sigma/sqrt(2 n), that of the growth rate sigma/sqrt(n dt): for the first
 * the number of observations matters, for the second only how long the
 * observation lasts.
 */
function fitGbm(y, dt) {
  const n = y.length - 1;
  const steps = Float64Array.from({ length: n }, (_, i) => y[i + 1] - y[i]);
  const s = summary(steps);
  const sigma = s.sd / Math.sqrt(dt);
  const growth = s.mean / dt;
  return { n, sigma, growth, mu: growth + (sigma * sigma) / 2, seSigma: sigma / Math.sqrt(2 * n), seGrowth: sigma / Math.sqrt(n * dt), residuals: steps.map((v) => (v - s.mean) / s.sd), steps: s };
}

/** The least squares line of x_(i+1) - x_i on x_i (Homework #8): its slope gamma with the t statistic, the intercept, the residuals. */
function regressionOnPrevious(x) {
  const n = x.length - 1;
  let mx = 0;
  let md = 0;
  for (let i = 0; i < n; i++) {
    mx += x[i] / n;
    md += (x[i + 1] - x[i]) / n;
  }
  let sxx = 0;
  let sxd = 0;
  for (let i = 0; i < n; i++) {
    sxx += (x[i] - mx) ** 2;
    sxd += (x[i] - mx) * (x[i + 1] - x[i] - md);
  }
  const gamma = sxd / sxx;
  const intercept = md - gamma * mx;
  const residuals = Float64Array.from({ length: n }, (_, i) => x[i + 1] - x[i] - intercept - gamma * x[i]);
  const sse = residuals.reduce((s, e) => s + e * e, 0);
  const variance = sse / (n - 2);
  return { n, gamma, intercept, variance, t: gamma / Math.sqrt(variance / sxx), residuals };
}

/**
 * Ornstein and Uhlenbeck's process from a path observed every dt: x_(i+1) =
 * c + b x_i + e is a regression, and theta = -ln(b)/dt, level = c/(1 - b),
 * sigma^2 = s^2 2 theta/(1 - b^2). When b is not in (0, 1) the path shows no
 * return to a level and the three stay null. `corrected` is theta from b +
 * (1 + 3 b)/n, which removes the first-order bias of b (Kendall, Marriott
 * and Pope, 1954), or null when nothing is left of the return.
 */
function fitOu(x, dt) {
  const r = regressionOnPrevious(x);
  const b = 1 + r.gamma;
  const sd = Math.sqrt(r.variance);
  const out = { n: r.n, b, t: r.t, sd, residuals: r.residuals.map((e) => e / sd), theta: null, level: null, sigma: null, stationary: null, halfLife: null, corrected: null };
  if (!(b > 0 && b < 1)) return out;
  const theta = -Math.log(b) / dt;
  const unbiased = b + (1 + 3 * b) / r.n;
  return { ...out, theta, level: r.intercept / (1 - b), sigma: sd * Math.sqrt((2 * theta) / (1 - b * b)), stationary: sd / Math.sqrt(1 - b * b), halfLife: halfLife(theta), corrected: unbiased < 1 ? -Math.log(unbiased) / dt : null };
}

/**
 * Dickey and Fuller's statistic (1979), with a constant: the t of the slope
 * of x_(i+1) - x_i on x_i. Null hypothesis: the slope is zero, the path is a
 * random walk (the logarithm of a geometric Brownian motion); against it, a
 * return to a level. Under the null hypothesis t does not follow Student's
 * law: its 5% point is near -2.86 and not -1.65.
 */
const dickeyFuller = (x) => regressionOnPrevious(x).t;

/** The critical values of the test for n increments, from the response surfaces of MacKinnon (2010), with a constant. */
const DF_SURFACES = Object.freeze({ 0.01: [-3.43035, -6.5393, -16.786, -79.433], 0.05: [-2.86154, -2.8903, -4.234, -40.04], 0.1: [-2.56677, -1.5384, -2.809, 0] });
function dfCritical(alpha, n) {
  const c = DF_SURFACES[alpha];
  if (!c) fail(`no critical value for ${alpha}`);
  return c[0] + c[1] / n + c[2] / n ** 2 + c[3] / n ** 3;
}

/**
 * The law of the statistic under the null hypothesis, by simulation: R
 * random walks of n normal steps, one pass each, sorted. A generator of
 * slices; `j` picks another stream for every n.
 */
function* dfNullSteps({ n, R = 10000, j = 0, seed = DEFAULT_SEED, slice = 50 }) {
  const normal = normalSampler(generator(seed, 'null', j));
  const out = new Float64Array(R);
  for (let r = 0; r < R; r++) {
    let x = 0;
    let sx = 0;
    let sxx = 0;
    let sd = 0;
    let sdd = 0;
    let sxd = 0;
    for (let i = 0; i < n; i++) {
      const d = normal();
      sx += x;
      sxx += x * x;
      sd += d;
      sdd += d * d;
      sxd += x * d;
      x += d;
    }
    const Sxx = sxx - (sx * sx) / n;
    const Sxd = sxd - (sx * sd) / n;
    const gamma = Sxd / Sxx;
    out[r] = gamma / Math.sqrt((sdd - (sd * sd) / n - gamma * Sxd) / (n - 2) / Sxx);
    if ((r + 1) % slice === 0 && r + 1 < R) yield { done: r + 1, total: R };
  }
  return { n, R, sorted: out.sort() };
}

/** How many values of a sorted sample are at most t. */
function countAtMost(sorted, t) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The p-value of the statistic t against the simulated law: (1 + #{t_b <= t})/(R + 1). */
const dfPValue = (t, nullLaw) => (1 + countAtMost(nullLaw.sorted, t)) / (nullLaw.R + 1);

// --- Prova: indovinate il processo

const QUIZ_STEPS = 250;
/** The three difficulties: how many times the observation is longer than 1/theta, the memory of Ornstein and Uhlenbeck's process. */
const QUIZ_LEVELS = Object.freeze({ easy: 60, medium: 20, hard: 6 });
const QUIZ_DEFAULT = Object.freeze({ level: 'easy', round: 0, guesses: Object.freeze({}), played: 0, hits: 0, testHits: 0 });

/**
 * The path of a round: the logarithm of a geometric Brownian motion (a
 * random walk with a small random drift) or Ornstein and Uhlenbeck's
 * process from its stationary law, with probability 1/2 each, both with
 * sigma = 1 on [0, 1] and drawn from 0. `test` is what Dickey and Fuller's
 * test says at 5%.
 */
function quizPath({ level, round }, seed = DEFAULT_SEED) {
  const levels = Object.keys(QUIZ_LEVELS);
  const next = generator(seed, 'quiz', round * levels.length + levels.indexOf(level));
  const truth = uniform53(next) < 0.5 ? 'gbm' : 'ou';
  const normal = normalSampler(next);
  const n = QUIZ_STEPS;
  const theta = QUIZ_LEVELS[level];
  const first = normal();
  let path;
  if (truth === 'gbm') path = gridPath(n, 0, () => (0.5 * first) / n + normal() / Math.sqrt(n));
  else {
    const p = { start: stationarySd({ theta, sigma: 1 }) * first, level: 0, theta, sigma: 1 };
    const step = OU.step(p, 1 / n);
    path = gridPath(n, p.start, (x) => step(x, normal()) - x).map((x) => x - p.start);
  }
  const t = dickeyFuller(path);
  return { level, round, truth, theta: truth === 'ou' ? theta : null, drift: truth === 'gbm' ? 0.5 * first : null, path, t, critical: dfCritical(SIGNIFICANCE, n), test: t < dfCritical(SIGNIFICANCE, n) ? 'ou' : 'gbm', fit: fitOu(path, 1 / n) };
}

/** The answer given to the path on screen, or null: every difficulty has its own path, and its own answer, in each round. */
const quizAnswer = (params) => params.guesses[params.level] || null;
/** The parameters of the quiz after a guess, with the score of the reader and of the test, and those of the next round. A path is answered once. */
function quizGuess(params, guess) {
  if (quizAnswer(params)) return params;
  const q = quizPath(params);
  return { ...params, guesses: { ...params.guesses, [params.level]: guess }, played: params.played + 1, hits: params.hits + (guess === q.truth ? 1 : 0), testHits: params.testHits + (q.test === q.truth ? 1 : 0) };
}
const quizNext = (params) => ({ ...params, guesses: {}, round: params.round + 1 });

// --- La potenza del test

/** The lengths of the observation, in units of 1/theta, and the numbers of points of the power study of 1.6. */
const POWER_LENGTHS = Object.freeze([1, 2, 4, 8, 16, 32, 64]);
const POWER_POINTS = Object.freeze([50, 250]);

/**
 * How often the test recognizes Ornstein and Uhlenbeck's process observed for
 * a time of `length`/theta at n points, over R paths from the stationary
 * law: a generator of slices.
 */
function* powerSteps({ R = 1000, seed = DEFAULT_SEED, slice = 20 } = {}) {
  const rates = [];
  let j = 0;
  for (const n of POWER_POINTS) {
    const critical = dfCritical(SIGNIFICANCE, n);
    const row = [];
    for (const length of POWER_LENGTHS) {
      const normal = normalSampler(generator(seed, 'power', j));
      j += 1;
      const p = { start: 0, level: 0, theta: 1, sigma: Math.SQRT2 };
      const step = OU.step(p, length / n);
      let found = 0;
      for (let r = 0; r < R; r++) {
        const path = gridPath(n, normal(), (x) => step(x, normal()) - x);
        if (dickeyFuller(path) < critical) found += 1;
        if ((r + 1) % slice === 0) yield { done: r + 1, total: R };
      }
      row.push(found / R);
    }
    rates.push(row);
  }
  return { R, lengths: POWER_LENGTHS, points: POWER_POINTS, rates };
}

// ---------------------------------------------------------------------------
// 9. Le due serie vere
// ---------------------------------------------------------------------------

const SERIES = Object.freeze({ scans: SCANS, ether: ETHER });
const SERIES_KEYS = Object.freeze(['scans', 'ether']);
const SERIES_DAYS = SCANS.length;

/** The date of the day i of the series, YYYY-MM-DD. */
function seriesDate(i) {
  return new Date(Date.parse(`${SERIES_START}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10);
}

/** How a list of standardized residuals differs from a normal sample: kurtosis, how many beyond 4, the Kolmogorov-Smirnov distance, Ljung and Box on the residuals and on their squares. */
function residualFacts(residuals) {
  const s = summary(residuals);
  return {
    values: residuals,
    kurtosis: s.kurtosis,
    beyond: residuals.reduce((c, e) => c + (Math.abs(e) > 4 ? 1 : 0), 0),
    expectedBeyond: residuals.length * normalTwoSided(4).p,
    box: ljungBox(residuals, 10),
    squares: ljungBox(residuals.map((e) => (e - s.mean) ** 2), 10),
  };
}

/**
 * One of the two series under both models, on the logarithms, with the day
 * as the unit of time: the estimates, the statistic of Dickey and Fuller,
 * the residuals of the two models, and how many days stay in the 95% band
 * that each model draws (around its line from the first day for geometric
 * Brownian motion, around the level for Ornstein and Uhlenbeck's process).
 */
function seriesFacts(key) {
  const values = SERIES[key];
  const y = Float64Array.from(values, Math.log);
  const gbm = fitGbm(y, 1);
  const ou = fitOu(y, 1);
  const z = normalQuantile(0.975);
  let insideGbm = 0;
  let insideOu = 0;
  y.forEach((v, i) => {
    if (i === 0 || Math.abs(v - y[0] - gbm.growth * i) <= z * gbm.sigma * Math.sqrt(i)) insideGbm += 1;
    if (Math.abs(v - ou.level) <= z * ou.stationary) insideOu += 1;
  });
  return { key, values, y, days: y.length, gbm, ou, t: ou.t, critical: dfCritical(SIGNIFICANCE, gbm.n), residuals: { gbm: residualFacts(gbm.residuals), ou: residualFacts(ou.residuals) }, inside: { gbm: insideGbm / y.length, ou: insideOu / y.length } };
}

// ---------------------------------------------------------------------------
// 10. Dalla multinomiale alla Poisson
// ---------------------------------------------------------------------------

/** The numbers of trials of section 2, and the expected counts the page opens with. */
const TRIALS = Object.freeze([10, 15, 20, 30, 50, 100, 200, 500, 1000, 10000, 100000, 1000000]);
const LIMIT_DEFAULT = Object.freeze({ lambda: Object.freeze([2, 1]), n: 10 });
/** The largest expected count of each type, and the side of the square of counts that the map of section 2 shows. */
const LAMBDA_MAX = 5;
const MAP_SIDE = 11;

const total = (list) => list.reduce((a, b) => a + b, 0);

/**
 * ln of the ratio between the multinomial probability of some counts with
 * total s and the product of the Poisson probabilities of the same counts:
 * sum_(i<s) ln(1 - i/n) + (n - s) ln(1 - L/n) + L, with L the sum of the
 * lambdas. It depends on the counts only through s, and tends to 0: this is
 * the whole proof of 2.1.
 */
function logRatio(s, n, L) {
  if (s > n) return -Infinity;
  let falling = 0;
  for (let i = 1; i < s; i++) falling += Math.log1p(-i / n);
  if (n === s) return falling + L;
  return falling + (n - s) * Math.log1p(-L / n) + L;
}

/** The probability of the counts x when every count i is Poisson(lambda_i), independent of the others. */
const poissonProduct = (x, lambda) => x.reduce((p, k, i) => p * poissonPmf(k, lambda[i]), 1);

/** The multinomial probability of the counts x of the rare types in n trials, each falling in type i with probability lambda_i/n and in none with the rest. */
const multinomialPmf = (x, n, lambda) => poissonProduct(x, lambda) * Math.exp(logRatio(total(x), n, total(lambda)));

/**
 * The total variation distance between the joint law of the multinomial
 * counts and that of independent Poisson counts. Given their total, the
 * counts are split among the types in the same way under both laws (2.3), so
 * the distance is the one between Bin(n, L/n) and Poisson(L), the laws of the
 * total: sum_s |Bin(s) - Poisson(s)|/2.
 */
function totalVariation(n, L) {
  const last = Math.ceil(L + 14 * Math.sqrt(L) + 40);
  let sum = 0;
  let poisson = 0;
  for (let s = 0; s <= Math.min(n, last); s++) {
    const q = poissonPmf(s, L);
    poisson += q;
    sum += q * Math.abs(Math.expm1(logRatio(s, n, L)));
  }
  return (sum + Math.max(0, 1 - poisson)) / 2;
}

/** n times the distance, in the limit: E|(N - L)^2 - N|/4 with N ~ Poisson(L). */
function firstOrder(L) {
  let sum = 0;
  for (let s = 0; s <= L + 14 * Math.sqrt(L) + 40; s++) sum += poissonPmf(s, L) * Math.abs((s - L) ** 2 - s);
  return sum / 4;
}

/** The bounds of Le Cam (1960), L^2/n, and of Barbour and Hall (1984), (1 - e^(-L)) L/n, on the distance. */
const leCamBound = (n, L) => (L * L) / n;
const barbourHallBound = (n, L) => (-Math.expm1(-L) * L) / n;

/** The correlation of two multinomial counts with probabilities lambda_i/n: -sqrt(p_1 p_2/((1 - p_1)(1 - p_2))). */
const countCorrelation = (n, [a, b]) => -Math.sqrt((a * b) / ((n - a) * (n - b)));

/**
 * The counts of the rare types in n trials, exactly: the trials that fall in
 * none of them are skipped with a geometric jump, and each of the others
 * picks its type with probabilities lambda_i/L. It takes as many draws as
 * there are rare trials, whatever n is.
 */
function rareCounts(n, lambda, next) {
  const L = total(lambda);
  const counts = new Array(lambda.length).fill(0);
  const miss = Math.log1p(-L / n);
  for (let trial = 0; ; ) {
    trial += 1 + Math.floor(Math.log(uniform53(next)) / miss);
    if (trial > n) return counts;
    let u = uniform53(next) * L;
    let type = 0;
    while (type < lambda.length - 1 && u >= lambda[type]) {
      u -= lambda[type];
      type += 1;
    }
    counts[type] += 1;
  }
}

/** The simulation of 2.4: the numbers of trials, the vectors of a sample, the samples for every number of trials, the side of the table of counts. */
const SAMPLE_TRIALS = Object.freeze([10, 30, 100, 1000, 100000]);
const VECTORS = 2500;
const SAMPLES = 200;
const SAMPLE_SIDE = 40;

/**
 * For every n of SAMPLE_TRIALS, `samples` samples of R pairs of counts each:
 * how many of them the chi-square test tells apart, at the level
 * SIGNIFICANCE, from two independent Poisson counts; the correlation over
 * all the pairs and the exact one; the exact distance. One sample alone
 * could be lucky or unlucky: the share of rejections is not. A generator of
 * slices.
 */
function* limitSampleSteps({ lambda, R = VECTORS, samples = SAMPLES, seed = DEFAULT_SEED, slice = 500 }) {
  const expected = [];
  for (let x = 0; x < SAMPLE_SIDE; x++) for (let y = 0; y < SAMPLE_SIDE; y++) expected.push(R * poissonProduct([x, y], lambda));
  const rows = [];
  for (let k = 0; k < SAMPLE_TRIALS.length; k++) {
    const n = SAMPLE_TRIALS[k];
    const next = generator(seed, 'limit', k);
    const xs = new Float64Array(R * samples);
    const ys = new Float64Array(R * samples);
    let rejected = 0;
    for (let j = 0; j < samples; j++) {
      const observed = new Float64Array(SAMPLE_SIDE * SAMPLE_SIDE);
      for (let r = 0; r < R; r++) {
        const [x, y] = rareCounts(n, lambda, next);
        xs[j * R + r] = x;
        ys[j * R + r] = y;
        observed[Math.min(SAMPLE_SIDE - 1, x) * SAMPLE_SIDE + Math.min(SAMPLE_SIDE - 1, y)] += 1;
        if ((r + 1) % slice === 0) yield { done: (k * samples + j) * R + r + 1, total: SAMPLE_TRIALS.length * samples * R };
      }
      if (chiSquareFit(observed, expected).p < SIGNIFICANCE) rejected += 1;
    }
    rows.push({ n, distance: totalVariation(n, total(lambda)), correlation: correlation(xs, ys), exactCorrelation: countCorrelation(n, lambda), rejected: rejected / samples });
  }
  return { lambda, R, samples, rows };
}

/** The two sides of 2.5: the probability of the counts x of independent Poisson variables given their total, and the multinomial one with probabilities lambda_i/L. */
const poissonGivenTotal = (x, lambda) => poissonProduct(x, lambda) / poissonPmf(total(x), total(lambda));
function multinomialSplit(x, lambda) {
  const L = total(lambda);
  return Math.exp(logGamma(total(x) + 1) + x.reduce((s, k, i) => s + k * Math.log(lambda[i] / L) - logGamma(k + 1), 0));
}

// ---------------------------------------------------------------------------
// 11. Markov, Chebyshev e le disuguaglianze piu' strette
// ---------------------------------------------------------------------------

/** The bounds. Markov: P(X >= a) <= E X/a for X >= 0; the others bound deviations of k standard deviations. */
const markovBound = (mean, a) => Math.min(1, mean / a);
const chebyshevBound = (k) => Math.min(1, 1 / (k * k));
/** Cantelli (1928), one side only: P(X - mean >= k sd) <= 1/(1 + k^2). */
const cantelliBound = (k) => 1 / (1 + k * k);
/** Vysochanskij and Petunin (1980), for a density with one peak: 4/(9 k^2) from k = sqrt(8/3) on, 4/(3 k^2) - 1/3 before. */
const unimodalBound = (k) => Math.min(1, k >= Math.sqrt(8 / 3) ? 4 / (9 * k * k) : 4 / (3 * k * k) - 1 / 3);
/** Chernoff's bound for a normal law, one side: e^(-k^2/2). */
const chernoffNormal = (k) => Math.exp((-k * k) / 2);

// --- Le leggi discrete con le masse da trascinare

/** The points of the discrete laws of 3.3, and the masses the box opens with. */
const ATOMS = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const MASS_PRESETS = Object.freeze({
  decreasing: Object.freeze({ weights: Object.freeze([0.12, 0.2, 0.22, 0.17, 0.11, 0.07, 0.04, 0.03, 0.02, 0.01, 0.01]), a: 6, eps: 3 }),
  flat: Object.freeze({ weights: Object.freeze(ATOMS.map(() => 0.1)), a: 8, eps: 4 }),
  // all the mass on 0 and on a = 8: Markov's inequality becomes an equality
  markov: Object.freeze({ weights: Object.freeze([0.75, 0, 0, 0, 0, 0, 0, 0, 0.25, 0, 0]), a: 8, eps: 4 }),
  // 5 and 5 +- 4 with masses 3/4, 1/8, 1/8: the sd is 2, and P(|X - 5| >= 4) = 1/4 = 1/2^2
  chebyshev: Object.freeze({ weights: Object.freeze([0, 0.125, 0, 0, 0, 0.75, 0, 0, 0, 0.125, 0]), a: 9, eps: 4 }),
});
const MASS_DEFAULT = Object.freeze({ inequality: 'markov', ...MASS_PRESETS.decreasing });

/** A discrete law from any weights on points: the masses sum to 1; with the mean, the variance and its root. */
function discreteLaw(weights, points = ATOMS) {
  const w = total(weights);
  if (!(w > 0)) return null;
  const p = weights.map((v) => v / w);
  const mean = p.reduce((s, v, i) => s + v * points[i], 0);
  const variance = p.reduce((s, v, i) => s + v * (points[i] - mean) ** 2, 0);
  return { points, p, mean, variance, sd: Math.sqrt(variance) };
}

/** P(X >= a) and P(|X - mean| >= eps) for a discrete law; a point is on the threshold also when it misses it by the rounding. */
const REACH = 1e-9;
const massAbove = (law, a) => law.p.reduce((s, v, i) => s + (law.points[i] >= a - REACH ? v : 0), 0);
const massBeyond = (law, eps) => law.p.reduce((s, v, i) => s + (Math.abs(law.points[i] - law.mean) >= eps - REACH ? v : 0), 0);

/**
 * The survival function t -> P(Y >= t) of a discrete variable Y >= 0 as a
 * staircase of points from t = 0: the area under it is E Y, and the rectangle
 * of base a and height P(Y >= a) lies under it (3.1).
 */
function survivalSteps(points, p, end) {
  const order = points.map((y, i) => [y, p[i]]).filter(([, v]) => v > 0).sort((u, v) => u[0] - v[0]);
  const out = [[0, 1]];
  let left = 1;
  for (const [y, v] of order) {
    out.push([y, left]);
    left = Math.max(0, left - v);
    out.push([y, left]);
  }
  out.push([Math.max(end, out[out.length - 1][0]), 0]);
  return out;
}

/** Everything the box of 3.3 shows: the law, the threshold of the inequality chosen, the exact probability and the bound, and the variable whose survival function is drawn (X for Markov, (X - mean)^2 for Chebyshev). */
function massFacts({ inequality, weights, a, eps }) {
  const law = discreteLaw(weights);
  if (!law) return null;
  if (inequality === 'markov') return { inequality, law, threshold: a, level: a, exact: massAbove(law, a), bound: a > 0 ? law.mean / a : Infinity, area: law.mean, steps: survivalSteps(law.points, law.p, 10.5) };
  const squares = law.points.map((x) => (x - law.mean) ** 2);
  return { inequality, law, threshold: eps, level: eps * eps, exact: massBeyond(law, eps), bound: eps > 0 ? law.variance / (eps * eps) : Infinity, area: law.variance, steps: survivalSteps(squares, law.p, 0) };
}

// --- Le leggi continue

const PARETO_SHAPE = 3;
const PARETO_SCALE = 2 / 3;
const LOGNORMAL_SD = 0.8;
const NORMAL_SD = 0.4;

/**
 * Five continuous laws with mean 1: density, P(X >= x), variance, and the
 * right end of the chart. Uniform on (0, 2), exponential, lognormal, Pareto
 * (shape 3, from 2/3), normal; the normal one also takes negative values,
 * and Markov's inequality does not apply to it.
 */
const DENSITIES = Object.freeze({
  uniform: Object.freeze({ variance: 1 / 3, nonnegative: true, end: 3, pdf: (x) => (x >= 0 && x <= 2 ? 0.5 : 0), sf: (x) => Math.min(1, Math.max(0, 1 - x / 2)) }),
  exponential: Object.freeze({ variance: 1, nonnegative: true, end: 5, pdf: (x) => (x >= 0 ? Math.exp(-x) : 0), sf: (x) => (x <= 0 ? 1 : Math.exp(-x)) }),
  lognormal: Object.freeze({
    variance: Math.expm1(LOGNORMAL_SD ** 2),
    nonnegative: true,
    end: 5,
    pdf: (x) => (x <= 0 ? 0 : phi((Math.log(x) + LOGNORMAL_SD ** 2 / 2) / LOGNORMAL_SD) / (x * LOGNORMAL_SD)),
    sf: (x) => (x <= 0 ? 1 : normalSf((Math.log(x) + LOGNORMAL_SD ** 2 / 2) / LOGNORMAL_SD)),
  }),
  pareto: Object.freeze({ variance: 1 / 3, nonnegative: true, end: 5, pdf: (x) => (x < PARETO_SCALE ? 0 : (PARETO_SHAPE * PARETO_SCALE ** PARETO_SHAPE) / x ** (PARETO_SHAPE + 1)), sf: (x) => (x <= PARETO_SCALE ? 1 : (PARETO_SCALE / x) ** PARETO_SHAPE) }),
  normal: Object.freeze({ variance: NORMAL_SD ** 2, nonnegative: false, end: 3, pdf: (x) => phi((x - 1) / NORMAL_SD) / NORMAL_SD, sf: (x) => normalSf((x - 1) / NORMAL_SD) }),
});
const DENSITY_KEYS = Object.freeze(Object.keys(DENSITIES));
/** The mean of the five laws. */
const DENSITY_MEAN = 1;
const DENSITY_DEFAULT = Object.freeze({ law: 'exponential', inequality: 'markov', a: 2.5, k: 2 });

/** P(|X - mean| >= eps) for one of the five laws. */
const densityBeyond = (law, eps) => (eps <= 0 ? 1 : law.sf(DENSITY_MEAN + eps) + (1 - law.sf(DENSITY_MEAN - eps)));

/** What 3.4 shows for a law and a threshold: a for Markov, k standard deviations for Chebyshev; with the survival function to draw, of X or of (X - mean)^2. */
function densityFacts({ law: key, inequality, a, k }) {
  const law = DENSITIES[key];
  const sd = Math.sqrt(law.variance);
  const kind = law.nonnegative ? inequality : 'chebyshev';
  if (kind === 'markov') return { law, key, inequality: kind, sd, threshold: a, level: a, exact: law.sf(a), bound: DENSITY_MEAN / a, area: DENSITY_MEAN, end: law.end, survival: law.sf };
  const eps = k * sd;
  return { law, key, inequality: kind, sd, threshold: eps, k, level: eps * eps, exact: densityBeyond(law, eps), bound: 1 / (k * k), area: law.variance, end: Math.max(law.variance * 6, 1.3 * eps * eps), survival: (t) => densityBeyond(law, Math.sqrt(Math.max(0, t))) };
}

// --- La soglia di un allarme

const ALPHAS = Object.freeze([0.1, 0.05, 0.02, 0.01]);
const ALARM_DEFAULT = Object.freeze({ alpha: 0.05, training: 'first' });
const RULES = Object.freeze(['markov', 'chebyshev', 'cantelli', 'unimodal', 'normal', 'lognormal', 'quantile']);

/**
 * The alarm thresholds that promise at most a share alpha of false alarms,
 * from the mean m and the standard deviation s of some values: Markov m/alpha,
 * Chebyshev m + s/sqrt(alpha), Cantelli m + s sqrt(1/alpha - 1),
 * Vysochanskij and Petunin m + 2 s/(3 sqrt(alpha)); then those that trust a
 * model, normal on the values or on their logarithms, and the sample
 * quantile. s divides by n, so that on the same values the first three
 * promises hold exactly, whatever the values are.
 */
function alarmThresholds(values, alpha) {
  const n = values.length;
  const moments = (list) => {
    const s = summary(list);
    return { m: s.mean, s: Math.sqrt((s.variance * (n - 1)) / n) };
  };
  const v = moments(values);
  const l = moments(values.map(Math.log));
  const z = normalQuantile(1 - alpha);
  return {
    mean: v.m,
    sd: v.s,
    markov: v.m / alpha,
    chebyshev: v.m + v.s / Math.sqrt(alpha),
    cantelli: v.m + v.s * Math.sqrt(1 / alpha - 1),
    unimodal: v.m + (2 * v.s) / (3 * Math.sqrt(alpha)),
    normal: v.m + z * v.s,
    lognormal: Math.exp(l.m + z * l.s),
    quantile: sampleQuantile(Float64Array.from(values).sort(), 1 - alpha),
  };
}

/** The days of section 3.6: the thresholds learnt on the first year or on all the days, and for every rule the alarms on the days it was learnt from and on the others. */
function alarmFacts({ alpha, training }) {
  const half = training === 'first' ? SERIES_DAYS / 2 : SERIES_DAYS;
  const learnt = SCANS.slice(0, half);
  const later = SCANS.slice(half);
  const thresholds = alarmThresholds(learnt, alpha);
  const above = (list, t) => list.reduce((c, x) => c + (x >= t ? 1 : 0), 0);
  return {
    alpha,
    training,
    days: learnt.length,
    laterDays: later.length,
    mean: thresholds.mean,
    sd: thresholds.sd,
    rows: RULES.map((rule) => ({ rule, threshold: thresholds[rule], learnt: above(learnt, thresholds[rule]), later: above(later, thresholds[rule]) })),
  };
}

// ---------------------------------------------------------------------------
// 12. I grafici: righe, istogrammi, il piano (curve, celle, poligoni, punti);
//    la vista ingrandita, l'etichetta sotto il puntatore, le maniglie
// ---------------------------------------------------------------------------

const DEFAULT_PALETTE = {
  background: '#ffffff',
  text: '#444444',
  grid: '#eeeeee',
  bars: '#5c6bc0',
  reference: '#d52349',
  highlight: '#d52349',
  // the first seven as in the other homework; the others for the stacked bars of the flags (up to 11 levels)
  series: ['#5c6bc0', '#d52349', '#2e7d6b', '#f0a500', '#8e24aa', '#00838f', '#777777', '#8d6e63', '#9e9d24', '#ef6c00', '#1e88e5', '#ad1457'],
};

/** A short number for an axis: 0, 0.05, 1.5, 200, 10000, and 1e-4, 2.5e6 when it is long (shared/axes.js). */
const axisLabel = sharedAxisLabel;

/** About `count` round values covering [lo, hi], for the ticks of an axis (shared/axes.js). */
const niceTicks = sharedNiceTicks;

const LINE_ASPECT = 0.56;
const LINE_MARGIN = { left: 44, right: 12, top: 10, bottom: 24 };
const HIST_ASPECT = 0.56;
const HIST_MARGIN = { left: 44, right: 12, top: 10, bottom: 24 };

/** Where the plot of drawLineChart lies on a canvas of this width, and the pixel of every x value; xMin and xMax, when given (a zoomed view), replace the first and last x. */
function lineLayout(data, width) {
  const height = Math.round(width * LINE_ASPECT);
  const margin = LINE_MARGIN;
  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;
  const x0 = data.xMin ?? data.x[0];
  const x1 = data.xMax ?? data.x[data.x.length - 1];
  const scale = (v) => (data.logX ? (Math.log(v) - Math.log(x0)) / (Math.log(x1) - Math.log(x0)) : (v - x0) / (x1 - x0));
  const px = (v) => margin.left + w * scale(v);
  return { margin, w, h, height, px, xs: data.x.map(px) };
}

/**
 * Line chart: one line per series over the same x values, on linear or
 * logarithmic axes, each with an optional shaded band (a confidence
 * interval), dashed or dotted (a bound, a theoretical line), with or without
 * dots; null values are skipped. The colours are palette.series in order, or
 * the one of `colorIndex`; `width` and `alpha` make a line thinner and
 * lighter (the trajectories behind their law); xFormat and yFormat write the
 * ticks (dates). The legend is written in the page, under the figure, where
 * it can be read and translated.
 */
function drawLineChart(canvas, { x, series, logX = false, logY = false, xMin = null, xMax = null, yMin = 0, yMax = 1, yTicks = [], xTicks = [], xFormat = null, yFormat = null, hidden = [], zoomed = false, decimal = '.', width: knownWidth = 0 }, palette = DEFAULT_PALETTE) {
  const pal = { ...DEFAULT_PALETTE, ...palette };
  const { ctx, width, height } = setupCanvas(canvas, LINE_ASPECT, knownWidth);
  const { margin, w, h, px } = lineLayout({ x, logX, xMin, xMax }, width);
  const ty = (v) => (logY ? Math.log10(v) : v);
  const lo = ty(yMin);
  const hi = ty(yMax);
  // values beyond the axis stay on its edge; in a zoomed view they go on and the plot clips them
  const reach = zoomed ? hi - lo : 0;
  const py = (v) => {
    const t = logY && !(v > 0) ? lo - reach : ty(v);
    return margin.top + h * (1 - (Math.min(hi + reach, Math.max(lo - reach, t)) - lo) / (hi - lo));
  };
  const shown = (v) => v !== null && v !== undefined && !Number.isNaN(v) && (!logY || v > 0);
  const label = yFormat || ((v) => axisLabel(v, decimal));
  ctx.fillStyle = pal.background;
  ctx.fillRect(0, 0, width, height);
  ctx.font = '11px sans-serif';
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'right';
  for (const v of yTicks) {
    ctx.beginPath();
    ctx.moveTo(margin.left, py(v));
    ctx.lineTo(margin.left + w, py(v));
    ctx.stroke();
    ctx.fillText(label(v), margin.left - 4, py(v) + 4);
  }
  ctx.textAlign = 'center';
  for (const v of xTicks) {
    ctx.beginPath();
    ctx.moveTo(px(v), margin.top);
    ctx.lineTo(px(v), margin.top + h);
    ctx.stroke();
    xTickLabel(ctx, xFormat ? xFormat(v) : axisLabel(v, decimal), px(v), margin.top + h + 15, width);
  }
  ctx.strokeRect(margin.left, margin.top, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(margin.left, margin.top, w, h);
  ctx.clip();
  series.forEach((s, i) => {
    if (hidden.includes(`series:${i}`)) return;
    const color = pal.series[(s.colorIndex ?? i) % pal.series.length];
    const points = x.map((v, j) => [px(v), s.values[j]]).filter(([, v]) => shown(v));
    if (s.band) {
      const band = x.map((v, j) => [px(v), s.band[j]]).filter(([, b]) => b && !Number.isNaN(b[0]) && !Number.isNaN(b[1]));
      if (band.length > 1) {
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = color;
        ctx.beginPath();
        band.forEach(([X, b], j) => (j ? ctx.lineTo(X, py(b[1])) : ctx.moveTo(X, py(b[1]))));
        for (let j = band.length - 1; j >= 0; j--) ctx.lineTo(band[j][0], py(band[j][1][0]));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    if (!s.dotsOnly) {
      ctx.strokeStyle = color;
      ctx.lineWidth = s.width ?? (s.dashed || s.dotted ? 1.5 : 2);
      ctx.globalAlpha = s.alpha ?? 1;
      ctx.setLineDash(s.dashed ? [5, 4] : s.dotted ? [2, 3] : []);
      ctx.beginPath();
      points.forEach(([X, v], j) => (j ? ctx.lineTo(X, py(v)) : ctx.moveTo(X, py(v))));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    if (s.dots ?? (s.dotsOnly || (!s.dashed && !s.dotted))) {
      ctx.fillStyle = color;
      for (const [X, v] of points) {
        ctx.beginPath();
        ctx.arc(X, py(v), 2.6, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  });
  ctx.restore();
}

/** The top of the y axis of drawHistogram: yMax, or 8% above the tallest bar or point of the curves. */
function histTop({ bars, curve = null, fisher = null, dots = [], curves = [], yMax = null }) {
  if (yMax !== null && yMax !== undefined) return yMax;
  let top = 1e-12;
  for (const b of bars) top = Math.max(top, b.value);
  for (const c of [curve, fisher, ...dots.map((d) => d.points), ...curves.map((d) => d.points)]) if (c) for (const [, v] of c) top = Math.max(top, v);
  return top * 1.08;
}

/** Where the plot of drawHistogram lies on a canvas of this width. */
function histLayout(data, width) {
  const height = Math.round(width * HIST_ASPECT);
  const margin = HIST_MARGIN;
  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;
  const px = (v) => margin.left + (w * (v - data.x0)) / (data.x1 - data.x0);
  return { margin, w, h, height, px };
}

/**
 * Histogram on a continuous axis: the bars [{ from, to, value, color? }] (the
 * simulation, as densities or frequencies), the exact density (`curve`,
 * points [x, y]), a second law (`fisher`, dashed), more curves (`curves`,
 * [{ points, color, dashed, part }]), dots (`dots`, [{ points, color,
 * part, radius }]: the probabilities of a discrete law) and a vertical line
 * at `marker`. `hidden` lists the parts the legend hides ('bars', 'curve',
 * 'fisher', 'marker' and the parts of curves and dots), which still count
 * for the axis.
 */
function drawHistogram(canvas, { x0, x1, bars, curve = null, fisher = null, curves = [], dots = [], marker = null, yMin = 0, yMax = null, yTicks = null, xTicks = [], hidden = [], decimal = '.', width: knownWidth = 0 }, palette = DEFAULT_PALETTE) {
  const pal = { ...DEFAULT_PALETTE, ...palette };
  const { ctx, width, height } = setupCanvas(canvas, HIST_ASPECT, knownWidth);
  const { margin, w, h, px } = histLayout({ x0, x1 }, width);
  const top = histTop({ bars, curve, fisher, dots, curves, yMax });
  const py = (v) => margin.top + h * (1 - Math.min(1, Math.max(0, (v - yMin) / (top - yMin))));
  ctx.fillStyle = pal.background;
  ctx.fillRect(0, 0, width, height);
  ctx.font = '11px sans-serif';
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'center';
  for (const v of xTicks) {
    ctx.beginPath();
    ctx.moveTo(px(v), margin.top);
    ctx.lineTo(px(v), margin.top + h);
    ctx.stroke();
    xTickLabel(ctx, axisLabel(v, decimal), px(v), margin.top + h + 15, width);
  }
  ctx.textAlign = 'right';
  for (const v of yTicks || niceTicks(0, top / 1.08, 3)) {
    ctx.beginPath();
    ctx.moveTo(margin.left, py(v));
    ctx.lineTo(margin.left + w, py(v));
    ctx.stroke();
    ctx.fillText(axisLabel(v, decimal), margin.left - 4, py(v) + 4);
  }
  ctx.strokeRect(margin.left, margin.top, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(margin.left, margin.top, w, h);
  ctx.clip();
  ctx.globalAlpha = 0.85;
  for (const b of hidden.includes('bars') ? [] : bars) {
    ctx.fillStyle = colorOf(pal, b.color ?? 0);
    const left = px(b.from);
    const right = px(b.to);
    const gap = right - left > 4 ? 0.6 : 0;
    ctx.fillRect(left + gap, py(b.value), Math.max(0.8, right - left - 2 * gap), margin.top + h - py(b.value));
  }
  ctx.globalAlpha = 1;
  const line = (points, color, dashed) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(dashed ? [6, 4] : []);
    ctx.beginPath();
    points.forEach(([X, v], i) => (i ? ctx.lineTo(px(X), py(v)) : ctx.moveTo(px(X), py(v))));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  if (curve && curve.length > 1 && !hidden.includes('curve')) line(curve, pal.series[2], false);
  if (fisher && fisher.length > 1 && !hidden.includes('fisher')) line(fisher, pal.series[3], true);
  for (const c of curves) if (c.points.length > 1 && !hidden.includes(c.part)) line(c.points, colorOf(pal, c.color ?? 3), !!c.dashed);
  for (const d of dots) {
    if (hidden.includes(d.part)) continue;
    ctx.fillStyle = colorOf(pal, d.color ?? 2);
    for (const [X, v] of d.points) {
      ctx.beginPath();
      ctx.arc(px(X), py(v), d.radius ?? 3.2, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  if (marker !== null && !hidden.includes('marker')) {
    ctx.strokeStyle = pal.reference;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(px(marker), margin.top);
    ctx.lineTo(px(marker), margin.top + h);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// --- Il piano ------------------------------------------------------------------

/** A plane with continuous axes, drawn in layers (shared/plane.js, where its data are described), in the colours of this homework. */
function drawPlane(canvas, data, palette = DEFAULT_PALETTE) {
  PLANE.draw(canvas, data, { ...DEFAULT_PALETTE, ...palette });
}


// --- Le funzioni comuni dei grafici: altezza, vista, che cosa c'e' sotto il puntatore

/** The family of every drawing function (chartkit/kitFamilies.js): what the parts of its charts are called, and where its curves are. */
const chartFamilies = new Map([[drawLineChart, 'lines'], [drawHistogram, 'histogram'], [drawPlane, 'plane']]);

/** The height of the canvas of a chart at this width. */
function chartHeight(draw, data, width) {
  if (draw === drawLineChart) return lineLayout(data, width).height;
  if (draw === drawPlane) return PLANE.height(data, width);
  return histLayout(data, width).height;
}

/**
 * The ticks of an axis shown from lo to hi: round values on a linear axis,
 * powers of ten on a logarithmic one (1, 2 and 5 times them when the view
 * holds fewer than two powers).
 */
function axisTicks(lo, hi, log = false) {
  if (!log) return niceTicks(lo, hi, 5);
  const inside = (v) => v >= lo * (1 - 1e-9) && v <= hi * (1 + 1e-9);
  const first = Math.floor(Math.log10(lo));
  const last = Math.ceil(Math.log10(hi));
  const powers = [];
  for (let k = first; k <= last; k++) if (inside(10 ** k)) powers.push(10 ** k);
  if (powers.length >= 2) return powers;
  const steps = [];
  for (let k = first; k <= last; k++) for (const f of [1, 2, 5]) if (inside(f * 10 ** k)) steps.push(Number((f * 10 ** k).toPrecision(12)));
  return steps.length >= 2 ? steps : niceTicks(lo, hi, 4);
}

/**
 * Where the plot of a chart lies on a canvas of this width, and the values
 * it shows, for the charts that can be zoomed: { plot: { x, y, w, h } in
 * CSS pixels, x: { min, max, log }, y: { min, max, log }, zoom }. The
 * interactive charts (chartkit) convert the pointer into values with it.
 */
function chartFrame(draw, data, width) {
  if (draw === drawLineChart) {
    const L = lineLayout(data, width);
    return {
      plot: { x: L.margin.left, y: L.margin.top, w: L.w, h: L.h },
      x: { min: data.xMin ?? data.x[0], max: data.xMax ?? data.x[data.x.length - 1], log: !!data.logX },
      y: { min: data.yMin ?? 0, max: data.yMax ?? 1, log: !!data.logY },
      zoom: 'xy',
    };
  }
  if (draw === drawHistogram) {
    const L = histLayout(data, width);
    return { plot: { x: L.margin.left, y: L.margin.top, w: L.w, h: L.h }, x: { min: data.x0, max: data.x1, log: false }, y: { min: data.yMin || 0, max: histTop(data), log: false }, zoom: 'xy' };
  }
  if (draw === drawPlane) return PLANE.frame(data, width);
  return null;
}

/**
 * The same data drawn in another view, { x: [lo, hi] or null, y: [lo, hi]
 * or null } in the units of the axes: the range and the ticks of every
 * axis given, the rest unchanged.
 */
function withView(draw, data, view) {
  if (!view || (!view.x && !view.y)) return data;
  if (draw === drawLineChart) {
    const out = { ...data, zoomed: true };
    if (view.x) Object.assign(out, { xMin: view.x[0], xMax: view.x[1], xTicks: axisTicks(view.x[0], view.x[1], data.logX) });
    if (view.y) Object.assign(out, { yMin: view.y[0], yMax: view.y[1], yTicks: axisTicks(view.y[0], view.y[1], data.logY) });
    return out;
  }
  if (draw === drawHistogram) {
    const out = { ...data };
    if (view.x) Object.assign(out, { x0: view.x[0], x1: view.x[1], xTicks: axisTicks(view.x[0], view.x[1]) });
    if (view.y) Object.assign(out, { yMin: view.y[0], yMax: view.y[1], yTicks: axisTicks(view.y[0], view.y[1]) });
    return out;
  }
  if (draw === drawPlane) return PLANE.view(data, view);
  return data;
}

/**
 * What lies under the point (x, y) of a chart drawn at this width, in CSS
 * pixels from its top left corner; null outside the plot or on a hidden
 * part. For lines, the index of the nearest x; for histograms, the bar; for
 * a plane, the nearest point, or the cell. `rect` is the rectangle to
 * outline, `data` the chart as it is drawn now: while an animation runs the
 * label reads the numbers of its step.
 */
function chartHitTest(draw, data, width, x, y) {
  const off = data.hidden || [];
  if (draw === drawLineChart) {
    const { margin, h, w, xs } = lineLayout(data, width);
    if (x < margin.left - 6 || x > margin.left + w + 6 || y < margin.top || y > margin.top + h) return null;
    let index = -1;
    xs.forEach((X, i) => {
      if (X < margin.left - 1 || X > margin.left + w + 1) return;
      if (index < 0 || Math.abs(X - x) < Math.abs(xs[index] - x)) index = i;
    });
    if (index < 0) return null;
    return { kind: 'point', index, data, rect: { x: xs[index] - 3, y: margin.top, width: 6, height: h } };
  }
  if (draw === drawPlane) return PLANE.hit(data, width, x, y);
  const { margin, w, h, px } = histLayout(data, width);
  if (x < margin.left || x > margin.left + w || y < margin.top || y > margin.top + h) return null;
  if (off.includes('bars')) return null;
  const index = data.bars.findIndex((b) => x >= px(b.from) && x < px(b.to));
  if (index < 0) return null;
  const b = data.bars[index];
  return { kind: 'bar', index, data, rect: { x: px(b.from), y: margin.top, width: Math.max(2, px(b.to) - px(b.from)), height: h } };
}

/**
 * The reverse of chartHitTest: what the pointer would hit on the point or
 * the bar `index`; null for any other chart or index. A row of a table uses
 * it to outline its part. For a plane the index is the one of the first
 * layer of points.
 */
function chartHitAt(draw, data, width, index) {
  if (draw === drawLineChart) {
    const { margin, w, h, xs } = lineLayout(data, width);
    if (!(index >= 0 && index < xs.length) || xs[index] < margin.left - 1 || xs[index] > margin.left + w + 1) return null;
    return { kind: 'point', index, rect: { x: xs[index] - 3, y: margin.top, width: 6, height: h } };
  }
  if (draw === drawPlane) return PLANE.at(data, width, index);
  if (draw === drawHistogram) {
    if (!(index >= 0 && index < data.bars.length)) return null;
    const { margin, h, px } = histLayout(data, width);
    const b = data.bars[index];
    return { kind: 'bar', index, rect: { x: px(b.from), y: margin.top, width: Math.max(2, px(b.to) - px(b.from)), height: h } };
  }
  return null;
}

/** The outline and the label of what is under the pointer, on any canvas of this homework (shared/canvas.js). */
const attachPointerLabel = pointerLabel;

/** Points of a function on [x0, x1] for drawPlane's curves: 160 steps (shared/plane.js). */
const curvePoints = sharedCurvePoints;


/** How close (in pixels) a pointer must be to take a handle: a little more than a point, for the fingers. */
const HANDLE_REACH = 14;

/**
 * Handles to drag on a plane, each with its own rule: the masses of a
 * discrete law and the threshold of an inequality (3.3), the expected counts
 * of two types of events (2.3). Options:
 *   handles   [{ id, x, y, part }]: the starting places; `part` is the item
 *             of the legend that hides the handle (hidden, it cannot be taken)
 *   scene(state, width): the data of drawPlane at this width, without the
 *             view; the scene draws the handles itself (markers, the tips of
 *             arrows). state = { at: { id: [x, y] }, params, selected, dragging }
 *   constrain(id, x, y, state, magnet): the allowed place for a place
 *             asked by the pointer or by the keys (a grid, a sphere, a
 *             magnet), or null to stay; `magnet` is how far, in the units
 *             of the axes, a special place pulls the handle: 7 pixels for
 *             the pointer, half a step for the keys, 0 from outside
 *   settle(at, id, before): the places of all the handles once the handle
 *             id has moved, when one moves the others (the masses of a law
 *             always sum to 1); by default the others stay
 *   step      the move of an arrow key in the units of the axes, a number
 *   describe(id, state): what the live region and the label under the
 *             pointer say of a handle
 *   tip(hit, state): the label of a point or marker of the scene that is
 *             not a handle, or null
 *   jump      a press away from the handles brings the chosen one there
 *   params    what else the scene depends on (p, eps, ...): setParams
 *             changes it and applies the rules to every handle again
 *   onChange(state) after every move; palette, decimal, hidden and
 *   requestDraw as in attachPointsEditor.
 * From the keyboard the arrows move the chosen handle, Page Up and Page
 * Down choose another. Returns the controls, also a source of the chart
 * kit (draw, frame, height, locate).
 */
function attachHandlesEditor(canvas, options) {
  const ids = options.handles.map((h) => h.id);
  const parts = Object.fromEntries(options.handles.map((h) => [h.id, h.part || null]));
  let at = Object.fromEntries(options.handles.map((h) => [h.id, [h.x, h.y]]));
  let params = options.params || {};
  let palette = { ...DEFAULT_PALETTE, ...(options.palette || {}) };
  let decimal = options.decimal || '.';
  let hidden = options.hidden || [];
  let describe = options.describe || ((id) => id);
  let tip = options.tip || null;
  const scene = options.scene;
  const constrain = options.constrain || ((id, x, y) => [x, y]);
  const settle = options.settle || ((places) => places);
  const step = options.step || 0.1;
  const jump = !!options.jump;
  const onChange = options.onChange || (() => {});
  let selected = 0;
  let dragging = null;
  let focused = false;
  let shown = null;
  let width = 0;
  const state = () => ({ at, params, selected: ids[selected], dragging, decimal });

  const live = typeof document !== 'undefined' ? document.createElement('p') : null;
  if (live) {
    live.setAttribute('aria-live', 'polite');
    Object.assign(live.style, { position: 'absolute', width: '1px', height: '1px', margin: '-1px', padding: '0', border: '0', overflow: 'hidden', clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap' });
  }
  const announce = () => {
    if (!live) return;
    if (!live.isConnected && canvas.parentElement) canvas.parentElement.append(live);
    live.textContent = describe(ids[selected], state());
  };

  const widthOf = (known) => known || width || canvas.clientWidth || 480;
  // `off`: parts left out besides those the legend hides, when the kit draws one part apart from the others
  const planeData = (view, known, off = []) => withView(drawPlane, { ...scene(state(), widthOf(known)), hidden: off.length ? [...hidden, ...off] : hidden, decimal }, view);
  const geometry = (view = shown, known = width) => {
    const w = widthOf(known);
    const data = planeData(view, w);
    const L = PLANE.layout(data, w);
    return {
      data,
      L,
      valueX: (X) => data.x0 + ((X - L.margin.left) / L.w) * (data.x1 - data.x0),
      valueY: (Y) => data.y0 + (1 - (Y - L.margin.top) / L.h) * (data.y1 - data.y0),
      pixel: (data.x1 - data.x0) / L.w,
    };
  };
  const paint = (target, view, known, pal = palette, off = [], bare = false) => {
    shown = view;
    if (known) width = known;
    const G = geometry(view, known);
    drawPlane(target, { ...(off.length ? planeData(view, widthOf(known), off) : G.data), ...(bare ? { xName: null, yName: null } : {}), width: known || 0 }, pal);
    const id = ids[selected];
    if (focused && visibleHandle(id) && !off.includes(parts[id])) {
      const ctx = target.getContext('2d');
      ctx.save();
      ctx.beginPath();
      ctx.arc(G.L.px(at[id][0]), G.L.py(at[id][1]), 10, 0, 2 * Math.PI);
      ctx.strokeStyle = palette.highlight;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  };
  const requestDraw = options.requestDraw || (() => paint(canvas, null, canvas.clientWidth || 640));
  const render = () => requestDraw();
  const changed = () => {
    render();
    onChange(state());
  };
  function visibleHandle(id) {
    return !parts[id] || !hidden.includes(parts[id]);
  }
  const nearest = (x, y) => {
    const { L } = geometry();
    let best = -1;
    let distance = HANDLE_REACH ** 2;
    ids.forEach((id, i) => {
      if (!visibleHandle(id)) return;
      const d = (L.px(at[id][0]) - x) ** 2 + (L.py(at[id][1]) - y) ** 2;
      if (d <= distance) {
        distance = d;
        best = i;
      }
    });
    return best;
  };
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const inside = (x, y) => {
    const { L } = geometry();
    return x >= L.margin.left && x <= L.margin.left + L.w && y >= L.margin.top && y <= L.margin.top + L.h;
  };
  // a handle at the place (vx, vy) asked for, if its rule allows a place different from the one it has
  const place = (i, vx, vy, magnet) => {
    const id = ids[i];
    const next = constrain(id, vx, vy, state(), magnet);
    if (!next || (next[0] === at[id][0] && next[1] === at[id][1])) return false;
    at = settle({ ...at, [id]: next }, id, at);
    return true;
  };
  const moveTo = (i, x, y) => {
    const G = geometry();
    return place(i, G.valueX(x), G.valueY(y), 7 * G.pixel);
  };
  const fingers = new Set();
  const onDown = (e) => {
    if (e.pointerType === 'touch') fingers.add(e.pointerId);
    if (fingers.size > 1) {
      if (dragging !== null) {
        dragging = null;
        render();
      }
      return;
    }
    const [x, y] = point(e);
    let i = nearest(x, y);
    if (i < 0) {
      if (!jump || !inside(x, y) || !visibleHandle(ids[selected])) return;
      i = selected;
      dragging = ids[i];
      if (moveTo(i, x, y)) changed();
      else render();
    } else {
      selected = i;
      dragging = ids[i];
      render();
    }
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    if (e.pointerType !== 'touch') e.preventDefault();
  };
  const onMove = (e) => {
    const [x, y] = point(e);
    if (dragging === null) {
      canvas.style.cursor = nearest(x, y) >= 0 ? 'grab' : jump && inside(x, y) ? 'crosshair' : 'default';
      return;
    }
    canvas.style.cursor = 'grabbing';
    if (moveTo(ids.indexOf(dragging), x, y)) changed();
  };
  const onUp = (e) => {
    if (e && e.pointerType === 'touch') fingers.delete(e.pointerId);
    if (dragging === null) return;
    dragging = null;
    render();
  };
  const onKey = (e) => {
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (move) {
      const id = ids[selected];
      if (place(selected, at[id][0] + move[0], at[id][1] + move[1], step / 2)) changed();
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      if (ids.length < 2) return;
      selected = (selected + (e.key === 'PageDown' ? 1 : ids.length - 1)) % ids.length;
      render();
    } else return;
    e.preventDefault();
    announce();
  };
  const onFocus = () => {
    focused = true;
    render();
    announce();
  };
  const onBlur = () => {
    focused = false;
    render();
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('focus', onFocus);
  canvas.addEventListener('blur', onBlur);

  const controls = {
    state,
    /** New places from outside (a reset): every handle goes through its rule. */
    setAt(next) {
      let moved = false;
      for (const id of ids) {
        if (!next[id]) continue;
        const p = constrain(id, next[id][0], next[id][1], state(), 0);
        if (p && (p[0] !== at[id][0] || p[1] !== at[id][1])) {
          at = { ...at, [id]: p };
          moved = true;
        }
      }
      if (moved) changed();
      else render();
    },
    /** The places of all the handles at once, as they are (from a model that holds a valid set): no rule, no onChange. */
    restore(next) {
      at = { ...at, ...next };
      render();
    },
    /** What else the scene depends on: the rules are applied again (another inequality, another place for its threshold). */
    setParams(next) {
      params = next;
      let moved = false;
      for (const id of ids) {
        const p = constrain(id, at[id][0], at[id][1], state(), 0);
        if (p && (p[0] !== at[id][0] || p[1] !== at[id][1])) {
          at = { ...at, [id]: p };
          moved = true;
        }
      }
      if (moved) onChange(state());
      render();
    },
    setPalette(next) {
      palette = { ...DEFAULT_PALETTE, ...next };
      render();
    },
    setDecimal(d) {
      decimal = d;
      render();
    },
    setHidden(next) {
      hidden = next;
      render();
    },
    setDescribe(next) {
      describe = next;
    },
    setTip(next) {
      tip = next;
    },
    redraw: () => render(),
    // a source of the kit (chartkit/kitSource.js)
    kind: 'plane',
    data: () => planeData(null, width),
    draw: (target, view, known, pal, off, bare) => paint(target, view, known, pal && { ...DEFAULT_PALETTE, ...pal }, off, bare),
    frame: (view, known) => chartFrame(drawPlane, planeData(view, known), known),
    height: (known) => PLANE.layout(planeData(null, known), known).height,
    locate(x, y, view, known) {
      const data = planeData(view, known);
      const L = PLANE.layout(data, known);
      for (const id of ids) {
        if (!visibleHandle(id)) continue;
        const X = L.px(at[id][0]);
        const Y = L.py(at[id][1]);
        if ((X - x) ** 2 + (Y - y) ** 2 <= HANDLE_REACH ** 2) return { rect: { x: X - 8, y: Y - 8, width: 16, height: 16 }, text: describe(id, state()) };
      }
      if (!tip) return null;
      const hit = PLANE.nearest(data, known, x, y, 9);
      const cell = hit ? null : PLANE.cellAt(data, known, x, y);
      if (cell) {
        const said = tip({ kind: 'cell', index: cell.index }, state());
        return said ? { rect: cell.rect, text: said } : null;
      }
      const text = hit && tip(hit, state());
      return text ? { rect: { x: hit.X - 6, y: hit.Y - 6, width: 12, height: 12 }, text } : null;
    },
    destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('keydown', onKey);
      canvas.removeEventListener('focus', onFocus);
      canvas.removeEventListener('blur', onBlur);
      if (live) live.remove();
    },
  };
  render();
  return controls;
}

// ---------------------------------------------------------------------------
// 13. Le verifiche
// ---------------------------------------------------------------------------

/*
 * Independent references: the two generators against their C code; the
 * simulations against a port of the same algorithms to Python; the moments,
 * the errors and the distances against mpmath at 40 digits, from other
 * formulas than the ones used here (integrals done numerically, the joint
 * law of the counts summed cell by cell); the estimates and the tests
 * against NumPy and SciPy 1.17.1; the p-values of Kolmogorov and Smirnov
 * against Steck's determinant (1971) with 600 digits, because SciPy stops at
 * six; the discrete laws against exact fractions.
 */
const first = (next, count) => Array.from({ length: count }, () => next()).join(' ');
const once = (make) => {
  let value;
  return () => (value === undefined ? (value = make()) : value);
};
const gbm500 = once(() => trajectoryFacts(runAll(trajectorySteps({ process: 'gbm', params: GBM_DEFAULT, R: 500 }))));
const ou500 = once(() => trajectoryFacts(runAll(trajectorySteps({ process: 'ou', params: OU_DEFAULT, R: 500 }))));
const pushedPair = once(() => pairPaths({ ...PAIR_DEFAULT, shock: 40 }));
const errors20 = once(() => runAll(strongSteps({ ...STRONG_DEFAULT, R: 20 })).measured);
const scansFacts = once(() => seriesFacts('scans'));
const etherFacts = once(() => seriesFacts('ether'));
const openingMasses = once(() => discreteLaw(MASS_PRESETS.decreasing.weights));
const alarms = once(() => alarmFacts(ALARM_DEFAULT));
const ruleOf = (rule) => alarms().rows.find((r) => r.rule === rule).threshold;
const rareSums = () => {
  const next = generator(DEFAULT_SEED, 'limit', 2);
  let x = 0;
  let y = 0;
  let xy = 0;
  for (let r = 0; r < VECTORS; r++) {
    const [a, b] = rareCounts(100, [2, 1], next);
    x += a;
    y += b;
    xy += a * b;
  }
  return `${x} ${y} ${xy}`;
};

const CHECK_VECTORS = Object.freeze([
  { group: 'generator', name: 'xoshiro128** from (1, 2, 3, 4) (the C code of Blackman and Vigna)', expected: '11520 0 5927040 70819200 2031721883 1637235492', compute: () => first(xoshiro128ss(1, 2, 3, 4), 6) },
  { group: 'generator', name: 'SplitMix64 from 0 (the C code of Vigna)', expected: '16294208416658607535 7960286522194355700 487617019471545679', compute: () => first(splitMix64(0), 3) },
  { group: 'generator', name: 'The main stream, seed 2026 (Python)', expected: '1441997221 504457382 1212262897 368519188', compute: () => first(generator(2026, 'main', 0), 4) },
  { group: 'generator', name: 'Box-Muller: the first two normal values, seed 2026 (Python)', expected: '-0.2973509092608619 1.447208380667575', compute: () => first(normalSampler(generator(2026, 'main', 0)), 2) },

  { group: 'processes', name: '1.1 The walk with 100 steps against N(0, 1): the exact distance (mpmath)', expected: 0.039794618693589384, compute: () => walkDistance(100) },
  { group: 'processes', name: '1.1 The Poisson process with 100 expected events against N(0, 1): the exact distance (mpmath)', expected: 0.02656219852999847, compute: () => poissonDistance(100) },
  { group: 'processes', name: '1.1 The sum of the squared steps of the Brownian path (Python)', expected: 1.0119037007900291, compute: () => bridgePaths({}).squares.brownian },
  { group: 'processes', name: '1.1 The events of the Poisson path with rate 25 (Python)', expected: '29', compute: () => String(bridgePaths({}).count) },
  { group: 'processes', name: '1.2 GBM: the mean at time 4 (mpmath)', expected: 122.14027581601698, compute: () => GBM.mean(4, GBM_DEFAULT) },
  { group: 'processes', name: '1.2 GBM: the median at time 4 (mpmath)', expected: 88.69204367171575, compute: () => GBM.quantile(0.5, 4, GBM_DEFAULT) },
  { group: 'processes', name: '1.2 GBM: the standard deviation at time 4 (mpmath)', expected: 115.64567941390155, compute: () => Math.sqrt(GBM.variance(4, GBM_DEFAULT)) },
  { group: 'processes', name: '1.2 GBM: the probability of ending below the start (mpmath)', expected: 0.5596176923702425, compute: () => belowStart('gbm', 4, GBM_DEFAULT) },
  { group: 'processes', name: '1.2 GBM: the end of the first trajectory (Python)', expected: 74.28025906566272, compute: () => runAll(trajectorySteps({ process: 'gbm', params: GBM_DEFAULT, R: 1 })).shown[0][STEPS] },
  { group: 'processes', name: '1.2 GBM: the mean of 500 end values (Python)', expected: 120.47030262673347, compute: () => gbm500().end.mean },
  { group: 'processes', name: "1.2 GBM: the p-value of the Kolmogorov-Smirnov test on 500 end values (Steck's determinant, 600 digits)", expected: 0.3047506600398356, compute: () => gbm500().ks.p },
  { group: 'processes', name: '1.3 OU: the mean at time 1/2 (mpmath)', expected: 129.4303552937154, compute: () => OU.mean(0.5, OU_DEFAULT) },
  { group: 'processes', name: '1.3 OU: the standard deviation at time 1/2 (mpmath, the integral done numerically)', expected: 18.597469900643876, compute: () => Math.sqrt(OU.variance(0.5, OU_DEFAULT)) },
  { group: 'processes', name: '1.3 OU: the variance of 500 end values (Python)', expected: 428.6108026629762, compute: () => ou500().end.variance },
  { group: 'processes', name: "1.3 OU: the p-value of the Kolmogorov-Smirnov test on 500 end values (Steck's determinant, 600 digits)", expected: 0.605727832224839, compute: () => ou500().ks.p },
  { group: 'processes', name: '1.4 OU: the correlation between times 2 and 2.5 (mpmath, the integral done numerically)', expected: 0.36782608082749624, compute: () => memoryOf('ou', 2, 2.5, OU_DEFAULT) },
  { group: 'processes', name: '1.4 The same noise, with a push of 40 at time 2: the end of GBM (Python)', expected: 36.86575932980531, compute: () => pushedPair().pushed.gbm[PAIR_STEPS] },
  { group: 'processes', name: '1.4 The same noise, with a push of 40 at time 2: the end of OU (Python)', expected: 97.81999626935021, compute: () => pushedPair().pushed.ou[PAIR_STEPS] },

  { group: 'error', name: '1.5 Euler-Maruyama on GBM with 16 steps: the exact error (mpmath)', expected: 0.055213395551973916, compute: () => strongErrorGbm({ ...STRONG_DEFAULT, n: 16 }) },
  { group: 'error', name: '1.5 Milstein on GBM with 1,024 steps: the exact error (mpmath)', expected: 9.474488840195792e-5, compute: () => strongErrorGbm({ ...STRONG_DEFAULT, n: 1024, milstein: true }) },
  { group: 'error', name: '1.5 Euler-Maruyama on OU with 16 steps: the exact error (mpmath, the integrals done numerically)', expected: 0.03358075888858969, compute: () => strongErrorOu({ theta: 2, sigma: 1, gap: 1, n: 16 }) },
  { group: 'error', name: '1.5 The same error of Euler-Maruyama on GBM, measured on 20 paths (Python)', expected: 0.0315957908548481, compute: () => errors20().euler[2] },
  { group: 'error', name: '1.5 The same error of Milstein on GBM, measured on 20 paths (Python)', expected: 0.005682885254032822, compute: () => errors20().milstein[2] },
  { group: 'error', name: '1.5 The same error of Euler-Maruyama on OU, measured on 20 paths (Python)', expected: 0.027223041478415352, compute: () => errors20().ou[2] },

  { group: 'estimates', name: '1.6 The first simulated statistic of Dickey and Fuller, 250 steps (NumPy)', expected: -1.5534811032477995, compute: () => dickeyFuller(gridPath(250, 0, (() => {
    const normal = normalSampler(generator(DEFAULT_SEED, 'null', 0));
    return () => normal();
  })())) },
  { group: 'estimates', name: '1.6 The first path to guess: which process it is (Python)', expected: 'ou', compute: () => quizPath(QUIZ_DEFAULT).truth },
  { group: 'estimates', name: '1.6 The first path to guess: the statistic of Dickey and Fuller (NumPy)', expected: -5.587588923105352, compute: () => quizPath(QUIZ_DEFAULT).t },
  { group: 'estimates', name: '1.7 The scans, 730 days: their sum (the files of DShield)', expected: '11202942', compute: () => String(SCANS.reduce((a, b) => a + b, 0)) },
  { group: 'estimates', name: '1.7 The price of Ethereum, 730 days: the sum (the file of Coin Metrics)', expected: '1947185.75', compute: () => (ETHER.reduce((a, b) => a + Math.round(100 * b), 0) / 100).toFixed(2) },
  { group: 'estimates', name: '1.7 The scans: the statistic of Dickey and Fuller (NumPy)', expected: -11.263735368341278, compute: () => scansFacts().t },
  { group: 'estimates', name: '1.7 The scans: the half-life, in days (NumPy)', expected: 1.9641511335316393, compute: () => scansFacts().ou.halfLife },
  { group: 'estimates', name: '1.7 The scans: the level (NumPy)', expected: 13662.13061430021, compute: () => Math.exp(scansFacts().ou.level) },
  { group: 'estimates', name: '1.7 The scans: the kurtosis of the daily changes of the logarithm (SciPy)', expected: 26.45482897252905, compute: () => scansFacts().residuals.gbm.kurtosis },
  { group: 'estimates', name: '1.7 The scans: the p-value of Ljung and Box on the same changes (SciPy)', expected: 9.376915833500336e-17, compute: () => scansFacts().residuals.gbm.box.p },
  { group: 'estimates', name: '1.7 Ethereum: the statistic of Dickey and Fuller (NumPy)', expected: -1.3805827527618124, compute: () => etherFacts().t },
  { group: 'estimates', name: '1.7 Ethereum: the daily volatility (NumPy)', expected: 0.03595348424628132, compute: () => etherFacts().gbm.sigma },
  { group: 'estimates', name: '1.7 Ethereum: the p-value of Ljung and Box on the log-returns (SciPy)', expected: 0.8927470416039263, compute: () => etherFacts().residuals.gbm.box.p },

  { group: 'limit', name: '2.1 The multinomial probability of (3, 2) with n = 10 and expected counts (2, 1) (exact fractions)', expected: 0.033882912, compute: () => multinomialPmf([3, 2], 10, [2, 1]) },
  { group: 'limit', name: '2.3 The distance for n = 10 and expected counts (2, 1), cell by cell (mpmath)', expected: 0.08640888220275922, compute: () => totalVariation(10, 3) },
  { group: 'limit', name: '2.3 The distance for n = 1,000 and expected counts (2, 1), cell by cell (mpmath)', expected: 0.0007515439417281065, compute: () => totalVariation(1000, 3) },
  { group: 'limit', name: '2.3 The distance for n = 30 and expected counts (5, 5), cell by cell (mpmath)', expected: 0.0992024130599902, compute: () => totalVariation(30, 10) },
  { group: 'limit', name: '2.3 n times the distance in the limit, for L = 3 (mpmath)', expected: 0.7505400556455489, compute: () => firstOrder(3) },
  { group: 'limit', name: '2.4 2,500 pairs of counts in 100 trials: the sums of x, y and x y (Python)', expected: '5110 2574 5222', compute: rareSums },
  { group: 'limit', name: '2.5 Three independent Poisson counts given their total, 9: the probability of (3, 2, 4) (exact fractions)', expected: 0.00799333749768639, compute: () => poissonGivenTotal([3, 2, 4], [2, 1, 0.5]) },

  { group: 'inequalities', name: '3.3 The opening masses: the mean (exact fractions)', expected: 2.74, compute: () => openingMasses().mean },
  { group: 'inequalities', name: '3.3 The opening masses: the variance (exact fractions)', expected: 4.6124, compute: () => openingMasses().variance },
  { group: 'inequalities', name: '3.3 The opening masses: P(X >= 6) (exact fractions)', expected: 0.11, compute: () => massAbove(openingMasses(), 6) },
  { group: 'inequalities', name: '3.4 Lognormal: P(|X - 1| >= 2 sd) (mpmath)', expected: 0.04198068050211609, compute: () => densityFacts({ law: 'lognormal', inequality: 'chebyshev', k: 2 }).exact },
  { group: 'inequalities', name: '3.4 Pareto: P(X >= 2.5) (mpmath)', expected: 0.018962962962962963, compute: () => densityFacts({ law: 'pareto', inequality: 'markov', a: 2.5 }).exact },
  { group: 'inequalities', name: '3.6 The scans, first year, 5%: the threshold of Cantelli (NumPy)', expected: 100560.38020431713, compute: () => ruleOf('cantelli') },
  { group: 'inequalities', name: '3.6 The scans, first year, 5%: the threshold of the lognormal model (NumPy)', expected: 24257.796459430472, compute: () => ruleOf('lognormal') },
  { group: 'inequalities', name: '3.6 The scans, first year, 5%: the sample quantile (NumPy)', expected: 21277.40000000001, compute: () => ruleOf('quantile') },
  { group: 'inequalities', name: '3.6 The alarms of the second year for the seven thresholds (NumPy)', expected: '0 0 0 0 3 52 76', compute: () => alarms().rows.map((r) => r.later).join(' ') },

  { group: 'laws', name: 'P(Z <= 1.96) for the standard normal law (mpmath)', expected: 0.9750021048517795, compute: () => normalCdf(1.96) },
  { group: 'laws', name: 'P(Z <= -5) for the standard normal law (mpmath)', expected: 2.866515718791939e-7, compute: () => normalCdf(-5) },
  { group: 'laws', name: 'The 97.5% quantile of the standard normal law (mpmath)', expected: 1.9599639845400543, compute: () => normalQuantile(0.975) },
  { group: 'laws', name: 'P(X >= 30.1) for the chi-square law with 19 degrees of freedom (mpmath)', expected: 0.050539497749844134, compute: () => chiSquareTest(30.1, 19).p },
  { group: 'laws', name: 'P(N = 5) for the Poisson law of mean 3 (mpmath)', expected: 0.10081881344492448, compute: () => poissonPmf(5, 3) },
  { group: 'laws', name: "P(D >= 0.07) for the Kolmogorov-Smirnov statistic of 200 values (Steck's determinant, 600 digits)", expected: 0.2682339208880715, compute: () => ksTest(0.07, 200).p },
]);

/** The groups of the checks, in the order the page shows them. */
const CHECK_GROUPS = Object.freeze(['generator', 'processes', 'error', 'estimates', 'limit', 'inequalities', 'laws']);

/** A check, with what was expected and what came out: equal strings, or numbers within a relative error of 10^-8. */
function verifyOne(v) {
  const actual = v.compute();
  const ok = typeof v.expected === 'string' ? actual === v.expected : Math.abs(actual - v.expected) <= 1e-8 * Math.abs(v.expected);
  return { group: v.group, name: v.name, expected: String(v.expected), actual: String(actual), ok };
}
const verifyAll = () => CHECK_VECTORS.map(verifyOne);

// ---------------------------------------------------------------------------
// 14. La riga di comando
// ---------------------------------------------------------------------------

/** A table of text: the columns as wide as their longest cell, the first one to the left and the others to the right. */
function textTable(rows) {
  const widths = rows[0].map((_, c) => Math.max(...rows.map((r) => String(r[c]).length)));
  return rows.map((r) => `  ${r.map((cell, c) => (c ? String(cell).padStart(widths[c]) : String(cell).padEnd(widths[c]))).join('  ')}`.trimEnd());
}

/**
 * Command line: node homework10.js [--mu 0.05] [--sigma 0.4] [--theta 2]
 * [--n 1000] [--paths 2000] [--seed 2026 | --random-seed]. It prints the
 * checks, then the numbers of the three parts. Options are checked strictly:
 * anything unknown or malformed prints the usage.
 */
function runCli(argv, print = console.log) {
  const options = { mu: GBM_DEFAULT.mu, sigma: GBM_DEFAULT.sigma, theta: OU_DEFAULT.theta, n: 1000, paths: 2000, seed: DEFAULT_SEED };
  const usage = () => {
    print(`usage: node homework10.js [--mu ${options.mu}] [--sigma ${options.sigma}] [--theta ${options.theta}] [--n ${options.n}] [--paths ${options.paths}] [--seed ${DEFAULT_SEED} | --random-seed]`);
    print(`       ${['mu', 'sigma', 'theta', 'n', 'paths', 'seed'].map((k) => `${k} from ${LIMITS[k][0]} to ${LIMITS[k][1]}`).join(', ')}.`);
    return 1;
  };
  const given = { ...options };
  for (let i = 0; i < argv.length; i++) {
    const name = argv[i].slice(2);
    if (argv[i] === '--random-seed') {
      given.seed = randomSeed();
      continue;
    }
    if (!argv[i].startsWith('--') || !(name in options)) return usage();
    const parsed = (['n', 'paths', 'seed'].includes(name) ? parseInteger : parseDecimal)(argv[i + 1] ?? '', LIMITS[name]);
    if (!parsed.ok) return usage();
    given[name] = parsed.value;
    i++;
  }
  const show = (v, digits = 4) => (Number.isFinite(v) ? v.toFixed(digits) : String(v));
  print('Homework #10 - Statistics');
  print('');
  const checks = verifyAll();
  const failed = checks.filter((c) => !c.ok);
  print(`Checks: ${checks.length - failed.length} of ${checks.length} passed (C code, Python, SciPy, mpmath, exact fractions).`);
  for (const c of failed) print(`  FAILED ${c.name}: expected ${c.expected}, got ${c.actual}`);

  print('');
  print(`1. ${given.paths} trajectories on [0, ${HORIZON}], ${STEPS} steps, seed ${given.seed}`);
  const processes = [
    ['Geometric Brownian motion', 'gbm', { start: START, mu: given.mu, sigma: given.sigma }, `start ${START}, mu ${given.mu}, sigma ${given.sigma}`],
    ['Ornstein-Uhlenbeck', 'ou', { start: OU_DEFAULT.start, level: OU_DEFAULT.level, theta: given.theta, sigma: START * given.sigma }, `start ${OU_DEFAULT.start}, level ${OU_DEFAULT.level}, theta ${given.theta}, sigma ${START * given.sigma}`],
  ];
  for (const [name, key, params, words] of processes) {
    const f = trajectoryFacts(runAll(trajectorySteps({ process: key, params, R: given.paths, seed: given.seed })));
    const law = PROCESSES[key];
    print(`  ${name}: ${words}`);
    textTable([
      ['at the end', 'theory', 'simulation'],
      ['mean', show(law.mean(HORIZON, params)), show(f.end.mean)],
      ['median', show(law.median(HORIZON, params)), show(f.end.median)],
      ['standard deviation', show(Math.sqrt(law.variance(HORIZON, params))), show(f.end.sd)],
      ['below the start', show(belowStart(key, HORIZON, params)), show(f.end.below)],
    ]).forEach((line) => print(`  ${line}`));
    print(`    Kolmogorov-Smirnov against the exact law: D = ${show(f.ks.D)}, p = ${show(f.ks.p)}`);
  }

  print('');
  print(`1.5 The error of the schemes at time 1 (GBM: mu ${STRONG_DEFAULT.mu}, sigma ${STRONG_DEFAULT.sigma}; OU: theta ${STRONG_DEFAULT.theta}, sigma 1)`);
  const curves = strongCurves(STRONG_DEFAULT);
  textTable([['steps', 'Euler on GBM', 'Milstein on GBM', 'Euler on OU'], ...STRONG_STEPS.map((n, k) => [n, ...['euler', 'milstein', 'ou'].map((s) => curves[s][k].toExponential(3))])]).forEach((line) => print(line));

  print('');
  print('1.7 Two real series, on the logarithms (day by day)');
  textTable([['series', 'Dickey-Fuller', '5% point', 'half-life', 'daily sd', 'kurtosis'], ...SERIES_KEYS.map((key) => {
    const f = seriesFacts(key);
    return [key === 'scans' ? 'SSH scans' : 'Ethereum', show(f.t, 3), show(f.critical, 3), show(f.ou.halfLife, 1), show(f.gbm.sigma), show(f.residuals.gbm.kurtosis, 1)];
  })]).forEach((line) => print(line));

  print('');
  const L = total(LIMIT_DEFAULT.lambda);
  print(`2. Multinomial counts against independent Poisson, expected counts ${LIMIT_DEFAULT.lambda.join(' and ')}`);
  textTable([['trials', 'distance', 'first order', 'Barbour-Hall', 'Le Cam'], ...[...new Set([...SAMPLE_TRIALS, given.n])].sort((a, b) => a - b).map((n) => [n, totalVariation(n, L).toExponential(4), (firstOrder(L) / n).toExponential(4), barbourHallBound(n, L).toExponential(4), leCamBound(n, L).toExponential(4)])]).forEach((line) => print(line));

  print('');
  print('3. Deviations of k standard deviations: the bounds and the normal law');
  textTable([['k', 'Chebyshev', 'one peak', 'normal', 'Cantelli', 'Chernoff', 'normal, one side'], ...[1.5, 2, 3, 4, 5].map((k) => [k, show(chebyshevBound(k)), show(unimodalBound(k)), normalTwoSided(k).p.toExponential(3), show(cantelliBound(k)), chernoffNormal(k).toExponential(3), normalSf(k).toExponential(3)])]).forEach((line) => print(line));
  print('');
  const a = alarmFacts(ALARM_DEFAULT);
  print(`3.6 Alarm thresholds on the SSH scans learnt on the first ${a.days} days, at most ${100 * a.alpha}% of false alarms`);
  textTable([['rule', 'threshold', 'alarms, first year', 'alarms, second year'], ...a.rows.map((r) => [r.rule, Math.round(r.threshold), r.learnt, r.later])]).forEach((line) => print(line));
  return failed.length ? 1 : 0;
}

return { DEFAULT_SEED, SIGNIFICANCE, HORIZON, STEPS, KEEP_EVERY, SHOWN, START, DRIFTS, VOLATILITIES, PULLS, DIFFUSIONS, PATH_COUNTS, GBM_DEFAULT, OU_DEFAULT, LIMITS, parseInteger, parseDecimal, splitMix64, xoshiro128ss, STREAMS, streamState, generator, uniform53, randomSeed, normalSampler, runStepsAsync, runAll, logGamma, phi, normalCdf, normalSf, normalTwoSided, normalQuantile, gammaRegularized, chiSquareTest, poissonPmf, binomialPmf, summary, sampleQuantile, correlation, ksStatistic, KS_EXACT_MAX, kolmogorovCdf, kolmogorovSf, ksTest, ksAgainst, ljungBox, MIN_EXPECTED, chiSquareFit, gridPath, INCREMENTS, JUMP_RATES, JUMP_RATE_DEFAULT, BROWNIAN_STEPS, bridgePaths, walkDistance, poissonDistance, growthRate, stationarySd, halfLife, GBM, OU, PROCESSES, trajectorySteps, trajectoryFacts, memoryOf, belowStart, CALIBRATION, calibrationSteps, PAIR_STEPS, SHOCKS, PAIR_DEFAULT, pairPaths, strongErrorGbm, strongErrorOu, eulerStationaryVariance, STRONG_STEPS, STRONG_DEFAULT, strongSteps, strongCurves, EULER_STEPS, EULER_DEFAULT, eulerPaths, fitGbm, fitOu, dickeyFuller, dfCritical, dfNullSteps, countAtMost, dfPValue, QUIZ_STEPS, QUIZ_LEVELS, QUIZ_DEFAULT, quizPath, quizAnswer, quizGuess, quizNext, POWER_LENGTHS, POWER_POINTS, powerSteps, SERIES, SERIES_KEYS, SERIES_DAYS, seriesDate, seriesFacts, TRIALS, LIMIT_DEFAULT, LAMBDA_MAX, MAP_SIDE, logRatio, poissonProduct, multinomialPmf, totalVariation, firstOrder, leCamBound, barbourHallBound, countCorrelation, rareCounts, SAMPLE_TRIALS, VECTORS, SAMPLES, limitSampleSteps, poissonGivenTotal, multinomialSplit, markovBound, chebyshevBound, cantelliBound, unimodalBound, chernoffNormal, ATOMS, MASS_PRESETS, MASS_DEFAULT, discreteLaw, massAbove, massBeyond, survivalSteps, massFacts, DENSITIES, DENSITY_KEYS, DENSITY_MEAN, DENSITY_DEFAULT, densityBeyond, densityFacts, ALPHAS, ALARM_DEFAULT, RULES, alarmThresholds, alarmFacts, DEFAULT_PALETTE, axisLabel, niceTicks, drawLineChart, drawHistogram, drawPlane, chartFamilies, chartHeight, axisTicks, chartFrame, withView, chartHitTest, chartHitAt, attachPointerLabel, curvePoints, attachHandlesEditor, CHECK_VECTORS, CHECK_GROUPS, verifyOne, verifyAll, runCli };
})();

// src/pages/statistics/hw10/standalone/cli.js
// La coda del file homework10.js scaricabile: la riga di comando
// node homework10.js [opzioni] e l'uso da altri script. La build la aggiunge
// dopo la libreria cosi' com'e', quindi qui non ci sono import ne' export.
//
// Funziona qualunque sia il nome del file, e in entrambi i modi in cui Node
// puo' caricarlo:
//   - CommonJS (il package.json accanto lo dichiara): require('./homework10.js')
//     restituisce la libreria, e la riga di comando parte solo se il file e'
//     quello eseguito (require.main);
//   - modulo ES (per esempio copiato da solo in un progetto con
//     "type": "module"): la libreria e' globalThis.Homework10, e la riga di
//     comando parte solo se il file e' quello eseguito, cosa che qui si
//     ricava dalla traccia dello stack, l'unico modo che non richiede
//     import.meta (che in uno script classico sarebbe un errore di sintassi).

// Command line: node homework10.js [--mu 0.05] [--sigma 0.4] [--theta 2] [--n 1000] [--paths 2000] [--seed 2026 | --random-seed]
(function () {
  if (typeof window !== 'undefined' || typeof process !== 'object' || !process || !process.versions || !process.versions.node) return;
  const run = () => {
    process.exitCode = Homework10.runCli(process.argv.slice(2), console.log);
  };

  if (typeof module === 'object' && module && module.exports) {
    module.exports = Homework10;
    if (typeof require === 'function' && require.main === module) run();
    return;
  }

  globalThis.Homework10 = Homework10;
  // In un modulo ES require non esiste, e fino a Node 18 manca anche il
  // generatore crittografico globale (crypto): lo si carica qui, in modo
  // asincrono, e la riga di comando parte solo dopo, cosi' anche
  // --random-seed usa il generatore crittografico su ogni versione di Node
  // da 14 in su.
  const ready = globalThis.crypto
    ? Promise.resolve()
    : import('crypto').then((nodeCrypto) => {
      if (!globalThis.crypto) globalThis.crypto = nodeCrypto.webcrypto || { getRandomValues: (bytes) => nodeCrypto.randomFillSync(bytes) };
    });
  // where is this file? the first frame of a fresh stack trace says it
  const frame = (new Error().stack || '').split('\n').find((line) => /^\s+at /.test(line)) || '';
  const location = frame
    .replace(/^\s+at\s+/, '')
    .replace(/^[^(]*\((.*)\)$/, '$1')
    .replace(/:\d+:\d+$/, '');
  const normalize = (path) => {
    let s = String(path);
    if (s.startsWith('file://')) {
      s = decodeURIComponent(s.slice('file://'.length));
      if (/^\/[A-Za-z]:/.test(s)) s = s.slice(1);
    }
    s = s.replace(/\\/g, '/');
    return /^[A-Za-z]:\//.test(s) ? s.toLowerCase() : s;
  };
  const fs = typeof process.getBuiltinModule === 'function' ? process.getBuiltinModule('fs') : null;
  const real = (path) => {
    try {
      return fs ? fs.realpathSync(path) : path;
    } catch {
      return path;
    }
  };
  const entry = process.argv[1] ? normalize(real(process.argv[1])) : '';
  const self = normalize(location);
  if (entry && (entry === self || `${entry}.js` === self)) ready.then(run);
})();
