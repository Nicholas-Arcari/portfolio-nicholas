// src/pages/statistics/theory/guides/homework4.js
// Le guide della teoria dell'Homework #4, per chi non conosce la statistica:
// di ogni sezione, riquadro di formule e tabella la domanda a cui risponde, e
// pochi passi con parole di tutti i giorni (chartkit/kitSteps.js, explain).
// La chiave e' il posto del testo: 'sezione', 'sezione/formula-1' e
// 'sezione/table-1', contati dentro la sezione (TheoryPage.jsx). I pezzi di
// una formula si trovano dal loro testo, uguale nelle due lingue o scritto in
// tutte e due; quelli di una tabella da righe, colonne e caselle; quelli di
// una sezione dai blocchi. I piccoli grafici disegnano quello che dice il
// testo, con le parti chiamate come i suoi pezzi, cosi' che si accendono
// insieme; i loro comandi esistono solo nella guida. I numeri vengono dalla
// libreria dell'homework, con i dati, i semi e gli hacker della pagina:
// nessuno e' scritto a mano. La pagina carica queste guide dopo di se'
// (Theory4.jsx).
import * as hw from '../../hw4/homework4.js';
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

/** A tick of a logarithmic axis of any size: 10^v. */
const tenTo = (v) => (v === 0 ? '1' : `10^${v}`);

/** The law of the scores as the page opens: the mixture of the outcomes of Homework #3, with p = 0.2. */
const LAW = hw.scoreLaw(hw.DEFAULT_DIST, hw.DEFAULT_P);

/** The four laws of the page, and their names. */
const LAW_NAMES = Object.freeze({
  outcome: ['la mistura della pagina', 'the page\'s mixture'],
  binomial: ['Bin(10; 0,3)', 'Bin(10, 0.3)'],
  uniform: ['l\'uniforme su 0..10', 'the uniform on 0..10'],
  beta: ['10 Beta(2, 5)', '10 Beta(2, 5)'],
});
const lawOf = byKey((dist) => hw.scoreLaw(dist, hw.DEFAULT_P));

// ---------------------------------------------------------------------------
// 1.1 Una passata: le statistiche correnti
// ---------------------------------------------------------------------------

