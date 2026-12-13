// src/pages/statistics/theory/Theory1.jsx
// La pagina di teoria di homework-1: il contenuto sta in homework1.js, le
// guide in guides/homework1.js. Le guide usano la libreria dell'homework:
// arrivano dopo la pagina, che non le aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework1';

const loadGuides = () => import('./guides/homework1');

const Theory1 = () => <TheoryPage slug="homework-1" theory={THEORY} guides={loadGuides} />;

export default Theory1;
