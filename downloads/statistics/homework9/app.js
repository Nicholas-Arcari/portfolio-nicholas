/*
 * Homework #9 - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * Interface and texts (Italian and English). Needs homework9.js, loaded first.
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-9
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

// src/pages/statistics/hw9/view.js
// La logica di presentazione dell'Homework #9, comune alla pagina del sito e
// al programma scaricabile: le sezioni e il loro indice, le scelte delle
// sezioni, i dati dei grafici, le legende a pulsanti, le etichette sotto il
// puntatore, i legami fra grafici e tabelle, le tabelle calcolate e le righe
// del riepilogo dei test. I calcoli sono in homework9.js, le parole in
// texts.js.
const hw = Homework9;

/** The sections of the page, in order, with the level of their title: the index of the page and of the program is built from here. */
const SECTIONS = [
  { id: 'hw9-assignment', key: 'assignment', level: 0 },
  { id: 'hw9-poisson', key: 'poisson', level: 0 },
  { id: 'hw9-definition', key: 'definition', level: 1 },
  { id: 'hw9-simulation', key: 'simulation', level: 1 },
  { id: 'hw9-try-live', key: 'tryLive', level: 2 },
  { id: 'hw9-interarrival', key: 'interarrival', level: 1 },
  { id: 'hw9-arrival', key: 'arrival', level: 1 },
  { id: 'hw9-counts', key: 'counts', level: 1 },
  { id: 'hw9-try-build', key: 'tryBuild', level: 2 },
  { id: 'hw9-superposition', key: 'superposition', level: 1 },
  { id: 'hw9-lab', key: 'lab', level: 1 },
  { id: 'hw9-parabola', key: 'parabola', level: 0 },
  { id: 'hw9-dataset', key: 'dataset', level: 1 },
  { id: 'hw9-try-parabola', key: 'tryParabola', level: 2 },
  { id: 'hw9-problem', key: 'problem', level: 1 },
  { id: 'hw9-two', key: 'two', level: 1 },
  { id: 'hw9-determination', key: 'determination', level: 1 },
  { id: 'hw9-equality', key: 'equality', level: 1 },
  { id: 'hw9-try-equality', key: 'tryEquality', level: 2 },
  { id: 'hw9-inference', key: 'inference', level: 1 },
  { id: 'hw9-numerics', key: 'numerics', level: 1 },
  { id: 'hw9-checks', key: 'checks', level: 0 },
  { id: 'hw9-tests', key: 'tests', level: 0 },
  { id: 'hw9-history', key: 'history', level: 0 },
  { id: 'hw9-conclusion', key: 'conclusion', level: 0 },
];

/** The entries of the index: the sections with their titles in the current language. */
const tocEntries = (titles) => SECTIONS.map((s) => ({ ...s, title: titles[s.key] }));

// ---------------------------------------------------------------------------
// Le scelte delle sezioni, come si aprono
// ---------------------------------------------------------------------------

/** The process of sections 1.2 to 1.5 as the page opens: indices of RATES, HORIZONS, REPETITIONS, the path drawn (draw) and the method of the path. */
const PROCESS_START = Object.freeze({
  lambda: hw.RATES.indexOf(hw.PROCESS_DEFAULT.lambda),
  T: hw.HORIZONS.indexOf(hw.PROCESS_DEFAULT.T),
  R: hw.REPETITIONS.indexOf(hw.PROCESS_DEFAULT.R),
  draw: 0,
  method: 'gaps',
});

/** The process as numbers, from the indices of the page. */
const processOf = (choice) => ({ lambda: hw.RATES[choice.lambda], T: hw.HORIZONS[choice.T], R: hw.REPETITIONS[choice.R], draw: choice.draw, method: choice.method });

/** The order k of 1.4 as the page opens. */
const ORDER_START = hw.ORDERS.indexOf(hw.ORDER_DEFAULT);

/** The streams of 1.6 as the page opens: indices of SUPER_RATES and THIN_PS. */
const SUPER_START = Object.freeze({ benign: hw.SUPER_RATES.indexOf(hw.SUPER_DEFAULT.benign), attack: hw.SUPER_RATES.indexOf(hw.SUPER_DEFAULT.attack), p: hw.THIN_PS.indexOf(hw.SUPER_DEFAULT.p), draw: 0 });
const superOf = (choice) => ({ benign: hw.SUPER_RATES[choice.benign], attack: hw.SUPER_RATES[choice.attack], p: hw.THIN_PS[choice.p], T: hw.SUPER_DEFAULT.T, R: hw.SUPER_DEFAULT.R, draw: choice.draw });

/** The grid of "Try it: building the process" as it opens: an index of GRID_PS. */
const GRID_START = hw.GRID_PS.indexOf(hw.GRID_START);

/** The stream of the laboratory shown in 1.7 as the page opens: the twenty benign hosts merged. */
const LAB_START = 'benign';

/** "Try it: the live process": the speeds of the clock, the length of the windows whose counts are shown, the rate as it opens, and the arrivals after which it stops by itself. */
const LIVE_SPEEDS = Object.freeze([1, 2, 5, 10]);
const LIVE_WINDOW = 1;
const LIVE_START = Object.freeze({ lambda: hw.RATES.indexOf(2), speed: 0, draw: 0 });
const LIVE_MAX_ARRIVALS = 5000;

/** The dataset of Exercise 2 as the page opens: the bytes of NSL-KDD in logarithms, as in the regression exercise of Homework #8; the other sources keep their settings. */
const DATA_DEFAULT = Object.freeze({
  source: 'nslkdd',
  n: hw.SIM_SIZES.indexOf(hw.SIM_DEFAULT.n),
  c: hw.CURVATURES.indexOf(hw.SIM_DEFAULT.c),
  sigma: hw.NOISES.indexOf(hw.SIM_DEFAULT.sigma),
  shift: hw.SHIFTS.indexOf(hw.SIM_DEFAULT.shift),
  draw: 0,
  x: hw.DEFAULT_NSL.x,
  y: hw.DEFAULT_NSL.y,
  cls: hw.DEFAULT_NSL.cls,
  transform: hw.DEFAULT_NSL.transform,
  set: 1,
});

/** The description of the dataset for hw.datasetPoints, from the choice of the page and the reader's points. */
function datasetChoice(choice, yours) {
  switch (choice.source) {
    case 'simulated':
      return { source: 'simulated', n: hw.SIM_SIZES[choice.n], c: hw.CURVATURES[choice.c], sigma: hw.NOISES[choice.sigma], shift: hw.SHIFTS[choice.shift], seed: hw.DEFAULT_SEED, draw: choice.draw };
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
  if (choice.source === 'simulated') return N.simulatedLabel(hw.SIM_SIZES[choice.n], hw.CURVATURES[choice.c], hw.NOISES[choice.sigma], hw.SHIFTS[choice.shift]);
  if (choice.source === 'yours') return N.yoursLabel;
  if (choice.source === 'anscombe') return N.anscombeLabel(['I', 'II', 'III', 'IV'][choice.set]);
  if (choice.source === 'galton') return N.galtonLabel;
  return N.nslLabel(choice.cls === 'all' ? N.allClasses : N.classes[choice.cls], choice.transform === 'log');
}

/** "Try it: when R^2 = r^2" as it opens: indices of CURVATURES, NOISES, SHIFTS, SIM_SIZES, and whether the p2 part of y is taken away. */
const EQUALITY_START = Object.freeze({ c: hw.CURVATURES.indexOf(1), sigma: hw.NOISES.indexOf(0.5), shift: hw.SHIFTS.indexOf(0), n: hw.SIM_SIZES.indexOf(100), flat: false });

/** The sample of "Try it: when R^2 = r^2": the simulated parabola, and with `flat` the same y without its part along p2, so that R^2 = r^2 exactly. */
function equalitySample(choice) {
  const n = hw.SIM_SIZES[choice.n];
  const s = hw.quadraticSample(n, hw.CURVATURES[choice.c], hw.NOISES[choice.sigma], hw.SHIFTS[choice.shift], hw.DEFAULT_SEED, 0);
  if (!choice.flat) return s;
  const o = hw.orthogonalPolynomials(s.xs, s.ys, 2);
  const ys = Float64Array.from(s.ys, (y, i) => y - o.alpha[2] * o.value(2, s.xs[i]));
  return { xs: s.xs, ys };
}

/** R^2 and r^2 of the sample of "Try it: when R^2 = r^2" for every curvature, the other settings as chosen. */
function equalityCurve(choice) {
  const r2 = [];
  const R2 = [];
  for (let k = 0; k < hw.CURVATURES.length; k++) {
    const s = equalitySample({ ...choice, c: k, flat: false });
    const q = hw.quadraticModel(s.xs, s.ys);
    r2.push(q.r2);
    R2.push(q.R2);
  }
  return { r2, R2 };
}

// ---------------------------------------------------------------------------
// Aiuti per i dati dei grafici
// ---------------------------------------------------------------------------

/** A quantile of a sorted list, by linear interpolation. */
function quantileOf(sorted, q) {
  const n = sorted.length;
  if (!n) return NaN;
  const h = (n - 1) * q;
  const i = Math.floor(h);
  return i + 1 < n ? sorted[i] + (h - i) * (sorted[i + 1] - sorted[i]) : sorted[n - 1];
}

/**
 * A histogram of a list on [x0, x1]: `bins` bars of equal width, as
 * densities (count/(n width), the same scale as a density curve) or as
 * shares; the values beyond x1 are counted in the total but not drawn.
 */
function histogram(values, { x0 = 0, x1, bins = 30, density = true } = {}) {
  const n = values.length;
  const width = (x1 - x0) / bins;
  const counts = new Array(bins).fill(0);
  for (let i = 0; i < n; i++) {
    const k = Math.floor((values[i] - x0) / width);
    if (k >= 0 && k < bins) counts[k] += 1;
    else if (values[i] === x1) counts[bins - 1] += 1;
  }
  return {
    total: n,
    bars: counts.map((count, k) => ({ from: x0 + k * width, to: x0 + (k + 1) * width, count, value: n ? (density ? count / (n * width) : count / n) : 0 })),
  };
}

/** The bins of a histogram: about the square root of the values, between 12 and 40. */
const binsFor = (n) => Math.max(12, Math.min(40, Math.round(Math.sqrt(n))));

/** Points [x, f(x)] of a density on [x0, x1]. */
const densityPoints = (f, x0, x1, steps = 200) => hw.curvePoints(f, x0, x1, steps);

/** The step function N(t) of a path up to time `end`: [[0, 0], [t1, 0], [t1, 1], ...]. */
function countSteps(times, end, upto = times.length) {
  const out = [[0, 0]];
  for (let i = 0; i < upto; i++) {
    out.push([times[i], i]);
    out.push([times[i], i + 1]);
  }
  out.push([end, upto]);
  return out;
}

// ---------------------------------------------------------------------------
// I dati dei grafici dell'Esercizio 1
// ---------------------------------------------------------------------------

/**
 * A path of the process: the steps of N(t) (part 'path'), a dot on every
 * arrival (part 'arrivals'), the line lambda t of the mean (part 'mean')
 * and the arrivals as ticks on the time axis (part 'rug'). With `upto`
 * only the first arrivals (the animation of the player).
 */
function pathData(arrivals, lambda, T, { upto = arrivals.length, decimal = '.', names = { x: 't', y: 'N(t)' } } = {}) {
  const top = Math.max(arrivals.length, lambda * T) * 1.06 + 1;
  const shown = arrivals.subarray(0, upto);
  const rug = new Float64Array(4 * upto);
  const tick = top * 0.03;
  for (let i = 0; i < upto; i++) rug.set([shown[i], 0, shown[i], tick], 4 * i);
  const end = upto < arrivals.length ? shown[upto - 1] ?? 0 : T;
  return {
    x0: 0,
    x1: T,
    y0: 0,
    y1: top,
    xTicks: hw.niceTicks(0, T, 6),
    yTicks: hw.niceTicks(0, top, 5),
    xName: names.x,
    yName: names.y,
    decimal,
    segments: [{ list: rug, part: 'rug', color: 6, alpha: 0.8 }],
    points: [{ xs: shown, ys: Float64Array.from({ length: upto }, (_, i) => i + 1), part: 'arrivals', size: arrivals.length > 400 ? 1.6 : 2.6 }],
    lines: [{ a: 0, b: lambda, along: 'x', color: 6, dashed: true, width: 1.4, part: 'mean' }],
    curves: [{ points: countSteps(arrivals, end, upto), color: 0, width: 1.8, part: 'path' }],
  };
}

/** The frames of the animation of a path: one arrival at a time, at most 240 frames. */
function pathAnimation(arrivals, lambda, T, options = {}) {
  const n = arrivals.length;
  const frames = Math.min(n, 240) + 1;
  const per = Math.max(1, Math.ceil(n / (frames - 1)));
  return { frames, ms: 70, at: (t) => pathData(arrivals, lambda, T, { ...options, upto: Math.min(n, t * per) }) };
}

/** The histogram of the gaps of a path against the density of Exp(lambda): bars (part 'bars') and curve (part 'curve'). */
function gapHistogramData(gaps, lambda, decimal = '.') {
  const sorted = Float64Array.from(gaps).sort();
  const x1 = Math.max(5 / lambda, quantileOf(sorted, 0.995)) * 1.02;
  const hist = histogram(gaps, { x0: 0, x1, bins: binsFor(gaps.length) });
  return { x0: 0, x1, bars: hist.bars, total: hist.total, curve: densityPoints((x) => hw.expPdf(x, lambda), 0, x1), xTicks: hw.niceTicks(0, x1, 6), decimal };
}

/**
 * An empirical distribution function against a continuous one: the steps
 * of F_n (part 'ecdf'), the curve of F (part 'cdf'), the vertical segment
 * where they are farthest apart, the KS distance D (part 'ks'), and the
 * steps as points that are not drawn but answer the pointer.
 */
function ecdfData(values, cdf, { x0 = null, x1 = null, decimal = '.', names = { x: 'x', y: 'F' } } = {}) {
  const sorted = Float64Array.from(values).sort();
  const n = sorted.length;
  const lo = x0 ?? Math.min(0, sorted[0]);
  const hi = x1 ?? sorted[n - 1] * 1.02;
  const ks = hw.ksStatistic(sorted, cdf);
  const i = sorted.indexOf(ks.at);
  const Fn = ks.above ? (i + 1) / n : i / n;
  return {
    sorted,
    ks,
    data: {
      x0: lo,
      x1: hi,
      y0: 0,
      y1: 1.04,
      xTicks: hw.niceTicks(lo, hi, 6),
      yTicks: [0, 0.25, 0.5, 0.75, 1],
      xName: names.x,
      yName: names.y,
      decimal,
      points: [{ xs: sorted, ys: Float64Array.from(sorted, (_, k) => (k + 1) / n), part: 'ecdf', ghost: true }],
      curves: [
        { points: hw.stepPoints(sorted, lo, hi), color: 0, width: 1.8, part: 'ecdf' },
        { points: hw.curvePoints(cdf, lo, hi, 240), color: 2, width: 2, part: 'cdf' },
      ],
      segments: [{ list: [ks.at, Fn, ks.at, cdf(ks.at)], part: 'ks', color: 'highlight', alpha: 1 }],
      markers: [{ x: ks.at, y: (Fn + cdf(ks.at)) / 2, color: 'highlight', radius: 4, part: 'ks' }],
    },
  };
}

/** The quantile plot of a sample against a law: the sorted values against the quantiles (i - 1/2)/n of the law (part 'points'), and the diagonal (part 'diagonal'). */
function qqData(values, quantile, { decimal = '.', names = { x: 'q', y: 'x' }, limit = null } = {}) {
  const sorted = Float64Array.from(values).sort();
  const n = sorted.length;
  const qs = Float64Array.from({ length: n }, (_, i) => quantile((i + 0.5) / n));
  const top = limit ?? Math.max(qs[n - 1], sorted[n - 1]) * 1.04;
  return {
    sorted,
    qs,
    data: {
      x0: 0,
      x1: top,
      y0: 0,
      y1: top,
      xTicks: hw.niceTicks(0, top, 6),
      yTicks: hw.niceTicks(0, top, 5),
      xName: names.x,
      yName: names.y,
      decimal,
      points: [{ xs: qs, ys: sorted, part: 'points' }],
      lines: [{ a: 0, b: 1, along: 'x', color: 2, dashed: true, width: 1.6, part: 'diagonal' }],
    },
  };
}

/** The lack of memory: for every shift s, the share of the gaps longer than s + t among those longer than s (series 0 to 3), and e^(-lambda t) (series 4, dashed). */
function memoryData(memory, decimal = '.') {
  return {
    x: memory.ts,
    xTicks: hw.niceTicks(memory.ts[0], memory.ts[memory.ts.length - 1], 6),
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [...memory.curves.map((c, i) => ({ values: c.values, colorIndex: [0, 1, 3, 4][i], dots: false })), { values: memory.theory, colorIndex: 2, dashed: true }],
  };
}

/** The arrival times T_k of the repetitions against Gamma(k, lambda) (part 'curve') and the normal law with the same mean and variance (part 'fisher', dashed: the central limit theorem). */
function orderHistogramData(times, k, lambda, decimal = '.') {
  const sorted = Float64Array.from(times).sort();
  const mean = k / lambda;
  const sd = Math.sqrt(k) / lambda;
  const x1 = Math.max(mean + 4.5 * sd, quantileOf(sorted, 0.998) * 1.02);
  const x0 = k >= 10 ? Math.max(0, Math.min(mean - 4.5 * sd, sorted[0])) : 0;
  const hist = histogram(times, { x0, x1, bins: 40 });
  return {
    x0,
    x1,
    bars: hist.bars,
    total: hist.total,
    curve: densityPoints((t) => hw.gammaPdf(t, k, lambda), x0, x1),
    fisher: densityPoints((t) => hw.phi((t - mean) / sd) / sd, x0, x1),
    xTicks: hw.niceTicks(x0, x1, 6),
    decimal,
  };
}

/** The counts N(T) of the repetitions as shares (bars, part 'bars') against the Poisson probabilities (dots, part 'pmf'). */
function countsData(counts, mu, decimal = '.') {
  const lo = Math.min(...counts);
  const hi = Math.max(...counts);
  const x0 = Math.max(-0.5, Math.min(lo, Math.floor(mu - 4 * Math.sqrt(mu))) - 0.5);
  const x1 = Math.max(hi, Math.ceil(mu + 4 * Math.sqrt(mu))) + 0.5;
  const R = counts.length;
  const freq = new Map();
  for (const c of counts) freq.set(c, (freq.get(c) || 0) + 1);
  const bars = [];
  for (let k = Math.ceil(x0); k <= Math.floor(x1); k++) bars.push({ from: k - 0.5, to: k + 0.5, k, count: freq.get(k) || 0, value: (freq.get(k) || 0) / R });
  const pmf = bars.map((b) => [b.k, hw.poissonPmf(b.k, mu)]);
  return { x0, x1, bars, total: R, dots: [{ points: pmf, color: 2, part: 'pmf', radius: bars.length > 60 ? 2.2 : 3.2 }], xTicks: hw.niceTicks(x0, x1, 6).filter((v) => Number.isInteger(v)), decimal };
}

/** The counts of the grid against Poisson(lambda T) (part 'poisson') and Bin(n, p) (part 'binomial'): smaller dots when the values are many. */
function gridCountsData(counts, n, p, decimal = '.') {
  const mu = n * p;
  const base = countsData(counts, mu, decimal);
  const many = base.bars.length > 60;
  base.dots = [
    { points: base.bars.map((b) => [b.k, hw.poissonPmf(b.k, mu)]), color: 2, part: 'poisson', radius: many ? 2.4 : 3.4 },
    { points: base.bars.map((b) => [b.k, hw.binomialPmf(b.k, n, p)]), color: 3, part: 'binomial', radius: many ? 1.4 : 2.2 },
  ];
  return base;
}

/** The distances of the grid from the process, for every p of GRID_PS (ascending on a logarithmic axis): total variation, the bound of Barbour and Hall, the Kolmogorov distance of the gaps. */
function distancesData(rows, decimal = '.') {
  const x = rows.map((r) => r.p);
  const all = rows.flatMap((r) => [r.tv, r.barbourHall, r.gap]);
  const lo = Math.min(...all) / 1.6;
  const hi = Math.max(...all) * 1.6;
  return {
    x,
    logX: true,
    logY: true,
    xTicks: hw.axisTicks(x[0], x[x.length - 1], true),
    yMin: lo,
    yMax: hi,
    yTicks: hw.axisTicks(lo, hi, true),
    decimal,
    series: [
      { values: rows.map((r) => r.tv), colorIndex: 0 },
      { values: rows.map((r) => r.barbourHall), colorIndex: 1, dashed: true },
      { values: rows.map((r) => r.gap), colorIndex: 2 },
    ],
  };
}

/** The rows of the distances, by ascending p. */
function distanceRows(lambdaT) {
  return hw.GRID_PS.slice().sort((a, b) => a - b).map((p) => ({ p, ...hw.gridDistances(lambdaT, p) }));
}

/** The two streams of 1.6 and their sum as counting functions on (0, T]: benign (part 'benign'), attacks (part 'attack'), merged (part 'merged'). */
function superData(s, T, decimal = '.', names = { x: 't', y: 'N(t)' }) {
  const top = s.times.length * 1.06 + 1;
  return {
    x0: 0,
    x1: T,
    y0: 0,
    y1: top,
    xTicks: hw.niceTicks(0, T, 6),
    yTicks: hw.niceTicks(0, top, 5),
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: s.times, ys: Float64Array.from(s.times, (_, i) => i + 1), part: 'merged', ghost: true }],
    curves: [
      { points: countSteps(s.benign, T), color: 0, width: 1.6, part: 'benign' },
      { points: countSteps(s.attack, T), color: 1, width: 1.8, part: 'attack' },
      { points: countSteps(s.times, T), color: 2, width: 2, part: 'merged' },
    ],
  };
}

/** The counts of the two thinned streams in every repetition, kept against rest: at random (part 'random') and one every 1/p (part 'regular'). */
function thinScatterData(repeats, decimal = '.', names = { x: 'kept', y: 'rest' }) {
  const r = repeats.random;
  const g = repeats.regular;
  const xs = [...r.kept, ...g.kept];
  const ys = [...r.rest, ...g.rest];
  const axes = hw.planeAxes(xs, ys, { pad: 0.05 });
  const gr = hw.groupPoints(r.kept, r.rest);
  const gg = hw.groupPoints(g.kept, g.rest);
  return {
    groups: [gr, gg],
    data: {
      ...axes,
      xName: names.x,
      yName: names.y,
      decimal,
      points: [
        { xs: gr.xs, ys: gr.ys, weights: gr.weights, color: 0, part: 'random', alpha: 0.55 },
        { xs: gg.xs, ys: gg.ys, weights: gg.weights, color: 1, part: 'regular', alpha: 0.55 },
      ],
    },
  };
}

/** The quantile plot of a stream of the laboratory against the fitted exponential, up to the 99th percentile of the gaps and of the law: beyond it a few long gaps would squeeze all the others into a corner. */
function labQqData(gaps, rate, decimal = '.', names = { x: 'q', y: 'x' }) {
  const sorted = Float64Array.from(gaps).sort();
  const limit = Math.max(quantileOf(sorted, 0.99), hw.expQuantile(0.99, rate)) * 1.05;
  return qqData(gaps, (u) => hw.expQuantile(u, rate), { decimal, names, limit });
}

/** The gaps of a stream of the laboratory against the exponential with the same mean (part 'curve'), up to their 99th percentile. */
function labHistogramData(gaps, rate, decimal = '.') {
  const sorted = Float64Array.from(gaps).sort();
  const x1 = quantileOf(sorted, 0.99) * 1.05;
  const hist = histogram(gaps, { x0: 0, x1, bins: binsFor(gaps.length) });
  return { x0: 0, x1, bars: hist.bars, total: hist.total, curve: densityPoints((x) => hw.expPdf(x, rate), 0, x1), xTicks: hw.niceTicks(0, x1, 6), decimal };
}

/**
 * The arrivals of a stream in time: the rate in 40 windows of equal length
 * from the first to the last arrival (part 'bars', arrivals per second) and
 * the mean rate (part 'mean', dashed). A Poisson process keeps its bars
 * around the line, within about the square root of their counts; a start
 * together, a slow end or bursts do not.
 */
function labRateData(times, decimal = '.') {
  const x0 = times[0];
  const x1 = times[times.length - 1];
  const hist = histogram(Float64Array.from(times), { x0, x1, bins: 40, density: false });
  const width = (x1 - x0) / 40;
  const bars = hist.bars.map((b) => ({ ...b, value: b.count / width }));
  const mean = (times.length - 1) / (x1 - x0);
  return { x0, x1, bars, total: hist.total, width, mean, curves: [{ points: [[x0, mean], [x1, mean]], color: 2, dashed: true, part: 'mean' }], xTicks: hw.niceTicks(x0, x1, 6), decimal };
}

// ---------------------------------------------------------------------------
// I dati dei grafici dell'Esercizio 2
// ---------------------------------------------------------------------------

/**
 * The scatter of a dataset with the line of least squares (part 'line'),
 * the parabola (part 'parabola') and the centre (part 'centre'); equal
 * points once, larger when they are many. `groups` says which points each
 * dot stands for (the label).
 */
function scatterData(points, q, names, { decimal = '.', line = true, parabola = true } = {}) {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys);
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
    lines: [],
    curves: [],
    markers: [{ x: q.m.meanX, y: q.m.meanY, color: 'text', radius: 4.5, part: 'centre' }],
  };
  if (line && q.line) data.lines.push({ a: q.line.coef[0], b: q.line.coef[1], along: 'x', color: 1, part: 'line' });
  if (parabola && q.parabola) data.curves.push({ points: hw.curvePoints(q.parabola.at, axes.x0, axes.x1), color: 2, width: 2.4, part: 'parabola' });
  return { data, groups };
}

/** The two parabolas: y on x (part 'yx') and x on y (part 'xy', dashed), with the two lines thin (parts 'lineYx' and 'lineXy'). */
function twoParabolasData(points, two, names, decimal = '.') {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys);
  const data = {
    ...axes,
    xName: names.x,
    yName: names.y,
    decimal,
    points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points', alpha: 0.6 }],
    lines: [],
    curves: [],
  };
  const { yx, xy } = two;
  if (yx.line) data.lines.push({ a: yx.line.coef[0], b: yx.line.coef[1], along: 'x', color: 1, width: 1.2, part: 'lineYx' });
  if (xy.line) data.lines.push({ a: xy.line.coef[0], b: xy.line.coef[1], along: 'y', color: 6, dashed: true, width: 1.2, part: 'lineXy' });
  if (yx.parabola) data.curves.push({ points: hw.curvePoints(yx.parabola.at, axes.x0, axes.x1), color: 2, width: 2.4, part: 'yx' });
  if (xy.parabola) data.curves.push({ points: hw.curvePoints(xy.parabola.at, axes.y0, axes.y1).map(([y, x]) => [x, y]), color: 3, width: 2.4, dashed: true, part: 'xy' });
  return { data, groups };
}

/** The residuals of the line (part 'line') and of the parabola (part 'parabola') against x, with the line at 0. */
function residualsData(points, q, names, decimal = '.') {
  const eLine = q.line.residuals;
  const ePar = q.parabola ? q.parabola.residuals : eLine;
  const all = [...eLine, ...ePar];
  const axes = hw.planeAxes([...points.xs, ...points.xs], all);
  const gl = hw.groupPoints(points.xs, eLine);
  const gp = hw.groupPoints(points.xs, ePar);
  return {
    groups: [gl, gp],
    data: {
      ...axes,
      xName: names.x,
      yName: names.residual,
      decimal,
      points: [
        { xs: gl.xs, ys: gl.ys, weights: gl.weights.some((w) => w > 1) ? gl.weights : undefined, color: 1, part: 'line', alpha: 0.6 },
        { xs: gp.xs, ys: gp.ys, weights: gp.weights.some((w) => w > 1) ? gp.weights : undefined, color: 2, part: 'parabola', alpha: 0.6 },
      ],
      lines: [{ a: 0, b: 0, along: 'x', color: 6, width: 1.2, part: 'zero' }],
    },
  };
}

/** R^2 of the parabola (series 0) and r^2 of the line (series 1) as the curvature c goes from -2 to 2. */
function equalityCurveData(curve, decimal = '.') {
  return {
    x: hw.CURVATURES.slice(),
    xTicks: [-2, -1, 0, 1, 2],
    yMin: 0,
    yMax: 1.02,
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    decimal,
    series: [
      { values: curve.R2, colorIndex: 2 },
      { values: curve.r2, colorIndex: 1 },
    ],
  };
}

/** R^2 (series 0) and adjusted R^2 (series 1) by degree. */
function degreeData(rows, decimal = '.') {
  const all = rows.flatMap((r) => [r.r2, r.adjR2]).filter(Number.isFinite);
  const lo = Math.max(-0.05, Math.min(0, ...all) - 0.05);
  return {
    x: rows.map((r) => r.degree),
    xTicks: rows.map((r) => r.degree),
    yMin: lo,
    yMax: 1.02,
    yTicks: hw.niceTicks(lo, 1, 5),
    decimal,
    series: [
      { values: rows.map((r) => r.r2), colorIndex: 2 },
      { values: rows.map((r) => (Number.isFinite(r.adjR2) ? r.adjR2 : null)), colorIndex: 1 },
    ],
  };
}

/** The polynomial of degree d on the data (part 'fit'), with the points; the animation goes through the degrees, and its last step is the highest one. */
function degreeFitData(points, rows, degree, names, decimal = '.') {
  const groups = hw.groupPoints(points.xs, points.ys);
  const axes = hw.planeAxes(points.xs, points.ys, { pad: 0.12 });
  const row = rows.find((r) => r.degree === degree) || rows[rows.length - 1];
  return {
    groups,
    data: {
      ...axes,
      xName: names.x,
      yName: names.y,
      decimal,
      points: [{ xs: groups.xs, ys: groups.ys, weights: groups.weights.some((w) => w > 1) ? groups.weights : undefined, part: 'points' }],
      curves: row ? [{ points: hw.curvePoints(row.fit.at, axes.x0, axes.x1, 320), color: 2, width: 2.2, part: 'fit' }] : [],
    },
  };
}

/** The animation of 2.6: one degree per step, from the line to the highest degree. */
function degreeAnimation(points, rows, names, decimal = '.') {
  return { frames: rows.length, ms: 900, at: (t) => degreeFitData(points, rows, rows[t].degree, names, decimal).data };
}

// ---------------------------------------------------------------------------
// Le legende: ogni voce { label, color | paletteKey, dashed?, box?, parts }
// e' un pulsante che nasconde le sue parti del disegno (`hidden` dei dati)
// ---------------------------------------------------------------------------

const legends = {
  path: (text) => [
    { label: text.legends.path, color: 0, parts: ['path'] },
    { label: text.legends.arrivals, color: 0, box: true, parts: ['arrivals', 'rug'] },
    { label: text.legends.mean, color: 6, dashed: true, parts: ['mean'] },
  ],
  gaps: (text) => [
    { label: text.legends.gapsBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.expDensity, color: 2, parts: ['curve'] },
  ],
  ecdf: (text, theory) => [
    { label: text.legends.ecdf, color: 0, parts: ['ecdf'] },
    { label: theory, color: 2, parts: ['cdf'] },
    { label: text.legends.ks, paletteKey: 'highlight', parts: ['ks'] },
  ],
  qq: (text) => [
    { label: text.legends.quantiles, color: 0, box: true, parts: ['points'] },
    { label: text.legends.diagonal, color: 2, dashed: true, parts: ['diagonal'] },
  ],
  memory: (text, lambda, F) => [
    ...hw.MEMORY_SHIFTS.map((f, i) => ({ label: text.legends.memoryShift(f, lambda, F), color: [0, 1, 3, 4][i], parts: [`series:${i}`] })),
    { label: text.legends.memoryTheory, color: 2, dashed: true, parts: ['series:4'] },
  ],
  order: (text, k) => [
    { label: text.legends.orderBars(k), color: 0, box: true, parts: ['bars'] },
    { label: text.legends.gammaDensity(k), color: 2, parts: ['curve'] },
    { label: text.legends.normalApprox, color: 3, dashed: true, parts: ['fisher'] },
  ],
  counts: (text) => [
    { label: text.legends.countBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.poissonPmf, color: 2, box: true, parts: ['pmf'] },
  ],
  liveGaps: (text) => [
    { label: text.legends.gapsBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.expDensity, color: 2, parts: ['curve'] },
  ],
  liveCounts: (text) => [
    { label: text.legends.windowBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.poissonPmf, color: 2, box: true, parts: ['pmf'] },
  ],
  gridCounts: (text) => [
    { label: text.legends.gridBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.poissonPmf, color: 2, box: true, parts: ['poisson'] },
    { label: text.legends.binomialPmf, color: 3, box: true, parts: ['binomial'] },
  ],
  distances: (text) => [
    { label: text.legends.tv, color: 0, parts: ['series:0'] },
    { label: text.legends.barbourHall, color: 1, dashed: true, parts: ['series:1'] },
    { label: text.legends.gapDistance, color: 2, parts: ['series:2'] },
  ],
  super: (text) => [
    { label: text.legends.benign, color: 0, parts: ['benign'] },
    { label: text.legends.attack, color: 1, parts: ['attack'] },
    { label: text.legends.merged, color: 2, parts: ['merged'] },
  ],
  thin: (text) => [
    { label: text.legends.randomThin, color: 0, box: true, parts: ['random'] },
    { label: text.legends.regularThin, color: 1, box: true, parts: ['regular'] },
  ],
  labHist: (text) => [
    { label: text.legends.labBars, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.labExp, color: 2, parts: ['curve'] },
  ],
  labRate: (text) => [
    { label: text.legends.labRate, color: 0, box: true, parts: ['bars'] },
    { label: text.legends.labMeanRate, color: 2, dashed: true, parts: ['mean'] },
  ],
  scatter: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.line, color: 1, parts: ['line'] },
    { label: text.legends.parabola, color: 2, parts: ['parabola'] },
    { label: text.legends.centre, paletteKey: 'text', box: true, parts: ['centre'] },
  ],
  editor: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.line, color: 1, parts: ['line'] },
    { label: text.legends.parabola, color: 2, parts: ['parabola'] },
  ],
  two: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.parabolaYx, color: 2, parts: ['yx'] },
    { label: text.legends.parabolaXy, color: 3, dashed: true, parts: ['xy'] },
    { label: text.legends.lineYx, color: 1, parts: ['lineYx'] },
    { label: text.legends.lineXy, color: 6, dashed: true, parts: ['lineXy'] },
  ],
  residuals: (text) => [
    { label: text.legends.residualsLine, color: 1, box: true, parts: ['line'] },
    { label: text.legends.residualsParabola, color: 2, box: true, parts: ['parabola'] },
    { label: text.legends.zero, color: 6, parts: ['zero'] },
  ],
  equalityCurve: (text) => [
    { label: text.legends.R2, color: 2, parts: ['series:0'] },
    { label: text.legends.r2, color: 1, parts: ['series:1'] },
  ],
  degrees: (text) => [
    { label: text.legends.R2, color: 2, parts: ['series:0'] },
    { label: text.legends.adjR2, color: 1, parts: ['series:1'] },
  ],
  degreeFit: (text) => [
    { label: text.legends.points, color: 0, box: true, parts: ['points'] },
    { label: text.legends.polynomial, color: 2, parts: ['fit'] },
  ],
};

// ---------------------------------------------------------------------------
// Le etichette sotto il puntatore: (hit, hidden) => testo, o null
// ---------------------------------------------------------------------------

const seriesOn = (hidden, i) => !hidden.includes(`series:${i}`);

const tips = {
  /** An arrival of a path: its number, its time and its gap from the one before. */
  path: (arrivals, T) => (hit) => {
    if (hit.set !== 0) return null;
    const i = hit.index;
    return T.arrival(i + 1, arrivals[i], i ? arrivals[i] - arrivals[i - 1] : arrivals[i]);
  },
  /** A bar of a histogram: its range, its count and its share. */
  bar: (chart, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.bar(b.from, b.to, b.count, chart.total ? b.count / chart.total : 0) : null;
  },
  /** A bar of the counts: k, how many times, against the expected. */
  count: (chart, expected, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.count(b.k, b.count, chart.total, expected(b.k)) : null;
  },
  /** A step of an empirical distribution function: the value, F_n there and F. */
  ecdf: (sorted, cdf, T) => (hit) => {
    if (hit.kind === 'marker') return null;
    const i = hit.index;
    return T.ecdf(sorted[i], (i + 1) / sorted.length, cdf(sorted[i]));
  },
  /** A point of a quantile plot. */
  qq: (qq, T) => (hit) => (hit.set === 0 ? T.qq(hit.index + 1, qq.qs[hit.index], qq.sorted[hit.index]) : null),
  /** The curves of the lack of memory at t. */
  memory: (memory, F, T) => (hit, hidden = []) => {
    const i = hit.index;
    const parts = memory.curves.map((c, k) => (seriesOn(hidden, k) && c.values[i] !== null ? T.memoryPart(hw.MEMORY_SHIFTS[k], c.values[i]) : null)).filter(Boolean);
    return T.memory(memory.ts[i], parts, seriesOn(hidden, 4) ? memory.theory[i] : null);
  },
  /** The distances of the grid at p. */
  distances: (rows, T) => (hit, hidden = []) => {
    const r = rows[hit.index];
    return T.distances(r.p, r.n, seriesOn(hidden, 0) ? r.tv : null, seriesOn(hidden, 1) ? r.barbourHall : null, seriesOn(hidden, 2) ? r.gap : null);
  },
  /** The merged stream at an arrival. */
  super: (s, T) => (hit) => {
    if (hit.set !== 0) return null;
    const i = hit.index;
    return T.merged(i + 1, s.times[i], !!s.isAttack[i]);
  },
  /** The counts of a repetition of the thinning. */
  thin: (chart, T) => (hit) => {
    const g = chart.groups[hit.set];
    if (!g) return null;
    return T.thin(hit.set === 0, g.xs[hit.index], g.ys[hit.index], g.weights[hit.index]);
  },
  /** A window of the rate of a stream of the laboratory. */
  labRate: (chart, T) => (hit) => {
    const b = chart.bars[hit.index];
    return b ? T.labRate(b.from, b.to, b.count, b.value, chart.mean) : null;
  },
  /** A dot of a scatter: its coordinates and how many points it stands for; the centre. */
  scatter: (groups, q, names, T) => (hit) => {
    if (hit.kind === 'marker') return T.centre(q.m.meanX, q.m.meanY);
    if (hit.set !== 0) return null;
    const x = groups.xs[hit.index];
    return T.point(names, x, groups.ys[hit.index], groups.weights[hit.index], q.line ? q.line.at(x) : null, q.parabola ? q.parabola.at(x) : null);
  },
  /** A residual of the line or of the parabola. */
  residuals: (chart, names, T) => (hit) => {
    const g = chart.groups[hit.set];
    if (!g) return null;
    return T.residual(hit.set === 0, names.x, g.xs[hit.index], g.ys[hit.index], g.weights[hit.index]);
  },
  /** R^2 and r^2 at a curvature. */
  equality: (curve, T) => (hit, hidden = []) => {
    const i = hit.index;
    return T.equalityAt(hw.CURVATURES[i], seriesOn(hidden, 0) ? curve.R2[i] : null, seriesOn(hidden, 1) ? curve.r2[i] : null);
  },
  /** A point of the chart of the polynomials: its coordinates and how many points it stands for. */
  fitPoint: (groups, names, T) => (hit) => (hit.set === 0 ? T.point(names, groups.xs[hit.index], groups.ys[hit.index], groups.weights[hit.index], null, null) : null),
  /** A degree: R^2 and adjusted R^2. */
  degrees: (rows, T) => (hit, hidden = []) => {
    const r = rows[hit.index];
    return T.degree(r.degree, seriesOn(hidden, 0) ? r.r2 : null, seriesOn(hidden, 1) ? r.adjR2 : null);
  },
};

