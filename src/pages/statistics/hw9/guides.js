// src/pages/statistics/hw9/guides.js
// Le guide dei grafici dell'Homework #9, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, i grafici che
// tornano in ogni homework in chartkit/kitRecipes.js, quello che si legge dai
// dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma.
import * as hw from './homework9.js';
import * as view from './view.js';
import { explainedBy, heightAt, highest, last, layerOf, middleOf, sizeOf, valueAt, valuesOf } from '../chartkit/kitRead.js';
import { HIGHEST_BAR, POWERS, TALLER, THE_TIME, join, quantiles, staircase } from '../chartkit/kitRecipes.js';
import { find, guide, light, look, move, pick, sketch, so, tell, watch } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// I numeri che le guide citano
// ---------------------------------------------------------------------------

/** The process chosen at the top of the first exercise: its rate and how many arrivals it makes on average. */
const rateOf = (c) => hw.RATES[c.params.lambda];
const expectedOf = (c) => rateOf(c) * hw.HORIZONS[c.params.horizon];
/** The p-value of the largest gap between a staircase and its curve. */
const ksOf = ({ D, n }) => hw.ksTest(D, n).p;
/** Two answers, according to whether chance is enough to explain the gap. */
const ifChance = (yes, no) => (c, g) => (ksOf(g) >= 0.05 ? yes : no);

const COUNT_SO_FAR = ['quanti arrivi finora', 'how many arrivals so far'];
const THE_WAIT = ['quanto si è aspettato', 'how long the wait was'];
const HOW_MANY_WAITS = ['quante attese', 'how many waits'];
const WAITS = (what) => join(what, TALLER);

// ---------------------------------------------------------------------------
// 1. Il processo di Poisson
// ---------------------------------------------------------------------------

const path = guide(
  ['Quando arriva il prossimo?', 'When does the next one arrive?'],
  look(['La linea sale di un gradino a ogni arrivo, per esempio a ogni connessione a un server.', 'The line goes up one step at every arrival, for example at every connection to a server.'], { x: THE_TIME, y: COUNT_SO_FAR }),
  light('rug', ['I trattini in basso sono gli istanti degli arrivi. Ci sono mucchi e ci sono vuoti, e non li ha messi lì nessuno: li fa il caso.', 'The ticks at the bottom are the moments of the arrivals. There are clusters and there are gaps, and nobody put them there: chance did.']),
  light('mean', (c) => [`La linea tratteggiata è il ritmo medio: ${c.F.plain(layerOf(c, 'mean').b)} arrivi al secondo, sempre quello.`, `The dashed line is the average pace: ${c.F.plain(layerOf(c, 'mean').b)} arrivals per second, always the same.`]),
  watch(['Premete Avvia e guardate il conteggio salire accanto alla linea media.', 'Press Play and watch the count go up next to the average line.'], {
    after: (c) => [`Alla fine sono ${c.F.int(sizeOf(layerOf(c, 'arrivals')))}, e in media se ne aspettavano ${c.F.int(layerOf(c, 'mean').b * c.data.x1)}.`, `In the end there are ${c.F.int(sizeOf(layerOf(c, 'arrivals')))}, and ${c.F.int(layerOf(c, 'mean').b * c.data.x1)} were expected on average.`],
  }),
  so(['Non si può sapere: ogni istante vale l\'altro. Si conosce solo il ritmo, e su tempi lunghi il conteggio gli resta vicino.', 'There is no way to know: any moment is as good as any other. Only the pace is known, and over long times the count stays close to it.']),
);

// --- il processo dal vivo

const RUN = 'live-run';
const livePath = guide(
  ['E se lo guardassimo accadere?', 'What if we watched it happen?'],
  look(['Qui il tempo scorre davvero, un secondo dopo l\'altro, e la linea sale a ogni arrivo.', 'Here time really goes by, one second after another, and the line goes up at every arrival.'], { x: THE_TIME, y: COUNT_SO_FAR }),
  move(RUN, (p, c) => sizeOf(layerOf(c, 'arrivals')) >= 10, ['Fatelo partire e aspettate una decina di arrivi. Provate a indovinare quando arriva il prossimo.', 'Start it and wait for ten arrivals or so. Try to guess when the next one comes.'], {
    after: ['Difficile, vero? Non c\'è nessuno schema da scoprire.', 'Hard, isn\'t it? There is no pattern to discover.'],
  }),
  move('speed', (p) => view.LIVE_SPEEDS[p.speed] >= 5, ['Ora fate correre il tempo: almeno 5 volte più veloce.', 'Now let time run: at least 5 times faster.'], {
    after: ['Da lontano i mucchi e i vuoti si compensano, e il conteggio segue la linea tratteggiata.', 'From afar the clusters and the gaps even out, and the count follows the dashed line.'],
  }),
  so(['Da vicino è tutto a caso, da lontano è quasi una retta. È la stessa cosa, guardata per più tempo.', 'Up close it is all chance, from afar it is almost a straight line. It is the same thing, watched for longer.']),
);

const liveGaps = guide(
  ['Quante attese servono per vedere la regola?', 'How many waits before the rule shows?'],
  look(WAITS(['Ogni barra raccoglie le attese di quella durata, fra un arrivo e il successivo.', 'Each bar collects the waits of that length, between one arrival and the next.']), { x: THE_WAIT, y: HOW_MANY_WAITS }),
  light('curve', ['Questa è la regola: tante attese corte, poche lunghe.', 'This is the rule: many short waits, few long ones.']),
  move(RUN, (p, c) => c.data.total >= 100, ['Fatelo correre finché ha raccolto un centinaio di attese. Con la velocità al massimo si fa prima.', 'Let it run until it has collected a hundred waits or so. At full speed it takes less.'], {
    after: ['Le barre si sono sistemate lungo la curva. All\'inizio ogni arrivo le faceva saltare.', 'The bars have settled along the curve. At the start every arrival made them jump.'],
  }),
  so(['Un centinaio per intravederla, qualche migliaio per vederla bene. Con poche attese si vede solo il caso.', 'About a hundred to glimpse it, a few thousand to see it well. With few waits all you see is chance.']),
);

/** The probability of a second with no arrivals, from the dots of the chart. */
const emptySecond = (c) => layerOf({ data: { curves: c.data.dots } }, 'pmf').points[0][1];
const liveCounts = guide(
  ['Quanti arrivi in un secondo?', 'How many arrivals in one second?'],
  look(join(['Il tempo è diviso in secondi. Ogni barra raccoglie i secondi con quel numero di arrivi.', 'Time is divided into seconds. Each bar collects the seconds with that number of arrivals.'], TALLER), { x: ['arrivi in un secondo', 'arrivals in one second'], y: ['quanti secondi', 'how many seconds'] }),
  light('pmf', ['I pallini dicono che cosa aspettarsi. Li calcola la formula di Poisson, che conosce solo il ritmo.', 'The dots say what to expect. They come from Poisson\'s formula, which knows only the pace.']),
  pick(
    (c) => [`In media ne arrivano ${c.F.plain(hw.RATES[c.params['live-lambda']])} al secondo. Può passare un secondo senza nessuno?`, `On average ${c.F.plain(hw.RATES[c.params['live-lambda']])} arrive per second. Can a second go by with none?`],
    [
      [['No', 'No'], false, (c) => [`Invece succede ${c.F.often(emptySecond(c))}: guardate il pallino sopra lo zero.`, `It does happen, ${c.F.often(emptySecond(c))}: look at the dot above zero.`]],
      [['Sì', 'Yes'], true, (c) => [`Succede ${c.F.often(emptySecond(c))}: è il pallino sopra lo zero.`, `It happens ${c.F.often(emptySecond(c))}: it is the dot above zero.`]],
    ],
  ),
  so(['Di solito un numero vicino al ritmo, ogni tanto nessuno, ogni tanto il doppio. Un secondo pieno, da solo, non vuol dire un attacco.', 'Usually a number near the pace, now and then none, now and then twice as many. One busy second, alone, does not mean an attack.']),
);

// --- le attese

