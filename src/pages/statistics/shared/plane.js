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
import { setupCanvas } from './canvas.js';
import { axisLabel, colorOf, niceTicks, xTickLabel } from './axes.js';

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
export function curvePoints(f, x0, x1, steps = 160) {
  const out = [];
  for (let k = 0; k <= steps; k++) {
    const x = x0 + ((x1 - x0) * k) / steps;
    const y = f(x);
    if (Number.isFinite(y)) out.push([x, y]);
  }
  return out;
}

/** The plane, for the libraries that draw with it: { draw, height, frame, view, hit, at, layout, nearest, cellAt }. */
export const PLANE = Object.freeze({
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
