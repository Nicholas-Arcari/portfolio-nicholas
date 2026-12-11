// src/pages/statistics/hw4/guides.js
// Le guide dei grafici dell'Homework #4, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, quello che si legge
// dai dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma. La legge dei
// punteggi, quanti sono gli hacker e quanti sistemi attaccano li sceglie chi
// legge: le parole reggono con tutti, perche' guardano il grafico com'e'
// adesso.
import * as hw from './homework4.js';
import { aroundPaths, firstWhere, highest, last, middleOf, valueAt, valuesOf } from '../chartkit/kitRead.js';
import { HIGHEST_BAR, TALLER, gridOf, join } from '../chartkit/kitRecipes.js';
import { axis, find, guide, here, light, look, move, pick, sketch, so } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

const SCORES_EACH = ['quanti punteggi a testa', 'how many scores each'];
const HOW_MANY_HACKERS = ['quanti hacker', 'how many hackers'];
const HOW_SCATTERED = ['quanto sono sparsi', 'how scattered they are'];
const ON_AVERAGE = ['la stima, in media', 'the estimate, on average'];

/** The larger of some numbers by size, without their sign. */
const size = Math.abs;

// ---------------------------------------------------------------------------
// Part 1. Media e varianza a mano a mano che i dati arrivano
// ---------------------------------------------------------------------------

/** How much of the spread of all the numbers comes from the last one alone. */
const fromTheLast = ({ data }) => data.increment / (data.previousSS + data.increment);
const far = guide(
  ['Quanto pesa un valore lontano dagli altri?', 'How much does a value far from the others weigh?'],
  light(['points', 'new'], ['Ogni pallino è un numero. Quello rosso è l\'ultimo arrivato: si può trascinare, e anche gli altri.', 'Each dot is a number. The red one is the last to arrive: it can be dragged, and so can the others.']),
  light('means', (c) => [`Le due linee verticali sono la media: quella tratteggiata senza il numero rosso, quella continua con lui. L'ha spostata di ${c.F.about(size(c.data.mean - c.data.previousMean))}.`, `The two vertical lines are the average: the dashed one without the red number, the solid one with it. It moved the average by ${c.F.about(size(c.data.mean - c.data.previousMean))}.`]),
  move('drag-x', (p, c) => size(c.data.delta) <= 0.3, ['Portate il pallino rosso sulla linea tratteggiata, la media degli altri. Che cosa succede al rettangolo in basso?', 'Move the red dot onto the dashed line, the average of the others. What happens to the rectangle below?'], {
    after: ['Quasi sparisce: un numero uguale alla media non sposta niente, e non rende i numeri più sparsi.', 'It almost vanishes: a number equal to the average moves nothing, and does not make the numbers more scattered.'],
  }),
  move('drag-x', (p, c) => size(c.data.delta) >= 4.9, ['Ora portatelo più lontano che potete da quella linea.', 'Now move it as far as you can from that line.'], {
    after: (c) => [`Il rettangolo è diventato grande: quanto i numeri sono sparsi dipende per ${c.F.hundred(fromTheLast(c))} parti su 100 da questo numero solo.`, `The rectangle has become large: ${c.F.hundred(fromTheLast(c))} parts out of 100 of how scattered the numbers are come from this number alone.`],
  }),
  light(['previousSS', 'delta', 'directSS'], ['Le due barre misurano la stessa cosa. Quella di sopra aggiunge il rettangolo a quello che si sapeva già; quella di sotto rifà i conti con tutti i numeri. Sono uguali.', 'The two bars measure the same thing. The upper one adds the rectangle to what was known already; the lower one does the sums again with all the numbers. They are equal.']),
  so(['Tantissimo: due volte più lontano, conta quattro volte tanto. E per aggiornare i conti basta l\'ultimo numero: gli altri non serve riguardarli.', 'A great deal: twice as far, it counts four times as much. And the last number is enough to update the sums: there is no need to look at the others again.']),
);

/** The numbers that have arrived, from the second on, by how much they moved the average: the one that moved it most first, and any that did as much. */
function pushes(c) {
  const list = c.data.rows.slice(1, c.data.k).map((r) => ({ x: r.k, y: r.mean, by: size(r.mean - r.previous) }));
  const most = Math.max(...list.map((p) => p.by));
  return list.filter((p) => p.by >= most * (1 - 1e-9));
}
const arriving = guide(
  ['Come cambia la media a ogni numero che arriva?', 'How does the average change as each number arrives?'],
  look(['I numeri arrivano uno alla volta, da sinistra a destra. Più un pallino è in alto, più il numero è grande.', 'The numbers arrive one at a time, from left to right. The higher a dot, the larger the number.'], { x: ['in ordine di arrivo', 'in order of arrival'], y: ['quanto valgono', 'how large they are'], light: 'points' }),
  move('steps-play', (p, c) => c.data.k < c.data.rows.length && c.data.k >= Math.min(3, c.data.rows.length - 1), ['Premete il pulsante e guardate la linea: è la media dei numeri arrivati fin lì.', 'Press the button and watch the line: it is the average of the numbers that have arrived so far.'], {
    light: ['points', 'mean'],
    after: ['Ogni numero nuovo la tira verso di sé, ma solo per un pezzetto.', 'Each new number pulls it towards itself, but only part of the way.'],
  }),
  find(pushes, {
    light: ['points', 'mean'],
    quiet: true,
    text: ['Quale numero, fin qui, ha spostato di più la linea? Passateci sopra, o toccatelo.', 'Which number, so far, has moved the line the most? Move over it, or tap it.'],
    after: (c) => [`È il ${c.F.int(c.found.x)}° arrivato, e l'ha spostata di ${c.F.about(c.found.by)}. Pesava per uno su ${c.F.int(c.found.x)}: più ne sono già arrivati, meno pesa quello nuovo.`, `It was arrival number ${c.F.int(c.found.x)}, and it moved it by ${c.F.about(c.found.by)}. It weighed one in ${c.F.int(c.found.x)}: the more have arrived already, the less the new one weighs.`],
  }),
  light('band', ['La fascia dice quanto i numeri sono sparsi intorno alla media. Se ne arriva uno lontano, si allarga.', 'The band says how scattered the numbers are around the average. If one arrives far away, it widens.']),
  so(['Sempre di meno: il decimo numero pesa un decimo, il millesimo un millesimo. Basta ricordare la media e quanti ne sono arrivati, e si può tenere il conto di milioni di dati.', 'Less and less: the tenth number weighs one tenth, the thousandth one thousandth. Remembering the average and how many have arrived is enough to keep track of millions of data.']),
);