/** The rate of the exponential law drawn over the bars: its height at zero. */
const drawnRate = (c) => c.data.curve[0][1];
const gaps = guide(
  ['Quanto si aspetta fra un arrivo e il successivo?', 'How long is the wait between one arrival and the next?'],
  look(WAITS(['Ogni barra raccoglie le attese di quella durata.', 'Each bar collects the waits of that length.']), { x: THE_WAIT, y: HOW_MANY_WAITS }),
  find('max', { part: 'bars', text: HIGHEST_BAR, after: ['È la prima: le attese più comuni sono le più corte. Il caso ama i grappoli.', 'It is the first one: the most common waits are the shortest. Chance likes clusters.'] }),
  light('curve', (c) => [`La curva viene da una formula che conosce solo il ritmo: in media ${c.F.plain(1 / drawnRate(c))} secondi fra un arrivo e l'altro.`, `The curve comes from a formula that knows only the pace: ${c.F.plain(1 / drawnRate(c))} seconds between arrivals, on average.`]),
  pick(
    ['Quante attese sono più corte della media?', 'How many waits are shorter than the average?'],
    [
      [['Metà', 'Half of them'], false, ['Di più, circa 63 su 100: le poche lunghissime, da sole, alzano la media.', 'More, about 63 out of 100: the few very long ones, alone, raise the average.']],
      [['Circa 63 su 100', 'About 63 out of 100'], true, ['Quasi due su tre. Le poche lunghissime, da sole, alzano la media.', 'Almost two in three. The few very long ones, alone, raise the average.']],
      [['Circa 90 su 100', 'About 90 out of 100'], false, ['Meno, circa 63 su 100: guardate quante barre stanno a destra della media.', 'Fewer, about 63 out of 100: see how many bars lie to the right of the average.']],
    ],
  ),
  so((c) => [
    `Di solito poco: metà delle volte meno di ${c.F.sig(Math.LN2 / drawnRate(c), 2)} secondi. Ma una volta su 100 più di ${c.F.sig(Math.log(100) / drawnRate(c), 2)}, senza che ci sia un motivo.`,
    `Usually not long: half of the time less than ${c.F.sig(Math.LN2 / drawnRate(c), 2)} seconds. But once in 100 more than ${c.F.sig(Math.log(100) / drawnRate(c), 2)}, for no reason at all.`,
  ]),
);

const gapsStairs = staircase({
  ask: ['Le attese seguono davvero la formula?', 'Do the waits really follow the formula?'],
  what: ['Si mettono in fila tutte le attese, dalla più corta alla più lunga.', 'Line up all the waits, from the shortest to the longest.'],
  x: THE_WAIT,
  test: ksOf,
  answer: ifChance(
    ['Sì: differenze così le fa il caso da solo. Se fossero state molto più grandi, la formula sarebbe stata quella sbagliata.', 'Yes: chance alone makes differences like these. Had they been much larger, the formula would have been the wrong one.'],
    ['Qui la differenza è un po\' troppo grande per il solo caso. Ma capita 5 volte su 100 anche quando la formula è giusta: provate con un altro percorso.', 'Here the difference is a little too large for chance alone. But it happens 5 times in 100 even when the formula is right: try another path.'],
  ),
});

const gapsQuantiles = quantiles({
  ask: ['Tornano anche le attese più lunghe?', 'Do the longest waits fit too?'],
  what: ['Ogni punto è un\'attesa, dalla più corta alla più lunga.', 'Each point is a wait, from the shortest to the longest.'],
  x: ['quanto doveva durare', 'how long it should be'],
  y: ['quanto è durata', 'how long it was'],
  last: (c, p) => [`La più lunga doveva durare ${c.F.sig(p.x, 3)} secondi ed è durata ${c.F.sig(p.y, 3)}. Per una sola attesa, il caso può fare molto.`, `The longest should have lasted ${c.F.sig(p.x, 3)} seconds and lasted ${c.F.sig(p.y, 3)}. On a single wait chance can do a lot.`],
  answer: ['Quasi: i punti restano sulla linea, tranne gli ultimi. Le attese lunghissime sono poche, e di poche non ci si può fidare.', 'Almost: the points stay on the line, except the last few. Very long waits are rare, and a handful of them cannot be trusted.'],
});

const memory = guide(
  ['Dopo un lungo silenzio, un arrivo è "in ritardo"?', 'After a long silence, is an arrival "overdue"?'],
  look(['Si parte da tutte le attese e si guarda quante durano ancora. Più passa il tempo, meno ne restano.', 'Start with all the waits and see how many are still going on. The more time goes by, the fewer are left.'], { x: ['ancora quanto si aspetta', 'how much longer the wait is'], y: ['quante durano ancora', 'how many are still going on'] }),
  light('series:0', ['Questa linea prende tutte le attese, dal loro inizio.', 'This line takes all the waits, from their beginning.']),
  pick(
    ['Adesso si prende solo chi ha già aspettato a lungo. Come sarà la sua linea?', 'Now take only those who have already waited for long. What will their line be like?'],
    [
      [['Più bassa: ormai manca poco', 'Lower: it cannot be long now'], false, ['È quello che verrebbe da pensare. Invece le linee sono quasi la stessa: aver già aspettato non conta niente.', 'It is what one would think. Instead the lines are almost the same: having waited already counts for nothing.']],
      [['La stessa di prima', 'The same as before'], true, ['Le linee sono quasi una sopra l\'altra: aver già aspettato non conta niente.', 'The lines lie almost on top of each other: having waited already counts for nothing.']],
      [['Più alta: si aspetta di più', 'Higher: the wait gets longer'], false, ['Né più alta né più bassa: le linee sono quasi la stessa. Aver già aspettato non conta niente.', 'Neither higher nor lower: the lines are almost the same. Having waited already counts for nothing.']],
    ],
    { hide: ['series:1', 'series:2', 'series:3', 'series:4'] },
  ),
  so(['Mai. Questi arrivi non hanno memoria: dopo un\'ora di silenzio, il prossimo è lontano esattamente quanto lo era all\'inizio.', 'Never. These arrivals have no memory: after an hour of silence, the next one is exactly as far away as it was at the start.']),
);

// --- l'arrivo numero k

const orderOf = (c) => c.params.order;
const arrivalHist = guide(
  (c) => [`Quanto si aspetta per avere ${c.F.int(orderOf(c))} arrivi?`, `How long is the wait for ${c.F.int(orderOf(c))} arrivals?`],
  look((c) => [`Si fa partire il cronometro e lo si ferma dopo ${c.F.int(orderOf(c))} arrivi, e si rifà tutto ${c.F.int(c.data.total)} volte. Ogni barra raccoglie le prove che sono durate così.`, `Start the clock, stop it after ${c.F.int(orderOf(c))} arrivals, and do it all ${c.F.int(c.data.total)} times. Each bar collects the runs that took that long.`], { x: ['quanto c\'è voluto', 'how long it took'], y: ['quante prove', 'how many runs'] }),
  find('max', { part: 'bars', text: HIGHEST_BAR, after: (c) => (orderOf(c) > 1 ? ['Non è più la prima: perché le attese siano tutte corte ci vuole troppa fortuna.', 'It is no longer the first one: it would take too much luck for all the waits to be short.'] : ['Con un arrivo solo vince ancora la prima: le attese corte sono le più comuni.', 'With a single arrival the first one still wins: short waits are the most common.']) }),
  move('order', (p) => p.order >= 20, ['Aspettate almeno 20 arrivi.', 'Wait for at least 20 arrivals.'], {
    after: ['Le barre fanno una campana, come quella tratteggiata: sommando tante attese, i capricci di ognuna si compensano.', 'The bars make a bell, like the dashed one: adding up many waits, the whims of each even out.'],
  }),
  so((c) => [`In media ${c.F.plain(orderOf(c) / rateOf(c))} secondi: ${c.F.int(orderOf(c))} attese da ${c.F.plain(1 / rateOf(c))}. Più attese si sommano, più il totale è prevedibile.`, `On average ${c.F.plain(orderOf(c) / rateOf(c))} seconds: ${c.F.int(orderOf(c))} waits of ${c.F.plain(1 / rateOf(c))}. The more waits you add, the more predictable the total.`]),
);

const arrivalStairs = staircase({
  ask: ['Vale una formula anche per le attese sommate?', 'Is there a formula for waits added together too?'],
  what: ['Si mettono in fila tutte le prove, dalla più breve alla più lunga.', 'Line up all the runs, from the shortest to the longest.'],
  x: ['quanto c\'è voluto', 'how long it took'],
  test: ksOf,
  answer: ifChance(
    ['Sì, e si ricava da quella di un\'attesa sola. La distanza fra le due linee è quella che fa il caso.', 'Yes, and it follows from the one for a single wait. The distance between the two lines is the one chance makes.'],
    ['Sì, anche se qui la distanza è un po\' più grande di quella che fa di solito il caso. Succede 5 volte su 100.', 'Yes, even if here the distance is a little larger than the one chance usually makes. It happens 5 times in 100.'],
  ),
});

