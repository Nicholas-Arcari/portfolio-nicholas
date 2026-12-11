// src/pages/statistics/hw8/guides.js
// Le guide dei grafici dell'Homework #8, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, i grafici che
// tornano in ogni homework in chartkit/kitRecipes.js, quello che si legge dai
// dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma.
//
// I dati delle sezioni 1 e 2 li sceglie chi legge (cinque fonti, 14 colonne,
// i punti scritti a mano): una guida non puo' sapere in anticipo quanto vanno
// insieme, quindi lo legge dal grafico ogni volta.
import * as hw from './homework8.js';
import * as view from './view.js';
import { centreOf, explainedBy, followed, last, layerOf, linkOf, middleShare, pointOf, sizeOf, topOf, typicalHeight, valuesOf, without } from '../chartkit/kitRead.js';
import { TWO_MEASURES, bothWays, join, leftOver, pairs, worstError } from '../chartkit/kitRecipes.js';
import { find, guide, light, look, move, pick, sketch, so, tell } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// I numeri che le guide citano
// ---------------------------------------------------------------------------

const cloudOf = (c) => layerOf(c, 'points', 'points');
/** r of the points on the chart, and how it is written: "0.55", "-0.5", "1". */
const linkNow = (c) => linkOf(cloudOf(c));
const short = (c, v) => c.F.plain(Number(v.toFixed(2)));
const R = (c) => short(c, linkNow(c));
/** Which way the two measures go: 1 together, -1 one up and the other down. */
const signOf = (c) => (linkNow(c) < 0 ? -1 : 1);
const lineOf = (c, part) => layerOf(c, part, 'lines');

// ---------------------------------------------------------------------------
// 1. La correlazione
// ---------------------------------------------------------------------------

/** r by eye: the nearest of nothing, halfway and everything, with its sign. */
const nearest = (c) => [0, 0.5, 1].reduce((best, v) => (Math.abs(v - Math.abs(linkNow(c))) < Math.abs(best - Math.abs(linkNow(c))) ? v : best));
const about = (size) => [
  (c) => [`Vicino a ${c.F.plain(size * signOf(c))}`, `Close to ${c.F.plain(size * signOf(c))}`],
  (c) => nearest(c) === size,
  (c) => [`Vale ${R(c)}. A 1 o -1 sarebbero tutti in fila su una retta, a 0 non ne seguirebbero nessuna.`, `It is ${R(c)}. At 1 or -1 they would all lie in a row along a line, at 0 they would follow none.`],
];
const scatter = guide(
  ['Queste due misure vanno insieme?', 'Do these two measures go together?'],
  look(pairs, TWO_MEASURES),
  pick(['Quanto vanno insieme lo dice r: 0 per niente, 1 o -1 del tutto. Guardando solo i punti, quanto varrà?', 'How much they go together is what r says: 0 not at all, 1 or -1 completely. Looking only at the points, what will it be?'], [about(0), about(0.5), about(1)], { hide: ['yx', 'xy'] }),
  light(['yx', 'xy'], ['Queste due rette riassumono la nuvola. Più sono vicine fra loro, più il legame è forte: con r uguale a 1 o -1 sarebbero una sola.', 'These two lines sum up the cloud. The closer they are to each other, the stronger the link: with r equal to 1 or -1 they would be a single one.']),
  so((c) => {
    const r = linkNow(c);
    if (Math.abs(r) < 0.25) return ['Poco o niente, almeno lungo una retta: sapere una misura aiuta pochissimo a indovinare l\'altra. Ma una curva, a r, sfugge: guardate sempre anche i punti.', 'Hardly, at least along a line: knowing one measure helps very little to guess the other. But a curve escapes r: always look at the points too.'];
    return r > 0
      ? ['Sì: di solito, quando una è sopra la sua media, lo è anche l\'altra. Ma un numero solo non racconta tutto: guardate sempre anche i punti.', 'Yes: usually, when one is above its average, so is the other. But a single number does not tell everything: always look at the points too.']
      : ['Sì, al contrario: di solito, quando una è sopra la sua media, l\'altra è sotto. Ma un numero solo non racconta tutto: guardate sempre anche i punti.', 'Yes, the opposite way: usually, when one is above its average, the other is below. But a single number does not tell everything: always look at the points too.'];
  }),
);

const yourPoints = guide(
  ['Un punto solo può rovinare tutto?', 'Can a single point spoil everything?'],
  look(['Questi punti sono vostri: si trascinano, e con un clic nel vuoto se ne aggiunge uno. Le due rette li inseguono.', 'These points are yours: drag them, or click an empty place to add one. The two lines chase them.'], TWO_MEASURES),
  light(['yx', 'xy'], (c) => [`Più le due rette sono vicine, più le due misure vanno insieme. Lo dice anche r, che va da -1 a 1: adesso vale ${R(c)}.`, `The closer the two lines, the more the two measures go together. So says r too, which goes from -1 to 1: now it is ${R(c)}.`]),
  move(null, (p, c) => Math.abs(linkNow(c)) < 0.5, (c) => [`Trascinate un punto solo lontano dalla fila degli altri, finché r scende sotto ${c.F.plain(0.5)}.`, `Drag one point only, far from the row of the others, until r goes below ${c.F.plain(0.5)}.`], {
    after: (c) => [`Adesso r vale ${R(c)}, e le due rette si sono aperte come una forbice.`, `Now r is ${R(c)}, and the two lines have opened like a pair of scissors.`],
  }),
  so(['Sì, se finisce lontano: in r ogni punto pesa secondo la sua distanza dal centro. Per questo, prima di credere al numero, si guardano i punti.', 'Yes, if it ends up far away: in r every point weighs by its distance from the centre. This is why one looks at the points before believing the number.']),
);

