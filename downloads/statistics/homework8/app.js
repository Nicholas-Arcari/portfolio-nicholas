/*
 * Homework #8 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework8.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-8
 */

(function () {
'use strict';

var kitView$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitView.js
// La matematica delle viste di un grafico interattivo: quale parte degli
// assi si vede, come cambia con lo zoom e con lo spostamento, e la
// conversione fra i pixel del riquadro e i valori. Niente DOM: sono funzioni
// pure, che servono identiche alla pagina e al programma scaricabile.
//
// Una vista e' { x: [lo, hi] o null, y: [lo, hi] o null } nelle unita' degli
// assi; null su un asse vuol dire "tutto". Il riquadro (frame) e' quello che
// la libreria di ogni homework descrive con chartFrame(): { plot: { x, y, w,
// h }, x: { min, max, log } o null, y: { min, max, log }, zoom: 'xy' o 'y' }.
// Sugli assi logaritmici i conti si fanno sui logaritmi, cosi' lo zoom e lo
// spostamento hanno lo stesso effetto in ogni punto dell'asse.

/** How far the view can be enlarged: a thousandth of the whole axis. */
const MIN_SPAN = 1e-3;

const fwd = (axis, v) => (axis.log ? Math.log10(v) : v);
const back = (axis, t) => (axis.log ? 10 ** t : t);

/** The pixel of the value v on an axis drawn from p0 (its min) to p1 (its max). */
function toPixel(axis, v, p0, p1) {
  const lo = fwd(axis, axis.min);
  const hi = fwd(axis, axis.max);
  return p0 + ((fwd(axis, v) - lo) / (hi - lo)) * (p1 - p0);
}

/** The value of the pixel p on an axis drawn from p0 (its min) to p1 (its max). */
function toValue(axis, p, p0, p1) {
  const lo = fwd(axis, axis.min);
  const hi = fwd(axis, axis.max);
  return back(axis, lo + ((p - p0) / (p1 - p0)) * (hi - lo));
}

/** Whether the point (x, y), in CSS pixels of the canvas, lies in the plot. */
const inPlot = (frame, x, y, slack = 0) => !!frame && x >= frame.plot.x - slack && x <= frame.plot.x + frame.plot.w + slack && y >= frame.plot.y - slack && y <= frame.plot.y + frame.plot.h + slack;

/** The values under the point (x, y): { x, y }, with null on an axis without values (categories). */
function valueAt(frame, x, y) {
  const { plot } = frame;
  return {
    x: frame.x ? toValue(frame.x, x, plot.x, plot.x + plot.w) : null,
    y: toValue(frame.y, y, plot.y + plot.h, plot.y),
  };
}

/** The pixels of the values { x, y } (either may be null). */
function pixelAt(frame, x, y) {
  const { plot } = frame;
  return {
    x: x === null || !frame.x ? null : toPixel(frame.x, x, plot.x, plot.x + plot.w),
    y: y === null ? null : toPixel(frame.y, y, plot.y + plot.h, plot.y),
  };
}

/** The whole extent of the data of a frame drawn without a view: the limits zoom and panning stay within. */
const fullView = (frame) => ({ x: frame.x ? [frame.x.min, frame.x.max] : null, y: [frame.y.min, frame.y.max] });

const axesOf = (zoom) => ({ x: zoom === 'xy' || zoom === 'x', y: zoom === 'xy' || zoom === 'y' });

/** One axis of a view, kept inside the whole axis and no narrower than MIN_SPAN of it; the full axis becomes null. */
function clampAxis(range, full, axis) {
  if (!range || !full) return null;
  const f0 = fwd(axis, full[0]);
  const f1 = fwd(axis, full[1]);
  const whole = f1 - f0;
  let a = fwd(axis, range[0]);
  let b = fwd(axis, range[1]);
  if (b - a >= whole * (1 - 1e-9)) return null;
  const span = Math.max(b - a, whole * MIN_SPAN);
  const mid = (a + b) / 2;
  a = mid - span / 2;
  b = mid + span / 2;
  if (a < f0) [a, b] = [f0, f0 + span];
  if (b > f1) [a, b] = [f1 - span, f1];
  return [back(axis, a), back(axis, b)];
}

/** A view kept inside the whole data; null when it shows everything. */
function clampView(view, frameAxes, full) {
  if (!view) return null;
  const x = frameAxes.x ? clampAxis(view.x, full.x, frameAxes.x) : null;
  const y = clampAxis(view.y, full.y, frameAxes.y);
  return x || y ? { x, y } : null;
}

/** The range an axis shows now: the view's, or the whole one. */
const current = (view, full, key) => (view && view[key]) || full[key];

/** Zooms one axis by k (k > 1 enlarges) about the value c. */
function zoomAxis(range, axis, c, k) {
  const a = fwd(axis, range[0]);
  const b = fwd(axis, range[1]);
  const t = fwd(axis, c);
  return [back(axis, t - (t - a) / k), back(axis, t + (b - t) / k)];
}

/**
 * The view zoomed by k (k > 1 enlarges, k < 1 shrinks) about the pixel (px,
 * py) of the plot, on the axes the chart allows (frame.zoom); `frame` is
 * the frame of the chart as drawn now, `full` its whole extent.
 */
function zoomView(view, frame, full, px, py, k) {
  const allowed = axesOf(frame.zoom);
  const at = valueAt(frame, px, py);
  const next = { x: null, y: null };
  if (allowed.x && frame.x) next.x = zoomAxis(current(view, full, 'x'), frame.x, at.x, k);
  else if (view && view.x) next.x = view.x;
  if (allowed.y) next.y = zoomAxis(current(view, full, 'y'), frame.y, at.y, k);
  else if (view && view.y) next.y = view.y;
  return clampView(next, frame, full);
}

/** The view moved by (dx, dy) pixels of the plot: the data follow the pointer. */
function panView(view, frame, full, dx, dy) {
  if (!view) return null;
  const allowed = axesOf(frame.zoom);
  const shift = (range, axis, pixels, size) => {
    const a = fwd(axis, range[0]);
    const b = fwd(axis, range[1]);
    const d = (pixels / size) * (b - a);
    return [back(axis, a - d), back(axis, b - d)];
  };
  const next = { x: view.x, y: view.y };
  if (allowed.x && frame.x && view.x) next.x = shift(view.x, frame.x, dx, frame.plot.w);
  if (allowed.y && view.y) next.y = shift(view.y, frame.y, -dy, frame.plot.h);
  // keep the span while moving: clampAxis would shrink a view pushed against the edge
  const keep = (range, full, axis) => {
    if (!range) return null;
    const f0 = fwd(axis, full[0]);
    const f1 = fwd(axis, full[1]);
    let a = fwd(axis, range[0]);
    let b = fwd(axis, range[1]);
    if (a < f0) [a, b] = [f0, f0 + (b - a)];
    if (b > f1) [a, b] = [f1 - (b - a), f1];
    return [back(axis, a), back(axis, b)];
  };
  return { x: frame.x ? keep(next.x, full.x, frame.x) : null, y: keep(next.y, full.y, frame.y) };
}

/** The view of the rectangle selected from (x0, y0) to (x1, y1), in pixels, on the axes the chart allows. */
function boxView(view, frame, full, x0, y0, x1, y1) {
  const allowed = axesOf(frame.zoom);
  const a = valueAt(frame, Math.min(x0, x1), Math.max(y0, y1));
  const b = valueAt(frame, Math.max(x0, x1), Math.min(y0, y1));
  return clampView(
    {
      x: allowed.x && frame.x ? [a.x, b.x] : (view && view.x) || null,
      y: allowed.y ? [a.y, b.y] : (view && view.y) || null,
    },
    frame,
    full,
  );
}

/** Whether a view shows less than the whole data. */
const isZoomed = (view) => !!view && (!!view.x || !!view.y);

return { toPixel, toValue, inPlot, valueAt, pixelAt, fullView, clampView, zoomView, panView, boxView, isZoomed };
})();

var kitGestures$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitGestures.js
// I gesti su un elemento: il puntatore (mouse, penna, dito), la rotella e i
// tasti, tradotti in quello che vogliono dire: passare sopra, premere e
// trascinare, il doppio clic, la rotella con Ctrl, il pizzico a due dita.
// Non sa niente di grafici: chi lo usa decide, con il valore che restituisce,
// se un gesto lo riguarda (press, wheel, pinch e key restituiscono true per
// tenerlo). Le coordinate sono in pixel CSS dall'angolo in alto a sinistra
// dell'elemento.

/**
 * Listens to `el` and calls `handlers`:
 *   hover(p)                     the pointer moves over it (not while a drag is on)
 *   leave()                      it leaves
 *   press(p) -> boolean          a button or a finger goes down; true starts a drag
 *   drag(p, start)               the pointer moves during that drag
 *   release(p, start)            the drag ends (or is cancelled)
 *   dblclick(p) -> boolean       double click
 *   wheel(p, { deltaY, ctrl }) -> boolean   true stops the page from scrolling
 *   pinch({ x, y, scale, dx, dy }) -> boolean   two fingers: the centre, the change of their distance and of the centre
 *   key(event) -> boolean        a key while the element has the focus; true stops its default action
 * p is { x, y, pointerType, button, shift, ctrl }. Returns the function that stops listening.
 */
function attachGestures(el, handlers) {
  const at = (e) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, pointerType: e.pointerType || 'mouse', button: e.button ?? 0, shift: !!e.shiftKey, ctrl: !!(e.ctrlKey || e.metaKey) };
  };
  const touches = new Map(); // pointerId -> { x, y } of the fingers down
  let drag = null; // { id, start } while a press holds the pointer
  let pinch = null; // { distance, x, y } while two fingers are down

  const twoFingers = () => {
    const [a, b] = [...touches.values()];
    return { distance: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };

  const onDown = (e) => {
    const p = at(e);
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, p);
      if (touches.size === 2) {
        // two fingers: the drag of one finger, if any, ends and the pinch begins
        if (drag && handlers.release) handlers.release(p, drag.start);
        drag = null;
        pinch = twoFingers();
        return;
      }
      if (touches.size > 2) return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (handlers.press && handlers.press(p)) {
      drag = { id: e.pointerId, start: p };
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // a pointer that is already gone cannot be captured: the drag still works while it stays on the element
      }
      // the mouse: no text selected while dragging. A finger is kept by touchstart (below), and in Firefox a
      // pointerdown cancelled for a finger keeps a second finger (the pinch) away from the element
      if (e.pointerType !== 'touch') e.preventDefault();
    }
  };

  const onMove = (e) => {
    const p = at(e);
    if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
      touches.set(e.pointerId, p);
      if (pinch && touches.size === 2) {
        const now = twoFingers();
        const used = handlers.pinch && handlers.pinch({ x: now.x, y: now.y, scale: now.distance / Math.max(1, pinch.distance), dx: now.x - pinch.x, dy: now.y - pinch.y });
        pinch = now;
        if (used) e.preventDefault();
        return;
      }
    }
    if (drag && e.pointerId === drag.id) {
      if (handlers.drag) handlers.drag(p, drag.start);
      return;
    }
    if (!drag && handlers.hover && e.pointerType !== 'touch') handlers.hover(p);
  };

  const onUp = (e) => {
    const p = at(e);
    if (e.pointerType === 'touch') {
      touches.delete(e.pointerId);
      if (touches.size < 2) pinch = null;
    }
    if (drag && e.pointerId === drag.id) {
      const { start } = drag;
      drag = null;
      if (handlers.release) handlers.release(p, start);
    }
  };

  const onLeave = (e) => {
    if (!drag && e.pointerType !== 'touch' && handlers.leave) handlers.leave();
  };

  const onDouble = (e) => {
    if (handlers.dblclick && handlers.dblclick(at(e))) e.preventDefault();
  };

  const onWheel = (e) => {
    if (handlers.wheel && handlers.wheel(at(e), { deltaY: e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, ctrl: !!(e.ctrlKey || e.metaKey) })) e.preventDefault();
  };

  const onKey = (e) => {
    if (handlers.key && handlers.key(e)) e.preventDefault();
  };

  // With touch-action: pan-y a finger moving up or down scrolls the page, and the browser takes the
  // gesture away from the chart (pointercancel). A finger that grabbed something (press returned
  // true: a line to drag) and a second finger (the pinch) keep the gesture for the chart: the
  // pointerdown comes before its touchstart, so the decision is taken when the browser asks.
  const onTouchStart = (e) => {
    if (drag || e.touches.length > 1) e.preventDefault();
  };
  const onTouchMove = (e) => {
    if ((drag || pinch) && e.cancelable) e.preventDefault();
  };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('pointerleave', onLeave);
  el.addEventListener('dblclick', onDouble);
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('keydown', onKey);
  el.addEventListener('touchstart', onTouchStart, { passive: false });
  el.addEventListener('touchmove', onTouchMove, { passive: false });
  return () => {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    el.removeEventListener('pointerleave', onLeave);
    el.removeEventListener('dblclick', onDouble);
    el.removeEventListener('wheel', onWheel);
    el.removeEventListener('keydown', onKey);
    el.removeEventListener('touchstart', onTouchStart);
    el.removeEventListener('touchmove', onTouchMove);
  };
}

return { attachGestures };
})();

var kitChart$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitChart.js
// Un grafico interattivo: il canvas disegnato dalla libreria dell'homework,
// una tela trasparente sopra per i segni delle interazioni (il rettangolo
// dello zoom, le maniglie da trascinare), la vista (quale parte degli assi
// si vede), le parti nascoste dalla legenda e l'etichetta sotto il
// puntatore.
//
// Il controllore non sa che grafico sia: lo sanno le funzioni che riceve
// (draw, frame, withView, height, hitTest, hitAt, pointerLabel), che ogni
// libreria fornisce (Dependency Inversion). Le interazioni sono plugin
// (kitPlugins.js): un'interazione nuova e' un plugin nuovo, il controllore
// non cambia (Open/Closed). I gesti passano ai plugin in ordine, e il primo
// che ne tiene uno lo segue fino alla fine.
const { attachGestures } = kitGestures$;
const { clampView, fullView, isZoomed, zoomView } = kitView$;

const requestFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16));
const cancelFrame = (id) => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id));

/**
 * Makes `canvas` an interactive chart. `deps`:
 *   draw, data, palette        the chart and what it draws
 *   frame(draw, data, width)   where the plot lies and what it shows (null: no zoom)
 *   withView(draw, data, view) the same data in another view
 *   height(draw, data, width)  the height of the canvas at this width
 *   hitTest, hitAt, pointerLabel   the label under the pointer (as attachChartTooltip)
 *   describe(hit, hidden)      its text, or null for none; link: the linked table, or null
 *   hidden                     the parts hidden by the legend
 *   plugins                    the interactions, in order of priority
 *   schedule(job)              where the first drawing goes (a queue of frames), optional
 * Returns the controller: setData, setPalette, setHidden, setDescribe,
 * resize, getFrame, getView, setView, zoomBy, resetView, isZoomed, on,
 * requestOverlay, setCursor, destroy.
 */
function createChart(canvas, deps) {
  const { draw, frame: frameOf, withView, height: heightOf, hitTest, hitAt, pointerLabel, schedule = null } = deps;
  let data = deps.data;
  let palette = deps.palette;
  let hidden = deps.hidden || [];
  let describe = deps.describe || null;
  let link = deps.link || null;
  let width = -1;
  let view = null;
  let viewed = data; // the data as drawn now: hidden parts and view applied
  let frame = null; // where the plot lies now
  let full = null; // the whole extent of the data, without a view
  let frameRequest = 0;
  let firstDrawn = false;
  let destroyed = false;
  const listeners = {};
  const plugins = deps.plugins || [];

  // the transparent canvas over the chart, for the marks of the interactions
  const overlay = document.createElement('canvas');
  overlay.setAttribute('aria-hidden', 'true');
  Object.assign(overlay.style, { position: 'absolute', pointerEvents: 'none', left: '0px', top: '0px' });
  canvas.after(overlay);
  // Chromium looks at what lies on top to decide whether a finger has to wait for the page: over the
  // overlay, which had no touch listeners, it did not wait, so touchstart and touchmove came uncancelable
  // and a finger dragging a line scrolled the page too. Two empty listeners that may cancel make it wait;
  // the events still go to the chart below (pointer-events: none), where kitGestures decides
  const waitForPage = () => {};
  overlay.addEventListener('touchstart', waitForPage, { passive: false });
  overlay.addEventListener('touchmove', waitForPage, { passive: false });

  const emit = (name, payload) => (listeners[name] || []).forEach((fn) => fn(payload));
  const shown = () => (hidden.length ? { ...data, hidden } : data);

  const drawOverlay = () => {
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    Object.assign(overlay.style, { left: `${canvas.offsetLeft}px`, top: `${canvas.offsetTop}px`, width: `${w}px`, height: `${h}px` });
    if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
      overlay.width = Math.round(w * dpr);
      overlay.height = Math.round(h * dpr);
    }
    const ctx = overlay.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!frame) return;
    for (const plugin of plugins) if (plugin.overlay) plugin.overlay(ctx, frame, palette);
  };

  const render = () => {
    frameRequest = 0;
    if (destroyed || width <= 0) return;
    const base = shown();
    const fullFrame = frameOf(draw, base, width);
    full = fullFrame ? fullView(fullFrame) : null;
    // a view that the new data no longer allows (other limits) is brought back inside them
    if (view && fullFrame) view = clampView(view, fullFrame, full);
    if (!fullFrame) view = null;
    viewed = view ? withView(draw, base, view) : base;
    canvas.style.height = `${heightOf(draw, viewed, width)}px`;
    draw(canvas, { ...viewed, width }, palette);
    frame = frameOf(draw, viewed, width);
    canvas.tabIndex = frame ? 0 : -1;
    drawOverlay();
    // the label under a still pointer follows the chart that changed under it
    if (detachLabel && detachLabel.refresh) detachLabel.refresh();
    emit('render', { frame, view });
  };

  /** Draws again at the next frame (several changes in the same frame draw once). */
  const redraw = () => {
    if (!frameRequest && !destroyed) frameRequest = requestFrame(render);
  };

  // the label under the pointer, attached once: it always reads the data as drawn now
  let detachLabel = null;
  const attachLabel = () => {
    if (detachLabel || !describe) return;
    detachLabel = pointerLabel(
      canvas,
      (x, y, w) => {
        if (!describe) return null;
        const hit = hitTest(draw, viewed, w, x, y);
        const text = hit && describe(hit, hidden);
        return text ? { rect: hit.rect, text, row: link ? link.row(hit) : -1 } : null;
      },
      link && {
        table: () => (link ? link.table() : null),
        locate: (row, w) => {
          const hit = link && hitAt(draw, viewed, w, link.point(row));
          return hit && hit.rect;
        },
      },
    );
  };
  attachLabel();

  const api = {
    canvas,
    overlay,
    get palette() {
      return palette;
    },
    setData(next) {
      data = next;
      redraw();
    },
    setPalette(next) {
      palette = next;
      redraw();
    },
    setHidden(parts) {
      hidden = parts || [];
      redraw();
    },
    setDescribe(fn) {
      describe = fn;
      attachLabel();
    },
    setLink(next) {
      link = next;
    },
    /** The width the canvas gets in the page (from a ResizeObserver): the first drawing goes through the queue, if any. */
    resize(next) {
      if (next <= 0 || next === width) return;
      width = next;
      if (!firstDrawn && schedule) {
        firstDrawn = true;
        canvas.style.height = `${heightOf(draw, shown(), width)}px`;
        schedule(() => {
          if (!destroyed && canvas.isConnected) render();
        });
        return;
      }
      firstDrawn = true;
      render();
    },
    redraw,
    requestOverlay: () => drawOverlay(),
    getFrame: () => frame,
    getFullView: () => full,
    getView: () => view,
    setView(next) {
      const before = JSON.stringify(view);
      view = next && frame ? clampView(next, frame, full) : null;
      if (JSON.stringify(view) !== before) {
        emit('view', view);
        redraw();
      }
    },
    /** Zooms about the centre of the plot (k > 1 enlarges). */
    zoomBy(k) {
      if (!frame || !full) return;
      api.setView(zoomView(view, frame, full, frame.plot.x + frame.plot.w / 2, frame.plot.y + frame.plot.h / 2, k));
    },
    resetView() {
      api.setView(null);
    },
    isZoomed: () => isZoomed(view),
    canZoom: () => !!frame,
    setCursor(cursor) {
      canvas.style.cursor = cursor || '';
    },
    on(name, fn) {
      (listeners[name] = listeners[name] || []).push(fn);
      return () => {
        listeners[name] = (listeners[name] || []).filter((f) => f !== fn);
      };
    },
    emit,
    destroy() {
      destroyed = true;
      cancelFrame(frameRequest);
      detachGestures();
      if (detachLabel) detachLabel();
      for (const plugin of plugins) if (plugin.uninstall) plugin.uninstall();
      overlay.remove();
    },
  };

  // the gestures go to the plugins in order: the first that takes a press follows it to the end
  let active = null;
  // the cursor is the kit's only when a plugin asked for one: a canvas that sets its own (a point to grab) keeps it
  let cursorSet = false;
  const detachGestures = attachGestures(canvas, {
    hover(p) {
      let cursor = '';
      for (const plugin of plugins) {
        const c = plugin.hover && plugin.hover(p);
        if (c) {
          cursor = c;
          break;
        }
      }
      if (cursor || cursorSet) api.setCursor(cursor);
      cursorSet = !!cursor;
    },
    leave() {
      for (const plugin of plugins) if (plugin.leave) plugin.leave();
      if (cursorSet) api.setCursor('');
      cursorSet = false;
    },
    press(p) {
      active = plugins.find((plugin) => plugin.pointerDown && plugin.pointerDown(p)) || null;
      // the label waits while a plugin follows the drag
      if (active && detachLabel && detachLabel.suspend) detachLabel.suspend(true);
      return !!active;
    },
    drag(p, start) {
      if (active && active.pointerMove) active.pointerMove(p, start);
    },
    release(p, start) {
      if (active && active.pointerUp) active.pointerUp(p, start);
      if (active && detachLabel && detachLabel.suspend) detachLabel.suspend(false);
      active = null;
    },
    dblclick: (p) => plugins.some((plugin) => plugin.doubleClick && plugin.doubleClick(p)),
    wheel: (p, w) => plugins.some((plugin) => plugin.wheel && plugin.wheel(p, w)),
    pinch: (g) => plugins.some((plugin) => plugin.pinch && plugin.pinch(g)),
    key: (e) => plugins.some((plugin) => plugin.key && plugin.key(e)),
  });
  for (const plugin of plugins) if (plugin.install) plugin.install(api);
  return api;
}

return { createChart };
})();

var kitPlugins$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitPlugins.js
// Le interazioni di un grafico (kitChart.js), una per plugin. Un plugin e'
// un oggetto con i soli metodi che gli servono (Interface Segregation):
//   install(chart), uninstall()
//   hover(p) -> cursore o '', leave()
//   pointerDown(p) -> true per tenere il gesto, pointerMove(p, start), pointerUp(p, start)
//   doubleClick(p), wheel(p, { deltaY, ctrl }), pinch({ x, y, scale, dx, dy }), key(event) -> true se usati
//   overlay(ctx, frame, palette): i suoi segni sulla tela trasparente sopra il grafico
// Un'interazione nuova e' un plugin nuovo: il controllore non cambia.
const { boxView, inPlot, panView, pixelAt, valueAt, zoomView } = kitView$;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Zoom and panning: ctrl (or cmd) + wheel and two fingers zoom about the
 * pointer; a drag selects the rectangle to enlarge, or moves the view once
 * it is enlarged (with shift it always selects); a double click and the
 * keys 0 or Escape go back to the whole chart; + and - zoom, the arrows
 * move. A plain wheel scrolls the page, and the chart says (event 'hint')
 * how to zoom instead. On a canvas where dragging already means something
 * (a point to move, a curve to draw) `drag: false` leaves the drag to it,
 * and `panKeys: 'shift'` moves the view only with shift + arrows, when the
 * arrows are taken too.
 */
function zoomPan({ drag = true, panKeys = 'arrows' } = {}) {
  let chart = null;
  let mode = null; // 'pan' or 'box' during a drag
  let box = null;
  let last = null;
  return {
    name: 'zoomPan',
    install(c) {
      chart = c;
    },
    hover(p) {
      const f = chart.getFrame();
      if (!drag || !inPlot(f, p.x, p.y)) return '';
      return chart.isZoomed() && !p.shift ? 'grab' : 'zoom-in';
    },
    pointerDown(p) {
      const f = chart.getFrame();
      if (!drag || !f || p.pointerType === 'touch' || !inPlot(f, p.x, p.y)) return false;
      if (chart.isZoomed() && !p.shift) {
        mode = 'pan';
        last = p;
        chart.setCursor('grabbing');
        return true;
      }
      mode = 'box';
      box = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      return true;
    },
    pointerMove(p) {
      const f = chart.getFrame();
      if (!f) return;
      if (mode === 'pan') {
        chart.setView(panView(chart.getView(), f, chart.getFullView(), p.x - last.x, p.y - last.y));
        last = p;
      } else if (mode === 'box') {
        box.x1 = clamp(p.x, f.plot.x, f.plot.x + f.plot.w);
        box.y1 = clamp(p.y, f.plot.y, f.plot.y + f.plot.h);
        chart.requestOverlay();
      }
    },
    pointerUp() {
      const f = chart.getFrame();
      if (mode === 'box' && box && f) {
        const wide = Math.abs(box.x1 - box.x0) > 6 && f.zoom !== 'y';
        const tall = Math.abs(box.y1 - box.y0) > 6 && f.zoom !== 'x';
        if (wide || tall) {
          const { plot } = f;
          // a thin selection enlarges one axis only, the other one stays as it is
          const x0 = wide ? box.x0 : plot.x;
          const x1 = wide ? box.x1 : plot.x + plot.w;
          const y0 = tall ? box.y0 : plot.y;
          const y1 = tall ? box.y1 : plot.y + plot.h;
          const next = boxView(chart.getView(), f, chart.getFullView(), x0, y0, x1, y1);
          const view = chart.getView();
          chart.setView({ x: wide ? next && next.x : view && view.x, y: tall ? next && next.y : view && view.y });
        }
      }
      mode = null;
      box = null;
      chart.requestOverlay();
      chart.setCursor('');
    },
    doubleClick() {
      if (!chart.isZoomed()) return false;
      chart.resetView();
      return true;
    },
    wheel(p, w) {
      const f = chart.getFrame();
      if (!f || !inPlot(f, p.x, p.y)) return false;
      if (!w.ctrl) {
        chart.emit('hint');
        return false;
      }
      chart.setView(zoomView(chart.getView(), f, chart.getFullView(), p.x, p.y, Math.exp(-w.deltaY * 0.0025)));
      return true;
    },
    pinch(g) {
      const f = chart.getFrame();
      if (!f) return false;
      const zoomed = zoomView(chart.getView(), f, chart.getFullView(), g.x, g.y, g.scale);
      chart.setView(zoomed ? panView(zoomed, f, chart.getFullView(), g.dx, g.dy) : null);
      return true;
    },
    key(e) {
      const f = chart.getFrame();
      if (!f) return false;
      if (e.key === '+' || e.key === '=') {
        chart.zoomBy(1.5);
        return true;
      }
      if (e.key === '-' || e.key === '_') {
        if (!chart.isZoomed()) return false;
        chart.zoomBy(1 / 1.5);
        return true;
      }
      if (e.key === '0' || e.key === 'Escape') {
        if (!chart.isZoomed()) return false;
        chart.resetView();
        return true;
      }
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!step || !chart.isZoomed() || (panKeys === 'shift' && !e.shiftKey)) return false;
      chart.setView(panView(chart.getView(), f, chart.getFullView(), -step[0] * f.plot.w * 0.1, -step[1] * f.plot.h * 0.1));
      return true;
    },
    overlay(ctx, f, pal) {
      if (mode !== 'box' || !box) return;
      const yOnly = f.zoom === 'y';
      const xOnly = f.zoom === 'x';
      const x = yOnly ? f.plot.x : Math.min(box.x0, box.x1);
      const w = yOnly ? f.plot.w : Math.abs(box.x1 - box.x0);
      const y = xOnly ? f.plot.y : Math.min(box.y0, box.y1);
      const h = xOnly ? f.plot.h : Math.abs(box.y1 - box.y0);
      ctx.fillStyle = pal.highlight;
      ctx.globalAlpha = 0.1;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + 0.5, y + 0.5, w, h);
      ctx.setLineDash([]);
    },
  };
}

/**
 * Lines to drag on the chart, bound to the parameters of its spec: specs
 * [{ id, axis: 'x' (a vertical line) or 'y' (a horizontal one), value,
 * min, max, step?, values? (the allowed ones), label? }], in the units of
 * the axes. onChange(id, value) receives the new value while dragging; the
 * line itself moves when the spec gives the new value back (setSpecs).
 */
function handles({ onChange, onEnd = null }) {
  let chart = null;
  let specs = [];
  let grabbed = null;
  const where = (f, spec) => {
    const at = spec.axis === 'x' ? pixelAt(f, spec.value, null).x : pixelAt(f, null, spec.value).y;
    if (at === null || !Number.isFinite(at)) return null;
    const inside = spec.axis === 'x' ? at >= f.plot.x - 1 && at <= f.plot.x + f.plot.w + 1 : at >= f.plot.y - 1 && at <= f.plot.y + f.plot.h + 1;
    return inside ? at : null;
  };
  const near = (p) => {
    const f = chart && chart.getFrame();
    if (!f || !inPlot(f, p.x, p.y, 8)) return null;
    const reach = p.pointerType === 'touch' ? 14 : 7;
    let best = null;
    let distance = reach;
    for (const spec of specs) {
      const at = where(f, spec);
      if (at === null) continue;
      const d = Math.abs((spec.axis === 'x' ? p.x : p.y) - at);
      if (d <= distance) {
        best = spec;
        distance = d;
      }
    }
    return best;
  };
  const snap = (spec, v) => {
    if (spec.values && spec.values.length) {
      // on a logarithmic axis the nearest value is the nearest in the logarithms, as the eye sees it
      const f = chart && chart.getFrame();
      const axis = f && f[spec.axis];
      const t = axis && axis.log ? (u) => Math.log10(u) : (u) => u;
      return spec.values.reduce((a, b) => (Math.abs(t(b) - t(v)) < Math.abs(t(a) - t(v)) ? b : a));
    }
    let out = clamp(v, spec.min ?? -Infinity, spec.max ?? Infinity);
    if (spec.step) out = Math.round(out / spec.step) * spec.step;
    return Number(out.toPrecision(12));
  };
  return {
    name: 'handles',
    install(c) {
      chart = c;
    },
    setSpecs(next) {
      specs = next || [];
      if (chart) chart.requestOverlay();
    },
    hover(p) {
      const spec = near(p);
      if (!spec) return '';
      return spec.axis === 'x' ? 'ew-resize' : 'ns-resize';
    },
    pointerDown(p) {
      grabbed = near(p);
      if (!grabbed) return false;
      chart.setCursor(grabbed.axis === 'x' ? 'ew-resize' : 'ns-resize');
      return true;
    },
    pointerMove(p) {
      const f = chart.getFrame();
      if (!grabbed || !f) return;
      const v = valueAt(f, p.x, p.y)[grabbed.axis];
      if (v === null || !Number.isFinite(v)) return;
      const next = snap(grabbed, v);
      if (next !== grabbed.value) {
        grabbed = { ...grabbed, value: next };
        onChange(grabbed.id, next);
      }
    },
    pointerUp() {
      if (grabbed && onEnd) onEnd(grabbed.id);
      grabbed = null;
      chart.setCursor('');
    },
    overlay(ctx, f, pal) {
      for (const spec of specs) {
        const at = where(f, spec);
        if (at === null) continue;
        const active = grabbed && grabbed.id === spec.id;
        ctx.strokeStyle = pal.highlight;
        ctx.fillStyle = pal.highlight;
        ctx.lineWidth = active ? 2.5 : 1.8;
        ctx.beginPath();
        if (spec.axis === 'x') {
          ctx.moveTo(at, f.plot.y);
          ctx.lineTo(at, f.plot.y + f.plot.h);
        } else {
          ctx.moveTo(f.plot.x, at);
          ctx.lineTo(f.plot.x + f.plot.w, at);
        }
        ctx.stroke();
        // the knob to grab, with the label beside it: at the left of a horizontal line, away from
        // the zoom buttons in the top right corner, and at the top of a vertical one, above the bars
        // (at its bottom when the line runs under the zoom buttons)
        const low = spec.axis === 'x' && at > f.plot.x + f.plot.w - 96;
        const kx = spec.axis === 'x' ? at : f.plot.x + 9;
        let ky = at;
        if (spec.axis === 'x') ky = low ? f.plot.y + f.plot.h - 9 : f.plot.y + 9;
        ctx.beginPath();
        ctx.arc(kx, ky, active ? 7 : 6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = pal.background;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (spec.label) {
          ctx.font = '11px sans-serif';
          ctx.fillStyle = pal.text;
          const right = spec.axis === 'x' && at > f.plot.x + f.plot.w * 0.7;
          ctx.textAlign = right ? 'right' : 'left';
          const tx = spec.axis === 'x' ? at + (right ? -10 : 10) : kx + 11;
          // above the line, or below it when the line is at the top of the plot
          let ty = spec.axis === 'x' ? ky + 4 : at - 7;
          if (spec.axis === 'y' && at - f.plot.y < 16) ty = at + 15;
          ctx.fillText(spec.label, tx, ty);
        }
      }
    },
  };
}

return { zoomPan, handles };
})();

var kitPlayer$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitPlayer.js
// Il lettore delle animazioni: un tempo t da 0 a frames - 1 che avanza a
// una certa velocita', con avvio, pausa, un passo avanti o indietro e un
// punto qualsiasi. Non sa niente di grafici: a ogni passo chiama
// onFrame(t), e chi lo usa ridisegna. All'inizio sta sull'ultimo passo, cosi'
// chi non preme Avvia vede il grafico completo, e non parte mai da solo:
// rispetta anche chi ha chiesto meno movimento.

const requestFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(() => fn(Date.now()), 16));
const cancelFrame = (id) => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id));

/**
 * A player of `frames` steps, one every `ms` milliseconds at speed 1.
 * onFrame(t) draws step t; onChange(state) tells the interface { t,
 * frames, playing, speed }. Returns { play, pause, toggle, step, seek,
 * setSpeed, setFrames, setMs, state, destroy }.
 */
function createPlayer({ frames = 1, ms: stepMs = 60, loop = false, onFrame, onChange = null }) {
  let ms = stepMs;
  let count = Math.max(1, frames);
  let t = count - 1;
  let playing = false;
  let speed = 1;
  let request = 0;
  let last = 0;
  let elapsed = 0;
  const state = () => ({ t, frames: count, playing, speed });
  const notify = () => {
    if (onChange) onChange(state());
  };
  const tick = (now) => {
    if (!playing) return;
    if (!last) last = now;
    elapsed += (now - last) * speed;
    last = now;
    let moved = false;
    while (elapsed >= ms && playing) {
      elapsed -= ms;
      if (t < count - 1) {
        t += 1;
        moved = true;
      } else if (loop) {
        t = 0;
        moved = true;
      } else {
        playing = false;
      }
    }
    if (moved) onFrame(t);
    notify();
    if (playing) request = requestFrame(tick);
  };
  const api = {
    play() {
      if (playing || count < 2) return;
      // at the end, play starts again from the beginning
      if (t >= count - 1) {
        t = 0;
        onFrame(t);
      }
      playing = true;
      last = 0;
      elapsed = 0;
      request = requestFrame(tick);
      notify();
    },
    pause() {
      if (!playing) return;
      playing = false;
      cancelFrame(request);
      notify();
    },
    toggle() {
      if (playing) api.pause();
      else api.play();
    },
    step(by = 1) {
      api.pause();
      const next = Math.min(count - 1, Math.max(0, t + by));
      if (next !== t) {
        t = next;
        onFrame(t);
      }
      notify();
    },
    seek(at) {
      const next = Math.min(count - 1, Math.max(0, Math.round(at)));
      if (next !== t) {
        t = next;
        onFrame(t);
      }
      notify();
    },
    setSpeed(next) {
      speed = next;
      notify();
    },
    /** A new number of steps (the parameters changed): when stopped, the player goes to the end, where the chart is complete. */
    setFrames(next) {
      count = Math.max(1, next);
      if (!playing || t > count - 1) t = count - 1;
      notify();
    },
    /** Another length of a step, in milliseconds at speed 1 (a new animation). */
    setMs(next) {
      ms = Math.max(1, next);
    },
    state,
    destroy() {
      playing = false;
      cancelFrame(request);
    },
  };
  return api;
}

return { createPlayer };
})();

var kitSpec$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitSpec.js
// I comandi di una sezione e il suo modello: i parametri che i comandi
// cambiano e, quando una simulazione dipende da loro, il suo risultato. Il
// modello e' della sezione, non del grafico: grafici e tabelle della stessa
// sezione leggono gli stessi parametri e la stessa simulazione, e non
// possono raccontare cose diverse. Non sa niente di React ne' del DOM: la
// pagina lo usa con useModel.js, il programma scaricabile direttamente.
//
//   control = { key, kind: 'slider', values: [...], label(value) }
//           | { key, kind: 'choice', options: [[value, name], ...], label }
//           | { key, kind: 'toggle', label }
//           | { kind: 'action', label, run(params) -> params }
// Le etichette sono gia' nella lingua della pagina; il modello tiene solo i
// parametri, che non dipendono dalla lingua.