// ---------------------------------------------------------------------------
// Tabelle legate ai grafici
// ---------------------------------------------------------------------------

/** The id of every table tied to a chart: the page and the program find it by id. */
const LINKED_TABLES = Object.freeze({
  distances: 'hw9-distances-table',
  degrees: 'hw9-degrees-table',
});

const tableById = (id) => () => document.getElementById(id);

const links = {
  /** The distances of the grid: a row is a value of p, the same point of the chart. */
  distances: Object.freeze({ table: tableById(LINKED_TABLES.distances), row: (hit) => hit.index, point: (row) => row }),
  /** The degrees: a row is a degree, the same point of the chart. */
  degrees: Object.freeze({ table: tableById(LINKED_TABLES.degrees), row: (hit) => hit.index, point: (row) => row }),
};

// ---------------------------------------------------------------------------
// Le tabelle calcolate
// ---------------------------------------------------------------------------

/** One row of the comparison of 1.2: the R counts N(T) of a method (variance, dispersion, chi-square against Poisson) and the KS test of the gaps of one path. */
function methodRow(method, counts, { lambda, T }) {
  const disp = hw.dispersionTest(counts);
  const fit = hw.poissonFitTest(counts, lambda * T);
  const path = hw.simulateProcess({ lambda, T, method });
  const ks = path.length >= 3 ? hw.ksAgainst(hw.gapsOf(path), (x) => hw.expCdf(x, lambda)) : null;
  return { method, mean: disp.mean, variance: disp.variance, ratio: disp.ratio, dispersion: disp, fit, ks, n: path.length };
}

/** The comparison of the three methods of 1.2, a little at a time: it yields { done, total } repetitions and returns the three rows. */
function* methodRowSteps({ lambda, T, R }) {
  const rows = [];
  for (let m = 0; m < hw.METHODS.length; m++) {
    const method = hw.METHODS[m];
    const steps = hw.methodCountSteps(method, { lambda, T, R });
    let step = steps.next();
    while (!step.done) {
      yield { done: m * R + step.value.done, total: hw.METHODS.length * R };
      step = steps.next();
    }
    rows.push(methodRow(method, step.value, { lambda, T }));
  }
  return rows;
}

/** The same in one call. */
function methodRows(options) {
  const steps = methodRowSteps(options);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** The arrival times T_k for every order: the moments and the KS test against Gamma(k, lambda). */
function orderRows(reps, lambda) {
  return hw.ORDERS.map((k, i) => hw.orderAnalysis(reps.times[i], k, lambda));
}

/** The streams of the laboratory with their analysis: the hosts, the twenty merged (all, and while all are active), -T4 and -T1. */
function labRows() {
  return hw.labSets().map((s) => ({ key: s.key, kind: s.kind, scenario: s.scenario, host: s.host, ...hw.labAnalysis(s.gaps) }));
}

/** The exponential samples simulated for every Lilliefors p-value: the smallest p-value is then 1/1000. */
const LILLIEFORS_B = 999;

/** The streams whose Lilliefors p-value is simulated and enters the summary of the tests: one host, the merged streams and the scanner. */
const LAB_TESTED = Object.freeze(['host-10.10.1.11', 'benign', 'benign-active', 'nmap-T4', 'nmap-T1']);

/**
 * Lilliefors' p-value of every stream of the laboratory, a little at a
 * time: it yields { done, total } streams and returns them by key. Each
 * stream has its own repetition of the generator, so a value does not
 * depend on the order.
 */
function* labLillieforsSteps() {
  const sets = hw.labSets();
  const out = {};
  for (let i = 0; i < sets.length; i++) {
    const steps = hw.lillieforsSteps(sets[i].gaps, { B: LILLIEFORS_B, j: i });
    let step = steps.next();
    while (!step.done) {
      yield { done: i, total: sets.length };
      step = steps.next();
    }
    out[sets[i].key] = step.value;
  }
  return out;
}

/** The delay of nmap -T1 between probes, in seconds (nmap's documentation: the "sneaky" template waits 15 seconds). */
const T1_DELAY = 15;

/**
 * What the texts of 1.7 quote about the laboratory, all measured: the
 * range over the twenty hosts (coefficient of variation, share of short
 * gaps, gaps longer than half a second, shortest gap), the window where all
 * of them are active and the rate in it (in its first two seconds and
 * after), when the last host ends, and how the gaps of -T1 fall on the
 * multiples of its delay.
 */
function labFacts(rows) {
  const sets = hw.labSets();
  const hosts = sets.filter((s) => s.kind === 'host');
  const hostRows = rows.filter((r) => r.kind === 'host');
  const longs = hosts.map((s) => Array.from(s.gaps).filter((g) => g > 0.5).length);
  const active = sets.find((s) => s.key === 'benign-active');
  const start = Array.from(active.times).filter((t) => t < active.from + 2).length;
  const t1 = sets.find((s) => s.key === 'nmap-T1');
  const t1gaps = Array.from(t1.gaps);
  const row = (key) => rows.find((r) => r.key === key);
  return {
    hosts: hosts.length,
    cvMin: Math.min(...hostRows.map((r) => r.cv)),
    cvMax: Math.max(...hostRows.map((r) => r.cv)),
    shortMin: Math.min(...hostRows.map((r) => r.shortShare)),
    shortMax: Math.max(...hostRows.map((r) => r.shortShare)),
    shortExpected: hostRows[0].shortExpected,
    longMin: Math.min(...longs),
    longMax: Math.max(...longs),
    minGap: Math.min(...hosts.map((s) => Math.min(...s.gaps))),
    from: active.from,
    to: active.to,
    end: Math.max(...hosts.map((s) => s.times[s.times.length - 1])),
    rateStart: start / 2,
    rateRest: (active.times.length - start) / (active.to - active.from - 2),
    merged: row('benign'),
    active: row('benign-active'),
    t4: row('nmap-T4'),
    t1: row('nmap-T1'),
    t1n: t1gaps.length,
    t1multiples: [1, 2, 3].map((k) => t1gaps.filter((g) => Math.abs(g - k * T1_DELAY) < 0.05).length),
    t1near0: t1gaps.filter((g) => g < 0.001).length,
  };
}

/** The datasets of the table of 2.5 besides the one chosen: the four of Anscombe, Galton, two pairs of NSL-KDD, the simulated parabola at c = 0 and at c = 1 with the x symmetric. */
const EQUALITY_DATASETS = Object.freeze([
  { key: 'anscombe1', choice: { source: 'anscombe', set: 0 } },
  { key: 'anscombe2', choice: { source: 'anscombe', set: 1 } },
  { key: 'anscombe3', choice: { source: 'anscombe', set: 2 } },
  { key: 'anscombe4', choice: { source: 'anscombe', set: 3 } },
  { key: 'galton', choice: { source: 'galton' } },
  { key: 'nslBytes', choice: { source: 'nslkdd', x: 'src_bytes', y: 'dst_bytes', cls: 'all', transform: 'log' } },
  { key: 'nslSame', choice: { source: 'nslkdd', x: 'same_srv_rate', y: 'diff_srv_rate', cls: 'all', transform: 'none' } },
  { key: 'simulatedLine', choice: { source: 'simulated', n: 100, c: 0, sigma: 0.5, shift: 0, seed: hw.DEFAULT_SEED, draw: 0 } },
  { key: 'simulatedCurve', choice: { source: 'simulated', n: 100, c: 1, sigma: 0.5, shift: 0, seed: hw.DEFAULT_SEED, draw: 0 } },
]);

/** One row of the table of 2.5: r^2, R^2, their difference, the partial correlation, the F test, and the exact identities. */
function equalityRow(points) {
  const q = hw.quadraticModel(points.xs, points.ys);
  if (q.R2 === null) return null;
  const e = hw.exactQuadratic(points.xs, points.ys);
  return { n: q.n, r2: q.r2, R2: q.R2, gap: q.gap, partial: q.partial, identifiable: q.identifiable, pF: q.pF, log10pF: q.log10pF, F: q.F, fitEqual: e.ok ? e.fitEqual : null, decomposition: e.ok ? e.decompositionEqual : null, singular: !e.ok && e.reason === 'singular' };
}

/** The table of 2.5, computed once. */
function equalityRows() {
  return EQUALITY_DATASETS.map((d) => ({ key: d.key, ...equalityRow(hw.datasetPoints(d.choice)) }));
}

/** The table of the numerics of 2.7: one row per offset. */
const numericRows = () => hw.NUMERIC_OFFSETS.map((_, k) => hw.numericRow(k));

// ---------------------------------------------------------------------------
// "Prova: il processo dal vivo": lo stato del processo che scorre
// ---------------------------------------------------------------------------

/**
 * A live process of rate lambda (stream 'live', repetition `draw`): its
 * clock advances with `advance(dt)`; it keeps the arrivals so far, their
 * gaps and the counts of the windows of length LIVE_WINDOW already closed.
 */
function createLive(lambda, draw = 0) {
  const next = hw.generator(hw.DEFAULT_SEED, 'live', draw);
  const arrivals = [];
  let clock = 0;
  let upcoming = hw.exponentialValue(next, lambda);
  return {
    lambda,
    get clock() {
      return clock;
    },
    arrivals,
    advance(dt) {
      clock += Math.max(0, dt);
      while (upcoming <= clock && arrivals.length < LIVE_MAX_ARRIVALS) {
        arrivals.push(upcoming);
        upcoming += hw.exponentialValue(next, lambda);
      }
      if (arrivals.length >= LIVE_MAX_ARRIVALS) clock = Math.min(clock, arrivals[arrivals.length - 1]);
    },
    get full() {
      return arrivals.length >= LIVE_MAX_ARRIVALS;
    },
    /** A copy of the state, for the charts: { lambda, clock, arrivals }. */
    snapshot() {
      return { lambda, clock, arrivals: Float64Array.from(arrivals) };
    },
  };
}

/** The arrivals of a live process per window of LIVE_WINDOW seconds, only the windows already closed. */
function liveWindows(snap) {
  const closed = Math.max(0, Math.floor(snap.clock / LIVE_WINDOW));
  const counts = new Int32Array(closed);
  for (const t of snap.arrivals) {
    const w = Math.floor(t / LIVE_WINDOW);
    if (w < closed) counts[w] += 1;
  }
  return counts;
}

/** The three charts of the live process, from a snapshot of it: the path so far, the gaps against Exp(lambda), the counts of the windows against Poisson(lambda w). */
function liveCharts(snap, decimal = '.', names = { x: 't', y: 'N(t)' }) {
  const lambda = snap.lambda;
  const T = Math.max(10 / lambda, snap.clock);
  const arrivals = snap.arrivals;
  const path = pathData(arrivals, lambda, T, { decimal, names });
  path.curves[0].points[path.curves[0].points.length - 1][0] = snap.clock;
  const gaps = hw.gapsOf(arrivals);
  const x1 = 5 / lambda;
  const hist = histogram(gaps, { x0: 0, x1, bins: 25 });
  const gapsChart = { x0: 0, x1, bars: hist.bars, total: hist.total, curve: densityPoints((x) => hw.expPdf(x, lambda), 0, x1), xTicks: hw.niceTicks(0, x1, 6), yMax: lambda * 1.25, decimal };
  const windows = liveWindows(snap);
  const mu = lambda * LIVE_WINDOW;
  const hi = Math.ceil(mu + 4 * Math.sqrt(mu) + 2);
  const freq = new Array(hi + 1).fill(0);
  for (const c of windows) if (c <= hi) freq[c] += 1;
  const bars = freq.map((count, k) => ({ from: k - 0.5, to: k + 0.5, k, count, value: windows.length ? count / windows.length : 0 }));
  const top = Math.max(...bars.map((b) => b.value), ...bars.map((b) => hw.poissonPmf(b.k, mu))) * 1.15;
  const countsChart = { x0: -0.5, x1: hi + 0.5, bars, total: windows.length, dots: [{ points: bars.map((b) => [b.k, hw.poissonPmf(b.k, mu)]), color: 2, part: 'pmf', radius: 3.4 }], xTicks: hw.niceTicks(0, hi, 6).filter((v) => Number.isInteger(v)), yMax: Math.max(top, 0.05), decimal };
  const ks = gaps.length >= 5 ? hw.ksAgainst(gaps, (x) => hw.expCdf(x, lambda)) : null;
  return { path, gapsChart, countsChart, gaps, windows, ks, mu };
}

// ---------------------------------------------------------------------------
// Il riepilogo dei test
// ---------------------------------------------------------------------------

/**
 * The rows of the summary of the tests: { key, statistic, value, p,
 * log10p, reject, expected, ... }, `expected` being 'accept' (the
 * hypothesis is true by construction: a rejection is an error of the first
 * kind), 'reject' (it is false) or 'depends' (real data, or a choice of the
 * reader).
 */
function testRows({ path, reps, k, superposition, repeats, thin, lab, lilliefors, model, label, equality }) {
  const rows = [];
  const add = (key, statistic, value, p, log10p, expected, extra = {}) => rows.push({ key, statistic, value, p, log10p, reject: p < hw.SIGNIFICANCE, expected, ...extra });
  if (path) {
    add('gapsKs', 'D', path.ks.D, path.ks.p, path.ks.log10p, 'accept');
    add('gapsLb', 'Q', path.lb.Q, path.lb.p, path.lb.log10p, 'accept');
    if (path.uniform) add('uniform', 'D', path.uniform.ks.D, path.uniform.ks.p, path.uniform.ks.log10p, 'accept');
  }
  if (reps) {
    const order = reps.orders[hw.ORDERS.indexOf(k)];
    add('order', 'D', order.ks.D, order.ks.p, order.ks.log10p, 'accept', { k });
    const smallest = Math.min(...reps.orders.map((o) => o.ks.p));
    const bonferroni = Math.min(1, smallest * reps.orders.length);
    add('bonferroni', 'pmin', smallest, bonferroni, Math.log10(bonferroni), 'accept', { tests: reps.orders.length });
    add('counts', 'X2', reps.fit.X2, reps.fit.p, reps.fit.log10p, 'accept', { df: reps.fit.df });
    add('dispersion', 'Dd', reps.dispersion.D, reps.dispersion.p, reps.dispersion.log10p, 'accept');
  }
  if (superposition) {
    add('merged', 'D', superposition.ks.D, superposition.ks.p, superposition.ks.log10p, 'accept');
    add('share', 'z', superposition.z, superposition.p, superposition.log10p, 'accept');
  }
  if (repeats) {
    add('first', 'z', repeats.firstTest.z, repeats.firstTest.p, repeats.firstTest.log10p, 'accept');
    add('randomCorr', 'r', repeats.random.m.r, repeats.random.m.p, repeats.random.m.log10p, 'accept');
    add('regularCorr', 'r', repeats.regular.m.r, repeats.regular.m.p, repeats.regular.m.log10p, 'reject');
  }
  if (thin) {
    add('randomThin', 'D', thin.ksRandom.D, thin.ksRandom.p, thin.ksRandom.log10p, 'accept');
    add('regularThin', 'D', thin.ksRegular.D, thin.ksRegular.p, thin.ksRegular.log10p, 'reject');
  }
  if (lab && lilliefors) {
    for (const key of LAB_TESTED) {
      const row = lab.find((r) => r.key === key);
      const l = lilliefors[key];
      if (row && l) rows.push({ key: `lab:${key}`, statistic: 'D', value: row.ks.D, p: l.p, log10p: Math.log10(l.p), reject: l.p < hw.SIGNIFICANCE, expected: 'depends', lab: key, B: l.B });
    }
  }
  if (model && model.identifiable && model.df > 0) add('chosenF', 'F', model.F, model.pF, model.log10pF, 'depends', { label });
  if (equality) {
    const byKey = Object.fromEntries(equality.map((r) => [r.key, r]));
    for (const [key, expected] of [['anscombe2', 'reject'], ['anscombe1', 'depends'], ['galton', 'depends'], ['simulatedLine', 'accept'], ['simulatedCurve', 'reject']]) {
      const r = byKey[key];
      if (r && r.identifiable) add(`F:${key}`, 'F', r.F, r.pF, r.log10pF, expected, { dataset: key });
    }
  }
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

/** Everything the section of the path quotes: the path, its gaps against Exp(lambda), the lack of memory, the uniform times. */
function pathFacts({ lambda, T, draw, method }) {
  const arrivals = hw.simulateProcess({ lambda, T, method, draw });
  const gaps = hw.gapsOf(arrivals);
  const analysis = arrivals.length >= 3 ? hw.gapAnalysis(gaps, lambda) : null;
  const sorted = Float64Array.from(gaps).sort();
  return {
    arrivals,
    gaps,
    sorted,
    analysis,
    median: quantileOf(sorted, 0.5),
    beyondMean: gaps.length ? Array.from(gaps).filter((g) => g > 1 / lambda).length / gaps.length : NaN,
    memory: arrivals.length >= 10 ? hw.memoryCurves(gaps, lambda) : null,
    uniform: arrivals.length >= 3 ? hw.uniformAnalysis(arrivals, T) : null,
  };
}

/** The repetitions summarised: every order against Gamma, the counts against Poisson and their dispersion. */
function repsFacts(reps, lambda, T) {
  return { reps, orders: orderRows(reps, lambda), fit: hw.poissonFitTest(reps.counts, lambda * T), dispersion: hw.dispersionTest(reps.counts) };
}

/** The fixed facts the texts quote, computed once: they do not depend on the reader's choices. */
function pageFacts() {
  const memoryless = { half: Math.exp(-0.5), one: Math.exp(-1), median: Math.LN2 };
  const square = (() => {
    const xs = Float64Array.from([-3, -2, -1, 0, 1, 2, 3]);
    const ys = xs.map((x) => x * x);
    return hw.quadraticModel(xs, ys);
  })();
  const anscombe = [0, 1, 2, 3].map((k) => {
    const p = hw.anscombeSet(k);
    return hw.quadraticModel(p.xs, p.ys);
  });
  const galton = (() => {
    const g = hw.galtonData();
    return hw.quadraticModel(g.xs, g.ys);
  })();
  const nslPoints = hw.datasetPoints(datasetChoice(DATA_DEFAULT, null));
  const nsl = hw.quadraticModel(nslPoints.xs, nslPoints.ys);
  return { memoryless, square, anscombe, galton, nsl, short: -Math.expm1(-0.1), kappaAnscombe: hw.conditionNumbers(hw.anscombeSet(1).xs) };
}

return { SECTIONS, tocEntries, PROCESS_START, processOf, ORDER_START, SUPER_START, superOf, GRID_START, LAB_START, LIVE_SPEEDS, LIVE_WINDOW, LIVE_START, LIVE_MAX_ARRIVALS, DATA_DEFAULT, datasetChoice, datasetKey, datasetNames, datasetLabel, EQUALITY_START, equalitySample, equalityCurve, quantileOf, histogram, binsFor, pathData, pathAnimation, gapHistogramData, ecdfData, qqData, memoryData, orderHistogramData, countsData, gridCountsData, distancesData, distanceRows, superData, thinScatterData, labQqData, labHistogramData, labRateData, scatterData, twoParabolasData, residualsData, equalityCurveData, degreeData, degreeFitData, degreeAnimation, legends, tips, LINKED_TABLES, links, methodRowSteps, methodRows, orderRows, labRows, LILLIEFORS_B, LAB_TESTED, labLillieforsSteps, T1_DELAY, labFacts, EQUALITY_DATASETS, equalityRow, equalityRows, numericRows, createLive, liveCharts, testRows, scheduleFrameJob, pParts, pathFacts, repsFacts, pageFacts };
})();

