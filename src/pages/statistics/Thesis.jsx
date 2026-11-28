// src/pages/statistics/Thesis.jsx
// La tesina di Statistics: il PDF da leggere e lo zip con codice, dati e il
// programma che rifa' tutti i test. Le istruzioni cambiano con il sistema di
// chi visita: lo si riconosce dal browser (navigator.userAgentData quando
// c'e', altrimenti navigator.platform e userAgent), e i pulsanti, gli stessi
// dei filtri dell'elenco, lo lasciano cambiare. Da telefono o tablet la pagina
// dice che per i test serve un computer.
//
// I file stanno in public/downloads/tesina e si copiano dalla cartella della
// tesina, che li produce (tesina-arcari.pdf e, con prepara-zip.py,
// tesina-arcari.zip). Il PDF si apre nel lettore del browser in una nuova
// scheda: incorporarlo nella pagina richiederebbe di allargare frame-src
// nella CSP (vite.config.js).
import React, { useState } from 'react';
import { useLanguage } from '../../contexts/languageContext';
import HomeworkShell from './HomeworkShell';
import '../../i18n/statistics';

const FILES = `${import.meta.env.BASE_URL}downloads/tesina/`;
const PDF = `${FILES}tesina-arcari.pdf`;
const ZIP = `${FILES}tesina-arcari.zip`;

// le istruzioni di ogni sistema, con le chiavi scritte per intero (build/i18n-check.js)
const SYSTEMS = [
  ['windows', 'Windows', 'statistics.thesisStepsWindows'],
  ['macos', 'macOS', 'statistics.thesisStepsMacos'],
  ['linux', 'Linux', 'statistics.thesisStepsLinux'],
];

// 'windows', 'macos', 'linux' oppure 'mobile' (telefono o tablet)
const detectSystem = () => {
  if (typeof navigator === 'undefined') return 'windows';
  const data = navigator.userAgentData;
  const agent = navigator.userAgent || '';
  const platform = (data && data.platform) || navigator.platform || '';
  if ((data && data.mobile) || /Android|iPhone|iPad|iPod/i.test(agent)) return 'mobile';
  if (/Mac/i.test(platform) && navigator.maxTouchPoints > 1) return 'mobile'; // un iPad si presenta come un Mac
  if (/Win/i.test(platform)) return 'windows';
  if (/Mac/i.test(platform)) return 'macos';
  if (/Linux|X11|CrOS|Chrome OS/i.test(platform) || /Linux/i.test(agent)) return 'linux';
  return 'windows';
};

const Thesis = () => {
  const { t } = useLanguage();
  const [detected] = useState(detectSystem);
  const [system, setSystem] = useState(() => (detected === 'mobile' ? 'windows' : detected));
  const steps = t(SYSTEMS.find(([id]) => id === system)[2]);

  const read = (
    <a href={PDF} target="_blank" rel="noopener noreferrer" className="button icon solid fa-external-link-alt">{t('statistics.thesisRead')}</a>
  );
  const pdf = <a href={PDF} download="tesina-arcari.pdf" className="button alt icon solid fa-download">{t('statistics.thesisPdf')}</a>;
  const zip = <a href={ZIP} download="tesina-arcari.zip" className="button alt icon solid fa-download">{t('statistics.thesisZip')}</a>;

  const sidebar = (
    <section>
      <ul className="divided">
        <li>
          <article className="box highlight hw1-download">
            <header><h3>{t('statistics.thesisFilesTitle')}</h3></header>
            <p>{t('statistics.thesisFilesText')}</p>
            {read}
            {pdf}
            {zip}
          </article>
        </li>
      </ul>
    </section>
  );

  return (
    <HomeworkShell slug="thesis" sidebar={sidebar}>
      <p>{t('statistics.thesisIntro')}</p>
      <ul className="actions">
        <li>{read}</li>
        <li>{pdf}</li>
      </ul>

      <h3>{t('statistics.thesisTestsTitle')}</h3>
      <p>{t('statistics.thesisTestsIntro')}</p>
      <ul className="actions">
        <li>{zip}</li>
      </ul>
      {detected === 'mobile' && <p className="empty-note">{t('statistics.thesisMobile')}</p>}
      <div className="hw-filter" role="group" aria-label={t('statistics.thesisSystemLabel')}>
        <span className="hw-filter-label">{t('statistics.thesisSystemLabel')}</span>
        {SYSTEMS.map(([id, name]) => (
          <button key={id} type="button" className="button alt small" aria-pressed={system === id} onClick={() => setSystem(id)}>{name}</button>
        ))}
      </div>
      {detected !== 'mobile' && <p className="hw-note">{t('statistics.thesisDetected')}</p>}
      <ol>
        {steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <p>{t('statistics.thesisOutcome')}</p>
      <p>{t('statistics.thesisNeeds')}</p>
      <p>{t('statistics.thesisNotIncluded')}</p>
      <p className="hw-note">{t('statistics.thesisData')}</p>
    </HomeworkShell>
  );
};

export default Thesis;
