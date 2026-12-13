// src/pages/statistics/theory/Theory9.jsx
// La pagina di teoria di homework-9: il contenuto sta in homework9.js, le
// guide in guides/homework9.js. Le guide usano la libreria dell'homework, che
// porta con se' NSL-KDD e il laboratorio: arrivano dopo la pagina, che non le
// aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework9';

const loadGuides = () => import('./guides/homework9');

const Theory9 = () => <TheoryPage slug="homework-9" theory={THEORY} guides={loadGuides} />;

export default Theory9;
