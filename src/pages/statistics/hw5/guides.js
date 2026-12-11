// src/pages/statistics/hw5/guides.js
// Le guide dei grafici dell'Homework #5, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, quello che si legge
// dai dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma. La funzione
// dell'Esercizio 1 la sceglie chi legge, o la scrive: le parole reggono con
// tutte, perche' guardano la curva com'e' adesso.
import * as hw from './homework5.js';
import * as view from './view.js';
import { firstWhere, last, middleShare, valuesOf } from '../chartkit/kitRead.js';
import { HIGHEST_BAR, gridOf, join } from '../chartkit/kitRecipes.js';
import { find, guide, light, look, move, pick, sketch, so } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// Parole e numeri che tornano
// ---------------------------------------------------------------------------

const HEIGHT = ['quanto è alta', 'how high it is'];
const HOW_WRONG = ['di quanto si sbaglia', 'how far off it is'];
const HOW_OFTEN = ['quanto spesso, per caso', 'how often, by chance'];

const sum = (list) => list.reduce((s, v) => s + v, 0);
/** The digits that are right in a result near 1, from its error: at most the 16 of the computer. */
const digitsOf = (error) => Math.min(16, Math.max(0, Math.floor(-Math.log10(Math.max(error, 1e-16)))));
/** A number of any size with two digits that count, from the billions on by name: [italiano, inglese]. */
const large = (F, v) => {
  if (v >= 1e9) return ['miliardi', 'billion'].map((name) => `${F.num(Number((v / 1e9).toPrecision(2)))} ${name}`);
  const n = v < 10 ? F.plain(Number(v.toPrecision(2))) : F.num(Number(v.toPrecision(2)));
  return [n, n];
};
/** The parts of a thing measured, and the cases that may happen: one, many, [italiano, inglese]. */
const PARTS = Object.freeze({ one: ['parte', 'part'], many: ['parti', 'parts'] });
const CASES = Object.freeze({ one: ['caso', 'case'], many: ['casi', 'cases'] });
/** An error as a share of the whole: "6 parti su 100", "1 parte su 2.000". */
function partOf(F, share, { one, many } = PARTS) {
  if (!Number.isFinite(share)) return ['una quantità infinita', 'an infinite amount'];
  if (share < 1e-12) return ['quasi niente', 'next to nothing'];
  if (share >= 1.05) return [`${F.fold(share)} volte il valore giusto`, `${F.fold(share)} times the right value`];
  if (share >= 0.0195) return [`${F.hundred(share)} ${many[0]} su 100`, `${F.hundred(share)} ${many[1]} out of 100`];
  const [it, en] = large(F, 1 / share);
  return [`1 ${one[0]} su ${it}`, `1 ${one[1]} in ${en}`];
}
/** An error as a part of a true value; as it is, when the true value is zero. */
const shareOf = (error, exact) => error / (Math.abs(exact) || 1);

// ---------------------------------------------------------------------------
// Esercizio 1. Le strisce di Riemann e gli strati di Lebesgue
// ---------------------------------------------------------------------------

/** By how much a picture of strips or layers is wrong, as a part of the true area. */
const missOf = ({ data }) => shareOf(Math.abs(data.total - data.exact), data.exact);
const missed = (c) => partOf(c.F, missOf(c));
const isRight = (c) => missOf(c) < 1e-13;

const BELOW = (c) => (c.data.yMin < 0 ? ['Dove la linea scende sotto lo zero, l\'area si toglie.', 'Where the line goes below zero, the area is taken away.'] : null);

/** The area between the curve and the rectangle of a strip: how badly it follows. */
function astray(c, strip) {
  const height = strip[c.data.kind];
  if (!Number.isFinite(height)) return Infinity;
  const inside = c.data.curve.filter(([x, y]) => x >= strip.x0 && x <= strip.x1 && Number.isFinite(y));
  return sum(inside.slice(1).map(([x, y], i) => ((x - inside[i][0]) * (Math.abs(y - height) + Math.abs(inside[i][1] - height))) / 2));
}
/** The strips that follow the curve worst, where to point at them: the worst one, and those as bad as it to the eye. */
function worstStrips(c) {
  const list = c.data.strips.map((s) => ({ s, off: astray(c, s) })).sort((p, q) => q.off - p.off);
  return list.filter(({ off }) => off >= 0.9 * list[0].off).map(({ s }) => ({ x: (s.x0 + s.x1) / 2, y: 0 }));
}
/** Whether some strip is wrong enough to be seen: more than 2% of the plot above and below it. */
const someAstray = (c) => Math.max(...c.data.strips.map((s) => astray(c, s))) > (0.02 * (c.data.yMax - c.data.yMin) * (c.data.b - c.data.a)) / c.data.strips.length;
const boundOf = (c, side) => sum(c.data.strips.map((s) => s[side] * (s.x1 - s.x0)));

const strips = guide(
  ['Come si misura un\'area con il bordo curvo?', 'How is an area with a curved edge measured?'],
  look(join(['La linea è il bordo di una figura. L\'integrale è la sua area, quella fra la linea e lo zero.', 'The line is the edge of a figure. The integral is its area, the one between the line and zero.'], BELOW), { y: HEIGHT, light: 'curve' }),
  light('strips', (c) => [`Riemann la taglia in ${c.F.int(c.data.strips.length)} strisce larghe uguali, e al posto di ognuna mette un rettangolo: l'area di un rettangolo si sa fare.`, `Riemann cuts it into ${c.F.int(c.data.strips.length)} strips of equal width, and puts a rectangle in the place of each: the area of a rectangle is easy.`]),
  find(worstStrips, {
    when: someAstray,
    quiet: true,
    text: ['Quale rettangolo segue peggio la linea? Passateci sopra, o toccatelo.', 'Which rectangle follows the line worst? Move over it, or tap it.'],
    after: ['Qui la linea cambia in fretta, e un\'altezza sola non può andare bene per tutta la striscia.', 'Here the line changes fast, and a single height cannot be right for the whole strip.'],
  }),
  move('strip-height', (p) => p['strip-height'] === 'upper', ['Ora, in ogni striscia, prendete l\'altezza del punto più alto: scegliete «Massimo».', 'Now, in every strip, take the height of the highest point: choose "Maximum".'], {
    when: (c) => c.params['strip-height'] !== 'upper',
    after: (c) => {
      if (!Number.isFinite(boundOf(c, 'upper'))) return ['Qui la prima striscia arriva all\'infinito, e il conto non finisce: per questa curva le strisce, da sole, non bastano.', 'Here the first strip runs to infinity, and the count never ends: for this curve the strips alone are not enough.'];
      const [most, least, exact] = [boundOf(c, 'upper'), boundOf(c, 'lower'), c.data.exact].map((v) => c.F.sig(v, 3));
      return [
        `Così i rettangoli coprono tutta la figura, e il conto non può venire troppo piccolo: ${most}. Con il punto più basso non può venire troppo grande: ${least}. Il valore vero non può uscire da lì: è ${exact}.`,
        `This way the rectangles cover the whole figure, and the count cannot be too small: ${most}. With the lowest point it cannot be too large: ${least}. The true value cannot get out of there: it is ${exact}.`,
      ];
    },
  }),
  so(['Con tanti rettangoli sottili. Se prendendo il punto più alto e prendendo il più basso si finisce per trovare lo stesso numero, quello è l\'integrale.', 'With many thin rectangles. If taking the highest point and taking the lowest one end up giving the same number, that is the integral.']),
);

/** The layer k of the picture: from which height to which, over how much of the base and in how many pieces, and whether it lies above zero. */
function layerAt(c, k) {
  const { levels, sets, a, b } = c.data;
  const pieces = sets[k - 1] || [];
  const length = sum(pieces.map(([x0, x1]) => x1 - x0));
  const above = levels[k] > 0;
  return { k, from: levels[k - 1], to: levels[k], above, share: (above ? length : b - a - length) / (b - a), pieces: pieces.length };
}
/** The layers on the chart, the longest first: those above zero, if there are any. */
function layersOf(c) {
  const all = c.data.levels.slice(1).map((level, i) => layerAt(c, i + 1)).filter((layer) => layer.from < c.data.yMax && layer.to > c.data.yMin);
  const above = all.filter((layer) => layer.above);
  return (above.length ? above : all).sort((p, q) => q.share - p.share);
}
/** The place on the chart of a layer. */
const placeOfLayer = (c) => (layer) => ({ x: (c.data.a + c.data.b) / 2, y: (Math.max(layer.from, c.data.yMin) + Math.min(layer.to, c.data.yMax)) / 2, layer });
const longest = (c) => {
  const list = layersOf(c);
  return list.filter((layer) => layer.share >= list[0].share - 1e-9).map(placeOfLayer(c));
};

/** The part under the lowest height of the curve, drawn in grey: no level cuts it. */
const GROUND = (c) => (c.data.levels[0] > 0 ? ['Il grigio in fondo c\'è dappertutto: la linea non scende mai fin lì.', 'The grey at the bottom is everywhere: the line never goes down that far.'] : null);

