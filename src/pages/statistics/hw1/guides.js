// src/pages/statistics/hw1/guides.js
// Le guide dei grafici dell'Homework #1 - Exercise 1, per chi non conosce la
// statistica ne' le curve ellittiche: sotto ogni grafico la domanda a cui
// risponde, e in pochi passi la risposta, con parole di tutti i giorni e
// qualcosa da fare con le proprie mani. Le parole con cui si scrivono sono in
// chartkit/kitSteps.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma. Le analisi della
// sezione 3 sono due, sulla curva della consegna (task) e su quelle piu'
// grandi (ext), con gli stessi grafici e quindi le stesse guide: i grafici
// cambiano con la curva e con il punto di partenza scelti, e le guide leggono
// tutto dai dati, cosi' reggono con ogni scelta, anche con un solo punto
// d'arrivo.
import * as hw from './homework1.js';
import { join } from '../chartkit/kitRecipes.js';
import { axis, find, guide, light, look, move, pick, sketch, so } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

const HOW_MANY = ['quanti punti', 'how many points'];
const HOW_OFTEN = ['quante volte', 'how many times'];
const ONES = ['quanto spesso è 1', 'how often it is 1'];
const fmt = hw.formatPoint;

/** What the landing points are: every key k leads from G to kG; with every starting point, from each of them. */
function arrivals({ data: { N, pooled }, F }) {
  if (pooled) return [`Ogni chiave k porta da un punto di partenza G a un punto della curva, kG. Qui si parte da tutti i punti della curva: ${F.int(N)} punti d'arrivo in tutto.`, `Every key k leads from a starting point G to a point of the curve, kG. Here every point of the curve is a start: ${F.int(N)} landing points in all.`];
  if (N === 1) return ['Ogni chiave k porta dal punto di partenza G a un punto della curva, kG. Qui c\'è una sola chiave, e un solo punto d\'arrivo.', 'Every key k leads from the starting point G to a point of the curve, kG. Here there is a single key, and a single landing point.'];
  return [`Ogni chiave k porta dal punto di partenza G a un punto della curva, kG: qui ${F.int(N)} punti d'arrivo, uno per ogni k.`, `Every key k leads from the starting point G to a point of the curve, kG: here ${F.int(N)} landing points, one for each k.`];
}

/** "once", "twice", "3 times", in both languages. */
const times = (n, F) => [n === 1 ? 'una volta sola' : n === 2 ? 'esattamente due volte' : `${F.int(n)} volte`, n === 1 ? 'only once' : n === 2 ? 'exactly twice' : `${F.int(n)} times`];

/** The bars of a histogram with one bar for each value that are empty: the values no point has first, then those the chosen G never reaches. */
function emptyBars({ data: { values, onCurve } }) {
  if (!onCurve) return [];
  const empty = Array.from(values, (v, index) => (v === 0 ? index : -1)).filter((index) => index >= 0);
  return [...empty.filter((i) => !onCurve[i]), ...empty.filter((i) => onCurve[i])];
}
const hasEmpty = (c) => emptyBars(c).length > 0;

/** The cells of a map that have a value, where they are in the units of its frame (rows counted from the bottom). */
const cellsOf = ({ data: { values } }) =>
  values.flatMap((row, r) => Array.from(row, (v, col) => ({ v, x: col + 0.5, y: values.length - r - 0.5 }))).filter((cell) => cell.v !== null && Number.isFinite(cell.v));
/** The value of the cell of a map at a place of its frame. */
const cellAt = ({ data: { values } }, { x, y }) => values[values.length - 1 - Math.floor(y)][Math.floor(x)];
/** The most coloured cells of a map, the strongest first: a colour stops getting deeper at the end of its scale. */
function mostColoured(c) {
  const cells = cellsOf(c);
  const deep = (v) => Math.min(Math.abs(v), c.data.range);
  const top = Math.max(0, ...cells.map((cell) => deep(cell.v)));
  if (!(top > 0)) return [];
  return cells.filter((cell) => deep(cell.v) >= 0.9 * top).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).map(({ x, y }) => ({ x, y }));
}

/** How often chance alone makes at least one of `among` values this far from usual, `z` being how far one is. */
const oneOf = (z, among) => 1 - (1 - hw.twoSidedNormalTail(Math.abs(z))) ** among;

// ---------------------------------------------------------------------------
// a) Dove cadono x e y
// ---------------------------------------------------------------------------

