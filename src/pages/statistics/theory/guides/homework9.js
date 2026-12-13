// src/pages/statistics/theory/guides/homework9.js
// Le guide della teoria dell'Homework #9, per chi non conosce la statistica:
// di ogni sezione e riquadro di formule la domanda a cui risponde, e pochi
// passi con parole di tutti i giorni (chartkit/kitSteps.js, explain). La
// chiave e' il posto del testo: 'sezione' e 'sezione/formula-1', contati
// dentro la sezione (TheoryPage.jsx). I pezzi di una formula si trovano dal
// loro testo, uguale nelle due lingue o scritto in tutte e due; quelli di una
// sezione dai blocchi. I piccoli grafici disegnano quello che dice la
// formula, con le parti chiamate come i suoi pezzi, cosi' che si accendono
// insieme; i loro comandi esistono solo nella guida. I numeri vengono dalla
// libreria dell'homework, con i valori iniziali della pagina (lambda = 2,
// T = 100, seme 2026): nessuno e' scritto a mano.
import * as hw from '../../hw9/homework9.js';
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

/** What a function without arguments gives, computed the first time it is asked for. */
const once = (f) => {
  let value = null;
  return () => {
    if (value === null) value = f();
    return value;
  };
};

/** The starting values of the page: rate, horizon and repetitions. */
const P0 = hw.PROCESS_DEFAULT;
/** The arrivals of the page with its starting values, and their gaps. */
const pagePath = once(() => {
  const times = Array.from(hw.simulateProcess(P0));
  return { times, gaps: Array.from(hw.gapsOf(times)) };
});
/** The mean of a list. */
const meanOf = (list) => list.reduce((s, v) => s + v, 0) / list.length;

// ---------------------------------------------------------------------------
// 1.1 Il processo di Poisson e le sue tre definizioni
// ---------------------------------------------------------------------------

const definitionsSection = explain(
  ['Che cos\'è un processo di Poisson?', 'What is a Poisson process?'],
  { pieces: blocks(3) },
  light('b0', [
    'Un contatore di eventi: quante richieste, pacchetti o allarmi sono arrivati fino al tempo t. Non scende mai, e sale di uno a ogni arrivo.',
    'A counter of events: how many requests, packets or alarms have arrived by time t. It never goes down, and goes up by one at each arrival.',
  ]),
  light('b1', [
    'Tre modi di dire che gli arrivi sono a caso: guardando quanti ne cadono in un tratto (A), in un istante brevissimo (B), o quanto si aspetta fra uno e l\'altro (C).',
    'Three ways to say the arrivals are random: looking at how many fall in a stretch (A), in a very short instant (B), or how long you wait between one and the next (C).',
  ]),
  pick(
    ['Le tre definizioni descrivono tre processi diversi?', 'Do the three definitions describe three different processes?'],
    [
      [['No, lo stesso processo', 'No, the same process'], true, ['Ognuna implica le altre, e l\'ultimo paragrafo lo dimostra: sono tre fotografie dello stesso processo.', 'Each one implies the others, and the last paragraph proves it: they are three photographs of the same process.']],
      [['Sì, tre processi', 'Yes, three processes'], false, ['Sembrano diverse, ma ognuna implica le altre: il processo è uno, guardato da tre lati.', 'They look different, but each one implies the others: the process is one, looked at from three sides.']],
      [['Solo A e B coincidono', 'Only A and B coincide'], false, ['Coincide anche C: dai tempi di attesa esponenziali si ritrovano i conteggi di Poisson, e viceversa.', 'C coincides too: from exponential waits the Poisson counts come back, and the other way round.']],
    ],
    { hide: 'b2' },
  ),
  spot('b2', ['Toccate il paragrafo che fa passare da una definizione all\'altra.', 'Tap the paragraph that goes from one definition to another.'], {
    after: [
      'Questo: A dà B sviluppando l\'esponenziale, B dà A con un\'equazione per le probabilità, e A e C si danno a vicenda con i teoremi delle sezioni 1.3 e 1.4.',
      'This one: A gives B by expanding the exponential, B gives A through an equation for the probabilities, and A and C give each other through the theorems of sections 1.3 and 1.4.',
    ],
  }),
  so([
    'Un contatore di arrivi del tutto a caso: lo si può definire dai conteggi, dagli istanti brevissimi o dalle attese, ed è sempre lo stesso.',
    'A counter of completely random arrivals: it can be defined by the counts, by very short instants or by the waits, and it is always the same.',
  ]),
);

/** The first seconds of the path of the page, with a rate of the guide: the same stream of the generator. */
const PATH_T = 10;
const PATH_RATES = Object.freeze([0.5, 1, 2, 4]);
/** The short window of definition B, h long. */
const WINDOW = Object.freeze([4, 4.4]);

const pathFacts = (lambda) => {
  const times = Array.from(hw.simulateProcess({ lambda, T: PATH_T }));
  return { rate: lambda, times, count: times.length };
};

const pathFigure = (c) => {
  const { times, count } = c.data;
  const top = Math.max(5, Math.ceil((count + 1) / 5) * 5);
  const stairs = [[0, 0]];
  times.forEach((t, i) => stairs.push([t, i], [t, i + 1]));
  stairs.push([PATH_T, count]);
  const [w0, w1] = WINDOW;
  return {
    x0: 0,
    x1: PATH_T,
    y0: -top * 0.06,
    y1: top,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: hw.niceTicks(0, top, 5),
    xName: inLang(c, ['tempo (s)', 'time (s)']),
    yName: 'N(t)',
    polygons: [{ points: [[w0, -top * 0.06], [w1, -top * 0.06], [w1, top], [w0, top]], color: 2, alpha: 0.16, part: 'B' }],
    curves: [{ points: stairs, color: 0, width: 1.8, part: 'A', say: (t, v) => inLang(c, [`${c.F.int(v)} arrivi fino a t = ${c.F.num(t, 2)}`, `${c.F.int(v)} arrivals by t = ${c.F.num(t, 2)}`]) }],
    points: [{ xs: times, ys: times.map(() => 0), color: 1, size: 3.2, part: 'C', say: (t) => inLang(c, [`un arrivo a t = ${c.F.num(t, 2)}`, `an arrival at t = ${c.F.num(t, 2)}`]) }],
  };
};

