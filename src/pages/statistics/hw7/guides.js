// src/pages/statistics/hw7/guides.js
// Le guide dei grafici dell'Homework #7, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, quello che si legge
// dai dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma.
import * as hw from './homework7.js';
import * as view from './view.js';
import { firstWhere, last, valueAt, valuesOf } from '../chartkit/kitRead.js';
import { HIGHEST_BAR, POWERS, TALLER, join } from '../chartkit/kitRecipes.js';
import { find, guide, light, look, move, moved, pick, sketch, so, tell, watch } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// Parole e numeri che tornano
// ---------------------------------------------------------------------------

const CONNECTIONS = ['connessioni viste finora', 'connections seen so far'];
const HOW_MANY_CONNECTIONS = ['quante connessioni', 'how many connections'];
const USUAL_ERROR = ['di quanto si sbaglia di solito', 'the usual error'];
const TO_THE_BELL = ['quanto manca alla campana', 'how far from the bell'];
const ATTEMPTS = ['tentativi', 'attempts'];
const SUSPICION = ['quanto è sospetto', 'how suspicious it is'];
const CLICKERS = ['quanti cliccano', 'how many click'];
const BELIEF = ['quanto ci si crede', 'how much it is believed'];

/** A share of a hundred, in both languages: "5 su 100", "5 out of 100". */
const ofHundred = (c, v) => [`${c.F.hundred(v)} su 100`, `${c.F.hundred(v)} out of 100`];
/** The x where a line is highest. */
const summitOf = (c, i) => c.data.x[valuesOf(c, i).reduce((best, v, k, list) => (v !== null && (list[best] === null || v > list[best]) ? k : best), 0)];

// ---------------------------------------------------------------------------
// 1. Le forme di convergenza
// ---------------------------------------------------------------------------

/** The measures outside the good zone, in words: a share below zero does not exist. */
const outOfZone = ({ params: { rate, epsilon }, F }) => {
  const [lo, hi] = [rate - epsilon, rate + epsilon];
  return lo > 1e-9 ? [`meno di ${F.hundred(lo)} o più di ${F.hundred(hi)}`, `less than ${F.hundred(lo)} or more than ${F.hundred(hi)}`] : [`più di ${F.hundred(hi)}`, `more than ${F.hundred(hi)}`];
};
/** The first place where the guarantee of Chebyshev says something, less than one in two. */
const promised = (c) => firstWhere(c, 2, (v) => v < 0.5);
const outside = guide(
  ['Dopo quanti dati ci si può fidare di una stima?', 'After how much data can an estimate be trusted?'],
  look(
    (c) => {
      const [it, en] = outOfZone(c);
      return [
        `Mille rivelatori di attacchi misurano quanto spesso danno un falso allarme. Il valore vero è ${c.F.hundred(c.params.rate)} su 100: ogni pallino dice quanti, dopo tante connessioni, trovano ancora ${it}.`,
        `A thousand attack detectors measure how often they raise a false alarm. The true value is ${c.F.hundred(c.params.rate)} out of 100: each dot says how many, after so many connections, still find ${en}.`,
      ];
    },
    { x: CONNECTIONS, y: ['quanti sbagliano ancora', 'how many are still wrong'] },
  ),
  sketch('series:1', ['Disegnatela voi: come scende, secondo voi, la parte di chi sbaglia ancora?', 'Draw it yourself: how do you think the share of those still wrong comes down?'], {
    given: 0.2,
    hide: ['series:0', 'series:2'],
    after: ['Si avvicina sempre di più a zero: a ogni connessione in più sbagliare di tanto diventa più difficile.', 'It gets closer and closer to zero: with every new connection, being off by that much gets harder.'],
  }),
  light('series:2', (c) => {
    const i = promised(c);
    const [promise, real] = [2, 1].map((k) => c.F.hundred(valuesOf(c, k)[i]));
    const n = c.F.int(c.data.x[i]);
    return [
      `La linea tratteggiata è una garanzia che vale sempre, di Chebyshev. Dopo ${n} connessioni promette che sbaglieranno al massimo ${promise} su 100: in realtà sono ${real}. È prudente, non precisa.`,
      `The dashed line is a guarantee that always holds, by Chebyshev. After ${n} connections it promises that at most ${promise} out of 100 will be wrong: in fact they are ${real}. It is cautious, not precise.`,
    ];
  }),
  move('epsilon', (p) => p.epsilon >= 0.02, (c) => [`Accontentatevi di una misura meno precisa: portate ε, lo sbaglio ammesso, a ${c.F.int(2)} punti.`, `Settle for a less precise measure: bring ε, the error allowed, to ${c.F.int(2)} points.`], {
    after: ['Adesso bastano molte meno connessioni. Vale anche al contrario: il doppio della precisione ne costa quattro volte tante.', 'Now far fewer connections are enough. It works the other way round, too: twice the precision costs four times as many.'],
  }),
  so(['Dipende da quanto si pretende. Il rischio non va mai via del tutto, ma con abbastanza dati diventa piccolo quanto si vuole: è la legge dei grandi numeri.', 'It depends on how much you ask for. The risk never goes away completely, but with enough data it gets as small as you like: that is the law of large numbers.']),
);

/** The two edges of the good zone: [the lower one, the upper one]. */
const zone = (c) => [hw.PATHS.shown + 1, hw.PATHS.shown].map((i) => valuesOf(c, i)[0]);
const BAND_LINES = Object.freeze([hw.PATHS.shown, hw.PATHS.shown + 1].map((i) => `series:${i}`));
const paths = guide(
  ['La stima, prima o poi, si ferma?', 'Does the estimate settle, sooner or later?'],
  look(['Venti rivelatori di attacchi, una linea per uno: dice quanti falsi allarmi ha dato fin lì, su 100 connessioni. Il valore si aggiorna a ogni connessione.', 'Twenty attack detectors, one line each: it says how many false alarms it has raised so far, out of 100 connections. The value is updated at every connection.'], { x: CONNECTIONS, y: ['falsi allarmi misurati', 'false alarms measured'] }),
  light(BAND_LINES, (c) => {
    const [lo, hi] = zone(c);
    return [
      `La linea rossa in mezzo è il valore vero, ${c.F.hundred((lo + hi) / 2)} su 100. Le due accanto chiudono la zona buona: uno sbaglio di ${c.F.hundred((hi - lo) / 2)} al massimo.`,
      `The red line in the middle is the true value, ${c.F.hundred((lo + hi) / 2)} out of 100. The two next to it bound the good zone: an error of ${c.F.hundred((hi - lo) / 2)} at most.`,
    ];
  }),
  watch(['Premete Avvia: come si muovono le linee all\'inizio, e come dopo?', 'Press Play: how do the lines move at the start, and how later?'], {
    after: (c) => [`All'inizio saltano: su ${c.F.int(10)} connessioni un solo falso allarme pesa tantissimo. Su ${c.F.int(10000)} non si nota nemmeno.`, `At the start they jump: out of ${c.F.int(10)} connections a single false alarm weighs a lot. Out of ${c.F.int(10000)} nobody would notice it.`],
  }),
  move('epsilon', (p) => p.epsilon <= 0.005, ['Adesso pretendete di più: trascinate verso il centro una delle due linee rosse esterne, finché la zona buona è la più stretta possibile.', 'Now ask for more: drag one of the two outer red lines towards the middle, until the good zone is as narrow as it gets.'], {
    handle: 'up',
    after: ['Le linee ci entrano lo stesso, solo più tardi.', 'The lines get in all the same, only later.'],
  }),
  so(['Sì. Per quanto si stringa la zona buona, prima o poi ogni linea ci entra e non ne esce più. Solo che nessuno sa dire quando.', 'Yes. However narrow the good zone, sooner or later every line gets in and never leaves it again. Only, nobody can say when.']),
);

/** Where the two lines are furthest apart: who is out now, and who will be out at least once from here on. */
const widest = (c) => valuesOf(c, 0).reduce((best, v, i) => (valuesOf(c, 1)[i] - v > valuesOf(c, 1)[best] - valuesOf(c, 0)[best] ? i : best), 0);
/** How many of a group, in words when it is everybody, or nearly. */
const howMany = (c, share) => (share >= 1 ? ['tutti', 'all of them'] : share > 0.985 ? ['quasi tutti', 'almost all of them'] : ofHundred(c, share));
const after = guide(
  ['Chi è nella zona buona può uscirne ancora?', 'Can one who is in the good zone leave it again?'],
  look(['Sono mille rivelatori, e si contano due cose: chi adesso è fuori dalla zona buona, e chi ne sarà fuori almeno una volta, da adesso in poi.', 'There are a thousand detectors, and two things are counted: who is out of the good zone now, and who will be out of it at least once, from now on.'], { x: CONNECTIONS, y: ['quanti rivelatori', 'how many detectors'] }),
  light('series:0', (c) => {
    const i = widest(c);
    const [it, en] = ofHundred(c, valuesOf(c, 0)[i]);
    return [`Questi sono fuori adesso: dopo ${c.F.int(c.data.x[i])} connessioni, ${it}. Gli altri sembrano a posto.`, `These are out now: after ${c.F.int(c.data.x[i])} connections, ${en}. The others look settled.`];
  }),
  sketch('series:1', ['Disegnate l\'altra linea: quanti saranno fuori almeno una volta, da quel momento in poi?', 'Draw the other line: how many will be out at least once, from that moment on?'], {
    given: 0.15,
    after: (c) => {
      const i = widest(c);
      const [it, en] = howMany(c, valuesOf(c, 1)[i]);
      return [`Dopo ${c.F.int(c.data.x[i])} connessioni sono ${it}: anche fra quelli che sembravano a posto, tanti escono di nuovo.`, `After ${c.F.int(c.data.x[i])} connections they are ${en}: many of those that looked settled go out again, too.`];
    },
  }),
  so(['Sì, e capita più spesso di quanto si pensi. Ma scende anche questa linea: da un certo punto in poi non esce più nessuno.', 'Yes, and it happens more often than one thinks. But this line comes down, too: from some point on nobody goes out any more.']),
);

// --- le successioni: quando una cosa rara smette

