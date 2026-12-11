// src/pages/statistics/hw2/guides.js
// Le guide dei grafici dell'Homework #1 - Exercise 2, per chi non conosce la
// statistica ne' i portafogli di criptovalute: sotto ogni grafico la domanda a
// cui risponde, e in pochi passi la risposta, con parole di tutti i giorni e
// qualcosa da fare con le proprie mani. Le parole con cui si scrivono sono in
// chartkit/kitSteps.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma. I grafici
// mostrano tanti casi estratti una volta per tutte; dove si puo', un segno ci
// mette sopra il caso di chi legge: la frase che estrae, la parola che
// aggiunge, il conto che sceglie (i campi della sezione 1.1, letti da view.js).
import * as hw from './homework2.js';
import * as view from './view.js';
import { join } from '../chartkit/kitRecipes.js';
import { axis, find, guide, here, light, look, move, moved, pick, point, sketch, so } from '../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// Parole che tornano
// ---------------------------------------------------------------------------

const ONES = ['quanto spesso è 1', 'how often it is 1'];
const PAIRS = ['quante coppie', 'how many pairs'];
const ADDRESSES = ['quanti indirizzi', 'how many addresses'];
const A_COIN = ['La linea tratteggiata è una moneta: 1 la metà delle volte, 0 l\'altra metà.', 'The dashed line is a coin: 1 half of the time, 0 the other half.'];
const BY_LOT = ['I trattini sono quello che farebbe il caso: due file di cifre tirate a sorte, confrontate una per una.', 'The dashes are what chance would do: two rows of digits drawn by lot, compared one by one.'];
const differing = ({ data }) => [`quante cifre diverse, su ${data.bits}`, `how many digits differ, of ${data.bits}`];
/** When section 1.1 holds something that is not a phrase or an account. */
const NOT_VALID = ['Nei campi della sezione 1.1 qualcosa non va: riportateli ai valori iniziali.', 'Something is wrong in the fields of section 1.1: put the starting values back.'];

/** Where the middle of the bar that counts a distance is. */
const placeOf = ({ lo, width }, distance) => (Math.floor((distance - lo) / width) + 0.5);

// ---------------------------------------------------------------------------
// Passi che tornano
// ---------------------------------------------------------------------------

/** The phrase drawn at random with the button of section 1.1: `marks` and `after` say what of it the chart shows; `has`, what it must have. */
const yourPhrase = (text, { marks, after, has = (own) => !!own }) =>
  move('phrase', (p, c, start) => p.mnemonic !== start.mnemonic && has(c.own), text, {
    own: view.ownSentence,
    marks: (c) => (has(c.own) ? marks(c) : []),
    after: (c) => (has(c.own) ? after(c) : NOT_VALID),
  });

/** The account chosen in section 1.1, with a mark where it falls: place(data, own). */
const yourAccount = (text, { place, after }) =>
  move('indexText', moved('indexText'), text, {
    when: ({ params }) => view.ownAccount(params) !== null,
    own: view.ownAccount,
    marks: ({ data, own }) => (own ? [here(place(data, own), ['il vostro', 'yours'])] : []),
    after: (c) => (c.own ? after(c) : NOT_VALID),
  });

/** The digits furthest from half and half: where they are, how many ones each digit has, and how often chance alone takes at least one that far. */
function furthest({ data: { values, samples } }) {
  const ones = values.map((share) => Math.round(share * samples));
  const apart = ones.map((n) => Math.abs(2 * n - samples));
  const most = Math.max(...apart);
  return { places: apart.flatMap((v, index) => (v === most ? [{ index }] : [])), ones, chance: 1 - (1 - view.coinsApart(samples, most)) ** values.length };
}
/** The digit furthest from half, to find; `what` is what the digits belong to. */
const oddOneOut = (what) =>
  find((c) => furthest(c).places, {
    quiet: true,
    text: join(A_COIN, ['Trovate la cifra che ne è più lontana: passate sopra le barre, o toccatele.', 'Find the digit furthest from it: move over the bars, or tap them.']),
    after(c) {
      const { ones, chance } = furthest(c);
      const { samples, values } = c.data;
      const n = ones[c.found.index];
      return [`È 1 in ${n} ${what[0]} su ${samples}. Con ${values.length} cifre può capitare: il caso, da solo, ne porta almeno una così lontano ${c.F.often(chance)}.`, `It is 1 in ${n} ${what[1]} out of ${samples}. With ${values.length} digits it can happen: chance alone takes at least one this far ${c.F.often(chance)}.`];
    },
  });

/** The strongest cell of a map: where it is, among how many, and how often chance alone makes at least one as strong. */
function strongest({ data: { values } }) {
  const cells = values.flatMap((row, r) => Array.from(row, (z, c) => ({ z: Math.abs(z ?? 0), x: c + 0.5, y: values.length - r - 0.5 })));
  const top = cells.reduce((a, b) => (b.z > a.z ? b : a));
  return { x: top.x, y: top.y, among: cells.length, chance: 1 - (1 - hw.twoSidedNormalTail(top.z)) ** cells.length };
}
const strongestCell = find(strongest, {
  quiet: true,
  text: ['Trovate la casella più colorata: passateci sopra, o toccatela.', 'Find the most coloured cell: move over it, or tap it.'],
  after(c) {
    const { among, chance } = strongest(c);
    return [`È la più forte di ${c.F.int(among)}. Sembra che voglia dire qualcosa, ma il caso, da solo, ne fa almeno una così forte ${c.F.often(chance)}.`, `It is the strongest of ${c.F.int(among)}. It seems to mean something, but chance alone makes at least one this strong ${c.F.often(chance)}.`];
  },
});