/** What every point adds to the covariance: its distance from the two averages, with a plus in the red boxes and a minus in the blue ones. */
function pulls(c) {
  const cloud = cloudOf(c);
  const { x, y } = centreOf(cloud);
  const list = Array.from(cloud.xs, (v, i) => (cloud.weights ? cloud.weights[i] : 1) * (v - x) * (cloud.ys[i] - y));
  const [red, blue] = [1, -1].map((sign) => list.reduce((s, v) => s + Math.max(0, sign * v), 0));
  return { red: red / (red + blue), blue: blue / (red + blue) };
}
/** The point that weighs most: where it is, its share of the whole weight, how many equal ones it stands for. */
function heaviest(c) {
  const cloud = cloudOf(c);
  const { x: mx, y: my } = centreOf(cloud);
  const weight = (x, y, w) => w * Math.abs((x - mx) * (y - my));
  const i = topOf(cloud, weight);
  const all = Array.from(cloud.xs).reduce((s, x, k) => s + weight(x, cloud.ys[k], cloud.weights ? cloud.weights[k] : 1), 0);
  const count = cloud.weights ? cloud.weights[i] : 1;
  return { ...pointOf(cloud, i), count, share: weight(cloud.xs[i], cloud.ys[i], count) / all };
}
const SHARES = (c) => {
  const red = Math.round(100 * pulls(c).red);
  return [`I rossi fanno ${c.F.int(red)} parti su 100 di tutto il peso, i blu ${c.F.int(100 - red)}.`, `The red ones make ${c.F.int(red)} parts out of 100 of the whole weight, the blue ones ${c.F.int(100 - red)}.`];
};
const quadrants = guide(
  ['Come si vede se due misure crescono insieme?', 'How can you see that two measures grow together?'],
  look(join(pairs, ['Il pallino al centro è la media di tutte e due.', 'The dot in the middle is the average of both.']), TWO_MEASURES),
  light('quadrants', ['Nei riquadri rossi le due misure stanno dalla stessa parte della media: tutte e due sopra, o tutte e due sotto. Nei blu una è sopra e l\'altra sotto.', 'In the red boxes the two measures lie on the same side of their averages: both above, or both below. In the blue ones one is above and the other below.']),
  find(heaviest, {
    quiet: true,
    text: ['Più un punto è lontano dalle due medie, più pesa; e se ne conta tanti uguali, pesa per tutti. Trovate quello che pesa di più.', 'The further a point is from the two averages, the more it weighs; and if it stands for many equal ones, it weighs for them all. Find the heaviest.'],
    after: (c) => {
      const { count, share } = heaviest(c);
      const alone = [`Da solo fa ${c.F.hundred(share)} parti su 100 di tutto il peso.`, `Alone it makes ${c.F.hundred(share)} parts out of 100 of the whole weight.`];
      return count > 1 ? join([`Ne conta ${c.F.int(count)} uguali.`, `It stands for ${c.F.int(count)} equal ones.`], alone)(c) : alone;
    },
  }),
  pick(
    ['Mettendo insieme tutti i punti, quali riquadri pesano di più?', 'Putting all the points together, which boxes weigh more?'],
    [
      [['I rossi', 'The red ones'], (c) => linkNow(c) >= 0, SHARES],
      [['I blu', 'The blue ones'], (c) => linkNow(c) < 0, SHARES],
    ],
  ),
  so((c) => {
    if (Math.abs(pulls(c).red - pulls(c).blue) < 0.1) return ['Si guarda chi vince. Qui rossi e blu quasi si pareggiano: ogni misura va per conto suo. La differenza fra i due pesi si chiama covarianza.', 'See who wins. Here red and blue are almost even: each measure goes its own way. The difference between the two weights is called covariance.'];
    return linkNow(c) > 0
      ? ['Si guarda chi vince. Qui vincono i rossi: di solito le due misure stanno dalla stessa parte, cioè crescono insieme. La differenza fra i due pesi si chiama covarianza.', 'See who wins. Here the red ones do: the two measures usually lie on the same side, that is, they grow together. The difference between the two weights is called covariance.']
      : ['Si guarda chi vince. Qui vincono i blu: di solito, se una misura sale, l\'altra scende. La differenza fra i due pesi si chiama covarianza, e qui è negativa.', 'See who wins. Here the blue ones do: usually, if one measure goes up, the other goes down. The difference between the two weights is called covariance, and here it is negative.'];
  }),
);

