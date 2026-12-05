// src/pages/distributed/NotesDoc.jsx
// Una lezione impaginata dai blocchi di parseNotes.js: titoli numerati,
// paragrafi, elenchi, formule, pseudo-codici, tabelle e figure, con gli stili
// delle pagine di teoria di Statistics. Ogni blocco porta la sua posizione
// (data-b): al cambio di lingua la pagina resta sullo stesso blocco.
import React from 'react';
import { useLanguage } from '../../contexts/languageContext';
import Tex from './Tex';
import { figure } from './figures';
import '../../i18n/distributed';

// KaTeX compone una formula con blocchi inline-block, e dopo un blocco cosi'
// il browser puo' andare a capo anche davanti a una virgola, che resterebbe in
// testa alla riga. Per questo la punteggiatura che segue una formula sta con
// la formula in uno span che non va a capo (ds-nobr, in distributed.css).
const PUNCTUATION = /^[,.;:!?)\]]+/;

function glued(node) {
  return node && node.t === 'text' ? node.v.match(PUNCTUATION) : null;
}

/** Il testo di un blocco: grassetto, corsivo, codice e formule. */
export function Inline({ nodes }) {
  return nodes.map((node, i) => {
    switch (node.t) {
      case 'strong':
        return <strong key={i}><Inline nodes={node.c} /></strong>;
      case 'em':
        return <em key={i}><Inline nodes={node.c} /></em>;
      case 'code':
        return <code key={i}>{node.v}</code>;
      case 'math': {
        const punctuation = glued(nodes[i + 1]);
        if (!punctuation) return <Tex key={i} tex={node.v} />;
        return <span key={i} className="ds-nobr"><Tex tex={node.v} />{punctuation[0]}</span>;
      }
      case 'dmath':
        return <Tex key={i} tex={node.v} display />;
      default: {
        const punctuation = i > 0 && nodes[i - 1].t === 'math' ? glued(node) : null;
        return punctuation ? node.v.slice(punctuation[0].length) : node.v;
      }
    }
  });
}

function List({ list, index }) {
  const Tag = list.ordered ? 'ol' : 'ul';
  return (
    <Tag className="th-list ds-list" start={list.ordered && list.start !== 1 ? list.start : undefined} data-b={index}>
      {list.items.map((item, i) => (
        <li key={i}>
          <Inline nodes={item.inline} />
          {item.lists.map((nested, j) => <List key={j} list={nested} />)}
        </li>
      ))}
    </Tag>
  );
}

// Una figura con il suo numero e la didascalia. Larghezza e altezza sono
// scritte nell'immagine: il posto e' gia' suo prima che il file arrivi, e la
// pagina non salta. Il collegamento apre il file da solo, dove si ingrandisce
// (sul telefono i disegni larghi diventano piccoli).
function Figure({ block, index }) {
  const { t } = useLanguage();
  const image = figure(block.name);
  return (
    <figure className="ds-figure" data-b={index}>
      {image && (
        <a href={image.src} target="_blank" rel="noopener" title={t('distributed.figureOpen')}>
          <img src={image.src} alt={block.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
        </a>
      )}
      <figcaption>
        <strong>{t('distributed.figure')} {block.number}.</strong> <Inline nodes={block.inline} />
      </figcaption>
    </figure>
  );
}

function Block({ block, index }) {
  switch (block.type) {
    case 'heading': {
      const Tag = block.level === 0 ? 'h3' : 'h4';
      return (
        <Tag id={block.id} tabIndex={-1} data-b={index} className={`hw1-anchor ds-heading ds-heading-${block.level}`}>
          {block.number} <Inline nodes={block.inline} />
        </Tag>
      );
    }
    case 'list':
      return <List list={block} index={index} />;
    case 'math':
      return <p className="ds-formula" data-b={index}><Tex tex={block.tex} display /></p>;
    case 'code':
      return (
        <figure className="lab-code ds-code" data-b={index}>
          {block.label && <figcaption>{block.label}</figcaption>}
          <pre tabIndex={0}>{block.text}</pre>
        </figure>
      );
    case 'figure':
      return <Figure block={block} index={index} />;
    case 'table':
      return (
        <div className="ds-table-scroll" data-b={index}>
          <table className="hw1-table th-table ds-table">
            <thead><tr>{block.head.map((cell, j) => <th key={j}><Inline nodes={cell} /></th>)}</tr></thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>{row.map((cell, j) => <td key={j}><Inline nodes={cell} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return <p data-b={index}><Inline nodes={block.inline} /></p>;
  }
}

const NotesDoc = ({ blocks }) => blocks.map((block, i) => <Block key={i} block={block} index={i} />);

export default NotesDoc;