const RARE_ONES = (c) => [`Esce quasi sempre 0, e ogni tanto 1: al posto ${c.F.int(100)}, per esempio, 1 volta su ${c.F.int(100)}.`, `It is almost always 0, and now and then 1: at place ${c.F.int(100)}, for example, 1 time in ${c.F.int(100)}.`];
const NEVER_ENDING = ['Gli 1 diventano rari, ma non finiscono mai: per quanto si aspetti, ne arriva un altro.', 'The 1s get rare, but they never end: however long one waits, another one comes.'];
const sequences = guide(
  ['Una cosa sempre più rara, prima o poi, smette?', 'Does something ever rarer stop, sooner or later?'],
  look(['Dodici file di numeri. Ogni linea ne segue una, dal primo posto al millesimo: si guarda se i numeri, alla fine, si fermano.', 'Twelve rows of numbers. Each line follows one, from the first place to the thousandth: the question is whether the numbers settle in the end.'], { x: ['il posto nella fila', 'the place in the row'], y: ['il numero uscito', 'the number that came out'] }),
  tell(join(RARE_ONES, NEVER_ENDING), { when: (c) => c.params.sequence === 'bern1' }),
  move('sequence', (p) => p.sequence === 'bern1', join(['Scegliete Bernoulli(1/n).', 'Choose Bernoulli(1/n).'], RARE_ONES), { when: (c) => c.params.sequence !== 'bern1', after: NEVER_ENDING }),
  move('sequence', (p) => p.sequence === 'bern2', (c) => [`Ora scegliete Bernoulli(1/n²): qui, al posto ${c.F.int(100)}, un 1 esce solo 1 volta su ${c.F.int(10000)}.`, `Now choose Bernoulli(1/n²): here, at place ${c.F.int(100)}, a 1 comes out only 1 time in ${c.F.int(10000)}.`], {
    after: ['Dopo i primi posti quasi solo zeri: qui gli 1, a un certo punto, finiscono davvero.', 'After the first places, almost only zeros: here the 1s, at some point, really end.'],
  }),
  so(['Non sempre. Se diventa rara abbastanza in fretta, prima o poi smette. Se lo diventa piano, e ogni volta non dipende dalle altre, ricapiterà per sempre.', 'Not always. If it gets rare fast enough, sooner or later it stops. If it does so slowly, and each time does not depend on the others, it will happen again forever.']),
);

// --- in media quadratica

const mse = guide(
  ['Quanti dati servono per sbagliare la metà?', 'How much data does it take to be half as wrong?'],
  look(join(['Ogni pallino prende gli sbagli di mille rivelatori, li eleva al quadrato e ne fa la media.', 'Each dot takes the errors of a thousand detectors, squares them and averages them.'], POWERS), { x: CONNECTIONS, y: ['lo sbaglio, al quadrato', 'the error, squared'] }),
  light('series:1', ['La linea è una formula brevissima, p(1 - p)/n, e i pallini le stanno sopra: con 10 volte i dati, lo sbaglio al quadrato diventa un decimo.', 'The line is a very short formula, p(1 - p)/n, and the dots lie on it: with 10 times the data, the squared error becomes a tenth.']),
  pick(
    ['E per dimezzare lo sbaglio vero, non il suo quadrato, quanti dati servono?', 'And to halve the error itself, not its square, how much data does it take?'],
    [
      [['Il doppio', 'Twice as much'], false, ['Con il doppio si dimezza il quadrato, ma lo sbaglio scende di meno di un terzo: ne servono 4 volte tanti.', 'Twice as much halves the square, but the error falls by less than a third: it takes 4 times as much.']],
      [['4 volte tanti', '4 times as much'], true, ['La metà, al quadrato, fa un quarto: e per un quarto servono 4 volte i dati.', 'One half squared is a quarter: and for a quarter it takes 4 times the data.']],
      [['100 volte tanti', '100 times as much'], false, ['Con 100 volte i dati lo sbaglio diventa un decimo. Per la metà bastano 4 volte tanti.', 'With 100 times the data the error becomes a tenth. For one half, 4 times as much is enough.']],
    ],
  ),
  move('rate', (p) => p.rate >= 0.1, (c) => [`Ora fate dare più falsi allarmi: portate p al ${c.F.hundred(0.1)}%.`, `Now let there be more false alarms: bring p to ${c.F.hundred(0.1)}%.`], {
    after: ['La linea si alza: una cosa che cambia di più è più difficile da misurare. Ma scende allo stesso modo.', 'The line goes up: something that changes more is harder to measure. But it comes down in the same way.'],
  }),
  so(['Quattro volte tanti, sempre. La precisione costa cara: per uno sbaglio 10 volte più piccolo, 100 volte i dati.', 'Four times as much, always. Precision is expensive: for an error 10 times smaller, 100 times the data.']),
);

// --- in distribuzione: la campana

const clt = guide(
  ['Ogni somma finisce per fare una campana?', 'Does every sum end up as a bell?'],
  look(join(['Sommando tante cose dovute al caso, i risultati si dispongono a campana. Qui si vede quanto manca alla campana perfetta.', 'Adding up many things due to chance, the results arrange themselves into a bell. Here is how far they are from the perfect one.'], POWERS), { x: ['quante cose si sommano', 'how many things are added'], y: TO_THE_BELL }),
  light('series:2', (c) => {
    const [it, en] = ofHundred(c, valueAt(c, 2, 30));
    return [`Questi sono tempi di attesa fra un allarme e l'altro. Sommandone ${c.F.int(30)} la differenza è già di soli ${it}.`, `These are waiting times between one alarm and the next. Adding ${c.F.int(30)} of them, the difference is already only ${en}.`];
  }),
  light('series:0', (c) => {
    const [it, en] = ofHundred(c, valueAt(c, 0, 30));
    const { p } = c.params;
    const [are, sono] = p <= 0.1
      ? ['These are the false alarms: almost all zeros, and a few ones.', 'Questi sono i falsi allarmi: quasi tutti zeri, e qualche uno.']
      : [`These are zeros and ones: a one comes out ${c.F.hundred(p)} times out of 100.`, `Questi sono zeri e uni: un uno esce ${c.F.hundred(p)} volte su 100.`];
    return [`${sono} Con ${c.F.int(30)} la differenza è ancora di ${it}.`, `${are} With ${c.F.int(30)} the difference is still ${en}.`];
  }),
  light(['series:1', 'series:3'], ['Le linee tratteggiate sono due garanzie, una per colore: la differenza vera non le supera mai.', 'The dashed lines are two guarantees, one per colour: the true difference never goes above them.']),
  move('p', (p) => p.p >= 0.5, (c) => [`Ora zeri e uni alla pari, come testa o croce: portate p al ${c.F.hundred(0.5)}%.`, `Now zeros and ones even, like heads or tails: bring p to ${c.F.hundred(0.5)}%.`], {
    after: ['La linea si abbassa: più la partenza è equilibrata, prima arriva la campana.', 'The line goes down: the more balanced the start, the sooner the bell comes.'],
  }),
  so(['Sì, se le cose sono indipendenti e nessuna pesa troppo. Cambia la pazienza: più la partenza è sbilanciata, più cose bisogna sommare.', 'Yes, if the things are independent and none weighs too much. What changes is the patience: the more lopsided the start, the more things must be added.']),
);

const LAW = 'clt-law';
const SUMMANDS = 'clt-n';
/** What a single value of each law looks like, before adding anything. */
const ONE_VALUE = Object.freeze({
  exponential: ['Ecco la forma di partenza: tante attese brevi, poche lunghe. Con la campana non c\'entra niente.', 'Here is the starting shape: many short waits, few long ones. It has nothing to do with the bell.'],
  uniform: ['Ecco la forma di partenza: piatta, tutti i valori capitano allo stesso modo. Con la campana non c\'entra niente.', 'Here is the starting shape: flat, every value comes up just as often. It has nothing to do with the bell.'],
  bernoulli: ['Ecco la forma di partenza: una barra sola, perché esce quasi sempre zero. Con la campana non c\'entra niente.', 'Here is the starting shape: a single bar, because it is almost always zero. It has nothing to do with the bell.'],
  cauchy: ['Ecco la forma di partenza. Sembra una campana, ma i valori enormi sono così tanti che molti finiscono fuori dal grafico.', 'Here is the starting shape. It looks like a bell, but the huge values are so many that a lot of them fall outside the chart.'],
});
/** What adding many of them does. */
const MANY_VALUES = Object.freeze({
  bernoulli: ['Ci si avvicina, ma piano: sono quasi tutti zeri, e ne servono centinaia. Con le altre leggi la campana arriva molto prima.', 'It gets closer, but slowly: they are almost all zeros, and it takes hundreds. With the other laws the bell comes much sooner.'],
  cauchy: ['Non è cambiato niente: i valori enormi di Cauchy non sono rari, e sommare non basta.', 'Nothing has changed: the huge values of Cauchy are not rare, and adding is not enough.'],
});
const THE_BELL = ['Le barre si sono messe sulla campana. Nessuno l\'ha chiesto ai numeri: viene da sé, sommandoli.', 'The bars have settled on the bell. Nobody asked the numbers to: it comes by itself, adding them.'];
const cltTry = guide(
  ['Da dove salta fuori la campana?', 'Where does the bell come from?'],
  look((c) => [`Si sommano tanti numeri a caso, e lo si rifà ${c.F.int(view.CLT_TRY_REPS)} volte. Ogni barra raccoglie le somme di quel valore; la linea è la forma a cui dovrebbero arrivare.`, `Many random numbers are added up, ${c.F.int(view.CLT_TRY_REPS)} times over. Each bar collects the sums of that value; the line is the shape they should reach.`], { x: ['quanto vale la somma', 'what the sum is worth'], y: ['quante somme', 'how many sums'] }),
  move(SUMMANDS, (p) => p[SUMMANDS] === 1, ['Cominciate senza sommare niente: prendete un numero solo, n = 1.', 'Start without adding anything: take a single number, n = 1.'], { after: (c) => ONE_VALUE[c.params[LAW]] }),
  move(SUMMANDS, (p) => p[SUMMANDS] >= 30, (c) => [`Adesso sommatene almeno ${c.F.int(30)} alla volta.`, `Now add at least ${c.F.int(30)} of them at a time.`], { after: (c) => MANY_VALUES[c.params[LAW]] || THE_BELL }),
  move(LAW, (p) => p[LAW] === 'cauchy', ['Un\'ultima prova: scegliete Cauchy, una legge in cui i valori enormi non sono rari.', 'One last try: choose Cauchy, a law where huge values are not rare.'], {
    when: (c) => c.params[LAW] !== 'cauchy',
    after: ['Qui sommare non serve: la forma resta quella di partenza, per quanti numeri si sommino.', 'Here adding does not help: the shape stays the one of the start, however many numbers are added.'],
  }),
  move(LAW, (p) => p[LAW] !== 'cauchy', ['Un\'ultima prova: scegliete una qualunque delle altre leggi.', 'One last try: choose any of the other laws.'], {
    when: (c) => c.params[LAW] === 'cauchy',
    after: (c) => MANY_VALUES[c.params[LAW]] || THE_BELL,
  }),
  so(['Dal sommare tante cose indipendenti, se nessuna da sola pesa troppo. Per questo la campana si ritrova dappertutto, dagli errori di misura alle altezze.', 'From adding many independent things, when none of them alone weighs too much. That is why the bell is found everywhere, from errors of measure to heights.']),
);

// --- le collisioni

