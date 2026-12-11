// src/pages/statistics/hw3/guides.js
// Le guide dei grafici dell'Homework #3, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, quello che si legge
// dai dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma. Nei grafici in
// coppia la prima guida parla di chi viola i sistemi (Bernoulli), la seconda
// di una gara alla pari, testa o croce a ogni sistema (Rademacher): dallo
// stesso disegno si impara ogni volta una cosa diversa. La probabilita' di
// violare un sistema, i sistemi e gli attaccanti li sceglie chi legge.
import * as hw from './homework3.js';
import { alwaysFrom, aroundPaths, highest, last, middleOf, placeAt, valueAt, valuesOf } from '../chartkit/kitRead.js';
import { HIGHEST_BAR, TALLER, gridOf, join } from '../chartkit/kitRecipes.js';
import { axis, find, guide, light, look, move, pick, sketch, so, span } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

const SYSTEMS_FACED = ['quanti sistemi affrontati', 'how many systems faced'];
const ROUNDS_PLAYED = ['quante partite', 'how many rounds'];
const HOW_MANY_ATTACKERS = ['quanti attaccanti', 'how many attackers'];
const HOW_DIFFERENT = ['quanto sono diversi fra loro', 'how different they are'];
const HOW_FAR = ['quanto è lontana la campana', 'how far the bell is'];

/** So many systems, in words. */
const systems = ({ F }, n) => (n === 1 ? ['1 sistema', '1 system'] : [`${F.int(n)} sistemi`, `${F.int(n)} systems`]);
/** Where a law is almost always, two standard deviations on each side, inside what is possible. */
const almostAlways = (mean, sd, [lo, hi]) => [Math.max(lo, mean - 2 * sd), Math.min(hi, mean + 2 * sd)];

// ---------------------------------------------------------------------------
// 1.4 I percorsi
// ---------------------------------------------------------------------------

/** One of three texts, by the quantity on the axis: the points, the points for each system, the points over the square root. */
const byQuantity = (texts) => (c) => texts[c.data.quantity];
const isToss = (c) => c.params['paths-model'] === 'rademacher';
/** How far from the middle an attacker usually is after k systems, in the units of the axis. */
const reach = (c, k) => 2 * c.data.theory(k).sd;
const BAND = (c) => {
  const few = Math.min(100, Math.floor(c.data.n / 4));
  const [a, b] = [few, 4 * few].map((k) => ({ k: c.F.int(k), off: c.F.about(reach(c, k)) }));
  return [`Dopo ${a.k} sistemi si sta di solito entro ${a.off} dal centro, dopo ${b.k} entro ${b.off}.`, `After ${a.k} systems one is usually within ${a.off} of the middle, after ${b.k} within ${b.off}.`];
};
const luck = guide(
  ['Quanto lontano può portare la fortuna?', 'How far can luck take you?'],
  light('first', (c) => (isToss(c) ? ['Ogni linea è un attaccante. A ogni sistema guadagna o perde un punto, come a testa o croce. Quella rossa è il primo.', 'Each line is an attacker. On each system they gain or lose a point, as in heads or tails. The red one is the first.'] : ['Ogni linea è un attaccante, che affronta un sistema dopo l\'altro e segna un punto quando ne viola uno. Quella rossa è il primo.', 'Each line is an attacker, who faces one system after another and scores a point for each one broken into. The red one is the first.']), {
    marks: (c) => [axis('x', ['quanti sistemi', 'how many systems']), axis('y', byQuantity({ sum: ['i punti', 'the points'], mean: ['i punti per sistema', 'points for each system'], normalized: ['i punti, su un\'altra scala', 'the points, on another scale'] })(c))],
  }),
  move('paths-play', (p, c) => c.data.k < c.data.n && c.data.k >= c.data.n / 10, ['Premete il pulsante: che cosa fanno le linee?', 'Press the button: what do the lines do?'], {
    after: (c) =>
      byQuantity({
        sum: isToss(c) ? ['Si aprono a ventaglio: in fretta all\'inizio, poi sempre più piano.', 'They open like a fan: fast at first, then more and more slowly.'] : ['Salgono insieme, quasi in una riga sola: in confronto alla strada fatta, la fortuna le allontana poco.', 'They climb together, almost in a single line: compared with how far they go, luck moves them apart only a little.'],
        mean: ['All\'inizio saltano, poi si stringono tutte verso la stessa altezza.', 'At first they jump about, then they all close in on the same height.'],
        normalized: isToss(c) ? ['Restano in una fascia larga sempre uguale: non si apre e non si stringe.', 'They stay in a band that is always just as wide: it neither opens nor closes.'] : ['Salgono sempre più piano, ma il gruppo resta largo uguale.', 'They climb more and more slowly, but the group stays just as wide.'],
      })(c),
  }),
  pick(
    ['Dopo 4 volte tanti sistemi, quanto è larga la fascia?', 'After 4 times as many systems, how wide is the band?'],
    [
      [['Quattro volte tanto', 'Four times as wide'], false, BAND],
      [['Il doppio', 'Twice as wide'], (c) => c.data.quantity === 'sum', BAND],
      [['Uguale', 'Just as wide'], (c) => c.data.quantity === 'normalized', BAND],
      [['La metà', 'Half as wide'], (c) => c.data.quantity === 'mean', BAND],
    ],
    { light: 'band', closer: (c) => (c.data.quantity === 'mean' ? aroundPaths(c, c.data.n / 50) : null) },
  ),
  light(['now', 'law'], ['Di lato si vede quanti attaccanti sono a ogni altezza in questo momento. La curva è la campana che la teoria prevede.', 'At the side, how many attackers are at each height right now. The curve is the bell the theory predicts.'], { closer: (c) => aroundPaths(c, c.data.k) }),
  so((c) => {
    const points = reach(c, c.data.n) / hw.quantityScale(c.data.quantity, c.data.n);
    return [`In punti sempre più lontano, ma sempre più piano: dopo ${c.F.int(c.data.n)} sistemi, di solito entro ${c.F.about(points)} dalla media. In proporzione sempre più vicino: entro ${c.F.about((100 * points) / c.data.n)} punti ogni 100 sistemi.`, `In points ever further, but ever more slowly: after ${c.F.int(c.data.n)} systems, usually within ${c.F.about(points)} of the average. In proportion ever closer: within ${c.F.about((100 * points) / c.data.n)} points every 100 systems.`];
  }),
);

