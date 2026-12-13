// src/pages/statistics/theory/guides/homework7.js
// Le guide della teoria dell'Homework #7, per chi non conosce la statistica:
// di ogni sezione e riquadro di formule la domanda a cui risponde, e pochi
// passi con parole di tutti i giorni (chartkit/kitSteps.js, explain). La
// chiave e' il posto del testo: 'sezione' e 'sezione/formula-1', contati
// dentro la sezione (TheoryPage.jsx). I pezzi di una formula si trovano dal
// loro testo, uguale nelle due lingue o scritto in tutte e due; quelli di una
// sezione dai blocchi. I piccoli grafici disegnano quello che dice la
// formula, con le parti chiamate come i suoi pezzi, cosi' che si accendono
// insieme; i loro comandi esistono solo nella guida. I numeri vengono dalla
// libreria dell'homework, con i valori iniziali della pagina (falsi allarmi
// al 3%, banda di un punto, seme 2026): nessuno e' scritto a mano. La
// libreria porta con se' gli SMS e NSL-KDD: la pagina carica queste guide
// dopo di se' (Theory7.jsx).
import * as hw from '../../hw7/homework7.js';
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

/** Points of a curve from x0 to x1. */
const along = (f, x0, x1, steps = 120) => Array.from({ length: steps + 1 }, (_, i) => {
  const x = x0 + ((x1 - x0) * i) / steps;
  return [x, f(x)];
});

/** What f gives for a key, computed the first time that key is asked for. */
const byKey = (f) => {
  const seen = new Map();
  return (key) => {
    if (!seen.has(key)) seen.set(key, f(key));
    return seen.get(key);
  };
};

/** What a function without arguments gives, computed the first time it is asked for. */
const once = (f) => {
  const value = byKey(() => f());
  return () => value(0);
};

/** A tick of a logarithmic axis: 10^v written as a whole number. */
const powerOfTen = (c) => (v) => c.F.int(Math.round(10 ** v));

/** The false alarms of the page: a rate of 3% and a band of one point around it. */
const RATE = hw.FALSE_ALARMS.rate;
const BAND = hw.FALSE_ALARMS.epsilon;

// ---------------------------------------------------------------------------
// 1.1 Le quattro forme di convergenza
// ---------------------------------------------------------------------------