// --- i quattro insiemi di Anscombe: stessi numeri, quattro storie

const THE_SET = look(pairs, TWO_MEASURES);
const LINK = (c) => c.F.num(linkNow(c), 2);
const honest = guide(
  ['Un numero può riassumere bene i punti?', 'Can a number sum up the points well?'],
  THE_SET,
  light('yx', (c) => [`r va da 0 (nessun legame) a 1 (tutti in fila), o a -1 se uno sale e l'altro scende. Qui vale ${LINK(c)}, e la retta passa in mezzo ai punti: qualcuno sopra, qualcuno sotto, senza un ordine.`, `r goes from 0 (no link) to 1 (all in a row), or to -1 if one rises while the other falls. Here it is ${LINK(c)}, and the line runs through the middle of the points: some above, some below, in no order.`]),
  so((c) => [`Qui sì: il numero e la retta raccontano quello che si vede. Nei prossimi tre grafici r vale ancora ${LINK(c)} e la retta è la stessa: ma guardate i punti.`, `Here it can: the number and the line tell what one sees. In the next three charts r is still ${LINK(c)} and the line is the same: but look at the points.`]),
);

const curved = guide(
  ['E se i punti seguissero una curva?', 'What if the points followed a curve?'],
  THE_SET,
  pick(
    (c) => [`r vale ${LINK(c)}, come nel primo grafico. La retta racconta bene questi punti?`, `r is ${LINK(c)}, as in the first chart. Does the line tell these points well?`],
    [
      [['Sì, r è alto', 'Yes, r is high'], false, ['r è alto, ma i punti stanno su una curva: prima sale, poi comincia a scendere. La retta non può saperlo.', 'r is high, but the points lie on a curve: first it rises, then it begins to fall. The line cannot know.']],
      [['No, seguono una curva', 'No, they follow a curve'], true, ['Prima sale, poi comincia a scendere. La retta non può saperlo, e r nemmeno.', 'First it rises, then it begins to fall. The line cannot know, and neither can r.']],
    ],
  ),
  so(['r misura solo quanto i punti vanno lungo una retta. Di una curva, anche perfetta, non si accorge.', 'r only measures how well the points go along a line. A curve, even a perfect one, goes unnoticed.']),
);

/** The point that lies furthest from the line, up or down. */
const strayed = (c) => topOf(cloudOf(c), (x, y) => Math.abs(y - followed(lineOf(c, 'yx'))(x)));
const stray = guide(
  ['Un punto fuori posto può spostare la retta?', 'Can one point out of place move the line?'],
  THE_SET,
  find((c) => pointOf(cloudOf(c), strayed(c)), {
    quiet: true,
    text: ['Tutti i punti sono in fila, tranne uno. Trovatelo: passateci sopra, o toccatelo.', 'All the points are in a row, except one. Find it: move over it, or tap it.'],
    after: (c) => [`Senza di lui r varrebbe ${short(c, linkOf(without(cloudOf(c), strayed(c))))} invece di ${LINK(c)}, e la retta passerebbe per tutti gli altri.`, `Without it r would be ${short(c, linkOf(without(cloudOf(c), strayed(c))))} instead of ${LINK(c)}, and the line would go through all the others.`],
  }),
  so(['Sì, la tira verso di sé. Può essere un errore di misura, oppure la cosa più interessante di tutte: prima di cancellarlo, bisogna capire che cos\'è.', 'Yes, it pulls the line towards itself. It may be a mistake in the measure, or the most interesting thing of all: before deleting it, find out what it is.']),
);

const loner = guide(
  ['Un punto solo può inventare un legame?', 'Can a single point make up a link?'],
  THE_SET,
  find((c) => pointOf(cloudOf(c), topOf(cloudOf(c), (x) => x)), {
    quiet: true,
    text: ['Trovate il punto che se ne sta da solo: passateci sopra, o toccatelo.', 'Find the point that stands alone: move over it, or tap it.'],
    after: ['Tutti gli altri hanno la stessa prima misura. Senza di lui non ci sarebbe nessun legame da calcolare.', 'All the others have the same first measure. Without it there would be no link to compute at all.'],
  }),
  so((c) => [`Sì: r vale ${LINK(c)} soltanto per colpa sua. Quattro grafici così diversi hanno gli stessi numeri: per questo i dati vanno guardati, non solo riassunti.`, `Yes: r is ${LINK(c)} only because of it. Four charts as different as these have the same numbers: this is why data must be looked at, not only summed up.`]),
);

// --- quanto ci si puo' fidare di r

