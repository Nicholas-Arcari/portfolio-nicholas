// src/pages/statistics/theory/Theory5.jsx
// La pagina di teoria di homework-5: il contenuto sta in homework5.js, le
// guide in guides/homework5.js. Le guide usano la libreria dell'homework:
// arrivano dopo la pagina, che non le aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework5';

const loadGuides = () => import('./guides/homework5');

const Theory5 = () => <TheoryPage slug="homework-5" theory={THEORY} guides={loadGuides} />;

export default Theory5;