// ---------------------------------------------------------------------------
// 3.1 La frase: le parole e il controllo
// ---------------------------------------------------------------------------

const HOW_MANY_PHRASES = ['Sono 2^128, un numero di 39 cifre. Un computer che ne provasse un miliardo al secondo, dall\'inizio dell\'universo a oggi ne avrebbe provata meno di una su un miliardo.', 'There are 2^128 of them, a number with 39 digits. A computer trying a billion a second, from the beginning of the universe until today, would have tried fewer than one in a billion.'];
const words = guide(
  ['Certe parole sono più facili da indovinare?', 'Are some words easier to guess?'],
  look(({ data, F }) => [`Un portafoglio di criptovalute si apre con 12 parole, estratte a sorte da una lista di ${F.int(data.values.length)}. Qui le frasi estratte sono ${F.int(data.samples)}: ogni barra conta quante volte è uscita una parola.`, `A cryptocurrency wallet opens with 12 words, drawn by lot from a list of ${F.int(data.values.length)}. Here ${F.int(data.samples)} phrases were drawn: each bar counts how often one word came up.`], { x: ['le parole, dalla A alla Z', 'the words, from A to Z'], y: ['quante volte è uscita', 'how often it came up'] }),
  find('max', {
    quiet: true,
    text: ['Quale parola è uscita più spesso? Trovate la barra più alta: passateci sopra, o toccatela.', 'Which word came up most often? Find the tallest bar: move over it, or tap it.'],
    after({ data, F, found }) {
      const [word, n, usual, never] = [hw.WORDLIST[found.index], data.values[found.index], F.int(data.expected), data.values.filter((v) => v === 0).length];
      return [`"${word}", ${n} volte, quando la media è circa ${usual}; altre ${never} parole non sono mai uscite. Con una lista così lunga è normale: il caso, da solo, fa differenze almeno così grandi ${F.often(data.pValue)}.`, `"${word}", ${n} times, when the average is about ${usual}; another ${never} words never came up. With such a long list that is normal: chance alone makes differences at least this large ${F.often(data.pValue)}.`];
    },
  }),
  yourPhrase(['Ora estraete voi una frase: i cerchi mostrano dove sono le sue parole nella lista, che è in ordine alfabetico.', 'Now draw a phrase yourself: the rings show where its words are in the list, which is in alphabetical order.'], {
    marks: ({ own, data }) => own.indices.map((i) => point(i + 0.5, data.values[i])),
    after({ own }) {
      const [a, z] = [Math.min, Math.max].map((end) => hw.WORDLIST[end(...own.indices)]);
      return [`Vanno da "${a}" a "${z}". Estraete ancora: ne escono altre, sparse per tutta la lista.`, `They go from "${a}" to "${z}". Draw again: others come up, scattered all over the list.`];
    },
  }),
  pick(['Quante frasi diverse di 12 parole si possono estrarre?', 'How many different phrases of 12 words can be drawn?'], [
    [['Qualche milione', 'A few million'], false, HOW_MANY_PHRASES],
    [['Quante sono le persone sulla Terra', 'As many as the people on Earth'], false, HOW_MANY_PHRASES],
    [['Più dei granelli di sabbia della Terra', 'More than the grains of sand on Earth'], true, HOW_MANY_PHRASES],
  ]),
  so(['No: le differenze fra le barre sono quelle del caso, e chi vuole rubare non sa da dove cominciare. Ma deve essere il caso a scegliere: le parole pensate da una persona si indovinano molto prima.', 'No: the differences between the bars are those of chance, and a thief does not know where to start. But chance must do the choosing: words thought up by a person are guessed much sooner.']),
);

