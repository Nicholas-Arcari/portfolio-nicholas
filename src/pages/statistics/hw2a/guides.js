// src/pages/statistics/hw2a/guides.js
// Le guide dei grafici dell'Homework #2, per chi non conosce la statistica ne'
// la crittografia: sotto ogni grafico la domanda a cui risponde, e in pochi
// passi la risposta, con parole di tutti i giorni e qualcosa da fare con le
// proprie mani. Le parole con cui si scrivono sono in chartkit/kitSteps.js,
// quello che si legge dai dati in chartkit/kitRead.js. Ogni guida porta il
// nome del suo grafico, 'sezione/grafico', lo stesso nella pagina e nel
// programma. Il messaggio e lo spostamento li sceglie chi legge, anche dentro
// la scheda: puo' essere una frase lunga, una parola, o niente lettere.
import * as hw from './homework2a.js';
import { FAST_RATE } from './view.js';
import { firstWhere, last, valueAt, valuesOf } from '../chartkit/kitRead.js';
import { HIGHEST_BAR, join } from '../chartkit/kitRecipes.js';
import { axis, find, guide, light, look, move, moved, pick, sketch, so } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

const HOW_MANY_TIMES = ['quante volte', 'how many times'];
/** The axes of the charts by length. */
const BY_LENGTH = [axis('x', ['quante lettere ha il testo', 'how many letters it has']), axis('y', ['quante volte trova la chiave', 'how often it finds the key'])];

/** The index of E, the most used letter in English. */
const E = 4;
const top = (values) => values.indexOf(Math.max(...values));
const hasLetters = (c) => c.data.letters > 0;
/** So many times, so many letters, in words. */
const times = ({ F }, n) => (n === 1 ? ['1 volta', '1 time'] : [`${F.int(n)} volte`, `${F.int(n)} times`]);
const letters = ({ F }, n) => (n === 1 ? ['1 lettera', '1 letter'] : [`${F.int(n)} lettere`, `${F.int(n)} letters`]);

// ---------------------------------------------------------------------------
// 2.3 Le lettere del messaggio, quelle del cifrato, i byte sulla curva
// ---------------------------------------------------------------------------

/** From so many letters on, a message begins to look like its language. */
const A_SENTENCE = 40;
/** The most used letters of English, and how much of a text they make. */
const MOST_USED = 8;
const favourites = ({ data: { english } }) => english.map((q, i) => i).sort((a, b) => english[b] - english[a]).slice(0, MOST_USED);
const shareOf = (list, values) => list.reduce((s, i) => s + values[i], 0);
const fingerprint = guide(
  ['Una lingua ha un\'impronta digitale?', 'Does a language have a fingerprint?'],
  look(['Ogni barra conta una lettera del messaggio scritto nella sezione 1.1: più è alta, più volte compare.', 'Each bar counts one letter of the message written in section 1.1: the taller, the more often it appears.'], { x: ['le lettere dell\'alfabeto', 'the letters of the alphabet'], y: HOW_MANY_TIMES }),
  light('expected', ['I trattini dicono quante volte quella lettera compare di solito in un testo inglese lungo uguale. Vengono da un libro, Alice nel paese delle meraviglie.', 'The dashes say how often that letter usually appears in an English text just as long. They come from a book, Alice in Wonderland.'], { when: hasLetters }),
  find('max', {
    quiet: true,
    when: hasLetters,
    text: HIGHEST_BAR,
    after(c) {
      const { values, labels, english } = c.data;
      const i = c.found.index;
      const [n, all, usual] = [times(c, values[i]), letters(c, c.data.letters), c.F.hundred(english[i])];
      return [`La ${labels[i]} compare ${n[0]} su ${all[0]}: ${c.F.hundred(values[i] / c.data.letters)} su 100. In inglese di solito sono ${usual}.`, `${labels[i]} appears ${n[1]} in ${all[1]}: ${c.F.hundred(values[i] / c.data.letters)} out of 100. In English it is usually ${usual}.`];
    },
  }),
  move('message', (p, c, start) => p.message !== start.message && c.data.letters >= A_SENTENCE, [`Ora scrivete voi, in inglese, una frase di almeno ${A_SENTENCE} lettere: le barre vanno verso i trattini?`, `Now write your own sentence in English, at least ${A_SENTENCE} letters long: do the bars move towards the dashes?`], {
    after(c) {
      const list = favourites(c);
      const names = list.map((i) => c.data.labels[i]).join(' ');
      const [here, usual] = [shareOf(list, c.data.values) / c.data.letters, shareOf(list, c.data.english)].map(c.F.hundred);
      return [`Le otto lettere più usate in inglese sono ${names}: qui fanno ${here} lettere su 100, in un libro ${usual}.`, `The eight most used letters in English are ${names}: here they make ${here} letters out of 100, in a book ${usual}.`];
    },
  }),
  so(['Sì: quali lettere usa, e quanto spesso. In una frase si intravede, in una pagina è chiara. È da qui che comincia chi vuole leggere un messaggio segreto.', 'Yes: which letters it uses, and how often. In a sentence it can be glimpsed, in a page it is clear. This is where anyone who wants to read a secret message begins.']),
);

