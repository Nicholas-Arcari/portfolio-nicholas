// src/pages/statistics/theory/guides/homework1.js
// Le guide della teoria dell'Homework #1.1, per chi non conosce la
// crittografia: di ogni sezione, riquadro di formule e tabella la domanda a
// cui risponde, e pochi passi con parole di tutti i giorni
// (chartkit/kitSteps.js, explain). La chiave e' il posto del testo:
// 'sezione', 'sezione/formula-1' e 'sezione/table-1', contati dentro la
// sezione (TheoryPage.jsx). I pezzi di una formula si trovano dal loro testo,
// uguale nelle due lingue o scritto in tutte e due; quelli di una tabella da
// righe, colonne e caselle; quelli di una sezione dai blocchi. I piccoli
// grafici disegnano quello che dice il testo, con le parti chiamate come i
// suoi pezzi, cosi' che si accendono insieme; i loro comandi esistono solo
// nella guida. I numeri vengono dalla libreria dell'homework, con la curva,
// il punto base e la chiave della consegna: nessuno e' scritto a mano. La
// pagina carica queste guide dopo di se' (Theory1.jsx).
import * as hw from '../../hw1/homework1.js';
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

/** The curve, the base point and the key of the assignment: y² = x³ + 7 mod 17, G = (1, 5), k = 6. */
const { p: P, G, k: KEY } = hw.TASK;
const toy = once(() => hw.makeCurve(hw.TASK.p, hw.TASK.b, hw.TASK.a));

/** What the page knows of the toy curve: its points, how many with O, the order of G and the hasse bounds. */
const toyFacts = once(() => {
  const curve = toy();
  const count = hw.groupOrder(curve);
  const spread = 2 * Math.sqrt(P);
  return { points: hw.curvePoints(curve), count, order: hw.pointOrder(G, curve), low: Math.ceil(P + 1 - spread), high: Math.floor(P + 1 + spread) };
});

/** mG, or null for O. */
const times = byKey((m) => hw.scalarMultiply(m, G, toy()));

/** A point as the page writes it. */
const shown = (Q) => (Q ? `(${Q.x}, ${Q.y})` : 'O');

/** The grid of the toy curve: every value of x and y, from 0 to p - 1, and its ticks. */
const GRID = Object.freeze({ x0: -0.6, x1: P - 0.4, y0: -0.6, y1: P - 0.4, xTicks: [0, 4, 8, 12, 16], yTicks: [0, 4, 8, 12, 16], aspect: [0.56, 0.92] });

/** The points of the toy curve as a grey layer that names them under the pointer. */
const curveLayer = () => {
  const { points } = toyFacts();
  return { xs: points.map((q) => q.x), ys: points.map((q) => q.y), color: 6, size: 3.5, say: (x, y) => `(${x}, ${y})` };
};

// ---------------------------------------------------------------------------
// 1.1 Crittografia a chiave pubblica in Ethereum
// ---------------------------------------------------------------------------

