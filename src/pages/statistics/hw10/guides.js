// src/pages/statistics/hw10/guides.js
// Le guide dei grafici dell'Homework #10, per chi non conosce la statistica:
// di ogni grafico la domanda a cui risponde, e pochi passi con parole di
// tutti i giorni (il vocabolario e' in chartkit/kitSteps.js). La chiave e'
// 'sezione/grafico', la stessa di view.js, che le attacca ai blocchi. Le due
// lingue stanno una accanto all'altra, [italiano, inglese], perche' dicano la
// stessa cosa. I numeri arrivano dal grafico, dai comandi o dalla libreria:
// nessuno e' scritto a mano, e tutti seguono i cursori.
import * as hw from './homework10.js';
import { FAN, FAN_PATHS, lawsFor } from './view.js';
import { find, gap, guide, level, light, look, move, pick, sketch, so, tell, watch } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// I numeri che le guide citano
// ---------------------------------------------------------------------------

/** The last number of a list that may have gaps. */
const last = (list) => list.reduce((found, v) => (Number.isFinite(v) ? v : found), null);
const valuesOf = (c, i) => c.data.series[i].values;
/** The value of a line of the chart where the axis is worth x. */
const valueAt = (c, i, x) => valuesOf(c, i)[c.data.x.indexOf(x)];
/** A probability as a number out of 100, which needs no article before it. */
const ofHundred = (c, v) => (v > 0 && v < 0.001 ? c.F.sig(100 * v, 2) : c.F.plain(Number((100 * v).toFixed(v < 0.0995 ? 1 : 0))));
/** By how much the last doubling of the steps divides an error. */
const halved = (c, i) => valuesOf(c, i)[valuesOf(c, i).length - 2] / last(valuesOf(c, i));
/** The middle of the highest bar of a histogram. */
const peakOf = (c) => {
  const top = c.data.bars.reduce((a, b) => (b.value > a.value ? b : a));
  return (top.from + top.to) / 2;
};
/** The cell of the map with the largest probability. */
const likeliest = (c) => c.data.cells.reduce((a, b) => (b[c.params.show] > a[c.params.show] ? b : a));
/** How many times a path passes from one side to the other of a height. */
const crossings = (list, y) => list.reduce((n, v, i) => n + (i > 0 && (v > y) !== (list[i - 1] > y) ? 1 : 0), 0);

const THE_TIME = ['il tempo che passa', 'time goes by'];
const POWERS = ['Ogni riga della griglia vale 10 volte quella sotto.', 'Every line of the grid is worth 10 times the one below.'];

// ---------------------------------------------------------------------------
// 1. I due processi
// ---------------------------------------------------------------------------

const bridgePaths = guide(
  ['Tanti piccoli salti possono fare una linea continua?', 'Can many small jumps make a continuous line?'],
  look(
    ['Ogni linea è una grandezza che cambia a caso mentre il tempo passa. Parte da zero e va dove capita.', 'Each line is a quantity that changes at random while time goes by. It starts from zero and goes wherever chance takes it.'],
    { x: THE_TIME, y: ['quanto è salita o scesa', 'how far up or down it is'] },
  ),
  light('walk', (c) => [
    `Questa è una passeggiata a caso: ${c.F.int(c.params.n)} lanci di moneta, testa un passo in su, croce un passo in giù.`,
    `This one is a random walk: ${c.F.int(c.params.n)} tosses of a coin, heads one step up, tails one step down.`,
  ]),
  light('poisson', [
    'Questa conta cose che capitano a caso, come gli attacchi a un server. Sale a ogni arrivo, e fra un arrivo e l\'altro scende piano, perché qualche arrivo ce lo si aspettava.',
    'This one counts things that happen at random, such as attacks on a server. It goes up at every arrival and slides down in between, because some arrivals were expected anyway.',
  ]),
  move('n', (p) => p.n >= 1000, (c) => [`Portate i salti ad almeno ${c.F.int(1000)} e guardate che fine fanno i gradini.`, `Take the jumps to at least ${c.F.int(1000)} and see what happens to the steps.`], {
    after: ['Spariti: le due linee sono frastagliate come la terza, che di gradini non ne ha mai avuti.', 'Gone: the two lines are as jagged as the third, which never had any.'],
  }),
  so([
    'Sì. Quando i salti sono tanti e piccoli non si vede più da dove viene la linea: resta il moto browniano, il mattone dei due processi che seguono.',
    'Yes. When the jumps are many and small you can no longer tell where the line came from: what is left is Brownian motion, the building block of the two processes below.',
  ]),
);

const bridgeDistance = guide(
  ['Quanti salti servono per arrivare alla curva a campana?', 'How many jumps does the bell curve need?'],
  look(
    ['Dopo tanti salti il punto di arrivo segue la famosa curva a campana. Ogni pallino dice quanto manca: più è in basso, più le somiglia.', 'After many jumps the place of arrival follows the famous bell curve. Each dot says how far off it still is: the lower, the closer.'],
    { x: ['sempre più salti', 'more and more jumps'], y: ['quanto manca alla campana', 'how far from the bell'] },
  ),
  pick(
    ['Con 100 volte più salti, di quanto ci si avvicina?', 'With 100 times more jumps, how much closer do we get?'],
    [
      [['100 volte', '100 times'], false, (c) => [`Molto meno. Da ${c.F.int(10)} a ${c.F.int(1000)} salti la passeggiata passa da ${c.F.sig3(valueAt(c, 0, 10))} a ${c.F.sig3(valueAt(c, 0, 1000))}: circa 10 volte.`, `Much less. From ${c.F.int(10)} to ${c.F.int(1000)} jumps the walk goes from ${c.F.sig3(valueAt(c, 0, 10))} to ${c.F.sig3(valueAt(c, 0, 1000))}: about 10 times.`]],
      [['10 volte', '10 times'], true, (c) => [`Da ${c.F.int(10)} a ${c.F.int(1000)} salti la passeggiata passa da ${c.F.sig3(valueAt(c, 0, 10))} a ${c.F.sig3(valueAt(c, 0, 1000))}.`, `From ${c.F.int(10)} to ${c.F.int(1000)} jumps the walk goes from ${c.F.sig3(valueAt(c, 0, 10))} to ${c.F.sig3(valueAt(c, 0, 1000))}.`]],
      [['Per niente', 'Not at all'], false, ['Si avvicina sempre, solo che lo fa piano: seguite una delle due linee.', 'It always gets closer, only slowly: follow one of the two lines.']],
    ],
  ),
  move('n', (p) => p.n >= 250, (c) => [`Trascinate la linea verticale verso destra, fino ad almeno ${c.F.int(250)} salti.`, `Drag the vertical line to the right, to at least ${c.F.int(250)} jumps.`], {
    handle: 'n',
    after: ['I due pallini grandi scendono insieme, e nel grafico accanto i gradini diventano più fini.', 'The two large dots go down together, and in the other chart the steps get finer.'],
  }),
  so(['Dipende da quanta precisione si vuole: per sbagliare la metà ci vogliono 4 volte più salti.', 'It depends on how close you want to be: to be off by half as much you need 4 times as many jumps.']),
);