const numbersOf = (c) => 2 ** c.params['hash-bits'];
const sessionsOf = (c) => view.hashCount(c.params['hash-bits'], c.params['hash-size']);
const twins = (c) => valuesOf(c, 1)[0];
/** How many trials have been run: where the estimate ends. */
const trialsOf = (c) => valuesOf(c, 0).reduce((n, v, i) => (Number.isFinite(v) ? c.data.x[i] : n), 0);
const WHY_TWINS = (c) => {
  const m = sessionsOf(c);
  return [`Succede ${c.F.often(twins(c))}: ogni sessione si confronta con tutte le altre, e le coppie sono ${c.F.int((m * (m - 1)) / 2)}.`, `It happens ${c.F.often(twins(c))}: every session is compared with all the others, and the pairs are ${c.F.int((m * (m - 1)) / 2)}.`];
};
const hash = guide(
  ['Quanto è facile che due numeri a caso siano uguali?', 'How easily do two random numbers come out equal?'],
  look((c) => [`Un servizio dà a ogni sessione un numero a caso fra ${c.F.int(numbersOf(c))}. Ogni prova prende ${c.F.int(sessionsOf(c))} sessioni e guarda se due hanno lo stesso numero.`, `A service gives each session a random number out of ${c.F.int(numbersOf(c))}. Each trial takes ${c.F.int(sessionsOf(c))} sessions and checks whether two have the same number.`], { x: ['quante prove', 'how many trials'], y: ['quante con due uguali', 'how many with two equal'] }),
  pick(
    (c) => [`${c.F.int(sessionsOf(c))} sessioni e ${c.F.int(numbersOf(c))} numeri possibili: quante volte ce ne saranno due uguali?`, `${c.F.int(sessionsOf(c))} sessions and ${c.F.int(numbersOf(c))} possible numbers: how often will two be equal?`],
    [
      [['Di rado', 'Seldom'], (c) => twins(c) < 0.3, WHY_TWINS],
      [['Circa metà delle volte', 'About half of the time'], (c) => twins(c) >= 0.3 && twins(c) <= 0.7, WHY_TWINS],
      [['Quasi sempre', 'Almost always'], (c) => twins(c) > 0.7, WHY_TWINS],
    ],
    { hide: ['series:0', 'series:1'] },
  ),
  move('hash-more', (p, c) => trialsOf(c) >= 1000, (c) => [`Verificatelo: fate almeno ${c.F.int(1000)} prove.`, `Check it: run at least ${c.F.int(1000)} trials.`], {
    after: ['La linea balla, poi si ferma vicino al valore esatto, quello tratteggiato. Più prove si fanno, meno balla.', 'The line wobbles, then settles near the exact value, the dashed one. The more trials, the less it wobbles.'],
  }),
  so((c) => {
    const half = Math.round(hw.collisionMedian(c.params['hash-bits']));
    return [
      `Molto più di quanto sembri: con ${c.F.int(numbersOf(c))} numeri bastano ${c.F.int(half)} sessioni per averne due uguali una volta su due. Per questo i numeri usati davvero sono lunghissimi.`,
      `Much more than it seems: with ${c.F.int(numbersOf(c))} numbers, ${c.F.int(half)} sessions are enough to have two equal ones half of the time. That is why the numbers really used are so long.`,
    ];
  }),
);

// --- stimare quello che non si sa

const results = guide(
  ['Si può misurare bene senza sapere quanto i dati variano?', 'Can one measure well without knowing how much data vary?'],
  look(join(['Per dire quanto è sicura una misura si usa la campana. Ogni linea dice quanto la realtà ne è ancora lontana.', 'To say how sure a measure is, the bell is used. Each line says how far reality still is from it.'], POWERS), { x: ['quanti dati', 'how much data'], y: TO_THE_BELL }),
  light('series:0', ['Questo è il caso comodo: si sa già quanto i dati variano da una volta all\'altra.', 'This is the easy case: how much the data vary from one time to the next is already known.']),
  light('series:1', (c) => {
    const [known, estimated] = [0, 1].map((i) => c.F.hundred(valueAt(c, i, 30)));
    return known === estimated
      ? ['Questo è il caso vero: quanto variano, lo si stima dai dati stessi. Con p al 50% non costa quasi niente.', 'This is the real case: how much they vary is estimated from the data themselves. With p at 50% it costs almost nothing.']
      : [`Questo è il caso vero: quanto variano, lo si stima dai dati stessi. Con pochi dati si paga: con ${c.F.int(30)} si è a ${estimated} su 100 invece di ${known}.`, `This is the real case: how much they vary is estimated from the data themselves. With little data it costs: with ${c.F.int(30)} it is ${estimated} out of 100 instead of ${known}.`];
  }),
  find('last', {
    part: 'series:1',
    light: ['series:0', 'series:1'],
    quiet: true,
    text: ['Trovate l\'ultimo punto a destra di queste due linee: passateci sopra, o toccatelo.', 'Find the last point on the right of these two lines: move over it, or tap it.'],
    after: (c) => [`Con ${c.F.int(last(c.data.x))} dati le due linee sono quasi una sola: ${c.F.hundred(last(valuesOf(c, 0)))} e ${c.F.hundred(last(valuesOf(c, 1)))} su 100.`, `With ${c.F.int(last(c.data.x))} values the two lines are almost one: ${c.F.hundred(last(valuesOf(c, 0)))} and ${c.F.hundred(last(valuesOf(c, 1)))} out of 100.`],
  }),
  light('series:2', ['E questa è un\'altra stima ancora, quella di un ritmo: quanti allarmi al minuto. Anche lei va verso la campana, con lo stesso passo.', 'And this is yet another estimate, the one of a pace: how many alarms per minute. It goes towards the bell, too, at the same pace.']),
  so(['Sì, se i dati sono abbastanza. Finché sono pochi si paga qualcosa; con tanti, stimare quanto variano vale come saperlo. È quello che fanno tutti i sondaggi.', 'Yes, with enough of them. While they are few it costs something; with many, estimating how much they vary is as good as knowing it. It is what every opinion poll does.']),
);

// ---------------------------------------------------------------------------
// 1.8 - 1.11 La radice di n
// ---------------------------------------------------------------------------

const root = guide(
  ['Con più dati l\'errore cresce o diminuisce?', 'With more data, does the error grow or shrink?'],
  look(join(['Si contano i falsi allarmi fra tante connessioni. Di quanto può sbagliare il conteggio? E la percentuale?', 'False alarms are counted among many connections. How far off can the count be? And the percentage?'], POWERS), { x: HOW_MANY_CONNECTIONS, y: USUAL_ERROR }),
  light(['series:0', 'series:1'], ['Questo è lo sbaglio del conteggio: cresce, ma piano. Con 100 volte le connessioni diventa solo 10 volte più grande.', 'This is the error of the count: it grows, but slowly. With 100 times the connections it gets only 10 times larger.']),
  pick(
    ['100 volte le connessioni, ma solo 10 volte lo sbaglio: perché?', '100 times the connections, but only 10 times the error: why?'],
    [
      [['I casi in più e quelli in meno si compensano', 'Too many here and too few there cancel out'], true, ['Quasi del tutto: quello che resta cresce come la radice quadrata dei dati, e la radice di 100 è 10.', 'Almost completely: what is left grows like the square root of the data, and the square root of 100 is 10.']],
      [['Contando si impara a sbagliare meno', 'By counting one learns to be less wrong'], false, ['Nessuno impara: ogni connessione è nuova. È che i casi in più e quelli in meno si compensano, quasi del tutto.', 'Nobody learns: every connection is new. It is that too many here and too few there cancel out, almost completely.']],
    ],
  ),
  sketch('series:3', ['Ora la percentuale, cioè il conteggio diviso per le connessioni. Disegnate il suo sbaglio.', 'Now the percentage, that is the count divided by the connections. Draw its error.'], {
    given: 0.2,
    hide: 'series:2',
    after: ['Scende con lo stesso passo: con 100 volte le connessioni diventa 10 volte più piccolo.', 'It comes down at the same pace: with 100 times the connections it gets 10 times smaller.'],
  }),
  so(['Tutti e due: il conteggio sbaglia di più, la percentuale di meno. Il passo, per l\'uno e per l\'altra, è la radice di n: per questo √n è in tanti teoremi.', 'Both: the count is off by more, the percentage by less. The pace, for one and for the other, is the square root of n: that is why √n is in so many theorems.']),
);

// --- la scala giusta: lo stesso cursore, tre quantita' di dati

const SCALE = 'scale';
const alphaOf = (p) => hw.SCALE_ALPHAS[p[SCALE]];
const ERRORS = { x: ['di quanto è sbagliata', 'how far off it is'], y: ['quante volte', 'how many times'] };
/** How many of the means are outside the chart, out of all. */
const lostOf = (c) => 1 - c.data.bars.reduce((s, b) => s + b.count, 0) / hw.SCALE_REPS;
const WAITS = (n) => (c) => [`Si fa la media di ${c.F.int(n)} attese, che di solito durano 1 minuto: quasi mai viene proprio 1. Ogni barra raccoglie le volte con quell'errore.`, `Take the average of ${c.F.int(n)} waits, which usually last 1 minute: it is hardly ever exactly 1. Each bar collects the times with that error.`];
/** The step that takes the magnifying glass away, and what one sees then. */
const trueSize = (seen) => move(SCALE, (p) => alphaOf(p) === 0, ['Il cursore ingrandisce gli errori. Vedeteli come sono davvero: portate α a 0.', 'The slider magnifies the errors. See them as they really are: bring α to 0.'], { after: seen });

const scaleSmall = guide(
  ['Di quanto sbaglia una media?', 'How far off is an average?'],
  look(join(WAITS(10), TALLER), ERRORS),
  trueSize((c) => [`Questi sono gli errori veri: di solito circa ${c.F.num(Math.sqrt(1 / 10), 2)} minuti, in più o in meno.`, `These are the true errors: usually about ${c.F.num(Math.sqrt(1 / 10), 2)} minutes, above or below.`]),
  so(['Con 10 dati, di circa un terzo. Gli altri due grafici rifanno lo stesso gioco con 100 e con 1.000: guardate quanto si stringono le barre.', 'With 10 values, by about a third. The other two charts play the same game with 100 and with 1,000: see how much narrower the bars get.']),
);

const scaleMedium = guide(
  ['E con dieci volte i dati?', 'And with ten times the data?'],
  look(join(WAITS(100), TALLER), ERRORS),
  pick(
    ['I dati sono 10 volte quelli del grafico con n = 10. E l\'errore?', 'There is 10 times the data of the chart with n = 10. And the error?'],
    [
      [['È 10 volte più piccolo', 'It is 10 times smaller'], false, ['Sarebbe bello: è solo circa 3 volte più piccolo, la radice di 10.', 'That would be nice: it is only about 3 times smaller, the square root of 10.']],
      [['È circa 3 volte più piccolo', 'It is about 3 times smaller'], true, ['3 volte, cioè la radice di 10: per questo raccogliere dati conviene, ma sempre meno.', '3 times, that is the square root of 10: that is why collecting data pays, but less and less.']],
      [['È lo stesso', 'It is the same'], false, ['Così sembra, perché il grafico ingrandisce. Davvero è circa 3 volte più piccolo, la radice di 10.', 'So it seems, because the chart magnifies. Really it is about 3 times smaller, the square root of 10.']],
    ],
  ),
  trueSize((c) => [`Ecco: le barre si stringono intorno allo zero. Di solito si sbaglia di circa ${c.F.num(Math.sqrt(1 / 100), 1)} minuti.`, `There: the bars gather around zero. Usually it is off by about ${c.F.num(Math.sqrt(1 / 100), 1)} minutes.`]),
  so(['L\'errore si riduce, ma meno di quanto si spera: per averlo 10 volte più piccolo servono 100 volte i dati.', 'The error shrinks, but less than one hopes: to have it 10 times smaller it takes 100 times the data.']),
);