const NO_LUCK = ['Qui niente è tirato a sorte: ogni k è usato una volta sola, e rifacendo i conti il grafico sarebbe identico. Le colonne vuote sono x che questi punti non hanno.', 'Nothing here is drawn by lot: every k is used once, and doing the sums again would give the very same chart. The empty columns are x that these points do not have.'];
const SPREAD = ({ data: { p, possible, values }, F }) => [`Ogni colonna mette insieme circa ${F.int(p / values.length)} valori uno accanto all'altro, e di ognuno circa ${F.hundred(possible / p)} su 100 sono possibili. I buchi ci sono, ma si vedono solo valore per valore, più sotto.`, `Each column gathers about ${F.int(p / values.length)} values side by side, and in each about ${F.hundred(possible / p)} out of 100 are possible. The gaps are there, but they show only value by value, further down.`];
const whereX = guide(
  ['Il punto d\'arrivo può cadere ovunque?', 'Can the landing point land anywhere?'],
  sketch('bars', join(arrivals, ['Disegnate quanti hanno la x in ogni colonna.', 'Draw how many have their x in each column.']), {
    hide: ['expected'],
    marks: [axis('x', ['la x del punto d\'arrivo', 'the x of the landing point']), axis('y', HOW_MANY)],
  }),
  light('expected', ({ data: { p }, F }) => [`La linea tratteggiata è quello che darebbero x tirate a sorte fra 0 e ${F.int(p - 1)}: la stessa quantità in ogni colonna.`, `The dashed line is what x drawn by lot between 0 and ${F.int(p - 1)} would give: the same amount in every column.`]),
  find((c) => emptyBars(c).map((index) => ({ index })), {
    when: hasEmpty,
    quiet: true,
    text: ['Trovate una colonna vuota: passateci sopra, o toccatela.', 'Find an empty column: move over it, or tap it.'],
    after: ({ data, found }) => (data.onCurve[found.index]
      ? [`Nessun punto d'arrivo ha x = ${found.index}. Sulla curva ci sono punti con questa x, ma partendo dal G scelto non ci si arriva mai.`, `No landing point has x = ${found.index}. The curve has points with this x, but starting from the chosen G one never gets there.`]
      : [`Sulla curva non c'è nessun punto con x = ${found.index}: per questo valore la formula della curva non ha soluzione.`, `The curve has no point with x = ${found.index}: for this value the formula of the curve has no solution.`]),
  }),
  find('min', {
    when: (c) => !hasEmpty(c),
    quiet: true,
    text: ['Trovate la colonna più bassa: passateci sopra, o toccatela.', 'Find the lowest column: move over it, or tap it.'],
    after: (c) => {
      const { values, expected, uniform } = c.data;
      const [n, e] = [values[c.found.index], c.F.about(expected[c.found.index])];
      const here = [`Ha ${n === 1 ? '1 punto' : `${c.F.int(n)} punti`}, la linea circa ${e}.`, `It has ${n === 1 ? '1 point' : `${c.F.int(n)} points`}, the line about ${e}.`];
      const chance = uniform === null ? null : [`Il caso, da solo, fa differenze almeno così grandi ${c.F.often(uniform)}.`, `Chance alone makes differences at least this large ${c.F.often(uniform)}.`];
      return join(here, chance)(c);
    },
  }),
  pick(['Perché ci sono colonne vuote?', 'Why are there empty columns?'], [
    [['Sfortuna: rifacendo i conti si riempirebbero', 'Bad luck: doing the sums again would fill them'], false, NO_LUCK],
    [['Lì non arriva nessun punto, e mai ci arriverà', 'No point lands there, and none ever will'], true, NO_LUCK],
    [['Un errore nei conti', 'A mistake in the sums'], false, NO_LUCK],
  ], { when: hasEmpty }),
  pick(({ data: { p, possible }, F }) => [`Solo ${F.int(possible)} valori su ${F.int(p)} sono la x di un punto della curva. Perché allora nessuna colonna è vuota?`, `Only ${F.int(possible)} values out of ${F.int(p)} are the x of a point of the curve. Why then is no column empty?`], [
    [['Ogni colonna raccoglie tanti valori vicini', 'Each column gathers many neighbouring values'], true, SPREAD],
    [['Qui tutti i valori sono possibili', 'Here every value is possible'], false, SPREAD],
    [['Il caso ha riempito i buchi', 'Chance filled the gaps'], false, SPREAD],
  ], { when: (c) => !hasEmpty(c) }),
  so(({ data: { p, seen }, F }) => [`No: dei ${F.int(p)} valori da 0 a ${F.int(p - 1)}, come x ${seen === 1 ? 'ne esce solo 1' : `ne escono solo ${F.int(seen)}`}. Gli altri mancano per una regola, non per caso: rifacendo i conti il grafico sarebbe identico.`, `No: of the ${F.int(p)} values from 0 to ${F.int(p - 1)}, only ${F.int(seen)} ${seen === 1 ? 'comes' : 'come'} up as x. The others are missing because of a rule, not by chance: doing the sums again would give the very same chart.`], { when: hasEmpty }),
  so(({ data: { p, possible }, F }) => [`A grandi gruppi sì: ogni colonna ne ha più o meno lo stesso numero. Valore per valore no: solo ${F.int(possible)} x su ${F.int(p)} sono possibili, ma sparse dappertutto.`, `In large groups, yes: every column has about the same number. Value by value, no: only ${F.int(possible)} x out of ${F.int(p)} are possible, but spread everywhere.`], { when: (c) => !hasEmpty(c) }),
);

const HEIGHTS = ({ data: { p, possible }, F }) => (p % 3 === 2
  ? [`Con p = ${p} ogni altezza ha esattamente un punto: per ogni y c'è una sola x che rispetta la formula.`, `With p = ${p} every height has exactly one point: for each y there is a single x that satisfies the formula.`]
  : [`Con p = ${p} ogni altezza possibile ha tre punti, con tre x diverse: per questo sono solo ${F.int(possible)} su ${F.int(p)}.`, `With p = ${p} every possible height has three points, with three different x: that is why there are only ${F.int(possible)} out of ${F.int(p)}.`]);
