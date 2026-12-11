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
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '../../../contexts/languageContext';
import { useGuide } from './guideContext';
import { attachGuide } from './kitGuide';
import { kitLabels } from './kitLabels';
import { marks as marksPlugin } from './kitMarks';
import { sketch as sketchPlugin } from './kitSketch';
import { useZoom } from './useZoom';
import { ZoomTools } from './ZoomTools';
import './kitGuide.css';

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
  const { zoom, follow } = useZoom();

  useEffect(() => {
    words.current = [guide, language];
    if (guideRef.current) guideRef.current.set(...words.current);
  }, [guide, language]);

  const attach = useCallback((chart) => {
    chartRef.current = chart;
    guideRef.current = attachGuide(guideHost.current, { chart, pencil: plugins[0], marks: plugins[1] });
    if (words.current) guideRef.current.set(...words.current);
    const unfollow = follow(chart);
    return () => {
      unfollow();
      guideRef.current.destroy();
      guideRef.current = null;
      chartRef.current = null;
    };
  }, [plugins, follow]);

  const tools = (
    <>
      <ZoomTools zoom={zoom} chartRef={chartRef} labels={labels} />
      <div ref={guideHost} className="kit-guide" />
    </>
  );
  const point = useCallback((parts) => chartRef.current && chartRef.current.setLight(parts), []);
  return { attach, tools, plugins, point };
}