const scaleLarge = guide(
  ['Quanto va ingrandito un errore per vederne la forma?', 'How much must an error be magnified to see its shape?'],
  look((c) => [`Con ${c.F.int(1000)} dati l'errore è minuscolo, e per vederlo lo si moltiplica per n elevato ad α. Il cursore decide quanto.`, `With ${c.F.int(1000)} values the error is tiny, and to see it one multiplies it by n to the power α. The slider decides how much.`], { x: ['l\'errore ingrandito', 'the error, magnified'], y: ERRORS.y }),
  move(SCALE, (p) => alphaOf(p) === 1, ['Cominciate esagerando: portate α a 1.', 'Start by overdoing it: bring α to 1.'], {
    after: (c) => {
      const [it, en] = ofHundred(c, lostOf(c));
      return [`Troppo: ${it} finiscono fuori dal grafico.`, `Too much: ${en} end up outside the chart.`];
    },
  }),
  move(SCALE, (p) => alphaOf(p) === 0.5, (c) => [`Ora a metà strada: portate α a ${c.F.plain(0.5)}.`, `Now halfway: bring α to ${c.F.plain(0.5)}.`], {
    after: ['Le barre riempiono la campana. E guardate gli altri due grafici: la forma è la stessa, anche con 10 dati e con 100.', 'The bars fill the bell. And look at the other two charts: the shape is the same, with 10 values and with 100, too.'],
  }),
  so(['Della radice dei dati, né più né meno. Solo così la forma resta la stessa con 10, 100 o 1.000 dati: è la scala del teorema del limite centrale.', 'By the square root of the data, no more and no less. Only then does the shape stay the same with 10, 100 or 1,000 values: it is the scale of the central limit theorem.']),
);

// --- gli allarmi a raffica

const cellsOf = (c) => Array.from(c.data.cells);
const alarmsOf = (c) => cellsOf(c).reduce((n, v) => n + v, 0);
/** The longest run of alarms in a row: the places of its cells. */
function longestBurst(c) {
  let best = [];
  let now = [];
  cellsOf(c).forEach((v, i) => {
    now = v ? [...now, i] : [];
    if (now.length > best.length) best = now;
  });
  return best;
}
const ONE_PER_CONNECTION = ['Ogni quadretto è una connessione, in fila come le parole di una pagina. I rossi sono falsi allarmi.', 'Each square is a connection, in a row like the words on a page. The red ones are false alarms.'];
const stripIndependent = guide(
  ['Allarmi vicini fra loro vogliono dire qualcosa?', 'Do alarms close to each other mean something?'],
  tell(join(ONE_PER_CONNECTION, ['Qui nessuno sa degli altri.', 'Here none knows about the others.'])),
  find((c) => ({ index: cellsOf(c).indexOf(1) }), {
    quiet: true,
    text: ['Trovate il primo allarme: passateci sopra, o toccatelo.', 'Find the first alarm: move over it, or tap it.'],
    after: (c) => {
      const first = cellsOf(c).indexOf(1);
      return [`Arriva dopo ${c.F.int(first)} connessioni tranquille. Gli altri ${c.F.int(alarmsOf(c) - 1)} stanno tutti nelle ultime ${c.F.int(cellsOf(c).length - first - 1)}.`, `It comes after ${c.F.int(first)} quiet connections. The other ${c.F.int(alarmsOf(c) - 1)} are all in the last ${c.F.int(cellsOf(c).length - first - 1)}.`];
    },
  }),
  so(['Non per forza. Anche quando ognuno capita per conto suo, il caso lascia lunghi silenzi e poi dei mucchietti.', 'Not necessarily. Even when each one happens on its own, chance leaves long silences and then little clusters.']),
);

const RHO = 'rho';
const inBursts = (p) => hw.BURST_RHOS[p[RHO]] >= 0.9;
const HIGH_RHO = (c) => [`Portate la correlazione ad almeno ${c.F.plain(0.9)}.`, `Bring the correlation to at least ${c.F.plain(0.9)}.`];
const stripBursts = guide(
  ['E se un allarme ne tirasse un altro?', 'What if one alarm brought on another?'],
  tell(join(ONE_PER_CONNECTION, ['Qui, quando uno suona, è più facile che suoni anche il successivo.', 'Here, when one goes off, the next is more likely to go off, too.'])),
  move(RHO, inBursts, HIGH_RHO, { after: ['Ora arrivano a raffiche: lunghi silenzi, e poi tanti di fila.', 'Now they come in bursts: long silences, and then many in a row.'] }),
  find((c) => longestBurst(c).map((index) => ({ index })), {
    quiet: true,
    text: ['Trovate la raffica più lunga: passate su uno dei suoi quadretti, o toccatelo.', 'Find the longest burst: move over one of its squares, or tap it.'],
    after: (c) => (longestBurst(c).length > 1
      ? [`Sono ${c.F.int(longestBurst(c).length)} allarmi di fila, ma raccontano una cosa sola: è successo qualcosa, una volta.`, `They are ${c.F.int(longestBurst(c).length)} alarms in a row, but they tell one thing only: something happened, once.`]
      : ['Qui la più lunga è di un allarme solo: gli allarmi sono indipendenti.', 'Here the longest is a single alarm: the alarms are independent.']),
  }),
  so((c) => {
    const [it, en] = ofHundred(c, hw.FALSE_ALARMS.rate);
    return [`Arriverebbero a raffiche. Alla lunga sono tanti quanti prima, ${it}; ma cento allarmi della stessa raffica non sono cento prove, sono una.`, `They would come in bursts. In the long run they are as many as before, ${en}; but a hundred alarms of the same burst are not a hundred pieces of evidence, they are one.`];
  }),
);

/** How many times larger the error is with bursts, and how many independent connections these are worth. */
const inflation = (c) => last(valuesOf(c, 1)) / last(valuesOf(c, 0));
const burstError = guide(
  ['Dati che si somigliano valgono di meno?', 'Are data that resemble each other worth less?'],
  look(join(['Si misura quanti falsi allarmi ci sono su 100 connessioni. Di quanto si sbaglia?', 'One measures how many false alarms there are in 100 connections. How far off is the measure?'], POWERS), { x: HOW_MANY_CONNECTIONS, y: USUAL_ERROR }),
  light('series:0', ['Se gli allarmi capitano ognuno per conto suo, lo sbaglio scende così.', 'If the alarms happen each on its own, the error comes down like this.']),
  move(RHO, inBursts, join(['Adesso fateli arrivare a raffiche.', 'Now let them come in bursts.'], HIGH_RHO), {
    after: (c) => [`L'altra linea si alza: con le raffiche si sbaglia ${c.F.fold(inflation(c))} volte tanto.`, `The other line goes up: with bursts the error is ${c.F.fold(inflation(c))} times as large.`],
  }),
  so((c) => {
    const n = last(c.data.x);
    const worth = Number((n / inflation(c) ** 2).toPrecision(2));
    return worth < 0.9 * n
      ? [`Sì: se un allarme ne tira un altro, ${c.F.int(n)} connessioni ne valgono circa ${c.F.int(worth)} indipendenti. Contano le notizie nuove, non le righe del registro.`, `Yes: if one alarm brings on another, ${c.F.int(n)} connections are worth about ${c.F.int(worth)} independent ones. What counts is fresh news, not the lines of the log.`]
      : ['Sì, quando uno ne tira un altro: contano le notizie nuove, non le righe del registro. Qui, invece, gli allarmi sono indipendenti.', 'Yes, when one brings on another: what counts is fresh news, not the lines of the log. Here, instead, the alarms are independent.'];
  }),
);

// --- le code pesanti

const cauchy = guide(
  ['Una media si ferma sempre, prima o poi?', 'Does an average always settle, sooner or later?'],
  look(['Otto medie, aggiornate a ogni numero nuovo. I numeri vengono da una legge, quella di Cauchy, in cui ogni tanto ne arriva uno enorme.', 'Eight averages, updated at every new number. The numbers come from a law, the one of Cauchy, where now and then a huge one comes.'], { x: ['quanti numeri finora', 'how many numbers so far'], y: ['la media finora', 'the average so far'] }),
  watch(['Premete Avvia e tenete d\'occhio una linea qualsiasi.', 'Press Play and keep an eye on any line.'], {
    after: ['Ogni tanto fa un salto: è arrivato un numero enorme, e da solo ha spostato la media di tutti.', 'Now and then it jumps: a huge number has come, and by itself it has moved the average of all.'],
  }),
  move(null, moved('seed'), ['È stato solo un caso? Premete Nuovo campione, qui sopra, per averne otto altre.', 'Was it just chance? Press New sample, above the chart, for eight more.'], {
    after: ['Altri salti, in altri punti: non si calmano mai.', 'More jumps, in other places: they never calm down.'],
  }),
  so(['No. Se i valori enormi non sono abbastanza rari la media non si ferma mai, nemmeno con milioni di dati. Per casi così c\'è la mediana, il valore che sta a metà.', 'No. If huge values are not rare enough the average never settles, not even with millions of values. For cases like this there is the median, the value in the middle.']),
);

const WHY_LOW = (c) => {
  const { n, top10 } = hw.bytesFacts();
  const [it, en] = ofHundred(c, top10);
  return [`Le 10 connessioni più grandi, su ${c.F.int(n)}, fanno ${it} di tutti i byte. Di solito non capitano, e la media resta bassa.`, `The 10 largest connections, out of ${c.F.int(n)}, make up ${en} of all the bytes. Usually they do not come up, and the average stays low.`];
};
/** How many of the means fall below the right value. */
const lowOf = (c) => c.data.bars.reduce((s, b) => s + (b.to <= 1e-9 ? b.count : 0), 0) / hw.BYTES_REPS;
const bytes = guide(
  ['Mille dati bastano sempre?', 'Are a thousand values always enough?'],
  look(join((c) => [`Si prendono ${c.F.int(c.params.n)} connessioni vere, a caso, e si fa la media dei loro byte; poi si ricomincia, ${c.F.int(hw.BYTES_REPS)} volte. Ogni barra raccoglie le medie di quel valore.`, `Take ${c.F.int(c.params.n)} real connections, at random, and average their bytes; then start again, ${c.F.int(hw.BYTES_REPS)} times. Each bar collects the averages of that value.`], TALLER), { x: ['la media; 0 è quella giusta', 'the average; 0 is the right one'], y: ['quante volte', 'how many times'] }),
  light('curve', ['Questa è la campana, con il centro sul valore giusto: le barre dovrebbero stare qui sotto.', 'This is the bell, with its centre on the right value: the bars should lie under it.']),
  find('max', {
    part: 'bars',
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) => {
      const [it, en] = ofHundred(c, lowOf(c));
      return [`È a sinistra del centro: ${it} di queste medie sono troppo basse.`, `It is to the left of the centre: ${en} of these averages are too low.`];
    },
  }),
  pick(
    ['Perché la media viene quasi sempre troppo bassa?', 'Why is the average almost always too low?'],
    [
      [['Mancano le poche connessioni enormi', 'The few huge connections are missing'], true, WHY_LOW],
      [['È solo sfortuna', 'It is just bad luck'], false, WHY_LOW],
      [['Qualcuno ha sbagliato i conti', 'Somebody got the sums wrong'], false, WHY_LOW],
    ],
  ),
  so((c) => {
    const needed = c.F.int(Number(hw.bytesFacts().needed.toPrecision(2)));
    return [`No. Quando pochi valori enormi fanno gran parte della media, mille non bastano: qui la garanzia matematica ne chiede circa ${needed}. Prima di fidarsi di una media, si guardano i valori più grandi.`, `No. When a few huge values make up a large part of the average, a thousand are not enough: here the mathematical guarantee asks for about ${needed}. Before trusting an average, look at the largest values.`];
  }),
);