const BY_LUCK = ({ data: { typos }, F }) => [`I numeri possibili sono 16: una frase sbagliata ha quello giusto solo per fortuna. In ${F.int(typos.trials)} prove è successo ${F.int(typos.successes)} volte, circa 1 ogni ${F.int(typos.trials / typos.successes)}.`, `There are 16 possible numbers: a wrong phrase has the right one only by luck. In ${F.int(typos.trials)} trials it happened ${F.int(typos.successes)} times, about 1 in every ${F.int(typos.trials / typos.successes)}.`];
const checksum = guide(
  ['Come si accorge una frase di un errore?', 'How does a phrase notice a mistake?'],
  look(({ data, F }) => [`In fondo a ogni frase c'è un controllo: un numero da 0 a 15, calcolato da tutto il resto. Ogni barra conta quante delle ${F.int(data.samples)} frasi hanno quel numero.`, `At the end of every phrase there is a check: a number from 0 to 15, worked out from all the rest. Each bar counts how many of the ${F.int(data.samples)} phrases have that number.`], { x: ['il controllo, da 0 a 15', 'the check, from 0 to 15'], y: ['quante frasi', 'how many phrases'] }),
  light('expected', ({ data, F }) => [`Nessun numero è preferito: ne toccano circa ${F.int(data.expected)} a ognuno, la linea tratteggiata. Il resto lo fa il caso.`, `No number is preferred: about ${F.int(data.expected)} for each, the dashed line. Chance does the rest.`]),
  yourPhrase(['Estraete una frase: il segno mostra quanto vale il suo controllo.', 'Draw a phrase: the mark shows the value of its check.'], {
    has: (own) => !!own && own.check !== null,
    marks: ({ own }) => [here(own.check + 0.5, ['la vostra frase', 'your phrase'])],
    after: ({ own }) => [`Vale ${own.check}. Cambiando anche una parola sola il conto andrebbe rifatto, e quasi sempre darebbe un altro numero.`, `It is ${own.check}. Change even one word and the sum must be done again: it would nearly always give another number.`],
  }),
  pick(['Qualcuno scrive una parola al posto di un\'altra. Ogni quanto il controllo non se ne accorge?', 'Somebody writes one word instead of another. How often does the check miss it?'], [
    [['Mai', 'Never'], false, BY_LUCK],
    [['1 volta su 16', '1 time in 16'], true, BY_LUCK],
    [['1 volta su 2', '1 time in 2'], false, BY_LUCK],
  ]),
  so(['Rifacendo il conto: se il numero non torna, da qualche parte c\'è un errore. Ferma 15 sbagli su 16. Con 24 parole il controllo è più lungo, e ne sfugge solo 1 su 256.', 'By doing the sum again: if the number does not match, there is a mistake somewhere. It stops 15 out of 16. With 24 words the check is longer, and only 1 in 256 slips through.']),
);

// ---------------------------------------------------------------------------
// 3.2 Il numero segreto
// ---------------------------------------------------------------------------

/** So many times more tosses, and how many times smaller the differences become. */
const MORE = 10;
const MORE_TOSSES = ({ F }) => [`Ogni cifra è come una moneta: più la si lancia, più le teste si avvicinano alla metà. Con ${MORE} volte tanti lanci, le differenze diventano circa ${F.int(Math.sqrt(MORE))} volte più piccole.`, `Every digit is like a coin: the more it is tossed, the closer the heads get to half. With ${MORE} times as many tosses, the differences become about ${F.int(Math.sqrt(MORE))} times smaller.`];
const seedBits = guide(
  ['Il numero segreto sembra tirato a sorte?', 'Does the secret number look drawn by lot?'],
  look(({ data }) => [`Dalle 12 parole il computer calcola il numero segreto del portafoglio: una fila di ${data.values.length} cifre, ognuna 0 o 1. Ogni barra dice quanto spesso una cifra è stata 1, in ${data.samples} numeri segreti diversi.`, `From the 12 words the computer works out the secret number of the wallet: a row of ${data.values.length} digits, each 0 or 1. Each bar says how often one digit was 1, in ${data.samples} different secret numbers.`], { x: ['le cifre del numero segreto', 'the digits of the secret number'], y: ONES }),
  oddOneOut(['numeri', 'numbers']),
  pick(({ data, F }) => [`Con ${F.int(MORE * data.samples)} numeri segreti invece di ${data.samples}, come diventerebbero le barre?`, `With ${F.int(MORE * data.samples)} secret numbers instead of ${data.samples}, what would the bars become?`], [
    [['Più vicine alla metà', 'Closer to half'], true, MORE_TOSSES],
    [['Più diverse fra loro', 'More different from one another'], false, MORE_TOSSES],
    [['Uguali a queste', 'Just like these'], false, MORE_TOSSES],
  ]),
  so(['Sì: cifra per cifra è come una fila di monete. Eppure non è a sorte: dalle stesse parole esce sempre lo stesso numero, e per questo basta la frase per ritrovare il portafoglio.', 'Yes: digit by digit it is like a row of coins. Yet it is not by lot: the same words always give the same number, and that is why the phrase is enough to get the wallet back.']),
);

