// src/pages/statistics/chartkit/useZoom.js
// Che cosa sanno di un grafico i suoi pulsanti dello zoom (ZoomTools.jsx):
// gli stessi per un grafico della pagina (ChartFigure.jsx) e per una tela che
// si disegna da sola (ChartTools.jsx).
import { useCallback, useState } from 'react';

const HINT_MS = 2200;

/**
 * { zoom, follow }. zoom: can (the chart has axes to zoom), below (the
 * buttons stand under the drawing, frame.tools of kitChart.js), zoomed, and
 * hint, while the words about the wheel are on screen. follow(chart) keeps
 * it up to date, and returns the function that stops.
 */
export function useZoom() {
  const [zoom, setZoom] = useState({ can: false, below: false, zoomed: false, hint: false });
  const follow = useCallback((chart) => {
    const set = (next) => setZoom((z) => (Object.keys(next).every((key) => z[key] === next[key]) ? z : { ...z, ...next }));
    let timer = 0;
    const offs = [
      chart.on('render', ({ frame }) => set({ can: !!frame, below: !!frame && frame.tools === 'below' })),
      chart.on('view', () => set({ zoomed: chart.isZoomed() })),
      chart.on('hint', () => {
        set({ hint: true });
        clearTimeout(timer);
        timer = setTimeout(() => set({ hint: false }), HINT_MS);
      }),
    ];
    return () => {
      clearTimeout(timer);
      offs.forEach((off) => off());
    };
  }, []);
  return { zoom, follow };
}
