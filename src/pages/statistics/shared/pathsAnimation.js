// src/pages/statistics/shared/pathsAnimation.js
// Tanti percorsi che si disegnano da soli, un passo dopo l'altro, e accanto
// l'istogramma di dove sono adesso: l'animazione delle simulazioni con molti
// soggetti (gli attaccanti dell'Homework #3, gli hacker del #4). Che cosa si
// muove lo dice `model`: qui ci sono solo il tempo, il disegno e quello che
// sta sotto il puntatore, uguali per ogni homework. Finisce dentro la
// libreria dell'homework (`inner` in build/homework-standalone.js), che le
// passa i suoi attrezzi: le tacche degli assi, la normale, l'etichetta, i
// colori.

const ASPECT = 0.6;
const MARGIN = Object.freeze({ left: 46, right: 10, top: 10, bottom: 24 });
const GAP = 8; // between the paths and the histogram
const PANEL = 0.2; // share of the width taken by the histogram, on the right
const BINS = 36;
const SECONDS = 15; // a run, at speed 1
const POINTS = 400; // of a curve of the theory, and of the path told to the guides

/**
 * The animation of many paths on a canvas. `model` says what moves:
 *   n                      the last step
 *   sample, shown          how many paths the histogram counts, how many of them are drawn (the first in another colour)
 *   quantities             the names of what can be shown of a path; the first one when nobody chooses
 *   first(q)               the first step at which the quantity q exists
 *   path(q, j)             step => its value there, for the path j drawn
 *   now(q, j, k)           its value at the present step k, for any path counted
 *   theory(q, k)           { mean, sd } of its law after k steps
 *   envelope(q, k)         how far from that mean the law of the iterated logarithm lets a path go; NaN where it is not defined
 *   range(q)               [lo, hi] of its axis, the same at every step
 *   advance(from, to)      moves every path counted from a step to a later one
 *   restart()              brings them back before the first step
 * `tools`, from the library of the homework: ticks(lo, hi, count),
 * label(value, decimal), cdf(z) of the normal law, pointerLabel(canvas,
 * locate) and palette. `options`: quantity, speed, decimal, palette, hidden
 * (the parts a legend hides: 'others', 'first', 'band' with the mean,
 * 'envelope', and of the histogram 'now', the bars, and 'law', the curve),
 * describe(hit), onUpdate(status), requestDraw().
 *
 * It opens on the last step; play() starts again from the first. Returns the
 * controls, which are also a source of the kit (chartkit/kitSource.js).
 */
