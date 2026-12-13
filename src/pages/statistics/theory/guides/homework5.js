// src/pages/statistics/theory/guides/homework5.js
// Le guide della teoria dell'Homework #5, per chi non conosce la statistica:
// di ogni sezione e riquadro di formule la domanda a cui risponde, e pochi
// passi con parole di tutti i giorni (chartkit/kitSteps.js, explain). La
// chiave e' il posto del testo: 'sezione' e 'sezione/formula-1', contati
// dentro la sezione (TheoryPage.jsx). I pezzi di una formula si trovano dal
// loro testo, uguale nelle due lingue o scritto in tutte e due; quelli di una
// sezione dai blocchi. I piccoli grafici disegnano quello che dice la
// formula, con le parti chiamate come i suoi pezzi, cosi' che si accendono
// insieme; i loro comandi esistono solo nella guida. I numeri vengono dalla
// libreria dell'homework, con le funzioni e i punti della pagina: nessuno e'
// scritto a mano. La pagina carica queste guide dopo di se' (Theory5.jsx).
import * as hw from '../../hw5/homework5.js';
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

/** A tick of a logarithmic axis of small numbers: 10^v. */
const tenTo = (v) => (v === 0 ? '1' : `10^${v}`);

/** An error, in words: 0 when the rounding is all that is left. */
const errorOf = (c, v) => (v < 1e-15 ? '0' : c.F.sig(v, 2));

/** The point where the page asks for Φ: 1.96, the 97.5% quantile. */
const Z = hw.CONVERGENCE_Z;

// ---------------------------------------------------------------------------
// 1.1 L'integrale di Riemann
// ---------------------------------------------------------------------------

