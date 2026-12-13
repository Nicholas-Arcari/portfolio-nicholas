// src/pages/statistics/theory/guides/homework6.js
// Le guide della teoria dell'Homework #6, per chi non conosce la statistica:
// di ogni sezione e riquadro di formule la domanda a cui risponde, e pochi
// passi con parole di tutti i giorni (chartkit/kitSteps.js, explain). La
// chiave e' il posto del testo: 'sezione' e 'sezione/formula-1', contati
// dentro la sezione (TheoryPage.jsx). I pezzi di una formula si trovano dal
// loro testo, uguale nelle due lingue o scritto in tutte e due; quelli di una
// sezione dai blocchi. I piccoli grafici disegnano quello che dice la
// formula, con le parti chiamate come i suoi pezzi, cosi' che si accendono
// insieme; i loro comandi esistono solo nella guida. I numeri vengono dalla
// libreria dell'homework e dalla pagina (protocollo per classe su NSL-KDD,
// seme 2026, l'esercizio di phishing): nessuno e' scritto a mano. La
// libreria porta con se' NSL-KDD: la pagina carica queste guide dopo di se'
// (Theory6.jsx).
import * as hw from '../../hw6/homework6.js';
import { permutationSample, TRY_COUNTS } from '../../hw6/view.js';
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

/** The pair of the page as it opens, protocol by class on the 22,544 connections of KDDTest+, and its names. */
const PROTOCOL_NAMES = Object.freeze(['TCP', 'UDP', 'ICMP']);
const CLASS_NAMES = Object.freeze([['normale', 'normal'], ['DoS', 'DoS'], ['Probe', 'Probe'], ['R2L', 'R2L'], ['U2R', 'U2R']]);
const CLASS_COLORS = Object.freeze([0, 1, 2, 3, 4]);
const [TCP, UDP, ICMP] = [0, 1, 2];
const [NORMAL, DOS] = [0, 1];

const proto = once(() => hw.tableStats(hw.nslTable(hw.DEFAULT_PAIR.x, hw.DEFAULT_PAIR.f).counts));
const className = (c, j) => inLang(c, CLASS_NAMES[j]);

// ---------------------------------------------------------------------------
// 1.1 Eventi indipendenti
// ---------------------------------------------------------------------------

const eventsSection = explain(
  ['Quando due eventi sono indipendenti?', 'When are two events independent?'],
  { pieces: blocks(4) },
  light('b0', [
    'Due eventi sono indipendenti quando la probabilità che capitino insieme è il prodotto delle loro probabilità: sapere che è successo uno non cambia l\'altro.',
    'Two events are independent when the probability that they happen together is the product of their probabilities: knowing that one happened does not change the other.',
  ]),
  pick(
    ['Normale e DoS non capitano mai insieme. Sono indipendenti?', 'Normal and DoS never happen together. Are they independent?'],
    [
      [['No, sono dipendenti', 'No, they are dependent'], true, ['Se una connessione è normale, non è DoS: saperlo cambia tutto. Incompatibili vuol dire dipendenti.', 'If a connection is normal, it is not DoS: knowing it changes everything. Incompatible means dependent.']],
      [['Sì, per forza', 'Yes, necessarily'], false, ['Al contrario: P(normale e DoS) = 0, mentre il prodotto delle due probabilità non è 0.', 'The other way round: P(normal and DoS) = 0, while the product of the two probabilities is not 0.']],
      [['Dipende dai dati', 'It depends on the data'], false, ['No: due eventi incompatibili con probabilità positive sono sempre dipendenti.', 'No: two incompatible events with positive probabilities are always dependent.']],
    ],
    { hide: 'b3' },
  ),
  light('b3', [
    'Indipendenza non è incompatibilità: due eventi che si escludono sono dipendenti quanto più non si può.',
    'Independence is not incompatibility: two events that exclude each other are as dependent as can be.',
  ]),
  spot('b2', ['Toccate il paragrafo dove l\'indipendenza a coppie non basta.', 'Tap the paragraph where pairwise independence is not enough.'], {
    after: [
      'Questo: due monete, testa la prima, testa la seconda, e monete uguali. Ogni coppia è indipendente, ma tutte e tre insieme hanno probabilità 1/4, non 1/8.',
      'This one: two coins, heads on the first, heads on the second, and equal coins. Every pair is independent, but all three together have probability 1/4, not 1/8.',
    ],
  }),
  so([
    'Quando P(A ∩ B) = P(A) P(B): sapere B non cambia la probabilità di A. Incompatibili vuol dire dipendenti, e con tre eventi le coppie non bastano.',
    'When P(A ∩ B) = P(A) P(B): knowing B does not change the probability of A. Incompatible means dependent, and with three events pairs are not enough.',
  ]),
);

/** P(class | protocol) for one class, and P(class) over all connections. */
const eventFacts = byKey((which) => {
  const s = proto();
  return { which, given: s.rowProfiles.map((row) => row[which]), share: s.colShares[which] };
});

const eventsFigure = (c) => ({
  x0: -0.6,
  x1: 2.6,
  y0: 0,
  y1: 1.1,
  xTicks: [0, 1, 2],
  yTicks: [0, 0.5, 1],
  xFormat: (v) => PROTOCOL_NAMES[Math.round(v)] ?? '',
  yFormat: (v) => `${c.F.hundred(v)}%`,
  yName: inLang(c, ['P(classe | protocollo)', 'P(class | protocol)']),
  cells: c.data.given.map((v, k) => ({ x0: k - 0.3, x1: k + 0.3, y0: 0, y1: v, color: CLASS_COLORS[c.data.which], alpha: 0.75, part: 'conditional', say: () => `${PROTOCOL_NAMES[k]}: ${c.F.num(100 * v, 1)}%` })),
  lines: [{ a: c.data.share, b: 0, along: 'x', color: 6, width: 2, dashed: true, part: 'marginal' }],
  texts: c.data.given.map((v, k) => ({ x: k, y: v, dy: -6, align: 'center', text: `${c.F.hundred(v)}%`, color: 6, part: 'conditional' })),
});