// --- quanto in fretta

const FIVE_THOUSAND = 5000;
const speed = guide(
  ['Quanto in fretta sbagliare diventa impossibile?', 'How fast does being wrong become impossible?'],
  look(
    (c) => {
      const [it, en] = ofHundred(c, c.params.epsilon);
      return [`La linea continua è la probabilità che la misura sbagli di oltre ${it}. Ogni riga della griglia vale 1.000 volte quella sotto.`, `The solid line is the probability that the measure is off by more than ${en}. Every line of the grid is worth 1,000 times the one below.`];
    },
    { x: ['quanti dati', 'how much data'], y: ['probabilità di sbagliare', 'probability of being wrong'] },
  ),
  light('series:0', (c) => [`Prima scende piano, poi si tuffa: con ${c.F.int(FIVE_THOUSAND)} dati sbagliare di tanto capita ${c.F.often(valueAt(c, 0, FIVE_THOUSAND))}.`, `First it comes down slowly, then it dives: with ${c.F.int(FIVE_THOUSAND)} values being that wrong happens ${c.F.often(valueAt(c, 0, FIVE_THOUSAND))}.`]),
  light('series:1', (c) => [`Questa è la garanzia di Chebyshev. Vale per qualunque cosa si misuri, e per questo è prudente: con gli stessi dati dice soltanto "al massimo ${c.F.often(valueAt(c, 1, FIVE_THOUSAND))}".`, `This is the guarantee by Chebyshev. It holds for anything one measures, and so it is cautious: with the same data it only says "at most ${c.F.often(valueAt(c, 1, FIVE_THOUSAND))}".`]),
  light('series:2', ['Questa, di Hoeffding, sa una cosa in più: ogni valore sta fra 0 e 1. Le basta per tuffarsi anche lei, solo più tardi.', 'This one, by Hoeffding, knows one more thing: every value lies between 0 and 1. That is enough for it to dive as well, only later.']),
  move('epsilon', (p) => p.epsilon >= 0.02, (c) => [`Accontentatevi di una misura meno precisa: portate ε a ${c.F.int(2)} punti.`, `Settle for a less precise measure: bring ε to ${c.F.int(2)} points.`], {
    after: ['Tutte le linee si tuffano prima: chi pretende meno fa molto più in fretta.', 'All the lines dive sooner: who asks for less gets there much faster.'],
  }),
  so(['Mai del tutto impossibile, ma oltre un certo numero di dati il rischio crolla. Le garanzie valgono per tutti i casi: per questo promettono meno di quello che succede.', 'Never quite impossible, but beyond a certain amount of data the risk collapses. The guarantees hold in every case: that is why they promise less than what happens.']),
);

// ---------------------------------------------------------------------------
// 2. Bayes
// ---------------------------------------------------------------------------

const countsOf = (c) => c.data.counts;
const sumOf = (list) => list.reduce((s, v) => s + v, 0);

// --- le scoperte di mille esperimenti

/** The discoveries announced, and the share of them that are blunders. */
const announced = (c) => countsOf(c)[0] + countsOf(c)[2];
const blunders = (c) => (announced(c) ? countsOf(c)[2] / announced(c) : 0);
const WHY_BLUNDERS = (c) => {
  const [it, en] = ofHundred(c, blunders(c));
  return [`Sono abbagli ${c.F.int(countsOf(c)[2])} su ${c.F.int(announced(c))}, cioè ${it}. Dove non c'era niente il caso inganna di rado, ma quegli esperimenti sono tanti.`, `${c.F.int(countsOf(c)[2])} out of ${c.F.int(announced(c))} are blunders, that is ${en}. Where there was nothing chance seldom fools the test, but those experiments are many.`];
};
const discovery = guide(
  ['Di una scoperta annunciata, quanto ci si può fidare?', 'How far can an announced discovery be trusted?'],
  tell((c) => [`Ogni quadretto è un esperimento, ${c.F.int(c.data.total)} in tutto. Solo in ${c.F.int(countsOf(c)[0] + countsOf(c)[1])} c'era davvero qualcosa da scoprire.`, `Each square is an experiment, ${c.F.int(c.data.total)} in all. Only in ${c.F.int(countsOf(c)[0] + countsOf(c)[1])} was there really something to discover.`]),
  light(['cat:0', 'cat:1'], (c) => [`Eccoli: ${c.F.int(countsOf(c)[0])} l'hanno trovato, e ${c.F.int(countsOf(c)[1])} se lo sono lasciato scappare.`, `Here they are: ${c.F.int(countsOf(c)[0])} found it, and ${c.F.int(countsOf(c)[1])} let it slip.`]),
  light('cat:2', (c) => [`Questi ${c.F.int(countsOf(c)[2])} invece sono abbagli: non c'era niente, ma il caso ha ingannato l'esperimento, e la scoperta è stata annunciata lo stesso.`, `These ${c.F.int(countsOf(c)[2])} are blunders instead: there was nothing, but chance fooled the experiment, and the discovery was announced all the same.`]),
  pick(
    (c) => [`Le scoperte annunciate sono ${c.F.int(announced(c))}. Quante sono abbagli?`, `The discoveries announced are ${c.F.int(announced(c))}. How many are blunders?`],
    [
      [['Meno di 10 su 100', 'Fewer than 10 out of 100'], (c) => blunders(c) < 0.1, WHY_BLUNDERS],
      [['Fra 10 e 50 su 100', 'Between 10 and 50 out of 100'], (c) => blunders(c) >= 0.1 && blunders(c) <= 0.5, WHY_BLUNDERS],
      [['Più della metà', 'More than half'], (c) => blunders(c) > 0.5, WHY_BLUNDERS],
    ],
  ),
  move('real', (p) => hw.DISCOVERY_REALS[p.real] <= 0.02, (c) => [`Ora cercate qualcosa di molto più raro: portate gli effetti veri al ${c.F.hundred(0.02)}%, o meno.`, `Now look for something much rarer: bring the real effects to ${c.F.hundred(0.02)}%, or less.`], {
    after: (c) => {
      const [it, en] = ofHundred(c, blunders(c));
      return [`Adesso sono abbagli ${it}, eppure l'esperimento è sempre lo stesso.`, `Now ${en} are blunders, and yet the experiment is the same as before.`];
    },
  }),
  so(['Dipende da quanto era probabile prima di cercarla. Se si cercano cose rare, anche con un metodo severo tante scoperte sono abbagli: per questo si ripetono gli esperimenti.', 'It depends on how likely it was before looking for it. When looking for rare things, even with a strict method many discoveries are blunders: that is why experiments are repeated.']),
);

// --- la verosimiglianza

const DAY_ONE = view.priorData('day1');
const likelihood = guide(
  ['Quali valori spiegano bene i dati?', 'Which values explain the data well?'],
  look(['Un\'azienda manda finte e-mail di truffa ai dipendenti e conta chi clicca. Ogni curva dice quanto bene ogni percentuale spiega quello che si è visto.', 'A company sends fake scam e-mails to its employees and counts who clicks. Each curve says how well each percentage explains what was seen.'], { x: CLICKERS, y: ['quanto bene spiega i dati', 'how well it explains the data'] }),
  find('max', {
    part: 'series:0',
    light: 'series:0',
    quiet: true,
    text: ['Questa è la curva del primo giorno. Trovate la sua cima: passateci sopra, o toccatela.', 'This is the curve of the first day. Find its top: move over it, or tap it.'],
    after: (c) => [`È a ${c.F.plain(100 * summitOf(c, 0))} su 100: proprio quello che si è visto, ${c.F.int(DAY_ONE.clicks)} clic su ${c.F.int(DAY_ONE.sent)} e-mail.`, `It is at ${c.F.plain(100 * summitOf(c, 0))} out of 100: exactly what was seen, ${c.F.int(DAY_ONE.clicks)} clicks out of ${c.F.int(DAY_ONE.sent)} e-mails.`],
  }),
  move('days', (p) => p.days === 1, ['Tenete solo il primo giorno: portate il cursore a sinistra.', 'Keep only the first day: bring the slider to the left.'], {
    after: ['Ora le due curve sono la stessa, ed è larga: anche 10 o 25 su 100 restano possibili.', 'Now the two curves are the same, and it is wide: 10 or 25 out of 100 are still possible, too.'],
  }),
  move('days', (p) => p.days >= 10, (c) => [`Adesso aggiungete un giorno alla volta, fino a ${c.F.int(10)}.`, `Now add one day at a time, up to ${c.F.int(10)}.`], {
    after: ['La curva si è stretta e spostata: 25 su 100, adesso, non spiega più niente.', 'The curve has narrowed and moved: 25 out of 100, by now, explains nothing any more.'],
  }),
  so(['Quelli sotto la parte alta della curva: tanti con pochi dati, pochi con tanti. Questa curva si chiama verosimiglianza.', 'Those under the high part of the curve: many with few data, few with many. This curve is called the likelihood.']),
);

// --- l'allarme e la sua regolazione

/** When the alarm goes off, how often it is an attack. */
const trust = (c) => {
  const [seen, , wrong] = countsOf(c);
  return seen + wrong ? seen / (seen + wrong) : 0;
};
const WHY_ALARM = (c) => {
  const [seen, , wrong] = countsOf(c);
  return [`Suona ${c.F.int(seen + wrong)} volte, e solo ${c.F.int(seen)} sono attacchi: ${c.F.hundred(trust(c))} su 100. Le connessioni normali sono così tante che i loro pochi falsi allarmi vincono.`, `It goes off ${c.F.int(seen + wrong)} times, and only ${c.F.int(seen)} are attacks: ${c.F.hundred(trust(c))} out of 100. Normal connections are so many that their few false alarms win.`];
};
const seenShare = (c) => countsOf(c)[0] / (countsOf(c)[0] + countsOf(c)[1]);
const alarm = guide(
  ['Suona l\'allarme: è davvero un attacco?', 'The alarm goes off: is it really an attack?'],
  tell((c) => [`Ogni quadretto è una connessione, ${c.F.int(c.data.total)} in tutto. Gli attacchi sono solo ${c.F.int(countsOf(c)[0] + countsOf(c)[1])}.`, `Each square is a connection, ${c.F.int(c.data.total)} in all. The attacks are only ${c.F.int(countsOf(c)[0] + countsOf(c)[1])}.`]),
  light(['cat:0', 'cat:1'], (c) => [`Eccoli. L'allarme è bravo: ne vede ${c.F.int(countsOf(c)[0])} e ne perde ${c.F.int(countsOf(c)[1])}.`, `Here they are. The alarm is good: it sees ${c.F.int(countsOf(c)[0])} and misses ${c.F.int(countsOf(c)[1])}.`]),
  light('cat:2', (c) => [`Queste invece sono connessioni normali che lo fanno suonare per sbaglio: ${c.F.int(countsOf(c)[2])}.`, `These instead are normal connections that set it off by mistake: ${c.F.int(countsOf(c)[2])}.`]),
  pick(
    ['Allora, quando suona, quanto spesso è un attacco?', 'So, when it goes off, how often is it an attack?'],
    [
      [(c) => [0, 1].map(() => c.F.often(seenShare(c))), false, WHY_ALARM],
      [['Metà delle volte', 'Half of the times'], false, WHY_ALARM],
      [(c) => [0, 1].map(() => c.F.often(trust(c))), true, WHY_ALARM],
    ],
  ),
  so(['Di solito no, anche con un allarme ottimo: gli attacchi sono troppo rari. Per capire un allarme bisogna sapere anche quanto è raro quello che cerca.', 'Usually not, even with an excellent alarm: attacks are too rare. To understand an alarm one must also know how rare the thing it looks for is.']),
);