const layers = guide(
  ['E se l\'area si tagliasse in orizzontale?', 'What if the area were cut across instead?'],
  look(['Riemann la taglia in verticale, a strisce. Lebesgue taglia la stessa area in orizzontale, a strati, come una torta.', 'Riemann cuts it vertically, into strips. Lebesgue cuts the same area across, into layers, like a cake.'], { y: HEIGHT }),
  light('layers', join(['Ogni strato colorato sta solo dove la linea arriva fino a quell\'altezza: dove resta più bassa, si interrompe.', 'Each coloured layer is only where the line gets up to that height: where it stays lower, it breaks off.'], GROUND)),
  find(longest, {
    quiet: true,
    text: ['Trovate lo strato colorato più lungo: passateci sopra, o toccatelo.', 'Find the longest coloured layer: move over it, or tap it.'],
    after: (c) => {
      const { layer } = c.found;
      const list = layersOf(c);
      const share = c.F.hundred(layer.share);
      if (list.length > 1 && list[0].share - list[list.length - 1].share < 1e-9) return [`Qui sono lunghi tutti uguali: ${share} parti su 100 della base.`, `Here they are all equally long: ${share} parts out of 100 of the base.`];
      const inPieces = layer.above && layer.pieces > 1 ? [`, divise in ${c.F.int(layer.pieces)} pezzi`, `, in ${c.F.int(layer.pieces)} pieces`] : ['', ''];
      return [`Copre ${share} parti su 100 della base${inPieces[0]}.`, `It covers ${share} parts out of 100 of the base${inPieces[1]}.`];
    },
  }),
  pick(
    ['Per misurare uno strato, che cosa bisogna sapere?', 'What must be known to measure a layer?'],
    [
      [['Dove comincia e dove finisce', 'Where it starts and where it ends'], false, ['Non serve: conta quanto è lungo in tutto. Se è in tanti pezzi sparsi, basta sommarli.', 'That is not needed: what counts is how long it is in all. If it is in many scattered pieces, adding them is enough.']],
      [['Quanto è lungo in tutto, anche a pezzi', 'How long it is in all, even in pieces'], true, ['Lunghezza per altezza, come in un rettangolo. La lunghezza in tutto, pezzi compresi, si chiama misura.', 'Length times height, as in a rectangle. The length in all, pieces included, is called measure.']],
      [['Quanto è alta la linea in ogni punto', 'How high the line is at every point'], false, ['Basta sapere per quanto spazio la linea arriva a quell\'altezza, non quanto è alta punto per punto.', 'It is enough to know over how much space the line gets to that height, not how high it is point by point.']],
    ],
  ),
  so(['Con strati sempre più sottili viene la stessa area, contata in un altro modo: non quanto è alta la linea qui o là, ma per quanto spazio arriva a ogni altezza. Funziona anche con certe curve che le strisce non sanno misurare.', 'With ever thinner layers the same area comes out, counted another way: not how high the line is here or there, but over how much space it gets to each height. It works even with certain curves that the strips cannot measure.']),
);

const baseOf = (c) => valuesOf(c, 0)[0];
/** The heights that the curve reaches for about half of the space: the nearest to half, and those as near as it. */
function halfHeights(c) {
  const half = baseOf(c) / 2;
  const off = valuesOf(c, 0).map((v) => Math.abs(v - half));
  const best = Math.min(...off);
  return c.data.x.map((x, i) => ({ x, y: valuesOf(c, 0)[i], off: off[i] })).filter((p) => p.off <= best + 0.01 * half).sort((p, q) => p.off - q.off);
}
const measures = guide(
  ['Per quanto spazio la curva arriva a ogni altezza?', 'Over how much space does the curve reach each height?'],
  look(['La stessa curva come la vede Lebesgue: per ogni altezza, la linea dice per quanto spazio la curva ci arriva o va più su.', 'The same curve as Lebesgue sees it: for every height, the line says over how much space the curve gets there or goes higher.'], { x: ['le altezze', 'the heights'], y: ['per quanto spazio', 'over how much space'] }),
  sketch('series:0', ['Continuatela voi: salendo, lo spazio aumenta o diminuisce?', 'Go on with it yourself: going up, does the space grow or shrink?'], {
    given: 0.12,
    after: ['Non può mai aumentare: dove la curva arriva più in alto, è passata anche da più in basso.', 'It can never grow: where the curve gets higher, it has passed the lower heights, too.'],
  }),
  find(halfHeights, {
    quiet: true,
    text: ['Trovate un\'altezza che la curva raggiunge per circa metà dello spazio: passate sulla linea, o toccatela.', 'Find a height that the curve reaches over about half of the space: move over the line, or tap it.'],
    after: (c) => {
      const [share, height] = [c.F.hundred(c.found.y / baseOf(c)), c.F.sig(c.found.x, 3)];
      return [`Per ${share} parti su 100 dello spazio la curva arriva almeno a ${height}; nel resto è più bassa.`, `Over ${share} parts out of 100 of the space the curve gets to at least ${height}; in the rest it is lower.`];
    },
  }),
  so(['Sempre meno, andando verso l\'alto. A Lebesgue questa linea basta per calcolare l\'area: non gli serve sapere dove la curva è alta, solo per quanto.', 'Less and less, going up. This line is all Lebesgue needs to work out the area: not where the curve is high, only over how much space.']),
);

/** Whether the heights were in order from the start. */
const inOrder = (c) => valuesOf(c, 0).every((v, i) => Math.abs(v - valuesOf(c, 1)[i]) < 1e-9 * Math.max(1, Math.abs(v)));
const SAME_STICKS = ['Ogni bastoncino è ancora lì, lungo come prima: è cambiato solo il posto.', 'Every stick is still there, as long as before: only its place has changed.'];
const rearranged = guide(
  ['L\'area cambia se si rimettono in ordine le altezze?', 'Does the area change if the heights are put in order?'],
  light('series:0', ['La curva di partenza. Immaginate di riempirla di bastoncini in piedi, uno accanto all\'altro, ognuno alto quanto la curva in quel punto.', 'The curve at the start. Imagine filling it with standing sticks, one next to the other, each as tall as the curve at that point.']),
  sketch('series:1', ['Ora metteteli in fila dal più lungo al più corto: che linea fanno le punte?', 'Now line them up from the longest to the shortest: what line do the tips make?'], {
    after: (c) => (inOrder(c) ? ['Qui erano già in ordine, e le due linee sono una sopra l\'altra.', 'Here they were in order already, and the two lines lie one on the other.'] : ['Scende sempre: sono gli stessi bastoncini, rimessi in ordine.', 'It always goes down: they are the same sticks, put in order.']),
  }),
  pick(
    ['Quanto è grande adesso l\'area sotto?', 'How large is the area below now?'],
    [
      [['Più grande di prima', 'Larger than before'], false, SAME_STICKS],
      [['Uguale a prima', 'The same as before'], true, SAME_STICKS],
      [['Più piccola di prima', 'Smaller than before'], false, SAME_STICKS],
    ],
  ),
  so(['No. Per l\'area conta per quanto spazio c\'è ogni altezza, non dove: è l\'idea di Lebesgue. Si fa così anche per capire quanto a lungo una rete resta carica.', 'No. What counts for the area is how much space each height takes up, not where it is: that is Lebesgue\'s idea. The same is done to see for how long a network stays busy.']),
);

// --- la prova: piu' strisce, piu' strati

/** The functions with a step or a corner in the middle: with an even number of strips it falls on the edge of two, and the count is right by luck. */
const LUCKY = Object.freeze(['jump', 'indicator', 'vee']);
const luck = (c) => (isRight(c) && LUCKY.includes(c.params.function)
  ? ['Qui viene giusto per fortuna: la curva cambia di colpo proprio sul bordo fra due strisce. Provate con una striscia in più.', 'Here it comes out right by luck: the curve changes suddenly right on the edge between two strips. Try with one more strip.']
  : null);
const wrongBy = (c) => {
  const [it, en] = missed(c);
  return isRight(c) ? ['Il conto viene giusto.', 'The count comes out right.'] : [`Il conto sbaglia di ${it}.`, `The count is off by ${en}.`];
};
const slices = guide(
  ['Quante strisce bastano?', 'How many strips are enough?'],
  light('strips', join((c) => (c.data.strips.length === 1 ? ['Qui c\'è una striscia sola.', 'Here there is a single strip.'] : [`Qui le strisce sono ${c.F.int(c.data.strips.length)}.`, `Here there are ${c.F.int(c.data.strips.length)} strips.`]), wrongBy)),
  move('slices-n', (p) => p['slices-n'] + 1 >= 32, (c) => [`Tagliate più fine: portate le strisce ad almeno ${c.F.int(32)}.`, `Cut finer: bring the strips to at least ${c.F.int(32)}.`], {
    after: join(wrongBy, (c) => luck(c) || ['I rettangoli seguono la linea più da vicino.', 'The rectangles follow the line more closely.']),
  }),
  so(['Dipende dalla curva: dove è liscia ne bastano poche, dove ha gradini, punte o va su e giù in fretta ne servono tante. I programmi veri le fanno strette solo lì.', 'It depends on the curve: where it is smooth a few will do, where it has steps, peaks or fast ups and downs it takes many. Real programs make them narrow only there.']),
);
const cake = guide(
  ['Con più strati si sbaglia di meno?', 'Do more layers mean a smaller error?'],
  light('layers', join((c) => (c.data.levels.length === 2 ? ['Qui c\'è uno strato solo.', 'Here there is a single layer.'] : [`La stessa area, tagliata in ${c.F.int(c.data.levels.length - 1)} strati.`, `The same area, cut into ${c.F.int(c.data.levels.length - 1)} layers.`]), wrongBy)),
  move('slices-play', (p) => p['slices-k'] + 1 >= 32, ['Premete Avvia: strisce e strati aumentano insieme, da soli.', 'Press Play: strips and layers grow together, by themselves.'], { after: wrongBy }),
  so((c) => (c.data.capped
    ? ['Sì, finché la curva resta finita: lo sbaglio non supera lo spessore di uno strato lungo quanto la base. Questa va all\'infinito, e quello che sta sopra l\'ultimo strato resta fuori.', 'Yes, as long as the curve stays finite: the error never exceeds one layer as long as the base. This one runs to infinity, and what lies above the last layer is left out.']
    : ['Sì, e per qualunque curva che non vada all\'infinito: lo sbaglio non supera mai uno strato lungo quanto la base. Più gli strati sono sottili, meno si può sbagliare.', 'Yes, and for any curve that does not run to infinity: the error never exceeds one layer as long as the base. The thinner the layers, the less it can be off.'])),
);

