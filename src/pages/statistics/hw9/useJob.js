// src/pages/statistics/hw9/useJob.js
// I calcoli di jobs.js chiesti dalla pagina: li fa un solo worker, uno alla
// volta, e la pagina li riceve quando sono pronti; nel frattempo resta il
// valore di prima (null la prima volta), come con useDeferred. Se un calcolo
// dello stesso posto e' ancora in corso, la pagina aspetta e chiede solo
// l'ultimo: trascinando un punto le richieste non si accumulano. Se il worker
// non parte (browser vecchio, politica di sicurezza) o si rompe, i calcoli
// tornano sul thread principale, come prima.
import { useEffect, useRef, useState } from 'react';
import { JOBS, revive } from './jobs.js';

let worker; // il Worker; null se non c'e', undefined finche' non si prova
let nextId = 0;
const waiting = new Map(); // id -> { job, args, resolve }

/** A job here, on the main thread, after the current task (as useDeferred did). */
const here = (job, args) =>
  new Promise((resolve) => {
    setTimeout(() => {
      try {
        resolve({ value: JOBS[job](args) });
      } catch (error) {
        resolve({ error });
      }
    }, 0);
  });

/** The worker, or null when it cannot start; if it breaks, its jobs and the next ones go back to the main thread. */
function createWorker() {
  let w;
  try {
    w = new Worker(new URL('./stats.worker.js', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
  w.onmessage = (event) => {
    const { id, value, error } = event.data;
    const entry = waiting.get(id);
    if (!entry) return;
    waiting.delete(id);
    entry.resolve(error ? { error: new Error(error) } : { value });
  };
  w.onerror = (event) => {
    event.preventDefault();
    w.terminate();
    worker = null;
    const left = [...waiting.values()];
    waiting.clear();
    for (const entry of left) here(entry.job, entry.args).then(entry.resolve);
  };
  return w;
}

/** One job, in the worker if there is one: { value } or { error }. */
function run(job, args) {
  if (worker === undefined) worker = createWorker();
  if (!worker) return here(job, args);
  const id = ++nextId;
  return new Promise((resolve) => {
    waiting.set(id, { job, args, resolve });
    try {
      worker.postMessage({ id, job, args });
    } catch {
      waiting.delete(id);
      here(job, args).then(resolve);
    }
  });
}

/** The request of a slot goes; when it is over, the last one asked meanwhile goes too. Only the value of the last request reaches the page. */
function send(slot, request, setState) {
  slot.busy = true;
  const done = request.job ? run(request.job, request.args) : Promise.resolve({ value: null });
  done.then((result) => {
    slot.busy = false;
    if (slot.alive && request.ticket === slot.ticket) {
      if (result.error) console.error(`hw9: ${request.job} non riesce (${result.error.message})`);
      else setState({ value: revive(request.job, result.value) });
    }
    const next = slot.queued;
    slot.queued = null;
    if (next && slot.alive) send(slot, next, setState);
  });
}

/**
 * The value of a job of jobs.js for the input args() gives, computed again
 * when deps change (with job null the value is null). Until the value for
 * these deps arrives the hook keeps the one before, null at the start.
 */
export function useJob(job, args, deps) {
  const [state, setState] = useState(null);
  const slot = useRef({ busy: false, queued: null, ticket: 0, alive: false });
  useEffect(() => {
    const s = slot.current;
    s.alive = true;
    return () => {
      s.alive = false;
      s.queued = null;
    };
  }, []);
  useEffect(() => {
    const s = slot.current;
    const request = { ticket: ++s.ticket, job, args: job ? args() : null };
    if (s.busy) s.queued = request;
    else send(s, request, setState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state ? state.value : null;
}
