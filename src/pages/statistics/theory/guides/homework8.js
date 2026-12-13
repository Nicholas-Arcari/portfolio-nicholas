// src/pages/statistics/theory/guides/homework8.js
// Le guide della teoria dell'Homework #8, per chi non conosce la statistica:
// di ogni sezione e riquadro di formule la domanda a cui risponde, e pochi
// passi con parole di tutti i giorni (chartkit/kitSteps.js, explain). La
// chiave e' il posto del testo: 'sezione' e 'sezione/formula-1', contati
// dentro la sezione (TheoryPage.jsx). I pezzi di una formula si trovano dal
// loro testo, uguale nelle due lingue; quelli di una sezione dai blocchi. I
// piccoli grafici disegnano quello che dice la formula, con le parti
// chiamate come i suoi pezzi, cosi' che si accendono insieme; i loro comandi
// esistono solo nella guida. I numeri vengono dalla libreria dell'homework,
// con i valori iniziali della pagina (NSL-KDD in logaritmo, seme 2026,
// sigma = 4 per l'attacco): nessuno e' scritto a mano. La libreria porta con
// se' NSL-KDD: la pagina carica queste guide dopo di se' (Theory8.jsx).
import * as hw from '../../hw8/homework8.js';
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

/** The initial dataset of the page: log10(1 + bytes) sent and received on the connections of NSL-KDD. */
const logBytes = once(() => {
  const { xs, ys } = hw.nslPair(hw.DEFAULT_NSL.x, hw.DEFAULT_NSL.y, { transform: hw.DEFAULT_NSL.transform });
  return hw.bivariate(xs, ys);
});
/** The same bytes without logarithms: Pearson, Spearman and Kendall. */
const rawBytes = once(() => {
  const { xs, ys } = hw.nslPair(hw.DEFAULT_NSL.x, hw.DEFAULT_NSL.y);
  return { xs, ys, pearson: hw.bivariate(xs, ys).r, spearman: hw.spearman(xs, ys).rho };
});
/** Galton's families: the children on the mid-parent. */
const galton = once(() => {
  const { xs, ys } = hw.galtonData();
  return hw.bivariate(xs, ys);
});

// ---------------------------------------------------------------------------
// 1.1 Covarianza e correlazione
// ---------------------------------------------------------------------------

const covarianceSection = explain(
  ['Che cosa misura la correlazione?', 'What does correlation measure?'],
  { pieces: blocks(4) },
  light('b0', [
    'La covarianza dice se due grandezze salgono e scendono insieme; la correlazione la divide per le due deviazioni standard, e così toglie le unità di misura.',
    'The covariance says whether two quantities go up and down together; the correlation divides it by the two standard deviations, and so removes the units.',
  ]),
  light('b3', [
    'Ogni punto vota con il prodotto delle sue deviazioni: positivo se x e y stanno dalla stessa parte della loro media, negativo se no. Il segno di r dice chi vince.',
    'Every point votes with the product of its deviations: positive if x and y are on the same side of their means, negative if not. The sign of r says who wins.',
  ]),
  pick(
    ['Con le altezze in centimetri invece che in metri, r...?', 'With heights in centimetres instead of metres, r...?'],
    [
      [['Non cambia', 'Does not change'], true, ['r non ha unità: moltiplicare una variabile per 100 cambia la covarianza, ma non r.', 'r has no units: multiplying a variable by 100 changes the covariance, but not r.']],
      [['Diventa 100 volte più grande', 'Becomes 100 times larger'], false, ['Cresce la covarianza, ma r la divide anche per la deviazione standard, che cresce allo stesso modo.', 'The covariance grows, but r also divides it by the standard deviation, which grows in the same way.']],
      [['Diventa 100 volte più piccolo', 'Becomes 100 times smaller'], false, ['r non dipende dalle unità di misura: resta lo stesso numero.', 'r does not depend on the units: it stays the same number.']],
    ],
    { hide: 'b2' },
  ),
  spot('b2', ['Toccate il paragrafo che lo dice.', 'Tap the paragraph that says it.'], {
    after: [
      'Questo: r non cambia se una variabile viene spostata o moltiplicata per una costante positiva; con una costante negativa cambia solo il segno.',
      'This one: r does not change if a variable is shifted or multiplied by a positive constant; with a negative constant only its sign changes.',
    ],
  }),
  so([
    'Se due grandezze salgono e scendono insieme, e quanto: un numero fra -1 e 1, senza unità di misura.',
    'Whether two quantities go up and down together, and how much: a number between -1 and 1, without units.',
  ]),
);

/** A sample of the page (hw.bivariateNormal): 60 points with standard margins and true correlation rho. */
const COVARIANCE_N = 60;
const COVARIANCE_RHOS = Object.freeze([-0.9, -0.5, 0, 0.5, 0.9]);

const cloudFacts = (rho) => {
  const { xs, ys } = hw.bivariateNormal(COVARIANCE_N, rho);
  const m = hw.bivariate(xs, ys);
  let agree = 0;
  for (let i = 0; i < xs.length; i++) if ((xs[i] - m.meanX) * (ys[i] - m.meanY) > 0) agree += 1;
  return { rho, across: Array.from(xs), up: Array.from(ys), centreX: m.meanX, centreY: m.meanY, r: m.r, agree: agree / xs.length };
};

const cloudFigure = (c) => ({
  x0: -3,
  x1: 3,
  y0: -3,
  y1: 3,
  aspect: [0.5, 0.8],
  xTicks: [-2, 0, 2],
  yTicks: [-2, 0, 2],
  xName: 'x',
  yName: 'y',
  quadrants: { x: c.data.centreX, y: c.data.centreY, part: 'cov' },
  segments: [{ list: [c.data.centreX, -3, c.data.centreX, 3, -3, c.data.centreY, 3, c.data.centreY], color: 6, part: 'cov' }],
  points: [{ xs: c.data.across, ys: c.data.up, color: 0, size: 3.5, part: 'points', say: (x, y) => `x = ${c.F.num(x, 2)}, y = ${c.F.num(y, 2)}` }],
});