// --- il confronto e il costo

const PIECES = ['quante strisce, o strati', 'how many strips, or layers'];
/** The error of the strips and that of the layers with the most pieces of the chart. */
const finals = (c) => [0, 1].map((i) => valuesOf(c, i)[c.data.x.length - 1]);
const duel = (c) => {
  const [s, l] = finals(c).map((v) => partOf(c.F, shareOf(v, c.data.exact)));
  return [`Le strisce sbagliano di ${s[0]}, gli strati di ${l[0]}.`, `The strips are off by ${s[1]}, the layers by ${l[1]}.`];
};
const SMOOTH_OR_NOT = ['Di solito le strisce vincono sulle curve lisce, gli strati su quelle che hanno gradini o spigoli, o che vanno all\'infinito.', 'Usually the strips win on smooth curves, the layers on those with steps or corners, or that run to infinity.'];
const compare = guide(
  ['Strisce o strati: chi sbaglia di meno?', 'Strips or layers: which one is less wrong?'],
  look(join(['Andando a destra i pezzi aumentano, e più una linea è bassa meno si sbaglia.', 'Going right the pieces grow in number, and the lower a line, the smaller the error.'], gridOf), { x: PIECES, y: HOW_WRONG }),
  light(['series:0', 'series:2'], (c) => (valuesOf(c, 2).some((v) => v !== null)
    ? ['Le strisce di Riemann. La linea piena è lo sbaglio vero; la tratteggiata è il massimo possibile, e si sa anche senza conoscere il risultato giusto.', 'Riemann\'s strips. The solid line is the true error; the dashed one is the largest possible, known even without knowing the right result.']
    : ['Le strisce di Riemann. Una garanzia su quanto si può sbagliare, qui, non c\'è: la prima striscia arriva all\'infinito.', 'Riemann\'s strips. Here there is no guarantee on how far off it can be: the first strip runs to infinity.'])),
  light(['series:1', 'series:3'], ['Gli strati di Lebesgue. Anche qui la linea piena è lo sbaglio vero, e la tratteggiata il massimo possibile.', 'Lebesgue\'s layers. Here, too, the solid line is the true error, and the dashed one the largest possible.']),
  pick(
    (c) => [`Guardate l'ultimo punto a destra: con ${c.F.int(last(c.data.x))} pezzi, chi sbaglia di meno?`, `Look at the last point on the right: with ${c.F.int(last(c.data.x))} pieces, which one is less wrong?`],
    [
      [['Le strisce', 'The strips'], (c) => finals(c)[0] < finals(c)[1], duel],
      [['Gli strati', 'The layers'], (c) => finals(c)[0] >= finals(c)[1], duel],
    ],
    { light: ['series:0', 'series:1'] },
  ),
  so(join((c) => (finals(c)[0] < finals(c)[1] ? ['Su questa curva, le strisce.', 'On this curve, the strips.'] : ['Su questa curva, gli strati.', 'On this curve, the layers.']), SMOOTH_OR_NOT)),
);

const GOOD_ENOUGH = 0.01;
/** How many calculations each of the two takes to be off by less than one part in a hundred; null if it never gets there. */
const prices = (c) => [0, 1].map((i) => {
  const at = firstWhere(c, i, (v) => v <= GOOD_ENOUGH);
  return at < 0 ? null : c.data.x[at];
});
const costWords = (c) => {
  const [s, l] = prices(c);
  const most = c.F.int([0, 1].map((i) => last(c.data.x.map((x, k) => (Number.isFinite(valuesOf(c, i)[k]) ? x : null))))[s === null ? 0 : 1]);
  if (s === null && l === null) return ['Nessuno dei due ci arriva, con i calcoli fatti qui.', 'Neither gets there, with the calculations made here.'];
  if (s === null) return [`Le strisce non ci arrivano, nemmeno con ${most} calcoli; agli strati ne servono ${c.F.int(l)}.`, `The strips do not get there, not even with ${most} calculations; the layers need ${c.F.int(l)}.`];
  if (l === null) return [`Alle strisce ne bastano ${c.F.int(s)}; gli strati non ci arrivano nemmeno con ${most}.`, `The strips need only ${c.F.int(s)}; the layers do not get there even with ${most}.`];
  return [`Alle strisce ne bastano ${c.F.int(s)}, agli strati ne servono ${c.F.int(l)}.`, `The strips need only ${c.F.int(s)}, the layers ${c.F.int(l)}.`];
};
const cost = guide(
  ['Quanta fatica costa un risultato preciso?', 'How much work does a precise result take?'],
  look(join(['Per fare il conto si calcola quanto è alta la curva in tanti punti. Più a destra, più calcoli; più in basso, meno si sbaglia.', 'To do the sum, the height of the curve is worked out at many points. Further right, more calculations; further down, a smaller error.'], gridOf), { x: ['quanti calcoli', 'how many calculations'], y: HOW_WRONG }),
  light('series:0', (c) => [`Alle strisce di Riemann basta un calcolo per striscia: si parte da ${c.F.int(c.data.x[firstWhere(c, 0, () => true)])}.`, `Riemann's strips take one calculation each: they start from ${c.F.int(c.data.x[firstWhere(c, 0, () => true)])}.`]),
  light('series:1', (c) => [`Gli strati di Lebesgue devono prima cercare dove la curva passa per ogni altezza: si parte già da ${c.F.int(c.data.x[firstWhere(c, 1, () => true)])}.`, `Lebesgue's layers must first look for where the curve crosses each height: they start from ${c.F.int(c.data.x[firstWhere(c, 1, () => true)])}.`]),
  pick(
    ['Chi arriva con meno calcoli a sbagliare meno di 1 parte su 100?', 'Which one gets below an error of 1 part in 100 with fewer calculations?'],
    [
      [['Le strisce', 'The strips'], (c) => prices(c)[0] !== null && (prices(c)[1] === null || prices(c)[0] < prices(c)[1]), costWords],
      [['Gli strati', 'The layers'], (c) => prices(c)[1] !== null && (prices(c)[0] === null || prices(c)[1] <= prices(c)[0]), costWords],
      [['Nessuno dei due', 'Neither of them'], (c) => prices(c).every((v) => v === null), costWords],
    ],
  ),
  so(['Alle strisce quasi sempre molta meno. Gli strati convengono quando si sa già per quanto spazio si arriva a ogni altezza: come con le monete già divise per valore.', 'Strips almost always take far less. Layers pay off when it is already known over how much space each height is reached: as with coins already sorted by value.']),
);

// --- Thomae: un filo sopra ogni frazione

/** The area under the staircase of the chart. */
const stairs = (c) => sum(c.data.curve.slice(1).map(([x, y], i) => (x - c.data.curve[i][0]) * ((y + c.data.curve[i][1]) / 2)));
/** Half way up the thread of a fraction. */
const threadAt = (p, q) => ({ x: p / q, y: 1 / (2 * q) });
/** With finer strips, from the table of the section: how many, and the area of the staircase. */
const finest = () => {
  const rows = view.pathological().thomae;
  return rows[rows.length - 1];
};
const SHRINKS = (c) => [`I fili alti sono pochi, e strisce più sottili li coprono con meno spazio: con ${c.F.int(finest().n)} strisce l'area è già ${c.F.sig(finest().upper, 2)}.`, `The tall threads are few, and thinner strips cover them with less space: with ${c.F.int(finest().n)} strips the area is already ${c.F.sig(finest().upper, 2)}.`];
const threads = guide(
  ['Si può misurare una figura fatta solo di fili?', 'Can a figure made only of threads be measured?'],
  look(['Sopra ogni frazione c\'è un filo: alto 1/2 sopra 1/2, alto 1/3 sopra 1/3 e 2/3, e così via. Sopra tutti gli altri numeri non c\'è niente.', 'Over every fraction there is a thread: 1/2 tall over 1/2, 1/3 tall over 1/3 and 2/3, and so on. Over all the other numbers there is nothing.'], { x: ['i numeri da 0 a 1', 'the numbers from 0 to 1'], y: ['quanto è alto il filo', 'how tall the thread is'] }),
  find(() => threadAt(1, 2), {
    quiet: true,
    text: ['Trovate il filo di 1/2: passateci sopra, o toccatelo.', 'Find the thread of 1/2: move over it, or tap it.'],
    after: (c) => {
      const q = Math.max(...c.data.bars.map((b) => b.q));
      return [`È alto 1/2. Più è grande il numero sotto la frazione, più il filo è corto: quello di 1/${q} è alto solo 1/${q}.`, `It is 1/2 tall. The larger the number below in the fraction, the shorter the thread: that of 1/${q} is only 1/${q} tall.`];
    },
  }),
  light('curve', (c) => [`La scala è il conto di Riemann: di ogni striscia prende il filo più alto. Con ${c.F.int(c.data.strips)} strisce l'area viene ${c.F.sig(stairs(c), 2)}.`, `The staircase is Riemann's count: in every strip it takes the tallest thread. With ${c.F.int(c.data.strips)} strips the area is ${c.F.sig(stairs(c), 2)}.`]),
  pick(
    ['E con strisce sempre più sottili, quanto viene?', 'And with ever thinner strips, how much is it?'],
    [
      [['Sempre circa uguale', 'Always about the same'], false, SHRINKS],
      [['Sempre più vicino a zero', 'Ever closer to zero'], true, SHRINKS],
      [['Sempre di più', 'More and more'], false, SHRINKS],
    ],
  ),
  so(['Sì, e viene zero: i fili sono infiniti, ma senza spessore, e quelli alti sono pochi. Se fossero tutti alti 1, come in Dirichlet, le strisce non darebbero più un numero solo.', 'Yes, and it is zero: the threads are infinitely many, but have no thickness, and the tall ones are few. If they were all 1 tall, as in Dirichlet, the strips would no longer give a single number.']),
);