const truth = (c) => c.F.plain(hw.SAMPLING_RHOS[c.params['sampling-rho']]);
const howMany = (c) => hw.SAMPLING_SIZES[c.params['sampling-n']];
const between = (c) => middleShare(c).map((v) => c.F.num(v, 2));
const sampled = guide(
  ['Con pochi dati, quanto ci si può fidare di r?', 'With few data, how far can r be trusted?'],
  look((c) => [`r dice quanto due misure vanno insieme: 0 per niente, 1 o -1 del tutto. Qui quello vero è ${truth(c)}. Ogni volta si prendono ${c.F.int(howMany(c))} coppie e lo si ricalcola: ogni barra raccoglie le volte in cui è venuto così.`, `r says how much two measures go together: 0 not at all, 1 or -1 completely. Here the true one is ${truth(c)}. Each time ${c.F.int(howMany(c))} pairs are taken and it is worked out again: each bar collects the times it came out like that.`], { x: ['r calcolato', 'r computed'], y: ['quanto spesso', 'how often'] }),
  light('marker', ['Questa linea è il valore vero. Quelli ricalcolati ci girano intorno, e ogni tanto lo mancano di parecchio.', 'This line is the true value. The ones worked out again move around it, and now and then miss it by far.']),
  light(['curve', 'fisher'], ['Le due curve vengono da una formula, senza fare nessuna prova: quella continua è esatta, quella tratteggiata è una scorciatoia.', 'The two curves come from a formula, without a single trial: the solid one is exact, the dashed one is a shortcut.']),
  move('sampling-n', (p) => hw.SAMPLING_SIZES[p['sampling-n']] >= 100, (c) => [`Prendete almeno ${c.F.int(100)} coppie alla volta.`, `Take at least ${c.F.int(100)} pairs at a time.`], {
    after: (c) => [`Le barre si stringono intorno al valore vero: 95 volte su 100 r sta fra ${between(c)[0]} e ${between(c)[1]}.`, `The bars gather around the true value: 95 times out of 100 r lies between ${between(c)[0]} and ${between(c)[1]}.`],
  }),
  so((c) => [`Dipende da quanti sono. Con ${c.F.int(howMany(c))} coppie r cade fra ${between(c)[0]} e ${between(c)[1]}, 95 volte su 100. Meno coppie, più largo l'intervallo.`, `It depends on how many there are. With ${c.F.int(howMany(c))} pairs r falls between ${between(c)[0]} and ${between(c)[1]}, 95 times out of 100. The fewer the pairs, the wider the range.`]),
);

// ---------------------------------------------------------------------------
// 2. La regressione
// ---------------------------------------------------------------------------

/** Whether the slope of the reader's line is the best one, within a few notches of its slider: as it opens the line is level, and nobody has touched it. */
const steepEnough = (p, mine, best) => {
  const k = p['line-b'] - view.LINE_B_STEPS / 2;
  return k !== 0 && Math.abs(k * (best / mine) - k) <= 5;
};
const tryLine = guide(
  ['Qual è la retta migliore?', 'Which line is the best?'],
  look(join(pairs, ['La retta è vostra: decidete voi quanto è ripida e quanto è alta.', 'The line is yours: you decide how steep it is and how high.']), TWO_MEASURES),
  light((c) => (layerOf(c, 'residuals') ? 'residuals' : 'line'), (c) => (layerOf(c, 'residuals') ? ['Ogni trattino è quanto la retta sbaglia su un punto: la distanza, in verticale, fra il punto e la retta.', 'Each dash is how much the line is off on one point: the distance, straight up or down, from the point to the line.'] : ['Su ogni punto la retta sbaglia di quanto gli sta lontana, in verticale. Qui i punti sono troppi per disegnare tutte le distanze.', 'On every point the line is off by how far it is from it, straight up or down. Here there are too many points to draw all the distances.'])),
  move('line-b', (p, c) => steepEnough(p, lineOf(c, 'line').b, lineOf(c, 'best').b), ['Inclinate la retta fino a sovrapporla a quella tratteggiata.', 'Tilt the line until it lies on the dashed one.'], {
    after: ['Ci siete: di qui in poi, inclinandola di più o di meno, il totale degli errori ricomincia a salire.', 'There you are: from here on, tilting it more or less, the total of the errors goes up again.'],
  }),
  so(['Quella con il totale degli errori al quadrato più piccolo. Ce n\'è una sola, e non serve cercarla a mano: la dà una formula.', 'The one with the smallest total of squared errors. There is only one, and no need to look for it by hand: a formula gives it.']),
);