var texts$ = (function () {
'use strict';

// src/pages/statistics/hw9/texts.js
// I testi dell'Homework #9 in italiano e in inglese, per la pagina del sito
// e per il programma scaricabile: le due versioni dicono le stesse cose con
// le stesse parole. Ogni numero arriva dagli argomenti (i calcoli sui dati)
// o dalle costanti della libreria: nessuna frase contiene un risultato
// scritto a mano.
const { DATA_SOURCE, DEFAULT_SEED, EDITOR_MAX, GALTON, GRID_P, LAB, LIMITS, ORDERS, SHIFTS, SIGNIFICANCE } = Homework9;
const { LILLIEFORS_B, LIVE_WINDOW, T1_DELAY, pParts } = view$;

/** The assignment as the professor wrote it, in English, the two exercises in their order. */
const originalAssignment = () => [
  { type: 'item', text: 'Exercise 1. Simulate a Poisson process with rate λ. Determine the empirical distributions of the arrival times and interarrival times, compare them with the corresponding theoretical distributions, and prove the theoretical results.' },
  { type: 'item', text: 'Exercise 2. Perform the regression exercise using a parabola instead of a straight line. Discuss the coefficient of determination (R²), highlighting the differences from the linear case and examining whether, and under what conditions, it coincides with the square of the Pearson correlation coefficient.' },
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
  // significant digits, for numbers whose size is not known in advance (coefficients, sums of squares)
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
    times,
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
    // a power of ten: 10^-4
    power: (v) => (v > 0 ? `10^${Math.round(Math.log10(v))}` : na),
    // a term of a sum with its sign: "+ 0.5", "- 0.1267"
    signed: (v, digits = 4) => (missing(v) ? `+ ${na}` : v < 0 ? `- ${sig(-v, digits)}` : `+ ${sig(v, digits)}`),
    plain: (v) => (missing(v) ? na : local(String(v))),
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
const verdictIt = (p) => (p < SIGNIFICANCE ? 'rifiutata' : 'non rifiutata');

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
    sources: { simulated: 'Parabola simulata', yours: 'I vostri punti', nslkdd: 'NSL-KDD', anscombe: 'Anscombe', galton: 'Galton' },
    classes: { normal: 'normali', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    allClasses: 'tutte le connessioni',
    transforms: { none: 'valori', log: 'log10(1 + v)' },
    parent: 'media dei genitori (pollici)',
    child: 'figlio (pollici)',
    residual: 'residuo',
    simulatedLabel: (n, c, sigma, shift) => `${IT.int(n)} punti di y = 1 + x/2 + ${IT.num(c, 1)} x² + ${IT.num(sigma, 2)} Z, x uniforme su [${IT.num(shift - 1, 2)}; ${IT.num(shift + 1, 2)}]`,
    yoursLabel: 'i vostri punti',
    anscombeLabel: (k) => `l'insieme ${k} di Anscombe`,
    galtonLabel: 'le 928 coppie genitori-figlio di Galton',
    nslLabel: (cls, log) => `NSL-KDD, ${cls}${log ? ', in logaritmo' : ''}`,
    datasets: {
      chosen: 'Il dataset scelto',
      anscombe1: 'Anscombe I',
      anscombe2: 'Anscombe II',
      anscombe3: 'Anscombe III',
      anscombe4: 'Anscombe IV',
      galton: 'Galton',
      nslBytes: 'NSL-KDD, log dei byte inviati e ricevuti',
      nslSame: 'NSL-KDD, same_srv_rate e diff_srv_rate',
      simulatedLine: 'Simulato, c = 0 (una retta)',
      simulatedCurve: 'Simulato, c = 1, x simmetrica',
    },
    methods: { gaps: 'Interarrivi esponenziali', uniforms: 'Prima il numero, poi tempi uniformi', grid: `Griglia di Bernoulli, p = ${String(GRID_P).replace('.', ',')}` },
    streams: { benign: 'I 20 host benigni uniti', 'benign-active': 'I 20 uniti, finché sono tutti attivi', 'nmap-T4': 'nmap -T4: lo scanner', 'nmap-T1': 'nmap -T1: lo scanner', host: (h) => `Host benigno ${h}` },
    streamsShort: { benign: 'uniti', 'benign-active': 'uniti, attivi', 'nmap-T4': 'nmap -T4', 'nmap-T1': 'nmap -T1' },
    time: 't (secondi)',
    count: 'N(t)',
    gap: 'interarrivo (secondi)',
    expQuantile: 'quantile di Exp(λ)',
    expQuantileFitted: `quantile dell'esponenziale stimata`,
    sample: 'interarrivi, ordinati',
    ecdfY: 'funzione di ripartizione',
    kept: 'arrivi tenuti',
    rest: 'arrivi scartati',
    index: 'numero di interarrivo',
    tk: (k) => `T_${k} (secondi)`,
    share: 'T_i / T',
  },
  sections: {
    assignment: '0. La consegna',
    poisson: '1. Esercizio 1: il processo di Poisson',
    definition: '1.1 Il processo e le sue tre definizioni',
    simulation: '1.2 Simularlo, in tre modi',
    tryLive: 'Prova: il processo dal vivo',
    interarrival: '1.3 I tempi di interarrivo: Exp(λ)',
    arrival: '1.4 I tempi di arrivo: Gamma(k, λ)',
    counts: '1.5 I conteggi, e gli arrivi dato il loro numero',
    tryBuild: 'Prova: costruire il processo con lanci di moneta',
    superposition: '1.6 Sovrapposizione e diradamento',
    lab: '1.7 Arrivi veri: il laboratorio della tesina',
    parabola: '2. Esercizio 2: la parabola',
    dataset: '2.1 Il dataset (X, Y)',
    tryParabola: 'Prova: la parabola da trascinare',
    problem: '2.2 Il problema: il funzionale F(a, b, c)',
    two: '2.3 Le due parabole di regressione',
    determination: "2.4 R² per la parabola: che cosa cambia",
    equality: '2.5 Quando R² è uguale a r²?',
    tryEquality: 'Prova: quando R² = r²',
    inference: '2.6 Il test F, R² corretto e i gradi più alti',
    numerics: '2.7 Calcolarlo: condizionamento e aritmetica esatta',
    checks: '3. Verifiche',
    tests: '4. Riepilogo dei test statistici',
    history: '5. Contesto storico',
    conclusion: '6. Conclusioni',
  },
  assignment: {
    intro: [
      `La consegna ha due esercizi. Il primo chiede di simulare un processo di Poisson di intensità λ, di ricavare le distribuzioni empiriche dei tempi di arrivo e dei tempi di interarrivo, di confrontarle con quelle teoriche e di dimostrare i risultati teorici. Il secondo chiede di rifare l'esercizio di regressione dell'Homework #8 con una parabola al posto della retta e di discutere il coefficiente di determinazione R²: che cosa cambia rispetto al caso lineare, e se e quando coincide con il quadrato del coefficiente di correlazione di Pearson.`,
      `La sezione 1 segue il primo esercizio. Definisce il processo in tre modi equivalenti (1.1) e lo simula in tre modi che seguono le tre definizioni (1.2). Gli interarrivi sono confrontati con Exp(λ) e il risultato è dimostrato (1.3); i tempi di arrivo sono confrontati con Gamma(k, λ) e dimostrati tre volte (1.4). I conteggi N(T) e gli arrivi dato il loro numero completano il quadro (1.5). Seguono due risultati che contano in sicurezza, la sovrapposizione e il diradamento (1.6), e poi una domanda a cui la simulazione non può rispondere: gli arrivi veri sono di Poisson? Le connessioni del laboratorio della mia tesina dicono di no, e dicono perché (1.7).`,
      `La sezione 2 segue il secondo esercizio, sugli stessi dataset dell'Homework #8. Pone e risolve il problema dei minimi quadrati per la parabola (2.2), disegna le due parabole, y su x e x su y, come l'Homework #8 disegnava le due rette (2.3), definisce R² per la parabola ed elenca che cosa cambia (2.4). Alla domanda della consegna risponde un teorema con la sua dimostrazione (2.5): R² = r² esattamente quando i residui della retta sono incorrelati con x², con i casi in cui succede. Seguono il test F, R² corretto e i gradi più alti (2.6), e poi come calcolare tutto questo senza perdere cifre, verificato in aritmetica esatta (2.7). La pagina si chiude con le verifiche, il riepilogo dei test, il contesto storico e le conclusioni.`,
      `Tutti i numeri sono calcolati nel browser dal generatore con seme 2026, e il programma scaricabile stampa gli stessi. I grafici si ingrandiscono (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera) e le voci delle legende sono pulsanti che nascondono le parti del disegno.`,
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Come lo ha scritto il professore, in inglese.',
  },
  poisson: {
    intro: `Eventi che accadono uno alla volta, in istanti casuali, senza memoria del passato e con una frequenza media costante: i tentativi di connessione che arrivano a un server, i login falliti su un account, gli allarmi di un sistema di rilevamento delle intrusioni in una giornata tranquilla. Il processo di Poisson è il modello di questi arrivi, e il riferimento rispetto al quale si misura un'anomalia.`,
  },
  definition: {
    paras: [
      `Un processo di conteggio N(t), t ≥ 0, conta gli arrivi in (0, t]: parte da N(0) = 0, assume valori interi e non decresce mai. I tempi di arrivo sono T_1 < T_2 < ..., gli istanti dei salti, e i tempi di interarrivo (gli interarrivi) sono X_1 = T_1, X_i = T_i - T_(i-1). Il processo di Poisson di intensità λ > 0 ha tre definizioni classiche, ed esse sono equivalenti:`,
    ],
    formulas: 'A. Incrementi indipendenti e stazionari, e N(t) ~ Poisson(λt):\n     P(N(s + t) - N(s) = n) = e^(-λt) (λt)^n / n!,   n = 0, 1, 2, ...\nB. Incrementi indipendenti e stazionari, e in un intervallo breve h:\n     P(N(h) = 1) = λh + o(h),   P(N(h) ≥ 2) = o(h)\nC. Gli interarrivi X_1, X_2, ... sono indipendenti, ciascuno Exp(λ):\n     P(X_i > t) = e^(-λt),   T_n = X_1 + ... + X_n,   N(t) = max { n : T_n ≤ t }',
    after: [
      `Da A a B: P(N(h) = 1) = λh e^(-λh) = λh + o(h) e P(N(h) ≥ 2) = 1 - e^(-λh)(1 + λh) = o(h). Da B ad A: con P_n(t) = P(N(t) = n), l'indipendenza degli incrementi dà P_n(t + h) = P_n(t)(1 - λh) + P_(n-1)(t) λh + o(h), quindi P_n'(t) = -λ P_n(t) + λ P_(n-1)(t), con P_0(0) = 1 e P_n(0) = 0 per n ≥ 1; la soluzione, per induzione su n, è P_n(t) = e^(-λt)(λt)^n/n!. Da A a C è il teorema di 1.3, da C ad A la dualità di 1.4: le tre definizioni descrivono lo stesso processo.`,
      `La definizione B è quella che un analista di sicurezza riconosce: in un intervallo breve al più un evento, con probabilità proporzionale alla sua durata, indipendentemente dal passato. La definizione C è quella che un computer sa simulare. La definizione A è quella che un test sa controllare, contando.`,
    ],
  },
  simulation: {
    intro: `Scegliete l'intensità λ, l'orizzonte T e il numero R di ripetizioni. Ogni scelta ricalcola le sezioni da 1.2 a 1.5; "Un'altra traiettoria" ne estrae una nuova con le stesse impostazioni.`,
    lambdaLabel: (v) => `Intensità λ: ${IT.plain(v)} arrivi al secondo`,
    horizonLabel: (v) => `Orizzonte T: ${IT.int(v)} secondi`,
    repetitionsLabel: (v) => `Ripetizioni R: ${IT.int(v)}`,
    methodLabel: 'La traiettoria disegnata è ottenuta con',
    newPath: `Un'altra traiettoria`,
    algorithms: [
      `Primo modo, dalla definizione C: estrarre gli interarrivi. Se U è uniforme su (0, 1), X = -ln(U)/λ è Exp(λ), perché P(X > t) = P(U < e^(-λt)) = e^(-λt): l'inversa della funzione di ripartizione trasforma un'uniforme in qualunque legge continua. Gli arrivi sono le somme progressive degli interarrivi, finché non superano T.`,
      `Secondo modo, da 1.5: estrarre prima quanti arrivi ci sono, N(T) ~ Poisson(λT), per inversione (il più piccolo n la cui funzione di ripartizione raggiunge U, cercato a partire dalla moda), poi collocarli uniformemente in (0, T] e ordinarli. Serve il teorema di 1.5: dato N(T) = n, i tempi di arrivo sono distribuiti come n tempi uniformi ordinati.`,
      `Terzo modo, dalla definizione B: dividere il tempo in passi di durata dt = p/λ e in ogni passo lanciare una moneta che dà un arrivo con probabilità p. Con p piccolo il processo è vicino a quello di Poisson; "Prova: costruire il processo con lanci di moneta" misura quanto. I passi senza arrivo non vanno lanciati uno per uno: il loro numero prima del prossimo arrivo è geometrico, e lo dà una sola uniforme.`,
    ],
    formulas: 'interarrivi:  X = -ln(U)/λ,   T_i = T_(i-1) + X_i\nconteggio:    N = min { n : P(Poisson(λT) ≤ n) ≥ U },   poi T_(i) = T · U_(i), ordinati\ngriglia:      passi di dt = p/λ;  G = ceil(ln U / ln(1 - p)) passi fino al prossimo arrivo',
    pathTitle: (lambda, T, method) => `Una traiettoria del processo: λ = ${IT.plain(lambda)}, T = ${IT.int(T)} s, con ${method.toLowerCase()}`,
    pathNote: `Il riproduttore scorre gli arrivi uno alla volta: ogni gradino della scala è un arrivo, ogni tratto orizzontale un interarrivo.`,
    readout: (f, lambda, T) => `${IT.int(f.arrivals.length)} arrivi in ${IT.int(T)} secondi, contro λT = ${IT.num(lambda * T, 0)} attesi (deviazione standard √(λT) = ${IT.num(Math.sqrt(lambda * T), 1)}); interarrivo medio ${IT.num(f.analysis.mean, 4)} s contro 1/λ = ${IT.num(1 / lambda, 4)} s.`,
    methodsTitle: (R) => `I tre modi a confronto, ${IT.int(R)} ripetizioni ciascuno`,
    cols: { method: 'Modo', mean: 'Media N(T)', variance: 'Varianza', ratio: 'Var/media', fit: 'p del χ²', dispersion: 'p dispersione', ks: 'p del KS' },
    short: { gaps: 'Interarrivi', uniforms: 'Conteggio', grid: 'Griglia' },
    tableNote: `Le colonne: media e varianza degli R conteggi N(T); p del test χ² dei conteggi contro Poisson(λT) e del loro indice di dispersione; p del test KS degli interarrivi di una traiettoria contro Exp(λ). "Conteggio" è il secondo modo (prima N(T), poi tempi uniformi), "Griglia" il terzo.`,
    methodsResult: (rows, lambda, T) => `I tre modi danno conteggi con media e varianza entrambe vicine a λT = ${IT.num(lambda * T, 0)} (varianza/media ${listOf(rows.map((r) => IT.num(r.ratio, 3)), 'e')}), conteggi che il test χ² non distingue da Poisson(λT) (p = ${listOf(rows.map((r) => IT.p(r.fit.p, r.fit.log10p)), 'e')}) e interarrivi che il test KS non distingue da Exp(λ). La griglia è un'approssimazione, ma con p = ${IT.plain(GRID_P)} è già invisibile a queste numerosità: il riquadro successivo mostra dove diventa visibile.`,
    running: (done, total) => `Ripetizioni: ${IT.int(done)} di ${IT.int(total)}...`,
    tooFew: (n) => `Questa traiettoria ha solo ${IT.int(n)} arrivi: troppo pochi per i confronti di 1.3. Estraetene un'altra o scegliete λ o T più grandi.`,
  },
  tryLive: {
    intro: [
      `Un processo di Poisson che scorre mentre lo guardate: l'orologio avanza (un secondo simulato al secondo, o più in fretta) e ogni arrivo è disegnato quando accade. Sotto, gli interarrivi raccolti finora contro la densità di Exp(λ), e i conteggi delle finestre di un secondo già chiuse contro Poisson(λ). All'inizio gli istogrammi sono grossolani; dopo un minuto o due si adagiano sulle curve: è la legge dei grandi numeri al lavoro sulle distribuzioni empiriche.`,
    ],
    lambdaLabel: (v) => `Intensità λ: ${IT.plain(v)} al secondo`,
    speedLabel: `Velocità dell'orologio`,
    play: 'Avvia',
    pause: 'Pausa',
    restart: 'Ricomincia',
    pathTitle: (lambda) => `Il processo mentre scorre, λ = ${IT.plain(lambda)} al secondo`,
    gapsTitle: (lambda) => `Gli interarrivi finora contro la densità di Exp(${IT.plain(lambda)})`,
    countsTitle: (lambda) => `Arrivi per finestra di ${IT.int(LIVE_WINDOW)} s contro Poisson(${IT.plain(lambda * LIVE_WINDOW)})`,
    stopped: (n) => `Il processo si è fermato dopo ${IT.int(n)} arrivi: "Ricomincia" lo fa ripartire da zero.`,
    readout: (live, charts) => `Orologio: ${IT.num(live.clock, 1)} s; ${IT.int(live.arrivals.length)} arrivi (λt = ${IT.num(live.lambda * live.clock, 1)}); ${charts.windows.length === 1 ? '1 finestra chiusa' : `${IT.int(charts.windows.length)} finestre chiuse`}${charts.ks ? `; distanza KS degli interarrivi da Exp(λ) ${IT.num(charts.ks.D, 3)}, p = ${IT.p(charts.ks.p, charts.ks.log10p)}` : ''}.`,
  },
  interarrival: {
    theorem: 'Teorema. In un processo di Poisson di intensità λ (definizione A) gli interarrivi X_1, X_2, ... sono indipendenti e hanno ciascuno la legge esponenziale di parametro λ: P(X_i > t) = e^(-λt), densità λ e^(-λt), media 1/λ, varianza 1/λ².',
    proof: [
      `Dimostrazione. Il primo interarrivo supera t esattamente quando (0, t] non contiene arrivi: P(X_1 > t) = P(N(t) = 0) = e^(-λt). Per il secondo si condiziona al primo arrivo: dato X_1 = s, X_2 > t vuol dire nessun arrivo in (s, s + t]. Quell'incremento è indipendente da ciò che è successo in (0, s] (incrementi indipendenti) e ha la legge di N(t) (incrementi stazionari), quindi P(X_2 > t | X_1 = s) = P(N(t) = 0) = e^(-λt), qualunque sia s. Dunque X_2 è indipendente da X_1 ed è Exp(λ). Lo stesso argomento, condizionando a T_(n-1) = s, vale per ogni X_n. (Il condizionamento all'evento X_1 = s, di probabilità nulla, si rende rigoroso con la proprietà di Markov forte del processo nei tempi d'arresto T_n.)`,
      `La legge esponenziale è l'unica legge continua senza memoria: P(X > s + t | X > s) = P(X > t) per ogni s, t ≥ 0. Infatti con g(t) = P(X > t) la condizione è g(s + t) = g(s) g(t); g è monotona, quindi le sole soluzioni sono g(t) = e^(-λt) (l'equazione funzionale di Cauchy). Un processo con interarrivi dotati di memoria non avrebbe incrementi indipendenti: l'assenza di memoria degli interarrivi è l'indipendenza degli incrementi, vista dagli arrivi.`,
    ],
    formulas: 'P(X_1 > t) = P(N(t) = 0) = e^(-λt)\nP(X_n > t | T_(n-1) = s) = P(N(s + t) - N(s) = 0) = e^(-λt)\nE[X] = 1/λ,   Var[X] = 1/λ²,   mediana = ln 2/λ,   P(X > s + t | X > s) = e^(-λt)',
    histTitle: (lambda) => `Gli interarrivi della traiettoria contro la densità di Exp(${IT.plain(lambda)})`,
    ecdfTitle: (lambda) => `Funzione di ripartizione empirica degli interarrivi contro quella di Exp(${IT.plain(lambda)}), con la distanza KS`,
    qqTitle: (lambda) => `Grafico quantile-quantile: gli interarrivi, ordinati, contro i quantili di Exp(${IT.plain(lambda)})`,
    memoryTitle: (lambda) => `L'assenza di memoria: fra gli interarrivi più lunghi di s, la quota più lunga di s + t, contro e^(-${IT.plain(lambda)} t)`,
    memoryText: `Se gli interarrivi non hanno memoria, la quota di quelli più lunghi di s + t fra quelli più lunghi di s non dipende da s: le curve per s = 0, mezzo interarrivo medio, uno e due interarrivi medi dovrebbero stare sulla stessa esponenziale. Più s è grande, meno interarrivi restano, e più la curva è rumorosa.`,
    tableTitle: 'Gli interarrivi della traiettoria contro Exp(λ)',
    cols: { quantity: 'Quantità', sample: 'Nella traiettoria', theory: 'Exp(λ)' },
    rows: { n: 'Interarrivi', mean: 'Media', sd: 'Deviazione standard', cv: 'Coefficiente di variazione', median: 'Mediana', beyond: 'Quota più lunga della media 1/λ' },
    tests: `I due test. Kolmogorov-Smirnov confronta la funzione di ripartizione empirica con quella di Exp(λ): la sua statistica D è la massima distanza verticale fra le due, e la sua legge sotto l'ipotesi è nota esattamente per ogni n (Kolmogorov, 1933; il calcolo esatto segue Durbin, 1973, come lo hanno scritto Marsaglia, Tsang e Wang nel 2003). Ljung-Box controlla l'indipendenza: somma i quadrati delle autocorrelazioni degli interarrivi fino al ritardo 10, che con l'indipendenza è circa un χ² con 10 gradi di libertà.`,
    result: (f, lambda) => `Nella traiettoria: interarrivo medio ${IT.num(f.analysis.mean, 4)} s contro 1/λ = ${IT.num(1 / lambda, 4)}; coefficiente di variazione ${IT.num(f.analysis.cv, 3)} contro 1; distanza KS D = ${IT.num(f.analysis.ks.D, 4)} con n = ${IT.int(f.analysis.n)}, p = ${IT.p(f.analysis.ks.p, f.analysis.ks.log10p)} (${verdictIt(f.analysis.ks.p)} al 5%); Ljung-Box Q = ${IT.num(f.analysis.lb.Q, 2)}, p = ${IT.p(f.analysis.lb.p, f.analysis.lb.log10p)} (${verdictIt(f.analysis.lb.p)}).`,
  },
  arrival: {
    theorem: 'Teorema. Il k-esimo tempo di arrivo T_k = X_1 + ... + X_k ha la legge Gamma di forma k e intensità λ (la legge di Erlang): densità f(t) = λ^k t^(k-1) e^(-λt)/(k - 1)!, media k/λ, varianza k/λ².',
    proofs: [
      `Prima dimostrazione, per dualità con i conteggi. Il k-esimo arrivo avviene entro t esattamente quando in (0, t] ci sono almeno k arrivi: {T_k ≤ t} = {N(t) ≥ k}. Quindi P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!. Derivando, la somma è telescopica: d/dt [e^(-λt)(λt)^j/j!] = λ e^(-λt)(λt)^(j-1)/(j-1)! - λ e^(-λt)(λt)^j/j!, e sopravvive solo l'ultimo termine, f(t) = λ e^(-λt)(λt)^(k-1)/(k-1)!.`,
      `Seconda dimostrazione, per convoluzione e induzione. T_1 = X_1 è Exp(λ), cioè Gamma(1, λ). Se T_k è Gamma(k, λ), T_(k+1) = T_k + X_(k+1) con X_(k+1) indipendente, quindi la sua densità è ∫_0^t λ^k s^(k-1) e^(-λs)/(k-1)! · λ e^(-λ(t-s)) ds = λ^(k+1) e^(-λt) t^k/k!.`,
      `Terza dimostrazione, con le funzioni generatrici dei momenti. E[e^(uX)] = λ/(λ - u) per u < λ; una somma di variabili indipendenti ha il prodotto, quindi E[e^(u T_k)] = (λ/(λ - u))^k, la generatrice di Gamma(k, λ), che determina la legge. Media e varianza si sommano: k/λ e k/λ². Per il teorema del limite centrale, per k grande T_k è vicino alla legge normale con la stessa media e la stessa varianza: la curva tratteggiata del grafico.`,
      `La legge congiunta dei primi n arrivi segue dagli interarrivi con il cambio di variabili t_i = x_1 + ... + x_i, il cui jacobiano vale 1: f(t_1, ..., t_n) = λ^n e^(-λ t_n) su 0 < t_1 < ... < t_n. Dipende solo dall'ultimo tempo: la usa la sezione 1.5.`,
    ],
    formulas: '{T_k ≤ t} = {N(t) ≥ k}   =>   P(T_k ≤ t) = 1 - Σ_(j=0)^(k-1) e^(-λt) (λt)^j / j!\nf_(T_k)(t) = λ^k t^(k-1) e^(-λt) / (k - 1)!,   E[T_k] = k/λ,   Var[T_k] = k/λ²\nE[e^(u T_k)] = (λ / (λ - u))^k',
    orderLabel: `Ordine k dell'arrivo`,
    intro: (R) => `La distribuzione empirica di T_k richiede molte traiettorie: la pagina ripete il processo R = ${IT.int(R)} volte (ciascuna seguita finché ha superato T e ha almeno ${ORDERS[ORDERS.length - 1]} arrivi) e conserva i tempi di arrivo per k = ${listOf(ORDERS.map(String), 'e')}.`,
    histTitle: (k, lambda, R) => `T_${k} in ${IT.int(R)} ripetizioni contro Gamma(${k}; ${IT.plain(lambda)}), e la legge normale con la stessa media e la stessa varianza`,
    ecdfTitle: (k, lambda) => `Funzione di ripartizione empirica di T_${k} contro quella di Gamma(${k}; ${IT.plain(lambda)})`,
    tableTitle: (R) => `Ogni ordine k: i momenti di T_k in ${IT.int(R)} ripetizioni e il test KS contro Gamma(k, λ)`,
    cols: { k: 'k', mean: 'Media', theoryMean: 'k/λ', variance: 'Varianza', theoryVariance: 'k/λ²', D: 'D del KS', p: 'p' },
    result: (o, lambda) => `T_${o.k}: media ${IT.num(o.mean, 4)} contro k/λ = ${IT.num(o.theoryMean, 4)}, varianza ${IT.num(o.variance, 4)} contro k/λ² = ${IT.num(o.theoryVariance, 4)}; distanza KS da Gamma(${o.k}; ${IT.plain(lambda)}) D = ${IT.num(o.ks.D, 4)}, p = ${IT.p(o.ks.p, o.ks.log10p)} (${verdictIt(o.ks.p)} al 5%).`,
    multiple: (orders) => {
      const rejected = orders.filter((o) => o.ks.p < SIGNIFICANCE);
      const smallest = Math.min(...orders.map((o) => o.ks.p));
      const bonferroni = Math.min(1, smallest * orders.length);
      const head = rejected.length
        ? `Al 5% ${rejected.length === 1 ? `uno dei ${orders.length} test rifiuta (k = ${rejected[0].k})` : `${rejected.length} dei ${orders.length} test rifiutano (k = ${listOf(rejected.map((o) => String(o.k)), 'e')})`}, benché ogni ipotesi sia vera per costruzione.`
        : `Al 5% nessuno dei ${orders.length} test rifiuta.`;
      return `${head} Con ${orders.length} test al 5% ci si aspettano in media ${IT.num(0.05 * orders.length, 2)} rifiuti falsi, e la probabilità di almeno uno è vicina a 1 - 0,95^${orders.length} = ${IT.pct(1 - 0.95 ** orders.length, 0)} (un po' meno qui, perché i test usano le stesse ripetizioni). Alla domanda sull'intera famiglia risponde la correzione di Bonferroni: il p-value più piccolo per il numero dei test, ${IT.p(smallest)} × ${orders.length} = ${IT.p(bonferroni)}, ${bonferroni < SIGNIFICANCE ? 'che rifiuta ancora' : 'che non rifiuta'}.`;
    },
  },
  counts: {
    theorem: 'Teorema. N(t) ~ Poisson(λt): media e varianza valgono entrambe λt, e il rapporto varianza/media, l\'indice di dispersione, vale 1.',
    proof: 'Dimostrazione dalla definizione C, con la dualità di 1.4: P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = [1 - Σ_(j<n) ...] - [1 - Σ_(j≤n) ...] = e^(-λt)(λt)^n/n!. Quindi la definizione C dà la definizione A, e le tre definizioni chiudono il cerchio.',
    uniformTheorem: 'Teorema. Dato N(T) = n, i tempi di arrivo T_1 < ... < T_n sono distribuiti come le statistiche d\'ordine di n tempi indipendenti uniformi su (0, T).',
    uniformProof: `Dimostrazione. Dalla densità congiunta di 1.4, l'evento {T_1 ∈ dt_1, ..., T_n ∈ dt_n, N(T) = n} ha densità λ^n e^(-λ t_n) · e^(-λ(T - t_n)) = λ^n e^(-λT) su 0 < t_1 < ... < t_n < T (l'ultimo fattore: nessun arrivo in (t_n, T]). Divisa per P(N(T) = n) = e^(-λT)(λT)^n/n!, dà n!/T^n sull'insieme ordinato: la densità di n uniformi ordinate. È costante, quindi il processo non mette arrivi in posti privilegiati, e il secondo modo di simulare di 1.2 è esatto.`,
    formulas: 'P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = e^(-λt) (λt)^n / n!\nf(t_1, ..., t_n | N(T) = n) = n! / T^n   su 0 < t_1 < ... < t_n < T',
    tests: `I conteggi sono provati in due modi. Il χ² di Pearson confronta le frequenze dei valori di N(T) con le probabilità di Poisson, raggruppando le code finché ogni classe ne attende almeno 5. L'indice di dispersione di Fisher, Σ (N_j - N̄)²/N̄, è circa un χ² con R - 1 gradi di libertà quando i conteggi sono di Poisson, e si legge da entrambe le parti: conteggi troppo regolari sono sospetti quanto conteggi a raffiche.`,
    countsTitle: (lambda, T, R) => `N(${IT.int(T)}) in ${IT.int(R)} ripetizioni contro Poisson(${IT.num(lambda * T, 0)})`,
    uniformTitle: (n, T) => `I ${IT.int(n)} arrivi della traiettoria divisi per T = ${IT.int(T)}, contro la legge uniforme`,
    result: (r, lambda, T) => `N(T) nelle ripetizioni: media ${IT.num(r.dispersion.mean, 3)} e varianza ${IT.num(r.dispersion.variance, 3)} contro λT = ${IT.num(lambda * T, 0)}; indice di dispersione ${IT.num(r.dispersion.ratio, 4)}, p = ${IT.p(r.dispersion.p, r.dispersion.log10p)}; χ² = ${IT.num(r.fit.X2, 2)} con ${r.fit.df} gradi di libertà, p = ${IT.p(r.fit.p, r.fit.log10p)} (${verdictIt(r.fit.p)} al 5%).`,
    uniformResult: (u) => `Gli arrivi della traiettoria, divisi per T, contro la legge uniforme: distanza KS D = ${IT.num(u.ks.D, 4)} con n = ${IT.int(u.n)}, p = ${IT.p(u.ks.p, u.ks.log10p)} (${verdictIt(u.ks.p)}).`,
  },
  tryBuild: {
    intro: [
      `La definizione B in pratica: passi di durata dt = p/λ, in ciascuno un arrivo con probabilità p, indipendentemente. Il conteggio in (0, T] è allora binomiale, Bin(n, p) con n = λT/p passi e media np = λT, e l'interarrivo è dt per un numero geometrico di passi. Al diminuire di p la binomiale diventa Poisson (il teorema limite di Poisson, 1837) e l'interarrivo geometrico diventa esponenziale: il processo dei lanci di moneta diventa il processo di Poisson.`,
      `Il cursore cambia p. Il primo grafico mostra i conteggi di molte griglie contro le probabilità di Poisson e della binomiale, il secondo gli interarrivi di una griglia contro Exp(λ) (ingrandite vicino a 0 per vedere i gradini), il terzo quanto la griglia dista dal processo per ogni p: la distanza in variazione totale fra le due leggi del conteggio, il suo limite superiore di Barbour e Hall (1984), e la massima distanza fra le funzioni di ripartizione degli interarrivi. Ogni distanza scende in proporzione a p.`,
    ],
    pLabel: (p, dt) => `Probabilità di un arrivo in un passo p = ${IT.plain(p)} (passo dt = ${IT.sig(dt, 3)} s)`,
    countsTitle: (n, p, R) => `Il conteggio di ${IT.int(R)} griglie di ${IT.int(n)} passi con p = ${IT.plain(p)}, contro Poisson e Bin(${IT.int(n)}; ${IT.plain(p)})`,
    gapsTitle: (dt) => `Gli interarrivi di una griglia (multipli di dt = ${IT.sig(dt, 3)} s) contro Exp(λ)`,
    distancesTitle: (lambdaT) => `Quanto la griglia dista dal processo, per λT = ${IT.num(lambdaT, 0)}`,
    tableTitle: 'Le distanze, p per p',
    cols: { p: 'p', n: 'Passi n', tv: 'Variazione totale', bound: 'Limite di Barbour-Hall', gap: 'Interarrivi: distanza KS' },
    formulas: 'conteggio:    Bin(n, p) con n = λT/p   →   Poisson(λT)   per p → 0\nd_TV(Bin(n, p), Poisson(np)) ≤ p (1 - e^(-np))   (Barbour e Hall, 1984)\ninterarrivo:  dt · Geom(p),  P(X > x) = (1 - p)^floor(x/dt)   →   e^(-λx)',
    readout: (g, d) => `Con p = ${IT.plain(g.p)}: ${IT.int(g.n)} passi; variazione totale fra Bin(n, p) e Poisson(λT) ${IT.sig(g.tv, 3)} (limite ${IT.sig(g.barbourHall, 3)}); massima distanza fra le funzioni di ripartizione degli interarrivi ${IT.sig(g.gap, 3)}. I ${IT.int(g.R)} conteggi hanno media ${IT.num(d.mean, 2)} e varianza ${IT.num(d.variance, 2)}, contro np(1 - p) = ${IT.num(g.mu * (1 - g.p), 2)} per la binomiale e λT = ${IT.num(g.mu, 0)} per Poisson: la varianza binomiale è più piccola del fattore 1 - p, che tende a 1.`,
  },
  superposition: {
    intro: `Due risultati fanno del processo di Poisson il modello del traffico di rete per un rilevatore di intrusioni. La sovrapposizione: il traffico benigno e un attacco, ciascuno di Poisson e indipendente dall'altro, si sommano in un processo di Poisson. Il diradamento: gli arrivi di un processo di Poisson, ciascuno tenuto con probabilità p indipendentemente, formano un processo di Poisson di intensità pλ, e quelli scartati un altro processo di Poisson, indipendente dal primo.`,
    theorems: [
      `Sovrapposizione. Se N_1 e N_2 sono processi di Poisson indipendenti di intensità λ_1 e λ_2, N_1 + N_2 è un processo di Poisson di intensità λ_1 + λ_2, e ciascuno dei suoi arrivi viene dal secondo con probabilità λ_2/(λ_1 + λ_2), indipendentemente dagli altri. Dimostrazione: gli incrementi restano indipendenti e stazionari, e una somma di conteggi di Poisson indipendenti è di Poisson con la somma delle medie (la funzione generatrice e^(λ_1 t(s - 1)) e^(λ_2 t(s - 1)) = e^((λ_1 + λ_2) t(s - 1))). Il primo arrivo è il minimo di due esponenziali indipendenti: P(X_2 < X_1) = ∫ λ_2 e^(-λ_2 x) e^(-λ_1 x) dx = λ_2/(λ_1 + λ_2), la gara fra due esponenziali.`,
      `Diradamento. Se ogni arrivo di un processo di Poisson di intensità λ è tenuto con probabilità p, indipendentemente da tutto il resto, gli arrivi tenuti e gli altri sono due processi di Poisson indipendenti di intensità pλ e (1 - p)λ. Dimostrazione: dato N(t) = n, i tenuti sono Bin(n, p), quindi P(N_A = a, N_B = b) = e^(-λt)(λt)^(a+b)/(a+b)! · C(a+b, a) p^a (1 - p)^b = [e^(-pλt)(pλt)^a/a!] · [e^(-(1-p)λt)((1-p)λt)^b/b!]: la legge congiunta si fattorizza, quindi i due conteggi sono indipendenti e di Poisson.`,
      `La parola "indipendentemente" è tutto il teorema. Un campionatore che tiene un pacchetto ogni n, come fanno alcuni esportatori di flussi, dirada in modo deterministico: i suoi interarrivi sono somme di n esponenziali, Gamma(n, λ), con coefficiente di variazione 1/√n invece di 1, e i suoi conteggi si muovono insieme agli altri. Il grafico dei conteggi lo mostra: il diradamento casuale dà una nuvola senza pendenza, quello regolare una retta.`,
    ],
    formulas: 'N_1 + N_2 ~ PP(λ_1 + λ_2),   P(primo arrivo da N_2) = λ_2/(λ_1 + λ_2)\ndiradamento con p:  N_A ~ PP(pλ),  N_B ~ PP((1 - p)λ),  N_A indipendente da N_B\nuno ogni n:         interarrivi ~ Gamma(n, λ),   cv = 1/√n',
    benignLabel: (v) => `Traffico benigno λ_1: ${IT.plain(v)} al secondo`,
    attackLabel: (v) => `Attacco λ_2: ${IT.plain(v)} al secondo`,
    pLabel: (p) => `Diradamento: tenuto con probabilità p = ${IT.plain(p)}, oppure uno ogni ${IT.int(Math.round(1 / p))}`,
    newDraw: 'Altre traiettorie',
    superTitle: (a, b) => `Il traffico benigno (${IT.plain(a)}/s), l'attacco (${IT.plain(b)}/s) e la loro somma, come conteggi`,
    mergedTitle: (rate) => `Gli interarrivi della somma contro la densità di Exp(${IT.plain(rate)})`,
    thinTitle: (p, R) => `${IT.int(R)} ripetizioni: arrivi tenuti contro arrivi scartati, a caso con p = ${IT.plain(p)} e uno ogni ${IT.int(Math.round(1 / p))}`,
    tableTitle: 'Le verifiche dei due teoremi',
    cols: { check: 'Che cosa si verifica', value: 'Misurato', theory: 'Teoria', p: 'p' },
    rows: {
      merged: 'Interarrivi della somma contro Exp(λ_1 + λ_2), distanza KS',
      rejections: (R) => `Test KS della somma che rifiutano al 5%, in ${IT.int(R)} ripetizioni`,
      share: 'Quota di attacchi fra gli arrivi della traiettoria',
      first: (R) => `Primo arrivo da un attacco, in ${IT.int(R)} ripetizioni`,
      counts: (R) => `Conteggi della somma in ${IT.int(R)} ripetizioni, χ² contro Poisson`,
      random: 'Diradamento casuale: interarrivi contro Exp(pλ), distanza KS',
      regular: 'Uno ogni n: interarrivi contro Exp(pλ), distanza KS',
      cvRandom: 'Diradamento casuale: coefficiente di variazione degli interarrivi',
      cvRegular: 'Uno ogni n: coefficiente di variazione degli interarrivi',
      corrRandom: 'Diradamento casuale: correlazione fra conteggi tenuti e scartati',
      corrRegular: 'Uno ogni n: correlazione fra conteggi tenuti e scartati',
    },
    result: (s, r, t, c) => `La traiettoria della somma ha ${IT.int(s.times.length)} arrivi, ${IT.int(s.attack.length)} dei quali di attacco (${IT.pct(s.share)} contro ${IT.pct(s.expected)}). I suoi interarrivi contro Exp(${IT.plain(s.rate)}): D = ${IT.num(s.ks.D, 4)}, p = ${IT.p(s.ks.p, s.ks.log10p)}${s.ks.p < SIGNIFICANCE ? `: questa traiettoria è una di quelle, il ${IT.pct(SIGNIFICANCE, 0)} delle volte, che rifiutano un'ipotesi vera, come mostrano i ${IT.int(r.mergedRejections)} rifiuti su ${IT.int(r.R)} ripetizioni (${IT.pct(r.mergedRejections / r.R)})` : ''}. Il primo arrivo è un attacco nel ${IT.pct(r.share)} delle ripetizioni, contro λ_2/(λ_1 + λ_2) = ${IT.pct(r.expected)}. Diradamento casuale con p = ${IT.plain(c.p)}: interarrivi con coefficiente di variazione ${IT.num(t.cvRandom, 3)}, p del KS = ${IT.p(t.ksRandom.p, t.ksRandom.log10p)}, conteggi correlati ${IT.num(r.random.m.r, 3)}; uno ogni ${IT.int(t.every)}: coefficiente di variazione ${IT.num(t.cvRegular, 3)} contro 1/√${IT.int(t.every)} = ${IT.num(1 / Math.sqrt(t.every), 3)}, p del KS = ${IT.p(t.ksRegular.p, t.ksRegular.log10p)}, conteggi correlati ${IT.num(r.regular.m.r, 3)}.`,
    security: `Per un rilevatore questo vuol dire due cose. L'intensità degli allarmi di una miscela è la somma delle intensità, quindi un attacco si vede come un aumento dell'intensità prima che una singola connessione sembri sbagliata; e un campione casuale del traffico conserva la struttura di Poisson su cui si basano i test, mentre un campione di un pacchetto ogni n no.`,
  },
  lab: {
    intro: [
      `Gli arrivi simulati sono di Poisson per costruzione. E quelli veri? La mia tesina ha usato un piccolo laboratorio: venti host benigni che contattano server web e uno scanner che esegue nmap con i modelli di temporizzazione -T4 (aggressivo) e -T1 (furtivo), catturati al gateway e trasformati da Zeek in registri delle connessioni. Qui gli arrivi di quei registri sono messi alla prova di 1.3.`,
      `Come è stato prodotto il traffico conta. Ogni host benigno contatta 200 server web uno dopo l'altro: apre una connessione, aspetta che riesca o che fallisca (una destinazione su cinque non esiste, e il timeout è di 1 secondo), poi fa una pausa di durata uniforme fra 10 e 50 millisecondi. nmap -T4 manda le sue sonde a raffiche parallele; -T1 aspetta ${T1_DELAY} secondi fra una sonda e la successiva. Nessuno dei tre è un processo di Poisson, e i test dovrebbero vederlo.`,
    ],
    streamLabel: 'Flusso',
    hostLabel: 'Host',
    palm: (f) => `Il traffico unito di molti host è un caso di un risultato classico (Palm, 1943; Khintchine, 1955): la sovrapposizione di molti flussi indipendenti e radi, qualunque sia la legge dei loro interarrivi, tende a un processo di Poisson. Finché tutti i ${f.hosts} host sono attivi, da ${IT.num(f.from, 2)} a ${IT.num(f.to, 2)} secondi, gli interarrivi uniti hanno coefficiente di variazione ${IT.num(f.active.cv, 3)}, vicino all'1 di Poisson, contro valori fra ${IT.num(f.cvMin, 2)} e ${IT.num(f.cvMax, 2)} per un singolo host. Sull'intera cattura vale ${IT.num(f.merged.cv, 2)}, perché gli host finiscono uno dopo l'altro fino a ${IT.num(f.end, 2)} secondi e l'intensità cala con loro: un processo la cui intensità cambia nel tempo non è un processo di Poisson, anche quando ogni suo tratto è vicino a esserlo. Anche finché sono tutti attivi l'intensità non è del tutto costante: circa ${IT.int(f.rateStart)} connessioni al secondo nei primi due secondi, quando i ${f.hosts} host partono insieme, e ${IT.int(f.rateRest)} dopo. Con ${IT.int(f.active.n)} interarrivi, i test vedono differenze così piccole.`,
    estimated: `Una cautela. L'intensità dei dati veri non è nota: la si stima come 1/media, e il test KS con un parametro stimato dagli stessi dati è troppo indulgente se letto con la legge di Kolmogorov (la sua statistica viene più piccola). Il p-value giusto è quello di Lilliefors (1969): la legge di D con l'intensità stimata, che non dipende dall'intensità, ottenuta qui simulando ${IT.int(LILLIEFORS_B)} campioni esponenziali della stessa numerosità. Con ${IT.int(LILLIEFORS_B)} campioni il p-value più piccolo che può dare è ${IT.p(1 / (LILLIEFORS_B + 1))}.`,
    histTitle: (name) => `${name}: gli interarrivi contro l'esponenziale con la stessa media, fino al 99° percentile`,
    qqTitle: (name) => `${name}: grafico quantile-quantile contro l'esponenziale stimata, fino al 99° percentile`,
    rateTitle: (name) => `${name}: arrivi al secondo in 40 finestre, contro l'intensità media`,
    tableTitle: `Ogni flusso contro il modello esponenziale`,
    cols: { stream: 'Flusso', n: 'n', mean: 'Media (s)', cv: 'CV', short: '< media/10', D: 'D', p: 'p, λ nota', lilliefors: 'p, Lilliefors', lb: 'p, Ljung-Box' },
    tableNote: (expected) => `n: gli interarrivi; media: l'interarrivo medio; CV: il coefficiente di variazione (1 per Poisson); < media/10: la quota di interarrivi più brevi di un decimo della media (${IT.pct(expected)} per un'esponenziale); D: la distanza KS dall'esponenziale con la stessa media; p con λ nota: il p-value della legge di Kolmogorov, troppo indulgente qui; p di Lilliefors: quello giusto, con λ stimata; p di Ljung-Box: l'autocorrelazione fino al ritardo 10.`,
    result: (row, l, name) => `${name}: ${IT.int(row.n)} interarrivi con media ${IT.sig(row.mean, 4)} s; coefficiente di variazione ${IT.num(row.cv, 3)} contro 1 per Poisson; interarrivi più brevi di un decimo della media ${IT.pct(row.shortShare)} contro ${IT.pct(row.shortExpected)}; distanza KS dall'esponenziale stimata ${IT.num(row.ks.D, 4)}${l ? `, p di Lilliefors = ${IT.p(l.p)} (${l.above} dei ${IT.int(l.B)} campioni simulati sono arrivati altrettanto lontano)` : ''}; p di Ljung-Box = ${IT.p(row.lb.p, row.lb.log10p)}.`,
    reading: (f) => `Ogni flusso rifiuta il modello esponenziale, ciascuno per una ragione che si vede. Gli host benigni hanno coefficienti di variazione fra ${IT.num(f.cvMin, 2)} e ${IT.num(f.cvMax, 2)}. La maggior parte dei loro interarrivi è la pausa di 10-50 millisecondi più una connessione breve; fra ${f.longMin} e ${f.longMax} per host durano circa un secondo (i contatti a un indirizzo inesistente che hanno aspettato il timeout: gli altri falliscono subito, perché il gateway risponde che l'indirizzo è irraggiungibile); nessuno è più breve di ${IT.num(1000 * f.minGap, 1)} millisecondi. Quindi gli interarrivi brevi sono troppo pochi (sotto un decimo della media: fra il ${IT.pct(f.shortMin)} e il ${IT.pct(f.shortMax)}, contro il ${IT.pct(f.shortExpected)} di un'esponenziale) e quelli lunghi troppi. Lo scanner è l'opposto nei suoi due modi. Con -T4 manda le sonde a raffiche: il ${IT.pct(f.t4.shortShare)} dei suoi interarrivi è sotto un decimo della media, e il coefficiente di variazione è ${IT.num(f.t4.cv, 2)}. Con -T1 segue un orologio: dei suoi ${f.t1n} interarrivi, ${f.t1multiples[0]} sono di ${T1_DELAY} secondi, ${f.t1multiples[1]} di ${2 * T1_DELAY} e ${f.t1multiples[2]} di ${3 * T1_DELAY}, a meno di 50 millisecondi, e ${f.t1near0} sono più brevi di un millisecondo (sonde mandate insieme); il suo coefficiente di variazione è ${IT.num(f.t1.cv, 2)}, sotto l'1 di un processo di Poisson.`,
    security: `Ecco perché un test degli interarrivi è un rilevatore. Uno scanner che si nasconde dietro un'intensità bassa, come fa -T1, si tradisce con il suo orologio: i suoi interarrivi sono multipli del suo ritardo, e il test degli interarrivi rifiuta il modello esponenziale con poche decine di essi, benché una connessione ogni ${T1_DELAY} secondi stia sotto qualunque soglia sull'intensità. Il traffico a raffiche, all'opposto, è quello che il classico studio di Paxson e Floyd (1995) ha trovato nelle reti geografiche: gli arrivi delle sessioni degli utenti sono vicini a Poisson, le connessioni e i pacchetti al loro interno no.`,
    citation: `Dati: ${LAB.thesis}. La tesina, il suo PDF e il suo zip sono all'indirizzo ${LAB.url}; i registri sono i file di Zeek data/lab/benign/conn.log, data/lab/nmap-T4/conn.log e data/lab/nmap-T1/conn.log dello zip, letti nella pagina con le loro impronte SHA-256.`,
    thesisLink: 'La tesina (PDF, zip e codice)',
    zipLink: 'Lo zip della tesina',
    files: (f) => Object.values(f).map((v) => `${v.path}: ${IT.int(v.connections)} connessioni, SHA-256 ${v.sha256.slice(0, 16)}...`),
    pending: 'Si stanno simulando i p-value di Lilliefors...',
  },
  parabola: {
    intro: `L'esercizio di regressione dell'Homework #8 adattava una retta y = a + b x a un dataset (X, Y) con i minimi quadrati, e trovava che r² era sia la quota di varianza spiegata dalla retta sia il prodotto dei due coefficienti di regressione. Qui la retta diventa una parabola, y = a + b x + c x²: lo stesso funzionale con un coefficiente in più, e un coefficiente di determinazione R² che non è più il quadrato di una correlazione fra X e Y.`,
  },
  dataset: {
    intro: (q) => `Scegliete la fonte dei dati. All'apertura sono i byte inviati e ricevuti delle ${IT.int(DATA_SOURCE.records)} connessioni di NSL-KDD in logaritmo, il dataset predefinito dell'esercizio di regressione dell'Homework #8: lì la retta spiegava il ${IT.pct(q.r2)} della varianza, qui la parabola ne spiega il ${IT.pct(q.R2)}. Ogni scelta ricalcola la sezione 2.`,
    sourceLabel: 'Fonte',
    nLabel: (v) => `Punti: ${IT.int(v)}`,
    cLabel: (v) => `Curvatura c: ${IT.num(v, 1)}`,
    sigmaLabel: (v) => `Rumore σ: ${IT.num(v, 2)}`,
    shiftLabel: (v) => `x uniforme su [${IT.num(v - 1, 2)}; ${IT.num(v + 1, 2)}]`,
    newSample: 'Un altro campione',
    xLabel: 'X',
    yLabel: 'Y',
    classLabel: 'Connessioni',
    transformLabel: 'Scala',
    setLabel: 'Insieme',
    yoursNote: `I punti sono quelli del riquadro "Prova: la parabola da trascinare", qui sotto: modificateli lì.`,
    statsTitle: (label) => `Le statistiche di ${label}`,
    statsCols: { quantity: 'Quantità', x: 'X', y: 'Y' },
    statsRows: { n: 'Punti n', mean: 'Media', sd: 'Deviazione standard (n - 1)', min: 'Minimo', max: 'Massimo', distinct: 'Valori distinti' },
    together: (q) => (q.identifiable ? `Retta: r = ${IT.num(q.m.r, 4)}, r² = ${IT.num(q.r2, 4)}. Parabola: R² = ${IT.num(q.R2, 4)}. La parabola spiega ${IT.num(100 * q.gap, 2)} punti percentuali di varianza in più della retta.` : `Retta: r = ${IT.num(q.m.r, 4)}, r² = ${IT.num(q.r2, 4)}. x assume solo ${q.distinct} valori distinti: la parabola non è unica, e R² = r².`),
    chartTitle: (names) => `${names.y} contro ${names.x}: i punti, la retta e la parabola dei minimi quadrati`,
    weightsNote: 'I punti uguali sono disegnati una volta sola, con un cerchio tanto più grande quante più volte compaiono.',
    constant: (name) => `${name} ha un solo valore in questi dati: nessuna regressione esiste. Scegliete un'altra coppia o un'altra classe.`,
    citation: `Dati: ${DATA_SOURCE.dataset}, ${IT.int(DATA_SOURCE.records)} record. Licenza: "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below." Articolo: ${DATA_SOURCE.paper}.`,
    datasetLink: 'La pagina del dataset (UNB)',
    paperLink: `L'articolo (IEEE)`,
    galtonSource: `Dati: ${GALTON.source}. Le altezze delle donne, madri e figlie, sono moltiplicate per 1,08, come faceva Galton; le classi aperte agli estremi hanno i valori del data frame.`,
    anscombeSource: 'Dati: F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician 27(1), 1973, 17-21.',
    simulatedNote: (n, c, sigma, shift) => `Il campione simulato: ${IT.int(n)} punti con x uniforme su [${IT.num(shift - 1, 2)}; ${IT.num(shift + 1, 2)}] e y = 1 + x/2 + ${IT.num(c, 1)} x² + ${IT.num(sigma, 2)} Z, Z normale standard, seme ${DEFAULT_SEED}. Con x simmetrica attorno a 0 la retta non vede affatto c x²; spostata a destra, sui dati x² cresce quasi linearmente con x, e la retta cattura gran parte della curvatura.`,
  },
  tryParabola: {
    intro: (facts) => [
      `Un clic su un punto vuoto del grafico aggiunge un punto, un punto si trascina con il mouse o con un dito, un doppio clic lo toglie (ne restano sempre almeno ${LIMITS.points[0]}, al massimo ${EDITOR_MAX}). La retta e la parabola seguono mentre si trascina. All'apertura ci sono i punti dell'insieme II di Anscombe, che stanno su una parabola: R² = ${IT.num(facts.anscombe[1].R2, 6)} mentre r² = ${IT.num(facts.anscombe[1].r2, 4)}. Provate a rendere R² = r²: trascinate i punti finché stanno su una retta, oppure metteteli tutti su due rette verticali.`,
      'Da tastiera, con il grafico selezionato: le frecce spostano il punto scelto, Pagina su e Pagina giù ne scelgono un altro, + ne aggiunge uno al centro, Canc lo toglie.',
    ],
    canvasLabel: 'I vostri punti, da trascinare: frecce per spostare il punto scelto, Pagina su e Pagina giù per sceglierne un altro, + per aggiungerne uno, Canc per toglierlo',
    point: (i, x, y) => `Punto ${i + 1}: (${IT.plain(x)}; ${IT.plain(y)})`,
    textLabel: `Oppure scrivete o incollate i punti, uno per riga: x e y separati da una virgola, un punto e virgola, una tabulazione o uno spazio (con la virgola decimale usate il punto e virgola o lo spazio)`,
    headerLabel: 'La prima riga contiene i nomi delle colonne',
    reset: `Torna ad Anscombe II`,
    use: 'Usali come dataset della pagina',
    inUse: 'Sono il dataset della pagina',
    errors: {
      empty: 'Non ci sono punti.',
      line: (n, text) => `La riga ${n} ("${text}") non contiene due numeri.`,
      tooMany: `Al massimo ${IT.int(LIMITS.points[1])} punti.`,
      tooFew: `Servono almeno ${LIMITS.points[0]} punti.`,
      constant: 'Una delle due colonne ha un solo valore: nessuna regressione esiste.',
      editor: (n) => `Nel grafico si trascinano al massimo ${EDITOR_MAX} punti: questi (${IT.int(n)}) restano solo nel testo e nei calcoli.`,
    },
    summary: (q) => (q.identifiable ? `n = ${IT.int(q.n)}; retta y = ${IT.sig(q.line.coef[0])} ${IT.signed(q.line.coef[1])} x, r² = ${IT.num(q.r2, 6)}; parabola y = ${IT.sig(q.coef.a)} ${IT.signed(q.coef.b)} x ${IT.signed(q.coef.c)} x², R² = ${IT.num(q.R2, 6)}; R² - r² = ${IT.num(q.gap, 6)}${q.df > 0 ? `, test F di c = 0: p = ${IT.p(q.pF, q.log10pF)}` : ''}.` : `n = ${IT.int(q.n)}; retta r² = ${IT.num(q.r2, 4)}; x assume ${q.distinct} valori distinti, quindi la parabola non è unica e R² = r².`),
  },
  problem: {
    paras: [
      'Il problema dei minimi quadrati per la parabola: trovare a, b, c che rendono minima la somma dei quadrati delle distanze verticali dai punti,',
    ],
    formulas: 'F(a, b, c) = Σ (y_i - a - b x_i - c x_i²)²',
    derivatives: 'F è un polinomio di grado 2 in (a, b, c). Le sue derivate parziali si annullano nel minimo, il che dà tre equazioni lineari, le equazioni normali, scritte con le somme delle potenze di x:',
    formulasNormal: "∂F/∂a = 0:   a n      + b Σx    + c Σx²  = Σy\n∂F/∂b = 0:   a Σx     + b Σx²   + c Σx³  = Σxy\n∂F/∂c = 0:   a Σx²    + b Σx³   + c Σx⁴  = Σx²y\nin forma matriciale:  X'X β = X'y,   X = [1, x, x²],   β = (a, b, c)",
    hessian: `L'hessiana di F è 2 X'X. È definita positiva esattamente quando x assume almeno tre valori distinti: per ogni v = (v_0, v_1, v_2) ≠ 0, v'X'X v = Σ (v_0 + v_1 x_i + v_2 x_i²)², una somma di quadrati che si annulla solo se il polinomio v_0 + v_1 x + v_2 x² vale zero in ogni x_i, impossibile per un polinomio non nullo di grado al più 2 con tre radici distinte. Allora il minimo esiste, è unico ed è la soluzione delle equazioni normali. Con due valori distinti (Anscombe IV) X'X è singolare e infinite parabole si adattano altrettanto bene.`,
    square: `Il secondo modo, come l'Homework #8 completava i quadrati: poiché i residui e = y - Xβ* sono ortogonali alle colonne di X (è quello che dicono le equazioni normali), per ogni β`,
    formulasSquare: "F(β) = |y - Xβ* - X(β - β*)|² = |e|² + (β - β*)' X'X (β - β*) = F(β*) + (β - β*)' X'X (β - β*)",
    squareAfter: `e il secondo termine è positivo a meno che β = β*: β* è l'unico minimo e F(β*) = SSE è il suo valore. Gli insiemi di livello di F sono ellissoidi attorno a β*, come le ellissi dell'Homework #8 lo erano per (a, b).`,
    orthogonal: 'In una base migliore le tre equazioni si separano. Si sostituiscano 1, x, x² con i polinomi ortogonali dei dati, p_0 = 1, p_1 = x - x̄ e p_2 = x² meno la sua proiezione su p_0 e p_1, così che Σ p_j(x_i) p_k(x_i) = 0 per j ≠ k. Scrivendo la parabola come γ_0 p_0 + γ_1 p_1 + γ_2 p_2 il funzionale diventa una somma di quadrati separati, ciascun coefficiente minimizzato per conto suo: è il completamento dei quadrati dell\'Homework #8 per qualunque grado.',
    formulasOrthogonal: 'F = SSE + Σ_k |p_k|² (γ_k - α_k)²,   α_k = Σ y_i p_k(x_i) / Σ p_k(x_i)²\nα_0 = ȳ,   α_1 = Sxy / Sxx  (la pendenza della retta),   α_2 = ciò che la parabola aggiunge',
    tableTitle: (names) => `I due adattamenti di ${names.y} su ${names.x}: coefficienti, errori standard e test t`,
    cols: { model: 'Modello', term: 'Termine', estimate: 'Stima', se: 'Errore standard', t: 't', p: 'p' },
    models: { line: 'Retta', parabola: 'Parabola' },
    terms: { a: 'a (intercetta)', b: 'b (x)', c: 'c (x²)' },
    result: (q) => (q.identifiable ? `La parabola ${q.coef.c > 0 ? 'è rivolta verso l\'alto' : 'è rivolta verso il basso'}${q.vertex !== null ? `, con il vertice in x = ${IT.sig(q.vertex, 4)}` : ''}; c vale ${IT.sig(q.coef.c, 4)} ± ${IT.sig(q.parabola.se[2], 3)}, t = ${IT.num(q.tc, 2)}. I coefficienti ortogonali: α_1 = ${IT.sig(q.orthogonal.alpha[1], 5)} (la pendenza della retta, ${IT.sig(q.line.coef[1], 5)}) e α_2 = ${IT.sig(q.orthogonal.alpha[2], 5)}.` : `x assume ${q.distinct} valori distinti: X'X è singolare e la parabola non è unica.`),
  },
  two: {
    paras: [
      `L'Homework #8 disegnava due rette, Y su X e X su Y, e mostrava che r² = byx · bxy. Con le parabole i problemi sono di nuovo due: y = a + b x + c x², che minimizza le distanze verticali, e x = a' + b' y + c' y², che minimizza quelle orizzontali. Sono curve diverse e, a differenza delle rette, non sono nemmeno lo stesso tipo di curva nel piano: la prima è una parabola con l'asse verticale, la seconda con l'asse orizzontale.`,
    ],
    formulas: "y su x:  min Σ (y_i - a - b x_i - c x_i²)²    R²_(y|x) = corr(y, ŷ)²\nx su y:  min Σ (x_i - a' - b' y_i - c' y_i²)²    R²_(x|y) = corr(x, x̂)²\nrette:   r²_(y|x) = r²_(x|y) = r² = byx · bxy",
    after: `Che cosa cambia: per le rette il coefficiente di determinazione è lo stesso nelle due direzioni, r², perché r è simmetrico in X e Y. Per le parabole no: R²_(y|x) misura quanto bene una funzione di x prevede y, R²_(x|y) quanto bene una funzione di y prevede x, e una relazione può essere una buona funzione in una direzione e una cattiva nell'altra (una forma a U è una funzione di x ma non di y). L'identità della media geometrica non si trasferisce: il prodotto dei due coefficienti lineari non è nessuno dei due R².`,
    chartTitle: (names) => `Le due parabole: ${names.y} su ${names.x} e ${names.x} su ${names.y}, con le due rette`,
    tableTitle: 'Le due direzioni',
    cols: { direction: 'Direzione', line: 'r² della retta', parabola: 'R² della parabola', coef: 'Parabola' },
    rows: { yx: 'Y su X', xy: 'X su Y' },
    result: (two) => (two.yx.identifiable && two.xy.identifiable ? `Le due rette hanno lo stesso r² = ${IT.num(two.yx.r2, 4)}; le due parabole hanno R² = ${IT.num(two.yx.R2, 4)} (y su x) e ${IT.num(two.xy.R2, 4)} (x su y). Il prodotto dei coefficienti lineari delle due parabole è ${IT.num(two.yx.coef.b * two.xy.coef.b, 4)}: né r² né R².` : 'In una delle due direzioni la variabile assume meno di tre valori distinti: quella parabola non è unica.'),
  },
  determination: {
    paras: [
      `Le definizioni dell'Homework #8 si trasportano invariate. Con l'intercetta nel modello, SST = SSR + SSE: la variazione totale di y si divide nella parte che l'adattamento spiega e nella parte residua. Dimostrazione: y - ȳ = (ŷ - ȳ) + e, e Σ (ŷ_i - ȳ) e_i = 0, perché e è ortogonale a ogni colonna di X (le equazioni normali), quindi a ŷ, e alla colonna costante, quindi Σ e_i = 0. Allora R² = SSR/SST = 1 - SSE/SST, la quota della varianza spiegata dalla parabola.`,
      `La stessa ortogonalità dà una seconda lettura: Σ (y_i - ȳ)(ŷ_i - ȳ) = Σ (ŷ_i - ȳ)² = SSR, quindi il quadrato della correlazione fra y e i valori adattati è SSR²/(SST · SSR) = R². R² è il quadrato di una correlazione, ma fra y e ŷ, non fra y e x: la correlazione multipla di y con (x, x²). Geometricamente è il quadrato del coseno dell'angolo fra y centrato e la sua proiezione sul piano generato da x e x² centrati.`,
    ],
    formulas: 'SST = Σ (y_i - ȳ)²,   SSR = Σ (ŷ_i - ȳ)²,   SSE = Σ (y_i - ŷ_i)²\nSST = SSR + SSE   (richiede l\'intercetta)\nR² = SSR/SST = 1 - SSE/SST = corr(y, ŷ)²',
    differencesTitle: 'Che cosa cambia rispetto alla retta',
    differences: [
      'Non è il quadrato di corr(X, Y). Per la retta ŷ = a + b x è una funzione lineare di x, quindi corr(y, ŷ)² = corr(y, x)² = r². Per la parabola ŷ non è una funzione lineare di x, e R² = corr(y, ŷ)² differisce da r².',
      `Non è mai più piccolo. La retta è la parabola con c = 0, quindi la parabola minimizza F su un insieme più grande: SSE della parabola ≤ SSE della retta, R² ≥ r². Un modello con più coefficienti spiega sempre almeno altrettanto, anche quando il coefficiente in più è rumore: per questo la 2.6 ha bisogno del test F e di R² corretto.`,
      'Non è simmetrico in X e Y: la 2.3.',
      'Non cambia con i cambi di unità di nessuna delle due variabili (x → αx + β, y → γy + δ, α, γ ≠ 0), come r²: il piano generato da 1, x e x² non cambia.',
      'Misura l\'adattamento di una famiglia di curve, non la forza di una relazione. Y = X² su -3, ..., 3 ha r = 0 e R² = 1: una relazione perfetta che la retta non vede affatto.',
      'Senza intercetta la scomposizione non vale, e l\'R² che alcuni programmi stampano (Σ ŷ²/Σ y², non centrato) è un altro numero, non confrontabile con r².',
    ],
    chartTitle: (names) => `I residui della retta e della parabola contro ${names.x}`,
    chartNote: 'Se i residui della retta seguono una curva, la retta ha mancato una curvatura che la parabola toglie: i residui della parabola dovrebbero sembrare rumore attorno a 0.',
    tableTitle: 'La scomposizione della varianza, retta e parabola',
    cols: { part: 'Parte', line: 'Retta', parabola: 'Parabola' },
    rows: { sst: 'SST, totale', ssr: 'SSR, spiegata', sse: 'SSE, residua', R2: 'SSR/SST', oneMinus: '1 - SSE/SST', corr: 'corr(y, ŷ)²', adj: 'R² corretto' },
    result: (q, facts) => `${q.identifiable ? `Qui r² = ${IT.num(q.r2, 6)} e R² = ${IT.num(q.R2, 6)}; corr(y, ŷ)² = ${IT.num(q.fitCorr2, 6)} per la parabola.` : 'Qui la parabola non è unica, e R² = r².'} Su Y = X², x = -3, ..., 3: r² = ${IT.num(facts.square.r2, 4)}, R² = ${IT.num(facts.square.R2, 4)}.`,
  },
  equality: {
    theorem: 'Teorema. Quando x assume almeno tre valori distinti, R² della parabola è uguale a r² della retta esattamente quando il coefficiente c della parabola vale 0, cioè quando i residui della retta sono incorrelati con x². In generale',
    formulas: 'R² = r² + (1 - r²) ρ²,   ρ = corr(e, w) = la correlazione parziale di y e x² dato x\n  e = i residui di y su (1, x),   w = i residui di x² su (1, x)\nR² = r²   <=>   ρ = 0   <=>   ĉ = 0   <=>   Σ e_i x_i² = 0',
    proof: [
      `Dimostrazione. La parabola proietta y sul piano di 1, x e x², la retta su quello di 1 e x. Si scomponga il più grande nel più piccolo più la direzione w, la parte di x² ortogonale a 1 e x (il polinomio ortogonale p_2 della 2.2). La proiezione sul più grande è la proiezione sul più piccolo più la proiezione su w, quindi SSE_parabola = SSE_retta - (e · w)²/|w|², perché e è ciò che resta di y dopo la retta, e la sua parte lungo w è ciò che la parabola toglie in più.`,
      `Dividendo per SST: R² - r² = (e · w)²/(|w|² SST) = (1 - r²) (e · w)²/(|e|² |w|²) = (1 - r²) ρ², poiché |e|² = SSE_retta = (1 - r²) SST. Quindi R² - r² ≥ 0, con l'uguaglianza esattamente quando e · w = 0. E ĉ è il coefficiente di w nella proiezione, (e · w)/|w|², quindi ĉ = 0 è la stessa condizione. Poiché e è ortogonale a 1 e x, e · w = e · x² = Σ e_i x_i².`,
    ],
    casesTitle: 'Quando succede',
    cases: [
      'I punti stanno su una retta: e = 0, ρ = 0, R² = r² = 1.',
      'x assume solo due valori distinti (Anscombe IV): sui dati x² è una funzione lineare di x, w = 0, la parabola è la retta e non è nemmeno unica.',
      `I residui della retta risultano ortogonali a x²: una coincidenza del campione, o una costruzione (il pulsante del riquadro successivo toglie a y la sua parte lungo w, e R² = r² risulta esatto).`,
      `Mai per caso con dati veri: se la relazione vera è una retta più rumore, ĉ è una variabile aleatoria continua, e vale 0 con probabilità 0. R² supera r² di poco, in media (1 - r²)/(n - 2) sotto l'ipotesi nulla, e il test F della 2.6 dice se l'eccesso è più di questo.`,
      `Con x simmetrica attorno alla sua media, Σ (x_i - x̄)³ = 0: (x - x̄)² è già ortogonale a x - x̄, w è semplicemente (x - x̄)² meno la sua media, e la parabola scritta nelle potenze di x - x̄ ha esattamente la pendenza della retta. Allora R² = r² vuol dire Σ e_i (x_i - x̄)² = 0: i residui della retta non mostrano alcuna curvatura. È il caso in cui la retta è più cieca a una curvatura, perché una U simmetrica non aggiunge nulla alla pendenza.`,
      `Un'altra lettura: R² è il più grande quadrato di correlazione fra y e una qualunque combinazione b x + c x², raggiunto dalla parabola; r² è il valore per c = 0. Coincidono quando c = 0 è già il migliore.`,
    ],
    tableTitle: 'Il teorema su ogni dataset della pagina',
    cols: { dataset: 'Dataset', n: 'n', r2: 'r²', R2: 'R²', gap: 'R² - r²', partial: 'ρ', p: 'p del test F', exact: 'Esatto' },
    tableNote: (label) => `ρ: la correlazione parziale di y e x² dato x; p del test F: di c = 0 (2.6); esatto: le due identità corr(y, ŷ)² = R² e R² = r² + (1 - r²)ρ², verificate in aritmetica esatta. Il dataset scelto è ${label}.`,
    singular: "X'X singolare",
    result: (rows) => `Su ${rows.length} dataset l'identità R² = r² + (1 - r²)ρ² vale in aritmetica esatta su ${rows.filter((r) => r.decomposition).length} (gli altri: ${rows.filter((r) => r.decomposition === null).length} con X'X singolare, dove R² = r² per il secondo caso). Lo scarto R² - r² va da ${IT.sig(Math.min(...rows.map((r) => r.gap ?? 0)), 2)} a ${IT.num(Math.max(...rows.map((r) => r.gap ?? 0)), 3)}.`,
  },
  tryEquality: {
    intro: [
      `Una parabola simulata, y = 1 + x/2 + c x² + σ Z, per vedere il teorema al lavoro. Con le x simmetriche attorno a 0 e c = 0 la retta è il modello giusto e R² supera r² solo per il rumore. Allontanate c da 0: R² cresce, r² no, perché la retta non vede una curvatura simmetrica. Poi spostate le x a destra: su [${IT.plain(SHIFTS[SHIFTS.length - 1] - 1)}; ${IT.plain(SHIFTS[SHIFTS.length - 1] + 1)}] x² è quasi una funzione lineare di x, quindi la retta cattura gran parte della curvatura e r² torna vicino a R².`,
      `Il pulsante toglie a y la sua parte lungo w (il polinomio ortogonale p_2): ciò che resta ha ĉ = 0, e R² = r². Il confronto è fatto anche in aritmetica esatta: la differenza è piccola quanto l'arrotondamento dei dati lo consente, dell'ordine dell'ultima cifra.`,
    ],
    cLabel: (v) => `Curvatura c: ${IT.num(v, 1)}`,
    sigmaLabel: (v) => `Rumore σ: ${IT.num(v, 2)}`,
    shiftLabel: (v) => `x uniforme su [${IT.num(v - 1, 2)}; ${IT.num(v + 1, 2)}]`,
    nLabel: (v) => `Punti: ${IT.int(v)}`,
    flatOn: 'Restituisci la parte lungo p_2',
    flatOff: 'Togli la parte lungo p_2',
    scatterTitle: (flat) => (flat ? 'Il campione senza la sua parte lungo p_2: retta e parabola coincidono' : 'Il campione, con la retta e la parabola dei minimi quadrati'),
    curveTitle: 'R² e r² al variare della curvatura c da -2 a 2, le altre impostazioni come scelte',
    readout: (q, e) => (q.identifiable ? `r² = ${IT.num(q.r2, 6)}, R² = ${IT.num(q.R2, 6)}, R² - r² = ${IT.sig(q.gap, 3)}; correlazione parziale ρ = ${IT.num(q.partial, 4)}; ĉ = ${IT.sig(q.coef.c, 4)}, test F di c = 0: p = ${IT.p(q.pF, q.log10pF)}.${e && e.ok ? ` Aritmetica esatta: R² - r² = ${IT.sig(e.gapDouble, 3)}.` : ''}` : 'La parabola non è unica.'),
  },
  inference: {
    paras: [
      `La parabola è migliore della retta, o R² cresce solo perché c'è un coefficiente in più? I due modelli sono annidati (la retta è la parabola con c = 0), e la domanda è il test di H0: c = 0 in y = a + b x + c x² + ε con ε normale, indipendente, di varianza costante. La riduzione della somma dei quadrati dei residui, divisa per la varianza residua del modello più grande, ha la legge F di Fisher con 1 e n - 3 gradi di libertà; con un solo coefficiente è il quadrato della statistica t di ĉ.`,
      `R² corretto (Ezekiel, 1930) corregge R² per i gradi di libertà: divide SSE e SST per n - p - 1 e n - 1 invece che per n, così cresce solo quando il nuovo coefficiente riduce SSE più della sua quota. I gradi più alti continuano la stessa storia: R² non diminuisce mai con il grado, e con n valori distinti di x un polinomio di grado n - 1 passa per ogni punto, R² = 1 e nulla spiegato. Il test F di ogni grado contro il precedente, R² corretto e i criteri di Akaike e di Schwarz sono i freni.`,
    ],
    formulas: 'F = (SSE_retta - SSE_parabola) / (SSE_parabola / (n - 3))  ~  F(1, n - 3)  sotto H0: c = 0\nF = t²,  t = ĉ / SE(ĉ)\nR² corretto = 1 - (1 - R²) (n - 1)/(n - p - 1),   p = numero dei regressori (2 per la parabola)\nAIC = n ln(SSE/n) + 2(p + 1),   BIC = n ln(SSE/n) + (p + 1) ln n',
    degreesTitle: (names) => `R² e R² corretto dei polinomi di ${names.y} su ${names.x}, per grado`,
    fitTitle: (d) => `I polinomi dei minimi quadrati, dal grado 1 al grado ${d}`,
    fitNote: 'Il riproduttore scorre i gradi uno alla volta: il passo è il grado.',
    tableTitle: 'Ogni grado',
    cols: { degree: 'Grado', r2: 'R²', adj: 'R² corretto', s: 'Deviazione standard residua', F: 'F contro grado - 1', p: 'p', aic: 'AIC', bic: 'BIC' },
    result: (q, rows) => {
      const best = rows.reduce((a, r) => (Number.isFinite(r.adjR2) && r.adjR2 > a.adjR2 ? r : a), rows[0]);
      const bic = rows.reduce((a, r) => (r.bic < a.bic ? r : a), rows[0]);
      return `${q.identifiable && q.df > 0 ? `Per la parabola: F = ${IT.num(q.F, 3)} con 1 e ${IT.int(q.df)} gradi di libertà, p = ${IT.p(q.pF, q.log10pF)} (${q.pF < SIGNIFICANCE ? 'c = 0 rifiutata al 5%: la curvatura è reale' : 'c = 0 non rifiutata: la curvatura sta dentro il rumore'}); R² corretto ${IT.num(q.adjLine, 4)} per la retta e ${IT.num(q.adjParabola, 4)} per la parabola. ` : ''}Sui gradi da 1 a ${rows[rows.length - 1].degree}, R² va da ${IT.num(rows[0].r2, 4)} a ${IT.num(rows[rows.length - 1].r2, 4)}; R² corretto è massimo al grado ${best.degree}, BIC è minimo al grado ${bic.degree}.`;
    },
  },
  numerics: {
    paras: [
      `Sulla carta le equazioni normali sono la soluzione. Su un computer sono una trappola: X'X contiene somme fino a x⁴, e il suo numero di condizionamento, il rapporto fra il suo autovalore più grande e il più piccolo, è il quadrato di quello di X. L'errore relativo di una soluzione calcolata in virgola mobile può arrivare al numero di condizionamento per l'unità di arrotondamento dei double, circa 1,1 × 10^-16: si possono perdere circa log10 κ delle 16 cifre. Quando le x stanno lontane da 0 le colonne 1, x e x² sono quasi parallele, il numero di condizionamento esplode, e oltre 10^16 il limite non promette più alcuna cifra corretta.`,
      `I rimedi sono tre, e la pagina li usa tutti. Centrare e scalare x prima di costruire le colonne (u = (x - x̄)/s), il che toglie il quasi parallelismo. Non formare mai X'X: risolvere il problema dei minimi quadrati con la fattorizzazione QR di X, con le riflessioni di Householder (Golub, 1965), il cui errore dipende dal condizionamento di X, non del suo quadrato. Oppure usare i polinomi ortogonali della 2.2 (Forsythe, 1957), per i quali la matrice è diagonale. Poi controllare il risultato senza arrotondamenti: i dati sono numeri decimali, quindi frazioni di interi, e le equazioni normali si possono risolvere esattamente con interi di qualunque lunghezza.`,
    ],
    formulas: "κ(X'X) = κ(X)²,   errore relativo fino a circa κ · u,   u = 2^-53 ≈ 1,1 × 10^-16\nX = QR (Householder):  min |y - Xβ|² = min |Q'y - Rβ|²  =>  Rβ = (Q'y)_(1..3)\nesatto:  β = adj(M) v / det M,   M = X'X,  v = X'y  (interi, dopo la scala)",
    tableTitle: `Anscombe II con uno spostamento sommato a x: le cifre corrette di R² della parabola, con tre metodi`,
    cols: { offset: 'Spostamento', kappaRaw: "κ(X'X)", normal: 'Equazioni normali', rawQr: 'QR', centred: 'QR, x centrata' },
    tableNote: (exact, kappa) => `Le cifre corrette sono -log10 dell'errore relativo rispetto al valore esatto, R² = ${exact.replace('.', ',')}..., uguale per ogni spostamento; 16 vuol dire il double più vicino. Le prime due colonne usano x così com'è; con x centrata e scalata κ(X'X) vale ${IT.num(kappa, 2)} per ogni spostamento.`,
    singularValue: 'singolare',
    after: (rows, r2, maxUlps) => `Con x così com'è, le equazioni normali perdono la curvatura: con uno spostamento di ${IT.power(rows[2].offset)} R² è già ${IT.exact(rows[2].normal)} invece di ${IT.num(rows[2].exact, 12)}, con ${IT.power(rows[3].offset)} scende a ${IT.num(rows[3].normal, 6)}, l'r² della retta (${IT.num(r2, 6)}): la curvatura si è persa negli arrotondamenti. QR su x grezza resiste più a lungo, ma con ${IT.power(rows[4].offset)} la colonna x² si perde nell'arrotondamento di x e il problema sembra singolare. QR su x centrata e scalata ${maxUlps === 0 ? 'dà il double più vicino al valore esatto' : `resta entro ${IT.int(maxUlps)} unità dell'ultima cifra dal valore esatto`} per ogni spostamento: il condizionamento del problema centrato non dipende affatto dallo spostamento.`,
    exactTitle: 'Il dataset scelto, in aritmetica esatta',
    exact: (e, q, ulps) => (e.ok ? `R² = ${e.R2text.replace('.', ',')}... e r² = ${e.r2text.replace('.', ',')}... (frazioni di ${e.digits.num} cifre su ${e.digits.den}); corr(y, ŷ)² = R² esattamente: ${e.fitEqual ? 'sì' : 'no'}; R² = r² + (1 - r²)ρ² esattamente: ${e.decompositionEqual ? 'sì' : 'no'}; l'R² della pagina (QR in virgola mobile) è ${ulps === 0 ? 'il double più vicino al valore esatto' : `a ${IT.int(ulps)} unità dell'ultima cifra da esso`}.` : e.reason === 'singular' ? `X'X è singolare (det = 0): x assume meno di tre valori distinti. r² = ${e.r2text.replace('.', ',')}... esattamente, e R² = r².` : 'Una delle colonne è costante: nessuna regressione.'),
    note: `I valori esatti vengono dalle cifre decimali dei dati come il programma li contiene (8,04 è 804/100, non il numero binario più vicino), quindi sono le risposte esatte per quei dati. I logaritmi di NSL-KDD li calcola il browser, e Math.log10 può arrotondare l'ultima cifra binaria in modo diverso da un motore all'altro: su quei dati le ultime cifre esatte possono cambiare fra un browser e l'altro, mentre le verifiche, che confrontano ogni risultato con quello esatto sugli stessi dati, no.`,
  },
  checks: {
    intro: `Ogni numero della pagina è controllato contro un riferimento indipendente: il laboratorio contro una lettura in Python dei file conn.log originali; il generatore, le traiettorie, le ripetizioni, i flussi della 1.6 e la parabola simulata contro un porting indipendente in Python degli stessi algoritmi; le leggi contro SciPy 1.17.1 e mpmath (la legge esatta di Kolmogorov anche contro la matrice di Durbin ricalcolata a 40 cifre, dove SciPy usa un'approssimazione sopra le 140 osservazioni); i test contro kstest di SciPy e le formule riscritte in NumPy; le parabole contro le equazioni normali risolte sulle frazioni esatte di Python e contro polyfit di NumPy; le equazioni normali della 2.7 contro le stesse operazioni in Python e i numeri di condizionamento contro numpy.linalg.cond.`,
    summary: (ok, total) => `${ok} verifiche superate su ${total}`,
    details: (n) => `Le ${n} verifiche, una per una`,
    cols: { check: 'Verifica', expected: 'Atteso', actual: 'Ottenuto', result: 'Esito' },
    groups: { data: 'I dati', process: 'Il processo e le sue simulazioni', laws: 'Le leggi', tests: 'I test', regression: 'La parabola', exact: 'Aritmetica esatta', numerics: 'I metodi di calcolo', generator: 'Il generatore' },
    ok: 'superata',
    failed: 'fallita',
  },
  tests: {
    intro: `Ogni test della pagina in una tabella, al livello 5%. L'ultima colonna dice che cosa aspettarsi: "accettare" quando l'ipotesi è vera per costruzione (un rifiuto è allora un errore di prima specie, che capita 1 volta su 20), "rifiutare" quando è falsa per costruzione, "dipende" per i dati veri o le scelte di chi legge.`,
    cols: { subject: 'Che cosa', hypothesis: 'Ipotesi nulla', statistic: 'Statistica', p: 'p-value', verdict: 'Al 5%', expected: 'Atteso' },
    verdicts: { reject: 'rifiutata', accept: 'non rifiutata' },
    expected: { accept: 'accettare', reject: 'rifiutare', depends: 'dipende' },
    rows: {
      gapsKs: { subject: 'Interarrivi della traiettoria (1.3)', hypothesis: 'X_i ~ Exp(λ)' },
      gapsLb: { subject: 'Interarrivi della traiettoria (1.3)', hypothesis: 'nessuna autocorrelazione fino al ritardo 10' },
      uniform: { subject: 'Arrivi della traiettoria dato N(T) (1.5)', hypothesis: 'T_i/T uniforme su (0, 1)' },
      order: (k) => ({ subject: `T_${k} nelle ripetizioni (1.4)`, hypothesis: `T_${k} ~ Gamma(${k}, λ)` }),
      bonferroni: (n) => ({ subject: `Tutti i ${n} ordini insieme (1.4)`, hypothesis: 'ogni T_k ~ Gamma(k, λ) (Bonferroni)' }),
      counts: { subject: 'N(T) nelle ripetizioni (1.5)', hypothesis: 'N(T) ~ Poisson(λT)' },
      dispersion: { subject: 'N(T) nelle ripetizioni (1.5)', hypothesis: 'varianza = media (indice di dispersione)' },
      merged: { subject: 'Somma di due flussi (1.6)', hypothesis: 'interarrivi ~ Exp(λ_1 + λ_2)' },
      share: { subject: 'Somma di due flussi (1.6)', hypothesis: 'ogni arrivo da un attacco con probabilità λ_2/(λ_1 + λ_2)' },
      first: { subject: 'Primi arrivi, ripetizioni (1.6)', hypothesis: 'P(il primo è un attacco) = λ_2/(λ_1 + λ_2)' },
      randomCorr: { subject: 'Diradamento casuale, ripetizioni (1.6)', hypothesis: 'conteggi tenuti e scartati incorrelati' },
      regularCorr: { subject: 'Uno ogni n, ripetizioni (1.6)', hypothesis: 'conteggi tenuti e scartati incorrelati' },
      randomThin: { subject: 'Diradamento casuale (1.6)', hypothesis: 'interarrivi tenuti ~ Exp(pλ)' },
      regularThin: { subject: 'Uno ogni n (1.6)', hypothesis: 'interarrivi tenuti ~ Exp(pλ)' },
      lab: (name) => ({ subject: `${name} (1.7)`, hypothesis: 'interarrivi esponenziali, intensità stimata (Lilliefors)' }),
      chosenF: (label) => ({ subject: `${label} (2.6)`, hypothesis: 'c = 0: la parabola non aggiunge nulla alla retta' }),
      F: (name) => ({ subject: `${name} (2.5)`, hypothesis: 'c = 0' }),
    },
    statistic: { D: 'D', Q: 'Q', X2: 'χ²', Dd: 'D', z: 'z', r: 'r', F: 'F', pmin: 'p min' },
    pending: 'Le righe del laboratorio arrivano quando sono simulati i p-value di Lilliefors.',
  },
  history: {
    intro: `I due esercizi incontrano due filoni di storia: la legge degli eventi rari, che è diventata il modello degli arrivi e del traffico delle reti, e i minimi quadrati, che da una retta sono diventati qualunque polinomio.`,
    items: [
      { year: '1805-1809', title: 'Legendre e Gauss: i minimi quadrati', text: 'Legendre pubblica il metodo dei minimi quadrati nel 1805 per adattare le orbite delle comete; Gauss lo giustifica nel 1809 con la legge normale degli errori. Le equazioni normali sono loro.' },
      { year: '1815', title: 'Gergonne: i polinomi e il loro disegno', text: `Gergonne studia i minimi quadrati con i polinomi e come scegliere i punti in cui misurare: il primo lavoro sul disegno degli esperimenti per la regressione polinomiale.` },
      { year: '1837', title: 'Poisson: la legge degli eventi rari', text: `Nelle sue "Recherches sur la probabilité des jugements" Poisson ottiene la legge che porta il suo nome come limite della binomiale con molte prove e probabilità piccola: il limite di "Prova: costruire il processo con lanci di moneta".` },
      { year: '1898', title: 'Bortkiewicz: i calci dei cavalli', text: `Bortkiewicz adatta con la legge di Poisson i morti per calcio di cavallo nei corpi dell'esercito prussiano in vent'anni: la "legge dei piccoli numeri", i primi dati che la seguono.` },
      { year: '1900', title: 'Pearson: il test χ²', text: `Karl Pearson introduce il test χ² di adattamento, usato qui sui conteggi N(T).` },
      { year: '1903-1909', title: 'Lundberg ed Erlang: il processo nel tempo', text: `Lundberg modella i sinistri di un assicuratore come un processo di Poisson nel tempo (1903); Erlang, ingegnere della Compagnia telefonica di Copenaghen, le chiamate che arrivano a una centrale (1909). La legge Gamma dei tempi di arrivo con forma intera porta il suo nome.` },
      { year: '1910', title: 'Rutherford e Geiger: le particelle α', text: 'I conteggi delle particelle α emesse dal polonio in intervalli di 7,5 secondi seguono la legge di Poisson: la fisica trova il processo in natura.' },
      { year: '1921-1930', title: 'Wright ed Ezekiel: R² e la sua correzione', text: 'Sewall Wright chiama il quadrato della correlazione "coefficiente di determinazione" (1921); Ezekiel (1930) introduce la correzione per i gradi di libertà che porta il suo nome.' },
      { year: '1925-1934', title: 'Fisher e Snedecor: la legge F', text: `L'analisi della varianza di Fisher confronta le riduzioni della somma dei quadrati; Snedecor tabula la legge e la chiama F in onore di Fisher (1934). Il test di c = 0 è uno dei suoi casi più semplici.` },
      { year: '1933', title: 'Kolmogorov e Smirnov', text: `Kolmogorov trova la legge limite della massima distanza fra la funzione di ripartizione empirica e quella vera; Smirnov (1939) la estende. Durbin (1973) dà la legge esatta per ogni n, calcolata qui come l'hanno scritta Marsaglia, Tsang e Wang (2003).` },
      { year: '1943-1955', title: 'Palm e Khintchine: la sovrapposizione', text: 'Palm (1943) e Khintchine (1955) dimostrano che la sovrapposizione di molti flussi indipendenti e radi tende a un processo di Poisson: perché il traffico unito della 1.7 vi si avvicina.' },
      { year: '1957-1965', title: 'Forsythe e Golub: calcolarlo bene', text: 'Forsythe adatta polinomi con polinomi ortogonali generati da una ricorrenza (1957); Golub risolve i minimi quadrati con la QR di Householder (1965). Le equazioni normali smettono di essere il modo di calcolare.' },
      { year: '1967-1969', title: 'Lilliefors: i parametri stimati', text: 'Lilliefors mostra che il test KS con parametri stimati dai dati richiede una legge propria, e la tabula per simulazione, per la legge normale (1967) e per l\'esponenziale (1969): i p-value della 1.7.' },
      { year: '1995', title: 'Paxson e Floyd: il fallimento del modello di Poisson', text: '"Wide area traffic: the failure of Poisson modeling": gli arrivi delle sessioni degli utenti sono vicini a Poisson, le connessioni e i pacchetti al loro interno arrivano a raffiche su molte scale di tempo. Da allora un test degli interarrivi è un test della natura del traffico.' },
    ],
    after: `In sicurezza il processo di Poisson è l'ipotesi nulla di ogni rilevatore di intensità: un allarme sul numero di login falliti, una soglia sulle connessioni al secondo, un test della regolarità di uno scanner. La parabola è il primo passo oltre la retta nel modellare una relazione fra due misure del traffico: ciò che aggiunge si può provare, e il suo R² va letto per quello che è.`,
  },
  conclusion: {
    paras: (f) => [
      `Esercizio 1. Il processo di Poisson è stato simulato in tre modi che seguono le sue tre definizioni, e i loro conteggi e interarrivi non si distinguono (il χ² dei loro conteggi dà p = ${listOf(f.methods.map((m) => IT.p(m.fit.p, m.fit.log10p)), 'e')}). Nella traiettoria della pagina i ${IT.int(f.path.n)} interarrivi hanno media ${IT.num(f.path.mean, 4)} contro 1/λ = ${IT.num(1 / f.lambda, 4)} e coefficiente di variazione ${IT.num(f.path.cv, 3)}; il test KS contro Exp(λ) dà p = ${IT.p(f.path.ks.p, f.path.ks.log10p)}. I tempi di arrivo di ${IT.int(f.R)} ripetizioni seguono Gamma(k, λ) per ogni k (p di Bonferroni = ${IT.p(f.bonferroni)}), i conteggi seguono Poisson(λT) con indice di dispersione ${IT.num(f.dispersion, 3)}. Ogni legge teorica è stata dimostrata: gli interarrivi dall'indipendenza degli incrementi, i tempi di arrivo in tre modi, i conteggi per dualità, gli arrivi uniformi dalla densità congiunta.`,
      `La sovrapposizione e il diradamento mantengono il processo di Poisson, purché il diradamento sia casuale: un pacchetto ogni ${IT.int(f.every)} dà interarrivi con coefficiente di variazione ${IT.num(f.cvRegular, 3)} e conteggi correlati ${IT.num(f.corrRegular, 3)}. Gli arrivi veri del laboratorio non sono di Poisson, per ragioni che si leggono nei dati: gli host benigni per le pause e i timeout (coefficiente di variazione fino a ${IT.num(f.lab.cvMax, 2)}), lo scanner per le raffiche con -T4 (${IT.num(f.lab.t4.cv, 2)}) e per il suo orologio con -T1 (${IT.num(f.lab.t1.cv, 2)}). Uniti, i venti host si avvicinano a Poisson finché sono tutti attivi (${IT.num(f.lab.active.cv, 3)}), come prevedono Palm e Khintchine, e se ne allontanano quando finiscono uno dopo l'altro. Un test degli interarrivi distingue uno scanner furtivo da traffico casuale della stessa intensità.`,
      `Esercizio 2. Su ${f.label}, la retta spiega r² = ${IT.num(f.r2, 4)} della varianza, la parabola R² = ${IT.num(f.R2, 4)}${f.pF !== null ? `, e il test F di c = 0 dà p = ${IT.p(f.pF, f.log10pF)}` : ''}. R² della parabola è il quadrato di una correlazione, ma fra y e i valori adattati, non fra y e x: non è mai più piccolo di r², non è simmetrico in X e Y, ed è uguale a r² esattamente quando i residui della retta sono incorrelati con x², per l'identità R² = r² + (1 - r²)ρ², verificata in aritmetica esatta su ogni dataset della pagina. Calcolato con le equazioni normali perde le sue cifre appena x si allontana da 0; QR su x centrata le conserva tutte.`,
      `Tutte le ${f.checks} verifiche concordano con SciPy, mpmath, NumPy, le frazioni esatte di Python e un porting indipendente del generatore.`,
    ],
  },
  legends: {
    path: 'N(t), il conteggio',
    arrivals: 'arrivi',
    mean: 'λt, la media',
    gapsBars: 'interarrivi (densità)',
    expDensity: 'densità di Exp(λ)',
    ecdf: 'funzione di ripartizione empirica',
    ks: 'distanza KS D',
    quantiles: 'interarrivi contro quantili',
    diagonal: 'diagonale y = x',
    memoryShift: (f, lambda, F) => (f === 0 ? 's = 0' : `s = ${F.plain(f)}/λ = ${F.sig(f / lambda, 3)} s`),
    memoryTheory: 'e^(-λt)',
    orderBars: (k) => `T_${k} (densità)`,
    gammaDensity: (k) => `densità di Gamma(${k}, λ)`,
    normalApprox: 'legge normale, stessa media e varianza',
    countBars: 'conteggi (quota)',
    poissonPmf: 'probabilità di Poisson',
    windowBars: 'finestre (quota)',
    gridBars: 'conteggi della griglia (quota)',
    binomialPmf: 'probabilità binomiali',
    tv: 'variazione totale del conteggio',
    barbourHall: 'limite di Barbour-Hall',
    gapDistance: 'distanza KS degli interarrivi',
    benign: 'traffico benigno',
    attack: 'attacco',
    merged: 'somma',
    randomThin: 'diradamento casuale',
    regularThin: 'uno ogni n',
    labBars: 'interarrivi veri (densità)',
    labExp: 'esponenziale, stessa media',
    labRate: 'arrivi al secondo',
    labMeanRate: 'intensità media',
    points: 'punti',
    line: 'retta dei minimi quadrati',
    parabola: 'parabola dei minimi quadrati',
    centre: 'centro (x̄, ȳ)',
    parabolaYx: 'parabola y su x',
    parabolaXy: 'parabola x su y',
    lineYx: 'retta y su x',
    lineXy: 'retta x su y',
    residualsLine: 'residui della retta',
    residualsParabola: 'residui della parabola',
    zero: 'zero',
    R2: 'R² della parabola',
    r2: 'r² della retta',
    adjR2: 'R² corretto',
    polynomial: 'polinomio dei minimi quadrati',
  },
  tips: {
    arrival: (i, t, gap) => `Arrivo ${IT.int(i)} a t = ${IT.num(t, 3)} s, ${IT.num(gap, 3)} s dopo il precedente`,
    bar: (from, to, count, share) => `Da ${IT.sig(from, 3)} a ${IT.sig(to, 3)}: ${IT.int(count)} valori (${IT.pct(share)})`,
    count: (k, count, total, expected) => `N = ${IT.int(k)}: ${IT.int(count)} volte su ${IT.int(total)} (${IT.pct(total ? count / total : 0)}); atteso ${IT.pct(expected)}`,
    ecdf: (x, Fn, F) => `x = ${IT.sig(x, 4)}: empirica ${IT.num(Fn, 4)}, teorica ${IT.num(F, 4)}, differenza ${IT.num(Fn - F, 4)}`,
    qq: (i, q, x) => `Valore ${IT.int(i)}: quantile teorico ${IT.sig(q, 4)}, interarrivo ${IT.sig(x, 4)}`,
    memoryPart: (f, v) => `${f === 0 ? 's = 0' : `s = ${IT.plain(f)}/λ`}: ${IT.num(v, 3)}`,
    memory: (t, parts, theory) => `t = ${IT.sig(t, 3)} s: ${parts.join('; ')}${theory !== null ? `; e^(-λt) = ${IT.num(theory, 3)}` : ''}`,
    distances: (p, n, tv, bound, gap) => `p = ${IT.plain(p)} (${IT.int(n)} passi)${tv !== null ? `: variazione totale ${IT.sig(tv, 3)}` : ''}${bound !== null ? `, limite ${IT.sig(bound, 3)}` : ''}${gap !== null ? `, interarrivi ${IT.sig(gap, 3)}` : ''}`,
    merged: (i, t, attack) => `Arrivo ${IT.int(i)} della somma a t = ${IT.num(t, 3)} s: ${attack ? 'un attacco' : 'benigno'}`,
    thin: (random, kept, rest, w) => `${random ? 'Diradamento casuale' : 'Uno ogni n'}: ${IT.int(kept)} tenuti e ${IT.int(rest)} scartati${w > 1 ? ` (${IT.int(w)} ripetizioni)` : ''}`,
    labRate: (from, to, count, rate, mean) => `Da ${IT.sig(from, 4)} a ${IT.sig(to, 4)} s: ${IT.int(count)} arrivi, ${IT.sig(rate, 3)} al secondo contro una media di ${IT.sig(mean, 3)}`,
    centre: (x, y) => `Centro (${IT.sig(x, 5)}; ${IT.sig(y, 5)})`,
    point: (names, x, y, w, line, parabola) => `${names.x} = ${IT.sig(x, 5)}, ${names.y} = ${IT.sig(y, 5)}${w > 1 ? ` (${IT.int(w)} punti)` : ''}${line !== null ? `; retta ${IT.sig(line, 4)}` : ''}${parabola !== null ? `, parabola ${IT.sig(parabola, 4)}` : ''}`,
    residual: (line, xName, x, e, w) => `${line ? 'Retta' : 'Parabola'}: ${xName} = ${IT.sig(x, 5)}, residuo ${IT.sig(e, 4)}${w > 1 ? ` (${IT.int(w)} punti)` : ''}`,
    equalityAt: (c, R2, r2) => `c = ${IT.num(c, 1)}${R2 !== null ? `: R² = ${IT.num(R2, 4)}` : ''}${r2 !== null ? `, r² = ${IT.num(r2, 4)}` : ''}`,
    degree: (d, r2, adj) => `Grado ${d}${r2 !== null ? `: R² = ${IT.num(r2, 5)}` : ''}${adj !== null && Number.isFinite(adj) ? `, corretto ${IT.num(adj, 5)}` : ''}`,
  },
  download: {
    title: 'Scarica il codice',
    text: `Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese, con gli arrivi del laboratorio e i dati di NSL-KDD, Anscombe e Galton dentro: dopo aver estratto l'archivio si apre con un doppio clic su index.html, anche offline. Con node homework9.js stampa nel terminale il processo (traiettoria, interarrivi, tempi di arrivo, conteggi, il laboratorio), la parabola (R², r², il test F, la verifica esatta) e le verifiche; --lambda, --T, --R, --k, --seed, --data, --file (un CSV qualsiasi), --x, --y, --class, --log, --n, --c, --sigma e --shift cambiano i parametri.`,
    contents: 'Contenuto: index.html, style.css, homework9.js (dati, calcoli, grafici e riga di comando), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework9',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'Il processo di Poisson, simulato in tre modi, con le leggi dei suoi interarrivi e dei suoi tempi di arrivo dimostrate e provate, e arrivi veri da un laboratorio; la regressione con una parabola, R² e quando è uguale a r².',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', ',', 'n/a', '×');
const verdictEn = (p) => (p < SIGNIFICANCE ? 'rejected' : 'not rejected');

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
    sources: { simulated: 'Simulated parabola', yours: 'Your points', nslkdd: 'NSL-KDD', anscombe: 'Anscombe', galton: 'Galton' },
    classes: { normal: 'normal', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    allClasses: 'all the connections',
    transforms: { none: 'values', log: 'log10(1 + v)' },
    parent: 'mid-parent (inches)',
    child: 'child (inches)',
    residual: 'residual',
    simulatedLabel: (n, c, sigma, shift) => `${EN.int(n)} points of y = 1 + x/2 + ${EN.num(c, 1)} x² + ${EN.num(sigma, 2)} Z, x uniform on [${EN.num(shift - 1, 2)}, ${EN.num(shift + 1, 2)}]`,
    yoursLabel: 'your points',
    anscombeLabel: (k) => `set ${k} of Anscombe`,
    galtonLabel: 'Galton\'s 928 parent-child pairs',
    nslLabel: (cls, log) => `NSL-KDD, ${cls}${log ? ', in logarithms' : ''}`,
    datasets: {
      chosen: 'The dataset chosen',
      anscombe1: 'Anscombe I',
      anscombe2: 'Anscombe II',
      anscombe3: 'Anscombe III',
      anscombe4: 'Anscombe IV',
      galton: 'Galton',
      nslBytes: 'NSL-KDD, log bytes sent and received',
      nslSame: 'NSL-KDD, same_srv_rate and diff_srv_rate',
      simulatedLine: 'Simulated, c = 0 (a line)',
      simulatedCurve: 'Simulated, c = 1, x symmetric',
    },
    methods: { gaps: 'Exponential gaps', uniforms: 'Count, then uniform times', grid: `Bernoulli grid, p = ${GRID_P}` },
    streams: { benign: 'The 20 benign hosts merged', 'benign-active': 'The 20 merged, while all are active', 'nmap-T4': 'nmap -T4: the scanner', 'nmap-T1': 'nmap -T1: the scanner', host: (h) => `Benign host ${h}` },
    streamsShort: { benign: 'merged', 'benign-active': 'merged, active', 'nmap-T4': 'nmap -T4', 'nmap-T1': 'nmap -T1' },
    time: 't (seconds)',
    count: 'N(t)',
    gap: 'gap (seconds)',
    expQuantile: 'quantile of Exp(λ)',
    expQuantileFitted: 'quantile of the fitted exponential',
    sample: 'gaps, sorted',
    ecdfY: 'distribution function',
    kept: 'arrivals kept',
    rest: 'arrivals left',
    index: 'gap number',
    tk: (k) => `T_${k} (seconds)`,
    share: 'T_i / T',
  },
  sections: {
    assignment: '0. The assignment',
    poisson: '1. Exercise 1: the Poisson process',
    definition: '1.1 The process and its three definitions',
    simulation: '1.2 Simulating it, in three ways',
    tryLive: 'Try it: the live process',
    interarrival: '1.3 The interarrival times: Exp(λ)',
    arrival: '1.4 The arrival times: Gamma(k, λ)',
    counts: '1.5 The counts, and the arrivals given their number',
    tryBuild: 'Try it: building the process from coin tosses',
    superposition: '1.6 Superposition and thinning',
    lab: '1.7 Real arrivals: the laboratory of the thesis',
    parabola: '2. Exercise 2: the parabola',
    dataset: '2.1 The dataset (X, Y)',
    tryParabola: 'Try it: the parabola to drag',
    problem: '2.2 The problem: the functional F(a, b, c)',
    two: '2.3 The two regression parabolas',
    determination: '2.4 R² for the parabola: what changes',
    equality: '2.5 When is R² equal to r²?',
    tryEquality: 'Try it: when R² = r²',
    inference: '2.6 The F test, adjusted R² and higher degrees',
    numerics: '2.7 Computing it: conditioning and exact arithmetic',
    checks: '3. Checks',
    tests: '4. Summary of the statistical tests',
    history: '5. Historical context',
    conclusion: '6. Conclusions',
  },
  assignment: {
    intro: [
      'The assignment has two exercises. The first asks to simulate a Poisson process with rate λ, to find the empirical distributions of the arrival times and of the interarrival times, to compare them with the theoretical ones, and to prove the theoretical results. The second asks to redo the regression exercise of Homework #8 with a parabola instead of a straight line, and to discuss the coefficient of determination R²: what changes from the linear case, and whether and when it coincides with the square of Pearson\'s correlation coefficient.',
      'Section 1 follows the first exercise. It defines the process in three equivalent ways (1.1) and simulates it in three ways that follow the three definitions (1.2). The interarrival times are compared with Exp(λ) and the result is proved (1.3), and the arrival times are compared with Gamma(k, λ) and proved three times (1.4). The counts N(T) and the arrivals given their number complete the picture (1.5). Two results that matter in security come next, superposition and thinning (1.6), and then a question the simulation cannot answer: are real arrivals Poisson? The connections of the laboratory of my thesis say no, and say why (1.7).',
      'Section 2 follows the second exercise on the same datasets as Homework #8. It poses and solves the least squares problem for the parabola (2.2), draws the two parabolas, y on x and x on y, as Homework #8 drew the two lines (2.3), and defines R² for the parabola and lists what changes (2.4). The question of the assignment is answered with a theorem and its proof (2.5): R² = r² exactly when the residuals of the line are uncorrelated with x², with the cases where it happens. The F test, adjusted R² and higher degrees follow (2.6), and then how to compute all this without losing digits, checked in exact arithmetic (2.7). The page ends with the checks, the summary of the tests, the historical context and the conclusions.',
      'All the numbers are computed in the browser from the generator with seed 2026, and the downloadable program prints the same ones. The charts zoom (Ctrl + wheel, or a dragged rectangle; double click for the whole view), and the entries of the legends are buttons that hide the parts of the drawing.',
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As the professor wrote it, in English.',
  },
  poisson: {
    intro: 'Events that happen one at a time, at random instants, with no memory of the past and at a constant average rate: the connection attempts reaching a server, the failed logins on an account, the alarms of an intrusion detection system on a quiet day. The Poisson process is the model of these arrivals, and the reference against which an anomaly is measured.',
  },
  definition: {
    paras: [
      'A counting process N(t), t ≥ 0, counts the arrivals in (0, t]: it starts from N(0) = 0, takes whole values and never decreases. The arrival times are T_1 < T_2 < ..., the instants of the jumps, and the interarrival times (the gaps) are X_1 = T_1, X_i = T_i - T_(i-1). The Poisson process of rate λ > 0 has three classical definitions, and they are equivalent:',
    ],
    formulas: 'A. Independent and stationary increments, and N(t) ~ Poisson(λt):\n     P(N(s + t) - N(s) = n) = e^(-λt) (λt)^n / n!,   n = 0, 1, 2, ...\nB. Independent and stationary increments, and in a short interval h:\n     P(N(h) = 1) = λh + o(h),   P(N(h) ≥ 2) = o(h)\nC. The gaps X_1, X_2, ... are independent, each Exp(λ):\n     P(X_i > t) = e^(-λt),   T_n = X_1 + ... + X_n,   N(t) = max { n : T_n ≤ t }',
    after: [
      'From A to B: P(N(h) = 1) = λh e^(-λh) = λh + o(h) and P(N(h) ≥ 2) = 1 - e^(-λh)(1 + λh) = o(h). From B to A: with P_n(t) = P(N(t) = n), independent increments give P_n(t + h) = P_n(t)(1 - λh) + P_(n-1)(t) λh + o(h), so P_n\'(t) = -λ P_n(t) + λ P_(n-1)(t), with P_0(0) = 1 and P_n(0) = 0 for n ≥ 1; the solution, by induction on n, is P_n(t) = e^(-λt)(λt)^n/n!. From A to C is the theorem of 1.3, from C to A the duality of 1.4: the three definitions describe the same process.',
      'Definition B is the one a security analyst recognises: in a short interval at most one event, with probability proportional to its length, independently of the past. Definition C is the one a computer can simulate. Definition A is the one a test can check, by counting.',
    ],
  },
  simulation: {
    intro: 'Choose the rate λ, the horizon T and the number R of repetitions. Every choice recomputes sections 1.2 to 1.5; "Another path" draws a new path with the same settings.',
    lambdaLabel: (v) => `Rate λ: ${EN.plain(v)} arrivals per second`,
    horizonLabel: (v) => `Horizon T: ${EN.int(v)} seconds`,
    repetitionsLabel: (v) => `Repetitions R: ${EN.int(v)}`,
    methodLabel: 'The path drawn by',
    newPath: 'Another path',
    algorithms: [
      'First way, from definition C: draw the gaps. If U is uniform on (0, 1), X = -ln(U)/λ is Exp(λ), because P(X > t) = P(U < e^(-λt)) = e^(-λt): the inverse of the distribution function turns a uniform into any continuous law. The arrivals are the running sums of the gaps, until they pass T.',
      'Second way, from 1.5: draw first how many arrivals there are, N(T) ~ Poisson(λT), by inversion (the smallest n whose distribution function reaches U, searched from the mode), then place them uniformly on (0, T] and sort them. It needs the theorem of 1.5: given N(T) = n, the arrival times are distributed as n sorted uniform times.',
      'Third way, from definition B: cut the time into steps of length dt = p/λ, and in every step toss a coin that gives an arrival with probability p. With p small the process is close to the Poisson one; "Try it: building the process" measures how close. The steps without an arrival need not be tossed one by one: their number before the next arrival is geometric, and one uniform gives it.',
    ],
    formulas: 'gaps:      X = -ln(U)/λ,   T_i = T_(i-1) + X_i\ncount:     N = min { n : P(Poisson(λT) ≤ n) ≥ U },   then T_(i) = T · U_(i), sorted\ngrid:      steps of dt = p/λ;  G = ceil(ln U / ln(1 - p)) steps to the next arrival',
    pathTitle: (lambda, T, method) => `A path of the process: λ = ${EN.plain(lambda)}, T = ${EN.int(T)} s, by ${method.toLowerCase()}`,
    pathNote: 'The player goes through the arrivals one at a time: each step of the staircase is an arrival, each run of the staircase a gap.',
    readout: (f, lambda, T) => `${EN.int(f.arrivals.length)} arrivals in ${EN.int(T)} seconds, against λT = ${EN.num(lambda * T, 0)} expected (standard deviation √(λT) = ${EN.num(Math.sqrt(lambda * T), 1)}); mean gap ${EN.num(f.analysis.mean, 4)} s against 1/λ = ${EN.num(1 / lambda, 4)} s.`,
    methodsTitle: (R) => `The three ways compared, ${EN.int(R)} repetitions each`,
    cols: { method: 'Way', mean: 'Mean N(T)', variance: 'Variance', ratio: 'Var/mean', fit: 'χ² p', dispersion: 'Dispersion p', ks: 'KS p' },
    short: { gaps: 'Gaps', uniforms: 'Count', grid: 'Grid' },
    tableNote: 'The columns: mean and variance of the R counts N(T); p of the χ² test of the counts against Poisson(λT) and of their index of dispersion; p of the KS test of the gaps of one path against Exp(λ). "Count" is the second way (first N(T), then uniform times), "Grid" the third.',
    methodsResult: (rows, lambda, T) => `The three ways give counts with mean and variance both close to λT = ${EN.num(lambda * T, 0)} (variance/mean ${listOf(rows.map((r) => EN.num(r.ratio, 3)), 'and')}), counts that the χ² test does not tell from Poisson(λT) (p = ${listOf(rows.map((r) => EN.p(r.fit.p, r.fit.log10p)), 'and')}) and gaps that the KS test does not tell from Exp(λ). The grid is an approximation, but with p = ${GRID_P} it is already invisible at these sample sizes: the next box shows where it becomes visible.`,
    running: (done, total) => `Repetitions: ${EN.int(done)} of ${EN.int(total)}...`,
    tooFew: (n) => `This path has only ${EN.int(n)} arrivals: too few for the comparisons of 1.3. Draw another path or choose a larger λ or T.`,
  },
  tryLive: {
    intro: [
      'A Poisson process that runs while you watch: the clock advances (one simulated second per second, or faster) and every arrival is drawn as it happens. Below, the gaps collected so far against the density of Exp(λ), and the counts of the windows of one second already closed against Poisson(λ). At first the histograms are rough; after a minute or two they settle on the curves, which is the law of large numbers at work on the empirical distributions.',
    ],
    lambdaLabel: (v) => `Rate λ: ${EN.plain(v)} per second`,
    speedLabel: 'Speed of the clock',
    play: 'Start',
    pause: 'Pause',
    restart: 'Start again',
    pathTitle: (lambda) => `The process as it runs, λ = ${EN.plain(lambda)} per second`,
    gapsTitle: (lambda) => `The gaps so far against the density of Exp(${EN.plain(lambda)})`,
    countsTitle: (lambda) => `Arrivals per window of ${EN.int(LIVE_WINDOW)} s against Poisson(${EN.plain(lambda * LIVE_WINDOW)})`,
    stopped: (n) => `The process stopped after ${EN.int(n)} arrivals: "Start again" runs it again from zero.`,
    readout: (live, charts) => `Clock: ${EN.num(live.clock, 1)} s; ${EN.int(live.arrivals.length)} arrivals (λt = ${EN.num(live.lambda * live.clock, 1)}); ${charts.windows.length === 1 ? '1 window closed' : `${EN.int(charts.windows.length)} windows closed`}${charts.ks ? `; KS distance of the gaps from Exp(λ) ${EN.num(charts.ks.D, 3)}, p = ${EN.p(charts.ks.p, charts.ks.log10p)}` : ''}.`,
  },
  interarrival: {
    theorem: 'Theorem. In a Poisson process of rate λ (definition A) the gaps X_1, X_2, ... are independent and each has the exponential law of rate λ: P(X_i > t) = e^(-λt), density λ e^(-λt), mean 1/λ, variance 1/λ².',
    proof: [
      'Proof. The first gap is longer than t exactly when (0, t] has no arrival: P(X_1 > t) = P(N(t) = 0) = e^(-λt). For the second, condition on the first arrival: given X_1 = s, X_2 > t means no arrival in (s, s + t]. That increment is independent of what happened in (0, s] (independent increments) and has the law of N(t) (stationary increments), so P(X_2 > t | X_1 = s) = P(N(t) = 0) = e^(-λt), whatever s is. Hence X_2 is independent of X_1 and Exp(λ). The same argument, conditioning on T_(n-1) = s, gives every X_n. (The conditioning on a continuous X_1 = s is made rigorous by the strong Markov property of the process at the stopping times T_n.)',
      'The exponential law is the only continuous law without memory: P(X > s + t | X > s) = P(X > t) for all s, t ≥ 0. Indeed with g(t) = P(X > t) the condition is g(s + t) = g(s) g(t); g is monotone, so the only solutions are g(t) = e^(-λt) (Cauchy\'s functional equation). A process whose gaps had memory would not have independent increments: the lack of memory of the gaps is the independence of the increments, seen from the arrivals.',
    ],
    formulas: 'P(X_1 > t) = P(N(t) = 0) = e^(-λt)\nP(X_n > t | T_(n-1) = s) = P(N(s + t) - N(s) = 0) = e^(-λt)\nE[X] = 1/λ,   Var[X] = 1/λ²,   median = ln 2/λ,   P(X > s + t | X > s) = e^(-λt)',
    histTitle: (lambda) => `The gaps of the path against the density of Exp(${EN.plain(lambda)})`,
    ecdfTitle: (lambda) => `Empirical distribution function of the gaps against that of Exp(${EN.plain(lambda)}), with the KS distance`,
    qqTitle: (lambda) => `Quantile plot: the gaps, sorted, against the quantiles of Exp(${EN.plain(lambda)})`,
    memoryTitle: (lambda) => `The lack of memory: among the gaps longer than s, the share longer than s + t, against e^(-${EN.plain(lambda)} t)`,
    memoryText: 'If the gaps have no memory, the share of those longer than s + t among those longer than s does not depend on s: the curves for s = 0, half the mean gap, one and two mean gaps should lie on the same exponential. The larger s, the fewer gaps are left, and the noisier the curve.',
    tableTitle: 'The gaps of the path against Exp(λ)',
    cols: { quantity: 'Quantity', sample: 'In the path', theory: 'Exp(λ)' },
    rows: { n: 'Gaps', mean: 'Mean', sd: 'Standard deviation', cv: 'Coefficient of variation', median: 'Median', beyond: 'Share longer than the mean 1/λ' },
    tests: 'The two tests. Kolmogorov-Smirnov compares the empirical distribution function with that of Exp(λ): its statistic D is the largest vertical distance between the two, and its law under the hypothesis is known exactly for every n (Kolmogorov, 1933; the exact computation follows Durbin, 1973, as Marsaglia, Tsang and Wang wrote it in 2003). Ljung-Box checks the independence: it adds up the squared autocorrelations of the gaps up to lag 10, which under independence is about χ² with 10 degrees of freedom.',
    result: (f, lambda) => `In the path: mean gap ${EN.num(f.analysis.mean, 4)} s against 1/λ = ${EN.num(1 / lambda, 4)}; coefficient of variation ${EN.num(f.analysis.cv, 3)} against 1; KS distance D = ${EN.num(f.analysis.ks.D, 4)} with n = ${EN.int(f.analysis.n)}, p = ${EN.p(f.analysis.ks.p, f.analysis.ks.log10p)} (${verdictEn(f.analysis.ks.p)} at 5%); Ljung-Box Q = ${EN.num(f.analysis.lb.Q, 2)}, p = ${EN.p(f.analysis.lb.p, f.analysis.lb.log10p)} (${verdictEn(f.analysis.lb.p)}).`,
  },
  arrival: {
    theorem: 'Theorem. The k-th arrival time T_k = X_1 + ... + X_k has the Gamma law of shape k and rate λ (the Erlang law): density f(t) = λ^k t^(k-1) e^(-λt)/(k - 1)!, mean k/λ, variance k/λ².',
    proofs: [
      'First proof, by duality with the counts. The k-th arrival comes by t exactly when there are at least k arrivals in (0, t]: {T_k ≤ t} = {N(t) ≥ k}. So P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!. Differentiating, the sum telescopes: d/dt [e^(-λt)(λt)^j/j!] = λ e^(-λt)(λt)^(j-1)/(j-1)! - λ e^(-λt)(λt)^j/j!, and only the last term survives, f(t) = λ e^(-λt)(λt)^(k-1)/(k-1)!.',
      'Second proof, by convolution and induction. T_1 = X_1 is Exp(λ), Gamma(1, λ). If T_k is Gamma(k, λ), T_(k+1) = T_k + X_(k+1) with X_(k+1) independent, so its density is ∫_0^t λ^k s^(k-1) e^(-λs)/(k-1)! · λ e^(-λ(t-s)) ds = λ^(k+1) e^(-λt) t^k/k!.',
      'Third proof, by moment generating functions. E[e^(uX)] = λ/(λ - u) for u < λ; a sum of independent variables has the product, so E[e^(u T_k)] = (λ/(λ - u))^k, the generating function of Gamma(k, λ), which determines the law. Mean and variance add up: k/λ and k/λ². By the central limit theorem, for large k T_k is close to the normal law with the same mean and variance: the dashed curve of the chart.',
      'The joint law of the first n arrivals follows from the gaps by the change of variables t_i = x_1 + ... + x_i, whose Jacobian is 1: f(t_1, ..., t_n) = λ^n e^(-λ t_n) on 0 < t_1 < ... < t_n. It depends only on the last time: section 1.5 uses it.',
    ],
    formulas: '{T_k ≤ t} = {N(t) ≥ k}   =>   P(T_k ≤ t) = 1 - Σ_(j=0)^(k-1) e^(-λt) (λt)^j / j!\nf_(T_k)(t) = λ^k t^(k-1) e^(-λt) / (k - 1)!,   E[T_k] = k/λ,   Var[T_k] = k/λ²\nE[e^(u T_k)] = (λ / (λ - u))^k',
    orderLabel: 'Order k of the arrival',
    intro: (R) => `The empirical distribution of T_k needs many paths: the page repeats the process R = ${EN.int(R)} times (each one followed until it has passed T and has at least ${ORDERS[ORDERS.length - 1]} arrivals) and keeps the arrival times for k = ${listOf(ORDERS.map(String), 'and')}.`,
    histTitle: (k, lambda, R) => `T_${k} in ${EN.int(R)} repetitions against Gamma(${k}, ${EN.plain(lambda)}), and the normal law with the same mean and variance`,
    ecdfTitle: (k, lambda) => `Empirical distribution function of T_${k} against that of Gamma(${k}, ${EN.plain(lambda)})`,
    tableTitle: (R) => `Every order k: the moments of T_k in ${EN.int(R)} repetitions and the KS test against Gamma(k, λ)`,
    cols: { k: 'k', mean: 'Mean', theoryMean: 'k/λ', variance: 'Variance', theoryVariance: 'k/λ²', D: 'KS D', p: 'p' },
    result: (o, lambda) => `T_${o.k}: mean ${EN.num(o.mean, 4)} against k/λ = ${EN.num(o.theoryMean, 4)}, variance ${EN.num(o.variance, 4)} against k/λ² = ${EN.num(o.theoryVariance, 4)}; KS distance from Gamma(${o.k}, ${EN.plain(lambda)}) D = ${EN.num(o.ks.D, 4)}, p = ${EN.p(o.ks.p, o.ks.log10p)} (${verdictEn(o.ks.p)} at 5%).`,
    multiple: (orders) => {
      const rejected = orders.filter((o) => o.ks.p < SIGNIFICANCE);
      const smallest = Math.min(...orders.map((o) => o.ks.p));
      const bonferroni = Math.min(1, smallest * orders.length);
      const head = rejected.length
        ? `At 5% ${rejected.length === 1 ? `one of the ${orders.length} tests rejects (k = ${rejected[0].k})` : `${rejected.length} of the ${orders.length} tests reject (k = ${listOf(rejected.map((o) => String(o.k)), 'and')})`}, although every hypothesis is true by construction.`
        : `At 5% none of the ${orders.length} tests rejects.`;
      return `${head} With ${orders.length} tests at 5% about ${EN.num(0.05 * orders.length, 2)} false rejections are expected on average, and the chance of at least one is close to 1 - 0.95^${orders.length} = ${EN.pct(1 - 0.95 ** orders.length, 0)} (a little less here, because the tests share the same repetitions). The question for the whole family is answered by Bonferroni's correction: the smallest p-value times the number of tests, ${EN.p(smallest)} × ${orders.length} = ${EN.p(bonferroni)}, ${bonferroni < SIGNIFICANCE ? 'which still rejects' : 'which does not reject'}.`;
    },
  },
  counts: {
    theorem: 'Theorem. N(t) ~ Poisson(λt): mean and variance are both λt, and the variance/mean ratio, the index of dispersion, is 1.',
    proof: 'Proof from definition C, by the duality of 1.4: P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = [1 - Σ_(j<n) ...] - [1 - Σ_(j≤n) ...] = e^(-λt)(λt)^n/n!. So definition C gives definition A, and the three definitions close the circle.',
    uniformTheorem: 'Theorem. Given N(T) = n, the arrival times T_1 < ... < T_n are distributed as the order statistics of n independent uniform times on (0, T).',
    uniformProof: 'Proof. From the joint density of 1.4, the event {T_1 ∈ dt_1, ..., T_n ∈ dt_n, N(T) = n} has density λ^n e^(-λ t_n) · e^(-λ(T - t_n)) = λ^n e^(-λT) on 0 < t_1 < ... < t_n < T (the last factor: no arrival in (t_n, T]). Divided by P(N(T) = n) = e^(-λT)(λT)^n/n!, it gives n!/T^n on the ordered set: the density of n sorted uniforms. It is constant, so the process puts no arrival in a privileged place, and the second way of simulating of 1.2 is exact.',
    formulas: 'P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = e^(-λt) (λt)^n / n!\nf(t_1, ..., t_n | N(T) = n) = n! / T^n   on 0 < t_1 < ... < t_n < T',
    tests: 'The counts are tested in two ways. Pearson\'s χ² compares the frequencies of the values of N(T) with the Poisson probabilities, grouping the tails until every class expects at least 5. Fisher\'s index of dispersion, Σ (N_j - N̄)²/N̄, is about χ² with R - 1 degrees of freedom when the counts are Poisson, and is read on both sides: counts too regular are as suspicious as counts in bursts.',
    countsTitle: (lambda, T, R) => `N(${EN.int(T)}) in ${EN.int(R)} repetitions against Poisson(${EN.num(lambda * T, 0)})`,
    uniformTitle: (n, T) => `The ${EN.int(n)} arrivals of the path divided by T = ${EN.int(T)}, against the uniform law`,
    result: (r, lambda, T) => `N(T) in the repetitions: mean ${EN.num(r.dispersion.mean, 3)} and variance ${EN.num(r.dispersion.variance, 3)} against λT = ${EN.num(lambda * T, 0)}; index of dispersion ${EN.num(r.dispersion.ratio, 4)}, p = ${EN.p(r.dispersion.p, r.dispersion.log10p)}; χ² = ${EN.num(r.fit.X2, 2)} on ${r.fit.df} degrees of freedom, p = ${EN.p(r.fit.p, r.fit.log10p)} (${verdictEn(r.fit.p)} at 5%).`,
    uniformResult: (u) => `The arrivals of the path, divided by T, against the uniform law: KS distance D = ${EN.num(u.ks.D, 4)} with n = ${EN.int(u.n)}, p = ${EN.p(u.ks.p, u.ks.log10p)} (${verdictEn(u.ks.p)}).`,
  },
  tryBuild: {
    intro: [
      'Definition B in practice: steps of length dt = p/λ, in each an arrival with probability p, independently. The count in (0, T] is then binomial, Bin(n, p) with n = λT/p steps and mean np = λT, and the gap is dt times a geometric number of steps. As p shrinks the binomial becomes Poisson (Poisson\'s limit theorem, 1837) and the geometric gap becomes exponential: the process of coin tosses becomes the Poisson process.',
      'The slider changes p. The first chart shows the counts of many grids against the Poisson and the binomial probabilities, the second the gaps of one grid against Exp(λ) (zoom near 0 to see the steps), the third how far the grid is from the process for every p: the total variation distance between the two laws of the count, its bound by Barbour and Hall (1984), and the largest distance between the distribution functions of the gaps. Every distance falls in proportion to p.',
    ],
    pLabel: (p, dt) => `Probability of an arrival in a step p = ${EN.plain(p)} (step dt = ${EN.sig(dt, 3)} s)`,
    countsTitle: (n, p, R) => `The count of ${EN.int(R)} grids of ${EN.int(n)} steps with p = ${EN.plain(p)}, against Poisson and Bin(${EN.int(n)}, ${EN.plain(p)})`,
    gapsTitle: (dt) => `The gaps of one grid (multiples of dt = ${EN.sig(dt, 3)} s) against Exp(λ)`,
    distancesTitle: (lambdaT) => `How far the grid is from the process, for λT = ${EN.num(lambdaT, 0)}`,
    tableTitle: 'The distances, p by p',
    cols: { p: 'p', n: 'Steps n', tv: 'Total variation', bound: 'Barbour-Hall bound', gap: 'Gaps: KS distance' },
    formulas: 'count:  Bin(n, p) with n = λT/p   →   Poisson(λT)   as p → 0\nd_TV(Bin(n, p), Poisson(np)) ≤ p (1 - e^(-np))   (Barbour and Hall, 1984)\ngap:    dt · Geometric(p)  with  P(gap > x) = (1 - p)^floor(x/dt)   →   e^(-λx)',
    readout: (g, d) => `With p = ${EN.plain(g.p)}: ${EN.int(g.n)} steps; total variation between Bin(n, p) and Poisson(λT) ${EN.sig(g.tv, 3)} (bound ${EN.sig(g.barbourHall, 3)}); largest distance between the distribution functions of the gaps ${EN.sig(g.gap, 3)}. The ${EN.int(g.R)} counts have mean ${EN.num(d.mean, 2)} and variance ${EN.num(d.variance, 2)}, against np(1 - p) = ${EN.num(g.mu * (1 - g.p), 2)} for the binomial and λT = ${EN.num(g.mu, 0)} for Poisson: the binomial variance is smaller by the factor 1 - p, which tends to 1.`,
  },
  superposition: {
    intro: 'Two results make the Poisson process the model of network traffic for an intrusion detector. Superposition: the benign traffic and an attack, each Poisson and independent of the other, add up to a Poisson process. Thinning: the arrivals of a Poisson process, each kept with probability p independently, form a Poisson process of rate pλ, and the ones left are another Poisson process, independent of the first.',
    theorems: [
      'Superposition. If N_1 and N_2 are independent Poisson processes of rates λ_1 and λ_2, N_1 + N_2 is a Poisson process of rate λ_1 + λ_2, and each of its arrivals comes from the second with probability λ_2/(λ_1 + λ_2), independently of the others. Proof: increments stay independent and stationary, and a sum of independent Poisson counts is Poisson with the sum of the means (the generating function e^(λ_1 t(s - 1)) e^(λ_2 t(s - 1)) = e^((λ_1 + λ_2) t(s - 1))). The first arrival is the minimum of two independent exponentials: P(X_2 < X_1) = ∫ λ_2 e^(-λ_2 x) e^(-λ_1 x) dx = λ_2/(λ_1 + λ_2), the race of two exponentials.',
      'Thinning. If every arrival of a Poisson process of rate λ is kept with probability p, independently of everything else, the kept arrivals and the others are two independent Poisson processes of rates pλ and (1 - p)λ. Proof: given N(t) = n, the kept ones are Bin(n, p), so P(N_A = a, N_B = b) = e^(-λt)(λt)^(a+b)/(a+b)! · C(a+b, a) p^a (1 - p)^b = [e^(-pλt)(pλt)^a/a!] · [e^(-(1-p)λt)((1-p)λt)^b/b!]: the joint law factorises, so the two counts are independent and Poisson.',
      'The word "independently" is the whole theorem. A sampler that keeps one packet every n, as some flow exporters do, thins deterministically: its gaps are sums of n exponentials, Gamma(n, λ), with coefficient of variation 1/√n instead of 1, and its counts move together with the others. The chart of the counts shows it: the random thinning gives a cloud with no slope, the regular one a line.',
    ],
    formulas: 'N_1 + N_2 ~ PP(λ_1 + λ_2),   P(first arrival from N_2) = λ_2/(λ_1 + λ_2)\nthinning with p:  N_A ~ PP(pλ),  N_B ~ PP((1 - p)λ),  N_A independent of N_B\none every n:      gaps ~ Gamma(n, λ),   cv = 1/√n',
    benignLabel: (v) => `Benign traffic λ_1: ${EN.plain(v)} per second`,
    attackLabel: (v) => `Attack λ_2: ${EN.plain(v)} per second`,
    pLabel: (p) => `Thinning: kept with probability p = ${EN.plain(p)}, or one every ${EN.int(Math.round(1 / p))}`,
    newDraw: 'Other paths',
    superTitle: (a, b) => `The benign traffic (${EN.plain(a)}/s), the attack (${EN.plain(b)}/s) and their sum, as counts`,
    mergedTitle: (rate) => `The gaps of the sum against the density of Exp(${EN.plain(rate)})`,
    thinTitle: (p, R) => `${EN.int(R)} repetitions: arrivals kept against arrivals left, at random with p = ${EN.plain(p)} and one every ${EN.int(Math.round(1 / p))}`,
    tableTitle: 'The checks of the two theorems',
    cols: { check: 'What is checked', value: 'Measured', theory: 'Theory', p: 'p' },
    rows: {
      merged: 'Gaps of the sum against Exp(λ_1 + λ_2), KS distance',
      rejections: (R) => `KS tests of the sum that reject at 5%, in ${EN.int(R)} repetitions`,
      share: 'Share of attacks among the arrivals of the path',
      first: (R) => `First arrival is an attack, in ${EN.int(R)} repetitions`,
      counts: (R) => `Counts of the sum in ${EN.int(R)} repetitions, χ² against Poisson`,
      random: 'Random thinning: gaps against Exp(pλ), KS distance',
      regular: 'One every n: gaps against Exp(pλ), KS distance',
      cvRandom: 'Random thinning: coefficient of variation of the gaps',
      cvRegular: 'One every n: coefficient of variation of the gaps',
      corrRandom: 'Random thinning: correlation of kept and left counts',
      corrRegular: 'One every n: correlation of kept and left counts',
    },
    result: (s, r, t, c) => `The path of the sum has ${EN.int(s.times.length)} arrivals, ${EN.int(s.attack.length)} of them attacks (${EN.pct(s.share)} against ${EN.pct(s.expected)}). Its gaps against Exp(${EN.plain(s.rate)}): D = ${EN.num(s.ks.D, 4)}, p = ${EN.p(s.ks.p, s.ks.log10p)}${s.ks.p < SIGNIFICANCE ? `: this path is one of the ${EN.pct(SIGNIFICANCE, 0)} that reject a true hypothesis, as the ${EN.int(r.mergedRejections)} rejections in ${EN.int(r.R)} repetitions (${EN.pct(r.mergedRejections / r.R)}) show` : ''}. The first arrival is an attack in ${EN.pct(r.share)} of the repetitions, against λ_2/(λ_1 + λ_2) = ${EN.pct(r.expected)}. Random thinning with p = ${EN.plain(c.p)}: gaps with coefficient of variation ${EN.num(t.cvRandom, 3)}, KS p = ${EN.p(t.ksRandom.p, t.ksRandom.log10p)}, counts correlated ${EN.num(r.random.m.r, 3)}; one every ${EN.int(t.every)}: coefficient of variation ${EN.num(t.cvRegular, 3)} against 1/√${EN.int(t.every)} = ${EN.num(1 / Math.sqrt(t.every), 3)}, KS p = ${EN.p(t.ksRegular.p, t.ksRegular.log10p)}, counts correlated ${EN.num(r.regular.m.r, 3)}.`,
    security: 'For a detector this means two things. The rate of the alarms of a mixture is the sum of the rates, so an attack shows up as an increase of the rate before any single connection looks wrong; and a random sample of the traffic keeps the Poisson structure that the tests rely on, while a sample of one packet every n does not.',
  },
  lab: {
    intro: [
      'Simulated arrivals are Poisson by construction. Real ones? My thesis ran a small laboratory: twenty benign hosts that contact web servers, and a scanner running nmap with the timing templates -T4 (aggressive) and -T1 (sneaky), captured at the gateway and turned into connection logs by Zeek. Here the arrivals of those logs are put to the test of 1.3.',
      `How the traffic was made matters. Every benign host contacts 200 web servers one after the other: it opens a connection, waits for it to succeed or to fail (one destination in five does not exist, and the timeout is 1 second), then pauses for a uniform time between 10 and 50 milliseconds. nmap -T4 sends its probes in parallel bursts; -T1 waits ${T1_DELAY} seconds between one probe and the next. None of the three is a Poisson process, and the tests should see it.`,
    ],
    streamLabel: 'Stream',
    hostLabel: 'Host',
    palm: (f) => `The merged traffic of many hosts is a case of a classical result (Palm, 1943; Khintchine, 1955): the superposition of many independent sparse streams, whatever the law of their gaps, tends to a Poisson process. While all ${f.hosts} hosts are active, from ${EN.num(f.from, 2)} to ${EN.num(f.to, 2)} seconds, the merged gaps have coefficient of variation ${EN.num(f.active.cv, 3)}, close to the 1 of Poisson, against values between ${EN.num(f.cvMin, 2)} and ${EN.num(f.cvMax, 2)} for a single host. Over the whole capture it is ${EN.num(f.merged.cv, 2)}, because the hosts end one after another until ${EN.num(f.end, 2)} seconds and the rate falls with them: a process whose rate changes in time is not a Poisson process, even when each stretch of it is close to one. Even while all are active the rate is not quite constant: about ${EN.int(f.rateStart)} connections per second in the first two seconds, when the ${f.hosts} hosts start together, and ${EN.int(f.rateRest)} afterwards. With ${EN.int(f.active.n)} gaps, the tests see differences that small.`,
    estimated: `One caution. The rate of real data is not known: it is estimated as 1/mean, and the KS test with a parameter estimated from the same data is too lenient if read with Kolmogorov's law (its statistic comes out smaller). The right p-value is Lilliefors' (1969): the law of D with the rate estimated, which does not depend on the rate, obtained here by simulating ${EN.int(LILLIEFORS_B)} exponential samples of the same size. With ${EN.int(LILLIEFORS_B)} samples the smallest p-value it can give is ${EN.p(1 / (LILLIEFORS_B + 1))}.`,
    histTitle: (name) => `${name}: the gaps against the exponential with the same mean, up to the 99th percentile`,
    qqTitle: (name) => `${name}: quantile plot against the fitted exponential, up to the 99th percentile`,
    rateTitle: (name) => `${name}: arrivals per second in 40 windows, against the mean rate`,
    tableTitle: 'Every stream against the exponential model',
    cols: { stream: 'Stream', n: 'n', mean: 'Mean (s)', cv: 'CV', short: '< mean/10', D: 'D', p: 'p, λ known', lilliefors: 'p, Lilliefors', lb: 'p, Ljung-Box' },
    tableNote: (expected) => `n: the gaps; mean: the mean gap; CV: the coefficient of variation (1 for Poisson); < mean/10: the share of gaps shorter than a tenth of the mean (${EN.pct(expected)} for an exponential); D: the KS distance from the exponential with the same mean; p with λ known: the p-value of Kolmogorov's law, too lenient here; p of Lilliefors: the right one, with λ estimated; p of Ljung-Box: the autocorrelation up to lag 10.`,
    result: (row, l, name) => `${name}: ${EN.int(row.n)} gaps with mean ${EN.sig(row.mean, 4)} s; coefficient of variation ${EN.num(row.cv, 3)} against 1 for Poisson; gaps shorter than a tenth of the mean ${EN.pct(row.shortShare)} against ${EN.pct(row.shortExpected)}; KS distance from the fitted exponential ${EN.num(row.ks.D, 4)}${l ? `, Lilliefors p = ${EN.p(l.p)} (${l.above} of ${EN.int(l.B)} simulated samples went as far)` : ''}; Ljung-Box p = ${EN.p(row.lb.p, row.lb.log10p)}.`,
    reading: (f) => `Every stream rejects the exponential model, each for a reason that can be seen. The benign hosts have coefficients of variation between ${EN.num(f.cvMin, 2)} and ${EN.num(f.cvMax, 2)}. Most of their gaps are the pause of 10 to 50 milliseconds plus a short connection; between ${f.longMin} and ${f.longMax} per host last about a second (the contacts to a nonexistent address that waited for the timeout: the others fail at once, because the gateway answers that the address is unreachable); none is shorter than ${EN.num(1000 * f.minGap, 1)} milliseconds. So there are too few short gaps (below a tenth of the mean: between ${EN.pct(f.shortMin)} and ${EN.pct(f.shortMax)} of them, against ${EN.pct(f.shortExpected)} for an exponential) and too many long ones. The scanner is the opposite in its two modes. With -T4 it sends its probes in bursts: ${EN.pct(f.t4.shortShare)} of its gaps are below a tenth of the mean, and the coefficient of variation is ${EN.num(f.t4.cv, 2)}. With -T1 it follows a clock: of its ${f.t1n} gaps, ${f.t1multiples[0]} are ${T1_DELAY} seconds, ${f.t1multiples[1]} are ${2 * T1_DELAY} and ${f.t1multiples[2]} are ${3 * T1_DELAY}, to within 50 milliseconds, and ${f.t1near0} are shorter than a millisecond (probes sent together); its coefficient of variation is ${EN.num(f.t1.cv, 2)}, below the 1 of a Poisson process.`,
    security: `This is why a test of the gaps is a detector. A scanner that hides behind a low rate, as -T1 does, gives itself away by its clock: its gaps are multiples of its delay, and the test of the gaps rejects the exponential model with only a few dozen of them, although one connection every ${T1_DELAY} seconds is below any threshold on the rate. Traffic in bursts, the other way round, is what the classic study of Paxson and Floyd (1995) found in wide-area networks: the arrivals of user sessions are close to Poisson, the connections and the packets inside them are not.`,
    citation: `Data: ${LAB.thesis}. The thesis, its PDF and its zip are at ${LAB.url}; the logs are the Zeek files data/lab/benign/conn.log, data/lab/nmap-T4/conn.log and data/lab/nmap-T1/conn.log of the zip, read into the page with their SHA-256 fingerprints.`,
    thesisLink: 'The thesis (PDF, zip and code)',
    zipLink: 'The zip of the thesis',
    files: (f) => Object.values(f).map((v) => `${v.path}: ${EN.int(v.connections)} connections, SHA-256 ${v.sha256.slice(0, 16)}...`),
    pending: 'Lilliefors\' p-values are being simulated...',
  },
  parabola: {
    intro: 'The regression exercise of Homework #8 fitted a straight line y = a + b x to a dataset (X, Y) by least squares, and found that r² was both the share of variance explained by the line and the product of the two regression coefficients. Here the line becomes a parabola, y = a + b x + c x²: the same functional with one more coefficient, and a coefficient of determination R² that is no longer the square of a correlation between X and Y.',
  },
  dataset: {
    intro: (q) => `Choose the source of the data. The page opens on the bytes sent and received of the ${EN.int(DATA_SOURCE.records)} connections of NSL-KDD in logarithms, the default dataset of the regression exercise of Homework #8: there the line explained ${EN.pct(q.r2)} of the variance, here the parabola explains ${EN.pct(q.R2)}. Every choice recomputes section 2.`,
    sourceLabel: 'Source',
    nLabel: (v) => `Points: ${EN.int(v)}`,
    cLabel: (v) => `Curvature c: ${EN.num(v, 1)}`,
    sigmaLabel: (v) => `Noise σ: ${EN.num(v, 2)}`,
    shiftLabel: (v) => `x uniform on [${EN.num(v - 1, 2)}, ${EN.num(v + 1, 2)}]`,
    newSample: 'Another sample',
    xLabel: 'X',
    yLabel: 'Y',
    classLabel: 'Connections',
    transformLabel: 'Scale',
    setLabel: 'Set',
    yoursNote: 'The points are those of the box "Try it: the parabola to drag", below: change them there.',
    statsTitle: (label) => `The statistics of ${label}`,
    statsCols: { quantity: 'Quantity', x: 'X', y: 'Y' },
    statsRows: { n: 'Points n', mean: 'Mean', sd: 'Standard deviation (n - 1)', min: 'Minimum', max: 'Maximum', distinct: 'Distinct values' },
    together: (q) => (q.identifiable ? `Line: r = ${EN.num(q.m.r, 4)}, r² = ${EN.num(q.r2, 4)}. Parabola: R² = ${EN.num(q.R2, 4)}. The parabola explains ${EN.num(100 * q.gap, 2)} percentage points of variance more than the line.` : `Line: r = ${EN.num(q.m.r, 4)}, r² = ${EN.num(q.r2, 4)}. x takes only ${q.distinct} distinct values: the parabola is not unique, and R² = r².`),
    chartTitle: (names) => `${names.y} against ${names.x}: the points, the line and the parabola of least squares`,
    weightsNote: 'Equal points are drawn once, with a circle the larger the more times they appear.',
    constant: (name) => `${name} has a single value in these data: no regression exists. Choose another pair or another class.`,
    citation: `Data: ${DATA_SOURCE.dataset}, ${EN.int(DATA_SOURCE.records)} records. Licence: "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below." Paper: ${DATA_SOURCE.paper}.`,
    datasetLink: 'The page of the dataset (UNB)',
    paperLink: 'The paper (IEEE)',
    galtonSource: `Data: ${GALTON.source}. The heights of the women, mothers and daughters, are multiplied by 1.08, as Galton did; the open classes at the ends have the values of the data frame.`,
    anscombeSource: 'Data: F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician 27(1), 1973, 17-21.',
    simulatedNote: (n, c, sigma, shift) => `The simulated sample: ${EN.int(n)} points with x uniform on [${EN.num(shift - 1, 2)}, ${EN.num(shift + 1, 2)}] and y = 1 + x/2 + ${EN.num(c, 1)} x² + ${EN.num(sigma, 2)} Z, Z standard normal, seed ${DEFAULT_SEED}. With x symmetric around 0 the line cannot see c x² at all; moved to the right, x² grows almost linearly with x on the data, and the line catches most of the curvature.`,
  },
  tryParabola: {
    intro: (facts) => [
      `A click on an empty place of the chart adds a point, a point is dragged with the mouse or a finger, a double click removes it (at least ${LIMITS.points[0]} always stay, at most ${EDITOR_MAX}). The line and the parabola follow while you drag. The points start as set II of Anscombe, which lies on a parabola: R² = ${EN.num(facts.anscombe[1].R2, 6)} while r² = ${EN.num(facts.anscombe[1].r2, 4)}. Try to make R² = r²: drag the points until they lie on a line, or put them all on two vertical lines.`,
      'From the keyboard, with the chart selected: the arrows move the chosen point, Page Up and Page Down choose another, + adds one in the middle, Delete removes it.',
    ],
    canvasLabel: 'Your points, to drag: arrows to move the chosen point, Page Up and Page Down to choose another, + to add one, Delete to remove it',
    point: (i, x, y) => `Point ${i + 1}: (${EN.plain(x)}, ${EN.plain(y)})`,
    textLabel: 'Or type or paste the points, one per line: x and y separated by a comma, a semicolon, a tab or a space (with a decimal comma use the semicolon or the space)',
    headerLabel: 'The first line holds the names of the columns',
    reset: 'Back to Anscombe II',
    use: 'Use them as the dataset of the page',
    inUse: 'They are the dataset of the page',
    errors: {
      empty: 'There are no points.',
      line: (n, text) => `Line ${n} ("${text}") does not hold two numbers.`,
      tooMany: `At most ${EN.int(LIMITS.points[1])} points.`,
      tooFew: `At least ${LIMITS.points[0]} points are needed.`,
      constant: 'One of the two columns has a single value: no regression exists.',
      editor: (n) => `The chart drags at most ${EDITOR_MAX} points: these (${EN.int(n)}) stay only in the text and in the computations.`,
    },
    summary: (q) => (q.identifiable ? `n = ${EN.int(q.n)}; line y = ${EN.sig(q.line.coef[0])} ${EN.signed(q.line.coef[1])} x, r² = ${EN.num(q.r2, 6)}; parabola y = ${EN.sig(q.coef.a)} ${EN.signed(q.coef.b)} x ${EN.signed(q.coef.c)} x², R² = ${EN.num(q.R2, 6)}; R² - r² = ${EN.num(q.gap, 6)}${q.df > 0 ? `, F test of c = 0: p = ${EN.p(q.pF, q.log10pF)}` : ''}.` : `n = ${EN.int(q.n)}; line r² = ${EN.num(q.r2, 4)}; x takes ${q.distinct} distinct values, so the parabola is not unique and R² = r².`),
  },
  problem: {
    paras: [
      'The least squares problem for the parabola: find a, b, c that make the sum of the squared vertical distances from the points smallest,',
    ],
    formulas: 'F(a, b, c) = Σ (y_i - a - b x_i - c x_i²)²',
    derivatives: 'F is a polynomial of degree 2 in (a, b, c). Its partial derivatives vanish at the minimum, which gives three linear equations, the normal equations, written with the sums of the powers of x:',
    formulasNormal: '∂F/∂a = 0:   a n      + b Σx    + c Σx²  = Σy\n∂F/∂b = 0:   a Σx     + b Σx²   + c Σx³  = Σxy\n∂F/∂c = 0:   a Σx²    + b Σx³   + c Σx⁴  = Σx²y\nin matrix form:  X\'X β = X\'y,   X = [1, x, x²],   β = (a, b, c)',
    hessian: 'The Hessian of F is 2 X\'X. It is positive definite exactly when x takes at least three distinct values: for any v = (v_0, v_1, v_2) ≠ 0, v\'X\'X v = Σ (v_0 + v_1 x_i + v_2 x_i²)², a sum of squares that vanishes only if the polynomial v_0 + v_1 x + v_2 x² is zero at every x_i, impossible for a nonzero polynomial of degree at most 2 with three distinct roots. Then the minimum exists, is unique, and is the solution of the normal equations. With two distinct values (Anscombe IV) X\'X is singular and infinitely many parabolas fit equally well.',
    square: 'The second way, as Homework #8 completed the squares: since the residuals e = y - Xβ* are orthogonal to the columns of X (that is what the normal equations say), for any β',
    formulasSquare: 'F(β) = |y - Xβ* - X(β - β*)|² = |e|² + (β - β*)\' X\'X (β - β*) = F(β*) + (β - β*)\' X\'X (β - β*)',
    squareAfter: 'and the second term is positive unless β = β*: β* is the unique minimum and F(β*) = SSE is its value. The level sets of F are ellipsoids around β*, as the ellipses of Homework #8 were for (a, b).',
    orthogonal: 'In a better basis the three equations separate. Replace 1, x, x² with the orthogonal polynomials of the data, p_0 = 1, p_1 = x - x̄ and p_2 = x² minus its projection on p_0 and p_1, so that Σ p_j(x_i) p_k(x_i) = 0 for j ≠ k. Writing the parabola as γ_0 p_0 + γ_1 p_1 + γ_2 p_2 the functional becomes a sum of separate squares, each coefficient minimised on its own: this is the completing of the squares of Homework #8 for any degree.',
    formulasOrthogonal: 'F = SSE + Σ_k |p_k|² (γ_k - α_k)²,   α_k = Σ y_i p_k(x_i) / Σ p_k(x_i)²\nα_0 = ȳ,   α_1 = Sxy / Sxx  (the slope of the line),   α_2 = what the parabola adds',
    tableTitle: (names) => `The two fits of ${names.y} on ${names.x}: coefficients, standard errors and t tests`,
    cols: { model: 'Model', term: 'Term', estimate: 'Estimate', se: 'Standard error', t: 't', p: 'p' },
    models: { line: 'Line', parabola: 'Parabola' },
    terms: { a: 'a (intercept)', b: 'b (x)', c: 'c (x²)' },
    result: (q) => (q.identifiable ? `The parabola ${q.coef.c > 0 ? 'opens upwards' : 'opens downwards'}${q.vertex !== null ? `, with its vertex at x = ${EN.sig(q.vertex, 4)}` : ''}; c is ${EN.sig(q.coef.c, 4)} ± ${EN.sig(q.parabola.se[2], 3)}, t = ${EN.num(q.tc, 2)}. The orthogonal coefficients: α_1 = ${EN.sig(q.orthogonal.alpha[1], 5)} (the slope of the line, ${EN.sig(q.line.coef[1], 5)}) and α_2 = ${EN.sig(q.orthogonal.alpha[2], 5)}.` : `x takes ${q.distinct} distinct values: X'X is singular and the parabola is not unique.`),
  },
  two: {
    paras: [
      'Homework #8 drew two lines, Y on X and X on Y, and showed that r² = byx · bxy. With parabolas there are again two problems: y = a + b x + c x², which minimises the vertical distances, and x = a\' + b\' y + c\' y², which minimises the horizontal ones. They are different curves, and unlike the lines they are not even the same kind of curve on the plane: the first is a parabola with a vertical axis, the second one with a horizontal axis.',
    ],
    formulas: 'y on x:  min Σ (y_i - a - b x_i - c x_i²)²    R²_(y|x) = corr(y, ŷ)²\nx on y:  min Σ (x_i - a\' - b\' y_i - c\' y_i²)²    R²_(x|y) = corr(x, x̂)²\nlines:   r²_(y|x) = r²_(x|y) = r² = byx · bxy',
    after: 'What changes: for the lines the coefficient of determination is the same in both directions, r², because r is symmetric in X and Y. For the parabolas it is not: R²_(y|x) measures how well a function of x predicts y, R²_(x|y) how well a function of y predicts x, and a relation can be a good function in one direction and a poor one in the other (a U shape is a function of x but not of y). The identity of the geometric mean does not carry over: the product of the two linear coefficients is neither of the two R².',
    chartTitle: (names) => `The two parabolas: ${names.y} on ${names.x} and ${names.x} on ${names.y}, with the two lines`,
    tableTitle: 'The two directions',
    cols: { direction: 'Direction', line: 'r² of the line', parabola: 'R² of the parabola', coef: 'Parabola' },
    rows: { yx: 'Y on X', xy: 'X on Y' },
    result: (two) => (two.yx.identifiable && two.xy.identifiable ? `The two lines have the same r² = ${EN.num(two.yx.r2, 4)}; the two parabolas have R² = ${EN.num(two.yx.R2, 4)} (y on x) and ${EN.num(two.xy.R2, 4)} (x on y). The product of the linear coefficients of the two parabolas is ${EN.num(two.yx.coef.b * two.xy.coef.b, 4)}: not r², not R².` : 'In one of the two directions the variable takes fewer than three distinct values: that parabola is not unique.'),
  },
  determination: {
    paras: [
      'The definitions of Homework #8 carry over unchanged. With an intercept in the model, SST = SSR + SSE: the total variation of y splits into the part the fit explains and the residual part. Proof: y - ȳ = (ŷ - ȳ) + e, and Σ (ŷ_i - ȳ) e_i = 0, because e is orthogonal to every column of X (the normal equations), so to ŷ, and to the constant column, so Σ e_i = 0. Then R² = SSR/SST = 1 - SSE/SST, the share of the variance explained by the parabola.',
      'The same orthogonality gives a second reading: Σ (y_i - ȳ)(ŷ_i - ȳ) = Σ (ŷ_i - ȳ)² = SSR, so the squared correlation between y and the fitted values is SSR²/(SST · SSR) = R². R² is a squared correlation, but between y and ŷ, not between y and x: the multiple correlation of y with (x, x²). Geometrically it is the squared cosine of the angle between the centred y and its projection on the plane spanned by the centred x and x².',
    ],
    formulas: 'SST = Σ (y_i - ȳ)²,   SSR = Σ (ŷ_i - ȳ)²,   SSE = Σ (y_i - ŷ_i)²\nSST = SSR + SSE   (needs the intercept)\nR² = SSR/SST = 1 - SSE/SST = corr(y, ŷ)²',
    differencesTitle: 'What changes from the line',
    differences: [
      'It is not the square of corr(X, Y). For the line ŷ = a + b x is a linear function of x, so corr(y, ŷ)² = corr(y, x)² = r². For the parabola ŷ is not a linear function of x, and R² = corr(y, ŷ)² differs from r².',
      'It is never smaller. The line is the parabola with c = 0, so the parabola minimises F over a larger set: SSE of the parabola ≤ SSE of the line, R² ≥ r². A model with more coefficients always explains at least as much, even when the extra coefficient is noise: this is why 2.6 needs the F test and the adjusted R².',
      'It is not symmetric in X and Y: 2.3.',
      'It is unchanged by changes of units of either variable (x → αx + β, y → γy + δ, α, γ ≠ 0), as r²: the plane spanned by 1, x and x² does not change.',
      'It measures the fit of a family of curves, not the strength of a relation. Y = X² on -3, ..., 3 has r = 0 and R² = 1: a perfect relation that the line does not see at all.',
      'Without the intercept the decomposition fails, and the R² that some programs print (Σ ŷ²/Σ y², uncentred) is another number, not comparable with r².',
    ],
    chartTitle: (names) => `The residuals of the line and of the parabola against ${names.x}`,
    chartNote: 'If the residuals of the line follow a curve, the line has missed a curvature that the parabola takes away: the residuals of the parabola should look like noise around 0.',
    tableTitle: 'The decomposition of the variance, line and parabola',
    cols: { part: 'Part', line: 'Line', parabola: 'Parabola' },
    rows: { sst: 'SST, total', ssr: 'SSR, explained', sse: 'SSE, residual', R2: 'SSR/SST', oneMinus: '1 - SSE/SST', corr: 'corr(y, ŷ)²', adj: 'Adjusted R²' },
    result: (q, facts) => `${q.identifiable ? `Here r² = ${EN.num(q.r2, 6)} and R² = ${EN.num(q.R2, 6)}; corr(y, ŷ)² = ${EN.num(q.fitCorr2, 6)} for the parabola.` : 'Here the parabola is not unique, and R² = r².'} On Y = X², x = -3, ..., 3: r² = ${EN.num(facts.square.r2, 4)}, R² = ${EN.num(facts.square.R2, 4)}.`,
  },
  equality: {
    theorem: 'Theorem. When x takes at least three distinct values, R² of the parabola equals r² of the line exactly when the coefficient c of the parabola is 0, that is, when the residuals of the line are uncorrelated with x². In general',
    formulas: 'R² = r² + (1 - r²) ρ²,   ρ = corr(e, w) = the partial correlation of y and x² given x\n  e = the residuals of y on (1, x),   w = the residuals of x² on (1, x)\nR² = r²   <=>   ρ = 0   <=>   ĉ = 0   <=>   Σ e_i x_i² = 0',
    proof: [
      'Proof. The parabola projects y on the plane of 1, x and x², the line on the plane of 1 and x. Split the larger one into the smaller plus the direction w, the part of x² orthogonal to 1 and x (the orthogonal polynomial p_2 of 2.2). The projection on the larger is the projection on the smaller plus the projection on w, so SSE_parabola = SSE_line - (e · w)²/|w|², because e is what is left of y after the line, and its part along w is what the parabola removes in addition.',
      'Dividing by SST: R² - r² = (e · w)²/(|w|² SST) = (1 - r²) (e · w)²/(|e|² |w|²) = (1 - r²) ρ², since |e|² = SSE_line = (1 - r²) SST. So R² - r² ≥ 0, with equality exactly when e · w = 0. And ĉ is the coefficient of w in the projection, (e · w)/|w|², so ĉ = 0 is the same condition. Since e is orthogonal to 1 and x, e · w = e · x² = Σ e_i x_i².',
    ],
    casesTitle: 'When it happens',
    cases: [
      'The points lie on a line: e = 0, ρ = 0, R² = r² = 1.',
      'x takes only two distinct values (Anscombe IV): on the data x² is a linear function of x, w = 0, the parabola is the line and is not even unique.',
      'The residuals of the line happen to be orthogonal to x²: a coincidence of the sample, or a construction (the button of the next box takes the part of y along w away, and R² = r² comes out exact).',
      'Never by chance with real data: if the true relation is a line plus noise, ĉ is a continuous random variable, and it is 0 with probability 0. R² exceeds r² by a little, (1 - r²)/(n - 2) on average under the null hypothesis, and the F test of 2.6 tells whether the excess is more than that.',
      'With x symmetric around its mean, Σ (x_i - x̄)³ = 0: (x - x̄)² is already orthogonal to x - x̄, w is simply (x - x̄)² minus its mean, and the parabola written in powers of x - x̄ has exactly the slope of the line. Then R² = r² means Σ e_i (x_i - x̄)² = 0: the residuals of the line show no curvature at all. This is the case where the line is blindest to a curvature, because a symmetric U adds nothing to the slope.',
      'Another reading: R² is the largest squared correlation between y and any combination b x + c x², reached by the parabola; r² is the value for c = 0. They coincide when c = 0 is already the best.',
    ],
    tableTitle: 'The theorem on every dataset of the page',
    cols: { dataset: 'Dataset', n: 'n', r2: 'r²', R2: 'R²', gap: 'R² - r²', partial: 'ρ', p: 'F test p', exact: 'Exact' },
    tableNote: (label) => `ρ: the partial correlation of y and x² given x; F test p: of c = 0 (2.6); exact: the two identities corr(y, ŷ)² = R² and R² = r² + (1 - r²)ρ², checked in exact arithmetic. The dataset chosen is ${label}.`,
    singular: 'X\'X singular',
    result: (rows) => `On ${rows.length} datasets the identity R² = r² + (1 - r²)ρ² holds in exact arithmetic on ${rows.filter((r) => r.decomposition).length} (the others: ${rows.filter((r) => r.decomposition === null).length} with X'X singular, where R² = r² by the second case). The gap R² - r² ranges from ${EN.sig(Math.min(...rows.map((r) => r.gap ?? 0)), 2)} to ${EN.num(Math.max(...rows.map((r) => r.gap ?? 0)), 3)}.`,
  },
  tryEquality: {
    intro: [
      `A simulated parabola, y = 1 + x/2 + c x² + σ Z, to see the theorem at work. With the x symmetric around 0 and c = 0 the line is the right model and R² exceeds r² only by noise. Move c away from 0: R² grows, r² does not, because the line cannot see a symmetric curvature. Then move the x to the right: on [${SHIFTS[SHIFTS.length - 1] - 1}, ${SHIFTS[SHIFTS.length - 1] + 1}] x² is almost a linear function of x, so the line catches most of the curvature and r² comes back close to R².`,
      'The button takes away from y its part along w (the orthogonal polynomial p_2): what is left has ĉ = 0, and R² = r². The comparison is done also in exact arithmetic: the difference is as small as the rounding of the data allows, of the order of the last digit.',
    ],
    cLabel: (v) => `Curvature c: ${EN.num(v, 1)}`,
    sigmaLabel: (v) => `Noise σ: ${EN.num(v, 2)}`,
    shiftLabel: (v) => `x uniform on [${EN.num(v - 1, 2)}, ${EN.num(v + 1, 2)}]`,
    nLabel: (v) => `Points: ${EN.int(v)}`,
    flatOn: 'Give back the part along p_2',
    flatOff: 'Take away the part along p_2',
    scatterTitle: (flat) => (flat ? 'The sample without its part along p_2: line and parabola coincide' : 'The sample, with the line and the parabola of least squares'),
    curveTitle: 'R² and r² as the curvature c goes from -2 to 2, the other settings as chosen',
    readout: (q, e) => (q.identifiable ? `r² = ${EN.num(q.r2, 6)}, R² = ${EN.num(q.R2, 6)}, R² - r² = ${EN.sig(q.gap, 3)}; partial correlation ρ = ${EN.num(q.partial, 4)}; ĉ = ${EN.sig(q.coef.c, 4)}, F test of c = 0: p = ${EN.p(q.pF, q.log10pF)}.${e && e.ok ? ` Exact arithmetic: R² - r² = ${EN.sig(e.gapDouble, 3)}.` : ''}` : 'The parabola is not unique.'),
  },
  inference: {
    paras: [
      'Is the parabola better than the line, or does R² grow only because there is one more coefficient? The two models are nested (the line is the parabola with c = 0), and the question is the test of H0: c = 0 in y = a + b x + c x² + ε with ε normal, independent, of constant variance. The reduction of the residual sum of squares, divided by the residual variance of the larger model, has Fisher\'s F law with 1 and n - 3 degrees of freedom; with one coefficient it is the square of the t statistic of ĉ.',
      'The adjusted R² (Ezekiel, 1930) corrects R² for the degrees of freedom: it divides SSE and SST by n - p - 1 and n - 1 instead of n, so it grows only when the new coefficient reduces SSE by more than its share. Higher degrees continue the same story: R² never decreases with the degree, and with n distinct x a polynomial of degree n - 1 passes through every point, R² = 1 and nothing explained. The F test of each degree against the previous one, the adjusted R² and the criteria of Akaike and Schwarz are the brakes.',
    ],
    formulas: 'F = (SSE_line - SSE_parabola) / (SSE_parabola / (n - 3))  ~  F(1, n - 3)  under H0: c = 0\nF = t²,  t = ĉ / SE(ĉ)\nadjusted R² = 1 - (1 - R²) (n - 1)/(n - p - 1),   p = number of regressors (2 for the parabola)\nAIC = n ln(SSE/n) + 2(p + 1),   BIC = n ln(SSE/n) + (p + 1) ln n',
    degreesTitle: (names) => `R² and adjusted R² of the polynomials of ${names.y} on ${names.x}, by degree`,
    fitTitle: (d) => `The polynomials of least squares, from degree 1 to degree ${d}`,
    fitNote: 'The player goes through the degrees one at a time: the step is the degree.',
    tableTitle: 'Every degree',
    cols: { degree: 'Degree', r2: 'R²', adj: 'Adjusted R²', s: 'Residual standard deviation', F: 'F against degree - 1', p: 'p', aic: 'AIC', bic: 'BIC' },
    result: (q, rows) => {
      const best = rows.reduce((a, r) => (Number.isFinite(r.adjR2) && r.adjR2 > a.adjR2 ? r : a), rows[0]);
      const bic = rows.reduce((a, r) => (r.bic < a.bic ? r : a), rows[0]);
      return `${q.identifiable && q.df > 0 ? `For the parabola: F = ${EN.num(q.F, 3)} on 1 and ${EN.int(q.df)} degrees of freedom, p = ${EN.p(q.pF, q.log10pF)} (${q.pF < SIGNIFICANCE ? 'c = 0 rejected at 5%: the curvature is real' : 'c = 0 not rejected: the curvature is within the noise'}); adjusted R² ${EN.num(q.adjLine, 4)} for the line and ${EN.num(q.adjParabola, 4)} for the parabola. ` : ''}Over the degrees from 1 to ${rows[rows.length - 1].degree}, R² goes from ${EN.num(rows[0].r2, 4)} to ${EN.num(rows[rows.length - 1].r2, 4)}; the adjusted R² is largest at degree ${best.degree}, BIC is smallest at degree ${bic.degree}.`;
    },
  },
  numerics: {
    paras: [
      'On paper the normal equations are the solution. On a computer they are a trap: X\'X holds sums up to x⁴, and its condition number, the ratio of its largest to its smallest eigenvalue, is the square of that of X. The relative error of a solution computed in floating point can be as large as the condition number times the unit roundoff of doubles, about 1.1 × 10^-16: about log10 κ of the 16 digits can be lost. When the x lie far from 0 the columns 1, x and x² are almost parallel, the condition number explodes, and beyond 10^16 the bound promises no correct digit at all.',
      'The remedies are three, and the page uses them all. Centre and scale x before building the columns (u = (x - x̄)/s), which removes the near parallelism. Never form X\'X: solve the least squares problem with the QR factorisation of X, by Householder\'s reflections (Golub, 1965), whose error depends on the condition number of X, not of its square. Or use the orthogonal polynomials of 2.2 (Forsythe, 1957), for which the matrix is diagonal. Then check the result without rounding: the data are decimal numbers, so fractions of integers, and the normal equations can be solved exactly with integers of any length.',
    ],
    formulas: 'κ(X\'X) = κ(X)²,   relative error up to about κ · u,   u = 2^-53 ≈ 1.1 × 10^-16\nX = QR (Householder):  min |y - Xβ|² = min |Q\'y - Rβ|²  =>  Rβ = (Q\'y)_(1..3)\nexact:  β = adj(M) v / det M,   M = X\'X,  v = X\'y  (integers, after scaling)',
    tableTitle: 'Anscombe II with an offset added to x: the correct digits of R² of the parabola, by three methods',
    cols: { offset: 'Offset', kappaRaw: 'κ(X\'X)', normal: 'Normal equations', rawQr: 'QR', centred: 'QR, x centred' },
    tableNote: (exact, kappa) => `The correct digits are -log10 of the relative error from the exact value, R² = ${exact}..., the same for every offset; 16 means the nearest double. The first two columns use x as given; with x centred and scaled κ(X'X) is ${EN.num(kappa, 2)} at every offset.`,
    singularValue: 'singular',
    after: (rows, r2, maxUlps) => `With x as given, the normal equations lose the curvature: at an offset of ${EN.power(rows[2].offset)} R² is already ${EN.exact(rows[2].normal)} instead of ${EN.num(rows[2].exact, 12)}, at ${EN.power(rows[3].offset)} it falls to ${EN.num(rows[3].normal, 6)}, the r² of the line (${EN.num(r2, 6)}): the curvature has been lost in the rounding. QR on the raw x holds longer, but at ${EN.power(rows[4].offset)} the column x² is lost in the rounding of x and the problem looks singular. QR on the centred and scaled x ${maxUlps === 0 ? 'gives the double nearest to the exact value' : `stays within ${EN.int(maxUlps)} units in the last place of the exact value`} at every offset: the condition number of the centred problem does not depend on the offset at all.`,
    exactTitle: 'The dataset chosen, in exact arithmetic',
    exact: (e, q, ulps) => (e.ok ? `R² = ${e.R2text}... and r² = ${e.r2text}... (fractions of ${e.digits.num} digits over ${e.digits.den}); corr(y, ŷ)² = R² exactly: ${e.fitEqual ? 'yes' : 'no'}; R² = r² + (1 - r²)ρ² exactly: ${e.decompositionEqual ? 'yes' : 'no'}; the R² of the page (QR in floating point) is ${ulps === 0 ? 'the double nearest to the exact value' : `${EN.int(ulps)} units in the last place from it`}.` : e.reason === 'singular' ? `X'X is singular (det = 0): x takes fewer than three distinct values. r² = ${e.r2text}... exactly, and R² = r².` : 'One of the columns is constant: no regression.'),
    note: 'The exact values come from the decimal digits of the data as the program holds them (8.04 is 804/100, not the binary number nearest to it), so they are the exact answers for those data. The logarithms of NSL-KDD are computed by the browser, and Math.log10 may round the last binary digit differently from one engine to another: on those data the last exact digits can change from one browser to another, while the checks, which compare each result with the exact one on the same data, do not.',
  },
  checks: {
    intro: 'Every number of the page is checked against an independent reference: the laboratory against a Python reading of the original conn.log files; the generator, the paths, the repetitions, the streams of 1.6 and the simulated parabola against an independent port in Python of the same algorithms; the laws against SciPy 1.17.1 and mpmath (Kolmogorov\'s exact law also against Durbin\'s matrix computed again at 40 digits, where SciPy uses an approximation above 140 observations); the tests against SciPy\'s kstest and the formulas written again in NumPy; the parabolas against the normal equations solved on Python\'s exact fractions and NumPy\'s polyfit; the normal equations of 2.7 against the same operations in Python and the condition numbers against numpy.linalg.cond.',
    summary: (ok, total) => `${ok} of ${total} checks passed`,
    details: (n) => `The ${n} checks, one by one`,
    cols: { check: 'Check', expected: 'Expected', actual: 'Obtained', result: 'Result' },
    groups: { data: 'The data', process: 'The process and its simulations', laws: 'The laws', tests: 'The tests', regression: 'The parabola', exact: 'Exact arithmetic', numerics: 'The methods of computation', generator: 'The generator' },
    ok: 'passed',
    failed: 'failed',
  },
  tests: {
    intro: 'Every test of the page in one table, at the level 5%. The last column says what to expect: "accept" when the hypothesis is true by construction (a rejection is then an error of the first kind, which happens 1 time in 20), "reject" when it is false by construction, "depends" for real data or the reader\'s choices.',
    cols: { subject: 'What', hypothesis: 'Null hypothesis', statistic: 'Statistic', p: 'p-value', verdict: 'At 5%', expected: 'Expected' },
    verdicts: { reject: 'rejected', accept: 'not rejected' },
    expected: { accept: 'accept', reject: 'reject', depends: 'depends' },
    rows: {
      gapsKs: { subject: 'Gaps of the path (1.3)', hypothesis: 'X_i ~ Exp(λ)' },
      gapsLb: { subject: 'Gaps of the path (1.3)', hypothesis: 'no autocorrelation up to lag 10' },
      uniform: { subject: 'Arrivals of the path given N(T) (1.5)', hypothesis: 'T_i/T uniform on (0, 1)' },
      order: (k) => ({ subject: `T_${k} in the repetitions (1.4)`, hypothesis: `T_${k} ~ Gamma(${k}, λ)` }),
      bonferroni: (n) => ({ subject: `All ${n} orders together (1.4)`, hypothesis: 'every T_k ~ Gamma(k, λ) (Bonferroni)' }),
      counts: { subject: 'N(T) in the repetitions (1.5)', hypothesis: 'N(T) ~ Poisson(λT)' },
      dispersion: { subject: 'N(T) in the repetitions (1.5)', hypothesis: 'variance = mean (index of dispersion)' },
      merged: { subject: 'Sum of two streams (1.6)', hypothesis: 'gaps ~ Exp(λ_1 + λ_2)' },
      share: { subject: 'Sum of two streams (1.6)', hypothesis: 'each arrival an attack with probability λ_2/(λ_1 + λ_2)' },
      first: { subject: 'First arrivals, repetitions (1.6)', hypothesis: 'P(first is an attack) = λ_2/(λ_1 + λ_2)' },
      randomCorr: { subject: 'Random thinning, repetitions (1.6)', hypothesis: 'kept and left counts uncorrelated' },
      regularCorr: { subject: 'One every n, repetitions (1.6)', hypothesis: 'kept and left counts uncorrelated' },
      randomThin: { subject: 'Random thinning (1.6)', hypothesis: 'kept gaps ~ Exp(pλ)' },
      regularThin: { subject: 'One every n (1.6)', hypothesis: 'kept gaps ~ Exp(pλ)' },
      lab: (name) => ({ subject: `${name} (1.7)`, hypothesis: 'gaps exponential, rate estimated (Lilliefors)' }),
      chosenF: (label) => ({ subject: `${label} (2.6)`, hypothesis: 'c = 0: the parabola adds nothing to the line' }),
      F: (name) => ({ subject: `${name} (2.5)`, hypothesis: 'c = 0' }),
    },
    statistic: { D: 'D', Q: 'Q', X2: 'χ²', Dd: 'D', z: 'z', r: 'r', F: 'F', pmin: 'min p' },
    pending: 'The rows of the laboratory arrive when Lilliefors\' p-values are simulated.',
  },
  history: {
    intro: 'The two exercises meet two lines of history: the law of rare events, which became the model of arrivals and of the traffic of networks, and the least squares, which from a line became any polynomial.',
    items: [
      { year: '1805-1809', title: 'Legendre and Gauss: least squares', text: 'Legendre publishes the method of least squares in 1805 to fit the orbits of comets; Gauss justifies it in 1809 with the normal law of the errors. The normal equations are theirs.' },
      { year: '1815', title: 'Gergonne: polynomials and their design', text: 'Gergonne studies least squares with polynomials and how to choose the points where to measure: the first paper on the design of experiments for polynomial regression.' },
      { year: '1837', title: 'Poisson: the law of rare events', text: 'In his "Recherches sur la probabilité des jugements" Poisson obtains the law that bears his name as the limit of the binomial with many trials and a small probability: the limit of "Try it: building the process".' },
      { year: '1898', title: 'Bortkiewicz: the horse kicks', text: 'Bortkiewicz fits the deaths by horse kicks in the corps of the Prussian army over twenty years with the Poisson law: the "law of small numbers", the first data that follow it.' },
      { year: '1900', title: 'Pearson: the χ² test', text: 'Karl Pearson introduces the χ² test of goodness of fit, used here on the counts N(T).' },
      { year: '1903-1909', title: 'Lundberg and Erlang: the process in time', text: 'Lundberg models the claims of an insurer as a Poisson process in time (1903); Erlang, an engineer of the Copenhagen Telephone Company, the calls reaching an exchange (1909). The Gamma law of the arrival times with whole shape is named after him.' },
      { year: '1910', title: 'Rutherford and Geiger: the α particles', text: 'The counts of the α particles emitted by polonium in intervals of 7.5 seconds follow the Poisson law: physics finds the process in nature.' },
      { year: '1921-1930', title: 'Wright and Ezekiel: R² and its correction', text: 'Sewall Wright calls the square of the correlation the "coefficient of determination" (1921); Ezekiel (1930) introduces the adjustment for the degrees of freedom that bears his name.' },
      { year: '1925-1934', title: 'Fisher and Snedecor: the F law', text: 'Fisher\'s analysis of variance compares the reductions of the sum of squares; Snedecor tabulates the law and calls it F after Fisher (1934). The test of c = 0 is one of its simplest cases.' },
      { year: '1933', title: 'Kolmogorov and Smirnov', text: 'Kolmogorov finds the limit law of the largest distance between the empirical and the true distribution function; Smirnov (1939) extends it. Durbin (1973) gives the exact law for every n, computed here as Marsaglia, Tsang and Wang wrote it (2003).' },
      { year: '1943-1955', title: 'Palm and Khintchine: superposition', text: 'Palm (1943) and Khintchine (1955) prove that the superposition of many independent sparse streams tends to a Poisson process: why the merged traffic of 1.7 gets closer to it.' },
      { year: '1957-1965', title: 'Forsythe and Golub: computing it right', text: 'Forsythe fits polynomials with orthogonal polynomials generated by a recurrence (1957); Golub solves least squares with Householder\'s QR (1965). The normal equations stop being the way to compute.' },
      { year: '1967-1969', title: 'Lilliefors: estimated parameters', text: 'Lilliefors shows that the KS test with parameters estimated from the data needs its own law, and tabulates it by simulation, for the normal law (1967) and for the exponential (1969): the p-values of 1.7.' },
      { year: '1995', title: 'Paxson and Floyd: the failure of Poisson modelling', text: '"Wide area traffic: the failure of Poisson modeling": the arrivals of user sessions are close to Poisson, the connections and packets inside them come in bursts at many time scales. Since then a test of the gaps is a test of the nature of the traffic.' },
    ],
    after: 'In security the Poisson process is the null hypothesis of every detector of rates: an alarm on the number of failed logins, a threshold on the connections per second, a test of the regularity of a scanner. The parabola is the first step beyond the line in modelling a relation between two measures of the traffic: what it adds can be tested, and its R² read for what it is.',
  },
  conclusion: {
    paras: (f) => [
      `Exercise 1. The Poisson process was simulated in three ways that follow its three definitions, and their counts and gaps cannot be told apart (the χ² of their counts gives p = ${listOf(f.methods.map((m) => EN.p(m.fit.p, m.fit.log10p)), 'and')}). In the path of the page the ${EN.int(f.path.n)} gaps have mean ${EN.num(f.path.mean, 4)} against 1/λ = ${EN.num(1 / f.lambda, 4)} and coefficient of variation ${EN.num(f.path.cv, 3)}; the KS test against Exp(λ) gives p = ${EN.p(f.path.ks.p, f.path.ks.log10p)}. The arrival times of ${EN.int(f.R)} repetitions follow Gamma(k, λ) for every k (Bonferroni p = ${EN.p(f.bonferroni)}), the counts follow Poisson(λT) with index of dispersion ${EN.num(f.dispersion, 3)}. Each theoretical law was proved: the gaps from the independence of the increments, the arrival times in three ways, the counts by duality, the uniform arrivals from the joint density.`,
      `Superposition and thinning keep the process Poisson, provided that the thinning is random: one packet every ${EN.int(f.every)} gives gaps with coefficient of variation ${EN.num(f.cvRegular, 3)} and counts correlated ${EN.num(f.corrRegular, 3)}. The real arrivals of the laboratory are not Poisson, for reasons that can be read in the data: the benign hosts by their pauses and timeouts (coefficient of variation up to ${EN.num(f.lab.cvMax, 2)}), the scanner by its bursts with -T4 (${EN.num(f.lab.t4.cv, 2)}) and by its clock with -T1 (${EN.num(f.lab.t1.cv, 2)}). Merged, the twenty hosts come close to Poisson while all are active (${EN.num(f.lab.active.cv, 3)}), as Palm and Khintchine predict, and move away from it when they end one after another. A test of the gaps tells a stealthy scanner from random traffic of the same rate.`,
      `Exercise 2. On ${f.label}, the line explains r² = ${EN.num(f.r2, 4)} of the variance, the parabola R² = ${EN.num(f.R2, 4)}${f.pF !== null ? `, and the F test of c = 0 gives p = ${EN.p(f.pF, f.log10pF)}` : ''}. R² of the parabola is a squared correlation, but between y and the fitted values, not between y and x: it is never smaller than r², it is not symmetric in X and Y, and it equals r² exactly when the residuals of the line are uncorrelated with x², by the identity R² = r² + (1 - r²)ρ², checked in exact arithmetic on every dataset of the page. Computed through the normal equations it loses its digits as soon as x moves away from 0; QR on the centred x keeps all of them.`,
      `All ${f.checks} checks agree with SciPy, mpmath, NumPy, Python's exact fractions and an independent port of the generator.`,
    ],
  },
  legends: {
    path: 'N(t), the count',
    arrivals: 'arrivals',
    mean: 'λt, the mean',
    gapsBars: 'gaps (density)',
    expDensity: 'Exp(λ) density',
    ecdf: 'empirical distribution function',
    ks: 'KS distance D',
    quantiles: 'gaps against quantiles',
    diagonal: 'diagonal y = x',
    memoryShift: (f, lambda, F) => (f === 0 ? 's = 0' : `s = ${F.plain(f)}/λ = ${F.sig(f / lambda, 3)} s`),
    memoryTheory: 'e^(-λt)',
    orderBars: (k) => `T_${k} (density)`,
    gammaDensity: (k) => `Gamma(${k}, λ) density`,
    normalApprox: 'normal law, same mean and variance',
    countBars: 'counts (share)',
    poissonPmf: 'Poisson probabilities',
    windowBars: 'windows (share)',
    gridBars: 'counts of the grid (share)',
    binomialPmf: 'binomial probabilities',
    tv: 'total variation of the count',
    barbourHall: 'Barbour-Hall bound',
    gapDistance: 'KS distance of the gaps',
    benign: 'benign traffic',
    attack: 'attack',
    merged: 'sum',
    randomThin: 'random thinning',
    regularThin: 'one every n',
    labBars: 'real gaps (density)',
    labExp: 'exponential, same mean',
    labRate: 'arrivals per second',
    labMeanRate: 'mean rate',
    points: 'points',
    line: 'line of least squares',
    parabola: 'parabola of least squares',
    centre: 'centre (x̄, ȳ)',
    parabolaYx: 'parabola y on x',
    parabolaXy: 'parabola x on y',
    lineYx: 'line y on x',
    lineXy: 'line x on y',
    residualsLine: 'residuals of the line',
    residualsParabola: 'residuals of the parabola',
    zero: 'zero',
    R2: 'R² of the parabola',
    r2: 'r² of the line',
    adjR2: 'adjusted R²',
    polynomial: 'polynomial of least squares',
  },
  tips: {
    arrival: (i, t, gap) => `Arrival ${EN.int(i)} at t = ${EN.num(t, 3)} s, ${EN.num(gap, 3)} s after the one before`,
    bar: (from, to, count, share) => `From ${EN.sig(from, 3)} to ${EN.sig(to, 3)}: ${EN.int(count)} values (${EN.pct(share)})`,
    count: (k, count, total, expected) => `N = ${EN.int(k)}: ${EN.int(count)} times out of ${EN.int(total)} (${EN.pct(total ? count / total : 0)}); expected ${EN.pct(expected)}`,
    ecdf: (x, Fn, F) => `x = ${EN.sig(x, 4)}: empirical ${EN.num(Fn, 4)}, theoretical ${EN.num(F, 4)}, difference ${EN.num(Fn - F, 4)}`,
    qq: (i, q, x) => `Value ${EN.int(i)}: theoretical quantile ${EN.sig(q, 4)}, gap ${EN.sig(x, 4)}`,
    memoryPart: (f, v) => `${f === 0 ? 's = 0' : `s = ${EN.plain(f)}/λ`}: ${EN.num(v, 3)}`,
    memory: (t, parts, theory) => `t = ${EN.sig(t, 3)} s: ${parts.join('; ')}${theory !== null ? `; e^(-λt) = ${EN.num(theory, 3)}` : ''}`,
    distances: (p, n, tv, bound, gap) => `p = ${EN.plain(p)} (${EN.int(n)} steps)${tv !== null ? `: total variation ${EN.sig(tv, 3)}` : ''}${bound !== null ? `, bound ${EN.sig(bound, 3)}` : ''}${gap !== null ? `, gaps ${EN.sig(gap, 3)}` : ''}`,
    merged: (i, t, attack) => `Arrival ${EN.int(i)} of the sum at t = ${EN.num(t, 3)} s: ${attack ? 'an attack' : 'benign'}`,
    thin: (random, kept, rest, w) => `${random ? 'Random thinning' : 'One every n'}: ${EN.int(kept)} kept and ${EN.int(rest)} left${w > 1 ? ` (${EN.int(w)} repetitions)` : ''}`,
    labRate: (from, to, count, rate, mean) => `From ${EN.sig(from, 4)} to ${EN.sig(to, 4)} s: ${EN.int(count)} arrivals, ${EN.sig(rate, 3)} per second against a mean of ${EN.sig(mean, 3)}`,
    centre: (x, y) => `Centre (${EN.sig(x, 5)}, ${EN.sig(y, 5)})`,
    point: (names, x, y, w, line, parabola) => `${names.x} = ${EN.sig(x, 5)}, ${names.y} = ${EN.sig(y, 5)}${w > 1 ? ` (${EN.int(w)} points)` : ''}${line !== null ? `; line ${EN.sig(line, 4)}` : ''}${parabola !== null ? `, parabola ${EN.sig(parabola, 4)}` : ''}`,
    residual: (line, xName, x, e, w) => `${line ? 'Line' : 'Parabola'}: ${xName} = ${EN.sig(x, 5)}, residual ${EN.sig(e, 4)}${w > 1 ? ` (${EN.int(w)} points)` : ''}`,
    equalityAt: (c, R2, r2) => `c = ${EN.num(c, 1)}${R2 !== null ? `: R² = ${EN.num(R2, 4)}` : ''}${r2 !== null ? `, r² = ${EN.num(r2, 4)}` : ''}`,
    degree: (d, r2, adj) => `Degree ${d}${r2 !== null ? `: R² = ${EN.num(r2, 5)}` : ''}${adj !== null && Number.isFinite(adj) ? `, adjusted ${EN.num(adj, 5)}` : ''}`,
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English, with the arrivals of the laboratory and the data of NSL-KDD, Anscombe and Galton inside: after extracting the archive it opens with a double click on index.html, even offline. With node homework9.js it prints the process (path, gaps, arrival times, counts, the laboratory), the parabola (R², r², the F test, the exact check) and the checks in the terminal; --lambda, --T, --R, --k, --seed, --data, --file (any CSV), --x, --y, --class, --log, --n, --c, --sigma and --shift change the parameters.',
    contents: 'Contents: index.html, style.css, homework9.js (data, computations, charts and command line), app.js (interface and texts), README.txt.',
    zip: 'Download homework9',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'The Poisson process, simulated in three ways, with the laws of its gaps and of its arrival times proved and tested, and real arrivals from a laboratory; the regression with a parabola, R² and when it equals r².',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
  },
};

const HW9_TEXTS = { it, en };

return { originalAssignment, HW9_TEXTS };
})();

(function () {
'use strict';

// src/pages/statistics/hw9/standalone/app.js
// L'interfaccia del programma scaricabile, in JavaScript puro: niente React,
// niente dipendenze. Disegna le stesse sezioni della pagina del sito con gli
// stessi testi (texts.js), la stessa logica di presentazione (view.js) e gli
// stessi calcoli (homework9.js, con gli arrivi del laboratorio della tesina
// e i dati di NSL-KDD, Anscombe e Galton). La build
// (build/homework-standalone.js) lo unisce a view.js e texts.js in un unico
// app.js, uno script classico che si apre anche da file:// con un doppio
// clic su index.html.
//
// I calcoli lunghi (le ripetizioni, il confronto dei tre modi, i p-value di
// Lilliefors) avanzano a fette di pochi millisecondi; quelli lenti ma brevi
// (le verifiche, le tabelle su tutti i dataset) partono dopo il primo
// disegno. Il processo dal vivo avanza a ogni fotogramma.
//
// Ogni testo entra nella pagina con textContent, mai come HTML: nemmeno
// quello che si scrive nei campi puo' diventare markup.
const hw = Homework9;
const view = view$;
const { HW9_TEXTS, originalAssignment } = texts$;
const kit = kitDom$;

const HEADINGS = ['h2', 'h3', 'h4'];
const LANGUAGES = ['it', 'en'];
const THESIS = hw.LAB.url;
const THESIS_ZIP = hw.LAB.zip;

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
  // il processo delle sezioni da 1.2 a 1.5, e l'ordine k di 1.4
  process: { ...view.PROCESS_START },
  k: hw.ORDER_DEFAULT,
  // "Prova: il processo dal vivo"
  live: { ...view.LIVE_START, playing: false },
  // "Prova: costruire il processo con lanci di moneta"
  grid: view.GRID_START,
  // i flussi della 1.6 e il flusso del laboratorio della 1.7
  super: { ...view.SUPER_START },
  lab: view.LAB_START,
  // il dataset (X, Y) della sezione 2, e i punti di chi legge
  choice: { ...view.DATA_DEFAULT },
  yours: startPoints(),
  draft: null,
  // "Prova: quando R^2 = r^2"
  equality: { ...view.EQUALITY_START },
};
let text = HW9_TEXTS[state.lang];
const regions = {};

// i fatti fissi, calcolati una volta
let facts = null;
let labRows = null;
let labFacts = null;
// il processo scelto: la traiettoria e i risultati dei calcoli lunghi, con la chiave dei loro parametri
let path = null;
const runs = { reps: { key: null, value: null, progress: null }, methods: { key: null, value: null, progress: null }, lilliefors: { key: null, value: null, progress: null } };
// i flussi della 1.6
let streams = null;
// il dataset scelto e i suoi numeri: { key, points, q, names, label, two, degrees, exact }
let data = null;
// i calcoli lenti, fatti una volta dopo il primo disegno
let equalityRows = null;
let checkRows = null;
// il processo dal vivo: l'oggetto che scorre e il fotogramma in attesa
const live = { process: null, frame: 0, figures: null };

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
const caption = (label, live = 'polite') => h('div', { class: 'caption line', 'aria-live': live }, h('p', null, h('strong', { text: label })));
const strong = (t) => h('p', null, h('strong', { text: t }));
const theorem = (t) => h('p', null, h('strong', { text: t }));
const note = (t) => h('p', { class: 'note', text: t });
const pending = (t) => h('p', { class: 'note pending', role: 'status', text: t });
const list = (items) => h('ul', null, items.map((t) => h('li', { text: t })));
const tryBox = (id, label, ...children) => h('div', { class: 'try' }, title(id, 2, label), children);
const charts = (...figures) => h('div', { class: 'charts' }, figures);

// what the reader hid in the legends of the charts that are built again (another choice, a slider)
const kept = {};
const keep = (name) => {
  if (!kept[name]) kept[name] = new Set();
  return kept[name];
};

/**
 * A chart (chartkit/kitDom.js): drawn by homework9.js, with its legend
 * (`items`), its label under the pointer, the table tied to it (`link`),
 * zoom, and the player of an `animation`. `keep` is the set of hidden
 * items that outlives the chart.
 */
function figure(label, draw, chartData, { wide = false, tip = null, items = null, note: noteText = null, link = null, table: tableId = null, keep: hiddenItems = null, animation = null } = {}) {
  return kit.createFigure({ label, draw, data: chartData, palette: palette(), lib: hw, schedule: view.scheduleFrameJob, lang: state.lang, tip, items, note: noteText, link, table: tableId, keep: hiddenItems, wide, animation });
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

/** A table of text in a few columns: on phones each row becomes a card (no scrolling box). */
function discussion(className, headers, rows) {
  return h(
    'table',
    { class: `table discussion ${className}` },
    h('thead', null, h('tr', null, headers.map((x) => h('th', { scope: 'col', text: x })))),
    h('tbody', null, rows.map((row) => h('tr', { class: row.class || null }, row.cells.map((cell, i) => h(cell.head ? 'th' : 'td', { scope: cell.head ? 'row' : null, 'data-label': headers[i], class: cell.class || null }, cell.node || cell.text))))),
  );
}

/** A choice among a few values: the pressed button is the active one. */
function choices(label, options, value, onChange) {
  const buttons = options.map(([key, name]) => h('button', { type: 'button', class: 'btn alt', 'aria-pressed': String(key === value), text: name, onclick: () => pick(key) }));
  function pick(key) {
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

/** A choice from a long list (the streams of the laboratory, the variables of NSL-KDD). */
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
// I calcoli lunghi, a fette di pochi millisecondi
// ---------------------------------------------------------------------------

/**
 * Runs a generator of the library a little at a time and keeps its result
 * in runs[name] with the key of its parameters: a run with the same key is
 * not done twice (a change of language keeps the results), a new key stops
 * the old run.
 */
function runSteps(name, key, make, onChange) {
  const run = runs[name];
  if (run.key === key && (run.value || run.timer)) return;
  clearTimeout(run.timer);
  Object.assign(run, { key, value: null, progress: null, timer: 0 });
  let steps = null;
  const tick = () => {
    if (run.key !== key) return;
    if (!steps) steps = make();
    const end = performance.now() + 12;
    let step = steps.next();
    while (!step.done && performance.now() < end) step = steps.next();
    if (run.key !== key) return;
    if (step.done) {
      run.value = step.value;
      run.progress = null;
      run.timer = 0;
    } else {
      run.progress = step.value;
      run.timer = setTimeout(tick, 0);
    }
    onChange();
  };
  run.timer = setTimeout(tick, 0);
}

// ---------------------------------------------------------------------------
// 0. La consegna
// ---------------------------------------------------------------------------

function assignmentSection() {
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw9-assignment', 0, text.sections.assignment),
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
// 1.2 La simulazione
// ---------------------------------------------------------------------------

const processNow = () => view.processOf(state.process);
const processKey = () => {
  const { lambda, T, R } = processNow();
  return `${lambda}|${T}|${R}`;
};

/** The chosen process changed: a new path at once, the repetitions and the comparison a little at a time. */
function changeProcess() {
  const p = processNow();
  path = view.pathFacts({ lambda: p.lambda, T: p.T, draw: state.process.draw, method: state.process.method });
  updatePath();
  updateMethods();
  updateInterarrival();
  updateArrival();
  updateCounts();
  updateTryBuild();
  startProcessRuns();
  updateTests();
  updateConclusion();
}

function startProcessRuns() {
  const { lambda, T, R } = processNow();
  const key = processKey();
  runSteps('reps', key, () => hw.replicationSteps({ lambda, T, R }), () => {
    updateArrival();
    if (runs.reps.value) {
      updateCounts();
      updateTests();
      updateConclusion();
    }
  });
  runSteps('methods', key, () => view.methodRowSteps({ lambda, T, R }), () => {
    updateMethods();
    if (runs.methods.value) updateConclusion();
  });
}

const repsFacts = () => {
  if (!runs.reps.value || runs.reps.key !== processKey()) return null;
  const { lambda, T } = processNow();
  if (!runs.reps.facts || runs.reps.facts.key !== runs.reps.key) runs.reps.facts = { key: runs.reps.key, value: view.repsFacts(runs.reps.value, lambda, T) };
  return runs.reps.facts.value;
};

function simulationControls() {
  const S = text.simulation;
  const F = text.fmt;
  const c = state.process;
  const set = (patch) => {
    Object.assign(state.process, patch);
    changeProcess();
  };
  const lambda = slider('hw9-lambda', S.lambdaLabel(hw.RATES[c.lambda]), hw.RATES.length - 1, c.lambda, (v) => {
    lambda.label(S.lambdaLabel(hw.RATES[v]));
    set({ lambda: v });
  });
  const horizon = slider('hw9-horizon', S.horizonLabel(hw.HORIZONS[c.T]), hw.HORIZONS.length - 1, c.T, (v) => {
    horizon.label(S.horizonLabel(hw.HORIZONS[v]));
    set({ T: v });
  });
  const repsBox = h('div');
  const repsChoices = () => choices(S.repetitionsLabel(hw.REPETITIONS[c.R]), hw.REPETITIONS.map((v, i) => [i, F.int(v)]), c.R, (v) => {
    set({ R: v });
    repsBox.replaceChildren(repsChoices());
  });
  repsBox.append(repsChoices());
  return [
    lambda.el,
    horizon.el,
    repsBox,
    choices(S.methodLabel, hw.METHODS.map((m) => [m, text.names.methods[m]]), c.method, (method) => set({ method })),
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: S.newPath, onclick: () => set({ draw: state.process.draw + 1 }) })),
  ];
}

function updatePath() {
  const S = text.simulation;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T } = processNow();
  const names = { x: N.time, y: N.count };
  const chartData = view.pathData(path.arrivals, lambda, T, { decimal: F.decimal, names });
  fill(
    regions.path,
    charts(figure(S.pathTitle(lambda, T, N.methods[state.process.method]), hw.drawPlane, chartData, { wide: true, tip: view.tips.path(path.arrivals, text.tips), items: view.legends.path(text), keep: keep('path'), note: S.pathNote, animation: view.pathAnimation(path.arrivals, lambda, T, { decimal: F.decimal, names }) })),
    caption(path.analysis ? S.readout(path, lambda, T) : S.tooFew(path.arrivals.length)),
  );
}

function updateMethods() {
  const S = text.simulation;
  const F = text.fmt;
  const { lambda, T, R } = processNow();
  const run = runs.methods;
  const rows = run.key === processKey() ? run.value : null;
  if (!rows) {
    fill(regions.methods, subtitle(S.methodsTitle(R)), pending(run.progress ? S.running(run.progress.done, run.progress.total) : text.ui.computing));
    return;
  }
  fill(
    regions.methods,
    subtitle(S.methodsTitle(R)),
    table(
      'compact num wide-table',
      ['method', 'mean', 'variance', 'ratio', 'fit', 'dispersion', 'ks'].map((c) => S.cols[c]),
      rows.map((r) => ({ cells: [{ head: true, text: S.short[r.method] }, { text: F.num(r.mean, 3) }, { text: F.num(r.variance, 3) }, { text: F.num(r.ratio, 4) }, { text: F.p(r.fit.p, r.fit.log10p) }, { text: F.p(r.dispersion.p, r.dispersion.log10p) }, { text: r.ks ? F.p(r.ks.p, r.ks.log10p) : F.na }] })),
    ),
    note(S.tableNote),
    h('p', { text: S.methodsResult(rows, lambda, T) }),
  );
}

// ---------------------------------------------------------------------------
// Prova: il processo dal vivo
// ---------------------------------------------------------------------------

function liveCharts() {
  const snap = live.process.snapshot();
  return { snap, charts: view.liveCharts(snap, text.fmt.decimal, { x: text.names.time, y: text.names.count }) };
}

function drawLive() {
  const T = text.tryLive;
  const { snap, charts: c } = liveCharts();
  const lambda = snap.lambda;
  const f = live.figures;
  refreshFigure(f.path, T.pathTitle(lambda), c.path, view.tips.path(snap.arrivals, text.tips));
  refreshFigure(f.gaps, T.gapsTitle(lambda), c.gapsChart, view.tips.bar(c.gapsChart, text.tips));
  refreshFigure(f.counts, T.countsTitle(lambda), c.countsChart, view.tips.count(c.countsChart, (k) => hw.poissonPmf(k, c.mu), text.tips));
  f.readout.replaceChildren(h('p', null, h('strong', { text: T.readout(snap, c) })));
  f.stopped.hidden = !live.process.full;
  f.stopped.textContent = live.process.full ? T.stopped(snap.arrivals.length) : '';
  f.play.textContent = state.live.playing ? T.pause : T.play;
  f.play.setAttribute('aria-pressed', String(state.live.playing));
  f.play.disabled = live.process.full;
}

function stopLive() {
  cancelAnimationFrame(live.frame);
  live.frame = 0;
}

function playLive() {
  stopLive();
  let last = performance.now();
  let shown = 0;
  const tick = (now) => {
    // the time of a frame can come before the moment the loop started: never a step back
    live.process.advance((Math.max(0, Math.min(250, now - last)) / 1000) * view.LIVE_SPEEDS[state.live.speed]);
    last = now;
    if (now - shown > 100 || live.process.full) {
      shown = now;
      if (live.process.full) state.live.playing = false;
      drawLive();
    }
    if (live.process.full) {
      live.frame = 0;
      return;
    }
    live.frame = requestAnimationFrame(tick);
  };
  live.frame = requestAnimationFrame(tick);
}

function tryLiveBlock() {
  const T = text.tryLive;
  const F = text.fmt;
  const s = state.live;
  if (!live.process || live.process.lambda !== hw.RATES[s.lambda]) live.process = view.createLive(hw.RATES[s.lambda], s.draw);
  const { snap, charts: c } = liveCharts();
  const lambda = snap.lambda;
  const fresh = () => {
    live.process = view.createLive(hw.RATES[s.lambda], s.draw);
  };
  const lambdaSlider = slider('hw9-live-lambda', T.lambdaLabel(hw.RATES[s.lambda]), hw.RATES.length - 1, s.lambda, (v) => {
    s.lambda = v;
    lambdaSlider.label(T.lambdaLabel(hw.RATES[v]));
    fresh();
    drawLive();
  });
  const play = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(s.playing), text: s.playing ? T.pause : T.play, onclick: () => {
    s.playing = !s.playing;
    if (s.playing) playLive();
    else stopLive();
    drawLive();
  } });
  const restart = h('button', { type: 'button', class: 'btn alt', text: T.restart, onclick: () => {
    s.draw += 1;
    fresh();
    s.playing = true;
    playLive();
    drawLive();
  } });
  live.figures = {
    path: figure(T.pathTitle(lambda), hw.drawPlane, c.path, { wide: true, tip: view.tips.path(snap.arrivals, text.tips), items: view.legends.path(text), keep: keep('live-path') }),
    gaps: figure(T.gapsTitle(lambda), hw.drawHistogram, c.gapsChart, { tip: view.tips.bar(c.gapsChart, text.tips), items: view.legends.liveGaps(text), keep: keep('live-gaps') }),
    counts: figure(T.countsTitle(lambda), hw.drawHistogram, c.countsChart, { tip: view.tips.count(c.countsChart, (k) => hw.poissonPmf(k, c.mu), text.tips), items: view.legends.liveCounts(text), keep: keep('live-counts') }),
    readout: h('div', { class: 'caption line', 'aria-live': 'off' }, h('p', null, h('strong', { text: T.readout(snap, c) }))),
    stopped: h('p', { class: 'note', hidden: !live.process.full, text: live.process.full ? T.stopped(snap.arrivals.length) : '' }),
    play,
  };
  if (s.playing) playLive();
  return tryBox(
    'hw9-try-live',
    text.sections.tryLive,
    paras(T.intro),
    lambdaSlider.el,
    choices(T.speedLabel, view.LIVE_SPEEDS.map((v, i) => [i, `${F.int(v)}×`]), s.speed, (v) => {
      s.speed = v;
    }),
    h('p', { class: 'actions' }, play, restart),
    charts(live.figures.path),
    charts(live.figures.gaps, live.figures.counts),
    live.figures.readout,
    live.figures.stopped,
  );
}

// ---------------------------------------------------------------------------
// 1.3 I tempi di interarrivo
// ---------------------------------------------------------------------------

function updateInterarrival() {
  const I = text.interarrival;
  const F = text.fmt;
  const N = text.names;
  const { lambda } = processNow();
  const a = path.analysis;
  const head = [theorem(I.theorem), paras(I.proof), formulas(I.formulas)];
  if (!a) {
    fill(regions.interarrival, head, note(text.simulation.tooFew(path.arrivals.length)));
    return;
  }
  const cdf = (x) => hw.expCdf(x, lambda);
  const hist = view.gapHistogramData(path.gaps, lambda, F.decimal);
  const ecdf = view.ecdfData(path.gaps, cdf, { decimal: F.decimal, names: { x: N.gap, y: N.ecdfY } });
  const qq = view.qqData(path.gaps, (u) => hw.expQuantile(u, lambda), { decimal: F.decimal, names: { x: N.expQuantile, y: N.sample } });
  const theory = { n: F.na, mean: F.num(1 / lambda, 4), sd: F.num(1 / lambda, 4), cv: F.num(1, 3), median: F.num(Math.LN2 / lambda, 4), beyond: F.pct(Math.exp(-1)) };
  const sample = { n: F.int(a.n), mean: F.num(a.mean, 4), sd: F.num(a.sd, 4), cv: F.num(a.cv, 3), median: F.num(path.median, 4), beyond: F.pct(path.beyondMean) };
  fill(
    regions.interarrival,
    head,
    charts(
      figure(I.histTitle(lambda), hw.drawHistogram, hist, { tip: view.tips.bar(hist, text.tips), items: view.legends.gaps(text), keep: keep('gaps') }),
      figure(I.ecdfTitle(lambda), hw.drawPlane, ecdf.data, { tip: view.tips.ecdf(ecdf.sorted, cdf, text.tips), items: view.legends.ecdf(text, '1 - e^(-λx)'), keep: keep('gaps-ecdf') }),
      figure(I.qqTitle(lambda), hw.drawPlane, qq.data, { tip: view.tips.qq(qq, text.tips), items: view.legends.qq(text), keep: keep('gaps-qq') }),
      path.memory && figure(I.memoryTitle(lambda), hw.drawLineChart, view.memoryData(path.memory, F.decimal), { tip: view.tips.memory(path.memory, F, text.tips), items: view.legends.memory(text, lambda, F), keep: keep('memory') }),
    ),
    h('p', { text: I.memoryText }),
    subtitle(I.tableTitle),
    table('compact num', [I.cols.quantity, I.cols.sample, I.cols.theory], ['n', 'mean', 'sd', 'cv', 'median', 'beyond'].map((k) => ({ cells: [{ head: true, text: I.rows[k] }, { text: sample[k] }, { text: theory[k] }] }))),
    h('p', { text: I.tests }),
    caption(I.result(path, lambda)),
  );
}

// ---------------------------------------------------------------------------
// 1.4 I tempi di arrivo
// ---------------------------------------------------------------------------

function updateArrival() {
  const A = text.arrival;
  const F = text.fmt;
  const N = text.names;
  const { lambda, R } = processNow();
  const k = state.k;
  const reps = repsFacts();
  const head = [
    theorem(A.theorem),
    paras(A.proofs),
    formulas(A.formulas),
    h('p', { text: A.intro(R) }),
    choices(A.orderLabel, hw.ORDERS.map((v) => [v, `k = ${v}`]), k, (v) => {
      state.k = v;
      updateArrival();
      updateTests();
    }),
  ];
  if (!reps) {
    const run = runs.reps;
    fill(regions.arrival, head, pending(run.progress && run.key === processKey() ? text.simulation.running(run.progress.done, R) : text.ui.computing));
    return;
  }
  const index = hw.ORDERS.indexOf(k);
  const order = reps.orders[index];
  const times = reps.reps.times[index];
  const cdf = (t) => hw.gammaCdf(t, k, lambda);
  const hist = view.orderHistogramData(times, k, lambda, F.decimal);
  const ecdf = view.ecdfData(times, cdf, { decimal: F.decimal, names: { x: N.tk(k), y: N.ecdfY } });
  fill(
    regions.arrival,
    head,
    charts(
      figure(A.histTitle(k, lambda, R), hw.drawHistogram, hist, { tip: view.tips.bar(hist, text.tips), items: view.legends.order(text, k), keep: keep('order') }),
      figure(A.ecdfTitle(k, lambda), hw.drawPlane, ecdf.data, { tip: view.tips.ecdf(ecdf.sorted, cdf, text.tips), items: view.legends.ecdf(text, `P(Gamma(${k}, λ) ≤ t)`), keep: keep('order-ecdf') }),
    ),
    caption(A.result(order, lambda)),
    subtitle(A.tableTitle(R)),
    table(
      'compact num wide-table',
      ['k', 'mean', 'theoryMean', 'variance', 'theoryVariance', 'D', 'p'].map((c) => A.cols[c]),
      reps.orders.map((o) => ({ class: o.k === k ? 'is-marked' : null, cells: [{ head: true, text: String(o.k) }, { text: F.num(o.mean, 4) }, { text: F.num(o.theoryMean, 4) }, { text: F.num(o.variance, 4) }, { text: F.num(o.theoryVariance, 4) }, { text: F.num(o.ks.D, 4) }, { text: F.p(o.ks.p, o.ks.log10p) }] })),
    ),
    h('p', { text: A.multiple(reps.orders) }),
  );
}

// ---------------------------------------------------------------------------
// 1.5 I conteggi
// ---------------------------------------------------------------------------

function updateCounts() {
  const C = text.counts;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T, R } = processNow();
  const mu = lambda * T;
  const reps = repsFacts();
  const shares = Float64Array.from(path.arrivals, (t) => t / T);
  const uniformCdf = (u) => Math.min(1, Math.max(0, u));
  const uniform = shares.length >= 3 ? view.ecdfData(shares, uniformCdf, { x0: 0, x1: 1, decimal: F.decimal, names: { x: N.share, y: N.ecdfY } }) : null;
  const counts = reps ? view.countsData(reps.reps.counts, mu, F.decimal) : null;
  fill(
    regions.counts,
    theorem(C.theorem),
    h('p', { text: C.proof }),
    theorem(C.uniformTheorem),
    h('p', { text: C.uniformProof }),
    formulas(C.formulas),
    h('p', { text: C.tests }),
    charts(
      counts && figure(C.countsTitle(lambda, T, R), hw.drawHistogram, counts, { tip: view.tips.count(counts, (k) => hw.poissonPmf(k, mu), text.tips), items: view.legends.counts(text), keep: keep('counts') }),
      uniform && figure(C.uniformTitle(path.arrivals.length, T), hw.drawPlane, uniform.data, { tip: view.tips.ecdf(uniform.sorted, uniformCdf, text.tips), items: view.legends.ecdf(text, 'F(u) = u'), keep: keep('uniform') }),
    ),
    reps ? caption(C.result(reps, lambda, T)) : pending(text.ui.computing),
    path.uniform && h('p', { text: C.uniformResult(path.uniform) }),
  );
}

// ---------------------------------------------------------------------------
// Prova: costruire il processo con lanci di moneta
// ---------------------------------------------------------------------------

function updateTryBuild() {
  const B = text.tryBuild;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T } = processNow();
  const p = hw.GRID_PS[state.grid];
  const grid = hw.gridExperiment({ lambda, T, p });
  if (regions.gridLabel) regions.gridLabel.label(B.pLabel(p, grid.dt));
  const counts = view.gridCountsData(grid.counts, grid.n, p, F.decimal);
  const cdf = (x) => hw.expCdf(x, lambda);
  const gaps = grid.gaps.length >= 3 ? view.ecdfData(grid.gaps, cdf, { decimal: F.decimal, names: { x: N.gap, y: N.ecdfY } }) : null;
  const rows = view.distanceRows(lambda * T);
  fill(
    regions.tryBuild,
    charts(
      figure(B.countsTitle(grid.n, p, grid.R), hw.drawHistogram, counts, { tip: view.tips.count(counts, (k) => hw.poissonPmf(k, grid.mu), text.tips), items: view.legends.gridCounts(text), keep: keep('grid-counts') }),
      gaps && figure(B.gapsTitle(grid.dt), hw.drawPlane, gaps.data, { tip: view.tips.ecdf(gaps.sorted, cdf, text.tips), items: view.legends.ecdf(text, '1 - e^(-λx)'), keep: keep('grid-gaps') }),
    ),
    charts(figure(B.distancesTitle(lambda * T), hw.drawLineChart, view.distancesData(rows, F.decimal), { wide: true, tip: view.tips.distances(rows, text.tips), items: view.legends.distances(text), keep: keep('distances'), link: view.links.distances, table: view.LINKED_TABLES.distances })),
    caption(B.readout(grid, hw.dispersionTest(grid.counts))),
    h(
      'details',
      { class: 'details' },
      h('summary', { text: B.tableTitle }),
      table('compact num', ['p', 'n', 'tv', 'bound', 'gap'].map((c) => B.cols[c]), rows.map((r) => ({ class: r.p === p ? 'is-marked' : null, cells: [{ head: true, text: F.plain(r.p) }, { text: F.int(r.n) }, { text: F.sig(r.tv, 3) }, { text: F.sig(r.barbourHall, 3) }, { text: F.sig(r.gap, 3) }] })), view.LINKED_TABLES.distances),
    ),
  );
}

function tryBuildBlock() {
  const B = text.tryBuild;
  const { lambda } = processNow();
  const label = (i) => B.pLabel(hw.GRID_PS[i], hw.GRID_PS[i] / lambda);
  const pSlider = slider('hw9-grid-p', label(state.grid), hw.GRID_PS.length - 1, state.grid, (v) => {
    state.grid = v;
    pSlider.label(B.pLabel(hw.GRID_PS[v], hw.GRID_PS[v] / processNow().lambda));
    updateTryBuild();
  });
  regions.tryBuild = h('div');
  regions.gridLabel = pSlider;
  return tryBox('hw9-try-build', text.sections.tryBuild, paras(B.intro), formulas(B.formulas), pSlider.el, regions.tryBuild);
}

// ---------------------------------------------------------------------------
// 1.6 Sovrapposizione e diradamento
// ---------------------------------------------------------------------------

function computeStreams() {
  const c = view.superOf(state.super);
  streams = {
    key: `${c.benign}|${c.attack}|${c.p}|${c.draw}`,
    c,
    merged: hw.superposition({ benign: c.benign, attack: c.attack, T: c.T, draw: c.draw }),
    thin: hw.thinning({ lambda: c.benign, p: c.p, T: c.T, draw: c.draw }),
    repeats: null,
  };
}

function updateSuperposition() {
  const P = text.superposition;
  const F = text.fmt;
  const N = text.names;
  const { c, merged, thin, repeats } = streams;
  const sum = view.superData(merged, c.T, F.decimal, { x: N.time, y: N.count });
  const gaps = view.gapHistogramData(merged.gaps, merged.rate, F.decimal);
  const scatter = repeats ? view.thinScatterData(repeats, F.decimal, { x: N.kept, y: N.rest }) : null;
  const rowName = (k) => (typeof P.rows[k] === 'function' ? P.rows[k](repeats.R) : P.rows[k]);
  const every = thin.every;
  const rows = repeats
    ? [
        ['merged', F.num(merged.ks.D, 4), F.na, F.p(merged.ks.p, merged.ks.log10p)],
        ['rejections', F.pct(repeats.mergedRejections / repeats.R), F.pct(hw.SIGNIFICANCE, 0), F.na],
        ['share', F.pct(merged.share), F.pct(merged.expected), F.p(merged.p, merged.log10p)],
        ['first', F.pct(repeats.share), F.pct(repeats.expected), F.p(repeats.firstTest.p, repeats.firstTest.log10p)],
        ['counts', `χ² = ${F.num(repeats.mergedFit.X2, 2)}`, `${repeats.mergedFit.df}`, F.p(repeats.mergedFit.p, repeats.mergedFit.log10p)],
        ['random', F.num(thin.ksRandom.D, 4), F.na, F.p(thin.ksRandom.p, thin.ksRandom.log10p)],
        ['regular', F.num(thin.ksRegular.D, 4), F.na, F.p(thin.ksRegular.p, thin.ksRegular.log10p)],
        ['cvRandom', F.num(thin.cvRandom, 3), F.num(1, 3), F.na],
        ['cvRegular', F.num(thin.cvRegular, 3), `1/√${every} = ${F.num(1 / Math.sqrt(every), 3)}`, F.na],
        ['corrRandom', F.num(repeats.random.m.r, 3), F.num(0, 3), F.p(repeats.random.m.p, repeats.random.m.log10p)],
        ['corrRegular', F.num(repeats.regular.m.r, 3), F.num(0, 3), F.p(repeats.regular.m.p, repeats.regular.m.log10p)],
      ]
    : [];
  fill(
    regions.superposition,
    charts(figure(P.superTitle(c.benign, c.attack), hw.drawPlane, sum, { wide: true, tip: view.tips.super(merged, text.tips), items: view.legends.super(text), keep: keep('super') })),
    charts(
      figure(P.mergedTitle(merged.rate), hw.drawHistogram, gaps, { tip: view.tips.bar(gaps, text.tips), items: view.legends.gaps(text), keep: keep('merged') }),
      scatter && figure(P.thinTitle(c.p, repeats.R), hw.drawPlane, scatter.data, { tip: view.tips.thin(scatter, text.tips), items: view.legends.thin(text), keep: keep('thin') }),
    ),
    repeats
      ? [
        subtitle(P.tableTitle),
        discussion('', ['check', 'value', 'theory', 'p'].map((k) => P.cols[k]), rows.map(([k, value, theory, p]) => ({ cells: [{ head: true, text: rowName(k) }, { text: value }, { text: theory }, { text: p }] }))),
        caption(P.result(merged, repeats, thin, c)),
      ]
      : pending(text.ui.computing),
    h('p', { text: P.security }),
  );
}

/** The streams changed: the path and the thinning at once, the repetitions after the drawing. */
function changeStreams() {
  computeStreams();
  updateSuperposition();
  const mine = streams;
  setTimeout(() => {
    if (streams !== mine) return;
    const { c } = mine;
    mine.repeats = hw.streamRepeats({ benign: c.benign, attack: c.attack, p: c.p, T: c.T, R: c.R });
    updateSuperposition();
    updateTests();
    updateConclusion();
  }, 30);
}

function superpositionBlock() {
  const P = text.superposition;
  const F = text.fmt;
  const s = state.super;
  const c = view.superOf(s);
  const set = (patch) => {
    Object.assign(state.super, patch);
    changeStreams();
  };
  const benign = slider('hw9-super-benign', P.benignLabel(c.benign), hw.SUPER_RATES.length - 1, s.benign, (v) => {
    benign.label(P.benignLabel(hw.SUPER_RATES[v]));
    set({ benign: v });
  });
  const attack = slider('hw9-super-attack', P.attackLabel(c.attack), hw.SUPER_RATES.length - 1, s.attack, (v) => {
    attack.label(P.attackLabel(hw.SUPER_RATES[v]));
    set({ attack: v });
  });
  const pBox = h('div');
  const pChoices = () => choices(P.pLabel(hw.THIN_PS[s.p]), hw.THIN_PS.map((v, i) => [i, F.plain(v)]), s.p, (v) => {
    set({ p: v });
    pBox.replaceChildren(pChoices());
  });
  pBox.append(pChoices());
  regions.superposition = h('div');
  return [
    h('p', { text: P.intro }),
    paras(P.theorems),
    formulas(P.formulas),
    benign.el,
    attack.el,
    pBox,
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: P.newDraw, onclick: () => set({ draw: state.super.draw + 1 }) })),
    regions.superposition,
  ];
}