// --- il traffico di un giorno

const TRAFFIC = ['traffico, in Mb/s', 'traffic, in Mb/s'];
/** How long the traffic stayed above the threshold of the layer k of the chart, in hours. */
const hoursAbove = (c, k) => sum((c.data.sets[k - 1] || []).map(([from, to]) => to - from));
const inMinutes = (F, hours) => [`${F.int(hours * 60)} minuti`, `${F.int(hours * 60)} minutes`];
const inTime = (F, hours) => (hours >= 1.5 ? [`circa ${F.int(hours)} ore`, `about ${F.int(hours)} hours`] : inMinutes(F, hours));
const topLayer = (c) => c.data.levels.length - 1;
const LOST = (c) => {
  const share = c.F.hundred(hw.trafficReport().attackShare);
  return [`L'attacco è solo ${share} parti su 100 del traffico del giorno: nel totale si perde.`, `The attack is only ${share} parts out of 100 of the traffic of the day: in the total it gets lost.`];
};
const day = guide(
  ['Per quanto tempo il traffico è stato alto?', 'For how long was the traffic high?'],
  look(['Il traffico di un server in un giorno. Nel pomeriggio cresce; di sera fa un picco sottile: lo stanno attaccando.', 'The traffic of a server over a day. In the afternoon it grows; in the evening there is a thin peak: it is under attack.'], { x: ['le ore del giorno', 'the hours of the day'], y: TRAFFIC, light: 'curve' }),
  light('layers', ['Ogni strato copre le ore in cui il traffico supera una certa soglia: si legge per quanto tempo, non solo quanto.', 'Each layer covers the hours when the traffic is above a certain threshold: it shows for how long, not only how much.']),
  find((c) => ({ x: (c.data.sets[topLayer(c) - 1][0][0] + c.data.sets[topLayer(c) - 1][0][1]) / 2, y: (c.data.levels[topLayer(c)] + c.data.levels[topLayer(c) - 1]) / 2 }), {
    quiet: true,
    text: ['Trovate lo strato più in alto: passateci sopra, o toccatelo.', 'Find the top layer: move over it, or tap it.'],
    after: (c) => {
      const [it, en] = inMinutes(c.F, hoursAbove(c, topLayer(c)));
      return [`Sopra ${c.F.int(c.data.levels[topLayer(c)])} Mb/s il traffico ci è stato solo ${it}: è l'attacco.`, `Above ${c.F.int(c.data.levels[topLayer(c)])} Mb/s the traffic stayed for only ${en}: it is the attack.`];
    },
  }),
  pick(
    ['Chi guarda solo quanto traffico c\'è stato in tutto il giorno, se ne accorge?', 'Does someone who only looks at the total traffic of the day notice it?'],
    [
      [['Sì, il totale esplode', 'Yes, the total explodes'], false, LOST],
      [['No, il totale cambia poco', 'No, the total hardly changes'], true, LOST],
    ],
  ),
  so((c) => {
    const low = c.data.levels.indexOf(300);
    const [[it, en], [itTop, enTop]] = [inTime(c.F, hoursAbove(c, low)), inMinutes(c.F, hoursAbove(c, topLayer(c)))];
    return [
      `Dipende da che cosa vuol dire alto: sopra ${c.F.int(c.data.levels[low])} Mb/s per ${it}, sopra ${c.F.int(c.data.levels[topLayer(c)])} per ${itTop}. Tagliare a strati, come Lebesgue, risponde proprio a questo.`,
      `It depends on what high means: above ${c.F.int(c.data.levels[low])} Mb/s for ${en}, above ${c.F.int(c.data.levels[topLayer(c)])} for ${enTop}. Cutting into layers, as Lebesgue does, answers just that.`,
    ];
  }),
);

/** The speeds drawn on the duration curve, from the lowest, and how long the traffic of the day stays above one of them. */
const speeds = (c) => c.data.series.slice(1).map((s) => s.values[0]);
const timeAbove = (y) => hw.trafficReport().rows.find((r) => r.y === y).hours;
const ENOUGH = 500;
const LEFT_OUT = (c) => [`Il traffico supera ${c.F.int(ENOUGH)} Mb/s per ${inMinutes(c.F, timeAbove(ENOUGH))[0]} in tutto il giorno.`, `The traffic is above ${c.F.int(ENOUGH)} Mb/s for ${inMinutes(c.F, timeAbove(ENOUGH))[1]} in the whole day.`];
const duration = guide(
  ['Quanta banda serve perché basti quasi sempre?', 'How much bandwidth is enough almost all the time?'],
  look(['Gli stessi minuti del giorno rimessi in ordine: a sinistra i più carichi, a destra i più tranquilli.', 'The same minutes of the day put in order: the busiest on the left, the quietest on the right.'], { x: ['quante ore del giorno', 'how many hours of the day'], y: TRAFFIC }),
  light((c) => speeds(c).map((y, i) => `series:${i + 1}`), (c) => [`Le linee tratteggiate sono ${c.F.int(speeds(c).length)} connessioni che si potrebbero comprare, da ${c.F.int(speeds(c)[0])} a ${c.F.int(last(speeds(c)))} Mb/s.`, `The dashed lines are ${c.F.int(speeds(c).length)} connections one could buy, from ${c.F.int(speeds(c)[0])} to ${c.F.int(last(speeds(c)))} Mb/s.`]),
  find((c) => {
    const i = firstWhere(c, 0, (v) => v < speeds(c)[0]);
    return { x: c.data.x[i], y: valuesOf(c, 0)[i] };
  }, {
    light: ['series:0', 'series:1'],
    quiet: true,
    text: ['Dove il traffico scende sotto la più bassa delle linee tratteggiate? Passateci sopra, o toccatelo.', 'Where does the traffic go below the lowest of the dashed lines? Move over it, or tap it.'],
    after: (c) => [`Da qui in poi bastano ${c.F.int(speeds(c)[0])} Mb/s. Restano fuori le ${c.F.num(timeAbove(speeds(c)[0]), 1)} ore più cariche del giorno.`, `From here on ${c.F.int(speeds(c)[0])} Mb/s are enough. The ${c.F.num(timeAbove(speeds(c)[0]), 1)} busiest hours of the day are left out.`],
  }),
  pick(
    (c) => [`E con ${c.F.int(ENOUGH)} Mb/s, per quanto tempo al giorno la connessione sarebbe troppo stretta?`, `And with ${c.F.int(ENOUGH)} Mb/s, for how long a day would the connection be too narrow?`],
    [
      [['Pochi minuti', 'A few minutes'], () => timeAbove(ENOUGH) < 1, LEFT_OUT],
      [['Qualche ora', 'A few hours'], () => timeAbove(ENOUGH) >= 1 && timeAbove(ENOUGH) < 12, LEFT_OUT],
      [['Quasi tutto il giorno', 'Almost all day'], () => timeAbove(ENOUGH) >= 12, LEFT_OUT],
    ],
  ),
  so((c) => {
    const top = c.F.int(Math.ceil(hw.trafficReport().peak / 100) * 100);
    const [it, en] = inMinutes(c.F, timeAbove(ENOUGH));
    return [`Con ${c.F.int(ENOUGH)} Mb/s si è coperti per tutto il giorno tranne ${it}. Per coprire anche il picco ne servirebbero quasi ${top}: il doppio, per così poco tempo.`, `With ${c.F.int(ENOUGH)} Mb/s the whole day is covered except ${en}. To cover the peak as well it would take almost ${top}: twice as much, for so little time.`];
  }),
);

// --- Monte Carlo

