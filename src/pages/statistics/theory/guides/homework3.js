// src/pages/statistics/theory/guides/homework3.js
// Le guide della teoria dell'Homework #3, per chi non conosce la statistica:
// di ogni sezione, riquadro di formule e tabella la domanda a cui risponde, e
// pochi passi con parole di tutti i giorni (chartkit/kitSteps.js, explain).
// La chiave e' il posto del testo: 'sezione', 'sezione/formula-1' e
// 'sezione/table-1', contati dentro la sezione (TheoryPage.jsx). I pezzi di
// una formula si trovano dal loro testo, uguale nelle due lingue o scritto in
// tutte e due; quelli di una tabella da righe, colonne e caselle; quelli di
// una sezione dai blocchi. I piccoli grafici disegnano quello che dice il
// testo, con le parti chiamate come i suoi pezzi, cosi' che si accendono
// insieme; i loro comandi esistono solo nella guida. I numeri vengono dalla
// libreria dell'homework, con il seme e gli attaccanti della pagina: nessuno
// e' scritto a mano. La pagina carica queste guide dopo di se' (Theory3.jsx).
import * as hw from '../../hw3/homework3.js';
import { explain, light, move, pick, so, tell } from '../../chartkit/kitSteps.js';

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

/** A probability as a number out of 100. */
const percent = (c, v) => `${c.F.num(100 * v, 1)}%`;

/** The two models, their moments with the page's p, and their names. */
const P = hw.DEFAULT_P;
const momentsOf = byKey((model) => hw.modelMoments(model, P));
const MODEL_NAMES = Object.freeze({ bernoulli: ['Bernoulli', 'Bernoulli'], rademacher: ['Rademacher', 'Rademacher'] });
const MODEL_COLORS = Object.freeze({ bernoulli: 1, rademacher: 0 });

/** The walk of attacker j of a model on its first `steps` systems, as the page draws it: S_0 = 0, S_1, ... */
const walkOf = byKey((key) => {
  const [model, j, steps] = key.split(':');
  const { threshold, low } = hw.stepRule(model, P);
  const draw = hw.attackerGenerator(hw.DEFAULT_SEED, model, Number(j));
  const path = [0];
  let hits = 0;
  for (let k = 1; k <= Number(steps); k++) {
    const hit = draw() < threshold;
    if (hit) hits += 1;
    path.push(path[k - 1] + (hit ? 1 : low));
  }
  return { path, hits };
});

// ---------------------------------------------------------------------------
// 1.1 Il modello: incrementi i.i.d.
// ---------------------------------------------------------------------------