// --- quanti arrivi

const counts = guide(
  ['Rifacendo tutto, gli arrivi sono sempre tanti uguali?', 'If we did it all again, would there be as many arrivals?'],
  look((c) => [`Lo stesso esperimento, rifatto ${c.F.int(c.data.total)} volte. Ogni barra dice quante volte sono usciti tanti arrivi.`, `The same experiment, done ${c.F.int(c.data.total)} times. Each bar says how often that many arrivals came out.`], { x: ['arrivi contati', 'arrivals counted'], y: ['quante volte', 'how many times'] }),
  light('pmf', (c) => [`I pallini sono la formula di Poisson. Le basta un numero: gli arrivi che ci si aspetta in media, qui ${c.F.int(expectedOf(c))}.`, `The dots are Poisson's formula. One number is enough for it: the arrivals expected on average, here ${c.F.int(expectedOf(c))}.`]),
  pick(
    (c) => [`Di quanto ci si allontana di solito da ${c.F.int(expectedOf(c))}?`, `How far from ${c.F.int(expectedOf(c))} does one usually land?`],
    [
      [(c) => [`Di circa ${c.F.int(Math.sqrt(expectedOf(c)))}`, `By about ${c.F.int(Math.sqrt(expectedOf(c)))}`], true, ['È la radice quadrata della media. Con 100 arrivi attesi ci si allontana di 10, con 10 mila di 100.', 'It is the square root of the average. With 100 expected arrivals one is off by 10, with 10 thousand by 100.']],
      [(c) => [`Di circa ${c.F.int(expectedOf(c) / 2)}`, `By about ${c.F.int(expectedOf(c) / 2)}`], false, (c) => [`Molto meno: di circa ${c.F.int(Math.sqrt(expectedOf(c)))}, la radice quadrata della media.`, `Much less: by about ${c.F.int(Math.sqrt(expectedOf(c)))}, the square root of the average.`]],
    ],
  ),
  so((c) => {
    const [m, s] = [expectedOf(c), Math.sqrt(expectedOf(c))];
    const [lo, hi] = [Math.max(0, m - 2 * s), m + 2 * s].map((v) => c.F.int(v));
    return [`No, ma quasi sempre stanno fra ${lo} e ${hi}. Un conteggio fuori di lì merita un'occhiata.`, `No, but they almost always lie between ${lo} and ${hi}. A count outside deserves a look.`];
  }),
);

const uniformStairs = staircase({
  ask: ['Gli arrivi preferiscono qualche momento?', 'Do the arrivals prefer some moments?'],
  what: ['Si mettono in fila tutti gli istanti di arrivo, dall\'inizio alla fine.', 'Line up all the moments of arrival, from the start to the end.'],
  x: THE_TIME,
  law: ['La linea dritta è come andrebbe senza nessuna preferenza: in metà del tempo, metà degli arrivi.', 'The straight line is how it would go with no preference at all: in half of the time, half of the arrivals.'],
  test: ksOf,
  answer: ifChance(
    ['No. Sapendo quanti sono, è come averli buttati sul tempo a occhi chiusi.', 'No. Once you know how many they are, it is as if they had been thrown on the time line with eyes closed.'],
    ['Qui sembrerebbe di sì, ma è il caso: succede 5 volte su 100. Con un altro percorso, molto probabilmente, sparisce.', 'Here it would seem so, but it is chance: it happens 5 times in 100. With another path it will most likely go away.'],
  ),
});

// --- costruire il processo

const gridP = (p) => hw.GRID_PS[p['grid-p']];
const FINER = (c) => [`Accorciate i passi: portate la probabilità di un arrivo a ogni passo a ${c.F.plain(0.01)} o meno.`, `Make the steps shorter: bring the probability of an arrival at each step to ${c.F.plain(0.01)} or less.`];
const buildCounts = guide(
  ['Si possono fabbricare arrivi a caso con una moneta?', 'Can a coin make random arrivals?'],
  look(['Il tempo è tagliato in passi corti, e a ogni passo si tira una moneta truccata: testa, un arrivo. Ogni barra raccoglie le prove con quel numero di arrivi.', 'Time is cut into short steps, and at each one a biased coin is tossed: heads, one arrival. Each bar collects the runs with that number of arrivals.'], { x: ['arrivi contati', 'arrivals counted'], y: ['quante prove', 'how many runs'] }),
  light(['poisson', 'binomial'], ['Due file di pallini: una è la formula delle monete, l\'altra quella del caso vero, che non va a passi.', 'Two rows of dots: one is the formula of the coins, the other that of true chance, which does not go in steps.']),
  move('grid-p', (p) => gridP(p) <= 0.01, FINER, {
    after: ['Le due file di pallini ora sono una sopra l\'altra.', 'The two rows of dots now lie one on top of the other.'],
  }),
  so(['Sì, purché i passi siano cortissimi e testa sia rara. È uno dei modi in cui questa pagina fabbrica i suoi arrivi.', 'Yes, as long as the steps are very short and heads is rare. It is one of the ways this page makes its arrivals.']),
);

const buildGaps = staircase({
  ask: ['Con le monete vengono giuste anche le attese?', 'Do the waits come out right too, with coins?'],
  what: ['Si mettono in fila le attese fra una testa e l\'altra.', 'Line up the waits between one head and the next.'],
  x: THE_WAIT,
  steps: [
    move('grid-p', (p) => gridP(p) <= 0.01, FINER, {
      after: ['La scala si confonde con la linea liscia.', 'The staircase blends into the smooth line.'],
    }),
  ],
  answer: () => ['Quasi: ogni attesa è un numero intero di passi. Più i passi sono corti, meno ce ne si accorge.', 'Almost: every wait is a whole number of steps. The shorter the steps, the less one can tell.'],
});

const buildDistances = guide(
  ['Quanto devono essere corti i passi?', 'How short must the steps be?'],
  look(['Quanto le monete sono diverse dal caso vero, con passi sempre più corti andando verso sinistra. In basso vuol dire quasi uguali.', 'How different the coins are from true chance, with shorter and shorter steps going left. Low means almost the same.'], { x: ['passi più corti a sinistra', 'shorter steps to the left'], y: ['quanto sono diverse', 'how different they are'] }),
  tell(POWERS),
  pick(
    ['Con passi 10 volte più corti, di quanto cala la differenza?', 'With steps 10 times shorter, how much smaller is the difference?'],
    [
      [['Circa 10 volte', 'About 10 times'], true, (c) => [`Passa da ${c.F.sig3(valueAt(c, 0, 0.1))} a ${c.F.sig3(valueAt(c, 0, 0.01))}.`, `It goes from ${c.F.sig3(valueAt(c, 0, 0.1))} to ${c.F.sig3(valueAt(c, 0, 0.01))}.`]],
      [['Circa 3 volte', 'About 3 times'], false, (c) => [`Di più, circa 10 volte: passa da ${c.F.sig3(valueAt(c, 0, 0.1))} a ${c.F.sig3(valueAt(c, 0, 0.01))}.`, `More, about 10 times: it goes from ${c.F.sig3(valueAt(c, 0, 0.1))} to ${c.F.sig3(valueAt(c, 0, 0.01))}.`]],
    ],
  ),
  light('series:1', ['Questa linea è una garanzia: si calcola in un attimo, e la differenza vera non la supera mai.', 'This line is a guarantee: it takes a moment to compute, and the true difference never goes above it.']),
  so(['Dipende da quanto si vuole essere precisi: un errore 10 volte più piccolo costa 10 volte più lanci.', 'It depends on how close you want to be: an error 10 times smaller costs 10 times more tosses.']),
);

// --- sommare e dividere

const attackRate = (p) => hw.SUPER_RATES[p['super-attack']];
const sum = guide(
  ['Due flussi a caso, insieme, che cosa fanno?', 'What do two random streams make together?'],
  look(['Una linea conta le connessioni normali, un\'altra quelle di un attacco. Ognuna sale per conto suo, a caso.', 'One line counts the ordinary connections, another those of an attack. Each goes up on its own, at random.'], { x: THE_TIME, y: COUNT_SO_FAR }),
  light('merged', ['Questa le conta tutte insieme. È quello che vede il server, che non sa chi è chi.', 'This one counts them all together. It is what the server sees, without knowing who is who.']),
  move('super-attack', (p) => attackRate(p) >= 2, (c) => [`Rendete l'attacco più intenso: almeno ${c.F.plain(2)} connessioni al secondo.`, `Make the attack stronger: at least ${c.F.plain(2)} connections per second.`], {
    after: ['La somma sale più in fretta, ma ha lo stesso aspetto di prima: una scala a caso.', 'The sum climbs faster, but it looks just like before: a random staircase.'],
  }),
  so((c) => [`Un altro flusso a caso, e il suo ritmo è la somma dei due: ${c.F.plain(hw.SUPER_RATES[c.params['super-benign']] + attackRate(c.params))} al secondo.`, `Another random stream, and its pace is the sum of the two: ${c.F.plain(hw.SUPER_RATES[c.params['super-benign']] + attackRate(c.params))} per second.`]),
);