/** The position of a slider: the index of the value closest to the parameter. */
function sliderIndex(control, params) {
  const v = params[control.key];
  let best = 0;
  control.values.forEach((x, i) => {
    if (Math.abs(x - v) < Math.abs(control.values[best] - v)) best = i;
  });
  return best;
}

/** The parameters after a control is used: a slider gives the index of its value, a choice its value, a toggle true or false, an action nothing. */
function applyControl(control, params, input) {
  if (control.kind === 'slider') return { ...params, [control.key]: control.values[input] };
  if (control.kind === 'choice') return { ...params, [control.key]: input };
  if (control.kind === 'toggle') return { ...params, [control.key]: !!input };
  if (control.kind === 'action') return control.run(params);
  return params;
}

const keyOf = (params) => JSON.stringify(params);
const KEPT = 6;

/**
 * The state of a section with controls: { params, sim, pending, error }.
 *   params            the parameters at the start
 *   simulate(params)  optional: the steps (a generator) of a simulation, whose return value is its result
 *   simKey(params)    which parameters the simulation depends on (default: all of them)
 *   runner            the library's runStepsAsync: the simulation runs in slices of a few milliseconds
 * While a simulation runs, `sim` stays the last result (so nothing goes
 * blank) and `pending` is true; the results of the last parameters seen
 * are kept, and a simulation nobody wants any more stops between two slices.
 * Returns { get, setParams, provide, subscribe, destroy }.
 */
function createModel({ params, simulate = null, simKey = keyOf, runner = null }) {
  let state = { params: { ...params }, sim: null, pending: false, error: null };
  const cache = new Map();
  const listeners = new Set();
  let job = null;
  const set = (patch) => {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn());
  };
  const remember = (key, value) => {
    cache.delete(key);
    cache.set(key, value);
    while (cache.size > KEPT) cache.delete(cache.keys().next().value);
  };
  const run = (p) => {
    if (!simulate) return;
    const key = simKey(p);
    if (cache.has(key)) {
      if (job) job.cancel();
      job = null;
      set({ sim: cache.get(key), pending: false, error: null });
      return;
    }
    if (job && job.key === key) return;
    if (job) job.cancel();
    if (!runner) return;
    let cancelled = false;
    function* guarded() {
      const steps = simulate(p);
      let step = steps.next();
      while (!step.done) {
        if (cancelled) throw new Error('cancelled');
        yield;
        step = steps.next();
      }
      return step.value;
    }
    job = {
      key,
      cancel: () => {
        cancelled = true;
      },
    };
    set({ pending: true });
    runner(guarded).then(
      (value) => {
        if (cancelled) return;
        remember(key, value);
        job = null;
        set({ sim: value, pending: false, error: null });
      },
      (error) => {
        if (cancelled) return;
        job = null;
        set({ pending: false, error: error instanceof Error ? error.message : String(error) });
      },
    );
  };
  return {
    get: () => state,
    setParams(next) {
      set({ params: next });
      run(next);
    },
    /** A result computed elsewhere (the worker of the page) for the parameters `forParams`: used now if they are the current ones. */
    provide(value, forParams = params) {
      if (!simulate || !value) return;
      const key = simKey(forParams);
      if (!cache.has(key)) remember(key, value);
      if (simKey(state.params) === key && state.sim !== value) {
        if (job && job.key === key) {
          job.cancel();
          job = null;
        }
        set({ sim: value, pending: false, error: null });
      }
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    destroy() {
      if (job) job.cancel();
      job = null;
      listeners.clear();
    },
  };
}

return { sliderIndex, applyControl, createModel };
})();

var kitLabels$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitLabels.js
// I testi dei comandi dei grafici interattivi, uguali in ogni homework: lo
// zoom, il suggerimento, il lettore delle animazioni.

const KIT_LABELS = Object.freeze({
  it: Object.freeze({
    tools: 'Zoom del grafico',
    zoomIn: 'Ingrandisci',
    zoomOut: 'Riduci',
    reset: 'Vista intera',
    hint: 'Ctrl + rotella per ingrandire; oppure trascinate per scegliere una zona, doppio clic per tornare alla vista intera',
    touchHint: 'Due dita per ingrandire',
    player: 'Animazione',
    play: 'Avvia',
    pause: 'Pausa',
    back: 'Un passo indietro',
    forward: 'Un passo avanti',
    speed: 'Velocità',
    position: (t, n) => `Passo ${t} di ${n}`,
    pending: 'Simulazione in corso...',
  }),
  en: Object.freeze({
    tools: 'Chart zoom',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Whole chart',
    hint: 'Ctrl + wheel to zoom; or drag to pick an area, double click to go back to the whole chart',
    touchHint: 'Two fingers to zoom',
    player: 'Animation',
    play: 'Play',
    pause: 'Pause',
    back: 'One step back',
    forward: 'One step forward',
    speed: 'Speed',
    position: (t, n) => `Step ${t} of ${n}`,
    pending: 'Simulating...',
  }),
});

/** The labels in a language, English when it is not known. */
const kitLabels = (lang) => KIT_LABELS[lang] || KIT_LABELS.en;

return { KIT_LABELS, kitLabels };
})();

var kitReveal$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitReveal.js
// L'animazione piu' comune dei grafici degli homework: una curva disegnata
// punto per punto, al crescere della sua x (n che cresce, i giorni, i
// tentativi). Vale per i dati dei grafici a linee di ogni libreria, { x,
// series: [{ values, band?, fixed? }] }: le serie `fixed` (riferimenti,
// bande, soglie) restano intere.

/** An animation that draws a line chart point by point, as its x grows: { frames, at(t), ms }. */
function reveal(chart, ms = 110) {
  return {
    frames: chart.x.length,
    ms,
    at: (t) => ({
      ...chart,
      series: chart.series.map((s) => (s.fixed ? s : { ...s, values: s.values.map((v, i) => (i <= t ? v : null)), band: s.band ? s.band.map((b, i) => (i <= t ? b : null)) : s.band })),
    }),
  };
}

return { reveal };
})();

var kitSource$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitSource.js
// Una tela che si disegna da sola (un'animazione, un editor da trascinare)
// come grafico del kit: lo stato e i suoi comandi restano suoi, il kit le
// da' la vista (zoom e spostamento), la tela trasparente, i gesti, i
// plugin e l'etichetta sotto il puntatore. Il controllore e' lo stesso
// degli altri grafici (kitChart.js): la tela gli passa solo le sue funzioni.

const { createChart } = kitChart$;

/**
 * Makes `canvas` a chart of the kit, drawn by `source`:
 *   draw(canvas, view, width, palette)   its state as it is now, in this view (null: the whole of it)
 *   frame(view, width)                   where the plot lies and what it shows, as chartFrame of the libraries
 *   height(width)                        the height of the canvas at this width
 *   locate(x, y, view, width)            optional: what is under the pointer, { rect, text } or null
 * `options`: palette, pointerLabel (the attachPointerLabel of the library),
 * plugins (zoomPan, ...), schedule. The source asks for a new drawing with
 * chart.redraw() when its state changes. Returns the chart (kitChart.js).
 */
function createSourceChart(canvas, source, { palette, pointerLabel, plugins = [], schedule = null }) {
  const viewOf = (data) => data.view || null;
  return createChart(canvas, {
    draw: (target, data, pal) => source.draw(target, viewOf(data), data.width, pal),
    data: { view: null },
    palette,
    frame: (draw, data, width) => source.frame(viewOf(data), width),
    withView: (draw, data, view) => ({ ...data, view }),
    height: (draw, data, width) => source.height(width),
    hitTest: (draw, data, width, x, y) => (source.locate ? source.locate(x, y, viewOf(data), width) : null),
    hitAt: () => null,
    pointerLabel,
    describe: source.locate ? (hit) => hit.text : null,
    plugins,
    schedule,
  });
}

return { createSourceChart };
})();

var kitDom$ = (function () {
'use strict';

// src/pages/statistics/chartkit/kitDom.js
// L'adattatore del kit dei grafici interattivi per i programmi scaricabili:
// lo stesso grafico della pagina (ChartFigure.jsx), costruito con il DOM, senza
// React. Un grafico e' una <figure> con, dall'alto: il riquadro del canvas
// con i pulsanti dello zoom, il lettore dell'animazione, la legenda a
// pulsanti, la nota e la didascalia. I comandi di una sezione (controlsOf,
// modelControls) stanno sopra i suoi grafici e seguono il suo modello
// (kitSpec.createModel). Le classi sono quelle di style.css dei programmi.
//
// Ogni testo entra con textContent, mai come HTML.
const { createChart } = kitChart$;
const { createSourceChart } = kitSource$;
const { kitLabels } = kitLabels$;
const { createPlayer } = kitPlayer$;
const { handles: handlesPlugin, zoomPan } = kitPlugins$;
const { applyControl, createModel: makeModel, sliderIndex } = kitSpec$;

const HINT_MS = 2200;

/** The model of a section with controls (kitSpec.createModel), for the programs. */
const createModel = makeModel;
let uid = 0;

/** el('p', { class: 'note', text: '...' }, child, ...): the text always through textContent. */
function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'style') Object.assign(node.style, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/** The parts of the drawing covered by the hidden items of a legend. */
const partsOf = (items, hidden) => items.flatMap((item, i) => (hidden.has(i) ? item.parts || [] : []));

/** Hides the cells, columns and rows of a table that belong to hidden parts (data-part), and shows the others. */
function hideParts(table, parts) {
  if (!table) return;
  for (const node of table.querySelectorAll('[data-part]')) node.hidden = parts.includes(node.dataset.part);
}

/**
 * The legend of a chart: { label, color? | paletteKey?, dashed?, box?,
 * parts }. Every item is a button: pressed its parts are on screen,
 * released they are hidden; onChange(parts) receives the hidden parts.
 * `hidden`, the set of the hidden items, outlives the legend.
 */
function legend(items, onChange, hidden, palette) {
  return el(
    'ul',
    { class: 'series-legend' },
    items.map((item, i) => {
      const color = item.paletteKey ? palette[item.paletteKey] : palette.series[(item.color ?? i) % palette.series.length];
      let swatch = null;
      if (item.box) swatch = 'is-box';
      else if (item.dashed) swatch = 'is-dashed';
      const button = el(
        'button',
        {
          type: 'button',
          'aria-pressed': String(!hidden.has(i)),
          class: hidden.has(i) ? 'is-off' : null,
          onclick: () => {
            if (hidden.has(i)) hidden.delete(i);
            else hidden.add(i);
            button.setAttribute('aria-pressed', String(!hidden.has(i)));
            button.classList.toggle('is-off', hidden.has(i));
            onChange(partsOf(items, hidden));
          },
        },
        el('span', { class: swatch, 'aria-hidden': 'true', style: { borderColor: color, backgroundColor: item.box ? color : 'transparent' } }),
        item.label,
      );
      return el('li', null, button);
    }),
  );
}

/**
 * The controls of a section (kitSpec), with the classes of the programs:
 * getParams() gives the parameters, onChange(params) receives them after
 * every use. box.update() moves the controls to the current parameters
 * without rebuilding them (a slider keeps the focus while it moves).
 */
function controlsOf(controls, getParams, onChange, pendingLabel = '') {
  const id = `kitc${(uid += 1)}`;
  const actions = controls.filter((c) => c.kind === 'action');
  const pending = el('p', { class: 'kit-pending note', role: 'status', text: pendingLabel, hidden: true });
  const params = getParams();
  const blocks = controls
    .map((c, i) => {
      if (c.kind === 'slider') {
        const index = sliderIndex(c, params);
        const text = c.label(c.values[index]);
        return el(
          'div',
          { class: 'slider' },
          el('label', { for: `${id}-${c.key}`, text }),
          el('input', { id: `${id}-${c.key}`, type: 'range', min: 0, max: c.values.length - 1, step: 1, value: index, 'aria-valuetext': text, oninput: (e) => onChange(applyControl(c, getParams(), Number(e.target.value))) }),
        );
      }
      if (c.kind === 'choice') {
        return el(
          'div',
          { class: 'choices', role: 'group', 'aria-label': c.label },
          el('span', { class: 'choices-label', text: c.label }),
          c.options.map(([value, name]) => el('button', { type: 'button', class: 'btn alt', 'aria-pressed': String(params[c.key] === value), text: name, onclick: () => onChange(applyControl(c, getParams(), value)) })),
        );
      }
      if (c.kind === 'toggle') {
        return el('label', { class: 'kit-toggle' }, el('input', { type: 'checkbox', checked: !!params[c.key], onchange: (e) => onChange(applyControl(c, getParams(), e.target.checked)) }), ` ${c.label}`);
      }
      if (i !== controls.indexOf(actions[0])) return null;
      return el('p', { class: 'kit-actions' }, actions.map((a) => el('button', { type: 'button', class: 'btn alt small', text: a.label, onclick: () => onChange(applyControl(a, getParams())) })));
    })
    .filter(Boolean);
  const box = el('div', { class: 'kit-controls' }, blocks, pending);
  box.update = (busy = false) => {
    const now = getParams();
    let k = 0;
    for (const c of controls) {
      if (c.kind === 'action' && c !== actions[0]) continue;
      const block = blocks[k];
      k += 1;
      if (c.kind === 'slider') {
        const index = sliderIndex(c, now);
        const text = c.label(c.values[index]);
        block.querySelector('label').textContent = text;
        const input = block.querySelector('input');
        if (Number(input.value) !== index) input.value = String(index);
        input.setAttribute('aria-valuetext', text);
      } else if (c.kind === 'choice') {
        block.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(now[c.key] === c.options[j][0])));
      } else if (c.kind === 'toggle') {
        block.querySelector('input').checked = !!now[c.key];
      }
    }
    pending.hidden = !busy;
  };
  return box;
}

/** The controls bound to the model of a section (kitSpec.createModel): they follow it, and are released with their region (releaseFigures). */
function modelControls(model, controls, lang = 'en') {
  const box = controlsOf(controls, () => model.get().params, (next) => model.setParams(next), kitLabels(lang).pending);
  box.kitRelease = model.subscribe(() => box.update(model.get().pending));
  box.update(model.get().pending);
  return box;
}

/** The player of an animation: back, play or pause, forward, the position and the speed. */
function playerBar(id, player, labels) {
  const back = el('button', { type: 'button', class: 'btn alt small', 'aria-label': labels.back, title: labels.back, text: '‹', onclick: () => player.step(-1) });
  const play = el('button', { type: 'button', class: 'btn small kit-play', onclick: () => player.toggle() });
  const forward = el('button', { type: 'button', class: 'btn alt small', 'aria-label': labels.forward, title: labels.forward, text: '›', onclick: () => player.step(1) });
  const position = el('input', { id: `${id}-t`, class: 'kit-position', type: 'range', min: 0, step: 1, oninput: (e) => player.seek(Number(e.target.value)) });
  const where = el('span', { class: 'kit-step', 'aria-hidden': 'true' });
  const speeds = [1, 2, 4].map((s) => el('button', { type: 'button', class: 'btn alt small', text: `×${s}`, onclick: () => player.setSpeed(s) }));
  const bar = el('div', { class: 'kit-player', role: 'group', 'aria-label': labels.player }, back, play, forward, position, where, el('span', { class: 'kit-speed', role: 'group', 'aria-label': labels.speed }, speeds));
  bar.update = (state) => {
    play.textContent = state.playing ? labels.pause : labels.play;
    play.setAttribute('aria-pressed', String(state.playing));
    back.disabled = state.t <= 0;
    forward.disabled = state.t >= state.frames - 1;
    position.max = String(state.frames - 1);
    position.value = String(state.t);
    const text = labels.position(state.t + 1, state.frames);
    position.setAttribute('aria-label', text);
    position.setAttribute('aria-valuetext', text);
    where.textContent = text;
    speeds.forEach((b, i) => b.setAttribute('aria-pressed', String(state.speed === [1, 2, 4][i])));
  };
  return bar;
}

// one observer for every chart of the page: the width of each canvas, measured after layout
const sizes = typeof ResizeObserver === 'function'
  ? new ResizeObserver((entries) => {
    for (const entry of entries) {
      const width = Math.round(entry.contentRect.width);
      const figure = entry.target.closest('figure');
      if (figure && figure.kit && width > 0) figure.kit.chart.resize(width);
    }
  })
  : null;

/**
 * An interactive chart for the programs. `options`:
 *   label, draw, data, palette, lang
 *   lib (the library of the homework), schedule (the queue of the first drawings)
 *   tip (describe(hit, hidden)), link, items (the legend), keep (the set of hidden items that outlives the chart),
 *   table (the id of the linked table: the legend hides its parts too), onHide(parts) (anything else the legend hides), note, wide
 *   animation ({ frames, at(t) -> data, ms }: the chart step by step, with the player)
 *   handles ({ items, onChange(id, value) }: the lines to drag), pending (a simulation is running)
 * Returns the <figure>, with figure.kit = { chart, setData, setTip, setLabel,
 * setNote, relabel, setHidden, setAnimation, setHandles, setPending, destroy }.
 */
function createFigure(options) {
  const { label, draw, palette, lib, schedule = null, lang = 'en', items = null, note = null, link = null, table = null, wide = true } = options;
  const labels = kitLabels(lang);
  const id = `kit${(uid += 1)}`;
  const hidden = options.keep || new Set();
  let given = options.data;
  let animation = options.animation || null;
  let onHandle = options.handles ? options.handles.onChange : null;
  let t = animation ? Math.max(1, animation.frames) - 1 : 0;
  const frames = () => (animation ? Math.max(1, animation.frames) : 1);
  const dataNow = () => (animation && t < frames() - 1 ? animation.at(t) : given);

  const canvas = el('canvas', { class: 'chart', role: 'img', 'aria-label': label });
  const plot = el('div', { class: 'kit-plot' }, canvas);
  const zoomIn = el('button', { type: 'button', 'aria-label': labels.zoomIn, title: labels.zoomIn, text: '+' });
  const zoomOut = el('button', { type: 'button', 'aria-label': labels.zoomOut, title: labels.zoomOut, text: '-', disabled: true });
  const reset = el('button', { type: 'button', 'aria-label': labels.reset, title: labels.reset, text: '⤢', disabled: true });
  const tools = el('div', { class: 'kit-tools', role: 'group', 'aria-label': labels.tools, hidden: true }, zoomIn, zoomOut, reset);
  const hint = el('p', { class: 'kit-hint', 'aria-live': 'polite', text: labels.hint, hidden: true });
  const busy = el('p', { class: 'kit-busy', role: 'status', text: labels.pending, hidden: !options.pending });
  const caption = el('figcaption', { text: label });
  const noteEl = el('p', { class: 'figure-note', text: note || '', hidden: !note });

  const handles = options.handles ? handlesPlugin({ onChange: (key, value) => onHandle && onHandle(key, value) }) : null;
  const chart = createChart(canvas, {
    draw,
    data: dataNow(),
    palette,
    frame: lib.chartFrame,
    withView: lib.withView,
    height: lib.chartHeight,
    hitTest: lib.chartHitTest,
    hitAt: lib.chartHitAt,
    pointerLabel: lib.attachPointerLabel,
    describe: options.tip || null,
    link,
    hidden: items ? partsOf(items, hidden) : [],
    plugins: handles ? [handles, zoomPan()] : [zoomPan()],
    schedule,
  });
  if (handles) handles.setSpecs(options.handles.items);
  zoomIn.addEventListener('click', () => chart.zoomBy(1.5));
  zoomOut.addEventListener('click', () => chart.zoomBy(1 / 1.5));
  reset.addEventListener('click', () => chart.resetView());
  chart.on('render', ({ frame }) => {
    tools.hidden = !frame;
  });
  chart.on('view', () => {
    const zoomed = chart.isZoomed();
    tools.classList.toggle('is-zoomed', zoomed);
    zoomOut.disabled = !zoomed;
    reset.disabled = !zoomed;
  });
  let hintTimer = 0;
  chart.on('hint', () => {
    hint.hidden = false;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      hint.hidden = true;
    }, HINT_MS);
  });

  // the animation: the player starts on the last step, where the chart is complete
  let bar = null;
  const player = createPlayer({
    frames: frames(),
    ms: (animation && animation.ms) || 60,
    onFrame: (step) => {
      t = step;
      chart.setData(dataNow());
    },
    onChange: (state) => bar && bar.update(state),
  });
  bar = playerBar(id, player, labels);
  bar.hidden = !animation;
  bar.update(player.state());

  const legendEl = items
    ? legend(
      items,
      (parts) => {
        chart.setHidden(parts);
        if (table) hideParts(document.getElementById(table), parts);
        if (options.onHide) options.onHide(parts);
      },
      hidden,
      palette,
    )
    : null;
  const figure = el(
    'figure',
    { class: `${wide ? 'figure wide' : 'figure'} kit-figure${options.pending ? ' is-pending' : ''}` },
    el('div', { class: 'kit-stage' }, plot, tools, hint, busy),
    bar,
    legendEl,
    noteEl,
    caption,
  );
  figure.kit = {
    chart,
    setData(next) {
      given = next;
      chart.setData(dataNow());
    },
    setTip: (next) => chart.setDescribe(next),
    setLabel(next) {
      canvas.setAttribute('aria-label', next);
      caption.textContent = next;
    },
    setNote(next) {
      noteEl.textContent = next || '';
      noteEl.hidden = !next;
    },
    /** New labels for the buttons of the legend (the same items, in the same order). */
    relabel(next) {
      if (!legendEl) return;
      legendEl.querySelectorAll('button').forEach((button, i) => {
        if (next[i]) button.lastChild.textContent = next[i].label;
      });
    },
    setHidden: (parts) => chart.setHidden(parts),
    /** A new animation (the parameters changed): when stopped, the player goes to the end, where the chart is complete. */
    setAnimation(next) {
      animation = next || null;
      bar.hidden = !animation;
      if (animation && animation.ms) player.setMs(animation.ms);
      player.setFrames(frames());
      t = player.state().t;
      chart.setData(dataNow());
    },
    setHandles(next) {
      if (!handles || !next) return;
      onHandle = next.onChange;
      handles.setSpecs(next.items);
    },
    setPending(on) {
      busy.hidden = !on;
      figure.classList.toggle('is-pending', !!on);
      canvas.setAttribute('aria-busy', on ? 'true' : 'false');
    },
    destroy() {
      clearTimeout(hintTimer);
      if (sizes) sizes.unobserve(canvas);
      player.destroy();
      chart.destroy();
    },
  };
  if (sizes) sizes.observe(canvas);
  // the table may come after the chart: its parts are hidden once both are on the page
  if (table && hidden.size && typeof requestAnimationFrame === 'function') requestAnimationFrame(() => hideParts(document.getElementById(table), partsOf(items, hidden)));
  return figure;
}

/** Releases the charts and the controls inside a region that is about to be replaced. */
function releaseFigures(region) {
  for (const figure of region.querySelectorAll('figure.kit-figure')) if (figure.kit) figure.kit.destroy();
  for (const box of region.querySelectorAll('.kit-controls, .kit-stage')) if (box.kitRelease) box.kitRelease();
}

/**
 * A canvas that draws itself (an animation, an editor: kitSource.js) as a
 * chart of the kit, in the program: the canvas goes into a box of its own
 * (kit-plot) with the buttons of the zoom and the hint, and the controller
 * follows its width. `options`: palette, lib (the library of the homework),
 * lang, plugins (zoomPan(zoom) by default), zoom (the options of that
 * zoomPan: { drag: false } leaves the mouse and one finger to the canvas,
 * panKeys: 'shift' moves the view with shift + arrows), schedule. Returns { stage, chart }:
 * the stage takes the place of the canvas in the page, and carries
 * kitRelease (releaseFigures calls it).
 */
function createSourceStage(canvas, source, { palette, lib, lang = 'en', plugins = null, zoom = {}, schedule = null }) {
  const labels = kitLabels(lang);
  const plot = el('div', { class: 'kit-plot' }, canvas);
  const zoomIn = el('button', { type: 'button', 'aria-label': labels.zoomIn, title: labels.zoomIn, text: '+' });
  const zoomOut = el('button', { type: 'button', 'aria-label': labels.zoomOut, title: labels.zoomOut, text: '-', disabled: true });
  const reset = el('button', { type: 'button', 'aria-label': labels.reset, title: labels.reset, text: '⤢', disabled: true });
  const tools = el('div', { class: 'kit-tools', role: 'group', 'aria-label': labels.tools, hidden: true }, zoomIn, zoomOut, reset);
  const hint = el('p', { class: 'kit-hint', 'aria-live': 'polite', text: labels.hint, hidden: true });
  const stage = el('div', { class: 'kit-stage kit-source' }, plot, tools, hint);
  const chart = createSourceChart(canvas, source, { palette, pointerLabel: lib.attachPointerLabel, plugins: plugins || [zoomPan(zoom)], schedule });
  zoomIn.addEventListener('click', () => chart.zoomBy(1.5));
  zoomOut.addEventListener('click', () => chart.zoomBy(1 / 1.5));
  reset.addEventListener('click', () => chart.resetView());
  chart.on('render', ({ frame }) => {
    tools.hidden = !frame;
  });
  chart.on('view', () => {
    const zoomed = chart.isZoomed();
    tools.classList.toggle('is-zoomed', zoomed);
    zoomOut.disabled = !zoomed;
    reset.disabled = !zoomed;
  });
  let hintTimer = 0;
  chart.on('hint', () => {
    hint.hidden = false;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      hint.hidden = true;
    }, HINT_MS);
  });
  const observer = typeof ResizeObserver === 'function'
    ? new ResizeObserver((entries) => {
      const width = Math.round(entries[entries.length - 1].contentRect.width);
      if (width > 0) chart.resize(width);
    })
    : null;
  if (observer) observer.observe(canvas);
  stage.kitRelease = () => {
    clearTimeout(hintTimer);
    if (observer) observer.disconnect();
    chart.destroy();
    stage.kitRelease = null;
  };
  return { stage, chart };
}

return { createModel, partsOf, hideParts, legend, controlsOf, modelControls, createFigure, releaseFigures, createSourceStage };
})();