const HOW_WRONG = ['di quanto si sbaglia', 'how far off it is'];
/** The size of the numbers, in zeros, of the time of a computer in milliseconds. */
const CLOCK = 12;
/** The first size of the numbers for which the textbook formula is wrong by as much as the answer itself. */
const useless = (c) => firstWhere(c, 0, (v) => v >= 1);
const digitsLeft = (error) => Math.max(0, Math.floor(-Math.log10(error)));
const sameFormula = guide(
  ['Perché tre formule uguali danno risultati diversi?', 'Why do three equal formulas give different results?'],
  look((c) => join([`Tre modi di misurare quanto sono sparsi ${c.F.int(hw.STABILITY_SIZE)} punteggi. Se si aggiunge a tutti lo stesso numero, anche enorme, la risposta non dovrebbe cambiare.`, `Three ways to measure how scattered ${c.F.int(hw.STABILITY_SIZE)} scores are. Adding the same number to all of them, even a huge one, should not change the answer.`], gridOf)(c), { x: ['quanti zeri ha quel numero', 'how many zeros that number has'], y: HOW_WRONG }),
  sketch('series:0', ['Questa è la formula dei libri. Continuate voi: di quanto sbaglia, quando i numeri diventano enormi?', 'This is the textbook formula. Go on with it yourself: how far off is it, when the numbers become huge?'], {
    given: 0.2,
    hide: ['series:1', 'series:2'],
    after: ['Ogni zero in più le costa due cifre giuste.', 'Each extra zero costs it two right digits.'],
  }),
  find((c) => ({ x: c.data.x[useless(c)], y: valuesOf(c, 0)[useless(c)] }), {
    light: 'series:0',
    quiet: true,
    text: ['Da dove in poi l\'errore è più grande della risposta stessa, cioè sta sopra 1? Passateci sopra, o toccatelo.', 'From where on is the error larger than the answer itself, that is, above 1? Move over it, or tap it.'],
    after: (c) => [`Con ${c.F.int(c.data.x[useless(c)])} zeri il risultato non vale più niente. E l'ora di un computer, contata in millesimi di secondo, è un numero da ${c.F.int(CLOCK)} zeri.`, `With ${c.F.int(c.data.x[useless(c)])} zeros the result is worth nothing. And the time of a computer, counted in thousandths of a second, is a number with ${c.F.int(CLOCK)} zeros.`],
  }),
  light('series:2', (c) => [`Questa invece aggiorna i conti a ogni numero che arriva: con ${c.F.int(CLOCK)} zeri ha ancora ${c.F.int(digitsLeft(valueAt(c, 2, CLOCK)))} cifre giuste.`, `This one updates the sums as each number arrives: with ${c.F.int(CLOCK)} zeros it still has ${c.F.int(digitsLeft(valueAt(c, 2, CLOCK)))} right digits.`]),
  so(['Il computer tiene circa 16 cifre. La formula dei libri toglie fra loro due numeri enormi e quasi uguali, e le cifre buone spariscono. Le altre usano le distanze dalla media, che restano piccole.', 'The computer keeps about 16 digits. The textbook formula subtracts two huge, almost equal numbers, and the good digits vanish. The others use the distances from the average, which stay small.']),
);

// ---------------------------------------------------------------------------
// 2.1-2.3 I punteggi, e le stime di ogni hacker
// ---------------------------------------------------------------------------