const ESTIMATE = ['l\'area stimata', 'the estimated area'];
/** The function whose estimates now and then jump: its values have no top. */
const JUMPY = 'unbounded';
const darts = guide(
  ['Si può misurare un\'area tirando a caso?', 'Can an area be measured by throwing at random?'],
  look((c) => [`Si scelgono ${c.F.int(c.data.perRun)} punti a caso sulla base, e dall'altezza media della curva si ricava l'area. Rifatto ${c.F.int(c.data.runs)} volte: ogni barra conta le stime uscite lì.`, `${c.F.int(c.data.perRun)} points are chosen at random on the base, and the average height of the curve gives the area. Done ${c.F.int(c.data.runs)} times over: each bar counts the estimates that came out there.`], { x: ESTIMATE, y: ['quante volte', 'how many times'] }),
  light('marker', (c) => [`La riga tratteggiata è l'area vera, ${c.F.sig(c.data.marker, 4)}. Le stime le stanno intorno, un po' sopra e un po' sotto.`, `The dashed line is the true area, ${c.F.sig(c.data.marker, 4)}. The estimates lie around it, some above and some below.`]),
  find('max', {
    part: 'bars',
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) => {
      const tallest = c.data.bars.reduce((a, b) => (b.count > a.count ? b : a));
      return [`Qui sono finite ${c.F.int(tallest.count)} stime su ${c.F.int(c.data.runs)}. Andando via dal centro sono sempre di meno.`, `${c.F.int(tallest.count)} estimates out of ${c.F.int(c.data.runs)} ended up here. Away from the centre there are fewer and fewer.`];
    },
  }),
  light('curve', (c) => (c.params['mc-function'] === JUMPY
    ? ['La linea è la forma che gli sbagli dovrebbero avere, una campana. Qui la seguono male: ogni tanto un punto cade dove la curva è altissima, e la stima salta.', 'The line is the shape the errors should have, a bell. Here they follow it badly: now and then a point falls where the curve is very high, and the estimate jumps.']
    : ['La linea è la forma che gli sbagli devono avere secondo la teoria: una campana. Le barre la seguono.', 'The line is the shape the errors must have according to the theory: a bell. The bars follow it.'])),
  so((c) => {
    const [from, to] = middleShare(c, 0.95).map((v) => c.F.sig(v, 4));
    return [`Sì. Una stima sola sbaglia un po', ma si sa di quanto: 95 volte su 100 sta fra ${from} e ${to}. Di solito, con 4 volte i punti lo sbaglio si dimezza.`, `Yes. A single estimate is a little off, but it is known by how much: 95 times out of 100 it lies between ${from} and ${to}. Usually, with 4 times the points the error halves.`];
  }),
);

/** Whether the estimate has got to the last point. */
const drawn = (c) => Number.isFinite(valuesOf(c, 0)[c.data.x.length - 1]);
/** How uncertain the estimate is with k points. */
const doubtAt = (c, k) => c.data.path.find((p) => p.k === k).se;
const FEW = 1000;
const NARROWER = (c) => {
  const many = last(c.data.x);
  const times = c.F.fold(doubtAt(c, FEW) / doubtAt(c, many));
  return [`Da ${c.F.int(FEW)} a ${c.F.int(many)} punti sono ${c.F.int(many / FEW)} volte tanti, e la fascia si è ristretta solo di ${times} volte.`, `From ${c.F.int(FEW)} to ${c.F.int(many)} points there are ${c.F.int(many / FEW)} times as many, and the band has become only ${times} times narrower.`];
};
const path = guide(
  ['Quanti punti a caso servono?', 'How many random points does it take?'],
  look(['Si aggiungono punti a caso, sempre di più, e ogni volta si rifà la stima dell\'area. La riga tratteggiata è il valore vero.', 'Random points are added, more and more, and each time the area is estimated again. The dashed line is the true value.'], { x: ['quanti punti', 'how many points'], y: ESTIMATE }),
  move('mc-play', (p, c) => drawn(c), ['Premete Avvia: come si muove la stima all\'inizio, e come dopo?', 'Press Play: how does the estimate move at the start, and how later?'], {
    after: (c) => [`All'inizio salta, poi si calma. Dopo ${c.F.int(last(c.data.x))} punti dice ${c.F.sig(last(valuesOf(c, 0)), 4)}; il valore vero è ${c.F.sig(valuesOf(c, 1)[0], 4)}.`, `At the start it jumps, then it calms down. After ${c.F.int(last(c.data.x))} points it says ${c.F.sig(last(valuesOf(c, 0)), 4)}; the true value is ${c.F.sig(valuesOf(c, 1)[0], 4)}.`],
  }),
  light('series:0', ['La fascia dice quanto ci si può fidare: di solito il valore vero ci sta dentro 95 volte su 100. Con più punti si stringe.', 'The band says how far the estimate can be trusted: usually the true value lies inside it 95 times out of 100. With more points it narrows.']),
  pick(
    ['Guardate la fascia: con 100 volte i punti, diventa 100 volte più stretta?', 'Look at the band: with 100 times the points, does it become 100 times narrower?'],
    [
      [['Sì', 'Yes'], false, NARROWER],
      [['No, molto meno', 'No, much less'], true, NARROWER],
    ],
  ),
  so(['Dipende da quanto si vuole essere precisi: di solito una cifra giusta in più costa 100 volte i punti. Per una curva sola conviene tagliare; il caso vince quando le cose da misurare sono tante insieme.', 'It depends on how precise one wants to be: usually one more right digit costs 100 times the points. For a single curve cutting is better; chance wins when many things are measured at once.']),
);

// ---------------------------------------------------------------------------
// Esercizio 2. L'area sotto la campana
// ---------------------------------------------------------------------------

const centreOfBell = (c) => (c.data.x0 + c.data.x1) / 2;
const below = (c) => hw.normalCdf(c.data.to);
const inside = (c) => [`Sono ${c.F.num(100 * below(c), 1)} su 100: fuori ne restano solo ${c.F.num(100 * (1 - below(c)), 1)}.`, `They are ${c.F.num(100 * below(c), 1)} out of 100: only ${c.F.num(100 * (1 - below(c)), 1)} are left out.`];
const bell = guide(
  ['Quanto spesso un valore sta sotto una soglia?', 'How often does a value stay below a threshold?'],
  look(['La campana dice quali valori capitano di più: spesso dove è alta, di rado dove è bassa.', 'The bell says which values come up most: often where it is high, seldom where it is low.'], { x: ['i valori possibili', 'the possible values'], y: ['quanto spesso capitano', 'how often they come up'] }),
  light('area', (c) => [`Tutta l'area sotto la campana sono tutti i casi. Quella colorata sono i casi in cui il valore sta sotto ${c.F.plain(c.data.to)}.`, `The whole area under the bell is all the cases. The coloured one is the cases where the value stays below ${c.F.plain(c.data.to)}.`]),
  pick(
    ['A occhio, quanti casi su 100 sono nella parte colorata?', 'By eye, how many cases out of 100 are in the coloured part?'],
    [
      [['Circa la metà', 'About half'], (c) => below(c) >= 0.35 && below(c) < 0.65, inside],
      [['Circa 80', 'About 80'], (c) => below(c) >= 0.65 && below(c) < 0.9, inside],
      [['Più di 95', 'More than 95'], (c) => below(c) >= 0.95, inside],
    ],
  ),
  find((c) => ({ x: centreOfBell(c), y: 0 }), {
    quiet: true,
    text: ['Trovate la soglia che lascia sotto proprio la metà dei casi: passateci sopra, o toccatela.', 'Find the threshold that leaves exactly half of the cases below: move over it, or tap it.'],
    after: ['È il centro, sotto la cima: la campana è uguale dalle due parti.', 'It is the centre, below the top: the bell is the same on both sides.'],
  }),
  so(['Lo dice l\'area a sinistra della soglia. Una formula esatta, fatta con le operazioni di sempre, non esiste, ed è dimostrato: l\'area si può solo approssimare, e il resto dell\'esercizio dice come.', 'The area to the left of the threshold tells. No exact formula made of the usual operations exists, and this is proved: the area can only be approximated, and the rest of the exercise says how.']),
);

/** What each piece of a rule is like, after "ogni pezzo". */
const SHAPES = Object.freeze({
  left: ['ha la cima piatta, all\'altezza della campana sul suo bordo sinistro', 'has a flat top, at the height of the bell on its left edge'],
  midpoint: ['ha la cima piatta, all\'altezza della campana nel suo mezzo', 'has a flat top, at the height of the bell in its middle'],
  trapezoid: ['ha la cima inclinata, e tocca la campana alle due estremità', 'has a slanted top, and touches the bell at both ends'],
  simpson: ['ha la cima curva, e tocca la campana in tre punti', 'has a curved top, and touches the bell at three points'],
  gauss: ['ha la sua larghezza, ed è alto come la campana nel punto scelto da Gauss', 'has its own width, and is as high as the bell at the point chosen by Gauss'],
});
const RULE = 'area-rule';
/** How far off the rule is, in cases out of all of them: next to an area of almost nothing any error would look huge. */
const howFar = (c) => {
  const [it, en] = partOf(c.F, Math.abs(c.data.total - c.data.exact), CASES);
  return [`Sbaglia di ${it}.`, `It is off by ${en}.`];
};
/** The line of the chart dragged to the other side of the bell. */
const across = (side, words) =>
  move('area-z', (p) => side * view.zOfIndex(p['area-z']) >= 0.5, words, {
    when: (c) => side * view.zOfIndex(c.params['area-z']) < 0.5 && (side < 0 || view.zOfIndex(c.params['area-z']) <= -0.5),
    handle: 'z',
    after: (c) => [`A sinistra della riga ora stanno ${c.F.hundred(c.data.exact)} casi su 100: mentre la trascinate, l'area si ricalcola.`, `To the left of the line there are now ${c.F.hundred(c.data.exact)} cases out of 100: while you drag it, the area is worked out again.`],
  });