export function createPathsAnimation(canvas, model, tools, options = {}) {
  const { n, sample, shown } = model;
  const onUpdate = options.onUpdate || (() => {});
  let quantity = model.quantities.includes(options.quantity) ? options.quantity : model.quantities[0];
  let speed = options.speed || 1;
  let decimal = options.decimal || '.';
  let palette = { ...tools.palette, ...(options.palette || {}) };
  let hidden = options.hidden || [];
  let describe = options.describe || null;

  let k = n;
  let playing = false;
  let frame = 0;
  let last = 0;
  let carry = 0;
  let geometry = null;

  // the first step that has a value to count
  const start = () => Math.max(1, model.first(quantity));

  // ---- where everything lies, and what it shows: all the steps and the fixed range of the quantity, or a
  // zoomed view ({ x: [first, last step], y: [lo, hi] }) of the chart of the paths
  const layout = (view, width) => {
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const height = Math.round(width * ASPECT);
    const plotW = Math.round((width - MARGIN.left - MARGIN.right) * (1 - PANEL)) - GAP;
    const panelX = MARGIN.left + plotW + GAP;
    const h = height - MARGIN.top - MARGIN.bottom;
    const [x0, x1] = view && view.x ? view.x : [0, n];
    const [y0, y1] = view && view.y ? view.y : model.range(quantity);
    return {
      key: JSON.stringify([width, dpr, view, quantity]),
      dpr,
      width,
      height,
      plotW,
      panelX,
      panelW: width - MARGIN.right - panelX,
      h,
      zoomed: !!(view && (view.x || view.y)),
      x0,
      x1,
      y0,
      y1,
      px: (step) => MARGIN.left + (plotW * (step - x0)) / (x1 - x0),
      py: (v) => MARGIN.top + h * (1 - (v - y0) / (y1 - y0)),
    };
  };
  const measure = (view, width) => {
    const next = layout(view, width);
    if (!geometry || geometry.key !== next.key) geometry = next;
    return geometry;
  };
  const fit = (target, G) => {
    const [w, h] = [Math.round(G.width * G.dpr), Math.round(G.height * G.dpr)];
    if (target.width === w && target.height === h) return false;
    target.width = w;
    target.height = h;
    return true;
  };

  // ---- the paths drawn so far, one transparent picture for the first and one for the others: only the steps
  // since the last drawing are added, and the parts of the legend can be shown one by one. Paths that came in
  // many pieces, while they moved, are drawn again in one stroke when they stop: the joints go, and the same
  // step has always the same picture
  const PATHS = {
    others: { from: 1, to: shown, width: 1, alpha: 0.32, color: (pal) => pal.series[0] },
    first: { from: 0, to: 1, width: 2, alpha: 1, color: (pal) => pal.highlight },
  };
  const traces = { others: null, first: null };
  const stroke = (trace, G, look, color, to) => {
    const ctx = trace.canvas.getContext('2d');
    const from = trace.drawn;
    const lo = G.zoomed ? Math.max(from, Math.floor(G.x0)) : from;
    const hi = G.zoomed ? Math.min(to, Math.ceil(G.x1)) : to;
    if (hi <= lo) return;
    const stride = Math.max(1, Math.floor((G.zoomed ? G.x1 - G.x0 : to - from) / (2 * G.plotW)));
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(MARGIN.left, MARGIN.top, G.plotW, G.h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.globalAlpha = look.alpha;
    ctx.lineWidth = look.width;
    for (let j = look.to - 1; j >= look.from; j--) {
      const value = model.path(quantity, j);
      ctx.beginPath();
      ctx.moveTo(G.px(lo), G.py(value(lo)));
      for (let s = lo + stride; s < hi; s += stride) ctx.lineTo(G.px(s), G.py(value(s)));
      ctx.lineTo(G.px(hi), G.py(value(hi)));
      ctx.stroke();
    }
    ctx.restore();
  };
  const traceOf = (part, G, pal) => {
    const color = PATHS[part].color(pal);
    if (!traces[part]) traces[part] = { canvas: document.createElement('canvas'), key: null, drawn: 0, pieces: 0 };
    const trace = traces[part];
    const key = `${G.key}|${color}`;
    if (fit(trace.canvas, G) || trace.key !== key || trace.drawn > k || (!playing && trace.pieces > 1)) {
      const ctx = trace.canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, trace.canvas.width, trace.canvas.height);
      Object.assign(trace, { key, drawn: model.first(quantity), pieces: 0 });
    }
    if (k > trace.drawn) {
      stroke(trace, G, PATHS[part], color, k);
      trace.drawn = k;
      trace.pieces += 1;
    }
    return trace.canvas;
  };

  // ---- the theory over all the steps, from the first where it is defined: the mean, the band of 2 standard deviations, the envelope
  const along = (at) => {
    let from = start();
    while (from < n && !Number.isFinite(at(from))) from++;
    const steps = Math.min(n, POINTS);
    return Array.from({ length: steps + 1 }, (_, i) => Math.max(from, Math.round((i * n) / steps)))
      .map((step) => [step, at(step)])
      .filter(([, v]) => Number.isFinite(v));
  };
  const away = (sds) => along((step) => {
    const law = model.theory(quantity, step);
    return law.mean + sds * law.sd;
  });
  const envelope = (sign) => along((step) => model.theory(quantity, step).mean + sign * model.envelope(quantity, step));

  // ---- the histogram: how many paths are now in each of the equal strips of the axis on screen, and how many
  // the normal law of the same mean and standard deviation puts there
  let bins = null;
  const countNow = (G) => {
    const key = `${G.key}|${k}`;
    if (!bins || bins.key !== key) {
      const size = (G.y1 - G.y0) / BINS;
      const counts = new Array(BINS).fill(0);
      for (let j = 0; j < sample; j++) {
        const b = Math.floor((model.now(quantity, j, k) - G.y0) / size);
        if (b >= 0 && b < BINS) counts[b]++;
      }
      const law = model.theory(quantity, k);
      const below = (v) => tools.cdf((v - law.mean) / law.sd);
      const expected = counts.map((_, b) => sample * (below(G.y0 + (b + 1) * size) - below(G.y0 + b * size)));
      bins = { key, size, counts, expected, top: Math.max(1, ...counts, ...expected) };
    }
    return bins;
  };

  const status = () => {
    const ready = k >= start();
    const values = ready ? Array.from({ length: sample }, (_, j) => model.now(quantity, j, k)) : [];
    const mean = ready ? values.reduce((s, v) => s + v, 0) / sample : NaN;
    const law = ready ? model.theory(quantity, k) : { mean: NaN, sd: NaN };
    return {
      k,
      n,
      playing,
      done: k >= n,
      quantity,
      sample,
      shown,
      ready,
      mean,
      sd: ready && sample > 1 ? Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / (sample - 1)) : NaN,
      theoryMean: law.mean,
      theorySd: law.sd,
      outside: ready ? values.filter((v) => Math.abs(v - law.mean) > 2 * law.sd).length / sample : NaN,
      first: ready ? model.path(quantity, 0)(k) : NaN,
    };
  };

  // ---- the drawing
  const line = (ctx, G, points) => {
    ctx.beginPath();
    points.forEach(([s, v], i) => (i ? ctx.lineTo(G.px(s), G.py(v)) : ctx.moveTo(G.px(s), G.py(v))));
  };
  const axes = (ctx, G, pal) => {
    ctx.font = '11px sans-serif';
    ctx.lineWidth = 1;
    ctx.strokeStyle = pal.grid;
    ctx.fillStyle = pal.text;
    ctx.textAlign = 'right';
    for (const v of tools.ticks(G.y0, G.y1, 5)) {
      ctx.beginPath();
      ctx.moveTo(MARGIN.left, G.py(v));
      ctx.lineTo(MARGIN.left + G.plotW, G.py(v));
      ctx.stroke();
      ctx.fillText(tools.label(v, decimal), MARGIN.left - 4, G.py(v) + 4);
    }
    ctx.textAlign = 'center';
    const steps = G.zoomed ? tools.ticks(G.x0, G.x1, 4).filter((s) => s >= G.x0 && s <= G.x1) : [0, Math.round(n / 2), n];
    for (const s of steps) ctx.fillText(tools.label(s, decimal), G.px(s), MARGIN.top + G.h + 15);
    ctx.strokeRect(MARGIN.left, MARGIN.top, G.plotW, G.h);
    ctx.strokeRect(G.panelX, MARGIN.top, G.panelW, G.h);
    // how far the run has come
    if (k < n && k >= G.x0 && k <= G.x1) {
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(G.px(k), MARGIN.top);
      ctx.lineTo(G.px(k), MARGIN.top + G.h);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  };
  const histogram = (ctx, G, pal, on) => {
    const { size, counts, expected, top } = countNow(G);
    if (on('now')) {
      ctx.fillStyle = pal.series[0];
      ctx.globalAlpha = 0.85;
      counts.forEach((count, b) => {
        if (!count) return;
        const yTop = G.py(G.y0 + (b + 1) * size);
        const yBottom = G.py(G.y0 + b * size);
        ctx.fillRect(G.panelX + 1, yTop + 0.5, ((G.panelW - 2) * count) / top, Math.max(0.8, yBottom - yTop - 1));
      });
      ctx.globalAlpha = 1;
    }
    if (on('law')) {
      ctx.strokeStyle = pal.series[2];
      ctx.lineWidth = 2;
      ctx.beginPath();
      expected.forEach((e, b) => {
        const X = G.panelX + 1 + ((G.panelW - 2) * e) / top;
        const Y = G.py(G.y0 + (b + 0.5) * size);
        if (b) ctx.lineTo(X, Y);
        else ctx.moveTo(X, Y);
      });
      ctx.stroke();
    }
  };
  // `off` are parts to leave out besides those the legend hides; `bare` asks for no axes: it goes over them
  const paint = (target, view, width, pal = palette, off = [], bare = false) => {
    const G = measure(view, width);
    const on = (part) => !hidden.includes(part) && !off.includes(part);
    fit(target, G);
    target.style.height = `${G.height}px`;
    const ctx = target.getContext('2d');
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    ctx.clearRect(0, 0, G.width, G.height);
    ctx.fillStyle = pal.background;
    ctx.fillRect(0, 0, G.width, G.height);
    if (!bare) axes(ctx, G, pal);
    ctx.save();
    ctx.beginPath();
    ctx.rect(MARGIN.left, MARGIN.top, G.plotW, G.h);
    ctx.clip();
    if (on('band')) {
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = pal.series[2];
      line(ctx, G, [...away(2), ...away(-2).reverse()]);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const part of Object.keys(PATHS)) if (on(part)) ctx.drawImage(traceOf(part, G, pal), 0, 0, G.width, G.height);
    ctx.lineWidth = 1.5;
    if (on('band')) {
      ctx.strokeStyle = pal.series[2];
      ctx.setLineDash([5, 4]);
      line(ctx, G, away(0));
      ctx.stroke();
    }
    if (on('envelope')) {
      ctx.strokeStyle = pal.series[3];
      ctx.setLineDash([2, 3]);
      for (const sign of [1, -1]) {
        line(ctx, G, envelope(sign));
        ctx.stroke();
      }
    }
    ctx.restore();
    if (k >= start()) histogram(ctx, G, pal, on);
  };

  // by the chart of the kit that hosts the canvas (requestDraw: zoom and panning), or here, everything
  const requestDraw = options.requestDraw || (() => paint(canvas, null, canvas.clientWidth || 640));
  let detachLabel = null;
  const render = () => {
    requestDraw();
    onUpdate(status());
    // the label under a still pointer follows the frames
    if (detachLabel) detachLabel.refresh();
  };

  // ---- what is under the pointer: a strip of the histogram, or a step of the paths; `show` says which parts are on screen
  const locate = (x, y) => {
    const G = geometry;
    if (!G || !describe || k < start() || y < MARGIN.top || y > MARGIN.top + G.h) return null;
    const on = (part) => !hidden.includes(part);
    if (x >= G.panelX && x <= G.panelX + G.panelW) {
      const { size, counts, expected } = countNow(G);
      const b = Math.floor((((MARGIN.top + G.h - y) / G.h) * (G.y1 - G.y0)) / size);
      if (b < 0 || b >= BINS) return null;
      const from = G.y0 + b * size;
      const yTop = G.py(from + size);
      const text = describe({ kind: 'bin', quantity, k, from, to: from + size, count: counts[b], expected: expected[b], sample, show: { bars: on('now'), normal: on('law') } });
      return text ? { rect: { x: G.panelX, y: yTop, width: G.panelW, height: G.py(from) - yTop }, text } : null;
    }
    if (x < MARGIN.left || x > MARGIN.left + G.plotW) return null;
    const [lo, hi] = G.zoomed ? [Math.max(start(), Math.ceil(G.x0)), Math.min(k, Math.floor(G.x1))] : [start(), k];
    const step = Math.max(lo, Math.min(hi, Math.round(G.x0 + ((x - MARGIN.left) / G.plotW) * (G.x1 - G.x0))));
    // a step not reached yet (a zoomed view beyond the animation) has nothing to tell
    if (step > k) return null;
    const law = model.theory(quantity, step);
    const text = describe({ kind: 'step', quantity, step, first: model.path(quantity, 0)(step), mean: law.mean, sd: law.sd, show: { first: on('first'), band: on('band') } });
    return text ? { rect: { x: G.px(step) - 3, y: MARGIN.top, width: 6, height: G.h }, text } : null;
  };
  if (typeof document !== 'undefined' && canvas.parentElement && !options.requestDraw) detachLabel = tools.pointerLabel(canvas, locate);

  // ---- what the chart shows now, for the guides: its parts, the first path as a curve, where the run is
  let told = null;
  const data = () => {
    const key = `${quantity}|${k}`;
    if (!told || told.key !== key) {
      const value = model.path(quantity, 0);
      const stride = Math.max(1, Math.floor(k / POINTS));
      const points = [];
      for (let s = start(); s < k; s += stride) points.push([s, value(s)]);
      if (k >= start()) points.push([k, value(k)]);
      told = {
        key,
        ...status(),
        theory: (step) => model.theory(quantity, step),
        curves: [{ part: 'first', points }, { part: 'others', points: [] }, { part: 'band', points: away(0) }, { part: 'envelope', points: envelope(1) }],
        cells: [{ part: 'now' }, { part: 'law' }],
      };
    }
    told.playing = playing;
    return told;
  };

  // ---- the time
  const goTo = (step) => {
    if (step > k) model.advance(k, step);
    k = Math.max(k, step);
  };
  const back = () => {
    model.restart();
    k = 0;
  };
  const halt = () => {
    playing = false;
    cancelAnimationFrame(frame);
  };
  const tick = (time) => {
    if (!playing) return;
    carry += Math.min(0.1, Math.max(0, (time - last) / 1000)) * Math.max(2, n / SECONDS) * speed;
    last = time;
    const steps = Math.floor(carry);
    carry -= steps;
    if (steps > 0) goTo(Math.min(n, k + steps));
    if (k >= n) playing = false;
    render();
    if (playing) frame = requestAnimationFrame(tick);
  };

  const controls = {
    play() {
      if (playing) return;
      if (k >= n) back();
      playing = true;
      last = typeof performance !== 'undefined' ? performance.now() : Date.now();
      carry = 0;
      render();
      frame = requestAnimationFrame(tick);
    },
    pause() {
      halt();
      render();
    },
    step() {
      halt();
      if (k >= n) back();
      goTo(Math.max(k + 1, start()));
      render();
    },
    reset() {
      halt();
      back();
      render();
    },
    toEnd() {
      halt();
      goTo(n);
      render();
    },
    setQuantity(q) {
      if (!model.quantities.includes(q) || q === quantity) return;
      quantity = q;
      render();
    },
    setSpeed(s) {
      speed = s > 0 ? s : 1;
    },
    setHidden(parts) {
      hidden = parts;
      render();
    },
    setPalette(next) {
      palette = { ...tools.palette, ...next };
      render();
    },
    setDecimal(d) {
      decimal = d;
      render();
    },
    setDescribe(fn) {
      describe = fn;
    },
    redraw() {
      geometry = null;
      render();
    },
    status,
    // a source of the kit (chartkit/kitSource.js): the frame on screen in a view, its parts and what is under the pointer
    kind: 'plane',
    data,
    draw: (target, view, width, pal, off, bare) => paint(target, view, width, pal && { ...tools.palette, ...pal }, off, bare),
    frame(view, width) {
      const G = layout(view, width);
      const plot = { x: MARGIN.left, y: MARGIN.top, w: G.plotW, h: G.h };
      // the histogram belongs to the same picture: `area` is where the parts of the drawing lie
      return { plot, area: { ...plot, w: G.plotW + GAP + G.panelW }, x: { min: G.x0, max: G.x1, log: false }, y: { min: G.y0, max: G.y1, log: false }, zoom: 'xy' };
    },
    height: (width) => Math.round(width * ASPECT),
    locate: (x, y) => locate(x, y),
    destroy() {
      halt();
      for (const trace of Object.values(traces)) if (trace) trace.canvas.width = 0;
      if (detachLabel) detachLabel();
    },
  };
  render();
  return controls;
}
