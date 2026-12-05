// src/pages/statistics/Homework9.jsx
// Homework #9 di Statistics: il processo di Poisson e la regressione con una
// parabola. Nella prima parte la pagina definisce il processo in tre modi,
// lo simula in tre modi, confronta le distribuzioni empiriche dei tempi di
// interarrivo e dei tempi di arrivo con Exp(lambda) e Gamma(k, lambda) e ne
// dimostra le leggi; poi la sovrapposizione e il diradamento, e gli arrivi
// veri del laboratorio della tesina. Nella seconda rifa' l'esercizio di
// regressione dell'Homework #8 con una parabola: il funzionale, le due
// parabole, R^2 e quando coincide con r^2 (con la dimostrazione e la verifica
// in aritmetica esatta), il test F e i gradi piu' alti, il condizionamento.
// Fra le due, la parte 1.B: tre dimostrazioni della disuguaglianza di
// Cauchy-Schwarz, la normalizzazione di r (1 - r^2 come somma di triangoli, la
// legge esatta di r) e la disuguaglianza di Hölder con Young, Minkowski,
// Lyapunov e la dualita' che da' l'attacco peggiore a un rivelatore lineare.
// Otto riquadri "Prova" lasciano mettere le mani sui numeri.
//
// Qui c'e' solo la pagina React. I dati, i calcoli e i grafici sono in
// hw9/homework9.js (gli arrivi del laboratorio in hw9/lab.js, i record di
// NSL-KDD in hw8/nslkdd.js), i testi in hw9/texts.js e la logica di
// presentazione in hw9/view.js: sono gli stessi file da cui la build ricava
// il programma scaricabile (build/homework-standalone.js), cosi' la pagina e
// il download non possono raccontare due cose diverse. I calcoli lenti (le
// ripetizioni, il confronto dei tre modi, i p-value di Lilliefors) avanzano
// a fette di pochi millisecondi, e la pagina continua a rispondere.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../contexts/languageContext';
import { useTheme } from '../../contexts/themeContext';
import HomeworkShell from './HomeworkShell';
import { ChartFigure } from './chartkit/ChartFigure';
import { ChartLegend } from './ChartLegend';
import { hiddenParts, useHidden } from './legendState';
import { useChartTools } from './chartkit/ChartTools';
import { createSourceChart } from './chartkit/kitSource';
import { zoomPan } from './chartkit/kitPlugins';
import * as hw from './hw9/homework9';
import * as view from './hw9/view';
import { HW9_TEXTS, originalAssignment } from './hw9/texts';

const BASE = import.meta.env.BASE_URL;
const DOWNLOADS = `${BASE}downloads/statistics/`;
const THESIS_PAGE = '#/statistics/thesis';
const THESIS_ZIP = `${BASE}downloads/tesina/tesina-arcari.zip`;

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
const EMPTY = new Float64Array(0);

// I campi non devono passare per correttori o completamenti
const FIELD = {
  autoComplete: 'off',
  autoCorrect: 'off',
  autoCapitalize: 'none',
  spellCheck: false,
  'data-gramm': 'false',
  'data-lpignore': 'true',
};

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

const Theorem = ({ children }) => <p><strong>{children}</strong></p>;

const List = ({ items }) => <ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul>;

// Un grafico interattivo (chartkit/ChartFigure.jsx): disegnato da homework9.js,
// con l'etichetta sotto il puntatore, la legenda a pulsanti, la tabella
// legata (link), lo zoom e, dove c'e', il riproduttore.
const Figure = (props) => <ChartFigure lib={hw} schedule={view.scheduleFrameJob} {...props} />;