const ruleArea = guide(
  ['Come fa il computer a misurare quest\'area?', 'How does the computer measure this area?'],
  light('pieces', (c) => {
    const { length } = c.data.pieces;
    if (!length) return ['Al centro non c\'è niente da calcolare: a sinistra sta metà dell\'area, perché la campana è uguale dalle due parti.', 'At the centre there is nothing to work out: half of the area is on the left, because the bell is the same on both sides.'];
    const [it, en] = SHAPES[c.params[RULE]];
    return length === 1
      ? [`Qui usa un pezzo solo, che ${it}.`, `Here it uses a single piece, which ${en}.`]
      : [`La taglia in ${c.F.int(length)} pezzi e li somma. Ogni pezzo ${it}.`, `It cuts it into ${c.F.int(length)} pieces and adds them. Each piece ${en}.`];
  }),
  across(-1, ['Trascinate la riga rossa a sinistra del centro della campana.', 'Drag the red line to the left of the centre of the bell.']),
  across(1, ['Trascinate la riga rossa a destra del centro della campana.', 'Drag the red line to the right of the centre of the bell.']),
  move(RULE, (p) => p[RULE] === 'left', ['Provate i pezzi più semplici: scegliete «Rettangoli».', 'Try the simplest pieces: choose "Rectangles".'], {
    when: (c) => c.params[RULE] !== 'left',
    after: join(howFar, ['Le cime piatte seguono male la campana.', 'Flat tops follow the bell badly.']),
  }),
  move(RULE, (p) => p[RULE] === 'gauss', ['Adesso scegliete «Gauss-Legendre»: decide lui in quali punti guardare la campana.', 'Now choose "Gauss-Legendre": it decides at which points to look at the bell.'], { after: howFar }),
  so(['La taglia in pezzi facili e li somma. Il trucco non è farne tantissimi, ma scegliere bene la loro forma e i punti in cui guardare la curva.', 'It cuts it into easy pieces and adds them. The trick is not to make a great many, but to choose well their shape and the points at which to look at the curve.']),
);

// --- le regole al crescere dei pezzi

const NUMBER_OF_PIECES = ['quanti pezzi', 'how many pieces'];
const RACE = Object.freeze({ left: 'series:0', simpson: 'series:3', gauss: 'series:4' });
const finalError = (c, i) => last(valuesOf(c, i));
const convergence = guide(
  ['Quale metodo sbaglia di meno con pochi calcoli?', 'Which method is least wrong with few calculations?'],
  look(join(['Cinque modi di tagliare la stessa area, con sempre più pezzi. Più una linea è bassa, meno sbaglia.', 'Five ways to cut the same area, with more and more pieces. The lower a line, the smaller the error.'], gridOf), { x: NUMBER_OF_PIECES, y: HOW_WRONG }),
  light(RACE.left, (c) => [`I rettangoli: con il doppio dei pezzi sbagliano la metà. Sembra bene, ma con ${c.F.int(last(c.data.x))} pezzi hanno appena ${c.F.int(digitsOf(finalError(c, 0)))} cifre giuste.`, `The rectangles: with twice the pieces they are half as wrong. It sounds good, but with ${c.F.int(last(c.data.x))} pieces they have just ${c.F.int(digitsOf(finalError(c, 0)))} right digits.`]),
  sketch(RACE.simpson, ['Questo è Simpson, quello con le cime curve. Continuatela voi: quanto scende?', 'This is Simpson, the one with curved tops. Go on with it yourself: how far down does it go?'], {
    given: 0.25,
    after: ['Con il doppio dei pezzi sbaglia 16 volte di meno. Poi si ferma: il computer tiene circa 16 cifre, e sono finite.', 'With twice the pieces it is 16 times less wrong. Then it stops: the computer keeps about 16 digits, and they are used up.'],
  }),
  light(RACE.gauss, (c) => {
    const i = c.data.x.indexOf(8);
    return [`Gauss sceglie da solo i punti in cui guardare la curva: con ${c.F.int(c.data.x[i])} ha già ${c.F.int(digitsOf(valuesOf(c, 4)[i]))} cifre giuste.`, `Gauss chooses by itself the points at which to look at the curve: with ${c.F.int(c.data.x[i])} it already has ${c.F.int(digitsOf(valuesOf(c, 4)[i]))} right digits.`];
  }),
  so(['Gauss, di gran lunga. Scegliere bene dove guardare la curva conta più che guardarla in tantissimi punti.', 'Gauss, by far. Choosing well where to look at the curve counts more than looking at it in a great many points.']),
);

// --- le serie

const TERMS = ['quanti numeri si sommano', 'how many numbers are added'];
const SERIES_Z = 'series-z';
const HARD_Z = 8;
/** Where the error of the series with changing signs is largest: the place and how much. */
const worstTerm = (c) => valuesOf(c, 0).reduce((best, v, i, list) => (Number.isFinite(v) && v > list[best] ? i : best), 0);
const digitsLeft = (c, i) => digitsOf(finalError(c, i));
const seriesErrors = guide(
  ['Sommare più numeri fa sempre bene?', 'Does adding more numbers always help?'],
  look(join(['L\'area si può scrivere come una somma che non finisce mai: ci si ferma a un certo punto, e si guarda di quanto si sbaglia.', 'The area can be written as a sum that never ends: one stops at some point, and looks at how far off it is.'], gridOf), { x: TERMS, y: HOW_WRONG }),
  light('series:0', (c) => {
    const i = worstTerm(c);
    const worst = valuesOf(c, 0)[i];
    const [it, en] = large(c.F, worst);
    const peak = worst > 1.2
      ? [`Con z = ${c.F.plain(c.data.z)} all'inizio va sempre peggio: dopo ${c.F.int(c.data.x[i])} numeri sbaglia di ${it}, e il valore giusto è meno di 1.`, `With z = ${c.F.plain(c.data.z)} it gets worse and worse at first: after ${c.F.int(c.data.x[i])} numbers it is off by ${en}, and the right value is less than 1.`]
      : ['Qui va bene: lo sbaglio scende subito.', 'Here it works: the error goes down at once.'];
    return join(['In questa somma un numero si aggiunge e il successivo si toglie.', 'In this sum one number is added and the next is taken away.'], peak)(c);
  }),
  light('series:2', (c) => [`In quest'altra si aggiunge e basta, senza mai togliere: alla fine ha ${c.F.int(digitsLeft(c, 2))} cifre giuste. Di più, il computer non ne tiene.`, `In this other one numbers are only added, never taken away: in the end it has ${c.F.int(digitsLeft(c, 2))} right digits. The computer keeps no more than that.`]),
  move(SERIES_Z, (p) => p[SERIES_Z] === HARD_Z, (c) => [`Scegliete z = ${c.F.int(HARD_Z)}, un valore molto lontano dal centro della campana.`, `Choose z = ${c.F.int(HARD_Z)}, a value very far from the centre of the bell.`], {
    when: (c) => c.params[SERIES_Z] !== HARD_Z,
    after: (c) => {
      const [it, en] = large(c.F, valuesOf(c, 0)[worstTerm(c)]);
      const [first, second] = [0, 2].map((i) => c.F.int(digitsLeft(c, i)));
      return [`La prima somma passa per ${it} prima di tornare vicino a 1: alla fine le restano ${first} cifre giuste, all'altra ${second}.`, `The first sum goes through ${en} before coming back near 1: in the end it has ${first} right digits left, the other one ${second}.`];
    },
  }),
  move(SERIES_Z, (p) => p[SERIES_Z] === 1, (c) => [`Scegliete z = ${c.F.int(1)}, un valore vicino al centro della campana.`, `Choose z = ${c.F.int(1)}, a value near the centre of the bell.`], {
    when: (c) => c.params[SERIES_Z] === HARD_Z,
    after: ['Qui i numeri da sommare sono piccoli, e le due somme vanno bene allo stesso modo.', 'Here the numbers to add are small, and the two sums do equally well.'],
  }),
  so(['Non se in mezzo si tolgono numeri enormi. Il computer tiene circa 16 cifre: quando due giganti si cancellano, quelle che restano sono quasi tutte sbagliate.', 'Not if huge numbers are taken away along the way. The computer keeps about 16 digits: when two giants cancel out, the ones that remain are almost all wrong.']),
);

// --- le formule brevi dei manuali

