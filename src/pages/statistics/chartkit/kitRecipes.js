// src/pages/statistics/chartkit/kitRecipes.js
// Le guide dei grafici che tornano in un homework dopo l'altro. Come si legge
// un grafico di quella specie si spiega sempre con le stesse parole; chi
// scrive la guida ci mette la domanda, che cosa sono i dati e la risposta. Una
// ricetta restituisce una guida come quelle scritte a mano (kitSteps.js).
import { lastInside, layerOf, pointOf, sizeOf, topOf, typicalHeight } from './kitRead.js';
import { find, guide, light, look, so } from './kitSteps.js';

const on = (v, c) => (typeof v === 'function' ? v(c) : v);
/** Some sentences one after the other, in both languages; one that is null is left out. */
export const join = (...texts) => (c) => [0, 1].map((i) => texts.map((t) => on(t, c)).filter(Boolean).map((t) => t[i]).join(' '));

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

/** The bars of a histogram. */
export const TALLER = ['Più è alta, più sono.', 'The taller, the more there are.'];
export const HIGHEST_BAR = ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'];
/** A logarithmic scale from the bottom up. */
export const POWERS = ['Ogni riga della griglia vale 10 volte quella sotto.', 'Every line of the grid is worth 10 times the one below.'];
/** The same, when a line may be worth more than 10 times the one below: it looks at the grid of the chart. */
export const gridOf = (c) => {
  const [low, next] = c.data.yTicks;
  const times = c.F.int(next / low);
  return [`Ogni riga della griglia vale ${times} volte quella sotto.`, `Every line of the grid is worth ${times} times the one below.`];
};
/** A time axis. */
export const THE_TIME = ['il tempo che passa', 'time goes by'];

/** How often chance alone gives at least as much, from a p-value. */
export const byChance = (p, F) => [`Il caso, da solo, fa almeno così tanto ${F.often(p)}.`, `Chance alone does at least this much ${F.often(p)}.`];

// ---------------------------------------------------------------------------
// La funzione di distribuzione empirica contro quella di una legge
// ---------------------------------------------------------------------------

/** The largest gap between the staircase and the curve of an empirical distribution function, from the segment drawn there: its place, how large it is and over how many values. */
export function largestGap(c) {
  const [x, y, , other] = layerOf(c, 'ks', 'segments').list;
  return { x, y, D: Math.abs(y - other), n: sizeOf(layerOf(c, 'ecdf', 'points')) };
}

/**
 * The staircase of the data against the curve of a law, and the place where
 * they are furthest apart. `what`: the values that are lined up; `x`: the
 * axis; `law`: what the curve is; `test(gap)`: its p-value, when the law is
 * known in advance; `answer(c, gap)`: the answer.
 */
export const staircase = ({ ask, what, x, law = ['La linea liscia è quella che la formula prevede, senza guardare i dati.', 'The smooth line is what the formula predicts, without looking at the data.'], test = null, steps = [], answer }) =>
  guide(
    ask,
    look(join(what, ['Andando verso destra, la scala sale di un gradino a ogni dato che incontra: parte da zero, e alla fine li ha contati tutti.', 'Going right, the staircase goes up a step at each one: at the start it has counted none, at the end all of them.']), { x, y: ['quanti ne ha già contati', 'how many it has counted'] }),
    light('cdf', law),
    find((c) => largestGap(c), {
      quiet: true,
      text: ['Dove sono più lontane le due linee? C\'è un pallino: passateci sopra, o toccatelo.', 'Where are the two lines furthest apart? A dot marks it: move over it, or tap it.'],
      after: (c) => {
        const g = largestGap(c);
        const most = [`Al massimo differiscono di ${c.F.hundred(g.D)} su 100.`, `At most they differ by ${c.F.hundred(g.D)} out of 100.`];
        return test ? join(most, byChance(test(g, c), c.F))(c) : most;
      },
    }),
    ...steps,
    so((c) => answer(c, largestGap(c))),
  );

// ---------------------------------------------------------------------------
// Il grafico dei quantili
// ---------------------------------------------------------------------------

/**
 * Each value against what a law expects of it. `what`: what a point is;
 * `last(c, { x, y })`: the words for the last point on the right, expected x
 * and measured y; `answer`.
 */