// ---------------------------------------------------------------------------
// 1.7 Gli arrivi del laboratorio
// ---------------------------------------------------------------------------

const streamName = (row) => (row.kind === 'host' ? text.names.streams.host(row.host) : text.names.streams[row.key]);

function updateLabCharts() {
  const L = text.lab;
  const F = text.fmt;
  const N = text.names;
  const set = hw.labSets().find((s) => s.key === state.lab);
  const row = labRows.find((r) => r.key === state.lab);
  const name = streamName(row);
  const hist = view.labHistogramData(set.gaps, row.rate, F.decimal);
  const qq = view.labQqData(set.gaps, row.rate, F.decimal, { x: N.expQuantileFitted, y: N.sample });
  const rate = view.labRateData(set.times, F.decimal);
  const lill = runs.lilliefors.value;
  fill(
    regions.labCharts,
    charts(
      figure(L.histTitle(name), hw.drawHistogram, hist, { tip: view.tips.bar(hist, text.tips), items: view.legends.labHist(text), keep: keep('lab-hist') }),
      figure(L.qqTitle(name), hw.drawPlane, qq.data, { tip: view.tips.qq(qq, text.tips), items: view.legends.qq(text), keep: keep('lab-qq') }),
    ),
    charts(figure(L.rateTitle(name), hw.drawHistogram, rate, { wide: true, tip: view.tips.labRate(rate, text.tips), items: view.legends.labRate(text), keep: keep('lab-rate') })),
    caption(L.result(row, lill ? lill[state.lab] : null, name)),
  );
}

