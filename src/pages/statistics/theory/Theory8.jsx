// src/pages/statistics/theory/Theory8.jsx
// La pagina di teoria di homework-8: il contenuto sta in homework8.js, le
// guide in guides/homework8.js. Le guide usano la libreria dell'homework, che
// porta con se' NSL-KDD: arrivano dopo la pagina, che non le aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework8';

const loadGuides = () => import('./guides/homework8');

const Theory8 = () => <TheoryPage slug="homework-8" theory={THEORY} guides={loadGuides} />;

export default Theory8;