const sumGaps = guide(
  ['Le attese tradiscono che c\'è un attacco?', 'Do the waits give the attack away?'],
  look(WAITS(['Ogni barra raccoglie le attese di quella durata, fra una connessione qualunque e la successiva.', 'Each bar collects the waits of that length, between any connection and the next.']), { x: THE_WAIT, y: HOW_MANY_WAITS }),
  light('curve', ['La curva è quella di un flusso solo, che abbia il ritmo dei due messi insieme.', 'The curve is that of a single stream, with the pace of the two put together.']),
  pick(
    ['Le barre seguono la curva. Che cosa vuol dire?', 'The bars follow the curve. What does it mean?'],
    [
      [['Che i flussi sono due, e si vede', 'That there are two streams, and it shows'], false, ['Il contrario: due flussi a caso mescolati sono identici a uno solo più veloce.', 'The opposite: two random streams mixed together are identical to a single faster one.']],
      [['Che sembra un flusso solo', 'That it looks like a single stream'], true, ['Due flussi a caso mescolati sono identici a uno solo più veloce.', 'Two random streams mixed together are identical to a single faster one.']],
    ],
  ),
  so(['No: si accorciano e basta. Per accorgersene bisogna conoscere il ritmo normale, e notare che è salito.', 'No: they just get shorter. To notice, one has to know the normal pace, and see that it has gone up.']),
);

const oneEvery = (c) => Math.round(1 / hw.THIN_PS[c.params.thin]);
const thin = guide(
  ['Scartare a caso o a turno è la stessa cosa?', 'Is dropping at random the same as dropping in turn?'],
  look((c) => [`Un registro pieno si sfoltisce tenendo un arrivo su ${c.F.int(oneEvery(c))}. Ogni pallino è una prova: quanti se ne sono tenuti e quanti scartati.`, `A crowded log is thinned by keeping one arrival in ${c.F.int(oneEvery(c))}. Each dot is a run: how many were kept and how many dropped.`], { x: ['quanti se ne tengono', 'how many are kept'], y: ['quanti se ne scartano', 'how many are dropped'] }),
  light('regular', (c) => [`Tenendone uno ogni ${c.F.int(oneEvery(c))}, i pallini stanno in fila: sapendo quanti sono i tenuti, si sa già quanti sono gli altri.`, `Keeping one every ${c.F.int(oneEvery(c))}, the dots line up: the number kept already tells how many the others are.`]),
  light('random', ['Scegliendo a sorte, i pallini fanno una nuvola senza direzione: i tenuti non dicono niente degli scartati.', 'Choosing at random, the dots make a cloud with no direction: those kept say nothing about those dropped.']),
  so(['No. A sorte restano due flussi a caso, uno indipendente dall\'altro. A turno si tiene un flusso troppo regolare, che il caso non farebbe.', 'No. Choosing at random leaves two random streams, independent of each other. Taking turns leaves a stream that is too regular, unlike anything chance would make.']),
);

// --- il laboratorio

const labCache = new Map();
/** The stream of the laboratory chosen in the list: its gaps and their analysis. */
const labOf = (c) => {
  const key = c.params['lab-stream'];
  if (!labCache.has(key)) labCache.set(key, hw.labAnalysis(hw.labSets().find((s) => s.key === key).gaps));
  return labCache.get(key);
};
/** Three answers, according to whether the gaps vary more than chance, like it, or less. */
const byHabit = (bursts, chance, regular) => (c) => (labOf(c).cv > 1.25 ? bursts : labOf(c).cv < 0.8 ? regular : chance);
const labHist = guide(
  ['In una rete vera gli arrivi sono così a caso?', 'In a real network, are arrivals this random?'],
  look(WAITS(['Attese vere, registrate in un piccolo laboratorio. Ogni barra raccoglie quelle di quella durata.', 'Real waits, recorded in a small laboratory. Each bar collects those of that length.']), { x: THE_WAIT, y: HOW_MANY_WAITS }),
  light('curve', ['Così sarebbero se le connessioni arrivassero a caso, con lo stesso ritmo medio.', 'This is how they would be if the connections arrived at random, with the same average pace.']),
  find('max', {
    part: 'bars',
    text: HIGHEST_BAR,
    after: (c) => {
      const bar = highest(c);
      const times = bar.value / heightAt(c.data.curve, middleOf(bar));
      return times > 1.25 ? [`Attese così sono ${c.F.fold(times)} volte più comuni di quanto farebbe il caso.`, `Waits like these are ${c.F.fold(times)} times as common as chance would make them.`] : ['Qui il caso ne farebbe quasi altrettante.', 'Here chance would make almost as many.'];
    },
  }),
  move('lab-stream', (p) => p['lab-stream'] === 'nmap-T1', ['Scegliete nell\'elenco lo scanner lento, quello che cerca di non farsi notare: nmap -T1.', 'Choose the slow scanner in the list, the one that tries to go unnoticed: nmap -T1.'], {
    after: (c) => [`Aspetta quasi sempre lo stesso tempo, circa ${c.F.int(labOf(c).median)} secondi. È lento, ma è l'orologio che lo tradisce.`, `It almost always waits the same time, about ${c.F.int(labOf(c).median)} seconds. It is slow, but its clock gives it away.`],
  }),
  so(byHabit(
    ['No: qui le connessioni arrivano a raffiche, molte attese cortissime e qualcuna lunghissima.', 'No: here the connections come in bursts, many very short waits and a few very long ones.'],
    ['Quasi: le abitudini di tanti computer, mescolate, finiscono per somigliare al caso.', 'Almost: the habits of many computers, mixed together, end up looking like chance.'],
    ['No: qui le attese sono troppo regolari. Dietro c\'è un programma con un orologio, non il caso.', 'No: here the waits are too regular. Behind them there is a program with a clock, not chance.'],
  )),
);

const labQuantiles = quantiles({
  ask: ['Il caso spiegherebbe anche le pause lunghe?', 'Would chance explain the long pauses too?'],
  what: ['Ogni punto è un\'attesa vera, dalla più corta in su.', 'Each point is a real wait, from the shortest up.'],
  x: ['quanto durerebbe per caso', 'how long it would be by chance'],
  y: ['quanto è durata', 'how long it was'],
  last: (c, p) => [`Per caso sarebbe durata ${c.F.sig(p.x, 2)} secondi, invece è durata ${c.F.sig(p.y, 2)}.`, `By chance it would have lasted ${c.F.sig(p.x, 2)} seconds, instead it lasted ${c.F.sig(p.y, 2)}.`],
  answer: byHabit(
    ['No: i punti lasciano la linea. Le attese corte sono troppo corte, e le poche lunghissime non stanno nemmeno nel grafico.', 'No: the points leave the line. The short waits are too short, and the few very long ones do not even fit in the chart.'],
    ['Più o meno: i punti restano vicini alla linea per quasi tutta la strada.', 'More or less: the points stay close to the line most of the way.'],
    ['No: i punti fanno dei gradini, perché le attese vere hanno quasi tutte la stessa durata.', 'No: the points make steps, because the real waits almost all last the same.'],
  ),
});

