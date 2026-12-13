// src/pages/statistics/theory/guides/homework2.js
// Le guide della teoria dell'Homework #1.2, per chi non conosce la
// crittografia: di ogni sezione, riquadro di formule e tabella la domanda a
// cui risponde, e pochi passi con parole di tutti i giorni
// (chartkit/kitSteps.js, explain). La chiave e' il posto del testo:
// 'sezione', 'sezione/formula-1' e 'sezione/table-1', contati dentro la
// sezione (TheoryPage.jsx). I pezzi di una formula si trovano dal loro testo,
// uguale nelle due lingue o scritto in tutte e due; quelli di una tabella da
// righe, colonne e caselle; quelli di una sezione dai blocchi. I piccoli
// grafici disegnano quello che dice il testo, con le parti chiamate come i
// suoi pezzi, cosi' che si accendono insieme; i loro comandi esistono solo
// nella guida. I numeri vengono dalla libreria dell'homework, con la frase e
// il percorso della pagina: nessuno e' scritto a mano. La pagina carica
// queste guide dopo di se' (Theory2.jsx).
import * as hw from '../../hw2/homework2.js';
import { niceTicks } from '../../shared/axes.js';
import { explain, light, move, pick, so, tell } from '../../chartkit/kitSteps.js';

// ---------------------------------------------------------------------------
// Che cosa serve a tutte le guide
// ---------------------------------------------------------------------------

/** The words of a pair, [italiano, inglese], in the language of c. */
const inLang = (c, pair) => pair[c.lang === 'it' ? 0 : 1];

/** A slider of a guide: label(value, F) gives its words, [italiano, inglese]. */
const slider = (key, values, label) => (c) => ({ key, kind: 'slider', values, label: (v) => inLang(c, label(v, c.F)) });

/** The blocks of a section as pieces of a guide: b0, b1, ... */
const blocks = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`b${i}`, { block: i }]));

/** What f gives for a key, computed the first time that key is asked for. */
const byKey = (f) => {
  const seen = new Map();
  return (key) => {
    if (!seen.has(key)) seen.set(key, f(key));
    return seen.get(key);
  };
};

/** What a function without arguments gives, computed the first time it is asked for. */
const once = (f) => {
  const value = byKey(() => f());
  return () => value(0);
};

/** The first hexadecimal digits of some bytes. */
const hexHead = (bytes, digits = 8) => hw.toHex(bytes).slice(0, digits);

/** The bits of some bytes. */
const bitsOf = (bytes) => 8 * bytes.length;

/** The pipeline of the page: its sentence, no passphrase, the first Ethereum address. */
const pipeline = once(() => hw.walletPipeline());

// ---------------------------------------------------------------------------
// 1.1 La pipeline e perché esiste
// ---------------------------------------------------------------------------