const gbmFan = guide(
  [`Dove può finire un prezzo che parte da ${hw.START}?`, `Where can a price that starts at ${hw.START} end up?`],
  look(
    ['Ogni linea sottile è un futuro possibile dello stesso prezzo: a ogni istante sale o scende di una percentuale a caso.', 'Each thin line is one possible future of the same price: at every moment it goes up or down by a random percentage.'],
    { x: THE_TIME, y: ['il prezzo', 'the price'] },
  ),
  light(`series:${FAN.band}`, ['In questa fascia stanno 90 futuri su 100. Più si guarda lontano, più è larga: del domani si sa qualcosa, del futuro lontano quasi niente.', 'This band holds 90 futures out of 100. The further ahead you look, the wider it gets: we know something about tomorrow, almost nothing about the far future.'], {
    marks: (c) => {
      const i = Math.round(0.96 * (c.data.x.length - 1));
      return [gap(c.data.x[i], ...c.data.series[FAN.band].band[i], ['90 su 100', '90 in 100'])];
    },
  }),
  light([`series:${FAN.mean}`, `series:${FAN.median}`], (c) => [
    `La linea piena è la media: alla fine vale ${c.F.num(last(valuesOf(c, FAN.mean)), 0)}. Quella tratteggiata è la strada di mezzo, con metà dei futuri sopra e metà sotto: finisce a ${c.F.num(last(valuesOf(c, FAN.median)), 0)}.`,
    `The solid line is the average: it ends at ${c.F.num(last(valuesOf(c, FAN.mean)), 0)}. The dashed one is the middle road, with half of the futures above and half below: it ends at ${c.F.num(last(valuesOf(c, FAN.median)), 0)}.`,
  ]),
  pick(
    ['Perché la media finisce più in alto della strada di mezzo?', 'Why does the average end above the middle road?'],
    [
      [['Pochi futuri altissimi la tirano su', 'A few very high futures pull it up'], true, ['Un prezzo non può scendere sotto zero, ma può salire quanto vuole: bastano pochi fortunati.', 'A price cannot fall below zero, but it can rise without limit: a few lucky ones are enough.']],
      [['Quasi tutti i futuri salgono', 'Almost every future goes up'], false, ['No: metà dei futuri sta sempre sotto la linea tratteggiata, anche quando la media sale.', 'No: half of the futures are always below the dashed line, even when the average goes up.']],
      [['È un errore del computer', 'It is a computer error'], false, ['No: i pallini, che vengono dalle simulazioni, stanno sulla linea calcolata con la formula.', 'No: the dots, which come from the simulations, lie on the line given by the formula.']],
    ],
  ),
  so((c) => {
    const [lo, hi] = c.data.series[FAN.band].band[c.data.x.length - 1].map((v) => c.F.num(v, 0));
    return [
      `Fra ${lo} e ${hi}, in 90 casi su 100. E chi guarda solo la media si illude: il futuro tipico è quello tratteggiato.`,
      `Between ${lo} and ${hi}, 90 times out of 100. And the average alone is misleading: the typical future is the dashed one.`,
    ];
  }),
);

const gbmLaw = guide(
  ['Fra tutti i futuri, quali prezzi sono i più comuni?', 'Among all the futures, which prices are the most common?'],
  look(
    ['Ogni barra raccoglie i futuri che finiscono in quel pezzetto di prezzi. Più è alta, più sono.', 'Each bar collects the futures that end in that small range of prices. The taller, the more there are.'],
    { x: ['il prezzo', 'the price'], y: ['quanti futuri', 'how many futures'] },
  ),
  find('max', {
    part: 'bars',
    text: ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'],
    after: (c) => (peakOf(c) < c.data.marker
      ? ['Sono i prezzi più comuni, e stanno più in basso della media, che è la linea tratteggiata.', 'These are the most common prices, and they lie below the average, the dashed line.']
      : ['Sono i prezzi più comuni. Con oscillazioni così piccole stanno quasi sulla media, la linea tratteggiata.', 'These are the most common prices. With swings this small they are almost on the average, the dashed line.']),
  }),
  light('curve', ['Questa curva viene da una formula, senza simulare niente. Le barre le stanno addosso: la simulazione fa quello che deve.', 'This curve comes from a formula, with nothing simulated. The bars follow it closely: the simulation does what it should.']),
  watch(['Premete Avvia e guardate i prezzi sparpagliarsi col passare del tempo.', 'Press Play and watch the prices spread out as time goes by.'], {
    after: ['La coda si allunga a destra: verso l\'alto non c\'è limite, verso il basso c\'è lo zero.', 'The tail grows to the right: there is no limit upwards, while downwards there is zero.'],
  }),
  so(['Quelli un po\' sotto la media. I prezzi altissimi sono rari, ma ci sono, e sono loro a spostare la media.', 'Those a little below the average. Very high prices are rare, but they exist, and they are what moves the average.']),
);

const ouFan = guide(
  ['E se qualcosa riporta sempre tutto al suo posto?', 'What if something always pulls things back into place?'],
  look(
    (c) => [
      `Ogni linea è una grandezza con un valore normale, come il carico di un server. Qui il valore normale è ${c.F.plain(hw.OU_DEFAULT.level)}, e si parte lontano: da ${c.F.plain(hw.OU_DEFAULT.start)}.`,
      `Each line is a quantity with a normal value, like the load of a server. Here the normal value is ${c.F.plain(hw.OU_DEFAULT.level)}, and we start far from it: from ${c.F.plain(hw.OU_DEFAULT.start)}.`,
    ],
    { x: THE_TIME, y: ['il valore', 'the value'] },
  ),
  light(`series:${FAN.median}`, ['Questo è il valore normale. Più una linea se ne allontana, più forte è la spinta che la riporta indietro, come una molla.', 'This is the normal value. The further a line moves away, the stronger the pull that brings it back, like a spring.']),
  sketch(`series:${FAN.mean}`, ['Che strada fanno, in media? Disegnatela dalla partenza in poi.', 'Which way do they go, on average? Draw it from the start onwards.'], {
    given: 0.03,
    hide: [`series:${FAN.band}`, `series:${FAN.measured}`, ...FAN_PATHS],
    after: ['Lontano dal valore normale corre, vicino rallenta: la molla tira sempre meno.', 'Far from the normal value it runs, near it it slows down: the spring pulls less and less.'],
  }),
  move('theta', (p) => p.theta >= 5, (c) => [`Ora una molla più dura: portate il richiamo ad almeno ${c.F.plain(5)}.`, `Now a stiffer spring: take the pull to at least ${c.F.plain(5)}.`], {
    after: ['Tornano subito, e la fascia intorno al valore normale si stringe.', 'They come back at once, and the band around the normal value narrows.'],
  }),
  so(['Allora niente scappa: ci si sparpaglia solo fino a un certo punto. Per questo qui si può dire quando un valore è strano.', 'Then nothing runs away: things spread out only up to a point. That is why here we can say when a value is odd.']),
);