const streamingSection = explain(
  ['Si può calcolare la varianza senza tenere i dati?', 'Can the variance be computed without keeping the data?'],
  { pieces: blocks(2) },
  light('b0', [
    'Il metodo a due passate tiene i dati: prima la media, poi i quadrati degli scarti. Quello a una passata tiene pochi numeri e li aggiorna a ogni valore nuovo.',
    'The two-pass method keeps the data: first the mean, then the squared deviations. The one-pass method keeps a few numbers and updates them at every new value.',
  ]),
  pick(
    ['Un monitor di rete vede milioni di pacchetti: quale metodo?', 'A network monitor sees millions of packets: which method?'],
    [
      [['Una passata, con Welford', 'One pass, with Welford'], true, ['Tiene tre numeri, n, la media e SS, e non conserva i pacchetti: costa come la formula da manuale ed è stabile.', 'It keeps three numbers, n, the mean and SS, and stores no packets: it costs as much as the textbook formula and is stable.']],
      [['Due passate', 'Two passes'], false, ['Dovrebbe conservare tutti i pacchetti per rileggerli: troppi per la memoria.', 'It would have to store every packet to read them again: too many for the memory.']],
      [['La formula da manuale', 'The textbook formula'], false, ['È a una passata, ma sottrae due numeri enormi quasi uguali: in virgola mobile perde le cifre.', 'It is one pass, but it subtracts two huge, nearly equal numbers: in floating point it loses digits.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'A una passata ci sono due metodi: quello da manuale tiene Σx e Σx², ed è instabile; Knuth e Welford tengono la media corrente e SS, con lo stesso costo, e sono stabili.',
    'There are two one-pass methods: the textbook one keeps Σx and Σx², and is unstable; Knuth and Welford keep the running mean and SS, at the same cost, and are stable.',
  ]),
  so([
    'Sì: con una formula ricorsiva che aggiorna media e SS a ogni valore nuovo, senza conservare i dati e senza perdere cifre.',
    'Yes: with a recursive formula that updates the mean and SS at every new value, without storing the data and without losing digits.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 La formula ricorsiva di Knuth per la media
// ---------------------------------------------------------------------------

/** The data of the page as it opens, 2, 4, 4, 4, 5, 5, 7, 9, and every step of the recurrences on them. */
const DATA = hw.DEFAULT_DATA;
const steps = once(() => hw.welfordSteps(DATA));

const knuthNumbers = once(() => {
  const rows = steps();
  const before = rows.at(-2);
  const last = rows.at(-1);
  return { count: last.k, before: before.mean, newest: last.x, after: last.mean, half: (before.mean + last.x) / 2 };
});

const knuthSection = explain(
  ['Come si aggiorna una media senza rifare la somma?', 'How is a mean updated without redoing the sum?'],
  { pieces: blocks(3), data: knuthNumbers },
  light('b0', [
    'Tre passi: la grandezza dei primi k valori con quella dei primi k - 1, il contributo del valore nuovo a parte, tutto espresso con lo scarto δ_k dalla media vecchia.',
    'Three steps: the quantity of the first k values from that of the first k - 1, the contribution of the new value apart, everything written with the gap δ_k from the old mean.',
  ]),
  pick(
    (c) => [`La media dei primi ${c.F.int(c.data.count - 1)} dati è ${c.F.num(c.data.before, 2)}; arriva un ${c.F.int(c.data.newest)}. E ora?`, `The mean of the first ${c.F.int(c.data.count - 1)} data is ${c.F.num(c.data.before, 2)}; a ${c.F.int(c.data.newest)} arrives. Now?`],
    [
      [(c) => [c.F.num(c.data.after, 2), c.F.num(c.data.after, 2)], true, (c) => [`M_${c.data.count} = M_${c.data.count - 1} + (${c.F.int(c.data.newest)} - M_${c.data.count - 1})/${c.F.int(c.data.count)}: la media si sposta di 1/${c.F.int(c.data.count)} della distanza.`, `M_${c.data.count} = M_${c.data.count - 1} + (${c.F.int(c.data.newest)} - M_${c.data.count - 1})/${c.F.int(c.data.count)}: the mean moves by 1/${c.F.int(c.data.count)} of the distance.`]],
      [(c) => [c.F.num(c.data.half, 2), c.F.num(c.data.half, 2)], false, ['Quello è a metà strada: il valore nuovo pesa uno su k, non metà.', 'That is halfway: the new value weighs one in k, not half.']],
      [(c) => [c.F.int(c.data.newest), c.F.int(c.data.newest)], false, ['La media non salta sul valore nuovo: ci si avvicina di una frazione 1/k.', 'The mean does not jump to the new value: it moves towards it by a fraction 1/k.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'La media nuova si sposta verso il valore nuovo di 1/k della distanza: resta grande quanto i dati, e il passo si riduce. È lo schema più semplice di approssimazione stocastica.',
    'The new mean moves towards the new value by 1/k of the distance: it stays as large as the data, and the step shrinks. It is the simplest scheme of stochastic approximation.',
  ]),
  so([
    'Spostandola verso il valore nuovo di una frazione 1/k della distanza: M_k = M_(k-1) + δ_k/k, senza rifare la somma.',
    'By moving it towards the new value by a fraction 1/k of the distance: M_k = M_(k-1) + δ_k/k, without redoing the sum.',
  ]),
);

const STEP_KS = Object.freeze(DATA.map((_, i) => i + 1).filter((k) => k >= 2));

const meanAt = byKey((k) => {
  const rows = steps();
  const row = rows[k - 1];
  return { k, row, path: rows.slice(0, k).map((r) => [r.k, r.mean]) };
});

const meanFigure = (c) => {
  const { k, row, path } = c.data;
  return {
    x0: 0.4,
    x1: DATA.length + 0.6,
    y0: 0,
    y1: 10.5,
    xTicks: DATA.map((_, i) => i + 1),
    yTicks: [0, 5, 10],
    xName: 'k',
    points: [{ xs: DATA.map((_, i) => i + 1), ys: [...DATA], color: 6, size: 5, say: (i, v) => `x_${c.F.int(i)} = ${c.F.int(v)}` }],
    segments: [{ list: [k, row.previous, k, row.x], color: 6 }],
    curves: [{ points: path, color: 0, width: 2, part: 'sum' }],
    arrows: [{ from: [k, row.previous], to: [k, row.mean], color: 2, width: 2.5, head: 8, part: 'delta' }],
    markers: [
      { x: k, y: row.x, color: 1, radius: 6, say: () => `x_${c.F.int(k)} = ${c.F.int(row.x)}` },
      { x: k, y: row.mean, color: 0, radius: 5, part: 'update', say: () => `M_${c.F.int(k)} = ${c.F.num(row.mean, 3)}` },
    ],
  };
};

const knuthFormula = explain(
  ['Di quanto si sposta la media a ogni valore?', 'How far does the mean move at each value?'],
  {
    pieces: {
      sum: { line: 0 },
      update: { line: 1, text: 'M_(k-1) + (x_k - M_(k-1))/k' },
      delta: { line: 1, text: 'δ_k/k' },
      start: { line: 1, text: 'M_1 = x_1' },
    },
    params: { k: STEP_KS[0] },
    controls: (c) => [slider('k', STEP_KS, (v, F) => [`Passo: k = ${F.int(v)}`, `Step: k = ${F.int(v)}`])(c)],
    data: (p) => meanAt(p.k),
    figure: meanFigure,
    label: ['I dati della pagina uno dopo l\'altro, la media corrente e il suo spostamento verso il valore nuovo', 'The data of the page one after the other, the running mean and its move towards the new value'],
  },
  tell((c) => [
    `I punti grigi sono i dati della pagina, ${DATA.join(', ')}, uno per passo. La linea blu è la media corrente fino al passo k = ${c.F.int(c.data.k)}.`,
    `The grey points are the data of the page, ${DATA.join(', ')}, one per step. The blue line is the running mean up to step k = ${c.F.int(c.data.k)}.`,
  ]),
  light('start', [
    'Si parte dal primo valore: M_1 = x_1. Da lì ogni valore nuovo sposta la media, senza rileggere i vecchi.',
    'It starts from the first value: M_1 = x_1. From there every new value moves the mean, without reading the old ones again.',
  ]),
  light(['update', 'delta'], (c) => [
    `Al passo ${c.F.int(c.data.k)} il valore nuovo è ${c.F.int(c.data.row.x)}, lo scarto dalla media vecchia ${c.F.num(c.data.row.delta, 3)}: la freccia verde sposta la media di δ_k/k = ${c.F.num(c.data.row.delta / c.data.k, 3)}.`,
    `At step ${c.F.int(c.data.k)} the new value is ${c.F.int(c.data.row.x)}, its gap from the old mean ${c.F.num(c.data.row.delta, 3)}: the green arrow moves the mean by δ_k/k = ${c.F.num(c.data.row.delta / c.data.k, 3)}.`,
  ]),
  pick(
    ['Al passo k, di quale parte della distanza si sposta la media?', 'At step k, by what part of the distance does the mean move?'],
    [
      [['1/k', '1/k'], true, ['Il valore nuovo è uno su k: sposta la media di 1/k della sua distanza, e il passo si fa sempre più corto.', 'The new value is one in k: it moves the mean by 1/k of its distance, and the step gets shorter and shorter.']],
      [['Metà', 'Half'], false, ['Così l\'ultimo valore peserebbe quanto tutti gli altri insieme: pesa invece uno su k.', 'Then the last value would weigh as much as all the others together: it weighs one in k instead.']],
      [['Tutta', 'All of it'], false, ['La media salterebbe sull\'ultimo valore, dimenticando i precedenti.', 'The mean would jump to the last value, forgetting the earlier ones.']],
    ],
  ),
  move('k', (p) => p.k >= STEP_KS.at(-1), (c) => [`Portate il passo a k = ${c.F.int(STEP_KS.at(-1))}.`, `Bring the step to k = ${c.F.int(STEP_KS.at(-1))}.`], {
    after: (c) => [
      `Al passo ${c.F.int(c.data.k)} la media passa da ${c.F.num(c.data.row.previous, 3)} a ${c.F.num(c.data.row.mean, 3)}: 1/${c.F.int(c.data.k)} della distanza da ${c.F.int(c.data.row.x)}.`,
      `At step ${c.F.int(c.data.k)} the mean goes from ${c.F.num(c.data.row.previous, 3)} to ${c.F.num(c.data.row.mean, 3)}: 1/${c.F.int(c.data.k)} of the distance from ${c.F.int(c.data.row.x)}.`,
    ],
  }),
  light('sum', [
    'È proprio la media: k M_k è la somma dei primi k valori, e la ricorsione la riscrive senza tenerla. La media corrente resta grande quanto i dati.',
    'It is the mean itself: k M_k is the sum of the first k values, and the recurrence rewrites it without keeping it. The running mean stays as large as the data.',
  ]),
  so([
    'Di 1/k della distanza dal valore nuovo: i primi valori la spostano molto, gli ultimi sempre meno.',
    'By 1/k of the distance from the new value: the first values move it a lot, the later ones less and less.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 La formula di Welford per SS e per la varianza
// ---------------------------------------------------------------------------

const welfordNumbers = once(() => {
  const last = steps().at(-1);
  return { count: last.k, ss: last.ss, s2: last.variance, population: last.population };
});

const welfordSection = explain(
  ['Come si aggiorna la somma dei quadrati degli scarti?', 'How is the sum of squared deviations updated?'],
  { pieces: blocks(7), data: welfordNumbers },
  light('b0', [
    'Gli stessi tre passi per SS_k: ogni scarto dalla media nuova è uno scarto dalla media vecchia meno lo spostamento della media, e il termine misto si annulla.',
    'The same three steps for SS_k: every deviation from the new mean is a deviation from the old mean minus the move of the mean, and the cross term vanishes.',
  ]),
  pick(
    ['Perché la SS di Welford non diventa mai negativa?', 'Why does Welford\'s SS never become negative?'],
    [
      [['I due scarti hanno lo stesso segno', 'The two gaps have the same sign'], true, ['L\'incremento è (x_k - M_(k-1))(x_k - M_k): la media nuova sta fra la vecchia e x_k, quindi i due fattori hanno lo stesso segno.', 'The increment is (x_k - M_(k-1))(x_k - M_k): the new mean lies between the old one and x_k, so the two factors have the same sign.']],
      [['Per fortuna', 'By luck'], false, ['Non è fortuna: ogni incremento è un prodotto di due numeri con lo stesso segno.', 'It is not luck: every increment is a product of two numbers with the same sign.']],
      [['Perché si arrotonda', 'Because it rounds'], false, ['Gli arrotondamenti non c\'entrano: è la forma dell\'incremento a garantirlo.', 'Rounding has nothing to do with it: the shape of the increment guarantees it.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'L\'incremento è il prodotto dei due scarti del valore nuovo, da prima e da dopo l\'aggiornamento della media (Welford, 1962): sempre ≥ 0.',
    'The increment is the product of the two gaps of the new value, from before and after the update of the mean (Welford, 1962): always ≥ 0.',
  ]),
  light('b4', [
    'La varianza della popolazione si aggiorna esattamente come una media. Nel codice si aggiornano M e SS, e si divide solo quando serve: tre righe.',
    'The population variance is updated exactly like a mean. In code one updates M and SS, and divides only when needed: three lines.',
  ]),
  spot('b6', ['Toccate il paragrafo su come unire due risultati parziali.', 'Tap the paragraph about merging two partial results.'], {
    after: [
      'Questo: la formula di Chan, Golub e LeVeque unisce due blocchi. Con un blocco di un solo valore è di nuovo Welford, con molti dà gli algoritmi paralleli.',
      'This one: the formula of Chan, Golub and LeVeque merges two blocks. With a block of a single value it is Welford again, with many it gives the parallel algorithms.',
    ],
  }),
  so((c) => [
    `Aggiungendo il prodotto dei due scarti del valore nuovo, da prima e da dopo: sugli ${c.F.int(c.data.count)} dati della pagina SS = ${c.F.num(c.data.ss, 2)} e s² = ${c.F.num(c.data.s2, 4)}.`,
    `By adding the product of the two gaps of the new value, before and after: on the ${c.F.int(c.data.count)} data of the page SS = ${c.F.num(c.data.ss, 2)} and s² = ${c.F.num(c.data.s2, 4)}.`,
  ]),
);

const ssAt = byKey((k) => ({ k, rows: steps(), row: steps()[k - 1] }));

const ssFigure = (c) => {
  const { k, rows } = c.data;
  const cells = [];
  rows.slice(0, k).forEach((r) => {
    const before = r.ss - r.increment;
    if (r.k < k) cells.push({ x0: r.k - 0.32, x1: r.k + 0.32, y0: 0, y1: r.ss, color: 0, alpha: 0.55, say: () => `SS_${c.F.int(r.k)} = ${c.F.num(r.ss, 3)}` });
    else {
      cells.push({ x0: r.k - 0.32, x1: r.k + 0.32, y0: 0, y1: before, color: 0, alpha: 0.55, part: 'old', say: () => `SS_${c.F.int(r.k - 1)} = ${c.F.num(before, 3)}` });
      cells.push({ x0: r.k - 0.32, x1: r.k + 0.32, y0: before, y1: r.ss, color: 1, alpha: 0.85, part: 'product', say: () => `+ ${c.F.num(r.increment, 3)}` });
    }
  });
  return {
    x0: 0.4,
    x1: DATA.length + 0.6,
    y0: 0,
    y1: Math.ceil(rows.at(-1).ss * 1.12),
    xTicks: DATA.map((_, i) => i + 1),
    yTicks: hw.niceTicks(0, rows.at(-1).ss, 5),
    xName: 'k',
    yName: 'SS_k',
    cells,
  };
};

const ssFormula = explain(
  ['Che cosa aggiunge a SS ogni valore nuovo?', 'What does each new value add to SS?'],
  {
    pieces: {
      old: { line: 0 },
      after: { line: 1 },
      product: { line: 2, text: '(x_k - M_(k-1)) (x_k - M_k)' },
      start: { line: 2, text: 'SS_1 = 0' },
    },
    params: { k: 5 },
    controls: (c) => [slider('k', STEP_KS, (v, F) => [`Passo: k = ${F.int(v)}`, `Step: k = ${F.int(v)}`])(c)],
    data: (p) => ssAt(p.k),
    figure: ssFigure,
    label: ['La somma dei quadrati degli scarti passo dopo passo, con l\'incremento dell\'ultimo valore in rosso', 'The sum of squared deviations step by step, with the increment of the last value in red'],
  },
  tell((c) => [
    `Le barre sono SS_k, la somma dei quadrati degli scarti dei primi k dati, passo dopo passo. Al passo ${c.F.int(c.data.k)} la parte rossa è quello che aggiunge il valore nuovo, ${c.F.int(c.data.row.x)}.`,
    `The bars are SS_k, the sum of squared deviations of the first k data, step by step. At step ${c.F.int(c.data.k)} the red part is what the new value, ${c.F.int(c.data.row.x)}, adds.`,
  ]),
  light('old', [
    'I primi k - 1 valori, misurati dalla media nuova, danno SS_(k-1) più un pezzetto: la media si è spostata, e i loro scarti con lei.',
    'The first k - 1 values, measured from the new mean, give SS_(k-1) plus a little: the mean has moved, and their deviations with it.',
  ]),
  light('product', (c) => [
    `L'incremento è il prodotto dei due scarti del valore nuovo: (${c.F.int(c.data.row.x)} - ${c.F.num(c.data.row.previous, 3)})(${c.F.int(c.data.row.x)} - ${c.F.num(c.data.row.mean, 3)}) = ${c.F.num(c.data.row.increment, 3)}. Hanno lo stesso segno: mai negativo.`,
    `The increment is the product of the two gaps of the new value: (${c.F.int(c.data.row.x)} - ${c.F.num(c.data.row.previous, 3)})(${c.F.int(c.data.row.x)} - ${c.F.num(c.data.row.mean, 3)}) = ${c.F.num(c.data.row.increment, 3)}. Same sign: never negative.`,
  ]),
  pick(
    ['Se il valore nuovo è uguale alla media vecchia, SS cresce di...', 'If the new value equals the old mean, SS grows by...'],
    [
      [['0', '0'], true, ['Lo scarto dalla media vecchia è 0, quindi il prodotto è 0 e anche la media resta ferma.', 'The gap from the old mean is 0, so the product is 0 and the mean stays put too.']],
      [['Il quadrato del valore', 'The square of the value'], false, ['Conta lo scarto dalla media, non il valore: un valore uguale alla media non aggiunge variabilità.', 'What counts is the gap from the mean, not the value: a value equal to the mean adds no spread.']],
      [['1', '1'], false, ['Conta lo scarto, che qui è 0: il prodotto è 0.', 'What counts is the gap, here 0: the product is 0.']],
    ],
  ),
  move('k', (p) => p.k >= STEP_KS.at(-1), (c) => [`Portate il passo a k = ${c.F.int(STEP_KS.at(-1))}.`, `Bring the step to k = ${c.F.int(STEP_KS.at(-1))}.`], {
    after: (c) => [
      `Al passo ${c.F.int(c.data.k)} SS = ${c.F.num(c.data.row.ss, 3)}: s² = SS/(k - 1) = ${c.F.num(c.data.row.variance, 4)}, la varianza della popolazione SS/k = ${c.F.num(c.data.row.population, 4)}.`,
      `At step ${c.F.int(c.data.k)} SS = ${c.F.num(c.data.row.ss, 3)}: s² = SS/(k - 1) = ${c.F.num(c.data.row.variance, 4)}, the population variance SS/k = ${c.F.num(c.data.row.population, 4)}.`,
    ],
  }),
  so([
    'Il prodotto dei due scarti del valore nuovo, dalla media vecchia e da quella nuova: un numero mai negativo, che costa una moltiplicazione.',
    'The product of the two gaps of the new value, from the old mean and from the new one: a number that is never negative, at the cost of one multiplication.',
  ]),
);

/** The first 1,000 scores of hacker 1 (the page's seed and law), and their running variances. */
const RUN_SIZE = 1000;
const run = once(() => hw.welfordSteps(Array.from({ length: RUN_SIZE }, hw.hackerScores(hw.DEFAULT_SEED, LAW, 0))));
const RUN_KS = Object.freeze([2, 10, 100, 1000]);

const varianceAt = byKey((k) => {
  const rows = run();
  const from = 1;
  const sample = rows.slice(from).map((r) => [Math.log10(r.k), r.variance]);
  const population = rows.slice(from).map((r) => [Math.log10(r.k), r.population]);
  return { k, row: rows[k - 1], sample, population, sigma2: LAW.variance };
});

const varianceFigure = (c) => ({
  x0: Math.log10(2),
  x1: Math.log10(RUN_SIZE),
  y0: 0,
  y1: 14,
  xTicks: [1, 2, 3],
  yTicks: [0, 5, 10],
  xFormat: powerOfTen(c),
  xName: 'k',
  lines: [
    { a: c.data.sigma2, b: 0, along: 'x', color: 6, width: 1.2, dashed: true },
    { a: Math.log10(c.data.k), b: 0, along: 'y', color: 6, width: 1, dashed: true },
  ],
  curves: [
    { points: c.data.population, color: 1, width: 1.8, part: 'population' },
    { points: c.data.sample, color: 0, width: 1.8, part: 'sample' },
  ],
  markers: [
    { x: Math.log10(c.data.k), y: c.data.row.variance, color: 0, radius: 5, part: 'sample', say: () => `s² = ${c.F.num(c.data.row.variance, 3)}` },
    { x: Math.log10(c.data.k), y: c.data.row.population, color: 1, radius: 5, part: 'population', say: () => `v = ${c.F.num(c.data.row.population, 3)}` },
  ],
});

const varianceFormula = explain(
  ['Che cosa diventa SS divisa per k - 1 o per k?', 'What does SS become divided by k - 1 or by k?'],
  {
    pieces: { sample: { line: 0 }, population: { line: 1 } },
    params: { k: RUN_KS[0] },
    controls: (c) => [slider('k', RUN_KS, (v, F) => [`Punteggi: k = ${F.int(v)}`, `Scores: k = ${F.int(v)}`])(c)],
    data: (p) => varianceAt(p.k),
    figure: varianceFigure,
    label: ['Le due varianze correnti dei primi 1.000 punteggi dell\'hacker 1, con la varianza vera tratteggiata', 'The two running variances of the first 1,000 scores of hacker 1, with the true variance dashed'],
  },
  tell((c) => [
    `I primi ${c.F.int(RUN_SIZE)} punteggi dell'hacker 1, uno dopo l'altro: in blu s_k², in rosso v_k. La tratteggiata è la varianza vera della legge, ${c.F.num(c.data.sigma2, 2)}.`,
    `The first ${c.F.int(RUN_SIZE)} scores of hacker 1, one after the other: in blue s_k², in red v_k. The dashed line is the true variance of the law, ${c.F.num(c.data.sigma2, 2)}.`,
  ]),
  light('sample', [
    's_k² = SS_k/(k - 1), la varianza campionaria: ha anche una sua ricorsione, che pesa la vecchia per (k - 2)/(k - 1) e aggiunge δ_k²/k.',
    's_k² = SS_k/(k - 1), the sample variance: it has a recurrence of its own, which weighs the old one by (k - 2)/(k - 1) and adds δ_k²/k.',
  ]),
  light('population', [
    'v_k = SS_k/k si aggiorna come una media: è la ricorsione di Knuth sui prodotti (x_k - M_(k-1))(x_k - M_k).',
    'v_k = SS_k/k is updated like a mean: it is Knuth\'s recurrence on the products (x_k - M_(k-1))(x_k - M_k).',
  ]),
  pick(
    ['Quale delle due sta sotto, a ogni k?', 'Which of the two lies below, at every k?'],
    [
      [['v_k', 'v_k'], true, ['v_k = ((k - 1)/k) s_k²: sempre un po\' sotto, e la differenza svanisce quando k cresce.', 'v_k = ((k - 1)/k) s_k²: always a little below, and the difference fades as k grows.']],
      [['s_k²', 's_k²'], false, ['s_k² divide per k - 1, un numero più piccolo: sta sopra.', 's_k² divides by k - 1, a smaller number: it lies above.']],
      [['Dipende dai dati', 'It depends on the data'], false, ['No: v_k = ((k - 1)/k) s_k² per qualunque dato.', 'No: v_k = ((k - 1)/k) s_k² for any data.']],
    ],
  ),
  move('k', (p) => p.k >= RUN_KS.at(-1), (c) => [`Portate i punteggi a k = ${c.F.int(RUN_KS.at(-1))}.`, `Bring the scores to k = ${c.F.int(RUN_KS.at(-1))}.`], {
    after: (c) => [
      `Con ${c.F.int(c.data.k)} punteggi s² = ${c.F.num(c.data.row.variance, 3)} e v = ${c.F.num(c.data.row.population, 3)}: con più dati si avvicinano tutte e due a ${c.F.num(c.data.sigma2, 2)}.`,
      `With ${c.F.int(c.data.k)} scores s² = ${c.F.num(c.data.row.variance, 3)} and v = ${c.F.num(c.data.row.population, 3)}: with more data both approach ${c.F.num(c.data.sigma2, 2)}.`,
    ],
  }),
  so([
    'Le due varianze: s² dividendo per k - 1, v dividendo per k. Si aggiornano tutte e due a ogni valore, e con tanti dati quasi coincidono.',
    'The two variances: s² dividing by k - 1, v dividing by k. Both are updated at every value, and with many data they nearly coincide.',
  ]),
);

const codeFormula = explain(
  ['Che cosa fanno le tre righe del codice?', 'What do the three lines of code do?'],
  { pieces: { delta: { line: 0 }, mean: { line: 1 }, ss: { line: 2 } } },
  light('delta', [
    'La prima riga misura lo scarto del valore nuovo dalla media vecchia, δ = x_k - M_(k-1).',
    'The first line measures the gap of the new value from the old mean, δ = x_k - M_(k-1).',
  ]),
  light('mean', [
    'La seconda sposta la media di δ/k: è la ricorsione di Knuth.',
    'The second moves the mean by δ/k: it is Knuth\'s recurrence.',
  ]),
  light('ss', [
    'La terza aggiunge a SS il prodotto di δ per x - mean, dove mean è già quella nuova: è la ricorsione di Welford.',
    'The third adds to SS the product of δ by x - mean, where mean is already the new one: it is Welford\'s recurrence.',
  ]),
  pick(
    ['Se si scambiano la seconda e la terza riga?', 'If the second and third lines are swapped?'],
    [
      [['SS cresce troppo', 'SS grows too much'], true, ['x - mean userebbe la media vecchia: l\'incremento diventerebbe δ² invece di ((k - 1)/k) δ², e SS sarebbe sbagliata.', 'x - mean would use the old mean: the increment would become δ² instead of ((k - 1)/k) δ², and SS would be wrong.']],
      [['Non cambia niente', 'Nothing changes'], false, ['Cambia: la terza riga deve vedere la media già aggiornata.', 'It does: the third line must see the mean already updated.']],
      [['La media sbaglia', 'The mean goes wrong'], false, ['La media resta giusta: è SS a usare la media sbagliata, quella vecchia.', 'The mean stays right: it is SS that uses the wrong mean, the old one.']],
    ],
  ),
  so([
    'Uno scarto, una media nuova, una SS nuova: tre numeri e tre operazioni per valore, nello stesso ordine.',
    'A gap, a new mean, a new SS: three numbers and three operations per value, in that order.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 La virgola mobile e la cancellazione catastrofica
// ---------------------------------------------------------------------------

/** The cancellation curve of the page: the first 1,000 scores of hacker 1 shifted by c = 10^0 ... 10^14, and the digits each formula keeps. */
const DIGITS = 16;
const digitsOf = (error) => (error === 0 ? DIGITS : Math.max(0, Math.min(DIGITS, -Math.log10(error))));
const stability = once(() => {
  const curve = hw.stabilityCurve();
  const at = (power) => curve.rows.find((r) => r.power === power);
  const lastBelow = (formula, limit) => curve.rows.filter((r) => r.errors[formula] < limit).at(-1).power;
  return {
    curve,
    at,
    naiveGone: curve.rows.find((r) => r.errors.naive >= 1).power,
    welfordFine: lastBelow('welford', 1e-6),
    welfordLast: at(hw.STABILITY_POWERS.at(-1)).errors.welford,
    twoPassLast: at(hw.STABILITY_POWERS.at(-1)).errors.twoPass,
  };
});

/** The table of the page, from the library: the three formulas on 4, 7, 13, 16 + c. */
const cancellation = once(() => {
  const rows = hw.cancellationRows();
  const row = (c) => rows.find((r) => r.offset === c);
  return { first: row(1e8).naive, negative: row(1e9).naive, zero: row(1e12).naive };
});

const floatSection = explain(
  ['Perché la formula da manuale sbaglia?', 'Why does the textbook formula go wrong?'],
  { pieces: blocks(4), data: stability },
  light('b0', [
    'Un double tiene circa 16 cifre. Sottrarre due numeri enormi e quasi uguali butta via le cifre uguali, e restano solo gli errori: è la cancellazione catastrofica.',
    'A double holds about 16 digits. Subtracting two huge, nearly equal numbers throws away the equal digits, and only the errors are left: it is catastrophic cancellation.',
  ]),
  pick(
    ['Per quali dati la formula da manuale è pericolosa?', 'For which data is the textbook formula dangerous?'],
    [
      [['Timestamp in millisecondi', 'Timestamps in milliseconds'], true, ['Valgono circa 1,8 × 10^12 e variano di poco: Σx² e (Σx)²/n sono enormi e quasi uguali.', 'They are about 1.8 × 10^12 and vary little: Σx² and (Σx)²/n are huge and nearly equal.']],
      [['Punteggi fra 0 e 10', 'Scores between 0 and 10'], false, ['Numeri piccoli e sparsi quanto la loro grandezza: le somme non cancellano niente.', 'Small numbers, as spread as they are large: the sums cancel nothing.']],
      [['Nessuno: è esatta', 'None: it is exact'], false, ['È esatta in aritmetica esatta; in virgola mobile ogni operazione arrotonda.', 'It is exact in exact arithmetic; in floating point every operation rounds.']],
    ],
    { hide: 'b3' },
  ),
  light('b2', (c) => [
    `Sui primi ${c.F.int(hw.STABILITY_SIZE)} punteggi dell'hacker 1 spostati di c, la formula da manuale perde ogni cifra da c = ${tenTo(c.data.naiveGone)}; Welford resta sotto 10^-6 fino a c = ${tenTo(c.data.welfordFine)}.`,
    `On the first ${c.F.int(hw.STABILITY_SIZE)} scores of hacker 1 shifted by c, the textbook formula loses every digit from c = ${tenTo(c.data.naiveGone)}; Welford stays below 10^-6 up to c = ${tenTo(c.data.welfordFine)}.`,
  ]),
  light('b3', [
    'Il numero di condizionamento κ ≈ c/σ dice quanto è difficile il problema: un metodo stabile perde circa log₁₀ κ cifre, la formula da manuale il doppio.',
    'The condition number κ ≈ c/σ says how hard the problem is: a stable method loses about log₁₀ κ digits, the textbook formula twice as many.',
  ]),
  so([
    'Perché sottrae due somme enormi e quasi uguali: per dati lontani dallo zero e poco sparsi perde due cifre per ogni fattore 10 di c.',
    'Because it subtracts two huge, nearly equal sums: for data far from zero and little spread it loses two digits for every factor of 10 in c.',
  ]),
);

const FLOAT_POWERS = Object.freeze([6, 8, 9, 12, 14]);
const FORMULA_COLORS = Object.freeze({ naive: 1, twoPass: 2, welford: 0 });

const digitsFigure = (c) => {
  const { curve } = stability();
  const power = c.params.power;
  const row = curve.rows.find((r) => r.power === power);
  const line = (formula) => curve.rows.map((r) => [r.power, digitsOf(r.errors[formula])]);
  return {
    x0: 0,
    x1: hw.STABILITY_POWERS.at(-1),
    y0: 0,
    y1: DIGITS + 1,
    xTicks: [0, 4, 8, 12],
    yTicks: [0, 4, 8, 12, 16],
    xFormat: tenTo,
    xName: 'c',
    yName: inLang(c, ['cifre giuste', 'correct digits']),
    lines: [{ a: power, b: 0, along: 'y', color: 6, width: 1, dashed: true }],
    curves: hw.FORMULAS.map((f) => ({ points: line(f), color: FORMULA_COLORS[f], width: 2, part: f })),
    markers: hw.FORMULAS.map((f) => ({ x: power, y: digitsOf(row.errors[f]), color: FORMULA_COLORS[f], radius: 5, part: f, say: (x, y) => inLang(c, [`${c.F.num(y, 1)} cifre giuste`, `${c.F.num(y, 1)} correct digits`]) })),
  };
};

const floatTable = explain(
  ['Quale formula regge quando i dati sono numeri enormi?', 'Which formula holds up when the data are huge numbers?'],
  {
    pieces: {
      data: { col: 0 },
      naive: { col: 1 },
      twoPass: { col: 2 },
      welford: { col: 3 },
      negative: { cell: [2, 1] },
      zero: { cell: [3, 1] },
    },
    params: { power: FLOAT_POWERS[0] },
    controls: (c) => [slider('power', FLOAT_POWERS, (v) => [`Spostamento: c = ${tenTo(v)}`, `Shift: c = ${tenTo(v)}`])(c)],
    data: cancellation,
    figure: digitsFigure,
    label: ['Quante delle 16 cifre restano giuste a ogni spostamento c, per le tre formule, sui primi 1.000 punteggi dell\'hacker 1', 'How many of the 16 digits stay correct at every shift c, for the three formulas, on the first 1,000 scores of hacker 1'],
  },
  light('data', [
    'Quattro numeri, 4, 7, 13 e 16, spostati di c. La varianza vera resta 30 per ogni c: spostare i dati non cambia quanto sono sparsi.',
    'Four numbers, 4, 7, 13 and 16, shifted by c. The true variance stays 30 for every c: shifting the data does not change how spread they are.',
  ]),
  pick(
    ['A c = 10^9, che varianza dà la formula da manuale?', 'At c = 10^9, what variance does the textbook formula give?'],
    [
      [['Negativa: impossibile', 'Negative: impossible'], true, (c) => [`${c.F.num(c.data.negative, 2)}: una varianza non può essere negativa. Le cifre giuste sono finite nella sottrazione.`, `${c.F.num(c.data.negative, 2)}: a variance cannot be negative. The correct digits were lost in the subtraction.`]],
      [['30, giusta', '30, correct'], false, ['Lo è per le altre due formule. Quella da manuale a c = 10^9 sbaglia di molto.', 'It is for the other two formulas. The textbook one is far off at c = 10^9.']],
      [['Un po\' meno di 30', 'A little under 30'], false, (c) => ['Quello succede a c = 10^8, con ' + c.F.num(c.data.first, 2) + '. A 10^9 va molto peggio.', 'That happens at c = 10^8, with ' + c.F.num(c.data.first, 2) + '. At 10^9 it is much worse.']],
    ],
    { hide: 'negative' },
  ),
  light(['naive', 'zero'], [
    'La formula da manuale: giusta fino a 10^6, poi sbaglia, va sotto zero e infine dà 0, perché le due somme diventano lo stesso numero.',
    'The textbook formula: right up to 10^6, then wrong, below zero and finally 0, because the two sums become the same number.',
  ]),
  light(['twoPass', 'welford'], [
    'Le due passate e Welford danno 30 in ogni riga: tolgono la media prima di elevare al quadrato, e gli scarti restano piccoli.',
    'Two passes and Welford give 30 in every row: they take the mean away before squaring, and the deviations stay small.',
  ]),
  tell([
    'Il grafico fa lo stesso su 1.000 punteggi veri: quante delle 16 cifre restano giuste. La formula da manuale ne perde due per ogni fattore 10 di c, Welford una.',
    'The chart does the same on 1,000 real scores: how many of the 16 digits stay correct. The textbook formula loses two for every factor of 10 in c, Welford one.',
  ]),
  move('power', (p) => p.power >= 14, ['Portate lo spostamento a c = 10^14.', 'Bring the shift to c = 10^14.'], {
    after: (c) => {
      const s = stability();
      return [
        `A c = 10^14 cedono anche le altre: Welford sbaglia del ${c.F.num(s.welfordLast * 100, 1)}%, le due passate del ${c.F.num(s.twoPassLast * 100, 1)}%, perché la somma dei dati non è più esatta.`,
        `At c = 10^14 the others give way too: Welford is off by ${c.F.num(s.welfordLast * 100, 1)}%, two passes by ${c.F.num(s.twoPassLast * 100, 1)}%, because the sum of the data is no longer exact.`,
      ];
    },
  }),
  so([
    'Welford, o le due passate se si possono rileggere i dati. La formula da manuale va bene solo per numeri piccoli.',
    'Welford, or two passes if the data can be read again. The textbook formula is fine only for small numbers.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 Stimatori corretti e correzione di Bessel
// ---------------------------------------------------------------------------

/**
 * The hackers of the page, as the simulation runs them: DEFAULT_M hackers
 * with the page's seed and law, the three lines of Welford once per score,
 * read at the checkpoints up to 100 scores. The averages of s^2 and SS/n
 * and the coverage of the t interval are the page's own at those n.
 */
const SIM_NS = Object.freeze(hw.N_GRID.filter((n) => n <= 100));
const hackers = once(() => {
  const quantiles = SIM_NS.map((n) => hw.studentQuantile(0.975, n - 1));
  const sums = SIM_NS.map(() => ({ s2: 0, biased: 0, covered: 0 }));
  for (let j = 0; j < hw.DEFAULT_M; j++) {
    const draw = hw.hackerScores(hw.DEFAULT_SEED, LAW, j);
    let mean = 0;
    let ss = 0;
    let i = 0;
    for (let k = 1; k <= SIM_NS.at(-1); k++) {
      const x = draw();
      const delta = x - mean;
      mean += delta / k;
      ss += delta * (x - mean);
      if (k === SIM_NS[i]) {
        const s2 = ss / (k - 1);
        sums[i].s2 += s2;
        sums[i].biased += ss / k;
        if (Math.abs(mean - LAW.mu) <= quantiles[i] * Math.sqrt(s2 / k)) sums[i].covered += 1;
        i += 1;
      }
    }
  }
  return SIM_NS.map((n, i) => ({ n, s2: sums[i].s2 / hw.DEFAULT_M, biased: sums[i].biased / hw.DEFAULT_M, coverage: sums[i].covered / hw.DEFAULT_M }));
});
const atN = (n) => hackers().find((r) => r.n === n);

const biasNumbers = once(() => ({ two: atN(2), ten: atN(hw.SMALL_N), sigma2: LAW.variance }));

const biasSection = explain(
  ['Perché la varianza si divide per n - 1?', 'Why is the variance divided by n - 1?'],
  { pieces: blocks(4), data: biasNumbers },
  light('b0', [
    'Uno stimatore è corretto se in media dà il valore vero, per ogni valore del parametro e ogni numerosità. La distorsione è quanto sbaglia in media.',
    'An estimator is unbiased if on average it gives the true value, for every value of the parameter and every sample size. The bias is how much it misses on average.',
  ]),
  pick(
    ['Perché n - 1 e non n?', 'Why n - 1 and not n?'],
    [
      [['Un dato è servito a stimare la media', 'One datum went into estimating the mean'], true, ['Gli scarti si misurano dalla media del campione, che li rende i più piccoli possibile: un grado di libertà è speso, e n - 1 compensa.', 'The deviations are measured from the sample mean, which makes them as small as possible: one degree of freedom is spent, and n - 1 makes up for it.']],
      [['Per arrotondare', 'To round'], false, ['Non è un arrotondamento: con n la varianza sarebbe in media troppo piccola, di σ²/n.', 'It is not rounding: with n the variance would be too small on average, by σ²/n.']],
      [['Per dati normali soltanto', 'For normal data only'], false, ['La dimostrazione usa solo l\'indipendenza e la varianza finita: vale per ogni legge.', 'The proof uses only independence and a finite variance: it holds for every law.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `Nella simulazione le medie di s² cadono su σ² = ${c.F.num(c.data.sigma2, 2)}, quelle di SS/n restano sotto: ${c.F.num(c.data.two.biased, 3)} a n = 2, ${c.F.num(c.data.ten.biased, 3)} a n = ${c.F.int(hw.SMALL_N)}.`,
    `In the simulation the averages of s² land on σ² = ${c.F.num(c.data.sigma2, 2)}, those of SS/n stay below: ${c.F.num(c.data.two.biased, 3)} at n = 2, ${c.F.num(c.data.ten.biased, 3)} at n = ${c.F.int(hw.SMALL_N)}.`,
  ]),
  light('b3', [
    'Corretto non vuol dire migliore: s è distorto per σ, e per dati normali SS/(n + 1) sbaglia meno in media quadratica. La correttezza vale perché non dipende dal parametro.',
    'Unbiased does not mean best: s is biased for σ, and for normal data SS/(n + 1) has a smaller mean squared error. Unbiasedness is valued because it does not depend on the parameter.',
  ]),
  so([
    'Perché gli scarti dalla media del campione sono più piccoli di quelli dalla media vera: dividendo per n - 1 la varianza è giusta in media.',
    'Because the deviations from the sample mean are smaller than those from the true mean: dividing by n - 1 makes the variance right on average.',
  ]),
);

const biasFigure = (c) => {
  const rows = hackers();
  const s2 = LAW.variance;
  const n = c.params.n;
  const row = atN(n);
  const log = Math.log10;
  const theory = Array.from({ length: 61 }, (_, i) => {
    const m = 2 * 50 ** (i / 60);
    return [log(m), (s2 * (m - 1)) / m];
  });
  return {
    x0: log(2) - 0.05,
    x1: log(SIM_NS.at(-1)) + 0.05,
    y0: 0,
    y1: Math.ceil(s2 * 1.25),
    xTicks: SIM_NS.map(log),
    yTicks: [0, 2, 4, 6, 8],
    xFormat: (v) => c.F.int(Math.round(10 ** v)),
    xName: 'n',
    lines: [{ a: s2, b: 0, along: 'x', color: 0, width: 1.4, dashed: true, part: 'unbiased' }],
    curves: [{ points: theory, color: 1, width: 1.4, dashed: true, part: 'biased' }],
    segments: [{ list: [log(n), (s2 * (n - 1)) / n, log(n), s2], color: 3, part: 'bias' }],
    points: [
      { xs: rows.map((r) => log(r.n)), ys: rows.map((r) => r.s2), color: 0, size: 6, part: 'unbiased', say: (x, y) => `E[s²] ≈ ${c.F.num(y, 3)}` },
      { xs: rows.map((r) => log(r.n)), ys: rows.map((r) => r.biased), color: 1, size: 6, part: 'biased', say: (x, y) => `E[SS/n] ≈ ${c.F.num(y, 3)}` },
    ],
    markers: [
      { x: log(n), y: row.s2, color: 0, radius: 6, part: 'unbiased', say: () => `E[s²] ≈ ${c.F.num(row.s2, 3)}` },
      { x: log(n), y: row.biased, color: 1, radius: 6, part: 'biased', say: () => `E[SS/n] ≈ ${c.F.num(row.biased, 3)}` },
    ],
  };
};

const biasFormula = explain(
  ['Quale delle due varianze è giusta in media?', 'Which of the two variances is right on average?'],
  {
    pieces: {
      mean: { line: 0 },
      split: { line: 1 },
      expected: { line: 2 },
      unbiased: { line: 3, text: 'E[s_n²] = σ²' },
      biased: { line: 3, text: 'E[SS_n/n] = σ² (n - 1)/n' },
      bias: { line: 3, text: ['distorsione di SS_n/n = -σ²/n', 'bias of SS_n/n = -σ²/n'] },
    },
    params: { n: 2 },
    controls: (c) => [slider('n', SIM_NS, (v, F) => [`Punteggi per hacker: n = ${F.int(v)}`, `Scores per hacker: n = ${F.int(v)}`])(c)],
    data: (p) => ({ n: p.n, row: atN(p.n), sigma2: LAW.variance }),
    figure: biasFigure,
    label: ['Le medie di s² e di SS/n su 5.000 hacker a ogni n, con σ² e σ²(n - 1)/n tratteggiate', 'The averages of s² and SS/n over 5,000 hackers at every n, with σ² and σ²(n - 1)/n dashed'],
  },
  tell((c) => [
    `Ogni punto è la media su ${c.F.int(hw.DEFAULT_M)} hacker della pagina: in blu s² = SS/(n - 1), in rosso SS/n. La blu tratteggiata è la varianza vera, ${c.F.num(c.data.sigma2, 2)}.`,
    `Every point is the average over the page's ${c.F.int(hw.DEFAULT_M)} hackers: in blue s² = SS/(n - 1), in red SS/n. The blue dashed line is the true variance, ${c.F.num(c.data.sigma2, 2)}.`,
  ]),
  light('mean', [
    'La media del campione è corretta: in media dà μ, per ogni n.',
    'The sample mean is unbiased: on average it gives μ, for every n.',
  ]),
  light(['split', 'expected'], [
    'SS misura gli scarti dalla media del campione, non da quella vera: è più piccola di n(M - μ)², che in media vale σ². Così E[SS] = (n - 1)σ².',
    'SS measures the deviations from the sample mean, not the true one: it is smaller by n(M - μ)², which is σ² on average. So E[SS] = (n - 1)σ².',
  ]),
  light(['unbiased', 'biased'], (c) => [
    `A n = ${c.F.int(c.data.n)} la media di s² è ${c.F.num(c.data.row.s2, 3)}, quella di SS/n ${c.F.num(c.data.row.biased, 3)}: la teoria dice ${c.F.num(c.data.sigma2, 2)} e ${c.F.num((c.data.sigma2 * (c.data.n - 1)) / c.data.n, 3)}.`,
    `At n = ${c.F.int(c.data.n)} the average of s² is ${c.F.num(c.data.row.s2, 3)}, that of SS/n ${c.F.num(c.data.row.biased, 3)}: theory says ${c.F.num(c.data.sigma2, 2)} and ${c.F.num((c.data.sigma2 * (c.data.n - 1)) / c.data.n, 3)}.`,
  ]),
  pick(
    ['Quando n cresce, la distorsione di SS/n...', 'As n grows, the bias of SS/n...'],
    [
      [['Si riduce come 1/n', 'Shrinks like 1/n'], true, ['È -σ²/n: con tanti dati dividere per n o per n - 1 quasi non cambia.', 'It is -σ²/n: with many data dividing by n or by n - 1 hardly differs.']],
      [['Resta uguale', 'Stays the same'], false, ['È -σ²/n: si riduce, anche se non sparisce mai del tutto.', 'It is -σ²/n: it shrinks, though it never quite disappears.']],
      [['Cresce', 'Grows'], false, ['Al contrario: è -σ²/n, sempre più piccola.', 'The opposite: it is -σ²/n, smaller and smaller.']],
    ],
  ),
  move('n', (p) => p.n >= SIM_NS.at(-1), (c) => [`Portate i punteggi a n = ${c.F.int(SIM_NS.at(-1))}.`, `Bring the scores to n = ${c.F.int(SIM_NS.at(-1))}.`], {
    after: (c) => [
      `A n = ${c.F.int(c.data.n)} la distorsione -σ²/n vale ${c.F.num(-c.data.sigma2 / c.data.n, 4)}: il tratto giallo fra le due tratteggiate è quasi sparito.`,
      `At n = ${c.F.int(c.data.n)} the bias -σ²/n is ${c.F.num(-c.data.sigma2 / c.data.n, 4)}: the yellow stretch between the two dashed lines has almost gone.`,
    ],
  }),
  light('bias', [
    'La distorsione di SS/n è -σ²/n: si vede di più con pochi dati, ed è per questo che la correzione di Bessel conta proprio lì.',
    'The bias of SS/n is -σ²/n: it shows most with few data, which is why Bessel\'s correction matters right there.',
  ]),
  so([
    's² = SS/(n - 1): in media dà σ² a ogni n. SS/n sta sotto di σ²/n, che pesa con pochi dati.',
    's² = SS/(n - 1): on average it gives σ² at every n. SS/n lies below by σ²/n, which weighs with few data.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 La variabilità della media e della varianza campionarie
// ---------------------------------------------------------------------------

/** The variances of M_n and s_n^2 of a law at n = SMALL_N, against the value for normal data. */
const spreadOf = byKey((dist) => {
  const law = lawOf(dist);
  const ten = hw.samplingTheory(law, hw.SMALL_N);
  return { dist, law, ten, kappa: law.kurtosis + 3, ratio: ten.varVariance / ten.normalVariance };
});

const spreadSection = explain(
  ['Quanto può sbagliare una singola stima?', 'How far off can a single estimate be?'],
  { pieces: blocks(4), data: () => ({ page: spreadOf('outcome'), uniform: spreadOf('uniform') }) },
  light('b0', [
    'La correttezza riguarda il centro; la larghezza della distribuzione dice quanto può sbagliare una stima sola. Per Bienaymé le varianze di variabili indipendenti si sommano.',
    'Unbiasedness is about the centre; the width of the distribution says how far off a single estimate can be. By Bienaymé the variances of independent variables add up.',
  ]),
  pick(
    ['Per dimezzare l\'errore di una media servono...', 'To halve the error of a mean you need...'],
    [
      [['Dati quattro volte tanti', 'Four times as many data'], true, ['La varianza scende come 1/n, l\'errore standard come 1/√n: per dimezzarlo n va moltiplicato per 4.', 'The variance falls like 1/n, the standard error like 1/√n: to halve it n must be multiplied by 4.']],
      [['Il doppio dei dati', 'Twice as many data'], false, ['Il doppio dei dati divide l\'errore per √2, non per 2.', 'Twice the data divides the error by √2, not by 2.']],
      [['Metà dei dati', 'Half the data'], false, ['Con meno dati l\'errore cresce.', 'With fewer data the error grows.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Entrambe le varianze scendono come 1/n, quindi i due stimatori sono consistenti: con più dati la stima singola si avvicina al vero.',
    'Both variances fall like 1/n, so both estimators are consistent: with more data the single estimate gets closer to the truth.',
  ]),
  light('b3', (c) => [
    `La varianza di s² dipende dalle code: per la mistura della pagina κ = ${c.F.num(c.data.page.kappa, 2)}, per l'uniforme κ = ${c.F.num(c.data.uniform.kappa, 2)} e Var(s²) è ${c.F.num(c.data.uniform.ratio, 2)} volte il valore normale.`,
    `The variance of s² depends on the tails: for the page's mixture κ = ${c.F.num(c.data.page.kappa, 2)}, for the uniform κ = ${c.F.num(c.data.uniform.kappa, 2)} and Var(s²) is ${c.F.num(c.data.uniform.ratio, 2)} times the normal value.`,
  ]),
  so([
    'Di un errore standard, che scende come 1/√n: per la media σ/√n; per la varianza conta anche la forma delle code.',
    'By a standard error, which falls like 1/√n: for the mean σ/√n; for the variance the shape of the tails matters too.',
  ]),
);

const SPREAD_N = Object.freeze([2, 1e4]);
const spreadFigure = (c) => {
  const { law, ten } = c.data;
  const log = Math.log10;
  const s2 = law.variance;
  const grid = Array.from({ length: 61 }, (_, i) => SPREAD_N[0] * (SPREAD_N[1] / SPREAD_N[0]) ** (i / 60));
  const exact = (n) => law.mu4 / n - (s2 * s2 * (n - 3)) / (n * (n - 1));
  const at = log(hw.SMALL_N);
  return {
    x0: log(SPREAD_N[0]),
    x1: log(SPREAD_N[1]),
    y0: -4,
    y1: 2.6,
    xTicks: [1, 2, 3, 4],
    yTicks: [-4, -2, 0, 2],
    xFormat: powerOfTen(c),
    yFormat: tenTo,
    xName: 'n',
    lines: [{ a: at, b: 0, along: 'y', color: 6, width: 1, dashed: true }],
    curves: [
      { points: grid.map((n) => [log(n), log(s2 / n)]), color: 0, width: 2, part: 'mean' },
      { points: grid.map((n) => [log(n), log((2 * s2 * s2) / (n - 1))]), color: 6, width: 1.6, dashed: true, part: 'normal' },
      { points: grid.map((n) => [log(n), log(exact(n))]), color: 1, width: 2, part: 'variance' },
    ],
    markers: [
      { x: at, y: log(ten.varMean), color: 0, radius: 5, part: 'mean', say: () => `Var(M) = ${c.F.num(ten.varMean, 3)}` },
      { x: at, y: log(ten.normalVariance), color: 6, radius: 5, part: 'normal', say: () => `2σ⁴/(n - 1) = ${c.F.num(ten.normalVariance, 2)}` },
      { x: at, y: log(ten.varVariance), color: 1, radius: 5, part: 'variance', say: () => `Var(s²) = ${c.F.num(ten.varVariance, 2)}` },
    ],
  };
};

const spreadFormula = explain(
  ['Come si restringe l\'errore di media e varianza?', 'How does the error of mean and variance shrink?'],
  {
    pieces: {
      mean: { line: 0 },
      variance: { line: 1, text: 'μ₄/n - σ⁴ (n - 3)/(n (n - 1))' },
      kurtosis: { line: 1, text: 'σ⁴ (κ - 1)/n' },
      normal: { line: 2 },
      cov: { line: 3 },
    },
    params: { law: 0 },
    controls: (c) => [slider('law', hw.DISTRIBUTIONS.map((_, i) => i), (v) => [`Legge: ${LAW_NAMES[hw.DISTRIBUTIONS[v]][0]}`, `Law: ${LAW_NAMES[hw.DISTRIBUTIONS[v]][1]}`])(c)],
    data: (p) => spreadOf(hw.DISTRIBUTIONS[p.law]),
    figure: spreadFigure,
    label: ['Su assi logaritmici la varianza della media e quella di s² per n da 2 a 10.000, con la formula per dati normali tratteggiata', 'On logarithmic axes the variance of the mean and that of s² for n from 2 to 10,000, with the formula for normal data dashed'],
  },
  tell((c) => [
    `Assi logaritmici, per ${LAW_NAMES[c.data.dist][0]}: in blu la varianza della media, in rosso quella di s², tratteggiata la formula per dati normali. Scendono come rette di pendenza -1.`,
    `Logarithmic axes, for ${LAW_NAMES[c.data.dist][1]}: in blue the variance of the mean, in red that of s², dashed the formula for normal data. They fall as lines of slope -1.`,
  ]),
  light('mean', [
    'Var(M_n) = σ²/n: dieci volte i dati, un decimo della varianza. L\'errore standard scende come 1/√n.',
    'Var(M_n) = σ²/n: ten times the data, a tenth of the variance. The standard error falls like 1/√n.',
  ]),
  light(['variance', 'kurtosis'], (c) => [
    `La varianza di s² dipende da μ₄, cioè dalle code. A n = ${c.F.int(hw.SMALL_N)} vale ${c.F.num(c.data.ten.varVariance, 3)}, contro ${c.F.num(c.data.ten.normalVariance, 3)} della formula per dati normali.`,
    `The variance of s² depends on μ₄, that is on the tails. At n = ${c.F.int(hw.SMALL_N)} it is ${c.F.num(c.data.ten.varVariance, 3)}, against ${c.F.num(c.data.ten.normalVariance, 3)} from the formula for normal data.`,
  ]),
  pick(
    ['Code leggere, come l\'uniforme: la varianza di s² è...', 'Light tails, like the uniform: the variance of s² is...'],
    [
      [['Più piccola del valore normale', 'Smaller than the normal value'], true, ['Senza valori estremi i quadrati variano poco: κ < 3 e Var(s²) ≈ σ⁴(κ - 1)/n sta sotto 2σ⁴/n.', 'Without extreme values the squares vary little: κ < 3 and Var(s²) ≈ σ⁴(κ - 1)/n lies below 2σ⁴/n.']],
      [['Uguale', 'The same'], false, ['Lo è solo per κ = 3, come per la normale.', 'Only for κ = 3, as for the normal law.']],
      [['Più grande', 'Larger'], false, ['Più grande è con code pesanti, κ > 3. L\'uniforme ha κ = 1,8.', 'Larger is with heavy tails, κ > 3. The uniform has κ = 1.8.']],
    ],
  ),
  move('law', (p) => hw.DISTRIBUTIONS[p.law] === 'uniform', ['Scegliete l\'uniforme su 0..10.', 'Choose the uniform on 0..10.'], {
    after: (c) => [
      `Per l'uniforme κ = ${c.F.num(c.data.kappa, 2)}: a n = ${c.F.int(hw.SMALL_N)} la varianza di s² è ${c.F.num(c.data.ratio, 2)} volte quella della formula normale. La rossa sta sotto la tratteggiata.`,
      `For the uniform κ = ${c.F.num(c.data.kappa, 2)}: at n = ${c.F.int(hw.SMALL_N)} the variance of s² is ${c.F.num(c.data.ratio, 2)} times that of the normal formula. The red line lies below the dashed one.`,
    ],
  }),
  light('normal', (c) => {
    const page = spreadOf('outcome');
    return [
      `2σ⁴/(n - 1) vale solo con κ = 3. Per la mistura della pagina κ = ${c.F.num(page.kappa, 2)}, e a n = ${c.F.int(hw.SMALL_N)} la differenza è del ${c.F.int((page.ratio - 1) * 100)}%.`,
      `2σ⁴/(n - 1) holds only with κ = 3. For the page's mixture κ = ${c.F.num(page.kappa, 2)}, and at n = ${c.F.int(hw.SMALL_N)} the difference is ${c.F.int((page.ratio - 1) * 100)}%.`,
    ];
  }),
  light('cov', [
    'Cov(M, s²) = μ₃/n: con punteggi asimmetrici media e varianza si muovono insieme. La sezione 1.7 lo misura.',
    'Cov(M, s²) = μ₃/n: with skewed scores mean and variance move together. Section 1.7 measures it.',
  ]),
  so([
    'Come 1/n tutte e due: per la media basta σ², per la varianza servono anche le code, e la formula da libro vale solo per dati normali.',
    'Both like 1/n: for the mean σ² is enough, for the variance the tails matter too, and the textbook formula holds only for normal data.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Le distribuzioni campionarie
// ---------------------------------------------------------------------------

const samplingNumbers = once(() => ({
  skew: LAW.skewness,
  corr: LAW.mu3 / Math.sqrt(LAW.variance * (LAW.mu4 - LAW.variance ** 2)),
  slope: LAW.mu3 / LAW.variance,
}));

const samplingSection = explain(
  ['Che forma hanno le stime, da un campione all\'altro?', 'What shape do the estimates have, from one sample to the next?'],
  { pieces: blocks(3), data: samplingNumbers },
  light('b0', (c) => [
    `Per il limite centrale la media diventa normale, ma con punteggi asimmetrici lentamente: l'asimmetria è ${c.F.num(c.data.skew, 2)}/√n. La varianza campionaria ci mette ancora di più.`,
    `By the central limit theorem the mean becomes normal, but slowly with skewed scores: the skewness is ${c.F.num(c.data.skew, 2)}/√n. The sample variance takes even longer.`,
  ]),
  pick(
    ['Un hacker ha una media alta. La sua varianza tende a essere...', 'A hacker has a high mean. Their variance tends to be...'],
    [
      [['Alta anche lei', 'High as well'], true, (c) => [`Con punteggi asimmetrici media e varianza sono correlate: la correlazione tende a ${c.F.num(c.data.corr, 2)}.`, `With skewed scores mean and variance are correlated: the correlation tends to ${c.F.num(c.data.corr, 2)}.`]],
      [['Bassa', 'Low'], false, ['Al contrario: qui μ₃ > 0, e una media alta viene con una varianza alta.', 'The opposite: here μ₃ > 0, and a high mean comes with a high variance.']],
      [['Indipendente dalla media', 'Independent of the mean'], false, ['Lo è solo per dati normali: per ogni altra legge sono dipendenti.', 'Only for normal data: for every other law they are dependent.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', (c) => [
    `Media e varianza sono indipendenti solo per dati normali (Cochran, Lukacs). Qui si muovono insieme, lungo una retta di pendenza μ₃/σ² = ${c.F.num(c.data.slope, 2)}.`,
    `Mean and variance are independent only for normal data (Cochran, Lukacs). Here they move together, along a line of slope μ₃/σ² = ${c.F.num(c.data.slope, 2)}.`,
  ]),
  light('b2', [
    'Per dati normali (M - μ)/(s/√n) segue la t di Student: s è aleatoria e ingrossa le code, e l\'indipendenza fra M e s rende la legge esatta.',
    'For normal data (M - μ)/(s/√n) follows Student\'s t: s is random and fattens the tails, and the independence of M and s makes the law exact.',
  ]),
  so([
    'Quasi normale per la media, con n abbastanza grande; asimmetrica per la varianza; e con punteggi asimmetrici le due non sono indipendenti.',
    'Nearly normal for the mean, with n large enough; skewed for the variance; and with skewed scores the two are not independent.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 Dalla simulazione all'inferenza
// ---------------------------------------------------------------------------

const inferenceNumbers = once(() => ({
  two: atN(2).coverage,
  ten: atN(hw.SMALL_N).coverage,
  ties: Array.from(LAW.pmf).reduce((s, p) => s + p * p, 0),
  chiPage: hw.chiSquareCoverageLimit(LAW),
  chiUniform: hw.chiSquareCoverageLimit(lawOf('uniform')),
}));

const percent = (c, v) => `${c.F.num(100 * v, 1)}%`;

const inferenceSection = explain(
  ['Che cosa si può dire da un solo campione?', 'What can be said from a single sample?'],
  { pieces: blocks(4), data: inferenceNumbers },
  light('b1', [
    'Quattro risultati lo permettono: le stime sono corrette, si avvicinano al vero con più dati, hanno un errore standard s/√n, e una forma quasi normale.',
    'Four results make it possible: the estimates are unbiased, they get closer to the truth with more data, they have a standard error s/√n, and a nearly normal shape.',
  ]),
  pick(
    ['Un intervallo t al 95% su due punteggi soli: quante volte contiene il valore vero?', 'A 95% t interval on just two scores: how often does it contain the true value?'],
    [
      [['Meno del 95%', 'Less than 95%'], true, (c) => [`${percent(c, c.data.two)} degli hacker: l'asimmetria, la correlazione fra M e s e i pareggi lo abbassano.`, `${percent(c, c.data.two)} of the hackers: skewness, the correlation of M and s and the ties lower it.`]],
      [['Esattamente il 95%', 'Exactly 95%'], false, ['Lo sarebbe per dati normali. Questi punteggi sono asimmetrici.', 'It would be for normal data. These scores are skewed.']],
      [['Sempre', 'Always'], false, ['Nessun intervallo al 95% contiene sempre il valore vero.', 'No 95% interval always contains the true value.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `La copertura dell'intervallo t: ${percent(c, c.data.two)} a n = 2, ${percent(c, c.data.ten)} a n = ${c.F.int(hw.SMALL_N)}. A n = 2 i due punteggi coincidono con probabilità ${c.F.num(c.data.ties, 3)}, e l'intervallo è un punto.`,
    `The coverage of the t interval: ${percent(c, c.data.two)} at n = 2, ${percent(c, c.data.ten)} at n = ${c.F.int(hw.SMALL_N)}. At n = 2 the two scores coincide with probability ${c.F.num(c.data.ties, 3)}, and the interval is a point.`,
  ]),
  light('b3', (c) => [
    `L'intervallo per σ² presuppone dati normali e non migliora con n: tende a ${percent(c, c.data.chiPage)} per la mistura, a ${percent(c, c.data.chiUniform)} per l'uniforme.`,
    `The interval for σ² assumes normal data and does not improve with n: it tends to ${percent(c, c.data.chiPage)} for the mixture, to ${percent(c, c.data.chiUniform)} for the uniform.`,
  ]),
  so([
    'Una stima con il suo errore standard e un intervallo: per la media funziona quasi sempre, per la varianza solo con dati normali.',
    'An estimate with its standard error and an interval: for the mean it almost always works, for the variance only with normal data.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 Come è costruita la simulazione
// ---------------------------------------------------------------------------

const designSection = explain(
  ['Come si simulano tanti hacker con pochi conti?', 'How are many hackers simulated with few computations?'],
  { pieces: blocks(3) },
  light('b0', [
    'Ogni hacker ha due flussi di numeri casuali: uno per gli esiti, lo stesso dell\'Homework #3, e uno per i punteggi. Stesso seme, stessi esiti.',
    'Every hacker has two streams of random numbers: one for the outcomes, the same as in Homework #3, and one for the scores. Same seed, same outcomes.',
  ]),
  pick(
    ['Perché le stime a n = 10 e a n = 100 non sono indipendenti?', 'Why are the estimates at n = 10 and at n = 100 not independent?'],
    [
      [['Condividono i primi punteggi', 'They share the first scores'], true, ['Le tre righe di Welford si leggono strada facendo: la stima a n = 100 contiene i primi 10 punteggi dello stesso hacker.', 'The three lines of Welford are read along the way: the estimate at n = 100 contains the first 10 scores of the same hacker.']],
      [['Usano semi diversi', 'They use different seeds'], false, ['Il seme è lo stesso: è proprio per questo che non sono indipendenti.', 'The seed is the same: that is exactly why they are not independent.']],
      [['Lo sono', 'They are'], false, ['Non lo sono: una sola simulazione dà tutti gli n, e gli n vicini condividono i dati.', 'They are not: a single simulation gives every n, and nearby n share data.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Ogni hacker esegue le tre righe una volta per punteggio: le statistiche correnti a n = 2, 5, 10, ... sono proprio quelle dei primi n punteggi. Una simulazione sola dà tutti gli n.',
    'Every hacker runs the three lines once per score: the running statistics at n = 2, 5, 10, ... are exactly those of the first n scores. A single simulation gives every n.',
  ]),
  light('b2', [
    'I test usano α = 0,05 con la correzione di Holm. Rifiutano solo dove ci si aspetta: SS/n è distorta, la media a n = 10 non è ancora normale, media e varianza sono correlate.',
    'The tests use α = 0.05 with Holm\'s correction. They reject only where expected: SS/n is biased, the mean at n = 10 is not yet normal, mean and variance are correlated.',
  ]),
  so([
    'Leggendo le statistiche correnti strada facendo: una passata per hacker dà tutti gli n, al prezzo di stime che condividono i dati.',
    'By reading the running statistics along the way: one pass per hacker gives every n, at the price of estimates that share data.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-streaming': streamingSection,
  'th-knuth': knuthSection,
  'th-knuth/formula-1': knuthFormula,
  'th-welford': welfordSection,
  'th-welford/formula-1': ssFormula,
  'th-welford/formula-2': varianceFormula,
  'th-welford/formula-3': codeFormula,
  'th-float': floatSection,
  'th-float/table-1': floatTable,
  'th-bias': biasSection,
  'th-bias/formula-1': biasFormula,
  'th-spread': spreadSection,
  'th-spread/formula-1': spreadFormula,
  'th-sampling': samplingSection,
  'th-inference': inferenceSection,
  'th-design': designSection,
});

export default GUIDES;