const HALF_OF_THEM = ({ data, F }) => [`Circa ${F.int(data.bits / 2)}, come fra due numeri che non c'entrano niente. Se cambiassero quasi tutte, basterebbe scambiare 0 e 1 per tornare indietro.`, `About ${F.int(data.bits / 2)}, as between two numbers that have nothing to do with each other. If nearly all of them changed, swapping 0 and 1 would be enough to go back.`];
const seedDistances = guide(
  ['Una frase quasi uguale dà un segreto quasi uguale?', 'Does nearly the same phrase give nearly the same secret?'],
  pick(({ data }) => [`Due frasi sono quasi uguali. Delle ${data.bits} cifre dei loro numeri segreti, quante saranno diverse?`, `Two phrases are nearly the same. Of the ${data.bits} digits of their secret numbers, how many will differ?`], [
    [['Due o tre', 'Two or three'], false, HALF_OF_THEM],
    [['Circa la metà', 'About half'], true, HALF_OF_THEM],
    [['Quasi tutte', 'Nearly all of them'], false, HALF_OF_THEM],
  ], { hide: ['bars', 'expected'], marks: [axis('x', differing), axis('y', PAIRS)] }),
  look(({ data }) => [`Le coppie di frasi quasi uguali provate sono ${data.pairs}. In basso c'è in quante cifre sono diversi i due numeri segreti, e ogni barra conta le coppie a cui è successo.`, `The pairs of nearly equal phrases tried are ${data.pairs}. Along the bottom is how many digits of the two secret numbers differ, and each bar counts the pairs it happened to.`], { x: differing, y: PAIRS }),
  light('expected', BY_LOT),
  move('passphrase', (p, c, start) => p.passphrase !== start.passphrase && c.own !== null, ['Provate con la vostra: aggiungete alla frase una parola in più, o una lettera sola. Il segno mostra quante cifre cambiano.', 'Try with yours: add one more word to the phrase, or just one letter. The mark shows how many digits change.'], {
    when: ({ params }) => view.ownSentence(params) !== null,
    own: view.passphraseEffect,
    marks: ({ data, own }) => (own === null ? [] : [here(placeOf(data, own), ['la vostra', 'yours'])]),
    after: ({ data, own }) => (own === null ? ['Ora non c\'è niente in più: scrivete qualcosa.', 'Nothing is added now: write something.'] : [`Sono cambiate ${own} cifre su ${data.bits}. Scrivete un'altra lettera: il numero si rimescola da capo.`, `${own} digits out of ${data.bits} changed. Write another letter: the number is shuffled all over again.`]),
  }),
  so(['No: basta una lettera, e il segreto è tutto un altro. Chi prova a indovinarlo non sa mai se si sta avvicinando: nessuno gli dice "acqua" o "fuoco".', 'No: one letter is enough, and the secret is a completely different one. Whoever tries to guess it never knows whether they are getting close: nobody tells them "cold" or "hot".']),
);

// ---------------------------------------------------------------------------
// 3.3 Le chiavi dei conti
// ---------------------------------------------------------------------------

const ANOTHER_PIECE = ['Le chiavi sembrano tirate a sorte, ognuna per conto suo. Per passare dall\'una all\'altra serve un altro pezzo del segreto, che di solito resta nel portafoglio.', 'The keys look drawn by lot, each on its own. Going from one to the next takes another piece of the secret, which usually stays in the wallet.'];
const keyBits = guide(
  ['Quante chiavi possono uscire da un solo segreto?', 'How many keys can come out of one secret?'],
  look(({ data }) => [`Ogni conto del portafoglio ha la sua chiave, calcolata dal numero segreto: qui i conti sono ${data.samples}. Una chiave è una fila di ${data.values.length} cifre, e ogni barra dice quanto spesso una cifra è 1.`, `Every account of the wallet has its own key, worked out from the secret number: here there are ${data.samples} accounts. A key is a row of ${data.values.length} digits, and each bar says how often one digit is 1.`], { x: ['le cifre della chiave', 'the digits of the key'], y: ONES }),
  light('expected', ({ data }) => [`La linea è una moneta, metà e metà. Le barre le stanno più vicine che nel grafico dei numeri segreti: quelli erano ${hw.SAMPLES.seeds}, le chiavi sono ${data.samples}.`, `The line is a coin, half and half. The bars stay closer to it than in the chart of the secret numbers: there were ${hw.SAMPLES.seeds} of those, and there are ${data.samples} keys.`]),
  pick(['Chi ruba la chiave di un conto può calcolare quella del conto dopo?', 'Can whoever steals the key of one account work out the next one?'], [
    [['Sì, basta aggiungere 1', 'Yes, just add 1'], false, ANOTHER_PIECE],
    [['No, se ha solo quella chiave', 'No, with that key alone'], true, ANOTHER_PIECE],
    [['Sì, provandole tutte', 'Yes, by trying them all'], false, ANOTHER_PIECE],
  ]),
  so(['Più di 2 miliardi, e nessuna assomiglia a un\'altra. Basta conservare la frase: tutte le chiavi si ricalcolano da lì.', 'More than 2 billion, and none looks like another. Keeping the phrase is enough: all the keys can be worked out again from it.']),
);

const neighbours = guide(
  ['Due conti vicini hanno chiavi vicine?', 'Do neighbouring accounts have neighbouring keys?'],
  look(({ data }) => [`Conto 0 e conto 1, conto 1 e conto 2, e così via: ${data.pairs} coppie di conti vicini. In basso c'è in quante cifre sono diverse le loro due chiavi, e ogni barra conta le coppie a cui succede.`, `Account 0 and account 1, account 1 and account 2, and so on: ${data.pairs} pairs of neighbouring accounts. Along the bottom is how many digits of their two keys differ, and each bar counts the pairs it happens to.`], { x: differing, y: PAIRS }),
  light('expected', BY_LOT),
  yourAccount(['Scegliete un conto del vostro portafoglio: il segno mostra quanto la sua chiave è diversa da quella del conto dopo.', 'Choose an account of your wallet: the mark shows how different its key is from that of the next account.'], {
    place: (data, own) => placeOf(data, own.toNext),
    after: ({ data, own }) => [`Conto ${own.index} e conto ${own.index + 1}: ${own.toNext} cifre diverse su ${data.bits}, circa la metà, come fra due chiavi qualsiasi.`, `Account ${own.index} and account ${own.index + 1}: ${own.toNext} digits out of ${data.bits} differ, about half, as between any two keys.`],
  }),
  so(['No: numeri di conto uno dopo l\'altro, chiavi che non hanno niente in comune. Sapere che un conto è il numero 7 non dice niente della sua chiave.', 'No: account numbers one after the other, keys with nothing in common. Knowing that an account is number 7 says nothing about its key.']),
);