const ouLaw = guide(
  ['Dove si ferma di solito una grandezza così?', 'Where does such a quantity usually settle?'],
  look(
    ['Ogni barra raccoglie le linee che hanno quel valore. Più è alta, più sono.', 'Each bar collects the lines with that value. The taller, the more there are.'],
    { x: ['il valore', 'the value'], y: ['quante linee', 'how many lines'] },
  ),
  find('max', {
    part: 'bars',
    text: ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'],
    after: (c) => [`I valori più comuni stanno vicino alla media, ${c.F.num(c.data.marker, 0)}.`, `The most common values are near the average, ${c.F.num(c.data.marker, 0)}.`],
  }),
  light('curve', ['La curva della formula è simmetrica, la famosa campana: qui gli scarti in su e quelli in giù capitano allo stesso modo.', 'The curve from the formula is symmetric, the famous bell: here swings up and swings down happen equally often.']),
  watch((c) => [`Premete Avvia: partono tutte da ${c.F.plain(hw.OU_DEFAULT.start)}.`, `Press Play: they all start from ${c.F.plain(hw.OU_DEFAULT.start)}.`], {
    after: (c) => (c.params.theta >= 1
      ? ['Scivolano verso il valore normale, e poi la forma non cambia più: il caso le sparpaglia, la molla le raccoglie.', 'They slide towards the normal value, and then the shape stays the same: chance spreads them, the spring gathers them.']
      : ['Con una molla così debole non fanno in tempo ad arrivare al valore normale: provate ad aumentare il richiamo.', 'With a spring this weak they do not have time to reach the normal value: try a stronger pull.']),
  }),
  so(['Intorno al suo valore normale, sempre con la stessa larghezza. Il prezzo del grafico precedente, invece, non si ferma mai.', 'Around its normal value, always with the same width. The price of the previous chart, instead, never settles.']),
);

/** Whether the variance of the process with the spring has stopped growing by the end of the chart. */
const settled = (c) => last(valuesOf(c, 1)) < 1.15 * valuesOf(c, 1)[Math.floor(valuesOf(c, 1).length / 2)];
const compareVariance = guide(
  ['Più tempo passa, meno si sa?', 'The more time goes by, the less we know?'],
  look(
    ['Qui si misura quanto sono sparpagliate le linee dei due grafici precedenti, istante per istante.', 'This measures how spread out the lines of the two previous charts are, moment by moment.'],
    { x: THE_TIME, y: ['quanto sono sparpagliate', 'how spread out they are'] },
  ),
  tell(POWERS),
  sketch('series:1', ['Questa è la linea del prezzo. Disegnate come andrà quella con la molla.', 'This is the line of the price. Draw what the one with the spring will do.'], {
    given: 0.1,
    hide: 'series:4',
    after: (c) => (settled(c)
      ? ['Sale come l\'altra, poi si ferma: la molla toglie quello che il caso aggiunge.', 'It rises like the other, then it stops: the spring takes away what chance adds.']
      : ['Sale meno dell\'altra, ma con una molla così debole non ha ancora finito di salire.', 'It rises less than the other, but with a spring this weak it has not finished rising yet.']),
  }),
  so(['Per il prezzo sì: l\'incertezza si accumula. Con una molla no: oltre un certo tempo, domani e fra un anno sono incerti uguale.', 'For the price, yes: uncertainty piles up. With a spring, no: after a while, tomorrow and next year are equally uncertain.']),
);

const compareMemory = guide(
  ['Per quanto tempo il passato conta ancora?', 'For how long does the past still matter?'],
  look(
    ['Sapere il valore di adesso aiuta a indovinare quello di dopo? In alto vuol dire molto, a zero vuol dire per niente.', 'Does knowing the value now help to guess the one later? High means a lot, zero means not at all.'],
    { x: ['quanto tempo dopo', 'how much later'], y: ['quanto aiuta', 'how much it helps'] },
  ),
  light(['series:0', 'series:2'], (c) => [`Il prezzo ricorda a lungo: alla fine del grafico il passato conta ancora ${c.F.num(last(valuesOf(c, 0)), 2)}.`, `The price remembers for long: at the end of the chart the past still counts for ${c.F.num(last(valuesOf(c, 0)), 2)}.`]),
  find('last', {
    part: 'series:1',
    text: ['E con la molla? Andate in fondo a destra: passateci sopra, o toccatelo.', 'And with the spring? Go to the far right: move over it, or tap it.'],
    after: (c) => (last(valuesOf(c, 1)) < 0.5 ? ['Il passato non conta quasi più.', 'The past hardly counts any more.'] : ['Conta ancora parecchio, perché la molla è debole: provate ad aumentare il richiamo nella sezione precedente.', 'It still counts a lot, because the spring is weak: try a stronger pull in the previous section.']),
  }),
  so(['Per il prezzo a lungo, con la molla poco: un giorno strano viene presto dimenticato.', 'For the price, long; with the spring, not much: an odd day is soon forgotten.']),
);

// --- le prove

/** What is left at the end of the push given to the process with the spring, as a share. */
const leftOver = (c) => Math.exp(-c.params.theta * (hw.HORIZON - c.params.shockAt));
const pairChart = guide(
  ['Dopo uno scossone, chi torna come prima?', 'After a shock, who goes back to normal?'],
  look(
    ['Le due linee ricevono le stesse sorprese negli stessi istanti. Cambia la regola: una è un prezzo, l\'altra ha una molla che la tira verso il suo livello.', 'The two lines get the same surprises at the same moments. Only the rule differs: one is a price, the other has a spring that pulls it to its level.'],
    { x: THE_TIME, y: ['il valore', 'the value'] },
  ),
  move('shock', (p) => p.shock !== 0, ['Date a tutte e due lo stesso scossone.', 'Give them both the same shock.'], {
    after: ['Le linee tratteggiate mostrano che cosa sarebbe successo senza.', 'The dashed lines show what would have happened without it.'],
  }),
  pick(
    (c) => (c.params.shock === 0
      ? ['Serve prima uno scossone: tornate indietro di un passo. Poi: chi ne porta ancora i segni alla fine?', 'It takes a shock first: go back one step. Then: who still shows it at the end?']
      : ['Guardate la fine del grafico: chi porta ancora i segni dello scossone?', 'Look at the end of the chart: who still shows the shock?']),
    [
      [['Solo il prezzo', 'Only the price'], (c) => leftOver(c) < 0.2, (c) => [`Alla linea con la molla resta ${ofHundred(c, leftOver(c))} su 100 dello scossone, al prezzo tutto, in proporzione.`, `The line with the spring keeps ${ofHundred(c, leftOver(c))} out of 100 of the shock, the price all of it, in proportion.`]],
      [['Tutti e due', 'Both of them'], (c) => leftOver(c) >= 0.2, (c) => [`Alla linea con la molla resta ${ofHundred(c, leftOver(c))} su 100 dello scossone, al prezzo tutto, in proporzione.`, `The line with the spring keeps ${ofHundred(c, leftOver(c))} out of 100 of the shock, the price all of it, in proportion.`]],
      [['Nessuno dei due', 'Neither'], false, ['Il prezzo sì: la sua linea e quella tratteggiata restano separate fino in fondo.', 'The price does: its line and the dashed one stay apart to the very end.']],
    ],
  ),
  so(['Chi ha la molla. Un prezzo invece riparte da dove lo scossone lo ha lasciato, e non torna più indietro da solo.', 'The one with the spring. A price, instead, starts again from where the shock left it, and does not come back by itself.']),
);

