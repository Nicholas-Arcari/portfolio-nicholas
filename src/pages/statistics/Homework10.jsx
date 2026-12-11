// src/pages/statistics/Homework10.jsx
// Homework #10 di Statistics. La prima parte modifica la simulazione
// precedente (il processo di Poisson a passi brevi dell'Homework #9, con la
// passeggiata del #3 come ponte) perche' generi il moto browniano geometrico
// e il processo di Ornstein-Uhlenbeck, e ne confronta le traiettorie; poi
// l'errore del metodo di Eulero-Maruyama, il test che riconosce il processo
// da una traiettoria sola, e due serie vere (le scansioni SSH di DShield, il
// prezzo di Ethereum). La seconda dimostra che la Poisson e' il limite della
// multinomiale e misura quanto manca. La terza dimostra le disuguaglianze di
// Markov e di Chebyshev, anche per le leggi continue, con quelle piu' strette
// e le soglie di un allarme.
//
// Qui c'e' solo la pagina React, ed e' un lettore: ogni sezione e' descritta
// in hw10/view.js come una lista di blocchi (paragrafi, formule, comandi,
// grafici, tabelle, maniglie da trascinare), e questo file sa soltanto come
// si mostra ogni tipo di blocco. Il programma scaricabile legge gli stessi
// blocchi con un altro lettore (hw10/standalone/app.js): la pagina e il
// download non possono raccontare due cose diverse. I calcoli sono in
// hw10/homework10.js, i testi in hw10/texts.js, i dati delle due serie in
// hw10/series.js.
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useLanguage } from '../../contexts/languageContext';
import { useTheme } from '../../contexts/themeContext';
import HomeworkShell from './HomeworkShell';
import { ChartControls } from './chartkit/ChartControls';
import { ChartFigure } from './chartkit/ChartFigure';
import { useChartTools } from './chartkit/ChartTools';
import { createSourceChart } from './chartkit/kitSource';
import { createModel } from './chartkit/kitSpec';
import { zoomPan } from './chartkit/kitPlugins';
import { ChartLegend } from './ChartLegend';
import { hiddenParts, useHidden } from './legendState';
import * as hw from './hw10/homework10';
import * as view from './hw10/view';
import { HW10_TEXTS } from './hw10/texts';

const DOWNLOADS = `${import.meta.env.BASE_URL}downloads/statistics/`;

const PALETTES = {
  light: hw.DEFAULT_PALETTE,
  dark: {
    background: '#111111',
    text: '#d6d6d6',
    grid: '#262626',
    bars: '#7986cb',
    reference: '#ff6b81',
    highlight: '#ff6b81',
    series: ['#7986cb', '#ff6b81', '#4fb39c', '#ffca28', '#ba68c8', '#4dd0e1', '#9e9e9e', '#bcaaa4', '#d4e157', '#ffa726', '#64b5f6', '#f06292'],
  },
};

const HEADINGS = ['h3', 'h4', 'h5'];
const SECTION = 'hw1-section hw2 hw3 hw4 hw5 hw6';

// Un titolo di sezione: id per l'indice, tabIndex -1 perche' l'indice ci
// porti anche il focus della tastiera.
const Title = ({ id, level, children }) => {
  const Tag = HEADINGS[level];
  return <Tag id={id} tabIndex={-1} className="hw1-anchor">{children}</Tag>;
};

const TableTitle = ({ children }) => <p className="hw1-table-title"><strong>{children}</strong></p>;

// --- I blocchi che si manovrano -----------------------------------------------------------------------

// Un grafico interattivo (chartkit/ChartFigure.jsx), disegnato da homework10.js
const Figure = ({ block, page, wide = true, shared = {} }) => (
  <ChartFigure lib={hw} schedule={view.scheduleFrameJob} palette={page.palette} wide={wide} title={block.title} draw={block.draw} data={block.data} tip={block.tip} legend={block.legend} note={block.note} link={block.link} animation={block.animation} handles={block.handles} pending={block.pending} guide={block.guide} format={block.format} {...shared} />
);