const A_STRIPE = ['Comanderebbe in tutte le colonne: una striscia da un lato all\'altro. Qui invece i colori sono sparsi, come la neve di un televisore senza segnale.', 'It would rule in every column: a stripe from one side to the other. Here instead the colours are scattered, like the snow of a television with no signal.'];
const hiddenLink = guide(
  ['Una mappa può scoprire un legame nascosto?', 'Can a map reveal a hidden link?'],
  look(['Ogni riga è una cifra del numero del conto, ogni colonna otto cifre della sua chiave. Il colore dice se vanno insieme: rosso se sono d\'accordo, blu se fanno il contrario, nessun colore se si ignorano.', 'Each row is a digit of the account number, each column eight digits of its key. The colour says whether they go together: red if they agree, blue if they do the opposite, no colour if they ignore each other.']),
  strongestCell,
  pick(['Se una cifra del numero decidesse davvero la chiave, che cosa si vedrebbe?', 'If a digit of the number really decided the key, what would you see?'], [
    [['Una casella sola molto forte', 'A single very strong cell'], false, A_STRIPE],
    [['Una riga tutta colorata', 'A whole row full of colour'], true, A_STRIPE],
    [['Niente di diverso', 'Nothing different'], false, A_STRIPE],
  ]),
  so(['Sì: se c\'è, salta all\'occhio come una riga o una colonna. Qui non ce n\'è nessuno: il numero di un conto non fa intuire nemmeno una cifra della sua chiave.', 'Yes: if there is one, it stands out as a row or a column. Here there is none: the number of an account does not hint at a single digit of its key.']),
);

// ---------------------------------------------------------------------------
// 3.4 I punti sulla curva
// ---------------------------------------------------------------------------

const MANY_JUMPS = ['Si parte sempre dallo stesso punto e si salta lungo la curva tante volte quante dice la chiave, un numero di quasi 80 cifre. Dove si arriva non si indovina: bisogna fare il conto.', 'It always starts from the same point and jumps along the curve as many times as the key says, a number with nearly 80 digits. Where it lands cannot be guessed: the sum must be done.'];
const across = guide(
  ['Un punto di una curva può sembrare scelto a caso?', 'Can a point of a curve look chosen by chance?'],
  look(({ data }) => [`La chiave segreta porta a un punto su una curva: quel punto è la chiave pubblica, che si può mostrare a tutti. Qui ci sono le ${data.values.length} cifre della sua posizione in orizzontale, per ${data.samples} chiavi.`, `The secret key leads to a point on a curve: that point is the public key, which anybody may see. Here are the ${data.values.length} digits of its place across, for ${data.samples} keys.`], { x: ['le cifre della posizione', 'the digits of the place'], y: ONES }),
  oddOneOut(['chiavi', 'keys']),
  pick(['La curva segue una formula precisa. Come mai i suoi punti sembrano a caso?', 'The curve follows a precise formula. How come its points look random?'], [
    [['La formula cambia ogni volta', 'The formula changes every time'], false, MANY_JUMPS],
    [['Il computer aggiunge un po\' di rumore', 'The computer adds some noise'], false, MANY_JUMPS],
    [['La chiave fa fare un numero enorme di salti', 'The key makes a huge number of jumps'], true, MANY_JUMPS],
  ]),
  so(['Sì: cifra per cifra è come lanciare monete. Andare dalla chiave al punto è un attimo; tornare indietro, dal punto alla chiave, nessuno sa farlo in tempo utile.', 'Yes: digit by digit it is like tossing coins. Going from the key to the point takes a moment; going back, from the point to the key, nobody can do in any useful time.']),
);

const ODD_OR_EVEN = ['Basta dire se è pari o dispari. Tutto il resto si ricalcola con la formula della curva.', 'Saying whether it is even or odd is enough. All the rest can be worked out with the formula of the curve.'];
const up = guide(
  ['Perché di un punto basta scrivere metà?', 'Why is it enough to write half of a point?'],
  look(({ data }) => [`Un punto ha una posizione in orizzontale e una in verticale. Queste sono le ${data.values.length} cifre di quella verticale, per le stesse ${data.samples} chiavi: anche loro sono 1 circa metà delle volte.`, `A point has a place across and a height. These are the ${data.values.length} digits of the height, for the same ${data.samples} keys: they too are 1 about half of the time.`], { x: ['le cifre dell\'altezza', 'the digits of the height'], y: ONES }),
  find('last', {
    quiet: true,
    text: ['Andate all\'ultima cifra, la barra più a destra: passateci sopra, o toccatela.', 'Go to the last digit, the bar furthest to the right: move over it, or tap it.'],
    after({ data, found }) {
      const odd = Math.round(data.values[found.index] * data.samples);
      return [`Dice se il numero è pari (0) o dispari (1). Qui è dispari ${odd} volte su ${data.samples}, come in un testa o croce.`, `It says whether the number is even (0) or odd (1). Here it is odd ${odd} times out of ${data.samples}, as in heads or tails.`];
    },
  }),
  pick(['Per ogni posizione in orizzontale ci sono solo due altezze, una pari e una dispari. Quante cifre servono per dire quale delle due?', 'For each place across there are only two heights, one even and one odd. How many digits does it take to say which of the two?'], [
    [({ data }) => [`Tutte e ${data.values.length}`, `All ${data.values.length}`], false, ODD_OR_EVEN],
    [['Una sola', 'Just one'], true, ODD_OR_EVEN],
    [({ data }) => [`La metà, ${data.values.length / 2}`, `Half of them, ${data.values.length / 2}`], false, ODD_OR_EVEN],
  ]),
  so(['Perché l\'altra metà si ricava. Si scrive la posizione in orizzontale e si aggiunge solo "pari" o "dispari": così una chiave pubblica passa da 65 byte a 33.', 'Because the other half can be worked out. One writes the place across and adds only "even" or "odd": that is how a public key goes from 65 bytes to 33.']),
);

