// src/pages/statistics/Homework8.jsx
// Homework #8 di Statistics: la correlazione e la regressione. Su un dataset
// (X, Y) a scelta, un campione simulato, i punti di chi legge, due colonne
// di NSL-KDD, il quartetto di Anscombe o le altezze di Galton, la pagina
// costruisce la covarianza e r, ne da' la geometria, i limiti, la legge nel
// campione e le versioni di rango; poi risolve il problema della
// regressione (il funzionale F(a, b), con le derivate e completando i
// quadrati), disegna le due rette e verifica che r e' la media geometrica
// dei due coefficienti, anche in aritmetica esatta; infine porta tutto
// nella sicurezza: le variabili ridondanti di NSL-KDD e la correlation
// power analysis su AES. Sei riquadri "Prova" lasciano mettere le mani sui
// numeri.
//
// Qui c'e' solo la pagina React. I dati, i calcoli e i grafici sono in
// hw8/homework8.js (i record di NSL-KDD in hw8/nslkdd.js), i testi in
// hw8/texts.js e la logica di presentazione in hw8/view.js: sono gli stessi
// file da cui la build ricava il programma scaricabile
// (build/homework-standalone.js), cosi' la pagina e il download non possono
// raccontare due cose diverse. I calcoli lenti (le verifiche, le tabelle su
// tutti i dataset) partono dopo il primo disegno; la simulazione della
// legge di r avanza un poco a ogni fotogramma.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../contexts/languageContext';
import { useTheme } from '../../contexts/themeContext';
import HomeworkShell from './HomeworkShell';
import { ChartFigure } from './chartkit/ChartFigure';
import { ChartLegend } from './ChartLegend';
import { hiddenParts, useHidden } from './legendState';
import { useChartTools } from './chartkit/ChartTools';
import { createSourceChart } from './chartkit/kitSource';
import { zoomPan } from './chartkit/kitPlugins';
import * as hw from './hw8/homework8';
import * as view from './hw8/view';
import { HW8_TEXTS, originalAssignment } from './hw8/texts';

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

// I campi non devono passare per correttori o completamenti
const FIELD = {
  autoComplete: 'off',
  autoCorrect: 'off',
  autoCapitalize: 'none',
  spellCheck: false,
  'data-gramm': 'false',
  'data-lpignore': 'true',
};

const hex = (bytes) => bytes.map((b) => b.toString(16).padStart(2, '0')).join('');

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

// Un grafico interattivo (chartkit/ChartFigure.jsx): disegnato da homework8.js,
// con l'etichetta sotto il puntatore, la legenda a pulsanti, la tabella
// legata (link) e lo zoom su ogni grafico con assi continui.
const Figure = (props) => <ChartFigure lib={hw} schedule={view.scheduleFrameJob} {...props} />;

// Una scelta fra pochi valori: il pulsante premuto e' quello attivo
const Choices = ({ label, options, value, onChange }) => (
  <div className="hw3-choices" role="group" aria-label={label}>
    <span className="hw3-choices-label">{label}</span>
    {options.map(([key, name]) => (
      <button key={key} type="button" className="button alt" aria-pressed={value === key} onClick={() => onChange(key)}>{name}</button>
    ))}
  </div>
);

// Un cursore su indici interi da 0 a max
const Slider = ({ id, label, valueText, max, value, onChange }) => (
  <div className="hw3-slider">
    <label htmlFor={id}>{label}</label>
    <input id={id} type="range" min={0} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={valueText} />
  </div>
);

// Una scelta da un elenco lungo (le variabili di NSL-KDD, i byte della chiave)
const Select = ({ id, label, options, value, onChange }) => (
  <div className="hw3-slider">
    <label htmlFor={id}>{label}</label>
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </select>
  </div>
);