const pairNoise = guide(
  ['Le due linee hanno avuto la stessa fortuna?', 'Did the two lines have the same luck?'],
  look(
    ['Queste sono le sorprese, sommate una dopo l\'altra. Il grafico qui sopra le usa per tutte e due le linee.', 'These are the surprises, added up one after the other. The chart above uses them for both lines.'],
    { x: THE_TIME, y: ['somma delle sorprese', 'sum of the surprises'] },
  ),
  find('max', { part: 'series:0', after: ['Cercate lo stesso istante nel grafico qui sopra: ogni saltello del prezzo viene da qui, uno per uno.', 'Look for the same moment in the chart above: every little jump of the price comes from here, one by one.'] }),
  so(['Sì, identica. Se le due linee finiscono in posti diversi è solo per la regola che seguono.', 'Yes, exactly the same. If the two lines end in different places, it is only because of the rule they follow.']),
);

const pairLeft = guide(
  ['Quanto resta di uno scossone dopo un po\'?', 'How much of a shock is left after a while?'],
  look(
    ['Uno vuol dire tutto, zero vuol dire niente. La linea piatta è il prezzo: non dimentica.', 'One means all of it, zero means nothing. The flat line is the price: it does not forget.'],
    { x: ['tempo dopo lo scossone', 'time since the shock'], y: ['quanto ne resta', 'how much is left'] },
  ),
  sketch('series:1', ['Disegnate la linea di chi ha la molla: parte da uno anche lei.', 'Draw the line of the one with the spring: it starts from one too.'], {
    given: 0.04,
    after: (c) => [`Ne perde metà ogni ${c.F.num(hw.halfLife(c.params.theta), 2)} unità di tempo, sempre la stessa.`, `It loses half of it every ${c.F.num(hw.halfLife(c.params.theta), 2)} units of time, always the same.`],
  }),
  move('theta', (p) => p.theta >= 5, (c) => [`Provate una molla più dura: richiamo ad almeno ${c.F.plain(5)}.`, `Try a stiffer spring: a pull of at least ${c.F.plain(5)}.`], { after: ['Lo scossone sparisce quasi subito.', 'The shock is gone almost at once.'] }),
  so(['Con la molla si dimezza a intervalli regolari, come una medicina nel sangue. Senza, resta tutto.', 'With the spring it halves at regular intervals, like a medicine in the blood. Without it, all of it stays.']),
);

const errorChart = guide(
  ['Conviene fare i conti a passi più corti?', 'Is it worth computing with shorter steps?'],
  look(
    ['Il computer non segue il tempo con continuità: va a passi, e a ogni passo sbaglia un po\'. Più una linea è in basso, meno quel metodo sbaglia.', 'A computer does not follow time continuously: it takes steps, and errs a little at each. The lower a line, the smaller the error of that method.'],
    { x: ['sempre più passi', 'more and more steps'], y: ['quanto sbaglia', 'how large the error is'] },
  ),
  light(['series:0', 'series:3'], (c) => [`Il metodo più semplice, sul prezzo: con il doppio dei passi l'errore si divide solo per ${c.F.num(halved(c, 0), 1)}.`, `The simplest method, on the price: with twice the steps the error is divided by ${c.F.num(halved(c, 0), 1)} only.`]),
  light(['series:1', 'series:4'], (c) => [`Lo stesso metodo con una correzione in più: con il doppio dei passi l'errore si divide per ${c.F.num(halved(c, 1), 1)}.`, `The same method with one more correction: with twice the steps the error is divided by ${c.F.num(halved(c, 1), 1)}.`]),
  pick(
    ['Con il metodo semplice, per sbagliare 10 volte meno quanti passi in più servono?', 'With the simple method, how many more steps for an error 10 times smaller?'],
    [
      [['10 volte', '10 times'], false, ['Non bastano: 10 volte i passi riducono l\'errore di circa 3 volte. Ne servono 100 volte tanti.', 'Not enough: 10 times the steps make the error about 3 times smaller. It takes 100 times as many.']],
      [['100 volte', '100 times'], true, ['È il prezzo di un metodo semplice. Con la correzione ne bastano circa 10 volte tanti.', 'That is the price of a simple method. With the correction about 10 times as many are enough.']],
    ],
  ),
  so(['Sì, ma conviene di più un metodo migliore: a parità di passi sbaglia molto meno.', 'Yes, but a better method pays more: with the same steps its error is much smaller.']),
);

const tooLong = (p) => p.process === 'ou' && (p.theta * hw.HORIZON) / p.steps > 2;
const eulerChart = guide(
  ['Quanto corti devono essere i passi?', 'How short do the steps have to be?'],
  look(
    ['La linea sottile è quella giusta. L\'altra la insegue a passi: a ogni pallino guarda dove andare, poi tira dritto fino al successivo.', 'The thin line is the right one. The other chases it in steps: at each dot it looks where to go, then goes straight until the next.'],
    { x: THE_TIME, y: ['il valore', 'the value'] },
  ),
  move('steps', (p) => p.steps >= 64, (c) => [`Aumentate i passi, almeno fino a ${c.F.int(64)}.`, `Increase the steps, to at least ${c.F.int(64)}.`], { after: ['Le due linee quasi si sovrappongono.', 'The two lines almost coincide.'] }),
  move('steps', (p) => p.steps <= 4, (c) => [`Ora pochissimi: ${c.F.int(4)} o meno.`, `Now very few: ${c.F.int(4)} or fewer.`], {
    after: (c) => (tooLong(c.params)
      ? ['Ogni passo scavalca il livello e finisce più lontano di prima: il conto impazzisce.', 'Every step jumps over the level and lands further away than before: the computation goes wild.']
      : ['L\'inseguitore taglia le curve e arriva da un\'altra parte.', 'The chaser cuts the corners and ends up somewhere else.']),
  }),
  so(['Abbastanza corti da non scavalcare il bersaglio: più la molla è dura, più devono essere corti.', 'Short enough not to overshoot the target: the stiffer the spring, the shorter they must be.']),
);

// --- riconoscere il processo

const nullChart = guide(
  ['Quanto deve essere strano un risultato per crederci?', 'How odd must a result be before we believe it?'],
  look(
    (c) => [
      `Si prendono ${c.F.int(c.data.total)} linee che di sicuro non hanno nessuna molla, e a ognuna si dà un voto: più è a sinistra, più sembra che la molla ci sia.`,
      `Take ${c.F.int(c.data.total)} lines that certainly have no spring, and give each a score: the further left, the more it looks as if there were one.`,
    ],
    { x: ['il voto della linea', 'the score of the line'], y: ['quante linee', 'how many lines'] },
  ),
  light('fisher', ['Verrebbe spontaneo usare la curva a campana. Ma le barre vere stanno molto più a sinistra: qui la campana inganna.', 'The bell curve would be the natural choice. But the true bars lie much further left: here the bell misleads.']),
  light('marker', (c) => [
    `Solo ${ofHundred(c, hw.SIGNIFICANCE)} linee su 100 finiscono per puro caso a sinistra di ${c.F.num(c.data.marker, 2)}. Da lì in poi si dice: qui la molla c'è.`,
    `Only ${ofHundred(c, hw.SIGNIFICANCE)} lines out of 100 land left of ${c.F.num(c.data.marker, 2)} by pure chance. From there on we say: here there is a spring.`,
  ]),
  pick(
    (c) => [`Fidandosi della campana la soglia sarebbe ${c.F.num(hw.normalQuantile(hw.SIGNIFICANCE), 2)}. Quante volte si vedrebbe una molla che non c'è?`, `Trusting the bell, the threshold would be ${c.F.num(hw.normalQuantile(hw.SIGNIFICANCE), 2)}. How often would we see a spring that is not there?`],
    [
      [['5 volte su 100', '5 times in 100'], false, ['È quello che la campana promette, ma non è quello che succede: guardate quante barre stanno a sinistra di quella soglia.', 'That is what the bell promises, not what happens: see how many bars lie left of that threshold.']],
      [['Quasi una volta su due', 'Almost one time in two'], true, ['Con la soglia sbagliata il test non varrebbe quasi niente.', 'With the wrong threshold the test would be worth almost nothing.']],
    ],
  ),
  so(['Più strano di quello che il caso fa quasi sempre. E per sapere che cosa fa il caso, qui lo si è simulato.', 'Odder than what chance does almost always. And to know what chance does, here we simulated it.']),
);