const labRate = guide(
  ['Il ritmo resta sempre lo stesso?', 'Does the pace stay the same?'],
  look(['La registrazione è divisa in 40 pezzi uguali. Ogni barra dice quante connessioni al secondo ci sono state in quel pezzo.', 'The recording is divided into 40 equal pieces. Each bar says how many connections per second there were in that piece.'], { x: THE_TIME, y: ['connessioni al secondo', 'connections per second'] }),
  light('mean', (c) => [`La linea tratteggiata è il ritmo medio: ${c.F.sig(c.data.mean, 3)} al secondo.`, `The dashed line is the average pace: ${c.F.sig(c.data.mean, 3)} per second.`]),
  find('max', {
    part: 'bars',
    text: ['Trovate il momento più affollato: passateci sopra, o toccatelo.', 'Find the busiest moment: move over it, or tap it.'],
    after: (c) => [`Qui il ritmo è ${c.F.fold(highest(c).value / c.data.mean)} volte quello medio.`, `Here the pace is ${c.F.fold(highest(c).value / c.data.mean)} times the average.`],
  }),
  so((c) => {
    // a constant pace leaves each bar within about two square roots of its expected count
    const each = c.data.mean * c.data.width;
    const out = c.data.bars.filter((b) => Math.abs(b.count - each) > 2 * Math.sqrt(each)).length / c.data.bars.length;
    return out > 0.15
      ? ['No: cambia durante la registrazione, molto più di quanto farebbe il caso. Un modello con un ritmo solo qui non basta.', 'No: it changes during the recording, much more than chance would make it. A model with a single pace is not enough here.']
      : ['Più o meno sì: le barre si muovono intorno alla linea come farebbe il caso.', 'More or less, yes: the bars move around the line as chance would make them.'];
  }),
);

// ---------------------------------------------------------------------------
// 1.B Cauchy-Schwarz, r, Hölder
// ---------------------------------------------------------------------------

/** The two arrows of the box and how far the first is from the line of the second. */
const tipOf = (c, part) => layerOf(c, part, 'arrows').to;
const aside = (c) => {
  const [x, y] = [tipOf(c, 'x'), tipOf(c, 'y')];
  return Math.abs(x[0] * y[1] - x[1] * y[0]);
};
const vectors = guide(
  ['Quanto di una freccia va nella direzione dell\'altra?', 'How much of one arrow goes the other\'s way?'],
  look(['Due frecce che partono dallo stesso punto, x e y. Si possono trascinare prendendole per la punta.', 'Two arrows that start from the same point, x and y. Drag them by their tips.'], { x: ['passi a destra', 'steps to the right'], y: ['passi in su', 'steps up'] }),
  light(['projection', 'span'], ['Questa è l\'ombra di x sulla direzione di y: la parte di x che va nello stesso verso.', 'This is the shadow of x on the direction of y: the part of x that goes the same way.']),
  light(['residual', 'x'], ['E questo è quello che resta, sempre ad angolo retto con y: la parte di x che con y non c\'entra niente.', 'And this is what is left, always at a right angle to y: the part of x that has nothing to do with y.']),
  move(null, (p, c) => aside(c) < 1e-9, ['Trascinate una punta finché le due frecce stanno sulla stessa linea.', 'Drag a tip until the two arrows lie on the same line.'], {
    after: ['Non resta più niente: l\'ombra è lunga quanto la freccia.', 'Nothing is left over: the shadow is as long as the arrow.'],
  }),
  so(['Al massimo tutta, mai di più: un\'ombra non è più lunga della sua freccia. È la disuguaglianza di Cauchy-Schwarz.', 'At most all of it, never more: a shadow is no longer than its arrow. This is the Cauchy-Schwarz inequality.']),
);

const vectorsParabola = guide(
  ['Perché questa curva non scende mai sotto lo zero?', 'Why does this curve never go below zero?'],
  look(['Da x si toglie un po\' di y, e si misura quanto è lungo quello che resta, al quadrato. Più in basso, meno resta.', 'Take some of y away from x, and measure how long what is left is, squared. The lower, the less is left.'], { x: ['quante y si tolgono', 'how many y are taken away'], y: ['quanto resta, al quadrato', 'what is left, squared'] }),
  light('start', ['Qui non si è ancora tolto niente: resta tutta la freccia x.', 'Here nothing has been taken away yet: the whole arrow x is left.']),
  find((c) => layerOf(c, 'minimum', 'markers'), {
    quiet: true,
    text: ['Trovate il punto più basso: è la quantità giusta da togliere.', 'Find the lowest point: it is the right amount to take away.'],
    after: (c) => [`Di meglio non si può fare: resta ${c.F.sig(Math.sqrt(Math.max(0, layerOf(c, 'minimum', 'markers').y)), 3)}, la distanza di x dalla direzione di y.`, `This is the best one can do: ${c.F.sig(Math.sqrt(Math.max(0, layerOf(c, 'minimum', 'markers').y)), 3)} is left, the distance of x from the direction of y.`],
  }),
  so(['Perché misura una lunghezza al quadrato. Tocca lo zero solo quando x e y stanno sulla stessa linea.', 'Because it measures a squared length. It touches zero only when x and y lie on the same line.']),
);

const pairsOf = (c) => hw.R_SIZES[c.params.size];
const rLaw = guide(
  ['Due cose che non c\'entrano possono sembrare legate?', 'Can two unrelated things look related?'],
  look((c) => [`Si estraggono a caso ${c.F.int(pairsOf(c))} coppie di numeri senza nessun legame e si calcola r, ${c.F.int(c.data.total)} volte. Ogni barra raccoglie i casi con quel valore.`, `Draw ${c.F.int(pairsOf(c))} pairs of unrelated numbers at random and compute r, ${c.F.int(c.data.total)} times. Each bar collects the cases with that value.`], { x: ['r: 0 nessun legame, 1 e -1 perfetto', 'r: 0 no link, 1 and -1 perfect'], y: ['quanti casi', 'how many cases'] }),
  move('size', (p) => hw.R_SIZES[p.size] === 4, (c) => (pairsOf(c) === 4 ? [`Qui le coppie sono soltanto ${c.F.int(4)}: guardate le barre.`, `Here the pairs are only ${c.F.int(4)}: look at the bars.`] : [`Scegliete ${c.F.int(4)} coppie soltanto.`, `Choose only ${c.F.int(4)} pairs.`]), {
    after: ['Tutti i valori sono ugualmente comuni: con 4 coppie anche un legame quasi perfetto capita per caso.', 'Every value is equally common: with 4 pairs even an almost perfect link happens by chance.'],
  }),
  move('size', (p) => hw.R_SIZES[p.size] >= 30, (c) => [`Ora ${c.F.int(30)} coppie.`, `Now ${c.F.int(30)} pairs.`], {
    after: ['Le barre si stringono intorno allo zero: adesso un r grande vorrebbe dire qualcosa.', 'The bars gather around zero: now a large r would mean something.'],
  }),
  so(['Sì, e succede spesso quando i dati sono pochi. Prima di credere a un legame, guardate quante coppie ci sono.', 'Yes, and it often happens when the data are few. Before believing in a link, look at how many pairs there are.']),
);

const trianglesOf = (c) => {
  const cloud = layerOf(c, 'points', 'points');
  return view.trianglesFacts(Array.from(cloud.xs), Array.from(cloud.ys), c.params.mode);
};
const linkOf = (c) => {
  const t = trianglesOf(c);
  return t && !t.constant ? t.r : NaN;
};
const triangles = guide(
  ['Quanto sono lontani i punti dallo stare in fila?', 'How far are the points from lying in a row?'],
  look(['Ogni tre punti fanno un triangolo. Se i tre punti sono in fila, il triangolo è schiacciato e non occupa spazio.', 'Every three points make a triangle. If the three are in a row, the triangle is flat and takes no room.'], { x: ['x', 'x'], y: ['y', 'y'] }),
  light('largest', ['Questo è il più grande di tutti: c\'entra quasi sempre il punto più fuori posto.', 'This is the largest of all: the point most out of place almost always has a part in it.']),
  move(null, (p, c) => Math.abs(linkOf(c)) >= 0.9, ['Trascinate i punti più lontani verso la fila degli altri, finché r supera 0,9 (o scende sotto -0,9).', 'Drag the points that lie furthest towards the row of the others, until r goes above 0.9 (or below -0.9).'], {
    after: ['I triangoli si sono schiacciati, e il colore è quasi sparito.', 'The triangles have flattened, and the colour has almost gone.'],
  }),
  so((c) => [`Lo dice la somma dei triangoli: se è zero i punti sono in fila e r vale 1 o -1. Adesso r è ${c.F.num(linkOf(c), 2)}.`, `The sum of the triangles tells: if it is zero the points are in a row and r is 1 or -1. Now r is ${c.F.num(linkOf(c), 2)}.`]),
);