const whereY = guide(
  ['E l\'altezza del punto, che valori prende?', 'And the height of the point, what values does it take?'],
  pick(({ data: { p }, F }) => [`Ogni punto della curva ha una x e un'altezza y, numeri da 0 a ${F.int(p - 1)}. Quante altezze hanno almeno un punto della curva?`, `Every point of the curve has an x and a height y, numbers from 0 to ${F.int(p - 1)}. How many heights have at least one point of the curve?`], [
    [['Tutte', 'All of them'], ({ data }) => data.p % 3 === 2, HEIGHTS],
    [['Circa la metà', 'About half'], false, HEIGHTS],
    [['Circa una su tre', 'About one in three'], ({ data }) => data.p % 3 === 1, HEIGHTS],
  ], { hide: ['bars', 'expected'], marks: [axis('x', ['l\'altezza y del punto', 'the height y of the point']), axis('y', HOW_MANY)] }),
  look(join(arrivals, ({ data: { p, values } }) => (values.length === p
    ? ['Ogni colonna conta quanti hanno proprio quell\'altezza.', 'Each column counts how many have exactly that height.']
    : ['Ogni colonna conta quanti hanno l\'altezza in quel tratto.', 'Each column counts how many have their height in that stretch.'])), { x: ['l\'altezza y del punto', 'the height y of the point'], y: HOW_MANY }),
  light('expected', ['La linea tratteggiata è quello che darebbero altezze tirate a sorte: la stessa quantità in ogni colonna.', 'The dashed line is what heights drawn by lot would give: the same amount in every column.']),
  so(({ data: { p, seen }, F }) => [`Tutte: con p = ${p} ogni altezza ha il suo punto. ${seen === p ? 'Qui escono proprio tutte.' : `Dal G scelto ${seen === 1 ? 'se ne raggiunge 1' : `se ne raggiungono ${F.int(seen)}`}.`}`, `All of them: with p = ${p} every height has its point. ${seen === p ? 'Here every one of them comes up.' : `From the chosen G, ${F.int(seen)} ${seen === 1 ? 'is' : 'are'} reached.`}`], { when: ({ data }) => data.p % 3 === 2 }),
  so(({ data: { p, possible, seen, values }, F }) => (values.length === p
    ? [`Circa una su tre, ${F.int(possible)} su ${F.int(p)}, perché a ogni altezza possibile ci sono tre punti. Valore per valore, qui le colonne vuote sono ${F.int(p - seen)} su ${F.int(p)}.`, `About one in three, ${F.int(possible)} out of ${F.int(p)}, because every possible height has three points. Value by value, here ${F.int(p - seen)} columns out of ${F.int(p)} are empty.`]
    : [`Circa una su tre, ${F.int(possible)} su ${F.int(p)}, ma sparse su tutto l'intervallo: a grandi gruppi le colonne sono quasi pari, e i buchi si vedono solo valore per valore.`, `About one in three, ${F.int(possible)} out of ${F.int(p)}, but spread over the whole range: in large groups the columns are nearly even, and the gaps show only value by value.`]), { when: ({ data }) => data.p % 3 === 1 }),
);

// ---------------------------------------------------------------------------
// b) Quante volte esce ogni valore
// ---------------------------------------------------------------------------

/** How many times the values of a coordinate come up, from `minMult` to `maxMult`; `what`: the word for a value. */
function multiplicity({ data: { pooled, minMult, maxMult }, F }, [what, whatEn], mirror) {
  if (pooled) {
    const [it, en] = minMult === maxMult ? [`esattamente ${F.int(maxMult)} volte`, `exactly ${F.int(maxMult)} times`] : [`da ${F.int(minMult)} a ${F.int(maxMult)} volte`, `from ${F.int(minMult)} to ${F.int(maxMult)} times`];
    return [`Mettendo insieme tutti i punti di partenza, ogni ${what} che esce torna ${it}: un punto si conta una volta per ogni punto di partenza da cui si arriva lì.`, `Putting all the starting points together, every ${whatEn} that comes up comes back ${en}: a point counts once for each starting point that leads there.`];
  }
  if (minMult === maxMult) {
    const [it, en] = times(maxMult, F);
    return [`Ogni ${what} che esce, esce ${it}${maxMult === 1 && mirror ? ': c\'è un solo punto, ad altezza 0, specchio di sé stesso' : ''}.`, `Every ${whatEn} that comes up comes up ${en}${maxMult === 1 && mirror ? ': there is a single point, at height 0, mirror of itself' : ''}.`];
  }
  return mirror
    ? [`Le x escono ${minMult} o ${maxMult} volte: a coppie, tranne quella del punto ad altezza 0, specchio di sé stesso.`, `The x come up ${minMult} or ${maxMult} times: in pairs, except that of the point at height 0, mirror of itself.`]
    : [`Le altezze escono da ${minMult} a ${maxMult} volte.`, `The heights come up from ${minMult} to ${maxMult} times.`];
}

const MIRROR = ['Sono uno lo specchio dell\'altro: stessa x, altezze y e p - y. Per questo le x escono a coppie.', 'Each is the mirror image of the other: same x, heights y and p - y. That is why the x come up in pairs.'];
const sameX = guide(
  ['Due chiavi diverse possono dare la stessa x?', 'Can two different keys give the same x?'],
  look(['Qui ogni barra è un solo valore di x: quante volte, fra i punti d\'arrivo, la x vale proprio quello.', 'Here each bar is a single value of x: how many times, among the landing points, x is exactly that.'], { x: ['il valore di x', 'the value of x'], y: HOW_OFTEN }),
  pick(['Saltando, dopo un certo numero n di passi si ricomincia da capo. Le chiavi k e n - k portano a due punti: che cosa hanno in comune?', 'Jumping, after some number n of steps it starts over. The keys k and n - k lead to two points: what do they have in common?'], [
    [['Niente', 'Nothing'], false, MIRROR],
    [['La stessa x', 'The same x'], true, MIRROR],
    [['La stessa altezza', 'The same height'], false, MIRROR],
  ]),
  find('max', {
    quiet: true,
    text: ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'],
    after: (c) => multiplicity(c, ['x', 'x'], true),
  }),
  so(['Sì, e sempre a coppie: le chiavi k e n - k danno due punti specchiati, con la stessa x. È una regola della curva, che un mescolatore perfetto non avrebbe.', 'Yes, and always in pairs: the keys k and n - k give two mirrored points, with the same x. It is a rule of the curve, which a perfect scrambler would not have.'], { when: ({ data }) => data.maxMult > 1 }),
  so(['Qui no, perché c\'è un solo punto d\'arrivo, ad altezza 0: k e n - k sono la stessa chiave. Partendo da un altro G le x escono a coppie, da due punti specchiati.', 'Not here, because there is a single landing point, at height 0: k and n - k are the same key. Starting from another G the x come up in pairs, from two mirrored points.'], { when: ({ data }) => data.maxMult === 1 }),
);

const TIMES_Y = ({ data: { p } }) => (p % 3 === 2
  ? [`Una: con p = ${p} a ogni altezza c'è un solo punto della curva.`, `One: with p = ${p} every height has a single point of the curve.`]
  : [`Tre: con p = ${p} a ogni altezza possibile ci sono tre punti, con tre x diverse, e da un solo G si passa da tutti e tre.`, `Three: with p = ${p} every possible height has three points, with three different x, and from a single G one goes through all three.`]);