const powerChart = guide(
  ['Quanto a lungo bisogna guardare per accorgersene?', 'How long must we watch before we notice?'],
  look(
    ['Qui la molla c\'è davvero. Ogni pallino dice quante volte il test se ne accorge.', 'Here the spring is really there. Each dot says how often the test notices it.'],
    { x: ['si guarda sempre più a lungo', 'watching longer and longer'], y: ['quante volte se ne accorge', 'how often it notices'] },
  ),
  sketch('series:1', ['Disegnate quante volte, secondo voi, se ne accorge guardando sempre più a lungo.', 'Draw how often you think it notices, watching longer and longer.'], {
    hide: 'series:0',
    after: ['All\'inizio quasi mai, poi quasi sempre: in mezzo c\'è una salita ripida.', 'Almost never at first, then almost always: in between there is a steep climb.'],
  }),
  pick(
    (c) => [`Stessa durata, ma ${c.F.int(hw.POWER_POINTS[1])} misure invece di ${c.F.int(hw.POWER_POINTS[0])}: aiuta?`, `The same time, but ${c.F.int(hw.POWER_POINTS[1])} measures instead of ${c.F.int(hw.POWER_POINTS[0])}: does it help?`],
    [
      [['Moltissimo', 'A lot'], false, ['No: le due linee quasi coincidono.', 'No: the two lines almost coincide.']],
      [['Quasi per niente', 'Hardly at all'], true, ['Conta per quanto tempo si guarda, non quante volte.', 'What counts is how long you watch, not how many times.']],
    ],
  ),
  so(['Abbastanza da vedere la linea andarsene e tornare parecchie volte. Guardare più spesso non basta.', 'Long enough to see the line leave and come back several times. Looking more often is not enough.']),
);

const middleOf = (c) => (Math.min(...valuesOf(c, 0)) + Math.max(...valuesOf(c, 0))) / 2;
const quizChart = guide(
  ['Questa linea ha una molla o va per conto suo?', 'Does this line have a spring, or does it wander?'],
  look(
    ['Una linea sola, nata da una delle due regole. Tocca a voi dire quale.', 'A single line, born from one of the two rules. It is up to you to say which.'],
    { x: THE_TIME, y: ['il valore', 'the value'] },
  ),
  tell((c) => [
    `Un trucco: guardate la riga a metà altezza. Chi ha la molla la attraversa di continuo, chi non ce l'ha resta a lungo da una parte. Questa la attraversa ${c.F.int(crossings(valuesOf(c, 0), middleOf(c)))} volte.`,
    `A trick: look at the line halfway up. With a spring the path crosses it all the time, without one it stays on one side for long. This one crosses it ${c.F.int(crossings(valuesOf(c, 0), middleOf(c)))} times.`,
  ], { marks: (c) => [level(middleOf(c))] }),
  move(null, (p) => !!p.guesses && hw.quizAnswer(p) !== null, ['Scegliete con i pulsanti sotto il grafico: Ornstein-Uhlenbeck è quello con la molla.', 'Choose with the buttons below the chart: Ornstein-Uhlenbeck is the one with the spring.'], {
    after: (c) => (hw.quizPath(c.params).truth === 'ou' ? ['La molla c\'era.', 'There was a spring.'] : ['Nessuna molla: andava per conto suo.', 'No spring: it was wandering.']),
  }),
  so(['A occhio ci si sbaglia facilmente: anche una linea senza molla ogni tanto sembra tornare. Per questo serve un test.', 'The eye is easily fooled: even a line with no spring sometimes seems to come back. That is why we need a test.']),
);

const isScans = (c) => c.params.series === 'scans';
const seriesChart = guide(
  ['E nella realtà, quale delle due regole vale?', 'And in the real world, which of the two rules holds?'],
  look(
    (c) => (isScans(c)
      ? ['Due anni, giorno per giorno: quanti indirizzi hanno bussato alla porta SSH di una rete di sensori.', 'Two years, day by day: how many addresses knocked on the SSH port of a network of sensors.']
      : ['Due anni, giorno per giorno: quanti dollari valeva un ether.', 'Two years, day by day: how many dollars an ether was worth.']),
    { x: ['due anni, giorno per giorno', 'two years, day by day'], y: ['quanto vale quel giorno', 'its value on that day'] },
  ),
  light('series:0', ['Se il modello fosse giusto, 95 giorni su 100 starebbero in questa fascia.', 'If the model were right, 95 days out of 100 would be in this band.']),
  move('series', (p) => p.series === 'ether', ['Passate al prezzo di Ethereum.', 'Switch to the price of Ethereum.'], {
    after: ['Qui nessuna molla si vede: la linea se ne va da una parte e ci resta per mesi.', 'No spring to be seen here: the line drifts to one side and stays there for months.'],
  }),
  so(['Le scansioni hanno una molla: dopo un giorno strano tornano presto al solito livello. Il prezzo no, o almeno in due anni non si vede.', 'The scans have a spring: after an odd day they soon return to the usual level. The price does not, or at least two years do not show it.']),
);

/** The bar with something in it that lies furthest from the middle, and once in how many years the normal law would give a day like it or worse. */
const farthest = (c) => c.data.bars.reduce((best, b, i) => (b.count > 0 && (best < 0 || Math.abs(b.from + b.to) > Math.abs(c.data.bars[best].from + c.data.bars[best].to)) ? i : best), -1);
const yearsApart = (c) => {
  const b = c.data.bars[farthest(c)];
  return 1 / (2 * hw.normalSf(Math.min(Math.abs(b.from), Math.abs(b.to))) * 365.25);
};
const residualsChart = guide(
  ['Il modello si aspetta anche i giorni eccezionali?', 'Does the model expect exceptional days too?'],
  look(
    ['Ogni giorno il modello prevede il successivo. Qui si contano i suoi errori: in mezzo i piccoli, ai lati i grossi.', 'Every day the model predicts the next. Here are its errors: the small ones in the middle, the large ones at the sides.'],
    { x: ['quanto ha sbagliato', 'how wrong it was'], y: ['quanti giorni', 'how many days'] },
  ),
  light('curve', ['Se il modello fosse giusto le barre seguirebbero questa curva.', 'If the model were right the bars would follow this curve.']),
  find((c) => ({ index: farthest(c) }), {
    text: ['Trovate la barra più lontana dal centro: è piccolissima, cercatela ai due estremi.', 'Find the bar furthest from the middle: it is tiny, look at the two ends.'],
    after: (c) => [`Secondo la curva un giorno così capita una volta ogni ${c.F.int(Math.max(1, yearsApart(c)))} anni.`, `According to the curve a day like this happens once every ${c.F.int(Math.max(1, yearsApart(c)))} years.`],
  }),
  so(['No: nella realtà i giorni estremi sono molto più frequenti di quanto il modello creda. Va bene per i giorni normali.', 'No: in reality extreme days are far more frequent than the model believes. It is fine for ordinary days.']),
);

