// src/pages/statistics/chartkit/ChartTools.jsx
// I comandi dello zoom (ingrandisci, riduci, vista intera), il suggerimento
// sulla rotella e la guida, per una tela che si disegna da sola
// (kitSource.js) dentro un componente React: gli stessi del grafico del kit
// (ChartFigure.jsx). useChartTools() da' attach(chart), da chiamare
// nell'effetto che crea il grafico (restituisce la funzione che lo stacca),
// tools, da mettere nel riquadro kit-stage accanto al kit-plot, plugins, da
// dare al grafico insieme ai suoi, e point(parti), che accende una parte del
// grafico (le voci della legenda). Con il suo nome, 'sezione/grafico', la tela
// trova la sua guida fra quelle dell'homework (guideContext.js).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../../contexts/languageContext';
import { useGuide } from './guideContext';
import { attachGuide } from './kitGuide';
import { kitLabels } from './kitLabels';
import { marks as marksPlugin } from './kitMarks';
import { sketch as sketchPlugin } from './kitSketch';
import './kitGuide.css';

const HINT_MS = 2200;

export function useChartTools(name = null) {
  const { language } = useLanguage();
  const guide = useGuide(name);
  const labels = kitLabels(language);
  const chartRef = useRef(null);
  const guideHost = useRef(null);
  const guideRef = useRef(null);
  const words = useRef(null);
  // the tools of the guide, made once: the first takes the gestures while a line is drawn, the other only marks
  const plugins = useMemo(() => [sketchPlugin(), marksPlugin()], []);
  const [zoom, setZoom] = useState({ can: false, zoomed: false });
  const [hint, setHint] = useState(false);

  useEffect(() => {
    words.current = [guide, language];
    if (guideRef.current) guideRef.current.set(...words.current);
  }, [guide, language]);

  const attach = useCallback((chart) => {
    chartRef.current = chart;
    guideRef.current = attachGuide(guideHost.current, { chart, pencil: plugins[0], marks: plugins[1] });
    if (words.current) guideRef.current.set(...words.current);
    let timer = 0;
    const offs = [
      chart.on('render', ({ frame }) => setZoom((z) => (z.can === !!frame ? z : { ...z, can: !!frame }))),
      chart.on('view', () => setZoom((z) => ({ ...z, zoomed: chart.isZoomed() }))),
      chart.on('hint', () => {
        setHint(true);
        clearTimeout(timer);
        timer = setTimeout(() => setHint(false), HINT_MS);
      }),
    ];
    return () => {
      clearTimeout(timer);
      offs.forEach((off) => off());
      guideRef.current.destroy();
      guideRef.current = null;
      chartRef.current = null;
    };
  }, [plugins]);

  // the buttons read the chart only when pressed: handlers, never called while rendering
  const zoomIn = () => chartRef.current && chartRef.current.zoomBy(1.5);
  const zoomOut = () => chartRef.current && chartRef.current.zoomBy(1 / 1.5);
  const reset = () => chartRef.current && chartRef.current.resetView();
  const tools = (
    <>
      {zoom.can && (
        <div className={zoom.zoomed ? 'kit-tools is-zoomed' : 'kit-tools'} role="group" aria-label={labels.tools}>
          <button type="button" onClick={zoomIn} aria-label={labels.zoomIn} title={labels.zoomIn}>+</button>
          <button type="button" onClick={zoomOut} aria-label={labels.zoomOut} title={labels.zoomOut} disabled={!zoom.zoomed}>-</button>
          <button type="button" onClick={reset} aria-label={labels.reset} title={labels.reset} disabled={!zoom.zoomed}>⤢</button>
        </div>
      )}
      {hint && <p className="kit-hint" aria-live="polite">{labels.hint}</p>}
      <div ref={guideHost} className="kit-guide" />
    </>
  );
  const point = useCallback((parts) => chartRef.current && chartRef.current.setLight(parts), []);
  return { attach, tools, plugins, point };
}