const definitionsFormula = explain(
  ['Tre definizioni: che cosa guarda ognuna?', 'Three definitions: what does each one look at?'],
  {
    pieces: { A: { line: 0 }, B: { line: 1 }, C: { line: 2 }, law: { line: 0, text: 'N(t) ~ Poisson(λt)' }, rare: { line: 1, text: 'P(N(h) = 1) = λh + o(h)' } },
    params: { rate: P0.lambda },
    controls: (c) => [slider('rate', PATH_RATES, (v, F) => [`Arrivi al secondo: λ = ${F.plain(v)}`, `Arrivals per second: λ = ${F.plain(v)}`])(c)],
    data: (p) => pathFacts(p.rate),
    figure: pathFigure,
    label: ['I primi 10 secondi di un processo di Poisson: la scala dei conteggi, gli arrivi sull\'asse del tempo e una finestra breve', 'The first 10 seconds of a Poisson process: the staircase of the counts, the arrivals on the time axis and a short window'],
  },
  light('A', (c) => [
    `A guarda i conteggi: in un tratto lungo t gli arrivi seguono la legge di Poisson, in media λt. La scala sale di uno a ogni arrivo: qui ${c.F.int(c.data.count)} in ${c.F.int(PATH_T)} secondi.`,
    `A looks at the counts: in a stretch t long the arrivals follow Poisson's law, λt on average. The staircase goes up by one at each arrival: here ${c.F.int(c.data.count)} in ${c.F.int(PATH_T)} seconds.`,
  ]),
  light('C', [
    'C guarda le attese: ogni attesa fra due arrivi (i punti sull\'asse) è estratta da sola dalla legge esponenziale, e gli arrivi sono le loro somme.',
    'C looks at the waits: each wait between two arrivals (the dots on the axis) is drawn on its own from the exponential law, and the arrivals are their sums.',
  ]),
  light(['B', 'rare'], (c) => [
    `B guarda attraverso una finestra brevissima, lunga h: un arrivo con probabilità circa λh, due quasi mai. La banda verde è lunga ${c.F.num(WINDOW[1] - WINDOW[0], 1)} secondi.`,
    `B looks through a very short window, h long: one arrival with probability about λh, two almost never. The green band is ${c.F.num(WINDOW[1] - WINDOW[0], 1)} seconds long.`,
  ]),
  move('rate', (p, c, start) => p.rate !== start.rate, ['Cambiate il ritmo λ: la scala diventa più ripida o più piatta, e le attese più corte o più lunghe.', 'Change the rate λ: the staircase gets steeper or flatter, and the waits shorter or longer.'], {
    after: (c) => [
      `Con λ = ${c.F.plain(c.data.rate)} arrivano ${c.F.int(c.data.count)} eventi in ${c.F.int(PATH_T)} secondi; A ne aspetta in media λt = ${c.F.num(c.data.rate * PATH_T, 0)}, e C attese medie di 1/λ = ${c.F.num(1 / c.data.rate, 2)} secondi.`,
      `With λ = ${c.F.plain(c.data.rate)} there are ${c.F.int(c.data.count)} events in ${c.F.int(PATH_T)} seconds; A expects λt = ${c.F.num(c.data.rate * PATH_T, 0)} on average, and C mean waits of 1/λ = ${c.F.num(1 / c.data.rate, 2)} seconds.`,
    ],
  }),
  pick(
    ['Quale definizione usa un computer per creare gli arrivi uno dopo l\'altro?', 'Which definition does a computer use to make the arrivals one after another?'],
    [
      [['C, sommando le attese', 'C, adding up the waits'], true, ['Si estrae un\'attesa esponenziale, poi un\'altra, e si somma finché si supera il tempo T: è il primo metodo della sezione 1.2.', 'You draw an exponential wait, then another, and add them up until you pass the time T: it is the first method of section 1.2.']],
      [['A, dai conteggi', 'A, from the counts'], false, ['Si può fare: prima quanti arrivi, poi dove, a caso. Ma così non escono uno dopo l\'altro, escono tutti insieme e poi si ordinano.', 'It can be done: first how many arrivals, then where, at random. But then they do not come one after another, they come all together and are sorted.']],
      [['B, con istanti brevi', 'B, with short instants'], false, ['Una griglia di istanti brevi funziona solo al limite: è esatta quando gli istanti diventano infinitamente corti.', 'A grid of short instants works only in the limit: it is exact when the instants become infinitely short.']],
    ],
  ),
  so([
    'A i conteggi in un tratto, B un istante brevissimo, C le attese fra un arrivo e l\'altro. Tre sguardi, un processo solo.',
    'A the counts in a stretch, B a very short instant, C the waits between one arrival and the next. Three views, a single process.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 Simularlo
// ---------------------------------------------------------------------------

const simulationSection = explain(
  ['Come crea un computer arrivi a caso?', 'How does a computer make random arrivals?'],
  { pieces: blocks(4) },
  light('b0', [
    'Il trucco dell\'inversione: da un numero a caso fra 0 e 1, U, si ottiene un\'attesa esponenziale con -ln(U)/λ. Si sommano le attese finché si supera T.',
    'The inversion trick: from a random number between 0 and 1, U, you get an exponential wait with -ln(U)/λ. You add up the waits until you pass T.',
  ]),
  light('b1', [
    'Il secondo modo: si estrae prima quanti arrivi ci sono, poi li si sparge a caso sul tratto e li si mette in ordine.',
    'The second way: you first draw how many arrivals there are, then scatter them at random over the stretch and put them in order.',
  ]),
  light('b2', [
    'Il terzo: una griglia di istanti brevi, e in ognuno un arrivo con una piccola probabilità p, come una moneta truccata lanciata tante volte.',
    'The third: a grid of short instants, and in each one an arrival with a small probability p, like a loaded coin tossed many times.',
  ]),
  pick(
    ['Quale dei tre modi è esatto solo al limite?', 'Which of the three ways is exact only in the limit?'],
    [
      [['La griglia', 'The grid'], true, ['Con istanti di lunghezza finita due arrivi non possono cadere vicinissimi: la griglia diventa il processo solo quando p tende a 0.', 'With instants of finite length two arrivals cannot fall very close: the grid becomes the process only when p goes to 0.']],
      [['Le attese', 'The waits'], false, ['Le attese esponenziali sono la definizione C: il metodo è esatto.', 'The exponential waits are definition C: the method is exact.']],
      [['Il conteggio', 'The count'], false, ['È esatto anche questo, per l\'uniformità condizionata della sezione 1.5: dato il numero, gli arrivi sono sparsi a caso.', 'This one is exact too, because of the conditional uniformity of section 1.5: given the number, the arrivals are scattered at random.']],
    ],
  ),
  spot('b3', ['Toccate il paragrafo che mette alla prova i tre modi.', 'Tap the paragraph that puts the three ways to the test.'], {
    after: (c) => [
      `Questo: su ${c.F.int(P0.R)} ripetizioni i tre modi danno conteggi con varianza uguale alla media, come vuole Poisson, e il test non li distingue dalla legge vera.`,
      `This one: over ${c.F.int(P0.R)} repetitions the three ways give counts with variance equal to the mean, as Poisson wants, and the test does not tell them from the true law.`,
    ],
  }),
  so([
    'In tre modi: sommando attese esponenziali, spargendo a caso un numero estratto di arrivi, o con una griglia sempre più fine.',
    'In three ways: adding up exponential waits, scattering a drawn number of arrivals at random, or with a finer and finer grid.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 Le attese: Exp(lambda) e l'assenza di memoria
// ---------------------------------------------------------------------------

/** The gaps of the page against the exponential law: how many, their average and the ones of the law. */
const gapNumbers = once(() => {
  const { gaps } = pagePath();
  return { count: gaps.length, average: meanOf(gaps), law: 1 / P0.lambda, half: Math.LN2 / P0.lambda };
});

const gapsSection = explain(
  ['Quanto si aspetta fra un arrivo e il successivo?', 'How long do you wait between one arrival and the next?'],
  { pieces: blocks(4), data: gapNumbers },
  light('b0', [
    'Il teorema: le attese sono indipendenti e seguono la legge esponenziale. La prova parte da un fatto semplice: aspettare più di t vuol dire zero arrivi in un tratto lungo t.',
    'The theorem: the waits are independent and follow the exponential law. The proof starts from a simple fact: waiting longer than t means zero arrivals in a stretch t long.',
  ]),
  light('b1', (c) => [
    `In media si aspetta 1/λ, qui ${c.F.num(c.data.law, 2)} secondi. E la seconda riga è la proprietà più strana: quello che si è già aspettato non conta.`,
    `On average you wait 1/λ, here ${c.F.num(c.data.law, 2)} seconds. And the second line is the strangest property: what you have already waited does not count.`,
  ]),
  pick(
    ['La legge esponenziale è l\'unica senza memoria?', 'Is the exponential law the only one without memory?'],
    [
      [['Sì, fra le leggi continue', 'Yes, among continuous laws'], true, ['La mancanza di memoria obbliga P(X > s + t) = P(X > s) P(X > t), e le sole soluzioni che scendono sono gli esponenziali.', 'The lack of memory forces P(X > s + t) = P(X > s) P(X > t), and the only solutions that go down are exponentials.']],
      [['No, anche la normale', 'No, the normal too'], false, ['Con la normale, dopo una lunga attesa l\'arrivo è sempre più vicino: ha memoria.', 'With the normal, after a long wait the arrival gets closer and closer: it has memory.']],
      [['No, tutte le leggi', 'No, all laws'], false, ['Un autobus con orario ha memoria: più si aspetta, più è vicino. La mancanza di memoria è un caso speciale.', 'A bus with a timetable has memory: the longer you wait, the closer it is. The lack of memory is a special case.']],
    ],
    { hide: 'b2' },
  ),
  spot('b3', ['Toccate il paragrafo con le attese vere della pagina.', 'Tap the paragraph with the real waits of the page.'], {
    after: (c) => [
      `Questo: le ${c.F.int(c.data.count)} attese della pagina hanno media ${c.F.num(c.data.average, 3)}, vicina a 1/λ = ${c.F.num(c.data.law, 3)}, e i test non trovano niente che non vada.`,
      `This one: the ${c.F.int(c.data.count)} waits of the page have mean ${c.F.num(c.data.average, 3)}, close to 1/λ = ${c.F.num(c.data.law, 3)}, and the tests find nothing wrong.`,
    ],
  }),
  so((c) => [
    `In media 1/λ, qui ${c.F.num(c.data.law, 2)} secondi, ma spesso meno: metà delle attese dura meno di ${c.F.num(c.data.half, 2)}. E quello che si è già aspettato non avvicina l'arrivo.`,
    `On average 1/λ, here ${c.F.num(c.data.law, 2)} seconds, but often less: half of the waits last less than ${c.F.num(c.data.half, 2)}. And what you have already waited does not bring the arrival closer.`,
  ]),
);

/** The lack of memory in the gaps of the page (hw.memoryCurves): for each wait already done, the share of the longer gaps that last t more. */
const memoryAll = once(() => hw.memoryCurves(pagePath().gaps, P0.lambda));

const memoryFacts = (shift) => {
  const m = memoryAll();
  const curve = m.curves[Math.max(0, hw.MEMORY_SHIFTS.indexOf(shift))];
  return { shift, waited: curve.shift, kept: curve.base, ts: m.ts, share: curve.values, theory: m.theory, ...gapNumbers() };
};

const memoryFigure = (c) => {
  const { ts, share, theory, law, half } = c.data;
  const end = ts[ts.length - 1];
  const at = (v) => Math.exp(-P0.lambda * v);
  return {
    x0: 0,
    x1: end,
    y0: 0,
    y1: 1.05,
    xTicks: hw.niceTicks(0, end, 5),
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xName: inLang(c, ['attesa t (s)', 'wait t (s)']),
    yName: 'P(X > t)',
    segments: [
      { list: [law, 0, law, at(law)], color: 2, part: 'mean' },
      { list: [half, 0, half, at(half)], color: 3, part: 'median' },
    ],
    curves: [
      { points: ts.map((t, i) => [t, theory[i]]), color: 0, width: 2, part: 'survival', say: (t, v) => `P(X > ${c.F.num(t, 2)}) = ${c.F.num(v, 3)}` },
      { points: ts.map((t, i) => [t, share[i]]).filter(([, v]) => v !== null), color: 1, width: 1.6, part: 'memory', say: (t, v) => inLang(c, [`dopo s: ${c.F.num(v, 3)} durano ancora ${c.F.num(t, 2)}`, `after s: ${c.F.num(v, 3)} last ${c.F.num(t, 2)} more`]) },
    ],
    markers: [
      { x: law, y: at(law), color: 2, radius: 4, part: 'mean', say: () => inLang(c, [`media 1/λ = ${c.F.num(law, 2)}`, `mean 1/λ = ${c.F.num(law, 2)}`]) },
      { x: half, y: at(half), color: 3, radius: 4, part: 'median', say: () => inLang(c, [`mediana ln 2/λ = ${c.F.num(half, 2)}`, `median ln 2/λ = ${c.F.num(half, 2)}`]) },
    ],
  };
};

const gapsFormula = explain(
  ['Se ho già aspettato, l\'arrivo è più vicino?', 'If I have already waited, is the arrival closer?'],
  {
    pieces: {
      survival: { line: 0, text: 'P(X > t) = e^(-λt)' },
      mean: { line: 0, text: 'E[X] = 1/λ' },
      cv: { line: 0, text: 'cv = 1' },
      median: { line: 0, text: ['mediana = ln 2/λ', 'median = ln 2/λ'] },
      memory: { line: 1 },
    },
    params: { shift: hw.MEMORY_SHIFTS[0] },
    controls: (c) => [slider('shift', hw.MEMORY_SHIFTS, (v, F) => [`Già aspettato: s = ${F.num(v / P0.lambda, 2)} s`, `Already waited: s = ${F.num(v / P0.lambda, 2)} s`])(c)],
    data: (p) => memoryFacts(p.shift),
    figure: memoryFigure,
    label: ['La probabilità di aspettare più di t, per la legge esponenziale e per le attese della pagina più lunghe di s, con la media e la mediana', 'The probability of waiting longer than t, for the exponential law and for the waits of the page longer than s, with the mean and the median'],
  },
  light('survival', (c) => [
    `La curva blu è la probabilità di aspettare più di t: parte da 1 e si dimezza ogni ${c.F.num(c.data.half, 2)} secondi, con λ = ${c.F.plain(P0.lambda)} arrivi al secondo.`,
    `The blue curve is the probability of waiting longer than t: it starts at 1 and halves every ${c.F.num(c.data.half, 2)} seconds, with λ = ${c.F.plain(P0.lambda)} arrivals per second.`,
  ]),
  light(['mean', 'median'], (c) => [
    `In media si aspetta ${c.F.num(c.data.law, 2)} secondi, ma metà delle attese dura meno di ${c.F.num(c.data.half, 2)}: poche attese lunghe tirano su la media.`,
    `On average you wait ${c.F.num(c.data.law, 2)} seconds, but half of the waits last less than ${c.F.num(c.data.half, 2)}: a few long waits pull the mean up.`,
  ]),
  move('shift', (p, c, start) => p.shift !== start.shift, ['Supponete di avere già aspettato s: spostatelo. La linea rossa conta, fra le attese più lunghe di s, quante durano ancora più di t.', 'Suppose you have already waited s: move it. The red line counts, among the waits longer than s, how many last t more.'], {
    after: (c) => [
      `Con s = ${c.F.num(c.data.waited, 2)} restano ${c.F.int(c.data.kept)} attese, e la linea rossa sta ancora sulla curva blu: avere aspettato non avvicina l'arrivo. Con meno attese è solo più nervosa.`,
      `With s = ${c.F.num(c.data.waited, 2)} there are ${c.F.int(c.data.kept)} waits left, and the red line still lies on the blue curve: having waited does not bring the arrival closer. With fewer waits it is only shakier.`,
    ],
  }),
  pick(
    ['Gli arrivi sono di Poisson e aspettate da un po\': l\'arrivo è più vicino?', 'The arrivals are Poisson and you have waited a while: is the arrival closer?'],
    [
      [['No, è come all\'inizio', 'No, it is as at the start'], true, ['L\'attesa che resta ha la stessa legge di quella iniziale: è l\'assenza di memoria della seconda riga.', 'The wait that remains has the same law as the first one: it is the lack of memory of the second line.']],
      [['Sì, ormai tocca a lui', 'Yes, it is due by now'], false, ['È l\'errore del giocatore: il processo non ricorda quanto avete aspettato, e l\'attesa che resta è come quella iniziale.', 'It is the gambler\'s fallacy: the process does not remember how long you have waited, and the wait that remains is like the first one.']],
      [['No, è più lontano', 'No, it is further away'], false, ['Nemmeno: l\'attesa che resta è proprio come quella iniziale, né più corta né più lunga.', 'Not that either: the wait that remains is exactly like the first one, neither shorter nor longer.']],
    ],
    { hide: 'memory' },
  ),
  so((c) => [
    `In media ${c.F.num(c.data.law, 2)} secondi, metà delle volte meno di ${c.F.num(c.data.half, 2)}, e quello che si è già aspettato non conta: l'attesa che resta è sempre la stessa.`,
    `On average ${c.F.num(c.data.law, 2)} seconds, half of the time less than ${c.F.num(c.data.half, 2)}, and what you have already waited does not count: the wait that remains is always the same.`,
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 I tempi di arrivo: Gamma(k, lambda)
// ---------------------------------------------------------------------------

/** The chance of at least one false alarm in the tests of the arrival times (hw.ORDERS), each at the significance of the page, on a true law. */
const falseAlarm = () => 1 - (1 - hw.SIGNIFICANCE) ** hw.ORDERS.length;

const arrivalsSection = explain(
  ['Quando arriva il k-esimo evento?', 'When does the k-th event arrive?'],
  { pieces: blocks(4) },
  light('b0', (c) => [
    `Il k-esimo arrivo è la somma di k attese esponenziali: arriva in media dopo k/λ, per k = 5 dopo ${c.F.num(5 / P0.lambda, 1)} secondi. La legge della somma si chiama Gamma, o di Erlang.`,
    `The k-th arrival is the sum of k exponential waits: it comes on average after k/λ, for k = 5 after ${c.F.num(5 / P0.lambda, 1)} seconds. The law of the sum is called Gamma, or Erlang's.`,
  ]),
  light('b1', [
    'Tre dimostrazioni: il k-esimo arrivo è entro t se entro t ci sono almeno k arrivi; oppure si aggiunge un\'attesa alla volta; oppure si usano le funzioni generatrici.',
    'Three proofs: the k-th arrival is within t if there are at least k arrivals within t; or you add one wait at a time; or you use generating functions.',
  ]),
  light('b2', [
    'Un fatto sorprendente: la probabilità di una sequenza di arrivi dipende solo dall\'ultimo istante, non da come sono disposti gli altri.',
    'A surprising fact: the probability of a sequence of arrivals depends only on the last instant, not on how the others are placed.',
  ]),
  pick(
    (c) => [`${c.F.int(hw.ORDERS.length)} test al 5% su una legge vera, e uno la rifiuta: è una sorpresa?`, `${c.F.int(hw.ORDERS.length)} tests at 5% on a true law, and one rejects it: is it a surprise?`],
    [
      [(c) => [`No, capita ${c.F.often(falseAlarm())}`, `No, it happens ${c.F.often(falseAlarm())}`], true, (c) => [`Ogni test sbaglia 1 volta su 20; con ${c.F.int(hw.ORDERS.length)} test almeno un rifiuto sbagliato capita con probabilità ${c.F.num(falseAlarm(), 2)}.`, `Each test is wrong 1 time in 20; with ${c.F.int(hw.ORDERS.length)} tests at least one wrong rejection happens with probability ${c.F.num(falseAlarm(), 2)}.`]],
      [['Sì, la legge è sbagliata', 'Yes, the law is wrong'], false, ['La legge qui è vera per costruzione: i rifiuti sbagliati sono il prezzo di fare tanti test.', 'The law here is true by construction: wrong rejections are the price of running many tests.']],
      [['Sì, un test non sbaglia', 'Yes, a test does not err'], false, ['Al 5% un test rifiuta una legge vera 1 volta su 20: è proprio quello che vuol dire 5%.', 'At 5% a test rejects a true law 1 time in 20: that is exactly what 5% means.']],
    ],
    { hide: 'b3' },
  ),
  spot('b3', ['Toccate il paragrafo con il rifiuto che non è colpa della legge.', 'Tap the paragraph with the rejection that is not the fault of the law.'], {
    after: [
      'Questo: il test per k = 5 rifiuta, ma con la correzione di Bonferroni, che divide il 5% fra tutti i test, la famiglia non rifiuta.',
      'This one: the test for k = 5 rejects, but with Bonferroni\'s correction, which splits the 5% among all the tests, the family does not reject.',
    ],
  }),
  so((c) => [
    `In media dopo k/λ, la somma di k attese: per k = 5 dopo ${c.F.num(5 / P0.lambda, 1)} secondi, con la legge Gamma. E fra tanti test qualcuno rifiuta per caso.`,
    `On average after k/λ, the sum of k waits: for k = 5 after ${c.F.num(5 / P0.lambda, 1)} seconds, with the Gamma law. And among many tests some reject by chance.`,
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 I conteggi, l'uniformita' condizionata e i test
// ---------------------------------------------------------------------------

const countsSection = explain(
  ['Come si controlla che gli arrivi siano di Poisson?', 'How do you check that arrivals are Poisson?'],
  { pieces: blocks(5) },
  light('b0', [
    'Per Poisson la varianza dei conteggi è uguale alla media: il loro rapporto, l\'indice di dispersione, vale 1.',
    'For Poisson the variance of the counts equals their mean: their ratio, the index of dispersion, is 1.',
  ]),
  pick(
    ['Conteggi molto più regolari del previsto: sono di Poisson?', 'Counts much more regular than expected: are they Poisson?'],
    [
      [['No, sono sospetti', 'No, they are suspicious'], true, ['Troppo regolari vuol dire un orologio dietro, come uno scanner lento: sospetti quanto le raffiche.', 'Too regular means a clock behind them, like a slow scanner: as suspicious as bursts.']],
      [['Sì, più regolari è meglio', 'Yes, more regular is better'], false, ['Il caso vero ha una varianza precisa, uguale alla media: molto meno è sospetto quanto molto di più.', 'True chance has a precise variance, equal to the mean: much less is as suspicious as much more.']],
      [['Non si può dire', 'There is no telling'], false, ['Si può: il test di dispersione guarda tutte e due le code, troppo poca varianza e troppa.', 'You can: the dispersion test looks at both tails, too little variance and too much.']],
    ],
  ),
  light('b1', [
    'L\'uniformità condizionata: sapendo quanti arrivi ci sono stati, sono sparsi a caso sul tratto, e nessun istante è privilegiato.',
    'Conditional uniformity: knowing how many arrivals there were, they are scattered at random over the stretch, and no instant is privileged.',
  ]),
  light('b2', [
    'Quattro test che guardano da lati diversi: i tempi, i conteggi, il rapporto fra varianza e media, la memoria fra un\'attesa e l\'altra.',
    'Four tests that look from different sides: the times, the counts, the ratio of variance to mean, the memory between one wait and the next.',
  ]),
  spot('b3', ['Toccate il paragrafo che spiega perché stimare il ritmo dagli stessi dati falsa il test.', 'Tap the paragraph that explains why estimating the rate from the same data skews the test.'], {
    after: [
      'Questo: con il ritmo stimato dagli stessi dati la distanza D viene più piccola e la legge di Kolmogorov perdona troppo. Lilliefors ha calcolato la legge giusta, e la pagina la simula.',
      'This one: with the rate estimated from the same data the distance D comes out smaller and Kolmogorov\'s law forgives too much. Lilliefors worked out the right law, and the page simulates it.',
    ],
  }),
  so([
    'Con più test: varianza uguale alla media, arrivi sparsi a caso, attese senza memoria. E se il ritmo viene dagli stessi dati, con la legge di Lilliefors.',
    'With several tests: variance equal to the mean, arrivals scattered at random, waits without memory. And if the rate comes from the same data, with Lilliefors\'s law.',
  ]),
);

/** The arrivals divided by T against the uniform law, for a horizon T (the same stream as the page): the distance D of Kolmogorov-Smirnov and where it is. */
const uniformFacts = (horizon) => {
  const times = Array.from(hw.simulateProcess({ lambda: P0.lambda, T: horizon }));
  const ks = hw.ksStatistic(times.map((t) => t / horizon), (v) => v);
  return { horizon, count: times.length, gap: ks.D, at: ks.at, above: ks.above, sorted: Array.from(ks.sorted) };
};

const uniformFigure = (c) => {
  const { sorted, gap, at, above, count } = c.data;
  const stairs = [[0, 0]];
  sorted.forEach((u, i) => stairs.push([u, i / count], [u, (i + 1) / count]));
  stairs.push([1, 1]);
  const [from, to] = above ? [at, at + gap] : [at - gap, at];
  return {
    x0: 0,
    x1: 1,
    y0: 0,
    y1: 1,
    xTicks: [0, 0.25, 0.5, 0.75, 1],
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    xName: 't/T',
    yName: inLang(c, ['quota di arrivi', 'share of arrivals']),
    lines: [{ a: 0, b: 1, along: 'x', color: 6, dashed: true, part: 'uniform' }],
    segments: [{ list: [at, from, at, to], color: 1, part: 'distance' }],
    curves: [{ points: stairs, color: 0, width: 1.5, part: 'ks', say: (u, v) => inLang(c, [`${c.F.num(v, 3)} degli arrivi entro ${c.F.num(u, 3)} T`, `${c.F.num(v, 3)} of the arrivals by ${c.F.num(u, 3)} T`]) }],
    markers: [{ x: at, y: to, color: 1, radius: 4, part: 'distance', say: () => `D = ${c.F.num(gap, 3)}` }],
  };
};

const countsFormula = explain(
  ['Quattro test: che cosa guarda ognuno?', 'Four tests: what does each one look at?'],
  {
    pieces: { ks: { line: 0 }, distance: { line: 0, text: 'D = sup |F_n(x) - F(x)|' }, chi: { line: 1 }, dispersion: { line: 2 }, ljung: { line: 3 } },
    params: { horizon: P0.T },
    controls: (c) => [slider('horizon', hw.HORIZONS, (v, F) => [`Osservazione: T = ${F.int(v)} secondi`, `Observation: T = ${F.int(v)} seconds`])(c)],
    data: (p) => uniformFacts(p.horizon),
    figure: uniformFigure,
    label: ['La quota di arrivi caduti prima di ogni istante, contro la diagonale di uno spargimento uniforme, con la distanza D più grande', 'The share of arrivals fallen before each instant, against the diagonal of a uniform scatter, with the largest distance D'],
  },
  light(['ks', 'uniform'], [
    'Kolmogorov-Smirnov confronta due curve: la quota di arrivi caduti prima di ogni istante (la scala) e quella di uno spargimento uniforme (la diagonale).',
    'Kolmogorov-Smirnov compares two curves: the share of arrivals fallen before each instant (the staircase) and that of a uniform scatter (the diagonal).',
  ]),
  light('distance', (c) => [
    `D è la distanza verticale più grande fra le due: qui ${c.F.num(c.data.gap, 3)}, con ${c.F.int(c.data.count)} arrivi in ${c.F.int(c.data.horizon)} secondi.`,
    `D is the largest vertical distance between the two: here ${c.F.num(c.data.gap, 3)}, with ${c.F.int(c.data.count)} arrivals in ${c.F.int(c.data.horizon)} seconds.`,
  ]),
  move('horizon', (p, c, start) => p.horizon > start.horizon, ['Allungate l\'osservazione T: con più arrivi la scala si stringe alla diagonale.', 'Lengthen the observation T: with more arrivals the staircase hugs the diagonal.'], {
    after: (c) => [
      `Con T = ${c.F.int(c.data.horizon)} gli arrivi sono ${c.F.int(c.data.count)} e D = ${c.F.num(c.data.gap, 3)}: la distanza si accorcia come 1/√n, e la stessa D pesa di più con più dati.`,
      `With T = ${c.F.int(c.data.horizon)} there are ${c.F.int(c.data.count)} arrivals and D = ${c.F.num(c.data.gap, 3)}: the distance shrinks like 1/√n, and the same D weighs more with more data.`,
    ],
  }),
  pick(
    ['Quale test guarda se un\'attesa dipende dalle precedenti?', 'Which test looks at whether a wait depends on the previous ones?'],
    [
      [['Ljung-Box', 'Ljung-Box'], true, ['Somma le correlazioni fra ogni attesa e quelle prima di lei: senza memoria devono essere tutte vicine a zero.', 'It adds up the correlations between each wait and those before it: without memory they must all be close to zero.']],
      [['Il χ² di Pearson', 'Pearson\'s χ²'], false, ['Il χ² conta quante finestre hanno 0, 1, 2... arrivi e le confronta con Poisson: l\'ordine non lo guarda.', 'The χ² counts how many windows have 0, 1, 2... arrivals and compares them with Poisson: it does not look at the order.']],
      [['La dispersione', 'The dispersion'], false, ['La dispersione confronta varianza e media dei conteggi: vede raffiche e orologi, non la memoria fra attese vicine.', 'The dispersion compares variance and mean of the counts: it sees bursts and clocks, not the memory between nearby waits.']],
    ],
    { hide: 'ljung' },
  ),
  light('dispersion', [
    'La dispersione: per Poisson la varianza dei conteggi è uguale alla media. Molto di più vuol dire raffiche, molto di meno un orologio.',
    'The dispersion: for Poisson the variance of the counts equals their mean. Much more means bursts, much less means a clock.',
  ]),
  so([
    'I tempi contro l\'uniforme (KS), i conteggi contro Poisson (χ²), la varianza contro la media (dispersione), la memoria fra le attese (Ljung-Box).',
    'The times against uniform (KS), the counts against Poisson (χ²), the variance against the mean (dispersion), the memory between the waits (Ljung-Box).',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 Sovrapposizione, diradamento e legge degli eventi rari
// ---------------------------------------------------------------------------

/** One packet every n, as a sampler keeps it: the gaps are sums of n exponential gaps, with coefficient of variation 1/sqrt(n). */
const EVERY = Math.round(1 / hw.SUPER_DEFAULT.p);

const superpositionSection = explain(
  ['Che cosa succede unendo o dividendo flussi di arrivi?', 'What happens when you merge or split streams of arrivals?'],
  { pieces: blocks(3) },
  light('b0', [
    'Unire due flussi di Poisson indipendenti dà un flusso di Poisson, con i ritmi sommati. Tenere ogni arrivo a caso, con probabilità p, dà due flussi di Poisson indipendenti.',
    'Merging two independent Poisson streams gives a Poisson stream, with the rates added. Keeping each arrival at random, with probability p, gives two independent Poisson streams.',
  ]),
  pick(
    (c) => [`E tenendo un pacchetto ogni ${c.F.int(EVERY)}, invece che a caso?`, `And keeping one packet every ${c.F.int(EVERY)}, instead of at random?`],
    [
      [['Non è più Poisson', 'It is no longer Poisson'], true, (c) => [`Le attese diventano somme di ${c.F.int(EVERY)} attese, troppo regolari: il coefficiente di variazione scende a 1/√${c.F.int(EVERY)} = ${c.F.num(1 / Math.sqrt(EVERY), 2)}, invece di 1.`, `The waits become sums of ${c.F.int(EVERY)} waits, too regular: the coefficient of variation drops to 1/√${c.F.int(EVERY)} = ${c.F.num(1 / Math.sqrt(EVERY), 2)}, instead of 1.`]],
      [['È ancora Poisson', 'It is still Poisson'], false, ['Il teorema vuole la scelta a caso e indipendente. Uno ogni n è una regola fissa, e le attese diventano troppo regolari.', 'The theorem wants a random, independent choice. One every n is a fixed rule, and the waits become too regular.']],
      [['Dipende dal ritmo', 'It depends on the rate'], false, ['Il ritmo non c\'entra: conta che la scelta sia a caso. Con una regola fissa non è Poisson a nessun ritmo.', 'The rate has nothing to do with it: what counts is that the choice is random. With a fixed rule it is not Poisson at any rate.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Il teorema è tutto nell\'indipendenza: con la scelta a caso le due parti non si parlano, con una regola fissa i conteggi tenuti e lasciati si muovono insieme.',
    'The whole theorem is in the independence: with a random choice the two parts do not talk to each other, with a fixed rule the kept and left counts move together.',
  ]),
  spot('b2', ['Toccate il paragrafo che spiega perché il traffico di tante sorgenti sembra di Poisson.', 'Tap the paragraph that explains why the traffic of many sources looks Poisson.'], {
    after: [
      'Questo: unendo tanti flussi indipendenti e radi, con qualunque legge delle attese, si ottiene quasi un processo di Poisson (Palm e Khintchine), anche se nessuna sorgente lo è.',
      'This one: merging many independent sparse streams, with any law of their waits, gives almost a Poisson process (Palm and Khintchine), even if no source is one.',
    ],
  }),
  so([
    'Unendo flussi indipendenti i ritmi si sommano, dividendo a caso si ottengono flussi indipendenti; con una regola fissa invece il caso si perde.',
    'Merging independent streams the rates add up, splitting at random gives independent streams; with a fixed rule instead the randomness is lost.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Arrivi veri: il laboratorio della tesi
// ---------------------------------------------------------------------------

const labSection = explain(
  ['Gli arrivi veri in una rete sono di Poisson?', 'Are the real arrivals in a network Poisson?'],
  { pieces: blocks(3) },
  light('b0', [
    'Nel laboratorio della tesi venti computer normali contattano dei server, e nmap li scandisce in due modi. Nessun flusso è di Poisson, e i test dicono perché.',
    'In the laboratory of the thesis twenty ordinary computers contact some servers, and nmap scans them in two ways. No stream is Poisson, and the tests say why.',
  ]),
  light('b1', [
    'I computer normali hanno pause e attese troppo lunghe; nmap veloce va a raffiche; nmap lento batte come un orologio, ogni 15 secondi.',
    'The ordinary computers have pauses and waits that are too long; fast nmap goes in bursts; slow nmap ticks like a clock, every 15 seconds.',
  ]),
  pick(
    ['Uno scanner lento manda una sonda ogni 15 secondi. Che cosa lo tradisce?', 'A slow scanner sends one probe every 15 seconds. What gives it away?'],
    [
      [['Il suo orologio', 'Its clock'], true, ['Le attese sono quasi tutte uguali: un test sulle attese vede la regolarità, anche se il ritmo è bassissimo.', 'The waits are almost all equal: a test on the waits sees the regularity, even if the rate is very low.']],
      [['Il suo ritmo alto', 'Its high rate'], false, ['Il ritmo è bassissimo, una sonda ogni 15 secondi: una soglia sul ritmo non lo vedrebbe mai.', 'The rate is very low, one probe every 15 seconds: a threshold on the rate would never see it.']],
      [['Niente, è invisibile', 'Nothing, it is invisible'], false, ['Nasconde il ritmo, non l\'orologio: le attese tutte uguali sono lontanissime da quelle di Poisson.', 'It hides its rate, not its clock: waits all equal are very far from those of Poisson.']],
    ],
    { hide: 'b2' },
  ),
  spot('b2', ['Toccate il paragrafo che dice che cosa vede un test sulle attese.', 'Tap the paragraph that says what a test on the waits sees.'], {
    after: [
      'Questo: Lilliefors rifiuta ogni flusso, e uno scanner lento nasconde il ritmo ma non l\'orologio. Un test sulle attese vede la regolarità dove una soglia sul ritmo non vede niente.',
      'This one: Lilliefors rejects every stream, and a slow scanner hides its rate but not its clock. A test on the waits sees regularity where a threshold on the rate sees nothing.',
    ],
  }),
  so([
    'No: i computer normali hanno troppe attese lunghe, nmap va a raffiche o a orologio. Ed è proprio la distanza da Poisson che li fa riconoscere.',
    'No: the ordinary computers have too many long waits, nmap goes in bursts or by the clock. And it is exactly the distance from Poisson that makes them recognizable.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 La disuguaglianza di Cauchy-Schwarz: tre dimostrazioni
// ---------------------------------------------------------------------------

const cauchySection = explain(
  ['Perché il prodotto di due liste non supera le loro lunghezze?', 'Why can the product of two lists not exceed their lengths?'],
  { pieces: blocks(4) },
  light('b0', [
    'L\'enunciato: il prodotto scalare di due vettori, preso senza segno, non supera il prodotto delle loro lunghezze. Vale anche per le variabili aleatorie, con la covarianza.',
    'The statement: the dot product of two vectors, taken without sign, does not exceed the product of their lengths. It holds for random variables too, with the covariance.',
  ]),
  light('b1', [
    'Tre dimostrazioni: con una parabola che non scende mai sotto zero, con l\'ombra di un vettore sull\'altro, e con un\'identità che misura quanto manca all\'uguaglianza.',
    'Three proofs: with a parabola that never goes below zero, with the shadow of one vector on the other, and with an identity that measures how far it is from equality.',
  ]),
  pick(
    ['Quando il prodotto è proprio uguale alle due lunghezze?', 'When is the product exactly equal to the two lengths?'],
    [
      [['Quando uno è multiplo dell\'altro', 'When one is a multiple of the other'], true, ['Allora le due frecce stanno su una stessa retta: l\'angolo fra loro è 0 o 180 gradi, e il coseno vale ±1.', 'Then the two arrows lie on the same line: the angle between them is 0 or 180 degrees, and the cosine is ±1.']],
      [['Quando sono perpendicolari', 'When they are perpendicular'], false, ['Allora il prodotto vale 0: è il caso più lontano dall\'uguaglianza.', 'Then the product is 0: it is the case furthest from equality.']],
      [['Sempre', 'Always'], false, ['Quasi mai: il prodotto è più piccolo appena le frecce formano un angolo.', 'Almost never: the product is smaller as soon as the arrows form an angle.']],
    ],
  ),
  spot('b3', ['Toccate il paragrafo con i dati veri.', 'Tap the paragraph with the real data.'], {
    after: [
      'Questo: i byte inviati e ricevuti di NSL-KDD, come due vettori con una coordinata per connessione. Il rapporto fra prodotto e lunghezze è il coseno del loro angolo.',
      'This one: the bytes sent and received in NSL-KDD, as two vectors with one coordinate per connection. The ratio of the product to the lengths is the cosine of their angle.',
    ],
  }),
  so([
    'Perché il prodotto è le due lunghezze per il coseno dell\'angolo, e un coseno non supera 1: l\'uguaglianza vale solo per frecce sulla stessa retta.',
    'Because the product is the two lengths times the cosine of the angle, and a cosine does not exceed 1: equality holds only for arrows on the same line.',
  ]),
);

/** The two arrows of the small chart: y fixed, x as long as X_LENGTH at an angle from y (hw.cauchySchwarz on the two vectors). */
const ANGLES = Object.freeze([0, 15, 30, 45, 60, 90, 120, 150, 180]);
const Y_ARROW = Object.freeze([1.6, 0.4]);
const X_LENGTH = 1.1;

const arrowFacts = (angle) => {
  const turn = Math.atan2(Y_ARROW[1], Y_ARROW[0]) + (angle * Math.PI) / 180;
  const xv = [X_LENGTH * Math.cos(turn), X_LENGTH * Math.sin(turn)];
  const cs = hw.cauchySchwarz(xv, Y_ARROW);
  return { angle, xv, yv: [...Y_ARROW], product: cs.dot, lengths: cs.product, shadow: Array.from(cs.projection), area: Math.sqrt(cs.lagrange) };
};

const arrowFigure = (c) => {
  const { xv, yv, shadow } = c.data;
  const name = (pair) => () => inLang(c, pair);
  return {
    // the same unit on both axes, so that z looks perpendicular: the plot is twice as wide as it is tall
    x0: -1.2,
    x1: 2.8,
    y0: -0.4,
    y1: 1.6,
    aspect: [0.51, 0.52],
    xTicks: [-1, 0, 1, 2],
    yTicks: [0, 1],
    polygons: [{ points: [[0, 0], xv, [xv[0] + yv[0], xv[1] + yv[1]], yv], color: 3, alpha: 0.28, part: 'lagrange' }],
    arrows: [
      { from: [0, 0], to: yv, color: 0, width: 2, part: 'vectors' },
      { from: [0, 0], to: xv, color: 1, width: 2, part: 'vectors' },
      { from: [0, 0], to: shadow, color: 2, width: 2, dashed: true, part: 'projection' },
      { from: shadow, to: xv, color: 2, width: 1.6, part: 'residual' },
    ],
    texts: [
      { x: yv[0], y: yv[1], text: 'y', color: 0, bold: true, dx: 6, dy: -4, part: 'vectors' },
      { x: xv[0], y: xv[1], text: 'x', color: 1, bold: true, dx: 6, dy: -4, part: 'vectors' },
      { x: (shadow[0] + xv[0]) / 2, y: (shadow[1] + xv[1]) / 2, text: 'z', color: 2, bold: true, dx: 6, dy: 0, part: 'residual' },
    ],
    markers: [{ x: shadow[0], y: shadow[1], color: 2, radius: 3.5, part: 'projection', say: name(['t* y, l\'ombra di x su y', 't* y, the shadow of x on y']) }],
  };
};

const cauchyFormula = explain(
  ['Tre modi di vedere perché |x·y| ≤ ‖x‖ ‖y‖', 'Three ways to see why |x·y| ≤ ‖x‖ ‖y‖'],
  {
    pieces: { discriminant: { lines: [0, 1] }, projection: { line: 2 }, residual: { line: 2, text: 'z = x - t* y ⊥ y' }, lagrange: { line: 3 } },
    params: { angle: 45 },
    controls: (c) => [slider('angle', ANGLES, (v, F) => [`Angolo fra x e y: ${F.int(v)}°`, `Angle between x and y: ${F.int(v)}°`])(c)],
    data: (p) => arrowFacts(p.angle),
    figure: arrowFigure,
    label: ['Due frecce x e y, l\'ombra di x su y con quello che resta, perpendicolare, e il parallelogramma delle due frecce', 'Two arrows x and y, the shadow of x on y with what is left, perpendicular, and the parallelogram of the two arrows'],
  },
  tell((c) => [
    `Due frecce, x e y. Il loro prodotto x·y è la lunghezza di x per quella di y per il coseno dell'angolo fra loro: qui ${c.F.num(c.data.product, 2)}, contro ${c.F.num(c.data.lengths, 2)}.`,
    `Two arrows, x and y. Their product x·y is the length of x times that of y times the cosine of the angle between them: here ${c.F.num(c.data.product, 2)}, against ${c.F.num(c.data.lengths, 2)}.`,
  ]),
  light(['projection', 'residual'], [
    'La seconda dimostrazione: l\'ombra di x su y è t* y, tratteggiata, e quello che resta, z, è perpendicolare a y. Per Pitagora l\'ombra non è mai più lunga di x.',
    'The second proof: the shadow of x on y is t* y, dashed, and what is left, z, is perpendicular to y. By Pythagoras the shadow is never longer than x.',
  ]),
  light('lagrange', (c) => [
    `La terza misura quanto manca all'uguaglianza: in due dimensioni è l'area del parallelogramma di x e y, al quadrato. Qui l'area è ${c.F.num(c.data.area, 2)}.`,
    `The third measures how far it is from equality: in two dimensions it is the area of the parallelogram of x and y, squared. Here the area is ${c.F.num(c.data.area, 2)}.`,
  ]),
  move('angle', (p) => p.angle === 0 || p.angle === 180, ['Chiudete l\'angolo fra le due frecce fino a 0° (o apritelo fino a 180°).', 'Close the angle between the two arrows down to 0° (or open it up to 180°).'], {
    after: (c) => [
      `A ${c.F.int(c.data.angle)}° il parallelogramma è piatto, l'area è 0 e |x·y| = ‖x‖ ‖y‖ = ${c.F.num(c.data.lengths, 2)}: l'uguaglianza, perché x è un multiplo di y.`,
      `At ${c.F.int(c.data.angle)}° the parallelogram is flat, the area is 0 and |x·y| = ‖x‖ ‖y‖ = ${c.F.num(c.data.lengths, 2)}: equality, because x is a multiple of y.`,
    ],
  }),
  pick(
    ['E con le frecce perpendicolari, a 90°?', 'And with the arrows perpendicular, at 90°?'],
    [
      [['x·y = 0', 'x·y = 0'], true, ['L\'ombra si riduce a un punto e x = z: il prodotto è 0, il caso più lontano dall\'uguaglianza, e l\'area è la più grande.', 'The shadow shrinks to a point and x = z: the product is 0, the case furthest from equality, and the area is the largest.']],
      [['x·y = ‖x‖ ‖y‖', 'x·y = ‖x‖ ‖y‖'], false, ['Quella è l\'uguaglianza, che vale solo a 0° e 180°. A 90° il prodotto è 0.', 'That is equality, which holds only at 0° and 180°. At 90° the product is 0.']],
      [['x·y è negativo', 'x·y is negative'], false, ['Diventa negativo oltre i 90°, quando l\'ombra cade dalla parte opposta di y. A 90° è proprio 0.', 'It becomes negative beyond 90°, when the shadow falls on the opposite side of y. At 90° it is exactly 0.']],
    ],
  ),
  light('discriminant', [
    'La prima dimostrazione: la parabola ‖x - t y‖² non scende mai sotto zero, quindi ha al più una radice e il suo discriminante non è positivo. È proprio la disuguaglianza.',
    'The first proof: the parabola ‖x - t y‖² never goes below zero, so it has at most one root and its discriminant is not positive. That is exactly the inequality.',
  ]),
  so([
    'Con una parabola mai negativa, con l\'ombra di una freccia sull\'altra, o con l\'area del loro parallelogramma: è 0 solo per frecce sulla stessa retta.',
    'With a parabola that is never negative, with the shadow of one arrow on the other, or with the area of their parallelogram: it is 0 only for arrows on the same line.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 La normalizzazione di r
// ---------------------------------------------------------------------------

/** P(|r| >= 0.5) for n independent normal pairs (hw.rCdf): with 4 points half of the time. */
const LARGE_R = 0.5;
const chanceOf = (size) => 2 * hw.rCdf(-LARGE_R, size);

const normalizationSection = explain(
  ['Perché r sta sempre fra -1 e 1?', 'Why is r always between -1 and 1?'],
  { pieces: blocks(4) },
  light('b0', [
    'Togliendo le medie, r diventa il coseno dell\'angolo fra due liste di numeri: per Cauchy-Schwarz non esce da -1 e 1, e vale ±1 solo con i punti su una retta.',
    'Taking away the means, r becomes the cosine of the angle between two lists of numbers: by Cauchy-Schwarz it does not leave -1 and 1, and it is ±1 only with the points on a line.',
  ]),
  light('b2', [
    'Un altro sguardo: 1 - r² è l\'area dei triangoli formati dai punti, presa al quadrato e sommata. r = ±1 solo quando tutti i triangoli sono piatti.',
    'Another view: 1 - r² is the area of the triangles formed by the points, squared and added up. r = ±1 only when every triangle is flat.',
  ]),
  pick(
    ['Con 4 punti senza nessun legame, quanto spesso |r| arriva a 0,5?', 'With 4 points with no link at all, how often does |r| reach 0.5?'],
    [
      [['Metà delle volte', 'Half of the time'], true, (c) => [`Con 4 punti r è distribuito in modo uniforme fra -1 e 1: P(|r| ≥ 0,5) = ${c.F.num(chanceOf(4), 2)}. Un r grande con pochi punti non prova niente.`, `With 4 points r is spread uniformly between -1 and 1: P(|r| ≥ 0.5) = ${c.F.num(chanceOf(4), 2)}. A large r with few points proves nothing.`]],
      [['Quasi mai', 'Almost never'], false, (c) => [`Quasi mai con 30 punti, ${c.F.often(chanceOf(30))}; con 4 punti metà delle volte.`, `Almost never with 30 points, ${c.F.often(chanceOf(30))}; with 4 points half of the time.`]],
      [['Mai: r sarebbe 0', 'Never: r would be 0'], false, ['Senza legame r vale 0 solo in media: ogni campione dà un valore diverso, e con pochi punti anche grande.', 'Without a link r is 0 only on average: each sample gives a different value, and with few points a large one too.']],
    ],
    { hide: 'b3' },
  ),
  spot('b3', ['Toccate il paragrafo che dice quanto grande viene r per caso.', 'Tap the paragraph that says how large r gets by chance.'], {
    after: [
      'Questo: il limite -1 e 1 non dice quanto grande viene r per caso. Con 4 punti indipendenti r è uniforme, con 30 si stringe intorno a 0.',
      'This one: the bound -1 and 1 does not say how large r gets by chance. With 4 independent points r is uniform, with 30 it gathers around 0.',
    ],
  }),
  so([
    'Perché è un coseno: non esce da -1 e 1, e tocca ±1 solo con i punti su una retta. Ma con pochi punti anche il caso dà valori grandi.',
    'Because it is a cosine: it does not leave -1 and 1, and it touches ±1 only with the points on a line. But with few points chance gives large values too.',
  ]),
);

const LAW_SIZES = Object.freeze([4, 5, 10, 30, 100]);

const rLawFacts = (size) => {
  const density = along((r) => hw.rDensity(r, size), -0.999, 0.999, 200);
  return { size, density, tail: chanceOf(size), peak: Math.max(...density.map(([, v]) => v)), spread: 1 / (size - 1) };
};

const rLawFigure = (c) => {
  const { density, peak } = c.data;
  const top = Math.max(1, Math.ceil(peak * 1.15 * 2) / 2);
  const side = (keep) => {
    const part = density.filter(([r]) => keep(r));
    return [[part[0][0], 0], ...part, [part[part.length - 1][0], 0]];
  };
  return {
    x0: -1,
    x1: 1,
    y0: 0,
    y1: top,
    xTicks: [-1, -0.5, 0, 0.5, 1],
    yTicks: hw.niceTicks(0, top, 4),
    xName: 'r',
    yName: inLang(c, ['densità', 'density']),
    polygons: [
      { points: side((r) => r <= -LARGE_R), color: 1, alpha: 0.3, part: 'chance' },
      { points: side((r) => r >= LARGE_R), color: 1, alpha: 0.3, part: 'chance' },
    ],
    curves: [{ points: density, color: 0, width: 2, part: 'law', say: (r, v) => inLang(c, [`r = ${c.F.num(r, 2)}: densità ${c.F.num(v, 2)}`, `r = ${c.F.num(r, 2)}: density ${c.F.num(v, 2)}`]) }],
  };
};

const normalizationFormula = explain(
  ['Fin dove arriva r, e quanto per caso?', 'How far does r go, and how far by chance?'],
  {
    pieces: { cosine: { line: 0 }, sse: { line: 1 }, triangles: { lines: [2, 3] }, law: { lines: [4, 5] }, variance: { line: 5, text: 'Var(r) = 1/(n - 1)' } },
    params: { size: hw.R_SIZE_DEFAULT },
    controls: (c) => [slider('size', LAW_SIZES, (v, F) => [`Punti: n = ${F.int(v)}`, `Points: n = ${F.int(v)}`])(c)],
    data: (p) => rLawFacts(p.size),
    figure: rLawFigure,
    label: ['Quanto spesso esce ogni valore di r con n coppie di punti indipendenti, con le code dove |r| supera 0,5', 'How often each value of r comes out with n independent pairs of points, with the tails where |r| passes 0.5'],
  },
  light('cosine', [
    'Togliendo le medie, r è il coseno dell\'angolo fra due liste di numeri: un coseno non esce mai da -1 e 1, ed è tutta la dimostrazione.',
    'Taking away the means, r is the cosine of the angle between two lists of numbers: a cosine never leaves -1 and 1, and that is the whole proof.',
  ]),
  light('triangles', [
    '1 - r² è l\'area dei triangoli dei punti, al quadrato e sommata: r = ±1 solo quando tutti i triangoli sono piatti, cioè con i punti su una retta.',
    '1 - r² is the area of the triangles of the points, squared and added up: r = ±1 only when every triangle is flat, that is with the points on a line.',
  ]),
  light('law', (c) => [
    `Anche se x e y non hanno niente a che fare, r non viene 0. La curva dice quanto spesso esce ogni valore, con n = ${c.F.int(c.data.size)} punti.`,
    `Even if x and y have nothing to do with each other, r does not come out 0. The curve says how often each value comes out, with n = ${c.F.int(c.data.size)} points.`,
  ]),
  pick(
    ['Con 4 punti, quanto spesso |r| arriva a 0,5 per puro caso?', 'With 4 points, how often does |r| reach 0.5 by pure chance?'],
    [
      [['Metà delle volte', 'Half of the time'], true, (c) => [`Con 4 punti la curva è piatta: ogni valore fra -1 e 1 è ugualmente probabile, e P(|r| ≥ 0,5) = ${c.F.num(chanceOf(4), 2)}.`, `With 4 points the curve is flat: every value between -1 and 1 is equally likely, and P(|r| ≥ 0.5) = ${c.F.num(chanceOf(4), 2)}.`]],
      [['1 volta su 20', '1 time in 20'], false, (c) => [`Con 4 punti molto di più: la curva è piatta, e P(|r| ≥ 0,5) = ${c.F.num(chanceOf(4), 2)}.`, `With 4 points much more: the curve is flat, and P(|r| ≥ 0.5) = ${c.F.num(chanceOf(4), 2)}.`]],
      [['Quasi mai', 'Almost never'], false, ['Quasi mai solo con tanti punti. Con 4 la curva è piatta, e metà dei valori sta oltre 0,5 o sotto -0,5.', 'Almost never only with many points. With 4 the curve is flat, and half of the values lie beyond 0.5 or below -0.5.']],
    ],
    { hide: 'chance' },
  ),
  move('size', (p) => p.size >= 30, ['Aumentate il numero di punti n, almeno fino a 30.', 'Increase the number of points n, at least up to 30.'], {
    after: (c) => [
      `Con n = ${c.F.int(c.data.size)} la curva si stringe intorno a 0, con varianza 1/(n - 1) = ${c.F.num(c.data.spread, 3)}: |r| ≥ 0,5 capita ${c.F.often(c.data.tail)}.`,
      `With n = ${c.F.int(c.data.size)} the curve gathers around 0, with variance 1/(n - 1) = ${c.F.num(c.data.spread, 3)}: |r| ≥ 0.5 happens ${c.F.often(c.data.tail)}.`,
    ],
  }),
  so([
    'Fino a ±1, perché è un coseno, e ci arriva solo con i punti su una retta. Per caso, con pochi punti, arriva lontano: con 4 punti |r| ≥ 0,5 metà delle volte.',
    'Up to ±1, because it is a cosine, and it gets there only with the points on a line. By chance, with few points, it goes far: with 4 points |r| ≥ 0.5 half of the time.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.10 La disuguaglianza di Hölder e l'attacco peggiore
// ---------------------------------------------------------------------------

const holderSection = explain(
  ['Che cosa aggiunge Hölder, e che c\'entrano gli attacchi?', 'What does Hölder add, and what have attacks to do with it?'],
  { pieces: blocks(4) },
  light('b0', [
    'Hölder allarga Cauchy-Schwarz: le lunghezze si misurano con due esponenti, p e q, legati da 1/p + 1/q = 1. La prova passa per Young, una disuguaglianza fra due soli numeri.',
    'Hölder widens Cauchy-Schwarz: the lengths are measured with two exponents, p and q, tied by 1/p + 1/q = 1. The proof goes through Young, an inequality between just two numbers.',
  ]),
  light('b2', [
    'Le conseguenze: la disuguaglianza del triangolo per ogni p (Minkowski) e le medie di potenza che crescono con p (Lyapunov).',
    'The consequences: the triangle inequality for every p (Minkowski) and the power means that grow with p (Lyapunov).',
  ]),
  pick(
    ['Chi può spostare ogni dato di ε, quanto abbassa un punteggio lineare?', 'Someone who may move each feature by ε: how far can they lower a linear score?'],
    [
      [['ε per la somma dei |pesi|', 'ε times the sum of |weights|'], true, ['È ε ‖w‖_1: con un limite per ogni dato (p = ∞) la norma che conta è quella coniugata, q = 1. Basta spostare ogni dato contro il segno del suo peso.', 'It is ε ‖w‖_1: with a cap on each feature (p = ∞) the norm that counts is the conjugate one, q = 1. You just move each feature against the sign of its weight.']],
      [['ε per il peso più grande', 'ε times the largest weight'], false, ['Quello vale quando il budget è un totale (p = 1): allora conviene spenderlo tutto sul dato più pesante. Con un limite per ogni dato si spostano tutti.', 'That holds when the budget is a total (p = 1): then it pays to spend it all on the heaviest feature. With a cap on each feature they all move.']],
      [['Al più ε', 'At most ε'], false, ['Ogni dato spostato pesa con il suo peso: gli effetti si sommano, e il totale è ε per la somma dei pesi presi senza segno.', 'Each moved feature counts with its weight: the effects add up, and the total is ε times the sum of the weights taken without sign.']],
    ],
    { hide: 'b3' },
  ),
  spot('b3', ['Toccate il paragrafo sull\'attacco al rivelatore.', 'Tap the paragraph about the attack on the detector.'], {
    after: [
      'Questo: più colonne usa il rivelatore, più cresce ‖w‖_1, e più l\'attacco peggiore gli toglie, anche se senza attacco rileva di più.',
      'This one: the more columns the detector uses, the more ‖w‖_1 grows, and the more the worst attack takes away from it, even if without an attack it detects more.',
    ],
  }),
  so([
    'Misure di lunghezza diverse, una per ogni p, sempre in coppia con la coniugata q. E dice di quanto può abbassare un punteggio lineare chi sposta i dati.',
    'Different measures of length, one for each p, always paired with the conjugate q. And it says how far someone who moves the data can lower a linear score.',
  ]),
);

/** Young's inequality by areas, with p and a fixed and b to move (hw.young): b = a^(p - 1) is the case of equality. */
const YOUNG_P = 3;
const YOUNG_A = 1.2;
const YOUNG_CORNER = YOUNG_A ** (YOUNG_P - 1);
const YOUNG_BS = Object.freeze([0.6, 0.9, 1.2, YOUNG_CORNER, 1.8, 2.2]);
const YOUNG_END = 1.6;

const youngFacts = (b) => {
  const y = hw.young(YOUNG_A, b, YOUNG_P);
  return { stretch: b, under: y.left, beside: y.right, product: y.product, total: y.bound, excess: y.gap, q: y.q };
};

const youngFigure = (c) => {
  const { stretch } = c.data;
  const power = YOUNG_P - 1;
  const curve = (t) => t ** power;
  const reach = stretch ** (1 / power);
  return {
    x0: 0,
    x1: YOUNG_END,
    y0: 0,
    y1: 2.6,
    xTicks: [0, 0.4, 0.8, 1.2, 1.6],
    yTicks: [0, 0.5, 1, 1.5, 2, 2.5],
    xName: 't',
    yName: 's = t^(p-1)',
    polygons: [
      { points: [[0, 0], ...along(curve, 0, YOUNG_A, 60), [YOUNG_A, 0]], color: 0, alpha: 0.26, part: 'under' },
      { points: [[0, 0], ...along(curve, 0, reach, 60), [0, stretch]], color: 1, alpha: 0.26, part: 'beside' },
      { points: [[0, 0], [YOUNG_A, 0], [YOUNG_A, stretch], [0, stretch]], fill: false, stroke: 6, width: 2, part: 'young' },
    ],
    curves: [{ points: along(curve, 0, YOUNG_END, 120), color: 6, width: 1.5, say: (t, s) => `s = ${c.F.num(s, 2)}, t = ${c.F.num(t, 2)}` }],
    markers: [{ x: YOUNG_A, y: stretch, color: 6, radius: 4, part: 'young', say: () => `a b = ${c.F.num(c.data.product, 3)}` }],
  };
};

const youngFormula = explain(
  ['Due aree che coprono un rettangolo: da lì viene tutto', 'Two areas that cover a rectangle: everything comes from there'],
  {
    pieces: {
      young: { line: 0 },
      equality: { line: 0, text: ['uguale se e solo se b = a^(p-1)', 'equality iff b = a^(p-1)'] },
      holder: { line: 1 },
      dual: { line: 2 },
      minkowski: { line: 3 },
      lyapunov: { line: 4 },
    },
    params: { stretch: 0.9 },
    controls: (c) => [slider('stretch', YOUNG_BS, (v, F) => [`b = ${F.num(v, 2)}`, `b = ${F.num(v, 2)}`])(c)],
    data: (p) => youngFacts(p.stretch),
    figure: youngFigure,
    label: ['La curva s = t^(p-1) con p = 3, l\'area sotto di lei fino ad a, quella alla sua sinistra fino a b e il rettangolo a per b', 'The curve s = t^(p-1) with p = 3, the area under it up to a, the one to its left up to b and the rectangle a by b'],
  },
  tell((c) => [
    `La curva è s = t^(p-1), con p = ${c.F.int(YOUNG_P)}. L'area blu, sotto la curva fino ad a = ${c.F.num(YOUNG_A, 1)}, vale a^p/p = ${c.F.num(c.data.under, 3)}; la rossa, alla sua sinistra fino a b, vale b^q/q = ${c.F.num(c.data.beside, 3)}.`,
    `The curve is s = t^(p-1), with p = ${c.F.int(YOUNG_P)}. The blue area, under the curve up to a = ${c.F.num(YOUNG_A, 1)}, is a^p/p = ${c.F.num(c.data.under, 3)}; the red one, to its left up to b, is b^q/q = ${c.F.num(c.data.beside, 3)}.`,
  ]),
  light('young', (c) => [
    `Insieme coprono sempre il rettangolo a × b, di area a b: è la disuguaglianza di Young. Qui ${c.F.num(c.data.product, 3)} ≤ ${c.F.num(c.data.total, 3)}.`,
    `Together they always cover the rectangle a × b, of area a b: that is Young's inequality. Here ${c.F.num(c.data.product, 3)} ≤ ${c.F.num(c.data.total, 3)}.`,
  ]),
  move('stretch', (p) => Math.abs(p.stretch - YOUNG_CORNER) < 1e-9, ['Spostate b finché niente esce dal rettangolo.', 'Move b until nothing sticks out of the rectangle.'], {
    after: (c) => [
      `Con b = a^(p-1) = ${c.F.num(YOUNG_CORNER, 2)} la curva passa per l'angolo: le due aree riempiono il rettangolo esatto, ${c.F.num(c.data.product, 3)} = ${c.F.num(c.data.total, 3)}, ed è il caso di uguaglianza.`,
      `With b = a^(p-1) = ${c.F.num(YOUNG_CORNER, 2)} the curve passes through the corner: the two areas fill the rectangle exactly, ${c.F.num(c.data.product, 3)} = ${c.F.num(c.data.total, 3)}, and it is the case of equality.`,
    ],
  }),
  light('holder', [
    'Hölder applica Young a ogni coordinata, divisa per la sua lunghezza, e somma: a destra viene 1/p + 1/q = 1. Con p = q = 2 è Cauchy-Schwarz.',
    'Hölder applies Young to each coordinate, divided by its length, and adds up: on the right it comes to 1/p + 1/q = 1. With p = q = 2 it is Cauchy-Schwarz.',
  ]),
  pick(
    ['Con p = q = 2, che forma ha la curva s = t^(p-1)?', 'With p = q = 2, what shape does the curve s = t^(p-1) have?'],
    [
      [['Una retta, s = t', 'A line, s = t'], true, ['Con p = 2 le due aree sono triangoli, a²/2 e b²/2: Young diventa a b ≤ a²/2 + b²/2, cioè (a - b)² ≥ 0.', 'With p = 2 the two areas are triangles, a²/2 and b²/2: Young becomes a b ≤ a²/2 + b²/2, that is (a - b)² ≥ 0.']],
      [['Una parabola', 'A parabola'], false, ['La parabola s = t² è il caso p = 3 del grafico. Con p = 2 l\'esponente p - 1 vale 1.', 'The parabola s = t² is the case p = 3 of the chart. With p = 2 the exponent p - 1 is 1.']],
      [['Una curva piatta', 'A flat curve'], false, ['Piatta sarebbe con p = 1, esponente 0. Con p = 2 l\'esponente è 1, e la curva è la diagonale.', 'Flat would be with p = 1, exponent 0. With p = 2 the exponent is 1, and the curve is the diagonal.']],
    ],
  ),
  so([
    'Le due aree sotto e accanto alla curva coprono sempre il rettangolo a × b: è Young, e sommandola sulle coordinate viene Hölder, con le sue conseguenze.',
    'The two areas under and beside the curve always cover the rectangle a × b: that is Young, and adding it over the coordinates gives Hölder, with its consequences.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.11 I minimi quadrati con una parabola
// ---------------------------------------------------------------------------

const parabolaSection = explain(
  ['Come si trova la parabola che segue meglio dei punti?', 'How do you find the parabola that best follows some points?'],
  { pieces: blocks(4) },
  light('b0', [
    'Si cerca la parabola che rende più piccola la somma dei quadrati delle distanze verticali. Annullando le derivate vengono tre equazioni, le equazioni normali.',
    'You look for the parabola that makes the sum of the squared vertical distances smallest. Setting the derivatives to zero gives three equations, the normal equations.',
  ]),
  light('b2', [
    'Con i polinomi ortogonali ogni coefficiente si trova da solo: la pendenza della retta prima, poi quello che la parabola aggiunge.',
    'With orthogonal polynomials each coefficient is found on its own: the slope of the line first, then what the parabola adds.',
  ]),
  pick(
    ['La parabola di y su x e quella di x su y hanno lo stesso R²?', 'Do the parabola of y on x and that of x on y have the same R²?'],
    [
      [['No', 'No'], true, ['Le due rette condividono r², ma le due parabole no: ognuna misura una famiglia di curve diversa.', 'The two lines share r², but the two parabolas do not: each one measures a different family of curves.']],
      [['Sì, come le rette', 'Yes, like the lines'], false, ['Per le rette sì, r² è uno solo. Per le parabole no: piegare y verso x non è come piegare x verso y.', 'For the lines yes, r² is just one. For the parabolas no: bending y towards x is not like bending x towards y.']],
      [['Solo con dati simmetrici', 'Only with symmetric data'], false, ['Non è una questione di simmetria: le due parabole sono curve diverse, e in generale spiegano quote diverse.', 'It is not a matter of symmetry: the two parabolas are different curves, and in general they explain different shares.']],
    ],
    { hide: 'b3' },
  ),
  spot('b3', ['Toccate il paragrafo con le due parabole.', 'Tap the paragraph with the two parabolas.'], {
    after: [
      'Questo: su NSL-KDD le due parabole spiegano quote molto diverse, mentre le due rette avrebbero lo stesso r².',
      'This one: on NSL-KDD the two parabolas explain very different shares, while the two lines would have the same r².',
    ],
  }),
  so([
    'Rendendo più piccola la somma dei quadrati delle distanze verticali: tre equazioni in tre incognite, con una soluzione sola se x ha almeno tre valori diversi.',
    'Making the sum of the squared vertical distances smallest: three equations in three unknowns, with a single solution if x has at least three distinct values.',
  ]),
);

/** A small sample of the page, with a curvature of the guide: 30 points, a little noise (hw.quadraticSample). */
const PARABOLA_N = 30;
const PARABOLA_NOISE = 0.3;
const CURVATURE_STEPS = Object.freeze([-2, -1, -0.5, 0, 0.5, 1, 2]);

const parabolaFacts = (curvature) => {
  const { xs, ys } = hw.quadraticSample(PARABOLA_N, curvature, PARABOLA_NOISE);
  const line = hw.polyFit(xs, ys, 1);
  const parabola = hw.polyFit(xs, ys, 2);
  return { curvature, cloud: { xs: Array.from(xs), ys: Array.from(ys) }, lineCoef: Array.from(line.coef), parabolaCoef: Array.from(parabola.coef), lineR2: line.r2, parabolaR2: parabola.r2 };
};

const parabolaFigure = (c) => {
  const { cloud, lineCoef, parabolaCoef } = c.data;
  const [a, b, k] = parabolaCoef;
  return {
    x0: -1,
    x1: 1,
    y0: -2.5,
    y1: 4.5,
    xTicks: [-1, -0.5, 0, 0.5, 1],
    yTicks: [-2, 0, 2, 4],
    xName: 'x',
    yName: 'y',
    points: [{ xs: cloud.xs, ys: cloud.ys, color: 6, size: 3.5, part: 'points', say: (x, y) => `(${c.F.num(x, 2)}, ${c.F.num(y, 2)})` }],
    curves: [
      { points: along((x) => lineCoef[0] + lineCoef[1] * x, -1, 1, 2), color: 0, width: 1.8, dashed: true, part: 'line', say: (x, y) => inLang(c, [`retta: ${c.F.num(y, 2)}`, `line: ${c.F.num(y, 2)}`]) },
      { points: along((x) => a + b * x + k * x * x, -1, 1, 80), color: 1, width: 2, part: 'parabola', say: (x, y) => inLang(c, [`parabola: ${c.F.num(y, 2)}`, `parabola: ${c.F.num(y, 2)}`]) },
    ],
  };
};

const parabolaFormula = explain(
  ['Come escono a, b e c della parabola migliore?', 'How do a, b and c of the best parabola come out?'],
  {
    pieces: { normal: { line: 0 }, square: { line: 1 }, orthogonal: { line: 2 } },
    params: { curvature: hw.SIM_DEFAULT.c },
    controls: (c) => [slider('curvature', CURVATURE_STEPS, (v, F) => [`Curvatura vera: c = ${F.num(v, 1)}`, `True curvature: c = ${F.num(v, 1)}`])(c)],
    data: (p) => parabolaFacts(p.curvature),
    figure: parabolaFigure,
    label: ['Trenta punti attorno a una parabola, con la retta e la parabola dei minimi quadrati', 'Thirty points around a parabola, with the least squares line and parabola'],
  },
  tell([
    'I punti vengono da una parabola più un po\' di rumore. La retta (blu) e la parabola (rossa) sono quelle con la somma più piccola dei quadrati delle distanze verticali.',
    'The points come from a parabola plus a little noise. The line (blue) and the parabola (red) are those with the smallest sum of squared vertical distances.',
  ]),
  light(['normal', 'parabola'], (c) => [
    `Le equazioni normali: tre equazioni in tre incognite, a, b e c, scritte con le somme delle potenze di x. La soluzione è la curva rossa, qui con c = ${c.F.num(c.data.parabolaCoef[2], 2)}.`,
    `The normal equations: three equations in three unknowns, a, b and c, written with sums of powers of x. The solution is the red curve, here with c = ${c.F.num(c.data.parabolaCoef[2], 2)}.`,
  ]),
  light('square', [
    'Completando il quadrato si vede che l\'errore è una scodella con un fondo solo: ogni altra parabola sbaglia di più, se x ha almeno tre valori diversi.',
    'Completing the square shows that the error is a bowl with a single bottom: every other parabola does worse, if x has at least three distinct values.',
  ]),
  move('curvature', (p) => p.curvature === 0, ['Portate la curvatura vera c a 0.', 'Bring the true curvature c to 0.'], {
    after: (c) => [
      `Con c = 0 la parabola quasi coincide con la retta: la c stimata è ${c.F.num(c.data.parabolaCoef[2], 2)}, non proprio 0 per il rumore, e R² sale solo da ${c.F.num(c.data.lineR2, 3)} a ${c.F.num(c.data.parabolaR2, 3)}.`,
      `With c = 0 the parabola almost coincides with the line: the estimated c is ${c.F.num(c.data.parabolaCoef[2], 2)}, not quite 0 because of the noise, and R² only goes from ${c.F.num(c.data.lineR2, 3)} to ${c.F.num(c.data.parabolaR2, 3)}.`,
    ],
  }),
  light(['orthogonal', 'line'], [
    'Con i polinomi ortogonali ogni coefficiente si trova da solo: prima la pendenza della retta, poi quello che la parabola aggiunge.',
    'With orthogonal polynomials each coefficient is found on its own: first the slope of the line, then what the parabola adds.',
  ]),
  pick(
    ['Se x avesse solo due valori diversi, quante parabole migliori?', 'If x had only two distinct values, how many best parabolas?'],
    [
      [['Infinite', 'Infinitely many'], true, ['Per due colonne di punti passano infinite parabole con lo stesso errore: servono almeno tre valori diversi di x.', 'Through two columns of points pass infinitely many parabolas with the same error: at least three distinct values of x are needed.']],
      [['Una', 'One'], false, ['Con due valori di x le equazioni normali non hanno una soluzione sola: la scodella ha un fondo piatto.', 'With two values of x the normal equations do not have a single solution: the bowl has a flat bottom.']],
      [['Nessuna', 'None'], false, ['Le parabole migliori ci sono, anzi troppe: tutte quelle che passano per le due medie.', 'There are best parabolas, too many in fact: all those passing through the two averages.']],
    ],
  ),
  so([
    'Dalle equazioni normali, che annullano le derivate dell\'errore: hanno una soluzione sola, il fondo della scodella, se x ha almeno tre valori diversi.',
    'From the normal equations, which set the derivatives of the error to zero: they have a single solution, the bottom of the bowl, if x has at least three distinct values.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.12 R^2 per la parabola: che cosa cambia
// ---------------------------------------------------------------------------

/** Y = X^2 on -3, ..., 3: r = 0 and R^2 = 1 (hw.pearson, hw.polyFit). */
const squareNumbers = once(() => {
  const xs = [-3, -2, -1, 0, 1, 2, 3];
  const ys = xs.map((x) => x * x);
  return { r: hw.pearson(xs, ys), fit: hw.polyFit(xs, ys, 2).r2 };
});

const determinationSection = explain(
  ['Che cosa vuol dire R² per una parabola?', 'What does R² mean for a parabola?'],
  { pieces: blocks(2), data: squareNumbers },
  light('b0', [
    'R² dice quanta parte della variabilità di y la parabola spiega. È anche una correlazione al quadrato: fra y e i valori della parabola.',
    'R² says how much of the variability of y the parabola explains. It is also a squared correlation: between y and the values of the parabola.',
  ]),
  light('b1', [
    'Ma non è il quadrato della correlazione fra x e y, non è mai più piccolo di r², non è simmetrico in x e y, e misura una famiglia di curve, non la forza di un legame.',
    'But it is not the square of the correlation between x and y, it is never smaller than r², it is not symmetric in x and y, and it measures a family of curves, not the strength of a link.',
  ]),
  pick(
    ['Y = X² sui valori da -3 a 3: r vale 0. E R² della parabola?', 'Y = X² on the values from -3 to 3: r is 0. And R² of the parabola?'],
    [
      [(c) => [c.F.num(c.data.fit, 0), c.F.num(c.data.fit, 0)], true, (c) => [`La parabola passa per tutti i punti: R² = ${c.F.num(c.data.fit, 0)}, mentre r = ${c.F.num(Math.abs(c.data.r), 0)}. Un legame perfetto può avere correlazione nulla.`, `The parabola passes through all the points: R² = ${c.F.num(c.data.fit, 0)}, while r = ${c.F.num(Math.abs(c.data.r), 0)}. A perfect link can have zero correlation.`]],
      [['0, come r', '0, like r'], false, ['r guarda solo le rette, e nessuna retta segue una U simmetrica. La parabola invece la segue tutta.', 'r looks only at lines, and no line follows a symmetric U. The parabola instead follows all of it.']],
      [['Circa 0,5', 'About 0.5'], false, ['Molto di più: i punti stanno esattamente su una parabola, e la parabola li spiega tutti.', 'Much more: the points lie exactly on a parabola, and the parabola explains all of them.']],
    ],
  ),
  so([
    'Quanta variabilità di y spiega la parabola: è almeno r², cresce con ogni coefficiente in più, e dice quanto bene sta una famiglia di curve, non quanto è forte il legame.',
    'How much of the variability of y the parabola explains: it is at least r², it grows with every extra coefficient, and it says how well a family of curves fits, not how strong the link is.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.13 Quando R^2 e' uguale a r^2
// ---------------------------------------------------------------------------

/** Two datasets of the page (hw.quadraticModel): Anscombe II, on a parabola, and Galton, almost on a line. */
const equalityNumbers = once(() => {
  const a = hw.anscombeSet(1);
  const g = hw.galtonData();
  const ma = hw.quadraticModel(a.xs, a.ys);
  const mg = hw.quadraticModel(g.xs, g.ys);
  return { anscombeLine: ma.r2, anscombeCurve: ma.R2, galtonLine: mg.r2, galtonCurve: mg.R2 };
});

const equalitySection = explain(
  ['Quando la parabola non aggiunge niente alla retta?', 'When does the parabola add nothing to the line?'],
  { pieces: blocks(4), data: equalityNumbers },
  light('b0', [
    'L\'idea: la parabola aggiunge alla retta solo quello che x² dice di nuovo, cioè la parte di x² che una retta in x non spiega (w).',
    'The idea: the parabola adds to the line only what x² says that is new, that is the part of x² that a line in x does not explain (w).',
  ]),
  light('b1', [
    'Il guadagno R² - r² è (1 - r²) per ρ², con ρ la correlazione fra i residui della retta e w: la parabola guadagna solo se i residui sanno ancora qualcosa di x².',
    'The gain R² - r² is (1 - r²) times ρ², with ρ the correlation between the residuals of the line and w: the parabola gains only if the residuals still know something about x².',
  ]),
  pick(
    ['Con dati veri, R² = r² esatto capita per caso?', 'With real data, does an exact R² = r² happen by chance?'],
    [
      [['Quasi mai', 'Almost never'], true, ['Anche senza curvatura vera il guadagno ha media circa (1 - r²)/(n - 2): piccolo, ma non zero. L\'uguaglianza esatta viene da una costruzione, non dal caso.', 'Even without a true curvature the gain has mean about (1 - r²)/(n - 2): small, but not zero. Exact equality comes from a construction, not from chance.']],
      [['Spesso', 'Often'], false, ['Serve che i residui della retta siano esattamente incorrelati con x²: con dati veri non capita, se non per costruzione.', 'The residuals of the line must be exactly uncorrelated with x²: with real data it does not happen, except by construction.']],
      [['Sempre, se x è simmetrico', 'Always, if x is symmetric'], false, ['Con x simmetrico una U non cambia la pendenza della retta, ma la parabola la vede benissimo: R² sale.', 'With symmetric x a U does not change the slope of the line, but the parabola sees it very well: R² goes up.']],
    ],
    { hide: 'b2' },
  ),
  spot('b3', ['Toccate il paragrafo con i dati della pagina.', 'Tap the paragraph with the data of the page.'], {
    after: (c) => [
      `Questo: su Anscombe II r² = ${c.F.num(c.data.anscombeLine, 3)} ma R² = ${c.F.num(c.data.anscombeCurve, 7)}, perché i punti stanno su una parabola; su Galton la parabola aggiunge pochissimo, da ${c.F.num(c.data.galtonLine, 4)} a ${c.F.num(c.data.galtonCurve, 4)}.`,
      `This one: on Anscombe II r² = ${c.F.num(c.data.anscombeLine, 3)} but R² = ${c.F.num(c.data.anscombeCurve, 7)}, because the points lie on a parabola; on Galton the parabola adds very little, from ${c.F.num(c.data.galtonLine, 4)} to ${c.F.num(c.data.galtonCurve, 4)}.`,
    ],
  }),
  so([
    'Quando i residui della retta non hanno niente a che fare con x²: allora il coefficiente di x² è 0, e la parabola spiega quanto la retta. Con dati veri quasi mai.',
    'When the residuals of the line have nothing to do with x²: then the coefficient of x² is 0, and the parabola explains as much as the line. With real data almost never.',
  ]),
);

/** The residuals of a sample of the page against w, the part of x^2 that a line in x leaves (hw.polyFit, hw.quadraticModel). */
const EQUALITY_N = 50;

const residualFacts = (curvature) => {
  const { xs, ys } = hw.quadraticSample(EQUALITY_N, curvature, PARABOLA_NOISE);
  const squares = Array.from(xs, (x) => x * x);
  const m = hw.quadraticModel(xs, ys);
  return { curvature, across: Array.from(hw.polyFit(xs, squares, 1).residuals), up: Array.from(hw.polyFit(xs, ys, 1).residuals), tilt: m.coef.c, partial: m.partial, gain: m.gap, r2: m.r2, R2: m.R2 };
};

const residualFigure = (c) => {
  const { across, up, tilt } = c.data;
  return {
    x0: -0.5,
    x1: 0.8,
    y0: -2.5,
    y1: 2.5,
    xTicks: [-0.4, 0, 0.4, 0.8],
    yTicks: [-2, -1, 0, 1, 2],
    xName: inLang(c, ['w: x² oltre la retta', 'w: x² beyond the line']),
    yName: inLang(c, ['e: residuo della retta', 'e: residual of the line']),
    points: [{ xs: across, ys: up, color: 0, size: 3.5, part: 'residuals', say: (w, e) => `w = ${c.F.num(w, 2)}, e = ${c.F.num(e, 2)}` }],
    lines: [{ a: 0, b: tilt, along: 'x', color: 1, width: 2, part: 'slope' }],
  };
};

const residualFormula = explain(
  ['Quanto guadagna la parabola sulla retta, e quando niente?', 'What does the parabola gain over the line, and when nothing?'],
  {
    pieces: { excess: { line: 0 }, partial: { line: 0, text: 'ρ = corr(e, w)' }, slope: { line: 1 }, equal: { line: 2 } },
    params: { curvature: hw.SIM_DEFAULT.c },
    controls: (c) => [slider('curvature', CURVATURE_STEPS, (v, F) => [`Curvatura vera: c = ${F.num(v, 1)}`, `True curvature: c = ${F.num(v, 1)}`])(c)],
    data: (p) => residualFacts(p.curvature),
    figure: residualFigure,
    label: ['I residui della retta contro la parte di x² che la retta non spiega, con la retta della loro pendenza', 'The residuals of the line against the part of x² that the line does not explain, with the line of their slope'],
  },
  tell([
    'Ogni punto è un\'osservazione: in orizzontale quanto x² si discosta da quello che prevede una retta in x (w), in verticale quanto y si discosta dalla sua retta (e).',
    'Each point is an observation: across, how far x² is from what a line in x predicts (w), up, how far y is from its line (e).',
  ]),
  light('slope', (c) => [
    `La pendenza di questa retta è ĉ, il coefficiente di x² della parabola: la parabola aggiunge quello che i residui dicono ancora su x². Qui ĉ = ${c.F.num(c.data.tilt, 2)}.`,
    `The slope of this line is ĉ, the coefficient of x² of the parabola: the parabola adds what the residuals still say about x². Here ĉ = ${c.F.num(c.data.tilt, 2)}.`,
  ]),
  light(['excess', 'residuals'], (c) => [
    `Il guadagno R² - r² è (1 - r²) per ρ², la correlazione di questa nuvola al quadrato: qui ρ = ${c.F.num(c.data.partial, 2)}, e R² sale da ${c.F.num(c.data.r2, 3)} a ${c.F.num(c.data.R2, 3)}.`,
    `The gain R² - r² is (1 - r²) times ρ², the squared correlation of this cloud: here ρ = ${c.F.num(c.data.partial, 2)}, and R² goes from ${c.F.num(c.data.r2, 3)} to ${c.F.num(c.data.R2, 3)}.`,
  ]),
  move('curvature', (p) => p.curvature === 0, ['Portate la curvatura vera c a 0.', 'Bring the true curvature c to 0.'], {
    after: (c) => [
      `Con c = 0 la nuvola non ha quasi pendenza: ρ = ${c.F.num(c.data.partial, 2)}, e la parabola guadagna solo ${c.F.num(c.data.gain, 4)} di R². Non proprio 0: il rumore lascia sempre qualcosa.`,
      `With c = 0 the cloud has almost no slope: ρ = ${c.F.num(c.data.partial, 2)}, and the parabola gains only ${c.F.num(c.data.gain, 4)} of R². Not quite 0: the noise always leaves something.`,
    ],
  }),
  pick(
    ['Quando la parabola spiega esattamente quanto la retta?', 'When does the parabola explain exactly as much as the line?'],
    [
      [['Quando la nuvola è piatta', 'When the cloud is flat'], true, ['Pendenza 0 vuol dire ĉ = 0 e ρ = 0: i residui della retta non dicono niente su x², e R² = r².', 'Slope 0 means ĉ = 0 and ρ = 0: the residuals of the line say nothing about x², and R² = r².']],
      [['Quando c vera è piccola', 'When the true c is small'], false, ['Piccola non basta: serve ĉ = 0 esatto, cioè residui esattamente incorrelati con x². Il rumore da solo dà già un po\' di pendenza.', 'Small is not enough: it takes ĉ = 0 exactly, that is residuals exactly uncorrelated with x². Noise alone already gives some slope.']],
      [['Mai', 'Never'], false, ['Succede: con punti su una retta, con x che ha due soli valori, o con residui costruiti incorrelati con x².', 'It happens: with points on a line, with x taking only two values, or with residuals built uncorrelated with x².']],
    ],
    { hide: 'equal' },
  ),
  so([
    'Guadagna (1 - r²) ρ², con ρ la pendenza nascosta nei residui della retta; niente quando i residui non dicono nulla su x², cioè quando ĉ = 0.',
    'It gains (1 - r²) ρ², with ρ the slope hidden in the residuals of the line; nothing when the residuals say nothing about x², that is when ĉ = 0.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.14 Il test F, R^2 corretto e i gradi piu' alti
// ---------------------------------------------------------------------------

/** Galton's heights (hw.quadraticModel): a significant parabola that explains almost nothing more. */
const galtonNumbers = once(() => {
  const g = hw.galtonData();
  const m = hw.quadraticModel(g.xs, g.ys);
  return { gain: m.gap, chance: m.pF };
});

const inferenceSection = explain(
  ['La parabola è davvero meglio, o ha solo un numero in più?', 'Is the parabola really better, or just one number more?'],
  { pieces: blocks(4), data: galtonNumbers },
  light('b0', [
    'La domanda: R² della parabola non è mai più piccolo di quello della retta. Ma cresce perché la curva c\'è davvero, o solo perché c\'è un coefficiente in più?',
    'The question: R² of the parabola is never smaller than that of the line. But does it grow because the curve is really there, or only because there is one more coefficient?',
  ]),
  light('b1', [
    'Tre strumenti: il test F, che è il t di ĉ al quadrato; R² corretto, che fa pagare ogni coefficiente; AIC e BIC, che bilanciano errore e complessità.',
    'Three tools: the F test, which is the t of ĉ squared; adjusted R², which charges for every coefficient; AIC and BIC, which balance error and complexity.',
  ]),
  pick(
    (c) => [`Galton: la parabola spiega ${c.F.hundred(c.data.gain)}% in più, con p = ${c.F.num(c.data.chance, 3)}. Conta?`, `Galton: the parabola explains ${c.F.hundred(c.data.gain)}% more, with p = ${c.F.num(c.data.chance, 3)}. Does it matter?`],
    [
      [['Poco: significativo, non importante', 'Little: significant, not important'], true, ['Un p piccolo dice che probabilmente non è il caso, non che l\'effetto sia grande: è significatività statistica, non pratica.', 'A small p says it is probably not chance, not that the effect is large: it is statistical significance, not practical significance.']],
      [['Molto: p è piccolo', 'A lot: p is small'], false, ['p misura quanto è improbabile per caso, non quanto è grande l\'effetto: qui la parabola spiega pochissimo in più.', 'p measures how unlikely it is by chance, not how large the effect is: here the parabola explains very little more.']],
      [['No, il test sbaglia', 'No, the test is wrong'], false, ['Il test fa il suo lavoro: dice che una curvatura c\'è. È piccola, e per questo conta poco.', 'The test does its job: it says there is a curvature. It is small, and that is why it matters little.']],
    ],
    { hide: 'b2' },
  ),
  spot('b3', ['Toccate il paragrafo sui gradi più alti.', 'Tap the paragraph about the higher degrees.'], {
    after: [
      'Questo: R² non scende mai, e con n punti il grado n - 1 li attraversa tutti. Con decine di migliaia di punti ogni curvatura è significativa: significativo non vuol dire un buon modello.',
      'This one: R² never goes down, and with n points degree n - 1 passes through all of them. With tens of thousands of points every curvature is significant: significant does not mean a good model.',
    ],
  }),
  so([
    'Lo dice il test F, o R² corretto che fa pagare il coefficiente in più. E anche quando è significativa, conta solo se spiega abbastanza da servire.',
    'The F test says it, or adjusted R², which charges for the extra coefficient. And even when it is significant, it matters only if it explains enough to be useful.',
  ]),
);

/** R^2 and adjusted R^2 of the polynomials of degree 1 to 8 on a sample of the page of n points (hw.degreeTable). */
const DEGREE_SIZES = Object.freeze([20, 50, 100, 200]);
const DEGREE_TOP = 8;

const degreeFacts = (size) => {
  const { xs, ys } = hw.quadraticSample(size, hw.SIM_DEFAULT.c, hw.SIM_DEFAULT.sigma);
  const rows = hw.degreeTable(xs, ys, DEGREE_TOP).map((r) => ({ degree: r.degree, fit: r.r2, fair: r.adjR2 }));
  const best = rows.reduce((m, r) => (r.fair > m.fair ? r : m), rows[0]);
  return { size, rows, best: best.degree, bestFair: best.fair };
};

const degreeFigure = (c) => {
  const { rows, best, bestFair } = c.data;
  const low = Math.min(0, ...rows.map((r) => r.fair));
  const floor = Math.floor(low * 10) / 10;
  const dots = (key, color, part, name) => ({ xs: rows.map((r) => r.degree), ys: rows.map((r) => r[key]), color, size: 4, part, say: (d, v) => inLang(c, [`grado ${c.F.int(d)}: ${name[0]} ${c.F.num(v, 3)}`, `degree ${c.F.int(d)}: ${name[1]} ${c.F.num(v, 3)}`]) });
  return {
    x0: 0.6,
    x1: DEGREE_TOP + 0.4,
    y0: floor,
    y1: 1,
    xTicks: rows.map((r) => r.degree),
    yTicks: hw.niceTicks(floor, 1, 5),
    xName: inLang(c, ['grado', 'degree']),
    yName: 'R²',
    curves: [
      { points: rows.map((r) => [r.degree, r.fit]), color: 6, width: 1.8, part: 'raw' },
      { points: rows.map((r) => [r.degree, r.fair]), color: 1, width: 2, part: 'adjusted' },
    ],
    points: [dots('fit', 6, 'raw', ['R²', 'R²']), dots('fair', 1, 'adjusted', ['R² corretto', 'adjusted R²'])],
    markers: [{ x: best, y: bestFair, color: 1, radius: 6, part: 'adjusted', say: () => inLang(c, [`il massimo di R² corretto, al grado ${c.F.int(best)}`, `the top of adjusted R², at degree ${c.F.int(best)}`]) }],
  };
};

const degreeFormula = explain(
  ['Come si capisce se un grado in più serve davvero?', 'How do you tell if one more degree really helps?'],
  {
    pieces: { f: { line: 0 }, adjusted: { line: 1 }, information: { line: 2 } },
    params: { size: 50 },
    controls: (c) => [slider('size', DEGREE_SIZES, (v, F) => [`Punti: n = ${F.int(v)}`, `Points: n = ${F.int(v)}`])(c)],
    data: (p) => degreeFacts(p.size),
    figure: degreeFigure,
    label: ['R² e R² corretto dei polinomi dal grado 1 al grado 8 su un campione della pagina', 'R² and adjusted R² of the polynomials from degree 1 to degree 8 on a sample of the page'],
  },
  tell((c) => [
    `Per ogni grado, dalla retta (1) al grado ${c.F.int(DEGREE_TOP)}, quanto della variabilità di y spiega la curva: R² in grigio e R² corretto in rosso, su ${c.F.int(c.data.size)} punti.`,
    `For each degree, from the line (1) to degree ${c.F.int(DEGREE_TOP)}, how much of the variability of y the curve explains: R² in grey and adjusted R² in red, on ${c.F.int(c.data.size)} points.`,
  ]),
  pick(
    ['Quale dei due non scende mai quando il grado cresce?', 'Which of the two never goes down as the degree grows?'],
    [
      [['R²', 'R²'], true, ['Una curva con un coefficiente in più può sempre fare almeno come prima: R² non scende mai, anche quando il coefficiente insegue solo il rumore.', 'A curve with one more coefficient can always do at least as well as before: R² never goes down, even when the coefficient only chases the noise.']],
      [['R² corretto', 'Adjusted R²'], false, ['R² corretto fa pagare ogni coefficiente, e scende quando il nuovo spiega meno di quanto farebbe il caso.', 'Adjusted R² charges for every coefficient, and goes down when the new one explains less than chance would.']],
      [['Tutti e due', 'Both'], false, ['Solo R². R² corretto scende quando un coefficiente non vale quello che costa.', 'Only R². Adjusted R² goes down when a coefficient is not worth what it costs.']],
    ],
    { hide: ['raw', 'adjusted'] },
  ),
  light('adjusted', (c) => [
    `R² corretto fa pagare ogni coefficiente: sale solo se il nuovo spiega più di quanto farebbe il caso. Qui il massimo è al grado ${c.F.int(c.data.best)}.`,
    `Adjusted R² charges for every coefficient: it goes up only if the new one explains more than chance would. Here the top is at degree ${c.F.int(c.data.best)}.`,
  ]),
  move('size', (p) => p.size >= 200, ['Aumentate i punti n fino a 200.', 'Increase the points n up to 200.'], {
    after: (c) => [
      `Con n = ${c.F.int(c.data.size)} le due curve quasi coincidono, e dopo il grado 2 sono quasi piatte: i gradi in più non spiegano quasi niente, anche se con tanti dati un test li troverebbe significativi.`,
      `With n = ${c.F.int(c.data.size)} the two curves almost coincide, and after degree 2 they are almost flat: the extra degrees explain almost nothing, even if with much data a test would find them significant.`,
    ],
  }),
  light('f', [
    'Il test F chiede se la parabola è meglio della retta più di quanto farebbe il caso: confronta l\'errore che resta con la retta e quello che resta con la parabola.',
    'The F test asks whether the parabola beats the line by more than chance would: it compares the error left by the line with the error left by the parabola.',
  ]),
  so([
    'Con il test F, o con R² corretto e BIC, che fanno pagare ogni coefficiente: R² da solo cresce sempre, e non può dirlo.',
    'With the F test, or with adjusted R² and BIC, which charge for every coefficient: R² alone always grows, and cannot tell.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.15 Calcolarlo: il condizionamento e l'aritmetica esatta
// ---------------------------------------------------------------------------

/** Anscombe II with an offset added to x (hw.numericRow): what the normal equations give, against the exact R^2. */
const NUMERIC_AT = hw.NUMERIC_OFFSETS.indexOf(1e6);
const numericNumbers = once(() => {
  const row = hw.numericRow(NUMERIC_AT);
  const start = hw.numericRow(0);
  return { offset: row.offset, normal: row.normal, exact: row.exact, line: equalityNumbers().anscombeLine, startNormal: start.normal };
});

const numericsSection = explain(
  ['Perché un computer può sbagliare la parabola?', 'Why can a computer get the parabola wrong?'],
  { pieces: blocks(3), data: numericNumbers },
  light('b0', [
    'Il computer tiene circa 16 cifre. Se le colonne 1, x e x² sono quasi parallele, come quando x è lontano da 0, le equazioni normali perdono cifre per strada.',
    'The computer keeps about 16 digits. If the columns 1, x and x² are almost parallel, as when x is far from 0, the normal equations lose digits along the way.',
  ]),
  pick(
    (c) => [`Si aggiunge ${c.F.int(c.data.offset)} a ogni x di Anscombe II. Che R² danno le equazioni normali?`, `Add ${c.F.int(c.data.offset)} to every x of Anscombe II. What R² do the normal equations give?`],
    [
      [['Quello della retta', 'That of the line'], true, (c) => [`Danno ${c.F.num(c.data.normal, 3)}, l'r² della retta, invece di ${c.F.num(c.data.exact, 7)}: le cifre della curvatura sono andate perse, e la parabola è diventata una retta.`, `They give ${c.F.num(c.data.normal, 3)}, the r² of the line, instead of ${c.F.num(c.data.exact, 7)}: the digits of the curvature are lost, and the parabola has become a line.`]],
      [['Quello giusto', 'The right one'], false, (c) => [`Senza spostamento sì, ${c.F.num(c.data.startNormal, 7)}. Con x così lontano da 0 le cifre non bastano più.`, `Without the shift yes, ${c.F.num(c.data.startNormal, 7)}. With x so far from 0 the digits are no longer enough.`]],
      [['Un errore del programma', 'A program error'], false, ['Nessun errore: un numero che sembra ragionevole, ed è proprio questo il pericolo.', 'No error: a number that looks reasonable, and that is exactly the danger.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Le cure: centrare e scalare x, risolvere con la fattorizzazione QR, che perde la metà delle cifre, o usare i polinomi ortogonali.',
    'The cures: centre and scale x, solve with the QR factorization, which loses half as many digits, or use orthogonal polynomials.',
  ]),
  spot('b2', ['Toccate il paragrafo sul controllo esatto.', 'Tap the paragraph about the exact check.'], {
    after: [
      'Questo: con le frazioni esatte le due identità valgono senza arrotondamenti, e R² della pagina è il numero più vicino a quello esatto che il computer sa scrivere.',
      'This one: with exact fractions both identities hold without rounding, and R² of the page is the number closest to the exact one that the computer can write.',
    ],
  }),
  so([
    'Perché con x lontano da 0 le colonne sono quasi parallele e le equazioni normali perdono cifre. Si centra x, si usa QR, e si controlla con l\'aritmetica esatta.',
    'Because with x far from 0 the columns are almost parallel and the normal equations lose digits. You centre x, use QR, and check with exact arithmetic.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-definitions': definitionsSection,
  'th-definitions/formula-1': definitionsFormula,
  'th-simulation': simulationSection,
  'th-gaps': gapsSection,
  'th-gaps/formula-1': gapsFormula,
  'th-arrivals': arrivalsSection,
  'th-counts': countsSection,
  'th-counts/formula-1': countsFormula,
  'th-superposition': superpositionSection,
  'th-lab': labSection,
  'th-cauchy': cauchySection,
  'th-cauchy/formula-1': cauchyFormula,
  'th-normalization': normalizationSection,
  'th-normalization/formula-1': normalizationFormula,
  'th-holder': holderSection,
  'th-holder/formula-1': youngFormula,
  'th-parabola': parabolaSection,
  'th-parabola/formula-1': parabolaFormula,
  'th-determination': determinationSection,
  'th-equality': equalitySection,
  'th-equality/formula-1': residualFormula,
  'th-inference': inferenceSection,
  'th-inference/formula-1': degreeFormula,
  'th-numerics': numericsSection,
});

export default GUIDES;