const pkcSection = explain(
  ['Come si legano una chiave privata e una pubblica?', 'How are a private and a public key linked?'],
  { pieces: blocks(3) },
  light('b0', [
    'Ogni utente ha due chiavi: una privata, segreta, e una pubblica. Quello che fa la pubblica (verificare, cifrare) lo produce o lo disfa solo la privata.',
    'Every user has two keys: a private one, secret, and a public one. What the public key does (verify, encrypt) only the private one can produce or undo.',
  ]),
  light('b1', [
    'In Ethereum la chiave privata è un intero k a caso fra 1 e n - 1, con n ≈ 2^256; la pubblica è il punto Q = kG, e l\'indirizzo viene dall\'hash di Q.',
    'In Ethereum the private key is a random integer k between 1 and n - 1, with n ≈ 2^256; the public one is the point Q = kG, and the address comes from the hash of Q.',
  ]),
  pick(
    ['Che cosa protegge la chiave privata?', 'What protects the private key?'],
    [
      [['Tornare da Q a k è impraticabile', 'Going back from Q to k is impractical'], true, ['È il logaritmo discreto su curva ellittica: con n ≈ 2^256 nessun algoritmo noto ci arriva.', 'It is the elliptic-curve discrete logarithm: with n ≈ 2^256 no known algorithm gets there.']],
      [['Q resta segreta', 'Q stays secret'], false, ['Q è pubblica per definizione: si mostra a tutti.', 'Q is public by definition: it is shown to everyone.']],
      [['k è un numero piccolo', 'k is a small number'], false, ['Al contrario: k è a caso fra circa 2^256 valori.', 'The opposite: k is random among about 2^256 values.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Calcolare Q = kG è veloce; recuperare k da Q è impraticabile per n grande. In questo senso k → kG è una funzione a senso unico.',
    'Computing Q = kG is fast; recovering k from Q is impractical for large n. In this sense k → kG is a one-way function.',
  ]),
  so([
    'Con un\'asimmetria: Q = kG si calcola in fretta, k da Q no. La pubblica si mostra, la privata resta al sicuro.',
    'With an asymmetry: Q = kG is quick to compute, k from Q is not. The public key is shown, the private one stays safe.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 Curve ellittiche su un campo finito
// ---------------------------------------------------------------------------

const curvesSection = explain(
  ['Che cos\'è una curva ellittica modulo p?', 'What is an elliptic curve modulo p?'],
  { pieces: blocks(4), data: toyFacts },
  light('b0', [
    'Una curva ellittica modulo p: le soluzioni di y² = x³ + ax + b più un punto all\'infinito O. secp256k1 e la curva giocattolo hanno la stessa equazione, y² = x³ + 7.',
    'An elliptic curve modulo p: the solutions of y² = x³ + ax + b plus a point at infinity O. secp256k1 and the toy curve have the same equation, y² = x³ + 7.',
  ]),
  light('b1', [
    'I punti si sommano con la regola della corda e della tangente: O fa da zero, -P ha la stessa x di P, e tre punti allineati sommano a O.',
    'Points are added with the chord and tangent rule: O acts as zero, -P has the same x as P, and three aligned points add up to O.',
  ]),
  pick(
    ['Quanti punti può avere una curva modulo 17?', 'How many points can a curve modulo 17 have?'],
    [
      [(c) => [`Fra ${c.data.low} e ${c.data.high}`, `Between ${c.data.low} and ${c.data.high}`], true, ['Hasse: il numero di punti dista da p + 1 al più 2√p. Questa ne ha proprio p + 1.', 'Hasse: the number of points is within 2√p of p + 1. This one has exactly p + 1.']],
      [['Esattamente 17', 'Exactly 17'], false, ['Non c\'è un numero fisso: dipende dalla curva, sempre vicino a p + 1.', 'There is no fixed number: it depends on the curve, always close to p + 1.']],
      [['Fino a 289, tutta la griglia', 'Up to 289, the whole grid'], false, ['Per ogni x ci sono al più due y: i punti sono circa p, non p².', 'For each x there are at most two values of y: the points are about p, not p².']],
    ],
    { hide: 'b3' },
  ),
  light('b3', (c) => [
    `Modulo p la retta si avvolge sulla griglia, ma le formule sono le stesse. Hasse: i punti distano da p + 1 al più 2√p; qui sono ${c.F.int(c.data.count)}, compreso O.`,
    `Modulo p the line wraps around the grid, but the formulas are the same. Hasse: the points are within 2√p of p + 1; here there are ${c.F.int(c.data.count)}, O included.`,
  ]),
  so([
    'Le soluzioni di y² = x³ + ax + b modulo p, più O: punti che si sommano con le stesse formule dei numeri reali.',
    'The solutions of y² = x³ + ax + b modulo p, plus O: points that are added with the same formulas as over the reals.',
  ]),
);

/** The second point of the chart, as a multiple of G: G itself (doubling), two chords and -G (the vertical line). */
const SECOND = Object.freeze([1, 3, 6, 8]);

/** P = G plus Q = mG on the toy curve, with the library: the kind of sum, λ, the third point of the line and the result. */
const sumWith = byKey((m) => {
  const Q = times(m);
  const d = hw.addDetailed(G, Q, toy());
  return { m, Q, kind: d.kind, lam: d.lambda, third: d.third, sum: d.result };
});

/** The pieces of y = lam x + c inside the grid: a line modulo p leaves at the top and comes back at the bottom. */
const wrappedLine = (lam, c0) => {
  const [lo, hi] = [GRID.y0, GRID.y1];
  const out = [];
  for (let turn = -1; turn <= lam + 1; turn++) {
    const a = Math.max(GRID.x0, (lo - c0 + P * turn) / lam);
    const b = Math.min(GRID.x1, (hi - c0 + P * turn) / lam);
    if (b > a) out.push([[a, lam * a + c0 - P * turn], [b, lam * b + c0 - P * turn]]);
  }
  return out;
};

const chordFigure = (c) => {
  const { Q, kind, lam, third, sum } = c.data;
  const part = kind === 'double' ? 'tangent' : kind === 'inverse' ? 'identity' : 'chord';
  const label = (point, text, color, dy = -7) => ({ x: point.x, y: point.y, text, color, bold: true, dx: 7, dy });
  const base = {
    ...GRID,
    xName: 'x',
    yName: 'y',
    points: [curveLayer()],
    markers: [{ x: G.x, y: G.y, color: 0, radius: 6, say: () => `P = ${shown(G)}` }],
    texts: [label(G, 'P', 0)],
  };
  if (kind === 'inverse') {
    return {
      ...base,
      lines: [{ a: G.x, b: 0, along: 'y', color: 1, width: 2, part }],
      markers: [...base.markers, { x: Q.x, y: Q.y, color: 0, radius: 6, say: () => `Q = -P = ${shown(Q)}` }],
      texts: [...base.texts, label(Q, 'Q = -P', 0, 14), { x: G.x, y: GRID.y1 - 0.8, text: 'P + Q = O', color: 1, bold: true, dx: 7, dy: 4, part }],
    };
  }
  const c0 = hw.mod(G.y - lam * G.x, P);
  const hits = Array.from({ length: P }, (_, x) => [x, hw.mod(lam * x + c0, P)]);
  return {
    ...base,
    curves: wrappedLine(lam, c0).map((points) => ({ points, color: 0, width: 1.6, part })),
    points: [...base.points, { xs: hits.map((h) => h[0]), ys: hits.map((h) => h[1]), color: 0, size: 2, part }],
    segments: [{ list: [third.x, third.y, sum.x, sum.y], color: 1, part: 'result' }],
    markers: [
      ...base.markers,
      ...(kind === 'double' ? [] : [{ x: Q.x, y: Q.y, color: 0, radius: 6, say: () => `Q = ${shown(Q)}` }]),
      { x: third.x, y: third.y, color: 6, radius: 5, part: 'result', say: () => inLang(c, [`il terzo punto della retta, ${shown(third)}`, `the third point of the line, ${shown(third)}`]) },
      { x: sum.x, y: sum.y, color: 1, radius: 6, part: 'result', say: () => `P + Q = ${shown(sum)}` },
    ],
    texts: [
      ...base.texts,
      ...(kind === 'double' ? [] : [label(Q, 'Q', 0)]),
      label(sum, kind === 'double' ? '2P' : 'P + Q', 1, sum.y < third.y ? 16 : -7),
    ],
  };
};

const curvesFormula = explain(
  ['Come si sommano due punti modulo p?', 'How are two points added modulo p?'],
  {
    pieces: {
      chord: { line: 0 },
      tangent: { line: 1 },
      result: { line: 2 },
      identity: { line: 3 },
      inverse: { line: 4 },
    },
    params: { m: SECOND[1] },
    controls: (c) => [slider('m', SECOND, (v) => {
      if (v === 1) return ['Q = P: il raddoppio', 'Q = P: doubling'];
      if (v === hw.pointOrder(G, toy()) - 1) return ['Q = -P', 'Q = -P'];
      return [`Q = ${v}G = ${shown(times(v))}`, `Q = ${v}G = ${shown(times(v))}`];
    })(c)],
    data: (p) => sumWith(p.m),
    figure: chordFigure,
    label: ['I punti della curva y² = x³ + 7 modulo 17 sulla griglia: la retta per P e Q, che si avvolge, il terzo punto e P + Q', 'The points of the curve y² = x³ + 7 modulo 17 on the grid: the line through P and Q, which wraps around, the third point and P + Q'],
  },
  tell([
    'Il grafico: i punti della curva y² = x³ + 7 modulo 17, P = G e un secondo punto Q. La retta per P e Q esce in alto e rientra in basso: si avvolge sulla griglia.',
    'The chart: the points of the curve y² = x³ + 7 modulo 17, P = G and a second point Q. The line through P and Q leaves at the top and comes back at the bottom: it wraps around the grid.',
  ]),
  light('chord', (c) => [
    `Per due punti diversi λ è la pendenza della retta che li unisce, con la divisione fatta modulo 17: qui λ = ${c.data.lam === null ? '-' : c.F.int(c.data.lam)}.`,
    `For two different points λ is the slope of the line through them, with the division done modulo 17: here λ = ${c.data.lam === null ? '-' : c.F.int(c.data.lam)}.`,
  ]),
  light('result', [
    'x_R e y_R danno il terzo punto della retta già ribaltato: P + Q è il simmetrico del terzo punto, con la y cambiata di segno modulo 17.',
    'x_R and y_R give the third point of the line already flipped: P + Q is the mirror image of the third point, with y changed in sign modulo 17.',
  ]),
  pick(
    ['Che cosa succede se Q = P?', 'What happens if Q = P?'],
    [
      [['Si usa la tangente: è il raddoppio', 'The tangent is used: it is doubling'], true, ['Per un punto solo passano infinite rette: si prende la tangente, con la pendenza della seconda riga.', 'Infinitely many lines pass through one point: the tangent is taken, with the slope of the second line.']],
      [['La somma non esiste', 'The sum does not exist'], false, ['Esiste: è 2P, e serve a ogni passo di double-and-add.', 'It exists: it is 2P, and every step of double-and-add needs it.']],
      [['Si ottiene O', 'It gives O'], false, ['O viene da P + (-P), con la retta verticale, non da P + P.', 'O comes from P + (-P), with the vertical line, not from P + P.']],
    ],
  ),
  move('m', (p) => p.m === SECOND[0], ['Prendete Q = P.', 'Take Q = P.'], {
    after: (c) => [
      `Con Q = P la retta è la tangente in P, con λ = ${c.F.int(c.data.lam)}: P + P = 2G = ${shown(c.data.sum)}.`,
      `With Q = P the line is the tangent at P, with λ = ${c.F.int(c.data.lam)}: P + P = 2G = ${shown(c.data.sum)}.`,
    ],
  }),
  light('inverse', [
    'Dividere modulo p vuol dire moltiplicare per l\'inverso: z^(p-2) mod p per il piccolo teorema di Fermat, oppure con l\'algoritmo di Euclide esteso.',
    'Dividing modulo p means multiplying by the inverse: z^(p-2) mod p by Fermat\'s little theorem, or with the extended Euclidean algorithm.',
  ]),
  so([
    'Con la regola della corda e della tangente: le stesse formule dei numeri reali, con ogni divisione fatta modulo p.',
    'With the chord and tangent rule: the same formulas as over the reals, with every division done modulo p.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 La curva giocattolo della consegna
// ---------------------------------------------------------------------------

const toySection = explain(
  ['Che cosa ha di speciale la curva della consegna?', 'What is special about the assignment\'s curve?'],
  { pieces: blocks(4), data: toyFacts },
  light('b0', (c) => [
    `La consegna usa y² = x³ + 7 modulo ${P}, G = ${shown(G)} e k = ${KEY}. La curva ha ${c.F.int(c.data.count)} punti compreso O; G ne genera ${c.F.int(c.data.order)}, e ${c.F.int(c.data.order)} divide ${c.F.int(c.data.count)}, come vuole Lagrange.`,
    `The assignment uses y² = x³ + 7 modulo ${P}, G = ${shown(G)} and k = ${KEY}. The curve has ${c.F.int(c.data.count)} points with O; G generates ${c.F.int(c.data.order)} of them, and ${c.F.int(c.data.order)} divides ${c.F.int(c.data.count)}, as Lagrange wants.`,
  ]),
  light('b2', (c) => [
    `La chiave pubblica giocattolo è Q = ${KEY}G = ${shown(times(KEY))}. kG e (${c.data.order} - k)G sono opposti: stessa x, y opposta. Per questo la sola x non identifica la chiave.`,
    `The toy public key is Q = ${KEY}G = ${shown(times(KEY))}. kG and (${c.data.order} - k)G are opposite: same x, opposite y. That is why x alone does not identify the key.`,
  ]),
  pick(
    ['Perché questa curva è debole anche in teoria?', 'Why is this curve weak even in theory?'],
    [
      [['È supersingolare: c\'è l\'attacco MOV', 'It is supersingular: MOV applies'], true, ['Con #E = p + 1 il logaritmo discreto si sposta in F_(p²), dove ci sono algoritmi più veloci.', 'With #E = p + 1 the discrete logarithm moves to F_(p²), where faster algorithms exist.']],
      [['Ha un numero pari di punti', 'It has an even number of points'], false, ['Conta che #E = p + 1: è questo a renderla supersingolare.', 'What counts is #E = p + 1: that is what makes it supersingular.']],
      [['Usa b = 7', 'It uses b = 7'], false, ['Anche secp256k1 usa b = 7: il problema è p ≡ 2 mod 3.', 'secp256k1 uses b = 7 too: the problem is p ≡ 2 mod 3.']],
    ],
    { hide: 'b3' },
  ),
  light('b3', (c) => [
    `#E = ${c.F.int(c.data.count)} = p + 1: la curva è supersingolare, e l'attacco MOV la indebolisce. Ma con ${c.F.int(c.data.order)} chiavi non serve nessun attacco: si provano tutte.`,
    `#E = ${c.F.int(c.data.count)} = p + 1: the curve is supersingular, and the MOV attack weakens it. But with ${c.F.int(c.data.order)} keys no attack is needed: they are all tried.`,
  ]),
  so([
    'È piccola, poche chiavi, e per di più supersingolare: buona per vedere i conti, inutile per proteggere qualcosa.',
    'It is small, few keys, and supersingular too: good for seeing the computations, useless for protecting anything.',
  ]),
);

/** The multiples of G that the chart can light: every k from 1 to the order of G minus 1. */
const MULTIPLES = once(() => Array.from({ length: toyFacts().order - 1 }, (_, i) => i + 1));

/** kG and its opposite (n - k)G, n the order of G. */
const pairAt = byKey((k) => {
  const { order } = toyFacts();
  return { k, here: times(k), mate: order - k, there: times(order - k), order };
});

const multiplesFigure = (c) => {
  const { k, here, mate, there, order } = c.data;
  const ks = MULTIPLES();
  return {
    ...GRID,
    xName: 'x',
    yName: 'y',
    points: [curveLayer()],
    segments: [{ list: [here.x, here.y, there.x, there.y], color: 3, part: 'key' }],
    markers: ks.map((j) => {
      const Q = times(j);
      const color = j === k ? 1 : j === mate ? 3 : 0;
      return { x: Q.x, y: Q.y, color, radius: j === k || j === mate ? 7 : 5, part: j === k || j === mate ? 'key' : 'cycle', say: () => `${j}G = ${shown(Q)}` };
    }),
    texts: ks.map((j) => {
      const Q = times(j);
      const upper = Q.y > times(order - j).y;
      const dy = Q.y >= P - 2 ? 4 : upper ? -6 : 14;
      return { x: Q.x, y: Q.y, text: j === 1 ? 'G' : `${j}G`, color: j === k ? 1 : j === mate ? 3 : 0, bold: j === k, dx: 8, dy, part: j === k || j === mate ? 'key' : 'cycle' };
    }),
  };
};

const toyFormula = explain(
  ['Che punti si ottengono sommando G a se stesso?', 'What points come from adding G to itself?'],
  {
    pieces: {
      first: { line: 0 },
      second: { line: 1 },
      key: { line: 1, text: '6G = (5, 8)' },
      last: { line: 2 },
      zero: { line: 2, text: '9G = O' },
    },
    params: { k: 2 },
    controls: (c) => [slider('k', MULTIPLES(), (v) => [`k = ${v}: ${v}G = ${shown(times(v))}`, `k = ${v}: ${v}G = ${shown(times(v))}`])(c)],
    data: (p) => pairAt(p.k),
    figure: multiplesFigure,
    label: ['I punti della curva modulo 17 e, in blu, i multipli di G; in rosso kG e in giallo il suo opposto, con la stessa x', 'The points of the curve modulo 17 and, in blue, the multiples of G; in red kG and in yellow its opposite, with the same x'],
  },
  tell((c) => [
    `Il grafico: i punti della curva modulo ${P} e, in blu, i multipli di G = ${shown(G)}, da G a ${c.F.int(c.data.order - 1)}G. Il successivo, ${c.F.int(c.data.order)}G, è il punto all'infinito O.`,
    `The chart: the points of the curve modulo ${P} and, in blue, the multiples of G = ${shown(G)}, from G to ${c.F.int(c.data.order - 1)}G. The next one, ${c.F.int(c.data.order)}G, is the point at infinity O.`,
  ]),
  light(['first', 'second', 'last'], [
    'Ogni passo somma G: 2G = G + G con la tangente, poi una corda alla volta. Le coordinate restano fra 0 e 16, e i punti saltano qua e là sulla griglia.',
    'Every step adds G: 2G = G + G with the tangent, then one chord at a time. The coordinates stay between 0 and 16, and the points jump around the grid.',
  ]),
  pick(
    (c) => [`Dopo ${c.data.order}G = O, che cosa dà ${c.data.order + 1}G?`, `After ${c.data.order}G = O, what does ${c.data.order + 1}G give?`],
    [
      [['Di nuovo G', 'G again'], true, ['O è lo zero dei punti: O + G = G, e i multipli ricominciano il giro.', 'O is the zero of the points: O + G = G, and the multiples start the round again.']],
      [['Un punto nuovo', 'A new point'], false, ['I punti che si raggiungono da G sono finiti: dopo O si ricomincia.', 'The points reachable from G are finite: after O it starts again.']],
      [['Ancora O', 'O again'], false, ['O è l\'elemento neutro: O + G = G, non O.', 'O is the identity: O + G = G, not O.']],
    ],
  ),
  move('k', (p) => p.k === KEY, [`Portate k a ${KEY}, la chiave della consegna.`, `Bring k to ${KEY}, the assignment's key.`], {
    after: (c) => [
      `${KEY}G = ${shown(c.data.here)}, la chiave pubblica della consegna. Il suo opposto è ${c.data.mate}G = ${shown(c.data.there)}: stessa x e y opposta, perché ${KEY} + ${c.data.mate} = ${c.data.order}.`,
      `${KEY}G = ${shown(c.data.here)}, the assignment's public key. Its opposite is ${c.data.mate}G = ${shown(c.data.there)}: same x and opposite y, because ${KEY} + ${c.data.mate} = ${c.data.order}.`,
    ],
  }),
  light('key', [
    'Per questo la sola x non identifica la chiave: kG e il suo opposto la condividono, e le firme ECDSA, che usano solo una x, portano un bit di recupero.',
    'That is why x alone does not identify the key: kG and its opposite share it, and ECDSA signatures, which use only an x, carry a recovery bit.',
  ]),
  light('zero', (c) => [
    `Con solo ${c.F.int(c.data.order)} chiavi possibili non serve nessun attacco: provarle tutte è immediato. La chiave giocattolo non è affatto a senso unico.`,
    `With only ${c.F.int(c.data.order)} possible keys no attack is needed: trying them all is instant. The toy key is not one-way at all.`,
  ]),
  so((c) => [
    `${c.F.int(c.data.order)} punti, da G a ${c.F.int(c.data.order)}G = O, poi si ricomincia: il sottogruppo di G ha ordine ${c.F.int(c.data.order)}, che divide i ${c.F.int(toyFacts().count)} punti della curva.`,
    `${c.F.int(c.data.order)} points, from G to ${c.F.int(c.data.order)}G = O, then it starts again: the subgroup of G has order ${c.F.int(c.data.order)}, which divides the ${c.F.int(toyFacts().count)} points of the curve.`,
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 Calcolare kG: somme ripetute e double-and-add
// ---------------------------------------------------------------------------

/** The operations of the assignment's k with the library: k - 1 additions one by one, and those of double-and-add. */
const keyCost = once(() => ({
  repeated: hw.multiples(KEY, G, toy()).length - 1,
  fast: hw.doubleAndAdd(KEY, G, toy()).steps.filter((s) => s.op !== 'load').length,
}));

const daddSection = explain(
  ['Come si calcola kG quando k è enorme?', 'How is kG computed when k is huge?'],
  { pieces: blocks(3), data: keyCost },
  light('b0', [
    'Sommare G una volta alla volta costa k - 1 somme: va bene per k = 6, è impossibile per k ≈ 2^256. Double-and-add legge invece k in binario.',
    'Adding G one time after another costs k - 1 additions: fine for k = 6, impossible for k ≈ 2^256. Double-and-add reads k in binary instead.',
  ]),
  light('b1', (c) => [
    `Per k = ${KEY}: ${c.F.int(c.data.fast)} operazioni invece di ${c.F.int(c.data.repeated)} somme. Poco, qui; con 256 bit la differenza diventa enorme.`,
    `For k = ${KEY}: ${c.F.int(c.data.fast)} operations instead of ${c.F.int(c.data.repeated)} additions. Little, here; with 256 bits the difference becomes huge.`,
  ]),
  pick(
    ['Perché le librerie vere lavorano a tempo costante?', 'Why do real libraries run in constant time?'],
    [
      [['Perché i tempi non rivelino k', 'So that timing does not reveal k'], true, ['Se una somma in più si vede nel tempo, chi misura legge i bit 1 di k.', 'If an extra addition shows in the timing, whoever measures reads the 1 bits of k.']],
      [['Per andare più veloci', 'To go faster'], false, ['Il tempo costante costa un po\' di più: serve alla sicurezza, non alla velocità.', 'Constant time costs a little more: it serves security, not speed.']],
      [['Per risparmiare memoria', 'To save memory'], false, ['La memoria non c\'entra: conta che il tempo non dipenda dai bit di k.', 'Memory is beside the point: what counts is that time does not depend on the bits of k.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Al più circa 512 operazioni per una chiave di 256 bit. Le librerie vere usano anche algoritmi a tempo costante e coordinate che evitano gli inversi.',
    'At most about 512 operations for a 256-bit key. Real libraries also use constant-time algorithms and coordinates that avoid inverses.',
  ]),
  so([
    'Raddoppiando a ogni bit di k e sommando G sui bit 1: circa 2 log2 k operazioni invece di k - 1.',
    'Doubling at every bit of k and adding G on the 1 bits: about 2 log2 k operations instead of k - 1.',
  ]),
);

/** The sizes of k the chart can show, in bits: the assignment's, then larger and larger. */
const KEY_BITS = once(() => [hw.bitLength(KEY), 16, 64, 256]);

/** The operations for the largest k of b bits: 2^b - 2 additions one by one, 2(b - 1) with double-and-add; and a year at 10^9 operations per second. */
const YEAR = Math.log10(1e9 * 365.25 * 24 * 3600);
const costAt = byKey((bits) => ({ bits, slow: bits * Math.log10(2) + Math.log10(1 - 2 ** (1 - bits)), quick: 2 * (bits - 1) }));

const costFigure = (c) => {
  const { bits, slow, quick } = c.data;
  const span = Array.from({ length: 128 }, (_, i) => 2 + 2 * i);
  return {
    x0: 0,
    x1: 256,
    y0: -8,
    y1: 80,
    xTicks: [0, 64, 128, 192, 256],
    yTicks: [0, 20, 40, 60, 80],
    yFormat: (v) => (v === 0 ? '1' : `10^${v}`),
    xName: inLang(c, ['bit di k', 'bits of k']),
    lines: [
      { a: YEAR, b: 0, along: 'x', color: 6, width: 1, dashed: true },
      { a: bits, b: 0, along: 'y', color: 6, width: 1, dashed: true },
    ],
    curves: [
      { points: span.map((b) => [b, costAt(b).slow]), color: 1, width: 2, part: 'repeated' },
      { points: span.map((b) => [b, Math.log10(costAt(b).quick)]), color: 0, width: 2, part: 'double' },
    ],
    markers: [
      { x: bits, y: slow, color: 1, radius: 5, part: 'repeated', say: () => inLang(c, [`circa 10^${c.F.num(slow, 1)} somme`, `about 10^${c.F.num(slow, 1)} additions`]) },
      { x: bits, y: Math.log10(quick), color: 0, radius: 5, part: 'double', say: () => inLang(c, [`${c.F.int(quick)} operazioni`, `${c.F.int(quick)} operations`]) },
    ],
    texts: [{ x: 4, y: YEAR, text: inLang(c, ['un anno a 10^9 al secondo', 'a year at 10^9 per second']), color: 6, dy: -6 }],
  };
};

const daddFormula = explain(
  ['Quante operazioni servono per calcolare kG?', 'How many operations does computing kG take?'],
  {
    pieces: {
      binary: { line: 0 },
      start: { line: 1 },
      double: { lines: [2, 3] },
      add: { line: 2, text: ['somma G → 3G = (5, 9)', 'add G → 3G = (5, 9)'] },
    },
    params: { bits: hw.bitLength(KEY) },
    controls: (c) => [slider('bits', KEY_BITS(), (v, F) => [`k di ${F.int(v)} bit`, `A ${F.int(v)}-bit k`])(c)],
    data: (p) => costAt(p.bits),
    figure: costFigure,
    label: ['Le operazioni che servono al più per calcolare kG con k di b bit, su una scala di potenze di 10: sommando G una volta alla volta e con double-and-add', 'The most operations needed to compute kG with a b-bit k, on a scale of powers of 10: adding G one time after another and with double-and-add'],
  },
  light(['binary', 'start'], [
    'Si scrive k in binario, 6 = 110, e si parte da R = G, perché il primo bit è sempre 1.',
    'k is written in binary, 6 = 110, and one starts from R = G, because the first bit is always 1.',
  ]),
  light('double', () => [
    `A ogni bit si raddoppia R; se il bit è 1 si somma anche G. Così si arriva a ${KEY}G = ${shown(times(KEY))} con ${keyCost().fast} operazioni invece di ${keyCost().repeated}.`,
    `At every bit R is doubled; if the bit is 1, G is added too. So ${KEY}G = ${shown(times(KEY))} is reached with ${keyCost().fast} operations instead of ${keyCost().repeated}.`,
  ]),
  tell([
    'Il grafico: quante operazioni servono al più per una k di b bit, in potenze di 10: in rosso sommando G una volta alla volta, in blu con double-and-add.',
    'The chart: how many operations a b-bit k takes at most, in powers of 10: in red adding G one time after another, in blue with double-and-add.',
  ]),
  pick(
    ['Con una chiave di 256 bit, quante operazioni fa double-and-add?', 'With a 256-bit key, how many operations does double-and-add do?'],
    [
      [['Al più circa 510', 'At most about 510'], true, ['Un raddoppio per bit e al più una somma: 2(256 - 1), un attimo per un computer.', 'One doubling per bit and at most one addition: 2(256 - 1), an instant for a computer.']],
      [['Circa 2^256', 'About 2^256'], false, ['Quelle sono le somme una dopo l\'altra: un numero di 78 cifre.', 'Those are the additions one after another: a 78-digit number.']],
      [['Circa 2^128', 'About 2^128'], false, ['2^128 è il costo per tornare indietro, da Q a k, non per andare avanti.', '2^128 is the cost of going back, from Q to k, not of going forward.']],
    ],
    { hide: 'double' },
  ),
  move('bits', (p) => p.bits >= KEY_BITS().at(-1), ['Portate k a 256 bit.', 'Bring k to 256 bits.'], {
    after: (c) => [
      `Con ${c.F.int(c.data.bits)} bit: circa 10^${c.F.int(c.data.slow)} somme una dopo l'altra, contro ${c.F.int(c.data.quick)} operazioni. Andare avanti è facile; difficile è tornare indietro.`,
      `With ${c.F.int(c.data.bits)} bits: about 10^${c.F.int(c.data.slow)} additions one after another, against ${c.F.int(c.data.quick)} operations. Going forward is easy; going back is what is hard.`,
    ],
  }),
  so([
    'Circa 2 log2 k: un raddoppio per bit e una somma per ogni bit 1. Sommando G una volta alla volta servirebbero k - 1 somme.',
    'About 2 log2 k: one doubling per bit and one addition per 1 bit. Adding G one time after another would take k - 1 additions.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 Funzione a senso unico o funzione di hash?
// ---------------------------------------------------------------------------

const owfSection = explain(
  ['kG è una funzione di hash?', 'Is kG a hash function?'],
  { pieces: blocks(4), data: toyFacts },
  light('b0', [
    'Una funzione a senso unico si calcola facilmente e si inverte difficilmente; un hash in più comprime, e deve resistere a controimmagini e collisioni.',
    'A one-way function is easy to compute and hard to invert; a hash also compresses, and must resist preimages and collisions.',
  ]),
  light('b2', [
    'kG condivide con gli hash l\'essere a senso unico, ma non la casualità: ha struttura, ed è la struttura a permettere firme e scambio di chiavi.',
    'kG shares being one-way with hashes, but not randomness: it has structure, and the structure is what makes signatures and key exchange possible.',
  ]),
  pick(
    ['Quanto costano gli attacchi generici a secp256k1?', 'How much do generic attacks on secp256k1 cost?'],
    [
      [['Circa 2^128 operazioni', 'About 2^128 operations'], true, ['Circa √n, con n ≈ 2^256; Shoup ha dimostrato che gli algoritmi generici non fanno meglio.', 'About √n, with n ≈ 2^256; Shoup proved that generic algorithms cannot do better.']],
      [['Circa 2^256', 'About 2^256'], false, ['Quello è provare tutte le chiavi: gli attacchi generici ne costano la radice quadrata.', 'That is trying every key: generic attacks cost its square root.']],
      [['Pochi secondi', 'A few seconds'], false, ['Vale per la curva giocattolo, con poche chiavi, non per secp256k1.', 'That holds for the toy curve, with few keys, not for secp256k1.']],
    ],
    { hide: 'b3' },
  ),
  light('b3', (c) => [
    `Gli attacchi generici costano circa √n; strutture speciali permettono attacchi più veloci, ma secp256k1 le evita tutte e tre. Il sottogruppo giocattolo ha ${c.F.int(c.data.order)} elementi.`,
    `Generic attacks cost about √n; special structures allow faster attacks, but secp256k1 avoids all three. The toy subgroup has ${c.F.int(c.data.order)} elements.`,
  ]),
  so([
    'No: è a senso unico come un hash, ma ha struttura algebrica. Per l\'indirizzo Ethereum aggiunge un hash vero, Keccak-256.',
    'No: it is one-way like a hash, but it has algebraic structure. For the Ethereum address a true hash is added, Keccak-256.',
  ]),
);

const owfTable = explain(
  ['In che cosa kG somiglia a un hash, e in che cosa no?', 'How is kG like a hash, and how is it not?'],
  {
    pieces: {
      deterministic: { row: 0 },
      input: { row: 1 },
      output: { row: 2 },
      injective: { row: 3 },
      structure: { row: 4 },
      avalanche: { row: 5 },
      hardness: { row: 6 },
    },
  },
  light('deterministic', [
    'Tutte e due sono deterministiche: lo stesso input dà sempre lo stesso output. Ed entrambe si calcolano in fretta.',
    'Both are deterministic: the same input always gives the same output. And both are quick to compute.',
  ]),
  light(['input', 'output'], [
    'kG prende un intero e dà un punto con struttura algebrica; un hash prende testi di ogni lunghezza e dà bit di lunghezza fissa, d\'aspetto casuale.',
    'kG takes an integer and gives a point with algebraic structure; a hash takes texts of any length and gives fixed-length bits, random-looking.',
  ]),
  pick(
    ['Quale delle due ha collisioni?', 'Which of the two has collisions?'],
    [
      [['L\'hash', 'The hash'], true, ['Comprime infiniti input in un numero finito di uscite: le collisioni esistono, ma devono essere difficili da trovare.', 'It compresses infinitely many inputs into finitely many outputs: collisions exist, but must be hard to find.']],
      [['k → kG', 'k → kG'], false, ['È iniettiva su [1, n - 1]: chiavi diverse danno punti diversi.', 'It is injective on [1, n - 1]: different keys give different points.']],
      [['Nessuna delle due', 'Neither'], false, ['Un hash comprime: per forza due input danno la stessa uscita.', 'A hash compresses: two inputs must give the same output.']],
    ],
    { hide: 'injective' },
  ),
  light('injective', [
    'kG è iniettiva: nessuna collisione. L\'hash comprime, quindi le collisioni esistono: devono solo essere difficili da trovare.',
    'kG is injective: no collisions. The hash compresses, so collisions exist: they must only be hard to find.',
  ]),
  light(['structure', 'avalanche'], [
    'La differenza vera: kG ha struttura, (a + b)G = aG + bG, e nessun effetto valanga; un hash non ha relazioni fra le uscite e cambia metà dei bit.',
    'The real difference: kG has structure, (a + b)G = aG + bG, and no avalanche; a hash has no relation between outputs and flips half the bits.',
  ]),
  light('hardness', [
    'Invertire kG costa circa √n operazioni; un hash di ℓ bit 2^ℓ per le controimmagini e 2^(ℓ/2) per le collisioni.',
    'Inverting kG costs about √n operations; an ℓ-bit hash 2^ℓ for preimages and 2^(ℓ/2) for collisions.',
  ]),
  so([
    'Tutte e due sono a senso unico, ma kG ha struttura e un hash no: per questo Ethereum li usa insieme, Q = kG e poi l\'hash di Q.',
    'Both are one-way, but kG has structure and a hash does not: that is why Ethereum uses them together, Q = kG and then the hash of Q.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 L'esplorazione statistica
// ---------------------------------------------------------------------------

const statsSection = explain(
  ['kG sembra casuale?', 'Does kG look random?'],
  { pieces: blocks(4), data: () => ({ primes: hw.EXTENSION_PRIMES.join(', ') }) },
  light('b0', [
    'L\'esplorazione calcola kG per tanti k e controlla sei proprietà di un\'uscita casuale: distribuzione di x e y, frequenze, bit, uniformità, correlazioni, valanga.',
    'The exploration computes kG for many k and checks six properties of a random output: distribution of x and y, frequencies, bits, uniformity, correlations, avalanche.',
  ]),
  light('b1', [
    'Le x possibili sono circa metà, ogni punto del sottogruppo esce una volta sola, e la struttura (a + b)G = aG + bG è una correlazione fortissima.',
    'Only about half the values of x are possible, every point of the subgroup comes out exactly once, and the structure (a + b)G = aG + bG is a very strong correlation.',
  ]),
  pick(
    ['Con p = 17 il test del chi quadro funziona bene?', 'With p = 17 does the chi-squared test work well?'],
    [
      [['Con cautela: i conteggi sono piccoli', 'With care: the counts are small'], true, ['L\'approssimazione vuole conteggi attesi di almeno circa 5; con pochi punti servono test esatti.', 'The approximation wants expected counts of at least about 5; with few points exact tests are needed.']],
      [['Sempre, senza problemi', 'Always, no problem'], false, ['Con pochi punti l\'approssimazione del chi quadro vacilla.', 'With few points the chi-squared approximation wobbles.']],
      [['Mai', 'Never'], false, ['Si può usare con cautela, o sostituire con test esatti per simulazione.', 'It can be used with care, or replaced by exact tests by simulation.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Tre lezioni: con pochi punti il chi quadro vacilla; le simmetrie violano l\'indipendenza, da qui i test esatti; e superare un test non dice niente sul senso unico.',
    'Three lessons: with few points chi-squared wobbles; the symmetries break independence, hence the exact tests; and passing a test says nothing about one-wayness.',
  ]),
  light('b3', (c) => [
    `Su curve più grandi (p = ${c.data.primes}) le distribuzioni si avvicinano a quelle attese, ma le relazioni algebriche restano identiche.`,
    `On larger curves (p = ${c.data.primes}) the distributions get closer to the expected ones, but the algebraic relations stay exactly the same.`,
  ]),
  so([
    'In alcuni test sì e in altri no, perché ha struttura; e comunque nessun test misura quanto è difficile invertirla.',
    'In some tests yes and in others no, because it has structure; and anyway no test measures how hard it is to invert.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Cronologia
// ---------------------------------------------------------------------------

const historySection = explain(
  ['Da dove vengono le curve e i loro attacchi?', 'Where do the curves and their attacks come from?'],
  { pieces: blocks(1) },
  light('b0', [
    'Dagli attacchi generici degli anni Settanta all\'adozione in Bitcoin ed Ethereum: la storia di secp256k1 è anche quella dei suoi attacchi.',
    'From the generic attacks of the seventies to the adoption in Bitcoin and Ethereum: the story of secp256k1 is also that of its attacks.',
  ]),
  pick(
    ['Quando nascono gli attacchi generici al logaritmo discreto?', 'When were the generic discrete-logarithm attacks born?'],
    [
      [['Negli anni Settanta, prima delle curve', 'In the seventies, before the curves'], true, ['Shanks nel 1971 e Pollard nel 1978: valgono per ogni gruppo, curve comprese.', 'Shanks in 1971 and Pollard in 1978: they work for every group, curves included.']],
      [['Dopo secp256k1', 'After secp256k1'], false, ['Sono molto più vecchi: secp256k1 è del 2000.', 'They are much older: secp256k1 is from 2000.']],
      [['Con Bitcoin', 'With Bitcoin'], false, ['Bitcoin arriva nel 2009, quasi quarant\'anni dopo.', 'Bitcoin arrives in 2009, almost forty years later.']],
    ],
  ),
  so([
    'Prima gli attacchi generici e la chiave pubblica, poi le curve (1985), gli attacchi alle curve speciali e infine secp256k1, che li evita.',
    'First the generic attacks and public keys, then the curves (1985), the attacks on special curves and finally secp256k1, which avoids them.',
  ]),
);

const historyTable = explain(
  ['In che ordine sono arrivati idee e attacchi?', 'In what order did ideas and attacks arrive?'],
  {
    pieces: {
      generic: { row: 0 },
      publicKey: { row: 1 },
      curves: { row: 2 },
      mov: { row: 3 },
      shoup: { row: 4 },
      anomalous: { row: 5 },
      secp: { row: 6 },
      adoption: { row: 7 },
      year: { col: 0 },
    },
  },
  light(['generic', 'publicKey', 'year'], [
    'Negli anni Settanta: gli attacchi generici al logaritmo discreto (Shanks, Pollard) e la crittografia a chiave pubblica (Diffie e Hellman, poi RSA).',
    'In the seventies: the generic attacks on the discrete logarithm (Shanks, Pollard) and public-key cryptography (Diffie and Hellman, then RSA).',
  ]),
  light('curves', [
    '1985: Koblitz e Miller propongono, ognuno per conto suo, la crittografia su curve ellittiche.',
    '1985: Koblitz and Miller independently propose elliptic-curve cryptography.',
  ]),
  pick(
    ['Che cosa dimostra Shoup nel 1997?', 'What did Shoup prove in 1997?'],
    [
      [['Gli attacchi generici non battono √n', 'Generic attacks cannot beat √n'], true, ['Un algoritmo che usa solo le operazioni del gruppo ha bisogno di circa √n passi: 2^128 per secp256k1.', 'An algorithm that uses only the group operations needs about √n steps: 2^128 for secp256k1.']],
      [['Il logaritmo discreto è impossibile', 'The discrete log is impossible'], false, ['Riguarda solo gli algoritmi generici: curve con struttura speciale cadono prima.', 'It is only about generic algorithms: curves with special structure fall sooner.']],
      [['RSA non è sicuro', 'RSA is not secure'], false, ['Il risultato riguarda il logaritmo discreto nei gruppi generici, non RSA.', 'The result is about the discrete logarithm in generic groups, not RSA.']],
    ],
    { hide: 'shoup' },
  ),
  light('shoup', [
    '1997: Shoup dimostra che gli algoritmi generici richiedono circa √n operazioni. Per far meglio servono strutture speciali della curva.',
    '1997: Shoup proves that generic algorithms need about √n operations. Doing better takes special structures of the curve.',
  ]),
  light(['mov', 'anomalous'], [
    '1993 e 1999: l\'attacco MOV e quello alle curve anomale mostrano che certe curve sono deboli. secp256k1 è scelta per evitarle.',
    '1993 and 1999: the MOV attack and the one on anomalous curves show that some curves are weak. secp256k1 is chosen to avoid them.',
  ]),
  light(['secp', 'adoption'], [
    '2000: secp256k1 esce in SEC 2; Bitcoin la adotta nel 2009 ed Ethereum nel 2015, per le chiavi di tutti.',
    '2000: secp256k1 appears in SEC 2; Bitcoin adopts it in 2009 and Ethereum in 2015, for everyone\'s keys.',
  ]),
  so([
    'Prima gli attacchi generici e la chiave pubblica, poi le curve, poi gli attacchi alle curve speciali, e infine secp256k1, che li evita.',
    'First the generic attacks and public keys, then the curves, then the attacks on special curves, and finally secp256k1, which avoids them.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-pkc': pkcSection,
  'th-curves': curvesSection,
  'th-curves/formula-1': curvesFormula,
  'th-toy': toySection,
  'th-toy/formula-1': toyFormula,
  'th-dadd': daddSection,
  'th-dadd/formula-1': daddFormula,
  'th-owf': owfSection,
  'th-owf/table-1': owfTable,
  'th-stats': statsSection,
  'th-history': historySection,
  'th-history/table-1': historyTable,
});

export default GUIDES;