export const quantiles = ({ ask, what, x = ['quanto doveva essere', 'what it should be'], y = ['quanto è stato', 'what it was'], last, answer }) =>
  guide(
    ask,
    look(join(what, ['A destra quanto doveva essere secondo la formula, in alto quanto è stato davvero.', 'To the right, what it should be according to the formula; upwards, what it really was.']), { x, y }),
    light('diagonal', ['Sulla linea tratteggiata le due cose sono uguali. Sopra, il valore vero è più grande del previsto; sotto, più piccolo.', 'On the dashed line the two are equal. Above it the true value is larger than expected; below it, smaller.']),
    find((c) => lastInside(c), {
      part: 'points',
      quiet: true,
      text: ['Trovate l\'ultimo punto a destra: passateci sopra, o toccatelo.', 'Find the last point on the right: move over it, or tap it.'],
      after: (c) => last(c, lastInside(c)),
    }),
    so(answer),
  );

// ---------------------------------------------------------------------------
// Le nuvole di punti, con le rette e le curve che ci passano in mezzo
// ---------------------------------------------------------------------------

/** What a point of a cloud is. */
export const PAIRS = ['Ogni punto è una coppia di misure: una in orizzontale, l\'altra in verticale.', 'Each point is a pair of measures: one across, the other upwards.'];
/** The same, when equal points are drawn once. */
export const pairs = (c) => (layerOf(c, 'points', 'points').weights ? join(PAIRS, ['I punti più grandi ne contano tanti uguali.', 'The larger points stand for many equal ones.'])(c) : PAIRS);
/** The axes of a cloud whose measures have names of their own on the chart. */
export const TWO_MEASURES = { x: ['la prima misura', 'the first measure'], y: ['la seconda', 'the second'] };

/**
 * The two ways to guess one measure from the other, as two lines or two
 * curves of one cloud ('yx' and 'xy'). `what`: what they are, a line or a
 * curve; `steps`: more steps before the answer.
 */
export const bothWays = ({ ask, what, steps = [], answer }) =>
  guide(
    ask,
    look(pairs, TWO_MEASURES),
    light('yx', [`Questa ${what[0]} è fatta per indovinare l'altezza sapendo dove si è in orizzontale: rende piccoli gli errori in verticale.`, `This ${what[1]} is made to guess the height from the place across: it keeps the vertical errors small.`]),
    light('xy', ['Questa fa il contrario: conosce l\'altezza e indovina il posto in orizzontale. Rende piccoli gli errori di lato.', 'This one does the opposite: it knows the height and guesses the place across. It keeps the sideways errors small.']),
    ...steps,
    so(answer),
  );

/** What is left after a prediction, point by point, around zero; `steps`: what to look at in it. */
export const leftOver = ({ ask, steps }) =>
  guide(
    ask,
    look(['Ogni punto dice di quanto la previsione ha sbagliato. Sopra lo zero il valore vero era più alto, sotto più basso.', 'Each point says by how much the prediction was off. Above zero the true value was higher, below it lower.'], { x: TWO_MEASURES.x, y: ['di quanto si è sbagliato', 'how far off it was'] }),
    ...steps,
    so(['Se il modello è buono resta una nuvola senza forma. Se si vede ancora un disegno, una curva o un ventaglio, il modello non ha capito qualcosa.', 'If the model is good, a shapeless cloud is left. If a pattern still shows, a curve or a fan, the model has missed something.']),
  );

/** The point of a cloud of errors that is furthest from zero, to find, and how it compares with a typical one. */
export const worstError = (part = 'points') => {
  const cloud = (c) => layerOf(c, part, 'points');
  const worst = (c) => pointOf(cloud(c), topOf(cloud(c), (x, y) => Math.abs(y)));
  return find(worst, {
    part,
    quiet: true,
    text: ['Trovate l\'errore più grande, il punto più lontano dallo zero: passateci sopra, o toccatelo.', 'Find the largest error, the point furthest from zero: move over it, or tap it.'],
    after: (c) => [`Qui si sbaglia di ${c.F.sig(Math.abs(worst(c).y), 3)}, ${c.F.fold(Math.abs(worst(c).y) / typicalHeight(cloud(c)))} volte il solito.`, `Here it is off by ${c.F.sig(Math.abs(worst(c).y), 3)}, ${c.F.fold(Math.abs(worst(c).y) / typicalHeight(cloud(c)))} times as much as usual.`],
  });
};