// Un calcolo lento fatto dopo il primo disegno: la pagina compare subito, i numeri arrivano un attimo dopo
function useDeferred(compute, deps) {
  const [state, setState] = useState(null);
  useEffect(() => {
    let cancelled = false;
    const id = setTimeout(() => {
      const value = compute();
      if (!cancelled) setState({ value });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
    // the caller lists the inputs, as for useMemo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state ? state.value : null;
}

// --- 0. La consegna -------------------------------------------------------------------------------

const Assignment = React.memo(function Assignment({ text }) {
  return (
    <section className={SECTION}>
      <Title id="hw8-assignment" level={0}>{text.sections.assignment}</Title>
      <Paras list={text.assignment.intro} />
      <details className="hw1-original" open>
        <summary>{text.assignment.originalTitle}</summary>
        <p className="hw1-note">{text.assignment.originalNote}</p>
        <blockquote lang="en">
          <ul>
            {originalAssignment().map((block, i) => <li key={i}>{block.text}</li>)}
          </ul>
        </blockquote>
      </details>
    </section>
  );
});

// --- 1.1 Il dataset ---------------------------------------------------------------------------------

const DatasetControls = ({ choice, setChoice, text }) => {
  const D = text.dataset;
  const N = text.names;
  const F = text.fmt;
  const set = (patch) => setChoice((c) => ({ ...c, ...patch }));
  const variables = hw.NSL_VARIABLES.map((v) => [v, v]);
  return (
    <>
      <Choices label={D.sourceLabel} options={hw.SOURCES.map((s) => [s, N.sources[s]])} value={choice.source} onChange={(source) => set({ source })} />
      {choice.source === 'simulated' && (
        <>
          <Slider id="hw8-sim-rho" label={D.rhoLabel(hw.RHOS[choice.rho])} valueText={F.num(hw.RHOS[choice.rho], 2)} max={hw.RHOS.length - 1} value={choice.rho} onChange={(rho) => set({ rho })} />
          <Slider id="hw8-sim-n" label={D.nLabel(hw.SIM_SIZES[choice.n])} valueText={F.int(hw.SIM_SIZES[choice.n])} max={hw.SIM_SIZES.length - 1} value={choice.n} onChange={(n) => set({ n })} />
          <p className="hw1-buttons">
            <button type="button" className="button alt" onClick={() => set({ draw: choice.draw + 1 })}>{D.newSample}</button>
          </p>
        </>
      )}
      {choice.source === 'nslkdd' && (
        <>
          <div className="hw6-pair">
            <Select id="hw8-nsl-x" label={D.xLabel} options={variables.filter(([v]) => v !== choice.y)} value={choice.x} onChange={(x) => set({ x })} />
            <Select id="hw8-nsl-y" label={D.yLabel} options={variables.filter(([v]) => v !== choice.x)} value={choice.y} onChange={(y) => set({ y })} />
          </div>
          <Choices label={D.classLabel} options={[['all', N.allClasses], ...hw.CLASSES.map((c) => [c, N.classes[c]])]} value={choice.cls} onChange={(cls) => set({ cls })} />
          <Choices label={D.transformLabel} options={hw.TRANSFORMS.map((t) => [t, N.transforms[t]])} value={choice.transform} onChange={(transform) => set({ transform })} />
        </>
      )}
      {choice.source === 'anscombe' && <Choices label={D.setLabel} options={[0, 1, 2, 3].map((k) => [k, ['I', 'II', 'III', 'IV'][k]])} value={choice.set} onChange={(s) => set({ set: s })} />}
      {choice.source === 'yours' && <p className="hw1-note">{D.yoursNote}</p>}
    </>
  );
};

const DatasetStats = ({ m, label, text }) => {
  const D = text.dataset;
  const F = text.fmt;
  const rows = [
    [D.statsRows.mean, F.sig(m.meanX, 6), F.sig(m.meanY, 6)],
    [D.statsRows.sd, F.sig(m.sdX, 5), F.sig(m.sdY, 5)],
    [D.statsRows.min, F.sig(m.minX, 6), F.sig(m.minY, 6)],
    [D.statsRows.max, F.sig(m.maxX, 6), F.sig(m.maxY, 6)],
  ];
  return (
    <>
      <TableTitle>{D.statsTitle(label)}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead>
            <tr><th scope="col">{D.statsCols.quantity}</th><th scope="col">{D.statsCols.x}</th><th scope="col">{D.statsCols.y}</th></tr>
          </thead>
          <tbody>
            <tr><th scope="row">{D.statsRows.n}</th><td colSpan={2}>{F.int(m.n)}</td></tr>
            {rows.map(([name, x, y]) => <tr key={name}><th scope="row">{name}</th><td>{x}</td><td>{y}</td></tr>)}
          </tbody>
        </table>
      </div>
      {m.r !== null && <p><strong>{D.together(m)}</strong></p>}
    </>
  );
};

const DatasetSources = ({ choice, text }) => {
  const D = text.dataset;
  if (choice.source === 'galton') return <p className="hw1-note">{D.galtonSource}</p>;
  if (choice.source === 'anscombe') return <p className="hw1-note">{D.anscombeSource}</p>;
  if (choice.source !== 'nslkdd') return null;
  return (
    <>
      <details className="hw2-details">
        <summary>{D.variablesTitle}</summary>
        <div tabIndex={0} className="hw1-scroll">
          <table className="hw1-table hw1-compact">
            <thead><tr><th scope="col">{D.variablesCols.name}</th><th scope="col">{D.variablesCols.meaning}</th></tr></thead>
            <tbody>
              {hw.NSL_VARIABLES.map((v) => <tr key={v}><th scope="row"><code>{v}</code></th><td>{D.variables[v]}</td></tr>)}
            </tbody>
          </table>
        </div>
      </details>
      <p className="hw1-note">{D.citation}</p>
      <p className="hw1-buttons">
        <a href={hw.DATA_SOURCE.url} target="_blank" rel="noopener noreferrer" className="button alt small icon solid fa-external-link-alt">{D.datasetLink}</a>
        <a href={hw.DATA_SOURCE.paperUrl} target="_blank" rel="noopener noreferrer" className="button alt small icon solid fa-external-link-alt">{D.paperLink}</a>
      </p>
    </>
  );
};

const Dataset = ({ choice, setChoice, points, m, names, label, text, palette }) => {
  const D = text.dataset;
  const F = text.fmt;
  const chart = useMemo(() => (m.r === null ? null : view.scatterData(points, m, names, { decimal: F.decimal })), [points, m, names, F]);
  const legend = useMemo(() => view.legends.scatter(text), [text]);
  const tip = useMemo(() => (chart ? view.tips.scatter(chart.groups, m, names, text.tips) : null), [chart, m, names, text]);
  return (
    <>
      <p>{D.intro}</p>
      <DatasetControls choice={choice} setChoice={setChoice} text={text} />
      <DatasetStats m={m} label={label} text={text} />
      {chart ? (
        <div className="hw1-charts">
          <Figure title={D.chartTitle(names)} draw={hw.drawPlane} data={chart.data} palette={palette} tip={tip} wide legend={legend} note={chart.data.points[0].weights ? D.weightsNote : null} />
        </div>
      ) : (
        <p>{D.constant(m.constantX ? names.x : names.y)}</p>
      )}
      <DatasetSources choice={choice} text={text} />
    </>
  );
};

// --- Prova: i vostri punti ----------------------------------------------------------------------------

// I punti da trascinare (attachPointsEditor in homework8.js): il canvas resta
// lo stesso, cambiano i punti, la tavolozza, i decimali e i nomi.
const PointsEditor = ({ points, onChange, palette, decimal, labels, label, hidden }) => {
  const ref = useRef(null);
  const controls = useRef(null);
  const chartRef = useRef(null);
  const { attach, tools } = useChartTools();
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  }, [onChange]);
  useEffect(() => {
    const canvas = ref.current;
    let chart = null;
    const editor = hw.attachPointsEditor(canvas, { xs: points.xs, ys: points.ys, onChange: (p) => change.current(p), palette, decimal, labels, hidden, requestDraw: () => chart && chart.redraw() });
    controls.current = editor;
    chart = createSourceChart(canvas, editor, { palette, pointerLabel: hw.attachPointerLabel, plugins: [zoomPan({ drag: false, panKeys: 'shift' })] });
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
      controls.current = null;
      chartRef.current = null;
    };
    // the editor is created once; the effects below pass it the new values
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // points typed or pasted (not those the editor itself sent): the editor takes them and fits its axes
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const now = c.points();
    const same = now.xs.length === points.xs.length && now.xs.every((v, i) => v === points.xs[i] && now.ys[i] === points.ys[i]);
    if (!same) c.setPoints(points.xs, points.ys);
  }, [points]);
  useEffect(() => {
    if (controls.current) controls.current.setPalette(palette);
    if (chartRef.current) chartRef.current.setPalette(palette);
  }, [palette]);
  useEffect(() => {
    if (controls.current) controls.current.setDecimal(decimal);
  }, [decimal]);
  useEffect(() => {
    if (controls.current) controls.current.setLabels(labels);
  }, [labels]);
  useEffect(() => {
    if (controls.current) controls.current.setHidden(hidden);
  }, [hidden]);
  return (
    <div className="kit-stage kit-source">
      <div className="kit-plot">
        <canvas ref={ref} className="hw1-canvas hw7-editor" tabIndex={0} role="application" aria-label={label} />
      </div>
      {tools}
    </div>
  );
};

const TryPoints = ({ yours, setYours, inUse, onUse, text, palette }) => {
  const T = text.tryPoints;
  const F = text.fmt;
  const [draft, setDraft] = useState(() => ({ text: hw.formatPoints(yours.xs, yours.ys, F.decimal), header: false }));
  const read = useMemo(() => hw.parsePoints(draft.text, { header: draft.header }), [draft]);
  const m = useMemo(() => hw.bivariate(yours.xs, yours.ys), [yours]);
  const labels = useMemo(() => ({ point: T.point, xName: yours.names ? yours.names.x : 'X', yName: yours.names ? yours.names.y : 'Y' }), [T, yours.names]);
  const editorPoints = useMemo(() => (yours.xs.length <= hw.EDITOR_MAX ? yours : { xs: yours.xs.slice(0, hw.EDITOR_MAX), ys: yours.ys.slice(0, hw.EDITOR_MAX) }), [yours]);
  const legend = useMemo(() => view.legends.scatter(text), [text]);
  const [off, toggle] = useHidden();
  const offKey = hiddenParts(legend, off).join(' ');
  const hidden = useMemo(() => (offKey ? offKey.split(' ') : []), [offKey]);
  // the text follows the points dragged in the chart
  const fromEditor = (p) => {
    setYours((y) => ({ ...y, xs: p.xs, ys: p.ys }));
    setDraft((d) => ({ ...d, text: hw.formatPoints(p.xs, p.ys, F.decimal), header: false }));
  };
  const typed = (value, header) => {
    const next = { text: value.slice(0, 2000000), header };
    setDraft(next);
    const r = hw.parsePoints(next.text, { header });
    if (r.ok) setYours({ xs: r.xs, ys: r.ys, names: r.names });
  };
  const reset = () => {
    const xs = Float64Array.from(hw.START_POINTS.xs);
    const ys = Float64Array.from(hw.START_POINTS.ys);
    setYours({ xs, ys, names: null });
    setDraft({ text: hw.formatPoints(xs, ys, F.decimal), header: false });
  };
  const errors = T.errors;
  let error = '';
  if (!read.ok) error = read.error === 'line' ? errors.line(read.line, read.text) : errors[read.error];
  return (
    <div className="hw4-try">
      <Title id="hw8-try-points" level={2}>{text.sections.tryPoints}</Title>
      <Paras list={T.intro} />
      <PointsEditor points={editorPoints} onChange={fromEditor} palette={palette} decimal={F.decimal} labels={labels} label={T.canvasLabel} hidden={hidden} />
      <ChartLegend items={legend} palette={palette} hidden={off} onToggle={toggle} />
      {yours.xs.length > hw.EDITOR_MAX && <p className="hw1-note">{errors.editor(yours.xs.length)}</p>}
      <Caption>{m.r === null ? errors.constant : T.summary(m)}</Caption>
      <div className="hw6-pairs">
        <label htmlFor="hw8-points-input">{T.textLabel}</label>
        <textarea id="hw8-points-input" rows={8} {...FIELD} value={draft.text} onChange={(e) => typed(e.target.value, draft.header)} aria-invalid={Boolean(error)} aria-describedby="hw8-points-help" />
        <label className="hw6-check">
          <input type="checkbox" checked={draft.header} onChange={(e) => typed(draft.text, e.target.checked)} />
          {T.headerLabel}
        </label>
        <p id="hw8-points-help" className={error ? 'hw2-check is-bad' : 'hw1-note'} aria-live="polite">{error}</p>
      </div>
      <p className="hw1-buttons">
        <button type="button" className="button alt" onClick={reset}>{T.reset}</button>
        <button type="button" className="button" onClick={onUse} disabled={inUse} aria-pressed={inUse}>{inUse ? T.inUse : T.use}</button>
      </p>
    </div>
  );
};

// --- 1.2 Dalla covarianza a r --------------------------------------------------------------------------

const QUADRANTS = ['upRight', 'downLeft', 'upLeft', 'downRight', 'axes'];

const Covariance = ({ points, m, names, text, palette }) => {
  const C = text.covariance;
  const F = text.fmt;
  const chart = useMemo(() => view.scatterData(points, m, names, { quadrants: true, lines: false, both: false, decimal: F.decimal }), [points, m, names, F]);
  const q = useMemo(() => view.quadrantSums(points, m), [points, m]);
  const legend = useMemo(() => view.legends.quadrants(text), [text]);
  const tip = useMemo(() => view.tips.scatter(chart.groups, m, names, text.tips), [chart, m, names, text]);
  return (
    <>
      <Paras list={C.paras} />
      <Formulas>{C.formulas}</Formulas>
      <p>{C.after}</p>
      <div className="hw1-charts">
        <Figure title={C.chartTitle(names)} draw={hw.drawPlane} data={chart.data} palette={palette} tip={tip} wide legend={legend} />
      </div>
      <TableTitle>{C.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead>
            <tr><th scope="col">{C.cols.quadrant}</th><th scope="col">{C.cols.count}</th><th scope="col">{C.cols.sum}</th><th scope="col">{C.cols.share}</th></tr>
          </thead>
          <tbody>
            {QUADRANTS.filter((k) => k !== 'axes' || q.axes.count > 0).map((k) => (
              <tr key={k}>
                <th scope="row">{text.names.quadrants[k]}</th>
                <td>{F.int(q[k].count)}</td>
                <td>{F.sig(q[k].sum, 5)}</td>
                <td>{m.sxy !== 0 ? F.pct(q[k].sum / m.sxy) : F.na}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Caption>{C.result(m, q)}</Caption>
    </>
  );
};

// --- 1.3 La geometria ------------------------------------------------------------------------------------

const Geometry = React.memo(function Geometry({ m, text }) {
  const G = text.geometry;
  return (
    <>
      <Paras list={G.paras} />
      <Formulas>{G.formulas}</Formulas>
      <Caption>{G.result(m)}</Caption>
      <Paras list={G.after} />
    </>
  );
});

// --- 1.4 Che cosa r non vede ----------------------------------------------------------------------------

const Limits = React.memo(function Limits({ facts, text, palette }) {
  const L = text.limits;
  const F = text.fmt;
  const sets = useMemo(() => view.anscombeData(F.decimal), [F]);
  const legend = useMemo(() => view.legends.anscombe(text), [text]);
  const tips = useMemo(() => [0, 1, 2, 3].map((k) => view.tips.anscombe(k, text.tips)), [text]);
  // one legend for the four charts, under them
  const [hidden, toggle] = useHidden();
  const off = hiddenParts(legend, hidden);
  return (
    <>
      <p>{L.intro}</p>
      <TableTitle>{L.anscombeTitle}</TableTitle>
      <p>{L.anscombe(facts.anscombe)}</p>
      <div className="hw1-charts">
        {sets.map((s, k) => (
          <Figure key={k} title={L.chartTitle(k)} draw={hw.drawPlane} data={s.data} palette={palette} tip={tips[k]} off={off} />
        ))}
      </div>
      <ChartLegend items={legend} palette={palette} hidden={hidden} onToggle={toggle} />
      <TableTitle>{L.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead>
            <tr>{['set', 'meanX', 'meanY', 'varX', 'varY', 'r', 'line'].map((c) => <th key={c} scope="col">{L.cols[c]}</th>)}</tr>
          </thead>
          <tbody>
            {facts.anscombe.map((m, k) => (
              <tr key={k}>
                <th scope="row">{['I', 'II', 'III', 'IV'][k]}</th>
                <td>{F.num(m.meanX, 3)}</td>
                <td>{F.num(m.meanY, 3)}</td>
                <td>{F.num(m.varX, 3)}</td>
                <td>{F.num(m.varY, 3)}</td>
                <td>{F.num(m.r, 4)}</td>
                <td>{`y = ${F.num(m.ayx, 3)} + ${F.num(m.byx, 4)} x`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TableTitle>{L.nonlinearTitle}</TableTitle>
      <p>{L.nonlinear(facts)}</p>
      <TableTitle>{L.outlierTitle}</TableTitle>
      <p>{L.outlier}</p>
      <TableTitle>{L.tailsTitle}</TableTitle>
      <p>{L.tails(facts.bytes)}</p>
      <TableTitle>{L.mixTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead><tr><th scope="col">{L.mixCols.cls}</th><th scope="col">{L.mixCols.n}</th><th scope="col">{L.mixCols.r}</th></tr></thead>
          <tbody>
            {facts.bytes.byClass.map((c) => (
              <tr key={c.cls}>
                <th scope="row">{c.cls === 'all' ? text.names.allClasses : text.names.classes[c.cls]}</th>
                <td>{F.int(c.n)}</td>
                <td>{F.num(c.r, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{L.mix(facts.bytes, text.names.classes)}</p>
      <TableTitle>{L.causeTitle}</TableTitle>
      <p>{L.cause}</p>
    </>
  );
});

// --- 1.5 La legge di r, e la prova ----------------------------------------------------------------------

const Sampling = React.memo(function Sampling({ m, text }) {
  const S = text.sampling;
  const mean = useMemo(() => hw.rMean(hw.SAMPLING_DEFAULT.rho, hw.SAMPLING_DEFAULT.n), []);
  return (
    <>
      <Paras list={S.paras} />
      <Formulas>{S.formulas}</Formulas>
      <p>{S.after(mean, hw.SAMPLING_DEFAULT.n, hw.SAMPLING_DEFAULT.rho)}</p>
      <Caption>{S.result(m)}</Caption>
    </>
  );
});

const EMPTY = new Float64Array(0);

const TrySampling = ({ onResult, text, palette }) => {
  const T = text.trySampling;
  const F = text.fmt;
  const [params, setParams] = useState(view.SAMPLING_START);
  const [replay, setReplay] = useState(0);
  const n = hw.SAMPLING_SIZES[params.n];
  const rho = hw.SAMPLING_RHOS[params.rho];
  const B = hw.SAMPLING_COUNTS[params.B];
  const runKey = `${n}|${rho}|${B}|${replay}`;
  const [progress, setProgress] = useState({ key: null });
  // la simulazione riparte da sola quando cambiano n, rho o il numero di campioni, e a ogni
  // fotogramma fa un pezzo di lavoro: l'istogramma cresce sotto gli occhi
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps = hw.samplingSteps(n, rho, B, hw.DEFAULT_SEED, { slice: reduced ? B + 1 : view.samplingSlice(n) });
    let frame = 0;
    const tick = () => {
      const step = steps.next();
      if (step.done) {
        setProgress({ key: runKey, run: step.value });
        onResult(step.value);
      } else {
        setProgress({ key: runKey, partial: { ...step.value, rho, n } });
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [n, rho, B, runKey, onResult]);
  const current = progress.key === runKey ? progress : { partial: { done: 0, rs: EMPTY, rho, n } };
  const run = current.run || null;
  const shown = run || (current.partial.rs.length ? current.partial : null);
  const chart = useMemo(() => (shown ? hw.samplingChart({ rs: shown.rs, rho, n }, { decimal: F.decimal }) : null), [shown, rho, n, F]);
  const mean = useMemo(() => hw.rMean(rho, n), [rho, n]);
  const legend = useMemo(() => view.legends.sampling(text), [text]);
  const tip = useMemo(() => (chart ? view.tips.sampling(chart, text.tips) : null), [chart, text]);
  return (
    <div className="hw4-try">
      <Title id="hw8-try-sampling" level={2}>{text.sections.trySampling}</Title>
      <p>{T.intro}</p>
      <Slider id="hw8-sampling-n" label={T.nLabel(n)} valueText={F.int(n)} max={hw.SAMPLING_SIZES.length - 1} value={params.n} onChange={(v) => setParams((p) => ({ ...p, n: v }))} />
      <Slider id="hw8-sampling-rho" label={T.rhoLabel(rho)} valueText={F.num(rho, 2)} max={hw.SAMPLING_RHOS.length - 1} value={params.rho} onChange={(v) => setParams((p) => ({ ...p, rho: v }))} />
      <Choices label={T.countLabel(B)} options={hw.SAMPLING_COUNTS.map((v, i) => [i, F.int(v)])} value={params.B} onChange={(v) => setParams((p) => ({ ...p, B: v }))} />
      <p className="hw1-buttons">
        <button type="button" className="button" onClick={() => setReplay((v) => v + 1)}>{T.run}</button>
      </p>
      {chart && (
        <div className="hw1-charts">
          <Figure title={T.chartTitle(n, rho, run ? B : current.partial.done)} draw={hw.drawHistogram} data={chart} palette={palette} tip={tip} wide legend={legend} />
        </div>
      )}
      <div className="hw1-caption hw4-line" aria-live={run ? 'polite' : 'off'}>
        <p><strong>{run ? T.result(run, mean) : T.running(current.partial.done, B)}</strong></p>
      </div>
    </div>
  );
};

// --- 1.6 Ranghi, 1.7 cancellazione --------------------------------------------------------------------------

const Ranks = ({ facts, ranks, text }) => {
  const R = text.ranks;
  const F = text.fmt;
  return (
    <>
      <Paras list={R.paras} />
      <Formulas>{R.formulas}</Formulas>
      <p>{R.knight(facts)}</p>
      <TableTitle>{R.tableTitle}</TableTitle>
      {ranks ? (
        <>
          <div tabIndex={0} className="hw1-scroll">
            <table className="hw1-table hw1-compact">
              <thead><tr>{['dataset', 'n', 'r', 'rho', 'tau'].map((c) => <th key={c} scope="col">{R.cols[c]}</th>)}</tr></thead>
              <tbody>
                {ranks.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">{text.names.datasets[r.key]}</th>
                    <td>{F.int(r.n)}</td>
                    <td>{F.num(r.r, 4)}</td>
                    <td>{F.num(r.rho, 4)}</td>
                    <td>{F.num(r.tau, 4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>{R.after(ranks)}</p>
        </>
      ) : (
        <p className="hw1-note">{text.ui.computing}</p>
      )}
    </>
  );
};

const Numerics = React.memo(function Numerics({ facts, text }) {
  const N = text.numerics;
  const F = text.fmt;
  const rows = useMemo(() => view.cancellationRows(), []);
  const show = (r, sxx) => (Number.isFinite(r) ? F.exact(r) : N.undefinedR(sxx));
  return (
    <>
      <Paras list={N.paras} />
      <Formulas>{N.formulas}</Formulas>
      <TableTitle>{N.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead><tr>{['offset', 'naive', 'welford', 'twoPass', 'exact'].map((c) => <th key={c} scope="col">{N.cols[c]}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, k) => (
              <tr key={k}>
                <th scope="row">{N.offsets[k]}</th>
                <td><code>{show(r.naive, r.naiveSxx)}</code></td>
                <td><code>{F.exact(r.welford)}</code></td>
                <td><code>{F.exact(r.twoPass)}</code></td>
                <td><code>{r.exactText.slice(0, 20)}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{N.after(rows, facts.bytes)}</p>
      <p>{N.engines}</p>
    </>
  );
});

// --- 2.1 e 2.2 Il problema e la soluzione -----------------------------------------------------------------

const Problem = React.memo(function Problem({ text }) {
  const P = text.problem;
  return (
    <>
      <Paras list={P.paras} />
      <Formulas>{P.formulas}</Formulas>
      <p>{P.why}</p>
    </>
  );
});

const Solution = ({ m, text }) => {
  const S = text.solution;
  const condition = useMemo(() => hw.normalCondition(m), [m]);
  return (
    <>
      <p>{S.derivatives}</p>
      <Formulas>{S.formulasDerivatives}</Formulas>
      <p>{S.normal}</p>
      <Formulas>{S.formulasSolution}</Formulas>
      <p>{S.hessian}</p>
      <p>{S.square}</p>
      <Formulas>{S.formulasSquare}</Formulas>
      <p>{S.squareAfter}</p>
      <p>{S.ellipses(condition, m)}</p>
    </>
  );
};

const PARTS = ['level', 'slope', 'min', 'total'];

const TryLine = ({ points, m, names, text, palette }) => {
  const T = text.tryLine;
  const F = text.fmt;
  const [line, setLine] = useState(() => view.lineStart(m));
  const [centred, setCentred] = useState(false);
  const parts = hw.functionalParts(m, line.a, line.b);
  const lineChart = useMemo(() => view.lineData(points, m, line, names, F.decimal), [points, m, line, names, F]);
  const plane = useMemo(() => view.functionalData(m, line, { centred, decimal: F.decimal, names: { a: 'a', b: 'b', centred: "a'" } }), [m, line, centred, F]);
  const lineLegend = useMemo(() => view.legends.line(text), [text]);
  const planeLegend = useMemo(() => view.legends.functional(text), [text]);
  const lineTip = useMemo(() => view.tips.scatter(lineChart.groups, m, names, text.tips), [lineChart, m, names, text]);
  const planeTip = useMemo(() => view.tips.functional(m, line, centred, text.tips), [m, line, centred, text]);
  return (
    <div className="hw4-try">
      <Title id="hw8-try-line" level={2}>{text.sections.tryLine}</Title>
      <p>{T.intro}</p>
      <Slider id="hw8-line-b" label={T.bLabel(line.b)} valueText={F.sig(line.b, 4)} max={view.LINE_B_STEPS} value={view.lineIndexB(m, line.b)} onChange={(k) => setLine((l) => view.lineOf(m, view.lineB(m, k), l.c))} />
      <Slider id="hw8-line-c" label={T.cLabel(line.c)} valueText={F.sig(line.c, 5)} max={view.LINE_C_STEPS} value={view.lineIndexC(m, line.c)} onChange={(k) => setLine((l) => view.lineOf(m, l.b, view.lineC(m, k)))} />
      <p className="hw1-buttons">
        <button type="button" className="button" onClick={() => setLine(view.lineBest(m))}>{T.best}</button>
        <button type="button" className="button alt" onClick={() => setLine(view.lineStart(m))}>{T.restart}</button>
      </p>
      <div className="hw1-charts">
        <Figure title={T.lineTitle(names)} draw={hw.drawPlane} data={lineChart.data} palette={palette} tip={lineTip} legend={lineLegend} note={points.xs.length > view.RESIDUALS_LIMIT ? T.tooMany : null} />
        <Figure title={T.planeTitle(centred)} draw={hw.drawPlane} data={plane} palette={palette} tip={planeTip} legend={planeLegend} />
      </div>
      <Choices label={T.axisLabel} options={[[false, T.axes.a], [true, T.axes.centred]]} value={centred} onChange={setCentred} />
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead><tr><th scope="col">{T.cols.term}</th><th scope="col">{T.cols.value}</th><th scope="col">{T.cols.zero}</th></tr></thead>
          <tbody>
            {PARTS.map((k) => (
              <tr key={k} className={k === 'total' ? 'is-marked' : ''}>
                <th scope="row">{T.terms[k]}</th>
                <td>{F.sig(parts[k], 6)}</td>
                <td>{T.zeros[k]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Caption>{T.readout(line, parts, m)}</Caption>
    </div>
  );
};

// --- 2.3 Le due rette, e la prova da -1 a 1 ------------------------------------------------------------------

const Lines = ({ points, m, names, text, palette }) => {
  const L = text.lines;
  const F = text.fmt;
  const chart = useMemo(() => view.scatterData(points, m, names, { decimal: F.decimal }), [points, m, names, F]);
  const legend = useMemo(() => view.legends.scatter(text), [text]);
  const tip = useMemo(() => view.tips.scatter(chart.groups, m, names, text.tips), [chart, m, names, text]);
  return (
    <>
      <Paras list={L.paras} />
      <Formulas>{L.formulas}</Formulas>
      <p>{L.after}</p>
      <div className="hw1-charts">
        <Figure title={L.chartTitle(names)} draw={hw.drawPlane} data={chart.data} palette={palette} tip={tip} wide legend={legend} />
      </div>
      <Caption>{L.result(m, names, view.linesAngle(m))}</Caption>
    </>
  );
};

const TryRho = ({ text, palette }) => {
  const T = text.tryRho;
  const F = text.fmt;
  const [index, setIndex] = useState(view.RHO_DEFAULT);
  const sample = useMemo(() => view.rhoData(index, F.decimal), [index, F]);
  const legend = useMemo(() => view.legends.rho(text), [text]);
  const tip = useMemo(() => view.tips.rho(sample.points, text.tips), [sample, text]);
  return (
    <div className="hw4-try">
      <Title id="hw8-try-rho" level={2}>{text.sections.tryRho}</Title>
      <p>{T.intro}</p>
      <Slider id="hw8-rho" label={T.rhoLabel(sample.rho)} valueText={F.num(sample.rho, 2)} max={hw.RHOS.length - 1} value={index} onChange={setIndex} />
      <div className="hw1-charts">
        <Figure title={T.chartTitle(sample.rho)} draw={hw.drawPlane} data={sample.data} palette={palette} tip={tip} wide legend={legend} />
      </div>
      <Caption>{T.readout(sample.m, sample.rho, view.linesAngle(sample.m))}</Caption>
    </div>
  );
};

// --- 2.4 La media geometrica -----------------------------------------------------------------------------------

const Geometric = ({ chosen, exact, identity, text }) => {
  const G = text.geometric;
  const F = text.fmt;
  const rows = identity ? [{ key: 'chosen', ...chosen }, ...identity] : [{ key: 'chosen', ...chosen }];
  return (
    <>
      <Paras list={G.paras} />
      <Formulas>{G.formulas}</Formulas>
      <Paras list={G.after} />
      <TableTitle>{G.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead><tr>{['dataset', 'n', 'byx', 'bxy', 'gm', 'r', 'ulps', 'exact'].map((c) => <th key={c} scope="col">{G.cols[c]}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={r.key === 'chosen' ? 'is-marked' : ''}>
                <th scope="row">{text.names.datasets[r.key]}</th>
                <td>{F.int(r.n)}</td>
                <td><code>{F.sig(r.byx, 8)}</code></td>
                <td><code>{F.sig(r.bxy, 8)}</code></td>
                <td><code>{F.exact(r.gm)}</code></td>
                <td><code>{F.exact(r.r)}</code></td>
                <td>{F.int(r.ulps)}</td>
                <td>{r.exact === null ? F.na : r.exact ? text.ui.yes : text.ui.no}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!identity && <p className="hw1-note">{text.ui.computing}</p>}
      <TableTitle>{G.exactTitle}</TableTitle>
      {exact.e.ok && <Caption>{G.exact(exact.e, exact.ulps)}</Caption>}
      {identity && <p>{G.result(identity)}</p>}
    </>
  );
};

// --- 2.5 r², 2.6 inferenza ---------------------------------------------------------------------------------------

const Explained = ({ points, m, names, text, palette }) => {
  const E = text.explained;
  const F = text.fmt;
  const chart = useMemo(() => view.residualData(points, m, { x: names.x, residual: text.names.residual }, F.decimal), [points, m, names, text, F]);
  const legend = useMemo(() => view.legends.residuals(text), [text]);
  const tip = useMemo(() => view.tips.residuals(chart.groups, names, text.tips), [chart, names, text]);
  const rows = [['sst', m.syy], ['ssr', m.ssr], ['sse', m.sse]];
  return (
    <>
      <Paras list={E.paras} />
      <Formulas>{E.formulas}</Formulas>
      <p>{E.after}</p>
      <div className="hw1-charts">
        <Figure title={E.chartTitle(names)} draw={hw.drawPlane} data={chart.data} palette={palette} tip={tip} wide legend={legend} />
      </div>
      <p>{E.reading}</p>
      <TableTitle>{E.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead><tr><th scope="col">{E.cols.part}</th><th scope="col">{E.cols.value}</th><th scope="col">{E.cols.share}</th></tr></thead>
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k}><th scope="row">{E.rows[k]}</th><td>{F.sig(v, 6)}</td><td>{m.syy > 0 ? F.pct(v / m.syy, 2) : F.na}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

const Inference = ({ m, names, text }) => {
  const I = text.inference;
  return (
    <>
      <Paras list={I.paras} />
      <Formulas>{I.formulas}</Formulas>
      <p>{I.after}</p>
      <Caption>{I.result(m, names)}</Caption>
    </>
  );
};

// --- 2.7 La regressione verso la media ------------------------------------------------------------------------

const Mean = ({ facts, text, palette }) => {
  const M = text.mean;
  const F = text.fmt;
  const names = useMemo(() => ({ parent: text.names.parent, child: text.names.child }), [text]);
  const galton = useMemo(() => view.galtonData(names, F.decimal), [names, F]);
  const galtonLegend = useMemo(() => view.legends.galton(text), [text]);
  const galtonTip = useMemo(() => view.tips.galton(galton.groups, galton.m, { x: names.parent, y: names.child }, text.tips), [galton, names, text]);
  const [index, setIndex] = useState(view.MEAN_START);
  const rho = hw.MEAN_RHOS[index];
  const hosts = useMemo(() => hw.regressionToMean(hw.MEAN_DEFAULT.n, rho, hw.MEAN_DEFAULT.top), [rho]);
  const hostsData = useMemo(() => view.meanData(hosts, F.decimal), [hosts, F]);
  const hostsLegend = useMemo(() => view.legends.mean(text), [text]);
  const hostsTip = useMemo(() => view.tips.mean(hosts, text.tips), [hosts, text]);
  return (
    <>
      <p>{M.galton(facts.galton)}</p>
      <div className="hw1-charts">
        <Figure title={M.galtonTitle} draw={hw.drawPlane} data={galton.data} palette={palette} tip={galtonTip} wide legend={galtonLegend} />
      </div>
      <p>{M.property(facts.galton)}</p>
      <p>{M.security}</p>
      <Slider id="hw8-mean-rho" label={M.rhoLabel(rho)} valueText={F.num(rho, 1)} max={hw.MEAN_RHOS.length - 1} value={index} onChange={setIndex} />
      <div className="hw1-charts">
        <Figure title={M.hostsTitle(rho)} draw={hw.drawPlane} data={hostsData} palette={palette} tip={hostsTip} wide legend={hostsLegend} />
      </div>
      <Caption>{M.result(hosts)}</Caption>
    </>
  );
};

// --- 3.1 NSL-KDD ---------------------------------------------------------------------------------------------------

const NslKdd = ({ text, palette, onPairs }) => {
  const K = text.nslkdd;
  const N = text.names;
  const F = text.fmt;
  const [params, setParams] = useState(view.MATRIX_START);
  const matrix = useMemo(() => hw.correlationMatrix(hw.NSL_VARIABLES, params), [params]);
  const pairs = useMemo(() => hw.strongestPairs(matrix, 10), [matrix]);
  useEffect(() => {
    if (params.method === 'pearson' && params.cls === 'all' && params.transform === 'none') onPairs(pairs);
  }, [params, pairs, onPairs]);
  const data = useMemo(() => view.heatmapData(matrix, F.decimal), [matrix, F]);
  const tip = useMemo(() => view.tips.heatmap(matrix, text.tips), [matrix, text]);
  const link = useMemo(() => view.links.pairs(pairs), [pairs]);
  const set = (patch) => setParams((p) => ({ ...p, ...patch }));
  return (
    <>
      <Paras list={K.paras} />
      <Choices label={K.methodLabel} options={['pearson', 'spearman'].map((v) => [v, N.methods[v]])} value={params.method} onChange={(method) => set({ method })} />
      <Choices label={K.classLabel} options={[['all', N.allClasses], ...hw.CLASSES.map((c) => [c, N.classes[c]])]} value={params.cls} onChange={(cls) => set({ cls })} />
      <Choices label={K.transformLabel} options={hw.TRANSFORMS.map((t) => [t, N.transforms[t]])} value={params.transform} onChange={(transform) => set({ transform })} />
      <div className="hw1-charts">
        <Figure title={K.chartTitle(N.methods[params.method], params.cls === 'all' ? N.allClasses : N.classes[params.cls])} draw={hw.drawHeatmap} data={data} palette={palette} tip={tip} wide link={link} />
      </div>
      <TableTitle>{K.pairsTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table id={view.LINKED_TABLES.pairs} className="hw1-table hw1-compact">
          <thead><tr><th scope="col">{K.pairCols.rank}</th><th scope="col">{K.pairCols.x}</th><th scope="col">{K.pairCols.y}</th><th scope="col">{K.pairCols.r}</th></tr></thead>
          <tbody>
            {pairs.map((p, k) => (
              <tr key={`${p.i}-${p.j}`}>
                <th scope="row">{k + 1}</th>
                <td><code>{hw.NSL_VARIABLES[p.i]}</code></td>
                <td><code>{hw.NSL_VARIABLES[p.j]}</code></td>
                <td>{F.num(p.r, 4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pairs.length >= 2 && <p>{K.after(pairs, hw.NSL_VARIABLES)}</p>}
      <p>{K.caution}</p>
    </>
  );
};

// --- 3.2 La CPA, e la prova -------------------------------------------------------------------------------------------

const Cpa = React.memo(function Cpa({ text }) {
  const C = text.cpa;
  const facts = useMemo(() => {
    const s = hw.cpaTheory(hw.CPA_DEFAULT.sigma, 'sbox');
    const x = hw.cpaTheory(hw.CPA_DEFAULT.sigma, 'xor');
    const d = s.ghost ^ hw.FIPS197_KEY[0];
    return { sbox: { kappa: s.kappa[d], d }, xor: { one: x.kappa[1], complement: x.kappa[0xff] }, z: hw.normalQuantile(1 - 1e-4) };
  }, []);
  return (
    <>
      <Paras list={C.paras} />
      <Formulas>{C.formulas}</Formulas>
      <p>{C.regression}</p>
      <p>{C.ghosts(facts.sbox, facts.xor)}</p>
      <p>{C.traces(facts.z)}</p>
      <p className="hw1-note">{C.simulated}</p>
    </>
  );
});

const TryCpa = ({ onResult, text, palette }) => {
  const T = text.tryCpa;
  const N = text.names;
  const F = text.fmt;
  const [params, setParams] = useState(view.CPA_START);
  const sigma = hw.CPA_NOISES[params.sigma];
  const count = hw.CPA_SIZES[params.N];
  const traces = useMemo(() => hw.cpaTraces(count, sigma), [count, sigma]);
  const attack = useMemo(() => ({ ...hw.cpaByte(traces, params.byte, count, params.target), sigma }), [traces, params.byte, count, params.target, sigma]);
  const theory = useMemo(() => hw.cpaTheory(sigma, params.target, hw.FIPS197_KEY[params.byte]), [sigma, params.target, params.byte]);
  const rows = useMemo(() => hw.cpaEvolution(traces, params.byte, params.target), [traces, params.byte, params.target]);
  const key = useMemo(() => hw.cpaKey(traces, count, params.target), [traces, count, params.target]);
  useEffect(() => onResult(attack), [attack, onResult]);
  const bars = useMemo(() => view.barsData(attack, F.decimal), [attack, F]);
  const evolution = useMemo(() => view.evolutionData(rows, F.decimal), [rows, F]);
  const barsLegend = useMemo(() => view.legends.bars(text), [text]);
  const evolutionLegend = useMemo(() => view.legends.evolution(text), [text]);
  const barsTip = useMemo(() => view.tips.bars(attack, text.tips), [attack, text]);
  const evolutionTip = useMemo(() => view.tips.evolution(rows, text.tips), [rows, text]);
  const set = (patch) => setParams((p) => ({ ...p, ...patch }));
  return (
    <div className="hw4-try">
      <Title id="hw8-try-cpa" level={2}>{text.sections.tryCpa}</Title>
      <p>{T.intro}</p>
      <Slider id="hw8-cpa-sigma" label={T.sigmaLabel(sigma)} valueText={F.num(sigma, 1)} max={hw.CPA_NOISES.length - 1} value={params.sigma} onChange={(v) => set({ sigma: v })} />
      <Slider id="hw8-cpa-traces" label={T.tracesLabel(count)} valueText={F.int(count)} max={hw.CPA_SIZES.length - 1} value={params.N} onChange={(v) => set({ N: v })} />
      <Select id="hw8-cpa-byte" label={T.byteLabel} options={Array.from({ length: 16 }, (_, j) => [j, `${j} (${F.hex(hw.FIPS197_KEY[j])})`])} value={params.byte} onChange={(v) => set({ byte: Number(v) })} />
      <Choices label={T.targetLabel} options={hw.CPA_TARGETS.map((t) => [t, N.targets[t]])} value={params.target} onChange={(target) => set({ target })} />
      <div className="hw1-charts">
        <Figure title={T.barsTitle(count, params.byte, N.targets[params.target])} draw={hw.drawBars} data={bars} palette={palette} tip={barsTip} wide legend={barsLegend} />
      </div>
      <Caption>{T.result(attack, theory)}</Caption>
      {params.target === 'xor' && <p>{T.xor(attack)}</p>}
      <div className="hw1-charts">
        <Figure title={T.evolutionTitle(params.byte)} draw={hw.drawLineChart} data={evolution} palette={palette} tip={evolutionTip} wide legend={evolutionLegend} link={view.links.evolution} />
      </div>
      <p>{T.needed(theory, view.stableFrom(rows))}</p>
      <details className="hw2-details">
        <summary>{T.evolutionTitle(params.byte)}</summary>
        <div tabIndex={0} className="hw1-scroll">
          <table id={view.LINKED_TABLES.evolution} className="hw1-table hw1-compact">
            <thead><tr>{['N', 'right', 'wrong', 'key', 'rank'].map((c) => <th key={c} scope="col">{T.evolutionCols[c]}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.N}>
                  <th scope="row">{F.int(r.N)}</th>
                  <td>{F.num(r.right, 4)}</td>
                  <td>{F.num(r.wrong, 4)}</td>
                  <td><code>{F.hex(r.wrongKey)}</code></td>
                  <td>{F.int(r.rank)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <TableTitle>{T.keyTitle(count)}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead><tr>{['byte', 'found', 'right', 'rank', 'r'].map((c) => <th key={c} scope="col">{T.keyCols[c]}</th>)}</tr></thead>
          <tbody>
            {key.bytes.map((b) => (
              <tr key={b.j} className={b.best === b.right ? '' : 'is-marked'}>
                <th scope="row">{b.j}</th>
                <td><code>{F.hex(b.best)}</code></td>
                <td><code>{F.hex(b.right)}</code></td>
                <td>{F.int(b.rank)}</td>
                <td>{F.num(b.rRight, 4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Caption>{T.keyResult(key, hex)}</Caption>
    </div>
  );
};

// --- 4. Le verifiche, 5. il riepilogo, 6. la storia, 7. le conclusioni -----------------------------------------------

const Verify = ({ checks, text }) => {
  const V = text.checks;
  if (!checks) return <p className="hw1-note">{text.ui.computing}</p>;
  const ok = checks.filter((r) => r.ok).length;
  const groups = hw.CHECK_GROUPS.map((group) => ({ group, rows: checks.filter((r) => r.group === group) }));
  return (
    <>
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
};

/** The cells of a row of the summary of the tests, in the words of the current language. */
function testCells(r, text, label) {
  const T = text.tests;
  const F = text.fmt;
  const rows = T.rows;
  let head;
  if (r.key === 'chosen') head = rows.chosen(label);
  else if (r.key === 'sampling') head = rows.sampling(r.sampling);
  else if (r.key === 'cpa') head = rows.cpa(r.cpa);
  else head = rows[r.key];
  if (r.key === 'sampling') return { ...head, statistic: T.share(r.value), p: F.na, verdict: F.na, expected: T.expected[r.expected], rejected: false };
  if (r.key === 'identity') return { ...head, statistic: T.exactCount(r.value, r.total), p: F.na, verdict: F.na, expected: T.expected.identity, rejected: false };
  if (r.key === 'cpa') return { ...head, statistic: T.rank(r.value), p: F.na, verdict: r.value === 1 ? T.verdicts.reject : T.verdicts.accept, expected: T.expected.cpa, rejected: r.value === 1 };
  const names = { t: 't', r: 'r', rho_s: 'ρ_s', tau: 'τ_b' };
  return { ...head, statistic: `${names[r.statistic]} = ${F.num(r.value, 4)}`, p: F.p(r.p, r.log10p), verdict: r.reject ? T.verdicts.reject : T.verdicts.accept, expected: T.expected[r.expected], rejected: r.reject };
}

const TestsSummary = ({ rows, label, text }) => {
  const T = text.tests;
  return (
    <section className={`${SECTION} hw2-far`}>
      <Title id="hw8-tests" level={0}>{text.sections.tests}</Title>
      <p>{T.intro}</p>
      {rows ? (
        <table className="hw1-table hw1-discussion-table hw2-summary hw3-summary">
          <thead>
            <tr><th>{T.cols.subject}</th><th>{T.cols.hypothesis}</th><th>{T.cols.statistic}</th><th>{T.cols.p}</th><th>{T.cols.verdict}</th><th>{T.cols.expected}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const c = testCells(r, text, label);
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
      ) : (
        <p className="hw1-note">{text.ui.computing}</p>
      )}
      {rows && !rows.some((r) => r.key === 'sampling') && <p className="hw1-note">{T.pending}</p>}
    </section>
  );
};

const History = React.memo(function History({ text }) {
  const H = text.history;
  return (
    <section className={`${SECTION} hw2-far`}>
      <Title id="hw8-history" level={0}>{text.sections.history}</Title>
      <p>{H.intro}</p>
      <ol className="hw2-timeline">
        {H.items.map((e) => (
          <li key={`${e.year}-${e.title}`} className="is-context">
            <span className="hw2-year">{e.year}</span>
            <div>
              <strong>{e.title}</strong>
              <p>{e.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p>{H.after}</p>
    </section>
  );
});

const Conclusion = ({ facts, text }) => (
  <section className={`${SECTION} hw2-far`}>
    <Title id="hw8-conclusion" level={0}>{text.sections.conclusion}</Title>
    {facts ? <Paras list={text.conclusion.paras(facts)} /> : <p className="hw1-note">{text.ui.computing}</p>}
  </section>
);

// --- La pagina ------------------------------------------------------------------------------------------------------------

const startYours = () => ({ xs: Float64Array.from(hw.START_POINTS.xs), ys: Float64Array.from(hw.START_POINTS.ys), names: null });

const Homework8 = () => {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const text = HW8_TEXTS[language] || HW8_TEXTS.en;
  const palette = PALETTES[theme === 'dark' ? 'dark' : 'light'];
  const S = text.sections;

  // --- il dataset (X, Y) delle sezioni 1 e 2 e i suoi numeri ---
  const [choice, setChoice] = useState(view.DATA_DEFAULT);
  const [yours, setYours] = useState(startYours);
  const key = useMemo(() => view.datasetKey(choice, yours), [choice, yours]);
  const points = useMemo(() => hw.datasetPoints(view.datasetChoice(choice, yours)), [choice, yours]);
  const m = useMemo(() => hw.bivariate(points.xs, points.ys), [points]);
  const names = useMemo(() => view.datasetNames(choice, text, yours.names), [choice, text, yours.names]);
  const label = view.datasetLabel(choice, text);
  const usable = m.r !== null;
  const exact = useMemo(() => {
    if (!usable) return null;
    const e = hw.exactCheck(points.xs, points.ys);
    return { e, ulps: e.ok ? hw.ulpDistance(m.r, e.rDouble) : null };
  }, [points, m, usable]);
  const chosen = useMemo(() => (usable ? { n: m.n, byx: m.byx, bxy: m.bxy, gm: m.gm, r: m.r, ulps: hw.ulpDistance(m.gm, m.r), exact: exact.e.ok ? exact.e.equal : null, text: exact.e.ok ? exact.e.text : null } : null), [m, exact, usable]);

  // --- i fatti fissi e i calcoli lenti, dopo il primo disegno ---
  const facts = useMemo(() => view.pageFacts(), []);
  const identity = useDeferred(() => view.identityRows(), []);
  const ranks = useDeferred(() => view.rankRows(), []);
  const checks = useDeferred(() => hw.verifyAll(), []);

  // --- i risultati delle prove che entrano nel riepilogo e nelle conclusioni ---
  const [sampling, setSampling] = useState(null);
  const [cpa, setCpa] = useState(null);
  const [pairs, setPairs] = useState(null);
  const testRows = useMemo(() => (ranks ? view.testRows({ m: usable ? m : null, sampling, identity, ranks, cpa }) : null), [m, usable, sampling, identity, ranks, cpa]);
  const conclusion = useMemo(
    () => (usable && identity && cpa && pairs ? { bytes: facts.bytes, label, m, exact: exact.e.ok && exact.e.equal, identity: identity.length + 1, topPair: pairs[0].r, cpa: { N: cpa.N, sigma: cpa.sigma, j: cpa.j, rank: cpa.rank } } : null),
    [usable, identity, cpa, pairs, facts, label, m, exact],
  );

  const toc = useMemo(
    () => ({
      sections: view.tocEntries(S),
      labels: { button: text.ui.index, title: text.ui.indexTitle, close: text.ui.close },
    }),
    [S, text.ui],
  );

  const sidebar = (
    <section>
      <ul className="divided">
        <li>
          <article className="box highlight hw1-download">
            <header><h3>{text.download.title}</h3></header>
            <p>{text.download.text}</p>
            <p className="hw1-note">{text.download.contents}</p>
            <a href={`${DOWNLOADS}homework8.zip`} download="homework8.zip" className="button icon solid fa-download">{text.download.zip}</a>
            <a href={`${DOWNLOADS}homework8/index.html?lang=${language === 'en' ? 'en' : 'it'}`} target="_blank" rel="noopener noreferrer" className="button alt icon solid fa-external-link-alt">{text.download.online}</a>
          </article>
        </li>
      </ul>
    </section>
  );

  return (
    <HomeworkShell slug="homework-8" sidebar={sidebar} toc={toc}>
      <Assignment text={text} />

      {/* 1. La correlazione */}
      <section className={SECTION}>
        <Title id="hw8-correlation" level={0}>{S.correlation}</Title>
        <p>{text.correlation.intro}</p>

        <Title id="hw8-dataset" level={1}>{S.dataset}</Title>
        <Dataset choice={choice} setChoice={setChoice} points={points} m={m} names={names} label={label} text={text} palette={palette} />
        <TryPoints yours={yours} setYours={setYours} inUse={choice.source === 'yours'} onUse={() => setChoice((c) => ({ ...c, source: 'yours' }))} text={text} palette={palette} />

        {usable && (
          <>
            <Title id="hw8-covariance" level={1}>{S.covariance}</Title>
            <Covariance key={`covariance|${key}`} points={points} m={m} names={names} text={text} palette={palette} />

            <Title id="hw8-geometry" level={1}>{S.geometry}</Title>
            <Geometry m={m} text={text} />
          </>
        )}

        <Title id="hw8-limits" level={1}>{S.limits}</Title>
        <Limits facts={facts} text={text} palette={palette} />

        <Title id="hw8-sampling" level={1}>{S.sampling}</Title>
        {usable && <Sampling m={m} text={text} />}
        <TrySampling onResult={setSampling} text={text} palette={palette} />

        <Title id="hw8-ranks" level={1}>{S.ranks}</Title>
        <Ranks facts={facts} ranks={ranks} text={text} />

        <Title id="hw8-numerics" level={1}>{S.numerics}</Title>
        <Numerics facts={facts} text={text} />
      </section>

      {/* 2. La regressione */}
      <section className={SECTION}>
        <Title id="hw8-regression" level={0}>{S.regression}</Title>
        <p>{text.regression.intro}</p>

        <Title id="hw8-problem" level={1}>{S.problem}</Title>
        <Problem text={text} />

        <Title id="hw8-solution" level={1}>{S.solution}</Title>
        {usable && <Solution m={m} text={text} />}
        {usable && <TryLine key={`line|${key}`} points={points} m={m} names={names} text={text} palette={palette} />}

        <Title id="hw8-lines" level={1}>{S.lines}</Title>
        {usable && <Lines key={`lines|${key}`} points={points} m={m} names={names} text={text} palette={palette} />}
        <TryRho text={text} palette={palette} />

        <Title id="hw8-geometric" level={1}>{S.geometric}</Title>
        {usable && <Geometric chosen={chosen} exact={exact} identity={identity} text={text} />}

        <Title id="hw8-explained" level={1}>{S.explained}</Title>
        {usable && <Explained key={`explained|${key}`} points={points} m={m} names={names} text={text} palette={palette} />}

        <Title id="hw8-inference" level={1}>{S.inference}</Title>
        {usable && <Inference m={m} names={names} text={text} />}

        <Title id="hw8-mean" level={1}>{S.mean}</Title>
        <Mean facts={facts} text={text} palette={palette} />
      </section>

      {/* 3. Nei dati di sicurezza */}
      <section className={SECTION}>
        <Title id="hw8-security" level={0}>{S.security}</Title>
        <p>{text.security.intro}</p>

        <Title id="hw8-nslkdd" level={1}>{S.nslkdd}</Title>
        <NslKdd text={text} palette={palette} onPairs={setPairs} />

        <Title id="hw8-cpa" level={1}>{S.cpa}</Title>
        <Cpa text={text} />
        <TryCpa onResult={setCpa} text={text} palette={palette} />

        <Title id="hw8-defences" level={1}>{S.defences}</Title>
        <Paras list={text.defences.paras} />
      </section>

      <section className={`${SECTION} hw2-far`}>
        <Title id="hw8-checks" level={0}>{S.checks}</Title>
        <p>{text.checks.intro}</p>
        <Verify checks={checks} text={text} />
      </section>

      <TestsSummary rows={testRows} label={label} text={text} />

      <History text={text} />

      <Conclusion facts={conclusion} text={text} />
    </HomeworkShell>
  );
};

export default Homework8;