// ---------------------------------------------------------------------------
// 2.1 Gli istogrammi: la quota di chi viola, i punti di chi gioca alla pari
// ---------------------------------------------------------------------------

/** The quantity a guide talks about, to choose first if the page shows another. */
const showing = (quantity, text, after) => move('sweep-quantity', (p) => p['sweep-quantity'] === quantity, text, { when: (c) => c.data.quantity !== quantity, after });

const success = (c) => c.data.law.mu;
/** From so many systems on, an attacker has faced "many". */
const MANY = 100;
const share = guide(
  ['Che quota di sistemi riesce a violare un attaccante?', 'What share of the systems does an attacker break into?'],
  showing('mean', ['Scegliete S_n/n: è la quota di sistemi violati.', 'Choose S_n/n: it is the share of systems broken into.'], ['Adesso l\'asse va da 0, nessun sistema, a 1, tutti.', 'Now the axis goes from 0, no system, to 1, all of them.']),
  look((c) => join([`Ogni attaccante affronta ${systems(c, c.data.n)[0]}. Una barra dice quanti ne hanno violato quella quota.`, `Each attacker faces ${systems(c, c.data.n)[1]}. A bar says how many broke into that share of them.`], TALLER)(c), { x: ['la quota di sistemi violati', 'the share broken into'], y: HOW_MANY_ATTACKERS }),
  move('sweep-n', (p, c) => c.data.n === 1, ['Cominciamo da un sistema solo: portate il cursore tutto a sinistra.', 'Let us begin with a single system: move the slider all the way to the left.'], {
    when: (c) => c.data.n !== 1,
    after: (c) => [`Due barre: a destra chi è entrato, a sinistra chi no. Si entra ${c.F.often(success(c))}.`, `Two bars: those who got in on the right, those who did not on the left. One gets in ${c.F.often(success(c))}.`],
  }),
  move('sweep-play', (p, c) => c.data.quantity === 'mean' && c.data.n >= Math.min(1000, c.data.most), ['Ora premete il pulsante: i sistemi aumentano un po\' alla volta. Dove vanno le barre?', 'Now press the button: the systems grow a few at a time. Where do the bars go?'], {
    after: (c) => [`Si stringono tutte intorno a ${c.F.hundred(success(c))} su 100: la fortuna e la sfortuna, su tanti sistemi, si compensano.`, `They all close in on ${c.F.hundred(success(c))} out of 100: over many systems, good and bad luck make up for each other.`],
  }),
  so((c) => {
    const { most, law } = c.data;
    const [lo, hi] = almostAlways(law.mu, law.sigma / Math.sqrt(most), [0, 1]).map((v) => c.F.plain(Number((100 * v).toFixed(1))));
    return join(
      most < MANY ? [`Con tanti sistemi quella vera, ${c.F.hundred(success(c))} su 100.`, `With many systems the true one, ${c.F.hundred(success(c))} out of 100.`] : [`Con tanti sistemi quella vera: dopo ${c.F.int(most)}, di solito fra ${lo} e ${hi} su 100.`, `With many systems the true one: after ${c.F.int(most)}, usually between ${lo} and ${hi} out of 100.`],
      ['Con pochi decide la fortuna, e chiunque può sembrare un fenomeno.', 'With few, luck decides, and anybody can look like a genius.'],
    )(c);
  }),
);

/** How often an even match of n rounds ends exactly level, and by how many points one side usually leads. */
const level = (n) => hw.binomialPmf(n, 0.5)[n / 2] || 0;
const lead = (n) => Math.sqrt((2 * n) / Math.PI);
const draw = guide(
  ['In una gara alla pari si finisce in pareggio?', 'Does an even match end in a draw?'],
  showing('sum', ['Scegliete S_n: sono i punti in tutto.', 'Choose S_n: the points in all.'], ['Adesso in basso ci sono i punti: a destra dello zero si è in vantaggio, a sinistra in svantaggio.', 'Now the points are at the bottom: right of zero one is ahead, left of it behind.']),
  look((c) => join([`Qui ogni sistema è una partita a testa o croce: un punto in più, o uno in meno. Una barra dice quanti attaccanti hanno finito con quei punti.`, `Here each system is a round of heads or tails: a point more, or a point less. A bar says how many attackers ended with those points.`], TALLER)(c), { x: ['i punti alla fine', 'the points at the end'], y: HOW_MANY_ATTACKERS }),
  move('sweep-n', (p, c) => c.data.n === hw.SMALL_N, (c) => [`Cominciamo da una gara corta: portate il cursore su n = ${c.F.int(hw.SMALL_N)}.`, `Let us begin with a short match: move the slider to n = ${c.F.int(hw.SMALL_N)}.`], {
    when: (c) => c.data.n !== hw.SMALL_N,
    after: (c) => [`Qui si finisce esattamente pari ${c.F.often(level(hw.SMALL_N))}.`, `Here it ends exactly level ${c.F.often(level(hw.SMALL_N))}.`],
  }),
  move('sweep-n', (p, c) => c.data.n === c.data.most, ['Ora una gara lunga: portatelo fino in fondo a destra, e guardate i numeri in basso.', 'Now a long match: move it all the way to the right, and look at the numbers at the bottom.'], {
    when: (c) => c.data.most > hw.SMALL_N,
    after: ({ data: { most }, F }) => {
      const ahead = F.about(lead(most));
      if (most % 2) return [`In un numero dispari di partite pari non si finisce mai, e di solito si è avanti o indietro di circa ${ahead} punti.`, `An odd number of rounds never ends level, and one is usually ahead or behind by about ${ahead} points.`];
      return [`Esattamente pari si finisce ${F.often(level(most))}, e di solito si è avanti o indietro di circa ${ahead} punti.`, `It ends exactly level ${F.often(level(most))}, and one is usually ahead or behind by about ${ahead} points.`];
    },
  }),
  so(({ data: { most }, F }) => {
    const every100 = F.about((100 * lead(most)) / most);
    return [`Se la gara è lunga quasi mai: in punti ci si allontana sempre di più. In proporzione però ci si avvicina: dopo ${F.int(most)} partite si è lontani, di solito, ${every100} punti ogni 100.`, `If the match is long, hardly ever: in points the gap keeps growing. In proportion, though, it shrinks: after ${F.int(most)} rounds it is usually ${every100} points every 100.`];
  }),
);