const modesSection = explain(
  ['Che cosa vuol dire che X_n si avvicina a X?', 'What does it mean that X_n gets close to X?'],
  { pieces: blocks(3) },
  light('b0', [
    'Quattro modi di dire che una successione di variabili casuali si avvicina a un limite: si guardano le probabilità, i cammini interi, le distanze medie, o solo le leggi.',
    'Four ways of saying that a sequence of random variables gets close to a limit: looking at probabilities, at whole paths, at mean distances, or only at the laws.',
  ]),
  pick(
    ['Quale forma guarda solo le leggi, non le variabili?', 'Which mode looks only at the laws, not the variables?'],
    [
      [['In distribuzione', 'In distribution'], true, ['Si avvicinano solo le leggi: le variabili non devono neanche vivere sullo stesso spazio.', 'Only the laws get close: the variables do not even have to live on the same space.']],
      [['Quasi certa', 'Almost sure'], false, ['Quella guarda i cammini interi, ω per ω: è la più esigente.', 'That one looks at whole paths, ω by ω: it is the most demanding.']],
      [['In probabilità', 'In probability'], false, ['Quella guarda la distanza fra X_n e X, un n alla volta: servono le variabili, non solo le leggi.', 'That one looks at the distance between X_n and X, one n at a time: it needs the variables, not only the laws.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'In probabilità guarda un n alla volta; quasi certa il cammino intero, che prima o poi resta vicino per sempre; in media quadratica sente anche gli scarti rari ma enormi.',
    'In probability looks at one n at a time; almost sure at the whole path, which sooner or later stays close for good; in mean square it also feels rare but huge deviations.',
  ]),
  so([
    'Quattro cose diverse: che gli scarti diventino improbabili, che il cammino si fermi, che la distanza media vada a 0, o che le leggi si somiglino.',
    'Four different things: that deviations become unlikely, that the path settles, that the mean distance goes to 0, or that the laws look alike.',
  ]),
);

/** Four sequences of the page that go to 0 (hw.sequenceFacts): their exact numbers at every n from 1 to 1,000. */
const SEQUENCE_KEYS = Object.freeze(['bern1', 'bern2', 'typewriter', 'spike']);
const SEQUENCE_NAMES = Object.freeze([
  ['Bernoulli(1/n)', 'Bernoulli(1/n)'],
  ['Bernoulli(1/n²)', 'Bernoulli(1/n²)'],
  ['la macchina da scrivere', 'the typewriter'],
  ['la punta n · 1{U < 1/n}', 'the spike n · 1{U < 1/n}'],
]);
const SEQUENCE_TOP = 1.05;
const LAST_N = 1000;

const sequenceCurves = byKey((which) => {
  const key = SEQUENCE_KEYS[which];
  const rows = hw.SEQUENCE_POINTS.map((n) => [Math.log10(n), hw.sequenceFacts(key, n)]);
  const last = hw.sequenceFacts(key, LAST_N);
  return {
    which,
    nowLine: rows.map(([x, f]) => [x, f.deviation]),
    laterLine: rows.map(([x, f]) => [x, f.afterwards]),
    squareLine: rows.map(([x, f]) => [x, Math.min(f.l2, SEQUENCE_TOP)]),
    now: last.deviation,
    later: last.afterwards,
    square: last.l2,
  };
});

const sequenceFigure = (c) => ({
  x0: 0,
  x1: 3,
  y0: 0,
  y1: SEQUENCE_TOP,
  xTicks: [0, 1, 2, 3],
  yTicks: [0, 0.5, 1],
  xFormat: powerOfTen(c),
  xName: 'n',
  yName: inLang(c, ['probabilità', 'probability']),
  curves: [
    { points: c.data.squareLine, color: 2, width: 1.8, dashed: true, part: 'square' },
    { points: c.data.laterLine, color: 1, width: 2, part: 'sure' },
    { points: c.data.nowLine, color: 0, width: 2, part: 'probability' },
  ],
});

const modesFormula = explain(
  ['Quattro sensi di "si avvicina": che cosa guarda ognuno?', 'Four senses of "gets close": what does each look at?'],
  {
    pieces: { probability: { line: 0 }, sure: { line: 1 }, square: { line: 2 }, law: { line: 3 } },
    params: { which: 0 },
    controls: (c) => [slider('which', [0, 1, 2, 3], (v) => [`Successione: ${SEQUENCE_NAMES[v][0]}`, `Sequence: ${SEQUENCE_NAMES[v][1]}`])(c)],
    data: (p) => sequenceCurves(p.which),
    figure: sequenceFigure,
    label: ['Per una successione che va a 0: la probabilità di uno scarto adesso, quella di un altro scarto più avanti, e la media quadratica', 'For a sequence going to 0: the probability of a deviation now, that of another deviation later, and the mean square'],
  },
  tell([
    'Una successione che va a 0, e tre numeri al crescere di n: la probabilità di uno scarto adesso, quella di un altro scarto più avanti, e la distanza quadratica media.',
    'A sequence going to 0, and three numbers as n grows: the probability of a deviation now, that of another deviation later, and the mean squared distance.',
  ]),
  light('probability', (c) => [
    `In probabilità guarda la curva blu, la probabilità di uno scarto oltre ε al passo n: deve andare a 0. A n = 1.000 vale ${c.F.sig(c.data.now, 2)}.`,
    `In probability looks at the blue curve, the probability of a deviation beyond ε at step n: it must go to 0. At n = 1,000 it is ${c.F.sig(c.data.now, 2)}.`,
  ]),
  light('sure', (c) => [
    `Quasi certa guarda la rossa, la probabilità di un altro scarto dopo n: anche lei deve andare a 0. Qui a n = 1.000 vale ${c.F.sig(c.data.later, 2)}.`,
    `Almost sure looks at the red one, the probability of another deviation after n: it too must go to 0. Here at n = 1,000 it is ${c.F.sig(c.data.later, 2)}.`,
  ]),
  pick(
    ['Bernoulli(1/n): la rossa resta a 1. Converge quasi certamente?', 'Bernoulli(1/n): the red one stays at 1. Almost surely?'],
    [
      [['No', 'No'], true, ['Gli scarti tornano per sempre: la somma di 1/n è infinita, e per il secondo lemma di Borel-Cantelli succedono infinite volte.', 'The deviations come back for ever: the sum of 1/n is infinite, and by the second Borel-Cantelli lemma they happen infinitely often.']],
      [['Sì', 'Yes'], false, ['La blu va a 0, ma la rossa resta a 1: un altro scarto arriva sempre. In probabilità sì, quasi certamente no.', 'The blue one goes to 0, but the red one stays at 1: another deviation always comes. In probability yes, almost surely no.']],
      [['Dipende da ε', 'It depends on ε'], false, ['Per ogni ε piccolo la risposta è la stessa: gli scarti tornano infinite volte.', 'For every small ε the answer is the same: the deviations come back infinitely often.']],
    ],
  ),
  move('which', (p) => p.which === 1, ['Scegliete la successione Bernoulli(1/n²).', 'Choose the sequence Bernoulli(1/n²).'], {
    after: (c) => [
      `Con 1/n² anche la rossa va a 0 (${c.F.sig(c.data.later, 2)} a n = 1.000): la somma delle probabilità è finita, gli scarti finiscono, e la convergenza è quasi certa.`,
      `With 1/n² the red one goes to 0 too (${c.F.sig(c.data.later, 2)} at n = 1,000): the sum of the probabilities is finite, the deviations end, and the convergence is almost sure.`,
    ],
  }),
  light('square', (c) => [
    `In media quadratica guarda la tratteggiata, E[(X_n - X)²], che sente anche gli scarti rari ma enormi: qui a n = 1.000 vale ${c.F.sig(c.data.square, 2)}. Per la punta vale n, e non va a 0.`,
    `In mean square looks at the dashed one, E[(X_n - X)²], which also feels rare but huge deviations: here at n = 1,000 it is ${c.F.sig(c.data.square, 2)}. For the spike it is n, and does not go to 0.`,
  ]),
  so([
    'In probabilità lo scarto di adesso, quasi certa quelli di tutto il futuro, in media quadratica la distanza media, in distribuzione solo le leggi.',
    'In probability the deviation of now, almost sure those of the whole future, in mean square the mean distance, in distribution only the laws.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 Come sono legate: implicazioni e controesempi
// ---------------------------------------------------------------------------

const implicationsSection = explain(
  ['Quale convergenza implica quale?', 'Which convergence implies which?'],
  { pieces: blocks(4) },
  light('b0', [
    'Le frecce che valgono: quasi certa e in media quadratica implicano in probabilità, che a sua volta implica in distribuzione.',
    'The arrows that hold: almost sure and in mean square imply in probability, which in turn implies in distribution.',
  ]),
  pick(
    ['In probabilità implica quasi certa?', 'Does in probability imply almost sure?'],
    [
      [['No', 'No'], true, ['Bernoulli(1/n) e la macchina da scrivere vanno a 0 in probabilità, ma i loro scarti tornano per sempre.', 'Bernoulli(1/n) and the typewriter go to 0 in probability, but their deviations come back for ever.']],
      [['Sì', 'Yes'], false, ['La freccia va solo nell\'altro verso: quasi certa implica in probabilità, non il contrario.', 'The arrow goes only the other way: almost sure implies in probability, not the converse.']],
      [['Solo con variabili indipendenti', 'Only with independent variables'], false, ['La macchina da scrivere non ha bisogno di indipendenza, e la freccia fallisce lo stesso.', 'The typewriter needs no independence, and the arrow fails all the same.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Ogni freccia che manca ha il suo controesempio: Bernoulli(1/n), la macchina da scrivere, la punta e (-1)^n Z.',
    'Every missing arrow has its counterexample: Bernoulli(1/n), the typewriter, the spike and (-1)^n Z.',
  ]),
  spot('b3', ['Toccate il paragrafo con i due mezzi inversi.', 'Tap the paragraph with the two partial converses.'], {
    after: [
      'Questo: da una successione in probabilità si estrae sempre una sottosuccessione quasi certa, e in probabilità con l\'integrabilità uniforme dà la media quadratica.',
      'This one: from a sequence in probability an almost sure subsequence can always be extracted, and in probability with uniform integrability gives mean square.',
    ],
  }),
  so([
    'Quasi certa e in media quadratica implicano in probabilità, che implica in distribuzione; le altre frecce falliscono, ognuna con un controesempio.',
    'Almost sure and in mean square imply in probability, which implies in distribution; the other arrows fail, each with a counterexample.',
  ]),
);

/** The four modes as boxes on a plane, with the arrows that hold. */
const MODE_NAMES = Object.freeze({
  sure: ['quasi certa', 'almost sure'],
  square: ['in media quadratica', 'in mean square'],
  probability: ['in probabilità', 'in probability'],
  law: ['in distribuzione', 'in distribution'],
});

const arrowsFigure = (c) => ({
  x0: 0,
  x1: 6,
  y0: 0,
  y1: 2,
  aspect: [0.36, 0.56],
  xTicks: [],
  yTicks: [],
  arrows: [
    { from: [1.3, 1.55], to: [2.55, 1.1], color: 0, width: 2, part: 'chain' },
    { from: [3.55, 1], to: [4.45, 1], color: 0, width: 2, part: 'chain' },
    { from: [1.3, 0.45], to: [2.55, 0.9], color: 2, width: 2, part: 'chebyshev' },
    { from: [4.45, 0.62], to: [3.55, 0.62], color: 1, width: 1.5, dashed: true, part: 'constant' },
  ],
  texts: [
    { x: 0.9, y: 1.7, text: inLang(c, MODE_NAMES.sure), color: 0, bold: true, align: 'center' },
    { x: 0.9, y: 0.3, text: inLang(c, MODE_NAMES.square), color: 2, bold: true, align: 'center' },
    { x: 3.05, y: 1, text: inLang(c, MODE_NAMES.probability), color: 0, bold: true, align: 'center' },
    { x: 5.1, y: 1, text: inLang(c, MODE_NAMES.law), color: 0, bold: true, align: 'center' },
    { x: 4, y: 0.62, text: inLang(c, ['a una costante', 'to a constant']), color: 1, dy: 14, align: 'center', part: 'constant' },
  ],
});

const implicationsFormula = explain(
  ['Come si collegano le quattro convergenze?', 'How are the four convergences linked?'],
  {
    pieces: { chain: { line: 0 }, chebyshev: { line: 1 }, constant: { line: 2 } },
    figure: arrowsFigure,
    label: ['Le quattro forme di convergenza, con le frecce delle implicazioni che valgono', 'The four modes of convergence, with the arrows of the implications that hold'],
  },
  tell([
    'Le quattro forme di convergenza come quattro nomi: una freccia vuol dire che una implica l\'altra.',
    'The four modes of convergence as four names: an arrow means that one implies the other.',
  ]),
  light('chain', [
    'Quasi certa implica in probabilità, che implica in distribuzione: andando verso destra si chiede sempre meno.',
    'Almost sure implies in probability, which implies in distribution: going to the right less and less is asked.',
  ]),
  light('chebyshev', [
    'Anche la media quadratica implica in probabilità: lo dice Chebyshev, P(|X_n - X| > ε) ≤ E[(X_n - X)²]/ε².',
    'Mean square implies in probability too: Chebyshev says it, P(|X_n - X| > ε) ≤ E[(X_n - X)²]/ε².',
  ]),
  pick(
    ['Fra quasi certa e media quadratica non c\'è freccia. Perché?', 'There is no arrow between almost sure and mean square. Why?'],
    [
      [['Nessuna implica l\'altra', 'Neither implies the other'], true, ['La punta converge quasi certamente ma non in media quadratica; Bernoulli(1/n) in media quadratica ma non quasi certamente.', 'The spike converges almost surely but not in mean square; Bernoulli(1/n) in mean square but not almost surely.']],
      [['Sono la stessa cosa', 'They are the same thing'], false, ['Sono diverse: la punta converge quasi certamente ma non in media quadratica.', 'They are different: the spike converges almost surely but not in mean square.']],
      [['Valgono tutte e due le frecce', 'Both arrows hold'], false, ['Nessuna delle due vale: la punta e Bernoulli(1/n) sono i controesempi.', 'Neither holds: the spike and Bernoulli(1/n) are the counterexamples.']],
    ],
  ),
  light('constant', [
    'In distribuzione torna a in probabilità solo se il limite è una costante: per una costante, avvicinarsi nella legge vuol dire avvicinarsi davvero.',
    'In distribution goes back to in probability only if the limit is a constant: for a constant, getting close in law means really getting close.',
  ]),
  so([
    'Da sinistra a destra: quasi certa e in media quadratica portano a in probabilità, che porta a in distribuzione. Indietro solo verso una costante.',
    'From left to right: almost sure and in mean square lead to in probability, which leads to in distribution. Back only towards a constant.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 Il ruolo nella legge dei grandi numeri
// ---------------------------------------------------------------------------

const lawSection = explain(
  ['Che cosa dice la legge dei grandi numeri?', 'What does the law of large numbers say?'],
  { pieces: blocks(4), data: () => ({ outside: hw.deviationExact(1000, RATE, BAND) }) },
  light('b0', [
    'Variabili indipendenti con la stessa legge: la loro media va verso la media vera μ. Ogni forma di convergenza dà una versione della legge.',
    'Independent variables with the same law: their mean goes towards the true mean μ. Each mode of convergence gives a version of the law.',
  ]),
  pick(
    ['Regole con il 3% di falsi allarmi: a n = 1.000, quante fuori banda?', 'Rules with 3% false alarms: at n = 1,000, how many outside the band?'],
    [
      [(c) => [`Circa ${c.F.hundred(c.data.outside)} su 100`, `About ${c.F.hundred(c.data.outside)} in 100`], true, (c) => [`La probabilità esatta, binomiale, di stare a più di un punto dal 3% è ${c.F.num(c.data.outside, 4)}: poche regole, ma non nessuna.`, `The exact binomial probability of being more than one point from 3% is ${c.F.num(c.data.outside, 4)}: few rules, but not none.`]],
      [['Nessuna', 'None'], false, (c) => [`Qualcuna sì: la probabilità esatta è ${c.F.num(c.data.outside, 4)}, e diventa 0 solo al limite.`, `Some are: the exact probability is ${c.F.num(c.data.outside, 4)}, and becomes 0 only in the limit.`]],
      [['Circa metà', 'About half'], false, (c) => [`Molte meno: la probabilità esatta è ${c.F.num(c.data.outside, 4)}.`, `Far fewer: the exact probability is ${c.F.num(c.data.outside, 4)}.`]],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'La legge debole guarda un n alla volta; la forte dice che anche uscire di nuovo dalla banda, più avanti, diventa improbabile.',
    'The weak law looks at one n at a time; the strong law says that leaving the band again, later on, becomes unlikely too.',
  ]),
  spot('b3', ['Toccate il paragrafo sulle ipotesi che servono.', 'Tap the paragraph about the hypotheses needed.'], {
    after: [
      'Questo: senza una media finita non c\'è legge dei grandi numeri. La media di n valori di Cauchy ha ancora la legge di Cauchy, qualunque sia n.',
      'This one: without a finite mean there is no law of large numbers. The mean of n Cauchy values still has the Cauchy law, whatever n is.',
    ],
  }),
  so([
    'Che la frequenza va verso la probabilità, e la media verso la media vera: in media quadratica, in probabilità (debole) e quasi certamente (forte).',
    'That the frequency goes towards the probability, and the mean towards the true mean: in mean square, in probability (weak) and almost surely (strong).',
  ]),
);

/** P(|frequency - 3%| > ε) for n connections, exact (hw.deviationExact) and Chebyshev's bound (hw.deviationBounds). */
const LAW_BANDS = Object.freeze([0.005, 0.01, 0.02]);
const LAW_NS = Object.freeze(Array.from({ length: 81 }, (_, i) => Math.round(10 ** (1 + i / 20))));

const lawCurves = byKey((band) => ({
  band,
  exactLine: LAW_NS.map((n) => [Math.log10(n), hw.deviationExact(n, RATE, band)]),
  boundLine: LAW_NS.map((n) => [Math.log10(n), hw.deviationBounds(n, RATE, band).chebyshev]),
  atTen: hw.deviationExact(10000, RATE, band),
  boundTen: hw.deviationBounds(10000, RATE, band).chebyshev,
}));

const lawFigure = (c) => ({
  x0: 1,
  x1: 5,
  y0: 0,
  y1: 1.05,
  xTicks: [1, 2, 3, 4, 5],
  yTicks: [0, 0.5, 1],
  xFormat: powerOfTen(c),
  xName: inLang(c, ['connessioni n', 'connections n']),
  yName: inLang(c, ['probabilità di uscire', 'chance of leaving']),
  curves: [
    { points: c.data.boundLine, color: 0, width: 1.8, dashed: true, part: 'weak' },
    { points: c.data.exactLine, color: 1, width: 2, part: 'exact' },
  ],
});

const lawFormula = explain(
  ['Quanto in fretta la frequenza va verso la probabilità?', 'How fast does the frequency approach the probability?'],
  {
    pieces: { square: { line: 0 }, weak: { line: 1 }, strong: { line: 2 } },
    params: { band: BAND },
    controls: (c) => [slider('band', LAW_BANDS, (v, F) => [`Banda: ε = ${F.num(v * 100, 1)} punti`, `Band: ε = ${F.num(v * 100, 1)} points`])(c)],
    data: (p) => lawCurves(p.band),
    figure: lawFigure,
    label: ['La probabilità che la frequenza dei falsi allarmi esca dalla banda intorno al 3%, esatta e secondo Chebyshev', 'The probability that the frequency of false alarms leaves the band around 3%, exact and by Chebyshev'],
  },
  tell([
    'La probabilità che la frequenza dei falsi allarmi stia a più di ε dal 3% vero, al crescere del numero di connessioni n.',
    'The probability that the frequency of false alarms is more than ε away from the true 3%, as the number of connections n grows.',
  ]),
  light('weak', [
    'La curva tratteggiata è il limite di Chebyshev, σ²/(n ε²): va a 0 come 1/n, e questa è la legge debole.',
    'The dashed curve is Chebyshev\'s bound, σ²/(n ε²): it goes to 0 as 1/n, and this is the weak law.',
  ]),
  light('exact', (c) => [
    `La curva piena è la probabilità esatta, binomiale: va a 0 molto prima di quanto Chebyshev garantisce. A n = 10.000 vale ${c.F.sig(c.data.atTen, 2)}, contro ${c.F.num(c.data.boundTen, 3)}.`,
    `The solid curve is the exact binomial probability: it goes to 0 much sooner than Chebyshev guarantees. At n = 10,000 it is ${c.F.sig(c.data.atTen, 2)}, against ${c.F.num(c.data.boundTen, 3)}.`,
  ]),
  pick(
    ['Perché il limite di Chebyshev è così largo?', 'Why is Chebyshev\'s bound so loose?'],
    [
      [['Usa solo la varianza', 'It uses only the variance'], true, ['Vale per qualunque legge con quella varianza, anche la peggiore: per questo non può essere stretto.', 'It holds for any law with that variance, even the worst one: that is why it cannot be tight.']],
      [['È sbagliato', 'It is wrong'], false, ['È giusto: è un limite superiore, sempre vero, solo largo.', 'It is right: it is an upper bound, always true, only loose.']],
      [['Vale solo per n grande', 'It holds only for large n'], false, ['Vale per ogni n: è largo perché usa solo la varianza.', 'It holds for every n: it is loose because it uses only the variance.']],
    ],
  ),
  move('band', (p) => p.band <= 0.005, ['Stringete la banda ε a mezzo punto.', 'Narrow the band ε to half a point.'], {
    after: (c) => [
      `Con una banda di ${c.F.num(c.data.band * 100, 1)} punti, a n = 10.000 la probabilità esatta di uscire è ${c.F.sig(c.data.atTen, 2)}: più la banda è stretta, più connessioni servono.`,
      `With a band of ${c.F.num(c.data.band * 100, 1)} points, at n = 10,000 the exact probability of leaving is ${c.F.sig(c.data.atTen, 2)}: the narrower the band, the more connections are needed.`,
    ],
  }),
  light('strong', [
    'La legge forte va oltre: con probabilità 1 la frequenza arriva al 3% e ci resta. Kolmogorov: basta che la media esista.',
    'The strong law goes further: with probability 1 the frequency reaches 3% and stays there. Kolmogorov: it is enough that the mean exists.',
  ]),
  so([
    'Come 1/n almeno, dice Chebyshev, e in realtà molto più in fretta; la legge forte aggiunge che, arrivata, la frequenza non se ne va più.',
    'As 1/n at least, says Chebyshev, and in fact much faster; the strong law adds that, once there, the frequency does not leave again.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 Il ruolo nel teorema del limite centrale
// ---------------------------------------------------------------------------

const cltSection = explain(
  ['Come oscilla la media intorno al valore vero?', 'How does the mean fluctuate around the true value?'],
  { pieces: blocks(4), data: () => ({ rare: [10, 1000].map((n) => hw.ksExactBernoulli(n)), waits: [10, 1000].map((n) => hw.ksExactExponential(n)) }) },
  light('b0', [
    'La legge dei grandi numeri dice dove va la media; il teorema del limite centrale dice come oscilla intorno al valore vero: con una legge normale.',
    'The law of large numbers says where the mean goes; the central limit theorem says how it fluctuates around the true value: with a normal law.',
  ]),
  pick(
    ['Il teorema del limite centrale vale in probabilità?', 'Does the central limit theorem hold in probability?'],
    [
      [['No, solo in distribuzione', 'No, only in distribution'], true, ['La media standardizzata non si ferma su un valore: continua a oscillare, sempre con la stessa legge.', 'The standardized mean does not settle on a value: it keeps fluctuating, always with the same law.']],
      [['Sì', 'Yes'], false, ['In probabilità vorrebbe dire fermarsi su un valore, e la media standardizzata non si ferma mai.', 'In probability would mean settling on a value, and the standardized mean never settles.']],
      [['Solo per variabili normali', 'Only for normal variables'], false, ['Vale per qualunque legge con varianza finita, ed è sempre una convergenza in distribuzione.', 'It holds for any law with finite variance, and it is always a convergence in distribution.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Lindeberg e Lévy lo dimostrano per variabili indipendenti con varianza finita; il primo caso, la binomiale, lo trovarono De Moivre (1733) e Laplace.',
    'Lindeberg and Lévy prove it for independent variables with finite variance; the first case, the binomial, was found by De Moivre (1733) and Laplace.',
  ]),
  spot('b3', ['Toccate il paragrafo su quanto è buona l\'approssimazione.', 'Tap the paragraph about how good the approximation is.'], {
    after: (c) => [
      `Questo: con il 3% di allarmi la distanza dalla normale è ${c.F.num(c.data.rare[0], 3)} a n = 10 e ${c.F.num(c.data.rare[1], 3)} a n = 1.000; con tempi esponenziali ${c.F.num(c.data.waits[0], 3)} e ${c.F.num(c.data.waits[1], 3)}.`,
      `This one: with 3% alarms the distance from the normal law is ${c.F.num(c.data.rare[0], 3)} at n = 10 and ${c.F.num(c.data.rare[1], 3)} at n = 1,000; with exponential times ${c.F.num(c.data.waits[0], 3)} and ${c.F.num(c.data.waits[1], 3)}.`,
    ],
  }),
  so([
    'Con una legge normale, larga σ/√n: lo dice il teorema del limite centrale, in distribuzione. Per eventi rari servono molte prove.',
    'With a normal law, σ/√n wide: the central limit theorem says so, in distribution. Rare events need many trials.',
  ]),
);

/** The exact law of the number of false alarms out of n connections, standardized, against the normal density. */
const CLT_NS = Object.freeze([10, 30, 100, 1000]);

const cltFacts = byKey((n) => {
  const centre = n * RATE;
  const sd = Math.sqrt(n * RATE * (1 - RATE));
  const pillars = [];
  for (let k = 0; k <= n; k++) {
    const mass = Math.exp(hw.binomialLogPmf(k, n, RATE));
    const z = (k - centre) / sd;
    if (mass > 1e-5 && z < 6) {
      const half = 0.5 / sd;
      pillars.push([[z - half, 0], [z - half, mass * sd], [z + half, mass * sd], [z + half, 0]]);
    }
  }
  return { size: n, pillars, distance: hw.ksExactBernoulli(n) };
});

const cltFigure = (c) => ({
  x0: -3,
  x1: 6,
  y0: 0,
  y1: 0.5,
  xTicks: [-2, 0, 2, 4, 6],
  yTicks: [0, 0.2, 0.4],
  xName: 'z',
  polygons: c.data.pillars.map((points) => ({ points, color: 0, alpha: 0.35, part: 'standard' })),
  curves: [{ points: along((z) => hw.phi(z), -3, 6, 180), color: 1, width: 2, part: 'normal' }],
});

const cltFormula = explain(
  ['Quando la somma diventa normale?', 'When does the sum become normal?'],
  {
    pieces: { standard: { line: 0, text: '√n (X̄_n - μ)/σ' }, normal: { line: 0, text: 'N(0, 1)' }, phi: { line: 0, text: 'Φ(z)' } },
    params: { size: 10 },
    controls: (c) => [slider('size', CLT_NS, (v, F) => [`Connessioni: n = ${F.int(v)}`, `Connections: n = ${F.int(v)}`])(c)],
    data: (p) => cltFacts(p.size),
    figure: cltFigure,
    label: ['La legge esatta del numero di falsi allarmi su n connessioni, standardizzato, e la densità normale', 'The exact law of the number of false alarms out of n connections, standardized, and the normal density'],
  },
  tell((c) => [
    `Su ${c.F.int(c.data.size)} connessioni con il ${c.F.hundred(RATE)}% di falsi allarmi, il numero di allarmi ha una legge esatta, binomiale: le sbarre. La curva rossa è la normale.`,
    `Over ${c.F.int(c.data.size)} connections with ${c.F.hundred(RATE)}% false alarms, the number of alarms has an exact, binomial law: the bars. The red curve is the normal law.`,
  ]),
  light('standard', [
    'Le sbarre sono standardizzate, √n (X̄_n - μ)/σ: si toglie la media e si divide per la deviazione standard, così stanno intorno a 0 con larghezza 1.',
    'The bars are standardized, √n (X̄_n - μ)/σ: the mean is taken away and the result divided by the standard deviation, so they sit around 0 with width 1.',
  ]),
  light('normal', (c) => [
    `Il teorema dice che le sbarre si avvicinano alla normale N(0, 1). Qui la distanza di Kolmogorov fra le due è ${c.F.num(c.data.distance, 3)}.`,
    `The theorem says that the bars get close to the normal N(0, 1). Here the Kolmogorov distance between the two is ${c.F.num(c.data.distance, 3)}.`,
  ]),
  pick(
    ['Con il 3% di allarmi e 10 connessioni, la normale va bene?', 'With 3% alarms and 10 connections, is the normal law good?'],
    [
      [['No, la legge è storta', 'No, the law is skewed'], true, (c) => [`Con 10 connessioni quasi sempre gli allarmi sono 0 o 1: la legge è storta e a gradini, e dista ${c.F.num(hw.ksExactBernoulli(10), 3)} dalla normale.`, `With 10 connections the alarms are almost always 0 or 1: the law is skewed and in steps, and ${c.F.num(hw.ksExactBernoulli(10), 3)} away from the normal.`]],
      [['Sì', 'Yes'], false, (c) => [`Non ancora: dista ${c.F.num(hw.ksExactBernoulli(10), 3)} dalla normale, perché un evento raro su poche prove dà una legge storta.`, `Not yet: it is ${c.F.num(hw.ksExactBernoulli(10), 3)} away from the normal, because a rare event over few trials gives a skewed law.`]],
      [['Dipende dal seme', 'It depends on the seed'], false, ['Qui non c\'è nessun seme: la legge esatta si calcola, non si simula.', 'There is no seed here: the exact law is computed, not simulated.']],
    ],
  ),
  move('size', (p) => p.size >= 1000, ['Portate le connessioni n a 1.000.', 'Bring the connections n to 1,000.'], {
    after: (c) => [
      `Con n = ${c.F.int(c.data.size)} la distanza di Kolmogorov fra le sbarre e la curva è ${c.F.num(c.data.distance, 3)}: più connessioni, più la legge è normale.`,
      `With n = ${c.F.int(c.data.size)} the Kolmogorov distance between the bars and the curve is ${c.F.num(c.data.distance, 3)}: more connections, a more normal law.`,
    ],
  }),
  light('phi', [
    'Per ogni z la probabilità di stare sotto z va verso Φ(z), l\'area sotto la normale a sinistra di z: per questo è una convergenza in distribuzione.',
    'For every z the probability of being below z goes to Φ(z), the area under the normal curve to the left of z: that is why it is a convergence in distribution.',
  ]),
  so([
    'Quando le prove sono tante rispetto alla rarità dell\'evento: con il 3% servono centinaia di connessioni, perché la binomiale è storta e a gradini.',
    'When the trials are many compared with how rare the event is: with 3% hundreds of connections are needed, because the binomial is skewed and in steps.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 Altri risultati: consistenza, Slutsky, metodo delta, Glivenko-Cantelli, MLE
// ---------------------------------------------------------------------------

const resultsSection = explain(
  ['Che cosa si costruisce sopra la convergenza?', 'What is built on top of convergence?'],
  { pieces: blocks(2), data: () => ({ small: [hw.ksExactT(30), hw.ksExactBernoulli(30)] }) },
  light('b0', [
    'Le stesse forme di convergenza reggono quasi tutta la statistica per grandi campioni: stimatori, test e intervalli.',
    'The same modes of convergence carry almost all of large-sample statistics: estimators, tests and intervals.',
  ]),
  pick(
    ['Perché la t, con σ stimata dai dati, ha lo stesso limite della z?', 'Why does t, with σ estimated from the data, have the limit of z?'],
    [
      [['Per Slutsky: S_n → σ', 'By Slutsky: S_n → σ'], true, (c) => [`S_n va verso σ in probabilità, e allora per Slutsky il limite non cambia. Ma a n = 30 la t dista ${c.F.num(c.data.small[0], 3)} dalla normale, la z ${c.F.num(c.data.small[1], 3)}.`, `S_n goes to σ in probability, and then by Slutsky the limit does not change. But at n = 30 t is ${c.F.num(c.data.small[0], 3)} away from the normal, z ${c.F.num(c.data.small[1], 3)}.`]],
      [['Perché i dati sono normali', 'Because the data are normal'], false, ['Non serve: il limite normale vale per qualunque legge con varianza finita, grazie a Slutsky.', 'It is not needed: the normal limit holds for any law with finite variance, thanks to Slutsky.']],
      [['Non è vero', 'It is not true'], false, ['È vero al limite: S_n va verso σ, e Slutsky passa il limite normale dalla z alla t.', 'It is true in the limit: S_n goes to σ, and Slutsky passes the normal limit from z to t.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Consistenza, Slutsky, metodo delta, Glivenko-Cantelli e la massima verosimiglianza: ognuno porta una forma di convergenza dove serve.',
    'Consistency, Slutsky, the delta method, Glivenko-Cantelli and maximum likelihood: each carries a mode of convergence where it is needed.',
  ]),
  so([
    'Stimatori che arrivano al valore vero, statistiche con limite normale anche con σ stimata, funzioni di stimatori, la funzione di ripartizione empirica.',
    'Estimators that reach the true value, statistics with a normal limit even with an estimated σ, functions of estimators, the empirical distribution function.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 Perche' la radice di n: la varianza si somma
// ---------------------------------------------------------------------------

const rootSection = explain(
  ['Da dove viene la √n?', 'Where does the √n come from?'],
  { pieces: blocks(4), data: () => ({ point: hw.sampleSizeFor(BAND), half: hw.sampleSizeFor(BAND / 2) }) },
  light('b0', [
    'La varianza di una somma: le varianze più le covarianze. Senza covarianze, n varianze uguali fanno n σ².',
    'The variance of a sum: the variances plus the covariances. Without covariances, n equal variances make n σ².',
  ]),
  light('b1', [
    'Le varianze si sommano, le deviazioni standard no: crescono come √n, perché scarti positivi e negativi in parte si cancellano.',
    'Variances add up, standard deviations do not: they grow as √n, because positive and negative deviations partly cancel.',
  ]),
  pick(
    ['Per dimezzare l\'errore di una stima, quanti dati servono?', 'To halve the error of an estimate, how much data is needed?'],
    [
      [['Il quadruplo', 'Four times as much'], true, ['L\'errore va come 1/√n: per dimezzarlo √n deve raddoppiare, cioè n quadruplicare.', 'The error goes as 1/√n: to halve it √n must double, that is n must quadruple.']],
      [['Il doppio', 'Twice as much'], false, ['Con il doppio dei dati l\'errore cala solo di √2: per dimezzarlo serve il quadruplo.', 'With twice the data the error drops only by √2: halving it takes four times as much.']],
      [['La metà', 'Half as much'], false, ['Meno dati vuol dire più errore: per dimezzarlo serve il quadruplo dei dati.', 'Less data means more error: halving it takes four times the data.']],
    ],
    { hide: 'b2' },
  ),
  spot('b2', ['Toccate l\'elenco dei posti dove compare √n.', 'Tap the list of the places where √n appears.'], {
    after: (c) => [
      `Questo: per stimare un tasso del 3% entro un punto al 95% bastano ${c.F.int(c.data.point)} connessioni, entro mezzo punto ne servono ${c.F.int(c.data.half)}. La precisione costa il suo quadrato.`,
      `This one: to estimate a rate of 3% within one point at 95% ${c.F.int(c.data.point)} connections are enough, within half a point ${c.F.int(c.data.half)} are needed. Precision costs its square.`,
    ],
  }),
  so([
    'Dalle varianze che si sommano: n termini indipendenti fanno n σ², quindi la somma sbaglia di σ √n e la media di σ/√n.',
    'From the variances adding up: n independent terms make n σ², so the sum is off by σ √n and the mean by σ/√n.',
  ]),
);

/** The standard error of the mean of n independent values with σ = 1. */
const ROOT_NS = Object.freeze([1, 4, 16, 64]);

const rootFigure = (c) => ({
  x0: 0,
  x1: 66,
  y0: 0,
  y1: 1.2,
  xTicks: [1, 16, 32, 48, 64],
  yTicks: [0, 0.25, 0.5, 1],
  xName: 'n',
  yName: 'σ/√n',
  curves: [{ points: along((n) => 1 / Math.sqrt(n), 1, 64, 126), color: 0, width: 2, part: 'iid' }],
  markers: [{ x: c.data.size, y: c.data.error, color: 1, radius: 6, part: 'iid', say: () => `n = ${c.F.int(c.data.size)}: σ/√n = ${c.F.about(c.data.error, 3)}` }],
});

const rootFormula = explain(
  ['Perché la media di n valori sbaglia di σ/√n?', 'Why is the mean of n values off by σ/√n?'],
  {
    pieces: { sum: { line: 0 }, iid: { line: 1 } },
    params: { size: 1 },
    controls: (c) => [slider('size', ROOT_NS, (v, F) => [`Valori: n = ${F.int(v)}`, `Values: n = ${F.int(v)}`])(c)],
    data: (p) => ({ size: p.size, error: 1 / Math.sqrt(p.size) }),
    figure: rootFigure,
    label: ['La deviazione standard della media di n valori indipendenti con σ = 1', 'The standard deviation of the mean of n independent values with σ = 1'],
  },
  tell([
    'La curva è la deviazione standard della media di n valori indipendenti, con σ = 1: quanto la media sbaglia di solito.',
    'The curve is the standard deviation of the mean of n independent values, with σ = 1: how far off the mean usually is.',
  ]),
  light('iid', (c) => [
    `Con varianze uguali e senza covarianze Var(S_n) = n σ²: la somma sbaglia di σ √n e la media di σ/√n. Qui, con n = ${c.F.int(c.data.size)}, ${c.F.about(c.data.error, 3)}.`,
    `With equal variances and no covariances Var(S_n) = n σ²: the sum is off by σ √n and the mean by σ/√n. Here, with n = ${c.F.int(c.data.size)}, ${c.F.about(c.data.error, 3)}.`,
  ]),
  move('size', (p) => p.size >= 4, ['Quadruplicate i dati: portate n a 4.', 'Quadruple the data: bring n to 4.'], {
    after: (c) => [
      `Con n = ${c.F.int(c.data.size)} l'errore è ${c.F.about(c.data.error, 3)} = 1/√${c.F.int(c.data.size)}: ogni volta che i dati si quadruplicano, l'errore si dimezza.`,
      `With n = ${c.F.int(c.data.size)} the error is ${c.F.about(c.data.error, 3)} = 1/√${c.F.int(c.data.size)}: every time the data quadruple, the error halves.`,
    ],
  }),
  pick(
    ['Per un errore 10 volte più piccolo, quanti dati?', 'For an error 10 times smaller, how much data?'],
    [
      [['100 volte tanti', '100 times as much'], true, ['L\'errore va come 1/√n: dividerlo per 10 vuol dire moltiplicare n per 10², cioè 100.', 'The error goes as 1/√n: dividing it by 10 means multiplying n by 10², that is 100.']],
      [['10 volte tanti', '10 times as much'], false, ['Con 10 volte i dati l\'errore cala solo di √10, circa 3: per 10 volte serve 100.', 'With 10 times the data the error drops only by √10, about 3: for 10 times it takes 100.']],
      [['1.000 volte tanti', '1,000 times as much'], false, ['Troppi: basta 10² = 100, perché l\'errore va come 1/√n.', 'Too many: 10² = 100 is enough, because the error goes as 1/√n.']],
    ],
  ),
  light('sum', [
    'Se le variabili sono correlate restano le covarianze, 2 Σ Cov(X_i, X_j): sommate, possono far crescere molto la varianza.',
    'If the variables are correlated the covariances remain, 2 Σ Cov(X_i, X_j): added up, they can make the variance grow a lot.',
  ]),
  so([
    'Perché n valori indipendenti hanno varianza n σ², e la media la divide per n²: resta σ²/n, cioè una deviazione standard di σ/√n.',
    'Because n independent values have variance n σ², and the mean divides it by n²: σ²/n is left, that is a standard deviation of σ/√n.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Il ruolo dell'indipendenza, e le code pesanti
// ---------------------------------------------------------------------------

/** False alarms in bursts (hw.burstFacts): 1,000 connections whose neighbours have correlation ρ. */
const WINDOW = hw.BURST_SECTION.n;
const bursts = byKey((rho) => hw.burstFacts(WINDOW, RATE, rho));

const independenceSection = explain(
  ['Che cosa succede se i dati non sono indipendenti?', 'What happens if the data are not independent?'],
  {
    pieces: blocks(4),
    data: () => {
      const b = hw.bytesFacts();
      return { worth: bursts(0.5).effective, half: bursts(0.5).coverage, strong: bursts(0.9).coverage, average: b.mean, middle: b.median, top: b.top10 };
    },
  },
  light('b0', [
    'Senza indipendenza restano le covarianze: i falsi allarmi arrivano spesso a raffica, e connessioni vicine si somigliano.',
    'Without independence the covariances remain: false alarms often come in bursts, and neighbouring connections look alike.',
  ]),
  pick(
    ['1.000 connessioni con ρ = 0,5: quante indipendenti valgono?', '1,000 connections with ρ = 0.5: worth how many independent?'],
    [
      [(c) => [`Circa ${c.F.int(Math.round(c.data.worth))}`, `About ${c.F.int(Math.round(c.data.worth))}`], true, ['n (1 - ρ)/(1 + ρ): le raffiche ripetono la stessa informazione, e 1.000 connessioni ne valgono un terzo.', 'n (1 - ρ)/(1 + ρ): bursts repeat the same information, and 1,000 connections are worth a third of that.']],
      [['1.000', '1,000'], false, ['Meno: connessioni correlate ripetono in parte la stessa informazione.', 'Fewer: correlated connections partly repeat the same information.']],
      [['500', '500'], false, ['Ancora meno: n (1 - ρ)/(1 + ρ) con ρ = 0,5 fa un terzo, non metà.', 'Fewer still: n (1 - ρ)/(1 + ρ) with ρ = 0.5 makes a third, not half.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `Un intervallo calcolato come se i dati fossero indipendenti è troppo stretto: promette il 95%, ma con ρ = 0,5 copre circa ${c.F.hundred(c.data.half)} volte su 100, con ρ = 0,9 circa ${c.F.hundred(c.data.strong)}.`,
    `An interval computed as if the data were independent is too narrow: it promises 95%, but with ρ = 0.5 it covers about ${c.F.hundred(c.data.half)} times out of 100, with ρ = 0.9 about ${c.F.hundred(c.data.strong)}.`,
  ]),
  spot('b3', ['Toccate il paragrafo sulle code pesanti.', 'Tap the paragraph about heavy tails.'], {
    after: (c) => [
      `Questo: i byte inviati in NSL-KDD hanno media ${c.F.int(Math.round(c.data.average))} ma mediana ${c.F.int(c.data.middle)}, e le 10 connessioni più grandi portano ${c.F.hundred(c.data.top)} byte su 100. La √n non basta.`,
      `This one: the bytes sent in NSL-KDD have mean ${c.F.int(Math.round(c.data.average))} but median ${c.F.int(c.data.middle)}, and the 10 largest connections carry ${c.F.hundred(c.data.top)} bytes in 100. √n is not enough.`,
    ],
  }),
  so([
    'Restano le covarianze, e la varianza cresce: i dati valgono meno di quanti sono, e gli intervalli fatti come se fossero indipendenti sono troppo stretti.',
    'The covariances remain, and the variance grows: the data are worth less than their number, and intervals made as if they were independent are too narrow.',
  ]),
);

/** n_eff/n = (1 - ρ)/(1 + ρ) as the correlation of neighbouring connections grows. */
const RHO_STEPS = hw.BURST_RHOS;

const effectiveFigure = (c) => ({
  x0: -0.03,
  x1: 1,
  y0: 0,
  y1: 1.2,
  xTicks: [0, 0.25, 0.5, 0.75],
  yTicks: [0, 0.5, 1],
  xName: 'ρ',
  yName: 'n_eff / n',
  curves: [{ points: along((r) => (1 - r) / (1 + r), 0, 0.95, 95), color: 0, width: 2, part: 'effective' }],
  markers: [{ x: c.data.rho, y: c.data.share, color: 1, radius: 6, part: 'effective', say: () => `ρ = ${c.F.num(c.data.rho, 2)}: n_eff = ${c.F.int(Math.round(c.data.worth))}` }],
});

const independenceFormula = explain(
  ['Quanti dati indipendenti valgono dati correlati?', 'How many independent data are correlated data worth?'],
  {
    pieces: { variance: { line: 0 }, effective: { line: 1 } },
    params: { rho: 0 },
    controls: (c) => [slider('rho', RHO_STEPS, (v, F) => [`Correlazione fra vicini: ρ = ${F.num(v, 2)}`, `Correlation of neighbours: ρ = ${F.num(v, 2)}`])(c)],
    data: (p) => ({ rho: p.rho, share: bursts(p.rho).effective / WINDOW, worth: bursts(p.rho).effective, factor: bursts(p.rho).factor }),
    figure: effectiveFigure,
    label: ['Quante connessioni indipendenti valgono quelle correlate, al crescere della correlazione fra vicine', 'How many independent connections the correlated ones are worth, as the correlation of neighbours grows'],
  },
  tell([
    'Connessioni dove un allarme tira l\'altro: due vicine hanno correlazione ρ, due a distanza k correlazione ρ^k. La curva dice quanto valgono, in connessioni indipendenti.',
    'Connections where one alarm pulls another: two neighbours have correlation ρ, two at distance k correlation ρ^k. The curve says what they are worth, in independent connections.',
  ]),
  light('variance', (c) => [
    `Le covarianze moltiplicano la varianza per circa (1 + ρ)/(1 - ρ): qui per ${c.F.num(c.data.factor, 2)}.`,
    `The covariances multiply the variance by about (1 + ρ)/(1 - ρ): here by ${c.F.num(c.data.factor, 2)}.`,
  ]),
  move('rho', (p) => p.rho >= 0.9, ['Portate la correlazione fra vicine a 0,9.', 'Bring the correlation of neighbours to 0.9.'], {
    after: (c) => [
      `Con ρ = ${c.F.num(c.data.rho, 2)} la varianza è ${c.F.num(c.data.factor, 1)} volte quella indipendente: 1.000 connessioni valgono come ${c.F.int(Math.round(c.data.worth))} indipendenti.`,
      `With ρ = ${c.F.num(c.data.rho, 2)} the variance is ${c.F.num(c.data.factor, 1)} times the independent one: 1,000 connections are worth ${c.F.int(Math.round(c.data.worth))} independent ones.`,
    ],
  }),
  light('effective', [
    'È la dimensione effettiva del campione, n (1 - ρ)/(1 + ρ): quanti dati indipendenti darebbero la stessa precisione.',
    'It is the effective sample size, n (1 - ρ)/(1 + ρ): how many independent data would give the same precision.',
  ]),
  pick(
    ['Con dati correlati la √n vale ancora?', 'With correlated data, does √n still hold?'],
    [
      [['Sì, con un\'altra costante', 'Yes, with another constant'], true, ['Le correlazioni si spengono: la √n resta, ma con la varianza di lungo periodo al posto di σ².', 'The correlations die out: √n stays, but with the long-run variance in place of σ².']],
      [['No, mai più', 'No, never again'], false, ['Resta, se le correlazioni si spengono: cambia solo la costante davanti.', 'It stays, if the correlations die out: only the constant in front changes.']],
      [['Sì, uguale a prima', 'Yes, just as before'], false, ['La √n resta, ma la costante cambia: usare σ² come se fossero indipendenti dà intervalli troppo stretti.', '√n stays, but the constant changes: using σ² as if they were independent gives intervals that are too narrow.']],
    ],
  ),
  so([
    'n (1 - ρ)/(1 + ρ): con ρ = 0,5 un terzo, con ρ = 0,9 un ventesimo. Le connessioni correlate ripetono la stessa informazione.',
    'n (1 - ρ)/(1 + ρ): with ρ = 0.5 a third, with ρ = 0.9 a twentieth. Correlated connections repeat the same information.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 Quanto in fretta: Chebyshev, Hoeffding, Berry-Esseen
// ---------------------------------------------------------------------------

const speedSection = explain(
  ['Quanto in fretta arriva la convergenza?', 'How fast does convergence come?'],
  { pieces: blocks(2), data: () => ({ row: hw.deviationTable(RATE, BAND, [1000])[0] }) },
  light('b0', [
    'Tre modi di dire quanto è probabile uno scarto oltre ε: Chebyshev con la sola varianza, Hoeffding con valori fra 0 e 1, e Berry-Esseen per l\'errore della normale.',
    'Three ways of saying how likely a deviation beyond ε is: Chebyshev with the variance alone, Hoeffding with values between 0 and 1, and Berry-Esseen for the error of the normal law.',
  ]),
  pick(
    (c) => [`A n = 1.000 l'esatta è ${c.F.num(c.data.row.exact, 3)}: chi ci va più vicino?`, `At n = 1,000 the exact value is ${c.F.num(c.data.row.exact, 3)}: who comes closest?`],
    [
      [['La normale', 'The normal law'], true, (c) => [`La normale dà ${c.F.num(c.data.row.normal, 3)}; Chebyshev dice al massimo ${c.F.num(c.data.row.chebyshev, 3)}, e Hoeffding a n = 1.000 non dice ancora niente.`, `The normal law gives ${c.F.num(c.data.row.normal, 3)}; Chebyshev says at most ${c.F.num(c.data.row.chebyshev, 3)}, and Hoeffding at n = 1,000 says nothing yet.`]],
      [['Chebyshev', 'Chebyshev'], false, (c) => [`Chebyshev dice al massimo ${c.F.num(c.data.row.chebyshev, 3)}: vero, ma molto largo.`, `Chebyshev says at most ${c.F.num(c.data.row.chebyshev, 3)}: true, but very loose.`]],
      [['Hoeffding', 'Hoeffding'], false, ['A n = 1.000 il limite di Hoeffding supera 1: non dice niente di utile.', 'At n = 1,000 Hoeffding\'s bound is above 1: it says nothing useful.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Chebyshev cala come 1/n; Hoeffding in modo esponenziale, ma solo da n grandi; la normale è la più precisa, ed è solo un limite.',
    'Chebyshev drops as 1/n; Hoeffding exponentially, but only from large n; the normal law is the most precise, and it is only a limit.',
  ]),
  so([
    'Dipende da che cosa si sa: con la sola varianza come 1/n, con valori limitati in modo esponenziale, e la normale sbaglia di un errore che va come 1/√n.',
    'It depends on what is known: with the variance alone as 1/n, with bounded values exponentially, and the normal law is off by an error that goes as 1/√n.',
  ]),
);

/** The probability of leaving the band of one point, exact and by the three bounds, in powers of ten. */
const FLOOR = -10;
const inPowers = (v) => Math.max(FLOOR, Math.log10(Math.max(v, 1e-300)));

const speedCurves = once(() => ({
  exactLine: lawCurves(BAND).exactLine.map(([x, v]) => [x, inPowers(v)]),
  chebyshevLine: LAW_NS.map((n) => [Math.log10(n), inPowers(hw.deviationBounds(n, RATE, BAND).chebyshev)]),
  hoeffdingLine: LAW_NS.map((n) => [Math.log10(n), inPowers(hw.deviationBounds(n, RATE, BAND).hoeffding)]),
  normalLine: LAW_NS.map((n) => [Math.log10(n), inPowers(hw.deviationBounds(n, RATE, BAND).normal)]),
  berry: hw.berryEsseen(hw.bernoulliRatio(RATE), 1000),
}));

const speedFigure = (c) => ({
  x0: 1,
  x1: 5,
  y0: FLOOR,
  y1: 0.5,
  xTicks: [1, 2, 3, 4, 5],
  yTicks: [-10, -8, -6, -4, -2, 0],
  xFormat: powerOfTen(c),
  yFormat: (v) => (v === 0 ? '1' : `10^${v}`),
  xName: inLang(c, ['connessioni n', 'connections n']),
  yName: inLang(c, ['probabilità di uscire', 'chance of leaving']),
  curves: [
    { points: c.data.chebyshevLine, color: 0, width: 2, part: 'chebyshev' },
    { points: c.data.hoeffdingLine, color: 2, width: 2, part: 'hoeffding' },
    { points: c.data.normalLine, color: 3, width: 1.8, dashed: true, part: 'berry' },
    { points: c.data.exactLine, color: 1, width: 2, part: 'exact' },
  ],
});

const speedFormula = explain(
  ['Quale limite dice di più, e quando?', 'Which bound says more, and when?'],
  {
    pieces: { chebyshev: { line: 0 }, hoeffding: { line: 1 }, berry: { line: 2 } },
    data: speedCurves,
    figure: speedFigure,
    label: ['La probabilità di uscire dalla banda di un punto intorno al 3%, esatta, secondo Chebyshev, secondo Hoeffding e secondo la normale', 'The probability of leaving the band of one point around 3%, exact, by Chebyshev, by Hoeffding and by the normal law'],
  },
  tell([
    'La probabilità che la frequenza dei falsi allarmi esca dalla banda di un punto, in scala logaritmica: ogni tacca è cento volte più piccola. In rosso quella esatta.',
    'The probability that the frequency of false alarms leaves the band of one point, on a logarithmic scale: each tick is a hundred times smaller. In red the exact one.',
  ]),
  light('chebyshev', [
    'Chebyshev usa solo la varianza e cala come 1/n: è la linea blu, la più alta per n grandi.',
    'Chebyshev uses only the variance and drops as 1/n: it is the blue line, the highest for large n.',
  ]),
  light('hoeffding', [
    'Hoeffding usa solo che i valori stanno fra 0 e 1, e cala in modo esponenziale: per n piccoli non dice niente, poi scende in picchiata.',
    'Hoeffding uses only that the values lie between 0 and 1, and drops exponentially: for small n it says nothing, then it dives.',
  ]),
  pick(
    ['Perché tutte e due stanno sopra la curva rossa?', 'Why do both lie above the red curve?'],
    [
      [['Sono limiti superiori', 'They are upper bounds'], true, ['Valgono per qualunque legge con quelle proprietà, quindi stanno sempre sopra la probabilità vera.', 'They hold for any law with those properties, so they always lie above the true probability.']],
      [['Sono sbagliati', 'They are wrong'], false, ['Sono giusti: dicono "al massimo", e la probabilità vera sta sotto.', 'They are right: they say "at most", and the true probability lies below.']],
      [['Per caso', 'By chance'], false, ['Non è un caso: un limite superiore sta sopra per costruzione.', 'It is not chance: an upper bound lies above by construction.']],
    ],
  ),
  light('berry', (c) => [
    `La tratteggiata è la normale, che quasi tocca la curva esatta. Berry-Esseen dice di quanto può sbagliare: al massimo C ρ/(σ³ √n), ${c.F.num(c.data.berry, 3)} a n = 1.000.`,
    `The dashed one is the normal law, which almost touches the exact curve. Berry-Esseen says how far off it can be: at most C ρ/(σ³ √n), ${c.F.num(c.data.berry, 3)} at n = 1,000.`,
  ]),
  so([
    'Chebyshev chiede poco e dà poco, Hoeffding scende in fretta ma da n grandi, la normale è la più precisa: Berry-Esseen dice di quanto sbaglia.',
    'Chebyshev asks little and gives little, Hoeffding drops fast but from large n, the normal law is the most precise: Berry-Esseen says by how much it is off.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 La probabilita' condizionata, in probabilita' e in statistica
// ---------------------------------------------------------------------------

const conditionalNumbers = once(() => {
  const chain = hw.attackChain();
  const pair = hw.independenceFacts();
  const test = hw.pvalueFacts();
  return {
    breach: chain.breach,
    emails: 1000,
    many: chain.campaigns.find((row) => row.m === 1000).breach,
    both: pair.causes.both,
    bothGiven: pair.causesGivenEdr.both,
    apart: pair.causesGivenEdr.phishing * pair.causesGivenEdr.exploit,
    count: test.k,
    size: test.n,
    pValue: test.pValue,
    priorH0: test.priorH0,
    posteriorH0: test.posteriorH0,
  };
});

const conditionalSection = explain(
  ['Che cosa cambia quando si sa che B è successo?', 'What changes once we know that B happened?'],
  { pieces: blocks(4), data: conditionalNumbers },
  light('b1', [
    'Condizionare a B vuol dire rifare i conti nel mondo più piccolo dove B è successo. Le fasi di un attacco si moltiplicano: consegnata, aperta, cliccata, e così via.',
    'Conditioning on B means redoing the sums in the smaller world where B happened. The stages of an attack multiply: delivered, opened, clicked, and so on.',
  ]),
  pick(
    (c) => [`Un'e-mail fa danni ${c.F.often(c.data.breach)}. E 1.000 e-mail?`, `One e-mail does harm ${c.F.often(c.data.breach)}. And 1,000?`],
    [
      [(c) => [`Almeno una ${c.F.hundred(c.data.many)} volte su 100`, `At least one ${c.F.hundred(c.data.many)} times out of 100`], true, (c) => [`Si moltiplicano le e-mail che non fanno danni: 1 - (1 - p)^${c.F.int(c.data.emails)} = ${c.F.num(c.data.many, 3)}.`, `What multiplies is the e-mails that do no harm: 1 - (1 - p)^${c.F.int(c.data.emails)} = ${c.F.num(c.data.many, 3)}.`]],
      [['Sempre', 'Always'], false, (c) => [`Quasi, ma non sempre: 1 - (1 - p)^${c.F.int(c.data.emails)} = ${c.F.num(c.data.many, 3)}.`, `Nearly, but not always: 1 - (1 - p)^${c.F.int(c.data.emails)} = ${c.F.num(c.data.many, 3)}.`]],
      [(c) => [`Ancora ${c.F.often(c.data.breach)}`, `Still ${c.F.often(c.data.breach)}`], false, ['Quella è una sola e-mail: ognuna in più è un\'altra occasione.', 'That is one e-mail: each one more is another chance.']],
    ],
    { hide: 'b1' },
  ),
  spot('b2', ['Toccate il paragrafo dove due cause indipendenti diventano dipendenti.', 'Tap the paragraph where two independent causes become dependent.'], {
    after: (c) => [
      `Questo: phishing ed exploit insieme capitano ${c.F.often(c.data.both)}. Dato un allarme dell'EDR ${c.F.often(c.data.bothGiven)}, contro ${c.F.hundred(c.data.apart)} su 100 se restassero indipendenti: una causa spiega l'allarme, l'altra serve meno.`,
      `This one: phishing and an exploit together happen ${c.F.often(c.data.both)}. Given an EDR alarm ${c.F.often(c.data.bothGiven)}, against ${c.F.hundred(c.data.apart)} in 100 if they stayed independent: one cause explains the alarm, the other is less needed.`,
    ],
  }),
  light('b3', (c) => [
    `In statistica si condiziona in due versi: all'ipotesi, P(dati | H0), o ai dati, P(H0 | dati). ${c.F.int(c.data.count)} allarmi su ${c.F.int(c.data.size)} danno p = ${c.F.num(c.data.pValue, 4)}, ma con P(H0) = ${c.F.hundred(c.data.priorH0)}% H0 vale ancora ${c.F.hundred(c.data.posteriorH0)}%.`,
    `In statistics one conditions both ways: on the hypothesis, P(data | H0), or on the data, P(H0 | data). ${c.F.int(c.data.count)} alarms out of ${c.F.int(c.data.size)} give p = ${c.F.num(c.data.pValue, 4)}, yet with P(H0) = ${c.F.hundred(c.data.priorH0)}% H0 is still ${c.F.hundred(c.data.posteriorH0)}%.`,
  ]),
  so([
    'Si rifanno i conti nel mondo dove B è successo: le fasi si moltiplicano, cause indipendenti possono diventare dipendenti, e P(dati | H0) non è P(H0 | dati).',
    'The sums are redone in the world where B happened: stages multiply, independent causes can become dependent, and P(data | H0) is not P(H0 | data).',
  ]),
);

/** All connections as a square: the attacks on the left, as wide as the base rate; at the bottom, coloured, those that raise the alarm. */
const ALARM = hw.ALARM_DEFAULT;
const SQUARE_BASES = Object.freeze(hw.ALARM_BASES.filter((v) => v >= ALARM.base));

const squareFacts = byKey((base) => {
  const facts = hw.alarmFacts({ ...ALARM, base });
  return { base, joint: base * ALARM.sensitivity, others: (1 - base) * ALARM.fpr, alarmShare: facts.pAlarm, posterior: facts.posterior };
});

const squareFigure = (c) => ({
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 1.15,
  aspect: [0.5, 0.75],
  xTicks: [0, 0.5, 1],
  yTicks: [0, 0.5, 1],
  yName: inLang(c, ['allarme', 'alarm']),
  cells: [
    { x0: 0, x1: c.data.base, y0: 0, y1: 1, color: 1, alpha: 0.14 },
    { x0: 0, x1: c.data.base, y0: 0, y1: ALARM.sensitivity, color: 1, alpha: 0.8, part: 'product' },
    { x0: c.data.base, x1: 1, y0: 0, y1: ALARM.fpr, color: 0, alpha: 0.8, part: 'others' },
  ],
  texts: [
    { x: c.data.base, y: 0.95, dx: 6, align: 'left', text: inLang(c, ['← attacchi', '← attacks']), color: 1 },
    { x: (c.data.base + 1) / 2, y: 0.55, align: 'center', text: inLang(c, ['connessioni normali', 'normal connections']), color: 6 },
  ],
});

const conditionalFormula = explain(
  ['Come si rifanno i conti sapendo che B è successo?', 'How are the sums redone knowing that B happened?'],
  {
    pieces: {
      definition: { line: 0 },
      product: { line: 1, text: 'P(A ∩ B) = P(A | B) P(B)' },
      total: { line: 2 },
    },
    params: { base: 0.1 },
    controls: (c) => [slider('base', SQUARE_BASES, (v, F) => [`Attacchi: ${F.hundred(v)} su 100`, `Attacks: ${F.hundred(v)} in 100`])(c)],
    data: (p) => squareFacts(p.base),
    figure: squareFigure,
    label: ['Tutte le connessioni come un quadrato: a sinistra gli attacchi, in basso, colorate, quelle che fanno scattare l\'allarme', 'All connections as a square: the attacks on the left, at the bottom, coloured, those that raise the alarm'],
  },
  tell((c) => [
    `Il quadrato sono tutte le connessioni. A sinistra la striscia degli attacchi, ${c.F.hundred(c.data.base)} su 100; in basso, colorate, quelle che fanno scattare l'allarme.`,
    `The square is all the connections. On the left the strip of the attacks, ${c.F.hundred(c.data.base)} in 100; at the bottom, coloured, those that raise the alarm.`,
  ]),
  light('product', (c) => [
    `Il rosso sono gli attacchi con allarme: P(allarme | attacco) P(attacco), altezza per larghezza. ${c.F.hundred(ALARM.sensitivity)} su 100 di ${c.F.hundred(c.data.base)} su 100 fa ${c.F.num(c.data.joint, 4)}.`,
    `The red is the attacks with an alarm: P(alarm | attack) P(attack), height times width. ${c.F.hundred(ALARM.sensitivity)} in 100 of ${c.F.hundred(c.data.base)} in 100 makes ${c.F.num(c.data.joint, 4)}.`,
  ]),
  light(['total', 'others'], (c) => [
    `Tutto l'allarme è rosso più blu, i falsi allarmi delle connessioni normali: la probabilità totale somma i due casi. Qui P(allarme) = ${c.F.num(c.data.alarmShare, 4)}.`,
    `The whole alarm is red plus blue, the false alarms of normal connections: total probability adds the two cases. Here P(alarm) = ${c.F.num(c.data.alarmShare, 4)}.`,
  ]),
  light('definition', (c) => [
    `P(attacco | allarme) è la parte rossa dell'area colorata, P(A ∩ B)/P(B): qui ${c.F.hundred(c.data.posterior)} allarmi su 100 sono attacchi.`,
    `P(attack | alarm) is the red share of the coloured area, P(A ∩ B)/P(B): here ${c.F.hundred(c.data.posterior)} alarms in 100 are attacks.`,
  ]),
  pick(
    (c) => [`Con ${c.F.hundred(ALARM.base)} attacco su 100, quanti allarmi sono veri?`, `With ${c.F.hundred(ALARM.base)} attack in 100, how many alarms are real?`],
    [
      [(c) => [`Circa ${c.F.hundred(squareFacts(ALARM.base).posterior)} su 100`, `About ${c.F.hundred(squareFacts(ALARM.base).posterior)} in 100`], true, ['La striscia rossa diventa sottilissima, mentre il blu dei falsi allarmi resta quasi uguale.', 'The red strip becomes very thin, while the blue of the false alarms stays nearly the same.']],
      [(c) => [`${c.F.hundred(ALARM.sensitivity)} su 100`, `${c.F.hundred(ALARM.sensitivity)} in 100`], false, ['Quella è P(allarme | attacco), l\'altezza del rosso: la domanda chiede P(attacco | allarme).', 'That is P(alarm | attack), the height of the red: the question asks for P(attack | alarm).']],
      [(c) => [`${c.F.hundred(ALARM.base)} su 100`, `${c.F.hundred(ALARM.base)} in 100`], false, ['Quello è il prima, senza allarme: l\'allarme alza molto la probabilità, anche se non fino in fondo.', 'That is the before, without an alarm: the alarm raises the probability a lot, though not all the way.']],
    ],
  ),
  move('base', (p) => p.base <= ALARM.base, (c) => [`Portate gli attacchi a ${c.F.hundred(ALARM.base)} su 100.`, `Bring the attacks to ${c.F.hundred(ALARM.base)} in 100.`], {
    after: (c) => [
      `Con ${c.F.hundred(c.data.base)} attacchi su 100 la striscia rossa è larga così, il blu resta: ${c.F.hundred(c.data.posterior)} allarmi su 100 sono attacchi, ${c.F.hundred(1 - c.data.posterior)} sono falsi.`,
      `With ${c.F.hundred(c.data.base)} attacks in 100 the red strip is this wide, the blue stays: ${c.F.hundred(c.data.posterior)} alarms in 100 are attacks, ${c.F.hundred(1 - c.data.posterior)} are false.`,
    ],
  }),
  so([
    'Si guarda solo dentro B: P(A | B) è la parte di B dove c\'è anche A. Il prodotto dà le aree, la probabilità totale le somma.',
    'One looks only inside B: P(A | B) is the share of B where A is too. The product gives the areas, total probability adds them up.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.10 Il teorema di Bayes: prior, verosimiglianza, posterior
// ---------------------------------------------------------------------------

const DAYS = Object.freeze(hw.campaign(hw.DEFAULT_SEED));
const INFORMED = hw.PRIORS.informed;

const bayesNumbers = once(() => {
  const first = DAYS[0];
  const all = DAYS.reduce((sum, d) => ({ clicks: sum.clicks + d.clicks, sent: sum.sent + d.sent }), { clicks: 0, sent: 0 });
  return {
    clicks: first.clicks,
    sent: first.sent,
    area: hw.likelihoodCurve(first.clicks, first.sent).area,
    firstWeight: hw.priorWeight(INFORMED, first.clicks, first.sent),
    lastWeight: hw.priorWeight(INFORMED, all.clicks, all.sent),
  };
});

const bayesSection = explain(
  ['Come si passa da P(E | H) a P(H | E)?', 'How do we get from P(E | H) to P(H | E)?'],
  { pieces: blocks(5), data: bayesNumbers },
  light('b1', [
    'Il teorema rovescia il condizionamento. Tre pezzi: il prior, quello che si sa prima; la verosimiglianza, quanto bene ogni valore spiega i dati; il posterior, che li unisce.',
    'The theorem turns conditioning around. Three pieces: the prior, what is known before; the likelihood, how well each value explains the data; the posterior, which joins them.',
  ]),
  pick(
    ['La verosimiglianza è una probabilità su θ?', 'Is the likelihood a probability over θ?'],
    [
      [['No: la sua area non è 1', 'No: its area is not 1'], true, (c) => [`È una funzione di θ con i dati fermi: per ${c.F.int(c.data.clicks)} clic su ${c.F.int(c.data.sent)}, scalata a massimo 1, ha area ${c.F.num(c.data.area, 3)}.`, `It is a function of θ with the data fixed: for ${c.F.int(c.data.clicks)} clicks out of ${c.F.int(c.data.sent)}, scaled to a maximum of 1, its area is ${c.F.num(c.data.area, 3)}.`]],
      [['Sì', 'Yes'], false, ['No: dice quanto bene ogni θ spiega i dati, e la sua area non è 1. Diventa una probabilità solo con il prior.', 'No: it says how well each θ explains the data, and its area is not 1. It becomes a probability only with the prior.']],
      [['Solo con un prior piatto', 'Only with a flat prior'], false, ['Con un prior piatto il posterior ha la sua forma, ma la verosimiglianza da sola non è una probabilità su θ.', 'With a flat prior the posterior has its shape, but the likelihood alone is not a probability over θ.']],
    ],
    { hide: 'b1' },
  ),
  light('b2', [
    'L\'aggiornamento va a passi: il posterior di oggi è il prior di domani, e un dato alla volta o tutti insieme, in qualunque ordine, dà lo stesso risultato.',
    'Updating goes in steps: today\'s posterior is tomorrow\'s prior, and one datum at a time or all together, in any order, gives the same result.',
  ]),
  spot('b4', ['Toccate il paragrafo con i numeri della campagna.', 'Tap the paragraph with the numbers of the campaign.'], {
    after: (c) => [
      `Questo: dopo il primo giorno il prior pesa ${c.F.hundred(c.data.firstWeight.w)} su 100, dopo dieci giorni ${c.F.hundred(c.data.lastWeight.w)}, e la media a posteriori è quasi la frequenza osservata.`,
      `This one: after the first day the prior weighs ${c.F.hundred(c.data.firstWeight.w)} in 100, after ten days ${c.F.hundred(c.data.lastWeight.w)}, and the posterior mean is nearly the observed frequency.`,
    ],
  }),
  so([
    'Moltiplicando il prior per la verosimiglianza, e dividendo per la probabilità dei dati: il posterior. Con un prior Beta e dati binomiali è una formula.',
    'By multiplying the prior by the likelihood, and dividing by the probability of the data: the posterior. With a Beta prior and binomial data it is a formula.',
  ]),
);

/** The probability of an attack after one alarm, and after a second detector too, as the base rate goes from 1 in 10,000 to 1 in 2. */
const SECOND = hw.SECOND_DETECTOR;
const BASE_LOW = -4;
const BASE_HIGH = Math.log10(0.5);

const afterAlarms = (base) => {
  const [one, two] = hw.evidenceChain(base, [{ ...ALARM, fired: true }, { ...SECOND, fired: true }]);
  return { one: one.posterior, two: two.posterior, ratio: one.lr, second: two.lr };
};

const oddsCurves = once(() => ({
  oneLine: along((x) => afterAlarms(10 ** x).one, BASE_LOW, BASE_HIGH, 90),
  twoLine: along((x) => afterAlarms(10 ** x).two, BASE_LOW, BASE_HIGH, 90),
  priorLine: along((x) => 10 ** x, BASE_LOW, BASE_HIGH, 90),
}));

const oddsFacts = byKey((base) => {
  const after = afterAlarms(base);
  return { ...oddsCurves(), base, one: after.one, two: after.two, ratio: after.ratio, second: after.second, priorOdds: hw.odds(base), postOdds: hw.odds(base) * after.ratio };
});

const oddsFigure = (c) => ({
  x0: BASE_LOW,
  x1: BASE_HIGH,
  y0: 0,
  y1: 1.02,
  xTicks: [-4, -3, -2, -1],
  yTicks: [0, 0.5, 1],
  xFormat: (v) => `1/${c.F.int(Math.round(10 ** -v))}`,
  xName: inLang(c, ['attacchi nel traffico', 'attacks in the traffic']),
  yName: inLang(c, ['P(attacco | allarmi)', 'P(attack | alarms)']),
  curves: [
    { points: c.data.priorLine, color: 6, width: 1.5, dashed: true, part: 'prior' },
    { points: c.data.twoLine, color: 2, width: 2, part: 'times' },
    { points: c.data.oneLine, color: 1, width: 2, part: 'bayes' },
  ],
  markers: [
    { x: Math.log10(c.data.base), y: c.data.one, color: 1, radius: 6, part: 'bayes', say: () => `${c.F.hundred(c.data.one)} / 100` },
    { x: Math.log10(c.data.base), y: c.data.two, color: 2, radius: 5, part: 'times', say: () => `${c.F.hundred(c.data.two)} / 100` },
  ],
});

const bayesFormula = explain(
  ['Quanto vale un allarme, e da che cosa dipende?', 'What is an alarm worth, and what does it depend on?'],
  {
    pieces: {
      bayes: { line: 0 },
      odds: { line: 1, text: 'O(H | E) = O(H) · P(E | H)/P(E | ¬H)' },
      times: { line: 1, text: ['quote a posteriori = quote a priori × rapporto di verosimiglianza', 'posterior odds = prior odds × likelihood ratio'] },
      parameter: { line: 2 },
    },
    params: { base: ALARM.base },
    controls: (c) => [slider('base', hw.ALARM_BASES, (v, F) => [`Attacchi nel traffico: 1 su ${F.int(Math.round(1 / v))}`, `Attacks in the traffic: 1 in ${F.int(Math.round(1 / v))}`])(c)],
    data: (p) => oddsFacts(p.base),
    figure: oddsFigure,
    label: ['La probabilità di un attacco dopo un allarme dell\'IDS, e dopo un secondo rilevatore, al variare degli attacchi nel traffico', 'The probability of an attack after an IDS alarm, and after a second detector, as the attacks in the traffic vary'],
  },
  tell([
    'La curva rossa dice quanto è probabile un attacco dopo un allarme dell\'IDS, al variare di quanti attacchi ci sono nel traffico. La tratteggiata è il prima.',
    'The red curve says how likely an attack is after an IDS alarm, as the number of attacks in the traffic varies. The dashed one is the before.',
  ]),
  light('bayes', (c) => [
    `Bayes: P(attacco | allarme) = P(allarme | attacco) P(attacco)/P(allarme). Con 1 attacco su ${c.F.int(Math.round(1 / c.data.base))} fa ${c.F.hundred(c.data.one)} su 100.`,
    `Bayes: P(attack | alarm) = P(alarm | attack) P(attack)/P(alarm). With 1 attack in ${c.F.int(Math.round(1 / c.data.base))} it makes ${c.F.hundred(c.data.one)} in 100.`,
  ]),
  light('odds', (c) => [
    `In quote è una moltiplicazione: le quote a priori, ${c.F.sig(c.data.priorOdds, 2)}, per il rapporto di verosimiglianza ${c.F.num(c.data.ratio, 1)}, fanno ${c.F.sig(c.data.postOdds, 2)}.`,
    `In odds it is a multiplication: the prior odds, ${c.F.sig(c.data.priorOdds, 2)}, times the likelihood ratio ${c.F.num(c.data.ratio, 1)}, make ${c.F.sig(c.data.postOdds, 2)}.`,
  ]),
  pick(
    ['Se gli attacchi diventano più rari, l\'allarme vale di più o di meno?', 'If attacks become rarer, is the alarm worth more or less?'],
    [
      [['Di meno', 'Less'], true, ['Il rapporto di verosimiglianza resta uguale, ma moltiplica quote a priori più piccole: più allarmi sono falsi.', 'The likelihood ratio stays the same, but it multiplies smaller prior odds: more alarms are false.']],
      [['Di più', 'More'], false, ['Al contrario: le quote a priori scendono, e il posterior con loro.', 'The other way round: the prior odds drop, and the posterior with them.']],
      [['Uguale', 'The same'], false, ['Il rilevatore è lo stesso, ma il posterior dipende anche dal prior.', 'The detector is the same, but the posterior depends on the prior too.']],
    ],
  ),
  move('base', (p) => p.base <= 0.001, ['Portate gli attacchi a 1 su 1.000.', 'Bring the attacks to 1 in 1,000.'], {
    after: (c) => [
      `Con 1 attacco su ${c.F.int(Math.round(1 / c.data.base))} lo stesso allarme vale ${c.F.hundred(c.data.one)} su 100: il rilevatore non è cambiato, è cambiato il prior.`,
      `With 1 attack in ${c.F.int(Math.round(1 / c.data.base))} the same alarm is worth ${c.F.hundred(c.data.one)} in 100: the detector has not changed, the prior has.`,
    ],
  }),
  light('times', (c) => [
    `La curva verde aggiunge un secondo rilevatore indipendente, che moltiplica le quote ancora per ${c.F.int(c.data.second)}: qui si arriva a ${c.F.hundred(c.data.two)} su 100, in qualunque ordine.`,
    `The green curve adds a second, independent detector, which multiplies the odds again by ${c.F.int(c.data.second)}: here it reaches ${c.F.hundred(c.data.two)} in 100, in any order.`,
  ]),
  so([
    'Dal rilevatore e dal prior insieme: quote a priori per rapporto di verosimiglianza. Con un parametro continuo, la somma diventa un integrale.',
    'From the detector and the prior together: prior odds times likelihood ratio. With a continuous parameter, the sum becomes an integral.',
  ]),
);

/** The Beta(3, 17) prior of the click rate, and the posterior after the first d days of the campaign. */
const DAY_STEPS = Object.freeze(Array.from({ length: DAYS.length + 1 }, (_, d) => d));
const RATE_TOP = 0.4;
const DENSITY_TOP = 26;

const dayFacts = byKey((days) => {
  const seen = DAYS.slice(0, days);
  const clicks = seen.reduce((s, d) => s + d.clicks, 0);
  const sent = seen.reduce((s, d) => s + d.sent, 0);
  const weight = hw.priorWeight(INFORMED, clicks, sent);
  const [a, b] = [INFORMED[0] + clicks, INFORMED[1] + sent - clicks];
  return {
    days,
    clicks,
    sent,
    share: weight.w,
    priorMean: weight.priorMean,
    observed: weight.mle,
    posteriorMean: weight.posteriorMean,
    seen: INFORMED[0] + INFORMED[1],
    priorLine: along((x) => hw.betaDensity(x, INFORMED[0], INFORMED[1]), 0, RATE_TOP, 160),
    posteriorLine: along((x) => Math.min(hw.betaDensity(x, a, b), DENSITY_TOP), 0, RATE_TOP, 160),
  };
});

const dayFigure = (c) => ({
  x0: 0,
  x1: RATE_TOP,
  y0: 0,
  y1: DENSITY_TOP,
  xTicks: [0, 0.1, 0.2, 0.3, 0.4],
  yTicks: [0, 10, 20],
  xFormat: (v) => `${c.F.hundred(v)}%`,
  xName: inLang(c, ['tasso di clic θ', 'click rate θ']),
  yName: inLang(c, ['densità', 'density']),
  curves: [
    { points: c.data.priorLine, color: 6, width: 1.8, dashed: true, part: 'prior' },
    { points: c.data.posteriorLine, color: 1, width: 2, part: 'posterior' },
  ],
  lines: [
    { a: c.data.priorMean, b: 0, along: 'y', color: 6, width: 1, dashed: true, part: 'prior' },
    c.data.observed === null ? null : { a: c.data.observed, b: 0, along: 'y', color: 2, width: 1.5, part: 'observed' },
    { a: c.data.posteriorMean, b: 0, along: 'y', color: 1, width: 1.5, part: 'posterior' },
  ].filter(Boolean),
});

const weightFormula = explain(
  ['Il prior o i dati: chi decide la stima?', 'The prior or the data: who decides the estimate?'],
  {
    pieces: {
      posterior: { line: 0, text: '(a + k)/(a + b + n)' },
      prior: { line: 0, text: 'a/(a + b)' },
      observed: { line: 0, text: 'k/n' },
      weight: { line: 0, text: 'w = (a + b)/(a + b + n)' },
    },
    params: { days: 0 },
    controls: (c) => [slider('days', DAY_STEPS, (v, F) => [`Giorni di campagna: ${F.int(v)}`, `Days of campaign: ${F.int(v)}`])(c)],
    data: (p) => dayFacts(p.days),
    figure: dayFigure,
    label: ['Il prior Beta(3, 17) del tasso di clic e il posterior dopo i primi giorni della campagna, con le loro medie e la frequenza osservata', 'The Beta(3, 17) prior of the click rate and the posterior after the first days of the campaign, with their means and the observed frequency'],
  },
  tell((c) => [
    `La tratteggiata è il prior Beta(${c.F.int(INFORMED[0])}, ${c.F.int(INFORMED[1])}): prima della campagna il tasso di clic sta intorno al ${c.F.hundred(c.data.priorMean)}%. La rossa è il posterior dopo i giorni di campagna.`,
    `The dashed one is the Beta(${c.F.int(INFORMED[0])}, ${c.F.int(INFORMED[1])}) prior: before the campaign the click rate is around ${c.F.hundred(c.data.priorMean)}%. The red one is the posterior after the days of campaign.`,
  ]),
  move('days', (p) => p.days >= 1, ['Aggiungete il primo giorno della campagna.', 'Add the first day of the campaign.'], {
    after: (c) => [
      `${c.F.int(c.data.clicks)} clic su ${c.F.int(c.data.sent)} e-mail: il posterior si sposta e si stringe, con media ${c.F.num(100 * c.data.posteriorMean, 1)}%.`,
      `${c.F.int(c.data.clicks)} clicks out of ${c.F.int(c.data.sent)} e-mails: the posterior moves and narrows, with mean ${c.F.num(100 * c.data.posteriorMean, 1)}%.`,
    ],
  }),
  light(['posterior', 'prior', 'observed'], [
    'La media a posteriori sta sempre fra la media a priori, a/(a + b), e la frequenza osservata, k/n, la riga verde: è una loro media pesata.',
    'The posterior mean always lies between the prior mean, a/(a + b), and the observed frequency, k/n, the green line: it is a weighted mean of the two.',
  ]),
  light('weight', (c) => [
    `Il peso del prior è w: il prior vale come a + b = ${c.F.int(c.data.seen)} e-mail già viste. Qui, con ${c.F.int(c.data.sent)} e-mail, w = ${c.F.num(100 * c.data.share, 1)}%.`,
    `The weight of the prior is w: the prior counts as a + b = ${c.F.int(c.data.seen)} e-mails already seen. Here, with ${c.F.int(c.data.sent)} e-mails, w = ${c.F.num(100 * c.data.share, 1)}%.`,
  ]),
  pick(
    ['Dopo dieci giorni, quanto peserà ancora il prior?', 'After ten days, how much will the prior still weigh?'],
    [
      [(c) => [`Circa ${c.F.hundred(dayFacts(DAYS.length).share)} su 100`, `About ${c.F.hundred(dayFacts(DAYS.length).share)} in 100`], true, (c) => [`w = ${c.F.int(c.data.seen)}/(${c.F.int(c.data.seen)} + ${c.F.int(dayFacts(DAYS.length).sent)}): i dati crescono, il prior resta lo stesso.`, `w = ${c.F.int(c.data.seen)}/(${c.F.int(c.data.seen)} + ${c.F.int(dayFacts(DAYS.length).sent)}): the data grow, the prior stays the same.`]],
      [['Come il primo giorno', 'As on the first day'], false, ['No: a + b resta fermo, mentre n cresce di giorno in giorno, e w scende.', 'No: a + b stays put, while n grows day by day, and w drops.']],
      [['Niente', 'Nothing'], false, ['Qualcosa pesa sempre: w scende come 1/n, ma non arriva a 0.', 'It always weighs something: w drops as 1/n, but does not reach 0.']],
    ],
  ),
  move('days', (p) => p.days >= DAYS.length, ['Portate la campagna a dieci giorni.', 'Bring the campaign to ten days.'], {
    after: (c) => [
      `${c.F.int(c.data.clicks)} clic su ${c.F.int(c.data.sent)}: il prior pesa ${c.F.num(100 * c.data.share, 1)}%, e la media a posteriori, ${c.F.num(100 * c.data.posteriorMean, 2)}%, è vicina al ${c.F.num(100 * (c.data.observed ?? c.data.priorMean), 2)}% osservato.`,
      `${c.F.int(c.data.clicks)} clicks out of ${c.F.int(c.data.sent)}: the prior weighs ${c.F.num(100 * c.data.share, 1)}%, and the posterior mean, ${c.F.num(100 * c.data.posteriorMean, 2)}%, is close to the observed ${c.F.num(100 * (c.data.observed ?? c.data.priorMean), 2)}%.`,
    ],
  }),
  so([
    'Tutti e due, con pesi a + b e n: all\'inizio conta il prior, poi i dati. Il prior vale come tante e-mail già viste.',
    'Both, with weights a + b and n: at first the prior counts, then the data. The prior counts as so many e-mails already seen.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.11 Prior e verosimiglianze al lavoro
// ---------------------------------------------------------------------------

const examplesNumbers = once(() => {
  const before = hw.networkPosterior({});
  const edr = hw.networkPosterior({ edr: true });
  const both = hw.networkPosterior({ edr: true, signature: true });
  return { alarm: hw.alarmFacts(ALARM), compromise: [before.compromise, edr.compromise], phishing: [edr.phishing, both.phishing], exploit: both.exploit };
});

const examplesSection = explain(
  ['Dove lavorano prior e verosimiglianze?', 'Where do priors and likelihoods work?'],
  { pieces: blocks(1), data: examplesNumbers },
  pick(
    ['Dopo un allarme dell\'IDS, quanto è probabile un attacco?', 'After an IDS alarm, how likely is an attack?'],
    [
      [(c) => [`Circa ${c.F.hundred(c.data.alarm.posterior)} su 100`, `About ${c.F.hundred(c.data.alarm.posterior)} in 100`], true, (c) => [`Gli attacchi sono ${c.F.hundred(c.data.alarm.base)} su 100: le quote a priori pesano più del rapporto di verosimiglianza, ${c.F.num(c.data.alarm.lrPlus, 1)}.`, `Attacks are ${c.F.hundred(c.data.alarm.base)} in 100: the prior odds weigh more than the likelihood ratio, ${c.F.num(c.data.alarm.lrPlus, 1)}.`]],
      [(c) => [`${c.F.hundred(c.data.alarm.sensitivity)} su 100`, `${c.F.hundred(c.data.alarm.sensitivity)} in 100`], false, ['Quella è P(allarme | attacco), la sensibilità: con così pochi attacchi, molti allarmi sono falsi.', 'That is P(alarm | attack), the sensitivity: with so few attacks, many alarms are false.']],
      [(c) => [`${c.F.hundred(c.data.alarm.fpr)} su 100`, `${c.F.hundred(c.data.alarm.fpr)} in 100`], false, ['Quelli sono i falsi allarmi fra le connessioni normali: dopo un allarme, l\'attacco è molto più probabile.', 'Those are the false alarms among normal connections: after an alarm, an attack is much more likely.']],
    ],
    { hide: 'b0' },
  ),
  light('b0', [
    'Cinque usi: il tasso di base di un allarme, una rete bayesiana per il triage, il test sequenziale di Wald, un tasso stimato con prior diversi, il filtro naive Bayes.',
    'Five uses: the base rate of an alarm, a Bayesian network for triage, Wald\'s sequential test, a rate estimated with different priors, the naive Bayes filter.',
  ]),
  tell((c) => [
    `Nella rete un allarme dell'EDR porta la compromissione da ${c.F.hundred(c.data.compromise[0])} a ${c.F.hundred(c.data.compromise[1])} su 100; poi la firma porta l'exploit a ${c.F.hundred(c.data.exploit)} e il phishing da ${c.F.hundred(c.data.phishing[0])} a ${c.F.hundred(c.data.phishing[1])}.`,
    `In the network an EDR alarm takes the compromise from ${c.F.hundred(c.data.compromise[0])} to ${c.F.hundred(c.data.compromise[1])} in 100; then the signature takes the exploit to ${c.F.hundred(c.data.exploit)} and the phishing from ${c.F.hundred(c.data.phishing[0])} to ${c.F.hundred(c.data.phishing[1])}.`,
  ]),
  so([
    'Ovunque una prova arriva e cambia quanto si crede a un\'ipotesi: allarmi, triage, accessi, tassi da stimare, messaggi da filtrare.',
    'Wherever evidence arrives and changes how much a hypothesis is believed: alarms, triage, logins, rates to estimate, messages to filter.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.12 Vantaggi, limiti e influenza del prior
// ---------------------------------------------------------------------------

const REASONABLE = Object.freeze(['uniform', 'jeffreys', 'informed']);

const limitsNumbers = once(() => {
  const rows = hw.priorSensitivity();
  const last = rows[rows.length - 1];
  const above = REASONABLE.map((key) => last.priors[key].above);
  const { wald, jeffreys } = hw.coverageCurves().summary;
  const far = hw.bvmFacts(hw.DEFAULT_SEED).at(-1);
  return {
    days: last.days,
    lowest: Math.min(...above),
    highest: Math.max(...above),
    wrongMean: last.priors.wrong.mean,
    waldMean: wald.mean,
    waldMin: wald.min,
    jeffreysMean: jeffreys.mean,
    emails: far.n,
    flat: far.uniform.mean,
    stubborn: far.wrong.mean,
  };
});

const limitsSection = explain(
  ['Quanto conta il prior, e quando smette di contare?', 'How much does the prior matter, and when does it stop?'],
  { pieces: blocks(5), data: limitsNumbers },
  light('b0', [
    'I vantaggi: la risposta è la probabilità che si chiede davvero, P(ipotesi | dati), e quello che si sapeva prima entra in modo dichiarato.',
    'The advantages: the answer is the probability really asked for, P(hypothesis | data), and what was known before comes in openly.',
  ]),
  light('b1', [
    'I limiti: il prior è una scelta, da dichiarare e difendere; anche la verosimiglianza è un modello, e può sbagliare.',
    'The limitations: the prior is a choice, to be declared and defended; the likelihood is a model too, and can be wrong.',
  ]),
  pick(
    ['Dopo dieci giorni, i prior ragionevoli sono d\'accordo?', 'After ten days, do the reasonable priors agree?'],
    [
      [['Sì, quasi', 'Yes, nearly'], true, (c) => [`P(tasso > 10%) va dal ${c.F.num(100 * c.data.lowest, 1)}% al ${c.F.num(100 * c.data.highest, 1)}%. Quello sbagliato porta ancora la media al ${c.F.num(100 * c.data.wrongMean, 1)}%.`, `P(rate > 10%) goes from ${c.F.num(100 * c.data.lowest, 1)}% to ${c.F.num(100 * c.data.highest, 1)}%. The wrong one still drags the mean to ${c.F.num(100 * c.data.wrongMean, 1)}%.`]],
      [['No, per niente', 'No, not at all'], false, (c) => [`Sì invece: P(tasso > 10%) va dal ${c.F.num(100 * c.data.lowest, 1)}% al ${c.F.num(100 * c.data.highest, 1)}%.`, `They do: P(rate > 10%) goes from ${c.F.num(100 * c.data.lowest, 1)}% to ${c.F.num(100 * c.data.highest, 1)}%.`]],
      [['Sì, anche quello sbagliato', 'Yes, even the wrong one'], false, (c) => [`Quello sbagliato no: porta ancora la media al ${c.F.num(100 * c.data.wrongMean, 1)}%.`, `Not the wrong one: it still drags the mean to ${c.F.num(100 * c.data.wrongMean, 1)}%.`]],
    ],
    { hide: 'b2' },
  ),
  spot('b3', ['Toccate il paragrafo su credibilità e confidenza.', 'Tap the paragraph about credibility and confidence.'], {
    after: (c) => [
      `Questo: con n = 40 l'intervallo di Wald copre in media ${c.F.num(100 * c.data.waldMean, 1)}% e nel caso peggiore ${c.F.num(100 * c.data.waldMin, 1)}%; quello bayesiano con il prior di Jeffreys ${c.F.num(100 * c.data.jeffreysMean, 1)}%.`,
      `This one: with n = 40 the Wald interval covers ${c.F.num(100 * c.data.waldMean, 1)}% on average and ${c.F.num(100 * c.data.waldMin, 1)}% in the worst case; the Bayesian one with Jeffreys' prior ${c.F.num(100 * c.data.jeffreysMean, 1)}%.`,
    ],
  }),
  light('b4', (c) => [
    `Bernstein-von Mises: con tanti dati il posterior diventa normale e il prior non conta più. Dopo ${c.F.int(c.data.emails)} e-mail il prior piatto e quello sbagliato danno ${c.F.num(100 * c.data.flat, 2)}% e ${c.F.num(100 * c.data.stubborn, 2)}%.`,
    `Bernstein-von Mises: with plenty of data the posterior becomes normal and the prior no longer counts. After ${c.F.int(c.data.emails)} e-mails the flat and the wrong prior give ${c.F.num(100 * c.data.flat, 2)}% and ${c.F.num(100 * c.data.stubborn, 2)}%.`,
  ]),
  so([
    'Molto con pochi dati, poco con tanti: per questo si dichiara, e si rifà il conto con più prior.',
    'A lot with little data, little with plenty: that is why it is declared, and the sum is redone with several priors.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-modes': modesSection,
  'th-modes/formula-1': modesFormula,
  'th-implications': implicationsSection,
  'th-implications/formula-1': implicationsFormula,
  'th-lln': lawSection,
  'th-lln/formula-1': lawFormula,
  'th-clt': cltSection,
  'th-clt/formula-1': cltFormula,
  'th-results': resultsSection,
  'th-root': rootSection,
  'th-root/formula-1': rootFormula,
  'th-independence': independenceSection,
  'th-independence/formula-1': independenceFormula,
  'th-speed': speedSection,
  'th-speed/formula-1': speedFormula,
  'th-conditional': conditionalSection,
  'th-conditional/formula-1': conditionalFormula,
  'th-bayes': bayesSection,
  'th-bayes/formula-1': bayesFormula,
  'th-bayes/formula-2': weightFormula,
  'th-examples': examplesSection,
  'th-limits': limitsSection,
});

export default GUIDES;