var view$ = (function () {
'use strict';

// src/pages/statistics/hw8/view.js
// La logica di presentazione dell'Homework #8, comune alla pagina del sito e
// al programma scaricabile: le sezioni e il loro indice, la scelta del
// dataset e i nomi delle variabili, i dati dei grafici, le legende a
// pulsanti, le etichette sotto il puntatore, i legami fra grafici e tabelle,
// le righe del riepilogo dei test. I calcoli sono in homework8.js, le parole
// in texts.js.
const hw = Homework8;

/** The sections of the page, in order, with the level of their title: the index of the page and of the program is built from here. */
const SECTIONS = [
  { id: 'hw8-assignment', key: 'assignment', level: 0 },
  { id: 'hw8-correlation', key: 'correlation', level: 0 },
  { id: 'hw8-dataset', key: 'dataset', level: 1 },
  { id: 'hw8-try-points', key: 'tryPoints', level: 2 },
  { id: 'hw8-covariance', key: 'covariance', level: 1 },
  { id: 'hw8-geometry', key: 'geometry', level: 1 },
  { id: 'hw8-limits', key: 'limits', level: 1 },
  { id: 'hw8-sampling', key: 'sampling', level: 1 },
  { id: 'hw8-try-sampling', key: 'trySampling', level: 2 },
  { id: 'hw8-ranks', key: 'ranks', level: 1 },
  { id: 'hw8-numerics', key: 'numerics', level: 1 },
  { id: 'hw8-regression', key: 'regression', level: 0 },
  { id: 'hw8-problem', key: 'problem', level: 1 },
  { id: 'hw8-solution', key: 'solution', level: 1 },
  { id: 'hw8-try-line', key: 'tryLine', level: 2 },
  { id: 'hw8-lines', key: 'lines', level: 1 },
  { id: 'hw8-try-rho', key: 'tryRho', level: 2 },
  { id: 'hw8-geometric', key: 'geometric', level: 1 },
  { id: 'hw8-explained', key: 'explained', level: 1 },
  { id: 'hw8-inference', key: 'inference', level: 1 },
  { id: 'hw8-mean', key: 'mean', level: 1 },
  { id: 'hw8-security', key: 'security', level: 0 },
  { id: 'hw8-nslkdd', key: 'nslkdd', level: 1 },
  { id: 'hw8-cpa', key: 'cpa', level: 1 },
  { id: 'hw8-try-cpa', key: 'tryCpa', level: 2 },
  { id: 'hw8-defences', key: 'defences', level: 1 },
  { id: 'hw8-checks', key: 'checks', level: 0 },
  { id: 'hw8-tests', key: 'tests', level: 0 },
  { id: 'hw8-history', key: 'history', level: 0 },
  { id: 'hw8-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index: the sections with their titles in the current language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

// ---------------------------------------------------------------------------
// Il dataset scelto
// ---------------------------------------------------------------------------

/** The choice of the page as it opens: two variables of NSL-KDD in logarithms; the other sources keep their settings. */
const DATA_DEFAULT = Object.freeze({
  source: 'nslkdd',
  rho: hw.RHOS.indexOf(hw.SIM_DEFAULT.rho),
  n: hw.SIM_SIZES.indexOf(hw.SIM_DEFAULT.n),
  draw: 0,
  x: hw.DEFAULT_NSL.x,
  y: hw.DEFAULT_NSL.y,
  cls: hw.DEFAULT_NSL.cls,
  transform: hw.DEFAULT_NSL.transform,
  set: 0,
});

/** The description of the dataset for hw.datasetPoints, from the choice of the page and the reader's points. */
function datasetChoice(choice, yours) {
  switch (choice.source) {
    case 'simulated':
      return { source: 'simulated', rho: hw.RHOS[choice.rho], n: hw.SIM_SIZES[choice.n], seed: hw.DEFAULT_SEED, draw: choice.draw };
    case 'yours':
      return { source: 'yours', xs: yours.xs, ys: yours.ys };
    case 'nslkdd':
      return { source: 'nslkdd', x: choice.x, y: choice.y, cls: choice.cls, transform: choice.transform };
    case 'anscombe':
      return { source: 'anscombe', set: choice.set };
    default:
      return { source: 'galton' };
  }
}

/** A key that changes when the points change: the charts and the slow computations are rebuilt only then. */
function datasetKey(choice, yours) {
  const c = datasetChoice(choice, yours);
  if (c.source === 'yours') return `yours|${Array.from(c.xs).join(',')}|${Array.from(c.ys).join(',')}`;
  return JSON.stringify(c);
}

/** The names of the two variables, as the axes and the texts show them. */
function datasetNames(choice, text, yoursNames = null) {
  if (choice.source === 'nslkdd') {
    const wrap = (v) => (choice.transform === 'log' ? `log10(1 + ${v})` : v);
    return { x: wrap(choice.x), y: wrap(choice.y) };
  }
  if (choice.source === 'galton') return { x: text.names.parent, y: text.names.child };
  if (choice.source === 'anscombe') return { x: 'x', y: 'y' };
  if (choice.source === 'yours' && yoursNames) return yoursNames;
  return { x: 'X', y: 'Y' };
}

/** What the dataset is, in a few words of the current language. */
function datasetLabel(choice, text) {
  const N = text.names;
  if (choice.source === 'simulated') return N.simulatedLabel(hw.SIM_SIZES[choice.n], hw.RHOS[choice.rho]);
  if (choice.source === 'yours') return N.yoursLabel;
  if (choice.source === 'anscombe') return N.anscombeLabel(['I', 'II', 'III', 'IV'][choice.set]);
  if (choice.source === 'galton') return N.galtonLabel;
  return N.nslLabel(choice.cls === 'all' ? N.allClasses : N.classes[choice.cls]);
}

// ---------------------------------------------------------------------------
// I dati dei grafici
// ---------------------------------------------------------------------------

/** Above this many points the residuals are not drawn: they would cover everything. */
const RESIDUALS_LIMIT = 2500;

const residualSegments = (xs, ys, a, b) => {
  const list = new Float64Array(4 * xs.length);
  for (let i = 0; i < xs.length; i++) list.set([xs[i], ys[i], xs[i], a + b * xs[i]], 4 * i);
  return list;
};

/**
 * The scatter of a dataset, drawn by hw.drawPlane: the points (equal ones
 * once, larger when they are many), the line of Y on X, the line of X on Y
 * (dashed), the centre (mx, my), and on request the quadrants and the
 * residuals. `groups` says which points each dot stands for (the label).
 */
function scatterData(points, m, names, { both = true, lines = true, residuals = false, quadrants = false, decimal = '.' } = {}) {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys);
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
    lines: [],
    markers: [{ x: m.meanX, y: m.meanY, color: 'text', radius: 4.5, part: 'centre' }],
  };
  if (quadrants) data.quadrants = { x: m.meanX, y: m.meanY, part: 'quadrants' };
  if (lines && m.byx !== null) data.lines.push({ a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' });
  if (both && m.bxy !== null) data.lines.push({ a: m.axy, b: m.bxy, along: 'y', color: 2, dashed: true, part: 'xy' });
  if (residuals && m.byx !== null && points.xs.length <= RESIDUALS_LIMIT) data.segments = [{ list: residualSegments(points.xs, points.ys, m.ayx, m.byx), part: 'residuals' }];
  return { data, groups };
}

/** The four sets of Anscombe on the same axes, each with its line of Y on X. */
function anscombeData(decimal = '.') {
  return [0, 1, 2, 3].map((k) => {
    const pts = hw.anscombeSet(k);
    const m = hw.bivariate(pts.xs, pts.ys);
    return {
      m,
      data: {
        x0: 2,
        x1: 21,
        y0: 2,
        y1: 14,
        xTicks: [5, 10, 15, 20],
        yTicks: [4, 8, 12],
        aspect: 0.75,
        decimal,
        points: [{ xs: pts.xs, ys: pts.ys, part: 'points', size: 4 }],
        lines: [{ a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' }],
      },
    };
  });
}

/**
 * The line of "Try it: move the line" is kept as its values, the slope b and
 * the height c at the centre (the intercept is a = c - b mx); the sliders
 * move on grids that contain the start and the minimum exactly: b in steps
 * of a fortieth of |byx| (of a quarter of sy/sx when byx is near 0), from
 * -2.5 to 2.5 times it, so that b = 0 and b = byx are on the grid; c in
 * steps of sy/20 around my, within 2.5 sy.
 */
const LINE_B_STEPS = 200;
const LINE_C_STEPS = 100;
const lineUnit = (m) => (Math.abs(m.byx) > 0.05 * (m.sdY / m.sdX) ? Math.abs(m.byx) : m.sdY / m.sdX / 4);
const lineB = (m, k) => (lineUnit(m) * (k - LINE_B_STEPS / 2)) / 40;
const lineC = (m, k) => m.meanY + (m.sdY * (k - LINE_C_STEPS / 2)) / 20;
const lineIndexB = (m, b) => Math.max(0, Math.min(LINE_B_STEPS, Math.round((40 * b) / lineUnit(m)) + LINE_B_STEPS / 2));
const lineIndexC = (m, c) => Math.max(0, Math.min(LINE_C_STEPS, Math.round((20 * (c - m.meanY)) / m.sdY) + LINE_C_STEPS / 2));
/** The line from its two values. */
const lineOf = (m, b, c) => ({ b, c, a: c - b * m.meanX });
/** The line as the section opens: horizontal through my (b = 0), where F = Syy. */
const lineStart = (m) => lineOf(m, 0, m.meanY);
/** The line of least squares: b = byx, c = my. */
const lineBest = (m) => lineOf(m, m.byx, m.meanY);

/** The data with the reader's line y = a + b x and its residuals, and the line of least squares dashed for comparison. */
function lineData(points, m, line, names, decimal = '.') {
  const { data, groups } = scatterData(points, m, names, { both: false, lines: false, decimal });
  data.lines = [
    { a: line.a, b: line.b, along: 'x', color: 'highlight', part: 'line' },
    { a: m.ayx, b: m.byx, along: 'x', color: 1, dashed: true, width: 1.5, part: 'best' },
  ];
  if (points.xs.length <= RESIDUALS_LIMIT) data.segments = [{ list: residualSegments(points.xs, points.ys, line.a, line.b), part: 'residuals', color: 'highlight', alpha: 0.55 }];
  data.markers = [];
  return { data, groups };
}

/**
 * The plane of the parameters: the level curves of F (ellipses around the
 * minimum), the one through the reader's line, the minimum and the
 * reader's (a, b). With `centred` the horizontal axis is the height at the
 * centre, a' = a + b mx, and the ellipses stand straight.
 */
function functionalData(m, line, { centred = false, decimal = '.', names = { a: 'a', b: 'b' } } = {}) {
  const levels = hw.functionalLevels(m);
  const current = hw.functionalParts(m, line.a, line.b).total;
  const curves = levels.map((v) => ({ points: hw.ellipsePoints(m, v, { centred }), color: 6, width: 1.2, part: 'levels' }));
  curves.push({ points: hw.ellipsePoints(m, current, { centred }), color: 'highlight', dashed: true, width: 1.5, part: 'current' });
  const here = centred ? [line.c, line.b] : [line.a, line.b];
  const best = centred ? [m.meanY, m.byx] : [m.ayx, m.byx];
  const all = curves.flatMap((c) => c.points).concat([here, best]);
  const axes = hw.planeAxes(all.map((p) => p[0]), all.map((p) => p[1]), { pad: 0.08 });
  return {
    ...axes,
    xName: centred ? names.centred : names.a,
    yName: names.b,
    decimal,
    curves,
    markers: [
      { x: best[0], y: best[1], color: 1, radius: 5.5, part: 'minimum' },
      { x: here[0], y: here[1], color: 'highlight', radius: 5.5, part: 'here' },
    ],
  };
}

/** The sample of "Try it: from -1 to 1": 500 points with the correlation of the slider, both lines and the diagonal. */
const RHO_POINTS = 500;
function rhoData(rhoIndex, decimal = '.') {
  const rho = hw.RHOS[rhoIndex];
  const pts = hw.bivariateNormal(RHO_POINTS, rho, hw.DEFAULT_SEED, 0);
  const m = hw.bivariate(pts.xs, pts.ys);
  const data = {
    x0: -4,
    x1: 4,
    y0: -4,
    y1: 4,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [-4, -2, 0, 2, 4],
    aspect: 0.75,
    decimal,
    points: [{ xs: pts.xs, ys: pts.ys, part: 'points' }],
    lines: [{ a: 0, b: 1, along: 'x', color: 6, dashed: true, width: 1, part: 'diagonal' }],
    markers: [{ x: m.meanX, y: m.meanY, color: 'text', radius: 4, part: 'centre' }],
  };
  if (m.byx !== null) data.lines.push({ a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' });
  if (m.bxy !== null) data.lines.push({ a: m.axy, b: m.bxy, along: 'y', color: 2, dashed: true, part: 'xy' });
  return { rho, m, data, points: pts };
}

/** The residuals e_i = y_i - ayx - byx x_i against x_i, with the line at 0. */
function residualData(points, m, names, decimal = '.') {
  const e = Float64Array.from(points.xs, (x, i) => points.ys[i] - m.ayx - m.byx * x);
  const groups = hw.groupPoints(points.xs, e);
  const axes = hw.planeAxes(points.xs, e);
  return {
    groups,
    data: {
      ...axes,
      xName: names.x,
      yName: names.residual,
      decimal,
      points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
      lines: [{ a: 0, b: 0, along: 'x', color: 1, part: 'zero' }],
    },
  };
}

/** Galton's children against their mid-parents: the two lines, the diagonal (children as tall as their parents) and the centre. */
function galtonData(names, decimal = '.') {
  const pts = hw.galtonData();
  const m = hw.bivariate(pts.xs, pts.ys);
  const groups = hw.groupPoints(pts.xs, pts.ys);
  return {
    m,
    groups,
    data: {
      x0: 60,
      x1: 76,
      y0: 60,
      y1: 76,
      xTicks: [60, 64, 68, 72, 76],
      yTicks: [60, 64, 68, 72, 76],
      aspect: 0.75,
      xName: names.parent,
      yName: names.child,
      decimal,
      points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights, part: 'points', size: 2.2 }],
      lines: [
        { a: 0, b: 1, along: 'x', color: 6, dashed: true, width: 1, part: 'diagonal' },
        { a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' },
        { a: m.axy, b: m.bxy, along: 'y', color: 2, dashed: true, part: 'xy' },
      ],
      markers: [{ x: m.meanX, y: m.meanY, color: 'text', radius: 4.5, part: 'centre' }],
    },
  };
}

/** The hosts of the regression towards the mean: the selected ones in another colour, the diagonal, the line, and where the selected are on day 1 and on day 2. */
function meanData(result, decimal = '.') {
  const m = result.model;
  return {
    x0: -4,
    x1: 4.5,
    y0: -4,
    y1: 4.5,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [-4, -2, 0, 2, 4],
    aspect: 0.75,
    decimal,
    points: [{ xs: result.xs, ys: result.ys, flags: result.selected, part: 'points', flagColor: 'highlight' }],
    lines: [
      { a: 0, b: 1, along: 'x', color: 6, dashed: true, width: 1, part: 'diagonal' },
      { a: m.ayx, b: m.byx, along: 'x', color: 1, part: 'yx' },
    ],
    markers: [
      { x: result.meanX, y: result.meanX, color: 6, radius: 6, part: 'day1' },
      { x: result.meanX, y: result.meanY, color: 3, radius: 6, part: 'day2' },
    ],
  };
}

/** The correlation matrix of NSL-KDD for drawHeatmap. */
const heatmapData = (matrix, decimal = '.') => ({ labels: hw.NSL_VARIABLES, values: matrix, decimal });

/** The 256 correlations of an attack for drawBars, with the line beyond which a correlation is not noise at the level 10^-4. */
function barsData(attack, decimal = '.') {
  const top = Math.max(0.05, ...Array.from(attack.r, Math.abs)) * 1.12;
  const band = Math.tanh(hw.normalQuantile(1 - 1e-4) / Math.sqrt(attack.N - 3));
  return { values: attack.r, accent: attack.right, second: attack.ghost, band, yMin: -top, yMax: top, yTicks: hw.niceTicks(-top, top, 5), xTicks: [0, 50, 100, 150, 200, 250], decimal };
}

/** The attack as the traces grow: the correlation of the right key, the largest wrong one and the threshold of the noise, on a logarithmic axis of the traces. */
function evolutionData(rows, decimal = '.') {
  const x = rows.map((r) => r.N);
  const z = hw.normalQuantile(1 - 1e-4);
  const threshold = x.map((n) => Math.tanh(z / Math.sqrt(n - 3)));
  const all = rows.flatMap((r) => [r.right, r.wrong]).concat(threshold);
  const yMax = Math.min(1, Math.max(...all) * 1.1);
  const yMin = Math.max(-1, Math.min(0, ...all) * 1.1);
  return {
    x,
    logX: true,
    xTicks: hw.axisTicks(x[0], x[x.length - 1], true),
    yMin,
    yMax,
    yTicks: hw.niceTicks(yMin, yMax, 5),
    decimal,
    series: [
      { values: rows.map((r) => r.right), colorIndex: 1 },
      { values: rows.map((r) => r.wrong), colorIndex: 3 },
      { values: threshold, colorIndex: 6, dashed: true },
    ],
  };
}

// ---------------------------------------------------------------------------
// Le legende: ogni voce { label, color | paletteKey, dashed?, box?, parts }
// e' un pulsante che nasconde le sue parti del disegno (`hidden` dei dati)
// ---------------------------------------------------------------------------

const legends = {
  scatter: (text, { both = true, residuals = false } = {}) =>
    [
      { label: text.legends.points, color: 0, box: true, parts: ['points'] },
      { label: text.legends.yx, color: 1, parts: ['yx'] },
      both && { label: text.legends.xy, color: 2, dashed: true, parts: ['xy'] },
      { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
      residuals && { label: text.legends.residuals, color: 6, parts: ['residuals'] },
    ].filter(Boolean),
  quadrants: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.quadrants, color: 1, box: true, parts: ['quadrants'] },
    { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
  ],
  anscombe: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.yx, color: 1, parts: ['yx'] },
  ],
  sampling: (text) => [
    { label: text.legends.simulated, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.exact, color: 2, parts: ['curve'] },
    { label: text.legends.fisher, color: 3, dashed: true, parts: ['fisher'] },
    { label: text.legends.rho, paletteKey: 'reference', dashed: true, parts: ['marker'] },
  ],
  line: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.yourLine, paletteKey: 'highlight', parts: ['line'] },
    { label: text.legends.yourResiduals, paletteKey: 'highlight', box: true, parts: ['residuals'] },
    { label: text.legends.best, color: 1, dashed: true, parts: ['best'] },
  ],
  functional: (text) => [
    { label: text.legends.levels, color: 6, parts: ['levels'] },
    { label: text.legends.currentLevel, paletteKey: 'highlight', dashed: true, parts: ['current'] },
    { label: text.legends.minimum, color: 1, box: true, parts: ['minimum'] },
    { label: text.legends.here, paletteKey: 'highlight', box: true, parts: ['here'] },
  ],
  rho: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.yx, color: 1, parts: ['yx'] },
    { label: text.legends.xy, color: 2, dashed: true, parts: ['xy'] },
    { label: text.legends.diagonal, color: 6, dashed: true, parts: ['diagonal'] },
  ],
  residuals: (text) => [
    { label: text.legends.residualPoints, color: 0, box: true, parts: ['points'] },
    { label: text.legends.zero, color: 1, parts: ['zero'] },
  ],
  galton: (text) => [
    { label: text.legends.families, color: 0, box: true, parts: ['points'] },
    { label: text.legends.childOnParent, color: 1, parts: ['yx'] },
    { label: text.legends.parentOnChild, color: 2, dashed: true, parts: ['xy'] },
    { label: text.legends.diagonal, color: 6, dashed: true, parts: ['diagonal'] },
    { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
  ],
  mean: (text) => [
    { label: text.legends.hosts, color: 0, box: true, parts: ['points'] },
    { label: text.legends.diagonal, color: 6, dashed: true, parts: ['diagonal'] },
    { label: text.legends.yx, color: 1, parts: ['yx'] },
    { label: text.legends.day1, color: 6, box: true, parts: ['day1'] },
    { label: text.legends.day2, color: 3, box: true, parts: ['day2'] },
  ],
  bars: (text) => [
    { label: text.legends.rightKey, paletteKey: 'highlight', box: true, parts: ['right'] },
    { label: text.legends.ghostKey, color: 3, box: true, parts: ['ghost'] },
    { label: text.legends.otherKeys, color: 0, box: true, parts: ['others'] },
    { label: text.legends.noise, color: 6, dashed: true, parts: ['band'] },
  ],
  evolution: (text) => [
    { label: text.legends.rightKey, color: 1, parts: ['series:0'] },
    { label: text.legends.bestWrong, color: 3, parts: ['series:1'] },
    { label: text.legends.noise, color: 6, dashed: true, parts: ['series:2'] },
  ],
};

// ---------------------------------------------------------------------------
// Le etichette sotto il puntatore: (hit, hidden) => testo, o null
// ---------------------------------------------------------------------------

const seriesOn = (hidden, i) => !hidden.includes(`series:${i}`);

const tips = {
  /** A dot of a scatter: its coordinates and how many points it stands for; the centre. */
  scatter: (groups, m, names, T) => (hit) => {
    if (hit.kind === 'marker') return T.centre(m.meanX, m.meanY);
    if (hit.set !== 0) return null;
    return T.point(names, groups.xs[hit.index], groups.ys[hit.index], groups.weights[hit.index]);
  },
  anscombe: (k, T) => (hit) => {
    const pts = hw.anscombeSet(k);
    return hit.set === 0 ? T.point({ x: 'x', y: 'y' }, pts.xs[hit.index], pts.ys[hit.index], 1) : null;
  },
  sampling: (chart, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.samplingBar(b.from, b.to, b.count, b.count / chart.total) : null;
  },
  functional: (m, line, centred, T) => (hit) => {
    if (hit.kind !== 'marker') return null;
    if (hit.index === 0) return T.minimum(m.ayx, m.byx, hw.functionalParts(m, m.ayx, m.byx).total);
    return T.here(line.a, line.b, hw.functionalParts(m, line.a, line.b).total, centred ? line.c : null);
  },
  rho: (points, T) => (hit) => (hit.set === 0 ? T.point({ x: 'X', y: 'Y' }, points.xs[hit.index], points.ys[hit.index], 1) : null),
  residuals: (groups, names, T) => (hit) => (hit.set === 0 ? T.residual(names.x, groups.xs[hit.index], groups.ys[hit.index], groups.weights[hit.index]) : null),
  galton: (groups, m, names, T) => (hit) => {
    if (hit.kind === 'marker') return T.centre(m.meanX, m.meanY);
    return T.family(groups.xs[hit.index], groups.ys[hit.index], groups.weights[hit.index], m.ayx + m.byx * groups.xs[hit.index]);
  },
  mean: (result, T) => (hit) => {
    if (hit.kind === 'marker') return hit.index === 0 ? T.day1(result.meanX) : T.day2(result.meanY, result.predicted);
    return T.host(hit.index + 1, result.xs[hit.index], result.ys[hit.index], !!result.selected[hit.index]);
  },
  heatmap: (matrix, T) => (hit) => {
    const v = matrix[hit.row][hit.col];
    return T.cell(hw.NSL_VARIABLES[hit.row], hw.NSL_VARIABLES[hit.col], v);
  },
  bars: (attack, T) => (hit) => T.guess(hit.index, attack.r[hit.index], attack.slope[hit.index], hit.index === attack.right),
  evolution: (rows, T) => (hit, hidden = []) => {
    const r = rows[hit.index];
    return T.evolution(r.N, seriesOn(hidden, 0) ? r.right : null, seriesOn(hidden, 1) ? r.wrong : null, r.wrongKey, r.rank);
  },
};

// ---------------------------------------------------------------------------
// Tabelle legate ai grafici
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
const LINKED_TABLES = Object.freeze({
  pairs: 'hw8-pairs-table',
  evolution: 'hw8-evolution-table',
});

const tableById = (id) => () => document.getElementById(id);

const links = {
  /** The strongest pairs of NSL-KDD: a row is a cell of the matrix (and its mirror), a cell is a row when the pair is in the table. */
  pairs: (pairs) =>
    Object.freeze({
      table: tableById(LINKED_TABLES.pairs),
      row: (hit) => pairs.findIndex((p) => (p.i === hit.row && p.j === hit.col) || (p.i === hit.col && p.j === hit.row)),
      point: (row) => pairs[row].i * hw.NSL_VARIABLES.length + pairs[row].j,
    }),
  evolution: Object.freeze({ table: tableById(LINKED_TABLES.evolution), row: (hit) => hit.index, point: (row) => row }),
};

// ---------------------------------------------------------------------------
// I valori iniziali degli esempi interattivi
// ---------------------------------------------------------------------------

/** "Try it: from -1 to 1" as it opens: rho = 0, the case of the blackboard, the two lines at right angles. */
const RHO_DEFAULT = hw.RHOS.indexOf(0);

/** The experiment on the law of r as it opens. */
const SAMPLING_START = Object.freeze({ n: hw.SAMPLING_SIZES.indexOf(hw.SAMPLING_DEFAULT.n), rho: hw.SAMPLING_RHOS.indexOf(hw.SAMPLING_DEFAULT.rho), B: hw.SAMPLING_COUNTS.indexOf(hw.SAMPLING_DEFAULT.B) });

/** How many samples a slice of the experiment runs before the page draws again. */
const samplingSlice = (n) => Math.max(20, Math.round(20000 / n));

/** The regression towards the mean as it opens. */
const MEAN_START = hw.MEAN_RHOS.indexOf(hw.MEAN_DEFAULT.rho);

/** The attack as it opens: sigma, the traces (an index of CPA_SIZES), the byte, the target. */
const CPA_START = Object.freeze({ sigma: hw.CPA_NOISES.indexOf(hw.CPA_DEFAULT.sigma), N: hw.CPA_SIZES.indexOf(hw.CPA_DEFAULT.N), byte: 0, target: hw.CPA_DEFAULT.target });

/** The matrix of NSL-KDD as it opens. */
const MATRIX_START = Object.freeze({ method: 'pearson', cls: 'all', transform: 'none' });

// ---------------------------------------------------------------------------
// Le tabelle: la media geometrica su tutti i dataset, le correlazioni di
// rango, la cancellazione, il riepilogo dei test
// ---------------------------------------------------------------------------

/** The datasets of the table of 2.4 besides the one chosen: the four of Anscombe, Galton, three pairs of NSL-KDD, a simulated sample with rho = 0. */
const IDENTITY_DATASETS = Object.freeze([
  { key: 'anscombe1', choice: { source: 'anscombe', set: 0 } },
  { key: 'anscombe2', choice: { source: 'anscombe', set: 1 } },
  { key: 'anscombe3', choice: { source: 'anscombe', set: 2 } },
  { key: 'anscombe4', choice: { source: 'anscombe', set: 3 } },
  { key: 'galton', choice: { source: 'galton' } },
  { key: 'nslBytes', choice: { source: 'nslkdd', x: 'src_bytes', y: 'dst_bytes', cls: 'all', transform: 'none' } },
  { key: 'nslSerror', choice: { source: 'nslkdd', x: 'serror_rate', y: 'srv_serror_rate', cls: 'all', transform: 'none' } },
  { key: 'nslSame', choice: { source: 'nslkdd', x: 'same_srv_rate', y: 'diff_srv_rate', cls: 'all', transform: 'none' } },
  { key: 'simulatedZero', choice: { source: 'simulated', rho: 0, n: 1000, seed: hw.DEFAULT_SEED, draw: 0 } },
  { key: 'simulatedLine', choice: { source: 'simulated', rho: -1, n: 50, seed: hw.DEFAULT_SEED, draw: 0 } },
]);

/** One row of the table of the geometric mean: the two slopes, their geometric mean with the sign, r, the difference in units in the last place, and the exact check. */
function identityRow(points) {
  const m = hw.bivariate(points.xs, points.ys);
  if (m.r === null) return null;
  const e = hw.exactCheck(points.xs, points.ys);
  return { n: m.n, byx: m.byx, bxy: m.bxy, gm: m.gm, r: m.r, ulps: hw.ulpDistance(m.gm, m.r), exact: e.ok ? e.equal : null, text: e.ok ? e.text : null, digits: e.ok ? e.digits : null, rUlps: e.ok ? hw.ulpDistance(m.r, e.rDouble) : null };
}

/** The table of 2.4, computed once: the datasets of the page that do not depend on the reader. */
function identityRows() {
  return IDENTITY_DATASETS.map((d) => ({ key: d.key, ...identityRow(hw.datasetPoints(d.choice)) }));
}

/** The table of the rank correlations: Pearson, Spearman and Kendall on the same pairs. */
const RANK_DATASETS = Object.freeze(IDENTITY_DATASETS.filter((d) => d.key !== 'simulatedLine'));
function rankRows() {
  return RANK_DATASETS.map((d) => {
    const pts = hw.datasetPoints(d.choice);
    const m = hw.bivariate(pts.xs, pts.ys);
    const s = hw.spearman(pts.xs, pts.ys);
    const k = hw.kendall(pts.xs, pts.ys);
    return { key: d.key, n: m.n, r: m.r, rho: s.rho, tau: k.tau, p: m.p, log10p: m.log10p, sp: s.p, spLog10p: s.log10p, kp: k.p, kLog10p: k.log10p };
  });
}

/** The table of the cancellation: one row per offset. */
const cancellationRows = () => hw.OFFSETS.map((_, k) => hw.cancellationRow(k));

/**
 * The rows of the summary of the tests: { key, statistic, value, p,
 * log10p, reject, expected }, `expected` being 'reject', 'accept' or
 * 'depends'.
 */
function testRows({ m, sampling, identity, ranks, cpa }) {
  const rows = [];
  const add = (key, statistic, value, p, log10p, expected, extra = {}) => rows.push({ key, statistic, value, p, log10p, reject: p < hw.SIGNIFICANCE, expected, ...extra });
  if (m && m.r !== null) add('chosen', 't', m.t, m.p, m.log10p, 'depends');
  const byKey = Object.fromEntries(ranks.map((r) => [r.key, r]));
  for (const key of ['anscombe1', 'anscombe4', 'galton', 'nslBytes', 'simulatedZero']) {
    const r = byKey[key];
    add(key, 'r', r.r, r.p, r.log10p, key === 'simulatedZero' ? 'accept' : 'reject');
  }
  add('nslSpearman', 'rho_s', byKey.nslBytes.rho, byKey.nslBytes.sp, byKey.nslBytes.spLog10p, 'reject');
  add('anscombe4Kendall', 'tau', byKey.anscombe4.tau, byKey.anscombe4.kp, byKey.anscombe4.kLog10p, 'depends');
  if (sampling) {
    const share = sampling.rejected / sampling.B;
    rows.push({ key: 'sampling', statistic: 'share', value: share, p: null, log10p: null, reject: null, expected: sampling.rho === 0 ? 'size' : 'power', sampling });
  }
  if (identity) rows.push({ key: 'identity', statistic: 'exact', value: identity.filter((r) => r.exact).length, p: null, log10p: null, reject: null, expected: 'identity', total: identity.length });
  if (cpa) rows.push({ key: 'cpa', statistic: 'rank', value: cpa.rank, p: null, log10p: null, reject: null, expected: 'cpa', cpa });
  return rows;
}

// ---------------------------------------------------------------------------
// Disegno a fette
// ---------------------------------------------------------------------------

// Quando arrivano i risultati molti grafici vanno disegnati insieme: si
// disegnano qualcuno per fotogramma, entro pochi millisecondi, cosi' la
// pagina continua a rispondere.
const frameJobs = [];
let frameRequested = false;

function runFrameJobs() {
  const start = Date.now();
  while (frameJobs.length && Date.now() - start < 8) frameJobs.shift()();
  frameRequested = frameJobs.length > 0;
  if (frameRequested) requestAnimationFrame(runFrameJobs);
}

/** Draws a chart at the next free moment: a few per frame, within 8 milliseconds. */
function scheduleFrameJob(job) {
  frameJobs.push(job);
  if (!frameRequested) {
    frameRequested = true;
    requestAnimationFrame(runFrameJobs);
  }
}

// ---------------------------------------------------------------------------
// I numeri che i testi citano
// ---------------------------------------------------------------------------

/** A p-value as mantissa and power of ten, from its base-10 logarithm: readable also below 10^-308, where p itself is 0. */
function pParts(p, log10p) {
  if (!Number.isFinite(log10p)) return { m: 0, e: 0 };
  const e = Math.floor(log10p);
  let m = 10 ** (log10p - e);
  if (m >= 9.995) return { m: 1, e: e + 1 };
  m = Math.round(m * 100) / 100;
  return { m, e };
}

/** The share of Sxy that every quadrant around the centre brings: the points and the sum of their products (x - mx)(y - my). */
function quadrantSums(points, m) {
  const out = { upRight: { count: 0, sum: 0 }, downLeft: { count: 0, sum: 0 }, upLeft: { count: 0, sum: 0 }, downRight: { count: 0, sum: 0 }, axes: { count: 0, sum: 0 } };
  for (let i = 0; i < points.xs.length; i++) {
    const u = points.xs[i] - m.meanX;
    const v = points.ys[i] - m.meanY;
    let key = 'axes';
    if (u > 0 && v > 0) key = 'upRight';
    else if (u < 0 && v < 0) key = 'downLeft';
    else if (u < 0 && v > 0) key = 'upLeft';
    else if (u > 0 && v < 0) key = 'downRight';
    out[key].count += 1;
    out[key].sum += u * v;
  }
  return out;
}

/** The angle between the two regression lines, in degrees: tan theta = (1 - r^2)/|r| sx sy/(sx^2 + sy^2), 90 for r = 0. */
function linesAngle(m) {
  if (m.r === null) return null;
  if (m.r === 0) return 90;
  return (Math.atan(((1 - m.r * m.r) / Math.abs(m.r)) * ((m.sdX * m.sdY) / (m.sdX * m.sdX + m.sdY * m.sdY))) * 180) / Math.PI;
}

/** The first number of traces after which the right key stays first: null if it is not first at the end. */
function stableFrom(rows) {
  let from = null;
  for (const r of rows) {
    if (r.rank === 1) {
      if (from === null) from = r.N;
    } else from = null;
  }
  return from;
}

/**
 * The fixed facts the texts quote: they depend on the data of the page, not
 * on the reader's choices. Computed once (some take a few tens of
 * milliseconds).
 */
function pageFacts() {
  const anscombe = [0, 1, 2, 3].map((k) => {
    const p = hw.anscombeSet(k);
    return hw.bivariate(p.xs, p.ys);
  });
  // Y = X^2 on -3, ..., 3: a function of X, and r = 0
  const square = (() => {
    const xs = Float64Array.from([-3, -2, -1, 0, 1, 2, 3]);
    const ys = xs.map((x) => x * x);
    return { xs, ys, r: hw.bivariate(xs, ys).r };
  })();
  const raw = hw.nslPair('src_bytes', 'dst_bytes');
  const log = hw.nslPair('src_bytes', 'dst_bytes', { transform: 'log' });
  const byClass = ['all', ...hw.CLASSES].map((cls) => {
    const p = hw.nslPair('src_bytes', 'dst_bytes', { cls, transform: 'log' });
    const m = p.xs.length >= 3 ? hw.bivariate(p.xs, p.ys) : null;
    return { cls, n: p.xs.length, r: m ? m.r : null };
  });
  const rawModel = hw.bivariate(raw.xs, raw.ys);
  const exactBytes = hw.exactCheck(raw.xs, raw.ys);
  const galton = (() => {
    const p = hw.galtonData();
    return hw.bivariate(p.xs, p.ys);
  })();
  return {
    anscombe,
    square,
    bytes: {
      n: raw.xs.length,
      max: Math.max(...raw.xs),
      r: rawModel.r,
      rLog: hw.bivariate(log.xs, log.ys).r,
      spearman: hw.spearman(raw.xs, raw.ys).rho,
      exact: exactBytes.rDouble,
      scipy: hw.SCIPY_PEARSON_BYTES,
      scipyUlps: hw.ulpDistance(hw.SCIPY_PEARSON_BYTES, exactBytes.rDouble),
      pageUlps: hw.ulpDistance(rawModel.r, exactBytes.rDouble),
      byClass,
    },
    galton,
    pairs: (hw.DATA_SOURCE.records * (hw.DATA_SOURCE.records - 1)) / 2,
    zAlpha: hw.normalQuantile(1 - 1e-4),
  };
}

return { SECTIONS, tocEntries, DATA_DEFAULT, datasetChoice, datasetKey, datasetNames, datasetLabel, RESIDUALS_LIMIT, scatterData, anscombeData, LINE_B_STEPS, LINE_C_STEPS, lineB, lineC, lineIndexB, lineIndexC, lineOf, lineStart, lineBest, lineData, functionalData, RHO_POINTS, rhoData, residualData, galtonData, meanData, heatmapData, barsData, evolutionData, legends, tips, LINKED_TABLES, links, RHO_DEFAULT, SAMPLING_START, samplingSlice, MEAN_START, CPA_START, MATRIX_START, IDENTITY_DATASETS, identityRow, identityRows, RANK_DATASETS, rankRows, cancellationRows, testRows, scheduleFrameJob, pParts, quadrantSums, linesAngle, stableFrom, pageFacts };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw8/texts.js
// I testi dell'Homework #8 in italiano e in inglese, per la pagina del sito
// e per il programma scaricabile: le due versioni dicono le stesse cose con
// le stesse parole. Ogni numero arriva dagli argomenti (i calcoli sui dati)
// o dalle costanti della libreria: nessuna frase contiene un risultato
// scritto a mano.
const { CPA_SIZES, DATA_SOURCE, EDITOR_MAX, GALTON, LIMITS, MEAN_DEFAULT, OFFSETS, SIGNIFICANCE } = Homework8;
const { RESIDUALS_LIMIT, RHO_POINTS, pParts } = view$;

/**
 * The assignment as the professor wrote it on the blackboard, item by
 * item, in English as it was written. The only change: the four items are
 * written out in full sentences only where the board abbreviates (the
 * note under it says what GA and regr stand for).
 */
const originalAssignment = () => [
  { type: 'item', text: 'Explore the concept of correlation' },
  { type: 'item', text: 'Relationship with Regression' },
  { type: 'item', text: 'Solve the regression problem functional a, b' },
  { type: 'item', text: 'Given any dataset (X, Y) compute the 2 regression lines and verify that r is equal to the GA of the regr coefficient' },
];

/** Number formatting of one language: decimal and thousands separators, the "not available" marker, the multiplication sign. */
function formatters(decimal, thousands, na, times) {
  const local = (s) => (decimal === '.' ? s : s.replace('.', decimal));
  const missing = (v) => v === null || v === undefined || Number.isNaN(v);
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  const num = (v, digits = 3) => {
    if (missing(v)) return na;
    if (v === Infinity) return '∞';
    if (v === -Infinity) return '-∞';
    const [whole, part] = Math.abs(v).toFixed(digits).split('.');
    const negative = v < 0 && Math.abs(v) >= 0.5 * 10 ** -digits;
    return `${negative ? '-' : ''}${group(whole)}${part ? `${decimal}${part}` : ''}`;
  };
  // significant digits, for numbers whose size is not known in advance (slopes, sums of squares)
  const sig = (v, digits = 4) => {
    if (missing(v)) return na;
    if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e9 || a < 1e-4) {
      const e = Math.floor(Math.log10(a));
      return `${local((v / 10 ** e).toFixed(digits - 1))} ${times} 10^${e}`;
    }
    const decimals = Math.max(0, digits - 1 - Math.floor(Math.log10(a)));
    return num(v, Math.min(decimals, 12));
  };
  return {
    decimal,
    na,
    int: (v) => (missing(v) ? na : `${v < 0 ? '-' : ''}${group(String(Math.round(Math.abs(Number(v)))))}`),
    num,
    sig,
    pct: (v, digits = 1) => (missing(v) ? na : `${local((100 * v).toFixed(digits))}%`),
    // a p-value: four decimals down to 0.001, then a power of ten, also below 10^-300 where p itself is 0
    p: (p, log10p = Math.log10(p)) => {
      if (missing(p) && missing(log10p)) return na;
      if (p >= 0.001) return local(p.toFixed(4));
      const { m, e } = pParts(p, log10p);
      return `${local(m.toFixed(2))} ${times} 10^${e}`;
    },
    plain: (v) => (missing(v) ? na : local(String(v))),
    // a byte in hexadecimal: 0x2b
    hex: (v) => `0x${v.toString(16).padStart(2, '0')}`,
    // a number exactly as computed, every digit (the double, shortest form)
    exact: (v) => (missing(v) ? na : local(String(v))),
  };
}

/** A list in words: a, b and c. */
const listOf = (items, and) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`);

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const IT = formatters(',', '.', 'n/d', '×');

/** How far a double is from another: "coincide con", "dista 2 unità dell'ultima cifra da". */
const ulpIt = (u) => (u === 0 ? 'coincide con' : `dista ${IT.int(u)} unità dell'ultima cifra da`);

const it = {
  fmt: IT,
  ui: {
    index: 'Indice',
    indexTitle: `Indice dell'homework`,
    close: 'Chiudi',
    backToTop: 'Torna su',
    computing: 'Calcolo in corso...',
    language: 'Lingua',
    error: (message) => `Il calcolo non è riuscito: ${message}`,
    yes: 'sì',
    no: 'no',
  },
  names: {
    sources: { simulated: 'Campione simulato', yours: 'I vostri punti', nslkdd: 'NSL-KDD', anscombe: 'Anscombe', galton: 'Galton' },
    classes: { normal: 'normali', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    allClasses: 'tutte le connessioni',
    transforms: { none: 'valori', log: 'log10(1 + v)' },
    parent: 'genitore medio (pollici)',
    child: 'figlio (pollici)',
    residual: 'residuo',
    simulatedLabel: (n, rho) => `${IT.int(n)} punti da una normale bivariata con ρ = ${IT.num(rho, 2)}`,
    yoursLabel: 'i vostri punti',
    anscombeLabel: (k) => `l'insieme ${k} di Anscombe`,
    galtonLabel: 'le 928 coppie genitore-figlio di Galton',
    nslLabel: (cls) => `NSL-KDD, ${cls}`,
    datasets: {
      chosen: 'Il dataset scelto',
      anscombe1: 'Anscombe I',
      anscombe2: 'Anscombe II',
      anscombe3: 'Anscombe III',
      anscombe4: 'Anscombe IV',
      galton: 'Galton',
      nslBytes: 'NSL-KDD, src_bytes e dst_bytes',
      nslSerror: 'NSL-KDD, serror_rate e srv_serror_rate',
      nslSame: 'NSL-KDD, same_srv_rate e diff_srv_rate',
      simulatedZero: 'Simulato, ρ = 0, n = 1.000',
      simulatedLine: 'Simulato, ρ = -1, n = 50: una retta',
    },
    targets: { sbox: 'uscita della S-box', xor: 'uscita di AddRoundKey' },
    methods: { pearson: 'Pearson', spearman: 'Spearman' },
    quadrants: { upRight: 'in alto a destra (+)', downLeft: 'in basso a sinistra (+)', upLeft: 'in alto a sinistra (-)', downRight: 'in basso a destra (-)', axes: 'sulle linee del centro (0)' },
  },
  sections: {
    assignment: '0. La consegna',
    correlation: '1. La correlazione',
    dataset: '1.1 Il dataset (X, Y)',
    tryPoints: 'Prova: i vostri punti',
    covariance: '1.2 Dalla covarianza a r',
    geometry: '1.3 La geometria: r è un coseno',
    limits: '1.4 Che cosa r non vede',
    sampling: '1.5 r nel campione: la legge di Fisher',
    trySampling: 'Prova: la legge di r',
    ranks: '1.6 Le correlazioni di rango',
    numerics: '1.7 Come si calcola: la cancellazione',
    regression: '2. La regressione',
    problem: '2.1 Il problema: il funzionale F(a, b)',
    solution: '2.2 La soluzione, in due modi',
    tryLine: 'Prova: muovere la retta',
    lines: '2.3 Le due rette di regressione',
    tryRho: 'Prova: da -1 a 1',
    geometric: '2.4 r è la media geometrica dei coefficienti',
    explained: '2.5 r², la varianza spiegata e i residui',
    inference: '2.6 Inferenza sulla retta',
    mean: '2.7 La regressione verso la media',
    security: '3. Nei dati di sicurezza',
    nslkdd: '3.1 NSL-KDD: le variabili che si somigliano',
    cpa: '3.2 La correlation power analysis su AES',
    tryCpa: `Prova: l'attacco`,
    defences: '3.3 Le difese, viste dalla correlazione',
    checks: '4. Verifiche',
    tests: '5. Riepilogo dei test statistici',
    history: '6. Contesto storico',
    conclusion: '7. Conclusioni',
  },
  assignment: {
    intro: [
      `La consegna chiede quattro cose: esplorare il concetto di correlazione; capirne la relazione con la regressione; risolvere il problema della regressione, cioè trovare i due parametri a e b che rendono minimo il funzionale dei minimi quadrati; e, dato un dataset (X, Y) qualsiasi, calcolare le due rette di regressione e verificare che r è la media geometrica dei due coefficienti di regressione.`,
      `La pagina segue quest'ordine. La sezione 1 costruisce la correlazione dalla covarianza (1.2), ne dà la geometria (1.3: r è il coseno di un angolo), ne mostra i limiti (1.4), la legge nel campione (1.5), le alternative di rango (1.6) e il modo giusto di calcolarla su un computer (1.7). La sezione 2 pone e risolve il problema della regressione, con le derivate e completando i quadrati (2.1, 2.2), costruisce le due rette (2.3) e verifica l'identità della consegna su tutti i dataset della pagina, anche in aritmetica esatta (2.4); seguono r² come varianza spiegata, l'inferenza sulla retta e la regressione verso la media, da cui viene la parola regressione. La sezione 3 porta tutto nella sicurezza informatica: le variabili ridondanti di NSL-KDD e la correlation power analysis, l'attacco che ricava la chiave di AES dal consumo di corrente con il coefficiente di Pearson. Chiudono le verifiche, il riepilogo dei test, il contesto storico e le conclusioni.`,
      `Il dataset (X, Y) si sceglie in 1.1 e vale per le sezioni 1 e 2: un campione simulato con la correlazione che volete, i vostri punti (da trascinare o da incollare), due colonne di NSL-KDD, uno dei quattro insiemi di Anscombe o le altezze di Galton. Tutti i numeri sono calcolati nel browser, e il programma scaricabile stampa gli stessi. I grafici si ingrandiscono (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera) e le voci delle legende sono pulsanti che nascondono le parti del disegno.`,
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: `Trascritto dalla lavagna, in inglese com'è stato scritto. GA sta per geometric average, la media geometrica; regr per regression.`,
  },
  correlation: {
    intro: `Due variabili numeriche X e Y misurate sulle stesse unità (le stesse connessioni, le stesse famiglie): la correlazione misura quanto le loro deviazioni dalla media vanno d'accordo, cioè quanto bene una retta riassume il loro legame.`,
  },
  dataset: {
    intro: `Scegliete la fonte dei dati. All'apertura sono i byte inviati e ricevuti delle ${IT.int(DATA_SOURCE.records)} connessioni di NSL-KDD, in logaritmo: sui valori grezzi poche connessioni enormi decidono tutto (lo si vede cambiando la trasformazione, e se ne parla in 1.4 e 1.6). Ogni scelta ricalcola le sezioni 1 e 2.`,
    sourceLabel: 'Fonte',
    rhoLabel: (v) => `Correlazione ρ della popolazione: ${IT.num(v, 2)}`,
    nLabel: (v) => `Punti: ${IT.int(v)}`,
    newSample: 'Altro campione',
    xLabel: 'X',
    yLabel: 'Y',
    classLabel: 'Connessioni',
    transformLabel: 'Scala',
    setLabel: 'Insieme',
    yoursNote: `I punti sono quelli del riquadro "Prova: i vostri punti", qui sotto: modificateli lì.`,
    statsTitle: (label) => `Le statistiche di ${label}`,
    statsCols: { quantity: 'Grandezza', x: 'X', y: 'Y' },
    statsRows: { n: 'Punti n', mean: 'Media', sd: 'Deviazione standard (n - 1)', min: 'Minimo', max: 'Massimo' },
    together: (m) => `Covarianza ${IT.sig(m.cov, 5)}; r = ${IT.num(m.r, 4)}, r² = ${IT.num(m.r2, 4)}.`,
    chartTitle: (names) => `${names.y} contro ${names.x}: i punti, le due rette di regressione e il centro`,
    weightsNote: 'Punti uguali sono disegnati una volta sola, con un cerchio tanto più grande quante volte compaiono.',
    constant: (name) => `${name} ha un solo valore in questi dati: la correlazione non esiste. Scegliete un'altra coppia o un'altra classe.`,
    citation: `Dati: ${DATA_SOURCE.dataset}, ${IT.int(DATA_SOURCE.records)} record. Licenza: "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below." Articolo: ${DATA_SOURCE.paper}.`,
    datasetLink: 'La pagina del dataset (UNB)',
    paperLink: `L'articolo (IEEE)`,
    variables: {
      duration: 'durata della connessione (secondi)',
      src_bytes: 'byte dal client al server',
      dst_bytes: 'byte dal server al client',
      count: 'connessioni allo stesso host negli ultimi 2 secondi',
      srv_count: 'connessioni allo stesso servizio negli ultimi 2 secondi',
      serror_rate: 'quota di quelle allo stesso host con errori SYN',
      srv_serror_rate: 'quota di quelle allo stesso servizio con errori SYN',
      rerror_rate: 'quota di quelle allo stesso host rifiutate (REJ)',
      srv_rerror_rate: 'quota di quelle allo stesso servizio rifiutate (REJ)',
      same_srv_rate: 'quota di quelle allo stesso host e allo stesso servizio',
      diff_srv_rate: 'quota di quelle allo stesso host e a servizi diversi',
      dst_host_count: 'connessioni con lo stesso indirizzo di destinazione (al massimo 255)',
      dst_host_srv_count: 'connessioni con la stessa porta di destinazione (al massimo 255)',
      dst_host_same_srv_rate: 'fra le connessioni di dst_host_count, la quota verso lo stesso servizio',
    },
    variablesTitle: 'Le 14 variabili numeriche di NSL-KDD che la pagina usa',
    variablesCols: { name: 'Variabile', meaning: 'Che cosa misura' },
    galtonSource: `Dati: ${GALTON.source}. Le altezze delle donne, madri e figlie, sono moltiplicate per 1,08, come fece Galton; le classi aperte agli estremi hanno i valori del data frame.`,
    anscombeSource: 'Dati: F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician 27(1), 1973, 17-21.',
  },
  tryPoints: {
    intro: [
      `Un clic su un punto vuoto del grafico aggiunge un punto, un punto si trascina con il mouse o con un dito, un doppio clic lo toglie (ne restano sempre almeno ${LIMITS.points[0]}, al massimo ${EDITOR_MAX}). Le due rette e i numeri si aggiornano mentre si trascina. All'apertura ci sono gli 11 punti del primo insieme di Anscombe: provate a portare un solo punto lontano dagli altri e guardate quanto cambia r.`,
      `Dalla tastiera, con il grafico selezionato: le frecce spostano il punto scelto, Pagina su e Pagina giù ne scelgono un altro, + ne aggiunge uno al centro, Canc lo toglie.`,
    ],
    canvasLabel: `I vostri punti, da trascinare: frecce per spostare il punto scelto, Pagina su e Pagina giù per sceglierne un altro, + per aggiungerne uno, Canc per toglierlo`,
    point: (i, x, y) => `Punto ${i + 1}: (${IT.plain(x)}; ${IT.plain(y)})`,
    textLabel: `Oppure scrivete o incollate i punti, uno per riga: x e y separati da una virgola, un punto e virgola, una tabulazione o uno spazio (con la virgola decimale usate il punto e virgola o lo spazio)`,
    headerLabel: 'La prima riga contiene i nomi delle colonne',
    reset: `Torna ad Anscombe I`,
    use: 'Usali come dataset della pagina',
    inUse: 'Sono il dataset della pagina',
    errors: {
      empty: 'Non ci sono punti.',
      line: (n, text) => `La riga ${n} ("${text}") non contiene due numeri.`,
      tooMany: `Al massimo ${IT.int(LIMITS.points[1])} punti.`,
      tooFew: `Servono almeno ${LIMITS.points[0]} punti.`,
      constant: 'Una delle due colonne ha un solo valore: la correlazione non esiste.',
      editor: (n) => `Nel grafico si trascinano al massimo ${EDITOR_MAX} punti: questi (${IT.int(n)}) restano solo nel testo e nei calcoli.`,
    },
    summary: (m) => `n = ${IT.int(m.n)}, r = ${IT.num(m.r, 4)}; Y su X: y = ${IT.sig(m.ayx)} + ${IT.sig(m.byx)} x; X su Y: x = ${IT.sig(m.axy)} + ${IT.sig(m.bxy)} y; segno · √(byx · bxy) = ${IT.num(m.gm, 4)}.`,
  },
  covariance: {
    paras: [
      `La covarianza è la media dei prodotti delle deviazioni: ogni punto contribuisce con (x_i - x̄)(y_i - ȳ), positivo nei due quadranti in cui X e Y stanno dalla stessa parte della loro media (in alto a destra e in basso a sinistra), negativo negli altri due. Se prevalgono i primi, la covarianza è positiva: quando X è sopra la sua media, anche Y tende a esserlo.`,
    ],
    formulas: 'Sxx = Σ (x_i - x̄)²      Syy = Σ (y_i - ȳ)²      Sxy = Σ (x_i - x̄)(y_i - ȳ)\nCov(X, Y) = Sxy / (n - 1)\nr = Sxy / √(Sxx Syy) = Cov(X, Y) / (s_X s_Y)',
    after: `La covarianza ha le unità di X per quelle di Y: cambia se si misura in byte o in kilobyte, e il suo valore da solo non dice se il legame è forte. Dividendo per le due deviazioni standard si ottiene r, un numero puro fra -1 e 1 che non cambia se X o Y vengono spostate o moltiplicate per una costante positiva (con una costante negativa cambia solo il segno). Il divisore n - 1 (o n) si semplifica: r è lo stesso con l'uno e con l'altro.`,
    chartTitle: (names) => `${names.y} contro ${names.x}: in rosso i quadranti dove il prodotto delle deviazioni è positivo, in blu dove è negativo`,
    tableTitle: 'Il contributo di ogni quadrante a Sxy',
    cols: { quadrant: 'Quadrante attorno al centro', count: 'Punti', sum: 'Somma dei prodotti', share: 'Quota di Sxy' },
    result: (m, q) => `I quadranti concordi portano ${IT.sig(q.upRight.sum + q.downLeft.sum, 5)}, quelli discordi ${IT.sig(q.upLeft.sum + q.downRight.sum, 5)}: Sxy = ${IT.sig(m.sxy, 5)}, e diviso per √(Sxx Syy) = ${IT.sig(Math.sqrt(m.sxx) * Math.sqrt(m.syy), 5)} dà r = ${IT.num(m.r, 4)}.`,
  },
  geometry: {
    paras: [
      `Mettiamo le n deviazioni in due vettori di R^n, x̃ = (x_1 - x̄, ..., x_n - x̄) e ỹ = (y_1 - ȳ, ..., y_n - ȳ). Allora Sxy è il loro prodotto scalare, √Sxx e √Syy sono le loro lunghezze, e r è il coseno dell'angolo θ fra i due vettori:`,
    ],
    formulas: 'r = (x̃ · ỹ) / (|x̃| |ỹ|) = cos θ\n|x̃ · ỹ| ≤ |x̃| |ỹ|   (Cauchy-Schwarz)   =>   -1 ≤ r ≤ 1\n|r| = 1   <=>   ỹ = b x̃   <=>   i punti stanno su una retta',
    after: [
      `Da qui vengono le proprietà di r. |r| ≤ 1 è la disuguaglianza di Cauchy-Schwarz, e |r| = 1 se e solo se i due vettori sono paralleli, cioè ỹ = b x̃: i punti stanno tutti su una retta, crescente per r = 1 e decrescente per r = -1. r = 0 vuol dire vettori ortogonali. E il quadrato del coseno dirà, in 2.5, quanta parte della lunghezza di ỹ si proietta su x̃: è la varianza spiegata dalla regressione.`,
      `Prima di misurare l'angolo si toglie la media. Senza, il coseno dipenderebbe anche da quanto i dati sono lontani dall'origine: è la cosine similarity che si usa per confrontare vettori di caratteristiche (documenti, profili di traffico), e che per questo non è la correlazione.`,
    ],
    result: (m) => `Nel dataset scelto |x̃| = ${IT.sig(m.normX, 5)}, |ỹ| = ${IT.sig(m.normY, 5)} e x̃ · ỹ = ${IT.sig(m.sxy, 5)}: cos θ = r = ${IT.num(m.r, 4)}, cioè θ = ${IT.num(m.angle, 1)}°.`,
  },
  limits: {
    intro: `r riassume una nuvola di punti in un solo numero, e un numero non può dire tutto. Cinque situazioni lo ingannano.`,
    anscombeTitle: 'Le stesse statistiche, quattro forme',
    anscombe: (f) => `Anscombe (1973) costruì quattro insiemi di 11 punti con la stessa media di X (${IT.num(f[0].meanX, 2)}) e quasi la stessa di Y (${IT.num(f[0].meanY, 2)}), la stessa varianza, lo stesso r (${IT.num(f[0].r, 3)}) e la stessa retta y = ${IT.num(f[0].ayx, 2)} + ${IT.num(f[0].byx, 3)} x. Il primo è una nuvola lineare con rumore, il secondo una curva perfetta, il terzo una retta perfetta con un punto fuori posto, il quarto una colonna di punti con la stessa x più un solo punto lontano, che da solo crea tutta la correlazione. Da qui il consiglio di Anscombe: prima di calcolare, guardare.`,
    chartTitle: (k) => `Anscombe ${['I', 'II', 'III', 'IV'][k]}`,
    tableTitle: 'Le statistiche dei quattro insiemi',
    cols: { set: 'Insieme', meanX: 'Media di X', meanY: 'Media di Y', varX: 'Varianza di X', varY: 'Varianza di Y', r: 'r', line: 'Retta di Y su X' },
    nonlinearTitle: 'Un legame che non è una retta',
    nonlinear: (f) => `Se X è simmetrica attorno a 0 e Y = X², Y è una funzione di X, il legame più stretto che esista, eppure Cov(X, X²) = E[X³] - E[X] E[X²] = 0. Sui valori -3, -2, ..., 3 viene r = ${IT.plain(f.square.r)}: esattamente zero. Correlazione nulla vuol dire assenza di legame lineare, non indipendenza. Il contrario vale: due variabili indipendenti, con varianza finita, hanno correlazione nulla.`,
    outlierTitle: 'Un punto solo',
    outlier: `Ogni punto entra in r con il prodotto delle sue deviazioni, e un punto lontano ha deviazioni grandi: può creare una correlazione che non c'è (Anscombe IV) o nasconderne una quasi perfetta (Anscombe III, dove gli altri 10 punti stanno esattamente su una retta). Nel riquadro "Prova: i vostri punti" basta trascinare un punto per vederlo.`,
    tailsTitle: 'Le code pesanti',
    tails: (b) => `I byte di NSL-KDD vanno da 0 a ${IT.int(b.max)}. Sui valori grezzi src_bytes e dst_bytes hanno r = ${IT.num(b.r, 3)}, quasi nulla. Ma in logaritmo r = ${IT.num(b.rLog, 3)}, e la correlazione di rango di Spearman sui valori grezzi è ${IT.num(b.spearman, 3)}: il legame c'è ed è forte, solo che non è lineare e poche connessioni enormi decidono la somma dei prodotti.`,
    mixTitle: 'Gruppi diversi messi insieme',
    mix: (b, classes) => `La stessa coppia, in logaritmo, classe per classe: ${listOf(b.byClass.filter((c) => c.cls !== 'all').map((c) => `${classes[c.cls]} r = ${IT.num(c.r, 3)}`), 'e')}, contro ${IT.num(b.byClass[0].r, 3)} su tutte le connessioni insieme. La correlazione di un miscuglio è più forte di quella dentro ogni gruppo, perché le classi stanno in posti diversi del piano e la retta che le unisce corre fra i loro centri. È lo stesso meccanismo del paradosso di Simpson dell'Homework #6, con le variabili numeriche.`,
    mixCols: { cls: 'Connessioni', n: 'Numero', r: 'r (in logaritmo)' },
    causeTitle: 'Correlazione non è causalità',
    cause: `Infine r non dice chi influenza chi, né se c'è una terza variabile dietro a entrambe: nelle connessioni di rete i byte inviati e ricevuti crescono insieme perché dipendono dal servizio (un trasferimento FTP, una pagina web), non perché gli uni causino gli altri. Le cautele sono quelle dell'Homework #6.`,
  },
  sampling: {
    paras: [
      `r calcolato su n punti è una variabile aleatoria: un altro campione dalla stessa popolazione darebbe un altro valore. Se i dati vengono da una normale bivariata con correlazione ρ, la sua legge è nota esattamente dal 1915 (Fisher), nella forma di Hotelling (1953) con la funzione ipergeometrica 2F1. Per ρ = 0 si semplifica in una legge beta, e da lì viene il test t; per ρ qualsiasi Fisher propose la trasformazione z, quasi normale.`,
    ],
    formulas: 'f(r) = (n - 2) Γ(n - 1) (1 - ρ²)^((n-1)/2) (1 - r²)^((n-4)/2) / (√(2π) Γ(n - 1/2) (1 - ρ r)^(n - 3/2)) · 2F1(1/2, 1/2; n - 1/2; (1 + ρ r)/2)\nρ = 0:   T = r √(n - 2) / √(1 - r²)  ha legge t di Student con n - 2 gradi di libertà\nz = atanh(r) = ½ ln((1 + r)/(1 - r))  ≈  normale con media atanh(ρ) e varianza 1/(n - 3)\nintervallo al 95% per ρ:   tanh(z ± 1,96 / √(n - 3))',
    after: (mean, n, rho) => `Tre conseguenze. La legge di r è asimmetrica quando ρ ≠ 0, tanto più quanto ρ è vicino a ±1 e n è piccolo: r non può superare 1, e la coda si allunga verso lo 0. La media di r è un po' più vicina a 0 di ρ: per n = ${IT.int(n)} e ρ = ${IT.num(rho, 2)} vale ${IT.num(mean, 4)}, calcolata integrando la densità esatta. E la z di Fisher raddrizza la legge, la rende quasi normale con una varianza che non dipende da ρ: con lei si costruiscono gli intervalli e, in 3.2, si stima quante tracce servono a un attacco.`,
    result: (m) => (m.fisher ? `Nel dataset scelto: t = ${IT.num(m.t, 3)} con ${IT.int(m.df)} gradi di libertà, p ≈ ${IT.p(m.p, m.log10p)}; l'intervallo al 95% per ρ è [${IT.num(m.fisher.lo, 4)}; ${IT.num(m.fisher.hi, 4)}].` : `Nel dataset scelto: t = ${IT.num(m.t, 3)} con ${IT.int(m.df)} gradi di libertà, p ≈ ${IT.p(m.p, m.log10p)}.`),
  },
  trySampling: {
    intro: `Scegliete n, ρ e quanti campioni, poi premete il pulsante: la pagina estrae i campioni da una normale bivariata, calcola r per ognuno e ne disegna l'istogramma, sopra la densità esatta di Fisher (verde) e quella che si avrebbe se z fosse esattamente normale (tratteggiata). Con n piccolo e ρ grande le due si separano; con n grande coincidono.`,
    nLabel: (v) => `Punti per campione n = ${IT.int(v)}`,
    rhoLabel: (v) => `ρ = ${IT.num(v, 2)}`,
    countLabel: (v) => `Campioni: ${IT.int(v)}`,
    run: 'Simula',
    running: (done, B) => `Campioni: ${IT.int(done)} su ${IT.int(B)}...`,
    chartTitle: (n, rho, B) => `r in ${IT.int(B)} campioni di ${IT.int(n)} punti con ρ = ${IT.num(rho, 2)}: istogramma, densità esatta e approssimazione di Fisher`,
    result: (run, mean) => `Su ${IT.int(run.B)} campioni la media di r è ${IT.num(run.mean, 4)} (la media esatta è ${IT.num(mean, 4)}) e la deviazione standard ${IT.num(run.sd, 4)}. L'intervallo al 95% di Fisher contiene ρ nel ${IT.pct(run.covered / run.B)} dei casi; il test t rifiuta ρ = 0 al 5% nel ${IT.pct(run.rejected / run.B)}${run.rho === 0 ? ': qui ρ = 0 è vera, quindi è la probabilità di un errore di primo tipo, attesa 5%.' : ': qui ρ = 0 è falsa, quindi è la potenza del test.'}`,
  },
  ranks: {
    paras: [
      `Quando il legame è monotono ma non lineare, o pochi valori estremi dominano, si può correlare l'ordine invece dei valori. Spearman (1904): r di Pearson calcolato sui ranghi, dove i pari merito prendono la media dei loro ranghi. Kendall (1938): la differenza fra le coppie di punti concordi (ordinate allo stesso modo in X e in Y) e quelle discordi, divisa per il numero di coppie; con i pari merito, la versione tau-b.`,
    ],
    formulas: 'ρ_s = r(rango(x), rango(y))\nτ_b = (C - D) / √((n0 - n1)(n0 - n2)),   n0 = n(n - 1)/2,   n1, n2 = coppie pari in X e in Y\nC, D = coppie concordi e discordi',
    knight: (f) => `Contare C e D coppia per coppia costa n² passi: per le ${IT.int(DATA_SOURCE.records)} connessioni sono ${IT.int(f.pairs)} coppie. La pagina usa l'algoritmo di Knight (1966): ordina i punti per X e conta le coppie discordi come le inversioni dell'ordine di Y con un merge sort, in n log n passi. I test di ρ_s e τ_b usano, come SciPy, la legge t e l'approssimazione normale con la varianza corretta per i pari merito.`,
    tableTitle: 'Pearson, Spearman e Kendall sugli stessi dati',
    cols: { dataset: 'Dati', n: 'n', r: 'r di Pearson', rho: 'ρ di Spearman', tau: 'τ_b di Kendall' },
    after: (rows) => {
      const by = Object.fromEntries(rows.map((r) => [r.key, r]));
      return `Le differenze dicono che forma ha il legame. Anscombe III ha r = ${IT.num(by.anscombe3.r, 3)} ma ρ_s = ${IT.num(by.anscombe3.rho, 3)}: a parte un punto, l'ordine è perfetto. Sui byte di NSL-KDD r = ${IT.num(by.nslBytes.r, 3)} contro ρ_s = ${IT.num(by.nslBytes.rho, 3)}; same_srv_rate e diff_srv_rate hanno r = ${IT.num(by.nslSame.r, 3)} ma ρ_s = ${IT.num(by.nslSame.rho, 3)}: un legame quasi deterministico (più connessioni vanno allo stesso servizio, meno vanno a servizi diversi) che una retta coglie solo in parte. Dove i dati sono una nuvola ellittica, come nel campione simulato e in Galton, le tre misure dicono la stessa cosa (τ è sempre più piccolo in valore assoluto: conta le coppie, non le distanze).`;
    },
  },
  numerics: {
    paras: [
      `Le formule dei libri, Sxx = Σ x² - (Σ x)²/n e simili, si calcolano in una sola passata, ma su un computer sono pericolose: quando i dati sono lontani dallo 0 i due termini sono enormi e quasi uguali, e la loro differenza conserva solo gli errori di arrotondamento. È la cancellazione catastrofica, e con i dati di sicurezza capita: un istante in secondi Unix vale circa 1,79 miliardi, in millisecondi 1,79 milioni di milioni, e il suo quadrato supera 2^53, oltre il quale i double non rappresentano più tutti gli interi.`,
      `La tabella prende il primo insieme di Anscombe e aggiunge a x una costante (r non cambia: lo dice 1.2). Tre modi di calcolare: le somme semplici in una passata; l'aggiornamento di Welford (1962), una passata che tiene le medie e i co-momenti man mano (quello che serve a un programma che legge un log o le tracce di un attacco); le due passate con le somme compensate di Neumaier e la correzione di Chan, Golub e LeVeque (1983), il metodo della pagina. L'ultima colonna è r esatto, calcolato con numeri interi di lunghezza arbitraria come in 2.4.`,
    ],
    formulas: 'una passata:  Sxy = Σ x y - (Σ x)(Σ y)/n\nWelford:  dx = x_k - x̄_(k-1),   x̄_k = x̄_(k-1) + dx/k,   C_k = C_(k-1) + dx (y_k - ȳ_k)\ndue passate:  Sxy = Σ (x - x̄)(y - ȳ) - Σ (x - x̄) Σ (y - ȳ) / n',
    tableTitle: 'r di Anscombe I con x spostato: tre metodi e il valore esatto',
    cols: { offset: 'Costante aggiunta a x', naive: 'Somme semplici', welford: 'Welford', twoPass: 'Due passate (pagina)', exact: 'Esatto' },
    offsets: ['0', '10^6', '10^8', '1,79 × 10^9 (secondi Unix)', '1,79 × 10^12 (millisecondi Unix)'],
    undefinedR: (sxx) => `non esiste (Sxx = ${IT.int(sxx)})`,
    engines: `Un ultimo dettaglio. Le quattro operazioni e la radice quadrata sono arrotondate correttamente dallo standard IEEE 754, e i calcoli della pagina sui valori grezzi danno lo stesso risultato su ogni computer. Le funzioni come Math.log10 invece lo standard ECMAScript le lascia approssimate dalla singola implementazione: due browser possono restituire double diversi nell'ultimo bit, e allora i valori in logaritmo, e le loro cifre esatte oltre la quindicesima, cambiano un poco da un motore all'altro. Per questo le verifiche confrontano i risultati con SciPy entro un errore relativo di 10^-9, e le cifre esatte solo sui dati scritti in decimale.`,
    after: (rows, b) => `Con lo spostamento dei millisecondi le somme semplici danno Sxx = ${IT.int(rows[4].naiveSxx)}, una somma di quadrati negativa, e r non esiste; Welford tiene ${IT.int(Math.floor(-Math.log10(Math.abs(rows[4].welford - rows[4].exact) / Math.abs(rows[4].exact))))} cifre giuste; le due passate danno ancora r a meno di un'unità dell'ultima cifra. Le cifre si perdono anche senza spostamenti: sui byte di NSL-KDD, dove i valori arrivano a ${IT.int(b.max)}, pearsonr di SciPy 1.17.1 dà ${IT.exact(b.scipy)}, a ${IT.int(b.scipyUlps)} unità dell'ultima cifra dal valore esatto ${IT.exact(b.exact)}; la pagina ci arriva a ${IT.int(b.pageUlps)}.`,
  },
  regression: {
    intro: `La correlazione è simmetrica: dice quanto X e Y stanno vicino a una retta, senza dire quale delle due spiega l'altra. La regressione sceglie una direzione: cerca la retta che meglio prevede Y quando si conosce X.`,
  },
  problem: {
    paras: [
      `Per ogni punto la retta y = a + b x commette un errore verticale, il residuo e_i = y_i - a - b x_i. Il problema della regressione, con il criterio dei minimi quadrati di Legendre (1805) e Gauss (1809), è trovare la coppia (a, b) che rende minima la somma dei quadrati dei residui: una funzione di due variabili, il funzionale della consegna.`,
    ],
    formulas: 'F(a, b) = Σ_(i=1..n) (y_i - a - b x_i)²          (â, b̂) = argmin F(a, b)',
    why: `Perché i quadrati: trattano allo stesso modo gli errori in eccesso e in difetto, rendono F derivabile e danno una soluzione in forma chiusa. Se gli errori sono normali, indipendenti e con la stessa varianza, minimizzare F equivale a massimizzare la verosimiglianza; e anche senza la normalità, fra gli stimatori lineari e non distorti quelli dei minimi quadrati hanno la varianza più piccola (teorema di Gauss-Markov). Il prezzo: un errore grande pesa come il suo quadrato, e un punto anomalo trascina la retta (1.4).`,
  },
  solution: {
    derivatives: `Primo modo, con le derivate. F è un polinomio di secondo grado in a e b, e nel minimo le due derivate parziali si annullano:`,
    formulasDerivatives: '∂F/∂a = -2 Σ (y_i - a - b x_i) = 0        =>   n a + (Σ x_i) b = Σ y_i\n∂F/∂b = -2 Σ x_i (y_i - a - b x_i) = 0    =>   (Σ x_i) a + (Σ x_i²) b = Σ x_i y_i',
    normal: `Sono le equazioni normali. Dalla prima, ȳ = a + b x̄: la retta passa per il centro (x̄, ȳ). Sostituendo a = ȳ - b x̄ nella seconda:`,
    formulasSolution: 'b̂ = Sxy / Sxx = r s_Y / s_X          â = ȳ - b̂ x̄',
    hessian: `È un minimo, e non un massimo o una sella: la matrice hessiana è costante, H = 2 [[n, Σ x_i], [Σ x_i, Σ x_i²]], con traccia positiva e determinante 4 (n Σ x_i² - (Σ x_i)²) = 4 n Sxx, positivo appena le x non sono tutte uguali. H è definita positiva, F è strettamente convessa e il punto stazionario è il solo minimo.`,
    square: `Secondo modo, senza derivate, completando i quadrati. Scrivendo y_i - a - b x_i = (ȳ - a - b x̄) + [(y_i - ȳ) - b (x_i - x̄)], il doppio prodotto si annulla (le deviazioni sommano a 0), e il resto si riordina in tre termini:`,
    formulasSquare: 'F(a, b) = n (ȳ - a - b x̄)²  +  Sxx (b - b̂)²  +  Syy (1 - r²)',
    squareAfter: `I primi due termini sono quadrati, quindi mai negativi, e si annullano solo per b = b̂ e a = ȳ - b̂ x̄; il terzo non dipende da (a, b). Il minimo è quindi unico e vale F_min = Syy (1 - r²): la somma dei quadrati dei residui è la variabilità di Y moltiplicata per 1 - r². È il primo legame fra regressione e correlazione: più |r| è vicino a 1, meno resta da spiegare.`,
    ellipses: (c, m) => `Le curve di livello di F sono ellissi attorno al minimo. Se x̄ è lontano da 0 rispetto a s_X sono strette e inclinate: a e b si compensano, perché alzare la pendenza e abbassare l'intercetta lascia la retta quasi ferma vicino ai dati. È il segno di un sistema mal condizionato: nel dataset scelto la matrice delle equazioni normali ha numero di condizione ${IT.sig(c.raw, 3)}. Centrando x, cioè usando come parametro l'altezza della retta nel centro, a' = a + b x̄, i due termini si separano, le ellissi si raddrizzano e il numero di condizione scende a ${IT.sig(c.centred, 3)} (il rapporto fra n = ${IT.int(m.n)} e Sxx = ${IT.sig(m.sxx, 4)}). Per questo i programmi numerici centrano i dati prima di risolvere.`,
  },
  tryLine: {
    intro: `Due cursori muovono la retta: la pendenza b e l'altezza c della retta nel centro, x = x̄ (l'intercetta è a = c - b x̄). Si parte dalla retta orizzontale per ȳ, dove F vale Syy. Nel primo grafico i dati con la vostra retta e i suoi residui; nel secondo il piano dei parametri, con le curve di livello di F, il minimo e il vostro punto. Sotto, F diviso nei suoi tre termini: portate a zero i primi due.`,
    bLabel: (v) => `Pendenza b = ${IT.sig(v, 4)}`,
    cLabel: (v) => `Altezza nel centro c = ${IT.sig(v, 5)}`,
    best: 'Vai al minimo',
    restart: 'Ricomincia',
    axisLabel: 'Asse orizzontale del piano',
    axes: { a: 'intercetta a', centred: `altezza nel centro a'` },
    lineTitle: (names) => `La vostra retta sui dati (${names.y} contro ${names.x}) e i suoi residui`,
    planeTitle: (centred) => (centred ? `Il piano (a', b): le ellissi stanno dritte` : 'Il piano (a, b): le curve di livello di F'),
    tooMany: `I residui si disegnano fino a ${IT.int(RESIDUALS_LIMIT)} punti: oltre, coprirebbero tutto.`,
    cols: { term: 'Termine', value: 'Valore', zero: 'Si annulla quando' },
    terms: { level: 'n (ȳ - a - b x̄)²', slope: 'Sxx (b - b̂)²', min: 'Syy (1 - r²)', total: 'F(a, b)' },
    zeros: { level: 'la retta passa per il centro', slope: 'b = b̂', min: 'mai: è il minimo', total: '' },
    readout: (line, parts, m) => `Retta y = ${IT.sig(line.a, 5)} + ${IT.sig(line.b, 4)} x: F(a, b) = ${IT.sig(parts.total, 6)}. Il minimo è F = ${IT.sig(parts.min, 6)} in a = ${IT.sig(m.ayx, 5)}, b = ${IT.sig(m.byx, 4)}${parts.total > parts.min * (1 + 1e-9) + 1e-12 ? `: siete al ${IT.pct(parts.min / parts.total)} del minimo.` : ': ci siete.'}`,
  },
  lines: {
    paras: [
      `Prevedere Y da X e prevedere X da Y sono due problemi diversi, con due risposte diverse. La retta di regressione di Y su X rende minimi i quadrati degli scarti verticali; quella di X su Y, x = a' + b' y, quelli degli scarti orizzontali, con i ruoli scambiati in 2.2:`,
    ],
    formulas: 'Y su X:   y - ȳ = byx (x - x̄),   byx = Sxy / Sxx = r s_Y / s_X\nX su Y:   x - x̄ = bxy (y - ȳ),   bxy = Sxy / Syy = r s_X / s_Y\nnel piano (x, y) la seconda ha pendenza 1 / bxy = s_Y / (r s_X)\nangolo fra le due:   tan θ = (1 - r²)/|r| · s_X s_Y / (s_X² + s_Y²)',
    after: `Entrambe passano per il centro (x̄, ȳ) ed entrambe hanno il segno di Sxy, cioè di r. Coincidono solo se |r| = 1, quando i punti stanno su una retta e le due pendenze nel piano, r s_Y/s_X e s_Y/(r s_X), sono uguali. In ogni altro caso la retta di Y su X è più piatta della retta delle deviazioni standard (pendenza ± s_Y/s_X) e quella di X su Y più ripida: la prima ha la pendenza moltiplicata per |r|, la seconda divisa. Al limite, r = 0, la prima è orizzontale (y = ȳ: conoscere X non aiuta a prevedere Y) e la seconda verticale (x = x̄): è il caso disegnato sulla lavagna accanto alla parola Uncorrelated.`,
    chartTitle: (names) => `Le due rette di regressione: ${names.y} su ${names.x} (continua) e ${names.x} su ${names.y} (tratteggiata)`,
    result: (m, names, angle) => `Nel dataset scelto: ${names.y} su ${names.x}, y = ${IT.sig(m.ayx, 5)} + ${IT.sig(m.byx, 5)} x; ${names.x} su ${names.y}, x = ${IT.sig(m.axy, 5)} + ${IT.sig(m.bxy, 5)} y, che nel piano ha pendenza ${IT.sig(1 / m.bxy, 5)}. L'angolo fra le due è ${IT.num(angle, 1)}°.`,
  },
  tryRho: {
    intro: `Un cursore sceglie ρ e la pagina disegna ${IT.int(RHO_POINTS)} punti di una normale bivariata con quella correlazione e deviazioni standard 1: le due rette si chiudono come una forbice quando |ρ| si avvicina a 1 e si aprono ad angolo retto per ρ = 0. La diagonale tratteggiata è la retta y = x delle deviazioni standard, fra le due.`,
    rhoLabel: (v) => `ρ = ${IT.num(v, 2)}`,
    chartTitle: (rho) => `${IT.int(RHO_POINTS)} punti con ρ = ${IT.num(rho, 2)}: le due rette di regressione e la diagonale`,
    readout: (m, rho, angle) => `ρ = ${IT.num(rho, 2)}, r del campione = ${IT.num(m.r, 3)}; pendenze nel piano ${IT.num(m.byx, 3)} (Y su X) e ${Math.abs(m.bxy) < 1e-9 ? '∞' : IT.num(1 / m.bxy, 3)} (X su Y); angolo fra le rette ${IT.num(angle, 1)}°.`,
  },
  geometric: {
    paras: [
      `È la verifica che chiede la consegna. Moltiplicando i due coefficienti di regressione, le due somme dei quadrati si semplificano:`,
    ],
    formulas: 'byx · bxy = (Sxy / Sxx) · (Sxy / Syy) = Sxy² / (Sxx Syy) = r²\n=>   |r| = √(byx · bxy)\nbyx, bxy e r hanno il segno di Sxy   =>   r = segno(Sxy) · √(byx · bxy)',
    after: [
      `|r| è quindi la media geometrica dei due coefficienti, e il segno è quello, comune, delle due pendenze: non esistono una retta di Y su X crescente e una di X su Y decrescente. Due conseguenze: byx · bxy ≤ 1, quindi se una pendenza è grande l'altra è piccola; e byx = bxy solo se s_X = s_Y, come per dati standardizzati, dove le due pendenze valgono entrambe r.`,
      `In virgola mobile la verifica non può essere un'uguaglianza esatta: r, byx e bxy sono arrotondati a 53 bit, e √(byx · bxy) passa per altri due arrotondamenti. Per questo la tabella dà la differenza in unità dell'ultima cifra (ulp): 0 o 1 vuol dire uguali quanto due double possono esserlo. Poi la pagina rifà il conto senza arrotondamenti: ogni numero diventa una frazione esatta, con le cifre decimali con cui è scritto; le somme sono interi di lunghezza arbitraria (BigInt); byx e bxy diventano frazioni ridotte ai minimi termini, il loro prodotto si confronta cifra per cifra con r² ridotto per conto suo, e r si scrive con 30 decimali esatti con la radice quadrata intera.`,
    ],
    tableTitle: 'La verifica su tutti i dataset della pagina',
    cols: { dataset: 'Dati', n: 'n', byx: 'byx', bxy: 'bxy', gm: 'segno · √(byx · bxy)', r: 'r', ulps: 'Differenza (ulp)', exact: 'byx · bxy = r², esatto' },
    exactTitle: 'Il dataset scelto, in aritmetica esatta',
    exact: (e, ulps) => `r² ridotto ai minimi termini è una frazione di ${IT.int(e.digits.num)} cifre su ${IT.int(e.digits.den)}; byx · bxy, ridotto per conto suo, è la stessa frazione: ${e.equal ? 'sì' : 'no'}. r = ${e.text}; r calcolato in virgola mobile ${ulpIt(ulps)} il double più vicino al valore esatto.`,
    exactLimit: 'Il calcolo esatto è disponibile per ogni dataset della pagina; con molti punti può richiedere qualche decimo di secondo.',
    result: (rows) => `Su tutti i ${IT.int(rows.length)} dataset della tabella l'identità è esatta, e in virgola mobile r e segno · √(byx · bxy) distano al più ${IT.int(Math.max(...rows.map((r) => r.ulps)))} unità dell'ultima cifra. Anche nei due casi estremi: ρ = 0, dove r è vicino a 0 e le due pendenze anche, e i 50 punti esattamente su una retta decrescente, dove byx = bxy = -1 e r = -1.`,
  },
  explained: {
    paras: [
      `Ogni y_i si divide nella previsione della retta e nel residuo: y_i - ȳ = (ŷ_i - ȳ) + (y_i - ŷ_i). Elevando al quadrato e sommando, il doppio prodotto sparisce (le equazioni normali dicono che i residui sono ortogonali alla costante e alle x), e la variabilità totale si divide in due:`,
    ],
    formulas: 'SST = Σ (y_i - ȳ)² = Syy\nSSR = Σ (ŷ_i - ȳ)² = byx² Sxx = r² Syy\nSSE = Σ e_i² = Syy (1 - r²)\nSST = SSR + SSE,    R² = SSR / SST = r²',
    after: `r² è la quota della varianza di Y che la retta spiega: con r = 0,5 è solo il 25%. È anche il motivo per cui una correlazione moderata prevede poco: l'errore tipico della previsione si riduce del fattore √(1 - r²), che per r = 0,5 vale 0,87.`,
    chartTitle: (names) => `I residui contro ${names.x}: una nuvola senza forma attorno allo 0 è quello che si spera di vedere`,
    tableTitle: 'La scomposizione della variabilità nel dataset scelto',
    cols: { part: 'Parte', value: 'Valore', share: 'Quota di SST' },
    rows: { sst: 'SST, la variabilità totale', ssr: 'SSR, spiegata dalla retta', sse: 'SSE, residua' },
    reading: `Come si legge il grafico dei residui: una curva vuol dire che la relazione non è lineare (Anscombe II), un ventaglio che la varianza cambia con X, punti isolati lontani dallo 0 che ci sono valori anomali.`,
  },
  inference: {
    paras: [
      `Se y_i = α + β x_i + ε_i con errori normali indipendenti di varianza σ², la pendenza stimata ha legge normale con media β e varianza σ²/Sxx. Stimando σ² con s² = SSE/(n - 2) si ottengono gli errori standard e il test t:`,
    ],
    formulas: 'SE(b) = s / √Sxx,      SE(a) = s √(1/n + x̄²/Sxx),      s² = SSE / (n - 2)\nt = b / SE(b)  ha legge t con n - 2 gradi di libertà se β = 0\nintervallo al 95%:   b ± t_(0,975; n-2) SE(b)\nb / SE(b) = r √(n - 2) / √(1 - r²)',
    after: `Il test di β = 0 e il test di ρ = 0 sono lo stesso test: b/SE(b) e r √(n - 2)/√(1 - r²) sono la stessa quantità, scritta in due modi. Chiedersi se la retta è piatta e chiedersi se le variabili sono correlate è la stessa domanda.`,
    result: (m, names) => `Nel dataset scelto: b = ${IT.sig(m.byx, 5)} ± ${IT.sig(m.seSlope, 3)} (intervallo al 95%: [${IT.sig(m.slopeInterval[0], 5)}; ${IT.sig(m.slopeInterval[1], 5)}]), a = ${IT.sig(m.ayx, 5)} ± ${IT.sig(m.seIntercept, 3)}. Il t della pendenza è ${IT.num(m.tSlope, 4)}, quello di r ${IT.num(m.t, 4)}; p ≈ ${IT.p(m.p, m.log10p)}: ${m.p < SIGNIFICANCE ? `al 5% la pendenza di ${names.y} su ${names.x} è diversa da zero` : 'al 5% una pendenza nulla non si può escludere'}.`,
  },
  mean: {
    galton: (m) => `La parola regressione viene da qui. Galton (1886) mise in tabella le altezze di 928 figli adulti di 205 coppie, ognuno contro il genitore medio, la media fra padre e madre (le altezze delle donne, madri e figlie, moltiplicate per 1,08 per confrontarle con quelle degli uomini), e trovò che i figli di genitori molto alti sono alti, ma meno dei genitori, e quelli di genitori bassi sono bassi, ma meno: la chiamò regressione verso la mediocrità. Nella retta dei figli sui genitori la pendenza è ${IT.num(m.byx, 3)}, minore di 1, con r = ${IT.num(m.r, 3)}.`,
    galtonTitle: 'Galton: 928 figli contro il genitore medio, le due rette e la diagonale',
    property: (m) => `Non è una legge biologica, è una proprietà di ogni retta di regressione: in unità standard la previsione è z_y = r z_x, e con |r| < 1 cade sempre più vicino alla media del dato da cui parte. Vale anche all'indietro: nella retta dei genitori sui figli la pendenza è ${IT.num(m.bxy, 3)}, anche lei minore di 1, e i genitori dei figli molto alti sono alti, ma meno dei figli. Nessuna delle due rette descrive un processo che si ripete fino a rendere tutti uguali: la variabilità delle altezze resta la stessa da una generazione all'altra.`,
    security: `Nella sicurezza la regressione verso la media è una trappola classica. Si scelgono gli host che oggi hanno dato più allarmi, si applica un rimedio, e domani gli allarmi calano: sarebbero calati comunque, perché una parte di quegli allarmi era rumore del giorno. La simulazione: ${IT.int(MEAN_DEFAULT.n)} host con un livello stabile e un rumore giornaliero, correlazione ρ fra il primo e il secondo giorno; si prende il ${IT.pct(MEAN_DEFAULT.top, 0)} più rumoroso del primo giorno.`,
    rhoLabel: (v) => `Correlazione fra i due giorni ρ = ${IT.num(v, 1)}`,
    hostsTitle: (rho) => `${IT.int(MEAN_DEFAULT.n)} host, allarmi standardizzati del giorno 1 e del giorno 2 (ρ = ${IT.num(rho, 1)}); in evidenza il ${IT.pct(MEAN_DEFAULT.top, 0)} più rumoroso del giorno 1`,
    result: (t) => `Il primo giorno gli host scelti stanno in media ${IT.num(t.meanX, 2)} deviazioni standard sopra la media; il secondo giorno, senza alcun intervento, ${IT.num(t.meanY, 2)}. La retta di regressione lo prevedeva: ${IT.num(t.predicted, 2)}, circa r volte il punto di partenza (r = ${IT.num(t.model.r, 3)}). Senza un gruppo di confronto, quel calo sembrerebbe l'effetto del rimedio.`,
  },
  security: {
    intro: `Correlazione e regressione sono strumenti di tutti i giorni nella sicurezza informatica: dicono quali segnali di un sistema di rilevamento sono doppioni, quanto un allarme spiega un altro, e sono il cuore di uno degli attacchi più efficaci all'hardware crittografico. Qui due esempi, su dati veri e su tracce simulate.`,
  },
  nslkdd: {
    paras: [
      `Le 41 caratteristiche di NSL-KDD non sono indipendenti: molte misurano la stessa cosa da due lati. La matrice mostra r per ogni coppia delle 14 colonne numeriche della pagina, in rosso le correlazioni positive e in blu le negative, tanto più intense quanto più |r| è vicino a 1; le colonne si leggono con i numeri delle righe. Si può passare a Spearman, scegliere una classe di connessioni e prendere il logaritmo.`,
    ],
    methodLabel: 'Coefficiente',
    classLabel: 'Connessioni',
    transformLabel: 'Scala',
    chartTitle: (method, cls) => `La matrice delle correlazioni (${method}) delle 14 variabili, ${cls}`,
    canvasLabel: 'La matrice delle correlazioni: una cella per coppia di variabili',
    pairsTitle: 'Le dieci coppie più correlate',
    pairCols: { rank: '#', x: 'Variabile', y: 'Variabile', r: 'Correlazione' },
    after: (pairs, names) => {
      const show = (k) => `${names[pairs[k].i]} e ${names[pairs[k].j]} (${IT.num(pairs[k].r, 3)})`;
      const errors = /error_rate/.test(names[pairs[0].i]) && /error_rate/.test(names[pairs[1].i]);
      return `Le coppie più forti sono quasi doppioni: ${show(0)}, ${show(1)}.${errors ? ' Sono la quota di connessioni con errori (SYN senza risposta, o rifiutate) verso lo stesso host e verso lo stesso servizio negli ultimi due secondi, che durante un SYN flood o una scansione salgono insieme.' : ''} Per un rilevatore due variabili con r vicino a 1 portano quasi la stessa informazione: la selezione delle caratteristiche basata sulla correlazione (CFS, Hall 1999) ne tiene una sola, e una regressione che le usa entrambe ha coefficienti instabili (multicollinearità: è il numero di condizione di 2.2, con più variabili).`;
    },
    caution: `Due cautele. r misura solo il legame lineare, e con queste code pesanti Spearman cambia molto il quadro (provate il pulsante). E dentro una classe alcune colonne sono costanti, e la loro correlazione non esiste: le celle grigie.`,
  },
  cpa: {
    paras: [
      `Un circuito CMOS consuma corrente quando i suoi bit cambiano. Misurando il consumo di una smart card o di un microcontrollore mentre cifra, una traccia per ogni testo in chiaro, si vede un'eco dei valori che sta calcolando. La correlation power analysis (Brier, Clavier e Olivier, 2004) trasforma quell'eco in una chiave con il coefficiente di Pearson.`,
      `Il primo round di AES calcola, per ogni byte j, v = p_j ⊕ k_j (AddRoundKey) e poi S(v) (SubBytes). Il modello del consumo è il peso di Hamming, il numero di bit a 1: L = a + g · HW(S(p ⊕ k)) + rumore. L'attaccante conosce p ma non k; un byte di chiave però ha solo 256 valori, e per ognuno si può calcolare l'ipotesi h_i(k) = HW(S(p_i ⊕ k)) di ogni traccia. Si correlano le ipotesi con il consumo misurato: la chiave giusta è quella con la correlazione più alta. Byte per byte, 16 × 256 ipotesi invece di 2^128 chiavi.`,
    ],
    formulas: 'h_i(k) = HW(S(p_i ⊕ k)),      r(k) = corr(h(k), L),      k̂ = argmax r(k)\nρ(k*) = √(2 / (2 + σ²))            (g = 1; la varianza del peso di Hamming di un byte uniforme è 8/4 = 2)\nρ(k* ⊕ d) = ρ(k*) κ(d),      κ(d) = corr(h(v ⊕ d), h(v)) sui 256 valori di v\nN ≈ 3 + 2 z²_(1-α) / (atanh ρ - atanh ρ_w)² = 3 + 8 z²_(1-α) / (ln((1 + ρ)/(1 - ρ)) - ln((1 + ρ_w)/(1 - ρ_w)))²',
    regression: `La regressione c'è due volte. La correlazione della chiave giusta è la radice della varianza spiegata: ρ² = Var(g · HW)/Var(L), la quota del consumo che il modello spiega. E cercare la chiave con il massimo r equivale a cercare quella con la retta di regressione del consumo sul modello che lascia i residui più piccoli, perché la loro somma dei quadrati è Syy (1 - r²) (2.2). L'attacco di regressione lineare di Schindler, Lemke e Paar (2005), che stima anche il peso di ogni bit, generalizza la CPA in questo senso (Doget, Prouff, Rivain e Standaert, 2011).`,
    ghosts: (sbox, xor) => `Le chiavi sbagliate non hanno correlazione nulla: la loro ipotesi è correlata con quella giusta con un coefficiente κ(d) che dipende solo dalla differenza d = k ⊕ k* e si calcola esattamente sui 256 valori. Sono i picchi fantasma di cui parlavano già Brier, Clavier e Olivier. Prima della S-box il guaio è serio: HW(v ⊕ d) e HW(v) hanno correlazione 1 - HW(d)/4, cioè ${IT.num(xor.one, 2)} per una chiave che sbaglia un solo bit e ${IT.num(xor.complement, 0)} per il complemento, che ha lo stesso |r| della chiave giusta. Dopo la S-box, costruita apposta per non essere lineare, il fantasma più forte ha κ = ${IT.num(sbox.kappa, 4)} (per d = ${IT.hex(sbox.d)}). Per questo la CPA si mira all'uscita della S-box.`,
    traces: (z) => `Quante tracce servono: le due z = atanh(r), della chiave giusta e del fantasma più forte, hanno varianza 1/(N - 3) ciascuna, quindi la loro differenza 2/(N - 3); chiedendo che superi z_(1-α) deviazioni standard si ottiene la formula sopra. Con ρ_w = 0 è la regola che la letteratura sugli attacchi di potenza usa da Mangard (2004) in poi; la pagina usa α = 10^-4, cioè z = ${IT.num(z, 3)}.`,
    simulated: `Le tracce sono simulate: un dispositivo che per ogni byte perde il peso di Hamming di v e poi di S(v), con un rumore normale di deviazione standard σ, e la chiave dell'esempio di FIPS-197 (2b7e1516 28aed2a6 abf71588 09cf4f3c). Non c'è nessun dispositivo vero e nessuna misura: è il modello del libro, che serve a vedere la statistica all'opera.`,
  },
  tryCpa: {
    intro: `Scegliete il rumore σ, il numero di tracce, il byte della chiave e il punto da colpire. Il primo grafico dà la correlazione di ognuna delle 256 ipotesi con le tracce scelte (in rosso la chiave giusta, in arancio il fantasma più forte, tratteggiata la soglia del rumore al livello 10^-4); il secondo segue la chiave giusta e la migliore sbagliata mentre le tracce crescono.`,
    sigmaLabel: (v) => `Rumore σ = ${IT.num(v, 1)}`,
    tracesLabel: (v) => `Tracce N = ${IT.int(v)}`,
    byteLabel: 'Byte della chiave',
    targetLabel: 'Punto colpito',
    barsTitle: (N, j, target) => `La correlazione delle 256 ipotesi sul byte ${j} con ${IT.int(N)} tracce (${target})`,
    evolutionTitle: (j) => `Byte ${j}: la chiave giusta, la migliore sbagliata e la soglia del rumore, al crescere delle tracce`,
    evolutionCols: { N: 'Tracce', right: 'r della chiave giusta', wrong: 'r della migliore sbagliata', key: 'Quale', rank: 'Posizione della giusta' },
    keyTitle: (N) => `Tutta la chiave con ${IT.int(N)} tracce`,
    keyCols: { byte: 'Byte', found: 'Trovato', right: 'Giusto', rank: 'Posizione', r: 'r del giusto' },
    keyResult: (k, hex) => `Chiave trovata: ${hex(k.bytes.map((b) => b.best))}; ${IT.int(k.found)} byte su 16 giusti.`,
    result: (a, t) => `Con ${IT.int(a.N)} tracce e σ = ${IT.num(a.sigma, 1)} la chiave giusta ${IT.hex(a.right)} ha r = ${IT.num(a.r[a.right], 4)} (attesa ${IT.num(t.rho, 4)}) ed è ${a.rank === 1 ? 'prima' : `in posizione ${IT.int(a.rank)}`} su 256; la sbagliata più forte è ${IT.hex(a.ghost)}, con r = ${IT.num(a.r[a.ghost], 4)}. La regressione del consumo sul modello giusto ha pendenza ${IT.num(a.slope[a.right], 3)} (il guadagno vero è 1) e la somma dei quadrati dei residui più piccola delle 256.`,
    needed: (t, from) => `Fisher stima che servano circa ${IT.int(Math.ceil(t.traces))} tracce contro il fantasma più forte (attesa ${IT.num(t.rhoGhost, 4)}), ${IT.int(Math.ceil(t.tracesAgainstZero))} contro una chiave con correlazione 0. ${from === null ? `Fino a ${IT.int(CPA_SIZES[CPA_SIZES.length - 1])} tracce qui la chiave giusta non resta in testa.` : `Qui la chiave giusta resta prima da ${IT.int(from)} tracce in poi.`}`,
    xor: (a) => `Mirando all'uscita di AddRoundKey il complemento della chiave, ${IT.hex(a.right ^ 0xff)}, ha r = ${IT.num(a.r[a.right ^ 0xff], 4)}, l'opposto esatto della chiave giusta: con |r| sarebbe indistinguibile. Con il segno, sapendo che il consumo cresce con il peso di Hamming, si distingue; ma le chiavi che sbagliano un solo bit hanno r vicino a 3/4 di quello giusto, e servono molte più tracce.`,
  },
  defences: {
    paras: [
      `Dal punto di vista della correlazione, le contromisure classiche (Mangard, Oswald e Popp, 2007) sono modi di abbassare ρ. Il rumore (circuiti che consumano a caso, alimentazioni filtrate) divide ρ per √(1 + σ²/2), e il numero di tracce cresce circa come 1/ρ², quindi come σ²: rallenta l'attacco, non lo impedisce. Il rimescolamento (shuffling) dell'ordine dei 16 byte fa sì che nell'istante guardato il byte bersaglio sia elaborato solo una volta su 16: ρ si divide per 16 e le tracce si moltiplicano per circa 256.`,
      `Il mascheramento (masking) spezza ogni valore intermedio in due parti casuali, v ⊕ m e m, così che nessun singolo istante del consumo sia correlato con il valore vero: la correlazione di primo ordine diventa 0, e l'attaccante deve combinare due istanti, con un costo in tracce che cresce come una potenza del rumore. È la stessa lezione di 1.4 vista dall'altra parte: correlazione nulla non vuol dire indipendenza, e un attacco di ordine superiore cerca proprio la dipendenza che r non vede.`,
    ],
  },
  checks: {
    intro: `Ogni numero della pagina è controllato contro un riferimento indipendente: i dati contro una lettura dei file originali in Python; r, le pendenze e le cifre esatte contro le frazioni di Python; i test, gli intervalli e le correlazioni di rango contro SciPy 1.17.1; le leggi contro SciPy e mpmath; i metodi di calcolo contro le stesse operazioni in Python; la S-box contro la sua costruzione per potenze e la tabella di FIPS-197; il generatore, le simulazioni e le tracce contro un porting indipendente in Python, dove l'attacco calcola le correlazioni direttamente sulle tracce.`,
    summary: (ok, total) => `${ok} verifiche superate su ${total}`,
    details: (n) => `Le ${n} verifiche, una per una`,
    cols: { check: 'Verifica', expected: 'Atteso', actual: 'Ottenuto', result: 'Esito' },
    groups: { data: 'I dati', correlation: 'La correlazione', regression: 'La regressione', identity: `L'identità della consegna`, laws: 'Le leggi', numerics: 'I metodi di calcolo', cpa: 'La CPA su AES', generator: 'Il generatore' },
    ok: 'superata',
    failed: 'fallita',
  },
  tests: {
    intro: `I test d'ipotesi della pagina, con livello α = ${IT.num(SIGNIFICANCE, 2)}. L'esito atteso è quello che la teoria o i dati noti fanno prevedere; dove dipende dal dataset scelto, la colonna lo dice.`,
    cols: { subject: 'Che cosa si verifica', hypothesis: 'Ipotesi nulla H0', statistic: 'Statistica', p: 'p-value', verdict: 'Esito', expected: 'Atteso' },
    rows: {
      chosen: (label) => ({ subject: `Il dataset scelto (${label})`, hypothesis: 'ρ = 0 (ed equivalentemente β = 0)' }),
      anscombe1: { subject: 'Anscombe I (n = 11)', hypothesis: 'ρ = 0' },
      anscombe4: { subject: 'Anscombe IV: un solo punto fa la correlazione', hypothesis: 'ρ = 0' },
      galton: { subject: 'Galton, figli e genitori', hypothesis: 'ρ = 0' },
      nslBytes: { subject: 'NSL-KDD, src_bytes e dst_bytes (Pearson)', hypothesis: 'ρ = 0' },
      simulatedZero: { subject: 'Campione simulato con ρ = 0, n = 1.000', hypothesis: 'ρ = 0' },
      nslSpearman: { subject: 'NSL-KDD, src_bytes e dst_bytes (Spearman)', hypothesis: 'nessun legame monotono' },
      anscombe4Kendall: { subject: 'Anscombe IV (Kendall)', hypothesis: 'nessun legame monotono' },
      sampling: (s) => ({ subject: `Prova 1.5: ${IT.int(s.B)} campioni di ${IT.int(s.n)} punti, ρ = ${IT.num(s.rho, 2)}`, hypothesis: 'ρ = 0, ripetuto su ogni campione' }),
      identity: { subject: `2.4: l'identità r² = byx · bxy`, hypothesis: '(verifica esatta, non un test)' },
      cpa: (c) => ({ subject: `3.2: la CPA sul byte ${c.j}, ${IT.int(c.N)} tracce`, hypothesis: 'la chiave giusta non si distingue dalle altre' }),
    },
    verdicts: { reject: 'H0 rifiutata', accept: 'H0 non rifiutata' },
    expected: { reject: 'rifiutata', accept: 'non rifiutata (nel 95% dei campioni)', depends: 'dipende dai dati', size: 'circa il 5% di rifiuti', power: 'rifiuti frequenti (potenza)', identity: 'esatta su tutti', cpa: 'prima con abbastanza tracce' },
    share: (v) => `${IT.pct(v)} di rifiuti`,
    exactCount: (k, n) => `esatta su ${IT.int(k)} di ${IT.int(n)}`,
    rank: (r) => (r === 1 ? 'chiave giusta prima' : `chiave giusta in posizione ${IT.int(r)}`),
    pending: 'Premete "Simula" in 1.5 per aggiungere la riga delle simulazioni.',
  },
  history: {
    intro: `Dai minimi quadrati agli attacchi all'hardware, le idee dell'homework in ordine cronologico.`,
    items: [
      { year: '1805', title: 'Legendre', text: `In appendice a un libro sulle orbite delle comete pubblica il metodo dei minimi quadrati: scegliere i parametri che rendono minima la somma dei quadrati degli errori.` },
      { year: '1809', title: 'Gauss', text: 'Nella Theoria motus collega i minimi quadrati alla legge normale degli errori, e dice di usarli dal 1795.' },
      { year: '1846', title: 'Bravais', text: 'Studiando gli errori nella posizione di un punto scrive la densità normale di due variabili, con il termine nel loro prodotto; non lo interpreta come misura del legame.' },
      { year: '1877', title: 'Galton', text: 'Nei semi di pisello odoroso osserva la reversione: i figli di semi grandi sono grandi, ma meno dei genitori.' },
      { year: '1886', title: 'Galton', text: 'Regression towards Mediocrity in Hereditary Stature: 928 figli adulti, la pendenza circa 2/3, la retta di regressione e le ellissi della normale bivariata.' },
      { year: '1888', title: 'Galton', text: 'Co-relations and their Measurement: il primo coefficiente di correlazione, su misure del corpo umano.' },
      { year: '1896', title: 'Pearson', text: 'Regression, Heredity, and Panmixia: la formula del prodotto dei momenti per r e la sua stima, quella che si usa ancora.' },
      { year: '1897', title: 'Yule', text: 'On the Theory of Correlation: le rette di regressione come rette dei minimi quadrati, valide anche fuori dalla legge normale.' },
      { year: '1904', title: 'Spearman', text: 'The Proof and Measurement of Association between Two Things: la correlazione dei ranghi, e la correzione per gli errori di misura.' },
      { year: '1908', title: 'Student', text: 'La legge t, con cui si fa il test di ρ = 0.' },
      { year: '1915', title: 'Fisher', text: 'La legge esatta di r in campioni dalla normale bivariata (Biometrika 10).' },
      { year: '1921', title: 'Fisher', text: `La trasformazione z = atanh(r), quasi normale con varianza 1/(n - 3).` },
      { year: '1938', title: 'Kendall', text: 'A New Measure of Rank Correlation: la τ, contando coppie concordi e discordi.' },
      { year: '1953', title: 'Hotelling', text: 'New Light on the Correlation Coefficient and its Transforms: la densità di r nella forma con la funzione ipergeometrica, quella della pagina.' },
      { year: '1962', title: 'Welford', text: 'Il metodo in una passata per somme di quadrati e di prodotti, senza cancellazione.' },
      { year: '1966', title: 'Knight', text: 'Il calcolo della τ di Kendall in n log n passi con il merge sort.' },
      { year: '1973', title: 'Anscombe', text: 'Graphs in Statistical Analysis: quattro insiemi con le stesse statistiche e forme diverse.' },
      { year: '1983', title: 'Chan, Golub e LeVeque', text: `L'analisi degli errori degli algoritmi per la varianza, con l'algoritmo a due passate corretto.` },
      { year: '1999', title: 'Kocher, Jaffe e Jun', text: 'Differential Power Analysis: la chiave di una smart card dal suo consumo di corrente.' },
      { year: '1999', title: 'Hall', text: 'La selezione delle caratteristiche basata sulla correlazione (CFS): variabili correlate con la classe e poco fra loro.' },
      { year: '2004', title: 'Brier, Clavier e Olivier', text: 'Correlation Power Analysis with a Leakage Model: la CPA con il coefficiente di Pearson e il modello del peso di Hamming.' },
      { year: '2004', title: 'Mangard', text: 'Una stima statistica di quante tracce servono a un attacco di potenza, per valutare le contromisure in fase di progetto.' },
      { year: '2005', title: 'Schindler, Lemke e Paar', text: 'Il modello stocastico: la regressione lineare del consumo sui bit del valore intermedio.' },
      { year: '2009', title: 'Tavallaee, Bagheri, Lu e Ghorbani', text: 'A Detailed Analysis of the KDD CUP 99 Data Set: NSL-KDD, con il test set usato qui.' },
      { year: '2011', title: 'Doget, Prouff, Rivain e Standaert', text: `Univariate Side Channel Attacks and Leakage Modeling: gli attacchi univariati più usati sono CPA con modelli diversi, e la regressione lineare non ha bisogno di conoscere il modello.` },
    ],
    after: `La storia corre su due binari che l'homework incrocia: quello della statistica, da Legendre a Fisher, e quello dei calcolatori e degli attacchi, da Welford alla CPA. Il coefficiente nato per misurare l'ereditarietà delle altezze è lo stesso che oggi legge una chiave nel consumo di un chip.`,
  },
  conclusion: {
    paras: (f) => [
      `La correlazione r è il coseno dell'angolo fra le deviazioni di X e di Y: un numero fra -1 e 1, che vale ±1 solo se i punti stanno su una retta e 0 se i loro vettori sono ortogonali. Misura il legame lineare e nient'altro: Anscombe ha quattro forme con lo stesso r, Y = X² ha r = 0, e sui byte di NSL-KDD r = ${IT.num(f.bytes.r, 3)} nasconde un legame che Spearman misura in ${IT.num(f.bytes.spearman, 3)}.`,
      `La regressione risolve il problema dei minimi quadrati: F(a, b) = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²) ha un solo minimo, in b̂ = Sxy/Sxx e â = ȳ - b̂ x̄, e il minimo vale Syy (1 - r²). Le rette sono due, Y su X e X su Y; passano entrambe per il centro, coincidono per |r| = 1 e sono perpendicolari agli assi per r = 0.`,
      `Il loro prodotto è byx · bxy = r², quindi r = segno(Sxy) √(byx · bxy): sul dataset scelto (${f.label}) r = ${IT.num(f.m.r, 6)} e la media geometrica dei coefficienti ${IT.num(f.m.gm, 6)}${f.exact ? `, e in aritmetica esatta byx · bxy e r² sono la stessa frazione` : ''}; su tutti i ${IT.int(f.identity)} dataset della tabella di 2.4 l'identità è esatta.`,
      `Nella sicurezza la correlazione dice quali segnali di un rilevatore sono doppioni (in NSL-KDD fino a r = ${IT.num(f.topPair, 3)}) e fa funzionare la correlation power analysis: con ${IT.int(f.cpa.N)} tracce simulate e σ = ${IT.num(f.cpa.sigma, 1)} il byte ${f.cpa.j} della chiave è ${f.cpa.rank === 1 ? 'il primo' : `in posizione ${IT.int(f.cpa.rank)}`} su 256. Le difese abbassano ρ, e il mascheramento lo porta a zero senza rendere indipendenti consumo e chiave.`,
    ],
  },
  legends: {
    points: 'punti',
    yx: 'Y su X',
    xy: 'X su Y',
    centre: 'centro (x̄, ȳ)',
    residuals: 'residui',
    quadrants: 'quadranti',
    simulated: 'r simulati',
    exact: 'densità esatta',
    fisher: 'approssimazione di Fisher',
    rho: 'ρ',
    yourLine: 'la vostra retta',
    yourResiduals: 'i suoi residui',
    best: 'minimi quadrati',
    levels: 'curve di livello di F',
    currentLevel: 'il livello della vostra retta',
    minimum: 'minimo',
    here: 'la vostra retta',
    diagonal: 'y = x',
    residualPoints: 'residui',
    zero: 'zero',
    families: 'famiglie',
    childOnParent: 'figli sui genitori',
    parentOnChild: 'genitori sui figli',
    hosts: 'host',
    day1: 'scelti, giorno 1',
    day2: 'scelti, giorno 2',
    rightKey: 'chiave giusta',
    ghostKey: 'fantasma più forte',
    otherKeys: 'altre chiavi',
    noise: 'soglia del rumore',
    bestWrong: 'migliore sbagliata',
  },
  tips: {
    point: (names, x, y, count) => `${names.x} = ${IT.sig(x, 6)}, ${names.y} = ${IT.sig(y, 6)}${count > 1 ? `: ${IT.int(count)} punti` : ''}`,
    centre: (x, y) => `Centro (x̄, ȳ) = (${IT.sig(x, 6)}; ${IT.sig(y, 6)})`,
    samplingBar: (from, to, count, share) => `r da ${IT.num(from, 3)} a ${IT.num(to, 3)}: ${IT.int(count)} campioni (${IT.pct(share)})`,
    minimum: (a, b, F) => `Minimo: a = ${IT.sig(a, 5)}, b = ${IT.sig(b, 5)}, F = ${IT.sig(F, 6)}`,
    here: (a, b, F, c) => `La vostra retta: a = ${IT.sig(a, 5)}${c === null ? '' : ` (altezza nel centro ${IT.sig(c, 5)})`}, b = ${IT.sig(b, 5)}, F = ${IT.sig(F, 6)}`,
    residual: (name, x, e, count) => `${name} = ${IT.sig(x, 6)}, residuo ${IT.sig(e, 4)}${count > 1 ? `: ${IT.int(count)} punti` : ''}`,
    family: (x, y, count, predicted) => `Genitore medio ${IT.num(x, 1)}, figlio ${IT.num(y, 1)}: ${IT.int(count)} ${count === 1 ? 'figlio' : 'figli'}; la retta prevede ${IT.num(predicted, 2)}`,
    day1: (v) => `Gli host scelti il giorno 1: in media ${IT.num(v, 2)}`,
    day2: (v, p) => `Gli stessi il giorno 2: in media ${IT.num(v, 2)} (la retta prevede ${IT.num(p, 2)})`,
    host: (i, x, y, chosen) => `Host ${i}: giorno 1 ${IT.num(x, 2)}, giorno 2 ${IT.num(y, 2)}${chosen ? ' (scelto)' : ''}`,
    cell: (a, b, v) => (v === null ? `${a} e ${b}: una delle due è costante` : `${a} e ${b}: r = ${IT.num(v, 3)}`),
    guess: (k, r, slope, right) => `Ipotesi 0x${k.toString(16).padStart(2, '0')}${right ? ' (la chiave giusta)' : ''}: r = ${IT.num(r, 4)}, pendenza ${IT.num(slope, 3)}`,
    evolution: (N, right, wrong, key, rank) => [`${IT.int(N)} tracce`, right !== null && `giusta r = ${IT.num(right, 4)}`, wrong !== null && `migliore sbagliata 0x${key.toString(16).padStart(2, '0')} r = ${IT.num(wrong, 4)}`, `posizione ${IT.int(rank)}`].filter(Boolean).join(', '),
  },
  download: {
    title: 'Scarica il codice',
    text: `Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese, con i dati di NSL-KDD, Anscombe e Galton dentro: dopo aver estratto l'archivio si apre con un doppio clic su index.html, anche offline. Con node homework8.js stampa nel terminale correlazione, rette, identità (anche esatta), test, l'attacco CPA e le verifiche; --data, --file (un CSV qualsiasi), --rho, --n, --x, --y, --class, --log, --sigma e --traces cambiano i parametri.`,
    contents: 'Contenuto: index.html, style.css, homework8.js (dati, calcoli, grafici e riga di comando), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework8',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'La correlazione e la regressione: il funzionale dei minimi quadrati, le due rette, r come media geometrica dei coefficienti, su NSL-KDD, Anscombe, Galton e la correlation power analysis su AES.',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', ',', 'n/a', '×');

/** How far a double is from another: "equals", "is 2 units in the last place from". */
const ulpEn = (u) => (u === 0 ? 'equals' : `is ${EN.int(u)} ${u === 1 ? 'unit' : 'units'} in the last place from`);

const en = {
  fmt: EN,
  ui: {
    index: 'Contents',
    indexTitle: 'Homework contents',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Computing...',
    language: 'Language',
    error: (message) => `The computation failed: ${message}`,
    yes: 'yes',
    no: 'no',
  },
  names: {
    sources: { simulated: 'Simulated sample', yours: 'Your points', nslkdd: 'NSL-KDD', anscombe: 'Anscombe', galton: 'Galton' },
    classes: { normal: 'normal', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    allClasses: 'all the connections',
    transforms: { none: 'values', log: 'log10(1 + v)' },
    parent: 'mid-parent (inches)',
    child: 'child (inches)',
    residual: 'residual',
    simulatedLabel: (n, rho) => `${EN.int(n)} points from a bivariate normal with ρ = ${EN.num(rho, 2)}`,
    yoursLabel: 'your points',
    anscombeLabel: (k) => `set ${k} of Anscombe`,
    galtonLabel: `Galton's 928 parent-child pairs`,
    nslLabel: (cls) => `NSL-KDD, ${cls}`,
    datasets: {
      chosen: 'The chosen dataset',
      anscombe1: 'Anscombe I',
      anscombe2: 'Anscombe II',
      anscombe3: 'Anscombe III',
      anscombe4: 'Anscombe IV',
      galton: 'Galton',
      nslBytes: 'NSL-KDD, src_bytes and dst_bytes',
      nslSerror: 'NSL-KDD, serror_rate and srv_serror_rate',
      nslSame: 'NSL-KDD, same_srv_rate and diff_srv_rate',
      simulatedZero: 'Simulated, ρ = 0, n = 1,000',
      simulatedLine: 'Simulated, ρ = -1, n = 50: a line',
    },
    targets: { sbox: 'S-box output', xor: 'AddRoundKey output' },
    methods: { pearson: 'Pearson', spearman: 'Spearman' },
    quadrants: { upRight: 'top right (+)', downLeft: 'bottom left (+)', upLeft: 'top left (-)', downRight: 'bottom right (-)', axes: 'on the lines through the centre (0)' },
  },
  sections: {
    assignment: '0. The assignment',
    correlation: '1. Correlation',
    dataset: '1.1 The dataset (X, Y)',
    tryPoints: 'Try it: your points',
    covariance: '1.2 From covariance to r',
    geometry: '1.3 The geometry: r is a cosine',
    limits: '1.4 What r does not see',
    sampling: `1.5 r in the sample: Fisher's law`,
    trySampling: 'Try it: the law of r',
    ranks: '1.6 Rank correlations',
    numerics: '1.7 How to compute it: cancellation',
    regression: '2. Regression',
    problem: '2.1 The problem: the functional F(a, b)',
    solution: '2.2 The solution, in two ways',
    tryLine: 'Try it: move the line',
    lines: '2.3 The two regression lines',
    tryRho: 'Try it: from -1 to 1',
    geometric: '2.4 r is the geometric mean of the coefficients',
    explained: '2.5 r², the explained variance and the residuals',
    inference: '2.6 Inference on the line',
    mean: '2.7 Regression towards the mean',
    security: '3. In security data',
    nslkdd: '3.1 NSL-KDD: the variables that look alike',
    cpa: '3.2 Correlation power analysis on AES',
    tryCpa: 'Try it: the attack',
    defences: '3.3 The defences, seen through correlation',
    checks: '4. Checks',
    tests: '5. Summary of the statistical tests',
    history: '6. Historical context',
    conclusion: '7. Conclusions',
  },
  assignment: {
    intro: [
      `The assignment asks for four things: to explore the concept of correlation; to understand its relationship with regression; to solve the regression problem, that is, to find the two parameters a and b that minimize the least squares functional; and, given any dataset (X, Y), to compute the two regression lines and verify that r is the geometric mean of the two regression coefficients.`,
      `The page follows this order. Section 1 builds correlation from covariance (1.2), gives its geometry (1.3: r is the cosine of an angle), shows its limits (1.4), its law in the sample (1.5), the rank alternatives (1.6) and the right way to compute it on a computer (1.7). Section 2 states and solves the regression problem, with derivatives and by completing the squares (2.1, 2.2), builds the two lines (2.3) and verifies the identity of the assignment on every dataset of the page, also in exact arithmetic (2.4); then r² as explained variance, inference on the line and regression towards the mean, where the word regression comes from. Section 3 takes everything to computer security: the redundant variables of NSL-KDD and correlation power analysis, the attack that reads the key of AES from the current a chip draws, with Pearson's coefficient. The checks, the summary of the tests, the historical context and the conclusions close the page.`,
      `The dataset (X, Y) is chosen in 1.1 and holds for sections 1 and 2: a simulated sample with the correlation you want, your own points (to drag or to paste), two columns of NSL-KDD, one of the four sets of Anscombe or Galton's heights. Every number is computed in the browser, and the downloadable program prints the same ones. The charts zoom (Ctrl + wheel, or a dragged rectangle; double click to go back to the whole view) and the items of the legends are buttons that hide parts of the drawing.`,
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'Transcribed from the blackboard, in English as it was written. GA stands for geometric average; regr for regression.',
  },
  correlation: {
    intro: `Two numerical variables X and Y measured on the same units (the same connections, the same families): correlation measures how much their deviations from the mean agree, that is, how well a straight line sums up their relationship.`,
  },
  dataset: {
    intro: `Choose the source of the data. As the page opens it is the bytes sent and received by the ${EN.int(DATA_SOURCE.records)} connections of NSL-KDD, in logarithms: on the raw values a few huge connections decide everything (switch the scale to see it; sections 1.4 and 1.6 discuss it). Every choice recomputes sections 1 and 2.`,
    sourceLabel: 'Source',
    rhoLabel: (v) => `Correlation ρ of the population: ${EN.num(v, 2)}`,
    nLabel: (v) => `Points: ${EN.int(v)}`,
    newSample: 'Another sample',
    xLabel: 'X',
    yLabel: 'Y',
    classLabel: 'Connections',
    transformLabel: 'Scale',
    setLabel: 'Set',
    yoursNote: `The points are those of the box "Try it: your points", below: change them there.`,
    statsTitle: (label) => `The statistics of ${label}`,
    statsCols: { quantity: 'Quantity', x: 'X', y: 'Y' },
    statsRows: { n: 'Points n', mean: 'Mean', sd: 'Standard deviation (n - 1)', min: 'Minimum', max: 'Maximum' },
    together: (m) => `Covariance ${EN.sig(m.cov, 5)}; r = ${EN.num(m.r, 4)}, r² = ${EN.num(m.r2, 4)}.`,
    chartTitle: (names) => `${names.y} against ${names.x}: the points, the two regression lines and the centre`,
    weightsNote: 'Equal points are drawn once, with a circle that grows with how many times they appear.',
    constant: (name) => `${name} takes a single value in these data: the correlation does not exist. Choose another pair or another class.`,
    citation: `Data: ${DATA_SOURCE.dataset}, ${EN.int(DATA_SOURCE.records)} records. Licence: "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below." Paper: ${DATA_SOURCE.paper}.`,
    datasetLink: 'The page of the dataset (UNB)',
    paperLink: 'The paper (IEEE)',
    variables: {
      duration: 'length of the connection (seconds)',
      src_bytes: 'bytes from the client to the server',
      dst_bytes: 'bytes from the server to the client',
      count: 'connections to the same host in the last 2 seconds',
      srv_count: 'connections to the same service in the last 2 seconds',
      serror_rate: 'share of those to the same host with SYN errors',
      srv_serror_rate: 'share of those to the same service with SYN errors',
      rerror_rate: 'share of those to the same host that were rejected (REJ)',
      srv_rerror_rate: 'share of those to the same service that were rejected (REJ)',
      same_srv_rate: 'share of those to the same host that use the same service',
      diff_srv_rate: 'share of those to the same host that use other services',
      dst_host_count: 'connections with the same destination address (at most 255)',
      dst_host_srv_count: 'connections with the same destination port (at most 255)',
      dst_host_same_srv_rate: 'among the connections of dst_host_count, the share to the same service',
    },
    variablesTitle: 'The 14 numerical variables of NSL-KDD the page uses',
    variablesCols: { name: 'Variable', meaning: 'What it measures' },
    galtonSource: `Data: ${GALTON.source}. The heights of the women, mothers and daughters, are multiplied by 1.08, as Galton did; the open classes at the ends have the values of the data frame.`,
    anscombeSource: 'Data: F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician 27(1), 1973, 17-21.',
  },
  tryPoints: {
    intro: [
      `A click on an empty place of the chart adds a point, a point can be dragged with the mouse or a finger, a double click removes it (at least ${LIMITS.points[0]} always stay, at most ${EDITOR_MAX}). The two lines and the numbers follow while you drag. As it opens the box holds the 11 points of the first set of Anscombe: try moving a single point away from the others and watch how much r changes.`,
      'From the keyboard, with the chart selected: the arrows move the chosen point, Page Up and Page Down choose another one, + adds one in the middle, Delete removes it.',
    ],
    canvasLabel: 'Your points, to drag: arrows to move the chosen point, Page Up and Page Down to choose another, + to add one, Delete to remove it',
    point: (i, x, y) => `Point ${i + 1}: (${EN.plain(x)}, ${EN.plain(y)})`,
    textLabel: 'Or type or paste the points, one per line: x and y separated by a comma, a semicolon, a tab or a space (with a decimal comma use the semicolon or the space)',
    headerLabel: 'The first line holds the names of the columns',
    reset: 'Back to Anscombe I',
    use: 'Use them as the dataset of the page',
    inUse: 'They are the dataset of the page',
    errors: {
      empty: 'There are no points.',
      line: (n, text) => `Line ${n} ("${text}") does not hold two numbers.`,
      tooMany: `At most ${EN.int(LIMITS.points[1])} points.`,
      tooFew: `At least ${LIMITS.points[0]} points are needed.`,
      constant: 'One of the two columns takes a single value: the correlation does not exist.',
      editor: (n) => `The chart drags at most ${EDITOR_MAX} points: these ${EN.int(n)} stay in the text and in the computations only.`,
    },
    summary: (m) => `n = ${EN.int(m.n)}, r = ${EN.num(m.r, 4)}; Y on X: y = ${EN.sig(m.ayx)} + ${EN.sig(m.byx)} x; X on Y: x = ${EN.sig(m.axy)} + ${EN.sig(m.bxy)} y; sign · √(byx · bxy) = ${EN.num(m.gm, 4)}.`,
  },
  covariance: {
    paras: [
      `The covariance is the mean of the products of the deviations: every point brings (x_i - x̄)(y_i - ȳ), positive in the two quadrants where X and Y lie on the same side of their means (top right and bottom left), negative in the other two. If the first ones prevail the covariance is positive: when X is above its mean, Y tends to be too.`,
    ],
    formulas: 'Sxx = Σ (x_i - x̄)²      Syy = Σ (y_i - ȳ)²      Sxy = Σ (x_i - x̄)(y_i - ȳ)\nCov(X, Y) = Sxy / (n - 1)\nr = Sxy / √(Sxx Syy) = Cov(X, Y) / (s_X s_Y)',
    after: `The covariance has the units of X times those of Y: it changes if bytes become kilobytes, and its value alone does not say whether the link is strong. Dividing by the two standard deviations gives r, a pure number between -1 and 1 that does not change if X or Y are shifted or multiplied by a positive constant (a negative one only flips the sign). The divisor n - 1 (or n) cancels out: r is the same with either.`,
    chartTitle: (names) => `${names.y} against ${names.x}: in red the quadrants where the product of the deviations is positive, in blue where it is negative`,
    tableTitle: 'What every quadrant brings to Sxy',
    cols: { quadrant: 'Quadrant around the centre', count: 'Points', sum: 'Sum of the products', share: 'Share of Sxy' },
    result: (m, q) => `The agreeing quadrants bring ${EN.sig(q.upRight.sum + q.downLeft.sum, 5)}, the disagreeing ones ${EN.sig(q.upLeft.sum + q.downRight.sum, 5)}: Sxy = ${EN.sig(m.sxy, 5)}, and divided by √(Sxx Syy) = ${EN.sig(Math.sqrt(m.sxx) * Math.sqrt(m.syy), 5)} it gives r = ${EN.num(m.r, 4)}.`,
  },
  geometry: {
    paras: [
      `Put the n deviations in two vectors of R^n, x̃ = (x_1 - x̄, ..., x_n - x̄) and ỹ = (y_1 - ȳ, ..., y_n - ȳ). Then Sxy is their dot product, √Sxx and √Syy are their lengths, and r is the cosine of the angle θ between the two vectors:`,
    ],
    formulas: 'r = (x̃ · ỹ) / (|x̃| |ỹ|) = cos θ\n|x̃ · ỹ| ≤ |x̃| |ỹ|   (Cauchy-Schwarz)   =>   -1 ≤ r ≤ 1\n|r| = 1   <=>   ỹ = b x̃   <=>   the points lie on a line',
    after: [
      `The properties of r follow. |r| ≤ 1 is the Cauchy-Schwarz inequality, and |r| = 1 if and only if the two vectors are parallel, ỹ = b x̃: all the points lie on one line, increasing for r = 1 and decreasing for r = -1. r = 0 means orthogonal vectors. And the square of the cosine will say, in 2.5, how much of the length of ỹ projects onto x̃: it is the variance explained by the regression.`,
      `The mean is removed before measuring the angle. Without it the cosine would also depend on how far the data lie from the origin: that is the cosine similarity used to compare vectors of features (documents, traffic profiles), which for this reason is not the correlation.`,
    ],
    result: (m) => `In the chosen dataset |x̃| = ${EN.sig(m.normX, 5)}, |ỹ| = ${EN.sig(m.normY, 5)} and x̃ · ỹ = ${EN.sig(m.sxy, 5)}: cos θ = r = ${EN.num(m.r, 4)}, so θ = ${EN.num(m.angle, 1)}°.`,
  },
  limits: {
    intro: 'r sums up a cloud of points in a single number, and one number cannot say everything. Five situations fool it.',
    anscombeTitle: 'The same statistics, four shapes',
    anscombe: (f) => `Anscombe (1973) built four sets of 11 points with the same mean of X (${EN.num(f[0].meanX, 2)}) and nearly the same of Y (${EN.num(f[0].meanY, 2)}), the same variance, the same r (${EN.num(f[0].r, 3)}) and the same line y = ${EN.num(f[0].ayx, 2)} + ${EN.num(f[0].byx, 3)} x. The first is a linear cloud with noise, the second a perfect curve, the third a perfect line with one point out of place, the fourth a column of points with the same x plus one far point that alone creates all the correlation. Hence Anscombe's advice: look before computing.`,
    chartTitle: (k) => `Anscombe ${['I', 'II', 'III', 'IV'][k]}`,
    tableTitle: 'The statistics of the four sets',
    cols: { set: 'Set', meanX: 'Mean of X', meanY: 'Mean of Y', varX: 'Variance of X', varY: 'Variance of Y', r: 'r', line: 'Line of Y on X' },
    nonlinearTitle: 'A link that is not a line',
    nonlinear: (f) => `If X is symmetric around 0 and Y = X², Y is a function of X, the closest link there is, and yet Cov(X, X²) = E[X³] - E[X] E[X²] = 0. On the values -3, -2, ..., 3, r = ${EN.plain(f.square.r)}: exactly zero. Zero correlation means no linear link, not independence. The converse holds: two independent variables with finite variance have zero correlation.`,
    outlierTitle: 'A single point',
    outlier: `Every point enters r through the product of its deviations, and a far point has large deviations: it can create a correlation that is not there (Anscombe IV) or hide an almost perfect one (Anscombe III, where the other 10 points lie exactly on a line). In the box "Try it: your points" dragging one point is enough to see it.`,
    tailsTitle: 'Heavy tails',
    tails: (b) => `The bytes of NSL-KDD go from 0 to ${EN.int(b.max)}. On the raw values src_bytes and dst_bytes have r = ${EN.num(b.r, 3)}, almost zero. But in logarithms r = ${EN.num(b.rLog, 3)}, and Spearman's rank correlation on the raw values is ${EN.num(b.spearman, 3)}: the link is there and it is strong, it is only not linear, and a few huge connections decide the sum of the products.`,
    mixTitle: 'Different groups put together',
    mix: (b, classes) => `The same pair, in logarithms, class by class: ${listOf(b.byClass.filter((c) => c.cls !== 'all').map((c) => `${classes[c.cls]} r = ${EN.num(c.r, 3)}`), 'and')}, against ${EN.num(b.byClass[0].r, 3)} on all the connections together. The correlation of a mixture is stronger than the one inside every group, because the classes lie in different places of the plane and the line that joins them runs between their centres. It is the mechanism of Simpson's paradox of Homework #6, with numerical variables.`,
    mixCols: { cls: 'Connections', n: 'Number', r: 'r (in logarithms)' },
    causeTitle: 'Correlation is not causation',
    cause: `Finally r does not say who influences whom, nor whether a third variable lies behind both: in network connections the bytes sent and received grow together because both depend on the service (an FTP transfer, a web page), not because one causes the other. The cautions are those of Homework #6.`,
  },
  sampling: {
    paras: [
      `r computed on n points is a random variable: another sample from the same population would give another value. If the data come from a bivariate normal with correlation ρ, its law has been known exactly since 1915 (Fisher), here in the form of Hotelling (1953) with the hypergeometric function 2F1. For ρ = 0 it simplifies to a beta law, which gives the t test; for any ρ Fisher proposed the z transformation, nearly normal.`,
    ],
    formulas: 'f(r) = (n - 2) Γ(n - 1) (1 - ρ²)^((n-1)/2) (1 - r²)^((n-4)/2) / (√(2π) Γ(n - 1/2) (1 - ρ r)^(n - 3/2)) · 2F1(1/2, 1/2; n - 1/2; (1 + ρ r)/2)\nρ = 0:   T = r √(n - 2) / √(1 - r²)  has Student\'s t law with n - 2 degrees of freedom\nz = atanh(r) = ½ ln((1 + r)/(1 - r))  ≈  normal with mean atanh(ρ) and variance 1/(n - 3)\n95% interval for ρ:   tanh(z ± 1.96 / √(n - 3))',
    after: (mean, n, rho) => `Three consequences. The law of r is skewed when ρ ≠ 0, the more so the closer ρ is to ±1 and the smaller n is: r cannot exceed 1, and the tail stretches towards 0. The mean of r is a little closer to 0 than ρ: for n = ${EN.int(n)} and ρ = ${EN.num(rho, 2)} it is ${EN.num(mean, 4)}, computed by integrating the exact density. And Fisher's z straightens the law, making it nearly normal with a variance that does not depend on ρ: the intervals are built with it, and in 3.2 it estimates how many traces an attack needs.`,
    result: (m) => (m.fisher ? `In the chosen dataset: t = ${EN.num(m.t, 3)} with ${EN.int(m.df)} degrees of freedom, p ≈ ${EN.p(m.p, m.log10p)}; the 95% interval for ρ is [${EN.num(m.fisher.lo, 4)}, ${EN.num(m.fisher.hi, 4)}].` : `In the chosen dataset: t = ${EN.num(m.t, 3)} with ${EN.int(m.df)} degrees of freedom, p ≈ ${EN.p(m.p, m.log10p)}.`),
  },
  trySampling: {
    intro: `Choose n, ρ and how many samples, then press the button: the page draws the samples from a bivariate normal, computes r for each and draws their histogram, over Fisher's exact density (green) and the one there would be if z were exactly normal (dashed). With small n and large ρ the two part; with large n they coincide.`,
    nLabel: (v) => `Points per sample n = ${EN.int(v)}`,
    rhoLabel: (v) => `ρ = ${EN.num(v, 2)}`,
    countLabel: (v) => `Samples: ${EN.int(v)}`,
    run: 'Simulate',
    running: (done, B) => `Samples: ${EN.int(done)} of ${EN.int(B)}...`,
    chartTitle: (n, rho, B) => `r in ${EN.int(B)} samples of ${EN.int(n)} points with ρ = ${EN.num(rho, 2)}: histogram, exact density and Fisher's approximation`,
    result: (run, mean) => `Over ${EN.int(run.B)} samples the mean of r is ${EN.num(run.mean, 4)} (the exact mean is ${EN.num(mean, 4)}) and the standard deviation ${EN.num(run.sd, 4)}. Fisher's 95% interval contains ρ in ${EN.pct(run.covered / run.B)} of the cases; the t test rejects ρ = 0 at 5% in ${EN.pct(run.rejected / run.B)}${run.rho === 0 ? ': here ρ = 0 is true, so this is the probability of a type I error, 5% expected.' : ': here ρ = 0 is false, so this is the power of the test.'}`,
  },
  ranks: {
    paras: [
      `When the link is monotonic but not linear, or a few extreme values dominate, one can correlate the order instead of the values. Spearman (1904): Pearson's r computed on the ranks, where ties take the mean of their ranks. Kendall (1938): the difference between the concordant pairs of points (ordered the same way in X and in Y) and the discordant ones, divided by the number of pairs; with ties, the tau-b version.`,
    ],
    formulas: 'ρ_s = r(rank(x), rank(y))\nτ_b = (C - D) / √((n0 - n1)(n0 - n2)),   n0 = n(n - 1)/2,   n1, n2 = pairs tied in X and in Y\nC, D = concordant and discordant pairs',
    knight: (f) => `Counting C and D pair by pair takes n² steps: for the ${EN.int(DATA_SOURCE.records)} connections, ${EN.int(f.pairs)} pairs. The page uses Knight's algorithm (1966): it sorts the points by X and counts the discordant pairs as the inversions of the order of Y with a merge sort, in n log n steps. The tests of ρ_s and τ_b use, as SciPy does, the t law and the normal approximation with the variance corrected for ties.`,
    tableTitle: 'Pearson, Spearman and Kendall on the same data',
    cols: { dataset: 'Data', n: 'n', r: `Pearson's r`, rho: `Spearman's ρ`, tau: `Kendall's τ_b` },
    after: (rows) => {
      const by = Object.fromEntries(rows.map((r) => [r.key, r]));
      return `The differences tell the shape of the link. Anscombe III has r = ${EN.num(by.anscombe3.r, 3)} but ρ_s = ${EN.num(by.anscombe3.rho, 3)}: apart from one point, the order is perfect. On the bytes of NSL-KDD r = ${EN.num(by.nslBytes.r, 3)} against ρ_s = ${EN.num(by.nslBytes.rho, 3)}; same_srv_rate and diff_srv_rate have r = ${EN.num(by.nslSame.r, 3)} but ρ_s = ${EN.num(by.nslSame.rho, 3)}: an almost deterministic link (the more connections go to the same service, the fewer go to other services) that a line catches only in part. Where the data are an elliptical cloud, as in the simulated sample and in Galton, the three measures say the same thing (τ is always smaller in absolute value: it counts pairs, not distances).`;
    },
  },
  numerics: {
    paras: [
      `The textbook formulas, Sxx = Σ x² - (Σ x)²/n and the like, need a single pass, but on a computer they are dangerous: when the data lie far from 0 the two terms are huge and nearly equal, and their difference keeps only the rounding errors. It is catastrophic cancellation, and with security data it happens: an instant in Unix seconds is about 1.79 billion, in milliseconds 1.79 million million, and its square exceeds 2^53, beyond which doubles no longer represent every integer.`,
      `The table takes the first set of Anscombe and adds a constant to x (r does not change: 1.2 says so). Three ways to compute: plain sums in one pass; Welford's update (1962), one pass that keeps the means and the co-moments as it goes (what a program reading a log or the traces of an attack needs); two passes with Neumaier's compensated sums and the correction of Chan, Golub and LeVeque (1983), the method of the page. The last column is the exact r, computed with integers of any length as in 2.4.`,
    ],
    formulas: 'one pass:  Sxy = Σ x y - (Σ x)(Σ y)/n\nWelford:  dx = x_k - x̄_(k-1),   x̄_k = x̄_(k-1) + dx/k,   C_k = C_(k-1) + dx (y_k - ȳ_k)\ntwo passes:  Sxy = Σ (x - x̄)(y - ȳ) - Σ (x - x̄) Σ (y - ȳ) / n',
    tableTitle: 'r of Anscombe I with x shifted: three methods and the exact value',
    cols: { offset: 'Constant added to x', naive: 'Plain sums', welford: 'Welford', twoPass: 'Two passes (page)', exact: 'Exact' },
    offsets: ['0', '10^6', '10^8', '1.79 × 10^9 (Unix seconds)', '1.79 × 10^12 (Unix milliseconds)'],
    undefinedR: (sxx) => `does not exist (Sxx = ${EN.int(sxx)})`,
    engines: `One last detail. The four operations and the square root are correctly rounded by the IEEE 754 standard, and the computations of the page on raw values give the same result on every computer. Functions like Math.log10 instead are left by the ECMAScript standard to each implementation's approximation: two browsers can return doubles that differ in the last bit, and then the values in logarithms, and their exact digits beyond the fifteenth, change a little from one engine to another. This is why the checks compare the results with SciPy within a relative error of 10^-9, and the exact digits only on data written in decimal.`,
    after: (rows, b) => `With the shift of the milliseconds the plain sums give Sxx = ${EN.int(rows[4].naiveSxx)}, a negative sum of squares, and r does not exist; Welford keeps ${EN.int(Math.floor(-Math.log10(Math.abs(rows[4].welford - rows[4].exact) / Math.abs(rows[4].exact))))} correct digits; the two passes still give r within one unit in the last place. Digits are lost even without shifts: on the bytes of NSL-KDD, where the values reach ${EN.int(b.max)}, SciPy 1.17.1's pearsonr gives ${EN.exact(b.scipy)}, ${EN.int(b.scipyUlps)} units in the last place from the exact value ${EN.exact(b.exact)}; the page gets within ${EN.int(b.pageUlps)}.`,
  },
  regression: {
    intro: 'Correlation is symmetric: it says how close X and Y lie to a line, without saying which of the two explains the other. Regression chooses a direction: it looks for the line that best predicts Y when X is known.',
  },
  problem: {
    paras: [
      `For every point the line y = a + b x makes a vertical error, the residual e_i = y_i - a - b x_i. The regression problem, with the least squares criterion of Legendre (1805) and Gauss (1809), is to find the pair (a, b) that minimizes the sum of the squares of the residuals: a function of two variables, the functional of the assignment.`,
    ],
    formulas: 'F(a, b) = Σ_(i=1..n) (y_i - a - b x_i)²          (â, b̂) = argmin F(a, b)',
    why: `Why squares: they treat errors by excess and by defect alike, make F differentiable and give a solution in closed form. If the errors are normal, independent and with the same variance, minimizing F is maximizing the likelihood; and even without normality, among linear unbiased estimators those of least squares have the smallest variance (the Gauss-Markov theorem). The price: a large error weighs as its square, and an outlier drags the line (1.4).`,
  },
  solution: {
    derivatives: 'First way, with derivatives. F is a polynomial of degree two in a and b, and at the minimum both partial derivatives vanish:',
    formulasDerivatives: '∂F/∂a = -2 Σ (y_i - a - b x_i) = 0        =>   n a + (Σ x_i) b = Σ y_i\n∂F/∂b = -2 Σ x_i (y_i - a - b x_i) = 0    =>   (Σ x_i) a + (Σ x_i²) b = Σ x_i y_i',
    normal: 'These are the normal equations. From the first, ȳ = a + b x̄: the line passes through the centre (x̄, ȳ). Putting a = ȳ - b x̄ into the second:',
    formulasSolution: 'b̂ = Sxy / Sxx = r s_Y / s_X          â = ȳ - b̂ x̄',
    hessian: 'It is a minimum, not a maximum or a saddle: the Hessian matrix is constant, H = 2 [[n, Σ x_i], [Σ x_i, Σ x_i²]], with positive trace and determinant 4 (n Σ x_i² - (Σ x_i)²) = 4 n Sxx, positive as soon as the x are not all equal. H is positive definite, F is strictly convex and the stationary point is the only minimum.',
    square: 'Second way, without derivatives, by completing the squares. Writing y_i - a - b x_i = (ȳ - a - b x̄) + [(y_i - ȳ) - b (x_i - x̄)], the cross product vanishes (the deviations add up to 0), and the rest rearranges into three terms:',
    formulasSquare: 'F(a, b) = n (ȳ - a - b x̄)²  +  Sxx (b - b̂)²  +  Syy (1 - r²)',
    squareAfter: `The first two terms are squares, so never negative, and they vanish only for b = b̂ and a = ȳ - b̂ x̄; the third does not depend on (a, b). The minimum is therefore unique and equals F_min = Syy (1 - r²): the sum of the squares of the residuals is the variability of Y times 1 - r². It is the first link between regression and correlation: the closer |r| is to 1, the less is left to explain.`,
    ellipses: (c, m) => `The level curves of F are ellipses around the minimum. If x̄ is far from 0 compared with s_X they are narrow and tilted: a and b compensate each other, because raising the slope and lowering the intercept leaves the line almost still near the data. It is the sign of an ill-conditioned system: in the chosen dataset the matrix of the normal equations has condition number ${EN.sig(c.raw, 3)}. Centring x, that is, using as parameter the height of the line at the centre, a' = a + b x̄, separates the two terms, the ellipses stand straight and the condition number falls to ${EN.sig(c.centred, 3)} (the ratio between n = ${EN.int(m.n)} and Sxx = ${EN.sig(m.sxx, 4)}). This is why numerical programs centre the data before solving.`,
  },
  tryLine: {
    intro: `Two sliders move the line: the slope b and the height c of the line at the centre, x = x̄ (the intercept is a = c - b x̄). It starts as the horizontal line through ȳ, where F equals Syy. The first chart shows the data with your line and its residuals; the second the plane of the parameters, with the level curves of F, the minimum and your point. Below, F split into its three terms: bring the first two to zero.`,
    bLabel: (v) => `Slope b = ${EN.sig(v, 4)}`,
    cLabel: (v) => `Height at the centre c = ${EN.sig(v, 5)}`,
    best: 'Go to the minimum',
    restart: 'Start again',
    axisLabel: 'Horizontal axis of the plane',
    axes: { a: 'intercept a', centred: `height at the centre a'` },
    lineTitle: (names) => `Your line on the data (${names.y} against ${names.x}) and its residuals`,
    planeTitle: (centred) => (centred ? `The plane (a', b): the ellipses stand straight` : 'The plane (a, b): the level curves of F'),
    tooMany: `The residuals are drawn up to ${EN.int(RESIDUALS_LIMIT)} points: beyond that they would cover everything.`,
    cols: { term: 'Term', value: 'Value', zero: 'It vanishes when' },
    terms: { level: 'n (ȳ - a - b x̄)²', slope: 'Sxx (b - b̂)²', min: 'Syy (1 - r²)', total: 'F(a, b)' },
    zeros: { level: 'the line passes through the centre', slope: 'b = b̂', min: 'never: it is the minimum', total: '' },
    readout: (line, parts, m) => `Line y = ${EN.sig(line.a, 5)} + ${EN.sig(line.b, 4)} x: F(a, b) = ${EN.sig(parts.total, 6)}. The minimum is F = ${EN.sig(parts.min, 6)} at a = ${EN.sig(m.ayx, 5)}, b = ${EN.sig(m.byx, 4)}${parts.total > parts.min * (1 + 1e-9) + 1e-12 ? `: you are at ${EN.pct(parts.min / parts.total)} of the minimum.` : ': you are there.'}`,
  },
  lines: {
    paras: [
      `Predicting Y from X and predicting X from Y are two different problems, with two different answers. The regression line of Y on X minimizes the squares of the vertical gaps; the one of X on Y, x = a' + b' y, those of the horizontal gaps, with the roles of 2.2 swapped:`,
    ],
    formulas: 'Y on X:   y - ȳ = byx (x - x̄),   byx = Sxy / Sxx = r s_Y / s_X\nX on Y:   x - x̄ = bxy (y - ȳ),   bxy = Sxy / Syy = r s_X / s_Y\non the plane (x, y) the second has slope 1 / bxy = s_Y / (r s_X)\nangle between the two:   tan θ = (1 - r²)/|r| · s_X s_Y / (s_X² + s_Y²)',
    after: `Both pass through the centre (x̄, ȳ) and both have the sign of Sxy, that is of r. They coincide only if |r| = 1, when the points lie on a line and the two slopes on the plane, r s_Y/s_X and s_Y/(r s_X), are equal. In every other case the line of Y on X is flatter than the line of the standard deviations (slope ± s_Y/s_X) and the one of X on Y steeper: the first has the slope multiplied by |r|, the second divided. At the limit, r = 0, the first is horizontal (y = ȳ: knowing X does not help predict Y) and the second vertical (x = x̄): it is the case drawn on the blackboard next to the word Uncorrelated.`,
    chartTitle: (names) => `The two regression lines: ${names.y} on ${names.x} (solid) and ${names.x} on ${names.y} (dashed)`,
    result: (m, names, angle) => `In the chosen dataset: ${names.y} on ${names.x}, y = ${EN.sig(m.ayx, 5)} + ${EN.sig(m.byx, 5)} x; ${names.x} on ${names.y}, x = ${EN.sig(m.axy, 5)} + ${EN.sig(m.bxy, 5)} y, which on the plane has slope ${EN.sig(1 / m.bxy, 5)}. The angle between the two is ${EN.num(angle, 1)}°.`,
  },
  tryRho: {
    intro: `A slider chooses ρ and the page draws ${EN.int(RHO_POINTS)} points of a bivariate normal with that correlation and standard deviations 1: the two lines close like scissors as |ρ| approaches 1 and open at a right angle for ρ = 0. The dashed diagonal is the line y = x of the standard deviations, between the two.`,
    rhoLabel: (v) => `ρ = ${EN.num(v, 2)}`,
    chartTitle: (rho) => `${EN.int(RHO_POINTS)} points with ρ = ${EN.num(rho, 2)}: the two regression lines and the diagonal`,
    readout: (m, rho, angle) => `ρ = ${EN.num(rho, 2)}, r of the sample = ${EN.num(m.r, 3)}; slopes on the plane ${EN.num(m.byx, 3)} (Y on X) and ${Math.abs(m.bxy) < 1e-9 ? '∞' : EN.num(1 / m.bxy, 3)} (X on Y); angle between the lines ${EN.num(angle, 1)}°.`,
  },
  geometric: {
    paras: ['This is the check the assignment asks for. Multiplying the two regression coefficients, the two sums of squares cancel:'],
    formulas: 'byx · bxy = (Sxy / Sxx) · (Sxy / Syy) = Sxy² / (Sxx Syy) = r²\n=>   |r| = √(byx · bxy)\nbyx, bxy and r have the sign of Sxy   =>   r = sign(Sxy) · √(byx · bxy)',
    after: [
      `|r| is therefore the geometric mean of the two coefficients, and the sign is the common one of the two slopes: there is no increasing line of Y on X with a decreasing line of X on Y. Two consequences: byx · bxy ≤ 1, so if one slope is large the other is small; and byx = bxy only if s_X = s_Y, as for standardized data, where both slopes equal r.`,
      `In floating point the check cannot be an exact equality: r, byx and bxy are rounded to 53 bits, and √(byx · bxy) goes through two more roundings. This is why the table gives the difference in units in the last place (ulp): 0 or 1 means as equal as two doubles can be. Then the page does the computation again without rounding: every number becomes an exact fraction, with the decimal digits it is written with; the sums are integers of any length (BigInt); byx and bxy become fractions in lowest terms, their product is compared digit by digit with r² reduced on its own, and r is written with 30 exact decimals through the integer square root.`,
    ],
    tableTitle: 'The check on every dataset of the page',
    cols: { dataset: 'Data', n: 'n', byx: 'byx', bxy: 'bxy', gm: 'sign · √(byx · bxy)', r: 'r', ulps: 'Difference (ulp)', exact: 'byx · bxy = r², exact' },
    exactTitle: 'The chosen dataset, in exact arithmetic',
    exact: (e, ulps) => `r² in lowest terms is a fraction of ${EN.int(e.digits.num)} digits over ${EN.int(e.digits.den)}; byx · bxy, reduced on its own, is the same fraction: ${e.equal ? 'yes' : 'no'}. r = ${e.text}; r computed in floating point ${ulpEn(ulps)} the double nearest to the exact value.`,
    exactLimit: 'The exact computation is available for every dataset of the page; with many points it can take a few tenths of a second.',
    result: (rows) => `On all the ${EN.int(rows.length)} datasets of the table the identity is exact, and in floating point r and sign · √(byx · bxy) are at most ${EN.int(Math.max(...rows.map((r) => r.ulps)))} ${Math.max(...rows.map((r) => r.ulps)) === 1 ? 'unit' : 'units'} in the last place apart. Also in the two extreme cases: ρ = 0, where r is near 0 and so are both slopes, and the 50 points exactly on a decreasing line, where byx = bxy = -1 and r = -1.`,
  },
  explained: {
    paras: [
      `Every y_i splits into the prediction of the line and the residual: y_i - ȳ = (ŷ_i - ȳ) + (y_i - ŷ_i). Squaring and summing, the cross product vanishes (the normal equations say that the residuals are orthogonal to the constant and to the x), and the total variability splits in two:`,
    ],
    formulas: 'SST = Σ (y_i - ȳ)² = Syy\nSSR = Σ (ŷ_i - ȳ)² = byx² Sxx = r² Syy\nSSE = Σ e_i² = Syy (1 - r²)\nSST = SSR + SSE,    R² = SSR / SST = r²',
    after: `r² is the share of the variance of Y that the line explains: with r = 0.5 it is only 25%. It is also why a moderate correlation predicts little: the typical error of the prediction shrinks by the factor √(1 - r²), which for r = 0.5 is 0.87.`,
    chartTitle: (names) => `The residuals against ${names.x}: a shapeless cloud around 0 is what one hopes to see`,
    tableTitle: 'How the variability splits in the chosen dataset',
    cols: { part: 'Part', value: 'Value', share: 'Share of SST' },
    rows: { sst: 'SST, the total variability', ssr: 'SSR, explained by the line', sse: 'SSE, residual' },
    reading: 'How to read the plot of the residuals: a curve means that the relationship is not linear (Anscombe II), a fan that the variance changes with X, isolated points far from 0 that there are outliers.',
  },
  inference: {
    paras: [
      `If y_i = α + β x_i + ε_i with independent normal errors of variance σ², the estimated slope is normal with mean β and variance σ²/Sxx. Estimating σ² with s² = SSE/(n - 2) gives the standard errors and the t test:`,
    ],
    formulas: 'SE(b) = s / √Sxx,      SE(a) = s √(1/n + x̄²/Sxx),      s² = SSE / (n - 2)\nt = b / SE(b)  has the t law with n - 2 degrees of freedom if β = 0\n95% interval:   b ± t_(0.975; n-2) SE(b)\nb / SE(b) = r √(n - 2) / √(1 - r²)',
    after: 'The test of β = 0 and the test of ρ = 0 are the same test: b/SE(b) and r √(n - 2)/√(1 - r²) are the same quantity written in two ways. Asking whether the line is flat and asking whether the variables are correlated is the same question.',
    result: (m, names) => `In the chosen dataset: b = ${EN.sig(m.byx, 5)} ± ${EN.sig(m.seSlope, 3)} (95% interval: [${EN.sig(m.slopeInterval[0], 5)}, ${EN.sig(m.slopeInterval[1], 5)}]), a = ${EN.sig(m.ayx, 5)} ± ${EN.sig(m.seIntercept, 3)}. The t of the slope is ${EN.num(m.tSlope, 4)}, the one of r ${EN.num(m.t, 4)}; p ≈ ${EN.p(m.p, m.log10p)}: ${m.p < SIGNIFICANCE ? `at 5% the slope of ${names.y} on ${names.x} differs from zero` : 'at 5% a zero slope cannot be excluded'}.`,
  },
  mean: {
    galton: (m) => `The word regression comes from here. Galton (1886) tabulated the heights of 928 adult children of 205 couples, each against the mid-parent, the mean of father and mother (the heights of the women, mothers and daughters, multiplied by 1.08 to compare them with those of the men), and found that the children of very tall parents are tall, but less than their parents, and those of short parents short, but less: he called it regression towards mediocrity. In the line of the children on the parents the slope is ${EN.num(m.byx, 3)}, below 1, with r = ${EN.num(m.r, 3)}.`,
    galtonTitle: 'Galton: 928 children against the mid-parent, the two lines and the diagonal',
    property: (m) => `It is not a law of biology, it is a property of every regression line: in standard units the prediction is z_y = r z_x, and with |r| < 1 it always falls closer to the mean than the value it starts from. It also holds backwards: in the line of the parents on the children the slope is ${EN.num(m.bxy, 3)}, also below 1, and the parents of very tall children are tall, but less than their children. Neither line describes a process that repeats until everybody is equal: the spread of the heights stays the same from one generation to the next.`,
    security: `In security regression towards the mean is a classic trap. One picks the hosts that raised the most alarms today, applies a remedy, and tomorrow the alarms drop: they would have dropped anyway, because part of those alarms was the noise of the day. The simulation: ${EN.int(MEAN_DEFAULT.n)} hosts with a steady level and a daily noise, correlation ρ between the first and the second day; the noisiest ${EN.pct(MEAN_DEFAULT.top, 0)} of the first day is selected.`,
    rhoLabel: (v) => `Correlation between the two days ρ = ${EN.num(v, 1)}`,
    hostsTitle: (rho) => `${EN.int(MEAN_DEFAULT.n)} hosts, standardized alarms of day 1 and day 2 (ρ = ${EN.num(rho, 1)}); highlighted, the noisiest ${EN.pct(MEAN_DEFAULT.top, 0)} of day 1`,
    result: (t) => `On the first day the selected hosts lie on average ${EN.num(t.meanX, 2)} standard deviations above the mean; on the second day, with no intervention at all, ${EN.num(t.meanY, 2)}. The regression line predicted it: ${EN.num(t.predicted, 2)}, about r times the starting point (r = ${EN.num(t.model.r, 3)}). Without a comparison group, that drop would look like the effect of the remedy.`,
  },
  security: {
    intro: 'Correlation and regression are everyday tools in computer security: they tell which signals of a detection system are duplicates, how much one alarm explains another, and they are the core of one of the most effective attacks on cryptographic hardware. Two examples follow, on real data and on simulated traces.',
  },
  nslkdd: {
    paras: [
      `The 41 features of NSL-KDD are not independent: many measure the same thing from two sides. The matrix shows r for every pair of the 14 numerical columns of the page, positive correlations in red and negative ones in blue, the more intense the closer |r| is to 1; the columns are read with the numbers of the rows. You can switch to Spearman, choose a class of connections and take logarithms.`,
    ],
    methodLabel: 'Coefficient',
    classLabel: 'Connections',
    transformLabel: 'Scale',
    chartTitle: (method, cls) => `The correlation matrix (${method}) of the 14 variables, ${cls}`,
    canvasLabel: 'The correlation matrix: one cell per pair of variables',
    pairsTitle: 'The ten most correlated pairs',
    pairCols: { rank: '#', x: 'Variable', y: 'Variable', r: 'Correlation' },
    after: (pairs, names) => {
      const show = (k) => `${names[pairs[k].i]} and ${names[pairs[k].j]} (${EN.num(pairs[k].r, 3)})`;
      const errors = /error_rate/.test(names[pairs[0].i]) && /error_rate/.test(names[pairs[1].i]);
      return `The strongest pairs are near duplicates: ${show(0)}, ${show(1)}.${errors ? ' They are the shares of connections with errors (unanswered SYNs, or rejections) towards the same host and towards the same service in the last two seconds, which rise together during a SYN flood or a scan.' : ''} For a detector two variables with r near 1 carry almost the same information: correlation-based feature selection (CFS, Hall 1999) keeps only one, and a regression that uses both has unstable coefficients (multicollinearity: the condition number of 2.2, with more variables).`;
    },
    caution: 'Two cautions. r measures only the linear link, and with these heavy tails Spearman changes the picture a lot (try the button). And within a class some columns are constant, and their correlation does not exist: the grey cells.',
  },
  cpa: {
    paras: [
      `A CMOS circuit draws current when its bits change. Measuring the consumption of a smart card or of a microcontroller while it encrypts, one trace per plaintext, shows an echo of the values it is computing. Correlation power analysis (Brier, Clavier and Olivier, 2004) turns that echo into a key with Pearson's coefficient.`,
      `The first round of AES computes, for every byte j, v = p_j ⊕ k_j (AddRoundKey) and then S(v) (SubBytes). The model of the consumption is the Hamming weight, the number of bits set to 1: L = a + g · HW(S(p ⊕ k)) + noise. The attacker knows p but not k; a key byte however has only 256 values, and for each one the hypothesis h_i(k) = HW(S(p_i ⊕ k)) of every trace can be computed. The hypotheses are correlated with the measured consumption: the right key is the one with the highest correlation. Byte by byte, 16 × 256 hypotheses instead of 2^128 keys.`,
    ],
    formulas: 'h_i(k) = HW(S(p_i ⊕ k)),      r(k) = corr(h(k), L),      k̂ = argmax r(k)\nρ(k*) = √(2 / (2 + σ²))            (g = 1; the Hamming weight of a uniform byte has variance 8/4 = 2)\nρ(k* ⊕ d) = ρ(k*) κ(d),      κ(d) = corr(h(v ⊕ d), h(v)) over the 256 values of v\nN ≈ 3 + 2 z²_(1-α) / (atanh ρ - atanh ρ_w)² = 3 + 8 z²_(1-α) / (ln((1 + ρ)/(1 - ρ)) - ln((1 + ρ_w)/(1 - ρ_w)))²',
    regression: `Regression appears twice. The correlation of the right key is the square root of the explained variance: ρ² = Var(g · HW)/Var(L), the share of the consumption that the model explains. And looking for the key with the largest r is looking for the one whose regression line of the consumption on the model leaves the smallest residuals, because their sum of squares is Syy (1 - r²) (2.2). The linear regression attack of Schindler, Lemke and Paar (2005), which also estimates the weight of every bit, generalizes CPA in this sense (Doget, Prouff, Rivain and Standaert, 2011).`,
    ghosts: (sbox, xor) => `The wrong keys do not have zero correlation: their hypothesis is correlated with the right one with a coefficient κ(d) that depends only on the difference d = k ⊕ k* and can be computed exactly over the 256 values. They are the ghost peaks Brier, Clavier and Olivier already discussed. Before the S-box the trouble is serious: HW(v ⊕ d) and HW(v) have correlation 1 - HW(d)/4, that is ${EN.num(xor.one, 2)} for a key wrong in a single bit and ${EN.num(xor.complement, 0)} for the complement, which has the same |r| as the right key. After the S-box, built on purpose not to be linear, the strongest ghost has κ = ${EN.num(sbox.kappa, 4)} (for d = ${EN.hex(sbox.d)}). This is why CPA aims at the output of the S-box.`,
    traces: (z) => `How many traces are needed: the two z = atanh(r), of the right key and of the strongest ghost, have variance 1/(N - 3) each, so their difference 2/(N - 3); asking it to exceed z_(1-α) standard deviations gives the formula above. With ρ_w = 0 it is the rule the literature on power attacks has used since Mangard (2004); the page takes α = 10^-4, that is z = ${EN.num(z, 3)}.`,
    simulated: `The traces are simulated: a device that for every byte leaks the Hamming weight of v and then of S(v), with a normal noise of standard deviation σ, and the key of the example of FIPS-197 (2b7e1516 28aed2a6 abf71588 09cf4f3c). There is no real device and no measurement: it is the textbook model, which serves to watch the statistics at work.`,
  },
  tryCpa: {
    intro: 'Choose the noise σ, the number of traces, the byte of the key and the point to aim at. The first chart gives the correlation of each of the 256 hypotheses with the chosen traces (in red the right key, in orange the strongest ghost, dashed the threshold of the noise at the level 10^-4); the second follows the right key and the best wrong one as the traces grow.',
    sigmaLabel: (v) => `Noise σ = ${EN.num(v, 1)}`,
    tracesLabel: (v) => `Traces N = ${EN.int(v)}`,
    byteLabel: 'Byte of the key',
    targetLabel: 'Point aimed at',
    barsTitle: (N, j, target) => `The correlation of the 256 hypotheses on byte ${j} with ${EN.int(N)} traces (${target})`,
    evolutionTitle: (j) => `Byte ${j}: the right key, the best wrong one and the threshold of the noise, as the traces grow`,
    evolutionCols: { N: 'Traces', right: 'r of the right key', wrong: 'r of the best wrong one', key: 'Which', rank: 'Rank of the right one' },
    keyTitle: (N) => `The whole key with ${EN.int(N)} traces`,
    keyCols: { byte: 'Byte', found: 'Found', right: 'Right', rank: 'Rank', r: 'r of the right one' },
    keyResult: (k, hex) => `Key found: ${hex(k.bytes.map((b) => b.best))}; ${EN.int(k.found)} bytes of 16 right.`,
    result: (a, t) => `With ${EN.int(a.N)} traces and σ = ${EN.num(a.sigma, 1)} the right key ${EN.hex(a.right)} has r = ${EN.num(a.r[a.right], 4)} (expected ${EN.num(t.rho, 4)}) and ranks ${a.rank === 1 ? 'first' : EN.int(a.rank)} of 256; the strongest wrong one is ${EN.hex(a.ghost)}, with r = ${EN.num(a.r[a.ghost], 4)}. The regression of the consumption on the right model has slope ${EN.num(a.slope[a.right], 3)} (the true gain is 1) and the smallest sum of squared residuals of the 256.`,
    needed: (t, from) => `Fisher estimates that about ${EN.int(Math.ceil(t.traces))} traces are needed against the strongest ghost (expected ${EN.num(t.rhoGhost, 4)}), ${EN.int(Math.ceil(t.tracesAgainstZero))} against a key with correlation 0. ${from === null ? `Up to ${EN.int(CPA_SIZES[CPA_SIZES.length - 1])} traces the right key does not stay first here.` : `Here the right key stays first from ${EN.int(from)} traces on.`}`,
    xor: (a) => `Aiming at the output of AddRoundKey the complement of the key, ${EN.hex(a.right ^ 0xff)}, has r = ${EN.num(a.r[a.right ^ 0xff], 4)}, the exact opposite of the right key: with |r| it could not be told apart. With the sign, knowing that the consumption grows with the Hamming weight, it can; but the keys wrong in a single bit have r near 3/4 of the right one, and many more traces are needed.`,
  },
  defences: {
    paras: [
      `Seen through correlation, the classic countermeasures (Mangard, Oswald and Popp, 2007) are ways of lowering ρ. Noise (circuits that draw current at random, filtered power supplies) divides ρ by √(1 + σ²/2), and the number of traces grows about as 1/ρ², so as σ²: it slows the attack down, it does not stop it. Shuffling the order of the 16 bytes means that at the instant observed the target byte is processed only once in 16: ρ is divided by 16 and the traces multiplied by about 256.`,
      `Masking splits every intermediate value into two random shares, v ⊕ m and m, so that no single instant of the consumption is correlated with the true value: the first-order correlation becomes 0, and the attacker has to combine two instants, at a cost in traces that grows as a power of the noise. It is the lesson of 1.4 seen from the other side: zero correlation does not mean independence, and a higher-order attack looks precisely for the dependence that r does not see.`,
    ],
  },
  checks: {
    intro: `Every number of the page is checked against an independent reference: the data against a Python reading of the original files; r, the slopes and the exact digits against Python's fractions; the tests, the intervals and the rank correlations against SciPy 1.17.1; the laws against SciPy and mpmath; the methods of computation against the same operations in Python; the S-box against its construction by powers and the table of FIPS-197; the generator, the simulations and the traces against an independent Python port, where the attack computes the correlations directly over the traces.`,
    summary: (ok, total) => `${ok} of ${total} checks passed`,
    details: (n) => `The ${n} checks, one by one`,
    cols: { check: 'Check', expected: 'Expected', actual: 'Obtained', result: 'Result' },
    groups: { data: 'The data', correlation: 'Correlation', regression: 'Regression', identity: 'The identity of the assignment', laws: 'The laws', numerics: 'The methods of computation', cpa: 'CPA on AES', generator: 'The generator' },
    ok: 'passed',
    failed: 'failed',
  },
  tests: {
    intro: `The hypothesis tests of the page, at level α = ${EN.num(SIGNIFICANCE, 2)}. The expected outcome is the one theory or the known data predict; where it depends on the chosen dataset, the column says so.`,
    cols: { subject: 'What is tested', hypothesis: 'Null hypothesis H0', statistic: 'Statistic', p: 'p-value', verdict: 'Outcome', expected: 'Expected' },
    rows: {
      chosen: (label) => ({ subject: `The chosen dataset (${label})`, hypothesis: 'ρ = 0 (and equivalently β = 0)' }),
      anscombe1: { subject: 'Anscombe I (n = 11)', hypothesis: 'ρ = 0' },
      anscombe4: { subject: 'Anscombe IV: a single point makes the correlation', hypothesis: 'ρ = 0' },
      galton: { subject: 'Galton, children and parents', hypothesis: 'ρ = 0' },
      nslBytes: { subject: 'NSL-KDD, src_bytes and dst_bytes (Pearson)', hypothesis: 'ρ = 0' },
      simulatedZero: { subject: 'Simulated sample with ρ = 0, n = 1,000', hypothesis: 'ρ = 0' },
      nslSpearman: { subject: 'NSL-KDD, src_bytes and dst_bytes (Spearman)', hypothesis: 'no monotonic link' },
      anscombe4Kendall: { subject: 'Anscombe IV (Kendall)', hypothesis: 'no monotonic link' },
      sampling: (s) => ({ subject: `Try it 1.5: ${EN.int(s.B)} samples of ${EN.int(s.n)} points, ρ = ${EN.num(s.rho, 2)}`, hypothesis: 'ρ = 0, repeated on every sample' }),
      identity: { subject: '2.4: the identity r² = byx · bxy', hypothesis: '(an exact check, not a test)' },
      cpa: (c) => ({ subject: `3.2: CPA on byte ${c.j}, ${EN.int(c.N)} traces`, hypothesis: 'the right key cannot be told from the others' }),
    },
    verdicts: { reject: 'H0 rejected', accept: 'H0 not rejected' },
    expected: { reject: 'rejected', accept: 'not rejected (in 95% of samples)', depends: 'depends on the data', size: 'about 5% rejections', power: 'frequent rejections (power)', identity: 'exact on all', cpa: 'first with enough traces' },
    share: (v) => `${EN.pct(v)} rejections`,
    exactCount: (k, n) => `exact on ${EN.int(k)} of ${EN.int(n)}`,
    rank: (r) => (r === 1 ? 'right key first' : `right key ranked ${EN.int(r)}`),
    pending: 'Press "Simulate" in 1.5 to add the row of the simulations.',
  },
  history: {
    intro: 'From least squares to attacks on hardware, the ideas of the homework in chronological order.',
    items: [
      { year: '1805', title: 'Legendre', text: 'In an appendix to a book on the orbits of comets he publishes the method of least squares: choose the parameters that minimize the sum of the squares of the errors.' },
      { year: '1809', title: 'Gauss', text: 'In the Theoria motus he ties least squares to the normal law of errors, and says he has used them since 1795.' },
      { year: '1846', title: 'Bravais', text: 'Studying the errors in the position of a point he writes the normal density of two variables, with the term in their product; he does not read it as a measure of the link.' },
      { year: '1877', title: 'Galton', text: 'In sweet pea seeds he observes reversion: the offspring of large seeds are large, but less than their parents.' },
      { year: '1886', title: 'Galton', text: 'Regression towards Mediocrity in Hereditary Stature: 928 adult children, the slope about 2/3, the regression line and the ellipses of the bivariate normal.' },
      { year: '1888', title: 'Galton', text: 'Co-relations and their Measurement: the first coefficient of correlation, on measurements of the human body.' },
      { year: '1896', title: 'Pearson', text: 'Regression, Heredity, and Panmixia: the product-moment formula for r and its estimation, the one still in use.' },
      { year: '1897', title: 'Yule', text: 'On the Theory of Correlation: the regression lines as least squares lines, valid also outside the normal law.' },
      { year: '1904', title: 'Spearman', text: 'The Proof and Measurement of Association between Two Things: rank correlation, and the correction for errors of measurement.' },
      { year: '1908', title: 'Student', text: 'The t law, with which the test of ρ = 0 is made.' },
      { year: '1915', title: 'Fisher', text: 'The exact law of r in samples from the bivariate normal (Biometrika 10).' },
      { year: '1921', title: 'Fisher', text: 'The transformation z = atanh(r), nearly normal with variance 1/(n - 3).' },
      { year: '1938', title: 'Kendall', text: 'A New Measure of Rank Correlation: τ, counting concordant and discordant pairs.' },
      { year: '1953', title: 'Hotelling', text: 'New Light on the Correlation Coefficient and its Transforms: the density of r in the form with the hypergeometric function, the one of the page.' },
      { year: '1962', title: 'Welford', text: 'The one-pass method for sums of squares and of products, without cancellation.' },
      { year: '1966', title: 'Knight', text: `The computation of Kendall's τ in n log n steps with merge sort.` },
      { year: '1973', title: 'Anscombe', text: 'Graphs in Statistical Analysis: four sets with the same statistics and different shapes.' },
      { year: '1983', title: 'Chan, Golub and LeVeque', text: 'The error analysis of the algorithms for the variance, with the corrected two-pass algorithm.' },
      { year: '1999', title: 'Kocher, Jaffe and Jun', text: 'Differential Power Analysis: the key of a smart card from its power consumption.' },
      { year: '1999', title: 'Hall', text: 'Correlation-based feature selection (CFS): variables correlated with the class and little with each other.' },
      { year: '2004', title: 'Brier, Clavier and Olivier', text: `Correlation Power Analysis with a Leakage Model: CPA with Pearson's coefficient and the Hamming weight model.` },
      { year: '2004', title: 'Mangard', text: 'A statistical estimate of how many traces a power attack needs, to assess countermeasures at design time.' },
      { year: '2005', title: 'Schindler, Lemke and Paar', text: 'The stochastic model: the linear regression of the consumption on the bits of the intermediate value.' },
      { year: '2009', title: 'Tavallaee, Bagheri, Lu and Ghorbani', text: 'A Detailed Analysis of the KDD CUP 99 Data Set: NSL-KDD, with the test set used here.' },
      { year: '2011', title: 'Doget, Prouff, Rivain and Standaert', text: 'Univariate Side Channel Attacks and Leakage Modeling: the most used univariate attacks are CPA with different models, and linear regression does not need to know the model.' },
    ],
    after: 'History runs on two tracks that the homework crosses: the one of statistics, from Legendre to Fisher, and the one of computers and attacks, from Welford to CPA. The coefficient born to measure the inheritance of heights is the same one that today reads a key in the consumption of a chip.',
  },
  conclusion: {
    paras: (f) => [
      `The correlation r is the cosine of the angle between the deviations of X and of Y: a number between -1 and 1, equal to ±1 only if the points lie on a line and to 0 if their vectors are orthogonal. It measures the linear link and nothing else: Anscombe has four shapes with the same r, Y = X² has r = 0, and on the bytes of NSL-KDD r = ${EN.num(f.bytes.r, 3)} hides a link that Spearman measures at ${EN.num(f.bytes.spearman, 3)}.`,
      `Regression solves the least squares problem: F(a, b) = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²) has a single minimum, at b̂ = Sxy/Sxx and â = ȳ - b̂ x̄, and the minimum is Syy (1 - r²). The lines are two, Y on X and X on Y; both pass through the centre, they coincide for |r| = 1 and are perpendicular, parallel to the axes, for r = 0.`,
      `Their product is byx · bxy = r², so r = sign(Sxy) √(byx · bxy): on the chosen dataset (${f.label}) r = ${EN.num(f.m.r, 6)} and the geometric mean of the coefficients ${EN.num(f.m.gm, 6)}${f.exact ? ', and in exact arithmetic byx · bxy and r² are the same fraction' : ''}; on all the ${EN.int(f.identity)} datasets of the table of 2.4 the identity is exact.`,
      `In security correlation tells which signals of a detector are duplicates (in NSL-KDD up to r = ${EN.num(f.topPair, 3)}) and makes correlation power analysis work: with ${EN.int(f.cpa.N)} simulated traces and σ = ${EN.num(f.cpa.sigma, 1)} byte ${f.cpa.j} of the key ranks ${f.cpa.rank === 1 ? 'first' : EN.int(f.cpa.rank)} of 256. The defences lower ρ, and masking brings it to zero without making consumption and key independent.`,
    ],
  },
  legends: {
    points: 'points',
    yx: 'Y on X',
    xy: 'X on Y',
    centre: 'centre (x̄, ȳ)',
    residuals: 'residuals',
    quadrants: 'quadrants',
    simulated: 'simulated r',
    exact: 'exact density',
    fisher: `Fisher's approximation`,
    rho: 'ρ',
    yourLine: 'your line',
    yourResiduals: 'its residuals',
    best: 'least squares',
    levels: 'level curves of F',
    currentLevel: 'the level of your line',
    minimum: 'minimum',
    here: 'your line',
    diagonal: 'y = x',
    residualPoints: 'residuals',
    zero: 'zero',
    families: 'families',
    childOnParent: 'children on parents',
    parentOnChild: 'parents on children',
    hosts: 'hosts',
    day1: 'selected, day 1',
    day2: 'selected, day 2',
    rightKey: 'right key',
    ghostKey: 'strongest ghost',
    otherKeys: 'other keys',
    noise: 'noise threshold',
    bestWrong: 'best wrong one',
  },
  tips: {
    point: (names, x, y, count) => `${names.x} = ${EN.sig(x, 6)}, ${names.y} = ${EN.sig(y, 6)}${count > 1 ? `: ${EN.int(count)} points` : ''}`,
    centre: (x, y) => `Centre (x̄, ȳ) = (${EN.sig(x, 6)}, ${EN.sig(y, 6)})`,
    samplingBar: (from, to, count, share) => `r from ${EN.num(from, 3)} to ${EN.num(to, 3)}: ${EN.int(count)} samples (${EN.pct(share)})`,
    minimum: (a, b, F) => `Minimum: a = ${EN.sig(a, 5)}, b = ${EN.sig(b, 5)}, F = ${EN.sig(F, 6)}`,
    here: (a, b, F, c) => `Your line: a = ${EN.sig(a, 5)}${c === null ? '' : ` (height at the centre ${EN.sig(c, 5)})`}, b = ${EN.sig(b, 5)}, F = ${EN.sig(F, 6)}`,
    residual: (name, x, e, count) => `${name} = ${EN.sig(x, 6)}, residual ${EN.sig(e, 4)}${count > 1 ? `: ${EN.int(count)} points` : ''}`,
    family: (x, y, count, predicted) => `Mid-parent ${EN.num(x, 1)}, child ${EN.num(y, 1)}: ${EN.int(count)} ${count === 1 ? 'child' : 'children'}; the line predicts ${EN.num(predicted, 2)}`,
    day1: (v) => `The hosts selected on day 1: on average ${EN.num(v, 2)}`,
    day2: (v, p) => `The same on day 2: on average ${EN.num(v, 2)} (the line predicts ${EN.num(p, 2)})`,
    host: (i, x, y, chosen) => `Host ${i}: day 1 ${EN.num(x, 2)}, day 2 ${EN.num(y, 2)}${chosen ? ' (selected)' : ''}`,
    cell: (a, b, v) => (v === null ? `${a} and ${b}: one of the two is constant` : `${a} and ${b}: r = ${EN.num(v, 3)}`),
    guess: (k, r, slope, right) => `Hypothesis 0x${k.toString(16).padStart(2, '0')}${right ? ' (the right key)' : ''}: r = ${EN.num(r, 4)}, slope ${EN.num(slope, 3)}`,
    evolution: (N, right, wrong, key, rank) => [`${EN.int(N)} traces`, right !== null && `right r = ${EN.num(right, 4)}`, wrong !== null && `best wrong 0x${key.toString(16).padStart(2, '0')} r = ${EN.num(wrong, 4)}`, `rank ${EN.int(rank)}`].filter(Boolean).join(', '),
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English, with the data of NSL-KDD, Anscombe and Galton inside: after extracting the archive it opens with a double click on index.html, even offline. With node homework8.js it prints correlation, lines, the identity (also exact), the tests, the CPA attack and the checks in the terminal; --data, --file (any CSV), --rho, --n, --x, --y, --class, --log, --sigma and --traces change the parameters.',
    contents: 'Contents: index.html, style.css, homework8.js (data, computations, charts and command line), app.js (interface and texts), README.txt.',
    zip: 'Download homework8',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'Correlation and regression: the least squares functional, the two lines, r as the geometric mean of the coefficients, on NSL-KDD, Anscombe, Galton and correlation power analysis on AES.',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
  },
};

const HW8_TEXTS = { it, en };

return { originalAssignment, HW8_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw8/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework8.js, con i dati di NSL-KDD, Anscombe e Galton).
// La build (build/homework-standalone.js) lo unisce a view.js e texts.js in
// un unico app.js, uno script classico che si apre anche da file:// con un
// doppio clic su index.html.
//
// I calcoli lenti (le verifiche, le tabelle su tutti i dataset) partono dopo
// il primo disegno; la simulazione della legge di r avanza un poco a ogni
// fotogramma, cosi' l'istogramma cresce sotto gli occhi.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
const hw = Homework8;
const view = view$;
const { HW8_TEXTS, originalAssignment } = texts$;
const kit = kitDom$;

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

// I campi non devono passare per correttori o completamenti.
const PRIVATE_FIELD = {
  autocomplete: 'off',
  autocorrect: 'off',
  autocapitalize: 'none',
  spellcheck: 'false',
  'data-gramm': 'false',
  'data-lpignore': 'true',
};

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

const startPoints = () => ({ xs: Float64Array.from(hw.START_POINTS.xs), ys: Float64Array.from(hw.START_POINTS.ys), names: null });

const state = {
  lang: initialLanguage(),
  // il dataset (X, Y) delle sezioni 1 e 2, e i punti di chi legge
  choice: { ...view.DATA_DEFAULT },
  yours: startPoints(),
  draft: null,
  sampling: { ...view.SAMPLING_START, replay: 0 },
  line: null,
  centred: false,
  rho: view.RHO_DEFAULT,
  mean: view.MEAN_START,
  matrix: { ...view.MATRIX_START },
  cpa: { ...view.CPA_START },
};
let text = HW8_TEXTS[state.lang];
const regions = {};
// il dataset scelto e i suoi numeri: { key, points, m, names, label, exact }
let data = null;
// i calcoli lenti, fatti una volta dopo il primo disegno
let facts = null;
let identity = null;
let ranks = null;
let checkRows = null;
// i risultati delle prove che entrano nel riepilogo e nelle conclusioni
let samplingRun = null;
let attack = null;
let topPairs = null;
// la simulazione della legge di r: il fotogramma in attesa
const sampling = { frame: 0 };

// ---------------------------------------------------------------------------
// DOM: un aiutante minimo, i grafici e il loro ridisegno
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
const caption = (...children) => h('div', { class: 'caption line', 'aria-live': 'polite' }, children);
const strong = (t) => h('p', null, h('strong', { text: t }));
const note = (t) => h('p', { class: 'note', text: t });
const tryBox = (id, label, ...children) => h('div', { class: 'try' }, title(id, 2, label), children);

// what the reader hid in the legends of the charts that are built again (another dataset, a slider)
const kept = {};
const keep = (name) => {
  if (!kept[name]) kept[name] = new Set();
  return kept[name];
};

/**
 * A chart (chartkit/kitDom.js): drawn by homework8.js, with its legend
 * (`items`), its label under the pointer, the table tied to it (`link`)
 * and zoom on every chart with continuous axes. `keep` is the set of
 * hidden items that outlives the chart.
 */
function figure(label, draw, chartData, { wide = true, tip = null, items = null, note: noteText = null, link = null, table: tableId = null, keep: hiddenItems = null } = {}) {
  return kit.createFigure({ label, draw, data: chartData, palette: palette(), lib: hw, schedule: view.scheduleFrameJob, lang: state.lang, tip, items, note: noteText, link, table: tableId, keep: hiddenItems, wide });
}

/** Redraws a chart in place, with new data, label and tip, without replacing its canvas. */
function refreshFigure(fig, label, chartData, tip) {
  fig.kit.setData(chartData);
  fig.kit.setTip(tip);
  fig.kit.setLabel(label);
}

/** Replaces the content of a region, releasing the charts it contained and their labels. */
function fill(region, ...nodes) {
  if (!region) return;
  kit.releaseFigures(region);
  region.replaceChildren(...nodes.flat(Infinity).filter((n) => n !== null && n !== undefined && n !== false));
}

/** A table: column headers, then rows of cells, each { text | node, class?, head? }; `id` for a table tied to a chart. */
function table(className, headers, rows, id = null) {
  return h(
    'div',
    { class: 'scroll' },
    h(
      'table',
      { id, class: `table ${className}` },
      h('thead', null, h('tr', null, headers.map((x) => h('th', { scope: 'col', text: x })))),
      h(
        'tbody',
        null,
        rows.map((row) => h(
          'tr',
          { class: row.class || null },
          row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { scope: cell.head ? 'row' : null, 'data-label': cell.head ? null : headers[i], class: cell.class || null }, cell.node || cell.text)),
        )),
      ),
    ),
  );
}

/** A choice among a few values: the pressed button is the active one. */
function choices(label, options, value, onChange) {
  const buttons = options.map(([key, name]) => h('button', { type: 'button', class: 'btn alt', 'aria-pressed': String(key === value), text: name, onclick: () => select(key) }));
  function select(key) {
    options.forEach(([k], i) => buttons[i].setAttribute('aria-pressed', String(k === key)));
    onChange(key);
  }
  return h('div', { class: 'choices', role: 'group', 'aria-label': label }, h('span', { class: 'choices-label', text: label }), buttons);
}

/** A slider on indices from 0 to max; label(text) changes its label. */
function slider(id, label, max, value, onChange) {
  const labelEl = h('label', { for: id, text: label });
  const input = h('input', { id, type: 'range', min: 0, max, step: 1, value, 'aria-valuetext': label, oninput: (e) => onChange(Number(e.target.value)) });
  return {
    el: h('div', { class: 'slider' }, labelEl, input),
    input,
    label(textLabel) {
      labelEl.textContent = textLabel;
      input.setAttribute('aria-valuetext', textLabel);
    },
  };
}

/** A choice from a long list (the variables of NSL-KDD, the bytes of the key). */
function select(id, label, options, value, onChange) {
  return h(
    'div',
    null,
    h('label', { for: id, text: label }),
    h('select', { id, onchange: (e) => onChange(e.target.value) }, options.map(([key, name]) => h('option', { value: key, text: name, selected: String(key) === String(value) }))),
  );
}

const SECTION_CLASS = 'section';

// ---------------------------------------------------------------------------
// Il dataset scelto e i suoi numeri
// ---------------------------------------------------------------------------

function computeDataset() {
  const points = hw.datasetPoints(view.datasetChoice(state.choice, state.yours));
  const m = hw.bivariate(points.xs, points.ys);
  let exact = null;
  if (m.r !== null) {
    const e = hw.exactCheck(points.xs, points.ys);
    exact = { e, ulps: e.ok ? hw.ulpDistance(m.r, e.rDouble) : null };
  }
  data = {
    key: view.datasetKey(state.choice, state.yours),
    points,
    m,
    names: view.datasetNames(state.choice, text, state.yours.names),
    label: view.datasetLabel(state.choice, text),
    exact,
  };
}

const usable = () => data && data.m.r !== null;

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw8-assignment', 0, text.sections.assignment),
    paras(text.assignment.intro),
    h(
      'details',
      { class: 'original', open: true },
      h('summary', { text: text.assignment.originalTitle }),
      note(text.assignment.originalNote),
      h('blockquote', { lang: 'en' }, h('ul', { class: 'plain-list' }, originalAssignment().map((block) => h('li', { text: block.text })))),
    ),
  );
}

// ---------------------------------------------------------------------------
// 1.1 Il dataset
// ---------------------------------------------------------------------------

function datasetControls() {
  const D = text.dataset;
  const N = text.names;
  const F = text.fmt;
  const c = state.choice;
  const set = (patch) => {
    Object.assign(state.choice, patch);
    if ('source' in patch) fill(regions.controls, datasetControls());
    changeDataset();
  };
  const out = [choices(D.sourceLabel, hw.SOURCES.map((s) => [s, N.sources[s]]), c.source, (source) => set({ source }))];
  if (c.source === 'simulated') {
    const rho = slider('hw8-sim-rho', D.rhoLabel(hw.RHOS[c.rho]), hw.RHOS.length - 1, c.rho, (v) => {
      rho.label(D.rhoLabel(hw.RHOS[v]));
      set({ rho: v });
    });
    const n = slider('hw8-sim-n', D.nLabel(hw.SIM_SIZES[c.n]), hw.SIM_SIZES.length - 1, c.n, (v) => {
      n.label(D.nLabel(hw.SIM_SIZES[v]));
      set({ n: v });
    });
    out.push(rho.el, n.el, h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: D.newSample, onclick: () => set({ draw: c.draw + 1 }) })));
  } else if (c.source === 'nslkdd') {
    const variables = (other) => hw.NSL_VARIABLES.filter((v) => v !== other).map((v) => [v, v]);
    out.push(
      h('div', { class: 'selects' }, select('hw8-nsl-x', D.xLabel, variables(c.y), c.x, (x) => set({ x, source: 'nslkdd' })), select('hw8-nsl-y', D.yLabel, variables(c.x), c.y, (y) => set({ y, source: 'nslkdd' }))),
      choices(D.classLabel, [['all', N.allClasses], ...hw.CLASSES.map((k) => [k, N.classes[k]])], c.cls, (cls) => set({ cls })),
      choices(D.transformLabel, hw.TRANSFORMS.map((t) => [t, N.transforms[t]]), c.transform, (transform) => set({ transform })),
    );
  } else if (c.source === 'anscombe') {
    out.push(choices(D.setLabel, [0, 1, 2, 3].map((k) => [k, ['I', 'II', 'III', 'IV'][k]]), c.set, (s) => set({ set: s })));
  } else if (c.source === 'yours') out.push(note(D.yoursNote));
  return out;
}