// ---------------------------------------------------------------------------
// 3.1 La legge dei grandi numeri: quanto spesso ci si sbaglia
// ---------------------------------------------------------------------------

const [SIMULATED, EXACT, CHEBYSHEV, HOEFFDING] = [0, 1, 2, 3].map((i) => `series:${i}`);
const RARE = 0.01;
const ODD = 0.05;
/** From which n on something always happens less often than a limit, by the exact law; null when not even at the end. */
const under = (c, limit) => {
  const i = alwaysFrom(c, 1, (v) => v < limit);
  return i < 0 ? null : { x: c.data.x[i], y: valuesOf(c, 1)[i] };
};
const tolerance = (c) => c.F.hundred(c.data.epsilon);
const STRICT = 0.02;
const mistaken = guide(
  ['Quanto è facile farsi un\'idea sbagliata?', 'How easy is it to get the wrong idea?'],
  look((c) => [`Ogni sistema cede ${c.F.often(c.data.mu)}. Chi non lo sa guarda un attaccante e conta: un pallino dice quanto spesso si sbaglia di più di ${tolerance(c)} su 100.`, `Each system gives way ${c.F.often(c.data.mu)}. Whoever does not know watches an attacker and counts: a dot says how often they are off by more than ${tolerance(c)} out of 100.`], { x: SYSTEMS_FACED, y: ['quanto spesso ci si sbaglia', 'how often one is wrong'], light: SIMULATED }),
  sketch(SIMULATED, ['Continuate voi: guardandolo contro sempre più sistemi, quanto spesso ci si sbaglia ancora?', 'Go on with it yourself: watching more and more systems, how often is one still wrong?'], {
    given: 0.3,
    hide: [EXACT, CHEBYSHEV, HOEFFDING],
    after: (c) => [`Dopo ${c.F.int(last(c.data.x))} sistemi ci si sbaglia così tanto ${c.F.often(last(valuesOf(c, 1)))}.`, `After ${c.F.int(last(c.data.x))} systems one is that far off ${c.F.often(last(valuesOf(c, 1)))}.`],
  }),
  find((c) => under(c, RARE), {
    when: (c) => under(c, RARE),
    light: [SIMULATED, EXACT],
    quiet: true,
    text: (c) => [`Da dove in poi capita meno di ${c.F.hundred(RARE)} volta su 100? Passateci sopra, o toccatelo.`, `From where on does it happen less than ${c.F.hundred(RARE)} time out of 100? Move over it, or tap it.`],
    after: (c) => [`Dopo ${systems(c, c.found.x)[0]}: da lì in poi quello che si conta è quasi sempre vicino al vero.`, `After ${systems(c, c.found.x)[1]}: from there on what one counts is almost always close to the truth.`],
  }),
  light([CHEBYSHEV, HOEFFDING], ['Le due linee tratteggiate sono garanzie: senza guardare nessuno, promettono che non ci si sbaglierà mai più spesso di così. Stanno sopra perché non rischiano.', 'The two dashed lines are guarantees: without watching anybody, they promise that one will never be wrong more often than this. They stay above because they take no risks.']),
  move('epsilon', (p, c) => c.data.epsilon <= STRICT, (c) => [`Ora siate più esigenti: portate la tolleranza a ${c.F.num(STRICT, 2)} o meno.`, `Now be more demanding: bring the tolerance down to ${c.F.num(STRICT, 2)} or less.`], {
    when: (c) => c.data.epsilon > STRICT,
    after: (c) => {
      const from = under(c, RARE);
      return from ? [`La linea scende molto più a destra: adesso ci vogliono ${systems(c, from.x)[0]}.`, `The line comes down much further right: now it takes ${systems(c, from.x)[1]}.`] : [`Adesso nemmeno ${systems(c, last(c.data.x))[0]} bastano per sbagliarsi meno di ${c.F.hundred(RARE)} volta su 100.`, `Now not even ${systems(c, last(c.data.x))[1]} are enough to be wrong less than ${c.F.hundred(RARE)} time out of 100.`];
    },
  }),
  so(['Con pochi sistemi facilissimo, con tanti quasi impossibile. Ma la precisione costa: per un errore grande la metà servono quattro volte i sistemi.', 'With few systems very easy, with many almost impossible. But precision is expensive: for an error half as large it takes four times the systems.']),
);