// Le parti nascoste dalla legenda di un editor, come lista che non cambia finche' non si preme un pulsante
function useHiddenParts(legend) {
  const [off, toggle] = useHidden();
  const key = hiddenParts(legend, off).join(' ');
  const parts = useMemo(() => (key ? key.split(' ') : []), [key]);
  return [off, toggle, parts];
}

// Le maniglie da trascinare (attachHandlesEditor in homework10.js): il punto
// dei conteggi attesi sulla mappa, le masse di una legge. I posti delle
// maniglie stanno nel modello della sezione: quando cambiano da fuori (un
// esempio pronto) l'editor li segue (view.followBlock).
const Editor = ({ block, page }) => {
  const canvasRef = useRef(null);
  const editorRef = useRef(null);
  const chartRef = useRef(null);
  const blockRef = useRef(block);
  const { attach, tools, plugins, point } = useChartTools({ guide: block.guide, format: block.format });
  const { palette, decimal } = page;
  const [off, toggle, hidden] = useHiddenParts(block.legend);
  useEffect(() => {
    const canvas = canvasRef.current;
    let chart = null;
    const editor = hw.attachHandlesEditor(canvas, {
      ...block.setup,
      handles: block.handles,
      params: block.params,
      palette,
      decimal,
      hidden,
      describe: (id, state) => blockRef.current.describe(id, state),
      tip: (hit, state) => (blockRef.current.tip ? blockRef.current.tip(hit, state) : null),
      onChange: (state) => blockRef.current.onChange(state),
      requestDraw: () => chart && chart.redraw(),
    });
    editorRef.current = editor;
    chart = createSourceChart(canvas, editor, { palette, pointerLabel: hw.attachPointerLabel, plugins: [...plugins, zoomPan({ drag: false, panKeys: 'shift' })] });
    chartRef.current = chart;
    const detachTools = attach(chart);
    const observer = new ResizeObserver((entries) => {
      const width = Math.round(entries[entries.length - 1].contentRect.width);
      if (width > 0) chart.resize(width);
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      detachTools();
      chart.destroy();
      editor.destroy();
      editorRef.current = null;
      chartRef.current = null;
    };
    // the editor is made once; the effects below give it every new value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    blockRef.current = block;
    if (editorRef.current) view.followBlock(editorRef.current, block);
  }, [block]);
  useEffect(() => {
    if (editorRef.current) editorRef.current.setPalette(palette);
    if (chartRef.current) chartRef.current.setPalette(palette);
  }, [palette]);
  useEffect(() => {
    if (editorRef.current) editorRef.current.setDecimal(decimal);
  }, [decimal]);
  useEffect(() => {
    if (editorRef.current) editorRef.current.setHidden(hidden);
  }, [hidden]);
  return (
    <>
      <div className="kit-stage kit-source">
        <div className="kit-plot">
          <canvas ref={canvasRef} className={`hw1-canvas hw7-editor hw10-${block.name}`} tabIndex={0} role="application" aria-label={block.label} />
        </div>
        {tools}
      </div>
      <ChartLegend items={block.legend} palette={palette} hidden={off} onToggle={toggle} onPoint={point} />
    </>
  );
};

// --- Le tabelle ------------------------------------------------------------------------------------------

// Numeri: senza le colonne e le righe delle parti che una legenda ha nascosto
const Table = ({ block, hidden = [] }) => {
  const shown = (part) => !part || !hidden.includes(part);
  const columns = block.headers.map((c) => shown(c.part));
  return (
    <>
      <TableTitle>{block.title}</TableTitle>
      <div tabIndex={0} className="hw1-scroll hw10-whole">
        <table id={block.id} className={`hw1-table hw1-compact${block.wide ? ' hw9-wide' : ''}`}>
          <thead>
            <tr>{block.headers.map((c, i) => (columns[i] ? <th key={i} scope="col">{c.text}</th> : null))}</tr>
          </thead>
          <tbody>
            {block.rows.map((r, k) => (shown(r.part) ? (
              <tr key={k} className={r.current ? 'is-current' : undefined}>
                {r.cells.map((c, i) => {
                  if (!columns[i]) return null;
                  return c.head ? <th key={i} scope="row">{c.text}</th> : <td key={i}>{c.text}</td>;
                })}
              </tr>
            ) : null))}
          </tbody>
        </table>
      </div>
      {block.note && <p className="hw1-note">{block.note}</p>}
    </>
  );
};

// Un grafico e la tabella che la sua legenda sfoltisce
const Linked = ({ block, page }) => {
  const [off, toggle] = useHidden();
  return (
    <>
      <div className="hw1-charts"><Figure block={block.figure} page={page} shared={{ hidden: off, onToggle: toggle }} /></div>
      <Table block={block.table} hidden={hiddenParts(block.figure.legend, off)} />
    </>
  );
};

const CARDS = {
  words: 'hw1-table hw1-discussion-table',
  checks: 'hw1-table hw1-discussion-table hw2-vectors hw3-checks',
  tests: 'hw1-table hw1-discussion-table hw2-summary hw3-summary',
};

const CardText = ({ cell }) => {
  if (cell.code) return <code>{cell.text}</code>;
  return cell.label ? <span aria-label={cell.label}>{cell.text}</span> : cell.text;
};

// Parole: sui telefoni ogni riga diventa una scheda, con il nome della colonna davanti a ogni cella
const Cards = ({ block }) => (
  <table className={CARDS[block.kind]}>
    <thead>
      <tr>{block.headers.map((x, i) => <th key={i} scope="col">{x}</th>)}</tr>
    </thead>
    <tbody>
      {block.rows.map((r, k) => (
        <tr key={k} className={r.rejected ? 'is-rejected' : undefined}>
          {r.cells.map((c, i) => {
            if (c.head) return <th key={i} scope="row" data-label={block.headers[i]}><CardText cell={c} /></th>;
            const outcome = c.ok === undefined ? undefined : c.ok ? 'is-ok' : 'is-bad';
            return <td key={i} data-label={block.headers[i]} className={outcome}><CardText cell={c} /></td>;
          })}
        </tr>
      ))}
    </tbody>
  </table>
);

// --- Il lettore: come si mostra ogni tipo di blocco --------------------------------------------------------

const READERS = {
  paras: ({ block }) => block.list.map((t, i) => <p key={i}>{t}</p>),
  bold: ({ block }) => <p><strong>{block.text}</strong></p>,
  formulas: ({ block }) => <pre tabIndex={0} className="hw1-formulas">{block.text}</pre>,
  note: ({ block }) => <p className="hw1-note">{block.text}</p>,
  pending: ({ block }) => <p className="hw1-note hw1-pending" role="status">{block.text}</p>,
  subtitle: ({ block }) => <TableTitle>{block.text}</TableTitle>,
  caption: ({ block }) => <div className="hw1-caption hw4-line" aria-live="polite"><p><strong>{block.text}</strong></p></div>,
  check: ({ block }) => <p className={block.ok ? 'hw2-check is-ok' : 'hw2-check is-bad'}><strong>{block.text}</strong></p>,
  controls: ({ block, page }) => {
    const { params, pending } = page.states[block.model];
    return <ChartControls controls={block.list} params={params} onChange={(next) => page.set(block.model, next)} pending={pending} />;
  },
  buttons: ({ block }) => (
    <div className="hw3-choices" role="group" aria-label={block.label}>
      {block.label && <span className="hw3-choices-label">{block.label}</span>}
      {block.list.map((b) => <button key={b.key} type="button" className="button alt" aria-pressed={b.pressed} onClick={b.run}>{b.label}</button>)}
    </div>
  ),
  charts: ({ block, page }) => (
    <div className="hw1-charts">{block.list.map((f) => <Figure key={f.key} block={f} page={page} wide={block.list.length === 1} />)}</div>
  ),
  linked: Linked,
  table: ({ block }) => <Table block={block} />,
  editor: Editor,
  cards: Cards,
  details: ({ block, page }) => (
    <details className={block.kind === 'original' ? 'hw1-original' : 'hw2-details'} open={!!block.open}>
      <summary>{block.summary}</summary>
      <Blocks list={block.blocks} page={page} />
    </details>
  ),
  quote: ({ block }) => <blockquote lang="en"><ul>{block.items.map((t) => <li key={t}>{t}</li>)}</ul></blockquote>,
  timeline: ({ block }) => (
    <ol className="hw2-timeline">
      {block.items.map((e) => (
        <li key={`${e.year}-${e.title}`} className={e.task ? 'is-task' : 'is-context'}>
          <span className="hw2-year">{e.year}</span>
          <div>
            <strong>{e.title}</strong>
            <p>{e.text}</p>
          </div>
        </li>
      ))}
    </ol>
  ),
  sources: ({ block }) => (
    <ul className="hw1-note">
      {block.items.map((s) => <li key={s.href}>{`${s.text} `}<a href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}
    </ul>
  ),
};

// `page` e' quello che serve a mostrare un blocco: la tavolozza, la virgola o il punto, lo stato dei modelli della sezione e come cambiarli
const Blocks = ({ list, page }) =>
  list.map((block) => {
    const Reader = READERS[block.type];
    return <Reader key={block.key} block={block} page={page} />;
  });

// --- La pagina ------------------------------------------------------------------------------------------------

// Una sezione: segue i modelli che usa, e si rifa' quando uno di loro cambia
const Section = React.memo(function Section({ section, homework, text, palette }) {
  const store = useMemo(() => view.joinModels(homework.models, section.uses), [homework, section]);
  const list = useSyncExternalStore(store.subscribe, store.get);
  const blocks = useMemo(() => view.blocksOf(section, list, { text, set: homework.set }), [section, list, text, homework]);
  const page = useMemo(
    () => ({ palette, decimal: text.fmt.decimal, set: homework.set, states: Object.fromEntries(section.uses.map((key, i) => [key, list[i]])) }),
    [palette, text, homework, section, list],
  );
  return (
    <>
      <Title id={section.id} level={section.level}>{text.sections[section.key]}</Title>
      <Blocks list={blocks} page={page} />
    </>
  );
});

const Homework10 = () => {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const text = HW10_TEXTS[language] || HW10_TEXTS.en;
  const palette = PALETTES[theme === 'dark' ? 'dark' : 'light'];
  // i modelli di tutte le sezioni, creati una volta: le simulazioni partono dopo il primo disegno, una alla volta
  const [homework] = useState(() => view.createModels(createModel));
  useEffect(() => {
    homework.start();
    return () => homework.destroy();
  }, [homework]);
  const toc = useMemo(
    () => ({
      sections: view.tocEntries(text.sections),
      labels: { button: text.ui.index, title: text.ui.indexTitle, close: text.ui.close },
    }),
    [text],
  );
  const show = useCallback((s) => <Section key={s.id} section={s} homework={homework} text={text} palette={palette} />, [homework, text, palette]);

  const sidebar = (
    <section>
      <ul className="divided">
        <li>
          <article className="box highlight hw1-download">
            <header><h3>{text.download.title}</h3></header>
            <p>{text.download.text}</p>
            <p className="hw1-note">{text.download.contents}</p>
            <a href={`${DOWNLOADS}homework10.zip`} download="homework10.zip" className="button icon solid fa-download">{text.download.zip}</a>
            <a href={`${DOWNLOADS}homework10/index.html?lang=${language === 'en' ? 'en' : 'it'}`} target="_blank" rel="noopener noreferrer" className="button alt icon solid fa-external-link-alt">{text.download.online}</a>
          </article>
        </li>
      </ul>
    </section>
  );

  return (
    <HomeworkShell slug="homework-10" sidebar={sidebar} toc={toc}>
      {view.GROUPS.map((group) => (
        <section key={group[0].id} className={view.isFar(group) ? `${SECTION} hw2-far` : SECTION}>
          {group.map((s) => (view.isTry(s) ? <div key={s.id} className="hw4-try">{show(s)}</div> : show(s)))}
        </section>
      ))}
    </HomeworkShell>
  );
};

export default Homework10;