/** One in how many, from a share. */
const oneIn = (F, share) => F.num(Number((1 / share).toPrecision(2)));
const promise = (c) => valuesOf(c, 2)[0];
/** The places where one of the two formulas is furthest from the truth, the worst first. */
function worstPlaces(c) {
  const all = [0, 1].flatMap((i) => c.data.x.map((x, k) => ({ x, y: valuesOf(c, i)[k] })));
  const worst = Math.max(...all.map((p) => Math.abs(p.y)));
  return all.filter((p) => Math.abs(p.y) >= 0.98 * worst).sort((p, q) => Math.abs(q.y) - Math.abs(p.y));
}
const RARE = 1e9;
const TOO_COARSE = (c) => {
  const times = c.F.num(Number((promise(c) * RARE).toPrecision(1)));
  return [`Lo sbaglio può essere circa ${times} volte più grande del numero cercato: sarebbe come pesare una lettera su una bilancia per camion.`, `The error can be about ${times} times larger than the number sought: it would be like weighing a letter on a scale for lorries.`];
};
const shortcuts = guide(
  ['Una formula corta può bastare?', 'Can a short formula be enough?'],
  look(['Due formule brevi prese da un manuale, al posto del conto lungo. Sopra lo zero danno un po\' troppo, sotto un po\' troppo poco.', 'Two short formulas from a handbook, in place of the long calculation. Above zero they give a little too much, below a little too little.'], { x: ['il valore z', 'the value z'], y: HOW_WRONG }),
  light(['series:2', 'series:3'], (c) => [`Le righe tratteggiate sono la promessa del manuale: mai più di 1 parte su ${oneIn(c.F, promise(c))}.`, `The dashed lines are the promise of the handbook: never more than 1 part in ${oneIn(c.F, promise(c))}.`]),
  find(worstPlaces, {
    quiet: true,
    text: ['Dove una delle due arriva più vicina a una riga tratteggiata? Passateci sopra, o toccatela.', 'Where does one of them come closest to a dashed line? Move over it, or tap it.'],
    after: (c) => [`Qui sbaglia di 1 parte su ${oneIn(c.F, Math.abs(c.found.y))}. La promessa è mantenuta, ma per poco.`, `Here it is off by 1 part in ${oneIn(c.F, Math.abs(c.found.y))}. The promise is kept, but only just.`],
  }),
  pick(
    ['Andrebbero bene anche per un evento che capita 1 volta su un miliardo?', 'Would they also do for something that happens 1 time in a billion?'],
    [
      [['Sì, sbagliano pochissimo', 'Yes, they are hardly wrong at all'], false, TOO_COARSE],
      [['No, non si vedrebbe nemmeno', 'No, it would not even show'], true, TOO_COARSE],
    ],
  ),
  so((c) => [`Quasi sempre sì: ${c.F.int(digitsOf(promise(c)))} cifre giuste bastano per quasi tutto. Non per gli eventi rarissimi, quelli che contano per un allarme: lì lo sbaglio può superare la risposta.`, `Almost always yes: ${c.F.int(digitsOf(promise(c)))} right digits are enough for almost everything. Not for the rarest events, the ones that matter for an alarm: there the error can exceed the answer.`]),
);

// --- tutti i metodi insieme

const METHOD = Object.freeze(Object.fromEntries(hw.CDF_METHODS.map((key, i) => [key, i])));
const partOfMethod = (key) => `series:${METHOD[key]}`;
const worstOf = (c, key) => Math.max(...valuesOf(c, METHOD[key]));
/** The places where a method is at its worst, or nearly. */
const worstOfMethod = (key) => (c) => {
  const worst = worstOf(c, key);
  return c.data.x.map((x, i) => ({ x, y: valuesOf(c, METHOD[key])[i] })).filter((p) => p.y >= 0.5 * worst).sort((p, q) => q.y - p.y);
};
const methods = guide(
  ['Di quale metodo ci si può fidare sempre?', 'Which method can always be trusted?'],
  look(join(['Otto modi di calcolare la stessa area, e di quanto sbaglia ognuno per ogni valore. In basso, i più precisi.', 'Eight ways to work out the same area, and how wrong each one is for every value. At the bottom, the most precise.'], gridOf), { x: ['il valore z', 'the value z'], y: HOW_WRONG }),
  light(partOfMethod('trapezoid'), (c) => [`Il più semplice, quello dei trapezi: nel punto peggiore ha ${c.F.int(digitsOf(worstOf(c, 'trapezoid')))} cifre giuste. Per tante cose bastano.`, `The simplest one, the trapezoids: at its worst it has ${c.F.int(digitsOf(worstOf(c, 'trapezoid')))} right digits. For many things they are enough.`]),
  find(worstOfMethod('alternating'), {
    part: partOfMethod('alternating'),
    light: partOfMethod('alternating'),
    quiet: true,
    text: ['Questa è la serie che aggiunge e toglie. Dove sbaglia di più? Passateci sopra, o toccatela.', 'This is the series that adds and takes away. Where is it most wrong? Move over it, or tap it.'],
    after: (c) => [`Ai lati, lontano dal centro: lì le restano ${c.F.int(digitsOf(worstOf(c, 'alternating')))} cifre giuste, mentre in mezzo le ha quasi tutte.`, `At the sides, far from the centre: there it has ${c.F.int(digitsOf(worstOf(c, 'alternating')))} right digits left, while in the middle it has almost all of them.`],
  }),
  light(partOfMethod('ours'), (c) => [`Quello della pagina ne unisce due: al centro una somma senza sottrazioni, ai lati una frazione ripetuta tante volte. Ha ${c.F.int(digitsOf(worstOf(c, 'ours')))} cifre giuste ovunque.`, `The one of this page joins two: in the middle a sum with no subtractions, at the sides a fraction repeated many times. It has ${c.F.int(digitsOf(worstOf(c, 'ours')))} right digits everywhere.`]),
  so(['Di nessuno a occhi chiusi: ognuno va bene in una zona, e bisogna provarlo contro valori sicuri. I programmi veri ne usano più d\'uno, e scelgono in base al valore.', 'None of them blindly: each does well in one area, and has to be tested against values known for sure. Real programs use more than one, and choose by the value.']),
);

// --- Newton: il quantile trovato all'indietro

const ATTEMPTS = ['i tentativi', 'the attempts'];
/** The first attempt that is off by less than one part in a thousand: from there the error collapses. How far off it is, and the next one. */
const CLOSE = 1e-3;
const leap = (c) => {
  const i = firstWhere(c, 0, (v) => v / c.data.goal < CLOSE);
  return { k: c.data.x[i], now: valuesOf(c, 0)[i] / c.data.goal, next: valuesOf(c, 0)[i + 1] / c.data.goal };
};
const THE_LEAP = (c) => {
  const { now, next } = leap(c);
  const [there, times] = [partOf(c.F, next), large(c.F, now / next)];
  return [`Sbaglia di ${there[0]}: ${times[0]} volte di meno.`, `It is off by ${there[1]}: ${times[1]} times less.`];
};
const newton = guide(
  ['Quanti tentativi servono per trovare il numero giusto?', 'How many attempts does it take to find the right number?'],
  look((c) => join([`Si cerca la soglia che lascia sotto ${c.F.plain(100 * view.NEWTON_P)} casi su 100. Si fa un tentativo, si guarda di quanto si è sbagliato e si corregge.`, `The goal is the threshold with ${c.F.plain(100 * view.NEWTON_P)} cases out of 100 below it. One makes an attempt, looks at how wrong it is and corrects it.`], gridOf)(c), { x: ATTEMPTS, y: HOW_WRONG }),
  sketch('series:0', ['Continuatela voi: come va avanti, tentativo dopo tentativo?', 'Go on with it yourself: how does it go on, attempt after attempt?'], {
    given: 0.3,
    after: ['Prima scende piano, poi precipita.', 'It goes down slowly at first, then it plunges.'],
  }),
  pick(
    (c) => {
      const [it, en] = partOf(c.F, leap(c).now);
      return [`Al tentativo ${c.F.int(leap(c).k)} sbaglia di ${it}. E al prossimo?`, `At attempt ${c.F.int(leap(c).k)} it is off by ${en}. And at the next?`];
    },
    [
      [['Circa la metà', 'About half as much'], false, THE_LEAP],
      [['10 volte di meno', '10 times less'], false, THE_LEAP],
      [['Migliaia di volte di meno', 'Thousands of times less'], true, THE_LEAP],
    ],
  ),
  so((c) => [`Pochissimi: dopo ${c.F.int(c.data.x[firstWhere(c, 0, (v) => v < 1e-15)])} le cifre giuste sono tutte quelle del computer. Il metodo di Newton guarda quanto è ripida la curva per decidere di quanto correggere.`, `Very few: after ${c.F.int(c.data.x[firstWhere(c, 0, (v) => v < 1e-15)])} the right digits are all those of the computer. Newton's method looks at how steep the curve is to decide how much to correct.`]),
);

// --- le code e la soglia d'allarme

/** The first threshold where taking away from 1 gets more than half of the answer wrong. */
const lostAt = (c) => firstWhere(c, 0, (v) => v > 0.5);
const tails = guide(
  ['Una formula giusta può dare numeri sbagliati?', 'Can a right formula give wrong numbers?'],
  look(join(['Quanto è raro un valore lontanissimo dal centro della campana? Si calcola in due modi: ecco di quanto sbaglia ognuno.', 'How rare is a value very far from the centre of the bell? It is worked out in two ways: here is how wrong each one is.'], gridOf), { x: ['quanto è lontano', 'how far it is'], y: HOW_WRONG }),
  light('series:0', ['Il primo modo calcola tutti gli altri casi e li toglie da 1. Più il valore è raro, più sbaglia.', 'The first way works out all the other cases and takes them away from 1. The rarer the value, the more it is wrong.']),
  find((c) => ({ x: c.data.x[lostAt(c)], y: valuesOf(c, 0)[lostAt(c)] }), {
    part: 'series:0',
    light: 'series:0',
    quiet: true,
    text: ['Da dove in poi sbaglia di più della metà della risposta? Passateci sopra, o toccatelo.', 'From where on is it wrong by more than half of the answer? Move over it, or tap it.'],
    after: (c) => [`Da ${c.F.int(c.data.x[lostAt(c)])} in poi il numero cercato è così piccolo che, accanto a 1, il computer non lo vede quasi più.`, `From ${c.F.int(c.data.x[lostAt(c)])} on, the number sought is so small that, next to 1, the computer can hardly see it.`],
  }),
  light('series:1', (c) => [`Il secondo modo calcola subito la parte piccola, senza togliere niente: ha almeno ${c.F.int(digitsOf(Math.max(...valuesOf(c, 1))))} cifre giuste dappertutto.`, `The second way works out the small part directly, without taking anything away: it has at least ${c.F.int(digitsOf(Math.max(...valuesOf(c, 1))))} right digits everywhere.`]),
  so(['Sì. Il computer tiene circa 16 cifre: togliendo da 1 un numero quasi uguale a 1 spariscono proprio quelle che servivano. Sulla carta le due formule sono uguali, nel computer no.', 'Yes. The computer keeps about 16 digits: taking a number almost equal to 1 away from 1 wipes out just the ones that were needed. On paper the two formulas are equal, in the computer they are not.']),
);