function datasetStats() {
  const D = text.dataset;
  const F = text.fmt;
  const { m } = data;
  const rows = [
    [D.statsRows.mean, F.sig(m.meanX, 6), F.sig(m.meanY, 6)],
    [D.statsRows.sd, F.sig(m.sdX, 5), F.sig(m.sdY, 5)],
    [D.statsRows.min, F.sig(m.minX, 6), F.sig(m.minY, 6)],
    [D.statsRows.max, F.sig(m.maxX, 6), F.sig(m.maxY, 6)],
  ];
  return [
    subtitle(D.statsTitle(data.label)),
    table('compact num', [D.statsCols.quantity, D.statsCols.x, D.statsCols.y], [{ cells: [{ head: true, text: D.statsRows.n }, { text: F.int(m.n) }, { text: '' }] }, ...rows.map(([name, x, y]) => ({ cells: [{ head: true, text: name }, { text: x }, { text: y }] }))]),
    m.r !== null && strong(D.together(m)),
  ];
}

function datasetSources() {
  const D = text.dataset;
  const c = state.choice;
  if (c.source === 'galton') return note(D.galtonSource);
  if (c.source === 'anscombe') return note(D.anscombeSource);
  if (c.source !== 'nslkdd') return null;
  return [
    h('details', { class: 'details' }, h('summary', { text: D.variablesTitle }), table('compact', [D.variablesCols.name, D.variablesCols.meaning], hw.NSL_VARIABLES.map((v) => ({ cells: [{ head: true, node: h('code', { text: v }) }, { text: D.variables[v] }] })))),
    note(D.citation),
    h('p', { class: 'actions' }, h('a', { href: hw.DATA_SOURCE.url, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: D.datasetLink }), h('a', { href: hw.DATA_SOURCE.paperUrl, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: D.paperLink })),
  ];
}