const means = guide(
  ['E se la media desse più peso ai valori grandi?', 'What if the average gave more weight to large values?'],
  look(['Ogni linea è una colonna di dati veri. A sinistra una media che bada soprattutto ai valori piccoli, a destra una che guarda quasi solo il più grande.', 'Each line is a column of real data. On the left an average that minds the small values most, on the right one that looks almost only at the largest.'], { x: ['sempre più peso ai valori grandi', 'more and more weight to large values'], y: ['la media, rispetto al massimo', 'the average, against the maximum'] }),
  pick(
    ['Andando verso destra, una di queste linee potrebbe scendere?', 'Going right, could one of these lines go down?'],
    [
      [['Sì, con i dati giusti', 'Yes, with the right data'], false, ['Non esistono dati così: dando più peso ai valori grandi la media può solo salire.', 'There are no such data: with more weight to the large values the average can only go up.']],
      [['No, mai', 'No, never'], true, ['Dando più peso ai valori grandi la media può solo salire, con qualunque colonna di numeri.', 'With more weight to the large values the average can only go up, whatever the column of numbers.']],
    ],
  ),
  light('series:0', ['Questa colonna è quasi tutta zeri, con pochi valori altissimi: la media normale è bassissima, quella a destra corre verso il massimo.', 'This column is almost all zeros, with a few huge values: the ordinary average is tiny, the one on the right runs towards the maximum.']),
  so(['Sale, sempre, fino al valore più grande. La media che si sceglie decide che cosa si vede: i valori comuni o quelli eccezionali.', 'It rises, always, up to the largest value. The average you choose decides what you see: the common values or the exceptional ones.']),
);

const ratioTop = (c) => Math.max(...valuesOf(c, 0));
const ratio = guide(
  ['Quanto è vicina la garanzia alla realtà?', 'How close is the guarantee to reality?'],
  look(['Si confrontano due colonne di dati con il massimo che la disuguaglianza concede. La riga in alto, 1, è il limite: nessuno la supera.', 'Two columns of data are compared with the most the inequality allows. The line at the top, 1, is the limit: nobody goes above it.'], { x: ['come si misura la grandezza', 'how size is measured'], y: ['quanto del limite si usa', 'how much of the limit is used'] }),
  light('series:0', (c) => [`I byte inviati e ricevuti, di connessioni vere: arrivano al più a ${c.F.hundred(ratioTop(c))} su 100 del limite.`, `The bytes sent and received, in real connections: they get to ${c.F.hundred(ratioTop(c))} out of 100 of the limit at most.`]),
  light('series:1', ['Questa coppia è costruita apposta per toccare il limite, in un punto solo: il massimo dove sta la linea verticale.', 'This pair is built on purpose to touch the limit, at one point only: the top, where the vertical line is.']),
  tell(['Trascinate la linea verticale: la coppia viene ricostruita, e il punto in cui tocca il limite la segue.', 'Drag the vertical line: the pair is built again, and the point where it touches the limit follows it.'], { light: 'series:1' }),
  so(['Può essere esatta, ma solo per una coppia fatta apposta. Con i dati veri resta un margine, ed è il prezzo di valere per tutti.', 'It can be exact, but only for a pair made on purpose. With real data some margin is left: it is the price of holding for everyone.']),
);

const exponent = (c) => hw.HOLDER_PS[c.params['young-p']];
/** How much the two coloured areas of Young's box stick out of the rectangle. */
const spare = (c) => {
  const [, , corner] = layerOf(c, 'rectangle', 'polygons').points;
  return hw.young(corner[0], corner[1], exponent(c)).gap;
};
const young = guide(
  ['Due aree possono sempre coprire un rettangolo?', 'Can two areas always cover a rectangle?'],
  look(['Una curva parte dall\'angolo in basso e divide il foglio in due. L\'angolo tratteggiato del rettangolo si può trascinare.', 'A curve starts from the bottom corner and splits the sheet in two. The dashed corner of the rectangle can be dragged.'], { x: ['larghezza del rettangolo', 'width of the rectangle'], y: ['altezza del rettangolo', 'height of the rectangle'] }),
  light(['left', 'right'], ['Un\'area sta sotto la curva, l\'altra alla sua sinistra. Insieme coprono tutto il rettangolo, e qualcosa avanza.', 'One area lies under the curve, the other to its left. Together they cover the whole rectangle, with something to spare.']),
  move(null, (p, c) => spare(c) < 1e-9, ['Trascinate l\'angolo del rettangolo finché non avanza più niente.', 'Drag the corner of the rectangle until nothing is left over.'], {
    after: ['L\'angolo è proprio sulla curva: lì le due aree fanno esattamente il rettangolo.', 'The corner is right on the curve: there the two areas make exactly the rectangle.'],
  }),
  so(['Sempre. Avanza qualcosa dappertutto, tranne quando l\'angolo è sulla curva. È la disuguaglianza di Young.', 'Always. Something is left over everywhere, except when the corner is on the curve. It is Young\'s inequality.']),
);

const balls = guide(
  ['E se la distanza si misurasse in un altro modo?', 'What if distance were measured another way?'],
  look((c) => (hw.HOLDER_PS[c.params['young-p']] === 2 ? ['I punti di questa forma sono tutti a distanza 1 dal centro. È un cerchio, perché qui la distanza è quella di tutti i giorni.', 'The points of this shape are all at distance 1 from the centre. It is a circle, because here distance is the everyday one.'] : ['I punti di questa forma sono tutti a distanza 1 dal centro. Non è un cerchio perché la distanza, qui, si misura in un altro modo.', 'The points of this shape are all at distance 1 from the centre. It is not a circle because distance, here, is measured another way.']), { x: ['passi a destra', 'steps to the right'], y: ['passi in su', 'steps up'] }),
  move('young-p', (p) => hw.HOLDER_PS[p['young-p']] === 2, (c) => [`Portate p a ${c.F.int(2)}: è la distanza del righello.`, `Bring p to ${c.F.int(2)}: it is the distance of the ruler.`], { after: ['Ecco il cerchio. Le due forme sono diventate la stessa.', 'Here is the circle. The two shapes have become the same.'] }),
  move('young-p', (p) => hw.HOLDER_PS[p['young-p']] === 1, (c) => [`Ora p uguale a ${c.F.int(1)}: si cammina solo lungo le strade, come in una città a isolati.`, `Now p equal to ${c.F.int(1)}: you can only walk along the streets, as in a city of blocks.`], { after: ['Il "cerchio" è un rombo, e la forma compagna, tratteggiata, un quadrato.', 'The "circle" is a diamond, and its companion shape, dashed, a square.'] }),
  so(['Cambia la forma di quello che sta "vicino". Per un attacco vuol dire altre modifiche possibili a parità di distanza, e quindi altre difese.', 'The shape of what is "near" changes. For an attack it means other possible changes at the same distance, and so other defences.']),
);

const attackOf = (c) => view.attackFacts([c.data.markers[1].x, c.data.markers[1].y], hw.ATTACK_PS[c.params.norm], hw.ATTACK_EPS[c.params['attack-eps']]);
const attack = guide(
  ['Di quanto deve cambiare un attacco per non farsi vedere?', 'How much must an attack change to go unseen?'],
  look(['Ogni punto è una connessione vera, descritta da due numeri. La linea nera divide il foglio: da una parte suona l\'allarme, dall\'altra no.', 'Each dot is a real connection, described by two numbers. The solid line splits the sheet: on one side the alarm goes off, on the other it does not.'], { x: ['byte ricevuti', 'bytes received'], y: ['uso del servizio', 'use of the service'] }),
  light('attacks', ['Questi sono gli attacchi. Quasi tutti stanno dalla parte dell\'allarme, ma parecchi sono vicini alla linea.', 'These are the attacks. Almost all lie on the side of the alarm, but many are close to the line.']),
  move('attack-eps', (p, c) => attackOf(c).evades, ['Chi attacca può ritoccare la sua connessione: la freccia è il ritocco migliore. Allungatela finché supera la linea.', 'An attacker can change the connection a little: the arrow is the best way to do it. Make it longer until it crosses the line.'], {
    after: ['Allarme spento: l\'attacco è lo stesso, ma il rivelatore non lo riconosce più.', 'The alarm is off: the attack is the same, but the detector no longer recognizes it.'],
  }),
  so((c) => (attackOf(c).alarm
    ? [`Poco: a questa connessione basta un ritocco di ${c.F.num(attackOf(c).distance, 2)}. La fascia colorata raccoglie tutte quelle che con il ritocco scelto la farebbero franca.`, `Little: a change of ${c.F.num(attackOf(c).distance, 2)} is enough for this connection. The coloured band holds all those that would get away with the change chosen above.`]
    : ['Dipende da quanto è vicino alla linea. Questa connessione sta già dalla parte tranquilla: spostatela dall\'altra parte.', 'It depends on how close it is to the line. This connection already lies on the quiet side: move it to the other.'])),
);