const sameY = guide(
  ['Quante volte può tornare la stessa altezza?', 'How many times can the same height come back?'],
  look(['Qui ogni barra è una sola altezza y: quante volte, fra i punti d\'arrivo, l\'altezza vale proprio quello.', 'Here each bar is a single height y: how many times, among the landing points, the height is exactly that.'], { x: ['il valore di y', 'the value of y'], y: HOW_OFTEN }),
  pick(({ data: { p } }) => [`Con p = ${p}, partendo da un solo G, quante volte al massimo può uscire la stessa altezza?`, `With p = ${p}, starting from a single G, at most how many times can the same height come up?`], [
    [['1', '1'], ({ data }) => data.p % 3 === 2, TIMES_Y],
    [['2', '2'], false, TIMES_Y],
    [['3', '3'], ({ data }) => data.p % 3 === 1, TIMES_Y],
  ]),
  find('max', {
    quiet: true,
    text: ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'],
    after: (c) => multiplicity(c, ['altezza', 'height'], false),
  }),
  so(({ data: { p, maxMult } }) => [`Da un solo G ${p % 3 === 1 ? 'tre volte' : 'una volta'} al massimo; mettendo insieme tutti i punti di partenza anche ${maxMult}, perché un punto si conta una volta per ogni G da cui si arriva lì.`, `From a single G ${p % 3 === 1 ? 'three times' : 'once'} at most; putting all the starting points together even ${maxMult}, because a point counts once for each G that leads there.`], { when: ({ data }) => data.pooled }),
  so(['Tre volte: tre punti alla stessa altezza, con x diverse. Su secp256k1, la curva di Ethereum, vale la stessa regola, e serve a fare i conti più in fretta.', 'Three times: three points at the same height, with different x. On secp256k1, the curve of Ethereum, the same rule holds, and it is used to compute faster.'], { when: ({ data }) => !data.pooled && data.p % 3 === 1 }),
  so(({ data: { p } }) => [`Una volta sola: con p = ${p} ogni altezza ha il suo punto, e nessun altro.`, `Only once: with p = ${p} every height has its own point, and no other.`], { when: ({ data }) => !data.pooled && data.p % 3 === 2 }),
);

// ---------------------------------------------------------------------------
// c) Le cifre binarie di x e di y
// ---------------------------------------------------------------------------

/** The value of the highest binary digit of the numbers from 0 to p - 1, and how many of them have it. */
const highest = ({ data: { p, values } }) => {
  const top = 2 ** (values.length - 1);
  return { top, count: p - top };
};
/** "among the 8 different x that come up", in both languages. */
const among = (distinct, [what, whatEn], F) => (distinct === 1 ? [`nell'unica ${what} che esce`, `in the only ${whatEn} that comes up`] : [`fra le ${F.int(distinct)} ${what} diverse che escono`, `among the ${F.int(distinct)} different ${whatEn} that come up`]);

/** The bars furthest from their dashed line, the furthest first; a digit fixed by the symmetry does not count. */
function furthestBars({ data: { values, expected, z } }) {
  const gaps = Array.from(values, (v, i) => (z[i] === null ? 0 : Math.abs(v - expected[i])));
  const most = Math.max(0, ...gaps);
  if (!(most > 0)) return [];
  return gaps.map((gap, index) => ({ gap, index })).filter(({ gap }) => gap >= 0.8 * most).sort((a, b) => b.gap - a.gap).map(({ index }) => ({ index }));
}

const TOP = (c) => {
  const { top, count } = highest(c);
  const { p } = c.data;
  const { F } = c;
  return [`Per avere 1 lì un numero deve valere almeno ${F.int(top)}, e i numeri arrivano solo a ${F.int(p - 1)}: ${F.int(count)} su ${F.int(p)}. Per questo, a destra, la linea tratteggiata scende.`, `To have a 1 there a number must be at least ${F.int(top)}, and the numbers only go up to ${F.int(p - 1)}: ${F.int(count)} out of ${F.int(p)}. That is why, on the right, the dashed line goes down.`];
};
const digitsX = guide(
  ['Ogni cifra di x vale 1 metà delle volte?', 'Is each digit of x a 1 half of the time?'],
  look(({ data: { values, distinct }, F }) => {
    const [it, en] = among(distinct, ['x', 'x'], F);
    return [`Scritta in binario, la x di un punto è una fila di ${values.length} cifre, 0 o 1. Ogni barra dice quanto spesso una cifra è 1, ${it}.`, `Written in binary, the x of a point is a row of ${values.length} digits, 0 or 1. Each bar says how often one digit is 1, ${en}.`];
  }, { x: ['le cifre di x, dalla più piccola', 'the digits of x, from the smallest'], y: ONES }),
  pick((c) => [`Contando da 0 a ${c.F.int(c.data.p - 1)}, quanti numeri hanno 1 nella cifra che vale ${c.F.int(highest(c).top)}?`, `Counting from 0 to ${c.F.int(c.data.p - 1)}, how many numbers have a 1 in the digit worth ${c.F.int(highest(c).top)}?`], [
    [['La metà', 'Half of them'], false, TOP],
    [(c) => {
      const { top, count } = highest(c);
      const [t, n] = [c.F.int(top), c.F.int(count)];
      return count === 1 ? [`Solo il ${t}`, `Only ${t} itself`] : [`Solo quelli da ${t} in su: ${n}`, `Only those from ${t} up: ${n}`];
    }, true, TOP],
    [['Nessuno', 'None'], false, TOP],
  ]),
  find((c) => furthestBars(c), {
    when: (c) => furthestBars(c).length > 0,
    quiet: true,
    text: ['Trovate la barra più lontana dalla sua linea tratteggiata: passate sopra le barre, o toccatele.', 'Find the bar furthest from its dashed line: move over the bars, or tap them.'],
    after: (c) => {
      const { values, expected, z, distinct } = c.data;
      const i = c.found.index;
      const counted = z.filter((v) => v !== null).length;
      const chance = oneOf(z[i], counted);
      const [ones, all, usual, often] = [c.F.int(Math.round(values[i] * distinct)), c.F.int(distinct), c.F.about(expected[i] * distinct), c.F.often(chance)];
      const here = distinct === 1
        ? [`Qui la cifra vale ${ones} nell'unica x che esce, e la linea dice 1 circa ${c.F.hundred(expected[i])} volte su 100.`, `Here the digit is ${ones} in the only x that comes up, and the line says 1 about ${c.F.hundred(expected[i])} times out of 100.`]
        : [`Qui la cifra è 1 in ${ones} x su ${all}, la linea circa ${usual}.`, `Here the digit is 1 in ${ones} x out of ${all}, the line about ${usual}.`];
      const why = chance >= 0.05
        ? [`Con ${counted} cifre capita: il caso, da solo, ne porta almeno una così lontano ${often}.`, `With ${counted} digits it happens: chance alone takes at least one this far ${often}.`]
        : [`È tanto: anche con ${counted} cifre, il caso da solo ne porta una così lontano solo ${often}.`, `That is a lot: even with ${counted} digits, chance alone takes one this far only ${often}.`];
      return join(here, why)(c);
    },
  }),
  so((c) => {
    const { top, count } = highest(c);
    const { p } = c.data;
    const [t, last, share] = [c.F.int(top), c.F.int(p - 1), c.F.hundred(count / p)];
    const which = count === 1 ? [`solo per il ${t}`, `only for ${t} itself`] : [`solo per i numeri da ${t} a ${last}`, `only for the numbers from ${t} to ${last}`];
    return [`Quasi tutte sì, come monete. La più grande no: è 1 ${which[0]}, ${share} volte su 100, perché i numeri si fermano a ${last}. Non è un difetto della curva.`, `Nearly all of them, like coins. Not the biggest: it is 1 ${which[1]}, ${share} times out of 100, because the numbers stop at ${last}. It is no flaw of the curve.`];
  }),
);

