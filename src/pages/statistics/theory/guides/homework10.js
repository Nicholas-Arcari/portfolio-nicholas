// src/pages/statistics/theory/guides/homework10.js
// Le guide della teoria dell'Homework #10, per chi non conosce la statistica:
// di ogni sezione, riquadro di formule e tabella la domanda a cui risponde, e
// pochi passi con parole di tutti i giorni (chartkit/kitSteps.js, explain).
// La chiave e' il posto del testo: 'sezione', 'sezione/formula-1',
// 'sezione/table-1', contati dentro la sezione (TheoryPage.jsx). I pezzi di
// una formula si trovano dal loro testo, uguale nelle due lingue o scritto in
// tutte e due; quelli di una tabella dalle righe, dalle colonne e dalle
// caselle; quelli di una sezione dai blocchi. I piccoli grafici disegnano
// quello che dice la formula, con le parti chiamate come i suoi pezzi, cosi'
// che si accendono insieme; i loro comandi esistono solo nella guida. I
// numeri vengono dalla libreria dell'homework, con i valori iniziali della
// pagina: nessuno e' scritto a mano.
import * as hw from '../../hw10/homework10.js';
import { explain, light, move, pick, so, spot, tell } from '../../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// Che cosa serve a tutte le guide
// ---------------------------------------------------------------------------

/** The words of a pair, [italiano, inglese], in the language of c. */
const inLang = (c, pair) => pair[c.lang === 'it' ? 0 : 1];

/** A slider of a guide: label(value, F) gives its words, [italiano, inglese]. */
const slider = (key, values, label) => (c) => ({ key, kind: 'slider', values, label: (v) => inLang(c, label(v, c.F)) });

/** The blocks of a section as pieces of a guide: b0, b1, ... */
const blocks = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`b${i}`, { block: i }]));

/** A tick of an axis of powers of ten: the number itself while it is short, 10^k after. */
const power = (F) => (v) => (v >= -2 ? F.plain(Number((10 ** v).toPrecision(1))) : `10^${v}`);

/** Points of a curve from x0 to x1. */
const along = (f, x0, x1, steps = 120) => Array.from({ length: steps + 1 }, (_, i) => {
  const x = x0 + ((x1 - x0) * i) / steps;
  return [x, f(x)];
});

/** What a function without arguments gives, computed the first time it is asked for. */
const once = (f) => {
  let value = null;
  return () => {
    if (value === null) value = f();
    return value;
  };
};

/** A band between two curves, as the outline of an area. */
const band = (lower, upper) => [...upper, ...[...lower].reverse()];

const HORIZON = hw.HORIZON;
const GBM0 = hw.GBM_DEFAULT;
const OU0 = hw.OU_DEFAULT;
/** The expected count of all the rare types together, Λ, in the page of the homework. */
const LAMBDA = hw.LIMIT_DEFAULT.lambda.reduce((a, b) => a + b, 0);
/** A normal law: how many standard deviations hold 95 values out of 100. */
const Z95 = hw.normalQuantile(0.975);

// ---------------------------------------------------------------------------
// 1.1 Dalla simulazione precedente al moto browniano
// ---------------------------------------------------------------------------

const brownianSection = explain(
  ['Da dove viene il moto browniano?', 'Where does Brownian motion come from?'],
  { pieces: blocks(6) },
  light('b0', [
    'Si parte da cose già viste: il conteggio di Poisson dell\'Homework #9 e la passeggiata dell\'Homework #3 sono lo stesso ciclo. Per un processo nuovo si cambia solo il passo.',
    'It starts from things already seen: the Poisson count of Homework #9 and the walk of Homework #3 are the same loop. For a new process only the step changes.',
  ]),
  light('b2', [
    'Perché il passo è lungo √Δt: così il caso accumulato fino al tempo t non dipende da quanto è fine la griglia. Con passi lunghi Δt sparirebbe.',
    'Why the step is √Δt long: so the chance piled up by time t does not depend on how fine the grid is. With steps Δt long it would vanish.',
  ]),
  light('b3', [
    'La definizione: parte da zero, i pezzi di strada sono indipendenti e seguono la curva a campana, la linea è continua. La passeggiata, rimpicciolita, diventa proprio questo.',
    'The definition: it starts at zero, the pieces of road are independent and follow the bell curve, the line is continuous. The walk, shrunk, becomes exactly this.',
  ]),
  spot('b4', ['Toccate il paragrafo che spiega perché queste linee non hanno pendenza in nessun punto.', 'Tap the paragraph that explains why these lines have no slope at any point.'], {
    after: [
      'Questo: i passi divisi per Δt crescono come 1/√Δt, senza limite. È la regola (dW)² = dt vista da un altro lato.',
      'This one: the steps divided by Δt grow like 1/√Δt, without limit. It is the rule (dW)² = dt seen from another side.',
    ],
  }),
  so([
    'Da tanti passi piccoli e indipendenti, lunghi √Δt: al limite fanno una linea continua, che però non ha pendenza in nessun punto.',
    'From many small independent steps, √Δt long: in the limit they make a continuous line, which however has no slope at any point.',
  ]),
);

const bridgeFigure = (c) => {
  const { walk, poisson, brownian } = c.data.bridge;
  const top = Math.max(1, ...[walk, poisson, brownian].flatMap((path) => path.map(([, v]) => Math.abs(v))));
  const edge = Math.ceil(top * 2.2) / 2;
  const name = (pair) => (x, v) => `${inLang(c, pair)}: ${c.F.num(v, 2)}, t = ${c.F.num(x, 2)}`;
  return {
    x0: 0,
    x1: 1,
    y0: -edge,
    y1: edge,
    xTicks: [0, 0.25, 0.5, 0.75, 1],
    yTicks: hw.niceTicks(-edge, edge, 5),
    xName: inLang(c, ['tempo', 'time']),
    curves: [
      { points: poisson, color: 3, width: 1.3, part: 'poisson', say: name(['Poisson', 'Poisson']) },
      { points: walk, color: 0, width: 1.3, part: 'walk', say: name(['passeggiata', 'walk']) },
      { points: brownian, color: 2, width: 1.2, part: 'brownian', say: name(['moto browniano', 'Brownian motion']) },
    ],
  };
};