/** A shift, in words. */
const places = (s) => (s === 1 ? ['1 posto', '1 place'] : [`${s} posti`, `${s} places`]);
/** The letter of the message that became the one found in the ciphertext. */
const before = (c) => (c.found.index - c.data.shift + 26) % 26;
const shifted = guide(
  ['Spostare le lettere basta a nascondere un messaggio?', 'Is shifting the letters enough to hide a message?'],
  look((c) => join(c.data.shift === 0 ? ['Con spostamento 0 ogni lettera resta com\'è.', 'With shift 0 every letter stays as it is.'] : [`Ogni lettera è diventata quella ${places(c.data.shift)[0]} più avanti: la A è diventata ${c.data.labels[c.data.shift]}.`, `Every letter became the one ${places(c.data.shift)[1]} further on: A became ${c.data.labels[c.data.shift]}.`], ['Le barre contano le lettere del messaggio cifrato.', 'The bars count the letters of the encrypted message.'])(c), { x: ['le lettere del cifrato', 'the letters of the ciphertext'], y: HOW_MANY_TIMES }),
  find('max', {
    quiet: true,
    when: hasLetters,
    text: HIGHEST_BAR,
    after: (c) => (before(c) === E ? ['Nel messaggio era una E, la lettera più usata in inglese. Chi lo indovina sa già di quanti posti tornare indietro.', 'In the message it was an E, the most used letter in English. Whoever guesses that already knows how many places to go back.'] : [`Nel messaggio era una ${c.data.labels[before(c)]}, non la E come ci si aspetterebbe: una lettera sola può ingannare, la forma di tutte insieme no.`, `In the message it was ${c.data.labels[before(c)]}, not E as one would expect: a single letter can mislead, the shape of them all together does not.`]),
  }),
  move('shift', moved('shift'), ['Cambiate lo spostamento, e guardate la forma che fanno le barre.', 'Change the shift, and watch the shape the bars make.'], { after: ['La forma resta la stessa: scorre di lato, e quello che esce da una parte rientra dall\'altra.', 'The shape stays the same: it slides sideways, and what goes out on one side comes back in on the other.'] }),
  move('shift', (p) => p.shift === 0, ['Ora mettetevi nei panni di chi attacca: muovetelo finché le barre cadono sui trattini, che sono le lettere di un libro inglese.', 'Now put yourself in the shoes of an attacker: move it until the bars fall on the dashes, which are the letters of an English book.'], {
    when: (c) => c.data.letters >= A_SENTENCE,
    after: ['Ci siete: con 0 ogni lettera è tornata al suo posto, e il messaggio si legge.', 'There you are: with 0 every letter is back in its place, and the message can be read.'],
  }),
  so(['No: le barre cambiano posto, ma non forma, e gli spostamenti possibili sono solo 26. Chi conosce la lingua li prova tutti e ritrova il messaggio.', 'No: the bars change place but not shape, and there are only 26 possible shifts. Whoever knows the language tries them all and gets the message back.']),
);