const [TOSSES, HEADS] = [100, 55];
/** How often a fair coin, in so many tosses, gives at least as many heads as that, or as few. */
const fairCoin = (tosses, heads) => 2 * hw.binomialPmf(tosses, 0.5).slice(heads).reduce((s, p) => s + p, 0);
const A_FAIR_COIN = (c) => [`A una moneta giusta succede di allontanarsi almeno così tanto, da una parte o dall'altra, ${c.F.often(fairCoin(TOSSES, HEADS))}.`, `A fair coin strays at least this much, one way or the other, ${c.F.often(fairCoin(TOSSES, HEADS))}.`];
/** About how many tosses it takes to see a coin that gives heads with probability q: until a fair one is rarely that far from half. */
const tossesFor = (q) => (1.96 / (2 * q - 1)) ** 2;
const [BIG_TRICK, SMALL_TRICK] = [0.6, 0.52];
const [LARGE] = [0.2];
const loaded = guide(
  ['Dopo quanti lanci si scopre una moneta truccata?', 'How many tosses does it take to spot a loaded coin?'],
  look((c) => [`Qui ogni sistema è il lancio di una moneta giusta: testa +1, croce -1. Un pallino dice quanto spesso la media dei lanci è lontana da 0 più di ${c.F.plain(c.data.epsilon)}: sembrerebbe truccata.`, `Here each system is the toss of a fair coin: heads +1, tails -1. A dot says how often the average of the tosses is more than ${c.F.plain(c.data.epsilon)} away from 0: it would look loaded.`], { x: ['quanti lanci', 'how many tosses'], y: ['quanto spesso sembra truccata', 'how often it looks loaded'], light: SIMULATED }),
  pick(
    (c) => [`Una moneta dà ${c.F.int(HEADS)} teste su ${c.F.int(TOSSES)} lanci. È truccata?`, `A coin gives ${c.F.int(HEADS)} heads in ${c.F.int(TOSSES)} tosses. Is it loaded?`],
    [
      [['Sì, di sicuro', 'Yes, for sure'], false, A_FAIR_COIN],
      [['Non si può ancora dire', 'One cannot tell yet'], true, A_FAIR_COIN],
    ],
  ),
  find((c) => under(c, ODD), {
    when: (c) => under(c, ODD),
    light: [SIMULATED, EXACT],
    quiet: true,
    text: (c) => [`Da dove in poi una moneta giusta sembra truccata meno di ${c.F.hundred(ODD)} volte su 100? Passateci sopra, o toccatelo.`, `From where on does a fair coin look loaded less than ${c.F.hundred(ODD)} times out of 100? Move over it, or tap it.`],
    after: (c) => [`Da ${c.F.int(c.found.x)} lanci in poi: se una moneta sembra ancora truccata, comincia a essere strano.`, `From ${c.F.int(c.found.x)} tosses on: if a coin still looks loaded, it starts to be odd.`],
  }),
  move('epsilon', (p, c) => c.data.epsilon >= LARGE, (c) => [`E un trucco più grosso? Portate la tolleranza a ${c.F.num(LARGE, 2)} o più.`, `And a bigger trick? Bring the tolerance up to ${c.F.num(LARGE, 2)} or more.`], {
    when: (c) => c.data.epsilon < LARGE,
    after: (c) => {
      const from = under(c, ODD);
      return from ? [`Adesso bastano ${c.F.int(from.x)} lanci: un trucco così grosso si vede presto.`, `Now ${c.F.int(from.x)} tosses are enough: a trick this big shows soon.`] : ['La linea scende prima: un trucco più grosso si vede con meno lanci.', 'The line comes down earlier: a bigger trick shows with fewer tosses.'];
    },
  }),
  so((c) => [`Dipende dal trucco: se dà testa ${c.F.hundred(BIG_TRICK)} volte su 100 bastano circa ${c.F.about(tossesFor(BIG_TRICK), 1)} lanci, se la dà ${c.F.hundred(SMALL_TRICK)} volte su 100 ne servono circa ${c.F.about(tossesFor(SMALL_TRICK), 1)}.`, `It depends on the trick: if it gives heads ${c.F.hundred(BIG_TRICK)} times out of 100, about ${c.F.about(tossesFor(BIG_TRICK), 1)} tosses are enough; if ${c.F.hundred(SMALL_TRICK)} times out of 100, it takes about ${c.F.about(tossesFor(SMALL_TRICK), 1)}.`]),
);

// ---------------------------------------------------------------------------
// 4. La varianza: quello che cresce, quello che sparisce, quello che resta
// ---------------------------------------------------------------------------

/** The simulated dots and the exact line of each quantity. */
const [THE_SUM, THE_MEAN, THE_MIDDLE] = [[0, 1], [2, 3], [4, 5]].map((pair) => pair.map((i) => `series:${i}`));
const certain = guide(
  ['Con più sistemi il risultato è più incerto o meno?', 'With more systems, is the result more certain or less?'],
  look(join(['Quanto sono diversi i risultati degli attaccanti? Più un pallino è in alto, più sono diversi.', 'How different are the results of the attackers? The higher a dot, the more different they are.'], gridOf), { x: SYSTEMS_FACED, y: HOW_DIFFERENT }),
  light(THE_SUM, ['Questi sono i sistemi violati in tutto: più se ne affrontano, più i totali si allontanano fra loro.', 'These are the systems broken into in all: the more are faced, the further apart the totals get.']),
  sketch(THE_MEAN[0], ['Questa invece è la quota di sistemi violati. Continuate voi: con più sistemi, che cosa fa?', 'This is the share of systems broken into instead. Go on with it yourself: with more systems, what does it do?'], {
    given: 0.25,
    hide: [...THE_SUM, THE_MEAN[1], ...THE_MIDDLE],
    after: ['Scende: le quote si somigliano sempre di più.', 'It goes down: the shares become more and more alike.'],
  }),
  so((c) => {
    const n = last(c.data.x);
    const { mu, sigma } = c.data.law;
    const [lo, hi] = almostAlways(n * mu, sigma * Math.sqrt(n), [0, n]).map((v) => c.F.int(v));
    return [`Tutte e due: il totale è più incerto, la quota meno. Con ${c.F.int(n)} sistemi se ne violano di solito da ${lo} a ${hi}: il numero preciso non si sa, ma la quota è sempre più vicina a ${c.F.hundred(mu)} su 100.`, `Both: the total is less certain, the share more. With ${c.F.int(n)} systems, usually from ${lo} to ${hi} are broken into: the exact number is unknown, but the share gets ever closer to ${c.F.hundred(mu)} out of 100.`];
  }),
);

