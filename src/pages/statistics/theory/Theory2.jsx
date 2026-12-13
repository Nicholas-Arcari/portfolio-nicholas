// src/pages/statistics/theory/Theory2.jsx
// La pagina di teoria di homework-2: il contenuto sta in homework2.js, le
// guide in guides/homework2.js. Le guide usano la libreria dell'homework:
// arrivano dopo la pagina, che non le aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework2';

const loadGuides = () => import('./guides/homework2');

const Theory2 = () => <TheoryPage slug="homework-2" theory={THEORY} guides={loadGuides} />;

export default Theory2;