const loopFormula = explain(
  ['Come nasce un processo nuovo da una riga sola?', 'How does a new process come out of a single line?'],
  {
    pieces: { loop: { line: 0 }, poisson: { line: 1 }, walk: { line: 2 }, brownian: { line: 3 }, gbm: { line: 4 }, ou: { line: 5 } },
    params: { n: hw.JUMP_RATE_DEFAULT },
    controls: (c) => [slider('n', hw.JUMP_RATES, (n, F) => [`Salti per unità di tempo: ${F.int(n)}`, `Jumps per unit of time: ${F.int(n)}`])(c)],
    data: (p) => ({ bridge: hw.bridgePaths({ n: p.n }) }),
    figure: bridgeFigure,
    label: ['Tre processi da zero al tempo 1: la passeggiata, Poisson senza gli arrivi attesi e il moto browniano', 'Three processes from zero to time 1: the walk, Poisson without the expected arrivals, and Brownian motion'],
  },
  light('loop', [
    'Questa riga è il cuore di ogni simulazione: il valore dopo è quello di prima più un passo, Δx. Le righe sotto cambiano solo come si sceglie il passo.',
    'This line is the heart of every simulation: the next value is the previous one plus a step, Δx. The lines below only change how the step is chosen.',
  ]),
  light('walk', (c) => [
    `La passeggiata: testa o croce, un passo in su o in giù lungo √Δt. Nel grafico i passi sono ${c.F.int(c.params.n)} per unità di tempo.`,
    `The walk: heads or tails, one step up or down, √Δt long. In the chart there are ${c.F.int(c.params.n)} steps per unit of time.`,
  ]),
  light('poisson', [
    'Poisson: si sale di 1 ogni volta che arriva qualcosa. Nel grafico gli arrivi attesi sono tolti, e i salti rimpiccioliti come quelli della passeggiata.',
    'Poisson: it goes up by 1 every time something arrives. In the chart the expected arrivals are taken away, and the jumps shrunk like those of the walk.',
  ]),
  light('brownian', [
    'Il moto browniano: il passo è un numero a caso dalla curva a campana, ε, rimpicciolito da √Δt. È la linea più frastagliata.',
    'Brownian motion: the step is a random number from the bell curve, ε, shrunk by √Δt. It is the most jagged line.',
  ]),
  pick(
    ['E se il passo fosse lungo Δt invece di √Δt?', 'What if the step were Δt long instead of √Δt?'],
    [
      [['Il caso sparirebbe', 'Chance would vanish'], true, [
        'In un tempo t ci sono t/Δt passi: lunghi Δt, le loro varianze sommano a t Δt, che va a zero quando la griglia si fa fine.',
        'In a time t there are t/Δt steps: Δt long, their variances add up to t Δt, which goes to zero as the grid gets finer.',
      ]],
      [['La linea esploderebbe', 'The line would blow up'], false, [
        'Al contrario: Δt è molto più piccolo di √Δt, quindi il passo toglie caso invece di aggiungerne. Esploderebbe con passi più lunghi di √Δt.',
        'The other way round: Δt is much smaller than √Δt, so the step takes chance away instead of adding it. It would blow up with steps longer than √Δt.',
      ]],
      [['Non cambierebbe niente', 'Nothing would change'], false, [
        'Cambierebbe tutto: le varianze dei passi sommerebbero a t Δt invece che a t, e al limite resterebbe una linea piatta.',
        'Everything would change: the variances of the steps would add up to t Δt instead of t, and in the limit a flat line would be left.',
      ]],
    ],
  ),
  move('n', (p) => p.n >= 1000, (c) => [`Portate i salti ad almeno ${c.F.int(1000)} per unità di tempo e guardate le tre linee.`, `Take the jumps to at least ${c.F.int(1000)} per unit of time and look at the three lines.`], {
    after: [
      'La passeggiata e Poisson non si distinguono più dal moto browniano: tanti salti piccoli fanno la stessa linea (teorema di Donsker).',
      'The walk and Poisson can no longer be told from Brownian motion: many small jumps make the same line (Donsker\'s theorem).',
    ],
  }),
  spot('gbm', ['Toccate la riga del passo che cresce con il valore stesso, come una percentuale.', 'Tap the line of the step that grows with the value itself, like a percentage.'], {
    after: [
      'È il GBM: tutti e due i pezzi del passo sono moltiplicati per x. Il passo di OU, sotto, spinge invece verso il livello m.',
      'It is GBM: both pieces of the step are multiplied by x. The step of OU, below, pushes towards the level m instead.',
    ],
  }),
  so([
    'Cambiando solo il passo Δx: lo stesso ciclo fa Poisson, la passeggiata, il moto browniano, il GBM e OU.',
    'By changing only the step Δx: the same loop makes Poisson, the walk, Brownian motion, GBM and OU.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 Il moto browniano geometrico
// ---------------------------------------------------------------------------

/** The facts of the geometric Brownian motion of the page at the end of its time, with another volatility if asked. */
const gbmFacts = (sigma = GBM0.sigma) => {
  const p = { ...GBM0, sigma };
  return { sigma, average: hw.GBM.mean(HORIZON, p), middle: hw.GBM.median(HORIZON, p), below: hw.belowStart('gbm', HORIZON, p), growth: hw.growthRate(p) };
};

/** The typical path of the page, in words: it grows or shrinks by so much a year. */
const typical = (c, growth) => (growth < 0
  ? [`cala del ${c.F.hundred(-growth)}% all'anno`, `shrinks by ${c.F.hundred(-growth)}% a year`]
  : [`cresce del ${c.F.hundred(growth)}% all'anno`, `grows by ${c.F.hundred(growth)}% a year`]);

const gbmSection = explain(
  ['Come si muove un prezzo che cambia a percentuali?', 'How does a price that moves by percentages behave?'],
  { pieces: blocks(7), data: once(() => gbmFacts()) },
  light('b0', [
    'L\'equazione dice che ogni variazione è una percentuale del valore: è il modello di una quantità che cresce o cala a percentuali, come un prezzo.',
    'The equation says that every change is a percentage of the value: it is the model of a quantity that grows or shrinks by percentages, like a price.',
  ]),
  light('b3', [
    'Il logaritmo del prezzo segue la curva a campana; il prezzo no: è sempre positivo, e ha una coda lunga verso l\'alto (si dice lognormale).',
    'The logarithm of the price follows the bell curve; the price does not: it is always positive, with a long tail upwards (it is called lognormal).',
  ]),
  light('b5', (c) => [
    `Media e strada tipica possono andare in direzioni opposte: al tempo ${c.F.int(HORIZON)} la media vale ${c.F.num(c.data.average, 2)}, la mediana ${c.F.num(c.data.middle, 2)}. Si parte da ${c.F.int(GBM0.start)}.`,
    `The mean and the typical path can go opposite ways: at time ${c.F.int(HORIZON)} the mean is ${c.F.num(c.data.average, 2)}, the median ${c.F.num(c.data.middle, 2)}. It starts from ${c.F.int(GBM0.start)}.`,
  ]),
  pick(
    (c) => [`${c.F.hundred(c.data.below)} futuri su 100 finiscono sotto la partenza, eppure la media sale. Perché?`, `${c.F.hundred(c.data.below)} futures out of 100 end below the start, yet the mean goes up. Why?`],
    [
      [['Pochi futuri altissimi tirano su la media', 'A few very high futures pull the mean up'], true, [
        'Un prezzo non scende sotto zero, ma può salire senza limite: pochi futuri fortunati bastano a spostare la media.',
        'A price cannot fall below zero, but it can rise without limit: a few lucky futures are enough to move the mean.',
      ]],
      [['La media è calcolata male', 'The mean is computed wrongly'], false, [
        'La formula della media è esatta, e le simulazioni la confermano. È la strada tipica a crescere più piano.',
        'The formula of the mean is exact, and the simulations confirm it. It is the typical path that grows more slowly.',
      ]],
      [['Quasi tutti i prezzi salgono un poco', 'Almost every price goes up a little'], false, [
        'Più della metà dei futuri finisce più in basso della partenza.',
        'More than half of the futures end lower than the start.',
      ]],
    ],
  ),
  spot('b6', ['Toccate il paragrafo che dice come simulare il GBM senza errore, con passi lunghi quanto si vuole.', 'Tap the paragraph that says how to simulate GBM with no error, with steps as long as you like.'], {
    after: [
      'Questo: il passo esatto moltiplica il prezzo per un esponenziale con il caso dentro. Il test di Kolmogorov-Smirnov non trova differenze con la legge vera.',
      'This one: the exact step multiplies the price by an exponential with chance inside. The Kolmogorov-Smirnov test finds no difference from the true law.',
    ],
  }),
  so((c) => {
    const [it, en] = typical(c, c.data.growth);
    return [
      `In media cresce del ${c.F.hundred(GBM0.mu)}% all'anno, ma la strada tipica va a μ - σ²/2: qui ${it}. Oscillare costa.`,
      `On average it grows by ${c.F.hundred(GBM0.mu)}% a year, but the typical path goes at μ - σ²/2: here it ${en}. Swinging costs.`,
    ];
  }),
);

const SWINGS = Object.freeze([0.05, 0.1, 0.2, 0.3, 0.5]);
const SWING_STEPS = 40;

/** A price that goes up by the share u and then down by u, again and again: the path, the trend of its losses and where it ends. */
const swingFacts = (u) => {
  const path = [[0, GBM0.start]];
  for (let k = 1; k <= SWING_STEPS; k++) path.push([k, path[k - 1][1] * (k % 2 ? 1 + u : 1 - u)]);
  const pair = (1 + u) * (1 - u);
  const trend = Array.from({ length: SWING_STEPS + 1 }, (_, k) => [k, GBM0.start * pair ** (k / 2)]);
  return { swing: u, pair, path, trend, end: path[SWING_STEPS][1] };
};

const swingFigure = (c) => {
  const values = c.data.path.map(([, v]) => v);
  const pad = (Math.max(...values) - Math.min(...values)) * 0.08;
  const [y0, y1] = [Math.max(0, Math.floor((Math.min(...values) - pad) / 5) * 5), Math.ceil((Math.max(...values) + pad) / 5) * 5];
  const price = (x, v) => [`passo ${c.F.int(x)}: ${c.F.num(v, 1)}`, `step ${c.F.int(x)}: ${c.F.num(v, 1)}`];
  return {
    x0: 0,
    x1: SWING_STEPS,
    y0,
    y1,
    xTicks: [0, 10, 20, 30, 40],
    yTicks: hw.niceTicks(y0, y1, 5),
    xName: inLang(c, ['passi', 'steps']),
    yName: inLang(c, ['prezzo', 'price']),
    lines: [{ a: GBM0.start, b: 0, color: 6, width: 1, dashed: true, part: 'start' }],
    curves: [
      { points: c.data.path, color: 0, width: 1.4, part: 'path', say: (x, v) => inLang(c, price(x, v)) },
      { points: c.data.trend, color: 1, width: 2, dashed: true, part: 'correction', say: (x, v) => inLang(c, [`tendenza: ${c.F.num(v, 1)}`, `trend: ${c.F.num(v, 1)}`]) },
    ],
  };
};

const logFormula = explain(
  [`Su del ${SWINGS[1] * 100}% e giù del ${SWINGS[1] * 100}%: si torna alla partenza?`, `Up ${SWINGS[1] * 100}% and down ${SWINGS[1] * 100}%: are you back at the start?`],
  {
    pieces: {
      logstep: { line: 0, text: 'ln(1 + u_i)' },
      expand: { line: 0, text: 'u_i - u_i²/2' },
      u: { line: 0, text: 'u_i = μ Δt + σ √Δt ε_i' },
      sums: { line: 1, text: 'Σ u_i  →  μ t + σ W_t' },
      squares: { line: 1, text: 'Σ u_i²  →  σ² t' },
      solution: { line: 2 },
      correction: { line: 2, text: 'σ²/2' },
    },
    params: { swing: SWINGS[1] },
    controls: (c) => [slider('swing', SWINGS, (u, F) => [`Su e giù del ${F.hundred(u)}% a ogni passo`, `Up and down by ${F.hundred(u)}% at every step`])(c)],
    data: (p) => swingFacts(p.swing),
    figure: swingFigure,
    label: ['Un prezzo che sale e scende della stessa percentuale, e la tendenza delle sue perdite', 'A price going up and down by the same percentage, and the trend of its losses'],
  },
  tell((c) => [
    `Il grafico fa salire un prezzo del ${c.F.hundred(c.data.swing)}% e poi scendere del ${c.F.hundred(c.data.swing)}%, avanti e indietro. In media ogni passo è zero.`,
    `The chart takes a price up by ${c.F.hundred(c.data.swing)}% and then down by ${c.F.hundred(c.data.swing)}%, back and forth. On average every step is zero.`,
  ]),
  light('path', (c) => [
    `Ma ogni coppia di passi moltiplica il prezzo per ${c.F.plain(1 + c.data.swing)} × ${c.F.plain(1 - c.data.swing)} = ${c.F.plain(c.data.pair)}, un po' meno di 1. Dopo ${c.F.int(SWING_STEPS)} passi resta ${c.F.num(c.data.end, 1)}.`,
    `But every pair of steps multiplies the price by ${c.F.plain(1 + c.data.swing)} × ${c.F.plain(1 - c.data.swing)} = ${c.F.plain(c.data.pair)}, a little less than 1. After ${c.F.int(SWING_STEPS)} steps ${c.F.num(c.data.end, 1)} is left.`,
  ]),
  light('correction', [
    'La linea tratteggiata è la perdita: circa u²/2 a ogni passo. Nella formula è il σ²/2 che si toglie alla crescita.',
    'The dashed line is the loss: about u²/2 at every step. In the formula it is the σ²/2 taken away from the growth.',
  ]),
  move('swing', (p) => p.swing >= SWINGS[3], (c) => [`Portate le oscillazioni al ${c.F.hundred(SWINGS[3])}% e guardate dove finisce il prezzo.`, `Take the swings to ${c.F.hundred(SWINGS[3])}% and see where the price ends.`], {
    after: (c) => [
      `Resta ${c.F.num(c.data.end, 1)} su ${c.F.int(GBM0.start)}: più il prezzo oscilla, più perde, anche se in media ogni passo è zero.`,
      `${c.F.num(c.data.end, 1)} out of ${c.F.int(GBM0.start)} is left: the more the price swings, the more it loses, even though on average every step is zero.`,
    ],
  }),
  light(['logstep', 'expand'], [
    'Il logaritmo trasforma i prodotti in somme. E ln(1 + u) è un po\' meno di u: u - u²/2. Quel meno u²/2 a ogni passo, sommato, dà il -σ²/2 della formula.',
    'The logarithm turns products into sums. And ln(1 + u) is a little less than u: u - u²/2. That minus u²/2 at every step, summed, gives the -σ²/2 of the formula.',
  ]),
  pick(
    ['Quale somma non sparisce quando i passi diventano piccolissimi?', 'Which sum does not vanish when the steps get tiny?'],
    [
      [['Quella dei quadrati, Σ u_i²', 'The one of the squares, Σ u_i²'], true, [
        'Ogni quadrato è minuscolo, ma i passi sono tantissimi: sommati fanno σ² t, come la somma dei quadrati dei passi del moto browniano.',
        'Each square is tiny, but there are very many steps: summed they make σ² t, like the sum of the squared steps of Brownian motion.',
      ]],
      [['Nessuna: si perdono tutte', 'None: they all vanish'], false, [
        'Se fosse così, la strada tipica crescerebbe a μ. Invece i quadrati sommano a σ² t, e da lì viene il -σ²/2.',
        'If it were so, the typical path would grow at μ. Instead the squares add up to σ² t, and the -σ²/2 comes from there.',
      ]],
      [['Solo quella dei termini dopo u²/2', 'Only the one of the terms after u²/2'], false, [
        'Al contrario: quei termini sono di ordine Δt^(3/2), e sommati vanno a zero.',
        'The other way round: those terms are of order Δt^(3/2), and summed they go to zero.',
      ]],
    ],
    { hide: 'squares' },
  ),
  so([
    'No: si finisce più in basso. Oscillare costa, e la strada tipica del prezzo cresce a μ - σ²/2, non a μ.',
    'No: you end lower. Swinging costs, and the typical path of the price grows at μ - σ²/2, not at μ.',
  ]),
);

const fanFigure = (c) => {
  const p = { ...GBM0, sigma: c.params.sigma };
  const quantile = (q) => along((t) => (t > 0 ? hw.GBM.quantile(q, t, p) : p.start), 0, HORIZON, 80);
  const [low, high] = [quantile(0.1), quantile(0.9)];
  const edge = Math.ceil((Math.max(high[high.length - 1][1], c.data.average) * 1.08) / 50) * 50;
  const at = (pair) => (t, v) => inLang(c, [`${pair[0]} al tempo ${c.F.num(t, 1)}: ${c.F.num(v, 1)}`, `${pair[1]} at time ${c.F.num(t, 1)}: ${c.F.num(v, 1)}`]);
  return {
    x0: 0,
    x1: HORIZON,
    y0: 0,
    y1: edge,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: hw.niceTicks(0, edge, 5),
    xName: inLang(c, ['tempo', 'time']),
    yName: inLang(c, ['prezzo', 'price']),
    polygons: [{ points: band(low, high), color: 0, alpha: 0.14, part: 'spread' }],
    lines: [{ a: p.start, b: 0, color: 6, width: 1, dashed: true, part: 'start' }],
    curves: [
      { points: along((t) => hw.GBM.mean(t, p), 0, HORIZON, 80), color: 1, width: 2, part: 'average', say: at(['media', 'mean']) },
      { points: along((t) => hw.GBM.median(t, p), 0, HORIZON, 80), color: 0, width: 2, dashed: true, part: 'middle', say: at(['mediana', 'median']) },
    ],
  };
};

const lawFormula = explain(
  ['Il prezzo medio sale: e quello tipico?', 'The mean price goes up: what about the typical one?'],
  {
    pieces: { average: { line: 0 }, middle: { line: 1 }, spread: { line: 2 }, trick: { line: 3 } },
    params: { sigma: GBM0.sigma },
    controls: (c) => [slider('sigma', hw.VOLATILITIES, (s, F) => [`Oscillazione σ = ${F.plain(s)}`, `Volatility σ = ${F.plain(s)}`])(c)],
    data: (p) => gbmFacts(p.sigma),
    figure: fanFigure,
    label: ['La media e la mediana del prezzo nel tempo, con la fascia di 80 futuri su 100', 'The mean and the median of the price over time, with the band of 80 futures out of 100'],
  },
  light('average', (c) => [
    `La media cresce al ritmo μ, qualunque sia l'oscillazione: al tempo ${c.F.int(HORIZON)} vale ${c.F.num(c.data.average, 2)}, partendo da ${c.F.int(GBM0.start)}.`,
    `The mean grows at the rate μ, whatever the volatility: at time ${c.F.int(HORIZON)} it is ${c.F.num(c.data.average, 2)}, starting from ${c.F.int(GBM0.start)}.`,
  ]),
  light('middle', (c) => [
    `La mediana è il prezzo con metà dei futuri sopra e metà sotto. Cresce più piano, a μ - σ²/2: al tempo ${c.F.int(HORIZON)} vale ${c.F.num(c.data.middle, 2)}.`,
    `The median is the price with half of the futures above and half below. It grows more slowly, at μ - σ²/2: at time ${c.F.int(HORIZON)} it is ${c.F.num(c.data.middle, 2)}.`,
  ]),
  light('spread', [
    'La varianza dice quanto sono sparsi i futuri: la fascia ne contiene 80 su 100. Cresce come e^(σ² t) - 1, senza fermarsi mai.',
    'The variance says how spread out the futures are: the band holds 80 out of 100. It grows like e^(σ² t) - 1, and never stops.',
  ]),
  pick(
    (c) => [`Al tempo ${c.F.int(HORIZON)}, quanti futuri finiscono sotto la partenza?`, `At time ${c.F.int(HORIZON)}, how many futures end below the start?`],
    [
      [['Più della metà', 'More than half'], (c) => c.data.below > 0.5, (c) => [
        `${c.F.hundred(c.data.below)} su 100: la mediana sta sotto la partenza, e la mediana divide i futuri a metà.`,
        `${c.F.hundred(c.data.below)} out of 100: the median is below the start, and the median splits the futures in half.`,
      ]],
      [['Meno della metà', 'Less than half'], (c) => c.data.below < 0.5, (c) => [
        `Sono ${c.F.hundred(c.data.below)} su 100. La media sale, ma la media non dice dove sta il futuro tipico.`,
        `They are ${c.F.hundred(c.data.below)} out of 100. The mean goes up, but the mean does not say where the typical future is.`,
      ]],
      [['Nessuno', 'None'], false, (c) => [
        `Sono ${c.F.hundred(c.data.below)} su 100: con un'oscillazione così il prezzo scende spesso.`,
        `They are ${c.F.hundred(c.data.below)} out of 100: with such volatility the price often falls.`,
      ]],
    ],
  ),
  move('sigma', (p, c, start) => p.sigma > start.sigma, ['Alzate l\'oscillazione σ e guardate le due linee.', 'Raise the volatility σ and watch the two lines.'], {
    after: (c) => [
      `Con σ = ${c.F.plain(c.data.sigma)} la media al tempo ${c.F.int(HORIZON)} è sempre ${c.F.num(c.data.average, 2)}, la mediana scende a ${c.F.num(c.data.middle, 2)}: più oscilla, più il prezzo tipico perde.`,
      `With σ = ${c.F.plain(c.data.sigma)} the mean at time ${c.F.int(HORIZON)} is still ${c.F.num(c.data.average, 2)}, the median falls to ${c.F.num(c.data.middle, 2)}: the more it swings, the more the typical price loses.`,
    ],
  }),
  light('trick', [
    'Tutte e tre vengono da un solo conto: la media di e^(aZ), con Z dalla curva a campana, è e^(a²/2).',
    'All three come from a single sum: the mean of e^(aZ), with Z from the bell curve, is e^(a²/2).',
  ]),
  so((c) => {
    const [it, en] = typical(c, hw.growthRate(GBM0));
    return [
      `Quello tipico ${it}: è la mediana, che va a μ - σ²/2. Pochi futuri altissimi tengono su la media.`,
      `The typical one ${en}: it is the median, which goes at μ - σ²/2. A few very high futures hold the mean up.`,
    ];
  }),
);

// ---------------------------------------------------------------------------
// 1.3 Il processo di Ornstein-Uhlenbeck
// ---------------------------------------------------------------------------

const ouSection = explain(
  ['Che cosa riporta un valore al suo livello?', 'What brings a value back to its level?'],
  { pieces: blocks(6), data: once(() => ({ spread: hw.stationarySd(OU0) ** 2, half: hw.halfLife(OU0.theta) })) },
  light('b0', [
    'Una molla: più il valore è lontano dal livello m, più forte lo tira indietro. θ dice quanto è forte la molla.',
    'A spring: the further the value is from the level m, the harder it pulls it back. θ says how strong the spring is.',
  ]),
  light('b3', (c) => [
    `La varianza si ferma dove il caso che aggiunge e la molla che toglie si equilibrano: qui a ${c.F.int(c.data.spread)}. Uno scarto si dimezza ogni ${c.F.num(c.data.half, 3)} unità di tempo.`,
    `The variance stops where the chance that adds and the spring that takes away balance out: here at ${c.F.int(c.data.spread)}. A deviation halves every ${c.F.num(c.data.half, 3)} units of time.`,
  ]),
  light('b4', [
    'Il passo esatto: ogni passo avvicina il valore al livello di una quota fissa, poi aggiunge un colpo a caso. Su una griglia, OU è una regressione sul valore di prima.',
    'The exact step: every step moves the value towards the level by a fixed share, then adds a random push. On a grid, OU is a regression on the previous value.',
  ]),
  pick(
    ['Il test rifiuta la legge giusta sui valori finali. Che cosa vuol dire?', 'The test rejects the right law on the final values. What does it mean?'],
    [
      [['Può capitare: 5 volte su 100', 'It can happen: 5 times out of 100'], true, [
        'Con la soglia al 5% anche la legge giusta viene rifiutata 1 volta su 20. Contano le prove ripetute, e lì i rifiuti sono intorno al 5% promesso.',
        'With the threshold at 5% even the right law is rejected 1 time in 20. What counts are the repeated tests, and there the rejections are about the 5% promised.',
      ]],
      [['Che la legge è sbagliata', 'That the law is wrong'], false, [
        'Un solo p-value non decide: se lo facesse, la legge giusta si rifiuterebbe 1 volta su 20.',
        'A single p-value does not decide: if it did, the right law would be rejected 1 time in 20.',
      ]],
      [['Che il test è rotto', 'That the test is broken'], false, [
        'Sulle prove ripetute il test rifiuta quanto promette, circa 5 volte su 100.',
        'Over repeated tests it rejects as often as it promises, about 5 times out of 100.',
      ]],
    ],
    { hide: 'b5' },
  ),
  so((c) => [
    `Una molla, θ (m - X) dt: la varianza si ferma a σ²/(2θ) e ogni scarto si dimezza in ln 2/θ, qui ${c.F.num(c.data.half, 3)}.`,
    `A spring, θ (m - X) dt: the variance stops at σ²/(2θ) and every deviation halves in ln 2/θ, here ${c.F.num(c.data.half, 3)}.`,
  ]),
);

const OU_STEPS = 400;
let ouNoise = null;
/** The same random pushes for every pull: a stream of the seed of the page, kept once made. */
const noiseOf = () => {
  if (!ouNoise) {
    const normal = hw.normalSampler(hw.generator(hw.DEFAULT_SEED, 'ou', 9999));
    ouNoise = Float64Array.from({ length: OU_STEPS }, () => normal());
  }
  return ouNoise;
};

/** Ornstein and Uhlenbeck's process of the page with another pull: its numbers and one path, from the same pushes whatever the pull. */
const ouFacts = (theta) => {
  const p = { ...OU0, theta };
  const dt = HORIZON / OU_STEPS;
  const step = hw.OU.step(p, dt);
  const noise = noiseOf();
  const path = [[0, p.start]];
  for (let i = 0; i < OU_STEPS; i++) path.push([(i + 1) * dt, step(path[i][1], noise[i])]);
  return { theta, half: hw.halfLife(theta), steady: hw.stationarySd(p), path };
};

const ouFigure = (c) => {
  const p = { ...OU0, theta: c.data.theta };
  const sd = (t) => Math.sqrt(hw.OU.variance(t, p));
  const low = along((t) => hw.OU.mean(t, p) - Z95 * sd(t), 0, HORIZON, 100);
  const high = along((t) => hw.OU.mean(t, p) + Z95 * sd(t), 0, HORIZON, 100);
  const values = [...c.data.path.map(([, v]) => v), ...low.map(([, v]) => v), ...high.map(([, v]) => v), p.level + Z95 * c.data.steady, p.level - Z95 * c.data.steady];
  const [lo, hi] = [Math.min(...values), Math.max(...values)];
  const pad = (hi - lo) * 0.06;
  const [y0, y1] = [Math.floor((lo - pad) / 20) * 20, Math.ceil((hi + pad) / 20) * 20];
  const steady = (sign) => [[0, p.level + sign * Z95 * c.data.steady], [HORIZON, p.level + sign * Z95 * c.data.steady]];
  return {
    x0: 0,
    x1: HORIZON,
    y0,
    y1,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: hw.niceTicks(y0, y1, 5),
    xName: inLang(c, ['tempo', 'time']),
    polygons: [{ points: band(low, high), color: 0, alpha: 0.13, part: 'law' }],
    lines: [{ a: p.level, b: 0, color: 6, width: 1, dashed: true, part: 'level' }],
    curves: [
      { points: steady(1), color: 3, width: 1.4, dashed: true, part: 'stationary', say: () => inLang(c, ['dove resta, alla lunga', 'where it stays, in the long run']) },
      { points: steady(-1), color: 3, width: 1.4, dashed: true, part: 'stationary', say: () => inLang(c, ['dove resta, alla lunga', 'where it stays, in the long run']) },
      { points: c.data.path, color: 0, width: 1.1, part: 'noise', say: (t, v) => inLang(c, [`un futuro, al tempo ${c.F.num(t, 2)}: ${c.F.num(v, 1)}`, `one future, at time ${c.F.num(t, 2)}: ${c.F.num(v, 1)}`]) },
      { points: along((t) => hw.OU.mean(t, p), 0, HORIZON, 100), color: 1, width: 2.2, part: 'pull', say: (t, v) => inLang(c, [`strada media, al tempo ${c.F.num(t, 2)}: ${c.F.num(v, 1)}`, `mean path, at time ${c.F.num(t, 2)}: ${c.F.num(v, 1)}`]) },
    ],
  };
};

const ouFormula = explain(
  ['Quanto ci mette a tornare al suo livello?', 'How long does it take to get back to its level?'],
  {
    pieces: {
      trick: { line: 0 },
      solution: { line: 1 },
      pull: { line: 1, text: '(x_0 - m) e^(-θt)' },
      noise: { line: 1, text: 'σ ∫_0^t e^(-θ(t-s)) dW_s' },
      law: { line: 2 },
      stationary: { line: 3 },
      memory: { line: 4 },
    },
    params: { theta: OU0.theta },
    controls: (c) => [slider('theta', hw.PULLS, (v, F) => [`Forza della molla θ = ${F.plain(v)}`, `Strength of the spring θ = ${F.plain(v)}`])(c)],
    data: (p) => ouFacts(p.theta),
    figure: ouFigure,
    label: ['Il processo di Ornstein-Uhlenbeck che parte lontano dal livello: la strada media, la fascia di 95 futuri su 100 e un futuro', 'The Ornstein-Uhlenbeck process starting far from its level: the mean path, the band of 95 futures out of 100 and one future'],
  },
  tell((c) => [
    `Nel grafico si parte da ${c.F.int(OU0.start)}, lontano dal livello ${c.F.int(OU0.level)}, la linea tratteggiata grigia. La fascia contiene 95 futuri su 100.`,
    `In the chart it starts from ${c.F.int(OU0.start)}, far from the level ${c.F.int(OU0.level)}, the grey dashed line. The band holds 95 futures out of 100.`,
  ]),
  light('pull', (c) => [
    `Questo pezzo è la distanza dal livello che si consuma: si moltiplica per e^(-θt), e si dimezza ogni ln 2/θ = ${c.F.num(c.data.half, 3)} unità di tempo.`,
    `This piece is the distance from the level wearing away: it is multiplied by e^(-θt), and it halves every ln 2/θ = ${c.F.num(c.data.half, 3)} units of time.`,
  ]),
  light('noise', [
    'Questo è il caso: tutti i colpi ricevuti nel passato, ognuno ridotto da quanto tempo è passato. Il futuro disegnato si agita per questo intorno alla strada media.',
    'This is chance: all the pushes received in the past, each one shrunk by how long ago it came. That is why the future drawn wobbles around the mean path.',
  ]),
  move('theta', (p, c, start) => p.theta > start.theta, ['Rendete la molla più forte, θ più grande, e guardate la strada media.', 'Make the spring stronger, a larger θ, and watch the mean path.'], {
    after: (c) => [
      `Con θ = ${c.F.plain(c.data.theta)} uno scarto si dimezza in ${c.F.num(c.data.half, 3)} unità di tempo, e la fascia è più stretta: una molla forte tiene il valore vicino al livello.`,
      `With θ = ${c.F.plain(c.data.theta)} a deviation halves in ${c.F.num(c.data.half, 3)} units of time, and the band is narrower: a strong spring keeps the value close to the level.`,
    ],
  }),
  pick(
    ['Dopo tanto tempo, dove sta il valore?', 'After a long time, where is the value?'],
    [
      [['Intorno al livello, in una fascia fissa', 'Around the level, in a fixed band'], true, (c) => [
        `La legge si ferma a N(m, σ²/(2θ)): con questa molla, 95 volte su 100 fra ${c.F.num(OU0.level - Z95 * c.data.steady, 1)} e ${c.F.num(OU0.level + Z95 * c.data.steady, 1)}.`,
        `The law stops at N(m, σ²/(2θ)): with this spring, 95 times out of 100 between ${c.F.num(OU0.level - Z95 * c.data.steady, 1)} and ${c.F.num(OU0.level + Z95 * c.data.steady, 1)}.`,
      ]],
      [['Sempre più lontano', 'Further and further away'], false, [
        'Quello è il GBM. Qui la molla riporta indietro, e il caso e la molla si equilibrano: la fascia smette di allargarsi.',
        'That is GBM. Here the spring pulls back, and chance and spring balance out: the band stops widening.',
      ]],
      [['Esattamente sul livello', 'Exactly on the level'], false, [
        'I colpi a caso non smettono mai di arrivare, e il valore continua ad agitarsi intorno al livello.',
        'The random pushes never stop coming, and the value keeps wobbling around the level.',
      ]],
    ],
    { hide: 'stationary' },
  ),
  spot('memory', ['Toccate la riga che dice quanto il valore di adesso ricorda quello di prima.', 'Tap the line that says how much the value now remembers the earlier one.'], {
    after: [
      'Questa: la covarianza fra due istanti si consuma come e^(-θ(t-s)). Dopo qualche dimezzamento, il passato è dimenticato.',
      'This one: the covariance between two moments wears away like e^(-θ(t-s)). After a few halvings, the past is forgotten.',
    ],
  }),
  so((c) => [
    `Uno scarto si dimezza ogni ln 2/θ, qui ${c.F.num(c.data.half, 3)} unità di tempo: grande o piccolo che sia, dopo qualche dimezzamento è quasi sparito.`,
    `A deviation halves every ln 2/θ, here ${c.F.num(c.data.half, 3)} units of time: large or small, after a few halvings it is almost gone.`,
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 I due processi a confronto
// ---------------------------------------------------------------------------

/** The two processes of the page at time 2 and at their end: variances and correlations. */
const sideFacts = once(() => {
  const ouSd = (t) => Math.sqrt(hw.OU.variance(t, OU0));
  return {
    gbmVar: hw.GBM.variance(HORIZON, GBM0),
    ouVar: hw.OU.variance(HORIZON, OU0),
    gbmCorr: Math.sqrt(HORIZON / 2 / HORIZON),
    ouCorr: (Math.exp(-OU0.theta * (HORIZON - HORIZON / 2)) * ouSd(HORIZON / 2)) / ouSd(HORIZON),
  };
});

const compareSection = explain(
  ['A che cosa serve sapere quale dei due è?', 'What is the use of knowing which one it is?'],
  { pieces: blocks(3), data: sideFacts },
  light('b0', [
    'La tabella mette i due processi uno accanto all\'altro, riga per riga: che rumore hanno, che valori prendono, come si comportano nel tempo.',
    'The table puts the two processes side by side, row by row: what noise they have, what values they take, how they behave over time.',
  ]),
  light('b1', (c) => [
    `In numeri: al tempo ${c.F.int(HORIZON)} la varianza è ${c.F.int(c.data.gbmVar)} per il GBM e ${c.F.int(c.data.ouVar)} per OU; fra metà strada e la fine la correlazione è ${c.F.num(c.data.gbmCorr, 3)} e ${c.F.num(c.data.ouCorr, 3)}.`,
    `In numbers: at time ${c.F.int(HORIZON)} the variance is ${c.F.int(c.data.gbmVar)} for GBM and ${c.F.int(c.data.ouVar)} for OU; between halfway and the end the correlation is ${c.F.num(c.data.gbmCorr, 3)} and ${c.F.num(c.data.ouCorr, 3)}.`,
  ]),
  pick(
    ['Un allarme a soglia fissa per il prezzo di una moneta: ha senso?', 'A fixed-threshold alarm for the price of a coin: does it make sense?'],
    [
      [['No: il prezzo vaga, non ha un livello', 'No: the price wanders, it has no level'], true, [
        'Per una misura che vaga il livello di oggi non dice niente di domani: va guardata la grandezza della variazione, non il valore.',
        'For a measure that wanders today\'s level says nothing about tomorrow: look at the size of the change, not at the value.',
      ]],
      [['Sì, come per la latenza di un server', 'Yes, as for the latency of a server'], false, [
        'La latenza torna al suo livello, il prezzo no: una soglia fissa scatterebbe di continuo, o mai.',
        'The latency goes back to its level, the price does not: a fixed threshold would go off all the time, or never.',
      ]],
      [['Sì, se la soglia è molto alta', 'Yes, if the threshold is very high'], false, [
        'Un prezzo che vaga prima o poi la supera comunque, senza che sia successo niente di strano.',
        'A wandering price will cross it sooner or later anyway, with nothing strange having happened.',
      ]],
    ],
    { hide: 'b2' },
  ),
  so([
    'A scegliere l\'allarme: una soglia fissa per una misura che torna al suo livello, la grandezza della variazione per una che vaga.',
    'To choose the alarm: a fixed threshold for a measure that returns to its level, the size of the change for one that wanders.',
  ]),
);

const compareTable = explain(
  ['Che differenza c\'è fra i due processi, in pratica?', 'What is the difference between the two processes, in practice?'],
  {
    pieces: {
      gbm: { col: 1 },
      ou: { col: 2 },
      noise: { row: 0 },
      sign: { row: 1 },
      law: { row: 2 },
      spread: { row: 4 },
      push: { row: 6 },
      pushGbm: { cell: [6, 1] },
      pushOu: { cell: [6, 2] },
      ouSpread: { cell: [4, 2] },
      hard: { row: 8 },
    },
    data: sideFacts,
  },
  light('gbm', [
    'La colonna del GBM: una grandezza che si muove a percentuali, come un prezzo. Il suo rumore cresce con il valore.',
    'The column of GBM: a quantity that moves by percentages, like a price. Its noise grows with the value.',
  ]),
  light('ou', [
    'La colonna di OU: una grandezza con un valore normale a cui torna, come la latenza di un server. Il suo rumore è sempre lo stesso.',
    'The column of OU: a quantity with a normal value it goes back to, like the latency of a server. Its noise is always the same.',
  ]),
  pick(
    ['Una misura ha avuto un picco. Se è un OU, che ne resta dopo molto tempo?', 'A measure had a spike. If it is an OU, what is left of it after a long time?'],
    [
      [['Quasi niente', 'Almost nothing'], true, [
        'In OU una spinta svanisce come e^(-θt): dopo qualche dimezzamento non se ne vede più traccia.',
        'In OU a push fades like e^(-θt): after a few halvings no trace of it is left.',
      ]],
      [['Tutto il picco, per sempre', 'The whole spike, for ever'], false, [
        'Quello è il GBM: lì una spinta resta per sempre, in proporzione. In OU svanisce.',
        'That is GBM: there a push stays for ever, in proportion. In OU it fades.',
      ]],
      [['Il doppio del picco', 'Twice the spike'], false, [
        'In nessuno dei due processi una spinta cresce da sola. In OU svanisce.',
        'In neither process does a push grow by itself. In OU it fades.',
      ]],
    ],
    { hide: ['pushGbm', 'pushOu'] },
  ),
  light('push', [
    'È la riga più utile: in un GBM una spinta resta per sempre, in OU svanisce. Guardando che fine fa una spinta si capisce quale dei due si ha davanti.',
    'It is the most useful row: in GBM a push stays for ever, in OU it fades. Seeing what happens to a push tells which of the two you have in front of you.',
  ]),
  spot('ouSpread', ['Toccate la casella che dice dove si ferma la varianza di OU.', 'Tap the cell that says where the variance of OU stops.'], {
    after: (c) => [
      `Questa: σ²/(2θ), il punto in cui la molla e il caso si equilibrano. Con i valori della pagina, ${c.F.int(c.data.ouVar)}.`,
      `This one: σ²/(2θ), the point where spring and chance balance out. With the values of the page, ${c.F.int(c.data.ouVar)}.`,
    ],
  }),
  light('hard', [
    'Ognuno ha il suo punto debole: del GBM è difficile stimare la crescita, di OU la forza della molla. Servono osservazioni lunghe.',
    'Each has its weak point: for GBM the growth is hard to estimate, for OU the strength of the spring. Long observations are needed.',
  ]),
  so([
    'Un GBM vaga e ricorda tutto; un OU ritorna e dimentica. Una soglia fissa ha senso solo per il secondo.',
    'A GBM wanders and remembers everything; an OU returns and forgets. A fixed threshold makes sense only for the second.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 Quanto sbaglia una simulazione a passi
// ---------------------------------------------------------------------------

/** By how much doubling the steps from 512 to 1,024 divides the strong error, for the methods of the page. */
const stepFacts = once(() => {
  const p = hw.STRONG_DEFAULT;
  const ratio = (f) => f(512) / f(1024);
  return {
    euler: ratio((n) => hw.strongErrorGbm({ ...p, n })),
    milstein: ratio((n) => hw.strongErrorGbm({ ...p, n, milstein: true })),
  };
});

const stepsSection = explain(
  ['Quanto sbaglia una simulazione fatta a passi?', 'How wrong is a simulation made in steps?'],
  { pieces: blocks(6), data: stepFacts },
  light('b0', [
    'Quando non si conosce il passo esatto, si tiene fermo tutto per la durata di un passo (Eulero), o si aggiunge una piccola correzione (Milstein).',
    'When the exact step is not known, everything is held still for the length of a step (Euler), or a small correction is added (Milstein).',
  ]),
  light('b1', [
    'L\'errore si misura dando lo stesso caso alla soluzione vera e a quella a passi. Ordine p vuol dire: dimezzando il passo, l\'errore si divide per 2^p.',
    'The error is measured by giving the same chance to the true solution and to the one in steps. Order p means: halving the step divides the error by 2^p.',
  ]),
  pick(
    ['Dimezzando il passo, per quanto si divide l\'errore di Eulero sul GBM?', 'Halving the step, by how much is the error of Euler on GBM divided?'],
    [
      [(c) => [`Per √2, circa ${c.F.num(c.data.euler, 2)}`, `By √2, about ${c.F.num(c.data.euler, 2)}`], true, (c) => [
        `Ordine 1/2: l'errore si divide per √2 = ${c.F.num(c.data.euler, 3)}. Gli errori dei passi si sommano come varianze, e la radice dimezza l'ordine.`,
        `Order 1/2: the error is divided by √2 = ${c.F.num(c.data.euler, 3)}. The errors of the steps add up as variances, and the root halves the order.`,
      ]],
      [['Per 2', 'By 2'], false, (c) => [
        `Quello è Milstein, ${c.F.num(c.data.milstein, 3)}: aggiunge proprio il pezzo che manca a Eulero e arriva all'ordine 1.`,
        `That is Milstein, ${c.F.num(c.data.milstein, 3)}: it adds exactly the piece Euler lacks and reaches order 1.`,
      ]],
      [['Non cambia', 'It does not change'], false, [
        'Cambia: con passi più piccoli ogni metodo sbaglia meno. La domanda è quanto più in fretta.',
        'It does: with smaller steps every method gets less wrong. The question is how much faster.',
      ]],
    ],
    { hide: 'b3' },
  ),
  light('b5', [
    'C\'è anche un altro pericolo: con passi troppo lunghi Eulero su OU non si ferma più, e anche quando si ferma lo fa con una varianza troppo grande.',
    'There is another danger too: with steps that are too long Euler on OU no longer settles, and even when it does it settles with too large a variance.',
  ]),
  so([
    'Dipende dal metodo: Eulero sul GBM ha ordine 1/2, Milstein ordine 1. Dove si conosce, meglio il passo esatto, che non sbaglia mai.',
    'It depends on the method: Euler on GBM has order 1/2, Milstein order 1. Where it is known, the exact step is better: it is never wrong.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 Riconoscerli da una traiettoria
// ---------------------------------------------------------------------------

const recognizeSection = explain(
  ['Da una sola traiettoria si capisce quale processo è?', 'Can one path tell which process it is?'],
  { pieces: blocks(4), data: once(() => ({ critical: hw.dfCritical(hw.SIGNIFICANCE, hw.SERIES_DAYS - 1), naive: hw.normalQuantile(hw.SIGNIFICANCE) })) },
  light('b0', [
    'Guardati a intervalli regolari i due processi diventano lo stesso modello: domani è c più b volte oggi. b = 1 per il GBM, b minore di 1 per OU.',
    'Seen at regular intervals the two processes become the same model: tomorrow is c plus b times today. b = 1 for GBM, b less than 1 for OU.',
  ]),
  light('b1', [
    'Due difficoltà: la crescita del GBM si stima male se si osserva per poco, e b esce in media troppo basso, così anche una passeggiata sembra tornare.',
    'Two difficulties: the growth of GBM is poorly estimated over a short time, and b comes out too low on average, so even a walk seems to return.',
  ]),
  light('b2', (c) => [
    `Il test di Dickey e Fuller decide fra i due. Ma la soglia giusta è ${c.F.num(c.data.critical, 2)}, non ${c.F.num(c.data.naive, 2)}: con quella sbagliata si vedrebbe spesso un ritorno che non c'è.`,
    `Dickey and Fuller's test decides between the two. But the right threshold is ${c.F.num(c.data.critical, 2)}, not ${c.F.num(c.data.naive, 2)}: with the wrong one a return that is not there would often be seen.`,
  ]),
  pick(
    ['Che cosa conta di più per riconoscere un OU?', 'What matters most to recognize an OU?'],
    [
      [['Quanto a lungo lo si osserva', 'How long it is watched'], true, [
        'La potenza dipende dalla durata in unità di 1/θ, il tempo della molla, non da quanti punti si raccolgono.',
        'The power depends on the length in units of 1/θ, the time of the spring, not on how many points are collected.',
      ]],
      [['Quanti punti si raccolgono', 'How many points are collected'], false, [
        'Poco: con la stessa durata, 50 o 250 punti danno quasi la stessa potenza. Conta la durata.',
        'Little: over the same length, 50 or 250 points give almost the same power. The length counts.',
      ]],
      [['La precisione delle misure', 'The precision of the measures'], false, [
        'Anche misure perfette non bastano se la molla non ha avuto il tempo di farsi vedere.',
        'Even perfect measures are not enough if the spring has not had the time to show itself.',
      ]],
    ],
    { hide: 'b3' },
  ),
  so([
    'Sì, se la si osserva abbastanza a lungo: conta la durata in unità di 1/θ, e la soglia giusta del test.',
    'Yes, if it is watched long enough: what counts is the length in units of 1/θ, and the right threshold of the test.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Due serie vere
// ---------------------------------------------------------------------------

/** What the page found on the two real series. */
const seriesNumbers = once(() => {
  const [scans, ether] = ['scans', 'ether'].map((k) => hw.seriesFacts(k));
  return {
    days: hw.SERIES_DAYS,
    scansB: scans.ou.b,
    etherB: ether.ou.b,
    scansT: scans.t,
    etherT: ether.t,
    critical: scans.critical,
    scansHalf: scans.ou.halfLife,
    etherHalf: ether.ou.halfLife,
    scansLevel: Math.exp(scans.ou.level),
    scansKurt: scans.residuals.gbm.kurtosis,
    etherKurt: ether.residuals.gbm.kurtosis,
  };
});

const seriesSection = explain(
  ['Le scansioni e il prezzo: chi ritorna e chi vaga?', 'Scans and price: which one returns and which one wanders?'],
  { pieces: blocks(4), data: seriesNumbers },
  light('b0', (c) => [
    `Due serie vere di ${c.F.int(c.data.days)} giorni: quanti indirizzi provano ogni giorno la porta di SSH, e il prezzo di Ethereum.`,
    `Two real series of ${c.F.int(c.data.days)} days: how many addresses try the SSH port every day, and the price of Ethereum.`,
  ]),
  light('b2', (c) => [
    `Le scansioni tornano a un livello di circa ${c.F.int(c.data.scansLevel)} indirizzi al giorno, e uno scarto si dimezza in ${c.F.num(c.data.scansHalf, 1)} giorni. Il prezzo non rifiuta il GBM.`,
    `The scans return to a level of about ${c.F.int(c.data.scansLevel)} addresses a day, and a deviation halves in ${c.F.num(c.data.scansHalf, 1)} days. The price does not reject GBM.`,
  ]),
  spot('b3', ['Toccate il paragrafo che dice perché i due modelli sono solo approssimazioni.', 'Tap the paragraph that says why the two models are only approximations.'], {
    after: [
      'Questo: i giorni agitati arrivano a gruppi, mentre i modelli hanno un\'agitazione costante, e i giorni estremi sono più di quanti ne preveda la curva a campana.',
      'This one: the restless days come in groups, while the models have a constant restlessness, and the extreme days are more than the bell curve expects.',
    ],
  }),
  so([
    'Le scansioni ritornano (OU), il prezzo vaga (GBM). Ma non rifiutare il GBM non lo dimostra: un ritorno molto lento sfuggirebbe al test.',
    'The scans return (OU), the price wanders (GBM). But not rejecting GBM does not prove it: a very slow return would escape the test.',
  ]),
);

const seriesTable = explain(
  ['Che cosa dicono i numeri delle due serie?', 'What do the numbers of the two series say?'],
  {
    pieces: {
      scans: { col: 1 },
      ether: { col: 2 },
      keep: { row: 0 },
      test: { rows: [1, 2] },
      half: { row: 3 },
      squares: { row: 5 },
      tails: { row: 6 },
    },
    data: seriesNumbers,
  },
  pick(
    ['Quale delle due serie ritorna a un livello?', 'Which of the two series returns to a level?'],
    [
      [['Le scansioni SSH', 'The SSH scans'], true, (c) => [
        `La loro t, ${c.F.num(c.data.scansT, 2)}, è molto sotto la soglia ${c.F.num(c.data.critical, 2)}: il test rifiuta che vaghino.`,
        `Their t, ${c.F.num(c.data.scansT, 2)}, is far below the threshold ${c.F.num(c.data.critical, 2)}: the test rejects that they wander.`,
      ]],
      [['Il prezzo di Ethereum', 'The price of Ethereum'], false, (c) => [
        `La sua t, ${c.F.num(c.data.etherT, 2)}, non arriva alla soglia ${c.F.num(c.data.critical, 2)}: il test non trova nessun ritorno.`,
        `Its t, ${c.F.num(c.data.etherT, 2)}, does not reach the threshold ${c.F.num(c.data.critical, 2)}: the test finds no return.`,
      ]],
      [['Tutte e due', 'Both'], false, (c) => [
        `Solo le scansioni: la t del prezzo, ${c.F.num(c.data.etherT, 2)}, resta sopra la soglia ${c.F.num(c.data.critical, 2)}.`,
        `Only the scans: the t of the price, ${c.F.num(c.data.etherT, 2)}, stays above the threshold ${c.F.num(c.data.critical, 2)}.`,
      ]],
    ],
    { hide: ['keep', 'test', 'half'] },
  ),
  light('keep', (c) => [
    `b dice quanto di oggi resta domani: 1 vuol dire tutto, cioè vaga; meno di 1 vuol dire che torna. Le scansioni ${c.F.num(c.data.scansB, 2)}, il prezzo ${c.F.num(c.data.etherB, 4)}.`,
    `b says how much of today is left tomorrow: 1 means everything, so it wanders; less than 1 means it returns. The scans ${c.F.num(c.data.scansB, 2)}, the price ${c.F.num(c.data.etherB, 4)}.`,
  ]),
  light('half', (c) => [
    `Lo stesso detto in giorni: uno scarto delle scansioni si dimezza in ${c.F.num(c.data.scansHalf, 1)} giorni, uno del prezzo in ${c.F.num(c.data.etherHalf, 1)}, se mai torna.`,
    `The same said in days: a deviation of the scans halves in ${c.F.num(c.data.scansHalf, 1)} days, one of the price in ${c.F.num(c.data.etherHalf, 1)}, if it ever returns.`,
  ]),
  light('squares', [
    'Qui il problema dei modelli: le variazioni al quadrato sono legate fra loro in tutte e due le serie. I giorni agitati arrivano a gruppi.',
    'Here is the trouble with the models: the squared changes are linked to each other in both series. The restless days come in groups.',
  ]),
  light('tails', (c) => [
    `La curtosi conta i giorni estremi: la curva a campana fa 3, qui ${c.F.num(c.data.scansKurt, 1)} e ${c.F.num(c.data.etherKurt, 1)}. Ce ne sono molti di più.`,
    `The kurtosis counts the extreme days: the bell curve makes 3, here ${c.F.num(c.data.scansKurt, 1)} and ${c.F.num(c.data.etherKurt, 1)}. There are many more of them.`,
  ]),
  so([
    'Le scansioni tornano al loro livello in un paio di giorni, il prezzo vaga. E nessuna delle due ha giorni estremi rari come la curva a campana.',
    'The scans go back to their level in a couple of days, the price wanders. And neither has extreme days as rare as the bell curve.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 Dalla multinomiale alla Poisson
// ---------------------------------------------------------------------------

const multinomialSection = explain(
  ['Perché gli eventi rari si contano con la Poisson?', 'Why are rare events counted with the Poisson?'],
  { pieces: blocks(6) },
  light('b0', [
    'Tante prove, ognuna con una piccola probabilità di dare un evento raro di un certo tipo. Mentre le prove crescono, il numero atteso di ogni tipo resta lo stesso.',
    'Many trials, each with a small probability of giving a rare event of some type. As the trials grow, the expected number of each type stays the same.',
  ]),
  light('b2', [
    'Nel conto ci sono tre fattori che tendono a numeri semplici: A e C a 1, B a e^(-Λ). Tutto il resto non dipende dal numero di prove.',
    'In the sum there are three factors that tend to simple numbers: A and C to 1, B to e^(-Λ). All the rest does not depend on the number of trials.',
  ]),
  light('b3', [
    'Al limite i conteggi dei tipi diventano Poisson, uno per tipo e indipendenti. Con un numero finito di prove non lo sono del tutto.',
    'In the limit the counts of the types become Poisson, one per type and independent. With a finite number of trials they are not quite.',
  ]),
  pick(
    ['Con un numero finito di prove, i conteggi di due tipi sono...', 'With a finite number of trials, the counts of two types are...'],
    [
      [['Un po\' in competizione', 'A little in competition'], true, [
        'Una prova usata da un tipo è persa per gli altri: la covarianza è -λ_i λ_j/n, piccola e negativa, e sparisce al limite.',
        'A trial used by one type is lost for the others: the covariance is -λ_i λ_j/n, small and negative, and it vanishes in the limit.',
      ]],
      [['Indipendenti, già da subito', 'Independent, right from the start'], false, [
        'Non ancora: ogni prova dà al più un tipo, quindi i conteggi si fanno un po\' concorrenza. Diventano indipendenti solo al limite.',
        'Not yet: every trial gives at most one type, so the counts compete a little. They become independent only in the limit.',
      ]],
      [['Uno il doppio dell\'altro', 'One twice the other'], false, [
        'Ogni tipo ha il suo numero atteso, e i conteggi variano ognuno per conto suo, con una piccola concorrenza.',
        'Every type has its own expected number, and the counts vary each on its own, with a little competition.',
      ]],
    ],
  ),
  spot('b5', ['Toccate il paragrafo che dice perché basta che convergano le probabilità una per una.', 'Tap the paragraph that says why it is enough for the probabilities to converge one by one.'], {
    after: [
      'Questo: se le probabilità convergono una per una a una legge che somma a 1, convergono anche per ogni evento (lemma di Scheffé).',
      'This one: if the probabilities converge one by one to a law that sums to 1, they converge for every event too (Scheffé\'s lemma).',
    ],
  }),
  so([
    'Perché tante prove con eventi rari, al limite, danno una Poisson per ogni tipo, indipendente dalle altre.',
    'Because many trials with rare events, in the limit, give one Poisson for each type, independent of the others.',
  ]),
);

const COUNTS = Object.freeze([1, 2, 3, 5, 8]);

/** The three factors A, B, C of the proof for s events in n trials, with Λ the expected total. */
const factors = (n, s) => {
  let A = 1;
  for (let i = 1; i < s; i++) A *= 1 - i / n;
  return { A, B: (1 - LAMBDA / n) ** n, C: (1 - LAMBDA / n) ** -s };
};

const factorFigure = (c) => {
  const s = c.params.s;
  const curve = (key) => along((v) => factors(10 ** v, s)[key], 1, 4, 90);
  const at = (key) => (v, y) => inLang(c, [`${key} con n = ${c.F.int(10 ** v)}: ${c.F.num(y, 3)}`, `${key} with n = ${c.F.int(10 ** v)}: ${c.F.num(y, 3)}`]);
  return {
    x0: 1,
    x1: 4,
    y0: 0,
    y1: 2,
    xTicks: [1, 2, 3, 4],
    yTicks: [0, 0.5, 1, 1.5, 2],
    xFormat: (v) => c.F.int(10 ** v),
    xName: inLang(c, ['prove, n', 'trials, n']),
    lines: [
      { a: 1, b: 0, color: 6, width: 1, dashed: true, part: 'one' },
      { a: Math.exp(-LAMBDA), b: 0, color: 1, width: 1, dashed: true, part: 'B' },
    ],
    curves: [
      { points: curve('A'), color: 0, width: 2, part: 'A', say: at('A') },
      { points: curve('B'), color: 1, width: 2, part: 'B', say: at('B') },
      { points: curve('C'), color: 2, width: 2, part: 'C', say: at('C') },
    ],
  };
};

const multinomialFormula = explain(
  ['Che fine fanno i pezzi del conto con tantissime prove?', 'What happens to the pieces of the sum with very many trials?'],
  {
    pieces: {
      total: { line: 0 },
      exact: { line: 1 },
      split: { line: 2 },
      A: { line: 3 },
      B: { line: 4 },
      C: { line: 5 },
      limit: { line: 6 },
      product: { line: 6, text: 'Π_i e^(-λ_i) λ_i^(x_i)/x_i!' },
    },
    params: { s: 3 },
    controls: (c) => [slider('s', COUNTS, (s, F) => [`Eventi contati in tutto: s = ${F.int(s)}`, `Events counted in all: s = ${F.int(s)}`])(c)],
    data: (p) => ({ count: p.s, at100: factors(100, p.s) }),
    figure: factorFigure,
    label: ['I fattori A, B e C della dimostrazione al crescere delle prove, con i loro limiti', 'The factors A, B and C of the proof as the trials grow, with their limits'],
  },
  light('exact', [
    'La probabilità esatta di vedere x_1 eventi del primo tipo, x_2 del secondo e così via, in n prove. Sembra complicata, ma si semplifica.',
    'The exact probability of seeing x_1 events of the first type, x_2 of the second and so on, in n trials. It looks complicated, but it simplifies.',
  ]),
  light('split', [
    'Riordinata: un pezzo che non dipende da n, per tre fattori A, B e C. Basta guardare dove vanno questi tre.',
    'Rearranged: a piece that does not depend on n, times three factors A, B and C. It is enough to see where these three go.',
  ]),
  pick(
    ['Quale dei tre fattori non va a 1?', 'Which of the three factors does not go to 1?'],
    [
      [['B', 'B'], true, (c) => [
        `B = (1 - Λ/n)^n tende a e^(-Λ) = ${c.F.sig3(Math.exp(-LAMBDA))}: è il limite classico che definisce il numero e.`,
        `B = (1 - Λ/n)^n tends to e^(-Λ) = ${c.F.sig3(Math.exp(-LAMBDA))}: it is the classic limit that defines the number e.`,
      ]],
      [['A', 'A'], false, ['A ha s - 1 fattori, un numero che non cresce con n, e ognuno tende a 1: il prodotto va a 1.', 'A has s - 1 factors, a number that does not grow with n, and each tends to 1: the product goes to 1.']],
      [['C', 'C'], false, ['C è una potenza fissa di qualcosa che tende a 1: va a 1 anche lei.', 'C is a fixed power of something that tends to 1: it goes to 1 as well.']],
    ],
    { hide: 'B' },
  ),
  light(['A', 'C'], (c) => [
    `A e C vanno a 1, ma non subito: con s = ${c.F.int(c.data.count)} eventi e ${c.F.int(100)} prove, A vale ${c.F.num(c.data.at100.A, 3)} e C ${c.F.num(c.data.at100.C, 3)}.`,
    `A and C go to 1, but not at once: with s = ${c.F.int(c.data.count)} events and ${c.F.int(100)} trials, A is ${c.F.num(c.data.at100.A, 3)} and C ${c.F.num(c.data.at100.C, 3)}.`,
  ]),
  move('s', (p) => p.s >= COUNTS[COUNTS.length - 1], (c) => [`Contate più eventi: portate s a ${c.F.int(COUNTS[COUNTS.length - 1])}.`, `Count more events: take s to ${c.F.int(COUNTS[COUNTS.length - 1])}.`], {
    after: (c) => [
      `Con ${c.F.int(100)} prove ora A vale ${c.F.num(c.data.at100.A, 3)} e C ${c.F.num(c.data.at100.C, 3)}: più eventi si contano, più prove servono perché la Poisson vada bene.`,
      `With ${c.F.int(100)} trials A is now ${c.F.num(c.data.at100.A, 3)} and C ${c.F.num(c.data.at100.C, 3)}: the more events are counted, the more trials the Poisson needs to fit.`,
    ],
  }),
  spot('product', ['Toccate il risultato: il prodotto di una Poisson per ogni tipo.', 'Tap the result: the product of one Poisson for each type.'], {
    after: [
      'Eccolo: e^(-Λ) si divide fra i tipi, e^(-λ_1) per il primo, e^(-λ_2) per il secondo. Un prodotto di probabilità vuol dire conteggi indipendenti.',
      'Here it is: e^(-Λ) splits among the types, e^(-λ_1) for the first, e^(-λ_2) for the second. A product of probabilities means independent counts.',
    ],
  }),
  so([
    'A e C vanno a 1, B a e^(-Λ): resta un prodotto di Poisson, una per tipo, indipendenti.',
    'A and C go to 1, B to e^(-Λ): what is left is a product of Poissons, one per type, independent.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 Quanto e' vicina la Poisson, e il viceversa
// ---------------------------------------------------------------------------

const distanceSection = explain(
  ['Quanto sbaglia chi usa la Poisson al posto della binomiale?', 'How wrong is using the Poisson instead of the binomial?'],
  { pieces: blocks(6), data: once(() => ({ near10: hw.totalVariation(10, LAMBDA), near1000: hw.totalVariation(1000, LAMBDA) })) },
  light('b0', [
    'La distanza fra due leggi: la differenza più grande fra le probabilità che danno allo stesso evento. Zero vuol dire uguali.',
    'The distance between two laws: the largest difference between the probabilities they give to the same event. Zero means equal.',
  ]),
  light('b3', (c) => [
    `Con ${c.F.int(10)} prove la distanza è ${c.F.sig3(c.data.near10)}, con ${c.F.int(1000)} è ${c.F.sig3(c.data.near1000)}. Già da un centinaio di prove i dati non vedono la differenza.`,
    `With ${c.F.int(10)} trials the distance is ${c.F.sig3(c.data.near10)}, with ${c.F.int(1000)} it is ${c.F.sig3(c.data.near1000)}. From about a hundred trials on, the data cannot see the difference.`,
  ]),
  light('b4', [
    'Il viceversa: conteggi di Poisson indipendenti, se si conosce il loro totale, si dividono fra i tipi come una multinomiale.',
    'The converse: independent Poisson counts, once their total is known, split among the types like a multinomial.',
  ]),
  spot('b5', ['Toccate il paragrafo che dice perché le scansioni SSH non sono Poisson.', 'Tap the paragraph that says why the SSH scans are not Poisson.'], {
    after: [
      'Questo: gli indirizzi arrivano a gruppi, e la varianza dei conteggi è migliaia di volte la media. Per una Poisson sarebbero uguali.',
      'This one: the addresses come in groups, and the variance of the counts is thousands of times the mean. For a Poisson they would be equal.',
    ],
  }),
  so([
    'Poco, e sempre meno: la distanza scende come 1/n, e non supera mai Λ²/n.',
    'Little, and less and less: the distance falls like 1/n, and it never goes above Λ²/n.',
  ]),
);

const MEANS = Object.freeze([0.5, 1, 2, 3, 5, 8]);

const distanceFigure = (c) => {
  const L = c.params.L;
  const ns = [...new Set(Array.from({ length: 49 }, (_, k) => Math.round(10 ** (1 + (3 * k) / 48))))];
  const curve = (f) => ns.map((n) => [Math.log10(n), Math.log10(f(n))]);
  const curves = {
    exact: curve((n) => hw.totalVariation(n, L)),
    lecam: curve((n) => hw.leCamBound(n, L)),
    barbour: curve((n) => hw.barbourHallBound(n, L)),
    approx: curve((n) => hw.firstOrder(L) / n),
  };
  const lows = Object.values(curves).flatMap((list) => list.map(([, v]) => v));
  const y0 = Math.floor(Math.min(...lows)) - 0.3;
  const at = (pair) => (v, y) => inLang(c, [`${pair[0]} con n = ${c.F.int(10 ** v)}: ${c.F.sig3(10 ** y)}`, `${pair[1]} with n = ${c.F.int(10 ** v)}: ${c.F.sig3(10 ** y)}`]);
  return {
    x0: 1,
    x1: 4,
    y0,
    y1: 1,
    xTicks: [1, 2, 3, 4],
    yTicks: Array.from({ length: 1 - Math.ceil(y0) + 1 }, (_, k) => Math.ceil(y0) + k).filter((v) => v <= 1),
    xFormat: (v) => c.F.int(10 ** v),
    yFormat: power(c.F),
    xName: inLang(c, ['prove, n', 'trials, n']),
    yName: inLang(c, ['distanza', 'distance']),
    curves: [
      { points: curves.lecam, color: 1, width: 1.6, dashed: true, part: 'lecam', say: at(['Le Cam', 'Le Cam']) },
      { points: curves.barbour, color: 3, width: 1.6, dashed: true, part: 'barbour', say: at(['Barbour e Hall', 'Barbour and Hall']) },
      { points: curves.exact, color: 0, width: 2.6, part: 'exact', say: at(['distanza vera', 'true distance']) },
      { points: curves.approx, color: 2, width: 1.4, dashed: true, part: 'approx', say: at(['approssimazione', 'approximation']) },
    ],
  };
};

const distanceFormula = explain(
  ['Si può sapere quanto si sbaglia senza fare il conto?', 'Can you know how wrong you are without doing the sum?'],
  {
    pieces: { lecam: { line: 0 }, barbour: { line: 1 }, approx: { line: 2 } },
    params: { L: LAMBDA },
    controls: (c) => [slider('L', MEANS, (L, F) => [`Eventi attesi in tutto: Λ = ${F.plain(L)}`, `Events expected in all: Λ = ${F.plain(L)}`])(c)],
    data: (p) => ({ near100: hw.totalVariation(100, p.L), lecam100: hw.leCamBound(100, p.L), barbour100: hw.barbourHallBound(100, p.L), lecam10: hw.leCamBound(10, p.L) }),
    figure: distanceFigure,
    label: ['La distanza vera fra binomiale e Poisson al crescere delle prove, i due limiti e l\'approssimazione, su scale logaritmiche', 'The true distance between binomial and Poisson as the trials grow, the two bounds and the approximation, on logarithmic scales'],
  },
  tell([
    'La linea piena è la distanza vera fra la binomiale e la Poisson, al crescere delle prove. Le scale sono logaritmiche: ogni tacca è 10 volte.',
    'The solid line is the true distance between the binomial and the Poisson, as the trials grow. The scales are logarithmic: each tick is 10 times.',
  ]),
  light('lecam', (c) => [
    `Le Cam: al più Λ²/n. Si dimostra in tre righe, ma è largo: con ${c.F.int(100)} prove dà ${c.F.sig3(c.data.lecam100)}, ${c.F.fold(c.data.lecam100 / c.data.near100)} volte la distanza vera.`,
    `Le Cam: at most Λ²/n. It takes three lines to prove, but it is loose: with ${c.F.int(100)} trials it gives ${c.F.sig3(c.data.lecam100)}, ${c.F.fold(c.data.lecam100 / c.data.near100)} times the true distance.`,
  ]),
  light('barbour', (c) => [
    `Barbour e Hall: più stretto, perché cresce come Λ e non come Λ². Con ${c.F.int(100)} prove dà ${c.F.sig3(c.data.barbour100)}.`,
    `Barbour and Hall: tighter, because it grows like Λ and not like Λ². With ${c.F.int(100)} trials it gives ${c.F.sig3(c.data.barbour100)}.`,
  ]),
  light('approx', [
    'Per n grande la distanza è quasi esattamente questa: la linea tratteggiata si appoggia sulla vera.',
    'For large n the distance is almost exactly this: the dashed line lies on the true one.',
  ]),
  move('L', (p) => p.L >= MEANS[MEANS.length - 1], (c) => [`Portate gli eventi attesi a Λ = ${c.F.plain(MEANS[MEANS.length - 1])} e guardate Le Cam.`, `Take the expected events to Λ = ${c.F.plain(MEANS[MEANS.length - 1])} and watch Le Cam.`], {
    after: (c) => [
      `Con ${c.F.int(10)} prove Le Cam dà ${c.F.plain(c.data.lecam10)}: più di 1, quindi non dice niente, perché una distanza non supera mai 1. Barbour e Hall resta utile.`,
      `With ${c.F.int(10)} trials Le Cam gives ${c.F.plain(c.data.lecam10)}: more than 1, so it says nothing, because a distance never goes above 1. Barbour and Hall stays useful.`,
    ],
  }),
  pick(
    ['Raddoppiando le prove, la distanza...', 'Doubling the trials, the distance...'],
    [
      [['Si dimezza', 'Halves'], true, ['Tutte e tre le righe hanno n sotto: la distanza scende come 1/n. Nel grafico è una retta che scende di una tacca ogni tacca.', 'All three lines have n below: the distance falls like 1/n. In the chart it is a straight line going down one tick for every tick.']],
      [['Si divide per 4', 'Is divided by 4'], false, ['Quello sarebbe 1/n². Qui n compare una volta sola, sotto: si dimezza.', 'That would be 1/n². Here n appears only once, below: it halves.']],
      [['Resta la stessa', 'Stays the same'], false, ['Più prove con eventi più rari avvicinano la binomiale alla Poisson, come 1/n.', 'More trials with rarer events bring the binomial closer to the Poisson, like 1/n.']],
    ],
  ),
  so([
    'Sì: al più Λ²/n, e meglio ancora (1 - e^(-Λ)) Λ/n. Tutti e due scendono come 1/n, e per n grande l\'ultima riga dà la distanza quasi esatta.',
    'Yes: at most Λ²/n, and better still (1 - e^(-Λ)) Λ/n. Both fall like 1/n, and for large n the last line gives the distance almost exactly.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.10 Markov e Chebyshev
// ---------------------------------------------------------------------------

const markovSection = explain(
  ['Che cosa si può dire sapendo solo la media?', 'What can you say knowing only the mean?'],
  { pieces: blocks(6), data: once(() => ({ two: hw.chebyshevBound(2), three: hw.chebyshevBound(3) })) },
  light('b0', [
    'Le due disuguaglianze e le loro dimostrazioni, due righe ciascuna. La guida del riquadro le fa vedere in un disegno.',
    'The two inequalities and their proofs, two lines each. The guide of the box shows them in a drawing.',
  ]),
  light('b1', [
    'Markov vale solo per valori che non sono mai negativi: con valori negativi la media può essere 0 anche se metà delle volte si arriva a 1.',
    'Markov holds only for values that are never negative: with negative values the mean can be 0 even though half of the time it reaches 1.',
  ]),
  light('b2', (c) => [
    `Chebyshev a k deviazioni standard: al più ${c.F.hundred(c.data.two)} volte su 100 oltre 2, al più ${c.F.hundred(c.data.three)} oltre 3. Per k fino a 1 non dice niente.`,
    `Chebyshev at k standard deviations: at most ${c.F.hundred(c.data.two)} times out of 100 beyond 2, at most ${c.F.hundred(c.data.three)} beyond 3. For k up to 1 it says nothing.`,
  ]),
  light('b4', [
    'Non si può fare di meglio: ci sono leggi che toccano esattamente i due limiti. Conoscendo solo media e varianza, un limite più stretto sarebbe falso per loro.',
    'You cannot do better: some laws reach the two bounds exactly. Knowing only the mean and the variance, a tighter bound would be false for them.',
  ]),
  spot('b5', ['Toccate il paragrafo che porta alla legge dei grandi numeri.', 'Tap the paragraph that leads to the law of large numbers.'], {
    after: [
      'Questo: la media di n valori ha varianza σ²/n, e Chebyshev dice che si allontana dalla media vera sempre più di rado.',
      'This one: the mean of n values has variance σ²/n, and Chebyshev says it strays from the true mean more and more rarely.',
    ],
  }),
  so([
    'Che un valore grande è raro: oltre a volte la media, al più 1 volta su a. Con anche la varianza, Chebyshev dice di più.',
    'That a large value is rare: beyond a times the mean, at most 1 time in a. With the variance too, Chebyshev says more.',
  ]),
);

const THRESHOLDS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const MASS_END = 10.5;

/** Markov's inequality on the discrete law of the page: the staircase t -> P(X >= t), its area (the mean), the rectangle of the threshold. */
const markovFacts = (cut) => {
  const f = hw.massFacts({ inequality: 'markov', ...hw.MASS_PRESETS.decreasing, a: cut });
  return { cut, exact: f.exact, bound: f.bound, average: f.area, stairs: f.steps };
};

const markovFigure = (c) => {
  const { cut, exact, stairs } = c.data;
  return {
    x0: 0,
    x1: MASS_END,
    y0: 0,
    y1: 1.05,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xName: 't',
    yName: 'P(X ≥ t)',
    polygons: [
      { points: [...stairs, [MASS_END, 0], [0, 0]], color: 0, alpha: 0.12, part: 'area' },
      { points: [[0, 0], [cut, 0], [cut, exact], [0, exact]], color: 1, alpha: 0.32, stroke: 1, width: 1.4, part: 'floor' },
    ],
    curves: [{ points: stairs, color: 0, width: 2, part: 'survival', say: (t, v) => inLang(c, [`P(X ≥ ${c.F.num(t, 1)}) = ${c.F.num(v, 2)}`, `P(X ≥ ${c.F.num(t, 1)}) = ${c.F.num(v, 2)}`]) }],
    markers: [{ x: cut, y: exact, color: 1, radius: 4, part: 'floor', say: () => inLang(c, [`rettangolo: ${c.F.int(cut)} × ${c.F.num(exact, 2)} = ${c.F.num(cut * exact, 2)}`, `rectangle: ${c.F.int(cut)} × ${c.F.num(exact, 2)} = ${c.F.num(cut * exact, 2)}`]) }],
  };
};

const markovFormula = explain(
  ['Sapendo solo la media, quanto è raro un valore grande?', 'Knowing only the mean, how rare is a large value?'],
  {
    pieces: {
      markov: { line: 0 },
      bound: { line: 0, text: 'P(X ≥ a) ≤ E X/a' },
      proof: { line: 1 },
      drop: { line: 1, text: 'Σ_(i: x_i ≥ a) x_i p_i' },
      floor: { line: 1, text: 'a Σ_(i: x_i ≥ a) p_i' },
      chebyshev: { line: 3 },
      chebyshevProof: { line: 4 },
    },
    params: { cut: hw.MASS_PRESETS.decreasing.a },
    controls: (c) => [slider('cut', THRESHOLDS, (a, F) => [`Soglia a = ${F.int(a)}`, `Threshold a = ${F.int(a)}`])(c)],
    data: (p) => markovFacts(p.cut),
    figure: markovFigure,
    label: ['La probabilità di superare ogni soglia per una legge discreta, la sua area, che è la media, e il rettangolo della soglia a', 'The probability of passing each threshold for a discrete law, its area, which is the mean, and the rectangle of the threshold a'],
  },
  tell((c) => [
    `La scala dice, per ogni soglia t, la probabilità di arrivarci. L'area sotto la scala è la media: qui ${c.F.num(c.data.average, 2)}.`,
    `The staircase says, for each threshold t, the probability of reaching it. The area under it is the mean: here ${c.F.num(c.data.average, 2)}.`,
  ]),
  light('floor', (c) => [
    `Il rettangolo ha base a = ${c.F.int(c.data.cut)} e altezza P(X ≥ a) = ${c.F.num(c.data.exact, 2)}. Sta sotto la scala, quindi la sua area non supera la media: è tutta la dimostrazione.`,
    `The rectangle has base a = ${c.F.int(c.data.cut)} and height P(X ≥ a) = ${c.F.num(c.data.exact, 2)}. It lies under the staircase, so its area is at most the mean: that is the whole proof.`,
  ]),
  move('cut', (p, c, start) => p.cut !== start.cut, ['Spostate la soglia a: il rettangolo cambia, ma resta sempre sotto la scala.', 'Move the threshold a: the rectangle changes, but it always stays under the staircase.'], {
    after: (c) => (c.data.bound >= 1
      ? [
        `Con a = ${c.F.int(c.data.cut)} la probabilità vera è ${c.F.num(c.data.exact, 2)}, e Markov dà E X/a = ${c.F.num(c.data.bound, 2)}: più di 1, quindi non dice niente. Diventa utile con soglie oltre la media.`,
        `With a = ${c.F.int(c.data.cut)} the true probability is ${c.F.num(c.data.exact, 2)}, and Markov gives E X/a = ${c.F.num(c.data.bound, 2)}: more than 1, so it says nothing. It becomes useful with thresholds beyond the mean.`,
      ]
      : [
        `Con a = ${c.F.int(c.data.cut)} la probabilità vera è ${c.F.num(c.data.exact, 2)}, e Markov promette al più ${c.F.num(c.data.bound, 2)}: il limite tiene sempre, a volte largo.`,
        `With a = ${c.F.int(c.data.cut)} the true probability is ${c.F.num(c.data.exact, 2)}, and Markov promises at most ${c.F.num(c.data.bound, 2)}: the bound always holds, sometimes loosely.`,
      ]),
  }),
  light('drop', [
    'Nella dimostrazione si buttano via i valori sotto a: si toglie qualcosa che non è negativo, ed è qui che serve X ≥ 0.',
    'In the proof the values below a are thrown away: something that is not negative is taken off, and this is where X ≥ 0 is needed.',
  ]),
  pick(
    ['Che cosa bisogna conoscere per usare Chebyshev?', 'What do you need to know to use Chebyshev?'],
    [
      [['La media e la varianza', 'The mean and the variance'], true, ['Chebyshev limita quanto ci si allontana dalla media, e la varianza dice quanto ci si allontana di solito.', 'Chebyshev bounds how far you stray from the mean, and the variance says how far you usually stray.']],
      [['Solo la media', 'Only the mean'], false, ['Quella basta a Markov. Chebyshev vuole anche la varianza, e in cambio vale anche per valori negativi.', 'That is enough for Markov. Chebyshev also wants the variance, and in exchange it holds for negative values too.']],
      [['Tutta la legge', 'The whole law'], false, ['Non serve, ed è il bello: media e varianza bastano, qualunque sia la legge.', 'It is not needed, and that is the beauty of it: mean and variance are enough, whatever the law.']],
    ],
    { hide: 'chebyshev' },
  ),
  spot('chebyshevProof', ['Toccate la riga in cui Chebyshev diventa Markov.', 'Tap the line where Chebyshev becomes Markov.'], {
    after: [
      'Questa: Chebyshev è Markov applicata alla distanza dalla media al quadrato, che non è mai negativa e ha per media la varianza.',
      'This one: Chebyshev is Markov applied to the squared distance from the mean, which is never negative and has the variance as its mean.',
    ],
  }),
  so([
    'Al più E X/a: un valore 10 volte la media capita al più 1 volta su 10, qualunque sia la legge, purché non negativa.',
    'At most E X/a: a value 10 times the mean happens at most 1 time in 10, whatever the law, as long as it is not negative.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.11 Le leggi continue, e la dimostrazione per ogni legge
// ---------------------------------------------------------------------------

/** How much Chebyshev wastes at 5 standard deviations: its bound over the true probability, for a normal law and for the Pareto law of the page. */
const wasteFacts = once(() => {
  const k = 5;
  const pareto = hw.DENSITIES.pareto;
  return {
    k,
    cheb: hw.chebyshevBound(k),
    normal: hw.chebyshevBound(k) / hw.normalTwoSided(k).p,
    pareto: hw.chebyshevBound(k) / hw.densityBeyond(pareto, k * Math.sqrt(pareto.variance)),
  };
});

const continuousSection = explain(
  ['La stessa disuguaglianza vale per ogni legge?', 'Does the same inequality hold for every law?'],
  { pieces: blocks(4), data: wasteFacts },
  light('b1', [
    'Con una densità le somme diventano integrali, e la dimostrazione resta la stessa: si butta via una parte, poi si mette a al posto di x.',
    'With a density the sums become integrals, and the proof stays the same: part of it is thrown away, then a is put in place of x.',
  ]),
  light('b2', [
    'L\'ultima riga vale per tutto: una variabile che vale a quando X arriva ad a, e 0 altrimenti, non supera mai X. Discreta, continua o mista.',
    'The last line holds for everything: a variable worth a when X reaches a, and 0 otherwise, never exceeds X. Discrete, continuous or mixed.',
  ]),
  pick(
    (c) => [`A ${c.F.int(c.data.k)} deviazioni standard, per quale legge Chebyshev spreca di più?`, `At ${c.F.int(c.data.k)} standard deviations, for which law does Chebyshev waste most?`],
    [
      [['La normale, con le code leggere', 'The normal one, with light tails'], true, (c) => [
        `Per la normale il limite è ${c.F.int(c.data.normal)} volte la probabilità vera, per la Pareto della pagina ${c.F.fold(c.data.pareto)} volte. Deve valere anche per le code pesanti.`,
        `For the normal law the bound is ${c.F.int(c.data.normal)} times the true probability, for the Pareto law of the page ${c.F.fold(c.data.pareto)} times. It must hold for heavy tails too.`,
      ]],
      [['La Pareto, con le code pesanti', 'The Pareto one, with heavy tails'], false, (c) => [
        `Al contrario: con le code pesanti il limite è più vicino al vero, ${c.F.fold(c.data.pareto)} volte. Con la normale è ${c.F.int(c.data.normal)} volte.`,
        `The other way round: with heavy tails the bound is closer to the truth, ${c.F.fold(c.data.pareto)} times. With the normal law it is ${c.F.int(c.data.normal)} times.`,
      ]],
      [['Spreca uguale per tutte', 'It wastes the same for all'], false, (c) => [
        `Il limite è sempre lo stesso, 1/${c.F.int(c.data.k * c.data.k)}, ma la probabilità vera cambia molto da legge a legge.`,
        `The bound is always the same, 1/${c.F.int(c.data.k * c.data.k)}, but the true probability changes a lot from law to law.`,
      ]],
    ],
    { hide: 'b3' },
  ),
  so([
    'Sì: a 1{X ≥ a} ≤ X vale punto per punto, e la media lo conserva. Il prezzo è che il limite resta largo per le leggi con code leggere.',
    'Yes: a 1{X ≥ a} ≤ X holds point by point, and the mean keeps it. The price is that the bound stays loose for laws with light tails.',
  ]),
);

const CUTS = Object.freeze([0.5, 1, 1.5, 2, 2.5, 3, 4]);
const STEP_END = 5;

const indicatorFigure = (c) => {
  const cut = c.params.cut;
  return {
    x0: 0,
    x1: STEP_END,
    y0: 0,
    y1: STEP_END,
    aspect: [0.5, 0.8],
    xTicks: [0, 1, 2, 3, 4, 5],
    yTicks: [0, 1, 2, 3, 4, 5],
    xName: inLang(c, ['valore di X', 'value of X']),
    polygons: [{ points: [[cut, cut], [STEP_END, STEP_END], [STEP_END, cut]], color: 2, alpha: 0.14, part: 'gap' }],
    curves: [
      { points: [[0, 0], [STEP_END, STEP_END]], color: 0, width: 2, part: 'line', say: (x) => inLang(c, [`X = ${c.F.num(x, 2)}`, `X = ${c.F.num(x, 2)}`]) },
      { points: [[0, 0], [cut, 0], [cut, cut], [STEP_END, cut]], color: 1, width: 2.6, part: 'indicator', say: (x, v) => inLang(c, [`il gradino vale ${c.F.plain(v)}`, `the step is worth ${c.F.plain(v)}`]) },
    ],
  };
};

const indicatorFormula = explain(
  ['Perché la disuguaglianza di Markov vale per ogni legge?', 'Why does Markov\'s inequality hold for every law?'],
  {
    pieces: {
      markov: { line: 0 },
      chebyshev: { line: 1 },
      every: { line: 3 },
      indicator: { line: 3, text: 'a 1{X ≥ a} ≤ X' },
      averaged: { line: 3, text: 'a P(X ≥ a) ≤ E X' },
    },
    params: { cut: 2 },
    controls: (c) => [slider('cut', CUTS, (a, F) => [`Soglia a = ${F.plain(a)}`, `Threshold a = ${F.plain(a)}`])(c)],
    figure: indicatorFigure,
    label: ['La retta y = X e il gradino che vale a da X = a in poi: il gradino non la supera mai', 'The line y = X and the step worth a from X = a on: the step never goes above it'],
  },
  light('markov', [
    'Con una densità le somme diventano integrali. I due passaggi sono gli stessi del caso discreto: si butta via una parte, poi si mette a al posto di x.',
    'With a density the sums become integrals. The two moves are the same as in the discrete case: part is thrown away, then a is put in place of x.',
  ]),
  light('indicator', [
    'Il gradino vale 0 finché X non arriva ad a, poi vale a. La retta è X stessa. Il gradino sta sempre sotto, o tocca.',
    'The step is worth 0 until X reaches a, then it is worth a. The line is X itself. The step is always below it, or touching.',
  ]),
  move('cut', (p, c, start) => p.cut !== start.cut, ['Spostate la soglia a e guardate se il gradino supera mai la retta.', 'Move the threshold a and see whether the step ever goes above the line.'], {
    after: ['Mai: prima di a vale 0, che non supera X; dopo vale a, che non supera X, perché X ha già raggiunto a.', 'Never: before a it is worth 0, which is not above X; after, it is worth a, which is not above X, because X has already reached a.'],
  }),
  pick(
    ['Che cosa serve per arrivare all\'ultima disuguaglianza?', 'What is needed to get to the last inequality?'],
    [
      [['Fare la media dei due lati', 'Taking the mean of both sides'], true, ['La media conserva le disuguaglianze: quella del gradino è a P(X ≥ a), quella di X è E X. Niente densità, niente elenco di valori.', 'The mean keeps inequalities: the one of the step is a P(X ≥ a), the one of X is E X. No density, no list of values.']],
      [['Una densità', 'A density'], false, ['Non serve: il gradino sta sotto la retta punto per punto, qualunque sia la legge di X.', 'It is not needed: the step lies under the line point by point, whatever the law of X.']],
      [['Che X sia normale', 'That X is normal'], false, ['Serve solo che X non sia mai negativa. Per il resto, ogni legge va bene.', 'It only needs X never to be negative. Apart from that, every law will do.']],
    ],
    { hide: 'averaged' },
  ),
  so([
    'Perché a 1{X ≥ a} ≤ X vale punto per punto, e la media conserva le disuguaglianze: non servono densità né elenchi di valori.',
    'Because a 1{X ≥ a} ≤ X holds point by point, and the mean keeps inequalities: no density or list of values is needed.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.12 Disuguaglianze piu' strette, e la soglia di un allarme
// ---------------------------------------------------------------------------

/** The share of alarms the rules promise, the days of the second year, and the rules that keep the promise. */
const alarmNumbers = once(() => {
  const a = hw.alarmFacts(hw.ALARM_DEFAULT);
  const promise = Math.floor(a.alpha * a.laterDays);
  return { share: a.alpha, days: a.laterDays, promise, kept: a.rows.filter((r) => r.later <= promise).length, rules: a.rows.length };
});

/** At 3 standard deviations, and for a promise of 1%: what each assumption gives. */
const tighterFacts = once(() => ({
  k: 3,
  cheb: hw.chebyshevBound(3),
  peak: hw.unimodalBound(3),
  normal: hw.normalTwoSided(3).p,
}));

const tighterSection = explain(
  ['Si può promettere di più sapendo di più?', 'Can you promise more if you know more?'],
  { pieces: blocks(5), data: tighterFacts },
  light('b0', [
    'Più si sa della legge (che conta un lato solo, che ha un picco solo, che è normale), più stretto è il limite che si può promettere.',
    'The more you know about the law (that only one side counts, that it has a single peak, that it is normal), the tighter the bound you can promise.',
  ]),
  light('b2', (c) => [
    `A ${c.F.int(c.data.k)} deviazioni standard: Chebyshev promette al più ${c.F.num(c.data.cheb, 3)}, un solo picco ${c.F.sig3(c.data.peak)}, la legge normale ${c.F.sig3(c.data.normal)}.`,
    `At ${c.F.int(c.data.k)} standard deviations: Chebyshev promises at most ${c.F.num(c.data.cheb, 3)}, a single peak ${c.F.sig3(c.data.peak)}, the normal law ${c.F.sig3(c.data.normal)}.`,
  ]),
  light('b3', [
    'La tabella mette le regole alla prova su un allarme vero: le soglie si imparano dal primo anno, gli allarmi si contano nel secondo.',
    'The table puts the rules to the test on a real alarm: the thresholds are learnt from the first year, the alarms counted in the second.',
  ]),
  spot('b4', ['Toccate il paragrafo che dice perché le regole strette mancano la promessa.', 'Tap the paragraph that says why the tight rules miss their promise.'], {
    after: [
      'Questo: il secondo anno non segue la legge del primo. Le disuguaglianze valgono per ogni legge, ma la legge deve restare la stessa.',
      'This one: the second year does not follow the law of the first. The inequalities hold for every law, but the law must stay the same.',
    ],
  }),
  so([
    'Sì: chi assume di più può promettere di più. Ma la promessa vale solo se l\'ipotesi è vera, e se la legge non cambia.',
    'Yes: who assumes more can promise more. But the promise holds only if the assumption is true, and if the law does not change.',
  ]),
);

const KS = Object.freeze([1.5, 2, 2.5, 3, 4, 5]);
const K_END = 5;

const boundsFigure = (c) => {
  const k = c.params.k;
  const curve = (f) => along((x) => Math.log10(f(x)), 1, K_END, 100);
  const at = (pair, f) => (x) => inLang(c, [`${pair[0]}, k = ${c.F.num(x, 2)}: ${c.F.sig3(f(x))}`, `${pair[1]}, k = ${c.F.num(x, 2)}: ${c.F.sig3(f(x))}`]);
  const rules = [
    { f: hw.chebyshevBound, color: 6, part: 'chebyshevLine', dashed: true, words: ['Chebyshev', 'Chebyshev'] },
    { f: hw.cantelliBound, color: 3, part: 'cantelli', words: ['Cantelli', 'Cantelli'] },
    { f: hw.unimodalBound, color: 4, part: 'vp', words: ['un solo picco', 'a single peak'] },
    { f: hw.chernoffNormal, color: 1, part: 'chernoff', words: ['Chernoff, normale', 'Chernoff, normal'] },
    { f: (x) => hw.normalTwoSided(x).p, color: 0, part: 'normal', words: ['normale, il vero', 'normal, the truth'] },
  ];
  return {
    x0: 1,
    x1: K_END,
    y0: -7,
    y1: 0.2,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [-6, -4, -2, 0],
    yFormat: power(c.F),
    xName: inLang(c, ['k deviazioni standard', 'k standard deviations']),
    lines: [{ a: k, b: 0, along: 'y', color: 6, width: 1, dashed: true, part: 'here' }],
    curves: rules.map((r) => ({ points: curve(r.f), color: r.color, width: r.part === 'normal' ? 2.4 : 1.8, dashed: !!r.dashed, part: r.part, say: at(r.words, r.f) })),
    markers: rules.map((r) => ({ x: k, y: Math.log10(r.f(k)), color: r.color, radius: 3.5, part: r.part, say: () => at(r.words, r.f)(k) })),
  };
};

const boundsFormula = explain(
  ['Quanto si guadagna sapendo qualcosa di più sulla legge?', 'How much do you gain by knowing more about the law?'],
  {
    pieces: { cantelli: { line: 0 }, chernoff: { lines: [1, 2] }, gauss: { line: 3 }, vp: { line: 4 } },
    params: { k: 3 },
    controls: (c) => [slider('k', KS, (k, F) => [`Deviazioni standard: k = ${F.plain(k)}`, `Standard deviations: k = ${F.plain(k)}`])(c)],
    data: (p) => ({ k: p.k, cheb: hw.chebyshevBound(p.k), cantelli: hw.cantelliBound(p.k), peak: hw.unimodalBound(p.k), chernoff: hw.chernoffNormal(p.k), normal: hw.normalTwoSided(p.k).p }),
    figure: boundsFigure,
    label: ['I limiti alla probabilità di finire a k deviazioni standard dalla media, da Chebyshev alla legge normale, su scala logaritmica', 'The bounds on the probability of ending k standard deviations from the mean, from Chebyshev to the normal law, on a logarithmic scale'],
  },
  tell([
    'Ogni curva è un limite alla probabilità di finire a k deviazioni standard dalla media: più in basso, più è stretto. La scala è logaritmica: ogni tacca è 100 volte.',
    'Each curve is a bound on the probability of ending k standard deviations from the mean: the lower, the tighter. The scale is logarithmic: each tick is 100 times.',
  ]),
  light('cantelli', (c) => [
    `Cantelli conta un lato solo, per esempio solo i valori troppo alti. A k = ${c.F.plain(c.data.k)} dà ${c.F.sig3(c.data.cantelli)}, contro ${c.F.sig3(c.data.cheb)} di Chebyshev, la curva grigia.`,
    `Cantelli counts one side only, say only the values that are too high. At k = ${c.F.plain(c.data.k)} it gives ${c.F.sig3(c.data.cantelli)}, against ${c.F.sig3(c.data.cheb)} for Chebyshev, the grey curve.`,
  ]),
  light(['gauss', 'vp'], [
    'Se la legge ha un picco solo, il limite scende a 4/9 di quello di Chebyshev, da k = √(8/3) in su. Gauss lo dimostrò intorno al picco, Vysochanskij e Petunin intorno alla media.',
    'If the law has a single peak, the bound falls to 4/9 of Chebyshev\'s, from k = √(8/3) on. Gauss proved it around the peak, Vysochanskij and Petunin around the mean.',
  ]),
  light(['chernoff', 'normal'], [
    'Se la legge è normale, Chernoff dà e^(-k²/2), che scende molto più in fretta. La curva più in basso è la probabilità vera.',
    'If the law is normal, Chernoff gives e^(-k²/2), which falls much faster. The lowest curve is the true probability.',
  ]),
  move('k', (p) => p.k >= 5, (c) => [`Portate k a ${c.F.int(5)} e confrontate i limiti.`, `Take k to ${c.F.int(5)} and compare the bounds.`], {
    after: (c) => [
      `A k = ${c.F.plain(c.data.k)}: Chebyshev ${c.F.sig3(c.data.cheb)}, un solo picco ${c.F.sig3(c.data.peak)}, Chernoff ${c.F.sig3(c.data.chernoff)}, la normale vera ${c.F.sig3(c.data.normal)}. Più si assume, più si scende.`,
      `At k = ${c.F.plain(c.data.k)}: Chebyshev ${c.F.sig3(c.data.cheb)}, a single peak ${c.F.sig3(c.data.peak)}, Chernoff ${c.F.sig3(c.data.chernoff)}, the true normal ${c.F.sig3(c.data.normal)}. The more you assume, the lower you go.`,
    ],
  }),
  pick(
    ['Da dove vengono Cantelli e Chernoff?', 'Where do Cantelli and Chernoff come from?'],
    [
      [['Sono ancora Markov', 'They are Markov again'], true, ['Markov applicata a (X - μ + u)² per Cantelli, a e^(sX) per Chernoff, scegliendo il u o il s migliore.', 'Markov applied to (X - μ + u)² for Cantelli, to e^(sX) for Chernoff, choosing the best u or s.']],
      [['Da conti sulla legge normale', 'From sums on the normal law'], false, ['Solo l\'ultima riga di Chernoff usa la normale. Il metodo vale per ogni legge: è Markov su una funzione ben scelta.', 'Only the last line of Chernoff uses the normal law. The method holds for every law: it is Markov on a well chosen function.']],
      [['Da simulazioni', 'From simulations'], false, ['Sono dimostrazioni, e valgono esattamente. Vengono da Markov, applicata a una funzione ben scelta di X.', 'They are proofs, and they hold exactly. They come from Markov, applied to a well chosen function of X.']],
    ],
  ),
  so([
    'Molto: da 1/k² a e^(-k²/2). Ma il limite stretto vale solo se l\'ipotesi è vera, e una legge con un solo picco o normale va controllata.',
    'A lot: from 1/k² to e^(-k²/2). But the tight bound holds only if the assumption is true, and a single peak or a normal law must be checked.',
  ]),
);

const alarmTable = explain(
  ['Quale soglia d\'allarme mantiene la promessa?', 'Which alarm threshold keeps its promise?'],
  {
    pieces: {
      prudent: { rows: [0, 1, 2, 3] },
      models: { rows: [4, 5, 6] },
      tight: { rows: [5, 6] },
      threshold: { col: 1 },
      alarms: { col: 2 },
    },
    data: alarmNumbers,
  },
  tell((c) => [
    `Ogni regola sceglie una soglia dai giorni del primo anno, promettendo allarmi al più ${c.F.hundred(c.data.share)} volte su 100: ${c.F.int(c.data.promise)} sui ${c.F.int(c.data.days)} giorni del secondo.`,
    `Each rule picks a threshold from the days of the first year, promising alarms at most ${c.F.hundred(c.data.share)} times out of 100: ${c.F.int(c.data.promise)} in the ${c.F.int(c.data.days)} days of the second.`,
  ]),
  light('prudent', [
    'Le prime quattro valgono per ogni legge, o quasi: usano solo la media e la deviazione standard. Le soglie sono altissime.',
    'The first four hold for every law, or almost: they use only the mean and the standard deviation. The thresholds are very high.',
  ]),
  pick(
    (c) => [`Quante regole mantengono la promessa, al più ${c.F.int(c.data.promise)} allarmi?`, `How many rules keep the promise, at most ${c.F.int(c.data.promise)} alarms?`],
    [
      [(c) => [`${c.F.int(c.data.kept)} su ${c.F.int(c.data.rules)}`, `${c.F.int(c.data.kept)} out of ${c.F.int(c.data.rules)}`], true, ['Le quattro prudenti non suonano mai, la normale suona poco. Le due che si fidano di più della forma dei dati suonano troppo.', 'The four prudent ones never go off, the normal one rarely. The two that trust the shape of the data most go off too often.']],
      [(c) => [`Tutte e ${c.F.int(c.data.rules)}`, `All ${c.F.int(c.data.rules)}`], false, ['Le ultime due suonano molto più del promesso, perché il secondo anno non somiglia al primo.', 'The last two go off far more than promised, because the second year does not look like the first.']],
      [['Nessuna', 'None'], false, ['Le prudenti la mantengono, ma solo perché non suonano mai: una promessa facile da mantenere.', 'The prudent ones keep it, but only because they never go off: an easy promise to keep.']],
    ],
    { hide: 'alarms' },
  ),
  light('tight', [
    'Le regole strette mancano la promessa: il secondo anno non segue la legge del primo, e le loro soglie sono troppo basse per lui.',
    'The tight rules miss the promise: the second year does not follow the law of the first, and their thresholds are too low for it.',
  ]),
  so([
    'Quelle prudenti, a prezzo di non suonare quasi mai. Le disuguaglianze valgono per ogni legge, ma la legge deve restare la stessa.',
    'The prudent ones, at the price of hardly ever going off. The inequalities hold for every law, but the law must stay the same.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina, al posto dei loro testi
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-brownian': brownianSection,
  'th-brownian/formula-1': loopFormula,
  'th-gbm': gbmSection,
  'th-gbm/formula-1': logFormula,
  'th-gbm/formula-2': lawFormula,
  'th-ou': ouSection,
  'th-ou/formula-1': ouFormula,
  'th-compare': compareSection,
  'th-compare/table-1': compareTable,
  'th-steps': stepsSection,
  'th-recognize': recognizeSection,
  'th-series': seriesSection,
  'th-series/table-1': seriesTable,
  'th-multinomial': multinomialSection,
  'th-multinomial/formula-1': multinomialFormula,
  'th-distance': distanceSection,
  'th-distance/formula-1': distanceFormula,
  'th-markov': markovSection,
  'th-markov/formula-1': markovFormula,
  'th-continuous': continuousSection,
  'th-continuous/formula-1': indicatorFormula,
  'th-tighter': tighterSection,
  'th-tighter/formula-1': boundsFormula,
  'th-tighter/table-1': alarmTable,
});

export default GUIDES;