const ROOT = ['La differenza tipica cresce come la radice quadrata: dividendo proprio per quella, la riga viene piatta.', 'The typical difference grows like the square root: dividing by exactly that, the line comes out flat.'];
const middleWay = guide(
  ['Esiste una via di mezzo fra crescere e sparire?', 'Is there a middle way between growing and vanishing?'],
  look(join(['Tanti attaccanti giocano a testa o croce. Un pallino dice quanto sono diversi i loro punti: è la differenza tipica, al quadrato.', 'Many attackers play heads or tails. A dot says how different their points are: it is the typical difference, squared.'], gridOf), { x: ROUNDS_PLAYED, y: HOW_DIFFERENT }),
  light(THE_SUM, ['I punti in tutto: più partite, più i giocatori si allontanano fra loro. Non smettono mai.', 'The points in all: the more rounds, the further apart the players get. They never stop.']),
  light(THE_MEAN, ['Gli stessi punti divisi per il numero di partite: si somigliano sempre di più, e la differenza sparisce.', 'The same points divided by the number of rounds: more and more alike, and the difference vanishes.']),
  pick(
    ['Per che cosa bisogna dividere i punti, perché la differenza né cresca né sparisca?', 'What should the points be divided by, so that the difference neither grows nor vanishes?'],
    [
      [['Per la metà delle partite', 'By half the rounds'], false, ROOT],
      [['Per la radice quadrata delle partite', 'By the square root of the rounds'], true, ROOT],
      [['Per il doppio delle partite', 'By twice the rounds'], false, ROOT],
    ],
    { hide: THE_MIDDLE },
  ),
  so((c) => {
    const [few, many] = [100, 10000].map((n) => [c.F.int(n), c.F.int(Math.sqrt(n))]);
    return [`Sì, la radice quadrata: i punti di ${few[0]} partite si dividono per ${few[1]}, quelli di ${many[0]} per ${many[1]}. È la scala giusta per guardare il caso, e su quella scala compare la campana.`, `Yes, the square root: the points of ${few[0]} rounds are divided by ${few[1]}, those of ${many[0]} by ${many[1]}. It is the right scale to look at chance, and on that scale the bell appears.`];
  }),
);

// ---------------------------------------------------------------------------
// 5.1 La campana
// ---------------------------------------------------------------------------

/** How far from the bell, at most, the bars may be to say that they follow it. */
const CLOSE = 0.06;
const twoOutcomes = guide(
  ['Bastano due soli risultati per fare una campana?', 'Can just two outcomes make a bell?'],
  look(
    (c) => {
      const outcomes = c.params['clt-model'] === 'bernoulli' ? ['violato, o no', 'broken into, or not'] : ['un punto in più, o uno in meno', 'a point more, or a point less'];
      return [`Ogni sistema può finire solo in due modi: ${outcomes[0]}. Una barra dice quanti attaccanti, dopo ${systems(c, c.data.n)[0]}, sono a quella distanza dalla media.`, `Each system can end in two ways only: ${outcomes[1]}. A bar says how many attackers, after ${systems(c, c.data.n)[1]}, are that far from the average.`];
    },
    { x: ['quanto si è lontani dalla media', 'how far from the average'], y: HOW_MANY_ATTACKERS },
  ),
  move('clt-n', (p, c) => c.data.n === 1, ['Cominciate da un sistema solo: portate il cursore tutto a sinistra.', 'Begin with a single system: move the slider all the way to the left.'], {
    when: (c) => c.data.n !== 1,
    after: ['Due barre e basta: della campana non c\'è traccia.', 'Two bars and nothing else: no trace of a bell.'],
  }),
  move('clt-n', (p, c) => c.data.distance <= CLOSE || c.data.n === c.data.most, ['Ora aumentate i sistemi un po\' alla volta, finché le barre seguono la curva.', 'Now raise the number of systems a little at a time, until the bars follow the curve.'], {
    after: (c) => (c.data.distance <= CLOSE ? [`Ci siamo: con ${c.F.int(c.data.n)} sistemi le barre fanno la campana.`, `There it is: with ${c.F.int(c.data.n)} systems the bars make the bell.`] : [`Con ${c.F.int(c.data.n)} sistemi le barre non la seguono ancora bene: ne servirebbero di più.`, `With ${c.F.int(c.data.n)} systems the bars do not follow it well yet: it would take more.`]),
  }),
  light('curve', ['La curva è la campana. Non sa niente di sistemi e di attacchi: è la stessa per qualunque gioco, anche con un risultato molto più facile dell\'altro.', 'The curve is the bell. It knows nothing about systems and attacks: it is the same for any game, even with one outcome much easier than the other.']),
  so(['Sì, se se ne sommano tanti. Per finire lontano dalla media serve tanta fortuna sempre dalla stessa parte, ed è rara: quasi tutti restano nel mezzo.', 'Yes, if many are added up. To end far from the average takes a lot of luck always on the same side, and that is rare: almost everybody stays in the middle.']),
);

/** The last point on the right that is inside the chart. */
const lastShown = ({ data }) => data.points.filter(([x, y]) => x <= data.hi && y <= data.hi).map(([x, y]) => ({ x, y })).pop();
const ON_THE_LINE = 0.25;
const FEW_SYSTEMS = 5;
const extremes = guide(
  ['I risultati estremi sono rari come dice la campana?', 'Are extreme results as rare as the bell says?'],
  look(['I risultati degli attaccanti in fila, dal più basso al più alto. A destra quanto dovrebbe valere ognuno secondo la campana, in alto quanto vale davvero.', 'The results of the attackers in a row, from the lowest to the highest. To the right, what each should be according to the bell; upwards, what it really is.'], { x: ['secondo la campana', 'according to the bell'], y: ['quanto vale davvero', 'what it really is'], light: 'points' }),
  light('line', ['Sulla linea tratteggiata le due cose sono uguali: più i punti le stanno vicini, più la campana ha ragione.', 'On the dashed line the two are equal: the closer the points are to it, the more the bell is right.']),
  find(lastShown, {
    part: 'points',
    quiet: true,
    text: ['Trovate l\'ultimo punto a destra, uno dei risultati più alti: passateci sopra, o toccatelo.', 'Find the last point on the right, one of the highest results: move over it, or tap it.'],
    after: (c) =>
      join(
        [`Doveva essere ${c.F.num(c.found.x, 2)}, è stato ${c.F.num(c.found.y, 2)}.`, `It should have been ${c.F.num(c.found.x, 2)}, it was ${c.F.num(c.found.y, 2)}.`],
        Math.abs(c.found.y - c.found.x) <= ON_THE_LINE ? ['Anche in fondo alla fila la campana ci prende.', 'Even at the end of the row the bell gets it right.'] : ['In fondo alla fila la campana ci prende meno.', 'At the end of the row the bell does less well.'],
      )(c),
  }),
  move('clt-n', (p, c) => c.data.n <= FEW_SYSTEMS, (c) => [`E con pochi sistemi? Portate il cursore su n = ${c.F.int(FEW_SYSTEMS)}, o meno.`, `And with few systems? Move the slider to n = ${c.F.int(FEW_SYSTEMS)}, or less.`], {
    when: (c) => c.data.n > FEW_SYSTEMS,
    after: (c) => [`I punti fanno pochi gradini larghi: con ${systems(c, c.data.n)[0]} i risultati possibili sono solo ${c.F.int(c.data.n + 1)}, e la campana non può indovinarli.`, `The points make a few wide steps: with ${systems(c, c.data.n)[1]} there are only ${c.F.int(c.data.n + 1)} possible results, and the bell cannot guess them.`],
  }),
  so(['Con tanti sistemi sì, con pochi no. Chi usa la campana per dire quanto è raro un caso estremo deve prima controllare di avere abbastanza dati.', 'With many systems yes, with few no. Whoever uses the bell to say how rare an extreme case is must first check that there are enough data.']),
);

