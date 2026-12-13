// src/pages/statistics/theory/Theory4.jsx
// La pagina di teoria di homework-4: il contenuto sta in homework4.js, le
// guide in guides/homework4.js. Le guide usano la libreria dell'homework:
// arrivano dopo la pagina, che non le aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework4';

const loadGuides = () => import('./guides/homework4');

const Theory4 = () => <TheoryPage slug="homework-4" theory={THEORY} guides={loadGuides} />;

export default Theory4;
