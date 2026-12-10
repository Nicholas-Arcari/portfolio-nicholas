// src/pages/statistics/Homework10.jsx
// Homework #10 di Statistics: lo scheletro pronto prima della consegna, con
// la struttura degli altri homework (la consegna, il compito, i test
// statistici, il contesto storico, le conclusioni) e gli strumenti gia' al
// lavoro: il generatore messo alla prova su un campione, con i comandi e il
// grafico interattivo, e le verifiche dei calcoli. Quando arriva la
// consegna, le sue sezioni entrano qui nello stesso ordine del testo, e il
// riquadro "Scarica il codice" torna nella barra laterale (il programma
// scaricabile e' gia' in hw10/standalone, ma la build non lo pubblica ancora).
//
// Qui c'e' solo la pagina React. I calcoli e i grafici sono in
// hw10/homework10.js, i testi in hw10/texts.js e la logica di presentazione
// in hw10/view.js: sono gli stessi file da cui la build ricava il programma
// scaricabile (build/homework-standalone.js), cosi' la pagina e il download
// non possono raccontare due cose diverse.
import React, { useMemo } from 'react';
import { useLanguage } from '../../contexts/languageContext';
import { useTheme } from '../../contexts/themeContext';
import HomeworkShell from './HomeworkShell';
import { ChartControls } from './chartkit/ChartControls';
import { ChartFigure } from './chartkit/ChartFigure';
import { useModel } from './chartkit/useModel';
import * as hw from './hw10/homework10';
import * as view from './hw10/view';
import { HW10_TEXTS, originalAssignment } from './hw10/texts';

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

const Paras = ({ list }) => (Array.isArray(list) ? list : [list]).filter(Boolean).map((t, i) => <p key={i}>{t}</p>);

const Check = ({ ok, children }) => <p className={ok ? 'hw2-check is-ok' : 'hw2-check is-bad'}>{children}</p>;

const Formulas = ({ children }) => <pre tabIndex={0} className="hw1-formulas">{children}</pre>;

const TableTitle = ({ children }) => <p className="hw1-table-title"><strong>{children}</strong></p>;

const Caption = ({ children, live = 'polite' }) => <div className="hw1-caption hw4-line" aria-live={live}><p><strong>{children}</strong></p></div>;

// Un grafico interattivo (chartkit/ChartFigure.jsx): disegnato da
// homework10.js, con l'etichetta sotto il puntatore, la legenda a pulsanti,
// lo zoom e il lettore dell'animazione.
const Figure = (props) => <ChartFigure lib={hw} schedule={view.scheduleFrameJob} {...props} />;

// --- 0. La consegna -------------------------------------------------------------------------------

const Assignment = React.memo(function Assignment({ text }) {
  const blocks = originalAssignment();
  return (
    <section className={SECTION}>
      <Title id="hw10-assignment" level={0}>{text.sections.assignment}</Title>
      <Paras list={text.assignment.intro} />
      <details className="hw1-original" open>
        <summary>{text.assignment.originalTitle}</summary>
        {blocks.length === 0 ? (
          <p className="hw1-note">{text.assignment.missing}</p>
        ) : (
          <>
            <p className="hw1-note">{text.assignment.originalNote}</p>
            <blockquote lang="en">
              {blocks.map((block, i) => {
                if (block.type === 'title') return <p key={i}><strong>{block.text}</strong></p>;
                if (block.type === 'list') return <ul key={i}>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
                if (block.type === 'link') return <p key={i}><a href={block.href} target="_blank" rel="noopener noreferrer">{block.text}</a></p>;
                return <p key={i}>{block.text}</p>;
              })}
            </blockquote>
          </>
        )}
      </details>
    </section>
  );
});

// --- 1.1 Il generatore alla prova ------------------------------------------------------------------

const Generator = ({ params, setParams, sample, text, palette }) => {
  const G = text.generator;
  const { decimal } = text.fmt;
  const controls = useMemo(() => view.controls.sample(text.controls), [text]);
  const data = useMemo(() => view.sampleData(sample, decimal), [sample, decimal]);
  const animation = useMemo(() => view.sampleAnimation(sample, data), [sample, data]);
  const legend = useMemo(() => view.legends.sample(text.legends), [text]);
  const tip = useMemo(() => view.tips.sample(sample, text.tips), [sample, text]);
  return (
    <>
      <Paras list={G.intro} />
      <Formulas>{G.formulas}</Formulas>
      <ChartControls controls={controls} params={params} onChange={setParams} />
      <div className="hw1-charts">
        <Figure title={G.chartTitle(sample)} draw={hw.drawHistogram} data={data} palette={palette} tip={tip} wide legend={legend} note={G.note} animation={animation} />
      </div>
      <Caption>{G.readout(sample, hw.LAWS[sample.law])}</Caption>
      <p>{G.after}</p>
    </>
  );
};