// ---------------------------------------------------------------------------
// 5.2 Quanto manca alla campana
// ---------------------------------------------------------------------------

const [DISTANCE, WITHOUT_STEPS, BOUND, MEASURED, NOISE] = [0, 1, 2, 3, 4].map((i) => `series:${i}`);
const howFast = guide(
  ['Quanto in fretta arriva la campana?', 'How fast does the bell arrive?'],
  look(join(['Chi gioca a testa o croce finisce con dei punti. Quanto sono lontani dalla campana? Più la linea è in basso, più le somigliano.', 'Whoever plays heads or tails ends with some points. How far are they from the bell? The lower the line, the more they look like it.'], gridOf), { x: ROUNDS_PLAYED, y: HOW_FAR, light: DISTANCE }),
  sketch(DISTANCE, ['Continuate voi: con sempre più partite, quanto scende la linea?', 'Go on with it yourself: with more and more rounds, how far does the line go down?'], {
    given: 0.25,
    hide: [WITHOUT_STEPS, BOUND, MEASURED, NOISE],
    after: ['Scende sempre dello stesso passo: con 100 volte le partite la campana è 10 volte più vicina.', 'It always goes down at the same pace: with 100 times the rounds the bell is 10 times closer.'],
  }),
  light([DISTANCE, BOUND], ['La linea tratteggiata è una garanzia, calcolata senza simulare niente: più lontano di così non si può essere. Qui è quasi esatta.', 'The dashed line is a guarantee, computed without simulating anything: one cannot be further away than this. Here it is almost exact.']),
  light(WITHOUT_STEPS, ['Quasi tutta la distanza viene dai gradini: i punti sono numeri interi, la campana è liscia. Se se ne tiene conto, resta solo questo.', 'Almost all the distance comes from the steps: points are whole numbers, the bell is smooth. If one allows for that, only this is left.']),
  so((c) => {
    const [a, b] = [placeAt(c, Math.sqrt(last(c.data.x))), c.data.x.length - 1].map((i) => [c.F.int(c.data.x[i]), c.F.about(valuesOf(c, 0)[i])]);
    return [`Piano, ma senza fermarsi: dopo ${a[0]} partite la distanza è ${a[1]}, dopo ${b[0]} è ${b[1]}. Per averne una dieci volte più piccola servono cento volte le partite.`, `Slowly, but without stopping: after ${a[0]} rounds the distance is ${a[1]}, after ${b[0]} it is ${b[1]}. For one ten times smaller it takes a hundred times the rounds.`];
  }),
);

const SLOW_NOISE = ['Il rumore cala piano: per averne 10 volte di meno servono 100 volte gli attaccanti.', 'Noise fades slowly: to have 10 times less of it takes 100 times the attackers.'];
const noise = guide(
  ['Quanti attaccanti servono per vedere la differenza?', 'How many attackers does it take to see the difference?'],
  look(join(['La linea dice quanto i risultati sono davvero lontani dalla campana: più è in basso, più le somigliano.', 'The line says how far the results really are from the bell: the lower it is, the more they look like it.'], gridOf), { x: SYSTEMS_FACED, y: HOW_FAR, light: DISTANCE }),
  light([DISTANCE, MEASURED], (c) => [`I pallini sono la stessa distanza, ma misurata guardando ${c.F.int(c.data.attackers)} attaccanti.`, `The dots are the same distance, but measured by watching ${c.F.int(c.data.attackers)} attackers.`]),
  light([MEASURED, NOISE], (c) => [`La riga punteggiata è il rumore: quello che si misura con ${c.F.int(c.data.attackers)} attaccanti anche se la differenza non c'è. Una differenza più piccola di così non si vede.`, `The dotted line is the noise: what one measures with ${c.F.int(c.data.attackers)} attackers even if there is no difference. A difference smaller than this cannot be seen.`]),
  pick(
    ['Per vedere una differenza 10 volte più piccola, quanti attaccanti servono?', 'To see a difference 10 times smaller, how many attackers does it take?'],
    [
      [['Gli stessi', 'Just as many'], false, SLOW_NOISE],
      [['10 volte tanti', '10 times as many'], false, SLOW_NOISE],
      [['100 volte tanti', '100 times as many'], true, SLOW_NOISE],
    ],
  ),
  so((c) => {
    const left = last(valuesOf(c, 0));
    const toSee = c.F.about(Math.ceil(1 / left ** 2));
    return [`Più è piccola, più ne servono, e in fretta. Dopo ${c.F.int(last(c.data.x))} sistemi la differenza è ${c.F.about(left)}: per vederla servirebbero circa ${toSee} attaccanti.`, `The smaller it is the more it takes, and fast. After ${c.F.int(last(c.data.x))} systems the difference is ${c.F.about(left)}: to see it would take about ${toSee} attackers.`];
  }),
);

// ---------------------------------------------------------------------------
// 6. Che cosa vuol dire per chi attacca e per chi difende
// ---------------------------------------------------------------------------