function updateLabTable() {
  const L = text.lab;
  const F = text.fmt;
  const N = text.names;
  const lill = runs.lilliefors.value;
  fill(
    regions.labTable,
    subtitle(L.tableTitle),
    table(
      'compact num wide-table',
      ['stream', 'n', 'mean', 'cv', 'short', 'D', 'p', 'lilliefors', 'lb'].map((c) => L.cols[c]),
      labRows.map((r) => ({
        class: r.key === state.lab ? 'is-marked' : null,
        cells: [{ head: true, text: r.kind === 'host' ? r.host : N.streamsShort[r.key] }, { text: F.int(r.n) }, { text: F.sig(r.mean, 4) }, { text: F.num(r.cv, 3) }, { text: F.pct(r.shortShare) }, { text: F.num(r.ks.D, 4) }, { text: F.p(r.ks.p, r.ks.log10p) }, { text: lill ? F.p(lill[r.key].p) : '...' }, { text: F.p(r.lb.p, r.lb.log10p) }],
      })),
    ),
    note(L.tableNote(labRows[0].shortExpected)),
    !lill && pending(L.pending),
  );
}

function labBlock() {
  const L = text.lab;
  regions.labCharts = h('div');
  regions.labTable = h('div');
  updateLabCharts();
  updateLabTable();
  return [
    paras(L.intro),
    select('hw9-lab-stream', L.streamLabel, labRows.map((r) => [r.key, streamName(r)]), state.lab, (key) => {
      state.lab = key;
      updateLabCharts();
      updateLabTable();
    }),
    regions.labCharts,
    h('p', { text: L.estimated }),
    regions.labTable,
    h('p', { text: L.reading(labFacts) }),
    h('p', { text: L.palm(labFacts) }),
    h('p', { text: L.security }),
    note(L.citation),
    h('ul', { class: 'note' }, L.files(hw.LAB.files).map((line) => h('li', null, h('code', { text: line })))),
    h('p', { class: 'actions' }, h('a', { href: THESIS, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: L.thesisLink }), h('a', { href: THESIS_ZIP, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: L.zipLink })),
  ];
}