// ---------------------------------------------------------------------------
// 2. Dalla multinomiale alla Poisson
// ---------------------------------------------------------------------------

const COUNTS = { x: ['eventi del primo tipo', 'events of the first type'], y: ['eventi del secondo tipo', 'events of the second type'] };
const mapDifference = guide(
  ['La formula semplice può sostituire quella vera?', 'Can the simple formula stand in for the true one?'],
  look(
    (c) => [
      `Si fanno ${c.F.int(c.params.n)} prove, e ognuna può dare un evento di due tipi oppure niente. Ogni casella è un risultato possibile.`,
      `Make ${c.F.int(c.params.n)} trials, each of which gives an event of one of two types, or nothing. Each cell is a possible outcome.`,
    ],
    COUNTS,
  ),
  light('more', ['Più il colore è pieno, meno le due formule sono d\'accordo. Su queste caselle la formula vera dà più probabilità di quella semplice.', 'The fuller the colour, the less the two formulas agree. On these cells the true one gives more probability than the simple one.']),
  light('less', ['Su queste ne dà di meno: sono i risultati con tanti eventi, che con poche prove non ci stanno.', 'On these it gives less: they are the outcomes with many events, which do not fit in a few trials.']),
  move('n', (p) => p.n >= 100, (c) => [`Aumentate le prove, almeno fino a ${c.F.int(100)}.`, `Increase the trials, to at least ${c.F.int(100)}.`], { after: ['La mappa si svuota: le due formule dicono quasi la stessa cosa.', 'The map fades out: the two formulas say almost the same.'] }),
  so(['Sì, quando le prove sono tante e gli eventi rari: basta la formula di Poisson, una per ogni tipo di evento.', 'Yes, when the trials are many and the events rare: Poisson\'s formula is enough, one for each type of event.']),
);

const mapProbability = guide(
  ['Quali risultati sono i più probabili?', 'Which outcomes are the most likely?'],
  look(['Ogni casella è un risultato possibile: quanti eventi del primo tipo e quanti del secondo. Più è colorata, più è probabile.', 'Each cell is a possible outcome: how many events of the first type and how many of the second. The stronger the colour, the more likely.'], COUNTS),
  find((c) => likeliest(c), {
    text: ['Trovate la casella più colorata: passateci sopra, o toccatela.', 'Find the cell with the strongest colour: move over it, or tap it.'],
    after: ['Sta vicino al punto, che segna quanti eventi ci si aspetta in media.', 'It lies near the point, which marks how many events we expect on average.'],
  }),
  tell(['Ora trascinate il punto da un\'altra parte: la macchia di colore lo segue.', 'Now drag the point somewhere else: the patch of colour follows it.'], { light: 'mean' }),
  so(['Quelli vicini ai conteggi attesi. Più ci si allontana, più il colore svanisce.', 'Those near the expected counts. The further away, the more the colour fades.']),
);

const distancesChart = guide(
  ['Quanto si sbaglia usando la formula semplice?', 'How far off is the simple formula?'],
  look(
    ['Quanto sono diverse le due formule, con sempre più prove. In basso vuol dire quasi uguali.', 'How different the two formulas are, with more and more trials. Low means almost equal.'],
    { x: ['sempre più prove', 'more and more trials'], y: ['quanto sono diverse', 'how different they are'] },
  ),
  pick(
    ['Con 10 volte più prove, quanto si riduce l\'errore?', 'With 10 times more trials, how much smaller is the error?'],
    [
      [['Circa 10 volte', 'About 10 times'], true, (c) => [`Da ${c.F.int(1000)} a ${c.F.int(10000)} prove passa da ${c.F.sig3(valueAt(c, 0, 1000))} a ${c.F.sig3(valueAt(c, 0, 10000))}.`, `From ${c.F.int(1000)} to ${c.F.int(10000)} trials it goes from ${c.F.sig3(valueAt(c, 0, 1000))} to ${c.F.sig3(valueAt(c, 0, 10000))}.`]],
      [['Circa 3 volte', 'About 3 times'], false, (c) => [`Di più: da ${c.F.int(1000)} a ${c.F.int(10000)} prove passa da ${c.F.sig3(valueAt(c, 0, 1000))} a ${c.F.sig3(valueAt(c, 0, 10000))}, circa 10 volte.`, `More: from ${c.F.int(1000)} to ${c.F.int(10000)} trials it goes from ${c.F.sig3(valueAt(c, 0, 1000))} to ${c.F.sig3(valueAt(c, 0, 10000))}, about 10 times.`]],
    ],
  ),
  light(['series:2', 'series:3'], ['Queste due linee sono garanzie: l\'errore vero non le supera mai. Sono più alte del necessario, ma si calcolano in un attimo.', 'These two lines are guarantees: the true error never goes above them. They are higher than needed, but they take a moment to compute.']),
  so(['Poco, e sempre meno: l\'errore scende allo stesso ritmo con cui crescono le prove.', 'Little, and less and less: the error falls as fast as the trials grow.']),
);

// ---------------------------------------------------------------------------
// 3. Le disuguaglianze
// ---------------------------------------------------------------------------

const isMarkov = (c) => c.params.inequality === 'markov';
const massesChart = guide(
  ['Quanta probabilità può stare oltre una soglia?', 'How much probability can lie beyond a threshold?'],
  look(
    ['Ogni barra dice quanto è probabile un numero. Tutte insieme fanno 1.', 'Each bar says how likely a number is. All together they make 1.'],
    { x: ['il numero che esce', 'the number that comes up'], y: ['quanto è probabile', 'how likely it is'] },
  ),
  light(['beyond', 'threshold'], (c) => {
    const f = hw.massFacts(c.params);
    return isMarkov(c)
      ? [`Queste barre stanno dalla soglia in su. Insieme valgono ${c.F.num(f.exact, 3)}.`, `These bars are at the threshold or above it. Together they are worth ${c.F.num(f.exact, 3)}.`]
      : [`Queste barre stanno lontano dalla media, da una parte o dall'altra. Insieme valgono ${c.F.num(f.exact, 3)}.`, `These bars are far from the average, on one side or the other. Together they are worth ${c.F.num(f.exact, 3)}.`];
  }),
  move(null, (p) => (p.inequality === 'markov' ? p.a >= 8 : p.eps >= 5), (c) => [`Trascinate verso destra il punto sull'asse${isMarkov(c) ? `, almeno fino a ${c.F.plain(8)}` : ''}.`, `Drag the point on the axis to the right${isMarkov(c) ? `, at least to ${c.F.plain(8)}` : ''}.`], {
    after: (c) => {
      const f = hw.massFacts(c.params);
      return [`Ora oltre la soglia c'è ${c.F.num(f.exact, 3)}, e la garanzia è scesa a ${c.F.num(Math.min(1, f.bound), 3)}.`, `Now ${c.F.num(f.exact, 3)} lies beyond the threshold, and the guarantee has dropped to ${c.F.num(Math.min(1, f.bound), 3)}.`];
    },
  }),
  so((c) => {
    const f = hw.massFacts(c.params);
    return isMarkov(c)
      ? [`Mai più della media divisa per la soglia, qui ${c.F.num(Math.min(1, f.bound), 3)}. Vale qualunque forma abbiano le barre: provate a cambiarle.`, `Never more than the average divided by the threshold, here ${c.F.num(Math.min(1, f.bound), 3)}. It holds whatever the shape of the bars: try to change them.`]
      : [`Mai più di ${c.F.num(Math.min(1, f.bound), 3)}: lo garantiscono la media e quanto le barre sono sparpagliate, qualunque forma abbiano.`, `Never more than ${c.F.num(Math.min(1, f.bound), 3)}: the average and the spread of the bars guarantee it, whatever their shape.`];
  }),
);