const ALIKE = ['Ogni numero esce quasi lo stesso numero di volte, in qualunque lingua sia il messaggio: non c\'è una forma da riconoscere.', 'Every number comes up almost equally often, whatever the language of the message: there is no shape to recognise.'];
const scrambled = guide(
  ['Che aspetto ha un messaggio cifrato bene?', 'What does a well encrypted message look like?'],
  look(['Un brano inglese, cifrato con la curva ellittica, è diventato una fila di numeri da 0 a 255. Ogni barra conta quante volte è uscito un numero.', 'A piece of English, encrypted with the elliptic curve, became a string of numbers from 0 to 255. Each bar counts how often one number came up.'], { x: ['i 256 numeri possibili', 'the 256 possible numbers'], y: HOW_MANY_TIMES }),
  light('expected', ({ data, F }) => [`La linea tratteggiata è quello che farebbe un dado con 256 facce: ogni numero circa ${F.int(data.expected)} volte.`, `The dashed line is what a die with 256 faces would do: every number about ${F.int(data.expected)} times.`]),
  find('max', {
    quiet: true,
    text: ['Trovate il numero uscito più spesso, la barra più alta: passateci sopra, o toccatela.', 'Find the number that came up most often, the tallest bar: move over it, or tap it.'],
    after({ data, F, found }) {
      const n = F.int(data.values[found.index]);
      return [`È uscito ${n} volte. Con 256 numeri è normale: il caso, da solo, fa differenze così grandi ${F.often(data.pValue)}.`, `It came up ${n} times. With 256 numbers that is normal: chance alone makes differences this large ${F.often(data.pValue)}.`];
    },
  }),
  pick(['Da queste barre si può capire in che lingua era scritto il messaggio?', 'Can these bars tell in which language the message was written?'], [
    [['Sì, dalle barre più alte', 'Yes, from the tallest bars'], false, ALIKE],
    [['No', 'No'], true, ALIKE],
    [['Solo se il messaggio è lungo', 'Only if the message is long'], false, ALIKE],
  ]),
  so(['Sembra fatto a caso: barre quasi uguali, che non dicono niente del testo. Quando le lettere si spostano soltanto, invece, la forma della lingua resta lì da vedere.', 'It looks random: bars nearly all alike, which say nothing about the text. When letters are only shifted, instead, the shape of the language is there for all to see.']),
);

// ---------------------------------------------------------------------------
// 3. La crittanalisi: il corpus, la chiave, quante lettere servono, i metodi
// ---------------------------------------------------------------------------