/** The score that the law never gives, if any, and whether all of them are equally common. */
const never = (c) => c.data.bars.find((b) => b.prob === 0);
const allAlike = (c) => c.data.bars.every((b) => size(b.prob - c.data.bars[0].prob) < 1e-9);
/** A bar is one score, or all those between two. */
const named = (c, bar) => (Number.isInteger(middleOf(bar)) ? [`Il ${bar.k} esce`, `A ${bar.k} comes up`] : [`Un punteggio fra ${bar.from} e ${bar.to} esce`, `A score between ${bar.from} and ${bar.to} comes up`]);
const THE_MEAN = (c) => [`La media è ${c.F.about(c.data.mu, 3)}.`, `The average is ${c.F.about(c.data.mu, 3)}.`];
const scores = guide(
  ['Che punteggi prendono gli hacker?', 'What scores do the hackers get?'],
  look(join(['Ogni hacker attacca tanti sistemi, e ogni attacco prende un punteggio da 0 a 10. Una barra dice quanto spesso esce.', 'Each hacker attacks many systems, and each attack gets a score from 0 to 10. A bar says how often it comes up.'], ['Più è alta, più spesso.', 'The taller, the more often.']), { x: ['il punteggio', 'the score'], y: ['quanto spesso esce', 'how often it comes up'] }),
  find((c) => ({ x: middleOf(never(c)), y: 0 }), {
    when: never,
    quiet: true,
    text: ['Nel mezzo c\'è un punteggio che non esce mai: quale? Passateci sopra, o toccatelo.', 'In the middle there is a score that never comes up: which one? Move over it, or tap it.'],
    after: (c) => [`È il ${never(c).k}: un attacco fallito vale al massimo ${never(c).k - 1}, uno riuscito almeno ${never(c).k + 1}.`, `It is ${never(c).k}: a failed attack is worth at most ${never(c).k - 1}, a successful one at least ${never(c).k + 1}.`],
  }),
  find('max', {
    when: (c) => !never(c) && !allAlike(c),
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) => {
      const [it, en] = named(c, highest(c));
      return [`${it} ${c.F.often(highest(c).value)}: più di tutti gli altri.`, `${en} ${c.F.often(highest(c).value)}: more than any other.`];
    },
  }),
  light('bars', (c) => [`Qui le barre sono tutte alte uguali: ogni punteggio, da 0 a 10, esce ${c.F.often(c.data.bars[0].prob)}.`, `Here the bars are all equally tall: each score, from 0 to 10, comes up ${c.F.often(c.data.bars[0].prob)}.`], { when: allAlike }),
  pick(
    ['A occhio, quanto prende in media un hacker?', 'By eye, what does a hacker get on average?'],
    [
      [['Meno di 4', 'Less than 4'], (c) => c.data.mu < 4, THE_MEAN],
      [['Fra 4 e 6', 'Between 4 and 6'], (c) => c.data.mu >= 4 && c.data.mu <= 6, THE_MEAN],
      [['Più di 6', 'More than 6'], (c) => c.data.mu > 6, THE_MEAN],
    ],
  ),
  so(['Da 0 a 10, ma il disegno delle barre cambia con la regola scelta. Da qui in poi ogni hacker si riassume con due numeri: quanto prende in media, e quanto i suoi punteggi sono sparsi.', 'From 0 to 10, but the shape of the bars changes with the rule chosen. From here on each hacker is summed up by two numbers: what they get on average, and how scattered their scores are.'], { marks: (c) => [here(c.data.mu, ['la media', 'the average'])] }),
);

const onMeans = (c) => c.data.quantity === 'mean';
const funnel = (c) => aroundPaths(c, c.data.n / 50);
const within = (c, k) => c.F.about(2 * c.data.theory(k).sd);
const [FEW, MANY] = [100, 400];
const HALVED = (c) => [`Dopo ${c.F.int(FEW)} punteggi si sta di solito entro ${within(c, FEW)} dal valore vero, dopo ${c.F.int(MANY)} entro ${within(c, MANY)}.`, `After ${c.F.int(FEW)} scores one is usually within ${within(c, FEW)} of the true value, after ${c.F.int(MANY)} within ${within(c, MANY)}.`];
const paths = guide(
  ['Quanti punteggi servono per conoscere un hacker?', 'How many scores does it take to know a hacker?'],
  light('first', (c) => (onMeans(c) ? ['Ogni linea è un hacker: la media dei suoi punteggi, dopo il primo, dopo il secondo e così via. Quella rossa è il primo hacker.', 'Each line is a hacker: the average of their scores, after the first, after the second and so on. The red one is the first hacker.'] : ['Ogni linea è un hacker: quanto sono sparsi i suoi punteggi, dopo il secondo, dopo il terzo e così via. Quella rossa è il primo hacker.', 'Each line is a hacker: how scattered their scores are, after the second, after the third and so on. The red one is the first hacker.']), {
    marks: (c) => [axis('x', ['quanti punteggi', 'how many scores']), axis('y', onMeans(c) ? ['la sua media', 'their average'] : HOW_SCATTERED)],
  }),
  move('paths-play', (p, c) => c.data.k < c.data.n && c.data.k >= c.data.n / 10, ['Premete il pulsante: che cosa fanno le linee?', 'Press the button: what do the lines do?'], {
    after: ['All\'inizio saltano, perché con pochi punteggi uno solo sposta tutto. Poi si calmano, e vanno tutte verso la stessa altezza.', 'At first they jump, because with few scores a single one moves everything. Then they calm down, and all head for the same height.'],
  }),
  light('band', ['Eccole da vicino. La linea tratteggiata è il valore vero. Nella fascia ci stanno di solito 95 hacker su 100: prima si stringe in fretta, poi sempre più piano.', 'Here they are up close. The dashed line is the true value. Usually 95 hackers out of 100 are inside the band: it narrows fast at first, then more and more slowly.'], { closer: funnel }),
  pick(
    ['Con 4 volte i punteggi, di quanto si stringe la fascia?', 'With 4 times the scores, how much narrower is the band?'],
    [
      [['Diventa un quarto', 'It becomes a quarter'], false, HALVED],
      [['Diventa circa la metà', 'It becomes about half'], true, HALVED],
      [['Resta uguale', 'It stays the same'], false, HALVED],
    ],
    { closer: funnel },
  ),
  light(['now', 'law'], ['Di lato si vede quanti hacker sono a ogni altezza in questo momento. La curva è quella che la teoria prevede: più punteggi ci sono, meglio le barre la seguono.', 'At the side, how many hackers are at each height right now. The curve is the one the theory predicts: the more scores there are, the better the bars follow it.'], { closer: (c) => aroundPaths(c, c.data.k) }),
  so(['Pochi per farsi un\'idea, tanti per esserne sicuri: per sbagliare la metà ne servono quattro volte tanti.', 'A few to get an idea, many to be sure: to be half as wrong it takes four times as many.']),
);

// ---------------------------------------------------------------------------
// 2.4-2.5 La media delle medie, e le due formule della varianza
// ---------------------------------------------------------------------------