const RATE = 'alarm-rate';
const ACCEPTED = Object.freeze({
  tenDay: ['10 falsi allarmi al giorno', '10 false alarms a day'],
  day: ['1 falso allarme al giorno', '1 false alarm a day'],
  week: ['1 falso allarme a settimana', '1 false alarm a week'],
  month: ['1 falso allarme al mese', '1 false alarm a month'],
});
const alarm = guide(
  ['Quando deve scattare un allarme?', 'When should an alarm go off?'],
  look((c) => join([`Ogni evento riceve un punteggio di stranezza, e al giorno ne passano ${c.F.int(c.data.events)}. La linea dice quanto spesso un evento normale supera ogni punteggio, per caso.`, `Every event gets a score of strangeness, and ${c.F.int(c.data.events)} go by every day. The line says how often a normal event exceeds each score, by chance.`], gridOf)(c), { x: ['il punteggio', 'the score'], y: HOW_OFTEN, light: 'series:0' }),
  light('series:2', (c) => [`La linea orizzontale è quanto si è disposti a sopportare: ${ACCEPTED[c.params[RATE]][0]}.`, `The horizontal line is how much one is willing to put up with: ${ACCEPTED[c.params[RATE]][1]}.`]),
  find((c) => ({ x: c.data.threshold, y: c.data.series[2].values[0] }), {
    light: ['series:0', 'series:2'],
    quiet: true,
    text: ['Dove le due linee si incrociano c\'è la soglia: passateci sopra, o toccatela.', 'Where the two lines cross, there is the threshold: move over it, or tap it.'],
    after: (c) => [`L'allarme scatta sopra ${c.F.num(c.data.threshold, 1)}. Con una soglia più bassa i falsi allarmi sarebbero di più.`, `The alarm goes off above ${c.F.num(c.data.threshold, 1)}. With a lower threshold there would be more false alarms.`],
  }),
  light('series:1', (c) => [`Ma se i valori estremi capitano più spesso di quanto dica la campana, come succede spesso nei dati veri, la stessa soglia dà ${c.F.num(Number(c.data.heavyPerDay.toPrecision(2)))} falsi allarmi al giorno.`, `But if extreme values come up more often than the bell says, as often happens with real data, the same threshold gives ${c.F.num(Number(c.data.heavyPerDay.toPrecision(2)))} false alarms a day.`]),
  move(RATE, (p) => p[RATE] === 'month', ['Siate più severi: trascinate la linea orizzontale in basso, fino a 1 falso allarme al mese.', 'Be stricter: drag the horizontal line down, to 1 false alarm a month.'], {
    when: (c) => c.params[RATE] !== 'month',
    handle: 'rate',
    after: (c) => [`La soglia sale solo a ${c.F.num(c.data.threshold, 1)}. Se però la campana non va bene per quei dati, i falsi allarmi restano ${c.F.num(Number(c.data.heavyPerDay.toPrecision(2)))} al giorno.`, `The threshold only rises to ${c.F.num(c.data.threshold, 1)}. But if the bell does not suit those data, there are still ${c.F.num(Number(c.data.heavyPerDay.toPrecision(2)))} false alarms a day.`],
  }),
  so(['Dove un evento normale non arriva quasi mai. Prima però bisogna sapere come sono fatti i dati: se i valori estremi non sono rari, la soglia della campana non protegge.', 'Where a normal event hardly ever gets. But first one must know what the data are like: if extreme values are not rare, the threshold of the bell does not protect.']),
);

// --- il modello contro i dati

const IN_A_ROW = (c) => [`${c.F.int(c.data.count)} numeri a caso, in fila dal più piccolo al più grande. La linea dice quanti ne sono già passati quando si arriva a ogni valore.`, `${c.F.int(c.data.count)} random numbers, lined up from the smallest to the largest. The line says how many have already gone by when each value is reached.`];
const ROW = { x: ['i valori', 'the values'], y: ['quanti sono già passati', 'how many have gone by'] };
const PREDICTED = ['La linea tratteggiata è quella che la campana prevede, calcolata con il metodo della pagina.', 'The dashed line is the one the bell predicts, worked out with the method of this page.'];
const farthest = (c) => c.data.test.D;
const AT_MOST = (c) => [`Nel punto peggiore la differenza è di ${c.F.hundred(farthest(c))} su 100.`, `At the worst point the difference is ${c.F.hundred(farthest(c))} out of 100.`];
/** How far apart the two lines are, to guess by eye. */
const byEye = pick(
  ['Quanto sono lontane le due linee, al massimo?', 'How far apart are the two lines, at most?'],
  [
    [['Meno di 2 su 100', 'Less than 2 out of 100'], (c) => farthest(c) < 0.02, AT_MOST],
    [['Fra 2 e 20 su 100', 'Between 2 and 20 out of 100'], (c) => farthest(c) >= 0.02 && farthest(c) < 0.2, AT_MOST],
    [['Più di 20 su 100', 'More than 20 out of 100'], (c) => farthest(c) >= 0.2, AT_MOST],
  ],
);
/** Whether the test that the section makes sees a difference that chance alone would seldom make. */
const refused = (c) => c.data.test.pValue < hw.SIGNIFICANCE;
const byLuck = (c) => [`Chi segue davvero la campana si allontana così tanto, o di più, ${c.F.often(c.data.test.pValue)}.`, `Numbers that really follow the bell stray this far, or further, ${c.F.often(c.data.test.pValue)}.`];
const normalData = guide(
  ['I numeri a caso del computer seguono la campana?', 'Do the computer\'s random numbers follow the bell?'],
  look(IN_A_ROW, ROW),
  light('series:1', PREDICTED),
  byEye,
  so((c) => join(refused(c) ? ['Di solito sì, ma non questa volta: può capitare.', 'Usually yes, but not this time: it can happen.'] : ['Sì: questa differenza la fa anche il caso da solo.', 'Yes: chance alone makes this difference, too.'], byLuck)(c)),
);

const EXTREME = hw.ALARM_K;
const moreOften = () => hw.heavySf(EXTREME) / hw.tailDirect(EXTREME);
const AT_THE_SIDES = (c) => [`I valori oltre ${c.F.int(EXTREME)} capitano ${c.F.fold(moreOften())} volte più del previsto, e sono proprio quelli che fanno scattare un allarme.`, `Values beyond ${c.F.int(EXTREME)} come up ${c.F.fold(moreOften())} times more often than predicted, and they are the very ones that set off an alarm.`];
/** Where the two lines are furthest apart, on either side of the centre. */
function gapsOf(c) {
  const off = valuesOf(c, 0).map((v, i) => Math.abs(v - valuesOf(c, 1)[i]));
  const worst = Math.max(...off);
  return c.data.x.map((x, i) => ({ x, y: valuesOf(c, 0)[i], off: off[i] })).filter((p) => p.off >= 0.9 * worst).sort((p, q) => q.off - p.off);
}
const heavyData = guide(
  ['E se i valori estremi capitano più spesso?', 'And if extreme values come up more often?'],
  look(join(IN_A_ROW, ['Questi non seguono la campana.', 'These do not follow the bell.']), ROW),
  light('series:1', PREDICTED),
  find(gapsOf, {
    quiet: true,
    text: ['Dove sono più lontane le due linee? Passateci sopra, o toccatele.', 'Where are the two lines furthest apart? Move over them, or tap them.'],
    after: (c) => [`Qui differiscono di ${c.F.hundred(c.found.off)} su 100.`, `Here they differ by ${c.F.hundred(c.found.off)} out of 100.`],
  }),
  pick(
    ['Dove questa differenza fa più danni?', 'Where does this difference do most harm?'],
    [
      [['In mezzo, dove ci sono più dati', 'In the middle, where most data are'], false, AT_THE_SIDES],
      [['Ai lati, nei valori estremi', 'At the sides, in the extreme values'], true, AT_THE_SIDES],
    ],
  ),
  so((c) => join(['La campana non va più bene: un allarme regolato su di lei scatterebbe di continuo.', 'The bell no longer fits: an alarm set with it would go off all the time.'], refused(c) ? ['Un test sui dati se ne accorge.', 'A test on the data can tell.'] : ['E con così pochi dati un test può non accorgersene.', 'And with so few data a test may not notice.'])(c)),
);

/** The guides by the name of their chart, 'section/figure'. */
export const GUIDES = Object.freeze({
  'riemann/strips': strips,
  'lebesgue/layers': layers,
  'lebesgue/measures': measures,
  'lebesgue/rearranged': rearranged,
  'trySlices/strips': slices,
  'trySlices/layers': cake,
  'compare/errors': compare,
  'efficiency/cost': cost,
  'pathological/threads': threads,
  'traffic/day': day,
  'traffic/duration': duration,
  'montecarlo/hist': darts,
  'tryMc/path': path,
  'area/bell': bell,
  'tryArea/area': ruleArea,
  'convergence/errors': convergence,
  'series/errors': seriesErrors,
  'approximations/errors': shortcuts,
  'methods/errors': methods,
  'quantiles/newton': newton,
  'tails/errors': tails,
  'tryAlarm/tails': alarm,
  'data/normal': normalData,
  'data/heavy': heavyData,
});
