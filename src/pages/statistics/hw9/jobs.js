// src/pages/statistics/hw9/jobs.js
// I calcoli della pagina dell'Homework #9 che fermavano il thread principale
// per decimi di secondo l'uno: le ripetizioni dei flussi (1.6), i numeri
// delle disuguaglianze (1.B), i polinomi di grado piu' alto e la parabola in
// aritmetica esatta (sezione 2), le righe di R^2 = r^2 e le verifiche. Li fa
// il worker (stats.worker.js), o la pagina se il worker non parte: sono le
// stesse funzioni della libreria, quindi gli stessi numeri. Questo file, il
// worker e useJob.js non fanno parte del programma scaricabile.
//
// Un worker restituisce solo dati: i polinomi di degreeTable viaggiano senza
// la loro funzione fit.at, e revive() la rimette, fatta con le stesse
// operazioni di polyFit.
import * as hw from './homework9.js';
import * as view from './view.js';

/** A row of degreeTable without fit.at, which a worker cannot send. */
const withoutAt = (row) => {
  const fit = { ...row.fit };
  delete fit.at;
  return { ...row, fit };
};

/** fit.at of polyFit, made again from its coefficients in powers of u = (x - centre) / scale with the same operations (Horner): the same numbers. */
const polynomialAt = ({ betaU: beta, centre: c, scale: s, p }) => (x) => {
  const u = (x - c) / s;
  let v = beta[p - 1];
  for (let j = p - 2; j >= 0; j--) v = v * u + beta[j];
  return v;
};

/** The jobs, by name: each takes one value (or nothing) and gives data that a worker can send back. */
export const JOBS = Object.freeze({
  streamRepeats: (options) => hw.streamRepeats(options),
  inequalityFacts: () => view.inequalityFacts(),
  degreeTable: ({ xs, ys }) => hw.degreeTable(xs, ys).map(withoutAt),
  exactQuadratic: ({ xs, ys }) => hw.exactQuadratic(xs, ys),
  equalityRows: () => view.equalityRows(),
  verifyAll: () => hw.verifyAll(),
});

/** A value of a job as the page uses it: the polynomials of degreeTable get their fit.at back. */
export const revive = (job, value) =>
  job === 'degreeTable' && value ? value.map((row) => ({ ...row, fit: { ...row.fit, at: polynomialAt(row.fit) } })) : value;