/** The dot furthest from the true value, and whether it lies outside the band. */
function furthest(c) {
  const [truth] = valuesOf(c, 0);
  const list = c.data.x.map((x, i) => ({ x, y: valuesOf(c, 1)[i], off: size(valuesOf(c, 1)[i] - truth), out: valuesOf(c, 1)[i] < c.data.series[0].band[i][0] || valuesOf(c, 1)[i] > c.data.series[0].band[i][1] }));
  return list.reduce((a, b) => (b.off > a.off ? b : a));
}
const averages = guide(
  ['La media delle medie cade sul valore vero?', 'Does the average of the averages hit the true value?'],
  look((c) => [`Ogni hacker ha la media dei suoi punteggi, e un pallino è la media di quelle di ${c.F.int(c.data.hackers)} hacker. A sinistra hanno ${c.F.int(c.data.x[0])} punteggi a testa, a destra ${c.F.int(last(c.data.x))}.`, `Each hacker has the average of their scores, and a dot is the average of those of ${c.F.int(c.data.hackers)} hackers. On the left they have ${c.F.int(c.data.x[0])} scores each, on the right ${c.F.int(last(c.data.x))}.`], { x: SCORES_EACH, y: ['la media delle medie', 'the average of the averages'], light: 'series:1' }),
  light('series:0', ['La linea tratteggiata è il valore vero. Il caso sposta un po\' i pallini, ma di solito, 95 volte su 100, restano nella fascia.', 'The dashed line is the true value. Chance moves the dots a little, but usually, 95 times out of 100, they stay inside the band.']),
  find(furthest, {
    quiet: true,
    text: ['Qual è il pallino più lontano dal valore vero? Passateci sopra, o toccatelo.', 'Which dot is furthest from the true value? Move over it, or tap it.'],
    after: (c) => {
      const { off, out } = c.found;
      return out ? [`Sbaglia di ${c.F.about(off)}, e sta fuori dalla fascia: ogni tanto succede, e non vuol dire niente.`, `It is off by ${c.F.about(off)}, and lies outside the band: it happens now and then, and means nothing.`] : [`Sbaglia di ${c.F.about(off)}, e sta nella fascia: basta il caso a spiegarlo.`, `It is off by ${c.F.about(off)}, and lies inside the band: chance is enough to explain it.`];
    },
  }),
  pick(
    (c) => [`Con ${c.F.int(c.data.x[0])} punteggi un hacker solo sbaglia di solito di ${c.F.about(c.data.alone[0])}. Perché tutti insieme sbagliano molto meno?`, `With ${c.F.int(c.data.x[0])} scores a single hacker is usually off by ${c.F.about(c.data.alone[0])}. Why are they much less wrong all together?`],
    [
      [['Chi sbaglia in più compensa chi sbaglia in meno', 'Those too high make up for those too low'], true, ['Nessuna delle due parti è favorita, quindi nella media gli errori si cancellano quasi del tutto.', 'Neither side is favoured, so in the average the errors cancel out almost completely.']],
      [['È un colpo di fortuna', 'It is a stroke of luck'], false, ['Succede a ogni numero di punteggi: gli errori in più e quelli in meno si compensano.', 'It happens for every number of scores: the errors up and the errors down make up for each other.']],
      [['Gli hacker migliori contano di più', 'The best hackers count for more'], false, ['Contano tutti allo stesso modo: sono gli errori in più e quelli in meno che si compensano.', 'They all count the same: it is the errors up and the errors down that make up for each other.']],
    ],
  ),
  so(['Sì, anche con pochissimi punteggi a testa: la media non sbaglia più da una parte che dall\'altra. Ma vale per tanti hacker insieme: uno solo può sbagliare di molto.', 'Yes, even with very few scores each: the average does not err more on one side than on the other. But this holds for many hackers together: a single one can be far off.']),
);

const FROM_ITS_OWN = ['Misura dalla media degli stessi punteggi, che sta proprio in mezzo a loro: le distanze vengono sempre un po\' corte.', 'It measures from the average of the same scores, which lies right in their middle: the distances always come out a little short.'];
const twoFormulas = guide(
  ['Perché una delle due formule dice sempre di meno?', 'Why does one of the two formulas always say less?'],
  look((c) => [`Quanto sono sparsi i punteggi? Ogni hacker lo stima dai suoi, con due formule quasi uguali. Ecco la media delle stime di ${c.F.int(c.data.hackers)} hacker; la linea tratteggiata più in alto è il valore vero.`, `How scattered are the scores? Each hacker estimates it from their own, with two formulas almost alike. Here is the average of the estimates of ${c.F.int(c.data.hackers)} hackers; the higher dashed line is the true value.`], { x: SCORES_EACH, y: ON_AVERAGE }),
  light(['series:0', 'series:1'], ['Questa formula divide per uno in meno di quanti sono i punteggi, e resta vicina al valore vero anche con pochissimi dati.', 'This formula divides by one less than the number of scores, and stays close to the true value even with very few data.']),
  find('min', {
    part: 'series:3',
    light: ['series:0', 'series:2', 'series:3'],
    quiet: true,
    text: ['Questa divide per quanti sono i punteggi. Qual è il suo pallino più basso? Passateci sopra, o toccatelo.', 'This one divides by the number of scores. Which is its lowest dot? Move over it, or tap it.'],
    after: (c) => {
      const share = c.F.hundred(c.found.y / valuesOf(c, 0)[0]);
      return [`Con ${c.F.int(c.found.x)} punteggi a testa arriva solo a ${share} su 100 del valore vero.`, `With ${c.F.int(c.found.x)} scores each it only gets to ${share} out of 100 of the true value.`];
    },
  }),
  pick(
    ['Perché dice sempre di meno?', 'Why does it always say less?'],
    [
      [['Gli hacker sono troppo pochi', 'There are too few hackers'], false, FROM_ITS_OWN],
      [['Misura dalla media degli stessi punteggi', 'It measures from the average of the same scores'], true, FROM_ITS_OWN],
      [['Il computer arrotonda', 'The computer rounds'], false, FROM_ITS_OWN],
    ],
  ),
  so(['Perché guarda le distanze dalla media dei suoi punteggi e non da quella vera. Dividere per uno in meno ripara l\'errore esattamente; con tanti punteggi le due formule diventano uguali.', 'Because it looks at the distances from the average of its own scores and not from the true one. Dividing by one less repairs the error exactly; with many scores the two formulas become the same.']),
);