/** Where the dashes are furthest from the bars, and how far that is. */
const furthest = ({ data: { values, expected } }) => {
  const apart = values.map((v, i) => Math.abs(v - expected[i]));
  return { index: top(apart), by: Math.max(...apart) };
};
const MOST_USED_IS = (c) => {
  const i = top(c.data.values);
  return [`In questo libro la più usata è la ${c.data.labels[i]}: ${c.F.hundred(c.data.values[i])} lettere su 100.`, `In this book the most used is ${c.data.labels[i]}: ${c.F.hundred(c.data.values[i])} letters out of 100.`];
};
const usedMost = (letter) => [[letter, letter], (c) => c.data.labels[top(c.data.values)] === letter, MOST_USED_IS];
const chapters = guide(
  ['Ogni capitolo di un libro usa le stesse lettere?', 'Does every chapter of a book use the same letters?'],
  pick(['Prima una scommessa: in inglese, qual è la lettera più usata?', 'First a guess: in English, which letter is used most?'], ['A', 'E', 'S', 'T'].map(usedMost), { hide: ['bars', 'expected'] }),
  look([`Le barre vengono dai primi ${hw.SPLIT.training.length} capitoli di Alice nel paese delle meraviglie: più una barra è alta, più quella lettera è usata.`, `The bars come from the first ${hw.SPLIT.training.length} chapters of Alice in Wonderland: the taller a bar, the more that letter is used.`], { x: ['le lettere dell\'alfabeto', 'the letters of the alphabet'], y: ['che parte del testo', 'how much of the text'] }),
  light('expected', [`I trattini sono gli altri ${hw.SPLIT.test.length} capitoli, contati a parte.`, `The dashes are the other ${hw.SPLIT.test.length} chapters, counted separately.`]),
  find((c) => ({ index: furthest(c).index }), {
    quiet: true,
    text: ['Quale lettera cambia di più da una parte all\'altra del libro? Cercate il trattino più lontano dalla cima della sua barra.', 'Which letter changes most from one part of the book to the other? Look for the dash furthest from the top of its bar.'],
    after(c) {
      const i = furthest(c).index;
      const [a, b] = [c.data.values[i], c.data.expected[i]].map(c.F.hundred);
      return [`La ${c.data.labels[i]}: ${a} su 100 nei primi capitoli, ${b} negli ultimi.`, `${c.data.labels[i]}: ${a} out of 100 in the first chapters, ${b} in the last ones.`];
    },
  }),
  so((c) => [`Quasi: anche la lettera che cambia di più cambia di ${c.F.hundred(furthest(c).by)} su 100. Per questo le lettere contate in un libro aiutano a riconoscere altri testi della stessa lingua.`, `Almost: even the letter that changes most changes by ${c.F.hundred(furthest(c).by)} out of 100. That is why the letters counted in one book help to recognise other texts in the same language.`]),
);

/** At most so many letters: a message too short for the method. */
const A_WORD = 5;
const guessed = (c) => c.data.key === c.data.shift;
const NO_LETTERS = ['Il messaggio non ha lettere: nessuno spostamento è più credibile degli altri.', 'The message has no letters: no shift is more believable than the others.'];
const keyless = guide(
  ['Come si trova una chiave senza conoscerla?', 'How can you find a key you do not know?'],
  look(['Chi attacca prova tutti i 26 spostamenti. Per ognuno si chiede: il testo che ne esce sembra inglese? La barra dice quanto quello spostamento è credibile.', 'The attacker tries all 26 shifts. For each one: does the text that comes out look like English? The bar says how believable that shift is.'], { x: ['i 26 spostamenti possibili', 'the 26 possible shifts'], y: ['quanto è credibile', 'how believable it is'] }),
  find('max', {
    quiet: true,
    when: (c) => c.data.key !== null,
    text: HIGHEST_BAR,
    after: (c) => (guessed(c) ? [`È ${c.data.key}, proprio lo spostamento usato per cifrare: trovato senza chiederlo a nessuno.`, `It is ${c.data.key}, the very shift used to encrypt: found without asking anybody.`] : [`È ${c.data.key}, ma per cifrare si è usato ${c.data.shift}: il messaggio è corto, o non somiglia abbastanza all'inglese.`, `It is ${c.data.key}, but the shift used to encrypt is ${c.data.shift}: the message is short, or not enough like English.`]),
  }),
  move('shift', moved('shift'), ['Cambiate lo spostamento con cui si cifra. Il metodo se ne accorge?', 'Change the shift used to encrypt. Does the method notice?'], {
    after(c) {
      if (c.data.key === null) return NO_LETTERS;
      return guessed(c) ? [`Sì: adesso la barra alta è su ${c.data.key}, lo spostamento nuovo.`, `Yes: the tall bar is now at ${c.data.key}, the new shift.`] : [`Si sposta, ma su ${c.data.key} invece che su ${c.data.shift}: con questo messaggio il metodo si confonde.`, `It moves, but to ${c.data.key} instead of ${c.data.shift}: with this message the method gets confused.`];
    },
  }),
  move('message', (p, c, start) => p.message !== start.message && c.data.letters > 0 && c.data.letters <= A_WORD, [`Ora scrivete un messaggio cortissimo: una parola inglese di ${A_WORD} lettere o meno.`, `Now write a very short message: an English word of ${A_WORD} letters or fewer.`], {
    when: (c) => c.data.letters > A_WORD,
    after(c) {
      const most = c.F.hundred(Math.max(...c.data.values));
      return guessed(c) ? [`Trova ancora la chiave, ma con meno certezza: ${most} su 100. Con un'altra parola potrebbe sbagliare.`, `It still finds the key, but with less certainty: ${most} out of 100. With another word it might be wrong.`] : [`Sbaglia: dice ${c.data.key}, ma quella vera è ${c.data.shift}. Con così poche lettere tante parole diverse sembrano inglesi.`, `It is wrong: it says ${c.data.key}, but the true one is ${c.data.shift}. With so few letters, many different words look like English.`];
    },
  }),
  so(['Provandole tutte, e tenendo quella che dà il testo più simile all\'inglese. Servono abbastanza lettere: con una parola sola vince spesso una chiave sbagliata.', 'By trying them all, and keeping the one whose text looks most like English. It takes enough letters: with a single word a wrong key often wins.']),
);