// --- 1.2 Le verifiche --------------------------------------------------------------------------------

const Verify = React.memo(function Verify({ text }) {
  const V = text.checks;
  const checks = useMemo(() => hw.verifyAll(), []);
  const ok = checks.filter((r) => r.ok).length;
  const groups = hw.CHECK_GROUPS.map((group) => ({ group, rows: checks.filter((r) => r.group === group) }));
  return (
    <>
      <p>{V.intro}</p>
      <Check ok={ok === checks.length}><strong>{V.summary(ok, checks.length)}</strong></Check>
      <details className="hw2-details">
        <summary>{V.details(checks.length)}</summary>
        {groups.map((g) => (
          <React.Fragment key={g.group}>
            <TableTitle>{V.groups[g.group]}</TableTitle>
            <table className="hw1-table hw1-discussion-table hw2-vectors hw3-checks">
              <thead>
                <tr><th>{V.cols.check}</th><th>{V.cols.expected}</th><th>{V.cols.actual}</th><th>{V.cols.result}</th></tr>
              </thead>
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.name}>
                    <th data-label={V.cols.check}>{r.name}</th>
                    <td data-label={V.cols.expected}><code>{r.expected}</code></td>
                    <td data-label={V.cols.actual}><code>{r.actual}</code></td>
                    <td data-label={V.cols.result} className={r.ok ? 'is-ok' : 'is-bad'}>
                      <span aria-label={r.ok ? V.ok : V.failed}>{r.ok ? '✓' : '✗'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </React.Fragment>
        ))}
      </details>
    </>
  );
});

// --- 2. Il riepilogo dei test statistici ---------------------------------------------------------------

const TestsSummary = ({ rows, text }) => {
  const T = text.tests;
  return (
    <section className={SECTION}>
      <Title id="hw10-tests" level={0}>{text.sections.tests}</Title>
      <p>{T.intro}</p>
      <table className="hw1-table hw1-discussion-table hw2-summary hw3-summary">
        <thead>
          <tr><th>{T.cols.subject}</th><th>{T.cols.hypothesis}</th><th>{T.cols.statistic}</th><th>{T.cols.p}</th><th>{T.cols.verdict}</th><th>{T.cols.expected}</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const c = view.testCells(r, text);
            return (
              <tr key={r.key} className={c.rejected ? 'is-rejected' : ''}>
                <th data-label={T.cols.subject}>{c.subject}</th>
                <td data-label={T.cols.hypothesis}>{c.hypothesis}</td>
                <td data-label={T.cols.statistic}>{c.statistic}</td>
                <td data-label={T.cols.p}>{c.p}</td>
                <td data-label={T.cols.verdict}>{c.verdict}</td>
                <td data-label={T.cols.expected}>{c.expected}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
};

// --- La pagina ------------------------------------------------------------------------------------------

const Homework10 = () => {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const text = HW10_TEXTS[language] || HW10_TEXTS.en;
  const palette = PALETTES[theme === 'dark' ? 'dark' : 'light'];
  const S = text.sections;
  // il campione della 1.1, che leggono il grafico, la sua frase e il riepilogo dei test
  const [{ params }, model] = useModel(view.MODELS.sample);
  const sample = useMemo(() => hw.drawSample(params), [params]);
  const testRows = useMemo(() => view.testRows(sample), [sample]);
  const toc = useMemo(
    () => ({
      sections: view.tocEntries(S),
      labels: { button: text.ui.index, title: text.ui.indexTitle, close: text.ui.close },
    }),
    [S, text.ui],
  );

  return (
    <HomeworkShell slug="homework-10" toc={toc}>
      <Assignment text={text} />

      <section className={SECTION}>
        <Title id="hw10-task" level={0}>{S.task}</Title>
        <Paras list={text.task.intro} />

        <Title id="hw10-generator" level={1}>{S.generator}</Title>
        <Generator params={params} setParams={model.setParams} sample={sample} text={text} palette={palette} />

        <Title id="hw10-checks" level={1}>{S.checks}</Title>
        <Verify text={text} />
      </section>

      <TestsSummary rows={testRows} text={text} />

      <section className={SECTION}>
        <Title id="hw10-history" level={0}>{S.history}</Title>
        <Paras list={text.history.intro} />
      </section>

      <section className={SECTION}>
        <Title id="hw10-conclusion" level={0}>{S.conclusion}</Title>
        <Paras list={text.conclusion.paras} />
      </section>
    </HomeworkShell>
  );
};

export default Homework10;
