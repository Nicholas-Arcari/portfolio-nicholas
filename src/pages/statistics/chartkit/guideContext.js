// src/pages/statistics/chartkit/guideContext.js
// Le guide dei grafici di un homework (hwN/guides.js), messe a disposizione
// della pagina una volta sola da HomeworkShell. Un grafico dice il suo nome,
// 'sezione/grafico', e trova la sua: chi scrive la pagina non passa altro.
import { createContext, useContext } from 'react';

/** The guides of the page, by the name of their chart. */
export const GuideContext = createContext(null);

/** The guide of a chart, or null. */
export function useGuide(name) {
  const guides = useContext(GuideContext);
  return (name && guides && guides[name]) || null;
}