// Una scelta fra pochi valori: il pulsante premuto e' quello attivo
const Choices = ({ label, options, value, onChange }) => (
  <div className="hw3-choices" role="group" aria-label={label}>
    <span className="hw3-choices-label">{label}</span>
    {options.map(([key, name]) => (
      <button key={String(key)} type="button" className="button alt" aria-pressed={value === key} onClick={() => onChange(key)}>{name}</button>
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

// Una scelta da un elenco lungo (i flussi del laboratorio, le variabili di NSL-KDD)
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

// Un calcolo lungo fatto a fette di pochi millisecondi (un generatore della
// libreria): ricomincia quando cambia la chiave dei suoi ingressi, e intanto
// dice a che punto e'.
function useSteps(make, key) {
  const [state, setState] = useState({ key: null, value: null, progress: null });
  useEffect(() => {
    let timer = 0;
    let steps = null;
    const tick = () => {
      if (!steps) steps = make();
      const end = performance.now() + 12;
      let step = steps.next();
      while (!step.done && performance.now() < end) step = steps.next();
      if (step.done) setState({ key, value: step.value, progress: null });
      else {
        setState({ key, value: null, progress: step.value });
        timer = setTimeout(tick, 0);
      }
    };
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
    // the caller gives the key of the inputs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state : { key, value: null, progress: null };
}

// --- 0. La consegna -------------------------------------------------------------------------------

const Assignment = React.memo(function Assignment({ text }) {
  return (
    <section className={SECTION}>
      <Title id="hw9-assignment" level={0}>{text.sections.assignment}</Title>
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

// --- 1.1 Le tre definizioni ------------------------------------------------------------------------

const Definition = React.memo(function Definition({ text }) {
  const D = text.definition;
  return (
    <>
      <Paras list={D.paras} />
      <Formulas>{D.formulas}</Formulas>
      <Paras list={D.after} />
    </>
  );
});

// --- 1.2 La simulazione --------------------------------------------------------------------------------

const ProcessControls = ({ choice, setChoice, text }) => {
  const S = text.simulation;
  const F = text.fmt;
  const set = (patch) => setChoice((c) => ({ ...c, ...patch }));
  return (
    <>
      <Slider id="hw9-lambda" label={S.lambdaLabel(hw.RATES[choice.lambda])} valueText={F.plain(hw.RATES[choice.lambda])} max={hw.RATES.length - 1} value={choice.lambda} onChange={(lambda) => set({ lambda })} />
      <Slider id="hw9-horizon" label={S.horizonLabel(hw.HORIZONS[choice.T])} valueText={F.int(hw.HORIZONS[choice.T])} max={hw.HORIZONS.length - 1} value={choice.T} onChange={(T) => set({ T })} />
      <Choices label={S.repetitionsLabel(hw.REPETITIONS[choice.R])} options={hw.REPETITIONS.map((v, i) => [i, F.int(v)])} value={choice.R} onChange={(R) => set({ R })} />
      <Choices label={S.methodLabel} options={hw.METHODS.map((m) => [m, text.names.methods[m]])} value={choice.method} onChange={(method) => set({ method })} />
      <p className="hw1-buttons">
        <button type="button" className="button alt" onClick={() => set({ draw: choice.draw + 1 })}>{S.newPath}</button>
      </p>
    </>
  );
};

const Simulation = ({ choice, setChoice, process, path, methods, text, palette }) => {
  const S = text.simulation;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T, R } = process;
  const names = useMemo(() => ({ x: N.time, y: N.count }), [N]);
  const data = useMemo(() => view.pathData(path.arrivals, lambda, T, { decimal: F.decimal, names }), [path, lambda, T, F, names]);
  const animation = useMemo(() => view.pathAnimation(path.arrivals, lambda, T, { decimal: F.decimal, names }), [path, lambda, T, F, names]);
  const legend = useMemo(() => view.legends.path(text), [text]);
  const tip = useMemo(() => view.tips.path(path.arrivals, text.tips), [path, text]);
  const rows = methods.value;
  return (
    <>
      <p>{S.intro}</p>
      <ProcessControls choice={choice} setChoice={setChoice} text={text} />
      <Paras list={S.algorithms} />
      <Formulas>{S.formulas}</Formulas>
      <div className="hw1-charts">
        <Figure title={S.pathTitle(lambda, T, N.methods[choice.method])} draw={hw.drawPlane} data={data} palette={palette} tip={tip} wide legend={legend} note={S.pathNote} animation={animation} />
      </div>
      <Caption>{path.analysis ? S.readout(path, lambda, T) : S.tooFew(path.arrivals.length)}</Caption>
      <TableTitle>{S.methodsTitle(R)}</TableTitle>
      {rows ? (
        <>
          <div tabIndex={0} className="hw1-scroll">
            <table className="hw1-table hw1-compact hw9-wide">
              <thead>
                <tr>{['method', 'mean', 'variance', 'ratio', 'fit', 'dispersion', 'ks'].map((c) => <th key={c} scope="col">{S.cols[c]}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.method}>
                    <th scope="row">{S.short[r.method]}</th>
                    <td>{F.num(r.mean, 3)}</td>
                    <td>{F.num(r.variance, 3)}</td>
                    <td>{F.num(r.ratio, 4)}</td>
                    <td>{F.p(r.fit.p, r.fit.log10p)}</td>
                    <td>{F.p(r.dispersion.p, r.dispersion.log10p)}</td>
                    <td>{r.ks ? F.p(r.ks.p, r.ks.log10p) : F.na}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hw1-note">{S.tableNote}</p>
          <p>{S.methodsResult(rows, lambda, T)}</p>
        </>
      ) : (
        <p className="hw1-note hw1-pending" aria-live="off">{methods.progress ? S.running(methods.progress.done, methods.progress.total) : text.ui.computing}</p>
      )}
    </>
  );
};

// --- Prova: il processo dal vivo ----------------------------------------------------------------------

const TryLive = ({ text, palette }) => {
  const T = text.tryLive;
  const F = text.fmt;
  const N = text.names;
  const [params, setParams] = useState(view.LIVE_START);
  const [playing, setPlaying] = useState(false);
  const [snap, setSnap] = useState({ key: null });
  const lambda = hw.RATES[params.lambda];
  const speed = view.LIVE_SPEEDS[params.speed];
  const runKey = `${params.lambda}|${params.draw}`;
  const liveRef = useRef(null);
  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  // un processo nuovo quando cambiano l'intensita' o l'estrazione
  useEffect(() => {
    liveRef.current = view.createLive(lambda, params.draw);
  }, [lambda, params.draw]);
  // l'orologio avanza a ogni fotogramma; i grafici si aggiornano dieci volte al secondo
  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0;
    let last = performance.now();
    let shown = 0;
    const tick = (now) => {
      const live = liveRef.current;
      // the time of a frame can come before the moment the loop started: never a step back
      live.advance((Math.max(0, Math.min(250, now - last)) / 1000) * speedRef.current);
      last = now;
      if (now - shown > 100 || live.full) {
        shown = now;
        setSnap({ key: runKey, ...live.snapshot() });
      }
      if (live.full) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, runKey]);
  const current = useMemo(() => (snap.key === runKey ? snap : { lambda, clock: 0, arrivals: EMPTY }), [snap, runKey, lambda]);
  const names = useMemo(() => ({ x: N.time, y: N.count }), [N]);
  const charts = useMemo(() => view.liveCharts(current, F.decimal, names), [current, F, names]);
  const pathLegend = useMemo(() => view.legends.path(text), [text]);
  const gapsLegend = useMemo(() => view.legends.liveGaps(text), [text]);
  const countsLegend = useMemo(() => view.legends.liveCounts(text), [text]);
  const pathTip = useMemo(() => view.tips.path(current.arrivals, text.tips), [current, text]);
  const gapsTip = useMemo(() => view.tips.bar(charts.gapsChart, text.tips), [charts, text]);
  const countsTip = useMemo(() => view.tips.count(charts.countsChart, (k) => hw.poissonPmf(k, charts.mu), text.tips), [charts, text]);
  const full = current.arrivals.length >= view.LIVE_MAX_ARRIVALS;
  const restart = () => {
    setParams((p) => ({ ...p, draw: p.draw + 1 }));
    setPlaying(true);
  };
  return (
    <div className="hw4-try">
      <Title id="hw9-try-live" level={2}>{text.sections.tryLive}</Title>
      <Paras list={T.intro} />
      <Slider id="hw9-live-lambda" label={T.lambdaLabel(lambda)} valueText={F.plain(lambda)} max={hw.RATES.length - 1} value={params.lambda} onChange={(v) => setParams((p) => ({ ...p, lambda: v }))} />
      <Choices label={T.speedLabel} options={view.LIVE_SPEEDS.map((v, i) => [i, `${F.int(v)}×`])} value={params.speed} onChange={(v) => setParams((p) => ({ ...p, speed: v }))} />
      <p className="hw1-buttons">
        <button type="button" className="button" onClick={() => setPlaying((v) => !v)} aria-pressed={playing} disabled={full}>{playing ? T.pause : T.play}</button>
        <button type="button" className="button alt" onClick={restart}>{T.restart}</button>
      </p>
      <div className="hw1-charts">
        <Figure title={T.pathTitle(lambda)} draw={hw.drawPlane} data={charts.path} palette={palette} tip={pathTip} wide legend={pathLegend} />
      </div>
      <div className="hw1-charts">
        <Figure title={T.gapsTitle(lambda)} draw={hw.drawHistogram} data={charts.gapsChart} palette={palette} tip={gapsTip} legend={gapsLegend} />
        <Figure title={T.countsTitle(lambda)} draw={hw.drawHistogram} data={charts.countsChart} palette={palette} tip={countsTip} legend={countsLegend} />
      </div>
      <div className="hw1-caption hw4-line" aria-live="off">
        <p><strong>{T.readout(current, charts)}</strong></p>
      </div>
      {full && <p className="hw1-note">{T.stopped(current.arrivals.length)}</p>}
    </div>
  );
};

// --- 1.3 I tempi di interarrivo ------------------------------------------------------------------------

const Interarrival = ({ path, lambda, text, palette }) => {
  const I = text.interarrival;
  const F = text.fmt;
  const N = text.names;
  const a = path.analysis;
  const hist = useMemo(() => (a ? view.gapHistogramData(path.gaps, lambda, F.decimal) : null), [a, path, lambda, F]);
  const cdf = useMemo(() => (x) => hw.expCdf(x, lambda), [lambda]);
  const ecdf = useMemo(() => (a ? view.ecdfData(path.gaps, cdf, { decimal: F.decimal, names: { x: N.gap, y: N.ecdfY } }) : null), [a, path, cdf, F, N]);
  const qq = useMemo(() => (a ? view.qqData(path.gaps, (u) => hw.expQuantile(u, lambda), { decimal: F.decimal, names: { x: N.expQuantile, y: N.sample } }) : null), [a, path, lambda, F, N]);
  const memory = useMemo(() => (path.memory ? view.memoryData(path.memory, F.decimal) : null), [path, F]);
  const legends = useMemo(() => ({ hist: view.legends.gaps(text), ecdf: view.legends.ecdf(text, '1 - e^(-λx)'), qq: view.legends.qq(text), memory: view.legends.memory(text, lambda, F) }), [text, lambda, F]);
  const tips = useMemo(
    () => (a ? { hist: view.tips.bar(hist, text.tips), ecdf: view.tips.ecdf(ecdf.sorted, cdf, text.tips), qq: view.tips.qq(qq, text.tips), memory: path.memory ? view.tips.memory(path.memory, F, text.tips) : null } : null),
    [a, hist, ecdf, qq, cdf, path, F, text],
  );
  const theory = { n: F.na, mean: F.num(1 / lambda, 4), sd: F.num(1 / lambda, 4), cv: F.num(1, 3), median: F.num(Math.LN2 / lambda, 4), beyond: F.pct(Math.exp(-1)) };
  const sample = a ? { n: F.int(a.n), mean: F.num(a.mean, 4), sd: F.num(a.sd, 4), cv: F.num(a.cv, 3), median: F.num(path.median, 4), beyond: F.pct(path.beyondMean) } : null;
  return (
    <>
      <Theorem>{I.theorem}</Theorem>
      <Paras list={I.proof} />
      <Formulas>{I.formulas}</Formulas>
      {a ? (
        <>
          <div className="hw1-charts">
            <Figure title={I.histTitle(lambda)} draw={hw.drawHistogram} data={hist} palette={palette} tip={tips.hist} legend={legends.hist} />
            <Figure title={I.ecdfTitle(lambda)} draw={hw.drawPlane} data={ecdf.data} palette={palette} tip={tips.ecdf} legend={legends.ecdf} />
            <Figure title={I.qqTitle(lambda)} draw={hw.drawPlane} data={qq.data} palette={palette} tip={tips.qq} legend={legends.qq} />
            {memory && <Figure title={I.memoryTitle(lambda)} draw={hw.drawLineChart} data={memory} palette={palette} tip={tips.memory} legend={legends.memory} />}
          </div>
          <p>{I.memoryText}</p>
          <TableTitle>{I.tableTitle}</TableTitle>
          <div tabIndex={0} className="hw1-scroll">
            <table className="hw1-table hw1-compact">
              <thead>
                <tr><th scope="col">{I.cols.quantity}</th><th scope="col">{I.cols.sample}</th><th scope="col">{I.cols.theory}</th></tr>
              </thead>
              <tbody>
                {['n', 'mean', 'sd', 'cv', 'median', 'beyond'].map((k) => (
                  <tr key={k}><th scope="row">{I.rows[k]}</th><td>{sample[k]}</td><td>{theory[k]}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>{I.tests}</p>
          <Caption>{I.result(path, lambda)}</Caption>
        </>
      ) : (
        <p className="hw1-note">{text.simulation.tooFew(path.arrivals.length)}</p>
      )}
    </>
  );
};

// --- 1.4 I tempi di arrivo -------------------------------------------------------------------------------

const Arrival = ({ process, reps, run, k, setK, text, palette }) => {
  const A = text.arrival;
  const F = text.fmt;
  const N = text.names;
  const { lambda, R } = process;
  const order = reps ? reps.orders[hw.ORDERS.indexOf(k)] : null;
  const times = reps ? reps.reps.times[hw.ORDERS.indexOf(k)] : null;
  const hist = useMemo(() => (times ? view.orderHistogramData(times, k, lambda, F.decimal) : null), [times, k, lambda, F]);
  const cdf = useMemo(() => (t) => hw.gammaCdf(t, k, lambda), [k, lambda]);
  const ecdf = useMemo(() => (times ? view.ecdfData(times, cdf, { decimal: F.decimal, names: { x: N.tk(k), y: N.ecdfY } }) : null), [times, cdf, k, F, N]);
  const histLegend = useMemo(() => view.legends.order(text, k), [text, k]);
  const ecdfLegend = useMemo(() => view.legends.ecdf(text, `P(Gamma(${k}, λ) ≤ t)`), [text, k]);
  const histTip = useMemo(() => (hist ? view.tips.bar(hist, text.tips) : null), [hist, text]);
  const ecdfTip = useMemo(() => (ecdf ? view.tips.ecdf(ecdf.sorted, cdf, text.tips) : null), [ecdf, cdf, text]);
  return (
    <>
      <Theorem>{A.theorem}</Theorem>
      <Paras list={A.proofs} />
      <Formulas>{A.formulas}</Formulas>
      <p>{A.intro(R)}</p>
      <Choices label={A.orderLabel} options={hw.ORDERS.map((v) => [v, `k = ${v}`])} value={k} onChange={setK} />
      {reps ? (
        <>
          <div className="hw1-charts">
            <Figure title={A.histTitle(k, lambda, R)} draw={hw.drawHistogram} data={hist} palette={palette} tip={histTip} legend={histLegend} />
            <Figure title={A.ecdfTitle(k, lambda)} draw={hw.drawPlane} data={ecdf.data} palette={palette} tip={ecdfTip} legend={ecdfLegend} />
          </div>
          <Caption>{A.result(order, lambda)}</Caption>
          <TableTitle>{A.tableTitle(R)}</TableTitle>
          <div tabIndex={0} className="hw1-scroll">
            <table className="hw1-table hw1-compact hw9-wide">
              <thead>
                <tr>{['k', 'mean', 'theoryMean', 'variance', 'theoryVariance', 'D', 'p'].map((c) => <th key={c} scope="col">{A.cols[c]}</th>)}</tr>
              </thead>
              <tbody>
                {reps.orders.map((o) => (
                  <tr key={o.k} className={o.k === k ? 'is-marked' : ''}>
                    <th scope="row">{o.k}</th>
                    <td>{F.num(o.mean, 4)}</td>
                    <td>{F.num(o.theoryMean, 4)}</td>
                    <td>{F.num(o.variance, 4)}</td>
                    <td>{F.num(o.theoryVariance, 4)}</td>
                    <td>{F.num(o.ks.D, 4)}</td>
                    <td>{F.p(o.ks.p, o.ks.log10p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>{A.multiple(reps.orders)}</p>
        </>
      ) : (
        <p className="hw1-note hw1-pending" aria-live="off">{run.progress ? text.simulation.running(run.progress.done, R) : text.ui.computing}</p>
      )}
    </>
  );
};

// --- 1.5 I conteggi ---------------------------------------------------------------------------------------

const Counts = ({ process, path, reps, text, palette }) => {
  const C = text.counts;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T, R } = process;
  const mu = lambda * T;
  const counts = useMemo(() => (reps ? view.countsData(reps.reps.counts, mu, F.decimal) : null), [reps, mu, F]);
  const shares = useMemo(() => Float64Array.from(path.arrivals, (t) => t / T), [path, T]);
  const uniformCdf = useMemo(() => (u) => Math.min(1, Math.max(0, u)), []);
  const uniform = useMemo(() => (shares.length >= 3 ? view.ecdfData(shares, uniformCdf, { x0: 0, x1: 1, decimal: F.decimal, names: { x: N.share, y: N.ecdfY } }) : null), [shares, uniformCdf, F, N]);
  const countsLegend = useMemo(() => view.legends.counts(text), [text]);
  const uniformLegend = useMemo(() => view.legends.ecdf(text, 'F(u) = u'), [text]);
  const countsTip = useMemo(() => (counts ? view.tips.count(counts, (k) => hw.poissonPmf(k, mu), text.tips) : null), [counts, mu, text]);
  const uniformTip = useMemo(() => (uniform ? view.tips.ecdf(uniform.sorted, uniformCdf, text.tips) : null), [uniform, uniformCdf, text]);
  return (
    <>
      <Theorem>{C.theorem}</Theorem>
      <p>{C.proof}</p>
      <Theorem>{C.uniformTheorem}</Theorem>
      <p>{C.uniformProof}</p>
      <Formulas>{C.formulas}</Formulas>
      <p>{C.tests}</p>
      <div className="hw1-charts">
        {counts && <Figure title={C.countsTitle(lambda, T, R)} draw={hw.drawHistogram} data={counts} palette={palette} tip={countsTip} legend={countsLegend} />}
        {uniform && <Figure title={C.uniformTitle(path.arrivals.length, T)} draw={hw.drawPlane} data={uniform.data} palette={palette} tip={uniformTip} legend={uniformLegend} />}
      </div>
      {reps ? <Caption>{C.result(reps, lambda, T)}</Caption> : <p className="hw1-note hw1-pending">{text.ui.computing}</p>}
      {path.uniform && <p>{C.uniformResult(path.uniform)}</p>}
    </>
  );
};

// --- Prova: costruire il processo con lanci di moneta ------------------------------------------------------

const TryBuild = ({ process, text, palette }) => {
  const B = text.tryBuild;
  const F = text.fmt;
  const N = text.names;
  const { lambda, T } = process;
  const [index, setIndex] = useState(view.GRID_START);
  const p = hw.GRID_PS[index];
  const grid = useMemo(() => hw.gridExperiment({ lambda, T, p }), [lambda, T, p]);
  const dispersion = useMemo(() => hw.dispersionTest(grid.counts), [grid]);
  const counts = useMemo(() => view.gridCountsData(grid.counts, grid.n, p, F.decimal), [grid, p, F]);
  const cdf = useMemo(() => (x) => hw.expCdf(x, lambda), [lambda]);
  const gaps = useMemo(() => (grid.gaps.length >= 3 ? view.ecdfData(grid.gaps, cdf, { decimal: F.decimal, names: { x: N.gap, y: N.ecdfY } }) : null), [grid, cdf, F, N]);
  const rows = useMemo(() => view.distanceRows(lambda * T), [lambda, T]);
  const distances = useMemo(() => view.distancesData(rows, F.decimal), [rows, F]);
  const legends = useMemo(() => ({ counts: view.legends.gridCounts(text), gaps: view.legends.ecdf(text, '1 - e^(-λx)'), distances: view.legends.distances(text) }), [text]);
  const tips = useMemo(
    () => ({ counts: view.tips.count(counts, (k) => hw.poissonPmf(k, grid.mu), text.tips), gaps: gaps ? view.tips.ecdf(gaps.sorted, cdf, text.tips) : null, distances: view.tips.distances(rows, text.tips) }),
    [counts, grid, gaps, cdf, rows, text],
  );
  return (
    <div className="hw4-try">
      <Title id="hw9-try-build" level={2}>{text.sections.tryBuild}</Title>
      <Paras list={B.intro} />
      <Formulas>{B.formulas}</Formulas>
      <Slider id="hw9-grid-p" label={B.pLabel(p, grid.dt)} valueText={F.plain(p)} max={hw.GRID_PS.length - 1} value={index} onChange={setIndex} />
      <div className="hw1-charts">
        <Figure title={B.countsTitle(grid.n, p, grid.R)} draw={hw.drawHistogram} data={counts} palette={palette} tip={tips.counts} legend={legends.counts} />
        {gaps && <Figure title={B.gapsTitle(grid.dt)} draw={hw.drawPlane} data={gaps.data} palette={palette} tip={tips.gaps} legend={legends.gaps} />}
      </div>
      <div className="hw1-charts">
        <Figure title={B.distancesTitle(lambda * T)} draw={hw.drawLineChart} data={distances} palette={palette} tip={tips.distances} wide legend={legends.distances} link={view.links.distances} />
      </div>
      <Caption>{B.readout(grid, dispersion)}</Caption>
      <details className="hw2-details">
        <summary>{B.tableTitle}</summary>
        <div tabIndex={0} className="hw1-scroll">
          <table id={view.LINKED_TABLES.distances} className="hw1-table hw1-compact">
            <thead><tr>{['p', 'n', 'tv', 'bound', 'gap'].map((c) => <th key={c} scope="col">{B.cols[c]}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.p} className={r.p === p ? 'is-marked' : ''}>
                  <th scope="row">{F.plain(r.p)}</th>
                  <td>{F.int(r.n)}</td>
                  <td>{F.sig(r.tv, 3)}</td>
                  <td>{F.sig(r.barbourHall, 3)}</td>
                  <td>{F.sig(r.gap, 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};

// --- 1.6 Sovrapposizione e diradamento -----------------------------------------------------------------------

const Superposition = ({ choice, setChoice, merged, thin, repeats, text, palette }) => {
  const P = text.superposition;
  const F = text.fmt;
  const N = text.names;
  const c = view.superOf(choice);
  const set = (patch) => setChoice((s) => ({ ...s, ...patch }));
  const names = useMemo(() => ({ x: N.time, y: N.count }), [N]);
  const sum = useMemo(() => view.superData(merged, c.T, F.decimal, names), [merged, c.T, F, names]);
  const gaps = useMemo(() => view.gapHistogramData(merged.gaps, merged.rate, F.decimal), [merged, F]);
  const scatter = useMemo(() => (repeats ? view.thinScatterData(repeats, F.decimal, { x: N.kept, y: N.rest }) : null), [repeats, F, N]);
  const legends = useMemo(() => ({ sum: view.legends.super(text), gaps: view.legends.gaps(text), thin: view.legends.thin(text) }), [text]);
  const tips = useMemo(() => ({ sum: view.tips.super(merged, text.tips), gaps: view.tips.bar(gaps, text.tips), thin: scatter ? view.tips.thin(scatter, text.tips) : null }), [merged, gaps, scatter, text]);
  const every = thin.every;
  const rows = repeats
    ? [
        ['merged', F.num(merged.ks.D, 4), F.na, F.p(merged.ks.p, merged.ks.log10p)],
        ['rejections', F.pct(repeats.mergedRejections / repeats.R), F.pct(hw.SIGNIFICANCE, 0), F.na],
        ['share', F.pct(merged.share), F.pct(merged.expected), F.p(merged.p, merged.log10p)],
        ['first', F.pct(repeats.share), F.pct(repeats.expected), F.p(repeats.firstTest.p, repeats.firstTest.log10p)],
        ['counts', `χ² = ${F.num(repeats.mergedFit.X2, 2)}`, `${repeats.mergedFit.df}`, F.p(repeats.mergedFit.p, repeats.mergedFit.log10p)],
        ['random', F.num(thin.ksRandom.D, 4), F.na, F.p(thin.ksRandom.p, thin.ksRandom.log10p)],
        ['regular', F.num(thin.ksRegular.D, 4), F.na, F.p(thin.ksRegular.p, thin.ksRegular.log10p)],
        ['cvRandom', F.num(thin.cvRandom, 3), F.num(1, 3), F.na],
        ['cvRegular', F.num(thin.cvRegular, 3), `1/√${every} = ${F.num(1 / Math.sqrt(every), 3)}`, F.na],
        ['corrRandom', F.num(repeats.random.m.r, 3), F.num(0, 3), F.p(repeats.random.m.p, repeats.random.m.log10p)],
        ['corrRegular', F.num(repeats.regular.m.r, 3), F.num(0, 3), F.p(repeats.regular.m.p, repeats.regular.m.log10p)],
      ]
    : [];
  const rowName = (k) => (typeof P.rows[k] === 'function' ? P.rows[k](repeats.R) : P.rows[k]);
  return (
    <>
      <p>{P.intro}</p>
      <Paras list={P.theorems} />
      <Formulas>{P.formulas}</Formulas>
      <Slider id="hw9-super-benign" label={P.benignLabel(c.benign)} valueText={F.plain(c.benign)} max={hw.SUPER_RATES.length - 1} value={choice.benign} onChange={(benign) => set({ benign })} />
      <Slider id="hw9-super-attack" label={P.attackLabel(c.attack)} valueText={F.plain(c.attack)} max={hw.SUPER_RATES.length - 1} value={choice.attack} onChange={(attack) => set({ attack })} />
      <Choices label={P.pLabel(c.p)} options={hw.THIN_PS.map((v, i) => [i, F.plain(v)])} value={choice.p} onChange={(p) => set({ p })} />
      <p className="hw1-buttons">
        <button type="button" className="button alt" onClick={() => set({ draw: choice.draw + 1 })}>{P.newDraw}</button>
      </p>
      <div className="hw1-charts">
        <Figure title={P.superTitle(c.benign, c.attack)} draw={hw.drawPlane} data={sum} palette={palette} tip={tips.sum} wide legend={legends.sum} />
      </div>
      <div className="hw1-charts">
        <Figure title={P.mergedTitle(merged.rate)} draw={hw.drawHistogram} data={gaps} palette={palette} tip={tips.gaps} legend={legends.gaps} />
        {scatter && <Figure title={P.thinTitle(c.p, repeats.R)} draw={hw.drawPlane} data={scatter.data} palette={palette} tip={tips.thin} legend={legends.thin} />}
      </div>
      {repeats ? (
        <>
          <TableTitle>{P.tableTitle}</TableTitle>
          <table className="hw1-table hw1-discussion-table">
            <thead><tr>{['check', 'value', 'theory', 'p'].map((k) => <th key={k} scope="col">{P.cols[k]}</th>)}</tr></thead>
            <tbody>
              {rows.map(([k, value, theory, p]) => (
                <tr key={k}>
                  <th scope="row" data-label={P.cols.check}>{rowName(k)}</th>
                  <td data-label={P.cols.value}>{value}</td>
                  <td data-label={P.cols.theory}>{theory}</td>
                  <td data-label={P.cols.p}>{p}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Caption>{P.result(merged, repeats, thin, c)}</Caption>
        </>
      ) : (
        <p className="hw1-note hw1-pending">{text.ui.computing}</p>
      )}
      <p>{P.security}</p>
    </>
  );
};

// --- 1.7 Gli arrivi del laboratorio ----------------------------------------------------------------------------

const streamName = (row, N) => (row.kind === 'host' ? N.streams.host(row.host) : N.streams[row.key]);

const Lab = ({ rows, facts, lilliefors, text, palette }) => {
  const L = text.lab;
  const F = text.fmt;
  const N = text.names;
  const [key, setKey] = useState(view.LAB_START);
  const sets = useMemo(() => hw.labSets(), []);
  const set = useMemo(() => sets.find((s) => s.key === key), [sets, key]);
  const row = useMemo(() => rows.find((r) => r.key === key), [rows, key]);
  const name = streamName(row, N);
  const hist = useMemo(() => view.labHistogramData(set.gaps, row.rate, F.decimal), [set, row, F]);
  const qq = useMemo(() => view.labQqData(set.gaps, row.rate, F.decimal, { x: N.expQuantileFitted, y: N.sample }), [set, row, F, N]);
  const rate = useMemo(() => view.labRateData(set.times, F.decimal), [set, F]);
  const legends = useMemo(() => ({ hist: view.legends.labHist(text), qq: view.legends.qq(text), rate: view.legends.labRate(text) }), [text]);
  const tips = useMemo(() => ({ hist: view.tips.bar(hist, text.tips), qq: view.tips.qq(qq, text.tips), rate: view.tips.labRate(rate, text.tips) }), [hist, qq, rate, text]);
  const options = rows.map((r) => [r.key, streamName(r, N)]);
  const lill = lilliefors.value;
  return (
    <>
      <Paras list={L.intro} />
      <Select id="hw9-lab-stream" label={L.streamLabel} options={options} value={key} onChange={setKey} />
      <div className="hw1-charts">
        <Figure title={L.histTitle(name)} draw={hw.drawHistogram} data={hist} palette={palette} tip={tips.hist} legend={legends.hist} />
        <Figure title={L.qqTitle(name)} draw={hw.drawPlane} data={qq.data} palette={palette} tip={tips.qq} legend={legends.qq} />
      </div>
      <div className="hw1-charts">
        <Figure title={L.rateTitle(name)} draw={hw.drawHistogram} data={rate} palette={palette} tip={tips.rate} wide legend={legends.rate} />
      </div>
      <Caption>{L.result(row, lill ? lill[key] : null, name)}</Caption>
      <p>{L.estimated}</p>
      <TableTitle>{L.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact hw9-wide">
          <thead><tr>{['stream', 'n', 'mean', 'cv', 'short', 'D', 'p', 'lilliefors', 'lb'].map((c) => <th key={c} scope="col">{L.cols[c]}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={r.key === key ? 'is-marked' : ''}>
                <th scope="row">{r.kind === 'host' ? r.host : N.streamsShort[r.key]}</th>
                <td>{F.int(r.n)}</td>
                <td>{F.sig(r.mean, 4)}</td>
                <td>{F.num(r.cv, 3)}</td>
                <td>{F.pct(r.shortShare)}</td>
                <td>{F.num(r.ks.D, 4)}</td>
                <td>{F.p(r.ks.p, r.ks.log10p)}</td>
                <td>{lill ? F.p(lill[r.key].p) : '...'}</td>
                <td>{F.p(r.lb.p, r.lb.log10p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hw1-note">{L.tableNote(rows[0].shortExpected)}</p>
      {!lill && <p className="hw1-note hw1-pending" aria-live="off">{L.pending}</p>}
      <p>{L.reading(facts)}</p>
      <p>{L.palm(facts)}</p>
      <p>{L.security}</p>
      <p className="hw1-note">{L.citation}</p>
      <ul className="hw1-note">
        {L.files(hw.LAB.files).map((line) => <li key={line}><code>{line}</code></li>)}
      </ul>
      <p className="hw1-buttons">
        <a href={THESIS_PAGE} className="button alt small icon solid fa-book">{L.thesisLink}</a>
        <a href={THESIS_ZIP} download="tesina-arcari.zip" className="button alt small icon solid fa-download">{L.zipLink}</a>
      </p>
    </>
  );
};

// --- 1.8-1.10 L'Esercizio 1.B -----------------------------------------------------------------------------------

// Le maniglie da trascinare (attachHandlesEditor in homework9.js): le punte
// dei vettori, l'angolo di Young, i punti delle sfere, la connessione
// dell'attacco. Il canvas resta lo stesso; cambiano i parametri della scena,
// la tavolozza, i decimali, le parti nascoste e le parole. `place` riporta
// le maniglie dove dice (il pulsante che torna all'inizio): ogni oggetto
// nuovo e' una nuova richiesta.
const HandlesEditor = ({ setup, params, onChange, palette, decimal, hidden, describe, tip = null, label, className, place = null }) => {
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
    const editor = hw.attachHandlesEditor(canvas, { ...setup, params, palette, decimal, hidden, describe, tip, onChange: (s) => change.current && change.current(s), requestDraw: () => chart && chart.redraw() });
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
  useEffect(() => {
    if (controls.current) controls.current.setParams(params);
  }, [params]);
  useEffect(() => {
    if (controls.current) controls.current.setPalette(palette);
    if (chartRef.current) chartRef.current.setPalette(palette);
  }, [palette]);
  useEffect(() => {
    if (controls.current) controls.current.setDecimal(decimal);
  }, [decimal]);
  useEffect(() => {
    if (controls.current) controls.current.setHidden(hidden);
  }, [hidden]);
  useEffect(() => {
    if (!controls.current) return;
    controls.current.setDescribe(describe);
    controls.current.setTip(tip);
  }, [describe, tip]);
  useEffect(() => {
    if (controls.current && place) controls.current.setAt(place);
  }, [place]);
  return (
    <div className="kit-stage kit-source">
      <div className="kit-plot">
        <canvas ref={ref} className={`hw1-canvas hw7-editor ${className}`} tabIndex={0} role="application" aria-label={label} />
      </div>
      {tools}
    </div>
  );
};

/** The parts a legend hides, as a stable array: the same array until the reader presses a button. */
function useHiddenParts(legend) {
  const [off, toggle] = useHidden();
  const key = hiddenParts(legend, off).join(' ');
  const parts = useMemo(() => (key ? key.split(' ') : []), [key]);
  return [off, toggle, parts];
}

// --- 1.8 Cauchy-Schwarz ---

const Cauchy = ({ facts, text }) => {
  const C = text.cauchy;
  return (
    <>
      <p>{C.intro}</p>
      <Theorem>{C.theorem}</Theorem>
      <p>{C.proofsIntro}</p>
      <Formulas>{C.formulas}</Formulas>
      {facts ? <Paras list={C.after(facts)} /> : <p className="hw1-note hw1-pending">{text.ui.computing}</p>}
    </>
  );
};

const TryVectors = ({ text, palette }) => {
  const T = text.tryVectors;
  const F = text.fmt;
  const [place, setPlace] = useState(null);
  const setup = useMemo(() => ({ handles: view.vectorsHandles(), scene: view.vectorsScene, constrain: view.vectorsConstrain, step: view.VECTORS_STEP }), []);
  const [at, setAt] = useState(() => ({ x: view.VECTORS_START.x, y: view.VECTORS_START.y }));
  const f = useMemo(() => hw.cauchySchwarz(at.x, at.y), [at]);
  const params = useMemo(() => ({ names: T.names }), [T]);
  const describe = useCallback((id, s) => T.handle(id, s.at[id][0], s.at[id][1]), [T]);
  const onChange = useCallback((s) => setAt({ x: s.at.x, y: s.at.y }), []);
  const legend = useMemo(() => view.legends.vectors(text), [text]);
  const [off, toggle, hidden] = useHiddenParts(legend);
  const parabola = useMemo(() => view.schwarzParabolaData(f, F.decimal), [f, F]);
  const parabolaLegend = useMemo(() => view.legends.schwarzParabola(text), [text]);
  const parabolaTip = useMemo(() => view.tips.schwarzParabola(f, text.tips), [f, text]);
  const reset = () => setPlace({ x: view.VECTORS_START.x, y: view.VECTORS_START.y });
  return (
    <div className="hw4-try">
      <Title id="hw9-try-vectors" level={2}>{text.sections.tryVectors}</Title>
      <Paras list={T.intro} />
      <HandlesEditor setup={setup} params={params} onChange={onChange} palette={palette} decimal={F.decimal} hidden={hidden} describe={describe} label={T.canvasLabel} className="hw9-vectors" place={place} />
      <ChartLegend items={legend} palette={palette} hidden={off} onToggle={toggle} />
      <Caption>{T.readout(f, at.x, at.y)}</Caption>
      <div className="hw1-charts">
        <Figure title={T.parabolaTitle} draw={hw.drawPlane} data={parabola} palette={palette} tip={parabolaTip} wide legend={parabolaLegend} />
      </div>
      <p className="hw1-buttons">
        <button type="button" className="button alt" onClick={reset}>{T.reset}</button>
      </p>
    </div>
  );
};

// --- 1.9 La normalizzazione di r ---

const Normalization = ({ facts, rSize, setRSize, text, palette }) => {
  const N = text.normalization;
  const F = text.fmt;
  const n = hw.R_SIZES[rSize];
  const law = useMemo(() => view.rLawFacts(n), [n]);
  const data = useMemo(() => view.rLawData(law, F.decimal), [law, F]);
  const legend = useMemo(() => view.legends.rLaw(text, n), [text, n]);
  const tip = useMemo(() => view.tips.bar(data, text.tips), [data, text]);
  // P(|r| >= 1/2) for independent pairs: a half with 4 pairs, almost nothing with 30
  const beyond = (size) => 2 * (1 - hw.rCdf(0.5, size));
  return (
    <>
      <p>{N.intro}</p>
      <Formulas>{N.formulas}</Formulas>
      <p>{N.triangles}</p>
      <Formulas>{N.trianglesFormulas}</Formulas>
      <p>{N.anscombe}</p>
      <TableTitle>{N.tableTitle}</TableTitle>
      {facts ? (
        <div tabIndex={0} className="hw1-scroll">
          <table className="hw1-table hw1-compact hw9-wide">
            <thead><tr>{['set', 'r', 'oneMinus', 'sum', 'denominator', 'ratio', 'exact'].map((c) => <th key={c} scope="col">{N.cols[c]}</th>)}</tr></thead>
            <tbody>
              {facts.anscombe.map((a) => (
                <tr key={a.set}>
                  <th scope="row">{['I', 'II', 'III', 'IV'][a.set]}</th>
                  <td>{F.num(a.r, 6)}</td>
                  <td>{F.num(a.oneMinus, 6)}</td>
                  <td>{F.sig(a.sum, 7)}</td>
                  <td>{F.sig(a.denominator, 7)}</td>
                  <td>{F.num(a.ratio, 6)}</td>
                  <td>{N.exact(a.cauchyBinet, a.centred)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="hw1-note hw1-pending">{text.ui.computing}</p>
      )}
      <p className="hw1-note">{N.tableNote}</p>
      <p>{N.lawIntro}</p>
      <Formulas>{N.lawFormulas}</Formulas>
      <p>{N.lawWhy}</p>
      <Choices label={N.sizeLabel} options={hw.R_SIZES.map((v, i) => [i, String(v)])} value={rSize} onChange={setRSize} />
      <div className="hw1-charts">
        <Figure title={N.chartTitle(n, law.R)} draw={hw.drawHistogram} data={data} palette={palette} tip={tip} wide legend={legend} note={N.chartNote(law.R)} />
      </div>
      <Caption>{N.readout(law)}</Caption>
      <p>{N.after(beyond(4), beyond(30))}</p>
    </>
  );
};

const trianglesStart = () => ({ xs: Float64Array.from(view.TRIANGLES_START.xs), ys: Float64Array.from(view.TRIANGLES_START.ys) });

const TryTriangles = ({ text, palette }) => {
  const T = text.tryTriangles;
  const F = text.fmt;
  const [points, setPoints] = useState(trianglesStart);
  const [mode, setMode] = useState(view.TRIANGLE_MODES[0]);
  const decorate = useMemo(() => view.trianglesDecoration(mode), [mode]);
  const facts = useMemo(() => view.trianglesFacts(points.xs, points.ys, mode), [points, mode]);
  const labels = useMemo(() => ({ point: T.point, xName: 'X', yName: 'Y' }), [T]);
  const legend = useMemo(() => view.legends.triangles(text), [text]);
  const [off, toggle, hidden] = useHiddenParts(legend);
  const onChange = useCallback((p) => setPoints({ xs: p.xs, ys: p.ys }), []);
  return (
    <div className="hw4-try">
      <Title id="hw9-try-triangles" level={2}>{text.sections.tryTriangles}</Title>
      <Paras list={T.intro} />
      <Choices label={T.modeLabel} options={view.TRIANGLE_MODES.map((m) => [m, T.modes[m]])} value={mode} onChange={setMode} />
      <PointsEditor points={points} onChange={onChange} palette={palette} decimal={F.decimal} labels={labels} label={T.canvasLabel} hidden={hidden} fits={TRIANGLE_FITS} decorate={decorate} className="hw9-triangles" />
      <ChartLegend items={legend} palette={palette} hidden={off} onToggle={toggle} />
      <Caption>{T.summary(facts)}</Caption>
      <p className="hw1-buttons">
        <button type="button" className="button alt" onClick={() => setPoints(trianglesStart())}>{T.reset}</button>
      </p>
    </div>
  );
};

// --- 1.10 Hölder ---

const Holder = ({ text, palette }) => {
  const H = text.holder;
  const F = text.fmt;
  const means = useMemo(() => view.powerMeans(), []);
  const meansData = useMemo(() => view.powerMeanData(means, F.decimal), [means, F]);
  const meansLegend = useMemo(() => view.legends.powerMeans(text), [text]);
  const meansTip = useMemo(() => view.tips.powerMeans(means, text.tips), [means, text]);
  // a column hidden in the legend also leaves the table
  const [meansOff, meansToggle] = useHidden();
  const [p0, setP0] = useState(view.PARTNER_START);
  const ratio = useMemo(() => hw.holderCurves(p0), [p0]);
  const rows = useMemo(() => hw.holderRows(), []);
  const ratioData = useMemo(() => view.holderData(ratio, F.decimal), [ratio, F]);
  const ratioLegend = useMemo(() => view.legends.holder(text), [text]);
  const ratioTip = useMemo(() => view.tips.holder(ratio, text.tips), [ratio, text]);
  const handles = useMemo(
    () => ({
      items: view.partnerHandles(p0, F),
      onChange: (id, theta) => setP0(hw.PARTNER_PS.reduce((best, p) => (Math.abs(1 / p - theta) < Math.abs(1 / best - theta) ? p : best), hw.PARTNER_PS[0])),
    }),
    [p0, F],
  );
  const pText = (p) => (p === Infinity ? '∞' : F.short(p, 4));
  return (
    <>
      <p>{H.intro}</p>
      <Formulas>{H.formulas}</Formulas>
      <p>{H.youngIntro}</p>
      <Formulas>{H.youngFormulas}</Formulas>
      <p>{H.proofIntro}</p>
      <Formulas>{H.proofFormulas}</Formulas>
      <p>{H.consequencesIntro}</p>
      <Formulas>{H.consequences}</Formulas>
      <p>{H.meansText(means)}</p>
      <div className="hw1-charts">
        <Figure title={H.meansTitle} draw={hw.drawLineChart} data={meansData} palette={palette} tip={meansTip} wide legend={meansLegend} hidden={meansOff} onToggle={meansToggle} />
      </div>
      <TableTitle>{H.meansTableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact hw9-wide hw9-whole">
          <thead><tr>{['column', 'm1', 'm2', 'm4', 'm16', 'max', 'zeros'].map((c) => <th key={c} scope="col">{H.meansCols[c]}</th>)}</tr></thead>
          <tbody>
            {means.map((c, i) =>
              meansOff.has(i) ? null : (
                <tr key={c.name}>
                  <th scope="row">{H.column(c.name)}</th>
                  {c.table.map((v, k) => <td key={k}>{F.sig(v, 4)}</td>)}
                  <td>{F.sig(c.max, 4)}</td>
                  <td>{F.pct(c.zeros)}</td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <p>{H.ratioText(rows, view.PARTNER_START)}</p>
      <div className="hw1-charts">
        <Figure title={H.ratioTitle(p0)} draw={hw.drawLineChart} data={ratioData} palette={palette} tip={ratioTip} wide legend={ratioLegend} link={view.links.holder} handles={handles} />
      </div>
      <TableTitle>{H.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table id={view.LINKED_TABLES.holder} className="hw1-table hw1-compact hw9-wide hw9-whole">
          <thead><tr>{['p', 'q', 'normX', 'normY', 'dot', 'ratio', 'sum', 'bound'].map((c) => <th key={c} scope="col">{H.cols[c]}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.p} className={r.p === 2 ? 'is-marked' : ''}>
                <th scope="row">{pText(r.p)}</th>
                <td>{pText(r.q)}</td>
                <td>{F.sig(r.normX, 6)}</td>
                <td>{F.sig(r.normY, 6)}</td>
                <td>{F.sig(Math.abs(r.dot), 6)}</td>
                <td>{F.num(r.ratio, 4)}</td>
                <td>{F.sig(r.sumNorm, 6)}</td>
                <td>{F.sig(r.normXp + r.normYp, 6)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hw1-note">{H.tableNote}</p>
    </>
  );
};

const TryYoung = ({ text, palette }) => {
  const T = text.tryYoung;
  const F = text.fmt;
  const [pIndex, setPIndex] = useState(view.YOUNG_START.p);
  const p = hw.HOLDER_PS[pIndex];
  const q = hw.conjugate(p);
  const params = useMemo(() => ({ p }), [p]);
  const youngSetup = useMemo(() => ({ handles: view.youngHandles(), scene: view.youngScene, constrain: view.youngConstrain, step: 0.05 }), []);
  const ballsSetup = useMemo(() => ({ handles: view.ballsHandles(hw.HOLDER_PS[view.YOUNG_START.p]), scene: view.ballsScene, constrain: view.ballsConstrain, step: 0.05 }), []);
  const [corner, setCorner] = useState([view.YOUNG_START.a, view.YOUNG_START.b]);
  const [balls, setBalls] = useState(() => {
    const [x, y] = ballsSetup.handles;
    return { x: [x.x, x.y], y: [y.x, y.y] };
  });
  const onYoung = useCallback((s) => setCorner(s.at.corner), []);
  const onBalls = useCallback((s) => setBalls({ x: s.at.x, y: s.at.y }), []);
  const describeYoung = useCallback((id, s) => T.corner(s.at.corner[0], s.at.corner[1]), [T]);
  const describeBalls = useCallback((id, s) => T.point(id, s.at[id]), [T]);
  const youngLegend = useMemo(() => view.legends.young(text), [text]);
  const ballsLegend = useMemo(() => view.legends.balls(text), [text]);
  const [youngOff, youngToggle, youngHidden] = useHiddenParts(youngLegend);
  const [ballsOff, ballsToggle, ballsHidden] = useHiddenParts(ballsLegend);
  const star = hw.dualVector(balls.x, p);
  const dot = balls.x[0] * balls.y[0] + balls.x[1] * balls.y[1];
  const equal = Math.hypot(balls.y[0] - star[0], balls.y[1] - star[1]) < 1e-9;
  return (
    <div className="hw4-try">
      <Title id="hw9-try-young" level={2}>{text.sections.tryYoung}</Title>
      <Paras list={T.intro} />
      <Slider id="hw9-young-p" label={T.pLabel(p, q)} valueText={T.pLabel(p, q)} max={hw.HOLDER_PS.length - 1} value={pIndex} onChange={setPIndex} />
      <div className="hw1-charts">
        <figure className="hw1-figure kit-figure">
          <HandlesEditor setup={youngSetup} params={params} onChange={onYoung} palette={palette} decimal={F.decimal} hidden={youngHidden} describe={describeYoung} label={T.youngLabel} className="hw9-young" />
          <ChartLegend items={youngLegend} palette={palette} hidden={youngOff} onToggle={youngToggle} />
          <figcaption>{T.youngTitle}</figcaption>
        </figure>
        <figure className="hw1-figure kit-figure">
          <HandlesEditor setup={ballsSetup} params={params} onChange={onBalls} palette={palette} decimal={F.decimal} hidden={ballsHidden} describe={describeBalls} label={T.ballsLabel} className="hw9-balls" />
          <ChartLegend items={ballsLegend} palette={palette} hidden={ballsOff} onToggle={ballsToggle} />
          <figcaption>{T.ballsTitle}</figcaption>
        </figure>
      </div>
      <Caption>{T.youngReadout(hw.young(corner[0], corner[1], p))}</Caption>
      <Caption>{T.ballsReadout({ x: balls.x, y: balls.y, dot, equal, star })}</Caption>
    </div>
  );
};

const Security = ({ facts, text }) => (facts ? <Paras list={text.holder.security(facts)} /> : <p className="hw1-note hw1-pending">{text.ui.computing}</p>);

const TryAttack = ({ text, palette }) => {
  const T = text.tryAttack;
  const F = text.fmt;
  const [place, setPlace] = useState(null);
  const [pIndex, setPIndex] = useState(view.ATTACK_START.p);
  const [epsIndex, setEpsIndex] = useState(view.ATTACK_START.eps);
  const p = hw.ATTACK_PS[pIndex];
  const eps = hw.ATTACK_EPS[epsIndex];
  const plane = useMemo(() => view.attackPlane(), []);
  const curves = useMemo(() => view.evasionCurves(), []);
  const setup = useMemo(() => ({ handles: view.attackHandles(), scene: view.attackScene, constrain: view.attackConstrain, step: 0.05, jump: true }), []);
  const params = useMemo(() => ({ p, eps, names: T.names }), [p, eps, T]);
  const [z, setZ] = useState(() => [setup.handles[0].x, setup.handles[0].y]);
  const onChange = useCallback((s) => setZ(s.at.record), []);
  const score = useCallback((v) => plane.det.b + plane.det.w[0] * v[0] + plane.det.w[1] * v[1], [plane]);
  const describe = useCallback((id, s) => T.handle(s.at.record, score(s.at.record)), [T, score]);
  const tip = useMemo(() => view.tips.attackPoint(text.tips), [text]);
  const legend = useMemo(() => view.legends.attack(text), [text]);
  const [off, toggle, hidden] = useHiddenParts(legend);
  const data = useMemo(() => view.evasionData(curves, F.decimal), [curves, F]);
  const evasionLegend = useMemo(() => view.legends.evasion(text), [text]);
  const evasionTip = useMemo(() => view.tips.evasion(curves, text.tips), [curves, text]);
  const handles = useMemo(
    () => ({
      items: view.epsHandles(eps, F),
      onChange: (id, v) => setEpsIndex(hw.ATTACK_EPS.reduce((best, e, i) => (Math.abs(e - v) < Math.abs(hw.ATTACK_EPS[best] - v) ? i : best), 0)),
    }),
    [eps, F],
  );
  const facts = view.attackFacts(z, p, eps);
  const share = curves.pair[pIndex].shares[epsIndex];
  const normName = (v) => (v === Infinity ? T.norms.inf : v === 2 ? T.norms.two : T.norms.one);
  const pText = (v) => (v === Infinity ? '∞' : F.plain(v));
  const reset = () => setPlace({ record: [setup.handles[0].x, setup.handles[0].y] });
  return (
    <div className="hw4-try">
      <Title id="hw9-try-attack" level={2}>{text.sections.tryAttack}</Title>
      <Paras list={T.intro} />
      <Choices label={T.pLabel} options={hw.ATTACK_PS.map((v, i) => [i, normName(v)])} value={pIndex} onChange={setPIndex} />
      <Slider id="hw9-attack-eps" label={T.epsLabel(eps)} valueText={F.num(eps, 2)} max={hw.ATTACK_EPS.length - 1} value={epsIndex} onChange={setEpsIndex} />
      <HandlesEditor setup={setup} params={params} onChange={onChange} palette={palette} decimal={F.decimal} hidden={hidden} describe={describe} tip={tip} label={T.canvasLabel} className="hw9-attack" place={place} />
      <ChartLegend items={legend} palette={palette} hidden={off} onToggle={toggle} />
      <Caption>{T.readout(facts, share)}</Caption>
      <div className="hw1-charts">
        <Figure title={T.chartTitle} draw={hw.drawLineChart} data={data} palette={palette} tip={evasionTip} wide legend={evasionLegend} handles={handles} />
      </div>
      <TableTitle>{T.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact hw9-wide hw9-whole">
          <thead>
            <tr>
              {['p', 'q', 'normPair', 'medianPair', 'sharePair', 'normFull', 'medianFull', 'shareFull'].map((c) => (
                <th key={c} scope="col">{typeof T.cols[c] === 'function' ? T.cols[c](eps) : T.cols[c]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hw.ATTACK_PS.map((v, i) => {
              const pair = curves.pair[i];
              const full = curves.full[i];
              return (
                <tr key={String(v)} className={i === pIndex ? 'is-marked' : ''}>
                  <th scope="row">ℓ^{pText(v)}</th>
                  <td>{pText(hw.conjugate(v))}</td>
                  <td>{F.sig(pair.normW, 4)}</td>
                  <td>{F.num(pair.median, 3)}</td>
                  <td>{F.pct(pair.shares[epsIndex])}</td>
                  <td>{F.sig(full.normW, 4)}</td>
                  <td>{F.num(full.median, 3)}</td>
                  <td>{F.pct(full.shares[epsIndex])}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="hw1-note">{T.tableNote}</p>
      <p className="hw1-buttons">
        <button type="button" className="button alt" onClick={reset}>{T.reset}</button>
      </p>
    </div>
  );
};

// --- 2.1 Il dataset ---------------------------------------------------------------------------------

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
          <Slider id="hw9-sim-c" label={D.cLabel(hw.CURVATURES[choice.c])} valueText={F.num(hw.CURVATURES[choice.c], 1)} max={hw.CURVATURES.length - 1} value={choice.c} onChange={(c) => set({ c })} />
          <Slider id="hw9-sim-sigma" label={D.sigmaLabel(hw.NOISES[choice.sigma])} valueText={F.num(hw.NOISES[choice.sigma], 2)} max={hw.NOISES.length - 1} value={choice.sigma} onChange={(sigma) => set({ sigma })} />
          <Slider id="hw9-sim-shift" label={D.shiftLabel(hw.SHIFTS[choice.shift])} valueText={F.num(hw.SHIFTS[choice.shift], 2)} max={hw.SHIFTS.length - 1} value={choice.shift} onChange={(shift) => set({ shift })} />
          <Slider id="hw9-sim-n" label={D.nLabel(hw.SIM_SIZES[choice.n])} valueText={F.int(hw.SIM_SIZES[choice.n])} max={hw.SIM_SIZES.length - 1} value={choice.n} onChange={(n) => set({ n })} />
          <p className="hw1-buttons">
            <button type="button" className="button alt" onClick={() => set({ draw: choice.draw + 1 })}>{D.newSample}</button>
          </p>
        </>
      )}
      {choice.source === 'nslkdd' && (
        <>
          <div className="hw6-pair">
            <Select id="hw9-nsl-x" label={D.xLabel} options={variables.filter(([v]) => v !== choice.y)} value={choice.x} onChange={(x) => set({ x })} />
            <Select id="hw9-nsl-y" label={D.yLabel} options={variables.filter(([v]) => v !== choice.x)} value={choice.y} onChange={(y) => set({ y })} />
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

const DatasetStats = ({ points, q, label, text }) => {
  const D = text.dataset;
  const F = text.fmt;
  const m = q.m;
  const rows = [
    [D.statsRows.mean, F.sig(m.meanX, 6), F.sig(m.meanY, 6)],
    [D.statsRows.sd, F.sig(m.sdX, 5), F.sig(m.sdY, 5)],
    [D.statsRows.min, F.sig(m.minX, 6), F.sig(m.minY, 6)],
    [D.statsRows.max, F.sig(m.maxX, 6), F.sig(m.maxY, 6)],
    [D.statsRows.distinct, F.int(hw.distinctCount(points.xs)), F.int(hw.distinctCount(points.ys))],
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
      {m.r !== null && <p><strong>{D.together(q)}</strong></p>}
    </>
  );
};

const DatasetSources = ({ choice, text }) => {
  const D = text.dataset;
  if (choice.source === 'galton') return <p className="hw1-note">{D.galtonSource}</p>;
  if (choice.source === 'anscombe') return <p className="hw1-note">{D.anscombeSource}</p>;
  if (choice.source === 'simulated') return <p className="hw1-note">{D.simulatedNote(hw.SIM_SIZES[choice.n], hw.CURVATURES[choice.c], hw.NOISES[choice.sigma], hw.SHIFTS[choice.shift])}</p>;
  if (choice.source !== 'nslkdd') return null;
  return (
    <>
      <p className="hw1-note">{D.citation}</p>
      <p className="hw1-buttons">
        <a href={hw.DATA_SOURCE.url} target="_blank" rel="noopener noreferrer" className="button alt small icon solid fa-external-link-alt">{D.datasetLink}</a>
        <a href={hw.DATA_SOURCE.paperUrl} target="_blank" rel="noopener noreferrer" className="button alt small icon solid fa-external-link-alt">{D.paperLink}</a>
      </p>
    </>
  );
};

const Dataset = ({ choice, setChoice, points, q, names, label, facts, text, palette }) => {
  const D = text.dataset;
  const F = text.fmt;
  const usable = q.m.r !== null;
  const chart = useMemo(() => (usable ? view.scatterData(points, q, names, { decimal: F.decimal }) : null), [usable, points, q, names, F]);
  const legend = useMemo(() => view.legends.scatter(text), [text]);
  const tip = useMemo(() => (chart ? view.tips.scatter(chart.groups, q, names, text.tips) : null), [chart, q, names, text]);
  return (
    <>
      <p>{D.intro(facts.nsl)}</p>
      <DatasetControls choice={choice} setChoice={setChoice} text={text} />
      <DatasetStats points={points} q={q} label={label} text={text} />
      {chart ? (
        <div className="hw1-charts">
          <Figure title={D.chartTitle(names)} draw={hw.drawPlane} data={chart.data} palette={palette} tip={tip} wide legend={legend} note={chart.data.points[0].weights ? D.weightsNote : null} />
        </div>
      ) : (
        <p>{D.constant(q.m.constantX ? names.x : names.y)}</p>
      )}
      <DatasetSources choice={choice} text={text} />
    </>
  );
};

// --- Prova: la parabola da trascinare ---------------------------------------------------------------------

// I punti da trascinare (attachPointsEditor in homework9.js, che disegna la
// retta e la parabola): il canvas resta lo stesso, cambiano i punti, la
// tavolozza, i decimali e i nomi.
// the triangles of 1.9 are drawn with the line only
const TRIANGLE_FITS = ['line'];

const PointsEditor = ({ points, onChange, palette, decimal, labels, label, hidden, fits = null, decorate = null, className = '' }) => {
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
    const editor = hw.attachPointsEditor(canvas, { xs: points.xs, ys: points.ys, onChange: (p) => change.current(p), palette, decimal, labels, hidden, ...(fits ? { fits } : {}), decorate, requestDraw: () => chart && chart.redraw() });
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
  useEffect(() => {
    if (controls.current) controls.current.setDecorate(decorate);
  }, [decorate]);
  return (
    <div className="kit-stage kit-source">
      <div className="kit-plot">
        <canvas ref={ref} className={`hw1-canvas hw7-editor${className ? ` ${className}` : ''}`} tabIndex={0} role="application" aria-label={label} />
      </div>
      {tools}
    </div>
  );
};

const TryParabola = ({ yours, setYours, inUse, onUse, facts, text, palette }) => {
  const T = text.tryParabola;
  const F = text.fmt;
  const [draft, setDraft] = useState(() => ({ text: hw.formatPoints(yours.xs, yours.ys, F.decimal), header: false }));
  const read = useMemo(() => hw.parsePoints(draft.text, { header: draft.header }), [draft]);
  const q = useMemo(() => hw.quadraticModel(yours.xs, yours.ys), [yours]);
  const labels = useMemo(() => ({ point: T.point, xName: yours.names ? yours.names.x : 'X', yName: yours.names ? yours.names.y : 'Y' }), [T, yours.names]);
  const editorPoints = useMemo(() => (yours.xs.length <= hw.EDITOR_MAX ? yours : { xs: yours.xs.slice(0, hw.EDITOR_MAX), ys: yours.ys.slice(0, hw.EDITOR_MAX) }), [yours]);
  const legend = useMemo(() => view.legends.editor(text), [text]);
  const [off, toggle] = useHidden();
  const offKey = hiddenParts(legend, off).join(' ');
  const hidden = useMemo(() => (offKey ? offKey.split(' ') : []), [offKey]);
  // il testo segue i punti trascinati nel grafico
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
      <Title id="hw9-try-parabola" level={2}>{text.sections.tryParabola}</Title>
      <Paras list={T.intro(facts)} />
      <PointsEditor points={editorPoints} onChange={fromEditor} palette={palette} decimal={F.decimal} labels={labels} label={T.canvasLabel} hidden={hidden} />
      <ChartLegend items={legend} palette={palette} hidden={off} onToggle={toggle} />
      {yours.xs.length > hw.EDITOR_MAX && <p className="hw1-note">{errors.editor(yours.xs.length)}</p>}
      <Caption>{q.m.r === null ? errors.constant : T.summary(q)}</Caption>
      <div className="hw6-pairs">
        <label htmlFor="hw9-points-input">{T.textLabel}</label>
        <textarea id="hw9-points-input" rows={8} {...FIELD} value={draft.text} onChange={(e) => typed(e.target.value, draft.header)} aria-invalid={Boolean(error)} aria-describedby="hw9-points-help" />
        <label className="hw6-check">
          <input type="checkbox" checked={draft.header} onChange={(e) => typed(draft.text, e.target.checked)} />
          {T.headerLabel}
        </label>
        <p id="hw9-points-help" className={error ? 'hw2-check is-bad' : 'hw1-note'} aria-live="polite">{error}</p>
      </div>
      <p className="hw1-buttons">
        <button type="button" className="button alt" onClick={reset}>{T.reset}</button>
        <button type="button" className="button" onClick={onUse} disabled={inUse} aria-pressed={inUse}>{inUse ? T.inUse : T.use}</button>
      </p>
    </div>
  );
};

// --- 2.2 Il problema ----------------------------------------------------------------------------------------

const Problem = ({ q, names, text }) => {
  const P = text.problem;
  const F = text.fmt;
  const fits = q.identifiable ? [['line', q.line, ['a', 'b']], ['parabola', q.parabola, ['a', 'b', 'c']]] : [['line', q.line, ['a', 'b']]];
  const pOf = (test) => F.p(test.p, test.log10p);
  return (
    <>
      <Paras list={P.paras} />
      <Formulas>{P.formulas}</Formulas>
      <p>{P.derivatives}</p>
      <Formulas>{P.formulasNormal}</Formulas>
      <p>{P.hessian}</p>
      <p>{P.square}</p>
      <Formulas>{P.formulasSquare}</Formulas>
      <p>{P.squareAfter}</p>
      <p>{P.orthogonal}</p>
      <Formulas>{P.formulasOrthogonal}</Formulas>
      {q.line && (
        <>
          <TableTitle>{P.tableTitle(names)}</TableTitle>
          <div tabIndex={0} className="hw1-scroll">
            <table className="hw1-table hw1-compact hw9-wide">
              <thead><tr>{['model', 'term', 'estimate', 'se', 't', 'p'].map((c) => <th key={c} scope="col">{P.cols[c]}</th>)}</tr></thead>
              <tbody>
                {fits.flatMap(([model, fit, terms]) =>
                  terms.map((term, m) => (
                    <tr key={`${model}-${term}`}>
                      <th scope="row">{m === 0 ? P.models[model] : ''}</th>
                      <td>{P.terms[term]}</td>
                      <td>{F.sig(fit.coef[m], 6)}</td>
                      <td>{F.sig(fit.se[m], 4)}</td>
                      <td>{F.num(fit.t[m], 3)}</td>
                      <td>{fit.df > 0 ? pOf(hw.studentTwoSided(fit.t[m], fit.df)) : F.na}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Caption>{P.result(q)}</Caption>
    </>
  );
};

// --- 2.3 Le due parabole -------------------------------------------------------------------------------------

const TwoParabolas = ({ points, two, names, text, palette }) => {
  const W = text.two;
  const F = text.fmt;
  const chart = useMemo(() => view.twoParabolasData(points, two, names, F.decimal), [points, two, names, F]);
  const legend = useMemo(() => view.legends.two(text), [text]);
  const tip = useMemo(() => view.tips.scatter(chart.groups, two.yx, names, text.tips), [chart, two, names, text]);
  const equation = (fit, a, b) => (fit && fit.identifiable ? `${b} = ${F.sig(fit.coef.a, 4)} ${F.signed(fit.coef.b, 4)} ${a} ${F.signed(fit.coef.c, 4)} ${a}²` : F.na);
  return (
    <>
      <Paras list={W.paras} />
      <Formulas>{W.formulas}</Formulas>
      <p>{W.after}</p>
      <div className="hw1-charts">
        <Figure title={W.chartTitle(names)} draw={hw.drawPlane} data={chart.data} palette={palette} tip={tip} wide legend={legend} />
      </div>
      <TableTitle>{W.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead><tr>{['direction', 'line', 'parabola', 'coef'].map((c) => <th key={c} scope="col">{W.cols[c]}</th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">{W.rows.yx}</th><td>{F.num(two.yx.r2, 6)}</td><td>{F.num(two.yx.R2, 6)}</td><td>{equation(two.yx, 'x', 'y')}</td></tr>
            <tr><th scope="row">{W.rows.xy}</th><td>{F.num(two.xy.r2, 6)}</td><td>{F.num(two.xy.R2, 6)}</td><td>{equation(two.xy, 'y', 'x')}</td></tr>
          </tbody>
        </table>
      </div>
      <Caption>{W.result(two)}</Caption>
    </>
  );
};

// --- 2.4 R² per la parabola --------------------------------------------------------------------------------------

const Determination = ({ points, q, names, facts, text, palette }) => {
  const D = text.determination;
  const F = text.fmt;
  const N = text.names;
  const chart = useMemo(() => view.residualsData(points, q, { x: names.x, residual: N.residual }, F.decimal), [points, q, names, N, F]);
  const legend = useMemo(() => view.legends.residuals(text), [text]);
  const tip = useMemo(() => view.tips.residuals(chart, names, text.tips), [chart, names, text]);
  const line = q.line;
  const par = q.parabola;
  const cell = (fit, f) => (fit ? f(fit) : F.na);
  const rows = [
    ['sst', (f) => F.sig(f.sst, 6)],
    ['ssr', (f) => F.sig(f.ssr, 6)],
    ['sse', (f) => F.sig(f.sse, 6)],
    ['R2', (f) => F.num(f.ssr / f.sst, 6)],
    ['oneMinus', (f) => F.num(1 - f.sse / f.sst, 6)],
  ];
  return (
    <>
      <Paras list={D.paras} />
      <Formulas>{D.formulas}</Formulas>
      <TableTitle>{D.differencesTitle}</TableTitle>
      <List items={D.differences} />
      <div className="hw1-charts">
        <Figure title={D.chartTitle(names)} draw={hw.drawPlane} data={chart.data} palette={palette} tip={tip} wide legend={legend} note={D.chartNote} />
      </div>
      <TableTitle>{D.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead><tr>{['part', 'line', 'parabola'].map((c) => <th key={c} scope="col">{D.cols[c]}</th>)}</tr></thead>
          <tbody>
            {rows.map(([k, f]) => <tr key={k}><th scope="row">{D.rows[k]}</th><td>{cell(line, f)}</td><td>{cell(q.identifiable ? par : null, f)}</td></tr>)}
            <tr><th scope="row">{D.rows.corr}</th><td>{F.num(q.r2, 6)}</td><td>{q.identifiable ? F.num(q.fitCorr2, 6) : F.na}</td></tr>
            <tr><th scope="row">{D.rows.adj}</th><td>{F.num(q.adjLine, 6)}</td><td>{q.identifiable ? F.num(q.adjParabola, 6) : F.na}</td></tr>
          </tbody>
        </table>
      </div>
      <Caption>{D.result(q, facts)}</Caption>
    </>
  );
};

// --- 2.5 Quando R² = r² --------------------------------------------------------------------------------------------

const Equality = ({ chosen, rows, label, text }) => {
  const E = text.equality;
  const F = text.fmt;
  const N = text.names;
  const all = rows ? [...(chosen ? [{ key: 'chosen', ...chosen }] : []), ...rows] : null;
  const name = (r) => N.datasets[r.key];
  const exact = (r) => {
    if (r.singular) return E.singular;
    if (r.fitEqual === null || r.fitEqual === undefined) return F.na;
    return `${r.fitEqual ? text.ui.yes : text.ui.no} / ${r.decomposition ? text.ui.yes : text.ui.no}`;
  };
  return (
    <>
      <Theorem>{E.theorem}</Theorem>
      <Formulas>{E.formulas}</Formulas>
      <Paras list={E.proof} />
      <TableTitle>{E.casesTitle}</TableTitle>
      <List items={E.cases} />
      <TableTitle>{E.tableTitle}</TableTitle>
      {all ? (
        <>
          <div tabIndex={0} className="hw1-scroll">
            <table className="hw1-table hw1-compact hw9-wide">
              <thead><tr>{['dataset', 'n', 'r2', 'R2', 'gap', 'partial', 'p', 'exact'].map((c) => <th key={c} scope="col">{E.cols[c]}</th>)}</tr></thead>
              <tbody>
                {all.map((r) => (
                  <tr key={r.key} className={r.key === 'chosen' ? 'is-marked' : ''}>
                    <th scope="row">{name(r)}</th>
                    <td>{F.int(r.n)}</td>
                    <td>{F.num(r.r2, 6)}</td>
                    <td>{F.num(r.R2, 6)}</td>
                    <td>{F.sig(r.gap, 3)}</td>
                    <td>{r.identifiable ? F.num(r.partial, 4) : F.na}</td>
                    <td>{r.identifiable && Number.isFinite(r.pF) ? F.p(r.pF, r.log10pF) : F.na}</td>
                    <td>{exact(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hw1-note">{E.tableNote(label)}</p>
          <p>{E.result(all)}</p>
        </>
      ) : (
        <p className="hw1-note hw1-pending">{text.ui.computing}</p>
      )}
    </>
  );
};

// --- Prova: quando R² = r² ---------------------------------------------------------------------------------------------

const TryEquality = ({ text, palette }) => {
  const T = text.tryEquality;
  const F = text.fmt;
  const [choice, setChoice] = useState(view.EQUALITY_START);
  const set = (patch) => setChoice((c) => ({ ...c, ...patch }));
  const sample = useMemo(() => view.equalitySample(choice), [choice]);
  const q = useMemo(() => hw.quadraticModel(sample.xs, sample.ys), [sample]);
  const exact = useMemo(() => hw.exactQuadratic(sample.xs, sample.ys), [sample]);
  const names = useMemo(() => ({ x: 'x', y: 'y' }), []);
  const scatter = useMemo(() => view.scatterData(sample, q, names, { decimal: F.decimal }), [sample, q, names, F]);
  const { sigma, shift, n } = choice;
  const curve = useMemo(() => view.equalityCurve({ c: 0, sigma, shift, n, flat: false }), [sigma, shift, n]);
  const curveData = useMemo(() => view.equalityCurveData(curve, F.decimal), [curve, F]);
  const legends = useMemo(() => ({ scatter: view.legends.scatter(text), curve: view.legends.equalityCurve(text) }), [text]);
  const tips = useMemo(() => ({ scatter: view.tips.scatter(scatter.groups, q, names, text.tips), curve: view.tips.equality(curve, text.tips) }), [scatter, q, names, curve, text]);
  return (
    <div className="hw4-try">
      <Title id="hw9-try-equality" level={2}>{text.sections.tryEquality}</Title>
      <Paras list={T.intro} />
      <Slider id="hw9-eq-c" label={T.cLabel(hw.CURVATURES[choice.c])} valueText={F.num(hw.CURVATURES[choice.c], 1)} max={hw.CURVATURES.length - 1} value={choice.c} onChange={(c) => set({ c })} />
      <Slider id="hw9-eq-sigma" label={T.sigmaLabel(hw.NOISES[choice.sigma])} valueText={F.num(hw.NOISES[choice.sigma], 2)} max={hw.NOISES.length - 1} value={choice.sigma} onChange={(v) => set({ sigma: v })} />
      <Slider id="hw9-eq-shift" label={T.shiftLabel(hw.SHIFTS[choice.shift])} valueText={F.num(hw.SHIFTS[choice.shift], 2)} max={hw.SHIFTS.length - 1} value={choice.shift} onChange={(v) => set({ shift: v })} />
      <Slider id="hw9-eq-n" label={T.nLabel(hw.SIM_SIZES[choice.n])} valueText={F.int(hw.SIM_SIZES[choice.n])} max={hw.SIM_SIZES.length - 1} value={choice.n} onChange={(v) => set({ n: v })} />
      <p className="hw1-buttons">
        <button type="button" className="button" onClick={() => set({ flat: !choice.flat })} aria-pressed={choice.flat}>{choice.flat ? T.flatOn : T.flatOff}</button>
      </p>
      <div className="hw1-charts">
        <Figure title={T.scatterTitle(choice.flat)} draw={hw.drawPlane} data={scatter.data} palette={palette} tip={tips.scatter} legend={legends.scatter} />
        <Figure title={T.curveTitle} draw={hw.drawLineChart} data={curveData} palette={palette} tip={tips.curve} legend={legends.curve} />
      </div>
      <Caption>{T.readout(q, exact)}</Caption>
    </div>
  );
};

// --- 2.6 Il test F, R² corretto e i gradi piu' alti ----------------------------------------------------------------------

const Inference = ({ points, q, names, rows, text, palette }) => {
  const I = text.inference;
  const F = text.fmt;
  const top = rows && rows.length ? rows[rows.length - 1].degree : 1;
  const degrees = useMemo(() => (rows ? view.degreeData(rows, F.decimal) : null), [rows, F]);
  const fit = useMemo(() => (rows && rows.length ? view.degreeFitData(points, rows, top, names, F.decimal) : null), [rows, points, top, names, F]);
  const animation = useMemo(() => (rows && rows.length > 1 ? view.degreeAnimation(points, rows, names, F.decimal) : null), [rows, points, names, F]);
  const legends = useMemo(() => ({ degrees: view.legends.degrees(text), fit: view.legends.degreeFit(text) }), [text]);
  const tips = useMemo(() => (rows && fit ? { degrees: view.tips.degrees(rows, text.tips), fit: view.tips.fitPoint(fit.groups, names, text.tips) } : null), [rows, fit, names, text]);
  return (
    <>
      <Paras list={I.paras} />
      <Formulas>{I.formulas}</Formulas>
      {rows && fit ? (
        <>
          <div className="hw1-charts">
            <Figure title={I.degreesTitle(names)} draw={hw.drawLineChart} data={degrees} palette={palette} tip={tips.degrees} legend={legends.degrees} link={view.links.degrees} />
            <Figure title={I.fitTitle(top)} draw={hw.drawPlane} data={fit.data} palette={palette} tip={tips.fit} legend={legends.fit} note={animation ? I.fitNote : null} animation={animation} />
          </div>
          <TableTitle>{I.tableTitle}</TableTitle>
          <div tabIndex={0} className="hw1-scroll">
            <table id={view.LINKED_TABLES.degrees} className="hw1-table hw1-compact hw9-wide">
              <thead><tr>{['degree', 'r2', 'adj', 's', 'F', 'p', 'aic', 'bic'].map((c) => <th key={c} scope="col">{I.cols[c]}</th>)}</tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.degree} className={r.degree === 2 ? 'is-marked' : ''}>
                    <th scope="row">{r.degree}</th>
                    <td>{F.num(r.r2, 6)}</td>
                    <td>{Number.isFinite(r.adjR2) ? F.num(r.adjR2, 6) : F.na}</td>
                    <td>{F.sig(r.s, 5)}</td>
                    <td>{r.F === null ? F.na : F.sig(r.F, 5)}</td>
                    <td>{r.p === null ? F.na : F.p(r.p, r.log10p)}</td>
                    <td>{F.num(r.aic, 2)}</td>
                    <td>{F.num(r.bic, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Caption>{I.result(q, rows)}</Caption>
        </>
      ) : (
        <p className="hw1-note hw1-pending">{text.ui.computing}</p>
      )}
    </>
  );
};

// --- 2.7 Il condizionamento e l'aritmetica esatta ---------------------------------------------------------------------------

const Numerics = ({ q, exact, facts, text }) => {
  const M = text.numerics;
  const F = text.fmt;
  const rows = useMemo(() => view.numericRows(), []);
  const maxUlps = useMemo(() => Math.max(...rows.map((r) => hw.ulpDistance(r.centred, r.exact))), [rows]);
  // the correct digits of a result: -log10 of its relative error from the exact value, 16 for the nearest double
  const digits = (v, exactValue) => {
    if (!Number.isFinite(v)) return M.singularValue;
    if (v === exactValue) return F.num(16, 1);
    return F.num(Math.min(16, Math.max(0, -Math.log10(Math.abs(v - exactValue) / Math.abs(exactValue)))), 1);
  };
  const kappa = (v) => (v === null || !Number.isFinite(v) ? M.singularValue : F.sig(v, 3));
  const ulps = exact && exact.ok && q.R2 !== null ? hw.ulpDistance(q.R2, exact.R2double) : null;
  return (
    <>
      <Paras list={M.paras} />
      <Formulas>{M.formulas}</Formulas>
      <TableTitle>{M.tableTitle}</TableTitle>
      <div tabIndex={0} className="hw1-scroll">
        <table className="hw1-table hw1-compact">
          <thead><tr>{['offset', 'kappaRaw', 'normal', 'rawQr', 'centred'].map((c) => <th key={c} scope="col">{M.cols[c]}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.offset}>
                <th scope="row">{r.offset === 0 ? '0' : F.power(r.offset)}</th>
                <td>{kappa(r.kappa.raw)}</td>
                <td>{digits(r.normal, r.exact)}</td>
                <td>{digits(r.rawQr, r.exact)}</td>
                <td>{digits(r.centred, r.exact)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hw1-note">{M.tableNote(rows[0].exactText.slice(0, 22), rows[0].kappa.scaled)}</p>
      <p>{M.after(rows, facts.anscombe[1].r2, maxUlps)}</p>
      <TableTitle>{M.exactTitle}</TableTitle>
      {exact ? <Check ok={exact.ok ? exact.fitEqual && exact.decompositionEqual : exact.reason === 'singular'}>{M.exact(exact, q, ulps)}</Check> : <p className="hw1-note hw1-pending">{text.ui.computing}</p>}
      <p className="hw1-note">{M.note}</p>
    </>
  );
};

// --- 3. Le verifiche, 4. il riepilogo, 5. la storia, 6. le conclusioni -----------------------------------------------

const Verify = ({ checks, text }) => {
  const V = text.checks;
  if (!checks) return <p className="hw1-note hw1-pending">{text.ui.computing}</p>;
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
                    <td data-label={V.cols.expected}><code>{String(r.expected)}</code></td>
                    <td data-label={V.cols.actual}><code>{String(r.actual)}</code></td>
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
function testCells(r, text, label, labNames) {
  const T = text.tests;
  const F = text.fmt;
  const rows = T.rows;
  let head;
  if (r.key === 'order') head = rows.order(r.k);
  else if (r.key === 'bonferroni') head = rows.bonferroni(r.tests);
  else if (r.key === 'chosenF') head = rows.chosenF(label);
  else if (r.key === 'rLaw') head = rows.rLaw(r.n);
  else if (r.key.startsWith('lab:')) head = rows.lab(labNames[r.lab]);
  else if (r.key.startsWith('F:')) head = rows.F(text.names.datasets[r.dataset]);
  else head = rows[r.key];
  const statistic = r.statistic === 'pmin' ? `${T.statistic.pmin} = ${F.p(r.value)}` : `${T.statistic[r.statistic]} = ${F.sig(r.value, 4)}`;
  return { ...head, statistic, p: F.p(r.p, r.log10p), verdict: r.reject ? T.verdicts.reject : T.verdicts.accept, expected: T.expected[r.expected], rejected: r.reject };
}

const TestsSummary = ({ rows, label, labNames, waiting, text }) => {
  const T = text.tests;
  return (
    <section className={`${SECTION} hw2-far`}>
      <Title id="hw9-tests" level={0}>{text.sections.tests}</Title>
      <p>{T.intro}</p>
      {rows ? (
        <table className="hw1-table hw1-discussion-table hw2-summary hw3-summary">
          <thead>
            <tr><th>{T.cols.subject}</th><th>{T.cols.hypothesis}</th><th>{T.cols.statistic}</th><th>{T.cols.p}</th><th>{T.cols.verdict}</th><th>{T.cols.expected}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const c = testCells(r, text, label, labNames);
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
        <p className="hw1-note hw1-pending">{text.ui.computing}</p>
      )}
      {rows && waiting && <p className="hw1-note hw1-pending">{T.pending}</p>}
    </section>
  );
};

const History = React.memo(function History({ text }) {
  const H = text.history;
  return (
    <section className={`${SECTION} hw2-far`}>
      <Title id="hw9-history" level={0}>{text.sections.history}</Title>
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
    <Title id="hw9-conclusion" level={0}>{text.sections.conclusion}</Title>
    {facts ? <Paras list={text.conclusion.paras(facts)} /> : <p className="hw1-note hw1-pending">{text.ui.computing}</p>}
  </section>
);

// --- La pagina ------------------------------------------------------------------------------------------------------------

const startYours = () => ({ xs: Float64Array.from(hw.START_POINTS.xs), ys: Float64Array.from(hw.START_POINTS.ys), names: null });

const Homework9 = () => {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const text = HW9_TEXTS[language] || HW9_TEXTS.en;
  const palette = PALETTES[theme === 'dark' ? 'dark' : 'light'];
  const S = text.sections;
  const N = text.names;
  const facts = useMemo(() => view.pageFacts(), []);

  // --- il processo delle sezioni da 1.2 a 1.5 ---
  const [procChoice, setProcChoice] = useState(view.PROCESS_START);
  const process = useMemo(() => view.processOf(procChoice), [procChoice]);
  const { lambda, T, R } = process;
  const path = useMemo(() => view.pathFacts({ lambda, T, draw: procChoice.draw, method: procChoice.method }), [lambda, T, procChoice.draw, procChoice.method]);
  const repsRun = useSteps(() => hw.replicationSteps({ lambda, T, R }), `${lambda}|${T}|${R}`);
  const reps = useMemo(() => (repsRun.value ? view.repsFacts(repsRun.value, lambda, T) : null), [repsRun.value, lambda, T]);
  const methods = useSteps(() => view.methodRowSteps({ lambda, T, R }), `${lambda}|${T}|${R}`);
  const [k, setK] = useState(hw.ORDER_DEFAULT);

  // --- i flussi della 1.6 ---
  const [superChoice, setSuperChoice] = useState(view.SUPER_START);
  const sc = useMemo(() => view.superOf(superChoice), [superChoice]);
  const merged = useMemo(() => hw.superposition({ benign: sc.benign, attack: sc.attack, T: sc.T, draw: sc.draw }), [sc]);
  const thin = useMemo(() => hw.thinning({ lambda: sc.benign, p: sc.p, T: sc.T, draw: sc.draw }), [sc]);
  const repeats = useDeferred(() => hw.streamRepeats({ benign: sc.benign, attack: sc.attack, p: sc.p, T: sc.T, R: sc.R }), [sc.benign, sc.attack, sc.p]);

  // --- il laboratorio della 1.7 ---
  const labRows = useMemo(() => view.labRows(), []);
  const labFacts = useMemo(() => view.labFacts(labRows), [labRows]);
  const lilliefors = useSteps(() => view.labLillieforsSteps(), 'lab');
  const labNames = useMemo(() => Object.fromEntries(labRows.map((r) => [r.key, streamName(r, N)])), [labRows, N]);

  // --- la parte 1.B: la legge di r per la n scelta, i numeri che i testi citano ---
  const [rSize, setRSize] = useState(view.R_LAW_START);
  const rLaw = useMemo(() => view.rLawFacts(hw.R_SIZES[rSize]), [rSize]);
  const ineq = useDeferred(() => view.inequalityFacts(), []);

  // --- il dataset (X, Y) della sezione 2 e i suoi numeri ---
  const [choice, setChoice] = useState(view.DATA_DEFAULT);
  const [yours, setYours] = useState(startYours);
  const key = useMemo(() => view.datasetKey(choice, yours), [choice, yours]);
  const points = useMemo(() => hw.datasetPoints(view.datasetChoice(choice, yours)), [choice, yours]);
  const q = useMemo(() => hw.quadraticModel(points.xs, points.ys), [points]);
  const names = useMemo(() => view.datasetNames(choice, text, yours.names), [choice, text, yours.names]);
  const label = view.datasetLabel(choice, text);
  const usable = q.m.r !== null;
  const two = useMemo(() => (usable ? hw.twoParabolas(points.xs, points.ys) : null), [points, usable]);
  const degrees = useDeferred(() => (usable ? hw.degreeTable(points.xs, points.ys) : null), [points, usable]);
  const exact = useDeferred(() => (usable ? hw.exactQuadratic(points.xs, points.ys) : null), [points, usable]);
  const chosenRow = useMemo(() => (usable ? view.equalityRow(points) : null), [points, usable]);
  const equality = useDeferred(() => view.equalityRows(), []);
  const checks = useDeferred(() => hw.verifyAll(), []);

  // --- il riepilogo dei test e le conclusioni ---
  const lill = lilliefors.value;
  const testRows = useMemo(
    () =>
      reps && repeats && equality
        ? view.testRows({ path: path.analysis ? { ...path.analysis, uniform: path.uniform } : null, reps, k, superposition: merged, repeats, thin, lab: labRows, lilliefors: lill, rLaw, model: usable ? q : null, label, equality })
        : null,
    [reps, repeats, equality, path, k, merged, thin, labRows, lill, rLaw, usable, q, label],
  );
  const conclusion = useMemo(() => {
    if (!reps || !methods.value || !repeats || !checks || !path.analysis) return null;
    const smallest = Math.min(...reps.orders.map((o) => o.ks.p));
    return {
      methods: methods.value,
      path: path.analysis,
      lambda,
      R,
      bonferroni: Math.min(1, smallest * reps.orders.length),
      dispersion: reps.dispersion.ratio,
      every: thin.every,
      cvRegular: thin.cvRegular,
      corrRegular: repeats.regular.m.r,
      lab: labFacts,
      label,
      r2: q.r2,
      R2: q.R2,
      pF: usable && q.identifiable && q.df > 0 ? q.pF : null,
      log10pF: q.log10pF,
      checks: checks.length,
      // the conclusion quotes the law of r at n = 4, where it is uniform
      rLaw: view.rLawFacts(4),
      inequality: ineq,
    };
  }, [reps, methods.value, repeats, checks, path, lambda, R, thin, labFacts, label, q, usable, ineq]);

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
            <a href={`${DOWNLOADS}homework9.zip`} download="homework9.zip" className="button icon solid fa-download">{text.download.zip}</a>
            <a href={`${DOWNLOADS}homework9/index.html?lang=${language === 'en' ? 'en' : 'it'}`} target="_blank" rel="noopener noreferrer" className="button alt icon solid fa-external-link-alt">{text.download.online}</a>
          </article>
        </li>
      </ul>
    </section>
  );

  return (
    <HomeworkShell slug="homework-9" sidebar={sidebar} toc={toc}>
      <Assignment text={text} />

      {/* 1. Il processo di Poisson */}
      <section className={SECTION}>
        <Title id="hw9-poisson" level={0}>{S.poisson}</Title>
        <p>{text.poisson.intro}</p>

        <Title id="hw9-definition" level={1}>{S.definition}</Title>
        <Definition text={text} />

        <Title id="hw9-simulation" level={1}>{S.simulation}</Title>
        <Simulation choice={procChoice} setChoice={setProcChoice} process={process} path={path} methods={methods} text={text} palette={palette} />
        <TryLive text={text} palette={palette} />

        <Title id="hw9-interarrival" level={1}>{S.interarrival}</Title>
        <Interarrival path={path} lambda={lambda} text={text} palette={palette} />

        <Title id="hw9-arrival" level={1}>{S.arrival}</Title>
        <Arrival process={process} reps={reps} run={repsRun} k={k} setK={setK} text={text} palette={palette} />

        <Title id="hw9-counts" level={1}>{S.counts}</Title>
        <Counts process={process} path={path} reps={reps} text={text} palette={palette} />
        <TryBuild process={process} text={text} palette={palette} />

        <Title id="hw9-superposition" level={1}>{S.superposition}</Title>
        <Superposition choice={superChoice} setChoice={setSuperChoice} merged={merged} thin={thin} repeats={repeats} text={text} palette={palette} />

        <Title id="hw9-lab" level={1}>{S.lab}</Title>
        <Lab rows={labRows} facts={labFacts} lilliefors={lilliefors} text={text} palette={palette} />

        <Title id="hw9-cauchy" level={1}>{S.cauchy}</Title>
        <Cauchy facts={ineq} text={text} />
        <TryVectors text={text} palette={palette} />

        <Title id="hw9-normalization" level={1}>{S.normalization}</Title>
        <Normalization facts={ineq} rSize={rSize} setRSize={setRSize} text={text} palette={palette} />
        <TryTriangles text={text} palette={palette} />

        <Title id="hw9-holder" level={1}>{S.holder}</Title>
        <Holder text={text} palette={palette} />
        <TryYoung text={text} palette={palette} />
        <Security facts={ineq} text={text} />
        <TryAttack text={text} palette={palette} />
      </section>

      {/* 2. La parabola */}
      <section className={SECTION}>
        <Title id="hw9-parabola" level={0}>{S.parabola}</Title>
        <p>{text.parabola.intro}</p>

        <Title id="hw9-dataset" level={1}>{S.dataset}</Title>
        <Dataset choice={choice} setChoice={setChoice} points={points} q={q} names={names} label={label} facts={facts} text={text} palette={palette} />
        <TryParabola yours={yours} setYours={setYours} inUse={choice.source === 'yours'} onUse={() => setChoice((c) => ({ ...c, source: 'yours' }))} facts={facts} text={text} palette={palette} />

        <Title id="hw9-problem" level={1}>{S.problem}</Title>
        {usable && <Problem q={q} names={names} text={text} />}

        <Title id="hw9-two" level={1}>{S.two}</Title>
        {usable && two && <TwoParabolas key={`two|${key}`} points={points} two={two} names={names} text={text} palette={palette} />}

        <Title id="hw9-determination" level={1}>{S.determination}</Title>
        {usable && <Determination key={`det|${key}`} points={points} q={q} names={names} facts={facts} text={text} palette={palette} />}

        <Title id="hw9-equality" level={1}>{S.equality}</Title>
        <Equality chosen={chosenRow} rows={equality} label={label} text={text} />
        <TryEquality text={text} palette={palette} />

        <Title id="hw9-inference" level={1}>{S.inference}</Title>
        {usable && <Inference key={`inf|${key}`} points={points} q={q} names={names} rows={degrees} text={text} palette={palette} />}

        <Title id="hw9-numerics" level={1}>{S.numerics}</Title>
        <Numerics q={q} exact={exact} facts={facts} text={text} />
      </section>

      <section className={`${SECTION} hw2-far`}>
        <Title id="hw9-checks" level={0}>{S.checks}</Title>
        <p>{text.checks.intro}</p>
        <Verify checks={checks} text={text} />
      </section>

      <TestsSummary rows={testRows} label={label} labNames={labNames} waiting={!lill} text={text} />

      <History text={text} />

      <Conclusion facts={conclusion} text={text} />
    </HomeworkShell>
  );
};

export default Homework9;