const ANY_OTHER = ['Sembra un tentativo come un altro: niente dice che mancava una cifra sola.', 'It looks like any other attempt: nothing says that only one digit was wrong.'];
/** The first bar that is not empty, and the middle of what it counts. */
const closest = ({ data: { values, lo, width } }) => {
  const index = values.findIndex((v) => v > 0);
  return { index, distance: lo + index * width + (width - 1) / 2 };
};
const nearlyRight = guide(
  ['Con una chiave quasi giusta si arriva vicino?', 'Does a nearly right key get you close?'],
  look(({ data }) => [`Qui ci sono ${data.pairs} coppie di chiavi segrete diverse in una cifra sola. In basso c'è in quante cifre sono diverse le loro chiavi pubbliche, e ogni barra conta le coppie a cui succede.`, `Here are ${data.pairs} pairs of secret keys that differ in a single digit. Along the bottom is how many digits of their public keys differ, and each bar counts the pairs it happens to.`], { x: differing, y: PAIRS }),
  light('expected', BY_LOT),
  find((c) => ({ index: closest(c).index }), {
    quiet: true,
    text: ['Trovate le due chiavi pubbliche più simili: la prima barra da sinistra che non è vuota.', 'Find the two most similar public keys: the first bar from the left that is not empty.'],
    after: (c) => [`Anche loro sono diverse in circa ${c.F.int(closest(c).distance)} cifre su ${c.data.bits}. Di chiavi pubbliche quasi uguali non ce n'è nemmeno una coppia.`, `Even they differ in about ${c.F.int(closest(c).distance)} digits out of ${c.data.bits}. There is not a single pair of nearly equal public keys.`],
  }),
  pick(['Cercate una chiave, e ne provate una giusta in tutte le cifre tranne una. Che cosa vedete?', 'You are looking for a key, and try one with every digit right but one. What do you see?'], [
    [['Una chiave pubblica quasi uguale', 'A nearly equal public key'], false, ANY_OTHER],
    [['Una chiave pubblica che non c\'entra niente', 'A public key that has nothing to do with it'], true, ANY_OTHER],
    [['Un avviso: una cifra è sbagliata', 'A warning: one digit is wrong'], false, ANY_OTHER],
  ]),
  so(['No: o è tutta giusta, o è come non averla. Una chiave non si trova una cifra alla volta, come si fa con il lucchetto di una valigia.', 'No: either it is all right, or it is as good as not having it. A key is not found one digit at a time, as one does with the padlock of a suitcase.']),
);

// ---------------------------------------------------------------------------
// 3.5 L'indirizzo e la funzione che lo mescola
// ---------------------------------------------------------------------------

const SO_MANY_KEYS = ['In media 2^96 chiavi per ogni indirizzo, un numero di 29 cifre. Eppure trovarne anche una sola è fuori dalla portata di qualunque computer.', 'On average 2^96 keys for each address, a number with 29 digits. Yet finding even one of them is beyond the reach of any computer.'];
const addressBits = guide(
  ['Da un indirizzo si può risalire alla chiave?', 'Can an address lead back to the key?'],
  look(({ data }) => [`L'indirizzo è quello che si dà a chi deve pagarvi. Nasce dalla chiave pubblica: se ne mescolano le cifre, e se ne tengono ${data.values.length}. Ogni barra dice quanto spesso una cifra è 1, in ${data.samples} indirizzi.`, `The address is what you give to whoever must pay you. It comes from the public key: its digits are mixed, and ${data.values.length} are kept. Each bar says how often one digit is 1, in ${data.samples} addresses.`], { x: ['le cifre dell\'indirizzo', 'the digits of the address'], y: ONES }),
  light('expected', join(A_COIN, ['Nessuna cifra lascia trasparire qualcosa della chiave.', 'No digit lets anything of the key show through.'])),
  pick(['Le chiavi possibili sono molte più degli indirizzi. Quante portano allo stesso indirizzo?', 'There are many more possible keys than addresses. How many lead to the same address?'], [
    [['Una sola', 'Only one'], false, SO_MANY_KEYS],
    [['Due o tre', 'Two or three'], false, SO_MANY_KEYS],
    [['Un numero enorme', 'A huge number'], true, SO_MANY_KEYS],
  ]),
  so(['No: le cifre sono state mescolate, e una parte è stata buttata via. Per questo un indirizzo si può dare a chiunque: serve a pagarvi, non a prendervi i soldi.', 'No: the digits were mixed, and some were thrown away. That is why an address can be given to anybody: it is for paying you, not for taking your money.']),
);