const ALL_ALIKE = ['Qui sono tutti uguali, e succede a tanti: chi prende un vantaggio lo perde solo con altrettanta sfortuna, e ci vuole tempo.', 'Here they are all alike, and it happens to many: whoever gets ahead only loses it with as much bad luck, and that takes time.'];
const ahead = guide(
  ['Chi va in vantaggio, ci resta?', 'Does whoever gets ahead stay ahead?'],
  sketch('curve', (c) => [`Una gara alla pari di ${c.F.int(c.data.even)} sistemi, come a testa o croce. A sinistra chi non è mai in vantaggio, a destra chi lo è sempre. Quanti sono in ogni punto? Disegnatelo voi.`, `An even match of ${c.F.int(c.data.even)} systems, as in heads or tails. On the left those who are never ahead, on the right those who always are. How many are there at each point? Draw it yourself.`], {
    hide: ['bars', 'expected'],
    marks: [axis('x', ['per quanto tempo è in vantaggio', 'how long it is ahead']), axis('y', HOW_MANY_ATTACKERS)],
    after: ['È una campana rovesciata: i più sono ai due estremi, e stare in vantaggio metà del tempo è il caso più raro.', 'It is a bell upside down: most are at the two ends, and being ahead half of the time is the rarest case.'],
  }),
  find('max', {
    part: 'bars',
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) => {
      const bar = highest(c);
      const [some, all] = [bar.count, c.data.bars.reduce((s, b) => s + b.count, 0)].map((v) => c.F.int(v));
      if (middleOf(bar) > 0.9) return [`È in fondo a destra: qui ${some} attaccanti su ${all} sono in vantaggio per quasi tutta la gara.`, `It is at the far right: here ${some} attackers out of ${all} are ahead for almost the whole match.`];
      if (middleOf(bar) < 0.1) return [`È in fondo a sinistra: qui ${some} attaccanti su ${all} non sono quasi mai in vantaggio.`, `It is at the far left: here ${some} attackers out of ${all} are hardly ever ahead.`];
      return ['Con così pochi attaccanti l\'ha messa lì il caso: la linea, che non dipende da loro, è più alta ai due estremi.', 'With so few attackers chance has put it there: the line, which does not depend on them, is higher at the two ends.'];
    },
  }),
  pick(
    ['Un attaccante è stato in vantaggio per quasi tutta la gara. È più bravo?', 'An attacker was ahead for almost the whole match. Are they better?'],
    [
      [['Sì', 'Yes'], false, ALL_ALIKE],
      [['Non si può dire', 'One cannot tell'], true, ALL_ALIKE],
    ],
  ),
  so((c) => [`Spesso sì, per puro caso: ${c.F.hundred(c.data.apart)} attaccanti su 100 restano dalla stessa parte per più di nove decimi della gara. Una lunga serie fortunata non vuol dire essere più bravi.`, `Often yes, by pure chance: ${c.F.hundred(c.data.apart)} attackers out of 100 stay on the same side for more than nine tenths of the match. A long lucky run does not mean being better.`]),
);

/** Two group sizes, one many times the other, and how much further from the average the best one gets; null when the groups are too small. */
function climb(c) {
  const [few, many] = [10, last(c.data.x)];
  return c.data.x.includes(few) && many > few ? { few, many, further: valueAt(c, 1, many) / valueAt(c, 1, few) } : null;
}
const theBest = guide(
  ['Con più attaccanti, il migliore è molto più bravo?', 'With more attackers, is the best one much better?'],
  look(['Gli attaccanti sono tutti bravi uguali: il migliore di un gruppo ha solo avuto più fortuna. Un pallino dice di quanto, di solito, supera la media.', 'The attackers are all equally good: the best of a group was only luckier. A dot says by how much, usually, they beat the average.'], { x: ['quanti sono nel gruppo', 'how many in the group'], y: ['di quanto supera la media', 'how far above the average'], light: 'series:0' }),
  sketch('series:0', ['Continuate voi: in gruppi sempre più grandi, quanto sale il migliore?', 'Go on with it yourself: in larger and larger groups, how far does the best one climb?'], {
    given: 0.3,
    hide: ['series:1', 'series:2', 'series:3'],
    after: ['Sale, ma costa caro: in basso ogni tacca vale 10 volte gli attaccanti di quella prima.', 'It climbs, but at a high price: at the bottom each mark is worth 10 times the attackers of the one before.'],
  }),
  light(['series:1', 'series:3'], (c) =>
    join(
      ['La linea continua è il calcolo esatto, senza simulare niente. Quella punteggiata è una formula molto più semplice:', 'The solid line is the exact computation, without simulating anything. The dotted one is a much simpler formula:'],
      valuesOf(c, 3).every((v, i) => v >= valuesOf(c, 1)[i] - 1e-9) ? ['sta un po\' sopra, ma sale allo stesso modo.', 'a little above, but climbing in the same way.'] : ['vale quando i sistemi sono tanti, e qui non bastano.', 'it holds when there are many systems, and here there are not enough.'],
    )(c),
  ),
  so((c) => {
    const step = climb(c);
    return join(
      step ? [`No: con ${c.F.int(step.many)} attaccanti invece di ${c.F.int(step.few)} il migliore va solo ${c.F.fold(step.further)} volte più lontano dalla media.`, `No: with ${c.F.int(step.many)} attackers instead of ${c.F.int(step.few)} the best one gets only ${c.F.fold(step.further)} times further from the average.`] : ['No: più attaccanti ci sono, più va lontano, ma piano.', 'No: the more attackers there are the further it goes, but slowly.'],
      ['Ed è fortuna, non bravura: fra tanti, a qualcuno va molto bene.', 'And it is luck, not skill: among many, it goes very well for somebody.'],
    )(c);
  }),
);