const PARITY = ({ data: { p } }) => [`p = ${p} è dispari, e un dispari meno un pari dà un dispari. Così ogni altezza pari ha un gemello dispari, e viceversa.`, `p = ${p} is odd, and an odd number minus an even one is odd. So every even height has an odd twin, and the other way round.`];
const digitsY = guide(
  ['Un\'altezza pari ha sempre un gemello dispari?', 'Does an even height always have an odd twin?'],
  look(({ data: { values, distinct }, F }) => {
    const [it, en] = among(distinct, ['altezze', 'heights'], F);
    return [`Anche l'altezza y, in binario, è una fila di ${values.length} cifre. Ogni barra dice quanto spesso una cifra è 1, ${distinct === 1 ? 'nell\'unica altezza che esce' : it}.`, `The height y too, in binary, is a row of ${values.length} digits. Each bar says how often one digit is 1, ${distinct === 1 ? 'in the only height that comes up' : en}.`];
  }, { x: ['le cifre di y, dalla più piccola', 'the digits of y, from the smallest'], y: ONES }),
  pick(['Ogni punto ha un gemello specchiato, alla stessa x e all\'altezza p - y. Se y è pari, p - y è...', 'Every point has a mirrored twin, at the same x and at height p - y. If y is even, p - y is...'], [
    [['Pari', 'Even'], false, PARITY],
    [['Dispari', 'Odd'], true, PARITY],
    [['Dipende da y', 'It depends on y'], false, PARITY],
  ]),
  find('first', {
    quiet: true,
    text: ['La prima barra è la cifra che dice se l\'altezza è pari (0) o dispari (1): passateci sopra, o toccatela.', 'The first bar is the digit that says whether the height is even (0) or odd (1): move over it, or tap it.'],
    after: ({ data: { values, distinct }, F }) => {
      if (distinct === 1) return ['Qui c\'è una sola altezza, 0: è il gemello di sé stessa, e la cifra vale 0.', 'Here there is a single height, 0: it is its own twin, and the digit is 0.'];
      const ones = Math.round(values[0] * distinct);
      const [it, en] = [ones === 1 ? '1 altezza' : `${F.int(ones)} altezze`, ones === 1 ? '1 height' : `${F.int(ones)} heights`];
      const all = F.int(distinct);
      return 2 * ones === distinct
        ? [`Vale 1 per ${it} su ${all}: esattamente la metà, perché le altezze arrivano a coppie di gemelli.`, `It is 1 for ${en} out of ${all}: exactly half, because the heights come in pairs of twins.`]
        : [`Vale 1 per ${it} su ${all}: la metà, se si toglie l'altezza 0, che è il gemello di sé stessa.`, `It is 1 for ${en} out of ${all}: half, once height 0 is left out, being its own twin.`];
    },
  }),
  so(['Sì, sempre: altezza 0 a parte, le altezze arrivano a coppie, una pari e una dispari. Per questo la prima cifra fa metà e metà per una regola, non per caso.', 'Yes, always: height 0 aside, the heights come in pairs, one even and one odd. That is why the first digit is half and half because of a rule, not by chance.']),
);

// ---------------------------------------------------------------------------
// e) Il legame fra le cifre di k e quelle del punto
// ---------------------------------------------------------------------------