const SYMBOLS = 16;
const EVERY_SYMBOL = ({ F }) => [`I simboli sono ${SYMBOLS}, e ognuno esce 1 volta su ${SYMBOLS}. Per scegliere i primi due servono ${SYMBOLS ** 2} prove, per i primi tre ${F.int(SYMBOLS ** 3)}: ogni simbolo in più costa ${SYMBOLS} volte tanto.`, `There are ${SYMBOLS} symbols, and each comes up 1 time in ${SYMBOLS}. Choosing the first two takes ${SYMBOLS ** 2} attempts, the first three ${F.int(SYMBOLS ** 3)}: every symbol more costs ${SYMBOLS} times as much.`];
const firstSymbol = guide(
  ['Si può scegliere come comincia un indirizzo?', 'Can you choose how an address begins?'],
  look(({ data }) => [`Un indirizzo si scrive con 40 simboli: le cifre da 0 a 9 e le lettere dalla a alla f. Ogni barra conta quanti dei ${data.samples} indirizzi cominciano con quel simbolo.`, `An address is written with 40 symbols: the digits from 0 to 9 and the letters from a to f. Each bar counts how many of the ${data.samples} addresses begin with that symbol.`], { x: ['il primo simbolo', 'the first symbol'], y: ADDRESSES }),
  light('expected', ({ data, F }) => [`Se nessun simbolo è preferito, ne toccano circa ${F.int(data.expected)} a ognuno: è la linea tratteggiata.`, `If no symbol is preferred, each gets about ${F.int(data.expected)}: that is the dashed line.`]),
  yourAccount(['Cambiate conto: il segno mostra con che simbolo comincia il suo indirizzo.', 'Change account: the mark shows the symbol its address begins with.'], {
    place: (data, own) => own.first + 0.5,
    after: ({ data, own }) => [`L'indirizzo del conto ${own.index} comincia con ${data.labels[own.first]}. Andate avanti: prima o poi esce quello che vi piace.`, `The address of account ${own.index} begins with ${data.labels[own.first]}. Go on: sooner or later the one you like comes up.`],
  }),
  pick(['Volete un simbolo preciso all\'inizio. Quanti conti dovete provare, in media?', 'You want one particular symbol at the beginning. How many accounts must you try, on average?'], [
    [['2', '2'], false, EVERY_SYMBOL],
    [[`${SYMBOLS}`, `${SYMBOLS}`], true, EVERY_SYMBOL],
    [['Migliaia', 'Thousands'], false, EVERY_SYMBOL],
  ]),
  so(['Sì, provando finché esce. Lo fa anche chi imbroglia, per imitare l\'inizio e la fine di un indirizzo che conoscete: prima di pagare va controllato tutto.', 'Yes, by trying until it comes up. Cheats do it too, to imitate the beginning and the end of an address you know: before paying, check all of it.']),
);

/** The smallest and the largest number of digits that changed: the edges of the first and of the last bar that are not empty. */
const extremes = ({ data: { values, lo, width } }) => {
  const full = values.flatMap((v, i) => (v > 0 ? [i] : []));
  return [lo + full[0] * width, lo + (full[full.length - 1] + 1) * width - 1];
};
const comma = guide(
  ['Basta una virgola a cambiare tutto?', 'Does one comma change everything?'],
  sketch('bars', ({ data }) => [`Un messaggio diventa un'impronta di ${data.bits} cifre. Se ne cambia una sola nel messaggio, nell'impronta ne cambia circa la metà: a volte un po' di più, a volte un po' di meno. Disegnate in quante prove ogni numero.`, `A message becomes a fingerprint of ${data.bits} digits. When just one digit of the message changes, about half of the fingerprint does: sometimes a little more, sometimes a little less. Draw how many trials give each number.`], {
    hide: ['expected'],
    marks: [axis('x', ({ data }) => [`quante cifre cambiano, su ${data.bits}`, `how many digits change, of ${data.bits}`]), axis('y', ['quante prove', 'how many trials'])],
  }),
  look((c) => {
    const [least, most] = extremes(c);
    return [`Le prove sono ${c.F.int(c.data.pairs)}. Quasi tutte stanno intorno a ${c.F.int(c.data.bits / 2)}, la metà: mai meno di ${least} cifre cambiate, mai più di ${most}.`, `There are ${c.F.int(c.data.pairs)} trials. Nearly all of them are around ${c.F.int(c.data.bits / 2)}, one half: never fewer than ${least} digits changed, never more than ${most}.`];
  }, { x: ['quante cifre cambiano', 'how many digits change'], y: ['quante prove', 'how many trials'] }),
  light('expected', join(BY_LOT, ['Le barre ci stanno sopra quasi perfettamente.', 'The bars sit on them almost perfectly.'])),
  so(['Sì: una virgola in più, e l\'impronta è tutta un\'altra. È così che si scopre se qualcuno ha ritoccato un documento: l\'impronta non torna più.', 'Yes: one more comma, and the fingerprint is a completely different one. That is how one finds out that a document was touched up: the fingerprint no longer matches.']),
);