const modelSection = explain(
  ['Come si descrive un attaccante con i numeri?', 'How is an attacker described with numbers?'],
  { pieces: blocks(3) },
  light('b1', [
    'Due modelli per il punteggio di un sistema: Bernoulli, 1 se l\'attaccante entra e 0 se no; Rademacher, +1 o -1 alla pari, come una partita con il difensore.',
    'Two models for the score of a system: Bernoulli, 1 if the attacker gets in and 0 if not; Rademacher, +1 or -1 evenly, like a game against the defender.',
  ]),
  pick(
    ['Nel modello di Rademacher, che cos\'è la somma S_n?', 'In the Rademacher model, what is the sum S_n?'],
    [
      [['Un cammino che sale o scende di 1', 'A walk that goes up or down by 1'], true, ['È il cammino aleatorio simmetrico: a ogni sistema l\'attaccante guadagna o perde terreno con la stessa probabilità.', 'It is the symmetric random walk: at every system the attacker gains or loses ground with the same probability.']],
      [['Il numero di sistemi penetrati', 'The number of systems broken into'], false, ['Quello è S_n nel modello di Bernoulli, che conta gli 1.', 'That is S_n in the Bernoulli model, which counts the 1s.']],
      [['La frazione di sistemi penetrati', 'The share of systems broken into'], false, ['Quella è S_n/n nel modello di Bernoulli.', 'That is S_n/n in the Bernoulli model.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Bernoulli conta i sistemi penetrati; Rademacher misura il vantaggio sul difensore. Rademacher è una Bernoulli(1/2) spostata e raddoppiata: media 0, varianza 1.',
    'Bernoulli counts the systems broken into; Rademacher measures the lead over the defender. Rademacher is a Bernoulli(1/2) shifted and doubled: mean 0, variance 1.',
  ]),
  light('b0', [
    'I punteggi sono i.i.d.: ogni sistema è ugualmente difficile, e ciò che succede su uno non dice niente sugli altri. Gli m attaccanti sono m copie indipendenti.',
    'The scores are i.i.d.: every system is equally hard, and what happens on one says nothing about the others. The m attackers are m independent copies.',
  ]),
  so([
    'Con una somma di punteggi indipendenti, uno per sistema: S_k dice dove è arrivato l\'attaccante dopo k sistemi.',
    'With a sum of independent scores, one per system: S_k says where the attacker has got to after k systems.',
  ]),
);

const WALK_STEPS = Object.freeze([20, 50, 100, 200]);

const walkFigure = (c) => {
  const steps = c.params.steps;
  const walks = hw.MODELS.map((model) => ({ model, ...walkOf(`${model}:0:${steps}`) }));
  const all = walks.flatMap((w) => w.path);
  const lo = Math.min(-4, ...all);
  const hi = Math.max(steps * P + 4, ...all);
  return {
    x0: 0,
    x1: steps,
    y0: lo - 2,
    y1: hi + 2,
    xTicks: hw.niceTicks(0, steps, 4),
    yTicks: hw.niceTicks(lo, hi, 5),
    xName: inLang(c, ['sistemi', 'systems']),
    lines: [
      { a: 0, b: P, along: 'x', color: 1, width: 1.2, dashed: true, part: 'bernoulli' },
      { a: 0, b: 0, along: 'x', color: 0, width: 1.2, dashed: true, part: 'rademacher' },
    ],
    curves: walks.map((w) => ({ points: w.path.map((s, k) => [k, s]), color: MODEL_COLORS[w.model], width: 1.8, part: w.model })),
    markers: walks.map((w) => ({ x: steps, y: w.path[steps], color: MODEL_COLORS[w.model], radius: 5, part: w.model, say: (x, y) => `${MODEL_NAMES[w.model][0]}: S = ${c.F.int(y)}` })),
  };
};

const modelFormula = explain(
  ['Che cosa conta la somma nei due modelli?', 'What does the sum count in the two models?'],
  {
    pieces: { bernoulli: { line: 0 }, rademacher: { line: 1 }, hits: { line: 2 }, sums: { line: 3 } },
    params: { steps: WALK_STEPS[0] },
    controls: (c) => [slider('steps', WALK_STEPS, (v, F) => [`Sistemi: ${F.int(v)}`, `Systems: ${F.int(v)}`])(c)],
    data: (p) => ({ steps: p.steps, bernoulli: walkOf(`bernoulli:0:${p.steps}`), rademacher: walkOf(`rademacher:0:${p.steps}`) }),
    figure: walkFigure,
    label: ['Il cammino del primo attaccante della pagina nei due modelli, con la sua media tratteggiata', 'The walk of the first attacker of the page in the two models, with its mean dashed'],
  },
  tell((c) => [
    `Il primo attaccante della pagina sui suoi primi ${c.F.int(c.data.steps)} sistemi: in rosso con Bernoulli, in blu con Rademacher. Le tratteggiate sono le medie.`,
    `The first attacker of the page on their first ${c.F.int(c.data.steps)} systems: in red with Bernoulli, in blue with Rademacher. The dashed lines are the means.`,
  ]),
  light('bernoulli', (c) => [
    `Bernoulli: 1 con probabilità p = ${c.F.num(P, 1)}, altrimenti 0. S conta i sistemi penetrati e sale in media di p a sistema.`,
    `Bernoulli: 1 with probability p = ${c.F.num(P, 1)}, otherwise 0. S counts the systems broken into and rises by p per system on average.`,
  ]),
  light('rademacher', [
    'Rademacher: +1 o -1 alla pari. Media 0 e varianza 1: S vaga attorno allo zero, senza una direzione.',
    'Rademacher: +1 or -1 evenly. Mean 0 and variance 1: S wanders around zero, with no direction.',
  ]),
  pick(
    ['Dopo 100 sistemi, quanto vale S in media con Rademacher?', 'After 100 systems, what is S on average with Rademacher?'],
    [
      [['0', '0'], true, ['Ogni passo vale +1 o -1 con la stessa probabilità: in media non si va da nessuna parte, anche se ogni cammino si allontana.', 'Every step is +1 or -1 with the same probability: on average it goes nowhere, even though each walk drifts away.']],
      [['50', '50'], false, ['50 sono in media i colpi, K; S = 2K - n, quindi in media 0.', '50 is the average number of hits, K; S = 2K - n, so 0 on average.']],
      [['100', '100'], false, ['Sarebbe se ogni sistema desse +1. In media S vale 0.', 'It would be if every system gave +1. On average S is 0.']],
    ],
  ),
  light(['hits', 'sums'], (c) => [
    `In tutti e due conta il numero di colpi K, binomiale: S = K con Bernoulli, S = 2K - n con Rademacher. Qui K = ${c.F.int(c.data.bernoulli.hits)} e ${c.F.int(c.data.rademacher.hits)}.`,
    `In both what counts is the number of hits K, binomial: S = K with Bernoulli, S = 2K - n with Rademacher. Here K = ${c.F.int(c.data.bernoulli.hits)} and ${c.F.int(c.data.rademacher.hits)}.`,
  ]),
  move('steps', (p) => p.steps >= WALK_STEPS.at(-1), (c) => [`Portate i sistemi a ${c.F.int(WALK_STEPS.at(-1))}.`, `Bring the systems to ${c.F.int(WALK_STEPS.at(-1))}.`], {
    after: (c) => [
      `Dopo ${c.F.int(c.data.steps)} sistemi S = ${c.F.int(c.data.bernoulli.path.at(-1))} con Bernoulli (in media ${c.F.int(c.data.steps * P)}) e ${c.F.int(c.data.rademacher.path.at(-1))} con Rademacher.`,
      `After ${c.F.int(c.data.steps)} systems S = ${c.F.int(c.data.bernoulli.path.at(-1))} with Bernoulli (${c.F.int(c.data.steps * P)} on average) and ${c.F.int(c.data.rademacher.path.at(-1))} with Rademacher.`,
    ],
  }),
  so([
    'Bernoulli conta i sistemi penetrati, Rademacher il vantaggio sul difensore: tutti e due dipendono solo dal numero di colpi.',
    'Bernoulli counts the systems broken into, Rademacher the lead over the defender: both depend only on the number of hits.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 Somme di variabili indipendenti
// ---------------------------------------------------------------------------

const sumsSection = explain(
  ['Come crescono media e varianza di una somma?', 'How do the mean and variance of a sum grow?'],
  { pieces: blocks(3) },
  light('b1', [
    'La tabella dà media, varianza e deviazione standard di tre grandezze: il punteggio totale, quello medio e il totale normalizzato.',
    'The table gives the mean, variance and standard deviation of three quantities: the total score, the average score and the normalized total.',
  ]),
  pick(
    ['Perché la varianza di n punteggi è n volte quella di uno?', 'Why is the variance of n scores n times that of one?'],
    [
      [['Perché sono indipendenti', 'Because they are independent'], true, ['La varianza di una somma ha anche le covarianze fra i termini: con l\'indipendenza sono tutte nulle.', 'The variance of a sum also has the covariances between the terms: with independence they are all zero.']],
      [['Vale per ogni somma', 'It holds for every sum'], false, ['Solo per termini non correlati: con punteggi legati fra loro si aggiungono le covarianze.', 'Only for uncorrelated terms: with linked scores the covariances add up.']],
      [['Perché i punteggi sono limitati', 'Because the scores are bounded'], false, ['Limitati o no, conta che le covarianze siano nulle.', 'Bounded or not, what matters is that the covariances are zero.']],
    ],
    { hide: 'b0' },
  ),
  light('b0', [
    'La media è sempre lineare; la varianza si somma grazie all\'indipendenza. Anche asimmetria e curtosi della somma svaniscono al crescere di n: il limite centrale visto dai momenti.',
    'The mean is always linear; the variance adds up thanks to independence. The skewness and kurtosis of the sum fade as n grows too: the central limit seen through the moments.',
  ]),
  light('b2', [
    'Le tre grandezze sono la stessa variabile in tre unità: a n fissato hanno la stessa forma, cambia come si comportano al crescere di n.',
    'The three quantities are the same variable in three units: at a fixed n they have the same shape, what changes is how they behave as n grows.',
  ]),
  so([
    'La media come n, la varianza come n grazie all\'indipendenza: la deviazione standard cresce solo come √n.',
    'The mean like n, the variance like n thanks to independence: the standard deviation grows only like √n.',
  ]),
);

const SUMS_N = Object.freeze([10, 100, 1000, 10000]);
const QUANTITY_COLORS = Object.freeze({ sum: 1, mean: 0, normalized: 2 });

const sdFigure = (c) => {
  const mom = momentsOf('bernoulli');
  const n = c.params.n;
  const log = Math.log10;
  const ends = [1, SUMS_N.at(-1)];
  return {
    x0: 0,
    x1: log(ends[1]),
    y0: -3,
    y1: 2.3,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: [-3, -2, -1, 0, 1, 2],
    xFormat: powerOfTen(c),
    yFormat: tenTo,
    xName: 'n',
    yName: inLang(c, ['deviazione standard', 'standard deviation']),
    lines: [{ a: log(n), b: 0, along: 'y', color: 6, width: 1, dashed: true }],
    curves: hw.QUANTITIES.map((q) => ({ points: ends.map((m) => [log(m), log(hw.quantityMoments(mom, m, q).sd)]), color: QUANTITY_COLORS[q], width: 2, part: q })),
    markers: hw.QUANTITIES.map((q) => ({ x: log(n), y: log(hw.quantityMoments(mom, n, q).sd), color: QUANTITY_COLORS[q], radius: 5, part: q, say: () => `${c.F.plain(Number(hw.quantityMoments(mom, n, q).sd.toPrecision(3)))}` })),
  };
};

const sumsTable = explain(
  ['Quale scala tiene ferma la variabilità?', 'Which scale keeps the spread steady?'],
  {
    pieces: {
      sum: { row: 0 },
      mean: { row: 1 },
      normalized: { row: 2 },
      normalizedSpread: { cell: [2, 3] },
      sd: { col: 3 },
    },
    params: { n: SUMS_N[0] },
    controls: (c) => [slider('n', SUMS_N, (v, F) => [`Sistemi: n = ${F.int(v)}`, `Systems: n = ${F.int(v)}`])(c)],
    data: (p) => {
      const mom = momentsOf('bernoulli');
      return { n: p.n, sigma: mom.sigma, sd: Object.fromEntries(hw.QUANTITIES.map((q) => [q, hw.quantityMoments(mom, p.n, q).sd])) };
    },
    figure: sdFigure,
    label: ['La deviazione standard del totale, della media e del totale normalizzato al crescere di n, su assi logaritmici', 'The standard deviation of the total, the mean and the normalized total as n grows, on logarithmic axes'],
  },
  light('sum', [
    'Il punteggio totale S_n: media nμ e varianza nσ². La deviazione standard cresce come √n, più lentamente della media.',
    'The total score S_n: mean nμ and variance nσ². The standard deviation grows like √n, more slowly than the mean.',
  ]),
  light('mean', [
    'Il punteggio medio S_n/n: la media resta μ, la deviazione standard scende come 1/√n. È la legge dei grandi numeri.',
    'The average score S_n/n: the mean stays μ, the standard deviation falls like 1/√n. It is the law of large numbers.',
  ]),
  pick(
    ['Quale delle tre ha una deviazione standard che non cambia con n?', 'Which of the three has a standard deviation that does not change with n?'],
    [
      [['S_n/√n', 'S_n/√n'], true, ['Dividere per √n compensa esattamente la crescita come √n: resta σ a ogni n.', 'Dividing by √n exactly offsets the growth like √n: σ is left at every n.']],
      [['S_n', 'S_n'], false, ['Quella del totale cresce come σ√n.', 'That of the total grows like σ√n.']],
      [['S_n/n', 'S_n/n'], false, ['Quella della media scende come σ/√n.', 'That of the mean falls like σ/√n.']],
    ],
    { hide: 'normalizedSpread' },
  ),
  light(['normalized', 'normalizedSpread'], [
    'Il totale normalizzato S_n/√n ha varianza σ² a ogni n: sotto √n la variabilità esplode, sopra svanisce. È la scala del limite centrale.',
    'The normalized total S_n/√n has variance σ² at every n: below √n the spread explodes, above it vanishes. It is the scale of the central limit.',
  ]),
  tell((c) => [
    `Il grafico: le tre deviazioni standard per Bernoulli con p = ${c.F.num(P, 1)}, su assi logaritmici. Sono rette di pendenza 1/2, -1/2 e 0.`,
    `The chart: the three standard deviations for Bernoulli with p = ${c.F.num(P, 1)}, on logarithmic axes. They are lines of slope 1/2, -1/2 and 0.`,
  ]),
  move('n', (p) => p.n >= SUMS_N.at(-1), (c) => [`Portate i sistemi a n = ${c.F.int(SUMS_N.at(-1))}.`, `Bring the systems to n = ${c.F.int(SUMS_N.at(-1))}.`], {
    after: (c) => [
      `A n = ${c.F.int(c.data.n)}: σ√n = ${c.F.plain(c.data.sd.sum)}, σ/√n = ${c.F.plain(c.data.sd.mean)}, σ = ${c.F.plain(c.data.sd.normalized)}. La stessa variabile, in tre unità.`,
      `At n = ${c.F.int(c.data.n)}: σ√n = ${c.F.plain(c.data.sd.sum)}, σ/√n = ${c.F.plain(c.data.sd.mean)}, σ = ${c.F.plain(c.data.sd.normalized)}. The same variable, in three units.`,
    ],
  }),
  so([
    'Il totale normalizzato S_n/√n: il totale si allarga, la media si stringe, e solo dividendo per √n la variabilità resta σ.',
    'The normalized total S_n/√n: the total widens, the mean narrows, and only dividing by √n keeps the spread at σ.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 Tre tipi di convergenza
// ---------------------------------------------------------------------------

const modesSection = explain(
  ['In che senso una successione di variabili converge?', 'In what sense does a sequence of random variables converge?'],
  { pieces: blocks(2) },
  light('b0', [
    'Tre modi, dal più forte al più debole: su ogni traiettoria (quasi certa), a ogni n fissato (in probabilità), o solo nelle leggi (in distribuzione).',
    'Three ways, from the strongest to the weakest: on every path (almost surely), at every fixed n (in probability), or only in the laws (in distribution).',
  ]),
  pick(
    ['S_n/√n converge a qualcosa?', 'Does S_n/√n converge to something?'],
    [
      [['Solo la sua legge, alla normale', 'Only its law, to the normal'], true, ['Il valore continua a cambiare a ogni n; è la forma del suo istogramma che si avvicina alla campana.', 'The value keeps changing at every n; it is the shape of its histogram that approaches the bell.']],
      [['Sì, a una variabile precisa', 'Yes, to a precise variable'], false, ['Per Rademacher S_n/√n non si ferma: non converge a nessuna variabile, solo la sua legge sì.', 'For Rademacher S_n/√n does not settle: it converges to no variable, only its law does.']],
      [['No, in nessun senso', 'No, in no sense'], false, ['Converge in distribuzione: è il teorema del limite centrale.', 'It converges in distribution: it is the central limit theorem.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Quasi certa implica in probabilità, che implica in distribuzione. La legge dei grandi numeri parla delle prime due, il limite centrale della terza.',
    'Almost sure implies in probability, which implies in distribution. The law of large numbers speaks of the first two, the central limit of the third.',
  ]),
  so([
    'In tre sensi: ogni traiettoria, la probabilità di sbagliare, o solo la forma della legge. La media converge nei primi due, S_n/√n solo nel terzo.',
    'In three senses: every path, the probability of missing, or only the shape of the law. The mean converges in the first two, S_n/√n only in the third.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 La legge dei grandi numeri
// ---------------------------------------------------------------------------

const EPSILON = hw.DEFAULT_EPSILON;
const LLN_N = 1000;

const llnFacts = byKey((model) => {
  const mom = momentsOf(model);
  const exact = (n) => hw.exactExceedance(hw.exactLaw(model, P, n), mom.mu, EPSILON);
  return {
    model,
    chebyshev: hw.chebyshevBound(mom, LLN_N, EPSILON),
    hoeffding: hw.hoeffdingBound(mom, LLN_N, EPSILON),
    exact: exact(LLN_N),
    five: exact(5),
    ten: exact(10),
  };
});

const llnSection = explain(
  ['Perché la media dei punteggi si avvicina a μ?', 'Why does the average score get close to μ?'],
  { pieces: blocks(5), data: () => llnFacts('bernoulli') },
  light('b0', [
    'La legge debole: la probabilità che la media S_n/n sbagli di più di ε va a zero. Con varianza finita basta la disuguaglianza di Chebyshev.',
    'The weak law: the probability that the average S_n/n misses by more than ε goes to zero. With finite variance Chebyshev\'s inequality is enough.',
  ]),
  light('b2', (c) => [
    `Con ε = ${c.F.num(EPSILON, 2)} a n = ${c.F.int(LLN_N)}, per Bernoulli: Chebyshev dà ${c.F.num(c.data.chebyshev, 3)}, Hoeffding ${c.F.num(c.data.hoeffding, 4)}, e il valore esatto è ${c.F.sig(c.data.exact, 2)}.`,
    `With ε = ${c.F.num(EPSILON, 2)} at n = ${c.F.int(LLN_N)}, for Bernoulli: Chebyshev gives ${c.F.num(c.data.chebyshev, 3)}, Hoeffding ${c.F.num(c.data.hoeffding, 4)}, and the exact value is ${c.F.sig(c.data.exact, 2)}.`,
  ]),
  pick(
    ['Con pochi sistemi, la probabilità di sbagliare scende sempre al crescere di n?', 'With few systems, does the probability of missing always fall as n grows?'],
    [
      [['No: dipende da dove cadono i valori possibili', 'No: it depends on where the possible values fall'], true, (c) => [`S_n/n prende valori distanti 1/n: con p = ${c.F.num(P, 1)} la probabilità vale ${c.F.num(c.data.five, 3)} a n = 5 e ${c.F.num(c.data.ten, 3)} a n = 10.`, `S_n/n takes values 1/n apart: with p = ${c.F.num(P, 1)} the probability is ${c.F.num(c.data.five, 3)} at n = 5 and ${c.F.num(c.data.ten, 3)} at n = 10.`]],
      [['Sì, sempre', 'Yes, always'], false, ['Per n piccoli no: conta se un valore possibile cade vicino a μ.', 'Not for small n: it matters whether a possible value falls near μ.']],
      [['Sale sempre', 'It always rises'], false, ['Alla lunga scende a zero: è la legge dei grandi numeri.', 'In the long run it falls to zero: it is the law of large numbers.']],
    ],
    { hide: 'b3' },
  ),
  light('b3', [
    'Finché il passo 1/n fra i valori possibili è più largo di ε, la probabilità salta: a n = 5 il valore 0,2 è possibile, a n = 10 anche, ma pesa meno.',
    'As long as the step 1/n between the possible values is wider than ε, the probability jumps: at n = 5 the value 0.2 is possible, at n = 10 too, but it weighs less.',
  ]),
  light('b4', [
    'La legge forte dice di più: ogni traiettoria, da un certo punto in poi, resta nella fascia μ ± ε. La debole parla degli istogrammi, la forte delle traiettorie.',
    'The strong law says more: every path, from some point on, stays in the band μ ± ε. The weak law speaks of the histograms, the strong of the paths.',
  ]),
  so([
    'Perché la sua varianza σ²/n va a zero: la probabilità di sbagliare di più di ε svanisce, e ogni traiettoria finisce nella fascia.',
    'Because its variance σ²/n goes to zero: the probability of missing by more than ε vanishes, and every path ends up in the band.',
  ]),
);

/** P(|S_n/n - mu| > epsilon) along the exact grid of the page, with the two bounds and the normal approximation. */
const llnCurves = byKey((model) => {
  const mom = momentsOf(model);
  const grid = hw.curveGrid(LLN_N);
  const floor = 1e-6;
  const log = (v) => Math.log10(Math.max(floor, v));
  return {
    exact: grid.map((n) => [Math.log10(n), log(hw.exactExceedance(hw.exactLaw(model, P, n), mom.mu, EPSILON))]),
    chebyshev: grid.map((n) => [Math.log10(n), log(hw.chebyshevBound(mom, n, EPSILON))]),
    hoeffding: grid.map((n) => [Math.log10(n), log(hw.hoeffdingBound(mom, n, EPSILON))]),
    normal: grid.map((n) => [Math.log10(n), log(hw.normalExceedance(mom, n, EPSILON))]),
  };
});

const BOUND_COLORS = Object.freeze({ chebyshev: 1, hoeffding: 3, normal: 2 });

const llnFigure = (c) => {
  const model = hw.MODELS[c.params.model];
  const curves = llnCurves(model);
  const facts = llnFacts(model);
  const at = Math.log10(LLN_N);
  return {
    x0: 0,
    x1: at,
    y0: -6,
    y1: 0.3,
    xTicks: [0, 1, 2, 3],
    yTicks: [-6, -4, -2, 0],
    xFormat: powerOfTen(c),
    yFormat: tenTo,
    xName: 'n',
    curves: ['chebyshev', 'hoeffding', 'normal'].map((b) => ({ points: curves[b], color: BOUND_COLORS[b], width: 1.8, dashed: b === 'normal', part: b })),
    points: [{ xs: curves.exact.map((p) => p[0]), ys: curves.exact.map((p) => p[1]), color: 0, size: 4, say: (x, y) => `n = ${c.F.int(Math.round(10 ** x))}: ${c.F.sig(10 ** y, 2)}` }],
    markers: [
      { x: at, y: Math.log10(facts.chebyshev), color: BOUND_COLORS.chebyshev, radius: 5, part: 'chebyshev', say: () => `Chebyshev: ${c.F.sig(facts.chebyshev, 2)}` },
      { x: at, y: Math.log10(facts.hoeffding), color: BOUND_COLORS.hoeffding, radius: 5, part: 'hoeffding', say: () => `Hoeffding: ${c.F.sig(facts.hoeffding, 2)}` },
    ],
  };
};

const llnFormula = explain(
  ['Quanto è probabile che la media sbagli di più di ε?', 'How likely is the average to miss by more than ε?'],
  {
    pieces: { chebyshev: { line: 0 }, hoeffding: { line: 1 }, normal: { line: 2 } },
    params: { model: 0 },
    controls: (c) => [slider('model', hw.MODELS.map((_, i) => i), (v) => [`Modello: ${MODEL_NAMES[hw.MODELS[v]][0]}`, `Model: ${MODEL_NAMES[hw.MODELS[v]][1]}`])(c)],
    data: (p) => llnFacts(hw.MODELS[p.model]),
    figure: llnFigure,
    label: ['La probabilità che la media sbagli di più di ε al crescere di n: i due limiti, la normale e i valori esatti in blu', 'The probability that the average misses by more than ε as n grows: the two bounds, the normal and the exact values in blue'],
  },
  tell((c) => [
    `Per ${MODEL_NAMES[c.data.model][0]} con ε = ${c.F.num(EPSILON, 2)}: la probabilità che la media sbagli di più di ε, su assi logaritmici. I punti blu sono i valori esatti della binomiale.`,
    `For ${MODEL_NAMES[c.data.model][1]} with ε = ${c.F.num(EPSILON, 2)}: the probability that the average misses by more than ε, on logarithmic axes. The blue points are the exact binomial values.`,
  ]),
  light('chebyshev', [
    'Chebyshev vale per ogni legge con varianza finita, ma scende solo come 1/n: è la linea rossa, sempre sopra i punti.',
    'Chebyshev holds for every law with finite variance, but falls only like 1/n: it is the red line, always above the points.',
  ]),
  light('hoeffding', [
    'Hoeffding chiede punteggi limitati e scende in modo esponenziale, come la probabilità vera: la curva gialla.',
    'Hoeffding needs bounded scores and falls exponentially, like the true probability: the yellow curve.',
  ]),
  pick(
    ['Quale dei tre è una stima e non un limite garantito?', 'Which of the three is an estimate and not a guaranteed bound?'],
    [
      [['La normale', 'The normal'], true, ['È un\'approssimazione dal limite centrale: segue i punti esatti, ma non promette di stare sopra.', 'It is an approximation from the central limit: it follows the exact points, but does not promise to stay above.']],
      [['Chebyshev', 'Chebyshev'], false, ['Chebyshev è un limite: non sta mai sotto la probabilità vera.', 'Chebyshev is a bound: it never lies below the true probability.']],
      [['Hoeffding', 'Hoeffding'], false, ['Hoeffding è un limite, per punteggi limitati.', 'Hoeffding is a bound, for bounded scores.']],
    ],
  ),
  light('normal', [
    'La normale, tratteggiata, segue i punti esatti da vicino. Con passi interi però i punti saltano, e a volte le stanno sopra.',
    'The normal, dashed, follows the exact points closely. With whole steps though the points jump, and sometimes lie above it.',
  ]),
  move('model', (p) => hw.MODELS[p.model] === 'rademacher', ['Scegliete il modello di Rademacher.', 'Choose the Rademacher model.'], {
    after: (c) => [
      `Per Rademacher a n = ${c.F.int(LLN_N)}: Chebyshev ${c.F.num(c.data.chebyshev, 2)}, Hoeffding ${c.F.num(c.data.hoeffding, 2)}, esatto ${c.F.num(c.data.exact, 3)}. Con passi larghi 2, qui Hoeffding sta sopra Chebyshev.`,
      `For Rademacher at n = ${c.F.int(LLN_N)}: Chebyshev ${c.F.num(c.data.chebyshev, 2)}, Hoeffding ${c.F.num(c.data.hoeffding, 2)}, exact ${c.F.num(c.data.exact, 3)}. With steps 2 wide, here Hoeffding lies above Chebyshev.`,
    ],
  }),
  so([
    'Sempre meno: Chebyshev lo garantisce per ogni legge, Hoeffding più in fretta per punteggi limitati, e la normale dà una stima vicina al vero.',
    'Less and less: Chebyshev guarantees it for every law, Hoeffding faster for bounded scores, and the normal gives an estimate close to the truth.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 La varianza sotto le tre normalizzazioni
// ---------------------------------------------------------------------------

const varianceSection = explain(
  ['Per quale potenza di n conviene dividere la somma?', 'By which power of n should the sum be divided?'],
  { pieces: blocks(2) },
  light('b0', [
    'Dividendo per n^α la varianza diventa σ² n^(1 - 2α): su assi logaritmici una retta di pendenza 1 per S_n, -1 per S_n/n e 0 per S_n/√n.',
    'Dividing by n^α the variance becomes σ² n^(1 - 2α): on logarithmic axes a line of slope 1 for S_n, -1 for S_n/n and 0 for S_n/√n.',
  ]),
  pick(
    ['Con quale α la variabilità resta finita e diversa da zero?', 'With which α does the spread stay finite and not zero?'],
    [
      [['α = 1/2', 'α = 1/2'], true, ['La pendenza 1 - 2α vale 0 solo per α = 1/2: la varianza resta σ² a ogni n.', 'The slope 1 - 2α is 0 only for α = 1/2: the variance stays σ² at every n.']],
      [['α = 1', 'α = 1'], false, ['Dividendo per n la varianza svanisce come 1/n: è la legge dei grandi numeri.', 'Dividing by n the variance vanishes like 1/n: it is the law of large numbers.']],
      [['α = 0', 'α = 0'], false, ['Senza dividere la varianza cresce come n ed esplode.', 'Without dividing the variance grows like n and explodes.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Solo α = 1/2: sotto la variabilità esplode, sopra svanisce. Per questo le fluttuazioni di una somma di n termini sono di ordine √n, non n.',
    'Only α = 1/2: below it the spread explodes, above it vanishes. That is why the fluctuations of a sum of n terms are of order √n, not n.',
  ]),
  so([
    'Per √n: è l\'unica scala in cui la somma non esplode e non si appiattisce, quella del teorema del limite centrale.',
    'By √n: it is the only scale at which the sum neither explodes nor flattens, the one of the central limit theorem.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 Il teorema del limite centrale
// ---------------------------------------------------------------------------

const cltSection = explain(
  ['Perché la somma diventa una campana?', 'Why does the sum become a bell?'],
  { pieces: blocks(4) },
  light('b0', [
    'Lindeberg-Lévy: con media e varianza finite la somma standardizzata diventa normale. Per Rademacher è proprio S_n/√n; per Bernoulli è de Moivre e Laplace.',
    'Lindeberg-Lévy: with finite mean and variance the standardized sum becomes normal. For Rademacher it is S_n/√n itself; for Bernoulli it is de Moivre and Laplace.',
  ]),
  pick(
    ['Perché il limite non dipende dalla forma dei punteggi?', 'Why does the limit not depend on the shape of the scores?'],
    [
      [['Sopravvivono solo media e varianza', 'Only the mean and variance survive'], true, ['Nello sviluppo della funzione caratteristica al secondo ordine entrano solo i primi due momenti: il resto svanisce con n.', 'In the second-order expansion of the characteristic function only the first two moments enter: the rest vanishes with n.']],
      [['Perché i punteggi sono già normali', 'Because the scores are already normal'], false, ['Valgono 0 e 1, o -1 e +1: tutt\'altro che normali.', 'They are 0 and 1, or -1 and +1: anything but normal.']],
      [['Ne dipende, invece', 'It does depend on it'], false, ['Il limite è sempre la normale; dalla forma dipende solo quanto in fretta ci si arriva.', 'The limit is always the normal; only how fast it gets there depends on the shape.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'La funzione caratteristica di una somma indipendente è il prodotto; lo sviluppo al secondo ordine usa solo media e varianza; il teorema di Lévy passa alle leggi.',
    'The characteristic function of an independent sum is the product; the second-order expansion uses only the mean and variance; Lévy\'s theorem carries it over to the laws.',
  ]),
  light('b3', [
    'Con Bernoulli S_n/√n non converge: la media p√n scivola a destra. Converge la versione centrata. Con sistemi diversi vale ancora, se nessun termine domina.',
    'With Bernoulli S_n/√n does not converge: the mean p√n slides to the right. The centred version does. With different systems it still holds, if no term dominates.',
  ]),
  so([
    'Perché sommando tanti termini indipendenti conta solo la loro media e la loro varianza: tutto il resto della forma si perde.',
    'Because when many independent terms are added only their mean and variance matter: all the rest of the shape is lost.',
  ]),
);

const CLT_N = Object.freeze([1, 2, 5, 20, 100]);
const T_MAX = 6;

const cltCurves = byKey((n) => {
  const ts = Array.from({ length: 241 }, (_, i) => -T_MAX + (i * 2 * T_MAX) / 240);
  const power = ts.map((t) => [t, Math.cos(t / Math.sqrt(n)) ** n]);
  const bell = ts.map((t) => [t, Math.exp((-t * t) / 2)]);
  const gap = Math.max(...ts.map((t, i) => Math.abs(power[i][1] - bell[i][1])));
  return { n, power, bell, gap };
});

const cltFigure = (c) => {
  const { power, bell } = cltCurves(c.params.n);
  const near = Math.SQRT2 * 1.45;
  return {
    x0: -T_MAX,
    x1: T_MAX,
    y0: -1.1,
    y1: 1.15,
    xTicks: [-6, -3, 0, 3, 6],
    yTicks: [-1, 0, 1],
    xName: 't',
    lines: [{ a: 0, b: 0, along: 'x', color: 6, width: 1 }],
    curves: [
      { points: Array.from({ length: 61 }, (_, i) => { const t = -near + (i * 2 * near) / 60; return [t, 1 - (t * t) / 2]; }), color: 2, width: 1.6, part: 'expansion' },
      { points: bell, color: 1, width: 1.8, dashed: true, part: 'limit' },
      { points: power, color: 0, width: 2, part: 'cosine' },
    ],
  };
};

const cltFormula = explain(
  ['Che cosa diventa la funzione caratteristica di una somma?', 'What does the characteristic function of a sum become?'],
  {
    pieces: {
      expansion: { line: 0 },
      product: { line: 1, text: 'φ_X(t/√n)^n' },
      limit: { line: 1, text: '→ e^(-t²/2)' },
      cosine: { line: 2 },
    },
    params: { n: CLT_N[0] },
    controls: (c) => [slider('n', CLT_N, (v, F) => [`Sistemi: n = ${F.int(v)}`, `Systems: n = ${F.int(v)}`])(c)],
    data: (p) => cltCurves(p.n),
    figure: cltFigure,
    label: ['La funzione caratteristica di S_n/√n per Rademacher, cos(t/√n)^n, contro la campana e^(-t²/2) e la parabola 1 - t²/2', 'The characteristic function of S_n/√n for Rademacher, cos(t/√n)^n, against the bell e^(-t²/2) and the parabola 1 - t²/2'],
  },
  light('cosine', (c) => [
    `Per Rademacher φ_X(t) = cos t, e la somma standardizzata ha cos(t/√n)^n: la curva blu, con n = ${c.F.int(c.data.n)}. Tratteggiata, la campana e^(-t²/2).`,
    `For Rademacher φ_X(t) = cos t, and the standardized sum has cos(t/√n)^n: the blue curve, with n = ${c.F.int(c.data.n)}. Dashed, the bell e^(-t²/2).`,
  ]),
  light('expansion', [
    'Vicino a t = 0 ogni funzione caratteristica con media 0 è 1 - σ²t²/2: la parabola verde. Della legge contano solo media e varianza.',
    'Near t = 0 every characteristic function with mean 0 is 1 - σ²t²/2: the green parabola. Of the law only the mean and variance count.',
  ]),
  light('product', [
    'Per una somma di termini indipendenti le funzioni caratteristiche si moltiplicano: da qui la potenza n-esima.',
    'For a sum of independent terms the characteristic functions multiply: hence the n-th power.',
  ]),
  pick(
    ['Quando n cresce, cos(t/√n)^n diventa...', 'As n grows, cos(t/√n)^n becomes...'],
    [
      [['La campana', 'The bell'], true, ['(1 - t²/(2n))^n tende a e^(-t²/2), come l\'interesse composto tende all\'esponenziale.', '(1 - t²/(2n))^n tends to e^(-t²/2), as compound interest tends to the exponential.']],
      [['Un coseno', 'A cosine'], false, ['Lo è solo a n = 1: già a n = 5 le oscillazioni si spengono.', 'Only at n = 1: already at n = 5 the oscillations die out.']],
      [['Zero ovunque', 'Zero everywhere'], false, ['In t = 0 vale sempre 1: diventa la campana.', 'At t = 0 it is always 1: it becomes the bell.']],
    ],
  ),
  move('n', (p) => p.n >= CLT_N.at(-1), (c) => [`Portate i sistemi a n = ${c.F.int(CLT_N.at(-1))}.`, `Bring the systems to n = ${c.F.int(CLT_N.at(-1))}.`], {
    after: (c) => [
      `A n = ${c.F.int(c.data.n)} la curva blu e la campana distano al massimo ${c.F.num(c.data.gap, 4)}: la legge di S_n/√n è quasi normale.`,
      `At n = ${c.F.int(c.data.n)} the blue curve and the bell are at most ${c.F.num(c.data.gap, 4)} apart: the law of S_n/√n is nearly normal.`,
    ],
  }),
  light('limit', [
    'Il teorema di continuità di Lévy trasforma questa convergenza in convergenza delle leggi: è il teorema del limite centrale.',
    'Lévy\'s continuity theorem turns this convergence into convergence of the laws: it is the central limit theorem.',
  ]),
  so([
    'Una potenza n-esima che tende alla campana e^(-t²/2), qualunque sia la forma dei punteggi: per questo il limite è sempre la normale.',
    'An n-th power that tends to the bell e^(-t²/2), whatever the shape of the scores: that is why the limit is always the normal.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Quanto è veloce: Berry-Esseen e il reticolo
// ---------------------------------------------------------------------------

/** The page's exact distance curves, along curveGrid up to n = 10,000: the distance from the normal, with and without the continuity correction, and the Berry-Esseen bound. */
const SPEED_N = 10000;
const finish = (steps) => {
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
};
const speedCurves = byKey((model) => finish(hw.distanceCurveSteps(model, P, SPEED_N)));
const speedAt = (model, n) => {
  const curves = speedCurves(model);
  const i = curves.ns.indexOf(n);
  return { distance: curves.distance[i], corrected: curves.corrected[i] };
};

const speedFacts = once(() => ({
  hundred: speedAt('rademacher', 100).distance,
  last: speedAt('rademacher', SPEED_N).distance,
  over: hw.BERRY_ESSEEN_C * Math.sqrt(2 * Math.PI) - 1,
  correctedLast: speedAt('rademacher', SPEED_N).corrected,
  bernoulli: speedAt('bernoulli', 100),
}));

const speedSection = explain(
  ['Quanto in fretta la somma diventa normale?', 'How fast does the sum become normal?'],
  { pieces: blocks(4), data: speedFacts },
  light('b0', [
    'La distanza di Kolmogorov misura quanto la somma standardizzata è lontana dalla normale, nel punto peggiore. Il teorema di Berry-Esseen la limita.',
    'The Kolmogorov distance measures how far the standardized sum is from the normal, at the worst point. The Berry-Esseen theorem bounds it.',
  ]),
  pick(
    ['Perché per Rademacher la distanza non scende più in fretta di 1/√n?', 'Why does the distance for Rademacher not fall faster than 1/√n?'],
    [
      [['S_n prende valori a salti', 'S_n takes values in jumps'], true, ['Nello zero la ripartizione salta di circa √(2/(πn)): nessuna curva continua le sta più vicina di metà del salto.', 'At zero the distribution function jumps by about √(2/(πn)): no continuous curve gets closer to it than half the jump.']],
      [['Il limite è troppo largo', 'The bound is too wide'], false, ['Il limite le sta sopra di poco: è la distanza vera che non può scendere di più.', 'The bound lies only a little above it: it is the true distance that cannot fall further.']],
      [['Servono più attaccanti', 'More attackers are needed'], false, ['La distanza è calcolata dalla legge esatta, senza simulare attaccanti.', 'The distance is computed from the exact law, without simulating attackers.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `Per Rademacher la distanza esatta vale ${c.F.num(c.data.hundred, 4)} a n = 100 e ${c.F.num(c.data.last, 4)} a n = ${c.F.int(SPEED_N)}, quasi 1/√(2πn): il limite le sta sopra solo del ${c.F.int(100 * c.data.over)}%.`,
    `For Rademacher the exact distance is ${c.F.num(c.data.hundred, 4)} at n = 100 and ${c.F.num(c.data.last, 4)} at n = ${c.F.int(SPEED_N)}, almost 1/√(2πn): the bound lies only ${c.F.int(100 * c.data.over)}% above it.`,
  ]),
  light('b3', (c) => [
    `La correzione di continuità confronta la normale a metà fra due valori: per Rademacher la distanza scende a ${c.F.sig(c.data.correctedLast, 2)}; per Bernoulli resta l'asimmetria, ${c.F.num(c.data.bernoulli.distance, 4)} e ${c.F.num(c.data.bernoulli.corrected, 4)} a n = 100.`,
    `The continuity correction compares the normal halfway between two values: for Rademacher the distance falls to ${c.F.sig(c.data.correctedLast, 2)}; for Bernoulli the skewness stays, ${c.F.num(c.data.bernoulli.distance, 4)} and ${c.F.num(c.data.bernoulli.corrected, 4)} at n = 100.`,
  ]),
  so([
    'Come 1/√n: Berry-Esseen lo garantisce per ogni legge, e i salti di una somma di valori interi impediscono di fare molto meglio.',
    'Like 1/√n: Berry-Esseen guarantees it for every law, and the jumps of a sum of whole values prevent doing much better.',
  ]),
);

const SPEED_COLORS = Object.freeze({ bound: 1, distance: 0, corrected: 2 });

const speedFigure = (c) => {
  const model = hw.MODELS[c.params.model];
  const curves = speedCurves(model);
  const log = Math.log10;
  const keep = (values) => curves.ns.map((n, i) => [log(n), values[i]]).filter((p) => p[1] > 0).map(([x, v]) => [x, log(v)]);
  const exact = keep(curves.distance);
  const corrected = keep(curves.corrected);
  return {
    x0: 0,
    x1: log(SPEED_N),
    y0: -6,
    y1: 0,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: [-6, -4, -2, 0],
    xFormat: powerOfTen(c),
    yFormat: tenTo,
    xName: 'n',
    lines: model === 'rademacher' ? [{ a: log(1 / Math.sqrt(2 * Math.PI)), b: -0.5, along: 'x', color: 6, width: 1.2, dashed: true, part: 'rademacher' }] : [],
    curves: [{ points: curves.ns.map((n, i) => [log(n), log(curves.bound[i])]), color: SPEED_COLORS.bound, width: 2, part: 'bound' }],
    points: [
      { xs: exact.map((p) => p[0]), ys: exact.map((p) => p[1]), color: SPEED_COLORS.distance, size: 4, part: model, say: (x, y) => `n = ${c.F.int(Math.round(10 ** x))}: D = ${c.F.sig(10 ** y, 2)}` },
      { xs: corrected.map((p) => p[0]), ys: corrected.map((p) => p[1]), color: SPEED_COLORS.corrected, size: 4, part: 'corrected', say: (x, y) => `n = ${c.F.int(Math.round(10 ** x))}: ${c.F.sig(10 ** y, 2)}` },
    ],
  };
};

const speedFormula = explain(
  ['Quanto può distare la somma dalla normale?', 'How far can the sum be from the normal?'],
  {
    pieces: {
      bound: { line: 0, text: 'D_n ≤ C ρ/(σ³√n)' },
      constant: { line: 0, text: ['C ≤ 0,4748', 'C ≤ 0.4748'] },
      rademacher: { line: 1 },
      bernoulli: { line: 2 },
    },
    params: { model: hw.MODELS.indexOf('rademacher') },
    controls: (c) => [slider('model', hw.MODELS.map((_, i) => i), (v) => [`Modello: ${MODEL_NAMES[hw.MODELS[v]][0]}`, `Model: ${MODEL_NAMES[hw.MODELS[v]][1]}`])(c)],
    data: (p) => {
      const model = hw.MODELS[p.model];
      const mom = momentsOf(model);
      return { model, ratio: mom.rho / mom.sigma ** 3, at: speedAt(model, 100) };
    },
    figure: speedFigure,
    label: ['La distanza di Kolmogorov dalla normale al crescere di n, su assi logaritmici: il limite di Berry-Esseen, la distanza esatta in blu e quella con la correzione in verde', 'The Kolmogorov distance from the normal as n grows, on logarithmic axes: the Berry-Esseen bound, the exact distance in blue and the corrected one in green'],
  },
  tell((c) => [
    `Per ${MODEL_NAMES[c.data.model][0]}, su assi logaritmici: in blu la distanza esatta della somma standardizzata dalla normale, in verde con la correzione di continuità.`,
    `For ${MODEL_NAMES[c.data.model][1]}, on logarithmic axes: in blue the exact distance of the standardized sum from the normal, in green with the continuity correction.`,
  ]),
  light(['bound', 'constant'], [
    'Berry-Esseen: la distanza non supera C ρ/(σ³√n), con C ≤ 0,4748. È la retta rossa: scende come 1/√n.',
    'Berry-Esseen: the distance does not exceed C ρ/(σ³√n), with C ≤ 0.4748. It is the red line: it falls like 1/√n.',
  ]),
  light('rademacher', [
    'Per Rademacher ρ = σ = 1: i punti blu stanno sulla tratteggiata 1/√(2πn), appena sotto il limite. Per una legge a due valori il teorema è quasi esatto.',
    'For Rademacher ρ = σ = 1: the blue points lie on the dashed line 1/√(2πn), just below the bound. For a two-valued law the theorem is nearly exact.',
  ]),
  pick(
    ['Che cosa vuol dire che punti e limite sono paralleli?', 'What does it mean that the points and the bound are parallel?'],
    [
      [['La distanza scende come 1/√n', 'The distance falls like 1/√n'], true, ['Stessa pendenza, -1/2: il limite ha il ritmo giusto, e sbaglia solo di un fattore costante.', 'Same slope, -1/2: the bound has the right pace, and is off only by a constant factor.']],
      [['Il limite è sbagliato', 'The bound is wrong'], false, ['Un limite giusto sta sempre sopra: qui sta sopra di poco, quindi è buono.', 'A correct bound always lies above: here it lies just above, so it is good.']],
      [['La distanza non scende', 'The distance does not fall'], false, ['Scende: di un fattore 10 ogni 100 volte i sistemi.', 'It falls: by a factor of 10 for every 100 times the systems.']],
    ],
  ),
  move('model', (p) => hw.MODELS[p.model] === 'bernoulli', ['Scegliete il modello di Bernoulli.', 'Choose the Bernoulli model.'], {
    after: (c) => [
      `Per Bernoulli con p = ${c.F.num(P, 1)} ρ/σ³ = ${c.F.num(c.data.ratio, 2)}: a n = 100 la distanza è ${c.F.num(c.data.at.distance, 4)}, e con la correzione ${c.F.num(c.data.at.corrected, 4)}.`,
      `For Bernoulli with p = ${c.F.num(P, 1)} ρ/σ³ = ${c.F.num(c.data.ratio, 2)}: at n = 100 the distance is ${c.F.num(c.data.at.distance, 4)}, and with the correction ${c.F.num(c.data.at.corrected, 4)}.`,
    ],
  }),
  light('bernoulli', [
    'Qui resta l\'asimmetria (q - p)/√(npq): la correzione toglie il salto del reticolo, non l\'asimmetria, e i punti verdi scendono ancora come 1/√n.',
    'Here the skewness (q - p)/√(npq) stays: the correction removes the jump of the lattice, not the skewness, and the green points still fall like 1/√n.',
  ]),
  so([
    'Non più di C ρ/(σ³√n): la distanza scende come 1/√n, e per Rademacher il limite è quasi esatto.',
    'No more than C ρ/(σ³√n): the distance falls like 1/√n, and for Rademacher the bound is nearly exact.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 Il cammino aleatorio simmetrico
// ---------------------------------------------------------------------------

/** The exact facts of the symmetric walk on the page's n: the expected returns to zero, and how often a walk stays on one side for more than 90% of the time. */
const WALK_N = hw.DEFAULT_N;
const SIDE = 0.9;
const walkFacts = once(() => {
  const half = WALK_N / 2;
  const u = hw.returnProbabilities(half);
  let returns = 0;
  for (let j = 1; j <= half; j++) returns += u[j];
  const law = hw.discreteArcsine(half);
  let oneSide = 0;
  for (let k = 0; k <= half; k++) if (k / half > SIDE || k / half < 1 - SIDE) oneSide += law[k];
  return { returns, oneSide, uniform: 2 * (1 - SIDE) };
});

const walkSection = explain(
  ['Che cosa fa una partita alla pari lunga tanti sistemi?', 'What does an even game over many systems do?'],
  { pieces: blocks(2), data: walkFacts },
  tell([
    'Con Rademacher l\'attaccante e il difensore giocano alla pari: a ogni sistema +1 o -1. Ci si aspetterebbe un vantaggio che passa spesso dall\'uno all\'altro.',
    'With Rademacher attacker and defender play evenly: at every system +1 or -1. One would expect the lead to change hands often.',
  ]),
  pick(
    (c) => [`Su ${c.F.int(WALK_N)} sistemi, quanti attaccanti restano dalla stessa parte per più del ${c.F.int(100 * SIDE)}% del tempo?`, `Over ${c.F.int(WALK_N)} systems, how many attackers stay on the same side for more than ${c.F.int(100 * SIDE)}% of the time?`],
    [
      [['Circa 4 su 10', 'About 4 in 10'], true, (c) => [`Il ${percent(c, c.data.oneSide)}: è la legge dell'arcoseno. Una quota uniforme darebbe il ${c.F.int(100 * c.data.uniform)}%.`, `${percent(c, c.data.oneSide)}: it is the arcsine law. A uniform share would give ${c.F.int(100 * c.data.uniform)}%.`]],
      [['Quasi nessuno', 'Almost none'], false, ['È l\'intuizione comune, ed è sbagliata: i vantaggi lunghi sono la norma.', 'It is the common intuition, and it is wrong: long leads are the rule.']],
      [['Circa 1 su 10', 'About 1 in 10'], false, ['Molti di più: la quota di tempo in vantaggio ha la forma di una U, con il peso agli estremi.', 'Many more: the share of time in the lead has the shape of a U, with the weight at the ends.']],
    ],
    { hide: ['b0', 'b1'] },
  ),
  light('b0', (c) => [
    `Quattro fatti: il cammino torna in zero di rado (in media ${c.F.num(c.data.returns, 1)} volte su ${c.F.int(WALK_N)} passi), il massimo arriva a circa √n, i vantaggi sono lunghi, e ogni traiettoria esce dalla fascia ±2σ√n infinite volte.`,
    `Four facts: the walk rarely returns to zero (${c.F.num(c.data.returns, 1)} times in ${c.F.int(WALK_N)} steps on average), the maximum reaches about √n, leads are long, and every path leaves the band ±2σ√n infinitely often.`,
  ]),
  light('b1', [
    'Una partita a media zero non resta in equilibrio lungo la strada: i vantaggi sono lunghi, i pareggi rari, e il momento migliore è tipicamente √n avanti.',
    'A game with mean zero does not stay balanced along the way: leads are long, ties rare, and the best moment is typically √n ahead.',
  ]),
  so([
    'Non resta in equilibrio: chi passa in vantaggio tende a restarci a lungo, anche se in media nessuno è avanti.',
    'It does not stay balanced: whoever takes the lead tends to keep it for long, even though on average nobody is ahead.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 Molti attaccanti: estremi e copertura
// ---------------------------------------------------------------------------

/** The extremes of many attackers, from the exact law of S_n for Bernoulli on the page's n: the best of b standardized scores, and the chance of one beyond 3 standard deviations. */
const SIGMAS = 3;
const TARGET = 0.95;
const extremes = once(() => {
  const law = hw.exactLaw('bernoulli', P, hw.DEFAULT_N);
  const mom = momentsOf('bernoulli');
  const centre = hw.DEFAULT_N * mom.mu;
  const scale = mom.sigma * Math.sqrt(hw.DEFAULT_N);
  let beyond = 0;
  for (let k = 0; k < law.pmf.length; k++) if (k > centre + SIGMAS * scale) beyond += law.pmf[k];
  const best = (b) => (hw.expectedMaxDiscrete(law, b) - centre) / scale;
  return {
    beyond,
    best: [10, 100, 1000].map(best),
    some: (b) => 1 - (1 - beyond) ** b,
    reached: (b) => 1 - (1 - P) ** b,
    need: Math.ceil(Math.log(1 - TARGET) / Math.log(1 - P)),
  };
});

const attackersSection = explain(
  ['Che cosa cambia con tanti attaccanti?', 'What changes with many attackers?'],
  { pieces: blocks(4), data: extremes },
  light('b0', (c) => [
    `Il numero di attaccanti non cambia la legge di ciascuno; cambia quanto è estremo il migliore. Il migliore di 10, 100 e 1.000 sta ${c.data.best.map((v) => c.F.num(v, 2)).join(', ')} deviazioni standard sopra la media.`,
    `The number of attackers does not change the law of each; it changes how extreme the best one is. The best of 10, 100 and 1,000 lies ${c.data.best.map((v) => c.F.num(v, 2)).join(', ')} standard deviations above the mean.`,
  ]),
  pick(
    ['Superare la media di 3 deviazioni standard: per almeno uno di 1.000 attaccanti è...', 'Beating the mean by 3 standard deviations: for at least one of 1,000 attackers it is...'],
    [
      [['Probabile', 'Likely'], true, (c) => [`Probabilità ${c.F.num(c.data.some(1000), 3)}: per uno solo è ${c.F.num(c.data.beyond, 4)}, ma su 1.000 tentativi capita quasi sempre.`, `Probability ${c.F.num(c.data.some(1000), 3)}: for one alone it is ${c.F.num(c.data.beyond, 4)}, but over 1,000 tries it nearly always happens.`]],
      [['Raro come per uno solo', 'As rare as for one alone'], false, ['Ogni attaccante è un tentativo in più: la probabilità che almeno uno ci riesca cresce con il loro numero.', 'Every attacker is one more try: the chance that at least one succeeds grows with their number.']],
      [['Certo', 'Certain'], false, ['Molto probabile, non certo: resta (1 - q)^1.000 di non vederlo.', 'Very likely, not certain: (1 - q)^1,000 of not seeing it remains.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `Un sistema resiste a b attaccanti con probabilità (1 - p)^b: con p = ${c.F.num(P, 1)}, 5 attaccanti raggiungono il ${percent(c, c.data.reached(5))} dei sistemi, e ${c.F.int(c.data.need)} bastano per il ${c.F.int(100 * TARGET)}%.`,
    `A system resists b attackers with probability (1 - p)^b: with p = ${c.F.num(P, 1)}, 5 attackers reach ${percent(c, c.data.reached(5))} of the systems, and ${c.F.int(c.data.need)} are enough for ${c.F.int(100 * TARGET)}%.`,
  ]),
  light('b3', [
    'Il punteggio di tutti è una somma di mn incrementi: valgono gli stessi teoremi. Anche per colonne: gli attaccanti che penetrano un sistema sono binomiali.',
    'The score of all of them is a sum of mn increments: the same theorems hold. Also by columns: the attackers that break into a system are binomial.',
  ]),
  so([
    'Il migliore di molti è più estremo, e i sistemi raggiunti salgono in fretta: un estremo fra tanti non dice che quell\'attaccante sia più bravo.',
    'The best of many is more extreme, and the systems reached rise fast: an extreme among many does not say that attacker is better.',
  ]),
);

const ATTACKERS_B = Object.freeze([1, 5, 14, 100, 1000]);

const attackersFigure = (c) => {
  const e = extremes();
  const b = c.params.b;
  const log = Math.log10;
  const grid = Array.from({ length: 61 }, (_, i) => 10 ** ((3 * i) / 60));
  return {
    x0: 0,
    x1: 3,
    y0: 0,
    y1: 1.05,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 0.5, 1],
    xFormat: powerOfTen(c),
    yFormat: (v) => c.F.num(v, 1),
    xName: inLang(c, ['attaccanti', 'attackers']),
    lines: [
      { a: TARGET, b: 0, along: 'x', color: 6, width: 1, dashed: true },
      { a: log(b), b: 0, along: 'y', color: 6, width: 1, dashed: true },
    ],
    curves: [
      { points: grid.map((v) => [log(v), e.reached(v)]), color: 0, width: 2, part: 'coverage' },
      { points: grid.map((v) => [log(v), e.some(v)]), color: 1, width: 2, part: 'extreme' },
    ],
    markers: [
      { x: log(b), y: e.reached(b), color: 0, radius: 5, part: 'coverage', say: () => percent(c, e.reached(b)) },
      { x: log(b), y: e.some(b), color: 1, radius: 5, part: 'extreme', say: () => c.F.num(e.some(b), 3) },
    ],
  };
};

const attackersFormula = explain(
  ['Che cosa succede quando gli attaccanti sono tanti?', 'What happens when there are many attackers?'],
  {
    pieces: { extreme: { line: 0 }, coverage: { line: 1 }, aggregate: { line: 2 } },
    params: { b: ATTACKERS_B[1] },
    controls: (c) => [slider('b', ATTACKERS_B, (v, F) => [`Attaccanti: b = ${F.int(v)}`, `Attackers: b = ${F.int(v)}`])(c)],
    data: (p) => ({ b: p.b, ...extremes() }),
    figure: attackersFigure,
    label: ['Al crescere degli attaccanti, la probabilità che almeno uno superi 3 deviazioni standard e la quota di sistemi raggiunti', 'As the attackers grow, the chance that at least one beats 3 standard deviations and the share of systems reached'],
  },
  tell([
    'Al crescere del numero b di attaccanti, su un asse logaritmico: in rosso la probabilità che almeno uno superi la media di 3 deviazioni standard, in blu la quota di sistemi raggiunti.',
    'As the number b of attackers grows, on a logarithmic axis: in red the chance that at least one beats the mean by 3 standard deviations, in blue the share of systems reached.',
  ]),
  light('extreme', (c) => [
    `Per uno solo superare 3 deviazioni standard ha probabilità q = ${c.F.num(c.data.beyond, 4)}. Per almeno uno di b è 1 - (1 - q)^b: con b grande diventa probabile.`,
    `For one alone beating 3 standard deviations has probability q = ${c.F.num(c.data.beyond, 4)}. For at least one of b it is 1 - (1 - q)^b: with large b it becomes likely.`,
  ]),
  light('coverage', (c) => [
    `Un sistema resiste a b attaccanti con probabilità (1 - p)^b: con p = ${c.F.num(P, 1)} la quota di sistemi raggiunti sale in fretta. Con b = ${c.F.int(c.data.b)} è il ${percent(c, c.data.reached(c.data.b))}.`,
    `A system resists b attackers with probability (1 - p)^b: with p = ${c.F.num(P, 1)} the share of systems reached rises fast. With b = ${c.F.int(c.data.b)} it is ${percent(c, c.data.reached(c.data.b))}.`,
  ]),
  pick(
    (c) => [`Quanti attaccanti bastano per raggiungere il ${c.F.int(100 * TARGET)}% dei sistemi?`, `How many attackers are enough to reach ${c.F.int(100 * TARGET)}% of the systems?`],
    [
      [(c) => [c.F.int(c.data.need), c.F.int(c.data.need)], true, (c) => [`1 - (1 - p)^${c.F.int(c.data.need)} = ${c.F.num(c.data.reached(c.data.need), 3)}: è il primo b oltre la tratteggiata.`, `1 - (1 - p)^${c.F.int(c.data.need)} = ${c.F.num(c.data.reached(c.data.need), 3)}: it is the first b past the dashed line.`]],
      [['5', '5'], false, (c) => [`Con 5 si arriva al ${percent(c, c.data.reached(5))}: non basta.`, `With 5 it gets to ${percent(c, c.data.reached(5))}: not enough.`]],
      [['100', '100'], false, ['Molti meno: la quota sale in fretta, perché ogni attaccante in più trova sistemi nuovi.', 'Far fewer: the share rises fast, because every extra attacker finds new systems.']],
    ],
  ),
  move('b', (p) => p.b >= ATTACKERS_B.at(-1), (c) => [`Portate gli attaccanti a b = ${c.F.int(ATTACKERS_B.at(-1))}.`, `Bring the attackers to b = ${c.F.int(ATTACKERS_B.at(-1))}.`], {
    after: (c) => [
      `Con ${c.F.int(c.data.b)} attaccanti almeno uno supera le 3 deviazioni standard con probabilità ${c.F.num(c.data.some(c.data.b), 3)}: il migliore di tanti non è per forza bravo.`,
      `With ${c.F.int(c.data.b)} attackers at least one beats 3 standard deviations with probability ${c.F.num(c.data.some(c.data.b), 3)}: the best of many is not necessarily good.`,
    ],
  }),
  light('aggregate', [
    'Il punteggio di tutti insieme è una somma di mn incrementi: media mnμ e varianza mnσ², e valgono gli stessi teoremi.',
    'The score of all of them together is a sum of mn increments: mean mnμ and variance mnσ², and the same theorems hold.',
  ]),
  so([
    'Gli eventi rari diventano probabili e i sistemi raggiunti salgono in fretta; il totale resta una somma, con le stesse leggi.',
    'Rare events become likely and the systems reached rise fast; the total stays a sum, with the same laws.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.10 Monte Carlo e la scelta di m
// ---------------------------------------------------------------------------

const monteCarloFacts = once(() => ({
  wilson: hw.wilsonInterval(0, hw.DEFAULT_M)[1],
  ks: hw.KS_MEAN / Math.sqrt(hw.DEFAULT_M),
}));

const monteCarloSection = explain(
  ['Quanti attaccanti servono alla simulazione?', 'How many attackers does the simulation need?'],
  { pieces: blocks(3), data: monteCarloFacts },
  light('b0', (c) => [
    `Una probabilità P stimata con m attaccanti ha errore standard √(P(1 - P)/m): per vedere un evento raro serve m molto più grande di 1/P. Con m = ${c.F.int(hw.DEFAULT_M)} e nessun caso, Wilson dà al massimo ${c.F.sig(c.data.wilson, 1)}.`,
    `A probability P estimated with m attackers has standard error √(P(1 - P)/m): to see a rare event m must be much larger than 1/P. With m = ${c.F.int(hw.DEFAULT_M)} and no case, Wilson gives at most ${c.F.sig(c.data.wilson, 1)}.`,
  ]),
  pick(
    (c) => [`Con m = ${c.F.int(hw.DEFAULT_M)}, quale distanza di Kolmogorov-Smirnov si riesce a vedere?`, `With m = ${c.F.int(hw.DEFAULT_M)}, which Kolmogorov-Smirnov distance can be seen?`],
    [
      [(c) => [`Più di circa ${c.F.num(c.data.ks, 3)}`, `More than about ${c.F.num(c.data.ks, 3)}`], true, ['Se le due leggi sono uguali la distanza vale già in media 0,87/√m: una differenza più piccola si confonde con il caso.', 'When the two laws are equal the distance is already 0.87/√m on average: a smaller difference blends in with chance.']],
      [['Qualunque, anche 0,001', 'Any, even 0.001'], false, ['Per vedere una differenza d servono circa (1/d)² osservazioni: per 0,001, un milione.', 'To see a difference d about (1/d)² observations are needed: for 0.001, a million.']],
      [['Solo più di 0,5', 'Only more than 0.5'], false, ['Molto meno: con migliaia di osservazioni si vedono distanze dell\'ordine dell\'1%.', 'Much less: with thousands of observations distances of about 1% show up.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Se le leggi sono uguali la distanza su m osservazioni vale in media circa 0,87/√m: per vedere una differenza d servono circa (1/d)² osservazioni.',
    'When the laws are equal the distance on m observations is about 0.87/√m on average: to see a difference d about (1/d)² observations are needed.',
  ]),
  light('b2', [
    'Con molti test al 5% ci si aspetta un falso rifiuto ogni venti. La correzione di Holm alza l\'asticella, e il rifiuto per caso di Jarque-Bera non sopravvive.',
    'With many tests at 5% one false rejection in twenty is expected. Holm\'s correction raises the bar, and the chance rejection of Jarque-Bera does not survive.',
  ]),
  so([
    'Tanti da vedere quello che si cerca: m molto più grande di 1/P per una probabilità P, e circa (1/d)² per una distanza d.',
    'Enough to see what is looked for: m much larger than 1/P for a probability P, and about (1/d)² for a distance d.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.11 I test statistici usati
// ---------------------------------------------------------------------------

const testsSection = explain(
  ['Come si controlla che la simulazione dica il vero?', 'How is it checked that the simulation tells the truth?'],
  { pieces: blocks(2) },
  light('b0', [
    'Sei famiglie di test: media, varianza, adattamento alla legge binomiale esatta, indipendenza dei passi consecutivi, normalità e la legge dell\'arcoseno.',
    'Six families of tests: mean, variance, fit to the exact binomial law, independence of consecutive steps, normality and the arcsine law.',
  ]),
  pick(
    ['A n = 10 la legge di Rademacher è a gradini. Un test di normalità deve...', 'At n = 10 the Rademacher law is a staircase. A normality test should...'],
    [
      [['Rifiutare', 'Reject'], true, ['L\'ipotesi è falsa di proposito: a n = 10 la somma non è ancora normale, e il test se ne accorge.', 'The hypothesis is false on purpose: at n = 10 the sum is not normal yet, and the test notices.']],
      [['Accettare', 'Accept'], false, ['Accettare vorrebbe dire che il test non vede i gradini: con migliaia di attaccanti li vede.', 'Accepting would mean the test does not see the steps: with thousands of attackers it does.']],
      [['Non si può dire', 'It cannot be said'], false, ['Si può, e la pagina lo calcola prima: confronta la distanza esatta con il valore critico.', 'It can, and the page computes it beforehand: it compares the exact distance with the critical value.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Due ipotesi sono false di proposito, e vengono rifiutate. La pagina calcola prima se un test dovrebbe rifiutare: un rifiuto atteso non sorprende, uno inatteso sì.',
    'Two hypotheses are false on purpose, and they are rejected. The page computes beforehand whether a test should reject: an expected rejection is no surprise, an unexpected one is.',
  ]),
  so([
    'Con test che conoscono la risposta esatta: accettano dove la teoria è vera e rifiutano dove è falsa di proposito.',
    'With tests that know the exact answer: they accept where the theory holds and reject where it is false on purpose.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.12 Il generatore
// ---------------------------------------------------------------------------

/** The most numbers a simulation can draw: the largest n and m of the page, for the two models. */
const MOST_DRAWS = hw.LIMITS.n[1] * hw.LIMITS.m[1] * hw.MODELS.length;
const drawsText = () => {
  const power = Math.floor(Math.log10(MOST_DRAWS));
  return `${Math.round(MOST_DRAWS / 10 ** power)} × 10^${power}`;
};

const generatorSection = explain(
  ['Perché serve un generatore così lungo?', 'Why is such a long generator needed?'],
  { pieces: blocks(2) },
  tell([
    `Una simulazione estrae fino a ${drawsText()} numeri casuali, e ogni attaccante ha un suo flusso: la sua traiettoria non dipende da quanti sistemi o attaccanti ci sono.`,
    `A simulation draws up to ${drawsText()} random numbers, and every attacker has a stream of their own: their path does not depend on how many systems or attackers there are.`,
  ]),
  pick(
    ['Perché non basta un generatore con periodo 2^32?', 'Why is a generator with period 2^32 not enough?'],
    [
      [['I flussi si sovrapporrebbero', 'The streams would overlap'], true, ['2^32 sono circa 4 × 10^9 numeri: con migliaia di flussi lunghi, quelli di attaccanti diversi finirebbero per ripetersi.', '2^32 is about 4 × 10^9 numbers: with thousands of long streams, those of different attackers would end up repeating.']],
      [['È troppo lento', 'It is too slow'], false, ['La velocità non c\'entra: conta che i flussi non si sovrappongano.', 'Speed is not the point: what matters is that the streams do not overlap.']],
      [['Non è casuale', 'It is not random'], false, ['Può essere buono, ma è corto: i flussi di attaccanti diversi si sovrapporrebbero.', 'It can be good, but it is short: the streams of different attackers would overlap.']],
    ],
    { hide: 'b0' },
  ),
  light('b0', [
    'xoshiro128** ha periodo 2^128 - 1 e supera BigCrush; i suoi stati partono da SplitMix64. Così l\'animazione mostra gli stessi attaccanti della statistica.',
    'xoshiro128** has period 2^128 - 1 and passes BigCrush; its states start from SplitMix64. So the animation shows the same attackers as the statistics.',
  ]),
  light('b1', [
    'Il codice è verificato contro il C di riferimento dei due generatori, le funzioni speciali contro SciPy, e i test sugli incrementi controllano che la tabella sia i.i.d.',
    'The code is checked against the reference C of the two generators, the special functions against SciPy, and the tests on the increments check that the table is i.i.d.',
  ]),
  so([
    'Perché ogni attaccante ha un flusso suo e lungo: con un periodo corto i flussi si sovrapporrebbero, e gli attaccanti non sarebbero più indipendenti.',
    'Because every attacker has a long stream of their own: with a short period the streams would overlap, and the attackers would no longer be independent.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-model': modelSection,
  'th-model/formula-1': modelFormula,
  'th-sums': sumsSection,
  'th-sums/table-1': sumsTable,
  'th-modes': modesSection,
  'th-lln': llnSection,
  'th-lln/formula-1': llnFormula,
  'th-variance': varianceSection,
  'th-clt': cltSection,
  'th-clt/formula-1': cltFormula,
  'th-speed': speedSection,
  'th-speed/formula-1': speedFormula,
  'th-walk': walkSection,
  'th-attackers': attackersSection,
  'th-attackers/formula-1': attackersFormula,
  'th-montecarlo': monteCarloSection,
  'th-tests': testsSection,
  'th-generator': generatorSection,
});

export default GUIDES;
