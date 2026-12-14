// src/pages/statistics/hw9/stats.worker.js
// I calcoli lenti della pagina dell'Homework #9 (jobs.js) fuori dal thread
// principale: la pagina resta reattiva mentre i numeri arrivano.
import { JOBS } from './jobs.js';

self.onmessage = (event) => {
  const { id, job, args } = event.data;
  try {
    self.postMessage({ id, value: JOBS[job](args) });
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
