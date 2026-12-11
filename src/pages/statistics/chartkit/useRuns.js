// src/pages/statistics/chartkit/useRuns.js
// I calcoli lenti che una pagina React fa da se', senza worker: dopo il primo
// disegno (useDeferred) o a fette di pochi millisecondi (useSteps), cosi' la
// pagina compare subito e continua a rispondere. Tutti e due tengono
// l'ultimo risultato finito mentre se ne calcola uno nuovo: i grafici restano
// al loro posto, con i numeri di prima, e poi scivolano su quelli nuovi.
import { useEffect, useState } from 'react';
import { runInSlices } from './kitRuns';

/** The value of compute(), worked out after the drawing; until it is ready, the one of before (null at the start). The caller lists the inputs, as for useMemo. */
export function useDeferred(compute, deps) {
  const [state, setState] = useState(null);
  useEffect(() => {
    let cancelled = false;
    const id = setTimeout(() => {
      const value = compute();
      if (!cancelled) setState({ value });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state ? state.value : null;
}

/**
 * A run in slices: make() gives a generator of the library, and the run
 * starts again when `key`, the name of its inputs, changes. Returns
 * { value, progress, last }: value is null until the run of these inputs is
 * over, progress is what the generator last said, and last is the last value
 * of all, perhaps of other inputs, for the charts.
 */
export function useSteps(make, key) {
  const [state, setState] = useState({ key: null, value: null, progress: null, last: null });
  useEffect(() => {
    const stop = runInSlices(make, (step) => {
      if (step.done) setState({ key, value: step.value, progress: null, last: step.value });
      else setState((s) => ({ key, value: null, progress: step.progress, last: s.last }));
    });
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state : { key, value: null, progress: null, last: state.last };
}