/** From here on the method is hardly ever wrong. */
const ALMOST_ALWAYS = 0.99;
const enough = (c) => firstWhere(c, 0, (v) => v >= ALMOST_ALWAYS);
/** How often the line i finds the key with so many letters, in words. */
const often = (c, i, n) => c.F.often(valueAt(c, i, n));
const howLong = guide(
  ['Quanto deve essere lungo un messaggio per tradirsi?', 'How long must a message be to give itself away?'],
  sketch('series:0', (c) => [`Si cifra un pezzo di libro, e si cerca la chiave contando le lettere. Con 1 lettera la si trova ${often(c, 0, 1)}. Più a destra ci sono più lettere: continuate voi la linea.`, `Encrypt a piece of a book, then look for the key by counting the letters. With 1 letter it is found ${often(c, 0, 1)}. Further right there are more letters: go on with the line yourself.`], {
    given: 0.2,
    hide: 'series:1',
    marks: BY_LENGTH,
    after: (c) => [`Sale in fretta. 10 lettere: ${often(c, 0, 10)}. 20 lettere: ${often(c, 0, 20)}.`, `It climbs fast. 10 letters: ${often(c, 0, 10)}. 20 letters: ${often(c, 0, 20)}.`],
  }),
  find((c) => ({ index: enough(c) }), {
    quiet: true,
    light: 'series:0',
    text: (c) => [`Da quante lettere in poi trova la chiave almeno ${c.F.hundred(ALMOST_ALWAYS)} volte su 100? Cercate il primo pallino che ci arriva.`, `From how many letters on does it find the key at least ${c.F.hundred(ALMOST_ALWAYS)} times out of 100? Look for the first dot that gets there.`],
    after: (c) => [`Da ${c.data.x[enough(c)]}: meno di una riga di testo.`, `From ${c.data.x[enough(c)]}: less than a line of text.`],
  }),
  light('series:1', ['Questa linea è una garanzia, calcolata senza provare niente: se le lettere fossero estratte a caso, il metodo non potrebbe andare peggio di così. Sui testi corti non promette niente.', 'This line is a guarantee, computed without trying anything: if the letters were drawn at random, the method could not do worse than this. On short texts it promises nothing.']),
  so((c) => [`Pochissimo: con ${c.data.x[enough(c)]} lettere, meno di una riga, la chiave si trova quasi sempre. Ogni lettera in più è un indizio, e gli indizi si sommano.`, `Not long at all: with ${c.data.x[enough(c)]} letters, less than a line, the key is almost always found. Every further letter is a clue, and clues add up.`]),
);