const eventsFormula = explain(
  ['Che cosa cambia sapendo il protocollo?', 'What changes once the protocol is known?'],
  {
    pieces: {
      product: { line: 0, text: 'P(A ∩ B) = P(A) P(B)' },
      conditional: { line: 0, text: 'P(A | B) = P(A)' },
      definition: { line: 0, text: 'P(A | B) = P(A ∩ B) / P(B)' },
    },
    params: { which: DOS },
    controls: (c) => [slider('which', [0, 1, 2, 3, 4], (v) => [`Classe: ${CLASS_NAMES[v][0]}`, `Class: ${CLASS_NAMES[v][1]}`])(c)],
    data: (p) => eventFacts(p.which),
    figure: eventsFigure,
    label: ['Per ogni protocollo la parte di connessioni di una classe, e la tratteggiata con la parte su tutte le connessioni', 'For every protocol the share of connections of a class, and the dashed line with the share over all connections'],
  },
  tell((c) => [
    `Le colonne sono i tre protocolli: l'altezza è la parte di connessioni ${className(c, c.data.which)} in quel protocollo. La tratteggiata è la parte su tutte, ${c.F.hundred(c.data.share)} su 100.`,
    `The columns are the three protocols: the height is the share of ${className(c, c.data.which)} connections in that protocol. The dashed line is the share over all, ${c.F.hundred(c.data.share)} in 100.`,
  ]),
  light(['conditional', 'marginal'], [
    'Indipendenti vorrebbe dire P(A | B) = P(A): sapere il protocollo non cambierebbe niente, e ogni colonna arriverebbe alla tratteggiata.',
    'Independent would mean P(A | B) = P(A): knowing the protocol would change nothing, and every column would reach the dashed line.',
  ]),
  pick(
    (c) => [`DoS: TCP ${c.F.hundred(eventFacts(DOS).given[TCP])}%, UDP ${c.F.hundred(eventFacts(DOS).given[UDP])}%, ICMP ${c.F.hundred(eventFacts(DOS).given[ICMP])}%. Indipendenti?`, `DoS: TCP ${c.F.hundred(eventFacts(DOS).given[TCP])}%, UDP ${c.F.hundred(eventFacts(DOS).given[UDP])}%, ICMP ${c.F.hundred(eventFacts(DOS).given[ICMP])}%. Independent?`],
    [
      [['No: il protocollo cambia molto', 'No: the protocol changes a lot'], true, ['Su UDP un DoS è rarissimo, su ICMP sono più di metà: la classe dipende dal protocollo, e si vede prima di qualunque test.', 'On UDP a DoS is very rare, on ICMP they are more than half: the class depends on the protocol, and it shows before any test.']],
      [['Sì', 'Yes'], false, ['Le colonne sono lontanissime dalla tratteggiata: sapere il protocollo cambia molto la probabilità.', 'The columns are very far from the dashed line: knowing the protocol changes the probability a lot.']],
      [['Solo per TCP', 'Only for TCP'], false, ['L\'indipendenza vale per tutte le colonne o per nessuna: qui UDP e ICMP sono lontanissime.', 'Independence holds for every column or for none: here UDP and ICMP are very far off.']],
    ],
  ),
  move('which', (p) => p.which === NORMAL, ['Scegliete la classe normale.', 'Choose the normal class.'], {
    after: (c) => [
      `Classe ${className(c, c.data.which)}: TCP ${c.F.hundred(c.data.given[TCP])}%, UDP ${c.F.hundred(c.data.given[UDP])}%, ICMP ${c.F.hundred(c.data.given[ICMP])}%, contro ${c.F.hundred(c.data.share)}% su tutte.`,
      `Class ${className(c, c.data.which)}: TCP ${c.F.hundred(c.data.given[TCP])}%, UDP ${c.F.hundred(c.data.given[UDP])}%, ICMP ${c.F.hundred(c.data.given[ICMP])}%, against ${c.F.hundred(c.data.share)}% over all.`,
    ],
  }),
  light('definition', [
    'P(A | B) = P(A ∩ B) / P(B): la condizionata guarda solo dentro B. Moltiplicando per P(B) torna la regola del prodotto, se A e B sono indipendenti.',
    'P(A | B) = P(A ∩ B) / P(B): the conditional looks only inside B. Multiplying by P(B) gives back the product rule, if A and B are independent.',
  ]),
  so([
    'Niente, se sono indipendenti: ogni colonna sarebbe alta come la tratteggiata. Su NSL-KDD invece il protocollo cambia molto la classe.',
    'Nothing, if they are independent: every column would be as high as the dashed line. On NSL-KDD, instead, the protocol changes the class a lot.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 Variabili indipendenti: distribuzioni congiunta, marginali e condizionate
// ---------------------------------------------------------------------------

const variablesSection = explain(
  ['Che cosa vuol dire che due variabili sono indipendenti?', 'What does it mean that two variables are independent?'],
  { pieces: blocks(3) },
  light('b0', [
    'La distribuzione congiunta dice tutto. Sommandola su una variabile si ha la marginale dell\'altra; dividendola per una marginale, una condizionata.',
    'The joint distribution says everything. Summing it over one variable gives the marginal of the other; dividing it by a marginal, a conditional.',
  ]),
  pick(
    ['Covarianza zero vuol dire variabili indipendenti?', 'Does zero covariance mean independent variables?'],
    [
      [['No', 'No'], true, ['Y = X² con X simmetrica ha covarianza zero, ed è una funzione di X: più dipendente di così non si può.', 'Y = X² with a symmetric X has zero covariance, and it is a function of X: it cannot be more dependent than that.']],
      [['Sì', 'Yes'], false, ['La covarianza vede solo le relazioni lineari: Y = X² con X simmetrica ha covarianza zero.', 'The covariance sees only linear relations: Y = X² with a symmetric X has zero covariance.']],
      [['Solo per variabili categoriali', 'Only for categorical variables'], false, ['Per le categoriali la covarianza non è nemmeno definita: lì serve il chi quadrato.', 'For categorical variables the covariance is not even defined: there the chi-square is needed.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Indipendenti vuol dire che ogni condizionata di F, una per valore di X, è uguale alla marginale di F. Il chi quadrato coglie qualunque dipendenza, non solo quella lineare.',
    'Independent means that every conditional of F, one per value of X, equals the marginal of F. The chi-square catches any dependence, not only a linear one.',
  ]),
  so([
    'Che sapere X non cambia la legge di F: tutte le condizionate uguali alla marginale. La covarianza zero non basta a dirlo.',
    'That knowing X does not change the law of F: every conditional equal to the marginal. Zero covariance is not enough to say it.',
  ]),
);

/** The class of the connections of every protocol, and of all of them: observed, or as independence would have it. */
const VIEWS = Object.freeze([0, 1]);

const stackFacts = byKey((view) => {
  const s = proto();
  const stacks = [...s.rowProfiles, s.colShares].map((profile, k) => (view === 1 && k < s.rowProfiles.length ? s.colShares : profile));
  return { view, stacks, total: s.N, icmpDos: s.rowProfiles[ICMP][DOS], allDos: s.colShares[DOS] };
});

const stackFigure = (c) => {
  const cells = [];
  const texts = [];
  c.data.stacks.forEach((profile, k) => {
    let low = 0;
    profile.forEach((share, j) => {
      cells.push({ x0: k - 0.32, x1: k + 0.32, y0: low, y1: low + share, color: CLASS_COLORS[j], alpha: 0.75, part: k < 3 ? 'conditional' : 'marginal' });
      if (k === 3 && share >= 0.05) texts.push({ x: k + 0.38, y: low + share / 2, dy: 4, align: 'left', text: className(c, j), color: CLASS_COLORS[j], part: 'marginal' });
      low += share;
    });
  });
  return {
    x0: -0.6,
    x1: 4.4,
    y0: 0,
    y1: 1,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 0.5, 1],
    xFormat: (v) => [...PROTOCOL_NAMES, inLang(c, ['tutte', 'all'])][Math.round(v)] ?? '',
    yFormat: (v) => `${c.F.hundred(v)}%`,
    cells,
    texts,
  };
};

const variablesFormula = explain(
  ['Come si vede che classe e protocollo dipendono?', 'How does one see that class and protocol depend?'],
  {
    pieces: { marginal: { line: 0 }, conditional: { line: 1 }, independent: { line: 2 } },
    params: { view: 0 },
    controls: (c) => [slider('view', VIEWS, (v) => (v ? ['Barre: sotto indipendenza', 'Bars: under independence'] : ['Barre: osservate', 'Bars: observed']))(c)],
    data: (p) => stackFacts(p.view),
    figure: stackFigure,
    label: ['Per ogni protocollo, e per tutte le connessioni, come si dividono le classi', 'For every protocol, and for all connections, how the classes split'],
  },
  tell([
    'Ogni barra è un protocollo, divisa per classe: blu normale, rosso DoS, verde Probe, giallo R2L. L\'ultima barra, tutte, guarda tutte le connessioni.',
    'Each bar is a protocol, split by class: blue normal, red DoS, green Probe, yellow R2L. The last bar, all, looks at all connections.',
  ]),
  light('marginal', (c) => [
    `La marginale somma la congiunta su una variabile: l'ultima barra è la classe delle ${c.F.int(c.data.total)} connessioni, qualunque sia il protocollo.`,
    `The marginal sums the joint over one variable: the last bar is the class of the ${c.F.int(c.data.total)} connections, whatever the protocol.`,
  ]),
  light('conditional', (c) => [
    `La condizionata divide per la marginale: ogni barra dice come si dividono le classi dentro un protocollo. Su ICMP i DoS sono ${c.F.hundred(c.data.icmpDos)} su 100, su tutte ${c.F.hundred(c.data.allDos)}.`,
    `The conditional divides by the marginal: each bar says how the classes split within a protocol. On ICMP DoS are ${c.F.hundred(c.data.icmpDos)} in 100, over all ${c.F.hundred(c.data.allDos)}.`,
  ]),
  pick(
    ['Se fossero indipendenti, come sarebbero le barre?', 'If they were independent, what would the bars look like?'],
    [
      [['Tutte uguali all\'ultima', 'All equal to the last one'], true, ['Ogni condizionata sarebbe uguale alla marginale: il protocollo non direbbe niente sulla classe.', 'Every conditional would equal the marginal: the protocol would say nothing about the class.']],
      [['Tutte di un solo colore', 'All of one colour'], false, ['Un solo colore vorrebbe dire una sola classe: l\'indipendenza chiede barre uguali, non semplici.', 'One colour would mean one class: independence asks for equal bars, not simple ones.']],
      [['Divise a metà', 'Split in halves'], false, ['L\'indipendenza non chiede parti uguali, ma barre uguali alla marginale.', 'Independence does not ask for equal parts, but for bars equal to the marginal.']],
    ],
  ),
  move('view', (p) => p.view === 1, ['Passate alle barre sotto indipendenza.', 'Switch to the bars under independence.'], {
    after: (c) => (c.data.view
      ? ['Sotto indipendenza ogni barra è uguale all\'ultima: p_ij = p_i. p_.j. Quelle osservate sono lontane, e la dipendenza si vede a occhio.', 'Under independence every bar equals the last one: p_ij = p_i. p_.j. The observed ones are far off, and the dependence shows at a glance.']
      : ['Queste sono le barre osservate: sotto indipendenza sarebbero tutte uguali all\'ultima.', 'These are the observed bars: under independence they would all equal the last one.']),
  }),
  light('independent', [
    'Indipendenti vuol dire p_ij = p_i. p_.j in ogni cella, cioè ogni condizionata di F uguale alla sua marginale.',
    'Independent means p_ij = p_i. p_.j in every cell, that is every conditional of F equal to its marginal.',
  ]),
  so([
    'Dalle barre: se le classi si dividono in modo diverso da un protocollo all\'altro, le condizionate non sono la marginale, e c\'è dipendenza.',
    'From the bars: if the classes split differently from one protocol to another, the conditionals are not the marginal, and there is dependence.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 La tabella di contingenza e le frequenze attese
// ---------------------------------------------------------------------------

const tableNumbers = once(() => {
  const s = proto();
  return { udp: s.rowTotals[UDP], dos: s.colTotals[DOS], total: s.N, expected: s.expected[UDP][DOS], observed: s.counts[UDP][DOS] };
});

const tableSection = explain(
  ['Che cosa ci si aspetta in ogni cella, se non c\'è dipendenza?', 'What is expected in each cell, if there is no dependence?'],
  { pieces: blocks(5), data: tableNumbers },
  light('b0', [
    'La tabella di contingenza conta i record per ogni coppia di valori: n_ij nelle celle, i totali di riga e di colonna ai margini, N in fondo.',
    'The contingency table counts the records for every pair of values: n_ij in the cells, the row and column totals in the margins, N at the end.',
  ]),
  light('b1', [
    'Sotto indipendenza ogni cella dovrebbe avere il prodotto delle frequenze marginali, per N: è la frequenza attesa.',
    'Under independence each cell should hold the product of the marginal frequencies, times N: it is the expected frequency.',
  ]),
  pick(
    (c) => [`UDP ${c.F.int(c.data.udp)}, DoS ${c.F.int(c.data.dos)}, su ${c.F.int(c.data.total)}: UDP DoS attese?`, `UDP ${c.F.int(c.data.udp)}, DoS ${c.F.int(c.data.dos)}, out of ${c.F.int(c.data.total)}: UDP DoS expected?`],
    [
      [(c) => [`Circa ${c.F.int(c.data.expected)}`, `About ${c.F.int(c.data.expected)}`], true, (c) => [`${c.F.int(c.data.udp)} × ${c.F.int(c.data.dos)} / ${c.F.int(c.data.total)} = ${c.F.num(c.data.expected, 1)}. I dati ne hanno ${c.F.int(c.data.observed)}.`, `${c.F.int(c.data.udp)} × ${c.F.int(c.data.dos)} / ${c.F.int(c.data.total)} = ${c.F.num(c.data.expected, 1)}. The data have ${c.F.int(c.data.observed)}.`]],
      [(c) => [`${c.F.int(c.data.observed)}`, `${c.F.int(c.data.observed)}`], false, ['Quelle sono le osservate: le attese sono quelle che ci sarebbero senza dipendenza.', 'Those are the observed ones: the expected ones are what there would be without dependence.']],
      [(c) => [`${c.F.int(c.data.dos)}`, `${c.F.int(c.data.dos)}`], false, ['Quelli sono tutti i DoS: in UDP ne spetta solo la parte di UDP.', 'Those are all the DoS: UDP is due only its own share of them.']],
    ],
    { hide: 'b3' },
  ),
  light('b3', (c) => [
    `Attese ${c.F.int(c.data.expected)}, osservate ${c.F.int(c.data.observed)}: la tabella attesa ha gli stessi margini, cambia solo come i totali si dividono nelle celle.`,
    `Expected ${c.F.int(c.data.expected)}, observed ${c.F.int(c.data.observed)}: the expected table has the same margins, only how the totals split into the cells changes.`,
  ]),
  spot('b4', ['Toccate il paragrafo sui modi in cui nascono i dati.', 'Tap the paragraph about the ways the data are born.'], {
    after: [
      'Questo: con solo N fissato, con un margine fissato o con niente fissato, le frequenze attese e la legge del test sono le stesse.',
      'This one: with only N fixed, with one margin fixed or with nothing fixed, the expected frequencies and the law of the test are the same.',
    ],
  }),
  so([
    'Il prodotto dei margini diviso N: n_i. n_.j / N. Il confronto fra attese e osservate è il cuore del test.',
    'The product of the margins divided by N: n_i. n_.j / N. Comparing expected and observed is the heart of the test.',
  ]),
);

/** One row of the table, one protocol: observed and expected connections for every class. */
const rowFacts = byKey((row) => {
  const s = proto();
  const observed = s.counts[row];
  const expected = s.expected[row];
  let far = 0;
  for (let j = 1; j < observed.length; j++) if (Math.abs(observed[j] - expected[j]) > Math.abs(observed[far] - expected[far])) far = j;
  return { row, observed, expected, far, top: Math.max(...observed, ...expected), rowTotal: s.rowTotals[row], colTotal: s.colTotals[far], total: s.N };
});

const rowFigure = (c) => {
  const ceiling = c.data.top * 1.18;
  return {
    x0: -0.6,
    x1: 4.6,
    y0: 0,
    y1: ceiling,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: hw.niceTicks(0, c.data.top, 5),
    xFormat: (v) => className(c, Math.round(v)) ?? '',
    yFormat: (v) => c.F.int(v),
    yName: inLang(c, [`connessioni ${PROTOCOL_NAMES[c.data.row]}`, `${PROTOCOL_NAMES[c.data.row]} connections`]),
    cells: c.data.observed.map((v, j) => ({ x0: j - 0.36, x1: j - 0.02, y0: 0, y1: v, color: 0, alpha: 0.8, part: 'observed', say: () => inLang(c, [`${className(c, j)}: ${c.F.int(v)} osservate, ${c.F.num(c.data.expected[j], 1)} attese`, `${className(c, j)}: ${c.F.int(v)} observed, ${c.F.num(c.data.expected[j], 1)} expected`]) })),
    polygons: c.data.expected.map((v, j) => ({ points: [[j + 0.02, 0], [j + 0.02, v], [j + 0.36, v], [j + 0.36, 0]], color: 1, alpha: 0.12, stroke: 1, width: 2, part: 'expected' })),
  };
};

const tableFormula = explain(
  ['Quante connessioni in una cella, se fossero indipendenti?', 'How many connections in a cell, if they were independent?'],
  {
    pieces: {
      expected: { line: 0, text: 'E_ij' },
      product: { line: 0, text: 'N (n_i./N)(n_.j/N)' },
      margins: { line: 0, text: 'n_i. n_.j / N' },
    },
    params: { row: TCP },
    controls: (c) => [slider('row', [TCP, UDP, ICMP], (v) => [`Protocollo: ${PROTOCOL_NAMES[v]}`, `Protocol: ${PROTOCOL_NAMES[v]}`])(c)],
    data: (p) => rowFacts(p.row),
    figure: rowFigure,
    label: ['Una riga della tabella: per ogni classe le connessioni osservate e quelle attese sotto indipendenza', 'One row of the table: for every class the observed connections and those expected under independence'],
  },
  tell((c) => [
    `Una riga della tabella, ${PROTOCOL_NAMES[c.data.row]}: le barre blu sono le connessioni osservate per classe, quelle rosse con il bordo le attese se protocollo e classe fossero indipendenti.`,
    `One row of the table, ${PROTOCOL_NAMES[c.data.row]}: the blue bars are the observed connections per class, the red outlined ones the expected ones if protocol and class were independent.`,
  ]),
  light('product', [
    'Sotto indipendenza la probabilità di una cella è il prodotto delle due marginali, stimate con le frequenze: per N, l\'attesa.',
    'Under independence the probability of a cell is the product of the two marginals, estimated with the frequencies: times N, the expected count.',
  ]),
  light(['margins', 'expected'], (c) => [
    `Semplificando, totale di riga per totale di colonna diviso N. ${PROTOCOL_NAMES[c.data.row]} ${className(c, c.data.far)}: ${c.F.int(c.data.rowTotal)} × ${c.F.int(c.data.colTotal)} / ${c.F.int(c.data.total)} = ${c.F.num(c.data.expected[c.data.far], 1)}.`,
    `Simplifying, row total times column total divided by N. ${PROTOCOL_NAMES[c.data.row]} ${className(c, c.data.far)}: ${c.F.int(c.data.rowTotal)} × ${c.F.int(c.data.colTotal)} / ${c.F.int(c.data.total)} = ${c.F.num(c.data.expected[c.data.far], 1)}.`,
  ]),
  pick(
    ['Che cosa resta uguale fra osservate e attese?', 'What stays the same between observed and expected?'],
    [
      [['I totali di riga e di colonna', 'The row and column totals'], true, ['Le attese si costruiscono dai margini, e li conservano: cambia solo come si dividono nelle celle.', 'The expected counts are built from the margins, and keep them: only how they split into the cells changes.']],
      [['Ogni cella', 'Every cell'], false, ['Allora non ci sarebbe niente da provare: le celle cambiano, i margini no.', 'Then there would be nothing to test: the cells change, the margins do not.']],
      [['Niente', 'Nothing'], false, ['I margini restano: le attese sono costruite da loro.', 'The margins stay: the expected counts are built from them.']],
    ],
  ),
  move('row', (p) => p.row === UDP, ['Scegliete la riga UDP.', 'Choose the UDP row.'], {
    after: (c) => [
      `${PROTOCOL_NAMES[c.data.row]}: la cella più lontana è ${className(c, c.data.far)}, ${c.F.int(c.data.observed[c.data.far])} osservate contro ${c.F.int(c.data.expected[c.data.far])} attese.`,
      `${PROTOCOL_NAMES[c.data.row]}: the furthest cell is ${className(c, c.data.far)}, ${c.F.int(c.data.observed[c.data.far])} observed against ${c.F.int(c.data.expected[c.data.far])} expected.`,
    ],
  }),
  so([
    'Totale di riga per totale di colonna, diviso il totale: n_i. n_.j / N. Dove le barre si separano, la dipendenza c\'è.',
    'Row total times column total, divided by the total: n_i. n_.j / N. Where the bars part, the dependence is.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 Il test del chi quadrato di Pearson
// ---------------------------------------------------------------------------

const chiNumbers = once(() => {
  const s = proto();
  return { statistic: s.chi2, df: s.df, critical: s.critical, times: s.chi2 / s.critical, log10p: s.log10p };
});

const chiSection = explain(
  ['Quando una differenza è troppa per il caso?', 'When is a difference too big for chance?'],
  { pieces: blocks(5), data: chiNumbers },
  light('b0', [
    'Pearson misura, cella per cella, quanto l\'osservato si allontana dall\'atteso, in unità dell\'atteso, e somma tutto: è il χ².',
    'Pearson measures, cell by cell, how far the observed count is from the expected one, in units of the expected one, and adds it all up: that is χ².',
  ]),
  light('b2', [
    'I gradi di libertà contano le celle libere una volta fissati i margini: (r - 1)(c - 1). Fisher corresse Pearson su questo, e Pearson non lo accettò mai.',
    'The degrees of freedom count the cells left free once the margins are fixed: (r - 1)(c - 1). Fisher corrected Pearson on them, who never accepted it.',
  ]),
  pick(
    (c) => [`Il χ² è ${c.F.int(c.data.times)} volte il valore critico. Che cosa si conclude?`, `χ² is ${c.F.int(c.data.times)} times the critical value. What follows?`],
    [
      [['Si rifiuta l\'indipendenza', 'Independence is rejected'], true, (c) => [`χ² = ${c.F.num(c.data.statistic, 2)} con ${c.F.int(c.data.df)} gradi di libertà: il p-value è circa 10^${c.F.int(Math.round(c.data.log10p))}.`, `χ² = ${c.F.num(c.data.statistic, 2)} with ${c.F.int(c.data.df)} degrees of freedom: the p-value is about 10^${c.F.int(Math.round(c.data.log10p))}.`]],
      [['La dipendenza è fortissima', 'The dependence is very strong'], false, ['Il χ² cresce con N: dice che una dipendenza c\'è, non quanto è grande. Per quello c\'è la V di Cramér.', 'χ² grows with N: it says that a dependence exists, not how big it is. That is what Cramér\'s V is for.']],
      [['Niente, serve un altro test', 'Nothing, another test is needed'], false, ['Il test basta: con un χ² così, il caso da solo non lo spiega.', 'The test is enough: with such a χ², chance alone does not explain it.']],
    ],
    { hide: 'b3' },
  ),
  spot('b4', ['Toccate il paragrafo su che cosa non è il p-value.', 'Tap the paragraph about what the p-value is not.'], {
    after: [
      'Questo: il p-value è calcolato supponendo H0 vera. Non è la probabilità che H0 sia vera, e non misura quanto è grande la dipendenza.',
      'This one: the p-value is computed assuming H0 true. It is not the probability that H0 is true, and it does not measure how big the dependence is.',
    ],
  }),
  so([
    'Quando il χ² supera il valore critico dei suoi gradi di libertà, cioè quando il p-value scende sotto α: il caso da solo lo darebbe di rado.',
    'When χ² exceeds the critical value of its degrees of freedom, that is when the p-value drops below α: chance alone would rarely give it.',
  ]),
);

/** The simulated log of logins of the page (time by outcome), 200 logins with a dependence theta, against the law of χ² with 4 degrees of freedom. */
const LOG_SIZE = 200;
const LOG_THETAS = Object.freeze([0, 0.05, 0.1, 0.15, 0.2]);
const LOG_TOP = 40;

const logFacts = byKey((theta) => {
  const s = hw.tableStats(hw.dependenceTable(LOG_SIZE, theta, hw.DEFAULT_SEED, 1));
  return { theta, statistic: s.chi2, df: s.df, chance: s.p, critical: s.critical, rows: s.r, columns: s.c };
});

const lawOf = byKey((df) => along((x) => hw.chi2Density(x, df), 0, LOG_TOP, 200));

const chiFigure = (c) => {
  const { statistic, critical, df } = c.data;
  const law = lawOf(df);
  const tail = law.filter(([x]) => x >= critical);
  return {
    x0: 0,
    x1: LOG_TOP,
    y0: 0,
    y1: 0.21,
    xTicks: [0, 10, 20, 30, 40],
    yTicks: [0, 0.1, 0.2],
    xName: 'χ²',
    polygons: [{ points: [[critical, 0], ...tail, [LOG_TOP, 0]], color: 1, alpha: 0.28, part: 'decision' }],
    curves: [{ points: law, color: 0, width: 2, part: 'df' }],
    lines: [
      { a: critical, b: 0, along: 'y', color: 6, width: 1.2, dashed: true, part: 'decision' },
      { a: Math.min(statistic, LOG_TOP), b: 0, along: 'y', color: 1, width: 2.2, part: 'statistic' },
    ],
    texts: [{ x: Math.min(statistic, LOG_TOP), y: 0.19, dx: statistic > LOG_TOP * 0.75 ? -6 : 6, align: statistic > LOG_TOP * 0.75 ? 'right' : 'left', text: `χ² = ${c.F.num(statistic, 1)}`, color: 1, bold: true, part: 'statistic' }],
  };
};

const chiFormula = explain(
  ['Il χ² è troppo grande per il caso?', 'Is χ² too big for chance?'],
  {
    pieces: {
      statistic: { line: 0, text: 'χ² = Σ_i Σ_j (n_ij - E_ij)² / E_ij' },
      df: { line: 0, text: ['gradi di libertà = (r - 1)(c - 1)', 'degrees of freedom = (r - 1)(c - 1)'] },
      decision: { line: 1 },
    },
    params: { theta: 0.1 },
    controls: (c) => [slider('theta', LOG_THETAS, (v, F) => [`Dipendenza: θ = ${F.num(v, 2)}`, `Dependence: θ = ${F.num(v, 2)}`])(c)],
    data: (p) => logFacts(p.theta),
    figure: chiFigure,
    label: ['La legge del χ² con 4 gradi di libertà, la coda del 5% oltre il valore critico, e il χ² di 200 accessi simulati', 'The law of χ² with 4 degrees of freedom, the 5% tail beyond the critical value, and the χ² of 200 simulated logins'],
  },
  tell((c) => [
    `Un registro di ${c.F.int(LOG_SIZE)} accessi simulati, l'ora contro l'esito, con una dipendenza θ. La curva è la legge del χ² se fossero indipendenti; la riga rossa è il χ² dei dati.`,
    `A log of ${c.F.int(LOG_SIZE)} simulated logins, the time against the outcome, with a dependence θ. The curve is the law of χ² if they were independent; the red line is the χ² of the data.`,
  ]),
  light('statistic', (c) => [
    `Il χ² somma, cella per cella, lo scarto al quadrato fra osservato e atteso diviso l'atteso: qui ${c.F.num(c.data.statistic, 2)}.`,
    `χ² adds up, cell by cell, the squared gap between observed and expected divided by the expected count: here ${c.F.num(c.data.statistic, 2)}.`,
  ]),
  light('df', (c) => [
    `I gradi di libertà contano le celle libere a margini fissati: (${c.F.int(c.data.rows)} - 1)(${c.F.int(c.data.columns)} - 1) = ${c.F.int(c.data.df)}. Decidono la forma della curva.`,
    `The degrees of freedom count the free cells with the margins fixed: (${c.F.int(c.data.rows)} - 1)(${c.F.int(c.data.columns)} - 1) = ${c.F.int(c.data.df)}. They decide the shape of the curve.`,
  ]),
  pick(
    ['Se il χ² cade nella coda colorata, che cosa si conclude?', 'If χ² falls in the coloured tail, what follows?'],
    [
      [['Si rifiuta l\'indipendenza al 5%', 'Independence is rejected at 5%'], true, ['Sotto indipendenza un χ² così grande capita meno di 5 volte su 100.', 'Under independence a χ² that large happens less than 5 times in 100.']],
      [['La dipendenza è forte', 'The dependence is strong'], false, ['Il χ² dice se c\'è, non quanto è grande: con tanti dati anche una dipendenza piccola finisce nella coda.', 'χ² says whether it exists, not how big it is: with plenty of data even a small dependence lands in the tail.']],
      [['H0 è falsa al 95%', 'H0 is false with 95%'], false, ['Il p-value è calcolato supponendo H0 vera: non è la probabilità di H0.', 'The p-value is computed assuming H0 true: it is not the probability of H0.']],
    ],
  ),
  move('theta', (p) => p.theta >= 0.2, ['Aumentate la dipendenza fino a θ = 0,2.', 'Raise the dependence up to θ = 0.2.'], {
    after: (c) => [
      `Con θ = ${c.F.num(c.data.theta, 2)} il χ² vale ${c.F.num(c.data.statistic, 1)}, p = ${c.F.sig(c.data.chance, 2)}: ${c.data.statistic > c.data.critical ? 'oltre' : 'sotto'} il valore critico ${c.F.num(c.data.critical, 2)}.`,
      `With θ = ${c.F.num(c.data.theta, 2)} χ² is ${c.F.num(c.data.statistic, 1)}, p = ${c.F.sig(c.data.chance, 2)}: ${c.data.statistic > c.data.critical ? 'beyond' : 'below'} the critical value ${c.F.num(c.data.critical, 2)}.`,
    ],
  }),
  light('decision', [
    'Il p-value è l\'area della curva oltre il χ² osservato: si rifiuta l\'indipendenza quando è sotto α, cioè quando il χ² supera il valore critico.',
    'The p-value is the area of the curve beyond the observed χ²: independence is rejected when it is below α, that is when χ² exceeds the critical value.',
  ]),
  so([
    'Lo è quando cade nella coda dove il caso arriva meno di 5 volte su 100: oltre il valore critico, con p sotto il 5%.',
    'It is when it falls in the tail that chance reaches less than 5 times in 100: beyond the critical value, with p below 5%.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 Il test G e l'informazione mutua
// ---------------------------------------------------------------------------

const gNumbers = once(() => {
  const s = proto();
  return { g: s.G, chi: s.chi2, ratio: s.G / s.chi2, nats: s.G / (2 * s.N), bits: s.G / (2 * s.N * Math.LN2) };
});

const gSection = explain(
  ['Che cosa misura il test G?', 'What does the G test measure?'],
  { pieces: blocks(3), data: gNumbers },
  light('b0', [
    'Il G confronta due modelli, celle libere e indipendenza, con il rapporto di verosimiglianza. Per il teorema di Wilks ha la stessa legge del χ².',
    'G compares two models, free cells and independence, with the likelihood ratio. By Wilks\' theorem it has the same law as χ².',
  ]),
  pick(
    ['G e χ² danno lo stesso numero?', 'Do G and χ² give the same number?'],
    [
      [['Quasi, se osservate e attese sono vicine', 'Nearly, if observed and expected are close'], true, (c) => [`Si separano con celle vuote o lontane: qui G = ${c.F.num(c.data.g, 2)}, ${c.F.num(c.data.ratio, 2)} volte il χ².`, `They part with empty or distant cells: here G = ${c.F.num(c.data.g, 2)}, ${c.F.num(c.data.ratio, 2)} times χ².`]],
      [['Sì, sempre', 'Yes, always'], false, (c) => [`No: qui G = ${c.F.num(c.data.g, 2)}, ${c.F.num(c.data.ratio, 2)} volte il χ².`, `No: here G = ${c.F.num(c.data.g, 2)}, ${c.F.num(c.data.ratio, 2)} times χ².`]],
      [['No, mai', 'No, never'], false, ['Quando le osservate sono vicine alle attese i due quasi coincidono: lo dice uno sviluppo di Taylor.', 'When the observed counts are close to the expected ones the two nearly coincide: a Taylor expansion says so.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `G = 2N Î lega il test all'informazione: il protocollo porta ${c.F.num(c.data.nats, 3)} nat, circa ${c.F.num(c.data.bits, 2)} bit, di informazione sulla classe.`,
    `G = 2N Î ties the test to information: the protocol carries ${c.F.num(c.data.nats, 3)} nats, about ${c.F.num(c.data.bits, 2)} bits, of information about the class.`,
  ]),
  so([
    'Quanto i dati preferiscono le celle libere all\'indipendenza: un rapporto di verosimiglianza, che è anche l\'informazione mutua per 2N.',
    'How much the data prefer free cells to independence: a likelihood ratio, which is also the mutual information times 2N.',
  ]),
);

/** What a cell adds to the test, in units of its expected count E, as n/E varies: (x - 1)² for χ², 2 (x ln x - x + 1) for G. */
const G_TOP = 2.5;
const chiTerm = (x) => (x - 1) ** 2;
const gTerm = (x) => 2 * ((x > 0 ? x * Math.log(x) : 0) - x + 1);

const termFacts = once(() => {
  const s = proto();
  const ratios = s.counts.flatMap((row, i) => row.map((n, j) => n / s.expected[i][j]));
  return {
    chiLine: along(chiTerm, 0, G_TOP, 125),
    gLine: along(gTerm, 0, G_TOP, 125),
    ratios,
    worst: s.counts[UDP][DOS] / s.expected[UDP][DOS],
    observed: s.counts[UDP][DOS],
    expected: s.expected[UDP][DOS],
    ...gNumbers(),
  };
});

const termFigure = (c) => ({
  x0: 0,
  x1: G_TOP,
  y0: 0,
  y1: 2.3,
  xTicks: [0, 1, 2],
  yTicks: [0, 1, 2],
  xName: 'n / E',
  yName: inLang(c, ['contributo / E', 'contribution / E']),
  lines: [{ a: 1, b: 0, along: 'y', color: 6, width: 1, dashed: true }],
  curves: [
    { points: c.data.chiLine, color: 0, width: 2, part: 'chi' },
    { points: c.data.gLine, color: 1, width: 2, part: 'g' },
  ],
  points: [
    { xs: c.data.ratios, ys: c.data.ratios.map(chiTerm), color: 0, size: 4, part: 'chi' },
    { xs: c.data.ratios, ys: c.data.ratios.map(gTerm), color: 1, size: 4, part: 'g' },
  ],
  markers: [{ x: c.data.worst, y: gTerm(c.data.worst), color: 1, radius: 7, part: 'cells', say: () => `UDP DoS: ${c.F.int(c.data.observed)} / ${c.F.int(c.data.expected)}` }],
});

const gFormula = explain(
  ['Dove il G e il χ² si separano?', 'Where do G and χ² part?'],
  {
    pieces: { g: { line: 0 }, information: { line: 1 } },
    data: termFacts,
    figure: termFigure,
    label: ['Quanto aggiunge una cella al χ² e al G, in unità del suo conteggio atteso, al variare di osservato su atteso, con le 15 celle di protocollo per classe', 'How much a cell adds to χ² and to G, in units of its expected count, as observed over expected varies, with the 15 cells of protocol by class'],
  },
  tell([
    'Per una cella con attesa E e osservato n: quanto aggiunge al test il χ² (blu) e il G (rosso), in unità di E, al variare di n/E. I punti sono le 15 celle di protocollo × classe.',
    'For a cell with expected E and observed n: how much the χ² (blue) and the G (red) add to the test, in units of E, as n/E varies. The points are the 15 cells of protocol × class.',
  ]),
  light('g', [
    'Il G somma 2 n ln(n/E) su tutte le celle: è il rapporto di verosimiglianza fra le celle libere e l\'indipendenza. Le celle vuote contano 0.',
    'G adds up 2 n ln(n/E) over all cells: it is the likelihood ratio between free cells and independence. Empty cells count 0.',
  ]),
  pick(
    ['Dove il G e il χ² vanno d\'accordo?', 'Where do G and χ² agree?'],
    [
      [['Vicino a n = E', 'Near n = E'], true, ['Lì le due curve si toccano: uno sviluppo di Taylor di n ln(n/E) intorno a n = E dà proprio il χ².', 'There the two curves touch: a Taylor expansion of n ln(n/E) around n = E gives exactly χ².']],
      [['Nelle celle vuote', 'In the empty cells'], false, ['Lì si separano di più: a n = 0 il G pesa il doppio del χ².', 'There they part the most: at n = 0 G weighs twice χ².']],
      [['Da nessuna parte', 'Nowhere'], false, ['Vicino a n = E le curve quasi coincidono.', 'Near n = E the curves nearly coincide.']],
    ],
  ),
  light(['cells', 'g'], (c) => [
    `Il punto grande è UDP DoS, ${c.F.int(c.data.observed)} contro ${c.F.int(c.data.expected)}: lì il G pesa quasi il doppio. In tutto G = ${c.F.num(c.data.g, 2)}, ${c.F.num(c.data.ratio, 2)} volte il χ².`,
    `The big point is UDP DoS, ${c.F.int(c.data.observed)} against ${c.F.int(c.data.expected)}: there G weighs nearly twice as much. In all G = ${c.F.num(c.data.g, 2)}, ${c.F.num(c.data.ratio, 2)} times χ².`,
  ]),
  light('information', (c) => [
    `G = 2N Î: il G è l'informazione mutua fra protocollo e classe, per 2N. Qui Î = ${c.F.num(c.data.nats, 3)} nat, circa ${c.F.num(c.data.bits, 2)} bit.`,
    `G = 2N Î: G is the mutual information between protocol and class, times 2N. Here Î = ${c.F.num(c.data.nats, 3)} nats, about ${c.F.num(c.data.bits, 2)} bits.`,
  ]),
  so([
    'Lontano da n = E: nelle celle vuote o molto diverse dall\'attesa il G pesa di più. Vicino, i due test dicono la stessa cosa.',
    'Far from n = E: in empty cells or cells very different from the expected count G weighs more. Close by, the two tests say the same thing.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 Tabelle piccole: la regola di Cochran, Fisher e Yates
// ---------------------------------------------------------------------------

/** The phishing exercise of the page as it opens: trained or not (rows), clicked the link or reported it (columns). */
const TRY = TRY_COUNTS.map((row) => [...row]);
const TRY_ROWS = TRY.map((row) => row[0] + row[1]);
const TRY_CLICKED = TRY[0][0] + TRY[1][0];

const tryTable = (cell) => [[cell, TRY_ROWS[0] - cell], [TRY_CLICKED - cell, TRY_ROWS[1] - TRY_CLICKED + cell]];

const smallNumbers = once(() => {
  const s = proto();
  const t = hw.tableStats(TRY);
  return { below: s.small.below5, cells: s.small.cells, smallest: s.small.minExpected, plain: t.p, yates: t.yates.p, exact: t.fisher.p, trained: TRY[0][0], untrained: TRY[1][0], group: TRY_ROWS[0] };
});

const smallSection = explain(
  ['E se i conteggi sono pochi?', 'And if the counts are few?'],
  { pieces: blocks(4), data: smallNumbers },
  light('b0', (c) => [
    `La legge del χ² vale per attese grandi. Cochran: nessuna attesa sotto 1, al più il 20% sotto 5. Su protocollo × classe solo ${c.F.int(c.data.below)} cella su ${c.F.int(c.data.cells)} è sotto 5.`,
    `The law of χ² holds for large expected counts. Cochran: no expected count below 1, at most 20% below 5. On protocol × class only ${c.F.int(c.data.below)} cell in ${c.F.int(c.data.cells)} is below 5.`,
  ]),
  pick(
    (c) => [`${c.F.int(c.data.trained)} formati su ${c.F.int(c.data.group)} cliccano, ${c.F.int(c.data.untrained)} non formati: χ² dà p = ${c.F.num(c.data.plain, 3)}. Ci si fida?`, `${c.F.int(c.data.trained)} trained of ${c.F.int(c.data.group)} click, ${c.F.int(c.data.untrained)} untrained: χ² gives p = ${c.F.num(c.data.plain, 3)}. Trust it?`],
    [
      [['Con prudenza: è al limite', 'With care: it is borderline'], true, (c) => [`Con Yates p = ${c.F.num(c.data.yates, 3)}, con Fisher ${c.F.num(c.data.exact, 3)}: sopra il 5%. Il χ² senza correzione esagera.`, `With Yates p = ${c.F.num(c.data.yates, 3)}, with Fisher ${c.F.num(c.data.exact, 3)}: above 5%. The uncorrected χ² exaggerates.`]],
      [['Sì, è sotto il 5%', 'Yes, it is below 5%'], false, (c) => [`Con 40 persone il χ² esagera: Fisher dà ${c.F.num(c.data.exact, 3)}, sopra il 5%.`, `With 40 people χ² exaggerates: Fisher gives ${c.F.num(c.data.exact, 3)}, above 5%.`]],
      [['No, i dati sono sbagliati', 'No, the data are wrong'], false, ['I dati vanno bene: è la legge del χ² che con conteggi piccoli approssima male.', 'The data are fine: it is the law of χ² that approximates badly with small counts.']],
    ],
    { hide: 'b3' },
  ),
  light('b1', [
    'Il test esatto di Fisher fissa tutti e due i margini: la cella in alto a sinistra segue allora una legge ipergeometrica, e il p-value si calcola senza approssimare.',
    'Fisher\'s exact test fixes both margins: the top left cell then follows a hypergeometric law, and the p-value is computed without approximating.',
  ]),
  light('b3', [
    'Yates corregge il χ² di una tabella 2 × 2 per la continuità. Fisher è esatto ma, discreto com\'è, un po\' prudente: il suo livello vero è al più α.',
    'Yates corrects the χ² of a 2 × 2 table for continuity. Fisher is exact but, being discrete, a little cautious: its true level is at most α.',
  ]),
  so([
    'Si accorpano i livelli rari, si usa un test esatto o si simula il p-value. Il χ² senza correzione, con pochi conteggi, esagera.',
    'Rare levels are merged, an exact test is used or the p-value is simulated. The uncorrected χ², with few counts, exaggerates.',
  ]),
);

/** The hypergeometric law of the trained who click, with the margins of the exercise: the tables no more probable than the observed one make Fisher's p-value. */
const lnChoose = (n, k) => hw.lnGamma(n + 1) - hw.lnGamma(k + 1) - hw.lnGamma(n - k + 1);
const URN_LOW = Math.max(0, TRY_CLICKED - TRY_ROWS[1]);
const URN_HIGH = Math.min(TRY_ROWS[0], TRY_CLICKED);
const URN_CELLS = Object.freeze(Array.from({ length: Math.min(6, URN_HIGH - URN_LOW + 1) }, (_, k) => URN_LOW + k).filter((k) => k >= 1));

const urnFacts = byKey((cell) => {
  const total = TRY_ROWS[0] + TRY_ROWS[1];
  const mass = (k) => Math.exp(lnChoose(TRY_ROWS[0], k) + lnChoose(TRY_ROWS[1], TRY_CLICKED - k) - lnChoose(total, TRY_CLICKED));
  const seen = mass(cell);
  const urn = [];
  for (let k = URN_LOW; k <= URN_HIGH; k++) urn.push({ k, mass: mass(k), tail: Math.log(mass(k)) <= Math.log(seen) + 1e-7 });
  const s = hw.tableStats(tryTable(cell));
  return { cell, urn, exact: s.fisher.p, yates: s.yates.p, plain: s.p, clicked: TRY_CLICKED, group: TRY_ROWS[0] };
});

const urnFigure = (c) => ({
  x0: URN_LOW - 0.7,
  x1: URN_HIGH + 0.7,
  y0: 0,
  y1: 0.32,
  xTicks: [0, 3, 6, 9, 12].filter((v) => v >= URN_LOW && v <= URN_HIGH),
  yTicks: [0, 0.1, 0.2, 0.3],
  xName: inLang(c, ['formati che cliccano', 'trained who click']),
  cells: c.data.urn.map((u) => ({ x0: u.k - 0.38, x1: u.k + 0.38, y0: 0, y1: u.mass, color: u.tail ? 1 : 0, alpha: u.k === c.data.cell ? 0.95 : 0.55, part: u.tail ? 'tail' : 'hyper' })),
  texts: [{ x: c.data.cell, y: c.data.urn.find((u) => u.k === c.data.cell).mass, dy: -6, align: 'center', text: inLang(c, ['osservata', 'observed']), color: 1, bold: true }],
});

const smallFormula = explain(
  ['Quanto è probabile una tabella così, per puro caso?', 'How likely is a table like this, by pure chance?'],
  {
    pieces: { hyper: { line: 0 }, yates: { line: 1 } },
    params: { cell: TRY[0][0] },
    controls: (c) => [slider('cell', URN_CELLS, (v, F) => [`Formati che cliccano: ${F.int(v)} su ${F.int(TRY_ROWS[0])}`, `Trained who click: ${F.int(v)} of ${F.int(TRY_ROWS[0])}`])(c)],
    data: (p) => urnFacts(p.cell),
    figure: urnFigure,
    label: ['La legge ipergeometrica dei formati che cliccano, a margini fissati, con le tabelle che entrano nel p-value di Fisher', 'The hypergeometric law of the trained who click, with the margins fixed, with the tables that enter Fisher\'s p-value'],
  },
  tell((c) => [
    `L'esercizio di phishing: ${c.F.int(c.data.group)} dipendenti formati e ${c.F.int(c.data.group)} no, ${c.F.int(c.data.clicked)} cliccano il link. Le sbarre dicono quanti formati cliccherebbero se la formazione non contasse.`,
    `The phishing exercise: ${c.F.int(c.data.group)} trained employees and ${c.F.int(c.data.group)} untrained, ${c.F.int(c.data.clicked)} click the link. The bars say how many trained would click if the training did not matter.`,
  ]),
  light(['hyper', 'tail'], (c) => [
    `A margini fissati la cella in alto a sinistra segue una legge ipergeometrica: come estrarre ${c.F.int(c.data.clicked)} clic da un'urna con ${c.F.int(c.data.group)} formati e ${c.F.int(c.data.group)} no.`,
    `With the margins fixed the top left cell follows a hypergeometric law: like drawing ${c.F.int(c.data.clicked)} clicks from an urn with ${c.F.int(c.data.group)} trained and ${c.F.int(c.data.group)} untrained.`,
  ]),
  light('tail', (c) => [
    `Il p-value di Fisher somma le tabelle non più probabili di quella osservata, le sbarre rosse: qui p = ${c.F.num(c.data.exact, 3)}.`,
    `Fisher's p-value adds up the tables no more probable than the observed one, the red bars: here p = ${c.F.num(c.data.exact, 3)}.`,
  ]),
  pick(
    (c) => [`Il χ² senza correzione dà ${c.F.num(urnFacts(TRY[0][0]).plain, 3)}. Perché più piccolo di Fisher?`, `The uncorrected χ² gives ${c.F.num(urnFacts(TRY[0][0]).plain, 3)}. Why smaller than Fisher?`],
    [
      [['Approssima una legge a scatti', 'It approximates a law in steps'], true, ['Una statistica discreta approssimata con una legge continua tende a esagerare: per questo Yates toglie 1/2.', 'A discrete statistic approximated with a continuous law tends to exaggerate: that is why Yates takes away 1/2.']],
      [['Perché è più preciso', 'Because it is more precise'], false, ['Al contrario: Fisher è esatto, il χ² è un\'approssimazione che con pochi conteggi esagera.', 'The other way round: Fisher is exact, χ² is an approximation that exaggerates with few counts.']],
      [['Per caso', 'By chance'], false, ['Non è un caso: con conteggi piccoli il χ² senza correzione dà p troppo piccoli.', 'It is not chance: with small counts the uncorrected χ² gives p-values that are too small.']],
    ],
  ),
  move('cell', (p) => p.cell <= 1, ['Portate i formati che cliccano a 1.', 'Bring the trained who click down to 1.'], {
    after: (c) => [
      `Formati che cliccano: ${c.F.int(c.data.cell)} su ${c.F.int(c.data.group)}. Fisher dà p = ${c.F.sig(c.data.exact, 2)}, Yates ${c.F.sig(c.data.yates, 2)}, il χ² senza correzione ${c.F.sig(c.data.plain, 2)}: più la tabella è rara, più il χ² esagera.`,
      `Trained who click: ${c.F.int(c.data.cell)} of ${c.F.int(c.data.group)}. Fisher gives p = ${c.F.sig(c.data.exact, 2)}, Yates ${c.F.sig(c.data.yates, 2)}, the uncorrected χ² ${c.F.sig(c.data.plain, 2)}: the rarer the table, the more χ² exaggerates.`,
    ],
  }),
  light('yates', (c) => [
    `Yates toglie 1/2 a ogni scarto prima del quadrato, e corregge la statistica a scatti: qui p = ${c.F.sig(c.data.yates, 2)}, vicino a Fisher.`,
    `Yates takes 1/2 off every gap before squaring, and corrects the statistic in steps: here p = ${c.F.sig(c.data.yates, 2)}, close to Fisher.`,
  ]),
  so([
    'Lo dice la legge ipergeometrica, a margini fissati: il p-value di Fisher somma le tabelle probabili quanto quella osservata o meno.',
    'The hypergeometric law says it, with the margins fixed: Fisher\'s p-value adds up the tables as probable as the observed one or less.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Il test di permutazione
// ---------------------------------------------------------------------------

/** The sample of the page: 100 connections (seed 2026), protocol by class, and 2,000 shuffles of the class. */
const PERM_SIZE = 100;
const PERM_COUNTS = hw.PERMUTATION_COUNTS;
const PERM_TOP = 32;
const PERM_WIDTH = 2;

const permutation = once(() => {
  const sample = permutationSample(hw.pairCodes(hw.DEFAULT_PAIR.x, hw.DEFAULT_PAIR.f), PERM_SIZE, 0);
  const run = hw.permutationTest(sample.x, sample.f, sample.r, sample.c, Math.max(...PERM_COUNTS), hw.DEFAULT_SEED);
  return { seen: run.observed, df: run.df, formula: run.p, draws: Array.from(run.values), below5: sample.s.small.below5, cells: sample.s.small.cells };
});

const permFacts = byKey((count) => {
  const run = permutation();
  const draws = run.draws.slice(0, count);
  const tolerance = 1e-9 * Math.max(1, run.seen);
  const exceed = draws.filter((v) => v >= run.seen - tolerance).length;
  const estimate = (1 + exceed) / (count + 1);
  // the edges fall on the observed χ², so that the red bars are exactly the shuffles that reach it
  const first = run.seen - Math.floor(run.seen / PERM_WIDTH) * PERM_WIDTH;
  const edges = [0, ...Array.from({ length: Math.floor((PERM_TOP - first) / PERM_WIDTH) + 1 }, (_, k) => first + k * PERM_WIDTH).filter((e) => e > 0 && e < PERM_TOP), PERM_TOP];
  const bins = edges.slice(0, -1).map((lo, k) => {
    const hi = edges[k + 1];
    const inside = draws.filter((v) => v >= lo - tolerance && v < hi - tolerance).length;
    return { lo, hi, height: inside / (count * (hi - lo)), beyond: lo >= run.seen - tolerance };
  });
  return { count, exceed, estimate, error: Math.sqrt((estimate * (1 - estimate)) / count), seen: run.seen, df: run.df, formula: run.formula, bins, below5: run.below5, cells: run.cells };
});

const permSection = explain(
  ['Come si fa un test senza la legge del χ²?', 'How is a test done without the law of χ²?'],
  { pieces: blocks(3), data: () => permFacts(Math.max(...PERM_COUNTS)) },
  light('b0', [
    'Se X e F sono indipendenti, rimescolare F fra i record, lasciando X al suo posto, dà tabelle probabili quanto quella vera: la legge del caso, senza formule.',
    'If X and F are independent, shuffling F among the records, leaving X in place, gives tables as probable as the real one: the law of chance, without formulas.',
  ]),
  pick(
    ['Perché il p-value di permutazione ha un +1?', 'Why does the permutation p-value have a +1?'],
    [
      [['Conta anche la tabella osservata', 'It counts the observed table too'], true, ['Anche lei è una delle permutazioni possibili: così il p-value non è mai 0 e il test tiene esattamente il suo livello.', 'It too is one of the possible permutations: so the p-value is never 0 and the test keeps its level exactly.']],
      [['Per arrotondare', 'For rounding'], false, ['Non è un arrotondamento: conta la tabella osservata fra le permutazioni.', 'It is not rounding: it counts the observed table among the permutations.']],
      [['Per correggere la continuità', 'To correct for continuity'], false, ['Quella è la correzione di Yates. Il +1 conta la tabella osservata.', 'That is Yates\' correction. The +1 counts the observed table.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `Su ${c.F.int(PERM_SIZE)} connessioni il χ² è ${c.F.num(c.data.seen, 2)}; ${c.F.int(c.data.exceed)} rimescolamenti su ${c.F.int(c.data.count)} lo raggiungono, p = ${c.F.num(c.data.estimate, 4)}, mentre la formula dà ${c.F.num(c.data.formula, 4)}.`,
    `On ${c.F.int(PERM_SIZE)} connections χ² is ${c.F.num(c.data.seen, 2)}; ${c.F.int(c.data.exceed)} shuffles out of ${c.F.int(c.data.count)} reach it, p = ${c.F.num(c.data.estimate, 4)}, while the formula gives ${c.F.num(c.data.formula, 4)}.`,
  ]),
  so([
    'Rimescolando: le tabelle rimescolate sono quello che l\'indipendenza dà per caso, e il p-value è la parte che arriva al χ² osservato.',
    'By shuffling: the shuffled tables are what independence gives by chance, and the p-value is the share that reaches the observed χ².',
  ]),
);

const lawOfPerm = byKey((df) => along((x) => hw.chi2Density(x, df), 0, PERM_TOP, 160));

const permFigure = (c) => ({
  x0: 0,
  x1: PERM_TOP,
  y0: 0,
  y1: 0.17,
  xTicks: [0, 8, 16, 24, 32],
  yTicks: [0, 0.05, 0.1, 0.15],
  xName: 'χ²',
  cells: c.data.bins.map((b) => ({ x0: b.lo, x1: b.hi, y0: 0, y1: b.height, color: b.beyond ? 1 : 0, alpha: 0.45, part: b.beyond ? 'pvalue' : 'shuffles' })),
  curves: [{ points: lawOfPerm(c.data.df), color: 2, width: 2, part: 'law' }],
  lines: [{ a: c.data.seen, b: 0, along: 'y', color: 1, width: 2, part: 'pvalue' }],
  texts: [{ x: c.data.seen, y: 0.155, dx: 6, align: 'left', text: inLang(c, [`osservato ${c.F.num(c.data.seen, 1)}`, `observed ${c.F.num(c.data.seen, 1)}`]), color: 1, bold: true, part: 'pvalue' }],
});

const permFormula = explain(
  ['Quanto è raro il χ² osservato fra le tabelle rimescolate?', 'How rare is the observed χ² among the shuffled tables?'],
  {
    pieces: {
      pvalue: { line: 0, text: ['p = (1 + #{b : χ²_b ≥ χ²_oss}) / (B + 1)', 'p = (1 + #{b : χ²_b ≥ χ²_obs}) / (B + 1)'] },
      error: { line: 0, text: ['errore standard ≈ √(p(1 - p)/B)', 'standard error ≈ √(p(1 - p)/B)'] },
    },
    params: { count: PERM_COUNTS[0] },
    controls: (c) => [slider('count', PERM_COUNTS, (v, F) => [`Rimescolamenti: B = ${F.int(v)}`, `Shuffles: B = ${F.int(v)}`])(c)],
    data: (p) => permFacts(p.count),
    figure: permFigure,
    label: ['I χ² delle tabelle rimescolate, la legge del χ² con gli stessi gradi di libertà, e il χ² osservato', 'The χ² of the shuffled tables, the law of χ² with the same degrees of freedom, and the observed χ²'],
  },
  tell((c) => [
    `${c.F.int(PERM_SIZE)} connessioni, protocollo e classe. Le sbarre sono i χ² di ${c.F.int(c.data.count)} rimescolamenti della classe, il protocollo fermo: quello che l'indipendenza dà per caso.`,
    `${c.F.int(PERM_SIZE)} connections, protocol and class. The bars are the χ² of ${c.F.int(c.data.count)} shuffles of the class, the protocol still: what independence gives by chance.`,
  ]),
  light('pvalue', (c) => [
    `Il p-value conta i rimescolamenti che arrivano al χ² osservato, le sbarre rosse, più la tabella vera: (1 + ${c.F.int(c.data.exceed)})/(${c.F.int(c.data.count)} + 1) = ${c.F.num(c.data.estimate, 4)}.`,
    `The p-value counts the shuffles that reach the observed χ², the red bars, plus the real table: (1 + ${c.F.int(c.data.exceed)})/(${c.F.int(c.data.count)} + 1) = ${c.F.num(c.data.estimate, 4)}.`,
  ]),
  light('law', (c) => [
    `La curva verde è la legge del χ² con ${c.F.int(c.data.df)} gradi di libertà: le sbarre le si posano sopra. La formula dà p = ${c.F.num(c.data.formula, 4)}, anche se ${c.F.int(c.data.below5)} celle su ${c.F.int(c.data.cells)} hanno attesa sotto 5.`,
    `The green curve is the law of χ² with ${c.F.int(c.data.df)} degrees of freedom: the bars settle on it. The formula gives p = ${c.F.num(c.data.formula, 4)}, although ${c.F.int(c.data.below5)} cells out of ${c.F.int(c.data.cells)} have expected counts below 5.`,
  ]),
  pick(
    ['Sul dataset intero, perché non si usano le permutazioni?', 'On the whole dataset, why are permutations not used?'],
    [
      [['Nessuna arriva al χ² vero', 'None reaches the real χ²'], true, ['Con un χ² di migliaia nessun rimescolamento si avvicina: direbbero solo p ≤ 1/(B + 1).', 'With a χ² in the thousands no shuffle comes close: they would only say p ≤ 1/(B + 1).']],
      [['Sono sbagliate', 'They are wrong'], false, ['Sono giuste, ma con un χ² enorme direbbero solo p ≤ 1/(B + 1).', 'They are right, but with a huge χ² they would only say p ≤ 1/(B + 1).']],
      [['Costano troppo poco', 'They cost too little'], false, ['Il problema non è il costo: nessun rimescolamento arriva a un χ² di migliaia.', 'Cost is not the problem: no shuffle reaches a χ² in the thousands.']],
    ],
  ),
  move('count', (p) => p.count >= Math.max(...PERM_COUNTS), (c) => [`Portate i rimescolamenti a ${c.F.int(Math.max(...PERM_COUNTS))}.`, `Bring the shuffles to ${c.F.int(Math.max(...PERM_COUNTS))}.`], {
    after: (c) => [
      `Con B = ${c.F.int(c.data.count)}: p = ${c.F.num(c.data.estimate, 4)} ± ${c.F.num(c.data.error, 4)}. Quattro volte i rimescolamenti, metà dell'errore.`,
      `With B = ${c.F.int(c.data.count)}: p = ${c.F.num(c.data.estimate, 4)} ± ${c.F.num(c.data.error, 4)}. Four times the shuffles, half the error.`,
    ],
  }),
  light('error', [
    'Il p-value di permutazione è una stima: il suo errore standard è √(p(1 - p)/B), e scende come 1 su radice di B.',
    'The permutation p-value is an estimate: its standard error is √(p(1 - p)/B), and it drops as 1 over the square root of B.',
  ]),
  so([
    'Quanto la parte di rimescolamenti che ci arriva, più uno: un p-value senza leggi asintotiche, con un errore che si sceglie con B.',
    'As much as the share of shuffles that reach it, plus one: a p-value without asymptotic laws, with an error chosen through B.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 Dove sta la dipendenza: i residui
// ---------------------------------------------------------------------------

/** The thresholds of the adjusted residuals: 5%, 1%, Bonferroni for the 15 cells, 0.1%. */
const z = (alpha) => Math.sqrt(hw.chi2Quantile(alpha, 1));
const LEVEL_ALPHAS = Object.freeze([hw.SIGNIFICANCE, 0.01, hw.SIGNIFICANCE / 15, 0.001]);
const LEVEL_NAMES = Object.freeze([['5%', '5%'], ['1%', '1%'], ['Bonferroni', 'Bonferroni'], ['0,1%', '0.1%']]);

const residualNumbers = once(() => {
  const s = proto();
  return { udpNormal: s.adjusted[UDP][NORMAL], icmpDos: s.adjusted[ICMP][DOS], udpDos: s.adjusted[UDP][DOS], plain: z(hw.SIGNIFICANCE) };
});

const residualsSection = explain(
  ['Dove sta la dipendenza?', 'Where is the dependence?'],
  { pieces: blocks(4), data: residualNumbers },
  light('b0', [
    'Il χ² dice se c\'è una dipendenza, non dove. Il residuo aggiustato di ogni cella, circa normale standard sotto H0, dice quali celle si allontanano.',
    'χ² says whether there is a dependence, not where. The adjusted residual of each cell, about standard normal under H0, says which cells stray.',
  ]),
  pick(
    (c) => [`Sotto H0, quante celle superano ±${c.F.num(c.data.plain, 2)} per caso?`, `Under H0, how many cells exceed ±${c.F.num(c.data.plain, 2)} by chance?`],
    [
      [['Circa 1 su 20', 'About 1 in 20'], true, ['È la soglia del 5%: con molte celle qualcuna la supera per caso, e per questo serve una soglia più severa.', 'It is the 5% threshold: with many cells some exceed it by chance, which is why a stricter threshold is needed.']],
      [['Nessuna', 'None'], false, ['Al 5% circa una cella su 20 la supera anche senza dipendenza.', 'At 5% about one cell in 20 exceeds it even without dependence.']],
      [['Metà', 'Half'], false, ['Molte meno: circa una su 20, il 5%.', 'Far fewer: about one in 20, the 5%.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `I residui più grandi: UDP × normale ${c.F.num(c.data.udpNormal, 2)}, ICMP × DoS ${c.F.num(c.data.icmpDos, 2)} e UDP × DoS ${c.F.num(c.data.udpDos, 2)}. Con 15 celle la soglia di Bonferroni è più sicura.`,
    `The largest residuals: UDP × normal ${c.F.num(c.data.udpNormal, 2)}, ICMP × DoS ${c.F.num(c.data.icmpDos, 2)} and UDP × DoS ${c.F.num(c.data.udpDos, 2)}. With 15 cells Bonferroni's threshold is safer.`,
  ]),
  spot('b3', ['Toccate il paragrafo con il perché di queste celle.', 'Tap the paragraph with the reason for these cells.'], {
    after: [
      'Questo: le DoS su ICMP sono smurf e pod, le R2L su UDP richieste SNMP, e neptune, il SYN flood, è tutto TCP. I residui ritrovano i meccanismi degli attacchi.',
      'This one: the DoS on ICMP are smurf and pod, the R2L on UDP SNMP requests, and neptune, the SYN flood, is all TCP. The residuals find the mechanisms of the attacks.',
    ],
  }),
  so([
    'Nelle celle con i residui aggiustati più grandi: lì l\'osservato si allontana dall\'atteso molto più di quanto il caso spieghi.',
    'In the cells with the largest adjusted residuals: there the observed count strays from the expected one far more than chance explains.',
  ]),
);

const residualFacts = byKey((level) => {
  const s = proto();
  const threshold = z(LEVEL_ALPHAS[level]);
  const grid = s.adjusted.map((row) => row.map((r) => ({ r, above: Math.abs(r) >= threshold })));
  return { level, threshold, grid, count: grid.flat().filter((g) => g.above).length, cells: grid.flat().length, udpDos: s.adjusted[UDP][DOS], observed: s.counts[UDP][DOS], expected: s.expected[UDP][DOS] };
});

const residualFigure = (c) => {
  const cells = [];
  const texts = [];
  c.data.grid.forEach((row, i) => row.forEach((g, j) => {
    cells.push({ x0: j, x1: j + 1, y0: 2 - i, y1: 3 - i, color: g.r > 0 ? 1 : 0, alpha: g.above ? Math.min(0.85, 0.3 + Math.abs(g.r) / 50) : 0.07, part: g.above ? 'above' : 'below', say: () => `${PROTOCOL_NAMES[i]} × ${className(c, j)}: ${c.F.num(g.r, 2)}` });
    texts.push({ x: j + 0.5, y: 2.5 - i, dy: 4, align: 'center', text: c.F.num(g.r, 1), color: 6, bold: g.above });
  }));
  return {
    x0: 0,
    x1: 5,
    y0: 0,
    y1: 3,
    aspect: [0.42, 0.7],
    xTicks: [0.5, 1.5, 2.5, 3.5, 4.5],
    yTicks: [0.5, 1.5, 2.5],
    xFormat: (v) => className(c, Math.floor(v)) ?? '',
    yFormat: (v) => PROTOCOL_NAMES[2 - Math.floor(v)] ?? '',
    cells,
    texts,
  };
};

const residualsFormula = explain(
  ['Quali celle si allontanano davvero dall\'attesa?', 'Which cells really stray from the expected count?'],
  {
    pieces: {
      gap: { line: 0, text: '(n_ij - E_ij)' },
      scale: { line: 0, text: '√(E_ij (1 - n_i./N)(1 - n_.j/N))' },
    },
    params: { level: 0 },
    controls: (c) => [slider('level', [0, 1, 2, 3], (v, F) => [`Soglia: ${F.num(z(LEVEL_ALPHAS[v]), 2)} (${LEVEL_NAMES[v][0]})`, `Threshold: ${F.num(z(LEVEL_ALPHAS[v]), 2)} (${LEVEL_NAMES[v][1]})`])(c)],
    data: (p) => residualFacts(p.level),
    figure: residualFigure,
    label: ['I residui aggiustati delle 15 celle di protocollo per classe: colorate le celle oltre la soglia, rosse con più connessioni delle attese, blu con meno', 'The adjusted residuals of the 15 cells of protocol by class: coloured the cells beyond the threshold, red with more connections than expected, blue with fewer'],
  },
  tell([
    'Le 15 celle di protocollo × classe con il loro residuo aggiustato. Colorate quelle oltre la soglia: rosse se hanno più connessioni delle attese, blu se meno.',
    'The 15 cells of protocol × class with their adjusted residual. Coloured those beyond the threshold: red if they have more connections than expected, blue if fewer.',
  ]),
  light('gap', (c) => [
    `Sopra c'è lo scarto fra osservato e atteso: UDP × DoS ne ha ${c.F.int(c.data.observed)} contro ${c.F.num(c.data.expected, 1)}.`,
    `On top is the gap between observed and expected: UDP × DoS has ${c.F.int(c.data.observed)} against ${c.F.num(c.data.expected, 1)}.`,
  ]),
  light('scale', [
    'Sotto, la deviazione standard giusta, che tiene conto dei margini stimati: così il residuo è circa normale standard se protocollo e classe sono indipendenti.',
    'Below, the right standard deviation, which accounts for the estimated margins: so the residual is about standard normal if protocol and class are independent.',
  ]),
  pick(
    (c) => [`Il residuo di UDP × DoS è ${c.F.num(c.data.udpDos, 2)}. Che cosa vuol dire?`, `The residual of UDP × DoS is ${c.F.num(c.data.udpDos, 2)}. What does it mean?`],
    [
      [['Molte meno connessioni delle attese', 'Far fewer connections than expected'], true, ['Il segno meno vuol dire meno dell\'atteso, e 37 deviazioni standard non sono un caso: i DoS su UDP quasi non esistono.', 'The minus sign means fewer than expected, and 37 standard deviations are no accident: DoS on UDP hardly exist.']],
      [['Molte più connessioni delle attese', 'Far more connections than expected'], false, ['Il segno è meno: le connessioni sono meno delle attese.', 'The sign is minus: there are fewer connections than expected.']],
      [['Un errore nei dati', 'An error in the data'], false, ['Nessun errore: gli attacchi DoS di NSL-KDD usano TCP e ICMP, quasi mai UDP.', 'No error: the DoS attacks of NSL-KDD use TCP and ICMP, hardly ever UDP.']],
    ],
  ),
  move('level', (p) => p.level === 2, ['Portate la soglia a quella di Bonferroni.', 'Bring the threshold to Bonferroni\'s.'], {
    after: (c) => [
      `Con soglia ${c.F.num(c.data.threshold, 2)} restano colorate ${c.F.int(c.data.count)} celle su ${c.F.int(c.data.cells)}: dipendenze troppo grandi per il caso, anche cercandole in molte celle.`,
      `With threshold ${c.F.num(c.data.threshold, 2)} ${c.F.int(c.data.count)} cells out of ${c.F.int(c.data.cells)} stay coloured: dependences too big for chance, even when looking in many cells.`,
    ],
  }),
  so([
    'Quelle con il residuo aggiustato oltre la soglia, meglio quella di Bonferroni quando le celle sono tante: lì sta la dipendenza.',
    'Those with the adjusted residual beyond the threshold, better Bonferroni\'s when the cells are many: that is where the dependence is.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 Quanto e' forte: la V di Cramer
// ---------------------------------------------------------------------------

const strengthNumbers = once(() => {
  const s = proto();
  return { v: s.V, w: s.w, log10p: s.log10p };
});

const strengthSection = explain(
  ['Quanto è forte la dipendenza?', 'How strong is the dependence?'],
  { pieces: blocks(3), data: strengthNumbers },
  light('b0', [
    'Il χ² cresce con N: con le stesse proporzioni e il doppio dei dati raddoppia. Per la forza, Cramér divide il χ² per il suo massimo.',
    'χ² grows with N: with the same proportions and twice the data it doubles. For the strength, Cramér divides χ² by its maximum.',
  ]),
  pick(
    (c) => [`p ≈ 10^${c.F.int(Math.round(c.data.log10p))}: vuol dire una dipendenza enorme?`, `p ≈ 10^${c.F.int(Math.round(c.data.log10p))}: does it mean a huge dependence?`],
    [
      [(c) => [`No: V = ${c.F.num(c.data.v, 3)}, media`, `No: V = ${c.F.num(c.data.v, 3)}, medium`], true, (c) => [`Il p-value dice quanto siamo sicuri che ci sia; la V quanto è grande. Qui w = ${c.F.num(c.data.w, 3)}, un effetto medio.`, `The p-value says how sure we are that it exists; V how big it is. Here w = ${c.F.num(c.data.w, 3)}, a medium effect.`]],
      [['Sì', 'Yes'], false, (c) => [`No: con 22.544 connessioni anche una dipendenza media dà un p minuscolo. V = ${c.F.num(c.data.v, 3)}.`, `No: with 22,544 connections even a medium dependence gives a tiny p. V = ${c.F.num(c.data.v, 3)}.`]],
      [['Vuol dire che non c\'è', 'It means there is none'], false, ['Al contrario: un p così piccolo dice che la dipendenza c\'è di sicuro.', 'The other way round: such a small p says the dependence surely exists.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'V = 0 è l\'indipendenza, V = 1 vuol dire che una variabile decide l\'altra. Il p-value dice quanto siamo sicuri, la V quanto è grande.',
    'V = 0 is independence, V = 1 means one variable decides the other. The p-value says how sure we are, V how big it is.',
  ]),
  so([
    'Lo dice la V di Cramér, che non cresce con N: da 0, indipendenza, a 1, una variabile che decide l\'altra.',
    'Cramér\'s V says it, and it does not grow with N: from 0, independence, to 1, one variable deciding the other.',
  ]),
);

/** The simulated log at every size from 50 to 20,000, with a fixed dependence theta: V stays, p collapses. */
const STRENGTH_THETAS = Object.freeze([0, 0.1, 0.2, 0.3, 0.5]);

const seriesFacts = byKey((theta) => {
  const rows = hw.dependenceSeries(theta, hw.DEFAULT_SEED);
  const tail = rows.slice(-4);
  return {
    theta,
    vLine: rows.map((r) => [Math.log10(r.n), r.V]),
    pLine: rows.map((r) => [Math.log10(r.n), r.p]),
    typical: tail.reduce((s, r) => s + r.V, 0) / tail.length,
    biggest: rows[rows.length - 1].n,
    lastLog: rows[rows.length - 1].log10p,
  };
});

const seriesFigure = (c) => ({
  x0: Math.log10(hw.DEPENDENCE_SIZES[0]),
  x1: Math.log10(hw.DEPENDENCE_SIZES[hw.DEPENDENCE_SIZES.length - 1]),
  y0: 0,
  y1: 1,
  xTicks: [2, 3, 4],
  yTicks: [0, 0.5, 1],
  xFormat: powerOfTen(c),
  xName: 'n',
  lines: [{ a: hw.SIGNIFICANCE, b: 0, along: 'x', color: 0, width: 1, dashed: true, part: 'p' }],
  curves: [
    { points: c.data.pLine, color: 0, width: 2, part: 'p' },
    { points: c.data.vLine, color: 1, width: 2.2, part: 'v' },
  ],
  texts: [
    { x: c.data.vLine.at(-1)[0], y: c.data.vLine.at(-1)[1], dx: -6, dy: -8, align: 'right', text: 'V', color: 1, bold: true, part: 'v' },
    { x: c.data.pLine[0][0], y: c.data.pLine[0][1], dx: 4, dy: -8, align: 'left', text: 'p', color: 0, bold: true, part: 'p' },
  ],
});

const strengthFormula = explain(
  ['Il p-value crolla con n: e la forza?', 'The p-value collapses with n: and the strength?'],
  {
    pieces: {
      v: { line: 0, text: 'V = √(χ² / (N (min(r, c) - 1))) ∈ [0, 1]' },
      phi: { line: 0, text: ['φ = √(χ²/N) per una tabella 2 × 2', 'φ = √(χ²/N) for a 2 × 2 table'] },
      w: { line: 0, text: 'w = V √(min(r, c) - 1)' },
    },
    params: { theta: 0.1 },
    controls: (c) => [slider('theta', STRENGTH_THETAS, (v, F) => [`Dipendenza: θ = ${F.num(v, 1)}`, `Dependence: θ = ${F.num(v, 1)}`])(c)],
    data: (p) => seriesFacts(p.theta),
    figure: seriesFigure,
    label: ['Il registro di accessi simulato con una dipendenza fissa, da 50 a 20.000 accessi: la V di Cramér e il p-value del χ²', 'The simulated log of logins with a fixed dependence, from 50 to 20,000 logins: Cramér\'s V and the p-value of χ²'],
  },
  tell([
    'Il registro di accessi simulato con una dipendenza fissa θ, da 50 a 20.000 accessi: in rosso la V di Cramér, in blu il p-value del χ², con la tratteggiata al 5%.',
    'The simulated log of logins with a fixed dependence θ, from 50 to 20,000 logins: in red Cramér\'s V, in blue the p-value of χ², with the dashed line at 5%.',
  ]),
  light('v', (c) => [
    `La V divide il χ² per il suo massimo, N (min(r, c) - 1): non cresce con n. Qui resta intorno a ${c.F.num(c.data.typical, 2)}.`,
    `V divides χ² by its maximum, N (min(r, c) - 1): it does not grow with n. Here it stays around ${c.F.num(c.data.typical, 2)}.`,
  ]),
  light('p', (c) => (c.data.lastLog < -3
    ? [
      `Il p-value invece crolla: a n = ${c.F.int(c.data.biggest)} è circa 10^${c.F.int(Math.round(c.data.lastLog))}. Dice quanto siamo sicuri, non quanto è grande.`,
      `The p-value instead collapses: at n = ${c.F.int(c.data.biggest)} it is about 10^${c.F.int(Math.round(c.data.lastLog))}. It says how sure we are, not how big it is.`,
    ]
    : [
      `Senza dipendenza il p-value non crolla: a n = ${c.F.int(c.data.biggest)} vale ${c.F.num(10 ** c.data.lastLog, 2)}. Con una dipendenza, anche piccola, scenderebbe verso 0.`,
      `Without dependence the p-value does not collapse: at n = ${c.F.int(c.data.biggest)} it is ${c.F.num(10 ** c.data.lastLog, 2)}. With a dependence, even a small one, it would fall towards 0.`,
    ])),
  pick(
    ['n cresce, la V resta, il p crolla. La dipendenza è cambiata?', 'n grows, V stays, p collapses. Has the dependence changed?'],
    [
      [['No, è solo più sicura', 'No, it is just surer'], true, ['La dipendenza è la stessa a ogni n: con più dati si vede meglio, e il p-value scende.', 'The dependence is the same at every n: with more data it shows better, and the p-value drops.']],
      [['Sì, è più forte', 'Yes, it is stronger'], false, ['La V, che misura la forza, resta la stessa: cambia solo quanto siamo sicuri.', 'V, which measures the strength, stays the same: only how sure we are changes.']],
      [['Sì, è più debole', 'Yes, it is weaker'], false, ['Nessuna delle due: la V resta, è il p-value che scende con n.', 'Neither: V stays, it is the p-value that drops with n.']],
    ],
  ),
  move('theta', (p) => p.theta >= 0.3, ['Portate la dipendenza a θ = 0,3.', 'Bring the dependence to θ = 0.3.'], {
    after: (c) => [
      `Con θ = ${c.F.num(c.data.theta, 1)} la V sta intorno a ${c.F.num(c.data.typical, 2)}: la forza cambia con la dipendenza, non con il numero di accessi.`,
      `With θ = ${c.F.num(c.data.theta, 1)} V stays around ${c.F.num(c.data.typical, 2)}: the strength changes with the dependence, not with the number of logins.`,
    ],
  }),
  light('w', (c) => [
    `La w di Cohen, V √(min(r, c) - 1), ha le soglie 0,1, 0,3 e 0,5. Su protocollo × classe V = ${c.F.num(strengthNumbers().v, 3)} e w = ${c.F.num(strengthNumbers().w, 3)}: un effetto medio.`,
    `Cohen's w, V √(min(r, c) - 1), has the thresholds 0.1, 0.3 and 0.5. On protocol × class V = ${c.F.num(strengthNumbers().v, 3)} and w = ${c.F.num(strengthNumbers().w, 3)}: a medium effect.`,
  ]),
  so([
    'Resta: la V di Cramér misura la forza e non cresce con n. Il p-value dice solo quanto siamo sicuri che la dipendenza ci sia.',
    'It stays: Cramér\'s V measures the strength and does not grow with n. The p-value only says how sure we are that the dependence exists.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.10 Associazione non e' causalita'
// ---------------------------------------------------------------------------

const berkeley = once(() => {
  const rate = ([[a, b], [c, d]]) => ({ men: a / (a + b), women: c / (c + d), menCount: a + b, womenCount: c + d });
  const departments = hw.UCB.departments.map((name, d) => ({ name, ...rate(hw.ucbTable(d)) }));
  const all = hw.tableStats(hw.ucbTable());
  const cmh = hw.cmhTest(hw.UCB.departments.map((_, d) => hw.ucbTable(d)));
  return {
    departments,
    ...rate(hw.ucbTable()),
    chi: all.chi2,
    chiLog: all.log10p,
    cmh: cmh.statistic,
    cmhP: cmh.p,
    ratio: cmh.oddsRatio,
    ahead: departments.filter((d) => d.women > d.men).length,
  };
});

const causationSection = explain(
  ['Una dipendenza vuol dire che una cosa causa l\'altra?', 'Does a dependence mean that one thing causes the other?'],
  { pieces: blocks(5), data: berkeley },
  light('b0', [
    'Una dipendenza può venire da una causa diretta, da una causa inversa, da una causa comune, dalla selezione dei dati o dal caso. Solo la randomizzazione li separa.',
    'A dependence can come from a direct cause, a reverse cause, a common cause, the selection of the data or chance. Only randomization tells them apart.',
  ]),
  pick(
    (c) => [`A Berkeley gli ammessi: uomini ${c.F.num(100 * c.data.men, 1)}%, donne ${c.F.num(100 * c.data.women, 1)}%. Discriminazione?`, `At Berkeley the admitted: men ${c.F.num(100 * c.data.men, 1)}%, women ${c.F.num(100 * c.data.women, 1)}%. Discrimination?`],
    [
      [['No, conta il dipartimento', 'No, the department matters'], true, (c) => [`In ${c.F.int(c.data.ahead)} dipartimenti su ${c.F.int(c.data.departments.length)} le donne erano ammesse più spesso: avevano fatto domanda dove entrare era difficile.`, `In ${c.F.int(c.data.ahead)} departments out of ${c.F.int(c.data.departments.length)} women were admitted more often: they had applied where getting in was hard.`]],
      [['Sì, la differenza è enorme', 'Yes, the gap is huge'], false, ['La differenza è vera, ma viene dal dipartimento: dentro ogni dipartimento quasi sparisce.', 'The gap is real, but it comes from the department: within each department it nearly vanishes.']],
      [['Non si può dire nulla', 'Nothing can be said'], false, ['Si può: guardando dentro i dipartimenti la discriminazione delle donne non si vede.', 'It can: looking within the departments, discrimination of women does not show.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Il paradosso di Simpson: un\'associazione in tutta la popolazione può sparire o invertirsi dentro ogni strato. A Berkeley il confondente era il dipartimento.',
    'Simpson\'s paradox: an association in the whole population can vanish or turn around within every stratum. At Berkeley the confounder was the department.',
  ]),
  spot('b4', ['Toccate il paragrafo sulle trappole dei dati di sicurezza.', 'Tap the paragraph about the traps of security data.'], {
    after: [
      'Questo: non è il protocollo che causa l\'attacco, è l\'attacco che sceglie il protocollo. E le proporzioni di NSL-KDD non sono quelle di una rete vera.',
      'This one: it is not the protocol that causes the attack, it is the attack that chooses the protocol. And the proportions of NSL-KDD are not those of a real network.',
    ],
  }),
  so([
    'No: può venire da una causa comune, dalla selezione o dal caso. Per leggerla come causa servono un esperimento o ipotesi dichiarate.',
    'No: it can come from a common cause, the selection or chance. To read it as a cause an experiment or declared assumptions are needed.',
  ]),
);

const causationFigure = (c) => {
  const size = (n) => 3 + Math.sqrt(n) / 6;
  const at = c.data.departments.length + 0.6;
  const markers = c.data.departments.flatMap((d, k) => [
    { x: k - 0.14, y: d.men, color: 0, radius: size(d.menCount), part: 'strata', say: () => `${d.name}: ${c.F.num(100 * d.men, 1)}%` },
    { x: k + 0.14, y: d.women, color: 1, radius: size(d.womenCount), part: 'strata', say: () => `${d.name}: ${c.F.num(100 * d.women, 1)}%` },
  ]);
  markers.push({ x: at - 0.14, y: c.data.men, color: 0, radius: 9, part: 'pooled', say: () => `${c.F.num(100 * c.data.men, 1)}%` });
  markers.push({ x: at + 0.14, y: c.data.women, color: 1, radius: 9, part: 'pooled', say: () => `${c.F.num(100 * c.data.women, 1)}%` });
  return {
    x0: -0.6,
    x1: at + 0.6,
    y0: 0,
    y1: 1,
    xTicks: [...c.data.departments.map((_, k) => k), at],
    yTicks: [0, 0.5, 1],
    xFormat: (v) => (v > c.data.departments.length - 0.5 ? inLang(c, ['tutti', 'all']) : c.data.departments[Math.round(v)]?.name ?? ''),
    yFormat: (v) => `${c.F.hundred(v)}%`,
    yName: inLang(c, ['ammessi', 'admitted']),
    markers,
  };
};

const causationFormula = explain(
  ['A parità di dipartimento, chi è ammesso di più?', 'Department by department, who is admitted more?'],
  {
    pieces: { cmh: { line: 0 }, odds: { line: 1 } },
    data: berkeley,
    figure: causationFigure,
    label: ['Le ammissioni di Berkeley nel 1973: la quota di ammessi fra uomini e donne in ogni dipartimento, e in tutti insieme', 'The Berkeley admissions of 1973: the share admitted among men and women in each department, and in all together'],
  },
  tell([
    'Berkeley, 1973: per ogni dipartimento la quota di ammessi fra gli uomini (blu) e fra le donne (rosse), più grandi dove le domande erano di più; a destra tutti insieme.',
    'Berkeley, 1973: for each department the share admitted among men (blue) and among women (red), larger where there were more applications; on the right all together.',
  ]),
  light('pooled', (c) => [
    `Tutti insieme: uomini ${c.F.num(100 * c.data.men, 1)}%, donne ${c.F.num(100 * c.data.women, 1)}%, χ² = ${c.F.num(c.data.chi, 1)}, p ≈ 10^${c.F.int(Math.round(c.data.chiLog))}. Sembra una discriminazione.`,
    `All together: men ${c.F.num(100 * c.data.men, 1)}%, women ${c.F.num(100 * c.data.women, 1)}%, χ² = ${c.F.num(c.data.chi, 1)}, p ≈ 10^${c.F.int(Math.round(c.data.chiLog))}. It looks like discrimination.`,
  ]),
  pick(
    ['Dentro i dipartimenti, chi è ammesso più spesso?', 'Within the departments, who is admitted more often?'],
    [
      [(c) => [`Le donne, in ${c.F.int(c.data.ahead)} su ${c.F.int(c.data.departments.length)}`, `Women, in ${c.F.int(c.data.ahead)} of ${c.F.int(c.data.departments.length)}`], true, ['Le donne avevano fatto domanda soprattutto nei dipartimenti difficili, a destra: è il paradosso di Simpson.', 'Women had applied mostly to the hard departments, on the right: it is Simpson\'s paradox.']],
      [['Gli uomini, ovunque', 'Men, everywhere'], false, ['Guardate i punti rossi: in quasi tutti i dipartimenti stanno sopra o accanto ai blu.', 'Look at the red points: in nearly every department they lie above or next to the blue ones.']],
      [['Nessuno: sono identici', 'Nobody: they are identical'], false, ['Non sono identici, ma la grande differenza di tutti insieme sparisce.', 'They are not identical, but the big gap of all together vanishes.']],
    ],
  ),
  light(['cmh', 'strata'], (c) => [
    `Cochran-Mantel-Haenszel confronta uomini e donne dentro ogni dipartimento, poi somma: CMH = ${c.F.num(c.data.cmh, 3)}, p = ${c.F.num(c.data.cmhP, 3)}.`,
    `Cochran-Mantel-Haenszel compares men and women within each department, then adds up: CMH = ${c.F.num(c.data.cmh, 3)}, p = ${c.F.num(c.data.cmhP, 3)}.`,
  ]),
  light('odds', (c) => [
    `L'odds ratio comune uomini contro donne è ${c.F.num(c.data.ratio, 3)}: a parità di dipartimento, nessuna prova di una discriminazione delle donne.`,
    `The common odds ratio of men against women is ${c.F.num(c.data.ratio, 3)}: department by department, no evidence of discrimination against women.`,
  ]),
  so([
    'Nessuno dei due in modo chiaro: la differenza di tutti insieme veniva dal dipartimento. Il test va fatto dentro gli strati.',
    'Neither clearly: the gap of all together came from the department. The test has to be done within the strata.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.11 I dati: NSL-KDD
// ---------------------------------------------------------------------------

const dataNumbers = once(() => {
  const s = proto();
  return { total: s.N, attacks: s.N - s.colTotals[NORMAL] };
});

const dataSection = explain(
  ['Da dove vengono i dati?', 'Where do the data come from?'],
  { pieces: blocks(1), data: dataNumbers },
  pick(
    ['Perché NSL-KDD e non la KDD Cup 1999?', 'Why NSL-KDD and not the KDD Cup 1999?'],
    [
      [['Toglie i record duplicati', 'It removes the duplicate records'], true, ['Circa tre quarti dei record della KDD Cup erano duplicati: NSL-KDD li toglie.', 'About three quarters of the records of the KDD Cup were duplicates: NSL-KDD removes them.']],
      [['È più recente di vent\'anni', 'It is twenty years newer'], false, ['Viene dagli stessi dati DARPA del 1998: cambia che i duplicati sono tolti.', 'It comes from the same DARPA data of 1998: what changes is that duplicates are removed.']],
      [['Ha più attacchi', 'It has more attacks'], false, ['La differenza vera è che i record duplicati sono tolti.', 'The real difference is that duplicate records are removed.']],
    ],
    { hide: 'b0' },
  ),
  light('b0', [
    'Il traffico simulato di una base aerea, DARPA 1998; la KDD Cup 1999 ne ha fatto 41 caratteristiche per connessione; NSL-KDD ha tolto i duplicati.',
    'The simulated traffic of an air base, DARPA 1998; the KDD Cup 1999 turned it into 41 features per connection; NSL-KDD removed the duplicates.',
  ]),
  tell((c) => [
    `La pagina usa KDDTest+: ${c.F.int(c.data.total)} connessioni, ${c.F.int(c.data.attacks)} attacchi in quattro classi, DoS, Probe, R2L e U2R.`,
    `The page uses KDDTest+: ${c.F.int(c.data.total)} connections, ${c.F.int(c.data.attacks)} attacks in four classes, DoS, Probe, R2L and U2R.`,
  ]),
  so([
    'Da un traffico simulato del 1998, ripulito dai duplicati: un banco di prova noto, con proporzioni che non sono quelle di una rete vera.',
    'From a simulated traffic of 1998, cleaned of duplicates: a well-known test bed, with proportions that are not those of a real network.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-events': eventsSection,
  'th-events/formula-1': eventsFormula,
  'th-variables': variablesSection,
  'th-variables/formula-1': variablesFormula,
  'th-table': tableSection,
  'th-table/formula-1': tableFormula,
  'th-chi2': chiSection,
  'th-chi2/formula-1': chiFormula,
  'th-g': gSection,
  'th-g/formula-1': gFormula,
  'th-small': smallSection,
  'th-small/formula-1': smallFormula,
  'th-permutation': permSection,
  'th-permutation/formula-1': permFormula,
  'th-residuals': residualsSection,
  'th-residuals/formula-1': residualsFormula,
  'th-strength': strengthSection,
  'th-strength/formula-1': strengthFormula,
  'th-causation': causationSection,
  'th-causation/formula-1': causationFormula,
  'th-data': dataSection,
});

export default GUIDES;