const NOW_TRUE = (c) => [`Adesso, quando suona, è un attacco ${c.F.often(trust(c))}.`, `Now, when it goes off, it is an attack ${c.F.often(trust(c))}.`];
const alarmTry = guide(
  ['Come si fa un allarme di cui fidarsi?', 'How do you make an alarm one can trust?'],
  light(['cat:0', 'cat:2'], join(['Stesse connessioni, ma ora l\'allarme lo regolate voi. Qui sono accese quelle che lo fanno suonare: attacchi veri e falsi allarmi.', 'The same connections, but now you tune the alarm. Lit here are those that set it off: real attacks and false alarms.'], NOW_TRUE)),
  move('sensitivity', (p) => hw.ALARM_SENSITIVITIES[p.sensitivity] >= 0.99, (c) => [`Prima idea: fargli vedere quasi tutti gli attacchi. Portate la sensibilità ad almeno il ${c.F.hundred(0.99)}%.`, `First idea: let it see almost all the attacks. Bring the sensitivity to at least ${c.F.hundred(0.99)}%.`], {
    after: (c) => join(NOW_TRUE, countsOf(c)[2] > countsOf(c)[0] ? ['Non basta: i falsi allarmi sono ancora più degli attacchi.', 'It is not enough: false alarms still outnumber the attacks.'] : null)(c),
  }),
  move('fpr', (p) => hw.ALARM_FPRS[p.fpr] <= 0.001, (c) => [`Seconda idea: fargli gridare al lupo di meno. Portate i falsi positivi allo ${c.F.hundred(0.001)}%, o meno.`, `Second idea: let it cry wolf less often. Bring the false positives to ${c.F.hundred(0.001)}%, or less.`], {
    after: join(NOW_TRUE, ['Contava di più questo, perché le connessioni normali sono tantissime.', 'This mattered more, because normal connections are so many.']),
  }),
  move('base', (p) => hw.ALARM_BASES[p.base] <= 0.0002, (c) => [`E se gli attacchi fossero rarissimi? Portate il tasso di base allo ${c.F.plain(0.02)}%, ${c.F.int(2)} su ${c.F.int(10000)}, o meno.`, `And if attacks were extremely rare? Bring the base rate to ${c.F.plain(0.02)}%, ${c.F.int(2)} in ${c.F.int(10000)}, or less.`], {
    after: NOW_TRUE,
  }),
  so(['Togliendo i falsi allarmi, molto più che prendendo qualche attacco in più. E se gli attacchi sono rarissimi non basta nemmeno questo: serve un secondo controllo.', 'By removing false alarms, much more than by catching a few more attacks. And if attacks are extremely rare not even this is enough: a second check is needed.']),
);

// --- gli indizi di un investigatore

const [PHISHING, EXPLOIT, BREACH] = [0, 1, 2];
const [BEFORE, ALARMED, SIGNED, LOGGED] = [0, 1, 2, 3];
const chance = (c, cause, clue) => c.F.hundred(valuesOf(c, cause)[clue]);
const WHY_LESS = (c) => [`Da ${chance(c, PHISHING, ALARMED)} a ${chance(c, PHISHING, SIGNED)} su 100: trovato un colpevole, l'altro diventa superfluo. Nessuno lo ha scagionato, ma non serve più.`, `From ${chance(c, PHISHING, ALARMED)} to ${chance(c, PHISHING, SIGNED)} out of 100: once a culprit is found, the other becomes unnecessary. Nobody cleared it, but it is no longer needed.`];
const network = guide(
  ['Come cambia idea un investigatore?', 'How does an investigator change their mind?'],
  look(['Un computer dà segni strani. A ogni indizio, da sinistra a destra, si rifanno i conti su che cosa è successo.', 'A computer shows strange signs. At every clue, from left to right, the sums about what happened are done again.'], { x: ['un indizio dopo l\'altro', 'one clue after another'], y: ['quanto è probabile', 'how likely it is'] }),
  light(`series:${BREACH}`, (c) => [`Queste barre dicono quanto è probabile che sia stato violato: ${chance(c, BREACH, BEFORE)} su 100 all'inizio, ${chance(c, BREACH, ALARMED)} appena suona l'EDR, il suo programma di difesa.`, `These bars say how likely it is that it was breached: ${chance(c, BREACH, BEFORE)} out of 100 at the start, ${chance(c, BREACH, ALARMED)} as soon as the EDR, its defence program, goes off.`]),
  pick(
    ['Poi si trova la firma di un exploit, un attacco dall\'esterno. E il sospetto di phishing, cioè di una password rubata con una e-mail?', 'Then the signature of an exploit is found, an attack from outside. And the suspicion of phishing, a password stolen by e-mail?'],
    [
      [['Sale anche quello', 'It goes up, too'], false, WHY_LESS],
      [['Scende', 'It goes down'], true, WHY_LESS],
      [['Resta com\'era', 'It stays as it was'], false, WHY_LESS],
    ],
    { hide: `series:${PHISHING}` },
  ),
  find(() => ({ index: LOGGED }), {
    light: [`series:${PHISHING}`, `series:${EXPLOIT}`],
    quiet: true,
    text: ['Trovate il momento in cui il phishing torna sospetto: passateci sopra, o toccatelo.', 'Find the moment when phishing becomes suspect again: move over it, or tap it.'],
    after: (c) => [`C'è stato un accesso da un luogo insolito, e l'exploit da solo non lo spiega: il phishing risale a ${chance(c, PHISHING, LOGGED)} su 100.`, `There was a login from an unusual place, and the exploit alone does not explain it: phishing is back up to ${chance(c, PHISHING, LOGGED)} out of 100.`],
  }),
  so(['A ogni indizio moltiplica quello che pensava per quanto l\'indizio è tipico di ogni causa. È la regola di Bayes: un indizio contro uno può togliere sospetti a un altro.', 'At every clue they multiply what they thought by how typical the clue is of each cause. It is the rule of Bayes: a clue against one can lift suspicion from another.']),
);

// --- bloccare o lasciar passare: i tentativi uno alla volta

/** How a walk ended against the two lines that close the chart: after how many attempts, and where it is now. */
function endOf(c, i) {
  const walk = valuesOf(c, i);
  const steps = walk.filter((v) => Number.isFinite(v)).length - 1;
  const [upper, lower] = [2, 1].map((k) => last(valuesOf(c, c.data.series.length - k)));
  const at = last(walk);
  return { steps, where: at >= upper ? 'blocked' : at <= lower ? 'cleared' : 'between' };
}
const ENDS = Object.freeze({
  blocked: (n) => [`è bloccato dopo ${n} tentativi`, `is blocked after ${n} attempts`],
  cleared: (n) => [`passa dopo ${n} tentativi`, `is let through after ${n} attempts`],
  between: (n) => [`dopo ${n} tentativi è ancora in mezzo`, `is still in between after ${n} attempts`],
});
const ended = (c, i) => {
  const { steps, where } = endOf(c, i);
  return ENDS[where](c.F.int(steps));
};
const thresholds = (c) => [2, 1].map((k) => `series:${c.data.series.length - k}`);
const wald = guide(
  ['Quante password sbagliate prima di bloccare?', 'How many wrong passwords before blocking?'],
  look(['Ogni linea è un indirizzo che prova a entrare: sale a ogni password sbagliata, scende a ogni accesso riuscito.', 'Each line is an address trying to log in: it goes up at every wrong password, down at every successful login.'], { x: ATTEMPTS, y: SUSPICION }),
  light(thresholds, ['Sopra la linea alta l\'indirizzo si blocca, sotto quella bassa si lascia passare. In mezzo si aspetta il prossimo tentativo.', 'Above the high line the address is blocked, below the low one it is let through. In between, one waits for the next attempt.']),
  watch(['Premete Avvia e seguite i due indirizzi: un utente vero e un attaccante.', 'Press Play and follow the two addresses: a real user and an attacker.'], {
    after: (c) => {
      const [user, attacker] = [ended(c, 0), ended(c, 1)];
      return [`L'attaccante ${attacker[0]}. L'utente vero ${user[0]}.`, `The attacker ${attacker[1]}. The real user ${user[1]}.`];
    },
  }),
  move('alpha', (p) => p.alpha <= 0.0001, ['Siate più prudenti con gli utenti veri: trascinate la linea alta più in su che potete.', 'Be more careful with real users: drag the high line as far up as it goes.'], {
    handle: 'upper',
    after: (c) => {
      const { upper, fail } = hw.sprtSetup({ ...hw.SPRT_DEFAULT, alpha: c.params.alpha, beta: c.params.beta });
      const n = c.F.int(Math.ceil(upper / fail));
      return [`Ora per bloccare servono ${n} errori di fila. Sbagliare di meno costa qualche tentativo in più.`, `Now it takes ${n} errors in a row to block. Being wrong less often costs a few more attempts.`];
    },
  }),
  so(['Non c\'è un numero fisso: prima si decide quanto spesso si accetta di sbagliare, poi si aspetta finché gli indizi bastano. Contro chi attacca ne bastano pochi.', 'There is no fixed number: first decide how often being wrong is acceptable, then wait until the clues are enough. Against an attacker, few will do.']),
);