/** How far apart the two dashed lines of the live experiment are. */
const apart = (c) => valuesOf(c, 0)[0] - valuesOf(c, 1)[0];
const A_SMALLER_NUMBER = ['Dividere per un numero più piccolo dà un risultato più grande.', 'Dividing by a smaller number gives a larger result.'];
const ONE_LESS = 30;
const oneLess = guide(
  ['Si divide per quanti sono, o per uno in meno?', 'Divide by how many there are, or by one less?'],
  look((c) => [`Si prendono gruppi di ${c.F.int(c.data.n)} punteggi, e di ognuno si stima quanto sono sparsi: una volta dividendo per ${c.F.int(c.data.n)}, una per ${c.F.int(c.data.n - 1)}. Poi si fa la media di tutti i gruppi.`, `Groups of ${c.F.int(c.data.n)} scores are taken, and for each one estimates how scattered they are: once dividing by ${c.F.int(c.data.n)}, once by ${c.F.int(c.data.n - 1)}. Then all the groups are averaged.`], { x: ['quanti gruppi', 'how many groups'], y: ON_AVERAGE }),
  move('bessel-play', (p, c) => c.data.count >= 300, ['La linea tratteggiata più in alto è il valore vero. Premete il pulsante: dove si fermano le due medie?', 'The higher dashed line is the true value. Press the button: where do the two averages settle?'], {
    after: ['Una sul valore vero, l\'altra più in basso. Non è sfortuna: con altri gruppi succederebbe di nuovo.', 'One on the true value, the other lower down. It is not bad luck: with other groups it would happen again.'],
  }),
  pick(
    ['Quale delle due divide per uno in meno?', 'Which of the two divides by one less?'],
    [
      [['Quella più in alto', 'The higher one'], true, A_SMALLER_NUMBER],
      [['Quella più in basso', 'The lower one'], false, A_SMALLER_NUMBER],
    ],
  ),
  move('bessel-n', (p, c) => c.data.n >= ONE_LESS, (c) => [`Prendete gruppi di almeno ${c.F.int(ONE_LESS)} punteggi e guardate i numeri a sinistra: quanto distano adesso le due linee tratteggiate?`, `Take groups of at least ${c.F.int(ONE_LESS)} scores and look at the numbers on the left: how far apart are the two dashed lines now?`], {
    when: (c) => c.data.n < ONE_LESS,
    after: (c) => [`Solo ${c.F.about(apart(c))}: dividere per ${c.F.int(c.data.n)} o per ${c.F.int(c.data.n - 1)} è quasi lo stesso.`, `Only ${c.F.about(apart(c))}: dividing by ${c.F.int(c.data.n)} or by ${c.F.int(c.data.n - 1)} is almost the same.`],
  }),
  so(['Per uno in meno: quando si conosce la media, l\'ultimo punteggio è già deciso dagli altri, e non dice niente di nuovo. Con pochi dati cambia molto, con tanti quasi niente.', 'By one less: once the average is known, the last score is already decided by the others, and says nothing new. With few data it makes a big difference, with many almost none.']),
);

// ---------------------------------------------------------------------------
// 2.6 Quanto sono diversi fra loro gli hacker
// ---------------------------------------------------------------------------

/** Where almost all the hackers are, by the law of the theory: two standard deviations on each side. */
const almostAll = ({ data, F }) => [-2, 2].map((sds) => F.sig(Math.max(0, data.normal.mean + sds * data.normal.sd), 3));
/** The same axis for every n, when the reader has chosen the other: otherwise the bars cannot be compared. */
const sameAxis = move('spread-axis', (p) => p['spread-axis'] === 'fixed', ['Scegliete l\'asse uguale per ogni n: la scala resta ferma, e si può confrontare.', 'Choose the same axis for every n: the scale stays still, and one can compare.'], {
  when: (c) => c.params['spread-axis'] !== 'fixed',
  after: ['Adesso la scala è la stessa con pochi punteggi e con tanti.', 'Now the scale is the same with few scores and with many.'],
});
const toTheEnd = (text, after) => move('spread-n', (p, c) => c.data.n === c.data.most, text, { when: (c) => c.data.n < c.data.most, after });
const CANCEL = ['In una media di tanti punteggi quelli alti e quelli bassi si compensano, e gli hacker finiscono per somigliarsi.', 'In an average of many scores the high and the low ones make up for each other, and the hackers end up alike.'];
/** How far off the average of one hacker usually is after k scores: it goes as one over the square root. */
const offAfter = (c, k) => c.F.about(c.data.normal.sd * Math.sqrt(c.data.n / k));
const [LEAST] = hw.N_GRID;
const spreadMeans = guide(
  ['Più tentativi, medie più vicine fra loro?', 'With more attempts, are the averages closer together?'],
  look((c) => join([`Ogni hacker ha la media dei suoi ${c.F.int(c.data.n)} punteggi. Una barra dice quanti hacker hanno quella media.`, `Each hacker has the average of their ${c.F.int(c.data.n)} scores. A bar says how many hackers have that average.`], TALLER)(c), { x: ['la media di un hacker', 'the average of a hacker'], y: HOW_MANY_HACKERS }),
  sameAxis,
  pick(
    ['Se ogni hacker prendesse molti più punteggi, che cosa farebbero le barre?', 'If each hacker got many more scores, what would the bars do?'],
    [
      [['Si stringerebbero intorno a un valore', 'They would close in on one value'], true, CANCEL],
      [['Si allargherebbero', 'They would spread out'], false, CANCEL],
      [['Resterebbero così', 'They would stay like this'], false, CANCEL],
    ],
  ),
  toTheEnd(['Provate: portate il cursore fino in fondo a destra.', 'Try it: move the slider all the way to the right.'], (c) => {
    const [from, to] = almostAll(c);
    return [`Con ${c.F.int(c.data.n)} punteggi a testa quasi tutte le medie stanno fra ${from} e ${to}.`, `With ${c.F.int(c.data.n)} scores each almost all the averages lie between ${from} and ${to}.`];
  }),
  light('curve', ['La curva è quella che la teoria prevede: una campana. Con tanti punteggi le barre la seguono, qualunque sia la forma dei punteggi.', 'The curve is the one the theory predicts: a bell. With many scores the bars follow it, whatever the shape of the scores.']),
  so((c) => [`Sì. Con ${c.F.int(LEAST)} punteggi a testa la media di un hacker sbaglia di solito di ${offAfter(c, LEAST)}, con ${c.F.int(c.data.most)} di ${offAfter(c, c.data.most)}.`, `Yes. With ${c.F.int(LEAST)} scores each the average of a hacker is usually off by ${offAfter(c, LEAST)}, with ${c.F.int(c.data.most)} by ${offAfter(c, c.data.most)}.`]),
);