const evasion = guide(
  ['Quanti attacchi sfuggono cambiando poco?', 'How many attacks escape with a small change?'],
  look(['Ogni linea dice quanti degli attacchi scoperti sfuggirebbero, lasciando a chi attacca ritocchi sempre più grandi.', 'Each line says how many of the attacks detected would escape, allowing the attacker larger and larger changes.'], { x: ['ritocchi sempre più grandi', 'larger and larger changes'], y: ['attacchi che sfuggono', 'attacks that escape'] }),
  light(['series:0', 'series:1', 'series:2'], (c) => [`Il rivelatore che guarda due sole colonne. Con un ritocco grande ${c.F.plain(1)} su ogni colonna ne sfuggono già ${c.F.hundred(valueAt(c, 0, 1))} su 100.`, `The detector that looks at two columns only. With a change of ${c.F.plain(1)} in each column ${c.F.hundred(valueAt(c, 0, 1))} out of 100 already escape.`]),
  pick(
    ['Un rivelatore che guarda quattordici colonne è più difficile da ingannare?', 'Is a detector that looks at fourteen columns harder to fool?'],
    [
      [['Sempre', 'Always'], false, (c) => [`Non se si possono ritoccare tutte: allora con un ritocco di ${c.F.plain(1)} ne sfuggono ${c.F.hundred(valueAt(c, 3, 1))} su 100, contro ${c.F.hundred(valueAt(c, 0, 1))}.`, `Not if they can all be changed: then with a change of ${c.F.plain(1)} ${c.F.hundred(valueAt(c, 3, 1))} out of 100 escape, against ${c.F.hundred(valueAt(c, 0, 1))}.`]],
      [['Dipende da che cosa si può ritoccare', 'It depends on what can be changed'], true, (c) => [`Ritoccandole tutte di ${c.F.plain(1)} ne sfuggono ${c.F.hundred(valueAt(c, 3, 1))} su 100; se il ritocco va diviso fra le colonne, ${c.F.hundred(valueAt(c, 5, 1))}.`, `Changing them all by ${c.F.plain(1)}, ${c.F.hundred(valueAt(c, 3, 1))} out of 100 escape; if the change has to be split among them, ${c.F.hundred(valueAt(c, 5, 1))}.`]],
    ],
  ),
  so(['Tanti. Un buon rivelatore non si giudica solo da quanti attacchi scopre, ma anche da quanto costa ingannarlo.', 'Many. A good detector is judged not only by how many attacks it finds, but also by how much it costs to fool it.']),
);

// ---------------------------------------------------------------------------
// 2. La regressione con una parabola
// ---------------------------------------------------------------------------

const ROW = ['Ogni punto è una coppia di misure: una in orizzontale, l\'altra in verticale.', 'Each point is a pair of measures: one across, the other upwards.'];
/** How much the line and the parabola of a chart explain. */
const line = (c) => explainedBy(layerOf(c, 'points', 'points'), layerOf(c, 'line', 'lines'));
const parabola = (c) => (layerOf(c, 'parabola', 'curves') ? explainedBy(layerOf(c, 'points', 'points'), layerOf(c, 'parabola', 'curves')) : line(c));
const THE_LINE = ['Questa è la retta che passa più vicina ai punti, contando gli errori in verticale.', 'This is the line that passes closest to the points, counting the errors vertically.'];
const THE_CURVE = ['E questa è la parabola più vicina: può fare tutto quello che fa la retta, e in più piegarsi.', 'And this is the closest parabola: it can do all that the line does, and bend as well.'];
const EXPLAINED = (c) => [`La retta spiega ${c.F.hundred(line(c))} parti su 100 delle differenze fra i punti, la parabola ${c.F.hundred(parabola(c))}.`, `The line accounts for ${c.F.hundred(line(c))} parts out of 100 of the differences between the points, the parabola for ${c.F.hundred(parabola(c))}.`];

const scatter = guide(
  ['Una curva racconta i dati meglio di una retta?', 'Does a curve tell the data better than a line?'],
  look(ROW, { x: ['la prima misura', 'the first measure'], y: ['la seconda', 'the second'] }),
  light('line', THE_LINE),
  light('parabola', THE_CURVE),
  so((c) => join(EXPLAINED, parabola(c) - line(c) < 0.02 ? ['Piegarsi, qui, non serve quasi a niente.', 'Here bending is hardly any use.'] : parabola(c) - line(c) < 0.15 ? ['Piegarsi, qui, aiuta un po\'.', 'Here bending helps a little.'] : ['Piegarsi, qui, cambia tutto.', 'Here bending changes everything.'])(c)),
);

const tryParabola = guide(
  ['Quanto conta un punto solo?', 'How much does a single point matter?'],
  look(['Questi punti sono vostri: si trascinano, e con un clic nel vuoto se ne aggiunge uno. La retta e la parabola li inseguono.', 'These points are yours: drag them, or click an empty place to add one. The line and the parabola chase them.'], { x: ['la prima misura', 'the first measure'], y: ['la seconda', 'the second'] }),
  move(null, (p, c) => parabola(c) < 0.9, (c) => [`Adesso la parabola passa quasi per tutti i punti. Rovinatela: trascinate un punto finché spiega meno di ${c.F.int(90)} parti su 100.`, `Now the parabola goes through almost every point. Spoil it: drag a point until it accounts for less than ${c.F.int(90)} parts out of 100.`], {
    after: EXPLAINED,
  }),
  so(['Molto, se sta lontano dagli altri: gli errori si contano al quadrato, e uno grande pesa più di tanti piccoli.', 'A lot, if it lies far from the others: errors are counted squared, and one large error weighs more than many small ones.']),
);

const two = guide(
  ['Prevedere y da x è lo stesso che prevedere x da y?', 'Is predicting y from x the same as x from y?'],
  look(ROW, { x: ['la prima misura', 'the first measure'], y: ['la seconda', 'the second'] }),
  light('yx', ['Questa curva è fatta per indovinare l\'altezza sapendo dove si è in orizzontale: rende piccoli gli errori in verticale.', 'This curve is made to guess the height from the place across: it keeps the vertical errors small.']),
  light('xy', ['Questa fa il contrario: conosce l\'altezza e indovina il posto in orizzontale. Rende piccoli gli errori di lato.', 'This one does the opposite: it knows the height and guesses the place across. It keeps the sideways errors small.']),
  so(['No: sono due domande diverse, e hanno due risposte diverse. Coinciderebbero solo se i punti stessero tutti sulla stessa curva.', 'No: they are two different questions, with two different answers. They would agree only if the points all lay on the same curve.']),
);

/** How spread out the errors of a model are: the size of a typical one. */
const typical = (c, part) => {
  const cloud = layerOf(c, part, 'points');
  const w = (i) => (cloud.weights ? cloud.weights[i] : 1);
  return Math.sqrt(Array.from(cloud.ys).reduce((s, y, i) => s + w(i) * y * y, 0) / sizeOf(cloud));
};
const residuals = guide(
  ['Che cosa resta dopo aver fatto la previsione?', 'What is left after the prediction?'],
  look(['Ogni punto dice di quanto la previsione ha sbagliato. Sopra lo zero il valore vero era più alto, sotto più basso.', 'Each point says by how much the prediction was off. Above zero the true value was higher, below it lower.'], { x: ['la prima misura', 'the first measure'], y: ['di quanto si è sbagliato', 'how far off it was'] }),
  light('line', (c) => [`Gli errori della retta: in genere sbaglia di ${c.F.sig(typical(c, 'line'), 2)}.`, `The errors of the line: it is typically off by ${c.F.sig(typical(c, 'line'), 2)}.`]),
  light('parabola', (c) => [`Gli errori della parabola: in genere ${c.F.sig(typical(c, 'parabola'), 2)}. Mai più di quelli della retta, perché può fare tutto quello che fa lei.`, `The errors of the parabola: typically ${c.F.sig(typical(c, 'parabola'), 2)}. Never more than those of the line, because it can do all that the line does.`]),
  so(['Se il modello è buono resta una nuvola senza forma. Se si vede ancora un disegno, una curva o un ventaglio, il modello non ha capito qualcosa.', 'If the model is good, a shapeless cloud is left. If a pattern still shows, a curve or a fan, the model has missed something.']),
);