function poissonSection() {
  const S = text.sections;
  regions.path = h('div');
  regions.methods = h('div');
  regions.interarrival = h('div');
  regions.arrival = h('div');
  regions.counts = h('div');
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw9-poisson', 0, S.poisson),
    h('p', { text: text.poisson.intro }),
    title('hw9-definition', 1, S.definition),
    paras(text.definition.paras),
    formulas(text.definition.formulas),
    paras(text.definition.after),
    title('hw9-simulation', 1, S.simulation),
    h('p', { text: text.simulation.intro }),
    simulationControls(),
    paras(text.simulation.algorithms),
    formulas(text.simulation.formulas),
    regions.path,
    regions.methods,
    tryLiveBlock(),
    title('hw9-interarrival', 1, S.interarrival),
    regions.interarrival,
    title('hw9-arrival', 1, S.arrival),
    regions.arrival,
    title('hw9-counts', 1, S.counts),
    regions.counts,
    tryBuildBlock(),
    title('hw9-superposition', 1, S.superposition),
    superpositionBlock(),
    title('hw9-lab', 1, S.lab),
    labBlock(),
  );
}

// ---------------------------------------------------------------------------
// 2.1 Il dataset
// ---------------------------------------------------------------------------

function computeDataset() {
  const points = hw.datasetPoints(view.datasetChoice(state.choice, state.yours));
  const q = hw.quadraticModel(points.xs, points.ys);
  const ok = q.m.r !== null;
  data = {
    key: view.datasetKey(state.choice, state.yours),
    points,
    q,
    usable: ok,
    names: view.datasetNames(state.choice, text, state.yours.names),
    label: view.datasetLabel(state.choice, text),
    two: ok ? hw.twoParabolas(points.xs, points.ys) : null,
    chosen: ok ? view.equalityRow(points) : null,
    degrees: null,
    exact: null,
  };
}