const pipelineSection = explain(
  ['Che cosa conserva davvero un wallet?', 'What does a wallet really store?'],
  {
    pieces: blocks(4),
    data: () => {
      const p = pipeline();
      return { path: p.path, address: p.checksum.address };
    },
  },
  light('b0', [
    'La catena della pagina: entropia, frase, seed, chiave privata, chiave pubblica, indirizzo. Ogni freccia è uno standard, e ognuno risolve un problema diverso.',
    'The chain of the page: entropy, sentence, seed, private key, public key, address. Every arrow is a standard, and each one solves a different problem.',
  ]),
  pick(
    ['Perdete il telefono: che cosa basta per riavere i fondi?', 'You lose your phone: what is enough to get the funds back?'],
    [
      [['La frase di 12 parole', 'The 12-word sentence'], true, ['Dalla frase si ricalcolano tutte le chiavi e tutti gli indirizzi, in ogni wallet compatibile.', 'Every key and every address is recomputed from the sentence, in any compatible wallet.']],
      [['Il file delle chiavi del telefono', 'The phone\'s key file'], false, ['Il wallet non conserva le chiavi: le ricalcola dalla frase quando servono.', 'The wallet does not store the keys: it recomputes them from the sentence when needed.']],
      [['Una copia di ogni chiave privata', 'A copy of every private key'], false, ['Non serve: tutte le chiavi vengono dalla stessa frase, che basta da sola.', 'Not needed: every key comes from the same sentence, which is enough alone.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Un wallet gerarchico deterministico conserva un solo segreto e ne ricalcola le chiavi quando servono: un solo backup recupera per sempre account e indirizzi.',
    'A hierarchical deterministic wallet keeps one secret and recomputes the keys from it when needed: one backup recovers every account and address forever.',
  ]),
  light('b2', (c) => [
    `La frase della pagina, sul percorso ${c.data.path}, dà sempre ${c.data.address}: lo stesso indirizzo che calcolano ethers e i wallet veri.`,
    `The page's sentence, on the path ${c.data.path}, always gives ${c.data.address}: the same address that ethers and real wallets compute.`,
  ]),
  light('b3', [
    'Solo il primo passo è casuale: la generazione, che estrae il caso, avviene una volta; la derivazione, che calcola chiavi da chiavi, ogni volta.',
    'Only the first step is random: generation, which draws randomness, happens once; derivation, which computes keys from keys, every time.',
  ]),
  so([
    'Un solo segreto, la frase: tutto il resto si ricalcola da quella, sempre uguale.',
    'One secret, the sentence: everything else is recomputed from it, always the same.',
  ]),
);

/** The steps of the chain, as the chart names them. */
const STAGES = Object.freeze([
  ['entropia', 'entropy'],
  ['frase', 'sentence'],
  ['seed', 'seed'],
  ['k', 'k'],
  ['K', 'K'],
  ['indirizzo', 'address'],
]);

/** The bits of the page's entropy that the chart can change: the first, two in the middle and the last. */
const FLIPS = Object.freeze([0, 37, 64, 127]);

/** One bit of the page's entropy changed: how many words change, and the share of the bits of every step that change, in percent. */
const flipped = byKey((bit) => {
  const p = pipeline();
  const entropy = p.analysis.entropy.slice();
  entropy[bit >> 3] ^= 128 >> (bit & 7);
  const q = hw.walletPipeline({ mnemonic: hw.entropyToMnemonic(entropy) });
  const sentence = [...q.analysis.bits].filter((b, i) => b !== p.analysis.bits[i]).length;
  const share = [
    [hw.hammingDistance(p.analysis.entropy, entropy), bitsOf(entropy)],
    [sentence, p.analysis.bits.length],
    [hw.hammingDistance(p.seed, q.seed), bitsOf(p.seed)],
    [hw.hammingDistance(p.privateKey, q.privateKey), bitsOf(p.privateKey)],
    [hw.hammingDistance(p.address.xy, q.address.xy), bitsOf(p.address.xy)],
    [hw.hammingDistance(p.address.bytes, q.address.bytes), bitsOf(p.address.bytes)],
  ].map(([changed, all]) => (100 * changed) / all);
  return { bit, size: bitsOf(entropy), words: q.analysis.indices.filter((v, i) => v !== p.analysis.indices[i]).length, share };
});

const chainFigure = (c) => {
  const { share } = c.data;
  return {
    x0: -0.6,
    x1: STAGES.length - 0.4,
    y0: 0,
    y1: 100,
    xTicks: STAGES.map((_, i) => i),
    yTicks: [0, 25, 50, 75, 100],
    xFormat: (v) => inLang(c, STAGES[v] || ['', '']),
    yFormat: (v) => `${c.F.int(v)}%`,
    lines: [{ a: 50, b: 0, along: 'x', color: 6, width: 1, dashed: true }],
    cells: share.map((v, i) => ({
      x0: i - 0.32,
      x1: i + 0.32,
      y0: 0,
      y1: Math.max(v, 0.8),
      color: i === 0 ? 1 : 0,
      alpha: 0.85,
      part: i === 0 ? 'entropy' : i < 4 ? 'secret' : 'public',
      say: () => `${inLang(c, STAGES[i])}: ${c.F.num(v, 1)}%`,
    })),
  };
};

const pipelineFormula = explain(
  ['Come diventa un indirizzo il caso?', 'How does randomness become an address?'],
  {
    pieces: {
      entropy: { line: 0, text: ['entropia', 'entropy'] },
      secret: { line: 0 },
      public: { line: 1 },
    },
    params: { bit: FLIPS[0] },
    controls: (c) => [slider('bit', FLIPS, (v, F) => [`Bit cambiato: il numero ${F.int(v + 1)}`, `Changed bit: number ${F.int(v + 1)}`])(c)],
    data: (p) => flipped(p.bit),
    figure: chainFigure,
    label: ['Un solo bit dell\'entropia cambiato: la percentuale di bit che cambiano a ogni passo della catena', 'One bit of the entropy changed: the share of bits that change at every step of the chain'],
  },
  tell([
    'Il grafico: si cambia un solo bit dell\'entropia della pagina e si conta, a ogni passo della catena, quanti bit cambiano, in percentuale.',
    'The chart: one bit of the page\'s entropy is changed and, at every step of the chain, the share of bits that change is counted, in percent.',
  ]),
  light('entropy', (c) => [
    `Il caso entra solo qui, nei ${c.F.int(c.data.size)} bit dell'entropia. Un bit cambiato è meno dell'1% dei suoi bit: la barra rossa, quasi invisibile.`,
    `Randomness enters only here, in the ${c.F.int(c.data.size)} bits of the entropy. One changed bit is less than 1% of its bits: the red bar, almost invisible.`,
  ]),
  pick(
    ['Cambia un bit dell\'entropia: quanti bit del seed cambiano?', 'One bit of the entropy changes: how many seed bits change?'],
    [
      [['Circa la metà', 'About half'], true, ['PBKDF2 mescola tutto: ogni bit del seed dipende da ogni bit della frase, come una moneta.', 'PBKDF2 mixes everything: every bit of the seed depends on every bit of the sentence, like a coin.']],
      [['Uno solo', 'Just one'], false, ['Così il seed tradirebbe la frase: un bit diverso ne cambia circa la metà.', 'Then the seed would betray the sentence: one different bit changes about half of it.']],
      [['Nessuno', 'None'], false, ['Frasi diverse danno seed diversi: altrimenti due wallet coinciderebbero.', 'Different sentences give different seeds: otherwise two wallets would coincide.']],
    ],
  ),
  light('secret', (c) => [
    `La prima riga resta segreta. Con il bit ${c.F.int(c.data.bit + 1)} cambiato cambiano ${c.F.int(c.data.words)} parole della frase, il ${c.F.num(c.data.share[2], 1)}% dei bit del seed e il ${c.F.num(c.data.share[3], 1)}% della chiave privata.`,
    `The first line stays secret. With bit ${c.F.int(c.data.bit + 1)} changed, ${c.F.int(c.data.words)} words of the sentence change, ${c.F.num(c.data.share[2], 1)}% of the seed bits and ${c.F.num(c.data.share[3], 1)}% of the private key.`,
  ]),
  light('public', (c) => [
    `La seconda riga si può mostrare: anche chiave pubblica e indirizzo cambiano per circa metà, ${c.F.num(c.data.share[4], 1)}% e ${c.F.num(c.data.share[5], 1)}%. E da K non si torna a k.`,
    `The second line can be shown: the public key and the address also change by about half, ${c.F.num(c.data.share[4], 1)}% and ${c.F.num(c.data.share[5], 1)}%. And from K there is no way back to k.`,
  ]),
  move('bit', (p) => p.bit !== FLIPS[0], ['Cambiate un altro bit dell\'entropia.', 'Change another bit of the entropy.'], {
    after: (c) => [
      `Con il bit ${c.F.int(c.data.bit + 1)} l'indirizzo cambia nel ${c.F.num(c.data.share[5], 1)}% dei bit. Qualunque bit si cambi, dopo PBKDF2 ne cambia circa la metà: deterministico non vuol dire prevedibile.`,
      `With bit ${c.F.int(c.data.bit + 1)} the address changes in ${c.F.num(c.data.share[5], 1)}% of its bits. Whichever bit is changed, after PBKDF2 about half change: deterministic does not mean predictable.`,
    ],
  }),
  so([
    'Con funzioni deterministiche: il caso entra solo nell\'entropia, e ogni passo lo mescola tanto che un bit cambiato cambia metà dell\'indirizzo.',
    'With deterministic functions: randomness enters only in the entropy, and every step mixes it so much that one changed bit changes half the address.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 BIP-39: dalla frase al seed
// ---------------------------------------------------------------------------

const bip39Section = explain(
  ['Perché 12 parole e non 32 cifre esadecimali?', 'Why 12 words and not 32 hexadecimal digits?'],
  { pieces: blocks(4) },
  light('b1', [
    'Le parole sono una codifica: lo stesso segreto, più facile da trascrivere e rileggere. Bastano le prime quattro lettere per riconoscere ogni parola.',
    'The words are an encoding: the same secret, easier to copy and read back. The first four letters are enough to recognize every word.',
  ]),
  pick(
    ['Sbagliate una parola trascrivendo: che cosa succede?', 'You get a word wrong when copying: what happens?'],
    [
      [['Quasi sempre il wallet se ne accorge', 'The wallet almost always notices'], true, ['Con 12 parole solo 1 frase casuale su 16 supera il checksum: 15 errori su 16 vengono segnalati.', 'With 12 words only 1 random sentence in 16 passes the checksum: 15 errors in 16 are flagged.']],
      [['Apre un altro wallet, senza avvisare', 'It opens another wallet, silently'], false, ['Succede con una passphrase sbagliata, non con una parola: le parole hanno il checksum.', 'That happens with a wrong passphrase, not with a word: the words carry a checksum.']],
      [['Niente: una parola non conta', 'Nothing: one word does not matter'], false, ['Ogni parola porta 11 bit del segreto: sbagliarne una cambia tutto il wallet.', 'Every word carries 11 bits of the secret: getting one wrong changes the whole wallet.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Il checksum rileva errori, non attacchi: con 12 parole 1 frase casuale su 16 è valida, con 24 parole 1 su 256. L\'ultima parola quindi non è libera.',
    'The checksum detects errors, not attacks: with 12 words 1 random sentence in 16 is valid, with 24 words 1 in 256. So the last word is not free.',
  ]),
  light('b3', [
    'PBKDF2 ripete HMAC-SHA512 2048 volte: ogni tentativo sulla frase costa 2048 volte di più. Una passphrase sbagliata dà un altro wallet, vuoto, senza errori.',
    'PBKDF2 repeats HMAC-SHA512 2048 times: every guess at the sentence costs 2048 times more. A wrong passphrase gives another wallet, empty, with no error.',
  ]),
  so([
    'Perché le parole si trascrivono e si rileggono meglio, e portano un checksum che segnala quasi tutti gli errori.',
    'Because words are easier to copy and read back, and they carry a checksum that flags almost every error.',
  ]),
);

/** The lengths of a sentence that BIP-39 allows. */
const WORD_COUNTS = hw.MNEMONIC_LENGTHS;

/**
 * The words of the list that close a sentence of n words: its first n - 1
 * words come from the page's entropy followed by its SHA-256, so that with
 * 12 words they are those of the page; every word of the list is tried as
 * the last one, and the valid ones are kept.
 */
const closers = byKey((words) => {
  const p = pipeline();
  const bytes = hw.concat(p.analysis.entropy, hw.sha256(p.analysis.entropy)).slice(0, (words * 32) / 3 / 8);
  const prefix = hw.entropyToMnemonic(bytes).split(' ').slice(0, -1).join(' ');
  const valid = hw.WORDLIST.map((w, j) => (hw.analyzeMnemonic(`${prefix} ${w}`).valid ? j : -1)).filter((j) => j >= 0);
  return { words, valid, checksum: words / 3 };
});

const closersFigure = (c) => {
  const { valid } = c.data;
  const columns = 64;
  const rows = hw.WORDLIST.length / columns;
  return {
    x0: 0,
    x1: columns,
    y0: 0,
    y1: rows,
    xTicks: [16, 32, 48],
    yTicks: [],
    xFormat: () => '',
    aspect: [0.5, 0.62],
    cells: valid.map((j) => {
      const col = j % columns;
      const row = rows - 1 - Math.floor(j / columns);
      return { x0: col, x1: col + 1, y0: row, y1: row + 1, color: 0, alpha: 0.95, part: 'checksum', say: () => `${c.F.int(j + 1)}. ${hw.WORDLIST[j]}` };
    }),
  };
};

const bip39Formula = explain(
  ['Come diventano parole dei bit casuali?', 'How do random bits become words?'],
  {
    pieces: { entropy: { line: 0 }, checksum: { line: 1 }, words: { line: 2 }, seed: { lines: [3, 4] } },
    params: { words: WORD_COUNTS[0] },
    controls: (c) => [slider('words', WORD_COUNTS, (v, F) => [`Frase di ${F.int(v)} parole`, `A ${F.int(v)}-word sentence`])(c)],
    data: (p) => closers(p.words),
    figure: closersFigure,
    label: ['Le 2048 parole della lista come ultima parola di una frase, una casella ciascuna: in blu quelle che superano il checksum', 'The 2048 words of the list as the last word of a sentence, one box each: in blue those that pass the checksum'],
  },
  light(['entropy', 'checksum'], [
    'Si parte da 128 bit casuali per 12 parole, 256 per 24. Il checksum sono i primi ENT/32 bit del loro SHA-256: si calcola, non si sceglie.',
    'It starts from 128 random bits for 12 words, 256 for 24. The checksum is the first ENT/32 bits of their SHA-256: it is computed, not chosen.',
  ]),
  light('words', [
    'Entropia e checksum, messi in fila, si tagliano a gruppi di 11 bit: ogni gruppo è il numero di una parola nella lista di 2048.',
    'Entropy and checksum, put in a row, are cut into groups of 11 bits: every group is the number of a word in the list of 2048.',
  ]),
  tell([
    'Il grafico: le 2048 parole della lista, una casella ciascuna, provate come ultima parola; con 12 parole la frase è quella della pagina. In blu le valide, una in ogni quarto di riga.',
    'The chart: the 2048 words of the list, one box each, tried as the last word; with 12 words the sentence is the page\'s. In blue the valid ones, one in every quarter of a row.',
  ]),
  pick(
    ['Quante delle 2048 parole possono chiudere la frase?', 'How many of the 2048 words can close the sentence?'],
    [
      [['128: una ogni 16', '128: one in 16'], true, ['L\'ultima parola porta 7 bit di entropia e 4 di checksum: per ognuna delle 128 scelte il checksum è fissato.', 'The last word carries 7 bits of entropy and 4 of checksum: for each of the 128 choices the checksum is fixed.']],
      [['Tutte', 'All of them'], false, ['L\'ultima parola contiene il checksum, quindi non è libera.', 'The last word holds the checksum, so it is not free.']],
      [['Una sola', 'Only one'], false, ['Restano liberi 7 dei suoi 11 bit: le parole valide sono 2^7.', '7 of its 11 bits stay free: the valid words are 2^7.']],
    ],
    { hide: 'checksum' },
  ),
  move('words', (p) => p.words >= WORD_COUNTS.at(-1), ['Portate la frase a 24 parole.', 'Bring the sentence to 24 words.'], {
    after: (c) => [
      `Con ${c.F.int(c.data.words)} parole il checksum ha ${c.F.int(c.data.checksum)} bit: chiudono la frase solo ${c.F.int(c.data.valid.length)} parole su ${c.F.int(hw.WORDLIST.length)}, una ogni ${c.F.int(hw.WORDLIST.length / c.data.valid.length)}.`,
      `With ${c.F.int(c.data.words)} words the checksum has ${c.F.int(c.data.checksum)} bits: only ${c.F.int(c.data.valid.length)} words out of ${c.F.int(hw.WORDLIST.length)} close the sentence, one in ${c.F.int(hw.WORDLIST.length / c.data.valid.length)}.`,
    ],
  }),
  light('seed', [
    'Il seed viene dalla frase come testo, con 2048 iterazioni di HMAC-SHA512 e la passphrase nel salt: per calcolarlo il checksum non serve.',
    'The seed comes from the sentence as text, with 2048 iterations of HMAC-SHA512 and the passphrase in the salt: the checksum is not needed to compute it.',
  ]),
  so([
    'L\'entropia più un checksum calcolato con SHA-256, letti a gruppi di 11 bit: ogni gruppo è il numero di una parola fra 2048.',
    'The entropy plus a checksum computed with SHA-256, read in groups of 11 bits: every group is the number of a word among 2048.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 BIP-32: chiavi gerarchiche deterministiche
// ---------------------------------------------------------------------------

/**
 * BIP-32's weak point, tried on the page: the extended public key of the
 * change level gives I_L of address 0, and k_i - I_L mod n, with the private
 * key of address 0, gives back the private key of the change level.
 */
const leak = once(() => {
  const p = pipeline();
  const parent = p.parentNode;
  const I = hw.hmacSha512(parent.chainCode, hw.concat(parent.publicKey, hw.ser32(p.node.index)));
  const n = hw.SECP256K1.n;
  const found = (((p.node.privateKey - hw.bytesToBigInt(I.slice(0, 32))) % n) + n) % n;
  return {
    head: hexHead(hw.ser256(found)),
    same: found === parent.privateKey,
    master: hexHead(hw.ser256(p.master.node.privateKey)),
    chain: hexHead(p.master.node.chainCode),
  };
});

const bip32Section = explain(
  ['Come nascono tante chiavi da un solo seed?', 'How are many keys born from one seed?'],
  { pieces: blocks(4), data: leak },
  light('b0', [
    'Dal seed, HMAC-SHA512 dà la chiave master e un chain code; da ogni chiave, lo stesso HMAC con un indice dà le chiavi figlie: un albero.',
    'From the seed, HMAC-SHA512 gives the master key and a chain code; from every key, the same HMAC with an index gives the child keys: a tree.',
  ]),
  light('b1', [
    'Ogni chiave porta con sé un chain code di 32 byte, segreto: senza, chi ha una sola chiave non può calcolarne le figlie.',
    'Every key carries a 32-byte chain code, secret: without it, whoever has a single key cannot compute its children.',
  ]),
  pick(
    ['Si può dare a un negozio la xpub, per generare indirizzi?', 'Can a shop be given the xpub, to generate addresses?'],
    [
      [['Sì, ma nessuna chiave privata figlia', 'Yes, but no child private key'], true, ['La xpub genera gli indirizzi dei figli normali; con una loro chiave privata rivela quella del genitore.', 'The xpub generates the addresses of the normal children; with one of their private keys it reveals the parent\'s.']],
      [['No, mai', 'No, never'], false, ['È proprio lo scopo dei figli normali: un wallet in sola lettura che genera indirizzi.', 'That is exactly what normal children are for: a read-only wallet that generates addresses.']],
      [['Sì, senza alcun rischio', 'Yes, with no risk at all'], false, ['Con una chiave privata figlia normale, la xpub rivela la chiave privata del genitore.', 'With a normal child private key, the xpub reveals the parent\'s private key.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', (c) => [
    `Provato sulla pagina: con la xpub del livello change e la chiave dell'indirizzo 0, k_i - I_L dà ${c.data.head}..., ${c.data.same ? 'proprio la chiave privata del genitore' : 'una chiave diversa'}. Per questo i livelli alti sono hardened.`,
    `Tried on the page: with the xpub of the change level and the key of address 0, k_i - I_L gives ${c.data.head}..., ${c.data.same ? 'exactly the parent\'s private key' : 'a different key'}. That is why the upper levels are hardened.`,
  ]),
  light('b3', [
    'HMAC-SHA512 fa da funzione pseudocasuale: le figlie sembrano indipendenti e uniformi, e da una figlia non si ricava niente delle sorelle o del genitore.',
    'HMAC-SHA512 acts as a pseudorandom function: the children look independent and uniform, and from one child nothing follows about its siblings or parent.',
  ]),
  so([
    'Con HMAC-SHA512: la chiave e il chain code del genitore, con un indice, danno quelli della figlia, sempre uguali.',
    'With HMAC-SHA512: the parent\'s key and chain code, with an index, give those of the child, always the same.',
  ]),
);

const bip32Formula = explain(
  ['Come si calcola la chiave di una figlia?', 'How is a child key computed?'],
  {
    pieces: { master: { line: 0 }, hardened: { line: 1 }, normal: { line: 2 }, sum: { line: 3 } },
    data: leak,
  },
  light('master', (c) => [
    `Dal seed, un HMAC-SHA512 con la chiave "Bitcoin seed": la metà sinistra è la chiave master, qui ${c.data.master}..., la destra il chain code, ${c.data.chain}....`,
    `From the seed, one HMAC-SHA512 keyed with "Bitcoin seed": the left half is the master key, here ${c.data.master}..., the right half the chain code, ${c.data.chain}....`,
  ]),
  light('hardened', [
    'Una figlia hardened mette nell\'HMAC la chiave privata del genitore: senza quella non si calcola. Sono gli indici da 2^31 in su, scritti con l\'apice.',
    'A hardened child puts the parent\'s private key into the HMAC: without it, it cannot be computed. They are the indices from 2^31 up, written with a prime.',
  ]),
  light('normal', [
    'Una figlia normale usa la chiave pubblica del genitore: chi ha la xpub calcola le chiavi pubbliche di tutte le figlie normali, senza segreti.',
    'A normal child uses the parent\'s public key: whoever has the xpub computes the public keys of every normal child, with no secrets.',
  ]),
  pick(
    ['Che cosa ottiene chi ha la xpub e un k_i normale?', 'What does someone with the xpub and a normal k_i get?'],
    [
      [['La chiave privata del genitore', 'The parent\'s private key'], true, ['I_L si calcola dalla xpub, quindi k_par = k_i - I_L mod n.', 'I_L is computed from the xpub, so k_par = k_i - I_L mod n.']],
      [['Niente di più', 'Nothing more'], false, ['I_L si calcola dalla sola xpub: poi basta una sottrazione.', 'I_L is computed from the xpub alone: then one subtraction is enough.']],
      [['Le chiavi pubbliche delle sorelle', 'The siblings\' public keys'], false, ['Quelle le dà già la xpub: con k_i ottiene la chiave privata del genitore.', 'The xpub already gives those: with k_i it gets the parent\'s private key.']],
    ],
  ),
  light('sum', (c) => [
    `k_i = I_L + k_par mod n: per questo basta una sottrazione. Provato sulla pagina, k_i - I_L dà ${c.data.head}..., ${c.data.same ? 'la chiave privata vera del genitore' : 'una chiave diversa'}.`,
    `k_i = I_L + k_par mod n: that is why one subtraction is enough. Tried on the page, k_i - I_L gives ${c.data.head}..., ${c.data.same ? 'the parent\'s true private key' : 'a different key'}.`,
  ]),
  so([
    'Con un HMAC-SHA512 del chain code del genitore sulla sua chiave e sull\'indice: metà si somma alla chiave del genitore, metà è il nuovo chain code.',
    'With an HMAC-SHA512 of the parent\'s chain code over its key and the index: one half is added to the parent\'s key, the other is the new chain code.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 BIP-44: i percorsi di derivazione standard
// ---------------------------------------------------------------------------

const bip44Section = explain(
  ['Perché due wallet mostrano indirizzi diversi?', 'Why do two wallets show different addresses?'],
  { pieces: blocks(2) },
  light('b0', [
    'Un percorso dice dove scendere nell\'albero: scopo, moneta, account, change, indice. Per il primo indirizzo Ethereum, m/44\'/60\'/0\'/0/0.',
    'A path says where to go down the tree: purpose, coin, account, change, index. For the first Ethereum address, m/44\'/60\'/0\'/0/0.',
  ]),
  pick(
    ['Stessa frase, due wallet, indirizzi diversi: è un errore?', 'Same sentence, two wallets, different addresses: an error?'],
    [
      [['No, usano percorsi diversi', 'No, they use different paths'], true, ['Lo stesso albero, rami diversi: MetaMask cambia l\'ultimo indice, Ledger Live l\'account.', 'The same tree, different branches: MetaMask changes the last index, Ledger Live the account.']],
      [['Sì, la frase è sbagliata', 'Yes, the sentence is wrong'], false, ['Una parola sbagliata la segnala quasi sempre il checksum: qui la frase è giusta.', 'The checksum almost always flags a wrong word: here the sentence is right.']],
      [['Sì, uno dei due è falso', 'Yes, one of the two is fake'], false, ['Tutti e due seguono BIP-32: cambia solo il ramo che percorrono.', 'Both follow BIP-32: only the branch they follow changes.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'BIP-44 non aggiunge crittografia: è una convenzione sull\'albero di BIP-32. I livelli alti sono hardened; change e indice normali, così la xpub dell\'account genera gli indirizzi.',
    'BIP-44 adds no cryptography: it is a convention on the tree of BIP-32. The upper levels are hardened; change and index normal, so the account\'s xpub generates the addresses.',
  ]),
  so([
    'Perché scendono per rami diversi dello stesso albero: MetaMask cambia l\'ultimo indice, Ledger Live l\'account.',
    'Because they go down different branches of the same tree: MetaMask changes the last index, Ledger Live the account.',
  ]),
);

/** The paths of the wallets of the page, and their names. */
const PRESETS = Object.freeze(hw.PATH_PRESETS.map((p) => p.id));
const PRESET_NAMES = Object.freeze({
  bip44: ['MetaMask', 'MetaMask'],
  ledgerLive: ['Ledger Live', 'Ledger Live'],
  ledgerLegacy: ['Ledger vecchio', 'old Ledger'],
});

/** The first three addresses of a wallet, from the page's seed: their paths, levels and addresses. */
const branches = byKey((preset) => [0, 1, 2].map((i) => {
  const path = hw.pathFor(preset, i);
  return { path, levels: hw.parsePath(path), address: hw.keysFromSeed(pipeline().seed, path).checksum.address };
}));

const treeFigure = (c) => {
  const { paths } = c.data;
  const split = paths[0].levels.findIndex((level, k) => paths.some((q) => q.levels[k].label !== level.label));
  const yOf = (i, depth) => (depth > split ? 1 - i : 0);
  const nodes = new Map([['0:0', { x: 0, y: 0, text: 'm' }]]);
  const curves = [];
  paths.forEach((q, i) => {
    q.levels.forEach((level, k) => {
      const depth = k + 1;
      const to = [depth, yOf(i, depth)];
      curves.push({ points: [[depth - 1, yOf(i, depth - 1)], to], color: level.hardened ? 1 : 0, dashed: !level.hardened, width: 2, part: level.hardened ? 'hardened' : 'normal' });
      nodes.set(`${to[0]}:${to[1]}`, { x: to[0], y: to[1], text: level.label, leaf: depth === q.levels.length ? q : null, first: i === 0 });
    });
  });
  const list = [...nodes.values()];
  return {
    x0: -0.5,
    x1: 7.4,
    y0: -1.6,
    y1: 1.7,
    xTicks: [],
    yTicks: [],
    curves,
    markers: list.map((v) => ({
      x: v.x,
      y: v.y,
      color: v.leaf ? 2 : 6,
      radius: v.leaf ? 5.5 : 3.5,
      part: v.leaf && v.first ? 'example' : undefined,
      say: v.leaf ? () => `${v.leaf.path}: ${v.leaf.address}` : undefined,
    })),
    texts: [
      ...list.map((v) => ({ x: v.x, y: v.y, text: v.text, color: 6, align: 'center', dx: 0, dy: -9 })),
      ...list.filter((v) => v.leaf).map((v) => ({ x: v.x, y: v.y, text: v.leaf.address.slice(0, 8), color: 2, dx: 9, dy: 4, part: v.first ? 'example' : undefined })),
    ],
  };
};

const bip44Formula = explain(
  ['Che cosa dice un percorso come m/44\'/60\'/0\'/0/0?', 'What does a path like m/44\'/60\'/0\'/0/0 say?'],
  {
    pieces: {
      template: { line: 0 },
      example: { line: 1 },
      hardened: { line: 2, text: ['\' = hardened (indice + 2^31)', '\' = hardened (index + 2^31)'] },
      legend: { line: 2 },
    },
    params: { preset: PRESETS[0] },
    controls: (c) => [slider('preset', PRESETS, (v) => [`Wallet: ${PRESET_NAMES[v][0]}`, `Wallet: ${PRESET_NAMES[v][1]}`])(c)],
    data: (p) => ({ preset: p.preset, paths: branches(p.preset) }),
    figure: treeFigure,
    label: ['L\'albero delle chiavi e i rami dei primi tre indirizzi del wallet scelto, con l\'inizio di ogni indirizzo', 'The tree of keys and the branches of the first three addresses of the chosen wallet, with the start of every address'],
  },
  tell([
    'Il grafico: l\'albero delle chiavi e i rami dei primi tre indirizzi di un wallet. In rosso i passi hardened, tratteggiati in blu quelli normali.',
    'The chart: the tree of keys and the branches of the first three addresses of a wallet. In red the hardened steps, dashed in blue the normal ones.',
  ]),
  light('template', [
    'Cinque livelli: scopo (44, cioè BIP-44), moneta, account, change e indice dell\'indirizzo. Ognuno è un passo di BIP-32 nell\'albero.',
    'Five levels: purpose (44, that is BIP-44), coin, account, change and address index. Each one is a BIP-32 step in the tree.',
  ]),
  light(['hardened', 'legend'], [
    'L\'apice vuol dire hardened, indice più 2^31; 60 è Ethereum nella lista SLIP-44. Change 0 sono gli indirizzi per ricevere, 1 quelli interni.',
    'The prime means hardened, index plus 2^31; 60 is Ethereum in the SLIP-44 list. Change 0 are the receiving addresses, 1 the internal ones.',
  ]),
  pick(
    ['MetaMask e Ledger Live: quali indirizzi coincidono?', 'MetaMask and Ledger Live: which addresses coincide?'],
    [
      [['Solo il primo', 'Only the first'], true, ['Per il primo i due percorsi sono identici; poi MetaMask cambia l\'indice, Ledger Live l\'account.', 'For the first the two paths are identical; then MetaMask changes the index, Ledger Live the account.']],
      [['Tutti', 'All of them'], false, ['Scendono per rami diversi: dal secondo in poi gli indirizzi sono diversi.', 'They go down different branches: from the second on the addresses differ.']],
      [['Nessuno', 'None'], false, ['Il primo coincide: per l\'indirizzo 0 i due percorsi sono uguali.', 'The first coincides: for address 0 the two paths are the same.']],
    ],
  ),
  move('preset', (p) => p.preset === 'ledgerLive', ['Passate a Ledger Live.', 'Switch to Ledger Live.'], {
    after: () => {
      const [mm, ll] = [branches('bip44'), branches('ledgerLive')];
      return [
        `Ledger Live apre il ramo all'account: il secondo indirizzo è ${ll[1].address.slice(0, 8)} invece di ${mm[1].address.slice(0, 8)}. Il primo, ${ll[0].address.slice(0, 8)}, resta lo stesso.`,
        `Ledger Live opens the branch at the account: the second address is ${ll[1].address.slice(0, 8)} instead of ${mm[1].address.slice(0, 8)}. The first, ${ll[0].address.slice(0, 8)}, stays the same.`,
      ];
    },
  }),
  light('example', () => [
    `Il primo indirizzo Ethereum è m/44'/60'/0'/0/0: con la frase della pagina, ${branches('bip44')[0].address}.`,
    `The first Ethereum address is m/44'/60'/0'/0/0: with the page's sentence, ${branches('bip44')[0].address}.`,
  ]),
  so([
    'Scopo, moneta, account, change e indice: cinque passi nell\'albero, i primi tre hardened, uguali in ogni wallet che segue BIP-44.',
    'Purpose, coin, account, change and index: five steps in the tree, the first three hardened, the same in every wallet that follows BIP-44.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 secp256k1: dalla chiave privata alla chiave pubblica
// ---------------------------------------------------------------------------

/** The page's public key in its two forms: the bytes of each, and the prefix of the compressed one. */
const publicForms = once(() => {
  const { publicKey } = pipeline();
  const prefix = hexHead(publicKey.compressed, 2);
  return { long: publicKey.uncompressed.length, short: publicKey.compressed.length, prefix, even: prefix === '02', bits: hw.SECP256K1.n.toString(2).length / 2 };
});

const secpSection = explain(
  ['Come si passa dalla chiave privata a quella pubblica?', 'How does the private key become the public one?'],
  { pieces: blocks(2), data: publicForms },
  light('b0', (c) => [
    `La chiave pubblica è K = kG su secp256k1: la moltiplicazione dell'esercizio 1, con numeri di 256 bit. Da K a k servono circa 2^${c.data.bits} operazioni.`,
    `The public key is K = kG on secp256k1: the multiplication of exercise 1, with 256-bit numbers. From K back to k takes about 2^${c.data.bits} operations.`,
  ]),
  pick(
    ['Mostrare la chiave pubblica mette in pericolo k?', 'Does showing the public key put k at risk?'],
    [
      [['No: tornare a k è difficile', 'No: going back to k is hard'], true, ['È il logaritmo discreto: con numeri di 256 bit nessun calcolo noto ci arriva.', 'It is the discrete logarithm: with 256-bit numbers no known computation gets there.']],
      [['Sì: basta dividere K per G', 'Yes: just divide K by G'], false, ['Sulla curva non c\'è una divisione facile: è proprio il problema difficile.', 'On the curve there is no easy division: that is exactly the hard problem.']],
      [['Solo se K è compressa', 'Only if K is compressed'], false, ['Le due forme portano la stessa informazione: x, e il segno di y.', 'The two forms carry the same information: x, and the sign of y.']],
    ],
  ),
  light('b1', (c) => [
    `K è un punto: ${c.F.int(c.data.long)} byte non compresso (04, x, y) o ${c.F.int(c.data.short)} compresso (02 o 03, x). Quella della pagina comincia con ${c.data.prefix}: y è ${c.data.even ? 'pari' : 'dispari'}.`,
    `K is a point: ${c.F.int(c.data.long)} bytes uncompressed (04, x, y) or ${c.F.int(c.data.short)} compressed (02 or 03, x). The page's starts with ${c.data.prefix}: y is ${c.data.even ? 'even' : 'odd'}.`,
  ]),
  so([
    'Con la moltiplicazione scalare K = kG: facile in avanti, impossibile all\'indietro con numeri di 256 bit.',
    'With the scalar multiplication K = kG: easy forwards, impossible backwards with 256-bit numbers.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 Keccak-256: dalla chiave pubblica all'indirizzo
// ---------------------------------------------------------------------------

const keccakSection = explain(
  ['Perché l\'indirizzo non è la chiave pubblica?', 'Why is the address not the public key?'],
  { pieces: blocks(3) },
  light('b0', [
    'L\'indirizzo sono gli ultimi 20 byte di Keccak-256 della chiave pubblica: 40 cifre esadecimali invece di 128.',
    'The address is the last 20 bytes of Keccak-256 of the public key: 40 hexadecimal digits instead of 128.',
  ]),
  light('b1', [
    'Ethereum usa il Keccak originale: il NIST ha cambiato il padding nel 2015, quindi l\'opcode SHA3 di Ethereum non dà SHA3-256. E una spugna non soffre l\'estensione della lunghezza.',
    'Ethereum uses the original Keccak: NIST changed the padding in 2015, so Ethereum\'s SHA3 opcode does not give SHA3-256. And a sponge does not suffer length extension.',
  ]),
  pick(
    ['160 bit bastano contro chi cerca una chiave per il vostro indirizzo?', '160 bits: enough against someone after a key for your address?'],
    [
      [['Sì: servono circa 2^160 tentativi', 'Yes: it takes about 2^160 tries'], true, ['Trovare una controimmagine costa circa 2^160; le collisioni 2^80, ma servono a chi crea due indirizzi propri.', 'Finding a preimage costs about 2^160; collisions 2^80, but they help only someone creating two addresses of their own.']],
      [['No: bastano 2^80 tentativi', 'No: 2^80 tries are enough'], false, ['2^80 è il costo di una collisione fra due indirizzi qualsiasi, non di trovarne uno dato.', '2^80 is the cost of a collision between any two addresses, not of hitting a given one.']],
      [['No: dall\'indirizzo si legge la chiave', 'No: the key can be read from it'], false, ['L\'hash è a senso unico: dall\'indirizzo non si torna alla chiave.', 'The hash is one-way: there is no way back from the address to the key.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Troncare a 160 bit tiene circa 2^160 contro le controimmagini e 2^80 contro le collisioni. E l\'indirizzo nasconde la chiave pubblica fino alla prima transazione.',
    'Truncating to 160 bits keeps about 2^160 against preimages and 2^80 against collisions. And the address hides the public key until the first transaction.',
  ]),
  so([
    'Perché un hash dà un identificativo corto e uniforme, e nasconde la chiave pubblica finché non si firma.',
    'Because a hash gives a short, uniform identifier, and hides the public key until something is signed.',
  ]),
);

/** How many of the bits of the page's public key the chart changes, one at a time. */
const FLIP_COUNTS = Object.freeze([16, 64, 512]);

/** Every bit of the page's public key x || y changed in turn: how many bits of the address change. */
const avalanche = once(() => {
  const { xy, bytes } = pipeline().address;
  const tail = (h) => h.slice(h.length - bytes.length);
  const base = tail(hw.keccak256(xy));
  return Array.from({ length: bitsOf(xy) }, (_, bit) => {
    const changed = xy.slice();
    changed[bit >> 3] ^= 128 >> (bit & 7);
    return hw.hammingDistance(base, tail(hw.keccak256(changed)));
  });
});

/** The changes of the first `count` bits, counted: how often each number of changed bits came out. */
const flipsAt = byKey((count) => {
  const d = avalanche().slice(0, count);
  const tally = new Map();
  for (const v of d) tally.set(v, (tally.get(v) || 0) + 1);
  return {
    count,
    bins: [...tally.entries()].sort((a, b) => a[0] - b[0]),
    avg: d.reduce((s, v) => s + v, 0) / d.length,
    low: Math.min(...d),
    high: Math.max(...d),
    bits: bitsOf(pipeline().address.bytes),
  };
});

/** The binomial law of n fair coins: P(k heads), k = 0..n. */
const coins = byKey((n) => {
  const law = [2 ** -n];
  for (let k = 0; k < n; k++) law.push((law[k] * (n - k)) / (k + 1));
  return law;
});

const avalancheFigure = (c) => {
  const { count, bins, bits } = c.data;
  const law = coins(bits);
  const lo = bits / 2 - 30;
  const hi = bits / 2 + 30;
  const top = 1.15 * Math.max(...bins.map(([, n]) => n), count * law[bits / 2]);
  const ks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  return {
    x0: lo,
    x1: hi,
    y0: 0,
    y1: top,
    xTicks: niceTicks(lo, hi, 5),
    yTicks: niceTicks(0, top, 4).filter(Number.isInteger),
    xName: inLang(c, [`bit cambiati su ${bits}`, `bits changed out of ${bits}`]),
    lines: [{ a: bits / 2, b: 0, along: 'y', color: 6, width: 1, dashed: true }],
    cells: bins.map(([k, n]) => ({ x0: k - 0.42, x1: k + 0.42, y0: 0, y1: n, color: 0, alpha: 0.85, part: 'address', say: () => inLang(c, [`${k} bit cambiati: ${n} volte`, `${k} bits changed: ${n} times`]) })),
    curves: [{ points: ks.map((k) => [k, count * law[k]]), color: 1, width: 1.6, dashed: true }],
  };
};

/** Keccak-256 and SHA3-256 of the empty text: the same sponge, two paddings. */
const paddings = once(() => ({ keccak: hexHead(hw.keccak256(new Uint8Array(0))), sha3: hexHead(hw.sha3_256(new Uint8Array(0))) }));

const keccakFormula = explain(
  ['Come si ottiene l\'indirizzo dalla chiave pubblica?', 'How is the address obtained from the public key?'],
  {
    pieces: { address: { line: 0 }, sponge: { line: 1 }, padding: { line: 2 } },
    params: { count: FLIP_COUNTS[0] },
    controls: (c) => [slider('count', FLIP_COUNTS, (v, F) => [`Bit della chiave cambiati: ${F.int(v)}`, `Key bits changed: ${F.int(v)}`])(c)],
    data: (p) => flipsAt(p.count),
    figure: avalancheFigure,
    label: ['I bit della chiave pubblica cambiati uno alla volta: quante volte cambia ogni numero di bit dell\'indirizzo, con la legge di 160 monete', 'The bits of the public key changed one at a time: how often each number of address bits changes, with the law of 160 coins'],
  },
  light('address', () => [
    `L'indirizzo: Keccak-256 dei 64 byte x ‖ y della chiave pubblica, di cui si tengono gli ultimi 20. Con la chiave della pagina, ${pipeline().checksum.lower}.`,
    `The address: Keccak-256 of the 64 bytes x ‖ y of the public key, keeping the last 20. With the page's key, ${pipeline().checksum.lower}.`,
  ]),
  light('sponge', [
    'Keccak è una spugna: uno stato di 1600 bit assorbe il messaggio a blocchi di 1088 bit, lo rimescola con Keccak-f e poi ne spreme l\'uscita.',
    'Keccak is a sponge: a 1600-bit state absorbs the message in 1088-bit blocks, stirs it with Keccak-f and then squeezes out the output.',
  ]),
  tell((c) => [
    `Il grafico: si cambia un bit alla volta della chiave pubblica e si conta quanti dei ${c.F.int(c.data.bits)} bit dell'indirizzo cambiano. Le barre contano i casi.`,
    `The chart: one bit of the public key is changed at a time and the number of the ${c.F.int(c.data.bits)} address bits that change is counted. The bars count the cases.`,
  ]),
  pick(
    ['Cambia un bit della chiave: quanti bit dell\'indirizzo cambiano?', 'One key bit changes: how many address bits change?'],
    [
      [['Circa la metà', 'About half'], true, ['È l\'effetto valanga: ogni bit dell\'uscita cambia con probabilità 1/2, come una moneta.', 'It is the avalanche effect: every output bit changes with probability 1/2, like a coin.']],
      [['Uno solo', 'Just one'], false, ['Un hash non conserva le piccole differenze: le amplifica.', 'A hash does not keep small differences: it amplifies them.']],
      [['Tutti', 'All of them'], false, ['Allora l\'indirizzo nuovo sarebbe il rovescio del vecchio: prevedibile. Ne cambia circa la metà, a caso.', 'Then the new address would be the old one flipped: predictable. About half change, at random.']],
    ],
    { hide: 'address' },
  ),
  move('count', (p) => p.count >= FLIP_COUNTS.at(-1), ['Cambiate tutti i 512 bit della chiave.', 'Change all 512 bits of the key.'], {
    after: (c) => [
      `Con ${c.F.int(c.data.count)} bit cambiati, in media ne cambiano ${c.F.num(c.data.avg, 1)} su ${c.F.int(c.data.bits)}, da ${c.F.int(c.data.low)} a ${c.F.int(c.data.high)}. Le barre seguono la curva: la legge di ${c.F.int(c.data.bits)} monete.`,
      `With ${c.F.int(c.data.count)} bits changed, on average ${c.F.num(c.data.avg, 1)} of ${c.F.int(c.data.bits)} change, from ${c.F.int(c.data.low)} to ${c.F.int(c.data.high)}. The bars follow the curve: the law of ${c.F.int(c.data.bits)} coins.`,
    ],
  }),
  light('padding', () => [
    `Stessa spugna, padding diverso: Keccak-256 del testo vuoto comincia con ${paddings().keccak}, SHA3-256 con ${paddings().sha3}. Ethereum usa il primo.`,
    `Same sponge, different padding: Keccak-256 of the empty text starts with ${paddings().keccak}, SHA3-256 with ${paddings().sha3}. Ethereum uses the first.`,
  ]),
  so([
    'Con l\'hash di una spugna: della chiave pubblica restano 20 byte uniformi, e un bit cambiato ne cambia circa la metà.',
    'With the hash of a sponge: 20 uniform bytes are left of the public key, and one changed bit changes about half of them.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 EIP-55: il checksum nelle maiuscole
// ---------------------------------------------------------------------------

const eip55Section = explain(
  ['Come fa un indirizzo a segnalare un errore di battitura?', 'How does an address flag a typo?'],
  { pieces: blocks(2) },
  light('b0', [
    'Si calcola Keccak-256 dell\'indirizzo scritto in minuscolo; una lettera va maiuscola se la cifra dell\'hash nella stessa posizione vale 8 o più.',
    'Keccak-256 of the address written in lower case is computed; a letter goes upper case if the hash digit in the same position is 8 or more.',
  ]),
  pick(
    ['Un errore di battitura casuale passa il controllo?', 'Does a random typo pass the check?'],
    [
      [['Quasi mai: circa 1 volta su 33.000', 'Almost never: about 1 in 33,000'], true, ['Con circa 15 lettere servono 15 maiuscole giuste per caso: probabilità circa 2^-15.', 'With about 15 letters, 15 cases must come out right by chance: probability about 2^-15.']],
      [['Spesso: le maiuscole non contano', 'Often: case does not matter'], false, ['Per il software vecchio no, ma quello nuovo le controlla tutte.', 'Old software ignores it, but new software checks every one.']],
      [['Sempre: è solo estetica', 'Always: it is only cosmetic'], false, ['Ogni lettera è un bit di controllo: un errore cambia le maiuscole attese.', 'Every letter is a check bit: an error changes the expected cases.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Le maiuscole portano informazione gratis: in media 15 delle 40 cifre sono lettere, quindi passa circa 1 errore su 2^15. Un indirizzo senza lettere non ha protezione.',
    'Letter case carries information for free: on average 15 of the 40 digits are letters, so about 1 error in 2^15 gets through. An address without letters has no protection.',
  ]),
  so([
    'Con le maiuscole: ogni lettera è un bit di controllo, e un errore cambia l\'hash e quindi le maiuscole attese.',
    'With letter case: every letter is a check bit, and an error changes the hash and so the expected cases.',
  ]),
);

/** Where the chart puts a typo in the page's address: none, then three digits. */
const TYPOS = Object.freeze([-1, 3, 18, 31]);

/** The page's address with one digit changed (or none): its digits, the hash digits the check computes for it, and the letters whose case is now wrong. */
const typed = byKey((at) => {
  const chars = [...pipeline().checksum.address.slice(2)];
  if (at >= 0) chars[at] = ((Number.parseInt(chars[at], 16) + 1) % 16).toString(16);
  const text = chars.join('');
  const expected = hw.toChecksumAddress(text);
  const isLetter = (ch) => /[a-f]/i.test(ch);
  const wrong = chars.map((ch, i) => isLetter(ch) && ch !== expected.address[i + 2]);
  return {
    at,
    chars,
    nibbles: expected.chars.map((x) => x.nibble),
    wrong,
    passes: hw.checkAddress(`0x${text}`).valid,
    letters: chars.filter(isLetter).length,
    capitals: chars.filter((ch) => /[A-F]/.test(ch)).length,
    misses: wrong.filter(Boolean).length,
  };
});

const checksumFigure = (c) => {
  const { at, chars, nibbles, wrong } = c.data;
  const per = chars.length / 2;
  const cells = [];
  const texts = [];
  chars.forEach((ch, i) => {
    const col = i % per;
    const y0 = i < per ? 2.5 : 0.7;
    const letter = /[a-f]/i.test(ch);
    const capital = /[A-F]/.test(ch);
    const shade = i === at ? [3, 0.85] : wrong[i] ? [1, 0.8] : letter ? [0, capital ? 0.6 : 0.22] : [6, 0.07];
    cells.push({
      x0: col + 0.06,
      x1: col + 0.94,
      y0,
      y1: y0 + 1,
      color: shade[0],
      alpha: shade[1],
      part: letter ? 'rule' : 'digits',
      say: () => inLang(c, [`cifra ${i + 1}: ${ch}, hash ${nibbles[i].toString(16)}`, `digit ${i + 1}: ${ch}, hash ${nibbles[i].toString(16)}`]),
    });
    texts.push({ x: col + 0.5, y: y0 + 0.5, text: ch, bold: capital, align: 'center', dx: 0, dy: 4 });
    texts.push({ x: col + 0.5, y: y0 - 0.32, text: nibbles[i].toString(16), color: nibbles[i] >= 8 ? 1 : 6, align: 'center', dx: 0, dy: 4, part: 'hash' });
  });
  return { x0: 0, x1: per, y0: 0, y1: 3.75, xTicks: [], yTicks: [], aspect: [0.32, 0.58], cells, texts };
};

const eip55Formula = explain(
  ['Quali lettere vanno maiuscole?', 'Which letters go upper case?'],
  {
    pieces: { hash: { line: 0 }, rule: { line: 1 } },
    params: { at: TYPOS[0] },
    controls: (c) => [slider('at', TYPOS, (v, F) => (v < 0 ? ['Indirizzo scritto giusto', 'Address typed right'] : [`Errore alla cifra ${F.int(v + 1)}`, `Typo at digit ${F.int(v + 1)}`]))(c)],
    data: (p) => typed(p.at),
    figure: checksumFigure,
    label: ['Le 40 cifre dell\'indirizzo della pagina, con sotto la cifra dell\'hash che decide la maiuscola', 'The 40 digits of the page\'s address, with below each the hash digit that decides the case'],
  },
  tell([
    'Il grafico: le 40 cifre dell\'indirizzo della pagina; sotto ciascuna, la cifra dell\'hash nella stessa posizione. Le lettere sono in blu, più scuro se maiuscole.',
    'The chart: the 40 digits of the page\'s address; below each, the hash digit in the same position. Letters are in blue, darker when upper case.',
  ]),
  light('hash', [
    'Prima si calcola h = Keccak-256 dell\'indirizzo in minuscolo, come testo: le sue cifre esadecimali sono quelle sotto le caselle, in rosso da 8 in su.',
    'First h = Keccak-256 of the lower-case address, as text, is computed: its hexadecimal digits are those under the boxes, in red from 8 up.',
  ]),
  light(['rule', 'hash'], (c) => [
    `Poi ogni lettera è maiuscola se la cifra sotto vale 8 o più. Qui ${c.F.int(c.data.letters)} cifre su 40 sono lettere, e ${c.F.int(c.data.capitals)} sono maiuscole.`,
    `Then every letter is upper case if the digit below is 8 or more. Here ${c.F.int(c.data.letters)} digits of 40 are letters, and ${c.F.int(c.data.capitals)} are upper case.`,
  ]),
  pick(
    ['Sbagliate una cifra: che cosa succede alle maiuscole attese?', 'You get one digit wrong: what happens to the expected cases?'],
    [
      [['Cambiano un po\' tutte, a caso', 'They all change, at random'], true, ['Un indirizzo diverso ha un hash diverso: ogni lettera ha probabilità 1/2 di cambiare maiuscola.', 'A different address has a different hash: every letter has probability 1/2 of changing case.']],
      [['Cambia solo quella sbagliata', 'Only the wrong one changes'], false, ['L\'hash cambia tutto insieme: le maiuscole attese cambiano lungo tutto l\'indirizzo.', 'The hash changes all at once: the expected cases change along the whole address.']],
      [['Non cambia niente', 'Nothing changes'], false, ['Allora il controllo non servirebbe: l\'hash di un altro indirizzo è un altro hash.', 'Then the check would be useless: the hash of another address is another hash.']],
    ],
  ),
  move('at', (p) => p.at >= 0, ['Mettete un errore in una cifra.', 'Put a typo in one digit.'], {
    after: (c) => [
      `Con la cifra ${c.F.int(c.data.at + 1)} sbagliata, in giallo, ${c.F.int(c.data.misses)} lettere su ${c.F.int(c.data.letters)} hanno la maiuscola sbagliata, in rosso: ${c.data.passes ? 'il controllo passa' : 'il wallet rifiuta l\'indirizzo'}.`,
      `With digit ${c.F.int(c.data.at + 1)} wrong, in yellow, ${c.F.int(c.data.misses)} letters of ${c.F.int(c.data.letters)} have the wrong case, in red: ${c.data.passes ? 'the check passes' : 'the wallet refuses the address'}.`,
    ],
  }),
  so([
    'Le lettere dove l\'hash dell\'indirizzo ha una cifra da 8 in su: un controllo che chiunque calcola, gratis.',
    'The letters where the hash of the address has a digit of 8 or more: a check anyone can compute, for free.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 Generazione, derivazione, chiave pubblica, hashing, checksum, codifica
// ---------------------------------------------------------------------------

const categoriesSection = explain(
  ['Che differenza c\'è fra codifica, hash e checksum?', 'What is the difference between encoding, hash and checksum?'],
  { pieces: blocks(3) },
  light('b0', [
    'La tabella mette ogni passo della pipeline in una di sei categorie: generazione, derivazione, chiave pubblica, hashing, checksum, codifica.',
    'The table puts every step of the pipeline in one of six categories: generation, derivation, public key, hashing, checksum, encoding.',
  ]),
  pick(
    ['Le 12 parole di BIP-39 nascondono il segreto?', 'Do the 12 words of BIP-39 hide the secret?'],
    [
      [['No: sono una codifica', 'No: they are an encoding'], true, ['Chiunque le legga ricava l\'entropia: si custodiscono come la chiave stessa.', 'Whoever reads them gets the entropy: they are guarded like the key itself.']],
      [['Sì: sono cifrate', 'Yes: they are encrypted'], false, ['Nessuna cifratura: la lista di parole è pubblica.', 'No encryption: the word list is public.']],
      [['Sì: sono un hash', 'Yes: they are a hash'], false, ['Un hash non si inverte; le parole tornano bit in un attimo.', 'A hash cannot be inverted; the words turn back into bits at once.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Una codifica la inverte chiunque; un hash è a senso unico; un checksum è ridondanza che scopre gli errori. Il caso entra solo nella generazione.',
    'Anyone can invert an encoding; a hash is one-way; a checksum is redundancy that catches errors. Randomness enters only in generation.',
  ]),
  light('b2', [
    'Tante tecniche perché ogni passo risolve un problema diverso, e ognuno è uno standard che si sostituisce o si verifica da solo.',
    'Many techniques because every step solves a different problem, and each one is a standard that can be replaced or checked on its own.',
  ]),
  so([
    'Una codifica si inverte, un hash no, un checksum serve solo a scoprire errori: nessuno dei tre protegge un segreto.',
    'An encoding can be inverted, a hash cannot, a checksum only catches errors: none of the three protects a secret.',
  ]),
);

const categoriesTable = explain(
  ['A che cosa serve ogni passo della pipeline?', 'What is each step of the pipeline for?'],
  {
    pieces: {
      generation: { row: 0 },
      derivation: { row: 1 },
      publicKey: { row: 2 },
      hashing: { row: 3 },
      checksum: { row: 4 },
      encoding: { row: 5 },
      where: { col: 2 },
    },
  },
  light('generation', [
    'Una sola riga riguarda il caso: la generazione, cioè l\'entropia di BIP-39. Tutto il resto si ricalcola.',
    'Only one row is about randomness: generation, that is the entropy of BIP-39. Everything else is recomputed.',
  ]),
  pick(
    ['In quale categoria va PBKDF2?', 'Which category does PBKDF2 belong to?'],
    [
      [['Derivazione delle chiavi', 'Key derivation'], true, ['Calcola il seed dalla frase in modo deterministico, ed è lento apposta.', 'It computes the seed from the sentence deterministically, and it is slow on purpose.']],
      [['Hashing', 'Hashing'], false, ['Usa un hash dentro, ma il suo compito è derivare una chiave da un segreto.', 'It uses a hash inside, but its job is deriving a key from a secret.']],
      [['Codifica', 'Encoding'], false, ['Una codifica si inverte: dal seed non si torna alla frase.', 'An encoding can be inverted: there is no way back from the seed to the sentence.']],
    ],
    { hide: 'derivation' },
  ),
  light('derivation', [
    'La derivazione: PBKDF2 dalla frase al seed, HMAC-SHA512 in BIP-32 e il percorso BIP-44. Deterministica, con un segreto in ingresso.',
    'Derivation: PBKDF2 from sentence to seed, HMAC-SHA512 in BIP-32 and the BIP-44 path. Deterministic, with a secret as input.',
  ]),
  light(['hashing', 'checksum'], [
    'SHA-256 dà il checksum di BIP-39, Keccak-256 l\'indirizzo e le maiuscole di EIP-55: lo stesso tipo di funzione, per scopi diversi.',
    'SHA-256 gives the BIP-39 checksum, Keccak-256 the address and the EIP-55 letter case: the same kind of function, for different purposes.',
  ]),
  light(['encoding', 'where'], [
    'Le codifiche, nell\'ultima colonna: le parole, le cifre esadecimali, la serializzazione xprv/xpub. Cambiano la forma, non il segreto.',
    'The encodings, in the last column: the words, the hexadecimal digits, the xprv/xpub serialization. They change the form, not the secret.',
  ]),
  so([
    'Ognuno fa una cosa: genera il caso, deriva chiavi, lega una coppia di chiavi, fa un\'impronta, scopre errori o cambia forma.',
    'Each does one thing: draws randomness, derives keys, binds a key pair, makes a digest, catches errors or changes form.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 Proprietà statistiche
// ---------------------------------------------------------------------------

const statsSection = explain(
  ['Come si vede che l\'uscita sembra casuale?', 'How do you see that the output looks random?'],
  { pieces: blocks(2) },
  light('b0', [
    'Per ogni passo, che cosa ci si aspetta se l\'uscita è casuale: parole uniformi, byte uniformi, valanga sui bit, maiuscole a metà.',
    'For every step, what is expected if the output is random: uniform words, uniform bytes, avalanche on the bits, half the letters upper case.',
  ]),
  pick(
    ['Superare i test dimostra che la pipeline è sicura?', 'Does passing the tests prove the pipeline is secure?'],
    [
      [['No: dice solo che non si distingue', 'No: only that it cannot be told apart'], true, ['Questi test non distinguono l\'uscita dal caso; la sicurezza si dimostra in altro modo.', 'These tests cannot tell the output from chance; security is shown in other ways.']],
      [['Sì: è casuale, quindi sicura', 'Yes: it is random, so secure'], false, ['Anche un generatore prevedibile può superare i test: il caso apparente non basta.', 'Even a predictable generator can pass the tests: apparent chance is not enough.']],
      [['Sì, se i p-value sono grandi', 'Yes, if the p-values are large'], false, ['Un p-value grande dice che i dati non contraddicono H0, non che H0 è vera.', 'A large p-value says the data do not contradict H0, not that H0 is true.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'I test: chi quadro di bontà di adattamento sui conteggi e test binomiali sulle proporzioni, ognuno con la sua ipotesi H0 e un p-value. Superarli non dimostra la sicurezza.',
    'The tests: chi-squared goodness of fit on counts and binomial tests on proportions, each with its hypothesis H0 and a p-value. Passing them does not prove security.',
  ]),
  so([
    'Con test sui conteggi e sulle proporzioni: dicono che l\'uscita non si distingue dal caso, non che è sicura.',
    'With tests on counts and proportions: they say the output cannot be told from chance, not that it is secure.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.10 Cronologia
// ---------------------------------------------------------------------------

const historySection = explain(
  ['Da dove viene ogni pezzo della pipeline?', 'Where does each piece of the pipeline come from?'],
  { pieces: blocks(1) },
  light('b0', [
    'Dalla crittografia su curve ellittiche (1985) a EIP-55 (2016): trent\'anni di standard, che la pipeline mette in fila.',
    'From elliptic-curve cryptography (1985) to EIP-55 (2016): thirty years of standards, which the pipeline puts in a row.',
  ]),
  pick(
    ['Perché Ethereum usa Keccak e non SHA3-256?', 'Why does Ethereum use Keccak and not SHA3-256?'],
    [
      [['L\'aveva adottato prima dello standard', 'It adopted it before the standard'], true, ['Ethereum nasce nel 2015 con il Keccak vincitore del 2012; il NIST pubblica SHA-3 nel 2015 con un padding diverso.', 'Ethereum launches in 2015 with the Keccak that won in 2012; NIST publishes SHA-3 in 2015 with a different padding.']],
      [['È più sicuro di SHA3-256', 'It is more secure than SHA3-256'], false, ['È lo stesso algoritmo: cambia solo il padding, e quindi l\'uscita.', 'It is the same algorithm: only the padding changes, and so the output.']],
      [['Bitcoin usava già Keccak', 'Bitcoin already used Keccak'], false, ['Bitcoin usa SHA-256 e RIPEMD-160; Keccak arriva con Ethereum.', 'Bitcoin uses SHA-256 and RIPEMD-160; Keccak arrives with Ethereum.']],
    ],
  ),
  so([
    'Prima la matematica, poi i mattoni (HMAC, PBKDF2, SHA-2), poi Bitcoin e gli standard dei wallet, infine Ethereum ed EIP-55.',
    'First the mathematics, then the building blocks (HMAC, PBKDF2, SHA-2), then Bitcoin and the wallet standards, finally Ethereum and EIP-55.',
  ]),
);

const historyTable = explain(
  ['Che cosa è nato prima?', 'What came first?'],
  {
    pieces: {
      curves: { row: 0 },
      bricks: { rows: [1, 2] },
      bitcoin: { row: 3 },
      wallets: { rows: [4, 5] },
      ethereum: { rows: [6, 7] },
      year: { col: 0 },
    },
  },
  light(['curves', 'year'], [
    '1985: Koblitz e Miller, ognuno per conto suo, propongono di fare crittografia sulle curve ellittiche. È la radice di secp256k1.',
    '1985: Koblitz and Miller, each on their own, propose doing cryptography on elliptic curves. It is the root of secp256k1.',
  ]),
  light('bricks', [
    'Fra il 1996 e il 2001 arrivano i mattoni: HMAC, PBKDF2, la curva secp256k1 e SHA-2.',
    'Between 1996 and 2001 the building blocks arrive: HMAC, PBKDF2, the secp256k1 curve and SHA-2.',
  ]),
  pick(
    ['Quale arriva prima: BIP-32 o BIP-39?', 'Which comes first: BIP-32 or BIP-39?'],
    [
      [['BIP-32, nel 2012', 'BIP-32, in 2012'], true, ['Prima l\'albero delle chiavi, poi la frase per salvarne la radice: BIP-39 è del 2013-2014.', 'First the tree of keys, then the sentence to back up its root: BIP-39 is from 2013-2014.']],
      [['BIP-39', 'BIP-39'], false, ['La frase arriva dopo: serve a salvare la radice dell\'albero di BIP-32.', 'The sentence comes later: it backs up the root of the BIP-32 tree.']],
      [['Insieme', 'Together'], false, ['A un anno o due di distanza: prima l\'albero, poi la frase.', 'A year or two apart: first the tree, then the sentence.']],
    ],
    { hide: 'wallets' },
  ),
  light(['bitcoin', 'wallets'], [
    'Nel 2009 Bitcoin adotta secp256k1; fra il 2012 e il 2014 BIP-32 dà l\'albero di chiavi, BIP-39 la frase, BIP-44 i percorsi.',
    'In 2009 Bitcoin adopts secp256k1; between 2012 and 2014 BIP-32 gives the tree of keys, BIP-39 the sentence, BIP-44 the paths.',
  ]),
  light('ethereum', [
    '2015-2016: Ethereum nasce con Keccak-256 mentre il NIST pubblica SHA-3 con un altro padding; un anno dopo EIP-55 aggiunge il checksum nelle maiuscole.',
    '2015-2016: Ethereum launches with Keccak-256 while NIST publishes SHA-3 with another padding; a year later EIP-55 adds the checksum in the letter case.',
  ]),
  so([
    'Le curve nel 1985, gli hash e HMAC negli anni Novanta, poi Bitcoin, l\'albero e la frase, e per ultimi Ethereum ed EIP-55.',
    'The curves in 1985, the hashes and HMAC in the nineties, then Bitcoin, the tree and the sentence, and last Ethereum and EIP-55.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-pipeline': pipelineSection,
  'th-pipeline/formula-1': pipelineFormula,
  'th-bip39': bip39Section,
  'th-bip39/formula-1': bip39Formula,
  'th-bip32': bip32Section,
  'th-bip32/formula-1': bip32Formula,
  'th-bip44': bip44Section,
  'th-bip44/formula-1': bip44Formula,
  'th-secp': secpSection,
  'th-keccak': keccakSection,
  'th-keccak/formula-1': keccakFormula,
  'th-eip55': eip55Section,
  'th-eip55/formula-1': eip55Formula,
  'th-categories': categoriesSection,
  'th-categories/table-1': categoriesTable,
  'th-stats': statsSection,
  'th-history': historySection,
  'th-history/table-1': historyTable,
});

export default GUIDES;