function datasetChart() {
  const D = text.dataset;
  const F = text.fmt;
  const { points, m, names } = data;
  if (m.r === null) return h('p', { text: D.constant(m.constantX ? names.x : names.y) });
  const chart = view.scatterData(points, m, names, { decimal: F.decimal });
  return h('div', { class: 'charts' }, figure(D.chartTitle(names), hw.drawPlane, chart.data, { tip: view.tips.scatter(chart.groups, m, names, text.tips), items: view.legends.scatter(text), keep: keep('dataset'), note: chart.data.points[0].weights ? D.weightsNote : null }));
}

// ---------------------------------------------------------------------------
// Prova: i vostri punti
// ---------------------------------------------------------------------------

function pointsSummary() {
  const T = text.tryPoints;
  const m = hw.bivariate(state.yours.xs, state.yours.ys);
  const out = [];
  if (state.yours.xs.length > hw.EDITOR_MAX) out.push(note(T.errors.editor(state.yours.xs.length)));
  out.push(caption(h('p', null, h('strong', { text: m.r === null ? T.errors.constant : T.summary(m) }))));
  return out;
}

/** The points changed (dragged, typed or reset): the summary follows, and the page if they are its dataset. */
function pointsChanged() {
  fill(regions.pointsSummary, pointsSummary());
  if (state.choice.source === 'yours') scheduleDatasetChange();
}