function datasetControls() {
  const D = text.dataset;
  const N = text.names;
  const c = state.choice;
  const set = (patch) => {
    Object.assign(state.choice, patch);
    if ('source' in patch) fill(regions.controls, datasetControls());
    changeDataset();
  };
  const out = [choices(D.sourceLabel, hw.SOURCES.map((s) => [s, N.sources[s]]), c.source, (source) => set({ source }))];
  if (c.source === 'simulated') {
    const cs = slider('hw9-sim-c', D.cLabel(hw.CURVATURES[c.c]), hw.CURVATURES.length - 1, c.c, (v) => {
      cs.label(D.cLabel(hw.CURVATURES[v]));
      set({ c: v });
    });
    const sigma = slider('hw9-sim-sigma', D.sigmaLabel(hw.NOISES[c.sigma]), hw.NOISES.length - 1, c.sigma, (v) => {
      sigma.label(D.sigmaLabel(hw.NOISES[v]));
      set({ sigma: v });
    });
    const shift = slider('hw9-sim-shift', D.shiftLabel(hw.SHIFTS[c.shift]), hw.SHIFTS.length - 1, c.shift, (v) => {
      shift.label(D.shiftLabel(hw.SHIFTS[v]));
      set({ shift: v });
    });
    const n = slider('hw9-sim-n', D.nLabel(hw.SIM_SIZES[c.n]), hw.SIM_SIZES.length - 1, c.n, (v) => {
      n.label(D.nLabel(hw.SIM_SIZES[v]));
      set({ n: v });
    });
    out.push(cs.el, sigma.el, shift.el, n.el, h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: D.newSample, onclick: () => set({ draw: c.draw + 1 }) })));
  } else if (c.source === 'nslkdd') {
    const variables = (other) => hw.NSL_VARIABLES.filter((v) => v !== other).map((v) => [v, v]);
    out.push(
      h('div', { class: 'selects' }, select('hw9-nsl-x', D.xLabel, variables(c.y), c.x, (x) => set({ x, source: 'nslkdd' })), select('hw9-nsl-y', D.yLabel, variables(c.x), c.y, (y) => set({ y, source: 'nslkdd' }))),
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
  const { points, q } = data;
  const m = q.m;
  const rows = [
    [D.statsRows.mean, F.sig(m.meanX, 6), F.sig(m.meanY, 6)],
    [D.statsRows.sd, F.sig(m.sdX, 5), F.sig(m.sdY, 5)],
    [D.statsRows.min, F.sig(m.minX, 6), F.sig(m.minY, 6)],
    [D.statsRows.max, F.sig(m.maxX, 6), F.sig(m.maxY, 6)],
    [D.statsRows.distinct, F.int(hw.distinctCount(points.xs)), F.int(hw.distinctCount(points.ys))],
  ];
  return [
    subtitle(D.statsTitle(data.label)),
    table('compact num', [D.statsCols.quantity, D.statsCols.x, D.statsCols.y], [{ cells: [{ head: true, text: D.statsRows.n }, { text: F.int(m.n) }, { text: '' }] }, ...rows.map(([name, x, y]) => ({ cells: [{ head: true, text: name }, { text: x }, { text: y }] }))]),
    m.r !== null && strong(D.together(q)),
  ];
}

function datasetSources() {
  const D = text.dataset;
  const c = state.choice;
  if (c.source === 'galton') return note(D.galtonSource);
  if (c.source === 'anscombe') return note(D.anscombeSource);
  if (c.source === 'simulated') return note(D.simulatedNote(hw.SIM_SIZES[c.n], hw.CURVATURES[c.c], hw.NOISES[c.sigma], hw.SHIFTS[c.shift]));
  if (c.source !== 'nslkdd') return null;
  return [
    note(D.citation),
    h('p', { class: 'actions' }, h('a', { href: hw.DATA_SOURCE.url, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: D.datasetLink }), h('a', { href: hw.DATA_SOURCE.paperUrl, target: '_blank', rel: 'noopener noreferrer', class: 'btn alt small', text: D.paperLink })),
  ];
}

function datasetChart() {
  const D = text.dataset;
  const F = text.fmt;
  const { points, q, names } = data;
  if (!data.usable) return h('p', { text: D.constant(q.m.constantX ? names.x : names.y) });
  const chart = view.scatterData(points, q, names, { decimal: F.decimal });
  return charts(figure(D.chartTitle(names), hw.drawPlane, chart.data, { wide: true, tip: view.tips.scatter(chart.groups, q, names, text.tips), items: view.legends.scatter(text), keep: keep('dataset'), note: chart.data.points[0].weights ? D.weightsNote : null }));
}

// ---------------------------------------------------------------------------
// Prova: la parabola da trascinare
// ---------------------------------------------------------------------------

function pointsSummary() {
  const T = text.tryParabola;
  const q = hw.quadraticModel(state.yours.xs, state.yours.ys);
  const out = [];
  if (state.yours.xs.length > hw.EDITOR_MAX) out.push(note(T.errors.editor(state.yours.xs.length)));
  out.push(caption(q.m.r === null ? T.errors.constant : T.summary(q)));
  return out;
}

/** The points changed (dragged, typed or reset): the summary follows, and the page if they are its dataset. */
function pointsChanged() {
  fill(regions.pointsSummary, pointsSummary());
  if (state.choice.source === 'yours') scheduleDatasetChange();
}

function tryParabolaBlock() {
  const T = text.tryParabola;
  const F = text.fmt;
  if (state.draft === null) state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, F.decimal), header: false };
  const canvas = h('canvas', { class: 'chart editor', tabindex: 0, role: 'application', 'aria-label': T.canvasLabel });
  const labels = { point: T.point, xName: state.yours.names ? state.yours.names.x : 'X', yName: state.yours.names ? state.yours.names.y : 'Y' };
  const shown = state.yours.xs.length <= hw.EDITOR_MAX ? state.yours : { xs: state.yours.xs.slice(0, hw.EDITOR_MAX), ys: state.yours.ys.slice(0, hw.EDITOR_MAX) };
  let editorChart = null;
  const textarea = h('textarea', { id: 'hw9-points-input', rows: 8, ...PRIVATE_FIELD, 'aria-describedby': 'hw9-points-help' });
  textarea.value = state.draft.text;
  const help = h('p', { id: 'hw9-points-help', class: 'note', 'aria-live': 'polite' });
  const header = h('input', { type: 'checkbox' });
  header.checked = state.draft.header;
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
  const items = view.legends.editor(text);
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
  header.addEventListener('change', typed);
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
    'hw9-try-parabola',
    text.sections.tryParabola,
    paras(T.intro(facts)),
    stage,
    legendEl,
    regions.pointsSummary,
    h('div', { class: 'pairs-input' }, h('label', { for: 'hw9-points-input', text: T.textLabel }), textarea, h('label', { class: 'checkbox' }, header, T.headerLabel), help),
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn alt', text: T.reset, onclick: reset }), useButton),
  );
}

