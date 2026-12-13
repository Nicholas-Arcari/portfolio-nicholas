// src/pages/statistics/TheoryGuide.jsx
// La guida di un testo delle pagine di teoria: un riquadro di formule, una
// tabella o una sezione. Sotto il riquadro o la tabella, e in cima alla
// sezione, il pulsante con la domanda; solo quando lo si preme, la scheda dei
// passi, con dentro il piccolo grafico se la guida ne ha uno. Il testo lo
// disegna la pagina (TheoryPage.jsx), che ne segna i pezzi; qui si accendono,
// si coprono e si fanno toccare (chartkit/kitText.js), con lo stesso motore
// delle guide dei grafici (chartkit/kitGuide.js), che vede testo e grafico
// come un grafico solo (chartkit/kitStage.js). React non tocca i nodi della
// scheda (chartkit/kitCard.js). La guida si crea una volta: lingua e tema le
// arrivano dopo, dove sono.
import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../../contexts/languageContext';
import { useTheme } from '../../contexts/themeContext';
import { ownControls } from './chartkit/kitControls';
import { FIGURE_PALETTES, createPlaneFigure } from './chartkit/kitFigure';
import { attachGuide } from './chartkit/kitGuide';
import { numbersIn } from './chartkit/kitNumbers';
import { createModel } from './chartkit/kitSpec';
import { NO_MARKS, NO_PENCIL, stillChart, withText } from './chartkit/kitStage';
import { inWords } from './chartkit/kitSteps';
import { createText } from './chartkit/kitText';
import './chartkit/kitGuide.css';

const paletteOf = (theme) => FIGURE_PALETTES[theme === 'dark' ? 'dark' : 'light'];

/**
 * The lit piece of a long section in sight, under its guide: the guide stays at the top of the
 * window while it is open, so the piece goes just below it, unless it can already be read where it is.
 */
const inSight = (host) => (nodes) => {
  requestAnimationFrame(() => {
    if (!host.isConnected || !nodes[0].isConnected) return;
    const cover = host.getBoundingClientRect().bottom;
    const { top, bottom } = nodes[0].getBoundingClientRect();
    if (top >= cover + 8 && bottom <= window.innerHeight - 8) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: top - cover - 16, behavior: calm ? 'auto' : 'smooth' });
  });
};

/**
 * The lit piece of a formula or of a table in sight inside its box, which scrolls sideways when the lines
 * are long (on a phone, often): its start goes near the left edge, unless it can already be read.
 */
const inBox = (subject) => (nodes) => {
  requestAnimationFrame(() => {
    const node = nodes[0];
    const box = [subject, subject.parentElement].find((e) => e && e.scrollWidth > e.clientWidth + 1);
    if (!box || !node.isConnected) return;
    const piece = node.getBoundingClientRect();
    const edges = box.getBoundingClientRect();
    if (piece.left >= edges.left && piece.right <= edges.right) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollBy({ left: piece.left - edges.left - 16, behavior: calm ? 'auto' : 'smooth' });
  });
};

/**
 *   guide     the guide (kitSteps.explain)
 *   subject   a ref to the node of the text: the formula, the table, the section
 *   region    'formula', 'table' or 'section'
 *   name      where it is, 'section', 'section/formula-1', 'section/table-1': the tests find it by it
 */
export const TheoryGuide = ({ guide, subject, region, name = null }) => {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const host = useRef(null);
  const live = useRef(null);
  const first = useRef({ language, theme });

  useEffect(() => {
    const now = { lang: first.current.language };
    const model = createModel({ params: guide.params });
    const context = () => {
      const { params } = model.get();
      return { params, data: guide.data ? guide.data(params) : {}, F: numbersIn(now.lang), lang: now.lang };
    };
    // the data of the small chart: the numbers of the guide, and the plane drawn in the language of the page
    const drawing = (c) => ({ ...c.data, decimal: c.lang === 'it' ? ',' : '.', ...guide.figure(c) });
    const c0 = context();
    const figure = guide.figure ? createPlaneFigure({ label: inWords(guide.label, c0) || '', data: drawing(c0), palette: paletteOf(first.current.theme) }) : null;
    const still = figure ? null : stillChart(c0.data);
    const text = createText(subject.current, guide.pieces, { reveal: region === 'section' ? inSight(host.current) : inBox(subject.current) });
    const draw = () => {
      const c = context();
      if (figure) {
        figure.setData(drawing(c));
        figure.setLabel(inWords(guide.label, c) || '');
      } else still.setData(c.data);
    };
    const unsubscribe = model.subscribe(draw);
    const attached = attachGuide(host.current, {
      chart: withText(figure ? figure.chart : still, text),
      marks: figure ? figure.marks : NO_MARKS,
      pencil: figure ? figure.pencil : NO_PENCIL,
      controls: ownControls(model, () => (guide.controls ? guide.controls(context()) : [])),
      figure: figure && figure.node,
      region,
      // its controls are inside the card only: every reading starts from the values its words begin with
      onStart: () => model.setParams({ ...guide.params }),
    });
    attached.set(guide, now.lang);
    live.current = { attached, figure, text, draw, now };
    return () => {
      unsubscribe();
      attached.destroy();
      text.destroy();
      if (figure) figure.destroy();
      else still.destroy();
      model.destroy();
      live.current = null;
    };
  }, [guide, subject, region]);

  // another language: the same guide where it is, with its words and the names on its chart; the page
  // has drawn its text again (a formula in the other language has new pieces), which light up as before
  useEffect(() => {
    const l = live.current;
    if (!l || l.now.lang === language) return;
    l.now.lang = language;
    l.draw();
    l.attached.set(guide, language);
    l.text.refresh();
  }, [guide, language]);

  useEffect(() => {
    const l = live.current;
    if (l && l.figure) l.figure.setPalette(paletteOf(theme));
  }, [theme]);

  return <div ref={host} className={region === 'section' ? 'kit-guide th-guide-section' : 'kit-guide'} data-guide={name} />;
};

export default TheoryGuide;