const waldTry = guide(
  ['Utente distratto o intruso?', 'Careless user or intruder?'],
  look(['Qui i tentativi li aggiungete voi. La linea sale a ogni errore e scende a ogni accesso riuscito; le due tratteggiate dicono quando decidere.', 'Here you add the attempts. The line goes up at every error and down at every successful login; the two dashed ones say when to decide.'], { x: ATTEMPTS, y: SUSPICION }),
  move('sprt-fail', (p, c) => endOf(c, 0).where === 'blocked', (c) => (endOf(c, 0).where === 'cleared' ? ['Questo indirizzo è già passato: premete Ricomincia. Poi fate l\'intruso: aggiungete tentativi falliti finché viene bloccato.', 'This address has already been let through: press Start again. Then be the intruder: add failed attempts until it is blocked.'] : ['Fate l\'intruso: aggiungete tentativi falliti finché l\'indirizzo viene bloccato.', 'Be the intruder: add failed attempts until the address is blocked.']), {
    after: (c) => [`Bloccato dopo ${c.F.int(endOf(c, 0).steps)} tentativi. Un errore, da solo, capita a tutti; così tanti insieme no.`, `Blocked after ${c.F.int(endOf(c, 0).steps)} attempts. One error, alone, happens to anybody; so many together do not.`],
  }),
  move(null, (p, c) => endOf(c, 0).where === 'cleared', ['Ora premete Ricomincia e fate l\'utente vero: un errore di battitura, poi accessi riusciti, finché passa.', 'Now press Start again and be the real user: one typing error, then successful logins, until it is let through.'], {
    after: (c) => [`Lasciato passare dopo ${c.F.int(endOf(c, 0).steps)} tentativi: pochi accessi riusciti cancellano un errore.`, `Let through after ${c.F.int(endOf(c, 0).steps)} attempts: a few successful logins wipe out an error.`],
  }),
  so(['Lo dicono i tentativi tutti insieme, non uno solo. Ognuno sposta il sospetto, e si decide appena il dubbio è abbastanza piccolo.', 'All the attempts together tell, not one alone. Each one moves the suspicion, and the decision comes as soon as the doubt is small enough.']),
);

// --- la quota dei clic: due opinioni e gli stessi dati

const campaign = guide(
  ['Due persone con idee diverse finiscono d\'accordo?', 'Do two people with different ideas end up agreeing?'],
  look((c) => [`Un'azienda manda ogni giorno ${c.F.int(c.params.perDay)} finte e-mail di truffa e conta chi clicca. Due analisti stimano quanti ci cascano: le linee sono le stime, le fasce i loro dubbi.`, `A company sends ${c.F.int(c.params.perDay)} fake scam e-mails a day and counts who clicks. Two analysts estimate how many fall for it: the lines are the estimates, the bands their doubts.`], { x: ['i giorni', 'the days'], y: CLICKERS }),
  light('series:0', (c) => [`Il primo parte senza nessuna idea: per lui tutto è possibile, e la sua prima stima sta a metà, ${c.F.hundred(valuesOf(c, 0)[0])} su 100.`, `The first starts with no idea: anything is possible, and the first estimate sits in the middle, ${c.F.hundred(valuesOf(c, 0)[0])} out of 100.`]),
  light('series:1', (c) => [`Il secondo ha visto altre aziende: prima ancora di cominciare si aspetta circa ${c.F.hundred(valuesOf(c, 1)[0])} su 100.`, `The second has seen other companies: before even starting, the guess is about ${c.F.hundred(valuesOf(c, 1)[0])} out of 100.`]),
  watch(['Premete Avvia e guardate che cosa succede alle due linee.', 'Press Play and watch what happens to the two lines.'], {
    after: (c) => {
      const [a, b] = [0, 1].map((i) => c.F.hundred(last(valuesOf(c, i))));
      return a === b
        ? [`Dopo ${c.F.int(last(c.data.x))} giorni dicono la stessa cosa: ${a} su 100. E i dubbi si sono ristretti.`, `After ${c.F.int(last(c.data.x))} days they say the same thing: ${a} out of 100. And the doubts have narrowed.`]
        : [`Dopo ${c.F.int(last(c.data.x))} giorni dicono quasi la stessa cosa: ${a} e ${b} su 100. E i dubbi si sono ristretti.`, `After ${c.F.int(last(c.data.x))} days they say almost the same thing: ${a} and ${b} out of 100. And the doubts have narrowed.`];
    },
  }),
  move('rate', (p) => p.rate >= 0.25, (c) => [`Ora fate cliccare molte più persone: trascinate la linea orizzontale ad almeno il ${c.F.hundred(0.25)}%.`, `Now let many more people click: drag the horizontal line to at least ${c.F.hundred(0.25)}%.`], {
    handle: 'rate',
    after: ['Cambia idea anche chi era partito con un\'opinione: i dati parlano più forte.', 'Even the one who started with an opinion changes their mind: the data speak louder.'],
  }),
  so(['Sì, se guardano abbastanza a lungo gli stessi dati. Il punto di partenza conta all\'inizio, poi sempre di meno.', 'Yes, if they look at the same data for long enough. The starting point matters at first, then less and less.']),
);

/** Whether the idea at the start still pulls: the top of the belief away from the one of the data alone. */
const stillPulled = (c) => Math.abs(summitOf(c, 2) - summitOf(c, 1)) > 0.03;
/** The two curves that make the new opinion: before any data there is only the first. */
const beforeAndData = (c) => {
  if (c.data.sent === 0) return ['La tratteggiata è quello che si pensava prima. Con i primi dati ne arriva una punteggiata, quello che dicono da soli: la piena terrà conto di tutte e due.', 'The dashed one is what was thought before. With the first data a dotted one arrives, what they say alone: the solid one will take both into account.'];
  if (c.params['belief-prior'] === 'uniform') return ['La tratteggiata è quello che si pensava prima: qui, niente di preciso. La punteggiata è quello che dicono i dati da soli, e per questo la piena le sta proprio sopra.', 'The dashed one is what was thought before: here, nothing in particular. The dotted one is what the data say, alone, and so the solid one lies right on it.'];
  return ['La tratteggiata è quello che si pensava prima. La punteggiata è quello che dicono i dati, da soli. La curva piena tiene conto di tutte e due.', 'The dashed one is what was thought before. The dotted one is what the data say, alone. The solid curve takes both into account.'];
};
const belief = guide(
  ['Come si aggiorna un\'opinione?', 'How is an opinion updated?'],
  look(['Quanti cliccano su una finta e-mail di truffa? Non si sa. La curva piena dice quanto si crede a ogni risposta: dove è alta, di più.', 'How many click on a fake scam e-mail? Nobody knows. The solid curve says how much each answer is believed: more where it is high.'], { x: CLICKERS, y: BELIEF }),
  move('belief-ten', (p, c) => c.data.sent >= 10, (c) => [`Arrivano i primi risultati: aggiungete ${c.F.int(10)} e-mail.`, `The first results come in: add ${c.F.int(10)} e-mails.`], {
    after: ['La curva piena si è mossa verso i dati: certe risposte, adesso, sembrano meno credibili.', 'The solid curve has moved towards the data: some answers, by now, look less believable.'],
  }),
  light(['series:0', 'series:1'], beforeAndData),
  move('belief-ten', (p, c) => c.data.sent >= 100, (c) => [`Continuate, fino ad almeno ${c.F.int(100)} e-mail.`, `Go on, up to at least ${c.F.int(100)} e-mails.`], {
    after: (c) => (stillPulled(c)
      ? ['La curva è alta e stretta, ma non sta ancora sui dati: chi parte molto convinto ci mette di più a cambiare idea.', 'The curve is tall and narrow, but it does not lie on the data yet: who starts very sure takes longer to change their mind.']
      : ['La curva è alta e stretta, e sta quasi sui dati: l\'idea di partenza ormai non conta più.', 'The curve is tall and narrow, and it lies almost on the data: the idea at the start hardly counts any more.']),
  }),
  so(['Si moltiplica quello che si pensava per quello che dicono i dati. Il risultato è l\'opinione nuova, e il punto di partenza per i dati di domani.', 'Multiply what was thought by what the data say. The result is the new opinion, and the starting point for tomorrow\'s data.']),
);

// --- il prior disegnato a mano

const SHAPE = 'prior-shape';
/** Whether most of the belief drawn with the handles is on the right half. */
const leansRight = (c) => {
  const heights = valuesOf(c, 0);
  const half = (from) => sumOf(heights.filter((h, i) => (c.data.x[i] > 0.5) === from));
  return half(true) > half(false);
};
const editor = guide(
  ['Che cosa pensate, prima di vedere i dati?', 'What do you think, before seeing the data?'],
  look(['Quanti cliccheranno su una finta e-mail di truffa? Disegnatelo voi: ogni pallino dice quanto credete a quella risposta, e si trascina in su e in giù.', 'How many will click on a fake scam e-mail? Draw it yourself: each dot says how much you believe that answer, and it can be dragged up and down.'], { x: CLICKERS, y: ['quanto ci credete', 'how much you believe it'] }),
  move(SHAPE, (p, c) => leansRight(c), ['Fate finta di essere sicuri che clicchino quasi tutti: alzate i pallini a destra e abbassate quelli a sinistra, o scegliete Pessimista.', 'Pretend to be sure that almost everybody will click: raise the dots on the right and lower those on the left, or choose Pessimist.'], {
    after: ['Un\'idea piuttosto strana. Nel grafico qui sotto si vede quanto ci mettono i dati a correggerla.', 'A rather odd idea. The chart below shows how long the data take to correct it.'],
  }),
  so(['Qualunque cosa va bene, purché si dica prima. Con un avvertimento: dove mettete zero, nessun dato potrà mai farvi cambiare idea.', 'Anything will do, as long as it is said beforehand. With one warning: where you put zero, no data will ever change your mind.']),
);

const densities = guide(
  ['Quanti dati servono per cambiare idea?', 'How much data does it take to change one\'s mind?'],
  look(['Tre curve: quello che pensavate prima (tratteggiata), quello che dicono i dati (punteggiata) e quello che pensate adesso (piena).', 'Three curves: what you thought before (dashed), what the data say (dotted) and what you think now (solid).'], { x: CLICKERS, y: BELIEF }),
  move(SHAPE, (p) => p[SHAPE] === 'pessimist', ['Partite da un\'idea molto sbagliata: scegliete Pessimista, per cui cliccano quasi tutti.', 'Start from a very wrong idea: choose Pessimist, for whom almost everybody clicks.'], {
    after: (c) => (summitOf(c, 2) - summitOf(c, 1) >= 0.01
      ? ['La curva piena segue già i dati, ma resta un po\' più a destra: l\'idea di partenza tira ancora.', 'The solid curve already follows the data, but it stays a little to the right: the idea at the start still pulls.']
      : ['Eppure la curva piena sta già quasi sui dati: sono tanti, e l\'idea di partenza si sente appena.', 'And yet the solid curve already lies almost on the data: they are many, and the idea at the start is hardly felt.']),
  }),
  move('prior-data', (p) => p['prior-data'] === 'days10', ['Ora date tutti i dati: scegliete Dieci giorni.', 'Now give all the data: choose Ten days.'], {
    after: ['La curva piena e quella dei dati sono quasi una sola: è lì che arriva chiunque, da qualunque idea parta.', 'The solid curve and the one of the data are almost one: that is where everybody ends up, whatever idea they start from.'],
  }),
  so(['Dipende da quanto si era convinti: più lo si è, più ne servono. Solo un\'idea che esclude del tutto un valore non si corregge mai.', 'It depends on how sure one was: the surer, the more it takes. Only an idea that rules a value out completely is never corrected.']),
);

// --- gli intervalli: promesse e realta'