const bend = (p) => hw.CURVATURES[p['eq-c']];
const equality = guide(
  ['Quando la curva non serve a niente?', 'When is the curve of no use?'],
  look((c) => [`${c.F.int(sizeOf(layerOf(c, 'points', 'points')))} punti inventati, che seguono una curva e poi si sparpagliano un po'. Quanto la curva è piegata lo decidete voi.`, `${c.F.int(sizeOf(layerOf(c, 'points', 'points')))} made-up points, which follow a curve and then scatter a little. How bent the curve is, you decide.`], { x: ['la prima misura', 'the first measure'], y: ['la seconda', 'the second'] }),
  move('eq-c', (p) => Math.abs(bend(p)) < 1e-9, ['Raddrizzate la curva: portate la curvatura a zero.', 'Straighten the curve: bring the curvature to zero.'], { after: EXPLAINED }),
  move('eq-c', (p) => Math.abs(bend(p)) >= 1.5, (c) => [`Ora piegatela forte: almeno ${c.F.plain(1.5)}, oppure ${c.F.plain(-1.5)}.`, `Now bend it hard: at least ${c.F.plain(1.5)}, or ${c.F.plain(-1.5)}.`], { after: EXPLAINED }),
  so(['Quando i dati non si piegano: allora la parabola si raddrizza e diventa la retta. Non può fare peggio, ma solo un po\' meglio per caso.', 'When the data do not bend: then the parabola straightens and becomes the line. It cannot do worse, only a little better by chance.']),
);

const equalityCurve = guide(
  ['Quanto guadagna la curva sulla retta?', 'How much does the curve gain over the line?'],
  look(['In alto si spiega quasi tutto, in basso quasi niente. In mezzo, dove la curvatura è zero, i dati vanno diritti.', 'High up almost everything is accounted for, low down almost nothing. In the middle, where the curvature is zero, the data go straight.'], { x: ['quanto sono piegati i dati', 'how bent the data are'], y: ['quanto si spiega', 'how much is accounted for'] }),
  light('series:1', ['Questa è la retta.', 'This is the line.']),
  sketch('series:0', ['Disegnate la parabola: quanto spiega, con i dati sempre più piegati?', 'Draw the parabola: how much does it account for, as the data bend more and more?'], {
    after: ['Più i dati si piegano, più la parabola li segue. Al centro le due linee si toccano quasi.', 'The more the data bend, the better the parabola follows them. In the middle the two lines almost touch.'],
  }),
  so((c) => {
    const most = Math.max(...valuesOf(c, 0).map((v, i) => v - valuesOf(c, 1)[i]));
    return [`Quasi niente se i dati vanno diritti, e sempre di più man mano che si piegano: qui fino a ${c.F.hundred(most)} parti su 100.`, `Hardly anything if the data go straight, and more and more as they bend: here up to ${c.F.hundred(most)} parts out of 100.`];
  }),
);

/** The largest difference between how much the curves account for and the same with the price of their bends taken off. */
const priceOf = (c) => Math.max(...valuesOf(c, 0).map((v, i) => (Number.isFinite(valuesOf(c, 1)[i]) ? v - valuesOf(c, 1)[i] : 1)));
const degrees = guide(
  ['Più la curva è complicata, meglio è?', 'The more complicated the curve, the better?'],
  look(['Curve con sempre più pieghe, dalla retta in poi. Più in alto, più la curva spiega i punti che ha già visto.', 'Curves with more and more bends, from the straight line on. The higher, the better the curve accounts for the points it has already seen.'], { x: ['sempre più pieghe', 'more and more bends'], y: ['quanto spiega', 'how much it accounts for'] }),
  light('series:0', ['Questa linea non scende mai: una piega in più può solo avvicinare la curva ai punti.', 'This line never goes down: one more bend can only bring the curve closer to the points.']),
  light('series:1', join(['Questa toglie qualcosa per ogni piega in più, e scende quando una piega non si guadagna il posto.', 'This one takes something away for every extra bend, and goes down when a bend does not earn its place.'], (c) => (priceOf(c) < 0.005 ? ['Con tanti punti il prezzo è minuscolo, e le due linee si coprono.', 'With many points the price is tiny, and the two lines overlap.'] : null))),
  find('max', {
    part: 'series:1',
    after: ['È la curva che spiega di più, tolto il prezzo delle pieghe.', 'It is the curve that accounts for most, once the price of the bends is taken off.'],
  }),
  so((c) => {
    const [r2, adjusted] = [valuesOf(c, 0), valuesOf(c, 1).map((v) => (Number.isFinite(v) ? v : -Infinity))];
    const best = adjusted.indexOf(Math.max(...adjusted));
    if (best < r2.length - 1) return [`No: il punto più alto della seconda linea è a ${c.F.int(c.data.x[best])}. Le pieghe dopo avvicinano la curva a questi punti, non ai prossimi.`, `No: the highest point of the second line is at ${c.F.int(c.data.x[best])}. The bends after it bring the curve closer to these points, not to the next ones.`];
    if (r2.length < 3) return ['Qui i punti sono troppo pochi per dirlo: ogni piega in più li segue e basta.', 'Here the points are too few to tell: every extra bend just follows them.'];
    const [first, others] = [r2[1] - r2[0], last(r2) - r2[1]].map((v) => c.F.hundred(v));
    return [`Qui sembra di sì, ma sempre meno: la prima piega vale ${first} parti su 100, le altre ${c.F.int(r2.length - 2)} tutte insieme ${others}. Conviene fermarsi presto.`, `Here it seems so, but less and less: the first bend is worth ${first} parts out of 100, the other ${c.F.int(r2.length - 2)} all together ${others}. It pays to stop early.`];
  }),
);

const degreesFit = guide(
  ['Che cosa fa una curva troppo libera?', 'What does a curve with too much freedom do?'],
  look(ROW, { x: ['la prima misura', 'the first measure'], y: ['la seconda', 'the second'] }),
  watch(['Premete Avvia: a ogni passo la curva può fare una piega in più.', 'Press Play: at every step the curve may bend once more.'], {
    after: ['Si agita sempre di più, soprattutto ai bordi, dove di punti ce ne sono pochi.', 'It wriggles more and more, above all at the edges, where there are few points.'],
  }),
  pick(
    ['Di quale curva vi fidereste, per un punto nuovo appena fuori dal grafico?', 'Which curve would you trust for a new point just outside the chart?'],
    [
      [['La più complicata: spiega meglio i punti', 'The most complicated: it fits the points best'], false, ['Spiega meglio quelli che ha visto. Fuori dai bordi parte verso l\'alto o verso il basso, e sbaglia di grosso.', 'It fits best those it has seen. Beyond the edges it shoots up or down, and misses by far.']],
      [['Una semplice', 'A simple one'], true, ['Spiega un po\' meno i punti visti, ma non fa sciocchezze appena fuori.', 'It fits the points seen a little less, but does nothing silly just outside.']],
    ],
  ),
  so(['Impara a memoria. Segue i capricci di questi punti, e su punti nuovi sbaglia di più. Si chiama sovradattamento.', 'It learns by heart. It follows the whims of these points, and on new ones it errs more. It is called overfitting.']),
);

// ---------------------------------------------------------------------------

/** The guides by the name of their chart: 'section/figure', the same in the page and in the program. */
export const GUIDES = Object.freeze({
  'simulation/path': path,
  'tryLive/path': livePath,
  'tryLive/gaps': liveGaps,
  'tryLive/counts': liveCounts,
  'interarrival/hist': gaps,
  'interarrival/ecdf': gapsStairs,
  'interarrival/qq': gapsQuantiles,
  'interarrival/memory': memory,
  'arrival/hist': arrivalHist,
  'arrival/ecdf': arrivalStairs,
  'counts/hist': counts,
  'counts/uniform': uniformStairs,
  'tryBuild/counts': buildCounts,
  'tryBuild/gaps': buildGaps,
  'tryBuild/distances': buildDistances,
  'superposition/sum': sum,
  'superposition/gaps': sumGaps,
  'superposition/thin': thin,
  'lab/hist': labHist,
  'lab/qq': labQuantiles,
  'lab/rate': labRate,
  'tryVectors/vectors': vectors,
  'tryVectors/parabola': vectorsParabola,
  'normalization/r': rLaw,
  'tryTriangles/triangles': triangles,
  'holder/means': means,
  'holder/ratio': ratio,
  'tryYoung/young': young,
  'tryYoung/balls': balls,
  'tryAttack/plane': attack,
  'tryAttack/evasion': evasion,
  'dataset/scatter': scatter,
  'tryParabola/points': tryParabola,
  'two/parabolas': two,
  'determination/residuals': residuals,
  'tryEquality/scatter': equality,
  'tryEquality/curve': equalityCurve,
  'inference/degrees': degrees,
  'inference/fit': degreesFit,
});
