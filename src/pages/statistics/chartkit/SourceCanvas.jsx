// src/pages/statistics/chartkit/SourceCanvas.jsx
// Una tela che si disegna da sola (kitSource.js: i punti, le maniglie, le
// traiettorie che si muovono) come grafico del kit, per la pagina: con lo
// zoom, la guida trovata dal nome e la legenda, le cui voci accendono le
// parti anche qui. Il programma scaricabile ha createSourceStage (kitDom.js).
// La sorgente si crea una volta sola: i valori che cambiano le arrivano da
// `follow`, e chi la usa la trova in `sourceRef`.
import React, { useEffect, useRef } from 'react';
import { ChartLegend } from '../ChartLegend';
import { useChartTools } from './ChartTools';
import { zoomPan } from './kitPlugins';
import { createSourceChart } from './kitSource';

/** The zoom of a canvas whose mouse and finger move its own things: from the buttons, the wheel and the keyboard. */
const OWN_GESTURES = Object.freeze({ drag: false, panKeys: 'shift' });

/**
 *   name      'section/figure', the name of its guide
 *   lib       the library of the homework
 *   create(canvas, redraw)   makes the source; redraw() asks for a new drawing
 *   sourceRef a ref that holds the source while the canvas lives
 *   follow    { setParams: params, ... }: the methods of the source that receive a value each time it changes
 *   legend, hidden, onToggle the legend under the canvas, as in ChartFigure
 *   zoom      the options of its zoomPan
 *   scale     what its axes measure now: when it changes the view goes back to the whole
 *   attrs     anything else for the canvas (tabIndex, role, ...)
 */
export const SourceCanvas = ({ name = null, lib, create, sourceRef, follow = {}, palette, label, className = 'hw1-canvas', zoom = OWN_GESTURES, scale = null, schedule = null, legend = null, hidden = null, onToggle = null, attrs = {} }) => {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const { attach, tools, plugins, point } = useChartTools(name);
  useEffect(() => {
    const canvas = canvasRef.current;
    let chart = null;
    const made = create(canvas, () => chart && chart.redraw());
    sourceRef.current = made;
    chart = createSourceChart(canvas, made, { palette, pointerLabel: lib.attachPointerLabel, plugins: [plugins[0], zoomPan(zoom), plugins[1]], schedule });
    chartRef.current = chart;
    const detach = attach(chart);
    const observer = new ResizeObserver((entries) => {
      const width = Math.round(entries[entries.length - 1].contentRect.width);
      if (width > 0) chart.resize(width);
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      detach();
      chart.destroy();
      if (made.destroy) made.destroy();
      sourceRef.current = null;
      chartRef.current = null;
    };
    // the source is made once; whoever uses it passes it the new values
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (sourceRef.current && sourceRef.current.setPalette) sourceRef.current.setPalette(palette);
    if (chartRef.current) chartRef.current.setPalette(palette);
  }, [sourceRef, palette]);
  const passed = useRef({});
  useEffect(() => {
    for (const [method, value] of Object.entries(follow)) {
      if (value === undefined || passed.current[method] === value) continue;
      passed.current[method] = value;
      if (sourceRef.current) sourceRef.current[method](value);
    }
  });
  useEffect(() => {
    if (chartRef.current) chartRef.current.resetView();
  }, [scale]);
  return (
    <>
      <div className="kit-stage kit-source">
        <div className="kit-plot">
          <canvas ref={canvasRef} className={className} aria-label={label} {...attrs} />
        </div>
        {tools}
      </div>
      {legend && <ChartLegend items={legend} palette={palette} hidden={hidden} onToggle={onToggle} onPoint={point} />}
    </>
  );
};

export default SourceCanvas;