const markerOf = (c, part) => layerOf(c, part, 'markers');
/** Whether the reader's line has the best height too, on the plane of the lines. */
const atTheBottom = (c) => Math.abs(markerOf(c, 'here').x - markerOf(c, 'minimum').x) < 0.04 * (c.data.x1 - c.data.x0);
const tryPlane = guide(
  ['E se ogni punto fosse una retta?', 'What if every point were a line?'],
  look(['Questo foglio è una mappa delle rette: ogni suo punto è una retta intera, con la sua altezza e la sua pendenza.', 'This sheet is a map of the lines: every point of it is a whole line, with its height and its slope.'], { x: ['quanto è alta la retta', 'how high the line is'], y: ['quanto è ripida', 'how steep it is'] }),
  light('here', ['Questo punto è la vostra retta, quella dell\'altro grafico.', 'This point is your line, the one of the other chart.']),
  light(['levels', 'minimum'], ['Gli anelli sono come le curve di livello di una valle: lungo un anello le rette sbagliano tutte allo stesso modo, e più dentro si sbaglia meno. In fondo c\'è la migliore.', 'The rings are like the contour lines of a valley: along one ring all the lines err by the same amount, and further in they err less. At the bottom is the best one.']),
  move('line-b', (p, c) => steepEnough(p, markerOf(c, 'here').y, markerOf(c, 'minimum').y), ['Scendete nella valle: cambiate la pendenza finché il vostro punto arriva in fondo.', 'Walk down the valley: change the slope until your point gets to the bottom.'], {
    after: (c) => (atTheBottom(c) ? ['Siete in fondo: da qui, ogni passo in qualunque direzione fa salire gli errori.', 'You are at the bottom: from here, any step in any direction makes the errors grow.'] : ['La pendenza è quella giusta. Per arrivare proprio in fondo manca l\'altezza: è l\'altro cursore.', 'The slope is right. To get all the way down only the height is missing: it is the other slider.']),
  }),
  so(['Allora cercare la retta migliore vuol dire scendere in fondo a una valle. Il fondo è uno solo: da qualunque parte si parta, si arriva lì.', 'Then looking for the best line means walking down to the bottom of a valley. There is only one bottom: wherever you start, you end up there.']),
);

const lines = bothWays({
  ask: ['Perché le rette sono due?', 'Why are there two lines?'],
  what: ['retta', 'line'],
  steps: [
    pick(
      ['Quando le due rette diventano una sola?', 'When do the two lines become one?'],
      [
        [['Quando i punti sono tantissimi', 'When there are very many points'], false, ['Con più punti le rette si conoscono meglio, ma restano due. Si uniscono solo se i punti sono tutti in fila.', 'With more points the lines are better known, but they stay two. They join only if the points are all in a row.']],
        [['Quando i punti sono tutti in fila', 'When the points are all in a row'], true, ['Allora indovinare in un verso o nell\'altro è lo stesso, e r vale 1 o -1.', 'Then guessing one way or the other is the same, and r is 1 or -1.']],
      ],
    ),
  ],
  answer: ['Perché le domande sono due: indovinare la seconda misura dalla prima, o la prima dalla seconda. Le due pendenze, moltiplicate, danno r al quadrato.', 'Because there are two questions: guessing the second measure from the first, or the first from the second. The two slopes, multiplied together, give r squared.'],
});

const rhoOf = (p) => hw.RHOS[p.rho];
const tryRho = guide(
  ['Che aspetto ha un legame debole?', 'What does a weak link look like?'],
  look((c) => [`${c.F.int(sizeOf(cloudOf(c)))} punti inventati. Quanto le due misure vanno insieme lo decidete voi: 0 per niente, 1 o -1 del tutto.`, `${c.F.int(sizeOf(cloudOf(c)))} made-up points. How much the two measures go together, you decide: 0 not at all, 1 or -1 completely.`], TWO_MEASURES),
  move('rho', (p) => Math.abs(rhoOf(p)) >= 0.9, (c) => [`Cominciate da uno forte: portatelo a ${c.F.plain(0.9)} o più (oppure a ${c.F.plain(-0.9)}).`, `Start with a strong one: bring it to ${c.F.plain(0.9)} or more (or to ${c.F.plain(-0.9)}).`], {
    after: ['I punti si stringono in una striscia, e le due rette quasi si toccano.', 'The points gather in a strip, and the two lines almost touch.'],
  }),
  move('rho', (p) => Math.abs(rhoOf(p)) >= 0.45 && Math.abs(rhoOf(p)) <= 0.55, (c) => [`Ora dimezzatelo: portatelo vicino a ${c.F.plain(0.5)} (o a ${c.F.plain(-0.5)}).`, `Now halve it: bring it close to ${c.F.plain(0.5)} (or to ${c.F.plain(-0.5)}).`], {
    after: (c) => [`La nuvola è già quasi tonda: la retta spiega solo ${c.F.hundred(explainedBy(cloudOf(c), lineOf(c, 'yx')))} parti su 100 delle differenze fra i punti.`, `The cloud is almost round already: the line accounts for only ${c.F.hundred(explainedBy(cloudOf(c), lineOf(c, 'yx')))} parts out of 100 of the differences between the points.`],
  }),
  so(['Quasi quello di nessun legame. Quanto si spiega lo dice r al quadrato, e metà di r vuol dire un quarto della spiegazione.', 'Almost like no link at all. How much is accounted for is what r squared says, and half of r means a quarter of the explanation.']),
);

