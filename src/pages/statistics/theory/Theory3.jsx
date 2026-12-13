// src/pages/statistics/theory/Theory3.jsx
// La pagina di teoria di homework-3: il contenuto sta in homework3.js, le
// guide in guides/homework3.js. Le guide usano la libreria dell'homework:
// arrivano dopo la pagina, che non le aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework3';

const loadGuides = () => import('./guides/homework3');

const Theory3 = () => <TheoryPage slug="homework-3" theory={THEORY} guides={loadGuides} />;

export default Theory3;