/** The map rejects independence because different starting points are put together. */
const mixed = ({ data: { pooled, orders, pValue } }) => pooled && orders > 1 && pValue !== null && pValue < 0.05;
const MIXED = ['Partendo da punti diversi si fanno giri di lunghezze diverse, e i k grandi ci sono solo nei giri lunghi, che passano da altri punti. Le cifre alte di k dicono da quale giro viene il punto: è un effetto del miscuglio.', 'Starting from different points one makes rounds of different lengths, and the large k exist only in the long rounds, which go through other points. The high digits of k tell which round the point comes from: it is an effect of the mixture.'];
const PAIRWISE = ['Confronta le cifre a due a due. Il punto dipende da k in tutto e per tutto, ma con un conto che mescola tutte le cifre insieme: un legame così la mappa non lo vede.', 'It compares the digits two by two. The point depends on k entirely, but through a sum that mixes all the digits together: a link like that the map does not see.'];
const digitsLink = guide(
  ['Le cifre di k si vedono nel punto d\'arrivo?', 'Do the digits of k show in the landing point?'],
  look(['Ogni riga è una cifra di k, ogni colonna una cifra del punto d\'arrivo: prima x, poi y. Rosso se vanno d\'accordo, blu se fanno il contrario, chiaro se si ignorano, grigio se una non cambia mai.', 'Each row is a digit of k, each column a digit of the landing point: x first, then y. Red if they agree, blue if they do the opposite, pale if they ignore each other, grey if one never changes.']),
  find((c) => mostColoured(c), {
    when: (c) => mostColoured(c).length > 0,
    quiet: true,
    text: ['Trovate la casella più colorata: passateci sopra, o toccatela.', 'Find the most coloured cell: move over it, or tap it.'],
    after: (c) => {
      const here = [`Qui il legame vale ${c.F.num(cellAt(c, c.found), 2)}, su una scala da -1 a 1.`, `Here the link is ${c.F.num(cellAt(c, c.found), 2)}, on a scale from -1 to 1.`];
      const { pValue } = c.data;
      const whole = pValue === null
        ? ['Con così pochi punti d\'arrivo non si può dire se è tanto o poco.', 'With so few landing points one cannot tell whether that is a lot.']
        : [`Ma conta la mappa intera: il caso, da solo, ne fa una almeno così colorata ${c.F.often(pValue)}.`, `But the whole map is what counts: chance alone makes one at least this coloured ${c.F.often(pValue)}.`];
      return join(here, whole)(c);
    },
  }),
  pick(['Il confronto con il caso dice che k e il punto sono legati. Da dove viene il legame?', 'The comparison with chance says that k and the point are linked. Where does the link come from?'], [
    [['Dal modo di saltare lungo la curva', 'From the way of jumping along the curve'], false, MIXED],
    [['Dai punti di partenza messi insieme', 'From the starting points put together'], true, MIXED],
    [['Dal caso', 'From chance'], false, MIXED],
  ], { when: mixed }),
  pick(['Questa mappa vede ogni legame fra k e il punto?', 'Does this map see every link between k and the point?'], [
    [['Sì, qualunque legame', 'Yes, any link'], false, PAIRWISE],
    [['Solo quelli fra una cifra e un\'altra', 'Only those between one digit and another'], true, PAIRWISE],
    [['Nessun legame', 'No link at all'], false, PAIRWISE],
  ], { when: (c) => !mixed(c) && cellsOf(c).length > 0 }),
  so(['Sì, ma per colpa del miscuglio: le cifre alte di k dicono da quale giro viene il punto. Partendo da un solo G, scelto nel menu, il legame non si vede più.', 'Yes, but because of the mixture: the high digits of k tell which round the point comes from. Starting from a single G, chosen in the menu, the link no longer shows.'], { when: mixed }),
  so(['No: tutte le caselle sono a zero, per costruzione. Con tutti i punti di partenza, ogni k porta su tutti i punti della curva, e non può dire niente di dove si arriva.', 'No: every cell is zero, by construction. With all the starting points, every k leads to all the points of the curve, and it cannot tell anything about where one lands.'], { when: (c) => !mixed(c) && c.data.strongest === 0 }),
  so(['Sembra di sì: la mappa è più colorata di quasi tutte quelle fatte a caso. Su un gruppo di punti così piccolo la regola dei salti si vede anche nelle cifre.', 'It seems so: the map is more coloured than nearly all those made by chance. On such a small group of points the rule of the jumps shows in the digits too.'], { when: (c) => !mixed(c) && c.data.strongest > 0 && c.data.pValue !== null && c.data.pValue < 0.05 }),
  so(['No: nessuna cifra di k si legge nel punto, e la mappa è come quelle fatte a caso. Eppure il punto dipende da k fino all\'ultima cifra: la mappa vede solo i legami semplici.', 'No: no digit of k can be read in the point, and the map is like those made by chance. Yet the point depends on k down to the last digit: the map sees only the simple links.'], { when: (c) => c.data.strongest > 0 && c.data.pValue !== null && c.data.pValue >= 0.05 }),
  so(['Non si può dire: con così pochi punti d\'arrivo la mappa non ha abbastanza da confrontare. Scegliete un punto di partenza da cui si fanno più salti.', 'One cannot tell: with so few landing points the map has too little to compare. Choose a starting point that makes more jumps.'], { when: (c) => c.data.strongest === null || (c.data.strongest > 0 && c.data.pValue === null) }),
);

// ---------------------------------------------------------------------------
// f) L'effetto valanga
// ---------------------------------------------------------------------------

const changes = guide(
  ['Di quante cifre cambia il punto, di solito?', 'By how many digits does the point usually change?'],
  sketch('bars', ({ data: { bits } }) => [`Si cambia una sola cifra di k e si confrontano i due punti d'arrivo: x e y insieme fanno ${bits} cifre. Disegnate quante coppie cambiano in 0, 1, 2... cifre.`, `One digit of k is changed and the two landing points are compared: x and y together make ${bits} digits. Draw how many pairs change in 0, 1, 2... digits.`], {
    hide: ['expected'],
    marks: [axis('x', ['quante cifre cambiano', 'how many digits change']), axis('y', ['quante coppie', 'how many pairs'])],
  }),
  look(({ data: { pairs, average }, F }) => [`${pairs === 1 ? 'La coppia provata è una' : `Le coppie provate sono ${F.int(pairs)}`}. In media cambiano ${F.hundred(average)} cifre su 100 del punto.`, `${pairs === 1 ? 'One pair was tried' : `${F.int(pairs)} pairs were tried`}. On average ${F.hundred(average)} digits out of 100 of the point change.`], { x: ['quante cifre cambiano', 'how many digits change'], y: ['quante coppie', 'how many pairs'] }),
  light('expected', ({ data: { ideal }, F }) => [`I trattini sono un mescolatore ideale: ogni cifra cambia per conto suo, in media ${F.hundred(ideal)} volte su 100.`, `The dashes are an ideal scrambler: every digit changes on its own, on average ${F.hundred(ideal)} times out of 100.`]),
  find('max', {
    quiet: true,
    text: ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'],
    after: ({ data: { values, bits }, found, F }) => {
      const [d, n] = [found.index, values[found.index]];
      return [`La cosa più comune è che ${d === 1 ? 'cambi 1 cifra' : `cambino ${d} cifre`} su ${bits}: ${n === 1 ? '1 coppia' : `${F.int(n)} coppie`}.`, `The most common thing is that ${d} ${d === 1 ? 'digit changes' : 'digits change'} out of ${bits}: ${F.int(n)} ${n === 1 ? 'pair' : 'pairs'}.`];
    },
  }),
  so(({ data: { average, ideal }, F }) => {
    const [a, i] = [F.hundred(average), F.hundred(ideal)];
    const near = Math.abs(average - ideal) < 0.03;
    const than = average < ideal ? ['meno', 'fewer'] : ['più', 'more'];
    const how = near
      ? [`Circa ${a} su 100, quasi quante un mescolatore ideale, ${i}.`, `About ${a} out of 100, nearly as many as an ideal scrambler, ${i}.`]
      : [`Circa ${a} su 100, un po' ${than[0]} di un mescolatore ideale, ${i}.`, `About ${a} out of 100, a few ${than[1]} than an ideal scrambler, ${i}.`];
    return [`${how[0]} Un passo piccolo su k porta lontano sulla curva: due chiavi vicine non danno punti vicini.`, `${how[1]} A small step in k goes far on the curve: two neighbouring keys do not give neighbouring points.`];
  }),
);

