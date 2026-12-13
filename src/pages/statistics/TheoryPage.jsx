// src/pages/statistics/TheoryPage.jsx
// La pagina di teoria di un homework: la teoria che sta dietro all'esercizio,
// la scaletta per presentarlo alla cattedra e le domande probabili, con le
// risposte nascoste finche' non si aprono (cosi' ci si interroga da soli).
// Il contenuto, in italiano e in inglese, sta in theory/homeworkN.js; come
// gli homework, la pagina si apre in inglese. Una teoria lunga puo' avere un
// riassunto (summary) e le sezioni chiuse (collapsed): il titolo le apre,
// l'indice apre quella a cui porta, un pulsante le apre o le chiude tutte, e
// prima di stampare si aprono da sole.
// Le guide (theory/guides/homeworkN.js) spiegano a chi non conosce la
// statistica una sezione, un riquadro di formule o una tabella, con un
// pulsante e una domanda (TheoryGuide.jsx): ognuna sta al posto del suo
// testo, 'sezione', 'sezione/formula-1', 'sezione/table-1' (contati dentro
// la sezione), e la pagina ne segna i pezzi: data-block su ogni blocco di una
// sezione, data-row e data-col sulle caselle, data-piece sui pezzi di una
// formula che la sua guida nomina. Le guide di un homework la cui libreria
// porta con se' dati pesanti (NSL-KDD, gli SMS) arrivano dopo la pagina:
// guides e' allora una funzione che le importa, e il testo non le aspetta.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/languageContext';
import { STATISTICS_HOMEWORK } from '../../config/homework';
import StatisticsLayout from './StatisticsLayout';
import HomeworkIndex from './HomeworkIndex';
import TheoryGuide from './TheoryGuide';
import { formulaPieces } from './chartkit/kitText';
import '../../i18n/statistics';

const HEADINGS = ['h3', 'h4'];

// Una formula, con i pezzi che la sua guida nomina in uno span ciascuno (data-piece); il resto e' testo
function FormulaText({ formula, pieces, lang }) {
  const { lines, missing } = useMemo(() => formulaPieces(formula, pieces, lang), [formula, pieces, lang]);
  useEffect(() => {
    // una guida che parla di un pezzo che la formula non ha accenderebbe il vuoto: la prova delle guide lo vede in console
    if (missing.length) console.error(`TheoryPage: la formula non ha i pezzi ${missing.join(', ')}`);
  }, [missing]);
  return lines.map((line, r) => {
    const parts = line.parts.map((part, k) => (typeof part === 'string' ? part : <span key={k} data-piece={part.names.join(' ')}>{part.text}</span>));
    return (
      <React.Fragment key={r}>
        {line.names.length ? <span data-piece={line.names.join(' ')}>{parts}</span> : parts}
        {r < lines.length - 1 ? '\n' : null}
      </React.Fragment>
    );
  });
}

// Un riquadro di formule con la sua guida sotto. Per la guida della sezione il blocco e' il riquadro, non la
// guida: da toccare, non deve avere dentro altri pulsanti
function GuidedFormula({ formula, guide, name, at }) {
  const { language } = useLanguage();
  const ref = useRef(null);
  return (
    <div className="th-guided">
      <pre ref={ref} tabIndex={0} className="hw1-formulas" data-block={at}><FormulaText formula={formula} pieces={guide.pieces} lang={language} /></pre>
      <TheoryGuide guide={guide} subject={ref} region="formula" name={name} />
    </div>
  );
}

