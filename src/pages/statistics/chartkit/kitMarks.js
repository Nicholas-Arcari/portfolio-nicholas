// src/pages/statistics/chartkit/kitMarks.js
// I segni con cui una guida indica qualcosa sul grafico: che cosa c'e' su un
// asse, un punto, una distanza, un pezzo dell'asse, una riga. Stanno sulla
// tela trasparente sopra il grafico, nelle unita' degli assi, quindi
// seguono lo zoom e i movimenti. Un segno nuovo e' una funzione in piu' in
// SHAPES: { type, ...dove, text? }.
import { calm, clock } from './kitScreen.js';
import { pixelAt } from './kitView.js';

const FONT = '600 12px system-ui, sans-serif';
const BEAT_MS = 900;
const BEATS = 3;
/** The height of what may already be written along an edge of the plot, in pixels. */
const BUSY = 15;

const clamp = (v, lo, hi) => Math.min(Math.max(lo, hi), Math.max(lo, v));

/** The corner taken by the buttons of the zoom, { left, top, bottom } in the pixels of the overlay, or null without them. */
function cornerOf({ overlay }) {
  const stage = overlay.closest('.kit-stage, .kit-source');
  const tools = stage && stage.querySelector('.kit-tools');
  if (!tools || tools.hidden) return null;
  const [box, taken] = [overlay.getBoundingClientRect(), tools.getBoundingClientRect()];
  return { left: taken.left - box.left, top: taken.top - box.top, bottom: taken.bottom - box.top };
}

/** A short text on a pill, kept inside the plot and out of the corner of the buttons; (x, y) is its middle. */
function pill(ctx, pal, { plot, corner }, text, x, y) {
  if (!text) return;
  ctx.font = FONT;
  const w = ctx.measureText(text).width + 14;
  const h = 20;
  const lowest = plot.y + plot.h - h - 2;
  const left = clamp(x - w / 2, plot.x + 2, plot.x + plot.w - w - 2);
  const free = clamp(y - h / 2, plot.y + 2, lowest);
  const under = corner && left + w > corner.left - 4 && free < corner.bottom + 4 && free + h > corner.top;
  const top = under ? Math.min(corner.bottom + 5, lowest) : free;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(left, top, w, h, 10);
  else ctx.rect(left, top, w, h);
  ctx.fillStyle = pal.background;
  ctx.fill();
  ctx.strokeStyle = pal.highlight;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = pal.text;
  ctx.textAlign = 'center';
  ctx.fillText(text, left + w / 2, top + 14);
}

/** A line with an arrow head at its end, and at its start when both is true. */
function arrow(ctx, x0, y0, x1, y1, both = false) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const tip = (x, y, turn) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 8 * Math.cos(turn - 0.45), y - 8 * Math.sin(turn - 0.45));
    ctx.lineTo(x - 8 * Math.cos(turn + 0.45), y - 8 * Math.sin(turn + 0.45));
    ctx.closePath();
    ctx.fill();
  };
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  tip(x1, y1, angle);
  if (both) tip(x0, y0, angle + Math.PI);
}