const CHANCE = ({ data: { pValue }, F }) => [`Il caso, da solo, fa una mappa almeno così colorata ${F.often(pValue)}.`, `Chance alone makes a map at least this coloured ${F.often(pValue)}.`];
const strongCell = guide(
  ['Fra tante caselle, una molto colorata è un indizio?', 'Among many cells, is a very coloured one a clue?'],
  look(['Ogni riga è una cifra di k che si cambia, ogni colonna una cifra del punto d\'arrivo. Il colore dice se quella cifra cambia più (rosso) o meno (blu) che in funzioni fatte a caso: chiaro se uguale, grigio se non si può dire.', 'Each row is a digit of k that is changed, each column a digit of the landing point. The colour says whether that digit changes more (red) or less (blue) than in functions made by chance: pale if the same, grey if one cannot tell.']),
  find((c) => mostColoured(c), {
    when: (c) => mostColoured(c).length > 0,
    quiet: true,
    text: ['Trovate la casella più colorata: passateci sopra, o toccatela.', 'Find the most coloured cell: move over it, or tap it.'],
    after: (c) => {
      const z = Math.abs(cellAt(c, c.found));
      const many = cellsOf(c).length;
      return [`Qui la differenza è ${c.F.num(z, 1)} volte quella di solito. Con ${c.F.int(many)} caselle il caso, da solo, ne fa almeno una così ${c.F.often(oneOf(z, many))}.`, `Here the difference is ${c.F.num(z, 1)} times the usual one. With ${c.F.int(many)} cells chance alone makes at least one like it ${c.F.often(oneOf(z, many))}.`];
    },
  }),
  pick(({ data: { cells }, F }) => [`Il confronto guarda tutte le ${F.int(cells)} caselle insieme. Quanto spesso funzioni fatte a caso danno una mappa almeno così colorata?`, `The comparison looks at all ${F.int(cells)} cells together. How often do functions made by chance give a map at least this coloured?`], [
    [['Quasi mai', 'Almost never'], ({ data }) => data.pValue < 0.05, CHANCE],
    [['Ogni tanto', 'Now and then'], ({ data }) => data.pValue >= 0.05 && data.pValue < 0.5, CHANCE],
    [['Spesso', 'Often'], ({ data }) => data.pValue >= 0.5, CHANCE],
  ], { when: ({ data }) => data.pValue !== null }),
  so(['Qui sì, ma per colpa del miscuglio: con tanti punti di partenza le stesse coppie di punti tornano più volte, e nelle funzioni fatte a caso no.', 'Here yes, but because of the mixture: with many starting points the same pairs of points come back many times, and in the functions made by chance they do not.'], { when: ({ data }) => data.pooled && data.pValue !== null && data.pValue < 0.05 }),
  so(['Qui sì: la mappa intera è più colorata di quasi tutte quelle fatte a caso. Su un gruppo di punti così piccolo cambiare una cifra di k vuol dire sempre aggiungere lo stesso salto.', 'Here yes: the whole map is more coloured than nearly all those made by chance. On such a small group of points, changing a digit of k always means adding the same jump.'], { when: ({ data }) => !data.pooled && data.pValue !== null && data.pValue < 0.05 }),
  so(['Da sola no: fra tante caselle qualcuna molto colorata capita anche al caso. Conta la mappa intera, e questa è come quelle fatte a caso.', 'Not on its own: among many cells some very coloured one happens by chance too. The whole map is what counts, and this one is like those made by chance.'], { when: ({ data }) => data.pValue !== null && data.pValue >= 0.05 }),
  so(['Non si può dire: le coppie sono troppo poche per confrontare la mappa con il caso.', 'One cannot tell: there are too few pairs to compare the map with chance.'], { when: ({ data }) => data.pValue === null }),
);

// ---------------------------------------------------------------------------
// 2. L'animazione: come si somma un punto a un altro
// ---------------------------------------------------------------------------

const RULE = ['Ogni somma segue la stessa regola: la retta per i due punti, il terzo punto in cui incontra la curva, e il suo specchio.', 'Every sum follows the same rule: the line through the two points, the third point where it meets the curve, and its mirror image.'];

/**
 * What the sum on screen did, in words, once its result is there. The
 * reader may go on pressing the buttons: between two sums, and when the
 * animation is over, the words are the rule that every sum follows.
 */