// Una tabella: ogni casella sa la sua riga e la sua colonna, cosi' una guida puo' accenderle
function Table({ table, tableRef = null, at }) {
  const { cols, rows } = table;
  return (
    <div tabIndex={0} className="hw1-scroll" data-block={at}>
      <table ref={tableRef} className="hw1-table th-table">
        <thead><tr>{cols.map((c, j) => <th key={c} data-col={j}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j} data-label={cols[j]} data-row={i} data-col={j}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Una tabella con la sua guida sotto (il blocco della sezione e' la tabella, come per le formule)
function GuidedTable({ table, guide, name, at }) {
  const ref = useRef(null);
  return (
    <div className="th-guided">
      <Table table={table} tableRef={ref} at={at} />
      <TheoryGuide guide={guide} subject={ref} region="table" name={name} />
    </div>
  );
}

// Un blocco del contenuto: un paragrafo (stringa), un elenco, dei passi
// numerati, delle formule, una tabella, la scaletta o le domande. `at` e' il
// suo posto nella sezione, `guide` la guida di un riquadro o di una tabella,
// `name` il suo nome
function Block({ block, labels, at, guide = null, name = null }) {
  if (typeof block === 'string') return <p data-block={at}>{block}</p>;
  // a list is lit and touched in a box of its own: made a button, it would no longer be a list
  if (block.list) return <div data-block={at}><ul className="th-list">{block.list.map((item, i) => <li key={i}>{item}</li>)}</ul></div>;
  if (block.steps) return <div data-block={at}><ol className="th-list">{block.steps.map((item, i) => <li key={i}>{item}</li>)}</ol></div>;
  if (block.formula) return guide ? <GuidedFormula formula={block.formula} guide={guide} name={name} at={at} /> : <pre tabIndex={0} className="hw1-formulas" data-block={at}>{block.formula}</pre>;
  if (block.note) return <p className="th-note" data-block={at}>{block.note}</p>;
  if (block.table) return guide ? <GuidedTable table={block.table} guide={guide} name={name} at={at} /> : <Table table={block.table} at={at} />;
  if (block.outline) {
    return (
      <ol className="th-outline" data-block={at}>
        {block.outline.map((step, i) => (
          <li key={i}>
            <span className="th-time">{step.time}</span>
            <strong>{step.title}</strong>
            <span>{step.text}</span>
          </li>
        ))}
      </ol>
    );
  }
  if (block.qa) {
    return (
      <div className="th-qa" data-block={at}>
        {block.qa.map((item, i) => (
          <details key={i}>
            <summary>{item.q}</summary>
            <p><span className="th-answer-label">{labels.answer}</span> {item.a}</p>
          </details>
        ))}
      </div>
    );
  }
  return null;
}

// I blocchi di una sezione, con le guide dei suoi riquadri e delle sue tabelle (contati dentro la sezione)
function blocksOf(section, labels, guides) {
  const seen = { formula: 0, table: 0 };
  return (section.blocks || []).map((block, i) => {
    const kind = block && typeof block === 'object' && (block.formula ? 'formula' : block.table ? 'table' : null);
    if (kind) seen[kind] += 1;
    const name = kind ? `${section.id}/${kind}-${seen[kind]}` : null;
    const guide = (name && guides && guides[name]) || null;
    return <Block key={i} block={block} labels={labels} at={i} guide={guide} name={name} />;
  });
}

// Una sezione: aperta, o chiusa con il titolo che la apre; la sua guida, se c'e', subito sotto il titolo
function Section({ section, collapsed, labels, guides, onToggle }) {
  const ref = useRef(null);
  const Tag = HEADINGS[section.level];
  const className = section.level === 0 ? 'th-section' : 'th-subsection';
  const heading = <Tag id={section.id} tabIndex={-1} className="hw1-anchor">{section.title}</Tag>;
  const blocks = blocksOf(section, labels, guides);
  const guide = (guides && blocks.length && guides[section.id]) || null;
  const help = guide && <TheoryGuide guide={guide} subject={ref} region="section" name={section.id} />;
  // a section with content that starts closed: its title, in the summary of the details, opens it
  if (collapsed && blocks.length) {
    return (
      <details ref={ref} className={`${className} th-fold`} onToggle={onToggle}>
        <summary>{heading}</summary>
        {help}
        {blocks}
      </details>
    );
  }
  return (
    <section ref={ref} className={className}>
      {heading}
      {help}
      {blocks}
    </section>
  );
}

/** The guides of the page: given, or loaded after it by a function that imports them (null until they arrive). */
function useGuides(guides) {
  const later = typeof guides === 'function';
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (!later) return undefined;
    let alive = true;
    guides()
      .then((module) => alive && setLoaded(module.default))
      .catch((error) => console.error(`TheoryPage: le guide non arrivano (${error.message})`));
    return () => {
      alive = false;
    };
  }, [guides, later]);
  return later ? loaded : guides;
}

const TheoryPage = ({ slug, theory, guides: given = null }) => {
  const guides = useGuides(given);
  const { t, language } = useLanguage();
  const hw = STATISTICS_HOMEWORK.find((h) => h.slug === slug);
  const text = theory[language];
  const titleRef = useRef(null);
  const articleRef = useRef(null);
  const collapsed = !!theory.collapsed;
  // the sections with content start closed: how many there are, and how many are open
  const foldCount = collapsed ? text.sections.filter((s) => s.blocks && s.blocks.length).length : 0;
  const [openCount, setOpenCount] = useState(0);
  const folds = () => (articleRef.current ? [...articleRef.current.querySelectorAll('details.th-fold')] : []);
  const countOpen = () => setOpenCount(folds().filter((d) => d.open).length);
  const allOpen = foldCount > 0 && openCount === foldCount;
  const toggleAll = () => {
    const open = !allOpen;
    for (const d of folds()) d.open = open;
    countOpen();
  };
  // on paper every section is open
  useEffect(() => {
    if (!collapsed) return undefined;
    const openAll = () => {
      const all = articleRef.current ? articleRef.current.querySelectorAll('details.th-fold') : [];
      for (const d of all) d.open = true;
    };
    window.addEventListener('beforeprint', openAll);
    return () => window.removeEventListener('beforeprint', openAll);
  }, [collapsed]);

  const toc = useMemo(
    () => ({
      sections: [...(text.summary ? [{ id: 'th-summary', title: t('statistics.theorySummary'), level: 0 }] : []), ...text.sections.map(({ id, title, level }) => ({ id, title, level }))],
      labels: { button: t('statistics.theoryIndex'), title: t('statistics.theoryIndexTitle'), close: t('statistics.theoryClose') },
    }),
    [text, t],
  );
  const labels = { answer: t('statistics.theoryAnswer') };

  const backToTop = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    if (titleRef.current) titleRef.current.focus({ preventScroll: true });
  };

  return (
    <StatisticsLayout title={`${hw.name} - ${t('statistics.theory')}`} terminal={[`> ./open_theory.sh --${slug}`, ...t('statistics.homeworkTerminal')]} index={toc}>
      <article ref={articleRef} className="box post th-page">
        <header className="hw-title">
          <h2 ref={titleRef} tabIndex={-1}>{`${hw.name} - ${t('statistics.theory')}`}</h2>
          <HomeworkIndex sections={toc.sections} labels={toc.labels} />
        </header>

        {text.intro.map((p, i) => <p key={i}>{p}</p>)}
        <p className="th-open-homework">
          <Link to={`/statistics/${slug}`} className="button alt icon solid fa-flask">{t('statistics.theoryOpenHomework')}</Link>
        </p>

        {text.summary && (
          <section className="th-summary" aria-labelledby="th-summary">
            <h3 id="th-summary" tabIndex={-1} className="hw1-anchor">{t('statistics.theorySummary')}</h3>
            <ul className="th-list">
              {text.summary.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </section>
        )}
        {foldCount > 0 && (
          <p className="th-fold-all">
            <button type="button" className="button alt small" onClick={toggleAll} aria-pressed={allOpen}>{allOpen ? t('statistics.theoryCloseAll') : t('statistics.theoryOpenAll')}</button>
          </p>
        )}

        {text.sections.map((section) => <Section key={section.id} section={section} collapsed={collapsed} labels={labels} guides={guides} onToggle={countOpen} />)}

        <div className="hw-bottom-actions">
          <Link to="/statistics" className="button alt icon solid fa-arrow-left">{t('statistics.backToList')}</Link>
          <Link to={`/statistics/${slug}`} className="button alt icon solid fa-flask">{t('statistics.theoryOpenHomework')}</Link>
          <button type="button" className="button alt icon solid fa-arrow-up" onClick={backToTop}>{t('statistics.backToTop')}</button>
        </div>
      </article>
    </StatisticsLayout>
  );
};

export default TheoryPage;