const covarianceFormula = explain(
  ['Come diventa un numero il salire insieme?', 'How does going up together become a number?'],
  {
    pieces: { cov: { line: 0 }, rho: { line: 1 }, sample: { line: 2 } },
    params: { rho: 0.5 },
    controls: (c) => [slider('rho', COVARIANCE_RHOS, (v, F) => [`Correlazione vera: ρ = ${F.num(v, 1)}`, `True correlation: ρ = ${F.num(v, 1)}`])(c)],
    data: (p) => cloudFacts(p.rho),
    figure: cloudFigure,
    label: ['Sessanta punti con le due medie, che dividono il piano in quattro quadranti', 'Sixty points with the two means, which divide the plane into four quadrants'],
  },
  tell([
    'Ogni punto è una coppia di valori (x, y). Le due linee grigie passano per le medie, e dividono il piano in quattro quadranti.',
    'Each point is a pair of values (x, y). The two grey lines pass through the means, and divide the plane into four quadrants.',
  ]),
  light('cov', [
    'Nei quadranti rosa x e y stanno dalla stessa parte della media, e il prodotto delle deviazioni è positivo; negli azzurri è negativo. La covarianza è la media di questi prodotti.',
    'In the pink quadrants x and y are on the same side of their means, and the product of the deviations is positive; in the blue ones it is negative. The covariance is the mean of these products.',
  ]),
  light('sample', (c) => [
    `Con i dati r fa lo stesso: somma i prodotti (Sxy) e divide per le due lunghezze, così non dipende dalle unità. Qui r = ${c.F.num(c.data.r, 2)}, con ${c.F.hundred(c.data.agree)} punti su 100 nei quadranti rosa.`,
    `With data r does the same: it adds the products (Sxy) and divides by the two lengths, so it does not depend on the units. Here r = ${c.F.num(c.data.r, 2)}, with ${c.F.hundred(c.data.agree)} points out of 100 in the pink quadrants.`,
  ]),
  move('rho', (p) => p.rho < 0, ['Portate la correlazione vera sotto 0.', 'Bring the true correlation below 0.'], {
    after: (c) => [
      `Ora i punti stanno soprattutto nei quadranti azzurri: i prodotti negativi vincono, e r = ${c.F.num(c.data.r, 2)}.`,
      `Now the points are mostly in the blue quadrants: the negative products win, and r = ${c.F.num(c.data.r, 2)}.`,
    ],
  }),
  pick(
    ['Punti sparsi uguali nei quattro quadranti: r è...?', 'Points spread evenly over the four quadrants: r is...?'],
    [
      [['Vicino a 0', 'Near 0'], true, ['I prodotti positivi e negativi si cancellano: nessun verso prevale, e r resta vicino a 0.', 'The positive and negative products cancel out: no direction prevails, and r stays near 0.']],
      [['Vicino a 1', 'Near 1'], false, ['Per r vicino a 1 servono quasi tutti i punti nei quadranti rosa, allineati.', 'For r near 1 almost all points must be in the pink quadrants, lined up.']],
      [['Vicino a -1', 'Near -1'], false, ['Per r vicino a -1 servono quasi tutti i punti nei quadranti azzurri, allineati.', 'For r near -1 almost all points must be in the blue quadrants, lined up.']],
    ],
  ),
  so([
    'Facendo la media dei prodotti delle deviazioni, positivi quando x e y vanno d\'accordo: la covarianza. Divisa per le deviazioni standard diventa r, fra -1 e 1.',
    'By averaging the products of the deviations, positive when x and y agree: the covariance. Divided by the standard deviations it becomes r, between -1 and 1.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 La geometria: r e' un coseno
// ---------------------------------------------------------------------------

const geometrySection = explain(
  ['Che cosa c\'entra un angolo con la correlazione?', 'What does an angle have to do with correlation?'],
  {
    pieces: blocks(4),
    data: () => {
      const m = logBytes();
      return { normX: m.normX, normY: m.normY, angle: m.angle, r: m.r };
    },
  },
  light('b0', [
    'L\'idea: le deviazioni di x diventano una freccia, con una coordinata per ogni punto, e così quelle di y. Due frecce, anche con migliaia di coordinate, formano un angolo.',
    'The idea: the deviations of x become an arrow, with one coordinate per point, and so do those of y. Two arrows, even with thousands of coordinates, form an angle.',
  ]),
  pick(
    ['Se r = 0, come sono le due frecce?', 'If r = 0, how are the two arrows?'],
    [
      [['Perpendicolari', 'Perpendicular'], true, ['r è il coseno dell\'angolo fra le frecce, e il coseno di 90° è 0.', 'r is the cosine of the angle between the arrows, and the cosine of 90° is 0.']],
      [['Parallele', 'Parallel'], false, ['Parallele vuol dire coseno 1 o -1: r = ±1, i punti tutti su una retta.', 'Parallel means cosine 1 or -1: r = ±1, all the points on a line.']],
      [['Lunghe uguali', 'Equally long'], false, ['La lunghezza non conta: r guarda solo l\'angolo fra le frecce.', 'The length does not matter: r looks only at the angle between the arrows.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'E r² è il coseno al quadrato: la parte della freccia di y che si proietta su quella di x, cioè la varianza spiegata dalla retta.',
    'And r² is the squared cosine: the part of the arrow of y that projects onto that of x, that is the variance explained by the line.',
  ]),
  spot('b3', ['Toccate il paragrafo con i numeri della pagina.', 'Tap the paragraph with the numbers of the page.'], {
    after: (c) => [
      `Questo: sui byte di NSL-KDD le due frecce, lunghe ${c.F.num(c.data.normX, 2)} e ${c.F.num(c.data.normY, 2)}, formano un angolo di ${c.F.num(c.data.angle, 1)}°, e il suo coseno è r = ${c.F.num(c.data.r, 3)}.`,
      `This one: on the bytes of NSL-KDD the two arrows, ${c.F.num(c.data.normX, 2)} and ${c.F.num(c.data.normY, 2)} long, form an angle of ${c.F.num(c.data.angle, 1)}°, and its cosine is r = ${c.F.num(c.data.r, 3)}.`,
    ],
  }),
  so([
    'r è il coseno dell\'angolo fra le frecce delle deviazioni: per questo sta fra -1 e 1, e vale ±1 solo se i punti stanno su una retta.',
    'r is the cosine of the angle between the arrows of the deviations: that is why it lies between -1 and 1, and is ±1 only if the points lie on a line.',
  ]),
);

/** Two arrows at the angle whose cosine is r: x̃ along the axis, ỹ shorter; the shadow of ỹ on x̃. */
const COSINES = Object.freeze([-1, -0.8, -0.5, 0, 0.5, 0.8, 1]);
const X_ARROW = 1.6;
const Y_ARROW = 1.3;

const angleFacts = (r) => {
  const theta = Math.acos(r);
  return { r, theta: (theta * 180) / Math.PI, tipX: Y_ARROW * Math.cos(theta), tipY: Y_ARROW * Math.sin(theta), shadow: Math.abs(r) };
};

const angleFigure = (c) => {
  const { tipX, tipY, theta } = c.data;
  const arc = along((t) => t, 0, (theta * Math.PI) / 180, 40).map(([t]) => [0.32 * Math.cos(t), 0.32 * Math.sin(t)]);
  return {
    // the same unit on both axes, so that the angle looks like itself: the plot is twice as wide as it is tall
    x0: -1.6,
    x1: 2,
    y0: -0.3,
    y1: 1.5,
    aspect: [0.51, 0.52],
    xTicks: [-1, 0, 1],
    yTicks: [0, 1],
    curves: [{ points: arc, color: 1, width: 1.5, part: 'cosine' }],
    segments: [{ list: [tipX, tipY, tipX, 0], color: 6, part: 'projection' }],
    arrows: [
      { from: [0, 0], to: [X_ARROW, 0], color: 0, width: 2.5, part: 'vectors' },
      { from: [0, 0], to: [tipX, tipY], color: 1, width: 2.5, part: 'vectors' },
      { from: [0, 0], to: [tipX, 0], color: 2, width: 2, dashed: true, part: 'projection' },
    ],
    texts: [
      { x: X_ARROW, y: 0, text: 'x̃', color: 0, bold: true, dx: 6, dy: -6 },
      { x: tipX, y: tipY, text: 'ỹ', color: 1, bold: true, dx: 6, dy: -4 },
      { x: 0.32 * Math.cos((theta * Math.PI) / 360), y: 0.32 * Math.sin((theta * Math.PI) / 360), text: 'θ', color: 1, dx: 6, dy: -2, part: 'cosine' },
    ],
  };
};

const geometryFormula = explain(
  ['Perché r sta sempre fra -1 e 1?', 'Why is r always between -1 and 1?'],
  {
    pieces: { cosine: { line: 0 }, cauchy: { line: 1 } },
    params: { r: 0.5 },
    controls: (c) => [slider('r', COSINES, (v, F) => [`Correlazione: r = ${F.num(v, 1)}`, `Correlation: r = ${F.num(v, 1)}`])(c)],
    data: (p) => angleFacts(p.r),
    figure: angleFigure,
    label: ['Le frecce delle deviazioni di x e di y, con l\'angolo fra loro e l\'ombra della seconda sulla prima', 'The arrows of the deviations of x and y, with the angle between them and the shadow of the second on the first'],
  },
  tell([
    'Le due frecce sono le deviazioni di x e di y, viste nel piano che le contiene: delle frecce conta solo l\'angolo fra loro.',
    'The two arrows are the deviations of x and y, seen in the plane that holds them: of the arrows only the angle between them matters.',
  ]),
  light('cosine', (c) => [
    `r è il coseno di questo angolo: qui θ = ${c.F.num(c.data.theta, 1)}° e r = ${c.F.num(c.data.r, 1)}.`,
    `r is the cosine of this angle: here θ = ${c.F.num(c.data.theta, 1)}° and r = ${c.F.num(c.data.r, 1)}.`,
  ]),
  move('r', (p) => p.r === 0, ['Portate r a 0.', 'Bring r to 0.'], {
    after: (c) => [
      `Con r = 0 le frecce sono perpendicolari, θ = ${c.F.num(c.data.theta, 0)}°: la freccia di y non fa ombra su quella di x.`,
      `With r = 0 the arrows are perpendicular, θ = ${c.F.num(c.data.theta, 0)}°: the arrow of y casts no shadow on that of x.`,
    ],
  }),
  light('projection', (c) => [
    `L'ombra tratteggiata di ỹ su x̃ è lunga |ỹ| per |cos θ|, qui ${c.F.hundred(c.data.shadow)} su 100 della freccia: mai più della freccia intera.`,
    `The dashed shadow of ỹ on x̃ is |ỹ| times |cos θ| long, here ${c.F.hundred(c.data.shadow)} out of 100 of the arrow: never more than the whole arrow.`,
  ]),
  pick(
    ['Quando l\'ombra è lunga quanto la freccia?', 'When is the shadow as long as the arrow?'],
    [
      [['Frecce sulla stessa retta', 'Arrows on the same line'], true, ['Con θ = 0° o 180° il coseno è ±1: |r| = 1, e i punti stanno tutti su una retta.', 'With θ = 0° or 180° the cosine is ±1: |r| = 1, and the points all lie on a line.']],
      [['Frecce perpendicolari', 'Perpendicular arrows'], false, ['Perpendicolari, l\'ombra sparisce: è il caso r = 0.', 'Perpendicular, the shadow vanishes: that is the case r = 0.']],
      [['Mai', 'Never'], false, ['Succede quando le frecce stanno sulla stessa retta: allora |r| = 1.', 'It happens when the arrows lie on the same line: then |r| = 1.']],
    ],
    { hide: 'cauchy' },
  ),
  light('cauchy', [
    'Cauchy-Schwarz lo dice per frecce con quante coordinate si vuole: |x̃ · ỹ| ≤ |x̃| |ỹ|, con l\'uguale solo per frecce parallele.',
    'Cauchy-Schwarz says it for arrows with any number of coordinates: |x̃ · ỹ| ≤ |x̃| |ỹ|, with equality only for parallel arrows.',
  ]),
  so([
    'Perché r è il coseno dell\'angolo fra le due frecce delle deviazioni: un coseno non supera 1, e vale ±1 solo per frecce sulla stessa retta.',
    'Because r is the cosine of the angle between the two arrows of the deviations: a cosine never exceeds 1, and is ±1 only for arrows on the same line.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 Correlazione, dipendenza e causalita'
// ---------------------------------------------------------------------------

const dependenceSection = explain(
  ['Correlazione zero vuol dire nessun legame?', 'Does zero correlation mean no link?'],
  { pieces: blocks(2), data: () => ({ raw: rawBytes().pearson, ranks: rawBytes().spearman }) },
  light('b1', [
    'Cinque modi in cui r inganna: la forma dei dati, un punto lontano, le code pesanti, gruppi mescolati, e la causa, che r non dice.',
    'Five ways r deceives: the shape of the data, a far point, heavy tails, mixed groups, and the cause, which r does not tell.',
  ]),
  pick(
    ['X simmetrica intorno a 0 e Y = X²: quanto vale r?', 'X symmetric around 0 and Y = X²: what is r?'],
    [
      [['0', '0'], true, ['A sinistra Y scende, a destra sale: i contributi si cancellano, anche se Y dipende tutta da X.', 'On the left Y goes down, on the right it goes up: the contributions cancel, although Y depends entirely on X.']],
      [['1', '1'], false, ['Y dipende da X, ma non lungo una retta: r misura solo i legami lineari, e qui vale 0.', 'Y depends on X, but not along a line: r measures only linear links, and here it is 0.']],
      [['Non si può dire', 'Cannot be told'], false, ['Si può: Cov(X, X²) = E[X³] = 0 per X simmetrica, quindi r = 0.', 'It can: Cov(X, X²) = E[X³] = 0 for a symmetric X, so r = 0.']],
    ],
    { hide: 'b0' },
  ),
  light('b0', [
    'Per questo correlazione zero non vuol dire indipendenza, ma solo nessun legame lineare. Il contrario invece vale: variabili indipendenti hanno r = 0.',
    'That is why zero correlation does not mean independence, only no linear link. The converse does hold: independent variables have r = 0.',
  ]),
  light('b1', (c) => [
    `Anche il contrario inganna: sui byte grezzi di NSL-KDD r = ${c.F.num(c.data.raw, 3)}, quasi niente, ma Spearman dà ${c.F.num(c.data.ranks, 3)}. Le code pesanti nascondono un legame forte.`,
    `The opposite deceives too: on the raw bytes of NSL-KDD r = ${c.F.num(c.data.raw, 3)}, almost nothing, but Spearman gives ${c.F.num(c.data.ranks, 3)}. Heavy tails hide a strong link.`,
  ]),
  so([
    'No: r = 0 vuol dire solo nessun legame lineare. Una parabola, gruppi mescolati o un punto lontano possono ingannarlo, in tutte e due le direzioni.',
    'No: r = 0 means only no linear link. A parabola, mixed groups or a far point can deceive it, in both directions.',
  ]),
);

/** What f gives for a key, computed the first time that key is asked for. */
const byKey = (f) => {
  const seen = new Map();
  return (key) => {
    if (!seen.has(key)) seen.set(key, f(key));
    return seen.get(key);
  };
};

// ---------------------------------------------------------------------------
// 1.4 La legge di r nel campione
// ---------------------------------------------------------------------------

/** The experiment of the page (hw.samplingRuns): 2,000 samples of 20 points with rho = 0.6; and the test of the initial dataset. */
const S0 = hw.SAMPLING_DEFAULT;
const samplingNumbers = once(() => {
  const run = hw.samplingRuns(S0.n, S0.rho, S0.B);
  const m = logBytes();
  return { power: run.rejected / run.B, size: S0.n, truth: S0.rho, count: m.n, stat: m.t, zeros: Math.floor(-m.log10p), low: m.fisher.lo, high: m.fisher.hi };
});

const samplingSection = explain(
  ['Quanto può sbagliare r calcolato su pochi punti?', 'How far can r be off with few points?'],
  { pieces: blocks(4), data: samplingNumbers },
  light('b0', [
    'r calcolato su un campione cambia da un campione all\'altro: ha una sua legge, che Fisher ha trovato esatta nel 1915.',
    'r computed on a sample changes from one sample to the next: it has its own law, which Fisher found exactly in 1915.',
  ]),
  pick(
    (c) => [`${c.F.int(c.data.size)} punti con correlazione vera ${c.F.num(c.data.truth, 1)}: il test se ne accorge...?`, `${c.F.int(c.data.size)} points with true correlation ${c.F.num(c.data.truth, 1)}: the test notices it...?`],
    [
      [(c) => [`Circa ${c.F.hundred(c.data.power)} volte su 100`, `About ${c.F.hundred(c.data.power)} times in 100`], true, (c) => [`Lo dice la simulazione della pagina: su 2.000 campioni il test rifiuta ρ = 0 ${c.F.hundred(c.data.power)} volte su 100. È la sua potenza.`, `The simulation of the page says so: over 2,000 samples the test rejects ρ = 0 ${c.F.hundred(c.data.power)} times in 100. That is its power.`]],
      [['Sempre', 'Always'], false, (c) => [`Non sempre: con pochi punti a volte il caso nasconde la correlazione. Succede ${c.F.hundred(1 - c.data.power)} volte su 100.`, `Not always: with few points chance sometimes hides the correlation. It happens ${c.F.hundred(1 - c.data.power)} times in 100.`]],
      [['Circa metà delle volte', 'About half of the time'], false, (c) => [`Molto più spesso: ${c.F.hundred(c.data.power)} volte su 100, nella simulazione della pagina.`, `Much more often: ${c.F.hundred(c.data.power)} times in 100, in the simulation of the page.`]],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'La legge di r è storta quando la correlazione vera non è 0, perché r non può passare 1. La z di Fisher la raddrizza: z = atanh(r) è quasi normale.',
    'The law of r is skewed when the true correlation is not 0, because r cannot pass 1. Fisher\'s z straightens it: z = atanh(r) is nearly normal.',
  ]),
  spot('b3', ['Toccate il paragrafo con il test sui dati della pagina.', 'Tap the paragraph with the test on the data of the page.'], {
    after: (c) => [
      `Questo: con ${c.F.int(c.data.count)} connessioni t = ${c.F.num(c.data.stat, 2)}, e p ha ${c.F.int(c.data.zeros)} zeri dopo la virgola: si calcola in logaritmi. L'intervallo per ρ va da ${c.F.num(c.data.low, 3)} a ${c.F.num(c.data.high, 3)}.`,
      `This one: with ${c.F.int(c.data.count)} connections t = ${c.F.num(c.data.stat, 2)}, and p has ${c.F.int(c.data.zeros)} zeros after the decimal point: it is computed in logarithms. The interval for ρ goes from ${c.F.num(c.data.low, 3)} to ${c.F.num(c.data.high, 3)}.`,
    ],
  }),
  so([
    'Molto, con pochi punti: la legge di r dice quanto. La z di Fisher dà l\'intervallo, tanh(z ± 1,96/√(n - 3)), più stretto quanti più punti ci sono.',
    'A lot, with few points: the law of r says how much. Fisher\'s z gives the interval, tanh(z ± 1.96/√(n - 3)), narrower the more points there are.',
  ]),
);

/** The exact law of r (hw.rDensity) and Fisher's approximation (hw.fisherDensity) for n points from rho = 0.6. */
const LAW_RHO = 0.6;
const LAW_SIZES = Object.freeze([5, 10, 20, 50, 100]);
const LAW_STEPS = 240;

/** P(r < 0) for n points from rho: the exact density summed on the negative side. */
const negativeShare = byKey((n) => {
  const steps = 2000;
  let total = 0;
  for (let k = 0; k < steps; k++) total += hw.rDensity(-1 + (k + 0.5) / steps, LAW_RHO, n) / steps;
  return total;
});

const lawFacts = byKey((n) => {
  const exactLine = along((r) => hw.rDensity(r, LAW_RHO, n), -0.999, 0.999, LAW_STEPS);
  const fisherLine = along((r) => hw.fisherDensity(r, LAW_RHO, n), -0.999, 0.999, LAW_STEPS);
  const peak = Math.max(...exactLine.map((p) => p[1]), ...fisherLine.map((p) => p[1]));
  return { size: n, exactLine, fisherLine, top: Math.ceil(peak * 1.15 * 2) / 2, average: hw.rMean(LAW_RHO, n), below: negativeShare(n) };
});

const lawFigure = (c) => {
  const { exactLine, fisherLine, top } = c.data;
  return {
    x0: -1,
    x1: 1,
    y0: 0,
    y1: top,
    xTicks: [-1, -0.5, 0, 0.5, 1],
    yTicks: hw.niceTicks(0, top, 4),
    xName: 'r',
    yName: inLang(c, ['quanto spesso', 'how often']),
    segments: [{ list: [LAW_RHO, 0, LAW_RHO, top], color: 6, part: 'truth' }],
    curves: [
      { points: fisherLine, color: 2, width: 1.8, dashed: true, part: 'fisher' },
      { points: exactLine, color: 1, width: 2, part: 'exact' },
    ],
  };
};

const samplingFormula = explain(
  ['Con n punti, quanto spesso esce ogni valore di r?', 'With n points, how often does each value of r come out?'],
  {
    pieces: { exact: { line: 0 }, null: { line: 1 }, fisher: { line: 2 } },
    params: { size: 10 },
    controls: (c) => [slider('size', LAW_SIZES, (v, F) => [`Punti: n = ${F.int(v)}`, `Points: n = ${F.int(v)}`])(c)],
    data: (p) => lawFacts(p.size),
    figure: lawFigure,
    label: ['La legge esatta di r con la sua approssimazione di Fisher, per n punti da una correlazione vera di 0,6', 'The exact law of r with Fisher\'s approximation, for n points from a true correlation of 0.6'],
  },
  tell((c) => [
    `La curva dice quanto spesso esce ogni valore di r, con ${c.F.int(c.data.size)} punti presi da una correlazione vera di ${c.F.num(LAW_RHO, 1)}, la linea grigia.`,
    `The curve says how often each value of r comes out, with ${c.F.int(c.data.size)} points taken from a true correlation of ${c.F.num(LAW_RHO, 1)}, the grey line.`,
  ]),
  light('exact', [
    'È la legge esatta di Fisher. Con pochi punti è larga e storta, con la coda lunga verso sinistra: r non può passare 1, e da quella parte la curva si schiaccia.',
    'It is Fisher\'s exact law. With few points it is wide and skewed, with the long tail to the left: r cannot pass 1, and on that side the curve is squeezed.',
  ]),
  pick(
    ['Con 5 punti, r può uscire negativo anche se ρ = 0,6?', 'With 5 points, can r come out negative even if ρ = 0.6?'],
    [
      [(c) => [`Sì, ${c.F.often(negativeShare(5))}`, `Yes, ${c.F.often(negativeShare(5))}`], true, ['Con 5 punti r è molto incerto: la legge esatta mette sotto lo 0 tutta questa parte della curva.', 'With 5 points r is very uncertain: the exact law puts all this part of the curve below 0.']],
      [['No, mai', 'No, never'], false, (c) => [`Succede: con 5 punti r esce negativo ${c.F.often(negativeShare(5))}.`, `It happens: with 5 points r comes out negative ${c.F.often(negativeShare(5))}.`]],
      [['Solo se ρ è negativo', 'Only if ρ is negative'], false, (c) => [`Anche con ρ = 0,6 positivo: con 5 punti r esce negativo ${c.F.often(negativeShare(5))}.`, `Even with a positive ρ = 0.6: with 5 points r comes out negative ${c.F.often(negativeShare(5))}.`]],
    ],
  ),
  move('size', (p) => p.size >= 100, ['Aumentate i punti n fino a 100.', 'Increase the points n up to 100.'], {
    after: (c) => [
      `Con n = ${c.F.int(c.data.size)} la curva si stringe intorno a 0,6 e diventa quasi simmetrica: in media r vale ${c.F.num(c.data.average, 3)}, appena meno di ρ.`,
      `With n = ${c.F.int(c.data.size)} the curve narrows around 0.6 and becomes almost symmetric: on average r is ${c.F.num(c.data.average, 3)}, just below ρ.`,
    ],
  }),
  light('fisher', [
    'Tratteggiata, l\'approssimazione di Fisher: z = atanh(r) normale, con varianza 1/(n - 3). Con pochi punti si stacca dalla curva esatta, con tanti quasi coincide.',
    'Dashed, Fisher\'s approximation: z = atanh(r) normal, with variance 1/(n - 3). With few points it departs from the exact curve, with many it almost coincides.',
  ]),
  light('null', [
    'Con ρ = 0 la legge è più semplice, e T = r √(n - 2)/√(1 - r²) segue una t di Student: è il test che dice se una correlazione è significativa.',
    'With ρ = 0 the law is simpler, and T = r √(n - 2)/√(1 - r²) follows a Student t: it is the test that says whether a correlation is significant.',
  ]),
  so([
    'La legge di Fisher lo dice: con pochi punti la curva è larga e storta, con tanti si stringe intorno a ρ. La z di Fisher la rende quasi normale.',
    'Fisher\'s law says it: with few points the curve is wide and skewed, with many it narrows around ρ. Fisher\'s z makes it nearly normal.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 Le correlazioni di rango
// ---------------------------------------------------------------------------

/** Pearson against the ranks on the data of the page: the bytes, Anscombe III, the two service rates. */
const rankNumbers = once(() => {
  const n = logBytes().n;
  const third = hw.anscombeSet(2);
  const rates = hw.nslPair('same_srv_rate', 'diff_srv_rate');
  return {
    pairs: (n * (n - 1)) / 2,
    rawPearson: rawBytes().pearson,
    rawSpearman: rawBytes().spearman,
    thirdPearson: hw.bivariate(third.xs, third.ys).r,
    thirdSpearman: hw.spearman(third.xs, third.ys).rho,
    ratesPearson: hw.bivariate(rates.xs, rates.ys).r,
    ratesSpearman: hw.spearman(rates.xs, rates.ys).rho,
  };
});

const ranksSection = explain(
  ['Che cosa misurano Spearman e Kendall?', 'What do Spearman and Kendall measure?'],
  { pieces: blocks(3), data: rankNumbers },
  light('b0', [
    'Spearman calcola r sui ranghi, cioè sui posti in classifica; Kendall conta le coppie messe nello stesso ordine da x e da y. Vedono i legami che salgono sempre, anche se non dritti.',
    'Spearman computes r on the ranks, that is on the places in a ranking; Kendall counts the pairs put in the same order by x and by y. They see links that always go up, even if not straight.',
  ]),
  light('b1', (c) => [
    `Contare tutte le coppie costa caro: con le connessioni della pagina sono ${c.F.int(c.data.pairs)}. L'algoritmo di Knight le conta mettendo in ordine, molto più in fretta.`,
    `Counting all the pairs is costly: with the connections of the page there are ${c.F.int(c.data.pairs)}. Knight's algorithm counts them by sorting, much faster.`,
  ]),
  pick(
    (c) => [`Byte grezzi: Pearson ${c.F.num(c.data.rawPearson, 3)}, Spearman ${c.F.num(c.data.rawSpearman, 3)}. Cioè?`, `Raw bytes: Pearson ${c.F.num(c.data.rawPearson, 3)}, Spearman ${c.F.num(c.data.rawSpearman, 3)}. Meaning?`],
    [
      [['Un legame che sale, ma non dritto', 'A link that goes up, but not straight'], true, ['Quando un byte cresce cresce anche l\'altro, ma non in linea retta: Pearson lo vede appena, i ranghi sì.', 'When one byte grows the other grows too, but not along a line: Pearson barely sees it, the ranks do.']],
      [['Spearman sbaglia', 'Spearman is wrong'], false, ['Nessuno dei due sbaglia: misurano cose diverse, il legame lineare e quello che sale sempre.', 'Neither is wrong: they measure different things, the linear link and the one that always goes up.']],
      [['Nessun legame', 'No link'], false, ['Spearman lontano da 0 vuol dire un legame forte: Pearson non lo vede perché non è dritto.', 'Spearman far from 0 means a strong link: Pearson does not see it because it is not straight.']],
    ],
    { hide: 'b2' },
  ),
  spot('b2', ['Toccate il paragrafo dove Pearson e i ranghi non vanno d\'accordo.', 'Tap the paragraph where Pearson and the ranks disagree.'], {
    after: (c) => [
      `Questo: Anscombe III ha Pearson ${c.F.num(c.data.thirdPearson, 3)} e Spearman ${c.F.num(c.data.thirdSpearman, 3)}, perché un solo punto lontano tira giù r; le due quote di servizi ${c.F.num(c.data.ratesPearson, 3)} e ${c.F.num(c.data.ratesSpearman, 3)}.`,
      `This one: Anscombe III has Pearson ${c.F.num(c.data.thirdPearson, 3)} and Spearman ${c.F.num(c.data.thirdSpearman, 3)}, because one far point pulls r down; the two service rates ${c.F.num(c.data.ratesPearson, 3)} and ${c.F.num(c.data.ratesSpearman, 3)}.`,
    ],
  }),
  so([
    'Quanto x e y salgono insieme, dritti o no: dove i ranghi danno molto più di Pearson, il legame c\'è ma non è una retta.',
    'How much x and y go up together, straight or not: where the ranks give much more than Pearson, the link is there but it is not a line.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 Il problema dei minimi quadrati e le sue due soluzioni
// ---------------------------------------------------------------------------

const leastSquaresSection = explain(
  ['Come si trova la retta che passa più vicino ai punti?', 'How do you find the line closest to the points?'],
  { pieces: blocks(5), data: () => hw.normalCondition(galton()) },
  light('b0', [
    'Il problema: fra tutte le rette, quella che rende più piccola la somma dei quadrati delle distanze verticali dai punti, F(a, b).',
    'The problem: among all lines, the one that makes the sum of the squared vertical distances from the points, F(a, b), smallest.',
  ]),
  light('b2', [
    'Due strade portano alla stessa retta: le derivate, oppure completare i quadrati. F ha una sola valle, quindi un solo minimo.',
    'Two roads lead to the same line: the derivatives, or completing the squares. F has a single valley, so a single minimum.',
  ]),
  pick(
    ['Che cosa costa usare i quadrati degli scarti?', 'What does using the squared gaps cost?'],
    [
      [['Un punto lontano pesa molto', 'A far point weighs a lot'], true, ['Il suo scarto conta al quadrato: un solo punto lontano può tirare la retta verso di sé.', 'Its gap counts squared: a single far point can pull the line towards itself.']],
      [['Niente', 'Nothing'], false, ['Qualcosa costa: lo scarto di un punto lontano conta al quadrato, e la retta lo insegue.', 'It costs something: the gap of a far point counts squared, and the line chases it.']],
      [['La retta non è unica', 'The line is not unique'], false, ['È unica appena le x non sono tutte uguali: F ha una sola valle.', 'It is unique as soon as the x are not all equal: F has a single valley.']],
    ],
    { hide: 'b3' },
  ),
  spot('b4', ['Toccate il paragrafo sulle cifre che si perdono.', 'Tap the paragraph about the digits that get lost.'], {
    after: (c) => [
      `Questo: per Galton il numero di condizionamento delle equazioni normali è ${c.F.int(c.data.raw)}, e centrando x scende a ${c.F.num(c.data.centred, 2)}. Quanto più è grande, tante più cifre si perdono.`,
      `This one: for Galton the condition number of the normal equations is ${c.F.int(c.data.raw)}, and centring x brings it down to ${c.F.num(c.data.centred, 2)}. The larger it is, the more digits are lost.`,
    ],
  }),
  so([
    'Con i minimi quadrati: la retta che rende minima la somma dei quadrati degli scarti verticali, con pendenza b̂ = Sxy/Sxx, passando per il centro dei punti.',
    'With least squares: the line that makes the sum of the squared vertical gaps smallest, with slope b̂ = Sxy/Sxx, passing through the centre of the points.',
  ]),
);

/** The first set of Anscombe (hw.anscombeSet) and a line through its centre with slope tilt: F and its three parts (hw.functionalParts). */
const ANSCOMBE_I = once(() => {
  const { xs, ys } = hw.anscombeSet(0);
  return { xs: Array.from(xs), ys: Array.from(ys), m: hw.bivariate(xs, ys) };
});
const bestTilt = () => ANSCOMBE_I().m.byx;
const tiltSteps = once(() => [0, 0.25, bestTilt(), 0.75, 1]);

const gapFacts = (tilt) => {
  const { xs, ys, m } = ANSCOMBE_I();
  const lift = m.meanY - tilt * m.meanX;
  const parts = hw.functionalParts(m, lift, tilt);
  return { tilt, lift, across: xs, up: ys, total: hw.functionalValue(xs, ys, lift, tilt), slopePart: parts.slope, least: parts.min, best: m.byx };
};

const gapFigure = (c) => {
  const { across, up, tilt, lift } = c.data;
  const list = [];
  across.forEach((x, i) => list.push(x, up[i], x, lift + tilt * x));
  return {
    x0: 3,
    x1: 15,
    y0: 2,
    y1: 13,
    aspect: [0.5, 0.8],
    xTicks: [4, 8, 12],
    yTicks: [4, 8, 12],
    xName: 'x',
    yName: 'y',
    segments: [{ list, color: 1, part: 'slope' }],
    lines: [{ a: lift, b: tilt, along: 'x', color: 0, width: 2, part: 'line' }],
    points: [{ xs: across, ys: up, color: 0, size: 4, part: 'points', say: (x, y) => `x = ${c.F.num(x, 0)}, y = ${c.F.num(y, 2)}` }],
  };
};

const leastSquaresFormula = explain(
  ['Quale retta rende più piccoli gli scarti al quadrato?', 'Which line makes the squared gaps smallest?'],
  {
    pieces: {
      derivatives: { line: 0 },
      normal: { line: 1 },
      solution: { line: 2 },
      squares: { line: 3 },
      slope: { line: 3, text: 'Sxx (b - b̂)²' },
      min: { line: 3, text: 'Syy (1 - r²)' },
    },
    params: { tilt: 0 },
    controls: (c) => [slider('tilt', tiltSteps(), (v, F) => [`Pendenza: b = ${F.num(v, 2)}`, `Slope: b = ${F.num(v, 2)}`])(c)],
    data: (p) => gapFacts(p.tilt),
    figure: gapFigure,
    label: ['Il primo insieme di Anscombe con una retta per il suo centro e gli scarti verticali dei punti', 'The first set of Anscombe with a line through its centre and the vertical gaps of the points'],
  },
  tell([
    'Undici punti, il primo insieme di Anscombe, e una retta che passa per il loro centro. I segmenti rossi sono gli scarti verticali: F somma i loro quadrati.',
    'Eleven points, the first set of Anscombe, and a line through their centre. The red segments are the vertical gaps: F adds their squares.',
  ]),
  light('squares', [
    'Completando i quadrati F si spezza in tre pezzi: uno è zero se la retta passa per il centro, uno se la pendenza è b̂, l\'ultimo nessuna retta lo toglie.',
    'Completing the squares splits F into three pieces: one is zero if the line passes through the centre, one if the slope is b̂, the last no line removes.',
  ]),
  light('slope', (c) => [
    `La retta passa per il centro, quindi resta Sxx (b - b̂)² = ${c.F.num(c.data.slopePart, 2)}, più il minimo ${c.F.num(c.data.least, 2)}: F = ${c.F.num(c.data.total, 2)}.`,
    `The line passes through the centre, so what is left is Sxx (b - b̂)² = ${c.F.num(c.data.slopePart, 2)}, plus the minimum ${c.F.num(c.data.least, 2)}: F = ${c.F.num(c.data.total, 2)}.`,
  ]),
  move('tilt', (p) => Math.abs(p.tilt - bestTilt()) < 1e-12, (c) => [`Portate la pendenza a b̂ = ${c.F.num(bestTilt(), 2)}.`, `Bring the slope to b̂ = ${c.F.num(bestTilt(), 2)}.`], {
    after: (c) => [
      `Con b = b̂ il pezzo della pendenza sparisce e F scende a ${c.F.num(c.data.total, 2)} = Syy (1 - r²): il minimo, che nessuna retta batte.`,
      `With b = b̂ the slope piece vanishes and F drops to ${c.F.num(c.data.total, 2)} = Syy (1 - r²): the minimum, which no line beats.`,
    ],
  }),
  pick(
    ['Quale pezzo di F nessuna retta può togliere?', 'Which piece of F can no line remove?'],
    [
      [['Syy (1 - r²)', 'Syy (1 - r²)'], true, ['Non dipende da a e b: è il minimo, la parte di y che nessuna retta spiega.', 'It does not depend on a and b: it is the minimum, the part of y that no line explains.']],
      [['Sxx (b - b̂)²', 'Sxx (b - b̂)²'], false, ['Questo sparisce con b = b̂, come avete appena visto.', 'This one vanishes with b = b̂, as you have just seen.']],
      [['n (ȳ - a - b x̄)²', 'n (ȳ - a - b x̄)²'], false, ['Questo sparisce quando la retta passa per il centro (x̄, ȳ).', 'This one vanishes when the line passes through the centre (x̄, ȳ).']],
    ],
  ),
  light(['normal', 'solution'], [
    'Le derivate danno lo stesso: due equazioni normali in a e b, con soluzione b̂ = Sxy/Sxx e â = ȳ - b̂ x̄. L\'hessiana positiva dice che è un minimo.',
    'The derivatives give the same: two normal equations in a and b, with solution b̂ = Sxy/Sxx and â = ȳ - b̂ x̄. The positive Hessian says it is a minimum.',
  ]),
  so([
    'Quella per il centro dei punti con pendenza b̂ = Sxy/Sxx: lo dicono le derivate e lo dicono i quadrati completati, e lascia Syy (1 - r²).',
    'The one through the centre of the points with slope b̂ = Sxy/Sxx: the derivatives say it and the completed squares say it, and it leaves Syy (1 - r²).',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Le due rette di regressione e r come loro media geometrica
// ---------------------------------------------------------------------------

/** The angle between the two regression lines, in degrees: tan θ = (1 - r²)/|r| · s_X s_Y/(s_X² + s_Y²). */
const linesAngle = (m) => (Math.atan2(1, m.bxy) - Math.atan2(m.byx, 1)) * (180 / Math.PI);

const linesSection = explain(
  ['Perché le rette di regressione sono due?', 'Why are there two regression lines?'],
  {
    pieces: blocks(5),
    data: () => {
      const m = galton();
      return { byx: m.byx, bxy: m.bxy, root: m.gm, angle: Math.abs(linesAngle(m)) };
    },
  },
  light('b1', [
    'Prevedere y da x e x da y sono due problemi diversi: il primo misura gli scarti in verticale, il secondo in orizzontale. Due problemi, due rette.',
    'Predicting y from x and x from y are two different problems: the first measures the gaps vertically, the second horizontally. Two problems, two lines.',
  ]),
  pick(
    ['Le due pendenze possono valere 2 e 0,8?', 'Can the two slopes be 2 and 0.8?'],
    [
      [['No', 'No'], true, ['Il loro prodotto è r², che non supera 1: qui sarebbe 1,6.', 'Their product is r², which does not exceed 1: here it would be 1.6.']],
      [['Sì', 'Yes'], false, ['Il prodotto delle due pendenze è r², al massimo 1: 2 per 0,8 fa 1,6, troppo.', 'The product of the two slopes is r², at most 1: 2 times 0.8 makes 1.6, too much.']],
      [['Solo se r è negativo', 'Only if r is negative'], false, ['Con r negativo sono negative tutte e due, e il prodotto resta r², al massimo 1.', 'With a negative r both are negative, and the product is still r², at most 1.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Il prodotto delle due pendenze è r²: r è la loro media geometrica, con il segno che hanno in comune.',
    'The product of the two slopes is r²: r is their geometric mean, with the sign they share.',
  ]),
  spot('b4', ['Toccate il paragrafo con i numeri di Galton.', 'Tap the paragraph with Galton\'s numbers.'], {
    after: (c) => [
      `Questo: le pendenze di Galton sono ${c.F.num(c.data.byx, 3)} e ${c.F.num(c.data.bxy, 3)}, e la radice del loro prodotto è r = ${c.F.num(c.data.root, 3)}. Le due rette formano un angolo di ${c.F.num(c.data.angle, 1)}°.`,
      `This one: Galton's slopes are ${c.F.num(c.data.byx, 3)} and ${c.F.num(c.data.bxy, 3)}, and the root of their product is r = ${c.F.num(c.data.root, 3)}. The two lines form an angle of ${c.F.num(c.data.angle, 1)}°.`,
    ],
  }),
  so([
    'Perché prevedere y da x e x da y sono due problemi diversi. Le due rette passano per il centro, coincidono solo con |r| = 1, e il prodotto delle pendenze è r².',
    'Because predicting y from x and x from y are two different problems. The two lines pass through the centre, coincide only with |r| = 1, and the product of the slopes is r².',
  ]),
);

/** A sample of the page (hw.bivariateNormal) with its two regression lines. */
const LINES_N = 80;
const LINES_RHOS = Object.freeze([0, 0.3, 0.6, 0.9, 1]);

const linesFacts = byKey((rho) => {
  const { xs, ys } = hw.bivariateNormal(LINES_N, rho);
  const m = hw.bivariate(xs, ys);
  return { rho, across: Array.from(xs), up: Array.from(ys), r: m.r, byx: m.byx, ayx: m.ayx, bxy: m.bxy, axy: m.axy, product: m.byx * m.bxy, angle: Math.abs(linesAngle(m)) };
});

const linesFigure = (c) => ({
  x0: -3,
  x1: 3,
  y0: -3,
  y1: 3,
  aspect: [0.5, 0.8],
  xTicks: [-2, 0, 2],
  yTicks: [-2, 0, 2],
  xName: 'x',
  yName: 'y',
  points: [{ xs: c.data.across, ys: c.data.up, color: 6, size: 3, part: 'points', say: (x, y) => `x = ${c.F.num(x, 2)}, y = ${c.F.num(y, 2)}` }],
  lines: [
    { a: c.data.ayx, b: c.data.byx, along: 'x', color: 1, width: 2.5, part: 'yx' },
    { a: c.data.axy, b: c.data.bxy, along: 'y', color: 0, width: 2.5, part: 'xy' },
  ],
});

const linesFormula = explain(
  ['Come si legano le due rette e r?', 'How are the two lines and r tied together?'],
  {
    pieces: { yx: { line: 0 }, xy: { line: 1 }, product: { line: 2 }, angle: { line: 3 } },
    params: { rho: 0.6 },
    controls: (c) => [slider('rho', LINES_RHOS, (v, F) => [`Correlazione vera: ρ = ${F.num(v, 1)}`, `True correlation: ρ = ${F.num(v, 1)}`])(c)],
    data: (p) => linesFacts(p.rho),
    figure: linesFigure,
    label: ['Ottanta punti con le due rette di regressione, y su x e x su y', 'Eighty points with the two regression lines, y on x and x on y'],
  },
  tell([
    'Ottanta punti e le loro due rette di regressione: la rossa prevede y da x, la blu prevede x da y.',
    'Eighty points and their two regression lines: the red one predicts y from x, the blue one predicts x from y.',
  ]),
  light('yx', (c) => [
    `La rossa rende minimi gli scarti verticali: la sua pendenza è byx = Sxy/Sxx, qui ${c.F.num(c.data.byx, 2)}.`,
    `The red one makes the vertical gaps smallest: its slope is byx = Sxy/Sxx, here ${c.F.num(c.data.byx, 2)}.`,
  ]),
  light('xy', (c) => [
    `La blu rende minimi quelli orizzontali: bxy = Sxy/Syy, qui ${c.F.num(c.data.bxy, 2)}. Nel piano la sua pendenza è 1/bxy, più ripida della rossa.`,
    `The blue one makes the horizontal ones smallest: bxy = Sxy/Syy, here ${c.F.num(c.data.bxy, 2)}. On the plane its slope is 1/bxy, steeper than the red one.`,
  ]),
  light('product', (c) => [
    `Il prodotto delle due pendenze è r²: qui ${c.F.num(c.data.byx, 2)} per ${c.F.num(c.data.bxy, 2)} fa ${c.F.num(c.data.product, 3)}, e r = ${c.F.num(c.data.r, 3)} è la sua radice.`,
    `The product of the two slopes is r²: here ${c.F.num(c.data.byx, 2)} times ${c.F.num(c.data.bxy, 2)} makes ${c.F.num(c.data.product, 3)}, and r = ${c.F.num(c.data.r, 3)} is its root.`,
  ]),
  move('rho', (p) => p.rho === 0, ['Portate la correlazione vera a 0.', 'Bring the true correlation to 0.'], {
    after: (c) => [
      `Con ρ = 0 la rossa è quasi orizzontale e la blu quasi verticale: si incrociano a ${c.F.num(c.data.angle, 0)}°. x non dice quasi niente su y, né y su x.`,
      `With ρ = 0 the red one is almost horizontal and the blue one almost vertical: they cross at ${c.F.num(c.data.angle, 0)}°. x says almost nothing about y, nor y about x.`,
    ],
  }),
  pick(
    ['Quando le due rette coincidono?', 'When do the two lines coincide?'],
    [
      [['Quando |r| = 1', 'When |r| = 1'], true, ['I punti stanno tutti su una retta, e le due rette diventano quella.', 'The points all lie on a line, and both lines become that one.']],
      [['Quando r = 0', 'When r = 0'], false, ['Con r = 0 sono perpendicolari, il più lontano possibile l\'una dall\'altra.', 'With r = 0 they are perpendicular, as far apart as possible.']],
      [['Mai', 'Never'], false, ['Coincidono quando i punti stanno tutti su una retta: |r| = 1.', 'They coincide when the points all lie on a line: |r| = 1.']],
    ],
  ),
  so([
    'Due rette per il centro, che si avvicinano quando |r| cresce e coincidono per |r| = 1; il prodotto delle loro pendenze è r², e r ne è la media geometrica.',
    'Two lines through the centre, which come closer as |r| grows and coincide for |r| = 1; the product of their slopes is r², and r is their geometric mean.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 La scomposizione della varianza e i residui
// ---------------------------------------------------------------------------

const varianceSection = explain(
  ['Quanta parte di y spiega la retta?', 'How much of y does the line explain?'],
  { pieces: blocks(3), data: () => ({ r2: logBytes().r2, half: 1 - Math.sqrt(1 - 0.25) }) },
  light('b0', [
    'Ogni y si allontana dalla media in due pezzi: quello che la retta spiega e quello che resta, il residuo.',
    'Each y moves away from the mean in two pieces: the one the line explains and the one that is left, the residual.',
  ]),
  pick(
    ['Con r = 0,5, di quanto cala l\'errore tipico?', 'With r = 0.5, how much does the typical error drop?'],
    [
      [(c) => [`Di circa ${c.F.hundred(c.data.half)} su 100`, `By about ${c.F.hundred(c.data.half)} in 100`], true, ['Cala di un fattore √(1 - r²) = 0,87: r = 0,5 sembra tanto, ma spiega poco.', 'It drops by a factor √(1 - r²) = 0.87: r = 0.5 looks like a lot, but explains little.']],
      [['Della metà', 'By half'], false, ['Molto meno: l\'errore cala di √(1 - r²) = 0,87, cioè solo del 13 per cento.', 'Much less: the error drops by √(1 - r²) = 0.87, that is only by 13 percent.']],
      [['Di tre quarti', 'By three quarters'], false, ['Molto meno: l\'errore cala di √(1 - r²) = 0,87, cioè solo del 13 per cento.', 'Much less: the error drops by √(1 - r²) = 0.87, that is only by 13 percent.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', (c) => [
    `r² è la parte della varianza di y che la retta spiega: sui byte della pagina r² = ${c.F.num(c.data.r2, 3)}, cioè ${c.F.hundred(c.data.r2)} su 100.`,
    `r² is the share of the variance of y that the line explains: on the bytes of the page r² = ${c.F.num(c.data.r2, 3)}, that is ${c.F.hundred(c.data.r2)} in 100.`,
  ]),
  light('b2', [
    'I residui contro x devono fare una fascia senza forma intorno a 0: una curva vuol dire un legame non lineare, un ventaglio una varianza che cambia.',
    'The residuals against x must form a shapeless band around 0: a curve means a non-linear link, a fan a variance that changes.',
  ]),
  so([
    'La parte r²: la varianza di y si divide fra quella spiegata dalla retta, r² Syy, e quella che resta nei residui, (1 - r²) Syy.',
    'The share r²: the variance of y splits into the part explained by the line, r² Syy, and the part left in the residuals, (1 - r²) Syy.',
  ]),
);

/** A sample of the page with its line and its mean: every gap from the mean split into explained and residual. */
const SPLIT_N = 40;
const SPLIT_RHOS = Object.freeze([0, 0.3, 0.6, 0.9]);

const splitFacts = byKey((rho) => {
  const { xs, ys } = hw.bivariateNormal(SPLIT_N, rho);
  const m = hw.bivariate(xs, ys);
  return { rho, across: Array.from(xs), up: Array.from(ys), level: m.meanY, ayx: m.ayx, byx: m.byx, r2: m.r2 };
});

const splitFigure = (c) => {
  const { across, up, level, ayx, byx } = c.data;
  const explained = [];
  const left = [];
  across.forEach((x, i) => {
    const fit = ayx + byx * x;
    explained.push(x, level, x, fit);
    left.push(x, fit, x, up[i]);
  });
  return {
    x0: -3,
    x1: 3,
    y0: -3,
    y1: 3,
    aspect: [0.5, 0.8],
    xTicks: [-2, 0, 2],
    yTicks: [-2, 0, 2],
    xName: 'x',
    yName: 'y',
    segments: [
      { list: explained, color: 1, part: 'ssr' },
      { list: left, color: 6, part: 'sse' },
    ],
    lines: [
      { a: level, b: 0, along: 'x', color: 6, dashed: true, width: 1.5, part: 'average' },
      { a: ayx, b: byx, along: 'x', color: 0, width: 2, part: 'line' },
    ],
    points: [{ xs: across, ys: up, color: 0, size: 3.5, part: 'points', say: (x, y) => `x = ${c.F.num(x, 2)}, y = ${c.F.num(y, 2)}` }],
  };
};

const varianceFormula = explain(
  ['Come si divide la varianza di y?', 'How is the variance of y split?'],
  {
    pieces: { split: { line: 0 }, sst: { line: 1 }, r2: { line: 2 } },
    params: { rho: 0.6 },
    controls: (c) => [slider('rho', SPLIT_RHOS, (v, F) => [`Correlazione vera: ρ = ${F.num(v, 1)}`, `True correlation: ρ = ${F.num(v, 1)}`])(c)],
    data: (p) => splitFacts(p.rho),
    figure: splitFigure,
    label: ['Quaranta punti con la loro retta e la loro media: ogni scarto dalla media diviso in spiegato e residuo', 'Forty points with their line and their mean: every gap from the mean split into explained and residual'],
  },
  tell([
    'Quaranta punti, la loro retta e la loro media, tratteggiata. Ogni y si allontana dalla media in due pezzi.',
    'Forty points, their line and their mean, dashed. Each y moves away from the mean in two pieces.',
  ]),
  light(['split', 'ssr'], [
    'Il pezzo rosso va dalla media alla retta: è quello che la retta spiega.',
    'The red piece goes from the mean to the line: it is what the line explains.',
  ]),
  light('sse', [
    'Il pezzo grigio va dalla retta al punto: è il residuo, quello che la retta non spiega.',
    'The grey piece goes from the line to the point: it is the residual, what the line does not explain.',
  ]),
  light('r2', (c) => [
    `Sommati i quadrati, la parte rossa è R² = SSR/SST, e per una retta è proprio r²: qui ${c.F.num(c.data.r2, 3)}.`,
    `With the squares added up, the red part is R² = SSR/SST, and for a line it is exactly r²: here ${c.F.num(c.data.r2, 3)}.`,
  ]),
  move('rho', (p) => p.rho >= 0.9, ['Portate la correlazione vera a 0,9.', 'Bring the true correlation to 0.9.'], {
    after: (c) => [
      `Con ρ = ${c.F.num(c.data.rho, 1)} i pezzi rossi crescono e i grigi si accorciano: la retta spiega ${c.F.hundred(c.data.r2)} su 100 della varianza.`,
      `With ρ = ${c.F.num(c.data.rho, 1)} the red pieces grow and the grey ones shrink: the line explains ${c.F.hundred(c.data.r2)} in 100 of the variance.`,
    ],
  }),
  pick(
    ['Con r = 0, quanto spiega la retta?', 'With r = 0, how much does the line explain?'],
    [
      [['Niente', 'Nothing'], true, ['Con r = 0 la retta coincide con la media: i pezzi rossi spariscono, SSR = 0.', 'With r = 0 the line coincides with the mean: the red pieces vanish, SSR = 0.']],
      [['Metà', 'Half'], false, ['Con r = 0 la retta è la media stessa: non spiega niente, SSR = 0.', 'With r = 0 the line is the mean itself: it explains nothing, SSR = 0.']],
      [['Tutto', 'Everything'], false, ['Spiega tutto solo con |r| = 1, i punti sulla retta. Con r = 0 niente.', 'It explains everything only with |r| = 1, the points on the line. With r = 0 nothing.']],
    ],
  ),
  so([
    'Ogni scarto dalla media è spiegato più residuo: sommati i quadrati, SST = SSR + SSE, e la parte spiegata è r².',
    'Each gap from the mean is explained plus residual: with the squares added up, SST = SSR + SSE, and the explained part is r².',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 L'inferenza sulla retta
// ---------------------------------------------------------------------------

const inferenceSection = explain(
  ['La retta è davvero inclinata, o è il caso?', 'Is the line really tilted, or is it chance?'],
  {
    pieces: blocks(2),
    data: () => {
      const m = galton();
      return { tilt: m.byx, error: m.seSlope, zeros: Math.floor(-m.log10p) };
    },
  },
  light('b0', [
    'Il modello: y = α + βx più un rumore normale. La retta dei dati stima quella vera, e la sua pendenza b ha un errore standard, SE(b).',
    'The model: y = α + βx plus a normal noise. The line of the data estimates the true one, and its slope b has a standard error, SE(b).',
  ]),
  pick(
    ['Il test di β = 0 e quello di ρ = 0 sono...?', 'The test of β = 0 and that of ρ = 0 are...?'],
    [
      [['Lo stesso test', 'The same test'], true, ['La stessa statistica scritta in due modi: chiedere se la retta è piatta è chiedere se le variabili sono correlate.', 'The same statistic written in two ways: asking whether the line is flat is asking whether the variables are correlated.']],
      [['Due test diversi', 'Two different tests'], false, ['Sembrano diversi, ma b/SE(b) = r √(n - 2)/√(1 - r²): è lo stesso numero.', 'They look different, but b/SE(b) = r √(n - 2)/√(1 - r²): it is the same number.']],
      [['Uno il contrario dell\'altro', 'One the opposite of the other'], false, ['Dicono la stessa cosa: b/SE(b) = r √(n - 2)/√(1 - r²).', 'They say the same thing: b/SE(b) = r √(n - 2)/√(1 - r²).']],
    ],
    { hide: 'b1' },
  ),
  light('b1', (c) => [
    `Per Galton b = ${c.F.num(c.data.tilt, 3)} con errore standard ${c.F.num(c.data.error, 3)}, e p ha ${c.F.int(c.data.zeros)} zeri dopo la virgola: la retta non è piatta.`,
    `For Galton b = ${c.F.num(c.data.tilt, 3)} with standard error ${c.F.num(c.data.error, 3)}, and p has ${c.F.int(c.data.zeros)} zeros after the decimal point: the line is not flat.`,
  ]),
  so([
    'Con il test t: t = b/SE(b), lo stesso numero del test di ρ = 0. L\'intervallo b ± t SE(b) dice quanto può valere la pendenza vera.',
    'With the t test: t = b/SE(b), the same number as the test of ρ = 0. The interval b ± t SE(b) says what the true slope can be.',
  ]),
);

/** Samples of the page with true correlation 0.5 (hw.bivariateNormal) and the slopes their 95% interval still allows. */
const TRUST_SIZES = Object.freeze([5, 10, 20, 50, 200]);
const TRUST_RHO = 0.5;

const trustFacts = byKey((n) => {
  const { xs, ys } = hw.bivariateNormal(n, TRUST_RHO);
  const m = hw.bivariate(xs, ys);
  const [low, high] = m.slopeInterval;
  return { size: n, across: Array.from(xs), up: Array.from(ys), centreX: m.meanX, centreY: m.meanY, tilt: m.byx, ayx: m.ayx, low, high, half: high - m.byx, stat: m.t };
});

const trustFigure = (c) => {
  const { across, up, centreX, centreY, ayx, tilt, low, high } = c.data;
  return {
    x0: -3,
    x1: 3,
    y0: -3,
    y1: 3,
    aspect: [0.5, 0.8],
    xTicks: [-2, 0, 2],
    yTicks: [-2, 0, 2],
    xName: 'x',
    yName: 'y',
    lines: [
      { a: centreY - low * centreX, b: low, along: 'x', color: 2, dashed: true, width: 1.5, part: 'se' },
      { a: centreY - high * centreX, b: high, along: 'x', color: 2, dashed: true, width: 1.5, part: 'se' },
      { a: ayx, b: tilt, along: 'x', color: 1, width: 2.5, part: 'line' },
    ],
    points: [{ xs: across, ys: up, color: 0, size: 3.5, part: 'points', say: (x, y) => `x = ${c.F.num(x, 2)}, y = ${c.F.num(y, 2)}` }],
  };
};

const inferenceFormula = explain(
  ['Quanto ci si può fidare della pendenza?', 'How far can the slope be trusted?'],
  {
    pieces: { model: { line: 0 }, se: { line: 1 }, t: { line: 2 } },
    params: { size: 10 },
    controls: (c) => [slider('size', TRUST_SIZES, (v, F) => [`Punti: n = ${F.int(v)}`, `Points: n = ${F.int(v)}`])(c)],
    data: (p) => trustFacts(p.size),
    figure: trustFigure,
    label: ['Un campione con la sua retta e le pendenze che il suo intervallo al 95% permette ancora', 'A sample with its line and the slopes that its 95% interval still allows'],
  },
  tell((c) => [
    `Un campione di ${c.F.int(c.data.size)} punti con la sua retta, in rosso. Le due rette tratteggiate sono le pendenze che i dati permettono ancora, al 95%.`,
    `A sample of ${c.F.int(c.data.size)} points with its line, in red. The two dashed lines are the slopes the data still allow, at 95%.`,
  ]),
  light('se', (c) => [
    `SE(b) = s/√Sxx dice quanto può sbagliare la pendenza: qui b = ${c.F.num(c.data.tilt, 2)}, e quella vera sta fra ${c.F.num(c.data.low, 2)} e ${c.F.num(c.data.high, 2)}.`,
    `SE(b) = s/√Sxx says how far off the slope can be: here b = ${c.F.num(c.data.tilt, 2)}, and the true one lies between ${c.F.num(c.data.low, 2)} and ${c.F.num(c.data.high, 2)}.`,
  ]),
  pick(
    ['Con più punti, il ventaglio delle pendenze...?', 'With more points, the fan of slopes...?'],
    [
      [['Si stringe', 'Narrows'], true, ['Con più punti Sxx cresce e SE(b) cala: le pendenze possibili si avvicinano a quella vera.', 'With more points Sxx grows and SE(b) drops: the possible slopes come closer to the true one.']],
      [['Si allarga', 'Widens'], false, ['Al contrario: più punti vuol dire Sxx più grande e SE(b) più piccolo.', 'The opposite: more points means a larger Sxx and a smaller SE(b).']],
      [['Resta uguale', 'Stays the same'], false, ['Cambia: SE(b) = s/√Sxx, e Sxx cresce con i punti.', 'It changes: SE(b) = s/√Sxx, and Sxx grows with the points.']],
    ],
  ),
  move('size', (p) => p.size >= 200, ['Aumentate i punti n fino a 200.', 'Increase the points n up to 200.'], {
    after: (c) => [
      `Con ${c.F.int(c.data.size)} punti b = ${c.F.num(c.data.tilt, 2)} ± ${c.F.num(c.data.half, 2)}: il ventaglio quasi si chiude, e t = ${c.F.num(c.data.stat, 1)}.`,
      `With ${c.F.int(c.data.size)} points b = ${c.F.num(c.data.tilt, 2)} ± ${c.F.num(c.data.half, 2)}: the fan almost closes, and t = ${c.F.num(c.data.stat, 1)}.`,
    ],
  }),
  light('t', [
    't = b/SE(b) è la stessa statistica del test di ρ = 0, r √(n - 2)/√(1 - r²): chiedere se la retta è piatta è chiedere se c\'è correlazione.',
    't = b/SE(b) is the same statistic as the test of ρ = 0, r √(n - 2)/√(1 - r²): asking whether the line is flat is asking whether there is correlation.',
  ]),
  so([
    'Lo dice l\'errore standard SE(b) = s/√Sxx: la pendenza vera sta in b ± t SE(b), e il test t = b/SE(b) dice se può essere 0.',
    'The standard error SE(b) = s/√Sxx says it: the true slope lies in b ± t SE(b), and the test t = b/SE(b) says whether it can be 0.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.10 La regressione verso la media
// ---------------------------------------------------------------------------

const meanSection = explain(
  ['Perché i figli di genitori alti sono meno alti?', 'Why are children of tall parents less tall?'],
  {
    pieces: blocks(2),
    data: () => {
      const run = hw.regressionToMean();
      return { count: run.count, first: run.meanX, second: run.meanY };
    },
  },
  light('b0', [
    'Galton: i figli di genitori alti sono alti, ma meno dei genitori. In unità standard la previsione è r volte lo scarto, quindi più vicina alla media.',
    'Galton: children of tall parents are tall, but less than their parents. In standard units the prediction is r times the gap, so closer to the mean.',
  ]),
  pick(
    ['Gli host con più allarmi oggi, domani...?', 'The hosts with the most alarms today, tomorrow...?'],
    [
      [['Ne hanno meno, da soli', 'Have fewer, by themselves'], true, ['È la regressione verso la media: una parte degli allarmi di oggi era caso, e domani non si ripete.', 'It is regression towards the mean: part of today\'s alarms was chance, and tomorrow it does not repeat.']],
      [['Ne hanno di più', 'Have more'], false, ['Il contrario: in media scendono verso la media, anche senza nessun rimedio.', 'The opposite: on average they fall towards the mean, even without any remedy.']],
      [['Ne hanno tanti uguali', 'Have just as many'], false, ['Succederebbe solo se gli allarmi dei due giorni fossero perfettamente correlati, r = 1.', 'That would happen only if the alarms of the two days were perfectly correlated, r = 1.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', (c) => [
    `Sulla pagina i ${c.F.int(c.data.count)} host più rumorosi stanno a ${c.F.num(c.data.first, 2)} deviazioni standard il primo giorno e a ${c.F.num(c.data.second, 2)} il secondo, senza nessun rimedio.`,
    `On the page the ${c.F.int(c.data.count)} noisiest hosts stand at ${c.F.num(c.data.first, 2)} standard deviations on the first day and at ${c.F.num(c.data.second, 2)} on the second, with no remedy at all.`,
  ]),
  so([
    'Perché la correlazione fra genitori e figli non è perfetta: la previsione è r volte lo scarto, più vicina alla media. Vale anche all\'indietro.',
    'Because the correlation between parents and children is not perfect: the prediction is r times the gap, closer to the mean. It holds backwards too.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.11 Calcolarlo senza perdere cifre
// ---------------------------------------------------------------------------

/** The plain sums with the largest offset of the page (hw.cancellationRow), and how far SciPy and the page are from the exact r of the raw bytes. */
const numericNumbers = once(() => {
  const worst = hw.cancellationRow(hw.OFFSETS.length - 1);
  const { xs, ys, pearson } = rawBytes();
  const exact = hw.exactCheck(xs, ys).rDouble;
  return { sums: worst.naiveSxx, scipy: hw.ulpDistance(hw.SCIPY_PEARSON_BYTES, exact), page: hw.ulpDistance(pearson, exact) };
});

const numericsSection = explain(
  ['Perché un computer può sbagliare r?', 'Why can a computer get r wrong?'],
  { pieces: blocks(3), data: numericNumbers },
  pick(
    ['Sul computer una somma di quadrati può venire negativa?', 'On a computer, can a sum of squares come out negative?'],
    [
      [['Sì, per gli arrotondamenti', 'Yes, because of rounding'], true, (c) => [`Succede: con le date Unix in millisecondi aggiunte alle x di Anscombe, la formula in una passata dà Sxx = ${c.F.int(c.data.sums)}.`, `It happens: with Unix times in milliseconds added to Anscombe's x, the one-pass formula gives Sxx = ${c.F.int(c.data.sums)}.`]],
      [['No, mai', 'No, never'], false, (c) => [`Succede: con le x lontane da 0 la formula in una passata dà Sxx = ${c.F.int(c.data.sums)}.`, `It happens: with x far from 0 the one-pass formula gives Sxx = ${c.F.int(c.data.sums)}.`]],
      [['Solo con dati sbagliati', 'Only with wrong data'], false, ['I dati sono giusti: è la sottrazione di due numeri enormi e quasi uguali che perde tutte le cifre.', 'The data are right: it is the subtraction of two huge, nearly equal numbers that loses all the digits.']],
    ],
    { hide: 'b0' },
  ),
  light('b0', [
    'La formula dei libri sottrae due numeri enormi e quasi uguali quando i dati sono lontani da 0: restano solo gli errori di arrotondamento.',
    'The textbook formula subtracts two huge, nearly equal numbers when the data are far from 0: only the rounding errors are left.',
  ]),
  light('b1', [
    'Le cure: l\'algoritmo di Welford in una passata, due passate con somme compensate, o l\'aritmetica esatta con interi lunghi quanto serve.',
    'The cures: Welford\'s algorithm in one pass, two passes with compensated sums, or exact arithmetic with integers as long as needed.',
  ]),
  spot('b2', ['Toccate il paragrafo sulle librerie.', 'Tap the paragraph about the libraries.'], {
    after: (c) => [
      `Questo: sui byte grezzi di NSL-KDD pearsonr di SciPy sta a ${c.F.int(c.data.scipy)} ulp dal valore esatto di r, la pagina a ${c.F.int(c.data.page)}. Un ulp è l'ultima cifra di un double.`,
      `This one: on the raw bytes of NSL-KDD SciPy's pearsonr is ${c.F.int(c.data.scipy)} ulps from the exact value of r, the page ${c.F.int(c.data.page)}. An ulp is the last digit of a double.`,
    ],
  }),
  so([
    'Perché la formula dei libri sottrae numeri enormi e quasi uguali. Con due passate, somme compensate o interi esatti le cifre restano.',
    'Because the textbook formula subtracts huge, nearly equal numbers. With two passes, compensated sums or exact integers the digits stay.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.12 La correlazione nella sicurezza: variabili ridondanti e power analysis
// ---------------------------------------------------------------------------

const securitySection = explain(
  ['Che cosa c\'entra la correlazione con la sicurezza?', 'What does correlation have to do with security?'],
  {
    pieces: blocks(6),
    data: () => {
      const { xs, ys } = hw.nslPair('rerror_rate', 'srv_rerror_rate');
      return { twins: hw.bivariate(xs, ys).r };
    },
  },
  light('b0', (c) => [
    `Variabili quasi doppie: rerror_rate e srv_rerror_rate hanno r = ${c.F.num(c.data.twins, 3)}. Tenerle tutte e due non aggiunge niente, e rende instabile la regressione.`,
    `Near-duplicate features: rerror_rate and srv_rerror_rate have r = ${c.F.num(c.data.twins, 3)}. Keeping both adds nothing, and makes the regression unstable.`,
  ]),
  pick(
    ['Chiave AES di 16 byte: quante ipotesi prova la CPA?', 'A 16-byte AES key: how many guesses does CPA try?'],
    [
      [['16 × 256', '16 × 256'], true, ['Un byte alla volta: 256 ipotesi per ognuno dei 16 byte, invece di 2^128 chiavi.', 'One byte at a time: 256 guesses for each of the 16 bytes, instead of 2^128 keys.']],
      [['2^128', '2^128'], false, ['Quelle sono tutte le chiavi: la CPA divide il problema e attacca un byte alla volta.', 'Those are all the keys: CPA divides the problem and attacks one byte at a time.']],
      [['256', '256'], false, ['256 per ogni byte, e i byte sono 16: 16 × 256.', '256 for each byte, and there are 16 bytes: 16 × 256.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Il consumo del chip dipende dal peso di Hamming dei valori che calcola. Per ogni ipotesi sul byte si prevede quel peso: l\'ipotesi che correla meglio con le tracce è la chiave.',
    'The consumption of the chip depends on the Hamming weight of the values it computes. For each guess of the byte that weight is predicted: the guess that correlates best with the traces is the key.',
  ]),
  spot('b5', ['Toccate il paragrafo sulle difese.', 'Tap the paragraph about the defences.'], {
    after: [
      'Questo: il rumore, il mescolare l\'ordine dei byte e il mascheramento abbassano la correlazione; il mascheramento la porta a zero, ma non toglie la dipendenza.',
      'This one: noise, shuffling the order of the bytes and masking lower the correlation; masking brings it to zero, but does not remove the dependence.',
    ],
  }),
  so([
    'Due usi: trovare le variabili doppie in un dataset, e rubare una chiave AES guardando quale ipotesi correla meglio con il consumo del chip.',
    'Two uses: finding the duplicate features of a dataset, and stealing an AES key by seeing which guess correlates best with the consumption of the chip.',
  ]),
);

/** What the theory expects for the 256 guesses of the first key byte (hw.cpaTheory, S-box target): the right one, the ghosts, the traces. */
const RIGHT_KEY = hw.FIPS197_KEY[0];

const guessFacts = byKey((sigma) => {
  const t = hw.cpaTheory(sigma);
  return { sigma, heights: Array.from(t.expected), rho: t.rho, ghostRho: t.rhoGhost, kappa: t.rhoGhost / t.rho, need: Math.ceil(t.traces), zeroNeed: Math.ceil(t.tracesAgainstZero) };
});

const guessFigure = (c) => {
  const { heights } = c.data;
  const ghosts = [];
  heights.forEach((h, k) => {
    if (k !== RIGHT_KEY) ghosts.push(k, 0, k, h);
  });
  return {
    x0: -4,
    x1: 260,
    y0: -0.2,
    y1: 1,
    xTicks: [0, 64, 128, 192, 255],
    yTicks: [0, 0.5, 1],
    xName: inLang(c, ['ipotesi sul byte', 'guess of the byte']),
    yName: inLang(c, ['correlazione attesa', 'expected correlation']),
    segments: [
      { list: ghosts, color: 6, part: 'ghost' },
      { list: [RIGHT_KEY, 0, RIGHT_KEY, heights[RIGHT_KEY]], color: 1, part: 'rho' },
    ],
    markers: [{ x: RIGHT_KEY, y: heights[RIGHT_KEY], color: 1, radius: 5, part: 'rho', say: () => inLang(c, [`la chiave giusta: ${c.F.num(heights[RIGHT_KEY], 3)}`, `the right key: ${c.F.num(heights[RIGHT_KEY], 3)}`]) }],
  };
};

const securityFormula = explain(
  ['Come si ruba un byte di chiave con la correlazione?', 'How do you steal a key byte with correlation?'],
  {
    pieces: { rho: { line: 0 }, ghost: { line: 1 }, traces: { line: 2 } },
    params: { sigma: hw.CPA_DEFAULT.sigma },
    controls: (c) => [slider('sigma', hw.CPA_NOISES, (v, F) => [`Rumore: σ = ${F.num(v, 1)}`, `Noise: σ = ${F.num(v, 1)}`])(c)],
    data: (p) => guessFacts(p.sigma),
    figure: guessFigure,
    label: ['La correlazione che ognuna delle 256 ipotesi sul primo byte avrebbe con infinite tracce', 'The correlation each of the 256 guesses of the first byte would have with endless traces'],
  },
  tell([
    'Ogni barretta è un\'ipotesi sul primo byte della chiave, da 0 a 255: la sua altezza è la correlazione che avrebbe con infinite tracce di consumo.',
    'Each bar is a guess of the first byte of the key, from 0 to 255: its height is the correlation it would have with endless power traces.',
  ]),
  light('rho', (c) => [
    `La rossa è la chiave giusta: ρ = √(2/(2 + σ²)), qui ${c.F.num(c.data.rho, 3)} con σ = ${c.F.num(c.data.sigma, 1)}. Il 2 è la varianza del peso di Hamming di un byte.`,
    `The red one is the right key: ρ = √(2/(2 + σ²)), here ${c.F.num(c.data.rho, 3)} with σ = ${c.F.num(c.data.sigma, 1)}. The 2 is the variance of the Hamming weight of a byte.`,
  ]),
  light('ghost', (c) => [
    `Le grigie sono fantasmi: correlano con la giusta attraverso κ(d). Dopo la S-box il più forte arriva solo a ${c.F.num(c.data.ghostRho, 3)}, ${c.F.num(c.data.kappa, 4)} volte ρ.`,
    `The grey ones are ghosts: they correlate with the right one through κ(d). After the S-box the strongest only reaches ${c.F.num(c.data.ghostRho, 3)}, ${c.F.num(c.data.kappa, 4)} times ρ.`,
  ]),
  pick(
    ['Con più rumore, per trovare la chiave servono...?', 'With more noise, finding the key takes...?'],
    [
      [['Più tracce', 'More traces'], true, ['Il rumore abbassa ρ, e per staccare la chiave giusta dai fantasmi servono più tracce.', 'Noise lowers ρ, and setting the right key apart from the ghosts takes more traces.']],
      [['Meno tracce', 'Fewer traces'], false, ['Il contrario: il rumore abbassa ρ, e servono più tracce.', 'The opposite: noise lowers ρ, and more traces are needed.']],
      [['Le stesse tracce', 'The same traces'], false, ['Cambiano: con più rumore ρ scende, e le tracce crescono.', 'They change: with more noise ρ drops, and the traces grow.']],
    ],
  ),
  move('sigma', (p) => p.sigma >= 16, ['Portate il rumore σ a 16.', 'Bring the noise σ to 16.'], {
    after: (c) => [
      `Con σ = ${c.F.num(c.data.sigma, 1)} la chiave giusta scende a ${c.F.num(c.data.rho, 3)}: servono circa ${c.F.int(c.data.need)} tracce per staccarla dal fantasma più forte, ${c.F.int(c.data.zeroNeed)} contro una correlazione nulla.`,
      `With σ = ${c.F.num(c.data.sigma, 1)} the right key drops to ${c.F.num(c.data.rho, 3)}: it takes about ${c.F.int(c.data.need)} traces to set it apart from the strongest ghost, ${c.F.int(c.data.zeroNeed)} against a zero correlation.`,
    ],
  }),
  light('traces', [
    'Il numero di tracce viene dalla z di Fisher: la differenza fra le z della chiave giusta e del fantasma deve superare il rumore, che cala come 1/√(N - 3).',
    'The number of traces comes from Fisher\'s z: the difference between the z of the right key and of the ghost must exceed the noise, which drops as 1/√(N - 3).',
  ]),
  so([
    'Per ogni ipotesi sul byte si correla il suo modello con le tracce: la giusta ha ρ = √(2/(2 + σ²)), e le tracce che servono vengono dalla z di Fisher.',
    'For each guess of the byte its model is correlated with the traces: the right one has ρ = √(2/(2 + σ²)), and the traces needed come from Fisher\'s z.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-covariance': covarianceSection,
  'th-covariance/formula-1': covarianceFormula,
  'th-geometry': geometrySection,
  'th-geometry/formula-1': geometryFormula,
  'th-dependence': dependenceSection,
  'th-sampling': samplingSection,
  'th-sampling/formula-1': samplingFormula,
  'th-ranks': ranksSection,
  'th-least-squares': leastSquaresSection,
  'th-least-squares/formula-1': leastSquaresFormula,
  'th-lines': linesSection,
  'th-lines/formula-1': linesFormula,
  'th-variance': varianceSection,
  'th-variance/formula-1': varianceFormula,
  'th-inference': inferenceSection,
  'th-inference/formula-1': inferenceFormula,
  'th-mean': meanSection,
  'th-numerics': numericsSection,
  'th-security': securitySection,
  'th-security/formula-1': securityFormula,
});

export default GUIDES;