function tryPointsBlock() {
  const T = text.tryPoints;
  const F = text.fmt;
  if (state.draft === null) state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, F.decimal), header: false };
  const canvas = h('canvas', { class: 'chart editor', tabindex: 0, role: 'application', 'aria-label': T.canvasLabel });
  const labels = { point: T.point, xName: state.yours.names ? state.yours.names.x : 'X', yName: state.yours.names ? state.yours.names.y : 'Y' };
  const shown = state.yours.xs.length <= hw.EDITOR_MAX ? state.yours : { xs: state.yours.xs.slice(0, hw.EDITOR_MAX), ys: state.yours.ys.slice(0, hw.EDITOR_MAX) };
  let editorChart = null;
  const textarea = h('textarea', { id: 'hw8-points-input', rows: 8, ...PRIVATE_FIELD, 'aria-describedby': 'hw8-points-help' });
  textarea.value = state.draft.text;
  const help = h('p', { id: 'hw8-points-help', class: 'note', 'aria-live': 'polite' });
  const editor = hw.attachPointsEditor(canvas, {
    xs: shown.xs,
    ys: shown.ys,
    palette: palette(),
    decimal: F.decimal,
    labels,
    onChange: (p) => {
      state.yours = { ...state.yours, xs: p.xs, ys: p.ys };
      state.draft = { text: hw.formatPoints(p.xs, p.ys, F.decimal), header: false };
      textarea.value = state.draft.text;
      header.checked = false;
      textarea.removeAttribute('aria-invalid');
      help.textContent = '';
      help.className = 'note';
      pointsChanged();
    },
    requestDraw: () => editorChart && editorChart.redraw(),
  });
  const { stage, chart } = kit.createSourceStage(canvas, editor, { palette: palette(), lib: hw, lang: state.lang, zoom: { drag: false, panKeys: 'shift' } });
  editorChart = chart;
  const items = view.legends.scatter(text);
  const hidden = keep('points');
  editor.setHidden(kit.partsOf(items, hidden));
  const legendEl = kit.legend(items, (parts) => editor.setHidden(parts), hidden, palette());
  const typed = () => {
    state.draft = { text: textarea.value.slice(0, 2000000), header: header.checked };
    const r = hw.parsePoints(state.draft.text, { header: state.draft.header });
    if (!r.ok) {
      textarea.setAttribute('aria-invalid', 'true');
      help.className = 'check is-bad';
      help.textContent = r.error === 'line' ? T.errors.line(r.line, r.text) : T.errors[r.error];
      return;
    }
    textarea.removeAttribute('aria-invalid');
    help.className = 'note';
    help.textContent = '';
    state.yours = { xs: r.xs, ys: r.ys, names: r.names };
    const first = r.xs.length <= hw.EDITOR_MAX ? r : { xs: r.xs.slice(0, hw.EDITOR_MAX), ys: r.ys.slice(0, hw.EDITOR_MAX) };
    editor.setLabels({ point: T.point, xName: r.names ? r.names.x : 'X', yName: r.names ? r.names.y : 'Y' });
    editor.setPoints(first.xs, first.ys);
    pointsChanged();
  };
  textarea.addEventListener('input', typed);
  const header = h('input', { type: 'checkbox', onchange: typed });
  header.checked = state.draft.header;
  const reset = () => {
    state.yours = startPoints();
    state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, F.decimal), header: false };
    textarea.value = state.draft.text;
    header.checked = false;
    textarea.removeAttribute('aria-invalid');
    help.textContent = '';
    editor.setLabels({ point: T.point, xName: 'X', yName: 'Y' });
    editor.setPoints(state.yours.xs, state.yours.ys);
    pointsChanged();
  };
  const useButton = h('button', { type: 'button', class: 'btn', text: state.choice.source === 'yours' ? T.inUse : T.use, disabled: state.choice.source === 'yours', onclick: () => {
    state.choice.source = 'yours';
    fill(regions.controls, datasetControls());
    changeDataset();
  } });
  regions.useButton = useButton;
  regions.pointsSummary = h('div', null, pointsSummary());
  return tryBox(
    'hw8-try-points',
    text.sections.tryPoints,
    paras(T.intro),
    stage,
    legendEl,
    regions.pointsSummary,
    h('div', { class: 'pairs-input' }, h('label', { for: 'hw8-points-input', text: T.textLabel }), textarea, h('label', { class: 'checkbox' }, header, T.headerLabel), help),
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: T.reset, onclick: reset }), useButton),
  );
}