const spreadVariances = guide(
  ['Anche la stima della dispersione migliora con i dati?', 'Does the estimate of the spread get better with data too?'],
  look((c) => join([`La dispersione è quanto i punteggi sono sparsi. Ogni hacker la stima dai suoi ${c.F.int(c.data.n)}; una barra dice quanti hacker hanno quel risultato.`, `The spread is how scattered the scores are. Each hacker estimates it from their ${c.F.int(c.data.n)}; a bar says how many hackers have that result.`], TALLER)(c), { x: HOW_SCATTERED, y: HOW_MANY_HACKERS }),
  sameAxis,
  move('spread-n', (p, c) => c.data.n === LEAST, ['Cominciamo con pochi dati: portate il cursore tutto a sinistra.', 'Let us begin with few data: move the slider all the way to the left.'], {
    when: (c) => c.data.n !== LEAST,
    after: (c) => [`Adesso ogni hacker ha solo ${c.F.int(c.data.n)} punteggi.`, `Now each hacker has only ${c.F.int(c.data.n)} scores.`],
  }),
  find('max', {
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) =>
      c.data.n === LEAST
        ? [`È vicina allo zero: tanti hacker hanno preso ${c.F.int(LEAST)} punteggi quasi uguali, e sembra che non cambino mai. È solo un caso.`, `It is close to zero: many hackers got ${c.F.int(LEAST)} scores almost alike, and it looks as if they never change. It is only chance.`]
        : [`Con ${c.F.int(c.data.n)} punteggi a testa il risultato più comune è vicino a ${c.F.about(middleOf(highest(c)))}; il valore vero è ${c.F.about(c.data.normal.mean, 3)}.`, `With ${c.F.int(c.data.n)} scores each the most common result is close to ${c.F.about(middleOf(highest(c)))}; the true value is ${c.F.about(c.data.normal.mean, 3)}.`],
  }),
  toTheEnd(['Ora date a ogni hacker tutti i suoi punteggi: portate il cursore fino in fondo a destra.', 'Now give each hacker all their scores: move the slider all the way to the right.'], (c) => {
    const [from, to] = almostAll(c);
    return [`Adesso quasi tutti dicono fra ${from} e ${to}, e il valore vero è ${c.F.about(c.data.normal.mean, 3)}.`, `Now almost all of them say between ${from} and ${to}, and the true value is ${c.F.about(c.data.normal.mean, 3)}.`];
  }),
  so(['Sì, ma ci vuole più pazienza che per la media. Con pochi dati capita spesso di credere un hacker più regolare di quello che è.', 'Yes, but it takes more patience than for the average. With few data one often believes a hacker to be steadier than they are.']),
);