const riemannSection = explain(
  ['Quando una funzione ha un integrale di Riemann?', 'When does a function have a Riemann integral?'],
  { pieces: blocks(3) },
  light('b0', [
    'Riemann divide l\'asse x in strisce e somma il valore di f per la larghezza. Darboux usa il minimo e il massimo di f in ogni striscia: le somme inferiore e superiore.',
    'Riemann cuts the x axis into strips and adds the value of f times the width. Darboux uses the minimum and the maximum of f on each strip: the lower and upper sums.',
  ]),
  pick(
    ['1/√x su [0, 1]: è integrabile secondo Riemann?', '1/√x on [0, 1]: is it Riemann integrable?'],
    [
      [['No: è illimitata', 'No: it is unbounded'], true, ['Il suo integrale, 2, esiste solo come limite improprio di ∫_ε^1: la somma superiore della prima striscia è infinita.', 'Its integral, 2, exists only as the improper limit of ∫_ε^1: the upper sum of the first strip is infinite.']],
      [['Sì, e vale 2', 'Yes, and it is 2'], false, ['2 è l\'integrale improprio. Riemann vuole f limitata, e in 0 la funzione va all\'infinito.', '2 is the improper integral. Riemann wants f bounded, and at 0 the function goes to infinity.']],
      [['Solo con tante strisce', 'Only with many strips'], false, ['Non dipende dalle strisce: la prima contiene sempre 0, dove f non è limitata.', 'It does not depend on the strips: the first always contains 0, where f is unbounded.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Il criterio di Lebesgue: f limitata e continua quasi ovunque. I gradini e sin(1/x) passano, 1/√x no. Per una funzione monotona U - L = (f(b) - f(a)) h, esattamente.',
    'Lebesgue\'s criterion: f bounded and continuous almost everywhere. The steps and sin(1/x) pass, 1/√x does not. For a monotone function U - L = (f(b) - f(a)) h, exactly.',
  ]),
  so([
    'Quando le somme inferiore e superiore si stringono sullo stesso numero: per f limitata, con le discontinuità in un insieme di misura zero.',
    'When the lower and upper sums close in on the same number: for f bounded, with its discontinuities in a set of measure zero.',
  ]),
);

/** x² on [0, 1] with n strips: its Darboux sums, lower and upper. */
const SQUARE = hw.FUNCTION_DEFS.square;
const STRIPS = Object.freeze([4, 8, 16, 32]);
const squareLine = once(() => along(SQUARE.f, SQUARE.a, SQUARE.b, 100));

const darboux = byKey((n) => {
  const s = hw.riemannSums(SQUARE.f, SQUARE.a, SQUARE.b, n);
  return { n, strips: s.strips, lower: s.lower, upper: s.upper, gap: s.upper - s.lower, exact: SQUARE.exact };
});

const darbouxFigure = (c) => ({
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 1.12,
  xTicks: [0, 0.5, 1],
  yTicks: [0, 0.5, 1],
  cells: [
    ...c.data.strips.map((s) => ({ x0: s.x0, x1: s.x1, y0: 0, y1: s.upper, color: 1, alpha: 0.22, part: 'upper', say: () => `M_i = ${c.F.num(s.upper, 3)}` })),
    ...c.data.strips.map((s) => ({ x0: s.x0, x1: s.x1, y0: 0, y1: s.lower, color: 0, alpha: 0.6, part: 'lower', say: () => `m_i = ${c.F.num(s.lower, 3)}` })),
  ],
  curves: [{ points: squareLine(), color: 6, width: 2 }],
});

const riemannFormula = explain(
  ['Come si chiude l\'area sotto x² fra due somme?', 'How is the area under x² trapped between two sums?'],
  {
    pieces: {
      lower: { line: 0, text: 'L(P) = Σ m_i Δx_i' },
      upper: { line: 0, text: 'U(P) = Σ M_i Δx_i' },
      criterion: { line: 1 },
    },
    params: { n: STRIPS[0] },
    controls: (c) => [slider('n', STRIPS, (v, F) => [`Strisce: ${F.int(v)}`, `Strips: ${F.int(v)}`])(c)],
    data: (p) => darboux(p.n),
    figure: darbouxFigure,
    label: ['La curva x² su [0, 1] con le somme di Darboux: le barre del minimo sotto la curva, quelle del massimo che la coprono', 'The curve x² on [0, 1] with the Darboux sums: the bars of the minimum under the curve, those of the maximum covering it'],
  },
  tell((c) => [
    `La curva è x² su [0, 1], divisa in ${c.F.int(c.data.n)} strisce. Le barre blu stanno sotto la curva, quelle rosse chiare la coprono.`,
    `The curve is x² on [0, 1], cut into ${c.F.int(c.data.n)} strips. The blue bars lie under the curve, the light red ones cover it.`,
  ]),
  light('lower', (c) => [
    `La somma inferiore L(P) usa in ogni striscia il minimo m_i di f, per la larghezza: qui ${c.F.num(c.data.lower, 4)}.`,
    `The lower sum L(P) uses on each strip the minimum m_i of f, times the width: here ${c.F.num(c.data.lower, 4)}.`,
  ]),
  light('upper', (c) => [
    `La superiore U(P) usa il massimo M_i: ${c.F.num(c.data.upper, 4)}. L'area vera, 1/3, sta in mezzo.`,
    `The upper sum U(P) uses the maximum M_i: ${c.F.num(c.data.upper, 4)}. The true area, 1/3, lies in between.`,
  ]),
  pick(
    ['Raddoppiando le strisce, che cosa fa U - L?', 'Doubling the strips, what does U - L do?'],
    [
      [['Si dimezza', 'It halves'], true, ['x² cresce su [0, 1], quindi U - L = (f(1) - f(0)) h = h: con il doppio delle strisce, metà della distanza.', 'x² increases on [0, 1], so U - L = (f(1) - f(0)) h = h: with twice the strips, half the gap.']],
      [['Resta uguale', 'It stays the same'], false, ['No: strisce più strette stringono la curva fra le barre.', 'No: narrower strips squeeze the curve between the bars.']],
      [['Si divide per quattro', 'It is divided by four'], false, ['Quello è l\'errore dei punti medi. U - L va come h, e si dimezza.', 'That is the error of the midpoints. U - L goes like h, and halves.']],
    ],
  ),
  move('n', (p) => p.n >= STRIPS.at(-1), (c) => [`Portate le strisce a ${c.F.int(STRIPS.at(-1))}.`, `Bring the strips to ${c.F.int(STRIPS.at(-1))}.`], {
    after: (c) => [
      `Con ${c.F.int(c.data.n)} strisce U - L = 1/${c.F.int(c.data.n)} = ${c.F.num(c.data.gap, 4)}: le due somme si stringono intorno a 1/3.`,
      `With ${c.F.int(c.data.n)} strips U - L = 1/${c.F.int(c.data.n)} = ${c.F.num(c.data.gap, 4)}: the two sums close in around 1/3.`,
    ],
  }),
  light('criterion', [
    'f è integrabile quando, con partizioni sempre più fini, U - L si rende piccola quanto si vuole: l\'estremo inferiore delle differenze è 0.',
    'f is integrable when, with ever finer partitions, U - L can be made as small as one likes: the infimum of the differences is 0.',
  ]),
  so([
    'Fra le barre del minimo e quelle del massimo: quando la loro differenza va a zero, l\'integrale è il numero comune.',
    'Between the bars of the minimum and those of the maximum: when their difference goes to zero, the integral is the common number.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 L'integrale di Lebesgue
// ---------------------------------------------------------------------------

const lebesgueSection = explain(
  ['Che cosa cambia dividendo i valori invece dell\'asse x?', 'What changes by cutting the values instead of the x axis?'],
  { pieces: blocks(5) },
  light('b0', [
    'Lebesgue divide i valori: per ogni livello misura quanto è lungo l\'insieme dove f lo supera. Gli serve una misura per insiemi più generali degli intervalli.',
    'Lebesgue cuts the values: for every level he measures how long the set where f exceeds it is. He needs a measure for sets more general than intervals.',
  ]),
  pick(
    ['Dirichlet, 1 sui razionali e 0 altrove: integrale di Lebesgue?', 'Dirichlet, 1 on the rationals and 0 elsewhere: Lebesgue integral?'],
    [
      [['0', '0'], true, ['I razionali sono numerabili: si coprono con intervalli lunghi in tutto quanto poco si vuole, e hanno misura 0.', 'The rationals are countable: they are covered by intervals as short in total as one likes, and have measure 0.']],
      [['1', '1'], false, ['I razionali sono densi ma numerabili, e hanno misura 0: l\'integrale è 0.', 'The rationals are dense but countable, and have measure 0: the integral is 0.']],
      [['Non esiste', 'It does not exist'], false, ['Non esiste quello di Riemann, con L = 0 e U = 1; quello di Lebesgue sì, e vale 0.', 'Riemann\'s does not exist, with L = 0 and U = 1; Lebesgue\'s does, and it is 0.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'La distanza U_K - L_K non dipende da quanto f è irregolare lungo x. Ogni funzione integrabile secondo Riemann lo è secondo Lebesgue, con lo stesso integrale.',
    'The gap U_K - L_K does not depend on how irregular f is along x. Every Riemann integrable function is Lebesgue integrable, with the same integral.',
  ]),
  light('b3', [
    'La forza vera di Lebesgue sono i limiti: convergenza monotona e dominata scambiano limite e integrale. Kolmogorov ci ha costruito la probabilità, E[X] = ∫ X dP.',
    'Lebesgue\'s real strength is limits: monotone and dominated convergence swap limit and integral. Kolmogorov built probability on it, E[X] = ∫ X dP.',
  ]),
  spot('b4', ['Toccate il paragrafo che confronta i due metodi al computer.', 'Tap the paragraph that compares the two methods on a computer.'], {
    after: [
      'Questo: come metodo numerico Lebesgue non è più veloce. Riemann vince sulle funzioni lisce, Lebesgue sui gradini, su |x - 0,5|, su 1/√x e su sin(1/x).',
      'This one: as a numerical method Lebesgue is not faster. Riemann wins on smooth functions, Lebesgue on the steps, on |x - 0.5|, on 1/√x and on sin(1/x).',
    ],
  }),
  so([
    'Si misura, livello per livello, dove f supera il valore: si integrano più funzioni, e limiti e integrali si scambiano senza paura.',
    'One measures, level by level, where f exceeds the value: more functions can be integrated, and limits and integrals swap safely.',
  ]),
);

/** sin x on [0, π] with K levels: the level sets E_k and the Lebesgue sums. */
const SINE = hw.FUNCTION_DEFS.sine;
const LEVEL_COUNTS = Object.freeze([2, 4, 8, 16]);
const sineLine = once(() => along(SINE.f, SINE.a, SINE.b, 120));

const layers = byKey((K) => {
  const s = hw.lebesgueSums(SINE.f, SINE.a, SINE.b, K, { collect: true });
  const whole = [[SINE.a, SINE.b]];
  const rows = s.levels.slice(1).map((top, i) => ({ low: s.levels[i], top, inside: s.sets[i], outer: i ? s.sets[i - 1] : whole, size: s.measures[i + 1] }));
  return { K, rows, lower: s.lower, upper: s.upper, gap: s.upper - s.lower, exact: SINE.exact };
});

const layerFigure = (c) => ({
  x0: 0,
  x1: Math.PI,
  y0: 0,
  y1: 1.12,
  xTicks: [0, Math.PI / 2, Math.PI],
  yTicks: [0, 0.5, 1],
  xFormat: (v) => ['0', 'π/2', 'π'][Math.round((2 * v) / Math.PI)] ?? '',
  cells: [
    ...c.data.rows.flatMap((r) => r.outer.map(([s, e]) => ({ x0: s, x1: e, y0: r.low, y1: r.top, color: 1, alpha: 0.22, part: 'upper' }))),
    ...c.data.rows.flatMap((r) => r.inside.map(([s, e]) => ({ x0: s, x1: e, y0: r.low, y1: r.top, color: 0, alpha: 0.6, part: 'lower', say: () => `μ(E_k) = ${c.F.num(r.size, 3)}` }))),
  ],
  curves: [{ points: sineLine(), color: 6, width: 2 }],
});

const lebesgueFormula = explain(
  ['Come si integra tagliando a fette l\'altezza?', 'How does one integrate by slicing the height?'],
  {
    pieces: {
      sets: { line: 0, text: 'E_k = {x : f(x) ≥ y_k}' },
      lower: { line: 1, text: 'L_K = m (b - a) + Σ_(k=1)^K (y_k - y_(k-1)) μ(E_k)' },
      upper: { line: 1, text: 'U_K = m (b - a) + Σ (y_k - y_(k-1)) μ(E_(k-1))' },
      gap: { line: 2, text: 'U_K - L_K = (M - m)(b - a)/K' },
      cake: { line: 2, text: '∫ f dμ = ∫_0^∞ μ{f > y} dy' },
    },
    params: { K: LEVEL_COUNTS[1] },
    controls: (c) => [slider('K', LEVEL_COUNTS, (v, F) => [`Livelli: K = ${F.int(v)}`, `Levels: K = ${F.int(v)}`])(c)],
    data: (p) => layers(p.K),
    figure: layerFigure,
    label: ['La curva sin x su [0, π] tagliata in K fasce orizzontali: ogni fascia è lunga quanto l\'insieme dove la funzione supera il suo livello', 'The curve sin x on [0, π] cut into K horizontal bands: each band is as long as the set where the function exceeds its level'],
  },
  tell((c) => [
    `La curva è sin x su [0, π]. L'altezza è divisa in ${c.F.int(c.data.K)} livelli: ogni fascia orizzontale è lunga quanto l'insieme dove sin x supera il livello.`,
    `The curve is sin x on [0, π]. The height is cut into ${c.F.int(c.data.K)} levels: each horizontal band is as long as the set where sin x exceeds the level.`,
  ]),
  light(['sets', 'lower'], [
    'E_k è l\'insieme dove f supera il livello y_k: per sin x un intervallo, che si accorcia salendo. La sua lunghezza è la misura μ(E_k).',
    'E_k is the set where f exceeds the level y_k: for sin x an interval, which shrinks going up. Its length is the measure μ(E_k).',
  ]),
  light(['lower', 'upper'], (c) => [
    `L_K pesa ogni fascia con la misura di E_k, U_K con quella di E_(k-1), più larga: ${c.F.num(c.data.lower, 4)} e ${c.F.num(c.data.upper, 4)}, intorno all'integrale vero, 2.`,
    `L_K weighs each band with the measure of E_k, U_K with that of E_(k-1), wider: ${c.F.num(c.data.lower, 4)} and ${c.F.num(c.data.upper, 4)}, around the true integral, 2.`,
  ]),
  pick(
    ['Che cosa decide quanto U_K e L_K sono lontane?', 'What decides how far apart U_K and L_K are?'],
    [
      [['Solo K e l\'altezza M - m', 'Only K and the height M - m'], true, ['U_K - L_K = (M - m)(b - a)/K: non conta quanto f è irregolare lungo x, solo che i suoi insiemi di livello si misurino.', 'U_K - L_K = (M - m)(b - a)/K: how irregular f is along x does not matter, only that its level sets can be measured.']],
      [['Quanto f è liscia', 'How smooth f is'], false, ['Quello conta per Riemann. Per Lebesgue la distanza è (M - m)(b - a)/K, qualunque forma abbia f.', 'That matters for Riemann. For Lebesgue the gap is (M - m)(b - a)/K, whatever shape f has.']],
      [['Le strisce lungo x', 'The strips along x'], false, ['Lebesgue non divide l\'asse x: divide i valori in K livelli.', 'Lebesgue does not cut the x axis: he cuts the values into K levels.']],
    ],
  ),
  move('K', (p) => p.K >= LEVEL_COUNTS.at(-1), (c) => [`Portate i livelli a K = ${c.F.int(LEVEL_COUNTS.at(-1))}.`, `Bring the levels to K = ${c.F.int(LEVEL_COUNTS.at(-1))}.`], {
    after: (c) => [
      `Con K = ${c.F.int(c.data.K)} livelli U_K - L_K = π/${c.F.int(c.data.K)} = ${c.F.num(c.data.gap, 4)}: il doppio dei livelli, metà della distanza.`,
      `With K = ${c.F.int(c.data.K)} levels U_K - L_K = π/${c.F.int(c.data.K)} = ${c.F.num(c.data.gap, 4)}: twice the levels, half the gap.`,
    ],
  }),
  light('cake', [
    'Per f ≥ 0 l\'integrale è la torta a strati: si somma, livello per livello, la misura di dove f supera y. È la formula che regge le fasce.',
    'For f ≥ 0 the integral is the layer cake: one adds up, level by level, the measure of where f exceeds y. It is the formula behind the bands.',
  ]),
  so([
    'A fasce orizzontali, ognuna lunga quanto l\'insieme dove f supera il livello: la distanza fra le due somme dipende solo dal numero di livelli.',
    'In horizontal bands, each as long as the set where f exceeds the level: the gap between the two sums depends only on the number of levels.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 Riemann contro Lebesgue in pratica
// ---------------------------------------------------------------------------

const practiceNumbers = once(() => {
  const n = hw.COMPARE_N.at(-1);
  const riemann = Math.abs(hw.riemannSums(SQUARE.f, SQUARE.a, SQUARE.b, n).midpoint - SQUARE.exact);
  const lebesgue = Math.abs(hw.lebesgueSums(SQUARE.f, SQUARE.a, SQUARE.b, n).midpoint - SQUARE.exact);
  return { n, riemann, lebesgue, times: lebesgue / riemann };
});

const practiceSection = explain(
  ['Al computer, quale dei due conviene?', 'On a computer, which of the two pays off?'],
  { pieces: blocks(5), data: practiceNumbers },
  light('b0', [
    'Riemann al centro sbaglia di O(h²) sulle funzioni lisce, e di O(h) quando un salto cade dentro una striscia.',
    'Riemann at the midpoint errs by O(h²) on smooth functions, and by O(h) when a jump falls inside a strip.',
  ]),
  light('b1', [
    'L\'errore di Lebesgue dipende da G(y), la misura di dove f supera y: esatto se G è una retta, di ordine 1 se G salta, circa 1,5 dove f′ = 0.',
    'Lebesgue\'s error depends on G(y), the measure of where f exceeds y: exact if G is a straight line, of order 1 if G jumps, about 1.5 where f′ = 0.',
  ]),
  pick(
    (c) => [`x² con n = K = ${c.F.int(c.data.n)}: chi sbaglia meno?`, `x² with n = K = ${c.F.int(c.data.n)}: who errs less?`],
    [
      [['Riemann al centro', 'Riemann at the midpoint'], true, (c) => [`Riemann ${c.F.sig(c.data.riemann, 2)}, Lebesgue ${c.F.sig(c.data.lebesgue, 2)}: su una funzione liscia vince Riemann.`, `Riemann ${c.F.sig(c.data.riemann, 2)}, Lebesgue ${c.F.sig(c.data.lebesgue, 2)}: on a smooth function Riemann wins.`]],
      [['Lebesgue', 'Lebesgue'], false, (c) => [`No: Lebesgue sbaglia di ${c.F.sig(c.data.lebesgue, 2)}, Riemann di ${c.F.sig(c.data.riemann, 2)}. G(y) = 1 - √y ha una radice nel minimo.`, `No: Lebesgue errs by ${c.F.sig(c.data.lebesgue, 2)}, Riemann by ${c.F.sig(c.data.riemann, 2)}. G(y) = 1 - √y has a square root at the minimum.`]],
      [['Pari', 'A draw'], false, (c) => [`No: Riemann sbaglia circa ${c.F.int(Math.round(c.data.times))} volte meno.`, `No: Riemann errs about ${c.F.int(Math.round(c.data.times))} times less.`]],
    ],
    { hide: 'b3' },
  ),
  light('b3', [
    'Il costo: Riemann paga n valori di f, Lebesgue deve trovare le controimmagini, e per l\'1% chiede da decine a più di mille volte i valori di Riemann.',
    'The cost: Riemann pays n values of f, Lebesgue must find the preimages, and for 1% it asks from tens to more than a thousand times Riemann\'s values.',
  ]),
  so([
    'Riemann sulle funzioni lisce; Lebesgue sui gradini, e quando la misura degli insiemi di livello è nota o costa poco.',
    'Riemann on smooth functions; Lebesgue on the steps, and when the measure of the level sets is known or cheap.',
  ]),
);

/** Three functions of the page and their distribution function G(y) = μ{f ≥ y}, with the trapezoids of K = 4 levels on it. */
const SHAPES = Object.freeze(['vee', 'square', 'jump']);
const SHAPE_NAMES = Object.freeze([['|x - 0,5|', '|x - 0.5|'], ['x²', 'x²'], ['il gradino da 1 a 3', 'the step from 1 to 3']]);
const SHAPE_WHY = Object.freeze([
  ['G è una retta, e i trapezi sono esatti.', 'G is a straight line, and the trapezoids are exact.'],
  ['G = 1 - √y ha una radice nel minimo: lì la spezzata sbaglia di più.', 'G = 1 - √y has a square root at the minimum: there the broken line errs the most.'],
  ['G salta in y = 1: la spezzata taglia il salto, ed è l\'ordine 1.', 'G jumps at y = 1: the broken line cuts across the jump, and that is order 1.'],
]);
const TRAPEZOIDS = 4;

const distribution = byKey((shape) => {
  const d = hw.FUNCTION_DEFS[SHAPES[shape]];
  const grid = hw.sampleGrid(d.f, d.a, d.b);
  const s = hw.lebesgueSums(d.f, d.a, d.b, TRAPEZOIDS, { grid });
  const G = (y) => (y <= s.m ? d.b - d.a : hw.levelSet(grid, d.f, y).measure);
  return {
    shape,
    bottom: s.m,
    top: s.M,
    line: along(G, s.m, s.M, 160),
    knots: s.levels.map((y, k) => [y, s.measures[k]]),
    mean: s.midpoint,
    error: Math.abs(s.midpoint - d.exact),
    exact: d.exact,
  };
});

const distributionFigure = (c) => {
  const { bottom, top, line, knots } = c.data;
  return {
    x0: bottom,
    x1: top + 0.04 * (top - bottom),
    y0: 0,
    y1: 1.15,
    xTicks: hw.niceTicks(bottom, top, 5),
    yTicks: [0, 0.5, 1],
    xName: 'y',
    yName: 'G(y)',
    polygons: [
      { points: [[bottom, 0], ...line, [top, 0]], color: 0, alpha: 0.18, part: 'cake' },
      { points: [...line, ...[...knots].reverse()], color: 1, alpha: 0.35, part: 'trapezoids' },
    ],
    curves: [
      { points: line, color: 0, width: 2, part: 'distribution' },
      { points: knots, color: 1, width: 2, part: 'trapezoids' },
    ],
    points: [{ xs: knots.map(([y]) => y), ys: knots.map(([, g]) => g), color: 1, size: 4, part: 'trapezoids', say: (y, g) => `G(${c.F.num(y, 3)}) = ${c.F.num(g, 3)}` }],
  };
};

const practiceFormula = explain(
  ['Da che cosa dipende l\'errore di Lebesgue?', 'What does Lebesgue\'s error depend on?'],
  {
    pieces: {
      cake: { line: 0, text: '∫_a^b f = m (b - a) + ∫_m^M G(y) dy' },
      distribution: { line: 0, text: 'G(y) = μ{x : f(x) ≥ y}' },
      trapezoids: { line: 1 },
    },
    params: { shape: 0 },
    controls: (c) => [slider('shape', [0, 1, 2], (v) => [`Funzione: ${SHAPE_NAMES[v][0]}`, `Function: ${SHAPE_NAMES[v][1]}`])(c)],
    data: (p) => distribution(p.shape),
    figure: distributionFigure,
    label: ['La funzione di distribuzione G(y), la misura di dove f supera y, e la spezzata dei trapezi sui livelli di Lebesgue', 'The distribution function G(y), the measure of where f exceeds y, and the broken line of the trapezoids on Lebesgue\'s levels'],
  },
  tell((c) => [
    `In orizzontale i valori y di ${inLang(c, SHAPE_NAMES[c.data.shape])}, in verticale G(y): quanto è lungo l'insieme dove f supera y. La spezzata rossa unisce G nei livelli.`,
    `Across, the values y of ${inLang(c, SHAPE_NAMES[c.data.shape])}, up, G(y): how long the set where f exceeds y is. The red broken line joins G at the levels.`,
  ]),
  light('distribution', [
    'G(y) misura dove f supera y: vale b - a al minimo di f e scende salendo verso il massimo. Ogni funzione ha la sua G.',
    'G(y) measures where f exceeds y: it is b - a at the minimum of f and goes down on the way to the maximum. Every function has its own G.',
  ]),
  light('cake', (c) => [
    `L'area sotto G, più m (b - a), è l'integrale: la torta a strati. Qui ${c.F.num(c.data.exact, 4)}.`,
    `The area under G, plus m (b - a), is the integral: the layer cake. Here ${c.F.num(c.data.exact, 4)}.`,
  ]),
  pick(
    ['Su |x - 0,5| Lebesgue è esatto. Perché?', 'On |x - 0.5| Lebesgue is exact. Why?'],
    [
      [['G è una retta', 'G is a straight line'], true, ['G(y) = 1 - 2y: la regola dei trapezi su una retta non sbaglia niente.', 'G(y) = 1 - 2y: the trapezoid rule on a straight line makes no error.']],
      [['f è liscia', 'f is smooth'], false, ['|x - 0,5| ha un angolo, non è liscia: conta solo la forma di G.', '|x - 0.5| has a corner, it is not smooth: only the shape of G matters.']],
      [['Per fortuna', 'By luck'], false, ['Non è fortuna: la media delle due somme è la regola dei trapezi su G, esatta sulle rette.', 'It is not luck: the mean of the two sums is the trapezoid rule on G, exact on straight lines.']],
    ],
  ),
  move('shape', (p) => p.shape === 1, ['Passate a x².', 'Switch to x².'], {
    after: (c) => [
      `${inLang(c, SHAPE_NAMES[c.data.shape])}: con ${c.F.int(TRAPEZOIDS)} livelli la media delle somme sbaglia di ${errorOf(c, c.data.error)}. ${inLang(c, SHAPE_WHY[c.data.shape])}`,
      `${inLang(c, SHAPE_NAMES[c.data.shape])}: with ${c.F.int(TRAPEZOIDS)} levels the mean of the sums errs by ${errorOf(c, c.data.error)}. ${inLang(c, SHAPE_WHY[c.data.shape])}`,
    ],
  }),
  light('trapezoids', [
    'La media delle somme inferiore e superiore di Lebesgue è proprio la regola dei trapezi su G: il suo errore è l\'area rossa fra la curva e la spezzata.',
    'The mean of Lebesgue\'s lower and upper sums is exactly the trapezoid rule on G: its error is the red area between the curve and the broken line.',
  ]),
  so([
    'Dalla forma di G: esatto se è una retta, ordine 1 se salta, circa 1,5 se ha una radice, come ai minimi e ai massimi di f.',
    'On the shape of G: exact if it is a straight line, order 1 if it jumps, about 1.5 if it has a square root, as at the minima and maxima of f.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 Le funzioni di Dirichlet e di Thomae
// ---------------------------------------------------------------------------

const pathological = once(() => {
  const rows = hw.pathologicalStudy().thomae;
  return { first: rows[0], last: rows.at(-1), order: hw.measuredOrder(rows.map((r) => r.n), rows.map((r) => r.upper)) };
});

const pathologicalSection = explain(
  ['Quali funzioni strane Riemann sa integrare?', 'Which strange functions can Riemann integrate?'],
  { pieces: blocks(3), data: pathological },
  light('b0', [
    'La funzione di Dirichlet vale 1 sui razionali e 0 sugli irrazionali: ogni striscia li contiene tutti e due, quindi L = 0 e U = 1. Riemann non la integra, Lebesgue sì: 0.',
    'The Dirichlet function is 1 on the rationals and 0 on the irrationals: every strip holds both, so L = 0 and U = 1. Riemann cannot integrate it, Lebesgue can: 0.',
  ]),
  pick(
    ['La funzione di Thomae, 1/q in p/q: integrabile secondo Riemann?', 'Thomae\'s function, 1/q at p/q: Riemann integrable?'],
    [
      [['Sì, e vale 0', 'Yes, and it is 0'], true, ['È discontinua in ogni razionale, ma i razionali hanno misura 0: per il criterio di Lebesgue l\'integrale di Riemann esiste.', 'It is discontinuous at every rational, but the rationals have measure 0: by Lebesgue\'s criterion the Riemann integral exists.']],
      [['No, come Dirichlet', 'No, like Dirichlet'], false, ['Dirichlet vale 1 su ogni razionale; Thomae vale 1/q, che si fa piccolo: le somme superiori vanno a 0.', 'Dirichlet is 1 on every rational; Thomae is 1/q, which gets small: the upper sums go to 0.']],
      [['Solo secondo Lebesgue', 'Only in Lebesgue\'s sense'], false, ['Esiste anche quello di Riemann: le discontinuità di Thomae sono numerabili, un insieme di misura 0.', 'Riemann\'s exists too: Thomae\'s discontinuities are countable, a set of measure 0.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', (c) => [
    `La somma superiore di Thomae scende da ${c.F.num(c.data.first.upper, 3)} con ${c.F.int(c.data.first.n)} strisce a ${c.F.num(c.data.last.upper, 4)} con ${c.F.int(c.data.last.n)}: ordine ${c.F.num(c.data.order, 2)}, piano, come 1/√n.`,
    `Thomae's upper sum falls from ${c.F.num(c.data.first.upper, 3)} with ${c.F.int(c.data.first.n)} strips to ${c.F.num(c.data.last.upper, 4)} with ${c.F.int(c.data.last.n)}: order ${c.F.num(c.data.order, 2)}, slowly, like 1/√n.`,
  ]),
  spot('b2', ['Toccate il paragrafo sul perché il computer non le sa valutare.', 'Tap the paragraph about why a computer cannot evaluate them.'], {
    after: [
      'Questo: ogni double è una frazione m/2^k, quindi la funzione di Dirichlet sui double vale sempre 1. La pagina le calcola con gli interi esatti.',
      'This one: every double is a fraction m/2^k, so the Dirichlet function on doubles is always 1. The page computes them with exact integers.',
    ],
  }),
  so([
    'Thomae sì, con integrale 0: le sue discontinuità sono numerabili. Dirichlet no: le somme restano a 0 e a 1, e serve Lebesgue.',
    'Thomae yes, with integral 0: its discontinuities are countable. Dirichlet no: the sums stay at 0 and 1, and Lebesgue is needed.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 Monte Carlo
// ---------------------------------------------------------------------------

const mcSection = explain(
  ['Come si integra tirando a caso?', 'How does one integrate by drawing at random?'],
  { pieces: blocks(2) },
  light('b0', [
    'Monte Carlo scrive l\'integrale come valore atteso, (b - a) E[f(U)] con U uniforme, e lo stima con la media di N valori a caso. L\'errore scende come 1/√N, in ogni dimensione.',
    'Monte Carlo writes the integral as an expected value, (b - a) E[f(U)] with U uniform, and estimates it with the mean of N random values. The error falls like 1/√N, in any dimension.',
  ]),
  pick(
    ['Con 1/√x, gli intervalli al 95% coprono il 95% delle volte?', 'With 1/√x, do the 95% intervals cover 95% of the time?'],
    [
      [['Meno: la varianza è infinita', 'Less: the variance is infinite'], true, ['E[f(U)²] = ∫ dx/x = ∞: le stime sono giuste in media, ma l\'errore standard stimato è troppo piccolo.', 'E[f(U)²] = ∫ dx/x = ∞: the estimates are right on average, but the estimated standard error is too small.']],
      [['Sì, come sempre', 'Yes, as always'], false, ['Il 95% vale con varianza finita. Per 1/√x la varianza è infinita, e la copertura scende.', 'The 95% holds with finite variance. For 1/√x the variance is infinite, and the coverage drops.']],
      [['Di più', 'More'], false, ['Meno: la varianza campionaria sottovaluta l\'incertezza, e gli intervalli sono troppo stretti.', 'Less: the sample variance underestimates the uncertainty, and the intervals are too narrow.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', (c) => [
    `La pagina lo misura su ${c.F.int(hw.DEFAULT_REPS)} ripetizioni: per 1/√x la copertura scende sotto il 95%, mentre per le cinque funzioni con varianza finita resta intorno al 95%.`,
    `The page measures it over ${c.F.int(hw.DEFAULT_REPS)} repetitions: for 1/√x the coverage drops below 95%, while for the five functions with finite variance it stays around 95%.`,
  ]),
  so([
    'Con la media di valori a caso: l\'errore scende come 1/√N in ogni dimensione, ma l\'intervallo vuole una varianza finita.',
    'With the mean of random values: the error falls like 1/√N in any dimension, but the interval needs a finite variance.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 La funzione di ripartizione della normale
// ---------------------------------------------------------------------------

const cdfSection = explain(
  ['Come si trova P(X ≤ x) per una normale?', 'How is P(X ≤ x) found for a normal?'],
  { pieces: blocks(3) },
  light('b0', [
    'X ~ N(μ, σ²) ha la densità a campana, e F(x) = P(X ≤ x) è l\'area a sinistra di x. Standardizzando, una sola funzione, Φ, serve per ogni normale.',
    'X ~ N(μ, σ²) has the bell-shaped density, and F(x) = P(X ≤ x) is the area to the left of x. After standardizing, a single function, Φ, serves every normal.',
  ]),
  pick(
    ['Φ ha una formula chiusa con funzioni elementari?', 'Has Φ a closed formula with elementary functions?'],
    [
      [['No', 'No'], true, ['Liouville (1835): la primitiva di e^(-t²) non è elementare. Φ va calcolata con un algoritmo.', 'Liouville (1835): the antiderivative of e^(-t²) is not elementary. Φ must be computed with an algorithm.']],
      [['Sì, con erf', 'Yes, with erf'], false, ['erf è solo un nome per lo stesso integrale: dare un nome non lo calcola.', 'erf is only a name for the same integral: naming it does not compute it.']],
      [['Sì, con una serie finita', 'Yes, with a finite series'], false, ['Le serie di Φ sono infinite: si fermano quando i termini non contano più.', 'The series of Φ are infinite: they stop when the terms no longer count.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Φ va calcolata. Le librerie usano approssimazioni razionali di erf; la pagina controlla le sue regole con un riferimento indipendente, la funzione gamma incompleta.',
    'Φ must be computed. Libraries use rational approximations of erf; the page checks its rules against an independent reference, the incomplete gamma function.',
  ]),
  so([
    'Integrando la campana da -∞ a x, dopo aver standardizzato: Φ((x - μ)/σ). Non ha una formula chiusa, e va calcolata.',
    'By integrating the bell from -∞ to x, after standardizing: Φ((x - μ)/σ). It has no closed formula, and must be computed.',
  ]),
);

/** The bell φ and its integral Φ on [-4, 4], and what they are at z. */
const CDF_POINTS = Object.freeze([-2, -1, 0, 1, Z]);
const SPAN = 4;
const bell = once(() => along(hw.phi, -SPAN, SPAN, 160));
const sCurve = once(() => along(hw.cdfOurs, -SPAN, SPAN, 160));

const cdfFacts = byKey((z) => ({ z, cdf: hw.cdfOurs(z), height: hw.phi(z), leftArea: along(hw.phi, -SPAN, z, 80), rightArea: along(hw.phi, z, SPAN, 80) }));

const cdfFigure = (c) => {
  const { z, cdf, height, leftArea, rightArea } = c.data;
  const run = 0.6;
  return {
    x0: -SPAN,
    x1: SPAN,
    y0: 0,
    y1: 1.08,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.5, 1],
    polygons: [
      { points: [[-SPAN, 0], ...leftArea, [z, 0]], color: 0, alpha: 0.35, part: 'integral' },
      { points: [[z, 0], ...rightArea, [SPAN, 0]], color: 1, alpha: 0.3, part: 'symmetry' },
    ],
    curves: [
      { points: bell(), color: 0, width: 2 },
      { points: sCurve(), color: 4, width: 2, part: 'cdf' },
    ],
    segments: [
      { list: [z - run, cdf - run * height, z + run, cdf + run * height], color: 2, part: 'derivative' },
      { list: [z, 0, z, height], color: 2, part: 'derivative' },
    ],
    markers: [{ x: z, y: cdf, color: 4, radius: 6, part: 'cdf', say: () => `Φ(${c.F.num(z, 2)}) = ${c.F.num(cdf, 4)}` }],
  };
};

const cdfFormula = explain(
  ['Che cosa misura Φ sulla campana?', 'What does Φ measure on the bell?'],
  {
    pieces: {
      integral: { line: 0, text: 'Φ(z) = ∫_(-∞)^z e^(-t²/2)/√(2π) dt' },
      erf: { line: 0, text: '(1 + erf(z/√2))/2' },
      symmetry: { line: 1, text: 'Φ(-z) = 1 - Φ(z)' },
      half: { line: 1, text: 'Φ(0) = 1/2' },
      derivative: { line: 1, text: 'Φ′(z) = φ(z)' },
    },
    params: { z: 1 },
    controls: (c) => [slider('z', CDF_POINTS, (v, F) => [`Punto: z = ${F.num(v, 2)}`, `Point: z = ${F.num(v, 2)}`])(c)],
    data: (p) => cdfFacts(p.z),
    figure: cdfFigure,
    label: ['La campana φ con l\'area a sinistra di z, e la curva a S di Φ con la sua pendenza in z', 'The bell φ with the area to the left of z, and the S curve of Φ with its slope at z'],
  },
  tell((c) => [
    `La campana è la densità φ, la curva a S viola è Φ. L'area blu sotto la campana, a sinistra di z = ${c.F.num(c.data.z, 2)}, vale ${c.F.num(c.data.cdf, 4)}: è l'altezza di Φ in z.`,
    `The bell is the density φ, the purple S curve is Φ. The blue area under the bell, to the left of z = ${c.F.num(c.data.z, 2)}, is ${c.F.num(c.data.cdf, 4)}: it is the height of Φ at z.`,
  ]),
  light(['integral', 'cdf'], [
    'Φ(z) è l\'area sotto la campana da -∞ a z: la curva a S sale man mano che l\'area cresce, da 0 a 1.',
    'Φ(z) is the area under the bell from -∞ to z: the S curve rises as the area grows, from 0 to 1.',
  ]),
  pick(
    (c) => [`Quanto vale Φ(${c.F.num(Z, 2)})?`, `What is Φ(${c.F.num(Z, 2)})?`],
    [
      [(c) => [c.F.num(hw.cdfOurs(Z), 3), c.F.num(hw.cdfOurs(Z), 3)], true, (c) => [`Fra -${c.F.num(Z, 2)} e ${c.F.num(Z, 2)} sta il ${c.F.hundred(2 * hw.cdfOurs(Z) - 1)}% della massa: è il punto dei test al 5%.`, `Between -${c.F.num(Z, 2)} and ${c.F.num(Z, 2)} lies ${c.F.hundred(2 * hw.cdfOurs(Z) - 1)}% of the mass: it is the point of the 5% tests.`]],
      [(c) => [c.F.num(2 * hw.cdfOurs(Z) - 1, 2), c.F.num(2 * hw.cdfOurs(Z) - 1, 2)], false, (c) => [`Quella è la massa fra -${c.F.num(Z, 2)} e ${c.F.num(Z, 2)}: a sinistra di ${c.F.num(Z, 2)} c'è anche la coda sinistra.`, `That is the mass between -${c.F.num(Z, 2)} and ${c.F.num(Z, 2)}: to the left of ${c.F.num(Z, 2)} there is the left tail too.`]],
      [(c) => [c.F.num(Z, 2), c.F.num(Z, 2)], false, ['Quello è il punto, non l\'area: Φ dà una probabilità, fra 0 e 1.', 'That is the point, not the area: Φ gives a probability, between 0 and 1.']],
    ],
  ),
  light('symmetry', (c) => [
    `L'area rossa, a destra di z, è 1 - Φ(z) = ${c.F.num(1 - c.data.cdf, 4)}: per simmetria è anche Φ(-z). Basta calcolare Φ per z ≥ 0.`,
    `The red area, to the right of z, is 1 - Φ(z) = ${c.F.num(1 - c.data.cdf, 4)}: by symmetry it is also Φ(-z). It is enough to compute Φ for z ≥ 0.`,
  ]),
  move('z', (p) => p.z === 0, ['Portate z a 0.', 'Bring z to 0.'], {
    after: (c) => [
      `In z = ${c.F.num(c.data.z, 2)} l'area a sinistra vale ${c.F.num(c.data.cdf, 4)}, quella a destra ${c.F.num(1 - c.data.cdf, 4)}: in 0 sono metà e metà, Φ(0) = 1/2.`,
      `At z = ${c.F.num(c.data.z, 2)} the area to the left is ${c.F.num(c.data.cdf, 4)}, the one to the right ${c.F.num(1 - c.data.cdf, 4)}: at 0 they are half and half, Φ(0) = 1/2.`,
    ],
  }),
  light('derivative', (c) => [
    `La pendenza di Φ in z, la retta verde, è l'altezza della campana: Φ′(z) = φ(z) = ${c.F.num(c.data.height, 4)}. Φ è una primitiva di φ, solo non elementare.`,
    `The slope of Φ at z, the green line, is the height of the bell: Φ′(z) = φ(z) = ${c.F.num(c.data.height, 4)}. Φ is an antiderivative of φ, just not an elementary one.`,
  ]),
  so([
    'L\'area sotto la campana a sinistra di z: la curva a S ne segue la crescita, con una pendenza uguale all\'altezza della campana.',
    'The area under the bell to the left of z: the S curve follows its growth, with a slope equal to the height of the bell.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Il teorema di Liouville ed erf
// ---------------------------------------------------------------------------

const liouvilleLast = once(() => hw.liouvilleRows().at(-1));

const liouvilleSection = explain(
  ['Perché Φ non ha una formula elementare?', 'Why has Φ no elementary formula?'],
  { pieces: blocks(4), data: liouvilleLast },
  light('b0', [
    'Liouville, nella forma di Rosenlicht: ∫ f e^g è elementare solo se esiste una R razionale con R′ + g′R = f. Per la campana serve R′ - xR = 1.',
    'Liouville, in Rosenlicht\'s form: ∫ f e^g is elementary only if there is a rational R with R′ + g′R = f. For the bell one needs R′ - xR = 1.',
  ]),
  pick(
    ['Perché nessuna R razionale risolve R′ - xR = 1?', 'Why does no rational R solve R′ - xR = 1?'],
    [
      [['Resta sempre un termine in più', 'A term is always left over'], true, ['Un polinomio di grado d lascia -xR di grado d + 1; un polo di ordine m dà a R′ un polo di ordine m + 1. Niente li cancella.', 'A polynomial of degree d leaves -xR of degree d + 1; a pole of order m gives R′ a pole of order m + 1. Nothing cancels them.']],
      [['Esiste, ma è lunghissima', 'It exists, but it is very long'], false, ['Non esiste: per un polinomio resta il grado d + 1, per un polo l\'ordine m + 1.', 'It does not exist: for a polynomial the degree d + 1 is left, for a pole the order m + 1.']],
      [['Perché φ non è continua', 'Because φ is not continuous'], false, ['φ è liscissima: il problema è che la sua primitiva non è elementare.', 'φ is perfectly smooth: the trouble is that its antiderivative is not elementary.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `S cresce come e^(x²/2): S(x)/e^(x²/2) tende a √(π/2) = ${c.F.num(c.data.ratio, 4)}, e il grado apparente x S′/S vale ${c.F.int(Math.round(c.data.degree))} a x = ${c.F.int(c.data.x)}. Una funzione razionale ha un grado fisso.`,
    `S grows like e^(x²/2): S(x)/e^(x²/2) tends to √(π/2) = ${c.F.num(c.data.ratio, 4)}, and the apparent degree x S′/S is ${c.F.int(Math.round(c.data.degree))} at x = ${c.F.int(c.data.x)}. A rational function has a fixed degree.`,
  ]),
  light('b3', [
    'erf dà un nome all\'integrale, Φ(z) = (1 + erf(z/√2))/2, ma un nome non lo calcola: ogni erf è un algoritmo. JavaScript non ha Math.erf, e la pagina se la scrive.',
    'erf gives the integral a name, Φ(z) = (1 + erf(z/√2))/2, but a name does not compute it: every erf is an algorithm. JavaScript has no Math.erf, and the page writes its own.',
  ]),
  so([
    'Perché R′ - xR = 1 non ha soluzioni razionali: la sua soluzione cresce come e^(x²/2), più di qualunque funzione razionale.',
    'Because R′ - xR = 1 has no rational solution: its solution grows like e^(x²/2), faster than any rational function.',
  ]),
);

/** The apparent degree x S′/S of S = (Φ - 1/2)/φ, with S′ = 1 + x S: it grows like x², while a rational function keeps its degree. */
const DEGREE_TOP = hw.LIOUVILLE_X.at(-1);
const RATIONAL_DEGREE = 5;
const apparent = (x) => {
  const S = (hw.cdfOurs(x) - 0.5) / hw.phi(x);
  return x / S + x * x;
};
const degreeLine = once(() => along(apparent, 0.05, DEGREE_TOP, 160));
const degreeAt = byKey((x) => {
  const row = hw.liouvilleRows().find((r) => r.x === x);
  return { at: x, ratio: row.ratio, degree: row.degree, line: degreeLine() };
});

const degreeFigure = (c) => ({
  x0: 0,
  x1: DEGREE_TOP,
  y0: 0,
  y1: 115,
  xTicks: [0, 2, 4, 6, 8, 10],
  yTicks: [0, 25, 50, 75, 100],
  yName: 'x S′/S',
  lines: [{ a: RATIONAL_DEGREE, b: 0, along: 'x', color: 0, width: 1.5, dashed: true, part: 'rational' }],
  curves: [{ points: c.data.line, color: 1, width: 2.2, part: 'growth' }],
  texts: [{ x: DEGREE_TOP, y: RATIONAL_DEGREE, dx: -6, dy: -6, align: 'right', text: inLang(c, ['una razionale di grado 5', 'a rational function of degree 5']), color: 0, part: 'rational' }],
  markers: [{ x: c.data.at, y: c.data.degree, color: 1, radius: 6, part: 'growth', say: () => `x = ${c.F.int(c.data.at)}: ${c.F.num(c.data.degree, 1)}` }],
});

const liouvilleFormula = explain(
  ['Che grado ha la soluzione di R′ - xR = 1?', 'What degree has the solution of R′ - xR = 1?'],
  {
    pieces: {
      equation: { line: 0, text: 'R′ - x R = 1' },
      general: { line: 0, text: 'R(x) = S(x) + C e^(x²/2)' },
      series: { line: 1, text: 'x + x³/3 + x⁵/(3·5) + ...' },
      growth: { line: 1, text: 'S(x) ~ √(π/2) e^(x²/2)' },
    },
    params: { at: 2 },
    controls: (c) => [slider('at', hw.LIOUVILLE_X, (v, F) => [`Punto: x = ${F.int(v)}`, `Point: x = ${F.int(v)}`])(c)],
    data: (p) => degreeAt(p.at),
    figure: degreeFigure,
    label: ['Il grado apparente di S, x S′/S, al crescere di x, contro il grado fisso di una funzione razionale', 'The apparent degree of S, x S′/S, as x grows, against the fixed degree of a rational function'],
  },
  tell([
    'In orizzontale x, in verticale il grado apparente di S, x S′/S. Per una funzione razionale tende a un numero fisso, il suo grado: la tratteggiata blu ne è un esempio.',
    'Across, x; up, the apparent degree of S, x S′/S. For a rational function it tends to a fixed number, its degree: the dashed blue line is an example.',
  ]),
  light('general', [
    'Tutte le soluzioni di R′ - xR = 1 sono S più un multiplo di e^(x²/2): S stessa è la parte della campana, (Φ - 1/2)/φ.',
    'All the solutions of R′ - xR = 1 are S plus a multiple of e^(x²/2): S itself is the bell\'s part, (Φ - 1/2)/φ.',
  ]),
  light('series', [
    'Vicino a 0 S sembra un polinomio, x + x³/3 + ..., ma la serie non finisce mai: ogni termine aggiunge due gradi.',
    'Near 0 S looks like a polynomial, x + x³/3 + ..., but the series never ends: every term adds two degrees.',
  ]),
  pick(
    ['A x = 10, quale grado apparente ha S?', 'At x = 10, what apparent degree has S?'],
    [
      [['Circa 100', 'About 100'], true, (c) => [`${c.F.num(apparent(DEGREE_TOP), 1)}: cresce come x², mentre una funzione razionale ha un grado fisso.`, `${c.F.num(apparent(DEGREE_TOP), 1)}: it grows like x², while a rational function has a fixed degree.`]],
      [['5, come una razionale', '5, like a rational function'], false, ['Se fosse razionale, il suo grado resterebbe fisso: invece cresce come x².', 'If it were rational its degree would stay fixed: instead it grows like x².']],
      [['Circa 10', 'About 10'], false, ['Cresce più in fretta di x: come x², circa 100 a x = 10.', 'It grows faster than x: like x², about 100 at x = 10.']],
    ],
  ),
  move('at', (p) => p.at >= DEGREE_TOP, (c) => [`Portate il punto a x = ${c.F.int(DEGREE_TOP)}.`, `Bring the point to x = ${c.F.int(DEGREE_TOP)}.`], {
    after: (c) => [
      `A x = ${c.F.int(c.data.at)}: grado apparente ${c.F.num(c.data.degree, 1)}, e S(x)/e^(x²/2) = ${c.F.num(c.data.ratio, 4)}, verso √(π/2).`,
      `At x = ${c.F.int(c.data.at)}: apparent degree ${c.F.num(c.data.degree, 1)}, and S(x)/e^(x²/2) = ${c.F.num(c.data.ratio, 4)}, on its way to √(π/2).`,
    ],
  }),
  light('growth', [
    'S(x) ~ √(π/2) e^(x²/2): cresce come un esponenziale di x², e nessuna funzione razionale le sta dietro. Per questo R non esiste.',
    'S(x) ~ √(π/2) e^(x²/2): it grows like an exponential of x², and no rational function keeps up. That is why R does not exist.',
  ]),
  so([
    'Nessun grado fisso: il grado apparente di S cresce come x², mentre ogni funzione razionale ha il suo. Φ non è elementare.',
    'No fixed degree: the apparent degree of S grows like x², while every rational function keeps its own. Φ is not elementary.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 Le regole di quadratura e i loro errori
// ---------------------------------------------------------------------------

/** The errors of the four rules on Φ(1.96), n from 2 to 16,384, and their measured orders. */
const RULE_KEYS = Object.freeze(['left', 'midpoint', 'trapezoid', 'simpson']);
const RULE_COLORS = Object.freeze({ left: 6, midpoint: 0, trapezoid: 2, simpson: 1 });
const FLOOR = 1e-17;

const convergence = once(() => {
  const study = hw.convergenceStudy();
  const ns = study.rows.map((r) => r.n);
  const orders = Object.fromEntries(RULE_KEYS.map((k) => [k, hw.measuredOrder(ns, study.rows.map((r) => r.errors[k]))]));
  const paths = Object.fromEntries(RULE_KEYS.map((k) => [k, study.rows.map((r) => [Math.log10(r.n), Math.log10(Math.max(r.errors[k], FLOOR))])]));
  return { z: study.z, rows: study.rows, orders, paths };
});

const rulesSection = explain(
  ['Quanto in fretta scende l\'errore di una regola?', 'How fast does a rule\'s error fall?'],
  { pieces: blocks(4), data: convergence },
  light('b0', [
    'Una regola di quadratura sostituisce l\'integrale con una somma pesata di valori di f, su n strisce larghe h.',
    'A quadrature rule replaces the integral with a weighted sum of values of f, on n strips of width h.',
  ]),
  pick(
    ['Con Simpson, raddoppiando n l\'errore si divide per...', 'With Simpson, doubling n divides the error by...'],
    [
      [['16', '16'], true, ['Simpson è di ordine 4: 2⁴ = 16.', 'Simpson is of order 4: 2⁴ = 16.']],
      [['4', '4'], false, ['Quello è l\'ordine 2 dei trapezi e dei punti medi: Simpson è di ordine 4.', 'That is the order 2 of the trapezoids and the midpoints: Simpson is of order 4.']],
      [['2', '2'], false, ['Quello è l\'ordine 1 dei rettangoli a sinistra.', 'That is the order 1 of the left rectangles.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `Su Φ(${c.F.num(c.data.z, 2)}) la pagina misura gli ordini ${c.F.num(c.data.orders.left, 2)}, ${c.F.num(c.data.orders.midpoint, 2)}, ${c.F.num(c.data.orders.trapezoid, 2)} e ${c.F.num(c.data.orders.simpson, 2)}: Simpson è (2M + T)/3, che cancella i termini in h².`,
    `On Φ(${c.F.num(c.data.z, 2)}) the page measures the orders ${c.F.num(c.data.orders.left, 2)}, ${c.F.num(c.data.orders.midpoint, 2)}, ${c.F.num(c.data.orders.trapezoid, 2)} and ${c.F.num(c.data.orders.simpson, 2)}: Simpson is (2M + T)/3, which cancels the h² terms.`,
  ]),
  spot('b3', ['Toccate il paragrafo su quando gli ordini non valgono.', 'Tap the paragraph about when the orders do not hold.'], {
    after: [
      'Questo: un salto dentro una striscia riporta ogni regola al primo ordine; con le derivate nulle agli estremi, trapezi e punti medi vanno più veloci di h².',
      'This one: a jump inside a strip brings every rule back to first order; with vanishing derivatives at the ends, trapezoids and midpoints beat h².',
    ],
  }),
  so([
    'Dall\'ordine p: raddoppiando n l\'errore si divide per 2^p. 1 per i rettangoli, 2 per trapezi e punti medi, 4 per Simpson, se f è liscia.',
    'By the order p: doubling n divides the error by 2^p. 1 for the rectangles, 2 for trapezoids and midpoints, 4 for Simpson, if f is smooth.',
  ]),
);

const RULE_NS = Object.freeze([4, 16, 64, 256]);
const ruleFacts = byKey((n) => {
  const all = convergence();
  return { n, errors: all.rows.find((r) => r.n === n).errors, paths: all.paths };
});

const rulesFigure = (c) => ({
  x0: Math.log10(2),
  x1: Math.log10(convergence().rows.at(-1).n),
  y0: -17,
  y1: 1.5,
  xTicks: [1, 2, 3, 4],
  yTicks: [-15, -10, -5, 0],
  xFormat: powerOfTen(c),
  yFormat: tenTo,
  xName: 'n',
  yName: inLang(c, ['errore', 'error']),
  lines: [{ a: Math.log10(c.data.n), b: 0, along: 'y', color: 6, width: 1, dashed: true }],
  curves: RULE_KEYS.map((k) => ({ points: c.data.paths[k], color: RULE_COLORS[k], width: 2, part: k })),
  markers: RULE_KEYS.map((k) => ({ x: Math.log10(c.data.n), y: Math.log10(Math.max(c.data.errors[k], FLOOR)), color: RULE_COLORS[k], radius: 5, part: k, say: () => `${c.F.sig(c.data.errors[k], 2)}` })),
});

const rulesFormula = explain(
  ['Quanto sbaglia ogni regola al crescere di n?', 'How much does each rule err as n grows?'],
  {
    pieces: { left: { line: 0 }, midpoint: { line: 1 }, trapezoid: { line: 2 }, simpson: { line: 3 } },
    params: { n: RULE_NS[1] },
    controls: (c) => [slider('n', RULE_NS, (v, F) => [`Strisce: n = ${F.int(v)}`, `Strips: n = ${F.int(v)}`])(c)],
    data: (p) => ruleFacts(p.n),
    figure: rulesFigure,
    label: ['Gli errori delle quattro regole su Φ(1,96) al crescere di n, su scale logaritmiche', 'The errors of the four rules on Φ(1.96) as n grows, on logarithmic scales'],
  },
  tell((c) => [
    `Gli errori delle quattro regole su Φ(${c.F.num(Z, 2)}) al crescere di n, su scale logaritmiche: ogni regola è una retta, con pendenza meno il suo ordine.`,
    `The errors of the four rules on Φ(${c.F.num(Z, 2)}) as n grows, on logarithmic scales: each rule is a straight line, with slope minus its order.`,
  ]),
  light('left', (c) => [
    `I rettangoli a sinistra, in grigio: errore circa (b - a) h f′/2, ordine 1. A n = ${c.F.int(c.data.n)} sbagliano di ${c.F.sig(c.data.errors.left, 2)}.`,
    `The left rectangles, in grey: error about (b - a) h f′/2, order 1. At n = ${c.F.int(c.data.n)} they err by ${c.F.sig(c.data.errors.left, 2)}.`,
  ]),
  light(['midpoint', 'trapezoid'], (c) => [
    `Punti medi, in blu, e trapezi, in verde, ordine 2: rette parallele, i punti medi circa due volte più precisi. A n = ${c.F.int(c.data.n)}: ${c.F.sig(c.data.errors.midpoint, 2)} e ${c.F.sig(c.data.errors.trapezoid, 2)}.`,
    `Midpoints, in blue, and trapezoids, in green, order 2: parallel lines, the midpoints about twice as precise. At n = ${c.F.int(c.data.n)}: ${c.F.sig(c.data.errors.midpoint, 2)} and ${c.F.sig(c.data.errors.trapezoid, 2)}.`,
  ]),
  light('simpson', (c) => [
    `Simpson, in rosso, ordine 4: la retta più ripida, finché tocca il fondo degli arrotondamenti. A n = ${c.F.int(c.data.n)}: ${c.F.sig(c.data.errors.simpson, 2)}.`,
    `Simpson, in red, order 4: the steepest line, until it hits the floor of the roundings. At n = ${c.F.int(c.data.n)}: ${c.F.sig(c.data.errors.simpson, 2)}.`,
  ]),
  pick(
    ['Perché Simpson scende così in fretta?', 'Why does Simpson fall so fast?'],
    [
      [['Cancella i termini in h²', 'It cancels the h² terms'], true, ['Simpson è (2M + T)/3: gli errori dei punti medi e dei trapezi hanno segni opposti, e si cancellano.', 'Simpson is (2M + T)/3: the errors of the midpoints and of the trapezoids have opposite signs, and cancel.']],
      [['Usa più punti', 'It uses more points'], false, ['Usa n + 1 valori, come i trapezi: cambia come li pesa.', 'It uses n + 1 values, like the trapezoids: what changes is how it weighs them.']],
      [['È esatto', 'It is exact'], false, ['È esatto sulle cubiche; su φ sbaglia, ma con ordine 4.', 'It is exact on cubics; on φ it errs, but with order 4.']],
    ],
  ),
  move('n', (p) => p.n >= RULE_NS.at(-1), (c) => [`Portate le strisce a n = ${c.F.int(RULE_NS.at(-1))}.`, `Bring the strips to n = ${c.F.int(RULE_NS.at(-1))}.`], {
    after: (c) => [
      `A n = ${c.F.int(c.data.n)}: sinistra ${c.F.sig(c.data.errors.left, 2)}, punti medi ${c.F.sig(c.data.errors.midpoint, 2)}, trapezi ${c.F.sig(c.data.errors.trapezoid, 2)}, Simpson ${c.F.sig(c.data.errors.simpson, 2)}.`,
      `At n = ${c.F.int(c.data.n)}: left ${c.F.sig(c.data.errors.left, 2)}, midpoints ${c.F.sig(c.data.errors.midpoint, 2)}, trapezoids ${c.F.sig(c.data.errors.trapezoid, 2)}, Simpson ${c.F.sig(c.data.errors.simpson, 2)}.`,
    ],
  }),
  so([
    'Come una retta su scale logaritmiche, con pendenza meno l\'ordine: 1, 2, 2 e 4. Simpson arriva agli arrotondamenti con qualche centinaio di punti.',
    'Like a straight line on logarithmic scales, with slope minus the order: 1, 2, 2 and 4. Simpson reaches the roundings with a few hundred points.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 Gauss-Legendre
// ---------------------------------------------------------------------------

const gaussNumbers = once(() => {
  const exact = hw.referencePhi(Z);
  const errorOfRule = (rule, n) => Math.abs(hw.cdfStandard(Z, { rule, n }) - exact);
  const few = 8;
  const many = 128;
  return { few, many: hw.evaluationsOf('simpson', many), gaussError: errorOfRule('gauss', few), simpsonError: errorOfRule('simpson', many), simpsonFew: errorOfRule('simpson', few), fewValues: hw.evaluationsOf('simpson', few) };
});

const gaussSection = explain(
  ['Che cosa guadagna Gauss scegliendo anche i nodi?', 'What does Gauss gain by choosing the nodes too?'],
  { pieces: blocks(3), data: gaussNumbers },
  light('b0', [
    'Newton-Cotes fissa i nodi e sceglie i pesi; Gauss sceglie gli uni e gli altri: 2n parametri, esatto sui polinomi fino al grado 2n - 1.',
    'Newton-Cotes fixes the nodes and chooses the weights; Gauss chooses both: 2n parameters, exact on polynomials up to degree 2n - 1.',
  ]),
  pick(
    (c) => [`Gauss con ${c.F.int(c.data.few)} valori sbaglia di ${c.F.sig(c.data.gaussError, 1)}. Simpson?`, `Gauss with ${c.F.int(c.data.few)} values errs by ${c.F.sig(c.data.gaussError, 1)}. Simpson?`],
    [
      [(c) => [`Ne vuole ${c.F.int(c.data.many)} per fare peggio`, `It needs ${c.F.int(c.data.many)} to do worse`], true, (c) => [`Con ${c.F.int(c.data.many)} valori Simpson sbaglia ancora di ${c.F.sig(c.data.simpsonError, 2)}.`, `With ${c.F.int(c.data.many)} values Simpson still errs by ${c.F.sig(c.data.simpsonError, 2)}.`]],
      [(c) => [`Lo stesso, con ${c.F.int(c.data.fewValues)}`, `The same, with ${c.F.int(c.data.fewValues)}`], false, (c) => [`Con ${c.F.int(c.data.fewValues)} valori Simpson sbaglia di ${c.F.sig(c.data.simpsonFew, 2)}, alla sesta cifra.`, `With ${c.F.int(c.data.fewValues)} values Simpson errs by ${c.F.sig(c.data.simpsonFew, 2)}, at the sixth digit.`]],
      [['Ne vuole milioni', 'It needs millions'], false, (c) => [`No: con ${c.F.int(c.data.many)} valori arriva a ${c.F.sig(c.data.simpsonError, 2)}. L'ordine 4 è veloce, Gauss di più.`, `No: with ${c.F.int(c.data.many)} values it reaches ${c.F.sig(c.data.simpsonError, 2)}. Order 4 is fast, Gauss faster.`]],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Per una funzione intera come φ l\'errore di Gauss scende più in fretta di ogni potenza di 1/n. I pesi sono tutti positivi: nessuna cancellazione.',
    'For an entire function like φ the error of Gauss falls faster than any power of 1/n. The weights are all positive: no cancellation.',
  ]),
  so([
    'Il doppio dei gradi: mettendo i nodi nelle radici dei polinomi di Legendre, con n valori è esatto fino al grado 2n - 1.',
    'Twice the degrees: putting the nodes at the roots of the Legendre polynomials, with n values it is exact up to degree 2n - 1.',
  ]),
);

/** The Legendre polynomial P_n by the three-term recurrence (k + 1) P_(k+1) = (2k + 1) t P_k - k P_(k-1). */
const legendre = (n, t) => {
  let before = 1;
  let now = t;
  if (n === 0) return 1;
  for (let k = 1; k < n; k++) {
    const next = ((2 * k + 1) * t * now - k * before) / (k + 1);
    before = now;
    now = next;
  }
  return now;
};

const NODE_COUNTS = Object.freeze([2, 3, 4, 8]);
const nodesOf = byKey((count) => {
  const g = hw.gaussLegendre(count);
  return { count, nodes: g.nodes, masses: g.weights, total: g.weights.reduce((s, w) => s + w, 0), shape: along((t) => legendre(count, t), -1, 1, 200) };
});

const nodesFigure = (c) => ({
  x0: -1.08,
  x1: 1.08,
  y0: -1.1,
  y1: 1.1,
  xTicks: [-1, -0.5, 0, 0.5, 1],
  yTicks: [-1, 0, 1],
  lines: [{ a: 0, b: 0, along: 'x', color: 6, width: 1 }],
  cells: c.data.nodes.map((t, i) => ({ x0: t - 0.018, x1: t + 0.018, y0: 0, y1: c.data.masses[i], color: 2, alpha: 0.8, part: 'rule', say: () => `w = ${c.F.num(c.data.masses[i], 4)}` })),
  curves: [{ points: c.data.shape, color: 0, width: 2, part: 'roots' }],
  markers: c.data.nodes.map((t) => ({ x: t, y: 0, color: 1, radius: 5, part: 'roots', say: () => `t = ${c.F.num(t, 4)}` })),
});

const gaussFormula = explain(
  ['Dove mettere i nodi per integrare meglio?', 'Where to put the nodes to integrate best?'],
  {
    pieces: {
      rule: { line: 0, text: '∫_a^b f ≈ (b - a)/2 Σ_(i=1)^n w_i f((a + b)/2 + (b - a)/2 t_i)' },
      roots: { line: 0, text: 'P_n(t_i) = 0' },
      error: { line: 1 },
    },
    params: { count: NODE_COUNTS[1] },
    controls: (c) => [slider('count', NODE_COUNTS, (v, F) => [`Nodi: n = ${F.int(v)}`, `Nodes: n = ${F.int(v)}`])(c)],
    data: (p) => nodesOf(p.count),
    figure: nodesFigure,
    label: ['Il polinomio di Legendre P_n su [-1, 1], con i nodi di Gauss nelle sue radici e i pesi come sbarre', 'The Legendre polynomial P_n on [-1, 1], with the Gauss nodes at its roots and the weights as bars'],
  },
  tell((c) => [
    `La curva blu è il polinomio di Legendre P_${c.data.count} su [-1, 1]. I punti rossi sono i nodi di Gauss, le sbarre verdi i loro pesi.`,
    `The blue curve is the Legendre polynomial P_${c.data.count} on [-1, 1]. The red points are the Gauss nodes, the green bars their weights.`,
  ]),
  light('roots', [
    'I nodi sono le radici di P_n: P_n(t_i) = 0. Stanno più fitti verso gli estremi, dove un polinomio si muove di più.',
    'The nodes are the roots of P_n: P_n(t_i) = 0. They crowd towards the ends, where a polynomial moves the most.',
  ]),
  light('rule', (c) => [
    `La regola somma i valori di f nei nodi, ognuno per il suo peso, portati da [-1, 1] ad [a, b]. I pesi sono positivi e sommano a ${c.F.num(c.data.total, 4)}, la lunghezza di [-1, 1].`,
    `The rule adds the values of f at the nodes, each times its weight, carried from [-1, 1] to [a, b]. The weights are positive and add up to ${c.F.num(c.data.total, 4)}, the length of [-1, 1].`,
  ]),
  pick(
    ['Con n nodi, fino a che grado Gauss è esatto?', 'With n nodes, up to what degree is Gauss exact?'],
    [
      [['2n - 1', '2n - 1'], true, ['n nodi e n pesi sono 2n parametri: bastano per i polinomi fino al grado 2n - 1.', 'n nodes and n weights are 2n parameters: enough for the polynomials up to degree 2n - 1.']],
      [['n - 1', 'n - 1'], false, ['Quello lo fa già una regola con n nodi fissi: scegliendo anche i nodi, Gauss arriva a 2n - 1.', 'A rule with n fixed nodes already does that: by choosing the nodes too, Gauss reaches 2n - 1.']],
      [['n', 'n'], false, ['Di più: con 2n parametri, 2n - 1.', 'More: with 2n parameters, 2n - 1.']],
    ],
  ),
  move('count', (p) => p.count >= NODE_COUNTS.at(-1), (c) => [`Portate i nodi a n = ${c.F.int(NODE_COUNTS.at(-1))}.`, `Bring the nodes to n = ${c.F.int(NODE_COUNTS.at(-1))}.`], {
    after: (c) => [
      `Con ${c.F.int(c.data.count)} nodi Gauss integra esattamente ogni polinomio fino al grado ${c.F.int(2 * c.data.count - 1)}. I nodi si addensano verso -1 e 1.`,
      `With ${c.F.int(c.data.count)} nodes Gauss integrates exactly every polynomial up to degree ${c.F.int(2 * c.data.count - 1)}. The nodes crowd towards -1 and 1.`,
    ],
  }),
  light('error', [
    'L\'errore dipende dalla derivata di ordine 2n: per una funzione intera come φ scende più in fretta di qualunque potenza di 1/n.',
    'The error depends on the derivative of order 2n: for an entire function like φ it falls faster than any power of 1/n.',
  ]),
  so([
    'Nelle radici di P_n, con i loro pesi positivi: con n valori di f la regola è esatta fino al grado 2n - 1.',
    'At the roots of P_n, with their positive weights: with n values of f the rule is exact up to degree 2n - 1.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.10 Il limite infinito
// ---------------------------------------------------------------------------

/** What truncating at -L leaves out, Φ(-L), for the two cuts of the page. */
const infinityNumbers = once(() => {
  const [short, long] = hw.TRUNCATIONS;
  return { short, long, shortLeft: hw.normalCdf(-short), longLeft: hw.normalCdf(-long) };
});

const infinitySection = explain(
  ['Come si integra fino a -∞?', 'How does one integrate down to -∞?'],
  { pieces: blocks(3), data: infinityNumbers },
  light('b0', [
    'Il limite inferiore di Φ è -∞, e nessuna regola ci arriva. La pagina confronta tre modi per aggirarlo.',
    'The lower limit of Φ is -∞, and no rule gets there. The page compares three ways around it.',
  ]),
  pick(
    ['Chi non lascia fuori niente, ma con pochi punti sbaglia di più?', 'Which leaves nothing out, yet errs most with few points?'],
    [
      [['La sostituzione', 'The substitution'], true, ['t = z - (1 - u)/u porta tutto in (0, 1], ma schiaccia la campana vicino a u = 1.', 't = z - (1 - u)/u brings everything into (0, 1], but squeezes the bell near u = 1.']],
      [['Il troncamento', 'The truncation'], false, (c) => [`Il troncamento lascia fuori Φ(-L): ${c.F.sig(c.data.shortLeft, 2)} per L = ${c.F.int(c.data.short)}.`, `The truncation leaves out Φ(-L): ${c.F.sig(c.data.shortLeft, 2)} for L = ${c.F.int(c.data.short)}.`]],
      [['La simmetria', 'The symmetry'], false, ['La simmetria integra solo da 0 a z, l\'intervallo più corto: è la più precisa.', 'The symmetry integrates only from 0 to z, the shortest interval: it is the most precise.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', (c) => [
    `Simmetria: da 0 a z, l'intervallo più corto. Troncamento a -L: resta fuori ${c.F.sig(c.data.shortLeft, 2)} per L = ${c.F.int(c.data.short)}, ${c.F.sig(c.data.longLeft, 2)} per L = ${c.F.int(c.data.long)}. Sostituzione: niente fuori, campana schiacciata.`,
    `Symmetry: from 0 to z, the shortest interval. Truncation at -L: ${c.F.sig(c.data.shortLeft, 2)} is left out for L = ${c.F.int(c.data.short)}, ${c.F.sig(c.data.longLeft, 2)} for L = ${c.F.int(c.data.long)}. Substitution: nothing left out, the bell squeezed.`,
  ]),
  light('b2', [
    'Prima di aggiungere punti conviene usare quello che si sa della funzione: la simmetria, la massa totale nota, un cambio di variabile.',
    'Before adding points it pays to use what one knows about the function: the symmetry, the known total mass, a change of variable.',
  ]),
  so([
    'Con la simmetria, che integra solo da 0 a z: troncare lascia fuori la coda, sostituire schiaccia la campana.',
    'With the symmetry, which integrates only from 0 to z: truncating leaves the tail out, substituting squeezes the bell.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.11 Serie, frazioni continue e il metodo della pagina
// ---------------------------------------------------------------------------

const seriesAt = byKey((z) => hw.seriesRows().find((r) => r.z === z));

const seriesSection = explain(
  ['Quale formula per Φ, e dove?', 'Which formula for Φ, and where?'],
  { pieces: blocks(5), data: () => seriesAt(hw.SERIES_Z.at(-1)) },
  light('b0', (c) => [
    `I termini della serie a segni alterni crescono fino a circa e^(z²/2) prima di calare: a z = ${c.F.int(c.data.z)} si perdono ${c.F.num(c.data.alternating.lost, 1)} cifre, e l'errore è ${c.F.sig(c.data.alternating.error, 2)}.`,
    `The terms of the alternating series grow to about e^(z²/2) before falling: at z = ${c.F.int(c.data.z)} ${c.F.num(c.data.alternating.lost, 1)} digits are lost, and the error is ${c.F.sig(c.data.alternating.error, 2)}.`,
  ]),
  pick(
    ['Come si calcola la coda P(Z > w) per w grande?', 'How is the tail P(Z > w) computed for a large w?'],
    [
      [['Con la frazione continua', 'With the continued fraction'], true, ['La frazione continua di Laplace converge per ogni w > 0, tanto più in fretta quanto più w è grande, e non sottrae niente.', 'Laplace\'s continued fraction converges for every w > 0, the faster the larger w, and subtracts nothing.']],
      [['Con la serie a segni alterni', 'With the alternating series'], false, ['Cancella: i termini crescono fino a e^(w²/2) prima di calare.', 'It cancels: the terms grow to e^(w²/2) before falling.']],
      [['Con 1 - Φ(w)', 'With 1 - Φ(w)'], false, ['Sottrae due numeri quasi uguali: per w grande resta solo l\'arrotondamento.', 'It subtracts two nearly equal numbers: for a large w only the rounding is left.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'La frazione continua di Laplace si calcola dall\'alto con il metodo di Lentz. La serie asintotica invece diverge, e non arriva alla precisione piena.',
    'Laplace\'s continued fraction is computed from the top with Lentz\'s method. The asymptotic series instead diverges, and never reaches full precision.',
  ]),
  light('b3', [
    'Le formule dei manuali, Abramowitz-Stegun e Zelen-Severo, hanno un errore assoluto uniforme: la coda lontana si perde, e a z = -9 la 7.1.26 restituisce 0.',
    'The handbook formulas, Abramowitz-Stegun and Zelen-Severo, have a uniform absolute error: the far tail is lost, and at z = -9 the 7.1.26 returns 0.',
  ]),
  light('b4', [
    'Il metodo della pagina usa la serie a termini positivi vicino a 0 e la frazione continua nelle code, con un solo esponenziale, e regge il confronto con mpmath e con la tavola del NIST.',
    'The page\'s method uses the positive series near 0 and the continued fraction in the tails, with a single exponential, and holds up against mpmath and the NIST table.',
  ]),
  so([
    'Serie vicino a 0, frazione continua nelle code: ogni metodo dove non cancella. Le formule dei manuali perdono la coda lontana.',
    'Series near 0, continued fraction in the tails: each method where it does not cancel. The handbook formulas lose the far tail.',
  ]),
);

/** The terms of the two series of Φ(z) - 1/2 at z, on a logarithmic scale: the alternating ones and the positive ones times φ(z). */
const SERIES_POINTS = Object.freeze(hw.SERIES_Z.filter((z) => z % 2 === 0));
const TERM_TOP = 120;

const termsAt = byKey((z) => {
  const row = seriesAt(z);
  const result = hw.cdfOurs(z) - 0.5;
  const weight = hw.phi(z);
  // the terms down to 10^-17, below which they no longer count
  const alternating = { ks: [], logs: [] };
  const positive = { ks: [], logs: [] };
  let a = z / Math.sqrt(2 * Math.PI);
  let p = z;
  for (let k = 0; k <= TERM_TOP; k++) {
    if (k > 0) {
      a *= ((z * z) / (2 * k)) * ((2 * k - 1) / (2 * k + 1));
      p *= (z * z) / (2 * k + 1);
    }
    if (a >= 1e-17) {
      alternating.ks.push(k);
      alternating.logs.push(Math.log10(a));
    }
    if (p * weight >= 1e-17) {
      positive.ks.push(k);
      positive.logs.push(Math.log10(p * weight));
    }
  }
  return { z, alternating, positive, result: Math.log10(result), largest: row.alternating.largest, lost: row.alternating.lost };
});

const termsFigure = (c) => ({
  x0: 0,
  x1: TERM_TOP,
  y0: -17.5,
  y1: 13,
  xTicks: [0, 40, 80, 120],
  yTicks: [-15, -10, -5, 0, 5, 10],
  yFormat: tenTo,
  xName: 'k',
  lines: [{ a: c.data.result, b: 0, along: 'x', color: 6, width: 1.5, dashed: true }],
  points: [
    { xs: c.data.alternating.ks, ys: c.data.alternating.logs, color: 1, size: 2.8, part: 'alternating', say: (k, v) => `k = ${c.F.int(k)}: 10^${c.F.num(v, 1)}` },
    { xs: c.data.positive.ks, ys: c.data.positive.logs, color: 0, size: 2.8, part: 'positive', say: (k, v) => `k = ${c.F.int(k)}: 10^${c.F.num(v, 1)}` },
  ],
});

const seriesFormula = explain(
  ['Quando una serie perde le sue cifre?', 'When does a series lose its digits?'],
  {
    pieces: { alternating: { line: 0 }, positive: { line: 1 }, laplace: { line: 2 } },
    params: { z: SERIES_POINTS[1] },
    controls: (c) => [slider('z', SERIES_POINTS, (v, F) => [`Punto: z = ${F.int(v)}`, `Point: z = ${F.int(v)}`])(c)],
    data: (p) => termsAt(p.z),
    figure: termsFigure,
    label: ['I termini delle due serie di Φ(z) su scala logaritmica: quelli a segni alterni e quelli a termini positivi, con il risultato tratteggiato', 'The terms of the two series of Φ(z) on a logarithmic scale: the alternating ones and the positive ones, with the result dashed'],
  },
  tell((c) => [
    `Per z = ${c.F.int(c.data.z)}: in rosso i termini della serie a segni alterni, in blu quelli a termini positivi, su scala logaritmica. La tratteggiata è il risultato, Φ(z) - 1/2.`,
    `For z = ${c.F.int(c.data.z)}: in red the terms of the alternating series, in blue those of the positive one, on a logarithmic scale. The dashed line is the result, Φ(z) - 1/2.`,
  ]),
  light('alternating', (c) => [
    `I termini alterni salgono fino a ${c.F.sig(c.data.largest, 2)} prima di calare, e si cancellano fino al risultato: si perdono circa ${c.F.num(c.data.lost, 1)} cifre.`,
    `The alternating terms climb to ${c.F.sig(c.data.largest, 2)} before falling, and cancel down to the result: about ${c.F.num(c.data.lost, 1)} digits are lost.`,
  ]),
  light('positive', [
    'Moltiplicando per e^(z²/2) i termini diventano tutti positivi, e per φ(z) restano sotto il risultato: niente cancellazione dentro la somma.',
    'Multiplying by e^(z²/2) the terms all become positive, and times φ(z) they stay below the result: no cancellation inside the sum.',
  ]),
  pick(
    ['Perché la serie alterna perde cifre al crescere di z?', 'Why does the alternating series lose digits as z grows?'],
    [
      [['Somma numeri enormi di segni opposti', 'It adds huge numbers of opposite signs'], true, ['Il risultato è piccolo, i termini enormi: in virgola mobile la cancellazione mangia le cifre.', 'The result is small, the terms huge: in floating point the cancellation eats the digits.']],
      [['Ha troppi termini', 'It has too many terms'], false, ['Anche la positiva ne ha tanti: il guaio è che i termini alterni sono enormi e si cancellano.', 'The positive one has many too: the trouble is that the alternating terms are huge and cancel.']],
      [['Converge solo per z piccolo', 'It converges only for small z'], false, ['Converge per ogni z: in aritmetica esatta andrebbe bene, è la virgola mobile che perde le cifre.', 'It converges for every z: in exact arithmetic it would be fine, it is floating point that loses the digits.']],
    ],
  ),
  move('z', (p) => p.z >= SERIES_POINTS.at(-1), (c) => [`Portate z a ${c.F.int(SERIES_POINTS.at(-1))}.`, `Bring z to ${c.F.int(SERIES_POINTS.at(-1))}.`], {
    after: (c) => [
      `A z = ${c.F.int(c.data.z)}: il termine più grande è ${c.F.sig(c.data.largest, 2)}, e si perdono ${c.F.num(c.data.lost, 1)} cifre. La serie positiva non ne perde.`,
      `At z = ${c.F.int(c.data.z)}: the largest term is ${c.F.sig(c.data.largest, 2)}, and ${c.F.num(c.data.lost, 1)} digits are lost. The positive series loses none.`,
    ],
  }),
  light('laplace', [
    'Per la coda c\'è la frazione continua di Laplace: converge per ogni w > 0, più in fretta quanto più w è grande, e non sottrae niente.',
    'For the tail there is Laplace\'s continued fraction: it converges for every w > 0, the faster the larger w, and subtracts nothing.',
  ]),
  so([
    'Quando somma termini enormi di segni opposti: la cancellazione mangia le cifre. La serie positiva e la frazione continua non sottraggono.',
    'When it adds huge terms of opposite signs: the cancellation eats the digits. The positive series and the continued fraction do not subtract.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.12 Code lontane, cancellazione e condizionamento
// ---------------------------------------------------------------------------

/** One false alarm a day out of 10^6 events, as in the section: the threshold k with P(Z > k) = 10^-6. */
const EVENTS = 1e6;

const tailNumbers = once(() => {
  const rows = hw.tailRows();
  const at = (k) => rows.find((r) => r.k === k);
  const eight = at(8);
  const nine = at(9);
  const threshold = hw.alarmThreshold(1 / EVENTS).k;
  return {
    eightOff: Math.abs(eight.subtraction - eight.reference) / eight.reference,
    nine,
    threshold,
    heavy: hw.heavySf(threshold) * EVENTS,
    low: hw.normalSf(3) * EVENTS,
    high: hw.normalSf(6) * EVENTS,
  };
});

const tailsSection = explain(
  ['Perché le code lontane sono delicate?', 'Why are the far tails delicate?'],
  { pieces: blocks(3), data: tailNumbers },
  light('b0', (c) => [
    `1 - Φ(k) sottrae due numeri quasi uguali: a k = 8 sbaglia del ${c.F.int(Math.round(100 * c.data.eightOff))}%, a k = 9 dà ${c.F.sig(c.data.nine.subtraction, 2)} invece di ${c.F.sig(c.data.nine.reference, 2)}. Integrando la coda direttamente restano 15 cifre.`,
    `1 - Φ(k) subtracts two nearly equal numbers: at k = 8 it is off by ${c.F.int(Math.round(100 * c.data.eightOff))}%, at k = 9 it gives ${c.F.sig(c.data.nine.subtraction, 2)} instead of ${c.F.sig(c.data.nine.reference, 2)}. Integrating the tail directly keeps 15 digits.`,
  ]),
  pick(
    ['10^6 eventi al giorno, 1 falso allarme al giorno: che soglia?', '10^6 events a day, 1 false alarm a day: which threshold?'],
    [
      [(c) => [`k = ${c.F.num(c.data.threshold, 2)}`, `k = ${c.F.num(c.data.threshold, 2)}`], true, ['È la k con P(Z > k) = 10^-6: si trova con il metodo di Newton sulla coda.', 'It is the k with P(Z > k) = 10^-6: it is found with Newton\'s method on the tail.']],
      [['k = 3', 'k = 3'], false, (c) => [`Con k = 3 i falsi allarmi sarebbero circa ${c.F.int(Math.round(c.data.low))} al giorno.`, `With k = 3 there would be about ${c.F.int(Math.round(c.data.low))} false alarms a day.`]],
      [['k = 6', 'k = 6'], false, (c) => [`Con k = 6 sarebbe un falso allarme ogni ${c.F.int(Math.round(1 / c.data.high))} giorni circa: troppo alta.`, `With k = 6 it would be one false alarm every ${c.F.int(Math.round(1 / c.data.high))} days or so: too high.`]],
    ],
    { hide: 'b2' },
  ),
  light('b1', [
    'Anche il quantile ha il suo condizionamento: si sposta di δp/φ(z). Lontano nella coda φ è minuscola, e il quantile diventa sensibile.',
    'The quantile too has its conditioning: it moves by δp/φ(z). Far in the tail φ is tiny, and the quantile becomes sensitive.',
  ]),
  light('b2', (c) => [
    `I falsi allarmi dipendono tutti dal modello della coda: con le code di una t di Student a 3 gradi di libertà la stessa soglia ne dà ${c.F.int(Math.round(c.data.heavy))} al giorno.`,
    `The false alarms depend entirely on the model of the tail: with the tails of a Student t with 3 degrees of freedom the same threshold gives ${c.F.int(Math.round(c.data.heavy))} a day.`,
  ]),
  so([
    'Perché sottrarre da 1 cancella le cifre, e perché la soglia vale solo quanto il modello della coda: le code si integrano direttamente.',
    'Because subtracting from 1 cancels the digits, and because a threshold is only as good as the model of the tail: tails are integrated directly.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.13 I quantili con il metodo di Newton
// ---------------------------------------------------------------------------

const newtonAt = byKey((p) => {
  const run = hw.quantileNewton(p);
  const iterates = [0, ...run.steps.map((s) => s.z)];
  const errors = run.steps.map((s) => Math.abs(s.z - run.reference)).filter((e, i, all) => i === 0 || all[i - 1] > 1e-15);
  return { p, root: run.z, iterates, errors, count: run.steps.filter((s) => Math.abs(s.dz) > 1e-14).length };
});

const NEWTON_PS = Object.freeze(hw.QUANTILE_LEVELS.filter((p) => [0.9, 0.975, 0.999].includes(p)));
const NEWTON_START = 0.975;

const newtonSection = explain(
  ['Come si trova il quantile z_p?', 'How is the quantile z_p found?'],
  { pieces: blocks(3), data: () => newtonAt(NEWTON_START) },
  light('b0', [
    'z_p risolve Φ(z) = p. Il metodo di Newton usa la derivata, che qui si conosce esattamente: Φ′ = φ.',
    'z_p solves Φ(z) = p. Newton\'s method uses the derivative, which here is known exactly: Φ′ = φ.',
  ]),
  pick(
    (c) => [`Da z_0 = 0, le iterate per p = ${c.F.num(c.data.p, 3)}...`, `From z_0 = 0, the iterates for p = ${c.F.num(c.data.p, 3)}...`],
    [
      [['Salgono senza superare la radice', 'Climb without passing the root'], true, ['Φ è concava per z > 0: la tangente sta sopra la curva, e ogni passo resta corto.', 'Φ is concave for z > 0: the tangent lies above the curve, and every step falls short.']],
      [['Saltano oltre e tornano', 'Overshoot and come back'], false, ['Succederebbe con una curva convessa: per z > 0 Φ è concava.', 'That would happen with a convex curve: for z > 0 Φ is concave.']],
      [['Restano ferme', 'Stay put'], false, (c) => [`Il primo passo va già a ${c.F.num(c.data.iterates[1], 2)}.`, `The first step already goes to ${c.F.num(c.data.iterates[1], 2)}.`]],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `Gli errori dopo ogni passo: ${c.data.errors.map((e) => c.F.sig(e, 1)).join('; ')}. Lenti finché la campana è piatta, poi le cifre giuste raddoppiano.`,
    `The errors after each step: ${c.data.errors.map((e) => c.F.sig(e, 1)).join('; ')}. Slow while the bell is flat, then the right digits double.`,
  ]),
  so([
    'Con Newton, usando φ come derivata: da 0 si sale senza superare la radice, e vicino alla radice le cifre giuste raddoppiano a ogni passo.',
    'With Newton, using φ as the derivative: from 0 one climbs without passing the root, and near the root the right digits double at every step.',
  ]),
);

const newtonLine = once(() => along(hw.cdfOurs, -0.2, 3.4, 140));

const newtonFigure = (c) => {
  const { p, iterates } = c.data;
  const shown = iterates.slice(0, 6);
  const tangents = [];
  const drops = [];
  shown.slice(0, -1).forEach((z, i) => {
    const next = shown[i + 1];
    tangents.push(z, hw.cdfOurs(z), next, p);
    drops.push(next, p, next, hw.cdfOurs(next));
  });
  return {
    x0: -0.2,
    x1: 3.4,
    y0: 0.45,
    y1: 1.03,
    xTicks: [0, 1, 2, 3],
    yTicks: [0.5, 0.75, 1],
    xName: 'z',
    lines: [{ a: p, b: 0, along: 'x', color: 6, width: 1.2, dashed: true, part: 'target' }],
    curves: [{ points: newtonLine(), color: 0, width: 2 }],
    segments: [
      { list: tangents, color: 1, part: 'correction' },
      { list: drops, color: 6 },
    ],
    markers: shown.map((z, i) => ({ x: z, y: hw.cdfOurs(z), color: 1, radius: i ? 4.5 : 5.5, part: 'step', say: () => `z_${i} = ${c.F.num(z, 4)}` })),
  };
};

const newtonFormula = explain(
  ['Come porta la tangente al quantile?', 'How does the tangent lead to the quantile?'],
  {
    pieces: {
      step: { line: 0, text: 'z_(k+1) = z_k' },
      correction: { line: 0, text: '(Φ(z_k) - p)/φ(z_k)' },
    },
    params: { p: NEWTON_START },
    controls: (c) => [slider('p', NEWTON_PS, (v, F) => [`Livello: p = ${F.num(v, 3)}`, `Level: p = ${F.num(v, 3)}`])(c)],
    data: (p) => newtonAt(p.p),
    figure: newtonFigure,
    label: ['La curva Φ, il livello p tratteggiato e le tangenti del metodo di Newton che partono da z = 0', 'The curve Φ, the dashed level p and the tangents of Newton\'s method starting from z = 0'],
  },
  tell((c) => [
    `La curva è Φ, la tratteggiata il livello p = ${c.F.num(c.data.p, 3)}. Da z_0 = 0, ogni tangente rossa porta al punto successivo.`,
    `The curve is Φ, the dashed line the level p = ${c.F.num(c.data.p, 3)}. From z_0 = 0, each red tangent leads to the next point.`,
  ]),
  light('correction', [
    'La correzione è lo scarto Φ(z_k) - p diviso la pendenza φ(z_k): dove la tangente incontra il livello p, lì è il nuovo z.',
    'The correction is the gap Φ(z_k) - p divided by the slope φ(z_k): where the tangent meets the level p, there is the new z.',
  ]),
  pick(
    (c) => [`Quanti passi fino a 16 cifre per p = ${c.F.num(NEWTON_START, 3)}?`, `How many steps to 16 digits for p = ${c.F.num(NEWTON_START, 3)}?`],
    [
      [(c) => [c.F.int(newtonAt(NEWTON_START).count), c.F.int(newtonAt(NEWTON_START).count)], true, ['Lenti all\'inizio, dove la campana è piatta; poi la convergenza è quadratica, e gli ultimi passi raddoppiano le cifre.', 'Slow at first, where the bell is flat; then the convergence is quadratic, and the last steps double the digits.']],
      [['2', '2'], false, (c) => [`Dopo 2 passi z vale ${c.F.num(newtonAt(NEWTON_START).iterates[2], 3)}: ancora lontano.`, `After 2 steps z is ${c.F.num(newtonAt(NEWTON_START).iterates[2], 3)}: still far.`]],
      [['Qualche centinaio', 'A few hundred'], false, ['Molti meno: Newton è quadratico, e con la derivata esatta bastano pochi passi.', 'Far fewer: Newton is quadratic, and with the exact derivative a few steps are enough.']],
    ],
  ),
  move('p', (p) => p.p >= NEWTON_PS.at(-1), (c) => [`Portate il livello a p = ${c.F.num(NEWTON_PS.at(-1), 3)}.`, `Bring the level to p = ${c.F.num(NEWTON_PS.at(-1), 3)}.`], {
    after: (c) => [
      `Per p = ${c.F.num(c.data.p, 3)} la radice è ${c.F.num(c.data.root, 4)}, raggiunta in ${c.F.int(c.data.count)} passi: più la coda è lontana, più i primi passi sono corti.`,
      `For p = ${c.F.num(c.data.p, 3)} the root is ${c.F.num(c.data.root, 4)}, reached in ${c.F.int(c.data.count)} steps: the farther the tail, the shorter the first steps.`,
    ],
  }),
  light('step', [
    'z_(k+1) = z_k meno la correzione: vicino alla radice l\'errore va al quadrato a ogni passo, e le cifre giuste raddoppiano.',
    'z_(k+1) = z_k minus the correction: near the root the error is squared at every step, and the right digits double.',
  ]),
  so([
    'Seguendo la tangente di Φ fino al livello p: pochi passi, perché la pendenza φ è nota esattamente e la convergenza è quadratica.',
    'By following the tangent of Φ down to the level p: few steps, because the slope φ is known exactly and the convergence is quadratic.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.14 Mettere alla prova una legge: Kolmogorov-Smirnov
// ---------------------------------------------------------------------------

/** The distance between the heavy-tailed law of the page (a Student t with 3 degrees of freedom, rescaled) and the normal. */
const heavy = once(() => hw.heavyDistance());

/** The 5% critical value of the Kolmogorov law: the x with P(√n D_n > x) = 0.05, by bisection. */
const ksCritical = once(() => {
  let lo = 1;
  let hi = 2;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (hw.kolmogorovSf(mid) > hw.SIGNIFICANCE) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
});

const ksSection = explain(
  ['Come si mette alla prova una legge?', 'How is a law put to the test?'],
  { pieces: blocks(3), data: heavy },
  light('b0', [
    'La funzione di ripartizione empirica F_n è la quota di valori ≤ x. Se i dati vengono da F, sup |F_n - F| va a 0: è il teorema di Glivenko-Cantelli.',
    'The empirical distribution function F_n is the share of values ≤ x. If the data come from F, sup |F_n - F| goes to 0: it is the Glivenko-Cantelli theorem.',
  ]),
  pick(
    ['Code pesanti contro la normale: dove vede di più KS?', 'Heavy tails against the normal: where does KS see most?'],
    [
      [['Al centro', 'In the middle'], true, (c) => [`La differenza più grande fra le due ripartizioni è intorno a x = ${c.F.num(c.data.at, 2)}, non nelle code.`, `The largest difference between the two distribution functions is around x = ${c.F.num(c.data.at, 2)}, not in the tails.`]],
      [['Nelle code', 'In the tails'], false, ['Le code differiscono in proporzione, ma lì le ripartizioni sono vicine a 0 e a 1: in assoluto la differenza è piccola.', 'The tails differ in proportion, but there the distribution functions are close to 0 and 1: in absolute terms the difference is small.']],
      [['Da nessuna parte', 'Nowhere'], false, (c) => [`Le due leggi distano ${c.F.num(c.data.distance, 3)}: con ${c.F.int(hw.DEFAULT_SAMPLE)} valori il test lo vede bene.`, `The two laws are ${c.F.num(c.data.distance, 3)} apart: with ${c.F.int(hw.DEFAULT_SAMPLE)} values the test sees it clearly.`]],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `Con ${c.F.int(hw.DEFAULT_SAMPLE)} valori normali KS non rifiuta; con quelli a code pesanti sì, con un p minuscolo. La quota oltre 3 deviazioni standard lo conferma.`,
    `With ${c.F.int(hw.DEFAULT_SAMPLE)} normal values KS does not reject; with the heavy-tailed ones it does, with a tiny p. The share beyond 3 standard deviations confirms it.`,
  ]),
  so([
    'Con la distanza più grande fra la ripartizione empirica e quella ipotizzata: √n D_n ha una legge limite che non dipende da F.',
    'With the largest distance between the empirical distribution function and the hypothesised one: √n D_n has a limit law that does not depend on F.',
  ]),
);

const KS_SIZES = Object.freeze([50, 100, 200, 400, 1000]);
const KS_FIRST = 100;
const ksLine = once(() => along(hw.kolmogorovSf, 0.25, 3, 140));
const ksAt = byKey((size) => {
  const { distance } = heavy();
  const stat = Math.sqrt(size) * distance;
  return { size, stat, chance: hw.kolmogorovSf(stat), distance, critical: ksCritical() };
});

const ksFigure = (c) => {
  const { stat, chance, critical } = c.data;
  const tail = ksLine().filter(([x]) => x >= critical);
  return {
    x0: 0,
    x1: 3,
    y0: 0,
    y1: 1.08,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 0.5, 1],
    xName: '√n D_n',
    polygons: [{ points: [[critical, 0], ...tail, [3, 0]], color: 1, alpha: 0.3, part: 'critical' }],
    curves: [{ points: [[0, 1], ...ksLine()], color: 0, width: 2, part: 'limit' }],
    lines: [{ a: critical, b: 0, along: 'y', color: 1, width: 1.2, dashed: true, part: 'critical' }],
    markers: [{ x: Math.min(stat, 3), y: chance, color: 1, radius: 6, part: 'statistic', say: () => `√n D = ${c.F.num(stat, 2)}: p = ${c.F.sig(chance, 2)}` }],
  };
};

const ksFormula = explain(
  ['Quando KS vede che la legge è sbagliata?', 'When does KS see that the law is wrong?'],
  {
    pieces: {
      limit: { line: 0, text: 'P(√n D_n > x) → 2 Σ_(k≥1) (-1)^(k-1) e^(-2k²x²)' },
      critical: { line: 0, text: ['valore critico al 5%: 1,358', '5% critical value 1.358'] },
    },
    params: { size: KS_FIRST },
    controls: (c) => [slider('size', KS_SIZES, (v, F) => [`Valori: n = ${F.int(v)}`, `Values: n = ${F.int(v)}`])(c)],
    data: (p) => ksAt(p.size),
    figure: ksFigure,
    label: ['La legge limite di Kolmogorov, P(√n D_n > x), con la coda del 5% e il punto di dati a code pesanti con n valori', 'Kolmogorov\'s limit law, P(√n D_n > x), with the 5% tail and the point of heavy-tailed data with n values'],
  },
  tell((c) => [
    `La curva dice quanto spesso √n D_n supera x se i dati vengono davvero dalla legge. Il punto rosso è un campione a code pesanti con n = ${c.F.int(c.data.size)}, se D_n fosse la distanza vera, ${c.F.num(c.data.distance, 3)}.`,
    `The curve says how often √n D_n exceeds x if the data really come from the law. The red point is a heavy-tailed sample with n = ${c.F.int(c.data.size)}, if D_n were the true distance, ${c.F.num(c.data.distance, 3)}.`,
  ]),
  light('limit', [
    'Kolmogorov trovò questa legge limite nel 1933: una serie a segni alterni che non dipende da F, e vale per ogni legge continua.',
    'Kolmogorov found this limit law in 1933: an alternating series that does not depend on F, and holds for every continuous law.',
  ]),
  light('critical', (c) => [
    `Oltre ${c.F.num(c.data.critical, 3)} la curva lascia il 5%, la coda rossa: se √n D_n lo supera, la legge si rifiuta al 5%.`,
    `Beyond ${c.F.num(c.data.critical, 3)} the curve leaves 5%, the red tail: if √n D_n exceeds it, the law is rejected at 5%.`,
  ]),
  pick(
    (c) => [`Con n = ${c.F.int(KS_FIRST)} valori a code pesanti, KS li rifiuta?`, `With n = ${c.F.int(KS_FIRST)} heavy-tailed values, does KS reject?`],
    [
      [(c) => [`No: √n D = ${c.F.num(ksAt(KS_FIRST).stat, 2)}`, `No: √n D = ${c.F.num(ksAt(KS_FIRST).stat, 2)}`], true, (c) => [`${c.F.num(ksAt(KS_FIRST).stat, 2)} è sotto ${c.F.num(ksCritical(), 3)}: con ${c.F.int(KS_FIRST)} valori la differenza non si vede ancora.`, `${c.F.num(ksAt(KS_FIRST).stat, 2)} is below ${c.F.num(ksCritical(), 3)}: with ${c.F.int(KS_FIRST)} values the difference does not show yet.`]],
      [['Sì, subito', 'Yes, at once'], false, (c) => [`√n D = ${c.F.num(ksAt(KS_FIRST).stat, 2)} resta sotto la soglia ${c.F.num(ksCritical(), 3)}: servono più valori.`, `√n D = ${c.F.num(ksAt(KS_FIRST).stat, 2)} stays below the threshold ${c.F.num(ksCritical(), 3)}: more values are needed.`]],
      [['Mai, a nessun n', 'Never, at any n'], false, ['√n D cresce con la radice di n: prima o poi supera la soglia.', '√n D grows with the square root of n: sooner or later it passes the threshold.']],
    ],
  ),
  move('size', (p) => p.size >= 400, ['Portate i valori ad almeno n = 400.', 'Bring the values to at least n = 400.'], {
    after: (c) => [
      `Con n = ${c.F.int(c.data.size)}: √n D = ${c.F.num(c.data.stat, 2)}, p = ${c.F.sig(c.data.chance, 2)}. ${c.data.stat > c.data.critical ? 'Oltre la soglia: la legge normale si rifiuta.' : 'Sotto la soglia: non si rifiuta ancora.'}`,
      `With n = ${c.F.int(c.data.size)}: √n D = ${c.F.num(c.data.stat, 2)}, p = ${c.F.sig(c.data.chance, 2)}. ${c.data.stat > c.data.critical ? 'Beyond the threshold: the normal law is rejected.' : 'Below the threshold: not rejected yet.'}`,
    ],
  }),
  so([
    'Quando √n D_n supera 1,358: la distanza resta, la radice di n cresce, e con più dati si vedono differenze sempre più piccole.',
    'When √n D_n passes 1.358: the distance stays, the square root of n grows, and with more data ever smaller differences show.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-riemann': riemannSection,
  'th-riemann/formula-1': riemannFormula,
  'th-lebesgue': lebesgueSection,
  'th-lebesgue/formula-1': lebesgueFormula,
  'th-practice': practiceSection,
  'th-practice/formula-1': practiceFormula,
  'th-pathological': pathologicalSection,
  'th-mc': mcSection,
  'th-cdf': cdfSection,
  'th-cdf/formula-1': cdfFormula,
  'th-liouville': liouvilleSection,
  'th-liouville/formula-1': liouvilleFormula,
  'th-rules': rulesSection,
  'th-rules/formula-1': rulesFormula,
  'th-gauss': gaussSection,
  'th-gauss/formula-1': gaussFormula,
  'th-infinity': infinitySection,
  'th-series': seriesSection,
  'th-series/formula-1': seriesFormula,
  'th-tails': tailsSection,
  'th-newton': newtonSection,
  'th-newton/formula-1': newtonFormula,
  'th-ks': ksSection,
  'th-ks/formula-1': ksFormula,
});

export default GUIDES;