function sumWords({ data: { op, phase } }) {
  if (!op || op.kind === 'identity' || phase !== 'result') return RULE;
  const R = `${op.multiple}G = ${fmt(op.result)}`;
  if (op.vertical) return ['I due punti sono uno lo specchio dell\'altro: la retta è verticale e non incontra altri punti. Il risultato è O, il "punto all\'infinito", che fa da zero.', 'The two points are each other\'s mirror image: the line is vertical and meets no other point. The result is O, the "point at infinity", which acts as zero.'];
  // the line may just touch the curve at one of the two points, and meet it nowhere else: that point is the third one too
  const same = (A) => !!A && A.x === op.third.x && A.y === op.third.y;
  const T = fmt(op.third);
  if (op.kind === 'double') {
    const tangent = [`Per raddoppiare ${fmt(op.P)} si usa la retta che sfiora la curva in quel punto, la tangente.`, `To double ${fmt(op.P)} one uses the line that just touches the curve at that point, the tangent.`];
    const third = same(op.P)
      ? [`Qui non incontra la curva da nessun'altra parte: il terzo punto è ${T} stesso, e il risultato, ${R}, è il suo specchio, alla stessa x.`, `Here it meets the curve nowhere else: the third point is ${T} itself, and the result, ${R}, is its mirror image, at the same x.`]
      : [`Incontra la curva in un terzo punto, ${T}, e il risultato, ${R}, è il suo specchio, alla stessa x.`, `It meets the curve at a third point, ${T}, and the result, ${R}, is its mirror image, at the same x.`];
    return [`${tangent[0]} ${third[0]}`, `${tangent[1]} ${third[1]}`];
  }
  if (same(op.P) || same(op.Q)) return [`Per sommare ${fmt(op.P)} e ${fmt(op.Q)} si traccia la retta che li unisce. In ${T} sfiora appena la curva, e quello è anche il terzo punto: il risultato, ${R}, è il suo specchio, alla stessa x.`, `To add ${fmt(op.P)} and ${fmt(op.Q)} one draws the line through them. At ${T} it just touches the curve, and that is the third point too: the result, ${R}, is its mirror image, at the same x.`];
  return [`Per sommare ${fmt(op.P)} e ${fmt(op.Q)} si traccia la retta che li unisce: incontra la curva in un terzo punto, ${T}, e il risultato, ${R}, è il suo specchio, alla stessa x.`, `To add ${fmt(op.P)} and ${fmt(op.Q)} one draws the line through them: it meets the curve at a third point, ${T}, and the result, ${R}, is its mirror image, at the same x.`];
}

const FAST = ['Raddoppiando si fa al massimo un raddoppio e una somma per ogni cifra binaria della chiave: con 256 cifre, meno di 512 operazioni. Sommando G una volta dopo l\'altra ne servirebbe un numero di quasi 80 cifre.', 'By doubling one makes at most one doubling and one sum for each binary digit of the key: with 256 digits, fewer than 512 operations. Adding G one time after another would take a number of them with nearly 80 digits.'];
const adding = guide(
  ['Come si somma un punto a un altro?', 'How do you add one point to another?'],
  look(({ data: { p, k } }) => [`Ogni pallino grigio è un punto della curva: due numeri da 0 a ${p - 1}, x e y, che rispettano la sua formula. La chiave pubblica kG si trova partendo da G e sommandolo a sé stesso, k = ${k} volte.`, `Each grey dot is a point of the curve: two numbers from 0 to ${p - 1}, x and y, that satisfy its formula. The public key kG is found by starting from G and adding it to itself, k = ${k} times.`], { x: ['x', 'x'], y: ['y, l\'altezza', 'y, the height'] }),
  move('animStep', (params, c) => !!c.data.op && c.data.op.kind !== 'identity' && c.data.phase === 'result', ['Premete Passo, una volta dopo l\'altra, finché compare il risultato della prima somma.', 'Press Step, one time after another, until the result of the first sum appears.'], {
    when: ({ data }) => data.sums > 0,
    after: sumWords,
  }),
  // the line is lit when it is on screen: the reader may have skipped the step before
  light(({ data }) => (data.segments.length ? 'line' : null), ['Le rette escono da un lato del quadrato e rientrano da quello opposto: i conti ricominciano da 0 dopo p - 1, come le ore dopo mezzanotte. Solo quelle orizzontali o verticali restano dentro.', 'The lines leave the square on one side and come back in on the opposite one: the sums start again from 0 after p - 1, like the hours after midnight. Only horizontal or vertical ones stay inside.'], { when: ({ data }) => data.sums > 0 }),
  pick(['Una chiave vera ha quasi 80 cifre. Raddoppiando a ogni sua cifra binaria, quante operazioni servono?', 'A real key has nearly 80 digits. Doubling at each of its binary digits, how many operations does it take?'], [
    [['Qualche centinaio', 'A few hundred'], true, FAST],
    [['Qualche miliardo', 'A few billion'], false, FAST],
    [['Un numero di quasi 80 cifre', 'A number with nearly 80 digits'], false, FAST],
  ]),
  so(['Con la geometria: la retta per i due punti incontra la curva in un terzo punto, e la somma è il suo specchio. Così da G a kG bastano pochi passi; da kG a k, invece, non c\'è scorciatoia.', 'With geometry: the line through the two points meets the curve at a third point, and the sum is its mirror image. So going from G to kG takes a few steps; from kG back to k, instead, there is no shortcut.']),
);

// ---------------------------------------------------------------------------
// Le guide, per nome
// ---------------------------------------------------------------------------

/** The guides of the nine charts of an analysis, by the name of the chart within its section. */
const ANALYSIS = Object.freeze({
  histX: whereX,
  histY: whereY,
  freqX: sameX,
  freqY: sameY,
  bitsX: digitsX,
  bitsY: digitsY,
  correlation: digitsLink,
  distances: changes,
  sac: strongCell,
});

/** The sections of the statistics: the curve of the assignment and the larger ones, with the same charts. */
export const ANALYSIS_SECTIONS = Object.freeze(['task', 'ext']);

export const GUIDES = Object.freeze({
  'guru/animation': adding,
  ...Object.fromEntries(ANALYSIS_SECTIONS.flatMap((where) => Object.entries(ANALYSIS).map(([name, g]) => [`${where}/${name}`, g]))),
});