/** Three of the methods (hw.METHODS): the most frequent letter alone, all the letters, four letters in a row. */
const [ONE_LETTER, ALL_LETTERS, IN_A_ROW] = ['top', 'unigram', 'quadgram'].map((m) => hw.METHODS.indexOf(m));
const line = (i) => `series:${i}`;
const ONE_CLUE = (c) => [`Indovina ${c.F.often(last(valuesOf(c, ONE_LETTER)))}: a volte la lettera più usata è un'altra, come la T o la A.`, `It is right ${c.F.often(last(valuesOf(c, ONE_LETTER)))}: sometimes the most used letter is another one, such as T or A.`];
const rightBetween = (lo, hi) => (c) => {
  const p = last(valuesOf(c, ONE_LETTER));
  return p >= lo && p < hi;
};
const clues = guide(
  ['Basta sapere che la E è la lettera più usata?', 'Is it enough to know that E is the most used letter?'],
  pick((c) => [`Ogni linea è un modo di cercare la chiave. Manca il più semplice: dire che la lettera più usata nel cifrato è una E, e basta. Con ${last(c.data.x)} lettere quante volte indovina?`, `Each line is a way to look for the key. The simplest is missing: saying that the most used letter in the ciphertext is an E, and that is all. With ${last(c.data.x)} letters, how often is it right?`], [
    [['Quasi sempre', 'Almost always'], rightBetween(0.9, 2), ONE_CLUE],
    [['Circa 3 volte su 4', 'About 3 times out of 4'], rightBetween(0.5, 0.9), ONE_CLUE],
    [['Quasi mai', 'Hardly ever'], rightBetween(0, 0.5), ONE_CLUE],
  ], { hide: line(ONE_LETTER), marks: BY_LENGTH }),
  light([line(ONE_LETTER), line(ALL_LETTERS)], (c) => {
    const n = c.data.x[firstWhere(c, ALL_LETTERS, (v) => v >= 0.9)];
    return [`Eccolo, in basso. La linea alta invece conta tutte le lettere, non solo la più usata: con ${n} indovina già ${often(c, ALL_LETTERS, n)}.`, `Here it is, at the bottom. The high line counts all the letters instead, not only the most used: with ${n} it is already right ${often(c, ALL_LETTERS, n)}.`];
  }),
  light([line(ALL_LETTERS), line(IN_A_ROW)], (c) => [`Questa in più guarda l'ordine, quattro lettere alla volta: TION in inglese si vede spesso, NTOI no. Con ${A_WORD} lettere indovina ${often(c, IN_A_ROW, A_WORD)}; contandole soltanto, ${often(c, ALL_LETTERS, A_WORD)}.`, `The other one looks at the order too, four letters at a time: TION is common in English, NTOI is not. With ${A_WORD} letters it is right ${often(c, IN_A_ROW, A_WORD)}; just counting them, ${often(c, ALL_LETTERS, A_WORD)}.`]),
  so(['No: è un indizio solo, e spesso inganna. Chi conta tutte le lettere, e guarda in che ordine stanno, indovina con molto meno testo.', 'No: it is a single clue, and it often misleads. Whoever counts all the letters, and looks at their order, gets there with far less text.']),
);

// ---------------------------------------------------------------------------
// 4.4 Quanto costa rompere una chiave piu' lunga
// ---------------------------------------------------------------------------

