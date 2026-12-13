// src/pages/statistics/theory/Theory2a.jsx
// La pagina di teoria di homework-2a: il contenuto sta in homework2a.js, le
// guide in guides/homework2a.js. Le guide usano la libreria dell'homework:
// arrivano dopo la pagina, che non le aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework2a';

const loadGuides = () => import('./guides/homework2a');

const Theory2a = () => <TheoryPage slug="homework-2a" theory={THEORY} guides={loadGuides} />;

export default Theory2a;
