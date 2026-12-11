// src/pages/statistics/chartkit/usePlayer.js
// Un indice che scorre da solo, per le pagine degli homework: i passi di un
// calcolo, gli n di una simulazione, i tentativi di una stima. Chi legge lo
// fa partire, lo ferma o lo sposta a mano.
import { useEffect, useState } from 'react';

/**
 * Plays an index from its current value to `last`, one step every `delay`
 * milliseconds: [index, playing, toggle, choose]. Until somebody moves it the
 * index is `fallback` (the results may arrive after the first render);
 * `choose` moves it by hand and stops playing, choose(null) goes back to the
 * fallback.
 */
export function usePlayer(last, fallback, delay = 1100) {
  const [chosen, setChosen] = useState(null);
  const [playing, setPlaying] = useState(false);
  const index = Math.min(chosen === null ? fallback : chosen, last);
  const active = playing && index < last;
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => {
      setChosen(index + 1);
      if (index + 1 >= last) setPlaying(false);
    }, delay);
    return () => clearTimeout(timer);
  }, [active, index, last, delay]);
  const toggle = () => {
    if (active) {
      setPlaying(false);
      return;
    }
    if (index >= last) setChosen(0);
    setPlaying(true);
  };
  const choose = (value) => {
    setPlaying(false);
    setChosen(value);
  };
  return [index, active, toggle, choose];
}