/** The same picture for the box of 3.3 and for the continuous laws of 3.4: the area under the curve and the rectangle inside it. `factsOf(c)` gives its numbers, `ask` the question. */
const areaChart = (factsOf, ask) => {
  const markov = (c) => factsOf(c).inequality === 'markov';
  return guide(
    ask,
    look(
      (c) => (markov(c)
        ? ['La curva dice quanto è probabile arrivare almeno a una certa soglia. Parte da 1 e scende.', 'The curve says how likely it is to reach at least a certain threshold. It starts from 1 and goes down.']
        : ['La curva dice quanto è probabile allontanarsi dalla media almeno di un tanto (qui al quadrato). Parte da 1 e scende.', 'The curve says how likely it is to be at least so far from the average (here squared). It starts from 1 and goes down.']),
      { x: ['soglia sempre più alta', 'a higher and higher threshold'], y: ['probabilità di arrivarci', 'probability of reaching it'] },
    ),
    light('area', (c) => {
      const area = c.F.num(factsOf(c).area, 2);
      return markov(c)
        ? [`Tutta l'area sotto la curva vale ${area}: è proprio la media.`, `The whole area under the curve is ${area}: exactly the average.`]
        : [`Tutta l'area sotto la curva vale ${area}: è la varianza, cioè quanto i valori sono sparpagliati.`, `The whole area under the curve is ${area}: it is the variance, that is how spread out the values are.`];
    }),
    light('rectangle', (c) => {
      const f = factsOf(c);
      return [`Questo rettangolo è largo quanto la soglia e alto quanto la probabilità di superarla: la sua area è ${c.F.num(f.level * f.exact, 2)}.`, `This rectangle is as wide as the threshold and as tall as the probability of passing it: its area is ${c.F.num(f.level * f.exact, 2)}.`];
    }),
    pick(
      ['Può il rettangolo avere più area della curva?', 'Can the rectangle have more area than the curve?'],
      [
        [['Sì, con una soglia giusta', 'Yes, with the right threshold'], false, ['No: provate a spostare la soglia. Il rettangolo tocca la curva solo con l\'angolo, e il resto le sta sotto.', 'No: try to move the threshold. The rectangle touches the curve only with its corner, and the rest lies below it.']],
        [['No, ci sta sempre dentro', 'No, it always fits inside'], true, ['Tocca la curva solo con l\'angolo, e il resto le sta sotto.', 'It touches the curve only with its corner, and the rest lies below it.']],
      ],
    ),
    so((c) => (markov(c)
      ? ['Perché il rettangolo sta sempre dentro l\'area: soglia per probabilità non può superare la media.', 'Because the rectangle always fits inside the area: threshold times probability cannot exceed the average.']
      : ['Perché il rettangolo sta sempre dentro l\'area: soglia per probabilità non può superare la varianza.', 'Because the rectangle always fits inside the area: threshold times probability cannot exceed the variance.'])),
  );
};

/** The share of the probability beyond the threshold, in words. */
const beyondOf = (c) => {
  const f = hw.densityFacts(c.params);
  return { exact: ofHundred(c, f.exact), bound: ofHundred(c, Math.min(1, f.bound)), markov: f.inequality === 'markov' };
};
const densityChart = guide(
  ['Quanto è raro finire oltre la soglia?', 'How rare is it to land beyond the threshold?'],
  look(
    ['Dove la curva è alta i valori sono comuni, dove è bassa sono rari. La probabilità è l\'area sotto la curva, e tutta insieme fa 1.', 'Where the curve is high the values are common, where it is low they are rare. Probability is the area under the curve, and all of it makes 1.'],
    { x: ['il valore che esce', 'the value that comes up'], y: ['quanto è comune', 'how common it is'] },
  ),
  light('tail', (c) => {
    const { exact, markov } = beyondOf(c);
    return markov
      ? [`La parte colorata è oltre la soglia: ${exact} su 100.`, `The coloured part is beyond the threshold: ${exact} out of 100.`]
      : [`La parte colorata è lontana dalla media, da una parte e dall'altra: ${exact} su 100.`, `The coloured part is far from the average, on both sides: ${exact} out of 100.`];
  }),
  move((c) => (beyondOf(c).markov ? 'a' : 'k'), (p) => (hw.densityFacts(p).inequality === 'markov' ? p.a >= 4 : p.k >= 3), (c) => {
    const to = c.F.plain(beyondOf(c).markov ? 4 : 3);
    return [`Trascinate la soglia verso destra, almeno fino a ${to}.`, `Drag the threshold to the right, at least to ${to}.`];
  }, {
    handle: (c) => (beyondOf(c).markov ? 'a' : 'k'),
    after: (c) => {
      const { exact, bound } = beyondOf(c);
      return [`Ora oltre la soglia resta ${exact} su 100. La disuguaglianza, senza guardare la curva, ne garantiva al più ${bound}.`, `Now ${exact} out of 100 is left beyond it. The inequality, without looking at the curve, guaranteed at most ${bound}.`];
    },
  }),
  so(['Quasi sempre molto più raro di quanto la disuguaglianza prometta: lei deve valere per ogni curva, anche per la peggiore.', 'Almost always much rarer than the inequality promises: it has to hold for every curve, even for the worst.']),
);