/** The points all lie on the line: the reader's own ones, or the simulated ones with r equal to 1 or -1. */
const perfect = (c) => typicalHeight(cloudOf(c)) < 1e-9;
const residuals = leftOver({
  ask: ['Di quanto sbaglia la retta?', 'How far off is the line?'],
  steps: [
    light('zero', (c) => (perfect(c) ? ['Su questa linea la previsione è perfetta. Qui lo è sempre: i punti stanno tutti sulla retta.', 'On this line the prediction is perfect. Here it always is: the points all lie on the line.'] : [`Su questa linea la previsione è perfetta. In genere si sbaglia di ${c.F.sig(typicalHeight(cloudOf(c)), 2)}, un po' sopra e un po' sotto.`, `On this line the prediction is perfect. It is typically off by ${c.F.sig(typicalHeight(cloudOf(c)), 2)}, sometimes above and sometimes below.`])),
    { ...worstError(), when: (c) => !perfect(c) },
  ],
});

// --- la regressione verso la media

const TALL = 3;
const heirs = (c) => lineOf(c, 'yx').b;
const galton = guide(
  ['I genitori alti hanno figli alti come loro?', 'Do tall parents have children as tall as themselves?'],
  look((c) => [`Le altezze di ${c.F.int(sizeOf(cloudOf(c)))} figli e dei loro genitori, in pollici. I punti più grandi sono coppie che si ripetono.`, `The heights of ${c.F.int(sizeOf(cloudOf(c)))} children and of their parents, in inches. The larger points are pairs that come up again and again.`], { x: ['altezza dei genitori', 'height of the parents'], y: ['altezza del figlio', 'height of the child'] }),
  light('diagonal', ['Se in media i figli fossero alti proprio come i genitori, i punti starebbero intorno a questa linea.', 'If children were on average just as tall as their parents, the points would lie around this line.']),
  light('yx', ['Invece, in media, stanno su questa. È meno ripida: genitori molto alti, figli alti, ma un po\' meno.', 'Instead, on average, they lie on this one. It is less steep: very tall parents, tall children, but a little less so.']),
  pick(
    (c) => [`I genitori superano la media di ${c.F.int(TALL)} pollici. I figli, in genere, di quanto la superano?`, `The parents are ${c.F.int(TALL)} inches above the average. How far above it are the children, typically?`],
    [
      [(c) => [`Di ${c.F.int(TALL)} pollici`, `By ${c.F.int(TALL)} inches`], false, (c) => [`Di meno: ${c.F.num(TALL * heirs(c), 1)}. Passa ai figli circa ${c.F.hundred(heirs(c))} parti su 100 della differenza.`, `By less: ${c.F.num(TALL * heirs(c), 1)}. About ${c.F.hundred(heirs(c))} parts out of 100 of the difference get through to the children.`]],
      [(c) => [`Di circa ${c.F.num(TALL * heirs(c), 1)} pollici`, `By about ${c.F.num(TALL * heirs(c), 1)} inches`], true, (c) => [`Passa ai figli circa ${c.F.hundred(heirs(c))} parti su 100 della differenza. Il resto era il caso, che non si eredita.`, `About ${c.F.hundred(heirs(c))} parts out of 100 of the difference get through to the children. The rest was chance, which is not inherited.`]],
    ],
  ),
  so(['Alti sì, ma un po\' meno: tornano in parte verso la media di tutti. Galton la chiamò regressione, e il nome è rimasto a queste rette.', 'Tall, but a little less: they go part of the way back to the average of everyone. Galton called it regression, and the name has stuck to these lines.']),
);

const dayOf = (c, part) => short(c, markerOf(c, part).y);
const hosts = guide(
  ['Il computer peggiore di oggi lo sarà anche domani?', 'Will today\'s worst computer be the worst tomorrow?'],
  look((c) => [`Ogni punto è un computer: quanti allarmi ha fatto il primo giorno e quanti il secondo, rispetto agli altri. In rosso i ${c.F.int(layerOf(c, 'points').flags.reduce((s, v) => s + v, 0))} più rumorosi del primo giorno.`, `Each point is a computer: how many alarms it made on the first day and on the second, compared with the others. In red the ${c.F.int(layerOf(c, 'points').flags.reduce((s, v) => s + v, 0))} noisiest of the first day.`], { x: ['allarmi del primo giorno', 'alarms on the first day'], y: ['allarmi del secondo', 'alarms on the second'] }),
  light(['day1', 'day2'], (c) => [`Il pallino in alto è dove starebbero i rossi, in media, se il secondo giorno fosse uguale al primo: ${dayOf(c, 'day1')}. Quello in basso è dove sono davvero: ${dayOf(c, 'day2')}.`, `The dot above is where the red ones would be, on average, if the second day were like the first: ${dayOf(c, 'day1')}. The one below is where they really are: ${dayOf(c, 'day2')}.`]),
  move('mean-rho', (p) => hw.MEAN_RHOS[p['mean-rho']] <= 0.1, (c) => [`Fate in modo che un giorno non dica quasi niente dell'altro: portate il legame a ${c.F.plain(0.1)}.`, `Let one day say almost nothing about the other: bring the link down to ${c.F.plain(0.1)}.`], {
    after: (c) => [`I più rumorosi del primo giorno passano in media da ${dayOf(c, 'day1')} a ${dayOf(c, 'day2')}, quasi come tutti gli altri. Nessuno li ha riparati.`, `The noisiest of the first day go on average from ${dayOf(c, 'day1')} to ${dayOf(c, 'day2')}, almost like all the others. Nobody has fixed them.`],
  }),
  so(['Di solito no: una giornata pessima è anche sfortuna, e la sfortuna non si ripete. Attenti a dare il merito a chi è intervenuto nel frattempo.', 'Usually not: a terrible day is also bad luck, and bad luck does not repeat itself. Beware of giving the credit to whoever stepped in meanwhile.']),
);