// ---------------------------------------------------------------------------
// 2.2 - 2.4 Il problema, le due parabole, R^2
// ---------------------------------------------------------------------------

function problemBlock() {
  const P = text.problem;
  const F = text.fmt;
  const { q, names } = data;
  const fits = q.identifiable ? [['line', q.line, ['a', 'b']], ['parabola', q.parabola, ['a', 'b', 'c']]] : [['line', q.line, ['a', 'b']]];
  const pOf = (test) => F.p(test.p, test.log10p);
  return [
    subtitle(P.tableTitle(names)),
    table(
      'compact num wide-table',
      ['model', 'term', 'estimate', 'se', 't', 'p'].map((c) => P.cols[c]),
      fits.flatMap(([model, fit, terms]) => terms.map((term, m) => ({ cells: [{ head: true, text: m === 0 ? P.models[model] : '' }, { text: P.terms[term] }, { text: F.sig(fit.coef[m], 6) }, { text: F.sig(fit.se[m], 4) }, { text: F.num(fit.t[m], 3) }, { text: fit.df > 0 ? pOf(hw.studentTwoSided(fit.t[m], fit.df)) : F.na }] }))),
    ),
    caption(P.result(q)),
  ];
}

function twoBlock() {
  const W = text.two;
  const F = text.fmt;
  const { points, two, names } = data;
  const chart = view.twoParabolasData(points, two, names, F.decimal);
  const equation = (fit, a, b) => (fit && fit.identifiable ? `${b} = ${F.sig(fit.coef.a, 4)} ${F.signed(fit.coef.b, 4)} ${a} ${F.signed(fit.coef.c, 4)} ${a}²` : F.na);
  return [
    charts(figure(W.chartTitle(names), hw.drawPlane, chart.data, { wide: true, tip: view.tips.scatter(chart.groups, two.yx, names, text.tips), items: view.legends.two(text), keep: keep('two') })),
    subtitle(W.tableTitle),
    table('compact num', ['direction', 'line', 'parabola', 'coef'].map((c) => W.cols[c]), [
      { cells: [{ head: true, text: W.rows.yx }, { text: F.num(two.yx.r2, 6) }, { text: F.num(two.yx.R2, 6) }, { text: equation(two.yx, 'x', 'y') }] },
      { cells: [{ head: true, text: W.rows.xy }, { text: F.num(two.xy.r2, 6) }, { text: F.num(two.xy.R2, 6) }, { text: equation(two.xy, 'y', 'x') }] },
    ]),
    caption(W.result(two)),
  ];
}

function determinationBlock() {
  const D = text.determination;
  const F = text.fmt;
  const { points, q, names } = data;
  const chart = view.residualsData(points, q, { x: names.x, residual: text.names.residual }, F.decimal);
  const par = q.identifiable ? q.parabola : null;
  const cell = (fit, f) => (fit ? f(fit) : F.na);
  const rows = [
    ['sst', (f) => F.sig(f.sst, 6)],
    ['ssr', (f) => F.sig(f.ssr, 6)],
    ['sse', (f) => F.sig(f.sse, 6)],
    ['R2', (f) => F.num(f.ssr / f.sst, 6)],
    ['oneMinus', (f) => F.num(1 - f.sse / f.sst, 6)],
  ];
  return [
    charts(figure(D.chartTitle(names), hw.drawPlane, chart.data, { wide: true, tip: view.tips.residuals(chart, names, text.tips), items: view.legends.residuals(text), keep: keep('residuals'), note: D.chartNote })),
    subtitle(D.tableTitle),
    table('compact num', ['part', 'line', 'parabola'].map((c) => D.cols[c]), [
      ...rows.map(([k, f]) => ({ cells: [{ head: true, text: D.rows[k] }, { text: cell(q.line, f) }, { text: cell(par, f) }] })),
      { cells: [{ head: true, text: D.rows.corr }, { text: F.num(q.r2, 6) }, { text: q.identifiable ? F.num(q.fitCorr2, 6) : F.na }] },
      { cells: [{ head: true, text: D.rows.adj }, { text: F.num(q.adjLine, 6) }, { text: q.identifiable ? F.num(q.adjParabola, 6) : F.na }] },
    ]),
    caption(D.result(q, facts)),
  ];
}

// ---------------------------------------------------------------------------
// 2.5 Quando R^2 = r^2, e la sua prova
// ---------------------------------------------------------------------------

function updateEquality() {
  const E = text.equality;
  const F = text.fmt;
  const N = text.names;
  if (!equalityRows) {
    fill(regions.equality, pending(text.ui.computing));
    return;
  }
  const all = [...(data.chosen ? [{ key: 'chosen', ...data.chosen }] : []), ...equalityRows];
  const exact = (r) => {
    if (r.singular) return E.singular;
    if (r.fitEqual === null || r.fitEqual === undefined) return F.na;
    return `${r.fitEqual ? text.ui.yes : text.ui.no} / ${r.decomposition ? text.ui.yes : text.ui.no}`;
  };
  fill(
    regions.equality,
    table(
      'compact num wide-table',
      ['dataset', 'n', 'r2', 'R2', 'gap', 'partial', 'p', 'exact'].map((c) => E.cols[c]),
      all.map((r) => ({ class: r.key === 'chosen' ? 'is-marked' : null, cells: [{ head: true, text: N.datasets[r.key] }, { text: F.int(r.n) }, { text: F.num(r.r2, 6) }, { text: F.num(r.R2, 6) }, { text: F.sig(r.gap, 3) }, { text: r.identifiable ? F.num(r.partial, 4) : F.na }, { text: r.identifiable && Number.isFinite(r.pF) ? F.p(r.pF, r.log10pF) : F.na }, { text: exact(r) }] })),
    ),
    note(E.tableNote(data.label)),
    h('p', { text: E.result(all) }),
  );
}

function tryEqualityBlock() {
  const T = text.tryEquality;
  const F = text.fmt;
  const s = state.equality;
  const chartsBox = h('div');
  const readout = h('div');
  const names = { x: 'x', y: 'y' };
  let curveKey = null;
  let curve = null;
  const flatButton = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(s.flat), text: s.flat ? T.flatOn : T.flatOff, onclick: () => {
    s.flat = !s.flat;
    flatButton.textContent = s.flat ? T.flatOn : T.flatOff;
    flatButton.setAttribute('aria-pressed', String(s.flat));
    update();
  } });
  function update() {
    const sample = view.equalitySample(s);
    const q = hw.quadraticModel(sample.xs, sample.ys);
    const exactCheck = hw.exactQuadratic(sample.xs, sample.ys);
    const scatter = view.scatterData(sample, q, names, { decimal: F.decimal });
    const key = `${s.sigma}|${s.shift}|${s.n}`;
    if (key !== curveKey) {
      curveKey = key;
      curve = view.equalityCurve({ c: 0, sigma: s.sigma, shift: s.shift, n: s.n, flat: false });
    }
    fill(
      chartsBox,
      charts(
        figure(T.scatterTitle(s.flat), hw.drawPlane, scatter.data, { tip: view.tips.scatter(scatter.groups, q, names, text.tips), items: view.legends.scatter(text), keep: keep('equality-scatter') }),
        figure(T.curveTitle, hw.drawLineChart, view.equalityCurveData(curve, F.decimal), { tip: view.tips.equality(curve, text.tips), items: view.legends.equalityCurve(text), keep: keep('equality-curve') }),
      ),
    );
    readout.replaceChildren(caption(T.readout(q, exactCheck)));
  }
  const sliderOf = (id, label, values, key) => {
    const sl = slider(id, label(values[s[key]]), values.length - 1, s[key], (v) => {
      s[key] = v;
      sl.label(label(values[v]));
      update();
    });
    return sl.el;
  };
  update();
  return tryBox(
    'hw9-try-equality',
    text.sections.tryEquality,
    paras(T.intro),
    sliderOf('hw9-eq-c', T.cLabel, hw.CURVATURES, 'c'),
    sliderOf('hw9-eq-sigma', T.sigmaLabel, hw.NOISES, 'sigma'),
    sliderOf('hw9-eq-shift', T.shiftLabel, hw.SHIFTS, 'shift'),
    sliderOf('hw9-eq-n', T.nLabel, hw.SIM_SIZES, 'n'),
    h('p', { class: 'actions' }, flatButton),
    chartsBox,
    readout,
  );
}

// ---------------------------------------------------------------------------
// 2.6 Il test F e i gradi, 2.7 il condizionamento
// ---------------------------------------------------------------------------

function updateInference() {
  const I = text.inference;
  const F = text.fmt;
  if (!data.usable) {
    fill(regions.inference);
    return;
  }
  const rows = data.degrees;
  if (!rows) {
    fill(regions.inference, pending(text.ui.computing));
    return;
  }
  const { points, q, names } = data;
  const top = rows[rows.length - 1].degree;
  const fit = view.degreeFitData(points, rows, top, names, F.decimal);
  const animation = rows.length > 1 ? view.degreeAnimation(points, rows, names, F.decimal) : null;
  fill(
    regions.inference,
    charts(
      figure(I.degreesTitle(names), hw.drawLineChart, view.degreeData(rows, F.decimal), { tip: view.tips.degrees(rows, text.tips), items: view.legends.degrees(text), keep: keep('degrees'), link: view.links.degrees, table: view.LINKED_TABLES.degrees }),
      figure(I.fitTitle(top), hw.drawPlane, fit.data, { tip: view.tips.fitPoint(fit.groups, names, text.tips), items: view.legends.degreeFit(text), keep: keep('degree-fit'), note: animation ? I.fitNote : null, animation }),
    ),
    subtitle(I.tableTitle),
    table(
      'compact num wide-table',
      ['degree', 'r2', 'adj', 's', 'F', 'p', 'aic', 'bic'].map((c) => I.cols[c]),
      rows.map((r) => ({ class: r.degree === 2 ? 'is-marked' : null, cells: [{ head: true, text: String(r.degree) }, { text: F.num(r.r2, 6) }, { text: Number.isFinite(r.adjR2) ? F.num(r.adjR2, 6) : F.na }, { text: F.sig(r.s, 5) }, { text: r.F === null ? F.na : F.sig(r.F, 5) }, { text: r.p === null ? F.na : F.p(r.p, r.log10p) }, { text: F.num(r.aic, 2) }, { text: F.num(r.bic, 2) }] })),
      view.LINKED_TABLES.degrees,
    ),
    caption(I.result(q, rows)),
  );
}

function numericsTable() {
  const M = text.numerics;
  const F = text.fmt;
  const rows = view.numericRows();
  const maxUlps = Math.max(...rows.map((r) => hw.ulpDistance(r.centred, r.exact)));
  // the correct digits of a result: -log10 of its relative error from the exact value, 16 for the nearest double
  const digits = (v, exactValue) => {
    if (!Number.isFinite(v)) return M.singularValue;
    if (v === exactValue) return F.num(16, 1);
    return F.num(Math.min(16, Math.max(0, -Math.log10(Math.abs(v - exactValue) / Math.abs(exactValue)))), 1);
  };
  const kappa = (v) => (v === null || !Number.isFinite(v) ? M.singularValue : F.sig(v, 3));
  return [
    subtitle(M.tableTitle),
    table('compact num', ['offset', 'kappaRaw', 'normal', 'rawQr', 'centred'].map((c) => M.cols[c]), rows.map((r) => ({ cells: [{ head: true, text: r.offset === 0 ? '0' : F.power(r.offset) }, { text: kappa(r.kappa.raw) }, { text: digits(r.normal, r.exact) }, { text: digits(r.rawQr, r.exact) }, { text: digits(r.centred, r.exact) }] }))),
    note(M.tableNote(rows[0].exactText.slice(0, 22), rows[0].kappa.scaled)),
    h('p', { text: M.after(rows, facts.anscombe[1].r2, maxUlps) }),
  ];
}

function updateExact() {
  const M = text.numerics;
  const e = data.exact;
  if (!data.usable) {
    fill(regions.exact, subtitle(M.exactTitle), note(M.note));
    return;
  }
  if (!e) {
    fill(regions.exact, subtitle(M.exactTitle), pending(text.ui.computing));
    return;
  }
  const ulps = e.ok && data.q.R2 !== null ? hw.ulpDistance(data.q.R2, e.R2double) : null;
  fill(regions.exact, subtitle(M.exactTitle), check(e.ok ? e.fitEqual && e.decompositionEqual : e.reason === 'singular', M.exact(e, data.q, ulps)), note(M.note));
}

function parabolaSection() {
  const S = text.sections;
  const P = text.problem;
  const W = text.two;
  const D = text.determination;
  const E = text.equality;
  const I = text.inference;
  const M = text.numerics;
  regions.controls = h('div', null, datasetControls());
  regions.stats = h('div');
  regions.chart = h('div');
  regions.sources = h('div');
  regions.problem = h('div');
  regions.two = h('div');
  regions.determination = h('div');
  regions.equality = h('div');
  regions.inference = h('div');
  regions.exact = h('div');
  return h(
    'section',
    { class: SECTION_CLASS },
    title('hw9-parabola', 0, S.parabola),
    h('p', { text: text.parabola.intro }),
    title('hw9-dataset', 1, S.dataset),
    h('p', { text: text.dataset.intro(facts.nsl) }),
    regions.controls,
    regions.stats,
    regions.chart,
    regions.sources,
    tryParabolaBlock(),
    title('hw9-problem', 1, S.problem),
    paras(P.paras),
    formulas(P.formulas),
    h('p', { text: P.derivatives }),
    formulas(P.formulasNormal),
    h('p', { text: P.hessian }),
    h('p', { text: P.square }),
    formulas(P.formulasSquare),
    h('p', { text: P.squareAfter }),
    h('p', { text: P.orthogonal }),
    formulas(P.formulasOrthogonal),
    regions.problem,
    title('hw9-two', 1, S.two),
    paras(W.paras),
    formulas(W.formulas),
    h('p', { text: W.after }),
    regions.two,
    title('hw9-determination', 1, S.determination),
    paras(D.paras),
    formulas(D.formulas),
    subtitle(D.differencesTitle),
    list(D.differences),
    regions.determination,
    title('hw9-equality', 1, S.equality),
    theorem(E.theorem),
    formulas(E.formulas),
    paras(E.proof),
    subtitle(E.casesTitle),
    list(E.cases),
    subtitle(E.tableTitle),
    regions.equality,
    tryEqualityBlock(),
    title('hw9-inference', 1, S.inference),
    paras(I.paras),
    formulas(I.formulas),
    regions.inference,
    title('hw9-numerics', 1, S.numerics),
    paras(M.paras),
    formulas(M.formulas),
    numericsTable(),
    regions.exact,
  );
}

// ---------------------------------------------------------------------------
// 3. Le verifiche, 4. il riepilogo, 5. la storia, 6. le conclusioni
// ---------------------------------------------------------------------------

function updateVerify() {
  const V = text.checks;
  if (!checkRows) {
    fill(regions.checks, h('p', { text: V.intro }), pending(text.ui.computing));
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
              cells: [{ head: true, text: r.name }, { node: h('code', { text: String(r.expected) }) }, { node: h('code', { text: String(r.actual) }) }, { class: r.ok ? 'is-ok' : 'is-bad', node: h('span', { 'aria-label': r.ok ? V.ok : V.failed, text: r.ok ? '✓' : '✗' }) }],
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
  if (r.key === 'order') head = rows.order(r.k);
  else if (r.key === 'bonferroni') head = rows.bonferroni(r.tests);
  else if (r.key === 'chosenF') head = rows.chosenF(data.label);
  else if (r.key.startsWith('lab:')) head = rows.lab(streamName(labRows.find((x) => x.key === r.lab)));
  else if (r.key.startsWith('F:')) head = rows.F(text.names.datasets[r.dataset]);
  else head = rows[r.key];
  const statistic = r.statistic === 'pmin' ? `${T.statistic.pmin} = ${F.p(r.value)}` : `${T.statistic[r.statistic]} = ${F.sig(r.value, 4)}`;
  return { ...head, statistic, p: F.p(r.p, r.log10p), verdict: r.reject ? T.verdicts.reject : T.verdicts.accept, expected: T.expected[r.expected], rejected: r.reject };
}

function updateTests() {
  if (!regions.tests) return;
  const T = text.tests;
  const reps = repsFacts();
  if (!reps || !streams || !streams.repeats || !equalityRows) {
    fill(regions.tests, h('p', { text: T.intro }), pending(text.ui.computing));
    return;
  }
  const lill = runs.lilliefors.value;
  const rows = view.testRows({
    path: path.analysis ? { ...path.analysis, uniform: path.uniform } : null,
    reps,
    k: state.k,
    superposition: streams.merged,
    repeats: streams.repeats,
    thin: streams.thin,
    lab: labRows,
    lilliefors: lill,
    model: data.usable ? data.q : null,
    label: data.label,
    equality: equalityRows,
  });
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
    !lill && note(T.pending),
  );
}

function historySection() {
  const H = text.history;
  return h(
    'section',
    { class: `${SECTION_CLASS} far` },
    title('hw9-history', 0, text.sections.history),
    h('p', { text: H.intro }),
    h('ol', { class: 'timeline' }, H.items.map((e) => h('li', { class: 'is-context' }, h('span', { class: 'year', text: e.year }), h('div', null, h('strong', { text: e.title }), h('p', { text: e.text }))))),
    h('p', { text: H.after }),
  );
}

function updateConclusion() {
  if (!regions.conclusion) return;
  const reps = repsFacts();
  const methods = runs.methods.key === processKey() ? runs.methods.value : null;
  if (!reps || !methods || !streams || !streams.repeats || !checkRows || !path.analysis) {
    fill(regions.conclusion, pending(text.ui.computing));
    return;
  }
  const smallest = Math.min(...reps.orders.map((o) => o.ks.p));
  const { lambda, R } = processNow();
  const q = data.q;
  fill(
    regions.conclusion,
    paras(text.conclusion.paras({
      methods,
      path: path.analysis,
      lambda,
      R,
      bonferroni: Math.min(1, smallest * reps.orders.length),
      dispersion: reps.dispersion.ratio,
      every: streams.thin.every,
      cvRegular: streams.thin.cvRegular,
      corrRegular: streams.repeats.regular.m.r,
      lab: labFacts,
      label: data.label,
      r2: q.r2,
      R2: q.R2,
      pF: data.usable && q.identifiable && q.df > 0 ? q.pF : null,
      log10pF: q.log10pF,
      checks: checkRows.length,
    })),
  );
}

// ---------------------------------------------------------------------------
// Il dataset cambia: le sezioni che ne dipendono si ridisegnano
// ---------------------------------------------------------------------------

function changeDataset() {
  computeDataset();
  fill(regions.stats, datasetStats());
  fill(regions.chart, datasetChart());
  fill(regions.sources, datasetSources());
  if (regions.useButton) {
    const inUse = state.choice.source === 'yours';
    regions.useButton.disabled = inUse;
    regions.useButton.textContent = inUse ? text.tryParabola.inUse : text.tryParabola.use;
  }
  const ok = data.usable;
  fill(regions.problem, ok && problemBlock());
  fill(regions.two, ok && data.two && twoBlock());
  fill(regions.determination, ok && determinationBlock());
  updateEquality();
  updateInference();
  updateExact();
  updateTests();
  updateConclusion();
  // the degrees and the exact arithmetic after the drawing
  const mine = data;
  setTimeout(() => {
    if (data !== mine || !mine.usable) return;
    mine.degrees = hw.degreeTable(mine.points.xs, mine.points.ys);
    mine.exact = hw.exactQuadratic(mine.points.xs, mine.points.ys);
    updateInference();
    updateExact();
  }, 30);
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
  document.title = 'Homework #9 - Statistics';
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
  text = HW9_TEXTS[state.lang];
  stopLive();
  renderChrome();
  // the reader's points are written again with the decimal separator of the language
  state.draft = { text: hw.formatPoints(state.yours.xs, state.yours.ys, text.fmt.decimal), header: false };
  const p = processNow();
  path = view.pathFacts({ lambda: p.lambda, T: p.T, draw: state.process.draw, method: state.process.method });
  computeDataset();
  regions.checks = h('div');
  regions.tests = h('div');
  regions.conclusion = h('div');
  const app = document.getElementById('app');
  fill(
    app,
    assignmentSection(),
    poissonSection(),
    parabolaSection(),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw9-checks', 0, text.sections.checks), regions.checks),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw9-tests', 0, text.sections.tests), regions.tests),
    historySection(),
    h('section', { class: `${SECTION_CLASS} far` }, title('hw9-conclusion', 0, text.sections.conclusion), regions.conclusion),
    toTopButton(),
  );
  updatePath();
  updateMethods();
  updateInterarrival();
  updateArrival();
  updateCounts();
  updateTryBuild();
  if (!streams) computeStreams();
  updateSuperposition();
  changeDataset();
  updateVerify();
  startProcessRuns();
  if (!streams.repeats) changeStreams();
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
  labRows = view.labRows();
  labFacts = view.labFacts(labRows);
  render();
  // i p-value di Lilliefors a fette, una volta sola
  runSteps('lilliefors', 'lab', () => view.labLillieforsSteps(), () => {
    if (!runs.lilliefors.value) return;
    updateLabCharts();
    updateLabTable();
    updateTests();
  });
  // i calcoli lenti partono dopo il primo disegno della pagina
  setTimeout(() => {
    try {
      equalityRows = view.equalityRows();
      checkRows = hw.verifyAll();
    } catch (error) {
      checkRows = [{ group: 'data', name: text.ui.error(error instanceof Error ? error.message : String(error)), expected: '', actual: '', ok: false }];
    }
    updateEquality();
    updateVerify();
    updateTests();
    updateConclusion();
  }, 50);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
})();