const LAWS = { uniform: ['Uniforme', 'Uniform'], exponential: ['Esponenziale', 'Exponential'], lognormal: ['Lognormale', 'Lognormal'], pareto: ['Pareto', 'Pareto'], normal: ['Normale', 'Normal'] };
const tailsChart = (inequality) => {
  // the law whose true probability is the largest at the end of the chart
  const closest = (c) => lawsFor(inequality).reduce((best, key, i) => (last(valuesOf(c, i + 1)) > last(valuesOf(c, best + 1)) ? i : best), 0);
  const why = (c) => {
    const i = closest(c);
    const [bound, exact] = [last(valuesOf(c, 0)), last(valuesOf(c, i + 1))].map((v) => c.F.sig3(v));
    return [`All'ultimo valore la garanzia è ${bound}, e la più vicina è ${LAWS[lawsFor(inequality)[i]][0]} con ${exact}: ha la coda più pesante, cioè i valori estremi meno rari.`, `At the last value the guarantee is ${bound}, and the closest is ${LAWS[lawsFor(inequality)[i]][1]} with ${exact}: it has the heaviest tail, so extreme values are less rare.`];
  };
  return guide(
    ['La garanzia è molto più larga della realtà?', 'Is the guarantee much looser than reality?'],
    look(
      ['La linea spessa è la garanzia: la probabilità vera non la supera mai. Le altre sono le probabilità vere di leggi diverse.', 'The thick line is the guarantee: the true probability never goes above it. The others are the true probabilities of different laws.'],
      { x: ['soglia sempre più lontana', 'a threshold further and further'], y: ['probabilità di superarla', 'probability of passing it'] },
    ),
    tell([`${POWERS[0]} Anche una distanza piccola sul disegno, quindi, è grande davvero.`, `${POWERS[1]} So even a small distance on the drawing is a large one.`]),
    pick(
      ['Guardate in fondo a destra: quale legge resta più vicina alla garanzia?', 'Look at the far right: which law stays closest to the guarantee?'],
      lawsFor(inequality).map((key, i) => [LAWS[key], (c) => closest(c) === i, why]),
    ),
    so(['Quasi sempre sì: è il prezzo di una promessa che vale per tutte le leggi, senza sapere quale si ha davanti.', 'Almost always, yes: that is the price of a promise that holds for every law, without knowing which one we have.']),
  );
};

const THREE = 3;
const boundsChart = guide(
  ['Sapere di più permette di promettere di più?', 'Does knowing more let us promise more?'],
  look(
    ['Ogni linea continua è una promessa: "oltre questa distanza dalla media, non più di tanto". Più è in basso, più è utile.', 'Each solid line is a promise: "beyond this distance from the average, no more than this much". The lower, the more useful.'],
    { x: ['sempre più lontano dalla media', 'further from the average'], y: ['probabilità di arrivarci', 'probability of getting there'] },
  ),
  light('series:0', (c) => [`Chebyshev non sa niente della forma. A ${THREE} deviazioni standard promette al più ${ofHundred(c, hw.chebyshevBound(THREE))} su 100.`, `Chebyshev knows nothing about the shape. At ${THREE} standard deviations it promises at most ${ofHundred(c, hw.chebyshevBound(THREE))} out of 100.`]),
  light('series:1', (c) => [`Se si sa che la curva ha un solo picco, si scende a ${ofHundred(c, hw.unimodalBound(THREE))}.`, `If we know that the curve has a single peak, it goes down to ${ofHundred(c, hw.unimodalBound(THREE))}.`]),
  find((c) => ({ index: c.data.x.indexOf(THREE) }), {
    text: ['Trovate il punto a 3 deviazioni standard e leggete tutti i numeri insieme.', 'Find the point at 3 standard deviations and read all the numbers together.'],
    after: (c) => [`Le linee tratteggiate sono la curva a campana vera: appena ${ofHundred(c, hw.normalTwoSided(THREE).p)} su 100.`, `The dashed lines are the true bell curve: barely ${ofHundred(c, hw.normalTwoSided(THREE).p)} out of 100.`],
  }),
  so(['Sì, e molto. Ma se quello che si credeva di sapere è falso, la promessa non vale più.', 'Yes, and by a lot. But if what we thought we knew is false, the promise no longer holds.']),
);

const ruleRow = (c, rule) => hw.alarmFacts(c.params).rows.find((r) => r.rule === rule);
const days = (c, share) => (Math.round(100 * share) === 1 ? ['1 giorno su 100', '1 day out of 100'] : [`${ofHundred(c, share)} giorni su 100`, `${ofHundred(c, share)} days out of 100`]);
const alarmChart = guide(
  ['Quando deve suonare un allarme?', 'When should an alarm go off?'],
  look(
    ['Quanti indirizzi hanno bussato, giorno per giorno. Ogni linea tratteggiata è una regola: sopra la linea, l\'allarme suona.', 'How many addresses knocked, day by day. Each dashed line is a rule: above the line, the alarm goes off.'],
    { x: ['due anni, giorno per giorno', 'two years, day by day'], y: ['indirizzi al giorno', 'addresses per day'] },
  ),
  light('series:2', (c) => {
    const t = ruleRow(c, 'markov').threshold;
    const times = c.F.num(t / hw.alarmFacts(c.params).mean, 0);
    return [`Markov conosce solo la media, e per non sbagliare mette la soglia a ${c.F.int(t)}: ${times} volte la media. Non suona quasi mai.`, `Markov knows only the average, and to be safe puts the threshold at ${c.F.int(t)}: ${times} times the average. It almost never goes off.`];
  }),
  light('series:8', (c) => {
    const [it, en] = days(c, c.params.alpha);
    return [`Questa regola guarda i giorni passati, e sceglie la soglia superata solo in ${it}: ${c.F.int(ruleRow(c, 'quantile').threshold)}.`, `This rule looks at the past days, and picks the threshold passed on only ${en}: ${c.F.int(ruleRow(c, 'quantile').threshold)}.`];
  }),
  move('alpha', (p) => p.alpha <= 0.01, (c) => [`Chiedete meno falsi allarmi: al più ${days(c, 0.01)[0]}.`, `Ask for fewer false alarms: at most ${days(c, 0.01)[1]}.`], {
    after: ['Tutte le soglie salgono: meno falsi allarmi, ma è più facile che un attacco passi inosservato.', 'All the thresholds go up: fewer false alarms, but an attack goes unnoticed more easily.'],
  }),
  so(['Dipende da quanto ci si fida che domani somigli a ieri. Chi non si fida di niente mette una soglia sicura, ma quasi inutile.', 'It depends on how much we trust tomorrow to look like yesterday. Trusting nothing gives a threshold that is safe, but almost useless.']),
);

// ---------------------------------------------------------------------------

/** The guides by the name of their chart: 'section/figure', as in view.js. */
export const GUIDES = Object.freeze({
  'bridge/paths': bridgePaths,
  'bridge/distance': bridgeDistance,
  'gbm/fan': gbmFan,
  'gbm/law': gbmLaw,
  'ou/fan': ouFan,
  'ou/law': ouLaw,
  'compare/variance': compareVariance,
  'compare/memory': compareMemory,
  'tryPair/pair': pairChart,
  'tryPair/noise': pairNoise,
  'tryPair/left': pairLeft,
  'error/errors': errorChart,
  'tryEuler/euler': eulerChart,
  'recognize/null': nullChart,
  'recognize/power': powerChart,
  'tryGuess/quiz': quizChart,
  'real/series': seriesChart,
  'real/residuals': residualsChart,
  'tryLimit/map-difference': mapDifference,
  'tryLimit/map-probability': mapProbability,
  'tryLimit/distances': distancesChart,
  'tryMasses/masses': massesChart,
  'tryMasses/survival': areaChart((c) => hw.massFacts(c.params), ['Perché quel limite non si può superare?', 'Why can that limit never be broken?']),
  'continuous/density': densityChart,
  'continuous/survival': areaChart((c) => hw.densityFacts(c.params), ['Perché la garanzia vale per ogni curva?', 'Why does the guarantee hold for every curve?']),
  'continuous/tails-markov': tailsChart('markov'),
  'continuous/tails-chebyshev': tailsChart('chebyshev'),
  'tighter/bounds': boundsChart,
  'alarm/alarm': alarmChart,
});