const [WALD, PROMISE] = [0, 4];
const worstOf = (list) => list.reduce((best, v, i) => (v < list[best] ? i : best), 0);
const coverage = guide(
  ['"Sicuro al 95%" lo è davvero?', 'Is "95% sure" really 95% sure?'],
  look((c) => [`Da ${c.F.int(c.params.n)} e-mail si ricava una frase: "cliccano fra tanto e tanto, sicuri al 95%". Qui si vede quante volte una frase così è vera, per ogni valore vero. Ogni linea è una formula diversa.`, `From ${c.F.int(c.params.n)} e-mails one gets a sentence: "between this and that many click, 95% sure". Here is how often such a sentence is true, for every true value. Each line is a different formula.`], { x: ['il valore vero', 'the true value'], y: ['quante volte è vera', 'how often it is true'] }),
  light(`series:${PROMISE}`, ['Questa è la promessa: 95 volte su 100. Le formule dovrebbero stare qui.', 'This is the promise: 95 times out of 100. The formulas should lie here.']),
  find((c) => ({ index: worstOf(valuesOf(c, WALD)) }), {
    light: `series:${WALD}`,
    quiet: true,
    text: ['Questa è la formula più famosa, quella di Wald. Trovate dove mantiene di meno la promessa: passateci sopra, o toccatelo.', 'This is the most famous formula, by Wald. Find where it keeps its promise least: move over it, or tap it.'],
    after: (c) => [`Dove i casi sono più rari: promette 95 e mantiene ${c.F.hundred(Math.min(...valuesOf(c, WALD)))}. Spesso non clicca nessuno, e la formula ne è sicura: "zero".`, `Where the cases are rarest: it promises 95 and keeps ${c.F.hundred(Math.min(...valuesOf(c, WALD)))}. Often nobody clicks, and the formula is sure of it: "zero".`],
  }),
  move('n', (p) => p.n >= 400, (c) => [`Forse bastano più dati: portate le e-mail a ${c.F.int(400)}.`, `Maybe more data will do: bring the e-mails to ${c.F.int(400)}.`], {
    after: (c) => [`Migliora, ma nel punto peggiore mantiene ancora ${c.F.hundred(Math.min(...valuesOf(c, WALD)))} invece di 95. Le altre formule ci stanno molto più vicine.`, `It improves, but at its worst it still keeps ${c.F.hundred(Math.min(...valuesOf(c, WALD)))} instead of 95. The other formulas stay much closer.`],
  }),
  so(['Dipende dalla formula. Quella dei manuali, con casi rari e pochi dati, mantiene molto meno di quello che promette: meglio le altre, che costano lo stesso.', 'It depends on the formula. The textbook one, with rare cases and few data, keeps much less than it promises: better the others, which cost the same.']),
);

// --- il filtro della posta

/** What the bars say of a threshold: how many messages of a kind lie on its right. */
const beyond = (c, kind) => sumOf(valuesOf(c, kind).slice(c.params.cut));
const [SPAM, GOOD] = [0, 1];
const logOdds = guide(
  ['Dove si mette il confine fra spam e posta buona?', 'Where does the line between spam and good mail go?'],
  look(['Un filtro dà un voto a ogni messaggio, secondo le parole che contiene. Le barre contano i messaggi con quel voto: più a destra, più somigliano a spam.', 'A filter gives every message a score, according to the words in it. The bars count the messages with that score: the further right, the more like spam.'], { x: ['quanto somiglia a spam', 'how much it looks like spam'], y: ['quanti messaggi', 'how many messages'] }),
  light(`series:${SPAM}`, ['Questi sono davvero spam. Stanno quasi tutti a destra, ma qualcuno si nasconde fra i messaggi buoni.', 'These really are spam. Almost all of them lie on the right, but a few hide among the good messages.']),
  move('cut', (p) => p.cut <= 4, ['Quello che sta a destra della linea finisce nel cestino. Prendete più spam: trascinatela a sinistra di almeno due barre.', 'Whatever lies to the right of the line goes to the bin. Catch more spam: drag it to the left by at least two bars.'], {
    handle: 'cut',
    after: (c) => [`Spam presi: ${c.F.int(beyond(c, SPAM))} su ${c.F.int(sumOf(valuesOf(c, SPAM)))}. Ma nel cestino ci sono anche ${c.F.int(beyond(c, GOOD))} messaggi buoni.`, `Spam caught: ${c.F.int(beyond(c, SPAM))} out of ${c.F.int(sumOf(valuesOf(c, SPAM)))}. But the bin also holds ${c.F.int(beyond(c, GOOD))} good messages.`],
  }),
  move('cut', (p) => p.cut >= 8, ['Ora salvate la posta buona: trascinatela a destra, oltre lo zero di almeno due barre.', 'Now save the good mail: drag it to the right, at least two bars past zero.'], {
    handle: 'cut',
    after: (c) => [`Messaggi buoni nel cestino: ${c.F.int(beyond(c, GOOD))}. In compenso, spam che arrivano nella posta: ${c.F.int(sumOf(valuesOf(c, SPAM)) - beyond(c, SPAM))}.`, `Good messages in the bin: ${c.F.int(beyond(c, GOOD))}. In exchange, spam that reaches the inbox: ${c.F.int(sumOf(valuesOf(c, SPAM)) - beyond(c, SPAM))}.`],
  }),
  so(['Dipende da quale errore fa più danno: un confine perfetto non c\'è. Per la posta è peggio perdere un messaggio buono, e lo si tiene più a destra.', 'It depends on which error does more harm: there is no perfect line. For mail, losing a good message is worse, so the line is kept further right.']),
);

// --- il posterior che converge

const wrongIdea = hw.PRIORS.wrong;
const means = guide(
  ['Un\'idea sbagliata si corregge da sola?', 'Does a wrong idea correct itself?'],
  look(['Due analisti stimano quanti cliccano, con sempre più e-mail. Le linee sono le loro stime, le fasce i loro dubbi, quella orizzontale è il valore vero.', 'Two analysts estimate how many click, with more and more e-mails. The lines are their estimates, the bands their doubts, the horizontal one is the true value.'], { x: ['quante e-mail', 'how many e-mails'], y: CLICKERS }),
  light('series:0', ['Questo è partito senza nessuna idea: all\'inizio è incerto, ma gira già intorno al valore vero.', 'This one started with no idea: uncertain at first, but already around the true value.']),
  sketch('series:1', (c) => [`L'altro è partito convinto che fossero ${c.F.hundred(wrongIdea[0] / (wrongIdea[0] + wrongIdea[1]))} su 100. Disegnate dove va la sua stima, con sempre più e-mail.`, `The other started sure that they were ${c.F.hundred(wrongIdea[0] / (wrongIdea[0] + wrongIdea[1]))} out of 100. Draw where that estimate goes, with more and more e-mails.`], {
    given: 0.12,
    after: (c) => [`Ci mette tanto: con ${c.F.int(100)} e-mail dice ancora ${c.F.hundred(valueAt(c, 1, 100))} su 100. Ma alla fine arriva dove è arrivato l'altro.`, `It takes a long time: with ${c.F.int(100)} e-mails it still says ${c.F.hundred(valueAt(c, 1, 100))} out of 100. But in the end it gets where the other one got.`],
  }),
  move('rate', moved('rate'), ['Trascinate la linea orizzontale: cambiate il valore vero.', 'Drag the horizontal line: change the true value.'], {
    handle: 'rate',
    after: ['Lo inseguono tutti e due: chi era partito senza idee ci arriva prima.', 'Both chase it: the one who started with no idea gets there first.'],
  }),
  so(['Sì, con abbastanza dati, purché all\'inizio non si sia escluso del tutto il valore vero. Più si era convinti, più ne servono.', 'Yes, with enough data, as long as the true value was not ruled out completely at the start. The surer one was, the more it takes.']),
);

const shapes = guide(
  ['Alla fine i dubbi hanno tutti la stessa forma?', 'Do all doubts have the same shape in the end?'],
  look(join(['Il dubbio di un analista è una curva, alta sui valori a cui crede di più. Qui si misura quanto quella curva è diversa da una campana.', 'An analyst\'s doubt is a curve, high on the values believed most. Here is how far that curve is from a bell.'], POWERS), { x: ['quante e-mail', 'how many e-mails'], y: TO_THE_BELL }),
  light('series:0', (c) => {
    const [it, en] = ofHundred(c, valueAt(c, 0, 10));
    return [`Chi è partito senza idee all'inizio ha una curva tutta sbilanciata: con ${c.F.int(10)} e-mail la differenza è ${it}.`, `Who started with no idea has a very lopsided curve at first: with ${c.F.int(10)} e-mails the difference is ${en}.`];
  }),
  light('series:1', ['Chi è partito convinto ha già quasi una campana, ma centrata nel posto sbagliato: la forma non dice chi ha ragione.', 'Who started sure already has almost a bell, but centred in the wrong place: the shape does not say who is right.']),
  find('last', {
    part: 'series:0',
    quiet: true,
    text: ['Trovate l\'ultimo punto a destra: passateci sopra, o toccatelo.', 'Find the last point on the right: move over it, or tap it.'],
    after: (c) => {
      const [it, en] = ofHundred(c, last(valuesOf(c, 0)));
      return [`Con ${c.F.int(last(c.data.x))} e-mail la differenza è di ${it}: quasi una campana perfetta, per tutti e due.`, `With ${c.F.int(last(c.data.x))} e-mails the difference is ${en}: almost a perfect bell, for both.`];
    },
  }),
  so(['Sì: una campana sempre più stretta intorno a quello che dicono i dati. A quel punto, qualunque fosse l\'idea di partenza, la risposta è la stessa.', 'Yes: a bell ever narrower around what the data say. At that point, whatever the idea at the start, the answer is the same.']),
);

// ---------------------------------------------------------------------------

/** The guides of the charts of the homework, by the name of the chart. */
export const GUIDES = Object.freeze({
  'probability/outside': outside,
  'almost/paths': paths,
  'almost/after': after,
  'trySequences/paths': sequences,
  'l2/mse': mse,
  'distribution/clt': clt,
  'tryClt/hist': cltTry,
  'tryHash/estimate': hash,
  'results/distances': results,
  'root/spread': root,
  'tryScale/n10': scaleSmall,
  'tryScale/n100': scaleMedium,
  'tryScale/n1000': scaleLarge,
  'tryBursts/independent': stripIndependent,
  'tryBursts/bursts': stripBursts,
  'tryBursts/error': burstError,
  'heavy/cauchy': cauchy,
  'heavy/bytes': bytes,
  'speed/bounds': speed,
  'tryPvalue/icons': discovery,
  'engine/likelihood': likelihood,
  'alarm/icons': alarm,
  'tryAlarm/icons': alarmTry,
  'network/steps': network,
  'sprt/walks': wald,
  'trySprt/walk': waldTry,
  'rate/campaign': campaign,
  'tryBelief/densities': belief,
  'tryPrior/editor': editor,
  'tryPrior/densities': densities,
  'frequentist/coverage': coverage,
  'spam/logOdds': logOdds,
  'bvm/means': means,
  'bvm/distances': shapes,
});