const SHAPES = {
  /** What an axis means: { axis: 'x' or 'y', text, busy }. busy: something is already written at that edge of the plot (the name of the axis, the knob of a line), and the arrow keeps clear of it. */
  axis(ctx, f, pal, m) {
    const { x, y, w, h } = f.plot;
    const inside = m.busy ? BUSY : 0;
    if (m.axis === 'x') {
      const at = y + h - 9 - inside;
      arrow(ctx, x + 22, at, x + w - 10, at);
      pill(ctx, pal, f, m.text, x + w * 0.56, at - 15);
    } else {
      arrow(ctx, x + 11, y + h - 20, x + 11, y + 10 + inside);
      ctx.font = FONT;
      pill(ctx, pal, f, m.text, x + 26 + ctx.measureText(m.text || '').width / 2, y + 18 + inside);
    }
  },
  /** A point: { x, y, text }. */
  point(ctx, f, pal, m, beat) {
    const at = pixelAt(f, m.x, m.y);
    if (at.x === null) return;
    ring(ctx, at.x, at.y, beat);
    const above = at.y - 26 > f.plot.y;
    pill(ctx, pal, f, m.text, at.x, above ? at.y - 24 : at.y + 26);
  },
  /** The rectangle of something under the pointer, in pixels: { rect, text }. */
  rect(ctx, f, pal, m, beat) {
    const { x, y, width, height } = m.rect;
    ctx.globalAlpha = 0.14 + 0.14 * (1 - beat);
    ctx.fillRect(x - 2, y, Math.max(6, width) + 4, height);
    ctx.globalAlpha = 1;
    ctx.strokeRect(x - 2, y + 1, Math.max(6, width) + 4, height - 2);
    if (f) pill(ctx, pal, f, m.text, x + width / 2, y + 16);
  },
  /** A vertical line at x: { x, text }. */
  here(ctx, f, pal, m) {
    const at = pixelAt(f, m.x, null).x;
    if (at === null) return;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(at, f.plot.y);
    ctx.lineTo(at, f.plot.y + f.plot.h);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, pal, f, m.text, at, f.plot.y + 16);
  },
  /** A horizontal line at y: { y, text }. */
  level(ctx, f, pal, m) {
    const at = pixelAt(f, null, m.y).y;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(f.plot.x, at);
    ctx.lineTo(f.plot.x + f.plot.w, at);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, pal, f, m.text, f.plot.x + f.plot.w * 0.5, at - 14 > f.plot.y + 8 ? at - 14 : at + 14);
  },
  /** A stretch of the x axis: { x0, x1, text }. */
  span(ctx, f, pal, m) {
    const lo = f.plot.x;
    const hi = f.plot.x + f.plot.w;
    const a = clamp(pixelAt(f, m.x0, null).x ?? lo, lo, hi);
    const b = clamp(pixelAt(f, m.x1, null).x ?? hi, lo, hi);
    ctx.globalAlpha = 0.13;
    ctx.fillRect(a, f.plot.y, b - a, f.plot.h);
    ctx.globalAlpha = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (const x of [a, b]) {
      ctx.moveTo(x, f.plot.y);
      ctx.lineTo(x, f.plot.y + f.plot.h);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, pal, f, m.text, (a + b) / 2, f.plot.y + 16);
  },
  /** A stretch of the y axis: { y0, y1, text }. */
  strip(ctx, f, pal, m) {
    const lo = f.plot.y;
    const hi = f.plot.y + f.plot.h;
    const a = clamp(pixelAt(f, null, m.y1).y, lo, hi);
    const b = clamp(pixelAt(f, null, m.y0).y, lo, hi);
    ctx.globalAlpha = 0.13;
    ctx.fillRect(f.plot.x, a, f.plot.w, b - a);
    ctx.globalAlpha = 1;
    pill(ctx, pal, f, m.text, f.plot.x + f.plot.w * 0.5, (a + b) / 2);
  },
  /** How far apart two heights are at x: { x, y0, y1, text }. */
  gap(ctx, f, pal, m) {
    const a = pixelAt(f, m.x, m.y0);
    const b = pixelAt(f, m.x, m.y1);
    if (a.x === null || !Number.isFinite(a.y) || !Number.isFinite(b.y)) return;
    const top = clamp(Math.min(a.y, b.y), f.plot.y, f.plot.y + f.plot.h);
    const bottom = clamp(Math.max(a.y, b.y), f.plot.y, f.plot.y + f.plot.h);
    if (bottom - top > 22) arrow(ctx, a.x, bottom, a.x, top, true);
    else {
      ctx.beginPath();
      ctx.moveTo(a.x, top);
      ctx.lineTo(a.x, bottom);
      ctx.stroke();
    }
    const right = a.x < f.plot.x + f.plot.w * 0.6;
    ctx.font = FONT;
    const half = ctx.measureText(m.text || '').width / 2 + 16;
    pill(ctx, pal, f, m.text, right ? a.x + half : a.x - half, (top + bottom) / 2);
  },
};

/** A ring around a point, and a wider one that goes away at every beat. */
function ring(ctx, x, y, beat) {
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, 2 * Math.PI);
  ctx.stroke();
  if (beat <= 0 || beat >= 1) return;
  ctx.globalAlpha = 1 - beat;
  ctx.beginPath();
  ctx.arc(x, y, 8 + 14 * beat, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The plugin of the marks: set(list) shows them, set([]) takes them away. They beat a few times when they arrive, then stay still. */
export function marks() {
  let chart = null;
  let list = [];
  let request = 0;
  let born = 0;
  const beat = () => {
    const t = (clock() - born) / BEAT_MS;
    return t < BEATS ? t % 1 : 0;
  };
  const step = () => {
    request = 0;
    if (!chart) return;
    chart.requestOverlay();
    if (clock() - born < BEATS * BEAT_MS) request = requestAnimationFrame(step);
  };
  return {
    name: 'marks',
    // a rectangle can be drawn also on a chart without axes
    frameless: true,
    install(c) {
      chart = c;
    },
    uninstall() {
      cancelAnimationFrame(request);
      chart = null;
    },
    set(next, { still = false } = {}) {
      list = next || [];
      if (!chart) return;
      if (!still) born = calm() || !list.length ? -Infinity : clock();
      cancelAnimationFrame(request);
      request = 0;
      step();
    },
    overlay(ctx, f, pal) {
      const frame = f && list.length ? { ...f, corner: cornerOf(chart) } : f;
      for (const m of list) {
        if (!frame && m.type !== 'rect') continue;
        ctx.save();
        ctx.strokeStyle = pal.highlight;
        ctx.fillStyle = pal.highlight;
        ctx.lineWidth = 2;
        SHAPES[m.type](ctx, frame, pal, m, beat());
        ctx.restore();
      }
    },
  };
}