const ALMOST_ALL = 0.95;
/** How often an attacker alone gets into a system. */
const alone = (c) => valuesOf(c, 3)[0];
/** How many attackers, each on their own, leave at most one system in twenty standing. */
const enough = (c) => Math.ceil(Math.log(1 - ALMOST_ALL) / Math.log(1 - alone(c)) - 1e-9);
/** The first group on the chart that gets that far, if any and if one attacker alone is not enough. */
const reaching = (c) => {
  const i = alwaysFrom(c, 3, (v) => v >= ALMOST_ALL);
  return i < 0 || enough(c) === 1 ? null : { x: c.data.x[i], y: valuesOf(c, 2)[i] };
};
const everywhere = guide(
  ['Quanti attaccanti bastano per entrare quasi dappertutto?', 'How many attackers does it take to get in almost everywhere?'],
  look((c) => [`Un attaccante da solo entra in un sistema ${c.F.often(alone(c))}. Un pallino dice quanti sistemi cadono quando gli attaccanti sono di più, ognuno per conto suo.`, `An attacker alone gets into a system ${c.F.often(alone(c))}. A dot says how many systems fall when there are more attackers, each on their own.`], { x: HOW_MANY_ATTACKERS, y: ['quanti sistemi cadono', 'how many systems fall'], light: ['series:2', 'series:3'] }),
  find(reaching, {
    part: 'series:2',
    when: reaching,
    light: ['series:2', 'series:3'],
    quiet: true,
    text: (c) => [`Da dove in poi cadono almeno ${c.F.hundred(ALMOST_ALL)} sistemi su 100? Passateci sopra, o toccatelo.`, `From where on do at least ${c.F.hundred(ALMOST_ALL)} systems out of 100 fall? Move over it, or tap it.`],
    after: (c) => (enough(c) < c.found.x ? [`Qui gli attaccanti sono ${c.F.int(c.found.x)}, ma ne bastano già ${c.F.int(enough(c))}.`, `Here there are ${c.F.int(c.found.x)} attackers, but ${c.F.int(enough(c))} are already enough.`] : [`Con ${c.F.int(c.found.x)}: è facile resistere a uno solo, molto meno resistere a tutti.`, `With ${c.F.int(c.found.x)}: it is easy to hold out against one alone, much less against all of them.`]),
  }),
  light(['series:0', 'series:1'], (c) => [`Gli altri pallini sono un colpo di fortuna eccezionale: a un attaccante solo capita ${c.F.often(valuesOf(c, 1)[0])}. Ma che capiti ad almeno uno, quando sono tanti, non è più strano.`, `The other dots are an exceptional stroke of luck: to a single attacker it happens ${c.F.often(valuesOf(c, 1)[0])}. But that it happens to at least one, when there are many, is no longer odd.`], { when: (c) => last(valuesOf(c, 1)) > 0.2, marks: [axis('y', ['quanto spesso capita', 'how often it happens'])] }),
  so((c) =>
    join(
      enough(c) === 1 ? [`Qui ne basta uno: entra già ${c.F.often(alone(c))}, e gli altri si prendono quello che resta.`, `Here one is enough: they already get in ${c.F.often(alone(c))}, and the others take what is left.`] : [`Con ${c.F.int(enough(c))} si arriva a ${c.F.hundred(ALMOST_ALL)} sistemi su 100: ognuno cade se anche uno solo di loro ci riesce.`, `With ${c.F.int(enough(c))} one gets to ${c.F.hundred(ALMOST_ALL)} systems out of 100: each one falls if just one of them succeeds.`],
      ['Chi difende non deve guardare solo quanto è bravo un attaccante, ma quanti ci provano.', 'Whoever defends must look not only at how good an attacker is, but at how many try.'],
    )(c),
  ),
);

/** How far from the middle chance alone takes a system, among thousands: four standard deviations. */
const byLuck = ({ data }) => [Math.ceil(Math.max(0, data.normal.mean - 4 * data.normal.sd)), Math.floor(Math.min(data.attackers, data.normal.mean + 4 * data.normal.sd))];
const SAME_FOR_ALL = ['Qui sono tutti difficili uguali, e ogni attaccante li prova tutti: la differenza è solo fortuna.', 'Here they are all equally hard, and every attacker tries them all: the difference is only luck.'];
const weaker = guide(
  ['Un sistema violato più spesso è più debole?', 'Is a system broken into more often a weaker one?'],
  look((c) => join([`Ci sono ${c.F.int(c.data.systems)} sistemi e ${c.F.int(c.data.attackers)} attaccanti. Una barra dice quanti sistemi sono stati violati da quel numero di attaccanti.`, `There are ${c.F.int(c.data.systems)} systems and ${c.F.int(c.data.attackers)} attackers. A bar says how many systems were broken into by that number of attackers.`], TALLER)(c), { x: ['da quanti attaccanti', 'by how many attackers'], y: ['quanti sistemi', 'how many systems'] }),
  pick(
    ['Alcuni sistemi sono caduti più volte di altri. Perché?', 'Some systems fell more often than others. Why?'],
    [
      [['Sono più deboli', 'They are weaker'], false, SAME_FOR_ALL],
      [['Per puro caso', 'By pure chance'], true, SAME_FOR_ALL],
      [['Gli attaccanti li hanno scelti', 'The attackers picked them'], false, SAME_FOR_ALL],
    ],
  ),
  light(['expected', 'curve'], ['Quanto può fare il caso da solo si calcola prima, senza guardare i sistemi: è questo, e le barre lo seguono.', 'What chance alone can do is computed beforehand, without looking at the systems: it is this, and the bars follow it.']),
  so(
    (c) => {
      const [lo, hi] = byLuck(c).map((v) => c.F.int(v));
      return [`Non per forza: il caso, da solo, può portare un sistema da ${lo} a ${hi} attaccanti. Solo chi esce da lì è davvero diverso dagli altri.`, `Not necessarily: chance alone can take a system anywhere from ${lo} to ${hi} attackers. Only one that falls outside is really different from the others.`];
    },
    { marks: (c) => [span(...byLuck(c), ['solo caso', 'only chance'])] },
  ),
);

/** Every guide by the name of its chart. */
export const GUIDES = Object.freeze({
  'trajectories/paths': luck,
  'sweep/bernoulli': share,
  'sweep/rademacher': draw,
  'convergence/bernoulli': mistaken,
  'convergence/rademacher': loaded,
  'variance/bernoulli': certain,
  'variance/rademacher': middleWay,
  'normal/histogram': twoOutcomes,
  'normal/quantiles': extremes,
  'speed/rademacher': howFast,
  'speed/bernoulli': noise,
  'size/ahead': ahead,
  'attackers/best': theBest,
  'attackers/found': everywhere,
  'aggregate/systems': weaker,
});