// ---------------------------------------------------------------------------
// 1.2 - 1.7
// ---------------------------------------------------------------------------

const QUADRANTS = ['upRight', 'downLeft', 'upLeft', 'downRight', 'axes'];

function covarianceBlock() {
  const C = text.covariance;
  const F = text.fmt;
  const { points, m, names } = data;
  const chart = view.scatterData(points, m, names, { quadrants: true, lines: false, both: false, decimal: F.decimal });
  const q = view.quadrantSums(points, m);
  return [
    paras(C.paras),
    formulas(C.formulas),
    h('p', { text: C.after }),
    h('div', { class: 'charts' }, figure(C.chartTitle(names), hw.drawPlane, chart.data, { tip: view.tips.scatter(chart.groups, m, names, text.tips), items: view.legends.quadrants(text), keep: keep('quadrants') })),
    subtitle(C.tableTitle),
    table(
      'compact num',
      [C.cols.quadrant, C.cols.count, C.cols.sum, C.cols.share],
      QUADRANTS.filter((k) => k !== 'axes' || q.axes.count > 0).map((k) => ({ cells: [{ head: true, text: text.names.quadrants[k] }, { text: F.int(q[k].count) }, { text: F.sig(q[k].sum, 5) }, { text: m.sxy !== 0 ? F.pct(q[k].sum / m.sxy) : F.na }] })),
    ),
    caption(h('p', null, h('strong', { text: C.result(m, q) }))),
  ];
}