// ---------------------------------------------------------------------------
// 3. Nei dati di sicurezza
// ---------------------------------------------------------------------------

/** The strongest pair of different columns in the matrix: its two cells, one on each side of the diagonal, and how strong it is. */
const strongest = (c) => {
  const [top] = hw.strongestPairs(c.data.values, 1);
  return top ? { r: top.r, cells: [top.i * c.data.labels.length + top.j, top.j * c.data.labels.length + top.i].map((index) => ({ index })) } : { r: 0, cells: [] };
};
const empty = (c) => c.data.values.some((row, i) => row[i] === null);
const matrix = guide(
  ['Quali colonne dicono la stessa cosa?', 'Which columns say the same thing?'],
  tell(join(['Ogni casella confronta due colonne dei dati. Più il colore è forte, più vanno insieme: in rosso nello stesso verso, in blu al contrario.', 'Each cell compares two columns of the data. The stronger the colour, the more they go together: red the same way, blue the opposite way.'], (c) => (empty(c) ? ['Grigio: una colonna che qui non cambia mai.', 'Grey: a column that never changes here.'] : null))),
  pick(
    ['Lungo la diagonale, dall\'angolo in alto a sinistra, il rosso è sempre pieno. Perché?', 'Along the diagonal, from the top left corner, the red is always full. Why?'],
    [
      [['Lì ogni colonna incontra se stessa', 'There each column meets itself'], true, ['Con se stessa ognuna va d\'accordo del tutto: non dice niente di nuovo. E sopra e sotto la diagonale ci sono le stesse coppie.', 'With itself each one agrees completely: it says nothing new. And above and below the diagonal there are the same pairs.']],
      [['Quelle colonne contano di più', 'Those columns matter most'], false, ['Lì ogni colonna incontra se stessa, e con se stessa va d\'accordo del tutto.', 'There each column meets itself, and with itself it agrees completely.']],
    ],
  ),
  find((c) => strongest(c).cells, {
    text: ['Trovate la coppia di colonne diverse che va più insieme: la casella più colorata fuori dalla diagonale.', 'Find the two different columns that go together most: the most coloured cell off the diagonal.'],
    after: (c) => (Math.abs(strongest(c).r) > 0.9 ? ['Misurano quasi la stessa cosa.', 'They measure almost the same thing.'] : ['Qui è il legame più forte, ma non vuol dire che misurino la stessa cosa.', 'It is the strongest link here, but it does not mean that they measure the same thing.']),
  }),
  move('method', (p) => p.method === 'spearman', ['Passate a Spearman, che non guarda i valori ma solo chi viene prima e chi dopo.', 'Switch to Spearman, which does not look at the values but only at what comes before and what after.'], {
    after: ['I colori cambiano di più dove ci sono pochi valori enormi, come nei byte: prima comandavano quelli.', 'The colours change most where there are a few huge values, as in the bytes: before, those were in charge.'],
  }),
  so(['Quelle con la casella quasi piena. Due colonne così non raddoppiano le prove di un rivelatore: valgono quasi come una sola.', 'Those with an almost full cell. Two such columns do not double the evidence of a detector: they are worth little more than one.']),
);

// --- la chiave rubata dalla corrente

const guessesOf = (c) => Array.from(c.data.values);
/** Whether the right key has the highest bar of all. */
const keyFound = (c) => guessesOf(c).every((v, k) => k === c.data.accent || v < c.data.values[c.data.accent]);
const bars = guide(
  ['Si può rubare una chiave misurando la corrente?', 'Can a key be stolen by measuring electric power?'],
  look(['Un chip che cifra consuma un po\' di più o un po\' di meno, secondo i dati. Ogni barra è una chiave possibile per un pezzo del segreto: quanto il consumo che prevede somiglia a quello misurato.', 'A chip that encrypts uses a little more or a little less power, depending on the data. Each bar is a possible key for one piece of the secret: how well the power it predicts matches the one measured.'], { x: ['le 256 chiavi possibili', 'the 256 possible keys'], y: ['quanto somiglia', 'how well it matches'] }),
  light('band', ['Fino a queste linee ci arriva anche il caso da solo. Solo una barra più alta merita attenzione.', 'Chance alone can get as far as these lines. Only a taller bar deserves attention.']),
  find('max', {
    part: 'others',
    text: ['Trovate la barra più alta: passateci sopra, o toccatela.', 'Find the tallest bar: move over it, or tap it.'],
    after: (c) => (keyFound(c) ? ['È la chiave giusta: questo pezzo del segreto è scoperto.', 'It is the right key: this piece of the secret is out.'] : ['Non è quella giusta, segnata in rosso: con così poche misure, o con così tanto rumore, vince il caso.', 'It is not the right one, marked in red: with so few measurements, or so much noise, chance wins.']),
  }),
  move('cpa-traces', (p) => hw.CPA_SIZES[p['cpa-traces']] <= 30, (c) => [`Ora date a chi attacca poche misure: ${c.F.int(30)} o meno.`, `Now give the attacker few measurements: ${c.F.int(30)} or less.`], {
    after: (c) => (keyFound(c) ? ['Qui bastano lo stesso, perché c\'è poco rumore.', 'Here they are enough all the same, because there is little noise.'] : ['La chiave giusta si perde fra le altre: il caso ne alza molte, e qualcuna ancora di più.', 'The right key gets lost among the others: chance lifts many of them, and some even higher.']),
  }),
  so(['Sì, un pezzo alla volta: per ognuno bastano 256 prove, mentre indovinare la chiave intera è impossibile. Per questo i chip sicuri nascondono il loro consumo.', 'Yes, one piece at a time: 256 tries are enough for each, while guessing the whole key is impossible. This is why secure chips hide how much power they use.']),
);