const TEN = 10;
/** The last place of the axis, and how far off the average of a hacker usually is there. */
const atTheEnd = (c) => {
  const n = last(c.data.x);
  return { n, off: Math.sqrt(valueAt(c, 1, n)) };
};
const spreading = guide(
  ['Quanto si guadagna con dieci volte i dati?', 'How much better is it with ten times the data?'],
  look(join(['Quanto sono diverse fra loro le stime degli hacker? Più un pallino è in basso, più si somigliano.', 'How different from each other are the estimates of the hackers? The lower a dot, the more alike they are.'], gridOf), { x: SCORES_EACH, y: ['quanto sono diverse', 'how different they are'] }),
  sketch('series:0', ['Questi pallini sono le medie. Continuate voi: con più punteggi a testa, di quanto scendono?', 'These dots are the averages. Go on yourself: with more scores each, how far do they go down?'], {
    given: 0.25,
    hide: ['series:1', 'series:2', 'series:3', 'series:4'],
    after: ['Scendono sempre dello stesso passo: 10 volte i punteggi, 10 volte più in basso.', 'They always go down at the same pace: 10 times the scores, 10 times lower.'],
  }),
  light(['series:2', 'series:3'], ['Qui invece ogni hacker stima quanto i suoi punteggi sono sparsi: anche queste stime scendono nello stesso modo.', 'Here instead each hacker estimates how scattered their scores are: these estimates go down in the same way too.']),
  move('spread-n', (p, c) => Number(p['spread-n']) === c.data.x.length - 1, ['Trascinate la riga rossa fino in fondo a destra: quanto sbaglia ancora la media di un hacker?', 'Drag the red line all the way to the right: how far off is the average of a hacker still?'], {
    handle: 'n',
    light: ['series:0', 'series:1'],
    when: (c) => Number(c.params['spread-n']) !== c.data.x.length - 1,
    after: (c) => {
      const { n, off } = atTheEnd(c);
      return [`Di solito ${c.F.about(off)}. Con un decimo dei punteggi, ${c.F.int(n / TEN)}, sbagliava di ${c.F.about(off * Math.sqrt(TEN))}: solo ${c.F.fold(Math.sqrt(TEN))} volte tanto.`, `Usually ${c.F.about(off)}. With a tenth of the scores, ${c.F.int(n / TEN)}, it was off by ${c.F.about(off * Math.sqrt(TEN))}: only ${c.F.fold(Math.sqrt(TEN))} times as much.`];
    },
  }),
  so((c) => [`Si sbaglia circa ${c.F.fold(Math.sqrt(TEN))} volte di meno: i pallini scendono di ${TEN}, ma misurano l'errore al quadrato. Per sbagliare ${TEN} volte di meno servono ${TEN * TEN} volte i dati.`, `About ${c.F.fold(Math.sqrt(TEN))} times less wrong: the dots go down by ${TEN}, but they measure the error squared. To be ${TEN} times less wrong it takes ${TEN * TEN} times the data.`]),
);

// ---------------------------------------------------------------------------
// 2.7 Quanto fidarsi di un campione solo
// ---------------------------------------------------------------------------

/** A share as a number out of 100, to a tenth, or to a hundredth where a tenth would round it to all of them. */
const outOf100 = (c, v) => c.F.plain(Number((100 * v).toFixed(v < 1 && v > 0.9995 ? 2 : 1)));
const promise = guide(
  ['Una garanzia al 95% vale anche con pochi dati?', 'Does a 95% guarantee hold with few data too?'],
  look(['Ogni hacker, dai suoi punteggi, dice: "il valore vero sta fra qui e qui", e promette di avere ragione 95 volte su 100. Ecco quanti hanno ragione davvero.', 'Each hacker, from their scores, says: "the true value is between here and here", and promises to be right 95 times out of 100. Here is how many really are.'], { x: SCORES_EACH, y: ['quanti hanno ragione', 'how many are right'] }),
  find('min', {
    part: 'series:2',
    light: ['series:0', 'series:2'],
    quiet: true,
    text: ['La linea tratteggiata è la promessa, 95 su 100. L\'altra dice quanti azzeccano la media: dov\'è più bassa? Passateci sopra, o toccatela.', 'The dashed line is the promise, 95 out of 100. The other says how many get the average right: where is it lowest? Move over it, or tap it.'],
    after: (c) => [`Con ${c.F.int(c.found.x)} punteggi a testa hanno ragione ${outOf100(c, c.found.y)} hacker su 100.`, `With ${c.F.int(c.found.x)} scores each, ${outOf100(c, c.found.y)} hackers out of 100 are right.`],
  }),
  light(['series:1', 'series:3'], (c) => [`Questa è la promessa su quanto i punteggi sono sparsi. I suoi conti valgono solo se i punteggi fanno una campana: qui, anche con tanti dati, si ferma a ${outOf100(c, valuesOf(c, 1)[0])} su 100.`, `This is the promise on how scattered the scores are. Its sums hold only if the scores make a bell: here, even with many data, it settles at ${outOf100(c, valuesOf(c, 1)[0])} out of 100.`]),
  so(['Non sempre. Con pochi dati può valere meno di quanto dice; con tanti, sulla media, vale qualunque sia la forma dei punteggi.', 'Not always. With few data it may be worth less than it says; with many, on the average, it holds whatever the shape of the scores.']),
);

/** What the cloud does from left to right, by the theory and not by the hackers at hand: with few of them chance may tilt it. */
const CLOUD = 0.1;
const rises = (c) => c.data.link > CLOUD;
const falls = (c) => c.data.link < -CLOUD;
const THE_CLOUD = (c) => {
  if (rises(c)) return ['Chi ha una media più alta ha, di solito, anche punteggi più sparsi.', 'Those with a higher average usually have more scattered scores too.'];
  return falls(c) ? ['Chi ha una media più alta ha, di solito, punteggi meno sparsi.', 'Those with a higher average usually have less scattered scores.'] : ['Sapere la media di un hacker non dice se i suoi punteggi sono più o meno sparsi.', 'Knowing the average of a hacker does not tell whether their scores are more or less scattered.'];
};
const cloud = guide(
  ['Chi prende in media di più ha punteggi più sparsi?', 'Do higher averages come with more scattered scores?'],
  look((c) => [`Ogni punto è un hacker con ${c.F.int(c.data.n)} punteggi: più è a destra, più alta è la sua media; più è in alto, più i suoi punteggi sono sparsi.`, `Each point is a hacker with ${c.F.int(c.data.n)} scores: the further right, the higher their average; the higher up, the more scattered their scores.`], { x: ['la sua media', 'their average'], y: HOW_SCATTERED, light: 'points' }),
  light('center', ['Le due linee tratteggiate si incrociano sul valore vero, uguale per tutti. Gli hacker sono lontani da lì solo per caso.', 'The two dashed lines cross at the true value, the same for all. The hackers are away from there only by chance.']),
  pick(
    ['Guardate la nuvola da sinistra a destra: che cosa fa?', 'Look at the cloud from left to right: what does it do?'],
    [
      [['Sale', 'It goes up'], rises, THE_CLOUD],
      [['Scende', 'It goes down'], falls, THE_CLOUD],
      [['Nessuna delle due', 'Neither'], (c) => !rises(c) && !falls(c), THE_CLOUD],
    ],
    { hide: 'slope' },
  ),
  light(['points', 'slope'], ['Questa linea l\'ha prevista la teoria, senza guardare i punti: passa in mezzo alla nuvola.', 'This line was predicted by the theory, without looking at the points: it runs through the middle of the cloud.']),
  so((c) => {
    if (rises(c)) return ['Qui sì: i punteggi alti sono i più rari e lontani dagli altri. Chi ne trova qualcuno in più alza insieme la media e la dispersione.', 'Here they do: high scores are the rarest and furthest from the others. Those who get a few more of them raise both the average and the spread.'];
    return falls(c) ? ['Qui è il contrario: sono i punteggi bassi i più rari e lontani dagli altri. Chi ne trova qualcuno in più abbassa la media e alza la dispersione.', 'Here it is the opposite: low scores are the rarest and furthest from the others. Those who get a few more of them lower the average and raise the spread.'] : ['Qui no: punteggi alti e bassi sono distribuiti allo stesso modo intorno al centro, e nessuno dei due tira da una parte.', 'Here they do not: high and low scores are arranged in the same way around the centre, and neither pulls to one side.'];
  }),
);

