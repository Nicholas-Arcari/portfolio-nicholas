// src/pages/statistics/theory/Theory6.jsx
// La pagina di teoria di homework-6: il contenuto sta in homework6.js, le
// guide in guides/homework6.js. Le guide usano la libreria dell'homework, che
// porta con se' NSL-KDD: arrivano dopo la pagina, che non le aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework6';

const loadGuides = () => import('./guides/homework6');

const Theory6 = () => <TheoryPage slug="homework-6" theory={THEORY} guides={loadGuides} />;

export default Theory6;