/** The first number of measurements from which the right key stays ahead of every wrong one, or null. */
const aheadFrom = (c) => {
  const [right, wrong] = [0, 1].map((i) => valuesOf(c, i));
  const behind = right.reduce((at, v, i) => (v > wrong[i] ? at : i), -1);
  return behind < right.length - 1 ? c.data.x[behind + 1] : null;
};
const evolution = guide(
  ['Quante misure servono per trovarla?', 'How many measurements does it take to find it?'],
  look(['A ogni misura in più si rifanno i conti: una linea è la chiave giusta, l\'altra la migliore fra le 255 sbagliate.', 'With every new measurement the sums are done again: one line is the right key, the other the best of the 255 wrong ones.'], { x: ['sempre più misure', 'more and more measurements'], y: ['quanto somiglia', 'how well it matches'] }),
  move('cpa-traces', (p) => hw.CPA_SIZES[p['cpa-traces']] >= 1000, (c) => [`Adesso le misure sono poche, e le linee troppo corte: portatele ad almeno ${c.F.int(1000)}.`, `Now the measurements are few, and the lines too short: bring them to at least ${c.F.int(1000)}.`], {
    when: (c) => c.data.x.length < 5,
    after: ['Ecco: ora si vede come vanno le cose, misura dopo misura.', 'There: now one can see how things go, measurement after measurement.'],
  }),
  sketch('series:1', ['Disegnate la migliore fra le sbagliate: che cosa le succede con sempre più misure?', 'Draw the best of the wrong ones: what happens to it with more and more measurements?'], {
    hide: ['series:2'],
    after: ['All\'inizio il caso la porta in alto, poi scende: con tante misure fingere diventa difficile.', 'At first chance lifts it high, then it comes down: with many measurements it is hard to pretend.'],
  }),
  light('series:0', (c) => [`La chiave giusta invece si assesta: alla fine la somiglianza è ${c.F.num(last(valuesOf(c, 0)), 2)}, dove 1 sarebbe perfetta.`, `The right key settles instead: in the end it matches at ${c.F.num(last(valuesOf(c, 0)), 2)}, where 1 would be perfect.`]),
  light('series:2', ['Questa linea è fin dove arriva il caso da solo, e scende con le misure. Chi resta sopra, quasi di sicuro, non ci è arrivato per fortuna.', 'This line is how far chance alone can get, and it comes down with the measurements. Whoever stays above it, almost certainly, has not got there by luck.']),
  so((c) => {
    const from = aheadFrom(c);
    return from === null
      ? ['Più di queste: qui la chiave giusta non è ancora davanti alle altre. Con più rumore ne servono di più.', 'More than these: here the right key is not ahead of the others yet. The more noise, the more it takes.']
      : [`Qui la chiave giusta passa in testa a ${c.F.int(from)} misure, e ci resta. Con più rumore ne servono molte di più: il rumore è la prima difesa.`, `Here the right key takes the lead at ${c.F.int(from)} measurements, and keeps it. With more noise it takes many more: noise is the first defence.`];
  }),
);

// ---------------------------------------------------------------------------

/** The guides by the name of their chart: 'section/figure', the same in the page and in the program. */
export const GUIDES = Object.freeze({
  'dataset/scatter': scatter,
  'tryPoints/points': yourPoints,
  'covariance/quadrants': quadrants,
  'limits/anscombe1': honest,
  'limits/anscombe2': curved,
  'limits/anscombe3': stray,
  'limits/anscombe4': loner,
  'trySampling/hist': sampled,
  'tryLine/line': tryLine,
  'tryLine/plane': tryPlane,
  'lines/scatter': lines,
  'tryRho/scatter': tryRho,
  'explained/residuals': residuals,
  'mean/galton': galton,
  'mean/hosts': hosts,
  'nslkdd/matrix': matrix,
  'tryCpa/bars': bars,
  'tryCpa/evolution': evolution,
});