const SURE = 0.99;
const promised = (c) => c.F.hundred(1 - c.data.level);
/** How many of the hundred are wrong, in words. */
function howMany({ data: { misses }, F }) {
  if (misses === 0) return ['non sbaglia nessuno', 'nobody is wrong'];
  return misses === 1 ? ['sbaglia 1 hacker su 100', '1 hacker out of 100 is wrong'] : [`sbagliano ${F.int(misses)} hacker su 100`, `${F.int(misses)} hackers out of 100 are wrong`];
}
/** Where the rows that miss the true value are: each at its estimate, the first row at the top. */
const wrongOnes = ({ data }) => data.rows.map((r, i) => ({ x: Math.min(data.x1, Math.max(data.x0, r.est)), y: data.rows.length - i - 0.5, ok: r.ok })).filter((r) => !r.ok);
const intervals = guide(
  ['Quanti intervalli su 100 sbagliano?', 'How many intervals out of 100 are wrong?'],
  look((c) => [`Cento hacker, ognuno con ${c.F.int(c.data.n)} punteggi. Ogni riga è la risposta di uno: "il valore vero sta fra qui e qui".`, `A hundred hackers, each with ${c.F.int(c.data.n)} scores. Each row is the answer of one: "the true value is between here and here".`], { x: ['i valori possibili', 'the possible values'], y: ['gli hacker', 'the hackers'] }),
  light('truth', ['La linea verticale è il valore vero. Nessun hacker lo conosce: qui lo vediamo solo noi.', 'The vertical line is the true value. No hacker knows it: here only we can see it.']),
  find(wrongOnes, {
    when: (c) => c.data.misses > 0,
    quiet: true,
    text: ['Trovate una riga che non tocca la linea verticale: passateci sopra, o toccatela.', 'Find a row that does not touch the vertical line: move over it, or tap it.'],
    after: (c) => {
      const [it, en] = howMany(c);
      return [`Questo hacker sbaglia. In tutto ${it}; la promessa era circa ${promised(c)}.`, `This hacker is wrong. In all, ${en}; the promise was about ${promised(c)}.`];
    },
  }),
  pick(
    ['Con gli stessi dati, come si fa a sbagliare di meno?', 'With the same data, how can one be wrong less often?'],
    [
      [['Con intervalli più larghi', 'With wider intervals'], true, ['Però chi risponde "fra 0 e 10" ha sempre ragione, e non dice niente.', 'But whoever answers "between 0 and 10" is always right, and says nothing.']],
      [['Con intervalli più stretti', 'With narrower intervals'], false, ['Più un intervallo è stretto, più è facile che manchi il valore vero.', 'The narrower an interval, the more easily it misses the true value.']],
    ],
  ),
  move('intervals-level', (p, c) => c.data.level >= SURE, (c) => [`Provate: scegliete il livello ${c.F.int(100 * SURE)}%.`, `Try it: choose the ${c.F.int(100 * SURE)}% level.`], {
    when: (c) => c.data.level < SURE,
    after: (c) => {
      const [it, en] = howMany(c);
      return [`Ora ${it}, ma le righe sono più lunghe: per essere più sicuri si dice qualcosa di meno preciso.`, `Now ${en}, but the rows are longer: to be surer one says something less precise.`];
    },
  }),
  so(['Circa quanti ne annuncia il livello: 5 su 100 al 95%, 1 su 100 al 99%. Con pochissimi dati possono essere di più. E nessuno può sapere se il suo è fra quelli giusti.', 'About as many as the level announces: 5 out of 100 at 95%, 1 out of 100 at 99%. With very few data there may be more. And nobody can know whether theirs is among the right ones.']),
);

/** The guides by the name of their chart, 'section/figure'. */
export const GUIDES = Object.freeze({
  'tryDrag/data': far,
  'steps/chart': arriving,
  'stability/errors': sameFormula,
  'scores/hist': scores,
  'trajectories/paths': paths,
  'averages/means': averages,
  'averages/variances': twoFormulas,
  'tryBessel/averages': oneLess,
  'spread/means': spreadMeans,
  'spread/variances': spreadVariances,
  'spread/chart': spreading,
  'inference/coverage': promise,
  'inference/scatter': cloud,
  'tryIntervals/intervals': intervals,
});