function geometryBlock() {
  const G = text.geometry;
  return [paras(G.paras), formulas(G.formulas), caption(h('p', null, h('strong', { text: G.result(data.m) }))), paras(G.after)];
}

function limitsBlock() {
  const L = text.limits;
  const F = text.fmt;
  const sets = view.anscombeData(F.decimal);
  const items = view.legends.anscombe(text);
  const hidden = keep('anscombe');
  const figs = sets.map((s, k) => figure(L.chartTitle(k), hw.drawPlane, s.data, { wide: false, tip: view.tips.anscombe(k, text.tips) }));
  const parts = () => kit.partsOf(items, hidden);
  figs.forEach((fig) => fig.kit.setHidden(parts()));
  const b = facts.bytes;
  return [
    h('p', { text: L.intro }),
    subtitle(L.anscombeTitle),
    h('p', { text: L.anscombe(facts.anscombe) }),
    h('div', { class: 'charts' }, figs),
    kit.legend(items, (p) => figs.forEach((fig) => fig.kit.setHidden(p)), hidden, palette()),
    subtitle(L.tableTitle),
    table(
      'compact num',
      ['set', 'meanX', 'meanY', 'varX', 'varY', 'r', 'line'].map((c) => L.cols[c]),
      facts.anscombe.map((m, k) => ({ cells: [{ head: true, text: ['I', 'II', 'III', 'IV'][k] }, { text: F.num(m.meanX, 3) }, { text: F.num(m.meanY, 3) }, { text: F.num(m.varX, 3) }, { text: F.num(m.varY, 3) }, { text: F.num(m.r, 4) }, { text: `y = ${F.num(m.ayx, 3)} + ${F.num(m.byx, 4)} x` }] })),
    ),
    subtitle(L.nonlinearTitle),
    h('p', { text: L.nonlinear(facts) }),
    subtitle(L.outlierTitle),
    h('p', { text: L.outlier }),
    subtitle(L.tailsTitle),
    h('p', { text: L.tails(b) }),
    subtitle(L.mixTitle),
    table('compact num', [L.mixCols.cls, L.mixCols.n, L.mixCols.r], b.byClass.map((c) => ({ cells: [{ head: true, text: c.cls === 'all' ? text.names.allClasses : text.names.classes[c.cls] }, { text: F.int(c.n) }, { text: F.num(c.r, 3) }] }))),
    h('p', { text: L.mix(b, text.names.classes) }),
    subtitle(L.causeTitle),
    h('p', { text: L.cause }),
  ];
}

function samplingBlock() {
  const S = text.sampling;
  const mean = hw.rMean(hw.SAMPLING_DEFAULT.rho, hw.SAMPLING_DEFAULT.n);
  return [paras(S.paras), formulas(S.formulas), h('p', { text: S.after(mean, hw.SAMPLING_DEFAULT.n, hw.SAMPLING_DEFAULT.rho) }), usable() && caption(h('p', null, h('strong', { text: S.result(data.m) })))];
}

function trySamplingBlock() {
  const T = text.trySampling;
  const F = text.fmt;
  const s = state.sampling;
  const chartBox = h('div', { class: 'charts' });
  const status = h('div', { class: 'caption line', 'aria-live': 'polite' });
  let fig = null;
  const params = () => ({ n: hw.SAMPLING_SIZES[s.n], rho: hw.SAMPLING_RHOS[s.rho], B: hw.SAMPLING_COUNTS[s.B] });
  const draw = (rs, done, final) => {
    const { n, rho, B } = params();
    const chart = hw.samplingChart({ rs, rho, n }, { decimal: F.decimal });
    const label = T.chartTitle(n, rho, final ? B : done);
    const tip = view.tips.sampling(chart, text.tips);
    if (fig) refreshFigure(fig, label, chart, tip);
    else {
      fig = figure(label, hw.drawHistogram, chart, { tip, items: view.legends.sampling(text), keep: keep('sampling') });
      chartBox.replaceChildren(fig);
    }
  };
  const run = () => {
    cancelAnimationFrame(sampling.frame);
    const { n, rho, B } = params();
    const mean = hw.rMean(rho, n);
    const steps = hw.samplingSteps(n, rho, B, hw.DEFAULT_SEED, { slice: reducedMotion() ? B + 1 : view.samplingSlice(n) });
    const tick = () => {
      const step = steps.next();
      if (step.done) {
        samplingRun = step.value;
        draw(step.value.rs, B, true);
        status.replaceChildren(h('p', null, h('strong', { text: T.result(step.value, mean) })));
        updateTests();
      } else {
        draw(step.value.rs, step.value.done, false);
        status.replaceChildren(h('p', null, h('strong', { text: T.running(step.value.done, B) })));
        sampling.frame = requestAnimationFrame(tick);
      }
    };
    sampling.frame = requestAnimationFrame(tick);
  };
  const nSlider = slider('hw8-sampling-n', T.nLabel(params().n), hw.SAMPLING_SIZES.length - 1, s.n, (v) => {
    s.n = v;
    nSlider.label(T.nLabel(params().n));
    run();
  });
  const rhoSlider = slider('hw8-sampling-rho', T.rhoLabel(params().rho), hw.SAMPLING_RHOS.length - 1, s.rho, (v) => {
    s.rho = v;
    rhoSlider.label(T.rhoLabel(params().rho));
    run();
  });
  const countBox = h('div');
  const countChoices = () => choices(T.countLabel(params().B), hw.SAMPLING_COUNTS.map((v, i) => [i, F.int(v)]), s.B, (v) => {
    s.B = v;
    countBox.replaceChildren(countChoices());
    run();
  });
  countBox.append(countChoices());
  run();
  return tryBox(
    'hw8-try-sampling',
    text.sections.trySampling,
    h('p', { text: T.intro }),
    nSlider.el,
    rhoSlider.el,
    countBox,
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn', text: T.run, onclick: run })),
    chartBox,
    status,
  );
}

function updateRanks() {
  const R = text.ranks;
  const F = text.fmt;
  fill(
    regions.ranks,
    paras(R.paras),
    formulas(R.formulas),
    h('p', { text: R.knight(facts) }),
    subtitle(R.tableTitle),
    ranks
      ? [
        table('compact num', ['dataset', 'n', 'r', 'rho', 'tau'].map((c) => R.cols[c]), ranks.map((r) => ({ cells: [{ head: true, text: text.names.datasets[r.key] }, { text: F.int(r.n) }, { text: F.num(r.r, 4) }, { text: F.num(r.rho, 4) }, { text: F.num(r.tau, 4) }] }))),
        h('p', { text: R.after(ranks) }),
      ]
      : h('p', { class: 'note pending', role: 'status', text: text.ui.computing }),
  );
}

function numericsBlock() {
  const N = text.numerics;
  const F = text.fmt;
  const rows = view.cancellationRows();
  const show = (r, sxx) => (Number.isFinite(r) ? F.exact(r) : N.undefinedR(sxx));
  return [
    paras(N.paras),
    formulas(N.formulas),
    subtitle(N.tableTitle),
    table('compact', ['offset', 'naive', 'welford', 'twoPass', 'exact'].map((c) => N.cols[c]), rows.map((r, k) => ({ cells: [{ head: true, text: N.offsets[k] }, { node: h('code', { text: show(r.naive, r.naiveSxx) }) }, { node: h('code', { text: F.exact(r.welford) }) }, { node: h('code', { text: F.exact(r.twoPass) }) }, { node: h('code', { text: r.exactText.slice(0, 20) }) }] }))),
    h('p', { text: N.after(rows, facts.bytes) }),
    h('p', { text: N.engines }),
  ];
}

function correlationSection() {
  const S = text.sections;
  regions.controls = h('div', null, datasetControls());
  regions.stats = h('div');
  regions.chart = h('div');
  regions.sources = h('div');
  regions.covariance = h('div');
  regions.geometry = h('div');
  regions.sampling = h('div');
  regions.ranks = h('div');
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw8-correlation', 0, S.correlation),
    h('p', { text: text.correlation.intro }),
    title('hw8-dataset', 1, S.dataset),
    h('p', { text: text.dataset.intro }),
    regions.controls,
    regions.stats,
    regions.chart,
    regions.sources,
    tryPointsBlock(),
    title('hw8-covariance', 1, S.covariance),
    regions.covariance,
    title('hw8-geometry', 1, S.geometry),
    regions.geometry,
    title('hw8-limits', 1, S.limits),
    limitsBlock(),
    title('hw8-sampling', 1, S.sampling),
    regions.sampling,
    trySamplingBlock(),
    title('hw8-ranks', 1, S.ranks),
    regions.ranks,
    title('hw8-numerics', 1, S.numerics),
    numericsBlock(),
  );
}

// ---------------------------------------------------------------------------
// 2. La regressione
// ---------------------------------------------------------------------------

function solutionBlock() {
  const S = text.solution;
  const c = hw.normalCondition(data.m);
  return [h('p', { text: S.derivatives }), formulas(S.formulasDerivatives), h('p', { text: S.normal }), formulas(S.formulasSolution), h('p', { text: S.hessian }), h('p', { text: S.square }), formulas(S.formulasSquare), h('p', { text: S.squareAfter }), h('p', { text: S.ellipses(c, data.m) })];
}

const PARTS = ['level', 'slope', 'min', 'total'];

function tryLineBlock() {
  const T = text.tryLine;
  const F = text.fmt;
  const { points, m, names } = data;
  if (!state.line) state.line = view.lineStart(m);
  const lineBox = h('div', { class: 'charts' });
  const readout = h('div');
  let lineFig = null;
  let planeFig = null;
  const bSlider = slider('hw8-line-b', T.bLabel(state.line.b), view.LINE_B_STEPS, view.lineIndexB(m, state.line.b), (k) => {
    state.line = view.lineOf(m, view.lineB(m, k), state.line.c);
    update();
  });
  const cSlider = slider('hw8-line-c', T.cLabel(state.line.c), view.LINE_C_STEPS, view.lineIndexC(m, state.line.c), (k) => {
    state.line = view.lineOf(m, state.line.b, view.lineC(m, k));
    update();
  });
  const planeNames = { a: 'a', b: 'b', centred: "a'" };
  function update() {
    const line = state.line;
    bSlider.label(T.bLabel(line.b));
    cSlider.label(T.cLabel(line.c));
    bSlider.input.value = view.lineIndexB(m, line.b);
    cSlider.input.value = view.lineIndexC(m, line.c);
    const lineChart = view.lineData(points, m, line, names, F.decimal);
    const plane = view.functionalData(m, line, { centred: state.centred, decimal: F.decimal, names: planeNames });
    const lineTip = view.tips.scatter(lineChart.groups, m, names, text.tips);
    const planeTip = view.tips.functional(m, line, state.centred, text.tips);
    if (!lineFig) {
      lineFig = figure(T.lineTitle(names), hw.drawPlane, lineChart.data, { wide: false, tip: lineTip, items: view.legends.line(text), keep: keep('line'), note: points.xs.length > view.RESIDUALS_LIMIT ? T.tooMany : null });
      planeFig = figure(T.planeTitle(state.centred), hw.drawPlane, plane, { wide: false, tip: planeTip, items: view.legends.functional(text), keep: keep('plane') });
      lineBox.replaceChildren(lineFig, planeFig);
    } else {
      refreshFigure(lineFig, T.lineTitle(names), lineChart.data, lineTip);
      refreshFigure(planeFig, T.planeTitle(state.centred), plane, planeTip);
    }
    const parts = hw.functionalParts(m, line.a, line.b);
    readout.replaceChildren(
      table('compact', [T.cols.term, T.cols.value, T.cols.zero], PARTS.map((k) => ({ class: k === 'total' ? 'is-marked' : null, cells: [{ head: true, text: T.terms[k] }, { text: F.sig(parts[k], 6) }, { text: T.zeros[k] }] }))),
      caption(h('p', null, h('strong', { text: T.readout(line, parts, m) }))),
    );
  }
  const axisChoice = choices(T.axisLabel, [[false, T.axes.a], [true, T.axes.centred]], state.centred, (v) => {
    state.centred = v;
    update();
  });
  update();
  return tryBox(
    'hw8-try-line',
    text.sections.tryLine,
    h('p', { text: T.intro }),
    bSlider.el,
    cSlider.el,
    h(
      'p',
      { class: 'actions' },
      h('button', { type: 'button', class: 'btn', text: T.best, onclick: () => {
        state.line = view.lineBest(m);
        update();
      } }),
      h('button', { type: 'button', class: 'btn alt', text: T.restart, onclick: () => {
        state.line = view.lineStart(m);
        update();
      } }),
    ),
    lineBox,
    axisChoice,
    readout,
  );
}

function linesBlock() {
  const L = text.lines;
  const F = text.fmt;
  const { points, m, names } = data;
  const chart = view.scatterData(points, m, names, { decimal: F.decimal });
  return [
    paras(L.paras),
    formulas(L.formulas),
    h('p', { text: L.after }),
    h('div', { class: 'charts' }, figure(L.chartTitle(names), hw.drawPlane, chart.data, { tip: view.tips.scatter(chart.groups, m, names, text.tips), items: view.legends.scatter(text), keep: keep('lines') })),
    caption(h('p', null, h('strong', { text: L.result(m, names, view.linesAngle(m)) }))),
  ];
}

function tryRhoBlock() {
  const T = text.tryRho;
  const F = text.fmt;
  let sample = view.rhoData(state.rho, F.decimal);
  const fig = figure(T.chartTitle(sample.rho), hw.drawPlane, sample.data, { tip: view.tips.rho(sample.points, text.tips), items: view.legends.rho(text), keep: keep('rho') });
  const readout = caption(h('p', null, h('strong', { text: T.readout(sample.m, sample.rho, view.linesAngle(sample.m)) })));
  const s = slider('hw8-rho', T.rhoLabel(sample.rho), hw.RHOS.length - 1, state.rho, (v) => {
    state.rho = v;
    sample = view.rhoData(v, F.decimal);
    s.label(T.rhoLabel(sample.rho));
    refreshFigure(fig, T.chartTitle(sample.rho), sample.data, view.tips.rho(sample.points, text.tips));
    readout.replaceChildren(h('p', null, h('strong', { text: T.readout(sample.m, sample.rho, view.linesAngle(sample.m)) })));
  });
  return tryBox('hw8-try-rho', text.sections.tryRho, h('p', { text: T.intro }), s.el, h('div', { class: 'charts' }, fig), readout);
}

function updateGeometric() {
  const G = text.geometric;
  const F = text.fmt;
  if (!usable()) {
    fill(regions.geometric);
    return;
  }
  const { m, exact } = data;
  const chosen = { key: 'chosen', n: m.n, byx: m.byx, bxy: m.bxy, gm: m.gm, r: m.r, ulps: hw.ulpDistance(m.gm, m.r), exact: exact.e.ok ? exact.e.equal : null };
  const rows = [chosen, ...(identity || [])];
  fill(
    regions.geometric,
    paras(G.paras),
    formulas(G.formulas),
    paras(G.after),
    subtitle(G.tableTitle),
    table(
      'compact num',
      ['dataset', 'n', 'byx', 'bxy', 'gm', 'r', 'ulps', 'exact'].map((c) => G.cols[c]),
      rows.map((r) => ({ class: r.key === 'chosen' ? 'is-marked' : null, cells: [{ head: true, text: text.names.datasets[r.key] }, { text: F.int(r.n) }, { node: h('code', { text: F.sig(r.byx, 8) }) }, { node: h('code', { text: F.sig(r.bxy, 8) }) }, { node: h('code', { text: F.exact(r.gm) }) }, { node: h('code', { text: F.exact(r.r) }) }, { text: F.int(r.ulps) }, { text: r.exact === null ? F.na : r.exact ? text.ui.yes : text.ui.no }] })),
    ),
    !identity && h('p', { class: 'note pending', role: 'status', text: text.ui.computing }),
    subtitle(G.exactTitle),
    exact.e.ok && caption(h('p', null, h('strong', { text: G.exact(exact.e, exact.ulps) }))),
    identity && h('p', { text: G.result(identity) }),
  );
}

function explainedBlock() {
  const E = text.explained;
  const F = text.fmt;
  const { points, m, names } = data;
  const chart = view.residualData(points, m, { x: names.x, residual: text.names.residual }, F.decimal);
  return [
    paras(E.paras),
    formulas(E.formulas),
    h('p', { text: E.after }),
    h('div', { class: 'charts' }, figure(E.chartTitle(names), hw.drawPlane, chart.data, { tip: view.tips.residuals(chart.groups, names, text.tips), items: view.legends.residuals(text), keep: keep('residuals') })),
    h('p', { text: E.reading }),
    subtitle(E.tableTitle),
    table('compact num', [E.cols.part, E.cols.value, E.cols.share], [['sst', m.syy], ['ssr', m.ssr], ['sse', m.sse]].map(([k, v]) => ({ cells: [{ head: true, text: E.rows[k] }, { text: F.sig(v, 6) }, { text: m.syy > 0 ? F.pct(v / m.syy, 2) : F.na }] }))),
  ];
}

function inferenceBlock() {
  const I = text.inference;
  return [paras(I.paras), formulas(I.formulas), h('p', { text: I.after }), caption(h('p', null, h('strong', { text: I.result(data.m, data.names) })))];
}

function meanBlock() {
  const M = text.mean;
  const F = text.fmt;
  const names = { parent: text.names.parent, child: text.names.child };
  const galton = view.galtonData(names, F.decimal);
  const hostsOf = () => hw.regressionToMean(hw.MEAN_DEFAULT.n, hw.MEAN_RHOS[state.mean], hw.MEAN_DEFAULT.top);
  let hosts = hostsOf();
  const fig = figure(M.hostsTitle(hw.MEAN_RHOS[state.mean]), hw.drawPlane, view.meanData(hosts, F.decimal), { tip: view.tips.mean(hosts, text.tips), items: view.legends.mean(text), keep: keep('mean') });
  const result = caption(h('p', null, h('strong', { text: M.result(hosts) })));
  const s = slider('hw8-mean-rho', M.rhoLabel(hw.MEAN_RHOS[state.mean]), hw.MEAN_RHOS.length - 1, state.mean, (v) => {
    state.mean = v;
    hosts = hostsOf();
    s.label(M.rhoLabel(hw.MEAN_RHOS[v]));
    refreshFigure(fig, M.hostsTitle(hw.MEAN_RHOS[v]), view.meanData(hosts, F.decimal), view.tips.mean(hosts, text.tips));
    result.replaceChildren(h('p', null, h('strong', { text: M.result(hosts) })));
  });
  return [
    h('p', { text: M.galton(facts.galton) }),
    h('div', { class: 'charts' }, figure(M.galtonTitle, hw.drawPlane, galton.data, { tip: view.tips.galton(galton.groups, galton.m, { x: names.parent, y: names.child }, text.tips), items: view.legends.galton(text), keep: keep('galton') })),
    h('p', { text: M.property(facts.galton) }),
    h('p', { text: M.security }),
    s.el,
    h('div', { class: 'charts' }, fig),
    result,
  ];
}

function regressionSection() {
  const S = text.sections;
  const P = text.problem;
  regions.solution = h('div');
  regions.tryLine = h('div');
  regions.lines = h('div');
  regions.geometric = h('div');
  regions.explained = h('div');
  regions.inference = h('div');
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw8-regression', 0, S.regression),
    h('p', { text: text.regression.intro }),
    title('hw8-problem', 1, S.problem),
    paras(P.paras),
    formulas(P.formulas),
    h('p', { text: P.why }),
    title('hw8-solution', 1, S.solution),
    regions.solution,
    regions.tryLine,
    title('hw8-lines', 1, S.lines),
    regions.lines,
    tryRhoBlock(),
    title('hw8-geometric', 1, S.geometric),
    regions.geometric,
    title('hw8-explained', 1, S.explained),
    regions.explained,
    title('hw8-inference', 1, S.inference),
    regions.inference,
    title('hw8-mean', 1, S.mean),
    meanBlock(),
  );
}

// ---------------------------------------------------------------------------
// 3. Nei dati di sicurezza
// ---------------------------------------------------------------------------

function nslkddBlock() {
  const K = text.nslkdd;
  const N = text.names;
  const F = text.fmt;
  const p = state.matrix;
  const box = h('div');
  const update = () => {
    const matrix = hw.correlationMatrix(hw.NSL_VARIABLES, p);
    const pairs = hw.strongestPairs(matrix, 10);
    if (p.method === 'pearson' && p.cls === 'all' && p.transform === 'none') topPairs = pairs;
    fill(
      box,
      h('div', { class: 'charts' }, figure(K.chartTitle(N.methods[p.method], p.cls === 'all' ? N.allClasses : N.classes[p.cls]), hw.drawHeatmap, view.heatmapData(matrix, F.decimal), { tip: view.tips.heatmap(matrix, text.tips), link: view.links.pairs(pairs) })),
      subtitle(K.pairsTitle),
      table('compact', [K.pairCols.rank, K.pairCols.x, K.pairCols.y, K.pairCols.r], pairs.map((q, k) => ({ cells: [{ head: true, text: String(k + 1) }, { node: h('code', { text: hw.NSL_VARIABLES[q.i] }) }, { node: h('code', { text: hw.NSL_VARIABLES[q.j] }) }, { text: F.num(q.r, 4) }] })), view.LINKED_TABLES.pairs),
      pairs.length >= 2 && h('p', { text: K.after(pairs, hw.NSL_VARIABLES) }),
      h('p', { text: K.caution }),
    );
    updateConclusion();
  };
  const set = (patch) => {
    Object.assign(p, patch);
    update();
  };
  update();
  return [
    paras(K.paras),
    choices(K.methodLabel, ['pearson', 'spearman'].map((v) => [v, N.methods[v]]), p.method, (method) => set({ method })),
    choices(K.classLabel, [['all', N.allClasses], ...hw.CLASSES.map((c) => [c, N.classes[c]])], p.cls, (cls) => set({ cls })),
    choices(K.transformLabel, hw.TRANSFORMS.map((t) => [t, N.transforms[t]]), p.transform, (transform) => set({ transform })),
    box,
  ];
}

function cpaBlock() {
  const C = text.cpa;
  const s = hw.cpaTheory(hw.CPA_DEFAULT.sigma, 'sbox');
  const x = hw.cpaTheory(hw.CPA_DEFAULT.sigma, 'xor');
  const d = s.ghost ^ hw.FIPS197_KEY[0];
  return [paras(C.paras), formulas(C.formulas), h('p', { text: C.regression }), h('p', { text: C.ghosts({ kappa: s.kappa[d], d }, { one: x.kappa[1], complement: x.kappa[0xff] }) }), h('p', { text: C.traces(hw.normalQuantile(1 - 1e-4)) }), note(C.simulated)];
}

const hexKey = (bytes) => bytes.map((b) => b.toString(16).padStart(2, '0')).join('');

function tryCpaBlock() {
  const T = text.tryCpa;
  const N = text.names;
  const F = text.fmt;
  const p = state.cpa;
  // the two charts are made once and then redrawn in place: the zoom stays while the sliders move
  const barsBox = h('div', { class: 'charts' });
  const evolutionBox = h('div', { class: 'charts' });
  const result = h('div');
  const after = h('div');
  let barsFig = null;
  let evolutionFig = null;
  const update = () => {
    const sigma = hw.CPA_NOISES[p.sigma];
    const count = hw.CPA_SIZES[p.N];
    const traces = hw.cpaTraces(count, sigma);
    attack = { ...hw.cpaByte(traces, p.byte, count, p.target), sigma };
    const theory = hw.cpaTheory(sigma, p.target, hw.FIPS197_KEY[p.byte]);
    const rows = hw.cpaEvolution(traces, p.byte, p.target);
    const key = hw.cpaKey(traces, count, p.target);
    const barsLabel = T.barsTitle(count, p.byte, N.targets[p.target]);
    const barsTip = view.tips.bars(attack, text.tips);
    const evolutionTip = view.tips.evolution(rows, text.tips);
    if (!barsFig) {
      barsFig = figure(barsLabel, hw.drawBars, view.barsData(attack, F.decimal), { tip: barsTip, items: view.legends.bars(text), keep: keep('bars') });
      evolutionFig = figure(T.evolutionTitle(p.byte), hw.drawLineChart, view.evolutionData(rows, F.decimal), { tip: evolutionTip, items: view.legends.evolution(text), keep: keep('evolution'), link: view.links.evolution });
      barsBox.replaceChildren(barsFig);
      evolutionBox.replaceChildren(evolutionFig);
    } else {
      refreshFigure(barsFig, barsLabel, view.barsData(attack, F.decimal), barsTip);
      refreshFigure(evolutionFig, T.evolutionTitle(p.byte), view.evolutionData(rows, F.decimal), evolutionTip);
    }
    result.replaceChildren(caption(h('p', null, h('strong', { text: T.result(attack, theory) }))), p.target === 'xor' ? h('p', { text: T.xor(attack) }) : '');
    after.replaceChildren(
      h('p', { text: T.needed(theory, view.stableFrom(rows)) }),
      h('details', { class: 'details' }, h('summary', { text: T.evolutionTitle(p.byte) }), table('compact num', ['N', 'right', 'wrong', 'key', 'rank'].map((c) => T.evolutionCols[c]), rows.map((r) => ({ cells: [{ head: true, text: F.int(r.N) }, { text: F.num(r.right, 4) }, { text: F.num(r.wrong, 4) }, { node: h('code', { text: F.hex(r.wrongKey) }) }, { text: F.int(r.rank) }] })), view.LINKED_TABLES.evolution)),
      subtitle(T.keyTitle(count)),
      table('compact num', ['byte', 'found', 'right', 'rank', 'r'].map((c) => T.keyCols[c]), key.bytes.map((b) => ({ class: b.best === b.right ? null : 'is-marked', cells: [{ head: true, text: String(b.j) }, { node: h('code', { text: F.hex(b.best) }) }, { node: h('code', { text: F.hex(b.right) }) }, { text: F.int(b.rank) }, { text: F.num(b.rRight, 4) }] }))),
      caption(h('p', null, h('strong', { text: T.keyResult(key, hexKey) }))),
    );
    updateTests();
    updateConclusion();
  };
  const sigmaSlider = slider('hw8-cpa-sigma', T.sigmaLabel(hw.CPA_NOISES[p.sigma]), hw.CPA_NOISES.length - 1, p.sigma, (v) => {
    p.sigma = v;
    sigmaSlider.label(T.sigmaLabel(hw.CPA_NOISES[v]));
    update();
  });
  const tracesSlider = slider('hw8-cpa-traces', T.tracesLabel(hw.CPA_SIZES[p.N]), hw.CPA_SIZES.length - 1, p.N, (v) => {
    p.N = v;
    tracesSlider.label(T.tracesLabel(hw.CPA_SIZES[v]));
    update();
  });
  update();
  return tryBox(
    'hw8-try-cpa',
    text.sections.tryCpa,
    h('p', { text: T.intro }),
    sigmaSlider.el,
    tracesSlider.el,
    h('div', { class: 'selects' }, select('hw8-cpa-byte', T.byteLabel, Array.from({ length: 16 }, (_, j) => [j, `${j} (${F.hex(hw.FIPS197_KEY[j])})`]), p.byte, (v) => {
      p.byte = Number(v);
      update();
    })),
    choices(T.targetLabel, hw.CPA_TARGETS.map((t) => [t, N.targets[t]]), p.target, (target) => {
      p.target = target;
      update();
    }),
    barsBox,
    result,
    evolutionBox,
    after,
  );
}

function securitySection() {
  const S = text.sections;
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw8-security', 0, S.security),
    h('p', { text: text.security.intro }),
    title('hw8-nslkdd', 1, S.nslkdd),
    nslkddBlock(),
    title('hw8-cpa', 1, S.cpa),
    cpaBlock(),
    tryCpaBlock(),
    title('hw8-defences', 1, S.defences),
    paras(text.defences.paras),
  );
}

// ---------------------------------------------------------------------------
// 4. Le verifiche, 5. il riepilogo, 6. la storia, 7. le conclusioni
// ---------------------------------------------------------------------------

function updateVerify() {
  const V = text.checks;
  if (!checkRows) {
    fill(regions.checks, h('p', { text: V.intro }), h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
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
        table(
          'discussion',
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

/** The cells of a row of the summary of the tests, in the words of the current language. */
function testCells(r) {
  const T = text.tests;
  const F = text.fmt;
  const rows = T.rows;
  let head;
  if (r.key === 'chosen') head = rows.chosen(data.label);
  else if (r.key === 'sampling') head = rows.sampling(r.sampling);
  else if (r.key === 'cpa') head = rows.cpa(r.cpa);
  else head = rows[r.key];
  if (r.key === 'sampling') return { ...head, statistic: T.share(r.value), p: F.na, verdict: F.na, expected: T.expected[r.expected], rejected: false };
  if (r.key === 'identity') return { ...head, statistic: T.exactCount(r.value, r.total), p: F.na, verdict: F.na, expected: T.expected.identity, rejected: false };
  if (r.key === 'cpa') return { ...head, statistic: T.rank(r.value), p: F.na, verdict: r.value === 1 ? T.verdicts.reject : T.verdicts.accept, expected: T.expected.cpa, rejected: r.value === 1 };
  const symbols = { t: 't', r: 'r', rho_s: 'ρ_s', tau: 'τ_b' };
  return { ...head, statistic: `${symbols[r.statistic]} = ${F.num(r.value, 4)}`, p: F.p(r.p, r.log10p), verdict: r.reject ? T.verdicts.reject : T.verdicts.accept, expected: T.expected[r.expected], rejected: r.reject };
}

function updateTests() {
  if (!regions.tests) return;
  const T = text.tests;
  if (!ranks) {
    fill(regions.tests, h('p', { text: T.intro }), h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
    return;
  }
  const rows = view.testRows({ m: usable() ? data.m : null, sampling: samplingRun, identity, ranks, cpa: attack });
  fill(
    regions.tests,
    h('p', { text: T.intro }),
    table(
      'discussion summary summary-tests',
      [T.cols.subject, T.cols.hypothesis, T.cols.statistic, T.cols.p, T.cols.verdict, T.cols.expected],
      rows.map((r) => {
        const c = testCells(r);
        return { class: c.rejected ? 'is-rejected' : null, cells: [{ head: true, text: c.subject }, { text: c.hypothesis }, { text: c.statistic }, { text: c.p }, { text: c.verdict }, { text: c.expected }] };
      }),
    ),
    !rows.some((r) => r.key === 'sampling') && note(T.pending),
  );
}

function historySection() {
  const H = text.history;
  return h(
    'section',
    { class: `${SECTION_CLASS} far` },
    title('hw8-history', 0, text.sections.history),
    h('p', { text: H.intro }),
    h('ol', { class: 'timeline' }, H.items.map((e) => h('li', { class: 'is-context' }, h('span', { class: 'year', text: e.year }), h('div', null, h('strong', { text: e.title }), h('p', { text: e.text }))))),
    h('p', { text: H.after }),
  );
}

function updateConclusion() {
  if (!regions.conclusion) return;
  if (!usable() || !identity || !attack || !topPairs) {
    fill(regions.conclusion, h('p', { class: 'note pending', role: 'status', text: text.ui.computing }));
    return;
  }
  fill(
    regions.conclusion,
    paras(text.conclusion.paras({ bytes: facts.bytes, label: data.label, m: data.m, exact: data.exact.e.ok && data.exact.e.equal, identity: identity.length + 1, topPair: topPairs[0].r, cpa: { N: attack.N, sigma: attack.sigma, j: attack.j, rank: attack.rank } })),
  );
}

// ---------------------------------------------------------------------------
// Il dataset cambia: le sezioni che ne dipendono si ridisegnano
// ---------------------------------------------------------------------------

function changeDataset() {
  computeDataset();
  state.line = usable() ? view.lineStart(data.m) : null;
  fill(regions.stats, datasetStats());
  fill(regions.chart, datasetChart());
  fill(regions.sources, datasetSources());
  if (regions.useButton) {
    const inUse = state.choice.source === 'yours';
    regions.useButton.disabled = inUse;
    regions.useButton.textContent = inUse ? text.tryPoints.inUse : text.tryPoints.use;
  }
  const ok = usable();
  fill(regions.covariance, ok && covarianceBlock());
  fill(regions.geometry, ok && geometryBlock());
  fill(regions.sampling, samplingBlock());
  fill(regions.solution, ok && solutionBlock());
  fill(regions.tryLine, ok && tryLineBlock());
  fill(regions.lines, ok && linesBlock());
  updateGeometric();
  fill(regions.explained, ok && explainedBlock());
  fill(regions.inference, ok && inferenceBlock());
  updateTests();
  updateConclusion();
}

// dragging the reader's points while they are the dataset: one redrawing per frame
let datasetFrame = 0;
function scheduleDatasetChange() {
  if (datasetFrame) return;
  datasetFrame = requestAnimationFrame(() => {
    datasetFrame = 0;
    changeDataset();
  });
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
  const follow = () => {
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
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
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
  document.title = 'Homework #8 - Statistics';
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
  text = HW8_TEXTS[state.lang];
  cancelAnimationFrame(sampling.frame);
  renderChrome();
  computeDataset();
  // the reader's points are written again with the decimal separator of the language
  state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, text.fmt.decimal), header: false };
  regions.checks = h('div');
  regions.tests = h('div');
  regions.conclusion = h('div');
  const app = document.getElementById('app');
  fill(
    app,
    assignmentSection(),
    correlationSection(),
    regressionSection(),
    securitySection(),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw8-checks', 0, text.sections.checks), regions.checks),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw8-tests', 0, text.sections.tests), regions.tests),
    historySection(),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw8-conclusion', 0, text.sections.conclusion), regions.conclusion),
    toTopButton(),
  );
  changeDataset();
  updateRanks();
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
  facts = view.pageFacts();
  render();
  // i calcoli lenti partono dopo il primo disegno della pagina
  setTimeout(() => {
    try {
      identity = view.identityRows();
      ranks = view.rankRows();
      checkRows = hw.verifyAll();
    } catch (error) {
      checkRows = [{ group: 'data', name: text.ui.error(error instanceof Error ? error.message : String(error)), expected: '', actual: '', ok: false }];
    }
    updateRanks();
    updateGeometric();
    updateVerify();
    updateTests();
    updateConclusion();
  }, 50);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
})();
