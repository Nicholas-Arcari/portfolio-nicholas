// src/pages/statistics/theory/Theory10.jsx
// La pagina di teoria di homework-10: il contenuto sta in homework10.js. Le
// formule dentro le frasi restano su una riga, come nella pagina
// dell'homework; quelle dei riquadri hanno gia' le loro righe. Le guide di
// sezioni, riquadri e tabelle stanno in guides/homework10.js.
import React from 'react';
import TheoryPage from '../TheoryPage';
import { glue } from '../chartkit/kitGlue';
import THEORY from './homework10';
import GUIDES from './guides/homework10';

const AS_WRITTEN = ['formula', 'id', 'time'];

/** The same content, with every sentence glued: a list or an object part by part, a text unless its key is one to leave as it is written. */
const glued = (value, key) => {
  if (typeof value === 'string') return AS_WRITTEN.includes(key) ? value : glue(value);
  if (Array.isArray(value)) return value.map((part) => glued(part, key));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, part]) => [k, glued(part, k)]));
  return value;
};

const CONTENT = glued(THEORY);

const Theory10 = () => <TheoryPage slug="homework-10" theory={CONTENT} guides={GUIDES} />;

export default Theory10;
