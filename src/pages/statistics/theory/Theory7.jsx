// src/pages/statistics/theory/Theory7.jsx
// La pagina di teoria di homework-7: il contenuto sta in homework7.js, le
// guide in guides/homework7.js. Le guide usano la libreria dell'homework, che
// porta con se' gli SMS e NSL-KDD: arrivano dopo la pagina, che non le
// aspetta.
import React from 'react';
import TheoryPage from '../TheoryPage';
import THEORY from './homework7';

const loadGuides = () => import('./guides/homework7');

const Theory7 = () => <TheoryPage slug="homework-7" theory={THEORY} guides={loadGuides} />;

export default Theory7;