const ALL_BLUE = ['Toccarlo non cambierebbe mai niente: tutta la riga sarebbe in blu pieno, e qualcuno potrebbe modificare quel pezzo di nascosto.', 'Touching it would never change anything: the whole row would be deep blue, and somebody could alter that piece unnoticed.'];
const everyPiece = guide(
  ['C\'è un pezzo del messaggio che conta di meno?', 'Does any piece of the message count less?'],
  look(['Le righe sono i pezzi del messaggio, le colonne quelli della sua impronta. Il colore dice se, toccando quel pezzo, l\'impronta lì cambia più della metà delle volte (rosso) o meno (blu).', 'The rows are the pieces of the message, the columns those of its fingerprint. The colour says whether, when that piece is touched, the fingerprint there changes more than half of the time (red) or less (blue).']),
  strongestCell,
  pick(['Se un pezzo del messaggio non contasse niente, come sarebbe la mappa?', 'If a piece of the message did not count at all, what would the map look like?'], [
    [['La sua riga tutta rossa', 'Its row all red'], false, ALL_BLUE],
    [['La sua riga tutta blu', 'Its row all blue'], true, ALL_BLUE],
    [['Uguale a questa', 'Just like this one'], false, ALL_BLUE],
  ]),
  so(['No: nella mappa non si vedono né righe né colonne, solo colori sparsi. Ogni pezzo conta quanto gli altri, e nessuno si può toccare di nascosto.', 'No: the map shows neither rows nor columns, only scattered colours. Every piece counts as much as the others, and none can be touched unnoticed.']),
);

// ---------------------------------------------------------------------------
// 3.6 Le maiuscole
// ---------------------------------------------------------------------------

/** The mean of what the bars count, when the bar i stands for the value i. */
const meanOf = ({ values }) => values.reduce((s, n, i) => s + n * i, 0) / values.reduce((s, n) => s + n, 0);
const letters = (n) => (n === 1 ? ['1 lettera', '1 letter'] : [`${n} lettere`, `${n} letters`]);
const ALL_OF_THEM = ['Un errore passa solo se tutte le maiuscole tornano per fortuna, e ognuna torna 1 volta su 2: con 8 lettere passa 1 errore su 256, con 20 circa 1 su un milione.', 'A mistake slips through only if all the capitals match by luck, and each matches 1 time in 2: with 8 letters 1 mistake in 256 slips through, with 20 about 1 in a million.'];
const capitals = guide(
  ['Perché in un indirizzo alcune lettere sono maiuscole?', 'Why are some letters of an address capitals?'],
  sketch('bars', ({ data }) => [`Dei 40 simboli di un indirizzo alcuni sono lettere, dalla a alla f. Disegnate voi: quanti dei ${data.samples} indirizzi ne avranno 5, quanti 15, quanti 25?`, `Of the 40 symbols of an address some are letters, from a to f. Draw it yourself: how many of the ${data.samples} addresses will have 5, how many 15, how many 25?`], {
    hide: ['expected'],
    marks: [axis('x', ['quante lettere ha', 'how many letters it has']), axis('y', ADDRESSES)],
  }),
  look(({ data, F }) => [`In media ne hanno ${F.int(meanOf(data))}. Ogni lettera può essere maiuscola o minuscola: lo decide un conto fatto sull'indirizzo stesso, quindi ogni lettera è un piccolo controllo.`, `On average they have ${F.int(meanOf(data))}. Every letter can be a capital or not: a sum done on the address itself decides, so every letter is a small check.`], { x: ['quante lettere ha', 'how many letters it has'], y: ADDRESSES }),
  yourAccount(['Cambiate conto: il segno mostra quante lettere ha il suo indirizzo.', 'Change account: the mark shows how many letters its address has.'], {
    place: (data, own) => own.letters + 0.5,
    after: ({ own }) => [`L'indirizzo del conto ${own.index} ha ${letters(own.letters)[0]}: altrettanti controlli.`, `The address of account ${own.index} has ${letters(own.letters)[1]}: as many checks.`],
  }),
  pick(['Quale indirizzo scopre meglio un errore di battitura?', 'Which address is better at catching a typing mistake?'], [
    [['Uno con 8 lettere', 'One with 8 letters'], false, ALL_OF_THEM],
    [['Uno con 20 lettere', 'One with 20 letters'], true, ALL_OF_THEM],
    [['Sono uguali', 'They are the same'], false, ALL_OF_THEM],
  ]),
  so(({ data: { typos }, F }) => [`Sono un controllo nascosto: se sbagliate un simbolo, maiuscole e minuscole non tornano più. In ${F.int(typos.trials)} errori di battitura ne sono passati ${F.int(typos.passed)}.`, `They are a hidden check: if you get one symbol wrong, capitals and small letters no longer match. Of ${F.int(typos.trials)} typing mistakes, ${F.int(typos.passed)} slipped through.`]),
);

/** The guides by chart. */
export const GUIDES = Object.freeze({
  'bip39/words': words,
  'bip39/checksum': checksum,
  'seed/bits': seedBits,
  'seed/distances': seedDistances,
  'bip32/bits': keyBits,
  'bip32/siblings': neighbours,
  'bip32/correlation': hiddenLink,
  'secp256k1/x': across,
  'secp256k1/y': up,
  'secp256k1/distances': nearlyRight,
  'keccak/bits': addressBits,
  'keccak/first': firstSymbol,
  'keccak/distances': comma,
  'keccak/sac': everyPiece,
  'eip55/letters': capitals,
});