/** The points and the line of an attack: trying every key, and the clever one that keeps a table. */
const [EVERY_KEY, CLEVER] = [0, 1].map((i) => [line(i), line(i + 3)]);
/** The operations an attack takes with a key of so many bits, from its line. */
const work = ({ data: { fits } }, attack, bits) => 2 ** (fits[attack].constant + fits[attack].exponent * bits);
/** The bits of a real key, and the age of the universe in seconds. */
const A_REAL_KEY = 256;
const UNIVERSE = 13.8e9 * 365.25 * 86400;
const ages = (c) => work(c, 'bsgs', A_REAL_KEY) / FAST_RATE / UNIVERSE;
const FOREVER = (c) => {
  const doublings = (A_REAL_KEY - last(c.data.x)) / 2;
  return [`Da ${last(c.data.x)} a ${A_REAL_KEY} bit il suo lavoro raddoppia ${doublings} volte: ci vorrebbero più di ${c.F.about(Math.floor(ages(c) / 1e8) / 10)} miliardi di volte l'età dell'universo.`, `From ${last(c.data.x)} to ${A_REAL_KEY} bits its work doubles ${doublings} times: it would take more than ${c.F.about(Math.floor(ages(c) / 1e8) / 10)} billion times the age of the universe.`];
};
const longer = guide(
  ['Quanto è più difficile rompere una chiave più lunga?', 'How much harder is a longer key to break?'],
  look((c) => {
    const [a, b] = c.data.yTicks;
    return [`Più a destra, chiavi più lunghe; più in alto, più tentativi per trovarle. Ogni riga della griglia vale ${2 ** (b - a)} volte quella sotto.`, `Further right, longer keys; further up, more tries to find them. Every line of the grid is worth ${2 ** (b - a)} times the one below.`];
  }, { x: ['quanto è lunga la chiave, in bit', 'how long the key is, in bits'], y: ['quanti tentativi', 'how many tries'] }),
  light(EVERY_KEY, ['Questo è chi prova tutte le chiavi, una per una. A ogni bit in più il lavoro raddoppia: con 10 bit in più è circa mille volte tanto.', 'This is whoever tries all the keys, one by one. With every further bit the work doubles: with 10 more bits it is about a thousand times as much.']),
  find('last', {
    part: line(1),
    light: CLEVER,
    quiet: true,
    text: (c) => [`Un metodo più furbo si prepara prima una tabella di appunti. Trovate il suo ultimo pallino, con una chiave di ${last(c.data.x)} bit.`, `A cleverer method first prepares a table of notes. Find its last dot, with a key of ${last(c.data.x)} bits.`],
    after(c) {
      const bits = last(c.data.x);
      const [few, many] = [c.F.about(2 ** last(valuesOf(c, 1))), c.F.about(work(c, 'exhaustive', bits) / 1e9)];
      return [`Gli bastano circa ${few} tentativi. Provandole tutte ne servirebbero circa ${many} miliardi.`, `About ${few} tries are enough for it. Trying them all would take about ${many} billion.`];
    },
  }),
  pick([`E una chiave vera, di ${A_REAL_KEY} bit? Quanto ci mette il metodo furbo, con mille miliardi di tentativi al secondo?`, `And a real key, of ${A_REAL_KEY} bits? How long does the clever method take, with a trillion tries a second?`], [
    [['Qualche giorno', 'A few days'], false, FOREVER],
    [['Qualche secolo', 'A few centuries'], false, FOREVER],
    [['Più dell\'età dell\'universo', 'Longer than the age of the universe'], (c) => ages(c) > 1, FOREVER],
  ]),
  so((c) => [`A provarle tutte, ogni bit in più raddoppia il lavoro; al metodo furbo ne servono due. A ${last(c.data.x)} bit è questione di un attimo, a ${A_REAL_KEY} non basta l'età dell'universo.`, `Trying them all, every further bit doubles the work; the clever method needs two. At ${last(c.data.x)} bits it is a matter of a moment, at ${A_REAL_KEY} the age of the universe is not enough.`]),
);

/** The guide of each chart, by its name. */
export const GUIDES = Object.freeze({
  'properties/letters': fingerprint,
  'properties/cipher': shifted,
  'properties/bytes': scrambled,
  'corpus/letters': chapters,
  'algorithm/posterior': keyless,
  'lengths/success': howLong,
  'methods/success': clues,
  'scaling/cost': longer,
});
