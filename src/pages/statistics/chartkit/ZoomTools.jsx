// src/pages/statistics/chartkit/ZoomTools.jsx
// I pulsanti dello zoom di un grafico (ingrandisci, riduci, vista intera) e
// il suggerimento sulla rotella, dentro il riquadro kit-stage. `zoom` e' lo
// stato che tiene useZoom, `chartRef` il grafico.
import React from 'react';

export const ZoomTools = ({ zoom, chartRef, labels }) => {
  // the buttons read the chart only when pressed: handlers, never called while rendering
  const zoomIn = () => chartRef.current && chartRef.current.zoomBy(1.5);
  const zoomOut = () => chartRef.current && chartRef.current.zoomBy(1 / 1.5);
  const reset = () => chartRef.current && chartRef.current.resetView();
  return (
    <>
      {zoom.can && (
        <div className={['kit-tools', zoom.zoomed && 'is-zoomed', zoom.below && 'is-below'].filter(Boolean).join(' ')} role="group" aria-label={labels.tools}>
          <button type="button" onClick={zoomIn} aria-label={labels.zoomIn} title={labels.zoomIn}>+</button>
          <button type="button" onClick={zoomOut} aria-label={labels.zoomOut} title={labels.zoomOut} disabled={!zoom.zoomed}>-</button>
          <button type="button" onClick={reset} aria-label={labels.reset} title={labels.reset} disabled={!zoom.zoomed}>⤢</button>
        </div>
      )}
      {zoom.hint && <p className="kit-hint" aria-live="polite">{labels.hint}</p>}
    </>
  );
};

export default ZoomTools;
